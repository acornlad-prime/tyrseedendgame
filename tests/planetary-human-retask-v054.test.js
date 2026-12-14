import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {act,step,restoreGame} from '../src/engine.js';
import {planetaryHumanOperation,planetaryHumanOperationQuote,planetaryWarObservedTransitTargets} from '../src/planetary-war.js';
const load=path=>JSON.parse(fs.readFileSync(new URL('../'+path,import.meta.url)));
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const accepted='artifacts/v054-continuous/067-southern-cone-crossing/checkpoint.json';
const failed='artifacts/v054-continuous/068-paid-route-defense/diagnostic-state.json';
test('actual paid defense segment survives arrival and retask without reusing departure knowledge',()=>{
 const original=load(accepted).state;assert.equal(sha(original),'c760adfc7c4070346890696849cfe4d4bf9682d4ad676158e1d1347ee9782a4f');const s=restoreGame(structuredClone(original));
 const failedState=load(failed);assert.throws(()=>restoreGame(structuredClone(failedState)),'The old stale stamp is not forgiven by restore');
 const r=act(s,'planetary-metabolism-grow',{theaterId:'ocn_southern',role:'defense',amountKg:24000000});assert(r.ok,r.message);
 const f=()=>s.planetaryWar.formations.find(f=>f.id==='planetary-formation-36');assert.equal(f().playerObservedDepartureAt,21016);assert.equal(f().status,'moving');
 let checkedArrival=false;for(let i=0;i<600;i++){step(s,.25);if(!checkedArrival&&f().status!=='moving'){checkedArrival=true;assert.deepEqual(restoreGame(structuredClone(s)),s);assert(!planetaryWarObservedTransitTargets(s,'ocn_southern').some(x=>x.id===f().id));}}
 assert(checkedArrival);assert.equal(s.elapsed,21886.5);assert.equal(f().startedAt,21856);assert.equal(f().playerObservedDepartureAt,undefined);
 const expected=structuredClone(failedState);delete expected.planetaryWar.formations.find(f=>f.id==='planetary-formation-36').playerObservedDepartureAt;
 assert.deepEqual(s,expected,'Only stale current-departure knowledge changes; actual history, matter and time remain');assert.deepEqual(restoreGame(structuredClone(s)),s);
 // Direct human-owner diagnostic from this actual state, not another player campaign action.
 // Find a genuinely affordable new departure under its ordinary native quote.
 const candidates=[];for(const formation of s.planetaryWar.formations){for(const targetTheaterId of ['sa_southern','ocn_southern']){for(const kind of ['retreat','reinforce']){const q=planetaryHumanOperationQuote(s,formation.id,kind,{targetTheaterId});if(q.ok)candidates.push({formation,kind,targetTheaterId});}}}
 const unobserved=candidates.find(x=>!s.planetaryMetabolism.nodes[x.formation.theaterId]);assert(unobserved,'An actual distant formation has an affordable new departure');
 const q=planetaryHumanOperation(s,unobserved.formation.id,unobserved.kind,{targetTheaterId:unobserved.targetTheaterId});assert(q.ok,q.reason);assert.equal(unobserved.formation.playerObservedDepartureAt,undefined);assert.equal(unobserved.formation.startedAt,s.elapsed);assert(!planetaryWarObservedTransitTargets(s,unobserved.formation.theaterId).some(x=>x.id===unobserved.formation.id));assert.deepEqual(restoreGame(structuredClone(s)),s);
});
