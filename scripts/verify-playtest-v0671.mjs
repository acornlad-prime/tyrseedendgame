#!/usr/bin/env node
/** Verify the current focused browser checkpoint. Never launches a campaign/browser. */
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {fingerprintFiles, BUNDLED_ENTRYPOINTS} from './build.mjs';
import {restoreGame, act} from '../src/engine.js';
import {lateWaitTargets} from '../src/late-wait.js';

export const PLAYTEST_ROOT = 'docs/qa/playtest-v0671';
export const PLAYTEST_INPUTS = `${PLAYTEST_ROOT}/inputs.json`;
export const PLAYTEST_SOURCE = '366765123bd6b423b94630977a3ca10ca6ee8d50b073b0c853e7f445bf81fb66';
export const PLAYTEST_BASE = '6396178d2c78d05fff63983a24a90799fdd14c0c';
export const PLAYTEST_RECIPE = [
  'scripts/playtest-browser-v0671.mjs', 'scripts/verify-playtest-v0671.mjs',
  'scripts/helpers/comprehension-capture-v063.mjs', 'scripts/helpers/rewrite-usability-v061.mjs',
  'scripts/verify-gameplay-v061.mjs',
  'scripts/later-mobile-browser-v053.mjs', 'scripts/verify-planetary-mind-browser.mjs',
  'scripts/planetary-browser-routing.mjs', 'scripts/verify-planetary-invasion-browser.mjs',
  'scripts/build.mjs', 'scripts/serve.mjs', 'package.json', 'package-lock.json',
  '.github/workflows/checkpoint.yml', '.github/workflows/pages.yml', PLAYTEST_INPUTS,
  `${PLAYTEST_ROOT}/resume.json`, `${PLAYTEST_ROOT}/attempt-42279114793/result.json`,
  `${PLAYTEST_ROOT}/attempt-42279114793/build-manifest.json`,
  `${PLAYTEST_ROOT}/attempt-42279114793/executed-recipe.mjs`,
  `${PLAYTEST_ROOT}/attempt-42279114793/executed-verifier.mjs`,
];
export const playtestHash = value => createHash('sha256').update(value).digest('hex');
function inside(root, path) {
  assert.equal(typeof path, 'string');
  const file = resolve(root, path);
  assert(file.startsWith(resolve(root) + '/'), 'Evidence paths must stay within their root');
  return file;
}
export async function playtestInputs({root = process.cwd()} = {}) {
  const raw = await readFile(inside(root, PLAYTEST_INPUTS)), manifest = JSON.parse(raw);
  assert.equal(manifest.kind, 'playtest-v0671-inputs');
  assert(manifest.entries.length > 0);
  assert(Object.keys(manifest.requiredChecks).length > 0);
  const ids = new Set(), files = {};
  for (const entry of manifest.entries) {
    assert(!ids.has(entry.id), 'Input ids must be unique'); ids.add(entry.id);
    assert.match(entry.sha256, /^[a-f0-9]{64}$/);
    assert.equal(playtestHash(await readFile(inside(root, entry.path))), entry.sha256, entry.path);
    files[entry.path] = entry.sha256;
  }
  for (const checks of Object.values(manifest.requiredChecks)) {
    assert(checks.length > 0); assert.equal(new Set(checks).size, checks.length);
  }
  return {manifest, identity: {manifestSha256: playtestHash(raw), files}};
}
export function assertPlaytestRuntimeDelta(before, current, metadata) {
  assert.equal(before.sourceSha256, metadata.priorSourceSha256);
  assert.equal(current.sha256, metadata.currentSourceSha256);
  assert.equal(metadata.runtimeReview?.passed, true);
  const files = current.files.map(file => ({...file,path:`src/${file.path}`}));
  assert.deepEqual(files.map(file=>file.path), before.inputs.map(file=>file.path));
  const changed = files.flatMap((file,i)=>file.sha256 === before.inputs[i].sha256 ? [] : [{path:file.path,beforeSha256:before.inputs[i].sha256,afterSha256:file.sha256}]);
  assert.deepEqual(changed, metadata.permittedRuntimeDelta.map(({reason,...identity})=>identity));
  assert.deepEqual(changed.map(file=>file.path), ['src/app.js']);
}
export async function loadPlaytestResume({root = process.cwd()} = {}) {
  const read=path=>readFile(inside(root,path));
  const metadata=JSON.parse(await read(`${PLAYTEST_ROOT}/resume.json`));
  assert.equal(metadata.kind,'playtest-v0671-failed-wait-resume');
  assert.equal(metadata.priorRunId,42279114793);
  assert.equal(metadata.priorSourceCommit,'5228dcd090ab1ad9aa12d7d640fc572d2efba5a6');
  assert.equal(metadata.priorResultSha256,'6f36fccc3d269b6eb5785b66c208ff38569d639ae6ce85a1277fd4bc2f69123f');
  const bytes=await read(`${metadata.priorEvidenceRoot}/result.json`);assert.equal(playtestHash(bytes),metadata.priorResultSha256);
  const report=JSON.parse(bytes);assert.equal(report.passed,false);assert.deepEqual(report.errors,[]);
  assert.equal(report.execution.sourceCommit,metadata.priorSourceCommit);
  assert.equal(String(report.execution.runId),String(metadata.priorRunId));assert.equal(report.execution.runUrl,metadata.priorRunUrl);
  for(const artifact of report.artifacts)assert.equal(playtestHash(await read(`${metadata.priorEvidenceRoot}/${artifact.path}`)),artifact.sha256);
  const priorManifest=await read(`${metadata.priorEvidenceRoot}/build-manifest.json`);assert.equal(playtestHash(priorManifest),report.build.manifestSha256);
  for(const [file,recipe] of [['executed-recipe.mjs','scripts/playtest-browser-v0671.mjs'],['executed-verifier.mjs','scripts/verify-playtest-v0671.mjs']])assert.equal(playtestHash(await read(`${metadata.priorEvidenceRoot}/${file}`)),report.build.recipe[recipe]);
  assertPlaytestRuntimeDelta(JSON.parse(priorManifest),await fingerprintFiles(inside(root,'src')),metadata);
  const {manifest}=await playtestInputs({root});
  for(const session of report.sessions){
    assert.deepEqual(session.errors,[]);
    assert.deepEqual(metadata.preserveChecks[session.name],session.checks.filter(check=>check.executed).map(check=>check.id));
    assert.deepEqual(metadata.executeChecks[session.name],manifest.requiredChecks[session.name].filter(id=>!metadata.preserveChecks[session.name].includes(id)));
    for(const id of metadata.preserveScreens[session.name])assert(session.screens.some(screen=>screen.id===id&&!screen.horizontalOverflow));
  }
  assert.equal(Object.values(metadata.preserveChecks).flat().length,12);
  assert.equal(Object.values(metadata.executeChecks).flat().length,4);
  assert.equal(metadata.priorVisualReview.screenshotsReviewed,true);
  assert.deepEqual([...metadata.priorVisualReview.screenshots].sort(),Object.values(metadata.preserveScreens).flat().sort());
  return {metadata,report};
}
export async function playtestIdentity({root = process.cwd()} = {}) {
  const read = path => readFile(inside(root, path));
  const raw = await read('dist/build-manifest.json'), manifest = JSON.parse(raw);
  const source = await fingerprintFiles(inside(root, 'src'));
  const assets = await fingerprintFiles(inside(root, `dist/${manifest.assetPath}`));
  assert.equal(manifest.release, '0.67.1');
  assert.equal(source.sha256, PLAYTEST_SOURCE, 'This recipe tests the frozen v0.67.1 runtime');
  await loadPlaytestResume({root});
  assert.equal(manifest.sourceSha256, source.sha256);
  assert.equal(manifest.assetSha256, assets.sha256);
  assert.equal(manifest.assetPath, `assets/${assets.sha256.slice(0,16)}`);
  assert.deepEqual(manifest.inputs, source.files.map(file => ({...file, path:`src/${file.path}`})));
  assert.deepEqual(manifest.outputs, assets.files);
  assert.deepEqual(manifest.entrypoints, BUNDLED_ENTRYPOINTS);
  const index = await read('dist/index.html');
  assert.equal(index.toString(), (await read('index.html')).toString().replaceAll('./src/', `./${manifest.assetPath}/`).replace('</head>', `  <meta name="game-release" content="${manifest.release}" />\n</head>`));
  assert.equal(playtestHash(await read('.github/workflows/pages.yml')), '04ba7d383f693f69d518501f93eefc1f090c9c9c4f4feacc6e9c38fab6107d35', 'Keep the accepted Pages workflow unchanged');
  const recipe = {};
  for (const path of PLAYTEST_RECIPE) recipe[path] = playtestHash(await read(path));
  return {release:manifest.release, runtimeBaseCommit:PLAYTEST_BASE, sourceSha256:source.sha256,
    assetSha256:assets.sha256, assetPath:manifest.assetPath, manifestSha256:playtestHash(raw),
    indexSha256:playtestHash(index), recipe, inputs:(await playtestInputs({root})).identity};
}
export function assertPlaytestReport(report, {build, manifest, resume}) {
  assert.equal(report.kind, 'playtest-v0671-browser'); assert.equal(report.version, 1);
  assert.equal(report.passed, true); assert.equal(report.ciExecution, true);
  assert.equal(report.browserChecksRun, true); assert.equal(report.campaignAcceptance, false);
  assert.deepEqual(report.build, build); assert.deepEqual(report.errors, []);
  if(resume)assert.deepEqual(report.resume,resume.metadata);
  else assert.equal(report.resume,undefined);
  assert.match(report.execution.sourceCommit, /^[a-f0-9]{40}$/);
  assert.match(String(report.execution.runId), /^[1-9]\d*$/);
  assert.equal(report.execution.runUrl, `https://github.com/acornlad-prime/tyrseedendgame/actions/runs/${report.execution.runId}`);
  assert.equal(typeof report.browser, 'string'); assert(report.browser.length > 0);
  assert.deepEqual(report.sessions.map(session => session.name).sort(), Object.keys(manifest.requiredChecks).sort());
  const paths = new Set(report.artifacts.map(artifact => artifact.path));
  assert.equal(paths.size, report.artifacts.length);
  for (const session of report.sessions) {
    assert.deepEqual(session.errors, []);
    const old=resume?.report.sessions.find(old=>old.name===session.name);
    const retainedIds=resume?.metadata.preserveChecks[session.name]||[];
    const allRetained=retainedIds.length===manifest.requiredChecks[session.name].length;
    assert.equal(session.retainedFrom,allRetained?resume.metadata.priorRunId:undefined);
    assert.deepEqual(session.checks.map(check => check.id).sort(), [...manifest.requiredChecks[session.name]].sort());
    for (const check of session.checks) {
      assert.equal(check.executed, true, `${session.name}: ${check.id}`);
      assert.equal(check.error, undefined);
      if(retainedIds.includes(check.id))assert.deepEqual(check,{...old.checks.find(prior=>prior.id===check.id),retainedFrom:resume.metadata.priorRunId});
      else assert.equal(check.retainedFrom, undefined);
    }
    assert(session.screens.length > 0, 'Every current scenario needs actual screenshot evidence');
    for (const screen of session.screens) {
      assert.equal(screen.horizontalOverflow, false, screen.id);
      if(screen.retainedFrom!==undefined){
        assert(resume?.metadata.preserveScreens[session.name].includes(screen.id));
        const original=old.screens.find(prior=>prior.id===screen.id);
        assert.deepEqual(screen,{...original,png:`retained/${original.png}`,data:`retained/${original.data}`,retainedFrom:resume.metadata.priorRunId});
      }else assert(!screen.png.startsWith('retained/'));
      assert.notEqual(screen.png, screen.data, 'Screenshot and DOM data must be separate artifacts');
      assert(paths.has(screen.png) && paths.has(screen.data));
    }
    assert.deepEqual(session.screens.filter(screen=>screen.retainedFrom!==undefined).map(screen=>screen.id).sort(),[...(resume?.metadata.preserveScreens[session.name]||[])].sort(),'Keep the complete reviewed screenshot set');
    assert.equal(new Set(session.screens.map(screen=>screen.id)).size,session.screens.length);
    if(!allRetained)assert(session.screens.some(screen=>screen.retainedFrom===undefined));
    assert(paths.has(session.inputPath) && paths.has(session.terminalPath));
  }
  return true;
}
export function assertPlaytestRetainedArtifacts(report,resume,extraHashes={}) {
  const expected=new Map(resume.report.artifacts.map(artifact=>[artifact.path,artifact.sha256]));
  expected.set('result.json',resume.metadata.priorResultSha256);
  for(const [path,hash] of Object.entries(extraHashes))expected.set(path,hash);
  const actual=report.artifacts.filter(artifact=>artifact.path.startsWith('retained/'));
  assert.deepEqual(actual.map(artifact=>artifact.path.slice(9)).sort(),[...expected.keys()].sort(),'Preserve the full original failed-run artifact set');
  for(const artifact of actual)assert.equal(artifact.sha256,expected.get(artifact.path.slice(9)),`${artifact.path}: retain original bytes, not relabelled captures`);
}
export async function verifyPlaytestArtifacts({root, path, report, manifest,resume}) {
  if(resume){
    const extraHashes={};
    for(const name of ['build-manifest.json','executed-recipe.mjs','executed-verifier.mjs'])extraHashes[name]=playtestHash(await readFile(inside(root,`${resume.metadata.priorEvidenceRoot}/${name}`)));
    assertPlaytestRetainedArtifacts(report,resume,extraHashes);
  }
  for (const artifact of report.artifacts) {
    assert.match(artifact.sha256, /^[a-f0-9]{64}$/);
    const bytes = await readFile(inside(dirname(path), artifact.path));
    assert.equal(playtestHash(bytes), artifact.sha256, artifact.path);
    if (artifact.path.endsWith('.png')) assert.equal(bytes.subarray(0,8).toString('hex'), '89504e470d0a1a0a');
  }
  for (const session of report.sessions) {
    const entry = manifest.entries.find(entry => entry.id === session.name);
    assert(entry, 'Every browser input must name its immutable fixture');
    const source = await readFile(inside(root, entry.path));
    assert.equal(playtestHash(source), entry.sha256);
    const expected = restoreGame(JSON.parse(source));
    if (entry.prefix) {
      const target = lateWaitTargets(expected).find(target => target.ref.startsWith(entry.prefix));
      assert(target);
      assert(act(expected, 'advance-until-start', {kind:'completion', ref:target.ref, maxSeconds:entry.savedWaitMaxSeconds ?? .5}).ok);
    }
    assert.deepEqual(JSON.parse(await readFile(inside(dirname(path), session.inputPath))), expected, `${session.name}: exact immutable/native-derived browser input`);
    for (const savePath of [session.inputPath, session.terminalPath]) {
      const state = JSON.parse(await readFile(inside(dirname(path), savePath)));
      assert.deepEqual(restoreGame(structuredClone(state)), state, `${session.name}: exact saved-state restore`);
      assert.equal(state.paused, true, `${session.name}: evidence stays paused`);
    }
    for (const screen of session.screens) {
      assert.notEqual(screen.png, screen.data);
      const png = await readFile(inside(dirname(path), screen.png));
      assert.equal(png.subarray(0,8).toString('hex'), '89504e470d0a1a0a', `${screen.id}: actual PNG screenshot`);
      const data = JSON.parse(await readFile(inside(dirname(path), screen.data)));
      assert.equal(data.horizontalOverflow, false, screen.id);
    }
  }
}
export function verifyPlaytestExecution(report, env = process.env) {
  assert.equal(env.GITHUB_ACTIONS, 'true');
  assert.equal(report.execution.sourceCommit, env.CAMPAIGN_SOURCE_SHA || env.GITHUB_SHA);
  assert.equal(String(report.execution.runId), String(env.GITHUB_RUN_ID));
}
export function playtestScreenshotSources(report) {
  return report.sessions.flatMap(session=>session.screens.map(screen=>({
    screenshot:screen.png, runId:String(screen.retainedFrom ?? report.execution.runId),
    sourceCommit:screen.retainedFrom!==undefined?report.resume.priorSourceCommit:report.execution.sourceCommit,
  }))).sort((a,b)=>a.screenshot.localeCompare(b.screenshot));
}
export function assertPlaytestReviewLock({report, build, raw, lock, reviewRaw}) {
  const review = JSON.parse(reviewRaw);
  assert.equal(lock.resultSha256, playtestHash(raw)); assert.equal(lock.sourceSha256, build.sourceSha256);
  assert.equal(lock.reviewSha256, playtestHash(reviewRaw));
  assert.equal(lock.sourceCommit, report.execution.sourceCommit); assert.equal(String(lock.runId), String(report.execution.runId));
  assert.equal(review.passed, true); assert.equal(review.screenshotsReviewed, true);
  assert.equal(String(review.runId), String(report.execution.runId)); assert.equal(review.runUrl, report.execution.runUrl);
  assert.deepEqual([...review.screenshots].sort(), report.sessions.flatMap(session => session.screens.map(screen => screen.png)).sort());
  assert.deepEqual(review.screenshotSources,playtestScreenshotSources(report));
}
export async function verifyPlaytestV0671({root = process.cwd(), evidencePath = `${PLAYTEST_ROOT}/accepted/result.json`, acceptanceRun = false} = {}) {
  const path = inside(root, evidencePath), raw = await readFile(path), report = JSON.parse(raw);
  const build = await playtestIdentity({root}), {manifest} = await playtestInputs({root}),resume=await loadPlaytestResume({root});
  assertPlaytestReport(report, {build, manifest,resume});
  if (acceptanceRun) verifyPlaytestExecution(report);
  await verifyPlaytestArtifacts({root, path, report, manifest,resume});
  if (!acceptanceRun) {
    const lock = JSON.parse(await readFile(inside(dirname(path), 'acceptance-lock.json')));
    const reviewRaw = await readFile(inside(root, `${PLAYTEST_ROOT}/independent-review.json`));
    assertPlaytestReviewLock({report, build, raw, lock, reviewRaw});
  }
  return {release:build.release, runUrl:report.execution.runUrl, checks:report.sessions.reduce((n,session) => n + session.checks.length, 0),
    retainedChecks:12, executedChecks:4,
    scope:'Focused v0.67.1 browser/save/navigation checks on immutable copies; no new campaign or performance claim.'};
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) console.log(await verifyPlaytestV0671());
