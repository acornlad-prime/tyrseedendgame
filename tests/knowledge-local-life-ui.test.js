import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, act, getView, ORGANS } from '../src/engine.js';
import { experiencePlansAction, experiencePlansView } from '../src/experience-plans.js';
import { experiencePlansPanel } from '../src/experience-plans-ui.js';
import { lifeRhythmAction, lifeRhythmView } from '../src/life-rhythm.js';
import { hungerServicesAction, hungerServicesTick, hungerServicesView } from '../src/hunger-services.js';
import { evolutionExpeditionsAction, evolutionExpeditionsTick, evolutionExpeditionsView } from '../src/evolution-expeditions.js';
import { prepareEvolutionExpeditionsFixture } from '../scripts/helpers/evolution-expeditions-fixture.mjs';
import { localLifePlansPanel, localLifeProgramsPanel, localStandingOrdersPanel, localEnvironmentalServicesPanel, localActiveExpeditionsPanel } from '../src/knowledge-local-life-ui.js';

const at = (s, id = 'hollow') => s.sites.find(row => row.id === id);
const scoped = controls => ({ presentation: { partial: true, selectedDetail: 'current', localControls: controls } });
const decode = value => value.replaceAll('&quot;', '"').replaceAll('&#39;', "'").replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
function control(html, action, predicate = () => true) {
  const matches = [...html.matchAll(/<button\b([^>]*data-action="([^"]+)"[^>]*data-life-payload="([^"]+)"[^>]*)>/g)];
  const row = matches.find(match => match[2] === action && !/\sdisabled(?:\s|$)/.test(match[1]) && predicate(JSON.parse(decode(match[3]))));
  assert(row, `An enabled ${action} control must be reachable`);
  return JSON.parse(decode(row[3]));
}
function prepared() {
  const s = createGame('hollow', { initializeMicrobial: false });
  s.campaign.act = 2; s.discoveries.push('rooting'); s.event = null;
  for (const id of ['hollow', 'marsh']) {
    const site = at(s, id); Object.assign(site, { owned: true, discovered: true, biomass: 3000, baseEnergy: 30 });
    site.organs.cortex = 1; site.organCosts.cortex = [ORGANS.find(row => row.id === 'cortex').cost];
  }
  assert.equal(act(s, 'mind-isolate', { siteId: 'marsh' }).ok, true);
  s.selectedSite = 'hollow'; assert.equal(getView(s, { includePlanning: false }).presentation.partial, true);
  return s;
}
const planApi = { command: act, home: s => at(s) };
function planModel(s) {
  const model = experiencePlansView(s, planApi);
  return { ...model, sites: model.sites.filter(row => row.id === 'hollow'), vessels: [], plans: model.plans.filter(row => row.siteId === 'hollow'), recordedPlans: [] };
}

test('partial Body restores exact native plan edit, approve, pause and cancel controls', () => {
  const s = prepared();
  assert.equal(experiencePlansAction(s, 'life-plan-create', { goalId: 'shore', layoutId: 'compact', siteId: 'hollow', researchSiteId: 'hollow', budget: 1000, reserve: 40, researchReserve: 40, vesselId: null, provision: 0 }, planApi).ok, true);
  const plan = s.experiencePlans.plans[0], view = scoped({ experiencePlans: planModel(s) }), before = structuredClone(s);
  const html = localLifePlansPanel(s, view);
  assert.equal(html, experiencePlansPanel({}, { experiencePlans: view.presentation.localControls.experiencePlans }));
  assert.match(html, /data-life-form="life-plan-edit"/);
  assert.match(html, new RegExp(`name="id" value="${plan.id}"`));
  assert.equal(experiencePlansAction(s, 'life-plan-approve', control(html, 'life-plan-approve'), planApi).ok, true);
  assert.equal(plan.budget, 1000); assert.equal(at(s).biomass, before.sites.find(row => row.id === 'hollow').biomass, 'approval does not invent a payment');
  assert.equal(experiencePlansAction(s, 'life-plan-pause', control(html, 'life-plan-pause'), planApi).ok, true);
  assert.equal(plan.status, 'paused');
  assert.equal(experiencePlansAction(s, 'life-plan-edit', { id: plan.id, budget: 1200 }, planApi).ok, true);
  assert.equal(plan.budget, 1200);
  assert.equal(experiencePlansAction(s, 'life-plan-cancel', control(html, 'life-plan-cancel'), planApi).ok, true);
  assert.equal(plan.status, 'cancelled');
});

test('partial Life standing orders retain exact configuration, enable, disable and reset semantics', () => {
  const s = prepared(), model = lifeRhythmView(s), order = model.orders[0];
  Object.assign(model, { sites: model.sites.filter(row => row.id === 'hollow'), vessels: [], groups: [], cohorts: [], commitments: [], opportunities: [], situations: [], history: [], transition: null, coda: null });
  const before = structuredClone([s, model]), html = localStandingOrdersPanel(s, scoped({ lifeRhythm: model }));
  assert.deepEqual([s, model], before); assert.match(html, /data-life-form="life-rhythm-configure"/);
  assert.match(html, /Continuing upkeep remains real and is outside the command budget/);
  assert.equal(lifeRhythmAction(s, 'life-rhythm-configure', { id: order.id, budget: 321, maxRuns: 2 }).ok, true);
  const toggle = control(html, 'life-rhythm-toggle', p => p.id === order.id), reset = control(html, 'life-rhythm-reset', p => p.id === order.id);
  assert.equal(lifeRhythmAction(s, 'life-rhythm-toggle', toggle).ok, true);
  assert.equal(s.lifeRhythm.orders[0].enabled, true);
  assert.equal(lifeRhythmAction(s, 'life-rhythm-reset', reset).ok, false, 'native reset still requires disabling the order');
  assert.equal(lifeRhythmAction(s, 'life-rhythm-toggle', toggle).ok, true);
  assert.equal(lifeRhythmAction(s, 'life-rhythm-reset', reset).ok, true);
  assert.equal(s.lifeRhythm.orders[0].budget, 321);
  assert.equal(at(s).biomass, before[0].sites.find(row => row.id === 'hollow').biomass);
});

test('local service controls retain actual prices and explicit destructive ending terms', () => {
  const s = prepared(), api = { frontierSpaceReason: () => '' }, reserve = at(s).biomass;
  const render = () => localEnvironmentalServicesPanel(s, scoped({ hungerServices: { ...hungerServicesView(s, api), jobs: hungerServicesView(s, api).jobs.filter(row => row.siteId === 'hollow') } }));
  const html = render(), payload = control(html, 'life-hunger-service-build', p => p.kind === 'carbon');
  assert.deepEqual(payload, { kind: 'carbon', siteId: 'hollow' }); assert.match(html, /180 local biomass/);
  assert.equal(hungerServicesAction(s, 'life-hunger-service-build', payload, api).ok, true);
  assert.equal(at(s).biomass, reserve - 180);
  const job = s.hungerServices.jobs[0]; s.elapsed += 120;
  hungerServicesTick(s, { hungerServicesRates: { [job.id]: { rate: 1 } } }, 120, api);
  s.elapsed += 10; hungerServicesTick(s, { siteRates: { hollow: { hungerServicesUpkeep: .04, maintenanceFactor: 1, service: 1 } } }, 10, api);
  const endHtml = render(); assert.match(endHtml, /Ending completed storage releases its carbon or contaminants/);
  assert.equal(hungerServicesAction(s, 'life-hunger-service-end', { id: job.id }, api).ok, false);
  assert.deepEqual(control(endHtml, 'life-hunger-service-end'), { id: job.id, confirm: true });
  assert.equal(hungerServicesAction(s, 'life-hunger-service-end', control(endHtml, 'life-hunger-service-end'), api).ok, true);
  assert.equal(job.released, 5); assert.equal(job.status, 'ended');
});

test('active expedition choices, retreat and recovered-lead research keep native IDs and material costs', () => {
  const api = { note() {}, route: () => true, projectReason: () => '' };
  function start() {
    const s = prepareEvolutionExpeditionsFixture({ native: false }), offer = evolutionExpeditionsView(s, api).available[0];
    assert.equal(evolutionExpeditionsAction(s, 'life-expedition-start', { id: offer.id, groupId: offer.groups[0].id, kitId: 'light' }, api).ok, true);
    return s;
  }
  const record = s => s.evolutionExpeditions.records[0];
  function finish(s) { const r = record(s); while (r.work) { s.elapsed++; evolutionExpeditionsTick(s, { evolutionExpeditionsRates: { [r.id]: { rate: 1 } } }, 1, api); } }
  const render = s => { const model = evolutionExpeditionsView(s, api); return localActiveExpeditionsPanel(s, scoped({ evolutionExpeditions: { ...model, available: [] } })); };
  const s = start(); finish(s); const r = record(s), html = render(s), supplies = r.supplies;
  const choice = control(html, 'life-expedition-choose', p => p.choiceId === 'wait');
  assert.deepEqual(choice, { id: r.id, choiceId: 'wait' });
  assert.equal(evolutionExpeditionsAction(s, 'life-expedition-choose', choice, api).ok, true);
  assert.equal(r.supplies, supplies - 18);
  assert.match(html, /Retreat costs up to 10 remaining supplies/);
  assert.equal(evolutionExpeditionsAction(s, 'life-expedition-retreat', control(html, 'life-expedition-retreat'), api).ok, true);
  assert.equal(r.supplies, supplies - 28);
  const t = start(); finish(t);
  for (const id of ['wait', 'trace', 'copy']) { assert.equal(evolutionExpeditionsAction(t, 'life-expedition-choose', control(render(t), 'life-expedition-choose', p => p.choiceId === id), api).ok, true); finish(t); }
  const study = control(render(t), 'life-expedition-study'); let dispatched;
  assert.equal(evolutionExpeditionsAction(t, 'life-expedition-study', study, { ...api, command: (_state, action, payload) => { dispatched = { action, payload }; return { ok: true }; } }).ok, true);
  assert.deepEqual(dispatched, { action: 'life-world-research', payload: { id: 'osmotic_memory', siteId: 'marsh' } });
});

test('adapters fail closed without the current safe wrapper and never read global raw state or views', () => {
  const forbidden = new Proxy({}, { get() { throw new Error('Raw state is not a received report'); } });
  for (const render of [localLifePlansPanel, localLifeProgramsPanel]) {
    assert.equal(render(forbidden, {}), '');
    assert.equal(render(forbidden, { presentation: { selectedDetail: 'current', localControls: null } }), '');
    assert.equal(render(forbidden, { presentation: { selectedDetail: 'reported', localControls: { experiencePlans: {}, lifeRhythm: {}, hungerServices: {}, evolutionExpeditions: {} } } }), '');
  }
  const view = scoped({ hungerServices: { visible: true, siteName: 'Local home', jobs: [], offers: [{ id: 'carbon', siteId: 'hollow', name: 'Local service', description: 'Paid locally', cost: 180, duration: 120, service: 3, upkeep: .04 }] } });
  for (const name of ['experiencePlans', 'lifeRhythm', 'hungerServices', 'evolutionExpeditions', 'siteRates']) Object.defineProperty(view, name, { get() { throw new Error('Raw view is not a scoped input'); } });
  assert.match(localLifeProgramsPanel(forbidden, view), /Local service/);
});

test('editing a standing allowance preserves its recorded disconnected route and vessel IDs', () => {
  const s = prepared(), model = lifeRhythmView(s), order = model.orders.find(row => row.kind === 'transport');
  Object.assign(order, { targetId: 'marsh', vesselId: 'vessel-recorded', preview: 'Restore current contact.', status: 'not-current', phase: 'unconfirmed' });
  Object.assign(model, { orders: [order], sites: [{ id: 'hollow', name: 'Home' }], vessels: [], groups: [], cohorts: [], commitments: [], opportunities: [], situations: [], history: [], transition: null, coda: null });
  const before = structuredClone(model), html = localStandingOrdersPanel(s, scoped({ lifeRhythm: model }));
  assert.match(html, /value="marsh" selected>Previously chosen destination · outside current contact/);
  assert.match(html, /value="vessel-recorded" selected>Previously chosen vessel · outside current contact/);
  assert.match(html, /data-life-form="life-rhythm-configure"/);
  assert.deepEqual(model, before);
});

test('recorded plan terms remain editable without inventing disconnected progress, prices or reserves', () => {
  const s = prepared();
  experiencePlansAction(s, 'life-plan-create', { goalId: 'shore', layoutId: 'compact', siteId: 'hollow', researchSiteId: 'marsh', budget: 850, reserve: 40, researchReserve: 60, vesselId: null, provision: 0 }, planApi);
  const model = planModel(s), plan = model.plans[0]; model.plans = [];
  model.recordedPlans = [{ ...plan, status: 'paused', spent: 18, receipts: [{ at: 5, action: 'build', target: 'feeder', cost: 18 }], scopeReason: 'The named research source is outside current contact.', remainingEstimate: 987654321, proof: { supply: 876543210 }, anatomy: { private: 765432109 }, steps: [{ pending: { progress: 654321098 } }] }];
  const before = structuredClone([s, model]), html = localLifePlansPanel(s, scoped({ experiencePlans: model }));
  assert.match(html, /Recorded payments: 18 \/ 850 biomass limit/);
  assert.match(html, /instruction limits, not current reserves/);
  assert.match(html, /data-life-form="life-plan-edit"/);
  assert.match(html, /value="marsh" selected/);
  assert.match(html, /data-action="life-plan-approve"[^>]* disabled/);
  assert.match(html, /data-action="life-plan-cancel"/);
  assert.doesNotMatch(html, /987654321|876543210|765432109|654321098|undefined|NaN/);
  assert.deepEqual([s, model], before);
});

test('the actual partial-network engine projection reaches local programs and withholds disconnected reserves', () => {
  const s = prepared();
  for (const researchSiteId of ['hollow', 'marsh']) assert.equal(experiencePlansAction(s, 'life-plan-create', { goalId: 'shore', layoutId: 'compact', siteId: 'hollow', researchSiteId, budget: 850, reserve: 40, researchReserve: 60, vesselId: null, provision: 0 }, planApi).ok, true);
  const api = { frontierSpaceReason: () => '' };
  assert.equal(hungerServicesAction(s, 'life-hunger-service-build', { kind: 'carbon', siteId: 'hollow' }, api).ok, true);
  at(s, 'marsh').biomass = 987654321; at(s, 'marsh').feedstock = 876543210;
  const view = getView(s, { includePlanning: false }), before = structuredClone(s);
  assert.equal(view.presentation.partial, true);
  assert.equal(view.presentation.localControls.experiencePlans.plans.length, 1);
  assert.equal(view.presentation.localControls.experiencePlans.recordedPlans.length, 1);
  const html = localLifePlansPanel(s, view) + localLifeProgramsPanel(s, view);
  for (const action of ['life-plan-pause', 'life-plan-cancel', 'life-plan-approve', 'life-rhythm-toggle', 'life-rhythm-reset', 'life-hunger-service-build', 'life-hunger-service-end']) assert.match(html, new RegExp(`data-action="${action}"`));
  assert.match(html, /data-life-form="life-plan-edit"/); assert.match(html, /data-life-form="life-rhythm-configure"/);
  assert.doesNotMatch(html, /987,?654,?321|876,?543,?210|undefined|NaN/);
  assert.deepEqual(s, before);
});
