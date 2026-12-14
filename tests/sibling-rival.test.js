import {projectPre16Evidence} from './helpers/legacy-evidence-projection.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, restoreGame, act, ORGANS, getView } from '../src/engine.js';
import { DISCOVERIES } from '../src/content.js';
import { addGroup, forcesTick, validateForceReservationLinks, groupsAvailable } from '../src/forces.js';
import { siblingTick, siblingLoseSite, siblingHasSupport, siblingKnows, siblingMaintenanceFactor, siblingDefense, syncSibling, validateSiblingForceLinks } from '../src/sibling.js';
import { planSiblingRival, siblingRivalTick, siblingRivalAction, siblingRivalLandReason, restoreSiblingRivalry, endSiblingRival, SIBLING_RIVAL, siblingRivalView } from '../src/sibling-rival.js';
import { siblingCompetitionPanel } from '../src/sibling-ui.js';
import { rememberedLife } from '../src/epilogue.js';
const at=(s,id)=>s.sites.find(t=>t.id===id),near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} vs ${b}`);
const notes=[];
const api={note:(s,text)=>notes.push(text),counts:()=>Object.fromEntries(ORGANS.map(o=>[o.id,0])),tissue:()=>Object.fromEntries(ORGANS.map(o=>[o.id,[]])),militaryStrategy:()=>null,motherHasSupport:()=>false,siblingHasSupport,siblingKnows,siblingMaintenanceFactor,siblingDefense,siblingLoseSite};
function install(t,counts){for(const[id,n]of Object.entries(counts)){t.organs[id]=n;t.organCosts[id]=Array.from({length:n},(_,i)=>Math.ceil(ORGANS.find(o=>o.id===id).cost*1.25**i));}}
function fixture(personality='cultivator',envoyAt='uplands'){
 const s=createGame(),source=at(s,'uplands'),target=at(s,'archipelago');s.campaign.act=4;s.campaign.city.status='aided';s.elapsed=500;
 Object.assign(source,{owner:'sibling',owned:false,discovered:true,biomass:1000,feedstock:0});install(source,{heart:1,collector:5,feeder:4,nursery:1,cortex:1,senses:1});
 Object.assign(s.sibling,{awakened:true,awakenedAt:120,personality,holdings:[source.id],knownSites:[source.id,...source.neighbors],discoveries:DISCOVERIES.map(d=>d.id),earned:3000,biomass:1000,cooldown:0});
 const envoy=addGroup(s,{actorId:'sibling',formId:'envoy',capital:[60],siteId:envoyAt,biomass:20});source.biomass-=80;s.sibling.spent+=80;syncSibling(s);
 return {s,source,target,envoy};
}
function tick(s,dt=1,factor=1){s.elapsed+=dt;siblingRivalTick(s,Object.fromEntries(s.sibling.holdings.map(id=>[id,{projectFactor:factor}])),dt,api);syncSibling(s);}
function arrive(s,envoy){for(let i=0;i<1000&&envoy.location.kind==='travel';i++){s.elapsed+=.25;forcesTick(s,{},.25,api);siblingRivalTick(s,{uplands:{projectFactor:1}},.25,api);}syncSibling(s);assert.equal(envoy.location.kind,'site');}
function paidClaim(personality='cultivator',envoyAt='archipelago'){const x=fixture(personality,envoyAt);assert.equal(planSiblingRival(x.s,api),true);syncSibling(x.s);return {...x,p:x.s.sibling.rivalry.plan};}
function playerCorridor(s){for(const id of ['quarry','city','coast']){const t=at(s,id);t.owned=true;t.discovered=true;t.biomass=500;install(t,{heart:1,collector:2});}at(s,'hollow').biomass=3000;s.discoveries.push(...['rooting','language','sovereignty','continental'].filter(id=>!s.discoveries.includes(id)));}

test('the plan spends a named local reserve and physically dispatches an existing envoy; no aggregate credit or free group',()=>{
 const {s,source,target,envoy}=fixture(),opening=source.biomass,identities=s.forces.groups.map(g=>g.id),knowledge=[...s.sibling.discoveries];notes.length=0;
 assert.equal(planSiblingRival(s,api),true);near(source.biomass,opening-240);assert.equal(envoy.location.kind,'travel');assert.equal(envoy.location.to,target.id);assert.equal(target.owner,null);assert.deepEqual(s.forces.groups.map(g=>g.id),identities);assert.deepEqual(s.sibling.discoveries,knowledge);assert.match(notes[0],/240 biomass.*actual reserve/);assert.match(notes[0],/at least 30 seconds/);
 const other=fixture();other.source.biomass=1;other.s.sibling.biomass=1e9;assert.equal(planSiblingRival(other.s,api),false);
});
test('actual passage, notice window, reserved envoy and local power gate every construction step',()=>{
 const {s,envoy}=paidClaim('cultivator','uplands');tick(s,5);assert.equal(s.sibling.rivalry.plan.progress,0);arrive(s,envoy);
 const p=s.sibling.rivalry.plan;assert.equal(p.status,'claiming');assert.ok(p.reservationId);assert.equal(groupsAvailable(s,'sibling','envoy','archipelago').length,0);const before=p.progress;tick(s,20,0);assert.equal(p.progress,before);tick(s,10);assert.equal(p.progress,before+10);validateForceReservationLinks(s);validateSiblingForceLinks(s);
 assert.deepEqual(restoreGame(structuredClone(s)),s);
});
test('personality builds different paid actual bodies without adding a technology or liquid reward',()=>{
 for(const personality of ['cultivator','consumer']){const {s,target,p}=paidClaim(personality);const knowledge=[...s.sibling.discoveries];tick(s,30);assert.equal(p.progress,0);tick(s,180);assert.equal(p.status,'completed');assert.equal(target.owner,'sibling');assert.equal(target.organs.heart,1);assert.equal(target.organs.feeder,personality==='cultivator'?2:1);assert.equal(target.organs.collector,personality==='consumer'?2:1);assert.equal(target.biomass,0);assert.deepEqual(s.sibling.discoveries,knowledge);assert.equal(s.forces.reservations.length,0);const capital=Object.values(target.organCosts).flat().reduce((n,x)=>n+x,0);near(capital+p.lost,240);assert.deepEqual(restoreGame(structuredClone(s)),s);}
});
test('an accepted compromise hands over only the exact old body after the new paid heart is viable',()=>{
 const {s,source,target,p,envoy}=paidClaim();const originOwner=source.owner;assert.equal(siblingRivalAction(s,'sibling-rival-compromise',{},api).ok,true);assert.ok(siblingRivalLandReason(s,target));tick(s,30);tick(s,179);assert.equal(source.owner,originOwner);assert.equal(source.owned,false);assert.equal(target.owner,null);tick(s,1);
 assert.equal(p.status,'completed');assert.equal(target.owner,'sibling');assert.equal(target.organs.heart,1);assert.equal(source.owner,null);assert.equal(source.owned,true);assert.equal(envoy.actorId,'sibling');assert.equal(envoy.location.siteId,target.id);assert.deepEqual(s.sibling.holdings,[target.id]);near(p.cededStock,source.biomass);assert.ok(p.cededCapital>0);assert.equal(siblingRivalLandReason(s,target),'');
});
test('an actual paid player root conflicts with the rival claim, blocks compromise, and may still compete',()=>{
 const {s,target,p}=paidClaim();playerCorridor(s);const result=act(s,'colonize',{siteId:target.id});assert.equal(result.ok,true,result.message);const project=s.projects.find(j=>j.kind==='colonize'&&j.target===target.id);assert.ok(project?.cost>0);
 assert.equal(siblingRivalView(s).conflictingProjectId,project.id);assert.equal(siblingRivalAction(s,'sibling-rival-compromise',{},api).ok,false);assert.equal(siblingRivalAction(s,'sibling-rival-oppose',{},api).ok,true);tick(s,30);tick(s,180);assert.equal(p.status,'completed');assert.equal(target.owner,'sibling');assert.ok(getView(s).projectRates[project.id].reason.includes('Bracken'));assert.equal(s.projects.find(j=>j.id===project.id).progress,0);
});
test('accepted land promise blocks new player roots and explicit renunciation restores the choice',()=>{
 const {s,target}=paidClaim();playerCorridor(s);assert.equal(act(s,'sibling-rival-compromise').ok,true);const before=at(s,'hollow').biomass;assert.equal(act(s,'colonize',{siteId:target.id}).ok,false);near(at(s,'hollow').biomass,before);assert.equal(act(s,'sibling-rival-oppose').ok,true);assert.equal(act(s,'colonize',{siteId:target.id}).ok,true);
});
test('losing the actual support interrupts paid work without remote completion or refund',()=>{
 const {s,source,target,p}=paidClaim();tick(s,30);tick(s,60);const player=at(s,'hollow').biomass;assert.equal(siblingLoseSite(s,source.id,api),true);assert.equal(p.status,'abandoned');assert.equal(p.refunded,0);assert.equal(p.lost,240);tick(s,1000);assert.equal(target.owner,null);assert.equal(target.organs.heart,0);near(at(s,'hollow').biomass,player);assert.equal(s.forces.reservations.length,0);assert.deepEqual(restoreGame(structuredClone(s)),s);
});
test('a prior completed player claim is respected and only unworked source escrow can return',()=>{
 const {s,source,target,p}=paidClaim();tick(s,30);tick(s,60);const stock=source.biomass;target.owned=true;install(target,{heart:1});tick(s,1);assert.equal(p.status,'abandoned');near(p.refunded,160);near(source.biomass,stock+160);assert.equal(target.owned,true);assert.equal(target.organs.heart,1);
});
test('strict native save restoration rejects changed payments, false progress and orphaned reservations',()=>{
 const {s,p}=paidClaim();tick(s,30);tick(s,30);assert.deepEqual(restoreGame(structuredClone(s)),s);
 for(const mutate of [r=>r.plan.cost=1,r=>r.plan.progress=179,r=>r.plan.sourceId='hollow',r=>r.free=true]){const raw=structuredClone(s.sibling.rivalry);mutate(raw);assert.throws(()=>restoreSiblingRivalry(raw,s));}
 const orphan=structuredClone(s);orphan.sibling.rivalry={version:1,serial:0,plan:null};assert.throws(()=>validateForceReservationLinks(orphan));
 const legacy=structuredClone(s);legacy.version=14;legacy.sibling.version=2;delete legacy.sibling.rivalry;legacy.forces.reservations=[];const migrated=restoreGame(projectPre16Evidence(legacy));assert.equal(migrated.sibling.rivalry.plan,null);assert.equal(migrated.sites.find(t=>t.id==='archipelago').owner,null);
});
test('the automatic planner prioritizes its communicated Act IV objective over silent expansion',()=>{
 const {s,source}=fixture();siblingTick(s,{},.25,api);assert.ok(s.sibling.rivalry.plan);assert.equal(s.sibling.project,null);assert.equal(s.sibling.rivalry.plan.sourceId,source.id);
});
test('rival UI presents escaped claim, material compromise and both actions',()=>{
 const {s}=paidClaim();const rival=siblingRivalView(s);rival.targetName='<img src=x>';const html=siblingCompetitionPanel({awakened:true,fused:false,rival,formations:[],competition:{agreements:[],relations:[]}},{escape:v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),num:String});assert.match(html,/sibling-rival-compromise/);assert.match(html,/sibling-rival-oppose/);assert.match(html,/&lt;img/);assert.ok(!html.includes('<img'));
});
test('an awakened mind reaches the new objective using its autonomous paid development and actual group travel',()=>{
 const s=createGame();s.campaign.act=4;s.campaign.city.status='aided';s.elapsed=121;
 for(let i=0;i<32000&&!s.sibling.rivalry.plan;i++){s.elapsed+=.25;siblingTick(s,{},.25,api);forcesTick(s,{},.25,api);}
 const p=s.sibling.rivalry.plan;assert.ok(p,'the existing independent economy must fund its new objective');assert.equal(p.targetId,'archipelago');assert.equal(p.sourceId,'uplands');assert.equal(s.sibling.project,null);assert.ok(s.forces.groups.some(g=>g.id===p.envoyId&&g.actorId==='sibling'&&g.formId==='envoy'));assert.ok(s.sibling.spent>=240);for(let i=0;i<4000&&['travel','claiming'].includes(p.status);i++){s.elapsed+=.25;siblingTick(s,{},.25,api);forcesTick(s,{},.25,api);}assert.equal(p.status,'completed');assert.equal(at(s,p.targetId).owner,'sibling');syncSibling(s);assert.deepEqual(restoreGame(structuredClone(s)),s);
});

test('completed claims become history and the next funded location receives a new identity',()=>{
 const {s,p,target}=paidClaim();tick(s,30);tick(s,180);assert.equal(p.status,'completed');
 target.biomass=900;s.sibling.knownSites.push('abyss');syncSibling(s);
 assert.equal(planSiblingRival(s,api),false,'review time is a real pause');tick(s,90);
 assert.equal(planSiblingRival(s,api),true);const next=s.sibling.rivalry.plan;
 assert.equal(next.id,'rival-2');assert.equal(next.sourceId,'archipelago');assert.equal(next.targetId,'abyss');assert.equal(s.sibling.rivalry.history.length,1);assert.equal(s.sibling.rivalry.history[0].id,'rival-1');near(target.biomass,660);syncSibling(s);
 assert.deepEqual(restoreGame(structuredClone(s)),s);
});
test('an interrupted paid goal can be reconsidered after recovery without respawning its cost',()=>{
 const {s,p,target,source,envoy}=paidClaim();tick(s,30);tick(s,60);envoy.location={kind:'site',siteId:source.id};tick(s,1);assert.equal(p.status,'abandoned');const recovered=source.biomass;
 assert.equal(planSiblingRival(s,api),false);tick(s,180);assert.equal(planSiblingRival(s,api),true);
 assert.equal(s.sibling.rivalry.plan.id,'rival-2');near(source.biomass,recovered-240);assert.equal(target.owner,null);syncSibling(s);assert.deepEqual(restoreGame(structuredClone(s)),s);
});
test('legacy single-claim saves migrate without inventing another project or refund',()=>{
 const {s}=paidClaim();const raw=structuredClone(s.sibling.rivalry);delete raw.history;delete raw.reviewAt;delete raw.exchanges;raw.version=1;
 const restored=restoreSiblingRivalry(raw,s);assert.equal(restored.version,3);assert.equal(restored.plan.id,'rival-1');assert.deepEqual(restored.history,[]);assert.equal(restored.serial,1);
 const forged=structuredClone(s.sibling.rivalry);forged.history=[structuredClone(forged.plan)];assert.throws(()=>restoreSiblingRivalry(forged,s));
});

test('completed territorial exchange survives more than 24 later failed claims and exact save restoration',()=>{
 const {s,p,target,envoy}=paidClaim();assert.equal(siblingRivalAction(s,'sibling-rival-compromise',{},api).ok,true);tick(s,30);tick(s,180);
 const exchange=structuredClone(s.sibling.rivalry.exchanges[0]);assert.equal(exchange.count,1);near(exchange.cededStock,p.cededStock);near(exchange.cededCapital,p.cededCapital);
 target.biomass=900;s.sibling.knownSites.push('abyss');syncSibling(s);
 for(let i=0;i<30;i++){
  tick(s,180);assert.equal(planSiblingRival(s,api),true);if(envoy.location.kind==='travel')arrive(s,envoy);
  endSiblingRival(s,api,false,'The subsequent refuge plan was withdrawn.');assert.equal(s.sibling.rivalry.plan.status,'abandoned');syncSibling(s);
 }
 assert.equal(s.sibling.rivalry.history.length,24);assert.equal(s.sibling.rivalry.history.some(x=>x.id===p.id),false);
 assert.deepEqual(s.sibling.rivalry.exchanges,[exchange]);assert.equal(act(s,'speed',{value:s.speed}).ok,true);
 const restored=restoreGame(structuredClone(s));assert.deepEqual(restored,s);
 const text=rememberedLife(restored).join('\n');assert.ok(text.includes(`Bracken kept the territorial exchange: ${at(s,exchange.sourceId).name} passed to you`));assert.ok(text.includes(at(s,exchange.targetId).name));assert.equal(text.match(/Bracken kept the territorial exchange/g)?.length,1);
});

test('older rivalry records migrate only still-recorded completed exchanges without altering economic state',()=>{
 const {s}=paidClaim();assert.equal(siblingRivalAction(s,'sibling-rival-compromise',{},api).ok,true);tick(s,30);tick(s,180);
 const before=structuredClone(s),raw=structuredClone(s.sibling.rivalry);raw.version=2;delete raw.exchanges;
 const restored=restoreSiblingRivalry(raw,s);assert.deepEqual(restored.exchanges,s.sibling.rivalry.exchanges);assert.deepEqual(s,before);
 const repeated=structuredClone(raw);repeated.history=[structuredClone(repeated.plan)];repeated.serial=2;repeated.plan.id='rival-2';
 const combined=restoreSiblingRivalry(repeated,s);assert.equal(combined.exchanges.length,1);assert.equal(combined.exchanges[0].count,2);near(combined.exchanges[0].cededStock,2*raw.plan.cededStock);near(combined.exchanges[0].cededCapital,2*raw.plan.cededCapital);
 raw.plan.response='oppose';raw.plan.cededStock=0;raw.plan.cededCapital=0;assert.deepEqual(restoreSiblingRivalry(raw,s).exchanges,[],'absence of retained evidence cannot invent an old exchange');
});

test('durable exchanges reject duplicate routes, impossible totals and missing retained evidence',()=>{
 const {s}=paidClaim();assert.equal(siblingRivalAction(s,'sibling-rival-compromise',{},api).ok,true);tick(s,30);tick(s,180);
 for(const change of [r=>r.exchanges.push({...r.exchanges[0]}),r=>r.exchanges[0].targetId='hollow',r=>r.exchanges[0].cededCapital=0,r=>r.exchanges[0].cededStock++,r=>r.exchanges[0].count=r.serial+1,r=>r.exchanges=[],r=>delete r.exchanges]){const raw=structuredClone(s.sibling.rivalry);change(raw);assert.throws(()=>restoreSiblingRivalry(raw,s));}
 const before=structuredClone(s);const text=rememberedLife(s).join('\n');assert.equal(text.match(/Bracken kept the territorial exchange/g)?.length,1,'summary and recent plan cannot repeat the same success');assert.deepEqual(s,before);
});
