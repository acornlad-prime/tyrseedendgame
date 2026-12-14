import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/engine.js';
import {createAdvanceUntil,advanceUntilAction as wait,advanceUntilQuote as quote,advanceUntilView,restoreAdvanceUntil} from '../src/advance-until.js';
import {lateWaitTargets,lateWaitOutcome,lateWaitBlocker} from '../src/late-wait.js';
import {fixture as organFixture} from './fixtures/planetary-awakening-authored-v045.js';
import {planetaryAwakeningAction,planetaryAwakeningProof,restorePlanetaryAwakening} from '../src/planetary-awakening.js';
import {planetaryCognitionAction,planetaryCognitionTick,planetaryCognitionPlanSupport,planetaryCognitionAttentionDemand,createPlanetaryCognition,restorePlanetaryCognition} from '../src/planetary-cognition.js';
import {planetaryMetabolismTick,planetaryMetabolismAction,planetaryMetabolismProof,takePlanetaryConstructionCapacity} from '../src/planetary-metabolism.js';
import {planetaryWarAction,planetaryWarTick,planetaryWarHarvestAccess,restorePlanetaryWar} from '../src/planetary-war.js';
import {controlPlanetaryTheaterArea} from '../src/planetary-theaters.js';
import {fixture as warFixture,seed} from './fixtures/planetary-war-v047/authored.js';

// Authored owner-boundary scenarios, not an earned campaign. Initial banks,
// threat and source knowledge are authored. All selected commitments, paid
// development and plan preparation below are made by their native owners.
function organ(){
 const f=organFixture(),raw={...f.s};Object.assign(f.s,createGame('hollow',{initializeLife:false,initializeMicrobial:false}),raw);f.s.advanceUntil=createAdvanceUntil();
 assert(planetaryAwakeningAction(f.s,'planetary-awakening-commit',{stageId:'circulation',confirm:true},f.api).ok);
 const ref=lateWaitTargets(f.s)[0].ref,api={awakeningProof:s=>planetaryAwakeningProof(s,f.api,{ignoreIntegration:true}),observedThreats:()=>[],targetKnown:()=>true,stepQuarter:()=>f.advance(.25,.25)};
 return {...f,ref,waitApi:api};
}
function neural(){
 const s=warFixture(),b=seed(s,100000);b.operatingFactor=1;
 s.planetaryWar.formations=[{id:'authored-local-threat',theaterId:'sa_southern',status:'active',personnel:100,equipmentUnits:1200,supplyUnits:300,fuelUnits:150}];
 s.lifeAccount.receipts.push({sourceSystem:'swarm-raids',sourceId:'authored-prior-source',eventId:'processed',siteId:'coast',domainId:null,outcome:'consumed',people:1,at:0,coercive:true,legacyLossRef:null});
 s.planetaryCognition=createPlanetaryCognition(s);
 const api={attention:()=>100,usedAttention:state=>planetaryCognitionAttentionDemand(state),takePlanetaryConstructionCapacity,planetaryNeuralLocalConnection:()=>true};
 const action=planetaryCognitionAction(s,'planetary-cognition-plan',{theaterId:'sa_southern',kind:'warning-dispersal'},api);assert(action.ok,action.reason);
 const waitApi={planSupport:(s,id)=>planetaryCognitionPlanSupport(s,id,api),observedThreats:()=>[],targetKnown:()=>true,stepQuarter:state=>{state.elapsed+=.25;planetaryMetabolismTick(state,{},.25,api);planetaryCognitionTick(state,.25,api);}};
 return {s,api,waitApi,ref:'late-plan:'+action.planId};
}
function start(f,maxSeconds=300){const r=wait(f.s,'advance-until-start',{kind:'completion',ref:f.ref,maxSeconds},f.waitApi);assert(r.ok,r.reason);}
function run(f,max=1200){let r;for(let i=0;i<max&&f.s.advanceUntil.active;i++)r=wait(f.s,'advance-until-step',{},f.waitApi);assert(!f.s.advanceUntil.active,'explicit step budget exhausted');return r;}
function fakeOperation(){
 const s=createGame('hollow'),o={id:'owned-operation',sourceTheaterId:'sa_southern',targetTheaterId:'sa_southern',kind:'roundup',status:'fighting',startedAt:0,endedAt:null,route:{travelSeconds:1},reservationId:'paid-allocation',lostKg:0,requestedPeople:1,capturedPeople:0};
 s.planetaryWar={assaults:[o]};s.planetaryMetabolism={nodes:{},reservations:[{id:o.reservationId,operationId:o.id,status:'reserved',defenseKg:2000,fuelKg:100}]};s.planetaryTheaters={theaters:{sa_southern:{captured:0}}};
 return {s,o,ref:'late-operation:'+o.id,waitApi:{observedThreats:()=>[],targetKnown:()=>true,stepQuarter:s=>{s.elapsed+=.25;}}};
}

test('native paid organ work and biological age both finish at quarter steps without changing its material',()=>{
 const f=organ(),c=f.s.planetaryAwakening.stages[0].components[0],mass=c.livingKg,at=f.s.elapsed;start(f);
 const result=run(f);assert(result.completed);assert.equal(f.s.elapsed-at,180);assert.equal(c.workKg,mass*2);assert.equal(c.livingKg,mass);assert.match(result.message,/biological development/);assert(f.s.paused);
 assert(planetaryAwakeningProof(f.s,f.api).conserved);assert.deepEqual(restorePlanetaryAwakening(f.s.planetaryAwakening,f.s,f.api),f.s.planetaryAwakening);assert.deepEqual(restoreAdvanceUntil(JSON.parse(JSON.stringify(f.s.advanceUntil)),f.s),f.s.advanceUntil);
});

test('read-only authored work-ready boundary never claims biological maturity early or stalls its age clock',()=>{
 const f=organ(),c=f.s.planetaryAwakening.stages[0].components[0];
 // A deliberately authored numeric boundary, not a claim of earned work.
 c.workKg=c.livingKg*2;const before=structuredClone(f.s),t=lateWaitTargets(f.s).find(t=>t.ref===f.ref);assert(t.workReady);assert.match(t.name,/work ready; biological development remains/);assert.equal(t.remainingWorkKg,0);assert.equal(t.remainingBiologicalSeconds,180);assert.equal(lateWaitOutcome(f.s,f.ref),null);assert.deepEqual(f.s,before);
 start(f,31);assert.equal(run(f).summary.status,'budget');assert.equal(f.s.elapsed-before.elapsed,31);assert(!f.s.advanceUntil.last.message.includes('completed'));
});

test('supplied organ with stalled paid work stops after the existing 30-second no-progress bound',()=>{
 const f=organ();f.s._work=0;f.advance(180,.25);start(f,60);const result=run(f);assert.equal(result.summary.status,'blocked');assert.match(result.message,/30 game seconds/);assert.equal(result.summary.endedAt-result.summary.startedAt,30);
});

test('paused, unpaid and newly damaged organs stop before any extra native step',()=>{
 for(const change of [f=>{f.s.planetaryAwakening.stages[0].mode='rest';},f=>{const c=f.s.planetaryAwakening.stages[0].components[0];f.s.planetaryAwakening.pools[c.theaterId].fuelKg=0;}]){
  const f=organ();start(f);change(f);const before=f.s.elapsed,result=wait(f.s,'advance-until-step',{},f.waitApi);assert.equal(result.summary.status,'blocked');assert.equal(f.s.elapsed,before);assert.equal(quote(f.s,{kind:'completion',ref:f.ref,maxSeconds:60},f.waitApi).ok,false);
 }
 const f=organ();start(f);f.s.planetaryAwakening.stages[0].components[0].livingKg-=1;const at=f.s.elapsed,r=wait(f.s,'advance-until-step',{},f.waitApi);assert.equal(r.summary.status,'loss');assert.equal(f.s.elapsed,at);
});

test('a new repair cohort requires review rather than silently changing the selected organ commitment',()=>{
 const f=organ();start(f);f.s.planetaryAwakening.stages[0].components[0].pendingRepair={livingKg:1,workKg:0,startedAt:f.s.elapsed};const at=f.s.elapsed,r=wait(f.s,'advance-until-step',{},f.waitApi);assert.equal(r.summary.status,'blocked');assert.match(r.message,/separate repair commitment/);assert.equal(f.s.elapsed,at);
});

test('native neural preparation spends shared work and fuel then stops on its exact active record',()=>{
 const f=neural(),before=structuredClone(f.s.planetaryMetabolism.nodes.sa_southern);start(f,60);const result=run(f),p=f.s.planetaryCognition.plans[0];assert(result.completed);assert.equal(p.status,'active');assert.equal(p.preparedSeconds,30);assert(p.workKg>0&&p.fuelKg>0);assert(f.s.planetaryMetabolism.nodes.sa_southern.fuelKg<before.fuelKg);assert.match(result.message,/continuing operation/);assert.deepEqual(restorePlanetaryCognition(f.s.planetaryCognition,f.s),f.s.planetaryCognition);
});

test('neural idle/paused work is a blocker and disappearance never proves preparation',()=>{
 for(const change of [f=>{f.api.attention=()=>0;},f=>{f.s.planetaryWar.formations=[];f.s.planetaryWar.accounts={};}]){const f=neural();change(f);const before=structuredClone(f.s),q=quote(f.s,{kind:'completion',ref:f.ref,maxSeconds:60},f.waitApi);assert.equal(q.ok,false);assert(q.reason);assert.deepEqual(f.s,before);}
 const f=neural();start(f);f.s.planetaryCognition.plans=[];const at=f.s.elapsed,result=wait(f.s,'advance-until-step',{},f.waitApi);assert(!result.completed);assert.equal(f.s.elapsed,at);assert.match(result.message,/completion is not confirmed/);
});

test('operation completion requires its own won record, not withdrawal, defeat or disappearance',()=>{
 for(const status of ['won','withdrawn','defeated','missing']){const f=fakeOperation();start(f);f.waitApi.stepQuarter=s=>{s.elapsed+=.25;if(status==='missing')s.planetaryWar.assaults=[];else{f.o.status=status;f.o.endedAt=s.elapsed;}};const r=run(f);assert.equal(r.completed,status==='won');assert.equal(f.s.elapsed,.25);}
});

test('actual operation loss beats simultaneous completion and custody needs an explicit decision',()=>{
 const f=fakeOperation();start(f);f.waitApi.stepQuarter=s=>{s.elapsed+=.25;f.o.status='won';f.o.endedAt=s.elapsed;f.o.lostKg=1;};assert.equal(run(f).summary.status,'loss');
 const custody=fakeOperation();custody.o.status='custody';custody.s.planetaryTheaters.theaters.sa_southern.captured=1;const q=quote(custody.s,{kind:'completion',ref:custody.ref,maxSeconds:60},custody.waitApi);assert.equal(q.ok,false);assert.match(q.reason,/explicit disposition decision/);assert.equal(custody.s.elapsed,0);
});

test('custody guard waits only behind matching already committed processing, never creates a disposition',()=>{
 const f=fakeOperation();f.o.status='custody';f.s.planetaryTheaters.theaters.sa_southern.captured=1;f.s.planetaryMetabolism.nodes.sa_southern={fuelKg:100,operatingFactor:1,roles:{freight:1,synapse:1,feeding:1},processingOrder:{sourceSiteId:null,sourceDomainId:null,processedPeople:0,requestedPeople:1,workKg:0}};
 assert.equal(lateWaitBlocker(f.s,f.ref),'');f.s.planetaryMetabolism.nodes.sa_southern.processingOrder.sourceSiteId='other';assert.match(lateWaitBlocker(f.s,f.ref),/explicit disposition decision/);
});

test('late targets fail closed without current knowledge and hide after-metrics on lost connection',()=>{
 const f=organ(),before=structuredClone(f.s);assert(!advanceUntilView(f.s,{...f.waitApi,targetKnown:undefined}).targets.some(t=>t.ref.startsWith('late-')));assert.deepEqual(f.s,before);start(f);f.waitApi.targetKnown=()=>false;const r=wait(f.s,'advance-until-step',{},f.waitApi);assert.equal(r.summary.status,'blocked');assert.deepEqual(r.summary.after,{});assert.equal(f.s.elapsed,before.elapsed);
});

test('decision and observed warning still precede a simultaneous late completion',()=>{
 for(const kind of ['decision','threat']){const f=fakeOperation(),warnings=[];f.waitApi.observedThreats=()=>warnings;start(f);f.waitApi.stepQuarter=s=>{s.elapsed+=.25;f.o.status='won';f.o.endedAt=s.elapsed;if(kind==='decision')s.event={id:'real-choice'};else warnings.push({id:'new-observed-warning',message:'Visible threat.'});};assert.equal(run(f).summary.status,kind);}
});

// Finite capture uses the source owner's initial population; this test does not
// grant people or award a completed capture/disposition during preparation.
test('native capture duty stops for custody then finishes only after separately paid explicit processing',()=>{
 const s=warFixture(),id='sa_southern',body=seed(s,1e6),source=s.planetaryTheaters.theaters[id];body.operatingFactor=1;
 controlPlanetaryTheaterArea(s,id,source.initialAreaKm2,{sourceId:'authored-held-ground'});
 const api={planetaryWarHarvestAccess},population=source.population,out=planetaryWarAction(s,'planetary-roundup',{theaterId:id,defenseKg:10000,fuelKg:1000,people:1},api);assert(out.ok,out.reason);
 const o=s.planetaryWar.assaults.find(o=>o.id===out.operationId),f={s,ref:'late-operation:'+o.id,waitApi:{targetKnown:()=>true,observedThreats:()=>[],stepQuarter:state=>{state.elapsed+=.25;planetaryMetabolismTick(state,{},.25,api);planetaryWarTick(state,.25,api);}}};
 start(f,5);const held=run(f);assert.equal(held.summary.status,'blocked');assert.match(held.message,/explicit disposition/);assert.equal(o.status,'custody');assert.equal(source.captured,1);assert.equal(source.population,population-1);assert.equal(source.consumed,0);
 const ordered=planetaryMetabolismAction(s,'planetary-metabolism-process',{theaterId:id,people:1,confirm:true},api);assert(ordered.ok,ordered.reason);start(f,5);const done=run(f);assert(done.completed,done.message);assert.equal(o.status,'won');assert.equal(source.captured,0);assert.equal(source.consumed,1);assert(planetaryMetabolismProof(s,api).conserved);assert.deepEqual(restorePlanetaryWar(s.planetaryWar,s),s.planetaryWar);
});

test('restored late wait without a current-knowledge connection fails closed before any native step',()=>{
 const f=organ();start(f);const at=f.s.elapsed;f.s.advanceUntil=restoreAdvanceUntil(JSON.parse(JSON.stringify(f.s.advanceUntil)),f.s);delete f.waitApi.targetKnown;
 const result=wait(f.s,'advance-until-step',{},f.waitApi);assert.equal(result.summary.status,'blocked');assert.match(result.message,/knowledge/);assert.equal(f.s.elapsed,at);assert.deepEqual(result.summary.after,{});assert.deepEqual(result.summary.deltas,{});
});


test('organ recovery reads current native construction support without refreshing stale telemetry',()=>{
 const f=organ(),c=f.s.planetaryAwakening.stages[0].components[0];f.s._attention=0;f.advance(.25,.25);assert.equal(c.constructionFactor,0);
 let before=structuredClone(f.s);assert.equal(quote(f.s,{kind:'completion',ref:f.ref,maxSeconds:.5},f.waitApi).ok,false);assert.deepEqual(f.s,before);
 f.s._attention=1;before=structuredClone(f.s);assert(quote(f.s,{kind:'completion',ref:f.ref,maxSeconds:.5},f.waitApi).ok);assert.deepEqual(f.s,before);assert.equal(c.constructionFactor,0);
 start(f,.5);assert.equal(f.s.elapsed,before.elapsed);assert.equal(c.workKg,before.planetaryAwakening.stages[0].components[0].workKg);const first=wait(f.s,'advance-until-step',{},f.waitApi);assert(first.waiting);assert(c.workKg>0);assert.equal(f.s.elapsed,before.elapsed+.25);assert.deepEqual(restorePlanetaryAwakening(f.s.planetaryAwakening,f.s,f.api),f.s.planetaryAwakening);assert.deepEqual(restoreAdvanceUntil(JSON.parse(JSON.stringify(f.s.advanceUntil)),f.s),f.s.advanceUntil);assert.equal(run(f).summary.status,'budget');
});

test('paused neural work restarts from current support while a new unpaid native step still stops immediately',()=>{
 const f=neural(),p=f.s.planetaryCognition.plans[0],take=f.api.takePlanetaryConstructionCapacity;
 f.api.takePlanetaryConstructionCapacity=()=>({ok:false,reason:'Authored shared work is unavailable.'});start(f,5);const at=f.s.elapsed,stopped=run(f);assert.equal(stopped.summary.status,'blocked');assert.equal(f.s.elapsed-at,.25);assert.equal(p.status,'paused');assert.equal(p.preparedSeconds,0);
 f.api.attention=()=>0;let before=structuredClone(f.s);assert.equal(quote(f.s,{kind:'completion',ref:f.ref,maxSeconds:.5},f.waitApi).ok,false);assert.deepEqual(f.s,before);
 f.api.attention=()=>100;f.api.takePlanetaryConstructionCapacity=take;before=structuredClone(f.s);assert(quote(f.s,{kind:'completion',ref:f.ref,maxSeconds:.5},f.waitApi).ok);assert.deepEqual(f.s,before);assert.equal(p.status,'paused');start(f,.5);assert.equal(f.s.elapsed,before.elapsed);assert.equal(p.preparedSeconds,0);assert(wait(f.s,'advance-until-step',{},f.waitApi).waiting);assert(p.preparedSeconds>0);assert.equal(p.status,'preparing');assert.deepEqual(restorePlanetaryCognition(f.s.planetaryCognition,f.s),f.s.planetaryCognition);assert.deepEqual(restoreAdvanceUntil(JSON.parse(JSON.stringify(f.s.advanceUntil)),f.s),f.s.advanceUntil);assert.equal(run(f).summary.status,'budget');
});

test('idle neural preparation wakes only for current native work and retains its exact original sources',()=>{
 const f=neural(),p=f.s.planetaryCognition.plans[0],formations=f.s.planetaryWar.formations;f.s.planetaryWar.formations=[];f.s.planetaryWar.accounts={};f.waitApi.stepQuarter(f.s);assert.equal(p.status,'idle');
 let before=structuredClone(f.s);assert.equal(quote(f.s,{kind:'completion',ref:f.ref,maxSeconds:.5},f.waitApi).ok,false);assert.deepEqual(f.s,before);
 f.s.planetaryWar.formations=formations;before=structuredClone(f.s);assert(quote(f.s,{kind:'completion',ref:f.ref,maxSeconds:.5},f.waitApi).ok);assert.deepEqual(f.s,before);assert.equal(p.status,'idle');
 // Diagnostic branch changes no commitment: removing its original source
 // receipt must refuse even though native demand and attention are present.
 const missing=structuredClone(f.s);missing.lifeAccount.receipts=[];const snapshot=structuredClone(missing),support=planetaryCognitionPlanSupport(missing,p.id,f.api);assert.equal(support.ok,false);assert.match(support.reason,/original neural source/);assert.deepEqual(missing,snapshot);
 start(f,.5);const result=run(f);assert.equal(result.summary.status,'budget');assert(p.preparedSeconds>0);assert.equal(p.status,'preparing');assert.deepEqual(p.sources,before.planetaryCognition.plans[0].sources);assert.deepEqual(restorePlanetaryCognition(f.s.planetaryCognition,f.s),f.s.planetaryCognition);
});
