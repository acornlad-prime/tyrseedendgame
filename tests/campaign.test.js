import test from 'node:test';
import { step } from './helpers/story-driver.js';
import assert from 'node:assert/strict';
import { createGame, act, getView, restoreGame, ORGANS, SITES } from '../src/engine.js';
import { SITES as BASIN } from '../src/content.js';
import { paidGroup } from './helpers/force-fixtures.js';
import { institutionsProjectAt, institutionsEffects } from '../src/institutions.js';
import { createAccessAgreement } from '../src/governance.js';
import { regionalDevelopmentEffects } from '../src/regional-development.js';

const copy = value => structuredClone(value);
const location = (state, id = 'hollow') => state.sites.find(site => site.id === id);
const near = (actual, expected, label = 'value') => assert.ok(Math.abs(actual - expected) < 1e-7, `${label}: ${actual} versus ${expected}`);
function command(state, action, payload = {}) {
  const result = act(state, action, payload);
  assert.equal(result.ok, true, `${action}: ${result.message}`);
}
function run(state, duration) { for (let elapsed = 0; elapsed < duration; elapsed += 0.25) step(state, 0.25); }
function sync(state) {
  const commanded = state.sites.filter(site => site.owned && !state.campaign.daughters.some(mind => ['entrusted', 'independent'].includes(mind.status) && mind.holdings.includes(site.id)));
  state.biomass = commanded.reduce((sum, site) => sum + site.biomass, 0);
  for (const organ of ORGANS) state.organs[organ.id] = commanded.reduce((sum, site) => sum + site.organs[organ.id], 0);
}
function anatomy(state, siteId, counts) {
  const site = location(state, siteId);
  for (const [id, count] of Object.entries(counts)) {
    const organ = ORGANS.find(organ => organ.id === id);
    site.organs[id] = count;
    site.organCosts[id] = Array.from({ length: count }, (_, index) => Math.ceil(organ.cost * 1.25 ** index));
  }
  sync(state);
}
function world() {
  const state = createGame();
  state.campaign.act = 3;
  state.campaign.path = 'partnership';
  state.campaign.city.status = 'aided';
  state.actors.directorate.defeated = true;
  state.flags = { encounter: true, echo: true, pactOffered: true };
  for (const faction of Object.values(state.campaign.factions)) faction.cooldown = 10000;
  return state;
}
function daughter(state, siteId, overrides = {}) {
  const site = location(state, siteId);
  Object.assign(site, { owned: true, discovered: true, biomass: 200 });
  anatomy(state, siteId, { heart: 1 });
  const mind = { id: 'daughter-p500', name: 'Aster', siteId, mandate: 'cultivate', loyalty: 80, contributed: 0, project: { target: 'collector', cost: 28, duration: 18, progress: 0 }, decisions: 0, ...overrides };
  state.campaign.daughters.push(mind);
  const legacy = copy(state); legacy.version = 4; delete legacy.governance;
  Object.assign(state, restoreGame(legacy));
  return state.campaign.daughters.find(actor => actor.id === mind.id);
}

test('six-site version-one completed saves migrate to a continuing world campaign', () => {
  for (const path of ['partnership', 'dominion', 'exodus']) {
    const legacy = createGame();
    legacy.version = 1;
    delete legacy.campaign;
    delete legacy.sibling;
    delete legacy.late;
    delete legacy.forces;
    legacy.sites = legacy.sites.filter(site => BASIN.some(definition => definition.id === site.id));
    legacy.ending = { kind: path, title: 'A regional future', body: 'The old chapter is complete.' };
    legacy.paused = true;
    legacy.elapsed = 750;
    const restored = restoreGame(copy(legacy));
    assert.equal(restored.version, createGame().version);
    assert.equal(restored.sites.length, SITES.length);
    assert.equal(restored.campaign.act, 3);
    assert.equal(restored.campaign.path, path);
    assert.equal(restored.ending, null);
    assert.equal(restored.event.id, 'revelation');
    assert.equal(restored.elapsed, 750);
    assert.equal(restored.biomass, legacy.biomass);
    assert.deepEqual(location(restored).organCosts, location(legacy).organCosts);
    assert.deepEqual(restoreGame(copy(restored)), restored);
  }
});

test('campaign imports preserve active owned projects and reject corrupt identities and finance', () => {
  const state = world();
  daughter(state, 'marsh');
  state.campaign.factions.combine.project = { id: 'f501', kind: 'industry', name: 'Expand local industry', siteId: 'foundry', cost: 80, progress: 12.5, duration: 120 };
  state.campaign.city.status = 'deferred';
  state.campaign.city.retryAt = 180;
  assert.deepEqual(restoreGame(copy(state)), state);
  const mutations = [
    saved => { delete saved.campaign; },
    saved => { saved.campaign.act = 2.5; },
    saved => { saved.campaign.policies.feed = 'invented'; },
    saved => { saved.campaign.factions.combine.project.id = '__proto__'; },
    saved => { saved.campaign.factions.combine.project.progress = 121; },
    saved => { saved.campaign.factions.combine.project.siteId = 'invented'; },
    saved => { saved.campaign.factions.combine.lost = NaN; },
    saved => { saved.campaign.factions.combine.giftCooldown = 31; },
    saved => { saved.campaign.factions.cities.project = copy(saved.campaign.factions.combine.project); },
    saved => { saved.campaign.daughters.push(copy(saved.campaign.daughters[0])); },
    saved => { saved.campaign.daughters[0].holdings = ['ridge']; },
    saved => { saved.campaign.daughters[0].project.target = 'invented'; },
    saved => { delete saved.campaign.city.retryAt; },
    saved => { saved.campaign.factions.combine.definition = { cost: 0 }; },
  ];
  for (const mutate of mutations) {
    const invalid = copy(state);
    mutate(invalid);
    assert.throws(() => restoreGame(invalid));
  }
});

test('a faction reserves real material and loses its project when its industrial source fails', () => {
  const state = world();
  const faction = state.campaign.factions.combine, opening = faction.biomass;
  state.institutions.plans.combine.cooldown = 0;
  const income = state.sites.filter(site => site.owner === 'combine' && site.act <= 3).reduce((sum, site) => sum + site.industry * 0.006 * regionalDevelopmentEffects(state, site).industryMultiplier * 0.25, 0);
  step(state, 0.25);
  const project = state.institutions.projects.find(project => project.actorId === 'combine');
  assert.ok(project);
  assert.match(project.id, /^institution-\d+$/);
  assert.equal(project.kind, 'alternative_factory', 'without an accepted concession, the Combine funds its own alternative');
  assert.equal(project.paid.institution, 220);
  assert.equal(project.paid.player, 0);
  near(faction.biomass, opening - 220 + income, 'construction reserves real capital, with only this cycle’s income added');
  assert.equal(faction.spent, 220);
  assert.equal(faction.project, null, 'the new strategy cannot also create a legacy generic project');
  const source = location(state, project.siteId);
  assert.equal(source.owner, 'combine');
  assert.ok(source.industry > 0);
  assert.equal(institutionsProjectAt(state, source.id)?.id, project.id);
  assert.deepEqual(restoreGame(copy(state)), state, 'the paid commitment is natively importable while underway');
  source.industry = 0;
  step(state, 0.25);
  assert.equal(project.status, 'abandoned');
  assert.equal(institutionsProjectAt(state, source.id), null);
  assert.equal(project.paid.institutionRefund, 0, 'loss of physical support destroys committed capital');
  assert.equal(faction.lost, 220);
  assert.equal(state.institutions.plans.combine.completed, 0);
  assert.equal(institutionsEffects(state, source).industryMultiplier, 1, 'unfinished lost capital cannot produce an asset bonus');
  step(state, 0.25);
  assert.equal(faction.lost, 220, 'a cancelled project cannot be lost twice');
  assert.deepEqual(restoreGame(copy(state)), state, 'the immediately abandoned commitment also remains a valid memory');
});

test('treaty payments share the faction opening budget and match the displayed forecast', () => {
  const state = world();
  for (const site of state.sites) site.industry = 0;
  for (const id of ['coast', 'granary']) Object.assign(location(state, id), { owned: true, discovered: true, biomass: 0 });
  const faction = state.campaign.factions.cities;
  createAccessAgreement(state, 'cities');
  faction.biomass = 0.04;
  sync(state);
  const before = state.biomass;
  const view = getView(state);
  near(view.treatyTransfers.reduce((sum, payment) => sum + payment.amount * 0.25, 0), 0.04, 'combined payments cannot spend the same reserve twice');
  step(state, 0.25);
  near(state.biomass - before, view.biomassRate * 0.25, 'forecast includes actual treaty income');
  near(faction.biomass, 0);
  near(faction.spent, 0.04);
  near(location(state, 'coast').biomass + location(state, 'granary').biomass, 0.04);
});

test('inbound reserve filling and outbound supply share link capacity and conserve biomass', () => {
  const state = createGame();
  location(state).biomass = 500;
  Object.assign(location(state, 'marsh'), { owned: true, discovered: true, biomass: 0 });
  Object.assign(location(state, 'reservoir'), { owned: true, discovered: true, biomass: 140 });
  sync(state);
  command(state, 'supply', { siteId: 'marsh' });
  const before = state.biomass;
  const view = getView(state);
  near(view.siteRates.marsh.importRate, 0.8);
  assert.equal(view.siteRates.reservoir.transfer, 0, 'the shared marsh-hollow artery is already committed');
  step(state, 0.25);
  near(location(state).biomass, 499.8);
  near(location(state, 'marsh').biomass, 0.2);
  near(state.biomass, before);
});

test('daughter mandates retain local assets and contributions use the actual transfer forecast', () => {
  const state = world();
  state.campaign.act = 2;
  const mind = daughter(state, 'marsh', { mandate: 'shelter' });
  location(state, 'marsh').population = 10;
  anatomy(state, 'hollow', { cortex: 1 });
  anatomy(state, 'marsh', { cortex: 2 });
  assert.equal(getView(state).attentionCapacity, 3, 'her cognitive capacity is not counted as centrally controlled attention');
  for (const [action, payload] of [['feed', {}], ['build', { id: 'feeder' }], ['reserve', { value: 40 }], ['supply', {}]]) {
    const before = copy(state);
    assert.equal(act(state, action, { ...payload, siteId: 'marsh' }).ok, false, action);
    assert.deepEqual(state, before, `${action} cannot take her reserves or authority`);
  }
  const denied = act(state, 'mandate-expand', { id: mind.id });
  assert.equal(denied.ok, false);
  assert.equal(mind.mandate, 'shelter');
  const ownedBefore = location(state, 'marsh').biomass;
  command(state, 'policy-mind', { id: 'commonwealth' });
  assert.equal(location(state, 'marsh').biomass, ownedBefore);
  const forecast = getView(state);
  near(forecast.siteRates.marsh.transfer, 0.35, 'a global policy toggle cannot rewrite the previously agreed contribution');
  const stock = state.biomass;
  step(state, 0.25);
  near(mind.contributed, 0.0875);
  near(location(state, 'marsh').biomass, ownedBefore - 0.0875);
  near(state.biomass, stock + 0.0875, 'the agreed transfer becomes central material only after leaving her store');
  assert.deepEqual(restoreGame(copy(state)), state);
});

test('cancelling a city response returns the decision after a finite retry delay', () => {
  const state = world();
  state.campaign.city.status = 'unresolved';
  state.elapsed = 60;
  location(state).biomass = 500;
  anatomy(state, 'hollow', { cortex: 1 });
  state.discoveries.push('canopy');
  step(state, 0.25);
  assert.equal(state.event.id, 'city_crisis');
  command(state, 'choice', { id: 'shelter' });
  assert.equal(state.campaign.city.status, 'building');
  assert.equal(state.projects[0].cost, 400);
  command(state, 'cancel', { id: state.projects[0].id });
  step(state, 0.25);
  assert.equal(state.campaign.city.status, 'deferred');
  near(state.campaign.city.retryAt - state.elapsed, 30);
  assert.deepEqual(restoreGame(copy(state)), state);
  run(state, 30);
  assert.equal(state.event.id, 'city_crisis');
});

test('public revelation identifies the primary body without locating reserve hearts', () => {
  const state = createGame();
  for (const id of ['marsh', 'quarry']) Object.assign(location(state, id), { owned: true, discovered: true });
  anatomy(state, 'marsh', { heart: 1 });
  anatomy(state, 'quarry', { heart: 1 });
  command(state, 'reveal');
  assert.equal(state.actors.directorate.awareness, true);
  assert.deepEqual(state.actors.directorate.knownSites, ['hollow']);
  assert.equal(state.campaign.factions.directorate.knownSites.length, 0, 'separate institutions retain their own intelligence records');
});

test('next advances to a completion or decision and respects an existing pause', () => {
  const state = createGame();
  command(state, 'feed');
  command(state, 'feed');
  command(state, 'build', { id: 'feeder' });
  command(state, 'pause');
  command(state, 'next');
  assert.equal(state.elapsed, 14);
  assert.equal(state.organs.feeder, 1);
  assert.equal(state.biomass, 0);
  assert.equal(state.paused, true);
  const pending = world();
  pending.campaign.city.status = 'unresolved';
  pending.elapsed = 59;
  command(pending, 'next');
  assert.equal(pending.elapsed, 60);
  assert.equal(pending.event.id, 'city_crisis');
  assert.equal(pending.paused, true);
});

test('a localized contest cannot destroy a replacement project after its original target completes', () => {
  const state = world();
  location(state).biomass = 500;
  Object.assign(location(state, 'granary'), { owned: true, discovered: true, biomass: 200 });
  location(state, 'metropolis').discovered = true;
  anatomy(state, 'hollow', { cortex: 1 });
  const faction = state.campaign.factions.cities;
  state.institutions.plans.cities.cooldown = 0;
  step(state, .25);
  const original = institutionsProjectAt(state, 'metropolis');
  assert.ok(original); assert.equal(original.kind, 'civic_utilities');
  assert.equal(original.paid.institution, 120, 'the initial target is an actually funded civic asset');
  run(state, 119);
  assert.equal(original.progress, 119);
  const group = paidGroup(state, 'warden', 'granary', { count: 2, biomass: 30 });
  assert.equal(act(state, 'disrupt', { id: 'cities' }).ok, false, 'remote disruption is no longer a warfare shortcut');
  command(state, 'operation', { kind: 'contest', sourceId: 'granary', siteId: 'metropolis', groupIds: [group.id], support: 40 });
  const operation = state.forces.operations.at(-1);
  assert.equal(operation.targetProjectId, original.id);
  assert.deepEqual(restoreGame(copy(state)), state);
  // A later, genuinely paid evacuation commitment uses the same support site.
  // Its residents and capital do not become fair game for the old order.
  state.campaign.city.arrears = 45;
  // Independent fleet work now competes for the same treasury. Wait for an
  // actually affordable replacement instead of assuming funding after 62s.
  let replacement;
  for (let i = 0; i < 720 && !replacement; i++) {
    step(state, .25);
    const candidate = institutionsProjectAt(state, 'metropolis');
    replacement = candidate?.id !== original.id ? candidate : null;
  }
  assert.ok(replacement);
  assert.equal(replacement.kind, 'evacuation');
  assert.notEqual(replacement.id, original.id);
  assert.equal(replacement.paid.institution, 90);
  assert.equal(original.status, 'active', 'the original grid finishes before the invading bodies arrive');
  assert.equal(faction.lost, 0);
  assert.equal(state.projects.length, 0);
  assert.ok(!['moving', 'fighting', 'holding'].includes(operation.status));
  assert.match(operation.reason, /specific project.*completed|targeted.*ended/i);
  assert.equal(operation.targetProjectId, original.id, 'withdrawal preserves the original identity instead of rebinding it');
  assert.deepEqual(restoreGame(copy(state)), state, 'both paid project histories and the withdrawn exact-ID order restore together');
});

test('losing a daughter branch creates an immediately valid save and charges unfinished capital once', () => {
  const state = world();
  state.campaign.act = 2;
  const mind = daughter(state, 'marsh');
  location(state, 'marsh').reserve = 240;
  const compact = state.governance.agreements.find(a => a.kind === 'daughter-compact' && a.status === 'active');
  command(state, 'agreement-terminate', { id: compact.id });
  anatomy(state, 'marsh', { deepcortex: 12 });
  Object.assign(location(state, 'marsh'), { health: .000001, brownout: 60 });
  const rate = getView(state).siteRates.marsh;
  assert.ok(rate.maintenanceDeficit > 0);
  const tissue = Object.values(location(state, 'marsh').organCosts).flat().reduce((sum, cost) => sum + cost, 0);
  const expectedLoss = location(state, 'marsh').biomass + rate.biomassRate * .25 + tissue + mind.project.cost;
  step(state, 0.25);
  assert.equal(state.campaign.daughters.length, 1, 'retain the lost actor identity in the immediate autosave');
  assert.equal(mind.status, 'lost');
  near(state.stats.lost, expectedLoss);
  assert.doesNotThrow(() => restoreGame(copy(state)));
  step(state, 0.25);
  near(state.stats.lost, expectedLoss, 'next cycle cannot charge the vanished project again');
});

test('gifts transfer material to the institution and consent is needed before a treaty', () => {
  const state = world();
  location(state).biomass = 390;
  anatomy(state, 'hollow', { cortex: 1 });
  location(state, 'foundry').discovered = true;
  paidGroup(state, 'envoy', 'foundry', { biomass: 30 });
  const faction = state.campaign.factions.combine;
  faction.relation = -50;
  assert.equal(act(state, 'treaty', { id: 'combine' }).ok, false);
  const factionBefore = faction.biomass;
  const earnedBefore = faction.earned;
  command(state, 'diplomatic-gift', { id: 'combine' });
  near(location(state).biomass, 240);
  near(faction.biomass, factionBefore + 60);
  near(faction.earned, earnedBefore + 60);
  assert.equal(faction.relation, -35);
  assert.equal(act(state, 'diplomatic-gift', { id: 'combine' }).ok, false, 'deliveries have an actual cooldown');
  assert.equal(act(state, 'treaty', { id: 'combine' }).ok, false, 'material alone cannot bypass continued refusal');
  run(state, 30);
  command(state, 'diplomatic-gift', { id: 'combine' });
  const reserveBeforeNegotiation = faction.biomass;
  const earnedBeforeNegotiation = faction.earned, spentBeforeNegotiation = faction.spent;
  command(state, 'treaty', { id: 'combine' });
  run(state, 60);
  assert.equal(faction.treaty, true);
  assert.equal(location(state, 'foundry').owner, 'combine');
  assert.equal(location(state, 'foundry').owned, false);
  near(faction.biomass, reserveBeforeNegotiation + faction.earned - earnedBeforeNegotiation - faction.spent + spentBeforeNegotiation, 'institutional earnings and actual commitments reconcile');
  assert.ok(state.forces.groups.some(group => group.actorId === 'combine'), 'the institution can invest its own reserve in a located formation');
});

test('foreign occupation requires a supplied local operation and preserves inhabitants and industry', () => {
  const state = world();
  state.campaign.act = 4;
  Object.assign(location(state, 'city'), { owned: true, discovered: true, biomass: 1000 });
  location(state, 'coast').discovered = true;
  location(state).biomass = 2000;
  anatomy(state, 'hollow', { cortex: 1 });
  state.discoveries = ['rooting', 'language', 'sovereignty'];
  const group = paidGroup(state, 'colossus', 'city', { count: 2, biomass: 60 });
  command(state, 'policy-authority', { id: 'rule' });
  const target = location(state, 'coast');
  const population = target.population;
  const industry = target.industry;
  assert.equal(act(state, 'colonize', { siteId: target.id }).ok, false, 'a policy toggle does not seize another institution');
  const sourceStock = location(state, 'city').biomass;
  command(state, 'operation', { kind: 'secure', sourceId: 'city', siteId: target.id, groupIds: [group.id], support: 200 });
  near(location(state, 'city').biomass, sourceStock - 200);
  assert.equal(group.location.kind, 'travel', 'the committed force must physically approach');
  command(state, 'policy-authority', { id: 'negotiated' });
  assert.deepEqual(restoreGame(copy(state)), state);
  for (let elapsed = 0; elapsed < 500 && !target.owned; elapsed += .25) step(state, .25);
  assert.equal(target.owned, true);
  assert.equal(target.owner, null);
  assert.equal(target.administration, 'rule');
  assert.equal(target.population, population);
  assert.equal(target.industry, industry);
  assert.ok(state.forces.occupations.some(occupation => occupation.siteId === target.id));
  command(state, 'feed', { siteId: target.id }); // Fund real local civic service from the occupied terrain.
  const view = getView(state);
  const civic = view.dominion.regions.find(region => region.siteId === target.id).industry;
  near(civic.player + civic.civic, civic.total, 'civic and player shares divide one actual industrial production pool');
  assert.ok(state.regionalDevelopment.regions[target.id].infrastructure < 1, 'the located fighting damaged infrastructure without deleting its physical industry');
  near(civic.total, industry * .006 * regionalDevelopmentEffects(state, target).industryMultiplier, 'occupation divides the actual damaged production pool rather than inventing a separate flat stipend');
  near(view.controlledIncome.coast, civic.player, 'the forecast contains only the agreed territorial share');
  const before = state.biomass;
  step(state, 0.25);
  near(state.biomass - before, view.biomassRate * 0.25, 'controlled industrial production matches the forecast');
  const occupation = state.forces.occupations.find(o => o.siteId === target.id);
  const resistance = occupation.resistance;
  run(state, 10);
  assert.ok(occupation.resistance < resistance, 'an actual local garrison reduces resistance');
  command(state, 'group-move', { groupId: group.id, siteId: 'city' });
  const unattended = occupation.resistance;
  run(state, 10);
  assert.ok(occupation.resistance > unattended, 'departing bodies immediately cease to hold this population');
  occupation.resistance = 99.99;
  step(state, .25);
  assert.equal(target.owned, false);
  assert.equal(target.owner, 'cities');
  assert.equal(target.population, population);
  assert.equal(target.industry, industry);
  assert.equal(state.forces.occupations.some(o => o.siteId === target.id), false);
  assert.deepEqual(restoreGame(copy(state)), state);
});

test('city completions keep extreme faction relations within the save contract', () => {
  for (const [choice, status, duration, relation] of [
    ['shelter', 'sheltered', 180, 100],
    ['evacuate', 'evacuating', 90, 100],
    ['aid', 'aided', 60, 100],
    ['claim', 'claiming', 90, -100],
  ]) {
    const state = world();
    state.campaign.city.status = 'unresolved';
    state.campaign.factions.cities.relation = relation;
    state.elapsed = 60;
    state.discoveries = ['canopy'];
    location(state).biomass = 1000;
    anatomy(state, 'hollow', { cortex: 1, collector: 1 });
    step(state, 0.25);
    assert.equal(state.event.id, 'city_crisis');
    command(state, 'choice', { id: choice });
    run(state, duration);
    assert.equal(state.campaign.city.status, status);
    assert.ok(state.campaign.factions.cities.relation >= -100 && state.campaign.factions.cities.relation <= 100);
    assert.ok(Math.abs(state.campaign.factions.cities.relation - relation) < 0.01, 'the completion clamps before the first service adjustment');
    assert.deepEqual(restoreGame(copy(state)), state, `${choice} completion remains exportable and importable`);
  }
});

test('losing the primary heart restores command through a surviving daughter without stranding her assets', () => {
  const state = world();
  state.campaign.act = 2;
  location(state).biomass = 100;
  const mind = daughter(state, 'marsh');
  mind.project.progress = 9;
  location(state, 'marsh').reserve = 240;
  state.actors.directorate.defeated = false;
  state.actors.directorate.assault = 0.25;
  state.actors.directorate.knownSites = ['hollow'];
  step(state, 0.25);
  assert.equal(state.event.id, 'assault');
  const remainingInvestment = mind.project.cost * (1 - mind.project.progress / mind.project.duration);
  const stock = location(state, 'marsh').biomass, withdrawal = location(state).biomass * .5;
  const recovered = state.stats.recovered;
  command(state, 'choice', { id: 'withdraw' });
  assert.equal(location(state).owned, false);
  assert.equal(state.ending, null);
  assert.deepEqual(restoreGame(copy(state)), state, 'the immediate branch-loss autosave is valid');
  assert.equal(state.campaign.daughters.length, 1);
  assert.equal(mind.status, 'integrated', 'shared continuity retains the daughter identity');
  assert.equal(location(state, 'marsh').organs.collector, 0);
  near(location(state, 'marsh').biomass, stock + remainingInvestment + withdrawal);
  near(state.stats.recovered - recovered, remainingInvestment + withdrawal);
  assert.equal(state.event?.id, 'revelation', 'surviving an exposed conflict opens public recognition without seizing the daughter’s assets');
  command(state, 'choice', { id: 'continue' });
  step(state, .25);
  near(state.stats.recovered - recovered, remainingInvestment + withdrawal, 'the next cycle cannot refund continuity a second time');
  command(state, 'build', { id: 'feeder', siteId: 'marsh' });
  assert.equal(state.projects[0].siteId, 'marsh', 'the surviving body accepts direct player commands');
  assert.deepEqual(restoreGame(copy(state)), state);
});
