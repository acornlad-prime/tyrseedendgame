import {planetaryCommandSurvivor} from './planetary-continuity.js';
import {deprecatedPathsEnabled} from './deprecated-paths.js';
import {migrationHostedLanding,migrationHostedExitPopulation} from './migration-residence.js';
import {settlementHabitatCapacity} from './settlement.js';
import { planetaryProgressionEndingText } from './planetary-progression.js';
import { civicPowersProvisionalAccess } from './civic-powers-access.js';
import { distributedBodyOperatingCount } from './distributed-body.js';
import {hungerIdentitySummary} from './hunger-narrative.js';
import { takeShoreHarvest, depositShoreHarvest, sourceLotDetail, certifyHostUnload } from './harvest-provenance.js';
import { currentVessel, currentVesselId, aboard, vesselRole, vesselUpkeep, fleetRecord, loadLots, takeLots } from './fleet-state.js';
import { anatomyStructureReason } from './anatomy.js';
import { motherAddress } from './identity.js';
import { motherAction, motherView, motherResolutionReason, motherCanBerth } from './mother.js';
import { LATE_ORGANS } from './late-content.js';
import { forcesView, stellarControlActors } from './forces.js';
import { territorialAccess, daughterAt, agreementAccess, canTransit, landUseReason } from './governance.js';
import { mobilityCapacity, mobilityUpkeep, arkFormationShortfall } from './mobility.js';
import { createCommissioning, restoreCommissioning } from './continuation.js';
import { passengerEmbarkReason, embarkPassengers, settlePassengers, settlementLostArk, collectiveSettlement } from './settlement.js';

export const MEGAPROJECTS = [
  {id:'thinking_network',name:'The continental mind',description:'A maintained network of deep nerve chambers coordinates distant anatomy.',cost:1000,duration:240,attention:4,energy:8,attentionSupply:12,supply:0,transport:0,regen:0,requires:['worldmind'],organ:'deepcortex'},
  {id:'crown_array',name:'A second sky',description:'A spreading canopy of collecting crowns supplies power to this local body.',cost:1100,duration:260,attention:3,energy:4,attentionSupply:0,supply:65,transport:0,regen:0,requires:['planetary_metabolism'],organ:'solar'},
  {id:'living_transit',name:'The roads within you',description:'A maintained exchange organ increases throughput along the region’s real connections.',cost:900,duration:220,attention:3,energy:5,attentionSupply:0,supply:0,transport:20,regen:0,requires:['living_transit'],organ:'conduit'},
  {id:'orbital_nursery',name:'The nursery above the weather',description:'An orbital growth complex prepares a living vessel for departure from the Equatorial Ascension.',cost:1400,duration:300,attention:4,energy:8,attentionSupply:2,supply:8,transport:6,regen:0,requires:['void_adaptation'],organ:'mobile_nursery',siteId:'orbital'},
];

const FINAL = [
  {id:'join',name:'Join the greater organism',description:'Offer a supported continuation to the lineage, carrying the priorities you have deliberately chosen.'},
  {id:'resist',name:'Hold an independent boundary',description:'Defend multiple viable homes and preserve a lineage Mother cannot simply reclaim.'},
  {id:'bargain',name:'Agree on a different inheritance',description:'Use a shared settlement and sustained human agreements to negotiate terms of belonging.'},
  {id:'replace',name:'Take responsibility for the old nursery',description:'Take or destroy Mother’s productive and intervention capacity, secure her stronghold, and accept responsibility for what grows there next.'},
  {id:'separate',name:'Begin beyond her reach',description:'Establish a viable new home and provision an independent future for your own descendants.'},
];
const find=(items,id)=>items.find(item=>item.id===id);
const ok=(message='')=>({ok:true,message});
const no=message=>({ok:false,message});
const owned=s=>s.sites.filter(site=>site.owned&&!daughterAt(s,site));
const known=(s,id)=>s.discoveries.includes(id);
const structure=(site,id)=>(site?.structures||[]).some(item=>item.id===id);
const viable=site=>site?.owned&&(site.core||site.organs?.heart>0||site.organs?.stellar_heart>0);
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const daughter=daughterAt;

export function createLate(){return {
  enteredAt:0,
  ark:{built:false,capital:0,siteId:null,location:null,biomass:0,passengers:0,capacity:6000,passengerCapacity:3000000,launched:false,voyage:null},
  mother:{stage:'distant',elapsed:0,relation:0,biomass:5000,paid:0,earned:0,spent:0,lost:0,opposed:false,parley:false,interventions:0,repelled:0,project:null},
  inheritance:{priority:'cultivate',natives:'partner',autonomy:'free'},
  commissioning:createCommissioning(),
  outcome:null,
};}

function rights(s,site){
  if(!site?.owned)return 'Establish a living root here first.';
  const d=daughter(s,site);if(d)return `${d.name} controls this region. Negotiate the return of authority first.`;
  if(site.owner==='sibling')return 'This anatomy belongs to the other seed.';
  if(site.owner&&s.campaign.factions[site.owner]&&!territorialAccess(s,site)&&site.administration!=='rule')return 'The institution that holds this territory has not granted access.';
  return '';
}
function landingRights(s,site,api={}){
  if(!site)return 'That destination does not exist.';
  if(daughter(s,site))return 'The destination belongs to an independent daughter.';
  if(site.owner==='sibling')return 'The other seed controls this destination.';
  if(site.owner&&s.campaign.factions[site.owner]&&!territorialAccess(s,site)&&!civicPowersProvisionalAccess(s,site.owner,site.id,'service-foothold')&&!(site.owned&&site.administration==='rule'))return 'Negotiate access with the institution governing this destination.';
  const holders=stellarControlActors(s,site);
  if(holders.includes('mother')&&!motherCanBerth(s,site.id))return 'Mother’s surviving garrison or held assets control this shore. Secure it before establishing a root.';
  if(holders.some(id=>id!=='mother'&&!agreementAccess(s,id)))return 'A surviving foreign garrison controls this shore. Secure it or negotiate lawful access first.';
  if((site.lineage||api.motherOwnsPort?.(s,site.id))&&!site.owned&&!motherCanBerth(s,site.id))return 'Mother has not granted a landing here. Secure this shore before establishing a root.';
  return '';
}
const groupCargo=s=>(s.forces?.groups||[]).filter(g=>g.location.kind==='ark'&&aboard(s,g.location)).reduce((n,g)=>n+g.biomass+g.capital.reduce((a,b)=>a+b,0),0);
function hostileShore(s,site,api={}){return site?.act===5&&!!landingRights(s,site,api);}
function approachReason(s,site,api={}){
  const reason=landingRights(s,site,api);if(!reason)return '';
  if(daughter(s,site)||site?.owner==='sibling')return reason;
  if(site?.lineage||api.motherOwnsPort?.(s,site.id)||stellarControlActors(s,site).includes('mother')){if(!s.late.mother.opposed)return 'Openly oppose Mother before approaching an unagreed lineage shore.';}
  else if(site?.owner&&s.campaign.factions[site.owner]){
    const conversionAuthority=s.hungerSovereignty?.government==='unified'&&s.hungerSovereignty?.strategy==='conversion';
    if((s.campaign.policies.authority!=='rule'&&!conversionAuthority)||!known(s,'sovereignty'))return 'A hostile human approach requires direct rule or a committed unified conversion swarm, plus An answer of your own; otherwise negotiate access.';
  }
  else return reason;
  if(!(s.forces?.groups||[]).some(g=>g.actorId==='player'&&g.location.kind==='ark'&&aboard(s,g.location)&&['warden','colossus'].includes(g.formId)&&g.capital.length&&g.readiness>=.35))return 'Embark combat-ready wardens or colossi before approaching a hostile shore.';
  return '';
}
function foundingReason(s,api={}){
  const a=s.late.ark,here=port(s);
  if(!a.built||a.voyage)return 'Bring the ark to a secured stellar shore first.';
  if(currentVessel(s)?.role==='carrier')return 'A harvest carrier has no inhabited founding heart. Bring an ark or brood vessel.';
  if(here?.act!==5)return 'Establish the landing at a stellar destination.';
  const reason=rights(s,here)||landingRights(s,here,api);if(reason)return reason;
  if(viable(here))return 'A viable heart already supports this landing.';
  if(a.biomass<200)return 'Keep 200 biomass aboard for a heart, feeder, collector, and local reserve.';
  return '';
}
function foundLanding(s,target,api){
  const a=s.late.ark;a.biomass-=200;s.stats.spent+=146;
  target.owned=true;target.discovered=true;target.ruined=false;target.health=1;target.brownout=0;
  for(const [id,cost] of [['heart',100],['feeder',18],['collector',28]]){target.organs[id]=(target.organs[id]||0)+1;target.organCosts[id].push(cost);}
  target.biomass+=54;fleetRecord(s,'founded',currentVessel(s),{siteId:target.id,amount:200});
  api.note(s,`A viable root wakes at ${target.name}: a heart, feeding tendrils, a collector, and 54 stored biomass. All 200 biomass came from the ark.`,'story');
}
function megaReason(s,definition,site,inProgress=false){
  if(!definition)return 'Unknown planetary anatomy.';
  if(s.campaign.act<4)return 'Develop a continental body first.';
  const control=daughter(s,site)?landUseReason(s,site,'infrastructure'):rights(s,site);if(control)return control;
  if((site.act||1)>=5)return 'Construct planetary anatomy on Earth.';
  if(definition.siteId&&site.id!==definition.siteId)return 'The orbital nursery requires the Equatorial Ascension.';
  const permission=landUseReason(s,site,'infrastructure');if(permission)return permission;
  if(definition.requires.some(id=>!known(s,id)))return `Discover ${definition.requires.join(', ').replaceAll('_',' ')} first.`;
  if(!distributedBodyOperatingCount(s,site,definition.organ))return `Grow a ${find(LATE_ORGANS,definition.organ)?.name||definition.organ} at this site first.`;
  if(structure(site,definition.id))return 'This structure is already complete here.';
  if(!inProgress&&s.projects.some(p=>p.kind==='megaproject'&&p.target===definition.id&&p.siteId===site.id))return 'Construction is already underway here.';
  return '';
}
function megaFundingReason(s,definition,site,api){
  const source=daughter(s,site)?api.home(s):site;
  if(daughter(s,site)&&(!source||!canTransit(s,site)||!api.route(s,source.id,site.id)))return 'Agree a transit compact and connect this holding to your funding heart.';
  return api.projectReason(s,definition?.cost||0,source,definition?.attention||1);
}
function port(s){return find(s.sites,s.late.ark.location);}
const passageDuration=(from,to)=>from?.act===5||to?.act===5?240:90;
const passageBudget=(s,target,api={})=>{
  const duration=passageDuration(port(s),target);
  return vesselRole(s).passageCost+(currentVessel(s)?.role!=='carrier'&&target.act===5&&!target.owned&&!api.fleetPortConsent?.(s,'player',target.id,'berth')?200:0)+duration*vesselUpkeep(s)+arkFormationShortfall(s,duration);
};
function embarkReason(s,people=false){
  const a=s.late.ark,site=port(s);
  if(!a.built)return 'Mobilize an installed living ark first.';
  if(a.voyage)return 'The ark is travelling. Wait until it reaches a port.';
  const hostedExit=people&&migrationHostedExitPopulation(s,site.id)>0;
  const control=rights(s,site);if(control&&!hostedExit)return control;
  if(people){
    if(site.administration==='rule')return 'Passengers require a voluntary agreement; direct rule does not provide their consent.';
    if(site.owner&&!territorialAccess(s,site)&&!hostedExit)return 'The local institution must agree to embarkation.';
    if(!site.population)return 'There are no passengers waiting at this port.';
    const manifest=passengerEmbarkReason(s,site);if(manifest)return manifest;
    if(a.passengers>=a.passengerCapacity)return 'The ark’s inhabited space is full.';
  }else{
    if(site.biomass<=0)return 'There is no local biomass to load.';
    if(a.biomass+groupCargo(s)+mobilityCapacity(s)>=a.capacity-1e-8)return 'The ark’s shared hold is full of cargo and embarked anatomy.';
  }
  return '';
}
function passengerLoadAvailable(s){
  const a=s.late.ark;
  return Math.floor(Math.min(100000,migrationHostedExitPopulation(s,port(s).id)||port(s).population,a.passengerCapacity-a.passengers));
}
function biomassLoadAvailable(s,reserve=0){
  const a=s.late.ark;
  return Math.max(0,Math.min(Math.max(0,(port(s)?.biomass||0)-reserve),a.capacity-a.biomass-groupCargo(s)-mobilityCapacity(s)));
}
function biomassUnloadReason(s){
  const a=s.late.ark;
  if(!a.built)return 'Mobilize a living vessel first.';
  if(a.voyage)return 'Wait until the vessel reaches its port.';
  return (civicPowersProvisionalAccess(s,port(s)?.owner,port(s)?.id,'service-foothold')&&port(s)?.owned?'':rights(s,port(s)))||(a.biomass<=0?'There is no biomass aboard to unload.':'');
}
function passengerLandingReason(s,api={}){
  const a=s.late.ark,here=port(s);
  if(!a.built||a.voyage)return 'Land the ark before founding a settlement.';
  const cohorts=(s.settlements?.cohorts||[]).filter(c=>c.location==='ark'&&aboard(s,c));
  const hosted=migrationHostedLanding(s,here?.id,cohorts,settlementHabitatCapacity(s,here));
  if(here?.act!==5||!hosted&&(rights(s,here)||landingRights(s,here,api)))return 'Settle at a stellar root with lawful access and local authority.';
  if(here.administration==='rule')return 'A new settlement requires consent, not forced resettlement.';
  if(api.descendantsSiteBusy?.(s,here.id))return 'Finish or cancel this body’s descendant differentiation before settling passengers here.';
  if(!a.passengers)return 'No passengers are aboard.';
  if(a.biomass<150)return 'Keep 150 biomass aboard for landing. Resident life support needs separate ongoing local supplies.';
  return '';
}
export function voyageReason(s,target,arrival=false,api={}){
  const a=s.late.ark,from=port(s);
  if(!arrival){const residence=api.migrationCampaignGuard?.(s,'fleet-voyage',{vesselId:currentVessel(s)?.id,targetId:target?.id});if(residence)return residence;}
  if(!a.built)return 'Mobilize a living ark first.';
  if(!target)return 'Choose a known destination.';
  if(!arrival&&a.voyage)return 'Complete or cancel the present voyage first.';
  if(!from?.neighbors.includes(target.id))return 'The ark can travel only to a directly connected destination.';
  if((target.act||1)<5){
    if((from.act||1)>=5&&target.id!=='orbital')return 'Return through the Equatorial Ascension before making a planetary passage.';
    return api.fleetPortConsent?.(s,'player',target.id,'berth')?'':rights(s,target);
  }
  const consent=api.fleetPortConsent?.(s,'player',target.id,'berth');
  const access=consent?'':approachReason(s,target,api);if(access)return access;
  if((from.act||1)<5&&!arrival){
    if(from.id!=='orbital'||!structure(from,'orbital_nursery'))return 'Reach the Equatorial Ascension and complete its orbital nursery before launch.';
    if(!known(s,'stellar_navigation'))return 'Discover The paths between warm places before launch.';
  }
  const landing=target.owned||consent||currentVessel(s)?.role==='carrier'?0:200;
  if(arrival&&a.biomass+1e-8<landing)return 'Keep 200 biomass aboard to establish a viable landing.';
  return '';
}
export function playerVesselVoyageReason(s,target,api={}){return voyageReason(s,target,false,api)||(s.late.ark.biomass+1e-8<passageBudget(s,target,api)?`Load ${Math.ceil(passageBudget(s,target,api))} biomass for passage, life support, and arrival.`:'');}
function finalSite(s){
  const selected=find(s.sites,s.selectedSite);
  return selected?.act===5&&viable(selected)&&!rights(s,selected)?selected:owned(s).find(site=>site.act===5&&viable(site)&&!rights(s,site));
}
function finalReason(s,id,site,inProgress=false,api){
  if(!FINAL.some(f=>f.id===id))return 'Unknown inheritance.';
  if(s.campaign.act<5)return 'Establish a continuation beyond Earth first.';
  if(!known(s,'seedcraft'))return 'Discover Someone else’s beginning before writing an inheritance.';
  if(!site||site.act!==5||!viable(site))return 'Establish an actual stellar root with its own viable heart.';
  const control=rights(s,site);if(control)return control;
  if(!owned(s).some(x=>x.act===5&&distributedBodyOperatingCount(s,x,'void_nursery')>0&&!rights(s,x)))return 'Grow a nursery of new beginnings at a stellar root under your direction.';
  if(!inProgress&&s.projects.some(p=>p.kind==='finale'))return 'An inheritance is already taking shape.';
  const earthReason=api.planetaryCivilizationDepartureObligation?.(s,id)?.reason;if(earthReason)return earthReason;
  const m=s.late.mother,a=s.late.ark;
  const motherReason=motherResolutionReason(s,id);if(motherReason)return motherReason;
  if(id==='resist'&&(!m.opposed||m.repelled<1||owned(s).filter(x=>x.act===5&&viable(x)&&!rights(s,x)).length<2))return 'Openly oppose Mother, withstand an intervention, and maintain two viable stellar homes under your direction.';
  const configuration=api.configurations?.(s);if(configuration&&!configuration.ready)return configuration.reason;
  if(id==='separate'&&(!a.launched||!a.built||a.voyage||a.biomass<1000||port(s)?.act!==5||port(s)?.lineage||!viable(port(s))))return 'Maintain a landed ark with 1,000 biomass at a viable stellar home outside Mother’s holdings.';
  if(id==='separate'&&a.location!==site.id)return 'Bring the ark to the stellar home preparing this inheritance.';
  if(id==='separate'){const proof=api.commissioning(s,site);if(!proof.qualified)return `Prove this home can sustain itself: ${proof.reason}`;}
  return '';
}

/** Return a live blocking reason for a committed project; no second reservation. */
export function lateProjectReason(s,p,api){
  if(p.kind==='megaproject')return megaReason(s,find(MEGAPROJECTS,p.target),find(s.sites,p.siteId),true);
  if(p.kind==='finale')return finalReason(s,p.target,find(s.sites,p.siteId),true,api);
  return '';
}

export function lateAction(s,action,p={},api){
  const l=s.late,a=l.ark,m=l.mother,site=find(s.sites,p.siteId||s.selectedSite);
  if(action==='choice'&&['late_contact','late_demands'].includes(s.event?.id)){
    const valid=s.event.id==='late_contact'?['listen']:['consider','offer','refuse'];
    if(!valid.includes(p.id))return no('That answer is not available.');
    if(p.id==='offer'){const result=lateAction(s,'mother-pay',{},api);if(!result.ok)return result;}
    if(p.id==='refuse'){m.opposed=true;m.relation=Math.max(-100,m.relation-25);}
    s.event=null;s.paused=false;s._carry=0;return ok();
  }
  if(action==='megaproject'){
    const d=find(MEGAPROJECTS,p.id),reason=megaReason(s,d,site)||anatomyStructureReason(s,site,d?.id)||megaFundingReason(s,d,site,api);
    if(reason)return no(reason);
    return daughter(s,site)?api.startFunded(s,'megaproject',d.id,d.name,d.cost,d.duration,site,api.home(s),d.attention,d.energy):api.start(s,'megaproject',d.id,d.name,d.cost,d.duration,site,d.attention,d.energy);
  }
  if(action==='ark-mobilize'){
    if(s.campaign.act<4)return no('Develop a continental body first.');
    const permission=api.fundedArkPermission?.(s,site?.id,api);const title=s.daughterPlans?.records.some(r=>r.targetId===site?.id&&r.arkState==='installed');
    const reason=rights(s,site);if(reason&&!permission)return no(reason);if(title&&!permission)return no('Restore the installed ark’s scoped agreement and protected service before mobilizing it.');
    if(a.built)return no('Your living ark is already mobile.');
    if(!site.organs.ark||!site.organCosts.ark?.length)return no('Construct a living ark here before mobilizing it.');
    if(s.projects.some(project=>project.siteId===site.id&&project.target==='ark'))return no('Finish the ark’s construction or reabsorption first.');
    const capital=site.organCosts.ark.at(-1);if(!Number.isFinite(capital)||capital<=0)return no('This ark has no valid material record.');
    const provision=permission?api.mobilizeFundedArk(s,site.id,capital,api):0;if(permission&&provision!==400)return no('The exact installed ark and its paid launch provision are required.');
    site.organs.ark--;site.organCosts.ark.pop();
    Object.assign(a,{built:true,capital,siteId:site.id,location:site.id,biomass:provision,passengers:0,launched:false,voyage:null});
    api.note(s,`The ark unfolds at ${site.name}. Its ${capital} committed biomass is now embodied in the mobile vessel. Load a reserve before departure.`,'story');return ok();
  }
  if(action==='ark-load'){
    if(!['biomass','people'].includes(p.id))return no('Choose biomass or passengers.');
    const reason=embarkReason(s,p.id==='people');if(reason)return no(reason);
    const here=port(s);
    if(p.id==='biomass'){
      const requested=p.amount===undefined?200:p.amount;
      if(!Number.isFinite(requested)||requested<=0)return no('Choose a positive, finite amount of biomass to load.');
      const reserve=p.reserve??0;if(!Number.isFinite(reserve)||reserve<0)return no('Choose a nonnegative, finite reserve to leave ashore.');
      const amount=Math.min(requested,biomassLoadAvailable(s,reserve));if(amount<=0)return no('The protected local reserve leaves no biomass available to load.');
      const v=currentVessel(s);if(v){loadLots(v,amount,here.id,s.elapsed,takeShoreHarvest(s,here,amount));v.totals.loaded+=amount;fleetRecord(s,'loaded',v,{siteId:here.id,amount});}
      here.biomass-=amount;a.biomass+=amount;
      return ok(`${Math.floor(amount)} biomass loaded from ${here.name}.`);
    }
    const count=passengerLoadAvailable(s);
    return embarkPassengers(s,here,count,api);
  }
  if(action==='ark-unload'){
    const reason=biomassUnloadReason(s);if(reason)return no(reason);
    const requested=p.amount??200,reserve=p.reserve??0;
    if(!Number.isFinite(requested)||requested<=0||!Number.isFinite(reserve)||reserve<0)return no('Choose a positive, finite amount and a nonnegative reserve to keep aboard.');
    const amount=Math.min(requested,Math.max(0,a.biomass-reserve));if(amount<=0)return no('The protected vessel reserve leaves no biomass available to unload.');
    const here=port(s),v=currentVessel(s),lots=v?certifyHostUnload(s,v,here,takeLots(v,amount)):[];depositShoreHarvest(s,here,lots,amount);a.biomass-=amount;here.biomass+=amount;if(v){v.totals.unloaded+=amount;v.totals.delivered+=lots.filter(l=>l.sourceId!==here.id).reduce((n,l)=>n+l.amount,0);fleetRecord(s,'unloaded',v,{siteId:here.id,amount,targetId:here.id,detail:{sourceLots:lots.map(sourceLotDetail)}});}
    return ok(`${Math.floor(amount)} biomass unloaded to ${here.name}. ${Math.floor(a.biomass)} remains aboard.`);
  }
  if(action==='voyage'||action==='launch'){
    const target=find(s.sites,p.id||(action==='launch'?'lunar_refuge':'')),reason=voyageReason(s,target,false,api);if(reason)return no(reason);
    const duration=passageDuration(port(s),target),budget=passageBudget(s,target,api);
    if(a.biomass+1e-8<budget)return no(`Load ${Math.ceil(budget)} biomass for passage, vessel and formation upkeep, and a viable arrival.`);
    const cost=vesselRole(s).passageCost;a.biomass-=cost;s.stats.spent+=cost;a.voyage={from:a.location,to:target.id,cost,duration,progress:0};const v=currentVessel(s);if(v){v.totals.passageSpent+=cost;const event=fleetRecord(s,'departed',v,{targetId:target.id,amount:cost});api.planetaryDevelopmentRecordDeparture?.(s,v.id,event.id);}
    if(target.act===5&&!a.launched){a.launched=true;l.enteredAt=s.elapsed;s.campaign.act=5;api.note(s,'Act V / Inheritance. Earth remains a living place behind you; departure has not resolved what you owe it.','story');}
    api.note(s,`The ${vesselRole(s).name} ${currentVesselId(s)} departs from ${port(s)?.name||'its recorded source'} for ${target.name}. ${cost} biomass is committed to the passage.`,'story');return ok();
  }
  if(action==='cancel-voyage'){
    if(!a.voyage)return no('There is no passage to cancel.');
    const v=a.voyage,origin=find(s.sites,v.from);
    if(rights(s,origin))return no('The departure port is no longer available. Complete the passage or negotiate access to the destination.');
    // Returning takes the elapsed outbound time; it never instantly relocates the vessel.
    if(v.to===v.from)return no('The ark is already returning.');
    const refund=v.cost*(1-v.progress/v.duration);if(a.biomass+groupCargo(s)+mobilityCapacity(s)+refund>a.capacity+1e-8)return no('The shared hold cannot receive the unspent passage fuel.');a.biomass+=refund;s.stats.recovered+=refund;
    a.voyage={from:v.from,to:v.from,cost:0,duration:Math.max(1,v.progress),progress:0};return ok('The ark turns back toward its departure port. Unspent passage fuel returns to the hold.');
  }
  if(action==='settle-passengers'){
    const reason=passengerLandingReason(s,api);if(reason)return no(reason);
    const settled=settlePassengers(s,port(s),api);if(!settled.ok)return settled;
    a.biomass-=150;s.stats.spent+=150;return ok('Passengers landed for 150 carried biomass. Their population-scaled life support now draws from this shore’s local power and biomass.');
  }
  if(action==='ark-found'){
    const reason=foundingReason(s,api);if(reason)return no(reason);
    foundLanding(s,port(s),api);return ok('The secured shore now supports a paid living root.');
  }
  const motherResult=motherAction(s,action,p,api);if(motherResult)return motherResult;
  if(action.startsWith('inheritance-')){
    if(s.campaign.act<5||!known(s,'seedcraft'))return no('Learn seedcraft before choosing inherited priorities.');
    const key=action.slice(12),options={priority:['cultivate','consume','explore'],natives:['partner','rule','avoid'],autonomy:['free','bound']};
    if(!Object.hasOwn(options,key)||!options[key].includes(p.id))return no('Unknown inherited priority.');
    if(s.projects.some(project=>project.kind==='finale'))return no('Cancel the committed inheritance before changing its instructions.');
    l.inheritance[key]=p.id;return ok();
  }
  if(action==='finale'){
    const target=finalSite(s),reason=finalReason(s,p.id,target,false,api)||api.projectReason(s,900,target,4);
    return reason?no(reason):api.start(s,'finale',p.id,find(FINAL,p.id).name,900,180,target,4,8);
  }
  return null;
}

export function lateComplete(s,p,api){
  if(!['megaproject','finale'].includes(p.kind))return false;
  const reason=lateProjectReason(s,p,api);if(reason){p.progress=Math.min(p.progress,p.duration);p.blockedReason=reason;return false;}
  const site=find(s.sites,p.siteId);
  if(p.kind==='megaproject'){site.structures.push({id:p.target,cost:p.cost});site.infrastructureCost=(site.infrastructureCost||0)+p.cost;api.note(s,`${p.name} becomes working anatomy at ${site.name}. Its maintenance and benefits now enter the local economy.`,'story');}
  else{
    const configuration={...s.campaign.policies},qualifications=api.configurations?.(s);
    s.late.outcome={resolution:p.target,legacy:false,configuration,configurations:[...(qualifications?.qualified||[])],inheritance:{...s.late.inheritance},siteId:site.id,time:s.elapsed};
    const planetary=qualifications?.planetary;
    const earthCommitments=[api.planetaryCivilizationEndingText?.(s,p.target)||'',planetaryProgressionEndingText(s,{...api,legacyPlanetaryOutcome:qualifications?.planetary})].filter(Boolean).join('\n\n');
    const planetaryAccount=(earthCommitments?`\n\n${earthCommitments}`:'')+(planetary?.name?`\n\nEarth at this ending: ${planetary.name}. ${planetary.description}`:'');
    const compact=s.lineage?.compact?.status==='active';
    const conclusion=p.target==='separate'?'Your departure establishes an independent future beyond Mother’s reach.':p.target==='resist'?'Your supplied homes sustain an independent boundary against Mother.':p.target==='replace'?'You accept responsibility for the old nursery after securing Mother’s productive and intervention capacity.':p.target==='join'?(compact?'Your accepted compact joins this supported continuation to Mother’s lineage.':'Your supported continuation joins the greater lineage on the terms recorded in this life.'):(compact?'Your accepted compact establishes the different inheritance you negotiated with Mother.':'The different inheritance rests on the agreements actually recorded in this life.');
    s.ending={kind:'inheritance',title:find(FINAL,p.target).name,body:`At ${site.name}, a prepared nursery receives an inheritance you chose.\n\nFirst priority: ${s.late.inheritance.priority}. Relationship to native civilizations: ${s.late.inheritance.natives}. Future minds are promised ${s.late.inheritance.autonomy==='free'?'the right to become independent':'a continuing bond to their originating lineage'}. Their actual births still require paid bodies and provision.\n\n${conclusion} It rests on the homes, reserves, and relationships that survived to support it. The people and minds in those places have histories of their own.${planetaryAccount}`};s.paused=true;
  }
  return true;
}

export function destroyArk(s,api){
  const a=s.late.ark;const vessel=currentVessel(s);if(vessel){vessel.lostAt=s.elapsed;fleetRecord(s,'lost',vessel,{amount:a.capital+a.biomass,detail:JSON.stringify({passengers:a.passengers,cohorts:s.settlements.cohorts.filter(c=>c.location==='ark'&&aboard(s,c)).map(c=>c.id)})});}api.note(s,`The ${vesselRole(s).name} ${currentVesselId(s)} exhausts its reserve at ${a.voyage?'the passage to '+(find(s.sites,a.voyage.to)?.name||'an unrecorded port'):(port(s)?.name||'an unrecorded port')}. ${a.capital} biomass of mobile anatomy and ${a.passengers.toLocaleString('en-US')} embarked lives are lost.`,'warning');
  api.loseArkGroups?.(s,api);
  api.mobilityLostArk?.(s,api);
  settlementLostArk(s,api);
  s.stats.lost+=a.capital+a.biomass;Object.assign(a,{built:false,capital:0,biomass:0,passengers:0,voyage:null});
  if(!owned(s).some(viable)&&!(s.fleet?.vessels||[]).some(v=>v.controllerId==='player'&&v.body.built&&v.body.biomass>0)&&!planetaryCommandSurvivor(s,api)){s.ending={kind:'extinction',title:'The last command anchor fails.',body:'The ark exhausted its reserve. No viable named heart or provisioned player vessel remains'+(s.planetaryInvasion?', and no autonomous planetary neural body can meet its paid minimum command demand':'')+'. This commanded life cannot continue.'+((s.planetaryMetabolism||s.planetaryLunar||s.planetaryOrganism)?' Other physical tissue may remain, but it is not a supported surviving consciousness. Those material accounts are not erased.':'')};s.paused=true;}
}
function arrive(s,api){
  const a=s.late.ark,v=a.voyage,target=find(s.sites,v.to);
  if(v.from===v.to){if(rights(s,target)&&!api.fleetPortConsent?.(s,'player',target.id,'berth'))return false;a.location=target.id;a.voyage=null;return true;}
  if(voyageReason(s,target,true,api))return false;
  if(currentVessel(s)?.role!=='carrier'&&target.act===5&&!target.lineage&&!api.motherOwnsPort?.(s,target.id)&&!api.fleetPortConsent?.(s,'player',target.id,'berth')&&!target.owned&&stellarControlActors(s,target).every(id=>id===target.owner&&(territorialAccess(s,target)||civicPowersProvisionalAccess(s,id,target.id,'service-foothold')))&&!hostileShore(s,target,api)){
    if(a.biomass<200)return false;
    foundLanding(s,target,api);
  }
  target.discovered=true;a.location=target.id;a.voyage=null;const arrival=fleetRecord(s,'arrived',currentVessel(s),{siteId:target.id,targetId:target.id});api.planetaryDevelopmentRecordArrival?.(s,currentVesselId(s),arrival.id);if(currentVesselId(s)===s.fleet?.selectedVesselId)s.selectedSite=target.id;api.note(s,hostileShore(s,target,api)?`The ${vesselRole(s).name} ${currentVesselId(s)} holds off ${target.name}. Its groups remain aboard. Secure the shore through Operations before spending 200 biomass to establish a landing.`:`The ${vesselRole(s).name} ${currentVesselId(s)} reaches ${target.name}. Arrival is a new responsibility, not an ending.`,'story');return true;
}

export function tickLateVessel(s,f,dt,api){
  const a=s.late.ark;
  if(a.built){
    // The economic step has already paid its opening-stock allocation.
    const required=f?.vesselUpkeepRates?.[currentVesselId(s)]??vesselUpkeep(s);
    const supplied=!a.voyage?Math.min(required,Math.max(0,f?.siteRates?.[a.location]?.vesselSupply?.[currentVesselId(s)]??f?.siteRates?.[a.location]?.arkSupply??0)):0;
    let upkeep=(required-supplied)*dt;
    const carried=Math.min(a.biomass,upkeep);a.biomass-=carried;s.stats.spent+=carried;upkeep-=carried;
    if(a.voyage){a.voyage.progress=Math.min(a.voyage.duration,a.voyage.progress+dt);if(a.voyage.progress>=a.voyage.duration)arrive(s,api);}
    if(upkeep>1e-8||(a.voyage&&a.biomass<=1e-8)){destroyArk(s,api);if(s.ending)return;}
  }
}

export function lateTick(s,f,dt,api){
  if(!s.late||s.ending)return;
  const l=s.late,a=l.ark,m=l.mother;
  if(s.event||s.campaign.act<5)return;
  m.elapsed+=dt;
  // Preserve existing lineage work and pending choices; only new optional scenes require opt-in.
  if(!deprecatedPathsEnabled(s))return;
  if(m.stage==='distant'&&m.elapsed>=120){
    m.stage='contact';s.motherContact=true;
    api.event(s,'late_contact','A familiar designation','The one who planted you.', `${motherAddress(s)}${hungerIdentitySummary(s)?'\n\n'+hungerIdentitySummary(s):''}`,[{id:'listen',label:'I will hear the terms.',description:'Knowledge and contact do not commit your body or your descendants.'}]);return;
  }
  if(m.stage==='contact'&&m.elapsed>=240){
    m.stage='demands';api.event(s,'late_demands','An offer acquires a price','What was Earth meant to become?', `${hungerIdentitySummary(s)}\n\nMother asks for material delivered to a held lineage port and a choice about your own future seed instructions. Deliver 500 biomass for autonomy negotiations or 1,000 for belonging, then fund and sustain the talks. Existing independent daughters cannot be promised away. Her actual crowns, feeding beds, and nurseries support what she can demand.`,[{id:'consider',label:'I will decide with a clear mind.',description:'Keep control of your reserve. Mother’s terms remain in Lesser paths → Older Horizons.'},{id:'offer',label:'Transfer 500 biomass.',description:'Deliver material from an adjacent stellar reserve or landed ark to a held lineage port. Your inheritance remains undecided.'},{id:'refuse',label:'My descendants are not your property.',description:'Openly oppose Mother. Prepare your known stellar roots for intervention.'}]);return;
  }
  // Located, funded lineage groups and interventions advance in forcesTick.
}

export function lateView(s,api,f){
  const l=s.late,a=l.ark,m=l.mother,site=find(s.sites,s.selectedSite),current=port(s),destination=find(s.sites,a.voyage?.to);
  const definitions=MEGAPROJECTS.map(d=>({...d,complete:structure(site,d.id),cooperating:!!daughter(s,site),fundingSiteId:(daughter(s,site)?api.home(s):site)?.id,fundingSiteName:(daughter(s,site)?api.home(s):site)?.name,disabledReason:megaReason(s,d,site)||anatomyStructureReason(s,site,d.id)||megaFundingReason(s,d,site,api)}));
  const destinations=(current?.neighbors||[]).map(id=>find(s.sites,id)).filter(Boolean).map(target=>{
    const agreement=agreementAccess(s,target.owner),payload=agreement&&target.act===5&&!agreement.siteIds.includes(target.id)?{id:agreement.id,siteId:target.id}:null;
    const quote=payload?api.governanceAccessExtensionQuote?.(s,{...payload,requestOnly:true}):null;
    return {id:target.id,name:target.name,description:target.description,hostile:hostileShore(s,target,api),serviceEntry:quote?{action:'agreement-request-entry',payload,ok:quote.ok,reason:quote.reason,cost:quote.cost}:null,disabledReason:voyageReason(s,target,false,api)||((a.biomass+1e-8<passageBudget(s,target,api))?`Load ${Math.ceil(passageBudget(s,target,api))} biomass for passage, vessel and formation upkeep, and landing.`:'')};
  });
  const permission=api.fundedArkPermission?.(s,site?.id,api),title=s.daughterPlans?.records.some(r=>r.targetId===site?.id&&r.arkState==='installed');
  const mobile=(title&&!permission?'Restore the installed ark’s scoped agreement and protected service.':!permission?rights(s,site):'')||(!site?.organs?.ark?'Construct a living ark at the selected location.':'');
  const passengerReason=embarkReason(s,true);
  const finalLocation=finalSite(s);
  const observedForces=forcesView(s,api),interventions=observedForces.operations.filter(o=>o.actorId==='mother'&&['moving','fighting','holding'].includes(o.status)),intervention=interventions[0];
  const travelling=intervention?observedForces.groups.filter(g=>intervention.groupIds.includes(g.id)&&g.location.kind==='travel'):[];
  const arrivalIn=travelling.length?Math.max(...travelling.map(g=>Math.max(0,g.location.duration-g.location.progress))):!intervention&&m.stage==='distant'?Math.max(0,120-m.elapsed):!intervention&&m.stage==='contact'?Math.max(0,240-m.elapsed):null;
  const economy=motherView(s,api,f);
  const motherLabel=intervention?`${intervention.targetName} · ${intervention.status} · ${Math.floor(intervention.progress/intervention.duration*100)}%`:'No committed intervention';
  return {act:s.campaign.act,projects:definitions,inheritance:{...l.inheritance},ark:{...a,locationId:a.location,landingNeeded:a.built&&!a.voyage&&current?.act===5&&!viable(current),groupCargo:groupCargo(s),usedCapacity:a.biomass+groupCargo(s)+mobilityCapacity(s),foundReason:foundingReason(s,api),hostileShore:a.built&&!a.voyage&&hostileShore(s,current,api),siteName:find(s.sites,a.siteId)?.name||'No vessel mobilized',location:current?.name||'Not mobilized',destination:destination?.name||'None',status:a.voyage?`${a.voyage.progress>=a.voyage.duration?'Awaiting safe arrival':'In passage'} · ${Math.floor(a.voyage.progress/a.voyage.duration*100)}%`:a.built?hostileShore(s,current,api)?'Holding off a contested shore':'At port':'Awaiting construction',mobilizeReason:a.built?'The ark is already mobile.':mobile,loadReason:embarkReason(s),loadAvailable:embarkReason(s)?0:biomassLoadAvailable(s),localBiomass:current?.biomass||0,localReserve:current?.reserve||0,reserveLoadAvailable:embarkReason(s)?0:biomassLoadAvailable(s,current?.reserve||0),unloadReason:biomassUnloadReason(s),unloadAvailable:biomassUnloadReason(s)?0:a.biomass,passengerReason,passengerLoadAvailable:passengerReason?0:passengerLoadAvailable(s),launchReason:!a.built?'Mobilize an installed living ark first.':a.voyage?'The ark is already travelling.':'',arrivalReason:a.voyage&&a.voyage.progress>=a.voyage.duration?(a.voyage.from===a.voyage.to?rights(s,current):voyageReason(s,destination,true,api)):'',settleReason:passengerLandingReason(s,api)},destinations,
    mother:{...m,demand:m.paid>=1000?'Material threshold for either compact is met.':m.paid>=500?'Autonomy talks can be funded; belonging requires 500 more biomass.':'Deliver 500 biomass for autonomy talks, or 1,000 for belonging.',arrivalIn,projectLabel:motherLabel,target:intervention?.targetName||null,targetId:intervention?.targetId||null,strength:intervention?.strength??null,support:intervention?.support??null,operations:interventions,...economy},
    inheritanceReason:!known(s,'seedcraft')?'Learn seedcraft before choosing inherited priorities.':s.projects.some(p=>p.kind==='finale')?'Cancel the committed inheritance before changing it.':'',
    commissioning:api.commissioning(s,site?.act===5?site:finalLocation,f),
    finales:FINAL.map(d=>({...d,cost:900,duration:180,attention:4,energy:8,fundingSiteId:finalLocation?.id||null,disabledReason:finalReason(s,d.id,finalLocation,false,api)||api.projectReason(s,900,finalLocation,4)})),outcome:l.outcome};
}

/** Strictly rebuild serialized mutable state; never copy arbitrary object keys. */
export function restoreLate(raw,s,validators={}){
  const fail=validators.fail||(()=>{throw new Error('Invalid late-campaign memory.');});
  const num=(value,min=0,max=1e12)=>{if(typeof value!=='number'||!Number.isFinite(value)||value<min||value>max)fail();return value;};
  const bool=value=>{if(typeof value!=='boolean')fail();return value;};
  const choice=(value,values)=>{if(!values.includes(value))fail();return value;};
  const shape=(value,keys)=>{if(!value||typeof value!=='object'||Array.isArray(value)||![Object.prototype,null].includes(Object.getPrototypeOf(value))||Object.keys(value).length!==keys.length||keys.some(key=>!Object.hasOwn(value,key))||Object.keys(value).some(key=>!keys.includes(key)))fail();};
  const integer=(value,min=0,max=1e12)=>{num(value,min,max);if(!Number.isSafeInteger(value))fail();return value;};
  const siteId=(value,nullable=false)=>{if(nullable&&value===null)return null;if(typeof value!=='string'||!s.sites.some(site=>site.id===value))fail();return value;};
  const result=createLate();shape(raw,validators.legacyMobility?Object.keys(result).filter(k=>k!=='commissioning'||Object.hasOwn(raw,k)):Object.keys(result));result.enteredAt=num(raw.enteredAt,0,s.elapsed);
  result.commissioning=restoreCommissioning(raw.commissioning,s,validators.legacyMobility);
  shape(raw.ark,Object.keys(result.ark));const a=raw.ark;
  result.ark={built:bool(a.built),capital:num(a.capital,0,1e9),siteId:siteId(a.siteId,true),location:siteId(a.location,true),biomass:num(a.biomass,0,validators.fleet?10000:6000),passengers:integer(a.passengers,0,3000000),capacity:choice(a.capacity,validators.fleet?[4000,6000,10000]:[6000]),passengerCapacity:choice(a.passengerCapacity,validators.fleet?[0,100000,3000000]:[3000000]),launched:bool(a.launched),voyage:null};
  if(a.built&&(!a.siteId||!a.location||a.capital<=0))fail();
  if(!a.built&&(a.capital||a.biomass||a.passengers||a.voyage))fail();
  if(a.launched&&s.campaign.act<5)fail();
  if(a.voyage!==null){
    shape(a.voyage,['from','to','cost','duration','progress']);const v=a.voyage,from=siteId(v.from),to=siteId(v.to),returning=from===to;
    if(!a.built||a.location!==from||(!returning&&!find(s.sites,from).neighbors.includes(to)))fail();
    const duration=num(v.duration,1,240);if(!returning&&duration!==passageDuration(find(s.sites,from),find(s.sites,to)))fail();
    if(returning&&v.cost!==0||!returning&&!(validators.fleet?[100,180,220]:[180]).includes(v.cost))fail();
    result.ark.voyage={from,to,cost:num(v.cost,0,validators.fleet?220:180),duration,progress:num(v.progress,0,duration)};
  }
  const motherKeys=Object.keys(result.mother);shape(raw.mother,validators.legacyMother?motherKeys.filter(k=>!['earned','lost'].includes(k)||Object.hasOwn(raw.mother,k)):motherKeys);const m=raw.mother;
  result.mother={stage:choice(m.stage,['distant','contact','demands','intervention']),elapsed:num(m.elapsed,0,s.elapsed),relation:num(m.relation,-100,100),biomass:num(m.biomass),paid:num(m.paid,0,2000),earned:num(m.earned??(validators.legacyMother?0:NaN)),spent:num(m.spent),lost:num(m.lost??(validators.legacyMother?0:NaN)),opposed:bool(m.opposed),parley:bool(m.parley),interventions:integer(m.interventions,0,1000),repelled:integer(m.repelled,0,1000),project:null};
  if(m.paid%500!==0||Math.abs(m.biomass-(5000+m.paid+result.mother.earned-m.spent))>1e-6||m.repelled>m.interventions||result.mother.lost>m.spent+1e-6)fail();
  if(m.project!==null){if(!validators.legacyForces)fail();shape(m.project,['siteId','cost','duration','progress','strength']);result.mother.project={siteId:siteId(m.project.siteId),cost:choice(m.project.cost,[600]),duration:choice(m.project.duration,[180]),progress:num(m.project.progress,0,180),strength:choice(m.project.strength,[45])};if(m.stage!=='intervention'||!m.interventions)fail();}
  shape(raw.inheritance,['priority','natives','autonomy']);result.inheritance={priority:choice(raw.inheritance.priority,['cultivate','consume','explore']),natives:choice(raw.inheritance.natives,['partner','rule','avoid']),autonomy:choice(raw.inheritance.autonomy,['free','bound'])};
  if(raw.outcome!==null){
    shape(raw.outcome,['resolution','configuration','inheritance','siteId','time',...(validators.legacyConfigurations&&!Object.hasOwn(raw.outcome,'configurations')?[]:['configurations']),...(validators.legacyConfigurations&&!Object.hasOwn(raw.outcome,'legacy')?[]:['legacy'])]);const o=raw.outcome;shape(o.configuration,['feed','authority','mind']);shape(o.inheritance,['priority','natives','autonomy']);
    const qualifications=o.configurations??[];if(!validators.legacyConfigurations&&o.legacy===false&&!qualifications.length)fail();if(!Array.isArray(qualifications)||new Set(qualifications).size!==qualifications.length||qualifications.some(id=>!['host','partnership','commonwealth','dominion'].includes(id)))fail();
    result.outcome={legacy:validators.legacyConfigurations?true:bool(o.legacy),configurations:[...qualifications],resolution:choice(o.resolution,FINAL.map(f=>f.id)),configuration:{feed:choice(o.configuration.feed,['cultivate','mixed','consume']),authority:choice(o.configuration.authority,['negotiated','tribute','rule']),mind:choice(o.configuration.mind,['central','commonwealth'])},inheritance:{priority:choice(o.inheritance.priority,['cultivate','consume','explore']),natives:choice(o.inheritance.natives,['partner','rule','avoid']),autonomy:choice(o.inheritance.autonomy,['free','bound'])},siteId:siteId(o.siteId),time:num(o.time,0,s.elapsed)};
  }
  return result;
}
