import { campaignStrategyView } from './campaign-strategy.js';
/** Persistent campaign orchestration. Every material, force, population, journey
 * and ecological change remains owned by a native system. Limits and receipts
 * below are permissions/observations, not a second spendable resource ledger. */
import { groupsAvailable, operationReason, launchOperation, forcesAction, recruitForActor, communityForceRouteReason, forceGroupObserved } from './forces.js';
import { hungerDomainsAction, hungerDomainsQuote, HUNGER_DOMAIN_MODES } from './hunger-domains.js';
import { livingConflictQuote, livingConflictAction, livingConflictView } from './living-conflict.js';
import { livingConflictLinkReason } from './living-conflict-links.js';
import { regionalTransportQuote, regionalTransportAction } from './regional-transport.js';
import { earthDomainForState } from './earth-setting.js';
import { daughterAt } from './governance.js';
import { PLANETARY_RESPONSE_RULES } from './planetary-response-network-content.js';

export const CAMPAIGN_THEATER_LIMITS = Object.freeze({ theaters:16, fronts:48, activeOrders:64, orders:128, receipts:64, exceptions:96, reinforcements:96, recheck:15, reinforcementInterval:180 });
const L=CAMPAIGN_THEATER_LIMITS, rows=x=>Array.isArray(x)?x:[], now=s=>s.elapsed||0, at=(s,id)=>rows(s.sites).find(t=>t.id===id), sum=a=>a.reduce((n,x)=>n+x,0);
const yes=(message='',extra={})=>({ok:true,message,...extra}), no=message=>({ok:false,message,reason:message});
const bounded=(n,min=0,max=1e12)=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max;
const text=(v,max=120)=>typeof v==='string'&&v.length>0&&v.length<=max;
const operationLive=o=>['moving','fighting','holding','returning','feeding'].includes(o?.status);
const domainLive=j=>['survey','foothold','working','returning'].includes(j?.status);
const orderLive=o=>!['completed','cancelled','failed'].includes(o.status);
const m=s=>s.campaignTheaters;
const allFronts=s=>rows(m(s)?.theaters).flatMap(t=>t.fronts);
const frontAt=(s,id)=>allFronts(s).find(f=>f.id===id);
const theaterAt=(s,id)=>rows(m(s)?.theaters).find(t=>t.id===id||t.fronts.some(f=>f.id===id));
const controller=(s,t)=>t?daughterAt(s,t)?.id||(t.owned?'player':t.owner||null):null;
const authority=(s,t,api)=>!t?.owned||t.ruined||!(t.health>0)||controller(s,t)!=='player'?'The actual supporting body is no longer under your living command.':api.authorityReason?.(s,t)||'';
const stamp=(s,id)=>{const t=at(s,id);return {siteId:id,owner:t?.owner||null,controller:controller(s,t)};};
const sameStamp=(s,a)=>{const b=stamp(s,a.siteId);return a.owner===b.owner&&a.controller===b.controller;};
const emptyArchive=()=>({orders:0,completed:0,cancelled:0,failed:0,committedKg:0,exceptions:0,reinforcements:0,humanCommittedKg:0});
export const createCampaignTheaters=(s={})=>({version:1,serial:0,createdAt:now(s),lastTickAt:now(s),theaters:[],orders:[],exceptions:[],reinforcements:[],archive:emptyArchive()});
const nativeRows=(s,system)=>system==='forces'?rows(s.forces?.operations):system==='domains'?rows(s.hungerDomains?.jobs):system==='conflict'?rows(s.livingConflict?.objectives):rows(s.regionalTransport?.orders);
const native=(s,r)=>nativeRows(s,r.system).find(j=>j.id===r.id);
const nativeLive=(s,r)=>{const n=native(s,r);return r.system==='forces'?operationLive(n):r.system==='domains'?domainLive(n):r.system==='conflict'?n?.status==='active':!!n&&(!['completed','cancelled'].includes(n.status)||rows(s.regionalTransport?.voyages).some(v=>v.orderId===n.id));};
function note(s,frontId,orderId,code,reason){
 const state=m(s),last=state.exceptions.at(-1);
 if(last&&last.frontId===frontId&&last.orderId===orderId&&last.code===code&&last.reason===reason){last.lastAt=now(s);last.count++;return;}
 state.exceptions.push({id:`campaign-exception-${++state.serial}`,frontId,orderId,code,reason,at:now(s),lastAt:now(s),count:1});
 if(state.exceptions.length>L.exceptions){state.archive.exceptions+=state.exceptions.length-L.exceptions;state.exceptions.splice(0,state.exceptions.length-L.exceptions);}
}
export function compactCampaignTheaters(s){
 const state=m(s);if(!state)return;
 const done=state.orders.filter(o=>!orderLive(o)&&!o.receipts.some(r=>nativeLive(s,r))),drop=new Set(done.slice(0,Math.max(0,done.length-32)).map(o=>o.id));
 for(const o of state.orders)if(drop.has(o.id)){state.archive.orders++;state.archive[o.status]++;state.archive.committedKg+=o.committedKg;}
 state.orders=state.orders.filter(o=>!drop.has(o.id));
 const retired=state.reinforcements.filter(r=>!operationLive(native(s,{system:'forces',id:r.operationId}))),removed=new Set(retired.slice(0,Math.max(0,retired.length-32)).map(r=>r.id));
 for(const r of state.reinforcements)if(removed.has(r.id)){state.archive.reinforcements++;state.archive.humanCommittedKg+=r.costKg;}
 state.reinforcements=state.reinforcements.filter(r=>!removed.has(r.id));
}
function freightRegionBound(s,f,id,api){
 const r=api.planetaryScaleRegions?.(s).find(r=>r.id===id);if(!r)return false;
 const anchor=r.siteId||(id.startsWith('site:')?id.slice(5):null),allowed=new Set([...f.supplySiteIds,f.sourceId,f.targetId]);
 return anchor?allowed.has(anchor):!!f.domainId&&r.domainId===f.domainId&&allowed.has(r.sourceSiteId);
}
function freightRouteReason(s,f,p,api){
 if(!freightRegionBound(s,f,p.fromId,api)||!freightRegionBound(s,f,p.toId,api))return 'Freight endpoints must belong to this front’s actual bodies, declared supply dependencies or supported continental geography.';
 const route=api.planetaryScaleRoute?.(s,p.fromId,p.toId);if(!route)return 'The actual paid regional freight dependency is cut or unpowered.';
 if(route.some(id=>!freightRegionBound(s,f,id,api)))return 'Declare every physical regional route anchor in this front’s supply dependencies before authorizing freight.';
 return '';
}
function retirementReason(s,t){
 if(!t)return 'Choose an existing theater.';
 if(t.fronts.some(f=>f.status!=='withdrawn'))return 'Withdraw every front before retiring this theater.';
 const ids=new Set(t.fronts.map(f=>f.id));
 if(rows(m(s)?.orders).some(o=>ids.has(o.frontId)&&(orderLive(o)||o.receipts.some(r=>nativeLive(s,r))))||rows(m(s)?.reinforcements).some(r=>ids.has(r.frontId)&&operationLive(native(s,{system:'forces',id:r.operationId})))||rows(s.hungerDomains?.jobs).some(j=>domainLive(j)&&t.fronts.some(f=>f.domainId===j.domainId&&f.sourceId===j.siteId)))return 'Native commitments or return journeys still depend on this theater.';
 return '';
}
function routeReason(s,f,api,forecast){
 for(const a of f.authority){if(!sameStamp(s,a))return 'Supply authority changed. This instruction cannot silently renew its old permission.';const why=authority(s,at(s,a.siteId),api);if(why)return why;}
 for(let i=1;i<f.supplySiteIds.length;i++){
  const from=at(s,f.supplySiteIds[i-1]),to=at(s,f.supplySiteIds[i]);
  if(!from?.neighbors?.includes(to?.id))return 'A supply dependency is not a real neighboring connection.';
  const cut=livingConflictLinkReason(s,from.id,to.id);if(cut)return cut;
  const nativeReason=api.campaignSupplyConnectionReason?.(s,from.id,to.id,forecast);if(nativeReason)return nativeReason;
 }
 for(const o of rows(m(s)?.orders).filter(o=>o.frontId===f.id&&o.kind==='logistics'&&orderLive(o))){const why=freightRouteReason(s,f,o.payload,api);if(why)return why;}
 if(f.feedingPlanId){const p=rows(s.feedingFronts?.plans).find(p=>p.id===f.feedingPlanId);if(!p||['lost','cancelled','discarded'].includes(p.status))return 'The exact supporting feeding plan was lost or stopped.';if(p.paused)return 'The supporting feeding plan is paused.';}
 return '';
}
function validateFront(s,p,t,api){
 const source=at(s,p.sourceId),target=at(s,p.targetId||p.sourceId),supply=p.supplySiteIds||[p.sourceId];
 if(!text(p.name||target?.name)||!source||!target?.discovered)return no('Choose a known physical gateway and objective.');
 const why=authority(s,source,api);if(why)return no(why);
 if(t.scale==='continental'&&((s.campaign?.act||1)<4||!s.discoveries?.includes('planetary_metabolism')))return no('Continental campaigns require Act IV and planetary metabolism.');
 if(p.domainId){const d=earthDomainForState(s,p.domainId);if(!d||!d.gatewaySiteIds.includes(source.id)||t.scale!=='continental')return no('A continental front needs its exact real geographic gateway.');}
 if(!Array.isArray(supply)||!supply.length||supply.length>16||new Set(supply).size!==supply.length||supply.at(-1)!==source.id||supply.some(id=>!at(s,id)))return no('Choose a short distinct supply path ending at this gateway.');
 if(p.feedingPlanId&&!rows(s.feedingFronts?.plans).some(r=>r.id===p.feedingPlanId&&[r.siteId,r.receiverId].includes(source.id)))return no('The feeding dependency must actually serve this gateway.');
 const f={id:'pending',name:p.name||target.name,sourceId:source.id,targetId:target.id,domainId:p.domainId||null,supplySiteIds:[...supply],authority:supply.map(id=>stamp(s,id)),feedingPlanId:p.feedingPlanId||null,status:'active',createdAt:now(s),changedAt:now(s),isolatedAt:null,nextHumanAt:now(s)+L.recheck,reason:''};
 const reason=routeReason(s,f,api);return reason?no(reason):yes('',{front:f});
}
function orderSpec(s,f,p){
 const x=p.payload||{},kind=p.kind;
 if(kind==='operation')return {kind:x.kind||'secure',sourceId:f.sourceId,siteId:f.targetId,groupIds:[...rows(x.groupIds)],support:x.support??40,withdrawAt:Number((1-(p.lossFraction??.35)).toFixed(8))};
 if(kind==='domain')return {siteId:f.sourceId,domainId:f.domainId,mode:x.mode||'harvest',areaKm2:x.areaKm2??.1,groupIds:[...rows(x.groupIds)],confirm:p.confirm===true};
 if(kind==='objective')return {sourceId:f.sourceId,targetId:f.targetId,kind:x.kind,connectionId:x.connectionId||null,organId:x.organId||null,groupIds:[...rows(x.groupIds)],support:x.support??40,withdrawAt:Number((1-(p.lossFraction??.35)).toFixed(8))};
 if(kind==='logistics')return {batchId:x.batchId,fromId:x.fromId||`site:${f.sourceId}`,toId:x.toId||`site:${f.targetId}`,kind:'deliver',amount:x.amount,reserveKg:p.reserveKg??100,protection:x.protection||'auto'};
 return null;
}
/** A quote does not reserve or spend; the native command revalidates immediately
 * before its own atomic debit. Reach, protected habitat, vessels, costs and
 * actual groups are quoted by their authoritative owners, not copied here. */
export function campaignOrderQuote(s,p={},api={}){
 const f=frontAt(s,p.frontId);if(!f)return no('Choose a persistent campaign front.');
 if(f.status!=='active')return no(f.reason||'Resume this front before issuing a new order.');
 const why=routeReason(s,f,api);if(why)return no(why);
 const spec=orderSpec(s,f,p);if(!spec)return no('Choose a supplied operation, exact objective, continental expedition or freight order.');
 let costKg=0,payers=[],reason='',system=p.kind==='operation'?'forces':p.kind==='domain'?'domains':p.kind==='objective'?'conflict':'transport';
 if(p.kind==='operation'){
  if(!['secure','defend','contest'].includes(spec.kind))return no('Use an exact tactical objective for route cuts or organ attacks. Raids retain their own capture contract.');
  reason=operationReason(s,{...spec,actorId:'player'},api);costKg=spec.support;payers=[{siteId:f.sourceId,costKg}];
 }else if(p.kind==='domain'){
  const d=earthDomainForState(s,spec.domainId),mode=HUNGER_DOMAIN_MODES.find(d=>d.id===spec.mode);
  if(!d||!mode||!bounded(spec.areaKm2,.001,d.areaKm2*.1)||theaterAt(s,f.id).scale!=='continental')return no('Choose a bounded native continental tract and purpose.');
  const q=hungerDomainsQuote(s,spec,api);if(!q.ok)return q;costKg=q.cost;payers=[{siteId:f.sourceId,costKg}];
  if(['harvest','convert'].includes(mode.id)&&p.confirm!==true)return no('Explicitly approve this bounded destructive campaign; affected people and habitat cannot be restored by canceling.');
 }else if(p.kind==='objective'){
  if(!['sever','organ'].includes(spec.kind))return no('Choose an exact severed connection or observed organ objective.');
  const q=livingConflictQuote(s,spec.kind,spec,api);if(!q.ok)return q;
  for(const a of q.specs||[]){let payer=payers.find(x=>x.siteId===a.sourceId);if(!payer){payer={siteId:a.sourceId,costKg:0};payers.push(payer);}payer.costKg+=a.support;}
  costKg=sum(payers.map(a=>a.costKg));
 }else{
  if(!api.planetaryScaleRegions||!api.planetaryScaleBank||!api.planetaryScaleRoute)return no('The native regional transport and paid artery owners must be connected.');
  const geography=freightRouteReason(s,f,spec,api);if(geography)return no(geography);
  const q=regionalTransportQuote(s,spec,api);if(q.reason)return no(q.reason);
  // One finite departure per native order. Losses may not authorize an unlimited
  // replacement loop; a later run must fit the remaining campaign budget.
  spec.amount=Math.min(spec.amount,q.cargoKg);costKg=spec.amount+q.provisionsKg*2+q.supportKg;
  payers=[{regionId:spec.fromId,costKg}];
 }
 if(reason)return no(reason);
 if(!bounded(costKg,0)||!bounded(p.budgetKg,costKg)||!bounded(p.reserveKg??100)||!Number.isSafeInteger(p.maxRuns??1)||!bounded(p.maxRuns??1,1,L.receipts)||!bounded(p.interval??L.recheck,1,600)||!bounded(p.maxSeconds??1800,1,86400)||!bounded(p.lossFraction??.35,.1,.9)||!bounded(p.supplyGraceSeconds??30,0,600))return no('Approve finite budget, reserve, runs, duration, loss threshold and recheck limits.');
 for(const a of payers){const bank=a.regionId?api.planetaryScaleBank(s,a.regionId):at(s,a.siteId);if(!bank||bank.biomass-a.costKg<(p.reserveKg??100))return no('This commitment would cross the protected native source reserve.');}
 return yes('',{spec,system,costKg,payers});
}
function dispatch(s,o,f,api){
 const q=campaignOrderQuote(s,{...o,frontId:f.id,payload:o.payload,confirm:o.confirm,budgetKg:o.budgetKg-o.committedKg,maxSeconds:o.maxSeconds},api);if(!q.ok)return q;
 const sourceKeys=q.payers.map(p=>p.siteId?`site:${p.siteId}`:p.regionId);
 if(sourceKeys.some(id=>!o.payerIds.includes(id)))return no('This order would charge a source you have not approved.');
 let r,id;
 if(o.kind==='operation'){r=launchOperation(s,{...q.spec,actorId:'player'},api);id=r.operationId;}
 if(o.kind==='domain'){const serial=s.hungerDomains?.serial;r=hungerDomainsAction(s,'life-hunger-domain-start',q.spec,api);if(r.ok)id=s.hungerDomains.jobs.find(j=>j.id===`hunger-domain-${serial+1}`)?.id;}
 if(o.kind==='objective'){r=livingConflictAction(s,`life-conflict-${q.spec.kind}`,q.spec,api);id=r.objectiveId;}
 if(o.kind==='logistics'){const serial=s.regionalTransport?.serial;r=regionalTransportAction(s,'regional-order',q.spec,api);if(r.ok)id=s.regionalTransport.orders.find(j=>j.id===`regional-order-${serial+1}`)?.id;}
 if(!r?.ok)return r||no('This commitment could not begin.');
 if(!id)throw Error('A native campaign command succeeded without its exact owner receipt.');
 o.committedKg+=q.costKg;o.runs++;o.status='running';o.reason='';o.nextCheckAt=now(s)+o.interval;
 o.receipts.push({system:q.system,id,costKg:q.costKg,startedAt:now(s),endedAt:null,status:'active',initialCapital:0,lossKg:0,deliveredKg:0,departureClosed:false});
 const receipt=o.receipts.at(-1),n=native(s,receipt);receipt.initialCapital=q.system==='conflict'?sum(rows(n?.operationIds).map(id=>rows(s.forces?.operations).find(op=>op.id===id)?.initialCapital||0)):n?.initialCapital||sum(rows(n?.groupIds).map(id=>sum(rows(rows(s.forces?.groups).find(g=>g.id===id)?.capital))));
 return yes('Native forces or freight are committed. Travel, work and return still take actual time.',{nativeId:id});
}
function stopNative(s,r,api){
 const n=native(s,r);if(!n)return;
 if(r.system==='forces'&&operationLive(n))forcesAction(s,'operation-withdraw',{id:n.id},api);
 if(r.system==='domains'&&domainLive(n)&&n.status!=='returning')hungerDomainsAction(s,'life-hunger-domain-return',{id:n.id},api);
 if(r.system==='conflict'&&n.status==='active')livingConflictAction(s,'life-conflict-cancel',{id:n.id},api);
 if(r.system==='transport'&&!['cancelled','completed'].includes(n.status))regionalTransportAction(s,'regional-order-cancel',{orderId:n.id},api);
}
function pauseOrder(s,o,reason,code,api,withdraw=false){
 if(!orderLive(o))return;
 if(o.status!=='paused'||o.reason!==reason)note(s,o.frontId,o.id,code,reason);
 o.status='paused';o.reason=reason;
 if(withdraw)for(const r of o.receipts)if(nativeLive(s,r))stopNative(s,r,api);
}
function closeOrder(s,o,status,reason,api,withdraw=true){
 if(withdraw)for(const r of o.receipts)if(nativeLive(s,r))stopNative(s,r,api);
 o.status=status;o.reason=reason;o.endedAt=now(s);note(s,o.frontId,o.id,status,reason);
}
export function campaignTheatersAction(s,action,p={},api={}){
 if(!action?.startsWith('campaign-theater-')&&!action?.startsWith('campaign-order-'))return null;
 if(s.ending||s.event)return no('Resolve the current moment before changing campaign orders.');
 s.campaignTheaters||=createCampaignTheaters(s);const state=m(s);compactCampaignTheaters(s);
 if(action==='campaign-theater-create'){
  if(state.theaters.length>=L.theaters||!text(p.name)||!['regional','continental'].includes(p.scale))return no('Name a regional or continental theater within the bounded command limit.');
  if((s.campaign?.act||1)<(p.scale==='continental'?4:2))return no('Settlement operations finish the early game; regional theaters require Rooting and continental theaters require Act IV.');
  if(p.scale==='continental'&&!s.discoveries?.includes('planetary_metabolism'))return no('Recover planetary metabolism before opening a continental theater.');
  const t={id:`campaign-theater-${state.serial+1}`,name:p.name,scale:p.scale,createdAt:now(s),fronts:[]};
  if(p.sourceId&&allFronts(s).length>=L.fronts)return no('Finish and retire existing fronts before adding another.');
  const q=p.sourceId?validateFront(s,p,t,api):null;if(q&&!q.ok)return q;
  state.serial++;state.theaters.push(t);if(q){q.front.id=`campaign-front-${++state.serial}`;t.fronts.push(q.front);}
  return yes('A persistent command scope is established. It grants no forces, land or resources.',{id:t.id,frontId:t.fronts[0]?.id});
 }
 if(action==='campaign-theater-retire'){
  const t=theaterAt(s,p.theaterId),why=retirementReason(s,t);if(why)return no(why);const ids=new Set(t.fronts.map(f=>f.id));
  for(const o of state.orders.filter(o=>ids.has(o.frontId))){state.archive.orders++;state.archive[o.status]++;state.archive.committedKg+=o.committedKg;}
  for(const r of state.reinforcements.filter(r=>ids.has(r.frontId))){state.archive.reinforcements++;state.archive.humanCommittedKg+=r.costKg;}
  state.archive.exceptions+=state.exceptions.filter(e=>ids.has(e.frontId)).length;
  state.orders=state.orders.filter(o=>!ids.has(o.frontId));state.reinforcements=state.reinforcements.filter(r=>!ids.has(r.frontId));state.exceptions=state.exceptions.filter(e=>!ids.has(e.frontId));state.theaters=state.theaters.filter(x=>x.id!==t.id);
  return yes('The withdrawn scope is retired. Outcome and commitment totals are archived; no native forces, material, routes or losses are removed.');
 }
 if(action==='campaign-theater-add-front'){
  const t=theaterAt(s,p.theaterId);if(!t||allFronts(s).length>=L.fronts)return no('Choose a theater with room for another real front.');
  if(t.fronts.some(f=>f.sourceId===p.sourceId&&f.targetId===(p.targetId||p.sourceId)&&f.domainId===(p.domainId||null)))return no('This exact geographic objective already has a front.');
  const q=validateFront(s,p,t,api);if(!q.ok)return q;q.front.id=`campaign-front-${++state.serial}`;t.fronts.push(q.front);return yes('The front refers to actual geography and supply dependencies.',{id:q.front.id});
 }
 const f=frontAt(s,p.frontId||p.id);
 if(action==='campaign-theater-withdraw'){
  if(!f)return no('Choose a front.');f.status='withdrawn';f.changedAt=now(s);f.reason='New commitments stopped. Native survivors and manifests keep their real return journeys.';
  for(const o of state.orders.filter(o=>o.frontId===f.id&&orderLive(o)))closeOrder(s,o,'cancelled',f.reason,api);
  note(s,f.id,null,'withdrawn',f.reason);return yes(f.reason);
 }
 if(action==='campaign-theater-resume'){
  if(!f)return no('Choose a front.');const why=routeReason(s,f,api);if(why)return no(why);
  f.status='active';f.changedAt=now(s);f.isolatedAt=null;f.reason='';return yes('The original surviving supply network can support new orders. Old losses and cancellations remain.');
 }
 if(action==='campaign-order-start'){
  if(state.orders.length>=L.orders||state.orders.filter(orderLive).length>=L.activeOrders)return no('Finish or cancel active campaign orders before adding more.');
  const q=campaignOrderQuote(s,p,api);if(!q.ok)return q;
  if(p.confirm!==true)return no('Confirm this order, its purpose, budget and stop limits.');
  const o={id:`campaign-order-${state.serial+1}`,frontId:p.frontId,kind:p.kind,payload:q.spec,confirm:true,budgetKg:p.budgetKg,reserveKg:p.reserveKg??100,maxRuns:p.maxRuns??1,interval:p.interval??L.recheck,maxSeconds:p.maxSeconds??1800,lossFraction:p.lossFraction??.35,supplyGraceSeconds:p.supplyGraceSeconds??30,payerIds:q.payers.map(a=>a.regionId||`site:${a.siteId}`),targetAuthority:stamp(s,frontAt(s,p.frontId).targetId),createdAt:now(s),nextCheckAt:now(s),endedAt:null,runs:0,committedKg:0,status:'ready',reason:'',receipts:[]};
  const result=dispatch(s,o,frontAt(s,p.frontId),api);if(!result.ok)return result;state.serial++;state.orders.push(o);return yes('The order is underway within your chosen limits.',{id:o.id,...result});
 }
 const o=state.orders.find(o=>o.id===p.orderId||o.id===p.id);if(!o)return no('Choose an existing bounded order.');
 if(action==='campaign-order-limits'){
  if(!orderLive(o))return no('This instruction has already ended.');
  const budget=p.budgetKg===undefined?o.budgetKg:p.budgetKg,reserve=p.reserveKg===undefined?o.reserveKg:p.reserveKg;
  if(!bounded(budget,o.committedKg)||!bounded(reserve))return no('Use finite limits; the budget cannot undo material already committed.');
  const front=frontAt(s,o.frontId);if(!front||front.authority.some(a=>!sameStamp(s,a)))return no('The payer authority changed. Review a new instruction.');
  o.budgetKg=budget;o.reserveKg=reserve;o.nextCheckAt=now(s);
  return yes('Future commitments use the revised budget and protected reserve. Existing journeys keep their paid cargo, forces and withdrawal conditions. A paused instruction stays paused.');
 }
 if(action==='campaign-order-cancel'){if(!orderLive(o))return no('This order has already ended.');closeOrder(s,o,'cancelled','No further spending or departures. Already launched manifests retain their physical journeys.',api);return yes(o.reason);}
 if(action==='campaign-order-pause'){pauseOrder(s,o,'Paused by your instruction. Existing supplied commitments may finish.','paused',api);for(const r of o.receipts)if(r.system==='transport')stopNative(s,r,api);return yes(o.reason);}
 if(action==='campaign-order-resume'){
  if(o.status!=='paused')return no('Only a paused instruction can resume.');const front=frontAt(s,o.frontId),why=routeReason(s,front,api);if(why)return no(why);
  if(front.status!=='active'||!sameStamp(s,o.targetAuthority))return no('The target authority changed; review a new explicit instruction rather than silently renewing this one.');
  if(now(s)>=o.createdAt+o.maxSeconds||o.runs>=o.maxRuns&&!o.receipts.some(r=>nativeLive(s,r)))return no('This instruction reached its original run or time limit.');
  o.status=o.receipts.some(r=>nativeLive(s,r))?'running':'ready';o.nextCheckAt=now(s);o.reason='';return yes('The original remaining limits are retained, not renewed.');
 }
 return no('Unknown campaign instruction.');
}
function reconcile(s,o,api){
 for(const r of o.receipts){
  const n=native(s,r);if(!n){if(r.status==='active'){r.status='unavailable';r.endedAt=now(s);pauseOrder(s,o,'The order record is unavailable. Its outcome and any refund are unknown.','missing-receipt',api);}continue;}
  r.lossKg=r.system==='conflict'?sum(rows(n.operationIds).map(id=>rows(s.forces?.operations).find(op=>op.id===id)?.losses||0)):n.losses||n.bodyLoss||n.lostCargoKg||0;r.deliveredKg=n.cargoDelivered||n.delivered||0;
  if(r.system==='transport'&&!r.departureClosed&&rows(s.regionalTransport?.voyages).some(v=>v.orderId===r.id)){
   stopNative(s,r,api);r.departureClosed=true;
  }
  if(r.initialCapital>0&&r.lossKg/r.initialCapital>=o.lossFraction&&nativeLive(s,r))pauseOrder(s,o,'Losses reached your withdrawal threshold. Surviving formations are withdrawing.','loss-limit',api,true);
  if(!nativeLive(s,r)&&r.status==='active'){
   r.status=n.status;r.endedAt=now(s);
   const success=r.system==='forces'?n.status==='won':r.system==='domains'?['completed','returned'].includes(n.status)&&!n.retreat:r.system==='conflict'?n.status==='completed':r.departureClosed&&n.delivered>0||n.status==='completed';
   if(!success&&orderLive(o))pauseOrder(s,o,n.reason||'The order did not achieve its objective. Review the surviving front before another attempt.','setback',api);
  }
 }
}
function receivedThreat(s,actorId,siteId){
 const stale=PLANETARY_RESPONSE_RULES.staleAfter;
 const reports=rows(s.planetaryResponseNetwork?.reports).filter(r=>r.actorId===actorId&&r.siteId===siteId&&r.receivedAt<=now(s)&&now(s)-r.observedAt<stale&&['devouring','death','custody','conversion','ecological','military-threat'].includes(r.kind));
 const r=reports.sort((a,b)=>b.observedAt-a.observedAt)[0];if(r)return {system:'report',id:r.id,observedAt:r.observedAt,receivedAt:r.receivedAt};
 const evidence=rows(s.humanAgendas?.evidence).filter(e=>e.actorId===actorId&&e.siteId===siteId&&text(e.witnessId||e.series?.lastWitnessId)&&now(s)-(e.series?.lastObservedAt??e.observedAt)<stale&&(e.series?.lastObservedAt??e.observedAt)<=now(s)&&['devouring','death','custody','conversion','ecological','military-threat'].includes(e.kind));
 const e=evidence.sort((a,b)=>(b.series?.lastObservedAt??b.observedAt)-(a.series?.lastObservedAt??a.observedAt))[0];return e?{system:'evidence',id:e.id,observedAt:e.series?.lastObservedAt??e.observedAt,receivedAt:e.series?.lastObservedAt??e.observedAt}:null;
}
/** A completed located local case can commission one ordinary paid civic
 * operation. Trial both owners before the first real debit; retries return the
 * same receipt rather than buying a second army. */
export function campaignCommunityResponse(s,c,api={}) {
 const actual=rows(s.communityHunting?.cases).find(x=>x.id===c?.id),source=at(s,c?.communityId),target=at(s,c?.bodySiteId);
 if(!actual||actual!==c||!c.locationKnown||!source||source.owned||source.ruined||source.industry<=0||source.population<=0||source.administration==='rule'||source.owner!==c.sourceOwnerId||!s.campaign?.factions?.[source.owner]||!target?.owned||target.ruined||target.health<=0)return no('An actual surviving civic source and this exact located body are required.');
 const existing=rows(s.forces?.operations).find(o=>o.communityRoute?.caseId===c.id);
 if(existing)return yes('The original paid response is already underway.',{operationId:existing.id,sourceId:existing.sourceId,targetId:existing.targetId,actorId:existing.actorId,costKg:0,existing:true});
 if(rows(s.communityHunting?.armedResponses).some(r=>r.caseId===c.id))return no('This exact case already has its paid armed-response receipt.');
 const actorId=source.owner,route={caseId:c.id,siteIds:rows(c.routePath).slice().reverse(),retreatReason:''};
 const base={actorId,kind:'secure',sourceId:source.id,siteId:target.id,support:40,withdrawAt:.4,communityRoute:route};
 const reason=communityForceRouteReason(s,base);if(reason)return no(reason);
 if(rows(s.forces?.operations).some(o=>o.actorId===actorId&&o.targetId===target.id&&operationLive(o)))return no('This authority already has a real operation against the same body.');
 const trial=structuredClone(s),trialBank=trial.campaign.factions[actorId];if(!trialBank.knownSites.includes(target.id))trialBank.knownSites.push(target.id);
 let gs=groupsAvailable(trial,actorId,'warden',source.id).filter(g=>g.readiness>=.35).slice(0,2),recruit=!gs.length;
 if(recruit){const g=recruitForActor(trial,actorId,source.id,'warden',{...api,note:()=>{}});if(!g)return no('The originating civic treasury cannot fund a real formation and its supplied passage.');gs=[g];}
 const spec={...base,groupIds:gs.map(g=>g.id)},blocked=operationReason(trial,spec,api);if(blocked)return no(blocked);
 const bank=s.campaign.factions[actorId],before=bank.biomass;if(!bank.knownSites.includes(target.id))bank.knownSites.push(target.id);
 if(recruit){const g=recruitForActor(s,actorId,source.id,'warden',api);if(!g)throw Error('A preflighted civic response recruitment failed within one transaction.');spec.groupIds=[g.id];}
 const result=launchOperation(s,spec,api);if(!result.ok)throw Error('A preflighted civic response operation failed within one transaction.');
 return yes('Actual civic formations depart along the observed route with paid provisions.',{operationId:result.operationId,sourceId:source.id,targetId:target.id,actorId,costKg:before-bank.biomass});
}

function reinforce(s,f,api){
 if(now(s)<f.nextHumanAt||m(s).reinforcements.length>=L.reinforcements)return;f.nextHumanAt=now(s)+L.reinforcementInterval;
 if(!m(s).orders.some(o=>o.frontId===f.id&&o.runs>0)||!at(s,f.sourceId)?.owned)return;
 const candidates=rows(s.sites).filter(t=>t.owner&&s.campaign?.factions?.[t.owner]&&!t.owned&&!t.ruined&&t.population>0&&t.industry>0&&t.administration!=='rule'&&t.neighbors?.includes(f.sourceId)&&!livingConflictLinkReason(s,t.id,f.sourceId));
 for(const source of candidates){
  const actorId=source.owner,evidence=receivedThreat(s,actorId,f.sourceId);if(!evidence)continue;
  if(rows(s.forces?.operations).some(o=>o.actorId===actorId&&o.sourceId===source.id&&o.targetId===f.sourceId&&operationLive(o)))continue;
  const bank=s.campaign.factions[actorId],before=bank.biomass,trial=structuredClone(s),trialBank=trial.campaign.factions[actorId];
  // Received dated knowledge identifies this gateway alone, never every front.
  if(!trialBank.knownSites.includes(f.sourceId))trialBank.knownSites.push(f.sourceId);
  let groups=groupsAvailable(trial,actorId,'warden',source.id).filter(g=>g.readiness>=.35).slice(0,4),recruited=false;
  if(groups.length<2&&trialBank.biomass>=115){const g=recruitForActor(trial,actorId,source.id,'warden',{...api,note:()=>{}});if(g){groups.push(g);recruited=true;}}
  if(!groups.length)continue;
  const spec={actorId,sourceId:source.id,siteId:f.sourceId,kind:'secure',support:40,withdrawAt:.4,groupIds:groups.map(g=>g.id)},why=operationReason(trial,spec,api);if(why)continue;
  if(!bank.knownSites.includes(f.sourceId))bank.knownSites.push(f.sourceId);
  if(recruited){const g=recruitForActor(s,actorId,source.id,'warden',api);if(!g)throw Error('A preflighted theater reinforcement recruitment failed.');}
  const result=launchOperation(s,spec,api);if(!result.ok)throw Error('A preflighted theater reinforcement launch failed.');
  m(s).reinforcements.push({id:`campaign-reinforcement-${++m(s).serial}`,frontId:f.id,actorId,sourceId:source.id,targetId:f.sourceId,operationId:result.operationId,costKg:before-bank.biomass,createdAt:now(s),evidence});
  break; // Private civic preparation is not a player-visible exception.
 }
}
export function campaignTheatersTick(s,forecast={},dt=0,api={}){
 const state=m(s);if(!state||s.ending||s.event||!bounded(dt,Number.MIN_VALUE)||now(s)<=state.lastTickAt)return;
 state.lastTickAt=now(s);compactCampaignTheaters(s);
 for(const f of allFronts(s)){
  if(f.status==='withdrawn')continue;
  const why=routeReason(s,f,api,forecast);
  if(why){if(f.status!=='isolated'&&f.status!=='lost'){f.isolatedAt=now(s);note(s,f.id,null,'supply-cut',why);}f.status=authority(s,at(s,f.sourceId),api)?'lost':'isolated';f.reason=why;
   for(const o of state.orders.filter(o=>o.frontId===f.id&&orderLive(o))){const withdraw=now(s)-(f.isolatedAt??now(s))>=o.supplyGraceSeconds;pauseOrder(s,o,why,'supply-cut',api,withdraw);}
  }else if(['isolated','lost'].includes(f.status)){f.reason='The route is repaired. Review and resume the original front; previous losses remain.';}
  if(f.status==='active')reinforce(s,f,api);
 }
 for(const o of state.orders){
  reconcile(s,o,api);if(!orderLive(o))continue;
  if(now(s)>=o.createdAt+o.maxSeconds){closeOrder(s,o,'completed','The approved time limit ended; native commitments withdraw even when the instruction was paused.',api);continue;}
  if(o.status==='paused')continue;
  const f=frontAt(s,o.frontId),hasLive=o.receipts.some(r=>nativeLive(s,r));
  if(hasLive)continue;
  if(o.runs>=o.maxRuns){closeOrder(s,o,'completed','The approved finite runs are complete. Native outcomes remain authoritative.',api,false);continue;}
  if(now(s)<o.nextCheckAt)continue;o.nextCheckAt=now(s)+o.interval;
  if(!sameStamp(s,o.targetAuthority)){pauseOrder(s,o,'Target authority changed. Review a new instruction; the old offensive permission is not renewed.','authority-change',api);continue;}
  if(f.status!=='active')continue;
  const result=dispatch(s,o,f,api);if(!result.ok)pauseOrder(s,o,result.message||result.reason,'native-block',api);
 }
}
function frontOffers(s,f,api) {
 const groupIds=groupsAvailable(s,'player',null,f.sourceId).filter(g=>g.readiness>=.35).map(g=>g.id),offers=[];
 const add=(label,payload)=>{const q=campaignOrderQuote(s,payload,api);offers.push({label,action:'campaign-order-start',payload,disabledReason:q.ok?'':q.message||q.reason,cost:q.costKg||0,detail:'One finite native commitment. Keeps 100 kg protected; withdraws at the approved loss or time limit.'});};
 if(f.domainId){
  for(const mode of ['harvest','convert']){const q=hungerDomainsQuote(s,{siteId:f.sourceId,domainId:f.domainId,mode,areaKm2:.1,groupIds},api);add(mode==='harvest'?'Approve destructive stripping':'Approve destructive conversion',{frontId:f.id,kind:'domain',payload:{mode,areaKm2:.1,groupIds},budgetKg:q.cost||1000,reserveKg:100,maxRuns:1,maxSeconds:3600,lossFraction:.35,confirm:true});}
 }else add(f.sourceId===f.targetId?'Fund local defense':'Fund a secure operation',{frontId:f.id,kind:'operation',payload:{kind:f.sourceId===f.targetId?'defend':'secure',support:40,groupIds},budgetKg:40,reserveKg:100,maxRuns:1,maxSeconds:600,lossFraction:.35,confirm:true});
 for(const offer of offers)if(offer.payload.kind==='domain')offer.detail='One 0.1 km² tract. People in the actually affected tract die and finite native habitat is irreversibly lost. Paid travel and processing do not grant instant food. One run, 100 kg protected reserve, 35% force-loss limit, and a 3,600-second stop.';
 return offers;
}
function createOffers(s,api) {
 const source=at(s,s.selectedSite);if(!source)return [];
 const why=authority(s,source,api),target=rows(s.sites).find(t=>source.neighbors?.includes(t.id)&&t.discovered&&t.owner&&!t.owned)||source;
 const result=[{label:'Open a regional campaign',action:'campaign-theater-create',payload:{name:`${source.name} campaign`,scale:'regional',sourceId:source.id,targetId:target.id},disabledReason:why||((s.campaign?.act||1)<2?'Settlement operations must reach Rooting first.':''),cost:0,detail:'Creates a persistent command scope only. Native orders still require real forces, routes and paid supply.'}];
 for(const [id] of Object.entries(s.hungerDomains?.domains||{})){const d=earthDomainForState(s,id);if(!d?.gatewaySiteIds.includes(source.id))continue;result.push({label:`Open the ${d.name} theater`,action:'campaign-theater-create',payload:{name:`${d.name} campaign`,scale:'continental',sourceId:source.id,targetId:source.id,domainId:d.id},disabledReason:why||((s.campaign?.act||1)<4||!s.discoveries?.includes('planetary_metabolism')?'Continental reach needs Act IV and planetary metabolism.':''),cost:0,detail:'A gateway is not ownership. New tracts use the existing paid expedition and finite-source owners.'});}
 return result;
}
// Observation is delegated to the same native physical-presence predicate used
// by forcesView. A discovered place is not knowledge of a private departing army.
function observedOpposition(s,f){
 return rows(s.forces?.operations).filter(o=>o.actorId!=='player'&&!rows(s.campaign?.daughters).some(d=>d.id===o.actorId)&&o.targetId===f.sourceId&&operationLive(o)).flatMap(o=>{
  const groups=rows(s.forces?.groups).filter(g=>o.groupIds.includes(g.id)),seen=groups.filter(g=>forceGroupObserved(s,g));if(!seen.length)return [];
  const fullyObserved=seen.length===groups.length,source=at(s,o.sourceId),sourceObserved=seen.some(g=>g.location.kind==='site'&&g.location.siteId===o.sourceId);
  return [{id:o.id,actorId:o.actorId,sourceId:sourceObserved?source.id:null,sourceName:sourceObserved?source.name:'Unidentified support',status:o.status,observedSiteIds:[...new Set(seen.filter(g=>g.location.kind==='site').map(g=>g.location.siteId))],groupCount:seen.length,fullyObserved,strengthKnown:fullyObserved,supplyKnown:fullyObserved,supplied:fullyObserved?o.support>0:null}];
 });
}
const option=(value,label,disabled=false)=>({value,label,disabled});
const select=(name,label,options,value,extra={})=>({name,label,type:'select',options,value,required:true,...extra});
const numeric=(name,label,value,min,max,step=1)=>({name,label,type:'number',value,min,max,step,required:true});
const bounds=(budget=40)=>({budgetKg:budget,reserveKg:100,maxRuns:1,interval:15,maxSeconds:1800,lossFraction:.35,supplyGraceSeconds:30,confirm:true});
const boundFields=b=>[
 numeric('budgetKg','Total new-commitment budget (kg)',b.budgetKg,0,1e12,.01),numeric('reserveKg','Protected payer reserve (kg)',b.reserveKg,0,1e12,.01),
 numeric('maxRuns','Maximum repetitions',b.maxRuns,1,L.receipts),numeric('interval','Recheck interval (seconds)',b.interval,1,600),numeric('maxSeconds','Stop after (seconds)',b.maxSeconds,1,86400),
 numeric('lossFraction','Withdraw at this fraction lost',b.lossFraction,.1,.9,.01),numeric('supplyGraceSeconds','Route-cut grace (seconds)',b.supplyGraceSeconds,0,600)
];
function supplyOptions(s,sourceId,api,forecast){
 const held=rows(s.sites).filter(t=>!authority(s,t,api)),paths=new Map([[sourceId,[sourceId]]]),queue=[sourceId];
 for(let i=0;i<queue.length;i++){const id=queue[i],path=paths.get(id);if(path.length>=16)continue;for(const t of held){if(paths.has(t.id)||!t.neighbors?.includes(id)||livingConflictLinkReason(s,t.id,id)||api.campaignSupplyConnectionReason?.(s,t.id,id,forecast))continue;paths.set(t.id,[t.id,...path]);queue.push(t.id);}}
 return [...paths.values()].map(path=>option(JSON.stringify(path),path.map(id=>at(s,id)?.name).join(' → ')));
}
function managementForms(s,api,forecast){
 const forms=[],state=m(s)||createCampaignTheaters(s),allSources=rows(s.sites).filter(t=>!authority(s,t,api)),sources=[allSources.find(t=>t.id===s.selectedSite)||allSources[0]].filter(Boolean),canContinental=(s.campaign?.act||1)>=4&&s.discoveries?.includes('planetary_metabolism');
 if((s.campaign?.act||1)>=2&&state.theaters.length<L.theaters)forms.push({id:'campaign-create',label:'Create a named command scope',action:'campaign-theater-create',payload:{name:'Regional campaign',scale:'regional'},detail:'Creates a reusable scope, not troops, land or supply. Add physical fronts below.',fields:[{name:'name',label:'Theater name',type:'text',value:'Regional campaign',required:true,maxLength:120},select('scale','Campaign scale',[option('regional','Region · middle campaign'),option('continental','Continent · late campaign',!canContinental)],'regional')]});
 if(allFronts(s).length>=L.fronts)return forms;
 for(const theater of state.theaters)for(const source of sources){
  const targets=rows(s.sites).filter(t=>t.discovered&&(t.id===source.id||source.neighbors?.includes(t.id))),domains=Object.keys(s.hungerDomains?.domains||{}).map(id=>earthDomainForState(s,id)).filter(d=>d?.gatewaySiteIds.includes(source.id)),routes=supplyOptions(s,source.id,api,forecast),feeding=rows(s.feedingFronts?.plans).filter(p=>[p.siteId,p.receiverId].includes(source.id)&&!['lost','cancelled','discarded'].includes(p.status));
  const payload={theaterId:theater.id,name:`${source.name} front`,sourceId:source.id,targetId:source.id,supplySiteIds:[source.id],domainId:'',feedingPlanId:''};
  const fields=[{name:'name',label:'Front name',type:'text',value:payload.name,required:true,maxLength:120},select('targetId','Actual local objective',targets.map(t=>option(t.id,t.name)),source.id),{...select('supplySiteIds','Ordered maintained supply dependency',routes,JSON.stringify([source.id])),type:'json-select'},select('feedingPlanId','Existing feeding-plan dependency',[option('','No additional feeding-plan dependency'),...feeding.map(p=>option(p.id,`${at(s,p.siteId)?.name||source.name} feeding plan · ${p.status}`))],'',{required:false})];
  if(theater.scale==='continental')fields.push(select('domainId','Continental geography',[option('','Local gateway operation only'),...domains.map(d=>option(d.id,d.name))],'',{required:false}));
  forms.push({id:`add-${theater.id}-${source.id}`,label:`Add ${source.name} front to ${theater.name}`,action:'campaign-theater-add-front',payload,fields,detail:'The supporting body is fixed by this choice. Ordered dependencies use native maintained links; a severed or unpowered link stops only dependent fronts. Existing feeding automation is not changed. Select another actual body in the native body navigation to choose a different supporting source.'});
 }
 return forms;
}
function frontCommandForms(s,f,api,picker){
 const groups=picker.groups.filter(g=>g.siteId===f.sourceId),groupIds=groups.map(g=>g.id),groupField={name:'payload.groupIds',label:'Actual available formations',type:'checkboxes',value:groupIds,options:groups.map(g=>option(g.id,`${g.name} · ${g.bodies} bodies · ${Math.round(g.readiness*100)}% ready`)),required:true},forms=[];
 const add=(id,label,kind,payload,fields,detail,budget=40)=>{const b=bounds(budget),p={frontId:f.id,kind,payload,...b},q=campaignOrderQuote(s,p,api);forms.push({id:`${f.id}-${id}`,label,action:'campaign-order-start',payload:p,fields:[...fields,...boundFields(b)],detail:`${detail} Costs and requirements are checked again when you submit. ${q.ok?`Current first commitment: ${q.costKg.toFixed(2)} kg.`:`Current default: ${q.message||q.reason}`}`});};
 add('operation','Supplied operation','operation',{kind:f.sourceId===f.targetId?'defend':'secure',groupIds,support:40},[select('payload.kind','Operation',[option('secure','Secure actual objective'),option('defend','Hold a local defense'),option('contest','Contest an active local project')],f.sourceId===f.targetId?'defend':'secure'),groupField,numeric('payload.support','Native field provisions (kg)',40,20,2000,.01)],'Native formations travel, fight and withdraw. This instruction grants no occupation merely by being created.');
 const connections=picker.connections.filter(c=>c.targetId===f.targetId),organs=picker.organs.filter(o=>o.siteId===f.targetId);
 if(connections.length)add('sever','Cut an observed physical connection','objective',{kind:'sever',connectionId:connections[0].connectionId,groupIds,support:40},[select('payload.connectionId','Exact observed connection',connections.map(c=>option(c.connectionId,c.name)),connections[0].connectionId),groupField,numeric('payload.support','Native field provisions (kg)',40,20,2000,.01)],'A real supplied tactical objective attacks this exact physical connection. It does not disable an entire theater by fiat.');
 if(organs.length)add('organ','Attack an observed operating organ','objective',{kind:'organ',organId:organs[0].organId,groupIds,support:40},[select('payload.organId','Exact observed operating organ',organs.map(o=>option(o.organId,o.name)),organs[0].organId),groupField,numeric('payload.support','Native field provisions (kg)',40,20,2000,.01)],'Targets only currently observed, paid operating anatomy through the native objective owner.');
 if(f.domainId){const d=earthDomainForState(s,f.domainId),q=hungerDomainsQuote(s,{siteId:f.sourceId,domainId:f.domainId,mode:'harvest',areaKm2:.1,groupIds},api);
  add('domain','Bounded continental tract','domain',{mode:'harvest',areaKm2:.1,groupIds},[select('payload.mode','Tract purpose',HUNGER_DOMAIN_MODES.map(m=>option(m.id,m.name)), 'harvest'),numeric('payload.areaKm2','Area per repetition (km²)',.1,.001,d.areaKm2*.1,.001),groupField],'Harvest and conversion irreversibly kill inhabitants only in the actual affected tract and remove finite habitat. Payment, travel and processing are not instant food. Tribute and stewardship retain their native consent rules. Every repeat uses the same approved tract size, remaining finite source, budget and stop limits.',q.cost||1000);
 }
 if(api.planetaryScaleRegions&&api.planetaryScaleBank&&api.planetaryScaleRoute){
  const regions=api.planetaryScaleRegions(s).filter(r=>r.discovered&&freightRegionBound(s,f,r.id,api)),batches=rows(s.regionalTransport?.batches).filter(b=>b.health>0&&b.workRemainingKg<=0&&regions.some(r=>r.id===b.location));
  for(const batch of batches){const from=regions.find(r=>r.id===batch.location),targets=regions.filter(r=>r.id!==from.id&&api.planetaryScaleBank(s,r.id)&&!freightRouteReason(s,f,{fromId:from.id,toId:r.id},api));if(!targets.length)continue;const payload={batchId:batch.id,fromId:from.id,toId:targets[0].id,amount:100,protection:'auto'},q=regionalTransportQuote(s,{...payload,kind:'deliver',reserveKg:100},api);
   add(`freight-${batch.id}`,`Freight from ${from.name} · ${batch.count} hulls`,'logistics',payload,[select('payload.toId','Connected receiving bank',targets.map(r=>option(r.id,r.name)),targets[0].id),numeric('payload.amount','Cargo per finite departure (kg)',100,.01,Math.max(.01,batch.count*batch.health*100000),.01),select('payload.protection','Convoy protection',[option('auto','Use available paid protection'),option('require','Require full paid protection'),option('none','Explicitly unescorted')],'auto')],'Uses this exact constructed hull batch and actual departure bank. One departure per run, both passage provisions paid; loss never silently authorizes replacement. Existing local transport automation is unchanged.',100+q.provisionsKg*2+q.supportKg);
  }
 }
 return forms;
}

export function campaignTheatersView(s,forecast={},api={}){
 const state=m(s)||createCampaignTheaters(s),byId=new Map(rows(s.sites).map(t=>[t.id,t])),picker=livingConflictView(s,api).picker;
 const maintained=rows(s.hungerDomains?.jobs).filter(j=>j.effective&&j.maintainedSeconds>=120&&j.frontCapital>0&&!['lost','abandoned'].includes(j.status)&&!authority(s,byId.get(j.siteId),api));
 const orders=state.orders.map(o=>({...structuredClone(o),remainingBudgetKg:Math.max(0,o.budgetKg-o.committedKg),actions:[{label:'Pause',action:'campaign-order-pause',payload:{orderId:o.id},disabledReason:!orderLive(o)||o.status==='paused'?'This order is not running.':''},{label:'Resume',action:'campaign-order-resume',payload:{orderId:o.id},disabledReason:o.status!=='paused'?'Only paused orders can resume.':!sameStamp(s,o.targetAuthority)?'The original target authority changed.':routeReason(s,frontAt(s,o.frontId),api,forecast)},{label:'Cancel',action:'campaign-order-cancel',payload:{orderId:o.id},disabledReason:orderLive(o)?'':'This order has ended.'}],receipts:o.receipts.map(r=>({...r,nativeStatus:native(s,r)?.status||r.status,nativeReason:native(s,r)?.reason||''}))}));
 const theaters=state.theaters.map(t=>({...structuredClone(t),fronts:t.fronts.map(f=>({...structuredClone(f),domainName:f.domainId?earthDomainForState(s,f.domainId)?.name:null,strategy:campaignStrategyView(s,f.sourceId,f.domainId),sourceName:byId.get(f.sourceId)?.name,targetName:byId.get(f.targetId)?.name,reason:f.reason||routeReason(s,f,api,forecast),reserveKg:byId.get(f.sourceId)?.biomass||0,supplyNames:f.supplySiteIds.map(id=>byId.get(id)?.name||'Unknown route'),actions:[{label:'Withdraw front',action:'campaign-theater-withdraw',payload:{frontId:f.id},disabledReason:f.status==='withdrawn'?'Already withdrawn.':''},{label:'Resume front',action:'campaign-theater-resume',payload:{frontId:f.id},disabledReason:f.status==='active'?'Already active.':routeReason(s,f,api,forecast)},{label:'Retire withdrawn theater',action:'campaign-theater-retire',payload:{theaterId:t.id},disabledReason:retirementReason(s,t)}],orderOffers:frontOffers(s,f,api),commandForms:frontCommandForms(s,f,api,picker),activeOrders:orders.filter(o=>o.frontId===f.id&&orderLive(o)).length,domainJobs:rows(s.hungerDomains?.jobs).filter(j=>j.siteId===f.sourceId&&j.domainId===f.domainId).map(j=>({id:j.id,status:j.status,mode:j.mode,maintainedSeconds:j.maintainedSeconds,effective:j.effective,affectedArea:j.affectedArea,frontCapital:j.frontCapital,reason:j.reason})),opposition:observedOpposition(s,f)}))}));
 return {visible:(s.campaign?.act||1)>=2||theaters.length>0,theaters,orders,createOffers:createOffers(s,api),commandForms:managementForms(s,api,forecast),managementActions:state.theaters.map(t=>({label:`Retire ${t.name}`,action:'campaign-theater-retire',payload:{theaterId:t.id},disabledReason:retirementReason(s,t)})),exceptions:structuredClone(state.exceptions.filter(e=>!e.code.startsWith('human-'))).reverse(),archive:{orders:state.archive.orders,completed:state.archive.completed,cancelled:state.archive.cancelled,failed:state.archive.failed,committedKg:state.archive.committedKg,exceptions:state.archive.exceptions},proof:{maintainedFronts:maintained.length,domainIds:[...new Set(maintained.map(j=>j.domainId))],operatingCapital:sum(maintained.map(j=>j.frontCapital)),activeObjectives:orders.filter(orderLive).length},scope:'Settlement operations lead into regional campaigns, then continental ones. Orders use your existing formations, cargo and land. Budgets limit new commitments; body and fleet maintenance still need their own supplies.'};
}
const shape=(v,keys)=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.split(' ').length&&keys.split(' ').every(k=>Object.hasOwn(v,k));
export function restoreCampaignTheaters(raw,s,legacy=false){
 if(raw===undefined&&legacy)return createCampaignTheaters(s);
 const fail=()=>{throw Error('The persistent campaign command memory is malformed.');};
 if(!shape(raw,'version serial createdAt lastTickAt theaters orders exceptions reinforcements archive')||raw.version!==1||!Number.isSafeInteger(raw.serial)||raw.serial<0||!bounded(raw.createdAt,0,now(s))||!bounded(raw.lastTickAt,raw.createdAt,now(s))||!Array.isArray(raw.theaters)||raw.theaters.length>L.theaters||!Array.isArray(raw.orders)||raw.orders.length>L.orders||!Array.isArray(raw.exceptions)||raw.exceptions.length>L.exceptions||!Array.isArray(raw.reinforcements)||raw.reinforcements.length>L.reinforcements||!shape(raw.archive,Object.keys(emptyArchive()).join(' '))||Object.values(raw.archive).some(v=>!bounded(v)))fail();
 if(raw.archive.orders!==raw.archive.completed+raw.archive.cancelled+raw.archive.failed||['orders','completed','cancelled','failed','exceptions','reinforcements'].some(k=>!Number.isSafeInteger(raw.archive[k])))fail();
 const ids=new Set(),claim=(id,type)=>{if(!text(id)||!new RegExp(`^campaign-${type}-[1-9][0-9]*$`).test(id)||Number(id.split('-').at(-1))>raw.serial||ids.has(id))fail();ids.add(id);};
 const validStamp=a=>shape(a,'siteId owner controller')&&!!at(s,a.siteId)&&(a.owner===null||text(a.owner))&&(a.controller===null||text(a.controller));
 let count=0;const fronts=new Map();
 for(const t of raw.theaters){if(!shape(t,'id name scale createdAt fronts')||!text(t.name)||!['regional','continental'].includes(t.scale)||!bounded(t.createdAt,raw.createdAt,now(s))||!Array.isArray(t.fronts))fail();claim(t.id,'theater');
  for(const f of t.fronts){count++;if(!shape(f,'id name sourceId targetId domainId supplySiteIds authority feedingPlanId status createdAt changedAt isolatedAt nextHumanAt reason')||!text(f.name)||!at(s,f.sourceId)||!at(s,f.targetId)||f.domainId!==null&&(!earthDomainForState(s,f.domainId)?.gatewaySiteIds.includes(f.sourceId)||t.scale!=='continental')||!Array.isArray(f.supplySiteIds)||!f.supplySiteIds.length||f.supplySiteIds.length>16||new Set(f.supplySiteIds).size!==f.supplySiteIds.length||f.supplySiteIds.at(-1)!==f.sourceId||f.supplySiteIds.some((id,i)=>!at(s,id)||i>0&&!at(s,f.supplySiteIds[i-1]).neighbors.includes(id))||!Array.isArray(f.authority)||f.authority.length!==f.supplySiteIds.length||f.authority.some((a,i)=>!validStamp(a)||a.siteId!==f.supplySiteIds[i])||f.feedingPlanId!==null&&!text(f.feedingPlanId)||!['active','isolated','lost','withdrawn'].includes(f.status)||!bounded(f.createdAt,t.createdAt,now(s))||!bounded(f.changedAt,f.createdAt,now(s))||f.isolatedAt!==null&&!bounded(f.isolatedAt,f.createdAt,now(s))||!bounded(f.nextHumanAt)||typeof f.reason!=='string'||f.reason.length>1000)fail();claim(f.id,'front');fronts.set(f.id,f);}
 }if(count>L.fronts)fail();
 const usedNative=new Set();
 for(const o of raw.orders){
  if(!shape(o,'id frontId kind payload confirm budgetKg reserveKg maxRuns interval maxSeconds lossFraction supplyGraceSeconds payerIds targetAuthority createdAt nextCheckAt endedAt runs committedKg status reason receipts')||!fronts.has(o.frontId)||!['operation','domain','objective','logistics'].includes(o.kind)||o.confirm!==true||!o.payload||typeof o.payload!=='object'||Array.isArray(o.payload)||JSON.stringify(o.payload).length>10000||!bounded(o.budgetKg)||!bounded(o.reserveKg)||!Number.isSafeInteger(o.maxRuns)||!bounded(o.maxRuns,1,L.receipts)||!bounded(o.interval,1,600)||!bounded(o.maxSeconds,1,86400)||!bounded(o.lossFraction,.1,.9)||!bounded(o.supplyGraceSeconds,0,600)||!Array.isArray(o.payerIds)||!o.payerIds.length||o.payerIds.length>16||o.payerIds.some(id=>!text(id))||!validStamp(o.targetAuthority)||o.targetAuthority.siteId!==fronts.get(o.frontId).targetId||!bounded(o.createdAt,raw.createdAt,now(s))||!bounded(o.nextCheckAt)||o.endedAt!==null&&!bounded(o.endedAt,o.createdAt,now(s))||!Number.isSafeInteger(o.runs)||!bounded(o.runs,1,o.maxRuns)||!bounded(o.committedKg,0,o.budgetKg)||!['ready','running','paused','completed','cancelled','failed'].includes(o.status)||typeof o.reason!=='string'||o.reason.length>1000||!Array.isArray(o.receipts)||o.receipts.length!==o.runs||o.receipts.length>L.receipts||orderLive(o)!==(o.endedAt===null))fail();claim(o.id,'order');
  const f=fronts.get(o.frontId),expectedPayer=o.kind==='logistics'?o.payload.fromId:`site:${f.sourceId}`;if(o.payerIds.length!==1||o.payerIds[0]!==expectedPayer||['operation','objective'].includes(o.kind)&&o.payload.withdrawAt!==Number((1-o.lossFraction).toFixed(8)))fail();
  const expectedSystem={operation:'forces',domain:'domains',objective:'conflict',logistics:'transport'}[o.kind];
  if(o.kind==='operation'&&(o.payload.sourceId!==f.sourceId||o.payload.siteId!==f.targetId||!['secure','defend','contest'].includes(o.payload.kind))||o.kind==='domain'&&(o.payload.siteId!==f.sourceId||o.payload.domainId!==f.domainId||!['harvest','convert','tribute','steward'].includes(o.payload.mode)||o.payload.confirm!==true)||o.kind==='objective'&&(o.payload.sourceId!==f.sourceId||o.payload.targetId!==f.targetId||!['sever','organ'].includes(o.payload.kind))||o.kind==='logistics'&&(o.payload.kind!=='deliver'||o.payload.reserveKg!==o.reserveKg||!bounded(o.payload.amount,Number.MIN_VALUE)))fail();
  for(const r of o.receipts){if(!shape(r,'system id costKg startedAt endedAt status initialCapital lossKg deliveredKg departureClosed')||r.system!==expectedSystem||!text(r.id)||usedNative.has(`${r.system}:${r.id}`)||!bounded(r.costKg)||!bounded(r.startedAt,o.createdAt,now(s))||r.endedAt!==null&&!bounded(r.endedAt,r.startedAt,now(s))||!text(r.status)||!bounded(r.initialCapital)||!bounded(r.lossKg)||!bounded(r.deliveredKg)||typeof r.departureClosed!=='boolean'||(r.status==='active')!==(r.endedAt===null))fail();usedNative.add(`${r.system}:${r.id}`);}
  if(Math.abs(sum(o.receipts.map(r=>r.costKg))-o.committedKg)>1e-6)fail();
 }
 if(raw.orders.filter(orderLive).length>L.activeOrders)fail();
 for(const e of raw.exceptions){if(!shape(e,'id frontId orderId code reason at lastAt count')||!fronts.has(e.frontId)||e.orderId!==null&&!text(e.orderId)||!text(e.code)||!text(e.reason,1000)||!bounded(e.at,raw.createdAt,now(s))||!bounded(e.lastAt,e.at,now(s))||!Number.isSafeInteger(e.count)||e.count<1)fail();claim(e.id,'exception');}
 for(const r of raw.reinforcements){if(!shape(r,'id frontId actorId sourceId targetId operationId costKg createdAt evidence')||!fronts.has(r.frontId)||!s.campaign?.factions?.[r.actorId]||!at(s,r.sourceId)||r.targetId!==fronts.get(r.frontId).sourceId||!text(r.operationId)||!bounded(r.costKg)||!bounded(r.createdAt,raw.createdAt,now(s))||!shape(r.evidence,'system id observedAt receivedAt')||!['report','evidence'].includes(r.evidence.system)||!text(r.evidence.id)||!bounded(r.evidence.observedAt,0,r.createdAt)||!bounded(r.evidence.receivedAt,r.evidence.observedAt,r.createdAt))fail();claim(r.id,'reinforcement');}
 const restored=structuredClone(raw);validateCampaignTheaterLinks({...s,campaignTheaters:restored});return restored;
}
/** Call after all native owners have restored. Completed observations may
 * outlive compacted native detail; unresolved commitments may never do so. */
export function validateCampaignTheaterLinks(s){
 const fail=()=>{throw Error('A persistent campaign order lacks its exact native commitment.');};
 for(const o of rows(m(s)?.orders))for(const r of o.receipts){
  const n=native(s,r),f=frontAt(s,o.frontId);if(r.status==='active'&&!n)fail();if(!n)continue;
  if(r.system==='forces'&&(n.actorId!=='player'||n.sourceId!==f.sourceId||n.targetId!==f.targetId||n.initialSupport!==r.costKg||n.withdrawAt!==o.payload.withdrawAt||n.initialCapital!==r.initialCapital||JSON.stringify(n.groupIds)!==JSON.stringify(rows(o.payload.groupIds).filter(id=>rows(s.forces?.groups).some(g=>g.id===id))))||r.system==='domains'&&(n.siteId!==f.sourceId||n.domainId!==f.domainId||n.mode!==o.payload.mode||Math.abs(n.cost-r.costKg)>1e-6||Math.abs(n.targetArea-o.payload.areaKm2)>1e-6)||r.system==='conflict'&&(n.actorId!=='player'||n.sourceId!==f.sourceId||n.targetId!==f.targetId||n.kind!==o.payload.kind||n.connectionId!==(o.payload.connectionId||null)||n.organId!==(o.payload.organId||null)||n.withdrawAt!==o.payload.withdrawAt||JSON.stringify(n.groupIds)!==JSON.stringify(o.payload.groupIds))||r.system==='transport'&&(n.batchId!==o.payload.batchId||n.fromId!==o.payload.fromId||n.toId!==o.payload.toId||n.kind!=='deliver'||n.amount>o.payload.amount||n.reserveKg!==o.reserveKg))fail();
 }
 for(const r of rows(m(s)?.reinforcements)){const n=native(s,{system:'forces',id:r.operationId});if(n&&(n.actorId!==r.actorId||n.sourceId!==r.sourceId||n.targetId!==r.targetId))fail();}
 return true;
}
