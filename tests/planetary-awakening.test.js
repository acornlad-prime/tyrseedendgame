import test from 'node:test';
import assert from 'node:assert/strict';
import {planetaryAwakeningAction as act,planetaryAwakeningQuote as quote,planetaryAwakeningTick as tick,planetaryAwakeningProof as proof,planetaryAwakeningAttentionDemands as demands,planetaryAwakeningView as view,restorePlanetaryAwakening as restore,planetaryAwakeningWorkDemand} from '../src/planetary-awakening.js';
import {planetaryAwakeningBody,planetaryAwakeningPanel} from '../src/planetary-awakening-ui.js';

import {fixture,resupply,buildAll} from './fixtures/planetary-awakening-authored-v045.js';

const close=(a,b)=>assert(Math.abs(a-b)<=Math.max(1e-5,Math.abs(a)*1e-9),`${a} != ${b}`);

test('located commitments debit native reserves once and require actual time plus shared work',()=>{
 const f=fixture(),q=quote(f.s,'planetary-awakening-commit',{stageId:'circulation'},f.api),before=Object.fromEntries(q.components.map(c=>[c.theaterId,f.s.planetaryMetabolism.nodes[c.theaterId].reserveKg]));assert(q.ok);
 for(const c of q.components){const r=q.supportRequirements.find(r=>r.theaterId===c.theaterId);assert.equal(r.freightKg,c.targetKg*.002);assert.equal(r.synapseKg,c.targetKg*.001);assert.equal(r.fuelKgPerSecond,c.targetKg*.000008);assert.equal(r.currentFreightKg,f.s.planetaryMetabolism.nodes[c.theaterId].roles.freight);}
 assert.equal(act(f.s,'planetary-awakening-commit',{stageId:'circulation'},f.api).ok,false);
 assert(act(f.s,'planetary-awakening-commit',{stageId:'circulation',confirm:true},f.api).ok);
 for(const c of q.components)close(before[c.theaterId]-f.s.planetaryMetabolism.nodes[c.theaterId].reserveKg,c.amountKg);
 assert(proof(f.s,f.api).conserved);f.s._work=0;f.advance(181);assert.equal(proof(f.s,f.api).stages[0].complete,false);assert.equal(f.s.planetaryAwakening.stages[0].components[0].workKg,0);
 f.s._work=1e16;f.advance(180);assert(proof(f.s,f.api).stages[0].complete);assert(proof(f.s,f.api).conserved);assert.deepEqual(restore(f.s.planetaryAwakening,f.s,f.api),f.s.planetaryAwakening);
});
test('attention is a conserved active workload, not a historical minds unlock',()=>{
 const full=fixture(),slow=fixture();for(const f of [full,slow])assert(act(f.s,'planetary-awakening-commit',{stageId:'circulation',confirm:true},f.api).ok);
 assert.equal(demands(full.s).reduce((a,r)=>a+r.demand,0),2e9);
 slow.s._attention=.25;full.advance(90);slow.advance(90);close(slow.s.planetaryAwakening.stages[0].components[0].workKg,full.s.planetaryAwakening.stages[0].components[0].workKg*.25);
 assert.equal(proof(slow.s,slow.api).stages[0].complete,false);assert(planetaryAwakeningWorkDemand(slow.s,'ocn_n_atlantic')>0);
});
test('source-local reclamation loses 35 percent and cannot undo cortical design',()=>{
 const f=fixture();assert(act(f.s,'planetary-awakening-commit',{stageId:'circulation',confirm:true},f.api).ok);f.advance(180);resupply(f);
 assert(act(f.s,'planetary-awakening-commit',{stageId:'cortex',architecture:'distributed',confirm:true},f.api).ok);f.advance(180);
 assert.equal(quote(f.s,'planetary-awakening-commit',{stageId:'cortex',architecture:'central'},f.api).ok,false);
 const c=f.s.planetaryAwakening.stages[1].components[0],p=f.s.planetaryAwakening.pools[c.theaterId],mass=c.livingKg;assert(act(f.s,'planetary-awakening-mode',{stageId:'cortex',mode:'reclaim',confirm:true},f.api).ok);f.advance(1);
 close(p.reserveKg,mass*.65);close(p.reclaimWasteKg,mass*.35);assert.equal(c.livingKg,0);assert(proof(f.s,f.api).conserved);assert.deepEqual(restore(f.s.planetaryAwakening,f.s,f.api),f.s.planetaryAwakening);
});
test('central routes are a real dependency; distributed lobes retain separated local operation',()=>{
 const a=fixture(),b=fixture();buildAll(a);buildAll(b,'distributed');a.s._links=false;b.s._links=false;
 const pa=proof(a.s,a.api),pb=proof(b.s,b.api),central=pa.stages.find(s=>s.id==='senses').components.filter(c=>c.operating.factor>0).length,distributed=pb.stages.find(s=>s.id==='senses').components.filter(c=>c.operating.factor>0).length;
 assert.equal(central,1);assert.equal(distributed,3);assert(pb.structuralBlockers.some(x=>x.includes('operational arteries')));
});
test('Earth, not Luna, is the creature; final proof requires an actual finite hunt and current paid integration',()=>{
 const f=fixture();buildAll(f);assert(f.s.planetaryAwakening.hunt.observed);let p=proof(f.s,f.api);assert.equal(p.lunar,null);assert.equal(p.ready,false);assert.equal(p.mineralScaffoldKg,1.2e18);assert.equal(p.predatoryTissueKg,4.8e13);
 const q=quote(f.s,'planetary-awakening-hunt',{tactic:'fragment'},f.api);assert(q.ok,q.reason);assert(act(f.s,'planetary-awakening-hunt',{tactic:'fragment',confirm:true},f.api).ok);assert(proof(f.s,f.api).conserved);
 assert.equal(quote(f.s,'planetary-awakening-commit',{stageId:'predation'},f.api).ok,false);f.advance(1561);p=proof(f.s,f.api);assert(p.hunt.completed,p.hunt.lastReason);assert(p.conserved);assert.equal(p.hunt.target.remainingCarbonKg,0);assert.equal(p.hunt.cargo.carbonKg,5.5e8);assert.equal(quote(f.s,'planetary-awakening-hunt',{tactic:'envelop'},f.api).ok,false);
 assert(act(f.s,'planetary-awakening-commit',{stageId:'predation',confirm:true},f.api).ok);resupply(f);f.advance(180);
 assert(act(f.s,'planetary-awakening-integrate',{mode:'sequential',confirm:true},f.api).ok);f.advance(721);p=proof(f.s,f.api);assert(p.ready,p.blockers.join(' '));assert.equal(p.peopleCreated,0);assert(p.predatoryExerciseWorkKg>0);assert.deepEqual(restore(f.s.planetaryAwakening,f.s,f.api),f.s.planetaryAwakening);
 f.s._attention=.8;f.advance(1);assert.equal(proof(f.s,f.api).ready,false);assert(f.s.planetaryAwakening.integration.activeSeconds>179);assert.doesNotThrow(()=>restore(f.s.planetaryAwakening,f.s,f.api));
});
test('geographic presentation uses actual source anatomy and contains no generic eye sticker',()=>{
 const f=fixture();buildAll(f);const v=view(f.s,f.api),html=planetaryAwakeningPanel(v);assert(html.includes('data-awakening-organ='));assert(html.includes('mineral-bearing transformed crust'));assert(html.includes('data-invasion-review='));assert(html.includes('Carbon is not food'));assert(!/eyeball|pupil|generic-eye/.test(planetaryAwakeningBody(v)));
});
test('strict restore rejects forged source, work, substrate and target matter',()=>{
 const f=fixture();buildAll(f);for(const change of [x=>x.pools[Object.keys(x.pools)[0]].inputKg+=1e8,x=>x.stages[0].components[0].workKg=1e20,x=>x.stages[3].components[0].mineralKg=1e19,x=>x.hunt.cargo.carbonKg=1e9]){const bad=structuredClone(f.s.planetaryAwakening);change(bad);assert.throws(()=>restore(bad,f.s,f.api));}
});
test('bounded whole-body supply pays every actual source and never draws on a distant rich donor',()=>{
 const f=fixture();buildAll(f);const q=quote(f.s,'planetary-awakening-supply-all',{seconds:7200},f.api);assert(q.ok);const before=new Map(q.supplies.map(p=>[p.theaterId,f.s.planetaryMetabolism.nodes[p.theaterId].reserveKg]));
 assert(act(f.s,'planetary-awakening-supply-all',{seconds:7200},f.api).ok);for(const p of q.supplies)close(before.get(p.theaterId)-f.s.planetaryMetabolism.nodes[p.theaterId].reserveKg,p.amountKg);assert(proof(f.s,f.api).conserved);
 const a=q.supplies[0].theaterId;f.s.planetaryAwakening.pools[a].fuelKg=0;f.s.planetaryMetabolism.nodes[a].reserveKg=0;const snapshot=JSON.stringify(f.s);assert.equal(act(f.s,'planetary-awakening-supply-all',{seconds:7200},f.api).ok,false);assert.equal(JSON.stringify(f.s),snapshot);
});
test('interrupted hunts preserve exact mobile anatomy and can return without respawning the target',()=>{
 const f=fixture();buildAll(f);const target=structuredClone(f.s.planetaryAwakening.hunt.target);assert(act(f.s,'planetary-awakening-hunt',{tactic:'envelop',confirm:true},f.api).ok);f.advance(100);assert(proof(f.s,f.api).conserved);assert.deepEqual(restore(f.s.planetaryAwakening,f.s,f.api),f.s.planetaryAwakening);
 assert(act(f.s,'planetary-awakening-recall',{},f.api).ok);f.advance(600);assert.equal(proof(f.s,f.api).hunt.completed,false);assert.deepEqual(f.s.planetaryAwakening.hunt.target,target);assert(proof(f.s,f.api).conserved);assert.doesNotThrow(()=>restore(f.s.planetaryAwakening,f.s,f.api));
});
test('the two real hunt approaches trade live cognitive work against tissue, fuel and source loss',()=>{
 const f=fixture();buildAll(f);const precise=quote(f.s,'planetary-awakening-hunt',{tactic:'envelop'},f.api),slow=quote(f.s,'planetary-awakening-hunt',{tactic:'fragment'},f.api);assert(precise.ok&&slow.ok);assert(precise.attentionDemand>slow.attentionDemand);assert(precise.committedTissueKg<slow.committedTissueKg);assert(precise.committedFuelKg<slow.committedFuelKg);assert(precise.captureFraction>slow.captureFraction);assert(precise.lossFraction<slow.lossFraction);assert(slow.interceptionSeconds>precise.interceptionSeconds);
 assert(act(f.s,'planetary-awakening-hunt',{tactic:'fragment',confirm:true},f.api).ok);assert(demands(f.s).filter(r=>r.id.startsWith('awakening:hunt:')).every(r=>r.demand===0),'Physical flight needs no intensive interception allocation.');f.s._worldReady=false;assert(proof(f.s,f.api).blockers.includes('Actual unresolved world owners remain.'));
});
test('useful senses on a geology-limited source can coordinate a separately funded connected continental ridge',()=>{
 const f=fixture();f.s.planetaryTheaters={theaters:Object.fromEntries(Object.keys(f.s.planetaryMetabolism.nodes).map(id=>[id,{initialAreaKm2:1e6,controlledAreaKm2:1e6,consumedAreaKm2:1e6,convertedAreaKm2:0}]))};
 f.s.planetaryMetabolism.nodes.as_southeast.reserveKg=2e18;
 for(const stageId of ['circulation','cortex','senses']){resupply(f);const payload={stageId,confirm:true,...(stageId==='cortex'?{sources:['eu_atlantic']}:{})};assert(act(f.s,'planetary-awakening-commit',payload,f.api).ok);f.advance(181);}
 const sense=f.s.planetaryAwakening.stages.find(r=>r.id==='senses').components[1];assert.equal(sense.theaterId,'as_southeast');const senseMass=sense.livingKg;
 const v=view(f.s,f.api),limited=v.sources.find(r=>r.id==='as_southeast'),q=quote(f.s,'planetary-awakening-commit',{stageId:'predation'},f.api);assert.equal(limited.futureAnchor.ok,false);assert(limited.futureAnchor.mineralDeficitKg>0);assert(q.ok,q.reason);
 const ridge=q.components[1];assert(['as_south','as_china','as_north','as_west'].includes(ridge.theaterId));assert.equal(ridge.sensoryTheaterId,'as_southeast');assert(v.offers.find(r=>r.id==='predation').sourceNotes.some(x=>x.includes('Southeast Asian')&&x.includes('own paid materials')));
 const before=f.s.planetaryMetabolism.nodes[ridge.theaterId].reserveKg;f.s._links=false;const unchanged=JSON.stringify(f.s);assert.equal(act(f.s,'planetary-awakening-commit',{stageId:'predation',sources:q.sources,confirm:true},f.api).ok,false);assert.equal(JSON.stringify(f.s),unchanged);f.s._links=true;
 assert(act(f.s,'planetary-awakening-commit',{stageId:'predation',sources:q.sources,confirm:true},f.api).ok);close(before-f.s.planetaryMetabolism.nodes[ridge.theaterId].reserveKg,ridge.amountKg);assert.equal(sense.livingKg,senseMass);assert.equal(f.s.planetarySubstrate.exports.find(e=>e.theaterId===ridge.theaterId).mineralKg,2e17);resupply(f);f.advance(181);
 assert.equal(proof(f.s,f.api).stages.find(r=>r.id==='predation').components[1].operating.factor,1);
 f.api.planetaryMetabolismOperationalArteries=()=>Object.keys(f.s.planetaryMetabolism.nodes).filter(id=>!['eu_atlantic','as_southeast'].includes(id)).map(id=>({fromId:'eu_atlantic',toId:id,operational:true}));const severed=proof(f.s,f.api).stages.find(r=>r.id==='predation').components[1];assert.equal(severed.operating.connection,1);assert.equal(severed.operating.factor,0);assert(severed.operating.reason.includes('sensory organ'));assert(proof(f.s,f.api).conserved);assert.doesNotThrow(()=>restore(f.s.planetaryAwakening,f.s,f.api));
});
