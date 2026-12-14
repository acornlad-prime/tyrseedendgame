import {settlementCohortAccounted,settlementRegionalCapturedPeople} from './settlement-identity.js';
// Read-only joins of native receipts. A landing is evidence, never a population
// grant. Missing, ambiguous or trimmed provenance fails closed.
const rows=x=>Array.isArray(x)?x:[];
const detailOf=h=>{try{return JSON.parse(h.detail);}catch{return null;}};
const unique=xs=>new Set(xs.map(x=>x.id)).size===xs.length;
export function migrationLandingCohorts(s){
 const cohorts=rows(s.settlements?.cohorts),receipts=rows(s.regionalTransport?.passengerReceipts),history=rows(s.fleet?.history);
 if(!unique(cohorts)||!unique(receipts)||!unique(history))return [];
 const events=new Map(history.map(h=>[h.id,h])),eligible=[];
 for(const c of cohorts){
  const site=s.sites.find(t=>t.id===c.siteId),r=receipts.find(r=>r.id===c.regionalArrivalId);
  if(c.location!=='site'||c.consent!=='voluntary'||!site||site.act!==5||!r||!r.consentReceiptId||c.regionalPortId!==r.toId.slice(5)||c.originId!==c.regionalPortId)continue;
  const order=rows(s.regionalTransport?.orders).find(o=>o.id===r.orderId),consent=rows(s.planetaryCivilization?.migrationReceipts).find(x=>x.receiptId===r.consentReceiptId);
  const agreement=rows(s.planetaryCivilization?.agreements).find(a=>a.id===consent?.agreementId),transfer=rows(s.planetaryScale?.transfers).find(t=>t.id===`${r.id}:arrival`);
  if(!order||order.kind!=='evacuate'||order.fromId!==r.fromId||order.toId!==r.toId||!r.toId.startsWith('site:')||!consent||r.consentReceiptId!==`${r.id}:consent`||consent.count<r.count||agreement?.kind!=='evacuation'||agreement.regionId!==r.fromId||!transfer||transfer.regionId!==r.toId||transfer.delta!==r.count||transfer.at!==r.arrivedAt)continue;
  const linked=cohorts.filter(x=>x.regionalArrivalId===r.id);
  if(r.count!==r.remainingPeople+r.arkBoardedPeople+r.regionalDepartedPeople+(s.regionalTransport?.planetaryCaptures?.[r.toId]?.receipts?.[r.id]||0)||linked.reduce((n,x)=>n+settlementCohortAccounted(x),0)+settlementRegionalCapturedPeople(s,{regionalArrivalId:r.id})!==r.arkBoardedPeople||receipts.filter(x=>x.orderId===r.orderId).reduce((n,x)=>n+x.count,0)>order.delivered)continue;
  const matches=[];
  for(const landing of history){
   if(landing.kind!=='landed-passengers'||landing.actorId!=='player'||landing.vesselId!==c.vesselId||landing.siteId!==site.id||landing.targetId!==site.id||landing.time!==c.settledAt||typeof landing.detail!=='string')continue;
   let detail;try{detail=JSON.parse(landing.detail);}catch{continue;}
   if(!Array.isArray(detail.cohortIds)||new Set(detail.cohortIds).size!==detail.cohortIds.length||!detail.cohortIds.includes(c.id))continue;
   const departure=events.get(detail.departureEventId),arrival=events.get(detail.arrivalEventId);
   if(!departure||!arrival||departure.kind!=='departed'||arrival.kind!=='arrived'||departure.actorId!=='player'||arrival.actorId!=='player'||departure.vesselId!==c.vesselId||arrival.vesselId!==c.vesselId||departure.targetId!==site.id||arrival.siteId!==site.id||arrival.targetId!==site.id||departure.time<c.embarkedAt||c.embarkedAt<r.arrivedAt||arrival.time<=departure.time||landing.time<arrival.time)continue;
   const di=history.indexOf(departure),ai=history.indexOf(arrival),li=history.indexOf(landing);
   if(!(di<ai&&ai<li)||history.slice(di+1,li).some(h=>h.vesselId===c.vesselId&&h.kind==='departed'))continue;
   const present=cohorts.filter(x=>detail.cohortIds.includes(x.id)&&x.location==='site'&&x.siteId===site.id&&x.settledAt===landing.time);
   if(present.reduce((n,x)=>n+x.count,0)>landing.amount)continue;
   // Follow an unbroken native itinerary from the exact regional launch
   // port. Intermediate berths do not grant residence or teleport a manifest.
   const legs=[];let cursor=departure,valid=true,traceCohortId=c.id;
   while(cursor.siteId!==c.regionalPortId){
    legs.unshift(cursor.id);let index=history.indexOf(cursor),vesselId=cursor.vesselId,previous;
    while(true){
     previous=[...history.slice(0,index)].reverse().find(h=>h.vesselId===vesselId&&['arrived','departed','landed-passengers','lost'].includes(h.kind)||h.kind==='transfer'&&h.detail===traceCohortId&&(h.vesselId===vesselId||h.targetId===vesselId)||h.kind==='reembarked-passengers'&&h.vesselId===vesselId&&detailOf(h)?.cohortId===traceCohortId);
     if(previous?.kind!=='transfer')break;
     if(previous.targetId!==vesselId||previous.actorId!=='player'||previous.siteId!==cursor.siteId||previous.amount<settlementCohortAccounted(c)||previous.time<c.embarkedAt){valid=false;break;}
     legs.unshift(previous.id);vesselId=previous.vesselId;index=history.indexOf(previous);
    }
    if(valid&&previous?.kind==='reembarked-passengers'){
     const d=detailOf(previous),landing=events.get(d.landingEventId),ld=detailOf(landing||{}),prior=events.get(ld?.departureEventId),arrived=events.get(ld?.arrivalEventId);
     if(previous.actorId!=='player'||previous.siteId!==cursor.siteId||previous.amount<c.count||!landing||landing.actorId!=='player'||landing.kind!=='landed-passengers'||landing.siteId!==cursor.siteId||!ld?.cohortIds?.includes(d.previousCohortId)||!prior||!arrived||prior.kind!=='departed'||arrived.kind!=='arrived'||prior.actorId!=='player'||arrived.actorId!=='player'||prior.vesselId!==landing.vesselId||arrived.vesselId!==landing.vesselId||prior.targetId!==cursor.siteId||arrived.siteId!==cursor.siteId||prior.time<c.embarkedAt||prior.time>=arrived.time||arrived.time>landing.time||landing.time>previous.time||previous.time>cursor.time){valid=false;break;}
     legs.unshift(arrived.id,landing.id,previous.id);traceCohortId=d.previousCohortId;cursor=prior;continue;
    }
    if(!valid||!previous||previous.kind!=='arrived'||previous.actorId!=='player'||previous.siteId!==cursor.siteId||previous.targetId!==cursor.siteId||previous.time>cursor.time||previous.time<c.embarkedAt){valid=false;break;}
    const prior=[...history.slice(0,history.indexOf(previous))].reverse().find(h=>h.vesselId===vesselId&&['arrived','departed','landed-passengers','lost'].includes(h.kind));
    if(!prior||prior.kind!=='departed'||prior.actorId!=='player'||prior.targetId!==previous.siteId||prior.time>=previous.time||prior.time<c.embarkedAt){valid=false;break;}
    legs.unshift(previous.id);cursor=prior;
   }
   if(!valid||cursor.time<c.embarkedAt)continue;
   matches.push({landingId:landing.id,departureId:cursor.id,arrivalId:arrival.id,...(legs.length?{itinerary:[cursor.id,...legs,arrival.id]}:{})});
  }
  if(matches.length===1)eligible.push({cohortId:c.id,siteId:site.id,count:c.count,settledAt:c.settledAt,receiptId:r.id,...matches[0]});
 }
 return eligible;
}
export function migrationProofKey(c){return JSON.stringify([c.siteId,c.count,c.settledAt,c.receiptId,c.landingId,c.departureId,c.arrivalId,...(c.itinerary||[])]);}
