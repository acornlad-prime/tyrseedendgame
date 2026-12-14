import { regionalCampaignScale } from './region-scale.js';
import { earthRoute } from './earth-setting.js';
import { livingConflictLinkReason } from './living-conflict-links.js';

// These are the represented, conventional shore facilities in the 2040 atlas.
// A name on this list grants no vessel, cargo, access or functioning industry.
export const HUMAN_PORT_SITES = Object.freeze(['city','coast','floodplain','archipelago','saltfront','southern','icevault','meridian','orbital']);
const at=(s,id)=>s.sites?.find(t=>t.id===(id?.id||id));
export const humanTransportSupported=(s,site,ownerId)=>!!site&&site.owner===ownerId&&!site.owned&&site.administration!=='rule'&&!site.ruined&&site.industry>0&&(site.act||1)<=(s.campaign?.act||1)&&!!s.campaign?.factions?.[ownerId];
export function humanTransportQuote(s,{sourceId,targetId,actorId,receivingActorId,load=0,passengers=0,hinterland=false,transportTier='district',scaleMultiplier=null}={}) {
 const source=at(s,sourceId),target=at(s,targetId),route=earthRoute(source,target);
 let reason='';
 if(!source||!target||source.id===target.id&&!hinterland||source.id!==target.id&&(!source.neighbors?.includes(target.id)||!target.neighbors?.includes(source.id))||source.act===5||target.act===5)reason='Conventional transport needs a real reciprocal Earth route.';
 else if(!humanTransportSupported(s,source,actorId)||!humanTransportSupported(s,target,receivingActorId))reason='Both ends need functioning facilities under the named human authorities.';
 else if(target.owner!==actorId&&!s.campaign.factions[actorId].knownSites?.includes(target.id))reason='The contributing authority has no received knowledge of this destination.';
 else if(livingConflictLinkReason(s,source.id,target.id))reason=livingConflictLinkReason(s,source.id,target.id);
 else if(route.kind==='long-distance'&&(!HUMAN_PORT_SITES.includes(source.id)||!HUMAN_PORT_SITES.includes(target.id)))reason='This distant corridor needs two actual supported ports; an atlas link alone is not a ship route.';
 const multiplier=scaleMultiplier??(transportTier==='regional'?Math.min(100,regionalCampaignScale(s,source).multiplier,regionalCampaignScale(s,target).multiplier):1);
 if(!['district','regional'].includes(transportTier)||!Number.isSafeInteger(multiplier)||multiplier<1||multiplier>100||transportTier==='district'&&multiplier!==1)reason ||= 'Choose a supported paid conventional charter tier.';
 const sea=route.kind==='long-distance',industry=Math.max(0,Math.min(source?.industry||0,target?.industry||0));
 const capacity=Math.min(1200,Math.floor(industry*50))*multiplier,passengerCapacity=Math.min(100000,Math.floor(industry*2500))*multiplier;
 const duration=Math.ceil((sea?45:30)*route.durationFactor)+30*Math.ceil(Math.log2(multiplier)),cost=Math.ceil(((sea?50:20)+(passengers?70:0)+route.durationFactor*10)*multiplier+Math.max(0,load)*.08);
 const sameEdge=j=>[j.sourceId,j.targetId].sort().join(':')===[sourceId,targetId].sort().join(':');
 const heldOperations=(s.forces?.operations||[]).filter(o=>o.conventionalTransport&&sameEdge(o)&&(['moving','fighting','holding'].includes(o.status)||(o.groupIds||[]).some(id=>{const g=s.forces.groups.find(g=>g.id===id),v=g?.location;return !g?.operationId&&v?.kind==='travel'&&v.to===o.sourceId&&[o.sourceId,o.targetId].includes(v.from);})));
 const heldShipments=(s.humanCoalitionLogistics?.shipments||[]).filter(j=>['travelling','returning','stranded'].includes(j.status)&&sameEdge(j));
 const reserved=heldOperations.reduce((n,o)=>n+o.conventionalTransport.load/Math.max(1,capacity),0)+heldShipments.reduce((n,j)=>n+(j.initialCargo/Math.max(1,capacity))+(j.passengers/Math.max(1,passengerCapacity)),0);
 if(reserved+load/Math.max(1,capacity)+passengers/Math.max(1,passengerCapacity)>1+1e-9)reason ||= 'The route’s finite conventional transport capacity is already committed.';
 if(!Number.isFinite(load)||load<0||!Number.isSafeInteger(passengers)||passengers<0||load>capacity||passengers>passengerCapacity||load&&passengers)reason ||= 'The manifest exceeds this paid charter’s finite capacity.';
 return {ok:!reason,reason,transportTier,scaleMultiplier:multiplier,mode:sea?'sea':'land',sourceId,targetId,distanceKm:route.distanceKm,duration,cost,capacity,passengerCapacity,load,passengers};
}
export function humanTransportReceipt(s,options){const q=humanTransportQuote(s,options);return q.ok?{transportTier:q.transportTier,scaleMultiplier:q.scaleMultiplier,mode:q.mode,sourceId:q.sourceId,targetId:q.targetId,distanceKm:q.distanceKm,duration:q.duration,cost:q.cost,capacity:q.capacity,passengerCapacity:q.passengerCapacity,load:q.load,passengers:q.passengers}:null;}
