import { step } from './helpers/story-driver.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { playCampaign, positionGroup, exploreToward } from './helpers/campaign-player.js';
import { createGame, act, getView, restoreGame, ORGANS, DISCOVERIES, CREATURES, SITES } from '../src/engine.js';

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function command(state, action, payload = {}) {
  const result = act(state, action, payload);
  assert.equal(result.ok, true, `${action} ${JSON.stringify(payload)}: ${result.message}`);
  return result;
}

function run(state, seconds) {
  for (let elapsed = 0; elapsed < seconds - 1e-8; elapsed += 0.25) {
    if(state.event?.id==='city_crisis')command(state,'choice',{id:'wait'});
    step(state, Math.min(0.25, seconds - elapsed));
  }
  return state;
}

function assertFiniteTree(value, path = 'state') {
  if (typeof value === 'number') assert.ok(Number.isFinite(value), `${path} must be finite`);
  if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) assertFiniteTree(child, `${path}.${key}`);
  }
}

function site(state, id = 'hollow') {
  return state.sites.find(entry => entry.id === id);
}

// Unit fixtures install a matching capital ledger. End-to-end campaigns never
// use this helper; their anatomy and investment history come from build actions.
function fixtureAnatomy(state, siteId, updates) {
  const location = site(state, siteId);
  for (const [id, count] of Object.entries(updates)) {
    const definition = ORGANS.find(entry => entry.id === id);
    location.organs[id] = count;
    location.organCosts[id] = Array.from({ length: count }, (_, index) => Math.ceil(definition.cost * 1.25 ** index));
  }
  for (const id of Object.keys(state.organs)) {
    state.organs[id] = state.sites.filter(entry => entry.owned).reduce((sum, entry) => sum + entry.organs[id], 0);
  }
}

function prepareFirstFeeder() {
  const state = createGame();
  command(state, 'feed');
  command(state, 'feed');
  command(state, 'build', { id: 'feeder', siteId: 'hollow' });
  return state;
}

function near(actual, expected, label, tolerance = 1e-8) {
  assert.ok(Math.abs(actual - expected) < tolerance, `${label}: expected ${expected}, received ${actual}`);
}

function resourceInvariants(state) {
  assertFiniteTree(state);
  for (const entry of state.sites) {
    assert.ok(entry.biomass >= -1e-8, `${entry.id} biomass cannot be negative`);
    assert.ok(entry.feedstock >= -1e-8, `${entry.id} feedstock cannot be negative`);
    for (const [id, count] of Object.entries(entry.organs)) {
      assert.ok(Number.isInteger(count) && count >= 0, `${entry.id}/${id} count is invalid`);
      assert.equal(entry.organCosts[id].length, count, `${entry.id}/${id} capital records must match installed anatomy`);
      for (const paid of entry.organCosts[id]) assert.ok(Number.isFinite(paid) && paid > 0, 'capital costs must be finite and positive');
    }
  }
  near(state.biomass, state.sites.filter(entry => entry.owned).reduce((sum, entry) => sum + entry.biomass, 0), 'available biomass reconciles with local stores');
  for (const project of state.projects) {
    assert.ok(project.progress >= 0 && project.progress <= project.duration);
    assert.ok(project.cost >= 0);
  }
}

test('independent campaigns remain deterministic through the same actual inputs', () => {
  const first = createGame();
  const second = createGame();
  for (let round = 0; round < 40; round += 1) {
    act(first, 'feed');
    act(second, 'feed');
    step(first, 0.25);
    step(second, 0.25);
  }
  assert.deepEqual(first, second);
  assertFiniteTree(first);
});

test('forecasts are read-only', () => {
  const state = createGame();
  const before = clone(state);
  getView(state);
  getView(state);
  assert.deepEqual(state, before);
});

test('the interface receives complete, serializable definitions and finite local forecasts', () => {
  const state = createGame();
  const view = getView(state);
  for (const key of ['organs', 'discoveries', 'creatures', 'resolutions']) {
    assert.ok(Array.isArray(view[key]), `${key} must be an array`);
    assert.ok(view[key].length > 0, `${key} must contain content`);
    assert.equal(new Set(view[key].map(entry => entry.id)).size, view[key].length, `${key} IDs must be unique`);
    for (const entry of view[key]) {
      assert.equal(typeof entry.id, 'string');
      assert.equal(typeof entry.name, 'string');
      assert.equal(typeof entry.description, 'string');
    }
  }
  assert.ok(view.siteRates && typeof view.siteRates === 'object');
  for (const site of state.sites.filter(site => site.owned)) {
    assert.ok(view.siteRates[site.id], `missing forecast for ${site.id}`);
  }
  assertFiniteTree(view);
  assert.doesNotThrow(() => JSON.stringify(view));
});

test('pausing stops the campaign without accumulating catch-up time', () => {
  const state = createGame();
  if (!state.paused) command(state, 'pause');
  const before = clone(state);
  run(state, 20);
  assert.deepEqual(state, before);
});

test('content prerequisites and map connections resolve to defined objects', () => {
  const prerequisites = new Set([...ORGANS, ...DISCOVERIES].map(entry => entry.id));
  for (const entry of [...ORGANS, ...DISCOVERIES, ...CREATURES]) {
    for (const requirement of entry.requires) assert.ok(prerequisites.has(requirement), `${entry.id} requires unknown ${requirement}`);
  }
  for (const entry of SITES) {
    for (const neighbor of entry.neighbors) {
      assert.ok(SITES.find(other => other.id === neighbor)?.neighbors.includes(entry.id), `${entry.id}/${neighbor} must connect both ways`);
    }
  }
});

test('construction reserves its full cost, and cancellation refunds only unspent tissue', () => {
  const state = prepareFirstFeeder();
  assert.equal(site(state).biomass, 0);
  assert.equal(state.biomass, 0);
  assert.equal(state.projects[0].cost, 18);
  run(state, 7);
  near(state.projects[0].progress, 7, 'half-built organ');
  command(state, 'cancel', { id: state.projects[0].id });
  near(state.biomass, 9, 'unspent half is refunded');
  assert.equal(state.projects.length, 0);
  assert.equal(state.organs.feeder, 0);
  near(state.stats.spent - state.stats.recovered, 9, 'spent construction is retained in accounting');
  resourceInvariants(state);
});

test('a completed organ begins producing on the following fixed cycle', () => {
  const state = prepareFirstFeeder();
  run(state, 13.75);
  assert.equal(state.organs.feeder, 0);
  assert.equal(state.biomass, 0);
  step(state, 0.25);
  assert.equal(state.organs.feeder, 1);
  assert.equal(state.projects.length, 0);
  assert.equal(state.biomass, 0, 'completion cycle must not also produce');
  step(state, 0.25);
  near(state.biomass, 0.55 * 0.25, 'first productive cycle');
});

test('reabsorption refunds the actual inflated investment in the removed organ', () => {
  const state = prepareFirstFeeder();
  run(state, 14);
  for (let index = 0; index < 8; index += 1) command(state, 'feed');
  command(state, 'build', { id: 'feeder' });
  assert.equal(state.projects[0].cost, 23);
  run(state, 14);
  assert.deepEqual(site(state).organCosts.feeder, [18, 23]);
  assert.deepEqual(restoreGame(clone(state)).sites[0].organCosts.feeder, [18, 23]);
  command(state, 'reabsorb', { id: 'feeder' });
  run(state, 15);
  assert.equal(state.organs.feeder, 1);
  assert.deepEqual(site(state).organCosts.feeder, [18]);
  near(state.stats.recovered, 23 * 0.6, 'recovery uses the removed organ investment instead of its base price');
  resourceInvariants(state);
});

test('displayed gathering and transfer forecasts equal the next executed cycle', () => {
  const state = prepareFirstFeeder();
  run(state, 14);
  const marsh = site(state, 'marsh');
  marsh.owned = true;
  marsh.discovered = true;
  marsh.biomass = 140;
  state.biomass += 140;
  const before = clone(state);
  const view = getView(state);
  step(state, 0.25);
  for (const entry of state.sites.filter(entry => entry.owned)) {
    const inbound = view.transfers.filter(transfer => transfer.to === entry.id).reduce((sum, transfer) => sum + transfer.rate, 0);
    const outbound = view.transfers.filter(transfer => transfer.from === entry.id).reduce((sum, transfer) => sum + transfer.rate, 0);
    near(entry.biomass - site(before, entry.id).biomass, (view.siteRates[entry.id].gather + inbound - outbound) * 0.25, `${entry.id} forecast`);
  }
  near(state.biomass - before.biomass, view.biomassRate * 0.25, 'network production; transfers conserve matter');
  resourceInvariants(state);
});

test('shared transport links enforce throughput instead of multiplying it per source', () => {
  const state = createGame();
  for (const id of ['marsh', 'reservoir']) {
    Object.assign(site(state, id), { owned: true, discovered: true, biomass: 140 });
  }
  state.biomass = 292;
  const view = getView(state);
  const crossingIntoHollow = view.transfers.reduce((sum, transfer) => sum + transfer.rate, 0);
  near(crossingIntoHollow, 0.8, 'both remote supplies share the marsh-hollow link');
  const totalBefore = state.biomass;
  step(state, 0.25);
  near(state.biomass, totalBefore, 'transfer does not create biomass');
  near(site(state).biomass, 12.2, 'home receives the capped transfer');
  resourceInvariants(state);
});

test('remote reserves do not pay for local construction before transport', () => {
  const state = createGame();
  Object.assign(site(state, 'marsh'), { owned: true, discovered: true, biomass: 1000 });
  state.biomass += 1000;
  const before = clone(state);
  const result = act(state, 'build', { id: 'feeder', siteId: 'hollow' });
  assert.equal(result.ok, false);
  assert.match(result.message, /biomass/i);
  assert.deepEqual(state, before);
});

test('attention rejects additional construction without spending its cost', () => {
  const state = prepareFirstFeeder();
  for (let i = 0; i < 15; i += 1) command(state, 'feed');
  const before = clone(state);
  const result = act(state, 'build', { id: 'collector' });
  assert.equal(result.ok, false);
  assert.match(result.message, /attention/i);
  assert.deepEqual(state, before);
});

test('queued anatomy uses the next price and counts toward the per-site limit', () => {
  const state = createGame();
  fixtureAnatomy(state, 'hollow', { cortex: 1 });
  site(state).biomass = 1000;
  state.biomass = 1000;
  command(state, 'build', { id: 'feeder' });
  command(state, 'build', { id: 'feeder' });
  assert.equal(state.projects[0].cost, 18);
  assert.equal(state.projects[1].cost, 23, 'queued copy cannot buy the previous tier price');
  const capped = createGame();
  fixtureAnatomy(capped, 'hollow', { cortex: 1, feeder: 11 });
  site(capped).biomass = 1000;
  capped.biomass = 1000;
  command(capped, 'build', { id: 'feeder' });
  const before = clone(capped);
  assert.equal(act(capped, 'build', { id: 'feeder' }).ok, false, 'the twelfth queued copy occupies the last slot');
  assert.deepEqual(capped, before);
});

test('losing attention pauses lower-priority projects while routine gathering continues', () => {
  const state = createGame();
  fixtureAnatomy(state, 'hollow', { cortex: 1, feeder: 1 });
  site(state).biomass = 300;
  state.biomass = 300;
  command(state, 'build', { id: 'collector' });
  command(state, 'build', { id: 'senses' });
  command(state, 'build', { id: 'feeder' });
  fixtureAnatomy(state, 'hollow', { cortex: 0 });
  const before = state.biomass;
  const view = getView(state);
  assert.equal(view.attentionCapacity, 1);
  assert.equal(view.projectRates[state.projects[1].id].rate, 0);
  step(state, 0.25);
  near(state.projects[0].progress, 0.25, 'first project retains available attention');
  assert.equal(state.projects[1].progress, 0);
  assert.equal(state.projects[2].progress, 0);
  assert.ok(state.biomass > before, 'routine feeding does not need attention');
  resourceInvariants(state);
});

test('a disconnected branch keeps its local economy but cannot export', () => {
  const state = createGame();
  const branch = site(state, 'reservoir');
  Object.assign(branch, { owned: true, discovered: true, biomass: 200 });
  fixtureAnatomy(state, 'reservoir', { feeder: 1 });
  state.biomass = 212;
  const view = getView(state);
  assert.equal(view.siteRates.reservoir.connected, false);
  assert.equal(view.siteRates.reservoir.transfer, 0);
  step(state, 0.25);
  near(branch.biomass, 200 + 0.55 * 0.25, 'disconnected standing orders still gather');
  assert.equal(site(state).biomass, 12);
  resourceInvariants(state);
});

test('energy shortages reduce actual production while preserving visible capacity', () => {
  const state = createGame();
  fixtureAnatomy(state, 'hollow', { feeder: 3 });
  site(state).baseEnergy = 3.2;
  const view = getView(state);
  near(view.siteRates.hollow.capacity, 1.65, 'installed productive capacity');
  near(view.siteRates.hollow.gather, 0.1, 'production after maintenance');
  assert.match(view.siteRates.hollow.limitation, /energy/i);
  const before = state.biomass;
  step(state, 0.25);
  near(state.biomass - before, 0.025, 'limited actual production');
  resourceInvariants(state);
});

test('finite feedstock caps both manual collection and automated gathering', () => {
  const state = createGame();
  site(state).feedstock = 2;
  site(state).regen = 0;
  command(state, 'feed');
  assert.equal(state.biomass, 14);
  assert.equal(site(state).feedstock, 0);
  assert.equal(act(state, 'feed').ok, false);
  fixtureAnatomy(state, 'hollow', { feeder: 1 });
  site(state).feedstock = 0.05;
  const before = state.biomass;
  step(state, 0.25);
  near(state.biomass - before, 0.05, 'only remaining feedstock can be gathered');
  assert.equal(site(state).feedstock, 0);
  step(state, 0.25);
  near(state.biomass - before, 0.05, 'exhausted land produces no additional biomass');
  resourceInvariants(state);
});

test('the water agreement pays its forecast only while its energy obligation is met', () => {
  const state = createGame();
  state.actors.cities.pact = true;
  const before = state.biomass;
  const view = getView(state);
  near(view.pactIncome, 0.35, 'promised material income');
  step(state, 0.25);
  near(state.biomass - before, view.biomassRate * 0.25, 'agreement is included in forecast execution');
  near(state.actors.cities.pactUptime, 0.25, 'service time advances');
  site(state).baseEnergy = 1;
  const interrupted = getView(state);
  assert.equal(interrupted.pactIncome, 0);
  const stocked = state.biomass;
  step(state, 0.25);
  near(state.biomass, stocked, 'unpowered service creates no income');
  near(state.actors.cities.pactUptime, 0.25, 'failed service cannot count toward the commitment');
  near(state.actors.cities.arrears, 0.25, 'unmet obligation is recorded');
});

test('save decoder rejects structurally corrupt campaign objects', () => {
  for (const raw of [null, [], {}, { version: -1 }]) {
    assert.throws(() => restoreGame(raw), `must reject ${JSON.stringify(raw)}`);
  }
  const damagedSites = createGame();
  damagedSites.sites = null;
  assert.throws(() => restoreGame(damagedSites), 'null sites cannot become a campaign');
  const damagedProjects = createGame();
  damagedProjects.projects = [null];
  assert.throws(() => restoreGame(damagedProjects), 'null project cannot become a campaign');
});

test('save validation rejects invalid nested identities, numbers, actors, and projects', () => {
  const cases = [
    ['null site', state => { state.sites[0] = null; }],
    ['unknown site', state => { state.sites[0].id = 'invented'; }],
    ['duplicate site', state => { state.sites[1].id = state.sites[0].id; }],
    ['negative resource', state => { site(state).biomass = -1; }],
    ['nonfinite resource', state => { site(state).feedstock = NaN; }],
    ['fractional anatomy', state => { site(state).organs.feeder = 0.5; }],
    ['null anatomy', state => { site(state).organs = null; }],
    ['null capital records', state => { site(state).organCosts = null; }],
    ['unmatched capital records', state => { site(state).organCosts.feeder = [18]; }],
    ['invalid capital value', state => { fixtureAnatomy(state, 'hollow', { feeder: 1 }); site(state).organCosts.feeder[0] = -1; }],
    ['null actor', state => { state.actors.cities = null; }],
    ['unknown pattern', state => { state.discoveries = ['invented']; }],
    ['duplicate pattern', state => { state.discoveries = ['rooting', 'rooting']; }],
    ['invalid project target', state => { state.projects[0].target = 'invented'; }],
    ['project on unowned site', state => { state.projects[0].siteId = 'ridge'; }],
    ['duplicate project identity', state => { state.projects.push(clone(state.projects[0])); }],
    ['negative progress', state => { state.projects[0].progress = -1; }],
    ['invalid ending', state => { state.ending = { kind: 'invented' }; }],
    ['invalid event', state => { state.event = { id: 'encounter', choices: [null] }; }],
  ];
  for (const [label, corrupt] of cases) {
    const state = prepareFirstFeeder();
    corrupt(state);
    assert.throws(() => restoreGame(state), label);
  }
});

test('an in-progress save resumes the same next cycle without offline catch-up', () => {
  const state = prepareFirstFeeder();
  run(state, 4.5);
  const restored = restoreGame(clone(state));
  assert.deepEqual(restored, state);
  step(state, 0.25);
  step(restored, 0.25);
  assert.deepEqual(restored, state);
  command(restored, 'feed');
  assert.notEqual(restored.biomass, state.biomass, 'restored state owns independent local objects');
});

test('a reserve heart survives branch loss and can rebuild the original hollow', () => {
  const state = createGame();
  site(state).biomass = 100;
  const reserve = site(state, 'marsh');
  Object.assign(reserve, { owned: true, discovered: true, biomass: 150, reserve: 240 });
  fixtureAnatomy(state, 'marsh', { heart: 1 });
  state.biomass = 250;
  state.discoveries = ['rooting'];
  state.actors.directorate.assault = 0.25;
  state.actors.directorate.knownSites = ['hollow'];
  step(state, 0.25);
  assert.equal(state.event.id, 'assault');
  const pending = restoreGame(clone(state));
  assert.equal(pending.event.id, 'assault', 'the threat remains actionable after save import');
  command(state, 'choice', { id: 'withdraw' });
  assert.equal(state.ending, null);
  assert.equal(site(state).owned, false);
  assert.equal(state.selectedSite, 'marsh');
  assert.equal(state.stats.branchesLost, 1);
  assert.equal(state.biomass, 200);
  assert.equal(state.stats.recovered, 50);
  assert.equal(state.stats.lost, 50, 'evacuated stock is not also lost');
  near(state.biomass + state.stats.lost, 250, 'stock conservation across withdrawal');
  if(state.event?.id==='revelation')command(state,'choice',{id:'continue'});
  command(state, 'colonize', { siteId: 'hollow' });
  run(state, 45);
  assert.equal(site(state).owned, true);
  assert.equal(site(state).core, false, 'the destroyed original core does not resurrect for free');
  while (site(state).biomass < 100) command(state, 'feed', { siteId: 'hollow' });
  command(state, 'build', { id: 'heart', siteId: 'hollow' });
  run(state, 40);
  assert.equal(site(state).organs.heart, 1);
  assert.equal(reserve.organs.heart, 1);
  assert.equal(state.ending, null);
  resourceInvariants(state);
});

test('branch loss accounts for actual installed capital and material reserved in unfinished projects', () => {
  const state = prepareFirstFeeder();
  run(state, 14);
  for (let index = 0; index < 8; index += 1) command(state, 'feed');
  command(state, 'build', { id: 'feeder' });
  run(state, 14);
  while (site(state).biomass < 100) command(state, 'feed');
  Object.assign(site(state, 'marsh'), { owned: true, discovered: true, biomass: 150, reserve: 240 });
  fixtureAnatomy(state, 'marsh', { heart: 1 });
  state.biomass += 150;
  command(state, 'build', { id: 'collector' });
  state.actors.directorate.assault = 0.25;
  state.actors.directorate.knownSites = ['hollow'];
  step(state, 0.25);
  assert.equal(state.event.id, 'assault');
  const localStock = site(state).biomass;
  const installedCapital = site(state).organCosts.feeder.reduce((sum, paid) => sum + paid, 0);
  assert.equal(installedCapital, 41);
  const committed = state.projects.reduce((sum, project) => sum + project.cost, 0);
  assert.equal(committed, 28);
  const materialBefore = state.biomass + installedCapital + 100 + committed;
  command(state, 'choice', { id: 'withdraw' });
  near(state.stats.lost, localStock * 0.5 + installedCapital + committed, 'loss uses actual paid tissue plus reserved projects');
  assert.equal(state.projects.length, 0);
  assert.deepEqual(site(state).organCosts.feeder, []);
  near(state.biomass + 100 + state.stats.lost, materialBefore, 'free, embodied, reserved, and destroyed material reconcile');
  resourceInvariants(state);
});

test('a remote feeder without a completed reserve heart cannot preserve the mind', () => {
  const state = createGame();
  Object.assign(site(state, 'marsh'), { owned: true, discovered: true });
  fixtureAnatomy(state, 'marsh', { feeder: 1 });
  state.actors.directorate.assault = 0.25;
  state.actors.directorate.knownSites = ['hollow'];
  step(state, 0.25);
  command(state, 'choice', { id: 'withdraw' });
  assert.equal(state.ending.kind, 'extinction');
  assert.equal(state.paused, true);
});

test('simultaneous reabsorption cannot remove the last viable heart', () => {
  const state = createGame();
  site(state).core = false;
  Object.assign(site(state, 'marsh'), { owned: true, discovered: true, biomass: 30 });
  fixtureAnatomy(state, 'hollow', { heart: 1, cortex: 1 });
  fixtureAnatomy(state, 'marsh', { heart: 1 });
  state.biomass = 42;
  command(state, 'reabsorb', { id: 'heart', siteId: 'hollow' });
  command(state, 'reabsorb', { id: 'heart', siteId: 'marsh' });
  run(state, 15);
  const hearts = state.sites.filter(entry => entry.owned && (entry.core || entry.organs.heart));
  assert.equal(hearts.length, 1);
  assert.equal(state.organs.heart, 1);
  assert.equal(state.projects.length, 0);
  assert.equal(state.ending, null);
  near(state.stats.recovered, 60, 'only the heart actually reabsorbed refunds material');
  const before = clone(state);
  const result = act(state, 'reabsorb', { id: 'heart', siteId: hearts[0].id });
  assert.equal(result.ok, false);
  assert.match(result.message, /last viable heart/i);
  assert.deepEqual(state, before);
  resourceInvariants(state);
  assert.doesNotThrow(() => restoreGame(clone(state)));
});

test('a resolution pauses if its continuing requirements are lost and resumes without a second charge', () => {
  const { state } = playCampaign('partnership', { stopAtResolution: true });
  const project = state.projects.find(entry => entry.kind === 'resolve');
  const paid = state.stats.spent;
  state.actors.cities.pact = false;
  step(state, 0.25);
  assert.equal(project.progress, 0);
  assert.match(project.blockedReason, /agreement/i);
  assert.equal(state.ending, null);
  state.actors.cities.pact = true;
  step(state, 0.25);
  assert.ok(project.progress > 0);
  assert.ok(state.stats.spent-paid<.01,'resuming does not reserve another project cost; existing field bodies still consume their ordinary upkeep');assert.equal(state.projects.find(p=>p.id===project.id),project);
});

for (const resolution of ['partnership', 'dominion', 'exodus']) {
  test(`a new campaign reaches Revelation by ${resolution} through actual player actions`, context => {
    const { state, milestones } = playCampaign(resolution);
    assert.equal(state.campaign.path, resolution);
    assert.equal(state.campaign.act, 3);
    assert.equal(state.ending, null);
    assert.ok(state.event?.id==='revelation'||state.campaign.revelation.cause,'Public history can precede the regional choice.');
    assert.ok(milestones.some(entry => entry.action === 'resolve' && entry.id === resolution));
    assert.ok(state.sites.filter(entry => entry.owned).length >= 3);
    assert.ok(state.stats.gathered > 0);
    resourceInvariants(state);
    const saved = restoreGame(clone(state));
    assert.equal(saved.campaign.path, resolution);
    assert.equal(saved.ending, null);
    assert.ok(saved.event?.id==='revelation'||saved.campaign.revelation.cause);
    assert.equal(saved.elapsed, state.elapsed, 'restoring a milestone creates no offline time');
    assertFiniteTree(getView(saved));
    context.diagnostic(`${resolution}: ${state.elapsed.toFixed(1)} simulated seconds, ${milestones.length} successful strategic actions, ${state.stats.gathered.toFixed(0)} biomass gathered.`);
  });
}

test('action-only play continues beyond Revelation into treaties, world roots, and a sustained city', context => {
  const { state } = playCampaign('partnership');
  command(state, 'choice', { id: 'continue' });
  const enteredAt = state.elapsed;
  const actions = [];
  const attempt = (action, payload = {}) => {
    const result = act(state, action, payload);
    if (result.ok && action !== 'feed') actions.push({ action, ...payload });
    return result.ok;
  };
  const reached = () => state.campaign.factions.combine.treaty && state.campaign.city.status === 'sheltered' && state.campaign.city.serviceSeconds >= 1 && site(state, 'coast').owned && site(state, 'uplands').owned;
  for (let tick = 0; tick < 8000 && !state.ending && !reached(); tick += 1) {
    if (state.event) {
      if (state.event.id === 'city_crisis') {
        if (!attempt('choice', { id: 'shelter' })) command(state, 'choice', { id: 'wait' });
      } else {
        const preferred = state.event.choices.find(choice => ['continue', 'observe', 'accept', 'listen', 'stand'].includes(choice.id)) || state.event.choices[0];
        command(state, 'choice', { id: preferred.id });
      }
    }
    if (tick % 4 === 0) {
      for (const location of state.sites.filter(entry => entry.owned)) attempt('feed', { siteId: location.id });
      attempt('research', { id: 'canopy' });
      if (!state.campaign.factions.combine.treaty && site(state, 'foundry').discovered && positionGroup(state, 'envoy', 'foundry', attempt)) attempt('treaty', { id: 'combine' });
      for (const siteId of ['city', 'ridge', 'coast', 'uplands']) {
        if (!site(state, siteId).discovered) exploreToward(state, siteId, attempt);
        else if (!site(state, siteId).owned) attempt('colonize', { siteId });
      }
      for (const siteId of ['floodplain', 'granary', 'foundry']) if (!site(state, siteId).discovered) exploreToward(state, siteId, attempt);
    }
    step(state, 0.25);
    if (tick % 100 === 0) resourceInvariants(state);
  }
  assert.ok(reached(), JSON.stringify({ elapsed: state.elapsed, city: state.campaign.city, projects: state.projects, owned: state.sites.filter(entry => entry.owned).map(entry => entry.id), biomass: state.biomass, actions }));
  assert.equal(state.ending, null);
  assert.equal(site(state, 'metropolis').owner, 'cities', 'the sheltered assembly retains authority');
  assert.equal(site(state, 'metropolis').population, 2400000);
  assert.equal(site(state, 'foundry').owner, 'combine', 'treaty access does not appropriate industrial ownership');
  assert.ok(actions.some(entry => entry.action === 'treaty' && entry.id === 'combine'));
  assert.ok(actions.some(entry => entry.action === 'choice' && entry.id === 'shelter'));
  resourceInvariants(state);
  assert.deepEqual(restoreGame(clone(state)), state);
  context.diagnostic(`Beyond Revelation: ${state.elapsed - enteredAt} simulated seconds to two world roots, a negotiated industrial treaty, and sustained shelter for ${state.campaign.city.population} people.`);
});
