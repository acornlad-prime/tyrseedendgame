import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, restoreGame } from '../src/engine.js';
import { createEvolutionConflicts, restoreEvolutionConflicts, evolutionConflictsAction, evolutionConflictsTick, evolutionConflictsView, evolutionConflictsHistory, evolutionConflictsOperationReason } from '../src/evolution-conflicts.js';
import { evolutionConflictsPanel } from '../src/evolution-conflicts-ui.js';
import { createWaterServiceAgreement, newDaughter, governanceAction, createAccessAgreement } from '../src/governance.js';
import { addGroup, launchOperation, forcesTick, withdrawNegotiatedOperation } from '../src/forces.js';
import { institutionsTick } from '../src/institutions.js';
import { dominionAction, dominionTick } from '../src/dominion.js';
import { regionalDevelopmentTick } from '../src/regional-development.js';
import { at, conflictApi as api, conflictForecast as forecast, prepareConflictState, prepareNurseryConflict, paidEnemy, discoverConflicts } from './helpers/evolution-conflicts-fixtures.js';
const clone = structuredClone;
function call(s, c, suffix, extra = {}) { return evolutionConflictsAction(s, `life-conflict-${suffix}`, { id: c.id, ...extra }, api); }
function hear(s, kind) { const c = s.evolutionConflicts.records.find(c => c.kind === kind); assert.ok(c, kind); assert.equal(call(s, c, 'hear').ok, true); return c; }
function tick(s, seconds, work = null) { for (let n = 0; n < seconds * 4; n++) { s.elapsed += .25; const f = forecast(s); work?.(s, f, .25, api); evolutionConflictsTick(s, f, .25, api); } }
function valid(s) { assert.deepEqual(restoreEvolutionConflicts(clone(s.evolutionConflicts), s), s.evolutionConflicts); }

test('new lives remain quiet; views are pure and legacy saves receive no invented conflict history', () => {
  const s = createGame(); s.evolutionConflicts = createEvolutionConflicts(); const before = clone(s);
  assert.equal(evolutionConflictsView(s, api).available, false); assert.equal(evolutionConflictsPanel(s, evolutionConflictsView(s, api)), ''); assert.deepEqual(s, before);
  assert.deepEqual(restoreEvolutionConflicts(undefined, s, true), createEvolutionConflicts());
  assert.throws(() => restoreEvolutionConflicts(undefined, s));
});
test('water access requires real compensation and continuous service, retaining actual residents', () => {
  const s = prepareConflictState(), a = createWaterServiceAgreement(s, 'hollow', api); a.status = 'breached'; a.arrears = 60;
  discoverConflicts(s); const c = hear(s, 'water'), source = at(s, 'hollow'), bank = s.campaign.factions.cities, people = at(s, 'city').population;
  const own = source.biomass, other = bank.biomass; assert.equal(call(s, c, 'compensate').ok, true); assert.equal(source.biomass, own - 100); assert.equal(bank.biomass, other + 100);
  const after = clone(s); assert.equal(call(s, c, 'compensate').ok, false); assert.deepEqual(s, after);
  tick(s, 20); assert.equal(c.proof, 20); evolutionConflictsTick(s, { siteRates: { hollow: { service: 0 } } }, .25, api); assert.equal(c.proof, 0);
  assert.equal(call(s, c, 'settle').ok, false); tick(s, 30); assert.equal(call(s, c, 'settle').ok, true); assert.equal(at(s, 'city').population, people); assert.equal(at(s, 'city').owner, 'cities'); valid(s);
});
test('a willing evacuation uses the real paid convoy and exact arrivals, never a missing population', () => {
  const s = prepareConflictState(); s.campaign.city.status = 'sheltered'; s.campaign.city.arrears = 70;
  discoverConflicts(s); const c = hear(s, 'evacuation'), origin = at(s, 'metropolis'), before = origin.population, total = s.sites.reduce((n, x) => n + x.population, 0);
  const bank = s.campaign.factions.cities.biomass, local = origin.biomass;
  assert.equal(call(s, c, 'evacuate').ok, true); const convoy = s.institutions.projects.find(p => p.id === c.receipts[0].referenceId);
  assert.equal(origin.biomass, local - 36); assert.equal(s.campaign.factions.cities.biomass, bank - 54); assert.equal(origin.population, before); valid(s);
  tick(s, 120, institutionsTick); assert.equal(convoy.movedPopulation, 100000); assert.equal(origin.population, before - 100000); assert.equal(s.sites.reduce((n, x) => n + x.population, 0), total);
  tick(s, 30); assert.equal(call(s, c, 'settle').ok, true); assert.match(evolutionConflictsHistory(s)[0], /100,000/); valid(s);
  const failed = prepareConflictState(); failed.campaign.city.arrears = 70; discoverConflicts(failed); const unserved = hear(failed, 'evacuation'); at(failed, 'metropolis').population -= 100000; tick(failed, 40); assert.equal(call(failed, unserved, 'settle').ok, false);
});
test('a weaker nursery negotiates an exact paid pause; armies return and no combat victory is invented', () => {
  const { state: s, enemy } = prepareNurseryConflict(); const c = hear(s, 'nursery'), op = s.forces.operations.find(o => o.id === c.evidenceId), support = op.support, capital = clone(enemy.capital), owners = s.sites.map(x => [x.id, x.owner]);
  const beforeBank = s.campaign.factions.directorate.biomass, beforeOwn = at(s, 'hollow').biomass, defeats = s.stats.assaultsSurvived;
  assert.equal(call(s, c, 'parley').ok, true); assert.equal(at(s, 'hollow').biomass, beforeOwn - 60); assert.equal(s.campaign.factions.directorate.biomass, beforeBank + 60);
  assert.equal(op.status, 'withdrawn'); assert.equal(op.support, 0); assert.equal(enemy.biomass, support); assert.equal(enemy.location.kind, 'travel'); assert.deepEqual(enemy.capital, capital); assert.equal(s.stats.assaultsSurvived, defeats); assert.deepEqual(s.sites.map(x => [x.id, x.owner]), owners); valid(s);
  assert.match(evolutionConflictsOperationReason(s, { actorId: 'directorate', kind: 'secure', sourceId: 'plateau', siteId: 'uplands' }), /paid nursery pause/);
  assert.equal(evolutionConflictsOperationReason(s, { actorId: 'directorate', kind: 'secure', sourceId: 'plateau', siteId: 'foundry' }), '');
  assert.equal(evolutionConflictsOperationReason(s, { actorId: 'combine', kind: 'secure', sourceId: 'foundry', siteId: 'uplands' }), '');
  assert.equal(evolutionConflictsOperationReason(s, { actorId: 'player', kind: 'defend', sourceId: 'uplands', siteId: 'uplands' }), '');
  tick(s, 30); assert.equal(call(s, c, 'settle').ok, true); assert.equal(s.forces.occupations.length, 0); valid(s);
  tick(s, 151); assert.equal(evolutionConflictsOperationReason(s, { actorId: 'directorate', kind: 'secure', sourceId: 'plateau', siteId: 'uplands' }), '');
});
test('the ceasefire cannot command other operations, reset its time, or bypass a refused term', () => {
  const { state: s } = prepareNurseryConflict({ refuse: true }); const c = hear(s, 'nursery'), before = clone(s);
  assert.equal(call(s, c, 'parley').ok, false); assert.deepEqual(s, before); assert.equal(withdrawNegotiatedOperation(s, c.evidenceId, c.id, api).ok, false);
  s.campaign.factions.directorate.relation = -20; assert.equal(call(s, c, 'parley').ok, true); const after = clone(s); assert.equal(call(s, c, 'parley').ok, false); assert.deepEqual(s, after);
  const g = paidEnemy(s, 'directorate', 'plateau'); const r = launchOperation(s, { actorId: 'directorate', kind: 'secure', sourceId: 'plateau', siteId: 'uplands', groupIds: [g.id], support: 40 }, api); assert.equal(r.ok, false); assert.match(r.message, /pause/);
});
test('nursery defense is a real supplied operation and cannot claim safety while an attack remains', () => {
  const { state: s } = prepareNurseryConflict(); const c = hear(s, 'nursery'), source = at(s, 'uplands'); source.biomass -= 70; s.stats.spent += 70;
  const g = addGroup(s, { formId: 'warden', capital: [70], siteId: source.id });
  const before = source.biomass; assert.equal(call(s, c, 'defend', { groupIds: [g.id] }).ok, true); assert.equal(source.biomass, before - 60); const defend = s.forces.operations.find(o => o.id === c.receipts[0].referenceId); assert.equal(g.operationId, defend.id); tick(s, 40); assert.equal(c.proof, 0);
  source.organCosts.nursery = []; source.organs.nursery = 0; tick(s, .25); assert.equal(c.status, 'failed'); assert.equal(call(s, c, 'settle').ok, false); valid(s);
});
test('a daughter can refuse passage, then accept a real compact and physical group journey without losing autonomy', () => {
  const s = prepareConflictState(), t = at(s, 'marsh'); t.owned = t.discovered = true; t.biomass = 500; t.organs.heart = 1; t.organCosts.heart = [100];
  const d = newDaughter(s, 'daughter-1', t); d.status = 'independent'; d.loyalty = 30; s.campaign.daughters.push(d);
  at(s, 'hollow').biomass -= 40; s.stats.spent += 40; const g = addGroup(s, { formId: 'scout', capital: [40], siteId: 'hollow' }); discoverConflicts(s); const c = hear(s, 'passage');
  const before = clone(s); assert.equal(call(s, c, 'compact').ok, false); assert.deepEqual(s, before);
  d.loyalty = 80; const own = at(s, 'hollow').biomass, hers = t.biomass; assert.equal(call(s, c, 'compact').ok, true); assert.equal(t.biomass, hers + 60); assert.equal(at(s, 'hollow').biomass, own - 60);
  assert.equal(call(s, c, 'travel').ok, true); assert.equal(g.location.kind, 'travel'); tick(s, 100, forcesTick); assert.equal(g.location.siteId, t.id); assert.equal(call(s, c, 'settle').ok, true); assert.equal(d.status, 'independent'); valid(s);
});
test('restitution needs the exact reconciliation completion receipt and separately funded damage repair', () => {
  const s = prepareConflictState(), t = at(s, 'granary'); t.administration = 'rule'; s.forces.occupations.push({ siteId: t.id, actorId: 'player', previousOwner: 'cities', resistance: 35, establishedAt: 90 });
  s.regionalDevelopment.regions.granary.infrastructure = .6; s.regionalDevelopment.regions.granary.damage = .4;
  discoverConflicts(s); const c = hear(s, 'restitution'), bank = s.campaign.factions.cities.biomass;
  assert.equal(call(s, c, 'reconcile').ok, true); const j = s.dominion.jobs[0]; assert.equal(c.receipts[0].completedAt, null);
  tick(s, 120, dominionTick); assert.equal(t.administration, undefined); assert.equal(t.owner, 'cities'); assert.equal(s.campaign.factions.cities.biomass, bank + 100); assert.equal(c.receipts[0].completedAt, s.elapsed);
  tick(s, 30); assert.equal(c.proof, 0); assert.equal(call(s, c, 'rebuild').ok, true); tick(s, 150, regionalDevelopmentTick); tick(s, 30, regionalDevelopmentTick);
  assert.equal(call(s, c, 'settle').ok, true); assert.equal(s.regionalDevelopment.regions.granary.damage, .4); assert.equal(s.regionalDevelopment.regions.granary.reconstructed, .35); valid(s);
  const canceled = prepareConflictState(), q = at(canceled, 'granary'); q.administration = 'rule'; canceled.forces.occupations.push({ siteId: q.id, actorId: 'player', previousOwner: 'cities', resistance: 35, establishedAt: 90 }); discoverConflicts(canceled); const unresolved = hear(canceled, 'restitution'); call(canceled, unresolved, 'reconcile'); dominionAction(canceled, 'dominion-cancel', { id: canceled.dominion.jobs[0].id }, api); canceled.forces.occupations = []; delete q.administration; tick(canceled, 35); assert.equal(call(canceled, unresolved, 'settle').ok, false);
});
test('native records reject malformed identity, forged payments, mismatched operations and invalid progress', () => {
  const { state: s } = prepareNurseryConflict(), c = hear(s, 'nursery'); call(s, c, 'parley'); valid(s);
  for (const mutate of [r => r.records.push(clone(r.records[0])), r => r.records[0].extra = true, r => r.records[0].receipts[0].amount = 0, r => r.records[0].truceUntil += 1, r => r.records[0].actorId = 'cities', r => r.records[0].proof = 31, r => r.records[0].proof = 30, r => r.records[0].receipts[0].referenceId = 'o999']) { const raw = clone(s.evolutionConflicts); mutate(raw); assert.throws(() => restoreEvolutionConflicts(raw, s)); }
  const viewBefore = clone(s); const html = evolutionConflictsPanel(s, { evolutionConflicts: evolutionConflictsView(s, api, forecast(s)) }); assert.deepEqual(s, viewBefore); assert.match(html, /180 seconds/); assert.match(html, /data-life-payload/); assert.doesNotMatch(html, /total victory/i);
});

test('actual combat casualties and damaged tissue survive a later negotiated settlement', () => {
  const { state: s } = prepareNurseryConflict(), c = hear(s, 'nursery'), source = at(s, 'uplands');
  source.biomass -= 140; s.stats.spent += 140; const g = addGroup(s, { formId: 'warden', capital: [70, 70], siteId: source.id });
  assert.equal(call(s, c, 'defend', { groupIds: [g.id], support: 150 }).ok, true);
  const o = s.forces.operations.find(o => o.id === c.evidenceId);
  for (let i = 0; i < 1200 && o.losses === 0 && !['lost', 'withdrawn', 'won'].includes(o.status); i++) tick(s, .25, (state, f, dt) => forcesTick(state, f, dt, { ...api, militaryStrategy: () => null }));
  assert.ok(o.losses > 0, 'ordinary combat must destroy an actual paid body'); assert.ok(source.health < 1, 'ordinary combat must scar the actual target');
  const enemyLoss = s.campaign.factions.directorate.lost, health = source.health, loss = o.losses;
  assert.equal(call(s, c, 'parley').ok, true); tick(s, 30); assert.equal(call(s, c, 'settle').ok, true);
  assert.equal(s.campaign.factions.directorate.lost, enemyLoss); assert.equal(source.health, health); assert.equal(c.observed.losses, loss); assert.match(evolutionConflictsHistory(s)[0], /was not refunded/); valid(s);
});
test('civilian refusal and protected commitments cannot be bypassed through a conflict button', () => {
  const s = prepareConflictState(); s.campaign.city.arrears = 70; discoverConflicts(s); const c = hear(s, 'evacuation');
  s.settlements.programs.push({ id: 'protected-test', siteId: 'metropolis', status: 'active', cohortIds: [] });
  const before = clone(s); assert.equal(call(s, c, 'evacuate').ok, false); assert.deepEqual(s, before); assert.equal(c.receipts.length, 0);
});
test('prepared browser scenario is a legal native save before integration and includes an actual refusal case', () => {
  for (const refuse of [false, true]) { const { state: s } = prepareNurseryConflict({ refuse }); assert.equal(restoreGame(clone(s)).version, s.version); valid(s); const c = hear(s, 'nursery'); assert.equal(call(s, c, 'parley').ok, !refuse); }
});

test('adding a real defensive watch cannot erase or extend already-paid local pause terms', () => {
  const { state: s } = prepareNurseryConflict(), c = hear(s, 'nursery'); assert.equal(call(s, c, 'parley').ok, true); const deadline = c.truceUntil;
  at(s, 'uplands').biomass -= 70; s.stats.spent += 70; const g = addGroup(s, { formId: 'warden', capital: [70], siteId: 'uplands' });
  assert.equal(call(s, c, 'defend', { groupIds: [g.id] }).ok, true); assert.equal(c.approach, 'truce'); assert.equal(c.truceUntil, deadline); assert.equal(c.receipts.find(r => r.action === 'operation').amount, 60); valid(s);
});
