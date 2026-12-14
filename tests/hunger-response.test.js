import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/engine.js';
import { addGroup, launchOperation, forcesTick } from '../src/forces.js';
import { CREATURES } from '../src/content.js';
import { createHungerResponse, hungerResponseTick, hungerResponseAction, hungerResponseView, hungerResponseHistory, hungerResponseStrategy, hungerResponseEffects, hungerResponseActionReason, restoreHungerResponse } from '../src/hunger-response.js';
import { hungerResponsePanel } from '../src/hunger-response-ui.js';
const site = (s, id) => s.sites.find(t => t.id === id);
const neutral = () => ({ severity: 0, nativeIntegrity: 1, alienFraction: 0, permanentLoss: 0, biodiversityLoss: 0, harvestedStock: 0, destructiveStock: 0, convertedStock: 0 });
const harm = (severity = .4) => ({ ...neutral(), severity, nativeIntegrity: 1 - severity, permanentLoss: severity, biodiversityLoss: severity, destructiveStock: 300, convertedStock: 100, alienFraction: severity });
function fixture(evidence = { forest: harm() }) {
  const s = createGame(); s.campaign.act = 3; s.hungerResponse = createHungerResponse(); s.hungerSwarm = { losses: [] };
  for (const t of s.sites) if ((t.act || 1) <= 3) t.discovered = true;
  const api = { note() {}, hungerBiosphereEvidence(_, id) { return evidence[id] || neutral(); } };
  return { s, evidence, api };
}
function tick(f, seconds = 30) { f.s.elapsed += seconds; hungerResponseTick(f.s, {}, seconds, f.api); }
function verified(f) { tick(f); tick(f); return f.s.hungerResponse; }
function report(s, actorId, siteId) { return s.hungerResponse.reports.find(r => r.actorId === actorId && r.siteId === siteId); }
function demand(s, actorId, siteId) { return s.hungerResponse.demands.find(d => d.actorId === actorId && d.siteId === siteId); }
function native(s) { return restoreHungerResponse(JSON.parse(JSON.stringify(s.hungerResponse)), s); }
function fundBody(s, id) { const t = site(s, id); t.owned = true; t.biomass = 1000; return t; }
function paidNPC(s, actorId, id, count = 1) {
  const cost = CREATURES.find(c => c.id === 'warden').cost, f = s.campaign.factions[actorId];
  assert.ok(f.biomass >= cost * count); f.biomass -= cost * count; f.spent += cost * count;
  return Array.from({ length: count }, () => addGroup(s, { actorId, formId: 'warden', capital: [cost], siteId: id, readiness: .8 }));
}

test('local anomalies commission paid investigations before any verified demand', () => {
  const f = fixture(), before = f.s.campaign.factions.renewal.biomass;
  tick(f); const r = report(f.s, 'renewal', 'forest');
  assert.equal(r.status, 'investigating'); assert.equal(r.evidence, null); assert.equal(r.paid, 18); assert.equal(f.s.campaign.factions.renewal.biomass, before - 18);
  assert.equal(f.s.hungerResponse.demands.length, 0); assert.deepEqual(native(f.s), f.s.hungerResponse);
  tick(f); assert.equal(r.status, 'verified'); assert.equal(demand(f.s, 'renewal', 'forest').status, 'warning'); assert.deepEqual(native(f.s), f.s.hungerResponse);
});

test('a remote known site or veiled neighboring body is not globally observed', () => {
  const f = fixture({ abyss: harm(.9), forest: harm(.5) }); f.s.campaign.factions.directorate.knownSites.push('abyss', 'forest'); site(f.s, 'forest').organs.veil = 1;
  verified(f); assert.equal(report(f.s, 'directorate', 'abyss'), undefined); assert.equal(report(f.s, 'directorate', 'forest'), undefined);
  assert.ok(report(f.s, 'renewal', 'forest')); // co-located civic witnesses retain their own view
});

test('bankrupt institutions cannot invent reports, compensation or an army', () => {
  const f = fixture(); for (const bank of Object.values(f.s.campaign.factions)) bank.biomass = 0;
  verified(f); assert.equal(f.s.hungerResponse.demands.length, 0); assert.equal(f.s.hungerResponse.reports.every(r => !r.evidence && r.paid === 0), true); assert.equal(f.s.forces.groups.length, 0);
  assert.deepEqual(native(f.s), f.s.hungerResponse);
});

test('distinct ecological interests split decisions about the same observed place', () => {
  const f = fixture({ foundry: harm(.16) }); verified(f);
  assert.equal(demand(f.s, 'combine', 'foundry'), undefined); assert.ok(demand(f.s, 'directorate', 'foundry')); assert.ok(demand(f.s, 'cities', 'foundry'));
});

test('limited paid concessions can restrain industrial demands without changing other institutions', () => {
  const f = fixture({ foundry: harm(.34) });
  f.s.institutions.projects.push({ actorId: 'combine', siteId: 'foundry', kind: 'production_concession', status: 'active', arrears: 0 });
  verified(f); assert.equal(demand(f.s, 'combine', 'foundry'), undefined); assert.ok(demand(f.s, 'directorate', 'foundry'));
});

test('accepting limits transfers player material to the named bank exactly once', () => {
  const f = fixture(), t = fundBody(f.s, 'forest'); verified(f);
  const d = demand(f.s, 'renewal', 'forest'), before = f.s.campaign.factions.renewal.biomass, biomass = t.biomass;
  assert.equal(hungerResponseAction(f.s, 'life-hunger-response-accept', { id: d.id, sourceId: t.id }, f.api).ok, true);
  assert.equal(t.biomass, biomass - 70); assert.equal(f.s.campaign.factions.renewal.biomass, before + 70); assert.equal(d.maxConversion, 100); assert.equal(d.maxDestructive, 300);
  const snapshot = JSON.stringify(f.s); assert.equal(hungerResponseAction(f.s, 'life-hunger-response-accept', { id: d.id, sourceId: t.id }, f.api).ok, false); assert.equal(JSON.stringify(f.s), snapshot);
  assert.deepEqual(native(f.s), f.s.hungerResponse);
});

test('compensation cannot be teleported, charged below reserve or taken from another mind', () => {
  const f = fixture(); verified(f); const d = demand(f.s, 'renewal', 'forest');
  const t = fundBody(f.s, 'hollow'); assert.equal(hungerResponseAction(f.s, 'life-hunger-response-accept', { id: d.id, sourceId: t.id }, f.api).ok, false);
  const local = fundBody(f.s, 'forest'); local.biomass = 140; assert.equal(hungerResponseAction(f.s, 'life-hunger-response-accept', { id: d.id, sourceId: local.id }, f.api).ok, false); assert.equal(d.status, 'warning');
});

test('breaches need a fresh paid local report and retain compensation/history', () => {
  const f = fixture(); fundBody(f.s, 'forest'); verified(f); const d = demand(f.s, 'renewal', 'forest');
  hungerResponseAction(f.s, 'life-hunger-response-accept', { id: d.id, sourceId: 'forest' }, f.api);
  f.evidence.forest = { ...harm(.7), convertedStock: 200 }; tick(f, 60); assert.equal(d.status, 'accepted');
  tick(f); assert.equal(report(f.s, 'renewal', 'forest').status, 'investigating'); tick(f); assert.equal(d.status, 'breached'); assert.equal(d.paid, 70); assert.match(d.breach, /conversion/);
  assert.ok(hungerResponseHistory(f.s).some(line => line.includes('1 breaches'))); assert.deepEqual(native(f.s), f.s.hungerResponse);
});

test('a completed measured promise does not repair ecology or erase earlier history', () => {
  const f = fixture(); fundBody(f.s, 'forest'); verified(f); const d = demand(f.s, 'renewal', 'forest'); hungerResponseAction(f.s, 'life-hunger-response-accept', { id: d.id, sourceId: 'forest' }, f.api);
  for (let i = 0; i < 10; i++) tick(f);
  assert.equal(d.status, 'fulfilled'); assert.equal(f.evidence.forest.permanentLoss, .4); assert.ok(f.s.hungerResponse.history.some(x => x.kind === 'warning')); assert.ok(f.s.hungerResponse.history.some(x => x.kind === 'agreement')); assert.deepEqual(native(f.s), f.s.hungerResponse);
});

test('paid evacuation moves existing residents and respects represented cohorts', () => {
  const f = fixture({ metropolis: harm(.5) }); const from = site(f.s, 'metropolis'), to = site(f.s, 'granary'); const population = f.s.sites.reduce((n, t) => n + t.population, 0), initial = from.population;
  verified(f); const c = f.s.hungerResponse.convoys.find(c => c.actorId === 'cities'); assert.ok(c); assert.equal(c.cost, 90); assert.equal(c.moved, 0); assert.equal(c.targetId, to.id);
  tick(f, 60); assert.equal(c.moved, 50000); assert.equal(from.population, initial - 50000); tick(f, 60); assert.equal(c.status, 'completed'); assert.equal(c.moved, 100000); assert.equal(f.s.sites.reduce((n, t) => n + t.population, 0), population); assert.equal(f.s.campaign.city.population, from.population); assert.deepEqual(native(f.s), f.s.hungerResponse);
});

test('a ready paid evacuation takes priority over renewing its still-fresh report', () => {
  const f = fixture({ metropolis: harm(.5) }), treasury = f.s.campaign.factions.cities;
  treasury.biomass = 18; verified(f);
  assert.equal(treasury.biomass, 0); assert.equal(f.s.hungerResponse.convoys.length, 0);
  const r = report(f.s, 'cities', 'metropolis'), before = f.s.sites.reduce((n, t) => n + t.population, 0);
  // Reproduce the decision boundary without a campaign run: the exact route
  // already exists and its paid threat report is still fresh at the review.
  treasury.biomass += 90; treasury.earned += 90; tick(f, 90);
  const c = f.s.hungerResponse.convoys.find(c => c.actorId === 'cities');
  assert.ok(c, 'Do not spend the available transport budget on a routine review first.');
  assert.equal(c.sourceId, 'metropolis'); assert.equal(c.targetId, 'granary');
  assert.equal(c.cost, 90); assert.equal(c.moved, 0); assert.equal(treasury.biomass, 0); assert.equal(treasury.spent, 108);
  assert.equal(r.paid, 18); assert.equal(r.observedAt, 60, 'Deferring a review cannot refresh its evidence for free.');
  tick(f, 120); assert.equal(c.status, 'completed'); assert.equal(c.moved, 100000);
  assert.equal(f.s.sites.reduce((n, t) => n + t.population, 0), before);
  assert.deepEqual(native(f.s), f.s.hungerResponse);
});

test('an impossible evacuation never withholds funding from a paid evidence review', () => {
  const f = fixture({ metropolis: harm(.5) }), treasury = f.s.campaign.factions.cities;
  treasury.biomass = 18; verified(f);
  site(f.s, 'granary').administration = 'rule';
  treasury.biomass += 90; treasury.earned += 90; tick(f, 90);
  const r = report(f.s, 'cities', 'metropolis');
  assert.equal(f.s.hungerResponse.convoys.length, 0);
  assert.equal(r.status, 'investigating'); assert.equal(r.paid, 36); assert.equal(treasury.biomass, 72);
  f.evidence.metropolis = { ...harm(.8), convertedStock: 200 };
  tick(f); assert.equal(r.evidence.convertedStock, 200); assert.equal(r.observedAt, 180);
  assert.deepEqual(native(f.s), f.s.hungerResponse);
});

test('funds beyond an eligible evacuation still pay to observe new material evidence', () => {
  const f = fixture({ metropolis: harm(.5) }), treasury = f.s.campaign.factions.cities;
  treasury.biomass = 18; verified(f);
  treasury.biomass += 108; treasury.earned += 108;
  f.evidence.metropolis = { ...harm(.8), convertedStock: 200 }; tick(f, 90);
  const r = report(f.s, 'cities', 'metropolis');
  assert.equal(f.s.hungerResponse.convoys.filter(c => c.actorId === 'cities').length, 1);
  assert.equal(r.status, 'investigating'); assert.equal(r.paid, 36); assert.equal(r.evidence.convertedStock, 100);
  assert.equal(treasury.biomass, 0); tick(f);
  assert.equal(r.evidence.convertedStock, 200); assert.equal(r.observedAt, 180);
  assert.deepEqual(native(f.s), f.s.hungerResponse);
});

test('evacuation priority never treats an expired report as current knowledge', () => {
  const f = fixture({ metropolis: harm(.5) }), treasury = f.s.campaign.factions.cities;
  treasury.biomass = 18; verified(f);
  treasury.biomass += 90; treasury.earned += 90; tick(f, 180);
  const r = report(f.s, 'cities', 'metropolis');
  assert.equal(f.s.hungerResponse.convoys.length, 0);
  assert.equal(r.status, 'investigating'); assert.equal(r.observedAt, 60); assert.equal(r.paid, 36);
  assert.equal(treasury.biomass, 72); assert.deepEqual(native(f.s), f.s.hungerResponse);
});

test('losing the real civilian route interrupts future movement without undoing arrivals', () => {
  const f = fixture({ metropolis: harm(.5) }); verified(f); const c = f.s.hungerResponse.convoys.find(c => c.actorId === 'cities'); tick(f, 30); const moved = c.moved; site(f.s, c.targetId).administration = 'rule'; tick(f, 30);
  assert.equal(c.status, 'interrupted'); assert.equal(c.moved, moved); assert.equal(c.cost, 90); assert.deepEqual(native(f.s), f.s.hungerResponse);
});

test('rejecting severe local warnings proposes reachable separate funded coalition forces', () => {
  const f = fixture({ foundry: harm(.8) }); fundBody(f.s, 'foundry'); verified(f);
  for (const d of f.s.hungerResponse.demands) hungerResponseAction(f.s, 'life-hunger-response-reject', { id: d.id }, f.api);
  tick(f); assert.ok(f.s.hungerResponse.coalitions.some(c => c.siteId === 'foundry' && c.members.length >= 2));
  for (const id of ['directorate', 'cities', 'combine']) { const p = hungerResponseStrategy(f.s, id); assert.equal(p.kind,id==='cities'?'defend':'secure'); assert.equal(p.targetId,id==='cities'?p.sourceId:'foundry'); assert.ok(p.sourceId === p.targetId || site(f.s, p.sourceId).neighbors.includes(p.targetId)); }
  assert.equal(f.s.forces.groups.length, 0); assert.deepEqual(native(f.s), f.s.hungerResponse);
});

test('a proposed cordon has no effect until real paid supplied troops hold it', () => {
  const f = fixture({ foundry: harm(.3) }); verified(f); const d = demand(f.s, 'directorate', 'foundry'); hungerResponseAction(f.s, 'life-hunger-response-reject', { id: d.id }, f.api);
  assert.equal(hungerResponseEffects(f.s, 'foundry').blockaded, false); const gs = paidNPC(f.s, 'directorate', 'plateau');
  assert.equal(launchOperation(f.s, { actorId: 'directorate', kind: 'defend', sourceId: 'plateau', siteId: 'plateau', groupIds: gs.map(g => g.id), support: 90 }).ok, true);
  assert.equal(hungerResponseEffects(f.s, 'foundry').blockaded, true);
  assert.equal(hungerResponseActionReason(f.s, { kind: 'convert', siteId: 'foundry' }), ''); assert.equal(hungerResponseActionReason(f.s, { kind: 'foothold', siteId: 'foundry' }), '');
  f.s.forces.operations[0].support = 0; assert.equal(hungerResponseEffects(f.s, 'foundry').blockaded, false);
});

test('only physically present hostile assault blocks new footholds, never digestion', () => {
  const f = fixture({ foundry: harm(.8) }); fundBody(f.s, 'foundry'); verified(f); const gs = paidNPC(f.s, 'directorate', 'plateau'); f.s.campaign.factions.directorate.knownSites.push('foundry');
  const result = launchOperation(f.s, { actorId: 'directorate', kind: 'secure', sourceId: 'plateau', siteId: 'foundry', groupIds: gs.map(g => g.id), support: 90 }); assert.equal(result.ok, true, result.message);
  assert.equal(hungerResponseActionReason(f.s, { kind: 'foothold', siteId: 'foundry' }), '');
  f.s.forces.operations[0].status = 'fighting'; gs[0].location = { kind: 'site', siteId: 'foundry' }; assert.match(hungerResponseActionReason(f.s, { kind: 'foothold', siteId: 'foundry' }), /physically fighting/); assert.equal(hungerResponseActionReason(f.s, { kind: 'harvest', siteId: 'foundry' }), '');
});

test('response UI stays hidden until evidence and escapes all public names and histories', () => {
  const f = fixture(); assert.equal(hungerResponsePanel(f.s, hungerResponseView(f.s)), ''); verified(f); site(f.s, 'forest').name = '<script>bad()</script>';
  const html = hungerResponsePanel(f.s, hungerResponseView(f.s)); assert.match(html, /life-hunger-response-accept/); assert.ok(!html.includes('<script>')); assert.match(html, /&lt;script&gt;/);
});

test('native restore rejects extra fields, invented funding, duplicate claims and corrupt manifests', () => {
  const f = fixture({ metropolis: harm(.5), forest: harm() }); verified(f);
  const mutations = [x => { x.version = 3; }, x => { x.injected = true; }, x => { x.reports[0].paid += 1; }, x => { x.reports[0].evidence.severity = Infinity; }, x => { x.reports.push(structuredClone(x.reports[0])); }, x => { x.demands.push(structuredClone(x.demands[0])); }, x => { x.convoys[0].moved = 1; }, x => { x.history[0].time = f.s.elapsed + 1; }];
  for (const mutate of mutations) { const raw = structuredClone(f.s.hungerResponse); mutate(raw); assert.throws(() => restoreHungerResponse(raw, f.s)); }
  assert.deepEqual(restoreHungerResponse(undefined, f.s, true), createHungerResponse()); assert.throws(() => restoreHungerResponse(undefined, f.s));
});

test('a successor negotiation preserves the original paid breach and cannot recall an assault', async () => {
  const { hungerResponseOperationReason } = await import('../src/hunger-response.js');
  const f = fixture(); fundBody(f.s, 'forest'); verified(f); const first = demand(f.s, 'renewal', 'forest');
  hungerResponseAction(f.s, 'life-hunger-response-accept', { id: first.id, sourceId: 'forest' }, f.api);
  assert.match(hungerResponseOperationReason(f.s, { actorId: 'renewal', kind: 'secure', siteId: 'forest' }), /withholds/);
  f.evidence.forest = { ...harm(.7), convertedStock: 200 }; tick(f, 90); tick(f); assert.equal(first.status, 'breached');
  assert.equal(hungerResponseAction(f.s, 'life-hunger-response-renegotiate', { id: first.id }, f.api).ok, false);
  tick(f, 60); const result = hungerResponseAction(f.s, 'life-hunger-response-renegotiate', { id: first.id }, f.api); assert.equal(result.ok, true, result.message);
  assert.equal(hungerResponseAction(f.s, 'life-hunger-response-renegotiate', { id: first.id }, f.api).ok, false); assert.equal(first.status, 'breached'); assert.equal(first.paid, 70); assert.equal(f.s.hungerResponse.demands.filter(d => d.actorId === 'renewal' && d.siteId === 'forest').length, 2); assert.deepEqual(native(f.s), f.s.hungerResponse);
});
test('consumption and forced identity loss reach only native paid local investigations, not omniscient hostility',()=>{const f=fixture({});f.s.lifeAccount.receipts.push({sourceSystem:'unification',sourceId:'identity-test',eventId:'identity',at:0,siteId:'forest',domainId:null,outcome:'unified-living',people:10,coercive:true,legacyLossRef:null});tick(f);const pending=report(f.s,'renewal','forest');assert(pending);assert.equal(pending.evidence,null);tick(f);const verifiedReport=report(f.s,'renewal','forest');assert.equal(verifiedReport.evidence.unified,10);assert.equal(verifiedReport.evidence.forcedUnified,10);assert.equal(verifiedReport.evidence.residentsLost,0);assert(verifiedReport.paid>0);assert.deepEqual(native(f.s),f.s.hungerResponse);});
test('domain identity ranges require a known supplied gateway and paid investigation, with no phantom deaths',()=>{const f=fixture({});f.s.domainUnification={jobs:[{id:'domain-job',domainId:'europe',siteId:'forest',count:100,processed:100}]};f.s.lifeAccount.sourceRanges=[{sourceSystem:'domain-unification',sourceId:'domain-job',domainId:'europe',siteId:null,outcome:'unified-living',people:100,coercive:true}];f.s.planetaryScale.links=[{id:'paid-link',fromId:'site:forest',toId:'domain:europe',active:true,health:1,capitalKg:100}];f.s.planetaryScale.districts=[{id:'paid-domain',regionId:'domain:europe',operating:true,rightsValid:true,operatingFactor:1,capitalKg:500}];f.api.nativeTargetVisible=()=>true;const before=f.s.campaign.factions.renewal.biomass;tick(f);let r=report(f.s,'renewal','forest');assert(r);assert.equal(r.evidence,null);assert(f.s.campaign.factions.renewal.biomass<before);tick(f);r=report(f.s,'renewal','forest');assert.equal(r.evidence.unified,100);assert.equal(r.evidence.forcedUnified,100);assert.equal(r.evidence.residentsLost,0);assert.deepEqual(r.evidence.domainIdentities,[{domainId:'europe',unified:100,forcedUnified:100}]);assert(demand(f.s,'renewal','forest'));assert.deepEqual(native(f.s),f.s.hungerResponse);});
test('disconnected or currently invisible domain identity does not launch an omniscient inquiry',()=>{for(const hidden of [false,true]){const f=fixture({});f.s.domainUnification={jobs:[{id:'domain-job',domainId:'europe',siteId:'forest',count:100,processed:100}]};f.s.lifeAccount.sourceRanges=[{sourceSystem:'domain-unification',sourceId:'domain-job',domainId:'europe',siteId:null,outcome:'unified-living',people:100,coercive:true}];f.s.planetaryScale.links=hidden?[{fromId:'site:forest',toId:'domain:europe',active:true,health:1,capitalKg:100}]:[];f.s.planetaryScale.districts=[{regionId:'domain:europe',operating:true,rightsValid:true,operatingFactor:1,capitalKg:500}];f.api.nativeTargetVisible=()=>!hidden;tick(f);assert.equal(report(f.s,'renewal','forest'),undefined);}});
test('fresh witnessed forced domain identity ends satisfied posture after an earlier fulfilled promise',async()=>{const {hungerResponsePosture}=await import('../src/hunger-response.js');const f=fixture();fundBody(f.s,'forest');verified(f);const d=demand(f.s,'renewal','forest');assert(hungerResponseAction(f.s,'life-hunger-response-accept',{id:d.id,sourceId:'forest'},f.api).ok);for(let i=0;i<10;i++)tick(f);assert.equal(d.status,'fulfilled');assert.equal(hungerResponsePosture(f.s,'renewal','forest'),'satisfied');f.s.domainUnification={jobs:[{id:'domain-job',domainId:'europe',siteId:'forest',count:100,processed:100}]};f.s.lifeAccount.sourceRanges=[{sourceSystem:'domain-unification',sourceId:'domain-job',domainId:'europe',siteId:null,outcome:'unified-living',people:100,coercive:true}];f.s.planetaryScale.links=[{fromId:'site:forest',toId:'domain:europe',active:true,health:1,capitalKg:100}];f.s.planetaryScale.districts=[{regionId:'domain:europe',operating:true,rightsValid:true,operatingFactor:1,capitalKg:500}];f.api.nativeTargetVisible=()=>true;const paid=report(f.s,'renewal','forest').paid;tick(f,90);tick(f);assert(report(f.s,'renewal','forest').paid>paid);assert.equal(report(f.s,'renewal','forest').evidence.forcedUnified,100);assert.notEqual(hungerResponsePosture(f.s,'renewal','forest'),'satisfied');assert.equal(d.status,'fulfilled');assert.deepEqual(native(f.s),f.s.hungerResponse);});
