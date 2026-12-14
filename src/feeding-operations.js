/** Operational explanations and commands over existing source, freight and growth owners.
 * All displayed stocks retain their native owner; delivery receipts are not inventory. */
import {feedingFrontsQuote} from './feeding-fronts.js';
import {hungerSwarmQuote,hungerSwarmWorkReason,hungerSwarmGarrison} from './hunger-swarm.js';
import {livingBodyGrowthPreview} from './living-body-network.js';
const rows=v=>Array.isArray(v)?v:[],n=v=>Number.isFinite(v)?Math.max(0,v):0;
const at=(s,id)=>s.sites?.find(t=>t.id===id);
const ended=r=>['completed','cancelled','lost','discarded'].includes(r.status);
const no=reason=>({ok:false,reason,message:reason});
const output=(s,r)=>r.plan==='managed'?Math.max(0,n(s.hungerBiosphere?.regions?.[r.siteId]?.harvestedStock)-r.harvestStart):n(rows(s.hungerSwarm?.jobs).find(j=>j.id===r.nativeJobId)?.yielded);
export function feedingOperationQuote(s,p,api={}){
 const q=feedingFrontsQuote(s,p,api);if(!q.ok)return q;
 const source=q.plan==='managed'?null:hungerSwarmQuote(s,q.plan==='rapid'?'harvest':'convert',q.siteId);
 return {...q,sourceCost:source?.cost||0,sourceWork:source?.duration||0,sourceStock:source?.stock||0,sourceYield:source?source.stock*source.yield:null,sourceEnergy:source?.energy||0,sourceAttention:source?.attention||0,maximumCapital:(source?.cost||0)+q.maxCost,
  costExplanation:q.plan==='managed'?'Existing gathering uses the source, power and operating costs already allocated here. The growth order is paid only when its prerequisites are met.':'Source processing is paid now; the bounded growth order is paid later from the receiving reserve. Freight and ongoing upkeep are separate.'};
}
export function feedingOperationAction(s,action,p={},api={}){
 if(action!=='feeding-front-retarget')return null;
 if(s.event||s.ending)return no('Resolve the current moment first.');
 const r=rows(s.feedingFronts?.plans).find(r=>r.id===p.id),source=at(s,r?.siteId),receiver=at(s,p.receiverId||r?.receiverId);
 if(!r||ended(r)||r.growthProjectId||r.status==='growing')return no('Only an unfinished front with no committed growth can change its destination.');
 if(!source?.owned||source.ruined||!source.discovered||source.health<=0||(source.owner||null)!==r.ownerAtStart)return no('The original source authority is unavailable.');
 if(!receiver||![source.id,api.home?.(s)?.id].includes(receiver.id))return no('Choose this source or the current receiving heart.');
 if(receiver.id!==r.receiverId&&r.delivered>0)return no('This front already has delivery receipts. Keep those receipts: cancel the plan and review a new undertaking instead.');
 const why=api.authorityReason?.(s,source)||api.authorityReason?.(s,receiver);if(why)return no(why);
 const q=livingBodyGrowthPreview(s,receiver.id,p.organId||r.organId,api);
 if(!q||q.disabledReason||q.cost>r.maxCost)return no(q?.disabledReason||'This growth exceeds the existing maximum cost; review a new plan instead.');
 if(p.confirm!==true)return no('Confirm the changed growth destination. No reserves or completed deliveries will move.');
 if(receiver.id===r.receiverId&&(p.organId||r.organId)===r.organId)return no('Choose a changed receiving body or organ.');
 r.receiverId=receiver.id;r.receiverOwnerAtStart=receiver.owner||null;r.organId=q.organId;
 if(r.status==='delivery'&&r.siteId===r.receiverId)r.delivered=Math.min(r.goal,output(s,r));
 r.reason='The future growth destination changed. Material remains in its actual reserve and the original source work continues.';
 return {ok:true,message:r.reason,reason:''};
}
export function feedingOperationView(s,model,f={},api={}){
 if(!model)return model;
 return {...model,plans:rows(model.plans).map(r=>{
  const t=at(s,r.siteId),j=rows(s.hungerSwarm?.jobs).find(j=>j.id===r.nativeJobId),rate=f.siteRates?.[r.siteId]||{},work=f.hungerSwarmRates?.[j?.id],active=!ended(r);
  const processing=j?.status==='building'?n(j.stock)*n(j.yield)*n(work?.rate)/Math.max(1,j.duration):r.plan==='managed'?n(rate.gather):0;
  const delivery=rows(f.transfers).filter(x=>x.from===r.siteId&&x.to===r.receiverId).reduce((a,x)=>a+n(x.rate),0);
  const block=j?.status==='building'?hungerSwarmWorkReason(s,j,api)||work?.reason||'':'';
  const remainingReserved=j?Math.max(0,j.stock-j.processed-n(j.lostStock)):0;
  const refund=j?.status==='building'?j.cost*(1-j.progress/j.duration):0;
  const upkeep=n(rate.fuel)+n(rate.hungerUpkeepTotal)+n(rate.dominionUpkeep)+n(rate.settlementUpkeep)+n(rate.lifeWorldUpkeep)+n(rate.experienceWorldUpkeep);
  const localReserve=n(t?.biomass),exportable=Math.max(0,localReserve-n(t?.reserve));
  let limiter=ended(r)?r.reason:r.paused?(r.plan==='managed'?'Growth commitment is paused. Native gathering continues under its explicit ecological policy.':'Finite source processing and growth commitment are paused.'):
   block||(!n(rate.maintenanceFactor)&&rate.maintenanceFactor!==undefined?'Local anatomy lacks maintenance power.':r.status==='growing'?'Food is committed to the selected installation; its native work allocation controls completion.':r.siteId!==r.receiverId&&delivery<processing?'Circulation is slower than processing. Recovered material shares the local reserve until actually exported.':r.reason||'Native work is proceeding.');
  const actions=[...rows(r.actions).map(a=>a.action==='feeding-front-cancel'?{...a,confirmation:`Cancel this coordination plan? At this instant ${refund.toFixed(2)} kg unused source capital and ${remainingReserved.toFixed(2)} kg unprocessed source can return locally. Consumed ground, previous deliveries and paid growth remain. A committed growth project must be cancelled separately.`}:a)];
  if(active){
   const q=livingBodyGrowthPreview(s,r.siteId,'conduit',api);
   actions.push({label:'Expand local circulation',action:'build',payload:{siteId:r.siteId,id:'conduit'},cost:q?.cost,reason:q?.disabledReason||(!q?'A current growth quote is unavailable.':''),available:!!q&&!q.disabledReason});
   if(r.plan==='managed'){
    const policy=s.livingPlanet?.regions?.[r.siteId]?.policy,next=policy==='reserve'?'balanced':'reserve';
    actions.push({label:next==='reserve'?'Throttle extraction; protect more source':'Resume bounded-surplus extraction',action:'life-planet-policy',payload:{siteId:r.siteId,policy:next},reason:'',available:true,confirmation:'Change the actual local gathering policy. Existing consumed ground stays consumed; this does not change other local processing orders.'});
   }
   if(t?.reserve>40)actions.push({label:'Export more; keep only 40 kg locally',action:'reserve',payload:{siteId:r.siteId,value:40},reason:api.authorityReason?.(s,t)||'',available:!api.authorityReason?.(s,t),confirmation:'Lower this source’s real reserve floor to 40 kg. Native circulation may export more; local fuel, defense and growth will have less stored buffer.'});
   if(!r.growthProjectId&&r.receiverId!==r.siteId&&r.delivered===0)actions.push({label:'Grow this organ at the front instead',action:'feeding-front-retarget',payload:{id:r.id,receiverId:r.siteId,organId:r.organId,confirm:true},reason:'',available:true,confirmation:'Retarget future paid growth to this front. No biomass is teleported and the existing maximum cost still applies.'});
  }
  return {...r,actions,limiter,account:{remainingUnreserved:n(t?.feedstock),remainingReserved,processed:n(j?.processed),recovered:n(r.output),processingRate:processing,deliveryRate:delivery,localReserve,exportable,sourceCost:n(j?.cost),growthCost:n(r.growthCost),maximumGrowth:r.maxCost,upkeep,sourceRefund:refund,sourceReturn:remainingReserved,processingLoss:Math.max(0,n(j?.processed)-n(j?.yielded)),garrison:t?.owner?hungerSwarmGarrison(s,t):null},retargetable:active&&!r.growthProjectId,retargetReceivers:[r.siteId,api.home?.(s)?.id].filter((x,i,a)=>x&&a.indexOf(x)===i).map(id=>({id,name:at(s,id)?.name})),retargetOrgans:rows(api.feedingGrowthChoices?.(s,r.receiverId)||[])};
 })};
}
