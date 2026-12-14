import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/engine.js';
import { createLifeAccount, restoreLifeAccount, recordLifeAccountOutcome, lifeAccountView, validateLifeAccountLossReference, LIFE_ACCOUNT_LIMIT } from '../src/life-account.js';
import { lifeAccountPanel } from '../src/life-account-ui.js';
import { hungerBiosphereView } from '../src/hunger-biosphere.js';
const state = () => ({ elapsed: 20, sites: [{ id: 'city', population: 50 }], hungerDomains: { domains: { europe: {} }, jobs: [] }, hungerSwarm: { jobs: [], losses: [], territories: [] }, lifeAccount: createLifeAccount({ elapsed: 10 }) });
const event = (extra = {}) => ({ sourceSystem: 'dominion', sourceId: 'consume-1', eventId: 'completion', at: 20, siteId: 'city', domainId: null, outcome: 'destroyed', people: 5, coercive: true, legacyLossRef: null, ...extra });
const get = (v, id) => v.groups.flatMap(g => g.metrics).find(m => m.id === id).value;
test('receipt records once, retries exactly, rejects conflicts and leaves source state untouched', () => {
  const s = state(), population = structuredClone(s.sites);
  assert.deepEqual(recordLifeAccountOutcome(s, event()), { ok: true, duplicate: false });
  assert.deepEqual(recordLifeAccountOutcome(s, event()), { ok: true, duplicate: true });
  const saved = structuredClone(s);
  assert.equal(recordLifeAccountOutcome(s, event({ people: 6 })).ok, false);
  assert.deepEqual(s, saved); assert.deepEqual(s.sites, population);
  assert.deepEqual(restoreLifeAccount(s.lifeAccount, s), s.lifeAccount);
  assert.equal(get(lifeAccountView(s), 'losses'), 5);
});
test('legacy deaths, linked classifications and observer/cohort mirrors never double count', () => {
  const s = state();
  s.hungerSwarm.losses = [{ jobId: 'erase-1', siteId: 'city', population: 15, cohortIds: ['c1'] }];
  s.hungerSwarm.territories = [{ residentsLost: 15 }];
  s.hungerDomains.jobs = [{ id: 'd1', domainId: 'europe', residentsLost: 10 }];
  s.hungerResponse = { reports: [{ evidence: { residentsLost: 15 } }], convoys: [{ moved: 3 }] };
  s.settlements = { cohorts: [{ count: 15, location: 'lost' }] };
  assert.equal(recordLifeAccountOutcome(s, event({ sourceId: 'erase-1', outcome: 'consumed', people: 15, legacyLossRef: 'swarm:erase-1' })).ok, true);
  assert.equal(get(lifeAccountView(s), 'losses'), 25);
  assert.equal(get(lifeAccountView(s), 'consumed'), 15);
  assert.equal(recordLifeAccountOutcome(s, event({ sourceId: 'erase-1', eventId: 'second', legacyLossRef: 'swarm:erase-1' })).ok, false);
  assert.equal(get(lifeAccountView(s), 'evacuations'), 3);
});
test('living conversions remain separate from deaths and never mutate people or material', () => {
  const s = state();
  assert.equal(recordLifeAccountOutcome(s, event({ outcome: 'converted-living', coercive: false })).ok, true);
  const v = lifeAccountView(s); assert.equal(get(v, 'converted'), 5); assert.equal(get(v, 'losses'), 0); assert.equal(s.sites[0].population, 50);
  assert.equal(recordLifeAccountOutcome(s, event({ eventId: 'invalid-link', outcome: 'converted-living', legacyLossRef: 'swarm:missing' })).ok, false);
});
test('strict restore rejects malformed keys, identities, times, populations, locations and duplicates', () => {
  for (const change of [{ people: -1 }, { people: .5 }, { people: NaN }, { people: 0 }, { at: 9 }, { at: 21 }, { siteId: 'missing' }, { domainId: 'europe' }, { siteId: null }, { outcome: 'assimilated' }, { coercive: 1 }, { eventId: '__bad space' }, { legacyLossRef: 'swarm:missing' }, { extra: true }]) {
    const s = state(), before = structuredClone(s); assert.equal(recordLifeAccountOutcome(s, event(change)).ok, false, JSON.stringify(change)); assert.deepEqual(s, before);
  }
  const s = state(); recordLifeAccountOutcome(s, event());
  for (const raw of [{ ...s.lifeAccount, extra: true }, { ...s.lifeAccount, version: 3 }, { ...s.lifeAccount, recordingStartedAt: 21 }, { ...s.lifeAccount, legacyCoverage: 'new-life' }, { ...s.lifeAccount, receipts: [...s.lifeAccount.receipts, ...s.lifeAccount.receipts] }, { ...s.lifeAccount, receipts: Array(LIFE_ACCOUNT_LIMIT + 1).fill(event()) }]) assert.throws(() => restoreLifeAccount(raw, s));
});
test('partial processed work counts; reserved stock, territory mirrors and wasted stock do not inflate it', () => {
  const s = state();
  s.hungerSwarm.jobs = [{ kind: 'convert', processed: 30, yielded: 21, stock: 100, status: 'cancelled' }, { kind: 'harvest', processed: 20, yielded: 17, lostStock: 80, status: 'lost' }];
  s.hungerSwarm.territories = [{ consumedStock: 50, convertedStock: 30, siteId: 'city' }];
  s.hungerDomains.jobs = [{ mode: 'convert', materialConsumed: 100, convertedCapital: 60, frontCapital: 80, cargoDelivered: 0 }];
  s.hungerBiosphere = { regions: { city: { destructiveStock: 1000 } } }; s.stats = { gathered: 999999 };
  const v = lifeAccountView(s); assert.equal(get(v, 'local-processed'), 50); assert.equal(get(v, 'front-processed'), 100); assert.equal(get(v, 'conversion-input'), 130); assert.equal(get(v, 'swarm-yield'), 38);
});
test('service units, political goods and mixed military losses remain distinct', () => {
  const s = state(); s.hungerServices = { jobs: [{ kind: 'water', processed: 100, released: 0 }, { kind: 'carbon', processed: 8, released: 3 }, { kind: 'remediation', processed: 7, released: 2 }] };
  s.hungerSovereignty = { tributes: { city: { paid: 20, arrears: 8, forgiven: 2 } }, parasiticTaken: { city: 12 } };
  s.forces = { operations: [{ actorId: 'player', losses: 30 }, { actorId: 'enemy', losses: 900 }] };
  const v = lifeAccountView(s); for (const [id, n] of [['water', 100], ['carbon', 5], ['remediation', 5], ['tribute', 20], ['arrears', 8], ['parasitic', 12], ['operations', 30]]) assert.equal(get(v, id), n);
});
test('unknown historical metrics remain unknown and views are pure on an actual game', () => {
  const s = createGame('marsh'); delete s.lifeAccount; const before = structuredClone(s), ecology = hungerBiosphereView(s);
  const v = lifeAccountView(s, { biosphereView: ecology }); lifeAccountPanel(s, v);
  assert.deepEqual(s, before); assert.equal(get(v, 'converted'), null); assert.equal(get(v, 'consumed'), null);
  assert.equal(get(v, 'alien-area'), ecology.earth.alienAreaKm2);
  const migrated = createLifeAccount({ elapsed: 100 }); assert.equal(migrated.legacyCoverage, 'partial'); assert.equal(migrated.receipts.length, 0);
});
test('UI is compact, expandable, source-traceable and escapes untrusted labels', () => {
  const s = state(), v = lifeAccountView(s); v.groups[0].metrics[0].note = '<img src=x onerror=alert(1)>';
  const html = lifeAccountPanel(s, v); assert.match(html, /<details/); assert.match(html, /Source:/); assert.match(html, /&lt;img/); assert.doesNotMatch(html, /<img/);
  assert.match(html, /historical counts remain unknown/); assert.equal(lifeAccountPanel(s, null), '');
});
test('linked receipts must name the correct source location and preserve chronology', () => {
  const s = state(); s.sites.push({ id: 'other' });
  s.hungerSwarm.losses = [{ jobId: 'erase-1', siteId: 'city', population: 10 }];
  assert.equal(recordLifeAccountOutcome(s, event({ siteId: 'other', legacyLossRef: 'swarm:erase-1' })).ok, false);
  assert.equal(recordLifeAccountOutcome(s, event()).ok, true);
  assert.equal(recordLifeAccountOutcome(s, event({ eventId: 'earlier', at: 19 })).ok, false);
  const copy = restoreLifeAccount(s.lifeAccount, s); copy.receipts[0].people = 99;
  assert.equal(s.lifeAccount.receipts[0].people, 5);
});
test('new-life recording is explicit and record failures cannot initialize or backfill history', () => {
  const s = state(); delete s.lifeAccount;
  const before = structuredClone(s); assert.equal(recordLifeAccountOutcome(s, event()).ok, false); assert.deepEqual(s, before);
  const fresh = createLifeAccount({ elapsed: 0 }, { legacy: false }); assert.equal(fresh.legacyCoverage, 'new-life');
  const zeroTimeLegacy = createLifeAccount({ elapsed: 0 }, { legacy: true }); assert.equal(zeroTimeLegacy.legacyCoverage, 'partial');
});
test('classifying only a casualty subset never suppresses the rest of its authoritative source loss', () => {
  const s = state();
  s.hungerSwarm.losses = [{ jobId: 'erase-1', siteId: 'city', population: 20 }];
  assert.equal(recordLifeAccountOutcome(s, event({ people: 5, outcome: 'consumed', legacyLossRef: 'swarm:erase-1' })).ok, true);
  assert.equal(get(lifeAccountView(s), 'losses'), 20);
  assert.equal(get(lifeAccountView(s), 'consumed'), 5);
  assert.equal(recordLifeAccountOutcome(s, event({ eventId: 'remainder', people: 15, outcome: 'destroyed', legacyLossRef: 'swarm:erase-1' })).ok, true);
  assert.equal(get(lifeAccountView(s), 'losses'), 20);
});
test('cohort loss reference is a non-additive, detached subset of one real source death', () => {
  const s = state(); recordLifeAccountOutcome(s, event({ people: 20 }));
  const ref = { sourceSystem: 'dominion', sourceId: 'consume-1', eventId: 'completion' }, component = { siteId: 'city', at: 20, people: 5 };
  const before = structuredClone(s), result = validateLifeAccountLossReference(s, ref, component);
  assert.equal(result.ok, true); assert.equal(result.receipt.people, 20);
  result.receipt.people = 999; assert.deepEqual(s, before);
  assert.equal(get(lifeAccountView(s), 'losses'), 20); assert.equal(s.lifeAccount.receipts.length, 1);
  for (const patch of [{ people: 21 }, { people: -1 }, { people: .5 }, { at: 19 }, { siteId: 'elsewhere' }, { extra: true }]) assert.equal(validateLifeAccountLossReference(s, ref, { ...component, ...patch }).ok, false);
  assert.equal(validateLifeAccountLossReference(s, { ...ref, eventId: 'missing' }, component).ok, false);
  assert.equal(validateLifeAccountLossReference(s, ref, { ...component, people: 0 }).ok, true);
  const alive = state(); recordLifeAccountOutcome(alive, event({ outcome: 'converted-living' }));
  assert.equal(validateLifeAccountLossReference(alive, ref, component).ok, false);
});
test('civilian recovered food uses completed actual yield only, never quotes, balance constants or death mirrors', () => {
  const s = state();
  s.hungerIncorporation = { jobs: [
    { kind: 'feed', status: 'complete', count: 10, yieldPerPerson: 17, quotedYield: 170, yielded: 170 },
    { kind: 'feed', status: 'complete', count: 2, yieldPerPerson: 25, quotedYield: 50, yielded: 50 },
    { kind: 'feed', status: 'building', quotedYield: 1000, yielded: 0, reason: 'blocked' },
    { kind: 'feed', status: 'cancelled', quotedYield: 1000, yielded: 0 },
    { kind: 'coordinate', status: 'complete', yielded: 0 },
  ], batches: [], externalLosses: [] };
  s.stats = { gathered: 999999 }; s.hungerSwarm.losses = [{ population: 999 }];
  recordLifeAccountOutcome(s, event({ outcome: 'consumed', people: 12 }));
  const before = structuredClone(s), v = lifeAccountView(s);
  assert.equal(get(v, 'recovered-food'), 220); assert.equal(get(v, 'consumed'), 12);
  assert.equal(get(v, 'local-processed'), 0); assert.deepEqual(s, before);
  delete s.hungerIncorporation; assert.equal(get(lifeAccountView(s), 'recovered-food'), null);
});
test('surviving incorporated pool is separate from cumulative conversions, deaths and relocations', () => {
  const s = state();
  recordLifeAccountOutcome(s, event({ sourceSystem: 'incorporation', outcome: 'converted-living', people: 20 }));
  recordLifeAccountOutcome(s, event({ sourceSystem: 'incorporation', eventId: 'support-loss', outcome: 'conversion-death', people: 4 }));
  recordLifeAccountOutcome(s, event({ sourceSystem: 'dominion', outcome: 'destroyed', people: 10 }));
  s.hungerIncorporation = { batches: [{ status: 'supported', count: 9 }, { status: 'suspended', count: 5 }, { status: 'lost', count: 0 }], externalLosses: [{ allocations: [{ batchId: 'b1', people: 2 }] }], jobs: [{ kind: 'evacuate', status: 'complete', count: 5 }, { kind: 'evacuate', status: 'building', count: 9 }] };
  const before = structuredClone(s), v = lifeAccountView(s);
  assert.equal(get(v, 'converted'), 20); assert.equal(get(v, 'converted-current'), 14);
  assert.equal(get(v, 'converted-losses'), 6); assert.equal(get(v, 'converted-moves'), 5);
  assert.equal(get(v, 'losses'), 14); // 4 support deaths + 10 source deaths; component's 2 are already included.
  assert.equal(v.summary.find(m => m.id === 'converted-current').value, 14);
  assert.deepEqual(s, before);
});
