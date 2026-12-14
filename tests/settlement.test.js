import {ratifyMother} from './helpers/mother-fixture.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { act, step, getView, restoreGame } from '../src/engine.js';
import { collectiveSettlement, settlementLostSite, SETTLEMENT_TERMS } from '../src/settlement.js';
import { mobileBody, site, near, command, run, anatomy, copy, fundInstitution } from './helpers/mobility-fixture.js';

function passengers() {
  const s = mobileBody();
  command(s, 'ark-load', { id: 'people' });
  for (let i = 0; i < 5; i++) command(s, 'ark-load', { id: 'biomass' });
  return s;
}
function landed() {
  const s = passengers(); command(s, 'voyage', { id: 'cinderbelt' }); run(s, 240);
  assert.equal(s.late.ark.location, 'cinderbelt'); fundInstitution(s, 'directorate', 200); return s;
}
function shared() { const s = landed(); command(s, 'settlement-start', { partnerId: 'directorate' }); return s; }
const program = s => s.settlements.programs[0];
const civic = s => s.campaign.factions.directorate;
const shore = s => site(s, 'cinderbelt');
const unchangedRefusal = (s, action, payload) => { const before = copy(s); const result = act(s, action, payload); assert.equal(result.ok, false, result.message); assert.deepEqual(s, before); return result; };

// Fixtures accelerate anatomy only. Movement, funding, service, breach and ending
// prerequisites under examination use the same actions and economy as the game.
test('passenger origins and civic representation survive actual passage, settlement and re-embarkation', () => {
  const s = passengers(), origin = site(s), originalPopulation = origin.population + s.late.ark.passengers;
  const cohort = s.settlements.cohorts[0], id = cohort.id;
  assert.equal(cohort.originId, 'orbital'); assert.equal(cohort.civicId, 'directorate'); assert.equal(cohort.consent, 'voluntary');
  command(s, 'voyage', { id: 'cinderbelt' }); run(s, 240);
  assert.equal(cohort.location, 'ark'); assert.equal(origin.population + s.late.ark.passengers, originalPopulation);
  command(s, 'settle-passengers');
  assert.equal(cohort.location, 'site'); assert.equal(cohort.siteId, 'cinderbelt'); assert.equal(shore(s).population, 100000);
  assert.equal(collectiveSettlement(s), null, 'ordinary arrival is not collective investment');
  command(s, 'ark-load', { id: 'people' });
  assert.equal(s.settlements.cohorts.length, 1); assert.equal(cohort.id, id); assert.equal(cohort.location, 'ark');
  assert.equal(cohort.originId, 'orbital'); assert.equal(cohort.civicId, 'directorate'); assert.equal(shore(s).population, 0);
  assert.equal(origin.population + s.late.ark.passengers, originalPopulation);
  assert.deepEqual(restoreGame(copy(s)), s);
});

test('collective programs debit named carried and institutional shares without changing destination ownership', () => {
  const s = landed(), a = s.late.ark, target = shore(s), carried = a.biomass, bank = civic(s).biomass, local = target.biomass, owner = target.owner;
  unchangedRefusal(s, 'settlement-start', { partnerId: 'cities' });
  unchangedRefusal(s, 'settlement-start', { partnerId: 'directorate', siteId: 'orbital' });
  command(s, 'settlement-start', { partnerId: 'directorate' });
  near(a.biomass, carried - 300); near(civic(s).biomass, bank - 200); near(target.biomass, local);
  assert.equal(target.owner, owner); assert.equal(target.population, 100000); assert.equal(a.passengers, 0);
  assert.equal(program(s).status, 'building'); assert.equal(program(s).progress, 0);
  assert.deepEqual(program(s).playerContribution, { amount: 300, refunded: 0, lost: 0 });
  assert.deepEqual(program(s).partnerContribution, { amount: 200, refunded: 0, lost: 0 });
  assert.equal(getView(s).settlements.programs[0].capital, 150, 'paid basic shelter prevents free disembarkation by immediate cancellation');
  unchangedRefusal(s, 'ark-load', { id: 'people' });
  unchangedRefusal(s, 'settlement-start', { partnerId: 'directorate' });
  assert.deepEqual(restoreGame(copy(s)), s);
});

test('a passenger institution cannot bypass the destination authority or contribute invented bank assets', () => {
  const s = landed();
  const bank = civic(s).biomass; civic(s).biomass = 199;
  assert.match(unchangedRefusal(s, 'settlement-start', { partnerId: 'directorate' }).message, /200/); civic(s).biomass = bank;
  const treaty = s.governance.agreements.find(a => a.kind === 'access' && a.participants.includes('cities'));
  command(s, 'agreement-terminate', { id: treaty.id }); shore(s).owner = 'cities';
  assert.match(unchangedRefusal(s, 'settlement-start', { partnerId: 'directorate' }).message, /destination|access/i);
  shore(s).owner = null; shore(s).administration = 'rule';
  assert.match(unchangedRefusal(s, 'settlement-start', { partnerId: 'directorate' }).message, /rule/i);
  delete shore(s).administration;
  civic(s).relation = 19;
  assert.match(unchangedRefusal(s, 'settlement-start', { partnerId: 'directorate' }).message, /20 relation/i);
  for (const badId of [null, {}, [], '__proto__', 'constructor']) unchangedRefusal(s, 'settlement-start', { partnerId: badId });
});

test('construction shares opening attention and local energy and cannot advance through a read-only view', () => {
  const s = shared(), p = program(s);
  run(s, 10); near(p.progress, 10);
  const before = copy(s); for (let i = 0; i < 10; i++) getView(s); assert.deepEqual(s, before);
  anatomy(s, 'hollow', { cortex: 0 }); anatomy(s, 'orbital', { cortex: 0 });
  // Orbital nursery contributes two attention, so remove that installed fixture
  // while measuring attention loss. This does not affect the separate stellar root.
  site(s).structures = []; site(s).infrastructureCost = 0;
  anatomy(s, 'orbital', { mobile_nursery: 0 });
  const progress = p.progress; assert.equal(getView(s).settlementAttentionAvailable, false);
  run(s, 2); near(p.progress, progress);
  anatomy(s, 'hollow', { cortex: 6 }); anatomy(s, 'cinderbelt', { deepcortex: 12 });
  assert.equal(getView(s).siteRates.cinderbelt.settlementFactor, 0); run(s, 2); near(p.progress, progress);
  anatomy(s, 'cinderbelt', { deepcortex: 0 }); run(s, 170);
  assert.equal(p.status, 'active'); assert.equal(p.sustained, 0);
  assert.deepEqual(restoreGame(copy(s)), s);
});

test('cancellation refunds only unworked capital to actual owners and leaves residents ashore', () => {
  const s = shared(); run(s, 45); const p = program(s), local = shore(s).biomass, bank = civic(s).biomass, ship = s.late.ark.biomass, lost = s.stats.lost;
  command(s, 'settlement-cancel', { id: p.id });
  near(shore(s).biomass - local, 150 * .75); near(civic(s).biomass - bank, 200 * .75); near(s.late.ark.biomass, ship);
  near(s.stats.lost - lost, 500 - 350 * .75);
  assert.equal(p.status, 'cancelled'); assert.equal(shore(s).population, 100000); assert.equal(s.settlements.cohorts[0].location, 'site');
  assert.equal(collectiveSettlement(s), null);
  unchangedRefusal(s, 'settlement-cancel', { id: p.id });
  assert.deepEqual(restoreGame(copy(s)), s);
});

test('completed operation requires continuous opening-stock biomass and real local service', () => {
  const s = shared(); run(s, 300); const p = program(s);
  assert.equal(p.status, 'active'); assert.equal(p.sustained, 120); assert.equal(collectiveSettlement(s)?.id, p.id);
  const before = copy(s); assert.equal(getView(s).settlements.programs[0].qualified, true); assert.deepEqual(s, before);
  shore(s).biomass = 0;
  const f = getView(s); assert.equal(f.siteRates.cinderbelt.settlementUpkeep, 0); assert.equal(f.settlements.programs[0].qualified, false);
  step(s, .25);
  assert.ok(shore(s).biomass > 0, 'same-step production exists but cannot pay an opening-stock obligation');
  assert.equal(p.sustained, 0); near(p.arrears, .25); assert.equal(collectiveSettlement(s), null);
  run(s, 120); assert.equal(collectiveSettlement(s)?.id, p.id);
  assert.deepEqual(restoreGame(copy(s)), s);
});

test('service breach is visible and compensation transfers real local material before a fresh proof', () => {
  const s = shared(); run(s, 300); const p = program(s);
  anatomy(s, 'cinderbelt', { deepcortex: 12 }); run(s, 60);
  assert.equal(p.status, 'breached'); assert.equal(p.arrears, 60); assert.equal(p.sustained, 0); assert.match(p.breach, /Sixty seconds/);
  assert.equal(getView(s).settlements.programs[0].qualified, false);
  anatomy(s, 'cinderbelt', { deepcortex: 0 });
  const local = shore(s).biomass, bank = civic(s).biomass;
  command(s, 'settlement-compensate', { id: p.id });
  near(shore(s).biomass, local - 100); near(civic(s).biomass, bank + 100);
  assert.equal(p.status, 'active'); assert.equal(p.sustained, 0); assert.equal(p.arrears, 0);
  run(s, 120); assert.equal(collectiveSettlement(s)?.id, p.id);
  assert.deepEqual(restoreGame(copy(s)), s);
});

test('withdrawn civic consent blocks proof immediately and requires renewed consent before compensation', () => {
  const s = shared(); run(s, 300); const p = program(s);
  const a = s.governance.agreements.find(a => a.kind === 'access' && a.participants.includes('directorate'));
  command(s, 'agreement-terminate', { id: a.id });
  assert.equal(collectiveSettlement(s), null); assert.equal(getView(s).settlements.programs[0].qualified, false);
  step(s, .25); assert.equal(p.status, 'breached');
  assert.match(unchangedRefusal(s, 'settlement-compensate', { id: p.id }).message, /consent/i);
  assert.deepEqual(restoreGame(copy(s)), s);
});

test('destroying a destination loses program capital once without relocating its civic residents', () => {
  const s = shared(); run(s, 20); const p = program(s), residents = shore(s).population;
  anatomy(s, 'cinderbelt', { deepcortex: 12 }); Object.assign(shore(s), { health: .000001, brownout: 60 });
  step(s, .25);
  assert.equal(shore(s).owned, false); assert.equal(p.status, 'destroyed');
  assert.equal(p.playerContribution.lost, 300); assert.equal(p.partnerContribution.lost, 200);
  assert.equal(p.playerContribution.refunded, 0); assert.equal(p.partnerContribution.refunded, 0);
  assert.equal(shore(s).population, residents); assert.equal(s.settlements.cohorts[0].siteId, 'cinderbelt');
  const lost = s.stats.lost; settlementLostSite(s, 'cinderbelt'); near(s.stats.lost, lost);
  assert.deepEqual(restoreGame(copy(s)), s);
});

test('losing the ark records actual embarked lives once and cannot erase settled residents', () => {
  const s = passengers(); const origin = site(s).population;
  command(s, 'voyage', { id: 'cinderbelt' }); s.late.ark.biomass = .001; step(s, .25);
  assert.equal(s.late.ark.built, false); assert.equal(s.late.ark.passengers, 0); assert.equal(site(s).population, origin);
  assert.equal(s.settlements.cohorts[0].location, 'lost'); assert.equal(s.settlements.cohorts[0].originId, 'orbital');
  assert.equal(s.settlements.cohorts[0].count, 100000); assert.deepEqual(restoreGame(copy(s)), s);
  const ashore = shared(); run(ashore, 300); command(ashore, 'ark-load', { id: 'biomass' }); command(ashore, 'voyage', { id: 'pelagos' }); ashore.late.ark.biomass = .001; step(ashore, .25);
  assert.equal(ashore.late.ark.built, false); assert.equal(shore(ashore).population, 100000); assert.equal(ashore.settlements.cohorts[0].location, 'site');
  assert.equal(program(ashore).status, 'active'); assert.deepEqual(restoreGame(copy(ashore)), ashore);
});

test('legacy scalar passengers migrate as unqualified unknown origins, with no invented consent or money', () => {
  const s = passengers(), raw = copy(s); raw.version = 6; delete raw.settlements; delete raw.descendants;
  const migrated = restoreGame(raw), before = migrated.late.ark.biomass;
  assert.equal(migrated.settlements.cohorts[0].consent, 'unknown'); assert.equal(migrated.settlements.cohorts[0].originId, null); assert.equal(migrated.settlements.cohorts[0].civicId, null);
  assert.equal(migrated.late.ark.passengers, 100000); assert.equal(migrated.late.ark.biomass, before); assert.equal(migrated.settlements.programs.length, 0);
  command(migrated, 'voyage', { id: 'cinderbelt' }); run(migrated, 240);
  unchangedRefusal(migrated, 'settlement-start', { partnerId: 'directorate' });
  command(migrated, 'settle-passengers'); command(migrated, 'ark-load', { id: 'people' });
  assert.equal(migrated.settlements.cohorts[0].consent, 'unknown'); assert.equal(migrated.settlements.cohorts[0].originId, null);
  unchangedRefusal(migrated, 'settlement-start', { partnerId: 'directorate' });
  assert.deepEqual(restoreGame(copy(migrated)), migrated);
});

test('native collective memories reject forged identities, manifest population and capital histories', () => {
  const s = shared(); run(s, 20);
  for (const mutate of [
    x => { delete x.settlements; },
    x => { x.settlements.cohorts[0].id = {}; },
    x => { x.settlements.cohorts[0].originId = []; },
    x => { x.settlements.cohorts[0].civicId = '__proto__'; },
    x => { x.settlements.cohorts[0].count++; },
    x => { x.settlements.cohorts.push(copy(x.settlements.cohorts[0])); },
    x => { x.settlements.programs[0].partnerId = ['directorate']; },
    x => { x.settlements.programs[0].cohortIds = ['invented']; },
    x => { x.settlements.programs[0].playerContribution.amount = 1; },
    x => { x.settlements.programs[0].playerContribution.refunded = 1; },
    x => { x.settlements.programs[0].progress = SETTLEMENT_TERMS.duration; },
    x => { x.settlements.programs[0].startedAt = x.elapsed; },
    x => { x.late.ark.passengers = 1; },
  ]) { const invalid = copy(s); mutate(invalid); assert.throws(() => restoreGame(invalid)); }
  command(s, 'settlement-cancel', { id: program(s).id });
  const impossibleRefund = copy(s); impossibleRefund.settlements.programs[0].playerContribution.refunded += 1;
  assert.throws(() => restoreGame(impossibleRefund)); assert.deepEqual(restoreGame(copy(s)), s);
});

// Requires: import {ratifyMother} from './helpers/mother-fixture.js';
test('a funded collective configuration supports bargaining and is rechecked during inheritance', () => {
  const ordinary = landed(); command(ordinary, 'settle-passengers');
  anatomy(ordinary, 'cinderbelt', { void_nursery: 1, solar: 1 }); shore(ordinary).biomass = 2000;
  ratifyMother(ordinary, 'autonomy');
  assert.match(unchangedRefusal(ordinary, 'finale', { id: 'bargain' }).message, /configuration/);
  const s = shared(); run(s, 300); anatomy(s, 'cinderbelt', { void_nursery: 1, solar: 1 }); shore(s).biomass = 2000;
  ratifyMother(s, 'autonomy'); command(s, 'finale', { id: 'bargain' });
  const finale = s.projects.find(p => p.kind === 'finale'); run(s, 10); assert.ok(finale.progress > 0);
  const access = s.governance.agreements.find(a => a.kind === 'access' && a.participants.includes('directorate'));
  command(s, 'agreement-terminate', { id: access.id }); const progress = finale.progress; run(s, 200);
  near(finale.progress, progress); assert.equal(s.ending, null); assert.match(finale.blockedReason, /configuration/);
  assert.deepEqual(restoreGame(copy(s)), s);
});
