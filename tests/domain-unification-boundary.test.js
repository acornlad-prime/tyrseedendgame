import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/engine.js';
import {createHungerDomains,hungerDomainsIdentityBoundaryReason as reason} from '../src/hunger-domains.js';
import {earthDomainForState} from '../src/earth-setting.js';
function fixture(){const s=createGame();s.hungerDomains=createHungerDomains(s);return s;}
test('destructive domain work preserves exact pending identity source without banning unrelated tracts',()=>{const s=fixture(),d=earthDomainForState(s,'europe'),r=s.hungerDomains.domains.europe;const a={domainUnificationReserved:()=>r.population-1,domainUnificationPopulation:()=>0};assert.equal(reason(s,{domainId:d.id,mode:'harvest',targetArea:d.areaKm2/r.initialPopulation},a),'');assert.match(reason(s,{domainId:d.id,mode:'harvest',targetArea:d.areaKm2*10/r.initialPopulation},a),/reserved/);assert.equal(reason(s,{domainId:d.id,mode:'steward',targetArea:d.areaKm2},a),'');});
test('in-situ tissue protects real habitat footprint once, not an entire domain',()=>{const s=fixture(),d=earthDomainForState(s,'europe');s.planetaryScale={districts:[{domainId:d.id,targetAreaKm2:10}]};const a={domainUnificationReserved:()=>0,domainUnificationPopulation:()=>500000};assert.equal(reason(s,{domainId:d.id,mode:'convert',targetArea:1},a),'');assert.equal(reason(s,{domainId:d.id,mode:'convert',targetArea:d.areaKm2-10},a),'');assert.match(reason(s,{domainId:d.id,mode:'convert',targetArea:d.areaKm2-9},a),/footprint/);});
