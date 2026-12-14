import test from 'node:test';
import assert from 'node:assert/strict';
import { createHungerIncorporation, hungerIncorporationActionQuote as quote, hungerIncorporationAction as action } from '../src/hunger-incorporation.js';

const nativeAction = kind => `life-incorporation-${kind}`;
const recorder = () => { throw new Error('A preview must never write a life-account outcome.'); };
const api = { recordLifeAccountOutcome: recorder };
const freeze = value => {
  if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); }
  return value;
};
function fixture() {
  const site = (id, neighbor) => ({ id, population: 100, industry: 100, biomass: 10000, health: 1, discovered: true, owned: true, owner: 'cities', administration: 'negotiated', organs: { cortex: 1, feeder: 1 }, neighbors: [neighbor], act: 2 });
  const s = { elapsed: 0, hungerSovereignty: { strategy: 'conversion', government: 'unified' }, sites: [site('city', 'garden'), site('garden', 'city')], stats: { spent: 0, lost: 0, gathered: 0 }, campaign: { act: 2, daughters: [], factions: { cities: { relation: 70, treaty: true } } }, governance: { agreements: [{ kind: 'access', status: 'active', participants: ['player', 'cities'], siteIds: ['city','garden'] }] }, forces: { occupations: [] }, discoveries: ['language'], institutions: { projects: [{ id: 'grid', siteId: 'city', actorId: 'cities', joint: true, status: 'active', arrears: 0, paid: { institution: 20 }, upkeepPaid: 1, uptime: 1 }, { id: 'garden-grid', siteId: 'garden', actorId: 'cities', joint: true, status: 'active', arrears: 0, paid: { institution: 20 }, upkeepPaid: 1, uptime: 1 }] }, evolutionSociety: { households: [] }, settlements: { cohorts: [] }, lifeAccount: { receipts: [] } };
  s.hungerIncorporation = createHungerIncorporation(s);
  return s;
}
const occupy = s => s.forces.occupations.push({ siteId: 'city', actorId: 'player', resistance: 0 });
const decision = s => s.hungerIncorporation.decisions.push({ id: 'decision', siteId: 'city', institutionId: 'grid', count: 10, jobId: null, expiresAt: 300 });
const cohort = s => s.hungerIncorporation.batches.push({ id: 'cohort', siteId: 'city', civicId: 'cities', count: 10, status: 'supported', coercive: false, releasedAt: null, operatingId: null });
const job = s => s.hungerIncorporation.jobs.push({ id: 'job', siteId: 'city', count: 10, kind: 'petition', status: 'building', cost: 20 });
const payloads = {
  petition: { siteId: 'city', institutionId: 'grid', count: 10 },
  incorporate: { siteId: 'city', decisionId: 'decision', count: 10 },
  feed: { siteId: 'city', count: 10, confirm: true },
  evacuate: { batchId: 'cohort', targetId: 'garden' },
  coordinate: { batchId: 'cohort', institutionId: 'grid' },
  cancel: { id: 'job' },
  release: { batchId: 'cohort' },
  'stop-coordinate': { batchId: 'cohort' },
};
function prepare(kind) {
  const s = fixture();
  if (kind === 'incorporate') decision(s);
  if (kind === 'feed') occupy(s);
  if (['evacuate', 'coordinate', 'release', 'stop-coordinate'].includes(kind)) cohort(s);
  if (kind === 'release') s.hungerIncorporation.batches[0].coercive = true;
  if (kind === 'stop-coordinate') s.hungerIncorporation.batches[0].operatingId = 'grid';
  if (kind === 'cancel') job(s);
  return s;
}

for (const [kind, p] of Object.entries(payloads)) test(`${kind} quotation is read-only and returns detached native terms`, () => {
  const s = prepare(kind), before = structuredClone(s);
  let reasonCalls = 0;
  const a = { ...api, authorityReason: () => { reasonCalls++; return ''; }, projectReason: () => '', frontierSpaceReason: () => '' };
  const q = quote(freeze(s), nativeAction(kind), freeze({ ...p }), a);
  assert.equal(q.ok, true, q.message);
  assert.equal(q.reason, ''); assert.equal(q.message, '');
  assert.equal(q.kind, kind); assert.equal(q.siteId, 'city'); assert.equal(q.count, 10);
  assert.equal(q.cost, { petition: 20, incorporate: 100, feed: 80, evacuate: 80, coordinate: 24, cancel: 0, release: 0, 'stop-coordinate': 0 }[kind]);
  assert(reasonCalls > 0);
  assert.deepEqual(s, before);
  assert.deepEqual(structuredClone(q), q);
  assert(Object.values(q).every(v => v === null || ['string', 'number', 'boolean'].includes(typeof v)));
  if (kind === 'incorporate') { assert.equal(q.institutionId, 'grid'); assert.equal(q.decisionId, 'decision'); }
  if (kind === 'feed') { assert.equal(q.processingUnits, 1); assert.equal(q.yield, 250); assert.equal(q.coercive, true); }
  if (kind === 'evacuate') { assert.equal(q.batchId, 'cohort'); assert.equal(q.targetId, 'garden'); }
  q.cost = -1;
  assert.deepEqual(s, before);
});

test('missing state and unrelated action previews never initialize incorporation records', () => {
  const s = fixture(); delete s.hungerIncorporation;
  freeze(s);
  assert.match(quote(s, nativeAction('petition'), payloads.petition, api).reason, /Resolve the current moment/);
  assert.equal(quote(s, 'life-build', {}, api), null);
  assert.equal(Object.hasOwn(s, 'hungerIncorporation'), false);
});

const denials = [
  ['ending', 'petition', s => { s.ending = {}; }, /Resolve the current moment/],
  ['event', 'petition', s => { s.event = {}; }, /Resolve the current moment/],
  ['story decision', 'petition', s => { s.lifeStory = { pending: {} }; }, /Resolve the current moment/],
  ['unknown kind', 'unsupported', () => {}, /supported incorporation action/],
  ['missing site', 'petition', (s, p) => { p.siteId = 'missing'; }, /surviving, discovered local body/],
  ['local command', 'petition', s => { s.sites[0].owned = false; }, /surviving, discovered local body/],
  ['another mind', 'petition', s => { s.sites[0].owner = 'sibling'; }, /Another mind/],
  ['access agreement', 'petition', s => { s.governance.agreements = []; }, /actual local access agreement/],
  ['native authority', 'petition', (s, p, a) => { a.authorityReason = () => 'Native authority unavailable.'; }, /Native authority unavailable/],
  ['job limit', 'petition', s => { s.hungerIncorporation.jobs = Array.from({ length: 256 }, (_, i) => ({ id: `job-${i}`, status: 'cancelled' })); }, /record is full/],
  ['batch limit', 'petition', s => { s.hungerIncorporation.batches = Array.from({ length: 256 }, (_, i) => ({ id: `batch-${i}`, status: 'lost' })); }, /record is full/],
  ['bounded count', 'petition', (s, p) => { p.count = 11; }, /bounded number/],
  ['positive count', 'petition', (s, p) => { p.count = 0; }, /bounded number/],
  ['integral count', 'petition', (s, p) => { p.count = 1.5; }, /bounded number/],
  ['named households', 'petition', s => { s.sites[0].population = 10; s.evolutionSociety.households = [{ siteId: 'city', status: 'home' }]; }, /already reserved/],
  ['passengers', 'petition', s => { s.sites[0].population = 10; s.settlements.cohorts = [{ siteId: 'city', location: 'site', count: 1 }]; }, /already reserved/],
  ['existing cohort reservation', 'petition', s => { s.sites[0].population = 10; cohort(s); }, /already reserved/],
  ['occupation', 'petition', occupy, /refuse public enrollment/],
  ['imposed rule', 'petition', s => { s.sites[0].administration = 'rule'; }, /refuse public enrollment/],
  ['civic relations', 'petition', s => { s.campaign.factions.cities.relation = 19; }, /relations of at least 20/],
  ['actual institution', 'petition', (s, p) => { p.institutionId = 'missing'; }, /paid, maintained institution/],
  ['local institution', 'petition', (s, p) => { p.institutionId = 'garden-grid'; }, /paid, maintained institution/],
  ['institution maintenance', 'petition', s => { s.institutions.projects[0].arrears = 1; }, /paid, maintained institution/],
  ['communication', 'petition', s => { s.discoveries = []; }, /actual communication/],
  ['exact decision count', 'incorporate', (s, p) => { p.count = 9; }, /exact cohort size/],
  ['unused decision', 'incorporate', s => { s.hungerIncorporation.decisions[0].jobId = 'previous'; }, /exact cohort size/],
  ['current decision', 'incorporate', s => { s.elapsed = 301; }, /exact cohort size/],
  ['decision site', 'incorporate', s => { s.hungerIncorporation.decisions[0].siteId = 'garden'; }, /exact cohort size/],
  ['cognition', 'incorporate', s => { s.sites[0].organs.cortex = 0; }, /actual local cognition tissue/],
  ['forced custody authority', 'incorporate', (s, p) => { p.mode = 'forced'; p.confirm = true; }, /Coercion requires/],
  ['forced custody confirmation', 'incorporate', (s, p) => { occupy(s); p.mode = 'forced'; }, /Explicitly confirm/],
  ['feeding confirmation', 'feed', (s, p) => { p.confirm = 'true'; }, /Explicitly confirm/],
  ['feeding strategy', 'feed', s => { s.hungerSovereignty.strategy = 'cultivation'; }, /migratory consumption or total conversion/],
  ['processing anatomy', 'feed', s => { s.sites[0].organs.feeder = 0; }, /actual local feeding tendrils/],
  ['processing capacity', 'feed', (s, p) => { s.sites[0].population = 1000; p.count = 101; }, /actual available population and processing anatomy/],
  ['recorder required', 'petition', (s, p, a) => { delete a.recordLifeAccountOutcome; }, /life-account recording must be available/],
  ['account required', 'petition', s => { delete s.lifeAccount; }, /life-account recording must be available/],
  ['biomass cost', 'petition', s => { s.sites[0].biomass = 19; }, /Keep 20 local biomass/],
  ['native project gate', 'petition', (s, p, a) => { a.projectReason = () => 'Native work budget unavailable.'; }, /Native work budget unavailable/],
  ['native incorporation space', 'incorporate', (s, p, a) => { a.frontierSpaceReason = () => 'Native chamber space unavailable.'; }, /Native chamber space unavailable/],
  ['supported coordination', 'coordinate', s => { s.hungerIncorporation.batches[0].status = 'suspended'; }, /freely agree/],
  ['custody is not consent', 'coordinate', s => { s.hungerIncorporation.batches[0].coercive = true; }, /forced custody grants no operating consent/],
  ['census consistency', 'coordinate', s => { s.sites[0].population = 9; }, /reserved civilian census is inconsistent/],
  ['one-time operating commitment', 'coordinate', s => { s.hungerIncorporation.jobs.push({ kind: 'coordinate', batchId: 'cohort', status: 'complete' }); }, /one-time operating commitment/],
  ['institution already allocated', 'coordinate', s => { s.hungerIncorporation.batches[0].operatingId = 'grid'; }, /already has a cohort allocation/],
  ['real evacuation route', 'evacuate', s => { s.sites[0].neighbors = []; }, /real neighboring terrestrial route/],
  ['local campaign route', 'evacuate', s => { s.sites[1].act = 4; }, /real neighboring terrestrial route/],
  ['receiving freedom', 'evacuate', s => { s.sites[1].administration = 'rule'; }, /free of occupation and imposed rule/],
  ['receiving partner', 'evacuate', s => { s.sites[1].owner = 'other'; }, /cohort’s own partner/],
  ['receiving census', 'evacuate', s => { s.sites[1].population = 1e10; }, /receiving census is full/],
  ['receiving cognition', 'evacuate', s => { s.sites[1].organs.cortex = 0; }, /receiving cognition tissue/],
  ['native receiving space', 'evacuate', (s, p, a) => { a.frontierSpaceReason = () => 'Receiving chamber space unavailable.'; }, /Receiving chamber space unavailable/],
  ['existing physical movement', 'evacuate', s => { s.hungerIncorporation.jobs.push({ kind: 'evacuate', batchId: 'cohort', status: 'building' }); }, /physical movement commitment/],
  ['unfinished cancellation', 'cancel', s => { s.hungerIncorporation.jobs[0].status = 'complete'; }, /unfinished commitment/],
  ['forced release only', 'release', s => { s.hungerIncorporation.batches[0].coercive = false; }, /still held in forced custody/],
  ['release only once', 'release', s => { s.hungerIncorporation.batches[0].releasedAt = 0; }, /still held in forced custody/],
  ['active operating stop', 'stop-coordinate', s => { s.hungerIncorporation.batches[0].operatingId = null; }, /No agreed operating allocation/],
];
for (const [label, kind, change, expected] of denials) test(`quote/native rejection parity: ${label}`, () => {
  const s = prepare(kind), p = { ...payloads[kind] }, a = { ...api };
  change(s, p, a);
  const before = structuredClone(s);
  freeze(s); freeze(p);
  const q = quote(s, nativeAction(kind), p, a);
  assert.equal(q.ok, false); assert.match(q.reason, expected); assert.equal(q.message, q.reason);
  assert.deepEqual(action(s, nativeAction(kind), p, a), { ok: false, message: q.reason });
  assert.deepEqual(s, before);
});

test('native action revalidates current authority rather than trusting an earlier preview', () => {
  const s = fixture(), p = payloads.petition;
  assert.equal(quote(s, nativeAction('petition'), p, api).ok, true);
  s.institutions.projects[0].arrears = 1;
  const before = structuredClone(s);
  freeze(s);
  assert.match(action(s, nativeAction('petition'), p, api).message, /paid, maintained institution/);
  assert.deepEqual(s, before);
});

for (const kind of ['cancel', 'release', 'stop-coordinate']) test(`${kind} preview retains native authority checks`, () => {
  const s = freeze(prepare(kind));
  const a = { authorityReason: () => 'Native authority unavailable.' };
  const q = quote(s, nativeAction(kind), payloads[kind], a);
  assert.equal(q.reason, 'Native authority unavailable.');
  assert.deepEqual(action(s, nativeAction(kind), payloads[kind], a), { ok: false, message: q.reason });
});

test('native project and frontier providers receive the exact quoted commitment', () => {
  for (const kind of ['petition', 'incorporate', 'feed', 'evacuate', 'coordinate']) {
    const s = freeze(prepare(kind)), project = [], space = [];
    const q = quote(s, nativeAction(kind), payloads[kind], {
      ...api,
      projectReason: (source, cost, site, attention) => { assert.equal(source, s); project.push([cost, site.id, attention]); return ''; },
      frontierSpaceReason: (source, site, count) => { assert.equal(source, s); space.push([site.id, count]); return ''; },
    });
    assert.equal(q.ok, true, q.reason);
    assert.deepEqual(project, [[q.cost, q.siteId, q.attention]]);
    assert.deepEqual(space, kind === 'incorporate' ? [['city', 10]] : kind === 'evacuate' ? [['garden', 10]] : []);
  }
});


test('a live captive processor blocks reciprocal civilian feeding without reserving people or spending stock',()=>{
 const s=prepare('feed'),before=structuredClone(s),busy={...api,swarmRaidWork:()=>[{siteId:'city'}]};
 for(const operation of ['life-incorporation-feed','life-incorporation-feed-series']){
  const q=quote(s,operation,payloads.feed,busy);assert.equal(q.ok,false);assert.match(q.reason,/committed to a captive cohort/);
  const r=action(s,operation,payloads.feed,busy);assert.equal(r.ok,false);assert.deepEqual(s,before);
 }
 assert.equal(quote(s,'life-incorporation-feed',payloads.feed,{...api,swarmRaidWork:()=>[{siteId:'garden'}]}).ok,true);
 assert.equal(quote(s,'life-incorporation-feed',payloads.feed,{...api,swarmRaidWork:()=>[]}).ok,true);
});
