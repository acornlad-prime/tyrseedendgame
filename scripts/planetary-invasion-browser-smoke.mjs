#!/usr/bin/env node
/** One earned desktop UI checkpoint. Browser execution is CI-only.
 * Inputs: contested, development, supply, warning, neural, finale, each an unchanged earned save.
 * Five reviewed screenshots in total: three pinned prior captures and two new captures.
 * Browser execution resumes only failed/unreached checks; completed actions never repeat.
 * --preflight-only also commits the four selected orders and launch on isolated
 * clones, then exports/restores them. It never advances or constructs a campaign.
 * Only pausing and ordinary selection/navigation are allowed normalization.
 */
import assert from 'node:assert/strict';
import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {spawn} from 'node:child_process';
import {act, restoreGame, getView, quotePlanetaryInvasion} from '../src/engine.js';
import {PLANETARY_BROWSER_FIXTURE, PLANETARY_BROWSER_SNAPSHOTS, PLANETARY_BROWSER_CHECKS, PLANETARY_BROWSER_PINNED_SOURCES, PLANETARY_BROWSER_REQUIREMENTS, PLANETARY_BROWSER_VERIFIER, PLANETARY_BROWSER_NEW_CHECKS, PLANETARY_BROWSER_NEW_ORDERS, loadPlanetaryBrowserResume, priorPlanetaryExecution} from './verify-planetary-invasion-browser.mjs';

if(JSON.parse(await readFile('package.json','utf8')).version==='0.77.0'){console.log(JSON.stringify(await (await import('./horror-browser-v077.mjs')).runHorrorBrowserV077(),null,2));process.exit(0);}
if(JSON.parse(await readFile('package.json','utf8')).version==='0.76.0'){console.log(JSON.stringify(await (await import('./horror-browser-v076.mjs')).runHorrorBrowserV076(),null,2));process.exit(0);}
if(JSON.parse(await readFile('package.json','utf8')).version==='0.75.0'){console.log(JSON.stringify(await (await import('./horror-browser-v075.mjs')).runHorrorBrowserV075(),null,2));process.exit(0);}
if(JSON.parse(await readFile('package.json','utf8')).version==='0.74.0'){await (await import('./prose-browser-v074.mjs')).runProseBrowserV074();process.exit(0);}
if(JSON.parse(await readFile('package.json','utf8')).version==='0.73.0'){await (await import('./prose-browser-v073.mjs')).runProseBrowserV073();process.exit(0);}
// The paired audit is sealed. Execute only the separate final quarter-step status proof.
if (process.env.GITHUB_EVENT_NAME === 'workflow_dispatch' && process.env.GITHUB_REF === 'refs/heads/development/connected-pacing-v043') {
  assert.equal(JSON.parse(await readFile('package.json','utf8')).version, '0.72.0');
  await (await import('./advance-status-browser-v072.mjs')).runAdvanceStatusBrowserV072();
  process.exit(0);
}

if(JSON.parse(await readFile('package.json','utf8')).version==='0.71.0'){await (await import('./departure-visual-amendment-v071.mjs')).runDepartureVisualAmendmentV071();process.exit(0);}

const preflight = process.argv.includes('--preflight-only');
if (process.argv.includes('--requirements-only')) {
  console.log(JSON.stringify({browserChecksRun: false, preflightRun: false, fixture: PLANETARY_BROWSER_FIXTURE, snapshots: PLANETARY_BROWSER_REQUIREMENTS, pinnedSources: PLANETARY_BROWSER_PINNED_SOURCES, screenshots: PLANETARY_BROWSER_CHECKS, newScreenshots: PLANETARY_BROWSER_NEW_CHECKS, newBrowserOrders: PLANETARY_BROWSER_NEW_ORDERS, resumeOnly: true, timingWindows: 1, observationSeconds: 10}, null, 2));
  process.exit(0);
}
if (!preflight && !process.env.CI) throw Error('Browser launches are CI-only. Use --preflight-only to inspect earned inputs without a browser.');
const out = 'browser-results/planetary-invasion';
const hash = value => createHash('sha256').update(value).digest('hex');
const stateHash = s => hash(JSON.stringify(s));
const total = values => values.reduce((a, b) => a + b, 0);
const mature = r => total(Object.values(r.roles));
const immature = r => total(r.broods.map(mature));
const close = (actual, expected, label) => assert(Math.abs(actual - expected) <= Math.max(1e-7, Math.abs(expected) * 1e-12), `${label}: ${actual} != ${expected}`);
const bytes = await readFile(PLANETARY_BROWSER_FIXTURE);
const bundle = JSON.parse(gunzipSync(Buffer.from(bytes.toString().trim(), 'base64')));
assert.deepEqual(bundle.assistance, [], 'Browser fixtures must be unassisted earned progression');
assert(bundle.provenance && typeof bundle.provenance === 'object', 'Retain earned campaign provenance');
const fixtures = {}, views = {};
for (const id of PLANETARY_BROWSER_SNAPSHOTS) {
  assert(bundle.snapshots?.[id], `Missing earned ${id} snapshot`);
  const pinned = PLANETARY_BROWSER_PINNED_SOURCES[id];
  if (pinned) assert.equal(stateHash(bundle.snapshots[id]), pinned.rawSha256, `${id}: bundle must retain the exact unchanged earned source ${pinned.path}`);
  const s = restoreGame(bundle.snapshots[id]);
  assert.equal(s.event, null, `${id}: resolve the actual encounter before capturing the fixture`);
  assert.equal(s.lifeStory.pending, null, `${id}: resolve or explicitly defer the actual memory before capture`);
  assert.equal(s.ending, null, `${id}: do not clear or repurpose an ending`);
  assert(s.planetaryInvasion && s.planetaryMetabolism && s.planetaryWar);
  s.paused = true;
  fixtures[id] = s;
  views[id] = getView(s, {includePlanning: false}).planetaryInvasion;
  assert.equal(views[id]?.active, true);
  assert.equal(views[id].proof.body.conserved, true, `${id}: native material ledger does not balance`);
}

function candidate(snapshot, action, payload, formId, theaterId) {
  const q = quotePlanetaryInvasion(fixtures[snapshot], action, payload);
  return q?.ok ? {snapshot, action, payload, formId, theaterId, quote: q} : null;
}
// Quotes select affordable ordinary choices, never alter a source or create a
// prerequisite. Fixed bounds keep selection work separate from native pacing.
const geography = views.contested.theaters.find(t => t.fighting && t.consumedAreaKm2 > 0 && t.controlledAreaKm2 > 0 && t.tissueKg > 0);
assert(geography, 'contested needs actual fighting, consumed ground, secured ground and a paid body in one theater');
let growth, supply, pursuit, defense;
for (const t of views.development.theaters) {
  if (!(t.tissueKg > 0 && t.immatureKg > 0 && t.availableReserveKg > 0 && t.fuelKg > 0)) continue;
  const amountKg = Math.min(1e6, t.availableReserveKg * .001);
  for (const role of ['freight', 'synapse', 'feeding', 'defense', 'assault']) {
    growth ||= candidate('development', 'planetary-metabolism-grow', {theaterId: t.id, role, amountKg}, `grow-${t.id}`, t.id);
  }
  if (growth) break;
}
assert(growth, 'development needs mature and immature anatomy plus an affordable paid growth quote');
// Prefer the new physically transported local-bank delivery. The ordinary
// paid artery shipment remains a valid alternative if this checkpoint has one.
for (const t of views.supply.theaters) {
  if (!(t.tissueKg > 0 && t.availableReserveKg > 0)) continue;
  for (const site of t.namedSites.filter(s => s.discovered && s.controlled && s.garrison?.supplied)) {
    supply ||= candidate('supply', 'planetary-metabolism-supply-site', {theaterId: t.id, siteId: site.siteId, amountKg: Math.min(1e6, t.availableReserveKg * .001)}, `native-supply-${site.siteId}`, t.id);
  }
  if (supply) break;
}
if (!supply) for (const t of views.supply.theaters) {
  if (!(t.tissueKg > 0 && t.availableReserveKg > 0)) continue;
  for (const link of views.supply.links.filter(l => l.fromId === t.id || l.toId === t.id)) {
    supply ||= candidate('supply', 'planetary-metabolism-ship', {fromId: t.id, linkId: link.id, kind: 'reserve', amountKg: Math.min(1e6, t.availableReserveKg * .001)}, `ship-${link.id}`, t.id);
  }
  if (supply) break;
}
assert(supply, 'supply needs an affordable actual native-body delivery or paid artery shipment');
for (const t of views.contested.theaters) {
  if (!(t.tissueKg > 0)) continue;
  const defended = candidate('contested', 'planetary-metabolism-allocate', {theaterId: t.id, profile: 'defense'}, `allocate-${t.id}`, t.id);
  if (defended?.quote.costKg > 0) defense ||= defended;
  for (const target of (t.pursuitTargets || []).filter(f => !f.committed)) {
    for (const share of [.25, .1, .01]) {
      const payload = {sourceTheaterId: t.id, targetTheaterId: t.id, targetFormationId: target.id, objective: 'pursuit', assaultKg: t.roles.assault * share, infiltrationKg: t.roles.infiltration * share, defenseKg: Math.max(0, t.roles.defense - (t.arteryGuardKg || 0)) * share, fuelKg: t.fuelKg * .25};
      pursuit ||= candidate('contested', 'planetary-assault', payload, `pursuit-${t.id}`, t.id);
      if (pursuit) break;
    }
    if (pursuit) break;
  }
  if (pursuit && defense) break;
}
assert(pursuit, 'contested needs an affordable pursuit of a real arrived formation, on an uncommitted approach');
assert(defense, 'contested needs an affordable nonzero-cost defensive refit');
const neural = views.neural.neuralHarvest.nodes.find(n => n.theaterId && n.matureKg > 0 && n.effectiveMatureKg > 0 && n.connected);
assert(neural, 'neural needs a real connected, supplied mature planetary meld');
assert(views.neural.cognition?.attention.capacity > 0 && views.neural.cognition.melds.attentionSupply > 0, 'neural needs its actual shared attention contribution');
let warningResponse;
for (const w of views.warning.nuclear.warnings.filter(w => ['preparing', 'launched'].includes(w.status) && w.impactAt > fixtures.warning.elapsed)) {
  for (const offer of w.responseOffers || []) {
    if (offer.quote?.ok) warningResponse ||= candidate('warning', offer.action, offer.payload, `nuclear-${w.id}-${offer.payload.response}`, w.targetTheaterId);
  }
  if (warningResponse) break;
}
assert(warningResponse, 'warning needs a current earned strike with an affordable native response, not an invented warning');
const warning = views.warning.nuclear.warnings.find(w => w.id === warningResponse.payload.warningId);
assert.equal(views.finale.proof.war.defeated, true, 'finale must genuinely break the organized front');
assert(views.finale.harvestOrder && views.finale.finale, 'finale needs actual world harvest and fleet accounts');
const choices = {geography: geography.id, growth, supply, pursuit, defense, neural: neural.theaterId, warningResponse};
// This release is an explicit continuation, never a fallback full rerun.
const resume = await loadPlanetaryBrowserResume();
for (const order of [growth, supply]) {
  const prior = resume.evidence.priorReport.orders.find(o => o.action === order.action);
  assert.deepEqual(order.payload, prior?.payload, 'Preserved completed action must be the same selected earned choice');
}

// The native preflight and the actual UI gate check the same exact debits.
// Keeping a single verifier prevents a weaker quote-only preflight from masking
// a command-created save that the ordinary browser cannot reopen.
const verifyOrder = {
  growth: (before, after, q) => {
    const a = before.planetaryMetabolism.nodes[growth.theaterId], b = after.planetaryMetabolism.nodes[growth.theaterId];
    close(b.reserveKg, a.reserveKg - q.amountKg, 'Growth reserve debit');
    close(immature(b), immature(a) + q.amountKg, 'Paid immature brood');
    assert.deepEqual(b.roles, a.roles, 'Paid brood is not instant mature anatomy');
    assert.equal(b.fuelKg, a.fuelKg);
  },
  supply: (before, after, q) => {
    const a = before.planetaryMetabolism.nodes[supply.theaterId], b = after.planetaryMetabolism.nodes[supply.theaterId];
    close(b.reserveKg, a.reserveKg - q.amountKg, 'Actual sending reserve debit');
    const native = supply.action === 'planetary-metabolism-supply-site';
    close(b.fuelKg, a.fuelKg - (native ? q.departureFuelKg : q.fuelKg), 'Actual departure fuel debit');
    const shipment = after.planetaryMetabolism.shipments.find(sh => !before.planetaryMetabolism.shipments.some(old => old.id === sh.id));
    assert(shipment, 'Commit creates real cargo, not a display-only order');
    assert.equal(shipment.status, 'travelling'); assert.equal(shipment.amountKg, q.amountKg); assert.equal(shipment.loadedKg, 0);
    if (native) {
      assert.equal(shipment.kind, 'native-body-supply'); assert.equal(shipment.siteId, supply.payload.siteId);
      assert.equal(after.sites.find(s => s.id === q.siteId).biomass, before.sites.find(s => s.id === q.siteId).biomass, 'Native bank receives nothing before actual arrival');
    } else assert.deepEqual(after.planetaryMetabolism.nodes[q.toId], before.planetaryMetabolism.nodes[q.toId], 'Receiving body gets nothing before loading and travel');
    assert.deepEqual(after.planetaryTheaters, before.planetaryTheaters, 'Freight does not consume or capture living people');
  },
  pursuit: (before, after, q) => {
    const a = before.planetaryMetabolism.nodes[pursuit.theaterId], b = after.planetaryMetabolism.nodes[pursuit.theaterId];
    for (const role of ['assault', 'infiltration', 'defense']) close(b.roles[role], a.roles[role] - q[`${role}Kg`], `${role} exclusively reserved`);
    close(b.fuelKg, a.fuelKg - q.fuelKg, 'Actual carried combat fuel');
    const operation = after.planetaryWar.assaults.find(o => !before.planetaryWar.assaults.some(old => old.id === o.id));
    assert.equal(operation.objective, 'pursuit'); assert.equal(operation.targetFormationId, pursuit.payload.targetFormationId);
    assert.equal(operation.areaKm2, 0); assert.equal(operation.capturedPeople, 0);
    assert.deepEqual(after.planetaryTheaters, before.planetaryTheaters, 'A pursuit commitment awards no ground, food or civilians');
  },
  defense: (before, after, q) => {
    const a = before.planetaryMetabolism.nodes[defense.theaterId], b = after.planetaryMetabolism.nodes[defense.theaterId];
    assert.equal(b.profile, 'defense'); close(mature(b), mature(a), 'Refit preserves actual mature mass');
    close(b.fuelKg, a.fuelKg - q.costKg, 'Actual defensive refit fuel debit');
    const profile = views.contested.profiles.find(p => p.id === 'defense');
    for (const [role, share] of Object.entries(profile.roles)) close(b.roles[role], mature(a) * share, `${role} paid defense allocation`);
    assert.deepEqual(after.planetaryMetabolism.reservations, before.planetaryMetabolism.reservations, 'Defense refit cannot reuse committed field bodies');
  }
};
const restoredOwners = ['planetaryMetabolism', 'planetaryWar', 'planetaryTheaters', 'planetaryInvasion', 'planetaryNuclear', 'planetaryNeuralHarvest', 'planetaryCognition', 'sites', 'ending'];
function exportAndRestore(name, state) {
  // This is the same JSON serialization used by app saveGame/exportSave, then
  // the public restore path used by importing and reopening that memory.
  const exported = JSON.stringify(state), raw = JSON.parse(exported);
  let reopened;
  try { reopened = restoreGame(raw); }
  catch (error) { throw new Error(`${name}: native command export cannot restore: ${error.message}`, {cause: error}); }
  assert.equal(reopened.paused, state.paused, `${name}: pause changed on restore`);
  assert.equal(reopened.elapsed, state.elapsed, `${name}: native time changed on restore`);
  for (const key of restoredOwners) assert.deepEqual(reopened[key], raw[key], `${name}: ${key} changed on current-save restore`);
  return {reopened, exportedSha256: hash(exported), restoredSha256: stateHash(reopened)};
}
function preflightOrder(name, order) {
  const source = fixtures[order.snapshot], before = JSON.parse(JSON.stringify(source));
  const working = restoreGame(JSON.parse(JSON.stringify(source)));
  const quote = quotePlanetaryInvasion(working, order.action, order.payload);
  assert.equal(quote?.ok, true, `${name}: ${quote?.reason || quote?.message || 'selected quote refused'}`);
  assert.deepEqual(quote, order.quote, `${name}: selected public quote changed before commit`);
  assert.deepEqual(working, before, `${name}: quoting is read-only`);
  const result = act(working, order.action, structuredClone(order.payload));
  assert.equal(result?.ok, true, `${name}: ${result?.reason || result?.message || 'native command refused'}`);
  assert.equal(working.paused, true, `${name}: paused command must remain paused`);
  assert.equal(working.elapsed, before.elapsed, `${name}: paused command advanced native time`);
  assert.equal(working.event, null, `${name}: a native encounter would block the current browser flow`);
  assert.equal(working.lifeStory.pending, null, `${name}: a native memory would block the current browser flow`);
  assert.equal(working.ending, null, `${name}: ordinary commitment unexpectedly ended the campaign`);
  verifyOrder[name](before, working, quote);
  const {exportedSha256, restoredSha256} = exportAndRestore(name, working);
  assert.deepEqual(source, before, `${name}: isolated preflight modified its earned input`);
  return {name, snapshot: order.snapshot, action: order.action, payload: order.payload, costVerified: true, restoreVerified: true, ownersVerified: restoredOwners, beforeSha256: stateHash(before), afterSha256: exportedSha256, restoredSha256};
}
async function commandRestorePreflight() {
  const sourceHashes = Object.fromEntries(Object.entries(fixtures).map(([id, state]) => [id, stateHash(state)]));
  const orders = [];
  for (const [name, order] of Object.entries({growth, supply, pursuit, defense})) {
    orders.push(preflightOrder(name, order));
    console.error(`Preflight ${name}: actual debit and current-save restore passed.`);
  }
  const {planetaryInvasionPanel, planetaryNuclearWarnings} = await import('../src/planetary-invasion-ui.js');
  const threatened = views.warning.theaters.find(t => t.id === warning.targetTheaterId);
  assert(threatened, 'warning: the exact threatened theater must be selectable');
  assert.equal(warningResponse.theaterId, threatened.id);
  assert.equal(warningResponse.payload.warningId, warning.id);
  assert(warning.impactAt > fixtures.warning.elapsed, 'warning: selected strike must still be active');
  const responseQuote = quotePlanetaryInvasion(fixtures.warning, warningResponse.action, warningResponse.payload);
  assert.equal(responseQuote.ok, true, responseQuote.reason || 'warning: current response unavailable');
  assert.deepEqual(responseQuote, warningResponse.quote, 'warning: selected response must use its exact current quote');
  const banner = planetaryNuclearWarnings(views.warning);
  assert(banner.includes(`data-invasion-open="${threatened.id}"`), 'warning: global banner must open the actual threatened theater');
  const responsePanel = planetaryInvasionPanel(views.warning, {selectedId: threatened.id, showWarnings: false});
  assert(responsePanel.includes(`data-invasion-form-id="${warningResponse.formId}"`), 'warning: selected theater must expose that exact paid response form');
  assert(responsePanel.includes('id="invasion-nuclear-response"'), 'warning: exact response section must be reachable');

  const terminalSource = fixtures.finale, terminal = restoreGame(JSON.parse(JSON.stringify(terminalSource)));
  const terminalTheater = views.finale.theaters.find(t => t.tissueKg > 0);
  assert(terminalTheater, 'finale: select a real retained Earth body');
  const launchQuote = quotePlanetaryInvasion(terminal, 'planetary-invasion-launch', {});
  assert.equal(launchQuote.ok, true, launchQuote.reason || 'finale: this earned input must support ordinary Launch');
  assert.equal(views.finale.finale.ready, launchQuote.ok, 'finale: rendered readiness must match the native launch quote');
  const result = act(terminal, 'planetary-invasion-launch', {});
  assert.equal(result?.ok, true, result?.message || 'finale: ordinary Launch failed');
  assert.equal(terminal.elapsed, terminalSource.elapsed, 'finale: Launch must not advance native time');
  assert.equal(terminal.paused, true);
  assert.equal(terminal.ending?.kind, 'planetary-devouring');
  assert.equal(terminal.ending.at, terminal.elapsed);
  assert.equal(terminal.ending.planetary.fleetKg, launchQuote.proof.fleetKg);
  assert.deepEqual(terminal.ending.planetary.populationOutcomes, launchQuote.proof.populationOutcomes, 'finale: keep the exact native population categories');
  const {reopened, exportedSha256, restoredSha256} = exportAndRestore('terminal launch', terminal);
  assert.deepEqual(reopened.ending, terminal.ending, 'finale: complete canonical ending must survive current-save reopening');
  for (const [id, state] of Object.entries(fixtures)) assert.equal(stateHash(state), sourceHashes[id], `${id}: preflight must not modify the prepared browser input`);
  return {orders, warning: {warningId: warning.id, theaterId: threatened.id, formId: warningResponse.formId, responseQuoteVerified: true, selectionVerified: true, reviewReadOnly: true, responseCommitted: false}, terminal: {theaterId: terminalTheater.id, action: 'planetary-invasion-launch', ready: true, launchVerified: true, restoreVerified: true, endingKind: reopened.ending.kind, fleetKg: reopened.ending.planetary.fleetKg, afterSha256: exportedSha256, restoredSha256}, nativeSteps: 0, sourceInputsUnchanged: true};
}

await mkdir(out, {recursive: true});
for (const [id, s] of Object.entries(fixtures)) await writeFile(`${out}/${id}.json`, JSON.stringify(s));
if (preflight) {
  const commandRestore = await commandRestorePreflight();
  console.log(JSON.stringify({passed: true, browserChecksRun: false, snapshots: PLANETARY_BROWSER_SNAPSHOTS, choices, commandRestore, resume: resume.provenance, normalization: 'Browser inputs are restored and paused only. The four selected ordinary commitments and terminal Launch execute on independent clones, with native JSON export/restore and no steps, grants or fixture edits.'}, null, 2));
  process.exit(0);
}

const build = JSON.parse(await readFile('dist/build-manifest.json'));
const priorReport = resume.evidence.priorReport, priorExecution = priorPlanetaryExecution(resume.evidence);
const currentExecution = {kind: 'current-resume', runId: Number(process.env.GITHUB_RUN_ID), runUrl: `https://github.com/acornlad-prime/tyrseedendgame/actions/runs/${process.env.GITHUB_RUN_ID}`, gitCommit: process.env.CAMPAIGN_SOURCE_SHA || process.env.GITHUB_SHA, sourceSha256: build.sourceSha256};
assert.equal(build.sourceSha256, resume.provenance.currentSourceSha256, 'Resume requires a build of the exact allowed source');
const report = {
  kind: 'planetary-invasion-desktop-acceptance', passed: false, browserChecksRun: true, campaignAcceptance: false, normalSpeedCampaign: false,
  gitCommit: process.env.CAMPAIGN_SOURCE_SHA || process.env.GITHUB_SHA, release: build.release, sourceSha256: build.sourceSha256,
  recipeSha256: hash(await readFile(new URL(import.meta.url))), verifierSha256: hash(await readFile(PLANETARY_BROWSER_VERIFIER)), workflowSha256: hash(await readFile('.github/workflows/pages.yml')),
  executionScope: 'failed-and-unreached-only', resume: resume.provenance,
  inputs: [{path: PLANETARY_BROWSER_FIXTURE, sha256: hash(bytes)}],
  checks: priorReport.checks.map(c => ({...structuredClone(c), inherited: true, execution: priorExecution})),
  orders: priorReport.orders.map(o => ({...structuredClone(o), inherited: true, execution: priorExecution})), errors: [],
  development: structuredClone(priorReport.development), neural: structuredClone(priorReport.neural),
  sectionSources: {development: priorExecution, neural: priorExecution, militaryChoices: currentExecution, nuclearWarning: currentExecution, finale: currentExecution, speedSample: currentExecution},
  provenance: {earned: bundle.provenance, assistance: [], normalization: 'Current restore and pause only. Theater choice and all commands use ordinary UI. No resource/time grants, invented progression, direct stepping or harness projection polling.', snapshots: Object.fromEntries(Object.entries(fixtures).map(([id, s]) => [id, {elapsed: s.elapsed, ...(PLANETARY_BROWSER_PINNED_SOURCES[id] ? {sourcePath: PLANETARY_BROWSER_PINNED_SOURCES[id].path} : {}), rawSha256: stateHash(bundle.snapshots[id]), stateSha256: stateHash(s)}]))},
};
const {chromium} = await import('playwright');
let server, browser, page;
try {
  server = spawn(process.execPath, ['scripts/serve.mjs', '--dist'], {env: {...process.env, PORT: '4197'}, stdio: ['ignore', 'pipe', 'inherit']});
  await new Promise((resolve, reject) => {server.stdout.once('data', resolve); server.once('error', reject); server.once('exit', code => reject(Error(`Preview server exited: ${code}`)));});
  browser = await chromium.launch({headless: true});
  page = await browser.newPage({viewport: {width: 1440, height: 1000}, reducedMotion: 'reduce'});
  page.setDefaultTimeout(15000);
  page.on('pageerror', e => report.errors.push(e.message));
  const ready = async () => {
    // Memory recovery is a real native restore failure, not a slow workspace.
    await page.waitForFunction(() => {
      const visible = selector => {const el = document.querySelector(selector); return !!el?.getClientRects().length;};
      return visible('[role="dialog"][aria-label="Memory recovery"] .recovery-error') || (visible('#app[aria-busy="false"]') && visible('main.workspace:not([inert])'));
    });
    const recovery = page.locator('[role="dialog"][aria-label="Memory recovery"] .recovery-error');
    if (await recovery.isVisible()) throw Error(`Native save recovery: ${await recovery.innerText()}`);
  };
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('the-long-hunger:v1')));
  const select = async id => {await page.locator('.navigation [data-tab="operations"]').click(); await ready(); await page.locator('[data-invasion-theater]').selectOption(id); await ready();};
  const load = async id => {
    await page.getByRole('button', {name: 'Settings and saves', exact: true}).click();
    const fileChooser = page.waitForEvent('filechooser');
    await page.getByRole('button', {name: 'Import memory', exact: true}).click();
    await (await fileChooser).setFiles(`${out}/${id}.json`);
    await page.waitForFunction(expected => {const actual = JSON.parse(localStorage.getItem('the-long-hunger:v1')); const omit = ({openingGuidance, ...rest}) => rest; return actual && JSON.stringify(omit(actual)) === JSON.stringify(omit(expected));}, fixtures[id]);
    await page.locator('#app[aria-busy="false"]').waitFor();
    for (let i = 0; i < 4 && await page.locator('[data-ui="tutorial-continue"]').isVisible(); i++) await page.locator('[data-ui="tutorial-continue"]').click();
    await ready();
    assert.equal((await saved()).elapsed, fixtures[id].elapsed);
    assert.equal((await saved()).paused, true);
  };
  const reveal = async locator => {
    for (const detail of await locator.locator('xpath=ancestor::details').all()) if (!await detail.evaluate(el => el.open)) await detail.locator(':scope > summary').click();
    await locator.scrollIntoViewIfNeeded();
  };
  const capture = async (name, locator, facts) => {
    assert(PLANETARY_BROWSER_NEW_CHECKS.includes(name), 'This resume must not recapture a completed screenshot');
    assert.deepEqual(report.errors, []);
    await locator.evaluate(el => el.scrollIntoView({block: 'start'}));
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2), false, 'Desktop has horizontal overflow');
    const filename = `${name}-1440.png`;
    await page.screenshot({path: `${out}/${filename}`, fullPage: false});
    report.checks.push({name, width: 1440, passed: true, screenshot: filename, screenshotSha256: hash(await readFile(`${out}/${filename}`)), facts, execution: currentExecution});
  };
  const review = async order => {
    const form = page.locator(`[data-invasion-form-id="${order.formId}"]`);
    await reveal(form);
    for (const field of await form.locator('[data-invasion-field]').all()) {
      // Capacity-sized defaults keep the manual cargo fields folded away.
      // Open their ordinary disclosure before overriding any exact amount.
      await reveal(field);
      const key = await field.getAttribute('data-invasion-field');
      assert(Object.hasOwn(order.payload, key), `Unspecified actual UI field ${key}`);
      if (await field.evaluate(el => el.tagName === 'SELECT')) await field.selectOption(String(order.payload[key]));
      else await field.fill(String(order.payload[key]));
    }
    const before = await saved(), quote = quotePlanetaryInvasion(restoreGame(before), order.action, order.payload);
    assert.equal(quote?.ok, true, quote?.reason || 'Current public quote refused the order');
    await form.locator(`[data-invasion-review="${order.formId}"]`).click();
    await ready();
    const preview = page.locator('.invasion-preview');
    await preview.waitFor();
    const button = preview.locator(`button[data-action="${order.action}"]`);
    assert.equal(await button.isEnabled(), true);
    assert.deepEqual(JSON.parse(await button.getAttribute('data-life-payload')), order.payload, 'Review must commit the exact UI selection');
    assert.equal((await saved()).elapsed, before.elapsed);
    assert.deepEqual((await saved()).planetaryMetabolism, before.planetaryMetabolism, 'Review is read-only');
    return {before, quote, button, preview};
  };
  const commitAndReload = async (name, order, reviewed, verify) => {
    assert(PLANETARY_BROWSER_NEW_ORDERS.includes(name), 'This resume must not repeat a completed browser commitment');
    const {before, quote, button} = reviewed;
    await button.click();
    await ready();
    const after = await saved();
    assert.equal(after.paused, true);
    assert.equal(after.elapsed, before.elapsed, 'Paused commits must not advance campaign time');
    verify(before, after, quote);
    await page.reload({waitUntil: 'networkidle'});
    await ready();
    const reopened = await saved();
    assert.equal(reopened.paused, true);
    assert.equal(reopened.elapsed, after.elapsed);
    for (const key of ['planetaryMetabolism', 'planetaryWar', 'planetaryTheaters', 'planetaryInvasion']) assert.deepEqual(reopened[key], after[key], `${name}: actual current save did not survive reload`);
    report.orders.push({name, action: order.action, payload: order.payload, quote, costVerified: true, reloadVerified: true, beforeSha256: stateHash(before), afterSha256: stateHash(after), execution: currentExecution});
    return after;
  };
  await page.goto('http://127.0.0.1:4197', {waitUntil: 'networkidle'});
  await page.locator('[data-ui="begin-life"]').click();
  await page.locator('[data-ui="tutorial-continue"]').click();
  await ready();

  // Geography, development, neural, and supply browser paths completed in the
  // prior run. Their exact captures/results above are preserved, never repeated.
  await load('contested');
  await select(pursuit.theaterId);
  const pursuitReview = await review(pursuit);
  report.militaryChoices = {pursuitReviewed: true, theaterId: pursuit.theaterId, targetFormationId: pursuit.payload.targetFormationId, pursuitQuote: pursuitReview.quote, defenseChoice: defense.payload, defenseQuote: defense.quote};
  await commitAndReload('pursuit', pursuit, pursuitReview, verifyOrder.pursuit);
  await load('contested');
  await select(defense.theaterId);
  await commitAndReload('defense', defense, await review(defense), verifyOrder.defense);

  // First new capture: the warning flow was not reached by the prior run.
  await load('warning');
  await page.locator('.navigation [data-tab="body"]').click();
  await ready();
  assert.equal(await page.locator('.navigation [data-tab="body"]').getAttribute('aria-current'), 'page');
  const warningBanner = page.locator('main.workspace > .invasion-nuclear-warnings');
  assert.equal(await warningBanner.isVisible(), true);
  assert.equal(await page.locator('.invasion-nuclear-warnings').count(), 1);
  const warningText = await warningBanner.innerText(), threatened = views.warning.theaters.find(t => t.id === warning.targetTheaterId);
  assert(warningText.includes(threatened.name));
  const targetLabel = {'body-hub': 'observed field body', 'feeding-front': 'observed feeding front', neural: 'observed concentrated neural body', artery: 'observed living supply route'}[warning.targetClass];
  assert(targetLabel && warningText.includes(targetLabel));
  assert.match(warningText, /does not automatically intercept or disperse/);
  const warningBefore = await saved();
  report.nuclearWarning = {outsideOperationsTab: 'body', bannerVisible: true, bannerCount: 1, warningId: warning.id, theaterId: warning.targetTheaterId, targetClass: warning.targetClass, remainingNativeSeconds: warning.impactAt - warningBefore.elapsed, warningText};
  await capture(PLANETARY_BROWSER_CHECKS[3], warningBanner, report.nuclearWarning);
  await warningBanner.locator(`[data-invasion-open="${warning.targetTheaterId}"]`).click();
  await ready();
  assert.equal(await page.locator('.navigation [data-tab="operations"]').getAttribute('aria-current'), 'page');
  assert.equal(await page.locator('[data-invasion-theater]').inputValue(), warning.targetTheaterId);
  assert.equal(await page.locator('#invasion-nuclear-response').isVisible(), true);
  assert.equal(await page.locator('.invasion-nuclear-warnings').count(), 1);
  const responseReview = await review(warningResponse), warningAfter = await saved();
  assert.match(await responseReview.preview.innerText(), /Response preparation:.*Impact warning remaining:/s);
  assert.equal(warningAfter.elapsed, warningBefore.elapsed);
  for (const key of ['planetaryNuclear', 'planetaryMetabolism', 'planetaryNeuralHarvest', 'planetaryCognition', 'planetaryWar', 'planetaryTheaters']) assert.deepEqual(warningAfter[key], warningBefore[key], `Warning navigation/review must not mutate ${key}`);
  Object.assign(report.nuclearWarning, {openedThreatenedTheater: true, responseReviewed: true, responseQuote: responseReview.quote, responsePayload: warningResponse.payload, responseText: await responseReview.preview.innerText(), navigationAndReviewReadOnly: true});

  await load('finale');
  await select(views.finale.theaters.find(t => t.tissueKg > 0).id);
  const launchQuote = quotePlanetaryInvasion(restoreGame(await saved()), 'planetary-invasion-launch', {});
  assert.equal(await page.locator('.invasion-world-harvest').isVisible(), true);
  assert.equal(await page.locator('.invasion-finale [data-action="planetary-invasion-launch"]').isEnabled(), launchQuote.ok);
  assert.equal(launchQuote.ok, views.finale.finale.ready);
  report.finale = {harvestVisible: true, readinessMatchesPublicQuote: true, ready: launchQuote.ok, harvest: views.finale.harvestOrder, fleet: views.finale.finale, harvestText: await page.locator('.invasion-world-harvest').innerText(), fleetText: await page.locator('.invasion-finale').innerText()};
  // Capture the actual terminal account after the single timing observation below.

  // Exactly one ten-second wall-clock sample. No simulation calls, getView,
  // readiness polling or harness projections while this observation is running.
  await page.locator('.time-controls [data-action="speed"][data-value="10"]').click();
  await ready();
  await page.waitForFunction(() => {const s = JSON.parse(localStorage.getItem('the-long-hunger:v1')); return s?.speed === 10 && s.paused;});
  const speedBefore = await saved(); assert.equal(speedBefore.paused, true); assert.equal(speedBefore.speed, 10);
  await page.locator('.time-controls [data-action="pause"]').click();
  const timingStart = await page.evaluate(() => performance.now());
  await page.waitForTimeout(10000);
  const observed = await saved();
  if (!observed.paused && !observed.event && !observed.ending && !observed.lifeStory?.pending) {
    await page.locator('.time-controls [data-action="pause"]').click();
    await ready();
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('the-long-hunger:v1'))?.paused);
  }
  const timingEnd = await page.evaluate(() => performance.now()), speedAfter = await saved();
  report.speedSample = {requestedSpeed: 10, observationSeconds: 10, wallSeconds: (timingEnd - timingStart) / 1000, nativeSeconds: speedAfter.elapsed - speedBefore.elapsed, measuredNativePerWallSecond: (speedAfter.elapsed - speedBefore.elapsed) / ((timingEnd - timingStart) / 1000), interrupted: !!(observed.paused || speedAfter.event || speedAfter.ending || speedAfter.lifeStory?.pending), interruptedByNativePause: observed.paused, directSteps: 0, projectionPolls: 0, definition: 'One earned late-state ten-second observation through ordinary 10× controls. Final pause acknowledgement is included; this is not a normal-speed campaign claim.'};
  assert(report.speedSample.nativeSeconds > 0);
  // Reopen the same genuine pre-launch input, not an ending-cleared save.
  await load('finale');
  await select(views.finale.theaters.find(t => t.tissueKg > 0).id);
  await page.locator('.invasion-finale [data-action="planetary-invasion-launch"]').click();
  await page.locator('#app[aria-busy="false"]').waitFor();
  await page.locator('#planetary-ending-account').waitFor();
  const launched = await saved();
  assert.equal(launched.ending?.kind, 'planetary-devouring');
  assert(launched.ending.planetary?.fleetKg > 0);
  await page.reload({waitUntil: 'networkidle'});
  await page.locator('#app[aria-busy="false"]').waitFor();
  await page.locator('#planetary-ending-account').waitFor();
  const terminal = await saved();
  assert.deepEqual(terminal.ending, launched.ending, 'The complete planetary ending account must survive reopening');
  const endingAccount = page.locator('#planetary-ending-account');
  assert.equal(await endingAccount.isVisible(), true);
  assert.match(await endingAccount.innerText(), /Supplied Earth footprint at launch/);
  assert.match(await endingAccount.innerText(), /Documented consumption/);
  Object.assign(report.finale, {launchedThroughUi: true, terminalReloadVerified: true, terminalAccount: terminal.ending.planetary, terminalText: await endingAccount.innerText()});
  await capture(PLANETARY_BROWSER_CHECKS[4], endingAccount, {ready: launchQuote.ok, harvestComplete: views.finale.harvestOrder.complete, paidKg: views.finale.finale.paidKg, matureKg: views.finale.finale.matureKg, terminalReloadVerified: true});

  assert.deepEqual(report.errors, []);
  report.passed = true;
} catch (error) {
  report.failure = {message: error.message, stack: error.stack};
  if (page) await page.screenshot({path: `${out}/failure.png`, fullPage: true}).catch(() => {});
  throw error;
} finally {
  await writeFile(`${out}/result.json`, JSON.stringify(report, null, 2) + '\n');
  await browser?.close();
  server?.kill();
}
