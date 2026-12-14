import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, act, step, getView, restoreGame, ORGANS, CREATURES } from '../src/engine.js';
import { SITES as BASIN } from '../src/content.js';
import { groupEffects, addGroup, launchOperation } from '../src/forces.js';
import { paidGroup } from './helpers/force-fixtures.js';
import { createAccessAgreement } from '../src/governance.js';

const site = (s, id = 'hollow') => s.sites.find(x => x.id === id);
const near = (a, b, label = 'value') => assert.ok(Math.abs(a - b) < 1e-6, `${label}: ${a} versus ${b}`);
const run = (s, seconds) => { for (let t = 0; t < seconds; t += .25) step(s, .25); };
function command(s, action, payload = {}) { const result = act(s, action, payload); assert.equal(result.ok, true, `${action}: ${result.message}`); return result; }
function sync(s) {
  s.biomass = s.sites.filter(x => x.owned).reduce((sum, x) => sum + x.biomass, 0);
  for (const organ of ORGANS) s.organs[organ.id] = s.sites.filter(x => x.owned).reduce((sum, x) => sum + x.organs[organ.id], 0);
}
function anatomy(s, siteId, counts) {
  for (const [id, count] of Object.entries(counts)) {
    const definition = ORGANS.find(o => o.id === id);
    site(s, siteId).organs[id] = count;
    site(s, siteId).organCosts[id] = Array.from({ length: count }, (_, i) => Math.ceil(definition.cost * 1.25 ** i));
  }
  sync(s);
}
function ready() {
  const s = createGame();
  s.campaign.act = 2;
  s.campaign.city.status = 'aided';
  s.flags = { encounter: true, echo: true, pactOffered: true };
  s.actors.directorate.defeated = true;
  site(s).biomass = 3000;
  Object.assign(site(s, 'marsh'), { owned: true, discovered: true, biomass: 300 });
  anatomy(s, 'marsh', { heart: 1 });
  anatomy(s, 'hollow', { cortex: 2, collector: 2 });
  return s;
}

test('paid creature growth completes at its local nursery and global counts grant no capability', () => {
  const s = ready();
  s.discoveries.push('defense');
  anatomy(s, 'hollow', { nursery: 1 });
  assert.equal(act(s, 'creature', { id: 'warden', siteId: 'marsh' }).ok, false, 'a remote nursery cannot grow this body');
  anatomy(s, 'marsh', { nursery: 1 });
  const opening = site(s, 'marsh').biomass;
  command(s, 'creature', { id: 'warden', siteId: 'marsh' });
  near(site(s, 'marsh').biomass, opening - CREATURES.find(c => c.id === 'warden').cost);
  run(s, 45);
  const groups = s.forces.groups.filter(g => g.actorId === 'player');
  assert.equal(groups.length, 1);
  assert.equal(groups[0].formId, 'warden');
  assert.deepEqual(groups[0].capital, [70]);
  assert.deepEqual(groups[0].location, { kind: 'site', siteId: 'marsh' });
  assert.equal(s.creatures.warden, 1);
  s.creatures.warden = 12;
  near(groupEffects(s, 'hollow').defense, 0);
  assert.throws(() => restoreGame(structuredClone(s)), 'current saves reject forged derived totals');
});

test('defense is local: distant wardens cannot protect a branch under assault', () => {
  for (const stationedAt of ['hollow', 'marsh']) {
    const s = ready();
    const group = paidGroup(s, 'warden', stationedAt, { count: 4, biomass: 30 });
    s.actors.directorate.defeated = false;
    s.actors.directorate.assault = .25;
    s.actors.directorate.knownSites = ['marsh'];
    step(s, .25);
    assert.equal(s.event.siteId, 'marsh');
    command(s, 'choice', { id: 'stand' });
    assert.equal(site(s, 'marsh').owned, stationedAt === 'marsh');
    assert.ok(s.forces.groups.some(g => g.id === group.id), 'surviving local defense and distant groups both remain embodied');
    assert.deepEqual(restoreGame(structuredClone(s)), s);
  }
});

test('local gatherers and carriers affect their own metabolism and route, then leave during travel', () => {
  const s = ready();
  Object.assign(site(s, 'quarry'), { owned: true, discovered: true, biomass: 300 });
  const opening = getView(s);
  const gatherer = paidGroup(s, 'gatherer', 'marsh', { biomass: 30 });
  paidGroup(s, 'carrier', 'marsh', { biomass: 30 });
  const view = getView(s);
  near(view.siteRates.hollow.maintenance, opening.siteRates.hollow.maintenance, 'distant bodies do not bill the primary heart');
  near(view.siteRates.marsh.maintenance - opening.siteRates.marsh.maintenance, .8 + 1.2);
  near(view.siteRates.marsh.capacity - opening.siteRates.marsh.capacity, .9);
  near(view.transfers.find(t => t.from === 'marsh').rate, 3.8);
  near(view.transfers.find(t => t.from === 'quarry').rate, .8, 'a carrier cannot widen another branch');
  const biomass = s.biomass;
  step(s, .25);
  near(s.biomass - biomass, view.biomassRate * .25);
  command(s, 'group-move', { groupId: gatherer.id, siteId: 'hollow' });
  assert.equal(gatherer.location.kind, 'travel');
  near(groupEffects(s, 'marsh').gather, 0);
  near(groupEffects(s, 'hollow').gather, 0);
  const inFlight = restoreGame(structuredClone(s));
  run(s, 30); run(inFlight, 30);
  assert.deepEqual(inFlight, s, 'physical movement resumes deterministically');
  assert.equal(gatherer.location.kind, 'site');
  assert.equal(gatherer.location.siteId, 'hollow');
  assert.ok(groupEffects(s, 'hollow').gather > 0);
});

test('an exploring scout cannot be moved or reused by a simultaneous exploration', () => {
  const s = ready();
  anatomy(s, 'hollow', { senses: 1 });
  const scout = paidGroup(s, 'scout', 'hollow', { biomass: 30 });
  command(s, 'explore', { siteId: 'quarry' });
  assert.equal(s.projects[0].groupId, scout.id);
  assert.equal(act(s, 'group-move', { groupId: scout.id, siteId: 'marsh' }).ok, false);
  site(s, 'marsh').discovered = false;
  assert.equal(act(s, 'explore', { siteId: 'marsh' }).ok, false);
  site(s, 'marsh').discovered = true;
  assert.deepEqual(restoreGame(structuredClone(s)), s);
  run(s, 25);
  command(s, 'group-move', { groupId: scout.id, siteId: 'quarry' });
  assert.equal(scout.location.kind, 'travel');
});

test('losing a branch destroys only its stationed capital and carried material, exactly once', () => {
  const s = ready();
  const local = paidGroup(s, 'scout', 'marsh', { biomass: 20 });
  const distant = paidGroup(s, 'warden', 'hollow', { biomass: 30 });
  s.actors.directorate.defeated = false;
  s.actors.directorate.assault = .25;
  s.actors.directorate.knownSites = ['marsh'];
  step(s, .25);
  const lost = s.stats.lost;
  const expected = site(s, 'marsh').biomass / 2 + 100 + local.capital.reduce((a, b) => a + b, 0) + local.biomass;
  command(s, 'choice', { id: 'withdraw' });
  near(s.stats.lost - lost, expected);
  assert.equal(s.forces.groups.some(g => g.id === local.id), false);
  assert.equal(s.forces.groups.some(g => g.id === distant.id), true);
  assert.equal(s.creatures.scout, 0);
  assert.equal(s.creatures.warden, 1);
  assert.deepEqual(restoreGame(structuredClone(s)), s);
  step(s, .25);
  near(s.stats.lost - lost, expected);
});

test('legacy creature counts migrate to actual paid groups without creating biomass', () => {
  for (const version of [1, 2, 3]) {
    const legacy = createGame();
    legacy.version = version;
    delete legacy.forces; delete legacy.governance;
    legacy.creatures.scout = 1; legacy.creatures.warden = 2;
    legacy.stats.spent = 180;
    if (version < 3) { delete legacy.sibling; delete legacy.late; }
    if (version === 1) { delete legacy.campaign; legacy.sites = legacy.sites.filter(x => BASIN.some(b => b.id === x.id)); }
    const restored = restoreGame(legacy);
    assert.equal(restored.version, createGame().version);
    assert.equal(restored.creatures.scout, 1);
    assert.equal(restored.creatures.warden, 2);
    const groups = restored.forces.groups.filter(g => g.actorId === 'player');
    near(groups.flatMap(g => g.capital).reduce((a, b) => a + b, 0), 180);
    assert.ok(groups.every(g => g.biomass === 0 && g.readiness === 1 && g.location.kind === 'site' && g.location.siteId === 'hollow'));
    near(restored.biomass, 12);
    near(restored.stats.spent, 180);
    assert.deepEqual(restoreGame(structuredClone(restored)), restored);
  }
});

test('legacy ark-only continuation puts bodies physically aboard the surviving vessel', () => {
  const legacy = createGame(); legacy.version = 3; delete legacy.forces; delete legacy.governance;
  legacy.campaign.act = 5;
  Object.assign(site(legacy), { owned: false, core: false, biomass: 0 });
  legacy.creatures.scout = 1;
  Object.assign(legacy.late.ark, { built: true, capital: 2200, siteId: 'orbital', location: 'cinderbelt', biomass: 1000, launched: true });
  const restored = restoreGame(legacy);
  assert.equal(restored.forces.groups.length, 1);
  assert.deepEqual(restored.forces.groups[0].location, { kind: 'ark', vesselId: 'vessel-1' });
  near(restored.late.ark.biomass, 1000);
  near(restored.biomass, 0);
  assert.deepEqual(restoreGame(structuredClone(restored)), restored);
});

test('current force imports reject invalid capital, locations, identities, and derived totals', () => {
  const s = ready();
  paidGroup(s, 'warden', 'hollow');
  for (const mutate of [
    raw => { delete raw.forces; },
    raw => { raw.creatures.warden += 1; },
    raw => { raw.forces.groups[0].capital[0] = -1; },
    raw => { raw.forces.groups[0].readiness = 1.1; },
    raw => { raw.forces.groups[0].location = { kind: 'site', siteId: 'invented' }; },
    raw => { raw.forces.groups[0].location = { kind: 'ark' }; },
    raw => { raw.forces.groups[0].formId = 'invented'; },
    raw => { raw.forces.groups.push(structuredClone(raw.forces.groups[0])); },
    raw => { raw.forces.groups[0].operationId = 'o999'; },
  ]) {
    const invalid = structuredClone(s); mutate(invalid);
    assert.throws(() => restoreGame(invalid));
  }
});

test('withdrawal carries unused committed supply home with the actual returning bodies', () => {
  const s = ready(), group = paidGroup(s, 'warden', 'hollow', { biomass: 10 });
  const material = () => s.biomass + s.forces.groups.filter(g => g.actorId === 'player').reduce((n, g) => n + g.biomass, 0) + s.forces.operations.filter(o => o.actorId === 'player').reduce((n, o) => n + o.support, 0) + s.stats.spent;
  const opening = material(), spent = s.stats.spent;
  command(s, 'operation', { kind: 'defend', sourceId: 'hollow', siteId: 'marsh', groupIds: [group.id], support: 40 });
  near(material(), opening, 'reserving supplies only moves owned material');
  near(s.stats.spent, spent, 'reservation itself is not consumption');
  run(s, 10);
  const operation = s.forces.operations.at(-1), remaining = operation.support, carried = group.biomass;
  assert.deepEqual(restoreGame(structuredClone(s)), s, 'an active approach preserves its body and supply identities');
  for (const mutate of [
    raw => { raw.forces.groups.find(g => g.id === group.id).operationId = null; },
    raw => { raw.forces.operations[0].groupIds.push(group.id); },
    raw => { raw.forces.operations[0].support = 41; },
    raw => { raw.forces.operations[0].actorId = 'combine'; },
    raw => { raw.forces.operations[0].targetId = 'cradle'; },
  ]) {
    const invalid = structuredClone(s); mutate(invalid);
    assert.throws(() => restoreGame(invalid));
  }
  command(s, 'operation-withdraw', { id: operation.id });
  assert.equal(operation.status, 'withdrawn');
  assert.equal(operation.support, 0);
  near(group.biomass, carried + remaining);
  assert.equal(group.operationId, null);
  assert.deepEqual(group.location, { kind: 'travel', from: 'hollow', to: 'hollow', duration: 10, progress: 0 });
  near(groupEffects(s, 'hollow').defense, 0, 'a returning group has not already reached home');
  near(material(), opening);
  const restored = restoreGame(structuredClone(s));
  run(s, 10); run(restored, 10);
  assert.deepEqual(restored, s);
  assert.deepEqual(group.location, { kind: 'site', siteId: 'hollow' });
  near(material(), opening, 'only consumed field supply enters the spent ledger');
});

test('combat removes actual paid local bodies and carried supplies without deleting distant formations', () => {
  const s = ready(); s.campaign.act = 3;
  const target = site(s, 'plateau');
  Object.assign(target, { owned: true, discovered: true, biomass: 100 });
  const defender = paidGroup(s, 'warden', target.id, { biomass: 10 });
  const distant = paidGroup(s, 'warden', 'hollow', { biomass: 5 });
  defender.readiness = .081;
  const bank = s.campaign.factions.combine;
  bank.biomass = 1000; bank.knownSites.push(target.id);
  bank.biomass -= 900; bank.spent += 900;
  const attacker = addGroup(s, { actorId: 'combine', formId: 'colossus', capital: [450, 450], siteId: 'foundry' });
  const launched = launchOperation(s, { actorId: 'combine', kind: 'secure', sourceId: 'foundry', siteId: target.id, groupIds: [attacker.id], support: 40 });
  assert.equal(launched.ok, true, launched.message);
  const openingLost = s.stats.lost;
  for (let seconds = 0; seconds < 100 && s.forces.groups.some(g => g.id === defender.id); seconds += .25) step(s, .25);
  assert.equal(s.forces.groups.some(g => g.id === defender.id), false);
  assert.equal(s.forces.groups.some(g => g.id === distant.id), true);
  assert.equal(target.owned, true, 'body casualties precede completion of territorial capture');
  near(s.stats.lost - openingLost, 80, 'the casualty is its paid 70 capital and 10 carried reserve');
  assert.equal(s.creatures.warden, 1);
  assert.deepEqual(restoreGame(structuredClone(s)), s);
});

test('legacy Mother commitments become located paid anatomy without another charge', () => {
  const legacy = createGame(); legacy.version = 3; delete legacy.forces; delete legacy.governance;
  legacy.campaign.act = 5; legacy.elapsed = 500;
  Object.assign(legacy.late.mother, { stage: 'intervention', elapsed: 500, biomass: 4400, spent: 600, interventions: 1, project: { siteId: 'pelagos', cost: 600, duration: 180, progress: 90, strength: 45 } });
  const restored = restoreGame(legacy), mother = restored.late.mother;
  assert.equal(mother.project, null);
  near(mother.biomass, 4400); near(mother.spent, 600);
  const group = restored.forces.groups.find(g => g.actorId === 'mother');
  assert.deepEqual(group.capital, [450]);
  assert.deepEqual(group.location, { kind: 'site', siteId: 'rendezvous' });
  near(group.biomass, 75);
  assert.deepEqual(restoreGame(structuredClone(restored)), restored);
});

test('simultaneous friendly secure completions preserve the original institution and subsequent revolt', () => {
  const s = ready(); s.campaign.act = 3;
  s.discoveries.push('sovereignty'); s.campaign.policies.authority = 'rule';
  Object.assign(site(s, 'city'), { owned: true, discovered: true, biomass: 1000 });
  const target = site(s, 'coast'); target.discovered = true;
  const population = target.population, industry = target.industry;
  const groups = [];
  for (let i = 0; i < 2; i++) {
    const group = paidGroup(s, 'colossus', 'city', { biomass: 20 }); groups.push(group);
    command(s, 'operation', { kind: 'secure', sourceId: 'city', siteId: target.id, groupIds: [group.id], support: 200 });
    // Two legitimately funded operations reach the same completion boundary.
    const operation = s.forces.operations.at(-1);
    operation.status = 'fighting'; operation.progress = operation.duration - .1;
    group.location = { kind: 'site', siteId: target.id };
  }
  step(s, .25);
  const occupation = s.forces.occupations.find(o => o.siteId === target.id);
  assert.equal(s.forces.occupations.length, 1);
  assert.equal(occupation.previousOwner, 'cities', 'the second friendly completion cannot erase who originally governed the territory');
  assert.ok(s.forces.operations.every(o => ['won', 'withdrawn'].includes(o.status)));
  assert.equal(target.population, population); assert.equal(target.industry, industry);
  assert.deepEqual(restoreGame(structuredClone(s)), s);
  for (const group of groups) if (group.location.kind === 'site' && group.location.siteId === target.id) command(s, 'group-move', { groupId: group.id, siteId: 'city' });
  occupation.resistance = 99.99;
  step(s, .25);
  assert.equal(target.owned, false);
  assert.equal(target.owner, 'cities', 'revolt restores the actual prior institution');
  assert.equal(target.population, population); assert.equal(target.industry, industry);
  assert.equal(s.forces.occupations.length, 0);
  assert.deepEqual(restoreGame(structuredClone(s)), s);
});

test('near-empty institutional reserves fulfill the displayed treaty allocation before formation upkeep', () => {
  const s = ready(); s.campaign.act = 3;
  for (const location of s.sites) location.industry = 0;
  const coast = site(s, 'coast');
  Object.assign(coast, { owned: true, discovered: true, biomass: 0, industry: 1 });
  const faction = s.campaign.factions.cities;
  createAccessAgreement(s, 'cities'); faction.cooldown = 10000;
  faction.biomass = 450.04;
  faction.biomass -= 450; faction.spent += 450;
  addGroup(s, { actorId: 'cities', formId: 'colossus', capital: [450], siteId: coast.id });
  sync(s);
  const opening = s.biomass, budget = faction.biomass, spent = faction.spent, earned = faction.earned;
  const forecast = getView(s);
  near(forecast.treatyTransfers.reduce((n, transfer) => n + transfer.amount * .25, 0), .0375);
  step(s, .25);
  near(s.biomass - opening, forecast.biomassRate * .25, 'formation upkeep cannot silently reduce the promised payment');
  near(coast.biomass, .0375);
  near(faction.biomass, budget + faction.earned - earned - faction.spent + spent, 'payments and subsequent upkeep share one actual reserve');
  assert.deepEqual(restoreGame(structuredClone(s)), s);
});
