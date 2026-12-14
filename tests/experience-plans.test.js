import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createGame, act, getView } from '../src/engine.js';
import { createExperiencePlans, restoreExperiencePlans, experiencePlansAction, experiencePlansTick, experiencePlansView, EXPERIENCE_PLAN_GOALS } from '../src/experience-plans.js';
import { experiencePlansPanel } from '../src/experience-plans-ui.js';
import { createAccessAgreement } from '../src/governance.js';
import { anatomy, mobileBody, run } from './helpers/mobility-fixture.js';
const at = (s, id = 'hollow') => s.sites.find(site => site.id === id);
const api = { command: act, home: s => s.sites.find(site => site.owned && site.core) || s.sites.find(site => site.owned && site.organs.heart) };
function fresh() { const s = createGame(); s.experiencePlans = createExperiencePlans(s); at(s).biomass = 3000; s.flags.encounter = true; s.actors.directorate.defeated = true; return s; }
function action(s, kind, p = {}) { return experiencePlansAction(s, `life-plan-${kind}`, p, api); }
function create(s, p = {}) { const result = action(s, 'create', { goalId: 'shore', layoutId: 'compact', siteId: 'hollow', researchSiteId: 'hollow', vesselId: null, budget: 1000, reserve: 40, researchReserve: 40, provision: 0, ...p }); assert.equal(result.ok, true, result.message); return s.experiencePlans.plans.at(-1); }
function approve(s, p) { const result = action(s, 'approve', { id: p.id }); assert.equal(result.ok, true, result.message); }
function tick(s, dt = 5, f = null, commands = api) { experiencePlansTick(s, f || getView(s, { includePlanning: false }), dt, commands); }
function finish(s, p) { for (let i = 0; i < 40 && p.status === 'active'; i++) { tick(s); const j = s.projects[0]; if (j) run(s, j.duration + 4); } return p; }
function roundtrip(s) { assert.deepEqual(restoreExperiencePlans(JSON.parse(JSON.stringify(s.experiencePlans)), s), s.experiencePlans); }

test('three goals offer explicit layouts; fresh and legacy lives have no approvals or earned history', () => {
  const s = fresh(), before = structuredClone(s); assert.equal(EXPERIENCE_PLAN_GOALS.length, 3); assert.ok(EXPERIENCE_PLAN_GOALS.every(g => g.layouts.length === 2));
  tick(s); assert.deepEqual(s.sites, before.sites); assert.deepEqual(s.experiencePlans.plans, []);
  assert.deepEqual(restoreExperiencePlans({ poisoned: true }, s, true), createExperiencePlans()); roundtrip(s);
  assert.equal(action(s, 'create', { goalId: 'shore' }).ok, false);
  const p = create(s); const old = structuredClone(s); tick(s); assert.deepEqual(s.sites, old.sites); assert.equal(p.status, 'draft'); assert.equal(p.receipts.length, 0);
});

test('shore plan earns its real paid anatomy and explicit research through sequential ordinary commands', () => {
  const s = fresh(), p = create(s); approve(s, p); tick(s);
  assert.equal(p.spent, 18); assert.equal(at(s).organs.feeder, 0); assert.equal(s.projects[0].target, 'feeder'); assert.equal(at(s).biomass, 2982);
  tick(s); assert.equal(s.projects.length, 1, 'an unfinished project prevents another plan command');
  finish(s, p); assert.equal(p.status, 'completed', p.reason); assert.equal(at(s).organs.heart, 1); assert.equal(at(s).organs.feeder, 1); assert.equal(at(s).organs.collector, 1);
  assert.ok(s.discoveries.includes('rooting')); assert.equal(p.spent, 292); assert.equal(p.receipts.length, 6); assert.ok(p.receipts.every(r => r.cost > 0));
  const research = s.origins.discoveries.find(d => d.discoveryId === 'rooting'); assert.equal(research.routeId, 'remember-tissue'); assert.equal(research.cost, 56); roundtrip(s);
});

test('nursery plan is actual powered paid construction, never a creature or research grant', () => {
  const s = fresh(), p = create(s, { goalId: 'nursery', layoutId: 'expanded' }); approve(s, p); finish(s, p);
  assert.equal(p.status, 'completed', p.reason); assert.equal(at(s).organs.nursery, 2); assert.equal(at(s).organs.cortex, 2); assert.equal(at(s).organs.conduit, 1); assert.equal(s.forces.groups.length, 0);
  assert.ok(p.receipts.filter(r => r.action === 'build' && r.target === 'nursery').length === 2); assert.ok(p.spent < p.budget); roundtrip(s);
});

test('selected construction site and research heart remain exact even when the interface selection changes', () => {
  const s = fresh(); Object.assign(at(s, 'quarry'), { owned: true, discovered: true, biomass: 1000 }); anatomy(s, 'hollow', { cortex: 1, senses: 1, collector: 1 });
  const p = create(s, { siteId: 'quarry' }); approve(s, p); s.selectedSite = 'marsh'; finish(s, p);
  assert.equal(p.status, 'completed', p.reason); assert.equal(at(s, 'quarry').organs.heart, 1); assert.equal(at(s, 'marsh').organs.heart, 0); assert.equal(s.selectedSite, 'marsh');
  const research = p.receipts.find(r => r.action === 'research'); assert.equal(research.siteId, 'hollow'); assert.ok(p.receipts.filter(r => r.action === 'build').every(r => r.siteId === 'quarry')); roundtrip(s);
});

test('pause, edit and cancel stop new instructions while preserving completed work and already paid projects', () => {
  const s = fresh(), p = create(s); approve(s, p); tick(s); const job = s.projects[0], stock = at(s).biomass;
  assert.equal(action(s, 'pause', { id: p.id }).ok, true); tick(s); assert.equal(s.projects[0], job); assert.equal(at(s).biomass, stock);
  run(s, 20); assert.equal(at(s).organs.feeder, 1); assert.equal(action(s, 'edit', { id: p.id, layoutId: 'resilient', budget: 1500 }).ok, true); assert.equal(p.status, 'draft'); assert.equal(p.spent, 18); assert.equal(p.receipts.length, 1);
  approve(s, p); tick(s); assert.equal(s.projects[0].target, 'feeder'); assert.equal(s.projects[0].cost, 23);
  assert.equal(action(s, 'cancel', { id: p.id }).ok, true); run(s, 20); tick(s); assert.equal(at(s).organs.feeder, 2); assert.equal(s.projects.length, 0); assert.equal(p.spent, 41); assert.equal(p.status, 'cancelled'); roundtrip(s);
});

test('resource and lifetime budget limits stop permanently until explicit new review', () => {
  const s = fresh(), p = create(s, { budget: 17 }); approve(s, p); tick(s); assert.equal(p.status, 'paused'); assert.match(p.reason, /budget/); assert.equal(s.projects.length, 0);
  action(s, 'edit', { id: p.id, budget: 200 }); at(s).biomass = 50; approve(s, p); tick(s); assert.match(p.reason, /protected/); assert.equal(at(s).biomass, 50);
  at(s).biomass = 1000; tick(s); assert.equal(s.projects.length, 0, 'replenishment alone is not renewed approval'); approve(s, p); tick(s); assert.equal(p.spent, 18);
  assert.equal(action(s, 'edit', { id: p.id, budget: 0 }).ok, false); roundtrip(s);
});

test('manual cancellation or lost completed anatomy never silently purchases a replacement', () => {
  const s = fresh(), p = create(s); approve(s, p); tick(s); act(s, 'cancel', { id: s.projects[0].id }); tick(s);
  assert.equal(p.status, 'paused'); assert.match(p.reason, /disappeared/); assert.equal(p.receipts.length, 1);
  action(s, 'edit', { id: p.id }); approve(s, p); tick(s); run(s, 20); tick(s); at(s).organs.feeder = 0; at(s).organCosts.feeder = []; tick(s);
  assert.equal(p.status, 'paused'); assert.match(p.reason, /removed or lost/); roundtrip(s);
});

test('authority, named civic permission and strategic policy changes require fresh approval', () => {
  for (const mutate of [s => { at(s).owned = false; }, s => { s.campaign.policies.authority = 'rule'; }, s => { at(s).owner = 'sibling'; }]) {
    const s = fresh(), p = create(s); approve(s, p); mutate(s); tick(s); assert.equal(p.status, 'paused'); assert.equal(s.projects.length, 0);
  }
  const s = fresh(); s.campaign.act = 3; Object.assign(at(s, 'coast'), { owned: true, discovered: true, biomass: 2000 }); createAccessAgreement(s, 'cities');
  const p = create(s, { siteId: 'coast' }); approve(s, p); const agreement = s.governance.agreements.find(a => a.kind === 'access' && a.participants.includes('cities')); agreement.status = 'breached'; tick(s);
  assert.equal(p.status, 'paused'); assert.equal(s.projects.length, 0); assert.match(p.reason, /access|consent/);
});

test('changing research home, increasing a price and physical overcrowding never bypass normal blockers', () => {
  const s = fresh(), p = create(s); approve(s, p); at(s).core = false; Object.assign(at(s, 'quarry'), { core: true, owned: true, discovered: true }); tick(s); assert.match(p.reason, /funding heart/);
  const c = fresh(); anatomy(c, 'hollow', { feeder: 12, collector: 12, senses: 12 }); const crowded = create(c); approve(c, crowded); tick(c); assert.equal(crowded.status, 'paused'); assert.match(crowded.reason, /space|support/);
  assert.equal(c.projects.length, 0);
});

test('reordering is editable but remains subject to prerequisite rules; active plans cannot reorder', () => {
  const s = fresh(), p = create(s); const cortex = p.steps.find(st => st.target === 'cortex');
  assert.equal(action(s, 'move', { id: p.id, stepKey: cortex.key, direction: 'up' }).ok, true);
  approve(s, p); assert.equal(action(s, 'move', { id: p.id, stepKey: cortex.key, direction: 'up' }).ok, false); finish(s, p); assert.equal(p.status, 'paused'); assert.match(p.reason, /Listening tissue/);
});

test('large dt is bounded to one ordinary command globally, while pause and decisions freeze work', () => {
  const s = fresh(); Object.assign(at(s, 'quarry'), { owned: true, discovered: true, biomass: 1000 }); const a = create(s), b = create(s, { siteId: 'quarry' }); approve(s, a); approve(s, b);
  let calls = 0; tick(s, 1e7, {}, { ...api, command: (...args) => { calls++; return act(...args); } }); assert.equal(calls, 1);
  s.paused = true; tick(s); assert.equal(calls, 1); s.paused = false; s.lifeStory.pending = { id: 'decision' }; tick(s); assert.equal(a.status, 'paused'); assert.equal(b.status, 'paused');
  const source = readFileSync(new URL('../src/experience-plans.js', import.meta.url), 'utf8'); const body = source.slice(source.indexOf('export function experiencePlansTick'), source.indexOf('export function experiencePlansView')); assert.doesNotMatch(body, /getView\(|forecast\(|structuredClone\(/);
});

let vesselFixture;
function migration() { vesselFixture ||= mobileBody(); const s = structuredClone(vesselFixture); s.experiencePlans = createExperiencePlans(s); s.event = null; s.paused = false; return s; }
test('migration preparation loads real biomass onto the exact vessel, without choosing voyage or people', () => {
  const s = migration(), v = s.fleet.vessels[0]; const p = create(s, { goalId: 'migration', layoutId: 'light', siteId: 'orbital', vesselId: v.id, budget: 3000, reserve: 200, provision: 900 }); approve(s, p); finish(s, p);
  assert.equal(p.status, 'completed', p.reason); const load = p.receipts.find(r => r.action === 'fleet-load'); assert.ok(load.cost > 800); assert.equal(load.siteId, 'orbital'); assert.equal(v.body.voyage, null); assert.equal(v.body.passengers, 0); assert.ok(v.body.biomass > 899); assert.equal(v.totals.loaded, load.cost); roundtrip(s);
});

test('migration preparation refuses lost, moved, foreign or route-controlled vessels', () => {
  for (const change of [(s, v) => { v.controllerId = 'sibling'; }, (s, v) => { v.body.location = 'lunar_refuge'; }, (s, v) => { v.lostAt = s.elapsed; }, (s, v) => { s.fleet.orders.push({ vesselId: v.id }); }]) {
    const s = migration(), v = s.fleet.vessels[0], p = create(s, { goalId: 'migration', layoutId: 'light', siteId: 'orbital', vesselId: v.id, budget: 3000, provision: 900 }); approve(s, p); change(s, v); tick(s); assert.equal(p.status, 'paused'); assert.equal(p.receipts.length, 0);
  }
});

test('a pure view shows prerequisites, true local funding, layout limits and escaped functional controls', () => {
  const s = fresh(); at(s).name = '<script>bad()</script>'; const p = create(s); const before = structuredClone(s), v = experiencePlansView(s, api, getView(s, { includePlanning: false })), html = experiencePlansPanel(s, { experiencePlans: v });
  assert.deepEqual(s, before); assert.equal(v.plans[0].remainingEstimate, 292); assert.ok(v.plans[0].steps.some(st => st.prerequisites.length)); assert.match(html, /data-life-form="life-plan-create"/); assert.match(html, /data-life-form="life-plan-edit"/); assert.match(html, /data-action="life-plan-approve"/); assert.match(html, /protected reserves|Protected/); assert.doesNotMatch(html, /<script>/); assert.match(html, /&lt;script&gt;/); roundtrip(s);
});

test('strict native restoration rejects unsafe actions, forged scopes, counters, prices and history shapes', () => {
  const s = fresh(), p = create(s); approve(s, p); tick(s); roundtrip(s);
  for (const mutate of [x => { x.clock = 5; }, x => { x.serial = 0; }, x => { x.plans[0].budget = -1; }, x => { x.plans[0].reserve = '40'; }, x => { x.plans[0].command = 'policy'; }, x => { x.plans[0].steps[0].target = 'ark'; }, x => { x.plans[0].steps[0].maxCost = Infinity; }, x => { x.plans[0].steps[0].routeId = 'fake'; }, x => { x.plans[0].receipts[0].action = 'diplomatic-gift'; }, x => { x.plans[0].spent += 1; }, x => { x.plans[0].steps.push({ ...x.plans[0].steps[0] }); }, x => { x.plans[0].binding = null; }, x => { x.plans[0].steps.pop(); }]) {
    const raw = structuredClone(s.experiencePlans); mutate(raw); assert.throws(() => restoreExperiencePlans(raw, s));
  }
});

test('a manual duplicate does not let a tracked paid project overlap the next instruction', () => {
  const s = fresh(), p = create(s); approve(s, p); tick(s); const j = s.projects[0];
  anatomy(s, 'hollow', { feeder: 1 }); tick(s);
  assert.equal(p.steps[0].status, 'working'); assert.equal(p.steps[0].projectId, j.id); assert.equal(p.receipts.length, 1); assert.equal(s.projects.length, 1);
});

test('zero power or attention allocation pauses future instructions without cancelling paid work', () => {
  const s = fresh(), p = create(s); approve(s, p); tick(s); const j = s.projects[0];
  tick(s, 5, { projectRates: { [j.id]: { rate: 0, reason: 'Growth limited by local energy' } } });
  assert.equal(p.status, 'paused'); assert.match(p.reason, /local energy/); assert.equal(s.projects[0], j); assert.equal(p.spent, 18); roundtrip(s);
});

test('completed layouts are not called self-sufficient while actual local upkeep consumes their output', () => {
  const s = fresh(); anatomy(s, 'hollow', { feeder: 1, collector: 1, heart: 1, senses: 1, cortex: 1 }); s.discoveries.push('rooting');
  const p = create(s); approve(s, p); tick(s, 5, { siteRates: { hollow: { supply: 30, maintenance: 5, gather: .55, fuel: 1, regen: .12 } } });
  assert.equal(p.status, 'paused'); assert.match(p.reason, /Gathering does not cover/); assert.equal(p.completedAt, null); assert.equal(p.receipts.length, 0);
});

test('a higher loading debit than the reviewed quote pauses even inside the overall budget', () => {
  const s = migration(), v = s.fleet.vessels[0]; anatomy(s, 'orbital', { feeder: 1, collector: 2, heart: 1, nursery: 1, conduit: 1 });
  act(s, 'fleet-load', { vesselId: v.id, amount: 500, reserve: 200 });
  const p = create(s, { goalId: 'migration', layoutId: 'light', siteId: 'orbital', vesselId: v.id, budget: 3000, reserve: 200, provision: 900 }); approve(s, p);
  v.body.biomass -= 10; tick(s); assert.equal(p.status, 'paused'); assert.match(p.reason, /costs more than you approved/); assert.equal(p.receipts.length, 0); assert.equal(v.body.biomass, 490);
  approve(s, p); tick(s); assert.equal(p.receipts[0].cost, 410); assert.equal(v.body.biomass, 900); roundtrip(s);
});

test('a strict save cannot expand the chosen layout with unrequested organ purchases', () => {
  const s = fresh(); create(s); const raw = structuredClone(s.experiencePlans); const extra = { ...raw.plans[0].steps[0], key: 'build:nursery:1', target: 'nursery' }; raw.plans[0].steps.push(extra);
  assert.throws(() => restoreExperiencePlans(raw, s));
  const more = structuredClone(s.experiencePlans); more.plans[0].steps.push({ ...more.plans[0].steps[0], key: 'build:feeder:2', quantity: 2 }); assert.throws(() => restoreExperiencePlans(more, s));
});


test('shore proof includes the ongoing cost of new mystery and habitat services',()=>{
 const s=fresh();anatomy(s,'hollow',{feeder:1,collector:1,heart:1,cortex:1});s.discoveries.push('rooting');
 const p=create(s);approve(s,p);const forecast={siteRates:{hollow:{supply:20,maintenance:2,gather:.02,experienceWorldUpkeep:.05,regen:0}}};
 tick(s,5,forecast);assert.equal(p.status,'paused');assert.match(p.reason,/biomass upkeep/);
 const v=experiencePlansView(s,api,forecast);assert.equal(v.plans[0].proof.upkeep,.05);assert.match(v.plans[0].proof.reason,/does not cover/);
});
