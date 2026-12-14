/** Official no-deploy wrapper for the previously unmeasured paired UI task. */
import assert from 'node:assert/strict';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync, spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {fingerprintFiles} from './build.mjs';

export const BASELINE_COMMIT = 'e170d139f0368f9ef63e597c9ae5ffcf7d8dc1dd';
export const BASELINE_SOURCE_SHA256 = '366765123bd6b423b94630977a3ca10ca6ee8d50b073b0c853e7f445bf81fb66';
export const BASELINE_FILES = Object.freeze({
  'scripts/build.mjs': '2c35690a178978969bec53c6819e060d328f439b7215af86eb4c3482a732f694',
  'package.json': 'bf566c338377d6e5e39aad4972b6fecce55a667d21bbe1f4d3b23608f613eacf',
  'package-lock.json': '04a8ac3fb23ab66e489ddaff8a76b3cb06c7dc92a42cca321479e8d30bd3cbfc',
  'index.html': 'dc7a3ed1c2eb31bf954ae4fafa95aa5b5e5f30dfbfc7dd294966b8a16c3627ec',
  'favicon.svg': 'e0f379492a72ac946b80465d66feb16bfd47df3883e03478f73a5f90a51a0ee2',
});
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const resumeDescriptor = 'docs/qa/paired-phase-clicks-v071/ci-resume.json';
const scopeDescriptor = 'docs/qa/paired-phase-clicks-v071/ci-scope.json';

export async function pairedAuditScopeArgumentsV071({read = readFile} = {}) {
  const plan = JSON.parse(await read(scopeDescriptor));
  assert.equal(plan.kind, 'paired-phase-clicks-bounded-shard-v072');
  const allowed = ['early-feeding', 'regional-expansion', 'continental-growth', 'final-cleanup', 'final-hunt', 'integration'];
  assert(Array.isArray(plan.cases) && plan.cases.length > 0 && plan.cases.length <= 3);
  assert.equal(new Set(plan.cases).size, plan.cases.length);
  assert(plan.cases.every(id => allowed.includes(id)));
  assert.equal(plan.browserBudgetMs, 110000);
  assert.equal(plan.policy, 'each-required-pair-once; failed-or-unreached-only-continuation');
  return ['--only=' + plan.cases.join(','), '--browserBudgetMs=' + plan.browserBudgetMs];
}

export async function pairedAuditResumeArgumentsV071({read = readFile} = {}) {
  let bytes;
  try { bytes = await read(resumeDescriptor); }
  catch (error) { if (error.code === 'ENOENT') return []; throw error; }
  const plan = JSON.parse(bytes);
  assert.equal(plan.kind, 'paired-phase-clicks-failed-unreached-resume-v071');
  assert.equal(plan.policy, 'failed-and-unreached-only');
  const args = [];
  for (const [key, flag] of [['priorResult', '--resume='], ['reviewedPlan', '--resumePlan=']]) {
    const entry = plan[key];
    if (!entry) { assert.notEqual(key, 'priorResult'); continue; }
    assert(entry.path.startsWith('docs/qa/paired-phase-clicks-v071/'));
    assert(!entry.path.includes('..'));
    assert.match(entry.sha256, /^[a-f0-9]{64}$/);
    assert.equal(hash(await read(entry.path)), entry.sha256);
    args.push(flag + entry.path);
  }
  return args;
}

export async function verifyBaselineSourceV071(root) {
  const source = await fingerprintFiles(resolve(root, 'src'));
  assert.equal(source.sha256, BASELINE_SOURCE_SHA256, 'Use the original pre-plan runtime, not the partly changed v0.68 runtime');
  for (const [file, digest] of Object.entries(BASELINE_FILES)) {
    assert.equal(hash(await readFile(resolve(root, file))), digest, `Exact baseline ${file}`);
  }
  assert.equal(JSON.parse(await readFile(resolve(root, 'package.json'))).version, '0.67.1');
  return {commit: BASELINE_COMMIT, sourceSha256: source.sha256, files: source.files, entryFiles: BASELINE_FILES};
}

export function assertPairedAuditContextV071({env, event, head}) {
  assert.equal(env.GITHUB_ACTIONS, 'true', 'Do not attempt unavailable local Chromium');
  assert.equal(env.GITHUB_EVENT_NAME, 'workflow_dispatch', 'Use the deliberate no-deploy campaign-browser dispatch');
  assert.equal(env.GITHUB_REF, 'refs/heads/development/connected-pacing-v043');
  assert.equal(event.inputs?.checks, 'campaign-browser');
  assert.equal(event.inputs?.browser_resume || 'none', 'none');
  assert.match(head, /^[a-f0-9]{40}$/);
  assert.equal(head, env.CAMPAIGN_SOURCE_SHA || env.GITHUB_SHA);
}

export async function runPairedPhaseClicksCiV071() {
  assert.equal(process.env.GITHUB_ACTIONS, 'true', 'Do not attempt unavailable local Chromium');
  const event = JSON.parse(await readFile(process.env.GITHUB_EVENT_PATH));
  const currentCommit = execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8'}).trim();
  assertPairedAuditContextV071({env: process.env, event, head: currentCommit});
  const root = resolve('.qa/paired-phase-baseline-v0671');
  await mkdir(root, {recursive: true});
  // The existing checkout action supplies its read-only repository access.
  // Fetch one exact historical object, with no branch creation or runtime edits.
  const available = spawnSync('git', ['cat-file', '-e', BASELINE_COMMIT + '^{commit}'], {stdio: 'ignore'});
  if (available.status !== 0) execFileSync('git', ['fetch', '--depth=1', 'origin', BASELINE_COMMIT], {stdio: 'inherit', timeout: 45000});
  const archive = execFileSync('git', ['archive', BASELINE_COMMIT, 'src', ...Object.keys(BASELINE_FILES)], {maxBuffer: 64 * 1024 * 1024, timeout: 15000});
  execFileSync('tar', ['-x', '-C', root], {input: archive, timeout: 15000});
  const baseline = await verifyBaselineSourceV071(root);
  await mkdir('browser-results', {recursive: true});
  await writeFile('browser-results/paired-phase-source-acquisition-v071.json', JSON.stringify({
    kind: 'paired-phase-source-acquisition-v071', currentCommit,
    baseline: {...baseline, archiveSha256: hash(archive), archiveBytes: archive.length},
    wrapperSha256: hash(await readFile(import.meta.filename)),
    entrypointSha256: hash(await readFile('scripts/planetary-invasion-browser-smoke.mjs')),
    workflowSha256: hash(await readFile('.github/workflows/pages.yml')),
    checkpointWorkflowSha256: hash(await readFile('.github/workflows/checkpoint.yml')),
    scopeDescriptorSha256: hash(await readFile(scopeDescriptor)),
    runId: process.env.GITHUB_RUN_ID,
  }, null, 2) + '\n');
  const result = spawnSync(process.execPath, ['scripts/paired-phase-clicks-v071.mjs', '--baselineRoot=' + root, '--output=browser-results/paired-phase-clicks-v071', '--acquisitionReceipt=browser-results/paired-phase-source-acquisition-v071.json', ...await pairedAuditScopeArgumentsV071(), ...await pairedAuditResumeArgumentsV071()], {stdio: 'inherit'});
  assert.equal(result.error, undefined);
  assert.equal(result.signal, null, 'Paired audit was interrupted; retain partial evidence');
  assert.equal(result.status, 0, 'Paired audit failed; resume only failed or unreached scopes');
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await runPairedPhaseClicksCiV071();
