// Prepared interface inputs, never fresh-campaign or earned ending evidence.
import assert from 'node:assert/strict';
import {createGame,act,step,getView,restoreGame} from '../../src/engine.js';
import {nativeHungerSnapshot} from './hunger-browser-fixtures.mjs';
let lawfulSource;
export function prepareLawfulPlanetarySource(){
 if(!lawfulSource){
  const s=createGame('marsh',{initializeMicrobial:false});s.campaign.act=4;
  // Declared setup grants only: late-game geography and a 20,000kg local starting reserve.
  Object.assign(s.sites.find(t=>t.id==='granary'),{owned:true,discovered:true,health:1,biomass:20000});
  s.flags.encounter=true;s.event=null;s.lifeStory.pending=null;s.selectedSite='granary';
  const result=act(s,'civilization-negotiate',{regionId:'site:granary',sourceSiteId:'granary',kind:'service',inspection:true,withdrawal:true});assert.equal(result.ok,true,result.message);
  step(s,120);assert.equal(s.planetaryCivilization.agreements[0].status,'active');
  assert.deepEqual(restoreGame(structuredClone(s)),s);lawfulSource=structuredClone(s);
 }
 return restoreGame(structuredClone(lawfulSource));
}
export function expectedPlanetaryAction(f){const s=restoreGame(structuredClone(f.state));const result=act(s,f.action,f.payload);assert.equal(result.ok,true,result.message);return nativeHungerSnapshot(s);}
export function preparePlanetaryBrowserFixtures(){
 const s=prepareLawfulPlanetarySource(),view=getView(s,{includePlanning:false});
 const seed=view.planetaryScale.controls.find(c=>c.action==='planetary-scale-seed'&&c.payload.regionId==='site:granary'&&c.payload.role==='cultivation'&&c.payload.mode==='service');
 assert(seed&&!seed.disabledReason,'The funded local source must have a usable public seed control.');
 const base={preparedFixture:true,fullCampaign:false,setup:'Prepared Act4 granary source with 20,000kg; regional rights earned through paid public negotiation and 120 native seconds.'};
 const planetarySeed={...base,state:nativeHungerSnapshot(s),action:seed.action,payload:seed.payload};
 const seeded=restoreGame(expectedPlanetaryAction(planetarySeed)),district=seeded.planetaryScale.districts[0];
 assert.equal(district.capitalKg,500);assert.equal(district.biomass,1000);
 const growth=getView(seeded,{includePlanning:false}).planetaryScale.controls.find(c=>c.action==='planetary-scale-grow'&&c.payload.districtId===district.id&&c.payload.targetAreaKm2===.01);
 assert(growth&&!growth.disabledReason);
 const planetaryGrowth={...base,state:nativeHungerSnapshot(seeded),action:growth.action,payload:growth.payload};
 return {planetarySeed,planetaryGrowth};
}
