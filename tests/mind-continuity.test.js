import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/engine.js';
import { distributedBodyAction, distributedBodyInstinctPlan, distributedBodyTick, distributedBodyWork } from '../src/distributed-body.js';
import { createMindContinuity, restoreMindContinuity, mindContinuityActionQuote, mindContinuityAction,
  mindContinuityCoordinates, mindContinuityControlReason, mindContinuityDecisionReason, mindContinuityLocalAttention,
  mindContinuityLocalUsedAttention, mindContinuityLocalAllocation, mindContinuityWithLocalInstinct, mindContinuityWithLocalWork, mindContinuityLocalSite, mindContinuityLoseSite,
  mindContinuityTick, mindContinuityReceiveReport, mindContinuitySiteProjection, mindContinuityForcesProjection,
  mindContinuityActorProjection, mindContinuityHumanAgendaProjection, mindContinuityView } from '../src/mind-continuity.js';
const at = (s, id = 'marsh') => s.sites.find(t => t.id === id);
const api = { mindContinuityRoute: (s, from, to) => at(s, from)?.neighbors.includes(to) ? [from, to] : null,
  authorityReason: mindContinuityControlReason,
  distributedBodySleepReason: () => '', distributedBodyImpact: () => ({ before: { maintenanceFactor: 1, service: 1 }, after: { maintenanceFactor: 1, service: 1 } }) };
function life() {
  const s = createGame(); s.event = null; s.elapsed = 20; s.discoveries = ['rooting', 'language'];
  for (const id of ['hollow', 'marsh']) Object.assign(at(s, id), { owned: true, discovered: true, biomass: 500, reserve: 40 });
  at(s).organs.cortex = 1; at(s).organs.feeder = 1; at(s).organCosts.cortex = [55]; at(s).organCosts.feeder = [18];
  s.mindContinuity = createMindContinuity(s); return s;
}
function tick(s, dt = 5, hooks = api) { s.elapsed += dt; mindContinuityTick(s, {}, dt, hooks); }
function action(s, name, hooks = api) { const r = mindContinuityAction(s, name, { siteId: 'marsh' }, hooks); assert.equal(r.ok, true, r.reason); return r; }
function roundtrip(s) { assert.deepEqual(restoreMindContinuity(structuredClone(s.mindContinuity), s), s.mindContinuity); }
function native(s) { const copy = structuredClone(s); delete copy.mindContinuity; return copy; }
function instinct(s, changes = {}) {
  const r = distributedBodyAction(s, 'body-instinct', { siteId: 'marsh', kind: 'seasonal', organId: 'feeder', enabled: true, reserve: 40, sleepBelow: 100, wakeAbove: 300, budget: 100, maxRuns: 2, ...changes }, api); assert.equal(r.ok, true, r.reason);
}

test('migration is prospective and leaves discoveries, prior history and all native ledgers intact', () => {
  const s = life(); s.elapsed = 100; s.log.push({ text: 'A true earlier event' }); const old = structuredClone(s);
  const m = restoreMindContinuity(undefined, s); assert.equal(m.createdAt, 100); assert.deepEqual(m.reports, []); assert.deepEqual(m.history, []); assert.deepEqual(m.bodies, []); assert.deepEqual(s, old);
});
test('default connected bodies remain centrally controllable without new route requirements', () => {
  const s = life(); assert.equal(mindContinuityCoordinates(s, 'marsh'), true); assert.equal(mindContinuityControlReason(s, 'marsh'), '');
  assert.equal(mindContinuitySiteProjection(s, 'marsh').information.status, 'direct'); roundtrip(s);
});
test('separation changes control and central attention ownership but creates no material, mind or people', () => {
  const s = life(), old = native(s); action(s, 'mind-isolate');
  assert.deepEqual(native(s), old); assert.equal(s.campaign.daughters.length, 0); assert.equal(mindContinuityCoordinates(s, 'marsh'), false);
  assert.match(mindContinuityControlReason(s, 'marsh'), /isolated/); assert.equal(mindContinuityCoordinates(s, 'hollow'), true); roundtrip(s);
});
test('quotes and views are pure and expose exact scoped action payloads', () => {
  const s = life(), old = structuredClone(s); const q = mindContinuityActionQuote(s, 'mind-autonomy', { siteId: 'marsh' }, api);
  assert.equal(q.ok, true); assert.equal(q.cost, 0); assert.deepEqual(q.path, ['hollow', 'marsh']); mindContinuityView(s, api); mindContinuityForcesProjection(s, api); assert.deepEqual(s, old);
});
test('separation fails atomically for sleeping thought, no central heart, foreign command and missing routes', () => {
  for (const edit of [s => at(s).organs.cortex = 0, s => at(s, 'hollow').core = false, s => at(s).owner = 'cities', s => s.campaign.daughters.push({ id: 'ash', name: 'Ash', status: 'independent', holdings: ['marsh'] }), s => s.discoveries = []]) {
    const s = life(); edit(s); const old = structuredClone(s); assert.equal(mindContinuityAction(s, 'mind-isolate', { siteId: 'marsh' }, api).ok, false); assert.deepEqual(s, old);
  }
  const s = life(), old = structuredClone(s); assert.equal(mindContinuityAction(s, 'mind-isolate', { siteId: 'marsh' }, {}).ok, false); assert.deepEqual(s, old);
});
test('existing work and supplied operations block unsupported separation', () => {
  for (const edit of [s => s.projects.push({ siteId: 'marsh', kind: 'research' }), s => s.hungerIncorporation.jobs.push({ siteId: 'marsh', status: 'building' }), s => s.forces.operations.push({ actorId: 'player', sourceId: 'marsh', status: 'moving' })]) {
    const s = life(); edit(s); assert.equal(mindContinuityActionQuote(s, 'mind-isolate', { siteId: 'marsh' }, api).ok, false);
  }
});
test('payload fields cannot forge local control or change another scope', () => {
  const s = life(); assert.equal(mindContinuityAction(s, 'mind-isolate', { siteId: 'marsh', local: true }, api).ok, false);
  action(s, 'mind-isolate'); assert.match(mindContinuityDecisionReason(s, 'build', { siteId: 'marsh', local: true }, api), /isolated/);
  assert.match(mindContinuityDecisionReason(s, 'fleet-unload', { siteId: 'hollow', targetId: 'marsh' }, api), /isolated/);
});
test('isolated body updates become local memory, not central current facts', () => {
  const s = life(); action(s, 'mind-isolate'); const first = mindContinuitySiteProjection(s, 'marsh', api); at(s).biomass = 123; at(s).health = .6; tick(s);
  const v = mindContinuitySiteProjection(s, 'marsh', api); assert.equal(v.information.status, 'dated'); assert.equal(v.biomass, first.biomass); assert.equal(v.health, first.health);
  assert.equal(s.mindContinuity.bodies[0].localReports.find(r => r.siteId === 'marsh').facts.biomass, 123);
  assert.equal(mindContinuityView(s, api).bodies[0].localAttention, null); assert.equal(mindContinuityActionQuote(s, 'mind-reunite', { siteId: 'marsh' }, api).localAttention, null); roundtrip(s);
});
test('local outcomes and actual inherited promises arrive only through real reunion', () => {
  const s = life(); s.livingEarthStory.promises.push({ id: 'local-duty', siteId: 'marsh', type: 'support-service', status: 'active', endedAt: null });
  action(s, 'mind-isolate'); s.elapsed += 2; s.livingEarthStory.promises[0].status = 'breached'; s.livingEarthStory.promises[0].endedAt = s.elapsed; tick(s);
  assert.equal(s.mindContinuity.bodies[0].experiences.length, 1); assert.equal(mindContinuityView(s, api).bodies[0].experiences.length, 0);
  const noRoute = { ...api, mindContinuityRoute: () => null }; const old = structuredClone(s); assert.equal(mindContinuityAction(s, 'mind-reunite', { siteId: 'marsh' }, noRoute).ok, false); assert.deepEqual(s, old);
  action(s, 'mind-reunite'); assert.equal(mindContinuityView(s, api).bodies[0].experiences.length, 1); assert.equal(s.livingEarthStory.promises[0].status, 'breached'); assert.equal(s.mindContinuity.bodies[0].promises[0].status, 'active');
  assert.equal(mindContinuityCoordinates(s, 'marsh'), true); tick(s); assert.equal(s.mindContinuity.bodies[0].experiences.length, 1); roundtrip(s);
});
test('autonomy shares observed conditions only while the actual connection survives', () => {
  const s = life(); action(s, 'mind-autonomy'); at(s).biomass = 321; tick(s); assert.equal(mindContinuitySiteProjection(s, 'marsh', api).biomass, 321);
  const broken = { ...api, mindContinuityRoute: () => null }; at(s).biomass = 100; tick(s, 5, broken);
  assert.equal(mindContinuitySiteProjection(s, 'marsh', broken).biomass, 321); assert.equal(mindContinuityControlReason(s, 'marsh').includes('local decision'), true);
  assert.equal(mindContinuitySiteProjection(s, 'marsh', api).biomass, 100);
});
test('reunion cannot seize an independent daughter or a changed civic owner', () => {
  const s = life(); action(s, 'mind-isolate'); s.campaign.daughters.push({ id: 'ash', name: 'Ash', status: 'independent', holdings: ['marsh'] });
  assert.equal(mindContinuityActionQuote(s, 'mind-reunite', { siteId: 'marsh' }, api).ok, false); s.campaign.daughters = []; at(s).owner = 'cities'; assert.equal(mindContinuityActionQuote(s, 'mind-reunite', { siteId: 'marsh' }, api).ok, false);
});
test('route validation rejects phantom edges and another isolated intermediary', () => {
  const s = life(); assert.equal(mindContinuityActionQuote(s, 'mind-isolate', { siteId: 'marsh' }, { ...api, mindContinuityRoute: () => ['hollow', 'city', 'marsh'] }).ok, false);
  action(s, 'mind-isolate'); Object.assign(at(s, 'reservoir'), { owned: true, discovered: true }); at(s, 'reservoir').organs.cortex = 1;
  assert.equal(mindContinuityActionQuote(s, 'mind-isolate', { siteId: 'reservoir' }, { ...api, mindContinuityRoute: () => ['hollow', 'marsh', 'reservoir'] }).ok, false);
});
test('local attention uses operating anatomy, excludes sleeping chambers and has no free base slot', () => {
  const s = life(); assert.equal(mindContinuityLocalAttention(s, 'marsh'), 2); at(s).organs.deepcortex = 1; assert.equal(mindContinuityLocalAttention(s, 'marsh'), 8);
  s.distributedBody.sleepers.push({ siteId: 'marsh', organId: 'cortex', amount: 1, since: s.elapsed }); assert.equal(mindContinuityLocalAttention(s, 'marsh'), 6);
  s.distributedBody.sleepers.push({ siteId: 'marsh', organId: 'deepcortex', amount: 1, since: s.elapsed }); assert.equal(mindContinuityLocalAttention(s, 'marsh'), 0);
});
test('local allocations share the one real local capacity and cannot use another body’s surplus', () => {
  const s = life(); action(s, 'mind-isolate'); const work = [{ id: 'a', siteId: 'marsh', attention: 2 }, { id: 'b', siteId: 'marsh', attention: 1 }, { id: 'c', siteId: 'hollow', attention: 1 }];
  assert.deepEqual(mindContinuityLocalAllocation(s, 'marsh', work), { a: true, b: false }); assert.equal(mindContinuityLocalUsedAttention(s, 'marsh'), 0);
});
test('trusted instinct context bypasses contact only, restores after errors and limits actions', () => {
  const s = life(); instinct(s); action(s, 'mind-isolate'); let called = false;
  mindContinuityWithLocalInstinct(s, 'marsh', api, local => { called = true; assert.equal(mindContinuityLocalSite(s), 'marsh'); assert.equal(local.attention(s), 2); assert.equal(local.authorityReason(s, at(s)), ''); assert.ok(local.authorityReason(s, at(s, 'hollow'))); assert.match(mindContinuityDecisionReason(s, 'research', { siteId: 'marsh' }), /only/); });
  assert.equal(called, true); assert.equal(mindContinuityLocalSite(s), null);
  assert.throws(() => mindContinuityWithLocalInstinct(s, 'marsh', api, () => { throw Error('test'); })); assert.equal(mindContinuityLocalSite(s), null); assert.match(mindContinuityControlReason(s, 'marsh'), /isolated/);
});
test('funded native local instinct spends actual reserve and obeys the original hard limits', () => {
  const s = life(); instinct(s, { budget: 1, maxRuns: 1 }); at(s).feedstock = 50; action(s, 'mind-isolate'); const before = at(s).biomass;
  const r = mindContinuityWithLocalInstinct(s, 'marsh', api, local => {
    const p = distributedBodyInstinctPlan(s, 'marsh', local); assert.equal(p.status, 'ready'); assert.equal(p.cost, 1);
    const result = distributedBodyAction(s, p.action, p.payload, local); if (result.ok) { s.distributedBody.instincts[0].runs++; s.distributedBody.instincts[0].spent += p.cost; } return result;
  });
  assert.equal(r.ok, true); assert.equal(at(s).biomass, before - 1); assert.equal(s.stats.lost, 1);
  assert.equal(mindContinuityWithLocalInstinct(s, 'marsh', api, local => distributedBodyInstinctPlan(s, 'marsh', local)).status, 'limited'); roundtrip(s);
});
test('local context refuses absent policy, lost civic permission, foreign ownership and missing cognition', () => {
  const s = life(); action(s, 'mind-isolate'); assert.equal(mindContinuityWithLocalInstinct(s, 'marsh', api, () => assert.fail()).ok, false);
  s.mindContinuity.bodies[0].mode = 'central'; s.mindContinuity.bodies[0].reunitedAt = s.elapsed; instinct(s); s.mindContinuity.bodies[0].mode = 'isolated'; s.mindContinuity.bodies[0].reunitedAt = null;
  at(s).owner = 'cities'; assert.equal(mindContinuityWithLocalInstinct(s, 'marsh', api, () => assert.fail()).ok, false); at(s).owner = null; at(s).organs.cortex = 0;
  assert.equal(mindContinuityWithLocalInstinct(s, 'marsh', api, () => assert.fail()).ok, false);
});
test('geographic discovery alone reveals no current foreign facts or hidden force plans', () => {
  const s = life(); const t = at(s, 'city'); t.discovered = true; t.biomass = 98765; t.population = 1000;
  s.forces.groups.push({ id: 'secret', actorId: 'cities', formId: 'warden', capital: [50], biomass: 700, readiness: 1, location: { kind: 'site', siteId: 'city' } });
  const v = mindContinuitySiteProjection(s, t, api); assert.equal(v.information.status, 'unknown'); for (const key of ['population', 'industry', 'biomass', 'forces', 'owner']) assert.equal(v[key], null);
  assert.deepEqual(mindContinuityForcesProjection(s, api), []); assert.equal(mindContinuityActorProjection(s, 'cities', api).biomass, null);
});
test('actual local senses give dated public facts but never a foreign treasury or private anatomy', () => {
  const s = life(), t = at(s, 'reservoir'); t.discovered = true; t.population = 80; t.biomass = 888; at(s).organs.senses = 1; tick(s);
  let v = mindContinuitySiteProjection(s, t, api); assert.equal(v.information.status, 'local'); assert.equal(v.population, 80); assert.equal(v.biomass, null); assert.equal(v.organs, null);
  action(s, 'mind-isolate'); t.population = 2; tick(s); v = mindContinuitySiteProjection(s, t, api); assert.equal(v.population, 80); assert.equal(v.information.status, 'dated');
  action(s, 'mind-reunite'); assert.equal(mindContinuitySiteProjection(s, t, api).population, 2); roundtrip(s);
});
test('isolated local scout/sense discoveries cannot leak their existence into central force rows', () => {
  const s = life(), t = at(s, 'reservoir'); t.discovered = true; at(s).organs.senses = 1; action(s, 'mind-isolate');
  s.forces.groups.push({ id: 'new-guard', actorId: 'cities', formId: 'warden', capital: [20], readiness: .5, location: { kind: 'site', siteId: t.id } }); tick(s);
  assert.equal(mindContinuityForcesProjection(s, api).some(g => g.id === 'new-guard'), false); action(s, 'mind-reunite'); assert.equal(mindContinuityForcesProjection(s, api).some(g => g.id === 'new-guard'), true); roundtrip(s);
});
test('contact reports require native receipts, connected recipients and prospective original dates', () => {
  const s = life(); at(s, 'city').discovered = true; const receipt = { id: 'inspection-1', siteId: 'city', observerSiteId: 'hollow', observedAt: 20, facts: { population: 90, owner: 'cities' } };
  assert.equal(mindContinuityReceiveReport(s, receipt, api).ok, false);
  const hooks = { ...api, mindContinuityReportSource: () => true }; assert.equal(mindContinuityReceiveReport(s, receipt, hooks).ok, true);
  at(s, 'city').population = 4000; tick(s); const v = mindContinuitySiteProjection(s, 'city', api); assert.equal(v.population, 90); assert.equal(v.information.status, 'contact'); assert.equal(v.information.observedAt, 20); assert.equal(v.information.current, false);
  assert.equal(mindContinuityReceiveReport(s, { ...receipt, observedAt: 19 }, hooks).ok, false); assert.equal(mindContinuityReceiveReport(s, { ...receipt, facts: { biomass: 800 } }, hooks).ok, false); roundtrip(s);
});
test('older arriving contact information cannot overwrite a newer received observation', () => {
  const s = life(); at(s, 'city').discovered = true; s.elapsed = 40; const hooks = { ...api, mindContinuityReportSource: () => true };
  const receipt = { id: 'new', siteId: 'city', observerSiteId: 'hollow', observedAt: 35, facts: { population: 70 } };
  assert.equal(mindContinuityReceiveReport(s, receipt, hooks).ok, true); assert.equal(mindContinuityReceiveReport(s, { ...receipt, id: 'old', observedAt: 21, facts: { population: 99 } }, hooks).ok, true);
  assert.equal(mindContinuitySiteProjection(s, 'city', api).population, 70);
});
test('human agenda projection removes live private plans, treasury, evidence and hidden reputation', () => {
  const s = life(), view = { visible: true, actors: [{ id: 'cities', name: 'Cities', biomass: 500, plans: [{ secret: true }], reputation: { trust: 80 } }], plans: [{ secret: true }], history: [{ hidden: true }], planHistory: { hidden: true }, contracts: [], offers: [] };
  const old = structuredClone(view), v = mindContinuityHumanAgendaProjection(s, view, api); assert.equal(v.actors[0].biomass, null); assert.equal(v.actors[0].reputation, undefined); assert.deepEqual(v.plans, []); assert.deepEqual(v.history, []); assert.equal(v.planHistory, null); assert.deepEqual(view, old);
});
test('repeated ticks and repeat reunion do not replay sharing or manufacture a second protagonist', () => {
  const s = life(); action(s, 'mind-isolate'); tick(s); const old = structuredClone(s); mindContinuityTick(s, {}, 5, api); assert.deepEqual(s, old);
  action(s, 'mind-reunite'); const after = structuredClone(s); assert.equal(mindContinuityAction(s, 'mind-reunite', { siteId: 'marsh' }, api).ok, false); assert.deepEqual(s, after); assert.equal(s.mindContinuity.bodies.length, 1);
});
test('strict restoration rejects forged shapes, future dates, private foreign fields and invented discoveries', () => {
  const s = life(); action(s, 'mind-isolate'); tick(s); roundtrip(s);
  for (const edit of [m => m.extra = true, m => m.bodies.push(structuredClone(m.bodies[0])), m => m.bodies[0].discoveries.push('fabricated'), m => m.reports[0].observedAt = 1e8, m => m.bodies[0].mode = 'daughter', m => m.reports[0].facts.biomass = -1, m => m.bodies[0].experiences.push({ key: 'fake', at: s.elapsed, kind: 'invented', sourceId: 'fake', detail: 'fake', receivedAt: null })]) {
    const raw = structuredClone(s.mindContinuity); edit(raw); assert.throws(() => restoreMindContinuity(raw, s), /malformed/);
  }
});


test('lost private memory cannot be resurrected by replacement anatomy at the same place', () => {
  const s = life(); action(s, 'mind-isolate'); s.elapsed += 1;
  s.distributedBody.history.push({ siteId: 'marsh', time: s.elapsed, kind: 'sleep', detail: 'One real paid organ slept.' }); tick(s);
  assert.equal(s.mindContinuity.bodies[0].experiences.length, 1); assert.equal(mindContinuityLoseSite(s, 'marsh'), true); assert.equal(mindContinuityLoseSite(s, 'marsh'), false);
  Object.assign(at(s), { owned: false, ruined: true, health: 0 }); tick(s); roundtrip(s);
  Object.assign(at(s), { owned: true, ruined: false, health: 1 });
  assert.equal(mindContinuityAction(s, 'mind-reunite', { siteId: 'marsh' }, api).ok, false); assert.equal(mindContinuityView(s, api).bodies[0].experiences.length, 0);
  action(s, 'mind-isolate'); assert.equal(s.mindContinuity.bodies[0].experiences.length, 0); roundtrip(s);
});
test('paid local waking uses real local attention, energy allocation and retained policy bounds', () => {
  const s = life(); instinct(s); at(s).feedstock = 50;
  const asleep = distributedBodyAction(s, 'body-sleep', { siteId: 'marsh', organId: 'feeder', amount: 1 }, api); assert.equal(asleep.ok, true);
  action(s, 'mind-isolate'); at(s).feedstock = 400;
  const hooks = { ...api, projectReason: (state, cost, t, need) => mindContinuityLocalSite(state) === t.id && mindContinuityLocalUsedAttention(state, t) + need <= mindContinuityLocalAttention(state, t) ? '' : 'No local attention' };
  const before = at(s).biomass;
  mindContinuityWithLocalInstinct(s, 'marsh', hooks, local => { const p = distributedBodyInstinctPlan(s, 'marsh', local); assert.equal(p.action, 'body-wake'); assert.equal(distributedBodyAction(s, p.action, p.payload, local).ok, true); });
  const j = distributedBodyWork(s)[0]; assert.equal(at(s).biomass, before - j.cost); assert.equal(mindContinuityLocalUsedAttention(s, 'marsh'), 1); assert.equal(mindContinuityLocalAllocation(s, 'marsh')[j.id], true);
  s.distributedBody.instincts[0].enabled = false;
  mindContinuityWithLocalWork(s, j, hooks, local => { assert.match(mindContinuityDecisionReason(s, 'body-wake', { siteId: 'marsh' }), /only/); distributedBodyTick(s, { distributedBodyRates: { [j.id]: { rate: 0 } } }, 1, local); }); assert.equal(j.progress, 0);
  s.elapsed += j.duration;
  mindContinuityWithLocalWork(s, j, hooks, local => distributedBodyTick(s, { distributedBodyRates: { [j.id]: { rate: 1 } } }, j.duration, local));
  assert.equal(j.status, 'completed'); assert.equal(mindContinuityLocalUsedAttention(s, 'marsh'), 0); assert.equal(mindContinuityLocalSite(s), null); roundtrip(s);
});
test('local logs remain private while isolated and are delivered through the dated memory view', () => {
  const s = life(); instinct(s); at(s).feedstock = 50; action(s, 'mind-isolate'); let messages = 0;
  mindContinuityWithLocalInstinct(s, 'marsh', { ...api, note: () => messages++ }, local => distributedBodyAction(s, 'body-sleep', { siteId: 'marsh', organId: 'feeder', amount: 1 }, local));
  assert.equal(messages, 0); tick(s); assert.equal(mindContinuityView(s, api).bodies[0].experiences.length, 0); action(s, 'mind-reunite'); assert.ok(mindContinuityView(s, api).bodies[0].experiences.length > 0); roundtrip(s);
});
test('native experience sources are checked rather than accepting fabricated dated testimony', () => {
  const s = life(); action(s, 'mind-isolate'); tick(s);
  const raw = structuredClone(s.mindContinuity); raw.bodies[0].experiences.push({ key: 'life:made-up', at: s.elapsed, kind: 'outcome', sourceId: 'made-up', detail: 'Invented outcomes', receivedAt: null });
  assert.throws(() => restoreMindContinuity(raw, s), /malformed/);
});


test('fresh microscopic life has immediate own-body perception and central control without cognition', () => {
  const s = createGame(); s.mindContinuity = createMindContinuity(s);
  assert.equal(at(s, 'hollow').organs.cortex, 0); assert.equal(mindContinuityControlReason(s, 'hollow'), ''); assert.equal(mindContinuityCoordinates(s, 'hollow'), true);
  assert.equal(mindContinuityDecisionReason(s, 'build', { siteId: 'hollow' }, api), '');
  const v = mindContinuitySiteProjection(s, 'hollow', api); assert.equal(v.information.status, 'direct'); assert.equal(v.biomass, at(s, 'hollow').biomass); assert.equal(v.feedstock, at(s, 'hollow').feedstock); roundtrip(s);
});
test('an ordinary old connected life gets no new route, work or cognition restrictions', () => {
  const s = life(); delete s.mindContinuity; s.projects.push({ siteId: 'marsh', kind: 'research' }); at(s).organs.cortex = 0;
  const old = native(s); s.mindContinuity = restoreMindContinuity(undefined, s);
  assert.equal(mindContinuityDecisionReason(s, 'build', { siteId: 'marsh' }), ''); assert.equal(mindContinuitySiteProjection(s, 'marsh').information.current, true); assert.deepEqual(native(s), old);
});
test('observed paid safeguards retain exact native cooperation controls while isolated rows use dated known terms', () => {
  const s = life(), c = { id: 'safeguard', actorId: 'cities', siteId: 'marsh', sourceId: 'marsh', status: 'probation', openedAt: 20, playerPaid: 20, inspectionPaid: 10, verifiedSeconds: 30, requiredSeconds: 60, supportTransferred: 0, reason: '', cooperateReason: '', supportReason: 'Earn cooperation first.', closeReason: '', supportAmount: 40 };
  s.humanAgendas.contracts.push({ ...c });
  const raw = () => ({ visible: true, contracts: [{ ...s.humanAgendas.contracts[0] }], actors: [{ id: 'cities', name: 'Cities' }], offers: [], plans: [] });
  let v = mindContinuityHumanAgendaProjection(s, raw(), api); assert.equal(v.contracts[0].cooperateReason, ''); assert.equal(v.contracts[0].supportAmount, 40); assert.equal(v.contracts[0].inspectionPaid, 10);
  action(s, 'mind-isolate'); s.humanAgendas.contracts[0].verifiedSeconds = 60; s.humanAgendas.contracts[0].status = 'cooperating'; tick(s);
  v = mindContinuityHumanAgendaProjection(s, raw(), api); assert.equal(v.contracts[0].verifiedSeconds, 30); assert.equal(v.contracts[0].status, 'probation'); assert.match(v.contracts[0].cooperateReason, /dated/); assert.equal(v.contracts[0].information.current, false);
  action(s, 'mind-reunite'); v = mindContinuityHumanAgendaProjection(s, raw(), api); assert.equal(v.contracts[0].status, 'cooperating'); assert.equal(v.contracts[0].cooperateReason, ''); roundtrip(s);
});
