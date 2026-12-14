import {isFinaleWaitRef,readFinaleWait,finaleWaitRefs,finaleWaitBlocker,finaleWaitMessage,finaleWaitMetric,finaleWaitProgressBlocker} from './late-wait-finale.js';
import {PLANETARY_THEATERS} from './planetary-theater-content.js';
import {PLANETARY_AWAKENING,awakeningStage} from './planetary-awakening-content.js';
import {awakeningComponentReadiness} from './planetary-awakening-anatomy.js';
import {PLANETARY_COGNITION,PLANETARY_COGNITION_PLANS} from './planetary-cognition-content.js';
import {planetaryTheaterNamedSites,planetaryNativeRemainderView} from './planetary-theaters.js';

const rows=x=>Array.isArray(x)?x:[],n=x=>Number.isFinite(x)?Math.max(0,x):0;
const region=id=>PLANETARY_THEATERS.find(t=>t.id===id)?.name||'this known region';
const EPS=1e-7,near=(a,b)=>Math.abs(a-b)<=Math.max(EPS,Math.abs(b)*1e-10);
const node=(s,id)=>s.planetaryMetabolism?.nodes?.[id];
const reservation=(s,o)=>rows(s.planetaryMetabolism?.reservations).find(r=>r.id===o.reservationId&&r.operationId===o.id);
export const isLateWaitRef=ref=>isFinaleWaitRef(ref)||typeof ref==='string'&&['late-organ:','late-plan:','late-operation:'].some(p=>ref.startsWith(p));

// Read-only adapters. Terminal outcomes come from the retained, exact owner;
// neither a removed brood nor a missing order is evidence of success.
function read(s,ref){
 if(isFinaleWaitRef(ref))return readFinaleWait(s,ref);
 const [kind,id,theaterId,startedAt]=String(ref).split(':');
 if(kind==='late-organ'){
  const stage=rows(s.planetaryAwakening?.stages).find(r=>r.id===id),c=rows(stage?.components).find(c=>c.theaterId===theaterId&&String(c.startedAt)===startedAt);
  if(!c)return null;
  const readiness=awakeningComponentReadiness(s,c),remainingWork=Math.max(0,n(c.livingKg)*PLANETARY_AWAKENING.workPerKg-n(c.workKg)),biologicalSeconds=Math.max(0,c.startedAt+PLANETARY_AWAKENING.maturitySeconds-n(s.elapsed));
  const complete=!c.pendingRepair&&c.status==='mature'&&c.livingKg>0&&near(readiness.matureKg,c.livingKg);
  return {kind,record:c,stage,complete,active:!complete&&c.status!=='reclaimed',scope:{theaterIds:[theaterId],siteIds:[]},name:`Develop the ${awakeningStage(id)?.organ||'paid organ'} at ${region(theaterId)}`,progress:readiness.workFactor+readiness.ageFactor,remainingWork,biologicalSeconds,state:c.status};
 }
 if(kind==='late-plan'){
  const p=rows(s.planetaryCognition?.plans).find(p=>p.id===id);if(!p)return null;
  const complete=p.status==='active'&&p.preparedSeconds>=PLANETARY_COGNITION.preparationSeconds;
  return {kind,record:p,complete,active:!complete,scope:{theaterIds:[p.theaterId],siteIds:[]},name:`Neural preparation: ${PLANETARY_COGNITION_PLANS.find(d=>d.id===p.kind)?.name||'the selected plan'} at ${region(p.theaterId)}`,progress:n(p.preparedSeconds),remainingWork:Math.max(0,PLANETARY_COGNITION.preparationSeconds-n(p.preparedSeconds)),state:p.status};
 }
 if(kind==='late-operation'){
  const o=rows(s.planetaryWar?.assaults).find(o=>o.id===id&&(!o.actorId||o.actorId==='player'));if(!o)return null;
  const active=['deploying','fighting','returning','custody'].includes(o.status),phase={deploying:0,fighting:1,custody:2,returning:3,won:4,withdrawn:4,defeated:4}[o.status]||0;
  const order=node(s,o.targetTheaterId)?.processingOrder,matching=order&&order.sourceSiteId===(o.strongholdSiteId||null)&&order.sourceDomainId===(o.sourceDomainId||null)?order:null;
  const progress=phase+n(o.travelProgressSeconds)/Math.max(1,n(o.status==='returning'?o.returnSeconds:o.route?.travelSeconds))+n(o.progressKm2)/Math.max(1,n(o.areaKm2))+n(o.workedSeconds)/Math.max(1,n(o.serviceSeconds))+n(o.capturedPeople)/Math.max(1,n(o.requestedPeople))+(matching?(n(matching.processedPeople)+n(matching.workKg)/45)/Math.max(1,n(matching.requestedPeople)):0);
  return {kind,record:o,matching,complete:o.status==='won'&&Number.isFinite(o.endedAt),active,scope:{theaterIds:[...new Set([o.sourceTheaterId,o.targetTheaterId])],siteIds:[o.strongholdSiteId,o.targetSiteId].filter(Boolean)},name:`Resolve the paid ${o.kind==='roundup'?'capture duty':o.kind==='recon'?'survey':'operation'} at ${region(o.targetTheaterId)}`,progress,remainingWork:0,state:o.status};
 }
 return null;
}
export function lateWaitScope(s,ref){return read(s,ref)?.scope||null;}
// These are raw descriptors. The bounded-wait owner applies its current-known
// gate before displaying them or accepting an order.
export function lateWaitTargets(s){
 const refs=[
  ...finaleWaitRefs(s),
  ...rows(s.planetaryAwakening?.stages).flatMap(r=>rows(r.components).filter(c=>!c.pendingRepair&&c.status!=='deployed').map(c=>`late-organ:${r.id}:${c.theaterId}:${c.startedAt}`)),
  ...rows(s.planetaryCognition?.plans).filter(p=>p.preparedSeconds<PLANETARY_COGNITION.preparationSeconds).map(p=>'late-plan:'+p.id),
  ...rows(s.planetaryWar?.assaults).map(o=>'late-operation:'+o.id),
 ];
 return refs.flatMap(ref=>{const t=read(s,ref);return t?.active?[{ref,kind:'completion',name:t.name+((t.kind==='late-organ'&&near(t.record.workKg,n(t.record.livingKg)*PLANETARY_AWAKENING.workPerKg)||t.kind==='late-cradle'&&near(t.record.maturedKg,t.record.structureKg))&&t.biologicalSeconds>0?' (work ready; biological development remains)':''),siteId:null,progress:t.progress,remaining:t.remainingWork,state:t.state,...(['late-organ','late-cradle'].includes(t.kind)?{remainingWorkKg:t.remainingWork,remainingBiologicalSeconds:t.biologicalSeconds,workReady:t.kind==='late-cradle'?near(t.record.maturedKg,t.record.structureKg):near(t.record.workKg,n(t.record.livingKg)*PLANETARY_AWAKENING.workPerKg)}: {})}]:[];});
}
const supplyReason=(s,id)=>{const r=node(s,id);return !r?'The paying regional body is no longer available.':!(r.fuelKg>0&&r.operatingFactor>0)?'Resupply the actual regional body before continuing this work.':!(r.roles?.freight>0&&r.roles?.synapse>0)?'Maintain mature local freight and synaptic tissue before continuing this work.':'';};
export function lateWaitBlocker(s,ref,api={}){
 const t=read(s,ref);if(!t)return 'The exact selected work is no longer available; its completion is not confirmed.';
 const p=t.record;
 if(isFinaleWaitRef(ref))return finaleWaitBlocker(s,t,api);
 if(t.kind==='late-organ'){
  if(p.status==='deployed')return 'The selected anatomy is deployed on a hunt. Review that actual journey instead of waiting for development.';
  if(p.pendingRepair)return 'The selected organ now has a separate repair commitment. Review its surviving tissue and new development first.';
  if(t.stage.mode!=='active')return 'The selected organ is paused or being reclaimed. Restore its active development before waiting.';
  if(!(p.livingKg>0))return 'The selected paid organ has no surviving tissue.';
  const reason=supplyReason(s,p.theaterId);if(reason)return reason;
  if(!(s.planetaryAwakening?.pools?.[p.theaterId]?.fuelKg>0))return 'Resupply this organ’s own fuel pool before continuing its development.';
  if(!t.complete&&t.remainingWork>EPS){
   if(typeof api.awakeningProof!=='function')return 'Current native organ support cannot be verified.';
   const c=rows(api.awakeningProof(s)?.stages).find(r=>r.id===t.stage.id)?.components?.find(c=>c.theaterId===p.theaterId&&c.startedAt===p.startedAt);
   if(!(c?.operating?.constructionFactor>0))return c?.operating?.reason||'The selected organ has no current supplied construction capacity.';
  }
 }
 if(t.kind==='late-plan'){
  const reason=supplyReason(s,p.theaterId);if(reason)return reason;
  if(typeof api.planSupport!=='function')return 'Current native neural preparation support cannot be verified.';
  const support=api.planSupport(s,p.id);return support?.ok?'':support?.reason||'The selected neural preparation has no current support or work to perform.';
 }
 if(t.kind==='late-operation'&&t.active){
  const r=reservation(s,p);if(!r||r.status!=='reserved')return 'The selected operation no longer holds its exact paid body allocation.';
  if(!(n(r.assaultKg)+n(r.infiltrationKg)+n(r.defenseKg)>0))return 'No tissue survives in the selected operation.';
  if(!(r.fuelKg>0))return 'The selected operation has no carried fuel. Review its actual supply or withdrawal.';
  if(p.status==='custody'){
   const pool=p.sourceDomainId?planetaryNativeRemainderView(s,p.sourceDomainId):p.strongholdSiteId?planetaryTheaterNamedSites(s,p.targetTheaterId).find(t=>t.siteId===p.strongholdSiteId):s.planetaryTheaters?.theaters?.[p.targetTheaterId];
   if(!pool||pool.disabledReason)return pool?.disabledReason||'The selected custody pool is no longer available.';
   if(pool.captured>0){
    if(!t.matching||t.matching.processedPeople>=t.matching.requestedPeople)return 'Living captives still need an explicit disposition decision. Waiting does not process or release them.';
    const reason=supplyReason(s,p.targetTheaterId);if(reason)return reason;
    if(!(node(s,p.targetTheaterId)?.roles?.feeding>0))return 'The selected custody processing needs actual local feeding tissue.';
   }
  }
 }
 return '';
}
export function lateWaitOutcome(s,ref){
 const t=read(s,ref);if(!t)return {completed:false,message:'The exact selected work disappeared. Completion is not confirmed.'};
 if(isFinaleWaitRef(ref))return t.complete||!t.active?{completed:t.complete,message:finaleWaitMessage(t)}:null;
 if(t.complete)return {completed:true,message:t.kind==='late-organ'?'The selected surviving organ completed its paid work and biological development. Continued fuel and support are still required.':t.kind==='late-plan'?'The selected neural plan finished preparation. Its continuing operation still needs paid work and attention.':'The selected operation’s own record confirms completion. Inspect its actual territory, custody and returned tissue.'};
 if(!t.active)return {completed:false,message:t.record.reason||'The selected work ended without confirmed completion.'};
 return null;
}
export function lateWaitMetric(s,ref){
 const t=read(s,ref);if(!t)return {};
 const p=t.record;
 if(isFinaleWaitRef(ref))return finaleWaitMetric(s,t);
 if(t.kind==='late-organ')return {tissueKg:n(p.livingKg),health:awakeningComponentReadiness(s,p).scaffoldFactor,lostKg:n(s.planetaryAwakening?.pools?.[p.theaterId]?.lostKg),remainingWork:t.remainingWork};
 if(t.kind==='late-plan')return {remainingWork:t.remainingWork,lostKg:n(node(s,p.theaterId)?.growth?.lostKg)+n(s.planetaryNeuralHarvest?.nodes?.[p.theaterId]?.lostKg)+n(s.planetaryNeuralSupport?.totals?.lostKg)};
 if(t.kind==='late-operation')return {lostKg:n(p.lostKg)};
 return {};
}

export function lateWaitProgressBlocker(s,ref,previous,stepped){
 if(isFinaleWaitRef(ref))return finaleWaitProgressBlocker(s,ref,previous,stepped);
 const t=read(s,ref);
 if(t?.kind==='late-plan'&&!t.complete&&stepped&&Number.isFinite(previous)&&t.progress<=previous)return t.record.reason||'The selected neural preparation made no paid progress. Review its actual support.';
 return '';
}
