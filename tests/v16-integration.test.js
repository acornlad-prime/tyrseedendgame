import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createGame,restoreGame,step} from '../src/engine.js';
const old=()=>JSON.parse(fs.readFileSync(new URL('./fixtures/published-v15-paid-growth.json',import.meta.url),'utf8'));
test('actual v15 paid growth migrates with no retroactive politics or capability observations',()=>{
 const raw=old(),s=restoreGame(raw);assert.equal(raw.version,15);assert.equal(s.version,createGame().version);
 // Schema17 joins Saint Orison to the existing civic ledger without changing its population or assets.
 raw.sites.find(t=>t.id==='city').owner='cities';
 for(const key of ['sites','projects','stats','discoveries','dominion','strategicOperations'])assert.deepEqual(s[key],raw[key],key);
 const sibling=structuredClone(s.sibling);delete sibling.agenda;sibling.version=raw.sibling.version;delete sibling.rivalry.history;delete sibling.rivalry.reviewAt;delete sibling.rivalry.exchanges;sibling.rivalry.version=raw.sibling.rivalry.version;assert.deepEqual(sibling,raw.sibling);
 const lineage=structuredClone(s.lineage);delete lineage.strategy;lineage.version=raw.lineage.version;assert.deepEqual(lineage,raw.lineage);if(s.lineage.strategy)assert.equal(s.lineage.strategy.spent,0);assert.deepEqual(s.sibling.agenda.inherited,[]);
 assert.deepEqual(s.institutions.observations,[]);assert.deepEqual(s.campaign.revelation.response.relations,[]);
 const paid=s.stats.spent;step(s,9);assert.equal(s.projects.length,0);assert.equal(s.stats.spent,paid);
 assert.deepEqual(restoreGame(structuredClone(s)),s);
});
test('native16 cannot disguise old disclosure or institution schemas as current',()=>{
 const raw=old(),current=restoreGame(raw);
 for(const key of ['institutions','revelation']){const bad=structuredClone(current);if(key==='institutions')bad.institutions=raw.institutions;else bad.campaign.revelation=raw.campaign.revelation;assert.throws(()=>restoreGame(bad));}
});
