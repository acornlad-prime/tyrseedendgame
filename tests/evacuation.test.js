import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createGame, act, restoreGame, getView } from '../src/engine.js';
import { advanceCampaign } from '../src/campaign.js';
import { institutionsTick, institutionsEffects, institutionsView, restoreInstitutions, transferCivicPopulation } from '../src/institutions.js';
import { institutionsPanel } from '../src/institutions-ui.js';
import { step } from './helpers/story-driver.js';

const at = (s, id) => s.sites.find(x => x.id === id);
const population = s => s.sites.reduce((n, x) => n + x.population, 0) + s.late.ark.passengers;
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} != ${b}`);
const api = { note() {}, institutionsEffects, transferPopulation: transferCivicPopulation };
const forecast = service => ({ siteRates: { metropolis: { service, maintenanceFactor: 1 } } });
function ready() {
  const s = createGame();
  s.campaign.act = 3; s.campaign.path = 'partnership'; s.campaign.publicCause = 'A living public utility';
  s.campaign.city.status = 'sheltered';
  s.flags = { encounter: true, echo: true, pactOffered: true };
  s.actors.directorate.defeated = true;
  for (const x of s.sites) if ((x.act || 1) <= 3) x.discovered = true;
  return s;
}
function tick(s, dt, service = 0) {
  s.elapsed += dt;
  advanceCampaign(s, forecast(service), dt, api);
  institutionsTick(s, forecast(service), dt, api);
}
function institutionTick(s, dt) { s.elapsed += dt; institutionsTick(s, {}, dt, api); }
function convoy(s) { return s.institutions.projects.find(p => p.kind === 'shelter_evacuation' && p.status === 'building'); }
function start(s = ready()) { tick(s, 120); assert.ok(convoy(s)); return s; }
function native(s) { return restoreGame(JSON.parse(JSON.stringify(s))); }
function command(s, action, payload = {}) { const r = act(s, action, payload); assert.equal(r.ok, true, r.message); return r; }
function cohort(s, count, civicId = 'cities') {
  const c = { id: `passenger-${++s.settlements.serial}`, count, originId: 'coast', civicId, consent: 'voluntary', location: 'site', siteId: 'metropolis', embarkedAt: 0, settledAt: 0 };
  s.settlements.cohorts.push(c); return c;
}
function cityDecision() {
  const s = ready(); s.campaign.city.status = 'aided';
  for (let n = 0; n < 130; n++) command(s, 'feed');
  for (const [id, duration] of [['senses', 24], ['cortex', 30], ['collector', 18]]) { command(s, 'build', { id, siteId: 'hollow' }); step(s, duration); }
  s.campaign.city.status = 'unresolved'; step(s, .25); assert.equal(s.event.id, 'city_crisis');
  return s;
}

test('shelter failure funds a real adjacent convoy without a nonadjacent mass transfer', () => {
  const s = ready(), city = at(s, 'metropolis'), coast = at(s, 'coast');
  const opening = population(s), coastPopulation = coast.population, cityPopulation = city.population, industry = city.industry;
  s.elapsed = 120; advanceCampaign(s, forecast(0), 120, api);
  assert.equal(city.population, cityPopulation); assert.equal(coast.population, coastPopulation);
  assert.equal(s.campaign.city.status, 'sheltered');
  const treasury = s.campaign.factions.cities.biomass;
  institutionsTick(s, forecast(0), 120, api);
  const p = convoy(s), target = at(s, p.targetId);
  assert.equal(p.paid.institution, 90); assert.equal(p.paid.player, 0);
  near(s.campaign.factions.cities.biomass, treasury - 90);
  assert.ok(city.neighbors.includes(target.id) && target.neighbors.includes(city.id));
  assert.equal(target.owner, 'cities'); assert.notEqual(target.id, 'coast');
  assert.equal(p.movedPopulation, 0);
  tick(s, 30); assert.equal(p.movedPopulation, 25000);
  assert.equal(city.population, cityPopulation - 25000); assert.equal(city.industry, industry);
  assert.equal(population(s), opening); assert.equal(coast.population, coastPopulation);
  tick(s, 90); assert.equal(p.status, 'completed'); assert.equal(p.movedPopulation, 100000);
  assert.equal(s.campaign.city.status, 'sheltered'); assert.equal(city.population, cityPopulation - 100000);
  assert.deepEqual(native(s).institutions, s.institutions);
});

test('restored actual shelter service stops departures and refunds only unworked convoy capital once', () => {
  const s = start(); tick(s, 30); const p = convoy(s), moved = p.movedPopulation;
  const destination = at(s, p.targetId), arrived = destination.population, remaining = at(s, 'metropolis').population;
  tick(s, .25, 1);
  assert.equal(s.campaign.city.arrears, 0); assert.equal(p.status, 'abandoned');
  assert.equal(p.progress, 30); assert.equal(p.movedPopulation, moved);
  near(p.paid.institutionRefund, 67.5); near(p.paid.institutionLost, 22.5);
  assert.equal(destination.population, arrived); assert.equal(at(s, 'metropolis').population, remaining);
  assert.match(p.reason, /Shelter service is restored/);
  const refunded = p.paid.institutionRefund; tick(s, 120, 1);
  assert.equal(p.paid.institutionRefund, refunded); assert.equal(convoy(s), undefined);
  assert.equal(destination.population, arrived); assert.equal(at(s, 'metropolis').population, remaining);
  assert.deepEqual(native(s).institutions, s.institutions);
});

test('loss of a destination refunds unfinished route work; loss of source support destroys the commitment', () => {
  for (const sourceLost of [false, true]) {
    const s = start(); tick(s, 30); const p = convoy(s), before = population(s), moved = p.movedPopulation;
    at(s, sourceLost ? p.siteId : p.targetId).owner = 'combine';
    tick(s, .25);
    assert.equal(p.status, 'abandoned'); assert.equal(p.movedPopulation, moved); assert.equal(population(s), before);
    near(p.paid.institutionRefund, sourceLost ? 0 : 67.5);
    near(p.paid.institutionLost, sourceLost ? 90 : 22.5);
    const refund = p.paid.institutionRefund; tick(s, 1); near(p.paid.institutionRefund, refund);
    assert.deepEqual(native(s).institutions, s.institutions);
  }
});

test('convoys preserve cohort provenance, exclude other civic communities, and resume exactly from native saves', () => {
  const s = ready(), city = at(s, 'metropolis'), original = population(s);
  const eligible = cohort(s, city.population - 10000), other = cohort(s, 5000, 'renewal');
  start(s); tick(s, 30);
  const p = convoy(s), target = p.targetId;
  assert.equal(p.movedPopulation, 25000);
  assert.equal(other.siteId, 'metropolis'); assert.equal(other.count, 5000);
  const arrived = s.settlements.cohorts.find(c => c.siteId === target);
  assert.equal(arrived.count, 20000); assert.equal(arrived.originId, eligible.originId);
  assert.equal(arrived.civicId, 'cities'); assert.equal(arrived.consent, 'voluntary');
  assert.equal(arrived.embarkedAt, eligible.embarkedAt); assert.equal(arrived.settledAt, eligible.settledAt);
  const resumed = native(s);
  for (let i = 0; i < 360; i++) { tick(s, .25); tick(resumed, .25); }
  assert.equal(population(s), original); assert.equal(s.settlements.cohorts.length, 3, 'installments reuse equal-provenance destination records');
  assert.equal(p.status, 'completed'); assert.equal(p.movedPopulation, 100000);
  assert.deepEqual(resumed.institutions, s.institutions);
  assert.deepEqual(resumed.settlements, s.settlements);
  assert.deepEqual(resumed.campaign, s.campaign);
  assert.deepEqual(native(s).settlements, s.settlements);
});

test('shared transfer helper protects commitments, native-only callers, consent, route rights, and destination capacity', () => {
  const s = ready(), city = at(s, 'metropolis'), target = at(s, 'granary');
  const c = cohort(s, city.population - 10);
  assert.equal(transferCivicPopulation(s, city.id, target.id, 100), 10, 'default cannot move recorded cohorts');
  assert.equal(transferCivicPopulation(s, city.id, 'coast', 100, { includeCohorts: true }), 0);
  target.administration = 'rule'; assert.equal(transferCivicPopulation(s, city.id, target.id, 100, { includeCohorts: true }), 0); delete target.administration;
  // Isolated guard check: even a breached protected commitment cannot be silently consumed.
  s.settlements.programs.push({ siteId: city.id, status: 'breached', cohortIds: [c.id] });
  assert.equal(transferCivicPopulation(s, city.id, target.id, 100, { includeCohorts: true }), 0);
  s.settlements.programs.pop();
  target.population = 1e10 - 5;
  assert.equal(transferCivicPopulation(s, city.id, target.id, 100, { includeCohorts: true }), 5);
  assert.equal(target.population, 1e10);
  assert.equal(transferCivicPopulation(s, city.id, target.id, 100, { includeCohorts: true }), 0);
  assert.deepEqual(native(s).settlements, s.settlements);
});

test('an exhausted Cities bank cannot evacuate for free and a real diplomatic transfer can fund the next convoy', () => {
  const s = ready(); s.campaign.city.status = 'aided';
  // Buy three real utility grids from the authored treasury, without inventing a debit.
  institutionTick(s, 30);
  for (let n = 0; n < 3; n++) { institutionTick(s, 120); if (n < 2) institutionTick(s, 60); }
  assert.equal(s.institutions.projects.filter(p => p.actorId === 'cities' && p.kind === 'civic_utilities').length, 3);
  assert.ok(s.campaign.factions.cities.biomass < 90);
  s.campaign.city.status = 'sheltered'; s.campaign.city.arrears = 120;
  const people = at(s, 'metropolis').population;
  tick(s, 60); assert.equal(convoy(s), undefined); assert.equal(at(s, 'metropolis').population, people);
  assert.match(institutionsView(s, api).cityEvacuation.reason, /90 biomass/);
  for (let n = 0; n < 20; n++) command(s, 'feed');
  const before = at(s, 'hollow').biomass, bank = s.campaign.factions.cities.biomass;
  command(s, 'diplomatic-gift', { id: 'cities' });
  near(at(s, 'hollow').biomass, before - 60); near(s.campaign.factions.cities.biomass, bank + 60);
  tick(s, 30); assert.ok(convoy(s)); assert.equal(convoy(s).paid.institution, 90);
  assert.deepEqual(native(s).institutions, s.institutions);
});

test('the final actual departures close Leth rather than marking a partly evacuated city empty', () => {
  const s = ready(), city = at(s, 'metropolis'), granary = at(s, 'granary');
  // Preserve the total population while setting up the last convoy of a prior retreat.
  granary.population += city.population - 20000; city.population = 20000; s.campaign.city.population = 20000;
  start(s); const p = convoy(s); assert.equal(p.plannedPopulation, 20000);
  tick(s, 60); assert.equal(city.population, 10000); assert.equal(s.campaign.city.status, 'sheltered'); assert.ok(city.industry > 0);
  tick(s, 60); assert.equal(city.population, 0); assert.equal(p.movedPopulation, 20000);
  tick(s, .25); assert.equal(s.campaign.city.status, 'evacuated'); assert.equal(s.campaign.city.population, 0); assert.equal(city.industry, 0);
  assert.deepEqual(native(s).campaign.city, s.campaign.city);
});

test('ordinary engine service failure uses the shared cohort-aware callback and preserves every location on reload', () => {
  const s = ready(), city = at(s, 'metropolis'), original = population(s), coast = at(s, 'coast').population;
  cohort(s, city.population);
  step(s, 240);
  const p = convoy(s); assert.ok(p && p.movedPopulation > 0 && p.movedPopulation < p.plannedPopulation);
  assert.equal(at(s, 'coast').population, coast);
  assert.equal(population(s), original);
  assert.ok(s.settlements.cohorts.some(c => c.siteId === p.targetId));
  assert.deepEqual(native(s), s);
});

test('the deliberate city choice preserves its paid coordination and cancellation, then requests funded neighboring departures', () => {
  const s = cityDecision();
  const residents = at(s, 'metropolis').population, coast = at(s, 'coast').population;
  const reserve = at(s, 'hollow').biomass;
  command(s, 'choice', { id: 'evacuate' });
  const work = s.projects.find(p => p.kind === 'city'); assert.equal(work.cost, 180); assert.equal(work.duration, 90);
  near(at(s, 'hollow').biomass, reserve - 180);
  step(s, 45); const cancelled = native(s), cancelledWork = cancelled.projects.find(p => p.kind === 'city'), oldReserve = at(cancelled, 'hollow').biomass;
  command(cancelled, 'cancel', { id: cancelledWork.id }); near(at(cancelled, 'hollow').biomass, oldReserve + 90);
  assert.equal(at(cancelled, 'metropolis').population, residents); assert.equal(at(cancelled, 'coast').population, coast);
  assert.equal(convoy(cancelled), undefined);
  step(s, 45); assert.equal(s.campaign.city.status, 'evacuating');
  assert.equal(at(s, 'metropolis').population, residents); assert.equal(at(s, 'coast').population, coast);
  assert.deepEqual(native(s).campaign.city, s.campaign.city);
  for (let n = 0; n < 120 && !convoy(s)?.movedPopulation; n++) step(s, 1);
  assert.ok(convoy(s)?.movedPopulation > 0); assert.ok(at(s, 'metropolis').population > 0);
  assert.equal(at(s, 'coast').population, coast);
  assert.deepEqual(native(s), s);
});

test('an empty-ground claim keeps its paid coordination and cancellation without prematurely acquiring the inhabited city', () => {
  const s = cityDecision(), city = at(s, 'metropolis'), coast = at(s, 'coast').population;
  const residents = city.population, industry = city.industry, reserve = city.biomass, treasury = at(s, 'hollow').biomass;
  command(s, 'choice', { id: 'claim' });
  const work = s.projects.find(p => p.kind === 'city');
  assert.equal(work.target, 'claimed'); assert.equal(work.cost, 150); assert.equal(work.duration, 90);
  near(at(s, 'hollow').biomass, treasury - 150);
  step(s, 45); const cancelled = native(s), cancelledWork = cancelled.projects.find(p => p.kind === 'city'), oldReserve = at(cancelled, 'hollow').biomass;
  command(cancelled, 'cancel', { id: cancelledWork.id }); near(at(cancelled, 'hollow').biomass, oldReserve + 75);
  assert.equal(at(cancelled, 'metropolis').owned, false); assert.equal(at(cancelled, 'metropolis').population, residents);
  assert.equal(convoy(cancelled), undefined);
  step(s, 45);
  assert.equal(s.campaign.city.status, 'claiming'); assert.equal(city.owned, false); assert.equal(city.owner, 'cities');
  assert.equal(city.population, residents); assert.equal(city.industry, industry); near(city.biomass, reserve);
  assert.equal(at(s, 'coast').population, coast); assert.deepEqual(native(s), s);
  for (let n = 0; n < 120 && !convoy(s)?.movedPopulation; n++) step(s, 1);
  const p = convoy(s); assert.ok(p?.movedPopulation > 0); assert.equal(p.paid.institution, 90);
  assert.ok(city.neighbors.includes(p.targetId)); assert.equal(city.owner, 'cities'); assert.equal(city.owned, false);
  assert.equal(city.industry, industry); assert.equal(at(s, 'coast').population, coast); assert.deepEqual(native(s), s);
});

test('all paid claim convoys preserve real cohorts and grant empty-ground title exactly once after the last departure', () => {
  const s = cityDecision(), city = at(s, 'metropolis'), residents = city.population, original = population(s);
  const cohortRecord = cohort(s, residents), provenance = { ...cohortRecord }, reserve = city.biomass, industry = city.industry;
  command(s, 'choice', { id: 'claim' }); step(s, 90);
  const resumed = native(s);
  for (let n = 0; n < 600 && s.campaign.city.status === 'claiming'; n++) {
    if (city.population > 0) { assert.equal(city.owned, false); assert.equal(city.owner, 'cities'); assert.equal(city.industry, industry); near(city.biomass, reserve); }
    tick(s, 30, 1); tick(resumed, 30, 1);
  }
  assert.equal(s.campaign.city.status, 'claimed'); assert.equal(city.population, 0); assert.equal(city.industry, 0);
  assert.equal(city.owned, true); assert.equal(city.owner, null); near(city.biomass, reserve + 30);
  assert.equal(population(s), original);
  const paid = s.institutions.projects.filter(p => p.kind === 'shelter_evacuation');
  assert.equal(paid.length, 24); assert.equal(paid.reduce((n, p) => n + p.movedPopulation, 0), residents);
  assert.ok(paid.every(p => p.status === 'completed' && p.paid.institution === 90 && p.paid.institutionRefund === 0));
  assert.equal(s.settlements.cohorts.reduce((n, c) => n + c.count, 0), residents);
  for (const c of s.settlements.cohorts) {
    assert.ok(city.neighbors.includes(c.siteId));
    for (const key of ['originId', 'civicId', 'consent', 'embarkedAt', 'settledAt']) assert.equal(c[key], provenance[key]);
  }
  // The paired module ticks above use actual banks, production and passengers;
  // let the engine refresh its derived controlled-reserve total after the title.
  step(s, .25); step(resumed, .25);
  assert.deepEqual(resumed, s); assert.deepEqual(native(s), s);
  tick(s, 120); near(city.biomass, reserve + 30); assert.equal(population(s), original);
});

test('claiming cannot erase nonconsenting cohorts, bypass an interrupted route, or seize a successor owner', () => {
  const s = cityDecision(), city = at(s, 'metropolis'), original = population(s);
  const protectedResidents = cohort(s, city.population, 'renewal');
  command(s, 'choice', { id: 'claim' }); step(s, 90);
  for (let n = 0; n < 12; n++) tick(s, 30, 1);
  assert.equal(convoy(s), undefined); assert.equal(s.campaign.city.status, 'claiming'); assert.equal(city.owned, false);
  assert.equal(city.population, protectedResidents.count); assert.equal(protectedResidents.siteId, city.id);
  assert.match(institutionsView(s, api).cityEvacuation.reason, /not consented|already funding/);
  assert.equal(population(s), original); assert.deepEqual(native(s), s);

  const interrupted = cityDecision(); command(interrupted, 'choice', { id: 'claim' }); step(interrupted, 90);
  for (let n = 0; n < 12 && !convoy(interrupted); n++) tick(interrupted, 30);
  tick(interrupted, 30); const p = convoy(interrupted), moved = p.movedPopulation, target = at(interrupted, p.targetId);
  target.owner = 'combine'; const atDestination = target.population;
  tick(interrupted, .25);
  assert.equal(p.status, 'abandoned'); assert.equal(p.movedPopulation, moved); assert.equal(target.population, atDestination);
  near(p.paid.institutionRefund, 67.5); assert.equal(at(interrupted, 'metropolis').owned, false);
  assert.equal(interrupted.campaign.city.status, 'claiming'); assert.deepEqual(native(interrupted), interrupted);

  // A real departure can empty the site, but cannot grant another institution's
  // subsequently acquired ground. This isolates the final-title rights guard.
  target.owner = 'cities';
  const remaining = at(interrupted, 'metropolis').population;
  assert.equal(transferCivicPopulation(interrupted, 'metropolis', target.id, remaining), remaining);
  at(interrupted, 'metropolis').owner = 'combine'; const reserve = at(interrupted, 'metropolis').biomass;
  tick(interrupted, .25);
  assert.equal(interrupted.campaign.city.status, 'claiming'); assert.equal(at(interrupted, 'metropolis').owner, 'combine');
  assert.equal(at(interrupted, 'metropolis').owned, false); near(at(interrupted, 'metropolis').biomass, reserve);
  assert.deepEqual(native(interrupted), interrupted);
});

test('historical claimed saves retain their recorded empty ground without reconstructing erased residents', () => {
  // Project the historical outcome on the retained published-v14 fixture; this
  // is migration coverage, not a claim that the old journey was replayed.
  const raw = JSON.parse(readFileSync(new URL('./fixtures/published-v14-paid-growth.json', import.meta.url), 'utf8'));
  const city = at(raw, 'metropolis');
  raw.campaign.city.status = 'claimed'; raw.campaign.city.population = 0;
  city.population = 0; city.industry = 0; city.owner = null; city.owned = true; city.biomass = 30;
  const recorded = population(raw), restored = restoreGame(raw), locations = restored.sites.map(x => [x.id, x.population]);
  assert.equal(restored.campaign.city.status, 'claimed'); assert.equal(population(restored), recorded);
  assert.equal(restored.institutions.projects.some(p => p.kind === 'shelter_evacuation'), false);
  tick(restored, 120);
  assert.deepEqual(restored.sites.map(x => [x.id, x.population]), locations); near(at(restored, 'metropolis').biomass, 30);
  assert.deepEqual(native(restored), restored);
});

test('old evacuated histories are retained and malformed emergency records cannot invent routes or free capital', () => {
  // A projected historical city outcome on an actual published-v14 save. It is
  // deliberately not represented as a newly replayed or newly verified old journey.
  const raw = JSON.parse(readFileSync(new URL('./fixtures/published-v14-paid-growth.json', import.meta.url), 'utf8'));
  const city = at(raw, 'metropolis'), coast = at(raw, 'coast');
  raw.campaign.city.status = 'evacuated'; coast.population += city.population; city.population = 0; city.industry = 0; raw.campaign.city.population = 0;
  const savedCoast = coast.population, restored = restoreGame(raw);
  assert.equal(restored.campaign.city.status, 'evacuated'); assert.equal(at(restored, 'coast').population, savedCoast);
  assert.equal(restored.institutions.projects.some(p => p.kind === 'shelter_evacuation'), false);
  const s = start(); tick(s, 30);
  for (const mutate of [p => { p.targetId = 'coast'; }, p => { p.siteId = 'granary'; }, p => { p.paid.institution = 0; }, p => { p.movedPopulation = 100000; }, p => { p.plannedPopulation = 100001; }]) {
    const invalid = structuredClone(s.institutions); mutate(invalid.projects.find(p => p.kind === 'shelter_evacuation'));
    assert.throws(() => restoreInstitutions(invalid, s));
  }
});

test('the civic panel explains actual people, named routes, funding blocks and restored service without mutation', () => {
  const s = start(); tick(s, 30); const before = JSON.stringify(s);
  const html = institutionsPanel(s, { institutions: institutionsView(s, api) }, { escape: x => String(x).replaceAll('&', '&amp;').replaceAll('<', '&lt;'), num: x => String(x), actionButton: label => `<button>${label}</button>` });
  assert.match(html, /Leth’s neighboring evacuation/); assert.match(html, /Named route/); assert.match(html, /25000/); assert.match(html, /Paid convoy progress/);
  assert.equal(JSON.stringify(s), before);
  tick(s, .25, 1);
  assert.equal(institutionsView(s, api).cityEvacuation.restored, true);
  assert.ok(getView(s).institutions.cityEvacuation.restored);
});
