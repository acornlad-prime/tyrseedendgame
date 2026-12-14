import {planetaryNativeCommitmentForecast} from './planetary-native-forecast.js';
import {cognitionOffersRequested} from './display-projection.js';
import {planetaryCommandSurvivor} from './planetary-continuity.js';
import {planetaryKnowledgeDemands} from './planetary-knowledge.js';
import {planetaryOutcomePlanDemands,planetaryOutcomePlanQuote,planetaryOutcomePlanAction,planetaryOutcomePlanTick,planetaryOutcomePlanWorkDemand,validatePlanetaryOutcomePlans} from './planetary-outcome-plans.js';
import { PLANETARY_COGNITION as C, PLANETARY_COGNITION_PLANS as PLANS, PLANETARY_COGNITION_FOCUS as FOCUS } from './planetary-cognition-content.js';
import { PLANETARY_NAMED_SITE_THEATERS, planetaryTheaterDefinition } from './planetary-theater-content.js';
import { takePlanetaryConstructionCapacity,planetaryNamedGarrison } from './planetary-metabolism.js';
import { planetaryWarResistanceCapacity,planetaryWarKnownNamedThreat,planetaryWarArteryAccess } from './planetary-war.js';
import { PLANETARY_WAR_RULES as WAR } from './planetary-war-content.js';
import { planetaryNuclearCommand } from './planetary-nuclear.js';
import { planetaryNativeRemainderView } from './planetary-theaters.js';
import { PLANETARY_METABOLISM } from './planetary-metabolism-content.js';
import { planetaryNeuralMeldStatus } from './planetary-neural-harvest.js';
import {planetaryNeuralSupportStatus,planetaryNeuralHolder,planetaryNeuralSupportView} from './planetary-neural-support.js';

export { PLANETARY_COGNITION, PLANETARY_COGNITION_PLANS, PLANETARY_COGNITION_FOCUS } from './planetary-cognition-content.js';
const rows=x=>Array.isArray(x)?x:[],values=x=>Object.values(x||{}),n=x=>Number.isFinite(x)&&x>=0?x:0;
const sum=xs=>xs.reduce((a,b)=>a+n(b),0),now=s=>n(s.elapsed),model=s=>s.planetaryCognition;
const node=(s,id)=>s.planetaryMetabolism?.nodes?.[id],definition=id=>PLANS.find(p=>p.id===id),mode=(s,id)=>model(s)?.focus?.[id]||'routine';
const clamp=x=>Math.max(0,Math.min(1,n(x))),fail=reason=>({ok:false,reason,message:reason}),ok=x=>({ok:true,reason:'',message:'',...x});
const EPS=1e-7,activeOperation=o=>['deploying','fighting','returning','custody'].includes(o.status);
const bodyMass=r=>sum(values(r?.roles)),living=r=>bodyMass(r)>EPS;
const existingCategories=['projects','agreements','transport','settlements','descendants','government','adaptations','operations','concealment'];
const effectKey={'warning-dispersal':'warningResponse','convoy-coordination':'convoyCoordination','deceptive-feint':'deceptiveFeint','covert-feeding':'covertFeeding'};
const sourceCache=new WeakMap();
// Optional synchronous projection boundary. No lookup survives return, error,
// native mutation or a physical overlay's distinct state root.
let sourceReadPhase=null;
export function withPlanetaryCognitionSourceRead(s,work,options={}){
 if(sourceReadPhase?.state===s)return work();
 const previous=sourceReadPhase;sourceReadPhase={state:s,lookup:null,localThreats:new WeakMap(),immutableDisplay:options.immutableDisplay===true,displayRows:new WeakMap()};
 try{return work();}finally{sourceReadPhase=previous;}
}


export function createPlanetaryCognition(s={}){
 const m={version:C.version,createdAt:now(s),lastTickAt:now(s),serial:0,focus:{},knowledgeByHolder:{},knowledgeSeen:{},plans:[],totals:{workKg:0,fuelKg:0,preparedPlans:0,cancelledPlans:0,archivedWorkKg:0,archivedFuelKg:0}};ingestKnowledge(s,m,{});return m;
}

function sourceGeography(s,r){
 if(r.sourceSystem==='planetary-theaters'){
  const id=r.sourceId?.split('.')[0];if(planetaryTheaterDefinition(id))return {geography:`theater:${id}`,theaterId:id};
 }
 if(r.siteId){const id=PLANETARY_NAMED_SITE_THEATERS[r.siteId];return {geography:id?`theater:${id}`:`site:${r.siteId}`,theaterId:id||null};}
 return {geography:`domain:${r.domainId}`,theaterId:null};
}
function humanSource(s,r,kind){
 if(!['consumed','unified-living'].includes(r.outcome)||!Number.isSafeInteger(r.people)||r.people<=0||typeof r.sourceSystem!=='string'||typeof r.sourceId!=='string'||(!r.siteId&&!r.domainId))return null;
 const observedAt=kind==='life-range'?r.lastAt:r.at;if(!Number.isFinite(observedAt)||observedAt<0||observedAt>now(s))return null;
 const eventId=kind==='life-range'?null:r.eventId;if(kind==='life-receipt'&&typeof eventId!=='string')return null;
 const geography=sourceGeography(s,r),name=geography.theaterId?planetaryTheaterDefinition(geography.theaterId).name:rows(s.sites).find(t=>t.id===r.siteId)?.name||r.domainId||'an earlier contact';
 return {key:JSON.stringify([kind,r.sourceSystem,r.sourceId,eventId]),kind,sourceSystem:r.sourceSystem,sourceId:r.sourceId,eventId,cursor:kind==='life-range'?r.endCursor:null,siteId:r.siteId||null,domainId:r.domainId||null,...geography,observedAt,knowledge:'human-habits',label:`${r.outcome==='consumed'?'Consumed':'Incorporated'} human memories from ${name}`};
}
/** Existing receipts prove a completed source decision. A living captive,
 * preserved individual, generic biomass bank or combat death is not knowledge.
 * Civilian memories contain old routes and habits, never live military orders. */
function sourceRecords(s){
 const account=s.lifeAccount,habitat=s.localHabitat,preyStamp=rows(habitat?.nodes).filter(r=>['carcass','meltwater','shore'].includes(r.id)).map(r=>`${r.id}:${r.consumedKg}`).join('|');
 const rangeStamp=rows(account?.sourceRanges).map(r=>`${r.sourceSystem}:${r.sourceId}:${r.endCursor}:${r.lastAt}`).join('|'),old=sourceCache.get(s);
 if(old&&old.account===account&&old.receipts===account?.receipts&&old.receiptCount===rows(account?.receipts).length&&old.ranges===account?.sourceRanges&&old.rangeCount===rows(account?.sourceRanges).length&&old.rangeStamp===rangeStamp&&old.preyStamp===preyStamp&&old.siteId===habitat?.siteId)return old.sources;
 const sources=[];
 for(const r of rows(account?.receipts)){const source=humanSource(s,r,'life-receipt');if(source)sources.push(source);}
 for(const r of rows(account?.sourceRanges)){const source=humanSource(s,r,'life-range');if(source)sources.push(source);}
 // These native finite prey sources explicitly include actual animal tissue.
 // Microbial detritus, passive field access and learned genes do not qualify.
 if(habitat?.started)for(const id of ['carcass','meltwater','shore']){
  const prey=rows(habitat.nodes).find(r=>r.id===id);if(!prey?.known||n(prey.consumedKg)<.25)continue;
  const theaterId=PLANETARY_NAMED_SITE_THEATERS[habitat.siteId]||null;
  sources.push({key:JSON.stringify(['prey',habitat.siteId,id]),kind:'prey',sourceSystem:'local-habitat',sourceId:id,eventId:null,cursor:null,siteId:habitat.siteId,domainId:null,geography:theaterId?`theater:${theaterId}`:`site:${habitat.siteId}`,theaterId,observedAt:null,knowledge:'animal-reflexes',label:id==='carcass'?'Processed animal nervous tissue':id==='meltwater'?'Consumed aquatic prey reflexes':'Consumed coastal prey reflexes'});
 }
 const unique=[...new Map(sources.map(r=>[r.key,r])).values()];
 sourceCache.set(s,{account,receipts:account?.receipts,receiptCount:rows(account?.receipts).length,ranges:account?.sourceRanges,rangeCount:rows(account?.sourceRanges).length,rangeStamp,preyStamp,siteId:habitat?.siteId,sources:unique,byKey:new Map(unique.map(r=>[r.key,r]))});
 return unique;
}
// Callers own this synchronous read and discard it before any physical mutation.
// Refresh the existing fingerprint once, then validate every dated memory against
// the same current sources and range bounds. Never persist it or key it by time.
function sourceLookup(s,read={}){
 if(read.sourceLookup?.state===s)return read.sourceLookup;
 if(sourceReadPhase?.state===s&&sourceReadPhase.lookup)return read.sourceLookup=sourceReadPhase.lookup;
 const sources=sourceRecords(s),ranges=new Map();for(const r of rows(s.lifeAccount?.sourceRanges)){const key=JSON.stringify([r.sourceSystem,r.sourceId]);if(!ranges.has(key))ranges.set(key,r);}
 const byKey=sourceCache.get(s).byKey,rangeByKey=new Map(),keysByKey=new Map();for(const current of sources){keysByKey.set(current.key,Object.keys(current));if(current.kind==='life-range')rangeByKey.set(current.key,ranges.get(JSON.stringify([current.sourceSystem,current.sourceId])));}
 const lookup={state:s,sources,byKey,ranges,rangeByKey,keysByKey,validated:new WeakMap()};if(sourceReadPhase?.state===s)sourceReadPhase.lookup=lookup;return read.sourceLookup=lookup;
}
export const planetaryCognitionSources=s=>sourceRecords(s).map(r=>({...r}));
function uniqueHumanGeographies(sources){const found=new Map();for(const r of sources.filter(r=>r.knowledge==='human-habits'))if(!found.has(r.geography)||r.observedAt>found.get(r.geography).observedAt)found.set(r.geography,r);return [...found.values()].sort((a,b)=>b.observedAt-a.observedAt);}
function chooseSources(s,kind,theaterId,api={},read={}){return structuredClone(chooseSourceRefs(s,kind,theaterId,api,read));}
function chooseSourceRefs(s,kind,theaterId,api={},read={}){
 const available=knowledgeAtRead(s,theaterId,api,read),humans=uniqueHumanGeographies(available);
 if(kind==='warning-dispersal'){const best=[...available].sort((a,b)=>Number(b.theaterId===theaterId)-Number(a.theaterId===theaterId)||sourceConfidence(s,[b])-sourceConfidence(s,[a]))[0];return best?{sources:[best],reason:''}:{sources:[],reason:'Obtain a genuine consumed animal or incorporated human neural source first. Captivity, genetic samples and combat deaths are not neural memories.'};}
 if(kind==='covert-feeding'){const known=humans.find(r=>r.theaterId===theaterId)||humans[0];return known?{sources:[known],reason:''}:{sources:[],reason:'Learn concealment habits from a genuine consumed or incorporated human neural source first.'};}
 if(humans.length<2)return {sources:[],reason:'This plan needs actual human memories from two different geographic sources, not repeated meals from one place.'};
 if(kind==='deceptive-feint'){
  const local=humans.find(r=>r.theaterId===theaterId);if(!local)return {sources:[],reason:'A misleading local trail needs genuine human memories from this theater. Distant memories do not reveal local habits.'};
  return {sources:[local,humans.find(r=>r.geography!==local.geography)],reason:''};
 }
 return {sources:humans.slice(0,2),reason:''};
}
function sourceIsCurrent(s,ref,read={}){
 const lookup=sourceLookup(s,read);if(lookup.validated.has(ref))return lookup.validated.get(ref);
 const current=lookup.byKey.get(ref.key);if(!current)return false;const keys=lookup.keysByKey.get(ref.key);
 let valid;if(ref.kind!=='life-range')valid=keys.every(k=>k==='label'||current[k]===ref[k]);
 else {
  const range=lookup.rangeByKey.get(ref.key);
  // The key selects the canonical source range; all source-identity fields
  // below must still match, so a forged ref cannot choose a different range.
  valid=!!range&&Number.isSafeInteger(ref.cursor)&&ref.cursor>range.startCursor&&ref.cursor<=range.endCursor&&Number.isFinite(ref.observedAt)&&ref.observedAt>=range.firstAt&&ref.observedAt<=range.lastAt&&keys.every(k=>['label','observedAt','cursor'].includes(k)||current[k]===ref[k]);
 }
 // Read-local identity memo only: receipts and physical owners are immutable
 // inside this read; the next native propagation/quote builds a new lookup.
 lookup.validated.set(ref,valid);return valid;
}
function sourceConfidence(s,refs){
 return refs.length?Math.min(...refs.map(r=>r.knowledge==='animal-reflexes'?.7:C.minimumHistoricalConfidence+(1-C.minimumHistoricalConfidence)/(1+Math.max(0,now(s)-r.observedAt)/C.memoryHalfLifeSeconds))):0;
}
const planSourceConfidence=(s,p)=>sourceConfidence(s,p.sources)*(p.kind==='covert-feeding'&&!p.sources.some(r=>r.theaterId===p.theaterId)?.5:1);
function nativeMelds(s,api={}){return (api.planetaryNeuralMeldStatus||planetaryNeuralMeldStatus)(s,api)||{nodes:[]};}
const attentionFromMatureKg=kg=>C.attentionPerEquivalent*n(kg)/C.personKg;
/** Conserve linear physical compute before partition; splitting never multiplies it. */
export function planetaryCognitionComponents(s,api={}){
 return api.readPlanetaryCognitionValue?api.readPlanetaryCognitionValue(s,api,'components',()=>computeCognitionComponents(s,api)):computeCognitionComponents(s,api);
}
function computeCognitionComponents(s,api={}){
 const melds=rows(nativeMelds(s,api).nodes),ids=new Set(['home',...Object.keys(s.planetaryMetabolism?.nodes||{}),...Object.keys(s.planetaryNeuralHarvest?.nodes||{}),...Object.keys(s.planetaryNeuralSupport?.holders||{}),...melds.map(r=>r.nodeId||r.id||r.theaterId)]),parent=new Map([...ids].filter(Boolean).map(id=>[id,id]));
 const root=id=>{if(!parent.has(id))parent.set(id,id);let p=parent.get(id);while(p!==parent.get(p))p=parent.get(p);parent.set(id,p);return p;},join=(a,b)=>{if(!a||!b)return;const ra=root(a),rb=root(b);if(ra!==rb)parent.set(rb,ra==='home'||rb!=='home'?ra:rb);if(rb==='home')parent.set(ra,rb);};
 for(const r of melds)if(r.connected)join('home',r.nodeId||r.id||r.theaterId);for(const t of rows(s.sites))if(t.owned&&!t.ruined&&t.health>0&&api.planetaryNeuralLocalConnection?.(s,t.id)===true)join('home',`site:${t.id}`);for(const l of rows(api.planetaryMetabolismOperationalArteries?.(s)))if(l.operational)join(l.fromId,l.toId);
 for(const i of rows(s.planetaryMetabolism?.imports)){const siteId=i.sourceType==='site'?i.sourceId:rows(s.hungerDomains?.jobs).find(j=>j.id===i.sourceId)?.siteId,r=node(s,i.theaterId);if(siteId&&r?.operatingFactor>0&&n(r.fuelKg)>0&&api.planetaryNeuralLocalConnection?.(s,siteId)===true)join(`site:${siteId}`,i.theaterId);}for(const id of [...parent.keys()]){const h=planetaryNeuralHolder(s,id,api);if(h.available&&n(h.operatingFactor)>0)for(const other of rows(h.connectedTo))if(planetaryNeuralHolder(s,other,api).available)join(id,other);}
 const byHolder={},components={};for(const id of parent.keys()){const componentId=root(id);byHolder[id]=componentId;components[componentId]??={id:componentId,holderIds:[],attentionSupply:0,effectiveEquivalentMinds:0,humanRetainedEquivalentMinds:0,grownEquivalentMinds:0};components[componentId].holderIds.push(id);}for(const id of parent.keys()){if(id==='home')continue;const q=planetaryNeuralSupportStatus(s,id,api),c=components[byHolder[id]];c.effectiveEquivalentMinds+=q.effectiveEquivalentMinds;c.humanRetainedEquivalentMinds+=q.effectiveHumanRetainedEquivalentMinds;c.grownEquivalentMinds+=q.effectiveGrownEquivalentMinds;c.attentionSupply+=q.effectiveEquivalentMinds*C.attentionPerEquivalent;}const survivor=planetaryCommandSurvivor(s,api);return {byHolder,components,homeComponentId:survivor?byHolder[survivor.holderId]:byHolder.home,commandHolderId:survivor?.holderId||null};
}
export function planetaryCognitionAttentionSupply(s,api={}){const graph=planetaryCognitionComponents(s,api);return n(graph.components[graph.homeComponentId]?.attentionSupply);}
export function planetaryCognitionCapabilities(s,holderId,api={}){const graph=planetaryCognitionComponents(s,api),componentId=graph.byHolder[holderId]||holderId,c=graph.components[componentId]||{effectiveEquivalentMinds:0,humanRetainedEquivalentMinds:0,grownEquivalentMinds:0,attentionSupply:0},e=c.effectiveEquivalentMinds;return {...c,componentId,preciseCoordination:e>=1e6,distributedRemodeling:e>=1e9,orbitalCommand:e>=2e9,lunarIntegration:e>=4e9,planetaryAwakening:e>=8e9,capabilitiesAreCurrent:true};}
function sourceHolder(s,ref){const retained=Object.entries(s.planetaryNeuralHarvest?.nodes||{}).find(([,r])=>r.sources?.[`${ref.sourceSystem}:${ref.sourceId}`]);if(retained)return retained[0];if(ref.sourceSystem==='planetary-theaters')return ref.sourceId?.split('.')[0];if(ref.sourceSystem==='planetary-named')return PLANETARY_NAMED_SITE_THEATERS[ref.siteId]||`site:${ref.siteId}`;if(ref.siteId)return `site:${ref.siteId}`;return ref.theaterId||`domain:${ref.domainId}`;}
function knowledgeHolderAlive(s,id,api={}){const h=planetaryNeuralHolder(s,id,api);if(!h.available)return false;const native=node(s,id),held=s.planetaryNeuralSupport?.holders?.[id];return native?n(native.roles?.synapse)>EPS||n(s.planetaryNeuralHarvest?.nodes?.[id]?.matureKg)>EPS:!!h.siteId||n(held?.grownKg)+sum(rows(held?.retained).map(a=>a.kg))>EPS;}
function putKnowledge(m,id,ref){const list=m.knowledgeByHolder[id]??=[],old=list.find(r=>r.key===ref.key);if(!old)list.push(structuredClone(ref));else if(n(ref.observedAt)>=n(old.observedAt))Object.assign(old,structuredClone(ref));}
/** Identity receipts are not a global memory bank. Ingest each event once at
 * its living physical body, never again when that destroyed body is regrown. */
function ingestKnowledge(s,m,api={},read={}){for(const id of Object.keys(m.knowledgeByHolder))if(!knowledgeHolderAlive(s,id,api))delete m.knowledgeByHolder[id];for(const ref of sourceLookup(s,read).sources){const stamp=JSON.stringify([ref.cursor,ref.observedAt,ref.eventId]);if(m.knowledgeSeen[ref.key]===stamp)continue;m.knowledgeSeen[ref.key]=stamp;const id=sourceHolder(s,ref);if(knowledgeHolderAlive(s,id,api))putKnowledge(m,id,ref);}}
export function planetaryCognitionKnowledgeAt(s,holderId,api={},read={}){return structuredClone(knowledgeAtRead(s,holderId,api,read));}
// Private selection only reads this cache. Public knowledge and selected quote
// receipts are independently cloned before they leave this module.
function knowledgeAtRead(s,holderId,api={},read={}){
 let knowledge=read.knowledge;if(knowledge?.state!==s||knowledge.api!==api)knowledge=read.knowledge={state:s,api,graph:planetaryCognitionComponents(s,api),byComponent:new Map()};
 const graph=knowledge.graph,component=graph.byHolder[holderId]||holderId;
 if(!knowledge.byComponent.has(component)){const m=model(s)||createPlanetaryCognition(s),ids=(graph.components[component]?.holderIds||[holderId]).filter(id=>knowledgeHolderAlive(s,id,api)),cached=ids.flatMap(id=>rows(m.knowledgeByHolder?.[id])),carried=ids.flatMap(id=>rows(s.planetaryNeuralSupport?.holders?.[id]?.knowledge)),unique=new Map();for(const ref of [...cached,...carried]){if(!sourceIsCurrent(s,ref,read))continue;const old=unique.get(ref.key);if(!old||n(ref.observedAt)>n(old.observedAt))unique.set(ref.key,structuredClone(ref));}knowledge.byComponent.set(component,[...unique.values()]);}
 return knowledge.byComponent.get(component);
}
// Memory receipts contain scalar source identity fields only. Reuse a holder's
// own unchanged array, never share mutable snapshots between physical owners.
const sameMemory=(a,b)=>a===b||!!a&&!!b&&Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>a[k]===b[k]);
// Once a valid receipt wins, an equal/older candidate cannot replace it, even
// if valid. Validate only potentially winning candidates; forged newer ones
// still undergo every canonical identity and source-range check.
function rememberConnectedKnowledge(s,api,read={}){const m=model(s);if(!m)return;ingestKnowledge(s,m,api,read);const graph=planetaryCognitionComponents(s,api);for(const component of Object.values(graph.components)){const ids=component.holderIds.filter(id=>id!=='home'&&knowledgeHolderAlive(s,id,api)),known=new Map();for(const id of ids)for(const ref of [...rows(m.knowledgeByHolder[id]),...rows(s.planetaryNeuralSupport?.holders?.[id]?.knowledge)]){const old=known.get(ref.key);if(old&&!(n(ref.observedAt)>n(old.observedAt)))continue;if(sourceIsCurrent(s,ref,read))known.set(ref.key,ref);}const memories=[...known.values()];for(const id of ids){const prior=m.knowledgeByHolder[id];if(!prior||prior.length!==memories.length||prior.some((ref,i)=>!sameMemory(ref,memories[i])))m.knowledgeByHolder[id]=memories.map((ref,i)=>sameMemory(prior?.[i],ref)?prior[i]:structuredClone(ref));}}}
export function planetaryCognitionAttentionPotential(s,p={},api={}){const id=p.nodeId||p.holderId,graph=planetaryCognitionComponents(s,api),componentId=graph.byHolder[id]||id||graph.homeComponentId,c=graph.components[componentId],retainedKg=n(p.retainedKg),ids=c?.holderIds||[id],queuedKg=sum(ids.map(key=>{const q=planetaryNeuralSupportStatus(s,key,api);return q.matureKg+q.developingKg+q.grownKg/30000*C.personKg+q.developingGrownKg/30000*C.personKg;})),currentAttentionSupply=n(c?.attentionSupply),queuedPotentialAttentionSupply=attentionFromMatureKg(queuedKg),potentialAttentionSupply=attentionFromMatureKg(queuedKg+retainedKg),connectedNow=p.connected===true,suppliedNow=typeof p.supplied==='boolean'?p.supplied:null;return {componentId,currentAttentionSupply,queuedPotentialAttentionSupply,potentialAttentionSupply,marginalAttention:potentialAttentionSupply-queuedPotentialAttentionSupply,retainedKg,requiredDedicatedSupportKg:Math.max(0,retainedKg/C.personKg-Math.max(0,sum(ids.map(key=>planetaryNeuralSupportStatus(s,key,api).supportEquivalentMinds))-queuedKg/C.personKg))*20000,connectedNow,suppliedNow,eligibleNow:suppliedNow===true,conditional:true,conditions:['Potential requires biological development, paid work and enough maintained native or dedicated local support.','Disconnected tissue supports only its own component, not distant projects.','This local forecast grants no people, memories, food or immediate attention.']};}

function pendingWarning(s,id){return rows(s.planetaryNuclear?.strikes).some(w=>w.targetTheaterId===id&&['preparing','launched'].includes(w.status));}
// This proof has no API callbacks and reads only physical/native war owners.
// The synchronous view phase is immutable; prospective state objects get their
// own entry, even when their nested owners happen to be shared. Native calls
// outside the phase remain uncached, and the entire map dies in finally.
function knownLocalThreat(s,id,read={}){
 const scope=sourceReadPhase;if(!scope)return computeKnownLocalThreat(s,id,read);
 let threats=scope.localThreats.get(s);if(!threats){threats=new Map();scope.localThreats.set(s,threats);}
 if(!threats.has(id))threats.set(id,computeKnownLocalThreat(s,id,read));
 return threats.get(id);
}
function computeKnownLocalThreat(s,id,read={}){
 if(rows(s.planetaryWar?.assaults).some(o=>['deploying','fighting'].includes(o.status)&&!['roundup','recon'].includes(o.kind)&&[o.sourceTheaterId,o.targetTheaterId].includes(id)))return true;
 // These are the same situated active formations and public resistance proof
 // shown by the native war owner, not memories of private orders or arsenals.
 if(rows(s.planetaryWar?.formations).some(f=>f.theaterId===id&&f.status==='active'&&n(f.personnel)>=WAR.minimumPersonnel*.25&&n(f.equipmentUnits)>=WAR.minimumPersonnel*WAR.equipmentPerPerson*.25&&n(f.supplyUnits)>0&&n(f.fuelUnits)>0))return true;
 if(!s.planetaryWar?.accounts||!Object.keys(s.planetaryWar.accounts).length)return false;
 const capacity=planetaryWarResistanceCapacity(s,id);if(capacity.productive||capacity.reserve)return true;
 read.knownNamedThreats??=new Map();if(!read.knownNamedThreats.has(id))read.knownNamedThreats.set(id,planetaryWarKnownNamedThreat(s,id));return read.knownNamedThreats.get(id);
}
function demonstratedStrategicThreat(s,id,read={}){
 read.commands??=new Map();
 for(const w of rows(s.planetaryNuclear?.strikes)){
  if(w.targetTheaterId!==id||!['launched','detonated'].includes(w.status))continue;
  // Public operational status and demonstrated reach justify vigilance. Do
  // not inspect hidden remaining salvos, payment stores or next-launch times.
  if(!read.commands.has(w.commandTheaterId))read.commands.set(w.commandTheaterId,planetaryNuclearCommand(s,w.commandTheaterId).operational);
  if(read.commands.get(w.commandTheaterId))return true;
 }
 return false;
}
function covertSourceReason(s,p){
 const r=node(s,p.theaterId),order=r?.standingHarvest;
 if(order?.enabled&&order.sourceSiteId){const t=rows(s.sites).find(t=>t.id===order.sourceSiteId);return n(t?.feedstock)>EPS&&planetaryNamedGarrison(s,order.sourceSiteId).supplied?'':'The selected named feeding source is exhausted or lacks its real supplied garrison.';}
 if(order?.enabled&&order.sourceDomainId){const source=planetaryNativeRemainderView(s,order.sourceDomainId);return n(source.availableStockKg)>EPS&&!source.disabledReason?'':'The selected retained ecological source has no eligible material available.';}
 const t=s.planetaryTheaters?.theaters?.[p.theaterId];if(!(n(t?.stockKg)>EPS))return 'The local ecological source is exhausted; there is no feeding to conceal.';
 if(n(t.controlledAreaKm2)-n(t.consumedAreaKm2)-n(t.convertedAreaKm2)>1e-9)return '';
 const density=n(t.initialStockKg)/Math.max(EPS,n(t.initialAreaKm2)),trail=s.planetaryWar?.clandestineHarvest?.[p.theaterId],spent=trail?Math.max(0,n(t.harvestedKg)-n(trail.baselineHarvestedKg)):0,patch=Math.min(2,n(r?.roles?.infiltration)/500000),remaining=Math.min(patch-spent/Math.max(EPS,density),n(t.stockKg)/Math.max(EPS,density));
 return remaining>1e-9?'':'The finite concealed ecological patch is spent; no new ground or population is granted.';
}
function planIdleReason(s,p,read={}){
 const physical=physicalReason(s,p);if(physical)return physical;
 if(p.kind==='convoy-coordination')return rows(s.planetaryMetabolism?.shipments).some(sh=>sh.linkId===p.linkId&&sh.status==='travelling'&&n(sh.amountKg)>EPS)?'':'No actual cargo is travelling on this artery. Preparation is retained for the next convoy.';
 if(p.kind==='covert-feeding')return covertSourceReason(s,p);
 if(pendingWarning(s,p.theaterId)||knownLocalThreat(s,p.theaterId,read))return '';
 if(p.kind==='warning-dispersal'&&demonstratedStrategicThreat(s,p.theaterId,read))return '';
 return p.kind==='deceptive-feint'?'No active local assault, visible warning or known surviving human threat needs a misleading trail.':'No pending warning, demonstrated viable strategic threat or known local resistance needs funded vigilance.';
}

/** Resolve the exact committed source, not current throughput, fuel or access.
 * A blocked but unfinished source remains real work; a completed order cannot
 * wake up on another source or a fractional residue in its historical pool. */
function harvestWorkTarget(s,r){
 const h=r.standingHarvest,id=r.theaterId,idle=reason=>({active:false,reason,target:null});
 if(r.commitment==='hold')return idle('Feeding and expansion are explicitly held.');
 if(!h?.enabled)return idle('No enabled feeding order remains.');
 if(!Number.isFinite(h.limitKg)||!Number.isFinite(h.processedKg))return idle('No bounded feeding target is committed.');
 const remaining=h.limitKg-h.processedKg;if(remaining<=Math.max(EPS,h.limitKg*1e-12))return idle('The bounded feeding target is complete.');
 let kind='theater',sourceId=id,stockKg;
 if(h.sourceSiteId&&h.sourceDomainId)return idle('The feeding order has no single valid source.');
 if(h.sourceSiteId){kind='named';sourceId=h.sourceSiteId;const site=rows(s.sites).find(t=>t.id===sourceId);if(!site||PLANETARY_NAMED_SITE_THEATERS[sourceId]!==id)return idle('The selected named feeding source is unavailable.');stockKg=n(site.feedstock);}
 else if(h.sourceDomainId){kind='native';sourceId=h.sourceDomainId;if(planetaryTheaterDefinition(id)?.domainId!==sourceId||!s.hungerDomains?.domains?.[sourceId])return idle('The selected native feeding source is unavailable.');stockKg=planetaryNativeRemainderView(s,sourceId).stockKg;}
 else {const t=s.planetaryTheaters?.theaters?.[id];if(!t)return idle('The selected geographic feeding source is unavailable.');stockKg=n(t.stockKg);}
 if(!(stockKg>EPS))return idle('The selected feeding source is exhausted.');
 return {active:true,reason:'An unfinished feeding commitment still has real source material.',target:{kind:'harvest',sourceKind:kind,sourceId,remainingKg:Math.min(remaining,stockKg),label:kind==='named'?'Feed the committed named source':kind==='native'?'Feed the committed native remainder':'Feed the committed geographic source'}};
}
function localDefenseTargets(s,id,read){
 const account=s.planetaryWar?.accounts?.[id],territory=s.planetaryTheaters?.theaters?.[id],targets=[];
 // The war owner can counterattack an observed stationary front without a
 // player assault row. Keep its unreserved defensive work while that actual
 // supplied local force survives; distant reserves are not an active threat.
 if(account?.lastWitnessAt!==null&&Number.isFinite(account?.lastWitnessAt)&&account.lastWitnessAt<=now(s)&&n(territory?.controlledAreaKm2)>0)for(const f of rows(s.planetaryWar?.formations))if(f.theaterId===id&&f.status==='active'&&n(f.personnel)>0&&n(f.equipmentUnits)>0&&n(f.supplyUnits)>0&&n(f.fuelUnits)>0)targets.push({kind:'local-defense',sourceId:f.id,label:'Defend the witnessed front against a supplied local force'});
 read.arteryDefenseTargets??=rows(s.planetaryMetabolism?.links).filter(l=>l.enabled&&n(l.capitalKg)>0).flatMap(l=>{const q=planetaryWarArteryAccess(s,l);return rows(q.formationIds).length?[{link:l,formationIds:q.formationIds}]:[];});
 for(const {link,formationIds}of read.arteryDefenseTargets)if([link.fromId,link.toId].includes(id))targets.push({kind:'artery-defense',sourceId:link.id,formationIds,label:'Guard an actual paid, observed artery blockade'});
 return targets;
}
/** Committed development activates only the machinery its material can occupy.
 * Work already completed does not reduce this footprint before maturation. */
function bodyWorkload(s,r,read){
 const id=r.theaterId,feeding=harvestWorkTarget(s,r),frontier=r.frontier,frontierWork=!!frontier&&['active','wound'].includes(frontier.status)&&now(s)<frontier.deadlineAt&&frontier.processedKg<frontier.sourceKgCap&&frontier.fuelSpentKg<frontier.fuelKgCap,harvest=feeding.active||frontierWork,processing=!!(r.processingOrder&&r.processingOrder.processedPeople<r.processingOrder.requestedPeople),support=s.planetaryNeuralSupport?.holders?.[id],combatCommitment=['expand','defend'].includes(r.commitment),defenseTargets=combatCommitment&&!harvest?localDefenseTargets(s,id,read):[];
 const developingMaterialKg=sum(rows(r.broods).map(bodyMass))+sum(rows(support?.broods).map(b=>b.kg))*(support?.mode==='rest'?.1:1),developingActiveKg=Math.min(n(r.roles.synapse)+n(r.roles.freight),developingMaterialKg),harvestActiveKg=harvest||processing?n(r.roles.feeding)+n(r.roles.freight):0,combatActiveKg=combatCommitment&&(harvest||defenseTargets.length)?n(r.roles.assault)+n(r.roles.defense)+n(r.roles.infiltration):0,activeKg=harvestActiveKg+combatActiveKg+developingActiveKg;
 const workloadTargets=[...(feeding.target?[feeding.target]:[]),...(frontierWork?[{kind:'biological-front',sourceId:frontier.goal.id,remainingKg:Math.max(0,frontier.sourceKgCap-frontier.processedKg),label:'Assimilate the bounded living frontier'}]:[]),...(processing?[{kind:'processing',sourceId:r.processingOrder.sourceSiteId||r.processingOrder.sourceDomainId||id,remainingPeople:r.processingOrder.requestedPeople-r.processingOrder.processedPeople,label:'Process an unfinished captive commitment'}]:[]),...(developingActiveKg>0?[{kind:'development',remainingKg:developingMaterialKg,label:'Develop committed immature anatomy'}]:[]),...defenseTargets],workloadIdle=activeKg<=EPS,workloadReason=workloadIdle?`${feeding.reason} Obsolete feeding or expansion intent is idle. Guards and maintenance remain; actual battles, transport and tactical plans still use their separate attention.`:workloadTargets.map(t=>t.label).filter((x,i,a)=>a.indexOf(x)===i).join('; ')+'.';
 return {activeKg,harvestActiveKg,combatActiveKg,developingActiveKg,developingMaterialKg,harvestActive:harvest,processingActive:processing,defenseActive:defenseTargets.length>0,harvestIdleReason:harvest?'':feeding.reason,workloadIdle,workloadReason,workloadTargets,precision:1+Math.min(2,n(harvest&&r.standingHarvest?.sourceSiteId?1:0)+n(processing?1:0))};
}
/** Owner-authored completed workload for already-paid mobile and neural broods.
 * The world clock, finite orders, resistance, routes and source stocks do not move. */
export function planetaryCognitionCommittedDemandRows(s){
 const result=[],read={};
 for(const r of values(s.planetaryMetabolism?.nodes).filter(living)){
  const id=r.theaterId,roles={...r.roles};for(const b of rows(r.broods))for(const [role,kg] of Object.entries(b.roles||{}))roles[role]=n(roles[role])+n(kg);
  const finished={...r,roles,broods:[]},support=s.planetaryNeuralSupport,shadow={...s,planetaryNeuralSupport:{...support,holders:{...support?.holders,[id]:{...support?.holders?.[id],broods:[]}}}},before=bodyWorkload(s,r,read),after=bodyWorkload(shadow,finished,read),focus=FOCUS[mode(s,id)];
  result.push({id:`body:${id}`,holderId:id,currentDemand:(.1+before.activeKg/C.activeKgPerAttention*before.precision)*focus.demand,completedDemand:(.1+after.activeKg/C.activeKgPerAttention*after.precision)*focus.demand});
  for(const p of rows(model(s)?.plans).filter(p=>p.theaterId===id&&definition(p.kind))){const terms=planWorkTerms(s,p,read);result.push({id:p.id,holderId:id,currentDemand:terms.currentAttentionDemand,completedDemand:terms.idleReason?0:definition(p.kind).attention*(1+bodyMass(finished)/C.activeKgPerAttention*.05)});}
 }
 return result;
}
function planWorkTerms(s,p,read={}){
 const d=definition(p.kind),scope=1+bodyMass(node(s,p.theaterId))/C.activeKgPerAttention*.05,workScope=scope+rows(s.planetaryWar?.assaults).filter(o=>activeOperation(o)&&o.sourceTheaterId===p.theaterId).length*.25,idleReason=planIdleReason(s,p,read);
 return {scope,workScope,idleReason,attention:d.attention*scope,currentAttentionDemand:idleReason?0:d.attention*scope,workKgPerSecond:d.workKgPerSecond*workScope,preparationWorkKgPerSecond:d.preparationWorkKgPerSecond*workScope};
}
function attentionRows(s,api={},read={}){
 return api.readPlanetaryCognitionValue?api.readPlanetaryCognitionValue(s,api,'rows',()=>computeAttentionRows(s,api,read)):computeAttentionRows(s,api,read);
}
function computeAttentionRows(s,api={},read={}){
 const result=[...planetaryOutcomePlanDemands(s),...planetaryKnowledgeDemands(s)];
 for(const r of values(s.planetaryMetabolism?.nodes).filter(living)){const id=r.theaterId,focus=FOCUS[mode(s,id)],workload=bodyWorkload(s,r,read);result.push({id:`body:${id}`,holderId:id,theaterId:id,category:'operations',demand:(.1+workload.activeKg/C.activeKgPerAttention*workload.precision)*focus.demand,...workload,weight:focus.weight});}
 for(const o of rows(s.planetaryWar?.assaults).filter(activeOperation)){const reservation=rows(s.planetaryMetabolism?.reservations).find(r=>r.id===o.reservationId&&r.status==='reserved'),mass=reservation?n(reservation.assaultKg)+n(reservation.infiltrationKg)+n(reservation.defenseKg):0;result.push({id:`operation:${o.id}`,holderId:o.sourceTheaterId,theaterId:o.sourceTheaterId,category:'operations',demand:1+mass/C.activeKgPerAttention*2,weight:FOCUS[mode(s,o.sourceTheaterId)].weight});}
 for(const sh of rows(s.planetaryMetabolism?.shipments).filter(sh=>sh.status==='travelling'))result.push({id:`shipment:${sh.id}`,holderId:sh.fromId,theaterId:sh.fromId,category:'transport',demand:.25+n(sh.amountKg)/C.activeKgPerAttention*.1,weight:FOCUS[mode(s,sh.fromId)].weight});
 for(const p of rows(model(s)?.plans)){const d=definition(p.kind);if(!d)continue;const terms=planWorkTerms(s,p,read);if(terms.currentAttentionDemand>0)result.push({id:p.id,holderId:p.theaterId,theaterId:p.theaterId,category:d.category,demand:terms.currentAttentionDemand,weight:FOCUS[mode(s,p.theaterId)].weight});}
 const seen=new Set(result.map(r=>r.id));for(const r of rows(api.planetaryCognitionExternalDemands?.(s))){if(!r||typeof r.id!=='string'||seen.has(r.id)||!(n(r.demand)>0))continue;seen.add(r.id);result.push({...r,holderId:r.holderId||r.theaterId||'home',category:existingCategories.includes(r.category)?r.category:'projects',weight:n(r.weight)||1,external:true});}return result;
}
export const planetaryCognitionAttentionDemand=(s,api={},read={})=>sum(attentionRows(s,api,read).map(r=>r.demand));
function categoryWeight(s,category){const order=rows(s.coordination?.attentionOrder),i=order.indexOf(category);return i<0?1:2-1.5*i/Math.max(1,order.length-1);}
function fillAttention(all,capacity){const factors={};let remaining=capacity,pending=[...all];while(pending.length){const weighted=sum(pending.map(r=>r.demand*r.weight)),scale=weighted>0?remaining/weighted:0,saturated=pending.filter(r=>scale*r.weight>=1);if(!saturated.length){for(const r of pending)factors[r.id]=clamp(scale*r.weight);break;}for(const r of saturated){factors[r.id]=1;remaining=Math.max(0,remaining-r.demand);}const done=new Set(saturated.map(r=>r.id));pending=pending.filter(r=>!done.has(r.id));}return factors;}
/** Partition both sides at one read boundary. Remote overload never drains home. */
export function planetaryCognitionAttention(s,input={},api={}){
 if(!Object.keys(input).length&&typeof api.planetaryCognitionAttention==='function'&&api.planetaryCognitionAttention!==planetaryCognitionAttention)return api.planetaryCognitionAttention(s);
 return allocateAttention(s,input,api);
}
function allocateAttention(s,input,api,graph=planetaryCognitionComponents(s,api),demandRows=attentionRows(s,api),projectionHolder=null){
 const ownDemand=sum(demandRows.map(r=>r.demand)),homeSupply=n(graph.components[graph.homeComponentId]?.attentionSupply),centralCapacity=n(input.capacity??api.attention?.(s)??(1+homeSupply)),legacyUsed=Math.max(0,n(input.used??api.usedAttention?.(s)??ownDemand)-ownDemand),specified=input.legacyDemandByCategory||{},specifiedTotal=sum(values(specified)),legacyRows=specifiedTotal>0?Object.entries(specified).filter(([,v])=>v>0).map(([category,demand])=>({id:`legacy:${category}`,holderId:'home',category,demand:legacyUsed*demand/specifiedTotal,weight:1})):[{id:'legacy:projects',holderId:'home',category:'projects',demand:legacyUsed,weight:1}],all=[...demandRows,...legacyRows].filter(r=>r.demand>0).map(r=>({...r,componentId:r.holderId==='home'?graph.homeComponentId:graph.byHolder[r.holderId]||r.holderId,weight:r.weight*categoryWeight(s,r.category)})),factors={},components=[];
 for(const id of projectionHolder===null?new Set([...Object.keys(graph.components),...all.map(r=>r.componentId)]):[graph.byHolder[projectionHolder]||projectionHolder]){const c=graph.components[id],entries=all.filter(r=>r.componentId===id),capacity=id===graph.homeComponentId?centralCapacity:n(c?.attentionSupply),demand=sum(entries.map(r=>r.demand));Object.assign(factors,fillAttention(entries,capacity));components.push({...(c||{id}),capacity,demand,used:sum(entries.map(r=>r.demand*n(factors[r.id]))),ratio:demand?Math.min(1,capacity/demand):1,overextended:demand>capacity+EPS});}
 // Private single-plan quotes export one component and one holder, not the
 // full allocation account. Components allocate independently; retain the same
 // row ordering, weights, saturation and floating-point sums, but do not build
 // unrelated node/category summaries that this quote never returns.
 if(projectionHolder!==null){
  const id=projectionHolder,componentId=graph.byHolder[id]||id,nodeFactors={};
  if(demandRows.some(r=>r.theaterId===id)){
   const factor=n(factors[`body:${id}`]),instinct=mode(s,id)==='instinct',body=demandRows.find(r=>r.id===`body:${id}`);
   nodeFactors[id]={componentId,frontFactor:C.simpleInstinctFactor+(1-C.simpleInstinctFactor)*factor*(instinct?.35:1),coordinationFactor:factor*(instinct?.35:1),stealthFactor:factor*(instinct?.15:1),attentionDemand:sum(demandRows.filter(r=>r.theaterId===id).map(r=>r.demand)),focusMode:mode(s,id),...Object.fromEntries(['activeKg','harvestActiveKg','combatActiveKg','developingActiveKg','developingMaterialKg','harvestActive','processingActive','precision','defenseActive','harvestIdleReason','workloadIdle','workloadReason','workloadTargets'].map(k=>[k,body?.[k]??0]))};
  }
  return {components,nodeFactors,rows:all.filter(r=>r.componentId===componentId).map(r=>({...r,factor:n(factors[r.id]),allocated:r.demand*n(factors[r.id])}))};
 }
 const capacity=sum(components.map(c=>c.capacity)),used=sum(all.map(r=>r.demand)),allocated=sum(all.map(r=>r.demand*n(factors[r.id]))),ratio=used?allocated/used:1,categoryFactors={};for(const category of existingCategories){const entries=all.filter(r=>r.category===category&&r.componentId===graph.homeComponentId),demand=sum(entries.map(r=>r.demand));categoryFactors[category]=demand?sum(entries.map(r=>r.demand*n(factors[r.id])))/demand:1;}
 // Preserve original row-order summation and first matching body semantics.
 const theaterDemands=new Map(),firstRowById=new Map();for(const r of demandRows){if(!firstRowById.has(r.id))firstRowById.set(r.id,r);if(r.theaterId)theaterDemands.set(r.theaterId,(theaterDemands.get(r.theaterId)||0)+n(r.demand));}
 const nodeFactors={};for(const r of demandRows.filter(r=>r.theaterId)){if(nodeFactors[r.theaterId])continue;const factor=n(factors[`body:${r.theaterId}`]),instinct=mode(s,r.theaterId)==='instinct',componentId=graph.byHolder[r.theaterId]||r.theaterId;nodeFactors[r.theaterId]={componentId,frontFactor:C.simpleInstinctFactor+(1-C.simpleInstinctFactor)*factor*(instinct?.35:1),coordinationFactor:factor*(instinct?.35:1),stealthFactor:factor*(instinct?.15:1),attentionDemand:theaterDemands.get(r.theaterId)||0,focusMode:mode(s,r.theaterId),...Object.fromEntries(['activeKg','harvestActiveKg','combatActiveKg','developingActiveKg','developingMaterialKg','harvestActive','processingActive','precision','defenseActive','harvestIdleReason','workloadIdle','workloadReason','workloadTargets'].map(k=>[k,firstRowById.get(`body:${r.theaterId}`)?.[k]??0]))};}
 const research=all.filter(r=>r.componentId===graph.homeComponentId&&['projects','adaptations'].includes(r.category)),rd=sum(research.map(r=>r.demand)),home=components.find(c=>c.id===graph.homeComponentId),homeResearchFactor=rd?sum(research.map(r=>r.demand*n(factors[r.id])))/rd:1;return {rows:all.map(r=>({...r,factor:n(factors[r.id]),allocated:r.demand*n(factors[r.id])})),homeComponentId:graph.homeComponentId,capacity,centralCapacity,homeCapacity:centralCapacity,homeDemand:n(home?.demand),homeResearchFactor,used,allocated,planetaryDemand:ownDemand,ratio,overextended:components.some(c=>c.overextended),researchFactor:homeResearchFactor,frontFactor:C.simpleInstinctFactor+(1-C.simpleInstinctFactor)*categoryFactors.operations,stealthFactor:categoryFactors.concealment,categoryFactors,nodeFactors,components,rowFactors:factors,externalFactors:Object.fromEntries(demandRows.filter(r=>r.external).map(r=>[r.id,n(factors[r.id])])),planFactors:Object.fromEntries(rows(model(s)?.plans).map(p=>[p.id,n(factors[p.id])]))};
}

/** Pure prospective allocation; caller supplies immutable owner overlays, never
 * actions or a completed simulation. Fresh shallow roots bypass native boundary
 * snapshots without deep-cloning campaign state. Current legacy base stays HOME;
 * only physical neural holders move between projected components. Explicit legacy
 * deltas are for native work/anatomy that the caller actually removes or adds.
 * api.planetaryCognitionAttentionInputs must return fresh CENTRAL inputs, not a
 * local mind-continuity view. No projected native callback can mint legacy base. */
export function planetaryCognitionProjection(s,proposal={},api={},input={},read={},quotedAppend=null){
 // The caller owns this synchronous read pass and must discard it before any
 // mutation. Nothing is cached globally or on the simulation state. Distinct
 // states, APIs, elapsed boundaries or explicit central inputs never share it.
 const inputKey=JSON.stringify(input),cached=read.cognitionProjectionBaseline;
 let baseline=cached?.state===s&&cached.api===api&&cached.elapsed===s.elapsed&&cached.inputKey===inputKey?cached:null;
 if(!baseline){const proofRead={},currentState={...s},freshApi={...api,planetaryCognitionAttention:undefined},currentGraph=planetaryCognitionComponents(currentState,freshApi),currentRows=attentionRows(currentState,freshApi,proofRead),nativeInput={...(api.planetaryCognitionAttentionInputs?.(currentState)||{}),...input},current=allocateAttention(currentState,nativeInput,freshApi,currentGraph,currentRows);baseline={state:s,api,elapsed:s.elapsed,inputKey,freshApi,proofRead,currentGraph,currentRows,current,legacyCapacity:Math.max(0,current.homeCapacity-n(currentGraph.components[currentGraph.homeComponentId]?.attentionSupply))};read.cognitionProjectionBaseline=baseline;}
 const {freshApi,proofRead,currentGraph,current,legacyCapacity}=baseline,projectedState={...(proposal.projectedState||s)},legacyDemandByCategory=Object.fromEntries(current.rows.filter(r=>r.id.startsWith('legacy:')).map(r=>[r.category,r.demand]));
 for(const [category,delta]of Object.entries(proposal.legacyDemandDeltaByCategory||{}))if(Number.isFinite(delta))legacyDemandByCategory[category]=Math.max(0,n(legacyDemandByCategory[category])+delta);
 // Plan-only overlays leave every physical proof input unchanged. Anatomy,
 // fuel, travel, population or other owner overlays need their own fresh proof.
 const planOnly=Object.keys(s).every(k=>k==='planetaryCognition'||projectedState[k]===s[k])&&Object.keys(projectedState).every(k=>k==='planetaryCognition'||projectedState[k]===s[k]);
 // Plans and priority overlays cannot change physical holders, their fuel, or
 // arterial connectivity. Reuse this read-only baseline graph only for that
 // exact shallow-owner case; physical proposals still rebuild the graph.
 // Only the private quote-created single append may reuse unchanged native
 // rows. Generic projections (focus, outcomes, physical owners or APIs) retain
 // their complete native recomputation. External callbacks are ALWAYS reread.
 const original=model(s),changed=model(projectedState),oldPlans=rows(original?.plans),newPlans=rows(changed?.plans),exactAppend=quotedAppend&&planOnly&&newPlans.length===oldPlans.length+1&&newPlans.at(-1)===quotedAppend.plan&&oldPlans.every((p,i)=>newPlans[i]===p)&&Object.keys(original||{}).every(k=>k==='plans'||changed?.[k]===original[k])&&Object.keys(changed||{}).every(k=>k==='plans'||changed[k]===original?.[k]);
 let preparedRows=null;
 if(exactAppend){
  preparedRows=baseline.currentRows.filter(r=>!r.external);
  const p=quotedAppend.plan,d=definition(p.kind),demand=quotedAppend.terms.currentAttentionDemand;
  if(demand>0)preparedRows.push({id:p.id,holderId:p.theaterId,theaterId:p.theaterId,category:d.category,demand,weight:FOCUS[mode(projectedState,p.theaterId)].weight});
  const seen=new Set(preparedRows.map(r=>r.id));for(const r of rows(freshApi.planetaryCognitionExternalDemands?.(projectedState))){if(!r||typeof r.id!=='string'||seen.has(r.id)||!(n(r.demand)>0))continue;seen.add(r.id);preparedRows.push({...r,holderId:r.holderId||r.theaterId||'home',category:existingCategories.includes(r.category)?r.category:'projects',weight:n(r.weight)||1,external:true});}
 }
 const projectedGraph=planOnly?currentGraph:planetaryCognitionComponents(projectedState,freshApi),projectedRows=preparedRows||attentionRows(projectedState,freshApi,planOnly?proofRead:{}),projectedHomeSupply=n(projectedGraph.components[projectedGraph.homeComponentId]?.attentionSupply),baseDelta=Number.isFinite(proposal.legacyCapacityDelta)?proposal.legacyCapacityDelta:0,projectedInput={capacity:Math.max(0,legacyCapacity+baseDelta)+projectedHomeSupply,used:sum(projectedRows.map(r=>r.demand))+sum(values(legacyDemandByCategory)),legacyDemandByCategory},holderId=proposal.holderId||'home',rowId=proposal.rowId||`body:${holderId}`;
 // An idle appended plan changes no attention row. Cache the ACTUAL native
 // allocation of these normalized inputs, not an assumed current-state result:
 // subtract/add and legacy normalization retain their exact rounding. This
 // cache belongs solely to the existing immutable projection baseline. Every
 // external callback above still runs; changed fields or inputs force a miss.
 const idleAppend=exactAppend&&quotedAppend.terms.currentAttentionDemand===0;
 let projected;
 if(idleAppend){
  const prior=baseline.idleAllocation,same=(a,b)=>a===b||!!a&&!!b&&Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>Object.hasOwn(b,k)&&Object.is(a[k],b[k]));
  const reuse=prior&&prior.graph===projectedGraph&&prior.input.capacity===projectedInput.capacity&&prior.input.used===projectedInput.used&&same(prior.input.legacyDemandByCategory,legacyDemandByCategory)&&prior.rows.length===projectedRows.length&&prior.rows.every((r,i)=>same(r,projectedRows[i]));
  if(!reuse)baseline.idleAllocation={graph:projectedGraph,input:projectedInput,rows:projectedRows,allocation:allocateAttention(projectedState,projectedInput,freshApi,projectedGraph,projectedRows)};
  const cached=baseline.idleAllocation.allocation;projected=sourceReadPhase?.immutableDisplay?cached:{...cached,rows:cached.rows.map(r=>({...r}))};
 }else projected=allocateAttention(projectedState,projectedInput,freshApi,projectedGraph,projectedRows,exactAppend?holderId:null);
 // Only the isolated worker display opts into immutable row aliases. Native
 // getView/quotes retain their caller-owned row allocation; no display array
 // survives this report, and no alias is installed on authoritative state.
 const snapshotRows=(allocation,id)=>{
  if(!sourceReadPhase?.immutableDisplay)return allocation.rows.filter(r=>r.componentId===id);
  let byComponent=sourceReadPhase.displayRows.get(allocation.rows);if(!byComponent){byComponent=new Map();sourceReadPhase.displayRows.set(allocation.rows,byComponent);}
  if(!byComponent.has(id))byComponent.set(id,allocation.rows.filter(r=>r.componentId===id));
  return byComponent.get(id);
 };
 const snapshot=(allocation,graph)=>{const componentId=graph.byHolder[holderId]||holderId,c=allocation.components.find(r=>r.id===componentId),local=allocation.nodeFactors[holderId]||{},row=allocation.rows.find(r=>r.id===rowId);return {componentId,holderIds:[...(c?.holderIds||[])],connectedToHome:componentId===graph.homeComponentId,capacity:n(c?.capacity),demand:n(c?.demand),allocated:n(c?.used),ratio:c?.ratio??1,overextended:!!c?.overextended,neuralAttentionSupply:n(c?.attentionSupply),effectiveEquivalentMinds:n(c?.effectiveEquivalentMinds),rowDemand:n(row?.demand),rowFactor:n(row?.factor),rowAllocated:n(row?.allocated),...local,rows:snapshotRows(allocation,componentId)};};
 const before=snapshot(current,currentGraph),after=snapshot(projected,projectedGraph),marginal=Object.fromEntries(['capacity','demand','allocated','neuralAttentionSupply','effectiveEquivalentMinds','rowDemand','rowFactor','activeKg','frontFactor','coordinationFactor','developingActiveKg'].map(k=>[k,(after[k]??0)-(before[k]??0)]));
 return {holderId,rowId,current:before,projected:after,marginal,legacyCapacity,projectedLegacyCapacity:Math.max(0,legacyCapacity+baseDelta),conditional:true,conditions:['Projected anatomy, paid supply and physical links must actually exist as shown.','Allocation uses current priorities and committed workload, not completed throughput.','Future field work and biological maturation still require their shared paid work and fuel.']};
}

export function planetaryCognitionFrontEffects(s,theaterId,api={}){
 const attention=planetaryCognitionAttention(s,{},api),local=attention.nodeFactors[theaterId];
 return {...(local||{frontFactor:1,coordinationFactor:1,stealthFactor:1,attentionDemand:0,focusMode:mode(s,theaterId)}),attentionRatio:attention.ratio,overextended:attention.overextended};
}
function connectedLink(s,theaterId,linkId){
 // A supplied sender can route rescue fuel to an intact but powerless receiver.
 // Requiring receiver fuel here would make the urgent-supply tactic unusable.
 return rows(s.planetaryMetabolism?.links).find(l=>(!linkId||l.id===linkId)&&l.enabled&&l.capitalKg>EPS&&[l.fromId,l.toId].includes(theaterId)&&[l.fromId,l.toId].every(id=>n(node(s,id)?.roles?.synapse)>EPS));
}
function physicalReason(s,p){
 const r=node(s,p.theaterId);if(!r||!living(r)||n(r.roles.synapse)<=EPS)return 'This plan needs surviving mature local synaptic tissue. Immature or lost anatomy cannot think.';
 if(n(r.fuelKg)<=EPS||n(r.operatingFactor)<=0)return 'Resupply this local neural body before it can think or coordinate work.';
 if(p.kind==='convoy-coordination'&&!connectedLink(s,p.theaterId,p.linkId))return 'Connect the supplied sender to a surviving mature receiving body through this intact, paid artery.';
 if(['deceptive-feint','covert-feeding'].includes(p.kind)&&n(r.roles.infiltration)<=EPS)return 'A concealed or misleading trail needs actual surviving local infiltration bodies.';
 return '';
}
/** Read the exact retained plan's current native admission gates. Paused and
 * idle are previous-tick telemetry, not explicit player pause orders. This
 * probe consumes no work and neither replaces sources nor advances the clock. */
export function planetaryCognitionPlanSupport(s,planId,api={},read={}){
 const p=rows(model(s)?.plans).find(p=>p.id===planId);if(!p)return fail('The exact selected neural plan is no longer available.');
 const reason=planIdleReason(s,p,read)||physicalReason(s,p)||(!p.sources.every(r=>sourceIsCurrent(s,r,read))?'The original neural source evidence is no longer available.':'');
 if(reason)return fail(reason);
 const factor=n(planetaryCognitionAttention(s,{},api).planFactors?.[p.id]);
 return factor>0?ok({attentionFactor:factor}):fail('The selected neural preparation has no current attention. Review its source support and priorities.');
}
const actionKind=action=>String(action||'').replace(/^planetary-cognition-/,''),gate=s=>s.ending||s.event||s.lifeStory?.pending?'Resolve the current moment before changing attention.':'';
export function planetaryCognitionQuote(s,action,p={},api={},read={}){
 if(String(action).startsWith('planetary-outcome-'))return planetaryOutcomePlanQuote(s,action,p,api);
 if(!String(action||'').startsWith('planetary-cognition-'))return null;
 const kind=actionKind(action),blocked=gate(s);if(blocked)return fail(blocked);
 if(kind==='cancel'){const plan=rows(model(s)?.plans).find(r=>r.id===p.planId);return plan?ok({planId:plan.id,costKg:0}):fail('Choose an existing plan to stop.');}
 if(kind==='focus')return planetaryTheaterDefinition(p.theaterId)&&node(s,p.theaterId)&&Object.hasOwn(FOCUS,p.mode)?ok({theaterId:p.theaterId,mode:p.mode,costKg:0}):fail('Choose an existing body and an attention focus.');
 if(kind!=='plan'||!definition(p.kind))return fail('Choose a known neural plan.');
 if(!planetaryTheaterDefinition(p.theaterId)||!node(s,p.theaterId))return fail('Choose a real situated body for this plan.');
 if(rows(model(s)?.plans).some(r=>r.theaterId===p.theaterId&&r.kind===p.kind))return fail('This exact tactic is already being maintained here. Focus it or stop it instead of duplicating the same order.');
 const link=p.kind==='convoy-coordination'?connectedLink(s,p.theaterId,p.linkId):null,proposal={kind:p.kind,theaterId:p.theaterId,linkId:link?.id||p.linkId||null},reason=physicalReason(s,proposal);if(reason)return fail(reason);
 const source=chooseSources(s,p.kind,p.theaterId,api,read);if(source.reason)return fail(source.reason);
 const d=definition(p.kind),terms=planWorkTerms(s,proposal,read),{idleReason,currentAttentionDemand}=terms,rowId=`prospective:plan:${p.theaterId}:${p.kind}`,projectedState={...s,planetaryCognition:{...model(s),plans:[...rows(model(s)?.plans),{...proposal,id:rowId}]}},attentionProjection=planetaryCognitionProjection(s,{holderId:p.theaterId,projectedState,rowId},api,{},read,{plan:projectedState.planetaryCognition.plans.at(-1),terms}),expectedAttentionFactor=attentionProjection.projected.rowFactor;
 const transferred=p.kind==='covert-feeding'&&!source.sources.some(r=>r.theaterId===p.theaterId),knowledgeScope=transferred?'transferred-habits':'sourced-familiarity',knowledgeDescription=transferred?'Transferred generic concealment habits work at half strength here. They reveal no local routes, forces or orders.':'The plan has a genuine source familiar with its stated scope.';
 return ok({...proposal,name:d.name,complexity:d.complexity,...terms,workKgPerSecond:idleReason?0:terms.workKgPerSecond,preparationWorkKgPerSecond:idleReason?0:terms.preparationWorkKgPerSecond,whenActiveWorkKgPerSecond:terms.workKgPerSecond,whenActivePreparationWorkKgPerSecond:terms.preparationWorkKgPerSecond,preparationSeconds:C.preparationSeconds,preparationWorkKg:terms.preparationWorkKgPerSecond*C.preparationSeconds,preparationFuelKg:terms.preparationWorkKgPerSecond*C.preparationSeconds*PLANETARY_METABOLISM.processingFuelKgPerRawKg,preparationFuelKgPerSecond:(idleReason?0:terms.preparationWorkKgPerSecond)*PLANETARY_METABOLISM.processingFuelKgPerRawKg,fuelKgPerSecond:(idleReason?0:terms.workKgPerSecond)*PLANETARY_METABOLISM.processingFuelKgPerRawKg,expectedPreparationSeconds:expectedAttentionFactor>0?C.preparationSeconds/expectedAttentionFactor:null,attentionProjection,sources:source.sources,expectedAttentionFactor,startsIdle:!!idleReason,idleReason,currentAttentionDemand,knowledgeScope,knowledgeDescription,warning:[idleReason?`Idle until needed: ${idleReason}`:'',!idleReason&&expectedAttentionFactor<1?'Attention is stretched. This plan remains possible but competes with research, other fronts and concealment.':'',transferred?knowledgeDescription:''].filter(Boolean).join(' '),costKg:0});
}
export function planetaryCognitionAction(s,action,p={},api={}){
 if(String(action).startsWith('planetary-outcome-')){const q=planetaryOutcomePlanQuote(s,action,p,api);if(!q.ok)return q;s.planetaryCognition??=createPlanetaryCognition(s);return planetaryOutcomePlanAction(s,action,p,api);}
 if(!String(action||'').startsWith('planetary-cognition-'))return null;
 const q=planetaryCognitionQuote(s,action,p,api);if(!q.ok)return q;s.planetaryCognition??=createPlanetaryCognition(s);const m=model(s),kind=actionKind(action);rememberConnectedKnowledge(s,api);
 if(kind==='focus'){m.focus[q.theaterId]=q.mode;return ok({message:q.mode==='instinct'?'This body falls back on simple instincts, freeing attention for other work.':'Attention is shared with this front at its chosen priority.'});}
 if(kind==='cancel'){const plan=m.plans.find(r=>r.id===q.planId);m.totals.archivedWorkKg+=plan.workKg;m.totals.archivedFuelKg+=plan.fuelKg;m.totals.cancelledPlans++;m.plans=m.plans.filter(r=>r!==plan);return ok({message:'The plan stops. Its spent work and fuel are not refunded, and no neural tissue is duplicated.'});}
 const plan={id:`planetary-plan-${++m.serial}`,kind:q.kind,theaterId:q.theaterId,linkId:q.linkId,createdAt:now(s),sources:structuredClone(q.sources),preparedSeconds:0,activeSeconds:0,workKg:0,fuelKg:0,lastPaidAt:null,paidThroughAt:null,lastOutwardAt:null,fundingFactor:0,attentionFactor:0,status:q.startsIdle?'idle':'preparing',reason:q.idleReason||'Paid preparation has not begun.'};m.plans.push(plan);
 return ok({planId:plan.id,message:'The plan is committed to existing attention and actual shared neural work. It provides no effect before paid preparation.'});
}
export function planetaryCognitionTick(s,dt,api={}){
 if(!model(s)&&sourceRecords(s).length)s.planetaryCognition=createPlanetaryCognition(s);const m=model(s);if(!m||!(dt>0)||!Number.isFinite(dt)||s.ending||now(s)<=m.lastTickAt)return;
 const seconds=Math.min(dt,now(s)-m.lastTickAt),attention=planetaryCognitionAttention(s,{},api),read={};m.lastTickAt=now(s);rememberConnectedKnowledge(s,api,read);
 for(const p of m.plans){
  p.fundingFactor=0;p.attentionFactor=0;
  const idle=planIdleReason(s,p,read);if(idle){p.status='idle';p.reason=idle;continue;}
  const invalid=physicalReason(s,p)||(!p.sources.every(r=>sourceIsCurrent(s,r,read))?'The original neural source evidence is no longer available.':'');
  if(invalid){p.status='paused';p.reason=invalid;continue;}
  const terms=planWorkTerms(s,p,read),preparing=p.preparedSeconds<C.preparationSeconds-EPS,attentionFactor=n(attention.planFactors[p.id]);
  const rate=preparing?terms.preparationWorkKgPerSecond:terms.workKgPerSecond,request=rate*seconds*attentionFactor;
  const paid=(api.takePlanetaryConstructionCapacity||takePlanetaryConstructionCapacity)(s,p.theaterId,request,seconds),amount=paid?.ok?Math.min(request,n(paid.amountKg)):0;
  if(!(amount>EPS)){p.status='paused';p.reason=paid?.reason||'Other work, transport or attention uses the available neural capacity. Supply the body or change priorities.';continue;}
  const fuel=amount*PLANETARY_METABOLISM.processingFuelKgPerRawKg,factor=request>0?Math.min(1,amount/request):0;p.workKg+=amount;p.fuelKg+=fuel;m.totals.workKg+=amount;m.totals.fuelKg+=fuel;p.attentionFactor=attentionFactor;
  if(preparing){const before=p.preparedSeconds;p.preparedSeconds=Math.min(C.preparationSeconds,before+seconds*factor*attentionFactor);p.status=p.preparedSeconds>=C.preparationSeconds-EPS?'active':'preparing';if(p.status==='active'){p.preparedSeconds=C.preparationSeconds;m.totals.preparedPlans++;}p.reason=p.status==='active'?'Preparation is complete; continuing work and attention are still required.':'Real neural work is preparing the plan.';}
  else {p.activeSeconds+=seconds*factor*attentionFactor;p.status='active';p.lastPaidAt=now(s);p.paidThroughAt=now(s)+Math.min(C.paidProjectionSeconds,seconds);p.fundingFactor=factor;p.reason=attentionFactor<.999?'The plan is working, but attention is fraying across competing commitments.':'This plan is supplied and sharing actual attention.';recordOutwardFeint(s,p,api);}
 }
 planetaryOutcomePlanTick(s,seconds,api,attention);
}
function recordOutwardFeint(s,p,api){
 if(p.kind!=='deceptive-feint'||!api.recordPlanetaryWarObservation||p.lastOutwardAt!==null&&now(s)-p.lastOutwardAt<30)return;
 const witnessed=rows(s.planetaryWar?.observations).some(o=>o.theaterId===p.theaterId&&['attack','harvest','occupation'].includes(o.kind)&&Number.isFinite(o.observedAt)&&o.observedAt<=now(s)&&now(s)-o.observedAt<=120);
 if(!witnessed)return;
 const meld=rows(nativeMelds(s,api).nodes).find(r=>r.theaterId===p.theaterId),exposedKg=Math.min(n(meld?.matureKg),n(meld?.effectiveMatureKg));if(!(exposedKg>0))return;
 // A paid outward tactic may reveal its actual local supported substrate.
 // Passive thought, a remote meld and historical sources never make a trail.
 const out=api.recordPlanetaryWarObservation(s,{theaterId:p.theaterId,kind:'neural',sourceId:`${p.id}:${Math.floor(now(s)/30)}`,swarmMassKg:exposedKg});if(out?.ok)p.lastOutwardAt=now(s);
}
export function planetaryCognitionEffects(s,theaterId,options={},api={},read={}){
 // Third-argument API compatibility keeps direct engine callbacks convenient.
 if(options.attention||options.usedAttention||options.planetaryNeuralMeldStatus){api=options;options={};}
 const effect={warningResponse:0,convoyCoordination:0,deceptiveFeint:0,covertFeeding:0,covertFeedingTissueKg:0,planIds:[],paidThroughAt:null,convoyLinkId:null};
 // Most calls ask about an absent, preparing or expired local tactic. Avoid
 // constructing the global graph until a real paid effect needs allocation.
 let attention;
 for(const p of rows(model(s)?.plans).filter(p=>p.theaterId===theaterId)){
  if(p.status!=='active'||p.preparedSeconds!==C.preparationSeconds||!(p.fundingFactor>0)||p.lastPaidAt===null||p.paidThroughAt===null||p.lastPaidAt>now(s)||now(s)>p.paidThroughAt+EPS||options.currentTickOnly&&p.lastPaidAt!==now(s)||planIdleReason(s,p,read)||!p.sources.every(r=>sourceIsCurrent(s,r,read)))continue;
  attention??=planetaryCognitionAttention(s,{},api);
  const r=node(s,theaterId),neuralFactor=Math.min(1,n(r.roles.synapse)/100),instinct=mode(s,theaterId)==='instinct'?.25:1,value=clamp(p.fundingFactor*Math.min(p.attentionFactor,n(attention.planFactors[p.id]))*planSourceConfidence(s,p)*neuralFactor*instinct);
  if(!(value>0))continue;const key=effectKey[p.kind];effect[key]=Math.max(effect[key],value*(['deceptiveFeint','covertFeeding'].includes(key)?Math.min(1,n(r.roles.infiltration)/1000):1));effect.planIds.push(p.id);effect.paidThroughAt=Math.max(effect.paidThroughAt||0,p.paidThroughAt);if(p.kind==='convoy-coordination')effect.convoyLinkId=p.linkId;
 }
 // This is only situated mature feeding anatomy that current, unreserved
 // infiltration can screen. It never conceals all observed body mass and does
 // not turn old knowledge into a permanent protection multiplier.
 const local=node(s,theaterId);effect.covertFeedingTissueKg=Math.min(n(local?.roles?.feeding),n(local?.roles?.infiltration)*C.covertFeedingPerInfiltrationKg)*effect.covertFeeding;
 return effect;
}
export function planetaryCognitionProof(s,api={},read={}){
 const m=model(s),totals=m?.totals||createPlanetaryCognition(s).totals,work=sum(rows(m?.plans).map(p=>p.workKg))+totals.archivedWorkKg,fuel=sum(rows(m?.plans).map(p=>p.fuelKg))+totals.archivedFuelKg;
 return {attentionSupply:planetaryCognitionAttentionSupply(s,api),attentionDemand:planetaryCognitionAttentionDemand(s,api,read),activePlans:rows(m?.plans).filter(p=>p.status==='active'&&!planIdleReason(s,p,read)).length,idlePlans:rows(m?.plans).filter(p=>!!planIdleReason(s,p,read)).length,planCount:rows(m?.plans).length,...totals,workBalanced:Math.abs(work-totals.workKg)<=Math.max(EPS,work*1e-10),fuelBalanced:Math.abs(fuel-totals.fuelKg)<=Math.max(EPS,fuel*1e-10),materialGrantedKg:0,peopleCreated:0};
}
/** Explicit selected-panel read only. Never called by native attention or ticks. */
export function planetaryCognitionCommitmentForecast(s,holderId,api={},options={}){
 const read={},evaluate=shadow=>planetaryCognitionProjection(s,{holderId,projectedState:shadow},api,{},read).projected;
 return planetaryNativeCommitmentForecast(s,holderId,api,evaluate,options);
}
export function planetaryCognitionView(s,api={}, {displayRequest=null}={}){
 const forecastId=displayRequest?.theaterId,forecastRequested=!!forecastId&&['operations','lesser'].includes(displayRequest.tab)&&rows(displayRequest.openSections).includes(`neural-support-${forecastId}`);
 const commitmentForecasts=forecastRequested?{[forecastId]:planetaryCognitionCommitmentForecast(s,forecastId,api,{page:Math.max(0,...rows(displayRequest.openSections).filter(k=>k.startsWith(`paid-forecast-page-${forecastId}-`)).map(k=>Number(k.slice(`paid-forecast-page-${forecastId}-`.length))).filter(Number.isSafeInteger))})}:{};
 const read={},sources=sourceLookup(s,read).sources,attention={...planetaryCognitionAttention(s,{},api),committedRows:planetaryCognitionCommittedDemandRows(s)},melds=nativeMelds(s,api);
 return {commitmentForecasts,visible:values(s.planetaryMetabolism?.nodes).some(living),support:planetaryNeuralSupportView(s,api),explanation:'Retained human tissue and costly grown cortex share existing attention. Support, fuel and real connections determine what each component can use. Overextension slows coordination rather than forbidding more bodies. Genetic protection still belongs to physical adaptations, not memories.',attention,melds:{...melds,attentionSupply:planetaryCognitionAttentionSupply(s,api)},totals:planetaryCognitionProof(s,api,read),sourceSummary:{humanGeographies:uniqueHumanGeographies(sources).length,animalSources:sources.filter(r=>r.knowledge==='animal-reflexes').length,knowledgeKinds:[...new Set(sources.map(r=>r.knowledge))],limitation:'Human knowledge is sourced, local and historical. It does not reveal current forces, arsenals or secret orders, and creates no surviving personalities.'},nodes:values(s.planetaryMetabolism?.nodes).filter(living).map(r=>{
  const id=r.theaterId,effects=planetaryCognitionEffects(s,id,{},api,read),local=attention.nodeFactors[id];
  return {theaterId:id,name:planetaryTheaterDefinition(id)?.name||id,matureNeuralKg:n(r.roles.synapse),focusMode:mode(s,id),...local,focusOptions:Object.entries(FOCUS).map(([mode,d])=>({id:mode,name:d.name,action:'planetary-cognition-focus',payload:{theaterId:id,mode}})),plans:rows(model(s)?.plans).filter(p=>p.theaterId===id).map(p=>{const idle=planIdleReason(s,p,read);return {...structuredClone(p),...(idle?{status:'idle',reason:idle}:{}),attentionDemand:planWorkTerms(s,p,read).currentAttentionDemand,name:definition(p.kind).name,description:definition(p.kind).description,preparationSeconds:C.preparationSeconds,progress:p.preparedSeconds/C.preparationSeconds,sourceLabels:p.sources.map(r=>r.label),sourceConfidence:planSourceConfidence(s,p),effect:effects[effectKey[p.kind]],...(p.kind==='covert-feeding'?{covertFeedingTissueKg:effects.covertFeedingTissueKg}:{}),cancelAction:'planetary-cognition-cancel',cancelPayload:{planId:p.id}};}),...(displayRequest?{offersStatus:cognitionOffersRequested(displayRequest,id)?'current':'deferred'}:{}),offers:!cognitionOffersRequested(displayRequest,id)?null:PLANS.map(d=>{const payload={theaterId:id,kind:d.id};return {...d,preparationSeconds:C.preparationSeconds,action:'planetary-cognition-plan',payload,quote:planetaryCognitionQuote(s,'planetary-cognition-plan',payload,api,read)};})};
 })};
}
export function restorePlanetaryCognition(raw,s){
 if(raw===undefined||raw===null)return null;
 sourceCache.delete(s);
 const bad=()=>{throw Error('The planetary cognition record is malformed.');},number=(x,max=1e18)=>{if(typeof x!=='number'||!Number.isFinite(x)||x<0||x>max)bad();},shape=(x,keys)=>{if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).sort().join('|')!==keys.split(' ').sort().join('|'))bad();};
 if(raw.version===1){raw=structuredClone(raw);raw.version=C.version;raw.knowledgeByHolder={};raw.knowledgeSeen={};ingestKnowledge(s,raw,{});for(const p of rows(raw.plans)){raw.knowledgeByHolder[p.theaterId]??=[];for(const ref of p.sources)if(!raw.knowledgeByHolder[p.theaterId].some(x=>x.key===ref.key))raw.knowledgeByHolder[p.theaterId].push(structuredClone(ref));}}
 shape(raw,'version createdAt lastTickAt serial focus knowledgeByHolder knowledgeSeen plans totals'+(Object.hasOwn(raw,'outcomePlans')?' outcomePlans':''));if(Object.hasOwn(raw,'outcomePlans'))validatePlanetaryOutcomePlans(raw.outcomePlans,s);if(!raw.knowledgeByHolder||Array.isArray(raw.knowledgeByHolder)||!raw.knowledgeSeen||Array.isArray(raw.knowledgeSeen)||Object.entries(raw.knowledgeSeen).some(([key,value])=>typeof key!=='string'||typeof value!=='string'||value.length>1000))bad();for(const [id,refs]of Object.entries(raw.knowledgeByHolder)){if(typeof id!=='string'||!Array.isArray(refs)||refs.some(ref=>!sourceIsCurrent(s,ref)))bad();}if(raw.version!==C.version)bad();number(raw.createdAt,now(s));number(raw.lastTickAt,now(s));number(raw.serial);if(!Number.isSafeInteger(raw.serial)||raw.lastTickAt<raw.createdAt||!raw.focus||typeof raw.focus!=='object'||Array.isArray(raw.focus)||!Array.isArray(raw.plans))bad();
 for(const [id,focus]of Object.entries(raw.focus))if(!planetaryTheaterDefinition(id)||!node(s,id)||!Object.hasOwn(FOCUS,focus))bad();
 shape(raw.totals,'workKg fuelKg preparedPlans cancelledPlans archivedWorkKg archivedFuelKg');for(const v of values(raw.totals))number(v);for(const k of ['preparedPlans','cancelledPlans'])if(!Number.isSafeInteger(raw.totals[k]))bad();
 const ids=new Set(),kinds=new Set();let prepared=0;
 for(const p of raw.plans){
  shape(p,'id kind theaterId linkId createdAt sources preparedSeconds activeSeconds workKg fuelKg lastPaidAt paidThroughAt lastOutwardAt fundingFactor attentionFactor status reason');const d=definition(p.kind),identity=/^planetary-plan-([1-9][0-9]*)$/.exec(p.id);
  if(!identity||Number(identity[1])>raw.serial||ids.has(p.id)||!d||!planetaryTheaterDefinition(p.theaterId)||!node(s,p.theaterId)||kinds.has(`${p.theaterId}:${p.kind}`)||!['preparing','active','paused','idle'].includes(p.status)||typeof p.reason!=='string'||p.reason.length>512)bad();ids.add(p.id);kinds.add(`${p.theaterId}:${p.kind}`);
  number(p.createdAt,now(s));if(p.createdAt<raw.createdAt)bad();for(const k of ['preparedSeconds','activeSeconds','workKg','fuelKg'])number(p[k]);for(const k of ['fundingFactor','attentionFactor'])number(p[k],1);
  if(p.preparedSeconds>C.preparationSeconds||p.preparedSeconds+p.activeSeconds>now(s)-p.createdAt+EPS||p.status==='active'&&p.preparedSeconds!==C.preparationSeconds||p.fundingFactor>0&&(p.preparedSeconds!==C.preparationSeconds||p.status!=='active'))bad();if(p.preparedSeconds===C.preparationSeconds)prepared++;
  if(p.lastPaidAt===null||p.paidThroughAt===null){if(p.lastPaidAt!==null||p.paidThroughAt!==null||p.fundingFactor>0)bad();}else{number(p.lastPaidAt,raw.lastTickAt);number(p.paidThroughAt,raw.lastTickAt+C.paidProjectionSeconds);if(p.paidThroughAt<p.lastPaidAt||p.paidThroughAt>p.lastPaidAt+C.paidProjectionSeconds+EPS||p.lastPaidAt<p.createdAt+C.preparationSeconds-EPS)bad();}
  if(p.lastOutwardAt!==null){number(p.lastOutwardAt,p.lastPaidAt??0);if(p.kind!=='deceptive-feint'||p.lastOutwardAt<p.createdAt+C.preparationSeconds-EPS)bad();}
  if(p.kind==='convoy-coordination'){if(typeof p.linkId!=='string'||!rows(s.planetaryMetabolism?.links).some(l=>l.id===p.linkId&&[l.fromId,l.toId].includes(p.theaterId)))bad();}else if(p.linkId!==null)bad();
  if(!Array.isArray(p.sources)||p.sources.length!==(['warning-dispersal','covert-feeding'].includes(p.kind)?1:2)||new Set(p.sources.map(r=>r.key)).size!==p.sources.length)bad();for(const ref of p.sources){shape(ref,'key kind sourceSystem sourceId eventId cursor siteId domainId geography theaterId observedAt knowledge label');if(typeof ref.label!=='string'||ref.label.length>256||!sourceIsCurrent(s,ref)||ref.observedAt!==null&&ref.observedAt>p.createdAt)bad();}
  if(p.kind!=='warning-dispersal'&&p.sources.some(r=>r.knowledge!=='human-habits')||['deceptive-feint','convoy-coordination'].includes(p.kind)&&new Set(p.sources.map(r=>r.geography)).size<2||p.kind==='deceptive-feint'&&!p.sources.some(r=>r.theaterId===p.theaterId))bad();
  const minWork=p.preparedSeconds*d.preparationWorkKgPerSecond+p.activeSeconds*d.workKgPerSecond;if(p.workKg+Math.max(EPS,p.workKg*1e-10)<minWork||Math.abs(p.fuelKg-p.workKg*PLANETARY_METABOLISM.processingFuelKgPerRawKg)>Math.max(EPS,p.fuelKg*1e-10))bad();
 }
 if(prepared>raw.totals.preparedPlans||raw.totals.preparedPlans>raw.serial||raw.plans.length+raw.totals.cancelledPlans!==raw.serial)bad();
 const proof=planetaryCognitionProof({...s,planetaryCognition:raw});if(!proof.workBalanced||!proof.fuelBalanced||raw.totals.fuelKg>n(s.planetaryMetabolism?.totals?.fuelBurnedKg)+Math.max(EPS,raw.totals.fuelKg*1e-10))bad();
 return structuredClone(raw);
}

/** Requested literal work kilograms for the next native step, before allocation. */
export function planetaryCognitionWorkDemand(s,theaterId,seconds=.25,read={}){if(!(seconds>0)||!Number.isFinite(seconds))return 0;return planetaryOutcomePlanWorkDemand(s,theaterId)+sum(rows(model(s)?.plans).filter(p=>p.theaterId===theaterId&&definition(p.kind)).map(p=>{const terms=planWorkTerms(s,p,read);return terms.idleReason?0:(p.preparedSeconds<C.preparationSeconds-EPS?terms.preparationWorkKgPerSecond:terms.workKgPerSecond)*seconds;}));}
