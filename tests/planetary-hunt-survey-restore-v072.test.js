import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {restoreGame} from '../src/engine.js';
import {restorePlanetaryAwakeningHunt as restoreHunt} from '../src/planetary-awakening-hunt.js';

const root=new URL('../',import.meta.url);
const boundary='docs/qa/decision-pass-v069/after/final-hunt/';
const bytes=readFileSync(new URL(`${boundary}terminal.json.gz`,root));
const json=gunzipSync(bytes);
const earned=JSON.parse(json);
const report=JSON.parse(readFileSync(new URL(`${boundary}result.json`,root)));
const sha256=value=>createHash('sha256').update(value).digest('hex');
const snapshot=()=>structuredClone(earned);
const sortie=s=>s.planetaryAwakening.hunt.sorties[0];
const requiredWork=r=>r.loans.reduce((total,l)=>total+l.livingKg+l.returnedKg,0)*.0001*r.encounter.surveySeconds;
const invalidHunt=/Invalid planetary hunting encounter or source\/material journey/;

test('immutable earned survey terminal and full save restore without changing paid work or any owner',()=>{
 assert.equal(sha256(bytes),'6e33768d4e3ae1c369a30e9ee1c09f736775fe2033ee5725c587fe2f6acac8c7');
 assert.equal(sha256(json),'68209642d35f19f3739b203f55a9914dc9f6ddf6147939da6f886215658f8509');
 assert.equal(report.artifacts.find(a=>a.path==='terminal.json.gz').sha256,sha256(bytes));
 assert.equal(report.terminal.stateSha256,sha256(json));
 assert.equal(report.sourceIdentity.sha256,'d48b6fcbac7717d445f8303f54a112a093e2a8605bae36ed9aa4536919684e9b');
 assert.equal(report.input.kind,'immutable-earned-browser-export');
 assert.equal(sha256(readFileSync(new URL(report.input.path,root))),report.input.sha256);
 assert.equal(sha256(readFileSync(new URL(report.input.provenancePath,root))),report.input.provenanceSha256);
 assert.deepEqual(report.input.assistance,[]);
 assert.deepEqual(report.assistance,[]);
 assert.equal(report.wholeNativeEngine,true);
 assert.equal(report.nativeMicrostepSeconds,.25);
 assert.equal(report.steps,347);
 assert.equal(report.nativeSeconds,86.75);
 assert.equal(report.reason,'meaningful-boundary');
 assert.equal(report.error,null);
 const raw=snapshot(),before=structuredClone(raw),r=sortie(raw);
 assert.equal(r.status,'staging');
 assert.equal(r.encounter.surveySeconds,60);
 assert.equal(r.encounter.revealed,true);
 assert.equal(r.encounter.surveyWorkKg,287999999.9999933);
 assert.equal(requiredWork(r),288000000);
 assert(requiredWork(r)-r.encounter.surveyWorkKg>1e-7,'The original absolute tolerance rejects this earned boundary');
 assert.deepEqual(restoreHunt(raw.planetaryAwakening.hunt,raw),raw.planetaryAwakening.hunt);
 const restored=restoreGame(raw);
 assert.deepEqual(raw,before,'Restore must not repair or rewrite the input');
 for(const owner of ['planetaryAwakening','planetaryMetabolism','planetaryTheaters','planetaryWar']){
  assert.equal(sha256(JSON.stringify(restored[owner])),sha256(JSON.stringify(before[owner])),`${owner} is unchanged`);
 }
 assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(restored))),restored);
});

test('survey lower bound rejects work outside the existing conserved-owner tolerance',()=>{
 const required=requiredWork(sortie(earned)),tolerance=Math.max(1e-7,required*1e-10);
 for(const deficit of [tolerance*2,1,1e6,required]){
  const raw=snapshot();
  sortie(raw).encounter.surveyWorkKg=required-deficit;
  assert.throws(()=>restoreHunt(raw.planetaryAwakening.hunt,raw),invalidHunt,`${deficit} kg unpaid work`);
 }
});

test('survey totals and the six paid source loans must still agree',()=>{
 for(const mutate of [
  r=>{r.encounter.surveyWorkKg=r.paidWorkKg+1;},
  r=>{r.paidWorkKg-=1;},
  r=>{r.loans[0].paidWorkKg-=1;},
  r=>{r.encounter.surveyWorkKg=0;r.paidWorkKg=0;for(const l of r.loans)l.paidWorkKg=0;},
 ]){
  const raw=snapshot();mutate(sortie(raw));
  assert.throws(()=>restoreHunt(raw.planetaryAwakening.hunt,raw),invalidHunt);
 }
});

test('counterfeit work balanced inside the hunt still fails the unchanged source-owner account',()=>{
 const raw=snapshot(),r=sortie(raw),extra=6e8;
 r.encounter.surveyWorkKg+=extra;r.paidWorkKg+=extra;
 for(const l of r.loans)l.paidWorkKg+=extra/r.loans.length;
 // Hunt subtotals alone are coherent. No construction work or fuel was paid
 // in any source pool, so the full owner validation must reject this forgery.
 assert.doesNotThrow(()=>restoreHunt(raw.planetaryAwakening.hunt,raw));
 assert.throws(()=>restoreGame(raw),/Invalid planetary/);
});

test('survey numbers, earned reveal, contact and commitment times retain strict bounds',()=>{
 for(const key of ['surveySeconds','surveyWorkKg','jettisonMineralKg'])for(const value of [-1,NaN,Infinity,-Infinity]){
  const raw=snapshot();sortie(raw).encounter[key]=value;
  assert.throws(()=>restoreHunt(raw.planetaryAwakening.hunt,raw),invalidHunt,`${key}: ${value}`);
 }
 for(const mutate of [
  (e,r,s)=>{e.surveySeconds=60.01;},
  e=>{e.revealed=false;},
  e=>{e.focus='invented';},
  e=>{e.contactAt=null;},
  (e,r)=>{e.contactAt=r.startedAt+599;},
  (e,r,s)=>{e.contactAt=s.elapsed+1;},
  (e,r,s)=>{e.committedAt=s.elapsed+1;},
  e=>{e.committedAt=e.contactAt+e.surveySeconds-1;},
  e=>{e.jettisonMineralKg=1;},
 ]){
  const raw=snapshot(),r=sortie(raw);mutate(r.encounter,r,raw);
  assert.throws(()=>restoreHunt(raw.planetaryAwakening.hunt,raw),invalidHunt);
 }
 for(const key of ['contactAt','committedAt'])for(const value of [-1,NaN,Infinity]){
  const raw=snapshot();sortie(raw).encounter[key]=value;
  assert.throws(()=>restoreHunt(raw.planetaryAwakening.hunt,raw),invalidHunt,`${key}: ${value}`);
 }
});

test('loan anatomy, carried fuel and finite target matter remain conserved',()=>{
 for(const mutate of [
  h=>{h.sorties[0].loans[0].livingKg+=1e6;},
  h=>{h.sorties[0].loans[0].fuelKg+=1e6;},
  h=>{h.target.remainingMineralKg+=1e6;},
  h=>{h.cargo.carbonKg=1e6;},
 ]){
  const raw=snapshot();mutate(raw.planetaryAwakening.hunt);
  assert.throws(()=>restoreHunt(raw.planetaryAwakening.hunt,raw),invalidHunt);
 }
});
