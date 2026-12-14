import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createGame,restoreGame,SAVE_VERSION} from '../src/engine.js';
import {EARTH_CENSUS_PROFILE,EARTH_LEGACY_CENSUS_PROFILE} from '../src/earth-setting.js';
const earned=()=>JSON.parse(gunzipSync(Buffer.from(readFileSync(new URL('./fixtures/earned-v029-revoked-body-access.json.gz.b64',import.meta.url),'utf8'),'base64')));
test('fresh engine uses the current Earth baseline throughout initialization and reload',()=>{
 const s=createGame();assert.equal(s.version,SAVE_VERSION);assert.equal(s.earthCensusProfile,EARTH_CENSUS_PROFILE);
 const delhi=s.sites.find(t=>t.id==='metropolis');assert.equal(delhi.population,28000000);assert.equal(delhi.areaKm2,1483);
 assert.equal(s.regionalDevelopment.regions.metropolis.housing,Math.ceil(28000000*1.15));
 assert.deepEqual(restoreGame(structuredClone(s)),s);
});
test('genuine previous campaign preserves people, material, paid work and ecological history',()=>{
 const raw=earned(),s=restoreGame(raw);assert.equal(s.earthCensusProfile,EARTH_LEGACY_CENSUS_PROFILE);
 for(const before of raw.sites){const after=s.sites.find(t=>t.id===before.id);for(const key of ['population','industry','owner','biomass','feedstock','organs','organCosts','areaKm2','health','reserve'])assert.deepEqual(after[key],before[key],`${before.id}.${key}`);}
 for(const key of ['regionalDevelopment','lifeAccount','hungerBiosphere','hungerIncorporation','hungerSwarm','forces','projects'])assert.deepEqual(s[key],raw[key],key);
 assert.deepEqual(s.hungerDomains.domains,raw.hungerDomains.domains);assert.deepEqual(s.hungerDomains.jobs,raw.hungerDomains.jobs);assert.deepEqual(s.hungerDomains.civicAid,[]);
 assert.deepEqual(restoreGame(structuredClone(s)),s);
});
test('current saves require an explicit recognized Earth profile',()=>{
 const s=createGame();delete s.earthCensusProfile;assert.throws(()=>restoreGame(s));
 s.earthCensusProfile='invented-baseline';assert.throws(()=>restoreGame(s));
});
