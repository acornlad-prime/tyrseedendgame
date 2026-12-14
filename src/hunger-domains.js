import {planetarySectorGatewayAccess} from './planetary-sectors.js';
import {HIDDEN_COMPOSITE_FORM} from './hidden-body-forms.js';
import {addHungerDomainArea,hungerDomainAreaArithmeticValid} from './hunger-domain-area-arithmetic.js';
import {addHungerDomainSourceAmount,hungerDomainSourceArithmeticValid} from './hunger-domain-source-arithmetic.js';
import { planetaryTheaterDomainTotals, planetaryTheaterForGateway } from './planetary-theaters.js';
import { planetaryTheaterDefinition } from './planetary-theater-content.js';
import { regionalOccupationSupport } from './region-scale.js';
import { CREATURES as EARLY_FORMS } from './content.js';
import { LATE_CREATURES } from './late-content.js';
import { groupModifiers } from './adaptations.js';
import { mindContinuityControlReason } from './mind-continuity.js';
import { PLANETARY_SCALE } from './planetary-scale-content.js';
import { campaignGeography } from './campaign-strategy.js';
import { humanRegionalReserveSpent } from './human-regional-services.js';
import { planetaryDomainEcologicalImpact } from './planetary-scale-ecology.js';
import { distributedBodyOperatingCount } from './distributed-body.js';
import { livingPlanetDomainEffects } from './living-planet-domain-effects.js';
import { recordLifeAccountOutcome } from './life-account.js';
import { earthDomainsForState, earthDomainForState, earthDomainInitialPopulation, earthSiteForState, earthSiteOperationalBaseline } from './earth-setting.js';
import { daughterAt, territorialAccess } from './governance.js';
import { groupsAvailable, reserveForceGroups, reservedForceStatus, releaseForceGroups, groupTotals } from './forces.js';
import { fleetVessels } from './fleet-state.js';
import { surveyHungerBiosphereDomain, recordDomainChange, hungerBiosphereDomainView, planetaryAreaTolerance } from './hunger-biosphere.js';

// Explicit game units, NOT a total census of biological matter or a demographic forecast.
// Ecology excludes named operating grounds; people exclude all initial named-region residents.
// A geographic tract is resolved once. Native extraction, alien conversion,
// political tribute and consensual stewardship never reuse the same tract.
export const HUNGER_DOMAIN_SCALE = Object.freeze({ materialPerNativeKm2: 2000000, civicReservePerResident: .1, maximumFraction: .1, minimumAreaKm2: .001, inauguralAreaKm2: .1, harvestYield: .2, convertedYield: .6 });
export const HUNGER_DOMAIN_MODES = Object.freeze([
  { id:'harvest', name:'Strip the living landscape', description:'Break local resistance, consume this bounded tract and divide finite recovered substrate into 40% field tissue, 20% fuel, 20% cargo and 20% metabolic waste. Its human population is lost; its native surface becomes barren.', seedPerKm2:1.5, energy:8, attention:3 },
  { id:'convert', name:'Seed a consuming alien ecology', description:'Break local resistance and seed a supplied, finite conversion front. Native stock becomes 60% immobile alien tissue, 20% stored metabolic fuel and 20% waste. Human residents in the converted tract are assimilated; they are never counted as biomass.', seedPerKm2:2, energy:10, attention:4 },
  { id:'tribute', name:'Enforce limited Dominion tribute', description:'Establish a bounded coercive jurisdiction and collect one finite organic-goods contribution from its scenario civic reserve, divided equally between field administration and returned cargo. Human lives and native habitat remain; authority depends on continued supplied administration.', seedPerKm2:.1, energy:6, attention:3 },
  { id:'steward', name:'Negotiate a custodial compact', description:'Use a proven, paid public service to negotiate with authorities of this tract. Fund continuing stewardship while people, native habitat and independent governments remain. Custodians contribute only their finite scenario organic-goods reserve, divided equally between the field network and returned support cargo. This grants no native extraction rights.', seedPerKm2:.1, energy:6, attention:3 },
]);
const RESISTANCE = { europe:10, africa:7, asia:13, north_america:12, south_america:8, oceania:6, antarctica:3, ocean:5 };
const at=(s,id)=>s.sites.find(t=>t.id===id), definition=(s,id)=>earthDomainForState(s,id), mode=id=>HUNGER_DOMAIN_MODES.find(m=>m.id===id);
const jobs=s=>s.hungerDomains?.jobs||[], live=j=>['survey','foothold','working','returning'].includes(j.status);
const sustained=j=>j.frontCapital>0&&!['lost','abandoned'].includes(j.status);
const managed=j=>['tribute','steward'].includes(j.mode)&&j.affectedArea>0&&!['lost','abandoned','retracted'].includes(j.status);
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)), sum=xs=>xs.reduce((a,b)=>a+b,0), good=(message='')=>({ok:true,message}), bad=message=>({ok:false,message});
const EPS=1e-6;
export const HUNGER_DOMAIN_JOB_LIMIT=1024;
export const HUNGER_DOMAIN_BALANCE_PROFILE='mass-front-v042';
export const HUNGER_DOMAIN_ALLOCATION_PROFILE='allocated-front-v043';
export const HUNGER_DOMAIN_ALLOCATIONS=Object.freeze([
 Object.freeze({id:'balanced',name:'Balanced field body',digestion:.5,freight:.25,perimeter:.25}),
 Object.freeze({id:'feeding',name:'Feeding frontier',digestion:.7,freight:.2,perimeter:.1}),
 Object.freeze({id:'fortified',name:'Guarded freight line',digestion:.25,freight:.4,perimeter:.35}),
]);
const allocatedProfile=j=>j.balanceProfile===HUNGER_DOMAIN_ALLOCATION_PROFILE;
const allocation=id=>HUNGER_DOMAIN_ALLOCATIONS.find(x=>x.id===id)||HUNGER_DOMAIN_ALLOCATIONS[0];
const nativeForms=[...EARLY_FORMS,...LATE_CREATURES,HIDDEN_COMPOSITE_FORM];
const roleBound={processing:Math.max(...nativeForms.map(f=>(f.rate||0)/f.cost)),freight:Math.max(...nativeForms.map(f=>(f.transport||0)/f.cost))};
const activeClaimant=j=>allocatedProfile(j)&&live(j)&&j.status!=='returning';
const exportedMass=(s,j)=>sum(jobs(s).filter(activeClaimant).flatMap(x=>(x.supportClaims||[]).filter(r=>r.id===j.id).map(r=>r.kg)));
const donorCapacity=(s,j)=>Math.max(0,j.frontCapital*(allocatedProfile(j)?allocation(j.allocationId).digestion:1)-exportedMass(s,j));
function supportClaims(s,id){return jobs(s).filter(j=>j.domainId===id&&sustained(j)&&j.effective&&!hungerDomainsGatewayOccupationReason(s,j.siteId)).map(j=>({id:j.id,kg:donorCapacity(s,j)})).filter(r=>r.kg>EPS);}
function reservedRoles(s,j){
 const r=s.forces?.reservations?.find(r=>r.id===j.reservationId);if(!r)return {processing:0,freight:0,strength:0};
 return r.groupIds.reduce((v,id)=>{const g=s.forces.groups.find(g=>g.id===id),f=nativeForms.find(f=>f.id===g?.formId);if(!g||!f)return v;const n=g.capital.length*g.readiness,m=groupModifiers(g);v.processing+=(f.rate||0)*n*m.work;v.freight+=(f.transport||0)*n*m.work;v.strength+=(f.defense??(f.id==='warden'?2:0))*n*m.strength;return v;},{processing:0,freight:0,strength:0});
}

export const HUNGER_DOMAIN_ECONOMY=Object.freeze({ processingPerKgSecond:.04, transportPerKgSecond:.02, gatewayUpkeepPerKgSecond:.00002, fuelPerKgSecond:.00003, energyPerKg:.002, energyPerFuelKg:100, frontierSupportKgPerKm2:50000, perimeterSupportKgPerKm2:100000, resistancePerFrontKm:.2, recoveryYield:.6, maximumSupplySeconds:3600 });
const stockDensity=profile=>profile==='wet-organic-v042'?HUNGER_DOMAIN_SCALE.materialPerNativeKm2:1000;
export function hungerDomainStockDensity(s){return stockDensity(s.hungerDomains?.stockProfile??'wet-organic-v042');}
const massProfile=j=>[HUNGER_DOMAIN_BALANCE_PROFILE,HUNGER_DOMAIN_ALLOCATION_PROFILE].includes(j.balanceProfile);
const destructive=m=>['harvest','convert'].includes(m);
const emergencyReturning=j=>massProfile(j)&&j.status==='returning'&&j.retreat;
const transports=s=>s.hungerDomains?.transports||[];
const underway=r=>r.status==='travelling';
export function hungerDomainsTransportHeldMaterial(s){return sum(transports(s).filter(underway).map(r=>r.amount));}
export function hungerDomainsCurrentUpkeep(s,j){return emergencyReturning(j)?0:massProfile(j)?.03+Math.max(j.seedEstablished?j.frontCapital:j.seed,0)*HUNGER_DOMAIN_ECONOMY.gatewayUpkeepPerKgSecond:j.upkeep;}
export function hungerDomainsEconomy(s,j){
 const c=HUNGER_DOMAIN_ECONOMY,own=Math.max(0,j.seedEstablished?j.frontCapital:j.seed),exported=Math.min(own,exportedMass(s,j));
 const supporting=allocatedProfile(j)?sum((j.supportClaims||[]).map(r=>{const donor=jobs(s).find(x=>x.id===r.id);return donor&&sustained(donor)&&donor.effective&&!hungerDomainsGatewayOccupationReason(s,donor.siteId)&&activeClaimant(j)?Math.min(r.kg,donor.frontCapital*(allocatedProfile(donor)?allocation(donor.allocationId).digestion:1)):0;})):Math.min(j.supportFrontAtStart,sum(jobs(s).filter(x=>x.id!==j.id&&x.domainId===j.domainId&&sustained(x)&&x.effective&&!hungerDomainsGatewayOccupationReason(s,x.siteId)).map(x=>donorCapacity(s,x))));
 const a=allocation(j.allocationId),roles=allocatedProfile(j)?reservedRoles(s,j):{processing:0,freight:0,strength:0},activeMass=Math.max(0,own-exported+supporting);
 const digestionKg=allocatedProfile(j)?Math.max(0,own*a.digestion-exported)+supporting:activeMass,freightKg=allocatedProfile(j)?own*a.freight:activeMass,perimeterKg=allocatedProfile(j)?own*a.perimeter:activeMass;
 const processingKgPerSecond=digestionKg*c.processingPerKgSecond+roles.processing,transportKgPerSecond=Math.max(1,freightKg*c.transportPerKgSecond+roles.freight);
 const retainedAreaKm2=Math.max(0,(j.affectedArea||0)-(j.planetaryExport?.areaKm2||0)),heldAreaKm2=allocatedProfile(j)?Math.min(retainedAreaKm2,perimeterKg/c.perimeterSupportKgPerKm2):retainedAreaKm2;
 return {activeMass,digestionKg,freightKg,perimeterKg,exportedKg:exported,supportingKg:supporting,heldAreaKm2,allocation:allocatedProfile(j)?a:null,roleProcessing:roles.processing,roleFreight:roles.freight,roleStrength:roles.strength,processingKgPerSecond,transportKgPerSecond,gatewayEnergy:j.energy,fieldEnergy:massProfile(j)&&destructive(j.mode)?(allocatedProfile(j)?digestionKg:activeMass)*c.energyPerKg:0,fieldEnergyFromFuel:massProfile(j)&&destructive(j.mode)?(Math.min(j.remoteFuel,own*c.fuelPerKgSecond)+supporting*c.fuelPerKgSecond)*c.energyPerFuelKg:0,energy:massProfile(j)&&destructive(j.mode)?j.energy+(allocatedProfile(j)?digestionKg:activeMass)*c.energyPerKg:j.energy,fieldFuelKgPerSecond:destructive(j.mode)?j.frontCapital*c.fuelPerKgSecond:0,tissueEquivalentKm2:j.frontCapital/PLANETARY_SCALE.densityKgPerKm2,gatewayUpkeep:hungerDomainsCurrentUpkeep(s,j)};
}

/** New mass-front anatomy is actually placed inside its already affected tract.
 * This is a bounded projection of existing paid tissue/land receipts, not another
 * source of mass, an extra geographic claim, or legacy sparse-reach promotion. */
export function hungerDomainsPhysicalCoverage(s,api={},forecast={}){
 const densityKgPerKm2=PLANETARY_SCALE.densityKgPerKm2,fronts=[],upkeepBySite=new Map();
 for(const j of jobs(s)){
  if(!massProfile(j)||!destructive(j.mode)||!['completed','returned'].includes(j.status)||!j.seedEstablished||!j.effective||j.maintainedSeconds<120||!(j.frontCapital>0)||!(j.affectedArea>0))continue;
  const t=at(s,j.siteId),power=forecast.siteRates?.[j.siteId],r=s.hungerDomains?.domains?.[j.domainId];
  if(sourceReason(s,t)||t.owner==='mother'||mindContinuityControlReason(s,t)||api.authorityReason?.(s,t)||(t.owner||null)!==j.ownerAtStart||activeReason(s,j,api)||!r||!(j.materialConsumed>0)||j.remoteFuel+EPS<j.frontCapital*HUNGER_DOMAIN_ECONOMY.fuelPerKgSecond)continue;
  if(!upkeepBySite.has(t.id))upkeepBySite.set(t.id,hungerDomainsBiomassDemand(s,t));
  if((power?.maintenanceFactor||0)<.999||(power?.service||0)<.999||(power?.hungerDomainsUpkeep||0)+EPS<upkeepBySite.get(t.id))continue;
  const expectedMass=j.seed+j.materialConsumed*(j.mode==='harvest'?.4:.6)-(j.planetaryExport?.capitalKg||0),expectedSource=j.affectedArea*definition(s,j.domainId).nativeFraction*hungerDomainStockDensity(s);
  if(Math.abs(j.frontCapital-expectedMass)>Math.max(EPS,expectedMass*1e-9)||Math.abs(j.materialConsumed-expectedSource)>Math.max(EPS,expectedSource*1e-9))continue;
  if(r.consumedArea+r.convertedArea+EPS<j.affectedArea||r.initialStock+scaleReceipt(s,j.domainId).renewedKg-r.stock+EPS<j.materialConsumed)continue;
  fronts.push({id:j.id,domainId:j.domainId,siteId:j.siteId,areaKm2:Math.min(Math.max(0,j.affectedArea-(j.planetaryExport?.areaKm2||0)),j.frontCapital/densityKgPerKm2,allocatedProfile(j)?hungerDomainsEconomy(s,j).heldAreaKm2:Infinity),capitalKg:j.frontCapital});
 }
 return {densityKgPerKm2,fronts,areaKm2:sum(fronts.map(j=>j.areaKm2)),capitalKg:sum(fronts.map(j=>j.capitalKg))};
}
const frontDensity=(m,profile=HUNGER_DOMAIN_BALANCE_PROFILE)=>m?.id==='steward'?.001:m?.id==='tribute'?.1:profile==='legacy'?5:[HUNGER_DOMAIN_BALANCE_PROFILE,HUNGER_DOMAIN_ALLOCATION_PROFILE].includes(profile)?HUNGER_DOMAIN_ECONOMY.frontierSupportKgPerKm2:50;
const seedDensity=(m,profile)=>profile==='legacy'&&m.id==='harvest'?.002:profile==='legacy'&&m.id==='convert'?.003:m.seedPerKm2;
const provisionDensity=(m,profile)=>profile!== 'legacy'&&['harvest','convert'].includes(m.id)?.5:.00035;
const terminalPresent=(s,siteId,domainId)=>jobs(s).some(j=>j.siteId===siteId&&j.domainId===domainId&&(live(j)||sustained(j)));
function population(s,d){return earthDomainInitialPopulation(s,d.id);}
function budget(s,d,stockProfile=s.hungerDomains?.stockProfile??'wet-organic-v042'){const initialPopulation=population(s,d);return {initialPopulation,population:initialPopulation,residentsLost:0,initialStock:d.areaKm2*d.nativeFraction*stockDensity(stockProfile),stock:d.areaKm2*d.nativeFraction*stockDensity(stockProfile),initialCivicReserve:initialPopulation*HUNGER_DOMAIN_SCALE.civicReservePerResident,civicReserve:initialPopulation*HUNGER_DOMAIN_SCALE.civicReservePerResident,consumedArea:0,convertedArea:0,tributeArea:0,stewardArea:0,convertedCapital:0,frontCapital:0,materialWaste:0,surveyedAt:null};}
export function createHungerDomains(s){return {version:6,stockProfile:'wet-organic-v042',serial:0,lastTickAt:s.elapsed||0,transports:[],domains:Object.fromEntries(earthDomainsForState(s).map(d=>[d.id,budget(s,d,'wet-organic-v042')])),jobs:[],civicAid:[]};}
// Hinterland relief is a transfer from the same finite civic goods reserve.
// A source receipt is not delivered treasury money: the logistics owner carries
// its physical package, charges transport, and credits only an actual arrival.
export const HUNGER_DOMAIN_CIVIC_AID = Object.freeze({ maximumPackage:240, cooldownSeconds:180, materialPerIndustry:20, receiptLimit:1024 });
const aidRows=s=>s.hungerDomains?.civicAid||[];
const aidScale=(s,id)=>earthSiteOperationalBaseline(s,id)?.operationalScale||1;
const aidIndustryCapacity=(s,id)=>earthSiteForState(s,id)?.censusProfile==='earth-2040-v030'?40:HUNGER_DOMAIN_CIVIC_AID.materialPerIndustry;
function pendingCivicCommitment(s,d) {
  const reserve=s.hungerDomains?.domains[d.id]?.initialCivicReserve||0;
  return sum(jobs(s).filter(j=>j.domainId===d.id&&['tribute','steward'].includes(j.mode)).map(j=>Math.max(0,(live(j)&&j.status!=='returning'?j.targetArea:j.affectedArea)/d.areaKm2*reserve-j.tributeTaken-j.civicContribution)));
}
function aidSourceReason(s,p) {
  const approach=planetarySectorGatewayAccess(s,p.gatewaySiteId);if(!approach.ok)return approach.reason;
  const d=definition(s,p.domainId),t=at(s,p.gatewaySiteId),g=earthSiteForState(s,p.gatewaySiteId);
  if(!d||!d.terrestrial||!d.gatewaySiteIds.includes(p.gatewaySiteId)||g?.continent!==d.continent||!g.authorityIds?.length)return 'Choose a national gateway within this continental remainder.';
  if(!s.campaign?.factions?.[p.actorId]||t?.owner!==p.actorId||(s.campaign.act||1)<(t.act||1)||t.owned||t.ruined||!(t.health>0)||!(t.population>0)||!(t.industry>0)||t.administration==='rule'||daughterAt(s,t)||s.forces?.occupations?.some(o=>o.siteId===t.id))return 'Relief needs a surviving independent human gateway with working industry.';
  if(!(s.hungerDomains?.domains[d.id]?.population>0))return 'No surviving hinterland residents can authorize this relief.';
  return '';
}
export function quoteHungerDomainCivicAid(s,p={},api={}) {
  const reason=aidSourceReason(s,p);if(reason)return {...bad(reason),reason,maxAmount:0};
  if(!/^human-shipment-[1-9]\d*$/.test(p.shipmentId||'')||typeof p.coalitionId!=='string'||!p.coalitionId||!s.campaign?.factions?.[p.targetActorId])return {...bad('Name the exact coalition and physical shipment.'),reason:'Name the exact coalition and physical shipment.',maxAmount:0};
  if(!api.humanCoalitionAllies?.(s,p.actorId,p.targetActorId,{coalitionId:p.coalitionId,siteId:p.gatewaySiteId,purpose:'aid'}))return {...bad('The exact coalition has not authorized aid at this gateway.'),reason:'The exact coalition has not authorized aid at this gateway.',maxAmount:0};
  if(aidRows(s).some(r=>r.shipmentId===p.shipmentId))return {...bad('This shipment already withdrew its civic package.'),reason:'This shipment already withdrew its civic package.',maxAmount:0};
  if(aidRows(s).length>=HUNGER_DOMAIN_CIVIC_AID.receiptLimit)return {...bad('The finite civic relief record is full.'),reason:'The finite civic relief record is full.',maxAmount:0};
  const previous=aidRows(s).filter(r=>r.domainId===p.domainId).at(-1);
  if(previous&&s.elapsed-previous.at<HUNGER_DOMAIN_CIVIC_AID.cooldownSeconds)return {...bad('The hinterland transport schedule is still occupied by the previous relief package.'),reason:'The hinterland transport schedule is still occupied by the previous relief package.',maxAmount:0};
  const d=definition(s,p.domainId),r=s.hungerDomains.domains[p.domainId],t=at(s,p.gatewaySiteId);
  const maxAmount=Math.max(0,Math.min(HUNGER_DOMAIN_CIVIC_AID.maximumPackage*aidScale(s,t.id),t.industry*aidIndustryCapacity(s,t.id),r.civicReserve-pendingCivicCommitment(s,d)));
  const why=!Number.isFinite(p.amount)||p.amount<=0||p.amount>maxAmount+EPS?'The complete physical relief package exceeds the available civic reserve or gateway capacity.':'';
  return {ok:!why,message:why,reason:why,maxAmount};
}
export function debitHungerDomainCivicAid(s,p={},api={}) {
  const q=quoteHungerDomainCivicAid(s,p,api);if(!q.ok)return q;
  const receipt={id:`domain-aid-${aidRows(s).length+1}`,shipmentId:p.shipmentId,domainId:p.domainId,gatewaySiteId:p.gatewaySiteId,actorId:p.actorId,targetActorId:p.targetActorId,coalitionId:p.coalitionId,amount:p.amount,at:s.elapsed,returned:0,returnedAt:null};
  s.hungerDomains.domains[p.domainId].civicReserve-=p.amount;s.hungerDomains.civicAid.push(receipt);
  return {ok:true,receiptId:receipt.id,amount:p.amount};
}
export function returnHungerDomainCivicAid(s,p={}) {
  const r=aidRows(s).find(r=>r.id===p.receiptId&&r.shipmentId===p.shipmentId);
  if(!r||r.returnedAt!==null||!Number.isFinite(p.amount)||p.amount<=0||p.amount>r.amount+EPS)return bad('Return only the actual unspent package once to its original source.');
  const why=aidSourceReason(s,r);if(why)return bad(why);
  r.returned=p.amount;r.returnedAt=s.elapsed;s.hungerDomains.domains[r.domainId].civicReserve+=p.amount;
  return {ok:true,receiptId:r.id,amount:p.amount};
}

/** Run after both native sources and the physical logistics owner restore.
 * Every source debit has exactly one shipment, and vice versa. A missing convoy
 * cannot be turned into a treasury credit, refund or disappearing relief bill. */
export function validateHungerDomainCivicAidLinks(s) {
  const fail=()=>{throw new Error('Civic relief shipment accounting is malformed.');};
  const shipments=s.humanCoalitionLogistics?.shipments||[];
  for(const r of aidRows(s)){
    const matches=shipments.filter(j=>j.id===r.shipmentId);if(matches.length!==1)fail();
    const j=matches[0];
    if(j.fundingKind!=='hinterland'||j.fundingId!==r.id||j.fundingDomainId!==r.domainId||j.sourceId!==r.gatewaySiteId||j.actorId!==r.actorId||j.receivingActorId!==r.targetActorId||j.coalitionId!==r.coalitionId||j.startedAt!==r.at||Math.abs(j.cost-r.amount)>EPS||Math.abs(j.refund-r.returned)>EPS)fail();
    if(r.returnedAt!==null&&j.endedAt!==r.returnedAt)fail();
  }
  for(const j of shipments.filter(j=>j.fundingKind==='hinterland'))if(aidRows(s).filter(r=>r.shipmentId===j.id&&r.id===j.fundingId).length!==1)fail();
  return true;
}

/** A field expedition cannot also be its occupied gateway's local garrison.
 * Project proposed reservations without mutating forces or any material ledger.
 * Recovery deliberately uses sourceReason instead of this operating guard. */
// Only an individual synchronous view may reuse a gateway reading. Native work
// and commands always read fresh; projected exclusions remain separate keys.
const gatewayViewReads=new WeakMap();
function withGatewayViewRead(s,read){
 if(gatewayViewReads.has(s))return read();
 gatewayViewReads.set(s,new Map());try{return read();}finally{gatewayViewReads.delete(s);}
}
export function hungerDomainsGatewayOccupationReason(s,site,proposedGroupIds=[]){
 const cache=gatewayViewReads.get(s),t=typeof site==='string'?at(s,site):site;
 if(!cache||!t)return computeGatewayOccupationReason(s,t,proposedGroupIds);
 if(!cache.has(t))cache.set(t,new Map());const readings=cache.get(t),key=JSON.stringify([...new Set(proposedGroupIds)].sort());
 if(!readings.has(key))readings.set(key,computeGatewayOccupationReason(s,t,proposedGroupIds));return readings.get(key);
}
function computeGatewayOccupationReason(s,site,proposedGroupIds=[]){
 const t=typeof site==='string'?at(s,site):site;
 if(!t?.owned||t.administration!=='rule'||!s.forces?.occupations?.some(o=>o.siteId===t.id&&o.actorId==='player'))return '';
 const excluded=new Set(proposedGroupIds),projected=excluded.size?{...s,forces:{...s.forces,groups:s.forces.groups.filter(g=>!excluded.has(g.id))}}:s;
 const support=regionalOccupationSupport(projected,t,{actorId:'player'});
 return support.supplied?'':`Keep a supplied local garrison separate from the field expedition at this occupied gateway. ${support.reason||'The remaining ready, provisioned local defenders cannot support the occupation.'}`;
}
/** Suggest a visible expedition without silently committing the gateway's
 * garrison. Every candidate is checked against the native occupation owner. */
function suggestedExpedition(s,t,available,modeId='harvest'){
 const describe=g=>({id:g.id,name:nativeForms.find(f=>f.id===g.formId)?.name||g.formId,formId:g.formId,bodies:g.capital.length,readiness:g.readiness,capitalKg:sum(g.capital)}),nativeStrength=g=>{const f=nativeForms.find(f=>f.id===g.formId);return (f?.defense??(g.formId==='warden'?2:0))*g.capital.length*g.readiness*groupModifiers(g).strength;},specialist=g=>{const f=nativeForms.find(f=>f.id===g.formId);return Number(!!(f?.rate||f?.transport||g.formId==='envoy'));},stable=(a,b)=>a.id.localeCompare(b.id,'en',{numeric:true});
 const groupIds=[],initialReason=hungerDomainsGatewayOccupationReason(s,t),ordered=[...available].sort((a,b)=>(modeId==='steward'?Number(b.formId==='envoy')-Number(a.formId==='envoy'):0)||nativeStrength(b)-nativeStrength(a)||specialist(b)-specialist(a)||stable(a,b));
 if(!initialReason)for(const g of ordered)if(!hungerDomainsGatewayOccupationReason(s,t,[...groupIds,g.id]))groupIds.push(g.id);
 const occupied=t?.owned&&t.administration==='rule'&&s.forces?.occupations?.some(o=>o.siteId===t.id&&o.actorId==='player'),projected={...s,forces:{...s.forces,groups:(s.forces?.groups||[]).filter(g=>!groupIds.includes(g.id))}},guardIds=occupied?regionalOccupationSupport(projected,t,{actorId:'player'}).groupIds:[],guardedGroups=(s.forces?.groups||[]).filter(g=>guardIds.includes(g.id)).sort(stable).map(describe),expeditionGroups=groupIds.map(id=>describe(available.find(g=>g.id===id)));
 const selectionReason=initialReason||(!groupIds.length&&occupied&&available.length?'These ready bodies must keep guarding the occupied gateway. Prepare a separate supplied expedition before dispatching.':'');
 return {groupIds,expeditionGroups,guardedGroupIds:guardedGroups.map(g=>g.id),guardedGroups,selectionReason};
}
function sourceReason(s,t){
  if(!t?.owned||!t.discovered||t.ruined||!(t.health>0))return 'Keep a living, discovered root at the named gateway.';
  if(daughterAt(s,t)||t.owner==='sibling')return 'This gateway belongs to another mind.';
  if(t.owner&&s.campaign.factions[t.owner]&&t.administration!=='rule'&&!territorialAccess(s,t))return 'Restore the gateway’s actual local access agreement.';
  return '';
}
function marine(s,d,t){return !d.terrestrial||d.id==='antarctica'||d.continent!==earthSiteForState(s,t.id)?.continent;}
function marineAnatomy(s,t){return !!distributedBodyOperatingCount(s,t,'worldroot')&&(s.lifeWorld?.assets||[]).some(j=>j.siteId===t.id&&j.kind==='osmotic_lung'&&j.status==='active');}
function vessel(s,t,id=null){return fleetVessels(s,'player').find(v=>(!id||v.id===id)&&v.controllerId==='player'&&v.body.built&&!v.lostAt&&!v.body.voyage&&v.body.location===t.id&&!s.fleet?.orders?.some(o=>o.vesselId===v.id)&&!s.fleet?.convoys?.some(c=>c.vesselIds.includes(v.id))&&(id||!transports(s).some(r=>underway(r)&&r.vesselId===v.id)));}
function marineReason(s,d,t,vesselId=null,api={}){return marine(s,d,t)&&!api.hungerMarineAccess?.(s,t)?.passage&&!marineAnatomy(s,t)&&!vessel(s,t,vesselId)?'Ocean and cross-sea reach requires an actual maintained native marine passage, a built, idle player vessel at this gateway, or an active pressure-balanced lung and operating Continental worldroot together at this same gateway. Anatomy at another body does not provide this passage; completed anatomy must also be supplied and active. An atlas connection alone is not transport.':'';}
function serviceReason(s,t){
  if(t.administration==='rule')return 'An occupied gateway cannot negotiate a freely accepted custodial compact.';
  if(!s.discoveries?.includes('language'))return 'Learn to communicate with the independent custodians first.';
  const service=(s.hungerServices?.jobs||[]).some(j=>j.siteId===t.id&&j.status==='active'&&j.serviceSeconds>=120&&j.processed>j.released);
  return service?'':'Sustain an active, paid public environmental service at this gateway for 120 seconds before asking its partners to introduce a limited compact.';
}
export function hungerDomainsIdentityBoundaryReason(s,p={},api={}){
 if(!['harvest','convert'].includes(p.mode))return '';
 const d=definition(s,p.domainId),r=s.hungerDomains?.domains?.[p.domainId];if(!d||!r)return '';
 if((s.domainUnification?.jobs?.length||s.domainUnification?.tissues?.length)&&(!api.domainUnificationReserved||!api.domainUnificationPopulation))return 'The in-situ identity source owner must be connected before destructive work.';
 const reserved=api.domainUnificationReserved?.(s,d.id)||0,unified=api.domainUnificationPopulation?.(s,d.id)||0,j=jobs(s).find(j=>j.id===p.jobId);
 const remainingLoss=Math.max(0,Math.floor(r.initialPopulation*p.targetArea/d.areaKm2)-(j?.residentsLost||0));
 if(remainingLoss>r.population-reserved)return 'This destructive tract would consume residents reserved by an exact identity commitment.';
 const occupiedArea=sum(jobs(s).filter(j=>j.domainId===d.id&&j.id!==p.jobId).map(j=>live(j)&&j.status!=='returning'?j.targetArea:j.affectedArea))+p.targetArea;
 if(occupiedArea+Math.max(scaleArea(s,d.id),unified/50000)>d.areaKm2+EPS)return 'This destructive tract overlaps the paid habitat footprint of living unified tissue.';
 return '';
}
function activeReason(s,j,api={}){
  const coexistence=j.status!=='returning'&&api.coexistenceGuard?.(s,'life-hunger-domain-start',{siteId:j.siteId,domainId:j.domainId,mode:j.mode});if(coexistence)return coexistence;
  const t=at(s,j.siteId),d=definition(s,j.domainId),base=sourceReason(s,t);if(base)return base;
  if(j.status!=='returning'){const occupation=hungerDomainsGatewayOccupationReason(s,t);if(occupation)return occupation;const identity=hungerDomainsIdentityBoundaryReason(s,{domainId:j.domainId,mode:j.mode,targetArea:j.targetArea,jobId:j.id},api);if(identity)return identity;}
  if((t.owner||null)!==j.ownerAtStart)return 'The gateway’s original authority has changed.';
  const sea=marineReason(s,d,t,j.vesselId,api);if(sea)return sea;
  if(j.mode==='steward'&&j.status!=='returning'){const service=serviceReason(s,t);if(service)return service;}
  return '';
}
const scaleReceipt=(s,id)=>s.planetaryScale?.domains?.[id]||{withdrawnKg:0,renewedKg:0,populationDelta:0};
const scaleArea=(s,id)=>(s.planetaryScale?.districts||[]).filter(d=>d.domainId===id).reduce((n,d)=>n+d.targetAreaKm2,0);
function remainingArea(s,id){const d=definition(s,id);return Math.max(0,d.areaKm2-scaleArea(s,id)-planetaryTheaterDomainTotals(s,id).initialAreaKm2-sum(jobs(s).filter(j=>j.domainId===id).map(j=>live(j)&&j.status!=='returning'?j.targetArea:j.affectedArea)));}
function supportedFront(s,id){return sum(supportClaims(s,id).map(r=>r.kg));}
function maximumArea(s,d,m){return Math.min(d.areaKm2*.1,Math.max(.1,supportedFront(s,d.id)/frontDensity(m)));}
function quote(s,d,m,fraction,supportFrontAtStart=supportedFront(s,d.id),savedInitialFuel=undefined,balanceProfile=HUNGER_DOMAIN_ALLOCATION_PROFILE,allocationId='balanced'){
 if(balanceProfile===HUNGER_DOMAIN_ALLOCATION_PROFILE&&!destructive(m.id))balanceProfile=HUNGER_DOMAIN_BALANCE_PROFILE;
 const area=d.areaKm2*fraction,seed=180+area*seedDensity(m,balanceProfile),provision=150+area*provisionDensity(m,balanceProfile),initialFuel=savedInitialFuel??(destructive(m.id)?seed*.2:0),transportCapacity=Math.max(1,(balanceProfile===HUNGER_DOMAIN_ALLOCATION_PROFILE?seed*allocation(allocationId).freight:supportFrontAtStart+seed)*.02),sourceKg=area*d.nativeFraction*hungerDomainStockDensity(s),expectedCargo=m.id==='harvest'?sourceKg*.2:['tribute','steward'].includes(m.id)?area/d.areaKm2*population(s,d)*HUNGER_DOMAIN_SCALE.civicReservePerResident*.5:0;
 const modern=[HUNGER_DOMAIN_BALANCE_PROFILE,HUNGER_DOMAIN_ALLOCATION_PROFILE].includes(balanceProfile),allocated=balanceProfile===HUNGER_DOMAIN_ALLOCATION_PROFILE,retained=destructive(m.id)?sourceKg*(m.id==='harvest'?.4:.6):expectedCargo,returnCapacity=modern?Math.max(1,(seed+retained)*.02):transportCapacity;
 return {balanceProfile,...(allocated?{allocationId}:{}),targetArea:area,seed,provision,initialFuel,cost:seed+provision+initialFuel,supportFrontAtStart,transportCapacity,durations:{survey:90,foothold:120+fraction*1000,working:modern&&destructive(m.id)?Math.max(EPS,sourceKg):240+fraction*2400,returning:90+(allocated?expectedCargo:expectedCargo/returnCapacity)},energy:m.energy,attention:m.attention,upkeep:modern?.03+seed*HUNGER_DOMAIN_ECONOMY.gatewayUpkeepPerKgSecond:.03+Math.log2(1+area)*.008};
}
function fundingReserve(s,d,m,q,t){
 const survivalReserve=Math.max(120,t?.reserve||0),existingUpkeep=t?hungerDomainsBiomassDemand(s,t):0;
 if(!massProfile(q)||!destructive(m.id))return {survivalReserve,maintenanceReserve:Math.max(survivalReserve,existingUpkeep*900+120),fieldSupportEstimate:0};
 const c=HUNGER_DOMAIN_ECONOMY,source=q.targetArea*d.nativeFraction*hungerDomainStockDensity(s),retained=m.id==='harvest'?.4:.6,g=campaignGeography(s,t?.id,d.id,m.id);
 const fraction=allocatedProfile(q)?allocation(q.allocationId).digestion:1,idealWork=Math.log1p(source*retained*fraction/Math.max(EPS,q.seed*fraction+q.supportFrontAtStart))/(c.processingPerKgSecond*retained*fraction),workingSeconds=idealWork*2/g.phaseFactors.working,returnSeconds=(allocatedProfile(q)?90+(q.durations.returning-90)/Math.max(1,(q.seed+source*retained)*allocation(q.allocationId).freight*c.transportPerKgSecond):q.durations.returning)/g.phaseFactors.returning;
 const totalSeconds=q.durations.survey/g.phaseFactors.survey+q.durations.foothold/g.phaseFactors.foothold+workingSeconds+returnSeconds;
 const fieldSupportEstimate=(source*c.gatewayUpkeepPerKgSecond/c.processingPerKgSecond/fraction*2/g.phaseFactors.working+(q.seed+source*retained)*c.gatewayUpkeepPerKgSecond*returnSeconds+.03*totalSeconds)*g.upkeepFactor+existingUpkeep*totalSeconds;
 return {survivalReserve,maintenanceReserve:survivalReserve+fieldSupportEstimate,fieldSupportEstimate};
}
function fieldDefense(s,j){return massProfile(j)&&j.mode!=='steward'?Math.min(Math.sqrt(j.targetArea),Math.sqrt((allocatedProfile(j)?hungerDomainsEconomy(s,j).perimeterKg:hungerDomainsEconomy(s,j).activeMass)/(allocatedProfile(j)?HUNGER_DOMAIN_ECONOMY.perimeterSupportKgPerKm2:HUNGER_DOMAIN_ECONOMY.frontierSupportKgPerKm2)))*HUNGER_DOMAIN_ECONOMY.resistancePerFrontKm:0;}
function resistance(s,d,j){const settled=s.hungerDomains.domains[d.id];return RESISTANCE[d.id]*(1+j.targetArea/d.areaKm2*3+(settled.consumedArea+settled.convertedArea)/d.areaKm2)+(massProfile(j)?Math.sqrt(j.targetArea)*HUNGER_DOMAIN_ECONOMY.resistancePerFrontKm:0);}
function offerReason(s,d,m,t,fraction,groupIds,api={},allocationId='balanced'){
  if(s.planetaryTheaters)return 'The remaining ground is now assigned to the planetary invasion. Existing paid fronts can still be supplied, refitted or returned.';
  const coexistence=api.coexistenceGuard?.(s,'life-hunger-domain-start',{siteId:t?.id,domainId:d?.id,mode:m?.id});if(coexistence)return coexistence;
  if(s.ending||s.event)return 'Resolve the current moment before committing a continental expedition.';
  if(!d||!m)return 'Choose a known domain and a bounded purpose.';
  if((s.campaign?.act||1)<4||!s.discoveries?.includes('planetary_metabolism'))return 'Research The circulation of a living world in Patterns and reach Act IV before supporting continental fronts.';
  if(!d.gatewaySiteIds.includes(t?.id))return 'Choose one of this domain’s actual geographic gateways.';
  const source=sourceReason(s,t);if(source)return source;
  const occupation=hungerDomainsGatewayOccupationReason(s,t,Array.isArray(groupIds)?groupIds:[]);if(occupation)return occupation;
  const sea=marineReason(s,d,t,null,api);if(sea)return sea;
  if(!Number.isFinite(fraction)||fraction*d.areaKm2<.001-EPS||fraction>.1+Number.EPSILON*4)return 'Choose at least .001 km² and at most 10% of this domain.';
  if(fraction*d.areaKm2>maximumArea(s,d,m)+EPS)return 'This tract exceeds the reach of your maintained physical field network. Begin with at most .1 km², then reinvest actual consumed material in a larger front.';
  if(jobs(s).length>=HUNGER_DOMAIN_JOB_LIMIT)return 'The continental operation record is full.';
  const q=quote(s,d,m,fraction,undefined,undefined,undefined,allocationId);const identity=hungerDomainsIdentityBoundaryReason(s,{domainId:d.id,mode:m.id,targetArea:q.targetArea},api);if(identity)return identity;if(['tribute','steward'].includes(m.id)&&q.targetArea/d.areaKm2*s.hungerDomains.domains[d.id].initialCivicReserve>s.hungerDomains.domains[d.id].civicReserve-pendingCivicCommitment(s,d)+EPS)return 'This tract exceeds the uncommitted civic reserve after actual relief packages and earlier obligations.';if(q.targetArea>remainingArea(s,d.id)+EPS)return 'This tract exceeds the domain’s uncommitted remainder. Resolved tracts cannot be harvested or governed twice.';
  if(['harvest','convert'].includes(m.id)&&q.targetArea*d.nativeFraction*hungerDomainStockDensity(s)>livingPlanetDomainEffects(s,d.id).availableStock+EPS)return 'The proposed tract would cross the domain’s protected native-source floor. Reduce its area or explicitly revise that policy.';
  if(jobs(s).some(j=>live(j)&&j.domainId===d.id))return 'Finish or return the current expedition in this domain first.';
  if(m.id==='steward'){
    const sr=serviceReason(s,t);if(sr)return sr;
    if(s.hungerDomains.domains[d.id].residentsLost>0||s.hungerDomains.domains[d.id].consumedArea+s.hungerDomains.domains[d.id].convertedArea>0)return 'These custodians will not accept a new compact while this domain bears your destructive campaign.';
  }
  if(m.id==='tribute'&&population(s,d)===0)return 'This domain has no scenario civilian population or civic treasury to pay tribute.';
  const gs=groupsAvailable(s,'player',null,t.id).filter(g=>groupIds?.includes(g.id)&&g.readiness>=.35);
  if(!Array.isArray(groupIds)||!groupIds.length||new Set(groupIds).size!==groupIds.length||gs.length!==groupIds.length)return 'Reserve at least one distinct, available player group physically at this gateway with at least 35% readiness. Destructive fronts require enough combined military strength for the quoted resistance, not a fixed number or one mandatory role.';
  if(m.id==='steward'&&!gs.some(g=>g.formId==='envoy'))return 'A real envoy must accompany the negotiated compact.';
  if(m.id!=='steward'){
    // Use the real force engine's strength calculation, without mutating a quote.
    const temp={...s,forces:{...s.forces,reservations:[...(s.forces.reservations||[]),{id:'domain-quote',kind:'exploration',siteId:t.id,sourceId:t.id,actorId:'player',controllerId:'player',groupIds,initialCapital:0}]}};
    if(reservedForceStatus(temp,'domain-quote').strength+fieldDefense(s,{...q,mode:m.id,domainId:d.id,frontCapital:0,seedEstablished:false})<resistance(s,d,{...q,targetArea:q.targetArea}))return 'Commit enough actual military strength to overcome this tract’s visible local resistance.';
  }
  const sovereignty=api.hungerDomainSovereigntyReason?.(s,{domainId:d.id,siteId:t.id,mode:m.id,targetArea:q.targetArea})||'';if(sovereignty)return sovereignty;
  const funding=fundingReserve(s,d,m,q,t);if(destructive(m.id)&&t.biomass<q.cost+funding.maintenanceReserve)return `Keep ${Math.ceil(q.cost+funding.maintenanceReserve)} kg at the gateway: dispatch plus an estimated ${Math.ceil(funding.fieldSupportEstimate)} kg of proportional field support before cargo returns, and the survival reserve. Delay or damage can cost more.`;
  if(t.biomass<q.cost)return `Keep ${Math.ceil(q.cost)} local biomass at the gateway for the seed and its complete supply pack.`;
  const terminalSpace=terminalPresent(s,t.id,d.id)?0:8,spaceReason=api.frontierSpaceReason?.(s,t,terminalSpace)||'';
  return spaceReason?`${spaceReason} ${terminalSpace?`The first ${d.name} field terminal needs 8 free local body-space slots; grow supporting anatomy at this gateway before dispatch.`:'Restore this gateway’s local support.'}`:'';
}
export function hungerDomainsWork(s){return [...jobs(s).filter(live).map(j=>({id:j.id,siteId:j.siteId,energy:emergencyReturning(j)?0:hungerDomainsEconomy(s,j).gatewayEnergy,attention:emergencyReturning(j)?0:j.attention,duration:j.durations[j.status],progress:j.phaseProgress,name:`${definition(s,j.domainId).name}: ${j.status}`})),...transports(s).filter(underway).map(r=>({id:r.id,siteId:r.siteId,energy:2,attention:1,duration:r.duration,progress:r.progress,name:r.kind==='supply'?'Supply the exposed field front':'Return reclaimed field material'}))];}
export function hungerDomainsWorkReason(s,work,api={}){const shipment=transports(s).find(r=>r.id===work.id&&underway(r));if(shipment)return transportReason(s,shipment,api);const j=jobs(s).find(j=>j.id===work.id);if(!j||!live(j))return 'This continental leg is no longer active.';return activeReason(s,j,api)||reservedForceStatus(s,j.reservationId).reason||(j.status!=='returning'?api.hungerDomainSovereigntyReason?.(s,{domainId:j.domainId,siteId:j.siteId,mode:j.mode,targetArea:j.targetArea}):'')||'';}
export function hungerDomainsBiomassDemand(s,t){return sum(jobs(s).filter(j=>j.siteId===(t.id||t)&&(live(j)||sustained(j))&&!sourceReason(s,at(s,j.siteId))&&(at(s,j.siteId).owner||null)===j.ownerAtStart).map(j=>hungerDomainsCurrentUpkeep(s,j)*campaignGeography(s,j.siteId,j.domainId,j.mode).upkeepFactor));}
export function hungerDomainsServiceDemand(s,t){return sum(jobs(s).filter(j=>j.siteId===(t.id||t)&&managed(j)).map(j=>2+j.affectedArea/1000000));}
export function hungerDomainsSpaceReserved(s,t){return new Set(jobs(s).filter(j=>j.siteId===(t.id||t)&&(live(j)||sustained(j))).map(j=>j.domainId)).size*8;}
export function hungerDomainsVesselBusy(s,id){return jobs(s).some(j=>live(j)&&j.vesselId===id)||transports(s).some(r=>underway(r)&&r.vesselId===id);}
export function hungerDomainsHeldMaterial(s){return sum(jobs(s).filter(j=>!['lost','abandoned'].includes(j.status)).map(j=>j.supplies+j.cargo+j.remoteFuel+j.frontCapital))+hungerDomainsTransportHeldMaterial(s);}
function phase(s,j,status){j.status=status;j.phaseProgress=0;j.phaseStartedAt=s.elapsed;}
function returning(s,j,retreat){if(massProfile(j))j.durations.returning=90+(allocatedProfile(j)?j.cargo:j.cargo/Math.max(1,(j.seedEstablished?j.frontCapital:j.seed)*HUNGER_DOMAIN_ECONOMY.transportPerKgSecond));j.retreat=retreat;phase(s,j,'returning');j.reason=retreat?'Returning with only physically remaining supplies and cargo. Previous losses and affected area remain.':'';}
function lose(s,j,reason){j.suppliesLost+=j.supplies;j.cargoLost+=j.cargo;s.stats.lost+=j.supplies+j.cargo+j.remoteFuel+j.frontCapital+(!j.seedEstablished?j.seed:0);j.supplies=0;j.cargo=0;j.fuelLost+=j.remoteFuel;j.remoteFuel=0;j.status='lost';j.endedAt=s.elapsed;j.reason=reason;j.effective=false;releaseForceGroups(s,j.reservationId);}
export function hungerDomainsLostSite(s,siteId){for(const j of jobs(s).filter(j=>j.siteId===siteId&&(live(j)||sustained(j)))){if(live(j))lose(s,j,'The original gateway was lost. Remote stores cannot be teleported into another reserve.');else {j.effective=false;j.reason='The original supporting gateway was lost.';}}}
function transportReason(s,r,api={}){
 const j=jobs(s).find(j=>j.id===r.jobId),t=at(s,r.siteId),d=definition(s,r.domainId);
 if(!j||!d)return 'The exact field source is unavailable.';
 const reason=sourceReason(s,t);if(reason)return reason;
 if((t.owner||null)!==r.ownerAtStart)return 'The original supply gateway changed authority.';
 if(r.kind==='supply'&&!sustained(j))return 'The receiving field front no longer exists.';
 return marineReason(s,d,t,r.vesselId,api);
}
export function hungerDomainsTransportQuote(s,p={},api={}){
 const j=jobs(s).find(j=>j.id===p.id),kind=p.kind||'supply';
 if(!j||!['supply','retract'].includes(kind))return bad('Choose a recorded front and a supply or retraction journey.');
 if(!sustained(j)||kind==='retract'&&!['completed','returned'].includes(j.status))return bad('Return the expedition before retracting its established front; paid fuel can reach an established front while it is working.');
 if(kind==='retract'&&exportedMass(s,j)>EPS)return bad('Finish the expedition using this front’s promised digestion tissue before dismantling it.');
 if(transports(s).some(r=>r.jobId===j.id&&underway(r)))return bad('This front already has a physical shipment underway.');
 if(transports(s).length>=HUNGER_DOMAIN_JOB_LIMIT*4)return bad('The bounded field shipment record is full.');
 const t=at(s,j.siteId),d=definition(s,j.domainId),why=sourceReason(s,t)||((t.owner||null)!==j.ownerAtStart?'The original gateway changed authority.':'')||marineReason(s,d,t,null,api);if(why)return bad(why);
 const economy=hungerDomainsEconomy(s,j),maximum=Math.max(0,economy.fieldFuelKgPerSecond*HUNGER_DOMAIN_ECONOMY.maximumSupplySeconds+(live(j)?j.provision*.5:0)-j.remoteFuel),frontKg=kind==='retract'?j.frontCapital:0,fuelKg=kind==='retract'?j.remoteFuel:0;
 if(kind==='supply'&&!destructive(j.mode))return bad('This administration has no destructive field-fuel reserve.');
 const raw=kind==='supply'?(p.amount??maximum):frontKg*HUNGER_DOMAIN_ECONOMY.recoveryYield+fuelKg;
 if(!Number.isFinite(raw)||raw<=0||raw>1e15||kind==='supply'&&raw>maximum+EPS)return bad('Supply only the finite missing field-fuel reserve, at most one hour of the current body’s metabolism plus a live expedition’s return pack.');
 const fee=kind==='supply'?2+raw*.005:Math.min(raw,2+raw*.005),amount=kind==='supply'?raw:raw-fee,waste=kind==='retract'?frontKg*(1-HUNGER_DOMAIN_ECONOMY.recoveryYield)+fee:0;
 if(kind==='supply'&&t.biomass-raw-fee<Math.max(120,t.reserve||0)-EPS)return bad('Keep the gateway’s survival reserve after paying for the actual fuel cargo and freight.');
 if(!(amount>0))return bad('The remaining tissue cannot pay for a recoverable return shipment.');
 const capacity=economy.transportKgPerSecond,v=marine(s,d,t)&&!api.hungerMarineAccess?.(s,t)?.passage&&!marineAnatomy(s,t)?vessel(s,t):null;
 return {ok:true,message:'',kind,jobId:j.id,siteId:j.siteId,domainId:j.domainId,ownerAtStart:j.ownerAtStart,vesselId:v?.id||null,amount,frontKg,fuelKg,waste,fee,capacity,duration:90+amount/capacity,cost:kind==='supply'?amount+fee:0,maximum};
}
function dispatchTransport(s,p,api){
 const q=hungerDomainsTransportQuote(s,p,api);if(!q.ok)return q;
 const j=jobs(s).find(j=>j.id===q.jobId),t=at(s,j.siteId),r={id:`domain-transport-${transports(s).length+1}`,kind:q.kind,jobId:j.id,siteId:q.siteId,domainId:q.domainId,ownerAtStart:q.ownerAtStart,vesselId:q.vesselId,amount:q.amount,frontKg:q.frontKg,fuelKg:q.fuelKg,waste:q.waste,fee:q.fee,capacity:q.capacity,duration:q.duration,progress:0,status:'travelling',startedAt:s.elapsed,endedAt:null,reason:''};
 if(q.kind==='supply'){t.biomass-=q.cost;s.stats.spent+=q.fee;}else {j.frontCapital=0;j.remoteFuel=0;s.hungerDomains.domains[j.domainId].frontCapital-=q.frontKg;j.status='retracted';j.effective=false;j.maintainedSeconds=0;j.reason='The field body was dismantled. Its recoverable material is travelling home; earlier habitat and population losses remain.';s.stats.lost+=q.waste;}
 s.hungerDomains.transports.push(r);return good(q.kind==='supply'?'The paid fuel shipment is travelling. No fuel arrives before its physical journey finishes.':'The field body is dismantled. Surviving material must finish the return journey before it is spendable.');
}
function tickTransports(s,f,dt,api){
 for(const r of transports(s).filter(underway)){
  const t=at(s,r.siteId),j=jobs(s).find(j=>j.id===r.jobId),reason=transportReason(s,r,api);
  if(!t?.owned||t.ruined||!(t.health>0)||(t.owner||null)!==r.ownerAtStart||r.kind==='supply'&&!sustained(j)){r.status='lost';r.endedAt=s.elapsed;r.reason='The actual gateway or receiving field front was lost in transit.';s.stats.lost+=r.amount;continue;}
  const power=f.siteRates?.[r.siteId],rate=clamp(f.hungerDomainsRates?.[r.id]?.rate||0);
  r.reason=reason||((power?.maintenanceFactor||0)<.999||(power?.service||0)<.999?'Restore the gateway’s operating power and service for this physical shipment.':!rate?'Allocate actual work energy and attention to this shipment.':'');if(r.reason)continue;
  const freightFactor=allocatedProfile(j)&&r.kind==='supply'?Math.min(1,hungerDomainsEconomy(s,j).transportKgPerSecond/(j.status==='returning'?2:1)/r.capacity):1;
  r.progress=Math.min(r.duration,r.progress+Math.min(dt,Math.max(0,s.elapsed-r.startedAt))*rate*freightFactor*campaignGeography(s,r.siteId,r.domainId,j.mode).phaseFactors.returning);
  if(r.progress+EPS<r.duration)continue;r.progress=r.duration;r.status='delivered';r.endedAt=s.elapsed;
  if(r.kind==='supply')j.remoteFuel+=r.amount;else {t.biomass+=r.amount;s.stats.recovered+=r.amount;}
 }
}
/** Exact side-effect-free start quote shared by command views and campaign orders. */
/** Read-only simultaneous prerequisites, using the same native owners and thresholds.
 * This explains later blockers without bypassing the authoritative first rejection. */
export function hungerDomainsPrerequisites(s,p={},api={}){
 const d=definition(s,p.domainId),m=mode(p.mode),t=at(s,p.siteId||s.selectedSite),out=[];
 const add=(id,label,met,navigation={})=>out.push({id,label,met:!!met,navigation});
 if(!s.hungerDomains){add('ledger','The continental operation ledger is unavailable.',false);return out;}
 if(!d||!m||!t){add('selection','Choose a known domain, purpose and geographic gateway.',false);return out;}
 const nav={tab:'operations',section:'continental-fronts',siteId:t.id},body={tab:'body',siteId:t.id},ids=Array.isArray(p.groupIds)?p.groupIds:[];
 const raw=p.fraction??((p.areaKm2??.1)/d.areaKm2), fraction=Number.isFinite(raw)&&raw<=.1+Number.EPSILON*4?Math.min(.1,raw):raw;
 if(destructive(m.id))add('regional-owner','No regional anatomy or moved civilian cohorts already occupy this remainder.',!((scaleReceipt(s,d.id).withdrawnKg||0)>0||(scaleReceipt(s,d.id).populationDelta||0)!==0||scaleArea(s,d.id)>0),nav);
 add('allocation','Choose a known field-body allocation.',!p.allocationId||HUNGER_DOMAIN_ALLOCATIONS.some(a=>a.id===p.allocationId),nav);
 add('planetary-owner','Earlier continental tracts remain available before the planetary invasion takes over this ground.',!s.planetaryTheaters,nav);
 add('moment','Resolve the current moment before committing.',!s.ending&&!s.event);
 add('research','Act IV and The circulation of a living world researched.',(s.campaign?.act||1)>=4&&s.discoveries?.includes('planetary_metabolism'),{tab:'discoveries',key:'research:planetary_metabolism'});
 add('gateway',`Use a geographic gateway: ${d.gatewaySiteIds.map(id=>at(s,id)?.discovered?at(s,id).name:'an unreported gateway').join(', ')}.`,d.gatewaySiteIds.includes(t.id),{tab:'map',siteId:t.id});
 const source=sourceReason(s,t);add('command',source||`Living root at ${t.name} under your command and actual access rights.`,!source,{tab:'map',siteId:t.id});
 const occupation=hungerDomainsGatewayOccupationReason(s,t,ids);add('garrison',occupation||'Any occupied gateway retains its own supplied garrison after this expedition leaves.',!occupation,nav);
 const sea=marineReason(s,d,t,null,api);if(marine(s,d,t))add('passage',sea||`Actual marine passage is available at ${t.name}; it must remain supplied.`,!sea,{tab:'horizons',section:'marine-transport',siteId:t.id});
 const gs=groupsAvailable(s,'player',null,t.id).filter(g=>ids.includes(g.id)&&g.readiness>=.35),valid=ids.length>0&&new Set(ids).size===ids.length&&gs.length===ids.length;
 add('groups',`At least one distinct, available local group with 35% readiness or more. Selected: ${ids.length}; ready and present: ${gs.length}. No single combat role or fixed body count is mandatory.`,valid,{tab:'operations',section:'regional-operations',siteId:t.id});
 if(m.id==='steward'){add('envoy','An actual Envoy accompanies a custodial compact.',gs.some(g=>g.formId==='envoy'),{tab:'map',key:'creature:envoy',siteId:t.id});const sr=serviceReason(s,t);add('service',sr||'Paid public environmental service has supplied this gateway for 120 seconds.',!sr,nav);const r=s.hungerDomains?.domains[d.id];add('custodians','No prior destructive campaign prevents the independent compact.',!(r?.residentsLost>0||r?.consumedArea+r?.convertedArea>0),nav);}
 add('record-space','The continental operation record has room for this expedition.',jobs(s).length<HUNGER_DOMAIN_JOB_LIMIT,nav);
 add('available-domain','Finish or return an already active expedition in this domain.',!jobs(s).some(j=>live(j)&&j.domainId===d.id),nav);
 const shape=Number.isFinite(fraction)&&fraction*d.areaKm2>=.001-EPS&&fraction<=.1+Number.EPSILON*4;add('tract','Choose at least 0.001 km² and at most 10% of this domain.',shape,nav);if(!shape)return out;
 const q=quote(s,d,m,fraction,undefined,undefined,undefined,p.allocationId||'balanced'),funding=fundingReserve(s,d,m,q,t),fmt=v=>Number(v).toLocaleString('en-US',{maximumFractionDigits:3});
 add('reach',`Maintained field reach allows up to ${fmt(maximumArea(s,d,m))} km² now; this tract is ${fmt(q.targetArea)} km².`,q.targetArea<=maximumArea(s,d,m)+EPS,nav);
 add('remainder','This tract fits within the uncommitted regional remainder.',q.targetArea<=remainingArea(s,d.id)+EPS,nav);
 if(destructive(m.id))add('native-floor','This tract stays above the current protected native-source floor.',q.targetArea*d.nativeFraction*hungerDomainStockDensity(s)<=livingPlanetDomainEffects(s,d.id).availableStock+EPS,nav);
 const identity=hungerDomainsIdentityBoundaryReason(s,{domainId:d.id,mode:m.id,targetArea:q.targetArea},api);add('identity',identity||'Existing people and identity commitments permit this exact outcome.',!identity,nav);
 const coexistence=api.coexistenceGuard?.(s,'life-hunger-domain-start',{siteId:t.id,domainId:d.id,mode:m.id})||'';if(coexistence)add('commitments',coexistence,false,nav);
 if(m.id!=='steward'){
  const temp={...s,forces:{...s.forces,reservations:[...(s.forces.reservations||[]),{id:'domain-prerequisite-quote',kind:'exploration',siteId:t.id,sourceId:t.id,actorId:'player',controllerId:'player',groupIds:gs.map(g=>g.id),initialCapital:0}]}},strength=reservedForceStatus(temp,'domain-prerequisite-quote').strength+fieldDefense(s,{...q,mode:m.id,domainId:d.id,frontCapital:0,seedEstablished:false}),needed=resistance(s,d,q);
  add('strength',`${fmt(strength)} selected military strength / ${fmt(needed)} required against this tract's modeled resistance. Add ready military bodies; gatherers and carriers are useful support, not mandatory combat roles.`,strength>=needed,{tab:'operations',section:'regional-operations',siteId:t.id});
 }
 if(['tribute','steward'].includes(m.id)){const r=s.hungerDomains.domains[d.id];add('civic-reserve','The tract fits the uncommitted civic reserve after actual relief and earlier obligations.',q.targetArea/d.areaKm2*r.initialCivicReserve<=r.civicReserve-pendingCivicCommitment(s,d)+EPS,nav);}
 if(m.id==='tribute')add('population','A living civilian population and civic treasury remain to pay tribute.',population(s,d)>0,nav);
 const sovereignty=api.hungerDomainSovereigntyReason?.(s,{domainId:d.id,siteId:t.id,mode:m.id,targetArea:q.targetArea})||'';add('authority',sovereignty||'The exact local authority and campaign-purpose requirements are met.',!sovereignty,nav);
 const required=q.cost+(destructive(m.id)?funding.maintenanceReserve:0);add('funding',`${fmt(required)} kg at ${t.name}: ${fmt(q.cost)} kg dispatch${destructive(m.id)?`, ${fmt(funding.fieldSupportEstimate)} kg estimated field support, and ${fmt(funding.survivalReserve)} kg kept as the survival floor (at least 120 kg, otherwise your Keep food setting)`:''}. ${fmt(t.biomass)} kg stored.`,t.biomass>=required,{tab:'map',section:'territory-supply',siteId:t.id});
 const slots=terminalPresent(s,t.id,d.id)?0:8,space=api.frontierSpaceReason?.(s,t,slots)||'';add('space',space||`${slots} additional local body-space slots needed for the field terminal.`,!space,body);
 return out;
}
export function hungerDomainsQuote(s,p={},api={}) {
  if(!s.hungerDomains)return bad('The continental operation ledger is unavailable.');
  if(['harvest','convert'].includes(p.mode)&&((scaleReceipt(s,p.domainId).withdrawnKg||0)>0||(scaleReceipt(s,p.domainId).populationDelta||0)!==0||scaleArea(s,p.domainId)>0))return bad('Regional anatomy and moved civilian cohorts occupy this remainder. Use the regional approach instead of a second destructive tract ledger.');
  const d=definition(s,p.domainId),m=mode(p.mode),t=at(s,p.siteId||s.selectedSite),rawFraction=p.fraction??((p.areaKm2??.1)/(d?.areaKm2||1)),fraction=rawFraction<=.1+Number.EPSILON*4?Math.min(.1,rawFraction):rawFraction;
  const why=offerReason(s,d,m,t,fraction,p.groupIds,api,p.allocationId||'balanced');if(why)return bad(why);
  if(p.allocationId&&!HUNGER_DOMAIN_ALLOCATIONS.some(a=>a.id===p.allocationId))return bad('Choose a known field-body allocation.');
  const q=quote(s,d,m,fraction,undefined,undefined,undefined,p.allocationId||'balanced');return {...good(),...q,...fundingReserve(s,d,m,q,t),geography:campaignGeography(s,t.id,d.id,m.id),fraction,siteId:t.id,domainId:d.id,mode:m.id,groupIds:[...p.groupIds]};
}
export function hungerDomainsAllocationQuote(s,p={},api={}){
 const j=jobs(s).find(j=>j.id===p.id),next=HUNGER_DOMAIN_ALLOCATIONS.find(a=>a.id===p.allocationId);
 if(!j||!allocatedProfile(j)||!next)return bad('Choose a current field body and a known allocation.');
 if(!j.seedEstablished||!['working','completed','returned'].includes(j.status)||!sustained(j))return bad('Reshape an established field body before its return, or after the expedition arrives.');
 if(j.allocationId===next.id)return bad('This field body already uses that allocation.');
 if((j.allocationChanges||[]).length>=64)return bad('This field body has reached its bounded refit record.');
 const reason=activeReason(s,j,api);if(reason)return bad(reason);
 if(exportedMass(s,j)>j.frontCapital*next.digestion+EPS)return bad('Finish the supported expedition before reallocating tissue promised to its digestion.');
 const prior=allocation(j.allocationId),movedKg=j.frontCapital*(Math.abs(prior.digestion-next.digestion)+Math.abs(prior.freight-next.freight)+Math.abs(prior.perimeter-next.perimeter))*.5,cost=movedKg*.01;
 const projected=hungerDomainsEconomy(s,{...j,allocationId:next.id});
 return {ok:j.remoteFuel+EPS>=cost,message:j.remoteFuel+EPS>=cost?'':`Deliver ${Math.ceil(cost-j.remoteFuel)} more kg of physical field fuel before reshaping this body.`,allocationId:next.id,cost,movedKg,projected};
}
/** The retreat travels on the expedition's already paid return pack. Any
 * shortfall burns real cargo or field fuel, never gateway credit or seed. */
export function hungerDomainsReturnQuote(s,p={},api={}){
 const j=jobs(s).find(j=>j.id===p.id);if(!j||!live(j))return bad('Choose an expedition that has not yet returned.');
 const reason=activeReason(s,{...j,status:'returning'},api)||reservedForceStatus(s,j.reservationId).reason;if(reason)return bad(reason);
 const duration=j.status==='returning'?j.durations.returning:massProfile(j)?90+(allocatedProfile(j)?j.cargo:j.cargo/Math.max(1,(j.seedEstablished?j.frontCapital:j.seed)*HUNGER_DOMAIN_ECONOMY.transportPerKgSecond)):j.durations.returning,remaining=Math.max(0,duration-(j.status==='returning'?j.returnProgress:0));
 const sharedFreight=1+transports(s).filter(r=>r.jobId===j.id&&underway(r)).length,travelWork=allocatedProfile(j)?Math.max(0,90-(j.status==='returning'?j.returnProgress:0)):remaining,travelSeconds=(allocatedProfile(j)?travelWork+(remaining-travelWork)*sharedFreight/hungerDomainsEconomy(s,j).transportKgPerSecond:remaining)/campaignGeography(s,j.siteId,j.domainId,j.mode).phaseFactors.returning/(massProfile(j)?.5:1),requiredSupplies=j.provision*.5*remaining/duration;
 const fieldFuel=destructive(j.mode)?j.frontCapital*HUNGER_DOMAIN_ECONOMY.fuelPerKgSecond*travelSeconds:0,availableFuel=j.seedEstablished?Math.max(0,j.remoteFuel-fieldFuel):0,availableSupplies=j.supplies+j.cargo+availableFuel;
 const missingFuel=Math.max(0,requiredSupplies-j.supplies-j.cargo)+fieldFuel-j.remoteFuel,shortfall=Math.max(0,requiredSupplies-availableSupplies);
 const message=massProfile(j)&&shortfall>EPS?`The return needs ${requiredSupplies.toFixed(1)} kg of carried provisions, cargo or surviving field fuel. Send at least ${Math.ceil(Math.max(shortfall,missingFuel))} kg of paid field fuel to this established front, then return; the shipment must arrive first.`:'';
 return {ok:!message,message,travelSeconds,requiredSupplies,availableSupplies,carriedProvisions:j.supplies,missingFuel:Math.max(0,missingFuel),emergency:massProfile(j)};
}
function spendReturnSupplies(s,j,amount){
 const pack=Math.min(j.supplies,amount);j.supplies=Math.max(0,j.supplies-pack);j.suppliesSpent+=pack;amount-=pack;
 const cargo=Math.min(j.cargo,amount);j.cargo=Math.max(0,j.cargo-cargo);j.cargoLost+=cargo;s.stats.lost+=cargo;amount-=cargo;
 const fuel=Math.min(j.remoteFuel,amount);j.remoteFuel=Math.max(0,j.remoteFuel-fuel);j.fuelSpent+=fuel;
}
export function hungerDomainsAction(s,action,p={},api={}){
  if(!action.startsWith('life-hunger-domain-'))return null;
  if(!s.hungerDomains)return bad('The continental operation ledger is unavailable.');
  if(s.event||s.ending)return bad('Resolve the current moment before changing this campaign.');
  if(action==='life-hunger-domain-start'){
    const d=definition(s,p.domainId),m=mode(p.mode),t=at(s,p.siteId||s.selectedSite),rawFraction=p.fraction??((p.areaKm2??.1)/(d?.areaKm2||1)),fraction=rawFraction<=.1+Number.EPSILON*4?Math.min(.1,rawFraction):rawFraction;
    const offer=hungerDomainsQuote(s,p,api);if(!offer.ok)return offer;
    if(['harvest','convert'].includes(m.id)&&population(s,d)>0&&p.confirm!==true)return bad('Confirm this destructive campaign: inhabitants in its actually affected tract will be killed, and native habitat will be permanently destroyed.');
    const id=`hunger-domain-${s.hungerDomains.serial+1}`,q=quote(s,d,m,fraction,undefined,undefined,undefined,p.allocationId||'balanced'),claim=reserveForceGroups(s,{kind:'exploration',jobId:id,siteId:t.id,groupIds:p.groupIds});if(!claim.ok)return claim;
    const status=reservedForceStatus(s,claim.reservationId);t.biomass-=q.cost;s.stats.spent+=q.cost;
    const j={id,domainId:d.id,mode:m.id,siteId:t.id,ownerAtStart:t.owner||null,vesselId:marine(s,d,t)&&!api.hungerMarineAccess?.(s,t)?.passage&&!marineAnatomy(s,t)?vessel(s,t)?.id||null:null,groupIds:[...p.groupIds],reservationId:claim.reservationId,initialCapital:status.capital,initialBodies:status.bodies,fraction,...q,...(allocatedProfile(q)?{initialAllocationId:q.allocationId,supportClaims:supportClaims(s,d.id),allocationChanges:[],returnSeconds:0}:{}),status:'survey',phaseProgress:0,phaseStartedAt:s.elapsed,startedAt:s.elapsed,endedAt:null,surveyProgress:0,footholdProgress:0,workProgress:0,returnProgress:0,supplies:q.provision,suppliesSpent:0,suppliesLost:0,suppliesRefunded:0,cargo:0,cargoDelivered:0,cargoLost:0,materialConsumed:0,materialWaste:0,convertedCapital:0,frontCapital:0,remoteFuel:q.initialFuel,fuelSpent:0,fuelLost:0,seedEstablished:false,seedRefunded:0,fuelRefunded:0,tributeTaken:0,civicContribution:0,affectedArea:0,residentsLost:0,bodyLoss:0,bodySupplyLoss:0,paidUpkeep:0,maintainedSeconds:0,effective:false,agreementAt:null,retreat:false,reason:''};
    s.hungerDomains.serial++;s.hungerDomains.jobs.push(j);api.note?.(s,`${d.name}: ${m.name}. ${Math.round(q.targetArea).toLocaleString('en-US')} km² committed, ${Math.ceil(q.cost)} biomass paid at ${t.name}; ${p.groupIds.length} real force groups remain reserved through survey, foothold, field work and return.`,'story');return good('The bounded expedition is funded. No land, people or remote stock has changed yet.');
  }
  const j=jobs(s).find(j=>j.id===p.id);if(!j)return bad('Choose a recorded continental operation.');
  if(action==='life-hunger-domain-allocate'){const q=hungerDomainsAllocationQuote(s,p,api);if(!q.ok)return q;const from=j.allocationId;j.remoteFuel-=q.cost;j.fuelSpent+=q.cost;j.allocationId=q.allocationId;j.allocationChanges.push({from,to:j.allocationId,at:s.elapsed,frontKg:j.frontCapital,cost:q.cost});j.effective=false;j.maintainedSeconds=0;return good('The same field tissue was reshaped using its actual stored fuel. Force reservations and source losses are unchanged.');}
  if(action==='life-hunger-domain-refuel')return dispatchTransport(s,{...p,kind:'supply'},api);
  if(action==='life-hunger-domain-retract')return dispatchTransport(s,{...p,kind:'retract'},api);
  if(action==='life-hunger-domain-return'){
    if(!live(j)||j.status==='returning'&&(!massProfile(j)||j.retreat))return bad('This operation is already returning or has ended.');
    const q=hungerDomainsReturnQuote(s,p,api);if(!q.ok)return q;
    if(j.status==='returning')j.retreat=true;else returning(s,j,true);
    if(massProfile(j)){j.effective=false;j.maintainedSeconds=0;j.reason='Returning at half speed on the finite carried pack. Any shortage burns actual cargo or field fuel; the exposed field network is not maintained.';}
    return good(massProfile(j)?j.reason:'The supplied return leg begins. It does not refund delivered work or restore destroyed habitat.');
  }
  if(action==='life-hunger-domain-abandon'){
    if(exportedMass(s,j)>EPS)return bad('Return the expedition using this front’s promised tissue before relinquishing it.');
    if(!sustained(j)||live(j))return bad('Return the expedition before relinquishing an established administration.');
    if(transports(s).some(r=>r.jobId===j.id&&underway(r)))return bad('Finish the actual shipment before relinquishing this receiving field network.');
    s.stats.lost+=j.frontCapital+j.remoteFuel;j.status='abandoned';j.effective=false;j.reason='The field commitment was relinquished. Earlier inhabitants, material transfers and ecological changes remain in the record; no material is refunded.';return good(j.reason);
  }
  return bad('Choose a continental expedition action.');
}
// Domain resistance is an explicit scenario front, not an invented global army.
// Real reserved bodies lose readiness and embodied capital. No defender groups
// or national treasuries are minted. A weak front can stall and must return.
function resistanceClash(s,j,dt){
  const status=reservedForceStatus(s,j.reservationId),defense=resistance(s,definition(s,j.domainId),j),attack=status.strength+fieldDefense(s,j);
  let pressure=dt*.0008*defense/Math.max(1,attack)*Math.sqrt(Math.max(1,status.bodies));
  for(const id of j.groupIds){const g=s.forces.groups.find(g=>g.id===id);if(!g)continue;
    while(pressure>0&&g.capital.length){const used=Math.min(pressure,Math.max(.001,g.readiness-.5));g.readiness=Math.max(0,g.readiness-used);pressure-=used;if(g.readiness>.500001)break;const before=sum(g.capital),lost=g.capital.pop();j.bodyLoss+=lost;s.stats.lost+=lost;if(g.adaptation)g.adaptation.investment*=sum(g.capital)/before;if(g.capital.length)g.readiness=.8;}
    if(!g.capital.length){j.bodySupplyLoss+=g.biomass;s.stats.lost+=g.biomass;g.biomass=0;s.forces.groups=s.forces.groups.filter(x=>x.id!==id);}
  }
  s.creatures=groupTotals(s);return {factor:attack>=defense*.5?clamp(attack/(defense*1.4)):0,defense,attack};
}
function affect(s,j,delta,api,detached=false){
  if(!(delta>0))return good();
  const d=definition(s,j.domainId),r=s.hungerDomains.domains[d.id],m=j.mode;
  const casualtyCount = ['harvest','convert'].includes(m) ? Math.floor(r.initialPopulation * (j.affectedArea + delta) / d.areaKm2) - j.residentsLost : 0;
  if (casualtyCount > 0 && !detached) {
    // Account domain appends use copy-on-write bounded ranges; immutable site
    // receipts can stay shared with this detached source transaction.
    // The continental remainder has its own census. It never reconciles
    // named-site incorporation cohorts at the paying gateway.
    const c = { ...s, hungerDomains: structuredClone(s.hungerDomains), hungerBiosphere: structuredClone(s.hungerBiosphere), lifeAccount: s.lifeAccount };
    const cj = jobs(c).find(x => x.id === j.id), result = affect(c, cj, delta, api, true);
    if (!result.ok) return result;
    Object.assign(j, cj); Object.assign(s.hungerDomains.domains[j.domainId], c.hungerDomains.domains[j.domainId]);
    s.hungerBiosphere = c.hungerBiosphere; s.lifeAccount = c.lifeAccount;
    return good();
  }
  if(m==='harvest'||m==='convert'){
    const outcome=recordDomainChange(s,d.id,m==='harvest'?{consumedArea:delta}:{convertedArea:delta});if(!outcome.ok)return outcome;
    const withdrawn=delta*d.nativeFraction*hungerDomainStockDensity(s);const yieldFraction=m==='harvest'?.2:.6,frontFraction=m==='harvest'?.4:.6;
    addHungerDomainSourceAmount(s,d.id,'stock',-withdrawn);addHungerDomainSourceAmount(s,d.id,`front:${j.id}:materialConsumed`,withdrawn);j.materialWaste+=withdrawn*.2;r.materialWaste+=withdrawn*.2;
    j.remoteFuel+=withdrawn*.2;j.frontCapital+=withdrawn*frontFraction;r.frontCapital+=withdrawn*frontFraction;
    if(m==='harvest'){j.cargo+=withdrawn*yieldFraction;addHungerDomainArea(s,d.id,'consumedArea',delta);}else {j.convertedCapital+=withdrawn*yieldFraction;r.convertedCapital+=withdrawn*yieldFraction;addHungerDomainArea(s,d.id,'convertedArea',delta);}
    // These are persons, never a food/material input. Tracts are disjoint.
    const lost=casualtyCount;j.residentsLost+=lost;r.residentsLost+=lost;r.population-=lost;
    if (lost > 0) {
      const recorded = (api.recordLifeAccountOutcome || recordLifeAccountOutcome)(s, { sourceSystem: 'domains', sourceId: j.id, eventId: `residents-${j.residentsLost}`, at: s.elapsed, siteId: null, domainId: d.id, outcome: 'destroyed', people: lost, coercive: true, legacyLossRef: `domain:${j.id}` });
      if (!recorded?.ok) return recorded || bad('The destructive outcome could not be recorded.');
    }
  }else if(m==='tribute'){
    const amount=Math.min(r.civicReserve,delta/d.areaKm2*r.initialCivicReserve);r.civicReserve-=amount;j.tributeTaken+=amount;j.cargo+=amount*.5;j.frontCapital+=amount*.5;r.frontCapital+=amount*.5;r.tributeArea+=delta;
  }else {const contribution=Math.min(r.civicReserve,delta/d.areaKm2*r.initialCivicReserve);r.civicReserve-=contribution;j.civicContribution+=contribution;j.frontCapital+=contribution*.5;r.frontCapital+=contribution*.5;j.cargo+=contribution*.5;r.stewardArea+=delta;}
  j.affectedArea+=delta;
  const receipts=jobs(s).filter(x=>x.domainId===d.id);r.civicReserve=Math.max(0,r.initialCivicReserve-humanRegionalReserveSpent(s,d.id)-sum(receipts.map(x=>x.tributeTaken+x.civicContribution))-sum(aidRows(s).filter(x=>x.domainId===d.id).map(x=>x.amount-x.returned)));
  return good();
}
function finishPhase(s,j,api){
  if(j.status==='survey'){
    const surveyed=surveyHungerBiosphereDomain(s,j.domainId,api);if(!surveyed.ok){j.reason=surveyed.message;return;}
    s.hungerDomains.domains[j.domainId].surveyedAt??=s.elapsed;phase(s,j,'foothold');
  }else if(j.status==='foothold'){j.seedEstablished=true;j.frontCapital+=j.seed;s.hungerDomains.domains[j.domainId].frontCapital+=j.seed;if(j.mode==='steward')j.agreementAt=s.elapsed;phase(s,j,'working');}
  else if(j.status==='working')returning(s,j,false);
  else {
    const t=at(s,j.siteId);if(massProfile(j)&&!j.seedEstablished){j.seedRefunded=j.seed;j.fuelRefunded=j.remoteFuel;t.biomass+=j.seed+j.remoteFuel;s.stats.recovered+=j.seed+j.remoteFuel;j.remoteFuel=0;}j.suppliesRefunded+=j.supplies;j.cargoDelivered+=j.cargo;t.biomass+=j.supplies+j.cargo;s.stats.recovered+=j.supplies;
    if(j.mode==='harvest'){s.totalGathered=(s.totalGathered||0)+j.cargo;s.stats.gathered=(s.stats.gathered||0)+j.cargo;}
    j.supplies=0;j.cargo=0;j.status=j.retreat?'returned':'completed';j.endedAt=s.elapsed;releaseForceGroups(s,j.reservationId);j.reason='The surviving reserved force and actual cargo returned to the paying gateway.';
    api.note?.(s,`${definition(s,j.domainId).name}: ${j.status}; ${Math.round(j.affectedArea).toLocaleString('en-US')} km² affected, ${j.cargoDelivered.toFixed(1)} physical cargo delivered to ${t.name}.`,'story');
  }
}
export function hungerDomainsTick(s,f={},dt,api={}){
  const state=s.hungerDomains;if(!state||s.ending||!Number.isFinite(dt)||dt<=0)return;dt=Math.min(dt,Math.max(0,s.elapsed-state.lastTickAt));if(!dt)return;state.lastTickAt=s.elapsed;
  const paid=new Map(s.sites.map(t=>[t.id,Math.max(0,f.siteRates?.[t.id]?.hungerDomainsUpkeep||0)*dt]));
  for(const j of jobs(s)){
    if(!live(j)&&!sustained(j))continue;const t=at(s,j.siteId);
    if(live(j)&&(!t?.owned||t.ruined||!(t.health>0)||(t.owner||null)!==j.ownerAtStart||daughterAt(s,t))){lose(s,j,'The actual gateway or its original command was lost; its remote stores and unfinished pack were lost.');continue;}
    const geography=campaignGeography(s,j.siteId,j.domainId,j.mode),upkeep=hungerDomainsCurrentUpkeep(s,j)*geography.upkeepFactor;
    const why=activeReason(s,j,api),amount=why?0:Math.min(paid.get(j.siteId)||0,upkeep*dt);paid.set(j.siteId,Math.max(0,(paid.get(j.siteId)||0)-amount));j.paidUpkeep+=amount;
    const emergency=emergencyReturning(j),power=f.siteRates?.[j.siteId],paidFactor=upkeep?clamp(amount/(upkeep*dt)):0,supported=!emergency&&!why&&paidFactor>=1-EPS&&(power?.maintenanceFactor||0)>=.999&&(power?.service||0)>=.999;
    const remoteDemand=['harvest','convert'].includes(j.mode)&&j.frontCapital>0?j.frontCapital*HUNGER_DOMAIN_ECONOMY.fuelPerKgSecond*dt:0,remotePaid=Math.min(j.remoteFuel,remoteDemand);j.remoteFuel-=remotePaid;j.fuelSpent+=remotePaid;
    j.effective=sustained(j)&&supported&&!hungerDomainsGatewayOccupationReason(s,t)&&(j.mode!=='steward'||!serviceReason(s,t))&&(!remoteDemand||remotePaid+EPS>=remoteDemand);j.reason=why||(emergency?'Returning at half speed on finite carried provisions; the exposed field network is not maintained.':!supported?'Restore the gateway’s paid upkeep, body maintenance and public-service power.':remotePaid+EPS<remoteDemand?'The field fuel is exhausted. Dispatch paid supplies or retract the exposed front.':'');
    if(j.effective)j.maintainedSeconds+=dt;else j.maintainedSeconds=0;
    if(!live(j))continue;
    const status=reservedForceStatus(s,j.reservationId);if(!status.ok){lose(s,j,status.reason);continue;}
    const guard=api.hungerDomainSovereigntyReason?.(s,{domainId:j.domainId,siteId:j.siteId,mode:j.mode,targetArea:j.targetArea})||'';
    if(guard&&j.status!=='returning'){j.reason=guard;continue;}
    if(why||!supported&&!emergency)continue;
    const rate=emergency?.5:clamp(f.hungerDomainsRates?.[j.id]?.rate||0);if(!rate){j.reason=f.hungerDomainsRates?.[j.id]?.reason||'Waiting for shared work energy and attention.';continue;}
    const massWork=massProfile(j)&&destructive(j.mode)&&j.status==='working',economy=hungerDomainsEconomy(s,j);
    // Field work power is generated by the real remote metabolic fuel already
    // debited above. The gateway allocates command energy, not continental power.
    let work=Math.min(j.durations[j.status]-j.phaseProgress,Math.min(dt,Math.max(0,s.elapsed-j.phaseStartedAt))*rate*geography.phaseFactors[j.status]*(massWork?economy.processingKgPerSecond:1));
    const allocatedReturn=allocatedProfile(j)&&j.status==='returning',freightCapacity=economy.transportKgPerSecond/(1+transports(s).filter(r=>r.jobId===j.id&&underway(r)).length),travelWork=allocatedReturn?Math.max(0,90-j.phaseProgress):0;
    if(allocatedReturn){const suppliedTime=Math.min(dt,Math.max(0,s.elapsed-j.phaseStartedAt))*rate*geography.phaseFactors.returning,travel=Math.min(travelWork,suppliedTime);work=Math.min(j.durations.returning-j.phaseProgress,travel+Math.max(0,suppliedTime-travel)*freightCapacity);}
    if(massWork){const localPower=(remotePaid/dt+Math.max(0,economy.activeMass-j.frontCapital)*HUNGER_DOMAIN_ECONOMY.fuelPerKgSecond)*HUNGER_DOMAIN_ECONOMY.energyPerFuelKg;work*=Math.min(1,localPower/Math.max(EPS,economy.fieldEnergy));}
    if(massWork&&remoteDemand&&remotePaid+EPS<remoteDemand){j.reason='Supply the front’s metabolism before feeding can resume.';continue;}
    const phaseKey={survey:'surveyProgress',foothold:'footholdProgress',working:'workProgress',returning:'returnProgress'}[j.status];
    // Supplies are paid once on dispatch. Each completed second consumes its
    // own finite share; half the pack remains reserved for a safe return.
    const fieldDuration=j.durations.survey+j.durations.foothold+j.durations.working;
    const supplyRate=j.provision*(j.status==='returning'?.5/j.durations.returning:massProfile(j)?(j.status==='working'?.3:.1)/j.durations[j.status]:.5/fieldDuration);
    const carried=emergency?j.supplies+j.cargo+(j.seedEstablished?j.remoteFuel:0):j.supplies;
    work=Math.min(work,carried/supplyRate);if(!(work>0)){j.reason=emergency?'The carried return provisions are exhausted. Send a paid field-fuel shipment to this established front; it must physically arrive before return can resume.':'The expedition’s finite supply pack is exhausted.';continue;}
    if(j.mode!=='steward'&&['foothold','working'].includes(j.status)){
      const clash=resistanceClash(s,j,massWork?Math.min(dt,work/Math.max(EPS,economy.processingKgPerSecond)):work);if(!reservedForceStatus(s,j.reservationId).ok){lose(s,j,'The real expedition force lost a committed group under local resistance.');continue;}
      if(!clash.factor){j.reason='Local resistance exceeds the surviving expedition. Return before the remaining bodies are lost.';continue;}work*=clash.factor;
    }
    if(j.status==='working'){
      if(['harvest','convert'].includes(j.mode)){
        const ecology=livingPlanetDomainEffects(s,j.domainId),perArea=definition(s,j.domainId).nativeFraction*hungerDomainStockDensity(s);
        work=Math.min(work*ecology.harvestMultiplier,ecology.availableStock/perArea*j.durations.working/j.targetArea);
        // Resistance may reduce the last paid work quantum below the save tolerance.
        // Positive work must still complete; EPS here can strand a real front
        // forever even with billions of kg left in its unprotected source.
        if(!(work>0)){j.reason='The remaining native source is protected by the current domain harvesting floor. Return, or explicitly revise that policy.';continue;}
      }
      if(!massWork&&['harvest','convert'].includes(j.mode)){const capacity=Math.max(j.seed,supportedFront(s,j.domainId)+(j.effective?0:j.frontCapital))*.04,needed=j.targetArea*definition(s,j.domainId).nativeFraction*hungerDomainStockDensity(s)/j.durations.working;work=Math.min(work,dt*capacity/Math.max(EPS,needed));}
      const delta=Math.min(j.targetArea-j.affectedArea,j.targetArea*work/j.durations.working),result=affect(s,j,delta,api);if(!result.ok){j.reason=result.message;continue;}
    }
    if(allocatedReturn)j.returnSeconds+=(Math.min(work,travelWork)+Math.max(0,work-travelWork)/freightCapacity)/(rate*geography.phaseFactors.returning);
    const used=work*supplyRate;if(emergency)spendReturnSupplies(s,j,used);else {j.supplies=Math.max(0,j.supplies-used);j.suppliesSpent+=used;}
    j.phaseProgress=Math.min(j.durations[j.status],j.phaseProgress+work);j[phaseKey]=j.phaseProgress;
    if(j.phaseProgress+EPS>=j.durations[j.status])finishPhase(s,j,api);
  }
  tickTransports(s,f,dt,api);
}
export function hungerDomainsQualification(s,api={}){
  const rows=earthDomainsForState(s).map(d=>{const r=s.hungerDomains?.domains[d.id]||budget(s,d),maintained=jobs(s).filter(j=>j.domainId===d.id&&managed(j)&&j.effective&&!activeReason(s,j,api)&&j.maintainedSeconds>=120&&['completed','returned'].includes(j.status));const ecological=planetaryDomainEcologicalImpact(s,d.id),legacyHarvestFraction=(r.consumedArea+r.convertedArea)/d.areaKm2;return {id:d.id,areaKm2:d.areaKm2,population:r.population,legacyHarvestFraction,harvestFraction:Math.min(1,legacyHarvestFraction+(ecological.consumedArea+ecological.convertedArea)/d.areaKm2),dominionFraction:sum(maintained.filter(j=>j.mode==='tribute').map(j=>j.affectedArea))/d.areaKm2,coexistenceFraction:sum(maintained.filter(j=>j.mode==='steward').map(j=>j.affectedArea))/d.areaKm2};});
  const threshold=.8;return {threshold,domains:rows,planetaryHarvest:rows.every(r=>r.legacyHarvestFraction+EPS>=threshold),planetaryDominion:rows.filter(r=>population(s,definition(s,r.id))>0).every(r=>r.dominionFraction+EPS>=threshold),planetaryCoexistence:rows.every(r=>r.coexistenceFraction+EPS>=threshold&&r.harvestFraction===0),scope:'These predicates cover explicit continental and ocean remainders. Endings must separately check named sites and local living populations; no result owns every nation.'};
}
function tractSizeOffers(s,d,m,t,groupIds,suggested,api,f,selection,proof){
 const cap=Math.min(remainingArea(s,d.id),maximumArea(s,d,m)),qualified=new Set(proof.fronts.map(j=>j.id)),fronts=jobs(s).filter(j=>qualified.has(j.id)),localAffected=sum(fronts.filter(j=>j.domainId===d.id).map(j=>j.affectedArea)),totalAffected=sum(fronts.map(j=>j.affectedArea)),physical=proof.areaKm2;
 const retained=d.nativeFraction*hungerDomainStockDensity(s)*(m.id==='harvest'?.4:.6),gap=Math.max(0,100-physical),footprintFor=perimeter=>Math.max(gap,(gap*PLANETARY_SCALE.densityKgPerKm2-180)/(retained+m.seedPerKm2),(gap*HUNGER_DOMAIN_ECONOMY.perimeterSupportKgPerKm2/perimeter-180)/(retained+m.seedPerKm2)),footprintArea=footprintFor(.25);
 const candidates=[{area:.1,goalId:'small',label:'Small opening tract'},{area:30-localAffected,goalId:'domain30',label:'Reach 30 km² affected here'},{area:300-totalAffected,goalId:'affected300',label:'Reach 300 km² total affected'},{area:footprintArea,goalId:'tissue100',label:'Toward 100 km² actual held tissue'},{area:suggested,goalId:'suggested',label:'Suggested affordable tract'},...[1,5,30,100].map(area=>({area,goalId:'fixed',label:'Bounded tract'}))];
 const seen=new Set();return candidates.filter(z=>{const milestone=['domain30','affected300','tissue100'].includes(z.goalId);return Number.isFinite(z.area)&&z.area>=.001&&z.area<=d.areaKm2*.1+EPS&&(!milestone||destructive(m.id))&&(z.area<=cap+EPS||milestone);}).filter(z=>{const key=z.area.toFixed(6);if(seen.has(key))return false;seen.add(key);return true;}).slice(0,7).sort((a,b)=>a.area-b.area).map(z=>{
  const areaKm2=z.area,presets=destructive(m.id)?HUNGER_DOMAIN_ALLOCATIONS:[HUNGER_DOMAIN_ALLOCATIONS[0]];
  const allocationOffers=presets.map(a=>{const actualArea=z.goalId==='tissue100'?footprintFor(a.perimeter):areaKm2,fraction=actualArea/d.areaKm2,p={domainId:d.id,mode:m.id,siteId:t?.id,groupIds,areaKm2:actualArea,allocationId:a.id},base=quote(s,d,m,fraction,undefined,undefined,undefined,a.id),q=hungerDomainsQuote(s,p,api),funding=fundingReserve(s,d,m,base,t);return {...a,...base,...funding,...q,areaKm2:actualArea,fraction,allocationId:a.id,siteId:t?.id,groupIds,...selection,disabledReason:selection.selectionReason||(q.ok?'':q.message)};});
  return {...allocationOffers[0],goalId:z.goalId,label:`${z.label}: ${Number(areaKm2.toFixed(3)).toLocaleString('en-US')} km²`,allocationOffers};
 });
}
export function hungerDomainsView(s,api={},f={},options={}){
 const read=()=>buildHungerDomainsView(s,api,f);return options.reuseReads===false?read():withGatewayViewRead(s,read);
}
function buildHungerDomainsView(s,api={},f={}){
  const t=at(s,s.selectedSite),known=earthDomainsForState(s).filter(d=>(s.campaign?.act||1)>=4&&d.gatewaySiteIds.some(id=>at(s,id)?.discovered));
  const gs=t?groupsAvailable(s,'player',null,t.id).filter(g=>g.readiness>=.35):[],selections={harvest:suggestedExpedition(s,t,gs,'harvest'),steward:suggestedExpedition(s,t,gs,'steward')};
  const physicalCoverage=known.length?hungerDomainsPhysicalCoverage(s,api,f):null;
  const domains=known.map(d=>{const r=s.hungerDomains?.domains[d.id]||budget(s,d);return {...d,...r,geography:campaignGeography(s,t?.id,d.id),uncommittedArea:remainingArea(s,d.id),ecology:hungerBiosphereDomainView(s,d.id),foodWeb:livingPlanetDomainEffects(s,d.id),gateways:d.gatewaySiteIds.map(id=>at(s,id)).filter(x=>x?.discovered).map(t=>({id:t.id,name:t.name,owned:t.owned})),resistance:RESISTANCE[d.id],offers:HUNGER_DOMAIN_MODES.map(m=>{
   const selection=selections[m.id==='steward'?'steward':'harvest'],cap=Math.min(remainingArea(s,d.id),maximumArea(s,d,m)),groupIds=selection.groupIds;let low=.001,high=Math.max(.001,cap);
   // The next suggested tract must fund its rising body support before output
   // comes home, not merely its small dispatch fee. No material is escrowed or
   // credited by this read-only projection.
   const upper=quote(s,d,m,high/d.areaKm2);if(upper.cost+fundingReserve(s,d,m,upper,t).maintenanceReserve<=(t?.biomass||0))low=high;
   for(let i=0;i<18&&high>low;i++){const area=(low+high)/2,q=quote(s,d,m,area/d.areaKm2),reserve=fundingReserve(s,d,m,q,t);if(q.cost+reserve.maintenanceReserve<=(t?.biomass||0))low=area;else high=area;}
   const fraction=Math.min(.1,Math.max(.001,Math.min(cap,low))/d.areaKm2),q=quote(s,d,m,fraction),funding=fundingReserve(s,d,m,q,t);
   return {...m,...q,...funding,fraction,siteId:t?.id,...selection,prerequisites:hungerDomainsPrerequisites(s,{domainId:d.id,mode:m.id,siteId:t?.id,fraction,groupIds},api),sizeOffers:tractSizeOffers(s,d,m,t,groupIds,q.targetArea,api,f,selection,physicalCoverage),disabledReason:selection.selectionReason||(hungerDomainsQuote(s,{domainId:d.id,siteId:t?.id,mode:m.id,fraction,groupIds},api).message||'')};
  })};});
  return {visible:known.length>0,scale:`1 material unit = 1 kg. This life has ${hungerDomainStockDensity(s).toLocaleString('en-US')} kg per native km² of finite, recoverable wet organic matter. This is an authored vegetation, fauna and organic-soil budget, not a claim about real geography. Each resident’s 0.1 kg civic goods reserve is separate; people are never an organic stock input. Affected territory is reach, not blanket coverage. New mass-front tissue is placed within that tract: dense footprint is bounded by both actual affected area and paid mass at 500,000 kg/km²; excess tissue is thicker, not extra land. Older sparse fronts gain no new coverage. Processing, freight, field power and maintenance scale with paid operating mass. Field metabolism powers remote work; the gateway supplies bounded coordination, not free continent-wide energy.`,selectedSiteName:t?.name,domains,jobs:jobs(s).map(j=>({...structuredClone(j),allocationOffers:allocatedProfile(j)?HUNGER_DOMAIN_ALLOCATIONS.map(a=>({...a,...hungerDomainsAllocationQuote(s,{id:j.id,allocationId:a.id},api)})):[],returnQuote:hungerDomainsReturnQuote(s,{id:j.id},api),refuelQuote:hungerDomainsTransportQuote(s,{id:j.id,kind:'supply'},api),retractQuote:hungerDomainsTransportQuote(s,{id:j.id,kind:'retract'},api),domainName:definition(s,j.domainId).name,modeName:mode(j.mode).name,geography:campaignGeography(s,j.siteId,j.domainId,j.mode),economy:hungerDomainsEconomy(s,j),physicalAreaKm2:massProfile(j)&&destructive(j.mode)&&j.seedEstablished&&!['lost','abandoned','retracted'].includes(j.status)?Math.min(Math.max(0,j.affectedArea-(j.planetaryExport?.areaKm2||0)),j.frontCapital/PLANETARY_SCALE.densityKgPerKm2,allocatedProfile(j)?hungerDomainsEconomy(s,j).heldAreaKm2:Infinity):0,currentUpkeep:hungerDomainsCurrentUpkeep(s,j)*campaignGeography(s,j.siteId,j.domainId,j.mode).upkeepFactor,siteName:at(s,j.siteId)?.name,reason:live(j)?hungerDomainsWorkReason(s,j,api)||(emergencyReturning(j)?j.reason:f.hungerDomainsRates?.[j.id]?.reason||j.reason):j.reason,fieldDefense:fieldDefense(s,j),resistance:resistance(s,definition(s,j.domainId),j),force:live(j)?reservedForceStatus(s,j.reservationId):null})),qualification:hungerDomainsQualification(s,api),transports:structuredClone(transports(s)),heldMaterial:hungerDomainsHeldMaterial(s),civicAid:aidRows(s).filter(r=>known.some(d=>d.id===r.domainId)).map(r=>({...r}))};
}
export function hungerDomainsHistory(s){return jobs(s).map(j=>`${definition(s,j.domainId).name}: ${mode(j.mode).name}; ${j.status}; ${Math.round(j.affectedArea).toLocaleString('en-US')} / ${Math.round(j.targetArea).toLocaleString('en-US')} km² actually affected; ${j.residentsLost.toLocaleString('en-US')} people lost, ${j.cargoDelivered.toFixed(1)} cargo physically returned, ${j.convertedCapital.toFixed(1)} immobile alien tissue, ${j.bodyLoss.toFixed(1)} real force capital lost. ${j.mode==='tribute'?'Human residents and native habitat remain; ongoing authority needs supplied administration.':j.mode==='steward'?'Independent custodians retain sovereignty under a bounded, maintained compact.':''}`);}

/** Reject economic, geographic and force-link forgery. Native saves keep every
 * receipt; legacy saves start with untouched finite budgets, never rewards. */
export function restoreHungerDomains(raw,s,legacy=false){
  if(legacy)return createHungerDomains(s);
  // Older paid fronts get no invented fuel or refund when this ledger upgrades.
  if(raw?.version===1){raw=structuredClone(raw);raw.version=2;for(const j of raw.jobs||[])if(!Object.hasOwn(j,'initialFuel'))j.initialFuel=0;}
  if(raw?.version===2){raw={...structuredClone(raw),version:3,civicAid:[]};}
  if(raw?.version===3){raw=structuredClone(raw);raw.version=4;for(const j of raw.jobs||[]){if(Object.hasOwn(j,'balanceProfile'))throw new Error('Legacy continental memory cannot claim a future balance profile.');j.balanceProfile='legacy';}}
  if(raw?.version===4){if(Object.hasOwn(raw,'stockProfile')||Object.hasOwn(raw,'transports')||(raw.jobs||[]).some(j=>j.balanceProfile===HUNGER_DOMAIN_BALANCE_PROFILE))throw new Error('Legacy continental memory cannot claim future stock or shipments.');raw={...structuredClone(raw),version:5,stockProfile:'compressed-v040',transports:[]};for(const j of raw.jobs||[]){j.seedRefunded=0;j.fuelRefunded=0;}}
  if(raw?.version===5){if((raw.jobs||[]).some(j=>allocatedProfile(j)||Object.hasOwn(j,'allocationId')||Object.hasOwn(j,'supportClaims')))throw new Error('Legacy continental memory cannot claim future field assignments.');raw={...structuredClone(raw),version:6};}
  const fail=()=>{throw new Error('Continental operation memory is malformed.');};
  const num=(x,lo=0,hi=1e15)=>{if(!Number.isFinite(x)||x<lo-EPS||x>hi+EPS)fail();return x;};
  const eq=(a,b)=>{if(!Number.isFinite(a)||Math.abs(a-b)>Math.max(EPS,Math.abs(b)*1e-9))fail();};
  const shape=(x,keys)=>{if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).sort().join()!==[...keys].sort().join())fail();};
  const time=x=>num(x,0,s.elapsed),nullableTime=x=>x===null?null:time(x);
  shape(raw,['version','stockProfile','serial','lastTickAt','domains','jobs','civicAid','transports']);if(raw.version!==6||!['compressed-v040','wet-organic-v042'].includes(raw.stockProfile)||!Number.isSafeInteger(raw.serial)||raw.serial<0||!Array.isArray(raw.jobs)||raw.jobs.length!==raw.serial||raw.jobs.length>HUNGER_DOMAIN_JOB_LIMIT)fail();time(raw.lastTickAt);
  shape(raw.domains,earthDomainsForState(s).map(d=>d.id));
  if(!Array.isArray(raw.civicAid)||raw.civicAid.length>HUNGER_DOMAIN_CIVIC_AID.receiptLimit)fail();
  const aidShipments=new Set(),lastAidByDomain=new Map();
  for(const [i,r]of raw.civicAid.entries()){
    shape(r,['id','shipmentId','domainId','gatewaySiteId','actorId','targetActorId','coalitionId','amount','at','returned','returnedAt']);
    const d=definition(s,r.domainId),g=earthSiteForState(s,r.gatewaySiteId);
    if(r.id!==`domain-aid-${i+1}`||!/^human-shipment-[1-9]\d*$/.test(r.shipmentId)||aidShipments.has(r.shipmentId)||!d?.terrestrial||!d.gatewaySiteIds.includes(r.gatewaySiteId)||g?.continent!==d.continent||!g.authorityIds?.length||!s.campaign.factions[r.actorId]||!s.campaign.factions[r.targetActorId]||typeof r.coalitionId!=='string'||!r.coalitionId||r.coalitionId.length>100)fail();
    aidShipments.add(r.shipmentId);num(r.amount,Number.MIN_VALUE,HUNGER_DOMAIN_CIVIC_AID.maximumPackage*aidScale(s,r.gatewaySiteId));time(r.at);num(r.returned,0,r.amount);nullableTime(r.returnedAt);
    if(r.returnedAt===null&&r.returned!==0||r.returnedAt!==null&&(r.returned<=0||r.returnedAt<r.at))fail();
    const last=lastAidByDomain.get(r.domainId);if(last!==undefined&&r.at-last<HUNGER_DOMAIN_CIVIC_AID.cooldownSeconds-EPS)fail();lastAidByDomain.set(r.domainId,r.at);
  }
  if(!Array.isArray(raw.transports)||raw.transports.length>HUNGER_DOMAIN_JOB_LIMIT*4)fail();
  const transportKeys='id kind jobId siteId domainId ownerAtStart vesselId amount frontKg fuelKg waste fee capacity duration progress status startedAt endedAt reason'.split(' '),activeTransportJobs=new Set(),activeTransportVessels=new Set();
  for(const [i,r]of raw.transports.entries()){
   shape(r,transportKeys);const j=raw.jobs.find(j=>j.id===r.jobId);
   if(r.id!==`domain-transport-${i+1}`||!j||!['supply','retract'].includes(r.kind)||!['travelling','delivered','lost'].includes(r.status)||r.siteId!==j.siteId||r.domainId!==j.domainId||r.ownerAtStart!==j.ownerAtStart)fail();
   for(const k of ['amount','frontKg','fuelKg','waste','fee','capacity','duration','progress'])num(r[k]);num(r.amount,Number.MIN_VALUE);num(r.capacity,1);num(r.progress,0,r.duration);time(r.startedAt);nullableTime(r.endedAt);
   if(r.startedAt<(r.kind==='supply'&&j.seedEstablished?j.startedAt+j.durations.survey+j.durations.foothold:(j.endedAt??Infinity))-EPS||r.endedAt!==null&&r.endedAt<r.startedAt||r.progress>s.elapsed-r.startedAt+EPS||typeof r.reason!=='string'||r.reason.length>1500)fail();
   if(r.vesselId!==null&&(typeof r.vesselId!=='string'||!/^vessel-\d+$/.test(r.vesselId)))fail();
   eq(r.duration,90+r.amount/r.capacity);
   if(r.kind==='supply'){if(!destructive(j.mode)||r.frontKg||r.fuelKg||r.waste)fail();eq(r.fee,2+r.amount*.005);}
   else {eq(r.amount+r.fee,r.frontKg*HUNGER_DOMAIN_ECONOMY.recoveryYield+r.fuelKg);eq(r.fee,Math.min(r.amount+r.fee,2+(r.amount+r.fee)*.005));eq(r.waste,r.frontKg*(1-HUNGER_DOMAIN_ECONOMY.recoveryYield)+r.fee);if(j.status!=='retracted'||raw.transports.filter(x=>x.jobId===j.id&&x.kind==='retract').length!==1)fail();}
   if(underway(r)){if(r.endedAt!==null||activeTransportJobs.has(r.jobId)||r.vesselId&&activeTransportVessels.has(r.vesselId)||r.kind==='supply'&&!sustained(j))fail();activeTransportJobs.add(r.jobId);if(r.vesselId)activeTransportVessels.add(r.vesselId);}else if(r.endedAt===null||r.status==='delivered'&&r.progress!==r.duration)fail();
  }
  const restoredState={...s,hungerDomains:raw};
  const keys='balanceProfile id domainId mode siteId ownerAtStart vesselId groupIds reservationId initialCapital initialBodies fraction targetArea seed provision cost initialFuel supportFrontAtStart transportCapacity durations energy attention upkeep status phaseProgress phaseStartedAt startedAt endedAt surveyProgress footholdProgress workProgress returnProgress supplies suppliesSpent suppliesLost suppliesRefunded cargo cargoDelivered cargoLost materialConsumed materialWaste convertedCapital frontCapital remoteFuel fuelSpent fuelLost seedEstablished seedRefunded fuelRefunded tributeTaken civicContribution affectedArea residentsLost bodyLoss bodySupplyLoss paidUpkeep maintainedSeconds effective agreementAt retreat reason'.split(' ');
  const liveDomains=new Set(),reservationIds=new Set();
  for(const [i,j]of raw.jobs.entries()){
    shape(j,[...(allocatedProfile(j)?[...keys,'allocationId','initialAllocationId','supportClaims','allocationChanges','returnSeconds']:keys),...(j.planetaryExport?['planetaryExport']:[])]);if(!['legacy','predatory-v040',HUNGER_DOMAIN_BALANCE_PROFILE,HUNGER_DOMAIN_ALLOCATION_PROFILE].includes(j.balanceProfile))fail();const d=definition(s,j.domainId),m=mode(j.mode),t=at(s,j.siteId);
    if(!d||!m||!t||!d.gatewaySiteIds.includes(t.id)||j.id!==`hunger-domain-${i+1}`||!['survey','foothold','working','returning','completed','returned','lost','abandoned','retracted'].includes(j.status))fail();
    num(j.fraction,.001/d.areaKm2,.1);num(j.supportFrontAtStart);if(j.supportFrontAtStart>sum(raw.jobs.slice(0,i).filter(x=>x.domainId===j.domainId).map(x=>x.frontCapital+(x.planetaryExport?.capitalKg||0)+sum(raw.transports.filter(r=>r.jobId===x.id&&r.kind==='retract').map(r=>r.frontKg))))+EPS)fail();
    if(j.targetArea>d.areaKm2*.1+EPS||j.targetArea>Math.max(.1,j.supportFrontAtStart/frontDensity(m,j.balanceProfile))+EPS)fail();
    if(j.initialFuel!==0)eq(j.initialFuel,['harvest','convert'].includes(m.id)?j.seed*.2:0);
    const q=quote(restoredState,d,m,j.fraction,j.supportFrontAtStart,j.initialFuel,j.balanceProfile,j.initialAllocationId||'balanced');for(const key of ['targetArea','seed','provision','cost','initialFuel','energy','attention','upkeep','transportCapacity'])eq(j[key],q[key]);shape(j.durations,Object.keys(q.durations));for(const key of Object.keys(q.durations)){if(key==='returning'&&massProfile(j)&&(j.retreat||j.workProgress+EPS>=j.durations.working)){const capital=j.seedEstablished?j.frontCapital+(j.planetaryExport?.capitalKg||0)+sum(raw.transports.filter(r=>r.jobId===j.id&&r.kind==='retract').map(r=>r.frontKg)):j.seed;eq(j.durations.returning,90+(allocatedProfile(j)?j.cargo+j.cargoDelivered+j.cargoLost:(j.cargo+j.cargoDelivered+j.cargoLost)/Math.max(1,capital*HUNGER_DOMAIN_ECONOMY.transportPerKgSecond)));}else eq(j.durations[key],q.durations[key]);}
    if(allocatedProfile(j)){
      if(!HUNGER_DOMAIN_ALLOCATIONS.some(a=>a.id===j.initialAllocationId)||!HUNGER_DOMAIN_ALLOCATIONS.some(a=>a.id===j.allocationId)||!Array.isArray(j.supportClaims)||!Array.isArray(j.allocationChanges)||j.allocationChanges.length>64)fail();
      const ids=new Set();for(const r of j.supportClaims){shape(r,['id','kg']);const donor=raw.jobs.slice(0,i).find(x=>x.id===r.id);if(!donor||donor.domainId!==j.domainId||ids.has(r.id))fail();ids.add(r.id);num(r.kg,Number.MIN_VALUE,donor.frontCapital+(donor.planetaryExport?.capitalKg||0)+sum(raw.transports.filter(t=>t.jobId===r.id&&t.kind==='retract').map(t=>t.frontKg)));}eq(sum(j.supportClaims.map(r=>r.kg)),j.supportFrontAtStart);
      let prior=j.initialAllocationId,last=j.startedAt,spent=0;for(const r of j.allocationChanges){shape(r,['from','to','at','frontKg','cost']);const a=allocation(r.from),b=HUNGER_DOMAIN_ALLOCATIONS.find(a=>a.id===r.to);if(r.from!==prior||!b||r.from===r.to)fail();num(r.at,last,s.elapsed);num(r.frontKg,j.seed,j.frontCapital+(j.planetaryExport?.capitalKg||0)+sum(raw.transports.filter(t=>t.jobId===j.id&&t.kind==='retract').map(t=>t.frontKg)));num(r.cost);eq(r.cost,r.frontKg*(Math.abs(a.digestion-b.digestion)+Math.abs(a.freight-b.freight)+Math.abs(a.perimeter-b.perimeter))*.005);prior=r.to;last=r.at;spent+=r.cost;}if(prior!==j.allocationId||spent>j.fuelSpent+EPS)fail();
      num(j.returnSeconds,0,s.elapsed-j.startedAt);if(!j.returnProgress&&j.returnSeconds>EPS)fail();const hauled=Math.max(0,j.returnProgress-90),travel=Math.min(90,j.returnProgress),maximumFreight=Math.max(1,(j.seedEstablished?j.frontCapital+(j.planetaryExport?.capitalKg||0)+sum(raw.transports.filter(t=>t.jobId===j.id&&t.kind==='retract').map(t=>t.frontKg)):j.seed)*.4*HUNGER_DOMAIN_ECONOMY.transportPerKgSecond+j.initialCapital*roleBound.freight);if(travel+hauled/maximumFreight>j.returnSeconds+EPS)fail();
    }
    if(typeof j.reason!=='string'||j.reason.length>1500||typeof j.effective!=='boolean'||typeof j.retreat!=='boolean'||typeof j.seedEstablished!=='boolean')fail();
    if(j.ownerAtStart!==null&&!s.campaign.factions[j.ownerAtStart])fail();
    if(j.vesselId!==null&&(typeof j.vesselId!=='string'||!/^vessel-\d+$/.test(j.vesselId)))fail();
    if(!Array.isArray(j.groupIds)||!j.groupIds.length||j.groupIds.length>2000||new Set(j.groupIds).size!==j.groupIds.length||j.groupIds.some(id=>!/^g[1-9]\d*$/.test(id))||!/^q[1-9]\d*$/.test(j.reservationId))fail();
    num(j.initialCapital,Number.MIN_VALUE);if(!Number.isSafeInteger(j.initialBodies)||j.initialBodies<j.groupIds.length)fail();
    time(j.startedAt);num(j.phaseStartedAt,j.startedAt,s.elapsed);nullableTime(j.endedAt);nullableTime(j.agreementAt);
    if(j.endedAt!==null&&j.endedAt<j.startedAt||j.agreementAt!==null&&(j.mode!=='steward'||j.agreementAt<j.startedAt))fail();
    for(const key of ['supplies','suppliesSpent','suppliesLost','suppliesRefunded','cargo','cargoDelivered','cargoLost','materialConsumed','materialWaste','convertedCapital','frontCapital','remoteFuel','fuelSpent','fuelLost','seedRefunded','fuelRefunded','tributeTaken','civicContribution','affectedArea','residentsLost','bodyLoss','bodySupplyLoss','paidUpkeep','maintainedSeconds'])num(j[key]);
    for(const [key,phaseName]of [['surveyProgress','survey'],['footholdProgress','foothold'],['workProgress','working'],['returnProgress','returning']])num(j[key],0,j.durations[phaseName]);
    if(j.seedEstablished!==(j.footholdProgress+EPS>=j.durations.foothold))fail();eq(j.seedRefunded,massProfile(j)&&j.status==='returned'&&!j.seedEstablished?j.seed:0);eq(j.fuelRefunded,massProfile(j)&&j.status==='returned'&&!j.seedEstablished?j.initialFuel:0);
    num(j.phaseProgress,0,Math.max(...Object.values(j.durations)));num(j.affectedArea,0,j.targetArea+planetaryAreaTolerance(j.targetArea));num(j.bodyLoss,0,j.initialCapital);num(j.maintainedSeconds,0,s.elapsed-j.startedAt);
    if(!Number.isSafeInteger(j.residentsLost))fail();
    if(j.surveyProgress+j.footholdProgress+(massProfile(j)&&destructive(j.mode)?0:j.workProgress)+(allocatedProfile(j)?j.returnSeconds:j.returnProgress)>s.elapsed-j.startedAt+EPS||!massProfile(j)&&j.paidUpkeep+EPS<j.maintainedSeconds*j.upkeep)fail();
    eq(j.affectedArea,j.targetArea*j.workProgress/j.durations.working);
    eq(j.supplies+j.suppliesSpent+j.suppliesLost+j.suppliesRefunded,j.provision);
    if(j.cargoDelivered>0&&j.endedAt===null||j.suppliesRefunded>0&&j.endedAt===null)fail();
    const consumed=['harvest','convert'].includes(j.mode)?j.affectedArea*d.nativeFraction*stockDensity(raw.stockProfile):0;
    const contribution=j.mode==='steward'?j.affectedArea/d.areaKm2*population(s,d)*HUNGER_DOMAIN_SCALE.civicReservePerResident:0;
    const tribute=j.mode==='tribute'?j.affectedArea/d.areaKm2*population(s,d)*HUNGER_DOMAIN_SCALE.civicReservePerResident:0;
    const linked=raw.transports.filter(r=>r.jobId===j.id),reclaimed=sum(linked.filter(r=>r.kind==='retract').map(r=>r.frontKg)),recoveredFuel=sum(linked.filter(r=>r.kind==='retract').map(r=>r.fuelKg)),refueled=sum(linked.filter(r=>r.kind==='supply'&&r.status==='delivered').map(r=>r.amount));
    if(massProfile(j)&&destructive(j.mode)){
      // Even perfect uninterrupted work cannot outrun paid field growth.
      // dC/dt <= q*(seed + initial support + retainedFraction*C).
      const retainedFraction=j.mode==='harvest'?.4:.6,minimumSeconds=Math.log1p(consumed*retainedFraction/Math.max(EPS,j.seed+j.supportFrontAtStart+(allocatedProfile(j)?j.initialCapital*roleBound.processing/HUNGER_DOMAIN_ECONOMY.processingPerKgSecond:0)))/(HUNGER_DOMAIN_ECONOMY.processingPerKgSecond*retainedFraction);
      if(minimumSeconds>Math.min(s.elapsed,j.endedAt??s.elapsed)-j.startedAt-j.surveyProgress-j.footholdProgress-(allocatedProfile(j)?j.returnSeconds:j.returnProgress)+EPS)fail();
    }
    eq(j.materialConsumed,consumed);eq(j.tributeTaken,tribute);eq(j.civicContribution,contribution);eq(j.convertedCapital,j.mode==='convert'?consumed*.6:0);eq(j.materialWaste,consumed*.2);eq(j.frontCapital+reclaimed+(j.planetaryExport?.capitalKg||0),(j.seedEstablished?j.seed:0)+consumed*(j.mode==='harvest'?.4:.6)+(tribute+contribution)*.5);eq(j.remoteFuel+j.fuelSpent+j.fuelLost+j.fuelRefunded+recoveredFuel+(j.planetaryExport?.fuelKg||0),consumed*.2+j.initialFuel+refueled);
    for(const r of linked){if(r.kind==='supply'&&r.amount>Math.max(1,(j.frontCapital+reclaimed)*HUNGER_DOMAIN_ECONOMY.fuelPerKgSecond*HUNGER_DOMAIN_ECONOMY.maximumSupplySeconds+j.provision*.5)+EPS)fail();if(r.capacity>Math.max(1,(j.frontCapital+reclaimed+j.supportFrontAtStart)*HUNGER_DOMAIN_ECONOMY.transportPerKgSecond+(allocatedProfile(j)?j.initialCapital*roleBound.freight:0))+EPS)fail();}
    if(j.planetaryExport){const e=j.planetaryExport;shape(e,['receiptId','theaterId','capitalKg','fuelKg','areaKm2','at']);if(!massProfile(j)||!destructive(j.mode)||!planetaryTheaterDefinition(e.theaterId)||planetaryTheaterDefinition(e.theaterId).domainId!==j.domainId||planetaryTheaterForGateway(s,j.siteId,j.domainId)?.id!==e.theaterId||e.receiptId!==`planetary-front-${j.id}`||!['completed','returned','retracted'].includes(j.status)||e.at<(j.endedAt??Infinity)||!s.planetaryTheaters?.theaters?.[e.theaterId])fail();num(e.at,0,s.elapsed);num(e.capitalKg,Number.MIN_VALUE);num(e.fuelKg);num(e.areaKm2,0,j.affectedArea);eq(e.areaKm2,j.affectedArea*e.capitalKg/(j.frontCapital+reclaimed+e.capitalKg));}
    if(j.status==='retracted'&&(j.frontCapital||j.remoteFuel||!reclaimed))fail();
    eq(j.cargo+j.cargoDelivered+j.cargoLost,j.mode==='harvest'?consumed*.2:(tribute+contribution)*.5);
    if(j.residentsLost!==(['harvest','convert'].includes(j.mode)?Math.floor(population(s,d)*j.affectedArea/d.areaKm2):0))fail();
    if(j.affectedArea>0&&(j.surveyProgress+EPS<j.durations.survey||j.footholdProgress+EPS<j.durations.foothold||j.mode==='steward'&&j.agreementAt===null))fail();
    if(j.effective&&(!sustained(j)||j.maintainedSeconds<=0))fail();
    if(live(j)){
      if(liveDomains.has(d.id)||j.endedAt!==null||reservationIds.has(j.reservationId))fail();liveDomains.add(d.id);reservationIds.add(j.reservationId);
      const r=s.forces?.reservations?.find(r=>r.id===j.reservationId);if(!r||r.kind!=='exploration'||r.jobId!==j.id||r.siteId!==j.siteId||r.sourceId!==j.siteId||r.actorId!=='player'||r.controllerId!=='player'||JSON.stringify(r.groupIds)!==JSON.stringify(j.groupIds))fail();eq(r.initialCapital,j.initialCapital);
      const key={survey:'surveyProgress',foothold:'footholdProgress',working:'workProgress',returning:'returnProgress'}[j.status];eq(j.phaseProgress,j[key]);if(j.status!=='returning'&&j.retreat)fail();
      if(j.status==='survey'&&(j.footholdProgress||j.workProgress||j.returnProgress)||j.status==='foothold'&&(j.surveyProgress+EPS<j.durations.survey||j.workProgress||j.returnProgress)||j.status==='working'&&(j.footholdProgress+EPS<j.durations.foothold||j.returnProgress))fail();
    }else {
      if(j.endedAt===null||s.forces?.reservations?.some(r=>r.id===j.reservationId)||j.supplies||j.cargo)fail();
      if(['completed','returned','abandoned','retracted'].includes(j.status)&&j.returnProgress+EPS<j.durations.returning)fail();
      if(j.status==='completed'&&(j.retreat||j.workProgress+EPS<j.durations.working)||j.status==='returned'&&!j.retreat||j.status==='abandoned'&&!j.seedEstablished)fail();
    }
  }
  for(const donor of raw.jobs)if(exportedMass(restoredState,donor)>donor.frontCapital*(allocatedProfile(donor)?allocation(donor.allocationId).digestion:1)+EPS)fail();
  for(const d of earthDomainsForState(s)){
    const theater=planetaryTheaterDomainTotals(s,d.id),actual=raw.domains[d.id],expected=budget(s,d,raw.stockProfile),related=raw.jobs.filter(j=>j.domainId===d.id);shape(actual,[...Object.keys(expected),...(actual.stockArithmetic===undefined?[]:['stockArithmetic']),...(actual.areaArithmetic===undefined?[]:['areaArithmetic'])]);
    expected.consumedArea=theater.consumedAreaKm2+sum(related.filter(j=>j.mode==='harvest').map(j=>j.affectedArea));expected.convertedArea=theater.convertedAreaKm2+sum(related.filter(j=>j.mode==='convert').map(j=>j.affectedArea));expected.tributeArea=sum(related.filter(j=>j.mode==='tribute').map(j=>j.affectedArea));expected.stewardArea=sum(related.filter(j=>j.mode==='steward').map(j=>j.affectedArea));
    expected.stock+=scaleReceipt(s,d.id).renewedKg-scaleReceipt(s,d.id).withdrawnKg;expected.stock-=sum(related.map(j=>j.materialConsumed))+theater.withdrawnKg;expected.civicReserve-=humanRegionalReserveSpent(s,d.id)+sum(related.map(j=>j.tributeTaken+j.civicContribution))+sum(raw.civicAid.filter(r=>r.domainId===d.id).map(r=>r.amount-r.returned));expected.residentsLost=sum(related.map(j=>j.residentsLost))+theater.residentsLost;expected.population+=scaleReceipt(s,d.id).populationDelta;expected.population-=sum(related.map(j=>j.residentsLost));expected.population+=theater.populationDelta;expected.frontCapital=sum(related.map(j=>j.frontCapital));expected.convertedCapital=sum(related.map(j=>j.convertedCapital));expected.materialWaste=sum(related.map(j=>j.materialWaste));
    // The native balance and every future source receipt share compensated
    // arithmetic; a bounded old discrepancy is frozen, never rewritten.
    if(!hungerDomainSourceArithmeticValid(restoredState,d.id)||!hungerDomainAreaArithmeticValid(restoredState,d.id))fail();
    // The domain and promoted partitions accumulate the same paid area in
    // different orders. Comparing those independent receipts needs both of
    // their existing rounding bounds, not just the domain's one-owner bound.
    // This does not change either saved receipt or the absolute habitat cap.
    const partitionAreaComparisonTolerance=planetaryAreaTolerance(d.areaKm2)+(theater.initialAreaKm2>0?planetaryAreaTolerance(theater.initialAreaKm2):0);
    for(const key of Object.keys(expected).filter(k=>k!=='surveyedAt')){num(actual[key]);if(['consumedArea','convertedArea','tributeArea','stewardArea'].includes(key)){const tolerance=['consumedArea','convertedArea'].includes(key)?partitionAreaComparisonTolerance:planetaryAreaTolerance(d.areaKm2);if(actual[key]<0||(!['consumedArea','convertedArea'].includes(key)&&Math.abs(actual[key]-expected[key])>tolerance))fail();}else if(key==='stock'){/* Independently checked above, preserving its frozen historical offset. */}else eq(actual[key],expected[key]);}
    if(actual.consumedArea+actual.convertedArea>d.areaKm2+planetaryAreaTolerance(d.areaKm2))fail();
    if(theater.initialAreaKm2+scaleArea(s,d.id)+sum(related.map(j=>live(j)&&j.status!=='returning'?j.targetArea:j.affectedArea))>d.areaKm2+planetaryAreaTolerance(d.areaKm2)||actual.civicReserve+EPS<pendingCivicCommitment({...s,hungerDomains:raw},d))fail();
    nullableTime(actual.surveyedAt);const surveyDone=related.some(j=>j.surveyProgress+EPS>=j.durations.survey)||theater.withdrawnKg>0;if(surveyDone!==(actual.surveyedAt!==null))fail();
    const bio=s.hungerBiosphere?.domains?.[d.id];if(bio){eq(actual.consumedArea,bio.consumedArea);eq(actual.convertedArea,bio.convertedArea);if(actual.surveyedAt!==null&&actual.surveyedAt!==bio.surveyedAt)fail();}
  }
  return structuredClone(raw);
}

/** A completed paid field body can become planetary anatomy without rebuying
 * its tissue. The optional source receipt preserves all original harvest proof.
 * The receiving owner must preflight its destination, then accept these exact
 * amounts once. No native source, cargo, people or earned mass is fabricated. */
export function hungerDomainsPlanetaryExportQuote(s,jobId,{capitalKg,fuelKg=0,theaterId}={}){
 const j=jobs(s).find(j=>j.id===jobId),target=s.planetaryTheaters?.theaters?.[theaterId];
 if(!j||!massProfile(j)||!destructive(j.mode)||!['completed','returned'].includes(j.status)||!j.seedEstablished||!j.effective||!target||target.domainId!==j.domainId)return bad('Use a completed, maintained consuming front in this theater’s actual source domain.');
 if(planetaryTheaterForGateway(s,j.siteId,j.domainId)?.id!==theaterId)return bad('Transfer this front into its actual gateway theater first; farther relocation needs paid planetary transport.');
 if(j.planetaryExport)return bad('This front already has its one durable planetary anatomy transfer.');
 if(!Number.isFinite(capitalKg)||capitalKg<=0||capitalKg>j.frontCapital||!Number.isFinite(fuelKg)||fuelKg<0||fuelKg>j.remoteFuel)return bad('Transfer only the actual paid tissue and stored fuel still present at this front.');
 if(exportedMass(s,j)>EPS||transports(s).some(r=>r.jobId===j.id&&underway(r)))return bad('Resolve this front’s current support claims and shipments before relocating its anatomy.');
 const t=at(s,j.siteId),why=sourceReason(s,t)||hungerDomainsGatewayOccupationReason(s,t);if(why)return bad(why);
 return {ok:true,message:'',capitalKg,fuelKg,receipt:{receiptId:`planetary-front-${j.id}`,theaterId,capitalKg,fuelKg,areaKm2:j.affectedArea*capitalKg/j.frontCapital,at:s.elapsed}};
}
export function hungerDomainsExportPlanetaryFront(s,jobId,p={}){
 const q=hungerDomainsPlanetaryExportQuote(s,jobId,p);if(!q.ok)return q;const j=jobs(s).find(j=>j.id===jobId);
 j.frontCapital-=q.capitalKg;j.remoteFuel-=q.fuelKg;j.planetaryExport={...q.receipt};s.hungerDomains.domains[j.domainId].frontCapital-=q.capitalKg;if(j.frontCapital<=EPS)j.effective=false;return q;
}
