/** v0.45 focused desktop contract. No fixture construction, stepping or grants. */
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {act, getView, quotePlanetaryInvasion, restoreGame} from '../../src/engine.js';
import {fingerprintFiles, BUNDLED_ENTRYPOINTS} from '../build.mjs';
import {PLANETARY_MIND_SELECTION, PLANETARY_RELEASE_ENTRYPOINT, PLANETARY_RELEASE_ROUTING, PLANETARY_RELEASE_WORKFLOW, selectPlanetaryBrowserRelease} from '../planetary-browser-routing.mjs';

export const MIND_RECIPE = 'scripts/planetary-mind-browser-smoke.mjs';
export const MIND_HELPER = 'scripts/helpers/planetary-mind-browser-checkpoint.mjs';
export const MIND_DEPTH_HELPER = 'scripts/helpers/planetary-depth-browser-checkpoint.mjs';
export const MIND_VERIFIER = 'scripts/verify-planetary-mind-browser.mjs';
export const MIND_CLOUD_REPORT_KIND = 'planetary-mind-cloud-local-acceptance';
export const MIND_CLOUD_REPORT_PATH = 'docs/qa/planetary-mind-cloud-local/result.json';
export const MIND_CLOUD_RELEASE_KIND = 'planetary-mind-cloud-local-release';
export const MIND_WORKFLOW = '.github/workflows/checkpoint.yml';
export const MIND_IDENTITY_FILES = Object.freeze([MIND_RECIPE, MIND_HELPER, MIND_DEPTH_HELPER, 'scripts/planetary-connected-browser-v048.mjs', 'scripts/helpers/planetary-connected-v048.mjs', MIND_VERIFIER, MIND_WORKFLOW, PLANETARY_RELEASE_ENTRYPOINT, PLANETARY_RELEASE_ROUTING, PLANETARY_RELEASE_WORKFLOW, 'scripts/build.mjs', 'scripts/serve.mjs', 'package-lock.json']);
// Cloud QA pins the code it executes. Future release verification/workflows are
// reviewed separately and may never be described as exercised by that QA run.
export const MIND_CLOUD_IDENTITY_FILES = Object.freeze([MIND_RECIPE, MIND_HELPER, MIND_DEPTH_HELPER, PLANETARY_RELEASE_ROUTING, 'scripts/build.mjs', 'scripts/serve.mjs', 'package-lock.json']);
export const MIND_CLOUD_RELEASE_IDENTITY_FILES = Object.freeze(MIND_IDENTITY_FILES.filter(path => !MIND_CLOUD_IDENTITY_FILES.includes(path)));
// This proposed selection path is NOT an available or completed fixture.
export const MIND_INPUT_SELECTION = PLANETARY_MIND_SELECTION;
export const MIND_SUPPORTED = Object.freeze({
  path: 'tests/fixtures/planetary-mind-v045/earned-supported-half-billion-v1.json.gz.b64',
  manifestPath: 'tests/fixtures/planetary-mind-v045/earned-supported-half-billion-v1-manifest.json',
  stateSha256: '360c869d82a56b5c9330f17a2e3bbd58d49547179e49972e7637bfd50841fdb5',
});
export const MIND_CHECKS = ['supported-retained-brains', 'coupled-routing-and-custody', 'source-backed-earth-and-first-hunt', 'terminal-predatory-earth'];
export const MIND_ORDERS = ['support', 'cortex', 'food-policy', 'retention-policy', 'route', 'hunt'];
export const MIND_OWNERS = ['planetaryMetabolism', 'planetaryWar', 'planetaryTheaters', 'planetaryInvasion', 'planetaryNuclear', 'planetaryNeuralHarvest', 'planetaryNeuralSupport', 'planetaryCognition', 'planetaryCustodyPolicy', 'planetarySubstrate', 'planetaryAwakening', 'planetaryLunar', 'lifeAccount', 'sites', 'ending'];
export const MIND_REQUIREMENTS = Object.freeze({
  supported: 'The pinned, unchanged earned half-billion input: actual retained/support tissue, connected attention and isolated component strain. No new captive-retention action is claimed.',
  earth: 'NOT YET SUPPLIED. An earned, nonterminal pre-first-hunt input with source-located mature cortical, circulatory, sensory and six continental predatory organs, real minerals/water, an observed finite target, and an affordable native hunt quote. No completed hunt or ending may be cleared. Fleet readiness, launch and Luna are not prerequisites; an existing fleet milestone is inspected without buying one.',
  terminal: 'NOT YET SUPPLIED. An actual earned planetary-organism ending with a returned finite hunt at positive earned guidance quality, actual paid tissue/fuel and separate non-food cargo, supported integration and canonical global people accounts. Partial-quality fragment capture is valid. Never synthesize an ending or substitute a fleet ending.',
});
export const hash = value => createHash('sha256').update(value).digest('hex');
export const stateHash = state => hash(JSON.stringify(state));
const hashPattern = /^[a-f0-9]{64}$/;
const rows = value => Array.isArray(value) ? value : [];
const sum = values => values.reduce((a, b) => a + b, 0);
const close = (a, b, label) => assert(Math.abs(a - b) <= Math.max(1e-6, Math.abs(b) * 1e-10), `${label}: ${a} != ${b}`);

export function validateMindInputSelection(selection) {
  assert.equal(selection?.kind, 'planetary-mind-desktop-inputs');
  assert.equal(selection.version, 1);
  assert.deepEqual(selection.assistance, []);
  assert.deepEqual(Object.keys(selection.snapshots || {}).sort(), ['earth', 'supported', 'terminal']);
  assert.deepEqual(selection.snapshots.supported, MIND_SUPPORTED, 'Keep the pinned earned support input');
  for (const [id, entry] of Object.entries(selection.snapshots)) {
    assert.deepEqual(Object.keys(entry).sort(), ['manifestPath', 'path', 'stateSha256']);
    for (const key of ['path', 'manifestPath']) assert(typeof entry[key] === 'string' && entry[key].length > 0 && !entry[key].includes('TODO'), `${id}: provide an actual ${key}`);
    assert.match(entry.stateSha256, hashPattern, `${id}: pin the actual native JSON hash`);
  }
  assert.notEqual(selection.snapshots.earth.stateSha256, selection.snapshots.terminal.stateSha256, 'A terminal save cannot double as a pre-hunt input');
  return selection;
}

export async function readMindSnapshot(id, entry, {root = process.cwd()} = {}) {
  const bytes = await readFile(resolve(root, entry.path));
  const decoded = entry.path.endsWith('.gz.b64') ? gunzipSync(Buffer.from(bytes.toString().trim(), 'base64')) : bytes;
  const raw = JSON.parse(decoded), manifestBytes = await readFile(resolve(root, entry.manifestPath)), manifest = JSON.parse(manifestBytes);
  assert.equal(stateHash(raw), entry.stateSha256, `${id}: earned state changed`);
  assert.equal(manifest.kind, 'earned-unassisted-continuation', `${id}: authored/assisted saves are not earned browser inputs`);
  assert.equal(manifest.stateSha256, entry.stateSha256);
  assert.equal(manifest.sha256, entry.stateSha256);
  for (const key of ['resourceGrants', 'bodyGrants', 'authorityGrants', 'assistance']) assert.deepEqual(manifest[key], [], `${id}: no ${key}`);
  assert.equal(manifest.endingCleared, false);
  assert.equal(manifest.exactRestore, true);
  assert.match(manifest.sourceFingerprint, hashPattern);
  assert.match(manifest.runnerSha256, hashPattern);
  assert.match(manifest.policySha256, hashPattern);
  assert.match(manifest.journal?.headHash || '', hashPattern);
  assert(Number.isSafeInteger(manifest.journal?.records) && manifest.journal.records > 0);
  assert.equal(manifest.at, raw.elapsed);
  const state = restoreGame(structuredClone(raw));
  for (const owner of MIND_OWNERS) {if(owner==='ending'&&id==='terminal'){assert.deepEqual({...state.ending,body:raw.ending.body},raw.ending,'Narrative normalization cannot change any ending fact');}else assert.deepEqual(state[owner], raw[owner], `${id}: current restore changed ${owner}`);}
  assert.equal(state.elapsed, raw.elapsed);
  assert.equal(state.event, null, `${id}: resolve the real encounter before capture`);
  assert.equal(state.lifeStory.pending, null, `${id}: resolve or explicitly defer the real memory before capture`);
  assert.equal(state.ending?.kind || null, id === 'terminal' ? 'planetary-organism' : null, `${id}: wrong actual ending state`);
  state.paused = true; // Only allowed normalization. No time, source or owner edits.
  return {state, provenance: {id, ...entry, fileSha256: hash(bytes), manifestSha256: hash(manifestBytes), sourceFingerprint: manifest.sourceFingerprint, runnerSha256: manifest.runnerSha256, policySha256: manifest.policySha256, journal: {records: manifest.journal.records, headHash: manifest.journal.headHash}, elapsed: raw.elapsed, restoredPausedSha256: stateHash(state), ancestryLimitation: 'Pinned earned manifests and current-owner restoration are checked, not a replay or retroactive certification of the historical campaign.'}};
}

export async function loadMindInputs({root = process.cwd(), inputs, supportedOnly = false} = {}) {
  let selection, selectionIdentity = null;
  if (supportedOnly) selection = {snapshots: {supported: MIND_SUPPORTED}};
  else {
    assert(inputs, 'Full preflight/browser acceptance requires --inputs=<actual completed input selection>; later Earth and terminal saves are not yet supplied.');
    const bytes = await readFile(resolve(root, inputs));
    selection = validateMindInputSelection(JSON.parse(bytes));
    selectionIdentity = {path: inputs, sha256: hash(bytes)};
  }
  const fixtures = {}, provenance = {};
  for (const [id, entry] of Object.entries(selection.snapshots)) {
    const loaded = await readMindSnapshot(id, entry, {root});
    fixtures[id] = loaded.state; provenance[id] = loaded.provenance;
  }
  return {fixtures, provenance, selectionIdentity};
}

export function currentSaveRoundtrip(state, label) {
  const raw = JSON.parse(JSON.stringify(state)), reopened = restoreGame(raw);
  assert.equal(reopened.elapsed, state.elapsed, `${label}: native time changed on reopen`);
  assert.equal(reopened.paused, state.paused);
  for (const owner of MIND_OWNERS) assert.deepEqual(reopened[owner], raw[owner], `${label}: ${owner} changed on reopen`);
  return {saveSha256: stateHash(raw), reopenedSha256: stateHash(reopened), ownersVerified: MIND_OWNERS};
}

/** Read-only metadata inspection, never a fleet purchase or launch probe. */
export function inspectMindFleet({milestoneAt = null, ending = null, elapsed}) {
  assert.equal(ending, null, 'An optional fleet milestone must remain nonterminal');
  if (milestoneAt !== null) assert(Number.isFinite(milestoneAt) && milestoneAt >= 0 && milestoneAt <= elapsed, 'Keep the actual recorded fleet milestone time');
  return {kind: milestoneAt === null ? 'not-recorded-optional' : 'earned-recorded-nonterminal', at: milestoneAt, required: false, actionExecuted: false, ending: null};
}

export const isReturnedMindHunt = sortie => sortie?.status === 'returned' && sortie.intercepted === true && sortie.encounterResolved === true && Number.isFinite(sortie.guidanceQuality) && sortie.guidanceQuality > 0 && sortie.guidanceQuality <= 1;

export function verifyMindTerminal(state, v = getView(state, {includePlanning: false}).planetaryInvasion) {
  const a = v?.awakening, p = state.ending?.planetary;
  assert.equal(state.ending?.kind, 'planetary-organism');
  assert.equal(a.ready, true); assert.equal(a.hunt.completed, true); assert.equal(a.hunt.conserved, true); assert.equal(a.conserved, true);
  assert.equal(a.hunt.active, null); assert(v.proof.body.conserved && v.neuralSupport.conserved && v.substrate.conserved);
  assert(p.earthOrganicOrganKg > 0 && p.earthMineralScaffoldKg > 0 && p.earthStructuralWaterKg > 0 && p.effectiveEquivalentMinds > 0);
  const returned = a.hunt.sorties.filter(isReturnedMindHunt);
  assert.equal(returned.length, 1, 'Require the actual successful return from the single finite target, at any positive earned guidance quality');
  const sortie = returned[0];
  assert(sortie.guidanceSeconds > 0 && sortie.paidWorkKg > 0 && sortie.endedAt > sortie.startedAt);
  assert.equal(sortie.loans.length, 6);
  assert.equal(new Set(sortie.loans.map(l => l.theaterId)).size, 6);
  for (const loan of sortie.loans) {
    assert(loan.initialKg > 0 && loan.initialFuelKg > 0 && loan.paidWorkKg > 0 && loan.spentFuelKg > 0 && loan.returnedKg > 0);
    assert.equal(loan.livingKg, 0); assert.equal(loan.fuelKg, 0);
    close(loan.initialKg, loan.returnedKg + loan.lostKg, 'Returned hunt tissue partition');
    close(loan.initialFuelKg, loan.spentFuelKg + loan.returnedFuelKg, 'Returned hunt fuel partition');
  }
  close(sortie.paidWorkKg, sum(sortie.loans.map(l => l.paidWorkKg)), 'Actual source-paid hunt guidance work');
  for (const key of ['Mineral', 'Water', 'Carbon']) {
    const cargo = `${key.toLowerCase()}Kg`;
    assert(a.hunt.cargo[cargo] > 0); assert.equal(sortie.cargo[cargo], 0, 'Returned cargo belongs to the Earth hunt account, not the deployed anatomy');
    assert.equal(a.hunt.target[`remaining${key}Kg`], 0);
    close(a.hunt.target[cargo], a.hunt.target[`lost${key}Kg`] + a.hunt.cargo[cargo], 'Finite hunt source partition');
  }
  assert.deepEqual(p.firstHunt, {target: a.hunt.target, cargo: a.hunt.cargo, sorties: a.hunt.sorties.map(({id, tactic, status, intercepted, recalled, startedAt, endedAt}) => ({id, tactic, status, intercepted, recalled, startedAt, endedAt}))}, 'Ending records must match the actual returned hunt');
  assert.deepEqual(p.populationOutcomes, v.proof.populationOutcomes, 'Preserve the canonical global people accounts');
  assert.deepEqual(p.survivors, v.proof.survivors);
  assert.equal(p.populationOutcomes.independentEarthAndTransitPeople, 0);
  assert(p.luna === null || p.luna.optional === true, 'Luna remains explicitly optional');
  currentSaveRoundtrip(state, 'actual earned planetary ending');
  return {id: sortie.id, tactic: sortie.tactic, guidanceQuality: sortie.guidanceQuality, guidanceSeconds: sortie.guidanceSeconds, paidWorkKg: sortie.paidWorkKg, returnedTissueKg: sum(sortie.loans.map(l => l.returnedKg)), lostTissueKg: sum(sortie.loans.map(l => l.lostKg)), spentFuelKg: sum(sortie.loans.map(l => l.spentFuelKg)), cargo: a.hunt.cargo};
}

export function prepareMindChecks(fixtures) {
  const views = Object.fromEntries(Object.entries(fixtures).map(([id, state]) => [id, getView(state, {includePlanning: false}).planetaryInvasion]));
  const v = views.supported, source = fixtures.supported;
  assert.equal(source.elapsed, 23793);
  assert(v?.active && v.proof.body.conserved && v.neuralSupport.conserved);
  const useful = sum(v.neuralSupport.holders.map(h => h.effectiveHumanRetainedEquivalentMinds));
  close(useful, 498926424.8274126, 'Actual useful retained equivalents');
  const components = v.cognition.attention.components;
  const strained = components.find(c => c.overextended && c.demand > c.capacity && c.id !== 'home');
  assert(strained, 'Actual isolated component strain is required, not an authored display quote');
  const holders = [...v.neuralSupport.holders].filter(h => h.effectiveHumanRetainedEquivalentMinds > 0).sort((a, b) => b.effectiveHumanRetainedEquivalentMinds - a.effectiveHumanRetainedEquivalentMinds);
  let selected, route;
  for (const holder of holders) {
    const theaterId = holder.holderId, support = quotePlanetaryInvasion(source, 'planetary-neural-support-grow', {holderId: theaterId, amountKg: 20000}), cortex = quotePlanetaryInvasion(source, 'planetary-neural-cortex-grow', {holderId: theaterId, amountKg: 30000});
    if (!support?.ok || !cortex?.ok) continue;
    for (const link of v.links.filter(l => [l.fromId, l.toId].includes(theaterId))) {
      const payload = {linkId: link.id, fromId: theaterId, kind: 'reserve', amountKg: 1000000};
      const quote = quotePlanetaryInvasion(source, 'planetary-metabolism-ship', payload);
      if (quote?.ok) {route = {name: 'route', snapshot: 'supported', theaterId, action: 'planetary-metabolism-ship', payload, formId: `ship-${link.id}`, quote}; break;}
    }
    if (route) {selected = holder; break;}
  }
  assert(selected && route, 'Need a genuinely supported holder with affordable support, cortex and a real adjacent route');
  const theaterId = selected.holderId;
  const order = (name, action, payload, formId, snapshot = 'supported') => ({name, snapshot, theaterId, action, payload, formId, quote: quotePlanetaryInvasion(fixtures[snapshot], action, payload)});
  const orders = [
    order('support', 'planetary-neural-support-grow', {holderId: theaterId, amountKg: 20000}, `neural-support-${theaterId}`),
    order('cortex', 'planetary-neural-cortex-grow', {holderId: theaterId, amountKg: 30000}, `neural-cortex-${theaterId}`),
    order('food-policy', 'planetary-invasion-custody-policy', {theaterId, mode: 'food', confirm: true}, `custody-${theaterId}-food`),
    order('retention-policy', 'planetary-invasion-custody-policy', {theaterId, mode: 'fraction', fraction: 1, confirm: true}, `custody-${theaterId}-all`), route,
  ];
  for (const o of orders) assert.equal(o.quote?.ok, true, `${o.name}: ${o.quote?.reason}`);
  let fleet = null;
  if (fixtures.earth) {
    const e = views.earth, a = e?.awakening;
    assert(e?.active && e.proof.body.conserved && e.substrate.conserved && a?.conserved);
    assert(a.structureKg > 0 && a.mineralScaffoldKg > 0 && a.structuralWaterKg > 0);
    for (const id of ['cortex', 'circulation', 'senses', 'predation']) assert(a.stages.find(s => s.id === id)?.complete, `earth: ${id} must actually mature`);
    assert.equal(a.hunt.observed, true); assert.equal(a.hunt.completed, false); assert.equal(a.hunt.active, null);
    assert.equal(a.hunt.sorties.length, 0, 'Use a genuine pre-first-hunt input, not a later repeated hunt');
    const offer = a.huntActions.find(o => o.action === 'planetary-awakening-hunt' && o.quote?.ok);
    assert(offer, 'earth: actual hunt must be affordable without grants');
    orders.push({...order('hunt', offer.action, offer.payload, `${offer.action}-${offer.payload.tactic}-${offer.label}`, 'earth'), theaterId: e.theaters.find(t => t.tissueKg > 0).id});
    fleet = inspectMindFleet({milestoneAt: fixtures.earth.planetaryInvasion.fleetMilestoneAt, ending: fixtures.earth.ending, elapsed: fixtures.earth.elapsed});
    currentSaveRoundtrip(fixtures.earth, 'pre-hunt input with optional nonterminal fleet');
  }
  const terminalHunt = fixtures.terminal ? verifyMindTerminal(fixtures.terminal, views.terminal) : null;
  return {views, orders, theaterId, strainedTheaterId: strained.holderIds.find(id => v.theaters.some(t => t.id === id)), support: {historicalIdentityEndedPeople: v.neuralHarvest.historicalIdentityEndedPeople ?? source.planetaryNeuralHarvest?.totals?.historicalPeople, usefulHumanEquivalentMinds: useful, holder: selected, components, coefficients: v.neuralSupport.coefficients, newRetentionExecuted: false}, fleet, terminalHunt};
}

export function verifyMindOrder(before, after, order, quote) {
  assert.equal(after.elapsed, before.elapsed); assert.equal(after.paused, true); assert.equal(after.ending, null);
  const id = order.payload.holderId || order.payload.theaterId || order.payload.fromId;
  if (['support', 'cortex'].includes(order.name)) {
    const a = before.planetaryMetabolism.nodes[id], b = after.planetaryMetabolism.nodes[id], old = before.planetaryNeuralSupport.holders[id], h = after.planetaryNeuralSupport.holders[id];
    close(b.reserveKg, a.reserveKg - quote.amountKg, 'Actual neural reserve debit');
    assert.equal(b.fuelKg, a.fuelKg, 'Construction fuel is paid during real work, not fabricated here');
    assert.equal(h.supportKg, old.supportKg); assert.equal(h.grownKg, old.grownKg);
    const brood = h.broods.find(b => !old.broods.some(o => o.id === b.id));
    assert.equal(brood.kg, quote.amountKg); assert.equal(brood.workKg, 0); assert.equal(brood.readyAt, before.elapsed + quote.maturationSeconds);
    assert.deepEqual(after.planetaryNeuralHarvest, before.planetaryNeuralHarvest, 'No new retained people');
    assert.deepEqual(after.planetaryTheaters, before.planetaryTheaters, 'Grown cortex creates no population');
  } else if (order.name.endsWith('-policy')) {
    assert.deepEqual(after.planetaryCustodyPolicy.theaters[id], quote.policy);
    for (const key of ['planetaryMetabolism', 'planetaryTheaters', 'planetaryNeuralHarvest', 'planetaryNeuralSupport', 'lifeAccount']) assert.deepEqual(after[key], before[key], 'A future preference awards no food, brains or support');
  } else if (order.name === 'route') {
    const a = before.planetaryMetabolism.nodes[id], b = after.planetaryMetabolism.nodes[id];
    close(b.reserveKg, a.reserveKg - quote.amountKg, 'Actual cargo debit'); close(b.fuelKg, a.fuelKg - quote.fuelKg, 'Actual transit fuel debit');
    const shipment = after.planetaryMetabolism.shipments.find(s => !before.planetaryMetabolism.shipments.some(o => o.id === s.id));
    assert.equal(shipment.status, 'travelling'); assert.equal(shipment.loadedKg, 0); assert.equal(shipment.amountKg, quote.amountKg);
    assert.deepEqual(after.planetaryMetabolism.nodes[quote.toId], before.planetaryMetabolism.nodes[quote.toId], 'No destination cargo before loading and travel');
  } else if (order.name === 'hunt') {
    const a = before.planetaryAwakening, b = after.planetaryAwakening, sortie = b.hunt.sorties.at(-1);
    assert.equal(a.hunt.sorties.length, 0); assert.equal(b.hunt.sorties.length, 1, 'The desktop probe commits the genuine first hunt');
    assert.equal(sortie.status, 'reaching'); assert.equal(sortie.intercepted, false); assert.equal(sortie.endedAt, null);
    assert.equal(sortie.encounterResolved, false); assert.equal(sortie.guidanceQuality, 0); assert.equal(sortie.guidanceSeconds, 0); assert.equal(sortie.paidWorkKg, 0);
    assert.deepEqual(sortie.loans, quote.loans, 'No source tissue, fuel, work or return may be awarded on commitment');
    assert.deepEqual(b.hunt.target, a.hunt.target); assert.deepEqual(b.hunt.cargo, a.hunt.cargo, 'No hunt rewards on commitment');
    for (const loan of quote.loans) {
      close(b.pools[loan.theaterId].fuelKg, a.pools[loan.theaterId].fuelKg - loan.initialFuelKg, 'Paid source-local hunt fuel');
      close(b.stages.find(s => s.id === 'predation').components.find(c => c.theaterId === loan.theaterId).livingKg, a.stages.find(s => s.id === 'predation').components.find(c => c.theaterId === loan.theaterId).livingKg - loan.initialKg, 'Exclusive mature hunting anatomy');
    }
    assert.deepEqual(after.planetaryTheaters, before.planetaryTheaters, 'Finite orbital matter is not new edible biomass');
    assert.deepEqual(after.lifeAccount, before.lifeAccount, 'A hunt commitment does not create or resolve people');
  } else assert.fail(`Unknown acceptance order ${order.name}`);
  return currentSaveRoundtrip(after, order.name);
}

export function preflightMindOrders(fixtures, prepared) {
  const results = prepared.orders.map(order => {
    const source = fixtures[order.snapshot], before = structuredClone(source), working = restoreGame(structuredClone(source));
    const quote = quotePlanetaryInvasion(working, order.action, order.payload);
    assert.deepEqual(quote, order.quote); assert.deepEqual(working, before, 'Public quoting must be read-only');
    const result = act(working, order.action, structuredClone(order.payload));
    assert.equal(result?.ok, true, `${order.name}: ${result?.message}`);
    const roundtrip = verifyMindOrder(before, working, order, quote);
    assert.deepEqual(source, before, 'Never modify the earned input');
    return {name: order.name, action: order.action, payload: order.payload, quote, scope: 'throwaway-paused-public-command', earnedCampaignProgress: false, billionScaleAffordabilityClaim: false, costVerified: true, restoreVerified: true, beforeSha256: stateHash(before), ...roundtrip};
  });
  return {orders: results, nativeSteps: 0, grants: [], inputsUnchanged: true, terminalActualEarnedRestore: !!fixtures.terminal};
}

/** Explicit cloud QA provenance is not a GitHub execution or release approval. */
export function mindCloudOrigin({executionId, startedAt}) {
  assert.match(executionId || '', /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/);
  assert.equal(new Date(startedAt).toISOString(), startedAt);
  return {kind: 'cloud-local', environment: 'authorized-cloud-workspace', executionId, startedAt, runId: null, runUrl: null, gitCommit: null};
}

export function mindExecutionIdentity(build) {
  return build.cloudOrigin ? {...mindCloudOrigin(build.cloudOrigin), sourceSha256: build.sourceSha256} : {runId: build.runId, runUrl: build.runUrl, gitCommit: build.gitCommit, sourceSha256: build.sourceSha256};
}

export async function mindReleaseRoutingIdentity({root = process.cwd()} = {}) {
  const files = {};
  for (const path of MIND_CLOUD_RELEASE_IDENTITY_FILES) files[path] = hash(await readFile(resolve(root, path)));
  return files;
}

/** Scope-locked identity: no historic-save catalog or unrelated recipe hashes. */
export async function mindBuildIdentity({root = process.cwd(), runId = process.env.GITHUB_RUN_ID, gitCommit = process.env.CAMPAIGN_SOURCE_SHA || process.env.GITHUB_SHA, cloudOrigin} = {}) {
  const bytes = path => readFile(resolve(root, path)), manifestBytes = await bytes('dist/build-manifest.json'), build = JSON.parse(manifestBytes), source = await fingerprintFiles(resolve(root, 'src'));
  assert.equal(build.sourceSha256, source.sha256, 'Build must match current source');
  assert.deepEqual(build.inputs, source.files.map(file => ({...file, path: `src/${file.path}`})));
  assert.deepEqual(build.entrypoints, BUNDLED_ENTRYPOINTS);
  assert.equal(build.assetPath, `assets/${build.assetSha256.slice(0, 16)}`);
  const assets = await fingerprintFiles(resolve(root, 'dist', build.assetPath));
  assert.equal(assets.sha256, build.assetSha256); assert.deepEqual(assets.files, build.outputs);
  const pkg = await bytes('package.json'), sourceIndex = await bytes('index.html'), index = await bytes('dist/index.html');
  assert.equal(build.release, JSON.parse(pkg).version);
  assert.equal(index.toString(), sourceIndex.toString().replaceAll('./src/', `./${build.assetPath}/`).replace('</head>', `  <meta name="game-release" content="${build.release}" />\n</head>`));
  const favicon = await bytes('favicon.svg'); assert.equal(hash(await bytes('dist/favicon.svg')), hash(favicon)); assert.equal((await bytes('dist/.nojekyll')).length, 0);
  const origin = cloudOrigin ? mindCloudOrigin(cloudOrigin) : null;
  if (!origin) {assert.match(gitCommit || '', /^[a-f0-9]{40}$/); assert(Number.isSafeInteger(Number(runId)) && Number(runId) > 0);}
  const releaseSelection = await selectPlanetaryBrowserRelease({root});
  assert.equal(releaseSelection.kind, 'planetary-mind-v045', 'The actual coherent v0.45 selection must exist before recording a release identity');
  const recipeFiles = {};
  for (const path of origin ? MIND_CLOUD_IDENTITY_FILES : MIND_IDENTITY_FILES) recipeFiles[path] = hash(await bytes(path));
  return {kind: 'planetary-mind-build-identity', runId: origin ? null : Number(runId), runUrl: origin ? null : `https://github.com/acornlad-prime/tyrseedendgame/actions/runs/${runId}`, gitCommit: origin ? null : gitCommit, ...(origin ? {cloudOrigin: origin, identityScope: 'executed-cloud-qa', unexercisedReleaseFiles: MIND_CLOUD_RELEASE_IDENTITY_FILES} : {}), releaseSelection, release: build.release, sourceSha256: build.sourceSha256, assetSha256: build.assetSha256, manifestSha256: hash(manifestBytes), sourceIndexSha256: hash(sourceIndex), indexSha256: hash(index), faviconSha256: hash(favicon), packageSha256: hash(pkg), recipeFiles};
}
