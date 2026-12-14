#!/usr/bin/env node
/** Read-only native identity check. Never advance, repair, pause, or rewrite a save. */
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync, readdirSync} from 'node:fs';
import {dirname, relative, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {isDeepStrictEqual} from 'node:util';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

function runtimeFingerprint() {
  const files = [];
  const visit = dir => {
    for (const entry of readdirSync(dir, {withFileTypes: true})) {
      const path = resolve(dir, entry.name);
      if (entry.isDirectory()) visit(path);
      else if (entry.isFile()) files.push(relative(root, path));
      else throw new Error('Runtime contains an unsupported file type');
    }
  };
  visit(resolve(root, 'src'));
  files.push('package.json');
  const manifest = files.sort().map(path => [path, sha256(readFileSync(resolve(root, path)))]);
  return {sha256: sha256(JSON.stringify(manifest)), files: manifest.length,
    algorithm: 'SHA-256 of JSON sorted [relative path, file SHA-256] pairs for src/** and package.json'};
}

const result = {status: 'failed', exactRestore: false, jsonRoundtrip: false,
  roundtripRestore: false, elapsedUnchanged: false, inputUnchanged: false,
  simulationAdvanced: false, earnedValidated: false};
let stage = 'read-input';
try {
  if (process.argv.length !== 3) throw new Error('Pass exactly one preserved export path');
  const bytes = readFileSync(process.argv[2]);
  Object.assign(result, {sha256: sha256(bytes), bytes: bytes.length});
  stage = 'parse-json';
  const raw = JSON.parse(new TextDecoder('utf-8', {fatal: true, ignoreBOM: true}).decode(bytes));
  stage = 'fingerprint-runtime';
  result.runtime = runtimeFingerprint();
  // Supplemental attribution only: the content fingerprint also covers dirty source.
  try {
    const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')));
    result.sourceCommit = execFileSync('git', ['-C', root, 'rev-parse', 'HEAD'],
      {env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 5000}).trim();
  } catch { result.sourceCommit = null; }
  stage = 'load-native-runtime';
  const {restoreGame, SAVE_VERSION} = await import('../src/engine.js');
  result.currentSaveVersion = SAVE_VERSION;
  stage = 'current-save-version';
  if (!raw || Array.isArray(raw) || raw.version !== SAVE_VERSION) {
    throw new Error('Input is not a current-schema save; no migration is permitted');
  }
  result.saveVersion = raw.version;
  result.elapsed = raw.elapsed;
  stage = 'native-restore';
  const restored = restoreGame(structuredClone(raw));
  stage = 'exact-native-identity';
  if (!isDeepStrictEqual(restored, raw)) throw new Error('Native restore changes the parsed input');
  result.exactRestore = true;
  stage = 'json-roundtrip-identity';
  const roundtrip = JSON.parse(JSON.stringify(restored));
  if (!isDeepStrictEqual(roundtrip, raw)) throw new Error('JSON roundtrip changes the parsed input');
  result.jsonRoundtrip = true;
  stage = 'roundtrip-native-identity';
  if (!isDeepStrictEqual(restoreGame(structuredClone(roundtrip)), raw)) {
    throw new Error('Native restore of the JSON roundtrip changes the parsed input');
  }
  result.roundtripRestore = true;
  result.elapsedUnchanged = Object.is(restored.elapsed, raw.elapsed) && Object.is(roundtrip.elapsed, raw.elapsed);
  stage = 'runtime-unchanged';
  if (runtimeFingerprint().sha256 !== result.runtime.sha256) throw new Error('Runtime changed during validation');
  stage = 'input-unchanged';
  if (!readFileSync(process.argv[2]).equals(bytes)) throw new Error('Preserved input changed during validation');
  result.inputUnchanged = true;
  result.status = 'passed';
} catch (error) {
  result.failedStage = stage;
  // Do not print native exceptions, assertion diffs, or arbitrary save content.
  result.error = ['load-native-runtime', 'native-restore', 'roundtrip-native-identity'].includes(stage)
    ? `Native check failed at ${stage}` : `Identity check failed at ${stage}`;
}
console.log(JSON.stringify(result));
process.exitCode = result.status === 'passed' ? 0 : 1;
