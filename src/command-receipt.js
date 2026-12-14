import {planetarySectorDefinition} from './planetary-sectors.js';
import {planetaryTheaterDefinition} from './planetary-theater-content.js';
const posts=s=>Object.values(s?.planetaryWar?.sectors||{}).flatMap(m=>Array.isArray(m.posts)?m.posts:[]);
const finite=x=>Number.isFinite(x)&&x>=0;
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const number=value=>escape(Number(value).toLocaleString('en-US',{maximumFractionDigits:3}));
/** Snapshot before the native command; this does not reserve or spend anything. */
export function commandReceiptPostIds(state){return Object.freeze(posts(state).map(post=>post.id));}
/** Immediate authoritative acknowledgment, never a quote or optimistic preview.
 * Capture in the synchronous command turn, before simulation may advance. */
export function captureCommandReceipt(state,action,payload,result,{priorPostIds}={}){
 if(state?.__displayOnly===1||action!=='planetary-sector-post'||result?.ok!==true||result.error||typeof result.postId!=='string'||!payload||!Array.isArray(priorPostIds)||!priorPostIds.every(id=>typeof id==='string')||!finite(state?.elapsed))return null;
 const before=new Set(priorPostIds),created=posts(state).filter(post=>!before.has(post.id));
 if(created.length!==1)return null;
 const post=created[0],reservation=state.planetaryMetabolism?.reservations?.find(r=>r.id===post.reservationId),definition=planetarySectorDefinition(post.theaterId);
 if(post.id!==result.postId||post.theaterId!==payload.theaterId||post.targetSectorId!==payload.sectorId||post.createdAt!==state.elapsed||post.status!=='deploying'||post.arrivedAt!==null||post.endedAt!==null||!definition||!Array.isArray(post.path)||post.path.length<2||post.path[0]!==definition.entry||post.path.at(-1)!==post.targetSectorId||post.pathIndex!==0||post.edgeProgress!==0||post.sectorId!==post.path[0])return null;
 if(!reservation||reservation.operationId!==post.id||reservation.sourceTheaterId!==post.theaterId||reservation.targetTheaterId!==post.theaterId||reservation.status!=='reserved'||reservation.startedAt!==post.createdAt||reservation.lostKg!==0||reservation.fuelSpentKg!==0||reservation.assaultKg!==0||![reservation.defenseKg,reservation.infiltrationKg,reservation.fuelKg,post.initialReserveKg].every(finite)||post.reserveKg!==post.initialReserveKg||post.reserveMetabolizedKg!==0||post.reserveReturnedKg!==0)return null;
 const sectorName=id=>definition.sectors.find(row=>row.id===id)?.name;
 if(!post.path.every(id=>sectorName(id)))return null;
 const paid=Object.freeze({defenseKg:reservation.defenseKg,infiltrationKg:reservation.infiltrationKg,tissueKg:reservation.defenseKg+reservation.infiltrationKg,fuelKg:reservation.fuelKg,reserveKg:post.initialReserveKg});
 return Object.freeze({version:1,action,postId:post.id,reservationId:reservation.id,elapsed:state.elapsed,theaterId:post.theaterId,theaterName:planetaryTheaterDefinition(post.theaterId)?.name||definition.name,sourceSectorId:post.path[0],sourceSectorName:sectorName(post.path[0]),currentSectorId:post.sectorId,currentSectorName:sectorName(post.sectorId),targetSectorId:post.targetSectorId,targetSectorName:sectorName(post.targetSectorId),status:post.status,path:Object.freeze([...post.path]),pathIndex:post.pathIndex,edgeProgress:post.edgeProgress,createdAt:post.createdAt,arrivedAt:post.arrivedAt,paid});
}
export function receiptMarkup(receipt){
 if(receipt?.version!==1||receipt.action!=='planetary-sector-post')return '';
 return `<section id="native-command-receipt" class="panel native-command-receipt" role="status" tabindex="-1" data-native-post-id="${escape(receipt.postId)}" data-native-source-sector-id="${escape(receipt.sourceSectorId)}" data-native-target-sector-id="${escape(receipt.targetSectorId)}"><h3>Order committed</h3><p data-command-report-state>Detailed report is updating.</p><p>${escape(receipt.theaterName)}: ${escape(receipt.sourceSectorName)} → ${escape(receipt.targetSectorName)}.</p><p>Committed from the source: ${number(receipt.paid.tissueKg)} kg boundary tissue, ${number(receipt.paid.fuelKg)} kg fuel and ${number(receipt.paid.reserveKg)} kg carried reserve.</p><p>At commitment: ${escape(receipt.status)} at ${escape(receipt.currentSectorName)}; route segment ${number(receipt.pathIndex+1)} of ${number(receipt.path.length-1)}, ${number(receipt.edgeProgress)} of 60 travel seconds on this segment. Arrival was not complete at commitment.</p><small>Committed at native elapsed ${number(receipt.elapsed)} game seconds. This confirms the committed order, not completed travel.</small><button type="button" class="small-button secondary" data-dismiss-command-receipt>Dismiss receipt</button></section>`;
}
