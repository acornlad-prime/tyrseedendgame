/** Read-only v0.72 composition: immutable prior proof plus the new paired audit. */
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve, dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {fingerprintFiles, BUNDLED_ENTRYPOINTS} from './build.mjs';

export const RELEASE_PLAN_V072 = 'docs/qa/release-v072/plan.json';
export const RELEASE_LOCK_V072 = 'docs/qa/release-v072/acceptance-lock.json';
export const RELEASE_RECIPE_V072 = Object.freeze([
  'scripts/verify-paired-phase-release-v072.mjs', 'scripts/verify-planetary-mind-browser.mjs',
  'scripts/planetary-invasion-browser-smoke.mjs', 'scripts/later-mobile-browser-v053.mjs',
  'scripts/paired-phase-clicks-ci-v071.mjs', 'scripts/paired-phase-clicks-v071.mjs',
  'scripts/prepare-paired-phase-clicks-v071.mjs', 'scripts/helpers/paired-phase-clicks-v071.mjs',
  'scripts/helpers/paired-cleanup-clicks-v072.mjs', 'scripts/reconcile-paired-early-v072.mjs',
  'scripts/advance-status-browser-v072.mjs',
  'scripts/build.mjs', 'package.json', 'package-lock.json',
  '.github/workflows/pages.yml', '.github/workflows/checkpoint.yml',
]);
const legacyRoot = 'docs/qa/release-v072/legacy-v071';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const json = bytes => JSON.parse(bytes);
const digestPattern = /^[a-f0-9]{64}$/;
const safe = path => assert(typeof path === 'string' && !path.startsWith('/') && !path.split('/').includes('..'), 'Repository-relative evidence path required');

export function assertRuntimeDeltaV072({before, after, declared, expectedPaths = ['src/planetary-awakening-hunt.js']}) {
  assert.deepEqual(after.map(f => f.path), before.map(f => f.path), 'No undeclared new or removed runtime files');
  const changed = after.flatMap((f, i) => f.sha256 === before[i].sha256 ? [] : [{path: f.path, beforeSha256: before[i].sha256, afterSha256: f.sha256}]);
  assert.deepEqual(changed, declared.map(({path, beforeSha256, afterSha256}) => ({path, beforeSha256, afterSha256})));
  assert(expectedPaths.every(path => ['src/advance-until.js', 'src/planetary-awakening-hunt.js'].includes(path)));
  assert.deepEqual(changed.map(f => f.path), expectedPaths, 'Only the explicitly reviewed runtime changes');
}


/** Validate the final status-only runtime delta independently before relaxing paired source equality. */
export async function verifyPostMeasurementStatusV072({root, entry, source, build, buildRaw, index}) {
  const bytes = path => { safe(path); return readFile(resolve(root, path)); };
  const pinned = async item => { assert.match(item.sha256, digestPattern); const b = await bytes(item.path); assert.equal(hash(b), item.sha256, item.path); return b; };
  const proofRaw = await pinned(entry), proof = json(proofRaw);
  assert.equal(proof.kind, 'explicit-post-measurement-runtime-delta');
  assert.deepEqual(proof.changedFiles, ['src/advance-until.js']);
  assert.equal(proof.measuredSourceSha256, '726e68dc61a7ccfda3e869b06c7e1cbbe78bf3d1a58267475b1e73659e5881ff');
  assert.equal(proof.currentSourceSha256, source.sha256);
  const archived = json(await pinned(proof.measuredArchive));
  assert.equal(archived.sourceSha256, proof.measuredSourceSha256);
  for (const file of archived.files) await pinned(file);
  const oldManifestEntry = archived.files.find(f => f.originalPath === 'dist/build-manifest.json');
  const oldManifest = json(await pinned(oldManifestEntry));
  const oldAdvance = archived.files.find(f => f.originalPath === 'src/advance-until.js');
  const measured = createHash('sha256');
  for (const file of source.files) {
    const path = 'src/' + file.path, raw = await bytes(path === 'src/advance-until.js' ? oldAdvance.path : path);
    assert.equal(hash(raw), oldManifest.inputs.find(f => f.path === path)?.sha256, 'No other post-measurement source change');
    measured.update(file.path); measured.update('\0'); measured.update(raw); measured.update('\0');
  }
  assert.equal(measured.digest('hex'), proof.measuredSourceSha256);
  for (const path of ['package.json', 'package-lock.json', 'scripts/build.mjs']) assert.equal(hash(await bytes(path)), archived.files.find(f => f.originalPath === path).sha256);
  assert.deepEqual(proof.measuredBuild, archived.build);
  assert.deepEqual(proof.currentBuild, {manifestSha256: hash(buildRaw), indexSha256: hash(index), sourceSha256: source.sha256, assetSha256: build.assetSha256, release: build.release});
  assert.equal(hash(await bytes('src/advance-until.js')), proof.currentModuleSha256);
  const diagnostic = json(await pinned(proof.diagnostic));
  const {assertDiagnosticMessageDelta} = await import('./advance-status-browser-v072.mjs');
  const voiceDelta = assertDiagnosticMessageDelta(await bytes('src/advance-until.js'), diagnostic.advanceUntilSourceSha256);
  const voice = json(await pinned(proof.voiceCopyAssertion));
  assert.equal(voice.passed, true); assert.equal(voice.exactReverseReplacementRestoresPriorBytes, true);
  for (const key of ['priorModuleSha256', 'moduleSha256', 'oldMessage', 'newMessage']) assert.equal(voice[key], voiceDelta[key]);
  assert.equal(voiceDelta.moduleSha256, proof.currentModuleSha256);
  assert.equal(diagnostic.nativeSeconds, 14); assert.equal(diagnostic.quarterSteps, 56); assert.equal(diagnostic.pairedEvidenceReplaced, false);
  assert.equal(diagnostic.terminalComparison.outsideWaitStateEqual, true);
  assert.equal(hash(await pinned(proof.paidInput)), diagnostic.inputSha256);
  const browserRaw = await pinned(proof.browserResult), browser = json(browserRaw);
  assert.equal(browser.passed, true); assert.deepEqual(browser.errors, []); assert.equal(browser.nativeSeconds, .25); assert.equal(browser.pairedEvidenceReplaced, false);
  assert.equal(browser.execution.environment, 'github-actions'); assert.match(browser.execution.commit, /^[a-f0-9]{40}$/);
  assert.equal(browser.execution.runUrl, 'https://github.com/acornlad-prime/tyrseedendgame/actions/runs/' + browser.execution.runId);
  assert.equal(browser.sourceSha256, source.sha256); assert.equal(browser.assetSha256, build.assetSha256); assert.equal(browser.manifestSha256, hash(buildRaw)); assert.equal(browser.indexSha256, hash(index));
  assert.equal(browser.scriptSha256, hash(await bytes('scripts/advance-status-browser-v072.mjs')));
  assert.deepEqual(browser.voiceDelta, voiceDelta);
  const statusPlanRaw = await pinned(proof.browserInputPlan), statusPlan = json(statusPlanRaw);
  assert.equal(browser.planSha256, hash(statusPlanRaw)); assert.equal(statusPlan.sourceSha256, source.sha256);
  assert.deepEqual(statusPlan.input, browser.input); assert.deepEqual(statusPlan.diagnostic, browser.diagnostic); assert.deepEqual(statusPlan.historicalTerminal, proof.historicalTerminal);
  const browserDir = dirname(proof.browserResult.path), items = new Map();
  for (const item of browser.artifacts) { assert(!items.has(item.path)); items.set(item.path, await pinned({path: browserDir + '/' + item.path, sha256: item.sha256})); }
  const input = json(await pinned(browser.input)); assert.equal(hash(await pinned(browser.input)), diagnostic.penultimate.sha256);
  assert.equal(browser.diagnostic.sha256, proof.diagnostic.sha256);
  const historical = json(await pinned(proof.historicalTerminal));
  assert.equal(proof.historicalTerminal.sha256, diagnostic.terminalComparison.sha256);
  assert.deepEqual(json(items.get('initial.json')), input);
  const {assertMinimalStatusEndpoint} = await import('./advance-status-browser-v072.mjs');
  const statusTerminal = json(items.get('terminal.json'));
  assertMinimalStatusEndpoint(input, statusTerminal, historical);
  assert.deepEqual(statusTerminal.advanceUntil, {version: input.advanceUntil.version, active: null, last: {...diagnostic.summary, message: voiceDelta.newMessage}}, 'Same native diagnostic wait result, independent of JSON key order');
  assert.match(items.get('visible-summary.txt').toString(), /Condition reached/);
  assert(items.get('visible-summary.txt').toString().includes('The organ is built.'));
  assert(json(items.get('events.json')).some(event => event.trusted === true && Object.hasOwn(event.dataset, 'advanceUntilResume')), 'Actual trusted Resume click');
  assert.equal(items.get('after.png').subarray(0,8).toString('hex'), '89504e470d0a1a0a');
  const test = json(await pinned(proof.focusedRegression)); assert.equal(test.passed, true); assert.equal(test.moduleSha256, diagnostic.advanceUntilSourceSha256);
  for (const item of test.files) await pinned({path: dirname(proof.focusedRegression.path) + '/' + item.path, sha256: item.sha256});
  assert.equal(test.uniquePassedTests, 76); assert.equal(test.unresolvedFailures, 0); assert.equal(test.newTestOrNativeExecutionForPackaging, false);
  return {kind: proof.kind, measuredSourceSha256: proof.measuredSourceSha256, measuredBuild: proof.measuredBuild, currentSourceSha256: source.sha256, currentBuild: proof.currentBuild, proofPath: entry.path, proofSha256: entry.sha256, rationale: proof.rationale, changedFiles: proof.changedFiles};
}

export async function verifyPairedPhaseReleaseV072({root = process.cwd(), evidenceOnly = false, preflightOnly = false} = {}) {
  const bytes = path => { safe(path); return readFile(resolve(root, path)); };
  const pinned = async entry => { assert.match(entry.sha256, digestPattern); const raw = await bytes(entry.path); assert.equal(hash(raw), entry.sha256, entry.path); return raw; };
  const planRaw = await bytes(RELEASE_PLAN_V072), plan = json(planRaw);
  assert.equal(plan.kind, 'paired-phase-release-composition-v072');
  assert.equal(plan.legacy.commit, '7fb54548216c943e2c107d40c48d4dedcf31849e');
  const legacyManifest = json(await pinned(plan.legacy.manifest));
  assert.equal(legacyManifest.commit, plan.legacy.commit);
  for (const item of Object.values(legacyManifest.files)) await pinned(item);
  const legacy = path => legacyManifest.files[path];
  const oldLock = json(await pinned(legacy('docs/qa/departure-v071/accepted/acceptance-lock.json')));
  const oldReviewRaw = await pinned(legacy('docs/qa/departure-v071/accepted/independent-review.json'));
  const oldReview = json(oldReviewRaw);
  assert.equal(hash(oldReviewRaw), oldLock.reviewSha256);
  assert.equal(hash(await pinned(legacy('docs/DECISION-PLAN-COMPLETION-v071.md'))), oldLock.auditSha256);

  const checkReport = async (path, expectedHash) => {
    const raw = await bytes(path); assert.equal(hash(raw), expectedHash, path);
    const report = json(raw); assert.equal(report.passed, true); assert.deepEqual(report.errors, []);
    const seen = new Set();
    for (const item of report.artifacts) {
      safe(item.path); assert(!seen.has(item.path)); seen.add(item.path);
      await pinned({path: dirname(path) + '/' + item.path, sha256: item.sha256});
    }
    assert(seen.size > 0);
    const manifestRaw = await bytes(dirname(path) + '/build-manifest.json');
    assert.equal(hash(manifestRaw), report.build.manifestSha256);
    return {report, manifest: json(manifestRaw)};
  };
  const original = await checkReport('docs/qa/departure-v071/accepted/result.json', oldLock.resultSha256);
  const amendment = await checkReport('docs/qa/departure-v071/amendment/result.json', oldLock.amendmentResultSha256);
  assert.equal(oldReview.resultSha256, oldLock.resultSha256);
  assert.equal(oldReview.amendment.resultSha256, oldLock.amendmentResultSha256);
  assert.equal(amendment.report.build.sourceSha256, oldLock.sourceSha256);
  assert.equal(amendment.report.build.assetSha256, oldLock.assetSha256);
  for (const [path, digest] of Object.entries(amendment.report.build.recipe)) {
    assert.equal(hash(await pinned(legacy(path))), digest, 'Archived v0.71 amendment recipe ' + path);
  }
  const oldPlan = json(await pinned(legacy('docs/qa/departure-v071/amendment-plan.json')));
  for (const [path, digest] of Object.entries(original.report.build.recipe)) {
    assert.equal(hash(await bytes(oldPlan.baselineRoot + '/' + path)), digest, 'Archived original v0.71 recipe ' + path);
  }

  const source = await fingerprintFiles(resolve(root, 'src'));
  const currentInputs = source.files.map(f => ({...f, path: 'src/' + f.path}));
  assertRuntimeDeltaV072({before: amendment.manifest.inputs, after: currentInputs, declared: plan.runtimeDelta, expectedPaths: plan.postMeasurement ? ['src/advance-until.js', 'src/planetary-awakening-hunt.js'] : ['src/planetary-awakening-hunt.js']});
  const reconstructed = createHash('sha256'), originalReconstructed = createHash('sha256');
  for (const file of source.files) {
    const path = 'src/' + file.path, delta = plan.runtimeDelta.find(d => d.path === path);
    const prior = await bytes(delta ? delta.preservedBeforePath : path);
    assert.equal(hash(prior), amendment.manifest.inputs.find(f => f.path === path).sha256);
    reconstructed.update(file.path); reconstructed.update('\0'); reconstructed.update(prior); reconstructed.update('\0');
    const first = hash(prior) === original.manifest.inputs.find(f => f.path === path).sha256 ? prior : await bytes(oldPlan.baselineRoot + '/' + path);
    assert.equal(hash(first), original.manifest.inputs.find(f => f.path === path).sha256);
    originalReconstructed.update(file.path); originalReconstructed.update('\0'); originalReconstructed.update(first); originalReconstructed.update('\0');
  }
  assert.equal(reconstructed.digest('hex'), oldLock.sourceSha256);
  assert.equal(originalReconstructed.digest('hex'), original.report.build.sourceSha256);
  assert.equal(source.sha256, plan.current.sourceSha256);

  const buildRaw = await bytes('dist/build-manifest.json'), build = json(buildRaw);
  assert.equal(build.release, '0.72.0');
  assert.equal(json(await bytes('package.json')).version, build.release);
  assert.equal(build.sourceSha256, source.sha256);
  assert.deepEqual(build.inputs, currentInputs);
  assert.deepEqual(build.entrypoints, BUNDLED_ENTRYPOINTS);
  const assets = await fingerprintFiles(resolve(root, 'dist', build.assetPath));
  assert.equal(build.assetPath, 'assets/' + assets.sha256.slice(0, 16));
  assert.equal(build.assetSha256, assets.sha256); assert.deepEqual(build.outputs, assets.files);
  assert.equal(hash(buildRaw), plan.current.manifestSha256); assert.equal(build.assetSha256, plan.current.assetSha256);
  const index = await bytes('dist/index.html');
  assert.equal(index.toString(), (await bytes('index.html')).toString().replaceAll('./src/', `./${build.assetPath}/`).replace('</head>', `  <meta name="game-release" content="${build.release}" />\n</head>`));
  assert.equal(hash(index), plan.current.indexSha256);
  assert.equal(hash(await bytes('.github/workflows/pages.yml')), '04ba7d383f693f69d518501f93eefc1f090c9c9c4f4feacc6e9c38fab6107d35');
  assert.equal(hash(await bytes('.github/workflows/checkpoint.yml')), 'e54db7ec1e1ad576d24fbb0892970c5df8bb0d5b173cf38c0c0a19ee69e14e3d');

  const regression = json(await pinned(plan.regression));
  assert.equal(regression.passed, true); assert.equal(regression.exitCode, 0);
  assert.equal(regression.sourceSha256, plan.postMeasurement ? '726e68dc61a7ccfda3e869b06c7e1cbbe78bf3d1a58267475b1e73659e5881ff' : source.sha256);
  for (const file of regression.files) await pinned(file);
  if (preflightOnly) return {passed: true, scope: 'source-and-prior-proof-only', browserChecksRun: false, sourceSha256: source.sha256, assetSha256: assets.sha256};
  assert.equal(plan.status, 'complete');
  await pinned(plan.humanReport);
  assert.deepEqual(plan.errata.map(item => item.path).sort(), ['docs/DECISION-PLAN-COMPLETION-v071.md', 'docs/DEPARTURE-COMPLETION-v071.md']);
  for (const item of plan.errata) await pinned(item);
  const {verifyPairedPhaseClicks} = await import('./paired-phase-clicks-v071.mjs');
  const compatibility = plan.postMeasurement ? await verifyPostMeasurementStatusV072({root, entry: plan.postMeasurement, source, build, buildRaw, index}) : null;
  const paired = await verifyPairedPhaseClicks({evidencePath: resolve(root, plan.pairedResult.path), root, measuredRuntimeCompatibility: compatibility});
  const pairedRaw = await pinned(plan.pairedResult), pairedReport = json(pairedRaw);
  assert.equal(paired.passed, true);
  // Supplemental read-only sealing checks do not change the executed instrument.
  const {loadPacingInput} = await import('./decision-pacing-v069.mjs');
  const {CASES} = await import('./prepare-paired-phase-clicks-v071.mjs');
  const {BASELINE_FILES} = await import('./paired-phase-clicks-ci-v071.mjs');
  assert.deepEqual([...pairedReport.requiredCases].sort(), CASES.map(c => c.id).sort());
  assert.deepEqual(pairedReport.identity.acquisition, {
    baselineEntryFiles: BASELINE_FILES,
    wrapperSha256: hash(await bytes('scripts/paired-phase-clicks-ci-v071.mjs')),
    entrypointSha256: hash(await bytes(plan.pairedEntrypointArchive || 'scripts/planetary-invasion-browser-smoke.mjs')),
    workflowSha256: hash(await bytes('.github/workflows/pages.yml')),
    checkpointWorkflowSha256: hash(await bytes('.github/workflows/checkpoint.yml')),
  });
  assert(Array.isArray(pairedReport.composition) && pairedReport.composition.length > 0);
  for (const item of pairedReport.composition) {
    const reportPath = dirname(plan.pairedResult.path) + '/' + item.path;
    const reportRaw = await pinned({path: reportPath, sha256: item.sha256}), report = json(reportRaw);
    assert.deepEqual(report.identity, pairedReport.identity);
    assert.equal(report.execution.environment, 'github-actions');
    assert.match(report.execution.commit, /^[a-f0-9]{40}$/);
    assert.match(String(report.execution.runId), /^[1-9][0-9]*$/);
    assert.equal(report.execution.runUrl, 'https://github.com/acornlad-prime/tyrseedendgame/actions/runs/' + report.execution.runId);
    const acquisition = json(await pinned({path: dirname(reportPath) + '/' + report.acquisition.path, sha256: report.acquisition.sha256}));
    assert.equal(acquisition.currentCommit, report.execution.commit);
    assert.equal(acquisition.runId, report.execution.runId);
  }
  const inputs = json(await bytes('docs/qa/decision-pass-v069/pacing-inputs.json'));
  for (const caseId of pairedReport.requiredCases) {
    const entry = inputs.entries.find(item => item.id === caseId); assert(entry);
    const raw = loadPacingInput({...entry, path: resolve(root, entry.path), provenancePath: resolve(root, entry.provenancePath)});
    raw.paused = true;
    assert.equal(pairedReport.identity.inputs[caseId], hash(JSON.stringify(raw)), 'Exact immutable paired input ' + caseId);
  }
  const cleanup = await import('./helpers/paired-cleanup-clicks-v072.mjs'), cleanupApi = await cleanup.cleanupRuntime(root);
  for (const session of pairedReport.sessions.filter(s => s.caseId === 'final-cleanup')) {
    const prefix = dirname(plan.pairedResult.path) + '/' + (session.artifactPrefix || '');
    const initial = cleanup.cleanupSnapshot(json(await bytes(prefix + session.initialPath)), cleanupApi);
    const terminal = cleanup.cleanupSnapshot(json(await bytes(prefix + session.terminalPath)), cleanupApi);
    cleanup.assertCleanupInitial(initial); cleanup.assertCleanupEndpoint(initial, terminal);
    assert.deepEqual(session.result.initial.source, initial.source);
    assert.deepEqual(session.result.terminal.source, terminal.source);
    assert.equal(session.result.accounting.materialProof.conserved, true);
  }

  for (const item of plan.supplementalRestores || []) {
    const receipt = json(await pinned(item));
    assert.equal(receipt.kind, 'read-only-historical-partial-survey-restore');
    assert.equal(receipt.currentSourceSha256, source.sha256);
    await pinned({path: receipt.inputPath, sha256: receipt.inputSha256});
    await pinned({path: receipt.provenancePath, sha256: receipt.provenanceSha256});
    assert.equal(receipt.simulationSteps, 0); assert.equal(receipt.browserRuns, 0);
    for (const key of ['historicalResultPreserved', 'restoreSucceeded', 'roundtripExact', 'inputObjectUnchanged', 'clocksUnchanged', 'huntUnchanged', 'inputBytesUnchanged', 'provenanceBytesUnchanged', 'sourceUnchanged']) assert.equal(receipt[key], true);
    assert.deepEqual(receipt.changedTopLevelKeys, []);
  }

  if (!evidenceOnly) {
    const lock = json(await bytes(RELEASE_LOCK_V072));
    assert.equal(lock.kind, 'paired-phase-release-lock-v072'); assert.equal(lock.planSha256, hash(planRaw));
    assert.equal(lock.sourceSha256, source.sha256); assert.equal(lock.assetSha256, assets.sha256);
    assert.equal(lock.pairedResultSha256, plan.pairedResult.sha256);
    const reviewRaw = await pinned(lock.independentReview), review = json(reviewRaw);
    assert.equal(review.passed, true); assert.equal(review.sourceReviewed, true); assert.equal(review.screenshotsReviewed, true);
    assert.equal(review.humanStudy, false); assert.deepEqual(review.blockingFindings, []);
    assert.equal(review.sourceSha256, source.sha256); assert.equal(review.assetSha256, assets.sha256);
    assert.equal(review.pairedResultSha256, plan.pairedResult.sha256);
    assert.equal(review.humanReportSha256, plan.humanReport.sha256);
    assert.equal(review.releasePlanSha256, hash(planRaw));
    assert.equal(review.supersedesCompletionClaim.reviewSha256, oldLock.reviewSha256);
    assert.equal(review.completionJudgment.point10, 'complete-with-matched-browser-evidence');
    assert.equal(hash(reviewRaw), lock.independentReview.sha256);
    assert.deepEqual(lock.releaseRecipe.map(file => file.path).sort(), [...RELEASE_RECIPE_V072].sort());
    for (const file of lock.releaseRecipe) await pinned(file);
  }
  return {passed: true, release: build.release, sourceSha256: source.sha256, assetSha256: assets.sha256, priorEvidenceSourcePreserved: true, paired};
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) console.log(JSON.stringify(await verifyPairedPhaseReleaseV072()));
