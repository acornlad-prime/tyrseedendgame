#!/usr/bin/env node
/** Validate actual source/build-locked v0.45 desktop evidence, never run it. */
import assert from 'node:assert/strict';
import {validateConnectedReport} from './helpers/planetary-connected-v048.mjs';
import {loadDepthInput,validateDepthReport} from './helpers/planetary-depth-browser-checkpoint.mjs';
import {readFile} from 'node:fs/promises';
import {resolve, dirname, join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {MIND_CHECKS, MIND_ORDERS, MIND_OWNERS, MIND_SUPPORTED, MIND_INPUT_SELECTION, MIND_CLOUD_REPORT_KIND, MIND_CLOUD_REPORT_PATH, MIND_CLOUD_RELEASE_KIND, MIND_CLOUD_IDENTITY_FILES, MIND_CLOUD_RELEASE_IDENTITY_FILES, hash, stateHash, loadMindInputs, inspectMindFleet, verifyMindTerminal, mindCloudOrigin, mindReleaseRoutingIdentity, mindBuildIdentity} from './helpers/planetary-mind-browser-checkpoint.mjs';

const hashPattern = /^[a-f0-9]{64}$/;
// One reviewed harness repair, not a general recipe-identity bypass. The original
// CI report stays immutable; only its unstarted timing and terminal tail resume.
export async function verifyKnownMindSpeedWaitRepair(prior, bytes, build, {root = process.cwd()} = {}) {
  assert.equal(hash(bytes), '8b804462978dc1abab113da0102fffc1afc450f8250444da0104b48bc1fd1167');
  assert.equal(prior.build.runId, 40224846572);
  assert.equal(prior.build.gitCommit, '59c23a85cb04eee9a63fab6eb40ae7374f4e513e');
  assert.equal(prior.failure.message, 'Expected values to be strictly equal:\n\n1 !== 10\n');
  assert.equal(prior.speedSample, undefined); assert.equal(prior.terminal, undefined);
  assert.equal(prior.inputResponse.completed, true); assert.equal(prior.checks.length, 3); assert.equal(prior.orders.length, 6);
  const material = ({runId, runUrl, gitCommit, recipeFiles, ...rest}) => rest;
  assert.deepEqual(material(prior.build), material(build), 'The repair cannot change runtime, shipped assets or selection');
  const transition = JSON.parse(await readFile(resolve(root, 'docs/qa/v045-speed-wait-resume/transition.json'), 'utf8'));
  assert.equal(transition.kind, 'v045-speed-save-wait-40224846572');
  assert.equal(transition.priorReportSha256, hash(bytes));
  assert.deepEqual(transition.priorRecipeFiles, prior.build.recipeFiles);
  assert.deepEqual(transition.currentRecipeFiles, build.recipeFiles, 'The reviewed repair pins every new recipe byte');
  const changed = Object.keys(build.recipeFiles).filter(path => build.recipeFiles[path] !== prior.build.recipeFiles[path]).sort();
  assert.deepEqual(changed, ['.github/workflows/checkpoint.yml', 'scripts/planetary-mind-browser-smoke.mjs', 'scripts/verify-planetary-mind-browser.mjs']);
}

// Terminal-only CSS and export-selector repair after the measured sample finished.
export async function verifyKnownMindTerminalRepair(prior, bytes, build, {root = process.cwd()} = {}) {
  assert.equal(hash(bytes), 'e6170d993b411edbc30864cd905162a1d156f157a7acbe9f78404f5b49b0410d');
  assert.equal(prior.build.runId, 40225456958); assert.equal(prior.build.gitCommit, '7a29b75c0419717007e643832592188cb80fc62b');
  assert.equal(prior.terminal, undefined); assert.equal(prior.speedSample.completed, true);
  assert.equal(prior.checks.length, 4); assert.equal(prior.orders.length, 6);
  const material = ({runId, runUrl, gitCommit, recipeFiles, sourceSha256, assetSha256, manifestSha256, indexSha256, ...rest}) => rest;
  assert.deepEqual(material(prior.build), material(build));
  const path = 'docs/qa/v045-terminal-resume/';
  const oldBytes = await readFile(resolve(root, path+'prior-build-manifest.json')), old = JSON.parse(oldBytes);
  assert.equal(hash(oldBytes), prior.build.manifestSha256);
  const current = JSON.parse(await readFile(resolve(root, 'dist/build-manifest.json')));
  const oldCss = await readFile(resolve(root, path+'prior-planetary-awakening.css'), 'utf8'), css = await readFile(resolve(root, 'src/planetary-awakening.css'), 'utf8');
  assert.equal(hash(oldCss), old.inputs.find(f => f.path === 'src/planetary-awakening.css').sha256);
  assert.equal(css, oldCss+'/* The ending is a single scrolling account, not the two-column organ workspace. */\n#planetary-organism-ending > .awakening-body{position:static;margin:0 0 1rem}\n', 'Only the reviewed terminal-scoped CSS addition is permitted');
  const withoutCss = files => files.filter(f => !['src/planetary-awakening.css', 'planetary-awakening.css'].includes(f.path));
  assert.deepEqual(withoutCss(current.inputs), withoutCss(old.inputs), 'All simulation, UI scripts and other styles remain exact');
  assert.deepEqual(withoutCss(current.outputs), withoutCss(old.outputs), 'All shipped JavaScript and other assets remain exact');
  const transition = JSON.parse(await readFile(resolve(root, path+'transition.json')));
  assert.equal(transition.kind, 'v045-terminal-layout-40225456958'); assert.equal(transition.priorReportSha256, hash(bytes));
  assert.deepEqual(transition.priorRecipeFiles, prior.build.recipeFiles); assert.deepEqual(transition.currentRecipeFiles, build.recipeFiles);
  assert.deepEqual(Object.keys(build.recipeFiles).filter(p => build.recipeFiles[p] !== prior.build.recipeFiles[p]).sort(), ['.github/workflows/checkpoint.yml', 'scripts/planetary-mind-browser-smoke.mjs', 'scripts/verify-planetary-mind-browser.mjs']);
}

export const validateMindExecution = (e, sourceSha256, {cloudLocal = false} = {}) => {
  if (cloudLocal) {
    const origin = mindCloudOrigin(e);
    for (const [key, value] of Object.entries(origin)) assert.equal(e[key], value, 'Cloud-local evidence must not claim CI execution');
    assert.equal(e.browser?.engine, 'chromium'); assert.equal(e.browser.headless, true); assert.equal(e.browser.executablePath, '/usr/bin/chromium');
    assert.equal(e.browser.browserBinaryPath, '/usr/lib/chromium/chromium');
    for (const key of ['launcherSha256', 'browserBinarySha256', 'playwrightSha256', 'playwrightCoreSha256']) assert.match(e.browser[key] || '', hashPattern);
    for (const key of ['version', 'playwrightVersion', 'nodeVersion']) assert(typeof e.browser[key] === 'string' && e.browser[key].length > 0, `Record actual ${key}`);
  } else {
    assert.equal(e?.kind, undefined, 'Cloud-local provenance cannot pass the CI execution contract');
    assert(Number.isSafeInteger(e?.runId) && e.runId > 0);
    assert.equal(e.runUrl, `https://github.com/acornlad-prime/tyrseedendgame/actions/runs/${e.runId}`);
    assert.match(e.gitCommit || '', /^[a-f0-9]{40}$/);
  }
  assert.equal(e.sourceSha256, sourceSha256);
};

function validateMindReport(report, {build, inputs, depthInput} = {}, {cloudLocal = false} = {}) {
  assert.equal(report?.kind, cloudLocal ? MIND_CLOUD_REPORT_KIND : 'planetary-mind-desktop-acceptance'); assert.equal(report.version, 1);
  assert.equal(report.passed, true); assert.equal(report.browserChecksRun, true);
  assert.equal(report.campaignAcceptance, false); assert.equal(report.normalSpeedCampaign, false);
  assert.equal(report.preflightPassed, undefined, 'Native preflight is not desktop acceptance');
  assert.equal(report.failure, undefined); assert.deepEqual(report.errors, []);
  assert.deepEqual(report.build, build, 'Evidence must match actual current source, shipped assets and the focused recipe');
  if (cloudLocal) {
    assert.equal(report.ciExecution, false); assert.equal(report.releaseAcceptance, false);
    assert.deepEqual(build.cloudOrigin, mindCloudOrigin(build.cloudOrigin));
    assert.equal(build.identityScope, 'executed-cloud-qa');
    assert.deepEqual(Object.keys(build.recipeFiles).sort(), [...MIND_CLOUD_IDENTITY_FILES].sort());
    assert.deepEqual(build.unexercisedReleaseFiles, MIND_CLOUD_RELEASE_IDENTITY_FILES);
    for (const key of ['runId', 'runUrl', 'gitCommit']) assert.equal(build[key], null, 'Cloud QA does not invent a GitHub source commit or run');
  } else assert.equal(build.cloudOrigin, undefined, 'The default CI report contract cannot consume cloud-local evidence');
  const carried = report.resumedFrom?.repair === 'v045-terminal-layout-40225456958';
  const checkExecution = e => validateMindExecution(e, carried && [40224846572, 40225456958].includes(e.runId) ? '52d61d53c2dbd394609bfddb5fae9f3af5d357f7741c5f94dd78e9ccb0cd63a3' : build.sourceSha256, {cloudLocal});
  if (['0.47.0','0.48.0','0.49.0','0.50.0'].includes(build.release)) validateDepthReport(report.campaignDepth,{checkExecution,input:depthInput});
  assert.deepEqual(build.releaseSelection, {kind: 'planetary-mind-v045', selectionPath: MIND_INPUT_SELECTION});
  assert.equal(report.selectionIdentity?.path, MIND_INPUT_SELECTION, 'Main must validate the same canonical selection that chose the v0.45 checkpoint, not another input bundle');
  assert.deepEqual(report.selectionIdentity, inputs.selectionIdentity); assert.deepEqual(report.inputs, inputs.provenance);
  assert.deepEqual(report.coverage, {newRetainedCaptiveAction: false, futureFoodRetentionPolicy: true, actualEndingImported: true, fleetIsNonterminal: true, fleetRequired: false, fleetLaunchExecuted: false, lunaRequired: false, mobile: false, broadSaveSweep: false});
  assert.equal(report.inputs.supported.stateSha256, MIND_SUPPORTED.stateSha256);
  assert.equal(report.support.historicalIdentityEndedPeople, 499547131);
  assert(Math.abs(report.support.usefulHumanEquivalentMinds - 498926424.8274126) < .001);
  assert(report.support.components.some(c => c.overextended && c.demand > c.capacity));
  assert.equal(report.support.newRetentionExecuted, false);
  assert.deepEqual(report.checks.map(c => c.name).sort(), [...MIND_CHECKS].sort());
  for (const c of report.checks) {
    assert.equal(c.width, 1440); assert.equal(c.passed, true); assert.equal(c.failure, undefined);
    assert.equal(c.screenshot, `${c.name}-1440.png`); assert.match(c.screenshotSha256, hashPattern);
    checkExecution(c.execution);
  }
  if (['0.46.0', '0.47.0','0.48.0','0.49.0','0.50.0'].includes(build.release)) {
    const ui = report.checks.find(c => c.name === MIND_CHECKS[0]).facts.interfaceReview;
    assert.equal(ui.release, build.release); assert.match(ui.neuralStatus, /Enough attention for this workload/);
    assert.equal(ui.sufficientComponentRecommendations, 0); assert.equal(ui.selectedLocalResourceScope, true);
    assert(ui.operationsGeometry.workspaceWidth > 850 && ui.operationsGeometry.ordersWidth > ui.operationsGeometry.workspaceWidth * .9);
    const route = report.checks.find(c => c.name === MIND_CHECKS[1]).facts.interfaceReview;
    assert.equal(route.release, build.release); assert.equal(route.accountingInitiallyCollapsed, true);
    assert.match(route.headline, /1 kt.*Indian Ocean.*8.72 t.*departure fuel.*ETA.*route open/);
    assert(route.quoteGeometry.actions < route.quoteGeometry.accounting);
  }
  assert.deepEqual(report.orders.map(o => o.name).sort(), [...MIND_ORDERS].sort());
  const actions = {support: 'planetary-neural-support-grow', cortex: 'planetary-neural-cortex-grow', 'food-policy': 'planetary-invasion-custody-policy', 'retention-policy': 'planetary-invasion-custody-policy', route: 'planetary-metabolism-ship', hunt: 'planetary-awakening-hunt'};
  for (const o of report.orders) {
    assert.equal(o.action, actions[o.name]); assert.equal(o.started, true); assert.equal(o.passed, true);
    assert.equal(o.scope, 'throwaway-paused-public-command'); assert.equal(o.earnedCampaignProgress, false); assert.equal(o.billionScaleAffordabilityClaim, false);
    assert.equal(o.costVerified, true); assert.equal(o.reloadVerified, true); assert.equal(o.quote.ok, true);
    assert.equal(o.snapshot, o.name === 'hunt' ? 'earth' : 'supported');
    assert.deepEqual(o.ownersVerified, MIND_OWNERS);
    for (const key of ['beforeSha256', 'saveSha256', 'reopenedSha256']) assert.match(o[key], hashPattern);
    checkExecution(o.execution);
  }
  const order = name => report.orders.find(o => o.name === name);
  assert.equal(order('support').quote.amountKg, 20000); assert.equal(order('cortex').quote.amountKg, 30000);
  for (const name of ['support', 'cortex']) {assert(order(name).quote.workKg > 0); assert(order(name).quote.workFuelKg > 0); assert(order(name).quote.maturationSeconds > 0);}
  assert.equal(order('food-policy').payload.mode, 'food'); assert.equal(order('retention-policy').payload.mode, 'fraction'); assert.equal(order('retention-policy').payload.fraction, 1);
  assert.equal(order('route').quote.amountKg, 1000000); assert(order('route').quote.fuelKg > 0); assert(order('route').quote.travelSeconds > 0);
  assert(order('hunt').quote.committedTissueKg > 0 && order('hunt').quote.committedFuelKg > 0);
  const earth = report.checks.find(c => c.name === MIND_CHECKS[2]).facts;
  assert.equal(earth.statusAtCapture, 'earned-pre-first-hunt'); assert.equal(earth.prospectiveQuoteIsNotEarnedCompletion, true);
  assert.equal(earth.sourceBackedOrgans, true); assert(earth.nativeMineralKg > 0 && earth.nativeWaterKg > 0);
  assert.deepEqual(report.huntStatus, {actualUiCommit: true, status: 'reaching', completed: false, noNativeSteps: true, returnedHuntOnlyProvenBySeparateEarnedTerminal: true});
  const {checked, execution: fleetExecution, ...fleet} = report.fleet, earthInput = inputs.fixtures.earth;
  assert.equal(checked, true);
  assert.deepEqual(fleet, inspectMindFleet({milestoneAt: earthInput.planetaryInvasion.fleetMilestoneAt, ending: earthInput.ending, elapsed: earthInput.elapsed}), 'Fleet evidence must be read-only inspection of the actual optional input milestone');
  checkExecution(fleetExecution);
  const terminal = report.terminal;
  assert.equal(terminal.completed, true); assert.equal(terminal.actualEarnedInput, true); assert.equal(terminal.syntheticFinishAction, false);
  assert.equal(terminal.endingKind, 'planetary-organism'); assert.equal(terminal.browserReloadVerified, true); assert.equal(terminal.actualUiExportVerified, true);
  assert.deepEqual(terminal.account, inputs.fixtures.terminal.ending.planetary, 'Keep the actual canonical global Earth account');
  assert.deepEqual(terminal.returnedHunt, verifyMindTerminal(inputs.fixtures.terminal), 'Keep actual paid guidance, returned tissue and separate finite cargo, including partial-quality capture');
  assert.deepEqual(terminal.ownersVerified, MIND_OWNERS); checkExecution(terminal.execution);
  for (const key of ['saveSha256', 'reopenedSha256']) assert.match(terminal[key], hashPattern);
  const speed = report.speedSample;
  assert.equal(speed.started, true); assert.equal(speed.completed, true); assert.equal(speed.requestedSpeed, 10); assert.equal(speed.observationSeconds, 10);
  assert.equal(speed.directSteps, 0); assert.equal(speed.projectionPolls, 0); assert.equal(speed.inputLatencyClaim, false);
  assert(Number.isFinite(speed.wallSeconds) && speed.wallSeconds >= 10); assert(Number.isFinite(speed.nativeSeconds) && speed.nativeSeconds > 0);
  assert.equal(speed.measuredNativePerWallSecond, speed.nativeSeconds / speed.wallSeconds); checkExecution(speed.execution);
  const response = report.inputResponse;
  assert.equal(response.started, true); assert.equal(response.completed, true); assert.equal(response.requestedSeconds, 10); assert.equal(response.elapsedUnchanged, true);
  assert.equal(response.internalTimingsAreNotInputLatency, true); assert.equal(response.statisticalResponsivenessPass, false);
  assert.match(response.reportText, /^Capture complete:/); assert.match(response.reportText, /Page body:/); assert.match(response.reportText, /Page operations:/);
  for (const phase of ['worker-projection', 'projection-roundtrip']) assert(response.workerTimings.some(t => t.phase === phase && Number.isFinite(t.ms) && t.ms >= 0));
  checkExecution(response.execution);
  if (report.resumedFrom) {
    assert.equal(report.executionScope, 'failed-and-unreached-only'); assert.match(report.resumedFrom.sha256, hashPattern);
    assert(report.resumedFrom.preservedChecks.every(name => MIND_CHECKS.includes(name)));
    assert(report.resumedFrom.preservedOrders.every(name => MIND_ORDERS.includes(name)));
  } else assert.equal(report.executionScope, 'focused-desktop-only');
  return {passed: true, browserChecksRun: false, verifiedPriorBrowserEvidence: true, ...(cloudLocal ? {executionOrigin: 'cloud-local', executionId: build.cloudOrigin.executionId, ciExecution: false, releaseAcceptance: false} : {}), runUrl: build.runUrl, release: build.release, checks: MIND_CHECKS.length, width: 1440, campaignAcceptance: false};
}

export const validateMindBrowserReport = (report, context) => validateMindReport(report, context);
export const validateMindCloudLocalReport = (report, context) => validateMindReport(report, context, {cloudLocal: true});

export async function verifyMindCloudFiles(report, {directory} = {}) {
  assert.equal(report.kind, MIND_CLOUD_REPORT_KIND);
  assert.deepEqual(report.checks.map(c => c.name).sort(), [...MIND_CHECKS].sort());
  for (const check of report.checks) {
    assert.equal(check.screenshot, `${check.name}-1440.png`);
    assert.equal(hash(await readFile(join(directory, check.screenshot))), check.screenshotSha256, 'Preserve actual cloud screenshot bytes');
  }
  if (report.campaignDepth) assert.equal(hash(await readFile(join(directory,report.campaignDepth.screenshot))),report.campaignDepth.screenshotSha256);
  const exportedBytes = await readFile(join(directory, 'terminal-export.json'));
  assert.equal(hash(exportedBytes), report.terminal.exportFileSha256, 'Preserve actual terminal UI export bytes');
  const exported = JSON.parse(exportedBytes);
  assert.equal(stateHash(exported), report.terminal.saveSha256, 'Preserve the actual terminal UI export bytes as native JSON');
  assert.equal(exported.ending?.kind, 'planetary-organism');
  assert.deepEqual(exported.ending.planetary, report.terminal.account);
  if (report.resumedFrom) {
    const priorBytes = await readFile(join(directory, `prior-result-${report.resumedFrom.sha256}.json`));
    assert.equal(hash(priorBytes), report.resumedFrom.sha256, 'Preserve the actual interrupted cloud report');
    const prior = JSON.parse(priorBytes);
    assert.equal(prior.kind, MIND_CLOUD_REPORT_KIND); assert.equal(prior.passed, false);
    assert.deepEqual(report.resumedFrom.preservedChecks, prior.checks.map(c => c.name));
    assert.deepEqual(report.resumedFrom.preservedOrders, prior.orders.map(o => o.name));
    for (const key of ['checks', 'orders']) for (const item of prior[key]) assert.deepEqual(report[key].find(current => current.name === item.name), item, 'Completed checks retain original evidence and execution attribution');
  }
}

/** Explicit, read-only cloud QA validation. It never satisfies the CI gate. */
export async function verifyPlanetaryMindCloudLocal({root = process.cwd(), evidencePath} = {}) {
  assert(evidencePath, 'Provide the actual cloud-local result.json path');
  const path = resolve(root, evidencePath), report = JSON.parse(await readFile(path, 'utf8'));
  assert.equal(report.kind, MIND_CLOUD_REPORT_KIND);
  const build = await mindBuildIdentity({root, cloudOrigin: report.build?.cloudOrigin});
  const inputs = await loadMindInputs({root, inputs: report.selectionIdentity?.path});
  const result = validateMindCloudLocalReport(report, {build, inputs, depthInput: ['0.47.0','0.48.0','0.49.0','0.50.0'].includes(build.release) ? await loadDepthInput({root}) : null});
  await verifyMindCloudFiles(report, {directory: dirname(path)});
  return result;
}

export function validateMindCloudReview(evidence, report, reportSha256, releaseRoutingIdentity) {
  assert.equal(evidence.kind, MIND_CLOUD_RELEASE_KIND); assert.equal(evidence.passed, true);
  assert.equal(evidence.reportPath, MIND_CLOUD_REPORT_PATH, 'Use the preserved canonical cloud report, not a substituted file');
  assert.equal(evidence.reportSha256, reportSha256, 'Keep the original cloud report bytes and execution provenance');
  assert.equal(report.kind, MIND_CLOUD_REPORT_KIND);
  const review = evidence.review;
  assert.equal(review?.screenshotsReviewed, true); assert.equal(review.executionOrigin, 'cloud-local');
  assert.equal(review.executionId, report.build.cloudOrigin.executionId);
  assert.deepEqual(review.reviewedWidths, [1440]);
  assert.deepEqual(review.screenshots, report.checks.map(c => ({screenshot: c.screenshot, sha256: c.screenshotSha256, executionId: c.execution.executionId})), 'Review the four original screenshots with their actual cloud execution IDs, including preserved checks on resume');
  for (const key of ['runId', 'runUrl', 'artifactUrl']) assert.equal(review[key], undefined, 'A reviewed cloud bundle is not a GitHub execution artifact');
  assert.equal(review.releaseRouting?.kind, 'separate-static-integrity-review');
  assert.equal(review.releaseRouting.staticChecksReviewed, true);
  assert.deepEqual(review.releaseRouting.files, releaseRoutingIdentity, 'Review the actually approved release routing separately from unchanged cloud QA');
  assert.deepEqual(Object.keys(releaseRoutingIdentity).sort(), [...MIND_CLOUD_RELEASE_IDENTITY_FILES].sort());
}

/** Explicit reviewed-bundle gate; archive/CI jobs retain the original origin. */
export async function verifyPlanetaryMindCloudRelease({root = process.cwd(), evidencePath = 'docs/qa/planetary-mind-browser.json'} = {}) {
  const evidence = JSON.parse(await readFile(resolve(root, evidencePath), 'utf8'));
  assert.equal(evidence.kind, MIND_CLOUD_RELEASE_KIND);
  const bytes = await readFile(resolve(root, MIND_CLOUD_REPORT_PATH)), report = JSON.parse(bytes);
  validateMindCloudReview(evidence, report, hash(bytes), await mindReleaseRoutingIdentity({root}));
  const result = await verifyPlanetaryMindCloudLocal({root, evidencePath: MIND_CLOUD_REPORT_PATH});
  return {...result, reviewedReleaseEvidence: true, preservedCloudReportSha256: hash(bytes)};
}

// One v0.48 renderer-copy correction only. Preserve original controls/timing
// execution and prove that no simulation/view producer changed; the new run
// imports its saved input and captures only the corrected quote, without steps.
async function verifyV048CopyOnlyReview(evidence,currentBuild,{root}){
 const prior=evidence.report.build,copy=evidence.copyOnlyReview;
 assert.equal(prior.runId,40241997164);assert.equal(prior.gitCommit,'52e73d91349e6bec698e299a8f7429e7125f16d2');
 assert.equal(prior.assetSha256,'beed91d9dfd5258a79b3df78ac1b6b79914bfaa0d9df14332a4d183d09c84572');
 const material=({sourceSha256,assetSha256,manifestSha256,indexSha256,recipeFiles,...rest})=>rest;
 assert.deepEqual(material(currentBuild),material(prior));
 assert.deepEqual(Object.keys(currentBuild.recipeFiles).filter(p=>currentBuild.recipeFiles[p]!==prior.recipeFiles[p]).sort(),['scripts/verify-planetary-mind-browser.mjs']);
 const dir=resolve(root,'docs/qa/v048-copy-review'),oldBytes=await readFile(join(dir,'prior-build-manifest.json')),old=JSON.parse(oldBytes),now=JSON.parse(await readFile(resolve(root,'dist/build-manifest.json')));
 assert.equal(hash(oldBytes),prior.manifestSha256);
 const changes=[['src/planetary-invasion-ui.js','!arteryShipment&&!normalRecall&&(q.duration!==undefined||q.minimumProcessingSeconds!==undefined)','!q.operationMode&&!arteryShipment&&!normalRecall&&(q.duration!==undefined||q.minimumProcessingSeconds!==undefined)'],['src/planetary-war-operations-ui.js','${esc(JSON.stringify(report.bounds))}',"${esc(report.bounds.low)}–${esc(report.bounds.high)} ${esc(String(report.bounds.unit).replaceAll('-',' '))}"]];
 for(const [path,from,to]of changes){const name=path.split('/').at(-1),bytes=await readFile(join(dir,'prior-'+name)),before=bytes.toString();assert.equal(hash(bytes),old.inputs.find(f=>f.path===path).sha256);assert.equal(before.split(from).length,2);assert.equal(await readFile(resolve(root,path),'utf8'),before.replace(from,to),'Only the exact reviewed wording correction is permitted');}
 const allowedInputs=new Set(changes.map(c=>c[0])),allowedOutputs=new Set(['app.js',...changes.map(c=>c[0].split('/').at(-1))]);
 assert.deepEqual(now.inputs.filter(f=>!allowedInputs.has(f.path)),old.inputs.filter(f=>!allowedInputs.has(f.path)),'All physical simulation/view producers remain exact');
 assert.deepEqual(now.outputs.filter(f=>!allowedOutputs.has(f.path)),old.outputs.filter(f=>!allowedOutputs.has(f.path)),'All workers/shared runtime outputs remain exact');
 assert.equal(copy?.kind,'v048-render-copy-review');assert.equal(copy.passed,true);assert.deepEqual(copy.errors,[]);assert.equal(copy.directSteps,0);assert.equal(copy.commandsCommitted,0);assert.equal(copy.priorRunId,prior.runId);
 assert.equal(copy.priorReportSha256,hash(JSON.stringify(evidence.connectedReport,null,2)+'\n'));assert.equal(copy.priorDerivedStateSha256,evidence.connectedReport.provenance.derivedStateSha256);
 const copyBuild=await mindBuildIdentity({root,runId:copy.build.runId,gitCommit:copy.build.gitCommit});assert.deepEqual(copy.build,copyBuild);assert.equal(copy.scriptSha256,hash(await readFile(resolve(root,'scripts/planetary-copy-review-v048.mjs'))));
 assert.equal(copy.orders.length,1);const c=copy.orders[0];assert.equal(c.name,'returned-intel-raid');assert.equal(c.width,1440);assert.equal(c.passed,true);assert.equal(c.quoteUnchanged,true);assert.equal(c.beforeSha256,c.afterSha256);assert(!c.previewText.includes('0 native seconds at quoted conditions'));assert(!c.previewText.includes('{"low"'));assert.match(c.previewText,/Completion still requires/);assert.match(c.screenshotSha256,hashPattern);
 assert.deepEqual(evidence.review.copyOnlyScreenshot,{screenshot:c.screenshot,sha256:c.screenshotSha256,executionRunId:copy.build.runId});assert.match(evidence.review.copyOnlyArtifactUrl||'',new RegExp(`^${copy.build.runUrl}/artifacts/[1-9][0-9]*$`));
 return prior;
}

export async function verifyPlanetaryMindBrowser({root = process.cwd(), evidencePath = 'docs/qa/planetary-mind-browser.json'} = {}) {
  if(JSON.parse(await readFile(resolve(root,'package.json'),'utf8')).version==='0.77.0')return (await import('./verify-horror-release-v077.mjs')).verifyHorrorReleaseV077({root});
  if(JSON.parse(await readFile(resolve(root,'package.json'),'utf8')).version==='0.76.0')return (await import('./verify-horror-release-v076.mjs')).verifyHorrorReleaseV076({root});
  if(JSON.parse(await readFile(resolve(root,'package.json'),'utf8')).version==='0.75.0')return (await import('./verify-horror-release-v075.mjs')).verifyHorrorReleaseV075({root});
  if(JSON.parse(await readFile(resolve(root,'package.json'),'utf8')).version==='0.74.0')return (await import('./verify-prose-release-v074.mjs')).verifyProseReleaseV074({root});
  if(JSON.parse(await readFile(resolve(root,'package.json'),'utf8')).version==='0.73.0')return (await import('./verify-prose-release-v073.mjs')).verifyProseReleaseV073({root});
  if(JSON.parse(await readFile(resolve(root,'package.json'),'utf8')).version==='0.72.0')return (await import('./verify-paired-phase-release-v072.mjs')).verifyPairedPhaseReleaseV072({root});
  if(JSON.parse(await readFile(resolve(root,'package.json'),'utf8')).version==='0.71.0')return (await import('./verify-departure-amendment-v071.mjs')).verifyDepartureAmendmentV071({root});
  if(JSON.parse(await readFile(resolve(root,'package.json'),'utf8')).version==='0.70.0')return (await import('./verify-pacing-v070.mjs')).verifyPacingV070({root});
  if(JSON.parse(await readFile(resolve(root,'package.json'),'utf8')).version==='0.69.0')return (await import('./verify-decision-pass-v069.mjs')).verifyDecisionPassV069({root});
  if(JSON.parse(await readFile(resolve(root,'package.json'),'utf8')).version==='0.68.0')return (await import('./verify-decision-pass-v068.mjs')).verifyDecisionPass({root});
  if(JSON.parse(await readFile(resolve(root,'package.json'),'utf8')).version==='0.67.1')return (await import('./verify-playtest-v0671.mjs')).verifyPlaytestV0671({root});
  if(JSON.parse(await readFile(resolve(root,'package.json'),'utf8')).version==='0.65.0')return (await import('./verify-planetary-entry-v065.mjs')).verifyPlanetaryEntryV065({root});
  if(JSON.parse(await readFile(resolve(root,'package.json'),'utf8')).version==='0.64.0')return (await import('./verify-blind-play-v064.mjs')).verifyBlindPlayV064({root});
  if(JSON.parse(await readFile(resolve(root,'package.json'),'utf8')).version==='0.63.0')return (await import('./verify-comprehension-v063.mjs')).verifyComprehensionV063({root});
  if(JSON.parse(await readFile(resolve(root,'package.json'),'utf8')).version==='0.62.0')return (await import('./verify-comprehension-final-v062.mjs')).verifyRateCaptionsV062({root});
  if(JSON.parse(await readFile(resolve(root,'package.json'),'utf8')).version==='0.61.0')return (await import('./verify-rewrite-v061.mjs')).verifyRewriteV061({root});
  if(JSON.parse(await readFile(resolve(root,'package.json'),'utf8')).version==='0.60.0')return (await import('./verify-gameplay-integration-v060.mjs')).verifyIntegrationBrowser({root});
  if(JSON.parse(await readFile(resolve(root,'package.json'),'utf8')).version==='0.59.0')return (await import('./verify-colony-command-v059.mjs')).verifyCommandBrowser({root});
  if(JSON.parse(await readFile(resolve(root,'package.json'),'utf8')).version==='0.58.0')return (await import('./verify-colony-browser-v058.mjs')).verifyColonyBrowser({root});
  if(JSON.parse(await readFile(resolve(root,'package.json'),'utf8')).version==='0.57.0')return (await import('./verify-living-feedback-v057.mjs')).verifyLivingFeedback({root});
  if(JSON.parse(await readFile(resolve(root,'package.json'),'utf8')).version==='0.56.0')return (await import('./verify-game-art-v056.mjs')).verifyGameArt({root});
  if(JSON.parse(await readFile(resolve(root,'package.json'),'utf8')).version==='0.55.0')return (await import('./verify-world-news-v055.mjs')).verifyWorldNews({root});
  if(JSON.parse(await readFile(resolve(root,'package.json'),'utf8')).version==='0.54.0')return (await import('./verify-hidden-bodies-v054.mjs')).verifyHiddenBodiesQuality({root});
  if(JSON.parse(await readFile(resolve(root,'package.json'),'utf8')).version==='0.53.0')return (await import('./verify-propagation-v053.mjs')).verifyPropagation({root});
  if(JSON.parse(await readFile(resolve(root,'package.json'),'utf8')).version==='0.52.0')return (await import('./verify-narrative-browser-v052.mjs')).verifyNarrativeBrowser({root});
  if(JSON.parse(await readFile(resolve(root,'package.json'),'utf8')).version==='0.51.0')return (await import('./verify-narrative-browser-v051.mjs')).verifyNarrativeBrowser({root});
  const evidence = JSON.parse(await readFile(resolve(root, evidencePath), 'utf8'));
  assert.equal(evidence.kind, 'planetary-mind-release'); assert.equal(evidence.passed, true);
  const report = evidence.report;
  const currentBuild = await mindBuildIdentity({root, runId: report?.build?.runId, gitCommit: report?.build?.gitCommit});
  const build = evidence.copyOnlyReview ? await verifyV048CopyOnlyReview(evidence,currentBuild,{root}) : currentBuild;
  const inputs = await loadMindInputs({root, inputs: report?.selectionIdentity?.path});
  const result = validateMindBrowserReport(report, {build, inputs, depthInput: ['0.47.0','0.48.0','0.49.0','0.50.0'].includes(build.release) ? await loadDepthInput({root}) : null});
  if (report.resumedFrom?.repair === 'v045-terminal-layout-40225456958') {
    const bytes = await readFile(resolve(root, 'docs/qa/v045-terminal-resume/result.json')), prior = JSON.parse(bytes);
    await verifyKnownMindTerminalRepair(prior, bytes, build, {root});
    assert.equal(report.resumedFrom.sha256, hash(bytes)); assert.deepEqual(report.resumedFrom.build, prior.build);
    assert.equal(report.carriedCoverage.sourceSha256, prior.build.sourceSha256);
    for (const key of ['checks', 'orders']) for (const item of prior[key].filter(i => i.name !== 'terminal-predatory-earth')) assert.deepEqual(report[key].find(c => c.name === item.name), item);
    for (const key of ['inputResponse', 'fleet', 'huntStatus', 'speedSample']) assert.deepEqual(report[key], prior[key]);
    assert.equal(report.checks.find(c => c.name === 'terminal-predatory-earth').execution.sourceSha256, build.sourceSha256);
    assert.equal(report.terminal.execution.sourceSha256, build.sourceSha256);
  } else if (report.resumedFrom?.repair) {
    assert.equal(report.resumedFrom.repair, 'v045-speed-save-wait-40224846572');
    const bytes = await readFile(resolve(root, 'docs/qa/v045-speed-wait-resume/result.json')), prior = JSON.parse(bytes);
    await verifyKnownMindSpeedWaitRepair(prior, bytes, build, {root});
    assert.equal(report.resumedFrom.sha256, hash(bytes));
    assert.deepEqual(report.resumedFrom.build, prior.build);
    for (const key of ['checks', 'orders']) for (const item of prior[key]) assert.deepEqual(report[key].find(current => current.name === item.name), item, 'Retain the original completed outcome and its execution ID');
    for (const key of ['inputResponse', 'fleet', 'huntStatus']) assert.deepEqual(report[key], prior[key]);
  }

  const review = evidence.review;
  assert.equal(review?.screenshotsReviewed, true); assert.equal(review.runId, build.runId); assert.equal(review.runUrl, build.runUrl);
  assert.deepEqual(review.reviewedWidths, [1440]);
  assert.deepEqual(review.screenshots, report.checks.map(c => ({screenshot: c.screenshot, sha256: c.screenshotSha256, executionRunId: c.execution.runId})), 'Review the four actual screenshots, preserving original execution attribution on resume');
  if (['0.47.0','0.48.0','0.49.0','0.50.0'].includes(build.release)) assert.deepEqual(review.campaignDepthScreenshot,{screenshot:report.campaignDepth.screenshot,sha256:report.campaignDepth.screenshotSha256,executionRunId:report.campaignDepth.execution.runId});
  if(['0.48.0','0.49.0','0.50.0'].includes(build.release)){
    const connected=evidence.connectedReport;
    validateConnectedReport(connected,{build,scriptSha256:hash(await readFile(resolve(root,'scripts/planetary-connected-browser-v048.mjs'))),helperSha256:hash(await readFile(resolve(root,'scripts/helpers/planetary-connected-v048.mjs')))});
    const depth=await loadDepthInput({root});assert.deepEqual(connected.provenance.input,depth.provenance);
    assert.equal(connected.provenance.initialElapsed,depth.state.elapsed);assert.equal(connected.provenance.stepSeconds,.25);
    assert.equal(connected.provenance.nativeMicrosteps*.25,connected.provenance.nativeSeconds);
    assert.deepEqual(connected.provenance.controls,['unpause','speed1','pause']);
    assert.equal(connected.provenance.journal.length,1);const action=connected.provenance.journal[0];assert.equal(action.action,'planetary-knowledge-recon');
    assert.deepEqual(action.payload,{sourceTheaterId:'as_south',targetTheaterId:'as_south',question:'supply',depth:'quick',infiltrationKg:1000,fuelKg:100});assert.equal(action.quote.ok,true);assert.equal(action.result.ok,true);
    assert.match(connected.provenance.derivedStateSha256,hashPattern);
    assert.deepEqual(review.connectedScreenshots,connected.orders.map(o=>({screenshot:o.screenshot,sha256:o.screenshotSha256,executionRunId:build.runId})));
    assert.equal(connected.orders[0].payload.operationMode,'extracting-raid');assert(connected.orders[0].quote.reconFinding);
    assert.equal(connected.orders[1].payload.recipeId,'supply-feed');assert.deepEqual(connected.orders[1].quote.steps.map(s=>s.stage),['deliver','feed']);
  }
  if(['0.49.0','0.50.0'].includes(build.release)){
    const controls=evidence.runningControls;assert.equal(controls?.kind,'v049-running-controls');assert.equal(controls.passed,true);
    assert.equal(controls.build.sourceSha256,currentBuild.sourceSha256);assert.equal(controls.build.assetSha256,currentBuild.assetSha256);assert.equal(controls.build.release,build.release);
    assert.equal(controls.scriptSha256,hash(await readFile(resolve(root,'scripts/planetary-running-controls-v049.mjs'))));
    assert.equal(controls.scenarioHelperSha256,hash(await readFile(resolve(root,'scripts/helpers/v048-active-audit-scenario.mjs'))));
    assert.equal(controls.directSteps,0);assert.equal(controls.reloadExact,true);assert(controls.nativeSeconds>0);assert.deepEqual(controls.errors,[]);
    assert.equal(controls.commands.length,8);assert(controls.commands.every(c=>c.result?.ok));
    assert.equal(controls.controls.length,12);assert(controls.controls.every(c=>c.completed&&Number.isFinite(c.ms)&&c.ms>=0));
    assert(controls.controls.some(c=>c.action==='pause'&&c.expected==='Resume'&&c.pendingNative>0));assert(controls.controls.some(c=>c.action==='speed'&&c.pendingNative>0));
    assert.equal(controls.settlements.length,3);assert(controls.settlements.every(s=>s.pausedElapsed===s.settledElapsed&&hashPattern.test(s.sha256)));
  }
  if(build.release==='0.50.0'){
    const biology=evidence.biologicalReport;assert.equal(biology?.kind,'planetary-biological-v050');assert.equal(biology.passed,true);assert.equal(biology.ciExecution,true);assert.equal(biology.fullOperationCompletion,false);assert.deepEqual(biology.errors,[]);
    assert.equal(biology.build.sourceSha256,currentBuild.sourceSha256);assert.equal(biology.build.assetSha256,currentBuild.assetSha256);assert.equal(biology.build.release,build.release);
    assert.equal(biology.scriptSha256,hash(await readFile(resolve(root,'scripts/planetary-biological-browser-v050.mjs'))));assert.equal(biology.helperSha256,hash(await readFile(resolve(root,'scripts/helpers/v050-biological-scenario.mjs'))));
    assert.deepEqual(biology.provenance.grants,[]);assert.deepEqual(biology.orders.map(o=>o.name),['growth-direction','continuous-relocation','fixed-protective-fold','physical-submerged-passage','finite-prepared-intake']);
    for(const o of biology.orders){assert(o.passed&&o.nativeCommandEquality&&o.reloadVerified);assert.equal(o.width,1440);assert.match(o.screenshotSha256,hashPattern);assert.match(o.afterSha256,hashPattern);}
    assert.deepEqual(review.biologicalScreenshots,biology.orders.map(o=>({screenshot:o.screenshot,sha256:o.screenshotSha256,executionRunId:biology.build.runId})));
  }
  assert.match(review.artifactUrl || '', new RegExp(`^${build.runUrl}/artifacts/[1-9][0-9]*$`));
  return result;
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const evidencePath = process.argv.find(a => a.startsWith('--evidence='))?.slice(11);
  const cloudLocal = process.argv.includes('--cloud-local'), cloudRelease = process.argv.includes('--cloud-release');
  assert(!(cloudLocal && cloudRelease), 'Choose raw cloud QA verification or the separately reviewed cloud release bundle');
  const result = await (cloudLocal ? verifyPlanetaryMindCloudLocal : cloudRelease ? verifyPlanetaryMindCloudRelease : verifyPlanetaryMindBrowser)({...(evidencePath ? {evidencePath} : {})});
  console.log(cloudLocal || cloudRelease ? `Verified ${result.checks} ${cloudRelease ? 'reviewed ' : ''}cloud-local desktop views for exact release ${result.release}, execution ${result.executionId}. Original report/screenshot/export bytes retained; no browser rerun or invented CI execution.` : `Verified ${result.checks} ${result.release==='0.55.0'?'news interaction checks with disclosed mixed input provenance':'earned desktop views'} for exact release ${result.release} from ${result.runUrl}. No browser, campaign or historical-save sweep was run.`);
}
