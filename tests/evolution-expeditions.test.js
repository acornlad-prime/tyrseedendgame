import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/engine.js';
import { groupsAvailable, forcesAction, restoreForces } from '../src/forces.js';
import { newDaughter, createDaughterCompact } from '../src/governance.js';
import { createEvolutionExpeditions, evolutionExpeditionsAction as action, evolutionExpeditionsTick as tick, evolutionExpeditionsWork as work, evolutionExpeditionsView as view, evolutionExpeditionsHistory as history, evolutionExpeditionsMindBusy as mindBusy, evolutionExpeditionsHeldMaterial as held, restoreEvolutionExpeditions as restore } from '../src/evolution-expeditions.js';
import { evolutionExpeditionsPanel as panel } from '../src/evolution-expeditions-ui.js';
import { EVOLUTION_EXPEDITIONS as ROUTES, EXPEDITION_KITS as KITS } from '../src/evolution-expeditions-content.js';
import { prepareEvolutionExpeditionsFixture } from '../scripts/helpers/evolution-expeditions-fixture.mjs';
const at = (s, id) => s.sites.find(x => x.id === id);
const api = { note() {}, route: () => true, projectReason: () => '' };
const prepared = (id = 'abandoned_nursery', options = {}) => prepareEvolutionExpeditionsFixture({ routeId: id, native: false, ...options });
const command = (s, name, p) => { const r = action(s, name, p, api); assert.equal(r.ok, true, r.message); return r; };
const record = s => s.evolutionExpeditions.records.at(-1);
function launch(s, kitId = 'light', participantId = null) { const d = view(s, api).available[0], g = d.groups[0]; command(s, 'life-expedition-start', { id: d.id, groupId: g.id, kitId, participantId }); return record(s); }
function advance(s, seconds, rate = 1) { for (let i = 0; i < seconds; i++) { s.elapsed++; tick(s, { evolutionExpeditionsRates: Object.fromEntries(work(s).map(j => [j.id, { rate, reason: rate ? '' : 'Waiting for attention' }])) }, 1, api); } }
function finish(s) { const w = record(s).work; advance(s, w.duration - w.progress); }
function choose(s, choiceId) { command(s, 'life-expedition-choose', { id: record(s).id, choiceId }); finish(s); }
function native(s) { assert.deepEqual(restore(structuredClone(s.evolutionExpeditions), s), s.evolutionExpeditions); }

test('four substantial authored expeditions have preparation, three linked encounters and distinct choices', () => {
  assert.equal(ROUTES.length, 4); assert.equal(KITS.length, 3);
  for (const d of ROUTES) { assert.equal(d.stages.length, 3); assert.ok(d.entry > 0 && d.provision > 0); for (const stage of d.stages) { assert.ok(stage.scene.length > 80); assert.equal(stage.choices.length, 3); for (const o of stage.choices) assert.ok(o.supplies > 0 && o.duration > 0 && o.energy > 0); } }
});
test('new and legacy lives receive no free expeditions, actors, knowledge, organs or rewards', () => {
  const s = createGame(); s.evolutionExpeditions = createEvolutionExpeditions(); const before = structuredClone(s);
  assert.deepEqual(view(s, api), { visible: false, available: [], records: [], heldMaterial: 0 }); assert.equal(panel(s, view(s, api)), ''); assert.deepEqual(s, before);
  assert.deepEqual(restore({ madeUpMoney: 9999 }, s, true), createEvolutionExpeditions()); assert.throws(() => restore(undefined, s), /Malformed/);
});
test('real paid local survey and knowledge gates cannot be bypassed by selecting a route ID', () => {
  const s = prepared(), d = ROUTES.find(d => d.id === 'abandoned_nursery'), g = s.forces.groups[0];
  for (const edit of [t => t.campaign.act = 1, t => t.lifeWorld.discoveries = [], t => t.experienceWorld.jobs[0].status = 'cancelled', t => at(t, 'marsh').discovered = false]) {
    const t = structuredClone(s); edit(t); assert.equal(view(t, api).available.some(x => x.id === d.id), false); assert.equal(action(t, 'life-expedition-start', { id: d.id, groupId: g.id, kitId: 'light' }, api).ok, false);
  }
});
test('exact local price debits once; chosen body is reserved across preparation and encounters', () => {
  const s = prepared(), site = at(s, 'marsh'), before = site.biomass, groups = s.forces.groups.length, discoveries = s.discoveries.length, organs = structuredClone(site.organs), r = launch(s);
  assert.equal(before - site.biomass, 24 + 26 + 90); assert.equal(held(s), 90); assert.equal(groupsAvailable(s, 'player', null, 'marsh').length, 0);
  assert.equal(forcesAction(s, 'group-move', { id: r.groupId, siteId: 'hollow' }, api).ok, false);
  assert.equal(action(s, 'life-expedition-start', { id: r.expeditionId, groupId: r.groupId, kitId: 'light' }, api).ok, false);
  finish(s); assert.equal(r.status, 'encounter'); assert.equal(groupsAvailable(s, 'player', null, 'marsh').length, 0); assert.equal(s.forces.groups.length, groups); assert.equal(s.discoveries.length, discoveries); assert.deepEqual(site.organs, organs); native(s);
});
test('no allocated attention or energy means no progress; a new leg cannot claim time before its creation', () => {
  const s = prepared(), r = launch(s); const born = s.elapsed;
  tick(s, { evolutionExpeditionsRates: { [r.id]: { rate: 1 } } }, 1000, api); assert.equal(r.work.progress, 0);
  advance(s, 90, 0); assert.equal(r.work.progress, 0); assert.match(r.reason, /attention/); finish(s);
  command(s, 'life-expedition-choose', { id: r.id, choiceId: 'wait' }); tick(s, { evolutionExpeditionsRates: { [r.id]: { rate: 1 } } }, 1000, api); assert.equal(r.work.progress, 0); assert.ok(s.elapsed > born); native(s);
});
test('kit and body choices genuinely change usable solutions, and missing prerequisites never spend supplies', () => {
  const s = prepared(), r = launch(s); finish(s); const before = r.supplies;
  assert.equal(action(s, 'life-expedition-choose', { id: r.id, choiceId: 'seal' }, api).ok, false); assert.equal(r.supplies, before); choose(s, 'wait');
  assert.equal(action(s, 'life-expedition-choose', { id: r.id, choiceId: 'listen' }, api).ok, false); choose(s, 'trace'); choose(s, 'copy'); assert.equal(r.status, 'returning'); finish(s);
  assert.equal(r.status, 'completed'); assert.equal(r.steps.length, 3); assert.equal(r.leadRecovered, true); assert.ok(r.refunded > 0); assert.equal(r.supplies, 0); assert.equal(s.forces.reservations.length, 0); native(s);
});
test('all four linked routes complete through distinct physical decisions and recover no free mind or organ', () => {
  const paths = { sealed_archive: ['brace','copy','return_copy'], dormant_remnant: ['scout','listen','boundary'], abandoned_nursery: ['seal','trace','copy'], ruined_habitat: ['shelter','inventory','record'] };
  for (const [id, choices] of Object.entries(paths)) { const s = prepared(id), before = { groups: s.forces.groups.length, daughters: s.campaign.daughters.length, organs: structuredClone(at(s, ROUTES.find(d => d.id === id).siteId).organs) }, r = launch(s, id === 'dormant_remnant' ? 'light' : 'shelter'); finish(s); for (const c of choices) { choose(s, c); native(s); } finish(s); assert.equal(r.status, 'completed', id); assert.equal(r.leadRecovered, true); assert.equal(s.forces.groups.length, before.groups); assert.equal(s.campaign.daughters.length, before.daughters); assert.deepEqual(at(s, r.siteId).organs, before.organs); native(s); }
});
test('retreat preserves spent preparation and interrupted leg supplies, returns only remaining physical material', () => {
  const s = prepared(), site = at(s, 'marsh'), before = site.biomass, r = launch(s); finish(s); command(s, 'life-expedition-choose', { id: r.id, choiceId: 'wait' }); advance(s, 12);
  command(s, 'life-expedition-retreat', { id: r.id }); assert.equal(r.status, 'returning'); assert.equal(r.steps.length, 0); assert.equal(r.interruptions.length, 1); assert.equal(r.supplies, 62); native(s); finish(s);
  assert.equal(r.status, 'retreated'); assert.equal(r.refunded, 62); assert.equal(site.biomass, before - 140 + 62); assert.equal(r.leadRecovered, false); assert.equal(action(s, 'life-expedition-retreat', { id: r.id }, api).ok, false); native(s);
});
test('immediate retreat returns surviving pack after paid travel, never kit or entry fees', () => {
  const s = prepared(), r = launch(s, 'listening'); command(s, 'life-expedition-retreat', { id: r.id }); native(s); finish(s); assert.equal(r.refunded, 80); assert.equal(r.preparedAt, null); assert.equal(r.steps.length, 0); native(s);
});
test('a consenting existing daughter is paid remotely and reserved, not teleported or duplicated', () => {
  const s = prepared('abandoned_nursery', { witness: true }), d = s.campaign.daughters[0], site = at(s, d.siteId), before = site.biomass, r = launch(s, 'shelter', d.id);
  assert.equal(site.biomass, before + 24); assert.equal(d.earned, 24); assert.equal(mindBusy(s, d.id), true); assert.equal(r.participantSiteId, d.siteId); assert.equal(s.campaign.daughters.length, 1); finish(s); choose(s, 'seal'); choose(s, 'witness'); choose(s, 'copy'); finish(s); assert.equal(mindBusy(s, d.id), false); native(s);
});
test('a busy or refusing daughter cannot be hired, and withdrawn consent automatically starts return', () => {
  for (const edit of [d => d.loyalty = 59, d => d.grievance = 36, d => d.project = { id: 'actual-work' }]) { const s = prepared('abandoned_nursery', { witness: true }), d = s.campaign.daughters[0]; edit(d); const v = view(s, api).available[0]; assert.ok(v.witnesses[0].disabledReason); assert.ok(v.options.every(o => !o.participantId)); }
  const s = prepared('abandoned_nursery', { witness: true }), d = s.campaign.daughters[0], r = launch(s, 'light', d.id); finish(s); d.loyalty = 20; advance(s, 1); assert.equal(r.status, 'returning'); assert.equal(r.retreat, true); finish(s); assert.equal(r.status, 'retreated'); assert.equal(d.earned, 24); native(s);
});
test('real readiness injury and paid healing change only the chosen body', () => {
  const s = prepared(), r = launch(s); finish(s); const g = s.forces.groups.find(g => g.id === r.groupId); choose(s, 'rush'); assert.equal(g.readiness, .85); choose(s, 'trace'); choose(s, 'repair'); assert.equal(g.readiness, 1); assert.equal(r.steps[2].healed, .15 + (1-.85-.15)); native(s);
});
test('risky shortcuts destroy actual paid body capital; the last body cannot finish the expedition', () => {
  const s = prepared('dormant_remnant', { bodies: 1 }), r = launch(s); finish(s); choose(s, 'scout'); const lostBefore = s.stats.lost; choose(s, 'cut');
  assert.equal(r.status, 'lost'); assert.equal(s.forces.groups.length, 0); assert.equal(r.bodyLoss, 40); assert.equal(r.bodySupplyLost, 25); assert.ok(s.stats.lost > lostBefore + 40); assert.equal(r.supplies, 0); assert.equal(r.leadRecovered, false); assert.equal(s.forces.reservations.length, 0); native(s);
});
test('surviving groups retain proportional paid adaptations and can return after one casualty', () => {
  const s = prepared('dormant_remnant'), g = s.forces.groups[0]; g.capital = [48,48]; g.adaptation = { id:'fleet', investment:16 }; const r = launch(s); finish(s); choose(s, 'scout'); choose(s, 'cut'); assert.equal(g.capital.length, 1); assert.equal(g.adaptation.investment, 8); choose(s, 'warning'); finish(s); assert.equal(r.status, 'completed'); restoreForces(structuredClone(s.forces), s); native(s);
});
test('salvage consumes finite real stock, retains scars and only pays out after return', () => {
  const s = prepared(), site = at(s, 'marsh'); s.campaign.policies.feed = 'consume'; const stock = site.feedstock, reserve = site.biomass, r = launch(s, 'shelter'); finish(s); choose(s, 'seal'); choose(s, 'trace'); choose(s, 'recover');
  assert.equal(site.feedstock, stock - 80); assert.equal(r.cargo, 64); assert.equal(site.biomass, reserve - r.cost); assert.equal(s.mobility.stripped.marsh.consumed, 80); assert.equal(s.fleet.harvestReserves.marsh, undefined); native(s);
  finish(s); assert.equal(r.cargoDelivered, 64); assert.equal(s.fleet.harvestReserves.marsh.lots[0].amount, 64); assert.equal(site.biomass, reserve-r.cost+r.refunded+64); native(s);
});
test('inhabited gateways, civic industry and a competing strip cannot be consumed by expedition text', () => {
  const s = prepared('ruined_habitat'), r = launch(s, 'shelter'); finish(s); choose(s, 'shelter'); choose(s, 'inventory'); s.campaign.policies.feed = 'consume'; const stock = at(s, 'orbital').feedstock;
  const result = action(s, 'life-expedition-choose', { id:r.id, choiceId:'recover' }, api); assert.equal(result.ok, false); assert.match(result.message, /inhabitants|industry/); assert.equal(at(s, 'orbital').feedstock, stock);
  const t = prepared(), q = launch(t); finish(t); choose(t,'wait'); choose(t,'trace'); t.campaign.policies.feed = 'consume'; t.mobility.jobs.push({ kind:'strip',siteId:'marsh' }); assert.equal(action(t,'life-expedition-choose',{id:q.id,choiceId:'recover'},api).ok,false);
});
test('loss of the source strands and loses the real pack without paying a new owner', () => {
  const s = prepared(), r = launch(s); finish(s); const site = at(s,'marsh'), bank = site.biomass; site.owner = 'sibling'; advance(s,1); assert.equal(r.status,'lost'); assert.equal(site.biomass, bank); assert.equal(r.provisionLost,90); assert.equal(s.forces.reservations.length,0); native(s);
});
test('study lead delegates ordinary paid research and cannot mint or substitute discovery identities', () => {
  const s = prepared(), r = launch(s,'shelter'); finish(s); choose(s,'seal'); choose(s,'trace'); choose(s,'copy'); finish(s); let called;
  const before = structuredClone(s.lifeWorld); const result = action(s,'life-expedition-study',{id:r.id,knowledge:'open_inheritance'},{...api,command:(state,a,p)=>{called={a,p};return {ok:true};}}); assert.equal(result.ok,true); assert.deepEqual(called,{a:'life-world-research',p:{id:'osmotic_memory',siteId:'marsh'}}); assert.deepEqual(s.lifeWorld,before);
});
test('native restoration rejects altered prices, rewards, time, gates, choices and physical reservation links', () => {
  const s = prepared(), r = launch(s); finish(s); choose(s,'wait'); const clean = structuredClone(s.evolutionExpeditions);
  const edits = [m=>m.money=999,m=>m.serial=0,m=>m.records[0].cost=0,m=>m.records[0].supplies=999,m=>m.records[0].flags=['growth_map'],m=>m.records[0].leadRecovered=true,m=>m.records[0].steps[0].choiceId='seal',m=>m.records[0].steps[0].endedAt=m.records[0].steps[0].startedAt,m=>m.records[0].steps[0].harvested=NaN,m=>m.records[0].reservationId='q999',m=>m.records[0].participantPaid=24,m=>m.records.push(structuredClone(m.records[0]))];
  for (const edit of edits) { const m=structuredClone(clean);edit(m);assert.throws(()=>restore(m,s),/Malformed/); }
  s.forces.reservations=[];assert.throws(()=>restore(clean,s),/Malformed/);
});
test('the view is pure, hides later encounters, escapes names and provides exact ordinary payloads and losses', () => {
  const s = prepared(); at(s,'marsh').name='<script>bad()</script>';const before=structuredClone(s),v=view(s,api),html=panel(s,v);assert.deepEqual(s,before);assert.ok(!html.includes('<script>'));assert.match(html,/&lt;script&gt;/);assert.match(html,/data-action="life-expedition-start"/);assert.match(html,/data-life-payload="\{&quot;id&quot;/);assert.ok(!html.includes('Small beds, no sleepers'));
  const r=launch(s);finish(s);const screen=panel(s,view(s,api));assert.match(screen,/The tide at shoulder height/);assert.ok(!screen.includes('Small beds, no sleepers'));assert.match(screen,/Retreat costs/);assert.match(screen,/disabled title=/);assert.deepEqual(history(s),[]);choose(s,'rush');assert.match(history(s)[0],/actual g\d+ group/);
});
