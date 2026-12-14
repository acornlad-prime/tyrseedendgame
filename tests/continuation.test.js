import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, act, step, getView, restoreGame, DISCOVERIES } from '../src/engine.js';
import { createAccessAgreement } from '../src/governance.js';
import { anatomy, site, near, command, run, copy } from './helpers/mobility-fixture.js';
import { paidGroup } from './helpers/force-fixtures.js';
import { paidHarvestDelivery } from './helpers/configuration-fixture.js';

// Focused operational fixtures. The fresh journey earns and transports the
// actual anatomy before passing the same public commissioning calculation.
function localHome(id = 'cinderbelt') {
  const state = createGame();
  state.campaign.act = 5; state.campaign.path = 'partnership'; state.campaign.city.status = 'aided';
  state.actors.directorate.defeated = true;
  state.flags = { encounter: true, echo: true, pactOffered: true };
  state.discoveries = DISCOVERIES.map(pattern => pattern.id);
  site(state, 'hollow').biomass = 10000;
  anatomy(state, 'hollow', { cortex: 3, solar: 1 });
  Object.assign(site(state, id), { owned: true, discovered: true, biomass: 1500 });
  anatomy(state, id, { heart: 1, cortex: 1, nursery: 1, reef: 1, solar: 1 });
  state.selectedSite = id;
  for (const faction of Object.values(state.campaign.factions)) faction.cooldown = 10000;
  return state;
}

test('an offworld body qualifies only after actual local operation and the displayed production equals execution', () => {
  const state = localHome(), location = site(state, 'cinderbelt');
  const forecast = getView(state), opening = location.biomass;
  assert.equal(forecast.late.commissioning.qualified, false);
  assert.equal(forecast.late.commissioning.progress, 0);
  const before = copy(state); getView(state); assert.deepEqual(state, before, 'reading the proof does not advance it');
  step(state, .25);
  const record = state.late.commissioning.records.cinderbelt;
  near(record.progress, .25);
  near(record.produced, forecast.late.commissioning.rates.biomassRate * .25);
  near(location.biomass - opening, record.produced);
  run(state, 119.75);
  assert.equal(getView(state).late.commissioning.qualified, false);
  assert.deepEqual(restoreGame(copy(state)), state, 'an unfinished observation roundtrips exactly');
  run(state, 120);
  assert.equal(getView(state).late.commissioning.qualified, true);
  assert.ok(record.qualifiedAt !== null); near(record.progress, 240); near(record.produced, 120);
  assert.equal(getView(state).siteRates.cinderbelt.connected, false);
  assert.ok(getView(state).transfers.every(transfer => transfer.to !== 'cinderbelt'));
  assert.deepEqual(restoreGame(copy(state)), state);
});

test('hand feeding and failed local metabolism reset the observation instead of buying a qualification', () => {
  const state = localHome();
  run(state, 30);
  assert.ok(state.late.commissioning.records.cinderbelt.progress > 0);
  command(state, 'feed', { siteId: 'cinderbelt' });
  assert.deepEqual(state.late.commissioning.records.cinderbelt, { progress: 0, produced: 0, qualifiedAt: null });
  run(state, 240);
  assert.equal(getView(state).late.commissioning.qualified, true);
  anatomy(state, 'cinderbelt', { reef: 0 });
  site(state, 'cinderbelt').biomass = 100000;
  step(state, .25);
  assert.equal(getView(state).late.commissioning.qualified, false);
  assert.deepEqual(state.late.commissioning.records.cinderbelt, { progress: 0, produced: 0, qualifiedAt: null });
  assert.ok(getView(state).late.commissioning.requirements.some(requirement => requirement.id === 'yield' && !requirement.met));
  assert.deepEqual(restoreGame(copy(state)), state);
});

test('civic payments cannot count as an independent offworld metabolism', () => {
  const state = localHome('lunar_refuge');
  createAccessAgreement(state, 'directorate');
  const forecast = getView(state);
  assert.ok(forecast.treatyTransfers.some(transfer => transfer.to === 'lunar_refuge' && transfer.amount > 0));
  assert.ok(forecast.late.commissioning.rates.imports > 0);
  run(state, 260);
  assert.equal(getView(state).late.commissioning.qualified, false);
  assert.ok(!state.late.commissioning.records.lunar_refuge || state.late.commissioning.records.lunar_refuge.progress === 0);
  assert.deepEqual(restoreGame(copy(state)), state);
});

test('current proofs reject impossible records and version-five migration grants no unearned qualification', () => {
  const state = localHome(); run(state, 60);
  for (const mutate of [
    raw => { delete raw.late.commissioning; },
    raw => { raw.late.commissioning.records.hollow = copy(raw.late.commissioning.records.cinderbelt); },
    raw => { raw.late.commissioning.records.cinderbelt.progress = 241; },
    raw => { raw.late.commissioning.records.cinderbelt.produced = 121; },
    raw => { raw.late.commissioning.records.cinderbelt.qualifiedAt = raw.elapsed; },
    raw => { raw.late.commissioning.records.cinderbelt.produced = Infinity; },
  ]) { const invalid = copy(state); mutate(invalid); assert.throws(() => restoreGame(invalid)); }
  const legacy = copy(state); legacy.version = 5; delete legacy.mobility; delete legacy.late.commissioning;
  const restored = restoreGame(legacy);
  assert.deepEqual(restored.late.commissioning.records, {});
  assert.deepEqual(restored.mobility.cargo, []); assert.deepEqual(restored.mobility.jobs, []);
  for (const location of state.sites) {
    const actual = site(restored, location.id);
    near(actual.biomass, location.biomass); assert.deepEqual(actual.organCosts, location.organCosts);
  }
  assert.deepEqual(restoreGame(copy(restored)), restored);
});

test('separate inheritance requires the commissioned destination continuously without a second reservation', () => {
  const state = localHome(), location = site(state, 'cinderbelt');
  anatomy(state, location.id, { void_nursery: 1 });
  Object.assign(state.late.ark, { built: true, capital: 2200, siteId: 'orbital', location: location.id, biomass: 1000, launched: true });
  paidHarvestDelivery(state, location.id);
  assert.equal(act(state, 'finale', { id: 'separate' }).ok, false, 'a funded ark and fresh landing are not proof of an independent body');
  run(state, 240);
  assert.equal(getView(state).late.commissioning.qualified, true);
  command(state, 'finale', { id: 'separate' });
  const project = state.projects.find(project => project.kind === 'finale'), cost = project.cost;
  step(state, .25); assert.ok(project.progress > 0);
  command(state, 'feed', { siteId: location.id });
  const progress = project.progress;
  step(state, .25); near(project.progress, progress); assert.ok(project.blockedReason);
  assert.equal(state.ending, null);
  const spent = state.stats.spent;
  run(state, 240 + project.duration);
  assert.equal(state.ending?.kind, 'inheritance');
  assert.equal(state.late.outcome.resolution, 'separate');
  assert.ok(state.stats.spent - spent < cost, 'resumed inheritance charges upkeep, not another construction reservation');
  assert.deepEqual(restoreGame(copy(state)), state);
});

test('replacement requires actual command of the Cradle before commitment and until completion', () => {
  const prepared = localHome();
  anatomy(prepared, 'cinderbelt', { void_nursery: 1 });
  prepared.late.mother.stage = 'demands';
  command(prepared, 'mother-oppose');
  run(prepared, 540);
  assert.deepEqual(getView(prepared).late.mother.capability.productiveSites, ['rendezvous', 'cradle']);
  assert.deepEqual(getView(prepared).late.mother.capability.supportSites, ['rendezvous', 'cradle']);

  // Prepare a physically present assault expedition, paying its vessel, bodies,
  // and carried provision from existing player reserves. Neither port is owned.
  const vesselSource = site(prepared, 'hollow'), provisionSource = site(prepared, 'cinderbelt');
  assert.ok(vesselSource.biomass >= 2200 && provisionSource.biomass >= 1200);
  vesselSource.biomass -= 2200; prepared.stats.spent += 2200;
  provisionSource.biomass -= 1200;
  Object.assign(prepared.late.ark, {
    built: true, capital: 2200, siteId: 'orbital', location: 'rendezvous', biomass: 1200, launched: true,
  });
  paidHarvestDelivery(prepared, 'cinderbelt');
  site(prepared, 'rendezvous').discovered = true;
  const groups = [paidGroup(prepared, 'colossus', 'cinderbelt', { count: 3 }), paidGroup(prepared, 'colossus', 'cinderbelt', { count: 3 })];
  for (const group of groups) group.location = { kind: 'ark' };
  assert.equal(site(prepared, 'rendezvous').owned, false);
  assert.equal(site(prepared, 'cradle').owned, false);

  command(prepared, 'operation', {
    kind: 'secure', sourceId: 'rendezvous', siteId: 'rendezvous', groupIds: groups.map(group => group.id), support: 100,
  });
  run(prepared, 81);
  assert.equal(site(prepared, 'rendezvous').administration, 'rule');
  command(prepared, 'ark-found');
  // Leave an actual garrison to meet Mother's intervention while the other
  // group travels aboard the supplied vessel to her remaining stronghold.
  command(prepared, 'group-embark', { groupId: groups[1].id });
  command(prepared, 'voyage', { id: 'cradle' }); run(prepared, 240);
  command(prepared, 'operation', {
    kind: 'secure', sourceId: 'cradle', siteId: 'cradle', groupIds: [groups[1].id], support: 100,
  });
  run(prepared, 120);
  assert.equal(site(prepared, 'cradle').administration, 'rule');
  command(prepared, 'ark-found');
  for (let wait = 0; wait < 100 && getView(prepared).late.mother.capability.groups; wait += 1) run(prepared, 30);
  assert.equal(getView(prepared).late.mother.capability.defeated, true, 'productive sites, stronghold, and paid intervention forces are all resolved');
  assert.ok(prepared.late.mother.biomass > 600, 'replacement depends on actual capacity rather than an arbitrary empty treasury');
  while (site(prepared, 'cradle').biomass < 500) command(prepared, 'feed', { siteId: 'cradle' });
  command(prepared, 'build', { id: 'nursery', siteId: 'cradle' }); run(prepared, 36);
  prepared.selectedSite = 'cinderbelt';
  assert.equal(getView(prepared).late.finales.find(finale => finale.id === 'replace').disabledReason, '');
  assert.deepEqual(restoreGame(copy(prepared)), prepared);

  for (const commitFirst of [false, true]) {
    const state = restoreGame(copy(prepared)), cradle = site(state, 'cradle');
    if (commitFirst) command(state, 'finale', { id: 'replace' });
    command(state, 'delegate', { siteId: cradle.id }); run(state, 90.25);
    const mind = state.campaign.daughters.find(mind => mind.holdings.includes(cradle.id)); assert.ok(mind);
    assert.equal(cradle.owned, true, 'the physical root persists while decision authority changes');
    assert.ok(getView(state).late.finales.find(finale => finale.id === 'replace').disabledReason);
    if (commitFirst) {
      const project = state.projects.find(project => project.kind === 'finale'), progress = project.progress;
      assert.ok(progress > 0 && progress < project.duration);
      run(state, 190);
      near(project.progress, progress); assert.ok(project.blockedReason); assert.equal(state.ending, null);
      const reserve = site(state, 'cinderbelt').biomass;
      command(state, 'cancel', { id: project.id });
      near(site(state, 'cinderbelt').biomass - reserve, project.cost * (1 - progress / project.duration));
    } else {
      const before = copy(state); assert.equal(act(state, 'finale', { id: 'replace' }).ok, false); assert.deepEqual(state, before);
    }
    assert.deepEqual(restoreGame(copy(state)), state);
  }
});

test('fresh local gathering cannot satisfy the opening reserve requirement in its own cycle', () => {
  const state = localHome(), location = site(state, 'cinderbelt');
  location.biomass = 119.99;
  assert.ok(getView(state).siteRates.cinderbelt.gather > 0);
  step(state, .25); assert.ok(location.biomass >= 120);
  assert.ok(!state.late.commissioning.records.cinderbelt || state.late.commissioning.records.cinderbelt.progress === 0);
  step(state, .25);
  near(state.late.commissioning.records.cinderbelt.progress, .25, 'the newly gathered material becomes opening reserve only next cycle');
  assert.deepEqual(restoreGame(copy(state)), state);
});
