// Prepared native transport fixtures test accounting and authority; they do not
// claim an earned campaign voyage or manufacture manifests during an action.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, act } from '../src/engine.js';
import { restoreMicrobialOrigin } from '../src/microbial-origin.js';
import { createAccessAgreement } from '../src/governance.js';
import { fleetPassengerLandingQuote as quote, fleetQuote, fleetAction } from '../src/fleet.js';
import { restoreFleet } from '../src/fleet-save.js';
import { restoreSettlements } from '../src/settlement.js';
import { lateAction } from '../src/late.js';
const at = (s, id) => s.sites.find(t => t.id === id);
const p = { vesselId: 'vessel-1', targetId: 'metropolis' };
const api = { note() {} };
const freeze = value => { if (value && typeof value === 'object' && !Object.isFrozen(value)) { Object.values(value).forEach(freeze); Object.freeze(value); } return value; };
function fixture() {
  const s = createGame(); s.microbialOrigin = restoreMicrobialOrigin(undefined, s, true);
  s.elapsed = 10; s.campaign.act = 4; s.event = null; s.lifeStory.pending = null;
  const target = at(s, 'metropolis');
  Object.assign(target, { owned: true, discovered: true, health: 1, ruined: false, administration: 'negotiated' });
  target.organs.heart = 1; target.organCosts.heart = [100];
  createAccessAgreement(s, 'cities'); s.campaign.factions.cities.relation = 70;
  const v = s.fleet.vessels[0];
  Object.assign(v.body, { built: true, capital: 2200, siteId: 'coast', location: target.id, biomass: 1000, passengers: 20 });
  v.lots = [{ sourceId: 'coast', amount: 1000, loadedAt: 5 }];
  s.settlements.serial = 2;
  s.settlements.cohorts = [12, 8].map((count, i) => ({ id: `passenger-${i + 1}`, count, originId: 'coast', civicId: 'cities', consent: 'voluntary', location: 'ark', vesselId: v.id, siteId: null, embarkedAt: 5, settledAt: null }));
  at(s, 'coast').population -= 20;
  return s;
}
const total = s => s.sites.reduce((n, t) => n + t.population, 0) + s.fleet.vessels.reduce((n, v) => n + v.body.passengers, 0);

test('Earth landing quote is pure and names the exact existing vessel and manifest', () => {
  const s = fixture(), before = structuredClone(s), alias = s.late.ark;
  freeze(s);
  const q = quote(s, p, api);
  assert.equal(q.ok, true, q.reason); assert.equal(q.cost, 150); assert.equal(q.count, 20);
  assert.equal(q.vesselId, 'vessel-1'); assert.equal(q.targetId, 'metropolis');
  assert.deepEqual(q.cohortIds, ['passenger-1', 'passenger-2']);
  assert.deepEqual(q.cohorts, [{ id: 'passenger-1', count: 12, originId: 'coast', civicId: 'cities' }, { id: 'passenger-2', count: 8, originId: 'coast', civicId: 'cities' }]);
  assert.deepEqual(fleetQuote(s, 'fleet-land-passengers', p, api), q);
  assert.deepEqual(s, before); assert.equal(s.late.ark, alias);
  q.cohorts[0].count = 999; assert.equal(s.settlements.cohorts[0].count, 12);
});

test('prospective receiver checks never claim arrival, pay, move people, or select an alias', () => {
  const s = fixture(); s.late.ark.location = 'coast';
  const before = structuredClone(s); freeze(s);
  assert.equal(quote(s, { ...p, prospective: true }, api).ok, true);
  assert.match(quote(s, p, api).reason, /Arrive with this exact vessel/);
  assert.equal(fleetAction(s, 'fleet-land-passengers', { ...p, prospective: true }, api).ok, false);
  assert.deepEqual(s, before);
});

test('normal native command lands exact cohorts once, charges carried material, and survives strict native restoration', () => {
  const s = fixture(), population = total(s), original = structuredClone(s.settlements.cohorts), before = at(s, p.targetId).population, spent = s.stats.spent;
  const result = act(s, 'fleet-land-passengers', p);
  assert.equal(result.ok, true, result.message); assert.equal(result.count, 20);
  assert.equal(s.late.ark.passengers, 0); assert.equal(s.late.ark.biomass, 850); assert.equal(s.stats.spent, spent + 150);
  assert.equal(at(s, p.targetId).population, before + 20); assert.equal(s.campaign.city.population, before + 20); assert.equal(total(s), population);
  for (const [i, c] of s.settlements.cohorts.entries()) {
    assert.deepEqual({ ...c, location: original[i].location, siteId: original[i].siteId, settledAt: original[i].settledAt }, original[i]);
    assert.equal(c.location, 'site'); assert.equal(c.siteId, p.targetId); assert.equal(c.settledAt, 10);
  }
  const record = s.fleet.history.at(-1); assert.equal(record.kind, 'landed-passengers'); assert.equal(record.targetId, p.targetId); assert.equal(record.amount, 20);
  assert.deepEqual(JSON.parse(record.detail), { cost: 150, count: 20, cohorts: result.cohorts });
  const saved = structuredClone(s); assert.equal(fleetAction(s, 'fleet-land-passengers', p, api).ok, false); assert.deepEqual(s, saved);
  const restored = structuredClone(s); restoreFleet(structuredClone(s.fleet), restored); assert.deepEqual(restoreSettlements(structuredClone(s.settlements), restored), s.settlements);
});

test('another civic cohort stays aboard with unchanged provenance and count', () => {
  const s = fixture(), other = s.settlements.cohorts[1]; other.civicId = 'directorate';
  const original = structuredClone(other), population = total(s);
  assert.equal(quote(s, p, api).count, 12);
  assert.equal(fleetAction(s, 'fleet-land-passengers', p, api).ok, true);
  assert.equal(s.late.ark.passengers, 8); assert.deepEqual(other, original); assert.equal(total(s), population);
});

test('unknown legacy provenance never becomes a voluntary Earth landing', () => {
  const s = fixture(); for (const c of s.settlements.cohorts) Object.assign(c, { consent: 'unknown', civicId: null, originId: null });
  const before = structuredClone(s);
  assert.match(quote(s, p, api).reason, /No voluntary passengers/);
  assert.equal(fleetAction(s, 'fleet-land-passengers', p, api).ok, false); assert.deepEqual(s, before);
});

const denials = [
  ['ending', s => { s.ending = {}; }, /current moment/],
  ['event', s => { s.event = {}; }, /current moment/],
  ['personal decision', s => { s.lifeStory.pending = {}; }, /current moment/],
  ['explicit vessel', (s, args) => { delete args.vesselId; }, /explicit existing vessel/],
  ['explicit destination', (s, args) => { delete args.targetId; }, /explicit existing vessel/],
  ['unknown vessel', (s, args) => { args.vesselId = 'vessel-999'; }, /explicit existing vessel/],
  ['command ownership', s => { s.fleet.vessels[0].controllerId = 'mother'; }, /actual command/],
  ['operational hull', s => { s.late.ark.built = false; }, /operational inhabited vessel/],
  ['lost hull', s => { s.fleet.vessels[0].lostAt = 5; }, /operational inhabited vessel/],
  ['passenger capacity', s => { s.late.ark.passengerCapacity = 0; }, /operational inhabited vessel/],
  ['wrong location', s => { s.late.ark.location = 'coast'; }, /Arrive with this exact vessel/],
  ['in transit', s => { s.late.ark.voyage = { from: 'coast', to: 'metropolis', progress: 90, duration: 90, cost: 180 }; }, /Arrive with this exact vessel/],
  ['missing manifest', s => { delete s.settlements; }, /located passenger manifest/],
  ['scalar mismatch', s => { s.late.ark.passengers++; }, /manifest does not match/],
  ['duplicate manifest identity', s => { s.settlements.cohorts[1].id = 'passenger-1'; }, /manifest does not match/],
  ['fractional people', s => { s.settlements.cohorts[0].count = 12.5; }, /manifest does not match/],
  ['reserved cohort', s => { s.settlements.programs.push({ status: 'building', cohortIds: ['passenger-1'] }); }, /collective commitment reserves/],
  ['undiscovered shore', s => { at(s, p.targetId).discovered = false; }, /discovered Earth/],
  ['stellar shore', s => { at(s, p.targetId).act = 5; }, /discovered Earth/],
  ['no host body', s => { at(s, p.targetId).owned = false; }, /healthy living shelter/],
  ['no living shelter', s => { at(s, p.targetId).organs.heart = 0; }, /healthy living shelter/],
  ['injured shelter', s => { at(s, p.targetId).health = .79; }, /healthy living shelter/],
  ['ruined shelter', s => { at(s, p.targetId).ruined = true; }, /healthy living shelter/],
  ['occupied destination', s => { s.forces.occupations.push({ actorId: 'player', siteId: p.targetId }); }, /occupation or imposed rule/],
  ['direct rule', s => { at(s, p.targetId).administration = 'rule'; }, /occupation or imposed rule/],
  ['withdrawn receiving consent', s => { s.campaign.factions.cities.treaty = false; }, /receiving civic owner/],
  ['receiving trust', s => { s.campaign.factions.cities.relation = 19; }, /at least 20 relation/],
  ['changed receiving owner', s => { at(s, p.targetId).owner = 'combine'; }, /receiving civic owner/],
  ['no civic receiver', s => { at(s, p.targetId).owner = null; }, /receiving civic owner/],
  ['full census', s => { at(s, p.targetId).population = 1e10 - 19; }, /consistent capacity/],
  ['handling cost', s => { s.late.ark.biomass = 149; }, /150 carried biomass/],
  ['native spending record', s => { delete s.stats.spent; }, /spending account/],
  ['bounded receipt', s => { s.fleet.serial = 1e12; }, /fleet history/],
];
for (const [label, change, expected] of denials) test(`atomic quote/action refusal: ${label}`, () => {
  const s = fixture(), args = { ...p }; change(s, args);
  const before = structuredClone(s), q = quote(s, args, api);
  assert.equal(q.ok, false); assert.match(q.reason, expected);
  assert.deepEqual(fleetAction(s, 'fleet-land-passengers', args, api), { ok: false, message: q.reason });
  assert.deepEqual(s, before);
});

test('authority is checked again after a prospective quote and no callback writes people', () => {
  const s = fixture(), before = structuredClone(s);
  assert.equal(quote(s, { ...p, prospective: true }, api).ok, true);
  const blocked = { ...api, authorityReason: () => 'The receiving authority has changed.' };
  assert.match(fleetAction(s, 'fleet-land-passengers', p, blocked).message, /authority has changed/); assert.deepEqual(s, before);
});

test('stellar settle-passengers retains its ordinary cost and cohort semantics', () => {
  const s = fixture(), target = at(s, 'cinderbelt');
  Object.assign(target, { owned: true, discovered: true, health: 1, population: 0, owner: null, administration: 'negotiated' });
  target.organs.heart = 1; s.late.ark.location = target.id;
  assert.equal(quote(s, { ...p, targetId: target.id }, api).ok, false);
  const result = lateAction(s, 'settle-passengers', {}, api);
  assert.equal(result.ok, true, result.message); assert.equal(s.late.ark.biomass, 850); assert.equal(s.late.ark.passengers, 0); assert.equal(target.population, 20);
  assert(s.settlements.cohorts.every(c => c.location === 'site' && c.siteId === target.id));
});

test('landing an explicitly named second vessel never uses the selected vessel alias', () => {
  const s = fixture(), first = s.fleet.vessels[0], other = structuredClone(first);
  other.id = 'vessel-2'; s.fleet.serial = 2; s.fleet.vessels.push(other);
  for (const c of s.settlements.cohorts) c.vesselId = other.id;
  first.body.passengers = 0; first.body.location = 'coast';
  const firstBefore = structuredClone(first), alias = s.late.ark;
  const args = { ...p, vesselId: other.id }, before = structuredClone(s);
  const q = quote(s, args, api); assert.equal(q.ok, true, q.reason); assert.equal(q.count, 20); assert.deepEqual(s, before);
  assert.equal(fleetAction(s, 'fleet-land-passengers', args, api).ok, true);
  assert.deepEqual(first, firstBefore); assert.equal(s.late.ark, alias); assert.equal(s.fleet.selectedVesselId, first.id);
  assert.equal(other.body.passengers, 0); assert.equal(other.body.biomass, 850); assert.equal(s.fleet.history.at(-1).vesselId, other.id);
});
