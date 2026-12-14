import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {restoreGame,act,quotePlanetaryInvasion,advanceRealtime,realtimeStepSeconds} from '../src/engine.js';
import {planetaryAwakeningProof} from '../src/planetary-awakening.js';
import {departureEarnedInput} from './fixtures/departure-strategy-v069/earned-input.js';

// The exact earned pre-hunt export plus native activation of its mature mantle
// and one quarterstep. The shared factory records/verifies that derivation.
// These disposable branches never resume or change the user's live save.
const payload={theaterId:'sa_amazon',kind:'navigation',tier:'continental',confirm:true};
const fresh=departureEarnedInput;
const snapshot=s=>JSON.parse(JSON.stringify(s));
const yes=r=>assert.equal(r.ok,true,r.reason||r.message);
const prep=s=>s.planetaryAwakening.preparation[0];
const roundtrip=s=>assert.deepEqual(restoreGame(snapshot(s)),s);
const close=(a,b)=>assert(Math.abs(a-b)<=Math.max(1e-7,Math.abs(a)*1e-10),`${a} != ${b}`);

test('earned full-engine preparation review is inert and commit pays without completing work',()=>{
 const s=fresh(),before=snapshot(s),q=quotePlanetaryInvasion(s,'planetary-awakening-prepare',payload);
 yes(q);assert.deepEqual(s,before);assert.equal(act(s,'planetary-awakening-prepare',{...payload,confirm:false}).ok,false);
 // A refused action may set the existing toast, but no paid owner or resources.
 assert.equal(s.planetaryAwakening.preparation,undefined);
 assert.deepEqual(s.planetaryMetabolism,before.planetaryMetabolism);
 const node=s.planetaryMetabolism.nodes[payload.theaterId],reserve=node.reserveKg,defense=node.roles.defense,fuel=node.fuelKg;
 yes(act(s,'planetary-awakening-prepare',payload));const r=prep(s);
 assert.equal(s.elapsed,before.elapsed);assert.equal(r.status,'building');assert.equal(r.workKg,0);assert.equal(r.suppliedSeconds,0);
 close(reserve-node.reserveKg,q.structureKg+q.fuelKg);
 close(defense-node.roles.defense,q.guardKg);close(fuel-node.fuelKg,q.guardFuelKg);
 assert.equal(s.planetaryMetabolism.reservations.find(g=>g.id===r.reservationId).status,'reserved');
 assert.equal(s.planetaryMetabolism.exports.filter(e=>e.id===r.id).length,1);
 assert(planetaryAwakeningProof(s).conserved);roundtrip(s);
});

test('earned full-engine native work, hold, reload and resume keep the original paid anatomy',()=>{
 let s=fresh();yes(act(s,'planetary-awakening-prepare',payload));const initial=prep(s),start=s.elapsed,id=initial.id;
 yes(act(s,'pause'));advanceRealtime(s,realtimeStepSeconds(s));if(!s.paused)yes(act(s,'pause'));
 assert.equal(s.elapsed-start,.25);assert(prep(s).workKg>0);assert(prep(s).suppliedSeconds>0);assert(prep(s).suppliedSeconds<180);
 const work=prep(s).workKg,tissue=prep(s).livingKg,paidReceipt=snapshot(prep(s).receipt),oldReservation=prep(s).reservationId;
 yes(act(s,'planetary-awakening-prepare-stop',{id}));assert.equal(prep(s).status,'held');
 assert.equal(s.planetaryMetabolism.reservations.find(g=>g.id===oldReservation).status,'settled');
 roundtrip(s);s=restoreGame(snapshot(s));const reserve=s.planetaryMetabolism.nodes[payload.theaterId].reserveKg;
 yes(act(s,'planetary-awakening-prepare-resume',{id,confirm:true}));
 assert.equal(prep(s).status,'building');assert.equal(prep(s).workKg,work);assert.equal(prep(s).livingKg,tissue);
 assert.deepEqual(prep(s).receipt,paidReceipt);assert.equal(s.planetaryMetabolism.nodes[payload.theaterId].reserveKg,reserve);
 assert.equal(s.planetaryMetabolism.exports.filter(e=>e.id===id).length,1);assert.equal(prep(s).guardReservations.length,2);
 assert.notEqual(prep(s).reservationId,oldReservation);assert(planetaryAwakeningProof(s).conserved);roundtrip(s);
});

test('every protected decision blocks new preparation and still allows a safe hold',()=>{
 // Deliberately authored pending-owner sentinels test dispatch guards only.
 // They are not imported as earned stories or counted as pacing evidence.
 const cases=[['event',{id:'diagnostic-event'}],['lifeStory',{pending:{id:'diagnostic-life'}}],['livingEarthStory',{pending:{id:'diagnostic-earth'}}],['earthPressureStory',{pending:{id:'diagnostic-pressure'}}],['planetaryEngagement',{operations:[{id:'diagnostic-terms',status:'terms'}]}]];
 for(const [key,value] of cases){
  const s=fresh();yes(act(s,'planetary-awakening-prepare',payload));const prior=s[key],r=prep(s),at=s.elapsed;
  s[key]=structuredClone(value);const pending=snapshot(s[key]),met=snapshot(s.planetaryMetabolism);
  assert.equal(quotePlanetaryInvasion(s,'planetary-awakening-prepare',{...payload,theaterId:'na_us'}).ok,false,key);
  assert.equal(act(s,'planetary-awakening-prepare',{...payload,theaterId:'na_us'}).ok,false,key);
  assert.deepEqual(s.planetaryMetabolism,met);yes(act(s,'planetary-awakening-prepare-stop',{id:r.id}));
  assert.equal(prep(s).status,'held');assert.equal(s.elapsed,at);assert.deepEqual(s[key],pending);
  assert.equal(quotePlanetaryInvasion(s,'planetary-awakening-prepare-resume',{id:r.id,confirm:true}).ok,false,key);
  s[key]=prior;roundtrip(s);
 }
});

test('full-save importer rejects missing refit ownership and an orphan guard reference',()=>{
 const s=fresh();yes(act(s,'planetary-awakening-prepare',payload));roundtrip(s);
 const absent=snapshot(s);delete absent.planetaryAwakening.preparation;assert.throws(()=>restoreGame(absent));
 const orphan=snapshot(s);orphan.planetaryAwakening.preparation[0].guardReservations[0]='missing-paid-guard';assert.throws(()=>restoreGame(orphan));
 const replaced=snapshot(s);replaced.planetaryAwakening.preparation[0].receipt.amountKg++;assert.throws(()=>restoreGame(replaced));
});

test('a genuine completed integration keeps the exact no-refit ending shape and rejects a useless refit',()=>{
 const dir=new URL('../docs/qa/decision-pass-v069/baseline/integration/',import.meta.url),report=JSON.parse(readFileSync(new URL('result.json',dir))),raw=readFileSync(new URL('terminal.json.gz',dir));
 assert.equal(createHash('sha256').update(raw).digest('hex'),report.artifacts.find(a=>a.path==='terminal.json.gz').sha256);
 const noRefit=restoreGame(JSON.parse(gunzipSync(raw)));yes(act(noRefit,'planetary-awakening-finish',{confirm:true}));
 assert.equal(Object.hasOwn(noRefit.ending.planetary,'departurePreparation'),false);roundtrip(noRefit);
 const finishedTarget=restoreGame(JSON.parse(gunzipSync(raw)));
 assert.equal(quotePlanetaryInvasion(finishedTarget,'planetary-awakening-prepare',payload).ok,false);
 assert.equal(finishedTarget.planetaryAwakening.preparation,undefined);
});
