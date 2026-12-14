import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createGame,restoreGame,step} from '../src/engine.js';
const legacy=()=>JSON.parse(fs.readFileSync(new URL('./fixtures/published-v14-paid-growth.json',import.meta.url),'utf8'));

test('actual schema14 paid growth migrates without new assets, payment or qualification',()=>{
  const before=legacy(),s=restoreGame(before);
  assert.equal(before.version,14);assert.equal(s.version,19);
  // Schema17 joins Saint Orison to the existing civic ledger without changing its population or assets.
 before.sites.find(t=>t.id==='city').owner='cities';
 for(const key of ['sites','projects','stats','discoveries','governance','settlements','daughterPlans','late'])assert.deepEqual(s[key],before[key],key);
  assert.equal(s.descendants.version,2);
  assert.deepEqual({...s.descendants,version:before.descendants.version},before.descendants);
  assert.deepEqual({...s.institutions,version:before.institutions.version},before.institutions);
  assert.equal(s.elapsed,before.elapsed);assert.equal(s.biomass,before.biomass);
  assert.deepEqual(s.strategicOperations.jobs,[]);
  assert.deepEqual(s.dominion.offers,[]);assert.equal(s.sibling.rivalry.plan,null);
  assert.equal(s.lineage.received,0);assert.equal(s.lineage.compact,null);assert.equal(s.lineage.negotiation,null);
  assert.deepEqual(restoreGame(structuredClone(s)),s);
  const paid=s.stats.spent;step(s,9);
  assert.equal(s.projects.length,0);assert.equal(s.sites.find(x=>x.id==='hollow').organs.feeder,1);assert.equal(s.stats.spent,paid);
});

test('new schema15 memories roundtrip and reject unsupported future versions',()=>{
  const s=createGame();assert.equal(s.version,19);assert.deepEqual(restoreGame(structuredClone(s)),s);
  assert.throws(()=>restoreGame({...s,version:s.version+1}));
});

test('native15 cannot opt into legacy feature contracts by replacing a nested schema',()=>{
  const old=legacy(),current=restoreGame(old);
  for(const key of ['lineage','dominion','strategicOperations','regionalMobility','sibling']){
    const forged=structuredClone(current);forged[key]=structuredClone(old[key]);
    assert.throws(()=>restoreGame(forged),`${key}: old nested schema needs an actual pre15 save`);
  }
});
