/** Prepared paid regional infrastructure, followed exclusively by public actions and whole-engine time.
 * The isolated regional-physics setup seconds are NOT a fresh life or whole-world campaign run.
 */
import assert from 'node:assert/strict';
import {act,step,getView,restoreGame} from '../../src/engine.js';
import {planetaryScaleRegions} from '../../src/planetary-scale.js';
import {preparePaidPlanetarySource,advancePreparedRegionalPhysics,preparedPlanetaryCommand as command} from './planetary-mature-fixtures.mjs';
import {resolveSupplementalStory} from '../../tests/helpers/story-driver.js';
import {nativeHungerSnapshot} from './hunger-browser-fixtures.mjs';
export const MIGRATION_SOURCE='site:granary',MIGRATION_RECEIVER='domain:asia',MIGRATION_GOAL=1000000;
let infrastructure;
export function advanceNativeMigration(s,seconds){
 assert(Number.isFinite(seconds)&&seconds>=0&&seconds<=3600);const end=s.elapsed+seconds;
 for(let guard=0;s.elapsed+1e-8<end&&guard<seconds*8+200;guard++){
  resolveSupplementalStory(s);assert.equal(s.ending,null,'Migration acceptance must not conceal an ending.');assert.equal(s.event,null,`Unresolved native event ${s.event?.id}`);assert.equal(s.lifeStory.pending,null);
  if(s.paused)command(s,'pause');const before=s.elapsed;step(s,Math.min(1,end-before));assert(s.elapsed>before,'Whole-engine time must advance rather than silently skip a blocked decision.');
 }
 assert(s.elapsed+1e-8>=end,'Native migration time bound exhausted.');resolveSupplementalStory(s);return s;
}
export function prepareMigrationInfrastructure(){
 if(!infrastructure){
  const s=preparePaidPlanetarySource();
  command(s,'civilization-negotiate',{regionId:MIGRATION_RECEIVER,sourceSiteId:'granary',kind:'service',inspection:true,withdrawal:true});
  command(s,'civilization-negotiate',{regionId:MIGRATION_SOURCE,sourceSiteId:'granary',kind:'evacuation',people:MIGRATION_GOAL,inspection:true,withdrawal:true});
  advanceNativeMigration(s,120);
  command(s,'planetary-scale-link',{fromId:MIGRATION_SOURCE,toId:MIGRATION_RECEIVER,sourceSiteId:'granary'});
  const link=s.planetaryScale.links.at(-1);command(s,'planetary-scale-link-grow',{linkId:link.id,capacityKgPerSecond:10000000});
  const projects=[[MIGRATION_SOURCE,'industry',10],[MIGRATION_RECEIVER,'cultivation',100],[MIGRATION_RECEIVER,'circulation',1000],[MIGRATION_RECEIVER,'cognition',100],[MIGRATION_RECEIVER,'habitation',100]];
  for(const [regionId,role,targetAreaKm2]of projects){
   // A newly planted remote cultivation bank cannot fund another organ for free.
   for(let wait=0;regionId===MIGRATION_RECEIVER&&s.planetaryScale.districts.some(d=>d.regionId===MIGRATION_RECEIVER)&&s.planetaryScale.districts.find(d=>d.regionId===MIGRATION_RECEIVER).biomass<1500&&wait<100;wait++)advancePreparedRegionalPhysics(s,100);
   const result=command(s,'planetary-scale-seed',{regionId,sourceSiteId:'granary',role,mode:'service'});command(s,'planetary-scale-grow',{districtId:result.districtId,targetAreaKm2});}
  advancePreparedRegionalPhysics(s,8000);
  const regions=planetaryScaleRegions(s),receiver=regions.find(r=>r.id===MIGRATION_RECEIVER),origin=regions.find(r=>r.id===MIGRATION_SOURCE);
  assert(receiver.housingCapacity>=MIGRATION_GOAL,`Actual receiving housing: ${receiver.housingCapacity}`);assert(origin.industryCapacity>0);assert(link.capacityKgPerSecond>0);
  advanceNativeMigration(s,1);assert.deepEqual(restoreGame(structuredClone(s)),s);infrastructure=structuredClone(s);
 }
 return restoreGame(structuredClone(infrastructure));
}
export function prepareNativeMigrationFleet(){
 const s=prepareMigrationInfrastructure(),before=s.planetaryScale.districts[0].biomass;
 command(s,'regional-fleet-build',{regionId:MIGRATION_SOURCE,count:100,reserveKg:1000});const batch=s.regionalTransport.batches.at(-1);
 assert.equal(before-s.planetaryScale.districts[0].biomass,2000000,'Hull capital must actually leave its source.');assert(batch.workRemainingKg>0);
 for(let i=0;i<180&&batch.workRemainingKg>0;i++)advanceNativeMigration(s,1);
 assert.equal(batch.workRemainingKg,0,'Native paid industry must finish hull construction.');assert.deepEqual(restoreGame(structuredClone(s)),s);return s;
}
export function migrationOrderPayload(s){return {batchId:s.regionalTransport.batches[0].id,fromId:MIGRATION_SOURCE,toId:MIGRATION_RECEIVER,kind:'evacuate',amount:MIGRATION_GOAL,reserveKg:1000,protection:'auto'};}
export function migrationCensus(s){const rs=planetaryScaleRegions(s);return {worldPopulation:rs.reduce((n,r)=>n+r.population,0),source:rs.find(r=>r.id===MIGRATION_SOURCE).population,receiver:rs.find(r=>r.id===MIGRATION_RECEIVER).population,aboard:s.regionalTransport.voyages.reduce((n,v)=>n+v.people,0),deaths:s.regionalTransport.lostPopulation,arrived:s.regionalTransport.orders.reduce((n,o)=>n+o.delivered,0),consentUsed:s.planetaryCivilization.agreements.filter(a=>a.kind==='evacuation').reduce((n,a)=>n+a.departed,0),loading:s.regionalTransport.orders.filter(o=>o.loading).reduce((n,o)=>n+o.loading.people,0)};}
export function prepareMigrationBrowserFixture(){const s=prepareNativeMigrationFleet(),payload=migrationOrderPayload(s),option=getView(s,{includePlanning:false}).regionalTransport.routeOptions.find(o=>o.payload.batchId===payload.batchId&&o.payload.toId===payload.toId&&o.payload.kind==='evacuate');assert(option&&!option.quote.reason,option?.quote.reason);return {preparedFixture:true,fullCampaign:false,setup:'Prepared paid 4,310 km² regional network. Paid source/receiver rights, grown housing and industry, actual 100-hull construction, and conserved one-million-person public transport goal. Not a fresh life.',state:nativeHungerSnapshot(s),action:'regional-order',payload:option.payload,selectedRegionId:MIGRATION_SOURCE,before:migrationCensus(s)};}
