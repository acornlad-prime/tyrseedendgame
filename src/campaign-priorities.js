/** Read-only summaries of already projected commitments. No new events, clocks,
 * quotes or private-state fallback: a navigation pointer never performs work. */
const rows = value => Array.isArray(value) ? value : [];
const n = value => Number.isFinite(value) ? value.toLocaleString('en-US',{maximumFractionDigits:0}) : 'unreported';
const current = r => r?.discovered === true && r.information?.current !== false && !['unknown','stale'].includes(r.information?.status);
export function transportPriorities(view = {}) {
 const transport=view.regionalTransport, regions=rows(view.planetaryScale?.regions);
 if (!transport || !regions.length) return [];
 const known=new Map(regions.filter(current).map(r=>[r.id,r])), region=id=>known.get(id), travelling=new Map();
 for(const v of rows(transport.voyages)){if(!travelling.has(v.orderId))travelling.set(v.orderId,[]);travelling.get(v.orderId).push(v);}
 const rank=o=>o.status==='blocked'||(travelling.get(o.id)||[]).some(v=>v.reason)?110:o.status==='completed'?20:85;
 // Bound rendered summaries even when a long campaign retains thousands of orders.
 return rows(transport.orders).filter(o=>o.kind==='evacuate' && (o.status!=='cancelled' || travelling.has(o.id)) && region(o.fromId) && region(o.toId)).sort((a,b)=>rank(b)-rank(a)||a.id.localeCompare(b.id)).slice(0,3).map(o=>{
  const voyages=travelling.get(o.id)||[], aboard=voyages.reduce((total,v)=>total+(v.people||0),0);
  const blocked=(o.status==='blocked' ? o.reason || 'The departure is interrupted.' : '') || voyages.find(v=>v.reason)?.reason;
  const detail=o.status==='cancelled' ? `No new departures. ${blocked || 'The existing manifest is still in passage.'}` : blocked || o.reason;
  return {id:`transport:${o.id}`,system:'transport',title:`${region(o.fromId).name} → ${region(o.toId).name}`,detail:`${n(o.delivered)} / ${n(o.amount)} people arrived across ${n(o.trips)} arrivals. ${n(aboard)} still aboard.${o.lostPeople?` ${n(o.lostPeople)} lives lost.`:''} ${detail || (o.status==='completed'?'The transport goal is complete; receiving homes still need supplies.':o.status==='loading'?'Loading is underway; people are not counted as arrived.':o.status==='travelling'?'The paid convoy is in passage.':'Review the fleet, departure supplies and receiving housing.')}`,status:blocked?'blocked':o.status==='completed'?'complete':'working',priority:blocked?110:o.status==='completed'?20:85,regionId:o.fromId,siteId:null};
 }).sort((a,b)=>b.priority-a.priority || a.id.localeCompare(b.id));
}
export function arrivalPriority(view = {}) {
 const late=view.presentation ? view.presentation.late : view.late, ark=late?.ark;
 if (!ark?.voyage || !ark.arrivalReason || ark.voyage.progress < ark.voyage.duration) return null;
 const mother=/Mother|lineage shore/.test(ark.arrivalReason);
 return {id:'arrival:ark',system:mother?'mother':'arrival',title:`Arrival waiting: ${ark.destination || 'the destination'}`,detail:`Passage is complete, but landing is blocked. ${ark.arrivalReason}${mother?' Mother controls this shore independently. Review a peaceful berth or a lineage compact in Horizons; neither is automatic. You can also review returning to the departure port in Horizons.':' Review the current landing requirements or review returning to the departure port in Horizons.'}`,status:'blocked',priority:115,siteId:null};
}
export function campaignPriorities(s,view = {}) {
 const result=transportPriorities(view).filter(r=>r.status!=='complete').map(r=>r.status==='working'&&s.paused?{...r,status:'paused'}:r);
 if (!result.length && view.planetaryProgression?.selectedProgramme==='migration') {
  const option=rows(view.regionalTransport?.routeOptions).find(o=>o.payload?.kind==='evacuate' && o.quote?.ok && rows(view.planetaryScale?.regions).some(r=>r.id===o.payload.fromId&&current(r)) && rows(view.planetaryScale?.regions).some(r=>r.id===o.payload.toId&&current(r)));
  if(option)result.push({id:'transport:ready',system:'transport',title:'A funded evacuation can be assigned',detail:`The current quote can carry ${n(option.quote.people)} people on the next departure. Review supplies, receiving housing and protection before committing the route.`,status:'ready',priority:84,regionId:option.payload.fromId,siteId:null});
 }
 const arrival=arrivalPriority(view);if(arrival)result.push(arrival);
 for(const o of view.engagement?.visible?rows(view.engagement.operations):[]) {
  if (!o.awaitingDecision && !o.reason) continue;
  result.push({id:`engagement:${o.id}`,system:'engagement',title:o.title,detail:o.reason || 'Your decision is needed. Review the quoted costs and commitments; time will not answer for you.',status:o.awaitingDecision?'ready':'blocked',priority:o.awaitingDecision?105:88,siteId:null});
 }
 if ((s.campaign?.act||1)>=2 && view.objective?.title && (view.devouringCampaign?.selected||view.planetaryScale?.available)) result.push({id:'objective:current',system:view.devouringCampaign?.selected?'predatory':'objective',title:view.objective.title,detail:view.objective.description,status:'objective',priority:75,siteId:null});
 return result;
}
