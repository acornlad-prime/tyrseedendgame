/** Presentation-only observations of paid births, completed anatomy and journeys.
 * No timer here creates damage, consent, a new person or completed travel. */
import { vesselUpkeep } from './fleet-state.js';

export const LIFE_STORY_BREATH = 75;
const at = (s,id) => s.sites.find(x=>x.id===id);
const finite = (n,max=1e12) => typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=max;
export const createStoryRhythm = () => ({quietUntil:0,milestones:[],passages:[]});
function actualMilestones(s) {
 return [
  ...(s.descendants?.records||[]).map(r=>({id:`birth:${r.id}`,kind:'birth',sourceId:r.id,siteId:r.siteId,time:r.bornAt})),
  ...(s.lifeBody?.jobs||[]).filter(j=>j.status==='completed'&&!j.remove).map(j=>({id:`body:${j.id}`,kind:'body',sourceId:j.id,siteId:j.siteId,time:j.finishedAt})),
 ].filter(x=>finite(x.time,s.elapsed)&&at(s,x.siteId)).sort((a,b)=>a.time-b.time||a.id.localeCompare(b.id));
}
export function storyQuietUntil(s) {return Math.max(s.lifeStory?.rhythm?.quietUntil||0,...actualMilestones(s).map(x=>x.time+LIFE_STORY_BREATH));}
export function observeStoryRhythm(s) {
 const r=s.lifeStory.rhythm;
 // Only recent, real milestones extend the quiet window. Bounded history cannot
 // cause an old milestone to fire again after it has fallen out of the list.
 const recent=actualMilestones(s).filter(x=>x.time+LIFE_STORY_BREATH>s.elapsed).slice(-128);
 for(const row of recent)if(!r.milestones.some(x=>x.id===row.id))r.milestones.push(row);
 r.milestones.sort((a,b)=>a.time-b.time||a.id.localeCompare(b.id));r.milestones=r.milestones.slice(-128);
 for(const row of recent)r.quietUntil=Math.max(r.quietUntil,row.time+LIFE_STORY_BREATH);
 // One nonmodal report for each real outbound passage, keyed by its ordinary
 // departure receipt. Return trips and completed voyages do not invent news.
 for(const vessel of s.fleet?.vessels||[]) {
  const trip=vessel.body?.voyage;
  if(vessel.controllerId!=='player'||!vessel.body.built||!trip||trip.from===trip.to||trip.progress<trip.duration/2||trip.progress>=trip.duration)continue;
  const departure=(s.fleet.history||[]).findLast(h=>h.kind==='departed'&&h.vesselId===vessel.id);
  if(!departure||departure.siteId!==trip.from||departure.targetId!==trip.to||r.passages.some(x=>x.departureId===departure.id))continue;
  const row={id:`midway:${departure.id}`,departureId:departure.id,vesselId:vessel.id,sourceId:trip.from,targetId:trip.to,startedAt:departure.time,time:s.elapsed,duration:trip.duration,progress:trip.progress,readAt:null};
  // Keep the most recent report for each stable vessel, including lost vessels.
  r.passages=r.passages.filter(x=>x.vesselId!==vessel.id);r.passages.push(row);
 }
}
export function storyRhythmView(s) {
 const r=s.lifeStory.rhythm;
 return {quietUntil:r.quietUntil,quiet:Math.max(0,r.quietUntil-s.elapsed),milestones:r.milestones.slice(-8).reverse().map(row=>{
  const birth=row.kind==='birth'?(s.descendants?.records||[]).find(x=>x.id===row.sourceId):null;
  const person=birth&&(s.campaign?.daughters||[]).find(x=>x.id===birth.daughterId);
  return {...row,title:row.kind==='birth'?`${person?.name||'A daughter'} has her own beginning`:'A changed body needs a moment',body:row.kind==='birth'?`A paid birth was recorded at ${at(s,row.siteId)?.name||row.siteId}. Her own body, inheritance and choices continue from here.`:`The funded body arrangement completed at ${at(s,row.siteId)?.name||row.siteId}. Ordinary correspondence waits briefly while you take it in; every existing conversation remains accessible.`};
 }),passages:r.passages.map(row=>{
  const vessel=(s.fleet?.vessels||[]).find(v=>v.id===row.vesselId),trip=vessel?.body?.voyage;
  const same=trip&&trip.from===row.sourceId&&trip.to===row.targetId&&(s.fleet.history||[]).findLast(h=>h.kind==='departed'&&h.vesselId===row.vesselId)?.id===row.departureId;
  const remaining=same?Math.max(0,trip.duration-trip.progress):0,upkeep=same?vesselUpkeep(s,vessel.id):0,reserve=vessel?.body?.biomass||0;
  const livingReport=same?`The vessel currently carries ${Math.floor(reserve).toLocaleString('en-US')} biomass and ${Math.floor(vessel.body.passengers).toLocaleString('en-US')} passengers. At current upkeep, the remaining passage needs about ${Math.ceil(remaining*upkeep)} biomass. ${reserve>=remaining*upkeep?'That reserve covers passage upkeep; landing and new work still need their own material.':'The current reserve does not cover remaining upkeep. Review the actual vessel and route.'}`:vessel?.lostAt!=null?'The vessel was subsequently lost. The earlier halfway report does not claim arrival or surviving passengers.':`The retained report does not claim arrival. ${vessel?.body?.location?`The vessel’s current recorded location is ${at(s,vessel.body.location)?.name||vessel.body.location}.`:''}`;
  return {...row,title:`Halfway toward ${at(s,row.targetId)?.name||row.targetId}`,body:`${row.vesselId} sent one midway report on its paid passage from ${at(s,row.sourceId)?.name||row.sourceId} toward ${at(s,row.targetId)?.name||row.targetId}. ${livingReport}`};
 }).sort((a,b)=>b.time-a.time)};
}
export function restoreStoryRhythm(raw,s,fail) {
 const plain=x=>x&&typeof x==='object'&&!Array.isArray(x)&&[Object.prototype,null].includes(Object.getPrototypeOf(x));
 const shape=(x,keys)=>{if(!plain(x)||Object.keys(x).length!==keys.length||keys.some(k=>!Object.hasOwn(x,k)))fail();};
 shape(raw,['quietUntil','milestones','passages']);
 if(!finite(raw.quietUntil,s.elapsed+LIFE_STORY_BREATH)||!Array.isArray(raw.milestones)||raw.milestones.length>128||!Array.isArray(raw.passages)||raw.passages.length>512)fail();
 const actual=actualMilestones(s),ids=new Set();let last=0;
 for(const row of raw.milestones) {
  shape(row,['id','kind','sourceId','siteId','time']);
  const evidence=actual.find(x=>x.id===row.id);
  if(!evidence||ids.has(row.id)||Object.keys(evidence).some(k=>evidence[k]!==row[k])||row.time<last)fail();
  ids.add(row.id);last=row.time;
 }
 if(raw.quietUntil!==Math.max(0,...raw.milestones.map(x=>x.time+LIFE_STORY_BREATH)))fail();
 const vessels=new Set(),departures=new Set();
 for(const row of raw.passages) {
  shape(row,['id','departureId','vesselId','sourceId','targetId','startedAt','time','duration','progress','readAt']);
  const v=(s.fleet?.vessels||[]).find(v=>v.id===row.vesselId),departure=(s.fleet?.history||[]).find(h=>h.id===row.departureId);
  if(!v||vessels.has(row.vesselId)||departures.has(row.departureId)||!/^fleet-event-[1-9]\d*$/.test(row.departureId)||Number(row.departureId.slice(12))>s.fleet.serial||row.id!==`midway:${row.departureId}`||!at(s,row.sourceId)||!at(s,row.targetId)||row.sourceId===row.targetId||!at(s,row.sourceId).neighbors.includes(row.targetId))fail();
  const duration=at(s,row.sourceId).act===5||at(s,row.targetId).act===5?240:90;
  if(row.duration!==duration||!finite(row.startedAt,s.elapsed)||!finite(row.time,s.elapsed)||row.time<row.startedAt+duration/2||!finite(row.progress,duration)||row.progress<duration/2||row.progress>=duration||Math.abs(row.time-row.startedAt-row.progress)>1||row.readAt!==null&&(!finite(row.readAt,s.elapsed)||row.readAt<row.time))fail();
  if(departure&&(departure.kind!=='departed'||departure.vesselId!==row.vesselId||departure.siteId!==row.sourceId||departure.targetId!==row.targetId||departure.time!==row.startedAt))fail();
  vessels.add(row.vesselId);departures.add(row.departureId);
 }
 return structuredClone(raw);
}
