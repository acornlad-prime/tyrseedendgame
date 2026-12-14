import {CREATURE_V078_HORROR_PASSAGES as CREATURE_HORROR_PASSAGES} from './creature-horror-v078-content.js';
import {awakeningComponentReadiness} from './planetary-awakening-anatomy.js';
import {planetaryTheaterDefinition} from './planetary-theater-content.js';
const rows=x=>Array.isArray(x)?x:[],n=x=>Number.isFinite(x)?Math.max(0,x):0;
const dated=(s,t)=>Number.isFinite(t)&&t>=0&&t<=s.elapsed;
const place=id=>planetaryTheaterDefinition(id)?.name||'Recorded body';
const hash=text=>[...text].reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,0);
/** Read-only evidence projection. State is already validated by its native owner.
 * No clocks mint events, no distant sensations, no pooled-material ancestry.
 * Exported candidates let QA exercise every contract separately from display caps. */
export function creatureHorrorCandidates(s,{api={}}={}){
 const out=[],add=(trigger,key,time,location,proof,{current=true,priority=1}={})=>out.push({trigger,key,time,place:location,proof,current,priority});
 const m=s.planetaryAwakening;
 let graph;
 for(const r of rows(m?.stages))for(const c of rows(r.components)){
  if(!(n(c.livingKg)>0)||!dated(s,c.startedAt))continue;
  const pool=m.pools?.[c.theaterId],receipt=rows(pool?.receipts).find(x=>x.purpose===`planetary-awakening:${r.id}`&&x.at===c.startedAt&&x.theaterId===c.theaterId);
  if(!receipt)continue;
  const ready=awakeningComponentReadiness(s,c),key=`${r.id}:${c.theaterId}`,location=place(c.theaterId),proof={sourceSystem:'planetary-awakening',sourceId:key,receiptId:receipt.id,observedAt:c.startedAt};
  const put=(trigger,priority=2)=>add(trigger,key,c.startedAt,location,proof,{priority});
  if(['cortex','senses','predation','circulation'].includes(r.id)&&ready.mature)put(r.id);
  if(!ready.mature)put('developing');
  if(n(c.pendingRepair?.livingKg)>0&&dated(s,c.pendingRepair.startedAt)&&rows(pool.receipts).some(x=>x.id===c.pendingRepair.receiptId&&x.at===c.pendingRepair.startedAt&&x.purpose===`planetary-awakening:${r.id}`))add('repair',key,c.pendingRepair.startedAt,location,{...proof,receiptId:c.pendingRepair.receiptId,observedAt:c.pendingRepair.startedAt},{priority:4});
  // Missing mass from deployment or reclamation is not damage.
  if(n(pool.lostKg)>0&&n(c.livingKg)<n(c.targetKg)&&r.mode!=='reclaim'&&!rows(m.hunt?.sorties).some(x=>!['returned','lost'].includes(x.status)&&rows(x.loans).some(l=>l.theaterId===c.theaterId)))put('damaged',5);
  if(n(c.scaffoldDamagedKg)>0)put('scaffold',5);
  if(r.mode==='local')put('local',3);
  if(r.mode==='reclaim')put('reclaim',3);
  if(pool.fuelKg===0)put('starving',6);
  if(r.id==='cortex'&&ready.mature){
   graph??=api.planetaryCognitionComponents?.(s);
   // Unknown connectivity is not evidence of disconnection either.
   if(graph?.homeComponentId&&graph.byHolder?.[c.theaterId]&&graph.byHolder[c.theaterId]!==graph.homeComponentId)put('disconnected',5);
  }
 }
 for(const [id,node] of Object.entries(s.planetarySubstrate?.nodes||{}))for(const o of rows(node.orders)){
  const fixed=rows(node.fixedScaffolds).find(f=>f.orderId===o.id&&n(f.preparedKg)>0);
  if(o.kind==='reconfigure'&&o.status==='completed'&&dated(s,o.completedAt)&&fixed)add('anchor',o.id,o.completedAt,place(node.theaterId||id),{sourceSystem:'planetary-substrate',sourceId:id,receiptId:o.id,observedAt:o.completedAt},{current:false});
 }
 for(const e of rows(s.planetaryLunar?.expeditions)){
  if(!dated(s,e.departedAt)||!(n(e.initialHullOrganicKg)>0))continue;
  const proof={sourceSystem:'planetary-lunar',sourceId:e.id,observedAt:e.departedAt};
  if(e.status==='travelling'&&e.arrivedAt===null)add('departure',e.id,e.departedAt,'Earth–Moon transit',proof,{priority:4});
  if(e.status==='arrived'&&dated(s,e.arrivedAt)&&e.arrivedAt>=e.departedAt&&rows(s.planetaryLunar.assets).some(a=>a.sourceExpeditionId===e.id&&a.kind==='landing'&&a.completedAt===e.arrivedAt))add('arrival',e.id,e.arrivedAt,'Moon',{...proof,observedAt:e.arrivedAt},{current:false,priority:3});
 }
 for(const r of rows(m?.hunt?.sorties))if(r.status==='returned'&&dated(s,r.endedAt)&&dated(s,r.startedAt)&&r.endedAt>=r.startedAt&&rows(r.loans).some(l=>n(l.returnedKg)>0))add('returned',r.id,r.endedAt,'Earth',{sourceSystem:'planetary-awakening-hunt',sourceId:r.id,observedAt:r.endedAt},{current:false,priority:3});
 for(const r of [...rows(s.lifeAccount?.receipts),...rows(s.lifeAccount?.sourceRanges)]){
  const at=r.at??r.lastAt;if(!dated(s,at)||!n(r.people)||!r.sourceId||!r.sourceSystem)continue;
  const trigger=r.outcome==='consumed'?'consumed':r.outcome==='unified-living'?'incorporated':null;
  if(trigger)add(trigger,`${r.sourceSystem}:${r.sourceId}:${r.eventId||r.endCursor}`,at,place(r.siteId||r.domainId),{sourceSystem:r.sourceSystem,sourceId:r.sourceId,eventId:r.eventId,observedAt:at},{current:false});
 }
 for(const l of rows(s.planetaryMetabolism?.links))if(n(l.lostKg)>0&&dated(s,l.createdAt))add('artery',l.id,l.createdAt,`${place(l.fromId)} / ${place(l.toId)}`,{sourceSystem:'planetary-metabolism',sourceId:l.id,observedAt:l.createdAt},{current:false,priority:3});
 for(const [id,node] of Object.entries(s.planetaryMetabolism?.nodes||{}))if(dated(s,s.planetaryMetabolism.lastTickAt)&&node.fuelKg===0&&Number.isFinite(node.operatingFactor)&&node.operatingFactor<1&&Object.values(node.roles||{}).some(x=>n(x)>0))add('fieldHunger',id,dated(s,s.planetaryMetabolism.lastTickAt)?s.planetaryMetabolism.lastTickAt:0,place(id),{sourceSystem:'planetary-metabolism',sourceId:id,observedAt:s.planetaryMetabolism.lastTickAt},{priority:6});
 return out;
}
export function creatureHorrorNarrative(s,{api={},limit=3}={}){
 const max=Number.isFinite(limit)?Math.max(0,Math.min(3,Math.floor(limit))):3;
 const sorted=creatureHorrorCandidates(s,{api}).sort((a,b)=>b.priority-a.priority||b.time-a.time||a.key.localeCompare(b.key)||a.trigger.localeCompare(b.trigger));
 const used=new Set(),families=new Set(),selected=[],result=[];
 const family=r=>['starving','fieldHunger'].includes(r.trigger)?'hunger':r.trigger;
 const take=r=>{if(r&&selected.length<max&&!used.has(r.key)){selected.push(r);used.add(r.key);families.add(family(r));}};
 // Keep the highest-priority live condition, but do not let persistent shortages
 // occupy every slot. Reserve the next available slot for a distinct nonurgent
 // development/history condition, choosing its newest actual source timestamp.
 take(sorted[0]);
 take(sorted.filter(r=>r.priority<4&&!used.has(r.key)&&!families.has(family(r))).sort((a,b)=>b.time-a.time||b.priority-a.priority||a.key.localeCompare(b.key)||a.trigger.localeCompare(b.trigger))[0]);
 // Then prefer another condition, before falling back to repeated conditions
 // at different sources. No timer rotation and no invented event dates.
 for(const r of sorted)if(!families.has(family(r)))take(r);
 for(const r of sorted)take(r);
 for(const r of selected){
  const variants=CREATURE_HORROR_PASSAGES.filter(p=>p.trigger===r.trigger),passage=variants[hash(r.key)%variants.length];
  // Replace presentation, preserving source-key identities and native evidence.
  // One coherent scene per record; archived continuations are not appended.
  result.push({id:`${passage.id}:${r.key}`,passageId:passage.id,passageIds:[passage.id],contentId:passage.contentId,trigger:r.trigger,title:passage.title,body:`${r.place}. ${passage.body}`,time:r.time,place:r.place,channel:'body-record',kind:'body',causal:true,current:r.current,historical:!r.current,
   evidence:`${r.current?'Current anatomical condition; date identifies its source, not a newly observed event.':'Retrospective account of the recorded outcome.'} ${r.proof.sourceSystem}: ${r.proof.sourceId}${r.proof.receiptId?`; receipt ${r.proof.receiptId}`:''}. No new material, population, knowledge or identity is created by this passage.`,sourceRefs:[r.proof]});
 }
 return result;
}
