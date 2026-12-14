/** Restartable programme decisions only. The fresh wrapper owns time, evidence and
 * completion. Every game change is a public command with a current native quote. */
import * as engine from '../../src/engine.js';
// This capability is mandatory: missing APIs must fail at startup, not silently
// discard exact fleet/order payloads that are absent from canned UI offers.
import {quoteRegionalTransport} from '../../src/engine.js';
import {grantSiteBiomass} from './resource-assisted-continuation.mjs';

export const PLANETARY_PROGRAMMES = Object.freeze({
 'cultivation-partnership': {mode:'service',kind:'service',roles:['cultivation','circulation','cognition'],purpose:'Inspected food and essential-service networks'},
 'parasitism-dominion': {mode:'occupation',kind:null,roles:['cultivation','circulation','cognition','industry','defense'],purpose:'Supplied occupation and transport administration'},
 'migratory-unified': {mode:'service',kind:'service',roles:['cultivation','circulation','cognition','habitation','industry','defense'],purpose:'Repeated consenting million-person evacuation'},
 'conversion-commonwealth': {mode:'conversion',kind:'conversion',roles:['cultivation','circulation','cognition','habitation','industry'],purpose:'Voluntary living incorporation with independent service rights'},
});
const rows=x=>Array.isArray(x)?x:[];
const EPS=1e-7;
const live=a=>['active','negotiating'].includes(a.status);
const roleTarget=(profile,role,regionId,route)=>route?.launchCorridorIds?.includes(regionId)?({cultivation:10,circulation:12,cognition:2,habitation:12,industry:10,defense:1}[role]):profile.mode==='occupation'&&regionId===route?.regionIds[0]?(role==='defense'||role==='industry'?10:100):['cultivation','circulation','cognition'].includes(role)?2000:role==='habitation'?1000:role==='defense'&&profile.mode==='occupation'?10000:100;
/** Geography is selected from the native graph, never invented route flags. */
export function planetaryProgrammeRoute(rowId,source,regions){
 const origin=`domain:${source.domainId}`,regionIds=[source.id,origin],edges=[[source.id,origin]];
 const wanted=rowId==='cultivation-partnership'?3:['migratory-unified','parasitism-dominion'].includes(rowId)?2:1;
 const domainIds=[origin],queue=[origin];
 const qualifying=id=>{const r=regions.find(r=>r.id===id);return r&&!['ocean','antarctica'].includes(r.domainId)&&(rowId!=='parasitism-dominion'||r.population==null||r.population>=50000000);};
 const enough=()=>domainIds.filter(qualifying).length>=wanted;
 while(queue.length&&!enough()){
  const fromId=queue.shift(),from=regions.find(r=>r.id===fromId);
  for(const toId of rows(from?.neighborIds)){
   const to=regions.find(r=>r.id===toId);
   if(!toId.startsWith('domain:')||domainIds.includes(toId)||['ocean','antarctica'].includes(to?.domainId)||!to)continue;
   domainIds.push(toId);regionIds.push(toId);edges.push([fromId,toId]);queue.push(toId);
   if(enough())break;
  }
 }
 return {regionIds,edges,domainIds,requiredContinents:wanted};
}
/** Append a real paid launch corridor without replacing the established Europe
 * investment or moving any existing order. One order retains source ancestry. */
export function migrationLaunchRoute(route,regions,orders=[]){
 if(route.launchPortId)return route;
 if(rows(orders).some(o=>o.kind==='evacuate'))throw new Error('Review existing passenger orders before choosing an offworld embarkation route.');
 const port='site:orbital',origin=route.domainIds[0],queue=[[origin]],seen=new Set([origin]);let path;
 while(queue.length){const candidate=queue.shift(),id=candidate.at(-1);if(id===port){path=candidate;break;}
  for(const next of rows(regions.find(r=>r.id===id)?.neighborIds))if(!seen.has(next)&&(next.startsWith('domain:')||next===port)&&!['domain:ocean','domain:antarctica'].includes(next)){seen.add(next);queue.push([...candidate,next]);}
 }
 if(!path)throw new Error('No native geographic corridor reaches Kourou from the actual departure region.');
 const next=structuredClone(route);next.launchCorridorIds=[];
 for(const id of path)if(!next.regionIds.includes(id)){next.regionIds.push(id);next.launchCorridorIds.push(id);}
 for(let i=1;i<path.length;i++)if(!next.edges.some(([a,b])=>a===path[i-1]&&b===path[i]||b===path[i-1]&&a===path[i]))next.edges.push([path[i-1],path[i]]);
 next.launchPortId=port;next.departureRegionId=origin;next.launchPath=path;return next;
}
/** A previously owned launch port can establish the receiving side locally.
 * This changes only the public command's real payer; no discovery, rights or
 * anatomy are awarded. Existing route geography and passenger orders remain. */
export function migrationRegionalSource(rowId,regionId,route,regions,sites,fallback){
 if(rowId!=='migratory-unified'||!route?.launchPortId)return fallback;
 const port=regions.find(r=>r.id===route.launchPortId),body=sites.find(t=>`site:${t.id}`===route.launchPortId);
 if(!port?.discovered||!body?.owned||body.ruined||!(body.health>0))return fallback;
 return regionId===port.id||regionId===`domain:${port.domainId}`?body.id:fallback;
}
/** A million consenting departures require at least5m actual residents under
 * the native20% consent ceiling. A small seed settlement is not a population. */
export function eligibleMigrationEndpoints(route,regions,orders=[]){
 const existing=rows(orders).find(o=>o.kind==='evacuate');
 if(existing)return {fromId:existing.fromId,toId:existing.toId,existingOrderId:existing.id};
 if(route?.launchPortId){const from=regions.find(r=>r.id===route.departureRegionId);return from?.population>=5000000?{fromId:from.id,toId:route.launchPortId}:{reason:'The original launch departure region lacks five million real residents.'};}
 for(const fromId of rows(route?.domainIds)){
  const from=regions.find(r=>r.id===fromId);
  if(!(from?.population>=5000000))continue;
  const to=rows(route?.domainIds).map(id=>regions.find(r=>r.id===id)).find(r=>r&&r.id!==fromId&&r.continent!==from.continent&&r.population>=1000000);
  if(to)return {fromId,toId:to.id};
 }
 return {reason:'Survey and develop a real departure region with at least5m residents and a populated receiving region on another continent; a200k seed settlement cannot authorize1m departures.'};
}
function programmeRoles(rowId,profile,regionId,route){
 if(rowId!=='cultivation-partnership')return profile.roles;
 // The first distant continent is a supplied urban/industrial receiver, not
 // another generic farm. Its real imports must support its population.
 if(regionId===route.domainIds[1])return ['circulation','cognition','industry','habitation'];
 if(regionId===route.domainIds[2])return [...profile.roles,'habitation'];
 return profile.roles;
}
/** Optional cooperative construction may continue after its real service goal.
 * A target is not completed tissue or a separate victory requirement. Other
 * programmes retain their full physical role targets and all outcome checks. */
export function programmeShapeOperating(rowId,profile,regionIds,route,districts){
 return regionIds.every(regionId=>programmeRoles(rowId,profile,regionId,route).every(role=>{
  const optional=rowId==='cultivation-partnership'&&['habitation','industry'].includes(role);
  return districts.some(d=>d.regionId===regionId&&d.role===role&&d.operating&&d.health>=.9&&d.operatingFactor>=.8&&
   (optional?d.areaKm2>0&&d.capitalKg>0:d.areaKm2+EPS>=roleTarget(profile,role,regionId,route)));
 }));
}
/** Inspected aid is not dependence. This rule proposes an explicit paid
 * changeover. Current dependence or independently sustained historical proof
 * can qualify; neither native ledger is modified by this rule. */
/** Only the independent wrapper writes this milestone after verifying paid
 * commissioning receipts, native retirement and 120s of supplied person-time. */
export function validatedRelianceMilestone(milestone,currentElapsed=Infinity){
 const a=milestone?.assessment,proof=rows(a?.sourceStates),final=a?.final;
 if(a?.ready!==true||!Number.isFinite(a.sustainedSeconds)||a.sustainedSeconds<120||proof.length<5||!Number.isFinite(milestone?.elapsed)||milestone.elapsed>currentElapsed)return false;
 if(!(final?.essentialDependentPopulation>=10000000&&final?.dependentIndependentRegions>=2&&final?.historicallyCommissionedPeople>=10000000))return false;
 const hashes=new Set();
 for(let i=0;i<proof.length;i++){
  const point=proof[i],delta=i?point.elapsed-proof[i-1].elapsed:0;
  if(!Number.isFinite(point.elapsed)||point.elapsed<0||!(/^[a-f0-9]{64}$/).test(point.sha256)||hashes.has(point.sha256)||(i&&(!(delta>0)||delta>30)))return false;
  hashes.add(point.sha256);
 }
 const span=proof.at(-1).elapsed-proof[0].elapsed;
 return span>=120&&span<=a.sustainedSeconds&&proof.at(-1).elapsed<=milestone.elapsed;
}
export function planCooperativeReliance(rowId,route,view,sourceSiteId,demonstrated=null,currentElapsed=Infinity){
 if(rowId!=='cultivation-partnership')return {ready:true,proposals:[],targets:[]};
 const targetPeople=25000000,targets=rows(route?.domainIds).map(regionId=>({regionId,people:targetPeople}));
 const proposals=[],waiting=[],historicalReliance=validatedRelianceMilestone(demonstrated,currentElapsed);let ready=targets.length>=3,currentDependentPeople=0;
 for(const {regionId,people} of targets){
  const region=rows(view.planetaryScale?.regions).find(r=>r.id===regionId);
  const civic=rows(view.planetaryCivilization?.regions).find(r=>r.regionId===regionId);
  const records=rows(civic?.substitutions);
  const suspended=records.find(r=>r.status==='suspended');
  if(suspended&&!historicalReliance)return {ready:false,proposals:[],targets,blocked:`The inspected essential-service changeover in ${regionId} was suspended. Resolve its native rights or supply failure before paying again.`};
  const active=records.filter(r=>r.status==='active'&&r.progress>=120&&r.paid>=r.people*.02).reduce((n,r)=>n+r.people,0);
  const pending=records.filter(r=>r.status==='commissioning').reduce((n,r)=>n+r.people,0);
  const obligation=civic?.serviceReliance?.remainingPeople??civic?.obligationPopulation??0;currentDependentPeople+=obligation;
  const charter=civic?.occupation?.status!=='active'&&rows(view.planetaryCivilization?.agreements).find(a=>a.regionId===regionId&&a.kind==='service'&&a.status==='active'&&a.inspection&&a.withdrawal);
  const supplied=(region?.servedPopulation||0)>=people&&(region?.networkHealth||0)>=.9;
  if(!(charter&&supplied&&(historicalReliance||(active>=people&&obligation>=people))))ready=false;
  // Real paid human restoration is progress, not permission to retire it again.
  if(historicalReliance)continue;
  if(active>=people&&obligation<people){waiting.push(`${regionId}: current domestic provision no longer shows the full contracted reliance; do not manufacture dependence from historical receipts`);continue;}
  const remaining=Math.max(0,people-active-pending);
  if(remaining&&charter&&supplied)proposals.push({action:'civilization-substitute-services',payload:{regionId,sourceSiteId,people:remaining}});
  else if(active<people)waiting.push(`${regionId}: essential-service substitution is not yet commissioned and continuously supplied`);
 }
 return {ready,proposals,targets,waiting,historicalReliance,currentDependentPeople};
}
function controls(v){return [...rows(v.planetaryScale?.controls),...rows(v.planetaryCivilization?.regions).flatMap(r=>rows(r.controls))];}
function quote(d,v,action,payload){
 const fn=action.startsWith('planetary-scale-')?engine.quotePlanetaryScale:action.startsWith('civilization-')?engine.quotePlanetaryCivilization:quoteRegionalTransport;
 if(typeof fn==='function')return fn(d.state,action,payload);
 const c=controls(v).find(c=>c.action===action&&JSON.stringify(c.payload)===JSON.stringify(payload));
 if(c)return c.quote;
 if(action==='regional-fleet-build'){
  if(payload.reserveKg)return null; // The public view offer quotes the zero-reserve purchase only.
  const b=rows(v.regionalTransport?.buildOptions).find(b=>b.regionId===payload.regionId&&b.count===payload.count);
  return b?{ok:!b.reason,message:b.reason,...(b.requiredCostKg?{requiredCostKg:b.requiredCostKg,payerDistrictId:b.payerDistrictId,payerRegionId:b.payerRegionId}:{})}:null;
 }
 if(action==='regional-order'){
  const r=rows(v.regionalTransport?.routeOptions).find(r=>JSON.stringify(r.payload)===JSON.stringify(payload));
  return r?{ok:!r.quote.reason,message:r.quote.reason}:null;
 }
 return null;
}
/** Funding targets come only from a native affordability quote, never from
 * parsing a rejection string or inventing a cheaper construction price. */
export function purchaseFundingPlan(action,payload,nativeQuote,districts){
 if(!['planetary-scale-seed','planetary-scale-link','planetary-scale-link-grow','planetary-scale-adapt','regional-fleet-build'].includes(action)||nativeQuote?.ok||!Number.isFinite(nativeQuote?.requiredCostKg)||nativeQuote.requiredCostKg<=0||nativeQuote.requiredCostKg>1e14)return null;
 const payer=rows(districts).find(x=>x.id===nativeQuote.payerDistrictId&&x.regionId===nativeQuote.payerRegionId);
 if(!payer||payer.role!=='cultivation')return null;
 return {action,payload:structuredClone(payload),districtId:payer.id,regionId:payer.regionId,amount:nativeQuote.requiredCostKg,previousTargetKg:payer.stockpileTargetKg||0,status:'saving'};
}
/** Harvest happens before operating debits. Save the full price plus an actual
 * operating-rate buffer; never relax the native affordability comparison. */
export function purchaseStockpileTarget(p,district){
 const rate=['upkeepRate','serviceRate','exportRate'].reduce((n,k)=>n+Math.max(0,Number.isFinite(district?.[k])?district[k]:0),0);
 p.maintenanceBufferKg=Math.max(p.maintenanceBufferKg||0,1,rate*30);
 return Math.min(1e14,Math.max(p.previousTargetKg||0,Math.ceil(p.amount+p.maintenanceBufferKg)));
}
function pausePurchaseGrowth(d,v,p){
 // Pause only optional growth in the actual paying bank's connected component.
 // Operation, upkeep, services and paid construction escrow keep running.
 const connected=new Set([p.regionId]);let changed=true;
 while(changed){changed=false;for(const l of rows(v.planetaryScale?.links).filter(l=>l.active&&l.health>0))if(connected.has(l.fromId)||connected.has(l.toId)){for(const id of [l.fromId,l.toId])if(!connected.has(id)){connected.add(id);changed=true;}}}
 p.pausedGrowth??=[];
 for(const organ of rows(v.planetaryScale?.districts).filter(x=>connected.has(x.regionId)&&x.operating&&x.growthEnabled&&x.targetAreaKm2>x.areaKm2+EPS)){
  const result=programmeCommand(d,v,'planetary-scale-toggle',{districtId:organ.id,growthEnabled:false});
  if(result.blocked||result.unavailable)return {blocked:`Could not pause optional purchase-competing growth: ${result.blocked||result.unavailable}`};
  if(!p.pausedGrowth.some(x=>x.districtId===organ.id))p.pausedGrowth.push({districtId:organ.id,growthEnabled:true});
 }
 return null;
}
/** Buy the next useful artery increment, not an end-state artery for seedlings.
 * Physical pumps, actual production and current paid growth determine demand. */
export function stagedArteryCapacity(link,districts){
 const current=link.designCapacityKgPerSecond;
 if(!(current>0&&link.costPerCapacity>0&&link.active&&link.health>0))return current;
 const organs=id=>rows(districts).filter(d=>d.regionId===id&&d.operating&&d.rightsValid&&d.health>0);
 const active=d=>d.areaKm2*d.health*Math.max(0,d.operatingFactor||0);
 const pump=id=>organs(id).filter(d=>d.role==='circulation').reduce((n,d)=>n+active(d)*10000,0);
 const production=id=>organs(id).filter(d=>d.role==='cultivation').reduce((n,d)=>n+Math.max(0,d.productionRate||0),0);
 const demand=id=>organs(id).reduce((n,d)=>n+Math.max(0,d.upkeepRate||0)+Math.max(0,d.serviceRate||0)+(d.growthEnabled&&d.targetAreaKm2>d.areaKm2?active(d)*2000:0),0);
 const supported=Math.max(Math.min(production(link.fromId),demand(link.toId)),Math.min(production(link.toId),demand(link.fromId)),link.throughput||0);
 const desired=Math.min(pump(link.fromId),pump(link.toId),supported*1.25);
 // No more than three minutes of current gross production per incremental
 // purchase. This is a pacing bound, never a claim that funds already exist.
 const budget=production(link.fromId)*180;
 const next=Math.floor(Math.min(desired,current*2,current+budget/link.costPerCapacity,1e8));
 return next>=current*1.1&&next>current?next:current;
}
function clearPurchaseFunding(d,v){
 const m=d.record.progress.planetaryProgramme,p=m.purchaseFunding;
 const district=rows(v.planetaryScale?.districts).find(x=>x.id===p.districtId);
 if(!district){delete m.purchaseFunding;return {blocked:'The actual funding district disappeared before its construction target could be cleared.'};}
 if(district.stockpileTargetKg!==p.previousTargetKg){
  const result=programmeCommand(d,v,'planetary-scale-stockpile',{districtId:p.districtId,amount:p.previousTargetKg});
  if(result.blocked||result.unavailable)return {blocked:`Purchase already paid; clearing its stockpile target still requires attention: ${result.blocked||result.unavailable}`};
 }
 for(const prior of p.pausedGrowth||[]){
  const organ=rows(v.planetaryScale?.districts).find(x=>x.id===prior.districtId);
  if(!organ)return {blocked:`The recorded growth programme ${prior.districtId} disappeared before it could be resumed.`};
  if(organ.growthEnabled!==prior.growthEnabled){const result=programmeCommand(d,v,'planetary-scale-toggle',prior);
   if(result.blocked||result.unavailable)return {blocked:`The purchase is settled but optional growth still needs resuming: ${result.blocked||result.unavailable}`};}
 }
 if(p.status==='purchased')m.lastFundedPurchase={action:p.action,payload:p.payload,districtId:p.actualPayerDistrictId||p.districtId,costKg:p.paidCostKg??p.amount,paidAt:p.paidAt};
 else m.lastFundingChange={action:p.action,oldDistrictId:p.districtId,at:d.state.elapsed,reason:p.supersededReason||'The native next-purchase payer changed; its obsolete store target was cleared.'};
 delete m.purchaseFunding;
 return {phase:p.status==='purchased'?'funded-regional-purchase':'refresh-native-purchase-payer',working:true};
}
export function advancePurchaseFunding(d,v){
 const m=d.record.progress.planetaryProgramme,p=m.purchaseFunding;if(!p)return null;
 if(p.status==='purchased'||p.status==='superseded')return clearPurchaseFunding(d,v);
 if(p.action==='planetary-scale-link-grow'){
  const link=rows(v.planetaryScale?.links).find(x=>x.id===p.payload.linkId);
  if(link&&p.payload.capacityKgPerSecond>link.designCapacityKgPerSecond*2){p.status='superseded';p.supersededReason='An old end-state artery request was replaced by staged capacity based on current paid anatomy.';return clearPurchaseFunding(d,v);}
 }
 const q=quote(d,v,p.action,p.payload),district=rows(v.planetaryScale?.districts).find(x=>x.id===p.districtId);
 if(q?.ok)return programmeCommand(d,v,p.action,p.payload);
 if(district&&q?.payerDistrictId!==p.districtId&&purchaseFundingPlan(p.action,p.payload,q,v.planetaryScale?.districts)){p.status='superseded';return clearPurchaseFunding(d,v);}
 if(!district||q?.payerDistrictId!==p.districtId||q?.payerRegionId!==p.regionId||!(q?.requiredCostKg>0))return {blocked:`The pending ${p.action} no longer has the same valid native funding quote: ${q?.reason||q?.message||'funding source unavailable'}. Its paid material was not spent.`};
 if(q.requiredCostKg!==p.amount)p.amount=q.requiredCostKg;
 const pause=pausePurchaseGrowth(d,v,p);if(pause)return pause;
 const target=purchaseStockpileTarget(p,district);
 if(district.stockpileTargetKg!==target)return programmeCommand(d,v,'planetary-scale-stockpile',{districtId:p.districtId,amount:target});
 // Tissue capital is not liquid savings and cannot mask an unfunded purchase.
 const progress=district.biomass;
 if(p.lastObservedProgress===undefined||progress>p.lastObservedProgress+EPS){p.lastProgressAt=d.state.elapsed;m.lastProgressAt=d.state.elapsed;}
 p.lastObservedProgress=progress;
 if(d.state.elapsed-(p.lastProgressAt??p.startedAt)>600)return {blocked:`The actual ${p.districtId} store has not progressed toward its quoted ${p.amount} kg purchase for600seconds. Inspect production, growth demand and rights; a stockpile target is not a spending floor.`};
 return {phase:'save-next-regional-purchase',working:true};
}
/** Exported for narrow contract tests; no hidden fallback mutation or ticking. */
export function programmeCommand(d,v,action,payload){
 const m=d.record.progress.planetaryProgramme,q=quote(d,v,action,payload);
 if(!q?.ok){
  const funding=!m.purchaseFunding&&purchaseFundingPlan(action,payload,q,v.planetaryScale?.districts);
  if(funding){m.purchaseFunding={...funding,startedAt:d.state.elapsed,lastProgressAt:d.state.elapsed};return programmeCommand(d,v,'planetary-scale-stockpile',{districtId:funding.districtId,amount:purchaseStockpileTarget(m.purchaseFunding,rows(v.planetaryScale?.districts).find(x=>x.id===funding.districtId))});}
  return {unavailable:q?.reason||q?.message||'No native quote is exposed for this exact public payload.'};
 }
 const key=JSON.stringify([action,payload]);
 if(m.rejected?.key===key)return {blocked:`Previously rejected public command ${action}: ${m.rejected.reason}. Inspect the native guard before resuming.`};
 const result=d.command(action,payload);
 if(!result.ok){m.rejected={key,reason:result.message,at:d.state.elapsed};return {blocked:`${action}: ${result.message}`};}
 m.lastCommand={action,payload,at:d.state.elapsed};
 const pending=m.purchaseFunding;
 if(pending&&JSON.stringify([pending.action,pending.payload])===key){pending.status='purchased';pending.paidAt=d.state.elapsed;pending.actualPayerDistrictId=q.payerDistrictId||pending.districtId;pending.paidCostKg=q.cost??q.costKg??pending.amount;return clearPurchaseFunding(d,d.view());}
 return {phase:action,working:true};
}
function issueControl(d,v,predicate){const c=controls(v).find(c=>predicate(c)&&c.quote?.ok);return c?programmeCommand(d,v,c.action,c.payload):null;}
/** Observe earned bootstrap work rather than assuming nothing happens before
 * the first regional seed. Forecasts are diagnostic only, never elapsed credit. */
export function observePlanetaryBootstrap(d,source,view){
 const m=d.record.progress.planetaryProgramme,s=d.state,rate=view.siteRates?.[source.id]||{};
 const projects=rows(s.projects).filter(p=>p.siteId===source.id||rows(p.provenance?.sources).some(x=>x.id===source.id));
 const agreements=rows(s.planetaryCivilization?.agreements).filter(a=>a.sourceSiteId===source.id);
 const current={biomass:source.biomass,capital:Object.values(source.organCosts||{}).flat().reduce((n,x)=>n+x,0),gathered:s.stats?.gathered||0,
  projects:Object.fromEntries(projects.map(p=>[p.id,{cost:p.cost||0,progress:p.progress||0}])),agreements:Object.fromEntries(agreements.map(a=>[a.id,a.progress||0]))};
 const old=m.bootstrapObservation;
 const actualFundingFlow=(rate.gather||0)+(rate.importRate||0)>0&&(rate.maintenanceFactor??1)>=.99;
 const advanced=!old||current.biomass>old.biomass+EPS||current.capital>old.capital+EPS||
  (actualFundingFlow&&current.gathered>old.gathered+EPS)||Object.entries(current.projects).some(([id,p])=>!old.projects?.[id]&&p.cost>0||p.progress>(old.projects?.[id]?.progress??0)+EPS)||
  Object.entries(current.agreements).some(([id,n])=>n>(old.agreements?.[id]??-1)+EPS);
 m.bootstrapObservation=current;
 m.bootstrapFundingRates={gatherKgPerSecond:rate.gather||0,importKgPerSecond:rate.importRate||0,maintenanceFactor:rate.maintenanceFactor??null,observedAt:s.elapsed};
 if(advanced)m.lastProgressAt=s.elapsed;
 return advanced;
}
export function advancePlanetaryProgramme(d){
 const s=d.state,profile=PLANETARY_PROGRAMMES[d.row.id];
 if(!profile)return {blocked:`No planetary programme is allocated to ${d.row.id}.`};
 const m=d.record.progress.planetaryProgramme??={version:1,startedAt:s.elapsed,purpose:profile.purpose};
 if((s.campaign?.act||0)<4)return {phase:'await-continental-campaign',working:true};
 if(s.event||s.lifeStory?.pending||s.livingEarthStory?.pending||s.earthPressureStory?.pending)return {phase:'await-native-decision',working:true};
 if(s.hungerSovereignty?.strategy!==d.row.strategy||s.hungerSovereignty?.government!==d.row.government)return {phase:'await-earned-original-pair',working:true};
 if(s.elapsed-(m.startedAt||0)>65000)return {blocked:'Planetary programme exceeded its 65,000-second native simulation budget; inspect the retained checkpoint rather than replaying commands.'};
 if(s.elapsed<(m.nextDecisionAt||0))return {phase:m.phase||'operate-standing-programme',working:true};
 m.nextDecisionAt=s.elapsed+10;
 let v=d.view();
 let ps=v.planetaryScale,cs=v.planetaryCivilization,rt=v.regionalTransport;
 if(!ps?.available||!cs)return {blocked:'The native planetary region or civilization view is unavailable at Act IV.'};
 const available=rows(ps.regions),ds=rows(ps.districts),agreements=rows(cs.agreements);
 if(!m.sourceId){
  const local=available.filter(r=>r.siteId&&s.sites.some(t=>t.id===r.siteId&&t.owned&&!t.ruined&&t.health>=.9)&&r.areaKm2>=5000)
   .sort((a,b)=>(b.population||0)-(a.population||0));
  if(!local.length)return {blocked:'The baseline has no healthy commanded terrestrial region large enough for a landscape network. Earn a real populated foothold before starting this programme.'};
  m.sourceId=local[0].siteId;m.route=planetaryProgrammeRoute(d.row.id,local[0],available);m.regionIds=m.route.regionIds;
 }
 const source=s.sites.find(t=>t.id===m.sourceId);
 if(!m.route){const origin=available.find(r=>r.siteId===m.sourceId);if(!origin)return {blocked:'The saved funding region is missing.'};m.route=planetaryProgrammeRoute(d.row.id,origin,available);m.regionIds=m.route.regionIds;}
 if(d.row.id==='parasitism-dominion'&&m.route.domainIds.length<2){const origin=available.find(r=>r.siteId===m.sourceId);m.route=planetaryProgrammeRoute(d.row.id,origin,available);m.regionIds=m.route.regionIds;}
 if(d.row.id==='migratory-unified'&&!m.route.launchPortId){m.route=migrationLaunchRoute(m.route,available,rt?.orders);m.regionIds=m.route.regionIds;}
 const regionIds=m.regionIds;
 const developmentOrder=d.row.id==='migratory-unified'?[m.route.launchPortId,...m.route.launchPath.slice(1,-1).reverse(),...regionIds.filter(id=>!m.route.launchPath.includes(id))]:regionIds;
 // Receiving-side native construction proceeds in parallel with the existing departure network.
 if(d.row.id==='migratory-unified'&&!developmentOrder.includes(m.route.departureRegionId))developmentOrder.push(m.route.departureRegionId);
 if(!source?.owned||source.ruined||source.health<.9)return {blocked:`The actual funding body ${m.sourceId} is unavailable or unhealthy.`};
 // Civilization view quotes are scoped to the inspected native body.
 if(s.selectedSite!==m.sourceId){const result=d.command('life-finale-inspect',{siteId:m.sourceId});if(!result.ok)return {blocked:result.message};v=d.view();ps=v.planetaryScale;cs=v.planetaryCivilization;rt=v.regionalTransport;}
 const initialCorePaid=['cultivation','circulation','cognition'].every(role=>ds.some(x=>x.regionId===`site:${m.sourceId}`&&x.role===role&&x.capitalKg>=500));
 const rate=v.siteRates?.[m.sourceId]||{};
 const basicFoundation=[['collector',4],['feeder',2],['heart',1],['conduit',2],['senses',1],['cortex',1],['nursery',1]].every(([id,n])=>(source.organs?.[id]||0)>=n);
 m.bootstrapFunding={sourceId:m.sourceId,reserveFloor:3000,active:!initialCorePaid};
 if(basicFoundation&&source.health>=.9&&(rate.maintenanceFactor||0)>=.99&&(rate.powerFactor||0)>=.99&&(rate.gather||0)+(rate.importRate||0)>0)m.ownsDevelopment=true;
 if(!initialCorePaid){
  observePlanetaryBootstrap(d,source,v);
  // A voluntary civic contribution is useful later, but must not drain the
  // first seed's actual operating cash before the new network exists.
  const support=rows(cs.supportOrders).find(o=>o.sourceSiteId===m.sourceId&&o.enabled);
  if(support){const result=programmeCommand(d,v,'civilization-support-stop',{id:support.id});if(!result.unavailable)return result;}
  if(source.reserve<3000){const result=d.command('reserve',{siteId:m.sourceId,value:3000});if(!result.ok)return {blocked:`Protecting actual seed finance: ${result.message}`};return {phase:'fund-regional-bootstrap',working:true};}
  if(!source.importPriority){const result=d.command('supply',{siteId:m.sourceId});if(!result.ok)return {blocked:`Routing actual seed finance: ${result.message}`};return {phase:'route-regional-bootstrap',working:true};}
 }
 if(d.row.id==='migratory-unified'&&['resource-assisted-functional-not-earned','fixture-assisted-functional-not-earned'].includes(d.record.validationMode)){
  const bank=ds.find(x=>x.regionId===m.route.launchPortId&&x.role==='cultivation'),port=bank&&s.sites.find(t=>t.id===bank.sourceSiteId);
  if(bank&&port&&bank.regionId===`site:${port.id}`&&bank.biomass<10000){
   if(port.biomass<10000)grantSiteBiomass(d,{siteId:port.id,amount:10000-port.biomass,reason:'Fund the exact native 10,000 kg local regional supply package for launch-corridor construction; growth and all public transfers remain native.'});
   const supplied=programmeCommand(d,v,'planetary-scale-supply',{districtId:bank.id,amount:10000});if(!supplied.unavailable)return supplied;
  }
 }
 const funded=advancePurchaseFunding(d,v);if(funded)return funded;
 const deferred=[];
 const attempt=(action,payload)=>{const result=programmeCommand(d,v,action,payload);if(result.unavailable){deferred.push(`${action}: ${result.unavailable}`);return null;}return result;};
 // Once a legal route exists, operate paid evacuation before optional network upgrades.
 if(d.row.strategy==='migratory'){
  const endpoints=eligibleMigrationEndpoints(m.route,available,rt?.orders);
  if(endpoints.reason){deferred.push(endpoints.reason);}else{
  const {fromId,toId}=endpoints;
  if(!agreements.some(a=>a.regionId===fromId&&a.kind==='evacuation'&&live(a))){const result=attempt('civilization-negotiate',{regionId:fromId,sourceSiteId:m.sourceId,kind:'evacuation',inspection:true,withdrawal:true});if(result)return result;}
  const assisted=['resource-assisted-functional-not-earned','fixture-assisted-functional-not-earned'].includes(d.record.validationMode);
  const batches=rows(rt?.batches).filter(b=>b.location===fromId||rows(rt?.orders).some(o=>o.batchId===b.id&&o.fromId===fromId));
  const hulls=batches.reduce((n,b)=>n+b.count,0),goalHulls=assisted?50:10;
  // Test funding permits parallel real hulls; keep the original paid batch.
  if(hulls<goalHulls){const result=attempt('regional-fleet-build',{regionId:fromId,count:goalHulls-hulls});if(result)return result;}
  for(const batch of batches.filter(b=>!rows(rt?.orders).some(o=>o.batchId===b.id))){
   const consent=agreements.find(a=>a.regionId===fromId&&a.kind==='evacuation'&&a.status==='active');
   const consentingRemaining=Math.max(0,(consent?.people||0)-(consent?.departed||0));
   const amount=assisted?batch.count*20000:1000000;
   if(consentingRemaining<amount)deferred.push(`${fromId}: the programme needs ${amount} unspent, explicitly consenting departures`);
   const option=consentingRemaining>=amount&&rows(rt.routeOptions).find(o=>o.payload.batchId===batch.id&&o.payload.fromId===fromId&&o.payload.toId===toId&&o.payload.kind==='evacuate'&&!o.quote.reason&&(o.quote.danger===0||o.quote.protection?.coverage>=1)&&o.quote.receivingHousing>=(assisted?500000:1000000));
   if(option){const result=attempt('regional-order',{...option.payload,amount,protection:option.quote.danger===0?'auto':'require'});if(result)return result;}
  }
 }
 }
 // Real pending passengers justify paying for the already-built corridor pumps,
 // instead of sizing freight arteries only from the farms' current exports.
 if(d.row.id==='migratory-unified'&&['resource-assisted-functional-not-earned','fixture-assisted-functional-not-earned'].includes(d.record.validationMode)&&rows(rt?.orders).some(o=>o.kind==='evacuate'&&o.status==='loading')){
  for(let i=1;i<m.route.launchPath.length;i++){
   const a=m.route.launchPath[i-1],b=m.route.launchPath[i];
   const link=rows(ps.links).find(l=>[l.fromId,l.toId].includes(a)&&[l.fromId,l.toId].includes(b));
   if(!link)continue;
   const pump=id=>ds.filter(x=>x.regionId===id&&x.role==='circulation'&&x.rightsValid&&x.operating).reduce((n,x)=>n+x.areaKm2*x.health*x.operatingFactor*10000,0);
   const ceiling=Math.min(120000,pump(a),pump(b));
   for(const capacityKgPerSecond of [120000,100000,80000,60000,40000,20000]){
    if(capacityKgPerSecond>ceiling||capacityKgPerSecond<=link.designCapacityKgPerSecond)continue;
    const payload={linkId:link.id,capacityKgPerSecond};
    if(quote(d,v,'planetary-scale-link-grow',payload)?.ok){const result=attempt('planetary-scale-link-grow',payload);if(result)return result;}
   }
  }
 }

 for(const regionId of developmentOrder){
  const regionalSourceId=migrationRegionalSource(d.row.id,regionId,m.route,available,s.sites,m.sourceId);
  const r=available.find(r=>r.id===regionId);if(!r?.discovered){const edge=m.route.edges.find(([,to])=>to===regionId);if(edge){const result=attempt('planetary-scale-survey',{fromId:edge[0],toId:edge[1]});if(result)return result;}deferred.push(`${regionId}: paid regional contact is not yet established`);continue;}
  if(profile.mode==='occupation'&&!rows(cs.regions).find(r=>r.regionId===regionId)?.occupation){const result=attempt('civilization-occupy',{regionId,sourceSiteId:m.sourceId});if(result)return result;continue;}
  const kinds=profile.kind?[...new Set([profile.kind,'service'])]:[];
  for(const kind of kinds)if(!agreements.some(a=>a.regionId===regionId&&a.kind===kind&&live(a))){const result=attempt('civilization-negotiate',{regionId,sourceSiteId:regionalSourceId,kind,inspection:true,withdrawal:true});if(result)return result;}
  const parallelReceiver=d.row.id==='migratory-unified'&&m.route.launchCorridorIds?.includes(regionId);
  const coreReady=['circulation','cognition'].every(role=>ds.some(d=>d.regionId===regionId&&d.role===role&&(parallelReceiver?d.operatingFactor>=.99&&d.health>=.99:d.areaKm2>=10)));
  const desiredRoles=programmeRoles(d.row.id,profile,regionId,m.route);
  for(const role of desiredRoles){
   if(!['cultivation','circulation','cognition'].includes(role)&&!coreReady)continue;
   const existing=ds.find(d=>d.regionId===regionId&&d.role===role);
   if(!existing){
    const exact={regionId,sourceSiteId:regionalSourceId,role,mode:profile.mode};
    const c=controls(v).find(c=>c.action==='planetary-scale-seed'&&c.payload.regionId===regionId&&c.payload.role===role&&c.payload.mode===profile.mode&&c.payload.sourceSiteId===regionalSourceId);
    const result=attempt('planetary-scale-seed',c?.payload||exact);if(result)return result;
   }else{
    const target=roleTarget(profile,role,regionId,m.route);
    if(existing.targetAreaKm2<target||(d.row.id==='migratory-unified'&&m.route.launchCorridorIds?.includes(regionId)&&existing.targetAreaKm2>target&&existing.areaKm2<target)){const result=attempt('planetary-scale-grow',{districtId:existing.id,targetAreaKm2:target});if(result)return result;}
   }
  }
 }
 // Local closed-loop adaptation is paid physical infrastructure, not a
 // replacement of the original global feeding strategy. Later growth is not free.
 if(d.row.strategy!=='cultivation'&&d.row.id!=='migratory-unified')for(const district of ds.filter(x=>regionIds.includes(x.regionId)&&x.role==='cultivation')){
  const areaKm2=[10,100,1000,2000].filter(n=>n<=district.areaKm2+EPS&&n>(district.adaptationTargetAreaKm2||0)+EPS).at(-1);
  if(areaKm2&&!(district.adaptationStockKg>EPS)){
   const result=attempt('planetary-scale-adapt',{districtId:district.id,areaKm2});if(result)return result;
  }
 }
 // Every interregional edge has its own rights, capital and actual throughput.
 for(const [fromId,toId] of (d.row.id==='migratory-unified'?[...m.route.edges].reverse():m.route.edges)){
  const link=rows(ps.links).find(l=>(l.fromId===fromId&&l.toId===toId)||(l.fromId===toId&&l.toId===fromId));
  if(!link){
   // A real port-side seed can fund the same undirected artery in reverse.
   // Prefer it only on the final port edge, not a reroute of any passengers.
   const receiverBank=ds.find(x=>x.regionId===toId&&x.role==='cultivation');
   const reverse=d.row.id==='migratory-unified'&&receiverBank&&(!ds.some(x=>x.regionId===fromId&&x.role==='cultivation')||toId===m.route.launchPortId);
   const result=attempt('planetary-scale-link',{fromId:reverse?toId:fromId,toId:reverse?fromId:toId,sourceSiteId:reverse?receiverBank.sourceSiteId:m.sourceId,mode:profile.mode});if(result)return result;
  }
  else {const capacityKgPerSecond=stagedArteryCapacity(link,ds);if(capacityKgPerSecond>link.designCapacityKgPerSecond){const result=attempt('planetary-scale-link-grow',{linkId:link.id,capacityKgPerSecond});if(result)return result;}}
 }
 if(initialCorePaid&&profile.mode!=='occupation')for(const regionId of regionIds){
  if(!rows(cs.supportOrders).some(o=>o.regionId===regionId)){
   const result=issueControl(d,v,c=>c.action==='civilization-support'&&c.payload.regionId===regionId&&c.payload.sourceSiteId===m.sourceId);if(result)return result;
  }
 }
 if(d.row.strategy==='conversion'){
  const living=rows(s.planetaryScale?.transfers).filter(t=>t.outcome==='voluntary').reduce((n,t)=>n+(t.livingPopulation||0),0);
  if(living<1000000)for(const regionId of [...regionIds].reverse()){
   if(!ds.some(x=>x.regionId===regionId&&x.role==='circulation'&&x.areaKm2>=20))continue;
   const result=issueControl(d,v,c=>c.action==='civilization-integrate'&&c.payload.mode==='voluntary'&&c.payload.regionId===regionId&&c.payload.sourceSiteId===m.sourceId);if(result)return result;
  }
 }

 const reliance=planCooperativeReliance(d.row.id,m.route,v,m.sourceId,d.record.progress.planetaryAcceptance?.relianceDemonstrated,s.elapsed);
 if(reliance.blocked)return {blocked:reliance.blocked};
 if(d.row.id==='cultivation-partnership')m.relianceStatus={historicallyDemonstrated:reliance.historicalReliance,currentDependentPeople:reliance.currentDependentPeople,demonstratedAt:reliance.historicalReliance?d.record.progress.planetaryAcceptance.relianceDemonstrated.elapsed:null};
 for(const proposal of reliance.proposals){const result=attempt(proposal.action,proposal.payload);if(result)return result;}
 deferred.push(...rows(reliance.waiting));
 const intendedShape=programmeShapeOperating(d.row.id,profile,regionIds,m.route,ds);
 const adapted=d.row.strategy==='cultivation'||ds.filter(x=>regionIds.includes(x.regionId)&&x.role==='cultivation').every(x=>(x.adaptationAreaKm2||0)+EPS>=x.areaKm2);
 const materialReach=available.filter(r=>regionIds.includes(r.id)).reduce((n,r)=>n+(r.servedPopulation||0),0);
 let outcomeReady=materialReach>=100000000&&regionIds.every(id=>id===m.route.launchPortId&&available.find(r=>r.id===id)?.population===0||(available.find(r=>r.id===id)?.servedPopulation||0)>0);
 if(d.row.id==='cultivation-partnership')outcomeReady&&=m.route.domainIds.length>=3&&m.route.domainIds.every(id=>(available.find(r=>r.id===id)?.servedPopulation||0)>=25000000);
 if(profile.mode==='occupation'){
  const occupied=rows(cs.regions).filter(r=>regionIds.includes(r.regionId)&&r.occupation?.status==='active'&&r.occupation.service>=.9&&r.occupation.paid>600&&r.controlledPopulation>=10000000);
  outcomeReady&&=occupied.length>=2&&occupied.reduce((n,r)=>n+r.controlledPopulation,0)>=50000000;
 }
 if(d.row.strategy==='conversion')outcomeReady&&=rows(s.planetaryScale?.transfers).filter(t=>t.outcome==='voluntary').reduce((n,t)=>n+(t.livingPopulation||0),0)>=1000000&&!rows(s.planetaryScale?.transfers).some(t=>['forced','fatal'].includes(t.outcome));
 if(d.row.strategy==='migratory')outcomeReady&&=rows(rt?.orders).filter(o=>o.kind==='evacuate').reduce((n,o)=>n+o.delivered,0)>=1000000&&rows(rt?.orders).filter(o=>o.kind==='evacuate').reduce((n,o)=>n+o.trips,0)>=2;
 // This is a programme-specific shape gate, NOT independent acceptance or a
 // completion certificate. The wrapper still requires sustained native evidence.
 const migrationFunctionalReady=d.row.id==='migratory-unified'&&outcomeReady;
 // Actual completed protected voyages and the independent current offworld proof,
 // not an oversized six-role template in unrelated Europe, establish migration.
 if((migrationFunctionalReady||intendedShape&&adapted&&outcomeReady)&&reliance.ready){m.phase='intended-programme-operating';return {phase:m.phase,programmeReady:true,working:true};}
 const measure=ds.reduce((n,x)=>n+x.capitalKg+(x.adaptationCapitalKg||0)+x.servedPopulation,0)+rows(rt?.orders).reduce((n,o)=>n+o.delivered*80,0)+rows(s.planetaryScale?.transfers).reduce((n,t)=>n+(t.livingPopulation||0),0);
 if(m.lastMeasure===undefined||measure>m.lastMeasure+EPS){m.lastMeasure=measure;m.lastProgressAt=s.elapsed;}
 m.phase='operate-standing-programme';m.waitingReasons=deferred.slice(0,8);
 if(s.elapsed-(m.lastProgressAt??m.startedAt)>600)return {blocked:`No paid regional production, physical growth or arrivals progressed for 600 seconds. ${deferred.join(' | ')||'Inspect the actual regional operating constraints.'}`};
 return {phase:m.phase,working:true};
}
