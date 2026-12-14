import test from 'node:test';
import assert from 'node:assert/strict';
import { createContestedBody, restoreContestedBody, contestedBodyAction, contestedBodyQuote, contestedBodyView, contestedBodyTick, contestedBodyNetwork, contestedBodyGuard, contestedBodyEffects } from '../src/contested-body.js';
import { hungerServicesAction, hungerServicesTick, hungerServicesEffects } from '../src/hunger-services.js';
import { livingPlanetEffects, livingPlanetTick } from '../src/living-planet.js';
import { CONTESTED_BODY_WATERSHEDS } from '../src/contested-body-content.js';
import { at, preparedBody, bodyApi as api, bodyForecast, bodyTick } from './fixtures/contested-body-fixture.js';
const row = (s, id) => s.contestedBody.mandates.find(r => r.siteId === id);
function call(s, kind, p = {}) { const r = contestedBodyAction(s, `contested-body-${kind}`, p, api); assert.equal(r?.ok, true, r?.message); return r; }
const roundtrip = s => assert.deepEqual(restoreContestedBody(structuredClone(s.contestedBody), s), s.contestedBody);
const cut = (s, fromId = 'hollow', toId = 'marsh') => s.livingConflict.cuts.push({ id: 'prepared-cut', fromId, toId, status: 'severed' });

test('neutral old-save defaults, pure reads and strict visibility grant no earlier actions or ecology', () => {
  const s = preparedBody(); s.elapsed = 500; s.contestedBody = createContestedBody(s); const old = structuredClone(s);
  contestedBodyView(s, api); contestedBodyQuote(s, 'contested-body-mandate', { siteId: 'marsh', mode: 'distributed' }, api); contestedBodyNetwork(s, 'marsh');
  assert.deepEqual(contestedBodyEffects(s, 'marsh'), { gatherMultiplier: 1, projectMultiplier: 1, maintenance: 0, transport: 0 });
  assert.equal(contestedBodyGuard(s, 'build', { siteId: 'marsh' }, api), ''); assert.deepEqual(s, old); roundtrip(s);
  assert.deepEqual(contestedBodyView(s, { ...api, nativeTargetVisible: () => false }), { visible: false, sites: [], history: [] });
  assert.equal(contestedBodyAction(s, 'unrelated', {}, api), null);
  for (const payload of [null, [], { siteId: 'marsh', mode: 'central', inventedPermission: true }]) assert.equal(contestedBodyAction(s, 'contested-body-mandate', payload, api).ok, false);
});

test('paid central and distributed mandates use awake native routes and delay changed instructions', () => {
  const s = preparedBody(), original = at(s, 'marsh').biomass;
  call(s, 'mandate', { siteId: 'marsh', mode: 'central' }); assert.equal(at(s, 'marsh').biomass, original - 12);
  assert.equal(contestedBodyEffects(s, 'marsh').maintenance, .2);
  call(s, 'mandate', { siteId: 'marsh', mode: 'distributed' });
  assert.equal(row(s, 'marsh').mode, 'central'); assert.equal(at(s, 'marsh').biomass, original - 24);
  bodyTick(s, 4); assert.equal(row(s, 'marsh').mode, 'central'); bodyTick(s, 1);
  assert.equal(row(s, 'marsh').mode, 'distributed'); assert.equal(contestedBodyEffects(s, 'marsh').gatherMultiplier, 1.08); roundtrip(s);
  const saved = structuredClone(s); contestedBodyTick(s, bodyForecast(s), 99, api); assert.deepEqual(s, saved);
  at(s, 'reservoir').organs.cortex = 0; assert.equal(contestedBodyAction(s, 'contested-body-mandate', { siteId: 'reservoir', mode: 'central' }, api).ok, false);
});

test('native severance delays new commands but funded local construction finishes; reunion retains actual events', () => {
  const s = preparedBody(); call(s, 'mandate', { siteId: 'quarry', mode: 'distributed' });
  assert.equal(hungerServicesAction(s, 'life-hunger-service-build', { siteId: 'quarry', kind: 'remediation' }, api).ok, true);
  const j = s.hungerServices.jobs.at(-1); cut(s, 'hollow', 'quarry');
  const f = bodyForecast(s, { quarry: { gather: 2 } }); bodyTick(s, 1, f);
  assert.equal(row(s, 'quarry').status, 'disconnected'); assert.match(contestedBodyGuard(s, 'build', { siteId: 'quarry' }, api), /Already funded/);
  s.elapsed += j.duration; hungerServicesTick(s, { ...f, hungerServicesRates: { [j.id]: { rate: 1 } } }, j.duration, api); contestedBodyTick(s, f, j.duration, api);
  assert.equal(j.progress, j.duration); assert.equal(j.status, 'suspended');
  const population = at(s, 'quarry').population, feedstock = at(s, 'quarry').feedstock -= 70;
  s.livingConflict.cuts[0].status = 'restored'; call(s, 'reconcile', { siteId: 'quarry' });
  bodyTick(s, 19, f); assert.equal(row(s, 'quarry').status, 'reconciling'); bodyTick(s, 1, f);
  assert.equal(row(s, 'quarry').status, 'connected'); assert.equal(at(s, 'quarry').population, population); assert.equal(at(s, 'quarry').feedstock, feedstock); assert.equal(j.progress, j.duration);
  assert.equal(row(s, 'quarry').deliveredGathered, 202); assert.equal(contestedBodyGuard(s, 'build', { siteId: 'quarry' }, api), ''); roundtrip(s);
});

test('a paid changed instruction cannot arrive over a severed link or skip reconciliation', () => {
  const s = preparedBody(); call(s, 'mandate', { siteId: 'marsh', mode: 'central' }); call(s, 'mandate', { siteId: 'marsh', mode: 'distributed' });
  cut(s); bodyTick(s, 20); assert.equal(row(s, 'marsh').mode, 'central');
  s.livingConflict.cuts[0].status = 'restored'; bodyTick(s, 20); assert.equal(row(s, 'marsh').mode, 'central');
  call(s, 'reconcile', { siteId: 'marsh' }); bodyTick(s, 20); assert.equal(row(s, 'marsh').mode, 'central'); bodyTick(s, 5); assert.equal(row(s, 'marsh').mode, 'distributed'); roundtrip(s);
});

test('paid redundant physical links need supplied elapsed work, tolerate injury, never cuts or sleeping cognition', () => {
  const s = preparedBody(), before = at(s, 'hollow').biomass; call(s, 'redundancy', { siteId: 'hollow', targetId: 'marsh' });
  assert.equal(at(s, 'hollow').biomass, before - 48); bodyTick(s, 10, bodyForecast(s, { marsh: { maintenanceFactor: 0 } })); assert.equal(s.contestedBody.links[0].progress, 0);
  bodyTick(s, 30); assert.equal(s.contestedBody.links[0].status, 'active'); assert.equal(contestedBodyEffects(s, 'hollow').maintenance, .4);
  at(s, 'marsh').health = .2; assert.equal(contestedBodyNetwork(s, 'marsh').connected, true); cut(s); assert.equal(contestedBodyNetwork(s, 'marsh').connected, false);
  s.livingConflict.cuts[0].status = 'restored'; s.distributedBody.sleepers.push({ siteId: 'marsh', organId: 'cortex', amount: 1 }); assert.equal(contestedBodyNetwork(s, 'marsh').connected, false); roundtrip(s);
});

test('local care changes real operation and requires deliberate prospective withdrawal', () => {
  const s = preparedBody(); call(s, 'mandate', { siteId: 'marsh', mode: 'care' });
  assert.equal(contestedBodyEffects(s, 'marsh').gatherMultiplier, .65); assert.match(contestedBodyGuard(s, 'mobility-strip', { siteId: 'marsh' }, api), /care limit/);
  assert.equal(contestedBodyAction(s, 'contested-body-mandate', { siteId: 'marsh', mode: 'central' }, api).ok, false);
  call(s, 'mandate', { siteId: 'marsh', mode: 'central', confirm: true }); assert.match(contestedBodyGuard(s, 'mobility-strip', { siteId: 'marsh' }, api), /care limit/);
  bodyTick(s, 5); assert.equal(contestedBodyGuard(s, 'mobility-strip', { siteId: 'marsh' }, api), ''); roundtrip(s);
});

test('authored upstream withdrawals affect native downstream water and operation after bounded directional delay', () => {
  const s = preparedBody(), d = CONTESTED_BODY_WATERSHEDS.find(d => d.id === 'rhine-outflow'); bodyTick(s, 1);
  const upstream = s.livingPlanet.regions.foundry, down = s.livingPlanet.regions.floodplain, start = down.pools.water;
  upstream.pending.gathered += 1000; bodyTick(s, 15);
  const p = s.contestedBody.pulses.find(p => p.linkId === d.id); assert(p.waterDelta < 0); assert.equal(down.pools.water, start); const biomass = s.sites.reduce((n, t) => n + t.biomass, 0);
  bodyTick(s, 59); assert.equal(down.pools.water, start); bodyTick(s, 1);
  assert(down.pools.water < start); assert(livingPlanetEffects(s, 'floodplain').waterMultiplier < 1); assert.equal(s.sites.reduce((n, t) => n + t.biomass, 0), biomass);
  assert.equal(s.contestedBody.pulses.filter(p => p.linkId === d.id).length, 0);
  const changed = down.pools.water; contestedBodyTick(s, bodyForecast(s), 100, api); assert.equal(down.pools.water, changed); roundtrip(s);
});

test('downstream transmission never recalls already travelling effects; actual maintained care provides recovery', () => {
  const s = preparedBody(); bodyTick(s, 1); s.livingPlanet.regions.foundry.pending.gathered += 1000; bodyTick(s, 15);
  const original = structuredClone(s.contestedBody.pulses.find(p => p.linkId === 'rhine-outflow'));
  call(s, 'watershed', { siteId: 'foundry', policy: 'reserve' }); assert.deepEqual(s.contestedBody.pulses.find(p => p.linkId === 'rhine-outflow'), original);
  call(s, 'care', { siteId: 'foundry' }); assert.equal(s.livingPlanet.regions.foundry.care.enabled, true);
  // Actual native paid upkeep and service produce the source care receipt.
  const f = bodyForecast(s); f.siteRates.foundry.livingPlanetUpkeep = .02;
  s.elapsed += 60; livingPlanetTick(s, f, 60, api); contestedBodyTick(s, f, 60, api);
  assert(s.livingPlanet.regions.foundry.care.serviceSeconds > 0); assert(s.contestedBody.pulses.some(p => p.linkId === 'rhine-outflow' && p.waterDelta > 0)); roundtrip(s);
});

test('replacement funded from the downstream reserve is native construction with consent and atomic failure', () => {
  const s = preparedBody(), source = at(s, 'foundry'), target = at(s, 'floodplain'), before = source.biomass, targetBefore = target.biomass;
  const payload = { siteId: source.id, linkId: 'rhine-outflow', kind: 'water' };
  const q = contestedBodyQuote(s, 'contested-body-support', payload, api); assert.equal(q.ok, true, q.reason); assert.equal(q.cost, 110);
  const frozen = structuredClone(s), failed = contestedBodyAction(s, 'contested-body-support', payload, { ...api, command: () => ({ ok: false, message: 'Real native construction refused.' }) }); assert.equal(failed.ok, false); assert.deepEqual(s, frozen);
  call(s, 'support', payload); assert.equal(at(s, source.id).biomass, before); assert.equal(at(s, target.id).biomass, targetBefore - 110);
  const j = s.hungerServices.jobs.at(-1); assert.equal(j.siteId, target.id); assert.equal(j.progress, 0); assert.equal(hungerServicesEffects(s, target.id).water, 0);
  s.elapsed += 80; hungerServicesTick(s, { ...bodyForecast(s), hungerServicesRates: { [j.id]: { rate: 1 } } }, 80, api);
  s.elapsed += 1; const f = bodyForecast(s); f.siteRates[target.id].hungerServicesUpkeep = .025; hungerServicesTick(s, f, 1, api);
  assert.equal(hungerServicesEffects(s, target.id).water, .15); assert.equal(contestedBodyAction(s, 'contested-body-support', payload, api).ok, false); roundtrip(s);
});

test('ending freezes state and strict restoration rejects malformed, duplicated or invented commitments', () => {
  const s = preparedBody(); call(s, 'mandate', { siteId: 'marsh', mode: 'central' }); bodyTick(s, 1); roundtrip(s);
  const corruptions = [r => r.mandates.push(structuredClone(r.mandates[0])), r => r.mandates[0].paid = 0, r => r.mandates[0].since = s.elapsed + 1, r => r.mandates[0].localGathered = Infinity, r => r.extra = true, r => r.history[0].siteId = 'unknown', r => r.watersheds[0].sentWater = -.4, r => r.links.push({ id: 'forged' })];
  for (const corrupt of corruptions) { const raw = structuredClone(s.contestedBody); corrupt(raw); assert.throws(() => restoreContestedBody(raw, s)); }
  s.ending = { id: 'test-ending' }; const before = structuredClone(s); contestedBodyTick(s, bodyForecast(s), 200, api); assert.deepEqual(s, before); assert.equal(contestedBodyAction(s, 'contested-body-mandate', { siteId: 'marsh', mode: 'distributed' }, api).ok, false);
});

test('a remote local heart cannot invent a central anchor after its physical route is severed', () => {
  const s = preparedBody(); at(s, 'marsh').organs.heart = 1;
  call(s, 'mandate', { siteId: 'marsh', mode: 'central' }); cut(s); bodyTick(s, 1);
  assert.equal(contestedBodyNetwork(s, 'marsh').connected, false); assert.equal(row(s, 'marsh').status, 'disconnected');
  assert.match(contestedBodyGuard(s, 'build', { siteId: 'marsh' }, api), /wait/);
  at(s, 'hollow').health = 0; at(s, 'hollow').owned = false;
  assert.equal(contestedBodyNetwork(s, 'marsh').connected, true, 'Only loss of the original core permits a deterministic surviving-heart fallback.');
});

test('lost anatomy permits a freshly paid mandate but cannot recreate unheard events', () => {
  const s = preparedBody(); call(s, 'mandate', { siteId: 'marsh', mode: 'central' }); cut(s); bodyTick(s, 3, bodyForecast(s, { marsh: { gather: 2 } }));
  assert.equal(row(s, 'marsh').localGathered, 6); at(s, 'marsh').health = 0; bodyTick(s, 1); assert.equal(row(s, 'marsh').status, 'lost');
  at(s, 'marsh').health = 1; s.livingConflict.cuts[0].status = 'restored'; const biomass = at(s, 'marsh').biomass;
  call(s, 'mandate', { siteId: 'marsh', mode: 'central' }); assert.equal(at(s, 'marsh').biomass, biomass - 12); assert.equal(row(s, 'marsh').localGathered, 0);
  assert(s.contestedBody.history.some(h => h.kind === 'lost')); roundtrip(s);
});

test('a queued care promise waits if destructive work was committed before its delivery', () => {
  const s = preparedBody(); call(s, 'mandate', { siteId: 'marsh', mode: 'central' }); call(s, 'mandate', { siteId: 'marsh', mode: 'care' });
  s.mobility.jobs.push({ siteId: 'marsh', kind: 'strip' }); bodyTick(s, 5); assert.equal(row(s, 'marsh').mode, 'central');
  assert.match(contestedBodyView(s, api).sites.find(r => r.siteId === 'marsh').jobs.find(j => j.id.includes('order')).reason, /already committed/);
  s.mobility.jobs.pop(); bodyTick(s, 1); assert.equal(row(s, 'marsh').mode, 'care'); roundtrip(s);
});

test('native browser fixture preserves exact physical anatomy and strict native JSON restoration', async () => {
  const { preparedContestedBodyNative } = await import('./fixtures/contested-body-fixture.js');
  const { restoreGame, getView } = await import('../src/engine.js');
  const s = await preparedContestedBodyNative(), raw = JSON.parse(JSON.stringify(s)), restored = restoreGame(raw);
  // Baseline engine is schema29 until the integrator connects the new owner.
  // Test the strict native state and the new owner independently on this branch.
  if (!restored.contestedBody) restored.contestedBody = restoreContestedBody(raw.contestedBody, restored);
  assert.deepEqual(restored, raw); const before = structuredClone(raw); getView(raw, { includePlanning: false }); assert.deepEqual(raw, before);
  const options = contestedBodyView(raw, api).sites.find(r => r.siteId === 'marsh').actions;
  assert(options.some(a => a.ok && a.action === 'contested-body-mandate'));
});

test('downstream native browser fixture has independent actual civic owners and exact restore', async () => {
  const { preparedContestedWatershedNative } = await import('./fixtures/contested-body-fixture.js');
  const { restoreGame } = await import('../src/engine.js');
  const s = await preparedContestedWatershedNative(), raw = JSON.parse(JSON.stringify(s)), restored = restoreGame(raw);
  if (!restored.contestedBody) restored.contestedBody = restoreContestedBody(raw.contestedBody, restored);
  assert.deepEqual(restored, raw); assert.notEqual(at(s, 'foundry').owner, at(s, 'floodplain').owner);
  const q = contestedBodyQuote(s, 'contested-body-support', { siteId: 'foundry', linkId: 'rhine-outflow', kind: 'water' }, api); assert(q.ok, q.reason);
});

test('downstream reconstruction records the real civic co-payment and surviving native reference', () => {
  const s = preparedBody(); s.regionalDevelopment.regions.floodplain.infrastructure = .5;
  const target = at(s, 'floodplain'), bank = s.campaign.factions[target.owner], before = bank.biomass, source = at(s, 'foundry').biomass;
  const p = { siteId: 'foundry', linkId: 'rhine-outflow', kind: 'repair' }, q = contestedBodyQuote(s, 'contested-body-support', p, api); assert(q.ok, q.reason);
  call(s, 'support', p); assert.equal(at(s, 'foundry').biomass, source); assert.equal(s.campaign.factions[target.owner].biomass, before - q.civicCost);
  assert.equal(s.regionalDevelopment.projects.at(-1).kind, 'reconstruct'); roundtrip(s);
});

test('no authority, funding, supplied cognition or explicit engine adapter means no new commitment', () => {
  const s = preparedBody(); const p = { siteId: 'marsh', mode: 'distributed' };
  for (const variant of [{ ...api, contestedBodyGuards: false }, { ...api, contestedBodyEffectsConnected: false }, { ...api, nativeTargetVisible: () => false }, { ...api, authorityReason: () => 'Foreign command.' }]) {
    const before = structuredClone(s); assert.equal(contestedBodyAction(s, 'contested-body-mandate', p, variant).ok, false); assert.deepEqual(s, before);
  }
  at(s, 'marsh').biomass = 11; assert.equal(contestedBodyAction(s, 'contested-body-mandate', p, api).ok, false);
  at(s, 'marsh').biomass = 500; at(s, 'marsh').owner = 'sibling'; assert.equal(contestedBodyAction(s, 'contested-body-mandate', p, api).ok, false);
  assert.equal(contestedBodyAction(s, 'contested-body-mandate', { siteId: { id: 'hollow' }, mode: 'central' }, api).ok, false);
});

test('a silent body records only fulfilled existing service, not an empty demand or brownout', () => {
  const s = preparedBody(); call(s, 'mandate', { siteId: 'marsh', mode: 'central' }); cut(s);
  bodyTick(s, 5, bodyForecast(s, { marsh: { service: 1, serviceDemand: 0 } })); assert.equal(row(s, 'marsh').localCare, 0);
  bodyTick(s, 5, bodyForecast(s, { marsh: { service: 1, serviceDemand: 2, maintenanceFactor: 0 } })); assert.equal(row(s, 'marsh').localCare, 0);
  bodyTick(s, 5, bodyForecast(s, { marsh: { service: 1, serviceDemand: 2 } })); assert.equal(row(s, 'marsh').localCare, 5); roundtrip(s);
});

test('global posture and coordination cannot bypass a distant interrupted mandate by selecting the heart', () => {
  const s = preparedBody(); call(s, 'mandate', { siteId: 'marsh', mode: 'central' }); cut(s); bodyTick(s, 1); s.selectedSite = 'hollow';
  for (const action of ['stance', 'coordination-move', 'project-priority', 'elaborate-concealment', 'policy-feed', 'policy-authority', 'policy-mind']) assert.match(contestedBodyGuard(s, action, { siteId: 'hollow', id: 'balanced' }, api), /must wait/, action);
  for (const action of ['select', 'pause', 'speed']) assert.equal(contestedBodyGuard(s, action, { siteId: 'marsh' }, api), '', action);
});

test('voluntary sleep or reabsorption cannot strand the final mandated nerve chamber', () => {
  const s = preparedBody(); call(s, 'mandate', { siteId: 'marsh', mode: 'central' });
  assert.match(contestedBodyGuard(s, 'body-sleep', { siteId: 'marsh', organId: 'cortex', amount: 1 }, api), /one awake/);
  assert.match(contestedBodyGuard(s, 'reabsorb', { siteId: 'marsh', id: 'cortex' }, api), /one awake/);
  at(s, 'marsh').organs.cortex = 2; assert.equal(contestedBodyGuard(s, 'body-sleep', { siteId: 'marsh', organId: 'cortex', amount: 1 }, api), '');
});

test('route blockers name the known missing chamber and every Earth region has a possible atlas route', () => {
  const s = preparedBody();
  for (const t of s.sites.filter(t => t.act !== 5)) { t.owned = t.discovered = true; t.owner = null; t.health = 1; t.ruined = false; t.organs.cortex = 1; }
  s.campaign.act = 4;
  for (const t of s.sites.filter(t => t.act !== 5)) assert.equal(contestedBodyNetwork(s, t.id).connected, true, t.id);
  // Both routes out of the actual Antarctic core lose cognition, so the named
  // next step must be one of those real missing chambers, never a guessed river.
  at(s, 'marsh').organs.cortex = 0; at(s, 'quarry').organs.cortex = 0;
  const net = contestedBodyNetwork(s, 'granary'); assert.equal(net.connected, false); assert(['marsh', 'quarry'].includes(net.blockerSiteId)); assert(net.reason.includes(at(s, net.blockerSiteId).name)); assert.match(net.reason, /Grow or wake/);
  at(s, 'quarry').discovered = false; const hidden = contestedBodyNetwork(s, 'granary'); assert(!hidden.reason.includes(at(s, 'quarry').name));
});

test('narrative responses can release a global pause while selected on a disconnected body', () => {
  const s = preparedBody(); call(s, 'mandate', { siteId: 'marsh', mode: 'central' }); cut(s); bodyTick(s, 1); s.selectedSite = 'marsh';
  for (const action of ['choice', 'event', 'story-defer', 'life-story-choice', 'earth-pressure-story-defer', 'living-earth-story-choice']) assert.equal(contestedBodyGuard(s, action, { id: 'listen' }, api), '', action);
  assert.match(contestedBodyGuard(s, 'life-story-choice', { id: 'listen', siteId: 'marsh' }, api), /must wait/);
  assert.match(contestedBodyGuard(s, 'build', { id: 'collector', siteId: 'marsh' }, api), /must wait/, 'A nested narrative construction order still needs the real regional route.');
});

test('untargeted narrative exemption still binds destructive city-crisis choices to the real protected city', () => {
  const s = preparedBody();
  for (const t of s.sites.filter(t => t.act !== 5)) { t.owned = t.discovered = true; t.owner = null; t.health = 1; t.ruined = false; t.organs.cortex = 1; }
  call(s, 'mandate', { siteId: 'metropolis', mode: 'care' }); s.event = { id: 'city_crisis' }; s.selectedSite = 'hollow';
  assert.match(contestedBodyGuard(s, 'choice', { id: 'consume' }, api), /care limit/);
  assert.equal(contestedBodyGuard(s, 'choice', { id: 'listen' }, api), '');
});

test('compensation cannot teleport upstream stock past freight and quotes the real downstream payer', () => {
  const s = preparedBody(), source = at(s, 'foundry'), target = at(s, 'floodplain'); target.biomass = 0; source.biomass = 5000;
  const p = { siteId: source.id, linkId: 'rhine-outflow', kind: 'water' }, q = contestedBodyQuote(s, 'contested-body-support', p, api);
  assert.equal(q.ok, false); assert.equal(q.payerSiteId, target.id); assert.match(q.reason, /freight/); const before = structuredClone(s);
  assert.equal(contestedBodyAction(s, 'contested-body-support', p, api).ok, false); assert.deepEqual(s, before);
  target.biomass = target.reserve = 120; s.selectedSite = source.id;
  const action = contestedBodyView(s, api).sites.find(r => r.siteId === source.id).actions.find(a => a.action === 'contested-body-support' && a.payload.kind === 'water');
  assert.equal(action.ok, true); assert(action.payer.includes(target.name)); call(s, 'support', p); assert.equal(at(s, source.id).biomass, 5000); assert.equal(at(s, target.id).biomass, 10); roundtrip(s);
});


test('explicit cognition purchases can spend an export reserve without touching paid construction or care rules', () => {
  const s = preparedBody(), t = at(s, 'marsh'); t.biomass = t.reserve = 120;
  const service = hungerServicesAction(s, 'life-hunger-service-build', { siteId: 'foundry', kind: 'remediation' }, api);
  assert(service.ok); const funded = structuredClone(s.hungerServices.jobs), spent = s.stats.spent;
  call(s, 'mandate', { siteId: t.id, mode: 'central' }); assert.equal(t.biomass, 108); assert.equal(t.reserve, 120);
  call(s, 'redundancy', { siteId: t.id, targetId: 'hollow' }); assert.equal(t.biomass, 60); assert.equal(t.reserve, 120);
  assert.equal(s.stats.spent - spent, 60); assert.deepEqual(s.hungerServices.jobs, funded);
  cut(s); bodyTick(s, 1); s.livingConflict.cuts[0].status = 'restored';
  call(s, 'reconcile', { siteId: t.id }); assert.equal(t.biomass, 60, 'A free reconciliation does not require refilling an export target.');
  at(s, 'foundry').biomass = at(s, 'foundry').reserve = 120;
  const care = contestedBodyQuote(s, 'contested-body-care', { siteId: 'foundry' }, api);
  assert.equal(care.ok, false); assert.match(care.reason, /reserve/, 'The native habitat-care floor is unchanged.');
  at(s, 'quarry').biomass = 11; at(s, 'quarry').reserve = 0;
  assert.equal(contestedBodyAction(s, 'contested-body-mandate', { siteId: 'quarry', mode: 'central' }, api).ok, false, 'No held construction material can be borrowed to cover a short local stock.');
  roundtrip(s);
});
