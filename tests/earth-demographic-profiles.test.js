import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { EARTH_CENSUS_PROFILE, EARTH_LEGACY_CENSUS_PROFILE, EARTH_SITES, earthSiteDefinition, earthSitesForState, earthSiteForState, earthDomainsForState, earthDomainInitialPopulation, EARTH_LAND_BUDGET_KM2, EARTH_OCEAN_BUDGET_KM2 } from '../src/earth-setting.js';
import { SITES } from '../src/content.js';
import { WORLD_SITES } from '../src/world-content.js';
import { createHungerDomains, restoreHungerDomains } from '../src/hunger-domains.js';
import { hungerBiosphereView, restoreHungerBiosphere } from '../src/hunger-biosphere.js';
import { earthSiteContextPanel } from '../src/earth-ui.js';
const sum=xs=>xs.reduce((a,b)=>a+b,0), legacy={earthCensusProfile:EARTH_LEGACY_CENSUS_PROFILE};
function genuine(){return JSON.parse(zlib.gunzipSync(Buffer.from(fs.readFileSync(new URL('./fixtures/earned-v029-revoked-body-access.json.gz.b64',import.meta.url),'utf8').trim(),'base64')));}
test('fresh Earth scopes have plausible rounded populations and explicit nonoverlap',()=>{
 assert.equal(EARTH_SITES.metropolis.population,28000000);assert.equal(EARTH_SITES.metropolis.areaKm2,1483);
 assert.equal(EARTH_SITES.granary.population,265000000);assert.equal(EARTH_SITES.granary.areaKm2,240928);
 assert.match(EARTH_SITES.granary.geographicScope,/Delhi.*excluded/);assert.match(EARTH_SITES.metropolis.geographicScope,/neighboring.*excluded/);
 assert.equal(EARTH_SITES.icevault.population,3000);assert.equal(EARTH_SITES.orbital.population,30000);
 for(const id of ['uplands','archipelago','caldera','desert'])assert.ok(EARTH_SITES[id].population>0);
 assert.equal(EARTH_SITES.forest.longitude,15.8);assert.deepEqual(EARTH_SITES.forest.authorityIds,['COG']);
 assert.equal([...SITES,...WORLD_SITES].length,24);for(const d of [...SITES,...WORLD_SITES])assert.equal(d.population,EARTH_SITES[d.id].population);
 for(const site of Object.values(EARTH_SITES)){assert.ok(site.populationScope);assert.ok(site.areaScope);assert.ok(Object.isFrozen(site.authorityIds));}
 const d=earthSiteDefinition({id:'metropolis',owner:'cities',access:'treaty',owned:false});assert.equal(d.owner,'cities');assert.equal(d.access,'treaty');assert.equal(d.owned,false);
});
test('both immutable profiles partition initial people and area once; changed residents never refill a remainder',()=>{
 for(const profile of [EARTH_CENSUS_PROFILE,EARTH_LEGACY_CENSUS_PROFILE]){
  const s={earthCensusProfile:profile,elapsed:0,sites:Object.entries(earthSitesForState(profile)).map(([id,t])=>({id,...t}))};
  const domains=createHungerDomains(s),initial=sum(Object.values(domains.domains).map(d=>d.population));
  assert.equal(initial+sum(s.sites.map(t=>t.population)),9200000000);
  for(const [land,budget]of [[true,EARTH_LAND_BUDGET_KM2],[false,EARTH_OCEAN_BUDGET_KM2]])assert.ok(Math.abs(sum(s.sites.filter(t=>t.terrestrial===land).map(t=>t.operationalAreaKm2??t.areaKm2))+sum(earthDomainsForState(s).filter(d=>d.terrestrial===land).map(d=>d.areaKm2))-budget)<1e-6);
  const before=earthDomainInitialPopulation(s,'asia');s.sites.find(t=>t.id==='metropolis').population=0;assert.equal(earthDomainInitialPopulation(s,'asia'),before);
 }
 assert.equal(earthDomainInitialPopulation(legacy,'asia'),5195250000);
 assert.equal(earthSiteForState(legacy,'metropolis').areaKm2,1200);
 assert.doesNotMatch(earthSiteDefinition(WORLD_SITES.find(t=>t.id==='metropolis'),legacy).description,/28 million/);
 assert.throws(()=>earthSitesForState({earthCensusProfile:'forged-profile'}));
});
test('genuine shipped schema30 paid conversion keeps historical area, lost people and all finite receipts',()=>{
 const raw=genuine(),s={...raw,...legacy},before=structuredClone(raw);
 const domains=restoreHungerDomains(raw.hungerDomains,s),biosphere=restoreHungerBiosphere(raw.hungerBiosphere,s);
 assert.deepEqual(domains,{...raw.hungerDomains,version:3,civicAid:[]});assert.deepEqual(biosphere,raw.hungerBiosphere);
 assert.equal(domains.jobs[0].residentsLost,2);assert.equal(domains.jobs[0].affectedArea,.1);
 assert.equal(s.sites.find(t=>t.id==='metropolis').population,2369451);
 assert.equal(hungerBiosphereView(s).regions.find(t=>t.siteId==='metropolis').areaKm2,1200);
 const panel=earthSiteContextPanel(s.sites.find(t=>t.id==='metropolis'),s);assert.match(panel,/1,200/);assert.match(panel,/Original authored district population/);assert.doesNotMatch(panel,/28,000,000|1,483/);
 assert.deepEqual(raw,before);
 assert.throws(()=>restoreHungerDomains(raw.hungerDomains,{...s,earthCensusProfile:EARTH_CENSUS_PROFILE}),'Historical bills cannot be relabeled as the new profile');
});
