import {settleAwakeningRepair} from './planetary-awakening-anatomy.js';
import {fixedAnatomyMass,fixedAnatomyPending} from './planetary-frontier.js';
import {planetaryCognitionProjection} from './planetary-cognition.js';
import {PLANETARY_METABOLISM as M,PLANETARY_SWARM_PROFILES as PROFILES,PLANETARY_SWARM_ROLES as ROLES} from './planetary-metabolism-content.js';
import {PLANETARY_NEURAL_SUPPORT as N} from './planetary-neural-support.js';
const rows=x=>Array.isArray(x)?x:[],n=x=>Number.isFinite(x)&&x>=0?x:0,sum=a=>a.reduce((x,y)=>x+n(y),0),mass=r=>sum(ROLES.map(k=>r?.roles?.[k]));
const body=(s,id)=>s.planetaryMetabolism?.nodes?.[id],profile=id=>PROFILES.find(p=>p.id===id),withBody=(s,id,r)=>({...s,planetaryMetabolism:{...s.planetaryMetabolism,nodes:{...s.planetaryMetabolism?.nodes,[id]:r}}});
const emptyBody=(s,id)=>({theaterId:id,roles:Object.fromEntries(ROLES.map(k=>[k,0])),broods:[],fuelKg:0,reserveKg:0,operatingFactor:0,commitment:'hold',profile:'balanced',workPriority:'growth',standingHarvest:null,processingOrder:null,samplingOrder:null,reclaimOrder:null,expressions:[],createdAt:n(s.elapsed),maintainedSeconds:0,fuelSpentKg:0,legacyReachKm2:0});
const phase=(projection,id,label,conditions=[])=>({...projection,phase:id,label,conditions:[...conditions,...projection.conditions]});
function project(s,state,id,api,which='immediate',label='Immediately after this commitment',conditions=[],read={}){return phase(planetaryCognitionProjection(s,{holderId:id,projectedState:state},api,{},read),which,label,conditions);}
function burn(r,kg){return {...r,fuelKg:Math.max(0,n(r.fuelKg)-n(kg)),fuelSpentKg:n(r.fuelSpentKg)+Math.min(n(r.fuelKg),n(kg))};}
/** Only a conditional read of the next paid service boundary, never a tick or
 * free fuel. Existing quoted fuel must cover at least one native quarter-step. */
function supplied(s,id){const r=body(s,id),expressed=key=>rows(r?.expressions).some(x=>x.id===key),held=mass(r)+fixedAnatomyMass(r)+fixedAnatomyPending(r)+sum(rows(r?.broods).map(mass))+n(r?.reclaimOrder?.status==='working'?r.reclaimOrder.remainingKg:0),upkeep=held*M.upkeepFuelKgPerTissueKgSecond*(expressed('armored-assault')?1.2:1)*(expressed('arid-dormancy')&&r.commitment==='hold'?.5:1)*(expressed('radiation-repair')?1.25:1)*(expressed('sacrificial-layers')?1.1:1),factor=upkeep?Math.min(1,n(r.fuelKg)/(upkeep*.25)):0;return withBody(s,id,{...burn(r,upkeep*.25),operatingFactor:factor});}
function importState(s,q){
 const id=q.theaterId,r=body(s,id)||emptyBody(s,id),pr=profile(q.profile),j=rows(s.hungerDomains?.jobs).find(j=>j.id===q.jobId);if(!pr||!j)return null;
 const roles=Object.fromEntries(ROLES.map(k=>[k,n(r.roles?.[k])+q.capitalKg*pr.roles[k]])),imports=rows(s.planetaryMetabolism?.imports),old=imports.find(x=>x.sourceType==='front'&&x.sourceId===q.jobId&&x.theaterId===id),receipt={sourceType:'front',sourceId:q.jobId,theaterId:id,capitalKg:n(old?.capitalKg)+q.capitalKg,fuelKg:n(old?.fuelKg)+q.fuelKg,reserveKg:n(old?.reserveKg),count:n(old?.count)+1,lastAt:n(s.elapsed),receipt:q.receipt||null},next=withBody(s,id,{...r,roles,profile:q.profile,fuelKg:n(r.fuelKg)+q.fuelKg,legacyReachKm2:n(r.legacyReachKm2)+n(q.legacyReachKm2??q.receipt?.areaKm2)}),left=Math.max(0,n(j.frontCapital)-q.capitalKg);
 return {...next,planetaryMetabolism:{...next.planetaryMetabolism,imports:old?imports.map(x=>x===old?receipt:x):[...imports,receipt]},hungerDomains:{...s.hungerDomains,jobs:rows(s.hungerDomains.jobs).map(x=>x===j?{...x,frontCapital:left,remoteFuel:Math.max(0,n(x.remoteFuel)-q.fuelKg),effective:left>1e-7?x.effective:false,planetaryExport:q.receipt||{theaterId:id,capitalKg:q.capitalKg,fuelKg:q.fuelKg}}:x),domains:{...s.hungerDomains.domains,[j.domainId]:{...s.hungerDomains.domains?.[j.domainId],frontCapital:Math.max(0,n(s.hungerDomains.domains?.[j.domainId]?.frontCapital)-q.capitalKg)}}}};
}
function harvestBody(s,id,q){return {...burn(body(s,id),q.costKg),commitment:q.commitment,standingHarvest:{enabled:true,sourceSiteId:q.sourceSiteId||null,sourceDomainId:q.sourceDomainId||null,limitKg:q.maxSourceKg,processedKg:0,setupFuelKg:q.costKg,startedAt:n(s.elapsed)}};}
function withSupport(s,id,h){return {...s,planetaryNeuralSupport:{...s.planetaryNeuralSupport,holders:{...s.planetaryNeuralSupport?.holders,[id]:h}}};}
function growthStates(s,q){
 const id=q.holderId||q.theaterId,previous=s.planetaryNeuralSupport?.holders?.[id],h=previous||{id,supportKg:0,grownKg:0,retained:[],knowledge:[],broods:[],operatingFactor:0,mode:'full',createdAt:n(s.elapsed)},brood={id:'prospective:neural-construction',kind:q.kind,kg:q.amountKg,workKg:0,createdAt:n(s.elapsed),readyAt:n(s.elapsed)+q.maturationSeconds},immediate=withSupport(withBody(s,id,{...body(s,id),reserveKg:Math.max(0,n(body(s,id)?.reserveKg)-q.amountKg)}),id,{...h,broods:[...rows(h.broods),brood]}),service=supplied(immediate,id),construction=withSupport(service,id,{...service.planetaryNeuralSupport.holders[id],operatingFactor:body(service,id).operatingFactor}),pending=construction.planetaryNeuralSupport.holders[id],retained=s.planetaryNeuralHarvest?.nodes?.[id],remainingWorkKg=sum(pending.broods.map(b=>Math.max(0,n(b.kg)*N.workPerKg-n(b.workKg))))+sum(rows(retained?.broods).map(b=>Math.max(0,n(b.kg)*M.maturationWorkPerKg-n(b.workKg)))),matureHolder={...pending,supportKg:n(pending.supportKg)+sum(pending.broods.filter(b=>b.kind==='support').map(b=>b.kg)),grownKg:n(pending.grownKg)+sum(pending.broods.filter(b=>b.kind==='grown').map(b=>b.kg)),broods:[]};
 let mature=withSupport(withBody(construction,id,burn(body(construction,id),remainingWorkKg*M.processingFuelKgPerRawKg)),id,matureHolder);
 if(retained)mature={...mature,planetaryNeuralHarvest:{...s.planetaryNeuralHarvest,nodes:{...s.planetaryNeuralHarvest.nodes,[id]:{...retained,matureKg:n(retained.matureKg)+sum(rows(retained.broods).map(b=>b.kg)),broods:[],operatingFactor:body(mature,id).operatingFactor}}}};
 return {immediate,construction,mature:supplied(mature,id),remainingWorkKg,workFuelKg:remainingWorkKg*M.processingFuelKgPerRawKg};
}
/** Small owner shadows for immediate organ quotes. These are not saved states:
 * no receipt, material, construction or maturity is granted to the campaign. */
function organState(s,action,p,q){
 const m=s.planetaryAwakening||{stages:[],pools:{},integration:{enabled:false,mode:'parallel'},hunt:{sorties:[]}},old=rows(m.stages).find(r=>r.id===q.stageId);
 if(action==='planetary-awakening-mode')return old?{...s,planetaryAwakening:{...m,stages:m.stages.map(r=>r===old?{...r,mode:q.mode}:r)}}:null;
 if(action!=='planetary-awakening-commit'||!rows(q.components).length)return null;
 const stage={...(old||{id:q.stageId,startedAt:n(s.elapsed)}),mode:'active',components:rows(q.components).map((c,i)=>{
  const previous=old?.components[i];
  if(previous){const copy=structuredClone(previous);settleAwakeningRepair(s,copy);if(c.structureKg>0){copy.pendingRepair={livingKg:c.structureKg,workKg:0,startedAt:n(s.elapsed),receiptId:c.receiptId,initialKg:c.structureKg,removedKg:0,recycledKg:c.recycledKg};copy.livingKg+=c.structureKg;}return copy;}
  return {theaterId:c.theaterId,targetKg:c.targetKg,livingKg:c.structureKg,mineralKg:c.mineralKg,waterKg:c.waterKg,workKg:0,startedAt:n(s.elapsed),status:'developing',operatingFactor:0};
 })},pools={...m.pools},nodes={...s.planetaryMetabolism?.nodes};
 for(const c of q.components){if(!nodes[c.theaterId])return null;nodes[c.theaterId]={...nodes[c.theaterId],reserveKg:n(nodes[c.theaterId].reserveKg)-c.amountKg};const a=pools[c.theaterId];pools[c.theaterId]={...a,theaterId:c.theaterId,reserveKg:n(a?.reserveKg)-c.recycledKg,fuelKg:n(a?.fuelKg)+c.fuelKg};}
 return {...s,planetaryMetabolism:{...s.planetaryMetabolism,nodes},planetaryAwakening:{...m,pools,architecture:q.stageId==='cortex'?q.architecture:m.architecture,stages:old?m.stages.map(r=>r===old?stage:r):[...m.stages,stage]}};
}

/** Augment only an already-valid owner quote. Never dispatch actions, invent
 * capacity, mutate a source/quote, or deep-copy the campaign. These shallow
 * shadows are forecasts, not restorable proof ledgers or completed outcomes. */
export function augmentPlanetaryCognitionQuote(s,action,p={},quote,api={}){
 if(!quote?.ok)return quote;const q=quote,id=q.holderId||q.theaterId||p.theaterId,read={},projection=(state,which,label,conditions=[])=>project(s,state,id,api,which,label,conditions,read);let next,attentionProjection;
 if(['planetary-awakening-commit','planetary-awakening-mode'].includes(action)){
  next=organState(s,action,p,q);if(!next)return quote;
  const ids=[...new Set(rows(next.planetaryAwakening.stages).find(r=>r.id===q.stageId)?.components.map(c=>c.theaterId)||[])];
  const attentionProjections=ids.map(holderId=>({...project(s,next,holderId,api,'immediate','Immediately after this organ commitment',['Existing source-local attention is shared with these organs. Paid construction, maturity, fuel and physical support remain required.'],read),holderId}));
  return {...quote,attentionProjection:attentionProjections[0],attentionProjections};
 }else if(action==='planetary-metabolism-import-front'){
  next=importState(s,q);if(!next)return quote;
  attentionProjection=projection(next,'immediate','Immediately after physical import',['A newly imported body begins held and has not paid its first local operating step. Existing body orders are preserved.','Native retained brains and cortex remain at their original body; generic field synapse creates no new mind capacity.']);
  const serviced=supplied(next,id);attentionProjection.suppliedProjection=projection(serviced,'supplied','After actual local upkeep and gateway supply',['This is conditional on paying the next real local upkeep step from the quoted stores and retaining the actual gateway connection.']);
  attentionProjection.activationOptions=['hold','resupply','expand','defend'].map(commitment=>{
   const r=body(serviced,id),held=commitment==='hold',setupFuelKg=held?0:mass(r)*M.standingFuelPerTissueKg,activated=held?withBody(serviced,id,{...r,commitment,standingHarvest:r.standingHarvest?{...r.standingHarvest,enabled:false}:null}):withBody(serviced,id,harvestBody(serviced,id,{commitment,costKg:setupFuelKg,maxSourceKg:n(s.planetaryTheaters?.theaters?.[id]?.stockKg)})),sourceKg=n(s.planetaryTheaters?.theaters?.[id]?.stockKg);
   return {commitment,label:held?'Keep this body held':commitment==='resupply'?'If later ordered to harvest for supply':commitment==='expand'?'If later ordered to expand and harvest':'If later ordered to defend and harvest',requiresFurtherAction:!held,setupFuelKg,quotedFuelCoversSetup:n(r.fuelKg)>=setupFuelKg,projection:projection(supplied(activated,id),'activation',held?'Held after actual supply':`Conditional ${commitment} workload`,held?[]:['A separate valid, explicitly paid harvest order must secure an eligible finite source; this is not permission or a promise of harvest access.',...(sourceKg>0?[]:['No planetary ecological stock is currently available in this theater.'])])};
  });
 }else if(action==='planetary-metabolism-allocate'){
  const r=body(s,id),pr=profile(q.profile);if(!r||!pr)return quote;next=withBody(s,id,{...burn(r,q.costKg),roles:Object.fromEntries(ROLES.map(k=>[k,mass(r)*pr.roles[k]])),profile:q.profile,maintainedSeconds:q.movedKg>1e-7?0:r.maintainedSeconds});
 }else if(action==='planetary-metabolism-harvest'){
  if(!body(s,id))return quote;next=withBody(s,id,harvestBody(s,id,q));
 }else if(action==='planetary-metabolism-hold'){
  const r=body(s,id);if(!r)return quote;next=withBody(s,id,{...r,commitment:'hold',standingHarvest:r.standingHarvest?{...r.standingHarvest,enabled:false}:null});
 }else if(['planetary-neural-support-grow','planetary-neural-cortex-grow'].includes(action)){
  if(!body(s,id)||!['support','grown'].includes(q.kind))return quote;const g=growthStates(s,q);next=g.immediate;attentionProjection=projection(next,'immediate','Immediately after committing immature neural anatomy',['Paid material becomes a developing brood, not immediately useful neural capacity.']);attentionProjection.constructionProjection=projection(g.construction,'construction','During paid neural development',['Local support maintenance and shared construction work must continue to be paid.']);attentionProjection.matureProjection=projection(g.mature,'mature','After committed local neural anatomy matures',['All already-paid local support, cortex and retained-neural broods, plus this proposal, must finish their biological minimum and remaining paid work.','The forecast deducts remaining construction fuel from current stores, but future maintenance, other work, losses and resupply can change it.','No new people or knowledge are created; support without neural tissue, and cortex without support, add no useful capacity.']);attentionProjection.remainingConstructionWorkKg=g.remainingWorkKg;attentionProjection.remainingConstructionFuelKg=g.workFuelKg;
 }else return quote;
 return {...quote,attentionProjection:attentionProjection||projection(next)};
}
