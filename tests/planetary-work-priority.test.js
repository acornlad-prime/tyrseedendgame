import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,restoreGame,act,quotePlanetaryScale} from '../src/engine.js';
import {planetaryScaleAction as action,planetaryScaleTick as tick,planetaryScaleWorkCapacity,planetaryScaleTakeWork,planetaryScaleRegions,planetaryScaleBank,planetaryScaleView,restorePlanetaryScale} from '../src/planetary-scale.js';
import {regionalTransportAction,regionalTransportTick,restoreRegionalTransport} from '../src/regional-transport.js';
const regionId='site:granary';
function ready(){
 const s=createGame('hollow',{initializeMicrobial:false});s.campaign.act=4;s.event=null;s.hungerSovereignty.strategy='cultivation';
 Object.assign(s.sites.find(t=>t.id==='granary'),{owned:true,discovered:true,health:1,biomass:100000});
 for(const role of ['cultivation','circulation','cognition','industry'])assert.equal(action(s,'planetary-scale-seed',{regionId,sourceSiteId:'granary',role,mode:'service'}).ok,true);
 const api={planetaryScaleRegions,planetaryScaleBank,planetaryScaleWorkCapacity,planetaryScaleTakeWork,planetaryCivilizationAccess:()=>''};
 const d=s.planetaryScale.districts[0];assert.equal(action(s,'planetary-scale-supply',{districtId:d.id,amount:30000}).ok,true);
 s.elapsed++;tick(s,1);assert(planetaryScaleWorkCapacity(s,regionId)>0);
 assert.equal(action(s,'planetary-scale-adapt',{districtId:d.id,areaKm2:d.areaKm2}).ok,true);
 assert.equal(regionalTransportAction(s,'regional-fleet-build',{regionId,count:1},api).ok,true);
 return {s,api,d};
}
function run(f){f.s.elapsed++;const before=f.s.regionalTransport.batches[0].workRemainingKg,adapt=f.d.adaptationStockKg;tick(f.s,1);regionalTransportTick(f.s,1,f.api);return {fleet:before-f.s.regionalTransport.batches[0].workRemainingKg,adapt:adapt-f.d.adaptationStockKg,capacity:planetaryScaleWorkCapacity(f.s,regionId)};}
test('fleet-first redirects finite shared work, preserving paid stocks and old default',()=>{
 const a=ready(),b=ready();const initial=b.d.adaptationStockKg;
 assert.equal(action(b.s,'planetary-scale-work-priority',{regionId,priority:'fleet-first'}).ok,true);
 assert.equal(b.d.adaptationStockKg,initial);const old=run(a),fleet=run(b);
 assert(old.adapt>0);assert.equal(fleet.adapt,0);assert(fleet.fleet>old.fleet);
 for(const [f,x]of [[a,old],[b,fleet]]){assert(x.fleet+x.adapt<=x.capacity+1e-8);assert.doesNotThrow(()=>restorePlanetaryScale(f.s.planetaryScale,f.s));assert.doesNotThrow(()=>restoreRegionalTransport(f.s.regionalTransport,f.s,f.api));}
 assert.equal(Object.hasOwn(a.s.planetaryScale,'workPriorities'),false);
 assert.equal(action(b.s,'planetary-scale-work-priority',{regionId,priority:'adaptation-first'}).ok,true);assert(run(b).adapt>0);
});
test('a nearly complete hull reserves only remaining work and returns unused capacity to adaptation',()=>{
 const f=ready();f.s.regionalTransport.batches[0].workRemainingKg=.1;
 action(f.s,'planetary-scale-work-priority',{regionId,priority:'fleet-first'});const x=run(f);
 assert.equal(x.fleet,.1);assert(x.adapt>0);assert(x.fleet+x.adapt<=x.capacity+1e-8);
 const next=run(f);assert.equal(next.fleet,0);assert(next.adapt>0);
});
test('priority remains strict, optional and public, with explicit player tradeoffs',()=>{
 const f=ready(),old=structuredClone(f.s.planetaryScale);
 assert.deepEqual(restorePlanetaryScale(old,f.s),old);
 assert.equal(action(f.s,'planetary-scale-work-priority',{regionId,priority:'free-work'}).ok,false);
 assert.equal(action(f.s,'planetary-scale-work-priority',{regionId:'domain:africa',priority:'fleet-first'}).ok,false);
 action(f.s,'planetary-scale-work-priority',{regionId,priority:'fleet-first'});
 assert.deepEqual(restorePlanetaryScale(f.s.planetaryScale,f.s),f.s.planetaryScale);
 for(const priorities of [null,[],{unknown:'fleet-first'},{[regionId]:'free-work'}]){const raw=structuredClone(old);raw.workPriorities=priorities;assert.throws(()=>restorePlanetaryScale(raw,f.s));}
 const controls=planetaryScaleView(f.s).controls.filter(c=>c.action==='planetary-scale-work-priority');assert.equal(controls.length,2);assert(controls.every(c=>c.description.includes('preserved')));
 const plain=createGame();assert.deepEqual(restoreGame(structuredClone(plain)),plain);assert.equal(act(plain,'planetary-scale-work-priority',{regionId,priority:'fleet-first'}).ok,false);
 const q=quotePlanetaryScale(f.s,'planetary-scale-work-priority',{regionId,priority:'fleet-first'});assert.equal(q.ok,false,'Real engine retains regional permission guard absent a charter.');
});
