import { groupUpkeep } from '../src/forces.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { act, step, getView, restoreGame } from '../src/engine.js';
import { paidGroup } from './helpers/force-fixtures.js';
import { mobileBody, site, near, command, run, anatomy, copy } from './helpers/mobility-fixture.js';

test('packing reserves the exact inflated organ capital and cancellation returns that same anatomy once', () => {
  const state = mobileBody(), source = site(state), opening = source.biomass;
  const capital = source.organCosts.reef.at(-1), rate = getView(state).siteRates.orbital.gather;
  command(state, 'mobility-pack', { organId: 'reef', siteId: source.id });
  const job = state.mobility.jobs[0];
  assert.equal(job.capital, capital); assert.equal(capital, 350);
  assert.equal(source.organs.reef, 1); assert.deepEqual(source.organCosts.reef, [280]);
  assert.ok(getView(state).siteRates.orbital.gather < rate, 'reserved anatomy stops producing at its original site');
  near(source.biomass, opening - job.fee);
  assert.equal(state.mobility.cargo.length, 0, 'unfinished preparation is not cargo');
  run(state, 10); assert.ok(job.progress > 0 && job.progress < job.duration);
  assert.deepEqual(restoreGame(copy(state)), state);
  const before = source.biomass, recovered = state.stats.recovered;
  command(state, 'mobility-cancel', { id: job.id });
  near(source.biomass - before, job.fee * (1 - job.progress / job.duration));
  near(state.stats.recovered - recovered, job.fee * (1 - job.progress / job.duration));
  assert.equal(source.organs.reef, 2); assert.deepEqual(source.organCosts.reef, [280, 350]);
  assert.equal(state.mobility.jobs.length, 0); assert.equal(state.mobility.cargo.length, 0);
  const after = copy(state); assert.equal(act(state, 'mobility-cancel', { id: job.id }).ok, false); assert.deepEqual(state, after);
  assert.deepEqual(restoreGame(copy(state)), state);
});

test('packing cannot race existing construction or reabsorption for the same installed capital', () => {
  for (const pendingKind of ['build', 'reabsorb']) {
    const state = mobileBody();
    command(state, pendingKind, { id: 'reef', siteId: 'orbital' });
    const before = copy(state);
    assert.equal(act(state, 'mobility-pack', { organId: 'reef', siteId: 'orbital' }).ok, false);
    assert.deepEqual(state, before, `packing must not take anatomy promised to ${pendingKind}`);
  }
  const state = mobileBody();
  command(state, 'build', { id: 'nursery', siteId: 'orbital' }); run(state, 40);
  command(state, 'delegate', { siteId: 'orbital' });
  const before = copy(state);
  assert.equal(act(state, 'mobility-pack', { organId: 'reef', siteId: 'orbital' }).ok, false);
  assert.deepEqual(state, before, 'a paid delegation cannot be preempted by dismantling the promised body');
});

test('packed tissue, reserved packing, loose material, and embarked bodies share one finite hold', () => {
  const state = mobileBody();
  const group = paidGroup(state, 'warden', 'orbital', { biomass: 20 });
  command(state, 'mobility-pack', { organId: 'reef', siteId: 'orbital' });
  const job = state.mobility.jobs[0];
  for (let i = 0; i < 30; i++) act(state, 'ark-load', { id: 'biomass' });
  near(state.late.ark.biomass + job.capital, state.late.ark.capacity);
  assert.equal(act(state, 'group-embark', { groupId: group.id }).ok, false, 'reserved packing already occupies its promised hold volume');
  const overCapacity = copy(state); overCapacity.late.ark.biomass += 1;
  assert.throws(() => restoreGame(overCapacity));
  command(state, 'mobility-cancel', { id: job.id });
  command(state, 'group-embark', { groupId: group.id });
  assert.deepEqual(group.location, { kind: 'ark', vesselId: 'vessel-1' });
  assert.deepEqual(restoreGame(copy(state)), state);
});

test('a paid organ travels dormant and is transplanted with its original capital after local work', () => {
  const state = mobileBody();
  command(state, 'mobility-pack', { organId: 'reef', siteId: 'orbital' });
  const packedCapital = state.mobility.jobs[0].capital;
  run(state, 60);
  const cargo = copy(state.mobility.cargo[0]);
  assert.equal(cargo.capital, packedCapital); assert.equal(cargo.sourceId, 'orbital');
  assert.equal(site(state).organs.reef, 1);
  for (let i = 0; i < 5; i++) command(state, 'ark-load', { id: 'biomass' });
  command(state, 'voyage', { id: 'cinderbelt' });
  run(state, 30);
  assert.deepEqual(restoreGame(copy(state)), state, 'carried anatomy and a partial voyage roundtrip together');
  assert.equal(act(state, 'mobility-unpack', { cargoId: cargo.id, siteId: 'cinderbelt' }).ok, false);
  run(state, 210);
  const target = site(state, 'cinderbelt'), before = target.biomass;
  command(state, 'mobility-unpack', { cargoId: cargo.id, siteId: target.id });
  const work = state.mobility.jobs[0];
  assert.deepEqual(work.cargo, cargo); assert.equal(state.mobility.cargo.length, 0);
  assert.equal(target.organs.reef, 0); near(target.biomass, before - work.fee);
  run(state, 10); assert.ok(work.progress > 0);
  assert.deepEqual(restoreGame(copy(state)), state);
  run(state, work.duration);
  assert.equal(state.mobility.jobs.length, 0);
  assert.equal(target.organs.reef, 1); assert.deepEqual(target.organCosts.reef, [packedCapital]);
  assert.equal(state.mobility.cargo.length, 0);
  assert.deepEqual(site(state).organCosts.reef, [280]);
  assert.ok(getView(state).siteRates.cinderbelt.gather > 0);
  assert.deepEqual(restoreGame(copy(state)), state);
});

test('remote ports and a daughter compact cannot grant command over another body', () => {
  const state = mobileBody();
  const before = copy(state);
  assert.equal(act(state, 'mobility-pack', { organId: 'solar', siteId: 'hollow' }).ok, false);
  assert.deepEqual(state, before);
  command(state, 'build', { id: 'nursery', siteId: 'orbital' }); run(state, 40);
  command(state, 'delegate', { siteId: 'orbital' });
  run(state, 95);
  const mind = state.campaign.daughters[0]; assert.ok(mind);
  const entrusted = copy(state);
  assert.equal(act(state, 'mobility-pack', { organId: 'reef', siteId: 'orbital' }).ok, false);
  assert.deepEqual(state, entrusted, 'transit and contribution consent do not permit dismantling her anatomy');
  assert.deepEqual(restoreGame(copy(state)), state);
});

test('losing the departure body cannot delete tissue already physically aboard the travelling ark', () => {
  const state = mobileBody();
  command(state, 'mobility-pack', { organId: 'reef', siteId: 'orbital' }); run(state, 60);
  const cargo = copy(state.mobility.cargo[0]);
  for (let i = 0; i < 5; i++) command(state, 'ark-load', { id: 'biomass' });
  command(state, 'voyage', { id: 'cinderbelt' });
  anatomy(state, 'orbital', { solar: 0, deepcortex: 12 });
  Object.assign(site(state), { health: .000001, brownout: 60 });
  step(state, .25);
  assert.equal(site(state).owned, false);
  assert.equal(state.ending, null);
  assert.deepEqual(state.mobility.cargo, [cargo]);
  assert.deepEqual(restoreGame(copy(state)), state);
  run(state, 239.75);
  assert.equal(state.late.ark.location, 'cinderbelt');
  assert.deepEqual(state.mobility.cargo, [cargo]);
  assert.deepEqual(restoreGame(copy(state)), state);
});

test('stripping converts only committed finite local feedstock and cancellation leaves a permanent scar', () => {
  const state = mobileBody(), source = site(state, 'hollow');
  command(state, 'policy-feed', { id: 'mixed' });
  const beforeRate = getView(state).siteRates.hollow.regen;
  command(state, 'policy-feed', { id: 'consume' });
  const openingStock = source.feedstock, openingBiomass = source.biomass;
  command(state, 'mobility-strip', { siteId: source.id });
  const job = state.mobility.jobs[0];
  near(job.stock, Math.min(600, openingStock));
  near(source.feedstock, openingStock - job.stock);
  near(source.biomass, openingBiomass - 30);
  run(state, 30);
  assert.ok(job.processed > 0 && job.processed < job.stock);
  near(job.yielded, job.processed * .8);
  near(source.biomass, openingBiomass - 30 + job.yielded);
  const remainingStock = job.stock - job.processed, beforeCancel = source.feedstock, remainingFee = job.fee * (1 - job.progress / job.duration);
  const material = source.biomass;
  command(state, 'mobility-cancel', { id: job.id });
  near(source.feedstock, beforeCancel + remainingStock);
  near(source.biomass, material + remainingFee);
  const scar = state.mobility.stripped.hollow;
  near(scar.consumed, job.processed); near(scar.yielded, job.yielded);
  command(state, 'policy-feed', { id: 'mixed' });
  assert.ok(getView(state).siteRates.hollow.regen < beforeRate, 'converted substrate cannot retain its former productive ecology');
  assert.deepEqual(restoreGame(copy(state)), state);
  const after = copy(state); assert.equal(act(state, 'mobility-cancel', { id: job.id }).ok, false); assert.deepEqual(state, after);
});

test('stripping refuses inhabited or industrial ground instead of treating its people as unused feedstock', () => {
  const state = mobileBody(); command(state, 'policy-feed', { id: 'consume' });
  const before = copy(state);
  assert.ok(site(state).population > 0 || site(state).industry > 0);
  assert.equal(act(state, 'mobility-strip', { siteId: 'orbital' }).ok, false);
  assert.deepEqual(state, before);
});

test('native mobility saves reject corrupt jobs, cargo identity, and disguised hold overflow', () => {
  const state = mobileBody();
  command(state, 'mobility-pack', { organId: 'reef', siteId: 'orbital' }); run(state, 10);
  for (const mutate of [
    raw => { delete raw.mobility; },
    raw => { raw.mobility.jobs[0].capital = -1; },
    raw => { raw.mobility.jobs[0].organId = 'invented'; },
    raw => { raw.mobility.jobs[0].siteId = 'invented'; },
    raw => { raw.mobility.jobs[0].progress = raw.mobility.jobs[0].duration + 1; },
    raw => { raw.mobility.jobs[0].fee = 0; },
    raw => { raw.mobility.jobs.push(copy(raw.mobility.jobs[0])); },
    raw => { raw.late.ark.biomass = raw.late.ark.capacity; },
  ]) { const invalid = copy(state); mutate(invalid); assert.throws(() => restoreGame(invalid)); }
  run(state, 60);
  for (const mutate of [
    raw => { raw.mobility.cargo.push(copy(raw.mobility.cargo[0])); },
    raw => { raw.mobility.cargo[0].packedAt = raw.elapsed + 1; },
    raw => { raw.mobility.cargo[0].capital = Infinity; },
    raw => { raw.mobility.cargo[0].sourceId = 'invented'; },
    raw => { raw.mobility.stripped.hollow = { consumed: 5, yielded: 1000, lostStock: 0 }; },
  ]) { const invalid = copy(state); mutate(invalid); assert.throws(() => restoreGame(invalid)); }
  assert.deepEqual(restoreGame(copy(state)), state);
});

test('a paused stripping reservation leaves room under the finite cap for exact physical restitution', () => {
  const state = mobileBody(), source = site(state, 'hollow');
  command(state, 'policy-feed', { id: 'consume' });
  command(state, 'mobility-strip', { siteId: source.id });
  const job = state.mobility.jobs[0]; run(state, 30);
  const progress = job.progress, unprocessed = job.stock - job.processed;
  command(state, 'policy-feed', { id: 'cultivate' });
  // The paused extraction has left a fast-regrowing but still finite ecology.
  anatomy(state, 'hollow', { canopy_organ: 3 });
  run(state, 80);
  near(job.progress, progress, 'changing to cultivation cannot keep stripping in the background');
  near(source.feedstock + unprocessed, 2200, 'regrowth preserves physical room for the reserved raw stock');
  assert.deepEqual(restoreGame(copy(state)), state);
  command(state, 'mobility-cancel', { id: job.id });
  near(source.feedstock, 2200);
  assert.deepEqual(restoreGame(copy(state)), state, 'cancellation at the cap must not produce an unloadable save');
});

test('destroying the ark loses embarked tissue once while unfinished preparation remains ashore', () => {
  const state = mobileBody();
  command(state, 'mobility-pack', { organId: 'reef', siteId: 'orbital' }); run(state, 60);
  const cargoCapital = state.mobility.cargo[0].capital;
  const group = paidGroup(state, 'warden', 'orbital', { biomass: 20 });
  command(state, 'group-embark', { groupId: group.id });
  command(state, 'mobility-pack', { organId: 'solar', siteId: 'orbital' });
  const ashore = state.mobility.jobs[0];
  for (let i = 0; i < 5; i++) command(state, 'ark-load', { id: 'biomass' });
  command(state, 'voyage', { id: 'cinderbelt' });
  // Isolate the starvation boundary after an otherwise valid paid departure.
  state.late.ark.biomass = .001;
  const lost = state.stats.lost, openingCarried=group.biomass, carriedUpkeep=Math.min(group.biomass,.01*groupUpkeep(group)*.25), expectedCapitalLoss = state.late.ark.capital + cargoCapital + group.capital.reduce((a, b) => a + b, 0);
  step(state, .25);
  assert.equal(state.late.ark.built, false); assert.equal(state.mobility.cargo.length, 0);
  near(state.stats.lost - lost, expectedCapitalLoss + openingCarried-carriedUpkeep);
  assert.ok(group.biomass<=openingCarried,'Actual formation upkeep is spent before the vessel loss; it cannot also be lost.');
  assert.ok(state.mobility.jobs.includes(ashore), 'the ship cannot destroy work that never embarked');
  assert.equal(state.forces.groups.some(current => current.id === group.id), false);
  assert.deepEqual(restoreGame(copy(state)), state);
  command(state, 'mobility-cancel', { id: ashore.id });
  assert.ok(site(state).organCosts.solar.includes(ashore.capital));
  step(state, .25); near(state.stats.lost - lost, expectedCapitalLoss + openingCarried-carriedUpkeep);
  assert.ok(group.biomass<=openingCarried,'Actual formation upkeep is spent before the vessel loss; it cannot also be lost.');
  assert.deepEqual(restoreGame(copy(state)), state);
});

test('installation remains physically ashore after departure and cannot be teleported back by cancellation', () => {
  const state = mobileBody();
  command(state, 'mobility-pack', { organId: 'reef', siteId: 'orbital' }); run(state, 60);
  const cargo = copy(state.mobility.cargo[0]);
  for (let i = 0; i < 5; i++) command(state, 'ark-load', { id: 'biomass' });
  command(state, 'voyage', { id: 'cinderbelt' }); run(state, 240);
  command(state, 'mobility-unpack', { cargoId: cargo.id, siteId: 'cinderbelt' });
  const job = state.mobility.jobs[0];
  command(state, 'voyage', { id: 'pelagos' });
  const before = copy(state); assert.equal(act(state, 'mobility-cancel', { id: job.id }).ok, false); assert.deepEqual(state, before);
  step(state, .25); assert.ok(job.progress > 0, 'installation can continue from locally committed tissue after the carrier departs');
  assert.equal(state.mobility.cargo.length, 0); assert.deepEqual(restoreGame(copy(state)), state);
  const lost = state.stats.lost, localReserve = site(state, 'cinderbelt').biomass;
  command(state, 'mobility-abandon', { id: job.id });
  near(state.stats.lost - lost, cargo.capital + job.fee * (1 - job.progress / job.duration));
  near(site(state, 'cinderbelt').biomass, localReserve);
  assert.equal(site(state, 'cinderbelt').organs.reef, 0); assert.equal(state.mobility.jobs.length, 0);
  assert.deepEqual(restoreGame(copy(state)), state);
});

test('mobility work uses the same finite attention and local energy allocation shown in its forecast', () => {
  const state = mobileBody();
  anatomy(state, 'hollow', { cortex: 1 }); anatomy(state, 'orbital', { cortex: 0 });
  command(state, 'build', { id: 'feeder', siteId: 'hollow' });
  command(state, 'build', { id: 'collector', siteId: 'hollow' });
  command(state, 'build', { id: 'senses', siteId: 'hollow' });
  command(state, 'build', { id: 'shell', siteId: 'hollow' });
  command(state, 'mobility-pack', { organId: 'reef', siteId: 'orbital' });
  const job = state.mobility.jobs[0]; anatomy(state, 'hollow', { cortex: 0 });
  assert.equal(getView(state).mobilityRates[job.id].rate, 0);
  step(state, .25); near(job.progress, 0);
  for (const project of [...state.projects]) command(state, 'cancel', { id: project.id });
  anatomy(state, 'orbital', { solar: 0, deepcortex: 12 });
  assert.equal(getView(state).mobilityRates[job.id].rate, 0);
  step(state, .25); near(job.progress, 0, 'a material reservation is not a free energy source');
  anatomy(state, 'orbital', { solar: 2, deepcortex: 0 });
  const forecast = getView(state), opening = job.progress;
  assert.ok(forecast.mobilityRates[job.id].rate > 0);
  step(state, .25); near(job.progress - opening, forecast.mobilityRates[job.id].rate * .25);
  assert.deepEqual(restoreGame(copy(state)), state);
});

test('dormant cargo upkeep uses opening local reserves and never spends future gathering twice', () => {
  const state = mobileBody();
  command(state, 'mobility-pack', { organId: 'reef', siteId: 'orbital' }); run(state, 60);
  command(state, 'ark-load', { id: 'biomass' });
  const source = site(state); source.biomass = .001;
  const forecast = getView(state), rate = forecast.siteRates.orbital, cargo = state.late.ark.biomass;
  const upkeep = .02 + state.mobility.cargo[0].capital * .00002;
  near(rate.arkSupply, .004); assert.ok(rate.gather > 0);
  const civic = forecast.treatyTransfers.filter(transfer => transfer.to === 'orbital').reduce((sum, transfer) => sum + transfer.amount, 0);
  step(state, .25);
  near(state.late.ark.biomass, cargo - (upkeep - rate.arkSupply) * .25);
  near(source.biomass, .001 + (rate.biomassRate + civic) * .25, 'future gathering remains in the dock after the opening-stock payment');
  assert.deepEqual(restoreGame(copy(state)), state);
});

test('voyage affordability includes embarked formation upkeep and credits their own carried provision', () => {
  for (const ownProvision of [0, 30]) {
    const state = mobileBody();
    const group = paidGroup(state, 'colossus', 'orbital', { count: 3, biomass: ownProvision });
    command(state, 'group-embark', { groupId: group.id });
    command(state, 'ark-load', { id: 'biomass' }); command(state, 'ark-load', { id: 'biomass' });
    near(state.late.ark.biomass, 400);
    const reason = getView(state).late.destinations.find(destination => destination.id === 'cinderbelt').disabledReason;
    const before = copy(state), result = act(state, 'voyage', { id: 'cinderbelt' });
    if (ownProvision === 0) {
      assert.ok(reason, 'displayed departure readiness must reserve the formations’ actual passage food');
      assert.equal(result.ok, false); assert.deepEqual(state, before);
      command(state, 'ark-load', { id: 'biomass' });
      assert.equal(getView(state).late.destinations.find(destination => destination.id === 'cinderbelt').disabledReason, '');
      command(state, 'voyage', { id: 'cinderbelt' });
    } else {
      assert.equal(reason, ''); assert.equal(result.ok, true, 'their already paid own provision offsets shared ark food');
    }
    run(state, 240);
    assert.equal(state.late.ark.voyage, null); assert.equal(state.late.ark.location, 'cinderbelt');
    assert.ok(site(state, 'cinderbelt').organs.heart > 0, 'the reserved food leaves enough for the paid landing');
    near(group.biomass, Math.max(0, ownProvision - 3 * .035 * 240));
    assert.deepEqual(restoreGame(copy(state)), state);
  }
});
