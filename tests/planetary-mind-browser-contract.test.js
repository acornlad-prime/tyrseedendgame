/** Metadata-only acceptance contract checks, not authored gameplay fixtures. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {MIND_CHECKS, MIND_SUPPORTED, MIND_IDENTITY_FILES, MIND_REQUIREMENTS, MIND_CLOUD_REPORT_KIND, MIND_CLOUD_REPORT_PATH, MIND_CLOUD_RELEASE_KIND, MIND_CLOUD_IDENTITY_FILES, MIND_CLOUD_RELEASE_IDENTITY_FILES, inspectMindFleet, isReturnedMindHunt, mindCloudOrigin, mindExecutionIdentity, validateMindInputSelection} from '../scripts/helpers/planetary-mind-browser-checkpoint.mjs';
import {validateMindBrowserReport, validateMindCloudLocalReport, validateMindExecution, validateMindCloudReview, verifyMindCloudFiles} from '../scripts/verify-planetary-mind-browser.mjs';
import {PLANETARY_MIND_SELECTION, PLANETARY_LEGACY_SENTINEL, PLANETARY_RELEASE_ENTRYPOINT, PLANETARY_RELEASE_ROUTING, PLANETARY_RELEASE_WORKFLOW, selectPlanetaryBrowserRelease, verifySelectedPlanetaryBrowser} from '../scripts/planetary-browser-routing.mjs';

test('desktop selection requires explicit real Earth and ending descriptors, never support-only completion', () => {
  const partial = {kind: 'planetary-mind-desktop-inputs', version: 1, assistance: [], snapshots: {supported: MIND_SUPPORTED}};
  assert.throws(() => validateMindInputSelection(partial));
  // These descriptors test schema only. No state or claimed earned fixture is created.
  const full = {...partial, snapshots: {...partial.snapshots, earth: {path: 'test-only-earth.json', manifestPath: 'test-only-earth-manifest.json', stateSha256: 'a'.repeat(64)}, terminal: {path: 'test-only-terminal.json', manifestPath: 'test-only-terminal-manifest.json', stateSha256: 'b'.repeat(64)}}};
  assert.equal(validateMindInputSelection(full), full);
  assert.throws(() => validateMindInputSelection({...full, assistance: ['grant']}));
  assert.throws(() => validateMindInputSelection({...full, snapshots: {...full.snapshots, terminal: full.snapshots.earth}}));
});

test('native preflight cannot be promoted to browser evidence; scope remains four desktop captures', () => {
  assert.throws(() => validateMindBrowserReport({kind: 'planetary-mind-native-preflight', passed: true, browserChecksRun: false}));
  assert.throws(() => validateMindBrowserReport({kind: 'planetary-mind-desktop-acceptance', version: 1, passed: true, browserChecksRun: false}));
  assert.equal(MIND_CHECKS.length, 4);
  assert(MIND_CHECKS.includes('terminal-predatory-earth'));
});

test('cloud-local provenance has a distinct origin and cannot masquerade as a CI run', () => {
  // Execution metadata only, not an actual claimed run or earned gameplay state.
  const origin = mindCloudOrigin({executionId: '01234567-89ab-4cde-8fab-0123456789ab', startedAt: '2026-10-25T00:00:00.000Z'}), sourceSha256 = 'a'.repeat(64);
  assert.deepEqual([origin.runId, origin.runUrl, origin.gitCommit], [null, null, null]);
  const execution = {...mindExecutionIdentity({cloudOrigin: origin, sourceSha256}), browser: {engine: 'chromium', version: 'metadata-test', playwrightVersion: 'metadata-test', nodeVersion: 'metadata-test', executablePath: '/usr/bin/chromium', launcherSha256: 'b'.repeat(64), browserBinaryPath: '/usr/lib/chromium/chromium', browserBinarySha256: 'b'.repeat(64), playwrightSha256: 'b'.repeat(64), playwrightCoreSha256: 'b'.repeat(64), headless: true}};
  assert.doesNotThrow(() => validateMindExecution(execution, sourceSha256, {cloudLocal: true}));
  assert.throws(() => validateMindExecution(execution, sourceSha256), /CI execution contract/);
  for (const patch of [{runId: 123}, {runUrl: 'https://github.com/acornlad-prime/tyrseedendgame/actions/runs/123'}, {gitCommit: 'c'.repeat(40)}, {kind: 'github-actions'}, {browser: undefined}]) assert.throws(() => validateMindExecution({...execution, ...patch}, sourceSha256, {cloudLocal: true}));
  assert.throws(() => validateMindExecution(execution, 'd'.repeat(64), {cloudLocal: true}));
  assert.throws(() => mindCloudOrigin({...origin, executionId: 'fake-ci-id'}));
  assert.throws(() => validateMindBrowserReport({kind: MIND_CLOUD_REPORT_KIND, version: 1, passed: true, browserChecksRun: true}));
  assert.throws(() => validateMindCloudLocalReport({kind: 'planetary-mind-desktop-acceptance', version: 1, passed: true, browserChecksRun: true}));
});

test('cloud QA binds executed recipes while CI keeps strict workflow and release-verifier fingerprints', () => {
  assert(MIND_CLOUD_IDENTITY_FILES.includes('scripts/planetary-mind-browser-smoke.mjs'));
  assert(MIND_CLOUD_IDENTITY_FILES.includes('scripts/helpers/planetary-mind-browser-checkpoint.mjs'));
  assert(MIND_CLOUD_IDENTITY_FILES.includes(PLANETARY_RELEASE_ROUTING), 'The selector is actually executed during QA');
  for (const path of ['scripts/verify-planetary-mind-browser.mjs', '.github/workflows/checkpoint.yml', PLANETARY_RELEASE_ENTRYPOINT, PLANETARY_RELEASE_WORKFLOW]) {
    assert(MIND_IDENTITY_FILES.includes(path), 'CI retains its exact release identity');
    assert(!MIND_CLOUD_IDENTITY_FILES.includes(path), 'Cloud QA must not claim to execute future release routing');
    assert(MIND_CLOUD_RELEASE_IDENTITY_FILES.includes(path), 'Future approved routing needs a separate review');
  }
  assert.deepEqual([...MIND_CLOUD_IDENTITY_FILES, ...MIND_CLOUD_RELEASE_IDENTITY_FILES].sort(), [...MIND_IDENTITY_FILES].sort());
});

test('cloud screenshot bundle rejects path substitution before reading any outside file', async () => {
  const metadata = {kind: MIND_CLOUD_REPORT_KIND, checks: MIND_CHECKS.map(name => ({name, screenshot: `${name}-1440.png`}))};
  metadata.checks[0].screenshot = '../outside.png';
  await assert.rejects(verifyMindCloudFiles(metadata, {directory: '/unused-metadata-test'}), /outside\.png/);
});

test('reviewed cloud envelope pins original report bytes and per-capture origin without claiming a GitHub artifact', () => {
  // Schema-only descriptors; no report file, screenshots, save or earned evidence is generated.
  const executionId = '01234567-89ab-4cde-8fab-0123456789ab', reportSha256 = 'a'.repeat(64);
  const routing = Object.fromEntries(MIND_CLOUD_RELEASE_IDENTITY_FILES.map(path => [path, 'c'.repeat(64)]));
  const report = {kind: MIND_CLOUD_REPORT_KIND, build: {cloudOrigin: {executionId}}, checks: MIND_CHECKS.map(name => ({screenshot: `${name}-1440.png`, screenshotSha256: 'b'.repeat(64), execution: {executionId}}))};
  const evidence = {kind: MIND_CLOUD_RELEASE_KIND, passed: true, reportPath: MIND_CLOUD_REPORT_PATH, reportSha256, review: {screenshotsReviewed: true, executionOrigin: 'cloud-local', executionId, reviewedWidths: [1440], screenshots: report.checks.map(c => ({screenshot: c.screenshot, sha256: c.screenshotSha256, executionId})), releaseRouting: {kind: 'separate-static-integrity-review', staticChecksReviewed: true, files: routing}}};
  assert.doesNotThrow(() => validateMindCloudReview(evidence, report, reportSha256, routing));
  for (const patch of [{reportPath: '../substitute.json'}, {reportSha256: 'c'.repeat(64)}, {passed: false}, {kind: 'planetary-mind-release'}]) assert.throws(() => validateMindCloudReview({...evidence, ...patch}, report, reportSha256, routing));
  for (const patch of [{screenshotsReviewed: false}, {runId: 123}, {artifactUrl: 'https://github.com/example/artifact'}, {screenshots: []}, {executionOrigin: 'github-actions'}, {releaseRouting: {kind: 'separate-static-integrity-review', staticChecksReviewed: false, files: routing}}]) assert.throws(() => validateMindCloudReview({...evidence, review: {...evidence.review, ...patch}}, report, reportSha256, routing));
  assert.throws(() => validateMindCloudReview(evidence, report, reportSha256, {...routing, '.github/workflows/checkpoint.yml': 'd'.repeat(64)}), /separately/);
});

test('optional fleet metadata needs no readiness or launch, while a recorded milestone must remain nonterminal', () => {
  // Metadata only: these are not gameplay states, earned fixtures or acceptance evidence.
  const absent = Object.freeze({milestoneAt: null, ending: null, elapsed: 100});
  assert.deepEqual(inspectMindFleet(absent), {kind: 'not-recorded-optional', at: null, required: false, actionExecuted: false, ending: null});
  const recorded = Object.freeze({milestoneAt: 75, ending: null, elapsed: 100});
  assert.deepEqual(inspectMindFleet(recorded), {kind: 'earned-recorded-nonterminal', at: 75, required: false, actionExecuted: false, ending: null});
  assert.throws(() => inspectMindFleet({...recorded, ending: {kind: 'planetary-devouring'}}), /must remain nonterminal/);
  for (const milestoneAt of [-1, 101, NaN]) assert.throws(() => inspectMindFleet({...recorded, milestoneAt}), /actual recorded fleet milestone time/);
  assert.match(MIND_REQUIREMENTS.earth, /Fleet readiness, launch and Luna are not prerequisites/);
});

test('desktop recipes never quote or execute a fleet launch to manufacture acceptance', async () => {
  for (const path of ['../scripts/helpers/planetary-mind-browser-checkpoint.mjs', '../scripts/planetary-mind-browser-smoke.mjs', '../scripts/verify-planetary-mind-browser.mjs']) {
    const source = await readFile(new URL(path, import.meta.url), 'utf8');
    assert.doesNotMatch(source, /planetary-invasion-launch|ui-command-required|ui-command-nonterminal/, path);
  }
});

test('returned-hunt metadata accepts paid partial-quality fragment contact, not zero quality or an unresolved approach', () => {
  // Only the selection predicate is exercised here. No authored save is promoted to earned input.
  for (const tactic of ['fragment', 'envelop']) for (const guidanceQuality of [.01, .772, 1]) {
    assert.equal(isReturnedMindHunt(Object.freeze({tactic, status: 'returned', intercepted: true, encounterResolved: true, guidanceQuality})), true);
  }
  const returned = {tactic: 'fragment', status: 'returned', intercepted: true, encounterResolved: true, guidanceQuality: .772};
  for (const patch of [{status: 'reaching'}, {status: 'intercepting'}, {status: 'returning'}, {status: 'lost'}, {intercepted: false}, {encounterResolved: false}, {guidanceQuality: 0}, {guidanceQuality: -1}, {guidanceQuality: 1.01}, {guidanceQuality: NaN}]) assert.equal(isReturnedMindHunt({...returned, ...patch}), false);
});

const absent = () => Object.assign(new Error('No selected file in metadata test'), {code: 'ENOENT'});
const inspectMetadata = (selection, sentinel = true) => async path => {
  const present = path.endsWith(PLANETARY_MIND_SELECTION) ? selection : path.endsWith(PLANETARY_LEGACY_SENTINEL) ? sentinel : false;
  if (!present) throw absent();
  return {isFile: () => true};
};

test('absent selection keeps the strict v0.44 verifier; selected v0.45 failure never falls back', async () => {
  const calls = [];
  const verifyLegacy = async () => {calls.push('legacy'); return {passed: true};};
  const verifyMind = async () => {calls.push('mind'); throw Error('Incomplete earned v0.45 evidence');};
  const legacy = await verifySelectedPlanetaryBrowser({inspect: inspectMetadata(false), verifyLegacy, verifyMind});
  assert.equal(legacy.selectedRelease, 'planetary-invasion-v044'); assert.deepEqual(calls, ['legacy']);
  calls.length = 0;
  await assert.rejects(verifySelectedPlanetaryBrowser({inspect: inspectMetadata(true), verifyLegacy, verifyMind}), /Incomplete earned v0.45 evidence/);
  assert.deepEqual(calls, ['mind']);
});

test('selection errors and missing unchanged-Pages sentinel fail closed without creating files', async () => {
  assert.deepEqual(await selectPlanetaryBrowserRelease({inspect: inspectMetadata(true)}), {kind: 'planetary-mind-v045', selectionPath: PLANETARY_MIND_SELECTION});
  await assert.rejects(selectPlanetaryBrowserRelease({inspect: inspectMetadata(true, false)}), {code: 'ENOENT'});
  await assert.rejects(selectPlanetaryBrowserRelease({inspect: async () => {throw Object.assign(Error('Access denied'), {code: 'EACCES'});}}), {code: 'EACCES'});
  await assert.rejects(selectPlanetaryBrowserRelease({inspect: async () => ({isFile: () => false})}), /actual file/);
});

// Evaluate only the checked-in GitHub boolean conditions. No run body executes.
const workflowSteps = text => text.split(/^ {6}- name: /m).slice(1).map(section => ({name: section.split('\n')[0], condition: section.match(/^ {8}if: (.+)$/m)?.[1] || 'true', run: section.match(/^ {8}run: (.+)$/m)?.[1] || ''}));
const enabled = (step, {checkpoint, selected, legacy = true, cloud = false}) => {
  const env = {HIVE_CAMPAIGN_MODE: String(checkpoint), CAMPAIGN_BROWSER_MODE: String(checkpoint), BODY_ENGAGEMENT_MODE: 'false'};
  const github = {ref: checkpoint ? 'refs/heads/development/connected-pacing-v043' : 'refs/heads/main', head_ref: '', event_name: 'push', event: {inputs: {}}};
  const hashFiles = path => path === PLANETARY_MIND_SELECTION ? selected ? 'selected-file-hash' : '' : path === PLANETARY_LEGACY_SENTINEL ? legacy ? 'immutable-v044-fixture-hash' : '' : path === MIND_CLOUD_REPORT_PATH && cloud ? 'original-cloud-report-hash' : '';
  const condition = step.condition.replace(/^\$\{\{\s*/, '').replace(/\s*\}\}$/, '');
  return Function('env', 'github', 'hashFiles', 'startsWith', `return (${condition});`)(env, github, hashFiles, (value, prefix) => String(value || '').startsWith(prefix));
};

test('marked checkpoint chooses only v0.45; unchanged Pages verifies without a browser rerun', async () => {
  const checkpointText = await readFile(new URL('../.github/workflows/checkpoint.yml', import.meta.url), 'utf8');
  const pagesBytes = await readFile(new URL('../.github/workflows/pages.yml', import.meta.url));
  assert.equal(createHash('sha256').update(pagesBytes).digest('hex'), '04ba7d383f693f69d518501f93eefc1f090c9c9c4f4feacc6e9c38fab6107d35', 'Keep the accepted v0.44 Pages workflow byte-identical');
  assert.match(checkpointText, /branches: \[development\/connected-pacing-v043\]/);
  assert.match(checkpointText, /startsWith\(github\.event\.head_commit\.message, '\[lh-checkpoint\] '\)/);
  const browser = step => /node scripts\/[a-z-]*browser-smoke\.mjs|npm run test:browser/.test(step.run);
  const checkpointSteps = workflowSteps(checkpointText), pagesSteps = workflowSteps(pagesBytes.toString());
  for (const [selected, legacy, expected] of [[true, true, 'Planetary mind focused earned desktop acceptance'], [false, true, 'Planetary invasion focused earned desktop acceptance'], [false, false, 'Spreading hive desktop controls and paid genetics']]) {
    assert.deepEqual(checkpointSteps.filter(s => browser(s) && enabled(s, {checkpoint: true, selected, legacy})).map(s => s.name), [expected]);
  }
  assert.equal(enabled(checkpointSteps.find(s => s.name === 'Preserve exact campaign browser build identity'), {checkpoint: true, selected: true}), false, 'v0.45 uses its focused identity, not the unrelated historic fixture identity');
  assert.deepEqual(pagesSteps.filter(s => browser(s) && enabled(s, {checkpoint: false, selected: true})), []);
  assert.equal(enabled(pagesSteps.find(s => s.name === 'Install browser test runner'), {checkpoint: false, selected: true}), false);
  const releaseGate = pagesSteps.find(s => s.name === 'Verify completed planetary desktop evidence (no browser rerun)');
  assert.equal(enabled(releaseGate, {checkpoint: false, selected: true}), true);
  assert.match(releaseGate.run, /node scripts\/verify-planetary-invasion-browser\.mjs$/);
  for (const path of [PLANETARY_RELEASE_ENTRYPOINT, PLANETARY_RELEASE_ROUTING, PLANETARY_RELEASE_WORKFLOW, '.github/workflows/checkpoint.yml']) assert(MIND_IDENTITY_FILES.includes(path), `${path} must be pinned in the new build identity`);
});

test('segregated future checkpoint verifies and archives cloud evidence without a browser rerun', {skip: !process.env.PLANETARY_MIND_PENDING_WORKFLOW}, async () => {
  // An explicit candidate path is a static review only. Never execute or apply it.
  const candidate = await readFile(process.env.PLANETARY_MIND_PENDING_WORKFLOW, 'utf8'), steps = workflowSteps(candidate);
  const preservedCloud = steps.find(s => s.name === 'Planetary mind preserved cloud desktop evidence (no browser rerun)');
  assert(preservedCloud);
  assert.equal(enabled(preservedCloud, {checkpoint: true, selected: true, cloud: true}), true);
  assert.equal(enabled(preservedCloud, {checkpoint: true, selected: true, cloud: false}), false);
  assert.deepEqual(steps.filter(s => /node scripts\/[a-z-]*browser-smoke\.mjs|npm run test:browser/.test(s.run) && enabled(s, {checkpoint: true, selected: true, cloud: true})), [], 'Completed cloud browser checks must not run again on the future marked checkpoint');
  assert.match(candidate, /node scripts\/verify-planetary-mind-browser\.mjs --cloud-release --evidence=docs\/qa\/planetary-mind-browser\.json/);
  assert.match(candidate, /cp docs\/qa\/planetary-mind-cloud-local\/result\.json/);
});

test('legacy verification logic is unchanged; only the declared CLI routing is new', async () => {
  const source = await readFile(new URL('../scripts/verify-planetary-invasion-browser.mjs', import.meta.url), 'utf8');
  const withoutRouting = source
    .replace("import {verifySelectedPlanetaryBrowser} from './planetary-browser-routing.mjs';\n", '')
    .replace('const r = await verifySelectedPlanetaryBrowser({verifyLegacy: verifyPlanetaryInvasionBrowser});', 'const r = await verifyPlanetaryInvasionBrowser();')
    .replace('console.log(`Verified ${r.selectedRelease}: ${r.checks} completed desktop captures for exact release ${r.release} from ${r.runUrl}. No browser rerun or broad test suite.`);', 'console.log(`Verified ${r.priorChecks} explicitly retained prior captures plus ${r.currentChecks} new captures for exact release ${r.release} from ${r.runUrl}. No browser rerun or broad test suite.`);');
  assert.equal(createHash('sha256').update(withoutRouting).digest('hex'), 'b1a511371ff54e63def54336c20ab0f8477dccd06f5afd65767aaf1983fc5c6e', 'No legacy identity, recipe or evidence checks may be weakened to accommodate the dispatcher');
});
