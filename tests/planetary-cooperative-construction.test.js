import test from 'node:test';
import assert from 'node:assert/strict';
import {PLANETARY_PROGRAMMES,programmeShapeOperating} from '../scripts/helpers/planetary-campaign-planner.mjs';
const route={regionIds:['site:coast','a','b','c'],domainIds:['a','b','c']};
function organs(){return route.regionIds.flatMap(regionId=>(regionId==='b'?['circulation','cognition','industry','habitation']:regionId==='c'?['cultivation','circulation','cognition','habitation']:['cultivation','circulation','cognition']).map(role=>({regionId,role,areaKm2:['habitation','industry'].includes(role)?.3:2000,targetAreaKm2:role==='habitation'?1000:role==='industry'?100:2000,capitalKg:['habitation','industry'].includes(role)?150000:1e9,operating:true,health:1,operatingFactor:1})));}
const ready=ds=>programmeShapeOperating('cultivation-partnership',PLANETARY_PROGRAMMES['cultivation-partnership'],route.regionIds,route,ds);
test('paid operating optional cooperative buildings need not finish every construction target',()=>{
 const ds=organs(),before=structuredClone(ds);assert.equal(ready(ds),true);assert.deepEqual(ds,before,'No area, capital or construction target is changed.');
});
test('optional cooperative roles must still exist, be paid, healthy and operating',()=>{
 for(const mutation of [d=>d.capitalKg=0,d=>d.areaKm2=0,d=>d.operating=false,d=>d.health=.5,d=>d.operatingFactor=.1]){const ds=organs();mutation(ds.find(d=>d.role==='habitation'));assert.equal(ready(ds),false);}
 assert.equal(ready(organs().filter(d=>d.role!=='industry')),false);
});
test('unfinished or failed required cooperative service anatomy still blocks',()=>{
 for(const mutation of [d=>d.areaKm2=1999,d=>d.operating=false,d=>d.health=.5,d=>d.operatingFactor=.1]){const ds=organs();mutation(ds.find(d=>d.role==='circulation'));assert.equal(ready(ds),false);}
});
test('migration and conversion keep their full habitation targets',()=>{
 for(const rowId of ['migratory-unified','conversion-commonwealth']){
  const profile=PLANETARY_PROGRAMMES[rowId],ds=profile.roles.map(role=>({regionId:'a',role,areaKm2:role==='habitation'?.3:['cultivation','circulation','cognition'].includes(role)?2000:100,capitalKg:1e9,operating:true,health:1,operatingFactor:1}));
  assert.equal(programmeShapeOperating(rowId,profile,['a'],{domainIds:['a']},ds),false);ds.find(d=>d.role==='habitation').areaKm2=1000;assert.equal(programmeShapeOperating(rowId,profile,['a'],{domainIds:['a']},ds),true);
 }
});
