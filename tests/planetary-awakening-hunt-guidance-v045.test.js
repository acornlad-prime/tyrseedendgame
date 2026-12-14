import test from 'node:test';
import assert from 'node:assert/strict';
import {planetaryAwakeningAction as act,planetaryAwakeningProof as proof,planetaryAwakeningView as view,planetaryAwakeningWorkDemand as workDemand,restorePlanetaryAwakening as restore} from '../src/planetary-awakening.js';
import {planetaryAwakeningHuntTick as tick,planetaryAwakeningHuntQuote as quote,planetaryAwakeningHuntDemands as demands,PLANETARY_HUNT_TACTICS as tactics,restorePlanetaryAwakeningHunt as restoreHunt} from '../src/planetary-awakening-hunt.js';
import {planetaryInvasionPanel} from '../src/planetary-invasion-ui.js';
import {planetaryAwakeningPanel} from '../src/planetary-awakening-ui.js';
import {fixture,buildAll} from './fixtures/planetary-awakening-authored-v045.js';
const close=(a,b)=>assert(Math.abs(a-b)<=Math.max(1e-6,Math.abs(a)*1e-9),`${a} != ${b}`);
const initial=fixture();buildAll(initial);const checkpoint=structuredClone(initial.s);
// Reusable authored owner-boundary continuation, not an earned campaign. Only
// this changed owner advances; source construction and fuel are native paid APIs.
function scenario(tactic='envelop'){
 const f=fixture();Object.assign(f.s,structuredClone(checkpoint));assert(act(f.s,'planetary-awakening-hunt',{tactic,confirm:true},f.api).ok);
 f.hunt=f.s.planetaryAwakening.hunt;f.sortie=f.hunt.sorties[0];
 f.step=(seconds=1)=>{f.s.elapsed+=seconds;f.s.planetaryMetabolism.work={at:f.s.elapsed,seconds,byTheater:Object.fromEntries(Object.keys(f.s.planetaryMetabolism.nodes).map(id=>[id,{freightKg:f.s._work*seconds,synapseKg:f.s._work*seconds}]))};tick(f.s,seconds,f.api);};
 f.travel=(seconds,dt=1)=>{for(let i=0;i<seconds;i+=dt)f.step(Math.min(dt,seconds-i));};return f;
}
function conserved(f){assert(proof(f.s,f.api).conserved);assert.deepEqual(restore(f.s.planetaryAwakening,f.s,f.api),f.s.planetaryAwakening);for(const l of f.sortie.loans){close(l.initialKg,l.livingKg+l.returnedKg+l.lostKg);close(l.initialFuelKg,l.fuelKg+l.spentFuelKg+l.returnedFuelKg);}}

for(const tactic of ['envelop','fragment'])for(const allocation of [0,.25,1])test(`${tactic}: actual guidance ${allocation} earns bounded quality, exact source partition and paid recovery`,()=>{
 const f=scenario(tactic),t=tactics[tactic];f.s._attention=allocation;f.s._work=allocation===0?0:1e16;
 f.travel(599);assert.equal(f.sortie.status,'reaching');assert.equal(f.sortie.phaseWorkSeconds,599);assert.equal(f.sortie.paidWorkKg,0);assert.equal(demands(f.s).reduce((a,x)=>a+x.demand,0),0);conserved(f);
 f.step();assert.equal(f.sortie.status,'intercepting');assert(demands(f.s).reduce((a,x)=>a+x.demand,0)>0);assert(workDemand(f.s,f.sortie.loans[0].theaterId)>0);
 const duration=allocation===1?t.interceptionSeconds:2*t.interceptionSeconds;f.travel(duration-1);assert.equal(f.sortie.status,'intercepting');conserved(f);f.step();assert.equal(f.sortie.status,'returning');
 const quality=allocation===1?1:allocation*2,loss=t.lossFraction+(tactic==='envelop'?.60:.25)*(1-quality);close(f.sortie.guidanceQuality,quality);close(f.sortie.guidanceSeconds,t.interceptionSeconds*quality);assert.equal(f.sortie.interceptionElapsedSeconds,duration);assert.equal(f.sortie.encounterResolved,true);assert.equal(f.sortie.intercepted,quality>0);
 for(const [key,initial]of [['Mineral',6e9],['Water',3e9],['Carbon',1e9]]){assert.equal(f.hunt.target[`remaining${key}Kg`],quality>0?0:initial);close(f.sortie.cargo[`${key.toLowerCase()}Kg`],initial*t.captureFraction*quality);close(f.hunt.target[`lost${key}Kg`],quality>0?initial*(1-t.captureFraction*quality):0);}
 for(const l of f.sortie.loans){close(l.lostKg,l.initialKg*loss);close(l.paidWorkKg,l.initialKg*.0001*t.interceptionSeconds*quality);}
 conserved(f);const target=structuredClone(f.hunt.target),work=f.sortie.paidWorkKg;f.s._attention=0;f.s._work=0;f.travel(599);assert.equal(f.sortie.status,'returning');assert.equal(proof(f.s,f.api).hunt.completed,false);f.step();assert.equal(f.sortie.status,'returned');assert.equal(f.sortie.paidWorkKg,work);assert.deepEqual(f.hunt.target,target);assert.equal(proof(f.s,f.api).hunt.completed,quality>0);assert.equal(quote(f.s,'planetary-awakening-hunt',{tactic},f.api).ok,quality===0);conserved(f);
});

test('shared source guidance consumes only actual requested work and native fuel once',()=>{
 const f=scenario();f.travel(600);f.s._attention=.25;f.s._work=1e16;for(const l of f.sortie.loans)f.s.planetaryMetabolism.nodes[l.theaterId].fuelKg=1e12;const loans=f.sortie.loans.map(l=>({...l})),before=Object.fromEntries(loans.map(l=>[l.theaterId,{...f.s.planetaryMetabolism.nodes[l.theaterId]}]));f.step();
 for(const l of f.sortie.loans){const expected=l.initialKg*.0001*.25,node=f.s.planetaryMetabolism.nodes[l.theaterId];close(l.paidWorkKg,expected);close(before[l.theaterId].fuelKg-node.fuelKg,expected*.008);close(f.s.planetaryMetabolism.work.byTheater[l.theaterId].freightKg,1e16-expected);}
 close(f.sortie.guidanceSeconds,.25);conserved(f);
 // Rich attention cannot transform unavailable shared throughput into guidance.
 f.s._attention=1;f.s._work=1e5;f.step();close(f.sortie.guidanceSeconds,.5);conserved(f);
});

test('carried fuel controls physical travel while cognition and home work do not',()=>{
 const f=scenario();f.s._attention=0;f.s._work=0;for(const l of f.sortie.loans){const a=f.s.planetaryAwakening.pools[l.theaterId];a.fuelSpentKg+=l.fuelKg;l.spentFuelKg+=l.fuelKg;l.fuelKg=0;}
 f.travel(10);assert.equal(f.sortie.phaseWorkSeconds,0);assert.equal(f.sortie.phaseElapsedSeconds,10);assert.equal(f.sortie.paidWorkKg,0);assert(f.sortie.loans.every(l=>l.lostKg>0));conserved(f);
 assert(act(f.s,'planetary-awakening-recall',{},f.api).ok);f.travel(5999);assert.equal(f.sortie.status,'returning');f.step();assert.equal(f.sortie.status,'returned');assert(f.sortie.loans.every(l=>l.returnedKg>0&&l.returnedKg<l.initialKg));assert.equal(f.sortie.intercepted,false);assert.equal(f.hunt.target.remainingCarbonKg,1e9);conserved(f);
});

test('early recall keeps one target, charges real fuel, and never resets an existing return',()=>{
 const f=scenario();f.s._attention=0;f.travel(30);const target=structuredClone(f.hunt.target);assert(act(f.s,'planetary-awakening-recall',{},f.api).ok);f.travel(300);assert(act(f.s,'planetary-awakening-recall',{},f.api).ok);assert.equal(f.sortie.phaseWorkSeconds,300);f.travel(300);assert.equal(f.sortie.status,'returned');assert.deepEqual(f.hunt.target,target);assert(f.sortie.loans.every(l=>l.spentFuelKg>0&&l.returnedFuelKg<l.initialFuelKg));conserved(f);
});

test('restore rejects fabricated quality, work, encounter timing and source outcomes',()=>{
 const f=scenario();f.travel(600);f.s._attention=.25;f.travel(20);conserved(f);
 for(const change of [r=>r.guidanceQuality=1,r=>r.guidanceSeconds=121,r=>r.interceptionElapsedSeconds=241,r=>r.phaseElapsedSeconds+=1,r=>r.phaseWorkSeconds+=1,r=>r.intercepted=true,r=>r.encounterResolved=true,r=>{r.paidWorkKg=0;for(const l of r.loans)l.paidWorkKg=0;}]){const h=structuredClone(f.hunt);change(h.sorties[0]);assert.throws(()=>restoreHunt(h,f.s),/Invalid planetary hunting/);}
 f.travel(220);conserved(f);const h=structuredClone(f.hunt);h.target.lostCarbonKg-=1e6;h.sorties[0].cargo.carbonKg+=1e6;assert.throws(()=>restoreHunt(h,f.s),/Invalid planetary hunting/);
 assert.deepEqual(restoreHunt(checkpoint.planetaryAwakening.hunt,checkpoint),checkpoint.planetaryAwakening.hunt,'Untouched earned pre-hunt shape needs no sortie migration.');
});

test('existing projection and panel expose physical progress, earned quality and bounded encounter time',()=>{
 const f=scenario();const q=quote({...f.s,planetaryAwakening:{...f.s.planetaryAwakening,hunt:{...f.hunt,sorties:[]}}},'planetary-awakening-hunt',{tactic:'envelop'},f.api);assert(q.ok,q.reason);assert.equal(q.interceptionWindowSeconds,240);assert.equal(q.maximumCaptureFraction,.9);assert.equal(q.minimumLossFraction,.05);assert.equal(q.maximumLossFraction,.65);assert.match(q.description,/Zero guidance makes no contact/);
 f.travel(600);f.s._attention=.25;f.travel(60);const v=view(f.s,f.api);assert.equal(v.hunt.progress.physicalProgressSeconds,60);assert.equal(v.hunt.progress.remainingPhaseSeconds,180);assert.equal(v.hunt.progress.guidanceQuality,.125);assert.match(planetaryAwakeningPanel(v),/12.5% earned guidance quality/);assert.match(planetaryAwakeningPanel(v),/At most 180 seconds remain/);conserved(f);
});

test('zero-contact retry pays a new finite loan and only later positive contact partitions the source',()=>{
 const f=scenario();f.s._attention=0;f.travel(1440);assert.equal(f.sortie.status,'returned');assert.equal(proof(f.s,f.api).hunt.completed,false);const first=structuredClone(f.sortie),target=structuredClone(f.hunt.target),before=Object.fromEntries(first.loans.map(l=>[l.theaterId,{fuel:f.s.planetaryAwakening.pools[l.theaterId].fuelKg,living:f.s.planetaryAwakening.stages.find(r=>r.id==='predation').components.find(c=>c.theaterId===l.theaterId).livingKg}]));
 f.s._attention=1;assert(act(f.s,'planetary-awakening-hunt',{tactic:'envelop',confirm:true},f.api).ok);f.sortie=f.hunt.sorties[1];assert.deepEqual(f.hunt.sorties[0],first);assert.deepEqual(f.hunt.target,target);
 for(const l of f.sortie.loans){close(before[l.theaterId].fuel-f.s.planetaryAwakening.pools[l.theaterId].fuelKg,l.initialFuelKg);close(before[l.theaterId].living-f.s.planetaryAwakening.stages.find(r=>r.id==='predation').components.find(c=>c.theaterId===l.theaterId).livingKg,l.initialKg);}
 conserved(f);f.travel(1320);assert.equal(f.sortie.status,'returned');assert.equal(f.sortie.guidanceQuality,1);assert.equal(f.hunt.cargo.carbonKg,9e8);close(f.hunt.target.lostCarbonKg,1e8);assert.equal(proof(f.s,f.api).hunt.completed,true);conserved(f);
});

test('recall during partial guidance preserves paid work but does not pre-award contact or target cargo',()=>{
 const f=scenario();f.travel(600);f.s._attention=.25;f.travel(20);assert(act(f.s,'planetary-awakening-recall',{},f.api).ok);const work=f.sortie.paidWorkKg;f.travel(600);assert.equal(f.sortie.status,'returned');assert.equal(f.sortie.guidanceQuality,5/120);assert.equal(f.sortie.paidWorkKg,work);assert.equal(f.sortie.intercepted,false);assert.equal(f.sortie.encounterResolved,false);assert.equal(f.hunt.target.remainingCarbonKg,1e9);assert.equal(f.hunt.cargo.carbonKg,0);conserved(f);
});


test('hunt review names conditional yield and damage rather than a false fixed prediction',()=>{
 const f=fixture();Object.assign(f.s,structuredClone(checkpoint));const q=quote(f.s,'planetary-awakening-hunt',{tactic:'envelop'},f.api),v={visible:true,active:true,theaters:[{id:'eu_atlantic',name:'Atlantic Europe',neighborIds:[],tissueKg:0}],awakening:view(f.s,f.api)};
 const html=planetaryInvasionPanel(v,{preview:{action:'planetary-awakening-hunt',payload:{tactic:'envelop',confirm:true},quote:q}});assert.match(html,/Capture is 0–90%/);assert.match(html,/tissue loss is 5–65%/);assert.match(html,/Interception guidance workload/);assert.doesNotMatch(html,/Predicted tissue loss/);assert.match(html,/another attempt needs new paid tissue and fuel/);
});


test('quarter-second paid guidance remains conserved and restorable at a realistic partial allocation',()=>{
 const f=scenario('fragment');f.s._attention=.386;f.travel(600,.25);f.travel(720,.25);assert.equal(f.sortie.status,'returning');close(f.sortie.guidanceQuality,.772);close(f.sortie.cargo.carbonKg,1e9*.55*.772);conserved(f);f.travel(600,.25);assert.equal(f.sortie.status,'returned');conserved(f);
});
