import test from 'node:test';
import assert from 'node:assert/strict';
import {CREATURE_HORROR_PASSAGES as legacy} from '../src/creature-horror-content.js';
import {CREATURE_V076_HORROR_PASSAGES as added} from '../src/creature-horror-v076-content.js';
import {creatureHorrorCandidates,creatureHorrorNarrative} from '../src/creature-horror.js';
import {PLANETARY_THEATERS} from '../src/planetary-theater-content.js';
import {sample} from './helpers/creature-horror-projection-v076.js';
const triggers=[...new Set(legacy.map(p=>p.trigger))];
test('120 original continuations deepen all sixty stable body records; every new text is reachable',()=>{
 assert.equal(added.length,120);assert.equal(new Set(added.map(p=>p.id)).size,120);
 assert.equal(new Set([...legacy,...added].map(p=>p.body)).size,180);
 assert.equal(new Set(added.map(p=>p.trigger)).size,20);
 const seen=new Set(),records=new Set();
 for(const trigger of triggers){
  const group=added.filter(p=>p.trigger===trigger);assert.equal(group.length,6);
  for(const {id} of PLANETARY_THEATERS){
   const {s,api}=sample(trigger,id),before=structuredClone(s),record=creatureHorrorNarrative(s,{api})[0];
   assert.equal(record.trigger,trigger);assert.equal(record.passageIds.length,3);assert.equal(record.passageIds[0],record.passageId);records.add(record.passageId);
   const base=legacy.find(p=>p.id===record.passageId),expected=group.slice(base.variant*2,base.variant*2+2);
   assert.equal(record.body,`${record.place}. ${[base,...expected].map(p=>p.body).join(' ')}`);
   assert.deepEqual(record.passageIds,[base.id,...expected.map(p=>p.id)]);
   for(const p of expected){seen.add(p.id);assert(record.body.includes(p.body));}
   assert.deepEqual(creatureHorrorNarrative(s,{api})[0],record);assert.deepEqual(s,before);
  }
 }
 assert.equal(records.size,60);assert.equal(seen.size,120);
});
test('three legal mature circulation sites expose all six new circulation continuations',()=>{
 const seen=new Set();for(const id of ['ocn_n_atlantic','ocn_n_pacific','ocn_s_atlantic']){const {s,api}=sample('circulation',id),r=creatureHorrorNarrative(s,{api})[0];for(const id of r.passageIds.slice(1))seen.add(id);}
 assert.equal(seen.size,6,'No anatomy must be invented solely to make the extra prose reachable');
});
test('new prose is timeless projection, not a clock-driven new event or retained person',()=>{
 assert.deepEqual(creatureHorrorNarrative({elapsed:1e9}),[]);
 for(const trigger of triggers){const {s,api}=sample(trigger),a=creatureHorrorNarrative(s,{api});s.elapsed+=600;assert.deepEqual(creatureHorrorNarrative(s,{api}),a);}
 const lost=sample('disconnected');assert(!creatureHorrorCandidates(lost.s).some(c=>c.trigger==='disconnected'));
});
test('additional travel and injury text retains native dates, retrospective classification and real source refs',()=>{
 for(const trigger of ['arrival','returned','consumed','incorporated','artery','anchor']){const {s,api}=sample(trigger),r=creatureHorrorNarrative(s,{api})[0];assert.equal(r.current,false);assert.equal(r.historical,true);assert(r.sourceRefs.length);assert(r.passageIds.length===3);}
 const repair=sample('repair'),r=creatureHorrorNarrative(repair.s,{api:repair.api})[0];assert.equal(r.time,900);assert.equal(r.sourceRefs[0].receiptId,'repair-sa_southern');
 const returned=sample('returned');Object.assign(returned.s.planetaryAwakening.hunt.sorties[0],{recalled:true,intercepted:false,encounterResolved:false});assert.equal(creatureHorrorNarrative(returned.s)[0].trigger,'returned');
});
test('longer passages cannot displace urgent/current versus recent/historical source diversity or exceed row cap',()=>{
 const {s,api}=sample('cortex','eu_central');s.planetaryMetabolism={lastTickAt:1000,nodes:Object.fromEntries(['sa_southern','af_north','na_east'].map(id=>[id,{roles:{feeding:10},fuelKg:0,operatingFactor:0}]))};s.planetaryLunar=sample('arrival','arrival').s.planetaryLunar;
 const before=structuredClone(s),r=creatureHorrorNarrative(s,{api});assert.deepEqual(r.map(x=>x.trigger),['fieldHunger','arrival','cortex']);assert.equal(r.flatMap(x=>x.passageIds).length,9);assert.deepEqual(s,before);assert.deepEqual(creatureHorrorNarrative(s,{limit:0}),[]);assert(creatureHorrorNarrative(s,{api,limit:20}).length<=3);
});
