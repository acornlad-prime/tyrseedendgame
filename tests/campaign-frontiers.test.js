import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/engine.js';
import { anatomyView } from '../src/anatomy.js';
import { createAccessAgreement } from '../src/governance.js';
import { CAMPAIGN_FRONTIERS as DEFS, FRONTIER_MATURITY_SECONDS } from '../src/campaign-frontiers-content.js';
import { createCampaignFrontiers, restoreCampaignFrontiers, campaignFrontiersAction, campaignFrontiersTick, campaignFrontiersView, campaignFrontiersWork, campaignFrontiersProjectReason, campaignFrontiersEffects, campaignFrontiersProtectedStock, campaignFrontiersSpaceReserved, campaignFrontiersBiomassDemand, campaignFrontiersServiceDemand, campaignFrontiersLandUseReason, campaignFrontiersHistory } from '../src/campaign-frontiers.js';
import { campaignFrontiersPanel } from '../src/campaign-frontiers-ui.js';
const at = (s, id) => s.sites.find(x => x.id === id);
const def = id => DEFS.find(x => x.id === id);
const rec = (s, id) => s.campaignFrontiers.records[id];
const api = { note() {}, projectReason(s, cost, site) { return site.biomass < cost ? 'Need local material.' : ''; }, frontierSpaceReason(s, site, n) { return anatomyView({ ...s, campaignFrontiers: createCampaignFrontiers(s) }, site).space.free - campaignFrontiersSpaceReserved(s, site) + 1e-8 < n ? 'Not enough shared terrain space.' : ''; } };
function fresh() { const s = createGame(); s.campaignFrontiers = createCampaignFrontiers(s); s.campaign.act = 5; s.campaign.policies.feed = 'mixed'; s.campaign.policies.authority = 'partnership'; for (const site of s.sites) { site.owned = true; site.discovered = true; site.health = 1; site.brownout = 0; site.biomass = 5000; } for (const [id, f] of Object.entries(s.campaign.factions)) { f.relation = 40; createAccessAgreement(s, id, api); } return s; }
function act(s, action, p) { const r = campaignFrontiersAction(s, action, p, api); assert.equal(r.ok, true, `${action}: ${r.message}`); return r; }
function commit(s, id, choiceId = def(id).options[0].id) { return act(s, 'life-frontier-commit', { id, choiceId }); }
function advance(s, seconds, { rate = 1, service = 1, maintenance = 1, paid = true } = {}) {
  for (let i = 0; i < seconds; i++) {
    const siteRates = Object.fromEntries(s.sites.map(site => {
      const due = campaignFrontiersBiomassDemand(s, site), allocation = paid ? Math.min(due, site.biomass) : 0;
      site.biomass -= allocation; s.stats.spent += allocation;
      return [site.id, { campaignFrontiersUpkeep: allocation, maintenanceFactor: maintenance, service }];
    }));
    const campaignFrontiersRates = Object.fromEntries(campaignFrontiersWork(s).map(j => [j.id, { rate, reason: rate ? '' : 'Waiting for attention' }]));
    s.elapsed++;
    campaignFrontiersTick(s, { siteRates, campaignFrontiersRates }, 1, api);
  }
}
function finish(s, id, choiceId) { commit(s, id, choiceId); advance(s, def(id).options.find(x => x.id === rec(s, id).choiceId).duration + 1); }
const native = s => restoreCampaignFrontiers(structuredClone(s.campaignFrontiers), s);

test('ten authored local arcs include all starts, Earth councils, and truthful offworld origins', () => {
  assert.equal(DEFS.length, 10); for (const id of ['hollow', 'marsh', 'quarry', 'reservoir', 'granary', 'forest', 'lunar_refuge', 'cinderbelt', 'pelagos', 'vesper']) assert.ok(DEFS.some(d => d.siteId === id));
  for (const d of DEFS) { assert.equal(d.options.length, 2); assert.equal(d.developments.length, 2); for (const t of [...d.options, ...d.developments]) { assert.ok(t.cost > 0 && t.duration > 0 && t.space > 0 && t.upkeep > 0 && t.service > 0); assert.ok(Object.keys(t.effect).length); } }
  assert.match(def('cinder_distances').identity, /uninhabited/); assert.match(def('pelagos_first_shore').identity, /no native civilization/); assert.match(def('vesper_two_arrivals').identity, /another seed/);
});

test('migration grants no commitment, protection, rewards, people, stock, or effects', () => {
  const s = fresh(), before = structuredClone(s.sites); s.campaignFrontiers = restoreCampaignFrontiers(undefined, s, true);
  assert.equal(s.campaignFrontiers.serial, 0); assert.deepEqual(s.sites, before); assert.equal(campaignFrontiersHistory(s).length, 0);
  for (const d of DEFS) { assert.equal(campaignFrontiersSpaceReserved(s, d.siteId), 0); assert.equal(campaignFrontiersProtectedStock(s, d.siteId), 0); assert.equal(campaignFrontiersEffects(s, d.siteId).gatherMultiplier, 1); }
  assert.throws(() => restoreCampaignFrontiers(undefined, s), /malformed/); assert.deepEqual(native(s), s.campaignFrontiers);
});

test('all choices quote actual local cost and shared space; neither pays a free stock reward', () => {
  for (const d of DEFS) for (const option of d.options) {
    const s = fresh(), site = at(s, d.siteId), before = { biomass: site.biomass, feedstock: site.feedstock, population: site.population };
    commit(s, d.id, option.id); assert.equal(site.biomass, before.biomass - option.cost); assert.equal(site.feedstock, before.feedstock); assert.equal(site.population, before.population);
    assert.equal(campaignFrontiersSpaceReserved(s, site), option.space); assert.equal(campaignFrontiersEffects(s, site).gatherMultiplier, 1);
    assert.equal(campaignFrontiersAction(s, 'life-frontier-commit', { id: d.id, choiceId: d.options.find(x => x.id !== option.id).id }, api).ok, false);
    assert.deepEqual(native(s), s.campaignFrontiers);
  }
});

test('ongoing work uses shared allocation, pauses without it, and gets no time from a future clock', () => {
  const s = fresh(); commit(s, 'glasswater_tides'); const j = s.campaignFrontiers.jobs[0];
  campaignFrontiersTick(s, { campaignFrontiersRates: { [j.id]: { rate: 1 } } }, 500, api); assert.equal(j.progress, 0);
  advance(s, 100, { rate: 0 }); assert.equal(j.progress, 0); assert.match(campaignFrontiersProjectReason(s, j, api), /^$/);
  s.elapsed++; campaignFrontiersTick(s, {}, 1, api); assert.equal(j.progress, 0); assert.match(j.reason, /allocation/);
  advance(s, 36); assert.equal(j.status, 'complete'); assert.equal(rec(s, 'glasswater_tides').status, 'suspended');
  advance(s, 1); assert.equal(rec(s, 'glasswater_tides').status, 'active'); assert.deepEqual(native(s), s.campaignFrontiers);
});

test('two ways of inhabiting the same marsh have actual different rhythms, floors, costs and harvesting limits', () => {
  const a = fresh(), b = fresh(); finish(a, 'glasswater_tides', 'reed_lanes'); finish(b, 'glasswater_tides', 'working_basin');
  assert.equal(campaignFrontiersEffects(a, 'marsh').gatherMultiplier, .8); assert.equal(campaignFrontiersEffects(b, 'marsh').gatherMultiplier, 1.1);
  assert.equal(campaignFrontiersProtectedStock(a, 'marsh'), 900); assert.equal(campaignFrontiersProtectedStock(b, 'marsh'), 250);
  a.elapsed = 90; const high = campaignFrontiersEffects(a, 'marsh').supply; a.elapsed = 135; assert.equal(campaignFrontiersEffects(a, 'marsh').supply, -high);
  assert.equal(campaignFrontiersEffects(b, 'marsh').supply, 2);
});

test('upkeep is only the already-debited shared allocation; missing service suspends effects and later time', () => {
  const s = fresh(); finish(s, 'rainwood_paths'); const r = rec(s, 'rainwood_paths'), before = r.supportedSeconds, material = at(s, 'forest').biomass;
  advance(s, 10, { paid: false }); assert.equal(r.status, 'suspended'); assert.equal(r.supportedSeconds, before); assert.equal(at(s, 'forest').biomass, material); assert.equal(campaignFrontiersEffects(s, 'forest').defense, 0);
  assert.equal(campaignFrontiersProtectedStock(s, 'forest'), 12000); assert.equal(campaignFrontiersSpaceReserved(s, 'forest'), 22);
  advance(s, 10, { service: .5 }); assert.equal(r.supportedSeconds, before); assert.ok(r.upkeepPaid > 0); assert.match(r.reason, /service energy/);
  advance(s, 1); assert.equal(r.status, 'active'); assert.equal(r.supportedSeconds, before + 1); assert.ok(campaignFrontiersServiceDemand(s, 'forest') > 0); assert.deepEqual(native(s), s.campaignFrontiers);
});

test('each later question needs real support and its mutually exclusive response pays additional local cost and space', () => {
  for (const d of DEFS) {
    const s = fresh(); finish(s, d.id); const r = rec(s, d.id); assert.equal(r.reaction, null);
    assert.equal(campaignFrontiersAction(s, 'life-frontier-develop', { id: d.id, choiceId: d.developments[0].id }, api).ok, false);
    advance(s, FRONTIER_MATURITY_SECONDS); assert.equal(r.reaction, 'mature');
    const site = at(s, d.siteId), before = site.biomass, space = campaignFrontiersSpaceReserved(s, site), later = d.developments[0];
    act(s, 'life-frontier-develop', { id: d.id, choiceId: later.id }); assert.equal(site.biomass, before - later.cost); assert.equal(campaignFrontiersSpaceReserved(s, site), space + later.space);
    assert.equal(campaignFrontiersAction(s, 'life-frontier-develop', { id: d.id, choiceId: d.developments[1].id }, api).ok, false);
    advance(s, later.duration + 1); assert.ok(campaignFrontiersHistory(s).some(x => x.text === later.response)); assert.deepEqual(native(s), s.campaignFrontiers);
  }
});

test('quarry, lunar regolith, and Cinder rocks stay nonrenewable and no choice refills feedstock', () => {
  for (const d of DEFS.filter(d => d.finite)) for (const option of d.options) {
    const s = fresh(), before = at(s, d.siteId).feedstock; finish(s, d.id, option.id); advance(s, 180);
    assert.equal(campaignFrontiersEffects(s, d.siteId).regen, 0); assert.equal(at(s, d.siteId).feedstock, before);
    at(s, d.siteId).feedstock = 0; assert.match(campaignFrontiersView(s, api).regions.find(x => x.id === d.id).reaction, /exhausted/);
    assert.equal(campaignFrontiersEffects(s, d.siteId).regen, 0);
  }
});

test('councils and residents cannot be replaced by ownership flags or distant reserves', () => {
  const s = fresh(), d = def('nine_river_seasons'), site = at(s, 'granary'); site.biomass = 0;
  assert.equal(campaignFrontiersAction(s, 'life-frontier-commit', { id: d.id, choiceId: d.options[0].id }, api).ok, false);
  site.biomass = 1000; site.population = 0; assert.equal(campaignFrontiersAction(s, 'life-frontier-commit', { id: d.id, choiceId: d.options[0].id }, api).ok, false);
  site.population = 10; s.campaign.factions.cities.treaty = false; assert.equal(campaignFrontiersAction(s, 'life-frontier-commit', { id: d.id, choiceId: d.options[0].id }, api).ok, false);
  s.campaign.factions.cities.treaty = true; site.administration = 'rule'; assert.equal(campaignFrontiersAction(s, 'life-frontier-commit', { id: d.id, choiceId: d.options[0].id }, api).ok, false);
  site.administration = null; finish(s, d.id); s.campaign.factions.cities.treaty = false; assert.equal(campaignFrontiersEffects(s, site).regen, 0); advance(s, 2); assert.equal(rec(s, d.id).status, 'suspended');
});

test('shared terrain cannot be invented and no player commitment can borrow a daughter holding', () => {
  const s = fresh(); assert.equal(campaignFrontiersAction(s, 'life-frontier-commit', { id: 'first_rooms', choiceId: 'quiet_core' }, {}).ok, false);
  const site = at(s, 'hollow'); site.organs.solar = 12; assert.match(campaignFrontiersAction(s, 'life-frontier-commit', { id: 'first_rooms', choiceId: 'quiet_core' }, api).message, /space/);
  site.organs.solar = 0; s.campaign.daughters.push({ id: 'daughter-test', status: 'entrusted', holdings: ['hollow'] }); assert.equal(campaignFrontiersAction(s, 'life-frontier-commit', { id: 'first_rooms', choiceId: 'quiet_core' }, api).ok, false);
});

test('cancel returns only unspent material to the exact source and releases only unfinished footprint', () => {
  const s = fresh(), site = at(s, 'marsh'), before = site.biomass; commit(s, 'glasswater_tides'); advance(s, 18); const j = s.campaignFrontiers.jobs[0];
  act(s, 'life-frontier-cancel', { id: j.id }); assert.equal(j.refund, 14); assert.equal(site.biomass, before - 14); assert.equal(campaignFrontiersSpaceReserved(s, site), 0); assert.equal(campaignFrontiersProtectedStock(s, site), 0); assert.equal(rec(s, 'glasswater_tides').status, 'uncommitted');
  finish(s, 'glasswater_tides', 'working_basin'); advance(s, 180); const space = campaignFrontiersSpaceReserved(s, site); act(s, 'life-frontier-develop', { id: 'glasswater_tides', choiceId: 'seasonal_opening' }); const later = s.campaignFrontiers.jobs.at(-1); advance(s, 10); act(s, 'life-frontier-cancel', { id: later.id }); assert.equal(campaignFrontiersSpaceReserved(s, site), space); assert.equal(rec(s, 'glasswater_tides').choiceId, 'working_basin'); assert.deepEqual(native(s), s.campaignFrontiers);
});

test('destructive policy suspends preservation; explicit withdrawal releases ground but permanently forfeits the chosen future', () => {
  const s = fresh(); finish(s, 'rainwood_paths'); const r = rec(s, 'rainwood_paths'), site = at(s, 'forest');
  assert.match(campaignFrontiersLandUseReason(s, site, 'consume'), /End/); s.campaign.policies.feed = 'consume'; assert.equal(campaignFrontiersEffects(s, site).regen, 0); advance(s, 2); assert.equal(r.status, 'suspended');
  act(s, 'life-frontier-withdraw', { id: 'rainwood_paths' }); assert.equal(r.status, 'withdrawn'); assert.equal(r.lostCapital, 140); assert.equal(campaignFrontiersLandUseReason(s, site, 'consume'), ''); assert.equal(campaignFrontiersProtectedStock(s, site), 0); assert.equal(campaignFrontiersSpaceReserved(s, site), 0);
  s.campaign.policies.feed = 'mixed'; assert.equal(campaignFrontiersAction(s, 'life-frontier-commit', { id: 'rainwood_paths', choiceId: 'coppice_edges' }, api).ok, false); assert.deepEqual(native(s), s.campaignFrontiers);
});

test('old direct stripping pauses on escrow and destroys a protected future only when actual ground is processed', () => {
  const s = fresh(); finish(s, 'glasswater_tides'); const site = at(s, 'marsh'), stock = site.feedstock;
  s.mobility.jobs.push({ id: 'legacy-strip', kind: 'strip', siteId: 'marsh' }); site.feedstock = 0; advance(s, 1); assert.equal(rec(s, 'glasswater_tides').status, 'suspended'); assert.equal(rec(s, 'glasswater_tides').lostCapital, 0);
  s.mobility.jobs = []; site.feedstock = stock; advance(s, 1); assert.equal(rec(s, 'glasswater_tides').status, 'active');
  s.mobility.stripped.marsh = { consumed: 1, yielded: .8, lostStock: 0 }; advance(s, 1); assert.equal(rec(s, 'glasswater_tides').status, 'lost'); assert.equal(campaignFrontiersProtectedStock(s, site), 0); assert.equal(campaignFrontiersEffects(s, site).regen, 0);
  site.feedstock = stock; advance(s, 2); assert.equal(rec(s, 'glasswater_tides').status, 'lost'); assert.deepEqual(native(s), s.campaignFrontiers);
});

test('territorial loss cannot transfer paid local benefits to a new civic authority', () => {
  const s = fresh(); finish(s, 'far_side_air'); at(s, 'lunar_refuge').owner = 'cities'; assert.equal(campaignFrontiersEffects(s, 'lunar_refuge').defense, 0); advance(s, 1);
  assert.equal(rec(s, 'far_side_air').status, 'lost'); assert.equal(rec(s, 'far_side_air').lostCapital, 250); assert.deepEqual(native(s), s.campaignFrontiers);
});

test('offworld responses use actual manifests and the younger mind without inventing either', () => {
  const s = fresh(); finish(s, 'pelagos_first_shore'); advance(s, 180); let text = campaignFrontiersView(s, api).regions.find(x => x.id === 'pelagos_first_shore').reaction;
  assert.doesNotMatch(text, /people have settled|has questioned/);
  s.lifeWorld.young.status = 'questioning'; s.lifeWorld.young.siteId = 'pelagos'; s.settlements.cohorts.push({ location: 'site', siteId: 'pelagos', count: 123 }); text = campaignFrontiersView(s, api).regions.find(x => x.id === 'pelagos_first_shore').reaction;
  assert.match(text, /123 people/); assert.match(text, /has questioned/); assert.equal(at(s, 'pelagos').population, 0);
});

test('views are bounded, pure, progressive, escaped, and hide undiscovered places', () => {
  const s = fresh(); at(s, 'vesper').discovered = false; at(s, 'marsh').name = '<script>bad()</script>'; s.selectedSite = 'marsh'; const before = structuredClone(s);
  const v = campaignFrontiersView(s, api); assert.equal(v.regions.length, 9); const html = campaignFrontiersPanel(s, v); assert.match(html, /&lt;script&gt;/); assert.doesNotMatch(html, /<script>|Vesper Landing/); assert.match(html, /Shared|shared terrain/); assert.match(html, /life-frontier-commit/); assert.match(html, /frontier-place-glasswater_tides" open/); assert.deepEqual(s, before);
});

test('strict native receipts reject forged effects, work, time, active rewards, and cross-place identities', () => {
  const s = fresh(); finish(s, 'glasswater_tides'); const source = structuredClone(s.campaignFrontiers);
  const mutations = [r => r.effect = { supply: 999 }, r => r.jobs[0].cost = 0, r => r.jobs[0].siteId = 'quarry', r => r.jobs[0].progress = Infinity, r => r.jobs[0].endedAt = -1, r => r.records.glasswater_tides.supportedSeconds = 5000, r => r.records.glasswater_tides.choiceId = 'deep_shift', r => r.records.glasswater_tides.development = 'seasonal_opening', r => r.records.glasswater_tides.upkeepPaid = 999, r => r.records.glasswater_tides.upkeepPaid = 0, r => r.records.glasswater_tides.groundDamage = 999, r => r.lastTickAt = s.elapsed + 1, r => r.records.white_seam.status = 'active', r => r.records.glasswater_tides.reaction = 'mature'];
  for (const mutation of mutations) { const raw = structuredClone(source); mutation(raw); assert.throws(() => restoreCampaignFrontiers(raw, s), /malformed/); }
  const raw = structuredClone(source); raw.records.white_seam = Object.fromEntries(Object.entries(raw.records.white_seam).reverse()); assert.deepEqual(restoreCampaignFrontiers(raw, s), raw);
});


test('duplicate or unelapsed ticks cannot collect service time or replay a later question', () => {
  const s = fresh(); finish(s, 'first_rooms'); const r = rec(s, 'first_rooms'), before = structuredClone(s.campaignFrontiers), rate = campaignFrontiersBiomassDemand(s, 'hollow');
  campaignFrontiersTick(s, { siteRates: { hollow: { campaignFrontiersUpkeep: rate, service: 1, maintenanceFactor: 1 } } }, 500, api);
  assert.deepEqual(s.campaignFrontiers, before); assert.equal(r.reaction, null);
  s.elapsed += 1; campaignFrontiersTick(s, { siteRates: { hollow: { campaignFrontiersUpkeep: rate, service: 1, maintenanceFactor: 1 } } }, 500, api);
  assert.equal(r.supportedSeconds, before.records.first_rooms.supportedSeconds + 1); assert.deepEqual(native(s), s.campaignFrontiers);
});

test('Vesper reacts to a real moving operation without resolving its territorial contest', () => {
  const s = fresh(); finish(s, 'vesper_two_arrivals'); advance(s, 180); const before = at(s, 'vesper').owner;
  s.forces.operations.push({ id: 'test-moving', targetId: 'vesper', status: 'moving' });
  assert.match(campaignFrontiersView(s, api).regions.find(x => x.id === 'vesper_two_arrivals').reaction, /military operation is approaching/);
  assert.equal(at(s, 'vesper').owner, before); assert.equal(s.forces.operations.length, 1);
});
