/** Paid regional-physics setup followed by whole-engine acceptance.
 * This deliberately prepares a late world: it is NOT a fresh campaign, nor proof
 * that every other Earth system operated during regional-only setup time.
 */
import assert from 'node:assert/strict';
import {act,step,restoreGame,quotePlanetaryCivilization} from '../../src/engine.js';
import {planetaryScaleTick,planetaryScaleTotals,planetaryScaleRegions,planetaryScaleBank} from '../../src/planetary-scale.js';
import {prepareLawfulPlanetarySource} from './planetary-browser-fixtures.mjs';
import {humanRegionalObligationPopulation} from '../../src/human-regional-services.js';
import {capturePlanetaryEvidence,inspectPlanetarySample} from './planetary-goal-evidence.mjs';
let mature;
export function preparedPlanetaryCommand(s,action,payload={}){const result=act(s,action,payload);assert.equal(result.ok,true,`${action}: ${result.message}`);return result;}
export function advancePreparedRegionalPhysics(s,seconds){
 assert(Number.isSafeInteger(seconds)&&seconds>0&&seconds<=30000);
 for(let i=0;i<seconds;i++){s.elapsed+=1;planetaryScaleTick(s,1);}
}
export function preparePaidPlanetarySource(){
 if(!mature){
  const s=prepareLawfulPlanetarySource();preparedPlanetaryCommand(s,'policy-feed',{id:'cultivate'});
  for(const role of ['cultivation','circulation','cognition']){
   preparedPlanetaryCommand(s,'planetary-scale-seed',{regionId:'site:granary',sourceSiteId:'granary',role,mode:'service'});
   preparedPlanetaryCommand(s,'planetary-scale-grow',{districtId:s.planetaryScale.districts.at(-1).id,targetAreaKm2:1000});
  }
  advancePreparedRegionalPhysics(s,24000);
  const evidence=inspectPlanetarySample(capturePlanetaryEvidence(s,planetaryScaleRegions(s)));
  assert.equal(evidence.valid,true,evidence.errors.join('\n'));
  assert.equal(evidence.measured.areaKm2,3000);assert.equal(evidence.measured.capitalKg,1500000000);
  assert(planetaryScaleTotals(s).servedPopulation>=100000000);
  // The whole world resumes normally. This is a real seam check, not retroactive
  // credit for the 24,000 seconds used to prepare isolated regional physics.
  step(s,1);assert.equal(s.ending,null);assert.equal(s.event,null);assert.equal(s.lifeStory.pending,null);
  assert.deepEqual(restoreGame(structuredClone(s)),s);mature=structuredClone(s);
 }
 return restoreGame(structuredClone(mature));
}

let dependent;
export function prepareDependentPlanetaryNetwork(){
 if(!dependent){
  const s=preparePaidPlanetarySource();
  preparedPlanetaryCommand(s,'civilization-negotiate',{regionId:'domain:asia',sourceSiteId:'granary',kind:'service',inspection:true,withdrawal:true});
  step(s,120);assert(s.planetaryCivilization.agreements.some(a=>a.regionId==='domain:asia'&&a.status==='active'));
  preparedPlanetaryCommand(s,'planetary-scale-link',{fromId:'site:granary',toId:'domain:asia',sourceSiteId:'granary'});
  const link=s.planetaryScale.links.at(-1);
  preparedPlanetaryCommand(s,'planetary-scale-link-grow',{linkId:link.id,capacityKgPerSecond:1000000});
  for(const [role,area]of [['circulation',1000],['cognition',100]]){
   preparedPlanetaryCommand(s,'planetary-scale-seed',{regionId:'domain:asia',sourceSiteId:'granary',role,mode:'service'});
   preparedPlanetaryCommand(s,'planetary-scale-grow',{districtId:s.planetaryScale.districts.at(-1).id,targetAreaKm2:area});
  }
  advancePreparedRegionalPhysics(s,24000);
  assert.equal(s.planetaryScale.districts.filter(d=>d.regionId==='domain:asia'&&d.role==='cultivation').length,0);
  // Aid is not dependence. Actual independent production remains until a paid,
  // inspected public changeover has sustained full replacement delivery.
  const payload={regionId:'domain:asia',sourceSiteId:'granary',people:100000000};
  const quote=quotePlanetaryCivilization(s,'civilization-substitute-services',payload);
  assert.equal(quote.ok,true,quote.reason);assert.equal(quote.cost,2000000);
  const bank=planetaryScaleBank(s,'domain:asia'),stock=bank.biomass;
  preparedPlanetaryCommand(s,'civilization-substitute-services',payload);
  assert.equal(bank.biomass,stock-2000000);assert.equal(humanRegionalObligationPopulation(s,'domain:asia'),0);
  // From here onward every tick is the complete engine, including civic response.
  for(let i=0;i<240&&s.planetaryCivilization.substitutions.at(-1).status==='commissioning';i++)step(s,1);
  assert.equal(s.planetaryCivilization.substitutions.at(-1).status,'active','The inspected paid changeover must complete actual supplied time.');
  assert.equal(humanRegionalObligationPopulation(s,'domain:asia'),100000000);
  step(s,30);assert.equal(s.event,null);assert.equal(s.lifeStory.pending,null);assert.equal(s.ending,null);
  assert.deepEqual(restoreGame(structuredClone(s)),s);
  const r=planetaryScaleRegions(s).find(r=>r.id==='domain:asia');assert(r.servedPopulation>=100000000);
  assert(link.throughput>0);dependent=structuredClone(s);
 }
 return restoreGame(structuredClone(dependent));
}
