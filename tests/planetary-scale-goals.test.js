/** Independent acceptance boundaries. Prepared fixtures are NOT fresh campaigns. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,act,step,restoreGame} from '../src/engine.js';
import {earthSiteForState} from '../src/earth-setting.js';
import {planetaryScaleAction as regionalAction,planetaryScaleQuote,planetaryScaleTakeWork,planetaryScaleTakeTransport,planetaryScaleTotals,restorePlanetaryScale} from '../src/planetary-scale.js';
import {prepareLawfulPlanetarySource as preparedSource} from '../scripts/helpers/planetary-browser-fixtures.mjs';

function seed(s,role='cultivation') {
 const result=act(s,'planetary-scale-seed',{regionId:'site:granary',sourceSiteId:'granary',role,mode:'service'});
 assert.equal(result.ok,true,result.message);return s.planetaryScale.districts.at(-1);
}
test('native public seed pays actual material without claiming the surrounding population',()=>{
 const s=preparedSource(),source=s.sites.find(t=>t.id==='granary'),before=source.biomass,d=seed(s);
 assert.equal(before-source.biomass,1500);assert.equal(d.capitalKg+d.biomass,1500);
 assert.equal(planetaryScaleTotals(s).servedPopulation,0);
 const stored=d.biomass,produced=d.producedKg;
 assert.equal(act(s,'planetary-scale-stockpile',{districtId:d.id,amount:5000}).ok,true);
 assert.equal(d.biomass,stored,'Requesting construction savings cannot create material.');
 const area=d.areaKm2;step(s,Math.max(1,(d.commissioningUntil||s.elapsed)-s.elapsed+1));assert.equal(d.areaKm2,area,'Unordered expansion is not free.');
 assert(d.upkeepKg>0);assert(d.producedKg>produced,'Actual native harvesting must fund the explicitly requested savings.');
 assert.deepEqual(restoreGame(structuredClone(s)),s);
});
test('regional tissue cannot claim more than its own named geography',()=>{
 const s=preparedSource(),d=seed(s),land=earthSiteForState(s,'granary').areaKm2;
 assert(land>0);assert.equal(planetaryScaleQuote(s,'planetary-scale-grow',{districtId:d.id,targetAreaKm2:land+1}).ok,false);
});
test('bare connection capital cannot transport cargo without operating circulation',()=>{
 const s=preparedSource(),d=seed(s);
 assert(regionalAction(s,'planetary-scale-supply',{districtId:d.id,amount:10000}).ok);
 assert(regionalAction(s,'planetary-scale-link',{fromId:'site:granary',toId:'domain:asia',sourceSiteId:'granary'}).ok);
 assert.equal(planetaryScaleTakeTransport(s,'site:granary','domain:asia',100,1),0);
});
test('same-tick construction allocation survives restore and cannot be spent twice',()=>{
 const s=preparedSource(),d=seed(s,'industry');step(s,Math.max(1,(d.commissioningUntil||s.elapsed)-s.elapsed+1));
 const granted=planetaryScaleTakeWork(s,'site:granary',1,1);assert(granted>0);
 const restored=restorePlanetaryScale(structuredClone(s.planetaryScale),s);
 assert.deepEqual(restored,s.planetaryScale,'Saving must not reset already-allocated native work.');
});
