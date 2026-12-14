import test from 'node:test';
import {sample} from './helpers/creature-horror-projection-v076.js';
import assert from 'node:assert/strict';
import {CREATURE_HORROR_PASSAGES} from '../src/creature-horror-content.js';
import {creatureHorrorCandidates,creatureHorrorNarrative} from '../src/creature-horror.js';
import {PLANETARY_THEATERS} from '../src/planetary-theater-content.js';
import {causalBodyNarrative} from '../src/causal-body-narrative.js';
import {earthObserversView} from '../src/earth-observers.js';
import {earthObserversPanel} from '../src/earth-observers-ui.js';
import {starterAuthored} from './helpers/planetary-starter-authored.js';
// Deliberately authored projection states, not earned campaigns or restore fixtures.
const triggers=[...new Set(CREATURE_HORROR_PASSAGES.map(p=>p.trigger))];
test('60 distinct original bodies and stable identities, all 20 contracts and all 60 variants reachable',()=>{
 assert.equal(CREATURE_HORROR_PASSAGES.length,60);
 assert.equal(new Set(CREATURE_HORROR_PASSAGES.map(p=>p.id)).size,60);
 assert.equal(new Set(CREATURE_HORROR_PASSAGES.map(p=>p.body)).size,60);
 const seen=new Set();
 for(const trigger of triggers){
  for(const {id} of PLANETARY_THEATERS){
   const {s,api}=sample(trigger,id),before=structuredClone(s),got=creatureHorrorNarrative(s,{api});
   assert(creatureHorrorCandidates(s,{api}).some(r=>r.trigger===trigger),trigger);
   assert.equal(got[0].trigger,trigger,trigger);seen.add(got[0].passageId);
   assert.deepEqual(creatureHorrorNarrative(s,{api}),got);assert.deepEqual(s,before);
  }
 }
 assert.equal(seen.size,60,'Every passage appears through normal deterministic selection, not a test-only override');
});
test('fresh/unknown states cannot supply a passage; clock-only changes cannot select another variant',()=>{
 assert.deepEqual(creatureHorrorNarrative({elapsed:1e12}),[]);
 for(const trigger of triggers){const {s,api}=sample(trigger),a=creatureHorrorNarrative(s,{api});s.elapsed+=100;assert.deepEqual(creatureHorrorNarrative(s,{api}),a,trigger);}
 const {s}=sample('disconnected');assert(!creatureHorrorCandidates(s).some(r=>r.trigger==='disconnected'));
});
test('each contract fails when its required native evidence is removed',()=>{
 for(const trigger of triggers){const {s,api}=sample(trigger),m=s.planetaryAwakening,c=m?.stages?.[0]?.components[0],p=m?.pools?.sa_southern;
  if(c)p.receipts=[];
  else if(trigger==='anchor')s.planetarySubstrate.nodes.sa_southern.fixedScaffolds=[];
  else if(trigger==='departure')s.planetaryLunar.expeditions[0].departedAt=null;
  else if(trigger==='arrival')s.planetaryLunar.assets=[];
  else if(trigger==='returned')m.hunt.sorties[0].loans[0].returnedKg=0;
  else if(trigger==='consumed'||trigger==='incorporated')s.lifeAccount.receipts[0].outcome='missing';
  else if(trigger==='artery')s.planetaryMetabolism.links[0].lostKg=0;
  else if(trigger==='fieldHunger')s.planetaryMetabolism.nodes.sa_southern.fuelKg=1;
  assert(!creatureHorrorCandidates(s,{api}).some(r=>r.trigger===trigger),trigger);
 }
});
test('physical transitions discriminate work, repair, loss, deployment and fuel',()=>{
 const {s,api}=sample('cortex'),r=s.planetaryAwakening.stages[0],c=r.components[0],p=s.planetaryAwakening.pools.sa_southern;
 c.workKg=0;assert(!creatureHorrorCandidates(s,{api}).some(x=>x.trigger==='cortex'));
 c.workKg=200;c.startedAt=999;p.receipts[0].at=999;assert(!creatureHorrorCandidates(s,{api}).some(x=>x.trigger==='cortex'));
 c.startedAt=0;p.receipts[0].at=0;c.livingKg=50;
 assert(!creatureHorrorCandidates(s,{api}).some(x=>x.trigger==='damaged'));
 p.lostKg=50;s.planetaryAwakening.hunt={sorties:[{status:'reaching',loans:[{theaterId:c.theaterId}]}]};assert(!creatureHorrorCandidates(s,{api}).some(x=>x.trigger==='damaged'));
 s.planetaryAwakening.hunt.sorties=[];assert(creatureHorrorCandidates(s,{api}).some(x=>x.trigger==='damaged'));
 const repair=sample('repair');repair.s.planetaryAwakening.pools.sa_southern.receipts.pop();assert(!creatureHorrorCandidates(repair.s,{api:repair.api}).some(x=>x.trigger==='repair'));
});
test('travel requires actual departure/arrival/return, not ready status or a future timestamp',()=>{
 const d=sample('departure');d.s.planetaryLunar.expeditions[0].status='ready';assert.deepEqual(creatureHorrorNarrative(d.s),[]);
 const a=sample('arrival');a.s.planetaryLunar.expeditions[0].arrivedAt=1001;assert.deepEqual(creatureHorrorNarrative(a.s),[]);
 const r=sample('returned');r.s.planetaryAwakening.hunt.sorties[0].status='returning';assert.deepEqual(creatureHorrorNarrative(r.s),[]);
});
test('bounded visible integration uses existing native details UI and reserves creature rows',()=>{
 const s=starterAuthored(),a=sample('starving');s.elapsed=a.s.elapsed;s.planetaryAwakening=a.s.planetaryAwakening;
 const before=structuredClone(s),projected=causalBodyNarrative(s,{api:a.api}),view=earthObserversView(s,a.api),html=earthObserversPanel(view);
 assert(projected.some(r=>r.passageId));assert(view.bodyRecords.some(r=>r.passageId));
 for(const row of projected.filter(r=>r.passageId)){assert(html.includes(row.id));assert(html.includes(row.title));}
 assert(html.includes('Current body account'));assert.deepEqual(s,before);
 assert.deepEqual(creatureHorrorNarrative(s,{limit:0}),[]);assert(creatureHorrorNarrative(s,{limit:99}).length<=3);
});

test('repaired artery loss is retrospective; recalled hunt never claims contact; repair cites the new receipt',()=>{
 const artery=sample('artery');Object.assign(artery.s.planetaryMetabolism.links[0],{capitalKg:100,designCapitalKg:100,health:1});
 const historical=creatureHorrorNarrative(artery.s)[0];assert.equal(historical.current,false);assert.equal(historical.historical,true);
 for(const p of CREATURE_HORROR_PASSAGES.filter(p=>p.trigger==='artery'))assert.doesNotMatch(p.body,/mass is missing|route beneath it has become|wall is missing/);
 const recalled=sample('returned');Object.assign(recalled.s.planetaryAwakening.hunt.sorties[0],{recalled:true,intercepted:false,encounterResolved:false});
 assert.equal(creatureHorrorNarrative(recalled.s)[0].trigger,'returned');
 for(const p of CREATURE_HORROR_PASSAGES.filter(p=>p.trigger==='returned'))assert.doesNotMatch(p.body,/from the near-Earth object|contacted|captured|intercepted/);
 const repair=sample('repair'),record=creatureHorrorNarrative(repair.s,{api:repair.api})[0];
 assert.equal(record.trigger,'repair');assert.equal(record.time,900);
 assert.equal(record.sourceRefs[0].receiptId,'repair-sa_southern');assert.equal(record.sourceRefs[0].observedAt,900);
 repair.s.planetaryAwakening.pools.sa_southern.receipts[1].at=899;
 assert(!creatureHorrorCandidates(repair.s,{api:repair.api}).some(r=>r.trigger==='repair'));
});

test('chronic hunger keeps urgency without hiding a recent lunar arrival and distinct mature anatomy',()=>{
 const {s,api}=sample('cortex','eu_central');
 s.planetaryMetabolism={lastTickAt:1000,nodes:Object.fromEntries(['sa_southern','af_north','na_east'].map(id=>[id,{roles:{feeding:10},fuelKg:0,operatingFactor:0}]))};
 s.planetaryLunar=sample('arrival','lunar-arrival').s.planetaryLunar;
 const before=structuredClone(s),result=creatureHorrorNarrative(s,{api});
 assert.deepEqual(result.map(r=>r.trigger),['fieldHunger','arrival','cortex']);
 assert.equal(new Set(result.map(r=>r.sourceRefs[0].sourceId)).size,3);
 assert.deepEqual(creatureHorrorNarrative(s,{api}),result);assert.deepEqual(s,before);
 assert.deepEqual(creatureHorrorNarrative(s,{api,limit:1}).map(r=>r.trigger),['fieldHunger']);
 assert.deepEqual(creatureHorrorNarrative(s,{api,limit:2}).map(r=>r.trigger),['fieldHunger','arrival']);
 delete s.planetaryLunar;delete s.planetaryAwakening;
 assert.equal(creatureHorrorNarrative(s,{api}).length,3,'Unused slots may show other affected holders');
});
