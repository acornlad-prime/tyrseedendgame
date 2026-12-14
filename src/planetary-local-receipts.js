import {PLANETARY_SWARM_ROLES as ROLES,PLANETARY_SWARM_PROFILES as PROFILES} from './planetary-metabolism-content.js';

const rows=x=>Array.isArray(x)?x:[];
const quantity=x=>Number.isFinite(x)&&x>=0?x:null;
const sumRoles=x=>ROLES.reduce((sum,k)=>sum+(quantity(x?.[k])??0),0);
const time=(x,now)=>Number.isFinite(x)&&x>=0&&x<=now;
const active=o=>['deploying','fighting','returning','custody'].includes(o?.status);
const ownOperation=(s,id)=>rows(s.planetaryWar?.assaults).find(o=>o.id===id);
const context=(theaterId,kind='body',id=null)=>({theaterId,kind,id});
const base=(id,theaterId,kind,at)=>({id,theaterId,kind,firstAt:at,lastAt:at,timeKind:'event',sourceLabel:'Source not recorded',sourceReceiptId:null,targetTheaterId:theaterId,context:context(theaterId)});
const roleAmounts=x=>Object.fromEntries(ROLES.filter(k=>quantity(x?.[k])>0).map(k=>[k,x[k]]));
function lossCause(sourceId,theaterId){
 if(sourceId==='field-starvation')return {category:'fuel-support',title:'Local fuel shortage',sourceLabel:'Unpaid field maintenance',causeKnown:true};
 if(sourceId==='metabolic-overstrain')return {category:'fuel-support',title:'Metabolic overstrain',sourceLabel:'Paid surge strain',causeKnown:true};
 if(sourceId===`human-front-${theaterId}`)return {category:'combat',title:'Local counterattack',sourceLabel:'Counterattack against the local body',causeKnown:true};
 if(/^naval-interdiction-planetary-formation-\d+$/.test(sourceId))return {category:'combat',title:'Feeding-front attack',sourceLabel:'Attack on observed feeding tissue',causeKnown:true};
 return {category:'unknown',title:'Recorded local injury',sourceLabel:'Exact cause unavailable',causeKnown:false};
}
// Native war events predate unique event IDs. Use a deterministic view key from
// this whitelisted outcome only, plus duplicate occurrence, never invent a
// native ID or reveal enemy identity, inventory, plans or private observations.
function eventKey(e,occurrences){
 const value=JSON.stringify(e);let hash=2166136261;
 for(let i=0;i<value.length;i++){hash^=value.charCodeAt(i);hash=Math.imul(hash,16777619);}
 const key=`war-outcome-${(hash>>>0).toString(16)}`,count=(occurrences.get(key)||0)+1;occurrences.set(key,count);return `${key}-${count}`;
}

/** Selected known-body read model. No differences between snapshots are used
 * as evidence. Missing source history remains unknown, including old saves. */
export function planetaryLocalReceipts(s,theaterId,{limit=8,current=null}={}){
 const m=s?.planetaryMetabolism,node=m?.nodes?.[theaterId],now=s?.elapsed;
 if(!node||!time(now,now))return null;
 const local=rows(m.localReceipts?.entries).filter(e=>e.theaterId===theaterId&&time(e.firstAt,now)&&time(e.lastAt,now));
 const items=[];
 for(const e of local){
  if(e.kind==='loss')items.push({...base(e.id,theaterId,'loss',e.firstAt),...lossCause(e.sourceId,theaterId),lastAt:e.lastAt,sourceReceiptId:e.id,provenance:'native-local-outcome',lostKg:e.lostKg,roles:roleAmounts(e.roles),immatureKg:e.immatureKg,reclaimKg:e.reclaimKg,fixedLostKg:e.fixedLostKg,samples:e.samples});
  else if(e.kind==='refit')items.push({...base(e.id,theaterId,'refit',e.firstAt),category:'reassignment',title:'Working roles reshaped',sourceLabel:'Completed paid allocation',sourceReceiptId:e.id,provenance:'native-local-outcome',causeKnown:true,movedKg:e.movedKg,fuelKg:e.fuelKg,profileName:PROFILES.find(p=>p.id===e.profile)?.name||'Recorded allocation',roleDelta:Object.fromEntries(ROLES.map(k=>[k,e.afterRoles[k]-e.beforeRoles[k]])),context:context(theaterId,'allocation')});
 }
 const occurrences=new Map();
 for(const e of rows(s.planetaryWar?.events)){
  if(e.theaterId!==theaterId||!time(e.at,now))continue;
  let row;
  if(e.kind==='feeding-interdicted'&&quantity(e.lostKg)>0){
   // These events and the new node journal describe the same native damage.
   // Prefer the richer exact role receipt, not a second loss or additive total.
   if(local.some(r=>r.kind==='loss'&&r.sourceId===`naval-interdiction-${e.formationId}`&&r.firstAt<=e.at&&r.lastAt>=e.at))continue;
   row={...base('',theaterId,'loss',e.at),category:'combat',title:'Feeding-front attack',sourceLabel:'Recorded attack on feeding tissue',causeKnown:true,lostKg:e.lostKg,roles:roleAmounts(e.roles),immatureKg:quantity(e.immatureKg),reclaimKg:quantity(e.reclaimKg),fixedLostKg:null};
  }else if(e.kind==='artery-interdicted'&&rows(m.links).some(l=>l.id===e.linkId)&&quantity(e.lostKg)!==null&&quantity(e.cargoLostKg)!==null&&(e.lostKg>0||e.cargoLostKg>0)){
   row={...base('',theaterId,'route-loss',e.at),category:'combat',title:'Supply artery attacked',sourceLabel:'Recorded attack on an owned route',causeKnown:true,lostKg:e.lostKg,cargoLostKg:e.cargoLostKg,activeLostKg:quantity(e.activeLostKg),constructionLostKg:quantity(e.constructionLostKg),context:context(theaterId,'route',e.linkId)};
  }
  if(row){row.provenance='retained-war-outcome';row.id=eventKey(row,occurrences);items.push(row);}
 }
 for(const e of rows(s.planetaryTheaters?.history)){
  if(e.theaterId!==theaterId||typeof e.id!=='string'||!time(e.at,now))continue;
  if(e.kind==='control'&&Number.isFinite(e.areaKm2)&&e.areaKm2!==0){
   const counter=e.sourceId===`human-front-${theaterId}`||e.sourceId?.startsWith(`human-front-${theaterId}-`),op=ownOperation(s,e.sourceId);
   items.push({...base(e.id,theaterId,'ground',e.at),category:'source-access',title:e.areaKm2<0?'Secured ground lost':'Ground secured',sourceLabel:counter?'Local counterattack':op?'Own territorial operation':'Exact cause unavailable',sourceReceiptId:e.id,provenance:'native-geographic-receipt',causeKnown:counter||!!op,areaKm2:e.areaKm2,...(op?{context:context(theaterId,'operation',op.id)}:{context:context(theaterId,'source')})});
  }else if(e.kind==='scorch'&&quantity(e.amountKg)>0){
   items.push({...base(e.id,theaterId,'source-loss',e.at),category:'source-access',title:'Finite source scorched',sourceLabel:'Recorded source destruction',sourceReceiptId:e.id,provenance:'native-geographic-receipt',causeKnown:true,amountKg:e.amountKg,areaKm2:quantity(e.areaKm2),context:context(theaterId,'source')});
  }
 }
 for(const o of rows(s.planetaryWar?.assaults)){
  if(![o.sourceTheaterId,o.targetTheaterId].includes(theaterId)||!time(o.startedAt,now))continue;
  const isActive=active(o),at=isActive?now:o.endedAt;if(!time(at,now))continue;
  items.push({...base(o.id,theaterId,'operation',o.startedAt),lastAt:at,timeKind:isActive?'as-of':'completed',category:'commitment',title:isActive?'Paid field operation remains assigned':'Field operation ended',sourceLabel:'Own paid operation',sourceReceiptId:o.id,targetTheaterId:o.targetTheaterId,sourceTheaterId:o.sourceTheaterId,provenance:'native-operation-account',causeKnown:false,status:o.status,active:isActive,initialMassKg:quantity(o.initialMassKg),lostKg:quantity(o.lostKg),fuelSpentKg:quantity(o.fuelSpentKg),context:context(theaterId,'operation',o.id)});
 }
 // Other reservations cover garrisons/posts, not duplicate copies of assaults.
 for(const r of rows(m.reservations)){
  if(r.sourceTheaterId!==theaterId||r.status!=='reserved'||ownOperation(s,r.operationId)||!time(r.startedAt,now))continue;
  const post=Object.values(s.planetaryWar?.sectors||{}).flatMap(x=>rows(x.posts)).find(p=>p.reservationId===r.id);
  items.push({...base(r.id,theaterId,'reservation',r.startedAt),lastAt:now,timeKind:'as-of',category:'commitment',title:post?'Boundary post tissue assigned':r.siteId?'Garrison tissue assigned':'Field tissue reserved',sourceLabel:'Own exclusive tissue reservation',sourceReceiptId:r.id,targetTheaterId:r.targetTheaterId,provenance:'native-reservation-account',causeKnown:false,assignedKg:(quantity(r.assaultKg)??0)+(quantity(r.infiltrationKg)??0)+(quantity(r.defenseKg)??0),lostKg:quantity(r.lostKg),fuelSpentKg:quantity(r.fuelSpentKg),status:r.status,context:context(theaterId)});
 }
 for(const sh of rows(m.shipments)){
  if(sh.kind!=='tissue'||![sh.fromId,sh.toId].includes(theaterId)||!time(sh.startedAt,now))continue;
  const travelling=sh.status==='travelling',at=travelling?now:sh.endedAt;if(!time(at,now))continue;
  items.push({...base(sh.id,theaterId,'shipment',sh.startedAt),lastAt:at,timeKind:travelling?'as-of':'completed',category:'commitment',title:travelling?'Working tissue in transit':'Tissue shipment ended',sourceLabel:'Own paid tissue shipment',sourceReceiptId:sh.id,sourceTheaterId:sh.fromId,targetTheaterId:sh.returning?sh.fromId:sh.toId,provenance:'native-shipment-account',causeKnown:false,assignedKg:sumRoles(sh.roles),cargoLostKg:quantity(sh.lostKg),status:sh.status,active:travelling,context:context(theaterId,'shipment',sh.id)});
 }
 // Completed changes sort by their actual occurrence. Ongoing owner accounts
 // are explicitly dated snapshots, not newly completed events every render.
 items.sort((a,b)=>Number(a.timeKind==='as-of')-Number(b.timeKind==='as-of')||b.lastAt-a.lastAt||b.firstAt-a.firstAt||a.id.localeCompare(b.id));
 const cap=Number.isInteger(limit)?Math.max(1,Math.min(24,limit)):8;
 const shown=items.slice(0,cap),roles=current?.roles||node.roles;
 return {theaterId,asOf:now,items:shown,retainedCount:items.length,hasJournal:!!m.localReceipts,recordingSince:m.localReceipts?.startedAt??null,coverage:'Partial retained history, not a lifetime loss reconciliation.',current:{fuelKg:quantity(current?.fuelKg??node.fuelKg),operatingFactor:quantity(current?.operatingFactor??node.operatingFactor),missingRoles:['feeding','freight','synapse'].filter(k=>!(roles?.[k]>0)),sourceAccess:current?.harvestAccess?{ok:current.harvestAccess.ok===true,reason:current.harvestAccess.reason||'',securedAreaKm2:quantity(current.harvestAccess.securedAreaKm2),allowedHarvestAreaKm2:quantity(current.harvestAccess.allowedHarvestAreaKm2)}:null}};
}
