import { centralAuthorityReason } from './governance.js';
import { productionView } from './production.js';
export const PRIORITY_LABELS=Object.freeze({projects:'Growth, research and negotiations',agreements:'Shared construction',transport:'Packing, transplanting and stripping',settlements:'Collective settlements',descendants:'New independent bodies',government:'Territorial government',adaptations:'Creature adaptations',operations:'Military operations',gathering:'Routine gathering',concealment:'Elaborate concealment'});
const LEGACY_ATTENTION_ORDER=['projects','agreements','transport','settlements','descendants','government','adaptations','operations'];
export const DEFAULT_ATTENTION_ORDER=Object.freeze([...LEGACY_ATTENTION_ORDER,'concealment']);
export const DEFAULT_WORK_ORDER=Object.freeze(['agreements','projects','transport','settlements','descendants','government','adaptations','gathering']);
export function createCoordination(){return {version:2,attentionOrder:[...DEFAULT_ATTENTION_ORDER],workOrder:[...DEFAULT_WORK_ORDER],supplyOrder:[],supplyPurposes:{},elaborateConcealment:false};}
export function restoreCoordination(raw,legacy=false,sites=[],upgrade=false){
 if(legacy)return createCoordination();
 const fail=()=>{throw new Error('Invalid coordination priorities.');};
 const shape=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&[Object.prototype,null].includes(Object.getPrototypeOf(v))&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
 const valid=(v,base)=>Array.isArray(v)&&v.length===base.length&&new Set(v).size===base.length&&v.every(id=>base.includes(id));
 if(upgrade){if(!shape(raw,['version','attentionOrder','workOrder'])||raw.version!==1||!valid(raw.attentionOrder,LEGACY_ATTENTION_ORDER)||!valid(raw.workOrder,DEFAULT_WORK_ORDER))fail();return {...createCoordination(),attentionOrder:[...raw.attentionOrder,'concealment'],workOrder:[...raw.workOrder]};}
 if(!shape(raw,['version','attentionOrder','workOrder','supplyOrder','supplyPurposes','elaborateConcealment'])||raw.version!==2||!valid(raw.attentionOrder,DEFAULT_ATTENTION_ORDER)||!valid(raw.workOrder,DEFAULT_WORK_ORDER)||typeof raw.elaborateConcealment!=='boolean')fail();
 const ids=sites.map(site=>typeof site==='string'?site:site.id);
 if(!Array.isArray(raw.supplyOrder)||new Set(raw.supplyOrder).size!==raw.supplyOrder.length||raw.supplyOrder.some(id=>!ids.includes(id)))fail();
 if(!raw.supplyPurposes||typeof raw.supplyPurposes!=='object'||Array.isArray(raw.supplyPurposes)||![Object.prototype,null].includes(Object.getPrototypeOf(raw.supplyPurposes))||Object.entries(raw.supplyPurposes).some(([id,purpose])=>!ids.includes(id)||!['repair','construction'].includes(purpose)))fail();
 return {version:2,attentionOrder:[...raw.attentionOrder],workOrder:[...raw.workOrder],supplyOrder:[...raw.supplyOrder],supplyPurposes:{...raw.supplyPurposes},elaborateConcealment:raw.elaborateConcealment};
}
const authority=(s,site,api={})=>!site?.owned||site.owner==='sibling'?'Choose a living body under your own command.':centralAuthorityReason(s,site)||api.authorityReason?.(s,site)||'';
/** Sort a caller-filtered destination list without changing the state or that list. */
export function orderedSupplySites(s,sites){const ranks=s.coordination?.supplyOrder||[];return [...sites].sort((a,b)=>{const ai=ranks.indexOf(a.id),bi=ranks.indexOf(b.id);return (ai<0?Infinity:ai)-(bi<0?Infinity:bi);});}
/** Targets retain existing reserves; no payment, job, repair, or resource is created here. */
export function supplyTarget(s,site,api={}){
 const purpose=s.coordination?.supplyPurposes?.[site.id]||'reserve',reserve=site.reserve||0;
 if(authority(s,site,api))return {purpose,target:reserve,reason:'Another mind controls local supply decisions.'};
 if(purpose==='repair')return {purpose,target:reserve+Math.max(0,1-site.health)*20,reason:site.health<1?'Hold biomass for the body’s existing repair needs. Repair still requires working local energy.':'No outstanding body damage; keep the local reserve.'};
 if(purpose==='construction'){
  const orders=productionView(s,api),eligible=orders.sites.some(row=>row.id===site.id),next=eligible&&orders.orders.find(order=>order.siteId===site.id&&order.enabled&&order.need>0);
  return {purpose,target:next?next.cost+Math.max(reserve,next.reserve):reserve,reason:next?`Hold ${next.cost+Math.max(reserve,next.reserve)} biomass for the next ${next.name} and its standing reserve. Ordinary production requirements still apply.`:'No unmet enabled nursery order. Already-paid projects need no second material payment.'};
 }
 return {purpose,target:reserve,reason:'Fill and protect the chosen local reserve.'};
}
export function concealmentAttention(s){return s.coordination?.elaborateConcealment?1:0;}
export function coordinationAction(s,action,p={},api={}){
 if(!['coordination-move','project-priority','supply-priority','supply-purpose','elaborate-concealment'].includes(action))return null;
 if(action==='elaborate-concealment'){s.coordination.elaborateConcealment=!s.coordination.elaborateConcealment;return {ok:true,message:'Elaborate concealment uses one attention when its priority can be funded. Basic stance is unchanged.'};}
 if(action==='supply-purpose'||action==='supply-priority'){
  const site=s.sites.find(row=>row.id===(p.siteId||p.id)),reason=authority(s,site,api);if(reason)return {ok:false,message:reason};
  if(action==='supply-purpose'){if(!['reserve','repair','construction'].includes(p.purpose))return {ok:false,message:'Choose reserve, repair or construction supplies.'};if(p.purpose==='reserve')delete s.coordination.supplyPurposes[site.id];else s.coordination.supplyPurposes[site.id]=p.purpose;return {ok:true,message:'Supply purpose changed. Existing material and paid work are unchanged.'};}
  if(!['up','down'].includes(p.direction))return {ok:false,message:'Choose an earlier or later priority.'};
  const rows=orderedSupplySites(s,s.sites.filter(row=>!authority(s,row,api))),index=rows.findIndex(row=>row.id===site.id),next=index+(p.direction==='up'?-1:1);
  if(next<0||next>=rows.length)return {ok:false,message:'That destination is already at the edge of this priority list.'};
  [rows[index],rows[next]]=[rows[next],rows[index]];s.coordination.supplyOrder=rows.map(row=>row.id);return {ok:true,message:'Connected supply requests will share the real route capacity in this order next cycle.'};
 }
 if(!['up','down'].includes(p.direction))return {ok:false,message:'Choose an earlier or later priority.'};
 const pool=action==='project-priority'?s.projects:p.pool==='attention'?s.coordination.attentionOrder:p.pool==='power'?s.coordination.workOrder:null;
 if(!pool)return {ok:false,message:'Choose attention or local work power.'};
 const index=pool.findIndex(item=>(action==='project-priority'?item.id:item)===p.id),next=index+(p.direction==='up'?-1:1);
 if(index<0||next<0||next>=pool.length)return {ok:false,message:'That work is already at the edge of this priority list.'};
 [pool[index],pool[next]]=[pool[next],pool[index]];
 return {ok:true,message:'The new priority applies next cycle. Reserved material stays with its original commitment.'};
}
export function coordinationView(s,api={},forecast={}){
 const c=s.coordination||createCoordination(),sites=orderedSupplySites(s,s.sites.filter(site=>!authority(s,site,api)));
 return {attention:c.attentionOrder.map((id,i)=>({id,label:PRIORITY_LABELS[id],first:i===0,last:i===c.attentionOrder.length-1})),power:c.workOrder.map((id,i)=>({id,label:PRIORITY_LABELS[id],first:i===0,last:i===c.workOrder.length-1})),supply:sites.map((site,i)=>({id:site.id,name:site.name,enabled:site.importPriority,...supplyTarget(s,site,api),first:i===0,last:i===sites.length-1})),elaborateConcealment:c.elaborateConcealment,concealmentActive:!!forecast.concealmentActive};
}
