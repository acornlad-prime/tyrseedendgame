import {projectPre16Evidence} from './helpers/legacy-evidence-projection.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, act, getView, restoreGame, DISCOVERIES, ORGANS } from '../src/engine.js';
import { step } from './helpers/story-driver.js';
import { ORIGINS, createOrigins, initializeOrigin, discoveryPlan, recordDiscoveryStart, recordDiscoveryComplete, restoreDiscoveryProvenance, restoreOrigins, originsView } from '../src/origins.js';
import { originPicker, discoveryProvenance } from '../src/origins-ui.js';

const clone = value => structuredClone(value);
const at = (s, id = s.selectedSite) => s.sites.find(site => site.id === id);
const definition = id => DISCOVERIES.find(item => item.id === id);
const quote = (s, id, routeId = null, api = {}) => discoveryPlan(s, definition(id), api, routeId);
function fresh(id = 'hollow') {
  const state = createGame(id);
  assert.equal(state.origins?.id, id, 'the public constructor chooses this birthplace exactly once');
  return state;
}
function install(s, siteId, anatomy) {
  const site = at(s, siteId); site.owned = true; site.discovered = true; site.ruined = false;
  for (const [id, count] of Object.entries(anatomy)) {
    site.organs[id] = count;
    site.organCosts[id] = Array.from({ length: count }, (_, index) => Math.ceil(ORGANS.find(o => o.id === id).cost * 1.25 ** index));
  }
  for (const id of Object.keys(s.organs)) s.organs[id] = s.sites.filter(x => x.owned).reduce((sum, x) => sum + x.organs[id], 0);
  return site;
}
function paidProject(s, plan) {
  const site = s.sites.find(x => x.owned && x.core), before = s.stats.spent;
  site.biomass = Math.max(site.biomass, plan.cost + 10);
  site.biomass -= plan.cost; s.stats.spent += plan.cost;
  const project = { id: `p${++s.serial}`, kind: 'research', target: plan.discoveryId, name: plan.name, siteId: site.id,
    cost: plan.cost, duration: plan.duration, attention: plan.attention, energy: plan.energy, progress: 0, blockedReason: '' };
  s.projects.push(project);
  const afterPayment = clone(s);
  assert.equal(recordDiscoveryStart(s, project, plan), true);
  assert.equal(s.stats.spent, before + plan.cost);
  assert.equal(site.biomass, at(afterPayment, site.id).biomass);
  return project;
}
function command(s, action, payload = {}) { const result = act(s, action, payload); assert.equal(result.ok, true, `${action}: ${result.message}`); }
function advance(s, seconds) {
  for (let elapsed = 0; elapsed < seconds; elapsed += .25) {
    if (s.event?.id === 'encounter') command(s, 'choice', { id: 'observe' });
    step(s, .25);
  }
}
function awaitAutomaticBiomass(s, amount) {
  for (let elapsed = 0; at(s).biomass < amount && elapsed < 1200; elapsed++) advance(s, 1);
  assert.ok(at(s).biomass >= amount, `automation can supply ${amount} biomass without further manual feeding`);
}

test('the default birthplace leaves the original hollow economy and geography intact', () => {
  // Deliberately reconstruct only the pre-initialization default seed to verify
  // that the module adds identity without changing the original opening state.
  const s = createGame(); delete s.origins; const original = clone(s);
  assert.equal(initializeOrigin(s).ok, true); const withoutIdentity = clone(s); delete withoutIdentity.origins;
  assert.deepEqual(withoutIdentity, original);
  assert.deepEqual(s.origins, { version: 1, id: 'hollow', discoveries: [] });
});

test('four authored beginnings have distinct real budgets, energy and reachable neighbors', () => {
  assert.equal(ORIGINS.length, 4);
  const signatures = new Set();
  for (const origin of ORIGINS) {
    const s = fresh(origin.id), birthplace = at(s);
    assert.equal(s.sites.filter(x => x.owned).length, 1); assert.equal(s.sites.filter(x => x.core).length, 1);
    assert.equal(birthplace.id, origin.siteId); assert.equal(birthplace.biomass, origin.biomass);
    assert.equal(s.biomass, origin.biomass); assert.equal(s.exposure, origin.exposure);
    assert.equal(Object.values(s.organs).reduce((a, b) => a + b, 0), 0, 'no unaccounted free anatomy');
    assert.equal(s.stats.spent, 0); assert.equal(s.totalGathered, 0);
    signatures.add([birthplace.baseEnergy, birthplace.feedstock, birthplace.regen, birthplace.neighbors.join(',')].join(':'));
    assert.equal(s.log[0].text, origin.opening);
    if (origin.id !== 'hollow') assert.equal(at(s, 'hollow').discovered, false);
  }
  assert.equal(signatures.size, 4);
});

test('initialization is atomic and cannot become a free midcampaign reroll', () => {
  const s = fresh('quarry'), before = clone(s);
  assert.equal(initializeOrigin(s, 'reservoir').ok, false); assert.deepEqual(s, before);
  // Unknown-choice and post-feeding guards need a pre-initialization fixture;
  // this is not how real games or the public constructor are initialized.
  const untouched = createGame(); delete untouched.origins; const original = clone(untouched);
  assert.equal(initializeOrigin(untouched, 'unknown').ok, false); assert.deepEqual(untouched, original);
  command(untouched, 'feed'); const afterFeed = clone(untouched);
  assert.equal(initializeOrigin(untouched, 'marsh').ok, false); assert.deepEqual(untouched, afterFeed);
  assert.throws(() => createOrigins('unknown'));
});

for (const origin of ORIGINS) test(`${origin.id} can automate, power a cortex and grow a scout through actual paid engine actions`, () => {
  const s = fresh(origin.id), site = at(s);
  while (site.biomass < 18) command(s, 'feed');
  command(s, 'build', { id: 'feeder', siteId: site.id }); advance(s, 25);
  assert.equal(site.organs.feeder, 1); const stock = site.biomass; advance(s, 10);
  assert.ok(site.biomass > stock, 'first feeder runs automatically');
  for (const id of ['collector', 'senses', 'cortex']) {
    const organ = ORGANS.find(item => item.id === id);
    awaitAutomaticBiomass(s, organ.cost);
    command(s, 'build', { id, siteId: site.id }); advance(s, organ.duration + 20);
    assert.equal(site.organs[id], 1, `${id} completes without a deadlock`);
  }
  awaitAutomaticBiomass(s, 40);
  command(s, 'creature', { id: 'scout', siteId: site.id }); advance(s, 55);
  assert.equal(s.creatures.scout, 1); assert.equal(site.health, 1); assert.equal(site.brownout, 0);
  const view = getView(s); assert.ok(view.siteRates[site.id].supply > view.siteRates[site.id].maintenance);
  assert.ok(site.feedstock > 1000, 'the authored route leaves material for further growth');
});

test('legacy identity migration never reapplies a seed budget or modifies an earned pattern', () => {
  const s = fresh('quarry'); delete s.origins; s.elapsed = 500;
  at(s).biomass = 875; at(s).feedstock = 203; s.discoveries = ['language', 'rooting', 'defense'];
  const before = clone(s), migrated = restoreOrigins(undefined, s, true);
  assert.deepEqual(s, before); assert.deepEqual(migrated, createOrigins());
  s.origins = migrated;
  assert.deepEqual(s.discoveries, ['language', 'rooting', 'defense']); assert.equal(at(s).biomass, 875);
  assert.equal(quote(s, 'language').earned, true);
});

test('research quotes are pure and keep every existing prerequisite intact', () => {
  const s = fresh('reservoir'); install(s, 'reservoir', { senses: 1, cortex: 2, feeder: 1, collector: 1 });
  const before = clone(s), content = clone(DISCOVERIES);
  for (const d of DISCOVERIES) {
    const plan = discoveryPlan(s, d);
    assert.deepEqual(plan.requires, d.requires);
    assert.ok(plan.routes.length, `${d.id} has an authored method`);
    for (const method of plan.routes) {
      for (const key of ['cost', 'duration', 'energy', 'attention']) assert.ok(Number.isFinite(method[key]));
      assert.equal(method.available, method.requirements.every(item => item.met));
      assert.equal(!!method.reason, !method.available);
    }
  }
  originsView(s); assert.deepEqual(s, before); assert.deepEqual(DISCOVERIES, content);
});

test('remembering requires actual living core tissue, is efficient, and a received signal changes its quote', () => {
  const s = fresh(), first = quote(s, 'rooting');
  assert.equal(first.category, 'REMEMBER'); assert.equal(first.available, true); assert.ok(first.cost < definition('rooting').cost);
  assert.equal(first.routeId, 'remember-tissue'); s.flags.echo = true;
  const signaled = quote(s, 'rooting'); assert.equal(signaled.routeId, 'remember-signal'); assert.ok(signaled.cost < first.cost);
  at(s).core = false; assert.equal(quote(s, 'rooting').available, false);
  at(s).organs.heart = 1; assert.equal(quote(s, 'rooting').available, true);
  at(s).health = 0; assert.equal(quote(s, 'rooting').available, false);
});

test('the visitor and actual local waterworks are distinct sources for language', () => {
  const plain = fresh(); install(plain, 'hollow', { senses: 1, cortex: 1 });
  assert.equal(quote(plain, 'language').available, false);
  assert.match(quote(plain, 'language', 'study-encounter').reason, /Meet the visitor/);
  plain.flags.encounter = true; const encounter = quote(plain, 'language');
  assert.equal(encounter.routeId, 'study-encounter'); assert.equal(encounter.sources[0].kind, 'encounter');
  const water = fresh('reservoir'); install(water, 'reservoir', { senses: 1, cortex: 1 });
  const field = quote(water, 'language'); assert.equal(field.routeId, 'study-field'); assert.ok(field.cost < encounter.cost);
  assert.equal(field.sources.find(source => source.kind === 'site').id, 'reservoir');
  assert.equal(water.flags.encounter, undefined, 'the early waterworks route does not fabricate a visitor');
});

test('revealing foreign territory on a map supplies neither a field sample nor another mind’s cognition', () => {
  const s = fresh(); install(s, 'hollow', { senses: 1, cortex: 1 });
  const reservoir = at(s, 'reservoir'); reservoir.discovered = true; reservoir.organs.senses = 1; reservoir.organs.cortex = 10;
  assert.equal(quote(s, 'language', 'study-field').available, false);
  reservoir.owned = true; s.campaign.daughters.push({ id: 'daughter-test', name: 'Reed', status: 'independent', holdings: ['reservoir'] });
  assert.equal(quote(s, 'language', 'study-field').available, false);
  assert.equal(quote(s, 'deep_cognition').available, false, 'daughter capacity cannot meet innovation requirements');
  s.campaign.daughters.length = 0; assert.equal(quote(s, 'language', 'study-field').available, true);
  assert.equal(quote(s, 'language', 'study-field', { authorityReason: (_, site) => site.id === 'reservoir' ? 'Reserved by agreement' : '' }).available, false);
});

test('mineral observations discount defense, while the alternative needs real colocated experimental organs', () => {
  const s = fresh(); install(s, 'hollow', { cortex: 1, senses: 1 });
  assert.equal(quote(s, 'defense', 'study-experiment').available, false);
  install(s, 'marsh', { feeder: 1 });
  assert.equal(quote(s, 'defense', 'study-experiment').available, false, 'dispersed apparatus is not one experiment');
  install(s, 'hollow', { feeder: 1 }); const experiment = quote(s, 'defense');
  assert.equal(experiment.routeId, 'study-experiment'); assert.ok(experiment.cost > definition('defense').cost);
  const quarry = install(s, 'quarry', { senses: 1 }); const field = quote(s, 'defense');
  assert.equal(field.routeId, 'study-field'); assert.ok(field.cost < experiment.cost); assert.ok(field.duration < experiment.duration);
  quarry.brownout = 61; assert.equal(quote(s, 'defense').routeId, 'study-experiment');
});

test('invention needs owned living cognition and invests more attention than inherited remembrance', () => {
  const s = fresh(); assert.equal(quote(s, 'symbiosis').available, false);
  install(s, 'hollow', { cortex: 1 }); const first = quote(s, 'symbiosis');
  assert.equal(first.category, 'INNOVATE'); assert.equal(first.available, true); assert.equal(first.attention, definition('symbiosis').attention + 1);
  assert.equal(quote(s, 'deep_cognition').available, false, 'advanced cognition requires enough existing brain capacity');
  install(s, 'hollow', { cortex: 2 }); assert.equal(quote(s, 'deep_cognition').available, true);
  assert.equal(quote(s, 'symbiosis', 'innovate-network').available, false);
  install(s, 'marsh', { cortex: 1 }); const network = quote(s, 'symbiosis', 'innovate-network');
  assert.equal(network.available, true); assert.ok(network.duration < first.duration); assert.equal(network.attention, first.attention + 1);
});

test('each study pattern has a noncircular physical route using only earlier available anatomy', () => {
  const s = fresh();
  install(s, 'hollow', { cortex: 4, deepcortex: 1, senses: 1, feeder: 1, collector: 1, shell: 1, extractor: 1, nursery: 1, reef: 1 });
  s.flags.encounter = true; s.discoveries = ['lineage_memory'];
  install(s, 'ridge', { senses: 1 });
  for (const d of DISCOVERIES.filter(item => item.category === 'STUDY' || ['language', 'defense'].includes(item.id))) {
    const plan = discoveryPlan(s, d); assert.equal(plan.available, true, `${d.id}: ${plan.reason}`);
    for (const source of plan.sources.filter(source => source.kind === 'organ')) assert.ok(!ORGANS.find(organ => organ.id === source.id)?.requires.includes(d.id), `${d.id} cannot require its own unlocked organ`);
  }
});

test('institutional study requires a real active agreement, not a treaty flag alone', () => {
  const s = fresh(); s.campaign.factions.cities.treaty = true;
  assert.equal(quote(s, 'cartography', 'study-agreement').available, false);
  s.governance.agreements.push({ id: 'access-test', kind: 'access', status: 'active', participants: ['player', 'cities'] });
  const plan = quote(s, 'cartography', 'study-agreement'); assert.equal(plan.available, true); assert.equal(plan.sources[0].id, 'access-test');
  s.governance.agreements[0].status = 'terminated'; assert.equal(quote(s, 'cartography', 'study-agreement').available, false);
});

test('lineage study distinguishes a distant echo, an actual offer, and recovered instructions', () => {
  const s = fresh(); s.flags.echo = true;
  assert.equal(quote(s, 'reciprocal_inheritance').available, false);
  s.motherContact = true; s.late.mother.stage = 'contact';
  assert.equal(quote(s, 'reciprocal_inheritance').routeId, 'study-contact');
  s.motherContact = false; s.late.mother.stage = 'distant'; s.discoveries.push('lineage_memory');
  assert.equal(quote(s, 'reciprocal_inheritance').routeId, 'study-artifact');
});

test('an explicit unavailable or invalid route never silently switches price or method', () => {
  const s = fresh(); s.flags.encounter = true;
  const blocked = quote(s, 'language', 'study-field'); assert.equal(blocked.available, false); assert.equal(blocked.routeId, 'study-field');
  const invalid = quote(s, 'rooting', 'study-field'); assert.equal(invalid.available, false); assert.equal(invalid.routeId, null);
  assert.equal(discoveryPlan(s, { id: 'not-a-pattern' }).available, false);
});

test('one paid research project captures concrete sources without a second payment', () => {
  const s = fresh('reservoir'); install(s, 'reservoir', { senses: 1, cortex: 1 });
  const plan = quote(s, 'language'), project = paidProject(s, plan), after = clone(s);
  assert.equal(recordDiscoveryStart(s, project, plan), false); assert.deepEqual(s, after);
  assert.equal(project.provenance.routeId, 'study-field'); assert.equal(project.provenance.sources[0].id, 'reservoir');
  assert.equal(recordDiscoveryComplete(s, project), false, 'unfinished projects cannot earn a source history');
  project.progress = project.duration; s.elapsed = project.duration; s.discoveries.push(project.target);
  assert.equal(recordDiscoveryComplete(s, project), true); assert.equal(recordDiscoveryComplete(s, project), false);
  assert.equal(s.origins.discoveries.length, 1); assert.equal(s.stats.spent, plan.cost);
});

test('unpaid, mismatched and unavailable quotations cannot create funded provenance', () => {
  const s = fresh(), plan = quote(s, 'rooting');
  const project = { kind: 'research', target: 'rooting', ...plan };
  assert.equal(recordDiscoveryStart(s, project, plan), false);
  s.projects.push(project); project.cost = plan.cost + 1;
  assert.equal(recordDiscoveryStart(s, project, plan), false);
  project.cost = plan.cost; project.target = 'language'; assert.equal(recordDiscoveryStart(s, project, plan), false);
});

test('source snapshots survive loss of their field station, cancellation does not earn a discovery', () => {
  const s = fresh('quarry'); install(s, 'quarry', { senses: 1, cortex: 1 });
  const project = paidProject(s, quote(s, 'defense'));
  at(s, 'quarry').owned = false; at(s, 'quarry').core = false; at(s, 'quarry').ruined = true;
  assert.deepEqual(restoreDiscoveryProvenance(clone(project.provenance), project, s), project.provenance);
  s.projects = []; assert.equal(s.origins.discoveries.length, 0, 'discarding a canceled project has no completed provenance');
  assert.deepEqual(restoreOrigins(clone(s.origins), s), s.origins);
  assert.equal(restoreDiscoveryProvenance(undefined, project, s), undefined, 'older funded research needs neither a new source nor a new fee');
});

test('completed and pending provenance round-trip without changing resources or earned knowledge', () => {
  const s = fresh(); const project = paidProject(s, quote(s, 'rooting'));
  assert.deepEqual(restoreDiscoveryProvenance(clone(project.provenance), project, s), project.provenance);
  project.progress = project.duration; s.elapsed = project.duration; s.discoveries.push('rooting'); recordDiscoveryComplete(s, project);
  const before = clone(s); assert.deepEqual(restoreOrigins(clone(s.origins), s), s.origins); assert.deepEqual(s, before);
  const view = quote(s, 'rooting'); assert.equal(view.earned, true); assert.equal(view.provenance.routeId, 'remember-tissue');
  view.provenance.sources[0].label = 'Changed view'; assert.deepEqual(s, before);
});

test('source restore rejects unknown routes, sites, malformed costs, future times and duplicate discoveries', () => {
  const s = fresh(), project = paidProject(s, quote(s, 'rooting')), clean = clone(project.provenance);
  for (const mutate of [x => { x.routeId = 'free'; }, x => { x.cost = -1; }, x => { x.cost++; }, x => { x.category = 'STUDY'; }, x => { x.startedAt = 1; }, x => { x.sources[0].id = 'invented-site'; }, x => { x.sources.push(clone(x.sources[0])); }, x => { x.unrecognized = true; }]) {
    const corrupt = clone(clean); mutate(corrupt); assert.throws(() => restoreDiscoveryProvenance(corrupt, project, s));
  }
  const mismatch = clone(project); mismatch.duration++; assert.throws(() => restoreDiscoveryProvenance(clean, mismatch, s));
  project.progress = project.duration; s.elapsed = project.duration; s.discoveries.push('rooting'); recordDiscoveryComplete(s, project);
  const bad = clone(s.origins); bad.discoveries.push(clone(bad.discoveries[0])); assert.throws(() => restoreOrigins(bad, s));
  assert.throws(() => restoreOrigins({ ...clone(s.origins), extra: true }, s));
  assert.throws(() => restoreOrigins({ ...clone(s.origins), id: 'unknown' }, s));
});

test('a core on the listening ridge records one distinct site rather than duplicate evidence', () => {
  const s = fresh(); at(s, 'hollow').core = false; const ridge = install(s, 'ridge', { senses: 1 }); ridge.core = true;
  const project = paidProject(s, quote(s, 'rooting')); assert.equal(project.provenance.routeId, 'remember-signal');
  assert.deepEqual(restoreDiscoveryProvenance(clone(project.provenance), project, s), project.provenance);
});

test('new-life UI presents every route before commitment and never renders a campaign reroll action', () => {
  const html = originPicker('quarry');
  for (const origin of ORIGINS) assert.ok(html.includes(`data-origin="${origin.id}"`));
  assert.equal((html.match(/type="radio"/g) || []).length, ORIGINS.length);
  assert.match(html, /value="quarry" data-origin="quarry" checked/);
  assert.doesNotMatch(html, /data-action="(origin|reroll|reset)/);
  assert.match(originPicker('missing'), /value="hollow" data-origin="hollow" checked/);
  assert.ok(!originPicker('hollow', {}, { legend: '<script>alert(1)</script>' }).includes('<script>'));
});

test('research UI explains distinct blocked sources, routes, real costs and preserved legacy knowledge', () => {
  const s = fresh(), blocked = discoveryProvenance(quote(s, 'language'));
  assert.match(blocked, /data-route="study-field"/); assert.match(blocked, /data-route="study-encounter"/); assert.match(blocked, / disabled/);
  assert.match(blocked, /Meet the visitor/); assert.match(blocked, /attention/);
  s.flags.encounter = true; const plan = quote(s, 'language'); plan.routes[1].sources[0].label = '<img src=x onerror=alert(1)>';
  assert.ok(!discoveryProvenance(plan).includes('<img'));
  assert.doesNotMatch(discoveryProvenance(plan, {}, { buttons: false }), /<button/);
  assert.match(discoveryProvenance(plan, {}, { prerequisiteReason: 'Grow a nerve chamber first.' }), /Grow a nerve chamber first/);
  s.discoveries.push('language'); assert.match(discoveryProvenance(quote(s, 'language')), /already earned pattern/);
});

test('public research uses the displayed route quote, pays once and completes through a native save round-trip', () => {
  const s = fresh('reservoir'); install(s, 'reservoir', { senses: 1, cortex: 1, feeder: 1, collector: 1 });
  at(s).biomass = 200; s.biomass = 200;
  const display = getView(s).discoveries.find(item => item.id === 'language');
  assert.equal(display.routeId, 'study-field'); assert.equal(display.disabledReason, '');
  const stored = at(s).biomass, spent = s.stats.spent;
  command(s, 'research', { id: 'language', routeId: 'study-field' });
  const project = s.projects.find(item => item.target === 'language');
  assert.equal(at(s).biomass, stored - display.cost); assert.equal(s.stats.spent, spent + display.cost);
  for (const key of ['cost', 'duration', 'attention', 'energy']) assert.equal(project[key], display[key]);
  assert.equal(project.provenance.routeId, 'study-field');
  const restored = restoreGame(clone(s)); assert.deepEqual(restored.projects[0].provenance, project.provenance);
  const savedCosts = restored.stats.spent; advance(restored, display.duration + 2);
  assert.ok(restored.discoveries.includes('language')); assert.equal(restored.origins.discoveries.length, 1);
  assert.equal(restored.stats.spent, savedCosts, 'completion does not charge again');
  assert.deepEqual(restoreGame(clone(restored)).origins, restored.origins);
});

test('public research rechecks original prerequisites and an explicit source before any payment', () => {
  const s = fresh('reservoir'); at(s).biomass = 200; s.biomass = 200;
  install(s, 'reservoir', { senses: 1 });
  let before = clone(s), result = act(s, 'research', { id: 'language', routeId: 'study-field' });
  assert.equal(result.ok, false); assert.match(result.message, /nerve chamber/i); assert.deepEqual(s, before);
  install(s, 'reservoir', { cortex: 1 }); before = clone(s);
  result = act(s, 'research', { id: 'language', routeId: 'study-encounter' });
  assert.equal(result.ok, false); assert.match(result.message, /visitor/i); assert.deepEqual(s, before);
  result = act(s, 'research', { id: 'language', routeId: 'free' });
  assert.equal(result.ok, false); assert.deepEqual(s, before);
});

test('paid field notes remain usable after the source branch is lost and the game is reloaded', () => {
  const s = fresh(); install(s, 'hollow', { senses: 1, cortex: 1, collector: 1 });
  const field = install(s, 'reservoir', { senses: 1 }); at(s, 'hollow').biomass = 200; s.biomass = 200;
  command(s, 'research', { id: 'language', routeId: 'study-field' });
  field.owned = false; field.ruined = true; field.organs.senses = 0; field.organCosts.senses = [];
  assert.equal(quote(s, 'language', 'study-field').available, false, 'there is no new field access');
  const restored = restoreGame(clone(s)); advance(restored, 60);
  assert.ok(restored.discoveries.includes('language'));
  assert.equal(restored.origins.discoveries[0].sources[0].id, 'reservoir');
});

test('a legacy paid research project and earned knowledge migrate without repricing or invented provenance', () => {
  const s = fresh(); install(s, 'hollow', { senses: 1, cortex: 1, collector: 1 });
  s.elapsed = 100; s.discoveries.push('language'); at(s).biomass = 100; s.biomass = 100;
  s.projects.push({ id: `p${++s.serial}`, kind: 'research', target: 'rooting', name: definition('rooting').name, siteId: 'hollow',
    cost: 65, duration: 70, attention: 1, energy: 1.2, progress: 35, blockedReason: '' });
  s.version = 9; delete s.origins;
  const restored = restoreGame(projectPre16Evidence(clone(s))); assert.equal(restored.origins.id, 'hollow');
  assert.deepEqual(restored.origins.discoveries, []); assert.equal(restored.projects[0].cost, 65);
  const stores = at(restored).biomass, spent = restored.stats.spent;
  advance(restored, 40); assert.ok(restored.discoveries.includes('rooting')); assert.ok(restored.discoveries.includes('language'));
  assert.equal(at(restored).biomass, stores); assert.equal(restored.stats.spent, spent); assert.deepEqual(restored.origins.discoveries, []);
});
