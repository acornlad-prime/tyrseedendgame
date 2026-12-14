/** Bounded operating commitments over native owners. This module never owns
 * material, people, work, organs, ships, force groups or independent consent. */
import { institutionsActionQuote, institutionOperatingSupply, institutionRefugeCapacity } from './institutions.js';
import { planetaryScaleBank } from './planetary-scale.js';
import { HUNGER_SERVICES, hungerServicesWorkReason } from './hunger-services.js';
import { anatomyView, anatomyOrganProfile } from './anatomy.js';
import { daughterAt, governanceEffects } from './governance.js';
import { unifiedArchitectureActive } from './unified-architecture.js';
import { planetaryDevelopmentQuote, planetaryDevelopmentOperatingReceipt } from './planetary-development.js';
import { humanAgendaAccess } from './human-agendas.js';
const rows=x=>Array.isArray(x)?x:[], at=(s,id)=>rows(s.sites).find(t=>t.id===id), now=s=>s.elapsed||0;
const bad=reason=>({ok:false,reason,message:reason}), good=extra=>({ok:true,reason:'',...extra});
const own=(s,t)=>!!t?.owned&&t.discovered&&!t.ruined&&t.health>0&&t.owner!=='sibling'&&!daughterAt(s,t);
const records=s=>rows(s.organismPaths?.records), record=(s,id)=>records(s).find(r=>r.id===id);
const connected=(s,a,b,api)=>a===b||!!api.route?.(s,a,b);
const active=r=>r&&r.endedAt===null;
export const createOrganismPaths=()=>({version:1,serial:0,records:[]});
const adaptation=(s,t,id)=>rows(s.planetaryDevelopment?.receipts).find(r=>r.siteId===t&&r.targetId===id&&r.status==='active');
const institution=(s,id)=>rows(s.institutions?.projects).find(r=>r.id===id);
// Regional census is not a count of people living inside this anatomy. Native
// service-energy obligations cover civic access/shelter; only attributable hosted
// people need replacement places. Neither population nor capacity is minted here.
export function organismPathsReplacementQuote(s,id,siteId,api={}){
 const p=institution(s,id),t=at(s,siteId),roles=['civic_utilities','protected_refuge','independent_habitat'];
 if(!p||p.siteId!==siteId||p.actorId!==t?.owner||!roles.includes(p.kind)||!(p.paid?.institution>0)||!(institutionOperatingSupply(s,p)>0))return bad('A paid, maintained, locally owned civic replacement is required.');
 const providers=rows(s.institutions?.projects).filter(x=>x.siteId===siteId&&x.actorId===t.owner&&x.paid?.institution>0&&institutionOperatingSupply(s,x)>0);
 // Keep the canonical agreement operating checks and all access agreements;
 // only local paid assets of this same civic partner may supplement its grid.
 const eligible=rows(s.governance?.agreements).filter(a=>!a.asset||a.asset.siteId!==siteId||a.participants?.[1]===t.owner&&a.contributions?.some(c=>c.actorId===t.owner&&c.amount>c.refunded));
 const jointSupply=governanceEffects({...s,governance:{...s.governance,agreements:eligible}},t).supply;
 const supply=jointSupply+providers.reduce((n,x)=>n+institutionOperatingSupply(s,x),0),capacity=providers.filter(x=>roles.includes(x.kind)).reduce((n,x)=>n+institutionRefugeCapacity(s,x),0);
 const located=rows(s.settlements?.cohorts).filter(c=>c.location==='site'&&c.siteId===siteId);
 const residents=located.reduce((n,c)=>n+c.count,0)
  +rows(s.hungerIncorporation?.batches).filter(c=>c.siteId===siteId&&['supported','suspended'].includes(c.status)).reduce((n,c)=>n+c.count,0)
  +rows(s.hungerMinds?.people).filter(c=>c.siteId===siteId&&['active','suspended'].includes(c.status)&&!located.some(p=>p.id===rows(s.evolutionSociety?.households).find(h=>h.id===c.householdId)?.cohortId)).length;
 // Conventional admissions create ordinary located cohorts on arrival. Match
 // their actual native provenance once, so those people do not require two beds.
 const remaining=new Map(located.map(c=>[c.id,c.count]));let reserved=0;
 for(const a of rows(s.humanCoalitions?.admissions).filter(a=>a.targetId===siteId)){
  let overlap=0;const manifest=rows(s.institutions?.passengerManifests).find(m=>m.id===a.nativeId&&m.admissionId===a.id&&m.targetId===siteId&&m.status==='arrived');
  if(a.nativeSystem==='institutions-passengers'&&manifest){
   const chunks=[...manifest.cohorts,{count:manifest.nativeCount,originId:manifest.sourceId,civicId:manifest.actorId,consent:'voluntary',embarkedAt:manifest.departedAt,settledAt:manifest.endedAt}];
   for(const chunk of chunks){let need=chunk.count;for(const c of located){if(!['originId','civicId','consent','embarkedAt','settledAt'].every(k=>c[k]===chunk[k]))continue;const n=Math.min(need,remaining.get(c.id));remaining.set(c.id,remaining.get(c.id)-n);need-=n;overlap+=n;if(!need)break;}}
  }
  reserved+=Math.max(0,(a.status==='active'?a.quota:a.moved)-overlap);
 }
 const demand=api.organismPathsReplacementDemand?.(s,t),facts={supply,capacity,residents,reserved,demand};
 if(!Number.isFinite(demand)||demand<0)return {...bad('Current native civic service demand must be reviewed before replacement.'),...facts};
 if(supply+1e-7<demand)return {...bad('The maintained independent utilities cannot cover current civic service demand.'),...facts};
 if(capacity+1e-7<residents+reserved)return {...bad('Independent refuge places are insufficient for hosted people and existing admissions.'),...facts};
 return {...good(),...facts};
}
const independent=(s,id,siteId,api)=>organismPathsReplacementQuote(s,id,siteId,api).ok;
const inspection=(s,id,siteId)=>rows(s.humanAgendas?.contracts).find(c=>c.id===id&&c.siteId===siteId&&c.status==='cooperating');
const footprint=(s,id)=>anatomyView(s,id).space.used;
const nativeCollections=s=>({projects:rows(s.projects),development:rows(s.planetaryDevelopment?.receipts),operations:rows(s.forces?.operations),mobility:rows(s.mobility?.jobs),cargo:rows(s.mobility?.cargo),orders:rows(s.regionalTransport?.orders),institutions:rows(s.institutions?.projects),unification:rows(s.hungerUnification?.jobs)});
const refsSince=(s,before)=>Object.entries(nativeCollections(s)).flatMap(([family,rs])=>rs.filter(r=>!before[family].has(r.id)).map(r=>({family,id:r.id})));
function native(s,ref){return nativeCollections(s)[ref.family]?.find(r=>r.id===ref.id);}
function contractReason(s,r,api){
 const t=at(s,r.siteId),c=inspection(s,r.data.inspectionId,r.siteId);
 if(!t||t.owner!==r.data.ownerId||!c||!humanAgendaAccess(s,c.actorId,t.id))return 'Independent inspection or the agreed local authority is unavailable.';
 if(footprint(s,t.id)>r.data.maxFootprint+1e-7)return 'The living footprint exceeds the accepted boundary.';
 if(t.biomass<r.data.reserve)return 'The agreed local operating reserve is no longer present.';
 if(unifiedArchitectureActive(s,t.id,'inward_support'))return 'Inward support conflicts with this independent residential interface.';
 if(!planetaryDevelopmentOperatingReceipt(s,adaptation(s,t.id,'human_interfaces')?.id))return 'Complete and retain the paid human-compatible interface.';
 if(r.mode!=='deep'){const replacement=organismPathsReplacementQuote(s,r.data.alternativeId,t.id,api);if(!replacement.ok)return replacement.reason;}
 return '';
}
function corridorForce(s,r){
 const o=rows(s.forces?.operations).find(o=>o.id===r.data.operationId);
 return o?.actorId==='player'&&o.kind==='defend'&&o.sourceKind==='site'&&o.sourceId===r.data.sourceId&&o.targetId===r.siteId&&o.status==='holding'&&o.support>0&&o.initialSupport>=o.support&&o.groupIds?.length>0&&o.groupIds.every(id=>rows(s.forces?.groups).some(g=>g.id===id&&g.actorId==='player'&&g.operationId===o.id&&g.location?.kind==='site'&&g.location.siteId===r.siteId&&g.capital?.length>0&&g.readiness>=.35));
}
function districtService(s,r){
 const j=rows(s.hungerServices?.jobs).find(j=>j.id===r.data.serviceId),d=HUNGER_SERVICES.find(d=>d.id===j?.kind);
 return j?.siteId===r.siteId&&j.status==='active'&&d&&j.cost===d.cost&&j.progress>=d.duration&&j.completedAt!==null&&j.paidUpkeep>0&&j.serviceSeconds>0&&!hungerServicesWorkReason(s,j);
}
function exactSource(s,r){const t=at(s,r.siteId);return t?.organs?.[r.data.organId]===r.data.sourceCount&&rows(t?.organCosts?.[r.data.organId]).at(-1)===r.data.sourceCapital;}
export function organismPathsReason(s,r,api={},f={}){
 if(!active(r))return 'This operating commitment was ended; native assets and obligations remain.';
 if(!own(s,at(s,r.siteId)))return 'The named anatomy is not under your command.';
 if(r.kind==='cooperation')return contractReason(s,r,api);
 if(r.kind==='fabrication'){
  if(r.data.completedIds.some(id=>!r.data.completions?.some(c=>c.id===id)||rows(s.projects).some(p=>p.id===id)))return 'A construction stage lacks its exact finished native callback proof.';
  if(r.data.projectIds.some(id=>!r.data.completedIds.includes(id)&&!rows(s.projects).some(j=>j.id===id)))return 'A named paid prerequisite was cancelled or lost; end this undertaking and replan the remaining actual work.';
  if(!unifiedArchitectureActive(s,r.siteId,'fabrication_cortex',f?.siteRates?f:null))return 'The paid fabrication cortex is unavailable.';
  if(r.data.siteIds.some(id=>!own(s,at(s,id))||!connected(s,r.siteId,id,api)))return 'A named construction body is disconnected or no longer controlled.';
 }
 if(r.kind==='dominion'){
  if(s.hungerSovereignty?.government!=='dominion')return 'This operating plan requires a Dominion government, not a particular feeding strategy.';
  if(!own(s,at(s,r.data.sourceId))||!connected(s,r.data.sourceId,r.siteId,api))return 'The actual supplying holding or its authorized route is interrupted.';
  const order=rows(s.regionalTransport?.orders).find(o=>o.id===r.data.orderId);
  if(!order||order.kind!=='maintain'||!['ready','loading','waiting','travelling'].includes(order.status)||order.fromId!==`site:${r.data.sourceId}`||order.toId!==`site:${r.siteId}`)return 'A continuing native maintain order must supply this exact holding; past deliveries are not ongoing support.';
  if(!(order.delivered>0))return 'Actual provisions must arrive; assigning a source is not delivery.';
  const batch=rows(s.regionalTransport?.batches).find(b=>b.id===order.batchId);
  if(!batch||batch.workRemainingKg!==0||!(batch.health>0)||!(batch.capitalKg>0))return 'The actual supplying hulls are unavailable.';
  if(order.status==='travelling'){
   if(!rows(s.regionalTransport?.voyages).some(v=>v.orderId===order.id&&v.batchId===batch.id&&v.originId===order.fromId&&!v.reason&&(v.status==='outbound'?v.fromId===order.fromId&&v.toId===order.toId&&v.cargoKg>0:v.status==='returning'&&v.fromId===order.toId&&v.toId===order.fromId)))return 'The exact supplying voyage is no longer active.';
  }else{
   const stock=planetaryScaleBank(s,order.fromId)?.biomass||0;
   const reserved=rows(s.regionalTransport?.orders).filter(o=>o.fromId===order.fromId&&o.id!==order.id&&o.loading).reduce((n,o)=>n+o.loading.cargoKg+2*o.loading.provisionsKg+o.loading.supportKg,0);
   if(batch.location!==order.fromId||stock-reserved-order.reserveKg<batch.count*200+Math.min(batch.count*100000,Math.max(1,order.amount-(planetaryScaleBank(s,order.toId)?.biomass||0))))return 'The supplying holding must retain actual cargo and both passages’ provisions above its native reserve.';
  }
  if(r.mode==='tribute'&&!(s.hungerSovereignty?.tributes?.[r.siteId]?.active))return 'Finish the paid native quota administration.';
  if(r.mode==='corridor'&&!corridorForce(s,r))return 'The exact player-owned corridor formation must be at this holding with remaining paid supply.';
  if(r.mode==='district'&&!districtService(s,r))return 'The actual living district service is not maintained.';
 }
 if(r.kind==='departure'&&!r.refs.length&&!exactSource(s,r))return 'The manifest’s exact paid source anatomy is no longer installed.';
 if(r.kind==='departure'&&['rooted','handover','regrow'].includes(r.mode)){
  if(!exactSource(s,r))return 'The manifest’s rooted source anatomy is no longer installed.';
  if(r.mode==='handover'&&!independent(s,r.data.alternativeId,r.siteId,api))return 'The independent successor service is not operating; no caretaker ownership is invented.';
 }
 return '';
}
export function organismPathsQuote(s,action,p={},api={}){
 if(!action?.startsWith('organism-path-'))return null;
 const kind=action.slice(14),t=at(s,p.siteId||s.selectedSite),r=record(s,p.id);
 if(s.ending||s.event||s.lifeStory?.pending)return bad('Resolve the present decision before committing new anatomy.');
 if(kind==='end'){
  if(!active(r))return bad('Choose an open operating commitment.');
  if((r.kind==='cooperation'||r.kind==='departure'&&['rooted','handover','regrow'].includes(r.mode))&&!independent(s,p.alternativeId||r.data.alternativeId,r.siteId,api))return bad('Maintain a real independent replacement before ending this service obligation.');
  return good({kind,record:r});
 }
 if(kind==='native'){
  if(!active(r))return bad('Choose an open operating commitment.');
  if(r.refs.length>=60)return bad('The bounded native remedy record is full.');
  const spec=nativeSpec(s,r,p);return spec?good({kind,record:r,spec}):bad('Choose a native remedy belonging to this commitment.');
 }
 if(!own(s,t))return bad('Choose your surviving, discovered body, never another mind’s anatomy.');
 if(records(s).length>=128)return bad('The bounded operating register is full.');
 if(kind==='architecture'){
  if(!['fabrication_cortex','reflex_network','inward_support'].includes(p.architecture))return bad('Choose one of the three paid unified architectures.');
  const q=planetaryDevelopmentQuote(s,'planetary-development-adapt',{id:p.architecture,siteId:t.id},api);return {...q,kind,spec:{action:'planetary-development-adapt',payload:{id:p.architecture,siteId:t.id}}};
 }
 if(kind==='fabrication'){
  if(!unifiedArchitectureActive(s,t.id,'fabrication_cortex'))return bad('Finish the actual fabrication cortex first.');
  if(records(s).some(r=>active(r)&&r.kind==='fabrication'&&r.siteId===t.id))return bad('One cortex can coordinate only one bounded undertaking.');
  const ids=p.projectIds;if(!Array.isArray(ids)||ids.length!==2||new Set(ids).size!==ids.length)return bad('Choose two different construction stages already paid for.');
  if(records(s).some(r=>active(r)&&r.kind==='fabrication'&&r.data.projectIds.some(id=>ids.includes(id))))return bad('A construction project already belongs to a cortex undertaking.');
  const projects=ids.map(id=>rows(s.projects).find(j=>j.id===id&&['build','megaproject'].includes(j.kind)));
  if(projects.some(j=>!j||!Number.isFinite(j.cost)||j.cost<=0||!Number.isFinite(j.duration)||j.duration<=0||j.progress>=j.duration)||new Set(projects.map(j=>j.siteId)).size<2)return bad('This must be one undertaking across at least two real construction sites.');
  const siteIds=[...new Set(projects.map(j=>j.siteId))];if(siteIds.some(id=>!own(s,at(s,id))||!connected(s,t.id,id,api)))return bad('Every construction body needs an actual authorized route from the cortex.');
  return good({kind,siteId:t.id,mode:'construction',data:{projectIds:[...ids],siteIds,completedIds:[],completions:[],projects:projects.map(j=>({id:j.id,siteId:j.siteId,kind:j.kind,target:j.target,cost:j.cost,duration:j.duration}))}});
 }
 if(kind==='reflex'){
  if(!unifiedArchitectureActive(s,t.id,'reflex_network'))return bad('Finish the paid local reflex network first.');
  return good({kind,spec:{action:'operation',payload:{kind:'defend',siteId:t.id,sourceId:t.id,groupIds:p.groupIds,support:p.support??120}}});
 }
 if(kind==='cooperation'){
  if(!['separable','deep','independent'].includes(p.mode))return bad('Choose separable services, deep integration or independent alternatives.');
  const data={ownerId:t.owner||null,inspectionId:p.inspectionId||null,alternativeId:p.alternativeId||null,maxFootprint:p.maxFootprint,reserve:p.reserve};
  if(!Number.isFinite(data.maxFootprint)||data.maxFootprint<footprint(s,t.id)||!Number.isFinite(data.reserve)||data.reserve<40)return bad('Accept the actual installed footprint and at least 40 real reserved local material.');
  if(records(s).some(r=>active(r)&&r.kind==='cooperation'&&r.siteId===t.id))return bad('End or separate the existing contract before replacing it.');
  const q={kind,siteId:t.id,mode:p.mode,data,endedAt:null},why=contractReason(s,q,api);return why?bad(why):good(q);
 }
 if(kind==='dominion'){
  if(!['tribute','corridor','district'].includes(p.mode)||p.sourceId===t.id)return bad('Choose a metabolic plan with a distinct actual supplying holding.');
  const q={kind,siteId:t.id,mode:p.mode,endedAt:null,data:{sourceId:p.sourceId,orderId:p.orderId,operationId:p.operationId||null,serviceId:p.serviceId||null}};
  const why=organismPathsReason(s,q,api);return why?bad(why):good(q);
 }
 if(kind==='departure'){
  if(!['rooted','handover','pack','regrow','dismantle'].includes(p.mode))return bad('Choose rooted maintenance, negotiated handover, packing, destination regrowth or legitimate dismantling.');
  const costs=rows(t.organCosts?.[p.organId]);if(!anatomyOrganProfile(p.organId)||!(t.organs?.[p.organId]>0)||!costs.length)return bad('Choose actual installed, paid anatomy.');
  if(records(s).some(r=>active(r)&&r.kind==='departure'&&r.siteId===t.id&&r.data.organId===p.organId))return bad('This source organ already has a departure disposition.');
  if(['pack','regrow'].includes(p.mode)&&!at(s,p.destinationId)?.discovered)return bad('Name a real discovered destination; the manifest grants no transit or colony.');
  if(p.mode==='regrow'&&!own(s,at(s,p.destinationId)))return bad('Establish the destination by native travel first; regrowth cannot create an instant colony.');
  if(p.mode==='handover'&&(!inspection(s,p.inspectionId,t.id)||!independent(s,p.alternativeId,t.id,api)))return bad('A negotiated, inspected independent successor utility must already be operating.');
  return good({kind,siteId:t.id,mode:p.mode,data:{executions:[],organId:p.organId,sourceCount:t.organs[p.organId],sourceCapital:costs.at(-1),destinationId:p.destinationId||null,alternativeId:p.alternativeId||null,inspectionId:p.inspectionId||null}});
 }
 return bad('Unknown anatomical operating choice.');
}
function nativeSpec(s,r,p){
 const siteId=r.siteId;
 if(r.kind==='departure'){
  if(p.choice==='execute'&&(r.refs.length||!exactSource(s,r)))return null;
  if(p.choice==='execute'&&r.mode==='pack')return {action:'mobility-pack',payload:{siteId,organId:r.data.organId}};
  if(p.choice==='execute'&&r.mode==='dismantle')return {action:'reabsorb',payload:{siteId,id:r.data.organId}};
  if(p.choice==='execute'&&r.mode==='regrow')return {action:'build',payload:{siteId:r.data.destinationId,id:r.data.organId}};
  if(p.choice==='unpack'&&r.mode==='pack'&&p.cargoId&&rows(s.mobility?.cargo).some(c=>c.id===p.cargoId&&c.sourceId===r.siteId&&c.organId===r.data.organId&&c.capital===r.data.sourceCapital&&c.packedAt>=r.createdAt&&r.refs.some(ref=>ref.family==='mobility'&&ref.id===c.sourceJobId)))return {action:'mobility-unpack',payload:{siteId:r.data.destinationId,cargoId:p.cargoId}};
 }
 if(r.kind==='dominion'){
  if(p.choice==='quota')return {action:'life-hunger-policy-quota',payload:{siteId,amount:p.amount}};
  if(p.choice==='pause')return {action:'life-hunger-policy-end-quota',payload:{siteId}};
  if(p.choice==='repair')return {action:'dominion-repair',payload:{siteId}};
  if(p.choice==='supply')return {action:'regional-order',payload:{batchId:p.batchId,fromId:`site:${r.data.sourceId}`,toId:`site:${siteId}`,kind:'maintain',amount:p.amount,reserveKg:p.reserveKg||0}};
 }
 if(r.kind==='cooperation'&&p.choice==='alternative')return {action:'institution-sponsor',payload:{siteId,id:'civic_utilities'}};
 return null;
}
export function organismPathsAction(s,action,p={},api={}){
 const q=organismPathsQuote(s,action,p,api);if(!q?.ok)return q;
 s.organismPaths||=createOrganismPaths();
 if(q.kind==='end'){
  if(q.record.kind==='cooperation'&&!independent(s,p.alternativeId||q.record.data.alternativeId,q.record.siteId,api))return bad('Complete and maintain a real independent replacement before separating this service obligation.');
  if(q.record.kind==='departure'&&['rooted','handover','regrow'].includes(q.record.mode)&&!independent(s,p.alternativeId||q.record.data.alternativeId,q.record.siteId,api))return bad('Maintain a real independent successor before ending the shore support obligation.');
  q.record.endedAt=now(s);return good({recordId:q.record.id});
 }
 if(q.spec){
  if(typeof api.command!=='function')return bad('The native command owner is unavailable.');
  const before=Object.fromEntries(Object.entries(nativeCollections(s)).map(([k,rs])=>[k,new Set(rs.map(r=>r.id))]));
  const result=api.command(s,q.spec.action,q.spec.payload);if(!result?.ok)return result||bad('This work could not begin.');
  const refs=refsSince(s,before);
  if(q.record){if(q.record.kind==='departure')for(const ref of refs)q.record.data.executions.push({family:ref.family,id:ref.id,action:q.spec.action,siteId:q.spec.payload.siteId,organId:q.record.data.organId,capital:q.record.data.sourceCapital,at:now(s)});q.record.refs.push(...refs);return good({recordId:q.record.id,refs,nativeResult:result});}
  return good({refs,nativeResult:result});
 }
 const r={id:`organism-path-${++s.organismPaths.serial}`,kind:q.kind,siteId:q.siteId,mode:q.mode,data:q.data,refs:[],createdAt:now(s),endedAt:null,status:'active',reason:''};s.organismPaths.records.push(r);if(r.kind==='cooperation')at(s,r.siteId).reserve=Math.max(at(s,r.siteId).reserve||0,r.data.reserve);return good({recordId:r.id});
}
export function organismPathsProjectReason(s,project,api={},f={}){const r=records(s).find(r=>active(r)&&r.kind==='fabrication'&&r.data.projectIds.includes(project.id));return r?(organismPathsReason(s,r,api,f)||(r.data.projectIds.find(id=>!r.data.completedIds.includes(id))!==project.id?'Waiting for the preceding paid construction stage.':'')):'';}
export function organismPathsProjectFactor(s,project,api={},f={}){
 const r=records(s).find(r=>active(r)&&r.kind==='fabrication'&&r.data.projectIds.includes(project.id));
 return !r?1:organismPathsProjectReason(s,project,api,f)?0:2.6;
}
export function organismPathsNativeCompleted(s,project){
 for(const r of records(s).filter(r=>active(r)&&r.kind==='fabrication'&&r.data.projectIds.includes(project.id))){
  const paid=r.data.projects.find(p=>p.id===project.id);
  if(!paid||['siteId','kind','target','cost','duration'].some(k=>paid[k]!==project[k])||project.progress+1e-7<project.duration)throw new Error('Fabrication requires exact completed native paid work.');
  const t=at(s,project.siteId),effectCount=project.kind==='build'?rows(t.organCosts?.[project.target]).filter(c=>c===project.cost).length:rows(t.structures).filter(b=>b.id===project.target&&b.cost===project.cost).length;
  if(!effectCount)throw new Error('Fabrication completion requires its actual paid native output.');
  if(!r.data.completedIds.includes(project.id)){if(r.data.projectIds[r.data.completedIds.length]!==project.id)throw new Error('Fabrication stage completed out of dependency order.');r.data.completedIds.push(project.id);r.data.completions.push({...paid,completedAt:now(s),effectCount});}
 }
}
export function organismPathsGuard(s,action,p={},api={}){
 const siteId=p.siteId||s.selectedSite;
 const remnant=records(s).find(r=>active(r)&&r.kind==='departure'&&['rooted','handover','regrow'].includes(r.mode)&&r.siteId===siteId&&r.data.organId===(action==='living-body-molt'?p.fromOrganId:p.organId||p.id));
 if(remnant&&['mobility-pack','reabsorb','molt','living-body-molt','regional-mobility-start'].includes(action))return 'End or renegotiate the rooted departure obligation before removing its exact supporting organ.';
 const r=records(s).find(r=>active(r)&&r.kind==='cooperation'&&r.siteId===siteId);
 if(!r)return '';
 if(action==='planetary-development-adapt'&&['alien_specialization','inward_support'].includes(p.id))return 'Separate the independent service contract with a maintained replacement before an incompatible inward refit.';
 if(['mobility-pack','reabsorb','molt','living-body-molt','regional-mobility-start'].includes(action)&&!independent(s,r.data.alternativeId,siteId,api))return 'Deep integration requires a maintained independent replacement before service anatomy is removed or interrupted.';
 if(action==='living-body-molt'){const source=anatomyOrganProfile(p.fromOrganId),target=anatomyOrganProfile(p.organId);if(source&&target&&footprint(s,siteId)+target.space-source.space>r.data.maxFootprint+1e-7)return 'This replacement exceeds the accepted anatomical footprint; renegotiate after a survivable separation.';}
 if(action==='build'){const d=anatomyOrganProfile(p.id);if(d&&footprint(s,siteId)+d.space>r.data.maxFootprint)return 'This growth exceeds the accepted anatomical footprint; renegotiate after a survivable separation.';}
 if(action==='life-human-contract-close'&&p.id===r.data.inspectionId)return 'Keep the contract’s independent inspection open until the anatomy agreement is separated.';
 return '';
}
export function organismPathsTick(s,f,dt,api={}){for(const r of records(s)){if(!active(r))continue;r.reason=organismPathsReason(s,r,api,f);r.status=r.reason?'interrupted':'active';}}
export function organismPathsView(s,api={},f={}){
 const t=at(s,s.selectedSite);if(!t?.discovered||api.nativeTargetVisible&&api.nativeTargetVisible(s,t.id)!==true)return {visible:false,actions:[],records:[]};
 const pureApi={...api};delete pureApi.planetaryDevelopmentImpact;
 const demands=new Map();if(api.organismPathsReplacementDemand)pureApi.organismPathsReplacementDemand=(state,site)=>{if(!demands.has(site.id))demands.set(site.id,api.organismPathsReplacementDemand(state,site));return demands.get(site.id);};
 const actionRow=(action,payload,label)=>{const q=organismPathsQuote(s,action,payload,pureApi),needsPreview=q?.previewRequired&&q.reason?.startsWith('Preview the exact native'),family=record(s,payload.id)?.kind||action;return {action,payload,label,reason:needsPreview?'':q?.reason||'',available:!!q?.ok||!!needsPreview,crisisIds:family.includes('departure')?['colony-heart']:family.includes('cooperation')?['border-artery','contained-alliance']:family.includes('dominion')?['country-ruler']:[]};};
 const actions=['fabrication_cortex','reflex_network','inward_support'].map(architecture=>actionRow('organism-path-architecture',{siteId:t.id,architecture},architecture.replaceAll('_',' ')));
 if(t.owner&&t.population>0){
  const utility=institutionsActionQuote(s,'institution-sponsor',{id:'civic_utilities',siteId:t.id},pureApi);
  actions.push({action:'institution-sponsor',payload:{id:'civic_utilities',siteId:t.id},label:'Fund an independent service bypass',available:utility.ok,reason:utility.reason,quote:utility,description:'Native institutional contribution, work and upkeep are required.',crisisIds:['city-molt','border-artery','refuge-dependency']});
  const q=planetaryDevelopmentQuote(s,'planetary-development-adapt',{id:'human_interfaces',siteId:t.id},pureApi);actions.push({action:'planetary-development-adapt',payload:{id:'human_interfaces',siteId:t.id},label:'Refit human-compatible chambers',available:q.ok||q.previewRequired&&q.reason?.startsWith('Preview the exact native'),reason:q.previewRequired&&q.reason?.startsWith('Preview the exact native')?'':q.reason,crisisIds:['city-molt','border-artery']});
 }
 const construction=rows(s.projects).filter(j=>['build','megaproject'].includes(j.kind)&&own(s,at(s,j.siteId))&&connected(s,t.id,j.siteId,api)).slice(0,2);
 if(construction.length===2)actions.push(actionRow('organism-path-fabrication',{siteId:t.id,projectIds:construction.map(j=>j.id)},'Coordinate this paid multi-site undertaking'));
 const groupIds=rows(s.forces?.groups).filter(g=>g.actorId==='player'&&!g.operationId&&g.location?.kind==='site'&&g.location.siteId===t.id&&g.capital?.length).slice(0,8).map(g=>g.id);
 if(groupIds.length)actions.push(actionRow('organism-path-reflex',{siteId:t.id,groupIds,support:120},'Prepare a supplied local reflex defense'));
 const inspectionRow=rows(s.humanAgendas?.contracts).find(c=>c.siteId===t.id&&c.status==='cooperating'),alternative=rows(s.institutions?.projects).find(p=>independent(s,p.id,t.id,pureApi));
 if(inspectionRow)for(const mode of ['separable','deep','independent'])actions.push(actionRow('organism-path-cooperation',{siteId:t.id,mode,inspectionId:inspectionRow.id,alternativeId:alternative?.id||null,maxFootprint:footprint(s,t.id)+6,reserve:40},`Agree ${mode} anatomy and inspected footprint`));
 const destination=rows(s.sites).find(x=>x.id!==t.id&&own(s,x)&&x.act===5)||rows(s.sites).find(x=>x.id!==t.id&&own(s,x));
 for(const [organId,costs] of Object.entries(t.organCosts||{}).filter(([,costs])=>costs.length).slice(0,24))for(const mode of ['rooted','handover','pack','regrow','dismantle'])actions.push(actionRow('organism-path-departure',{siteId:t.id,organId,mode,destinationId:destination?.id||null,inspectionId:inspectionRow?.id||null,alternativeId:alternative?.id||null},`${mode}: ${anatomyOrganProfile(organId)?.name||organId}`));
 for(const order of rows(s.regionalTransport?.orders).filter(o=>o.toId===`site:${t.id}`&&o.fromId.startsWith('site:')&&o.delivered>0).slice(0,8))for(const mode of ['tribute','corridor','district'])actions.push(actionRow('organism-path-dominion',{siteId:t.id,mode,sourceId:order.fromId.slice(5),orderId:order.id,operationId:rows(s.forces?.operations).find(o=>o.actorId==='player'&&o.targetId===t.id&&['holding','fighting'].includes(o.status))?.id||null,serviceId:rows(s.hungerServices?.jobs).find(j=>j.siteId===t.id&&j.status==='active')?.id||null},`Coordinate ${mode} from ${at(s,order.fromId.slice(5))?.name||'the supplying holding'}`));
 for(const r of records(s).filter(r=>r.siteId===t.id&&active(r))){actions.push(actionRow('organism-path-end',{id:r.id},'End this operating commitment'));if(r.kind==='departure'&&['pack','regrow','dismantle'].includes(r.mode))actions.push(actionRow('organism-path-native',{id:r.id,choice:'execute'},`Begin paid ${r.mode}`));if(r.kind==='dominion')for(const choice of ['pause','repair'])actions.push(actionRow('organism-path-native',{id:r.id,choice},choice==='pause'?'Pause the quota':'Repair this holding'));}
 return {visible:true,actions,records:records(s).filter(r=>r.siteId===t.id).map(r=>({...structuredClone(r),reason:organismPathsReason(s,r,pureApi,f)})),notice:'All paths remain playable. Unified tissue has no independent internal parliament; surviving institutions and other minds remain external.'};
}
const keys=(v,ks)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join()===ks.sort().join();
export function restoreOrganismPaths(raw,s){
 if(raw===undefined)return createOrganismPaths();
 const fail=()=>{throw new Error('Invalid anatomical operating commitments.');};
 if(!keys(raw,['version','serial','records'])||raw.version!==1||!Number.isSafeInteger(raw.serial)||raw.serial<0||!Array.isArray(raw.records)||raw.records.length>128)fail();
 const ids=new Set();
 const dataKeys={fabrication:['projectIds','siteIds','completedIds','completions','projects'],cooperation:['ownerId','inspectionId','alternativeId','maxFootprint','reserve'],dominion:['sourceId','orderId','operationId','serviceId'],departure:['executions','organId','sourceCount','sourceCapital','destinationId','alternativeId','inspectionId']};
 for(const r of raw.records){if(!keys(r,['id','kind','siteId','mode','data','refs','createdAt','endedAt','status','reason'])||typeof r.id!=='string'||ids.has(r.id)||!dataKeys[r.kind]||!keys(r.data,dataKeys[r.kind])||typeof r.siteId!=='string'||!['active','interrupted'].includes(r.status)||typeof r.reason!=='string'||!Number.isFinite(r.createdAt)||r.createdAt<0||r.createdAt>now(s)||r.endedAt!==null&&(!Number.isFinite(r.endedAt)||r.endedAt<r.createdAt||r.endedAt>now(s))||!Array.isArray(r.refs)||r.refs.length>64)fail();ids.add(r.id);
  if(r.refs.some(ref=>!keys(ref,['family','id'])||!Object.hasOwn(nativeCollections(s),ref.family)||typeof ref.id!=='string'))fail();
  const modes={fabrication:['construction'],cooperation:['separable','deep','independent'],dominion:['tribute','corridor','district'],departure:['rooted','handover','pack','regrow','dismantle']};if(!modes[r.kind].includes(r.mode))fail();
  if(r.kind==='fabrication'&&(!Array.isArray(r.data.projectIds)||r.data.projectIds.length!==2||new Set(r.data.projectIds).size!==r.data.projectIds.length||!Array.isArray(r.data.siteIds)||r.data.siteIds.length<2||!Array.isArray(r.data.completions)||r.data.completions.length!==r.data.completedIds?.length||r.data.completions.some((c,i)=>!keys(c,['id','siteId','kind','target','cost','duration','completedAt','effectCount'])||!Number.isSafeInteger(c.effectCount)||c.effectCount<1||c.id!==r.data.completedIds[i]||!Number.isFinite(c.completedAt)||c.completedAt<r.createdAt||c.completedAt>now(s))||!Array.isArray(r.data.completedIds)||!Array.isArray(r.data.projects)||r.data.projects.length!==r.data.projectIds.length||new Set(r.data.completedIds).size!==r.data.completedIds.length||r.data.completedIds.some((id,i)=>id!==r.data.projectIds[i])||r.data.projects.some((p,i)=>!keys(p,['id','siteId','kind','target','cost','duration'])||p.id!==r.data.projectIds[i]||!r.data.siteIds.includes(p.siteId)||!['build','megaproject'].includes(p.kind)||typeof p.target!=='string'||!Number.isFinite(p.cost)||p.cost<=0||!Number.isFinite(p.duration)||p.duration<=0)))fail();
  if(r.kind==='cooperation'&&(!Number.isFinite(r.data.maxFootprint)||r.data.maxFootprint<0||!Number.isFinite(r.data.reserve)||r.data.reserve<40))fail();
  if(r.kind==='departure'&&(!Array.isArray(r.data.executions)||r.data.executions.length!==r.refs.length||r.data.executions.some(e=>!keys(e,['family','id','action','siteId','organId','capital','at'])||!Number.isFinite(e.at)||e.at<r.createdAt||e.at>now(s))||!anatomyOrganProfile(r.data.organId)||!Number.isSafeInteger(r.data.sourceCount)||r.data.sourceCount<1||!Number.isFinite(r.data.sourceCapital)||r.data.sourceCapital<=0))fail();
 }
 if(raw.records.length>raw.serial)fail();return structuredClone(raw);
}
export function validateOrganismPathsLinks(s){
 const bound=new Set();
 for(const r of records(s)){
  if(!at(s,r.siteId))throw new Error('Anatomical commitment references an unknown body.');
  if(r.kind==='cooperation'&&(!rows(s.humanAgendas?.contracts).some(c=>c.id===r.data.inspectionId&&c.siteId===r.siteId&&c.actorId===r.data.ownerId)||r.data.alternativeId&&!rows(s.institutions?.projects).some(p=>p.id===r.data.alternativeId&&p.siteId===r.siteId&&p.actorId===r.data.ownerId&&['civic_utilities','protected_refuge','independent_habitat'].includes(p.kind))))throw new Error('Anatomical contract lacks its exact independent receipts.');
  if(r.kind==='fabrication')for(const paid of r.data.projects){
   if(!at(s,paid.siteId))throw new Error('Unknown construction body.');
   if(active(r)){if(bound.has(paid.id))throw new Error('Duplicate native construction binding.');bound.add(paid.id);}
   const pending=rows(s.projects).find(p=>p.id===paid.id),proof=r.data.completions?.find(p=>p.id===paid.id);
   if(r.data.completedIds.includes(paid.id)){
    if(pending||!proof||Object.keys(paid).some(k=>paid[k]!==proof[k]))throw new Error('Fabrication lacks its exact completion callback proof.');
   }else if(pending&&Object.keys(paid).some(k=>paid[k]!==pending[k]))throw new Error('Fabrication does not match its native paid project.');
   // A genuinely cancelled project remains an interrupted commitment; it never
   // gets a completion proof or permits the following stage to start.
  }
  if(r.kind==='dominion'){
   if(!at(s,r.data.sourceId)||!rows(s.regionalTransport?.orders).some(o=>o.id===r.data.orderId&&o.kind==='maintain'&&o.fromId===`site:${r.data.sourceId}`&&o.toId===`site:${r.siteId}`))throw new Error('Metabolic plan lacks its native supplying order.');
   if(r.mode==='corridor'&&!rows(s.forces?.operations).some(o=>o.id===r.data.operationId&&o.actorId==='player'&&o.kind==='defend'&&o.sourceKind==='site'&&o.sourceId===r.data.sourceId&&o.targetId===r.siteId))throw new Error('Metabolic corridor lacks its exact force receipt.');
   if(r.mode==='district'&&!rows(s.hungerServices?.jobs).some(j=>j.id===r.data.serviceId&&j.siteId===r.siteId&&j.ownerAtStart===(at(s,r.siteId).owner||null)))throw new Error('Metabolic district lacks its exact native service receipt.');
  }
  if(r.kind==='departure'){
   if(r.data.destinationId&&!at(s,r.data.destinationId))throw new Error('Departure has no real destination.');
   if(r.data.inspectionId&&!rows(s.humanAgendas?.contracts).some(c=>c.id===r.data.inspectionId&&c.siteId===r.siteId))throw new Error('Departure inspection mismatch.');
   if(r.data.alternativeId&&!rows(s.institutions?.projects).some(p=>p.id===r.data.alternativeId&&p.siteId===r.siteId&&['civic_utilities','protected_refuge','independent_habitat'].includes(p.kind)))throw new Error('Departure successor mismatch.');
   for(const ref of r.refs){
    const proofs=r.data.executions?.filter(e=>e.family===ref.family&&e.id===ref.id)||[],e=proofs[0];
    const expected=r.mode==='pack'?['mobility-pack','mobility-unpack']:r.mode==='regrow'?['build']:r.mode==='dismantle'?['reabsorb']:[];
    if(proofs.length!==1||ref.family!==(['build','reabsorb'].includes(e?.action)?'projects':'mobility')||!expected.includes(e.action)||e.organId!==r.data.organId||e.capital!==r.data.sourceCapital||e.siteId!==(['build','mobility-unpack'].includes(e.action)?r.data.destinationId:r.siteId))throw new Error('Departure lacks its exact native dispatch receipt.');
    const n=native(s,ref);if(!n)continue;
    if(ref.family==='mobility'&&(n.kind==='pack'?n.siteId!==r.siteId||n.organId!==r.data.organId||n.capital!==r.data.sourceCapital:n.kind!=='unpack'||n.siteId!==r.data.destinationId||n.cargo?.sourceId!==r.siteId||n.cargo?.organId!==r.data.organId||n.cargo?.capital!==r.data.sourceCapital||!r.refs.some(ref=>ref.family==='mobility'&&ref.id===n.cargo?.sourceJobId)))throw new Error('Departure native packing reference mismatch.');
    if(ref.family==='projects'&&(n.siteId!==(r.mode==='regrow'?r.data.destinationId:r.siteId)||n.target!==r.data.organId||n.kind!==(r.mode==='regrow'?'build':'reabsorb')))throw new Error('Departure native construction reference mismatch.');
    if(!['mobility','cargo','projects'].includes(ref.family))throw new Error('Departure reference is not a native disposition.');
   }
  }
 }
 return true;
}
