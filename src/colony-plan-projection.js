import {colonyFieldPlannedUpkeep} from './colony-fields.js';
const allowed=new Set(['colony-supply','colony-harvest','colony-repair','colony-grow','colony-link','colony-relink']);
/** Explicit user-requested counterfactual. Never advances time or writes to the live owner. */
export function projectColonyPlan(state,requested,api){
 const result={ok:false,steps:[]};
 if(!Array.isArray(requested)||requested.length<1||requested.length>4)return {...result,reason:'Compare one to four explicit local orders.'};
 if(requested.some(x=>!x||!allowed.has(x.action)||!x.payload||typeof x.payload!=='object'||Array.isArray(x.payload)))return {...result,reason:'This comparison accepts only existing local supply, finite intake, anatomy and connection orders.'};
 const ids=new Set(requested.map(x=>x.payload.patchId));
 if(ids.size!==1||typeof [...ids][0]!=='string')return {...result,reason:'Compare a complete plan for one actual patch at a time.'};
 const patchId=[...ids][0],clone=structuredClone(state);
 for(const item of requested){
  const payload=structuredClone(item.payload),quote=api.quote(clone,item.action,payload);
  result.steps.push({action:item.action,payload,quote:structuredClone(quote)});
  if(!quote?.ok)return {...result,reason:quote?.reason||'The native order is not currently admitted.'};
  const outcome=api.act(clone,item.action,payload);
  if(!outcome?.ok)return {...result,reason:outcome?.reason||'The native order refused this projected sequence.'};
 }
 const patch=clone.colonyFields?.patches?.find(p=>p.id===patchId),f=api.forecast(clone);
 if(patch){
  const allocation=f.siteRates?.[patch.siteId]?.colonyWork?.find(x=>x.patchId===patchId);
  result.workContext={current:true,allocatedWorkKgPerSecond:allocation?.kgPerSecond||0,observedAt:state.elapsed};
  const upkeep=colonyFieldPlannedUpkeep(clone,patchId,api.fieldApi);
  if(Number.isFinite(upkeep?.projectedUpkeepKgPerSecond))result.after={projectedMatureUpkeepKgPerSecond:upkeep.projectedUpkeepKgPerSecond,conditional:upkeep.conditional,assumption:upkeep.assumption};
 }
 return {...result,ok:true,reason:''};
}
