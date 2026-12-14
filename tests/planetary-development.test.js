import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/engine.js';
import { createAccessAgreement } from '../src/governance.js';
import { createCivicPowers } from '../src/civic-powers.js';
import { createDistributedBody } from '../src/distributed-body.js';
import { BODY_SPECIALIZATIONS } from '../src/life-body.js';
import { REGIONAL_PROJECTS } from '../src/regional-development.js';
import { EARTH_DOMAINS, EARTH_SITES } from '../src/earth-setting.js';
import { PLANETARY_ADAPTATIONS, PLANETARY_UNDERTAKINGS, PLANETARY_NATIVE_PROJECTS,
  createPlanetaryDevelopment, restorePlanetaryDevelopment, planetaryDevelopmentDiscoveryPlan,
  planetaryDevelopmentRecordResearch, planetaryDevelopmentQuote, planetaryDevelopmentAction,
  planetaryDevelopmentComplete, planetaryDevelopmentCancel, planetaryDevelopmentProjectReason,
  planetaryDevelopmentEffects, planetaryDevelopmentHeldMaterial, planetaryDevelopmentLoseSite,
  planetaryDevelopmentSource, planetaryDevelopmentRecordDeparture, planetaryDevelopmentRecordArrival,
  planetaryDevelopmentHarvestFactor, planetaryDevelopmentDecisionReason, planetaryDevelopmentCandidate,
  planetaryDevelopmentView } from '../src/planetary-development.js';

const at = (s, id = 'hollow') => s.sites.find(t => t.id === id), ref = (family, id) => ({ family, id });
function fixture() {
  const s = createGame(); s.elapsed = 1000; s.event = null; s.campaign.act = 5; s.selectedSite = 'hollow';
  s.distributedBody = createDistributedBody(); s.civicPowers = createCivicPowers(s); s.planetaryDevelopment = createPlanetaryDevelopment(s);
  s.discoveries = ['rooting', 'defense', 'symbiosis', 'language', 'mobility', 'planetary_metabolism'];
  for (const id of ['hollow', 'marsh', 'quarry', 'reservoir', 'coast', 'abyss', 'archipelago', 'floodplain', 'granary', 'metropolis', 'lunar_refuge']) {
    const t = at(s, id); Object.assign(t, { owned: true, discovered: true, owner: null, population: 0, health: 1, ruined: false, biomass: 20000, reserve: 40 });
    Object.assign(t.organs, { cortex: 2, heart: 1, shell: 2, feeder: 2, collector: 2, conduit: 1, worldroot: 1, mobile_nursery: 1, nursery: 1, canopy_organ: 1 });
  }
  return s;
}
const api = {
  planetaryDevelopmentNativeReady: true, planetaryDevelopmentImpact: () => ({ before: { maintenanceFactor: 1, service: 1 }, after: { maintenanceFactor: 1, service: 1 } }),
  projectReason: (s, cost, t) => t.biomass >= cost ? '' : 'Insufficient native material.',
  start(s, kind, target, name, cost, duration, t, attention, energy) {
    t.biomass -= cost; s.stats.spent += cost;
    s.projects.push({ id: `p${++s.serial}`, kind, target, name, siteId: t.id, cost, duration, attention, energy, progress: 0, blockedReason: '' });
    return { ok: true };
  },
};
function command(s, action, payload, hooks = api) {
  const r = planetaryDevelopmentAction(s, `planetary-development-${action}`, payload, hooks); assert.equal(r?.ok, true, r?.reason || r?.message); return r;
}
function complete(s, id = s.projects.at(-1)?.id, hooks = api) {
  const p = s.projects.find(p => p.id === id); p.progress = p.duration; s.elapsed += p.duration;
  if (p.kind === 'research') s.discoveries.push(p.target);
  const r = planetaryDevelopmentComplete(s, p, hooks); assert.equal(r?.ok, true, r?.message);
  s.projects = s.projects.filter(x => x !== p); return p;
}
function metabolic(s) {
  s.livingPlanet.regions.hollow.harvested = 100; s.livingPlanet.regions.hollow.regenerated = 20;
  learn(s, 'experienced_metabolism');
}
function learn(s, id) {
  const q = planetaryDevelopmentDiscoveryPlan(s, id); assert.equal(q.available, true, q.reason);
  api.start(s, 'research', id, q.name, q.cost, q.duration, at(s), q.attention, q.energy);
  assert.equal(planetaryDevelopmentRecordResearch(s, s.projects.at(-1), q), true); complete(s);
}
function body(s, id, siteId, specializationId = 'sun-fan') {
  const d = BODY_SPECIALIZATIONS.find(d => d.id === specializationId), row = { id, specializationId, siteId, cost: d.cost, ownerId: at(s, siteId).owner, permissionId: at(s, siteId).owner ? `permit-${siteId}` : null, installedAt: 900, maneuverUntil: 0, maneuverSpent: 0 };
  s.lifeBody.jobs.push({ ...row, status: 'completed', remove: false, finishedAt: 900, startedAt: 800 }); s.lifeBody.layouts.push(row); return ref('body', id);
}
function service(s, id, siteId) {
  s.hungerServices.jobs.push({ id, kind: 'water', siteId, ownerAtStart: at(s, siteId).owner, status: 'active', cost: 200, duration: 100, progress: 100, paidUpkeep: 20, serviceSeconds: 130, processed: 30, released: 0 }); return ref('service', id);
}
function civic(s, siteId) {
  const t = at(s, siteId); t.owner = 'cities'; s.campaign.factions.cities.treaty = true; s.campaign.factions.cities.relation = 60;
  createAccessAgreement(s, 'cities');
  const access = s.governance.agreements.find(x => x.kind === 'access' && x.participants.includes('cities')); if (!access.siteIds.includes(siteId)) access.siteIds.push(siteId);
  if (!s.governance.agreements.some(x => x.id === `permit-${siteId}`)) s.governance.agreements.push({ id: `permit-${siteId}`, kind: 'land-permission', participants: ['player', 'cities'], siteIds: [siteId], status: 'active', rights: { purpose: 'infrastructure' } });
}
function regional(s, id, siteId, kind = 'reconstruct') {
  civic(s, siteId); const d = REGIONAL_PROJECTS.find(d => d.id === kind);
  s.regionalDevelopment.projects.push({ id, kind, siteId, partnerId: 'cities', path: [siteId], status: 'active', progress: d.duration, duration: d.duration, paid: { player: d.playerCost, institution: d.partnerCost, playerRefund: 0, institutionRefund: 0 }, serviceSeconds: 130, upkeepPaid: 10, arrears: 0 }); return ref('regional', id);
}
function joint(s, id, siteId) {
  regional(s, `native-${id}`, siteId); const n = s.regionalDevelopment.projects.at(-1), total = n.paid.player + n.paid.institution;
  s.civicPowers.joints.push({ id, family: 'regional', nativeId: n.id, siteId, kind: n.kind, status: 'continuing', shares: [{ actorId: 'player', paid: n.paid.player, share: n.paid.player / total }, { actorId: 'cities', paid: n.paid.institution, share: n.paid.institution / total }] }); return ref('joint', id);
}
function domain(s, id, siteId, domainId = 'ocean', mode = 'steward', area = 10) {
  s.hungerDomains.jobs.push({ id, siteId, domainId, mode, ownerAtStart: at(s, siteId).owner, status: 'completed', affectedArea: area, frontCapital: 200, effective: true, paidUpkeep: 20, maintainedSeconds: 120, convertedCapital: mode === 'convert' ? 100 : 0, residentsLost: 0 }); return ref('domain', id);
}
function vessel(s, id = 'vessel-1', siteId = 'coast') {
  let v = s.fleet.vessels.find(v => v.id === id);
  if (!v) { v = structuredClone(s.fleet.vessels[0]); v.id = id; s.fleet.vessels.push(v); }
  Object.assign(v, { ownerId: 'player', controllerId: 'player', lostAt: null, role: 'ark' }); Object.assign(v.body, { built: true, capital: 2200, siteId, location: siteId, biomass: 2000, passengers: 0, voyage: null }); return ref('vessel', id);
}
function departure(s, id = 'vessel-1', fromId = 'coast', toId = 'lunar_refuge', count = 1000) {
  vessel(s, id, fromId); const v = s.fleet.vessels.find(v => v.id === id), cohortId = `cohort-${id}`;
  s.settlements.cohorts.push({ id: cohortId, originId: fromId, civicId: 'cities', consent: 'voluntary', count, location: 'ark', vesselId: id, siteId: null, embarkedAt: s.elapsed, settledAt: null });
  v.body.passengers = count; v.body.biomass -= 180; s.stats.spent += 180; v.body.voyage = { from: fromId, to: toId, cost: 180, duration: 240, progress: 0 };
  const h = { id: `fleet-event-${++s.fleet.serial}`, vesselId: id, actorId: 'player', kind: 'departed', time: s.elapsed, siteId: fromId, targetId: toId, amount: 180 };
  s.fleet.history.push(h); const receipt = planetaryDevelopmentRecordDeparture(s, id, h.id); assert.ok(receipt); return ref('departure', receipt);
}
const restore = s => restorePlanetaryDevelopment(structuredClone(s.planetaryDevelopment), s);

test('legacy migration is neutral, prospective and read-only', () => {
  const s = fixture(), before = JSON.stringify(s); const migrated = restorePlanetaryDevelopment(undefined, s);
  assert.equal(migrated.createdAt, s.elapsed); assert.deepEqual(migrated.receipts, []); assert.deepEqual(migrated.research, []); assert.equal(JSON.stringify(s), before);
  assert.deepEqual(restore(s), s.planetaryDevelopment); assert.equal(planetaryDevelopmentHeldMaterial(s), 0); assert.throws(() => restorePlanetaryDevelopment(null, s));
});
test('authored scope contains five paired axes, five three-stage undertakings and finite native work', () => {
  assert.equal(PLANETARY_ADAPTATIONS.length, 13); assert.equal(new Set(PLANETARY_ADAPTATIONS.map(d => d.axis)).size, 5); assert.equal(PLANETARY_UNDERTAKINGS.length, 5); assert.equal(PLANETARY_NATIVE_PROJECTS.length, 28);
  assert.ok(PLANETARY_NATIVE_PROJECTS.every(d => d.cost > 0 && d.duration > 0 && Number.isFinite(d.cost)));
});
test('discovery requires actual regional use, never a selected policy or generous bank', () => {
  const s = fixture(), before = JSON.stringify(s); assert.equal(planetaryDevelopmentDiscoveryPlan(s, 'experienced_metabolism').available, false); assert.equal(JSON.stringify(s), before);
  s.livingPlanet.regions.hollow.policy = 'conservative'; assert.equal(planetaryDevelopmentDiscoveryPlan(s, 'experienced_metabolism').available, false);
  s.livingPlanet.regions.hollow.harvested = 100; s.livingPlanet.regions.hollow.regenerated = 20;
  const q = planetaryDevelopmentDiscoveryPlan(s, 'experienced_metabolism'); assert.equal(q.available, true); assert.equal(q.evidence[0].id, 'hollow'); assert.equal(q.cost, 216); assert.equal(s.discoveries.includes(q.id), false);
  s.distributedBody.sleepers.push({ siteId: 'hollow', organId: 'cortex', amount: 2 }); for (const t of s.sites) if (t.id !== 'hollow') t.organs.cortex = 0;
  assert.equal(planetaryDevelopmentDiscoveryPlan(s, q.id).available, false);
});
test('all discovery families read paid real owners and portable quantitative proof', () => {
  const s = fixture(); regional(s, 'repair', 'granary'); joint(s, 'joint', 'floodplain'); at(s, 'reservoir').population = 100; service(s, 'water', 'reservoir'); departure(s);
  for (const id of ['experienced_resilience', 'experienced_coordination', 'experienced_compatibility', 'experienced_mobility']) learn(s, id);
  assert.equal(s.planetaryDevelopment.research.length, 4); assert.deepEqual(restore(s), s.planetaryDevelopment);
  s.regionalDevelopment.projects[0].status = 'suspended'; assert.equal(planetaryDevelopmentDiscoveryPlan(s, 'experienced_resilience').earned, true); assert.deepEqual(restore(s), s.planetaryDevelopment);
});
test('research receipt cannot be minted before payment or from stale/fabricated evidence', () => {
  const s = fixture(); s.livingPlanet.regions.hollow.harvested = 100; s.livingPlanet.regions.hollow.regenerated = 20;
  const q = planetaryDevelopmentDiscoveryPlan(s, 'experienced_metabolism'), fake = { kind: 'research', target: q.id, cost: q.cost, duration: q.duration, energy: q.energy, attention: q.attention };
  assert.equal(planetaryDevelopmentRecordResearch(s, fake, q), false);
  api.start(s, 'research', q.id, q.name, q.cost, q.duration, at(s), q.attention, q.energy);
  s.livingPlanet.regions.hollow.harvested++; assert.equal(planetaryDevelopmentRecordResearch(s, s.projects.at(-1), q), false);
  assert.equal(planetaryDevelopmentRecordResearch(s, s.projects.at(-1), planetaryDevelopmentDiscoveryPlan(s, q.id)), true);
  assert.equal(planetaryDevelopmentRecordResearch(s, s.projects.at(-1), planetaryDevelopmentDiscoveryPlan(s, q.id)), false);
});
test('adaptation uses one native paid work item and no benefit before allocated completion', () => {
  const s = fixture(); metabolic(s); const before = at(s).biomass, spent = s.stats.spent;
  const q = planetaryDevelopmentQuote(s, 'planetary-development-adapt', { id: 'patient_metabolism' }, api), unchanged = JSON.stringify(s);
  assert.equal(q.ok, true); assert.equal(JSON.stringify(s), unchanged); command(s, 'adapt', { id: q.id });
  assert.equal(before - at(s).biomass, 240); assert.equal(s.stats.spent - spent, 240); assert.equal(s.projects.length, 1); assert.equal(planetaryDevelopmentHeldMaterial(s), 0); assert.equal(planetaryDevelopmentEffects(s, 'hollow').organMaintenanceMultiplier, 1);
  assert.equal(planetaryDevelopmentComplete(s, s.projects[0], api).ok, false); complete(s);
  assert.equal(planetaryDevelopmentHeldMaterial(s), 240); assert.equal(planetaryDevelopmentEffects(s, 'hollow').organMaintenanceMultiplier, .8); assert.equal(planetaryDevelopmentEffects(s, 'hollow').gatherMultiplier, .8); assert.deepEqual(restore(s), s.planetaryDevelopment);
});
test('rebuilding pays full new capital, disables old advantage during work and retires it exactly once', () => {
  const s = fixture(); metabolic(s); command(s, 'adapt', { id: 'patient_metabolism' }); complete(s); const before = at(s).biomass, lost = s.stats.lost;
  command(s, 'adapt', { id: 'surge_metabolism' }); assert.equal(before - at(s).biomass, 300); assert.equal(planetaryDevelopmentEffects(s, 'hollow').gatherMultiplier, 1);
  const p = complete(s); assert.equal(s.stats.lost - lost, 240); assert.equal(planetaryDevelopmentHeldMaterial(s), 300); assert.equal(planetaryDevelopmentEffects(s, 'hollow').gatherMultiplier, 1.25);
  assert.equal(planetaryDevelopmentComplete(s, p, api).ok, false); assert.equal(s.stats.lost - lost, 240); assert.deepEqual(restore(s), s.planetaryDevelopment);
});
test('native cancellation retains old adaptation without another debit or refund', () => {
  const s = fixture(); metabolic(s); command(s, 'adapt', { id: 'patient_metabolism' }); complete(s); command(s, 'adapt', { id: 'surge_metabolism' });
  const p = s.projects[0], before = at(s).biomass; p.progress = p.duration / 2;
  assert.equal(planetaryDevelopmentCancel(s, p), true); assert.equal(at(s).biomass, before); s.projects = []; assert.equal(planetaryDevelopmentEffects(s, 'hollow').gatherMultiplier, .8); assert.deepEqual(restore(s), s.planetaryDevelopment);
});
test('native availability, protected reserves, current authority and support preview cannot be bypassed', () => {
  const s = fixture(); metabolic(s); const p = { id: 'surge_metabolism' }, before = JSON.stringify(s);
  assert.equal(planetaryDevelopmentAction(s, 'planetary-development-adapt', p, { ...api, planetaryDevelopmentNativeReady: false }).ok, false); assert.equal(JSON.stringify(s), before);
  assert.equal(planetaryDevelopmentQuote(s, 'planetary-development-adapt', p, {}).ok, false);
  const harmful = { ...api, planetaryDevelopmentImpact: () => ({ before: { maintenanceFactor: 1, service: 1 }, after: { maintenanceFactor: .9, service: 1 } }) };
  assert.equal(planetaryDevelopmentAction(s, 'planetary-development-adapt', p, harmful).ok, false);
  at(s).reserve = at(s).biomass; assert.match(planetaryDevelopmentQuote(s, 'planetary-development-adapt', p, api).reason, /reserve/); at(s).reserve = 40;
  s.campaign.daughters.push({ id: 'daughter-local', status: 'independent', holdings: ['hollow'] }); assert.equal(planetaryDevelopmentQuote(s, 'planetary-development-adapt', p, api).ok, false);
});
test('completed anatomy still observes awake prerequisites, and lost site capital is retired once', () => {
  const s = fixture(); metabolic(s); command(s, 'adapt', { id: 'patient_metabolism' }); complete(s);
  s.distributedBody.sleepers.push({ siteId: 'hollow', organId: 'feeder', amount: 2 });
  assert.equal(planetaryDevelopmentEffects(s, 'hollow').gatherMultiplier, 1); assert.equal(planetaryDevelopmentEffects(s, 'hollow').maintenance, .5);
  const lost = s.stats.lost; assert.equal(planetaryDevelopmentLoseSite(s, 'hollow'), 240); assert.equal(planetaryDevelopmentLoseSite(s, 'hollow'), 0); assert.equal(s.stats.lost - lost, 240); assert.equal(planetaryDevelopmentHeldMaterial(s), 0); assert.deepEqual(restore(s), s.planetaryDevelopment);
});
test('completion rechecks changed support and contributors without granting early benefits', () => {
  const s = fixture(); metabolic(s); command(s, 'adapt', { id: 'patient_metabolism' }); const p = s.projects[0]; p.progress = p.duration;
  const harmful = { ...api, planetaryDevelopmentImpact: () => ({ before: { maintenanceFactor: 1, service: 1 }, after: { maintenanceFactor: 1, service: .5 } }) };
  assert.equal(planetaryDevelopmentComplete(s, p, harmful).ok, false); assert.equal(planetaryDevelopmentHeldMaterial(s), 0); assert.equal(planetaryDevelopmentProjectReason(s, p), '');
  p.cost++; assert.match(planetaryDevelopmentProjectReason(s, p), /match/);
});
test('ocean first stage supplies useful scoped freight and retains actual bounded geography', () => {
  const s = fixture(); s.discoveries.push('experienced_coordination'); const contributors = [domain(s, 'ocean1', 'coast'), body(s, 'body1', 'coast'), vessel(s)];
  command(s, 'undertake', { id: 'ocean_network', siteId: 'coast', contributors }); assert.equal(planetaryDevelopmentEffects(s, 'coast').transportMultiplier, 1); complete(s);
  assert.equal(planetaryDevelopmentEffects(s, 'coast').transportMultiplier, 1.1); assert.equal(planetaryDevelopmentEffects(s, 'hollow').transportMultiplier, 1);
  assert.equal(planetaryDevelopmentHarvestFactor(s, 'coast'), .85);
  const row = planetaryDevelopmentView(s).receipts[0]; assert.equal(row.scope.domainAreas.ocean, 10); assert.equal(row.scope.namedFootprintKm2, EARTH_SITES.coast.areaKm2); assert.ok(row.scope.domainAreas.ocean < EARTH_DOMAINS.find(d => d.id === 'ocean').areaKm2);
  s.hungerDomains.jobs[0].effective = false; assert.equal(planetaryDevelopmentEffects(s, 'coast').transportMultiplier, 1); assert.equal(planetaryDevelopmentHarvestFactor(s, 'coast'), .85);
});
test('contributor duplication, native wrapper double counts and owner replacement are rejected', () => {
  const s = fixture(); s.discoveries.push('experienced_resilience'); const r = regional(s, 'repair', 'granary'), j = joint(s, 'join', 'floodplain');
  const contributors = [r, domain(s, 'land', 'granary', 'asia'), service(s, 'water', 'granary')];
  assert.equal(planetaryDevelopmentQuote(s, 'planetary-development-undertake', { id: 'continental_recovery', siteId: 'granary', contributors: [...contributors, r] }, api).ok, false);
  assert.equal(planetaryDevelopmentQuote(s, 'planetary-development-undertake', { id: 'continental_recovery', siteId: 'granary', contributors: [...contributors, j, ref('regional', 'native-join')] }, api).ok, false);
  command(s, 'undertake', { id: 'continental_recovery', siteId: 'granary', contributors }); complete(s);
  assert.equal(planetaryDevelopmentEffects(s, 'granary').regenMultiplier, 1.1);
  at(s, 'granary').owner = 'renewal'; assert.equal(planetaryDevelopmentEffects(s, 'granary').regenMultiplier, 1); assert.equal(planetaryDevelopmentHarvestFactor(s, 'granary'), .65);
});
test('open recovery withdrawal retires only coordination capital and preserves native owners and protective story scope', () => {
  const s = fixture(); s.discoveries.push('experienced_resilience'); const contributors = [regional(s, 'repair', 'granary'), domain(s, 'land', 'granary', 'asia'), service(s, 'water', 'granary')];
  command(s, 'undertake', { id: 'continental_recovery', siteId: 'granary', contributors }); complete(s); const r = s.planetaryDevelopment.receipts[0], native = JSON.stringify([s.regionalDevelopment, s.hungerDomains, s.hungerServices]);
  assert.match(planetaryDevelopmentDecisionReason(s, 'life-hunger-domain-start', { siteId: 'granary', mode: 'convert' }), /commitment/); assert.equal(planetaryDevelopmentDecisionReason(s, 'fleet-voyage', { siteId: 'granary' }), '');
  command(s, 'retire', { id: r.id }); assert.equal(JSON.stringify([s.regionalDevelopment, s.hungerDomains, s.hungerServices]), native); assert.equal(planetaryDevelopmentHarvestFactor(s, 'granary'), 1); assert.equal(planetaryDevelopmentHeldMaterial(s), 0);
});
test('mass departure needs exact paid voyages, voluntary people and support at both ends', () => {
  const s = fixture(), departed = departure(s); learn(s, 'experienced_mobility');
  const base = [departed, body(s, 'home', 'coast')];
  assert.match(planetaryDevelopmentQuote(s, 'planetary-development-undertake', { id: 'mass_departure', siteId: 'coast', contributors: base }, api).reason, /receiving/);
  const contributors = [...base, body(s, 'destination', 'lunar_refuge')]; command(s, 'undertake', { id: 'mass_departure', siteId: 'coast', contributors }); complete(s);
  assert.equal(planetaryDevelopmentEffects(s, 'coast').serviceDemandMultiplier, .95); assert.equal(planetaryDevelopmentEffects(s, 'lunar_refuge').serviceDemandMultiplier, .95); assert.equal(at(s, 'lunar_refuge').population, 0);
  s.settlements.cohorts[0].consent = 'forced'; assert.equal(planetaryDevelopmentEffects(s, 'coast').serviceDemandMultiplier, 1);
});
test('departure receipts survive transient history compaction without inventing arrival or resurrection', () => {
  const s = fixture(), r = departure(s), record = s.planetaryDevelopment.departures[0], v = s.fleet.vessels[0];
  assert.equal(planetaryDevelopmentRecordDeparture(s, v.id, record.eventId), false); s.fleet.history = [];
  assert.deepEqual(restore(s), s.planetaryDevelopment); assert.equal(record.arrivedAt, null); assert.equal(planetaryDevelopmentRecordArrival(s, v.id, 'made-up'), false);
  s.elapsed += 240; v.body.voyage = null; v.body.location = record.toId;
  const arrival = { id: `fleet-event-${++s.fleet.serial}`, kind: 'arrived', vesselId: v.id, time: s.elapsed, targetId: record.toId }; s.fleet.history.push(arrival);
  assert.equal(planetaryDevelopmentRecordArrival(s, v.id, arrival.id), true); assert.equal(planetaryDevelopmentSource(s, r).metrics.arrived, 1); assert.deepEqual(restore(s), s.planetaryDevelopment);
  v.body.built = false; v.lostAt = s.elapsed; s.settlements.cohorts[0].location = 'lost'; assert.equal(planetaryDevelopmentSource(s, r).available, false); assert.equal(record.people, 1000); assert.deepEqual(restore(s), s.planetaryDevelopment);
});
test('a selected destination, empty hull, coerced manifest or progressed voyage is not departure evidence', () => {
  for (const corrupt of [s => { s.fleet.vessels[0].body.voyage.progress = 1; }, s => { s.settlements.cohorts[0].consent = 'forced'; }, s => { s.fleet.vessels[0].body.passengers++; }]) {
    const s = fixture(); departure(s); const r = s.planetaryDevelopment.departures.pop(); corrupt(s); assert.equal(planetaryDevelopmentRecordDeparture(s, 'vessel-1', r.eventId), false);
  }
});
test('planetary body uses distinct actual body locations, native independent title and bounded domain capital', () => {
  const s = fixture(); metabolic(s); const contributors = [body(s, 'first', 'hollow'), body(s, 'second', 'marsh'), domain(s, 'front', 'coast', 'south_america', 'convert', .1), joint(s, 'shared', 'granary')];
  command(s, 'undertake', { id: 'planetary_body', siteId: 'hollow', contributors }); complete(s); assert.equal(planetaryDevelopmentEffects(s, 'hollow').organMaintenanceMultiplier, .95);
  s.civicPowers.joints[0].status = 'withdrawn'; assert.equal(planetaryDevelopmentEffects(s, 'hollow').organMaintenanceMultiplier, 1); assert.equal(s.regionalDevelopment.projects[0].paid.institution, 80);
});
test('territorial budget and missing real protection prevent fake tribute belt', () => {
  const s = fixture(); s.discoveries.push('experienced_coordination'); const d = domain(s, 'tribute', 'granary', 'asia', 'tribute');
  assert.match(planetaryDevelopmentQuote(s, 'planetary-development-undertake', { id: 'tribute_belt', siteId: 'granary', contributors: [d] }, api).reason, /charter/);
  s.hungerDomains.jobs[0].affectedArea = Infinity; assert.equal(planetaryDevelopmentSource(s, d).available, false);
});
test('later undertaking stages retain earlier commitments and use highest maintained benefit once', () => {
  const s = fixture(); s.discoveries.push('experienced_coordination'); const first = [domain(s, 'sea1', 'coast'), body(s, 'coast-body', 'coast'), vessel(s)];
  command(s, 'undertake', { id: 'ocean_network', siteId: 'coast', contributors: first }); complete(s);
  const more = [domain(s, 'sea2', 'abyss'), body(s, 'abyss-body', 'abyss'), vessel(s, 'vessel-2', 'abyss')], second = [...first, ...more];
  assert.equal(planetaryDevelopmentQuote(s, 'planetary-development-undertake', { id: 'ocean_network', siteId: 'abyss', contributors: more }, api).ok, false);
  command(s, 'undertake', { id: 'ocean_network', siteId: 'abyss', contributors: second }); complete(s); assert.equal(planetaryDevelopmentEffects(s, 'coast').transportMultiplier, 1.2);
  s.hungerDomains.jobs[1].effective = false; assert.equal(planetaryDevelopmentEffects(s, 'coast').transportMultiplier, 1.1);
});
test('strict restoration rejects tampered costs, completed flags, orphan work, duplicate slots and invented research', () => {
  const s = fixture(); metabolic(s); command(s, 'adapt', { id: 'patient_metabolism' });
  for (const mutate of [r => { r.receipts[0].paid = 0; }, r => { r.receipts[0].status = 'active'; }, r => { r.receipts[0].nativeId = 'p999999'; }, r => { r.receipts[0].evil = true; }, r => { r.receipts[0].contributors = [ref('domain', 'fake')]; }, r => { r.createdAt = s.elapsed + 1; }]) {
    const raw = structuredClone(s.planetaryDevelopment); mutate(raw); assert.throws(() => restorePlanetaryDevelopment(raw, s));
  }
  complete(s); assert.deepEqual(restore(s), s.planetaryDevelopment);
  const raw = structuredClone(s.planetaryDevelopment); raw.research = []; assert.throws(() => restorePlanetaryDevelopment(raw, s));
});
test('native hypothetical preview and rendering never spend, dispatch or mutate a live state', () => {
  const s = fixture(); metabolic(s); const before = JSON.stringify(s), q = planetaryDevelopmentQuote(s, 'planetary-development-adapt', { id: 'patient_metabolism' }, api);
  const c = planetaryDevelopmentCandidate(s, q.proposal); assert.equal(planetaryDevelopmentEffects(c, 'hollow').gatherMultiplier, .8);
  let calls = 0; planetaryDevelopmentView(s, { ...api, planetaryDevelopmentImpact: () => { calls++; throw new Error('recursive forecast'); }, start: () => { throw new Error('mutation'); } });
  assert.equal(calls, 0); assert.equal(JSON.stringify(s), before);
});

test('all ten developmental choices buy real native modifiers with explicit opposing costs', () => {
  for (const d of PLANETARY_ADAPTATIONS.filter(d => !d.unified)) {
    const s = fixture(), discovery = { metabolism: 'experienced_metabolism', resilience: 'experienced_resilience', coordination: 'experienced_coordination', compatibility: 'experienced_compatibility', mobility: 'experienced_mobility' }[d.axis];
    s.discoveries.push(discovery); const initial = at(s).biomass;
    command(s, 'adapt', { id: d.id }); complete(s);
    assert.equal(initial - at(s).biomass, d.cost, d.id); const effect = planetaryDevelopmentEffects(s, 'hollow');
    for (const [key, value] of Object.entries(d.effects)) assert.equal(effect[key], value, `${d.id}: ${key}`);
    assert.equal(effect.maintenance, d.upkeep); assert.ok(Object.values(d.effects).some(x => x < 1) || d.effects.organMaintenanceMultiplier > 1 || d.effects.serviceDemandMultiplier > 1);
  }
});
test('a supplied tribute belt provides actual defense only while its original protected exit works', () => {
  const s = fixture(); s.discoveries.push('experienced_coordination'); s.hungerSovereignty.government = 'dominion'; s.hungerSovereignty.strategy = 'cultivation';
  const source = at(s, 'granary'), receiver = at(s, 'metropolis'); source.population = 100000; source.administration = 'rule'; receiver.owner = 'cities';
  s.forces.occupations.push({ siteId: 'granary', actorId: 'player', previousOwner: 'cities', establishedAt: s.elapsed, resistance: 20 });
  s.forces.groups.push({ id: 'garrison', actorId: 'player', location: { kind: 'site', siteId: 'granary' }, capital: [80], biomass: 80, readiness: 1 });
  s.civicPowers.charters.push({ id: 'protection', siteId: 'granary', exitId: 'metropolis', status: 'active', funded: true, upkeepPaid: 10, setupPaid: 55, government: 'dominion', feeding: 'cultivation', members: ['player'], authority: { owner: null, civicId: 'cities', occupationAt: s.elapsed } });
  const contributors = [domain(s, 'tribute', 'granary', 'asia', 'tribute'), ref('charter', 'protection')], trust = s.campaign.factions.cities.relation;
  assert.equal(planetaryDevelopmentSource(s, contributors[1]).available, true);
  command(s, 'undertake', { id: 'tribute_belt', siteId: 'granary', contributors }); complete(s);
  assert.equal(planetaryDevelopmentEffects(s, 'granary').defenseMultiplier, 1.1); assert.equal(s.campaign.factions.cities.relation, trust);
  s.forces.groups[0].biomass = 0; assert.equal(planetaryDevelopmentEffects(s, 'granary').defenseMultiplier, 1); assert.equal(planetaryDevelopmentHarvestFactor(s, 'granary'), .8);
});
test('third ocean stage is still bounded, round-trips, and retires all dependent capital without native asset destruction', () => {
  const s = fixture(); joint(s, 'teaching', 'granary'); learn(s, 'experienced_coordination');
  const contributors = [];
  for (const [index, siteId] of ['coast', 'abyss', 'archipelago'].entries()) {
    contributors.push(domain(s, `domain-${index}`, siteId), body(s, `body-${index}`, siteId), vessel(s, `vessel-${index + 1}`, siteId));
    command(s, 'undertake', { id: 'ocean_network', siteId, contributors: [...contributors] }); complete(s);
    assert.equal(planetaryDevelopmentEffects(s, 'coast').transportMultiplier, [1.1, 1.2, 1.3][index]);
  }
  assert.deepEqual(restore(s), s.planetaryDevelopment); const cap = planetaryDevelopmentHeldMaterial(s), domains = JSON.stringify(s.hungerDomains), fleets = JSON.stringify(s.fleet);
  const withdrawal = planetaryDevelopmentQuote(s, 'planetary-development-retire', { id: s.planetaryDevelopment.receipts[0].id }, api); assert.equal(withdrawal.loss, cap); assert.equal(withdrawal.affectedIds.length, 3);
  command(s, 'retire', { id: s.planetaryDevelopment.receipts[0].id }); assert.equal(planetaryDevelopmentHeldMaterial(s), 0); assert.ok(s.stats.lost >= cap); assert.equal(JSON.stringify(s.hungerDomains), domains); assert.equal(JSON.stringify(s.fleet), fleets); assert.deepEqual(restore(s), s.planetaryDevelopment);
});
test('native body retirement preserves durable historical contributions while current stages stop', () => {
  const s = fixture(); joint(s, 'teaching', 'granary'); learn(s, 'experienced_coordination');
  const contributors = [domain(s, 'ocean', 'coast'), body(s, 'old-body', 'coast'), vessel(s)];
  command(s, 'undertake', { id: 'ocean_network', siteId: 'coast', contributors }); complete(s); s.lifeBody.layouts = [];
  assert.equal(planetaryDevelopmentEffects(s, 'coast').transportMultiplier, 1); assert.deepEqual(restore(s), s.planetaryDevelopment);
  s.lifeBody.jobs = []; assert.throws(() => restore(s), /malformed/, 'registered native sources must remain retained');
});
test('save validation rejects reordered stage ancestry, invented contributor metrics and fabricated complete stages', () => {
  const s = fixture(); joint(s, 'teaching', 'granary'); learn(s, 'experienced_coordination');
  const contributors = [domain(s, 'ocean', 'coast'), body(s, 'coast-body', 'coast'), vessel(s)];
  command(s, 'undertake', { id: 'ocean_network', siteId: 'coast', contributors }); complete(s);
  for (const mutate of [r => { r.receipts[0].previousId = r.receipts[0].id; }, r => { r.receipts[0].contributors[0].metrics.magic = 1; }, r => { r.receipts[0].targetId = 'ocean_network:3'; r.receipts[0].paid = 1500; }, r => { r.departures.push({ id: 'fake' }); }]) {
    const raw = structuredClone(s.planetaryDevelopment); mutate(raw); assert.throws(() => restorePlanetaryDevelopment(raw, s));
  }
});
test('explicit retirement previews remove the candidate effect without mutating installed state', () => {
  const s = fixture(); metabolic(s); command(s, 'adapt', { id: 'patient_metabolism' }); complete(s);
  const r = s.planetaryDevelopment.receipts[0], before = JSON.stringify(s), q = planetaryDevelopmentQuote(s, 'planetary-development-retire', { id: r.id }, api);
  const hypothetical = planetaryDevelopmentCandidate(s, q.proposal); assert.equal(planetaryDevelopmentEffects(hypothetical, 'hollow').gatherMultiplier, 1); assert.equal(JSON.stringify(s), before);
});


test('legacy omission cannot launder a new learned pattern or new funded job into an old save', () => {
  const s = fixture(); s.discoveries.push('experienced_metabolism');
  assert.throws(() => restorePlanetaryDevelopment(undefined, s), /Legacy/); s.discoveries.pop();
  s.projects.push({ id: 'p1', kind: 'planetary-adaptation', target: 'patient_metabolism' });
  assert.throws(() => restorePlanetaryDevelopment(undefined, s), /Legacy/);
});
