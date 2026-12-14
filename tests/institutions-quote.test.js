import test from 'node:test';
import assert from 'node:assert/strict';
import { createInstitutions, institutionsActionQuote as quote, institutionsAction as action } from '../src/institutions.js';

const freeze = value => { if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); } return value; };
const api = { note() {}, transferPopulation() { throw new Error('No action preview or funding may move residents.'); } };
function fixture() {
  const site = (id, population, neighbors) => ({ id, name: id, owner: 'cities', population, industry: 100, biomass: 1000, health: 1, owned: true, discovered: true, administration: 'negotiated', act: 3, regen: 1, neighbors });
  const actors = ['directorate', 'cities', 'combine', 'renewal'];
  return { selectedSite: 'city', elapsed: 0, sites: [site('city', 1000, ['higher', 'lower']), site('higher', 200, ['city']), site('lower', 100, ['city'])], stats: { spent: 0, recovered: 0, lost: 0 }, campaign: { act: 3, daughters: [], policies: {}, city: { status: 'aided', arrears: 0 }, factions: Object.fromEntries(actors.map(id => [id, { treaty: true, relation: 70, biomass: 1000, spent: 0, lost: 0, project: null }])) }, governance: { agreements: actors.map(id => ({ kind: 'access', status: 'active', participants: ['player', id] })) }, forces: { operations: [] }, settlements: { cohorts: [], programs: [] }, institutions: createInstitutions() };
}
const command = operation => `institution-${operation}`;
const defaultPayload = { id: 'civic_utilities', siteId: 'city' };
function withdrawal(s) {
  s.institutions.projects.push({ id: 'institution-1', actorId: 'cities', kind: 'civic_utilities', siteId: 'city', targetId: null, joint: true, status: 'building', progress: 30, paid: { institution: 72, player: 48 } });
  return { id: 'institution-1' };
}
function readonlyQuote(s, operation, p, a = api) {
  const before = structuredClone(s);
  const q = quote(freeze(s), command(operation), freeze(p), a);
  assert.deepEqual(s, before);
  assert.deepEqual(structuredClone(q), q);
  assert(Object.values(q).every(v => v === null || ['number', 'boolean', 'string'].includes(typeof v)));
  return q;
}

for (const operation of ['sponsor', 'pledge']) test(`${operation} quote is pure, local, and exposes both actual shares`, () => {
  const s = fixture(), q = readonlyQuote(s, operation, { ...defaultPayload }, { ...api, note() { assert.fail('A quote must not add a note.'); } });
  assert.equal(q.ok, true, q.reason);
  assert.equal(q.operation, operation); assert.equal(q.id, 'civic_utilities'); assert.equal(q.kind, 'civic_utilities');
  assert.equal(q.actorId, 'cities'); assert.equal(q.siteId, 'city'); assert.equal(q.targetId, null);
  assert.equal(q.playerCost, 48); assert.equal(q.institutionCost, 72); assert.equal(q.totalCost, 120);
  assert.equal(q.cost, operation === 'sponsor' ? 48 : 0);
  assert.equal(q.reason, ''); assert.equal(q.message, '');
  assert.equal(s.civicCommitments, undefined);
});

test('withdrawal quote preserves the live project, local capital, and civic relation', () => {
  const s = fixture(), q = readonlyQuote(s, 'withdraw', withdrawal(s));
  assert.equal(q.ok, true, q.reason); assert.equal(q.id, 'institution-1'); assert.equal(q.kind, 'civic_utilities');
  assert.equal(q.siteId, 'city'); assert.equal(q.actorId, 'cities'); assert.equal(q.cost, 0);
});

test('quotes without institution or commitment state never initialize either record', () => {
  const s = fixture(); delete s.institutions;
  const q = readonlyQuote(s, 'pledge', { ...defaultPayload });
  assert.equal(q.ok, true, q.reason);
  assert.equal(Object.hasOwn(s, 'institutions'), false); assert.equal(Object.hasOwn(s, 'civicCommitments'), false);
  assert.equal(quote(s, 'another-action', {}, api), null);
});

for (const operation of ['sponsor', 'pledge']) test(`${operation} explicit evacuation target is exact and does not use the preferred neighbor`, () => {
  const s = fixture(), p = { id: 'evacuation', siteId: 'city', targetId: 'higher' };
  const q = readonlyQuote(s, operation, p);
  assert.equal(q.ok, true, q.reason); assert.equal(q.targetId, 'higher'); assert.equal(q.siteId, 'city');
  assert.equal(q.playerCost, 36); assert.equal(q.institutionCost, 54);
  const omitted = quote(s, command(operation), { id: 'evacuation', siteId: 'city' }, api);
  assert.equal(omitted.targetId, 'lower', 'omission preserves native lowest-population destination selection');
});

for (const targetId of ['missing', 'city', null, undefined, '']) test(`explicit unavailable destination ${String(targetId)} never falls back`, () => {
  for (const operation of ['sponsor', 'pledge']) {
    const s = fixture(), p = { id: 'evacuation', siteId: 'city', targetId };
    const q = readonlyQuote(s, operation, p);
    assert.equal(q.ok, false); assert.match(q.reason, /real, neighboring Free Cities destination/);
    assert.deepEqual(action(s, command(operation), p, api), { ok: false, message: q.reason });
  }
});

test('native sponsorship pays only the quoted shares and binds the exact reviewed destination', () => {
  const s = fixture(), p = { id: 'evacuation', siteId: 'city', targetId: 'higher' };
  const q = quote(s, command('sponsor'), p, api), sourcePopulation = s.sites[0].population;
  assert.equal(q.ok, true, q.reason);
  const result = action(s, command('sponsor'), p, api);
  assert.equal(result.ok, true, result.message);
  const project = s.institutions.projects.find(x => x.id === result.projectId);
  assert.equal(project.siteId, q.siteId); assert.equal(project.targetId, q.targetId);
  assert.equal(project.paid.player, q.playerCost); assert.equal(project.paid.institution, q.institutionCost);
  assert.equal(s.sites[0].biomass, 1000 - q.cost); assert.equal(s.campaign.factions.cities.biomass, 1000 - q.institutionCost);
  assert.equal(s.sites[0].population, sourcePopulation); assert.equal(project.movedPopulation, 0);
});

test('native pledge validates the explicit route but retains the existing source-and-kind earmark', () => {
  const s = fixture(), p = { id: 'evacuation', siteId: 'city', targetId: 'higher' };
  const q = quote(s, command('pledge'), p, api);
  assert.equal(q.ok, true, q.reason);
  const result = action(s, command('pledge'), p, api);
  assert.equal(result.ok, true, result.message);
  const pledge = s.civicCommitments.pledges[0];
  assert.equal(pledge.siteId, q.siteId); assert.equal(pledge.target, q.kind); assert.equal(pledge.amount, q.institutionCost);
  assert.equal(pledge.held, q.institutionCost); assert.equal(s.sites[0].biomass, 1000); assert.equal(s.sites[0].population, 1000);
});

const deny = [
  ['unknown action', 'unknown', () => {}, /Unknown civic sponsorship instruction/],
  ['known undertaking', 'sponsor', (s, p) => { p.id = 'missing'; }, /known civic undertaking/],
  ['ended life', 'sponsor', s => { s.ending = {}; }, /life has ended/],
  ['world gate', 'sponsor', s => { s.campaign.act = 2; }, /Enter the wider world/],
  ['functioning industry', 'sponsor', s => { s.sites[0].industry = 0; }, /functioning industry/],
  ['civic ownership', 'sponsor', s => { s.sites[0].owner = 'combine'; }, /functioning industry/],
  ['no imposed rule', 'sponsor', s => { s.sites[0].administration = 'rule'; }, /functioning industry/],
  ['access agreement', 'sponsor', s => { s.governance.agreements = []; }, /access agreement and at least 20 relation/],
  ['relation', 'sponsor', s => { s.campaign.factions.cities.relation = 19; }, /access agreement and at least 20 relation/],
  ['player local direction', 'sponsor', s => { s.sites[0].owned = false; }, /rooted site under your own direction/],
  ['local physical requirements', 'sponsor', s => { s.sites[0].population = 0; }, /local rights or physical requirements/],
  ['existing building', 'sponsor', s => { s.institutions.projects.push({ actorId: 'cities', status: 'building' }); }, /already funding a material commitment/],
  ['legacy commitment', 'sponsor', s => { s.campaign.factions.cities.project = {}; }, /already funding a material commitment/],
  ['duplicate asset', 'sponsor', s => { s.institutions.projects.push({ kind: 'civic_utilities', siteId: 'city', status: 'active' }); }, /already has that paid civic asset/],
  ['record cap', 'sponsor', s => { s.institutions.projects = Array.from({ length: 256 }, () => ({ kind: 'protected_refuge', actorId: 'directorate', siteId: 'other', status: 'active' })); }, /civic-asset record is full/],
  ['institution treasury', 'sponsor', s => { s.campaign.factions.cities.biomass = 71; }, /72 biomass in its own bank/],
  ['exact local reserve', 'sponsor', s => { s.sites[0].biomass = 47; }, /48 biomass from this exact local reserve/],
  ['named pledge exists', 'pledge', s => { s.civicCommitments = { pledges: [{ actorId: 'cities', kind: 'institution', siteId: 'city', target: 'civic_utilities', status: 'saving' }] }; }, /already earmarked/],
  ['other saving pledge exists', 'pledge', s => { s.civicCommitments = { pledges: [{ actorId: 'cities', kind: 'joint', siteId: 'city', target: 'joint-grid', status: 'saving' }] }; }, /already saving for a named undertaking/],
  ['withdrawal must be joint', 'withdraw', s => { s.institutions.projects[0].joint = false; }, /live undertaking/],
  ['withdrawal must be live', 'withdraw', s => { s.institutions.projects[0].status = 'abandoned'; }, /live undertaking/],
  ['withdrawal local control', 'withdraw', s => { s.sites[0].owned = false; }, /no longer under your direction/],
];
for (const [label, operation, change, expected] of deny) test(`quote/native denial parity: ${label}`, () => {
  const s = fixture(), p = operation === 'withdraw' ? withdrawal(s) : { ...defaultPayload };
  change(s, p);
  const q = readonlyQuote(s, operation, p);
  assert.equal(q.ok, false); assert.match(q.reason, expected);
  assert.deepEqual(action(s, command(operation), p, api), { ok: false, message: q.reason });
});

const routeDenials = [
  ['reciprocal route', s => { s.sites[1].neighbors = []; }, /real, neighboring Free Cities destination/],
  ['continuing civic owner', s => { s.sites[1].owner = 'combine'; }, /real, neighboring Free Cities destination/],
  ['terrestrial route', s => { s.campaign.act = 5; s.sites[1].act = 5; }, /real, neighboring Free Cities destination/],
  ['source collective commitment', s => { s.settlements.programs = [{ siteId: 'city', status: 'building', cohortIds: [] }]; }, /ongoing collective commitment/],
  ['destination capacity', s => { s.sites[1].population = 1e10; }, /no remaining population capacity/],
  ['actual source residents', s => { s.sites[0].population = 0; }, /no available residents/],
  ['protected cohorts', s => { s.settlements.cohorts = [{ count: 1000, location: 'site', siteId: 'city' }]; }, /protected commitments or civic cohorts/],
  ['destination attack', s => { s.forces.operations = [{ status: 'moving', actorId: 'combine', kind: 'secure', targetId: 'higher', progress: 1 }]; }, /under direct attack/],
  ['transport callback', (s, a) => { delete a.transferPopulation; }, /Population transport is unavailable/],
];
for (const [label, change, expected] of routeDenials) test(`explicit route quote/native denial parity: ${label}`, () => {
  for (const operation of ['sponsor', 'pledge']) {
    const s = fixture(), a = { ...api }, p = { id: 'evacuation', siteId: 'city', targetId: 'higher' };
    change(s, a);
    const q = readonlyQuote(s, operation, p, a);
    assert.equal(q.ok, false); assert.match(q.reason, expected);
    assert.deepEqual(action(s, command(operation), p, a), { ok: false, message: q.reason });
  }
});

test('pledges remain possible before either funding share is available', () => {
  const s = fixture(); s.sites[0].biomass = 0; s.campaign.factions.cities.biomass = 0;
  assert.equal(readonlyQuote(s, 'pledge', { ...defaultPayload }).ok, true);
});

test('native sponsor rechecks an explicitly reviewed destination before any payment', () => {
  const s = fixture(), p = { id: 'evacuation', siteId: 'city', targetId: 'higher' };
  assert.equal(quote(s, command('sponsor'), p, api).ok, true);
  s.sites[1].owner = 'combine';
  const before = structuredClone(s);
  assert.equal(action(s, command('sponsor'), p, api).ok, false);
  assert.deepEqual(s, before); assert.equal(s.institutions.projects.length, 0);
});

test('an explicit funding site never silently uses the selected local reserve', () => {
  const s = fixture(); s.sites[0].biomass = 0;
  const q = readonlyQuote(s, 'sponsor', { id: 'civic_utilities', siteId: 'higher' });
  assert.equal(q.ok, true, q.reason); assert.equal(q.siteId, 'higher');
  const selected = quote(s, command('sponsor'), { id: 'civic_utilities' }, api);
  assert.equal(selected.siteId, 'city'); assert.match(selected.reason, /exact local reserve/);
});

test('an omitted native evacuation target retains its existing deterministic destination', () => {
  const s = fixture(), result = action(s, command('sponsor'), { id: 'evacuation', siteId: 'city' }, api);
  assert.equal(result.ok, true, result.message);
  assert.equal(s.institutions.projects[0].targetId, 'lower');
});

test('a real earmarked civic share satisfies sponsor funding without changing the quote state', () => {
  const s = fixture(); s.campaign.factions.cities.biomass = 0;
  s.civicCommitments = { version: 1, serial: 1, pledges: [{ id: 'pledge-1', actorId: 'cities', kind: 'institution', siteId: 'city', target: 'civic_utilities', amount: 72, held: 72, status: 'saving' }] };
  const q = readonlyQuote(s, 'sponsor', { ...defaultPayload });
  assert.equal(q.ok, true, q.reason); assert.equal(q.institutionCost, 72); assert.equal(q.cost, 48);
  assert.equal(s.civicCommitments.pledges[0].held, 72);
});
