import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/engine.js';
import {earthDomainsForState} from '../src/earth-setting.js';
import {createHungerBiosphere,planetaryAreaTolerance} from '../src/hunger-biosphere.js';
import {createHungerDomains,restoreHungerDomains} from '../src/hunger-domains.js';
import {ensurePlanetaryTheaters,withdrawPlanetaryTheaterMaterial,planetaryTheaterDomainTotals} from '../src/planetary-theaters.js';

function exhaustedOcean(){const s=createGame();s.campaign.act=4;s.discoveries.push('planetary_metabolism','language');s.event=null;s.hungerDomains=createHungerDomains(s);s.hungerBiosphere=createHungerBiosphere(s);assert(ensurePlanetaryTheaters(s).ok);for(const r of Object.values(s.planetaryTheaters.theaters).filter(r=>r.domainId==='ocean'))assert(withdrawPlanetaryTheaterMaterial(s,r.id,r.stockKg,{sourceId:'authored-roundoff-case'}).ok);return s;}

test('independently accumulated planetary and continental area receipts combine only their tight comparison bounds',()=>{
 const s=exhaustedOcean(),domain=earthDomainsForState(s).find(d=>d.id==='ocean'),expected=planetaryTheaterDomainTotals(s,'ocean').consumedAreaKm2,ulp=2**(Math.floor(Math.log2(domain.areaKm2))-52),area=expected-96*ulp;
 // Exact96-ULP negative drift found at22,932s in earned-nuclear-attention-03.
 assert(96*ulp>planetaryAreaTolerance(domain.areaKm2));s.hungerDomains.domains.ocean.consumedArea=area;s.hungerBiosphere.domains.ocean.consumedArea=area;const before=structuredClone(s),restored=restoreHungerDomains(s.hungerDomains,s);
 assert.deepEqual(restored,s.hungerDomains);assert.deepEqual(s,before);assert.equal(restored.domains.ocean.stock,before.hungerDomains.domains.ocean.stock);assert.equal(restored.domains.ocean.consumedArea,area);
 for(const change of [r=>r.domains.ocean.consumedArea=expected-1000*ulp,r=>r.domains.ocean.consumedArea=domain.areaKm2+96*ulp,r=>r.domains.ocean.stock+=1000,r=>r.domains.ocean.population++]){const raw=structuredClone(s.hungerDomains);change(raw);assert.throws(()=>restoreHungerDomains(raw,s));}
});
