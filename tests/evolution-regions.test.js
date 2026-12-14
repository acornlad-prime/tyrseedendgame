import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, restoreGame } from '../src/engine.js';
import { EVOLUTION_REGIONS as DEFS } from '../src/evolution-regions-content.js';
import { createEvolutionRegions, restoreEvolutionRegions, evolutionRegionsAction, evolutionRegionsTick, evolutionRegionsView, evolutionRegionsEffects, evolutionRegionsWork, evolutionRegionsSpaceReserved, evolutionRegionsBiomassDemand, evolutionRegionsServiceDemand, evolutionRegionsSiteDescription, evolutionRegionsHistory } from '../src/evolution-regions.js';
import { campaignFrontiersAction, campaignFrontiersTick, campaignFrontiersWork, campaignFrontiersBiomassDemand } from '../src/campaign-frontiers.js';
import { evolutionRegionsPanel } from '../src/evolution-regions-ui.js';
import { preparedRegionalConsequences as prepared, advanceRegionalFixture as advance, regionalFixtureApi as api } from './helpers/evolution-regions-fixture.js';
const at = (s, id) => s.sites.find(x => x.id === id);
const rec = (s, id = 'glasswater_watershed') => s.evolutionRegions.records[id];
const near = (x, y) => assert.ok(Math.abs(x - y) < 1e-7, `${x} != ${y}`);
const native = s => restoreEvolutionRegions(structuredClone(s.evolutionRegions), s);
function action(s, action, p) { const result = evolutionRegionsAction(s, action, p, api); assert.equal(result.ok, true, result.message); }

test('four bounded chains use only reciprocal authored sites and useful paid downstream responses', () => {
  const s = createGame(); assert.equal(DEFS.length, 4);
  for (const d of DEFS) {
    assert.equal(d.path[0], d.sourceId); assert.equal(d.responses.length, 2);
    for (let i = 1; i < d.path.length; i++) { assert.ok(at(s, d.path[i - 1]).neighbors.includes(d.path[i])); assert.ok(at(s, d.path[i]).neighbors.includes(d.path[i - 1])); }
    for (const t of d.responses) { assert.ok(d.path.slice(1).includes(t.siteId)); assert.ok(t.cost > 0 && t.duration > 0 && t.upkeep > 0 && t.service > 0 && t.space > 0); assert.ok(t.mitigation > 0 && t.mitigation < 1); }
  }
});

test('fresh and migrated worlds are hidden, neutral, pure and grant nothing', () => {
  const s = createGame(), before = structuredClone(s); const empty = evolutionRegionsEffects(s, 'quarry');
  assert.deepEqual(empty, { supply: 0, defense: 0, industryMultiplier: 1, regenMultiplier: 1 });
  s.evolutionRegions = restoreEvolutionRegions(undefined, s, true);
  assert.equal(evolutionRegionsView(s, api).visible, false); assert.equal(evolutionRegionsPanel(s, evolutionRegionsView(s, api)), '');
  assert.equal(evolutionRegionsHistory(s).length, 0); assert.deepEqual(s.sites, before.sites); assert.deepEqual(s.stats, before.stats); assert.deepEqual(native(s), s.evolutionRegions);
  assert.throws(() => restoreEvolutionRegions(undefined, s), /malformed/);
});

test('damage travels to Northwater before Saint Orison and changes actual effect hooks', () => {
  const s = prepared({ respond: false }); s.evolutionRegions = createEvolutionRegions(s);
  advance(s, 1); assert.equal(rec(s).sourceLevel, .8); assert.equal(evolutionRegionsEffects(s, 'reservoir').supply, 0); assert.equal(rec(s).nodes[0].arrivesAt, s.elapsed + 24);
  advance(s, 24); near(evolutionRegionsEffects(s, 'reservoir').supply, -1.2); assert.equal(evolutionRegionsEffects(s, 'city').supply, 0);
  advance(s, 36); near(evolutionRegionsEffects(s, 'city').supply, -.56); assert.ok(evolutionRegionsEffects(s, 'city').industryMultiplier < 1);
  assert.match(evolutionRegionsSiteDescription(s, 'reservoir'), /sediment/); assert.match(evolutionRegionsSiteDescription(s, 'city'), /filters/);
  assert.deepEqual(native(s), s.evolutionRegions);
});

test('repair travels back through the same chain; downstream description and history retain the change', () => {
  const s = prepared({ respond: false }); s.regionalDevelopment.regions.marsh.ecology = 1;
  advance(s, 1); assert.equal(rec(s).sourceLevel, 0); assert.ok(evolutionRegionsEffects(s, 'reservoir').supply < 0);
  advance(s, 24); assert.equal(evolutionRegionsEffects(s, 'reservoir').supply, 0); assert.ok(evolutionRegionsEffects(s, 'city').supply < 0);
  advance(s, 36); assert.equal(evolutionRegionsEffects(s, 'city').supply, 0); assert.match(evolutionRegionsSiteDescription(s, 'city'), /clearer water/);
  assert.ok(evolutionRegionsHistory(s).some(h => /recovered/.test(h.text))); assert.deepEqual(native(s), s.evolutionRegions);
});

test('each distinct chain changes its own downstream production, protection or regeneration without inventing stock or people', () => {
  const s = prepared({ all: true, respond: false }), before = s.sites.map(x => [x.id, x.feedstock, x.population]);
  assert.equal(evolutionRegionsView(s, api).regions.length, 4);
  assert.ok(evolutionRegionsEffects(s, 'granary').regenMultiplier < 1); assert.ok(evolutionRegionsEffects(s, 'coast').defense < 0); assert.ok(evolutionRegionsEffects(s, 'floodplain').industryMultiplier < 1);
  advance(s, 200); assert.deepEqual(s.sites.map(x => [x.id, x.feedstock, x.population]), before); assert.equal(at(s, 'quarry').regen, 0);
  assert.deepEqual(native(s), s.evolutionRegions);
});

test('a paid upstream interception improves its own place immediately and the next place after travel time', () => {
  const s = prepared({ respond: false }), reservoir = at(s, 'reservoir'), before = reservoir.biomass;
  action(s, 'life-evolve-region-respond', { id: 'glasswater_watershed', responseId: 'northwater_silt_screens' });
  const j = s.evolutionRegions.jobs[0]; assert.equal(reservoir.biomass, before - 80); assert.equal(evolutionRegionsSpaceReserved(s, reservoir), 5); assert.equal(evolutionRegionsEffects(s, reservoir).supply, -1.2000000000000002);
  advance(s, 65); assert.equal(j.status, 'suspended'); assert.equal(evolutionRegionsBiomassDemand(s, reservoir), .035); assert.equal(evolutionRegionsServiceDemand(s, reservoir), 1);
  const beforeUpkeep = reservoir.biomass; advance(s, 1); assert.equal(j.status, 'active'); near(beforeUpkeep - reservoir.biomass, .035); near(evolutionRegionsEffects(s, reservoir).supply, -.3); near(evolutionRegionsEffects(s, 'city').supply, -.56);
  advance(s, 36); near(evolutionRegionsEffects(s, 'city').supply, -.14); assert.match(evolutionRegionsSiteDescription(s, reservoir), /containing/); assert.deepEqual(native(s), s.evolutionRegions);
});

test('downstream-only response leaves the upstream harm in place, making response location consequential', () => {
  const s = prepared({ respond: false }); action(s, 'life-evolve-region-respond', { id: 'glasswater_watershed', responseId: 'orison_backup_filters' }); advance(s, 86);
  near(evolutionRegionsEffects(s, 'city').supply, -.056); near(evolutionRegionsEffects(s, 'reservoir').supply, -1.2); assert.deepEqual(native(s), s.evolutionRegions);
});

test('work and maintenance use only shared allocations; duplicate ticks cannot buy progress or time', () => {
  const s = prepared(), j = s.evolutionRegions.jobs[0], progress = j.progress;
  advance(s, 100, { rate: 0 }); assert.equal(j.progress, progress);
  s.elapsed++; evolutionRegionsTick(s, {}, 1, api); assert.equal(j.progress, progress); assert.match(j.reason, /allocation/);
  const before = structuredClone(s.evolutionRegions); evolutionRegionsTick(s, { evolutionRegionsRates: { [j.id]: { rate: 1 } } }, 999, api); assert.deepEqual(s.evolutionRegions, before);
  advance(s, 65); assert.equal(j.status, 'active'); const supported = j.supportedSeconds; advance(s, 1, { pay: false }); assert.equal(j.status, 'suspended'); assert.equal(j.supportedSeconds, supported); near(evolutionRegionsEffects(s, 'reservoir').supply, -1.2);
  advance(s, 1, { service: 0 }); assert.equal(j.status, 'suspended'); advance(s, 1, { maintenance: 0 }); assert.equal(j.status, 'suspended'); advance(s, 1); assert.equal(j.status, 'active'); assert.deepEqual(native(s), s.evolutionRegions);
});

test('suspended consent and returned authority cannot confiscate paid responses', () => {
  const s = prepared({ respond: false }); action(s, 'life-evolve-region-respond', { id: 'glasswater_watershed', responseId: 'orison_backup_filters' }); advance(s, 86);
  const j = s.evolutionRegions.jobs[0]; s.campaign.factions.cities.treaty = false;
  near(evolutionRegionsEffects(s, 'city').supply, -.56); advance(s, 1); assert.equal(j.status, 'suspended');
  s.campaign.factions.cities.treaty = true; advance(s, 1); assert.equal(j.status, 'active');
  at(s, 'city').owner = 'combine'; advance(s, 1); assert.equal(j.status, 'lost'); assert.equal(evolutionRegionsSpaceReserved(s, 'city'), 0); assert.equal(j.refund, 0); const lost = s.stats.lost;
  at(s, 'city').owner = 'cities'; advance(s, 3); assert.equal(j.status, 'lost'); assert.equal(s.stats.lost, lost); assert.deepEqual(native(s), s.evolutionRegions);
});

test('cancellation returns only unfinished local capital; withdrawal has no refund', () => {
  const s = prepared(), j = s.evolutionRegions.jobs[0], before = at(s, j.siteId).biomass;
  action(s, 'life-evolve-region-cancel', { id: j.id }); near(j.refund, 80 * (1 - 12 / 65)); near(at(s, j.siteId).biomass - before, j.refund); assert.equal(evolutionRegionsSpaceReserved(s, j.siteId), 0);
  action(s, 'life-evolve-region-respond', { id: 'glasswater_watershed', responseId: 'northwater_silt_screens' }); advance(s, 66); const next = s.evolutionRegions.jobs[1], final = at(s, next.siteId).biomass;
  action(s, 'life-evolve-region-withdraw', { id: next.id }); assert.equal(next.refund, 0); assert.equal(at(s, next.siteId).biomass, final); near(evolutionRegionsEffects(s, next.siteId).supply, -1.2); assert.deepEqual(native(s), s.evolutionRegions);
});

test('root loss destroys both unfinished and maintained paid work exactly once', () => {
  for (const active of [false, true]) {
    const s = prepared({ active }), j = s.evolutionRegions.jobs[0], lost = s.stats.lost; at(s, 'reservoir').owned = false; at(s, 'reservoir').biomass = 0;
    advance(s, 1); assert.equal(j.status, 'lost'); assert.equal(s.stats.lost, lost + j.cost); assert.equal(evolutionRegionsWork(s).length, 0); advance(s, 5); assert.equal(s.stats.lost, lost + j.cost); assert.deepEqual(native(s), s.evolutionRegions);
  }
});

test('stripped ground remains permanently consequential even if its feedstock is refilled', () => {
  const s = prepared({ all: true, respond: false }); s.mobility.stripped.quarry = { consumed: 600, yielded: 480, lostStock: 0 }; at(s, 'quarry').feedstock -= 600; advance(s, 80);
  const value = rec(s, 'quarry_cooling_line').sourceLevel; s.regionalDevelopment.regions.quarry.infrastructure = 1; at(s, 'quarry').feedstock += 600; advance(s, 80);
  assert.equal(rec(s, 'quarry_cooling_line').sourceLevel, value); assert.equal(at(s, 'quarry').regen, 0); assert.ok(evolutionRegionsEffects(s, 'city').industryMultiplier < 1); assert.deepEqual(native(s), s.evolutionRegions);
});

test('UI is pure, escaped, progressive and keeps undiscovered destinations unnamed', () => {
  const s = prepared({ all: true }); at(s, 'coast').discovered = false; at(s, 'reservoir').name = '<script>bad()</script>'; const before = structuredClone(s);
  const v = evolutionRegionsView(s, api), html = evolutionRegionsPanel(s, v);
  assert.match(html, /&lt;script&gt;/); assert.doesNotMatch(html, /<script>|The Orison Coast/); assert.match(html, /life-evolve-region-respond/); assert.match(html, /shared terrain space/); assert.match(html, /evolution-region-glasswater_watershed" open/); assert.deepEqual(s, before);
});

test('shared terrain, exact funds, actor command, events and duplication block work honestly', () => {
  const s = prepared({ respond: false }), p = { id: 'glasswater_watershed', responseId: 'northwater_silt_screens' };
  s.event = {}; assert.match(evolutionRegionsAction(s, 'life-evolve-region-respond', p, api).message, /moment/); s.event = null;
  assert.match(evolutionRegionsAction(s, 'life-evolve-region-respond', p, { ...api, evolutionRegionsSpaceReason: () => 'No space' }).message, /space/);
  at(s, 'reservoir').biomass = 79; assert.match(evolutionRegionsAction(s, 'life-evolve-region-respond', p, api).message, /80 biomass/); at(s, 'reservoir').biomass = 500;
  s.campaign.daughters.push({ id: 'test-mind', status: 'independent', holdings: ['reservoir'] }); assert.match(evolutionRegionsAction(s, 'life-evolve-region-respond', p, api).message, /local mind/); s.campaign.daughters = [];
  action(s, 'life-evolve-region-respond', p); assert.match(evolutionRegionsAction(s, 'life-evolve-region-respond', p, api).message, /already exists/);
});

test('native validation rejects forged authored work, topology, future time, allocation, output and receipts', () => {
  const s = prepared({ active: true }), original = structuredClone(s.evolutionRegions);
  const mutations = [r => r.effect = { supply: 1000 }, r => r.jobs[0].cost = 0, r => r.jobs[0].siteId = 'quarry', r => r.jobs[0].responseId = 'lowwater_salt_gates', r => r.jobs[0].progress = Infinity, r => r.jobs[0].completedAt = 1, r => r.jobs[0].upkeepPaid = 0, r => r.jobs[0].supportedSeconds = s.elapsed + 1, r => r.jobs[0].refund = 1, r => r.serial++, r => r.lastTickAt = s.elapsed + 1, r => r.records.glasswater_watershed.nodes[1].siteId = 'forest', r => r.records.glasswater_watershed.sourcePeak = .03, r => r.records.glasswater_watershed.nodes[0].level = 2, r => r.records.glasswater_watershed.nodes[0].arrivesAt = s.elapsed + 1000, r => r.history[0].kind = 'invented', r => r.history[0].jobId = 'wrong'];
  for (const mutate of mutations) { const raw = structuredClone(original); mutate(raw); assert.throws(() => restoreEvolutionRegions(raw, s), /malformed/); }
  assert.deepEqual(native(s), original);
});

test('prepared UI fixture passes existing native engine import and the isolated strict new record', () => {
  const s = prepared({ all: true, active: true }), newRecord = native(s), restored = restoreGame(structuredClone(s));
  assert.equal(restored.selectedSite, 'reservoir'); assert.equal(restored.paused, true); restored.evolutionRegions = restoreEvolutionRegions(newRecord, restored);
  assert.ok(evolutionRegionsView(restored, api).visible); assert.equal(restored.evolutionRegions.jobs[0].status, 'active'); assert.equal(evolutionRegionsHistory(restored).length, s.evolutionRegions.history.length);
});

test('partial shared energy allocation still performs the actual paid fraction of work', () => {
  const s = prepared(), j = s.evolutionRegions.jobs[0], before = j.progress;
  s.elapsed += 2; evolutionRegionsTick(s, { evolutionRegionsRates: { [j.id]: { rate: .5, reason: 'Limited by local energy' } } }, 2, api);
  near(j.progress, before + 1); assert.match(j.reason, /Limited/); assert.deepEqual(native(s), s.evolutionRegions);
});

test('continued disturbance cannot postpone the first traveling cycle or expand a signal queue', () => {
  const s = prepared({ respond: false }); s.evolutionRegions = createEvolutionRegions(s); let firstArrival;
  for (let i = 0; i < 40; i++) {
    s.regionalDevelopment.regions.marsh.ecology = .95 - Math.min(.8, i * .025); advance(s, 1);
    if (i === 0) firstArrival = rec(s).nodes[0].arrivesAt;
    if (i === 23) assert.equal(rec(s).nodes[0].arrivesAt, firstArrival);
  }
  assert.ok(rec(s).nodes[0].level > 0); assert.equal(rec(s).nodes.length, 2); assert.deepEqual(native(s), s.evolutionRegions);
});

test('fully recovered connections retain their history without inviting obsolete construction', () => {
  const s = prepared({ respond: false }); s.regionalDevelopment.regions.marsh.ecology = 1; advance(s, 70);
  const response = evolutionRegionsView(s, api).regions[0].responses[0]; assert.match(response.disabledReason, /recovered/);
  assert.equal(evolutionRegionsView(s, api).visible, true); assert.ok(evolutionRegionsHistory(s).length > 0);
});

test('bounded histories survive repeated real changes and retain monotonically identified receipts', () => {
  const s = prepared({ respond: false });
  for (let i = 0; i < 150; i++) { s.regionalDevelopment.regions.marsh.ecology = i % 2 ? .2 : 1; advance(s, 1); }
  assert.equal(s.evolutionRegions.history.length, 120); assert.ok(s.evolutionRegions.historySerial > 120); assert.deepEqual(native(s), s.evolutionRegions);
});

test('already authored, actually paid source habitat can improve conditions beyond its own site', () => {
  const s = prepared({ respond: false }), localApi = { ...api, frontierSpaceReason: api.evolutionRegionsSpaceReason };
  const result = campaignFrontiersAction(s, 'life-frontier-commit', { id: 'glasswater_tides', choiceId: 'reed_lanes' }, localApi); assert.equal(result.ok, true, result.message);
  for (let i = 0; i < 100; i++) {
    const siteRates = Object.fromEntries(s.sites.map(site => { const amount = campaignFrontiersBiomassDemand(s, site); site.biomass -= amount; s.stats.spent += amount; return [site.id, { campaignFrontiersUpkeep: amount, maintenanceFactor: 1, service: 1 }]; }));
    const campaignFrontiersRates = Object.fromEntries(campaignFrontiersWork(s).map(j => [j.id, { rate: 1 }]));
    s.elapsed++; campaignFrontiersTick(s, { siteRates, campaignFrontiersRates }, 1, localApi); evolutionRegionsTick(s, { siteRates }, 1, api);
  }
  assert.ok(rec(s).sourceLevel < .8); assert.ok(evolutionRegionsEffects(s, 'reservoir').supply > -1.2);
  assert.ok(s.campaignFrontiers.records.glasswater_tides.upkeepPaid > 0); assert.ok(evolutionRegionsView(s, api).regions[0].sourceCare > 0); assert.deepEqual(native(s), s.evolutionRegions);
  s.elapsed++; campaignFrontiersTick(s, { siteRates: {} }, 1, localApi); evolutionRegionsTick(s, {}, 1, api); assert.equal(rec(s).sourceLevel, .8);
});

test('every authored response completes with paid upkeep and a strict native receipt', () => {
  for (const d of DEFS) for (const t of d.responses) {
    const s = prepared({ all: true, respond: false }), originalPopulation = s.sites.reduce((n, site) => n + site.population, 0), before = at(s, t.siteId).biomass;
    action(s, 'life-evolve-region-respond', { id: d.id, responseId: t.id }); near(at(s, t.siteId).biomass, before - t.cost); advance(s, t.duration + 2);
    const j = s.evolutionRegions.jobs[0]; assert.equal(j.status, 'active'); near(j.upkeepPaid, t.upkeep * 2); assert.equal(evolutionRegionsSpaceReserved(s, t.siteId), t.space);
    assert.equal(s.sites.reduce((n, site) => n + site.population, 0), originalPopulation); assert.deepEqual(native(s), s.evolutionRegions);
  }
});

test('unknown destination names are not disclosed by network prose or history', () => {
  const s = prepared({ respond: false }); at(s, 'city').discovered = false;
  const v = evolutionRegionsView(s, api), html = evolutionRegionsPanel(s, v);
  assert.doesNotMatch(html, /Saint Orison|Orison|city-owned/); assert.equal(v.regions[0].unseenPlaces, 1);
});

test('ordinary story notes also respect an undiscovered intervening place', () => {
  const s = prepared({ respond: false }), notes = []; at(s, 'reservoir').discovered = false; s.evolutionRegions = createEvolutionRegions(s);
  for (let i = 0; i < 70; i++) { s.elapsed++; evolutionRegionsTick(s, {}, 1, { ...api, note: (state, text) => notes.push(text) }); }
  assert.equal(notes.length, 1); assert.match(notes[0], /Glasswater/); assert.doesNotMatch(notes.join(' '), /Northwater|Saint Orison/);
});
