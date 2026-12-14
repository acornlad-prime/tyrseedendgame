import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {restoreGame,step,act} from '../src/engine.js';
const fixture=name=>JSON.parse(fs.readFileSync(new URL(`./fixtures/${name}.json`,import.meta.url),'utf8'));
function assertMaterialPreserved(before,after){
  const expectedSites=structuredClone(before.sites);const city=expectedSites.find(x=>x.id==='city');if(city?.population>0&&!city.owner)city.owner='cities';
  assert.deepEqual(after.sites,expectedSites,'civic title is normalized without changing saved industry, population, money or anatomy');
  assert.deepEqual(after.projects,before.projects);
  assert.deepEqual(after.discoveries,before.discoveries);
  assert.deepEqual(after.stats,before.stats);
  assert.equal(after.biomass,before.biomass);assert.equal(after.elapsed,before.elapsed);
  assert.equal(after.late.ark.biomass,before.late.ark.biomass);
  assert.deepEqual(after.production.orders,[]);assert.deepEqual(after.origins.discoveries,[]);
  assert.deepEqual(after.strategicOperations.jobs,[]);assert.deepEqual(after.daughterPlans.records,[]);
}
test('actual published v7 paid growth migrates unchanged and resumes its paid project',()=>{
  const raw=fixture('published-v7-paid-growth'),s=restoreGame(raw);assert.equal(s.version,19);assertMaterialPreserved(raw,s);
  const paid=s.stats.spent;step(s,9);assert.equal(s.sites.find(x=>x.id==='hollow').organs.feeder,1);assert.equal(s.stats.spent,paid);assert.equal(s.projects.length,0);assert.deepEqual(restoreGame(structuredClone(s)),s);
});
test('actual v7 public-action regional campaign migrates with its event, material, route and relationships',()=>{
  const raw=fixture('published-v7-revelation'),s=restoreGame(raw);assertMaterialPreserved(raw,s);
  assert.equal(s.campaign.path,'partnership');assert.equal(s.campaign.revelation.cause,'partnership');assert.equal(s.event.id,'revelation');
  assert.equal(s.campaign.factions.cities.biomass,raw.campaign.factions.cities.biomass);assert.equal(s.governance.agreements.length,raw.governance.agreements.length+1);assert.equal(s.governance.agreements.at(-1).kind,'water-service');assert.equal(s.governance.agreements.at(-1).terms.paymentRate,.35);
  assert.deepEqual(restoreGame(structuredClone(s)),s);assert.equal(act(s,'choice',{id:'continue'}).ok,true);step(s,.25);assert.deepEqual(restoreGame(structuredClone(s)),s);
});
test('v6-schema projection preserves published material and initializes only empty later systems',()=>{
  const raw=fixture('published-v7-paid-growth');raw.version=6;delete raw.settlements;delete raw.descendants;
  const s=restoreGame(raw);assertMaterialPreserved(raw,s);assert.deepEqual(s.descendants.jobs,[]);assert.deepEqual(s.descendants.records,[]);assert.deepEqual(s.settlements.cohorts,[]);assert.deepEqual(restoreGame(structuredClone(s)),s);
});
test('native reconstructed16 requires every canonical later state rather than silently migrating corrupt saves',()=>{
  const current=restoreGame(fixture('published-v7-paid-growth'));
  for(const key of ['dominion','configurations','story','institutions','lineage','origins','production','coordination','identity','regionalMobility','strategicOperations','daughterPlans']){const bad=structuredClone(current);delete bad[key];assert.throws(()=>restoreGame(bad),key);}
});
