import { withdrawFoodCondition, holdFoodCondition, resolveFoodCondition, foodTreatmentWorkFactor, loseFoodCondition, returnFoodCondition, foodSourceIsolated } from './food-vulnerability.js';
import { isArchivedCommunityHunt, validateResolvedHuntLinks } from './community-hunt-archive.js';
import {nativeNamedHouseholdPopulation} from './named-household-identity.js';
import {hungerIncorporationNativePopulation,hungerIncorporationTransportReserved} from './hunger-incorporation.js';
import {recordLifeAccountOutcome} from './life-account.js';
import {localHabitatCommunityFood} from './local-habitat.js';
import {distributedBodyOperatingCount} from './distributed-body.js';

/** Native source residents, living custody and raw meals each have one holder.
 * A receipt records a transition, never a second population or material debit. */
export const COMMUNITY_HUNT_RAW_KG_PER_PERSON=45;
const LIMIT=8192,HELD_LIMIT=32,HISTORY_VIEW=64,RETURN_SECONDS=30,YIELD=.83;
const rows=x=>Array.isArray(x)?x:[], records=s=>rows(s.communityHuntLedger?.records),holders=s=>rows(s.communityHuntLedger?.digestion);
const at=(s,id)=>rows(s.sites).find(t=>t.id===id),find=(s,id)=>records(s).find(r=>r.caseId===id),caseFor=(s,id)=>rows(s.communityHunting?.cases).find(c=>c.id===id);
const live=t=>!!t?.owned&&!t.ruined&&t.health>0&&!['sibling','mother'].includes(t.owner),time=s=>s.elapsed||0;
const yes=(message='',extra={})=>({ok:true,message,...extra}),no=(message,extra={})=>({ok:false,message,reason:message,...extra});
const finite=x=>Number.isFinite(x)&&x>=0,whole=x=>Number.isSafeInteger(x)&&x>=0;
const nativeId=id=>typeof id==='string'&&/^community-hunt-[1-9]\d*$/.test(id)&&id.length<=160;
const receiptFor=r=>({sourceSystem:'community-hunts',sourceId:r.caseId,eventId:'consumed',at:r.resolvedAt,siteId:r.bodySiteId,domainId:null,outcome:'consumed',people:r.count,coercive:true,legacyLossRef:null});
const receipts=s=>rows(s.lifeAccount?.receipts).filter(e=>e.sourceSystem==='community-hunts');
const matchesCase=(c,r)=>!!c&&c.external===false&&c.communityId===r.communityId&&c.bodySiteId===r.bodySiteId&&c.count===r.count;
function sync(s,t){for(const city of rows(s.campaign?.cities).filter(c=>c.siteId===t.id))city.population=t.population;if(t.id==='metropolis'&&s.campaign?.city)s.campaign.city.population=t.population;}
export const createCommunityHuntLedger=()=>({version:1,records:[]});
export const communityHuntLivingPopulation=s=>records(s).reduce((n,r)=>n+r.remaining,0);
export const communityHuntHeldMaterial=s=>holders(s).reduce((n,h)=>n+h.gutKg,0);
// Only accessible raw input may relax the engine’s protected-ground bound.
export const communityHuntGutAt=(s,siteId)=>live(at(s,siteId))&&distributedBodyOperatingCount(s,siteId,'feeder')>0?(holders(s).find(h=>h.siteId===siteId)?.gutKg||0):0;
export function communityHuntCapacityReason(s){return records(s).length>=LIMIT?'The exact custody history is full. Existing people and receipts remain preserved.':records(s).filter(r=>r.remaining>0).length>=HELD_LIMIT?'Resolve an existing living cohort before taking another group.':'';}
export function communityHuntAvailable(s,communityId){
 const t=at(s,communityId);if(!t||!whole(t.population)||communityHuntCapacityReason(s))return 0;
 return Math.max(0,Math.floor(t.population-nativeNamedHouseholdPopulation(s,t.id)-hungerIncorporationNativePopulation(s,t)-hungerIncorporationTransportReserved(s,t)-rows(s.settlements?.cohorts).filter(c=>c.location==='site'&&c.siteId===t.id).reduce((n,c)=>n+c.count,0)));
}
export function communityHuntCapture(s,{caseId,communityId,bodySiteId,count}={}){
 if(isArchivedCommunityHunt(s,caseId)||find(s,caseId)||receipts(s).some(e=>e.sourceId===caseId))return no('This encounter already has an authoritative custody outcome.',{duplicate:true});
 const source=at(s,communityId),body=at(s,bodySiteId),c=caseFor(s,caseId);
 if(!nativeId(caseId)||!matchesCase(c,{communityId,bodySiteId,count})||c.outcome!==null)return no('Capture requires the exact unresolved native community encounter.');
 if(!source||source.owned||!source.owner||['sibling','mother'].includes(source.owner)||source.ruined||source.id===bodySiteId)return no('The original human community is no longer an eligible source.');
 if(!live(body))return no('A surviving held body must receive the living captives.');
 const full=communityHuntCapacityReason(s);if(full)return no(full);
 if(!whole(count)||count<1||count>3||count>communityHuntAvailable(s,communityId))return no('No unreserved whole people remain for this exact encounter.');
 const r={caseId,communityId,bodySiteId,count,remaining:count,processed:0,released:0,state:'held',capturedAt:time(s),resolvedAt:null,rawInputKg:0,witness:null};
 s.communityHuntLedger??=createCommunityHuntLedger();source.population-=count;sync(s,source);s.communityHuntLedger.records.push(r);
 return yes(`${count} people are held alive. No food or death has been credited.`,{count,record:structuredClone(r)});
}
function heldReason(s,r,c=caseFor(s,r?.caseId)){
 if(!r||r.state!=='held'||r.remaining!==r.count)return 'This encounter has no unresolved living captive cohort.';
 if(r.hiddenBodyId)return 'These living people are reserved in an actual concealed parasite body; resolve that body rather than processing the same people twice.';
 return !matchesCase(c,r)||c.outcome!=='captured'?'The encounter and its exact living custody record disagree.':'';
}
function processReason(s,r,c,body){
 const why=heldReason(s,r,c);if(why)return why;
 if(r.returnJourney)return 'These survivors have left restraint. Their physical return must finish; they cannot be processed remotely.';
 if(!live(body))return 'The receiving body has been lost. Release or rescue these living people; loss cannot turn them into food.';
 if(s.localHabitat?.siteId===r.bodySiteId)return !s.localHabitat.started||!finite(s.localHabitat.gutKg)?'Restore the actual local digestive holder before processing captives.':'';
 return distributedBodyOperatingCount(s,body,'feeder')<=0?'Grow or wake an actual feeding organ at this holding body before processing.':'';
}
export function communityHuntProcessReason(s,caseId){const r=find(s,caseId);return processReason(s,r,caseFor(s,caseId),at(s,r?.bodySiteId));}
export function communityHuntProcess(s,{caseId}={}){
 const why=communityHuntProcessReason(s,caseId);if(why)return no(why);
 const r=find(s,caseId),resolvedAt=time(s),rawInputKg=r.count*COMMUNITY_HUNT_RAW_KG_PER_PERSON;
 const candidate={...s,localHabitat:s.localHabitat?{...s.localHabitat}:undefined,lifeAccount:s.lifeAccount?structuredClone(s.lifeAccount):s.lifeAccount};
 const recorded=recordLifeAccountOutcome(candidate,receiptFor({...r,resolvedAt}));
 if(!recorded.ok||recorded.duplicate)return no(recorded.message||'This exact consumption receipt already exists.');
 if(s.localHabitat?.siteId===r.bodySiteId){if(!localHabitatCommunityFood(candidate,rawInputKg))return no('The existing digestive holder rejected the raw material.');s.localHabitat=candidate.localHabitat;}
 else {s.communityHuntLedger.digestion??=[];let h=holders(s).find(h=>h.siteId===r.bodySiteId);if(!h){h={siteId:r.bodySiteId,inputKg:0,gutKg:0,assimilatedKg:0,wasteKg:0,lostKg:0};s.communityHuntLedger.digestion.push(h);}h.inputKg+=rawInputKg;h.gutKg+=rawInputKg;}
 s.lifeAccount=candidate.lifeAccount;Object.assign(r,{remaining:0,processed:r.count,state:'processed',resolvedAt,rawInputKg});
 return yes(`${r.count} people died. ${rawInputKg} kg entered this body's digestion, not usable reserves.`,{count:r.count,rawInputKg,record:structuredClone(r)});
}
export function communityHuntNeuralRetentionReason(s,caseId){const r=find(s,caseId),why=heldReason(s,r);return why|| (r.returnJourney?'These people have left restraint; their actual return journey owns them.':!live(at(s,r.bodySiteId))?'The actual holding body must survive to retain this cohort.':'');}
export function communityHuntIncorporate(s,{caseId}={}){
 const reason=communityHuntNeuralRetentionReason(s,caseId);if(reason)return no(reason);const r=find(s,caseId),event={sourceSystem:'community-hunts',sourceId:caseId,eventId:'incorporated',at:time(s),siteId:r.bodySiteId,domainId:null,outcome:'unified-living',people:r.count,coercive:true,legacyLossRef:null},candidate={...s};
 const recorded=recordLifeAccountOutcome(candidate,event);if(!recorded.ok||recorded.duplicate)return no(recorded.message||'This cohort already has an identity outcome.');
 s.lifeAccount=candidate.lifeAccount;Object.assign(r,{remaining:0,state:'incorporated',resolvedAt:time(s)});return yes('The exact held cohort becomes retained living neural tissue. Its identities end; no food is credited.',{people:r.count,count:r.count,siteId:r.bodySiteId,communityId:r.communityId,receipt:event});
}
/** The engine supplies its already energy-allocated raw gathering budget. The
 * meal takes priority within that SAME capacity; remaining throughput can feed
 * from terrain. No second feeder, power grant, or global biomass credit exists. */
export function communityHuntDigestionQuote(s,t,rawGatherRate,dt=.25){
 const gut=communityHuntGutAt(s,t?.id);if(!live(t)||!gut||s.localHabitat?.siteId===t.id)return null;
 const budget=(finite(rawGatherRate)?rawGatherRate:0)*foodTreatmentWorkFactor(s,`site:${t.id}`),seconds=Number.isFinite(dt)&&dt>0?dt:.25;
 const digestionKgPerSecond=distributedBodyOperatingCount(s,t,'feeder')>0?Math.min(gut/seconds,budget):0;
 const extractionKgPerSecond=foodSourceIsolated(s,`site:${t.id}:ecology`)?0:Math.max(0,budget-digestionKgPerSecond);
 return {siteId:t.id,digestionKgPerSecond,extractionKgPerSecond,usableKgPerSecond:digestionKgPerSecond*YIELD+extractionKgPerSecond,yield:YIELD,heldKg:gut};
}
export function communityHuntHarvest(s,t,q,dt,api={}){
 const h=holders(s).find(h=>h.siteId===t?.id);if(!h||!q||q.siteId!==t.id||!live(t)||!Number.isFinite(dt)||dt<=0)return false;
 const raw=Math.min(h.gutKg,Math.max(0,q.digestionKgPerSecond)*dt),terrain=foodSourceIsolated(s,`site:${t.id}:ecology`)?0:Math.min(t.feedstock,Math.max(0,q.extractionKgPerSecond)*dt),meal=resolveFoodCondition(s,{holderKey:`community-gut:${t.id}`,rawKg:raw,massBefore:h.gutKg,baseUsableKg:raw*YIELD,digestorId:`site:${t.id}`,siteId:t.id},api.foodVulnerabilityApi||api),ground=resolveFoodCondition(s,{sourceKey:`site:${t.id}:ecology`,rawKg:terrain,massBefore:t.feedstock,baseUsableKg:terrain,digestorId:`site:${t.id}`,siteId:t.id},api.foodVulnerabilityApi||api),usable=meal.usableKg;
 h.gutKg=Math.max(0,h.gutKg-raw);h.assimilatedKg+=usable;h.wasteKg+=raw-usable;t.feedstock-=terrain;t.biomass+=usable+ground.usableKg;s.stats.gathered+=usable+ground.usableKg;s.totalGathered+=usable+ground.usableKg;return true;
}
function accepts(t,count){return !!t&&whole(t.population)&&t.population<=1e10-count;}
function receiving(t,count){return accepts(t,count)&&!t.owned&&!t.ruined&&!!t.owner&&!['sibling','mother'].includes(t.owner);}
const position=r=>r.returnJourney?.path[r.returnJourney.edgeIndex]||r.bodySiteId;
function walkingPath(s,fromId,toId){
 const sites=new Map(rows(s.sites).map(t=>[t.id,t])),queue=[[fromId]],seen=new Set([fromId]);
 for(let i=0;i<queue.length;i++){const path=queue[i],t=sites.get(path.at(-1));if(path.at(-1)===toId)return path;if(path.length>=3)continue;
  for(const id of rows(t?.neighbors||t?.connections)){const next=sites.get(id);if(!next||next.ruined||next.act===5||(next.act||1)>(s.campaign?.act||1)||seen.has(id))continue;seen.add(id);queue.push([...path,id]);}}
 return null;
}
function rescueOptions(s,r){
 if(!r||r.state!=='held')return [];
 const from=position(r),options=(r.returnJourney?.status==='blocked'?[]:rows(s.sites)).filter(t=>receiving(t,r.count)).map(t=>({siteId:t.id,name:t.name||t.id,path:walkingPath(s,from,t.id)})).filter(o=>o.path).sort((a,b)=>(a.siteId===r.communityId?-1:b.siteId===r.communityId?1:a.path.length-b.path.length||a.siteId.localeCompare(b.siteId)));
 // Escape is local, not a fabricated remote settlement or unlocated new cohort.
 const local=at(s,from);if(accepts(local,r.count)&&!options.some(o=>o.siteId===from))options.push({siteId:from,name:`Survivors at ${local.name||from}`,path:[from],localEscape:true});
 return options.map(o=>({...o,duration:Math.max(0,o.path.length-1)*RETURN_SECONDS}));
}
export const communityHuntRescueOptions=(s,caseId)=>rescueOptions(s,find(s,caseId));
function releaseReason(s,r,c){const why=heldReason(s,r,c);if(why)return why;if(r.returnJourney?.status==='travelling')return 'The same living group is already returning along its recorded route.';return rescueOptions(s,r).length?'':'No existing native place can receive this whole cohort. The living people remain accounted for.';}
export function communityHuntReleaseReason(s,caseId){const r=find(s,caseId);return releaseReason(s,r,caseFor(s,caseId));}
function arrive(s,r,destination,api){
 destination.population+=r.remaining;sync(s,destination);const resolvedAt=time(s);
 Object.assign(r,{remaining:0,released:r.count,state:'released',resolvedAt,releaseDestinationId:destination.id,witness:{communityId:r.communityId,bodySiteId:r.bodySiteId,people:r.count,at:resolvedAt,alive:true}});
 if(r.returnJourney)r.returnJourney.status=destination.id===r.returnJourney.destinationId?'arrived':'escaped';api?.onReleased?.(s,r);
 return yes(`${r.count} survivors reached ${destination.name||destination.id} alive. No food or death was credited.`,{count:r.count,witness:structuredClone(r.witness),record:structuredClone(r)});
}
export function communityHuntRelease(s,{caseId,destinationId}={}){
 const why=communityHuntReleaseReason(s,caseId);if(why)return no(why);
 const r=find(s,caseId),options=rescueOptions(s,r),q=destinationId?options.find(o=>o.siteId===destinationId):options[0];if(!q)return no('Choose an actual reachable receiving community or local escape.');
 if(q.path.length===1)return arrive(s,r,at(s,q.siteId));
 r.returnJourney={destinationId:q.siteId,path:q.path,edgeIndex:0,progress:0,duration:RETURN_SECONDS,startedAt:time(s),lastTickAt:time(s),status:'travelling'};
 return yes(`${r.count} living people leave restraint. Their ${q.duration}-second walk must reach ${q.name} before its census receives them.`,{count:r.count,pending:true,record:structuredClone(r)});
}
export function communityHuntLedgerTick(s,dt,api={}){
 if(!Number.isFinite(dt)||dt<=0)return;
 for(const r of records(s)){const j=r.returnJourney;if(r.state!=='held'||j?.status!=='travelling')continue;
  let remaining=Math.min(dt,Math.max(0,time(s)-j.lastTickAt));j.lastTickAt=time(s);
  while(remaining>0&&j.status==='travelling'){
   const from=at(s,j.path[j.edgeIndex]),next=at(s,j.path[j.edgeIndex+1]),destination=at(s,j.destinationId);
   if(!next||next.ruined||!rows(from?.neighbors||from?.connections).includes(next.id)||!receiving(destination,r.count)){j.status='blocked';api.note?.(s,'The survivors’ return route was interrupted. They remain alive at their last reached place; choose a new destination or local escape.','warning');break;}
   const used=Math.min(remaining,j.duration-j.progress);j.progress+=used;remaining-=used;
   if(j.progress+1e-9<j.duration)break;
   j.edgeIndex++;j.progress=0;
   if(j.edgeIndex===j.path.length-1){arrive(s,r,destination,api);break;}
  }
 }
}
/** Body loss releases living restraint, never turns its people into material.
 * Remote raw meals are irreversible lost input; restoring a body cannot replay
 * them. Local gut loss belongs to localHabitatBodyLost, not this owner. */
export function communityHuntBodyLost(s,siteId,api={}){
 let rescued=0;for(const r of records(s)){if(r.state!=='held'||r.bodySiteId!==siteId||r.returnJourney||r.hiddenBodyId)continue;const result=communityHuntRelease(s,{caseId:r.caseId,destinationId:r.bodySiteId});if(result.ok){rescued+=r.count;if(!result.pending)api.onReleased?.(s,r);}}
 const h=holders(s).find(h=>h.siteId===siteId);if(h?.gutKg){loseFoodCondition(s,`community-gut:${siteId}`,h.gutKg,h.gutKg);h.lostKg+=h.gutKg;s.stats.lost=(s.stats.lost||0)+h.gutKg;h.gutKg=0;}
 if(rescued)api.note?.(s,`${rescued} people escaped the destroyed restraint alive. They join the native census at that same place, not a distant home; no travel or food is invented.`,'story');return rescued;
}
export function communityHuntLedgerView(s){
 if(!s.communityHuntLedger)return null;
 const cs=new Map(rows(s.communityHunting?.cases).map(c=>[c.id,c])),sites=new Map(rows(s.sites).map(t=>[t.id,t]));
 const archived=rows(s.communityHuntLedger.resolvedArchive?.buckets);let incorporated=archived.reduce((n,b)=>n+(b.incorporated||0),0),livingCaptives=0,processed=archived.reduce((n,b)=>n+b.processed,0),released=archived.reduce((n,b)=>n+b.released,0),rawInputKg=archived.reduce((n,b)=>n+b.rawInputKg,0);const active=[],terminal=[];
 for(const r of records(s)){incorporated+=r.state==='incorporated'?r.count:0;livingCaptives+=r.remaining;processed+=r.processed;released+=r.released;rawInputKg+=r.rawInputKg;if(r.remaining)active.push(r);else{terminal.push(r);if(terminal.length>HISTORY_VIEW)terminal.shift();}}
 const selected=[...active,...terminal].sort((a,b)=>a.capturedAt-b.capturedAt);
 return {livingCaptives,processed,released,incorporated,rawInputKg,heldMaterialKg:communityHuntHeldMaterial(s),totalRecords:records(s).length+archived.reduce((n,b)=>n+b.processedCases+b.releasedCases+(b.incorporatedCases||0),0),archivedRecords:archived.reduce((n,b)=>n+b.processedCases+b.releasedCases+(b.incorporatedCases||0),0),omittedRecords:records(s).length-selected.length,digestion:structuredClone(holders(s)),
  records:selected.map(r=>({...structuredClone(r),stranded:r.state==='held'&&!live(sites.get(r.bodySiteId)),processReason:processReason(s,r,cs.get(r.caseId),sites.get(r.bodySiteId)),releaseReason:releaseReason(s,r,cs.get(r.caseId)),rescueOptions:r.remaining?rescueOptions(s,r):[]}))};
}
/** Restore links, never effects. Validate after core, census, local gut and account. */
export function restoreCommunityHuntLedger(raw,s){
 const fail=()=>{throw Error('The community hunt custody, census source or digestive receipt does not reconcile.');};
 const shape=(o,keys,optional=[])=>{if(!o||typeof o!=='object'||Array.isArray(o)||Object.keys(o).sort().join()!==[...keys.split(' '),...optional.filter(k=>Object.hasOwn(o,k))].sort().join())fail();};
 const stamp=x=>finite(x)&&x<=time(s),sites=new Map(rows(s.sites).map(t=>[t.id,t])),cases=new Map(rows(s.communityHunting?.cases).map(c=>[c.id,c]));
 const nativeCases=[...cases.values()].filter(c=>!c.external&&['captured','processed','released','incorporated'].includes(c.outcome)),deaths=receipts(s),input=s.localHabitat?.communityInputKg??0;
 if(raw===undefined){if(s.communityHunting?.resolvedArchive||s.lifeAccount?.resolvedArchive||nativeCases.length||deaths.length||input)fail();return undefined;}
 shape(raw,'version records',['digestion','resolvedArchive']);validateResolvedHuntLinks(raw,s);if(raw.version!==1||!Array.isArray(raw.records)||raw.records.length>LIMIT)fail();
 const events=new Map();for(const e of deaths){if(events.has(e.sourceId))fail();events.set(e.sourceId,e);}
 const seen=new Set(),inputs=new Map();for(const b of rows(raw.resolvedArchive?.buckets))if(b.rawInputKg)inputs.set(b.bodySiteId,(inputs.get(b.bodySiteId)||0)+b.rawInputKg);let lastAt=0,held=0;
 for(const r of raw.records){
  shape(r,'caseId communityId bodySiteId count remaining processed released state capturedAt resolvedAt rawInputKg witness',['returnJourney','releaseDestinationId','hiddenBodyId','hiddenTransferKg','hiddenResolvedSiteId']);
  if(!nativeId(r.caseId)||seen.has(r.caseId)||!sites.has(r.communityId)||!sites.has(r.bodySiteId)||r.communityId===r.bodySiteId)fail();seen.add(r.caseId);
  if(!whole(r.count)||r.count<1||r.count>3||!stamp(r.capturedAt)||r.capturedAt<lastAt)fail();lastAt=r.capturedAt;
  if(!['held','processed','released','incorporated'].includes(r.state)||r.remaining!==(r.state==='held'?r.count:0)||r.processed!==(r.state==='processed'?r.count:0)||r.released!==(r.state==='released'?r.count:0)||r.rawInputKg!==r.processed*COMMUNITY_HUNT_RAW_KG_PER_PERSON)fail();
  if(r.state==='held'){held++;if(r.resolvedAt!==null)fail();}else if(!stamp(r.resolvedAt)||r.resolvedAt<r.capturedAt)fail();
  if(!matchesCase(cases.get(r.caseId),r)||cases.get(r.caseId).outcome!==(r.state==='held'?'captured':r.state))fail();
  if(r.state==='released'){shape(r.witness,'communityId bodySiteId people at alive');if(r.witness.communityId!==r.communityId||r.witness.bodySiteId!==r.bodySiteId||r.witness.people!==r.count||r.witness.at!==r.resolvedAt||r.witness.alive!==true)fail();}else if(r.witness!==null)fail();
  if(Object.hasOwn(r,'releaseDestinationId')&&(r.state!=='released'||!sites.has(r.releaseDestinationId)))fail();
  if(r.state==='released'&&Object.hasOwn(cases.get(r.caseId),'missing')){const home=(r.releaseDestinationId||r.communityId)===r.communityId,c=cases.get(r.caseId);if(c.missing!==(home?0:r.count)||c.evidence?.witness!==(home?r.count:0))fail();}
  if(r.returnJourney){const j=r.returnJourney;shape(j,'destinationId path edgeIndex progress duration startedAt lastTickAt status');if(!sites.has(j.destinationId)||!Array.isArray(j.path)||j.path.length<2||j.path.length>3||new Set(j.path).size!==j.path.length||j.path.some(id=>!sites.has(id))||j.path[0]!==r.bodySiteId||j.path.at(-1)!==j.destinationId||!whole(j.edgeIndex)||j.edgeIndex>=j.path.length||!finite(j.progress)||j.progress>=RETURN_SECONDS||j.duration!==RETURN_SECONDS||!stamp(j.startedAt)||j.startedAt<r.capturedAt||!stamp(j.lastTickAt)||j.lastTickAt<j.startedAt||j.edgeIndex*RETURN_SECONDS+j.progress>j.lastTickAt-j.startedAt+1e-7||!['travelling','blocked','arrived','escaped'].includes(j.status)||['processed','incorporated'].includes(r.state))fail();
   if(j.status==='arrived'?(r.state!=='released'||j.edgeIndex!==j.path.length-1||r.releaseDestinationId!==j.destinationId):j.status==='escaped'?(r.state!=='released'||r.releaseDestinationId!==j.path[j.edgeIndex]):(r.state!=='held'||j.edgeIndex>=j.path.length-1))fail();
  }
  const e=r.hiddenBodyId?rows(s.lifeAccount?.receipts).find(e=>e.sourceSystem==='hidden-bodies'&&e.sourceId===r.hiddenBodyId):events.get(r.caseId);
  if(r.hiddenBodyId){if(!/^hidden-body-[1-9]\d*$/.test(r.hiddenBodyId)||r.returnJourney||r.hiddenTransferKg!==undefined&&r.hiddenTransferKg!==r.rawInputKg||r.hiddenResolvedSiteId!==undefined&&!sites.has(r.hiddenResolvedSiteId))fail();const h=rows(s.hiddenBodies?.bodies).find(h=>h.id===r.hiddenBodyId),serial=Number(r.hiddenBodyId.slice(12)),archived=rows(s.hiddenBodies?.archive?.ranges).some(([lo,hi])=>serial>=lo&&serial<=hi);if(h?(h.caseId!==r.caseId||h.hostCount!==r.count||h.sourceSiteId!==r.bodySiteId||h.originSiteId!==r.communityId):!archived)fail();if(r.state==='processed'&&(!r.hiddenTransferKg||!r.hiddenResolvedSiteId)||r.state==='held'&&(r.hiddenTransferKg||r.hiddenResolvedSiteId))fail();}
  if(['processed','incorporated'].includes(r.state)){const expected=r.hiddenBodyId?{...receiptFor(r),sourceSystem:'hidden-bodies',sourceId:r.hiddenBodyId,siteId:r.hiddenResolvedSiteId}:r.state==='processed'?receiptFor(r):{...receiptFor(r),eventId:'incorporated',outcome:'unified-living'};if(!e||Object.keys(expected).some(k=>e[k]!==expected[k]))fail();if(r.rawInputKg&&!r.hiddenTransferKg)inputs.set(r.bodySiteId,(inputs.get(r.bodySiteId)||0)+r.rawInputKg);}else if(e)fail();
 }
 if(held>HELD_LIMIT||nativeCases.some(c=>!seen.has(c.id))||deaths.some(e=>!seen.has(e.sourceId))||(inputs.get(s.localHabitat?.siteId)||0)!==input)fail();
 inputs.delete(s.localHabitat?.siteId);
 if(Object.hasOwn(raw,'digestion')&&(!Array.isArray(raw.digestion)||!raw.digestion.length||raw.digestion.length>sites.size))fail();
 const holderIds=new Set();for(const h of rows(raw.digestion)){shape(h,'siteId inputKg gutKg assimilatedKg wasteKg lostKg');if(holderIds.has(h.siteId)||!sites.has(h.siteId)||h.siteId===s.localHabitat?.siteId||!whole(h.inputKg)||h.inputKg<=0||h.inputKg%45||['gutKg','assimilatedKg','wasteKg','lostKg'].some(k=>!finite(h[k]))||Math.abs(h.inputKg-h.gutKg-h.assimilatedKg-h.wasteKg-h.lostKg)>Math.max(1e-7,h.inputKg*1e-8)||inputs.get(h.siteId)!==h.inputKg)fail();holderIds.add(h.siteId);}
 if([...inputs.keys()].some(id=>!holderIds.has(id)))fail();return structuredClone(raw);
}

/** Concealed parasites reserve an existing living cohort, never a second census.
 * The original restraint cannot also digest, return or retain these people. */
export function communityHuntHiddenHostOptions(s){return records(s).filter(r=>r.state==='held'&&r.remaining===r.count&&!r.returnJourney&&!r.hiddenBodyId&&caseFor(s,r.caseId)?.outcome==='captured'&&live(at(s,r.bodySiteId))).map(r=>({kind:'community',id:r.caseId,caseId:r.caseId,siteId:r.bodySiteId,originSiteId:r.communityId,count:r.count,name:`${r.count} living captive${r.count===1?'':'s'} from ${at(s,r.communityId)?.name||'the recorded community'}`}));}
export function communityHuntBindHiddenBody(s,caseId,hiddenBodyId){const r=find(s,caseId);if(!communityHuntHiddenHostOptions(s).some(h=>h.caseId===caseId)||!/^hidden-body-[1-9]\d*$/.test(hiddenBodyId))return no('Choose an unreserved actual living community cohort.');r.hiddenBodyId=hiddenBodyId;return yes('The same living cohort is reserved inside paid parasite anatomy.',{count:r.count});}
export function communityHuntHiddenStatus(s,caseId,hiddenBodyId){const r=find(s,caseId);return r?.hiddenBodyId===hiddenBodyId?{ok:true,state:r.state,count:r.count,living:r.remaining,communityId:r.communityId,bodySiteId:r.bodySiteId,transferredKg:r.hiddenTransferKg||0,resolvedSiteId:r.hiddenResolvedSiteId||null}:no('The exact host reservation is no longer held.');}
export function communityHuntUnbindHiddenBody(s,caseId,hiddenBodyId){const r=find(s,caseId);if(r?.hiddenBodyId!==hiddenBodyId||r.state!=='held'||r.remaining!==r.count)return no('Only intact living custody can abandon an unfinished implant.');delete r.hiddenBodyId;return yes('The parasite was abandoned; the original living people remain held.');}
export function communityHuntResolveHiddenBody(s,caseId,hiddenBodyId,{fate,siteId}={}){
 const r=find(s,caseId),t=at(s,siteId),c=caseFor(s,caseId);if(r?.hiddenBodyId!==hiddenBodyId||r.state!=='held'||r.remaining!==r.count||!t||!c)return no('The exact living host reservation and location must survive.');
 if(fate==='consumed'){
  const rawKg=r.count*COMMUNITY_HUNT_RAW_KG_PER_PERSON,event={sourceSystem:'hidden-bodies',sourceId:hiddenBodyId,eventId:'consumed',at:time(s),siteId,domainId:null,outcome:'consumed',people:r.count,coercive:true,legacyLossRef:null},candidate={...s};
  const result=recordLifeAccountOutcome(candidate,event);if(!result.ok||result.duplicate)return no(result.message||'These hosts already have a terminal outcome.');
  s.lifeAccount=candidate.lifeAccount;Object.assign(r,{remaining:0,processed:r.count,state:'processed',resolvedAt:time(s),rawInputKg:rawKg,hiddenTransferKg:rawKg,hiddenResolvedSiteId:siteId});c.outcome='processed';c.missing=c.count;
  return yes('The living hosts die as the concealed anatomy opens. Their finite organic material enters the composite conversion, not a food bank.',{count:r.count,rawKg,receipt:event});
 }
 if(fate==='released'){
  if(!accepts(t,r.count))return no('The actual place cannot receive these living survivors.');t.population+=r.count;sync(s,t);Object.assign(r,{remaining:0,released:r.count,state:'released',resolvedAt:time(s),releaseDestinationId:siteId,hiddenResolvedSiteId:siteId,witness:{communityId:r.communityId,bodySiteId:r.bodySiteId,people:r.count,at:time(s),alive:true}});c.outcome='released';c.missing=siteId===r.communityId?0:r.count;c.evidence.witness=siteId===r.communityId?r.count:0;
  return yes('Human intervention destroys the parasite; the same living hosts remain at this actual place.',{count:r.count,rawKg:0});
 }
 return no('Choose an actual consumption or living rescue outcome.');
}
