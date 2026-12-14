import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, act, step, getView, restoreGame, DISCOVERIES } from '../src/engine.js';
import { createAccessAgreement, newDaughter } from '../src/governance.js';
import { anatomy } from './helpers/mobility-fixture.js';
import { paidGroup } from './helpers/force-fixtures.js';
import { resolveSupplementalStory } from './helpers/story-driver.js';

const at = (s, id) => s.sites.find(site => site.id === id);
const thread = (s, id) => s.lifeStory.threads.find(row => row.id === id);
const view = s => getView(s, { includePlanning: false });
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-6, `${actual} != ${expected}`);
function command(s, action, payload = {}) {
  const result = act(s, action, payload);
  assert.equal(result.ok, true, `${action} ${JSON.stringify(payload)}: ${result.message}`);
  return result;
}

// PREPARED SCENARIOS, not earned campaigns: these starting stocks, knowledge,
// anatomy, access, damage and (where requested) occupations are fixture inputs.
// Every change after this factory returns goes through the public engine.
function prepared({ sites = ['hollow'], damage = null, breach = false, occupied = [], daughter = false, fleetSource = null, armor = false, daughterHoldings = ['reservoir', 'archipelago', 'caldera', 'desert'], hiddenSites = [] } = {}) {
  const s = createGame();
  s.campaign.act = 4;
  s.campaign.path = 'partnership';
  s.campaign.city.status = 'aided';
  s.flags = { encounter: true, echo: true, pactOffered: true };
  s.actors.directorate.defeated = true;
  s.discoveries = DISCOVERIES.map(row => row.id);
  for (const site of s.sites) if (site.act !== 5) site.discovered = true;
  for (const id of sites) {
    Object.assign(at(s, id), { owned: true, discovered: true, biomass: 12000, reserve: 120 });
    anatomy(s, id, { heart: 1, collector: 5, cortex: 3, feeder: 2, conduit: 3 });
  }
  for (const [id, faction] of Object.entries(s.campaign.factions)) {
    faction.relation = 80;
    faction.biomass = 12000;
    createAccessAgreement(s, id);
  }
  if (armor) anatomy(s, 'hollow', { shell: 1 });
  if (damage === 'body') at(s, 'hollow').health = .4;
  if (damage === 'works') s.regionalDevelopment.regions.granary.infrastructure = .5;
  if (breach) {
    const agreement = s.governance.agreements.find(row => row.kind === 'access' && row.participants.includes('cities'));
    agreement.status = 'breached';
    agreement.breach = 'Prepared scenario: the named civic service stopped.';
    s.campaign.factions.cities.treaty = false;
  }
  for (const id of occupied) {
    at(s, id).administration = 'rule';
    s.forces.occupations.push({ siteId: id, actorId: 'player', previousOwner: at(s, id).owner, resistance: 30, establishedAt: 0 });
    paidGroup(s, 'colossus', id, { fundingSiteId: id, biomass: 300 });
  }
  if (fleetSource) anatomy(s, fleetSource, { mobile_nursery: 1, conduit: 6 });
  if (daughter) {
    const d = newDaughter(s, 'daughter-1', at(s, 'reservoir'));
    Object.assign(d, { status: 'independent', mandate: 'expand', holdings: daughterHoldings, discoveries: [...s.discoveries, 'ecology', 'coordination', 'propagation'] });
    s.campaign.daughters.push(d);
    anatomy(s, 'reservoir', { mobile_nursery: 1, nursery: 1, feeder: 6, conduit: 6 });
    anatomy(s, 'quarry', { mobile_nursery: 1, nursery: 1, conduit: 6 });
  }
  for (const id of hiddenSites) at(s, id).discovered = false;
  command(s, 'speed', { value: 1 });
  return s;
}

function settle(s, protectedThread = null) {
  if (s.lifeStory.pending?.threadId === protectedThread) return;
  resolveSupplementalStory(s);
  if (s.event) {
    const choice = s.event.choices.find(row => ['listen', 'consider', 'continue'].includes(row.id)) || s.event.choices[0];
    command(s, 'choice', { id: choice.id });
  }
  if (s.paused && !s.event && !s.lifeStory.pending) command(s, 'pause');
}
function until(s, condition, seconds = 900, protectedThread = null) {
  const deadline = s.elapsed + seconds;
  for (let ticks = 0; !condition() && s.elapsed < deadline && ticks < seconds * 8 + 200; ticks++) {
    settle(s, protectedThread);
    assert.equal(s.ending, null, 'the prepared life must survive');
    assert.ok(!s.lifeStory.pending || s.lifeStory.pending.threadId !== protectedThread,
      `target encounter ${protectedThread} must be answered explicitly before further time passes`);
    step(s, .25);
  }
  assert.ok(condition(), `public simulation did not reach its condition after ${seconds}s; elapsed=${s.elapsed}; event=${s.event?.id}; pending=${s.lifeStory.pending?.threadId}`);
  settle(s, protectedThread);
}
function pass(s, seconds, protectedThread = null) {
  const end = s.elapsed + seconds;
  until(s, () => s.elapsed >= end, seconds + 1, protectedThread);
}
function open(s, id) {
  settle(s, id);
  if (s.lifeStory.pending?.threadId !== id) {
    if (thread(s, id).nextAt > s.elapsed) {
      until(s, () => s.elapsed >= thread(s, id).nextAt || s.lifeStory.pending?.threadId === id, 200, id);
    }
    if (s.lifeStory.pending?.threadId !== id) command(s, 'life-story-open', { id });
  }
  const pending = view(s).lifeStory.pending;
  assert.equal(pending.threadId, id);
  return pending;
}
function choose(s, id) {
  const pending = view(s).lifeStory.pending;
  const choice = pending.choices.find(row => row.id.endsWith(`:${id}`));
  assert.ok(choice, `${id} must exist in ${pending.id}`);
  assert.equal(choice.disabledReason, '');
  command(s, 'life-story-choice', { id: choice.id });
}
function native(s) {
  command(s, 'speed', { value: s.speed });
  const restored = restoreGame(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(restored, s);
  const restoredView = view(restored), originalView = view(s);
  for (const key of ['lifeStory', 'lifePolitics', 'lifeBody']) assert.deepEqual(restoredView[key], originalView[key]);
  return restored;
}
const political = (s, path, action, args = {}) => command(s, `life-politics-${action}`, { path, ...args });
const operation = (s, path, action, args = {}) => political(s, path, 'operation', { operation: action, ...args });

for (const response of ['compensate', 'terminate']) test(`public agreement recovery: ${response} keeps the actual rights, payment and scar`, () => {
  let s = prepared({ breach: true });
  const agreementId = s.governance.agreements.find(row => row.status === 'breached').id;
  open(s, 'agreement-recovery');
  choose(s, 'local');
  s = native(s);
  open(s, 'agreement-recovery');
  const before = at(s, 'hollow').biomass;
  const compensation = s.governance.agreements.find(row => row.id === agreementId).terms.compensation;
  choose(s, response);
  near(at(s, 'hollow').biomass, before - (response === 'compensate' ? compensation : 0));
  assert.equal(s.governance.agreements.find(row => row.id === agreementId).status, response === 'compensate' ? 'active' : 'terminated');
  s = native(s);
  assert.match(open(s, 'agreement-recovery').body, /keeps its breach history/);
  choose(s, 'remember');
  assert.equal(thread(s, 'agreement-recovery').status, 'complete');
  assert.equal(s.lifeStory.scars.find(row => row.threadId === 'agreement-recovery').evidenceId, agreementId);
  assert.equal(s.lifeStory.records.filter(row => row.threadId === 'agreement-recovery').length, 3);
  native(s);
});

for (const organ of ['collector', 'heart']) test(`public body recovery: ${organ} pays for installed support, waits for real healing and persists the callback`, () => {
  let s = prepared({ damage: 'body' });
  const baseline = at(s, 'hollow').health;
  open(s, 'body-recovery'); choose(s, 'local');
  open(s, 'body-recovery');
  const count = at(s, 'hollow').organs[organ];
  const health = at(s, 'hollow').health;
  choose(s, organ);
  near(at(s, 'hollow').health, health);
  const receipt = structuredClone(thread(s, 'body-recovery').receipt);
  assert.ok(receipt.paid > 0);
  assert.equal(at(s, 'hollow').organs[organ], count);
  s = native(s);
  until(s, () => !s.projects.some(row => row.id === receipt.id), 200, 'body-recovery');
  assert.equal(at(s, 'hollow').organs[organ], count + 1);
  assert.ok(at(s, 'hollow').health > baseline);
  assert.match(open(s, 'body-recovery').body, /actually installed/);
  choose(s, 'remember');
  assert.equal(s.lifeStory.scars.find(row => row.threadId === 'body-recovery').baseline.health, baseline);
  assert.equal(thread(s, 'body-recovery').status, 'complete');
  native(s);
});

test('public cancelled body recovery retains the paid loss and never certifies unbuilt anatomy', () => {
  let s = prepared({ damage: 'body' });
  open(s, 'body-recovery'); choose(s, 'local'); open(s, 'body-recovery');
  const count = at(s, 'hollow').organs.collector;
  choose(s, 'collector');
  const receiptId = thread(s, 'body-recovery').receipt.id;
  pass(s, 5, 'body-recovery');
  const project = s.projects.find(row => row.id === receiptId);
  const refund = project.cost * (1 - project.progress / project.duration);
  const stock = at(s, 'hollow').biomass;
  assert.ok(refund < project.cost, 'actual work must have consumed part of the payment');
  command(s, 'cancel', { id: receiptId });
  near(at(s, 'hollow').biomass, stock + refund);
  s = native(s);
  assert.match(open(s, 'body-recovery').body, /no additional collector survives/);
  choose(s, 'remember');
  assert.equal(at(s, 'hollow').organs.collector, count);
  assert.equal(thread(s, 'body-recovery').status, 'closed');
  assert.equal(s.lifeStory.scars.find(row => row.threadId === 'body-recovery').result, 'interrupted');
  native(s);
});

for (const cancelled of [false, true]) test(`public works recovery ${cancelled ? 'cancellation retains interrupted loss' : 'finishes real jointly paid reconstruction'}`, () => {
  let s = prepared({ sites: ['hollow', 'granary'], damage: 'works' });
  open(s, 'works-recovery'); choose(s, 'local'); open(s, 'works-recovery');
  const stock = at(s, 'granary').biomass, treasury = s.campaign.factions.cities.biomass;
  choose(s, 'reconstruct');
  near(at(s, 'granary').biomass, stock - 180);
  near(s.campaign.factions.cities.biomass, treasury - 80);
  const receipt = structuredClone(thread(s, 'works-recovery').receipt);
  s = native(s);
  if (cancelled) {
    command(s, 'regional-development-cancel', { id: receipt.id });
  } else {
    until(s, () => s.regionalDevelopment.projects.find(row => row.id === receipt.id).status === 'active', 350, 'works-recovery');
  }
  const pending = open(s, 'works-recovery');
  assert.match(pending.body, cancelled ? /cancelled/ : /is active/);
  choose(s, 'remember');
  assert.equal(thread(s, 'works-recovery').status, cancelled ? 'closed' : 'complete');
  assert.equal(s.lifeStory.scars.find(row => row.threadId === 'works-recovery').result, cancelled ? 'interrupted' : 'changed');
  if (cancelled) assert.ok(s.regionalDevelopment.regions.granary.infrastructure <= .5);
  else assert.ok(s.regionalDevelopment.regions.granary.reconstructed >= .35);
  native(s);
});


test('public Partnership signature verifies three paid services and their sustained operation without taking civic titles', () => {
  let s = prepared({ sites: ['hollow', 'granary', 'metropolis', 'meridian'] });
  const civicSites = s.sites.filter(row => row.owner).map(row => row.id);
  const titles = civicSites.map(id => [id, at(s, id).owner]);
  political(s, 'partnership', 'start', { sourceId: 'hollow' });
  assert.equal(act(s, 'life-politics-checkpoint', { path: 'partnership' }).ok, false);
  for (const [id, siteId] of [['granary_canals', 'granary'], ['civic_catchments', 'metropolis'], ['meridian_rail', 'meridian']]) {
    const stock = at(s, siteId).biomass;
    operation(s, 'partnership', 'regional-development-start', { id, siteId });
    const job = s.regionalDevelopment.projects.at(-1);
    near(at(s, siteId).biomass, stock - job.paid.player);
    assert.ok(job.paid.player > 0 && job.paid.institution > 0);
    const jobId = job.id;
    s = native(s);
    until(s, () => s.regionalDevelopment.projects.find(row => row.id === jobId).status === 'active', 500);
    political(s, 'partnership', 'checkpoint');
  }
  until(s, () => s.regionalDevelopment.projects.every(row => row.serviceSeconds >= 120), 300);
  political(s, 'partnership', 'checkpoint');
  assert.equal(s.lifePolitics.projects.partnership.status, 'completed');
  assert.equal(s.lifePolitics.projects.partnership.milestones.length, 4);
  assert.deepEqual(civicSites.map(id => [id, at(s, id).owner]), titles);
  native(s);
});

test('public Dominion signature funds terms, stations paid garrisons and protects a real supplied connection', () => {
  const ids = ['metropolis', 'granary', 'saltfront'];
  let s = prepared({ sites: ['hollow', ...ids], occupied: ids });
  const titles = ids.map(id => at(s, id).owner);
  political(s, 'dominion', 'start', { sourceId: 'metropolis', siteIds: ids });
  for (const siteId of ids) {
    operation(s, 'dominion', 'dominion-terms', { siteId, service: 'steady', extraction: 35, autonomy: 'local' });
    until(s, () => s.dominion.regions[siteId]?.termsAt != null, 120);
  }
  political(s, 'dominion', 'checkpoint');
  political(s, 'dominion', 'checkpoint');
  operation(s, 'dominion', 'strategic-connection', { siteId: 'metropolis', targetId: 'granary' });
  const connection = s.strategicOperations.jobs.find(row => row.kind === 'connection');
  assert.equal(connection.operationIds.length, 2);
  political(s, 'dominion', 'checkpoint');
  assert.equal(act(s, 'life-politics-checkpoint', { path: 'dominion' }).ok, false, 'a declaration cannot substitute for supplied time');
  s = native(s);
  until(s, () => s.lifePolitics.projects.dominion.uptime >= 120, 300);
  political(s, 'dominion', 'checkpoint');
  assert.equal(s.lifePolitics.projects.dominion.status, 'completed');
  assert.deepEqual(ids.map(id => at(s, id).owner), titles);
  assert.ok(ids.every(id => at(s, id).population > 0));
  assert.ok(ids.every(id => s.dominion.regions[id].termsAt !== null));
  native(s);
});

test('public Host signature constructs a mixed fleet, packs actual anatomy and sails a provisioned convoy', () => {
  let s = prepared({ sites: ['hollow', 'quarry', 'ridge'], fleetSource: 'quarry' });
  command(s, 'reserve', { siteId: 'quarry', value: 6000 });
  political(s, 'host', 'start', { sourceId: 'quarry', targetId: 'ridge' });
  const vessels = [];
  for (const role of ['carrier', 'ark']) {
    const stock = at(s, 'quarry').biomass;
    const result = operation(s, 'host', 'fleet-build', { role, siteId: 'quarry' });
    vessels.push(result.vesselId);
    assert.ok(at(s, 'quarry').biomass < stock);
    until(s, () => s.fleet.vessels.find(row => row.id === result.vesselId).body.built, 700);
  }
  political(s, 'host', 'checkpoint');
  const count = at(s, 'quarry').organs.feeder;
  operation(s, 'host', 'mobility-pack', { siteId: 'quarry', organId: 'feeder', vesselId: vessels[0] });
  assert.equal(at(s, 'quarry').organs.feeder, count - 1);
  s = native(s);
  until(s, () => s.mobility.cargo.some(row => row.vesselId === vessels[0] && row.organId === 'feeder'), 200);
  political(s, 'host', 'checkpoint');
  for (const vesselId of vessels) operation(s, 'host', 'fleet-load', { siteId: 'quarry', vesselId, amount: 1500, reserve: 120 });
  operation(s, 'host', 'fleet-convoy');
  political(s, 'host', 'checkpoint');
  operation(s, 'host', 'fleet-voyage', { siteId: 'quarry', vesselId: vessels[0], targetId: 'ridge' });
  assert.equal(act(s, 'life-politics-checkpoint', { path: 'host' }).ok, false);
  s = native(s);
  until(s, () => vessels.every(id => s.fleet.vessels.find(row => row.id === id).body.location === 'ridge'), 200);
  political(s, 'host', 'checkpoint');
  assert.equal(s.lifePolitics.projects.host.status, 'completed');
  assert.ok(vessels.every(id => s.fleet.vessels.find(row => row.id === id).totals.passageSpent > 0));
  assert.equal(at(s, 'quarry').organs.feeder, count - 1);
  assert.ok(s.mobility.cargo.some(row => row.vesselId === vessels[0] && row.capital > 0));
  native(s);
});

for (const [specialization, cost] of [['sun-fan', 18], ['reserve-vault', 40]]) test(`public ${specialization} specialization supplies a paid recovery maneuver without completing the recovery story`, () => {
  let s = prepared({ damage: 'body', armor: specialization === 'reserve-vault' });
  open(s, 'body-recovery'); choose(s, 'local');
  const stock = at(s, 'hollow').biomass;
  command(s, 'life-body-start', { id: specialization, siteId: 'hollow' });
  assert.ok(at(s, 'hollow').biomass < stock);
  until(s, () => s.lifeBody.layouts.some(row => row.specializationId === specialization), 120, 'body-recovery');
  open(s, 'body-recovery');
  const support = view(s).lifeStory.pending.supports.find(row => row.specializationId === specialization);
  assert.ok(support);
  const before = at(s, 'hollow').biomass, supply = view(s).siteRates.hollow.supply, health = at(s, 'hollow').health;
  command(s, 'life-story-support', { id: support.id });
  near(at(s, 'hollow').biomass, before - cost);
  if (specialization === 'sun-fan') near(view(s).siteRates.hollow.supply, supply + 6);
  else {
    assert.ok(health < 1);
    near(at(s, 'hollow').health, Math.min(1, health + .15));
  }
  assert.equal(thread(s, 'body-recovery').stage, 1);
  assert.equal(thread(s, 'body-recovery').receipt, null);
  assert.equal(s.lifeStory.supports[0].paid, cost);
  s = native(s);
  choose(s, 'collector');
  const receipt = thread(s, 'body-recovery').receipt;
  until(s, () => !s.projects.some(row => row.id === receipt.id), 200, 'body-recovery');
  open(s, 'body-recovery'); choose(s, 'remember');
  assert.equal(thread(s, 'body-recovery').status, 'complete');
  assert.equal(s.lifeStory.supports.length, 1);
  native(s);
});


test('public Commonwealth signature negotiates paid exchange, shared defense and an independently owned diaspora', () => {
  let s = prepared({ sites: ['hollow', 'quarry', 'marsh', 'reservoir', 'archipelago', 'caldera', 'desert'], daughter: true });
  const daughterId = 'daughter-1';
  command(s, 'reserve', { siteId: 'quarry', value: 6000 });
  political(s, 'commonwealth', 'start', { sourceId: 'quarry', daughterId });
  for (const kind of ['trade', 'security']) {
    until(s, () => !s.campaign.daughters.find(row => row.id === daughterId).project, 300);
    const proposed = operation(s, 'commonwealth', 'federation-propose', { kind });
    operation(s, 'commonwealth', 'federation-accept', { id: proposed.proposalId });
    until(s, () => ['active', 'completed'].includes(s.federation.records.find(row => row.id === proposed.proposalId).status), 500);
    const record = s.federation.records.find(row => row.id === proposed.proposalId);
    assert.ok(record.contributions.every(row => row.consumed > 0));
    political(s, 'commonwealth', 'checkpoint');
    s = native(s);
  }
  const watch = s.federation.records.find(row => row.kind === 'security' && row.status === 'completed');
  assert.deepEqual(watch.groupIds.map(id => s.forces.groups.find(row => row.id === id).actorId), ['player', daughterId]);
  const built = operation(s, 'commonwealth', 'fleet-build', { role: 'carrier', siteId: 'quarry' });
  until(s, () => s.fleet.vessels.find(row => row.id === built.vesselId).body.built, 700);
  operation(s, 'commonwealth', 'fleet-load', { vesselId: built.vesselId, siteId: 'quarry', amount: 1500, reserve: 120 });
  // The independent daughter must commission and provision her own ark through
  // her ordinary autonomous engine. The player never commands her builder.
  until(s, () => s.fleet.vessels.some(row => row.controllerId === daughterId && row.body.built && row.body.biomass >= 700), 1800);
  const daughterVessel = s.fleet.vessels.find(row => row.controllerId === daughterId && row.body.built);
  const daughterVesselId = daughterVessel.id;
  assert.equal(daughterVessel.ownerId, daughterId);
  assert.ok(daughterVessel.body.capital > 0 && daughterVessel.totals.loaded > 0);
  s = native(s);
  assert.equal(at(s, 'ridge').owned, false);
  const proposed = operation(s, 'commonwealth', 'federation-voyage-propose', { playerVesselId: built.vesselId, daughterVesselId, targetId: 'ridge' });
  operation(s, 'commonwealth', 'federation-voyage-accept', { id: proposed.proposalId });
  political(s, 'commonwealth', 'checkpoint');
  assert.equal(at(s, 'ridge').owned, false);
  s = native(s);
  until(s, () => ['completed', 'cancelled', 'lost'].includes(s.federation.voyages.find(row => row.id === proposed.proposalId).status), 200);
  assert.equal(s.federation.voyages.find(row => row.id === proposed.proposalId).status, 'completed');
  political(s, 'commonwealth', 'checkpoint');
  const voyage = s.federation.voyages.find(row => row.id === proposed.proposalId);
  assert.equal(s.lifePolitics.projects.commonwealth.status, 'completed');
  assert.equal(voyage.paid.foundation, 200);
  assert.equal(voyage.paid.delivered, 80);
  assert.equal(s.campaign.daughters.find(row => row.id === daughterId).status, 'independent');
  assert.ok(s.campaign.daughters.find(row => row.id === daughterId).holdings.includes('ridge'));
  assert.equal(s.fleet.vessels.find(row => row.id === daughterVesselId).controllerId, daughterId);
  assert.equal(s.fleet.vessels.find(row => row.id === built.vesselId).controllerId, 'player');
  assert.equal(view(s).governance.sites.find(row => row.id === 'ridge').controllerId, daughterId);
  native(s);
});


test('public Commonwealth voyage rejects a concurrent paid ground expansion before charging either passage', () => {
  let s = prepared({ sites: ['hollow', 'quarry', 'marsh', 'reservoir'], daughter: true, daughterHoldings: ['reservoir'], hiddenSites: ['ridge'] });
  const daughterId = 'daughter-1';
  command(s, 'reserve', { siteId: 'quarry', value: 6000 });
  political(s, 'commonwealth', 'start', { sourceId: 'quarry', daughterId });
  const built = operation(s, 'commonwealth', 'fleet-build', { role: 'carrier', siteId: 'quarry' });
  until(s, () => s.fleet.vessels.find(row => row.id === built.vesselId).body.built, 700);
  operation(s, 'commonwealth', 'fleet-load', { vesselId: built.vesselId, siteId: 'quarry', amount: 1500, reserve: 120 });
  until(s, () => s.fleet.vessels.some(row => row.controllerId === daughterId && row.body.built && row.body.biomass >= 700), 1800);
  const daughterVesselId = s.fleet.vessels.find(row => row.controllerId === daughterId && row.body.built).id;
  command(s, 'build', { id: 'senses', siteId: 'quarry' });
  until(s, () => at(s, 'quarry').organs.senses > 0, 100);
  command(s, 'creature', { id: 'scout', siteId: 'quarry' });
  until(s, () => s.forces.groups.some(row => row.actorId === 'player' && row.formId === 'scout' && row.location.siteId === 'quarry'), 100);
  command(s, 'explore', { siteId: 'ridge' });
  until(s, () => at(s, 'ridge').discovered, 100);
  const groundProject = s.campaign.daughters.find(row => row.id === daughterId).project;
  assert.equal(groundProject.kind, 'expand');
  assert.equal(groundProject.target, 'ridge');
  assert.ok(groundProject.cost > 0);
  const before = structuredClone(s);
  const result = act(s, 'life-politics-operation', { path: 'commonwealth', operation: 'federation-voyage-propose', playerVesselId: built.vesselId, daughterVesselId, targetId: 'ridge' });
  assert.equal(result.ok, false);
  assert.match(result.message, /already paid local work|paid ground expansion/);
  assert.deepEqual(s, before, 'refusal must preserve both passage reserves and the previously paid ground project');
  assert.equal(s.federation.voyages.length, 0);
  s = native(s);
  until(s, () => s.campaign.daughters.find(row => row.id === daughterId).holdings.includes('ridge'), 150);
  assert.equal(s.lifePolitics.projects.commonwealth.stage, 0);
  assert.equal(s.lifePolitics.projects.commonwealth.status, 'active');
  assert.ok(s.fleet.vessels.filter(row => [built.vesselId, daughterVesselId].includes(row.id)).every(row => row.totals.passageSpent === 0));
  native(s);
});
