import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {act,restoreGame} from '../src/engine.js';
const root=new URL('../artifacts/v054-continuous/',import.meta.url);
const read=p=>JSON.parse(fs.readFileSync(new URL(p,root)));
const before=read('213-actual-paid-reclamation-and-array-work/checkpoint.json').state;
const diagnostic=read('214-paid-europe-corridor-and-rear-rest/diagnostic-state.json');
const orders=read('214-orders.json').filter(r=>r.action);
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
test('actual213 paid organ corridor hold and rear rest reproduce214 and roundtrip without physical changes',()=>{
 const s=restoreGame(before);assert.deepEqual(s,before);
 for(const o of orders){const result=act(s,o.action,o.payload);assert(result.ok,result.reason);assert.deepEqual(restoreGame(s),s);}
 assert.deepEqual(s,diagnostic);assert.equal(hash(s),hash(diagnostic));
 const hold=s.planetaryWar.assaults.find(r=>r.holdStageId==='senses');assert(hold);assert.equal(hold.sourceTheaterId,'eu_atlantic');assert.equal(hold.initialMassKg,2000001000);assert.equal(hold.initialFuelKg,500000000);assert.equal(hold.serviceSeconds,600);
});
test('staged organ context cannot authorize missing, wrong-endpoint or unpaid malformed owner references',()=>{
 for(const change of [
  s=>delete s.planetaryAwakening,
  s=>s.planetaryWar.assaults.find(r=>r.holdStageId==='senses').holdStageId='not-a-stage',
  s=>s.planetaryWar.assaults.find(r=>r.holdStageId==='senses').holdStageId='circulation',
  s=>s.planetaryAwakening.stages.find(r=>r.id==='senses').components.find(c=>c.theaterId==='eu_atlantic').livingKg=-1,
  s=>s.planetaryAwakening.pools.eu_atlantic.inputKg+=1e12,
  s=>s.planetaryAwakening={stages:[{id:'senses',components:[{theaterId:'eu_atlantic'}]}]}
 ]){const s=structuredClone(diagnostic);change(s);assert.throws(()=>restoreGame(s));}
});
