import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture,resupply,buildAll} from './fixtures/planetary-awakening-authored-v045.js';
import {planetaryAwakeningAction as act,restorePlanetaryAwakening as restore} from '../src/planetary-awakening.js';
import {planetaryMilestoneNews} from '../src/planetary-milestone-news.js';
import {planetaryNews} from '../src/planetary-invasion.js';
function cortexPending(){const f=fixture();assert(act(f.s,'planetary-awakening-commit',{stageId:'circulation',confirm:true},f.api).ok);f.advance(181);resupply(f);assert(act(f.s,'planetary-awakening-commit',{stageId:'cortex',architecture:'central',confirm:true},f.api).ok);return f;}
test('first maturation news requires actual paid work and keeps its original timestamp across views and ticks',()=>{
 const f=cortexPending();f.s._work=0;f.advance(181);assert.equal(planetaryMilestoneNews(f.s).length,0);f.s._work=1e16;f.advance(180);
 const receipt=structuredClone(f.s.planetaryAwakening.firstMaturations),news=planetaryNews(f.s);assert.equal(receipt.length,1);assert.equal(receipt[0].at,f.s.elapsed);assert.match(news[0].message,/cortical tissue has matured/);const before=JSON.stringify(f.s);assert.deepEqual(planetaryNews(f.s),news);assert.equal(JSON.stringify(f.s),before);f.advance(10);assert.deepEqual(f.s.planetaryAwakening.firstMaturations,receipt);assert.deepEqual(planetaryNews(f.s),news);assert.deepEqual(restore(f.s.planetaryAwakening,f.s,f.api),f.s.planetaryAwakening);
});
test('three bounded maturation receipts survive reclamation without repeats or invented legacy dates',()=>{
 const f=fixture();buildAll(f);assert.equal(planetaryMilestoneNews(f.s).length,3);const receipts=structuredClone(f.s.planetaryAwakening.firstMaturations);assert(act(f.s,'planetary-awakening-mode',{stageId:'cortex',mode:'reclaim',confirm:true},f.api).ok);f.advance(1);assert.deepEqual(f.s.planetaryAwakening.firstMaturations,receipts);assert.doesNotThrow(()=>restore(f.s.planetaryAwakening,f.s,f.api));
 delete f.s.planetaryAwakening.firstMaturations;assert.doesNotThrow(()=>restore(f.s.planetaryAwakening,f.s,f.api));f.advance(1);assert.equal(planetaryMilestoneNews(f.s).length,0);assert.deepEqual(f.s.planetaryAwakening.firstMaturations.map(e=>e.at),[null,null,null]);assert.doesNotThrow(()=>restore(f.s.planetaryAwakening,f.s,f.api));
});
test('first completed geological anchor uses its own receipt time and actual fixed scale',()=>{
 const s={elapsed:900,planetarySubstrate:{nodes:{eu_atlantic:{theaterId:'eu_atlantic',orders:[{id:'substrate-reconfigure-2',kind:'reconfigure',status:'completed',completedAt:300},{id:'substrate-reconfigure-1',kind:'reconfigure',status:'working',completedAt:null}],fixedScaffolds:[{orderId:'substrate-reconfigure-2',preparedKg:2e17,footprintKm2:2500}]}}}};
 const n=planetaryNews(s);assert.equal(n.length,1);assert.equal(n[0].at,300);assert.match(n[0].message,/2,500 km²/);assert.match(n[0].message,/200 quadrillion kg/);assert(!n[0].message.includes('Human'));s.elapsed+=100;assert.deepEqual(planetaryNews(s),n);
});
function witnesses(f,{known=true,production=1,supply=1}={}){const id=f.s.planetaryAwakening.stages.find(r=>r.id==='cortex').components[0].theaterId;f.s.planetaryWar={accounts:{[id]:{alarm:2,productionActive:production}},observations:known?[{id:'planetary-observation-1',theaterId:id,kind:'occupation',observedAt:f.s.elapsed}]:[],formations:[{id:'planetary-formation-2',theaterId:id,status:'active',personnel:30,equipmentUnits:1,supplyUnits:supply,fuelUnits:1}],events:[]};}
test('humans detecting the organism never grants private enemy strength or economy to maturation news',()=>{
 for(const options of [{},{known:false},{production:0},{supply:0}]){const f=cortexPending();witnesses(f,options);f.advance(180);const e=f.s.planetaryAwakening.firstMaturations[0];assert.equal(e.humanContext,null);const n=planetaryNews(f.s)[0];assert.doesNotMatch(n.message,/supplied defenders|Production continued|alarm|already-witnessed/);assert.equal(n.sourceLabel,'Body development record');assert.doesNotThrow(()=>restore(f.s.planetaryAwakening,f.s,f.api));}
});
test('legacy human context remains exact historical data but is not presented as received intelligence',()=>{
 const f=cortexPending();witnesses(f);f.advance(180);const e=f.s.planetaryAwakening.firstMaturations[0];e.humanContext={classification:'known-invasion',observationId:'planetary-observation-1',observedAt:e.at-180,observationKind:'occupation',formationId:'planetary-formation-2',personnel:30,alarm:2,productionActive:1};
 const original=structuredClone(f.s.planetaryAwakening);assert.deepEqual(restore(original,f.s,f.api),original);const news=planetaryNews(f.s);assert.doesNotMatch(news[0].message,/30 supplied defenders|Production continued|alarm/);assert.deepEqual(f.s.planetaryAwakening,original);f.s.planetaryWar=null;f.advance(1);assert.deepEqual(planetaryNews(f.s),news);assert.deepEqual(f.s.planetaryAwakening.firstMaturations,original.firstMaturations);
});
test('strict restoration rejects malformed, future, duplicate and unsupported milestone receipts',()=>{
 const f=fixture();buildAll(f);for(const change of [x=>x.firstMaturations.push(x.firstMaturations[0]),x=>x.firstMaturations[0].at=f.s.elapsed+1,x=>x.firstMaturations[0].at=0,x=>x.firstMaturations[0].matureKg=1e20,x=>x.firstMaturations[0].theaterId='unknown',x=>x.firstMaturations[0].extra=true,x=>x.firstMaturations[0].stageId='circulation',x=>x.firstMaturations[0].humanContext={classification:'omniscient'}]){const raw=structuredClone(f.s.planetaryAwakening);change(raw);assert.throws(()=>restore(raw,f.s,f.api));}
});
