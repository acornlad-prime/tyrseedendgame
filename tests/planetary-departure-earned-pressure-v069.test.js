import test from 'node:test';import assert from 'node:assert/strict';import {performance} from 'node:perf_hooks';
import {restoreGame,act,quotePlanetaryInvasion,getView,advanceRealtime,realtimeStepSeconds} from '../src/engine.js';
import {planetaryAwakeningAttentionDemands} from '../src/planetary-awakening.js';
import {departureEarnedInput as fresh,DEPARTURE_EARNED_INPUT_SHA as sha} from './fixtures/departure-strategy-v069/earned-input.js';
const yes=r=>assert(r.ok,r.reason||r.message),sum=s=>planetaryAwakeningAttentionDemands(s).reduce((a,r)=>a+r.demand,0),close=(a,b)=>assert(Math.abs(a-b)<=Math.max(1e-6,Math.abs(a)*1e-9)),payload={theaterId:'sa_amazon',kind:'navigation',tier:'continental',confirm:true};
function quarter(s){if(s.paused)yes(act(s,'pause'));const at=s.elapsed;advanceRealtime(s,realtimeStepSeconds(s));assert.equal(s.elapsed-at,.25);if(!s.paused)yes(act(s,'pause'));}

test('earned final-act budgets distinguish available and constrained continental sources; both tiers remain explicit',()=>{
 const s=fresh(),before=JSON.stringify(s),full=quotePlanetaryInvasion(s,'planetary-awakening-prepare',payload),scout=quotePlanetaryInvasion(s,'planetary-awakening-prepare',{...payload,tier:'scout'});yes(full);yes(scout);
 assert.equal(full.structureKg,160e9);assert.equal(full.fuelKg,16e9);assert.equal(full.guardKg,40e9);assert.equal(full.attentionDemand,16e9);assert.equal(full.guardSeconds,720);assert.equal(scout.structureKg,4e9);assert.equal(scout.guardSeconds,240);assert.equal(scout.attentionDemand,400e6);
 assert(full.material.amountKg/s.planetaryMetabolism.nodes.sa_amazon.reserveKg>.4,'the full fold spends over40% of this actual available bank');
 assert.equal(quotePlanetaryInvasion(s,'planetary-awakening-prepare',{...payload,theaterId:'na_us'}).ok,false,'this native local reserve cannot fund the continental fold');
 assert.equal(quotePlanetaryInvasion(s,'planetary-awakening-prepare',{...payload,theaterId:'eu_atlantic'}).ok,false,'this native source cannot supply the continental guard column');
 assert(full.attention.projectedFactor>.26&&full.attention.projectedFactor<.28);assert(full.attention.canFinishThisWindow);assert.equal(full.attention.minimumGuardWindows,1);assert.equal(JSON.stringify(s),before,'quotes and their native attention shadow do not mutate the earned input');
});

test('a useful continental refit competes with working organs on the same earned native quarter-step',()=>{
 const baseline=fresh(),prepared=structuredClone(baseline),beforeDemand=sum(prepared);yes(act(prepared,'planetary-awakening-prepare',payload));close(sum(prepared)-beforeDemand,16e9);
 const baselineCapacity=quotePlanetaryInvasion(baseline,'planetary-awakening-prepare',payload).attention.currentCapacity;
 quarter(baseline);quarter(prepared);const r=prepared.planetaryAwakening.preparation[0],organ=s=>s.planetaryAwakening.stages.find(r=>r.id==='predation').components.find(c=>c.theaterId==='sa_amazon');
 assert(organ(baseline).operatingFactor>.9);assert(organ(prepared).operatingFactor<.26);assert(r.workKg>0);assert(r.suppliedSeconds>0&&r.suppliedSeconds<.1);assert(r.lastFactor>.26&&r.lastFactor<.28);assert(r.fuelSpentKg>0);assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(prepared))),prepared);
 console.log(JSON.stringify({evidence:'earned-native-quarter-step',inputSha256:sha,sourceElapsed:113361.75,branchElapsed:113362,preparation:'activate already-mature predation; one native quarter-step; pause',capacity:baselineCapacity,beforeAttention:beforeDemand,afterAttention:sum(prepared),baselineOrganSupport:organ(baseline).operatingFactor,preparedOrganSupport:organ(prepared).operatingFactor,refitWorkKg:r.workKg,refitSuppliedSeconds:r.suppliedSeconds,refitSupport:r.lastFactor}));
});

test('earned full view shares source-tier projection and is read-only',()=>{
 const s=fresh(),before=JSON.stringify(s),start=performance.now(),v=getView(s),ms=performance.now()-start;assert.equal(JSON.stringify(s),before);assert.equal(v.planetaryInvasion.awakening.preparation.sources.length,6);assert(v.planetaryInvasion.awakening.preparation.sources.every(r=>r.actions.length===4));console.log(JSON.stringify({evidence:'full-view-timing',inputSha256:sha,milliseconds:ms,sourceTierProjectionCount:12,shadowKind:'shallow independent awakening owner; no ticks or native actions'}));
});
