import { regionalDevelopmentView, regionalDevelopmentAction } from '../src/regional-development.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/engine.js';
import { EARTH_SITES, EARTH_DOMAINS } from '../src/earth-setting.js';
import { SITES } from '../src/content.js';
import { WORLD_SITES } from '../src/world-content.js';
import { createHungerBiosphere, hungerBiosphereRecordHarvest } from '../src/hunger-biosphere.js';
import { createLivingPlanet, restoreLivingPlanet, livingPlanetEffects, livingPlanetAvailableFeedstock,
  livingPlanetRecordHarvest, livingPlanetTick, livingPlanetPreflight, livingPlanetApply, livingPlanetAction,
  livingPlanetHeldMaterial, livingPlanetFreight, livingPlanetEvidence, livingPlanetView,
  livingPlanetBiomassDemand, livingPlanetServiceDemand } from '../src/living-planet.js';
import { LIVING_PLANET_TERMS as TERMS } from '../src/living-planet-content.js';
const at = (s, id) => s.sites.find(t => t.id === id);
const baseStock = id => [...SITES, ...WORLD_SITES].find(t => t.id === id).feedstock;
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, `${a} != ${b}`);
const base = (s, t) => ({ food: 1, water: 1, transport: 1, habitableSpace: Math.max(t.population, 1), shortage: 0 });
const api = { baseRegionalDevelopmentEffects: base };
function ready() {
  const s = createGame(); s.campaign.act = 4;
  for (const t of s.sites.filter(t => EARTH_SITES[t.id])) { t.discovered = true; t.owned = true; t.health = 1; t.biomass = 1000; t.reserve = 0; }
  for (const [id, bank] of Object.entries(s.campaign.factions)) {
    bank.treaty = true; bank.relation = 60; bank.biomass = 5000;
    s.governance.agreements.push({ id: `access-${id}`, kind: 'access', status: 'active', participants: [id], siteIds: s.sites.filter(t => t.owner === id).map(t => t.id) });
  }
  s.hungerBiosphere = createHungerBiosphere(s); s.livingPlanet = createLivingPlanet(s); return s;
}
function tick(s, seconds = 60, f = {}, extra = api) { s.elapsed += seconds; return livingPlanetTick(s, f, seconds, extra); }
function action(s, kind, payload, extra = {}) { const result = livingPlanetAction(s, `life-planet-${kind}`, payload, extra); assert.equal(result?.ok, true, result?.message); return result; }
const roundTrip = s => assert.deepEqual(restoreLivingPlanet(structuredClone(s.livingPlanet), s), s.livingPlanet);
const civicTotal = s => Object.values(s.campaign.factions).reduce((n, b) => n + b.biomass, 0) + livingPlanetHeldMaterial(s);

test('new state is only Earth functions and empty escrow, preserves every native material and population owner', () => {
  const s = ready(), old = structuredClone(s); delete old.livingPlanet;
  const created = createLivingPlanet(s); const after = structuredClone(s); delete after.livingPlanet; assert.deepEqual(after, old);
  assert.equal(Object.keys(created.regions).length, 24); assert.equal(Object.keys(created.domains).length, EARTH_DOMAINS.length);
  assert.equal(created.domains.ocean.pools.producers, 1); assert.equal(livingPlanetHeldMaterial(s), 0);
  const copy = structuredClone(s); livingPlanetView(s); livingPlanetEffects(s, 'forest'); livingPlanetAvailableFeedstock(s, 'forest'); livingPlanetEvidence(s, 'forest'); assert.deepEqual(s, copy);
  assert.deepEqual(livingPlanetEffects(s, 'pelagos'), { gatherMultiplier: 1, regenMultiplier: 1, industryMultiplier: 1, habitableSpaceMultiplier: 1, foodMultiplier: 1, waterMultiplier: 1, foodCoverageFloor: 0, nativeIntegrity: 1 });
  roundTrip(s);
});

test('harvesting policy changes actual available native stock and productive output without creating a new stock', () => {
  const s = ready(), t = at(s, 'forest'), biomass = t.biomass, feedstock = t.feedstock;
  action(s, 'policy', { siteId: t.id, policy: 'reserve' });
  near(livingPlanetAvailableFeedstock(s, t), feedstock - baseStock(t.id) * .4);
  near(livingPlanetAvailableFeedstock(s, t, baseStock(t.id) * .7), feedstock - baseStock(t.id) * .7);
  assert.equal(livingPlanetEffects(s, t).gatherMultiplier, .55);
  action(s, 'policy', { siteId: t.id, policy: 'strip' }); assert.equal(livingPlanetEffects(s, t).gatherMultiplier, 1.15);
  assert.equal(t.biomass, biomass); assert.equal(t.feedstock, feedstock);
  t.feedstock = 0; assert.equal(livingPlanetAvailableFeedstock(s, t), 0); roundTrip(s);
});

test('manual and actual allocated harvest produce food-web consequences while only native owner transfers material', () => {
  const s = ready(), id = 'marsh', t = at(s, id), harvest = baseStock(id) * .3, before = { stock: t.feedstock, biomass: t.biomass, population: t.population };
  t.feedstock -= harvest; t.biomass += harvest;
  livingPlanetRecordHarvest(s, id, harvest); hungerBiosphereRecordHarvest(s, id, harvest);
  tick(s);
  const r = s.livingPlanet.regions[id], e = livingPlanetEffects(s, id);
  near(r.harvested, harvest); assert.ok(r.pools.animals < r.pools.producers); assert.ok(e.gatherMultiplier < 1); assert.ok(e.regenMultiplier < 1); assert.ok(e.industryMultiplier < 1);
  near(t.feedstock, before.stock - harvest); near(t.biomass, before.biomass + harvest); assert.equal(t.population, before.population);
  const snapshot = structuredClone(s.livingPlanet); livingPlanetTick(s, { siteRates: { [id]: { gather: 100 } } }, 60, api); assert.deepEqual(s.livingPlanet, snapshot);
  roundTrip(s);
});

test('surplus policy protects animal and producer functions; full destructive replacement cannot be healed', () => {
  const a = ready(), b = ready(), id = 'forest', f = { siteRates: { [id]: { gather: baseStock(id) * .2 / 60, regen: 0 } } };
  action(a, 'policy', { siteId: id, policy: 'reserve' }); action(b, 'policy', { siteId: id, policy: 'strip' });
  tick(a, 60, f); tick(b, 60, f);
  assert.ok(a.livingPlanet.regions[id].pools.animals > b.livingPlanet.regions[id].pools.animals);
  b.hungerSwarm.territories.push({ siteId: id, converted: 1, convertedStock: baseStock(id), consumedStock: baseStock(id), harvestStock: 0 });
  tick(b, 600, { siteRates: { [id]: { regen: 1000 } } });
  assert.equal(livingPlanetEvidence(b, id).nativeIntegrity, 0); assert.equal(b.livingPlanet.regions[id].pools.producers, 0);
  assert.equal(livingPlanetEvidence(b, id).irreversibleLoss, 1); roundTrip(a); roundTrip(b);
});

test('one coarse interval and many smaller ticks have the same deterministic receipts and stores', () => {
  const a = ready(), b = ready(), f = { siteRates: { forest: { gather: 5, regen: 2 } } };
  tick(a, 180, f); for (let i = 0; i < 720; i++) tick(b, .25, f);
  assert.deepEqual(a.livingPlanet, b.livingPlanet); roundTrip(a);
  const before = structuredClone(a.livingPlanet); a.ending = { id: 'done' }; tick(a); assert.deepEqual(a.livingPlanet, before);
});

test('coarse tick is bounded and leaves explicit catch-up debt without silently discarding time', () => {
  const s = ready(); s.elapsed = 5000;
  const result = livingPlanetTick(s, {}, 5000, api); assert.equal(result.processed, 3840); assert.equal(result.pending, 1160); assert.equal(s.livingPlanet.days, 64);
  const again = livingPlanetTick(s, {}, 1160, api); assert.equal(again.processed, 1160); near(s.livingPlanet.lastTickAt, s.elapsed); roundTrip(s);
});

test('care requires actual paid setup, shared upkeep and service; no free restoration or biomass credit', () => {
  const a = ready(), id = 'marsh'; a.livingPlanet.regions[id].pools.producers = .4;
  action(a, 'care', { siteId: id, enabled: true }); assert.equal(at(a, id).biomass, 970);
  assert.equal(livingPlanetBiomassDemand(a, id), .02); assert.equal(livingPlanetServiceDemand(a, id), 1);
  const b = structuredClone(a);
  tick(a, 60, { siteRates: { [id]: { service: 1, maintenanceFactor: 1, livingPlanetUpkeep: 0 } } });
  at(b, id).biomass -= 1.2; b.stats.spent += 1.2; // Native allocator owns this payment.
  tick(b, 60, { siteRates: { [id]: { service: 1, maintenanceFactor: 1, livingPlanetUpkeep: .02 } } });
  assert.ok(b.livingPlanet.regions[id].pools.producers > a.livingPlanet.regions[id].pools.producers);
  near(b.livingPlanet.regions[id].care.upkeepPaid, 1.2); near(at(b, id).biomass, 968.8);
  action(b, 'care', { siteId: id, enabled: false }); assert.equal(livingPlanetBiomassDemand(b, id), 0); roundTrip(a); roundTrip(b);
});

test('provision escrow conserves real civic material, respects protected floors and cannot fund alien organs', () => {
  const s = ready(), total = civicTotal(s), siteMass = at(s, 'city').biomass, beforeSpent = s.campaign.factions.cities.spent;
  action(s, 'provision', { siteId: 'city', amount: 100 });
  near(s.campaign.factions.cities.biomass, 4900); near(livingPlanetHeldMaterial(s), 100); near(civicTotal(s), total);
  assert.equal(at(s, 'city').biomass, siteMass); assert.equal(s.campaign.factions.cities.spent, beforeSpent);
  const blocked = livingPlanetPreflight(s, 'life-planet-provision', { siteId: 'city', amount: 4800 }); assert.equal(blocked.ok, false);
  const floorBlocked = livingPlanetPreflight(s, 'life-planet-provision', { siteId: 'city', amount: 4800 }, { hungerPathsTreasuryFloor: () => 300 }); assert.equal(floorBlocked.ok, false);
  const before = structuredClone(s); s.forces.occupations.push({ siteId: 'city', actorId: 'player' });
  assert.equal(livingPlanetPreflight(s, 'life-planet-provision', { siteId: 'city', amount: 1 }).ok, false);
  s.forces.occupations = before.forces.occupations; roundTrip(s);
});

test('actual provision use covers only paid material shortfall and records independent enduring shortage, never births or deaths', () => {
  const s = ready(); action(s, 'provision', { siteId: 'city', amount: 100 });
  const total = civicTotal(s), pop = at(s, 'city').population, bankSpent = s.campaign.factions.cities.spent;
  tick(s, 60, {}, { baseRegionalDevelopmentEffects: (s, t) => ({ ...base(s, t), food: t.id === 'city' ? .5 : 1 }) });
  const c = s.livingPlanet.settlements.city, evidence = livingPlanetEvidence(s, 'city');
  near(c.provisionSpent, 54); near(c.provisionStock, 46); near(civicTotal(s), total - 54); near(s.campaign.factions.cities.spent, bankSpent + 54);
  near(evidence.lastCycle.foodCoverage, 1); assert.equal(evidence.lastCycle.id, 'planet-day-1:city'); assert.equal(at(s, 'city').population, pop);
  tick(s, 120, {}, { baseRegionalDevelopmentEffects: (s, t) => ({ ...base(s, t), food: t.id === 'city' ? 0 : 1 }) });
  assert.equal(c.provisionStock, 0); assert.ok(c.shortageDays > 1); assert.equal(at(s, 'city').population, pop); roundTrip(s);
});

test('stale or modified paid quotes are rejected atomically, and native actor spending cannot double-spend escrow', () => {
  const s = ready(); const q = livingPlanetPreflight(s, 'life-planet-provision', { siteId: 'city', amount: 100 }).quote;
  s.campaign.factions.cities.biomass -= 10; const before = structuredClone(s);
  assert.equal(livingPlanetApply(s, q).ok, false); assert.deepEqual(s, before);
  const current = livingPlanetPreflight(s, 'life-planet-provision', { siteId: 'city', amount: 100 }).quote; current.civicCost = 0;
  assert.equal(livingPlanetApply(s, current).ok, false); assert.deepEqual(s, before);
  action(s, 'provision', { siteId: 'city', amount: 100 });
  s.campaign.factions.cities.biomass = 0; assert.equal(livingPlanetHeldMaterial(s), 100); roundTrip(s);
});

test('trade removes a real source store, pays setup and uses the shared edge budget over time exactly once', () => {
  const s = ready(); action(s, 'provision', { siteId: 'granary', amount: 100 }); const total = civicTotal(s);
  action(s, 'trade', { siteId: 'granary', targetId: 'metropolis', amount: 20 });
  assert.equal(s.livingPlanet.settlements.granary.provisionStock, 80); assert.equal(s.livingPlanet.settlements.metropolis.provisionStock, 0);
  near(livingPlanetHeldMaterial(s), 100); near(civicTotal(s), total); near(at(s, 'granary').biomass, 998);
  const rates = { granary: { maintenanceFactor: 1 }, metropolis: { maintenanceFactor: 1 } };
  const budgets = new Map([['granary:metropolis', .75]]), frozen = structuredClone(s);
  const moves = livingPlanetFreight(s, budgets, () => 99, rates, .25); near(moves[0].amount, .1875); near(budgets.get('granary:metropolis'), 0); assert.deepEqual(s, frozen);
  tick(s, .25, { siteRates: rates, livingPlanetFreight: moves });
  near(s.livingPlanet.settlements.metropolis.provisionStock, .1875); near(livingPlanetHeldMaterial(s), 100);
  const once = structuredClone(s.livingPlanet); livingPlanetTick(s, { livingPlanetFreight: moves }, .25, api); assert.deepEqual(s.livingPlanet, once);
  for (let i = 0; i < 40; i++) { const next = livingPlanetFreight(s, new Map(), () => 2, rates, .25); tick(s, .25, { siteRates: rates, livingPlanetFreight: next }); }
  near(s.livingPlanet.settlements.metropolis.provisionStock, 20); assert.equal(s.livingPlanet.shipments[0].held, 0); roundTrip(s);
});

test('blocked/changed authority cannot reroute civic freight or spend a former civic owner store', () => {
  const s = ready(); action(s, 'provision', { siteId: 'granary', amount: 100 }); action(s, 'trade', { siteId: 'granary', targetId: 'metropolis', amount: 20 });
  at(s, 'metropolis').owner = 'combine'; const before = livingPlanetHeldMaterial(s);
  assert.deepEqual(livingPlanetFreight(s, new Map(), () => 100, { granary: { maintenanceFactor: 1 }, metropolis: { maintenanceFactor: 1 } }), []);
  tick(s); near(livingPlanetHeldMaterial(s), before); assert.equal(s.livingPlanet.shipments[0].held, 20);
  at(s, 'granary').owner = 'renewal'; tick(s, 60, {}, { baseRegionalDevelopmentEffects: (s, t) => ({ ...base(s, t), food: 0 }) });
  assert.equal(s.livingPlanet.settlements.granary.provisionStock, 80); roundTrip(s);
});

test('plans reference existing paid alternatives without constructing anything or creating independence', () => {
  const s = ready(), before = structuredClone(s.regionalDevelopment), bank = civicTotal(s);
  action(s, 'plan', { siteId: 'metropolis', projectId: 'civic_catchments' }, { regionalDevelopmentView, command: regionalDevelopmentAction });
  assert.deepEqual(s.regionalDevelopment, before); assert.equal(civicTotal(s), bank);
  const row = livingPlanetView(s).regions.find(r => r.siteId === 'metropolis'); assert.equal(row.alternatives.find(r => r.id === 'civic_catchments').status, 'planned');
  assert.equal(row.alternatives.find(r => r.id === 'civic_catchments').effective, false); roundTrip(s);
});

test('marine domain reads its separate actual stock ledger and cannot invent population or damage elsewhere', () => {
  const s = ready(), d = s.hungerDomains.domains.ocean; d.surveyedAt = 0;
  const beforeSites = structuredClone(s.sites); d.stock -= d.initialStock * .2; d.consumedArea += EARTH_DOMAINS.find(d => d.id === 'ocean').areaKm2 * .2;
  tick(s);
  assert.ok(s.livingPlanet.domains.ocean.pools.animals < .8); assert.equal(s.livingPlanet.domains.africa.harvested, 0);
  assert.deepEqual(s.sites, beforeSites); const view = livingPlanetView(s).domains.find(d => d.id === 'ocean'); assert.equal(view.population, 0); assert.equal(view.actualStock, d.stock); roundTrip(s);
});

test('ordinary views respect fog, verified actors can read only explicitly requested local evidence', () => {
  const s = ready(); at(s, 'forest').discovered = false; s.livingPlanet.regions.forest.pools.animals = .1;
  assert.equal(livingPlanetEvidence(s, 'forest'), null); assert.equal(livingPlanetView(s).regions.some(r => r.siteId === 'forest'), false);
  assert.equal(livingPlanetEvidence(s, 'forest', { actorId: 'renewal' }).pools.animals, .1);
  assert.equal(livingPlanetEvidence(s, 'pelagos', { actorId: 'renewal' }), null);
});

test('legacy state starts now with extant scars, no retrospective shortages, funded work or free provisions', () => {
  const s = ready(); s.elapsed = 3000; s.mobility.stripped.forest = { consumed: baseStock('forest') * .5, lostStock: 0 };
  const before = structuredClone(s); const restored = restoreLivingPlanet(undefined, s); assert.deepEqual(s, before);
  assert.equal(restored.lastTickAt, 3000); assert.equal(restored.days, 0); assert.equal(restored.history.length, 0);
  assert.equal(restored.regions.forest.pools.producers, .5); assert.equal(restored.settlements.forest.shortageDays, 0); assert.equal(restored.settlements.forest.provisionStock, 0);
  s.livingPlanet = restored; roundTrip(s);
});

test('native save validator rejects invented stock, malformed pools, receipts, clocks, routes and extra fields', () => {
  const s = ready(); action(s, 'provision', { siteId: 'city', amount: 100 }); tick(s); roundTrip(s);
  const mutations = [x => x.extra = true, x => x.version = 3, x => x.days = 3, x => x.dayProgress = 60,
    x => x.regions.forest.pools.producers = NaN, x => x.regions.forest.pools.animals = 2,
    x => x.regions.forest.policy = 'free-food', x => x.regions.forest.care.enabled = true,
    x => x.settlements.city.provisionStock += 10, x => x.settlements.city.civicId = 'nobody',
    x => x.settlements.city.lastCycle.foodNeedKg = 1, x => x.settlements.city.lastCycle.id = 'planet-day-999:city',
    x => x.settlements.city.lastCycle.shortage = .5, x => x.settlements.city.lastCycle.serviceFraction = 1, x => x.settlements.city.lastCycle.maintenancePaid = 1, x => x.settlements.city.imported += 1,
    x => x.domains.ocean.observedWithdrawal += 1, x => delete x.domains.ocean,
    x => x.history[0].kind = 'free-food', x => x.history[0].at = s.elapsed + 1];
  for (const change of mutations) { const raw = structuredClone(s.livingPlanet); change(raw); assert.throws(() => restoreLivingPlanet(raw, s)); }
});

test('first adult tick after skipped microbial time never replays old time or duplicate receipts', () => {
  const s = ready(); s.elapsed = 600;
  livingPlanetTick(s, { siteRates: { marsh: { gather: 4 } } }, .25, api);
  near(s.livingPlanet.lastTickAt, 600); near(s.livingPlanet.skippedSeconds, 599.75); near(s.livingPlanet.regions.marsh.pending.gathered, 1);
  const before = structuredClone(s.livingPlanet); livingPlanetTick(s, { siteRates: { marsh: { gather: 4 } } }, .25, api); assert.deepEqual(s.livingPlanet, before);
  tick(s, 59.75, { siteRates: { marsh: { gather: 4 } } }); assert.equal(s.livingPlanet.days, 1); near(s.livingPlanet.regions.marsh.harvested, 240); roundTrip(s);
});


test('issued food provides only a bounded paid coverage lease, with no stale native production or permanent free support', () => {
  const s = ready(); action(s, 'provision', { siteId: 'city', amount: 54 });
  const half = (s, t) => ({ ...base(s, t), food: t.id === 'city' ? .5 : 1 });
  tick(s, 60, {}, { baseRegionalDevelopmentEffects: half });
  near(livingPlanetEffects(s, 'city', { food: .5 }).foodCoverageFloor, 1);
  near(livingPlanetEffects(s, 'city', { food: 0 }).foodCoverageFloor, .5);
  assert.equal(s.livingPlanet.settlements.city.provisionStock, 0);
  at(s, 'city').population *= 2; near(livingPlanetEffects(s, 'city', { food: 0 }).foodCoverageFloor, .25);
  at(s, 'city').owner = 'combine'; assert.equal(livingPlanetEffects(s, 'city', { food: 0 }).foodCoverageFloor, 0);
  at(s, 'city').owner = 'cities'; tick(s, 60, {}, { baseRegionalDevelopmentEffects: half });
  assert.equal(livingPlanetEffects(s, 'city', { food: 0 }).foodCoverageFloor, 0); roundTrip(s);
  const raw = structuredClone(s.livingPlanet); raw.settlements.city.lastCycle.coverageUntil += 60; assert.throws(() => restoreLivingPlanet(raw, s));
});


test('saved pending or completed care cannot claim an unpaid service fraction', () => {
  const s = ready(); action(s, 'care', { siteId: 'marsh', enabled: true }); tick(s, 10, { siteRates: { marsh: { service: 1, maintenanceFactor: 1 } } });
  const raw = structuredClone(s.livingPlanet); raw.regions.marsh.pending.serviceSeconds = 10; assert.throws(() => restoreLivingPlanet(raw, s));
  const unpaid = ready(); tick(unpaid, 60, {}, { baseRegionalDevelopmentEffects: (s, t) => ({ ...base(s, t), food: .5 }) });
  const forged = structuredClone(unpaid.livingPlanet); forged.settlements.city.lastCycle.foodCoverage = 1; forged.settlements.city.lastCycle.shortage = 0; assert.throws(() => restoreLivingPlanet(forged, unpaid));
});
