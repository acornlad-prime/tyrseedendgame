import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/engine.js';
import {advanceUntilAction as wait,advanceUntilQuote as quote,restoreAdvanceUntil} from '../src/advance-until.js';
import {lateWaitTargets,lateWaitOutcome} from '../src/late-wait.js';
import {fixture,resupply} from './fixtures/planetary-awakening-authored-v045.js';
import {planetaryAwakeningAction as organAction,planetaryAwakeningProof,restorePlanetaryAwakening} from '../src/planetary-awakening.js';
import {createPlanetaryAwakeningHunt,planetaryAwakeningHuntAction as huntAction,planetaryAwakeningHuntTick as huntTick,planetaryAwakeningHuntProof,restorePlanetaryAwakeningHunt} from '../src/planetary-awakening-hunt.js';
import {PLANETARY_THEATERS} from '../src/planetary-theater-content.js';
const pending=s=>(s.planetaryAwakening?.hunt?.sorties||[]).some(r=>r.status==='staging');
function start(f,ref,seconds=700){const result=wait(f.s,'advance-until-start',{kind:'completion',ref,maxSeconds:seconds},f.waitApi);assert(result.ok,result.reason);}
function finish(f,steps=3000){let r;for(let n=0;n<steps&&f.s.advanceUntil.active;n++)r=wait(f.s,'advance-until-step',{},f.waitApi);assert(!f.s.advanceUntil.active,'explicit quarter-step bound exhausted');return r;}
function roundtrip(s){assert.deepEqual(restoreAdvanceUntil(JSON.parse(JSON.stringify(s.advanceUntil)),s),s.advanceUntil);}

// Authored abundant initial banks and world-ready premise. Each organ and
// integration commitment is paid through native APIs, at quarter steps.
function integration(){
 const f=fixture(),raw={...f.s};Object.assign(f.s,createGame('hollow',{initializeLife:false,initializeMicrobial:false}),raw);
 for(const stageId of ['circulation','cortex','senses','predation']){resupply(f);const q=organAction(f.s,'planetary-awakening-commit',{stageId,architecture:'central',confirm:true},f.api);assert(q.ok,q.reason);f.advance(181,.25);}
 resupply(f);assert(organAction(f.s,'planetary-awakening-integrate',{mode:'parallel',confirm:true},f.api).ok);
 f.waitApi={observedThreats:()=>[],targetKnown:()=>true,pendingDecision:pending,integrationProof:s=>planetaryAwakeningProof(s,f.api,{ignoreIntegration:true}),stepQuarter:()=>f.advance(.25,.25)};
 f.ref=lateWaitTargets(f.s).find(t=>t.ref.startsWith('late-integration:')).ref;return f;
}
// Authored mature launch anatomy isolates the unchanged hunt owner. There is
// no completed hunt or supplied guidance in this initial state.
function hunt(){
 const ids=PLANETARY_THEATERS.slice(0,6).map(t=>t.id),s=createGame('hollow',{initializeLife:false,initializeMicrobial:false});s.elapsed=1000;
 s.planetaryMetabolism={nodes:Object.fromEntries(ids.map(id=>[id,{operatingFactor:1,fuelKg:1e12}]))};
 s.planetaryAwakening={hunt:createPlanetaryAwakeningHunt(),stages:[{id:'predation',mode:'active',components:ids.map(theaterId=>({theaterId,targetKg:8e12,livingKg:8e12,workKg:16e12,startedAt:0,operatingFactor:1,status:'mature'}))}],pools:Object.fromEntries(ids.map(id=>[id,{fuelKg:1e12,fuelSpentKg:0,workKg:0,workFuelKg:0,lostKg:0,retiredWorkKg:0}]))};
 s.planetaryAwakening.hunt.observed=true;s.planetaryAwakening.hunt.observedAt=s.elapsed;let support=1,work=1;
 const api={planetaryAwakeningHuntOrganFactor:()=>1,planetaryCognitionAttention:()=>({externalFactors:Object.fromEntries(ids.map(id=>[`awakening:hunt:${id}`,support]))}),takePlanetaryConstructionCapacity:(state,id,amount)=>{const b=state.planetaryMetabolism.nodes[id],paid=Math.min(amount*work,b.fuelKg/.008);b.fuelKg-=paid*.008;return {amountKg:paid};}};
 const waitApi={awakeningProof:s=>({stages:[{id:'predation',components:s.planetaryAwakening.stages[0].components.map(c=>({...c,operating:{capacityFactor:api.planetaryAwakeningHuntOrganFactor(s,c)}}))}]}),cognitionAttention:api.planetaryCognitionAttention,observedThreats:()=>[],targetKnown:()=>true,pendingDecision:pending,stepQuarter:s=>{s.elapsed+=.25;huntTick(s,.25,api);}};
 assert(huntAction(s,'planetary-awakening-hunt',{tactic:'fragment',confirm:true},api).ok);const record=s.planetaryAwakening.hunt.sorties[0];return {s,api,waitApi,record,setSupport:x=>support=x,setWork:x=>work=x,ref:phase=>'late-hunt:'+record.id+':'+phase};
}
function checkHunt(f){assert(planetaryAwakeningHuntProof(f.s).conserved);assert.deepEqual(restorePlanetaryAwakeningHunt(f.s.planetaryAwakening.hunt,f.s),f.s.planetaryAwakening.hunt);roundtrip(f.s);}

test('paid live integration reaches coherence through native work without claiming hunt or ending',()=>{
 const f=integration(),before=f.s.elapsed,work=f.s.planetaryAwakening.pools.eu_atlantic.workKg;start(f,f.ref,181);const result=finish(f);assert(result.completed,result.message);assert.equal(f.s.elapsed-before,180);assert.equal(f.s.planetaryAwakening.integration.activeSeconds,180);assert(f.s.planetaryAwakening.pools.eu_atlantic.workKg>work);assert.match(result.message,/hunt and final ending remain separate/);assert.equal(planetaryAwakeningProof(f.s,f.api).hunt.completed,false);assert.equal(f.s.ending,null);assert(planetaryAwakeningProof(f.s,f.api).conserved);assert.deepEqual(restorePlanetaryAwakening(f.s.planetaryAwakening,f.s,f.api),f.s.planetaryAwakening);roundtrip(f.s);
});

test('integration requires current native proof and never advances on stopped work or changed mode',()=>{
 const missing=integration();delete missing.waitApi.integrationProof;const snap=structuredClone(missing.s);assert.equal(quote(missing.s,{kind:'completion',ref:missing.ref,maxSeconds:60},missing.waitApi).ok,false);assert.deepEqual(missing.s,snap);
 const stopped=integration();stopped.s._work=0;start(stopped,stopped.ref,60);const at=stopped.s.elapsed,result=finish(stopped);assert.equal(result.summary.status,'blocked');assert.equal(stopped.s.elapsed-at,.25);assert.equal(stopped.s.planetaryAwakening.integration.activeSeconds,0);
 const changed=integration();start(changed,changed.ref,60);assert(organAction(changed.s,'planetary-awakening-integrate',{mode:'sequential',confirm:true},changed.api).ok);const before=changed.s.elapsed;assert.equal(finish(changed).summary.status,'blocked');assert.equal(changed.s.elapsed,before);
});

test('historical integration completion cannot substitute for current coherence or supply',()=>{
 const f=integration();start(f,f.ref,181);assert(finish(f).completed);const recorded=f.s.planetaryAwakening.integration.completedAt;f.s._attention=.25;f.advance(.25,.25);assert.equal(f.s.planetaryAwakening.integration.completedAt,recorded);assert(f.s.planetaryAwakening.integration.activeSeconds<180);assert.equal(lateWaitOutcome(f.s,f.ref),null);assert.equal(quote(f.s,{kind:'completion',ref:f.ref,maxSeconds:60},f.waitApi).ok,false);
});

test('native outbound and paid probe waits stop at their contact decisions, never commit capture',()=>{
 const f=hunt(),before=f.s.elapsed;assert(!lateWaitTargets(f.s).some(t=>t.ref.startsWith('late-organ:')),'deployed mature organs are not unfinished development');start(f,f.ref('reaching'));assert.equal(finish(f).summary.status,'decision');assert.equal(f.s.elapsed-before,600);assert.equal(f.record.status,'staging');assert.equal(f.record.encounter.committedAt,null);assert.deepEqual(f.record.cargo,{mineralKg:0,waterKg:0,carbonKg:0});checkHunt(f);
 assert(huntAction(f.s,'planetary-awakening-survey',{},f.api).ok);const probe=f.s.elapsed;start(f,f.ref('surveying'),61);assert.equal(finish(f).summary.status,'decision');assert.equal(f.s.elapsed-probe,60);assert(f.record.encounter.revealed);assert(f.record.encounter.surveyWorkKg>0);assert.equal(f.record.encounter.committedAt,null);checkHunt(f);
});

test('native capture loss stops before return; a separately selected return credits only actual cargo',()=>{
 const f=hunt();start(f,f.ref('reaching'));finish(f);assert(huntAction(f.s,'planetary-awakening-hunt-commit',{focus:'balanced'},f.api).ok);start(f,f.ref('intercepting'),721);const at=f.s.elapsed,result=finish(f);assert.equal(result.summary.status,'loss');assert.equal(f.s.elapsed-at,360);assert.equal(f.record.status,'returning');assert(f.record.loans.some(l=>l.lostKg>0));assert.equal(f.s.planetaryAwakening.hunt.cargo.carbonKg,0);checkHunt(f);
 const cargo={...f.record.cargo},back=f.s.elapsed;start(f,f.ref('returning'),601);const returned=finish(f);assert(returned.completed);assert.equal(f.s.elapsed-back,600);assert.equal(f.record.status,'returned');assert.deepEqual(f.s.planetaryAwakening.hunt.cargo,cargo);assert.match(returned.message,/coherence and the ending remain separate/);checkHunt(f);
});

test('recall ends the selected phase, while physical return never claims a captured hunt',()=>{
 const f=hunt();start(f,f.ref('reaching'));assert(huntAction(f.s,'planetary-awakening-recall',{},f.api).ok);const at=f.s.elapsed,old=finish(f);assert.equal(old.summary.status,'ended');assert.equal(f.s.elapsed,at);assert(!old.completed);
 start(f,f.ref('returning'),601);const result=finish(f);assert(result.completed);assert.match(result.message,/without a capture/);assert(!planetaryAwakeningHuntProof(f.s).completed);checkHunt(f);
});

test('zero paid guidance and empty carried fuel are blockers rather than automatic sacrifice',()=>{
 const f=hunt();start(f,f.ref('reaching'));finish(f);assert(huntAction(f.s,'planetary-awakening-hunt-commit',{focus:'balanced'},f.api).ok);f.setWork(0);start(f,f.ref('intercepting'),60);const at=f.s.elapsed,result=finish(f);assert.equal(result.summary.status,'blocked');assert.match(result.message,/no effective paid guidance/);assert.equal(f.s.elapsed-at,.25);assert.equal(f.record.guidanceSeconds,0);assert.equal(f.record.encounterResolved,false);
 const empty=hunt();empty.record.loans[0].fuelKg=0;const before=structuredClone(empty.s);assert.equal(quote(empty.s,{kind:'completion',ref:empty.ref('reaching'),maxSeconds:60},empty.waitApi).ok,false);assert.deepEqual(empty.s,before);
});

test('saved phase waits remain inert; missing or hidden sortie records never infer success',()=>{
 for(const change of [f=>{f.s.planetaryAwakening.hunt.sorties=[];},f=>{f.s.planetaryAwakening.hunt.observed=false;}]){const f=hunt();start(f,f.ref('reaching'));const saved=JSON.parse(JSON.stringify(f.s.advanceUntil)),at=f.s.elapsed;assert.deepEqual(restoreAdvanceUntil(saved,f.s),saved);change(f);const r=finish(f);assert(!r.completed);assert.equal(f.s.elapsed,at);assert.deepEqual(r.summary.after,{});}
});

test('a newly ordered probe remains selectable after paid staging maintenance, then stops on zero work',()=>{
 const f=hunt();start(f,f.ref('reaching'));finish(f);
 // Explicit native owner boundary: an ordinary staging maintenance interval is
 // possible outside bounded waiting. Its old zero factor is not probe work.
 f.s.elapsed+=.25;huntTick(f.s,.25,f.api);assert.equal(f.record.status,'staging');assert(huntAction(f.s,'planetary-awakening-survey',{},f.api).ok);f.setWork(0);start(f,f.ref('surveying'),60);const at=f.s.elapsed,result=finish(f);assert.equal(result.summary.status,'blocked');assert.match(result.message,/no effective shared work/);assert.equal(f.s.elapsed-at,.25);assert.equal(f.record.encounter.surveySeconds,0);
});

test('sub-epsilon positive native coherence is progress, not an invented stalled-work blocker',()=>{
 const f=integration();f.s._attention=.50000001;start(f,f.ref,.5);const first=wait(f.s,'advance-until-step',{},f.waitApi);assert(first.waiting,first.message);const value=f.s.planetaryAwakening.integration.activeSeconds;assert(value>0&&value<1e-7);const result=wait(f.s,'advance-until-step',{},f.waitApi);assert.equal(result.summary.status,'budget');assert(f.s.planetaryAwakening.integration.activeSeconds>value);assert(!result.completed);
});


for(const phase of ['surveying','intercepting'])test(`${phase} recovery uses current support and never refreshes stale guidance during admission`,()=>{
 const f=hunt();start(f,f.ref('reaching'));finish(f);assert(huntAction(f.s,phase==='surveying'?'planetary-awakening-survey':'planetary-awakening-hunt-commit',phase==='surveying'?{}:{focus:'balanced'},f.api).ok);
 start(f,f.ref(phase),5);assert(wait(f.s,'advance-until-step',{},f.waitApi).waiting);const progress=phase==='surveying'?f.record.encounter.surveySeconds:f.record.guidanceSeconds;assert(progress>0);
 f.setWork(0);const at=f.s.elapsed,stopped=finish(f);assert.equal(stopped.summary.status,'blocked');assert.equal(f.s.elapsed-at,.25);assert.equal(f.record.lastFactor,0);checkHunt(f);
 f.setWork(1);f.setSupport(0);let before=structuredClone(f.s);assert.equal(quote(f.s,{kind:'completion',ref:f.ref(phase),maxSeconds:.5},f.waitApi).ok,false);assert.deepEqual(f.s,before);
 f.setSupport(1);before=structuredClone(f.s);assert(quote(f.s,{kind:'completion',ref:f.ref(phase),maxSeconds:.5},f.waitApi).ok);assert.deepEqual(f.s,before);assert.equal(f.record.lastFactor,0);
 start(f,f.ref(phase),.5);assert.equal(f.s.elapsed,before.elapsed);assert.equal(f.record.lastFactor,0);checkHunt(f);assert(wait(f.s,'advance-until-step',{},f.waitApi).waiting);assert.equal(f.s.elapsed,before.elapsed+.25);assert((phase==='surveying'?f.record.encounter.surveySeconds:f.record.guidanceSeconds)>progress);checkHunt(f);assert.equal(finish(f).summary.status,'budget');assert.equal(f.record.status,phase);assert.equal(f.record.encounterResolved,false);
});
