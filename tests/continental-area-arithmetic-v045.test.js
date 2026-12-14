import fs from 'node:fs';import assert from 'node:assert/strict';import test from 'node:test';import {gunzipSync} from 'node:zlib';
import {restoreGame} from '../src/engine.js';
import{beginHungerDomainAreaArithmetic,addHungerDomainArea,hungerDomainAreaArithmeticValid}from'../src/hunger-domain-area-arithmetic.js';
import{addPlanetarySourceAmount}from'../src/planetary-source-arithmetic.js';
test('earned harvest area mirrors preserve exact state and reject false geography',()=>{
const raw=gunzipSync(Buffer.from(fs.readFileSync(new URL('./fixtures/planetary-mind-v045/earned-world-harvest-area-interrupted-v1.json.gz.b64',import.meta.url),'utf8'),'base64')),s=JSON.parse(raw);assert.deepEqual(restoreGame(s),s);
const forged=structuredClone(s);forged.hungerDomains.domains.asia.consumedArea+=1;forged.hungerBiosphere.domains.asia.consumedArea+=1;assert.throws(()=>restoreGame(forged),/Continental operation/);
const c=structuredClone(s),id='asia',r=Object.values(c.planetaryTheaters.theaters).find(r=>r.domainId===id);beginHungerDomainAreaArithmetic(c,id);const offsets=structuredClone(c.hungerDomains.domains[id].areaArithmetic.offsets);
for(let i=0;i<10000;i++){const delta=.0000314159;addPlanetarySourceAmount(r,'consumedAreaKm2',delta);addHungerDomainArea(c,id,'consumedArea',delta);addHungerDomainArea(c,id,'bio:consumedArea',delta);r.materialEvents++;}
assert(hungerDomainAreaArithmeticValid(c,id));assert.deepEqual(c.hungerDomains.domains[id].areaArithmetic.offsets,offsets);
});
