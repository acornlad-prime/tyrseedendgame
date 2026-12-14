import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/engine.js';
import {planetaryScaleRegions,planetaryScaleJurisdictions,planetaryScaleTotals} from '../src/planetary-scale.js';
import {planetaryCivilizationAccess,planetaryCivilizationOperatingRights} from '../src/civilization-scale.js';

test('lightweight jurisdiction fields exactly match full projections without frozen population or ownership',()=>{
 const s=createGame();
 const check=()=>{const full=planetaryScaleRegions(s);for(const light of planetaryScaleJurisdictions(s)){const r=full.find(r=>r.id===light.id);for(const [key,value]of Object.entries(light))assert.deepEqual(value,r[key],`${light.id}.${key}`);}};
 check();s.sites.find(t=>t.id==='granary').population-=100;s.sites.find(t=>t.id==='orbital').discovered=true;check();
 s.hungerDomains.domains.asia.population-=200;check();
});

test('native access and rights remain identical through charter, owner, population and abandonment changes',()=>{
 const s=createGame(),full={planetaryScaleRegions},light={planetaryScaleRegions,planetaryScaleJurisdictions};
 const r=planetaryScaleRegions(s).find(r=>r.id==='site:granary'),t=s.sites.find(t=>t.id==='granary');
 const represented=planetaryScaleRegions(s).filter(n=>n.siteId&&n.authorityIds.some(id=>r.authorityIds.includes(id)));
 const ids=[...new Set([t.owner,...represented.map(n=>s.sites.find(t=>t.id===n.siteId).owner)].filter(id=>s.campaign.factions[id]))];
 const a={id:'comparison',regionId:r.id,kind:'service',status:'active',authorityKey:JSON.stringify({authorities:[...r.authorityIds].sort(),representedTreasuries:ids.sort()}),people:100000};
 const check=()=>{for(const id of ['site:granary','domain:asia','missing'])for(const mode of ['service','migration','conversion','occupation']){assert.deepEqual(planetaryCivilizationAccess(s,id,mode,light),planetaryCivilizationAccess(s,id,mode,full));assert.deepEqual(planetaryCivilizationOperatingRights(s,id,mode,light),planetaryCivilizationOperatingRights(s,id,mode,full));}};
 check();s.planetaryCivilization.agreements.push(a);check();assert.equal(planetaryCivilizationAccess(s,r.id,'service',light),'');
 t.owner='cities';check();a.status='withdrawn';a.endedAt=s.elapsed;check();t.population=0;check();s.planetaryCivilization.transitions.push({regionId:r.id,kind:'abandonment'});check();
});

test('rights read computes metadata once, never full world statistics, and does not cache across calls',()=>{
 const s=createGame();let metadataReads=0,fullReads=0;
 const api={planetaryScaleRegions:state=>{fullReads++;return planetaryScaleRegions(state);},planetaryScaleJurisdictions:state=>{metadataReads++;return planetaryScaleJurisdictions(state);}};
 planetaryCivilizationOperatingRights(s,'site:granary','service',api);assert.equal(metadataReads,1);assert.equal(fullReads,0);
 s.sites.find(t=>t.id==='granary').population=0;
 planetaryCivilizationOperatingRights(s,'site:granary','service',api);assert.equal(metadataReads,2);assert.equal(fullReads,0);
});


test('scale totals reuse caller-owned immutable region projection without changing results or retaining it',()=>{
 const s=createGame();const before=structuredClone(s),regions=planetaryScaleRegions(s);let reads=0;
 const cached={planetaryScaleRegions:state=>{assert.equal(state,s);reads++;return regions;}};
 assert.deepEqual(planetaryScaleTotals(s,cached),planetaryScaleTotals(s));assert.equal(reads,1);assert.deepEqual(s,before);
 // The next snapshot must obtain fresh data, never retain the previous projection.
 s.sites.find(t=>t.id==='granary').population-=100;
 assert.notEqual(planetaryScaleTotals(s).population,planetaryScaleTotals(before).population);
 assert.deepEqual(planetaryScaleTotals(s,{planetaryScaleRegions}),planetaryScaleTotals(s));
});
