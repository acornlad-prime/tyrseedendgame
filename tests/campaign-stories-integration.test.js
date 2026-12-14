import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGame,act,step,getView,restoreGame} from '../src/engine.js';
const systems=['campaignLegacy','campaignRivals','campaignFrontiers','campaignResidents','campaignCrises'];
const copy=structuredClone;
test('connected lives initialize for all starts with pure views and exact native round trips',()=>{
 for(const origin of ['hollow','marsh','quarry','reservoir']){
  const s=createGame(origin),before=copy(s),view=getView(s,{includePlanning:false});
  assert.equal(s.version,21);for(const key of systems){assert.ok(s[key],key);assert.ok(view[key],key);}
  assert.deepEqual(s,before);assert.deepEqual(restoreGame(copy(s)),s);
  step(s,1);assert.deepEqual(restoreGame(copy(s)),s);
 }
});
test('the actual published v0.20 life preserves its world, ending and previous histories',()=>{
 const raw=JSON.parse(readFileSync(new URL('./fixtures/published-v20-completed-life.json',import.meta.url)));
 assert.equal(raw.version,19);assert.ok(raw.ending);const s=restoreGame(copy(raw));assert.equal(s.version,21);
 for(const key of ['ending','sites','elapsed','stats','totalGathered','projects','discoveries','late','fleet','campaign','descendants','settlements','lifeStory','experienceBonds','experienceFinales'])assert.deepEqual(s[key],raw[key],key);
 for(const key of systems)assert.ok(s[key],key);
 assert.deepEqual(restoreGame(copy(s)),s);
});
test('native schema requires all five connected-life records',()=>{
 for(const key of systems){const raw=createGame();delete raw[key];assert.throws(()=>restoreGame(raw),key);}
});
test('new controls cannot change material history after a completed life',()=>{
 const s=restoreGame(JSON.parse(readFileSync(new URL('./fixtures/published-v20-completed-life.json',import.meta.url))));
 for(const action of ['life-legacy-choose','life-rivals-choose','life-frontier-start','life-resident-choose','life-crisis-choose']){
  const before=copy(s);assert.equal(act(s,action,{}).ok,false,action);assert.deepEqual(s,before,action);
 }
});
