const rows=x=>Array.isArray(x)?x:[],finite=x=>Number.isFinite(x)&&x>=0;
const actions=new Set(['planetary-metabolism-ship','planetary-metabolism-found','planetary-metabolism-retreat']);
/** Snapshot diagnostics only. No hypothetical arrival credits an existing bank.
 * Full-holder bills already include the primary artery; fallback is separate. */
export function planetaryRoutePreflight(preview,view={}){
 if(!actions.has(preview?.action))return null;
 const q=preview.quote||{},p=preview.payload||{},fromId=q.fromId||p.fromId,link=rows(view.links).find(l=>l.id===(q.linkId||p.linkId)),toId=q.toId||(link?link.fromId===fromId?link.toId:link.fromId:null);
 const source=rows(view.theaters).find(t=>t.id===fromId),destination=rows(view.theaters).find(t=>t.id===toId);
 if(!source)return null;
 const departureFuelKg=finite(q.fuelKg)?q.fuelKg:null,carriedFuelKg=q.kind==='fuel'&&finite(q.amountKg)?q.amountKg:q.kind==='reserve'?0:finite(q.carriedFuelKg)?q.carriedFuelKg:null;
 const fuelDebitKg=departureFuelKg!==null&&carriedFuelKg!==null?departureFuelKg+carriedFuelKg:null,sourceRemainingFuelKg=finite(source.fuelKg)&&fuelDebitKg!==null?Math.max(0,source.fuelKg-fuelDebitKg):null;
 const bill=source.localFuelMaintenance,destBill=destination?.localFuelMaintenance,sourceRate=bill?.fullHolderFuelKgPerSecond,destinationRate=destBill?.fullHolderFuelKgPerSecond;
 const sourceRunwaySeconds=finite(sourceRemainingFuelKg)&&sourceRate>0?sourceRemainingFuelKg/sourceRate:null,destinationRunwaySeconds=finite(destination?.fuelKg)&&destinationRate>0?destination.fuelKg/destinationRate:null,arrivalSeconds=finite(q.duration)?q.duration:null;
 const senderArrivalGapSeconds=sourceRunwaySeconds!==null&&arrivalSeconds!==null?sourceRunwaySeconds-arrivalSeconds:null,arrivalGapSeconds=destinationRunwaySeconds!==null&&arrivalSeconds!==null?destinationRunwaySeconds-arrivalSeconds:null;
 return {fromId,toId,sourceName:source.name||'Sending body',destinationName:destination?.name||rows(view.theaters).find(t=>t.id===toId)?.name||'Receiving body',departureFuelKg,carriedFuelKg,fuelDebitKg,sourceRemainingFuelKg,sourceRate,sourceRunwaySeconds,destinationFuelKg:destination?.fuelKg,destinationRate,destinationRunwaySeconds,arrivalSeconds,arrivalGapSeconds,senderArrivalGapSeconds,primaryArteryRate:bill?.arteryFuelKgPerSecond,fallbackArteryRate:destBill?.conditionalArteryFallbackFuelKgPerSecond,tissueCargo:q.kind==='tissue',sourceOperationalAfter:q.sourceOperationalAfter,estimatedOnly:true};
}
