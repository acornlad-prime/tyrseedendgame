import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {restoreGame,act} from '../src/engine.js';
import {loseSiteGroups} from '../src/forces.js';
import {planetaryNamedGarrison} from '../src/planetary-metabolism.js';
import {householdSurvivingCensusAfterBodyLoss,nativeNamedHouseholdPopulation,namedHouseholdPlanetaryCaptureQuote} from '../src/named-household-identity.js';
const raw=JSON.parse(gunzipSync(Buffer.from(fs.readFileSync(new URL('./fixtures/planetary-mind-v045/earned-world-harvest-second-window-v1.json.gz.b64',import.meta.url),'utf8'),'base64')));
test('lost anatomy does not kill unchanged protected residents or grant control',()=>{
 assert.deepEqual(restoreGame(structuredClone(raw)),raw);
 const s=structuredClone(raw),before=JSON.stringify(s);
 for(const id of ['shift-house','garden-house','refuge-house']){const h=s.evolutionSociety.households.find(h=>h.id===id);assert(householdSurvivingCensusAfterBodyLoss(s,h));assert.equal(nativeNamedHouseholdPopulation(s,h.siteId),2);assert.equal(namedHouseholdPlanetaryCaptureQuote(s,{householdId:id,siteId:h.siteId,memberIds:['elder','younger']}).ok,false);}
 assert.equal(householdSurvivingCensusAfterBodyLoss(s,s.evolutionSociety.households.find(h=>h.id==='water-house')),false);
 assert.equal(JSON.stringify(s),before);
 for(const mutate of [s=>{s.planetaryTheaters.namedSites.foundry.personEvents=1;},s=>{s.sites.find(t=>t.id==='foundry').population=4999999;},s=>{s.evolutionSociety.households.find(h=>h.id==='shift-house').cohortId='actual-lost-cohort';}]){const x=structuredClone(raw);mutate(x);assert.equal(householdSurvivingCensusAfterBodyLoss(x,x.evolutionSociety.households.find(h=>h.id==='shift-house')),false);}
});

test('independent paid garrison survives metabolic body loss, not hostile defeat',()=>{
 const s=restoreGame(structuredClone(raw)),result=act(s,'planetary-invasion-garrison',{theaterId:'eu_central',siteId:'foundry',defenseKg:10000,fuelKg:1000000});assert(result.ok);
 // Authored boundary setup, not earned travel: isolate arrived control from
 // its independently paid reservation, then exercise the two native loss kinds.
 const g=s.planetaryMetabolism.reservations.find(x=>x.id===result.reservationId);g.garrisonArrivalAt=s.elapsed;s.planetaryTheaters.namedSites.foundry.controlled=true;
 const held=g.defenseKg;loseSiteGroups(s,'foundry',{}, {preservePlanetaryGarrison:true});assert.equal(g.defenseKg,held);assert(s.planetaryTheaters.namedSites.foundry.controlled);
 loseSiteGroups(s,'foundry');assert.equal(planetaryNamedGarrison(s,'foundry').defenseKg,0);assert.equal(s.planetaryTheaters.namedSites.foundry.controlled,false);
});
