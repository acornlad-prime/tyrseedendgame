import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {restoreGame} from '../src/engine.js';
import {restorePlanetarySectors} from '../src/planetary-sectors.js';
const checkpoints=[['991:55','9353a80e3a00e8d4cc54953a786302f0e35c57e52e3e8f8b0f7eeaa4c9de8a8b','SECTOR_PRECISION_991'],['1005:28','e784666e26097f1e8d13c687188a089af6833984f909a4e14181291c104b7000','SECTOR_PRECISION_1005']];
function load([,hash,override]){const bytes=readFileSync(process.env[override]||new URL(`../artifacts/browser-checkpoints/sha256/${hash}/save.json`,import.meta.url));assert.equal(createHash('sha256').update(bytes).digest('hex'),hash);return JSON.parse(bytes);}
for(const item of checkpoints)test(`earned ${item[0]} sector ledgers restore and roundtrip exactly`,()=>{const raw=load(item),before=structuredClone(raw),restored=restoreGame(raw);assert.deepEqual(raw,before);assert.deepEqual(restored.planetaryWar.sectors,raw.planetaryWar.sectors);assert.deepEqual(restored.planetaryWar.accounts,raw.planetaryWar.accounts);assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(restored))),restored);});
test('operand-scale tolerance does not permit meaningful asset creation or owner mismatches',()=>{
 const original=load(checkpoints[1]);
 for(const key of ['materielUnits','fuelUnits']){
  const s=structuredClone(original),x=s.planetaryWar.sectors.oc_australia.sectors.find(x=>x.id==='east');x[key]+=1;assert.throws(()=>restorePlanetarySectors(s.planetaryWar.sectors,s),/asset movement proof/);
  const owner=structuredClone(original);owner.planetaryWar.accounts.oc_australia[key]+=1;assert.throws(()=>restorePlanetarySectors(owner.planetaryWar.sectors,owner),/finite human owner/);
  for(const bad of [-1,NaN,Infinity]){const invalid=structuredClone(original);invalid.planetaryWar.sectors.oc_australia.sectors.find(x=>x.id==='east')[key]=bad;assert.throws(()=>restorePlanetarySectors(invalid.planetaryWar.sectors,invalid));}
 }
});
