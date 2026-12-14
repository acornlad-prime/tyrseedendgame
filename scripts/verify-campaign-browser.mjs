#!/usr/bin/env node
/** Reuse only completed, source/build/recipe-locked CI browser evidence.
 * This verifier never runs a browser or reconstructs a campaign. The combined
 * envelope embeds both original result.json reports unchanged and the CI build
 * identity, then adds the actual screenshot review. It is not campaign pacing.
 */
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {fingerprintFiles, BUNDLED_ENTRYPOINTS} from './build.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const hashPattern = /^[a-f0-9]{64}$/;
const commitPattern = /^[a-f0-9]{40}$/;
const runBase = 'https://github.com/acornlad-prime/tyrseedendgame/actions/runs/';
export const CAMPAIGN_BROWSER_RECIPES = {
  communityHunting: {
    path: 'scripts/community-hunting-browser-smoke.mjs', directory: 'community-hunting', kind: 'authored-interface-acceptance',
    checks: ['community-and-preparation', 'paused-save-reopen', 'native-contact-modal-pauses', 'living-group-custody', 'funded-response-process', 'funded-response-release', 'repeated-tailored-route-and-persistent-cases'],
  },
  campaignCommand: {
    path: 'scripts/campaign-command-browser-smoke.mjs', directory: 'campaign-command', kind: 'bounded-interface-acceptance',
    checks: ['fresh-unassisted-one-times', 'native-command-scope', 'actual-add-front-and-supply-route', 'actual-paid-order-and-reserve', 'pause-save-reopen-cancel', 'multiple-fronts-one-context', 'known-campaign-map-projection', 'map-to-same-command-front', 'v040-native-network-inspector', 'v040-installed-anatomy-and-measured-flow', 'v040-final-undertaking-native-guards', 'v040-compact-predatory-anatomy', 'v040-distinct-predatory-choices', 'v040-paid-predatory-refit'],
  },
};
export const requiredCampaignScreenshots = () => Object.values(CAMPAIGN_BROWSER_RECIPES).flatMap(recipe => [1440, 390].flatMap(width => recipe.checks.map(name => `${recipe.directory}/${name}-${width}.png`)));

export async function createCampaignBuildIdentity({root = process.cwd(), runId = process.env.GITHUB_RUN_ID, gitCommit = process.env.GITHUB_SHA} = {}) {
  const bytes = path => readFile(resolve(root, path));
  const manifestBytes = await bytes('dist/build-manifest.json'), build = JSON.parse(manifestBytes);
  const sources = await fingerprintFiles(resolve(root, 'src'));
  assert.equal(build.schemaVersion, 1); assert.match(build.sourceSha256, hashPattern); assert.match(build.assetSha256, hashPattern);
  assert.equal(build.sourceSha256, sources.sha256, 'Build is stale for the current runtime');
  assert.deepEqual(build.inputs, sources.files.map(file => ({...file, path: `src/${file.path}`})), 'Build source manifest must be complete');
  assert.deepEqual(build.entrypoints, BUNDLED_ENTRYPOINTS);
  assert.equal(build.assetPath, `assets/${build.assetSha256.slice(0, 16)}`);
  const outputs = await fingerprintFiles(resolve(root, 'dist', build.assetPath));
  assert.equal(outputs.sha256, build.assetSha256, 'Shipped asset bytes changed'); assert.deepEqual(outputs.files, build.outputs, 'Shipped output manifest must be complete');
  const packageBytes = await bytes('package.json'), sourceIndex = await bytes('index.html'), index = await bytes('dist/index.html'), favicon = await bytes('favicon.svg');
  assert.equal(build.release, JSON.parse(packageBytes).version);
  assert.equal(index.toString(), sourceIndex.toString().replaceAll('./src/', `./${build.assetPath}/`).replace('</head>', `  <meta name="game-release" content="${build.release}" />\n</head>`), 'Built entrypoint differs from the current source entrypoint');
  assert.equal(sha(await bytes('dist/favicon.svg')), sha(favicon)); assert.equal((await bytes('dist/.nojekyll')).length, 0);
  assert.match(gitCommit || '', commitPattern, 'Actual CI source commit is required');
  const id = Number(runId); assert.ok(Number.isSafeInteger(id) && id > 0, 'Actual CI run ID is required');
  const fixturePaths = ['tests/fixtures/early-organism/earned-hunt-v2-targeted/aftermath.json', 'tests/fixtures/release-ui-v1/manifest.json', 'tests/fixtures/release-ui-v1/snapshots.json.gz.b64'];
  const fixtureInputs = await Promise.all(fixturePaths.map(async path => ({path, sha256: sha(await bytes(path))})));
  const helperFingerprint = await fingerprintFiles(resolve(root, 'scripts/helpers'));
  return {
    schemaVersion: 1, gitCommit, runId: id, runUrl: `${runBase}${id}`, release: build.release,
    sourceSha256: build.sourceSha256, assetSha256: build.assetSha256, assetPath: build.assetPath,
    manifestSha256: sha(manifestBytes), indexSha256: sha(index), sourceIndexSha256: sha(sourceIndex), faviconSha256: sha(favicon),
    buildRecipeSha256: sha(await bytes('scripts/build.mjs')), packageSha256: sha(packageBytes), lockfileSha256: sha(await bytes('package-lock.json')),
    fixtureInputs, fixtureHelpersSha256: helperFingerprint.sha256,
  };
}

export function validateCampaignBrowserEvidence(evidence, {build, recipeHashes}) {
  assert.equal(evidence.schemaVersion, 1); assert.equal(evidence.kind, 'combined-campaign-browser-acceptance'); assert.equal(evidence.passed, true);
  assert.equal(evidence.failure, undefined); assert.deepEqual(evidence.build, build, 'Completed CI build identity differs from current source or shipped output');
  assert.deepEqual(Object.keys(evidence.reports || {}).sort(), Object.keys(CAMPAIGN_BROWSER_RECIPES).sort(), 'Both original browser reports are required');
  let total = 0;
  for (const [id, recipe] of Object.entries(CAMPAIGN_BROWSER_RECIPES)) {
    const report = evidence.reports[id];
    const reportBuild = evidence.reportBuilds?.[id] || build;
    const materialIdentity = ({gitCommit, runId, runUrl, ...material}) => material;
    assert.deepEqual(materialIdentity(reportBuild), materialIdentity(build), `${id}: continued report must have identical runtime, assets, fixtures and tooling`);
    assert.match(reportBuild.gitCommit || '', commitPattern);
    assert.ok(Number.isSafeInteger(reportBuild.runId) && reportBuild.runId > 0);
    assert.equal(reportBuild.runUrl, `${runBase}${reportBuild.runId}`);
    if (evidence.reportBuilds) assert.equal(evidence.review.reportRuns?.[id], reportBuild.runId, `${id}: screenshot review must identify original report run`);
    assert.equal(report.kind, recipe.kind, `${id}: wrong evidence class`); assert.equal(report.passed, true, `${id}: browser run did not pass`);
    assert.equal(report.failure, undefined, `${id}: partial/failed run`); assert.deepEqual(report.errors, [], `${id}: browser errors`);
    assert.equal(report.preflightPassed, undefined, `${id}: fixture preflight is not browser acceptance`); assert.notEqual(report.browserChecksRun, false, `${id}: no browser checks ran`);
    assert.equal(report.campaignAcceptance, false); assert.equal(report.normalSpeedCampaign, false, 'Do not upgrade bounded UI checks into campaign evidence');
    assert.equal(report.gitCommit, reportBuild.gitCommit, `${id}: browser report is from another CI source commit`);
    assert.equal(report.sourceSha256, build.sourceSha256, `${id}: runtime changed after acceptance`); assert.equal(report.release, build.release);
    assert.match(recipeHashes[id] || '', hashPattern); assert.equal(report.recipeSha256, recipeHashes[id], `${id}: browser recipe changed after acceptance`);
    const required = [1440, 390].flatMap(width => recipe.checks.map(name => `${width}:${name}`)).sort();
    assert.ok(Array.isArray(report.checks), `${id}: missing browser checks`);
    assert.ok(report.checks.every(c => c && typeof c.name === 'string' && Number.isInteger(c.width) && c.passed !== false && c.failure === undefined && c.inherited !== true), `${id}: failed or inherited check`);
    assert.deepEqual(report.checks.map(c => `${c.width}:${c.name}`).sort(), required, `${id}: exact distinct desktop/mobile scenarios are required`);
    assert.ok(report.provenance && typeof report.provenance === 'object', `${id}: preserve original checkpoint provenance`);
    total += required.length;
  }
  const review = evidence.review;
  assert.equal(review?.screenshotsReviewed, true, 'Actual screenshot review is required');
  assert.equal(review.runId, build.runId); assert.equal(review.runUrl, `${runBase}${build.runId}`, 'Screenshot review must name the actual shared CI run');
  assert.deepEqual([...review.reviewedWidths].sort((a, b) => a - b), [390, 1440]);
  assert.equal(review.screenshotsReviewedCount, total);
  assert.deepEqual([...review.reviewedScreenshots].sort(), requiredCampaignScreenshots().sort(), 'Review every actual desktop/mobile screenshot; duplicate names cannot fill a gap');
  if (review.artifactUrl !== undefined) assert.match(review.artifactUrl, new RegExp(`^${runBase}${build.runId}/artifacts/[1-9][0-9]*$`));
  return {passed: true, browserChecksRun: false, verifiedPriorBrowserEvidence: true, runId: build.runId, runUrl: build.runUrl, release: build.release, sourceSha256: build.sourceSha256, assetSha256: build.assetSha256, checks: total};
}

export async function verifyCampaignBrowser({root = process.cwd()} = {}) {
  const evidence = JSON.parse(await readFile(resolve(root, 'docs/qa/campaign-browser.json'), 'utf8'));
  // The current publication commit may contain only review/evidence changes.
  // Preserve the browser run's original commit, but recompute every material
  // source, build, entrypoint, lockfile and output identity from current bytes.
  const build = await createCampaignBuildIdentity({root, runId: evidence.build?.runId, gitCommit: evidence.build?.gitCommit});
  const recipeHashes = Object.fromEntries(await Promise.all(Object.entries(CAMPAIGN_BROWSER_RECIPES).map(async ([id, recipe]) => [id, sha(await readFile(resolve(root, recipe.path)))])));
  return validateCampaignBrowserEvidence(evidence, {build, recipeHashes});
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const result = await verifyCampaignBrowser();
  console.log(`Reused ${result.checks} completed campaign desktop/mobile checks from ${result.runUrl}; both recipes, runtime and shipped build match. No browser rerun.`);
}
