import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, act, getView, restoreGame, step } from '../src/engine.js';
import * as forces from '../src/forces.js';
import { paidGroup } from './helpers/force-fixtures.js';
import { regionalMobilityTick, regionalMobilityAttention } from '../src/regional-mobility.js';
import { createStrategicOperations, strategicAction, strategicTick, strategicView, strategicAttention, strategicWork,
  strategicTransitDemand, strategicReservations, strategicLostSite, restoreStrategicOperations } from '../src/strategic-operations.js';
import { strategicOperationsPanel } from '../src/strategic-operations-ui.js';
const at = (s, id = 'marsh') => s.sites.find(x => x.id === id);
const clone = s => structuredClone(s);
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} != ${b}`);
const api = {
  attention: () => 30,
  usedAttention: s => forces.forcesAttention(s) + regionalMobilityAttention(s) + strategicAttention(s),
  abandonBranch(s, id) {
    const source = at(s, id); s.stats.lost += source.biomass + Object.values(source.organCosts).flat().reduce((n, x) => n + x, 0) + source.infrastructureCost;
    source.owned = false; source.biomass = 0; source.organs = Object.fromEntries(Object.keys(source.organs).map(k => [k, 0]));
    source.organCosts = Object.fromEntries(Object.keys(source.organCosts).map(k => [k, []])); source.infrastructureCost = 0; source.structures = [];
  },
};
function fixture() {
  const s = createGame(); s.strategicOperations = createStrategicOperations(); s.campaign.act = 2;
  s.discoveries.push('rooting', 'mobility'); s.flags = { encounter: true, echo: true, pactOffered: true };
  for (const id of ['hollow', 'marsh', 'quarry']) { const site = at(s, id); site.owned = site.discovered = true; site.biomass = 3000; site.organs.collector = 2; site.organCosts.collector = [30, 38]; site.organs.cortex = 2; site.organCosts.cortex = [45, 57]; }
  at(s).organs.heart = 1; at(s).organCosts.heart = [100];
  return s;
}
function group(s, id) { return paidGroup(s, 'warden', id, { fundingSiteId: id, biomass: 5 }); }
function startWithdrawal(s, extra = {}) { return strategicAction(s, 'strategic-withdrawal', { sourceId: 'marsh', targetId: 'hollow', manifest: ['collector', 'collector'], reserve: 80, confirm: true, ...extra }, api); }
function tick(s, seconds, rate = 1) {
  for (let n = 0; n < seconds * 4; n++) {
    s.elapsed += .25;
    const f = { operationAttentionAvailable: 30, siteRates: Object.fromEntries(s.sites.filter(x => x.owned).map(x => [x.id, { maintenanceFactor: 1 }])),
      regionalMobilityRates: Object.fromEntries(s.regionalMobility.jobs.map(j => [j.id, { rate }])), strategicRates: Object.fromEntries(strategicWork(s).map(j => [j.id, { rate }])) };
    forces.forcesTick(s, f, .25, api); regionalMobilityTick(s, f, .25, api); strategicTick(s, f, .25, api);
  }
}

test('connection defense commits real local groups and support at both endpoints atomically', () => {
  const s = fixture(), nearGroup = group(s, 'hollow'), farGroup = group(s, 'marsh');
  const before = clone(s);
  const payload = { sourceId: 'hollow', targetId: 'marsh', groupIds: [nearGroup.id], targetGroupIds: [] };
  assert.equal(strategicAction(s, 'strategic-connection', payload, api).ok, false); assert.deepEqual(s, before);
  payload.targetGroupIds = [farGroup.id];
  assert.equal(strategicAction(s, 'strategic-connection', payload, { ...api, attention: () => 3 }).ok, false); assert.deepEqual(s, before);
  assert.equal(strategicAction(s, 'strategic-connection', payload, api).ok, true);
  const job = s.strategicOperations.jobs[0]; assert.equal(job.operationIds.length, 2); assert.equal(strategicAttention(s), 0); assert.equal(forces.forcesAttention(s), 4);
  assert.equal(at(s, 'hollow').biomass, at(before, 'hollow').biomass - 40); assert.equal(at(s).biomass, at(before).biomass - 40);
  assert.equal(nearGroup.location.siteId, 'hollow'); assert.equal(farGroup.location.siteId, 'marsh');
  assert.deepEqual(restoreStrategicOperations(clone(s.strategicOperations), s), s.strategicOperations);
  tick(s, 181); assert.equal(s.strategicOperations.jobs.length, 0); assert.equal(s.strategicOperations.records[0].status, 'completed');
});

test('failure of one connection endpoint withdraws the other without refunding support remotely', () => {
  const s = fixture(), a = group(s, 'hollow'), b = group(s, 'marsh');
  strategicAction(s, 'strategic-connection', { sourceId: 'hollow', targetId: 'marsh', groupIds: [a.id], targetGroupIds: [b.id] }, api);
  const j = s.strategicOperations.jobs[0]; forces.forcesAction(s, 'operation-withdraw', { id: j.operationIds[1] }, api);
  strategicTick(s, {}, .25, api);
  assert.equal(s.strategicOperations.records[0].status, 'failed'); assert.ok(s.forces.operations.every(o => o.status === 'withdrawn'));
  assert.ok(a.biomass > 5 && b.biomass > 5); assert.equal(a.location.siteId, 'hollow'); assert.equal(b.location.siteId, 'marsh');
});

test('settlement protection is bound to actual residents and active program, not an empty-site rename', () => {
  const s = fixture(), g = group(s, 'marsh'); const payload = { sourceId: 'marsh', groupIds: [g.id] };
  assert.equal(strategicAction(s, 'strategic-settlement', payload, api).ok, false);
  at(s).population = 100; assert.equal(strategicAction(s, 'strategic-settlement', payload, api).ok, true);
  at(s).population = 0; strategicTick(s, {}, .25, api); assert.equal(s.strategicOperations.records[0].status, 'failed');
  at(s).population = 100; s.settlements.programs.push({ id: 'test-program', siteId: 'marsh', status: 'active' });
  assert.equal(strategicAction(s, 'strategic-settlement', { ...payload, programId: 'test-program' }, api).ok, true);
  s.settlements.programs[0].status = 'breached'; strategicTick(s, {}, .25, api); assert.equal(s.strategicOperations.records.at(-1).status, 'failed');
});

test('organized withdrawal escrows paid manifest and reserve, moves real groups, then abandons only fixed leftovers', () => {
  const s = fixture(), g = group(s, 'marsh'), source = at(s), target = at(s, 'hollow'), beforeTarget = target.biomass;
  const result = startWithdrawal(s); assert.equal(result.ok, true, result.message); const j = s.strategicOperations.jobs[0];
  assert.equal(j.manifest.length, 2); assert.equal(g.location.kind, 'travel'); assert.equal(g.location.to, 'hollow'); assert.ok(j.reservationId);
  assert.equal(strategicReservations(s, 'hollow').length, 2); assert.equal(target.biomass, beforeTarget); assert.equal(source.owned, true);
  assert.equal(forces.forcesAction(s, 'group-move', { groupId: g.id, siteId: 'quarry' }, api).ok, false);
  assert.deepEqual(restoreStrategicOperations(clone(s.strategicOperations), s), s.strategicOperations);
  tick(s, 31); assert.ok(strategicTransitDemand(s).length); assert.ok(j.delivered > 0 && j.delivered < 80); assert.equal(source.owned, true);
  tick(s, 300);
  assert.equal(s.strategicOperations.jobs.length, 0); assert.equal(s.strategicOperations.records.at(-1).status, 'completed');
  assert.equal(source.owned, false); assert.equal(target.organs.collector, 4); assert.deepEqual(target.organCosts.collector, [30, 38, 38, 30]);
  assert.equal(g.location.siteId, 'hollow'); assert.equal(s.forces.reservations.length, 0); near(target.biomass - beforeTarget, 80);
  assert.ok(s.stats.lost >= 202, 'the source heart and cognition are sacrificed, not silently moved');
});

test('withdrawal refusal changes no material for core, absent destination heart, civic ownership, agreements, or conflicting work', () => {
  for (const change of [s => at(s).core = true, s => { at(s, 'hollow').core = false; }, s => at(s).population = 1,
    s => at(s).owner = 'directorate', s => s.projects.push({ id: 'x', siteId: 'marsh', kind: 'build', target: 'feeder' }),
    s => s.governance.agreements.push({ status: 'active', siteIds: ['marsh'] })]) {
    const s = fixture(); change(s); const before = clone(s); assert.equal(startWithdrawal(s).ok, false); assert.deepEqual(s, before);
  }
  const s = fixture(), before = clone(s); assert.equal(startWithdrawal(s, { confirm: false }).ok, false); assert.deepEqual(s, before);
});

test('aborting withdrawal refunds only unshipped escrow locally and does not teleport departed groups or organs', () => {
  const s = fixture(), g = group(s, 'marsh'); startWithdrawal(s); const j = s.strategicOperations.jobs[0]; tick(s, 35);
  const source = at(s), before = source.biomass, shipped = j.delivered;
  const expected = j.reserve - j.delivered + j.feeEscrow + j.fee * (1 - j.progress / j.duration);
  const regional = s.regionalMobility.jobs[0]; assert.equal(regional.progress >= regional.packDuration, true);
  assert.equal(strategicAction(s, 'strategic-cancel', { id: j.id }, api).ok, true);
  near(source.biomass - before, expected); assert.equal(source.owned, true); assert.equal(g.location.siteId, 'hollow');
  assert.equal(s.regionalMobility.jobs.length, 1); assert.equal(s.forces.reservations.length, 0); assert.equal(s.strategicOperations.records.at(-1).delivered, shipped);
  const after = clone(s); assert.equal(strategicAction(s, 'strategic-cancel', { id: j.id }, api).ok, false); assert.deepEqual(s, after);
});

test('source loss counts unshipped escrow exactly once and never refunds a dying reserve', () => {
  const s = fixture(); startWithdrawal(s); const j = s.strategicOperations.jobs[0], before = at(s).biomass;
  const loss = j.reserve + j.feeEscrow + j.fee;
  strategicLostSite(s, 'marsh', api); near(s.stats.lost, loss); assert.equal(at(s).biomass, before); assert.equal(s.strategicOperations.jobs.length, 0);
  strategicLostSite(s, 'marsh', api); near(s.stats.lost, loss);
});

test('restore preserves active commitments and rejects duplicate identities, altered escrow, quotes, and phantom force claims', () => {
  const s = fixture(); group(s, 'marsh'); startWithdrawal(s); const original = clone(s);
  assert.deepEqual(restoreStrategicOperations(clone(s.strategicOperations), s), s.strategicOperations); assert.deepEqual(s, original);
  assert.deepEqual(restoreStrategicOperations(undefined, s, true), createStrategicOperations());
  for (const mutate of [r => r.jobs.push(clone(r.jobs[0])), r => r.jobs[0].feeEscrow++, r => r.jobs[0].fee++,
    r => r.jobs[0].reservationId = 'q999', r => r.jobs[0].manifest[0].capital++, r => r.jobs[0].progress = 99,
    r => r.jobs[0].sourceId = 'hollow', r => r.jobs[0].extra = true]) {
    const raw = clone(s.strategicOperations); mutate(raw); assert.throws(() => restoreStrategicOperations(raw, s));
  }
});

test('UI exposes real endpoint commitments and explicit withdrawal sacrifices', () => {
  const s = fixture(); group(s, 'marsh'); group(s, 'hollow'); s.selectedSite = 'marsh';
  const view = strategicView(s, api), html = strategicOperationsPanel(s, { strategicOperations: view });
  for (const value of ['data-strategic-payload', 'strategic-connection', 'strategic-settlement', 'strategic-withdrawal', 'Sacrifice', 'four attention']) assert.ok(html.includes(value), value);
});

function engineRun(s, seconds) {
  for (let n = 0; n < seconds * 4; n++) {
    if (s.event) {
      const c = s.event.choices.find(c => ['wait', 'listen', 'consider', 'continue'].includes(c.id)) || s.event.choices[0];
      const result = act(s, 'choice', { id: c.id }); assert.equal(result.ok, true, result.message);
    }
    s.paused = false; step(s, .25);
  }
}
test('engine completes organized withdrawal with paid sequential anatomy, force arrival, freight, and exact restore', () => {
  const s = fixture(); const g = group(s, 'marsh');
  const result = act(s, 'strategic-withdrawal', { sourceId: 'marsh', targetId: 'hollow', manifest: ['collector', 'collector'], reserve: 80, confirm: true });
  assert.equal(result.ok, true, result.message); const j = s.strategicOperations.jobs[0];
  assert.deepEqual(restoreGame(clone(s)), s); assert.equal(getView(s).strategicOperations.jobs.length, 1);
  for (const action of ['build', 'delegate', 'descendant-create', 'dominion-terms', 'creature', 'regional-mobility-start']) {
    const blocked = act(s, action, { siteId: 'marsh', id: 'feeder' }); assert.equal(blocked.ok, false); assert.match(blocked.message, /organized withdrawal/);
  }
  engineRun(s, 10); assert.equal(j.manifest[0].status, 'moving'); assert.deepEqual(restoreGame(clone(s)), s);
  engineRun(s, 300); assert.equal(s.strategicOperations.jobs.length, 0); assert.equal(s.strategicOperations.records.at(-1).status, 'completed');
  assert.equal(at(s).owned, false); assert.equal(g.location.siteId, 'hollow'); assert.equal(at(s, 'hollow').organs.collector, 4);
  assert.equal(s.strategicOperations.records.at(-1).delivered, 80); assert.equal(s.ending, null); assert.deepEqual(restoreGame(clone(s)), s);
});
test('engine withdrawal freight shares actual edge budget with requested supplies', () => {
  const s = fixture(); const result = act(s, 'strategic-withdrawal', { sourceId: 'marsh', targetId: 'hollow', manifest: [], reserve: 80, confirm: true });
  assert.equal(result.ok, true, result.message); const j = s.strategicOperations.jobs[0]; engineRun(s, 30);
  at(s).importPriority = true; at(s).reserve = 6000;
  assert.equal(getView(s).strategicRates[j.id].rate, 0); const before = j.delivered; engineRun(s, 2); assert.equal(j.delivered, before);
  at(s).importPriority = false; assert.ok(getView(s).strategicRates[j.id].rate > 0); engineRun(s, 2); assert.ok(j.delivered > before);
  assert.deepEqual(restoreGame(clone(s)), s);
});

test('player salvage counts and reserve draft change the real manifest, cost and sacrifices', () => {
  const s = fixture(); s.selectedSite = 'marsh';
  const defaults = strategicView(s, api); assert.equal(defaults.selection.counts.collector, 1); assert.equal(defaults.selection.retainedCollectors, 1);
  const custom = strategicView(s, api, {}, { siteId: 'marsh', counts: { collector: 0, feeder: 0, mobile_nursery: 0 }, reserve: 65 });
  const option = custom.withdrawals.find(w => w.targetId === 'hollow');
  assert.deepEqual(option.manifest, []); assert.equal(option.reserve, 65); assert.equal(option.relocationFees, 0); assert.equal(option.fee, 37);
  assert.equal(option.fixedCapital, Object.values(at(s).organCosts).flat().reduce((a, b) => a + b, 0));
  const html = strategicOperationsPanel(s, { strategicOperations: custom });
  assert.ok(html.includes('data-strategic-organ="collector"')); assert.ok(html.includes('data-strategic-reserve="true"'));
  assert.equal(strategicAction(s, 'strategic-withdrawal', { ...option, confirm: true }, api).ok, true);
  assert.deepEqual(s.strategicOperations.jobs[0].manifest, []); assert.equal(s.strategicOperations.jobs[0].reserve, 65);
});
