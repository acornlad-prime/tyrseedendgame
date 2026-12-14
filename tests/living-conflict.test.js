import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/engine.js';
import * as forces from '../src/forces.js';
import { strategicTick } from '../src/strategic-operations.js';
import { institutionResidentProject } from '../src/institutions.js';
import { paidGroup } from './helpers/force-fixtures.js';
import { createLivingConflict, livingConflictLossQuote, partitionLivingConflictLoss, livingConflictHeld, livingConflictQuote, livingConflictAction, livingConflictTick, livingConflictConnectionReason, livingConflictOperationReason, livingConflictResolveOperation, livingConflictView, observeLivingConflict, livingConflictPrepareHuman, livingConflictHumanLaunchQuote, livingConflictLaunchHuman, livingConflictRepairHuman, livingConflictHumanStrategy, livingConflictClearanceLossAuthorized, restoreLivingConflict } from '../src/living-conflict.js';
const clone = structuredClone;
const at = (s, id) => s.sites.find(t => t.id === id);
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} != ${b}`);
function fixture() {
  const s = createGame(); s.campaign.act = 3; s.discoveries.push('rooting', 'mobility', 'sovereignty'); s.flags = { encounter: true, echo: true, pactOffered: true };
  for (const id of ['hollow', 'marsh', 'quarry']) { const t = at(s, id); t.owned = t.discovered = true; t.biomass = 2000; t.health = 1; t.organs.collector = 1; t.organCosts.collector = [30]; t.organs.cortex = 1; t.organCosts.cortex = [45]; }
  at(s, 'marsh').organs.heart = 1; at(s, 'marsh').organCosts.heart = [100];
  s.livingConflict = createLivingConflict(s); return s;
}
const api = { attention: () => 30, usedAttention: s => forces.forcesAttention(s) };
function tick(s, seconds, custom = api) {
  for (let i = 0; i < seconds; i++) { s.elapsed++; const f = { operationAttentionAvailable: 30, siteRates: Object.fromEntries(s.sites.map(t => [t.id, { maintenanceFactor: 1 }])) }; livingConflictTick(s, f, 1, custom); }
}
function loss(s, extra = {}) { return partitionLivingConflictLoss(s, { siteId: 'marsh', ownerId: 'player', sourceKind: 'branch', sourceId: 'native-branch-loss-1', amount: 100, recoverableFraction: .4, ...extra }); }
function group(s, siteId) { return paidGroup(s, 'warden', siteId, { fundingSiteId: siteId, biomass: 5 }); }
function roundTrip(s) { assert.deepEqual(restoreLivingConflict(clone(s.livingConflict), s, api), s.livingConflict); }

test('prospective loss preflight is pure, partitions exact source and never consults cumulative loss', () => {
  const s = fixture(); s.stats.lost = 9e8;
  const p = { siteId: 'marsh', ownerId: 'player', sourceKind: 'branch', sourceId: 'removal-1', amount: 100, recoverableFraction: .4 }, before = clone(s);
  const q = livingConflictLossQuote(s, p); assert.equal(q.ok, true); assert.deepEqual(s, before);
  const r = partitionLivingConflictLoss(s, p); assert.equal(r.retained, 40); assert.equal(r.irreversible, 60); assert.equal(livingConflictHeld(s), 40); assert.equal(s.stats.lost, 9e8);
  assert.equal(s.sites.find(t => t.id === p.siteId).biomass, before.sites.find(t => t.id === p.siteId).biomass, 'only source owner removes original material');
  const after = clone(s); assert.throws(() => partitionLivingConflictLoss(s, p)); assert.deepEqual(s, after); roundTrip(s);
});
test('legacy initialization creates no retrospective ruins and missing new-save state is rejected', () => {
  const s = fixture(); s.stats.lost = 1e9; assert.equal(restoreLivingConflict(undefined, s, api, true).ruins.length, 0); assert.throws(() => restoreLivingConflict(undefined, s));
});
test('finite salvage pays processing and transfers in installments without new gathered material', () => {
  const s = fixture(), r = loss(s), t = at(s, 'marsh'), original = t.biomass, gathered = s.totalGathered, recovered = s.stats.recovered;
  const q = livingConflictQuote(s, 'salvage', { id: r.ruinId, amount: 30 }, api); assert.equal(q.ok, true); const before = clone(s); livingConflictQuote(s, 'salvage', { id: r.ruinId, amount: 30 }, api); assert.deepEqual(s, before);
  assert.equal(livingConflictAction(s, 'life-conflict-salvage', { id: r.ruinId, amount: 30 }, api).ok, true); near(t.biomass, original - q.fee);
  tick(s, 10); near(t.biomass, original - q.fee + 10); near(livingConflictHeld(s), 30); roundTrip(s);
  tick(s, 20); near(t.biomass, original - q.fee + 30); near(livingConflictHeld(s), 10); assert.equal(s.totalGathered, gathered); assert.equal(s.stats.recovered, recovered);
  assert.equal(livingConflictAction(s, 'life-conflict-salvage', { id: r.ruinId, amount: 11 }, api).ok, false); roundTrip(s);
});
test('a retained lot cannot be assigned twice, exceed its source or transfer through revoked rights', () => {
  const s = fixture(), r = loss(s); livingConflictAction(s, 'life-conflict-salvage', { id: r.ruinId }, api);
  assert.equal(livingConflictAction(s, 'life-conflict-salvage', { id: r.ruinId }, api).ok, false);
  const t = at(s, 'marsh'); t.owned = false; const stock = t.biomass; tick(s, 10); assert.equal(t.biomass, stock); assert.equal(livingConflictHeld(s), 40);
  t.owned = true; tick(s, 40); assert.equal(livingConflictHeld(s), 0); assert.equal(livingConflictAction(s, 'life-conflict-salvage', { id: r.ruinId }, api).ok, false); roundTrip(s);
});
test('cancelling recovery preserves real partial output and every unsalvaged remnant', () => {
  const s = fixture(), r = loss(s); const start = livingConflictAction(s, 'life-conflict-salvage', { id: r.ruinId }, api); tick(s, 10);
  const stock = at(s, 'marsh').biomass; assert.equal(livingConflictAction(s, 'life-conflict-cancel', { id: start.workId }, api).ok, true); tick(s, 20); assert.equal(at(s, 'marsh').biomass, stock); near(livingConflictHeld(s), 30); roundTrip(s);
});
test('foreign material claims survive occupation and cannot be appropriated by salvage', () => {
  const s = fixture(), r = loss(s, { ownerId: 'cities' }); const before = clone(s);
  assert.equal(livingConflictAction(s, 'life-conflict-salvage', { id: r.ruinId }, api).ok, false); assert.deepEqual(s, before); roundTrip(s);
});
test('restoration consumes only finite remnants plus exact newly paid replacement tissue', () => {
  const s = fixture(), r = loss(s, { sourceKind: 'organ', sourceId: 'collector-destroyed-1', amount: 100, organId: 'collector', organCapital: 100 });
  const restoration = { ...api, livingConflictRestoreReason: () => '', livingConflictRestoreOrgan(s, p) { const t = at(s, p.siteId); t.biomass -= p.makeup; t.organs[p.organId]++; t.organCosts[p.organId].push(p.organCapital); return { ok: true, restoredCapital: p.organCapital }; } };
  const t = at(s, 'marsh'), original = t.biomass, count = t.organs.collector, q = livingConflictQuote(s, 'restore', { id: r.ruinId }, restoration);
  assert.equal(q.ok, true); assert.equal(q.makeup, 60); assert.equal(livingConflictAction(s, 'life-conflict-restore', { id: r.ruinId }, restoration).ok, true);
  tick(s, 89, restoration); assert.equal(t.organs.collector, count); near(livingConflictHeld(s), 40);
  tick(s, 1, restoration); assert.equal(t.organs.collector, count + 1); assert.equal(t.organCosts.collector.at(-1), 100); near(t.biomass, original - q.fee - 60); near(livingConflictHeld(s), 0); roundTrip(s);
});
test('native restoration refusal or unavailable population guards cannot consume retained material', () => {
  const s = fixture(), r = loss(s, { sourceKind: 'organ', sourceId: 'collector-destroyed-1', amount: 100, organId: 'collector', organCapital: 100 });
  const before = clone(s); assert.equal(livingConflictAction(s, 'life-conflict-restore', { id: r.ruinId }, api).ok, false); assert.deepEqual(s, before);
  const blocked = { ...api, livingConflictRestoreReason: () => 'Protected residents require this support slot.', livingConflictRestoreOrgan: () => { throw new Error('must not mutate'); } };
  assert.equal(livingConflictAction(s, 'life-conflict-restore', { id: r.ruinId }, blocked).ok, false); assert.deepEqual(s, before);
});
test('corridor objectives commit real native garrisons and support atomically', () => {
  const s = fixture(), a = group(s, 'hollow'), b = group(s, 'marsh'), p = { sourceId: 'hollow', targetId: 'marsh', groupIds: [a.id], targetGroupIds: [b.id] }, before = clone(s);
  assert.equal(livingConflictAction(s, 'life-conflict-corridor', { ...p, targetGroupIds: [] }, api).ok, false); assert.deepEqual(s, before);
  assert.equal(livingConflictAction(s, 'life-conflict-corridor', p, api).ok, true); assert.equal(s.forces.operations.length, 2); near(at(s, 'hollow').biomass, at(before, 'hollow').biomass - 40); near(at(s, 'marsh').biomass, at(before, 'marsh').biomass - 40); roundTrip(s);
  for (let i = 0; i < 181; i++) { s.elapsed++; const f = { operationAttentionAvailable: 30, siteRates: Object.fromEntries(s.sites.map(t => [t.id, { maintenanceFactor: 1 }])) }; forces.forcesTick(s, f, 1, api); livingConflictTick(s, f, 1, api); }
  assert.equal(s.livingConflict.objectives[0].status, 'completed'); assert.equal(s.forces.groups.filter(g => g.actorId === 'player').length, 2); roundTrip(s);
});
test('failed corridor protection returns surviving real groups with native unused support', () => {
  const s = fixture(), a = group(s, 'hollow'), b = group(s, 'marsh'); const start = livingConflictAction(s, 'life-conflict-corridor', { sourceId: 'hollow', targetId: 'marsh', groupIds: [a.id], targetGroupIds: [b.id] }, api);
  const j = s.livingConflict.objectives.find(j => j.id === start.objectiveId); forces.forcesAction(s, 'operation-withdraw', { id: j.operationIds[0] }, api); tick(s, 1);
  assert.equal(j.status, 'interrupted'); assert.ok(s.forces.operations.every(o => o.status === 'withdrawn')); assert.equal(s.forces.groups.length, 2); assert.ok(a.biomass > 5 && b.biomass > 5); roundTrip(s);
});
test('evacuation cover binds a real native departure and counts only its recorded arrivals', () => {
  const s = fixture(), a = group(s, 'marsh'); const p = { sourceId: 'marsh', targetId: 'hollow', groupIds: [a.id], departure: { system: 'human', id: 'human-convoy-1' } }, before = clone(s);
  assert.equal(livingConflictAction(s, 'life-conflict-evacuation', p, api).ok, false); assert.deepEqual(s, before);
  s.humanAgendas.plans.push({ id: 'human-convoy-1', kind: 'evacuate', sourceId: 'marsh', targetId: 'hollow', status: 'preparing', movedPopulation: 0 });
  assert.equal(livingConflictAction(s, 'life-conflict-evacuation', p, api).ok, true); const population = s.sites.reduce((n, t) => n + t.population, 0);
  const convoy = s.humanAgendas.plans.at(-1); convoy.movedPopulation = 17; convoy.status = 'completed'; tick(s, 1);
  const j = s.livingConflict.objectives[0]; assert.equal(j.status, 'completed'); assert.equal(j.moved, 17); assert.equal(s.sites.reduce((n, t) => n + t.population, 0), population); assert.equal(s.forces.operations[0].status, 'withdrawn'); roundTrip(s);
});
test('reclamation needs an actual prior material or civic claim and cannot invent residents', () => {
  const s = fixture(), a = group(s, 'hollow'), t = at(s, 'marsh'); t.owned = false; t.owner = 'cities'; t.population = 100; s.campaign.policies.authority = 'rule';
  const p = { sourceId: 'hollow', targetId: 'marsh', groupIds: [a.id] }; assert.equal(livingConflictQuote(s, 'reclaim', p, api).ok, false);
  loss(s); assert.equal(livingConflictQuote(s, 'reclaim', p, api).ok, true); t.population = 0; assert.equal(livingConflictQuote(s, 'reclaim', p, api).ok, false);
});
// New native kinds are deliberately tested through the exact boundary adapter,
// not misrepresented as integrated into forces.js in this isolated module.
function specialApi() {
  return { ...api, livingConflictTargetVisible: () => true, livingConflictObjectiveReason: () => '', livingConflictOrganReason: () => '', livingConflictRemoveOrgan(s, p) { const t = at(s, p.targetId), cost = t.organCosts[p.organId].pop(); t.organs[p.organId]--; const loss = partitionLivingConflictLoss(s, { siteId: t.id, ownerId: 'player', sourceKind: 'organ', sourceId: p.id, amount: cost, organId: p.organId, organCapital: cost }); s.stats.lost += loss.irreversible; return { ok: true, removedCapital: cost, ruinId: loss.ruinId }; },
    validateOperation(s, p, api) { const why = livingConflictOperationReason(s, p, api); return why ? { ok: false, message: why } : { ok: true }; },
    launchOperation(s, p, api) { const why = livingConflictOperationReason(s, p, api); if (why) return { ok: false, message: why }; const source = p.actorId === 'player' ? at(s, p.sourceId) : s.campaign.factions[p.actorId]; source.biomass -= p.support; if (p.actorId !== 'player') source.spent = (source.spent || 0) + p.support; const o = { ...p, id: `o${++s.forces.serial}`, targetId: p.siteId, status: 'fighting', initialSupport: p.support, progress: 0, duration: 120, startedAt: s.elapsed }; s.forces.operations.push(o); for (const id of p.groupIds) s.forces.groups.find(g => g.id === id).operationId = o.id; return { ok: true, operationId: o.id }; } };
}
function enemy(s) { const t = at(s, 'marsh'), other = at(s, 'reservoir'); t.owned = false; t.owner = 'cities'; t.population = 100; other.discovered = true; other.owner = 'cities'; other.population = 100; other.ruined = false; return t; }
test('severing one real connection creates a durable cut, no capture, no second damage pulse', () => {
  const s = fixture(), t = enemy(s), a = group(s, 'hollow'), custom = specialApi(); const p = { sourceId: 'hollow', targetId: t.id, connectionId: 'reservoir', groupIds: [a.id] };
  assert.equal(livingConflictAction(s, 'life-conflict-sever', p, custom).ok, true); const op = s.forces.operations[0], population = t.population, capital = clone(a.capital);
  const result = livingConflictResolveOperation(s, op, custom); assert.equal(result.ok, true); assert.equal(result.handled, true); assert.ok(livingConflictConnectionReason(s, 'marsh', 'reservoir')); assert.equal(livingConflictConnectionReason(s, 'hollow', 'marsh'), ''); assert.equal(t.owner, 'cities'); assert.equal(t.population, population); assert.deepEqual(a.capital, capital);
  op.status = 'won'; tick(s, 1, custom); assert.equal(s.livingConflict.objectives[0].status, 'completed'); roundTrip(s);
});
test('cuts repair only with both endpoints permitted, real local costs and operating time', () => {
  const s = fixture(), t = enemy(s), a = group(s, 'hollow'), custom = specialApi(); livingConflictAction(s, 'life-conflict-sever', { sourceId: 'hollow', targetId: t.id, connectionId: 'reservoir', groupIds: [a.id] }, custom); const op = s.forces.operations[0]; livingConflictResolveOperation(s, op, custom); op.status = 'won'; tick(s, 1, custom);
  const cut = s.livingConflict.cuts[0]; assert.equal(livingConflictAction(s, 'life-conflict-repair', { id: cut.id }, custom).ok, false);
  for (const id of ['marsh', 'reservoir']) { const q = at(s, id); q.owned = true; q.owner = null; q.health = 1; q.biomass = 100; }
  assert.equal(livingConflictAction(s, 'life-conflict-repair', { id: cut.id }, custom).ok, true); assert.equal(at(s, 'marsh').biomass, 65); tick(s, 74, custom); assert.ok(livingConflictConnectionReason(s, 'marsh', 'reservoir')); tick(s, 1, custom); assert.equal(livingConflictConnectionReason(s, 'marsh', 'reservoir'), ''); roundTrip(s);
});
test('organ objectives bind exact operating paid anatomy and fail before a changed target can be removed', () => {
  const s = fixture(), t = enemy(s), a = group(s, 'hollow'), custom = specialApi(); const p = { sourceId: 'hollow', targetId: t.id, organId: 'collector', groupIds: [a.id] };
  assert.equal(livingConflictAction(s, 'life-conflict-organ', p, custom).ok, true); const op = s.forces.operations[0]; t.organCosts.collector[0] = 31; const before = clone(s);
  assert.equal(livingConflictResolveOperation(s, op, custom).ok, false); assert.deepEqual(s, before); t.organCosts.collector[0] = 30;
  const population = t.population, total = t.organCosts.collector[0]; const result = livingConflictResolveOperation(s, op, custom); assert.equal(result.ok, true); assert.equal(t.organs.collector, 0); assert.equal(t.population, population); near(s.stats.lost + livingConflictHeld(s), total); op.status = 'won'; tick(s, 1, custom); roundTrip(s);
});
test('sleeping, core or guarded resident anatomy cannot be targeted', () => {
  const s = fixture(), t = enemy(s), a = group(s, 'hollow'), custom = specialApi(), p = { sourceId: 'hollow', targetId: t.id, organId: 'collector', groupIds: [a.id] };
  s.distributedBody.sleepers.push({ siteId: t.id, organId: 'collector', amount: 1 }); assert.equal(livingConflictQuote(s, 'organ', p, custom).ok, false); s.distributedBody.sleepers = [];
  assert.equal(livingConflictQuote(s, 'organ', { ...p, organId: 'heart' }, custom).ok, false);
  const blocked = { ...custom, livingConflictOrganReason: () => 'Supported living residents require this organ.' }; const before = clone(s); assert.equal(livingConflictAction(s, 'life-conflict-organ', p, blocked).ok, false); assert.deepEqual(s, before);
});
function witnessFixture() {
  const s = fixture(), source = at(s, 'reservoir'), target = at(s, 'marsh'); source.owner = 'cities'; source.population = 100; source.industry = 8; source.discovered = true; source.owned = false; s.campaign.factions.cities.biomass = 1000; target.organs.shell = 1; target.organCosts.shell = [60]; return { s, source, target };
}
test('capability observations require real current witnesses and respect hidden and dormant anatomy', () => {
  const { s, target } = witnessFixture(); target.organs.veil = 1; observeLivingConflict(s); assert.equal(s.livingConflict.observations.some(e => e.actorId === 'cities' && e.siteId === target.id), false);
  target.organs.veil = 0; s.distributedBody.sleepers.push({ siteId: target.id, organId: 'shell', amount: 1 }); observeLivingConflict(s); const e = s.livingConflict.observations.find(e => e.actorId === 'cities' && e.siteId === target.id); assert.ok(e); assert.equal(e.capabilities.includes('shell'), false);
  s.distributedBody.sleepers = []; observeLivingConflict(s); assert.ok(s.livingConflict.observations.filter(e => e.actorId === 'cities' && e.siteId === target.id).at(-1).capabilities.includes('shell')); roundTrip(s);
});
test('paid human adaptation cannot create free formations or respond to unknown capabilities', () => {
  const { s, source, target } = witnessFixture(); observeLivingConflict(s); const e = s.livingConflict.observations.filter(e => e.actorId === 'cities' && e.siteId === target.id).at(-1), before = s.campaign.factions.cities.biomass, groups = clone(s.forces.groups);
  assert.equal(livingConflictPrepareHuman(s, { actorId: 'cities', kind: 'protection', observationId: e.id, sourceId: source.id }).ok, true); assert.equal(s.campaign.factions.cities.biomass, before - 24); assert.deepEqual(s.forces.groups, groups);
  const base = { sourceId: source.id, targetId: source.id, kind: 'defend', desiredGroups: 1, support: 50, withdrawAt: .5 }; assert.deepEqual(livingConflictHumanStrategy(s, 'cities', base), base);
  tick(s, 75); const adapted = livingConflictHumanStrategy(s, 'cities', base); assert.equal(adapted.desiredGroups, 2); assert.equal(adapted.support, 70); assert.deepEqual(s.forces.groups, groups);
  const duplicate = livingConflictPrepareHuman(s, { actorId: 'cities', kind: 'protection', observationId: e.id, sourceId: source.id }); assert.equal(duplicate.ok, false); roundTrip(s);
});
test('stale or remote evidence cannot authorize a human preparation or boost hidden strategy', () => {
  const { s, source, target } = witnessFixture(); observeLivingConflict(s); const e = s.livingConflict.observations.find(e => e.actorId === 'cities' && e.siteId === target.id); s.elapsed = 181;
  const before = clone(s); assert.equal(livingConflictPrepareHuman(s, { actorId: 'cities', kind: 'protection', observationId: e.id, sourceId: source.id }).ok, false); assert.deepEqual(s, before);
  const base = { sourceId: source.id, targetId: target.id, kind: 'secure', desiredGroups: 1, support: 50 }; assert.deepEqual(livingConflictHumanStrategy(s, 'cities', base), base);
});
test('restored balances, receipts, claims and cross-links reject tampering', () => {
  const s = fixture(), r = loss(s); livingConflictAction(s, 'life-conflict-salvage', { id: r.ruinId, amount: 20 }, api); tick(s, 5); roundTrip(s);
  for (const change of [r => r.ruins[0].remaining++, r => r.ruins[0].recovered++, r => r.work[0].delivered++, r => r.work[0].fee--, r => r.ruins.push(clone(r.ruins[0])), r => r.work[0].ruinId = 'missing', r => r.ruins[0].ownerId = 'cities']) { const raw = clone(s.livingConflict); change(raw); assert.throws(() => restoreLivingConflict(raw, s)); }
});
test('read-only view does not mutate the game and exposes meaningful costs and remaining material', () => {
  const s = fixture(); loss(s); const before = clone(s), view = livingConflictView(s, api); assert.deepEqual(s, before); assert.equal(view.ruins[0].remaining, 40); assert.equal(view.ruins[0].salvage.fee, 12.8); assert.equal(view.options.length, 8); assert.ok(view.options.filter(o => ['clearance', 'rescue'].includes(o.id)).every(o => !o.ok));
});

test('covered withdrawal reuses one native reservation and abandons only after actual arrivals', () => {
  const s = fixture(), g = group(s, 'marsh'), source = at(s, 'marsh');
  const custom = { ...api, abandonBranch(s, siteId) {
    const t = at(s, siteId), amount = t.biomass + Object.values(t.organCosts).flat().reduce((n, c) => n + c, 0) + t.infrastructureCost;
    const r = partitionLivingConflictLoss(s, { siteId, ownerId: 'player', sourceKind: 'branch', sourceId: `withdrawal:${siteId}:${s.elapsed}`, amount }); s.stats.lost += r.irreversible;
    t.owned = false; t.ruined = true; t.biomass = 0; t.organs = Object.fromEntries(Object.keys(t.organs).map(id => [id, 0])); t.organCosts = Object.fromEntries(Object.keys(t.organCosts).map(id => [id, []])); t.infrastructureCost = 0;
  } };
  const p = { sourceId: 'marsh', targetId: 'hollow', reserve: 40, confirm: true };
  assert.equal(livingConflictAction(s, 'life-conflict-withdrawal', p, custom).ok, true);
  const j = s.livingConflict.objectives[0]; assert.equal(j.operationIds.length, 0); assert.equal(s.forces.reservations.length, 1); assert.equal(source.owned, true);
  for (let i = 0; i < 150; i++) { s.elapsed++; const f = { operationAttentionAvailable: 30, strategicRates: Object.fromEntries(s.strategicOperations.jobs.map(j => [j.id, { rate: 1 }])), siteRates: Object.fromEntries(s.sites.map(t => [t.id, { maintenanceFactor: 1 }])) }; forces.forcesTick(s, f, 1, custom); strategicTick(s, f, 1, custom); livingConflictTick(s, f, 1, custom); }
  assert.equal(j.status, 'completed'); assert.equal(j.moved, 40); assert.equal(g.location.siteId, 'hollow'); assert.equal(source.owned, false); assert.equal(s.forces.reservations.length, 0); assert.ok(livingConflictHeld(s) > 0); roundTrip(s);
});
test('human service adaptation pays preparation and then the native independent asset separately', () => {
  const { s, source, target } = witnessFixture(); observeLivingConflict(s); const e = s.livingConflict.observations.find(e => e.actorId === 'cities' && e.siteId === target.id), treasury = s.campaign.factions.cities, original = treasury.biomass;
  const result = livingConflictPrepareHuman(s, { actorId: 'cities', kind: 'alternative', observationId: e.id, sourceId: source.id }); assert.equal(result.ok, true);
  const custom = { ...api, institutionResidentProject }; tick(s, 60, custom);
  const p = s.livingConflict.plans.find(p => p.id === result.planId); assert.equal(p.status, 'committed');
  const native = s.institutions.projects.find(j => j.id === p.resultId); assert.ok(native); assert.equal(native.kind, 'civic_utilities'); assert.equal(native.paid.institution, 120); assert.equal(native.joint, false); near(treasury.biomass, original - 18 - 120); roundTrip(s);
});
test('surviving civic authorities can fund repair of their own interrupted road', () => {
  const s = fixture(), t = enemy(s), a = group(s, 'hollow'), custom = specialApi();
  livingConflictAction(s, 'life-conflict-sever', { sourceId: 'hollow', targetId: t.id, connectionId: 'reservoir', groupIds: [a.id] }, custom); const op = s.forces.operations[0]; livingConflictResolveOperation(s, op, custom); op.status = 'won'; tick(s, 1, custom);
  at(s, 'marsh').industry = at(s, 'reservoir').industry = 4; const cut = s.livingConflict.cuts[0], treasury = s.campaign.factions.cities, original = treasury.biomass;
  assert.equal(livingConflictRepairHuman(s, 'cities', cut.id).ok, true); near(treasury.biomass, original - 35); tick(s, 75, custom); assert.equal(livingConflictConnectionReason(s, 'marsh', 'reservoir'), ''); roundTrip(s);
});
test('new destructive intents require native safeguards at preflight and exact resolution', () => {
  const s = fixture(), t = enemy(s), a = group(s, 'hollow'), custom = specialApi(), p = { sourceId: 'hollow', targetId: t.id, connectionId: 'reservoir', groupIds: [a.id] };
  const unguarded = { ...custom }; delete unguarded.livingConflictObjectiveReason; assert.equal(livingConflictQuote(s, 'sever', p, unguarded).ok, false);
  assert.equal(livingConflictAction(s, 'life-conflict-sever', p, custom).ok, true); const before = clone(s);
  const refused = { ...custom, livingConflictObjectiveReason: () => 'This exact protected departure was promised safe passage.' };
  assert.match(livingConflictOperationReason(s, s.forces.operations[0], refused), /promised/); assert.equal(livingConflictResolveOperation(s, s.forces.operations[0], refused).ok, false); assert.deepEqual(s, before);
});

function hostileFixture() {
  const f = witnessFixture(); f.s.campaign.factions.cities.relation = -70; f.s.campaign.factions.cities.treaty = false;
  // Source-authoritative evidence fixture: this module consumes the existing
  // human witness owner's receipt; it never creates a civilian loss receipt.
  f.s.humanAgendas.evidence.push({ id: 'human-harm-1', actorId: 'cities', siteId: f.target.id, kind: 'ecological', occurredAt: 0, observedAt: 0 });
  observeLivingConflict(f.s); return f;
}
function humanApi() {
  const custom = specialApi();
  custom.validateOperation = (s, p, api) => { const why = livingConflictOperationReason(s, p, api); if (why) return { ok: false, message: why }; return forces.validateOperation(s, { ...p, kind: 'secure' }, { ...api, conflictOperationReason: undefined }); };
  custom.livingConflictWithdrawOperation = (s, operationId, objectiveId, reason) => {
    const j = s.livingConflict.objectives.find(j => j.id === objectiveId && j.operationIds.includes(operationId)), o = s.forces.operations.find(o => o.id === operationId);
    if (!j || !o || j.actorId !== o.actorId || o.actorId === 'player') return { ok: false, message: 'No exact human objective authority.' };
    const groups = o.groupIds.map(id => s.forces.groups.find(g => g.id === id)).filter(Boolean); for (const g of groups) { g.operationId = null; g.biomass += o.support / groups.length; }
    o.support = 0; o.status = 'withdrawn'; o.reason = reason; return { ok: true };
  };
  return custom;
}
function prepareStrike(f, kind = 'strike') {
  const e = f.s.livingConflict.observations.filter(e => e.actorId === 'cities' && e.siteId === f.target.id).at(-1);
  return livingConflictPrepareHuman(f.s, { actorId: 'cities', kind, observationId: e.id, sourceId: f.source.id });
}
test('a paid human strike stays preparing when only a native standing guard is present', () => {
  const f = hostileFixture(), { s, source } = f, g = forces.recruitForActor(s, 'cities', source, 'warden', api); assert.ok(g);
  const standing = forces.launchOperation(s, { actorId: 'cities', kind: 'defend', sourceId: source.id, siteId: source.id, groupIds: [g.id], support: 50 }, api); assert.equal(standing.ok, true);
  const result = prepareStrike(f); assert.equal(result.ok, true); const count = s.forces.groups.length, treasury = s.campaign.factions.cities.biomass; tick(s, 90, humanApi());
  const plan = s.livingConflict.plans.find(p => p.id === result.planId); assert.equal(plan.status, 'ready'); assert.match(plan.reason, /standing guards/); assert.equal(s.forces.operations.find(o => o.id === standing.operationId).status, 'holding'); assert.equal(g.operationId, standing.operationId); assert.equal(s.forces.groups.length, count); assert.equal(s.campaign.factions.cities.biomass, treasury); roundTrip(s);
});
test('an observed human organ strike commits only paid available native bodies and separate real supply', () => {
  const f = hostileFixture(), { s, source, target } = f, custom = humanApi(), g = forces.recruitForActor(s, 'cities', source, 'warden', api), before = s.campaign.factions.cities.biomass;
  const result = prepareStrike(f); assert.equal(result.ok, true); tick(s, 90, custom);
  const plan = s.livingConflict.plans.find(p => p.id === result.planId), j = s.livingConflict.objectives.find(j => j.id === plan.resultId), o = s.forces.operations.find(o => j?.operationIds.includes(o.id));
  assert.equal(plan.status, 'committed'); assert.equal(j.actorId, 'cities'); assert.equal(j.kind, 'organ'); assert.notEqual(j.organId, 'cortex'); assert.equal(o.groupIds[0], g.id); assert.equal(g.operationId, o.id); assert.equal(s.forces.groups.length, 1); near(s.campaign.factions.cities.biomass, before - 35 - 50); assert.equal(o.initialSupport, 50);
  const after = clone(s); assert.equal(livingConflictLaunchHuman(s, plan.id, custom).ok, false); assert.deepEqual(s, after); assert.equal(livingConflictAction(s, 'life-conflict-cancel', { id: j.id }, custom).ok, false); roundTrip(s);
  assert.equal(livingConflictView(s, custom).objectives.length, 0); g.location = { kind: 'site', siteId: target.id };
  const seen = livingConflictView(s, custom).objectives[0]; assert.ok(seen); assert.equal(seen.supportRemaining, null); assert.equal(seen.sourceId, null); assert.deepEqual(seen.organCosts, []); assert.equal(livingConflictView(s, custom).plans.length, 0); assert.equal(livingConflictView(s, custom).observations.length, 0);
});
test('private human knowledge and budgets require explicit public disclosure, not discovered sites', () => {
  const f = hostileFixture(), { s } = f; const result = prepareStrike(f); tick(s, 90, humanApi());
  for (const t of s.sites) t.discovered = true;
  const hidden = livingConflictView(s, humanApi()); assert.equal(hidden.plans.length, 0); assert.equal(hidden.observations.length, 0);
  const shared = livingConflictView(s, { ...humanApi(), livingConflictHumanDisclosure: (_s, q) => q.family === 'plan' && q.id === result.planId });
  assert.equal(shared.plans.length, 1); assert.equal(shared.plans[0].status, 'ready'); assert.equal(Object.hasOwn(shared.plans[0], 'cost'), false); assert.equal(Object.hasOwn(shared.plans[0], 'observationId'), false); assert.equal(shared.observations.length, 0);
});
test('human objectives cannot target unobserved internal anatomy or invent a remote connection', () => {
  const f = hostileFixture(), { s, target } = f;
  for (const id of ['collector', 'shell']) { target.organs[id] = 0; target.organCosts[id] = []; }
  observeLivingConflict(s); const e = s.livingConflict.observations.filter(e => e.actorId === 'cities' && e.siteId === target.id).at(-1); assert.ok(e.capabilities.includes('cortex')); assert.equal(e.targets.some(t => t.organId === 'cortex'), false); assert.equal(prepareStrike(f).ok, false);
  target.organs.conduit = 1; target.organCosts.conduit = [60]; observeLivingConflict(s); assert.equal(prepareStrike(f, 'interdict').ok, false, 'no civic witness sees both endpoints');
  const otherWitness = at(s, 'quarry'); otherWitness.owned = false; otherWitness.owner = 'cities'; otherWitness.population = 100; otherWitness.industry = 4; observeLivingConflict(s); assert.equal(prepareStrike(f, 'interdict').ok, true);
  const g = forces.recruitForActor(s, 'cities', f.source, 'warden', api); assert.ok(g); tick(s, 90, humanApi()); const j = s.livingConflict.objectives[0]; assert.equal(j.kind, 'sever'); assert.equal(j.connectionId, 'hollow'); roundTrip(s);
});
test('human target invalidation withdraws only the bound operation through its native owner', () => {
  const f = hostileFixture(), { s, source, target } = f, custom = humanApi(), g = forces.recruitForActor(s, 'cities', source, 'warden', api); prepareStrike(f); tick(s, 90, custom);
  const j = s.livingConflict.objectives[0], o = s.forces.operations[0], count = s.forces.groups.length; target.organs.veil = 1;
  const before = clone(s); assert.equal(livingConflictResolveOperation(s, o, custom).ok, false); assert.deepEqual(s, before); tick(s, 1, custom);
  assert.equal(j.status, 'interrupted'); assert.equal(o.status, 'withdrawn'); assert.equal(g.operationId, null); assert.equal(g.biomass, 50); assert.equal(s.forces.groups.length, count); roundTrip(s);
});
test('foreign ruin material is not counted in player holdings or exposed from map discovery', () => {
  const s = fixture(); loss(s, { ownerId: 'cities' }); assert.equal(livingConflictHeld(s), 0); assert.equal(livingConflictHeld(s, 'cities'), 40); assert.equal(livingConflictHeld(s, null), 40); assert.equal(livingConflictView(s, api).ruins.length, 0);
});

test('narrative conflict actions remain with their existing owner', () => {
  const s = fixture(), before = clone(s); assert.equal(livingConflictAction(s, 'life-conflict-parley', { id: 'existing-story-conflict' }, api), null); assert.deepEqual(s, before);
});
test('discovery alone neither reveals attackable anatomy nor authorizes organ quote probing', () => {
  const s = fixture(), t = enemy(s), a = group(s, 'hollow'), custom = { ...specialApi(), livingConflictTargetVisible: () => false }, before = clone(s);
  assert.equal(livingConflictView(s, custom).picker.organs.some(o => o.siteId === t.id), false);
  const q = livingConflictQuote(s, 'organ', { sourceId: 'hollow', targetId: t.id, organId: 'collector', groupIds: [a.id] }, custom); assert.equal(q.ok, false); assert.match(q.message, /current witness/); assert.deepEqual(s, before);
});

// Native release is a boundary fixture here. The shared-force owner separately
// exercises conclude(), threat/escort guards and no combat-credit attribution.
function guardedHumanApi(block = '') {
  const custom = humanApi();
  custom.livingConflictStandingGuardReason = (s, p) => block || (s.forces.operations.some(o => o.id === p.operationId && o.actorId === p.actorId && o.kind === 'defend' && o.status === 'holding' && o.sourceId === p.sourceId && o.targetId === p.sourceId && JSON.stringify(o.groupIds) === JSON.stringify(p.groupIds)) ? '' : 'Exact native guard binding changed.');
  custom.livingConflictReleaseStandingGuard = (s, p) => {
    const why = custom.livingConflictStandingGuardReason(s, p); if (why) return { ok: false, message: why };
    const o = s.forces.operations.find(o => o.id === p.operationId), groups = o.groupIds.map(id => s.forces.groups.find(g => g.id === id));
    for (const g of groups) { g.operationId = null; g.biomass += o.support / groups.length; } o.support = 0; o.status = 'withdrawn'; return { ok: true };
  }; return custom;
}
function readyGuardedStrike() {
  const f = hostileFixture(), { s, source } = f, g = forces.recruitForActor(s, 'cities', source, 'warden', api);
  const guard = forces.launchOperation(s, { actorId: 'cities', kind: 'defend', sourceId: source.id, siteId: source.id, groupIds: [g.id], support: 50 }, api); assert.equal(guard.ok, true);
  const prepared = prepareStrike(f); tick(s, 90, humanApi());
  return { ...f, g, guard: s.forces.operations.find(o => o.id === guard.operationId), plan: s.livingConflict.plans.find(p => p.id === prepared.planId) };
}
test('native-authorized guard reassignment quotes are pure and preserve exact bodies and unused supply', () => {
  const { s, g, guard, plan } = readyGuardedStrike(), custom = guardedHumanApi(), before = clone(s), treasury = s.campaign.factions.cities.biomass, carried = g.biomass, supply = guard.support, capital = clone(g.capital);
  const q = livingConflictHumanLaunchQuote(s, plan.id, custom); assert.equal(q.ok, true); assert.equal(q.redeployment.operationId, guard.id); assert.deepEqual(q.redeployment.groupIds, [g.id]); assert.deepEqual(s, before);
  const result = livingConflictLaunchHuman(s, plan.id, custom); assert.equal(result.ok, true); assert.equal(guard.status, 'withdrawn'); assert.equal(guard.support, 0); assert.equal(s.forces.groups.length, 1); assert.deepEqual(g.capital, capital); near(g.biomass, carried + supply); near(s.campaign.factions.cities.biomass, treasury - 50); assert.notEqual(g.operationId, guard.id); assert.equal(plan.status, 'committed'); roundTrip(s);
});
test('failed future attack or a protected source leaves its standing guard untouched', () => {
  const { s, guard, plan } = readyGuardedStrike(); const locked = guardedHumanApi('An actual departure still needs this source guard.'), before = clone(s);
  assert.equal(livingConflictHumanLaunchQuote(s, plan.id, locked).ok, false); assert.equal(livingConflictLaunchHuman(s, plan.id, locked).ok, false); assert.deepEqual(s, before);
  s.campaign.factions.cities.biomass = 0; const broke = clone(s), q = livingConflictHumanLaunchQuote(s, plan.id, guardedHumanApi()); assert.equal(q.ok, false); assert.deepEqual(s, broke); assert.equal(guard.status, 'holding');
});

function clearanceApi() {
  const custom = humanApi();
  custom.livingConflictRemoveOrgan = (s, p) => {
    const t = at(s, p.targetId), capital = t.organCosts[p.organId].at(-1);
    const result = partitionLivingConflictLoss(s, { siteId: t.id, ownerId: 'player', sourceKind: 'organ', sourceId: `organ-${p.id}`, organId: p.organId, organCapital: capital, amount: capital, recoverableFraction: p.clearanceObjectiveId ? .1 : .35 });
    t.organCosts[p.organId].pop(); t.organs[p.organId]--; s.stats.lost += result.irreversible;
    return { ok: true, removedCapital: capital, ruinId: result.ruinId };
  };
  return custom;
}
test('clearance separately pays preparation and higher supply, removes exact peripheral bundle without capture', () => {
  const f = hostileFixture(), { s, source, target } = f, custom = clearanceApi();
  for(let i=0;i<2;i++)forces.recruitForActor(s, 'cities', source, 'warden', api);
  const bank = s.campaign.factions.cities, before = bank.biomass, control = [target.owner, target.owned, target.population], core = clone(target.organCosts.cortex);
  const prepared = prepareStrike(f, 'clearance'); assert.equal(prepared.ok, true);
  tick(s, 104, custom); assert.equal(s.livingConflict.objectives.length, 0);
  tick(s, 1, custom); const j = s.livingConflict.objectives[0], op = s.forces.operations[0];
  assert.equal(j.kind, 'clearance'); assert.equal(op.initialSupport, 80); near(bank.biomass, before - 55 - 80); roundTrip(s);
  const chosen=j.clearanceTargets[0], lossPacket={id:`${j.id}-${chosen.organId}`,clearanceObjectiveId:j.id,targetId:j.targetId,...chosen};
  assert.equal(livingConflictClearanceLossAuthorized(s,lossPacket),true); assert.equal(livingConflictClearanceLossAuthorized(s,{...lossPacket,id:'forged'}),false);
  const resolved = livingConflictResolveOperation(s, op, custom); assert.equal(resolved.ok, true, resolved.message);
  assert.equal(target.organs.collector, 0); assert.equal(target.organs.shell, 0); assert.deepEqual(target.organCosts.cortex, core); assert.deepEqual([target.owner, target.owned, target.population], control);
  assert.equal(j.clearanceRuins.length, 2); near(livingConflictHeld(s), 9); assert.equal(s.livingConflict.cuts.length, 0);
  const after = clone(s); assert.equal(livingConflictResolveOperation(s, op, custom).ok, false); assert.deepEqual(s, after);
  op.status = 'won'; tick(s, 1, custom); assert.equal(j.status, 'completed'); roundTrip(s);
  const restoration = { ...custom, livingConflictRestoreReason: () => '', livingConflictRestoreOrgan(state,p) { const t=at(state,p.siteId); t.biomass-=p.makeup; t.organs[p.organId]++; t.organCosts[p.organId].push(p.organCapital); return {ok:true,restoredCapital:p.organCapital}; } };
  const quote = livingConflictQuote(s, 'restore', { id: j.clearanceRuins[0] }, restoration);
  assert.equal(quote.ok, true); assert.ok(quote.makeup > quote.amount, 'burned growth needs newly paid replacement tissue');
  const stock=target.biomass; assert.equal(livingConflictAction(s,'life-conflict-restore',{id:j.clearanceRuins[0]},restoration).ok,true);
  tick(s,89,restoration); assert.equal(target.organs.collector,0); tick(s,1,restoration); assert.equal(target.organs.collector,1); assert.equal(target.organs.shell,0);
  near(target.biomass,stock-quote.fee-quote.makeup); near(livingConflictHeld(s),6); roundTrip(s);
});
test('clearance requires two witnessed organs and preflights the complete bundle before any damage', () => {
  const f = hostileFixture(), { s, source, target } = f, custom = clearanceApi(); for(let i=0;i<2;i++)forces.recruitForActor(s, 'cities', source, 'warden', api);
  target.organs.shell = 0; target.organCosts.shell = []; observeLivingConflict(s); const before = clone(s);
  assert.equal(prepareStrike(f, 'clearance').ok, false); assert.deepEqual(s, before);
  target.organs.shell = 1; target.organCosts.shell = [60]; observeLivingConflict(s); assert.equal(prepareStrike(f, 'clearance').ok, true); tick(s, 105, custom);
  const j = s.livingConflict.objectives[0], op = s.forces.operations[0], saved = clone(s);
  const refusal = { ...custom, livingConflictRemoveOrgan(state, p) { return p.organId === 'shell' ? { ok: false, message: 'Native dependent population refuses loss.' } : custom.livingConflictRemoveOrgan(state, p); } };
  assert.equal(livingConflictResolveOperation(s, op, refusal).ok, false); assert.deepEqual(s, saved);
  const raw = clone(s.livingConflict); raw.objectives[0].clearanceTargets[1].organId = 'cortex'; assert.throws(() => restoreLivingConflict(raw, s));
  target.organCosts.shell.push(60); target.organs.shell++; assert.equal(livingConflictResolveOperation(s, op, custom).ok, false); assert.equal(target.organs.collector, 1);
});
test('real supplied native combat completes clearance only after travel and fighting', () => {
  const f = hostileFixture(), { s, source, target } = f, custom = clearanceApi();
  source.population=400; // Authored staffing for four separately paid formations.
  target.organs.shell = 0; target.organCosts.shell = []; target.organs.feeder = 1; target.organCosts.feeder = [25]; observeLivingConflict(s);
  custom.validateOperation = forces.validateOperation; custom.launchOperation = forces.launchOperation;
  custom.livingConflictOperationReason = livingConflictOperationReason; custom.livingConflictResolveOperation = livingConflictResolveOperation;
  for (let i = 0; i < 4; i++) assert.ok(forces.recruitForActor(s, 'cities', source, 'warden', api));
  assert.equal(prepareStrike(f, 'clearance').ok, true); tick(s, 105, custom);
  const j = s.livingConflict.objectives[0]; assert.ok(j); const op = s.forces.operations.find(o => o.id === j.operationIds[0]); assert.equal(op.status, 'moving'); assert.equal(target.organs.collector, 1);
  let elapsed = 0;
  for (; elapsed < 400 && j.status === 'active'; elapsed += .25) {
    s.elapsed += .25; const forecast = { operationAttentionAvailable: 30, siteRates: Object.fromEntries(s.sites.map(t => [t.id, { maintenanceFactor: 1 }])) };
    forces.forcesTick(s, forecast, .25, custom); livingConflictTick(s, forecast, .25, custom);
  }
  assert.equal(j.status, 'completed', JSON.stringify({reason:j.reason,op,elapsed})); assert.equal(op.status, 'won'); assert.ok(elapsed > 80); assert.ok(op.support < op.initialSupport); assert.equal(target.organs.collector, 0); assert.equal(target.organs.shell, 0); roundTrip(s);
});
test('rescue binds the actual cohort and waits for won combat before authoritative recovery', () => {
  const f = hostileFixture(), { s, source, target } = f, custom = humanApi(); let available = true, recovered = 0;
  custom.swarmRaidCaptiveTargets = () => available ? [{ raidId: 'sr1', targetId: target.id, count: 10 }] : [];
  custom.swarmRaidRescueQuote = () => available ? {ok:true} : {ok:false,message:'Cohort moved.'};
  custom.swarmRaidRescue = (state,p) => { const op = state.forces.operations.find(o => o.id === p.operationId); assert.equal(op.status,'won'); assert.equal(p.raidId,'sr1'); assert.equal(p.receivingSiteId,source.id); available=false; recovered++; return {ok:true,count:10,raidId:'sr1'}; };
  observeLivingConflict(s,custom); const e=s.livingConflict.observations.filter(e=>e.siteId===target.id&&e.actorId==='cities').at(-1);
  forces.recruitForActor(s, 'cities', source, 'warden', api);
  assert.equal(livingConflictPrepareHuman(s,{actorId:'cities',kind:'rescue',observationId:e.id,sourceId:source.id},custom).ok,true);
  tick(s,60,custom); const j=s.livingConflict.objectives[0],op=s.forces.operations[0]; assert.equal(j.kind,'rescue'); roundTrip(s);
  assert.equal(livingConflictResolveOperation(s,op,custom).ok,true); assert.equal(recovered,0); assert.equal(target.organs.collector,1);
  op.status='won'; tick(s,1,custom); assert.equal(recovered,1); assert.equal(j.moved,10); assert.equal(j.status,'completed'); tick(s,1,custom); assert.equal(recovered,1); roundTrip(s);
});

test('expired paid precommitment closes without refund or replacing its exact report',()=>{
 const f=hostileFixture(),{s}=f,result=prepareStrike(f),p=s.livingConflict.plans.find(p=>p.id===result.planId),e=p.observationId,treasury=s.campaign.factions.cities.biomass;
 f.target.organs.feeder=1;f.target.organCosts.feeder=[25];observeLivingConflict(s);tick(s,301,humanApi());assert.equal(p.status,'interrupted');assert.match(p.reason,/report expired/);assert.equal(p.observationId,e);assert.equal(p.resultId,null);const paidPreparation=s.livingConflict.plans.filter(q=>q.actorId==='cities').reduce((n,q)=>n+q.cost,0),paidDepartures=s.humanAgendas.plans.filter(q=>q.actorId==='cities').reduce((n,q)=>n+q.cost,0);assert.ok(paidDepartures>0,'fresh harmful evidence now outranks unrelated routine work and funds a real evacuation');assert.equal(s.campaign.factions.cities.biomass,1000-paidPreparation-paidDepartures);roundTrip(s);
});
test('a witnessed captive departure closes spent preparation instead of retargeting it',()=>{
 const f=hostileFixture(),{s,target,source}=f,custom=humanApi();let current=target.id;
 custom.swarmRaidCaptiveTargets=()=>[{raidId:'sr1',targetId:current,count:60}];custom.swarmRaidRescueQuote=()=>({ok:true});observeLivingConflict(s,custom);
 const e=s.livingConflict.observations.filter(e=>e.actorId==='cities'&&e.siteId===target.id).at(-1);
 const q=livingConflictPrepareHuman(s,{actorId:'cities',kind:'rescue',observationId:e.id,sourceId:source.id},custom),p=s.livingConflict.plans.find(p=>p.id===q.planId),treasury=s.campaign.factions.cities.biomass;
 current='hollow';tick(s,1,custom);assert.equal(p.status,'interrupted');assert.equal(p.siteId,target.id);assert.equal(p.observationId,e.id);assert.equal(s.campaign.factions.cities.biomass,treasury);assert.match(p.reason,/captives left/);roundTrip(s);
});
test('local response recruits one treasury-paid body on decision cadence and respects native rescue capacity',()=>{
 const f=hostileFixture(),{s,target,source}=f,custom=humanApi();custom.swarmRaidCaptiveTargets=()=>[{raidId:'sr1',targetId:target.id,count:60}];custom.swarmRaidRescueQuote=()=>({ok:true});custom.swarmRaidRescueCapacity=(s,id,ids)=>ids.reduce((n,id)=>n+s.forces.groups.find(g=>g.id===id).capital.length*40,0);
 custom.swarmRaidRescue=()=>({ok:true,count:60});
 let calls=0;custom.recruit=(...args)=>{calls++;return forces.recruitForActor(...args)};observeLivingConflict(s,custom);const e=s.livingConflict.observations.filter(e=>e.actorId==='cities'&&e.siteId===target.id).at(-1);
 livingConflictPrepareHuman(s,{actorId:'cities',kind:'rescue',observationId:e.id,sourceId:source.id},custom);const treasury=s.campaign.factions.cities.biomass;
 tick(s,60,custom);assert.equal(calls,1);assert.equal(s.livingConflict.objectives.length,0);assert.ok(s.campaign.factions.cities.biomass<treasury);
 tick(s,29,custom);assert.equal(calls,1);tick(s,1,custom);assert.equal(calls,2);tick(s,1,custom);assert.equal(s.livingConflict.objectives.length,1,JSON.stringify({plans:s.livingConflict.plans,groups:s.forces.groups}));assert.equal(calls,2);roundTrip(s);
});
test('current witnessed captives outrank routine anatomy adaptation at another fresh site',()=>{
 const f=hostileFixture(),{s,target}=f,custom=humanApi();custom.swarmRaidCaptiveTargets=()=>[{raidId:'sr1',targetId:target.id,count:60}];custom.swarmRaidRescueQuote=()=>({ok:true});custom.swarmRaidRescue=()=>({ok:true,count:60});
 observeLivingConflict(s,custom);tick(s,30,custom);const p=s.livingConflict.plans.find(p=>p.actorId==='cities');assert.ok(p);assert.equal(p.kind,'rescue');assert.equal(p.siteId,target.id);assert.equal(p.evidenceId,'human-harm-1');assert.equal(p.cost,30);roundTrip(s);
});


test('paid harmful preparation announces intent locally without exposing private report or funds',()=>{
 const f=hostileFixture(),{s,target}=f,messages=[],before=s.campaign.factions.cities.biomass;
 const e=s.livingConflict.observations.filter(e=>e.actorId==='cities'&&e.siteId===target.id).at(-1);
 const result=livingConflictPrepareHuman(s,{actorId:'cities',kind:'strike',observationId:e.id,sourceId:f.source.id},{note:(_s,text)=>messages.push(text)});
 assert.ok(result.ok);assert.equal(s.campaign.factions.cities.biomass,before-35);assert.equal(messages.length,1);assert.match(messages[0],/broadcasts a warning/);
 const v=livingConflictView(s);assert.equal(v.plans.length,0);assert.equal(v.observations.length,0);assert.equal(v.warnings.length,1);
 for(const key of ['cost','sourceId','organCosts','observationId','groupIds'])assert.equal(Object.hasOwn(v.warnings[0],key),false);
 target.owned=false;s.forces.groups=[];assert.equal(livingConflictView(s).warnings.length,0);
});

test('a newly committed visible finale changes the actual paid response, without new troops or retargeting spent plans',()=>{
 const f=hostileFixture(),{s,target}=f;target.organs.feeder=1;target.organCosts.feeder=[40];target.population=100;observeLivingConflict(s);s.livingConflict.nextDecisionAt=s.elapsed+1;
 const baseline=clone(s),budget=s.campaign.factions.cities.biomass,groups=clone(s.forces.groups);
 tick(baseline,1,humanApi());const ordinary=baseline.livingConflict.plans.find(p=>p.actorId==='cities');assert.equal(ordinary.kind,'evacuation');
 s.predatoryFinale={current:{siteId:target.id,status:'committed'}};tick(s,1,humanApi());const response=s.livingConflict.plans.find(p=>p.actorId==='cities');assert.equal(response.kind,'strike');assert.equal(response.status,'preparing');assert.equal(s.campaign.factions.cities.biomass,budget-35);assert.deepEqual(s.forces.groups,groups);assert.equal(livingConflictView(s).warnings.length,1);
 s.predatoryFinale.current.siteId='forest';tick(s,1,humanApi());assert.equal(s.livingConflict.plans.filter(p=>p.actorId==='cities').length,1);assert.equal(response.siteId,target.id,'paid preparation cannot silently switch location');
});

test('witnessed coastal artery changes evacuation priority into a real funded sever operation',()=>{
 const f=hostileFixture(),{s,target,source}=f;target.organs.feeder=1;target.organCosts.feeder=[40];target.organs.conduit=1;target.organCosts.conduit=[60];target.population=100;
 const g=forces.recruitForActor(s,'cities',source,'warden',api);assert.ok(g);s.livingConflict.nextDecisionAt=s.elapsed+1;
 observeLivingConflict(s);const noRoute=clone(s);tick(noRoute,1,humanApi());assert.equal(noRoute.livingConflict.plans.find(p=>p.actorId==='cities').kind,'evacuation');
 const witness=at(s,'quarry');Object.assign(witness,{owned:false,owner:'cities',population:100,industry:4});observeLivingConflict(s);const budget=s.campaign.factions.cities.biomass;
 tick(s,91,humanApi());const plan=s.livingConflict.plans.find(p=>p.actorId==='cities'),objective=s.livingConflict.objectives.find(o=>o.id===plan.resultId),operation=s.forces.operations.find(o=>objective?.operationIds.includes(o.id));
 assert.equal(plan.kind,'interdict');assert.equal(plan.status,'committed');assert.equal(objective.kind,'sever');assert.equal(objective.connectionId,'hollow');assert.equal(operation.groupIds[0],g.id);assert.equal(operation.sourceId,source.id);assert.equal(s.forces.groups.length,1);assert.equal(s.campaign.factions.cities.biomass,budget-40-50);roundTrip(s);
});

test('newly witnessed reinforcement cancels the old offensive estimate instead of buying a doomed assault',()=>{
 const f=hostileFixture(),{s,target}=f,result=prepareStrike(f),p=s.livingConflict.plans.find(p=>p.id===result.planId),paid=s.campaign.factions.cities.spent;
 paidGroup(s,'warden',target.id,{fundingSiteId:'hollow',count:2});observeLivingConflict(s);tick(s,1,humanApi());
 assert.equal(p.status,'interrupted');assert.match(p.reason,/Newly witnessed defenders/);assert.ok(s.campaign.factions.cities.spent>=paid);assert.equal(s.livingConflict.objectives.some(j=>j.adaptationId===p.id),false);roundTrip(s);
});

test('an impossible evacuation cannot buy a permanent plan slot ahead of a meaningful local defense',()=>{
 const f=hostileFixture(),{s,source,target}=f;target.organs.feeder=1;target.organCosts.feeder=[25];observeLivingConflict(s);for(const id of source.neighbors)if(id!==target.id){at(s,id).population=0;at(s,id).industry=0;}
 const bank=s.campaign.factions.cities,before=bank.biomass,result=prepareStrike(f,'evacuation');assert.equal(result.ok,false);assert.match(result.message,/safe|destination|route|neighbor/);assert.equal(bank.biomass,before);assert.equal(s.livingConflict.plans.length,0);
 assert.equal(prepareStrike(f,'protection').ok,true,'the actor remains free to choose the next valid observed response');roundTrip(s);
});
