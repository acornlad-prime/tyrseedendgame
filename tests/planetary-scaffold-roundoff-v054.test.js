import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {restoreGame} from '../src/engine.js';
import {planetarySubstrateExportQuote as quote,exportPlanetarySubstrate as send,restorePlanetarySubstrate as restore,planetarySubstrateProof as proof,planetarySubstrateAnchorFeasibility as feasible,planetarySubstrateReceiptSatisfies} from '../src/planetary-substrate.js';
import {fixture,resupply} from './fixtures/planetary-awakening-authored-v045.js';
import {planetaryAwakeningAction as act,planetaryAwakeningQuote as organQuote,restorePlanetaryAwakening,damagePlanetaryAwakening} from '../src/planetary-awakening.js';
const id='af_east_south',p={mineralKg:2e17,waterKg:4e12,receiptId:'roundoff-test',purpose:'planetary-awakening:predation'};
function earned(){return restoreGame(JSON.parse(fs.readFileSync(new URL('../artifacts/v054-continuous/350-paid-bounded-north-atlantic-donor-front/checkpoint.json',import.meta.url))).state);}
test('actual350 completed African claim transfers only actual held384kg-short mass with complete footprint and exact proof',()=>{
 const s=earned(),before=structuredClone(s),r=s.planetarySubstrate.nodes[id],f=r.fixedScaffolds[0],held=f.remainingKg;assert.equal(2e17-held,384);const q=quote(s,id,p);assert(q.ok,q.reason);assert.equal(q.mineralKg,held);assert.equal(q.footprintKm2,2500);const plan=feasible(s,id);assert.equal(plan.usableScaffoldOrderId,f.orderId);assert.equal(plan.newRawMineralKg,0);assert.deepEqual(s,before);
 const out=send(s,id,p);assert(out.ok);assert.equal(out.receipt.mineralKg,held);assert.equal(f.remainingKg,0);assert.equal(f.exportedKg,held);assert(planetarySubstrateReceiptSatisfies(s,out.receipt,2e17));assert.equal(r.totals.exported.mineralKg-before.planetarySubstrate.nodes[id].totals.exported.mineralKg,held);assert(proof(s).conserved);assert.deepEqual(restore(s.planetarySubstrate,s),s.planetarySubstrate);const after=structuredClone(s);assert.equal(send(s,id,p).ok,false);assert.equal(send(s,id,{...p,receiptId:'second'}).ok,false);assert.deepEqual(s,after);
});
test('tight completed-only admission rejects real shortfall, incomplete work, loss and previous exports without mutation',()=>{
 for(const mutate of [
  (r,f,o)=>{f.preparedKg-=1e6;f.remainingKg-=1e6;},
  (r,f,o)=>{o.status='working';o.completedAt=null;},
  (r,f,o)=>{o.status='stopped';o.stoppedAt=o.completedAt;o.completedAt=null;},
  (r,f,o)=>{o.processedKg-=1e6;},
  (r,f,o)=>{o.workKg-=1e4;},
  (r,f,o)=>{o.energy-=1e6;},
  (r,f,o)=>{f.remainingKg-=32;},
  (r,f,o)=>{f.remainingKg-=32;f.exportedKg=32;}
 ]){const s=earned(),r=s.planetarySubstrate.nodes[id],f=r.fixedScaffolds[0],o=r.orders.find(o=>o.id===f.orderId);mutate(r,f,o);const before=structuredClone(s);assert.equal(quote(s,id,p).ok,false);assert.equal(send(s,id,p).ok,false);assert.deepEqual(s,before);}
});
test('authored organ integration stores actual receipt mass and later living repair does not repurchase arithmetic dust',()=>{
 const f=fixture();for(const stageId of ['circulation','cortex','senses']){resupply(f);assert(act(f.s,'planetary-awakening-commit',{stageId,confirm:true},f.api).ok);f.advance(181);}resupply(f);
 const source=earned();f.s.planetarySubstrate=structuredClone(source.planetarySubstrate);const oldQuote=f.api.planetarySubstrateExportQuote,oldSend=f.api.exportPlanetarySubstrate;f.api.planetarySubstrateExportQuote=(s,theater,p)=>theater===id?quote(s,theater,p):oldQuote(s,theater,p);f.api.exportPlanetarySubstrate=(s,theater,p)=>theater===id?send(s,theater,p):oldSend(s,theater,p);
 const payload={stageId:'predation',confirm:true},q=organQuote(f.s,'planetary-awakening-commit',payload,f.api);assert(q.ok,q.reason);const expected=source.planetarySubstrate.nodes[id].fixedScaffolds[0].remainingKg;assert.equal(q.components.find(c=>c.theaterId===id).mineralKg,expected);assert(act(f.s,'planetary-awakening-commit',payload,f.api).ok);const c=f.s.planetaryAwakening.stages.find(r=>r.id==='predation').components.find(c=>c.theaterId===id);assert.equal(c.mineralKg,expected);assert.equal(c.substrateReceipt.mineralKg,expected);assert.deepEqual(restorePlanetaryAwakening(f.s.planetaryAwakening,f.s,f.api),f.s.planetaryAwakening);f.advance(181);resupply(f);damagePlanetaryAwakening(f.s,id,1e6,'authored-living-injury');const repair=organQuote(f.s,'planetary-awakening-commit',payload,f.api);assert(repair.ok,repair.reason);assert.equal(repair.components.find(c=>c.theaterId===id).mineralKg,0);const receipts=f.s.planetarySubstrate.exports.length;assert(act(f.s,'planetary-awakening-commit',payload,f.api).ok);assert.equal(c.mineralKg,expected);assert.equal(f.s.planetarySubstrate.exports.length,receipts);assert.deepEqual(restorePlanetaryAwakening(f.s.planetaryAwakening,f.s,f.api),f.s.planetaryAwakening);
});
