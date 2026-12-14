import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, act, getView, restoreGame } from '../src/engine.js';
import * as forces from '../src/forces.js';
import { paidGroup } from './helpers/force-fixtures.js';
import { anatomy, run } from './helpers/mobility-fixture.js';
import { regionalMobilityAction, regionalMobilityTick, regionalMobilityStage, regionalMobilityLostSite, regionalMobilityTransitDemand, restoreRegionalMobility } from '../src/regional-mobility.js';
import { strategicAction, strategicTick, strategicWork, strategicLostSite, strategicView, restoreStrategicOperations, validateEmergencyWithdrawalLinks } from '../src/strategic-operations.js';
import { strategicOperationsPanel } from '../src/strategic-operations-ui.js';
const at = (s, id = 'marsh') => s.sites.find(x => x.id === id);
const copy = s => structuredClone(s);
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} != ${b}`);
const api = { attention: () => 30, usedAttention: () => 0, militaryStrategy: () => null,
  defenseAt: (s, site) => forces.groupEffects(s, site).defense,
  abandonBranch(s, id) { capture(s, id); },
};
function fixture({ hostile = true } = {}) {
  const s = createGame(); s.campaign.act = 3; s.campaign.path = 'partnership'; s.campaign.city.status = 'aided';
  s.flags = { encounter: true, echo: true, pactOffered: true }; s.actors.directorate.defeated = true;
  s.discoveries.push('rooting', 'mobility');
  for (const id of ['hollow', 'marsh']) { Object.assign(at(s, id), { owned: true, discovered: true, biomass: 3000 }); anatomy(s, id, { collector: 2, cortex: 2 }); }
  anatomy(s, 'marsh', { heart: 1, feeder: 1 });
  const guard = paidGroup(s, 'warden', 'marsh', { fundingSiteId: 'marsh', count: 3, biomass: 10 });
  const departing = paidGroup(s, 'scout', 'marsh', { fundingSiteId: 'marsh', biomass: 5 });
  let attack = null;
  if (hostile) {
    const enemySource = at(s, 'reservoir'); enemySource.owner = 'directorate'; enemySource.industry = 10;
    const bank = s.campaign.factions.directorate; bank.knownSites.push('marsh'); bank.biomass -= 70; bank.spent += 70;
    const attacker = forces.addGroup(s, { actorId: 'directorate', formId: 'warden', capital: [70], siteId: 'reservoir', readiness: .6 });
    const launched = forces.launchOperation(s, { actorId: 'directorate', kind: 'secure', sourceId: 'reservoir', siteId: 'marsh', groupIds: [attacker.id], support: 100 }, api);
    assert.equal(launched.ok, true, launched.message); attack = s.forces.operations.find(o => o.id === launched.operationId);
  }
  return { s, guard, departing, attack };
}
function start(s, guard, overrides = {}) {
  return strategicAction(s, 'strategic-withdrawal', { sourceId: 'marsh', targetId: 'hollow', manifest: ['feeder'], reserve: 20, rearGuardIds: guard ? [guard.id] : [], confirm: true, ...overrides }, api);
}
function tick(s, seconds, combat = true) {
  for (let i = 0; i < seconds * 4; i++) {
    s.elapsed += .25;
    const f = { operationAttentionAvailable: 30, siteRates: Object.fromEntries(s.sites.filter(x => x.owned).map(x => [x.id, { maintenanceFactor: 1 }])),
      strategicRates: Object.fromEntries(strategicWork(s).map(j => [j.id, { rate: 1 }])),
      regionalMobilityRates: Object.fromEntries(s.regionalMobility.jobs.map(j => [j.id, { rate: 1 }])) };
    if (combat) forces.forcesTick(s, f, .25, api);
    regionalMobilityTick(s, f, .25, api); strategicTick(s, f, .25, api);
  }
}
function capture(s, id = 'marsh') {
  const site = at(s, id);
  strategicLostSite(s, id, api); regionalMobilityLostSite(s, id, api); forces.loseSiteGroups(s, id, api);
  s.stats.lost += site.biomass + Object.values(site.organCosts).flat().reduce((a, b) => a + b, 0);
  site.owned = false; site.biomass = 0; site.core = false; site.health = 0; site.ruined = true;
  for (const organ of Object.keys(site.organs)) { site.organs[organ] = 0; site.organCosts[organ] = []; }
}
function validate(s) {
  s.regionalMobility = restoreRegionalMobility(copy(s.regionalMobility), s);
  s.strategicOperations = restoreStrategicOperations(copy(s.strategicOperations), s);
  assert.equal(validateEmergencyWithdrawalLinks(s), true); assert.equal(forces.validateForceReservationLinks(s), true);
}

test('hostile approach permits a paid bounded retreat only with a real distinct rear guard', () => {
  const { s, guard, departing } = fixture();
  for (const payload of [{ rearGuardIds: [] }, { rearGuardIds: [departing.id] }, { rearGuardIds: [guard.id, guard.id] }, { rearGuardIds: ['g999'] }, { reserve: 241 }, { manifest: ['collector', 'collector', 'feeder', 'feeder'] }]) {
    const before = copy(s); assert.equal(start(s, guard, payload).ok, false); assert.deepEqual(s, before);
  }
  const opening = at(s).biomass, targetOpening = at(s, 'hollow').biomass;
  const result = start(s, guard); assert.equal(result.ok, true, result.message);
  const j = s.strategicOperations.jobs[0]; assert.equal(j.emergency, true); assert.equal(j.prepareDuration, 60);
  assert.deepEqual(j.rearGuardIds, [guard.id]); assert.deepEqual(j.groupIds, [guard.id, departing.id]);
  near(opening - at(s).biomass, j.reserve + j.fee + j.feeEscrow); near(at(s, 'hollow').biomass, targetOpening);
  assert.equal(guard.location.siteId, 'marsh'); assert.equal(departing.location.siteId, 'marsh');
  for (const g of [guard, departing]) assert.equal(forces.forcesAction(s, 'group-move', { groupId: g.id, siteId: 'hollow' }, api).ok, false);
  validate(s);
});

test('guard remains exposed while actual organ packing, passage and delayed group departure proceed', () => {
  const { s, guard, departing } = fixture(); assert.equal(start(s, guard).ok, true);
  const j = s.strategicOperations.jobs[0]; tick(s, 10);
  assert.equal(departing.location.siteId, 'marsh'); assert.equal(guard.location.siteId, 'marsh');
  assert.equal(at(s).organs.feeder, 0); assert.equal(at(s, 'hollow').organs.feeder, 0);
  tick(s, 22);
  assert.ok(guard.readiness < 1 || guard.capital.length < 3, 'covering bodies take ordinary actual combat damage');
  tick(s, 28); assert.equal(departing.location.kind, 'travel'); assert.equal(guard.location.siteId, 'marsh');
  assert.ok(s.regionalMobility.jobs.length || j.manifest[0].status === 'arrived'); validate(s);
  tick(s, 200); assert.equal(at(s).owned, false); assert.equal(at(s, 'hollow').organs.feeder, 1);
  assert.equal(guard.location.siteId, 'hollow'); assert.equal(departing.location.siteId, 'hollow');
  assert.equal(s.forces.reservations.length, 0); assert.equal(s.strategicOperations.records.at(-1).status, 'completed');
});

test('source capture during packing loses the packed organ, guard and unshipped escrow exactly once', () => {
  const { s, guard, departing } = fixture(); start(s, guard); tick(s, 1, false);
  const regional = s.regionalMobility.jobs[0]; assert.equal(regionalMobilityStage(regional), 'packing');
  const destination = copy(at(s, 'hollow')), loss = s.stats.lost;
  capture(s); assert.equal(s.regionalMobility.jobs.length, 0); assert.equal(s.forces.groups.some(g => [guard.id, departing.id].includes(g.id)), false);
  assert.deepEqual(at(s, 'hollow'), destination); assert.ok(s.stats.lost > loss + regional.capital);
  const after = s.stats.lost; strategicLostSite(s, 'marsh', api); regionalMobilityLostSite(s, 'marsh', api); near(s.stats.lost, after); validate(s);
});

test('departed paid anatomy survives source capture, retains destination reservation, and cannot refund remotely', () => {
  const { s, guard } = fixture(); start(s, guard); tick(s, 35, false);
  const regional = s.regionalMobility.jobs[0]; assert.equal(regionalMobilityStage(regional), 'transit');
  const capital = regional.capital, progress = regional.progress, destination = at(s, 'hollow'), opening = destination.biomass;
  capture(s); assert.equal(s.regionalMobility.jobs[0], regional); assert.equal(regional.progress, progress);
  assert.equal(regionalMobilityTransitDemand(s)[0].departedEscape, true);
  assert.equal(regionalMobilityAction(s, 'regional-mobility-cancel', { id: regional.id }, api).ok, false); near(destination.biomass, opening);
  validate(s); tick(s, 200, false);
  assert.equal(destination.organs.feeder, 1); assert.equal(destination.organCosts.feeder.at(-1), capital); assert.equal(s.regionalMobility.jobs.length, 0);
  near(destination.biomass, opening); validate(s);
});

test('destination loss destroys edge cargo, while source loss after installation cannot erase arrivals', () => {
  for (const duringTransit of [true, false]) {
    const { s, guard } = fixture(); start(s, guard, { reserve: 240 }); tick(s, duringTransit ? 35 : 180, false);
    if (duringTransit) {
      const regional = s.regionalMobility.jobs[0], before = s.stats.lost;
      assert.equal(regionalMobilityStage(regional), 'transit'); capture(s, 'hollow');
      assert.equal(s.regionalMobility.jobs.length, 0); assert.ok(s.stats.lost >= before + regional.capital);
    } else {
      assert.equal(at(s, 'hollow').organs.feeder, 1); const capital = at(s, 'hollow').organCosts.feeder.at(-1);
      capture(s); assert.equal(at(s, 'hollow').organs.feeder, 1); assert.equal(at(s, 'hollow').organCosts.feeder.at(-1), capital);
    }
    validate(s);
  }
});

test('emergency does not bypass destination pressure, local commitments, civic rights or anatomy capacity', () => {
  for (const change of [s => at(s).population = 1, s => at(s).owner = 'directorate', s => at(s).core = true,
    s => s.projects.push({ siteId: 'marsh', kind: 'delegate' }), s => { at(s, 'hollow').core = false; },
    s => { const op = s.forces.operations[0]; op.targetId = 'hollow'; },
    s => { anatomy(s, 'hollow', { feeder: 12 }); }]) {
    const { s, guard } = fixture(); change(s); const before = copy(s);
    assert.equal(start(s, guard).ok, false); assert.deepEqual(s, before);
  }
});

test('native emergency records reject phantom guards, early departures and forged escaped-cargo authority', () => {
  const { s, guard } = fixture(); start(s, guard); tick(s, 35, false); validate(s);
  for (const mutate of [j => j.rearGuardIds = [], j => j.rearGuardIds = ['g999'], j => j.emergency = false, j => j.prepareDuration = 30, j => j.fee -= 30]) {
    const raw = copy(s.strategicOperations); mutate(raw.jobs[0]); assert.throws(() => restoreStrategicOperations(raw, s));
  }
  const early = copy(s); early.forces.groups.find(g => g.id === guard.id).location = { kind: 'site', siteId: 'hollow' };
  assert.throws(() => restoreStrategicOperations(copy(early.strategicOperations), early));
  capture(s); validate(s);
  const phantom = copy(s); phantom.strategicOperations.records[0].departedJobIds = [];
  assert.throws(() => validateEmergencyWithdrawalLinks(phantom));
  const unrelated = copy(s); unrelated.regionalMobility.jobs[0].withdrawalId = 'so999'; assert.throws(() => validateEmergencyWithdrawalLinks(unrelated));
});

test('version14 peacetime pending jobs migrate with original fees, progress, reservations and passage', () => {
  const { s } = fixture({ hostile: false }); assert.equal(start(s, null).ok, true); tick(s, 10, false);
  const oldStrategic = copy(s.strategicOperations), oldRegional = copy(s.regionalMobility), original = copy(s);
  oldStrategic.version = 1; oldRegional.version = 1;
  for (const j of oldStrategic.jobs) { delete j.emergency; delete j.rearGuardIds; }
  for (const j of oldRegional.jobs) delete j.withdrawalId;
  s.regionalMobility = restoreRegionalMobility(oldRegional, s, false, true);
  s.strategicOperations = restoreStrategicOperations(oldStrategic, s, false, true);
  assert.deepEqual(s, original); validate(s);
  assert.throws(() => restoreRegionalMobility(oldRegional, s)); assert.throws(() => restoreStrategicOperations(oldStrategic, s));
});

test('view exposes named rear guard, bounds, delays and exact blocked reasons with escaped text', () => {
  const { s, guard } = fixture(); s.selectedSite = 'marsh'; at(s).name = '<script>bad()</script>';
  const view = strategicView(s, api); assert.equal(view.selection.emergency, true); assert.deepEqual(view.selection.rearGuardIds, [guard.id]);
  const html = strategicOperationsPanel(s, { strategicOperations: view });
  for (const text of ['data-strategic-rearguard', 'rearGuardIds', '60 seconds', 'three mobile organs', 'stays exposed']) assert.ok(html.includes(text), text);
  assert.equal(html.includes('<script>'), false);
});

test('engine allocates departed escape freight only from surviving destination and resumes its native save', () => {
  const { s, guard } = fixture();
  const result = act(s, 'strategic-withdrawal', { sourceId: 'marsh', targetId: 'hollow', manifest: ['feeder'], reserve: 240, rearGuardIds: [guard.id], confirm: true });
  assert.equal(result.ok, true, result.message); run(s, 35);
  const regional = s.regionalMobility.jobs[0]; assert.equal(regionalMobilityStage(regional), 'transit');
  capture(s); anatomy(s, 'hollow', {});
  const view = getView(s); assert.ok(view.regionalMobilityRates[regional.id].rate > 0);
  const saved = restoreGame(copy(s)); assert.deepEqual(saved, s); run(s, 180); run(saved, 180); assert.deepEqual(saved, s);
  assert.equal(at(s, 'hollow').organs.feeder, 1); assert.equal(s.regionalMobility.jobs.length, 0);
});

test('aborting an emergency returns only unshipped material locally while departed cargo keeps its real route', () => {
  const { s, guard, departing } = fixture(); start(s, guard); tick(s, 65);
  const j = s.strategicOperations.jobs[0], regional = s.regionalMobility.jobs[0];
  assert.equal(regionalMobilityStage(regional), 'transit'); assert.equal(departing.location.kind, 'travel');
  const progress = regional.progress, beforeSource = at(s).biomass, beforeTarget = at(s, 'hollow').biomass;
  const refund = j.reserve - j.delivered + j.feeEscrow + j.fee * (1 - j.progress / j.duration);
  assert.equal(strategicAction(s, 'strategic-cancel', { id: j.id }, api).ok, true);
  near(at(s).biomass - beforeSource, refund); near(at(s, 'hollow').biomass, beforeTarget);
  assert.equal(regional.progress, progress); assert.equal(guard.location.siteId, 'marsh'); assert.equal(departing.location.kind, 'travel');
  assert.equal(s.forces.reservations.length, 0); validate(s);
  const malformed = copy(s); malformed.regionalMobility.jobs[0].withdrawalId = null;
  assert.throws(() => validateEmergencyWithdrawalLinks(malformed), 'archived escape authority must also link back to the exact cargo');
  const repeated = copy(s); assert.equal(strategicAction(s, 'strategic-cancel', { id: j.id }, api).ok, false); assert.deepEqual(s, repeated);
  capture(s); tick(s, 100); assert.equal(at(s, 'hollow').organs.feeder, 1);
});

test('a broken actual corridor stalls escaped cargo without teleport or a remote refund', () => {
  const { s, guard } = fixture(); start(s, guard); tick(s, 35, false); capture(s);
  const regional = s.regionalMobility.jobs[0], progress = regional.progress, targetStock = at(s, 'hollow').biomass;
  at(s).neighbors = at(s).neighbors.filter(id => id !== 'hollow'); tick(s, 20, false);
  assert.equal(regional.progress, progress); assert.equal(at(s, 'hollow').organs.feeder, 0); near(at(s, 'hollow').biomass, targetStock);
  const before = s.stats.lost, expected = regional.capital + regional.fee * (1 - progress / regional.duration);
  assert.equal(regionalMobilityAction(s, 'regional-mobility-abandon', { id: regional.id }, api).ok, true);
  near(s.stats.lost - before, expected); near(at(s, 'hollow').biomass, targetStock);
});
