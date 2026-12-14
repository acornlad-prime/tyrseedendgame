import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture,resupply,buildAll} from './fixtures/planetary-awakening-authored-v045.js';
import {planetaryAwakeningAction as act,planetaryAwakeningQuote as quote,planetaryAwakeningProof as proof,planetaryAwakeningView as view,planetaryAwakeningAttentionDemands as demands,planetaryAwakeningWorkDemand as workDemand,damagePlanetaryAwakening as damage,restorePlanetaryAwakening as restore} from '../src/planetary-awakening.js';
import {planetaryAwakeningPanel} from '../src/planetary-awakening-ui.js';
const close=(a,b)=>assert.ok(Math.abs(a-b)<=Math.max(.001,Math.abs(b)*1e-10),`${a} != ${b}`);
const organ=(f,id)=>f.s.planetaryAwakening.stages.find(r=>r.id===id).components[0];
const projection=(f,id)=>proof(f.s,f.api).stages.find(r=>r.id===id).components[0];
function cortexOnly(){const f=fixture();for(const stageId of ['circulation','cortex']){resupply(f);assert.ok(act(f.s,'planetary-awakening-commit',{stageId,confirm:true},f.api).ok);f.advance(181);}resupply(f);return f;}
function assertConserved(f){assert.ok(proof(f.s,f.api).conserved);assert.deepEqual(restore(f.s.planetaryAwakening,f.s,f.api),f.s.planetaryAwakening);}

test('small mature cortex damage preserves biology and downstream capacity without restoring lost tissue or work',()=>{
 const f=cortexOnly(),c=organ(f,'cortex'),start=c.startedAt,kg=c.livingKg,work=c.workKg;damage(f.s,c.theaterId,942237,'authored-small-fallout',{cortexOnly:true});
 assert.equal(c.startedAt,start);close(c.livingKg,kg-942237);close(c.workKg,work-1884474);let p=projection(f,'cortex');assert.ok(p.mature);close(p.operating.factor,c.livingKg/c.targetKg);assert.ok(p.operating.factor>=.999&&p.operating.factor<1);
 assert.ok(quote(f.s,'planetary-awakening-commit',{stageId:'senses'},f.api).ok);assert.ok(act(f.s,'planetary-awakening-commit',{stageId:'senses',confirm:true},f.api).ok);f.advance(182);
 const sense=projection(f,'senses');assert.ok(sense.mature);close(sense.operating.connection,p.operating.factor);assertConserved(f);
 const raw=structuredClone(f.s.planetaryAwakening);for(const r of raw.stages)for(const c of r.components)delete c.constructionFactor;raw.stages.find(r=>r.id==='cortex').components[0].status='developing';assert.deepEqual(restore(raw,f.s,f.api),raw,'Current pre-fix schema/state remains unchanged on restore.');
});

test('repair cohort preserves old maturity, pays its own work and age, and cannot be topped up early',()=>{
 const f=cortexOnly(),c=organ(f,'cortex'),start=c.startedAt;damage(f.s,c.theaterId,c.targetKg*.01,'authored-injury',{cortexOnly:true});const surviving=c.livingKg,paidWork=c.workKg,demandBefore=demands(f.s).find(r=>r.id===`awakening:cortex:${c.theaterId}`).demand;
 const q=quote(f.s,'planetary-awakening-commit',{stageId:'cortex'},f.api);assert.ok(q.ok);assert.equal(q.supportRequirements[0].freightKg,c.targetKg*.002);assert.ok(act(f.s,'planetary-awakening-commit',{stageId:'cortex',confirm:true},f.api).ok);
 assert.equal(c.startedAt,start);assert.equal(c.workKg,paidWork);assert.equal(c.pendingRepair.livingKg,q.components[0].structureKg);assert.equal(projection(f,'cortex').matureKg,surviving);close(projection(f,'cortex').operating.factor,.99);
 const demandAfter=demands(f.s).find(r=>r.id===`awakening:cortex:${c.theaterId}`).demand;close(demandAfter-demandBefore,q.components[0].structureKg/600*1.2*2);assert.ok(demandAfter<demandBefore*1.04,'Only new repair receives construction workload.');
 const snapshot=JSON.stringify(f.s);assert.equal(act(f.s,'planetary-awakening-commit',{stageId:'cortex',confirm:true},f.api).ok,false);assert.equal(JSON.stringify(f.s),snapshot);
 f.s._work=0;f.advance(90);assert.equal(c.pendingRepair.workKg,0);assert.equal(projection(f,'cortex').matureKg,surviving);f.s._work=1e16;f.advance(2);close(c.pendingRepair.workKg,c.pendingRepair.livingKg*2);assert.equal(projection(f,'cortex').matureKg,surviving);assertConserved(f);
 const html=planetaryAwakeningPanel(view(f.s,f.api));assert.ok(html.includes('New repair:'));assert.ok(html.includes('Older surviving tissue retains its maturity.'));
 f.advance(88);assert.equal(c.pendingRepair,undefined);close(projection(f,'cortex').matureKg,c.targetKg);close(c.workKg,c.livingKg*2);assert.equal(c.startedAt,start);assertConserved(f);
});

test('new or wholly replaced anatomy can construct at zero mature capacity but cannot inherit the old age',()=>{
 const f=cortexOnly(),c=organ(f,'cortex'),start=c.startedAt;damage(f.s,c.theaterId,c.livingKg,'authored-total-loss',{cortexOnly:true});assert.equal(c.livingKg,0);assert.ok(act(f.s,'planetary-awakening-commit',{stageId:'cortex',confirm:true},f.api).ok);assert.equal(c.startedAt,start);assert.equal(projection(f,'cortex').matureKg,0);
 f.advance(1);assert.ok(c.workKg>0);assert.ok(workDemand(f.s,c.theaterId)>0);assert.equal(c.operatingFactor,0);assert.ok(c.constructionFactor>0);f.advance(178);assert.equal(projection(f,'cortex').matureKg,0);f.advance(2);assert.ok(projection(f,'cortex').mature);assertConserved(f);
});

test('partial repair damage, starvation and reclamation retire the same resident cohort fractions exactly once',()=>{
 const f=cortexOnly(),c=organ(f,'cortex');damage(f.s,c.theaterId,c.targetKg*.02,'authored-first-loss',{cortexOnly:true});assert.ok(act(f.s,'planetary-awakening-commit',{stageId:'cortex',confirm:true},f.api).ok);f.advance(1);
 const pending=structuredClone(c.pendingRepair),aggregate={livingKg:c.livingKg,workKg:c.workKg};damage(f.s,c.theaterId,c.livingKg*.1,'authored-second-loss',{cortexOnly:true});close(c.pendingRepair.livingKg,pending.livingKg*.9);close(c.pendingRepair.workKg,pending.workKg*.9);close(c.livingKg,aggregate.livingKg*.9);close(c.workKg,aggregate.workKg*.9);assertConserved(f);
 const p=f.s.planetaryAwakening.pools[c.theaterId];p.fuelSpentKg+=p.fuelKg;p.fuelKg=0;f.s._work=0;const before=structuredClone(c.pendingRepair);f.advance(1);close(c.pendingRepair.livingKg,before.livingKg*(1-.00008));close(c.pendingRepair.workKg,before.workKg*(1-.00008));assertConserved(f);
 resupply(f);f.s._work=1e16;assert.ok(act(f.s,'planetary-awakening-mode',{stageId:'cortex',mode:'reclaim',confirm:true},f.api).ok);f.advance(1);assert.equal(c.livingKg,0);assert.equal(c.pendingRepair,undefined);assertConserved(f);
});

test('fractured scaffold changes load capacity rather than tissue age and only paid local work reconstructs it',()=>{
 const f=fixture();buildAll(f);const c=organ(f,'predation'),start=c.startedAt,total=f.s.planetaryAwakening.stages.flatMap(r=>r.components).filter(x=>x.theaterId===c.theaterId).reduce((a,x)=>a+x.livingKg+x.mineralKg,0);
 damage(f.s,c.theaterId,total*.02,'authored-crust-fracture',{scaffold:true});let p=projection(f,'predation');assert.ok(p.mature);assert.equal(c.startedAt,start);close(p.operating.factor,.98*.98);assert.ok(p.scaffoldDamagedKg>0);assert.equal(c.mineralKg,2e17);
 const fractured=c.scaffoldDamagedKg;f.s._work=0;f.advance(2);assert.equal(c.scaffoldDamagedKg,fractured);f.s._work=1e16;resupply(f);f.advance(2);assert.equal(c.scaffoldDamagedKg,0);close(c.scaffoldRepairWorkKg,fractured*2);assert.equal(c.startedAt,start);assert.ok(projection(f,'predation').mature);assertConserved(f);
 assert.ok(planetaryAwakeningPanel(view(f.s,f.api)).includes('Review actual repair costs'),'Mature but damaged organs keep repair controls.');
});

test('mature hunting loans exclude young repair and active hunts do not spend integration exercise work',()=>{
 const f=fixture();buildAll(f);assert.ok(act(f.s,'planetary-awakening-integrate',{confirm:true},f.api).ok);const c=organ(f,'predation');damage(f.s,c.theaterId,c.livingKg*.0001,'authored-minor-hunt-injury',{excludeCortex:true});assert.ok(act(f.s,'planetary-awakening-commit',{stageId:'predation',confirm:true},f.api).ok);const pending=structuredClone(c.pendingRepair),start=c.startedAt;
 const q=quote(f.s,'planetary-awakening-hunt',{tactic:'envelop'},f.api);assert.ok(q.ok,q.reason);assert.equal(q.loans.find(l=>l.theaterId===c.theaterId).workPerKg,2);assert.ok(act(f.s,'planetary-awakening-hunt',{tactic:'envelop',confirm:true},f.api).ok);assert.deepEqual(c.pendingRepair,pending);
 const exercise=proof(f.s,f.api).predatoryExerciseWorkKg;f.advance(1);assert.equal(proof(f.s,f.api).predatoryExerciseWorkKg,exercise);assertConserved(f);assert.ok(act(f.s,'planetary-awakening-recall',{},f.api).ok);f.advance(600);assert.equal(c.startedAt,start);assert.ok(projection(f,'predation').mature);assertConserved(f);
});

test('small injury passes the actual .999 final capacity requirement while significant loss or disconnection blocks it',()=>{
 const f=fixture();buildAll(f);assert.ok(act(f.s,'planetary-awakening-hunt',{tactic:'fragment',confirm:true},f.api).ok);f.advance(1561);resupply(f);const c=organ(f,'cortex');damage(f.s,c.theaterId,942237,'authored-final-small-loss',{cortexOnly:true});assert.ok(act(f.s,'planetary-awakening-integrate',{confirm:true},f.api).ok);f.advance(181);assert.ok(proof(f.s,f.api).ready,proof(f.s,f.api).blockers.join(' '));
 damage(f.s,c.theaterId,c.targetKg*.01,'authored-final-large-loss',{cortexOnly:true});assert.ok(projection(f,'cortex').mature);assert.ok(proof(f.s,f.api).operatingFactor<.999);assert.equal(proof(f.s,f.api).ready,false);assert.equal(quote(f.s,'planetary-awakening-hunt',{tactic:'envelop'},f.api).ok,false);f.s._links=false;assert.equal(proof(f.s,f.api).ready,false);assertConserved(f);
});

test('strict repair restore rejects forged cohort material, work, age and source while retaining untouched state',()=>{
 const f=cortexOnly(),c=organ(f,'cortex');damage(f.s,c.theaterId,c.targetKg*.02,'authored-restore-injury',{cortexOnly:true});assert.ok(act(f.s,'planetary-awakening-commit',{stageId:'cortex',confirm:true},f.api).ok);f.advance(1);assertConserved(f);
 for(const mutate of [p=>p.livingKg+=1e8,p=>p.workKg+=1e8,p=>p.startedAt-=1,p=>p.receiptId='missing-repair-source',p=>p.extraOwnerKg=1]){const raw=structuredClone(f.s.planetaryAwakening);mutate(raw.stages.find(r=>r.id==='cortex').components[0].pendingRepair);assert.throws(()=>restore(raw,f.s,f.api));}
});
