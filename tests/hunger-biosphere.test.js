import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/engine.js';
import { SITES } from '../src/content.js';
import { WORLD_SITES } from '../src/world-content.js';
import { EARTH_SITES, EARTH_DOMAINS } from '../src/earth-setting.js';
import { createHungerBiosphere, restoreHungerBiosphere, hungerBiosphereAction, hungerBiosphereTick,
  hungerBiosphereView, hungerBiosphereEffects, hungerBiosphereEvidence, hungerBiosphereHistory,
  hungerBiosphereRecordHarvest, HUNGER_BIOSPHERE_HISTORY_LIMIT, surveyHungerBiosphereDomain, recordDomainChange, hungerBiosphereDomainView } from '../src/hunger-biosphere.js';
import { hungerBiospherePanel } from '../src/hunger-biosphere-ui.js';
const defs = [...SITES, ...WORLD_SITES];
const at = (s, id) => s.sites.find(x => x.id === id);
const stock = id => defs.find(d => d.id === id).feedstock;
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, `${a} != ${b}`);
function ready() { const s = createGame(); s.campaign.act = 4; for (const site of s.sites) if (site.act !== 5) site.discovered = true; s.hungerBiosphere = createHungerBiosphere(s); return s; }
function tick(s, dt = 1, rates = {}, api = {}) { s.elapsed += dt; hungerBiosphereTick(s, { siteRates: rates }, dt, api); }
const roundTrip = s => assert.deepEqual(restoreHungerBiosphere(structuredClone(s.hungerBiosphere), s), s.hungerBiosphere);

test('biosphere is a pure ecological budget, with explicit disjoint administrative and contact-ground scope', () => {
  const s = ready(), before = structuredClone(s), v = hungerBiosphereView(s);
  assert.deepEqual(s, before); assert.equal(v.regions.length, 24);
  near(v.earth.localFootprintAreaKm2, Object.values(EARTH_SITES).reduce((n, d) => n + d.operationalAreaKm2, 0));
  near(v.earth.nativeAreaKm2 + v.earth.alienAreaKm2 + v.earth.barrenAreaKm2, v.earth.surveyedAreaKm2);
  near(v.earth.localFootprintLandFraction,Object.values(EARTH_SITES).filter(d=>d.terrestrial).reduce((n,d)=>n+d.operationalAreaKm2,0)/149000000); assert.equal(v.earth.representedLandAreaKm2, 149000000); assert.equal(v.earth.representedAreaKm2, 510000000); near(v.earth.unsurveyedRepresentedAreaKm2,EARTH_DOMAINS.reduce((n,d)=>n+d.areaKm2,0));
  assert.match(v.earth.scope, /explicit, disjoint geographic scopes/); assert.equal(v.earth.nativeIntegrity, 1);
  for (const row of v.regions) { near(row.nativeFraction + row.alienFraction + row.barrenFraction, 1); assert.equal(row.nativeIntegrity, 1); }
  roundTrip(s);
});

test('view does not leak hidden catchment condition, but verified local actor observation can read it', () => {
  const s = ready(); at(s, 'forest').discovered = false; s.mobility.stripped.forest = { consumed: stock('forest'), lostStock: 0, yielded: 0 };
  const v = hungerBiosphereView(s); assert.equal(v.regions.some(r => r.siteId === 'forest'), false);
  near(v.earth.unsurveyedRepresentedAreaKm2, EARTH_DOMAINS.reduce((n, d) => n + d.areaKm2, 0) + EARTH_SITES.forest.operationalAreaKm2);
  assert.equal(hungerBiosphereEvidence(s, 'forest'), null);
  assert.equal(hungerBiosphereEvidence(s, 'forest', { actorId: 'renewal' }).severity, 1);
  assert.equal(hungerBiosphereEvidence(s, 'pelagos', { includeUndiscovered: true }), null);
});

test('real ordinary harvesting injures local habitat; forecast views and time with no harvesting do not invent damage', () => {
  const s = ready(), id = 'marsh', before = structuredClone(s), start = hungerBiosphereEvidence(s, id);
  hungerBiosphereView(s); hungerBiosphereEffects(s, id); assert.deepEqual(s, before);
  tick(s, 20); assert.equal(hungerBiosphereEvidence(s, id).nativeIntegrity, start.nativeIntegrity);
  tick(s, 100, { [id]: { gather: 4, regen: 0 } });
  const v = hungerBiosphereEvidence(s, id); near(v.harvestedStock, 400); assert.ok(v.nativeIntegrity < 1);
  assert.ok(hungerBiosphereEffects(s, id).gatherMultiplier < 1); assert.ok(hungerBiosphereEffects(s, id).regenMultiplier < 1);
  assert.equal(at(s, id).feedstock, at(before, id).feedstock); assert.equal(at(s, id).biomass, at(before, id).biomass);
  assert.equal(at(s, id).population, at(before, id).population); roundTrip(s);
});

test('sustainable actual gathering produces no new injury and spare regeneration recovers only reversible loss', () => {
  const s = ready(), id = 'marsh'; tick(s, 100, { [id]: { gather: 4, regen: 4 } });
  assert.equal(hungerBiosphereEvidence(s, id).nativeIntegrity, 1);
  tick(s, 100, { [id]: { gather: 4, regen: 0 } }); const low = hungerBiosphereEvidence(s, id).nativeIntegrity;
  tick(s, 100, { [id]: { gather: 0, regen: 4 } }); assert.ok(hungerBiosphereEvidence(s, id).nativeIntegrity > low);
  assert.equal(hungerBiosphereEvidence(s, id).nativeIntegrity, 1); roundTrip(s);
});

test('successful manual gather records only its real withdrawal and duplicate allocator ticks are inert', () => {
  const s = ready(); hungerBiosphereRecordHarvest(s, 'marsh', 3); near(s.hungerBiosphere.regions.marsh.harvestedStock, 3);
  tick(s, 1, { marsh: { gather: 2, regen: 0 } }); const before = structuredClone(s.hungerBiosphere);
  hungerBiosphereTick(s, { siteRates: { marsh: { gather: 2 } } }, 1); assert.deepEqual(s.hungerBiosphere, before);
  hungerBiosphereRecordHarvest(s, 'pelagos', 100); hungerBiosphereRecordHarvest(s, 'marsh', NaN); assert.deepEqual(s.hungerBiosphere, before); roundTrip(s);
});

test('mobility scars and authoritative regional ecological damage are not applied twice to regeneration', () => {
  const s = ready(), id = 'marsh'; s.mobility.stripped[id] = { consumed: stock(id) * .25, lostStock: 0, yielded: 0 };
  tick(s); let effect = hungerBiosphereEffects(s, id); near(effect.regenMultiplier, 1); near(effect.gatherMultiplier, 1);
  near(hungerBiosphereEvidence(s, id).nativeIntegrity, .75);
  s.regionalDevelopment.regions[id].ecology = .8; tick(s); effect = hungerBiosphereEffects(s, id);
  near(effect.regenMultiplier, 1); near(hungerBiosphereEvidence(s, id).nativeIntegrity, .6);
  const frozen = structuredClone(s.hungerBiosphere); tick(s); near(hungerBiosphereEvidence(s, id).nativeIntegrity, .6);
  assert.equal(s.hungerBiosphere.history.length, frozen.history.length); roundTrip(s);
});

test('strip and dominion consumption are separate real withdrawals; repair cannot erase either scar', () => {
  const s = ready(), id = 'forest'; s.mobility.stripped[id] = { consumed: stock(id) * .2, lostStock: stock(id) * .1, yielded: 0 };
  s.dominion.regions[id] = { consumed: stock(id) * .2 }; tick(s);
  const v = hungerBiosphereEvidence(s, id); near(v.destructiveStock, stock(id) * .5); near(v.permanentLoss, .5); near(v.nativeIntegrity, .5);
  s.regionalDevelopment.regions[id].ecology = .4; tick(s); const diversity = hungerBiosphereEvidence(s, id).biodiversityLoss;
  s.regionalDevelopment.regions[id].ecology = 1; tick(s, 1000, { [id]: { gather: 0, regen: 100 } }, { hungerServicesEffects: () => ({ nativeRecoveryRate: .001 }) });
  near(hungerBiosphereEvidence(s, id).nativeIntegrity, .5); assert.ok(hungerBiosphereEvidence(s, id).biodiversityLoss >= diversity); roundTrip(s);
});

test('alien conversion has its own area and is not counted as both barren harvest and conversion', () => {
  const s = ready(), id = 'forest'; s.hungerSwarm = { territories: [{ siteId: id, converted: .4, consumedStock: stock(id) * .4, convertedStock: stock(id) * .4, harvestStock: 0 }] };
  tick(s); const v = hungerBiosphereEvidence(s, id); near(v.alienFraction, .4); near(v.nativeFraction, EARTH_SITES[id].nativeFraction - .4);
  assert.equal(v.destructiveStock, 0); near(v.convertedStock, stock(id) * .4); near(v.nativeFraction + v.alienFraction + v.barrenFraction, 1);
  assert.equal(v.cause, 'alien-conversion'); assert.ok(hungerBiosphereHistory(s).some(h => /replaced by alien/.test(h.text))); roundTrip(s);
});

test('swarm harvest/converted split works for array and keyed receipts, including conservative legacy split', () => {
  for (const keyed of [false, true]) {
    const s = ready(), id = 'marsh', t = { siteId: id, converted: .2, consumedStock: stock(id) * .5 };
    s.hungerSwarm = { territories: keyed ? { [id]: t } : [t] }; tick(s);
    const v = hungerBiosphereEvidence(s, id); near(v.destructiveStock, stock(id) * .3); near(v.convertedStock, stock(id) * .2); roundTrip(s);
  }
});

test('conversion and barrenness are distinct living states, and full conversion never grants material or kills population itself', () => {
  const s = ready(), id = 'metropolis', city = at(s, id), before = { biomass: city.biomass, feedstock: city.feedstock, population: city.population };
  s.hungerSwarm = { territories: [{ siteId: id, converted: 1, consumedStock: stock(id), convertedStock: stock(id), harvestStock: 0 }] };
  tick(s); const v = hungerBiosphereView(s).regions.find(r => r.siteId === id);
  near(v.nativeFraction, 0); near(v.alienFraction, 1); near(v.barrenFraction, 0); assert.ok(v.affectedPeople > 0);
  assert.deepEqual({ biomass: city.biomass, feedstock: city.feedstock, population: city.population }, before);
  near(v.effects.regenMultiplier, 0); assert.ok(v.effects.nativeSupportMultiplier <= .15); roundTrip(s);
});

test('site ruin is an actual permanent scar, not a repeatedly charged injury or a population rewrite', () => {
  const s = ready(), id = 'city', population = at(s, id).population; at(s, id).ruined = true; tick(s);
  near(hungerBiosphereEvidence(s, id).permanentLoss, .2); tick(s); near(hungerBiosphereEvidence(s, id).permanentLoss, .2);
  at(s, id).ruined = false; tick(s); near(hungerBiosphereEvidence(s, id).permanentLoss, .2); assert.equal(at(s, id).population, population);
  at(s, id).ruined = true; tick(s); near(hungerBiosphereEvidence(s, id).permanentLoss, .4); roundTrip(s);
});

test('paid regional repair and actually maintained treatment recover reversible injury, never provide free spending stock', () => {
  const s = ready(), id = 'marsh'; tick(s, 500, { [id]: { gather: 4, regen: 0 } }); const r = s.hungerBiosphere.regions[id];
  const low = r.recoverableLoss, before = at(s, id).biomass;
  tick(s, 100, {}, { hungerServicesEffects: () => ({ nativeRecoveryRate: .0002 }) }); near(r.recoverableLoss, low - .02);
  s.regionalDevelopment.regions[id].ecology = .5; tick(s); const damaged = r.recoverableLoss;
  s.regionalDevelopment.regions[id].ecology = .62; tick(s); near(r.recoverableLoss, Math.max(0, damaged - .12));
  assert.equal(at(s, id).biomass, before); assert.ok(r.recovered > 0); roundTrip(s);
});

test('missing legacy schema reads actual extant scars without replaying history, forging past harvest, or changing old population', () => {
  const s = ready(), id = 'forest'; s.elapsed = 3000; s.mobility.stripped[id] = { consumed: 12000, lostStock: 3000, yielded: 9600 };
  const before = structuredClone(s); const migrated = restoreHungerBiosphere(undefined, s);
  assert.deepEqual(s, before); assert.equal(migrated.history.length, 0); assert.equal(migrated.regions[id].harvestedStock, 0);
  assert.equal(migrated.lastTickAt, s.elapsed); s.hungerBiosphere = migrated; tick(s); assert.equal(s.hungerBiosphere.history.length, 0); roundTrip(s);
});

test('earth statistics weight actual represented areas, not location counts, and do not invent damage elsewhere', () => {
  const s = ready(), baseline = hungerBiosphereView(s).earth;
  s.mobility.stripped.hollow = { consumed: stock('hollow'), lostStock: 0, yielded: 0 }; tick(s);
  let earth = hungerBiosphereView(s).earth; near(earth.nativeAreaLostKm2, EARTH_SITES.hollow.areaKm2 * EARTH_SITES.hollow.nativeFraction);
  assert.ok(earth.nativeIntegrity > .9999); assert.equal(earth.unmodeledLandAreaKm2, baseline.unmodeledLandAreaKm2);
  s.mobility.stripped.forest = { consumed: stock('forest'), lostStock: 0, yielded: 0 }; tick(s); earth = hungerBiosphereView(s).earth;
  near(earth.nativeAreaLostKm2,EARTH_SITES.hollow.areaKm2*EARTH_SITES.hollow.nativeFraction+EARTH_SITES.forest.operationalAreaKm2*EARTH_SITES.forest.nativeFraction); assert.ok(earth.nativeIntegrity > .997); roundTrip(s);
});

test('save schema rejects extra keys, invalid bounds, forged receipt observations and malformed history', () => {
  const s = ready(); s.mobility.stripped.marsh = { consumed: stock('marsh') * .5, lostStock: 0, yielded: 0 }; tick(s); roundTrip(s);
  const mutations = [x => x.extra = true, x => x.version = 2, x => x.lastTickAt = s.elapsed + 1,
    x => delete x.regions.marsh, x => x.regions.moon = {}, x => x.regions.marsh.extra = 0,
    x => x.regions.marsh.recoverableLoss = -1, x => x.regions.marsh.overharvestScar = Infinity,
    x => x.regions.marsh.biodiversityLoss = 2, x => x.regions.marsh.observed.converted = .5,
    x => x.regions.marsh.observed.stripped += 1, x => x.regions.marsh.notifiedLoss = 1.5,
    x => x.history[0].siteId = 'pelagos', x => x.history[0].kind = 'free-biomass',
    x => x.history[0].id = 'biosphere-999', x => x.history[0].at = s.elapsed + 1,
    x => x.history[0].amount = NaN, x => x.history.push(structuredClone(x.history[0])),
    x => x.history = Array(HUNGER_BIOSPHERE_HISTORY_LIMIT + 1).fill(x.history[0])];
  for (const change of mutations) { const raw = structuredClone(s.hungerBiosphere); change(raw); assert.throws(() => restoreHungerBiosphere(raw, s)); }
});

test('read-only recovery assessment and panel expose precise ecological limits without a free reset action', () => {
  const s = ready(); s.selectedSite = 'marsh'; const before = structuredClone(s);
  const result = hungerBiosphereAction(s, 'life-hunger-ecology-assess'); assert.equal(result.ok, true); assert.match(result.message, /no tracked reversible/); assert.deepEqual(s, before);
  assert.equal(hungerBiosphereAction(s, 'other-action'), null);
  assert.equal(hungerBiosphereAction(s, 'life-hunger-ecology-restore').ok, false);
  const escape = x => String(x).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
  at(s, 'marsh').name = '<script>bad</script>';
  const html = hungerBiospherePanel(s, { hungerBiosphere: hungerBiosphereView(s) }, { escape, num: x => String(x), actionButton: (label, action) => `<button data-action="${action}">${label}</button>` });
  assert.match(html, /life-hunger-ecology-assess/); assert.match(html, /not a count of species extinct worldwide/); assert.match(html, /Unsurveyed planetary budget/);
  assert.doesNotMatch(html, /<script>/); assert.match(html, /biosphere-native/); assert.match(html, /biosphere-alien/);
});


test('late planetary domains require separate explicit surveys and cannot be consumed by emptying their gateway', () => {
  const s = ready(), d = EARTH_DOMAINS.find(d => d.id === 'africa');
  let v = hungerBiosphereDomainView(s, d.id); assert.equal(v.surveyed, false); assert.equal(v.nativeAreaKm2, null);
  assert.equal(recordDomainChange(s, d.id, { consumedArea: 100 }).ok, false);
  s.mobility.stripped.forest = { consumed: stock('forest'), lostStock: 0, yielded: 0 }; tick(s);
  assert.deepEqual(s.hungerBiosphere.domains[d.id], { surveyedAt: null, consumedArea: 0, convertedArea: 0, lastChangedAt: null });
  const start = s.hungerBiosphere.history.length; assert.equal(surveyHungerBiosphereDomain(s, d.id).ok, true);
  assert.equal(surveyHungerBiosphereDomain(s, d.id).changed, false); assert.equal(s.hungerBiosphere.history.length, start + 1);
  v = hungerBiosphereDomainView(s, d.id); assert.equal(v.nativeIntegrity, 1); assert.equal(v.unaffectedAreaKm2, d.areaKm2);
  s.campaign.act = 3; assert.equal(surveyHungerBiosphereDomain(s, 'europe').ok, false); s.campaign.act = 4; roundTrip(s);
});

test('paid domain operation hook records only explicit disjoint finite surface, conserving all non-ecological state', () => {
  const s = ready(), id = 'asia', d = EARTH_DOMAINS.find(d => d.id === id); surveyHungerBiosphereDomain(s, id);
  const sites = structuredClone(s.sites), stats = structuredClone(s.stats);
  assert.equal(recordDomainChange(s, id, { consumedArea: 1000000, convertedArea: 2000000 }).ok, true);
  let v = hungerBiosphereDomainView(s, id); near(v.consumedArea, 1000000); near(v.alienAreaKm2, 2000000);
  near(v.nativeAreaKm2 + v.alienAreaKm2 + v.barrenAreaKm2, d.areaKm2); near(v.unaffectedAreaKm2, d.areaKm2 - 3000000);
  assert.ok(v.capacityAtRiskPeople > 0); assert.match(v.populationScope, /not a death/);
  assert.deepEqual(s.sites, sites); assert.deepEqual(s.stats, stats);
  const before = structuredClone(s.hungerBiosphere);
  for (const change of [{ consumedArea: -1 }, { convertedArea: NaN }, { consumedArea: Infinity }, { consumedArea: d.areaKm2 }, { consumedArea: 1, biomass: 1000 }, {}]) assert.equal(recordDomainChange(s, id, change).ok, false);
  assert.deepEqual(s.hungerBiosphere, before);
  assert.equal(recordDomainChange(s, id, { convertedArea: v.unaffectedAreaKm2 }).ok, true);
  v = hungerBiosphereDomainView(s, id); near(v.nativeIntegrity, 0); near(v.unaffectedAreaKm2, 0);
  assert.equal(recordDomainChange(s, id, { consumedArea: 1 }).ok, false); roundTrip(s);
});

test('the entire Earth partition is measurable only after its separate surveys, with no automatic global spillover', () => {
  const s = ready(), start = hungerBiosphereView(s).earth;
  for (const d of EARTH_DOMAINS) assert.equal(surveyHungerBiosphereDomain(s, d.id).ok, true);
  let earth = hungerBiosphereView(s).earth; near(earth.surveyedAreaKm2, 510000000); near(earth.unsurveyedRepresentedAreaKm2, 0);
  near(earth.nativeAreaKm2 + earth.alienAreaKm2 + earth.barrenAreaKm2, earth.surveyedAreaKm2);
  const beforeNative = earth.nativeAreaKm2, ocean = EARTH_DOMAINS.find(d => d.id === 'ocean');
  assert.equal(recordDomainChange(s, 'ocean', { convertedArea: 1000000 }).ok, true);
  earth = hungerBiosphereView(s).earth; near(earth.alienAreaKm2, 1000000); near(beforeNative - earth.nativeAreaKm2, 1000000 * (ocean.nativeFraction ?? .99));
  assert.equal(s.hungerBiosphere.domains.asia.consumedArea, 0); assert.equal(s.hungerBiosphere.domains.asia.convertedArea, 0);
  assert.equal(earth.observedPopulation, start.observedPopulation); assert.ok(earth.domainScenarioPopulation > 1e9); roundTrip(s);
});

test('domain schema rejects forged early damage, overdrawn area, extra fields and impossible dates', () => {
  const s = ready(); surveyHungerBiosphereDomain(s, 'europe'); recordDomainChange(s, 'europe', { consumedArea: 5000 }); roundTrip(s);
  const mutations = [x => delete x.domains.asia, x => x.domains.mars = {}, x => x.domains.asia.consumedArea = 1,
    x => x.domains.europe.extra = 1, x => x.domains.europe.convertedArea = 1e10,
    x => x.domains.europe.lastChangedAt = null, x => x.domains.europe.surveyedAt = s.elapsed + 1,
    x => x.history.at(-1).domainId = 'mars', x => x.history.at(-1).siteId = 'hollow'];
  for (const mutate of mutations) { const raw = structuredClone(s.hungerBiosphere); mutate(raw); assert.throws(() => restoreHungerBiosphere(raw, s)); }
});

test('manual severe harvesting is immediately restorable and treatment uses the maintained nativeRecovery contract', () => {
  const s = ready(); hungerBiosphereRecordHarvest(s, 'marsh', stock('marsh') * 3); roundTrip(s);
  const scar = s.hungerBiosphere.regions.marsh.overharvestScar, reversible = s.hungerBiosphere.regions.marsh.recoverableLoss;
  tick(s, 100, {}, { hungerServicesEffects: () => ({ nativeRecovery: .00004 }) });
  near(s.hungerBiosphere.regions.marsh.recoverableLoss, reversible - .004); near(s.hungerBiosphere.regions.marsh.overharvestScar, scar); roundTrip(s);
});


test('swarm physically lost reserved stock scars barren ground without being converted or yielded twice', () => {
  const s = ready(), id = 'forest'; s.hungerSwarm = { territories: [{ siteId: id, converted: 0, convertedStock: 0, harvestStock: 100, consumedStock: 100, lostStock: 300, yielded: 85 }] };
  tick(s); const v = hungerBiosphereEvidence(s, id); near(v.destructiveStock, 400); near(v.alienFraction, 0); near(v.convertedStock, 0); near(v.permanentLoss, 400 / stock(id)); roundTrip(s);
});


test('biosphere history cached area formatting preserves exact en-US text and the native history', () => {
  const s = ready(), d = EARTH_DOMAINS[0];
  s.hungerBiosphere.domains[d.id].surveyedAt = 0;
  const amounts = [0, 0.04, 0.05, 0.15, 1, 999.95, 1234567.89, 1e12];
  s.hungerBiosphere.history = amounts.flatMap((amount, i) => ['domain-conversion', 'domain-consumption', 'domain-survey'].map(kind => ({id:`format-${i}-${kind}`,domainId:d.id,siteId:null,at:0,kind,amount})));
  const native = structuredClone(s.hungerBiosphere), history = hungerBiosphereHistory(s);
  assert.equal(history.length, amounts.length * 3);
  history.forEach((entry, i) => {
    const h = s.hungerBiosphere.history[i], area = h.amount.toLocaleString('en-US', {maximumFractionDigits:1});
    const expected = h.kind === 'domain-survey'
      ? `${d.name}: a separately funded survey established this explicit continental or ocean remainder budget. Its people, land and material were not transferred by discovering a gateway.`
      : `${d.name}: an actual paid expedition ${h.kind === 'domain-conversion' ? 'converted' : 'stripped'} ${area} km² of previously unaffected domain surface. The rest of this domain was not silently consumed.`;
    assert.equal(entry.text, expected);
  });
  assert.deepEqual(s.hungerBiosphere, native);
});
