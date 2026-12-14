import {planetaryMetabolismQuote} from './planetary-metabolism.js';
import {PLANETARY_METABOLISM as M,PLANETARY_SWARM_PROFILES as PROFILES} from './planetary-metabolism-content.js';
import {planetaryWarActionQuote} from './planetary-war.js';
import {PLANETARY_WAR_RULES as W} from './planetary-war-content.js';
import {planetarySubstrateCapacityPlan,planetarySubstrateQuote,PLANETARY_SUBSTRATE as G} from './planetary-substrate.js';
import {planetaryCognitionProjection} from './planetary-cognition.js';
import {awakeningComponentReadiness} from './planetary-awakening-anatomy.js';
const rows=x=>Array.isArray(x)?x:[],n=x=>Number.isFinite(x)?Math.max(0,x):0,sum=a=>a.reduce((v,x)=>v+n(x),0);
const body=(s,id)=>s.planetaryMetabolism?.nodes?.[id];
const withBody=(s,id,r)=>({...s,planetaryMetabolism:{...s.planetaryMetabolism,nodes:{...s.planetaryMetabolism.nodes,[id]:r}}});
const active=o=>['deploying','fighting','returning'].includes(o.status);
export const PLANETARY_OPPORTUNITY_LIMITS=Object.freeze({frontCandidates:4,refitCandidates:1,pointers:3,quotes:14,projections:3});
function unfinished(s){
 const ids=new Set();
 for(const r of Object.values(s.planetarySubstrate?.nodes||{}))if(rows(r.projects).some(p=>p.status==='working')||rows(r.orders).some(o=>o.status==='working'&&o.requestedKg-o.processedKg>Math.max(1,o.requestedKg*1e-10)))ids.add(r.theaterId);
 for(const stage of rows(s.planetaryAwakening?.stages))if(stage.mode!=='reclaim')for(const c of rows(stage.components)){const q=awakeningComponentReadiness(s,c);if(q.matureKg<n(c.livingKg)-Math.max(1,n(c.livingKg)*1e-10)||n(c.scaffoldDamagedKg)>Math.max(1,n(c.mineralKg)*1e-10))ids.add(c.theaterId);}
 return ids;
}
function frontShadow(s,q){
 const id=q.sourceTheaterId,r=body(s,id),roles={...r.roles};for(const k of ['assault','infiltration','defense'])roles[k]-=q[k+'Kg'];
 const next=withBody(s,id,{...r,roles,fuelKg:r.fuelKg-q.fuelKg}),reservationId='prospective:parallel-front';
 return {...next,planetaryMetabolism:{...next.planetaryMetabolism,reservations:[...rows(s.planetaryMetabolism.reservations),{...q,id:reservationId,status:'reserved'}]},planetaryWar:{...s.planetaryWar,assaults:[...rows(s.planetaryWar.assaults),{...q,id:'prospective:parallel-front',kind:'assault',reservationId,status:q.route?.travelSeconds>0?'deploying':'fighting'}]}};
}
/** A bounded shortlist, not a controller: native quotes only, no commands,
 * clocks, discovery, grants, cached campaign mutation or all-action projections.
 * The passed theater rows are the invasion view's existing native read. */
export function planetaryParallelOpportunities(s,theaters,api={}){
 const pending=unfinished(s),known=rows(theaters),byId=new Map(known.map(t=>[t.id,t])),harvest=s.planetaryInvasion?.harvestOrder,harvestOnly=!pending.size;
 // Continue the same shortlist for an active, supplied theater harvest. Named
 // contacts and finished sources are not new territory recommendations. Hold
 // outside suggestions while a paid arrival is pending: native frontage quotes
 // account for fighting fronts, not deploying ones. Never invent their arrival.
 const incomingFronts=new Set(rows(s.planetaryWar?.assaults).filter(o=>o.status==='deploying'&&o.kind==='assault'&&o.objective==='territory'&&!o.strongholdSiteId&&o.sourceTheaterId!==o.targetTheaterId).map(o=>o.targetTheaterId));
 const harvestGround=new Set(harvest?.enabled&&!harvest.stopping?known.filter(t=>body(s,t.id)&&n(t.operatingFactor)>=.999&&n(t.stockKg)>1&&n(t.initialAreaKm2)-n(t.controlledAreaKm2)>1e-6&&t.standingHarvest?.enabled&&!t.standingHarvest.sourceSiteId&&!t.standingHarvest.sourceDomainId&&!incomingFronts.has(t.id)).map(t=>t.id):[]);
 const result={visible:false,constructionTheaterIds:[...pending],harvestGroundTheaterIds:harvestOnly?[...harvestGround]:[],opportunities:[],criticalPath:[],quoteCount:0,projectionCount:0,candidateCount:0};
 if(!s.planetaryInvasion||s.ending||harvestOnly&&!harvestGround.size)return result;
 // Only already-paid extraction is timed. Never include recommended but unbought
 // plants, future deliveries or a guessed next stage in the critical path.
 for(const id of pending){
  const r=s.planetarySubstrate?.nodes?.[id],remaining=sum(rows(r?.orders).filter(o=>o.status==='working').map(o=>o.requestedKg-o.processedKg));if(!(remaining>1))continue;
  const p=planetarySubstrateCapacityPlan(s,id,{addUnits:0},api),rate=p.effectiveRawKgPerSecond,wait=p.pendingUnits>0?p.installationSeconds:p.sharedGrowthWorkKgPerSecond>0?p.queuedWorkKg/p.sharedGrowthWorkKgPerSecond:null;
  const seconds=!r.paused&&rate>0&&wait!==null?remaining/rate+wait:null;
  result.criticalPath.push({theaterId:id,name:byId.get(id)?.name||id,remainingRawKg:remaining,seconds,rateKgPerSecond:rate,bindingConstraint:p.bindingConstraint,paused:!!r.paused,queuedWorkKg:p.queuedWorkKg,localFuelKg:p.availableFuelKg,minimumWorkFuelKg:(remaining*G.extractionWorkPerRawKg+p.queuedWorkKg)*M.processingFuelKgPerRawKg,maintenanceKgPerSecond:p.maintenanceKgPerSecond});
 }
 result.criticalPath.sort((a,b)=>(b.seconds??Infinity)-(a.seconds??Infinity));

 const busySources=new Set(rows(s.planetaryWar?.assaults).filter(active).map(o=>o.sourceTheaterId));
 const quote=(state,action,p)=>{result.quoteCount++;return action==='planetary-assault'?planetaryWarActionQuote(state,action,p,api):action.startsWith('planetary-substrate-')?planetarySubstrateQuote(state,action,p,api):planetaryMetabolismQuote(state,action,p,api);};
 const read={},attention=(state,id)=>{result.projectionCount++;const p=planetaryCognitionProjection(s,{holderId:id,projectedState:state},api,{},read);return {currentDemand:p.current.demand,projectedDemand:p.projected.demand,capacity:p.projected.capacity,currentRatio:p.current.ratio,projectedRatio:p.projected.ratio,connectedToHome:p.projected.connectedToHome};};
 // One genuine local reallocation. The profile table proposes anatomy; only
 // its native quote and separately funded plant plan can establish a benefit.
 const refitSource=known.filter(t=>pending.has(t.id)&&body(s,t.id)&&!s.planetarySubstrate?.nodes?.[t.id]?.paused).map(t=>({t,remaining:sum(rows(s.planetarySubstrate?.nodes?.[t.id]?.orders).filter(o=>o.status==='working').map(o=>o.requestedKg-o.processedKg))})).filter(x=>x.remaining>0).sort((a,b)=>b.remaining-a.remaining)[0];
 if(refitSource){
  const {t,remaining}=refitSource,r=body(s,t.id),kg=sum(Object.values(r.roles)),work=p=>Math.min(p.roles.freight*M.freightKgPerKgSecond,p.roles.synapse*M.synapseKgPerKgSecond),profile=[...PROFILES].sort((a,b)=>work(b)-work(a))[0];
  if(profile&&profile.id!==r.profile){
   const q=quote(s,'planetary-metabolism-allocate',{theaterId:t.id,profile:profile.id}),maintenanceFuelKg=n(t.upkeepFuelKgPerSecond)*120;
   if(q?.ok&&r.fuelKg-q.costKg>=maintenanceFuelKg){
    const nextRoles=Object.fromEntries(Object.keys(r.roles).map(k=>[k,kg*profile.roles[k]])),shadow=withBody(s,t.id,{...r,roles:nextRoles,profile:profile.id,fuelKg:r.fuelKg-q.costKg,fuelSpentKg:n(r.fuelSpentKg)+q.costKg,maintainedSeconds:q.movedKg>0?0:r.maintainedSeconds}),before=planetarySubstrateCapacityPlan(s,t.id,{addUnits:0},api),after=planetarySubstrateCapacityPlan(shadow,t.id,{},api),units=after.additionalUnits;
    const plant=units?quote(shadow,'planetary-substrate-install',{theaterId:t.id,units}):null,currentSeconds=before.effectiveRawKgPerSecond>0?remaining/before.effectiveRawKgPerSecond+before.queuedWorkKg/before.sharedGrowthWorkKgPerSecond:null,proposedSeconds=after.effectiveRawKgPerSecond>0?remaining/after.effectiveRawKgPerSecond+(units||after.pendingUnits?n(after.installationSeconds):after.queuedWorkKg/after.sharedGrowthWorkKgPerSecond):null;
    // Refitting alone cannot fix power-limited extraction. Count plant work,
    // maturity and remaining processing fuel before showing a faster option.
    const futureFuelKg=(after.pendingExtractionRawKg*G.extractionWorkPerRawKg+after.queuedWorkKg+n(plant?.workKg))*M.processingFuelKgPerRawKg+n(after.maintenanceKgPerSecond)*n(proposedSeconds);
    if((!units||plant?.ok)&&currentSeconds!==null&&proposedSeconds!==null&&proposedSeconds<currentSeconds*.95&&r.fuelKg-q.costKg>=futureFuelKg+maintenanceFuelKg&&nextRoles.defense>=n(t.arteryGuardKg))result.opportunities.push({id:'refit:'+t.id,kind:'refit',theaterId:t.id,name:t.name,availability:'affordable',profileId:profile.id,profileName:profile.name,refitFuelKg:q.costKg,additionalPlants:units,plantOrganicKg:n(plant?.organicKg),plantWorkKg:n(plant?.workKg),plantMineralKg:n(plant?.rawMineralKg),plantWaterKg:n(plant?.rawWaterKg),currentSeconds,proposedSeconds,maintenanceFuelKg,rolesBefore:{...r.roles},rolesAfter:nextRoles,attention:attention(shadow,t.id)});
   }
  }
 }
 // Geography is public, but named sites/forces are not searched or invented.
 // At most one territory approach per source, then four native candidates.
 const candidates=known.filter(t=>body(s,t.id)&&!pending.has(t.id)&&(!harvestOnly||!busySources.has(t.id))&&n(t.operatingFactor)>=.999&&n(t.roles?.assault)+n(t.roles?.infiltration)>=10000).map(t=>{
  const targets=[t,...rows(t.neighborIds).map(id=>byId.get(id)).filter(Boolean)].filter(x=>(!harvestOnly||x.id!==t.id&&harvestGround.has(x.id))&&n(x.initialAreaKm2)>n(x.controlledAreaKm2)&&!rows(s.planetaryWar?.assaults).some(o=>active(o)&&o.sourceTheaterId===t.id&&o.targetTheaterId===x.id)).sort((a,b)=>(n(b.initialAreaKm2)-n(b.controlledAreaKm2))-(n(a.initialAreaKm2)-n(a.controlledAreaKm2)));
  return {t,targets,score:n(t.roles.assault)+n(t.roles.infiltration)};
 }).filter(x=>x.targets.length).sort((a,b)=>b.score-a.score).slice(0,PLANETARY_OPPORTUNITY_LIMITS.frontCandidates);
 const usedTargets=new Set();
 for(const {t,targets}of candidates){
  const target=targets.find(x=>!usedTargets.has(x.id));if(!target)continue;
  if(result.opportunities.length>=PLANETARY_OPPORTUNITY_LIMITS.pointers||result.projectionCount>=PLANETARY_OPPORTUNITY_LIMITS.projections)break;result.candidateCount++;
  const p={sourceTheaterId:t.id,targetTheaterId:target.id,objective:'territory',assaultKg:Math.floor(n(t.roles.assault)*.1),infiltrationKg:Math.floor(n(t.roles.infiltration)*.1),defenseKg:Math.floor(Math.max(0,n(t.roles.defense)-n(t.arteryGuardKg))*.05),fuelKg:0};
  // During harvest, let the native quote reserve only ground not already
  // committed to the continuing local front; do not duplicate that owner.
  if(!harvestOnly)p.areaKm2=Math.min(n(target.initialAreaKm2)-n(target.controlledAreaKm2),(p.assaultKg+p.infiltrationKg+p.defenseKg)/W.occupationKgPerKm2);
  const probe=quote(s,'planetary-assault',p);if(!(n(probe?.minimumFuel)>0))continue;
  p.fuelKg=Math.ceil(probe.minimumFuel*1.25);const maintenanceFuelKg=n(t.upkeepFuelKgPerSecond)*120,refuelKg=Math.max(0,p.fuelKg+maintenanceFuelKg-n(t.fuelKg));let funding=s,prep=null;
  if(refuelKg>0){if(refuelKg>n(t.availableReserveKg))continue;prep=quote(s,'planetary-metabolism-refuel',{theaterId:t.id,amountKg:refuelKg});if(!prep?.ok)continue;const r=body(s,t.id);funding=withBody(s,t.id,{...r,reserveKg:r.reserveKg-refuelKg,fuelKg:r.fuelKg+refuelKg});}
  const q=quote(funding,'planetary-assault',p);if(!q?.ok)continue;p.areaKm2=q.areaKm2;
  usedTargets.add(target.id);
  result.opportunities.push({id:'front:'+t.id+':'+target.id,kind:'front',theaterId:t.id,name:t.name,targetTheaterId:target.id,targetName:target.name,availability:prep?'preparation':'affordable',refuelKg,quote:q,payload:p,maintenanceFuelKg,retainedDefenseKg:n(t.roles.defense)-q.defenseKg,arteryGuardKg:n(t.arteryGuardKg),retainedFreightKg:n(t.roles.freight),retainedSynapseKg:n(t.roles.synapse),attention:attention(frontShadow(funding,q),t.id)});
 }
 result.visible=result.opportunities.length>0||result.criticalPath.length>0;return result;
}
