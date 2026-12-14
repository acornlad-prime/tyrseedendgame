import {departurePreparationQuote,departurePreparationAction,departurePreparationDemands,departurePreparationWorkDemand,departurePreparationTick,departurePreparationProof,departurePreparationView,validDeparturePreparation} from './planetary-departure-preparation.js';
import {planetaryDeparturePressures} from './planetary-departure-pressures.js';
import {selectedTheaterDetailsScope} from './display-projection.js';
import {COORDINATION_MODES} from './planetary-organization-content.js';
import {regionalOrganizationState,beginRegionalOrganization,stopRegionalOrganization,validRegionalOrganization,coordinationFocusQuote,coordinationOrganizationEffects} from './planetary-organization.js';
import {planetaryExternalExportSlots,planetaryOrganReceiptSlots,planetaryExportHistory,validOrganFuelHistory,organFuelExportSerial} from './planetary-export-history.js';
import {planetaryGeographyQuote,planetaryGeographyAction,planetaryGeographyTick,planetaryGeographyView,planetaryGeographyDisplaySummary,planetaryGeographyWorkDemand,planetaryGeographyProof,validPlanetaryGeography,planetaryOrganGeographyFactor,planetaryOrganGeographyExposure,planetaryOrganGeographyConstructionRate} from './planetary-geography.js';
import {planetaryDevelopmentPhase} from './planetary-physiology.js';
import {initializeAwakeningMilestones,recordAwakeningMilestone,validAwakeningMilestones} from './planetary-milestone-news.js';
import {PLANETARY_AWAKENING as C,AWAKENING_STAGES,AWAKENING_CONTINENTS,AWAKENING_BASINS,awakeningStage,awakeningAttentionFor} from './planetary-awakening-content.js';
import {PLANETARY_THEATERS,planetaryTheaterDefinition} from './planetary-theater-content.js';
import {exportPlanetaryMetabolismQuote,exportPlanetaryMetabolismMaterial,takePlanetaryConstructionCapacity,planetaryMetabolismOperationalArteries,planetaryMetabolismReserveFloor} from './planetary-metabolism.js';
import {awakeningComponentReadiness as componentReadiness,removeAwakeningResidentFraction,payAwakeningResidentWork,settleAwakeningRepair} from './planetary-awakening-anatomy.js';
import * as substrate from './planetary-substrate.js';
import {planetaryLocalFuelMaintenance} from './planetary-local-fuel-maintenance.js';
import {createPlanetaryAwakeningHunt,planetaryAwakeningHuntQuote,planetaryAwakeningHuntAction,planetaryAwakeningHuntTick,planetaryAwakeningHuntDemands,planetaryAwakeningHuntProof,restorePlanetaryAwakeningHunt,PLANETARY_HUNT_TACTICS} from './planetary-awakening-hunt.js';

const rows=x=>Array.isArray(x)?x:[],values=x=>Object.values(x||{}),n=x=>Number.isFinite(x)?Math.max(0,x):0;
const sum=xs=>xs.reduce((a,b)=>a+n(b),0),now=s=>n(s.elapsed),model=s=>s.planetaryAwakening;
const node=(s,id)=>s.planetaryMetabolism?.nodes?.[id],good=x=>({ok:true,...x}),bad=reason=>({ok:false,reason,message:reason});
export const PLANETARY_ORGAN_MAINTENANCE = Object.freeze({reviewSeconds:10,lowSeconds:180,targetSeconds:1800,sharedFloorSeconds:180});
const EPS=1e-7,near=(a,b)=>Math.abs(a-b)<=Math.max(EPS,Math.max(Math.abs(a),Math.abs(b))*1e-10);
const clamp=x=>Math.max(0,Math.min(1,n(x))),stage=(s,id)=>rows(model(s)?.stages).find(r=>r.id===id);
const living=c=>n(c?.livingKg),held=c=>living(c),usable=c=>c.status!=='reclaimed'&&living(c)>EPS;
const holderId=id=>id;
const organFuelRate=(r,c)=>living(c)*C.upkeepPerKgSecond*(r.mode==='active'?1:C.localUpkeepFactor);
const freshMaintenance=s=>({enabled:false,nextReviewAt:now(s),lastReviewAt:null,reviewCount:0,lastResults:[]});
const huntActive=s=>rows(model(s)?.hunt?.sorties).some(r=>!['returned','lost'].includes(r.status));
const huntApi=api=>{const read={};return {...api,planetaryAwakeningHuntOrganFactor:(s,c)=>operating(s,stage(s,'predation'),c,api,read).capacityFactor};};
const nativeExportQuote=(s,id,p,api)=>(api.exportPlanetaryMetabolismQuote||exportPlanetaryMetabolismQuote)(s,id,p);
const nativeExport=(s,id,p,api)=>(api.exportPlanetaryMetabolismMaterial||exportPlanetaryMetabolismMaterial)(s,id,p);
const work=(s,id,kg,dt,api)=>(api.takePlanetaryConstructionCapacity||takePlanetaryConstructionCapacity)(s,id,kg,dt);
function create(s){return {version:C.version,startedAt:now(s),lastTickAt:now(s),serial:0,architecture:null,stages:[],firstMaturations:[],pools:{},maintenance:freshMaintenance(s),hunt:createPlanetaryAwakeningHunt(),integration:{enabled:false,mode:'parallel',startedAt:null,workedSeconds:0,activeSeconds:0,lastFactor:0,completedAt:null},lastReason:'Earth can become one body without creating another kilogram or another person.'};}
function pool(s,id){return model(s).pools[id]??(model(s).pools[id]={theaterId:id,inputKg:0,reserveKg:0,fuelKg:0,fuelSpentKg:0,lostKg:0,reclaimWasteKg:0,workKg:0,workFuelKg:0,retiredWorkKg:0,receipts:[]});}
const attentionId=(stageId,theaterId)=>`awakening:${stageId}:${theaterId}`;
function componentMap(s,api){
 const links=rows((api.planetaryMetabolismOperationalArteries||planetaryMetabolismOperationalArteries)(s)),ids=Object.keys(s.planetaryMetabolism?.nodes||{}),connected=new Map(ids.map(id=>[id,id]));
 const root=id=>{let at=id;while(connected.has(at)&&connected.get(at)!==at)at=connected.get(at);return at;};
 for(const l of links){if(!l.operational||!connected.has(l.fromId)||!connected.has(l.toId))continue;const a=root(l.fromId),b=root(l.toId);if(a!==b)connected.set(b,a);}
 return new Map(ids.map(id=>[id,root(id)]));
}
function sourceKnowledge(s,id,api){
 const k=api.planetaryCognitionKnowledgeAt?.(s,holderId(id),api);
 if(Array.isArray(k))return {geographies:[...new Set(k.map(r=>r.geography).filter(Boolean))],sources:k,available:k.length>0};
 if(k)return {geographies:rows(k.geographies||k.humanGeographies),sources:rows(k.sources),available:!!k.available||rows(k.sources).length>0||rows(k.geographies||k.humanGeographies).length>0};
 const cap=api.planetaryCognitionCapabilities?.(s,holderId(id),api);
 const sources=rows(cap?.knowledgeSources),geographies=rows(cap?.knowledgeGeographies);
 return {sources,geographies,available:sources.length>0||geographies.length>0};
}
function attentionFactor(a,id){return clamp(a?.externalFactors?.[id]??a?.rowFactors?.[id]??a?.planFactors?.[id]??0);}
function operating(s,r,c,api,read={}){
 const body=node(s,c.theaterId),p=model(s)?.pools[c.theaterId],mass=living(c);
 if(!body||!mass)return {factor:0,capacityFactor:0,constructionFactor:0,physical:0,attention:0,connection:0,reason:'The actual source body or organ tissue is absent.'};
 const physical=Math.min(clamp(body.operatingFactor),n(body.roles?.freight)/Math.max(1,mass*.002),n(body.roles?.synapse)/Math.max(1,mass*.001));
 const fuelRate=organFuelRate(r,c),fuelFactor=fuelRate?Math.min(1,n(p?.fuelKg)/fuelRate):0;
 if(r.mode==='local')return {factor:0,capacityFactor:0,constructionFactor:0,physical,attention:0,connection:0,reason:'Local life-preservation retains paid anatomy; it does not support integrated thought or advanced work.'};
 read.components??=componentMap(s,api);const cortex=stage(s,'cortex'),lobes=cortex?.mode==='active'?rows(cortex.components).filter(c=>usable(c)&&componentReadiness(s,c).mature&&n(model(s)?.pools[c.theaterId]?.fuelKg)>0):[];
 // Before the cortex exists, circulation can be built by its local supplied
 // cognition. Thereafter a severed central mantle is a real single point of
 // failure; distributed lobes retain local function on surviving components.
 const required=r.id!=='circulation'&&r.id!=='cortex';
 const connected=required?lobes.filter(l=>read.components.get(l.theaterId)===read.components.get(c.theaterId)&&n(node(s,l.theaterId)?.operatingFactor)>EPS&&living(l)>EPS):[];
 const linked=connected.map(l=>operating(s,cortex,l,api,read));
 const connection=required?(linked.length?Math.max(...linked.map(l=>l.factor)):0):1,connectionCapacity=required?(linked.length?Math.max(...linked.map(l=>l.capacityFactor)):0):1;
 read.attention??=api.planetaryCognitionAttention?.(s)||{};
 const attention=attentionFactor(read.attention,attentionId(r.id,c.theaterId));
 // Growing the senses is itself a paid situated anatomy survey. It does not
 // require a surviving human memory: the food-first grown-cortex route can
 // learn its own body. Predatory muscle control requires that real local
 // sensor record, never a fresh read of global identity receipts.
 const senseStage=stage(s,'senses'),localSense=rows(senseStage?.components).find(x=>planetaryTheaterDefinition(x.theaterId)?.domainId===planetaryTheaterDefinition(c.theaterId)?.domainId);
 const sensed=r.id==='predation'&&senseStage?.mode==='active'&&localSense&&componentReadiness(s,localSense).mature&&read.components.get(localSense.theaterId)===read.components.get(c.theaterId);
 const sensedOperation=sensed?operating(s,senseStage,localSense,api,read):null;
 const knowledgeFactor=r.id==='predation'?(sensedOperation?.factor||0):1,knowledgeCapacity=r.id==='predation'?(sensedOperation?.capacityFactor||0):1;
 const geography=planetaryOrganGeographyFactor(s,c.theaterId,read),readiness=componentReadiness(s,c),constructionFactor=Math.min(physical,fuelFactor,attention,connection,knowledgeFactor),factor=Math.min(readiness.integrityFactor*Math.min(physical,fuelFactor,attention),connection,knowledgeFactor);
 const reason=geography===0?'The explicitly chosen geographic corridor is severed or lacks actual guards. Restore that route or review another passage.':physical<.999?'Local freight, synapses or paid body support are insufficient.':fuelFactor<.999?'The organ needs actual fuel at this source.':!connection?'The cortical route is severed or its surviving mature mantle cannot operate; local life-preservation remains available.':!knowledgeFactor?'The continent’s mature sensory organ is unavailable or its actual communication route is severed.':readiness.matureMassFactor<.999?'Only surviving mature tissue supplies capacity; missing or developing repair tissue contributes none.':readiness.scaffoldFactor<.999?'Fractured local crust reduces load-bearing capacity until actual paid reconstruction.':connection<.999?'The connected cortical mantle supplies reduced surviving capacity.':knowledgeFactor<.999?'The continent’s sensory organ supplies reduced surviving capacity.':attention<.999?'Competing work receives the same shared attention; this organ runs at reduced precision.':'Surviving mature anatomy, shared attention and paid local support are functioning.';
 // Physical surviving capacity is distinct from the resident attention allocation.
 // A hunt pays its own guidance attention, without borrowing it twice.
 const capacityFactor=Math.min(readiness.integrityFactor*Math.min(physical,fuelFactor),connectionCapacity,knowledgeCapacity);
 return {factor:factor*geography,capacityFactor:capacityFactor*geography,constructionFactor:constructionFactor*geography,physical,attention,connection,reason};
}
function stageReadiness(s,r,api,read={}){const components=r.components.map(c=>({...c,...componentReadiness(s,c),operating:operating(s,r,c,api,read)}));return {...r,components,complete:components.every(c=>c.mature),repairNeeded:components.some(c=>c.livingKg<c.targetKg||n(c.scaffoldDamagedKg)>0),pendingRepairKg:sum(components.map(c=>c.pendingRepairKg)),operatingFactor:components.length?sum(components.map(c=>c.operating.factor))/components.length:0,liveKg:sum(components.map(living))};}
function availableSources(s,ids){return ids.filter(id=>node(s,id)).sort((a,b)=>n(node(s,b)?.reserveKg)-n(node(s,a)?.reserveKg));}
const anchorFeasibility=(s,id,api={})=>(api.planetarySubstrateFeasibility||substrate.planetarySubstrateFeasibility)?.(s,id,{mineralKg:2e17,waterKg:4e12,footprintKm2:2500},api)||{ok:false,reason:'Future geological capacity is not available in this projection.'};
function sensoryRoute(s,id,api={},components=null){const domain=planetaryTheaterDefinition(id)?.domainId,sense=rows(stage(s,'senses')?.components).find(c=>planetaryTheaterDefinition(c.theaterId)?.domainId===domain),network=components||componentMap(s,api),connected=!!sense&&network.has(id)&&network.get(id)===network.get(sense.theaterId);return {theaterId:sense?.theaterId||null,connected,reason:!sense?'Grow this continent’s actual sensory organ first.':connected?'The actual supplied route carries this continent’s sensory coordination.':'Build or restore an operational artery route to this continent’s actual sensory organ.'};}
function defaultSources(s,id,architecture,api={}){
 if(id==='circulation')return AWAKENING_BASINS.map(b=>availableSources(s,b.theaterIds)[0]||b.theaterIds[0]);
 if(id==='cortex'){
  const candidates=availableSources(s,PLANETARY_THEATERS.filter(t=>AWAKENING_CONTINENTS.includes(t.domainId)).map(t=>t.id));
  if(architecture!=='distributed')return candidates.slice(0,1);
  const domains=new Set();return candidates.filter(id=>{const d=planetaryTheaterDefinition(id).domainId;if(domains.has(d))return false;domains.add(d);return true;}).slice(0,3);
 }
 if(id==='predation'){const components=componentMap(s,api);return AWAKENING_CONTINENTS.map(d=>{const candidates=availableSources(s,PLANETARY_THEATERS.filter(t=>t.domainId===d).map(t=>t.id)),viable=candidates.filter(id=>anchorFeasibility(s,id,api).ok),connected=viable.filter(id=>sensoryRoute(s,id,api,components).connected),sense=rows(stage(s,'senses')?.components).find(c=>planetaryTheaterDefinition(c.theaterId)?.domainId===d);return connected.find(id=>id===sense?.theaterId)||connected[0]||viable[0]||sense?.theaterId||candidates[0];});}
 return AWAKENING_CONTINENTS.map(d=>rows(stage(s,'cortex')?.components).find(c=>planetaryTheaterDefinition(c.theaterId)?.domainId===d)?.theaterId||availableSources(s,PLANETARY_THEATERS.filter(t=>t.domainId===d).map(t=>t.id))[0]||PLANETARY_THEATERS.find(t=>t.domainId===d).id);
}
function sourceReason(id,sources,architecture){
 if(!Array.isArray(sources)||sources.some(x=>typeof x!=='string'||!planetaryTheaterDefinition(x))||new Set(sources).size!==sources.length)return 'Choose distinct actual source bodies, not a global reserve.';
 if(id==='circulation'&&(sources.length!==3||sources.some((x,i)=>!AWAKENING_BASINS[i].theaterIds.includes(x))))return 'Choose one actual body in each Atlantic, Pacific and Indian Ocean basin.';
 if(id==='cortex'&&(sources.length!==(architecture==='distributed'?3:1)||sources.some(x=>!AWAKENING_CONTINENTS.includes(planetaryTheaterDefinition(x).domainId))||architecture==='distributed'&&new Set(sources.map(x=>planetaryTheaterDefinition(x).domainId)).size!==3))return 'The ground-anchored mantle needs one supplied continental body, or three different continents for distributed lobes. Offshore brain melds and ocean circulation remain useful, but are not this fixed-ground anatomical design.';
 if(['senses','predation'].includes(id)&&(sources.length!==6||sources.some((x,i)=>planetaryTheaterDefinition(x).domainId!==AWAKENING_CONTINENTS[i])))return 'Choose a supplied source on each of the six inhabited continents.';
 return '';
}
function quoteCommit(s,p,api){
 const d=awakeningStage(p.stageId);if(!d)return bad('Choose one of the four anatomical commitments.');
 const old=stage(s,d.id),architecture=model(s)?.architecture||p.architecture||'central';
 if(d.id==='predation'&&rows(model(s)?.hunt?.sorties).some(r=>!['returned','lost'].includes(r.status)))return bad('Return or recall the actual hunting tissue before repairing its home organs; deployed material cannot be duplicated.');
 if(!['central','distributed'].includes(architecture))return bad('Choose a central mantle or distributed cortical lobes.');
 if(p.architecture&&model(s)?.architecture&&p.architecture!==model(s).architecture)return bad('The cortical design is an irreversible physical commitment.');
 if(old&&old.components.some(c=>c.pendingRepair&&!componentReadiness(s,c).pendingRepairMature))return bad('Finish the already paid repair cohort’s own construction and biological development before adding another repair. Surviving mature tissue remains available.');
 if(old&&old.components.every(c=>living(c)>=c.targetKg))return bad('No living tissue is missing. Existing development and fractured scaffold reconstruction need paid work, not another tissue purchase.');
 if(old&&old.mode==='reclaim')return bad('Finish or stop the current reclamation before committing repairs.');
 const predecessor=d.requires&&stage(s,d.requires);if(d.requires&&(!predecessor||!predecessor.components.every(c=>componentReadiness(s,c).mature)))return bad(`Mature the ${awakeningStage(d.requires).organ} before making this commitment.`);
 const formSources=Object.hasOwn(p,'source0')?Array.from({length:d.id==='cortex'?(architecture==='distributed'?3:1):d.id==='circulation'?3:6},(_,i)=>p[`source${i}`]):null;
 const sources=old?old.components.map(c=>c.theaterId):p.sources||formSources||defaultSources(s,d.id,architecture,api),reason=sourceReason(d.id,sources,architecture);if(reason)return bad(reason);
 if(d.id==='predation'){const components=componentMap(s,api);for(const id of sources){const route=sensoryRoute(s,id,api,components);if(!route.connected)return bad(`${planetaryTheaterDefinition(id).name}: ${route.reason} Minerals and anatomy stay at this ridge source; only actual paid communication can carry the sensory coordination.`);}}
 const components=sources.map((id,i)=>{
  const existing=old?.components[i],targetKg=existing?.targetKg??(d.id==='cortex'&&architecture==='distributed'?d.partKg*.5:d.partKg),structureKg=Math.max(0,targetKg-living(existing)),pool=model(s)?.pools[id],recycledKg=Math.min(structureKg,n(pool?.reserveKg)),fuelKg=targetKg*C.upkeepPerKgSecond*C.maintenanceSeconds,amountKg=structureKg-recycledKg+fuelKg,receiptId=`awakening:${n(model(s)?.serial)+1}:${d.id}:${id}`;
  const mineralKg=d.id==='predation'?(existing?.mineralKg===existing?.substrateReceipt?.mineralKg&&substrate.planetarySubstrateReceiptSatisfies(s,existing?.substrateReceipt,2e17)?0:Math.max(0,2e17-n(existing?.mineralKg))):0,waterKg=d.id==='predation'?Math.max(0,targetKg*.5-n(existing?.waterKg)):0;
  return {theaterId:id,targetKg,structureKg,recycledKg,fuelKg,amountKg,mineralKg,waterKg,receiptId,purpose:`planetary-awakening:${d.id}`,...(d.id==='predation'?{sensoryTheaterId:sensoryRoute(s,id,api).theaterId}:{})};
 });
 const details={name:old?`Repair ${d.organ}`:d.name,stageId:d.id,architecture,sources,components,costKg:sum(components.map(c=>c.amountKg)),recycledKg:sum(components.map(c=>c.recycledKg)),structureKg:sum(components.map(c=>c.structureKg)),fuelKg:sum(components.map(c=>c.fuelKg)),workKg:sum(components.map(c=>c.structureKg*C.workPerKg)),maturitySeconds:C.maturitySeconds,supportRequirements:components.map(c=>({theaterId:c.theaterId,freightKg:c.targetKg*.002,synapseKg:c.targetKg*.001,currentFreightKg:n(node(s,c.theaterId)?.roles?.freight),currentSynapseKg:n(node(s,c.theaterId)?.roles?.synapse),fuelKgPerSecond:c.targetKg*C.upkeepPerKgSecond})),description:`Irreversibly allocate real local material. Shared construction, biological development and continued fuel are required. Reclamation recovers 65% only at the original source and discards 35%. ${d.id==='cortex'?(architecture==='central'?'One efficient command mantle costs less, but a severed route isolates remote organs.':'Three lobes cost 50% more tissue and support, but separated surviving components can keep local advanced organs working.'):d.description}`};
 details.budgets=[];
 const refused=reason=>({...details,...bad(reason)});
 if(planetaryExternalExportSlots(s)<components.length)return refused('The native external-transfer account cannot fit this entire anatomical commitment. No donor was charged.');
 for(const c of components){if(!node(s,c.theaterId)||n(node(s,c.theaterId).operatingFactor)<=0)return refused(`Supply the actual source body in ${planetaryTheaterDefinition(c.theaterId).name}.`);if(c.amountKg>EPS){const q=nativeExportQuote(s,c.theaterId,c,api);if(q.budget)details.budgets.push(q.budget);if(!q.ok)return refused(`${planetaryTheaterDefinition(c.theaterId).name}: ${q.reason||q.message}`);}if(c.mineralKg||c.waterKg){const q=api.planetarySubstrateExportQuote?.(s,c.theaterId,{mineralKg:c.mineralKg,waterKg:c.waterKg,receiptId:c.receiptId,purpose:c.purpose});if(!q?.ok)return refused(`${planetaryTheaterDefinition(c.theaterId).name}: ${q?.reason||q?.message||'Extract and prepare the finite local mineral scaffold and structural water first.'}`);c.mineralKg=q.mineralKg;c.waterKg=q.waterKg;}}
 return good(details);
}

/** The dedicated organ pool and the shared body fuel store are distinct.
 * Keep the native reserve floor AND any missing shared-maintenance pack; the
 * field bill already belongs to the canonical shared bill, so never add it twice.
 * This one projection drives manual quotes, standing review and presentation. */
export function planetaryAwakeningMaintenance(s,theaterId,seconds=PLANETARY_ORGAN_MAINTENANCE.targetSeconds){
 const m=model(s),a=m?.pools?.[theaterId],b=node(s,theaterId),parts=rows(m?.stages).flatMap(r=>rows(r.components).filter(c=>c.theaterId===theaterId&&usable(c)).map(c=>({mode:r.mode,rate:organFuelRate(r,c)}))),rate=sum(parts.map(c=>c.rate));
 const shared=planetaryLocalFuelMaintenance(s,theaterId),nativeReserveFloorKg=planetaryMetabolismReserveFloor(s,theaterId),sharedShortfallKg=Math.max(0,shared.fullHolderFuelKgPerSecond*PLANETARY_ORGAN_MAINTENANCE.sharedFloorSeconds-n(b?.fuelKg)),protectedReserveKg=Math.max(nativeReserveFloorKg,sharedShortfallKg),availableReserveKg=Math.max(0,n(b?.reserveKg)-protectedReserveKg),fuelKg=n(a?.fuelKg),desiredFuelKg=rate*seconds,shortfallKg=Math.max(0,desiredFuelKg-fuelKg);
 return {theaterId,modes:[...new Set(parts.map(c=>c.mode))],fuelKg,rateKgPerSecond:rate,runwaySeconds:rate>0?fuelKg/rate:null,low:rate>0&&fuelKg<rate*PLANETARY_ORGAN_MAINTENANCE.lowSeconds,empty:rate>0&&fuelKg<=EPS,desiredFuelKg,shortfallKg,nativeReserveFloorKg,sharedFuelKg:n(b?.fuelKg),sharedRateKgPerSecond:shared.fullHolderFuelKgPerSecond,sharedShortfallKg,protectedReserveKg,availableReserveKg,amountKg:Math.min(shortfallKg,availableReserveKg)};
}
function quoteOrganSupply(s,theaterId,amountKg,api={}){
 const a=model(s)?.pools?.[theaterId];if(!a||!Number.isFinite(amountKg)||amountKg<=EPS)return bad('Choose an existing organ source and positive actual fuel mass.');
 const budget=planetaryAwakeningMaintenance(s,theaterId);
 if(amountKg>budget.availableReserveKg+EPS)return {...bad('This source lacks spendable local reserve above its protected shared field, brain, artery and substrate maintenance pack. No distant reserve or dedicated fuel is counted twice.'),budget};
 if(planetaryOrganReceiptSlots(s,theaterId)<1)return bad('This source’s bounded organ receipt account is full.');
 const receiptId=`awakening:${model(s).serial+1}:fuel:${theaterId}`,q=nativeExportQuote(s,theaterId,{amountKg,receiptId,purpose:'planetary-awakening:fuel'},api);
 return q.ok?good({...q,budget,name:'Supply this source’s organs',costKg:amountKg,description:'Convert only the named local reserve above its protected shared-maintenance pack into dedicated organ fuel. Distant reserves require their native paid transport.'}):q;
}
function maintenanceSource(s,theaterId,api={},budget=planetaryAwakeningMaintenance(s,theaterId)){
 const q=budget.shortfallKg>EPS?quoteOrganSupply(s,theaterId,budget.amountKg>EPS?budget.amountKg:budget.shortfallKg,api):null;
 return {...budget,canSupply:!!q?.ok,blockedReason:q&&!q.ok?q.reason:'',partial:!!q?.ok&&q.amountKg+EPS<budget.shortfallKg};
}
function reviewOrganMaintenance(s,api){
 const m=model(s),maintenance=m.maintenance;if(!maintenance?.enabled||now(s)<maintenance.nextReviewAt)return;
 maintenance.lastReviewAt=now(s);maintenance.nextReviewAt=now(s)+PLANETARY_ORGAN_MAINTENANCE.reviewSeconds;maintenance.reviewCount++;maintenance.lastResults=[];
 // Requote each independent payer after the previous real export. One poor
 // source cannot veto funded neighbors; the global native account can still fill.
 for(const theaterId of Object.keys(m.pools)){
  const budget=planetaryAwakeningMaintenance(s,theaterId);if(!budget.low||budget.shortfallKg<=EPS)continue;const b=maintenanceSource(s,theaterId,api,budget);
  const out=b.canSupply?planetaryAwakeningAction(s,'planetary-awakening-resupply',{theaterId,amountKg:b.amountKg},api):bad(b.blockedReason);
  const paidKg=out?.ok?n(out.amountKg):0;
  maintenance.lastResults.push({theaterId,requestedKg:b.shortfallKg,paidKg,receiptId:out?.ok?out.receipt.id:null,reason:out?.ok?(paidKg+EPS<b.shortfallKg?'Partly funded: the protected shared-maintenance pack leaves insufficient reserve for the full organ target.':'The source paid its exact organ-only shortfall.'):(out?.reason||'The native source could not fund its organ pool.')});
 }
}

export function planetaryAwakeningQuote(s,action,p={},api={}){
 if(!action.startsWith('planetary-awakening-'))return null;
 const preparation=departurePreparationQuote(s,action,p,api);if(preparation)return preparation;
 const hunt=planetaryAwakeningHuntQuote(s,action,p,huntApi(api));if(hunt)return hunt;
 if(action==='planetary-awakening-maintain'&&p.enabled===false&&model(s)?.maintenance?.enabled)return good({enabled:false,name:'Disable installed-organ maintenance',costKg:0,description:'Stop future automatic organ top-ups. Existing dedicated fuel remains; spent fuel is not refunded. Manual source-local supply remains available.'});
 if(s.ending)return bad('This historical life is finished. Continue a genuine pre-terminal campaign to grow a thinking Earth.');
 if(!s.planetaryInvasion)return bad('Establish the actual planetary invasion and supplied theater bodies first.');
 const geography=planetaryGeographyQuote(s,action,p,api);if(geography)return geography;
 if(action==='planetary-awakening-commit')return quoteCommit(s,p,api);
 const m=model(s);if(!m)return bad('Commit the first situated ocean anatomy before directing the planetary body.');
 if(action==='planetary-awakening-development'){
  const r=stage(s,p.stageId);if(!r||!['protected','rapid'].includes(p.mode)||r.components.every(c=>componentReadiness(s,c).mature)||p.mode===r.developmentMode)return bad('Choose a different development mode for a still-developing organ stage.');
  const sources=r.components.map(c=>({theaterId:c.theaterId,fuelKg:p.mode==='protected'?Math.max(0,living(c)-componentReadiness(s,c).matureKg)*.002:0}));if(sources.some(c=>c.fuelKg>n(model(s).pools[c.theaterId]?.fuelKg)))return bad('Pay protective sheathing from each actual organ fuel pool.');
  return good({stageId:r.id,mode:p.mode,name:p.mode==='protected'?'Stagger and protect paid organ growth':'Expose rapid organ development',costKg:sum(sources.map(c=>c.fuelKg)),sources,sheathReadyAt:now(s)+30,description:p.mode==='protected'?'Each organ source spends its own fuel on protective sheathing. Construction uses60% work; exposure is halved only after30seconds and while actually supplied. Full work, fuel and biological age remain required.':'Full construction speed; still-unsheathed growth has double externally applied exposure, bounded by the actual attack damage budget.'});
 }
 if(action==='planetary-awakening-mode'){
  const r=stage(s,p.stageId);if(!r||!['active','local','reclaim'].includes(p.mode))return bad('Choose existing anatomy and a supported operating mode.');
  if(r.mode===p.mode)return bad('That is already the current operating mode.');
  const sources=r.components.map(c=>({theaterId:c.theaterId,currentUpkeepKgPerSecond:organFuelRate(r,c),projectedUpkeepKgPerSecond:organFuelRate({...r,mode:p.mode},c)}));
  return good({stageId:r.id,mode:p.mode,sources,name:p.mode==='local'?'Keep only local life-preservation':p.mode==='reclaim'?'Reclaim the actual located tissue':'Resume integrated work',description:p.mode==='reclaim'?'Shared local work reclaims 65% into source-local reusable material. 35% is permanently lost; cortical design cannot be undone.':p.mode==='active'?'Resume construction and integrated operation of this paid organ stage. Full source-local organ upkeep and shared attention resume; retained tissue and work are not completed or repaired by this order.':'Paid partial tissue and work stay in place. Local life-preservation uses one quarter of normal upkeep, stops construction and contributes no integrated operation.'});
 }
 if(action==='planetary-awakening-maintain'){
  if(typeof p.enabled!=='boolean')return bad('Explicitly enable or disable installed planetary organ maintenance.');
  if(p.enabled===!!m.maintenance?.enabled)return bad('That is already the installed-organ maintenance setting.');
  if(!Object.keys(m.pools).length)return bad('Install actual planetary organs before maintaining their fuel pools.');
  const sources=Object.keys(m.pools).map(id=>maintenanceSource(s,id,api)),low=sources.filter(b=>b.low),payableKg=sum(low.filter(b=>b.canSupply).map(b=>b.amountKg));
  return good({enabled:p.enabled,name:'Maintain installed planetary organs',costKg:0,payableKg,sources,description:'Opt in to reviews every 10 native seconds. Only installed organ pools below 180 seconds are topped toward 1,800 seconds at their current operating modes. Each source pays its own available reserve, preserving the native reserve floor and 180 seconds of shared field, brain, artery and substrate maintenance. An underfunded source receives only what it can actually pay; other sources continue independently. This grows no anatomy, moves no material and supplies no hunting or work fuel. Disable at any time; spent fuel is not refunded.'});
 }
 if(action==='planetary-awakening-resupply')return quoteOrganSupply(s,p.theaterId,p.amountKg,api);
 if(action==='planetary-awakening-supply-all'){
  const seconds=p.seconds??1800;if(!Number.isFinite(seconds)||seconds<=0||seconds>7200)return bad('Choose a bounded source-local organ supply of at most 7,200 native seconds.');
  const supplies=Object.keys(m.pools).map(theaterId=>({theaterId,amountKg:planetaryAwakeningMaintenance(s,theaterId,seconds).shortfallKg})).filter(r=>r.amountKg>EPS);
  if(!supplies.length)return bad('Every current anatomical source already holds this bounded organ-only supply.');
  if(planetaryExternalExportSlots(s)<supplies.length)return bad('The native external-transfer account cannot fit this whole bounded commitment.');
  for(const p of supplies){const q=quoteOrganSupply(s,p.theaterId,p.amountKg,api);if(!q.ok)return bad(`${planetaryTheaterDefinition(p.theaterId).name}: ${q.reason||q.message}`);Object.assign(p,q);}
  return good({name:'Supply the existing planetary organs',seconds,supplies,costKg:sum(supplies.map(r=>r.amountKg)),description:'Each source pays only its own exact shortfall. This covers organ upkeep, not neural bodies, existing field anatomy, substrate works, hunting fuel or repairs. No material moves between theaters.'});
 }
 if(action==='planetary-awakening-focus'||action==='planetary-awakening-focus-stop'){
  const f=m.focus,c=rows(stage(s,'cortex')?.components).find(c=>c.theaterId===p.theaterId);
  if(action==='planetary-awakening-focus-stop')return f?.organization?.job?good({theaterId:f.theaterId,name:'Stop synchronization rebuild'}):bad('No synchronization rebuild is active.');
  if(huntActive(s))return bad('Return deployed hunting anatomy before rebuilding its synchronization hub.');
  if(f&&f.theaterId!==p.theaterId)return bad('Rebuild the existing synchronization hub at its actual source.');
  const q=coordinationFocusQuote(c,f?.organization,p.mode,n(m.pools[p.theaterId]?.fuelKg));return {...q,theaterId:p.theaterId,costKg:q.setupFuelKg,name:'Rebuild operational synchronization'};
 }
 if(action==='planetary-awakening-integrate'){
  const switching=m.integration.enabled,mode=p.mode||(switching?null:'sequential');if(!['parallel','sequential'].includes(mode))return bad('Choose simultaneous or slower sequential coordination explicitly.');
  if(switching&&mode===m.integration.mode)return bad('That is already the current coordination mode.');
  if(huntActive(s))return bad('Return or recall the active hunting anatomy before changing planetary coordination. The deployed hunt keeps its actual guidance workload.');
  if(switching){
   if(!m.architecture||!rows(stage(s,'cortex')?.components).some(usable))return bad('Retain actual living cortical anatomy before changing planetary coordination.');
  }else{const proof=planetaryAwakeningProof(s,api,{ignoreIntegration:true});if(proof.structuralBlockers.length)return bad(proof.structuralBlockers[0]);}
  return good({mode,switching,name:switching?(mode==='parallel'?'Switch to simultaneous coordination':'Switch to deliberate waves'):(mode==='parallel'?'Unfurl the whole planetary body':'Unfurl the body in deliberate waves'),attentionDemand:awakeningAttentionFor(C.integrationEquivalentWorkload/(mode==='sequential'?4:1)),duration:C.integrationSeconds*(mode==='sequential'?4:1),description:(switching?'Changing coordination resets sustained coherence, not paid organs, construction, fuel accounts or cumulative worked time. Live support must rebuild coherence. ':'Bring the remade Earth itself into outward-reaching predatory action. ')+ 'Simultaneous coordination uses an eight-billion-equivalent workload for 180 supported seconds; deliberate waves use two billion for 720 supported seconds. Luna is optional. The already observed finite object remains the actual hunt, not a surprise new enemy.'});
 }
 return bad('Unknown planetary anatomy order.');
}
export function planetaryAwakeningAction(s,action,p={},api={}){
 if(['planetary-awakening-prepare','planetary-awakening-prepare-stop','planetary-awakening-prepare-resume'].includes(action))return departurePreparationAction(s,action,p,api);
 if(['planetary-awakening-hunt','planetary-awakening-recall','planetary-awakening-survey','planetary-awakening-hunt-commit','planetary-awakening-jettison'].includes(action))return planetaryAwakeningHuntAction(s,action,p,huntApi(api));
 const q=planetaryAwakeningQuote(s,action,p,api);if(!q||!q.ok)return q;
 if(['planetary-awakening-gateway','planetary-awakening-corridor','planetary-awakening-original','planetary-awakening-development'].includes(action)&&p.confirm!==true)return bad('Confirm this actual situated commitment.');
 if((action==='planetary-awakening-commit'||action==='planetary-awakening-integrate'||action==='planetary-awakening-mode'&&p.mode==='reclaim')&&p.confirm!==true)return bad('Confirm the irreversible physical allocation and its actual local costs.');
 s.planetaryAwakening??=create(s);const m=model(s);
 if(['planetary-awakening-gateway','planetary-awakening-corridor','planetary-awakening-original'].includes(action)){const result=planetaryGeographyAction(s,action,p,api);if(result?.ok)m.serial++;return result;}
 if(action==='planetary-awakening-development'){const r=stage(s,p.stageId);for(const c of q.sources){const a=pool(s,c.theaterId);a.fuelKg-=c.fuelKg;a.fuelSpentKg+=c.fuelKg;}r.developmentMode=p.mode;r.developmentReadyAt=q.sheathReadyAt;return good({message:q.name});}
 if(action==='planetary-awakening-commit'){
  // All donors were quoted before mutation. Exact owner receipts are required;
  // no partial export is silently promoted to completed structure.
  for(const c of q.components){const out=nativeExport(s,c.theaterId,c,api);if(!out?.ok)throw Error('A quoted planetary anatomical source changed before its atomic commitment.');const a=pool(s,c.theaterId);a.inputKg+=c.amountKg;a.receipts.push(out.receipt);a.reserveKg-=c.recycledKg;a.fuelKg+=c.fuelKg;if(c.mineralKg||c.waterKg){const substrate=api.exportPlanetarySubstrate?.(s,c.theaterId,{mineralKg:c.mineralKg,waterKg:c.waterKg,receiptId:c.receiptId,purpose:c.purpose});if(!substrate?.ok)throw Error('A quoted local mineral/water source changed before its atomic commitment.');c.substrateReceipt=substrate.receipt;c.mineralKg=substrate.receipt.mineralKg;c.waterKg=substrate.receipt.waterKg;}}
  let r=stage(s,q.stageId);if(!r){r={id:q.stageId,startedAt:now(s),mode:'active',components:[]};m.stages.push(r);}
  q.components.forEach((c,i)=>{const old=r.components[i];if(old){settleAwakeningRepair(s,old);if(c.structureKg>0){old.pendingRepair={livingKg:c.structureKg,workKg:0,startedAt:now(s),receiptId:c.receiptId,initialKg:c.structureKg,removedKg:0,recycledKg:c.recycledKg};old.livingKg+=c.structureKg;}old.status=componentReadiness(s,old).mature?'mature':'developing';old.lastReason='Surviving mature tissue retains its age. Only the new repair cohort needs its own paid work and biological development.';}else r.components.push({theaterId:c.theaterId,targetKg:c.targetKg,livingKg:c.structureKg,mineralKg:c.mineralKg,waterKg:c.waterKg,substrateReceipt:c.substrateReceipt||null,workKg:0,reclaimWorkKg:0,exerciseWorkKg:0,startedAt:now(s),status:'developing',operatingFactor:0,lastReason:'Paid located tissue is developing through shared work and biological time.'});});
  r.mode='active';if(q.stageId==='cortex')m.architecture=q.architecture;m.serial++;return good({message:`${awakeningStage(q.stageId).name}: the actual local material is committed.`,stageId:q.stageId});
 }
 if(action==='planetary-awakening-mode'){stage(s,p.stageId).mode=p.mode;return good({message:q.name});}
 if(action==='planetary-awakening-maintain'){m.maintenance??=freshMaintenance(s);m.maintenance.enabled=q.enabled;if(q.enabled)m.maintenance.nextReviewAt=now(s);return good({message:q.enabled?'Installed-organ maintenance is enabled. Low pools are reviewed independently using actual current-mode costs and local reserves.':'Installed-organ maintenance is disabled. Existing fuel stays in place; spent fuel is not refunded.'});}
 if(action==='planetary-awakening-resupply'){const out=nativeExport(s,q.theaterId,q,api);if(!out.ok)return out;const a=pool(s,q.theaterId);a.inputKg+=q.amountKg;a.fuelKg+=q.amountKg;a.receipts.push(out.receipt);m.serial++;return good({message:'The named source now holds the exact dedicated fuel supply.',amountKg:q.amountKg,receipt:out.receipt});}
 if(action==='planetary-awakening-supply-all'){for(const p of q.supplies){const out=nativeExport(s,p.theaterId,p,api);if(!out?.ok)throw Error('The quoted source-local support commitment changed during its atomic transfer.');const a=pool(s,p.theaterId);a.inputKg+=p.amountKg;a.fuelKg+=p.amountKg;a.receipts.push(out.receipt);}m.serial++;return good({message:'Each actual anatomical source funded its own bounded organ supply. No reserve was teleported.'});}
 if(action==='planetary-awakening-focus'){const a=pool(s,q.theaterId);a.fuelKg-=q.setupFuelKg;a.fuelSpentKg+=q.setupFuelKg;m.focus??={theaterId:q.theaterId,organization:regionalOrganizationState()};beginRegionalOrganization(m.focus.organization,q,now(s),q.setupFuelKg);m.integration.activeSeconds=0;m.integration.completedAt=null;return good({message:'Paid synchronization rebuilding begins at its cortical hub; coherence must rebuild.'});}
 if(action==='planetary-awakening-focus-stop')return stopRegionalOrganization(m.focus.organization);
 if(action==='planetary-awakening-integrate'){if(q.switching){m.integration.activeSeconds=0;m.integration.completedAt=null;m.integration.lastFactor=0;}m.integration.enabled=true;m.integration.mode=q.mode;m.integration.startedAt??=now(s);return good({message:q.switching?'Coordination changed. Sustained coherence must rebuild; paid anatomy, cumulative work and actual accounts remain.':'The world begins sustained integration; every moment still needs paid live support.'});}
 return bad('This anatomical order has no owner.');
}

/** Resident anatomy only: deployed hunting loans and dedicated source-local
 * fuel/reserves are different owners. A blast fractures scaffold, not elements;
 * thermal/radiation injury removes living tissue, never mineral or water. */
export function planetaryAwakeningLocatedMass(s,theaterId,{cortexOnly=false,excludeCortex=false,scaffold=false}={}){
 const parts=rows(model(s)?.stages).filter(r=>(!cortexOnly||r.id==='cortex')&&(!excludeCortex||r.id!=='cortex')).flatMap(r=>r.components).filter(c=>c.theaterId===theaterId);
 return {livingKg:sum(parts.map(living)),scaffoldKg:scaffold?sum(parts.map(c=>Math.max(0,n(c.mineralKg)-n(c.scaffoldDamagedKg)))):0};
}
export function damagePlanetaryAwakening(s,theaterId,budgetKg,sourceId,options={}){
 if(!Number.isFinite(budgetKg)||budgetKg<0||typeof sourceId!=='string'||!sourceId)return bad('Name actual located anatomy and finite observed damage.');
 const exposure=options.exposureFraction??1;if(!Number.isFinite(exposure)||exposure<0||exposure>1)return bad('Use a bounded local exposure.');
 const parts=rows(model(s)?.stages).filter(r=>(!options.cortexOnly||r.id==='cortex')&&(!options.excludeCortex||r.id!=='cortex')).flatMap(r=>r.components).filter(c=>c.theaterId===theaterId),q=planetaryAwakeningLocatedMass(s,theaterId,options),total=q.livingKg+q.scaffoldKg,fraction=total?Math.min(exposure,budgetKg/total):0;
 let lostKg=0,scaffoldDamagedKg=0,retiredWorkKg=0;
 for(const c of parts){const r=rows(model(s)?.stages).find(r=>r.components.includes(c)),phase=planetaryDevelopmentPhase({createdAt:c.startedAt,readyAt:c.startedAt+C.maturitySeconds,workKg:c.workKg,requiredWorkKg:living(c)*C.workPerKg},now(s),componentReadiness(s,c).mature?'legacy':r?.developmentMode==='protected'&&(now(s)<r.developmentReadyAt||n(model(s)?.pools[theaterId]?.fuelKg)<=0||n(node(s,theaterId)?.operatingFactor)<=0)?'legacy':r?.developmentMode),localFraction=Math.min(1,total?budgetKg/total:0,exposure*phase.exposureFactor*planetaryOrganGeographyExposure(s,theaterId)),loss=living(c)*localFraction,retired=c.workKg*localFraction,broken=options.scaffold?Math.max(0,n(c.mineralKg)-n(c.scaffoldDamagedKg))*localFraction:0;if(!(loss+broken>0))continue;
  removeAwakeningResidentFraction(c,localFraction);const a=pool(s,theaterId);a.lostKg+=loss;a.retiredWorkKg+=retired;lostKg+=loss;retiredWorkKg+=retired;
  if(broken){c.scaffoldDamagedKg=n(c.scaffoldDamagedKg)+broken;c.scaffoldDamageTotalKg=n(c.scaffoldDamageTotalKg)+broken;c.scaffoldRepairWorkKg=n(c.scaffoldRepairWorkKg);scaffoldDamagedKg+=broken;}
  settleAwakeningRepair(s,c);c.status=componentReadiness(s,c).mature?'mature':'developing';c.operatingFactor=Math.min(c.operatingFactor,componentReadiness(s,c).integrityFactor);c.lastReason=broken?'A local blast fractured load-bearing crust and injured resident tissue. The same material remains; repair needs paid local work.':'Observed local injury removed actual organ tissue and its share of paid work. Surviving anatomy and source-local supplies remain.';
 }
 return good({lostKg,scaffoldDamagedKg,damagedKg:lostKg+scaffoldDamagedKg,retiredWorkKg,sourceId});
}

export function planetaryAwakeningAttentionDemands(s){
 const independent=departurePreparationDemands(s),result=[];for(const r of rows(model(s)?.stages)){if(r.mode!=='active')continue;const d=awakeningStage(r.id),precision=d.workloadPerKg*d.precision*(r.id==='cortex'&&model(s).architecture==='distributed'?1.15:1),basal=model(s)?.integration.mode==='sequential'?.075:.3;
  for(const c of r.components){if(!usable(c))continue;const matureKg=componentReadiness(s,c).matureKg,activeKg=Math.max(0,living(c)-matureKg)+matureKg*basal;result.push({id:attentionId(r.id,c.theaterId),holderId:holderId(c.theaterId),theaterId:c.theaterId,category:'projects',demand:awakeningAttentionFor(activeKg*precision),weight:1});}
 }
 const m=model(s),cortex=stage(s,'cortex'),hunt=planetaryAwakeningHuntDemands(s);
 // Hunting is this body's actual coordinated act. Do not charge an identical
 // integration workload a second time while its limbs are away. Basal organ
 // allocations and task-specific guidance still share native attention once.
 if(hunt.length){const requested=sum(hunt.map(r=>r.demand)),additional=Math.max(0,requested-sum(result.map(r=>r.demand)));return [...independent,...result,...hunt.map(r=>({...r,demand:requested?additional*r.demand/requested:0}))];}
 if(m?.integration.enabled&&cortex){const demand=Math.max(0,awakeningAttentionFor(C.integrationEquivalentWorkload/(m.integration.mode==='sequential'?4:1))*focusEffects(s).attention-sum(result.map(r=>r.demand))),count=cortex.components.length;for(const c of cortex.components)result.push({id:`awakening:integration:${c.theaterId}`,holderId:holderId(c.theaterId),theaterId:c.theaterId,category:'projects',demand:demand/count,weight:1});}
 return [...independent,...result];
}

export function planetaryAwakeningWorkDemand(s,theaterId,api={}){
 const native=node(s,theaterId);if(!native||n(native.operatingFactor)<=0||n(native.fuelKg)<=0)return 0;
 let demand=planetaryGeographyWorkDemand(s,theaterId)+departurePreparationWorkDemand(s,theaterId);const focus=model(s)?.focus;if(focus?.theaterId===theaterId&&focus.organization.job)demand+=Math.max(0,focus.organization.job.requiredWorkKg-focus.organization.job.workKg);for(const r of rows(model(s)?.stages))for(const c of r.components){if(c.theaterId!==theaterId||!usable(c)||n(model(s)?.pools[theaterId]?.fuelKg)<=0)continue;if(r.mode==='active')demand+=n(c.scaffoldDamagedKg)*C.workPerKg;if(r.mode==='reclaim')demand+=living(c)*C.reclaimWorkPerKg/120;else if(r.mode==='active'&&(c.constructionFactor??c.operatingFactor)>0){demand+=Math.min(Math.max(0,living(c)*C.workPerKg-c.workKg),c.targetKg*C.workPerKg/C.maturitySeconds*planetaryOrganGeographyConstructionRate(s,c.theaterId));if(r.id==='predation'&&model(s).integration.enabled&&!huntActive(s)&&rows(model(s).stages).every(a=>a.mode==='active'&&a.components.every(b=>componentReadiness(s,b).mature)))demand+=living(c)*.0002;}}
 for(const r of rows(model(s)?.hunt?.sorties).filter(r=>['intercepting','surveying'].includes(r.status)))for(const l of r.loans)if(l.theaterId===theaterId)demand+=l.livingKg*.0001;return demand;
}

export function planetaryAwakeningTick(s,dt,api={}){
 const m=model(s);if(!m||s.ending||!Number.isFinite(dt)||dt<=0)return;
 const seconds=Math.min(dt,Math.max(0,now(s)-m.lastTickAt));if(!seconds)return;initializeAwakeningMilestones(s);m.lastTickAt=now(s);reviewOrganMaintenance(s,api);planetaryGeographyTick(s,seconds,api);const read={};
 for(const r of m.stages)for(const c of r.components){
  const a=pool(s,c.theaterId);if(!usable(c))continue;
  if(r.mode==='reclaim'){
   const upkeep=organFuelRate(r,c)*seconds,paidFuel=Math.min(upkeep,a.fuelKg);a.fuelKg-=paidFuel;a.fuelSpentKg+=paidFuel;const supported=Math.min(n(node(s,c.theaterId)?.operatingFactor),upkeep?paidFuel/upkeep:0),lost=living(c)*Math.min(1,C.starvationLossPerSecond*seconds*(1-supported)),discarded=living(c)?c.workKg*lost/living(c):0;removeAwakeningResidentFraction(c,living(c)?lost/living(c):0);a.lostKg+=lost;a.retiredWorkKg+=discarded;const request=living(c)*C.reclaimWorkPerKg,result=work(s,c.theaterId,request,seconds,api),used=Math.min(request,n(result?.amountKg)),removed=used/C.reclaimWorkPerKg,fraction=living(c)?removed/living(c):0;
   c.reclaimWorkKg+=used;a.workKg+=used;a.workFuelKg+=used*.008;a.retiredWorkKg+=c.workKg*fraction;removeAwakeningResidentFraction(c,fraction);a.reserveKg+=removed*C.reclaimYield;a.reclaimWasteKg+=removed*(1-C.reclaimYield);c.operatingFactor=0;c.constructionFactor=0;c.status=living(c)>EPS?'reclaiming':'reclaimed';c.lastReason=removed?'Shared work recovers actual tissue at its original source; 35% is lost.':result?.reason||'Reclamation is waiting for paid local work.';continue;
  }
  const op=operating(s,r,c,api,read),mass=living(c),demand=organFuelRate(r,c)*seconds,paid=Math.min(demand,a.fuelKg);a.fuelKg-=paid;a.fuelSpentKg+=paid;
  const physicalSupport=Math.min(op.physical,demand?paid/demand:0);if(physicalSupport<1-EPS){const loss=mass*Math.min(1,C.starvationLossPerSecond*seconds*(1-physicalSupport));const discarded=mass?c.workKg*loss/mass:c.workKg;removeAwakeningResidentFraction(c,mass?loss/mass:1);a.retiredWorkKg+=discarded;a.lostKg+=loss;}
  c.operatingFactor=Math.min(op.factor,physicalSupport);c.constructionFactor=Math.min(op.constructionFactor,physicalSupport);c.lastReason=op.reason;
  if(r.mode==='active'&&c.constructionFactor>0){const remaining=Math.max(0,living(c)*C.workPerKg-c.workKg),request=Math.min(remaining,c.targetKg*C.workPerKg/C.maturitySeconds*seconds*planetaryOrganGeographyConstructionRate(s,c.theaterId,read)*c.constructionFactor*planetaryDevelopmentPhase({createdAt:c.startedAt,readyAt:c.startedAt+C.maturitySeconds,workKg:c.workKg,requiredWorkKg:living(c)*C.workPerKg},now(s),r.developmentMode).workFactor),result=work(s,c.theaterId,request,seconds,api),used=payAwakeningResidentWork(c,Math.min(remaining,n(result?.amountKg)));a.workKg+=used;a.workFuelKg+=used*.008;
  }
  // Local supplied reconstruction remains possible even when the broken
  // scaffold cannot operate its advanced muscle or sensory route.
  if(r.mode==='active'&&n(c.scaffoldDamagedKg)>0){const request=c.scaffoldDamagedKg*C.workPerKg*Math.min(physicalSupport,op.attention),result=work(s,c.theaterId,request,seconds,api),used=Math.min(request,n(result?.amountKg));c.scaffoldDamagedKg=Math.max(0,c.scaffoldDamagedKg-used/C.workPerKg);c.scaffoldRepairWorkKg=n(c.scaffoldRepairWorkKg)+used;a.workKg+=used;a.workFuelKg+=used*.008;}
  settleAwakeningRepair(s,c);c.status=componentReadiness(s,c).mature?'mature':'developing';recordAwakeningMilestone(s,r,c);
 }
 departurePreparationTick(s,seconds,api);
 advanceFocus(s,seconds,api);
 planetaryAwakeningHuntTick(s,seconds,huntApi(api));
 if(m.integration.enabled){
  const proof=planetaryAwakeningProof(s,api,{ignoreIntegration:true}),attention=read.attention||api.planetaryCognitionAttention?.(s)||{},cortex=stage(s,'cortex'),attentionRatio=Math.min(...rows(cortex?.components).map(c=>attentionFactor(attention,`awakening:integration:${c.theaterId}`)));let exerciseFactor=1;
  // Integration is an actual coordinated muscular contraction and unfurling,
  // not merely waiting for a timer. Every continental mantle spends the same
  // local freight/synaptic work and processing fuel that other jobs need.
  if(!huntActive(s)&&!proof.structuralBlockers.length)for(const c of rows(stage(s,'predation')?.components)){const demand=living(c)*.0002*seconds,result=work(s,c.theaterId,demand,seconds,api),paid=Math.min(demand,n(result?.amountKg));c.exerciseWorkKg+=paid;pool(s,c.theaterId).workKg+=paid;pool(s,c.theaterId).workFuelKg+=paid*.008;exerciseFactor=Math.min(exerciseFactor,demand?paid/demand:0);}
  const focus=focusEffects(s,rows(cortex?.components).map(c=>attentionFactor(attention,`awakening:integration:${c.theaterId}`))),factor=huntActive(s)||proof.structuralBlockers.length?0:Math.min(proof.operatingFactor,focus.support,exerciseFactor);
  m.integration.lastFactor=Number.isFinite(factor)?factor:0;m.integration.workedSeconds+=seconds*m.integration.lastFactor;if(focus.rate>1)m.integration.focusBonusUnits=n(m.integration.focusBonusUnits)+seconds*(focus.rate-1)*Math.max(0,2*m.integration.lastFactor-1)/(m.integration.mode==='sequential'?4:1);
  // A brief degraded frame never throws away the whole campaign. Only the
  // unsupported portion loses coherence, and paid construction is untouched.
  const progression=seconds*focus.rate/(m.integration.mode==='sequential'?4:1);m.integration.activeSeconds=Math.max(0,Math.min(C.integrationSeconds,m.integration.activeSeconds+progression*(2*m.integration.lastFactor-1)));
  const ready=m.integration.activeSeconds>=C.integrationSeconds-EPS&&m.integration.lastFactor>.5;
  if(ready){m.integration.completedAt??=now(s);m.lastReason='Earth itself is one thinking predatory organism. Continental capture ridges and launch folds turn outward together.';}else m.lastReason=proof.structuralBlockers[0]||`Shared integration is ${(100*m.integration.lastFactor).toFixed(1)}% supplied; paid anatomical progress remains.`;
 }
}

export function planetaryAwakeningProof(s,api={},options={}){
 const m=model(s),read={},stages=rows(m?.stages).map(r=>stageReadiness(s,r,api,read)),all=stages.flatMap(r=>r.components),blockers=[];
 for(const d of AWAKENING_STAGES){const r=stages.find(r=>r.id===d.id);if(!r?.complete)blockers.push(`Finish the paid ${d.organ} and its biological development.`);else if(r.mode!=='active')blockers.push(`Return the ${d.organ} from local life-preservation or reclamation to integrated operation.`);}
 read.components??=componentMap(s,api);const roots=new Set(all.filter(c=>c.mature).map(c=>read.components.get(c.theaterId)));if(roots.size>1)blockers.push('Join the surviving Earth organs through actual operational arteries. Distributed local operation is not yet one planetary body.');
 const lunar=api.planetaryLunarProof?.(s,api)||null;
 const world=api.planetaryAwakeningWorldProof?.(s,api);if(!world?.ready)blockers.push(world?.reason||rows(world?.blockers)[0]||'Resolve the remaining resistance, harvest and human outcomes on Earth first.');
 const hunt=planetaryAwakeningHuntProof(s);if(!options.ignoreIntegration&&!hunt.completed)blockers.push(hunt.observed?'Complete a real capture and return from the already observed finite object.':'Mature the continental senses to observe the actual predatory encounter.');
 const preparation=departurePreparationProof(s),geographyProof=planetaryGeographyProof(s),inputs=preparation.inputKg+sum(values(m?.pools).map(p=>p.inputKg))+geographyProof.inputKg,structure=preparation.structureKg+sum(all.map(held)),reserve=sum(values(m?.pools).map(p=>p.reserveKg)),fuel=preparation.fuelKg+sum(values(m?.pools).map(p=>p.fuelKg)),loss=preparation.lostKg+sum(values(m?.pools).map(p=>p.lostKg+p.reclaimWasteKg)),spent=preparation.fuelSpentKg+sum(values(m?.pools).map(p=>p.fuelSpentKg))+geographyProof.spentKg,heldKg=structure+reserve+fuel+hunt.mobileOrganicKg+hunt.mobileFuelKg+geographyProof.heldKg;
 const operatingFactor=all.length?Math.min(...all.map(c=>c.operating.factor)):0,structuralBlockers=[...blockers];
 if(operatingFactor<=.5)blockers.push(all.find(c=>c.operating.factor<=.5)?.operating.reason||'Supply enough surviving planetary anatomy for positive net coherence.');
 const integration=m?.integration||{enabled:false,activeSeconds:0,lastFactor:0,completedAt:null};if(!options.ignoreIntegration&&(integration.activeSeconds<C.integrationSeconds-EPS||integration.lastFactor<=.5))blockers.push('Sustain the actual planetary mind and coordinated predatory anatomy through 180 actually earned coherence units, with current positive net coherence.');
 return {active:!!m,architecture:m?.architecture||null,stages,lunar,hunt,world,preparation,structuralBlockers,blockers,operatingFactor,integration:{...integration,focus:structuredClone(m?.focus||null),focusEffects:focusEffects(s),requiredSeconds:C.integrationSeconds},inputKg:inputs,heldKg,structureKg:structure,mineralScaffoldKg:sum(all.map(c=>c.mineralKg)),damagedScaffoldKg:sum(all.map(c=>c.scaffoldDamagedKg)),scaffoldRepairWorkKg:sum(all.map(c=>c.scaffoldRepairWorkKg)),structuralWaterKg:sum(all.map(c=>c.waterKg)),predatoryTissueKg:sum(rows(stage(s,'predation')?.components).map(living)),predatoryExerciseWorkKg:sum(all.map(c=>c.exerciseWorkKg)),recoverableKg:reserve,fuelKg:fuel,lostKg:loss,fuelSpentKg:spent,balanceErrorKg:inputs-heldKg-loss-spent,conserved:near(inputs,heldKg+loss+spent)&&hunt.conserved&&geographyProof.conserved&&preparation.conserved,ready:!!m&&!blockers.length,peopleCreated:0,humanKnowledgeCreated:0,irreversible:true};
}
export function planetaryAwakeningObjective(s,api={}){return awakeningObjectiveFromProof(planetaryAwakeningProof(s,api));}
function awakeningObjectiveFromProof(p){if(p.ready)return {title:'Earth looks outward',description:'Earth itself is a thinking predatory creature, remade into continental muscles, capture ridges and launch folds.'};const missing=AWAKENING_STAGES.find(d=>!p.stages.find(r=>r.id===d.id)?.complete);return {title:missing?.name||'Let Earth become one thought',description:p.blockers[0]||'Keep the living planetary workload supplied.'};}
export function planetaryAwakeningView(s,api={}, {displayRequest=null}={}){
 const proof=planetaryAwakeningProof(s,api),components=componentMap(s,api),sources=PLANETARY_THEATERS.filter(t=>node(s,t.id)).map(t=>({id:t.id,name:t.name,domainId:t.domainId,latitude:t.latitude,longitude:t.longitude,reserveKg:n(node(s,t.id).reserveKg),fuelKg:n(model(s)?.pools[t.id]?.fuelKg),recoverableKg:n(model(s)?.pools[t.id]?.reserveKg),futureAnchor:AWAKENING_CONTINENTS.includes(t.domainId)?anchorFeasibility(s,t.id,api):null,sensoryRoute:AWAKENING_CONTINENTS.includes(t.domainId)?sensoryRoute(s,t.id,api,components):null}));
 const offers=AWAKENING_STAGES.map(d=>{const p={stageId:d.id,architecture:model(s)?.architecture||'central',confirm:true},q=planetaryAwakeningQuote(s,'planetary-awakening-commit',p,api),sourceIds=defaultSources(s,d.id,p.architecture,api),sourceNotes=d.id==='predation'?rows(stage(s,'senses')?.components).flatMap((c,i)=>{const original=sources.find(t=>t.id===c.theaterId),selected=sources.find(t=>t.id===sourceIds[i]);return original?.futureAnchor?.ok?[]:[`${original?.name||c.theaterId}: ${original?.futureAnchor?.reason||'Insufficient local fixed-crust capacity.'}${selected?.futureAnchor?.ok&&selected.id!==c.theaterId?` ${selected.name} can host the ridge only with its own paid materials and an operational route back to these senses.`:''}`];}):[];return {...d,sourceIds,sourceNotes,action:'planetary-awakening-commit',payload:p,quote:q};});
 const modeActions=proof.stages.flatMap(r=>['active','local','reclaim'].filter(mode=>mode!==r.mode).map(mode=>{const payload={stageId:r.id,mode,confirm:true};return {stageId:r.id,mode,action:'planetary-awakening-mode',payload,quote:planetaryAwakeningQuote(s,'planetary-awakening-mode',payload,api)};}));
 const huntActions=Object.entries(PLANETARY_HUNT_TACTICS).map(([tactic,d])=>({label:d.name,action:'planetary-awakening-hunt',payload:{tactic,confirm:true},quote:planetaryAwakeningHuntQuote(s,'planetary-awakening-hunt',{tactic},huntApi(api))}));if(proof.hunt.active)huntActions.push({label:'Recall surviving anatomy',action:'planetary-awakening-recall',payload:{},quote:planetaryAwakeningHuntQuote(s,'planetary-awakening-recall',{},api)});
 if(proof.hunt.active){const r=proof.hunt.active;
  if(r.status==='staging'){huntActions.push({label:'Probe the contacted surface',action:'planetary-awakening-survey',payload:{},quote:planetaryAwakeningHuntQuote(s,'planetary-awakening-survey',{},huntApi(api))});for(const focus of ['balanced',...(r.encounter?.revealed?['mineral','water','carbon']:[])])huntActions.push({label:focus==='balanced'?'Commit an even capture':`Favor ${focus} cargo`,action:'planetary-awakening-hunt-commit',payload:{focus},quote:planetaryAwakeningHuntQuote(s,'planetary-awakening-hunt-commit',{focus},huntApi(api))});}
  if(r.status==='returning'&&r.cargo.mineralKg>0){const payload={amountKg:r.cargo.mineralKg/2};huntActions.push({label:'Shed half the carried mineral ballast',action:'planetary-awakening-jettison',payload,quote:planetaryAwakeningHuntQuote(s,'planetary-awakening-jettison',payload,huntApi(api))});}
 }
 const integrationPayload={confirm:true,mode:proof.integration.enabled?(proof.integration.mode==='parallel'?'sequential':'parallel'):'sequential'};
 const maintenance={...(model(s)?.maintenance||freshMaintenance(s)),...PLANETARY_ORGAN_MAINTENANCE,sources:Object.keys(model(s)?.pools||{}).map(id=>maintenanceSource(s,id,api)),action:'planetary-awakening-maintain',payload:{enabled:!model(s)?.maintenance?.enabled}};maintenance.quote=planetaryAwakeningQuote(s,maintenance.action,maintenance.payload,api);
 return {...proof,preparation:departurePreparationView(s,api),departurePressures:planetaryDeparturePressures(s,proof,maintenance),focusActions:COORDINATION_MODES.flatMap(d=>rows(stage(s,'cortex')?.components).map(c=>({label:d.name,action:'planetary-awakening-focus',payload:{theaterId:c.theaterId,mode:d.id},quote:planetaryAwakeningQuote(s,'planetary-awakening-focus',{theaterId:c.theaterId,mode:d.id},api)}))),maintenance,visible:!!s.planetaryInvasion,elapsed:now(s),objective:selectedTheaterDetailsScope(displayRequest)?awakeningObjectiveFromProof(proof):planetaryAwakeningObjective(s,api),offers,sources,modeActions,huntActions,geography:selectedTheaterDetailsScope(displayRequest)&&!displayRequest.openSections?.includes('planetary-geography')?planetaryGeographyDisplaySummary(s):planetaryGeographyView(s),supplyAll:{action:'planetary-awakening-supply-all',payload:{seconds:1800},quote:planetaryAwakeningQuote(s,'planetary-awakening-supply-all',{seconds:1800},api)},attentionDemand:sum(planetaryAwakeningAttentionDemands(s).map(r=>r.demand)),integrate:{action:'planetary-awakening-integrate',payload:integrationPayload,quote:planetaryAwakeningQuote(s,'planetary-awakening-integrate',integrationPayload,api)},description:'Earth’s actual remade crust, continental muscles and capture organs form one predatory creature. Mineral scaffold, structural water, living organic anatomy and consumed fuel remain separate physical accounts.'};
}

export function restorePlanetaryAwakening(raw,s,api={}){
 if(raw==null){if(Object.keys(planetaryExportHistory(s)?.awakeningFuel||{}).length||!validDeparturePreparation(s,undefined))throw Error('Missing paid Earth awakening owner.');return null;}const fail=()=>{throw Error('Invalid planetary awakening: situated tissue, exports, work or sustained integration do not reconcile.');},finite=x=>Number.isFinite(x)&&x>=0,time=x=>finite(x)&&x<=now(s),exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join('|')===keys.split(' ').sort().join('|');
 if(!exact(raw,'version startedAt lastTickAt serial architecture stages pools hunt integration lastReason'+(Object.hasOwn(raw,'firstMaturations')?' firstMaturations':'')+(Object.hasOwn(raw,'maintenance')?' maintenance':'')+(Object.hasOwn(raw,'geography')?' geography':'')+(Object.hasOwn(raw,'focus')?' focus':'')+(Object.hasOwn(raw,'preparation')?' preparation':''))||raw.version!==C.version||!time(raw.startedAt)||!time(raw.lastTickAt)||raw.lastTickAt<raw.startedAt||!Number.isSafeInteger(raw.serial)||raw.serial<1||!['central','distributed',null].includes(raw.architecture)||!Array.isArray(raw.stages)||raw.stages.length>4||new Set(raw.stages.map(r=>r.id)).size!==raw.stages.length||!raw.pools||Array.isArray(raw.pools)||Object.keys(raw.pools).length>PLANETARY_THEATERS.length||typeof raw.lastReason!=='string'||raw.lastReason.length>2000)fail();
 if(!validPlanetaryGeography(s,raw.geography)||!validDeparturePreparation({...s,planetaryAwakening:raw},raw.preparation))fail();
 const restoredHunt=restorePlanetaryAwakeningHunt(raw.hunt,{...s,planetaryAwakening:raw}),mobileByTheater=new Map(),workByTheater=new Map();for(const r of restoredHunt.sorties)for(const l of r.loans){mobileByTheater.set(l.theaterId,(mobileByTheater.get(l.theaterId)||0)+l.livingKg+l.fuelKg);workByTheater.set(l.theaterId,(workByTheater.get(l.theaterId)||0)+l.livingKg*l.workPerKg+l.paidWorkKg);}
 const byTheater=new Map(),receiptIds=new Set();
 for(const r of raw.stages){const d=awakeningStage(r.id);if(!d||!exact(r,'id startedAt mode components'+(Object.hasOwn(r,'developmentMode')?' developmentMode developmentReadyAt':''))||Object.hasOwn(r,'developmentMode')&&(!['protected','rapid'].includes(r.developmentMode)||!finite(r.developmentReadyAt)||r.developmentReadyAt>now(s)+30)||!time(r.startedAt)||!['active','local','reclaim'].includes(r.mode)||!Array.isArray(r.components)||sourceReason(r.id,r.components.map(c=>c.theaterId),raw.architecture))fail();
  for(const c of r.components){if(!exact(c,'theaterId targetKg livingKg mineralKg waterKg substrateReceipt workKg reclaimWorkKg exerciseWorkKg startedAt status operatingFactor lastReason'+(Object.hasOwn(c,'scaffoldDamagedKg')?' scaffoldDamagedKg scaffoldDamageTotalKg scaffoldRepairWorkKg':'')+(Object.hasOwn(c,'pendingRepair')?' pendingRepair':'')+(Object.hasOwn(c,'constructionFactor')?' constructionFactor':''))||!time(c.startedAt)||c.startedAt<r.startedAt||!['developing','mature','deployed','reclaiming','reclaimed'].includes(c.status)||!['targetKg','livingKg','mineralKg','waterKg','workKg','reclaimWorkKg','exerciseWorkKg','operatingFactor'].every(k=>finite(c[k]))||c.operatingFactor>1||!near(c.targetKg,r.id==='cortex'&&raw.architecture==='distributed'?d.partKg*.5:d.partKg)||c.livingKg>c.targetKg+Math.max(EPS,c.targetKg*1e-10)||c.workKg>c.targetKg*C.workPerKg+Math.max(EPS,c.targetKg*1e-10)||typeof c.lastReason!=='string'||c.lastReason.length>2000)fail();if(Object.hasOwn(c,'scaffoldDamagedKg')&&(!['scaffoldDamagedKg','scaffoldDamageTotalKg','scaffoldRepairWorkKg'].every(k=>finite(c[k]))||c.scaffoldDamagedKg>c.mineralKg||!near(c.scaffoldDamageTotalKg,c.scaffoldDamagedKg+c.scaffoldRepairWorkKg/C.workPerKg)))fail();if(Object.hasOwn(c,'constructionFactor')&&(!finite(c.constructionFactor)||c.constructionFactor>1))fail();if(Object.hasOwn(c,'pendingRepair')){const p=c.pendingRepair,receipts=rows(raw.pools[c.theaterId]?.receipts).filter(e=>e.purpose===`planetary-awakening:${r.id}`),receipt=receipts.at(-1);if(!exact(p,'livingKg workKg startedAt receiptId initialKg removedKg recycledKg')||!['initialKg','removedKg','recycledKg'].every(k=>finite(p[k]))||p.initialKg>c.targetKg||p.recycledKg>p.initialKg||!near(p.initialKg,p.livingKg+p.removedKg)||receipts.length<2||receipt.id!==p.receiptId||receipt.at!==p.startedAt||!near(receipt.amountKg,p.initialKg-p.recycledKg+c.targetKg*C.upkeepPerKgSecond*C.maintenanceSeconds)||!finite(p.livingKg)||p.livingKg<=0||!finite(p.workKg)||!time(p.startedAt)||p.startedAt<c.startedAt||p.livingKg>c.livingKg||p.workKg>c.workKg||p.workKg>p.livingKg*C.workPerKg+Math.max(EPS,p.livingKg*1e-10)||c.workKg-p.workKg>(c.livingKg-p.livingKg)*C.workPerKg+Math.max(EPS,c.livingKg*1e-10)||!rows(raw.pools[c.theaterId]?.receipts).some(e=>e.at===p.startedAt&&e.purpose===`planetary-awakening:${r.id}`))fail();}if(c.status==='mature'&&!componentReadiness(s,c).mature||c.status==='reclaimed'&&c.livingKg>EPS)fail();if(r.id==='predation'){const e=c.substrateReceipt,original=rows(s.planetarySubstrate?.exports).find(r=>r.id===e?.id);if(!e||!original||JSON.stringify(e)!==JSON.stringify(original)||e.theaterId!==c.theaterId||!near(c.mineralKg,2e17)||!near(c.waterKg,c.targetKg*.5)||!near(c.mineralKg,e.mineralKg)||!near(c.waterKg,e.waterKg))fail();}else if(c.substrateReceipt!==null||c.mineralKg!==0||c.waterKg!==0)fail();byTheater.set(c.theaterId,(byTheater.get(c.theaterId)||0)+c.livingKg);workByTheater.set(c.theaterId,(workByTheater.get(c.theaterId)||0)+c.workKg+c.reclaimWorkKg+c.exerciseWorkKg+n(c.scaffoldRepairWorkKg));}
 }
 if(!!raw.stages.find(r=>r.id==='cortex')!==(raw.architecture!==null))fail();
 for(const [id,p]of Object.entries(raw.pools)){
  if(!node(s,id)||p.theaterId!==id||!exact(p,'theaterId inputKg reserveKg fuelKg fuelSpentKg lostKg reclaimWasteKg workKg workFuelKg retiredWorkKg receipts'+(Object.hasOwn(p,'fuelReceiptHistory')?' fuelReceiptHistory':''))||!['inputKg','reserveKg','fuelKg','fuelSpentKg','lostKg','reclaimWasteKg','workKg','workFuelKg','retiredWorkKg'].every(k=>finite(p[k]))||!Array.isArray(p.receipts)||p.receipts.length>256)fail();const archived=planetaryExportHistory(s)?.awakeningFuel?.[id];if(archived){if(!validOrganFuelHistory(p.fuelReceiptHistory,id,now(s))||JSON.stringify(archived)!==JSON.stringify(p.fuelReceiptHistory)||archived.throughSerial>raw.serial)fail();}else if(Object.hasOwn(p,'fuelReceiptHistory'))fail();let input=archived?.amountKg||0;
  for(const e of p.receipts){if(!exact(e,'id theaterId amountKg purpose at')||receiptIds.has(e.id)||e.theaterId!==id||!finite(e.amountKg)||e.amountKg<=0||!time(e.at)||!e.id.startsWith('awakening:')||!['fuel',...AWAKENING_STAGES.map(d=>d.id)].some(k=>e.purpose===`planetary-awakening:${k}`))fail();const original=rows(s.planetaryMetabolism?.exports).find(r=>r.id===e.id);if(!original||JSON.stringify(original)!==JSON.stringify(e))fail();if(e.purpose==='planetary-awakening:fuel'&&(!organFuelExportSerial(e)||organFuelExportSerial(e)>raw.serial))fail();if(archived&&e.purpose==='planetary-awakening:fuel'&&organFuelExportSerial(e)<=archived.throughSerial&&!archived.retainedIds.includes(e.id))fail();receiptIds.add(e.id);input+=e.amountKg;}
  if(archived?.retainedIds.some(key=>!p.receipts.some(e=>e.id===key)))fail();
  if(!near(input,p.inputKg)||!near(input,n(byTheater.get(id))+n(mobileByTheater.get(id))+p.reserveKg+p.fuelKg+p.fuelSpentKg+p.lostKg+p.reclaimWasteKg)||!near(p.workKg,n(workByTheater.get(id))+p.retiredWorkKg+(raw.focus?.theaterId===id?n(raw.focus.organization.workKg):0))||!near(p.workFuelKg,p.workKg*.008)||p.workFuelKg>n(node(s,id)?.fuelSpentKg)+Math.max(EPS,p.workFuelKg*1e-10))fail();
 }
 for(const id of [...byTheater.keys(),...Object.keys(planetaryExportHistory(s)?.awakeningFuel||{})])if(!raw.pools[id])fail();
 if(raw.focus){const f=raw.focus;if(!exact(f,'theaterId organization')||!validRegionalOrganization(f.organization,now(s),true)||!rows(raw.stages).find(r=>r.id==='cortex')?.components.some(c=>c.theaterId===f.theaterId)||!COORDINATION_MODES.some(d=>d.id===f.organization.mode)||f.organization.job&&!COORDINATION_MODES.some(d=>d.id===f.organization.job.mode)||f.organization.setupFuelKg>n(raw.pools[f.theaterId]?.fuelSpentKg)+EPS||f.organization.workKg>n(raw.pools[f.theaterId]?.workKg)+EPS)fail();}
 const i=raw.integration;if(!exact(i,'enabled mode startedAt workedSeconds activeSeconds lastFactor completedAt'+(Object.hasOwn(i,'focusBonusUnits')?' focusBonusUnits':''))||typeof i.enabled!=='boolean'||!['parallel','sequential'].includes(i.mode)||i.startedAt!==null&&!time(i.startedAt)||i.completedAt!==null&&!time(i.completedAt)||!['workedSeconds','activeSeconds','lastFactor'].every(k=>finite(i[k]))||i.activeSeconds>C.integrationSeconds+EPS||i.lastFactor>1||i.workedSeconds>now(s)-n(i.startedAt)+EPS||i.activeSeconds>i.workedSeconds+n(i.focusBonusUnits)+EPS||Object.hasOwn(i,'focusBonusUnits')&&(!finite(i.focusBonusUnits)||i.focusBonusUnits>i.workedSeconds*.15+EPS||i.focusBonusUnits>0&&!raw.focus)||i.enabled&&i.startedAt===null||i.completedAt!==null&&(i.startedAt===null||i.completedAt<i.startedAt||i.workedSeconds+n(i.focusBonusUnits)<C.integrationSeconds-EPS))fail();
 if(Object.hasOwn(raw,'maintenance')){
  const m=raw.maintenance;if(!exact(m,'enabled nextReviewAt lastReviewAt reviewCount lastResults')||typeof m.enabled!=='boolean'||!finite(m.nextReviewAt)||m.nextReviewAt<raw.startedAt||m.nextReviewAt>now(s)+PLANETARY_ORGAN_MAINTENANCE.reviewSeconds||!Number.isSafeInteger(m.reviewCount)||m.reviewCount<0||!Array.isArray(m.lastResults)||m.lastResults.length>Object.keys(raw.pools).length||new Set(m.lastResults.map(r=>r.theaterId)).size!==m.lastResults.length)fail();
  if(m.lastReviewAt===null){if(m.reviewCount!==0||m.lastResults.length)fail();}else if(!time(m.lastReviewAt)||m.lastReviewAt<raw.startedAt||m.nextReviewAt<m.lastReviewAt||m.reviewCount<1)fail();
  for(const r of m.lastResults){if(!exact(r,'theaterId requestedKg paidKg receiptId reason')||!raw.pools[r.theaterId]||!finite(r.requestedKg)||r.requestedKg<=EPS||!finite(r.paidKg)||r.paidKg>r.requestedKg+EPS||typeof r.reason!=='string'||r.reason.length>1000)fail();if(r.paidKg>0){const e=raw.pools[r.theaterId].receipts.find(e=>e.id===r.receiptId);if(!e||e.purpose!=='planetary-awakening:fuel'||e.at!==m.lastReviewAt||e.amountKg!==r.paidKg)fail();}else if(r.receiptId!==null)fail();}
 }
 if(!validAwakeningMilestones(raw,s))fail();
 return structuredClone(raw);
}

function focusEffects(s,factors=[1]){const f=model(s)?.focus,c=rows(stage(s,'cortex')?.components).find(c=>c.theaterId===f?.theaterId),supported=c&&componentReadiness(s,c).mature&&c.operatingFactor>0&&!f.organization.job;return coordinationOrganizationEffects(supported?f.organization.mode:'general',factors);}
function advanceFocus(s,dt,api){const f=model(s)?.focus,j=f?.organization.job;if(!j)return;const c=rows(stage(s,'cortex')?.components).find(c=>c.theaterId===f.theaterId);if(!c||!componentReadiness(s,c).mature||!(c.operatingFactor>0))return;const p=f.organization,a=pool(s,f.theaterId),request=Math.max(0,j.requiredWorkKg-j.workKg),result=work(s,f.theaterId,request,dt,api),used=Math.min(request,n(result?.amountKg));j.workKg+=used;p.workKg+=used;p.workFuelKg+=used*.008;a.workKg+=used;a.workFuelKg+=used*.008;if(used>0||request<=EPS)j.suppliedSeconds=Math.min(60,j.suppliedSeconds+dt*c.operatingFactor);if(near(j.workKg,j.requiredWorkKg)&&j.suppliedSeconds>=60){p.mode=j.mode;p.changes++;p.completed={...j,completedAt:now(s)};p.job=null;}}
