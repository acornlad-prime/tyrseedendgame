#!/usr/bin/env node
/** Verify completed planetary UI evidence only. Never launch a browser or campaign. */
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {fingerprintFiles} from './build.mjs';
import {createCampaignBuildIdentity} from './verify-campaign-browser.mjs';
import {verifySelectedPlanetaryBrowser} from './planetary-browser-routing.mjs';

export const PLANETARY_BROWSER_FIXTURE = 'tests/fixtures/planetary-invasion-v044/desktop-earned-v1.json.gz.b64';
export const PLANETARY_BROWSER_SNAPSHOTS = ['contested', 'development', 'supply', 'warning', 'neural', 'finale'];
export const PLANETARY_BROWSER_CHECKS = ['earned-global-geography', 'mature-neural-and-shared-attention', 'paid-supply-and-living-custody', 'global-warning-to-paid-response', 'world-harvest-and-fleet'];
export const PLANETARY_BROWSER_PINNED_SOURCES = {
  warning: {path: 'artifacts/planetary-invasion-v044/earned-first-warning.json', rawSha256: '8a892c7a309fca32ad9ad5b62c452667fe79cfdbca7e9a4771758ece6988e0b8'},
  neural: {path: 'artifacts/planetary-invasion-v044/earned-nuclear-attention-01/final.json', rawSha256: '87821113a025081a98deca708864458721bff20250a709871d65eced19478056'},
};
export const PLANETARY_BROWSER_REQUIREMENTS = {
  contested: 'Actual fighting, consumed and secured ground, a paid body, an affordable arrived-formation pursuit and a nonzero-cost defensive refit.',
  development: 'Existing mature and immature anatomy, spendable local reserve and fuel, with an affordable paid growth quote.',
  supply: 'An affordable native-body delivery to a discovered controlled site with its supplied garrison, or an actual paid-artery cargo quote.',
  warning: 'The exact pinned earned-first-warning state, with a current unexpired strike and at least one affordable native response offer. Show the global warning on Organism, then open its exact Operations response.',
  neural: 'The exact pinned earned-nuclear-attention final state, with a connected, supplied mature planetary meld and its authoritative shared attention account.',
  finale: 'A genuinely earned PRE-LAUNCH state: organized resistance defeated; actual world-harvest and fleet accounts; no active event, memory or ending. Keep the real launch readiness/blockers. Never clear an ending to make this input.',
};
export const PLANETARY_BROWSER_RECIPE = 'scripts/planetary-invasion-browser-smoke.mjs';
export const PLANETARY_BROWSER_VERIFIER = 'scripts/verify-planetary-invasion-browser.mjs';
const hash = value => createHash('sha256').update(value).digest('hex');
const hashPattern = /^[a-f0-9]{64}$/;
export const PLANETARY_BROWSER_RESUME = 'tests/fixtures/planetary-invasion-v044/desktop-resume-40083997856.json';
export const PLANETARY_BROWSER_RESUME_SHA256 = '5f8a5e43119843b82dce145328611b7daed190eacf17700e5c9675a45198b4e3';
export const PLANETARY_BROWSER_NEW_CHECKS = PLANETARY_BROWSER_CHECKS.slice(3);
export const PLANETARY_BROWSER_NEW_ORDERS = ['pursuit', 'defense'];
export function priorPlanetaryExecution(evidence) {
  return {kind: 'prior-completed', runId: evidence.runId, runUrl: evidence.runUrl, artifactUrl: evidence.artifactUrl, gitCommit: evidence.build.gitCommit, sourceSha256: evidence.build.sourceSha256};
}
export async function loadPlanetaryBrowserResume({root = process.cwd()} = {}) {
  const bytes = path => readFile(resolve(root, path));
  const raw = await bytes(PLANETARY_BROWSER_RESUME);
  assert.equal(hash(raw), PLANETARY_BROWSER_RESUME_SHA256, 'Pinned partial evidence changed; never silently inherit different prior results');
  const evidence = JSON.parse(raw), prior = evidence.priorReport;
  assert.equal(evidence.kind, 'planetary-browser-partial-resume');
  assert.equal(evidence.runId, 40083997856);
  assert.equal(evidence.runUrl, `https://github.com/acornlad-prime/tyrseedendgame/actions/runs/${evidence.runId}`);
  assert.equal(evidence.artifactUrl, `${evidence.runUrl}/artifacts/12556322391`);
  assert.equal(prior.passed, false, 'This is a partial prior run, not completed current-head acceptance');
  assert.equal(prior.browserChecksRun, true); assert.deepEqual(prior.errors, []);
  assert(prior.failure, 'Keep the original failed-run metadata rather than declaring that entire run passed');
  assert.equal(prior.speedSample, undefined, 'The one timing observation must be genuinely unreached');
  assert.equal(prior.nuclearWarning, undefined); assert.equal(prior.finale, undefined);
  assert.equal(prior.gitCommit, evidence.build.gitCommit);
  assert.equal(prior.sourceSha256, evidence.build.sourceSha256);
  assert.equal(evidence.sourceManifest.sourceSha256, evidence.build.sourceSha256);
  assert.deepEqual(prior.checks.map(c => c.name), PLANETARY_BROWSER_CHECKS.slice(0, 3));
  assert.deepEqual(prior.orders.map(o => o.name), ['growth', 'supply']);
  assert.deepEqual(evidence.resumeOnly.executeChecks, PLANETARY_BROWSER_NEW_CHECKS);
  assert.deepEqual(evidence.resumeOnly.executeOrders, PLANETARY_BROWSER_NEW_ORDERS);
  assert.equal(evidence.resumeOnly.timingWindows, 1);
  assert.equal(evidence.resumeOnly.observationSeconds, 10);
  for (const check of prior.checks) {
    assert.equal(check.passed, true); assert.equal(check.failure, undefined);
    assert.equal(check.inherited, undefined); assert.match(check.screenshotSha256, hashPattern);
  }
  for (const order of prior.orders) {
    assert.equal(order.quote.ok, true); assert.equal(order.costVerified, true); assert.equal(order.reloadVerified, true);
  }
  assert.equal(evidence.review.screenshotsReviewed, true);
  assert.equal(evidence.review.runId, evidence.runId);
  assert.deepEqual(evidence.review.screenshots, prior.checks.map(c => c.screenshot));
  assert.deepEqual(prior.inputs, [{path: PLANETARY_BROWSER_FIXTURE, sha256: hash(await bytes(PLANETARY_BROWSER_FIXTURE))}], 'Resume must use the exact earlier earned bundle');
  for (const file of evidence.sourceManifest.stableFiles) assert.equal(hash(await bytes(file.path)), file.sha256, `Resume invalidated by ${file.path}`);
  const current = await fingerprintFiles(resolve(root, 'src'));
  const oldFiles = evidence.sourceManifest.files;
  assert.deepEqual(current.files.map(f => `src/${f.path}`), oldFiles.map(f => f.path), 'Runtime source set changed after prior captures');
  const changed = current.files.flatMap((file, i) => file.sha256 === oldFiles[i].sha256 ? [] : [{path: `src/${file.path}`, beforeSha256: oldFiles[i].sha256, afterSha256: file.sha256}]);
  assert.deepEqual(changed, evidence.allowedRuntimeDelta.map(({reason, ...identity}) => identity), 'Only the exact reviewed closed-history compaction may reuse these prior captures');
  assert.deepEqual(changed.map(c => c.path), ['src/planetary-war.js']);
  return {evidence, provenance: {kind: 'failed-and-unreached-only', evidencePath: PLANETARY_BROWSER_RESUME, evidenceSha256: hash(raw), priorRunId: evidence.runId, priorRunUrl: evidence.runUrl, priorArtifactUrl: evidence.artifactUrl, priorReportSha256: evidence.originalReportSha256, priorBuildIdentitySha256: evidence.originalBuildIdentitySha256, priorBuild: evidence.build, currentSourceSha256: current.sha256, verifiedRuntimeDelta: evidence.allowedRuntimeDelta, preservedChecks: prior.checks.map(c => c.name), preservedOrders: prior.orders.map(o => o.name), currentChecks: PLANETARY_BROWSER_NEW_CHECKS, currentOrders: PLANETARY_BROWSER_NEW_ORDERS, priorScreenshotReview: evidence.review}};
}


export async function verifyPlanetaryInvasionBrowser({root = process.cwd()} = {}) {
  const bytes = path => readFile(resolve(root, path));
  const evidence = JSON.parse(await bytes('docs/qa/planetary-invasion-browser.json'));
  const build = await createCampaignBuildIdentity({root, runId: evidence.build?.runId, gitCommit: evidence.build?.gitCommit});
  assert.equal(evidence.kind, 'planetary-invasion-release');
  assert.equal(evidence.passed, true);
  assert.deepEqual(evidence.build, build, 'The completed run must match every current source/build byte');
  const r = evidence.report;
  const resume = await loadPlanetaryBrowserResume({root});
  assert.deepEqual(r.resume, resume.provenance, 'Partial reuse must retain its original run, artifact, source delta and review provenance');
  assert.equal(r.executionScope, 'failed-and-unreached-only');
  const prior = resume.evidence.priorReport, priorExecution = priorPlanetaryExecution(resume.evidence);
  const currentExecution = {kind: 'current-resume', runId: build.runId, runUrl: build.runUrl, gitCommit: build.gitCommit, sourceSha256: build.sourceSha256};
  assert.equal(r.kind, 'planetary-invasion-desktop-acceptance');
  assert.equal(r.passed, true);
  assert.equal(r.browserChecksRun, true);
  assert.equal(r.campaignAcceptance, false, 'Bounded UI acceptance is not a full campaign run');
  assert.equal(r.normalSpeedCampaign, false);
  assert.equal(r.preflightPassed, undefined, 'Preflight alone is not browser acceptance');
  assert.deepEqual(r.errors, []);
  assert.equal(r.failure, undefined);
  assert.equal(r.sourceSha256, build.sourceSha256);
  assert.equal(r.release, build.release);
  assert.equal(r.gitCommit, build.gitCommit);
  assert.equal(r.recipeSha256, hash(await bytes(PLANETARY_BROWSER_RECIPE)));
  assert.equal(r.verifierSha256, hash(await bytes(PLANETARY_BROWSER_VERIFIER)));
  assert.equal(r.workflowSha256, hash(await bytes('.github/workflows/pages.yml')));
  assert.deepEqual(r.inputs, [{path: PLANETARY_BROWSER_FIXTURE, sha256: hash(await bytes(PLANETARY_BROWSER_FIXTURE))}]);
  assert.deepEqual(r.provenance?.assistance, []);
  assert(r.provenance?.earned && typeof r.provenance.earned === 'object');
  assert.deepEqual(Object.keys(r.provenance.snapshots).sort(), [...PLANETARY_BROWSER_SNAPSHOTS].sort());
  for (const s of Object.values(r.provenance.snapshots)) {
    assert(Number.isFinite(s.elapsed) && s.elapsed > 0);
    assert.match(s.stateSha256, hashPattern);
    assert.match(s.rawSha256, hashPattern);
  }
  for (const [id, source] of Object.entries(PLANETARY_BROWSER_PINNED_SOURCES)) {
    assert.equal(r.provenance.snapshots[id].rawSha256, source.rawSha256, `${id}: use the exact earned source`);
    assert.equal(r.provenance.snapshots[id].sourcePath, source.path);
  }
  assert.deepEqual(r.checks.map(c => `${c.width}:${c.name}`).sort(), PLANETARY_BROWSER_CHECKS.map(n => `1440:${n}`).sort());
  for (const c of r.checks) {
    assert.equal(c.passed, true);
    assert.equal(c.screenshot, `${c.name}-1440.png`);
    assert.match(c.screenshotSha256, hashPattern);
    assert.equal(c.failure, undefined);
    const old = prior.checks.find(check => check.name === c.name);
    if (old) assert.deepEqual(c, {...old, inherited: true, execution: priorExecution}, 'Prior capture must be unchanged and explicitly attributed to its original build');
    else {assert.equal(c.inherited, undefined); assert.deepEqual(c.execution, currentExecution);}
  }
  assert.deepEqual(r.orders.map(o => o.name).sort(), ['growth', 'supply', 'pursuit', 'defense'].sort());
  for (const o of r.orders) {
    assert.equal(o.quote.ok, true);
    assert.equal(o.costVerified, true);
    assert.equal(o.reloadVerified, true);
    assert.match(o.beforeSha256, hashPattern);
    assert.match(o.afterSha256, hashPattern);
    const old = prior.orders.find(order => order.name === o.name);
    if (old) assert.deepEqual(o, {...old, inherited: true, execution: priorExecution}, 'Prior successful command evidence must remain unchanged');
    else {assert.equal(o.inherited, undefined); assert.deepEqual(o.execution, currentExecution);}
  }
  assert(r.orders.find(o => o.name === 'growth').quote.costKg > 0);
  assert(r.orders.find(o => o.name === 'defense').quote.costKg > 0);
  assert(r.orders.find(o => o.name === 'pursuit').quote.fuelKg > 0);
  assert(r.orders.find(o => o.name === 'supply').quote.amountKg > 0);
  assert.deepEqual(r.development, prior.development);
  assert.deepEqual(r.neural, prior.neural);
  assert.deepEqual(r.sectionSources, {development: priorExecution, neural: priorExecution, militaryChoices: currentExecution, nuclearWarning: currentExecution, finale: currentExecution, speedSample: currentExecution});
  assert.deepEqual(r.checks.filter(c => !c.inherited).map(c => c.name), PLANETARY_BROWSER_NEW_CHECKS);
  assert.deepEqual(r.orders.filter(o => !o.inherited).map(o => o.name), PLANETARY_BROWSER_NEW_ORDERS);
  assert.equal(r.development?.matureAndImmatureVisible, true);
  assert.equal(r.militaryChoices?.pursuitReviewed, true);
  assert.equal(r.neural?.matureMeldVisible, true);
  assert.equal(r.neural.sharedAttentionVisible, true);
  assert(r.neural.matureKg > 0 && r.neural.effectiveMatureKg > 0 && r.neural.connected);
  assert(r.neural.attention.capacity > 0 && r.neural.addedAttention > 0);
  assert.equal(r.nuclearWarning?.outsideOperationsTab, 'body');
  assert.equal(r.nuclearWarning.bannerVisible, true);
  assert.equal(r.nuclearWarning.bannerCount, 1);
  assert.equal(r.nuclearWarning.openedThreatenedTheater, true);
  assert.equal(r.nuclearWarning.responseReviewed, true);
  assert.equal(r.nuclearWarning.responseQuote.ok, true);
  assert.equal(r.nuclearWarning.navigationAndReviewReadOnly, true);
  assert(r.nuclearWarning.remainingNativeSeconds > 0);
  assert.equal(r.finale.readinessMatchesPublicQuote, true);
  assert.equal(r.finale.launchedThroughUi, true);
  assert.equal(r.finale.terminalReloadVerified, true);
  assert(r.finale.terminalAccount.fleetKg > 0);
  assert.equal(r.finale.terminalAccount.populationOutcomes.independentEarthAndTransitPeople, 0);
  assert.equal(r.finale.harvestVisible, true);
  assert.equal(r.speedSample.requestedSpeed, 10);
  assert.equal(r.speedSample.observationSeconds, 10);
  assert.equal(r.speedSample.directSteps, 0);
  assert.equal(r.speedSample.projectionPolls, 0);
  assert(Number.isFinite(r.speedSample.wallSeconds) && r.speedSample.wallSeconds >= 10);
  assert(Number.isFinite(r.speedSample.nativeSeconds) && r.speedSample.nativeSeconds > 0);
  const review = evidence.review;
  assert.equal(review?.screenshotsReviewed, true);
  assert.equal(review.runId, build.runId);
  assert.equal(review.runUrl, build.runUrl);
  assert.deepEqual(review.reviewedWidths, [1440]);
  assert.deepEqual([...review.screenshots].sort(), PLANETARY_BROWSER_CHECKS.map(n => `${n}-1440.png`).sort());
  assert.match(review.artifactUrl || '', new RegExp(`^${build.runUrl}/artifacts/[1-9][0-9]*$`));
  assert.deepEqual(review.screenshotSources, r.checks.map(c => ({screenshot: c.screenshot, runId: c.inherited ? resume.evidence.runId : build.runId, runUrl: c.inherited ? resume.evidence.runUrl : build.runUrl, artifactUrl: c.inherited ? resume.evidence.artifactUrl : review.artifactUrl})), 'Review must distinguish three earlier images from the two new captures');
  return {passed: true, runUrl: build.runUrl, release: build.release, checks: r.checks.length, priorChecks: prior.checks.length, currentChecks: PLANETARY_BROWSER_NEW_CHECKS.length};
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const r = await verifySelectedPlanetaryBrowser({verifyLegacy: verifyPlanetaryInvasionBrowser});
  console.log(`Verified ${r.selectedRelease}: ${r.checks} completed desktop captures for exact release ${r.release} from ${r.runUrl}. No browser rerun or broad test suite.`);
}
