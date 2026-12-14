import { planetaryTheaterDomainTotals } from './planetary-theaters.js';
import {domainUnificationPopulation,domainUnificationReserved} from './domain-unification.js';
import {nativeNamedHouseholdPopulation} from './named-household-identity.js';
import {hungerIncorporationNativePopulation} from './hunger-incorporation.js';
import {settlementCohortAccounted,settlementRegionalCapturedPeople} from './settlement-identity.js';
/** Aggregate fleets: paid hulls, finite link throughput and conserved manifests. */
export const REGIONAL_HULL={capitalKg:20000,people:10000,cargoKg:100000,buildWorkKg:20000,speedSeconds:120,upkeepKgPerHullSecond:.02};
const cap=1000000000000;
const num=n=>Number.isFinite(n)&&n>=0&&n<=cap;
const material=n=>Number.isFinite(n)&&n>=0&&n<=1e15;
const whole=n=>num(n)&&Number.isSafeInteger(n);
const shape=(o,required,optional=[])=>o&&typeof o==='object'&&!Array.isArray(o)&&required.every(k=>Object.hasOwn(o,k))&&Object.keys(o).every(k=>required.includes(k)||optional.includes(k));
const ok=message=>({ok:true,message});
const bad=message=>({ok:false,message});
export function createRegionalTransport(){return {version:1,serial:0,batches:[],orders:[],voyages:[],arrivals:{},spentKg:0,lostPopulation:0};}
const raidReservation=(s,id)=>(s.swarmRaids?.records||[]).find(r=>r.fleet?.batchId===id&&!r.fleet.released);
const state=s=>s.regionalTransport??(s.regionalTransport=createRegionalTransport());
const region=(s,id,api)=>api.planetaryScaleRegions(s).find(r=>r.id===id);
const bank=(s,id,api)=>api.planetaryScaleBank(s,id);
function withdraw(b,n){b.biomass-=n;b.exportedKg=(b.exportedKg||0)+n;}
function deposit(b,n){b.biomass+=n;b.importedKg=(b.importedKg||0)+n;}
function access(s,id,api,purpose='service'){const r=region(s,id,api);if(!r)return 'Unknown region.';const a=api.planetaryCivilizationAccess?.(s,id,purpose);return a===''||a===true||a?.allowed?'':(typeof a==='string'?a:a?.reason)||'A current regional access agreement is required.';}
export const regionalTransportUnifiedHousingReserved=(s,id)=>(id.startsWith('domain:')?domainUnificationPopulation(s,id)+domainUnificationReserved(s,id.slice(7)):0)+(s.hungerUnification?.tissues||[]).filter(b=>b.regional&&b.status!=='lost'&&`site:${b.siteId}`===id).reduce((n,b)=>n+b.count,0)+(s.hungerUnification?.jobs||[]).filter(j=>j.regional&&j.kind==='unify'&&j.status==='building'&&`site:${j.siteId}`===id).reduce((n,j)=>n+j.count-(j.processed||0),0);
function housingFree(s,id,api,excludeOrderId=null){const t=state(s);return Math.max(0,api.planetaryScaleHousingCapacity(s,id)-(s.swarmRaids?.records||[]).filter(r=>`site:${r.sourceId}`===id).reduce((n,r)=>n+(r.status==='deploying'?r.requested:r.remaining),0)-regionalTransportUnifiedHousingReserved(s,id)-(t.arrivals[id]||0)-t.orders.filter(o=>o.id!==excludeOrderId&&o.toId===id&&o.loading).reduce((n,o)=>n+o.loading.people,0)-t.voyages.filter(v=>v.toId===id&&v.status==='outbound').reduce((n,v)=>n+v.people,0));}
/** Receipts are created only at actual arrival. They never reconstruct legacy
 * identities or confer consent for a later ark journey. Delivered is cumulative;
 * arrivals and receipt.remainingPeople are present receiving occupancy. */
export function regionalPassengerBoarding(s, siteId, count) {
 const t=s.regionalTransport,id=`site:${siteId}`,moving=Math.min(count,t?.arrivals?.[id]||0),parts=[];
 if(!moving)return parts;
 let left=moving;
 for(const r of t.passengerReceipts||[]){if(r.toId!==id||!r.remainingPeople||!left)continue;const n=Math.min(left,r.remainingPeople);r.remainingPeople-=n;r.arkBoardedPeople+=n;parts.push({count:n,regionalArrivalId:r.id});left-=n;}
 if(left)parts.push({count:left,regionalArrivalId:null}); // Unrecorded legacy residents stay unrecorded.
 t.arrivals[id]-=moving;(t.arkDepartures??={})[id]=(t.arkDepartures[id]||0)+moving;
 return parts;
}
function releaseRegionalReceipts(t,id,count){
 let left=count;for(const r of t.passengerReceipts||[]){if(r.toId!==id||!left)continue;const n=Math.min(left,r.remainingPeople);r.remainingPeople-=n;r.regionalDepartedPeople+=n;left-=n;}
}
/** Completed arrivals are census subsets, not permanently reserved travelers.
 * Live loading claims remain protected; no departure or arrival is invented. */
export function regionalTransportCapturableArrivals(s,regionId){
 const t=s.regionalTransport,current=t?.arrivals?.[regionId]||0;if(!whole(current)||!current||!/^site:|^domain:/.test(regionId))return 0;
 const delivered=t.orders.filter(o=>o.kind==='evacuate'&&o.toId===regionId).reduce((n,o)=>n+o.delivered,0),departed=t.orders.filter(o=>o.fromId===regionId).reduce((n,o)=>n+o.departedArrivals,0);
 if(delivered-departed-(t.arkDepartures?.[regionId]||0)-(t.planetaryCaptures?.[regionId]?.count||0)!==current)return 0;
 const loading=t.orders.filter(o=>o.fromId===regionId&&o.loading).reduce((n,o)=>n+o.loading.people,0);
 return Math.max(0,current-loading);
}
/** Called on an atomic geographic capture candidate after its life receipt.
 * Only occupancy/provenance is retired here. The caller alone debits census and
 * receives living custody; capture is neither transit loss nor a food grant. */
export function regionalTransportCaptureArrivals(s,regionId,count,{captureTotal}={}){
 if(!Number.isSafeInteger(count)||count<=0||count>regionalTransportCapturableArrivals(s,regionId))return bad('Capture only completed, unreserved regional arrivals.');
 const site=regionId.startsWith('site:'),id=regionId.slice(site?5:7),sourceSystem=site?'planetary-named':'planetary-remainder',owner=site?s.planetaryTheaters?.namedSites?.[id]:s.planetaryTheaters?.nativeRemainders?.[id],range=s.lifeAccount?.sourceRanges?.find(r=>r.sourceSystem===sourceSystem&&r.sourceId===`${id}.capture`),t=s.regionalTransport;
 const previous=t.planetaryCaptures?.[regionId]?.count||0,cohortCaptured=site?(s.settlements?.planetaryCaptures||[]).filter(d=>d.siteId===id).reduce((n,d)=>n+d.count,0):0;
 if(!range||range.outcome!=='captured-living'||range.people!==captureTotal||range.lastAt!==s.elapsed||owner?.outcomes.capture!==captureTotal||owner.flows.population.capture<previous+cohortCaptured+count)return bad('Record the actual geographic living-capture outcome before retiring regional occupancy.');
 t.planetaryCaptures??={};const d=t.planetaryCaptures[regionId]??={count:0,firstAt:s.elapsed,lastAt:s.elapsed,receipts:{}};let left=count;
 for(const r of t.passengerReceipts||[]){if(r.toId!==regionId||!r.remainingPeople||!left)continue;const n=Math.min(left,r.remainingPeople);r.remainingPeople-=n;d.receipts[r.id]=(d.receipts[r.id]||0)+n;left-=n;}
 d.count+=count;d.lastAt=s.elapsed;t.arrivals[regionId]-=count;return {ok:true,message:'',count};
}
function validateRegionalCaptures(t,s,api,fail){
 if(t.planetaryCaptures===undefined)return;
 if(!t.planetaryCaptures||typeof t.planetaryCaptures!=='object'||Array.isArray(t.planetaryCaptures)||Object.keys(t.planetaryCaptures).length>api.planetaryScaleRegions(s).length)fail();
 for(const [regionId,d]of Object.entries(t.planetaryCaptures)){
  if(!region(s,regionId,api)||!/^site:|^domain:/.test(regionId)||!shape(d,['count','firstAt','lastAt','receipts'])||!whole(d.count)||!d.count||!num(d.firstAt)||!num(d.lastAt)||d.firstAt>d.lastAt||d.lastAt>(s.elapsed||0)||!d.receipts||typeof d.receipts!=='object'||Array.isArray(d.receipts)||Object.keys(d.receipts).length>10000)fail();
  const site=regionId.startsWith('site:'),id=regionId.slice(site?5:7),sourceSystem=site?'planetary-named':'planetary-remainder',owner=site?s.planetaryTheaters?.namedSites?.[id]:s.planetaryTheaters?.nativeRemainders?.[id],range=s.lifeAccount?.sourceRanges?.find(r=>r.sourceSystem===sourceSystem&&r.sourceId===`${id}.capture`),cohortCaptured=site?(s.settlements?.planetaryCaptures||[]).filter(x=>x.siteId===id).reduce((n,x)=>n+x.count,0):0;
  if(!owner||!range||range.outcome!=='captured-living'||d.count+cohortCaptured>owner.flows.population.capture||d.count>range.people||d.firstAt<range.firstAt||d.lastAt>range.lastAt)fail();
  let allocated=0;for(const [receiptId,count]of Object.entries(d.receipts)){const r=t.passengerReceipts?.find(r=>r.id===receiptId);if(!site||!r||r.toId!==regionId||!whole(count)||!count)fail();allocated+=count;}if(allocated>d.count)fail();
 }
}
export function regionalTransportTransitPopulation(s){return (s.regionalTransport?.voyages||[]).reduce((n,v)=>n+v.people,0);}
export function regionalTransportTotals(s){const t=s.regionalTransport||createRegionalTransport();return {capitalKg:t.batches.reduce((n,b)=>n+b.capitalKg,0),cargoKg:t.voyages.reduce((n,v)=>n+v.cargoKg+v.returnProvisionsKg+v.supportKg,0),transitPopulation:regionalTransportTransitPopulation(s),spentKg:t.spentKg,lostPopulation:t.lostPopulation};}
/** Active paid regional defense is finite and shared across simultaneous convoys. */
export function regionalTransportProtection(s,fromId,toId,peopleEquivalent,api,voyageId=null,mode='auto'){
 const path=api.planetaryScaleRoute(s,fromId,toId);if(!path)return {coverage:0,capacityPeople:0,reason:'No active protected corridor.'};
 const capacities=new Map(api.planetaryScaleRegions(s).map(r=>[r.id,Math.max(0,r.defenseCapacity||0)]));
 for(const v of state(s).voyages){if(v.id===voyageId)break;const order=state(s).orders.find(o=>o.id===v.orderId);if(order?.protection==='none')continue;const route=api.planetaryScaleRoute(s,v.fromId,v.toId);if(!route)continue;const request=v.people+v.cargoKg/80,allocated=Math.min(request,...route.map(id=>capacities.get(id)||0));for(const id of route)capacities.set(id,Math.max(0,(capacities.get(id)||0)-allocated));}
 const capacityPeople=Math.min(...path.map(id=>capacities.get(id)||0)),coverage=mode==='none'?0:peopleEquivalent>0?Math.min(1,capacityPeople/peopleEquivalent):1;
 return {coverage,capacityPeople,reason:coverage>=1?'Paid regional defenses cover this whole convoy.':coverage>0?'Paid regional defenses cover only part of this convoy.':'No unallocated active regional defense covers the whole route.'};
}
export function regionalTransportQuote(s,p,api){
 const t=state(s),b=t.batches.find(b=>b.id===p.batchId),from=region(s,p.fromId,api),to=region(s,p.toId,api);
 let reason=!b?'Choose a constructed fleet batch.':b.workRemainingKg>0?'Fleet hulls are still growing.':b.health<=0?'The hulls lack maintenance and cannot carry cargo or passengers.':!from||!to?'Choose real departure and receiving regions.':b.location!==p.fromId?'The batch is not at the departure region.':'';
 if(!reason&&raidReservation(s,p.batchId))reason='This actual hull batch is reserved by a supplied raid convoy.';
 if(!reason&&p.fromId===p.toId&&p.kind!=='evacuate')reason='The cargo is already in that regional bank. Choose a different destination.';
 if(!reason)reason=access(s,p.fromId,api,p.kind==='evacuate'?'migration':'service')||access(s,p.toId,api,'service');
 const route=from&&to?api.planetaryScaleRoute(s,p.fromId,p.toId):null;
 if(!reason&&!route)reason='Build and maintain a connected transport corridor first.';
 const consent=api.planetaryCivilizationMigrationConsent?.(s,p.fromId,p.toId);
 if(!reason&&p.kind==='evacuate'&&!consent?.allowed)reason=consent?.reason||'Obtain a voluntary evacuation agreement first.';
 const pending=t.orders.filter(o=>o.id!==p.id&&o.loading),sourceReserved=pending.filter(o=>o.fromId===p.fromId),consentReserved=pending.filter(o=>o.loading.agreementId===consent?.agreementId).reduce((n,o)=>n+o.loading.people,0);
 const sourceSite=from?.siteId?s.sites.find(t=>t.id===from.siteId):null;
 const protectedPeople=sourceSite?hungerIncorporationNativePopulation(s,sourceSite)+(s.settlements?.cohorts||[]).filter(c=>c.location==='site'&&c.siteId===sourceSite.id).reduce((n,c)=>n+c.count,0)+nativeNamedHouseholdPopulation(s,sourceSite):0;
 const free=to?housingFree(s,p.toId,api,p.id):0,available=from?Math.max(0,Math.floor(api.planetaryScalePopulation(s,p.fromId))-(from.siteId?0:planetaryTheaterDomainTotals(s,from.domainId||p.fromId?.slice(7)).population)-protectedPeople-sourceReserved.reduce((n,o)=>n+o.loading.people,0)):0;
 const people=p.kind==='evacuate'?Math.floor(Math.min(p.amount||0,(b?.count||0)*(b?.health??1)*REGIONAL_HULL.people,available,free,Math.max(0,(consent?.remainingPeople||0)-consentReserved))):0;
 const cargoKg=Math.min(p.amount||0,(b?.count||0)*(b?.health??1)*REGIONAL_HULL.cargoKg);
 const duration=Math.max(1,(route?.length||1)-1)*REGIONAL_HULL.speedSeconds;
 const provisionsKg=(b?.count||0)*100+people*.02;
 const supportKg=people*.02,protection=regionalTransportProtection(s,p.fromId,p.toId,people+cargoKg/80*(p.kind==='evacuate'?0:1),api,null,p.protection||'auto'),danger=Math.max(0,Math.min(.5,api.planetaryCivilizationTransportDanger?.(s,p.fromId,p.toId)||0));
 if(!reason&&p.protection&&!['auto','require','none'].includes(p.protection))reason='Choose automatic defense, full protection, or an explicitly unescorted route.';
 if(!reason&&p.protection==='require'&&protection.coverage<1)reason='Full paid defense coverage is unavailable along this route. Grow regional defenses or reduce the convoy goal.';
 const reserve=p.reserveKg||0,stock=from?Math.max(0,(bank(s,p.fromId,api)?.biomass||0)-sourceReserved.reduce((n,o)=>n+o.loading.cargoKg+o.loading.provisionsKg*2+o.loading.supportKg,0)):0;
 if(!reason&&(!material(reserve)||!material(p.amount)||p.amount<=0||!['evacuate','deliver','maintain'].includes(p.kind)))reason='Choose a positive bounded goal and protected source reserve.';
 if(!reason&&p.kind==='evacuate'&&!whole(p.amount))reason='Evacuation goals must be whole people.';
 if(!reason&&p.kind==='evacuate'&&p.toId?.startsWith('site:')&&(t.passengerReceipts?.length||0)+t.voyages.filter(v=>v.status==='outbound'&&v.toId.startsWith('site:')&&v.people).length>=10000)reason='The passenger arrival receipt register is full.';
 if(!reason&&p.kind==='evacuate'&&!people)reason='No consenting population or receiving housing is available.';
 if(!reason&&stock-reserve<provisionsKg*2+supportKg+(p.kind==='evacuate'?0:cargoKg))reason='The origin lacks cargo and both passages’ provisions above its protected reserve.';
 return {reason,people,cargoKg:p.kind==='evacuate'?0:cargoKg,provisionsKg,supportKg,protection,danger,residualDanger:danger*(1-protection.coverage),duration,route,agreementId:consent?.agreementId,receivingHousing:free,sourcePopulation:available,sourceStockKg:stock,loadingMassKg:people*80+(p.kind==='evacuate'?0:cargoKg)+provisionsKg*2+supportKg+(b?.capitalKg||0)};
}
/** Shared purchase quote: financing metadata appears only after non-money gates pass. */
export function regionalFleetBuildQuote(s,p,api){
 const t=state(s),reserve=p.reserveKg||0;
 if(t.batches.length>=64||!whole(p.count)||p.count<1||p.count>10000)return {ok:false,reason:'Choose 1–10,000 hulls within the 64-batch limit.'};
 const costKg=p.count*REGIONAL_HULL.capitalKg,permission=access(s,p.regionId,api),source=bank(s,p.regionId,api);
 if(permission)return {ok:false,reason:permission,costKg};
 if(!(api.planetaryScaleWorkCapacity(s,p.regionId)>0))return {ok:false,reason:'An active regional shipyard industry is required.',costKg};
 if(!source||!material(reserve))return {ok:false,reason:'Choose a real source bank and finite protected reserve.',costKg};
 const funding={costKg,requiredCostKg:costKg+reserve,payerDistrictId:source.id||null,payerRegionId:p.regionId};
 return source.biomass-costKg<reserve?{ok:false,reason:'The region cannot pay this hull capital above its protected reserve.',...funding}:{ok:true,reason:'',...funding};
}
export function regionalTransportAction(s,action,p={},api={}){
 const t=state(s);
 if(action==='regional-fleet-build'){
  const q=regionalFleetBuildQuote(s,p,api);if(!q.ok)return {...bad(q.reason),...q};const source=bank(s,p.regionId,api),cost=q.costKg;
  withdraw(source,cost);t.batches.push({id:`regional-batch-${++t.serial}`,count:p.count,health:1,capitalKg:cost,workRemainingKg:cost,location:p.regionId});return ok('Hull capital paid. Regional industry must finish growing the fleet.');
 }
 if(action==='regional-order-cancel'){const o=t.orders.find(o=>o.id===p.orderId);if(!o)return bad('Unknown transport order.');o.status='cancelled';o.loading=null;o.reason='No further departures. Existing manifests finish their journey or wait safely for access.';return ok(o.reason);}
 if(action!=='regional-order')return bad('Unknown regional transport action.');
 if(t.orders.length>=4096)return bad('The saved order history is full.');
 if(t.orders.filter(o=>!['completed','cancelled'].includes(o.status)).length>=32)return bad('At most 32 standing transport orders may operate.');
 if(t.orders.some(o=>o.batchId===p.batchId&&!['completed','cancelled'].includes(o.status))||t.voyages.some(v=>v.batchId===p.batchId))return bad('This batch is already assigned or travelling.');
 const q=regionalTransportQuote(s,p,api);if(q.reason)return bad(q.reason);
 t.orders.push({id:`regional-order-${++t.serial}`,batchId:p.batchId,fromId:p.fromId,toId:p.toId,kind:p.kind,protection:p.protection||'auto',amount:p.amount,reserveKg:p.reserveKg||0,delivered:0,trips:0,boardedPeople:0,departedArrivals:0,loading:null,status:'ready',reason:''});return ok('Standing order assigned. Departures use actual hulls, provisions, rights and receiving capacity.');
}
export function regionalTransportTick(s,dt,api){
 if(!(dt>0&&Number.isFinite(dt)))return;const t=state(s);
 for(const b of t.batches)if(b.workRemainingKg>0){const work=api.planetaryScaleTakeWork(s,b.location,b.workRemainingKg,dt);b.workRemainingKg=Math.max(0,b.workRemainingKg-Math.max(0,Math.min(b.workRemainingKg,work||0)));}
 for(const b of t.batches){if(raidReservation(s,b.id)||!b.location||b.workRemainingKg>0)continue;const source=bank(s,b.location,api),reserve=Math.max(0,...t.orders.filter(o=>o.batchId===b.id&&!['completed','cancelled'].includes(o.status)).map(o=>o.reserveKg)),need=b.count*REGIONAL_HULL.upkeepKgPerHullSecond*dt,paid=Math.min(need,Math.max(0,(source?.biomass||0)-reserve));if(paid){withdraw(source,paid);t.spentKg+=paid;}const fraction=need?paid/need:1;b.health=Math.max(0,Math.min(1,b.health+(fraction===1?1:-(1-fraction))*dt/3600));}
 for(const v of [...t.voyages]){
  const o=t.orders.find(o=>o.id===v.orderId),b=t.batches.find(b=>b.id===v.batchId);
  const escort=regionalTransportProtection(s,v.fromId,v.toId,v.people+v.cargoKg/80,api,v.id,o.protection),danger=Math.max(0,Math.min(.5,api.planetaryCivilizationTransportDanger?.(s,v.fromId,v.toId)||0))*(1-escort.coverage);
  v.protectionCoverage=escort.coverage;v.residualDanger=danger;
  const attackTime=Math.min(dt,Math.max(1,v.remainingSeconds)),lossFraction=1-Math.exp(-danger*attackTime/Math.max(1,v.duration));
  if(lossFraction>0){const dead=Math.min(v.people,Math.floor(v.people*lossFraction)),cargoLost=v.cargoKg*lossFraction,supportLost=v.supportKg*lossFraction;v.people-=dead;v.lostPeople+=dead;t.lostPopulation+=dead;o.lostPeople=(o.lostPeople||0)+dead;v.cargoKg-=cargoLost;v.supportKg-=supportLost;t.spentKg+=cargoLost+supportLost;o.lostCargoKg=(o.lostCargoKg||0)+cargoLost;}
  const canArrive=!!api.planetaryScaleRoute(s,v.fromId,v.toId)&&!access(s,v.toId,api,'service')&&(!v.people||api.planetaryScaleHousingCapacity(s,v.toId)-regionalTransportUnifiedHousingReserved(s,v.toId)>=(t.arrivals[v.toId]||0)+v.people);
  const supportTime=canArrive?Math.min(dt,v.remainingSeconds):dt,need=v.people*.00002*supportTime,used=Math.min(v.supportKg,need);v.supportKg-=used;t.spentKg+=used;
  if(need>used&&v.people){const unsupportedSeconds=(need-used)/(v.people*.00002),lost=Math.min(v.people,Math.ceil(v.people*(1-Math.exp(-unsupportedSeconds/3600))));v.people-=lost;v.lostPeople+=lost;t.lostPopulation+=lost;o.lostPeople=(o.lostPeople||0)+lost;v.reason='Life-support reserves exhausted. Passenger deaths are recorded; urgent access is needed.';}
  if(!api.planetaryScaleRoute(s,v.fromId,v.toId)){v.reason='The corridor is interrupted; the manifest remains aboard.';continue;}
  v.remainingSeconds=Math.max(0,v.remainingSeconds-dt);if(v.remainingSeconds>0)continue;
  const denied=access(s,v.toId,api,'service');if(denied){v.reason=denied;continue;}
  if(v.status==='outbound'){
   // Reserved housing may have been destroyed since departure. Never erase or teleport residents.
   if(v.people&&api.planetaryScaleHousingCapacity(s,v.toId)-regionalTransportUnifiedHousingReserved(s,v.toId)<(t.arrivals[v.toId]||0)+v.people){v.reason='Receiving housing was lost. Passengers remain aboard.';continue;}
   const target=bank(s,v.toId,api);if((v.cargoKg||v.supportKg)&&!target){v.reason='Receiving material bank is unavailable.';continue;}
   if(v.people){const result=api.planetaryScaleMovePopulation(s,v.toId,v.people,`${v.id}:arrival`);if(!result.ok){v.reason=result.message;continue;}t.arrivals[v.toId]=(t.arrivals[v.toId]||0)+v.people;
    // Site receipts bridge the native regional census into the existing ark manifest.
    if(v.toId.startsWith('site:'))(t.passengerReceipts??=[]).push({id:v.id,orderId:o.id,fromId:v.originId,toId:v.toId,consentReceiptId:s.planetaryCivilization?.migrationReceipts?.some(r=>r.receiptId===`${v.id}:consent`)?`${v.id}:consent`:null,arrivedAt:s.elapsed||0,count:v.people,remainingPeople:v.people,arkBoardedPeople:0,regionalDepartedPeople:0});
   }
   if(v.cargoKg||v.supportKg)deposit(target,v.cargoKg+v.supportKg);v.supportKg=0;
   o.delivered+=v.people||v.cargoKg;o.trips++;v.people=0;v.cargoKg=0;v.status='returning';[v.fromId,v.toId]=[v.toId,v.fromId];v.remainingSeconds=v.duration;t.spentKg+=v.returnProvisionsKg;v.returnProvisionsKg=0;v.reason='';
  }else{b.location=v.toId;t.voyages.splice(t.voyages.indexOf(v),1);if(o.status!=='cancelled')o.status=o.kind!=='maintain'&&o.delivered>=o.amount?'completed':'ready';}
 }
 for(const o of t.orders){
  if(['completed','cancelled'].includes(o.status)||t.voyages.some(v=>v.orderId===o.id))continue;
  const remaining=o.kind==='maintain'?Math.max(0,o.amount-(bank(s,o.toId,api)?.biomass||0)):Math.max(0,o.amount-o.delivered);
  if(!remaining){o.loading=null;o.status=o.kind==='maintain'?'waiting':'completed';o.reason=o.kind==='maintain'?'Destination stock is sufficient.':'';continue;}
  const stagedAmount=o.loading?(o.kind==='evacuate'?o.loading.people:o.loading.cargoKg):remaining;
  const q=regionalTransportQuote(s,{...o,amount:Math.min(remaining,stagedAmount)},api);if(q.reason){o.loading=null;o.status='blocked';o.reason=q.reason;continue;}
  const mass=q.loadingMassKg;
  // Staging reserves a real manifest, but its people and cargo remain at origin until departure.
  // Each interval pays finite shared corridor work; cancellation discards only this work.
  const fingerprint=JSON.stringify([q.people,q.cargoKg,q.provisionsKg,q.supportKg,q.agreementId,q.route]);
  if(!o.loading||o.loading.fingerprint!==fingerprint)o.loading={people:q.people,cargoKg:q.cargoKg,provisionsKg:q.provisionsKg,supportKg:q.supportKg,agreementId:q.agreementId||null,massKg:mass,progressKg:0,fingerprint};
  const grant=Math.max(0,Math.min(mass-o.loading.progressKg,api.planetaryScaleTakeTransport?.(s,o.fromId,o.toId,mass-o.loading.progressKg,dt)||0));o.loading.progressKg+=grant;
  if(o.loading.progressKg+1e-8<mass){o.status='loading';o.reason=`Loading corridor ${Math.floor(o.loading.progressKg/mass*100)}% complete. People and supplies remain at the origin until departure.`;continue;}
  const id=`regional-voyage-${++t.serial}`,source=bank(s,o.fromId,api);
  if(q.people){const result=api.planetaryScaleMovePopulation(s,o.fromId,-q.people,`${id}:departure`);if(!result.ok){o.loading=null;o.status='blocked';o.reason=result.message;continue;}api.planetaryCivilizationRecordMigration(s,q.agreementId,q.people,`${id}:consent`);const departingResidents=Math.min(t.arrivals[o.fromId]||0,q.people);releaseRegionalReceipts(t,o.fromId,departingResidents);o.departedArrivals+=departingResidents;o.boardedPeople+=q.people;t.arrivals[o.fromId]=(t.arrivals[o.fromId]||0)-departingResidents;}
  withdraw(source,q.cargoKg+q.provisionsKg*2+q.supportKg);t.spentKg+=q.provisionsKg;
  t.batches.find(b=>b.id===o.batchId).location=null;o.loading=null;
  t.voyages.push({id,orderId:o.id,batchId:o.batchId,fromId:o.fromId,toId:o.toId,originId:o.fromId,people:q.people&&o.kind==='evacuate'?q.people:0,cargoKg:q.cargoKg,returnProvisionsKg:q.provisionsKg,supportKg:q.supportKg,lostPeople:0,protectionCoverage:q.protection.coverage,residualDanger:q.residualDanger,duration:q.duration,remainingSeconds:q.duration,status:'outbound',reason:''});o.status='travelling';o.reason='';
 }
}
export function regionalTransportView(s,api){
 const t=state(s),regions=api.planetaryScaleRegions(s).map(r=>({id:r.id,name:r.name,population:r.population,housingFree:housingFree(s,r.id,api),arrivedPopulation:t.arrivals[r.id]||0,departedPopulation:t.orders.filter(o=>o.fromId===r.id&&o.kind==='evacuate').reduce((n,o)=>n+o.delivered+(o.lostPeople||0),0)+t.voyages.filter(v=>v.originId===r.id).reduce((n,v)=>n+v.people,0)}));
 const buildOptions=regions.flatMap(r=>[1,10,100].map(count=>({regionId:r.id,count,people:count*REGIONAL_HULL.people,...regionalFleetBuildQuote(s,{regionId:r.id,count},api)})));
 const routeOptions=t.batches.filter(b=>b.location&&b.workRemainingKg===0&&!t.orders.some(o=>o.batchId===b.id&&!['cancelled','completed'].includes(o.status))).flatMap(b=>regions.filter(r=>r.id!==b.location).flatMap(r=>['evacuate','deliver','maintain'].map(kind=>{const payload={batchId:b.id,fromId:b.location,toId:r.id,kind,amount:kind==='evacuate'?1000000:100000,reserveKg:1000};return {payload,quote:regionalTransportQuote(s,payload,api)};})));
 return {...structuredClone(t),totals:regionalTransportTotals(s),hull:REGIONAL_HULL,regions,buildOptions,routeOptions};
}
export function restoreRegionalTransport(data,s,api){
 const fail=()=>{throw new Error('Invalid regional transport save.');};
 if(data===undefined){if((s.settlements?.cohorts||[]).some(c=>c.regionalPortId!==undefined||c.regionalArrivalId!==undefined))fail();return createRegionalTransport();}const t=structuredClone(data);
 if(!shape(t,['version','serial','batches','orders','voyages','arrivals','spentKg','lostPopulation'],['passengerReceipts','arkDepartures','planetaryCaptures'])||t?.version!==1||!whole(t.serial)||!material(t.spentKg)||!whole(t.lostPopulation)||!Array.isArray(t.batches)||t.batches.length>64||!Array.isArray(t.orders)||t.orders.length>4096||!Array.isArray(t.voyages)||t.voyages.length>64||!t.arrivals||typeof t.arrivals!=='object')fail();
 const ids=new Set(),claim=id=>{if(typeof id!=='string'||ids.has(id)||!/^regional-(batch|order|voyage)-[1-9][0-9]*$/.test(id)||Number(id.split('-').at(-1))>t.serial)fail();ids.add(id);};
 for(const b of t.batches){if(!shape(b,['id','count','health','capitalKg','workRemainingKg','location']))fail();claim(b.id);if(!num(b.health)||b.health>1||!whole(b.count)||!b.count||b.count>10000||b.capitalKg!==b.count*REGIONAL_HULL.capitalKg||!material(b.workRemainingKg)||b.workRemainingKg>b.capitalKg||(b.location!==null&&!region(s,b.location,api)))fail();}
 const assigned=new Set();for(const b of t.batches)if(raidReservation(s,b.id))assigned.add(b.id);for(const o of t.orders){if(!shape(o,['id','batchId','fromId','toId','kind','protection','amount','reserveKg','delivered','trips','boardedPeople','departedArrivals','loading','status','reason'],['lostPeople','lostCargoKg']))fail();claim(o.id);if(!['completed','cancelled'].includes(o.status)){if(assigned.has(o.batchId))fail();assigned.add(o.batchId);}if(!t.batches.some(b=>b.id===o.batchId)||!region(s,o.fromId,api)||!region(s,o.toId,api)||!['evacuate','deliver','maintain'].includes(o.kind)||!material(o.amount)||!o.amount||!material(o.reserveKg)||!['auto','require','none'].includes(o.protection)||!material(o.lostCargoKg||0)||!whole(o.boardedPeople)||!whole(o.departedArrivals)||o.departedArrivals>o.boardedPeople||!material(o.delivered)||!whole(o.lostPeople||0)||(o.kind==='evacuate'&&(!whole(o.amount)||!whole(o.delivered)))||(o.kind!=='maintain'&&o.delivered>o.amount)||!whole(o.trips)||!['ready','loading','waiting','blocked','travelling','completed','cancelled'].includes(o.status))fail();}
 for(const o of t.orders){if(o.loading){const l=o.loading;if(!shape(l,['people','cargoKg','provisionsKg','supportKg','agreementId','massKg','progressKg','fingerprint'])||o.status!=='loading'||!whole(l.people)||!material(l.cargoKg)||!material(l.provisionsKg)||!material(l.supportKg)||!material(l.massKg)||!l.massKg||!material(l.progressKg)||l.progressKg>=l.massKg||typeof l.fingerprint!=='string'||(l.agreementId!==null&&typeof l.agreementId!=='string'))fail();const batch=t.batches.find(b=>b.id===o.batchId);if(l.people>batch.count*REGIONAL_HULL.people||l.cargoKg>batch.count*REGIONAL_HULL.cargoKg||Math.abs(l.massKg-(l.people*80+l.cargoKg+l.provisionsKg*2+l.supportKg+batch.capitalKg))>Math.max(1e-6,l.massKg*1e-12))fail();}else if(o.status==='loading')fail();}
 const travelling=new Set();for(const v of t.voyages){if(!shape(v,['id','orderId','batchId','fromId','toId','originId','people','cargoKg','returnProvisionsKg','supportKg','lostPeople','protectionCoverage','residualDanger','duration','remainingSeconds','status','reason']))fail();claim(v.id);const b=t.batches.find(b=>b.id===v.batchId),o=t.orders.find(o=>o.id===v.orderId);if(!b||b.location!==null||!o||o.batchId!==b.id||travelling.has(b.id)||!whole(v.people)||v.people>b.count*REGIONAL_HULL.people||!material(v.cargoKg)||v.cargoKg>b.count*REGIONAL_HULL.cargoKg||!material(v.returnProvisionsKg)||!material(v.supportKg)||!num(v.protectionCoverage)||v.protectionCoverage>1||!num(v.residualDanger)||v.residualDanger>.5||!whole(v.lostPeople)||!num(v.duration)||!num(v.remainingSeconds)||v.remainingSeconds>v.duration||!['outbound','returning'].includes(v.status)||(v.status==='returning'&&(v.people!==0||v.cargoKg!==0||v.returnProvisionsKg!==0||v.supportKg!==0))||(v.people>0&&o.kind!=='evacuate')||(v.cargoKg>0&&o.kind==='evacuate')||v.originId!==o.fromId||(v.status==='outbound'&&(v.fromId!==o.fromId||v.toId!==o.toId))||(v.status==='returning'&&(v.fromId!==o.toId||v.toId!==o.fromId))||!region(s,v.fromId,api)||!region(s,v.toId,api))fail();travelling.add(b.id);}
 for(const o of t.orders){const travelling=t.voyages.some(v=>v.orderId===o.id);if((o.status==='travelling'&&!travelling)||(travelling&&!['travelling','cancelled'].includes(o.status))||(o.status==='completed'&&(o.kind==='maintain'||o.delivered<o.amount))||(o.status==='waiting'&&o.kind!=='maintain')||typeof o.reason!=='string')fail();}
 for(const o of t.orders){const voyages=t.voyages.filter(v=>v.orderId===o.id);if(o.kind==='evacuate'&&o.boardedPeople!==o.delivered+(o.lostPeople||0)+voyages.reduce((n,v)=>n+v.people,0))fail();if(o.kind!=='evacuate'&&(o.boardedPeople||o.departedArrivals||o.lostPeople))fail();if(voyages.reduce((n,v)=>n+v.lostPeople,0)>(o.lostPeople||0))fail();}
 validateRegionalCaptures(t,s,api,fail);
 for(const r of api.planetaryScaleRegions(s)){const expected=t.orders.filter(o=>o.kind==='evacuate'&&o.toId===r.id).reduce((n,o)=>n+o.delivered,0)-t.orders.filter(o=>o.fromId===r.id).reduce((n,o)=>n+o.departedArrivals,0);if(expected-(t.arkDepartures?.[r.id]||0)-(t.planetaryCaptures?.[r.id]?.count||0)!==(t.arrivals[r.id]||0))fail();}
 if(t.arkDepartures!==undefined){if(!t.arkDepartures||typeof t.arkDepartures!=='object'||Array.isArray(t.arkDepartures))fail();for(const[id,n]of Object.entries(t.arkDepartures))if(!id.startsWith('site:')||!region(s,id,api)||!whole(n)||n!==(s.settlements?.cohorts||[]).filter(c=>`site:${c.regionalPortId}`===id).reduce((n,c)=>n+settlementCohortAccounted(c),0)+settlementRegionalCapturedPeople(s,{regionalPortId:id.slice(5)}))fail();}
 if(t.passengerReceipts!==undefined){
  if(!Array.isArray(t.passengerReceipts)||t.passengerReceipts.length>10000)fail();const seen=new Set();
  for(const r of t.passengerReceipts){
   if(!shape(r,['id','orderId','fromId','toId','consentReceiptId','arrivedAt','count','remainingPeople','arkBoardedPeople','regionalDepartedPeople'])||seen.has(r.id)||!/^regional-voyage-[1-9][0-9]*$/.test(r.id)||Number(r.id.split('-').at(-1))>t.serial)fail();seen.add(r.id);
   const o=t.orders.find(o=>o.id===r.orderId),receipt=s.planetaryCivilization?.migrationReceipts?.find(x=>x.receiptId===r.consentReceiptId);
   if(!o||o.kind!=='evacuate'||o.fromId!==r.fromId||o.toId!==r.toId||!r.toId.startsWith('site:')||!whole(r.count)||!r.count||!whole(r.remainingPeople)||!whole(r.arkBoardedPeople)||!whole(r.regionalDepartedPeople)||r.count!==r.remainingPeople+r.arkBoardedPeople+r.regionalDepartedPeople+(t.planetaryCaptures?.[r.toId]?.receipts?.[r.id]||0)||!num(r.arrivedAt)||r.arrivedAt>(s.elapsed||0))fail();
   if(r.consentReceiptId!==null&&(!receipt||r.consentReceiptId!==`${r.id}:consent`||receipt.count<r.count||s.planetaryCivilization?.agreements?.find(a=>a.id===receipt.agreementId)?.regionId!==r.fromId))fail();
   const transfer=s.planetaryScale?.transfers?.find(x=>x.id===`${r.id}:arrival`);if(s.planetaryScale?.transfers&&(!transfer||transfer.regionId!==r.toId||transfer.delta!==r.count||transfer.at!==r.arrivedAt))fail();
   const cohorts=(s.settlements?.cohorts||[]).filter(c=>c.regionalArrivalId===r.id);if(cohorts.some(c=>`site:${c.regionalPortId}`!==r.toId)||cohorts.reduce((n,c)=>n+settlementCohortAccounted(c),0)+settlementRegionalCapturedPeople(s,{regionalArrivalId:r.id})!==r.arkBoardedPeople)fail();
  }
  for(const o of t.orders)if(t.passengerReceipts.filter(r=>r.orderId===o.id).reduce((n,r)=>n+r.count,0)>o.delivered)fail();
  for(const r of api.planetaryScaleRegions(s)){const rs=t.passengerReceipts.filter(x=>x.toId===r.id);if(rs.reduce((n,x)=>n+x.remainingPeople,0)>(t.arrivals[r.id]||0)||rs.reduce((n,x)=>n+x.arkBoardedPeople,0)>(t.arkDepartures?.[r.id]||0)||rs.reduce((n,x)=>n+x.regionalDepartedPeople,0)>t.orders.filter(o=>o.fromId===r.id).reduce((n,o)=>n+o.departedArrivals,0))fail();}
 }
 for(const d of s.settlements?.planetaryCaptures||[]){if(d.regionalPortId!==undefined&&!Object.hasOwn(t.arkDepartures||{},`site:${d.regionalPortId}`))fail();if(d.regionalArrivalId!==undefined&&!t.passengerReceipts?.some(r=>r.id===d.regionalArrivalId&&r.toId===`site:${d.regionalPortId}`))fail();}
 for(const c of s.settlements?.cohorts||[]){if(c.regionalArrivalId!==undefined&&!t.passengerReceipts?.some(r=>r.id===c.regionalArrivalId))fail();if(c.regionalPortId!==undefined&&!Object.hasOwn(t.arkDepartures||{},`site:${c.regionalPortId}`))fail();}
 if(t.orders.reduce((n,o)=>n+(o.lostPeople||0),0)!==t.lostPopulation)fail();
 for(const b of t.batches)if(b.location===null&&!travelling.has(b.id)&&!raidReservation(s,b.id))fail();for(const [id,n]of Object.entries(t.arrivals))if(!region(s,id,api)||!whole(n))fail();return t;
}

export const regionalTransportHousingFree=(s,id,api)=>housingFree(s,id,api);
