import test from 'node:test';
import assert from 'node:assert/strict';
import {CREATURE_HORROR_PASSAGES as legacy} from '../src/creature-horror-content.js';
import {CREATURE_V076_HORROR_PASSAGES as retired} from '../src/creature-horror-v076-content.js';
import {CREATURE_V078_HORROR_PASSAGES as scenes} from '../src/creature-horror-v078-content.js';
import {creatureHorrorCandidates,creatureHorrorNarrative} from '../src/creature-horror.js';
import {PLANETARY_THEATERS} from '../src/planetary-theater-content.js';
import {sample} from './helpers/creature-horror-projection-v076.js';

test('60 coherent replacement scenes cover every prior identity and all 20 native gates',()=>{
 assert.equal(scenes.length,60);
 assert.equal(new Set(scenes.map(p=>p.body)).size,60);
 assert.equal(new Set(scenes.map(p=>p.contentId)).size,60);
 assert.deepEqual(scenes.map(p=>[p.id,p.trigger,p.variant]),legacy.map(p=>[p.id,p.trigger,p.variant]));
 const oldText=new Set([...legacy,...retired].map(p=>p.body));
 for(const p of scenes){assert(!oldText.has(p.body));assert(p.body.length>140);assert(p.body.length<650);}
 const seen=new Set();
 for(const trigger of new Set(scenes.map(p=>p.trigger)))for(const {id} of PLANETARY_THEATERS){
  const {s,api}=sample(trigger,id),before=structuredClone(s),record=creatureHorrorNarrative(s,{api})[0];
  const p=scenes.find(p=>p.id===record.passageId),candidate=creatureHorrorCandidates(s,{api}).find(r=>r.trigger===trigger);
  assert.equal(record.body,`${record.place}. ${p.body}`);assert.equal(record.title,p.title);
  assert.deepEqual(record.passageIds,[p.id]);assert.equal(record.contentId,p.contentId);
  assert.equal(record.id,`${p.id}:${candidate.key}`);assert.equal(record.time,candidate.time);
  assert.deepEqual(record.sourceRefs,[candidate.proof]);assert.deepEqual(s,before);
  seen.add(record.contentId);assert.deepEqual(creatureHorrorNarrative(s,{api})[0],record);
  s.elapsed+=600;assert.deepEqual(creatureHorrorNarrative(s,{api})[0],record);
 }
 assert.equal(seen.size,60);
});
test('three valid circulation sites expose all three scenes without fictional anatomy',()=>{
 const seen=new Set();for(const id of ['ocn_n_atlantic','ocn_n_pacific','ocn_s_atlantic']){const {s,api}=sample('circulation',id);seen.add(creatureHorrorNarrative(s,{api})[0].contentId);}assert.equal(seen.size,3);
});
test('replacement prose keeps historical and current classifications and selection cap',()=>{
 for(const trigger of ['arrival','returned','consumed','incorporated','artery','anchor']){const {s,api}=sample(trigger),r=creatureHorrorNarrative(s,{api})[0];assert.equal(r.current,false);assert.equal(r.historical,true);assert(r.sourceRefs.length);}
 assert.deepEqual(creatureHorrorNarrative({elapsed:1e9}),[]);
 const {s,api}=sample('cortex','eu_central');s.planetaryMetabolism={lastTickAt:1000,nodes:Object.fromEntries(['sa_southern','af_north','na_east'].map(id=>[id,{roles:{feeding:10},fuelKg:0,operatingFactor:0}]))};s.planetaryLunar=sample('arrival','arrival').s.planetaryLunar;
 const before=structuredClone(s),r=creatureHorrorNarrative(s,{api});assert.deepEqual(r.map(x=>x.trigger),['fieldHunger','arrival','cortex']);assert.equal(r.flatMap(x=>x.passageIds).length,3);assert.deepEqual(s,before);assert.deepEqual(creatureHorrorNarrative(s,{limit:0}),[]);assert(creatureHorrorNarrative(s,{api,limit:20}).length<=3);
});
