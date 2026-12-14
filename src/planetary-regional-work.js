import {PLANETARY_METABOLISM as M} from './planetary-metabolism-content.js';
import {PLANETARY_AWAKENING as A,AWAKENING_STAGES} from './planetary-awakening-content.js';
import {formatMass} from './physical-scale.js';
import {formatNativeDuration} from './planetary-operation-status.js';

const rows=x=>Array.isArray(x)?x:[], n=x=>Number.isFinite(x)?Math.max(0,x):0, sum=xs=>xs.reduce((a,b)=>a+n(b),0);
const mass=x=>formatMass(n(x)), number=x=>n(x).toLocaleString('en-US',{maximumFractionDigits:1});
const finite=x=>Number.isFinite(x)?n(x):null;
const activeOperations=new Set(['deploying','preparing','fighting','custody','returning']);
export const workSection=(theaterId,section,label='Inspect this work',disclosures=[])=>({theaterId,section,label,disclosures});
export const workForm=(theaterId,formId,label,values=null)=>({theaterId,formId,label,...(values?{values}:{})});
/** Coarse feeding access says nothing about named ground, retained regional
 * sources, or people already held in custody. Keep those owners separate. */
export function planetaryTheaterFeedingBlock(t){
 if(t?.harvestAccess?.ok!==false)return null;
 return {status:'No feeding access',priority:'blocked',reason:t.harvestAccess.reason||'The remaining source is outside this body’s feeding reach.',target:t.tissueKg>0?workForm(t.id,'assault-'+t.id,'Review new feeding ground',{targetTheaterId:t.id,objective:'territory'}):{unavailable:'No mature local body can secure feeding ground here. Bring a supplied body before reviewing a territorial order.'}};
}
const bodyTarget=id=>workSection(id,'invasion-body-status-'+id,'Inspect body and work',['invasion-theater-account']);
const queueTarget=id=>workForm(id,'priority-'+id,'Change shared work priority');
const clock=(at,elapsed)=>Number.isFinite(at)&&Number.isFinite(elapsed)?Math.max(0,at-elapsed):null;
const reasonBlocked=reason=>/\b(blocked|severed|disconnected|insufficient|exhausted|no .*fuel|needs? .*fuel|waiting for|held|paused|cannot|unavailable|occupied|no .*capacity)\b/i.test(reason||'');

/** Status is evidence, not a promise inferred from an order's existence. */
export function regionalWorkState({reason='',held=false,disconnected=false,fuel=null,attention=null,physical=null,rate=null,remainingWork=null,biologicalSeconds=null,operating=null,working=false}={}){
 if(held)return {status:'Held',priority:'blocked',reason:reason||'This work is held.'};
 if(disconnected)return {status:'Disconnected',priority:'blocked',reason:reason||'Restore the actual connection.'};
 if(fuel===0)return {status:'Waiting for fuel',priority:'blocked',reason:reason||'The local fuel store is empty.'};
 if(attention===0)return {status:'Insufficient attention',priority:'blocked',reason:reason||'No attention reaches this work.'};
 if(physical===0)return {status:'Needs local support',priority:'blocked',reason:reason||'Local working anatomy cannot support this commitment.'};
 const advancing=rate>0||working||operating>0,limited=attention!==null&&attention<.999?'Insufficient attention':physical!==null&&physical<.999?'Needs local support':null;
 const running=()=>({status:operating!==null&&operating<.999?`Working at ${number(operating*100)}%`:'Working',priority:'progressing',reason:reason||'Supplied work is available.',constraint:limited});
 if(reasonBlocked(reason)&&!advancing&&!(remainingWork===0&&biologicalSeconds>0))return {status:'Blocked',priority:'blocked',reason};
 if(limited)return advancing?running():{status:limited,priority:rate===0?'blocked':'decision',reason:reason||'Support is reduced. The current work rate is not reported.',constraint:limited};
 if(remainingWork===0&&biologicalSeconds>0)return {status:'Growing',priority:'progressing',reason:reason||'Construction is finished. Biological growth still takes time.'};
 if(rate===0&&remainingWork>0)return {status:'Waiting for shared work',priority:'blocked',reason:reason||'No work was recorded for this job in the latest interval.'};
 if(advancing)return running();
 return {status:'Progress not reported',priority:'decision',reason:reason||'This commitment is recorded, but its current progress is not reported. Inspect it before waiting.'};
}
function construction(work,required,seconds=null){return {doneKg:finite(work),requiredKg:finite(required),remainingKg:Number.isFinite(work)&&Number.isFinite(required)?Math.max(0,required-work):null,biologicalSeconds:seconds};}
function frontierGoalState(t,f,elapsed){
 const o=f.frontier,l=f.frontierLimits;
 // Operating anatomy and permitted absorption do not prove the complete goal
 // can still be reached. Use the native goal budgets, not the active flag.
 const blocked=rows(l?.reasons).find(r=>r.kind==='tissue-cap'&&l.tissueGapKg>0||r.kind==='source-cap'&&l.sourceAreaGapKm2>0&&!l.canAbsorb||r.kind==='work-fuel-cap'&&l.workRemainingKg>0&&!l.constructionAllowed||r.kind==='deadline'&&(l.tissueGapKg>0||l.sourceAreaGapKm2>0||l.workRemainingKg>0));
 if(blocked)return {status:blocked.kind==='tissue-cap'?'Tissue limit reached':'Growth goal blocked',priority:'blocked',reason:blocked.text+(l.canAbsorb?' Source absorption can still proceed, but it cannot finish this growth goal under the current limits.':' Existing living tissue may still operate; waiting does not enlarge these limits.')};
 const broods=rows(f.fixedAnatomy).filter(a=>a.id===o.anatomyId).flatMap(a=>rows(a.broods)),seconds=l?.biologicalWait&&broods.length?Math.max(...broods.map(b=>clock(b.readyAt,elapsed)??0)):null;
 return localState(t,{held:['held','paused','budget','blocked','wound'].includes(o.status),remainingWork:finite(l?.workRemainingKg),biologicalSeconds:seconds,reason:o.reason||''});
}

function localState(t,extra={}){const anatomy=extra.remainingWork>0&&t?.roles&&(!(t.roles.freight>0)||!(t.roles.synapse>0))?0:finite(t?.health);return regionalWorkState({fuel:finite(t?.fuelKg),attention:finite(t?.attentionWorkFactor),physical:anatomy,...extra});}
function remedy(t,state,fallback){if(state.status==='Waiting for fuel')return workForm(t.id,'fuel-'+t.id,'Review local refuel');if((state.constraint||state.status)==='Insufficient attention')return workSection(t.id,'invasion-command-route','Review attention and connections',['selected-front-reference']);if((state.constraint||state.status)==='Needs local support')return workForm(t.id,'allocate-'+t.id,'Review working anatomy');return fallback;}
function sourceScope(t,o){return o?.sourceSiteId?{kind:'named',id:o.sourceSiteId,name:rows(t.namedSites).find(s=>s.discovered&&s.siteId===o.sourceSiteId)?.name||'Named ground'}:o?.sourceDomainId?{kind:'regional',id:o.sourceDomainId,name:t.nativeRemainder?.name||'Earlier regional source'}:{kind:'theater',id:t.id,name:t.name};}
function sourceForm(t,o,prefix){const scope=sourceScope(t,o),suffix=scope.kind==='named'?'named-'+scope.id:scope.kind==='regional'?'remainder-'+t.id:t.id;return workForm(t.id,prefix+'-'+suffix,prefix==='process'?'Review this captive order':'Review this feeding order');}
/** A standing order belongs to one body and one source, including when held. */
export function planetaryFeedingOrderOwner(t){
 const order=t?.standingHarvest;if(!order)return null;
 const scope=sourceScope(t,order),id=`feeding:${t.id}:${scope.kind}:${scope.id}`,inspect=workSection(t.id,`invasion-feeding-order-${t.id}-${scope.kind}-${scope.id}`,'Inspect this feeding order',['invasion-theater-account']);
 const known=scope.kind==='named'?rows(t.namedSites).some(s=>s.discovered&&s.siteId===scope.id):scope.kind==='regional'?t.nativeRemainder?.domainId===scope.id:true;
 const review=known?{...sourceForm(t,order,'harvest'),label:'Review a replacement feeding order'}:{unavailable:'This source has no current local review. Its recorded order remains visible; inspect the source before replacing it.'};
 return {id,scope,order,inspect,review};
}
function entry(id,kind,theaterId,title,state,detail,target,extra={}){return {id,ownerId:id,kind,theaterId,relatedTheaterIds:[theaterId],title,...state,detail,target,paid:true,...extra};}

export function planetaryOrganWork(c,stage,a,{theater=null,queue=[]}={}){
 const t=theater||{id:c.theaterId},pool=rows(a?.sources).find(s=>s.id===c.theaterId),supply=rows(a?.maintenance?.sources).find(s=>s.theaterId===c.theaterId),op=c.operating||{};
 const remaining=Math.max(0,n(c.livingKg)*A.workPerKg-n(c.workKg)),baseSeconds=Number.isFinite(c.startedAt)?clock(c.startedAt+A.maturitySeconds,a?.elapsed):Number.isFinite(c.ageFactor)?Math.max(0,(1-c.ageFactor)*A.maturitySeconds):null,repairSeconds=c.pendingRepairKg>0&&Number.isFinite(c.pendingRepairAgeFactor)?Math.max(0,(1-c.pendingRepairAgeFactor)*A.maturitySeconds):0,seconds=baseSeconds===null?null:Math.max(baseSeconds,repairSeconds),fullyMature=!!c.mature&&!(c.pendingRepairKg>0&&!c.pendingRepairMature)&&(!Number.isFinite(c.matureKg)||c.matureKg>=n(c.livingKg)-Math.max(1e-7,n(c.livingKg)*1e-10));
 const state=regionalWorkState({held:stage.mode==='local',disconnected:stage.mode==='active'&&op.connection===0,fuel:finite(supply?.fuelKg??pool?.fuelKg),attention:finite(op.attention),physical:finite(op.physical),remainingWork:remaining,biologicalSeconds:seconds,operating:c.mature?finite(op.factor):null,working:stage.mode==='reclaim'&&/recovers actual tissue/.test(c.lastReason||''),reason:op.reason||c.lastReason||''});
 const target=workSection(c.theaterId,`awakening-component-${stage.id}-${c.theaterId}`,'Inspect this organ',[`awakening-stage-${stage.id}`]);
 let next=target;
 if(state.status==='Waiting for fuel')next=workForm(c.theaterId,'awakening-fuel-'+c.theaterId,'Supply this organ');
 else if(state.status==='Disconnected')next=workSection(c.theaterId,'invasion-command-route','Restore the cortical connection',['selected-front-reference']);
 else if((state.constraint||state.status)==='Insufficient attention')next=workSection(c.theaterId,'invasion-command-route','Review shared attention',['selected-front-reference']);
 else if((state.constraint||state.status)==='Needs local support'&&theater)next=workForm(c.theaterId,'allocate-'+c.theaterId,'Review supporting anatomy');
 if(state.status==='Progress not reported'&&op.constructionFactor>0)state.reason='Construction has supply. Its current share of the queue is not reported.';
 const required=n(c.livingKg)*A.workPerKg,repair=n(c.pendingRepairKg),scaffold=n(c.scaffoldDamagedKg),needsRepair=n(c.livingKg)<n(c.targetKg)||scaffold>0;
 if(needsRepair&&state.priority==='progressing')state.priority='decision';
 if(needsRepair&&state.priority!=='blocked'&&rows(a?.offers).some(o=>o.id===stage.id))next=workForm(c.theaterId,'awakening-build-'+stage.id,'Review this organ’s repair');
 return entry(`organ:${stage.id}:${c.theaterId}`,'awakening',c.theaterId,AWAKENING_STAGES.find(s=>s.id===stage.id)?.organ||'Planetary organ',state,`${mass(c.livingKg)} living tissue already paid. ${fullyMature?'Biologically mature.':`${mass(c.matureKg)} mature; the rest is developing.`}${c.mature&&Number.isFinite(op.factor)?` Working capacity ${number(op.factor*100)}%.`:''}`,next,{inspect:target,stageId:stage.id,construction:construction(c.workKg,required,seconds),mature:fullyMature,operatingFactor:finite(op.factor),queue, supply:{fuelKg:finite(supply?.fuelKg??pool?.fuelKg),maintenanceKgPerSecond:finite(supply?.rateKgPerSecond),remainingWorkFuelKg:(remaining+scaffold*A.workPerKg)*M.processingFuelKgPerRawKg,scope:'Dedicated organ fuel at this source; field fuel is separate.'},repairKg:repair,scaffoldDamagedKg:scaffold,repairWorkKg:finite(c.pendingRepairWorkKg),repairBiologicalFactor:finite(c.pendingRepairAgeFactor)});
}

/** One read-only row per actual work owner. The model never merges accounts or
 * makes purchases. Known sites only; deferred owner details remain explicit. */
export function planetaryRegionalWork(v){
 if(!v?.active)return [];
 const out=[],theaters=rows(v.theaters),byId=new Map(theaters.map(t=>[t.id,t]));
 const push=(...args)=>{const row=entry(...args);out.push(row);return row;};
 for(const t of theaters){
  const queue=rows(t.constructionCommitments).map(c=>c.name),broods=rows(t.broods);
  if(n(t.immatureKg)>0){
   const work=finite(t.maturingWorkKg),remaining=finite(t.remainingMaturationWorkKg),seconds=broods.length?Math.max(...broods.map(b=>clock(b.readyAt,v.elapsed)??0)):null;
   const st=localState(t,{remainingWork:remaining,biologicalSeconds:seconds,rate:t.maturationRateKgPerSecond>0?t.maturationRateKgPerSecond:null,reason:t.workReason||''});
   push('field:'+t.id,'field',t.id,'Field anatomy',st,`${mass(t.immatureKg)} paid tissue. Developing: unavailable until mature and supplied.`,remedy(t,st,queueTarget(t.id)),{inspect:workSection(t.id,'invasion-development-'+t.id,'Inspect this field brood',['invasion-theater-account']),cohortIds:broods.map(b=>b.id).filter(Boolean),construction:{...construction(work,work===null||remaining===null?null:work+remaining,seconds),remainingKg:remaining},operatingFactor:finite(t.health),queue,supply:{fuelKg:finite(t.fuelKg),remainingWorkFuelKg:remaining===null?null:remaining*M.processingFuelKgPerRawKg,scope:'Field fuel at this body.'}});
  }
  for(const [kind,o,prefix] of [['feeding',t.standingHarvest,'harvest'],['processing',t.processingOrder,'process'],['sampling',t.samplingOrder,null]]){
   if(!o||(kind==='feeding'?!o.enabled:kind==='processing'?!(o.processedPeople<o.requestedPeople):!(o.processedKg<o.amountKg)))continue;
   const scope=sourceScope(t,o),site=scope.kind==='named'?rows(t.namedSites).find(s=>s.discovered&&s.siteId===scope.id):null,sourceReason=scope.kind==='named'&&(!site?.controlled||!site?.garrison?.supplied)?'The named ground needs an arrived, supplied garrison.':scope.kind==='regional'?t.nativeRemainder?.disabledReason||'':'';const reason=sourceReason||(kind==='feeding'&&scope.kind==='theater'&&t.harvestAccess?.ok===false?t.harvestAccess.reason:t.workReason||t.reason||'');
   const feedingOwner=kind==='feeding'?planetaryFeedingOrderOwner(t):null,accessBlock=kind==='feeding'&&scope.kind==='theater'?planetaryTheaterFeedingBlock(t):null;
   const rate=finite(t.processingRateKgPerSecond),st=accessBlock?{status:accessBlock.status,priority:accessBlock.priority,reason:accessBlock.reason}:localState(t,{rate,remainingWork:1,reason});
   const detail=kind==='processing'?`${number(o.processedPeople)} of ${number(o.requestedPeople)} requested people processed. The others remain alive in custody.`:kind==='feeding'?`${mass(o.processedKg)} processed against a ${mass(o.limitKg)} cap. The order stops at its source or spending limit.`:`${mass(o.processedKg)} of ${mass(o.amountKg)} sampled.`;
   // The body's aggregate processing rate does not establish which order won work.
   if(st.priority==='progressing'&&rate>0){st.status='Sharing processing work';st.priority='decision';st.reason='The body is processing material. This order’s own current rate is not separately reported.';}
   push(`${kind}:${t.id}:${scope.kind}:${scope.id}`,kind,t.id,kind==='feeding'?'Standing feeding':kind==='processing'?'Captive processing':'Paid source sample',st,`${scope.name}. ${detail}`,accessBlock?.target||remedy(t,st,feedingOwner?.inspect||(prefix?sourceForm(t,o,prefix):bodyTarget(t.id))),{sourceScope:scope,inspect:feedingOwner?.inspect||bodyTarget(t.id)});
  }
  if(t.reclaimOrder?.remainingKg>0){const o=t.reclaimOrder,st=localState(t,{held:o.status==='held',rate:finite(t.reclaimRateKgPerSecond),remainingWork:o.remainingKg,reason:t.workReason});push('reclaim:'+t.id,'reclamation',t.id,'Body reclamation',st,`${mass(o.processedKg)} recovered through processing; ${mass(o.remainingKg)} tissue still assigned.`,workSection(t.id,'invasion-reclamation-'+t.id,'Review or stop reclamation',['invasion-theater-account']));}
  for(const s of rows(t.namedSites).filter(s=>s.discovered&&s.garrison?.reservationId)){
   const g=s.garrison,st=regionalWorkState({fuel:finite(g.fuelKg),working:g.supplied||!g.arrived||g.returnAt!=null,reason:g.reason||(!g.supplied&&g.arrived?'The arrived garrison needs supply.':'')});
   if(g.arrived&&!g.supplied){st.status='Waiting for fuel';st.priority='blocked';}
   push('garrison:'+g.reservationId,'garrison',t.id,`Garrison at ${s.name}`,st,g.returnAt!=null?'Returning; local support has been withdrawn.':!g.arrived?'Traveling to this ground; local support is not yet available.':'Holding the named ground with its own assigned tissue and fuel.',g.arrived&&!g.supplied?workForm(t.id,'garrison-supply-'+s.siteId,'Resupply this garrison'):workSection(t.id,'invasion-site-'+s.siteId,'Inspect this garrison'),{sourceScope:{kind:'named',id:s.siteId,name:s.name}});
  }
 }
 for(const o of rows(v.operations).filter(o=>activeOperations.has(o.status))){
  const t=byId.get(o.targetTheaterId),owner=byId.get(o.sourceTheaterId)||t,site=rows(t?.namedSites).find(s=>s.siteId===o.strongholdSiteId&&s.discovered),scope=o.sourceDomainId?{kind:'regional',id:o.sourceDomainId,name:'Earlier regional source'}:o.strongholdSiteId?{kind:'named',id:site?.siteId||null,name:site?.name||'Named ground'}:{kind:'theater',id:t?.id,name:t?.name||'Reported theater'};
  // Native operation phases and cumulative travel/capture totals do not report
  // current progress. In particular, a deploying column can still be loading.
  const st=regionalWorkState({fuel:finite(o.allocation?.fuelKg??o.fuelKg),physical:finite(o.operatingFactor),reason:o.reason||''});
  push('operation:'+(o.id||'unidentified-'+out.length),'operation',owner?.id,o.kind==='roundup'?'Capture and custody':o.kind==='recon'?'Reconnaissance':o.objective==='pursuit'?'Military pursuit':'Territorial assault',st,`${scope.name}. ${o.status}. ${o.kind==='roundup'?`${number(o.capturedPeople)} of ${number(o.requestedPeople)} requested people captured.`:o.kind==='assault'?o.objective==='pursuit'?`${number(o.humanEquipmentDestroyedUnits)} conventional materiel units destroyed; no ground or civilians are awarded.`:`${number(o.progressKm2)} of ${number(o.areaKm2)} km² advanced.`:`${number(o.travelProgressSeconds)} seconds of travel completed.`}`,o.id?workSection(owner?.id,'invasion-operation-'+o.id,'Inspect this operation',['invasion-theater-account']):{unavailable:'This report has no operation identifier. Refresh the current front.'},{relatedTheaterIds:[o.sourceTheaterId,o.targetTheaterId].filter(Boolean),sourceScope:scope});
 }
 for(const sh of rows(v.shipments).filter(sh=>sh.status==='travelling')){
  const st=regionalWorkState({held:sh.transportPhase==='waiting-window',disconnected:sh.arteryAccess?.blocked===true,fuel:sh.kind==='found'?finite(sh.carriedFuelKg):null,rate:sh.remainingLoadingKg>0?finite(sh.loadingCapacityKgPerSecond):null,remainingWork:finite(sh.remainingLoadingKg),working:sh.duration>0||sh.kind==='native-body-supply',reason:sh.transportReason||''});
  if(sh.transportPhase==='departure-unobserved'){st.priority='reconnaissance';st.status='Passage unobserved';}
  const originalDestination=sh.kind==='native-body-supply'?sh.destinationName||'Named body':byId.get(sh.toId)?.name||'Destination';
  const journey=sh.returning?`Returning to ${byId.get(sh.fromId)?.name||'Sending body'}; the original destination was ${originalDestination}`:`${byId.get(sh.fromId)?.name||'Sending body'} → ${originalDestination}`;
  if(sh.returning&&st.priority==='progressing')st.status='Returning';
  push('shipment:'+(sh.id||'unidentified-'+out.length),'shipment',sh.fromId,sh.returning?'Cargo returning':'Cargo in transit',st,`${journey}: ${mass(sh.amountKg)} carried material. ${Number.isFinite(sh.duration)?`${formatNativeDuration(sh.duration)} current-condition ${sh.returning?'return':'arrival'} estimate. `:''}${sh.returning?'Not restored to the sending body until actual return; the original destination receives no delivery.':'Not spendable at the destination until arrival.'}`,sh.id?workSection(sh.fromId,'invasion-shipment-'+sh.id,'Inspect or recall this cargo',['invasion-theater-account']):{unavailable:'This report has no shipment identifier. Refresh the current front.'},{relatedTheaterIds:[sh.fromId,sh.toId].filter(Boolean),transportPhase:sh.transportPhase||'travelling'});
 }
 for(const l of rows(v.links)){
  const payers=[...new Set(rows(l.constructionBroods).map(b=>b.payerTheaterId))];
  // A mature damaged/severed artery still needs an actionable row.
  if(!payers.length&&(l.capitalKg>0||l.enabled===false||l.health<.999||l.arteryAccess?.blocked))payers.push(l.fromId);
  for(const id of payers){const t=byId.get(id)||{id},broods=rows(l.constructionBroods).filter(b=>b.payerTheaterId===id),paid=sum(broods.map(b=>b.capitalKg)),total=n(l.constructionWorkKg)+n(l.remainingConstructionWorkKg),ratio=n(l.pendingCapitalKg)?paid/l.pendingCapitalKg:0,required=total*ratio,done=sum(broods.map(b=>b.workKg)),seconds=broods.length?Math.max(...broods.map(b=>clock(b.readyAt,v.elapsed)??0)):0;
   const st=localState(t,{disconnected:l.enabled===false||l.health===0&&l.designCapitalKg>0||l.arteryAccess?.blocked===true,remainingWork:Math.max(0,required-done),biologicalSeconds:seconds,rate:l.constructionRateKgPerSecond>0?l.constructionRateKgPerSecond:null,working:!paid&&l.enabled!==false&&(id===l.fromId?l.capacityKgPerSecond:l.reverseCapacityKgPerSecond)>0,reason:l.arteryAccess?.blocked?l.arteryAccess.reason:l.constructionReason||''});
   const inspect=workSection(id,'invasion-artery-'+l.id,'Inspect this artery',[`manual-front-${id}`]);
   push('artery:'+l.id+':'+id,'artery',id,'Supply artery',st,`${byId.get(l.fromId)?.name||'Sending body'} ↔ ${byId.get(l.toId)?.name||'Receiving body'}. ${mass(paid)} already paid by this endpoint; ${mass(l.capitalKg)} mature artery remains.`,remedy(t,st,inspect),{linkId:l.id,inspect,relatedTheaterIds:paid?[id]:[l.fromId,l.toId],cohortIds:broods.map(b=>b.id),construction:construction(done,required,seconds),queue:rows(t.constructionCommitments).map(c=>c.name),supply:{fuelKg:finite(t.fuelKg),remainingWorkFuelKg:Math.max(0,required-done)*M.processingFuelKgPerRawKg,scope:'Construction draws this paying endpoint’s field fuel. Mature artery upkeep has its own endpoint rules.'}});
  }
  const j=l.lumen?.organization?.job;if(j){const id=l.lumen.theaterId,t=byId.get(id)||{id},st=localState(t,{held:!l.enabled,remainingWork:Math.max(0,n(j.requiredWorkKg)-n(j.workKg)),reason:l.constructionReason});push('lumen:'+l.id,'artery-upgrade',id,'Artery lining refit',st,`${number(j.suppliedSeconds)} of 60 supplied seconds; the existing lining remains until this refit finishes.`,workSection(id,`planetary-metabolism-lumen-stop-world-${l.id}-stop`,'Inspect or stop this artery refit',['selected-front-reference']),{construction:construction(j.workKg,j.requiredWorkKg,Math.max(0,60-n(j.suppliedSeconds)))});}
 }
 for(const h of rows(v.neuralSupport?.holders)){
  const t=byId.get(h.id),developing=n(h.developingSupportKg)+n(h.developingGrownKg),installed=n(h.supportKg)+n(h.grownKg);if(!(developing+installed>0))continue;
  const bs=rows(h.developmentBroods),remaining=finite(h.remainingNeuralWorkKg),done=sum(bs.map(b=>b.workKg)),seconds=bs.length?Math.max(...bs.map(b=>n(b.biologicalSecondsRemaining))):null;
  const st=regionalWorkState({fuel:finite(h.physical?.fuelKg??t?.fuelKg),physical:finite(h.operatingFactor),operating:installed>0&&Number.isFinite(h.operatingFactor)?h.operatingFactor*(h.mode==='rest'?.1:1):null,remainingWork:remaining,biologicalSeconds:seconds,reason:h.mode==='rest'?'Resting at one tenth of normal activity.':''});
  const target=t?workSection(t.id,'neural-support-'+t.id,'Inspect this neural body'):h.physical?.siteId?{siteId:h.physical.siteId,tab:'body',label:'Inspect this native neural body'}:{unavailable:'This neural holder has no reported local control. Inspect its original body.'};
  push('support:'+h.id,'support',t?.id||null,'Neural support and cortex',st,`${mass(h.supportKg)} mature support and ${mass(h.grownKg)} mature cortex. ${mass(h.developingSupportKg)} support and ${mass(h.developingGrownKg)} cortex developing. Developing: unavailable until mature and supplied.`,t?remedy(t,st,target):target,{holderId:h.id,inspect:target,mature:developing===0,operatingFactor:installed>0&&Number.isFinite(h.operatingFactor)?h.operatingFactor*(h.mode==='rest'?.1:1):null,construction:construction(bs.length?done:null,bs.length?sum(bs.map(b=>b.requiredWorkKg)):null,seconds),supply:{fuelKg:finite(h.physical?.fuelKg??t?.fuelKg),remainingWorkFuelKg:finite(h.remainingNeuralWorkFuelKg),maintenanceKgPerSecond:finite(h.dedicatedFullUpkeepFuelKgPerSecond),scope:'Local neural support uses this holder’s actual supply.'}});
 }
 for(const h of rows(v.neuralHarvest?.nodes)){if(!(h.developingKg>0))continue;const id=h.theaterId,t=byId.get(id),st=regionalWorkState({physical:finite(h.operatingFactor),working:h.operatingFactor>0,remainingWork:finite(h.remainingWorkKg),biologicalSeconds:finite(h.remainingBiologicalSeconds),reason:h.lastReason});push('retention:'+h.id,'retention',id,'Retained neural tissue',st,`${mass(h.developingKg)} developing living tissue. These identities have ended; no food is credited.`,t?workSection(id,'invasion-cognition-'+id,'Inspect retained tissue'):h.siteId?{siteId:h.siteId,tab:'body',label:'Inspect this body'}:{unavailable:'The source body is not identified in this report.'},{construction:construction(null,null,finite(h.remainingBiologicalSeconds))});}
 for(const node of rows(v.cognition?.nodes))for(const p of rows(node.plans).filter(p=>!['cancelled','completed','expired'].includes(p.status))){const t=byId.get(node.theaterId)||{id:node.theaterId},st=localState(t,{held:['held','paused','blocked'].includes(p.status),working:p.effect>0,reason:p.reason||''});push('plan:'+p.id,'cognition',t.id,p.name||'Strategic plan',st,`${number(p.preparedSeconds)} of ${number(p.preparationSeconds)} preparation seconds; ${number(n(p.effect)*100)}% current effect.`,workSection(t.id,'invasion-plan-'+p.id,'Inspect this exact plan'),{supply:{remainingWorkFuelKg:null,scope:`${mass(p.fuelKg)} fuel already spent. Future preparation shares this body’s supply.`}});}
 for(const stage of rows(v.awakening?.stages))for(const c of rows(stage.components)){if(!c.theaterId)continue;out.push(planetaryOrganWork(c,stage,v.awakening,{theater:byId.get(c.theaterId),queue:rows(byId.get(c.theaterId)?.constructionCommitments).map(c=>c.name)}));}
 for(const p of rows(v.parallelWork?.criticalPath).filter(p=>!rows(v.substrate?.nodes).some(r=>r.theaterId===p.theaterId&&rows(r.orders).some(o=>o.status==='working')))){const t=byId.get(p.theaterId)||{id:p.theaterId},st=localState(t,{held:p.paused,working:Number.isFinite(p.seconds),reason:p.seconds===null?'Restore supplied work before estimating.':`Limited by ${p.bindingConstraint||'shared work'}.`});push('mineral:'+p.theaterId,'substrate',p.theaterId,'Paid mineral preparation',st,`${p.name||'Reported source'}: ${mass(p.remainingRawKg)} raw stock remains; limited by ${p.bindingConstraint||'reported shared work'}.${Number.isFinite(p.seconds)?` ${formatNativeDuration(p.seconds)} remaining at this rate.`:''}`,workSection(p.theaterId,'planetary-substrate-'+p.theaterId,'Inspect mineral work'),{supply:{fuelKg:finite(p.localFuelKg),remainingWorkFuelKg:finite(p.minimumWorkFuelKg),maintenanceKgPerSecond:finite(p.maintenanceKgPerSecond),scope:'Field and plant maintenance; other local anatomy is separate.'}});}
 for(const r of rows(v.substrate?.nodes)){
  const t=byId.get(r.theaterId)||{id:r.theaterId};
  for(const p of rows(r.projects).filter(p=>p.status==='working')){const remain=Math.max(0,n(p.requiredWorkKg)-n(p.workKg)),seconds=clock(p.readyAt,v.elapsed),st=localState(t,{held:r.paused,remainingWork:remain,biologicalSeconds:seconds,physical:finite(r.operatingFactor),reason:r.lastReason||''});push('substrate-project:'+p.id,'substrate-project',r.theaterId,'Refining bodies',st,`${number(p.units)} paid refining bodies.`,workSection(r.theaterId,'planetary-substrate-'+r.theaterId,'Inspect this construction'),{construction:construction(p.workKg,p.requiredWorkKg,seconds)});}
  for(const o of rows(r.orders).filter(o=>o.status==='working')){const st=localState(t,{held:r.paused,physical:finite(r.operatingFactor),reason:r.lastReason||''});push('substrate-order:'+o.id,'substrate-order',r.theaterId,o.kind==='reconfigure'?'Fixed crust supports':o.material==='waterKg'?'Cooling water':'Movable minerals',st,`${mass(o.processedKg)} of ${mass(o.requestedKg)} raw input processed.`,o.stopAction?workForm(r.theaterId,'substrate-'+r.theaterId+'-'+o.stopAction.id,'Inspect or stop this order'):workSection(r.theaterId,'planetary-substrate-'+r.theaterId,'Inspect this order'));}
 }
 for(const c of rows(v.finale?.cradles)){if(!(c.maturedKg<c.structureKg))continue;const t=byId.get(c.theaterId)||{id:c.theaterId},st=localState(t,{remainingWork:Math.max(0,n(c.structureKg)-n(c.workedKg)),biologicalSeconds:finite(c.readinessRemainingSeconds),working:t.health>=.999,reason:c.lastReason||''});push('vessel:'+(c.id||c.theaterId),'fleet',c.theaterId,'First-wave vessel',st,`${mass(c.maturedKg)} of ${mass(c.structureKg)} tissue mature. Earth’s awakening comes later.`,workSection(c.theaterId,'invasion-vessel-'+(c.id||c.theaterId),'Inspect this vessel'),{construction:construction(c.workedKg,c.structureKg,finite(c.readinessRemainingSeconds))});}
 for(const f of rows(v.frontier?.nodes)){if(f.detailsStatus==='deferred')continue;const t=byId.get(f.theaterId)||{id:f.theaterId},o=f.frontier;
  if(o&&!['complete','cancelled'].includes(o.status)){
   const st=frontierGoalState(t,f,v.elapsed),l=f.frontierLimits,inspect=workSection(f.theaterId,'living-front-'+f.theaterId,'Inspect this growth goal'),formId=`frontier-${o.goal?.kind}-${f.theaterId}`,hasReview=f.suggestion&&(o.goal?.kind==='watershed'||o.goal?.kind==='position'&&rows(f.positionTargets).length||o.goal?.kind==='connection'&&rows(f.connectionTargets).length);
   const target=st.priority==='blocked'&&l?.reasons?.length&&hasReview?workSection(f.theaterId,formId,'Review this growth budget',[formId]):inspect;
   push('frontier:'+(o.id||f.theaterId),'frontier',f.theaterId,'Bounded living growth',st,`${mass(o.processedKg)} source consumed; ${mass(o.committedKg)} new tissue committed.${l?.tissueGapKg>0?` ${mass(l.tissueGapKg)} more tissue is needed for this goal.`:''}${l?.sourceAreaGapKm2>0?` ${number(l.sourceAreaGapKm2)} km² of source coverage remains.`:''}`,target,{inspect,goalLimits:l||null});
  }
  for(const a of rows(f.fixedAnatomy).filter(a=>n(a.pendingKg)>0||rows(a.broods).length)){const bs=rows(a.broods),work=sum(bs.map(b=>b.workKg)),required=sum(bs.map(b=>n(b.capitalKg)*M.maturationWorkPerKg)),st=localState(t,{held:a.developmentHeld,remainingWork:Math.max(0,required-work),biologicalSeconds:bs.length?Math.max(...bs.map(b=>clock(b.readyAt,v.elapsed)??0)):null,reason:a.developmentHeld?'This frontage belongs to a replaced growth goal. Its development is held.':o?.reason||''});push('fixed:'+a.id,'fixed',f.theaterId,'Rooted living anatomy',st,`${mass(a.capitalKg)} mature tissue; paid frontage is still developing.`,workSection(f.theaterId,'frontier-anatomy-'+f.theaterId,'Inspect this rooted anatomy',[`frontier-anatomy-${f.theaterId}`]),{construction:construction(bs.length?work:null,bs.length?required:null,bs.length?Math.max(...bs.map(b=>clock(b.readyAt,v.elapsed)??0)):null)});}
 }
 for(const r of rows(v.awakening?.preparation?.records)){
  if(!['building','held','ready','deployed'].includes(r.status))continue;const t=byId.get(r.theaterId)||{id:r.theaterId},remain=Math.max(0,n(r.requiredWorkKg)-n(r.workKg)),st=localState(t,{held:r.status==='held',remainingWork:remain,biologicalSeconds:Math.max(0,180-n(r.suppliedSeconds)),working:r.status==='deployed',reason:r.lastReason||''});
  if(r.status==='ready'){st.status='Ready for departure';st.priority='decision';}
  push('departure:'+r.id,'departure',r.theaterId,r.kind==='armor'?'Departure armor':'Navigation fold',st,`${mass(r.structureKg??r.tissueKg)} paid tissue; ${number(r.suppliedSeconds)} supplied seconds completed.`,workSection(r.theaterId,'departure-preparation-'+r.theaterId,'Inspect this departure preparation'),{construction:construction(r.workKg,r.requiredWorkKg,Math.max(0,180-n(r.suppliedSeconds)))});
 }
 for(const t of theaters){
  for(const [kind,j,target] of [['organization',t.organization?.job,'invasion-organization-'+t.id],['posture',t.posture?.job,'invasion-posture-'+t.id]])if(j){const st=localState(t,{remainingWork:Math.max(0,n(j.requiredWorkKg)-n(j.workKg)),reason:t.workReason||''});push(kind+':'+t.id,kind,t.id,kind==='organization'?'Regional specialization':'Feeding posture',st,`${number(j.suppliedSeconds)} supplied seconds completed. The current arrangement stays until the rebuild finishes.`,workSection(t.id,target,'Inspect this rebuild',['selected-front-reference']),{construction:construction(j.workKg,j.requiredWorkKg,Math.max(0,60-n(j.suppliedSeconds)))});}
  if(t.district&&['active','held','blocked'].includes(t.district.status)){const d=t.district,st=localState(t,{held:d.status==='held',rate:finite(t.processingRateKgPerSecond),remainingWork:1,reason:d.currentReason||d.reason||''});push('district:'+t.id,'district',t.id,'Rooted conversion district',st,`${mass(d.processedKg)} source processed; ${mass(d.committedKg)} reserve committed to brood.`,workSection(t.id,'district-'+t.id,'Inspect district limits',['selected-front-reference']));}
 }
 // Other registered construction owners remain visible even when the detailed
 // report is deferred. Do not invent a rate or silently call them progressing.
 const ownerKinds={support:['support'],retention:['retention'],substrate:['substrate','substrate-project','substrate-order'],awakening:['awakening'],fleet:['fleet']};
 for(const t of theaters)for(const c of rows(t.constructionCommitments))if(!out.some(r=>r.theaterId===t.id&&(ownerKinds[c.owner]||[c.owner]).includes(r.kind))){const section=c.owner==='cognition'?'invasion-plans-'+t.id:c.owner==='lunar'?'planetary-lunar-optional':'invasion-body-status-'+t.id;push('commitment:'+t.id+':'+c.owner,c.owner,t.id,c.name||'Paid construction',{status:'Progress not reported',priority:'decision',reason:'The shared queue reports this commitment. Open its controls for the current work and supply.'},'Already paid. No completion rate is reported here.',workSection(t.id,section,'Inspect this commitment',['invasion-theater-account']));}
 return out;
}
