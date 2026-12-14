/** Prepared paid regional construction, then actual whole-engine outage/rescue.
 * Snapshots are native evidence, not fresh lives or simulated browser passage of time.
 */
import assert from 'node:assert/strict';
import {step,getView,restoreGame} from '../../src/engine.js';
import {planetaryScaleRegions} from '../../src/planetary-scale.js';
import {prepareDependentPlanetaryNetwork,preparedPlanetaryCommand as command} from './planetary-mature-fixtures.mjs';
import {nativeHungerSnapshot} from './hunger-browser-fixtures.mjs';
let cached;
export function preparePlanetaryMatureBrowserFixtures(){
 if(cached)return structuredClone(cached);
 const s=prepareDependentPlanetaryNetwork(),link=s.planetaryScale.links[0];
 const snapshot=(action,payload)=>{
  const control=getView(s,{includePlanning:false}).planetaryScale.controls.find(c=>c.action===action&&JSON.stringify(c.payload)===JSON.stringify(payload));
  assert(control&&!control.disabledReason,`Prepared mature action unavailable: ${action}`);
  const state=nativeHungerSnapshot(restoreGame(structuredClone(s)));assert.deepEqual(restoreGame(structuredClone(state)),state);
  return {preparedFixture:true,fullCampaign:false,state,action,payload,selectedRegionId:control.regionId||'site:granary',nativeRegions:planetaryScaleRegions(s).map(r=>({id:r.id,servedPopulation:r.servedPopulation})),setup:'Paid prepared regional construction; subsequent disruption and restart use complete engine time and exact public actions.'};
 };
 const planetaryMature=snapshot('planetary-scale-link-toggle',{linkId:link.id,active:false});
 assert(planetaryMature.nativeRegions.find(r=>r.id==='domain:asia').servedPopulation>=99000000);
 command(s,planetaryMature.action,planetaryMature.payload);step(s,60);
 command(s,'planetary-scale-link-toggle',{linkId:link.id,active:true});step(s,180);
 assert(planetaryScaleRegions(s).find(r=>r.id==='domain:asia').servedPopulation<1000000);
 const planetaryStarved=snapshot('planetary-scale-prime-link',{linkId:link.id,fromId:'site:granary',amount:1000000});
 command(s,planetaryStarved.action,planetaryStarved.payload);
 const duration=s.planetaryScale.priming[0].duration;step(s,Math.ceil(duration)+180);
 assert.equal(s.planetaryScale.priming.length,0);
 assert(planetaryScaleRegions(s).find(r=>r.id==='domain:asia').servedPopulation>=90000000);
 const planetaryRecovered=snapshot('planetary-scale-link-toggle',{linkId:link.id,active:false});
 cached={planetaryMature,planetaryStarved,planetaryRecovered};return structuredClone(cached);
}
