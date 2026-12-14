// Declared prepared infrastructure; new shipments and protection orders use
// the public engine. This is a native seam check, not earned pacing evidence.
import test from 'node:test';
import assert from 'node:assert/strict';
import {act,restoreGame} from '../src/engine.js';
import {preparedFreightGame} from './helpers/contested-freight-fixtures.js';
import {paidGroup} from './helpers/force-fixtures.js';
import {advanceCoexistence} from './helpers/coexistence-fixtures.js';
const population=s=>s.sites.reduce((n,t)=>n+t.population,0);
for(const objective of ['relief','escort'])test(`public ${objective} protects post-arrival freight, finishes its watch and restores without replay`,()=>{
 const s=preparedFreightGame(),g=paidGroup(s,'warden','granary',{fundingSiteId:'granary',count:2,biomass:100});
 assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))),s);
 let r=act(s,'contested-freight-agree',{siteId:'granary',targetId:'metropolis',kind:'provisions',passage:'inspected',buffer:60});assert.equal(r.ok,true,r.message);
 const freight=s.contestedFreight.agreements.find(a=>a.id===r.id),beforePopulation=population(s);
 r=act(s,'contested-strategy-plan',{objective,sourceId:'granary',targetId:'metropolis',groupIds:[g.id],budget:140,reserve:80,withdrawAt:.5,minReadiness:.35,maxSeconds:600,holdSeconds:15,receiptId:freight.id});assert.equal(r.ok,true,r.message);
 const j=s.contestedStrategy.operations.find(j=>j.id===r.id);
 for(let i=0;i<12&&!['completed','withdrawn'].includes(j.status);i++)advanceCoexistence(s,20);
 assert.equal(j.status,'completed',j.reason);assert.equal(j.receiptGoal,objective==='relief'?6:4.5);assert(j.delivered>=j.receiptGoal);assert(j.receiptStartedAt>j.startedAt);assert(j.receiptBaseline>0,'Earlier real shipments must not count as guarded deliveries.');
 assert(freight.delivered>=j.receiptBaseline+j.delivered-1e-7);assert.equal(population(s),beforePopulation,'Independent willing migration can move residents; protection creates no people or deaths.');
 assert.equal(j.holdProgress,15);assert(!j.reason.includes('still travelling'));assert(s.forces.groups.some(g=>j.groupIds.includes(g.id)));
 const raw=JSON.parse(JSON.stringify(s));assert.deepEqual(restoreGame(raw),s);const snapshot=structuredClone(s);assert.equal(act(s,'contested-strategy-withdraw',{id:j.id}).ok,false);assert.deepEqual(s,snapshot);
});

test('public rescue protects the remaining willing convoy without claiming earlier arrivals or creating people',()=>{
 const s=preparedFreightGame(),g=paidGroup(s,'warden','granary',{fundingSiteId:'granary',count:2,biomass:100});
 let r=act(s,'institution-sponsor',{siteId:'metropolis',id:'evacuation',targetId:'granary'});assert.equal(r.ok,true,r.message);
 const convoy=s.institutions.projects.find(p=>p.kind==='evacuation'&&p.siteId==='metropolis'),beforePopulation=population(s);assert.equal(convoy.paid.institution,54);assert.equal(convoy.paid.player,36);
 r=act(s,'contested-strategy-plan',{objective:'rescue',sourceId:'granary',targetId:'metropolis',groupIds:[g.id],budget:140,reserve:80,withdrawAt:.5,minReadiness:.35,maxSeconds:600,holdSeconds:15,receiptId:convoy.id});assert.equal(r.ok,true,r.message);
 const j=s.contestedStrategy.operations.find(j=>j.id===r.id);for(let i=0;i<12&&!['completed','withdrawn'].includes(j.status);i++)advanceCoexistence(s,20);
 assert.equal(j.status,'completed',j.reason);assert.equal(convoy.status,'completed');assert.equal(convoy.movedPopulation,100000);assert(j.receiptBaseline>0);assert.equal(j.receiptGoal,convoy.plannedPopulation-j.receiptBaseline);assert.equal(j.receiptBaseline+j.delivered,convoy.movedPopulation);assert.equal(population(s),beforePopulation);assert.equal(j.holdProgress,15);assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))),s);
});
