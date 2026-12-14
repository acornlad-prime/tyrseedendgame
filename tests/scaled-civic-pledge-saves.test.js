import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame, act, restoreGame} from '../src/engine.js';
import {EARTH_LEGACY_CENSUS_PROFILE} from '../src/earth-setting.js';
import {institutionsActionQuote} from '../src/institutions.js';
import {civicCommitmentsTick} from '../src/civic-commitments.js';
import {prepareScopedCivicAccess} from './helpers/prepared-scoped-access.js';
import {anatomy, site} from './helpers/mobility-fixture.js';

// Only the host/body/access are prepared. Escrow, payment and project receipts
// below are produced by public engine actions; this is not earned campaign proof.
function fixture({legacy = false, population, bank = 10000} = {}) {
  const s = createGame('marsh', {initializeMicrobial: false, ...(legacy ? {earthCensusProfile: EARTH_LEGACY_CENSUS_PROFILE} : {})});
  const t = site(s, 'metropolis');
  Object.assign(s.campaign, {act: 4, path: 'partnership'}); s.campaign.city.status = 'aided';
  Object.assign(t, {owned: true, discovered: true, health: 1, biomass: 20000, reserve: 180, administration: 'negotiated'});
  if (population !== undefined) t.population = population;
  anatomy(s, t.id, {heart: 1, cortex: 2, solar: 2, feeder: 1, nursery: 1, conduit: 2});
  s.selectedSite = t.id; prepareScopedCivicAccess(s, t.owner, [t.id]);
  Object.assign(s.campaign.factions[t.owner], {relation: 80, biomass: bank});
  return s;
}
const payload = {id: 'civic_utilities', siteId: 'metropolis'};
const command = (s, action, p = payload) => {const r = act(s, action, p); assert.equal(r.ok, true, r.message); return r;};
const roundTrip = s => {const raw = JSON.parse(JSON.stringify(s)); assert.deepEqual(restoreGame(raw), raw);};
const pledge = s => {command(s, 'institution-pledge'); return s.civicCommitments.pledges.at(-1);};

test('fresh regional public pledge and sponsorship restore exactly, with one real payment', () => {
  const s = fixture(), bank = s.campaign.factions.cities, q = institutionsActionQuote(s, 'institution-pledge', payload);
  assert.equal(q.institutionCost, 432); assert.equal(q.regionalTier, 6);
  const p = pledge(s); assert.equal(p.amount, q.institutionCost); assert.equal(p.held, 432);
  assert.equal(bank.biomass, 10000 - 432); assert.equal(bank.spent, 0); roundTrip(s);
  const r = command(s, 'institution-sponsor'), project = s.institutions.projects.find(x => x.id === r.projectId);
  assert.equal(project.paid.institution, 432); assert.equal(project.paid.player, 288);
  assert.equal(p.receiptId, project.id); assert.equal(p.status, 'committed'); assert.equal(p.held, 0);
  assert.equal(bank.biomass, 10000 - 432); assert.equal(bank.spent, 432); roundTrip(s);
  const before = structuredClone(s);
  assert.equal(act(s, 'institution-sponsor', payload).ok, false);
  assert.equal(act(s, 'civic-pledge-release', {id: p.id}).ok, false); assert.deepEqual(s, before);
});

test('large exact regional pledges exceed the obsolete 1000 ceiling and preserve partial escrow', () => {
  const s = fixture({population: 265000000, bank: 35}), p = pledge(s), bank = s.campaign.factions.cities;
  assert.equal(p.amount, 1224); assert.equal(p.terms.regionalTier, 17); assert.equal(p.held, 35); assert.equal(bank.biomass, 0);
  roundTrip(s); bank.biomass += 2000; bank.earned += 2000; civicCommitmentsTick(s);
  assert.equal(p.held, 1224); assert.equal(bank.biomass, 811); roundTrip(s);
  command(s, 'institution-sponsor'); assert.equal(bank.biomass, 811); assert.equal(bank.spent, 1224); roundTrip(s);
});

test('earmarked quote survives population repricing and release returns only held money once', () => {
  const s = fixture(), p = pledge(s); site(s, 'metropolis').population = 1000000;
  assert.equal(institutionsActionQuote(s, 'institution-sponsor', payload).institutionCost, 72);
  assert.equal(p.amount, 432); roundTrip(s);
  command(s, 'civic-pledge-release', {id: p.id}); assert.equal(s.campaign.factions.cities.biomass, 10000);
  assert.equal(p.held, 0); assert.equal(s.campaign.factions.cities.spent, 0); roundTrip(s);
  const before = structuredClone(s); assert.equal(act(s, 'civic-pledge-release', {id: p.id}).ok, false); assert.deepEqual(s, before);
});

test('native sponsorship reprices after reservation and refunds only the unused escrow', () => {
  const s = fixture(), p = pledge(s); site(s, 'metropolis').population = 1000000;
  const r = command(s, 'institution-sponsor'); assert.equal(r.institutionCost, 72);
  assert.equal(p.amount, 432); assert.equal(p.held, 0); assert.equal(s.campaign.factions.cities.biomass, 10000 - 72);
  assert.equal(s.campaign.factions.cities.spent, 72); roundTrip(s);
});

test('legacy fixed-price and pre-snapshot regional saves retain their exact records', () => {
  const old = fixture({legacy: true}), p = pledge(old); assert.equal(p.amount, 72);
  delete p.terms; delete p.receiptId; roundTrip(old); command(old, 'institution-sponsor'); roundTrip(old);
  for (const status of ['saving', 'committed', 'released']) {
    const s = fixture(), p = pledge(s);
    if (status === 'committed') command(s, 'institution-sponsor');
    if (status === 'released') command(s, 'civic-pledge-release', {id: p.id});
    delete p.terms; delete p.receiptId; roundTrip(s);
  }
});

test('strict restore rejects tampered quote scope, price, tier, escrow and duplicate paid receipts', () => {
  const s = fixture(); pledge(s); const saving = structuredClone(s); command(s, 'institution-sponsor');
  const changes = [
    x => x.civicCommitments.pledges[0].amount++,
    x => x.civicCommitments.pledges[0].held = 1,
    x => x.civicCommitments.pledges[0].actorId = 'combine',
    x => x.civicCommitments.pledges[0].siteId = 'granary',
    x => x.civicCommitments.pledges[0].target = 'evacuation',
    x => x.civicCommitments.pledges[0].terms.regionalTier++,
    x => x.civicCommitments.pledges[0].terms.regionalTier = 513,
    x => x.civicCommitments.pledges[0].receiptId = 'institution-999',
    x => {const p = x.civicCommitments.pledges[0]; p.status = 'saving'; p.held = p.amount; p.receiptId = null;},
    x => {const p = structuredClone(x.civicCommitments.pledges[0]); p.id = 'pledge-2'; x.civicCommitments.serial++; x.civicCommitments.pledges.push(p);},
    x => x.institutions.projects[0].paid.institution++,
    x => x.institutions.projects[0].regionalTier++,
  ];
  for (const change of changes) {const raw = structuredClone(s); change(raw); assert.throws(() => restoreGame(raw));}
  for (const change of [x => x.civicCommitments.pledges[0].held++, x => x.civicCommitments.pledges[0].terms.extra = true]) {
    const raw = structuredClone(saving); change(raw); assert.throws(() => restoreGame(raw));
  }
  const prior = structuredClone(s); delete prior.civicCommitments.pledges[0].terms; delete prior.civicCommitments.pledges[0].receiptId;
  prior.civicCommitments.pledges[0].amount++; assert.throws(() => restoreGame(prior));
});


test('explicit regional evacuation quotes freeze the chosen route tier', () => {
  const s = fixture();
  site(s, 'granary').population = 1000000;
  const p = {id: 'evacuation', siteId: 'metropolis', targetId: 'granary'};
  command(s, 'institution-pledge', p); const pledge = s.civicCommitments.pledges[0];
  assert.equal(pledge.amount, 54); assert.equal(pledge.terms.regionalTier, 1);
  roundTrip(s); const r = command(s, 'institution-sponsor', p);
  assert.equal(r.institutionCost, 54); assert.equal(s.institutions.projects[0].targetId, 'granary'); roundTrip(s);
});

test('consumed pledge receipts survive ordinary institution history trimming', () => {
  const s = fixture();
  for (let n = 0; n < 322; n++) {
    s.campaign.factions.cities.relation = 80;
    pledge(s); const r = command(s, 'institution-sponsor');
    command(s, 'institution-withdraw', {id: r.projectId});
  }
  assert.equal(s.civicCommitments.pledges.length, 322);
  assert.equal(s.institutions.projects.length, 322);
  assert.equal(s.campaign.factions.cities.biomass, 10000);
  assert.equal(s.campaign.factions.cities.spent, 0); roundTrip(s);
});
