// Prepared anatomy; all feature commitments, debits and progress use their
// native owners. These focused tests do not claim a fresh earned campaign.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/engine.js';
import { lifeBodyAction, lifeBodyTick, lifeBodyEffects } from '../src/life-body.js';
import { regionalDevelopmentAction, regionalDevelopmentTick } from '../src/regional-development.js';
import { livingPlanetAction } from '../src/living-planet.js';
import { hungerServicesAction, hungerServicesTick, hungerServicesEffects } from '../src/hunger-services.js';
import { hungerSwarmAction, hungerSwarmTick } from '../src/hunger-swarm.js';
import { hungerBiosphereEvidence, hungerBiosphereTick } from '../src/hunger-biosphere.js';
import { createCoexistenceBody, restoreCoexistenceBody, coexistenceBodyAction, coexistenceBodyTick, coexistenceBodyView, coexistenceBodyEffects, coexistenceBodyGuard } from '../src/coexistence-body.js';
const PREFIX = 'life-coexistence-body-', at = (s, id) => s.sites.find(t => t.id === id);
const row = (s, id) => s.coexistenceBody.sites.find(r => r.siteId === id);
const api = {
  nativeTargetVisible: (s, id) => !!at(s, id)?.discovered,
  coexistenceBodyEffectsConnected: true, coexistenceBodyGuards: true,
  frontierSpaceReason: () => '', authorityReason: () => '',
  forecast: s => ({ siteRates: Object.fromEntries(s.sites.map(t => [t.id, { maintenanceFactor: 1, service: 1 }])) }),
  command(s, a, p) {
    const guard = coexistenceBodyGuard(s, a, p, api); if (guard) return { ok: false, message: guard };
    return lifeBodyAction(s, a, p, api) || regionalDevelopmentAction(s, a, p, api) || livingPlanetAction(s, a, p, api) || hungerServicesAction(s, a, p, api) || hungerSwarmAction(s, a, p, api);
  },
};
function ready() {
  const s = createGame('marsh', { initializeMicrobial: false });
  s.event = null; s.lifeStory.pending = null; s.campaign.act = 4; s.campaign.policies.feed = 'cultivate';
  s.discoveries = [...new Set([...s.discoveries, 'rooting', 'language', 'mobility', 'symbiosis', 'continental'])];
  for (const id of ['marsh', 'quarry', 'forest', 'granary', 'metropolis']) {
    const t = at(s, id); t.owned = t.discovered = true; t.ruined = false; t.health = 1; t.biomass = 5000; t.reserve = 0;
    Object.assign(t.organs, { feeder: 2, collector: 8, cortex: 2, conduit: 1, mobile_nursery: 1, canopy_organ: 1, heart: 1 });
  }
  for (const [id, bank] of Object.entries(s.campaign.factions)) {
    bank.treaty = true; bank.relation = 70; bank.biomass = 5000;
    const sites = s.sites.filter(t => t.owner === id).map(t => t.id);
    s.governance.agreements.push({ id: `access-${id}`, kind: 'access', status: 'active', participants: [id], siteIds: sites });
    s.governance.agreements.push({ id: `infrastructure-${id}`, kind: 'land-permission', status: 'active', participants: [id], siteIds: sites, rights: { purpose: 'infrastructure' } });
  }
  s.coexistenceBody = createCoexistenceBody(s); s.selectedSite = 'marsh'; return s;
}
function call(s, kind, p = {}, extra = api) { const r = coexistenceBodyAction(s, PREFIX + kind, p, extra); assert.equal(r?.ok, true, r?.message); return r; }
function tick(s, dt = 1, f = {}, extra = api) { s.elapsed += dt; coexistenceBodyTick(s, f, dt, extra); }
function bodyWork(s, dt) {
  const f = { lifeBodyRates: Object.fromEntries(s.lifeBody.jobs.map(j => [j.id, { rate: 1 }])), siteRates: Object.fromEntries(s.sites.map(t => [t.id, { maintenanceFactor: 1, service: 1 }])) };
  s.elapsed += dt; lifeBodyTick(s, f, dt, api); coexistenceBodyTick(s, f, dt, api);
}
function roundtrip(s) { assert.deepEqual(restoreCoexistenceBody(structuredClone(s.coexistenceBody), s), s.coexistenceBody); }
function careAndPredation(s, dt = 30) {
  tick(s, 1); // neutral observation baseline
  const cared = at(s, 'granary'); assert(cared.population > 0);
  s.livingPlanet.regions.granary.care.serviceSeconds += dt;
  s.hungerBiosphere.regions.marsh.harvestedStock += 40;
  tick(s, dt, { siteRates: { granary: { maintenanceFactor: 1, service: 1 }, marsh: { maintenanceFactor: 1, service: 1 } } });
}

test('neutral creation and pure views do not manufacture earlier care, work, residents or reserves', () => {
  const s = ready(), old = structuredClone(s);
  coexistenceBodyView(s, api); coexistenceBodyEffects(s, 'marsh', api); coexistenceBodyGuard(s, 'build', { siteId: 'marsh' }, api);
  assert.deepEqual(s, old); assert.deepEqual(s.coexistenceBody.sites, []); roundtrip(s);
  const hidden = { ...api, nativeTargetVisible: () => false };
  assert.deepEqual(coexistenceBodyView(s, hidden), { visible: false, sites: [], history: [] });
  assert.equal(coexistenceBodyAction(s, PREFIX + 'care', { siteId: 'granary' }, hidden).ok, false);
});

test('new body form has paid elapsed reconstruction and genuine temporary weakness, without duplicate finished effects', () => {
  const s = ready(), t = at(s, 'marsh'), biomass = t.biomass;
  assert.equal(coexistenceBodyAction(s, PREFIX + 'specialize', { siteId: t.id, id: 'rooted-continental' }, api).ok, false);
  call(s, 'specialize', { siteId: t.id, id: 'rooted-continental', confirm: true });
  const j = s.lifeBody.jobs.at(-1), capital = j.cost;
  assert.equal(at(s, t.id).biomass, biomass - capital); assert.equal(j.progress, 0);
  assert.deepEqual(coexistenceBodyEffects(s, t.id, api), { gatherMultiplier: .5, projectMultiplier: .65, relocationMultiplier: 1, maintenance: 0, supply: 0, defense: -3, transport: 0 });
  bodyWork(s, j.duration - 1); assert.equal(s.lifeBody.layouts.length, 0);
  bodyWork(s, 1); assert.equal(row(s, t.id).form.status, 'installed');
  assert.equal(lifeBodyEffects(s, t.id).regeneration, .35);
  assert.equal(coexistenceBodyEffects(s, t.id, api).gatherMultiplier, 1);
  assert.equal(coexistenceBodyEffects(s, t.id, api).maintenance, 0);
  assert.equal(s.coexistenceBody.history.filter(h => h.kind === 'form-completed').length, 1); roundtrip(s);
});

test('changing form requires paid dismantling, exposes the body, and retains the former form trace', () => {
  const s = ready(); call(s, 'specialize', { siteId: 'marsh', id: 'rooted-continental', confirm: true }); bodyWork(s, s.lifeBody.jobs.at(-1).duration);
  assert.equal(coexistenceBodyAction(s, PREFIX + 'specialize', { siteId: 'marsh', id: 'mobile-consuming', confirm: true }, api).ok, false);
  const stock = at(s, 'marsh').biomass; call(s, 'dismantle', { siteId: 'marsh', confirm: true });
  const remove = s.lifeBody.jobs.at(-1); assert(remove.remove); assert.equal(at(s, 'marsh').biomass, stock - remove.cost);
  bodyWork(s, remove.duration); assert.equal(row(s, 'marsh').formerForms.length, 1); roundtrip(s);
  call(s, 'specialize', { siteId: 'marsh', id: 'mobile-consuming', confirm: true }); bodyWork(s, s.lifeBody.jobs.at(-1).duration);
  assert.equal(lifeBodyEffects(s, 'marsh').relocationMultiplier, 1.6);
  assert.equal(row(s, 'marsh').formerForms[0].id, 'rooted-continental'); roundtrip(s);
});

test('native cancellation refunds only unworked local material and cannot replay a refund', () => {
  const s = ready(); call(s, 'specialize', { siteId: 'marsh', id: 'rooted-continental', confirm: true });
  const id = s.lifeBody.jobs.at(-1).id; bodyWork(s, 20);
  const j = s.lifeBody.jobs.find(j => j.id === id), stock = at(s, 'marsh').biomass, expected = j.cost * (1 - j.progress / j.duration);
  call(s, 'cancel-form', { siteId: 'marsh', confirm: true });
  assert.equal(at(s, 'marsh').biomass, stock + expected); assert.equal(row(s, 'marsh').form.status, 'cancelled');
  assert.equal(coexistenceBodyAction(s, PREFIX + 'cancel-form', { siteId: 'marsh', confirm: true }, api).ok, false); roundtrip(s);
});

test('actual dependent residents require before/after native support and failed reconstruction is atomic', () => {
  const s = ready(), p = { siteId: 'granary', id: 'inhabited-landscape', confirm: true }, before = structuredClone(s);
  const low = { ...api, forecast: state => ({ siteRates: { granary: { maintenanceFactor: 1, service: state.lifeBody.jobs.length ? .5 : 1 } } }) };
  const result = coexistenceBodyAction(s, PREFIX + 'specialize', p, low);
  assert.equal(result.ok, false); assert.match(result.message, /replacement supply/); assert.deepEqual(s, before);
  call(s, 'specialize', p); const paid = s.lifeBody.jobs.at(-1); assert(paid.residentCost > 0); bodyWork(s, paid.duration);
  assert.equal(at(s, 'granary').population, at(before, 'granary').population); assert.equal(lifeBodyEffects(s, 'granary').supply, 4); roundtrip(s);
});

test('marine form requires real sea transport; mobile and inhabited forms cannot invent anatomy or residents', () => {
  const s = ready();
  assert.match(coexistenceBodyAction(s, PREFIX + 'specialize', { siteId: 'marsh', id: 'dispersed-marine', confirm: true }, api).reason, /marine ground/);
  at(s, 'marsh').organs.feeder = 0;
  assert.match(coexistenceBodyAction(s, PREFIX + 'specialize', { siteId: 'marsh', id: 'mobile-consuming', confirm: true }, api).reason, /feeding organ/);
  assert.equal(coexistenceBodyAction(s, PREFIX + 'specialize', { siteId: 'quarry', id: 'inhabited-landscape', confirm: true }, api).ok, false);
});

test('recent actual care and predation produce operational disagreement; autonomy enforces a local boundary', () => {
  const s = ready(); careAndPredation(s);
  assert.equal(coexistenceBodyEffects(s, 'granary', api).projectMultiplier, .8);
  assert.equal(coexistenceBodyEffects(s, 'marsh', api).transport, -1);
  call(s, 'coordinate', { siteId: 'granary', mode: 'autonomy' });
  assert.equal(coexistenceBodyEffects(s, 'granary', api).gatherMultiplier, .55);
  assert.match(coexistenceBodyGuard(s, 'dominion-consume', { siteId: 'granary' }, api), /branch/);
  s.selectedSite = 'quarry'; assert.match(coexistenceBodyGuard(s, 'policy-feed', { id: 'consume' }, api), /branch/);
  assert.equal(coexistenceBodyGuard(s, 'dominion-consume', { siteId: 'marsh' }, api), '');
  const hidden = { ...api, nativeTargetVisible: () => false };
  assert.equal(coexistenceBodyEffects(s, 'granary', hidden).gatherMultiplier, .55, 'local operation does not depend on being observed');
  assert.equal(coexistenceBodyView(s, hidden).sites.length, 0); roundtrip(s);
});

test('negotiation needs sixty additional genuinely supplied care seconds; forced unity has ongoing costs', () => {
  const s = ready(); careAndPredation(s); call(s, 'coordinate', { siteId: 'granary', mode: 'negotiate' });
  tick(s, 60, { siteRates: { granary: { maintenanceFactor: 1, service: 1 } } });
  assert.equal(row(s, 'granary').coordination.progress, 0, 'elapsed time alone is not care');
  s.livingPlanet.regions.granary.care.serviceSeconds += 30;
  tick(s, 30, { siteRates: { granary: { maintenanceFactor: .5, service: 1 } } });
  assert.equal(row(s, 'granary').coordination.progress, 0, 'unmaintained talk does not qualify');
  for (let i = 0; i < 2; i++) { s.livingPlanet.regions.granary.care.serviceSeconds += 30; tick(s, 30, { siteRates: { granary: { maintenanceFactor: 1, service: 1 } } }); }
  assert.equal(row(s, 'granary').coordination.mode, 'accord'); assert.equal(coexistenceBodyEffects(s, 'granary', api).gatherMultiplier, .8); roundtrip(s);
  assert.equal(coexistenceBodyAction(s, PREFIX + 'coordinate', { siteId: 'granary', mode: 'force' }, api).ok, false);
  call(s, 'coordinate', { siteId: 'granary', mode: 'force', confirm: true });
  assert.equal(coexistenceBodyEffects(s, 'granary', api).maintenance, 3); assert.equal(coexistenceBodyEffects(s, 'granary', api).projectMultiplier, .7);
  assert.equal(coexistenceBodyGuard(s, 'dominion-consume', { siteId: 'granary' }, api), ''); roundtrip(s);
});

test('restraint cannot be promised over already funded destructive work or active consume policy', () => {
  const s = ready(); careAndPredation(s); s.campaign.policies.feed = 'consume';
  assert.match(coexistenceBodyAction(s, PREFIX + 'coordinate', { siteId: 'granary', mode: 'autonomy' }, api).reason, /feeding/);
  s.campaign.policies.feed = 'cultivate'; s.mobility.jobs.push({ id: 'test', kind: 'strip', siteId: 'granary' });
  assert.match(coexistenceBodyAction(s, PREFIX + 'coordinate', { siteId: 'granary', mode: 'autonomy' }, api).reason, /Cancel existing/);
});

function damage(s, id = 'granary') { s.regionalDevelopment.regions[id].ecology = .55; s.regionalDevelopment.regions[id].infrastructure = .6; }
function nativeRestorationWork(s, seconds) {
  const f = { regionalDevelopmentRates: Object.fromEntries(s.regionalDevelopment.projects.map(j => [j.id, { rate: 1 }])), hungerServicesRates: Object.fromEntries(s.hungerServices.jobs.map(j => [j.id, { rate: 1 }])), siteRates: { granary: { maintenanceFactor: 1, service: 1, developmentUpkeep: 10, hungerServicesUpkeep: 10 } } };
  s.elapsed += seconds; regionalDevelopmentTick(s, f, seconds, api); hungerServicesTick(s, f, seconds, api); coexistenceBodyTick(s, f, seconds, api);
}
test('old-habitat aftermath spends both native shares, requires work and subsequent care, and keeps permanent scars', () => {
  const s = ready(); damage(s); s.hungerBiosphere.regions.granary.overharvestScar = .2;
  const before = at(s, 'granary').biomass, civic = s.campaign.factions[at(s, 'granary').owner].biomass, people = at(s, 'granary').population;
  call(s, 'restore', { siteId: 'granary', id: 'old-habitat' });
  assert.equal(at(s, 'granary').biomass, before - 210); assert.equal(s.campaign.factions[at(s, 'granary').owner].biomass, civic - 80);
  assert.equal(s.livingPlanet.regions.granary.policy, 'reserve'); assert.equal(s.livingPlanet.regions.granary.care.enabled, true);
  assert.equal(s.regionalDevelopment.regions.granary.ecology, .55);
  nativeRestorationWork(s, 150); assert.equal(s.regionalDevelopment.regions.granary.ecology, .67); assert.equal(row(s, 'granary').restoration.status, 'establishing');
  s.livingPlanet.regions.granary.care.serviceSeconds += 30; nativeRestorationWork(s, 30);
  assert.equal(row(s, 'granary').restoration.status, 'completed'); assert.equal(at(s, 'granary').population, people);
  assert.equal(s.hungerBiosphere.regions.granary.overharvestScar, .2); roundtrip(s);
});

test('climate-resilient aftermath funds real repair and water service; one failed component rolls everything back', () => {
  const s = ready(); damage(s); const initial = structuredClone(s);
  const refused = { ...api, command: (state, a, p) => a === 'life-hunger-service-build' ? { ok: false, message: 'Water permission was withdrawn.' } : api.command(state, a, p) };
  assert.equal(coexistenceBodyAction(s, PREFIX + 'restore', { siteId: 'granary', id: 'climate-resilient' }, refused).ok, false); assert.deepEqual(s, initial);
  call(s, 'restore', { siteId: 'granary', id: 'climate-resilient' });
  assert.equal(at(s, 'granary').biomass, at(initial, 'granary').biomass - 290);
  assert.equal(s.livingPlanet.regions.granary.policy, 'balanced'); assert.equal(hungerServicesEffects(s, 'granary').water, 0);
  nativeRestorationWork(s, 150); nativeRestorationWork(s, 30);
  assert.equal(hungerServicesEffects(s, 'granary').water, .15); assert.equal(row(s, 'granary').restoration.status, 'completed'); roundtrip(s);
});

test('alien aftermath uses finite native conversion and refuses to erase an actual community', () => {
  const s = ready(); damage(s, 'granary');
  assert.match(coexistenceBodyAction(s, PREFIX + 'restore', { siteId: 'granary', id: 'alien-productive', confirm: true }, api).reason, /community/);
  damage(s, 'marsh'); s.hungerSovereignty.strategy = 'conversion';
  const start = hungerSwarmAction(s, 'life-hunger-swarm-foothold', { siteId: 'marsh' }, api); assert(start.ok, start.message);
  s.elapsed += 60; hungerSwarmTick(s, { hungerSwarmRates: { [s.hungerSwarm.jobs.at(-1).id]: { rate: 1 } } }, 60, api);
  const before = at(s, 'marsh').feedstock;
  call(s, 'restore', { siteId: 'marsh', id: 'alien-productive', confirm: true });
  const j = s.hungerSwarm.jobs.at(-1); assert.equal(j.kind, 'convert'); assert(j.stock > 0 && j.stock <= before);
  assert.equal(at(s, 'marsh').feedstock, before - j.stock); assert.equal(at(s, 'marsh').population, 0);
  s.elapsed += j.duration; hungerSwarmTick(s, { hungerSwarmRates: { [j.id]: { rate: 1 } }, siteRates: { marsh: { maintenanceFactor: 1, service: 1, hungerSwarmUpkeep: 1 } } }, j.duration, api);
  coexistenceBodyTick(s, {}, j.duration, api); hungerBiosphereTick(s, {}, j.duration, api);
  assert(s.hungerSwarm.territories.find(r => r.siteId === 'marsh').convertedStock > 0);
  assert(hungerBiosphereEvidence(s, 'marsh').alienFraction > 0); roundtrip(s);
});

test('ended worlds are immutable, unknown fields fail, and invalid paid receipts are rejected', () => {
  const s = ready(); careAndPredation(s); call(s, 'coordinate', { siteId: 'granary', mode: 'autonomy' }); roundtrip(s);
  for (const mutate of [x => x.surprise = true, x => x.sites[0].samples.push({ at: 999999, care: 1, predation: 0 }), x => x.sites[0].observed.care = NaN, x => x.history[0].siteId = 'secret-place']) {
    const raw = structuredClone(s.coexistenceBody); mutate(raw); assert.throws(() => restoreCoexistenceBody(raw, s), /coexistence body/);
  }
  assert.throws(() => restoreCoexistenceBody(undefined, s));
  const raw = structuredClone(s.coexistenceBody); const coordinated = raw.sites.find(r => r.coordination); coordinated.coordination.mode = 'accord'; coordinated.coordination.progress = 0;
  assert.throws(() => restoreCoexistenceBody(raw, s));
  s.ending = { kind: 'partnership' }; const before = structuredClone(s); coexistenceBodyTick(s, {}, 60, api);
  assert.equal(coexistenceBodyAction(s, PREFIX + 'care', { siteId: 'granary' }, api).ok, false); assert.deepEqual(s, before);
});

test('marine reconstruction finishes on a supported shore and loses its mesh benefit with the real neighboring heart', () => {
  const s = ready(), t = at(s, 'marsh'); t.organs.senses = 1;
  const neighbor = t.neighbors.map(id => at(s, id)).find(p => p?.neighbors.includes(t.id)); assert(neighbor);
  neighbor.owned = neighbor.discovered = true; neighbor.health = 1; neighbor.owner = null; neighbor.organs.heart = 1;
  for (const kind of ['osmotic-skin', 'swimming-nursery']) s.hungerMarine.structures.push({ id: `prepared-${kind}`, kind, siteId: t.id, status: 'active', ownerAtStart: t.owner || null });
  call(s, 'specialize', { siteId: t.id, id: 'dispersed-marine', confirm: true }); bodyWork(s, s.lifeBody.jobs.at(-1).duration);
  assert.equal(lifeBodyEffects(s, t.id).transport, 3);
  for (const id of t.neighbors) { const peer = at(s, id); if (peer) { peer.core = false; peer.organs.heart = peer.organs.stellar_heart = 0; } }
  assert.equal(lifeBodyEffects(s, t.id).transport, 0); assert.equal(lifeBodyEffects(s, t.id).maintenance, 1.4); roundtrip(s);
});

test('renewal within the current native ecological day is credited before classifying feeding', () => {
  const s = ready(); tick(s, 1);
  for (let i = 0; i < 40; i++) {
    s.hungerBiosphere.regions.marsh.harvestedStock += 1;
    s.livingPlanet.regions.marsh.pending.regenerated += 1;
    tick(s, 1);
  }
  const view = coexistenceBodyView(s, api).sites.find(r => r.siteId === 'marsh');
  assert.match(view.description, /Regional priorities grow/);
  assert.equal(row(s, 'marsh').samples.length, 0); roundtrip(s);
});

test('long observation gaps and duplicate ticks cannot invent recent care or negotiation progress', () => {
  const s = ready(); tick(s, 1); s.livingPlanet.regions.granary.care.serviceSeconds += 200;
  s.elapsed += 500; coexistenceBodyTick(s, {}, 1, api); assert.equal(row(s, 'granary').samples.length, 0);
  const before = structuredClone(s.coexistenceBody); coexistenceBodyTick(s, {}, 1, api); assert.deepEqual(s.coexistenceBody, before); roundtrip(s);
});

test('alien aftermath reaches completion only after the converted terrain is maintained, and cancellation cannot restore consumed habitat', () => {
  const s = ready(); damage(s, 'marsh'); s.hungerSovereignty.strategy = 'conversion';
  assert(hungerSwarmAction(s, 'life-hunger-swarm-foothold', { siteId: 'marsh' }, api).ok);
  const foothold = s.hungerSwarm.jobs.at(-1); s.elapsed += 60; hungerSwarmTick(s, { hungerSwarmRates: { [foothold.id]: { rate: 1 } } }, 60, api);
  call(s, 'restore', { siteId: 'marsh', id: 'alien-productive', confirm: true });
  const jobId = s.hungerSwarm.jobs.at(-1).id;
  const f = { hungerSwarmRates: { [jobId]: { rate: 1 } }, siteRates: { marsh: { maintenanceFactor: 1, service: 1, hungerSwarmUpkeep: 1 } } };
  for (const dt of [120, 30]) { s.elapsed += dt; hungerSwarmTick(s, f, dt, api); coexistenceBodyTick(s, f, dt, api); }
  assert.equal(row(s, 'marsh').restoration.status, 'completed'); const converted = s.hungerSwarm.territories.find(r => r.siteId === 'marsh').convertedStock;
  call(s, 'cancel-restoration', { siteId: 'marsh', confirm: true });
  assert.equal(s.hungerSwarm.territories.find(r => r.siteId === 'marsh').convertedStock, converted); roundtrip(s);
});

test('restore rejects forged observation counters and structurally forged successful restoration', () => {
  const s = ready(); tick(s, 1); let raw = structuredClone(s.coexistenceBody);
  raw.sites[0].observed.care = 300; assert.throws(() => restoreCoexistenceBody(raw, s));
  damage(s); call(s, 'restore', { siteId: 'granary', id: 'old-habitat' }); raw = structuredClone(s.coexistenceBody);
  const r = raw.sites.find(r => r.siteId === 'granary'); r.restoration.status = 'completed'; r.restoration.observedCompleteAt = s.elapsed;
  assert.throws(() => restoreCoexistenceBody(raw, s));
  assert.equal(coexistenceBodyAction(s, PREFIX + 'coordinate', null, api).ok, false);
  assert.equal(coexistenceBodyAction(s, PREFIX + 'coordinate', [], api).ok, false);
});
