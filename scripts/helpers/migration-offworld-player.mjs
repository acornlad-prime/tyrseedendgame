/** Same-life, public-command offworld evacuation. No time or population grants.
 * Earth readiness admits this preparation, not the final ending. */
import {grantSiteBiomass,VALIDATION_MODE} from './resource-assisted-continuation.mjs';
import {vesselRole,vesselUpkeep} from '../../src/fleet-state.js';
import {arkFormationShortfall} from '../../src/mobility.js';
import {COMMISSION_PRODUCTION,COMMISSION_DURATION} from '../../src/continuation.js';
import {distributedBodyOperatingCount} from '../../src/distributed-body.js';
import {settlementHabitatCapacity,settlementResidentPopulation,settlementSupportFraction} from '../../src/settlement.js';
import {maintainFreshStellarHome} from './fresh-ending-driver.mjs';
export const MIGRATION_OFFWORLD_PLAN=Object.freeze({portId:'orbital',homeId:'cinderbelt',wavePeople:500000,waves:2,linkedResidents:1000000});
const linked=c=>typeof c.regionalArrivalId==='string'&&c.regionalPortId==='orbital';
export function migrationOffworldCounts(s,homeId='cinderbelt',vesselId=s.fleet?.selectedVesselId){
 const cohorts=s.settlements?.cohorts||[];
 return {landed:cohorts.filter(c=>linked(c)&&c.location==='site'&&c.siteId===homeId).reduce((n,c)=>n+c.count,0),aboard:cohorts.filter(c=>linked(c)&&c.location==='ark'&&c.vesselId===vesselId).reduce((n,c)=>n+c.count,0)};
}
function issue(d,action,payload={}){const r=d.command(action,payload);return r.ok?{working:true,phase:`offworld-${action}`}:{blocked:`Offworld ${action}: ${r.message}`};}
/** Forecast anatomy is only a purchase plan. Final evidence uses actual operating
 * rates, paid resources and landed residents, never this recipe or planned count. */
export function prepareMigrationHome(d,plannedPopulation){
 const s=d.state,t=d.at(MIGRATION_OFFWORLD_PLAN.homeId);
 const upkeep=maintainFreshStellarHome(d,t.id);if(upkeep)return upkeep;
 const units=plannedPopulation/100000;
 const anatomy=[['solar',2+Math.ceil(units*6/24)],['reef',4+Math.ceil(units*.1/1.6)],['deepcortex',1],['mobile_nursery',1],['canopy_organ',Math.ceil(units)]];
 for(const [id,count]of anatomy){
  if(!d.ensure(id,count,t.id))return {working:true,phase:'offworld-paid-receiving-anatomy'};
  const asleep=count-distributedBodyOperatingCount(s,t,id);if(asleep>0)return issue(d,'body-wake',{siteId:t.id,organId:id,amount:asleep});
 }
 if(s.projects.some(j=>j.siteId===t.id&&j.kind==='build'))return {working:true,phase:'offworld-receiving-construction'};
 const rates=d.view().siteRates[t.id],current=settlementResidentPopulation(s,t),extra=Math.max(0,plannedPopulation-current)/100000*.1;
 if(rates.maintenanceFactor<.999||rates.service<.999||rates.supply<rates.demand+Math.max(0,plannedPopulation-current)/100000*2){d.ensure('solar',(t.organs.solar||0)+1,t.id);return {working:true,phase:'offworld-paid-power'};}
 // biomassRate is the native net after all ordinary/current resident upkeep.
 // Require local production to cover the additional arriving residents as well.
 if(rates.biomassRate<extra+COMMISSION_PRODUCTION/COMMISSION_DURATION){d.ensure('reef',(t.organs.reef||0)+1,t.id);return {working:true,phase:'offworld-paid-food'};}
 if(settlementHabitatCapacity(s,t)<plannedPopulation)return {blocked:'Paid offworld habitat remains below the real intended passenger population.'};
 if(current&&settlementSupportFraction(s,t,rates)<.999)return {blocked:'Existing offworld residents are not fully supported; no further departure is admitted.'};
 return null;
}
function passage(d,v,targetId){
 const view=d.view(),offer=view.late.destinations.find(x=>x.id===targetId);
 if(!offer)return {blocked:`No native voyage connects ${v.body.location} to ${targetId}.`};
 // Provision both a paid passage and a real landing reserve. The native quote
 // remains final authority; this is not a lowered fuel or life-support guard.
 const duration=d.at(v.body.location).act===5||d.at(targetId).act===5?240:90;
 const provision=Math.ceil(vesselRole(d.state,v).passageCost+duration*vesselUpkeep(d.state,v.id)+arkFormationShortfall(d.state,duration)+150+120);
 if(v.body.biomass<provision){
  if(view.late.ark.loadReason)return {blocked:view.late.ark.loadReason};
  if(view.late.ark.reserveLoadAvailable<=0)return {working:true,phase:'offworld-earn-passage-reserve'};
  return issue(d,'fleet-load',{vesselId:v.id,amount:provision-v.body.biomass,reserve:d.at(v.body.location).reserve});
 }
 if(offer.disabledReason)return {blocked:`Native offworld passage: ${offer.disabledReason}`};
 if(v.body.location===MIGRATION_OFFWORLD_PLAN.portId&&targetId===MIGRATION_OFFWORLD_PLAN.homeId){
  const journey=d.state.hungerPaths.journeys.find(j=>j.pairId===d.row.id&&j.siteId===v.body.location);
  if(!journey)return issue(d,'life-path-open',{pairId:d.row.id,siteId:v.body.location});
  if(!journey.receipt)return issue(d,'life-path-choose',{id:journey.id,choice:`voyage:${v.id}:${targetId}`});
 }
 return issue(d,'fleet-voyage',{vesselId:v.id,targetId});
}
/** Assisted overlap only: real local builds run while the Earth route grows.
 * No passenger move, completed work, rights or anatomy is granted. */
export function advanceMigrationPreparation(d){
 if(d.row.id!=='migratory-unified'||![VALIDATION_MODE,'fixture-assisted-functional-not-earned'].includes(d.record.validationMode))return null;
 const p=d.record.progress.migrationPreparation??={},s=d.state;
 if(s.elapsed<(p.nextDecisionAt||0))return null;p.nextDecisionAt=s.elapsed+30;
 const home=d.at(MIGRATION_OFFWORLD_PLAN.homeId),v=s.fleet.vessels.find(v=>v.id===s.fleet.selectedVesselId);
 if(!home?.owned||!v?.body.built)return null;
 if(v.body.location===home.id&&!v.body.voyage){
  if(s.mobility.jobs.some(j=>j.kind==='unpack'&&j.siteId===home.id))return {working:true,phase:'parallel-paid-cargo-installation'};
  const cargo=s.mobility.cargo.find(c=>!c.vesselId||c.vesselId===v.id);if(cargo)return issue(d,'mobility-unpack',{cargoId:cargo.id,siteId:home.id});
 }
 const funded=Object.create(d);
 funded.command=function(action,payload={}){
  if(action==='build'&&payload.siteId===home.id){
   if(s.selectedSite!==home.id){const selected=d.command('life-finale-inspect',{siteId:home.id});if(!selected.ok)return selected;}
   const quote=d.view().organs.find(o=>o.id===payload.id);
   if(quote&&Number.isFinite(quote.cost)&&home.biomass<quote.cost+120)grantSiteBiomass(d,{siteId:home.id,amount:quote.cost+120-home.biomass,reason:`Bypass gathering for native quoted ${payload.id} build (${quote.cost}) and 120 local operating reserve; construction and support remain native.`});
  }
  return d.command(action,payload);
 };
 const legacy=s.settlements.cohorts.filter(c=>!linked(c)&&(c.location==='site'&&c.siteId===home.id||c.location==='ark'&&c.vesselId===v.id)).reduce((n,c)=>n+c.count,0);
 return prepareMigrationHome(funded,MIGRATION_OFFWORLD_PLAN.linkedResidents+legacy);
}
export function advanceMigrationOffworld(d){
 if(d.row.id!=='migratory-unified')return null;
 const s=d.state,p=d.record.progress.migrationOffworld??={version:1,startedAt:s.elapsed,waves:[]};
 if(s.event||s.lifeStory?.pending)return {working:true,phase:'offworld-native-decision'};
 if(s.elapsed<(p.nextDecisionAt||0))return {working:true,phase:'offworld-standing-programme'};
 p.nextDecisionAt=s.elapsed+10;
 // The bridge is mandatory. Do not silently board through the legacy gap.
 if(!Array.isArray(s.regionalTransport?.passengerReceipts))return {blocked:'Native regional-to-ark receipt bridge is not installed in this exact checkpoint.'};
 const v=s.fleet.vessels.find(v=>v.id===(p.vesselId||s.fleet.selectedVesselId));
 if(!v?.body.built)return {blocked:'The original actual migration vessel is unavailable.'};
 p.vesselId=v.id;
 if(s.fleet.selectedVesselId!==v.id)return issue(d,'fleet-select',{vesselId:v.id});
 if(v.body.voyage)return {working:true,phase:'offworld-paid-passage'};
 const wavePeople=MIGRATION_OFFWORLD_PLAN.wavePeople;
 const counts=migrationOffworldCounts(s,MIGRATION_OFFWORLD_PLAN.homeId,v.id),home=d.at(MIGRATION_OFFWORLD_PLAN.homeId);
 const totalPlanned=MIGRATION_OFFWORLD_PLAN.linkedResidents+(s.settlements.cohorts.filter(c=>!linked(c)&&(c.location==='site'&&c.siteId===home.id||c.location==='ark'&&c.vesselId===v.id)).reduce((n,c)=>n+c.count,0));
 // Home construction is lawful remotely; ordinary native commands still enforce
 // local funding/authority. It protects wave one while wave two is in transit.
 if(v.body.location===home.id){
  const unpack=s.mobility.jobs.find(j=>j.kind==='unpack'&&j.siteId===home.id);if(unpack)return {working:true,phase:'offworld-existing-cargo-installation'};
  const cargo=s.mobility.cargo.find(c=>!c.vesselId||c.vesselId===v.id);if(cargo)return issue(d,'mobility-unpack',{cargoId:cargo.id,siteId:home.id});
 }
 const support=prepareMigrationHome(d,totalPlanned);if(support)return support;
 if(counts.landed>=MIGRATION_OFFWORLD_PLAN.linkedResidents&&p.waves.length>=2)return null;
 if(v.body.location===home.id){
  if(counts.aboard>=wavePeople){
   const reason=d.view().late.ark.settleReason;if(reason)return {blocked:reason};
   const ids=s.settlements.cohorts.filter(c=>linked(c)&&c.location==='ark'&&c.vesselId===v.id).map(c=>c.id),before=counts.landed;
   const result=issue(d,'settle-passengers');
   if(!result.blocked){const after=migrationOffworldCounts(s,home.id,v.id);if(after.landed-before!==counts.aboard)return {blocked:'Native landing did not conserve the exact recorded passenger population.'};p.waves.push({elapsed:s.elapsed,vesselId:v.id,siteId:home.id,people:counts.aboard,cohortIds:ids});d.log('migration-offworld-wave',p.waves.at(-1));}
   return result;
  }
  return passage(d,v,MIGRATION_OFFWORLD_PLAN.portId);
 }
 if(v.body.location!==MIGRATION_OFFWORLD_PLAN.portId)return {blocked:`The existing vessel is at ${v.body.location}, not either planned port; inspect its actual undertaking before rerouting.`};
 if(counts.aboard<wavePeople){
  const reason=d.view().late.ark.passengerReason;
  if(reason){if(!d.at('orbital').population)return {working:true,phase:'offworld-await-consenting-regional-arrivals'};return {blocked:`Native passenger consent: ${reason}`};}
  return issue(d,'ark-load',{id:'people'});
 }
 return passage(d,v,home.id);
}
