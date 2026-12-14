import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, act, step, getView, restoreGame, ORGANS, DISCOVERIES } from '../src/engine.js';
import {resolveSupplementalStory} from './helpers/story-driver.js';
import { paidGroup } from './helpers/force-fixtures.js';
import { paidHarvestDelivery } from './helpers/configuration-fixture.js';
import { vesselUpkeep } from '../src/fleet-state.js';
import { createAccessAgreement } from '../src/governance.js';

const site = (s, id = 'hollow') => s.sites.find(x => x.id === id);
const near = (actual, expected, label = 'value') => assert.ok(Math.abs(actual - expected) < 1e-6, `${label}: ${actual} versus ${expected}`);
const run = (s, duration) => { for (let t = 0; t < duration; t += .25) step(s, .25); };
function command(s, action, payload = {}) { const result = act(s, action, payload); assert.equal(result.ok, true, `${action}: ${result.message}`); }
function sync(s) {
  s.biomass = s.sites.filter(x => x.owned).reduce((sum, x) => sum + x.biomass, 0);
  for (const organ of ORGANS) s.organs[organ.id] = s.sites.filter(x => x.owned).reduce((sum, x) => sum + x.organs[organ.id], 0);
}
function anatomy(s, id, counts) {
  for (const [key, count] of Object.entries(counts)) {
    const definition = ORGANS.find(o => o.id === key);
    site(s, id).organs[key] = count;
    site(s, id).organCosts[key] = Array.from({ length: count }, (_, i) => Math.ceil(definition.cost * 1.25 ** i));
  }
  sync(s);
}
// Focused accounting fixtures, not a claim that a new campaign can reach this stage.
function mature() {
  const s = createGame();
  s.campaign.act = 5; s.campaign.path = 'partnership'; s.campaign.city.status = 'aided';
  s.actors.directorate.defeated = true;
  s.flags = { encounter: true, echo: true, pactOffered: true };
  s.discoveries = DISCOVERIES.map(x => x.id);
  for (const [id, faction] of Object.entries(s.campaign.factions)) { createAccessAgreement(s, id); faction.relation = 60; faction.cooldown = 10000; }
  site(s).biomass = 50000;
  anatomy(s, 'hollow', { cortex: 6, solar: 2 });
  return s;
}
function runAware(s, duration) {
  for (let t = 0; t < duration; t += .25) {
    if (!resolveSupplementalStory(s) && s.event) command(s, 'choice', { id: s.event.id === 'late_contact' ? 'listen' : s.event.id === 'late_demands' ? 'consider' : s.event.choices[0].id });
    step(s, .25);
  }
  // A moment opened on the last quantum remains a genuine public decision.
  // Defer optional offers before the caller issues its next mechanics command.
  resolveSupplementalStory(s);
}
function vessel() {
  const s = mature(); s.campaign.act = 4;
  const port = site(s, 'orbital');
  Object.assign(port, { owned: true, discovered: true, biomass: 10000, structures: [{ id: 'orbital_nursery', cost: 1400 }], infrastructureCost: 1400 });
  anatomy(s, 'orbital', { heart: 1, cortex: 3, solar: 1 });
  s.selectedSite = port.id;
  command(s, 'land-permission', { siteId: port.id, purpose: 'ark' });
  command(s, 'build', { id: 'ark', siteId: port.id });
  const cost = s.projects.find(p => p.kind === 'build' && p.target === 'ark').cost;
  runAware(s, 420);
  assert.equal(port.organs.ark, 1);
  command(s, 'ark-mobilize', { siteId: port.id });
  assert.equal(s.late.ark.capital, cost);
  return s;
}

test('stellar territory requires a voyage even when ordinary exploration and root prerequisites are met', () => {
  const s = mature();
  Object.assign(site(s, 'orbital'), { owned: true, discovered: true, biomass: 3000 });
  anatomy(s, 'orbital', { heart: 1 });
  anatomy(s, 'hollow', { senses: 1 });
  paidGroup(s, 'scout', 'orbital');
  const before = s.biomass;
  for (const id of ['lunar_refuge', 'cinderbelt']) {
    assert.equal(act(s, 'explore', { siteId: id }).ok, false);
    site(s, id).discovered = true;
    assert.equal(act(s, 'colonize', { siteId: id }).ok, false);
  }
  near(s.biomass, before);
  assert.equal(s.projects.length, 0);
});

test('planetary arteries do not create automatic interstellar material transfers', () => {
  const s = mature();
  for (const id of ['orbital', 'cinderbelt', 'pelagos']) {
    Object.assign(site(s, id), { owned: true, discovered: true, biomass: 1000, reserve: 40 });
    anatomy(s, id, { heart: 1, conduit: 2, carrier_gate: 1 });
  }
  s.selectedSite = 'cinderbelt';
  const forecast = getView(s);
  for (const id of ['cinderbelt', 'pelagos']) {
    assert.equal(forecast.siteRates[id].connected, false);
    assert.equal(forecast.siteRates[id].transfer, 0);
    assert.equal(forecast.siteRates[id].importRate, 0);
  }
  assert.ok(forecast.transfers.every(t => !['cinderbelt', 'pelagos'].includes(t.from) && !['cinderbelt', 'pelagos'].includes(t.to)));
  const cinderStock = site(s, 'cinderbelt').biomass, pelagosStock = site(s, 'pelagos').biomass;
  step(s, .25);
  near(site(s, 'cinderbelt').biomass, cinderStock);
  near(site(s, 'pelagos').biomass, pelagosStock);
});

test('an unready body cannot load an absent ark, begin a voyage, or choose an inheritance ending', () => {
  const s = createGame();
  const before = structuredClone(s);
  for (const [action, payload] of [
    ['ark-load', { id: 'biomass' }],
    ['ark-load', { id: 'people' }],
    ['voyage', { id: 'cinderbelt' }],
    ...['join', 'resist', 'bargain', 'replace', 'separate'].map(id => ['finale', { id }]),
  ]) {
    const result = act(s, action, payload);
    assert.equal(result.ok, false, `${action} must refuse unmet prerequisites`);
    assert.ok(result.message);
    assert.deepEqual(s, before, `${action} cannot consume resources or change the life on refusal`);
  }
});

test('planetary construction reserves material, installs recorded capital, and remains importable', () => {
  const s = mature(); s.campaign.act = 4;
  // Expand the prepared body's capacity through paid construction before reserving the array.
  for(let i=0;i<7;i++){command(s,'build',{id:'conduit',siteId:'hollow'});runAware(s,25);}
  const before = site(s).biomass;
  command(s, 'megaproject', { id: 'crown_array', siteId: 'hollow' });
  near(site(s).biomass, before - 1100);
  runAware(s, 260);
  assert.deepEqual(site(s).structures, [{ id: 'crown_array', cost: 1100 }]);
  near(site(s).infrastructureCost, 1100);
  assert.deepEqual(restoreGame(structuredClone(s)), s);
});

test('withdrawn ark permission can be renewed for the same paid growth, then unused capital cancelled', () => {
  const s = mature(); s.campaign.act = 4;
  const port = site(s, 'orbital');
  Object.assign(port, { owned: true, discovered: true, biomass: 10000 });
  anatomy(s, port.id, { heart: 1, cortex: 3, solar: 1 });
  command(s, 'land-permission', { siteId: port.id, purpose: 'ark' });
  command(s, 'build', { id: 'ark', siteId: port.id });
  const project = s.projects.find(p => p.kind === 'build' && p.target === 'ark');
  runAware(s, 20); assert.ok(project.progress > 0);
  const permit = s.governance.agreements.find(a => a.kind === 'land-permission' && a.rights.purpose === 'ark');
  command(s, 'agreement-terminate', { id: permit.id });
  const progress = project.progress; runAware(s, 430);
  near(project.progress, progress); assert.equal(port.organs.ark, 0);
  assert.match(project.blockedReason, /permission.*withdrawn|breached/);
  assert.deepEqual(restoreGame(structuredClone(s)), s);
  const projectId = project.id, originalCost = project.cost, funding = site(s).biomass, spent = s.stats.spent;
  command(s, 'land-permission', { siteId: port.id, purpose: 'ark' });
  assert.notEqual(project.landConsent.agreementId, permit.id, 'renewal binds the replacement civic approval');
  assert.equal(s.projects.find(p => p.id === projectId), project, 'renewal preserves the original paid job');
  near(project.progress, progress); near(project.cost, originalCost);
  near(site(s).biomass, funding - 100); near(s.stats.spent, spent + 100, 'only fresh consent compensation is paid');
  runAware(s, 5);
  assert.ok(project.progress > progress, 'the same funded job resumes after explicit approval');
  assert.equal(project.id, projectId); assert.equal(project.cost, originalCost);
  assert.deepEqual(restoreGame(structuredClone(s)), s);
  const before = port.biomass, renewedProgress = project.progress;
  command(s, 'cancel', { id: project.id });
  near(port.biomass - before, project.cost * (1 - renewedProgress / project.duration));
  assert.deepEqual(restoreGame(structuredClone(s)), s);
});

test('mobilization and voyage move actual embodied capital, cargo, and people without duplicating them', () => {
  const s = vessel(), ark = s.late.ark, origin = site(s, 'orbital');
  assert.equal(origin.organs.ark, 0);
  assert.deepEqual(origin.organCosts.ark, []);
  const stock = origin.biomass, playerStock = s.biomass, population = origin.population;
  for (let i = 0; i < 5; i++) command(s, 'ark-load', { id: 'biomass' });
  command(s, 'ark-load', { id: 'people' });
  near(origin.biomass, stock - 1000);
  near(s.biomass, playerStock - 1000);
  assert.equal(origin.population + ark.passengers, population);
  assert.equal(ark.passengers, 100000);
  const spent = s.stats.spent, passageUpkeep = vesselUpkeep(s);
  command(s, 'voyage', { id: 'cinderbelt' });
  near(ark.biomass, 820);
  runAware(s, 90);
  assert.deepEqual(restoreGame(structuredClone(s)), s, 'a partial voyage roundtrips exactly');
  const resumed = restoreGame(structuredClone(s));
  runAware(s, 150); runAware(resumed, 150);
  assert.deepEqual(resumed, s, 'saved travel resumes the same subsequent simulation');
  assert.equal(ark.voyage, null);
  assert.equal(ark.location, 'cinderbelt');
  near(ark.biomass, 1000 - 180 - 240 * passageUpkeep - 200);
  const landing = site(s, 'cinderbelt');
  assert.equal(landing.owned, true);
  near(landing.biomass, 54);
  near(landing.organCosts.heart[0] + landing.organCosts.feeder[0] + landing.organCosts.collector[0], 146);
  near(s.stats.spent - spent, 180 + 240 * passageUpkeep + 146, 'passage, upkeep, and converted landing tissue');
  if (s.event) command(s, 'choice', { id: 'consider' });
  const residents = landing.population;
  command(s, 'settle-passengers');
  assert.equal(landing.population, residents + 100000);
  assert.equal(ark.passengers, 0);
  near(ark.biomass, 1000 - 180 - 240 * passageUpkeep - 200 - 150);
  assert.deepEqual(restoreGame(structuredClone(s)), s);
});

test('strict voyage imports reject invented routes, progress, capacity, and Mother money', () => {
  const s = vessel();
  for (let i = 0; i < 3; i++) command(s, 'ark-load', { id: 'biomass' });
  command(s, 'voyage', { id: 'cinderbelt' });
  runAware(s, 15);
  for (const mutate of [
    raw => { raw.late.ark.voyage.to = 'cradle'; },
    raw => { raw.late.ark.voyage.progress = 241; },
    raw => { raw.late.ark.voyage.duration = 120; },
    raw => { raw.late.ark.voyage.cost = 0; },
    raw => { raw.late.ark.location = 'hollow'; },
    raw => { raw.late.ark.capacity = 6001; },
    raw => { raw.late.ark.biomass = 6001; },
    raw => { raw.late.ark.passengers = .5; },
    raw => { raw.late.ark.capital = 0; },
    raw => { raw.late.mother.biomass += 1; },
    raw => { raw.late.mother.project = { siteId: 'orbital', cost: 600, duration: 180, progress: 1, strength: 45 }; },
  ]) {
    const invalid = structuredClone(s); mutate(invalid);
    assert.throws(() => restoreGame(invalid));
  }
});

test('launch requires actual orbital infrastructure and navigation, and arrival still requires access', () => {
  const s = vessel(), origin = site(s, 'orbital'), ark = s.late.ark;
  for (let i = 0; i < 3; i++) command(s, 'ark-load', { id: 'biomass' });
  const structure = origin.structures[0], cargo = ark.biomass;
  origin.structures = []; origin.infrastructureCost = 0;
  assert.equal(act(s, 'voyage', { id: 'lunar_refuge' }).ok, false);
  origin.structures = [structure]; origin.infrastructureCost = structure.cost;
  s.discoveries = s.discoveries.filter(id => id !== 'stellar_navigation');
  assert.equal(act(s, 'voyage', { id: 'lunar_refuge' }).ok, false);
  near(ark.biomass, cargo, 'failed readiness checks do not reserve passage fuel');
  s.discoveries.push('stellar_navigation');
  command(s, 'voyage', { id: 'lunar_refuge' });
  command(s, 'agreement-terminate', { id: s.governance.agreements.find(a => a.kind === 'access' && a.status === 'active' && a.participants.includes('directorate')).id });
  runAware(s, 240);
  assert.equal(ark.voyage.progress, ark.voyage.duration);
  assert.equal(site(s, 'lunar_refuge').owned, false);
  assert.ok(getView(s).late.ark.arrivalReason);
  assert.deepEqual(restoreGame(structuredClone(s)), s);
  if (s.event) command(s, 'choice', { id: 'consider' });
  createAccessAgreement(s, 'directorate');
  step(s, .25);
  assert.equal(ark.voyage, null);
  assert.equal(ark.location, 'lunar_refuge');
  assert.equal(site(s, 'lunar_refuge').owner, 'directorate', 'landing preserves the existing institution');
  assert.deepEqual(restoreGame(structuredClone(s)), s);
});

test('a provisioned ark survives loss of its last rooted heart and completes the existing voyage', () => {
  const s = vessel();
  const passenger = paidGroup(s, 'warden', 'orbital', { biomass: 20 });
  command(s, 'group-embark', { groupId: passenger.id });
  for (let i = 0; i < 4; i++) command(s, 'ark-load', { id: 'biomass' });
  command(s, 'voyage', { id: 'cinderbelt' });
  for (const location of s.sites.filter(x => x.owned && x.id !== 'orbital')) {
    location.owned = false; location.core = false; location.biomass = 0;
    anatomy(s, location.id, Object.fromEntries(ORGANS.map(o => [o.id, 0])));
  }
  // An exhausted port fails through its actual maintenance calculation while
  // the provisioned vessel is already in flight.
  anatomy(s, 'orbital', { solar: 0, deepcortex: 12 });
  Object.assign(site(s, 'orbital'), { health: .000001, brownout: 60 });
  step(s, .25);
  assert.equal(s.sites.some(x => x.owned), false);
  assert.equal(s.ending, null);
  assert.equal(s.late.ark.built, true);
  assert.deepEqual(passenger.location, { kind: 'ark', vesselId: s.fleet.selectedVesselId });
  assert.ok(s.late.ark.voyage);
  assert.deepEqual(restoreGame(structuredClone(s)), s);
  assert.equal(act(s, 'cancel-voyage').ok, false, 'a destroyed port cannot receive a returning ark');
  runAware(s, 239.75);
  assert.equal(site(s, 'cinderbelt').owned, true);
  assert.equal(site(s, 'cinderbelt').organs.heart, 1);
  assert.deepEqual(passenger.location, { kind: 'ark', vesselId: s.fleet.selectedVesselId }, 'surviving bodies remain aboard until deliberately disembarked');
  if (s.event) command(s, 'choice', { id: 'consider' });
  command(s, 'group-disembark', { groupId: passenger.id });
  assert.deepEqual(passenger.location, { kind: 'site', siteId: 'cinderbelt' });
  assert.equal(s.ending, null);
  assert.deepEqual(restoreGame(structuredClone(s)), s);
});

test('creatures embark only at the actual port and share finite capacity with cargo', () => {
  const s = vessel();
  const local = paidGroup(s, 'scout', 'orbital', { biomass: 20 });
  const remote = paidGroup(s, 'warden', 'hollow', { biomass: 20 });
  assert.equal(act(s, 'group-embark', { groupId: remote.id }).ok, false);
  assert.equal(act(s, 'group-move', { groupId: local.id, siteId: 'cinderbelt' }).ok, false);
  command(s, 'group-embark', { groupId: local.id });
  for (let i = 0; i < 3; i++) command(s, 'ark-load', { id: 'biomass' });
  const overCapacity = structuredClone(s); overCapacity.late.ark.biomass = 5990;
  assert.throws(() => restoreGame(overCapacity), 'a current save cannot hide embarked anatomy outside cargo capacity');
  command(s, 'voyage', { id: 'cinderbelt' });
  assert.equal(act(s, 'group-disembark', { groupId: local.id }).ok, false);
  runAware(s, 60);
  assert.deepEqual(restoreGame(structuredClone(s)), s);
  assert.deepEqual(remote.location, { kind: 'site', siteId: 'hollow' });
  assert.deepEqual(local.location, { kind: 'ark', vesselId: s.fleet.selectedVesselId });
  assert.ok(local.biomass < 20, 'embarked bodies consume their own field supply');
});

test('Mother receives actual routed payments and builds paid local support before intervening', () => {
  const s = mature();
  s.late.mother.stage = 'demands';
  Object.assign(site(s, 'pelagos'), { owned: true, discovered: true, biomass: 3000 });
  anatomy(s, 'pelagos', { heart: 1, bulwark: 3, solar: 2 });
  s.selectedSite = 'pelagos';
  const m = s.late.mother, player = site(s, 'pelagos').biomass, reserve = m.biomass;
  command(s, 'mother-pay');
  near(site(s, 'pelagos').biomass, player - 500); near(m.biomass, reserve + 500); near(m.paid, 500);
  paidGroup(s, 'scout', 'pelagos'); // An actual witnessed body, not another faction's global knowledge.
  command(s, 'mother-oppose');
  s.elapsed = 420; m.elapsed = 420;
  runAware(s, 30);
  assert.equal(s.forces.groups.filter(group => group.actorId === 'mother').length, 0, 'there is no nursery to recruit from yet');
  assert.equal(s.lineage.jobs.length, 2);
  near(m.biomass, reserve + 500 - 360); near(m.spent, 360);
  runAware(s, 480);
  const groups = s.forces.groups.filter(group => group.actorId === 'mother');
  assert.equal(groups.length, 2);
  assert.ok(groups.every(group => group.capital[0] === 450));
  const operation = s.forces.operations.find(operation => operation.actorId === 'mother');
  assert.ok(operation);
  assert.equal(operation.sourceId, 'rendezvous');
  assert.equal(operation.targetId, 'pelagos');
  assert.equal(operation.initialSupport, 60);
  assert.ok(groups.every(group => group.location.kind === 'travel' && group.operationId === operation.id));
  assert.ok(s.lineage.sites.find(x => x.siteId === 'rendezvous').assets.some(a => a.kind === 'relay' && a.status === 'held'));
  near(m.biomass, reserve + 500 + m.earned - m.spent);
  assert.equal(m.project, null, 'the former remote intervention is not used');
  assert.deepEqual(restoreGame(structuredClone(s)), s);
  runAware(s, 600);
  assert.ok(m.repelled >= 1);
  assert.equal(site(s, 'pelagos').owned, true);
  assert.ok(site(s, 'pelagos').health < 1);
  near(m.biomass, reserve + 500 + m.earned - m.spent);
  assert.deepEqual(restoreGame(structuredClone(s)), s);
});

test('committed inheritance pauses when a live requirement fails and resumes without charging again', () => {
  const s = mature();
  const target = site(s, 'pelagos');
  Object.assign(target, { owned: true, discovered: true, biomass: 4000 });
  anatomy(s, target.id, { heart: 1, cortex:1, void_nursery: 1, solar: 2, reef:1 });
  Object.assign(s.late.ark,{built:true,capital:2200,siteId:'orbital',location:target.id,biomass:1000,launched:true});
  paidHarvestDelivery(s,target.id);
  runAware(s,240);
  if(s.event)command(s,'choice',{id:s.event.choices.find(c=>['listen','consider'].includes(c.id))?.id||s.event.choices[0].id});
  assert.ok(getView(s).configurations.qualified.includes('host'),'the finale fixture first proves its independent configuration');
  s.selectedSite = target.id;
  s.late.mother.stage = 'demands';
  command(s, 'mother-pay'); command(s, 'mother-pay');
  command(s, 'mother-compact', { id: 'join', kind: 'provision' }); runAware(s, 120);
  const spentBeforeFinale = s.stats.spent, targetBeforeFinale=target.biomass;
  command(s, 'finale', { id: 'join' });
  const project = s.projects.find(p => p.kind === 'finale');
  near(target.biomass, targetBeforeFinale-900);
  step(s, .25);
  const progress = project.progress;
  command(s, 'mother-oppose');
  step(s, .25);
  near(project.progress, progress);
  assert.ok(project.blockedReason);
  assert.equal(s.ending, null);
  resolveSupplementalStory(s);
  const changedInstructions = act(s, 'inheritance-priority', { id: 'consume' });
  assert.equal(changedInstructions.ok, false);assert.match(changedInstructions.message, /committed inheritance/);
  command(s, 'mother-compact', { id: 'join', kind: 'provision' });
  assert.equal(s.late.mother.opposed, true, 'funding new talks does not immediately erase opposition');
  assert.deepEqual(restoreGame(structuredClone(s)), s);
  runAware(s, 120);
  assert.equal(s.late.mother.opposed, false);
  runAware(s, 180);
  assert.equal(s.ending.kind, 'inheritance');
  assert.equal(s.late.outcome.resolution, 'join');
  assert.ok(s.stats.spent-spentBeforeFinale>=1050&&s.stats.spent-spentBeforeFinale<1070,'only one 900 reservation, 150 renewed negotiations and actual ark upkeep are spent');
  assert.deepEqual(restoreGame(structuredClone(s)), s);
});
