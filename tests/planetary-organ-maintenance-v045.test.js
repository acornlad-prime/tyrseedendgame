import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {restoreGame,step} from '../src/engine.js';
import {planetaryAwakeningAction as act,planetaryAwakeningQuote as quote,planetaryAwakeningMaintenance as budget,planetaryAwakeningView as view,planetaryAwakeningProof as proof,restorePlanetaryAwakening as restore,PLANETARY_ORGAN_MAINTENANCE as P} from '../src/planetary-awakening.js';
import {planetaryAwakeningPanel} from '../src/planetary-awakening-ui.js';
import {planetaryLocalFuelMaintenance as sharedBill} from '../src/planetary-local-fuel-maintenance.js';
import {planetaryMetabolismReserveFloor} from '../src/planetary-metabolism.js';
import {PLANETARY_AWAKENING as C} from '../src/planetary-awakening-content.js';
import {fixture,buildAll} from './fixtures/planetary-awakening-authored-v045.js';
const action='planetary-awakening-maintain',close=(a,b)=>assert(Math.abs(a-b)<=Math.max(128,Math.abs(b)*1e-10),`${a} != ${b}`);
function installed(){const f=fixture();assert(act(f.s,'planetary-awakening-commit',{stageId:'circulation',confirm:true},f.api).ok);f.advance(181);f.s._work=0;return f;}
const ids=f=>Object.keys(f.s.planetaryAwakening.pools);
function burnTo(f,id,fuelKg){const p=f.s.planetaryAwakening.pools[id];assert(fuelKg<=p.fuelKg);p.fuelSpentKg+=p.fuelKg-fuelKg;p.fuelKg=fuelKg;}
function enable(f){const before=structuredClone(f.s.planetaryAwakening.pools),native=structuredClone(f.s.planetaryMetabolism);assert(act(f.s,action,{enabled:true},f.api).ok);assert.deepEqual(f.s.planetaryAwakening.pools,before);assert.deepEqual(f.s.planetaryMetabolism,native);}

test('default-off and explicit enable make no material grant; a low pool pays the exact local export once',()=>{
 const f=installed(),id=ids(f)[0],m=f.s.planetaryAwakening;assert.equal(m.maintenance.enabled,false);
 for(const p of [{},{enabled:1},{enabled:false}])assert.equal(act(f.s,action,p,f.api).ok,false);
 burnTo(f,id,budget(f.s,id).rateKgPerSecond*100);const b=budget(f.s,id),body=f.s.planetaryMetabolism.nodes[id],reserve=body.reserveKg,exports=f.s.planetaryMetabolism.exports.length,lost=proof(f.s,f.api).lostKg;
 enable(f);f.advance(.25);close(reserve-body.reserveKg,b.shortfallKg);close(m.pools[id].fuelKg,b.desiredFuelKg-b.rateKgPerSecond*.25);assert.equal(m.maintenance.reviewCount,1);assert.equal(m.maintenance.lastResults.length,1);
 const result=m.maintenance.lastResults[0],receipt=m.pools[id].receipts.at(-1);assert.equal(result.paidKg,b.shortfallKg);assert.equal(result.receiptId,receipt.id);assert.equal(receipt.amountKg,b.shortfallKg);assert.deepEqual(f.s.planetaryMetabolism.exports.at(-1),receipt);assert.equal(f.s.planetaryMetabolism.exports.length,exports+1);assert.equal(proof(f.s,f.api).lostKg,lost);assert(proof(f.s,f.api).conserved);assert.deepEqual(restore(m,f.s,f.api),m);
 f.advance(P.reviewSeconds);assert.equal(m.maintenance.reviewCount,2);assert.equal(m.maintenance.lastResults.length,0);assert.equal(f.s.planetaryMetabolism.exports.length,exports+1);
});

test('empty and partly funded sources cannot veto independent payers or create unpaid fuel',()=>{
 const f=installed(),[poor,partial,rich]=ids(f);for(const id of ids(f))burnTo(f,id,0);
 const p=f.s.planetaryMetabolism.nodes[poor],q=f.s.planetaryMetabolism.nodes[partial],r=f.s.planetaryMetabolism.nodes[rich];p.reserveKg=0;
 const part=budget(f.s,partial),paid=part.rateKgPerSecond*70;q.reserveKg=part.protectedReserveKg+paid;const richBefore=r.reserveKg,richBudget=budget(f.s,rich),exports=f.s.planetaryMetabolism.exports.length;
 enable(f);f.advance(.25);const results=f.s.planetaryAwakening.maintenance.lastResults;assert.equal(results.length,3);assert.equal(p.reserveKg,0);assert.equal(f.s.planetaryAwakening.pools[poor].fuelKg,0);assert.equal(results.find(x=>x.theaterId===poor).paidKg,0);assert.match(results.find(x=>x.theaterId===poor).reason,/protected shared/);
 close(q.reserveKg,part.protectedReserveKg);close(results.find(x=>x.theaterId===partial).paidKg,paid);assert.match(results.find(x=>x.theaterId===partial).reason,/Partly funded/);close(f.s.planetaryAwakening.pools[partial].fuelKg,paid-part.rateKgPerSecond*.25);close(richBefore-r.reserveKg,richBudget.shortfallKg);assert.equal(f.s.planetaryMetabolism.exports.length,exports+2);
 const paidAfter=f.s.planetaryMetabolism.exports.length;f.advance(P.reviewSeconds);assert.equal(f.s.planetaryMetabolism.exports.length,paidAfter);assert(proof(f.s,f.api).conserved);assert.deepEqual(restore(f.s.planetaryAwakening,f.s,f.api),f.s.planetaryAwakening);
 const html=planetaryAwakeningPanel(view(f.s,f.api));assert.match(html,/Empty organ fuel: tissue is at risk/);assert.match(html,/maintenance enabled/);assert.match(html,/actually paid/);assert.match(html,/paid of/);assert(html.indexOf('Empty organ fuel')<html.indexOf('awakening-physical-ledger'));
});

test('shared field, brain, artery and substrate floor credits real shared fuel once, never dedicated pools',()=>{
 const f=installed(),[id,other]=ids(f),body=f.s.planetaryMetabolism.nodes[id];burnTo(f,id,0);body.fuelKg=123;
 f.s.planetaryNeuralSupport={holders:{[id]:{id,supportKg:1e15,grownKg:1e15,broods:[{kg:1e14}],retained:[],mode:'full'}}};
 f.s.planetarySubstrate.nodes={[id]:{plants:[{organicKg:1e15}],projects:[{status:'working',organicKg:1e14}]}};
 f.s.planetaryMetabolism.links=[{id:'actual-artery',fromId:id,toId:other,capitalKg:1e15,enabled:true}];
 const rate=sharedBill(f.s,id).fullHolderFuelKgPerSecond,b=budget(f.s,id),native=planetaryMetabolismReserveFloor(f.s,id);assert(b.sharedShortfallKg>native);close(b.protectedReserveKg,rate*P.sharedFloorSeconds-body.fuelKg);assert.equal(b.sharedRateKgPerSecond,rate);
 const savedPool=f.s.planetaryAwakening.pools[other].fuelKg;f.s.planetaryAwakening.pools[other].fuelKg=1e18;assert.equal(budget(f.s,id).protectedReserveKg,b.protectedReserveKg);f.s.planetaryAwakening.pools[other].fuelKg=savedPool;
 body.reserveKg=b.protectedReserveKg+1e9;assert.match(quote(f.s,'planetary-awakening-resupply',{theaterId:id,amountKg:1e9+1e6},f.api).reason,/protected shared/);assert.match(quote(f.s,'planetary-awakening-supply-all',{seconds:1800},f.api).reason,/protected shared/);
 enable(f);f.advance(.25);close(body.reserveKg,b.protectedReserveKg);assert.equal(body.fuelKg,123);assert.equal(f.s.planetaryAwakening.maintenance.lastResults[0].paidKg,1e9);assert(proof(f.s,f.api).conserved);
 body.fuelKg=rate*P.sharedFloorSeconds;assert.equal(budget(f.s,id).protectedReserveKg,native);
});

test('mixed installed modes and next-review mode changes use the actual current rate including reclamation',()=>{
 const f=fixture();buildAll(f);f.s._work=0;assert(act(f.s,'planetary-awakening-mode',{stageId:'senses',mode:'local'},f.api).ok);
 const m=f.s.planetaryAwakening,id=m.stages.find(r=>r.id==='cortex').components[0].theaterId;
 let expected=m.stages.flatMap(r=>r.components.filter(c=>c.theaterId===id).map(c=>c.livingKg*C.upkeepPerKgSecond*(r.mode==='active'?1:C.localUpkeepFactor))).reduce((a,b)=>a+b,0);assert.equal(budget(f.s,id).rateKgPerSecond,expected);
 for(const source of ids(f))burnTo(f,source,0);enable(f);f.advance(.25);const first=m.maintenance.reviewCount;assert(act(f.s,'planetary-awakening-mode',{stageId:'predation',mode:'reclaim',confirm:true},f.api).ok);
 expected=m.stages.flatMap(r=>r.components.filter(c=>c.theaterId===id).map(c=>c.livingKg*C.upkeepPerKgSecond*(r.mode==='active'?1:C.localUpkeepFactor))).reduce((a,b)=>a+b,0);assert.equal(budget(f.s,id).rateKgPerSecond,expected);
 burnTo(f,id,expected*100);const b=budget(f.s,id);f.advance(P.reviewSeconds);assert.equal(m.maintenance.reviewCount,first+1);const result=m.maintenance.lastResults.find(r=>r.theaterId===id);assert(result);close(result.requestedKg,b.desiredFuelKg-(b.fuelKg-b.rateKgPerSecond*(P.reviewSeconds-1))); // one-second authored steps; review runs before its tick debit.
 const current=view(f.s,f.api).maintenance.sources.find(r=>r.theaterId===id);assert.equal(current.rateKgPerSecond,budget(f.s,id).rateKgPerSecond);assert.equal(current.runwaySeconds,current.fuelKg/current.rateKgPerSecond);assert(current.modes.includes('reclaim'));assert(proof(f.s,f.api).conserved);assert.deepEqual(restore(m,f.s,f.api),m);
});

test('disable is reversible, stops all reviews and refunds no existing or spent fuel',()=>{
 const f=installed(),id=ids(f)[0];burnTo(f,id,0);enable(f);f.advance(.25);const m=f.s.planetaryAwakening,before=structuredClone(f.s);assert(act(f.s,action,{enabled:false},f.api).ok);before.planetaryAwakening.maintenance.enabled=false;assert.deepEqual(f.s,before);
 const reviews=m.maintenance.reviewCount,exports=f.s.planetaryMetabolism.exports.length,spent=m.pools[id].fuelSpentKg;burnTo(f,id,0);f.advance(11);assert.equal(m.maintenance.reviewCount,reviews);assert.equal(f.s.planetaryMetabolism.exports.length,exports);assert.equal(m.pools[id].fuelKg,0);assert(m.pools[id].fuelSpentKg>=spent);
 enable(f);f.advance(.25);assert.equal(m.maintenance.reviewCount,reviews+1);assert(m.pools[id].fuelKg>0);assert.deepEqual(restore(m,f.s,f.api),m);
 f.s.ending={id:'finished'};assert(act(f.s,action,{enabled:false},f.api).ok);assert.equal(act(f.s,action,{enabled:true},f.api).ok,false);
});

test('native export bounds stop later sources with an honest blocked result and no no-op receipts',()=>{
 const f=installed();for(const id of ids(f))burnTo(f,id,0);while(f.s.planetaryMetabolism.exports.length<255)f.s.planetaryMetabolism.exports.push({id:`authored-other:${f.s.planetaryMetabolism.exports.length}`});
 enable(f);f.advance(.25);const m=f.s.planetaryAwakening;assert.equal(f.s.planetaryMetabolism.exports.length,256);assert.equal(m.maintenance.lastResults.filter(r=>r.paidKg>0).length,1);assert.equal(m.maintenance.lastResults.filter(r=>r.paidKg===0).length,2);assert(m.maintenance.lastResults.filter(r=>r.paidKg===0).every(r=>/account is full/.test(r.reason)));
 f.advance(20);assert.equal(f.s.planetaryMetabolism.exports.length,256);assert(m.maintenance.lastResults.every(r=>r.paidKg===0&&r.receiptId===null));assert.deepEqual(restore(m,f.s,f.api),m);
});

test('pending native-body exports also reserve their bounded account slots',()=>{
 const f=installed();for(const id of ids(f))burnTo(f,id,0);while(f.s.planetaryMetabolism.exports.length<255)f.s.planetaryMetabolism.exports.push({id:`authored-other:${f.s.planetaryMetabolism.exports.length}`});f.s.planetaryMetabolism.shipments.push({kind:'native-body-supply',status:'travelling'});
 enable(f);f.advance(.25);assert.equal(f.s.planetaryMetabolism.exports.length,255);assert.equal(f.s.planetaryAwakening.maintenance.lastResults.length,3);assert(f.s.planetaryAwakening.maintenance.lastResults.every(r=>r.paidKg===0&&/account is full/.test(r.reason)));
});

test('exact optional review-state restoration rejects forged flags, times, results and receipts',()=>{
 const f=installed();enable(f);burnTo(f,ids(f)[0],0);f.advance(.25);const m=f.s.planetaryAwakening;assert.deepEqual(restore(m,f.s,f.api),m);
 for(const corrupt of [r=>r.maintenance.enabled=1,r=>r.maintenance.nextReviewAt=f.s.elapsed+11,r=>r.maintenance.lastReviewAt=null,r=>r.maintenance.reviewCount=-1,r=>r.maintenance.lastResults[0].paidKg++,r=>r.maintenance.lastResults[0].receiptId='invented',r=>r.maintenance.lastResults[0].requestedKg=0,r=>r.maintenance.lastResults.push({...r.maintenance.lastResults[0]}),r=>r.maintenance.extra=true]){const r=structuredClone(m);corrupt(r);assert.throws(()=>restore(r,f.s,f.api),/Invalid planetary awakening/);}
 const old=structuredClone(m);delete old.maintenance;assert.deepEqual(restore(old,f.s,f.api),old);f.s.planetaryAwakening=old;const before=JSON.stringify(f.s);assert.equal(view(f.s,f.api).maintenance.enabled,false);assert.equal(JSON.stringify(f.s),before);
 const html=planetaryAwakeningPanel(view(f.s,f.api));assert.match(html,/Maintain installed planetary organs/);assert.match(html,/Review 1,800 seconds of source-local organ supply/);assert.match(html,/current operating modes/);assert.match(html,/spent fuel is not refunded/);assert.doesNotMatch(html,/seconds at full organ upkeep/);
});

test('immutable earned boundary stays exactly restorable and an opt-in native microstep preserves all earlier loss',()=>{
 const path=new URL('./fixtures/planetary-mind-v045/earned-world-harvest-canonical-upkeep-boundary-v1.json.gz.b64',import.meta.url),bytes=gunzipSync(Buffer.from(fs.readFileSync(path,'utf8').trim(),'base64'));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),'b28a8d8a250ff87c141a4b71092a7682a7fb7e9598ae605a524bcd9798ccbfcb');
 const s=restoreGame(JSON.parse(bytes)),saved=JSON.stringify(s),lost=proof(s).lostKg;assert.deepEqual(restoreGame(JSON.parse(saved)),s);assert.equal(view(s).maintenance.enabled,false);assert.equal(JSON.stringify(s),saved);
 assert(act(s,action,{enabled:true}).ok);assert.equal(proof(s).lostKg,lost);step(s,.25/s.speed);assert(s.planetaryAwakening.maintenance.reviewCount===1);assert(proof(s).lostKg>=lost);assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))),s);
});
