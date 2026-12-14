import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/engine.js';
import { ORGANS } from '../src/content.js';
import { LATE_ORGANS } from '../src/late-content.js';
import { DEFAULT_WORK_ORDER } from '../src/coordination.js';
import { createDistributedBody, restoreDistributedBody, distributedBodyRoles, distributedBodyEffects,
  distributedBodySource, distributedBodyOperatingCount, distributedBodyMaintenanceCount,
  distributedBodyOperationalSite, distributedBodyOrganBusy, distributedBodySleepCandidate,
  distributedBodyPreflight, distributedBodyAction, distributedBodyWork, distributedBodyWorkReason,
  distributedBodyTick, distributedBodyInstinctPlan, distributedBodyWorkOrder, distributedBodyView,
  distributedBodyHeldMaterial, distributedBodyMaterial, distributedBodyLoseSite, distributedBodyAllowance } from '../src/distributed-body.js';

const all = [...ORGANS, ...LATE_ORGANS], at = (s, id = 'hollow') => s.sites.find(t => t.id === id);
function life() { const s = createGame(); s.event = null; s.distributedBody = createDistributedBody(); at(s).biomass = 2000; at(s).reserve = 40; return s; }
function install(s, counts, siteId = 'hollow') { const t = at(s, siteId); for (const [id, n] of Object.entries(counts)) { t.organs[id] = n; t.organCosts[id] = Array(n).fill(all.find(o => o.id === id).cost); } }
const api = { attention: () => 20, usedAttention: () => 0, distributedBodySleepReason: () => '',
  distributedBodyImpact: (s, proposal) => { const candidate = distributedBodySleepCandidate(s, proposal); const rate = x => {
    const t = at(x, proposal.siteId), supply = t.baseEnergy + all.reduce((n, o) => n + (o.supply || 0) * distributedBodyOperatingCount(x, t, o.id), 0),
      maintenance = 1 + all.reduce((n, o) => n + o.energy * distributedBodyMaintenanceCount(x, t, o.id), 0);
    return { maintenanceFactor: Math.min(1, supply / maintenance), service: 1 };
  }; return { before: rate(s), after: rate(candidate) }; } };
function act(s, action, payload = {}, hooks = api) { const r = distributedBodyAction(s, action, { siteId: 'hollow', ...payload }, hooks); assert.equal(r?.ok, true, r?.message); return r; }
function tick(s, dt, rate = 1, hooks = api) { s.elapsed += dt; distributedBodyTick(s, { distributedBodyRates: Object.fromEntries(distributedBodyWork(s).map(j => [j.id, { rate }])) }, dt, hooks); }
function native(s) { return restoreDistributedBody(structuredClone(s.distributedBody), s); }
function sleep(s, organId, amount = 1) { act(s, 'body-sleep', { organId, amount }); }
function tune(s, profileId) { act(s, 'body-appetite', { profileId }); const j = distributedBodyWork(s)[0]; tick(s, j.duration); return j; }
function config(kind = 'seasonal', changes = {}) { return { siteId: 'hollow', kind, organId: kind === 'care' ? null : kind === 'vigilance' ? 'shell' : 'feeder', enabled: true, reserve: 100, sleepBelow: 100, wakeAbove: 300, budget: 200, maxRuns: 5, ...changes }; }

test('legacy state adds no free organs, arrangements, automatic orders or history', () => {
  const s = life(); assert.deepEqual(restoreDistributedBody(undefined, s), createDistributedBody());
  assert.deepEqual(distributedBodyEffects(s, 'hollow'), { gatherMultiplier: 1, maintenance: 0 });
  assert.equal(distributedBodyHeldMaterial(s), 0); assert.deepEqual(native(s), s.distributedBody);
});
test('roles read actual installed organs and existing paid layouts, never plans or cargo', () => {
  const s = life(); install(s, { feeder: 2, cortex: 1, shell: 1 });
  s.projects.push({ kind: 'build', siteId: 'hollow', target: 'canopy_organ' });
  s.mobility.cargo.push({ organId: 'mobile_nursery', capital: 340 });
  s.lifeBody.layouts.push({ id: 'paid', siteId: 'hollow', specializationId: 'sun-fan', cost: 64 });
  const rows = distributedBodyRoles(s, 'hollow'); assert.deepEqual(rows.map(r => r.id), ['feeding', 'defensive', 'thinking']);
  assert.equal(rows[0].active, 2); assert.equal(rows[0].arrangements[0].paid, 64);
  const effects = distributedBodyEffects(s, 'hollow'); assert.equal(effects.gatherMultiplier, 1, 'a role label creates no free class bonus');
});
test('sleep retains paid capital and physical counts, stops output count, keeps preservation energy', () => {
  const s = life(); install(s, { feeder: 2, cortex: 1, shell: 1 }); const organs = structuredClone(at(s).organs), capital = structuredClone(at(s).organCosts), stock = at(s).biomass;
  sleep(s, 'feeder'); assert.deepEqual(at(s).organs, organs); assert.deepEqual(at(s).organCosts, capital);
  assert.equal(distributedBodyOperatingCount(s, 'hollow', 'feeder'), 1);
  assert.equal(distributedBodyMaintenanceCount(s, 'hollow', 'feeder'), 1.15);
  assert.equal(distributedBodyOperationalSite(s, 'hollow').organs.feeder, 1);
  assert.equal(distributedBodyOrganBusy(s, 'hollow', 'feeder'), true);
  assert.equal(at(s).biomass, stock - 1); assert.equal(s.stats.lost, 1); assert.deepEqual(native(s), s.distributedBody);
});
test('waking pays locally and supplies nothing until allocated work actually completes', () => {
  const s = life(); install(s, { shell: 1 }); sleep(s, 'shell'); const before = at(s).biomass;
  act(s, 'body-wake', { organId: 'shell' }); const j = distributedBodyWork(s)[0]; assert.ok(j.cost > 0 && j.duration > 0);
  assert.equal(at(s).biomass, before - j.cost); assert.equal(distributedBodyHeldMaterial(s), j.cost);
  tick(s, 10, 0); assert.equal(j.progress, 0); assert.equal(distributedBodyOperatingCount(s, 'hollow', 'shell'), 0);
  tick(s, 10, .5); assert.equal(j.progress, 5); assert.deepEqual(native(s), s.distributedBody);
  tick(s, j.duration - 5); assert.equal(j.status, 'completed'); assert.equal(distributedBodyOperatingCount(s, 'hollow', 'shell'), 1);
  assert.equal(distributedBodyHeldMaterial(s), 0); assert.equal(s.distributedBody.sleepers.length, 0); assert.deepEqual(native(s), s.distributedBody);
});
test('duplicate sleep/wake/cancel cannot duplicate organs, payment or refunds', () => {
  const s = life(); install(s, { feeder: 1 }); sleep(s, 'feeder'); let old = structuredClone(s);
  assert.equal(distributedBodyAction(s, 'body-sleep', { organId: 'feeder' }, api).ok, false); assert.deepEqual(s, old);
  act(s, 'body-wake', { organId: 'feeder' }); const j = distributedBodyWork(s)[0]; old = structuredClone(s);
  assert.equal(distributedBodyAction(s, 'body-wake', { organId: 'feeder' }, api).ok, false); assert.deepEqual(s, old);
  tick(s, j.duration / 4); const before = at(s).biomass; act(s, 'body-work-cancel', { id: j.id });
  assert.equal(at(s).biomass, before + j.cost * .75); assert.equal(distributedBodyOperatingCount(s, 'hollow', 'feeder'), 0);
  old = structuredClone(s); assert.equal(distributedBodyAction(s, 'body-work-cancel', { id: j.id }, api).ok, false); assert.deepEqual(s, old); assert.deepEqual(native(s), s.distributedBody);
});
test('sleep cannot remove continuity hearts or vessel anatomy', () => {
  const s = life(); install(s, { heart: 1, stellar_heart: 1, ark: 1 });
  for (const organId of ['heart', 'stellar_heart', 'ark']) { const old = structuredClone(s); assert.equal(distributedBodyAction(s, 'body-sleep', { organId }, api).ok, false); assert.deepEqual(s, old); }
});
test('sleep forecast and preview are pure, and missing native coverage fails closed', () => {
  const s = life(); install(s, { feeder: 1 }); const old = structuredClone(s);
  const q = distributedBodyPreflight(s, 'body-sleep', { organId: 'feeder' }, api); assert.equal(q.ok, true); assert.deepEqual(s, old);
  const candidate = distributedBodySleepCandidate(s, { siteId: 'hollow', organId: 'feeder' }); assert.equal(distributedBodyOperatingCount(candidate, 'hollow', 'feeder'), 0); assert.deepEqual(s, old);
  assert.equal(distributedBodyPreflight(s, 'body-sleep', { organId: 'feeder' }, {}).ok, false);
  assert.equal(distributedBodyPreflight(s, 'body-sleep', { organId: 'feeder' }, { ...api, distributedBodyImpact: () => ({ before: {}, after: {} }) }).ok, false);
});
test('sleep does not worsen maintenance or promised service, and gives lawful exit routes', () => {
  const s = life(); install(s, { collector: 1, cortex: 7 });
  const q = distributedBodyPreflight(s, 'body-sleep', { organId: 'collector' }, api); assert.equal(q.ok, false); assert.match(q.reason, /maintenance/);
  install(s, { nursery: 1 }); s.hungerIncorporation.batches.push({ siteId: 'hollow', status: 'supported', count: 5 });
  const residents = distributedBodyPreflight(s, 'body-sleep', { organId: 'nursery' }, api); assert.equal(residents.ok, false); assert.match(residents.reason, /evacuate or resettle/);
  install(s, { conduit: 1 }); s.governance.agreements.push({ id: 'water', kind: 'water-service', status: 'active', siteIds: ['hollow'], participants: ['player', 'cities'], rights: {} });
  const promises = distributedBodyPreflight(s, 'body-sleep', { organId: 'conduit' }, api); assert.equal(promises.ok, false); assert.match(promises.reason, /withdraw that promise/);
  s.governance.agreements[0].status = 'terminated'; assert.equal(distributedBodyPreflight(s, 'body-sleep', { organId: 'conduit' }, api).ok, true);
  const poor = { ...api, distributedBodyImpact: () => ({ before: { maintenanceFactor: 1, service: 1 }, after: { maintenanceFactor: 1, service: .6 } }) };
  assert.match(distributedBodyPreflight(s, 'body-sleep', { organId: 'conduit' }, poor).reason, /promised service/);
});
test('foreign and daughter command, conflicting native work and direct decisions refuse atomically', () => {
  for (const change of [s => at(s).owner = 'sibling', s => s.campaign.daughters.push({ id: 'd', name: 'Ash', status: 'independent', holdings: ['hollow'] }), s => s.event = { id: 'choice' }, s => s.projects.push({ kind: 'molt', siteId: 'hollow' }), s => at(s).biomass = 0]) {
    const s = life(); install(s, { feeder: 1 }); change(s); const old = structuredClone(s);
    assert.equal(distributedBodyAction(s, 'body-sleep', { organId: 'feeder' }, api).ok, false); assert.deepEqual(s, old);
  }
});
test('paid fictional appetites change bounded actual-organ throughput and upkeep, never the source', () => {
  const s = life(); install(s, { feeder: 2 }); const source = at(s).feedstock, original = structuredClone(at(s).organs), before = at(s).biomass;
  act(s, 'body-appetite', { profileId: 'softfall' }); const j = distributedBodyWork(s)[0]; assert.equal(at(s).biomass, before - j.cost);
  assert.equal(distributedBodyEffects(s, 'hollow').gatherMultiplier, 1); tick(s, j.duration);
  assert.equal(distributedBodySource(s, 'hollow').id, 'softfall'); assert.equal(distributedBodyEffects(s, 'hollow').gatherMultiplier, 1.3);
  assert.ok(distributedBodyEffects(s, 'hollow').maintenance > 0); assert.equal(at(s).feedstock, source); assert.deepEqual(at(s).organs, original);
  at(s).trait = 'mineral industrial ground'; assert.equal(distributedBodyEffects(s, 'hollow').gatherMultiplier, .65);
  assert.equal(distributedBodyHeldMaterial(s), j.cost); assert.deepEqual(native(s), s.distributedBody);
});
test('appetite bonuses affect only the matching fraction of installed feeding capacity', () => {
  const s = life(); install(s, { feeder: 2, extractor: 1, collector: 4 }); tune(s, 'softfall');
  assert.ok(Math.abs(distributedBodyEffects(s, 'hollow').gatherMultiplier - (1 + .3 * 1.1 / 5.1)) < 1e-9);
  sleep(s, 'feeder', 2); assert.deepEqual(distributedBodyEffects(s, 'hollow'), { gatherMultiplier: 1, maintenance: 0 });
});
test('replacement processing is funded, old benefits stop during work, capital is retired once', () => {
  const s = life(); install(s, { feeder: 1 }); tune(s, 'softfall'); const oldCost = s.distributedBody.profiles[0].cost;
  act(s, 'body-appetite', { profileId: 'generalist' }); const j = distributedBodyWork(s)[0]; assert.equal(distributedBodyEffects(s, 'hollow').gatherMultiplier, 1);
  const lost = s.stats.lost; tick(s, j.duration); assert.equal(s.stats.lost, lost + oldCost); assert.equal(s.distributedBody.profiles.length, 1);
  assert.deepEqual(distributedBodyEffects(s, 'hollow'), { gatherMultiplier: 1, maintenance: 0 }); assert.deepEqual(native(s), s.distributedBody);
});
test('lost anatomy loses its jobs and processing capital without free resurrection or repeat loss', () => {
  const s = life(); install(s, { feeder: 1 }); tune(s, 'softfall'); sleep(s, 'feeder'); act(s, 'body-wake', { organId: 'feeder' });
  const held = distributedBodyHeldMaterial(s), lost = s.stats.lost; at(s).ruined = true; at(s).owned = false; install(s, { feeder: 0 });
  tick(s, 1); assert.equal(distributedBodyHeldMaterial(s), 0); assert.equal(s.stats.lost, lost + held); assert.equal(s.distributedBody.sleepers.length, 0); assert.equal(at(s).organs.feeder, 0);
  tick(s, 1); assert.equal(s.stats.lost, lost + held); assert.deepEqual(native(s), s.distributedBody);
});
test('a change of command pauses paid work and preserves its original local ownership', () => {
  const s = life(); install(s, { feeder: 1 }); sleep(s, 'feeder'); act(s, 'body-wake', { organId: 'feeder' }); const j = distributedBodyWork(s)[0];
  s.campaign.daughters.push({ id: 'd', name: 'Ash', status: 'independent', holdings: ['hollow'] });
  assert.match(distributedBodyWorkReason(s, j, api), /Another mind/); tick(s, 10); assert.equal(j.progress, 0); assert.equal(distributedBodyOperatingCount(s, 'hollow', 'feeder'), 0);
});
test('care instinct changes local allocation, requires working thought and charges real upkeep', () => {
  const s = life(); install(s, { cortex: 1 }); act(s, 'body-instinct', config('care'));
  assert.deepEqual(distributedBodyWorkOrder(s, 'hollow', DEFAULT_WORK_ORDER).slice(0, 2), ['agreements', 'gathering']);
  assert.equal(distributedBodyEffects(s, 'hollow').maintenance, .25);
  sleep(s, 'cortex'); assert.deepEqual(distributedBodyWorkOrder(s, 'hollow', DEFAULT_WORK_ORDER), DEFAULT_WORK_ORDER); assert.equal(distributedBodyEffects(s, 'hollow').maintenance, 0);
  assert.equal(distributedBodyInstinctPlan(s, 'hollow', api).status, 'blocked');
});
test('seasonal instinct previews actual bounded sleep and wake actions with hysteresis', () => {
  const s = life(); install(s, { cortex: 1, feeder: 1 }); act(s, 'body-instinct', config()); at(s).feedstock = 90;
  const old = structuredClone(s), preview = distributedBodyInstinctPlan(s, 'hollow', api); assert.equal(preview.action, 'body-sleep'); assert.deepEqual(s, old);
  tick(s, 5); const i = s.distributedBody.instincts[0]; assert.equal(i.runs, 1); assert.equal(i.spent, preview.cost); assert.equal(distributedBodyOperatingCount(s, 'hollow', 'feeder'), 0);
  at(s).feedstock = 200; tick(s, 5); assert.equal(i.runs, 1);
  at(s).feedstock = 350; assert.equal(distributedBodyInstinctPlan(s, 'hollow', api).action, 'body-wake'); tick(s, 5); assert.equal(i.runs, 2); assert.equal(distributedBodyWork(s).length, 1);
  assert.equal(distributedBodyOperatingCount(s, 'hollow', 'feeder'), 0); assert.deepEqual(native(s), s.distributedBody);
});
test('instincts never cross run limits, spending bounds, current reserves or delegated authority', () => {
  for (const changes of [{ maxRuns: 1 }, { budget: 0 }, { reserve: 2000 }]) {
    const s = life(); install(s, { cortex: 1, feeder: 2 }); act(s, 'body-instinct', config('seasonal', changes)); at(s).feedstock = 0;
    tick(s, 5); tick(s, 5); assert.ok(s.distributedBody.instincts[0].runs <= (changes.maxRuns || 0));
  }
  const s = life(); install(s, { cortex: 1, feeder: 1 }); act(s, 'body-instinct', config()); at(s).feedstock = 0; at(s).reserve = at(s).biomass;
  assert.equal(distributedBodyInstinctPlan(s, 'hollow', api).status, 'blocked');
  at(s).reserve = 0; s.campaign.daughters.push({ id: 'd', name: 'Ash', status: 'independent', holdings: ['hollow'] }); const stock = at(s).biomass; tick(s, 5);
  assert.equal(at(s).biomass, stock); assert.equal(s.distributedBody.instincts[0].runs, 0);
});
test('vigilance sees only explicitly observed threats and cannot create instant defense', () => {
  const s = life(); install(s, { cortex: 1, shell: 1 }); sleep(s, 'shell'); act(s, 'body-instinct', config('vigilance'));
  assert.equal(distributedBodyInstinctPlan(s, 'hollow', api).status, 'waiting');
  const observed = { ...api, distributedBodyThreat: () => true }; assert.equal(distributedBodyInstinctPlan(s, 'hollow', observed).action, 'body-wake');
  tick(s, 5, 1, observed); assert.equal(distributedBodyOperatingCount(s, 'hollow', 'shell'), 0); assert.equal(distributedBodyWork(s).length, 1);
  act(s, 'body-instinct-disable'); assert.equal(s.distributedBody.instincts[0].enabled, false); assert.equal(distributedBodyWork(s).length, 1);
});
test('ordinary view and effect reads never invoke expensive native sleep forecasts', () => {
  const s = life(); install(s, { feeder: 2, cortex: 1 }); act(s, 'body-instinct', config()); const old = structuredClone(s);
  const hooks = { ...api, distributedBodyImpact: () => { throw new Error('A render must not preview the full forecast.'); } };
  assert.ok(distributedBodyView(s, hooks)); assert.equal(distributedBodyEffects(s, 'hollow').gatherMultiplier, 1); assert.deepEqual(s, old);
});
test('strict restore rejects forged counts, fake costs, invalid bounds and extra mutable stores', () => {
  const s = life(); install(s, { feeder: 2, cortex: 1 }); tune(s, 'softfall'); sleep(s, 'feeder'); act(s, 'body-wake', { organId: 'feeder' }); act(s, 'body-instinct', config());
  for (const change of [r => r.foodStock = 10, r => r.sleepers[0].amount = 3, r => r.sleepers[0].organId = 'heart', r => r.jobs.at(-1).cost = 0,
    r => r.profiles[0].cost = 1, r => r.jobs.at(-1).progress = -1, r => r.instincts[0].windowSpent = 201, r => r.instincts[0].wakeAbove = 50,
    r => r.sleepers.push(structuredClone(r.sleepers[0])), r => r.jobs.at(-1).finishedAt = 0, r => r.jobs.at(-1).id = 'distributed-999']) {
    const raw = structuredClone(s.distributedBody); change(raw); assert.throws(() => restoreDistributedBody(raw, s), /malformed/);
  }
  assert.deepEqual(native(s), s.distributedBody);
});

test('direct destruction cleanup is duplicate-safe even after the life ends', () => {
  const s = life(); install(s, { feeder: 1, cortex: 1 }); tune(s, 'softfall'); sleep(s, 'feeder'); act(s, 'body-wake', { organId: 'feeder' }); act(s, 'body-instinct', config());
  const material = distributedBodyMaterial(s); assert.ok(material.capital > 0 && material.work > 0);
  const lost = s.stats.lost, physical = structuredClone(at(s).organCosts); s.ending = { kind: 'extinction' }; at(s).owned = false; at(s).ruined = true;
  assert.equal(distributedBodyLoseSite(s, 'hollow'), material.capital + material.work);
  assert.equal(s.stats.lost, lost + material.capital + material.work); assert.deepEqual(at(s).organCosts, physical);
  assert.equal(s.distributedBody.instincts[0].enabled, false); assert.equal(s.distributedBody.sleepers.length, 0); assert.equal(distributedBodyHeldMaterial(s), 0);
  assert.equal(distributedBodyLoseSite(s, 'hollow'), 0); assert.deepEqual(native(s), s.distributedBody);
});

test('last supporting cognition protects living and incoming people but permits real transfer', () => {
  for (const setup of [s => s.hungerIncorporation.batches.push({ siteId: 'hollow', status: 'supported' }),
    s => s.hungerMinds.people.push({ siteId: 'hollow', status: 'active' }),
    s => s.hungerIncorporation.jobs.push({ targetId: 'hollow', siteId: 'marsh', kind: 'evacuate', status: 'building' })]) {
    const s = life(); install(s, { cortex: 1 }); setup(s);
    const q = distributedBodyPreflight(s, 'body-sleep', { organId: 'cortex' }, api); assert.equal(q.ok, false); assert.match(q.reason, /Living or incoming residents/);
    install(s, { deepcortex: 1 }); assert.equal(distributedBodyPreflight(s, 'body-sleep', { organId: 'cortex' }, api).ok, true);
  }
});

test('explicit native owner audit can reject unsupported sleeping anatomy', () => {
  const s = life(); install(s, { conduit: 1 });
  const q = distributedBodyPreflight(s, 'body-sleep', { organId: 'conduit' }, { ...api, distributedBodySleepReason: () => 'This route owner is not integrated yet.' });
  assert.equal(q.ok, false); assert.match(q.reason, /route owner/); assert.equal(s.distributedBody.sleepers.length, 0);
});

test('native forecast can distinguish no service demand from an actual support promise', () => {
  const s = life(); install(s, { collector: 1 });
  const impact = { before: { maintenanceFactor: 1, service: 1 }, after: { maintenanceFactor: 1, service: .2 } };
  assert.equal(distributedBodyPreflight(s, 'body-sleep', { organId: 'collector' }, { ...api, distributedBodyImpact: () => impact }).ok, false);
  assert.equal(distributedBodyPreflight(s, 'body-sleep', { organId: 'collector' }, { ...api, distributedBodyImpact: () => ({ ...impact, serviceRequired: false }) }).ok, true);
  assert.equal(distributedBodyPreflight(s, 'body-sleep', { organId: 'collector' }, { ...api, distributedBodyImpact: () => ({ ...impact, serviceRequired: true }) }).ok, false);
});

test('native restoration can enforce its exact audited operational-owner scope', () => {
  const s = life(); install(s, { feeder: 1 }); sleep(s, 'feeder');
  assert.throws(() => restoreDistributedBody(s.distributedBody, s, { distributedBodyRestoreReason: () => 'This organ has no native operational coverage.' }), /malformed/);
  assert.deepEqual(restoreDistributedBody(s.distributedBody, s, { distributedBodyRestoreReason: () => '' }), s.distributedBody);
});

test('recurring windows renew bounded permission while lifetime totals and real debits accumulate', () => {
  const s = life(); install(s, { cortex: 1, feeder: 2 }); at(s).feedstock = 0;
  act(s, 'body-instinct', config('seasonal', { allowanceMode: 'recurring', windowSeconds: 60, maxRuns: 1, budget: 1 }));
  const before = at(s).biomass; tick(s, 5); const i = s.distributedBody.instincts[0];
  assert.equal(i.runs, 1); assert.equal(i.spent, 1); assert.equal(i.windowRuns, 1); assert.equal(i.windowSpent, 1);
  tick(s, 54); assert.equal(i.runs, 1); assert.equal(distributedBodyInstinctPlan(s, 'hollow', api).status, 'limited');
  tick(s, 1); assert.equal(i.runs, 2); assert.equal(i.spent, 2); assert.equal(i.windowRuns, 1); assert.equal(i.windowSpent, 1); assert.equal(i.renewals, 1);
  assert.equal(at(s).biomass, before - 2); assert.equal(s.distributedBody.sleepers[0].amount, 2); assert.deepEqual(native(s), s.distributedBody);
});

test('expired-window preview is pure and skipped windows never bank allowance or replay actions', () => {
  const s = life(); install(s, { cortex: 1, feeder: 5 }); at(s).feedstock = 0;
  act(s, 'body-instinct', config('seasonal', { allowanceMode: 'recurring', windowSeconds: 60, maxRuns: 1, budget: 1 })); tick(s, 5);
  s.elapsed = 665; const old = structuredClone(s), plan = distributedBodyInstinctPlan(s, 'hollow', api);
  assert.equal(plan.action, 'body-sleep'); assert.equal(plan.allowance.remainingBudget, 1); assert.equal(plan.allowance.remainingRuns, 1); assert.deepEqual(s, old);
  tick(s, 5); const i = s.distributedBody.instincts[0]; assert.equal(i.runs, 2); assert.equal(i.renewals, 11); assert.equal(i.windowStartedAt, 660);
  assert.equal(s.distributedBody.history.filter(h => h.kind === 'allowance').length, 1); assert.equal(at(s).biomass, old.sites[0].biomass - 1); assert.deepEqual(native(s), s.distributedBody);
});

test('renewed spending can fund real waking but never grants free tissue or advance readiness', () => {
  const s = life(); install(s, { cortex: 1, feeder: 1 }); at(s).feedstock = 0;
  act(s, 'body-instinct', config('seasonal', { allowanceMode: 'recurring', windowSeconds: 60, maxRuns: 3, budget: 4 }));
  const before = at(s).biomass; tick(s, 5); at(s).feedstock = 400; tick(s, 5);
  assert.equal(distributedBodyWork(s).length, 0); assert.equal(distributedBodyInstinctPlan(s, 'hollow', api).status, 'limited');
  tick(s, 50); const i = s.distributedBody.instincts[0]; assert.equal(i.spent, 5); assert.equal(i.windowSpent, 4);
  assert.equal(at(s).biomass, before - 5); assert.equal(distributedBodyOperatingCount(s, 'hollow', 'feeder'), 0); assert.equal(distributedBodyWork(s).length, 1);
  assert.deepEqual(native(s), s.distributedBody);
});

test('renewal respects current local floors, missing material and independent owners', () => {
  const s = life(); install(s, { cortex: 1, feeder: 3 }); at(s).feedstock = 0;
  act(s, 'body-instinct', config('seasonal', { allowanceMode: 'recurring', windowSeconds: 60, maxRuns: 1, budget: 1 })); tick(s, 5);
  at(s).biomass = 100; tick(s, 55); const i = s.distributedBody.instincts[0];
  assert.equal(i.runs, 1); assert.equal(i.windowRuns, 0); assert.equal(i.windowSpent, 0); assert.equal(i.status, 'blocked'); assert.equal(at(s).biomass, 100);
  at(s).biomass = 2000; at(s).reserve = 2000; tick(s, 60); assert.equal(i.runs, 1); assert.equal(at(s).biomass, 2000);
  at(s).reserve = 0; s.campaign.daughters.push({ id: 'd', name: 'Ash', status: 'independent', holdings: ['hollow'] }); tick(s, 60);
  assert.equal(i.runs, 1); assert.equal(at(s).biomass, 2000); assert.match(i.reason, /Another mind/);
});

test('old payloads and version-one policies remain one-off with the exact used allowance', () => {
  const s = life(); install(s, { cortex: 1, feeder: 2 }); at(s).feedstock = 0;
  act(s, 'body-instinct', config('seasonal', { maxRuns: 1, budget: 1 })); tick(s, 5);
  assert.equal(s.distributedBody.instincts[0].allowanceMode, 'once');
  const legacy = structuredClone(s.distributedBody); legacy.version = 1; legacy.history = legacy.history.filter(h => h.kind !== 'instinct-config');
  for (const key of ['allowanceMode', 'windowSeconds', 'windowStartedAt', 'windowRuns', 'windowSpent', 'renewals']) delete legacy.instincts[0][key];
  const original = structuredClone(legacy.instincts[0]); s.distributedBody = restoreDistributedBody(legacy, s); const i = s.distributedBody.instincts[0];
  for (const [key, value] of Object.entries(original)) assert.deepEqual(i[key], value);
  assert.equal(i.windowRuns, original.runs); assert.equal(i.windowSpent, original.spent); assert.equal(i.allowanceMode, 'once');
  const stock = at(s).biomass; tick(s, 600); assert.equal(i.runs, 1); assert.equal(i.renewals, 0); assert.equal(at(s).biomass, stock);
  assert.equal(distributedBodyAllowance(s, 'hollow').nextRenewalAt, null); assert.deepEqual(native(s), s.distributedBody);
});

test('explicit reconfiguration grants only a fresh allowance and keeps cumulative local history', () => {
  const s = life(); install(s, { cortex: 1, feeder: 2 }); at(s).feedstock = 0;
  act(s, 'body-instinct', config('seasonal', { maxRuns: 1, budget: 1 })); tick(s, 5); const before = at(s).biomass;
  act(s, 'body-instinct', config('seasonal', { allowanceMode: 'recurring', windowSeconds: 120, maxRuns: 1, budget: 1 })); const i = s.distributedBody.instincts[0];
  assert.equal(at(s).biomass, before); assert.equal(i.runs, 1); assert.equal(i.spent, 1); assert.equal(i.windowRuns, 0); assert.equal(i.windowSpent, 0);
  assert.equal(s.distributedBody.history.filter(h => h.kind === 'instinct').length, 1);
  tick(s, 5); assert.equal(i.runs, 2); assert.equal(i.spent, 2); assert.equal(i.windowRuns, 1); assert.equal(i.windowSpent, 1); assert.deepEqual(native(s), s.distributedBody);
});

test('recurring migration and bounds reject implicit renewal, forged usage and invalid duration', () => {
  const s = life(); install(s, { cortex: 1 });
  for (const changes of [{ allowanceMode: 'recurring' }, { allowanceMode: 'recurring', windowSeconds: 59 }, { allowanceMode: 'recurring', windowSeconds: 86401 }, { allowanceMode: 'recurring', windowSeconds: 60.5 }, { allowanceMode: 'once', windowSeconds: 60 }, { windowSeconds: 60 }, { allowanceMode: 'always' }]) {
    const old = structuredClone(s); const result = distributedBodyAction(s, 'body-instinct', config('seasonal', changes), api); assert.equal(result.ok, false); assert.deepEqual(s, old);
  }
  act(s, 'body-instinct', config('seasonal', { allowanceMode: 'recurring', windowSeconds: 60 }));
  for (const change of [r => r.instincts[0].windowSpent = 1, r => r.instincts[0].windowRuns = 1, r => r.instincts[0].windowStartedAt = 1,
    r => r.instincts[0].windowSeconds = 0, r => r.instincts[0].renewals = -.5, r => delete r.instincts[0].windowSpent, r => r.version = 1]) {
    const raw = structuredClone(s.distributedBody); change(raw); assert.throws(() => restoreDistributedBody(raw, s), /malformed/);
  }
});

test('view separates current-window limits from lifetime totals and explains all appetite labels', () => {
  const s = life(); install(s, { cortex: 1, feeder: 2 }); at(s).feedstock = 0;
  act(s, 'body-instinct', config('seasonal', { allowanceMode: 'recurring', windowSeconds: 60, maxRuns: 1, budget: 1 })); tick(s, 5); tick(s, 55);
  const v = distributedBodyView(s, api); assert.equal(v.instinct.allowance.windowSpent, 1); assert.equal(v.instinct.allowance.cumulativeSpent, 2);
  assert.equal(v.instinct.allowance.windowRuns, 1); assert.equal(v.instinct.allowance.cumulativeRuns, 2); assert.equal(v.instinct.allowance.nextRenewalAt, 120);
  assert.deepEqual(v.allowanceModes.map(a => a.id), ['once', 'recurring']); assert.deepEqual(v.windowLimits, { minimum: 60, maximum: 86400, default: 300 });
  assert.match(v.appetites.find(a => a.id === 'softfall').name, /living organic matter/); assert.match(v.appetites.find(a => a.id === 'stonegrain').name, /mineral-rich ground/); assert.match(v.appetites.find(a => a.id === 'aftermath').name, /dead organic matter/);
});
