import {deprecatedPathsEnabled} from './deprecated-paths.js';
import { swarmArchivedPathProcessed } from './hunger-swarm-retention.js';
/** Authored regional correspondence over native receipts. No economy lives here. */
import { LIVING_EARTH_CAMPAIGNS, LIVING_EARTH_STORY_SCENES, LIVING_EARTH_CHARACTERS } from './living-earth-story-content.js';
import { LIVING_EARTH_LIFE_SCENES, LIVING_EARTH_LIFE_THREADS, LIVING_EARTH_RECKONING_SCENES } from './living-earth-life-content.js';
import { hungerMindsActionQuote, hungerMindsInstitutionOperating } from './hunger-minds.js';
import { dominionTermsActionQuote } from './dominion.js';
import { hungerPathsJourneyView } from './hunger-paths.js';
import { evolutionAftermathView } from './evolution-aftermath.js';
import { HUNGER_PAIRINGS } from './hunger-sovereignty.js';
import { hungerIncorporationView } from './hunger-incorporation.js';
import { lifeWorldView } from './life-world.js';
import { earthObserversActionQuote, earthObserversRecordCorrespondence, earthObserversCorrespondenceView, earthObserversValidateStorySources, earthObserverCorrespondenceReason } from './earth-observers.js';
import { fleetQuote, fleetPassengerLandingQuote } from './fleet.js';
import { SOCIETY_FAMILIES } from './evolution-society-content.js';
import { ORGANS } from './content.js';
import { daughterAt } from './governance.js';
import { VESSEL_ROLES, vesselUpkeep } from './fleet-state.js';
import { campaignResidentsView } from './campaign-residents.js';
import { operationReason } from './forces.js';
import { institutionsActionQuote } from './institutions.js';
import { marineRequiresPassage } from './hunger-marine.js';
import { hungerResponseView } from './hunger-response.js';
import { hungerSwarmView } from './hunger-swarm.js';
import { hungerServicesView } from './hunger-services.js';
import { regionalDevelopmentView } from './regional-development.js';
import { hungerCommunitiesView } from './hunger-communities.js';
import { hungerSovereigntyReason } from './hunger-sovereignty.js';
import { resolveNarrativeText } from './narrative-cohesion.js';
import { earthSiteName } from './earth-setting.js';

export const LIVING_EARTH_STORY_VERSION = 1;
export const LIVING_EARTH_STORY_LIMITS = Object.freeze({ queue:12, records:108, promises:128, observations:8, cadence:30 });
const MAX=1e12, at=(s,id)=>s.sites?.find(t=>t.id===id), n=x=>Number.isFinite(x)?x:0;
const CATALOG=Object.freeze([...LIVING_EARTH_STORY_SCENES,...LIVING_EARTH_LIFE_SCENES]), THREADS=Object.freeze([...LIVING_EARTH_CAMPAIGNS,...LIVING_EARTH_LIFE_THREADS]);
const scene=id=>CATALOG.find(d=>d.id===id), campaign=id=>THREADS.find(d=>d.id===id);
const predecessor=d=>d.sequence==='independent'||d.aftermathBinding?null:CATALOG.find(x=>x.campaignId===d.campaignId&&x.order===d.order-1);
const good=(message='')=>({ok:true,message}), bad=message=>({ok:false,message});
const known=(s,id)=>!!(at(s,id)?.discovered||at(s,id)?.owned);
const own=t=>!!(t?.owned&&!t.ruined&&t.health>0);
const commanded=(s,t)=>own(t)&&t.owner!=='sibling'&&!daughterAt(s,t);
const personName=p=>SOCIETY_FAMILIES.find(h=>h.id===p?.householdId)?.elder||'the supported resident';
const vesselName=v=>`${VESSEL_ROLES[v?.role]?.name||'Vessel'} ${v?.id?.match(/\d+$/)?.[0]||''}`.trim();
const organName=id=>ORGANS.find(o=>o.id===id)?.name||id.replaceAll('_',' ');
const workName=id=>({water:'water plant',carbon:'carbon collector',remediation:'remediation plant',ecology_restoration:'ecology restoration',independent_habitat:'independent habitat',protected_refuge:'protected refuge',shelter_evacuation:'shelter evacuation',evacuation:'evacuation'})[id]||id.replaceAll('_',' ');
const rows=s=>s.livingEarthStory?.records||[];
const reserveValues=Object.freeze([40,60,80,120,180,200,240,500,1000,3000,6000]);
const localJobs=(s,key,id)=> (s[key]?.jobs||[]).filter(j=>j.siteId===id);
const time=s=>Math.max(0,n(s.elapsed));
const ref=(kind,id,siteId,atTime=0,amount=0)=>({kind,id:String(id),siteId,at:Math.max(0,n(atTime)),amount:Math.max(0,n(amount))});
export function createLivingEarthStory(s={}) {return {version:1,createdAt:time(s),nextAt:time(s)+30,pending:null,arrivals:[],records:[],promises:[]};}

/** Unknown proof identifiers fail closed. Current policy alone proves no deed. */
export function livingEarthStoryProof(s,kind,siteId,api={}) {
 if(!known(s,siteId))return null;
 const t=at(s,siteId), services=localJobs(s,'hungerServices',siteId), verified=services.filter(j=>j.status==='active'&&j.processed>0&&j.paidUpkeep>0&&j.serviceSeconds>=20);
 const service=verified.find(j=>kind==='service'||j.kind===kind);
 if(['service','water','carbon','remediation'].includes(kind))return service?ref(kind,service.id,siteId,service.completedAt,service.processed):null;
 if(kind==='living-person'){const person=(s.hungerMinds?.people||[]).find(r=>r.siteId===siteId&&r.status==='active'&&r.paidUpkeep>0&&r.supportedSeconds>0&&s.evolutionSociety?.households.some(h=>h.id===r.householdId&&h.status==='home'&&h.siteId===siteId));return person?ref(kind,person.id,siteId,person.completedAt,person.paidUpkeep):null;}
 if(kind==='independent-member'){const member=(s.campaign?.daughters||[]).find(d=>d.status==='independent'&&d.history?.length&&d.holdings?.some(id=>known(s,id)&&own(at(s,id))&&daughterAt(s,at(s,id))?.id===d.id&&(id===siteId||t.neighbors?.includes(id))));return member?ref(kind,member.id,siteId,member.history.at(-1).time,member.spent):null;}
 if(kind==='consumed-loss'){const loss=(s.lifeAccount?.receipts||[]).find(r=>r.siteId===siteId&&r.outcome==='consumed'&&r.people>0);return loss?ref(kind,`${loss.sourceSystem}:${loss.sourceId}:${loss.eventId}`,siteId,loss.at,loss.people):null;}
 if(kind==='contact')return s.flags?.encounter&&s.discoveries?.includes('language')?ref(kind,'language-contact',siteId):null;
 if(kind==='anatomy') {const count=Object.values(t.organs||{}).reduce((a,b)=>a+n(b),0);return own(t)&&count>0?ref(kind,'installed-anatomy',siteId,0,count):null;}
 if(kind==='inhabited')return t.population>0?ref(kind,'current-census',siteId,0,t.population):null;
 if(kind==='regional-work') {const j=(s.regionalDevelopment?.projects||[]).find(j=>j.siteId===siteId&&j.status==='active'&&j.serviceSeconds>0&&j.upkeepPaid>0);return j?ref(kind,j.id,siteId,j.completedAt,j.serviceSeconds):null;}
 if(kind==='service-interruption'){const j=services.find(j=>j.processed>0&&['suspended','ended','lost'].includes(j.status));return j?ref(kind,j.id,siteId,j.endedAt??j.completedAt,j.processed):null;}
 if(kind==='remediation-complete'){const js=services.filter(j=>j.kind==='remediation'),burden=js[0]?.burden,net=js.reduce((a,j)=>a+j.processed-j.released,0),j=js.find(j=>j.status==='active'&&j.paidUpkeep>0);return burden>0&&j&&js.every(j=>j.burden===burden)&&net+1e-7>=burden?ref(kind,j.id,siteId,j.completedAt,net):null;}
 if(kind==='arrival'||kind==='people-arrival'){const landed=(s.fleet?.history||[]).find(h=>h.kind==='landed-passengers'&&h.targetId===siteId&&h.amount>0);if(landed)return ref(kind,landed.id,siteId,landed.time,landed.amount);const j=(s.hungerResponse?.convoys||[]).find(j=>j.targetId===siteId&&j.status==='completed'&&j.moved>0)||(s.campaignResidents?.journeys||[]).find(j=>j.targetId===siteId&&j.moved>0&&j.playerPaid+j.civicPaid>0);return j?ref(kind,j.id,siteId,j.endedAt??j.startedAt,j.moved):null;}
 if(kind==='coercive-incorporation'){const b=(s.hungerIncorporation?.batches||[]).find(b=>b.siteId===siteId&&b.status==='supported'&&b.count>0&&b.coercive);return b?ref(kind,b.sourceJobId,siteId,0,b.count):null;}
 if(kind==='resistance'){const o=(s.forces?.operations||[]).find(o=>o.targetId===siteId&&o.actorId!=='player'&&o.kind!=='defend'&&o.initialCapital>0&&o.initialSupport>0&&['moving','fighting','holding'].includes(o.status));return o?ref(kind,o.id,siteId,o.startedAt,o.initialCapital):null;}
 if(kind==='evacuation') {const r=(s.lifeAccount?.receipts||[]).find(r=>r.siteId===siteId&&r.outcome==='evacuated'&&r.people>0);if(r)return ref(kind,`${r.sourceSystem}:${r.sourceId}:${r.eventId}`,siteId,r.at,r.people);const j=(s.hungerResponse?.convoys||[]).find(j=>j.sourceId===siteId&&j.status==='completed'&&j.moved>0);return j?ref(kind,j.id,siteId,j.endedAt,j.moved):null;}
 if(kind==='passage-arrival') {
  const j=(s.hungerMarine?.passages||[]).find(j=>j.targetId===siteId&&['delivered','landed','used','unloaded'].includes(j.status)&&j.initialFuel>0&&j.travelDuration>0&&j.deliveredAt!==null&&j.departedAt!==null&&j.deliveredAt>=j.departedAt+j.travelDuration);if(j)return ref(kind,j.id,siteId,j.deliveredAt,j.initialFuel);
  const history=s.fleet?.history||[];for(const arrival of history.filter(h=>h.actorId==='player'&&h.kind==='arrived'&&h.targetId===siteId)){const departure=history.filter(h=>h.kind==='departed'&&h.vesselId===arrival.vesselId&&h.time<=arrival.time).at(-1);if(departure?.targetId===siteId&&departure.amount>0&&departure.time<arrival.time)return ref(kind,arrival.id,siteId,arrival.time,departure.amount);}
  return null;
 }
 if(kind==='passage') {const j=(s.hungerMarine?.passages||[]).find(j=>(j.sourceId===siteId||j.targetId===siteId)&&['delivered','landed','used','unloaded'].includes(j.status)&&j.initialFuel>0&&j.travelDuration>0&&j.deliveredAt>=j.departedAt+j.travelDuration);return j?ref(kind,j.id,siteId,j.deliveredAt,j.initialFuel):null;}
 if(kind==='conversion') {const j=localJobs(s,'hungerSwarm',siteId).find(j=>j.kind==='convert'&&j.status==='complete'&&j.processed>0);return j?ref(kind,j.id,siteId,j.endedAt,j.processed):null;}
 if(kind==='quota') {const q=s.hungerSovereignty?.tributes?.[siteId];return q?.paid>0?ref(kind,siteId,siteId,0,q.paid):null;}
 if(kind==='incorporation') {const b=(s.hungerIncorporation?.batches||[]).find(b=>b.siteId===siteId&&b.status==='supported'&&b.count>0);return b?ref(kind,b.sourceJobId,siteId,0,b.count):null;}
 if(kind==='paid-inspection') {const a=(s.hungerCommunities?.arcs||[]).find(a=>a.siteId===siteId&&a.access==='publish'&&a.choices.some(c=>c.choice==='publish'&&c.cost>0));return a?ref(kind,a.id,siteId,a.startedAt,a.observed):null;}
 if(kind==='habitat') {const a=(s.lifeWorld?.assets||[]).find(a=>a.siteId===siteId&&['native_habitat','origin_return','origin_tidal','origin_commons'].includes(a.kind)&&a.status==='active'&&a.serviceSeconds>0&&a.upkeepPaid>0);return a?ref(kind,a.id||a.sourceJobId,siteId,0,a.serviceSeconds):null;}
 if(['human-evidence','paid-human-inspection','earned-cooperation'].includes(kind)) {
  const actorId=t.owner, info=actorId&&api.humanAgendaInformation?.(s,actorId,siteId);
  if(kind==='human-evidence'){const e=info?.evidence?.find(e=>e.siteId===siteId);return e?ref(kind,e.id,siteId,e.observedAt,e.people||e.amount):null;}
  const c=info?.contracts?.find(c=>c.siteId===siteId&&c.verifiedSeconds>0&&c.inspectionPaid>0&&(kind!=='earned-cooperation'||info.reputation?.cooperation&&c.status==='cooperating'));return c?ref(kind,c.id,siteId,c.lastInspectedAt,c.verifiedSeconds):null;
 }
 const region=api.livingPlanetEvidence?.(s,siteId);
 if(kind==='region-cycle')return region?.lastCycle?.id?ref(kind,region.lastCycle.id,siteId,region.lastCycle.at,region.lastCycle.provisionSpent):null;
 if(kind==='shortage') {const amount=region?.shortage??s.regionalDevelopment?.regions?.[siteId]?.shortage;return amount>0?ref(kind,region?.lastCycle?.id||'current-shortage',siteId,region?.lastCycle?.at,amount):null;}
 if(kind==='dependence') {const amount=region?.dependence;return amount>0?ref(kind,region?.lastCycle?.id||'current-dependence',siteId,region?.lastCycle?.at,amount):null;}
 return null;
}
function proofFor(s,d,api) {
 const g=d.nativeTrigger;if(g?.path){const binding=pathBinding(s,d);if(!binding||!known(s,binding.siteId)||(s.campaign?.act||1)<g.minAct)return {ready:false,reason:'Choose the known place of an actual previously fulfilled native path. With several eligible journeys, select its exact site first.',refs:[]};const progress=pathProgress(s,binding),previous=predecessor(d)&&rows(s).find(r=>r.sceneId===predecessor(d).id);if(previous){const prior=previous.proofRefs.find(r=>r.kind==='path-native-progress'),path=s.hungerPaths.journeys.find(r=>r.id===binding.journeyId),changed=path.history.some(h=>h.time>previous.time&&['interrupted','renewed','withdrawal','end-quota','end-compact'].includes(h.kind));if(!changed&&!(progress>(prior?.amount||0)))return {ready:false,reason:'Wait for this work to produce more or reach a new outcome.',refs:[]};}return {ready:true,siteId:binding.siteId,refs:[ref('path-outcome',binding.journeyId,binding.siteId,binding.fulfilledAt,binding.receiptCost),ref('path-native-progress',binding.receiptId,binding.siteId,time(s),progress)],path:binding,reason:''};}if(!g||!Number.isInteger(g.minAct)||!Array.isArray(g.all)||!Array.isArray(g.any))return {ready:false,reason:'This authored chapter is awaiting its native trigger adapter.',refs:[]};
 const siteId=g.siteId||d.siteIds[0];if(g.knownSiteIds&&(!Array.isArray(g.knownSiteIds)||g.knownSiteIds.some(id=>!d.siteIds.includes(id)||!known(s,id))))return {ready:false,reason:'Discover every separately named place in this encounter first.',refs:[]};if(!d.siteIds.includes(siteId)||!known(s,siteId)||(s.campaign?.act||1)<g.minAct)return {ready:false,reason:'Discover the named region and its relevant chapter first.',refs:[]};
 // This landing needs an identified local correspondent, not a historical
 // passenger count standing in for a currently located person.
 if(d.id==='le-pacific-01'){const reason=earthObserverCorrespondenceReason(s,'ayu-pranoto');if(reason)return {ready:false,reason,refs:[]};}
 const refs=g.all.map(k=>livingEarthStoryProof(s,k,siteId,api));
 if(d.campaignId==='le-ordinary-life'&&g.all.includes('living-person')){
  const prior=s.livingEarthStory?.arrivals.find(a=>a.sceneId===d.id)?.proofRefs.find(r=>r.kind==='living-person');
  const candidates=(s.hungerMinds?.people||[]).filter(r=>r.siteId===siteId&&r.status==='active'&&r.paidUpkeep>0&&r.supportedSeconds>0&&s.evolutionSociety?.households.some(h=>h.id===r.householdId&&h.status==='home'&&h.siteId===siteId)&&(!prior||r.id===prior.id));
  const person=candidates.find(r=>d.id==='le-ordinary-07'?r.entries.some(e=>['memory','contact'].includes(e.id)):d.id==='le-ordinary-08'?r.mode!=='compelled'&&r.operatingId&&hungerMindsInstitutionOperating(s,(s.institutions?.projects||[]).find(p=>p.id===r.operatingId)||{}):d.id==='le-ordinary-02'?r.mode!=='compelled':true);
  refs[g.all.indexOf('living-person')]=person?ref('living-person',person.id,siteId,person.completedAt,person.paidUpkeep):null;
 }

 if(refs.some(r=>!r))return {ready:false,reason:`Waiting for actual ${g.all.filter((k,i)=>!refs[i]).join(', ')} evidence at ${earthSiteName(siteId,s)}.`,refs:[]};
 if(g.any.length){const found=g.any.map(k=>livingEarthStoryProof(s,k,siteId,api)).find(Boolean);if(!found)return {ready:false,reason:`Waiting for actual ${g.any.join(' or ')} evidence at this place.`,refs:[]};refs.push(found);}
 return {ready:true,siteId,refs,reason:''};
}
function pathProgress(s,b){const p=s.hungerPaths?.journeys.find(j=>j.id===b.journeyId),e=p?.receipt;if(!e)return 0;
 if(e.system==='service')return n(s.hungerServices?.jobs.find(j=>j.id===e.id)?.paidUpkeep);
 if(e.system==='incorporation')return n(s.hungerIncorporation?.batches.find(j=>j.sourceJobId===e.id)?.paidUpkeep)+(s.lifeAccount?.receipts||[]).filter(r=>r.siteId===e.siteId&&r.at>e.startedAt).reduce((sum,r)=>sum+n(r.people),0);
 if(e.system==='quota')return n(s.hungerSovereignty?.tributes[e.id]?.paid);
 if(e.system==='terms')return n(s.dominion?.regions[p.siteId]?.sustained)+n(s.dominion?.regions[p.siteId]?.repairSeconds);
 if(e.system==='daughter')return n(s.campaign?.daughters.find(d=>d.id===e.id)?.spent);
 if(e.system==='voyage')return (s.fleet?.history||[]).filter(h=>h.vesselId===e.id&&h.time>e.startedAt&&['arrived','unloaded','landed-passengers'].includes(h.kind)).reduce((sum,h)=>sum+1+n(h.amount),0);
 return swarmArchivedPathProcessed(s,p)+(s.hungerSwarm?.jobs||[]).filter(j=>j.siteId===e.siteId&&j.startedAt>=e.startedAt).reduce((sum,j)=>sum+n(j.processed),0)+(s.lifeAccount?.receipts||[]).filter(r=>r.siteId===p.siteId&&r.at>e.startedAt).reduce((sum,r)=>sum+n(r.people),0);
}
function snapshotPath(r){return {journeyId:r.id,pairId:r.pairId,siteId:r.siteId,receiptSystem:r.receipt.system,receiptId:r.receipt.id,receiptStartedAt:r.receipt.startedAt,receiptCost:r.receipt.cost,authorityId:r.bound.memberId||r.bound.civicId||r.bound.owner||null,fulfilledAt:r.fulfilledAt};}
function pathBinding(s,d){
 const saved=rows(s).find(r=>r.sceneId===d.id)?.path||s.livingEarthStory?.arrivals.find(r=>r.sceneId===d.id)?.path||((d.nativeTrigger?.path?.sameJourneyAsPredecessor)&&rows(s).find(r=>r.sceneId===predecessor(d)?.id)?.path);
 const candidates=(s.hungerPaths?.journeys||[]).filter(r=>r.pairId===d.nativeTrigger?.path?.pairId&&r.receipt&&r.receipt.cost>0&&r.fulfilledAt!==null&&Number.isFinite(r.fulfilledAt)&&r.fulfilledAt>=r.receipt.startedAt&&d.siteIds.includes(r.siteId));
 if(saved){const r=candidates.find(r=>r.id===saved.journeyId);return r&&JSON.stringify(snapshotPath(r))===JSON.stringify(saved)?{...saved}:null;}
 if(d.nativeTrigger?.path?.sameJourneyAsPredecessor)return null;
 const local=candidates.filter(r=>r.siteId===s.selectedSite),r=candidates.length===1?candidates[0]:local.length===1?local[0]:null;return r?snapshotPath(r):null;
}
function context(s,d) {return {sceneId:d.id,siteId:d.nativeTrigger?.path?pathBinding(s,d)?.siteId||null:d.nativeTrigger?.siteId||d.siteIds[0]};}

const blocked=reason=>({bound:false,reason,cost:null,action:null,payload:null,family:null,kind:null});
const incorporationSemantics = new Set(['petition-living-incorporation','force-living-incorporation','consume-residents','release-living-custody']);
const optionSemantics = new Set([...incorporationSemantics,'fund-habitat','fund-transport','fund-evacuation','maintain-service','fund-defense','disclose-capability','fund-mind-contact','stop-mind-operation','negotiate-host-terms']);
const countsFor=max=>[...new Set([1,Math.min(10,max),Math.min(100,max),max])].filter(n=>Number.isSafeInteger(n)&&n>0&&n<=max);
/** Every target is an explicit button. No first institution, batch or route is selected silently. */
function nativeOptions(s,d,c,api) {
 const siteId=context(s,d).siteId,worksiteIds=d.nativeTrigger?.path?[siteId]:d.siteIds, options=[];
 const add=(key,label,action,payload,v,family,kind,targetId=null)=>options.push({key,label,action,payload,cost:v.cost??0,reason:v.reason||v.message||'',family,kind,targetId});
 if(['fund-mind-contact','stop-mind-operation'].includes(c.actionSemantic)) {
  const bound=(s.livingEarthStory?.arrivals.find(r=>r.sceneId===d.id)?.proofRefs||[]).find(r=>r.kind==='living-person');
  for(const person of (s.hungerMinds?.people||[]).filter(p=>p.siteId===siteId&&(!bound||p.id===bound.id))){const action=c.actionSemantic==='fund-mind-contact'?'life-world-mind-contact':'life-world-mind-resume',payload={id:person.id},q=hungerMindsActionQuote(s,action,payload,api);add(person.id,`${c.actionSemantic==='fund-mind-contact'?'Fund a private family call for':'End the agreed shift for'} ${personName(person)} at ${earthSiteName(siteId,s)}`,action,payload,q,c.actionSemantic==='fund-mind-contact'?'mind-contact':'mind-resume',c.actionSemantic==='fund-mind-contact'?'contact':'resume',person.id);}
 }else if(c.actionSemantic==='negotiate-host-terms') {
  const occupied=(s.forces?.occupations||[]).some(o=>o.actorId==='player'&&o.siteId===siteId);
  for(const extraction of [15,35]){const payload={siteId,terms:{extraction,service:extraction===15?'generous':'steady',autonomy:occupied?'local':'independent'}},q=dominionTermsActionQuote(s,'dominion-terms',payload,api);add(`terms:${extraction}`,`${occupied?'Impose':'Propose'} ${extraction}% extraction with ${payload.terms.service} services at ${earthSiteName(siteId,s)}`,'dominion-terms',payload,q,occupied?'host-work':'host-offer','terms',siteId);}
 }else if(incorporationSemantics.has(c.actionSemantic)) {
  if(!api.hungerIncorporationActionQuote)return blocked('The shared, read-only civilian action quote is not connected.');
  const v=hungerIncorporationView(s,api),t=v.sites.find(t=>t.id===siteId),semantic=c.actionSemantic;
  if(semantic==='release-living-custody') {
   for(const b of v.batches.filter(b=>b.siteId===siteId&&b.coercive&&['supported','suspended'].includes(b.status))) {const payload={batchId:b.id},action='life-incorporation-release';add(b.id,`Release the ${b.count} people taken into custody at ${Math.floor(b.completedAt/60)||0}m; keep their living support`,action,payload,api.hungerIncorporationActionQuote(s,action,payload),'incorporation-release','release',b.id);}
  }else {
   const kind=semantic==='petition-living-incorporation'?'petition':semantic==='consume-residents'?'feed':'incorporate',max=Math.min(t?.available||0,kind==='feed'?t?.feedQuote?.maximum||0:v.terms.maximum);
   const institutions=kind==='petition'?(t?.institutions||[]):[{id:null,name:''}];
   for(const institution of institutions)for(const count of countsFor(max)) {
    const payload={siteId,count,...(kind==='petition'?{institutionId:institution.id}:{mode:'forced',confirm:true})},action=`life-incorporation-${kind}`;
    const label=kind==='petition'?`Ask ${institution.name} to review living incorporation for ${count} people`:kind==='feed'?`Consume ${count} residents, ending their lives`:`Force ${count} residents into living custody`;
    add(`${kind}:${institution.id||''}:${count}`,label,action,payload,api.hungerIncorporationActionQuote(s,action,payload),'incorporation',kind);
   }
  }
 }else if(c.actionSemantic==='disclose-capability') {
  for(const observerId of d.characterIds)for(const sourceId of worksiteIds.filter(id=>known(s,id)))for(const [capabilityId,count]of Object.entries(at(s,sourceId)?.organs||{})){if(!(count>0))continue;const payload={observerId,siteId:sourceId,capabilityId},q=earthObserversActionQuote(s,'earth-observer-disclose',payload,api);add(`${observerId}:${sourceId}:${capabilityId}`,`Tell ${LIVING_EARTH_CHARACTERS.find(c=>c.id===observerId)?.name} about your ${organName(capabilityId)} at ${earthSiteName(sourceId,s)}`,'earth-observer-disclose',payload,{...q,reason:q.reason||(!api.earthObserversActionConnected?'The native observer action route is not connected.':'')},'disclosure',capabilityId,observerId);}
 }else if(c.actionSemantic==='fund-transport') {
  for(const v of (s.fleet?.vessels||[]).filter(v=>v.controllerId==='player'&&v.body.built&&worksiteIds.includes(v.body.location)&&!v.body.voyage)) {
   const from=at(s,v.body.location),targets=(from.neighbors||[]).filter(id=>known(s,id)&&(at(s,id).act||1)<5&&(d.siteIds.length===1||d.siteIds.includes(id)));
   for(const targetId of targets){const payload={vesselId:v.id,siteId:from.id,targetId},q=fleetQuote(s,'fleet-voyage',payload,api),cargo=Math.max(0,v.body.biomass-q.cost-q.duration*vesselUpkeep(s,v.id)-120);
    const why=q.reason||((s.fleet.convoys||[]).some(c=>c.vesselIds.includes(v.id))?'Detach this vessel or use the native convoy panel so every owner’s full manifest is quoted.':cargo<1?'Load actual freight above voyage fuel, upkeep and a protected 120 biomass ship reserve.':'');
    add(`${v.id}:${targetId}`,`Send ${vesselName(v)} to ${earthSiteName(targetId,s)} with ${Math.floor(cargo)} kg of freight`,'fleet-voyage',payload,{cost:q.cost,reason:why},'fleet','freight',targetId);options.at(-1).cargo=Math.floor(cargo);
   }
  }
 }else if(c.actionSemantic==='maintain-service') {
  const cohortOnly=d.nativeTrigger?.all?.includes('coercive-incorporation'),targets=cohortOnly?(s.hungerIncorporation?.batches||[]).filter(b=>b.siteId===siteId&&['supported','suspended'].includes(b.status)&&b.count>0).map(b=>({id:b.id,kind:'cohort',siteId:b.siteId,rate:.01*b.count,paid:b.paidUpkeep,label:`the ${b.count} people ${b.coercive?'in custody':'in living support'} since ${Math.floor(b.completedAt/60)||0}m`})):(s.hungerServices?.jobs||[]).filter(j=>j.siteId===siteId&&['active','suspended'].includes(j.status)).map(j=>({id:j.id,kind:'service',siteId:j.siteId,rate:{water:.025,carbon:.04,remediation:.035}[j.kind],paid:j.paidUpkeep,label:`the ${workName(j.kind)} started at ${Math.floor(j.startedAt/60)||0}m`}));
  for(const target of targets){const t=at(s,target.siteId),value=reserveValues.find(v=>v>t.reserve)??t.reserve,reason=!commanded(s,t)?'The promised support body must remain under your command.':api.authorityReason?.(s,t)||((s.livingEarthStory?.promises.length||0)>=LIVING_EARTH_STORY_LIMITS.promises?'The durable promise record is full.':'');add(`promise:${target.kind}:${target.id}`,`Support ${target.label} for two minutes; ${value>t.reserve?'raise':'keep'} the local reserve target at ${value} kg`,'reserve',{siteId:target.siteId,value},{cost:0,reason},'support-promise',`support-${target.kind}`,target.id);Object.assign(options.at(-1),{baseline:target.paid,requiredPaid:target.rate*120,nativeCount:target.kind==='cohort'?(s.hungerIncorporation.batches.find(b=>b.id===target.id)?.count||0):0,nativeFamily:target.kind});}
  for(const target of targets)for(const v of (s.fleet?.vessels||[]).filter(v=>v.controllerId==='player'&&v.body.built&&v.body.location===target.siteId&&!v.body.voyage)) {
   const available=Math.max(0,v.body.biomass-120),amount=Math.min(50,available);if(amount<1)continue;
   const payload={vesselId:v.id,siteId:target.siteId,amount,reserve:120},q=fleetQuote(s,'fleet-unload',payload,api);
   add(`${target.kind}:${target.id}:${v.id}`,`Unload ${amount.toFixed(1)} kg from ${vesselName(v)} to help support ${target.label}`,'fleet-unload',payload,q,'support',`${target.kind}:${target.id}`,target.id);Object.assign(options.at(-1),{baseline:target.paid,target:target.paid+target.rate*120});
  }
 }else if(c.actionSemantic==='fund-evacuation') {
  for(const o of campaignResidentsView(s,api).organizations.filter(o=>o.siteId===siteId))for(const target of o.destinations.filter(t=>(d.siteIds.length===1||d.siteIds.includes(t.id))&&!marineRequiresPassage(at(s,siteId),at(s,t.id))))add(`${o.id}:${target.id}`,`Co-fund ${o.name}’s evacuation to ${target.name}`,'life-resident-depart',{id:o.id,siteId,targetId:target.id},{cost:36,reason:target.reason},'resident','evacuation',target.id);
  for(const v of (s.fleet?.vessels||[]).filter(v=>v.controllerId==='player'&&v.body?.built&&v.body.location===siteId&&!v.body.voyage))for(const targetId of (at(s,siteId)?.neighbors||[]).filter(id=>known(s,id)&&(d.siteIds.length===1||d.siteIds.includes(id)))){
   const payload={vesselId:v.id,siteId,targetId},q=fleetQuote(s,'fleet-voyage',payload,api),landing=fleetPassengerLandingQuote(s,{vesselId:v.id,targetId,prospective:true},api);
   const reason=q.reason||landing.reason||((s.fleet.convoys||[]).some(c=>c.vesselIds.includes(v.id))?'Use an individual vessel so the exact passenger commitment and its full cost can be quoted.':'')||(v.body.biomass<q.cost+q.duration*vesselUpkeep(s,v.id)+landing.cost+120?'Load enough real carried biomass for passage, upkeep, the later 150-biomass landing, and a protected 120-biomass vessel reserve.':'');
   add(`passengers:${v.id}:${targetId}`,`Carry ${landing.count||0} passengers aboard ${vesselName(v)} to ${earthSiteName(targetId,s)}; landing will cost another 150 kg`,'fleet-voyage',payload,{cost:q.cost,reason},'passengers','evacuation',targetId);Object.assign(options.at(-1),{manifest:landing.cohorts||[],passengers:landing.count||0});
  }
 }else if(c.actionSemantic==='fund-defense') {
  for(const group of (s.forces?.groups||[]).filter(g=>g.actorId==='player'&&g.location?.kind==='site'&&g.location.siteId===siteId)) {
   const payload={actorId:'player',kind:'defend',sourceId:siteId,siteId,groupIds:[group.id],support:40,withdrawAt:.35},q={reason:operationReason(s,payload,api)};
   add(group.id,`Send formation ${group.id.match(/\d+$/)?.[0]||''} to defend ${earthSiteName(siteId,s)} with 40 kg of supplies`,'operation',payload,{cost:0,reason:q.reason},'defense','defend',siteId);options.at(-1).committed=40;
  }
 }else if(c.actionSemantic==='fund-habitat') {
  for(const id of worksiteIds.filter(id=>known(s,id))) {
   const v=lifeWorldView({...s,selectedSite:id},api),offers=[...v.capabilities.filter(o=>o.id==='native_habitat').map(o=>({...o,action:'life-world-capability'})),...v.origin.options.filter(o=>['origin_return','origin_tidal'].includes(o.id)&&o.siteId===id).map(o=>({...o,action:'life-world-origin'})),...v.origin.callbacks.filter(o=>o.id==='origin_commons'&&o.siteId===id).map(o=>({...o,action:'life-world-callback'}))];
   for(const o of offers)add(`${id}:${o.id}`,`${o.name} at ${earthSiteName(id,s)}`,o.action,{siteId:id,id:o.id},{cost:o.cost,reason:o.disabledReason},'habitat',o.id);
  }
 }
 if(['fund-habitat','fund-defense','fund-evacuation'].includes(c.actionSemantic)) {
  const kinds=c.actionSemantic==='fund-habitat'?['ecology_restoration','independent_habitat']:c.actionSemantic==='fund-defense'?['protected_refuge']:['evacuation','shelter_evacuation'];
  for(const nativeSite of (c.actionSemantic==='fund-habitat'?worksiteIds:[siteId]).filter(id=>known(s,id)))for(const kind of kinds){const destinations=c.actionSemantic==='fund-evacuation'?(at(s,nativeSite)?.neighbors||[]).filter(id=>known(s,id)&&(d.siteIds.length===1||d.siteIds.includes(id))&&!marineRequiresPassage(at(s,nativeSite),at(s,id))):[null];for(const targetId of destinations){const payload={siteId:nativeSite,id:kind,...(targetId?{targetId}:{})},q=institutionsActionQuote(s,'institution-sponsor',payload,api);add(`institution:${nativeSite}:${kind}:${targetId||''}`,`Co-fund ${workName(kind)} at ${earthSiteName(nativeSite,s)}${targetId?` to ${earthSiteName(targetId,s)}`:''}`,'institution-sponsor',payload,q,'institution',kind,targetId);options.at(-1).partnerCost=q.institutionCost;}}
 }
 for(const q of options)q.reason=livingEarthStoryGuard(s,q.action,q.payload,api)||q.reason||(!api.command?'The ordinary command gateway is unavailable.':'');
 return {bound:true,requiresSelection:true,options,cost:null,action:null,payload:null,family:null,kind:null,reason:options.length?(options.some(o=>!o.reason)?'':'Every shown native target currently needs its stated prerequisites.'):'No actual eligible local census, institution, cohort or habitat target is available. Use the native systems to establish the required target first.'};
}
/** Pure, narrow native quote. No clone-and-act preflight and no inferred rights. */
function nativeChoiceQuote(s,d,c,api={},option=null) {
 if(optionSemantics.has(c.actionSemantic)){const q=nativeOptions(s,d,c,api);if(option===null)return q;const selected=q.options?.find(o=>o.key===option);return selected?{...selected,bound:true}:blocked('Choose one of the exact current native targets shown in this encounter.');}
 const ctx=context(s,d),t=at(s,ctx.siteId), b=c.nativeBinding;
 if(!b)return blocked('This choice is authored; its native action adapter is not connected yet.');
 if(!known(s,t?.id))return blocked('Discover the named site before committing work there.');
 let q;
 if(c.actionSemantic==='build-anatomy') {
  if(!b.kind||!api.bodyPlanOrganQuote)return blocked('This anatomy needs the ordinary construction quote.');
  const v=api.bodyPlanOrganQuote(s,b.kind,t.id);q={action:'build',payload:{siteId:t.id,id:b.kind},cost:v.cost,reason:v.disabledReason||'',family:'core',kind:b.kind};
 }else if(c.actionSemantic==='reserve-material') {
  const value=b.amount??reserveValues.find(v=>v>t.reserve);
  q={action:'reserve',payload:{siteId:t.id,value},cost:0,family:'reserve',kind:'reserve',reason:!own(t)?'The named body is not under living command.':api.authorityReason?.(s,t)||(!reserveValues.includes(value)?'The reserve is already at the highest supported target.':value<=t.reserve?'This response requires a larger real reserve target.':'')};
 }else if(c.actionSemantic==='fund-service') {
  if(!['water','carbon','remediation'].includes(b.kind))return blocked('Choose an explicitly authored native service kind.');
  const v=hungerServicesView({...s,selectedSite:t.id},api).offers.find(o=>o.id===b.kind);q={action:'life-hunger-service-build',payload:{siteId:t.id,kind:b.kind},cost:v.cost,reason:v.disabledReason||'',family:'service',kind:b.kind};
 }else if(c.actionSemantic==='fund-regional-work') {
  const v=regionalDevelopmentView({...s,selectedSite:t.id},api).options.find(o=>o.id===b.kind);if(!v)return blocked('The named native project is not offered in this region.');
  q={action:'regional-development-start',payload:{siteId:t.id,id:b.kind,...(v.sourceId?{sourceId:v.sourceId}:{})},cost:v.playerCost,partnerCost:v.partnerCost,reason:v.disabledReason||'',family:'regional',kind:b.kind};
 }else if(['fund-civic-backup','publish-inspection','restrict-inspection','close-arrangement'].includes(c.actionSemantic)) {
  const id=({'fund-civic-backup':'backup','publish-inspection':'publish','restrict-inspection':'restricted','close-arrangement':'notice'})[c.actionSemantic];
  const v=hungerCommunitiesView(s,api).arcs.find(a=>a.siteId===t.id&&(!b.kind||a.chain===b.kind)&&(id==='notice'?a.plan&&a.stage!=='withdrawn':a.choices.some(c=>c.id===id)));
  if(!v)return blocked('Wait for this exact local livelihood request in the ordinary community system.');
  const option=v.choices.find(c=>c.id===id);q={action:id==='notice'?'life-world-community-withdraw':'life-world-community-choice',payload:{id:v.id,...(id==='notice'?{}:{choice:id})},cost:id==='notice'?10:option.cost,reason:id==='notice'?v.withdrawReason:option.reason||'',family:'community',kind:id,targetId:v.id};
 }else if(c.actionSemantic==='limit-frontier') {
  const v=hungerResponseView(s,api)?.factions.flatMap(f=>f.reports).find(r=>r.siteId===t.id&&r.demand?.status==='warning')?.demand;
  if(!v)return blocked('Wait for a current, locally measured human frontier warning.');
  q={action:'life-hunger-response-accept',payload:{id:v.id,sourceId:v.sourceId},cost:v.compensation,reason:(s.campaign?.act||1)<3?'Measured frontier agreements become available in the wider world.':v.acceptReason||'',family:'response',kind:'limit-frontier',targetId:v.id};
 }else if(['convert-footprint','harvest-finite-stock'].includes(c.actionSemantic)) {
  const kind=c.actionSemantic==='convert-footprint'?'convert':'harvest';if(b.kind!==kind)return blocked('This finite footprint needs its explicitly authored native processing kind.');
  const v=hungerSwarmView({...s,selectedSite:t.id},api)?.options.find(o=>o.kind===kind);if(!v)return blocked('The native finite-ground offer is unavailable at this site.');
  q={action:`life-hunger-swarm-${kind}`,payload:{siteId:t.id},cost:v.quote.cost,reason:v.disabledReason||'',family:'swarm',kind};
 }else if(['relieve-quota','enforce-quota'].includes(c.actionSemantic)) {
  const amount=s.hungerSovereignty?.tributes?.[t.id]?.arrears||0, action=c.actionSemantic==='relieve-quota'?'life-hunger-policy-relief':'life-hunger-policy-enforce',payload={siteId:t.id,...(c.actionSemantic==='relieve-quota'?{amount}:{})};
  q={action,payload,cost:c.actionSemantic==='relieve-quota'?0:40,reason:amount<=0?'No actual arrears are available for this response.':hungerSovereigntyReason(s,action,payload,api),family:'quota',kind:c.actionSemantic};
 }else return blocked('This authored response has no complete native quote and receipt adapter yet. Use its ordinary system until the adapter is connected.');
 const guard=livingEarthStoryGuard(s,q.action,q.payload,api);if(guard)q.reason=guard;
 if(c.promise&&!api.livingEarthStoryGuards)q.reason='The future promise guard is not connected to the native command gateway.';
 if(c.promise&&!PROMISE_TYPES.includes(c.promise.type))q.reason='This promise has no enforceable typed owner.';
 if(c.promise&&(s.livingEarthStory?.promises.length||0)>=LIVING_EARTH_STORY_LIMITS.promises)q.reason='The durable promise record is full.';
 return {...q,bound:true,reason:q.reason||(!api.command?'The ordinary command gateway is unavailable.':'')};
}
const families={'mind-contact':s=>s.hungerMinds?.jobs||[],'mind-resume':s=>s.hungerMinds?.people||[],'host-offer':s=>s.dominion?.offers||[],'host-work':s=>s.dominion?.jobs||[],'path-decision':s=>s.hungerPaths?.journeys||[],'compact-end':s=>s.governance?.agreements||[],'daughter-gift':s=>s.campaign?.daughters||[],passengers:s=>s.fleet?.history||[],disclosure:s=>s.earthObservers?.disclosures||[],institution:s=>s.institutions?.projects||[],fleet:s=>s.fleet?.history||[],support:s=>s.fleet?.history||[],resident:s=>s.campaignResidents?.journeys||[],defense:s=>s.forces?.operations||[],incorporation:s=>s.hungerIncorporation?.jobs||[],'incorporation-release':s=>s.hungerIncorporation?.batches||[],habitat:s=>s.lifeWorld?.jobs||[],swarm:s=>s.hungerSwarm?.jobs||[],response:s=>s.hungerResponse?.demands||[],core:s=>s.projects||[],service:s=>s.hungerServices?.jobs||[],regional:s=>s.regionalDevelopment?.projects||[],community:s=>s.hungerCommunities?.arcs||[]};
function captureBefore(s,q) {const t=at(s,q.payload.siteId);return {pairingPaid:n(s.hungerSovereignty?.pairingPaid),earned:n((s.campaign?.daughters||[]).find(d=>d.id===q.targetId)?.earned),targetHistory:(families[q.family]?.(s)||[]).find(j=>j.id===q.targetId)?.history?.length||0,ids:new Set((families[q.family]?.(s)||[]).map(j=>j.id)),spent:n(s.stats?.spent),stock:n(t?.biomass),value:n(t?.reserve),count:n(t?.organs?.[q.kind]),community:structuredClone((s.hungerCommunities?.arcs||[]).find(a=>a.id===q.targetId)?.choices||[]),quota:n(s.hungerSovereignty?.tributes?.[q.payload.siteId]?.arrears)};}
function bindReceipt(s,q,b,ctx) {
 const list=families[q.family]?.(s)||[], j=list.find(j=>!b.ids.has(j.id)&&(j.siteId===ctx.siteId||j.siteId===q.payload.siteId||q.family==='mind-contact'&&j.personId===q.targetId||['resident','defense'].includes(q.family)&&j.sourceId===q.payload.siteId)&&(!['fleet','support','passengers'].includes(q.family)||j.vesselId===q.payload.vesselId&&j.kind===(['fleet','passengers'].includes(q.family)?'departed':'unloaded')));
 const r={family:q.family,id:j?.id||q.targetId||ctx.siteId,siteId:q.payload?.siteId||ctx.siteId,kind:q.kind,startedAt:time(s),paid:Math.max(0,n(s.stats?.spent)-b.spent),baseline:0,target:0,index:0};
 if(['core','service','regional','swarm','incorporation','habitat','fleet','support','resident','defense','institution','passengers'].includes(q.family)&&!j)return null;
 if(q.family==='mind-contact'){if(!j||j.personId!==q.targetId||j.kind!=='contact'||j.cost!==r.paid)return null;r.siteId=j.siteId;r.target=1;}
 if(q.family==='mind-resume'){const person=list.find(j=>j.id===q.targetId),entry=person?.entries.find(e=>e.id==='resume'&&e.time===time(s));if(!entry||person.operatingId!==null)return null;r.siteId=person.siteId;r.target=1;}
 if(q.family==='host-offer'){if(!j||j.siteId!==q.payload.siteId||j.createdAt!==time(s)||r.paid!==0)return null;}
 if(q.family==='host-work'){if(!j||j.kind!=='terms'||j.siteId!==q.payload.siteId||j.cost!==r.paid)return null;r.terms={...j.terms};}
 if(q.family==='path-decision'){const journey=list.find(j=>j.id===q.targetId),entry=journey?.history.at(-1);if(entry?.time!==time(s)||entry.kind!==(q.kind==='path-release'?'withdrawal':'renewed'))return null;r.index=journey.history.length-1;}
 if(q.family==='pairing-mode'){const mode=s.hungerSovereignty?.pairing;if(mode?.id!==q.targetId||mode.sourceId!==ctx.siteId||mode.choice!==q.kind||mode.changedAt!==time(s)||r.paid!==q.cost)return null;r.baseline=b.pairingPaid;r.target=s.hungerSovereignty.pairingPaid;}
 if(q.family==='quota-end'){const quota=s.hungerSovereignty?.tributes[ctx.siteId];if(!quota||quota.active||quota.pending||quota.changedAt!==time(s))return null;r.index=quota.history.length-1;}
 if(q.family==='compact-end'){const agreement=list.find(a=>a.id===q.targetId);if(agreement?.status!=='terminated'||agreement.history.at(-1)?.time!==time(s))return null;r.index=agreement.history.length-1;}
 if(q.family==='daughter-gift'){const member=list.find(d=>d.id===q.targetId);if(r.paid!==120||member.earned-b.earned!==120)return null;r.baseline=b.earned;r.target=member.earned;}
 if(q.family==='disclosure'){if(!j||j.observerId!==q.targetId||j.capabilityId!==q.kind||j.time!==time(s))return null;r.target=j.count;}
 if(q.family==='incorporation'){if(j.cost!==r.paid||j.count!==q.payload.count||j.kind!==q.kind)return null;r.target=j.count;}
 if(q.family==='incorporation-release'){const b=list.find(b=>b.id===q.targetId);if(!b||b.coercive||b.releasedAt!==time(s))return null;r.target=b.count;}
 if(q.family==='institution'){if(j.siteId!==q.payload.siteId||j.kind!==q.kind||j.paid.player!==r.paid||j.targetId!==(q.payload.targetId||null))return null;r.target=j.plannedPopulation;}
 if(q.family==='passengers'){if(j.targetId!==q.payload.targetId||j.amount!==r.paid||!q.manifest.length)return null;r.target=q.passengers;r.destinationId=q.payload.targetId;r.manifest=q.manifest.map(c=>({...c}));}
 if(q.family==='fleet'){if(j.targetId!==q.payload.targetId||j.amount!==r.paid)return null;r.target=q.cargo;}
 if(q.family==='support'){if(j.targetId!==q.payload.siteId||j.amount!==q.payload.amount)return null;r.baseline=q.baseline;r.target=q.target;}
 if(q.family==='resident'){if(j.targetId!==q.payload.targetId||j.playerPaid!==r.paid)return null;r.target=j.planned;}
 if(q.family==='defense'){if(j.kind!=='defend'||j.targetId!==q.payload.siteId||j.initialSupport!==q.committed)return null;r.target=q.committed;}
 if(q.family==='core')r.baseline=b.count;
 if(q.family==='response'){const d=list.find(d=>d.id===q.targetId);if(d?.status!=='accepted'||d.acceptedAt!==time(s)||d.paid!==r.paid)return null;}
 if(q.family==='reserve'){if(at(s,ctx.siteId).reserve!==q.payload.value)return null;r.baseline=b.stock;r.target=q.payload.value;}
 if(q.family==='community') {const a=list.find(a=>a.id===q.targetId);if(a?.choices.length!==b.community.length+1)return null;r.index=b.community.length;r.baseline=a.observed;}
 if(q.family==='quota'){const now=s.hungerSovereignty?.tributes?.[ctx.siteId]?.arrears;if(!(now<b.quota))return null;r.baseline=b.quota;r.target=now;}
 return r;
}
function passengerOutcome(s,r) {
 const history=s.fleet?.history||[],departure=history.find(h=>h.id===r.id),index=history.indexOf(departure),following=history.slice(index+1).filter(h=>h.vesselId===departure?.vesselId),next=following.find(h=>h.kind==='departed'),scope=following.filter(h=>!next||history.indexOf(h)<history.indexOf(next)),arrival=scope.find(h=>h.kind==='arrived'&&h.targetId===r.destinationId);
 const landing=scope.find(h=>{if(!arrival||h.kind!=='landed-passengers'||h.targetId!==r.destinationId||h.time<arrival.time)return false;try{const detail=JSON.parse(h.detail);return detail.cost===150&&r.manifest.every(c=>detail.cohorts.some(d=>d.id===c.id&&d.count===c.count&&d.originId===c.originId&&d.civicId===c.civicId));}catch{return false;}});
 return {departure,next,arrival,landing};
}
function nativeFollowups(s,record,api={}) {
 const r=record.receipt;if(r?.family==='host-offer'){const offer=(s.dominion?.offers||[]).find(o=>o.id===r.id);if(!offer||offer.status!=='offered'||offer.response==='refuse')return [];const payload={id:offer.id},q=dominionTermsActionQuote(s,'dominion-accept',payload,api);return [{key:'accept-host-terms',label:`Accept ${earthSiteName(offer.siteId||r.siteId,s)}’s counteroffer: ${offer.terms.extraction}% extraction and ${offer.terms.service} services`,action:'dominion-accept',payload,cost:q.cost,reason:q.reason}];}if(r?.family!=='passengers')return [];
 const o=passengerOutcome(s,r);if(!o.departure||!o.arrival||o.landing||o.next)return [];
 const payload={vesselId:o.departure.vesselId,targetId:r.destinationId},q=fleetPassengerLandingQuote(s,payload,api),same=r.manifest.every(c=>(q.cohorts||[]).some(d=>d.id===c.id&&d.count===c.count&&d.originId===c.originId&&d.civicId===c.civicId));
 return [{key:'land-passengers',label:`Land the passengers at ${earthSiteName(r.destinationId,s)}`,action:'fleet-land-passengers',payload,cost:q.cost,reason:q.reason||(!same?'The actual onboard manifest no longer contains the exact promised cohort identities and counts.':'')||(!api.command?'The native command gateway is unavailable.':'')}];
}
export function livingEarthStoryReceipt(s,r,f={}) {
 if(!r)return {status:'unverified',summary:'The native command returned without a verifiable receipt. No benefit is certified.'};
 if(r.family==='support-promise'){const p=s.livingEarthStory?.promises.find(p=>p.id===r.id);return p?{status:p.status==='fulfilled'?'fulfilled':['breached','withdrawn'].includes(p.status)?'failed':'waiting',summary:p.reason||'The exact target’s paid support interval remains under review.'}:{status:'unverified',summary:'The exact support undertaking is unavailable.'};}
 const t=at(s,r.siteId),j=families[r.family]?.(s).find(j=>j.id===r.id),paid=`Paid: ${r.paid} kg.`;
 if(r.family==='path-decision'){const event=j?.history.find(h=>h.time===r.startedAt&&h.kind===(r.kind==='path-release'?'withdrawal':'renewed'));return event?{status:'fulfilled',summary:event.text}:{status:'unverified',summary:'The exact native path decision is not retained in its bounded journal.'};}
 if(r.family==='pairing-acknowledgement')return s.hungerSovereignty?.pairingPaid>=r.target?{status:'fulfilled',summary:'The already paid protected-larder mode was acknowledged. No further payment, quota relief, collected tribute or fulfilled future duty was created; later policy changes do not erase this dated acknowledgement.'}:{status:'unverified',summary:'The earlier native pairing payment is unavailable.'};
 if(r.family==='pairing-mode')return s.hungerSovereignty?.pairingPaid>=r.target?{status:'fulfilled',summary:`${paid} The ${r.id} mode ${r.kind} was changed. The reorganization was paid for; later changes and continuing costs remain separate.`}:{status:'unverified',summary:'The native pairing reorganization debit is unavailable.'};
 if(r.family==='quota-end'){const quota=s.hungerSovereignty?.tributes[r.siteId],ended=quota?.history.some(h=>h.time===r.startedAt&&h.kind==='ended');return ended?{status:'fulfilled',summary:'The exact native quota was ended. Its previous payments, real arrears and occupation remain; later collection requires its own legal funded action.'}:{status:'unverified',summary:'The exact quota termination is absent from its bounded native journal.'};}
 if(r.family==='compact-end')return j?.history.some(h=>h.time===r.startedAt&&h.text.includes('terminated'))?{status:'fulfilled',summary:'The contribution and passage compact has ended. Independent bodies, gifts and earlier work remain with their owners.'}:{status:'unverified',summary:'The exact compact termination is not retained.'};
 if(r.family==='daughter-gift')return j&&j.earned>=r.target?{status:'fulfilled',summary:`${paid} ${j.name} received 120 kg from ${earthSiteName(r.siteId,s)}. It is hers to use; the gift does not direct her work.`}:{status:'unverified',summary:'The original recipient’s native earned-material account is unavailable.'};
 if(r.family==='mind-contact'){const person=s.hungerMinds?.people.find(p=>p.id===j?.personId);return !j||j.status==='lost'?{status:'failed',summary:`${paid} The exact supported contact commitment was lost; an archive cannot complete a living conversation.`}:j.status==='complete'&&person?.contact&&person.entries.some(e=>e.id==='contact'&&e.evidenceId===j.id)?{status:'fulfilled',summary:`${paid} This exact supported person completed their native private family contact. No new person, consent to work or trust award was created by this scene.`}:{status:'waiting',summary:`${paid} The exact person’s physical contact channel still requires its supplied native work.`};}
 if(r.family==='mind-resume')return j?.entries.some(e=>e.id==='resume'&&e.time===r.startedAt)?{status:'fulfilled',summary:'The exact person ended the agreed institutional allocation. The installation returns to its ordinary native allocation under its existing civic owner; living support continues.'}:{status:'unverified',summary:'The exact dated operation withdrawal is unavailable.'};
 if(r.family==='host-offer')return !j?{status:'unverified',summary:'The original exact civic proposal is no longer retained; no acceptance is inferred.'}:j.status==='completed'?{status:'fulfilled',summary:`The exact civic counteroffer was separately paid and completed. Actual compensation and ongoing host services remain with the native government ledger.`}:j.status==='funded'?{status:'waiting',summary:'The exact civic offer has now been paid. Native supplied administration still has to complete.'}:{status:'fulfilled',summary:`The actual civic institution answered this precise proposal: ${j.response}. A proposal transfers nothing and does not implement terms. Only a separately accepted and paid offer can change the host arrangement.`};
 if(r.family==='host-work'){const region=s.dominion?.regions[r.siteId];return j?{status:'waiting',summary:`${paid} The exact imposed native terms are still under supplied administration.`}:region?.termsAt>=r.startedAt+45&&region.termsAt!==null&&['service','extraction','autonomy'].every(k=>region[k]===r.terms[k])?{status:'fulfilled',summary:`${paid} Native terms administration completed at this place. The civic population, occupation, actual services and prior consequences remain.`}:{status:'unverified',summary:'The original paid host administration has no verified completion.'};}
 if(r.family==='disclosure')return j?{status:'fulfilled',summary:`${LIVING_EARTH_CHARACTERS.find(c=>c.id===j.observerId)?.name||'The correspondent'} learned about your ${organName(j.capabilityId)} at ${earthSiteName(j.siteId,s)}. This private disclosure does not permit inspections or make the capability public.`}:{status:'unverified',summary:'The exact named-channel acknowledgement is unavailable.'};
 if(r.family==='institution'){if(!j||['disrupted','abandoned'].includes(j.status))return {status:'failed',summary:`${paid} The exact civic project ended; its refunds, prior work and already moved residents remain native records.`};if(['evacuation','shelter_evacuation'].includes(j.kind))return j.status==='completed'&&j.movedPopulation>0?{status:'fulfilled',summary:`${paid} The civic institution paid ${j.paid.institution}; ${j.movedPopulation} actual people reached ${earthSiteName(j.targetId,s)} through the exact paid route.`}:{status:j.status==='suspended'?'interrupted':'waiting',summary:`${paid} The exact civic route has moved ${j.movedPopulation} people. ${j.reason||'Its remaining physical passage is not yet complete.'}`};return j.status==='active'&&j.uptime>=20&&j.upkeepPaid>0&&!j.arrears?{status:'fulfilled',summary:`${paid} The civic owner contributed ${j.paid.institution} and maintains its own ${j.kind.replaceAll('_',' ')}. It has operated ${Math.floor(j.uptime)} seconds with ${j.upkeepPaid.toFixed(2)} actual civic upkeep; its title and earlier losses remain.`}:{status:j.status==='suspended'?'interrupted':'waiting',summary:`${paid} The exact co-funded civic work is ${j.status}; actual operating support is still required.`};}
 if(r.family==='passengers') {
  const passage=passengerOutcome(s,r);
  if(passage.landing)return {status:'fulfilled',summary:`${paid} The exact voyage reached ${earthSiteName(r.destinationId,s)}. The same ${r.target} voluntarily embarked people were landed by the native manifest owner, paying 150 additional carried biomass. Their identities, civic affiliation and current residence remain separate from custody and incorporation.`};
  if(!passage.departure)return {status:'unverified',summary:'The exact passenger departure has left the bounded native fleet journal; no arrival is inferred.'};
  const vessel=s.fleet.vessels.find(v=>v.id===passage.departure.vesselId);
  if(passage.next||!vessel?.body.built)return {status:'failed',summary:`${paid} The original voyage ended or moved on without landing its exact named manifest at the promised receiver.`};
  return {status:'waiting',summary:`${paid} ${passage.arrival?'The actual vessel has arrived; the same passenger manifest still needs its separately paid native landing.':'The funded vessel and actual passenger manifest remain in transit or await their physical arrival.'}`};
 }
 if(r.family==='fleet') {
  if(!j)return {status:'unverified',summary:'This departure has left the bounded native fleet journal. No new arrival or cargo delivery is inferred.'};
  const history=s.fleet.history,following=history.filter(h=>h.vesselId===j.vesselId&&h.time>=j.time&&h.id!==j.id),next=following.find(h=>h.kind==='departed'),scope=following.filter(h=>!next||history.indexOf(h)<history.indexOf(next)),arrival=scope.find(h=>h.kind==='arrived'&&h.targetId===j.targetId),unloads=scope.filter(h=>h.kind==='unloaded'&&h.targetId===j.targetId&&arrival&&h.time>=arrival.time);
  if(unloads.reduce((sum,h)=>sum+h.amount,0)>=r.target&&r.target>0)return {status:'fulfilled',summary:`${paid} The exact ${j.vesselId} departure reached ${earthSiteName(j.targetId,s)}, and ${r.target} freight biomass was actually unloaded before its next departure. No civilian arrival is inferred.`};
  const vessel=(s.fleet.vessels||[]).find(v=>v.id===j.vesselId);if(!vessel?.body.built||next)return {status:'failed',summary:`${paid} The original voyage ended or moved on without the recorded freight delivery. No cargo is invented at the receiver.`};
  return {status:'waiting',summary:`${paid} ${arrival?'The vessel has arrived. The promised freight still needs unloading.':'The specific paid vessel has not completed its recorded arrival.'}`};
 }
 if(r.family==='support') {
  const [kind,id]=r.kind.split(':'),target=(kind==='cohort'?s.hungerIncorporation?.batches:s.hungerServices?.jobs)?.find(x=>x.id===id);
  if(!j)return {status:'unverified',summary:'The supporting unload is no longer retained in the bounded native freight journal.'};
  if(!target||['lost','ended'].includes(target.status))return {status:'failed',summary:`${j.amount} biomass was actually unloaded, but the named ${kind} subsequently ended or was lost. Its earlier people and service records remain.`};
  const operating=kind==='cohort'?target.status==='supported':target.status==='active'&&target.processed>0;
  return operating&&target.paidUpkeep+1e-7>=r.target&&time(s)>=r.startedAt+120?{status:'fulfilled',summary:`${j.amount} actual cargo biomass entered the support body. Over the following review interval, the exact ${kind} ${id} paid ${(target.paidUpkeep-r.baseline).toFixed(2)} additional native upkeep and is currently operating. This does not claim exclusive ownership of the shared reserve.`}:{status:operating?'waiting':'interrupted',summary:`${j.amount} actual biomass was unloaded for the local support reserve. The exact ${kind} still needs its own operating conditions and 120 seconds’ worth of additional native upkeep; unloading alone certifies no recovery.`};
 }
 if(r.family==='resident')return !j?{status:'unverified',summary:'The exact civic journey record is unavailable.'}:j.status==='completed'&&j.moved>0?{status:'fulfilled',summary:`${paid} The participating civic treasury paid ${j.civicPaid}. ${j.moved} actual residents arrived at ${earthSiteName(j.targetId,s)} through this exact legal route.`}:['cancelled','lost'].includes(j.status)?{status:'failed',summary:`${paid} The route ended; ${j.moved} already-arrived people remain at their real destination.`}:{status:j.status==='blocked'?'interrupted':'waiting',summary:`${paid} The real journey has moved ${j.moved} of ${j.planned} people. ${j.reason||'Arrival remains physical work.'}`};
 if(r.family==='defense')return !j?{status:'unverified',summary:'The exact defensive operation is unavailable.'}:j.status==='won'&&j.progress>=j.duration?{status:'fulfilled',summary:`${j.initialSupport} real biomass and actual native bodies were committed; the exact defense completed its supplied duration. Losses remain ${j.losses}.`}:['withdrawn','defeated','failed'].includes(j.status)?{status:'failed',summary:`The exact defensive operation ended ${j.status}; its ${j.losses} losses remain in the native account.`}:{status:'waiting',summary:`The actual defense is ${j.status}, with ${j.support.toFixed(1)} supply remaining. A promise or posture alone does not defend this place.`};
 if(r.family==='incorporation') {
  if(!j||['lost','cancelled'].includes(j.status))return {status:'failed',summary:`${paid} The exact civilian commitment ended without certifying completion. Earlier consequences remain.`};
  if(j.status!=='complete')return {status:'waiting',summary:`${paid} The native ${j.kind} for ${j.count} actual people is still ${j.status}. ${j.reason||''}`};
  if(j.kind==='petition'){const decision=s.hungerIncorporation.decisions.find(d=>d.sourceJobId===j.id);return decision?{status:'fulfilled',summary:`${paid} The native civic institution recorded a bounded decision for ${decision.count} people. Incorporation still requires its separate paid command while that exact decision remains valid.`}:{status:'unverified',summary:'The completed petition has no retained native civic decision.'};}
  if(j.kind==='feed'){const e=(s.lifeAccount?.receipts||[]).find(e=>e.sourceSystem==='incorporation'&&e.sourceId===j.id&&e.outcome==='consumed'&&e.people===j.count);return e?{status:'fulfilled',summary:`${paid} ${j.count} actual residents were fatally consumed. ${j.yielded} fictional game biomass was credited once by the native ledger. They are not living incorporated voices.`}:{status:'unverified',summary:'The native fatal-processing outcome is not independently recorded.'};}
  const b=(s.hungerIncorporation?.batches||[]).find(b=>b.sourceJobId===j.id),e=(s.lifeAccount?.receipts||[]).find(e=>e.sourceSystem==='incorporation'&&e.sourceId===j.id&&e.outcome==='converted-living');
  if(!b||!e)return {status:'unverified',summary:'The exact surviving living cohort and its native outcome receipt are not both present.'};
  if(b.status==='lost')return {status:'failed',summary:`${paid} The incorporated cohort later died; the native loss remains distinct from the original living incorporation.`};
  return b.status==='supported'&&b.paidUpkeep>0?{status:'fulfilled',summary:`${paid} ${b.count} people remain alive in the exact cohort, with ${b.paidUpkeep.toFixed(2)} actual upkeep paid. ${j.coercive?'The original forced custody remains coercive history, including after any later release.':'The exact civic decision remains the source of the original voluntary enrollment.'}`}:{status:'interrupted',summary:`${paid} Living incorporation is recorded, but the exact cohort still requires actual paid support. ${b.count} people remain located here.`};
 }
 if(r.family==='incorporation-release')return !j?{status:'unverified',summary:'The original custody batch is unavailable.'}:j.releasedAt===r.startedAt&&!j.coercive?{status:'fulfilled',summary:`${j.count} surviving people were released from forced custody at their actual location. Their original forced incorporation, continuing support and any later movement remain separate records.`}:{status:'interrupted',summary:'The exact native release is not currently verified; no voluntary original enrollment is inferred.'};
 if(r.family==='habitat') {
  if(!j||['lost','cancelled'].includes(j.status))return {status:'failed',summary:`${paid} The specific habitat commitment was cancelled or lost.`};
  const a=(s.lifeWorld?.assets||[]).find(a=>a.sourceJobId===j.id);if(j.status!=='complete'||!a)return {status:'waiting',summary:`${paid} The native habitat project has not yet become an installed asset.`};
  return a.status==='active'&&a.serviceSeconds>=20&&(a.upkeepPaid>0||['origin_return','origin_tidal'].includes(a.kind))?{status:'fulfilled',summary:`${paid} The exact surviving habitat asset has operated with ${a.upkeepPaid.toFixed(2)} real upkeep paid. Prior native loss remains lost.`}:{status:['destroyed','retired'].includes(a.status)?'failed':'interrupted',summary:`${paid} The specific habitat asset still needs its actual operating conditions and paid upkeep. ${a.reason||''}`};
 }
 if(r.family==='core') {
  if(!own(t))return {status:'failed',summary:`${paid} The supporting body was lost; no restored anatomy is invented.`};
  if(j)return {status:'waiting',summary:`${paid} Native construction is still pending.`};
  return n(t.organs?.[r.kind])>r.baseline?{status:'fulfilled',summary:`${paid} The additional ${r.kind} is installed at its recorded body.`}:{status:'failed',summary:`${paid} The original construction is absent and no additional surviving organ can be verified.`};
 }
 if(r.family==='reserve') {
  if(!own(t)||t.reserve!==r.target)return {status:'interrupted',summary:'The recorded reserve target no longer applies. Its earlier choice remains in the account.'};
  return t.biomass>=r.target&&t.biomass>r.baseline?{status:'fulfilled',summary:`The ${r.target} target remains set and the actual local stock reached it. This observation does not claim the target created any material.`}:{status:'waiting',summary:`The reserve target is ${r.target}; ${Math.floor(t.biomass)} actual biomass is present. Setting the target produced no material.`};
 }
 if(r.family==='service') {
  if(!j||['ended','lost'].includes(j.status))return {status:'failed',summary:`${paid} The named installation ended or was lost. Its past output and releases remain in its native ledger.`};
  if(j.status==='active'&&j.processed>0&&j.paidUpkeep>0&&j.serviceSeconds>=20)return {status:'fulfilled',summary:`${paid} ${j.processed.toFixed(1)} actual service units processed, ${j.paidUpkeep.toFixed(1)} upkeep paid; ${j.released.toFixed(1)} units released.`};
  return {status:j.status==='building'?'waiting':'interrupted',summary:`${paid} ${j.status==='building'?'Construction is pending.':'Sustained power, upkeep and actual output are still required.'} ${j.reason||''}`};
 }
 if(r.family==='regional') {
  if(!j||['destroyed','cancelled'].includes(j.status))return {status:'failed',summary:`${paid} The native regional commitment was cancelled or lost.`};
  if(j.status==='active'&&j.serviceSeconds>=20&&j.upkeepPaid>0&&!j.arrears)return {status:'fulfilled',summary:`${paid} The independently owned regional work has actually operated for ${Math.floor(j.serviceSeconds)} seconds with paid upkeep.`};
  return {status:j.status==='suspended'?'interrupted':'waiting',summary:`${paid} Regional work is ${j.status}; actual operating evidence remains required. ${j.reason||''}`};
 }
 if(r.family==='community') {
  const c=j?.choices[r.index];if(!j||!c||c.choice!==r.kind)return {status:'failed',summary:'The exact local decision receipt is unavailable.'};
  if(r.kind==='notice')return {status:j.stage==='withdrawn'?'fulfilled':'interrupted',summary:`${paid} Notice closed this arrangement; separate service, inhabitants and earlier claims remain.`};
  if(j.stage==='withdrawn'||j.reason)return {status:'interrupted',summary:`${paid} The local arrangement is interrupted. ${j.reason||'Notice was given.'}`};
  return j.observed>r.baseline?{status:'fulfilled',summary:`${paid} The exact ${r.kind} arrangement was followed by additional native delivered output; consent and earlier testimony remain separate.`}:{status:'waiting',summary:`${paid} The ${r.kind} decision is recorded. Wait for additional actual service under these terms.`};
 }
 if(r.family==='response')return !j?{status:'failed',summary:'The exact paid frontier agreement is unavailable.'}:j.status==='fulfilled'?{status:'fulfilled',summary:`${paid} The named human investigation verified the actual local limits. Earlier conversion and casualties remain recorded.`}:j.status==='breached'?{status:'failed',summary:`${paid} Native investigators recorded a breach: ${j.breach}`}:{status:'waiting',summary:`${paid} The limit is accepted; another actual paid human investigation must verify compliance.`};
 if(r.family==='swarm')return !j||['lost','cancelled'].includes(j.status)?{status:'failed',summary:`${paid} The exact finite-ground job was lost or cancelled; processed matter remains spent.`}:j.status==='complete'&&j.processed>0?{status:'fulfilled',summary:`${paid} ${j.processed} finite native stock was actually ${r.kind==='convert'?'converted':'harvested'}; ${j.yielded} biomass was credited by the native ledger. This proves no civilian consent.`}:{status:'waiting',summary:`${paid} The finite native processing job is still ${j.status}.`};
 if(r.family==='quota')return {status:'fulfilled',summary:`${paid} Actual arrears changed from ${r.baseline} to ${r.target}. Earlier payments, occupation and coercion remain recorded.`};
 return {status:'unverified',summary:'This receipt has no native outcome observer.'};
}

const PROMISE_TYPES=Object.freeze(['protect-residents','protect-native-ground','bounded-observation','stop-work','support-cohort','support-service']);
const activePromises=s=>(s.livingEarthStory?.promises||[]).filter(p=>!['withdrawn','fulfilled'].includes(p.status));
const destructive=new Set(['dominion-appropriate','dominion-consume','mobility-strip','molt','ark-mobilize','fleet-mobilize','strategic-withdrawal','life-hunger-swarm-convert','life-hunger-swarm-harvest','life-hunger-swarm-assimilate','life-hunger-swarm-breach','life-hunger-marine-harvest','life-hunger-marine-convert']);
export function livingEarthStoryHarvestFactor(s,site,api={}) {const id=typeof site==='string'?site:site?.id;if(!commanded(s,at(s,id))||api.authorityReason?.(s,at(s,id)))return 1;return activePromises(s).some(p=>p.siteId===id&&['protect-native-ground','stop-work'].includes(p.type))?0:1;}
export function livingEarthStoryGuard(s,action,p={},api={}) {
 const person=(s.hungerMinds?.people||[]).find(r=>r.id===p.id),household=(s.evolutionSociety?.households||[]).find(h=>h.id===p.householdId);
 const id=action==='life-world-mind-preserve'?household?.siteId:action.startsWith('life-world-mind-')&&person?person.siteId:action==='choice'&&['consume','claim'].includes(p.id)&&s.event?.id==='city_crisis'?'metropolis':action==='event'&&p.id==='city_crisis'&&['consume','claim'].includes(p.choice)?'metropolis':p.siteId||p.sourceId||s.selectedSite;
 for(const promise of activePromises(s)) {
  if(at(s,promise.siteId)?.owner==='sibling'||daughterAt(s,at(s,promise.siteId)))continue;
  if(promise.type.startsWith('support-'))continue;
  if(promise.type==='bounded-observation'&&action==='reveal'&&(api.home?.(s)?.id||(s.sites||[]).find(t=>t.owned&&t.core)?.id)===promise.siteId)return 'A bounded-observation promise limits public disclosure. Explicitly withdraw it before revealing the primary body more broadly; the old boundary remains recorded.';
  if(promise.siteId!==id&&!(action==='life-world-mind-transfer'&&person?.mode==='compelled'&&promise.siteId===p.targetId))continue;
  const fatal=action==='life-world-mind-end'||action==='life-world-mind-preserve'&&p.mode==='compelled'||action==='life-world-mind-transfer'&&person?.mode==='compelled'||action==='life-incorporation-feed'||action==='life-incorporation-incorporate'&&p.mode==='forced';
  if(destructive.has(action)||fatal||action==='choice'&&['consume','claim'].includes(p.id)&&s.event?.id==='city_crisis'||action==='event'&&p.id==='city_crisis'&&['consume','claim'].includes(p.choice))return 'This named place has a continuing protective promise. Explicitly withdraw it before destructive work or forced custody; withdrawal does not erase the promise.';
  if(['protect-native-ground','stop-work'].includes(promise.type)&&(action==='feed'||action==='life-planet-policy'&&p.policy==='strip'||action==='life-hunger-domain-start'&&['harvest','convert'].includes(p.mode)))return 'The local preservation or stop-work promise prevents new native harvesting here. Withdraw it explicitly before changing that boundary.';
 }
 return '';
}
function promiseReason(s,type,siteId,api) {
 if(!PROMISE_TYPES.includes(type))return 'This promise has no implemented typed guard.';
 if(!api.authorityReason)return 'The ordinary authority preflight is not connected.';
 if(!api.livingEarthStoryGuards)return 'The native command guard is not connected.';
 if(['protect-native-ground','stop-work'].includes(type)&&!api.livingEarthStoryHarvestGuards)return 'The routine harvest guard is not connected.';
 if(!own(at(s,siteId))||api.authorityReason?.(s,at(s,siteId)))return 'The named body must remain under your actual authority before it can accept this promise.';
 if((s.livingEarthStory?.promises.length||0)>=LIVING_EARTH_STORY_LIMITS.promises)return 'The durable promise record is full.';
 if(activePromises(s).some(p=>p.siteId===siteId&&p.type===type))return 'That exact continuing promise is already in force.';
 if(siteId==='metropolis'&&(s.projects||[]).some(j=>j.kind==='city'&&['consumed','claimed'].includes(j.target)))return 'Finish or cancel the funded metropolitan destruction or seizure before promising protection.';
 if(['protect-native-ground','stop-work'].includes(type)&&(s.hungerDomains?.jobs||[]).some(j=>j.siteId===siteId&&['harvest','convert'].includes(j.mode)&&['survey','foothold','working','returning'].includes(j.status)))return 'Finish or return the funded domain harvest through this working body before promising a stop.';
 if((s.hungerMinds?.jobs||[]).some(j=>j.status==='building'&&['preserve','transfer'].includes(j.kind)&&(j.siteId===siteId||j.targetId===siteId)&&(s.hungerMinds.people||[]).some(r=>r.id===j.personId&&r.mode==='compelled')))return 'Finish or release the already-funded compelled individual custody or transfer before making this protective promise.';
 const jobs=[...localJobs(s,'hungerSwarm',siteId),...localJobs(s,'mobility',siteId),...localJobs(s,'dominion',siteId),...localJobs(s,'hungerIncorporation',siteId)];
 if(jobs.some(j=>!['complete','completed','cancelled','lost','ended'].includes(j.status)&&['convert','harvest','assimilate','breach','strip','consume','appropriate','feed'].includes(j.kind)||j.kind==='incorporate'&&j.coercive&&!['complete','cancelled','lost'].includes(j.status)))return 'Finish or cancel the exact already-funded destructive or coercive job before promising restraint here.';
 if((s.hungerMarine?.passages||[]).some(j=>(j.sourceId===siteId||j.targetId===siteId)&&!['delivered','landed','used','unloaded','lost','cancelled'].includes(j.status)&&['harvest','convert'].includes(j.kind)))return 'Finish or cancel the already-funded local marine harvest or conversion first.';
 if(['protect-native-ground','stop-work'].includes(type)&&s.livingPlanet?.regions?.[siteId]?.policy==='strip')return 'End this region’s existing stripping priority before promising local preservation.';
 return '';
}
function observePromises(s,api={}) {
 for(const p of activePromises(s).filter(p=>p.status==='active')) {
  if(p.type.startsWith('support-')){const target=(p.nativeFamily==='cohort'?s.hungerIncorporation?.batches:s.hungerServices?.jobs)?.find(x=>x.id===p.nativeId),operating=target&&(p.nativeFamily==='cohort'?target.status==='supported':target.status==='active');if(!target||target.siteId!==p.siteId||['lost','ended'].includes(target.status)||p.nativeFamily==='cohort'&&target.count<p.nativeCount||!commanded(s,at(s,p.siteId))||api.authorityReason?.(s,at(s,p.siteId))){p.status='breached';p.endedAt=time(s);p.paidObserved=n(target?.paidUpkeep);p.reason='The support promise was broken: people were lost, the installation ended, or its support moved beyond your authority. Earlier payments remain recorded.';}else if(time(s)>=p.reviewAt){p.paidObserved=n(target.paidUpkeep);p.status=operating&&p.paidObserved+1e-7>=p.baselinePaid+p.requiredPaid?'fulfilled':'breached';p.endedAt=time(s);p.reason=p.status==='fulfilled'?`The promised support continued for two minutes, using ${(p.paidObserved-p.baselinePaid).toFixed(2)} kg of upkeep. ${p.nativeFamily==='cohort'?'Everyone in the promised group remains alive.':'The installation is operating.'}`:`The two-minute promise ended with a support shortfall. It needed ${p.requiredPaid.toFixed(2)} kg of upkeep and continued operation; the breach remains recorded.`;}continue;}
  const loss=(s.lifeAccount?.receipts||[]).slice(p.afterReceipt).find(r=>r.siteId===p.siteId&&r.at>=p.createdAt&&r.people>0&&(['destroyed','consumed','conversion-death'].includes(r.outcome)||r.outcome==='converted-living'&&r.coercive));
  if(!commanded(s,at(s,p.siteId))||loss){p.status='breached';p.endedAt=time(s);p.reason=loss?`A later native ${loss.outcome} receipt records ${loss.people} people at this place. Its source, rather than this promise, determines responsibility.`:'The named supporting body is no longer alive under the promising authority.';}
 }
}
function variantFor(s,d,siteId){
 if(!d.nativeTrigger?.path)return currentVariant(s,siteId);
 const binding=pathBinding(s,d),path=binding&&(s.hungerPaths?.journeys||[]).find(j=>j.id===binding.journeyId),e=path?.receipt;if(!e)return null;
 if(e.system==='swarm'){const j=(s.hungerSwarm?.jobs||[]).find(j=>j.id===e.id);return j?.status==='complete'&&j.processed>0&&d.variants?.groundOnly?'groundOnly':null;}
 if(e.system!=='incorporation')return null;const j=(s.hungerIncorporation?.jobs||[]).find(j=>j.id===e.id);if(j?.status!=='complete')return null;
 if(j.kind==='feed')return d.variants?.fatalConsumption&&(s.lifeAccount?.receipts||[]).some(r=>r.sourceSystem==='incorporation'&&r.sourceId===j.id&&r.outcome==='consumed'&&r.people===j.count)?'fatalConsumption':null;
 const b=(s.hungerIncorporation?.batches||[]).find(b=>b.sourceJobId===j.id&&b.status==='supported'&&b.count>0&&b.paidUpkeep>0);if(!b)return null;
 if(b.coercive)return d.variants?.coerciveLiving?'coerciveLiving':null;
 return !j.coercive&&s.hungerIncorporation.decisions.some(x=>x.id===j.decisionId&&x.jobId===j.id)&&d.variants?.voluntaryLiving?'voluntaryLiving':null;
}
function currentVariant(s,siteId) {
 const receipts=(s.lifeAccount?.receipts||[]).filter(r=>r.siteId===siteId&&r.people>0);
 if(receipts.some(r=>r.outcome==='consumed'))return 'fatalConsumption';
 const batches=(s.hungerIncorporation?.batches||[]).filter(b=>b.siteId===siteId&&b.count>0&&b.status==='supported');
 if(batches.some(b=>b.coercive))return 'coerciveLiving';
 if(batches.some(b=>!b.coercive&&b.paidUpkeep>0&&localJobs(s,'hungerIncorporation',siteId).some(j=>j.id===b.sourceJobId&&!j.coercive&&j.kind==='incorporate'&&j.status==='complete'&&s.hungerIncorporation.decisions.some(d=>d.id===j.decisionId&&d.jobId===j.id))))return 'voluntaryLiving';
 return null;
}
function observeRecords(s,f) {
 for(const r of rows(s)) {
  if(scene(r.sceneId)?.presentation?.readOnly)continue;
  const support=r.receipt?.family==='support-promise'?(s.livingEarthStory.promises||[]).find(p=>p.id===r.receipt.id):null;
  const observation=support?{status:support.status==='fulfilled'?'fulfilled':['breached','withdrawn'].includes(support.status)?'failed':'waiting',summary:support.reason||`The exact ${support.nativeFamily} has a 120-second support undertaking. Its raised native reserve target creates no material; actual paid upkeep and survival will determine the result.`}:r.receipt?.family==='promise'?{status:activePromises(s).some(p=>p.id===r.receipt.id&&p.status==='active')?'fulfilled':'interrupted',summary:'The typed future restriction is recorded. Its continuing status does not certify trust, consent, travel, or delivered service.'}:livingEarthStoryReceipt(s,r.receipt,f);
  if(r.observations.at(-1)?.status!==observation.status){r.observations.push({time:time(s),...observation});if(r.observations.length>8)r.observations.splice(1,1);}
 }
}
function recordCorrespondence(s,d,siteId){for(const id of d.characterIds)earthObserversRecordCorrespondence(s,id,{system:'story',id:d.id,siteId});}
function readiness(s,d,api) {
 const proof=proofFor(s,d,api);if(!proof.ready)return proof;
 const previous=predecessor(d);
 if(previous){const r=rows(s).find(r=>r.sceneId===previous.id);if(!r)return {...proof,ready:false,reason:'The earlier regional encounter is still unanswered.'};if(!r.observations.some(o=>['fulfilled','failed','interrupted'].includes(o.status))&&!['fulfilled','failed','interrupted'].includes(r.receipt?.family==='promise'?'fulfilled':livingEarthStoryReceipt(s,r.receipt).status))return {...proof,ready:false,reason:'Wait for an actual outcome of the earlier native commitment. Elapsed time alone is not completion.'};}
 if(d.presentation?.readOnly&&d.choices.length===0)return proof;
 if(!d.choices.some(c=>{const q=livingEarthStoryChoiceQuote(s,d,c,api);return q.bound&&!q.reason;}))return {...proof,ready:false,reason:'This chapter has no currently legal, fully connected native response. Its existing systems remain available.'};
 return proof;
}
const policySemantics={'accept-bounded-observation':'bounded-observation','preserve-exit-route':'protect-residents','grant-stop-work':'stop-work','honor-refusal':'protect-residents'};
const pathSemantics=new Set(['path-release','path-renew','pairing-mode','end-quota','end-compact','gift-independent-daughter']);
function pathChoiceQuote(s,d,c,api){
 const binding=pathBinding(s,d),r=binding&&(s.hungerPaths?.journeys||[]).find(r=>r.id===binding.journeyId);if(!r)return blocked('This response needs its exact original native path, authority and paid receipt.');
 const siteId=r.siteId,semantic=c.actionSemantic;let q;
 if(['path-release','path-renew'].includes(semantic)){const v=hungerPathsJourneyView(s,r.id,api);q={action:`life-${semantic}`,payload:{id:r.id},cost:0,reason:semantic==='path-release'?v.releaseReason:v.renewReason,family:'path-decision',kind:semantic,targetId:r.id};}
 else if(semantic==='pairing-mode'){
  const payload={id:r.pairId,siteId,choice:c.nativeBinding?.mode},pair=HUNGER_PAIRINGS[r.pairId],st=s.hungerSovereignty,mode=st?.pairing;
  // A healthy Tithe host need not acquire arrears or pay to undo its protection
  // before this optional account can acknowledge the already purchased mode.
  if(d.id==='le-path-parasitism-dominion-1'&&c.id==='larder'&&`${st.strategy}-${st.government}`===r.pairId&&mode?.id===r.pairId&&mode.choice===payload.choice&&mode.paid===pair.cost&&st.pairingPaid>=mode.paid){
   return {bound:true,action:null,payload:null,cost:0,reason:'',family:'pairing-acknowledgement',kind:mode.choice,targetId:mode.id,label:'Keep the already paid protected-larder mode',description:'Record the existing paid protection without another charge. Current quota payments, arrears, occupation and future duties remain unchanged.'};
  }
  q={action:'life-hunger-policy-pairing',payload,cost:pair.cost,reason:hungerSovereigntyReason(s,'life-hunger-policy-pairing',payload,api),family:'pairing-mode',kind:payload.choice,targetId:r.pairId};
 }
 else if(semantic==='end-quota'){const payload={siteId};q={action:'life-hunger-policy-end-quota',payload,cost:0,reason:hungerSovereigntyReason(s,'life-hunger-policy-end-quota',payload,api),family:'quota-end',kind:'end-quota',targetId:siteId};}
 else if(semantic==='end-compact'){const agreement=s.governance?.agreements.find(a=>a.id===r.bound.agreementId);q={action:'agreement-terminate',payload:{id:agreement?.id},cost:0,reason:agreement?.kind!=='daughter-compact'||agreement.status!=='active'||!agreement.participants.includes(r.bound.memberId)?'The exact bound contribution and passage compact is not active.':'',family:'compact-end',kind:'end-compact',targetId:agreement?.id};}
 else {const member=s.campaign?.daughters.find(d=>d.id===r.bound.memberId),home=api.home?.(s),destination=member&&(member.holdings||[]).map(id=>at(s,id)).find(t=>t?.owned);q={action:'daughter-gift',payload:{id:member?.id,amount:120,siteId:home?.id},label:`Give ${member?.name||'the independent daughter'} 120 kg from ${home?earthSiteName(home.id,s):'your primary heart'}`,cost:120,reason:!member||member.status!=='independent'||!destination?'The exact originally bound independent member has no surviving receiving body.':!home||home.biomass<120?'Keep 120 actual biomass at the ordinary paying heart.':api.authorityReason?.(s,home)||'',family:'daughter-gift',kind:'gift',targetId:member?.id};}
 return {...q,bound:true,reason:q.reason||(!api.command?'The native command gateway is unavailable.':'')};
}
export function livingEarthStoryChoiceQuote(s,d,c,api={},option=null) {
 if(d.nativeTrigger?.path&&!context(s,d).siteId)return blocked('This response needs its exact original paid path binding.');
 if(pathSemantics.has(c.actionSemantic))return pathChoiceQuote(s,d,c,api);
 if(c.actionSemantic==='refuse-contact')return {bound:true,action:null,payload:null,cost:0,family:'defer',kind:'refuse-contact',reason:''};
 if(policySemantics[c.actionSemantic]){
  const type=policySemantics[c.actionSemantic],siteId=context(s,d).siteId;
  if(!c.nativeBinding||c.nativeBinding.kind!==type)return blocked('This rights decision awaits its explicit scoped native binding.');
  return {bound:true,action:null,payload:null,cost:0,family:'promise',kind:type,reason:promiseReason(s,type,siteId,api)};
 }
 const q=nativeChoiceQuote(s,d,c,api,option);
 if(c.promise&&q.bound)q.reason ||= promiseReason(s,c.promise.type,context(s,d).siteId,api);
 return q;
}
export function livingEarthStoryTick(s,f={},dt=0,api={}) {
 const m=s.livingEarthStory;if(!m||s.ending||!(dt>0))return;
 observePromises(s,api);observeRecords(s,f);
 if(!deprecatedPathsEnabled(s))return;
 if(time(s)<m.nextAt)return;m.nextAt=Math.min(MAX,time(s)+LIVING_EARTH_STORY_LIMITS.cadence);
 if(s.microbialOrigin&&!['tissue','emerged'].includes(s.microbialOrigin.stage))return;
 const candidates=[];
 for(const d of CATALOG){if(rows(s).some(r=>r.sceneId===d.id)||m.arrivals.some(r=>r.sceneId===d.id))continue;const ready=readiness(s,d,api);if(ready.ready)candidates.push({d,ready});}
 candidates.sort((a,b)=>(b.d.nativeTrigger?.priority||0)-(a.d.nativeTrigger?.priority||0)||a.d.order-b.d.order||a.d.id.localeCompare(b.d.id));
 for(const {d,ready}of candidates.slice(0,Math.max(0,12-m.arrivals.length))){m.arrivals.push({sceneId:d.id,siteId:ready.siteId,arrivedAt:time(s),readAt:null,proofRefs:ready.refs,...(ready.path?{path:ready.path}:{})});recordCorrespondence(s,d,ready.siteId);}
 // Discovery does not create a modal, notification, implicit answer, or pause.
}
export function livingEarthStoryAction(s,action,p={},api={}) {
 if(!action.startsWith('living-earth-story-'))return null;
 const m=s.livingEarthStory;if(!m)return bad('Regional correspondence is unavailable in this life.');
 if(action==='living-earth-story-defer'){m.pending=null;return good('The unanswered encounter remains in regional correspondence. Time stays paused until you resume.');}
 if(action==='living-earth-story-withdraw-promise') {
  const row=m.promises.find(r=>r.id===p.id&&!['withdrawn','fulfilled'].includes(r.status));if(!row)return bad('Choose a continuing promise.');
  row.status='withdrawn';row.endedAt=time(s);row.reason=row.type.startsWith('support-')?'The exact support undertaking was withdrawn before its outcome was fulfilled; this remains a dated accountability failure.':'Explicitly withdrawn by the promising authority. Earlier restrictions and outcomes remain recorded.';return good('The future restriction is withdrawn. Its earlier promise remains in the historical account.');
 }
 if(s.event||s.lifeStory?.pending)return bad('Answer or defer the existing moment first.');
 if(s.ending)return bad('This life has ended; its recorded correspondence remains readable.');
 if(action==='living-earth-story-native-followup') {
  if(m.pending)return bad('Answer or defer the currently open encounter first.');
  const record=m.records.find(r=>r.sceneId===p.id),q=record&&nativeFollowups(s,record,api).find(q=>q.key===p.option);if(!q)return bad('Choose an available exact native follow-up from this recorded commitment.');if(q.reason)return bad(q.reason);
  const guard=livingEarthStoryGuard(s,q.action,q.payload,api);if(guard)return bad(guard);const result=api.command(s,q.action,q.payload);if(result?.ok)observeRecords(s,{});return result||bad('The native command returned no result.');
 }
 if(action==='living-earth-story-open') {
  if(m.pending)return bad('Answer or defer the open regional encounter first.');
  const d=scene(p.id),a=m.arrivals.find(a=>a.sceneId===p.id);if(!d||!a)return bad('Choose an encountered regional chapter.');
  const ready=readiness(s,d,api);if(!ready.ready)return bad(ready.reason);
  recordCorrespondence(s,d,a.siteId);
  if(d.presentation?.readOnly&&d.choices.length===0){if(m.records.length>=LIVING_EARTH_STORY_LIMITS.records)return bad('The bounded correspondence record is full.');m.records.push({sceneId:d.id,siteId:a.siteId,choiceId:null,time:time(s),variantKey:null,proofRefs:a.proofRefs.map(r=>({...r})),receipt:null,observations:[{time:time(s),status:'fulfilled',summary:'Read once as a dated observation of the identified native evidence. No choice, new resource, permission or person was created.'}]});m.arrivals=m.arrivals.filter(x=>x!==a);return good('The optional observation is retained in the dated account. Time was not paused.');}
  a.readAt??=time(s);m.pending={sceneId:d.id,openedAt:time(s)};s.paused=true;return good();
 }
 if(action!=='living-earth-story-choice')return bad('Unknown regional correspondence instruction.');
 const d=scene(m.pending?.sceneId),c=d?.choices.find(c=>c.id===p.id);if(!d||!c||rows(s).some(r=>r.sceneId===d.id))return bad('Choose a response in the current regional encounter.');
 if(rows(s).length>=108)return bad('The bounded regional history is full.');
 const ready=readiness(s,d,api);if(!ready.ready)return bad(ready.reason);
 const q=livingEarthStoryChoiceQuote(s,d,c,api,p.option??null);if(!q.bound||q.reason)return bad(q.reason);if(q.requiresSelection)return bad('Choose an exact native target and amount shown for this response.');
 if(q.family==='defer'){m.pending=null;return good('Contact is deferred without agreement. The unanswered chapter remains available.');}
 const ctx=context(s,d),a=m.arrivals.find(a=>a.sceneId===d.id),pending=m.pending;
 let receipt, result;
 if(q.family==='pairing-acknowledgement') {
  const mode=s.hungerSovereignty.pairing;
  receipt={family:q.family,id:mode.id,siteId:ctx.siteId,kind:mode.choice,startedAt:time(s),paid:0,baseline:mode.paid,target:s.hungerSovereignty.pairingPaid,index:0,nativeChangedAt:mode.changedAt,nativeSourceId:mode.sourceId};
  result=good('The existing paid protected-larder mode is acknowledged. No new payment or completed quota obligation is recorded.');
 }else if(q.family==='promise') {
  const id=`${d.id}:${c.id}`;m.promises.push({id,type:q.kind,siteId:ctx.siteId,sceneId:d.id,createdAt:time(s),afterReceipt:s.lifeAccount?.receipts?.length||0,status:'active',endedAt:null,reason:''});
  receipt={family:'promise',id,siteId:ctx.siteId,kind:q.kind,startedAt:time(s),paid:0,baseline:0,target:0,index:0};result=good('The named future restriction is now enforceable. It grants no trust or delivered service.');
 }else {
  const before=captureBefore(s,q);m.pending=null;
  try{result=api.command?.(s,q.action,q.payload)||bad('The native command gateway returned no result.');}finally{m.pending=pending;}
  if(!result.ok)return result;
  if(q.family==='support-promise'){const id=`${d.id}:${c.id}`;m.promises.push({id,type:q.kind,siteId:q.payload.siteId,sceneId:d.id,createdAt:time(s),afterReceipt:s.lifeAccount?.receipts?.length||0,status:'active',endedAt:null,reason:'',nativeFamily:q.nativeFamily,nativeId:q.targetId,nativeCount:q.nativeCount,baselinePaid:q.baseline,requiredPaid:q.requiredPaid,reviewAt:time(s)+120,reserveFloor:q.payload.value,paidObserved:q.baseline});receipt={family:'support-promise',id,siteId:q.payload.siteId,kind:q.kind,startedAt:time(s),paid:0,baseline:q.baseline,target:q.requiredPaid,index:q.nativeCount};}
  else receipt=bindReceipt(s,q,before,ctx);
  if(c.promise&&receipt)m.promises.push({id:`${d.id}:${c.id}`,type:c.promise.type,siteId:ctx.siteId,sceneId:d.id,createdAt:time(s),afterReceipt:s.lifeAccount?.receipts?.length||0,status:'active',endedAt:null,reason:''});
 }
 const record={sceneId:d.id,siteId:ctx.siteId,choiceId:c.id,time:time(s),variantKey:variantFor(s,d,ctx.siteId),proofRefs:(ready.path?ready.refs:(a?.proofRefs||ready.refs)).map(r=>({...r})),receipt,observations:[],...(ready.path?{path:ready.path}:{})};
 m.records.push(record);m.arrivals=m.arrivals.filter(a=>a.sceneId!==d.id);m.pending=null;observeRecords(s,{});m.nextAt=Math.min(MAX,time(s)+30);
 return result.message?result:good(receipt?'The native decision is recorded. Its later consequences will be read from the actual source ledger.':'The command returned without a verifiable receipt; the account does not certify its benefit.');
}
function display(s,d,siteId,variantKey=null,atTime=null) {
 const voices=earthObserversCorrespondenceView(s,d.characterIds,'story',d.id),verified=voices.every(v=>v.statement),legacy=atTime!==null&&atTime<=(s.earthObservers?.continuitySince??-1),available=verified||legacy,variant=available&&variantKey&&d.variants?.[variantKey]?.text;
 const correspondence=verified?voices.length?'Dated correspondence from the addresses below. No journey to this place is implied.':'A dated observation of this place.':legacy?'Archived correspondence from before personal whereabouts were recorded. This is not a new reply.':'The named correspondents cannot currently answer. Their earlier testimony remains in the account.';
 const body=available?resolveNarrativeText(s,d.body,{siteId,time:atTime??time(s)}):`The account from ${earthSiteName(siteId,s)} remains open, but there is no identified reply from ${voices.filter(v=>!v.statement).map(v=>v.name).join(', ')}. Their absence does not erase what happened here. You can still decide what your own body will do; the local authorities retain their existing say.`;
 return {id:d.id,readOnly:!!d.presentation?.readOnly,campaignId:d.campaignId,campaignName:campaign(d.campaignId)?.name,title:d.title,siteId,siteName:earthSiteName(siteId,s),body,variant:variant||'',optionalDetail:available?d.optionalDetail:'',triggerIntent:d.triggerIntent,revisitCondition:d.revisitCondition,characters:d.characterIds.map(id=>LIVING_EARTH_CHARACTERS.find(c=>c.id===id)).filter(Boolean).map(c=>({id:c.id,name:c.name,role:c.role,continuity:voices.find(v=>v.id===c.id)?.summary||c.presenceRule})),correspondence};
}
export function livingEarthStoryAftermathView(s,api={}) {
 const q=s.evolutionAftermath;if(!q||q.status==='unstarted'||!q.archive||!s.ending)return [];
 const exact=s.elapsed===q.archive.elapsed&&JSON.stringify(s.ending)===JSON.stringify(q.archive.ending)&&JSON.stringify(s.late?.outcome||null)===JSON.stringify(q.archive.outcome);if(!exact)return [];
 const native=evolutionAftermathView(s,api,{}),reason=q.status!=='active'?'The existing aftermath is closed.':!q.visit?'Use the existing aftermath’s one visit first.':q.response?'The existing single obligation response has already been spent.':'';
 return native.obligations.flatMap(o=>{const d=LIVING_EARTH_RECKONING_SCENES.find(d=>d.aftermathBinding.kind===o.kind);if(!d)return [];const options=[];
  if(d.aftermathBinding.permitsPayment)for(const payment of o.payments)options.push({id:`pay:${payment.siteId}`,label:`Pay the captured ${o.amount} biomass from ${payment.name}`,action:'life-aftermath-obligation',payload:{id:o.id,choice:'pay',siteId:payment.siteId},cost:o.amount,disabledReason:reason||payment.reason});
  options.push({id:'retain',label:'Retain this exact unfinished obligation',action:'life-aftermath-obligation',payload:{id:o.id,choice:'retain'},cost:0,disabledReason:reason},{id:'leave',label:'Leave the remaining aftermath unanswered',action:'life-aftermath-leave',payload:{},cost:0,disabledReason:reason});
  return [{...display(s,d,o.siteId,null,q.archive.elapsed),obligationId:o.id,sourceId:o.refId,amount:o.amount,detail:o.detail,response:q.response?.obligationId===o.id?q.response.detail:null,options,correspondence:'Earlier attributable statements recalled at the captured ending. No new live conversation, journey, payment outside the native allowance, or simulated time is implied.'}];});
}
export function livingEarthStoryView(s,api={}) {
 const m=s.livingEarthStory;if(!m)return {visible:false,pending:null,arrivals:[],records:[],promises:[],campaigns:[],authored:CATALOG.length};
 const offered=d=>d.choices.map(c=>{const q=livingEarthStoryChoiceQuote(s,d,c,api);return {id:c.id,label:q.label||c.label,description:q.description||c.outcomeIntent,semantic:c.actionSemantic,bound:q.bound,cost:q.cost,partnerCost:q.partnerCost||0,disabledReason:q.reason,options:q.options?.map(o=>({id:o.key,label:o.label,cost:o.cost,committed:o.committed||0,partnerCost:o.partnerCost||0,disabledReason:o.reason}))||[]};});
 const pending=scene(m.pending?.sceneId),current=pending?display(s,pending,context(s,pending).siteId,variantFor(s,pending,context(s,pending).siteId)):null;
 const records=m.records.map(r=>{const d=scene(r.sceneId),c=d.choices.find(c=>c.id===r.choiceId);return {...display(s,d,r.siteId,r.variantKey,r.time),time:r.time,choice:r.receipt?.family==='pairing-acknowledgement'?'Keep the already paid protected-larder mode':c?.label||'Read the dated observation',followups:nativeFollowups(s,r,api).map(q=>({id:q.key,label:q.label,cost:q.cost,disabledReason:q.reason})),receipt:r.receipt?{...r.receipt}:null,observations:r.observations.map(o=>({...o})),outcome:r.observations.at(-1)?.summary||'',status:r.observations.at(-1)?.status||'unverified'};});
 // Path follow-ons are discovered through their own paid undertaking, never
 // by the shared atlas-wide candidate site list. Keep encountered history even
 // after a later policy change or withdrawal closes the original undertaking.
 const campaigns=THREADS.flatMap(c=>{
  const encountered=[...m.arrivals,...m.records].filter(r=>scene(r.sceneId)?.campaignId===c.id);
  const siteIds=[...new Set((c.pairingId?encountered.map(r=>r.siteId):c.siteIds).filter(id=>known(s,id)))];
  if(!siteIds.length)return [];
  return [{id:c.id,name:c.name,siteIds,geography:c.pairingId?`Following the undertaking at ${siteIds.map(id=>earthSiteName(id,s)).join(', ')}. Earlier choices remain part of this account.`:c.geography,recorded:records.filter(r=>r.campaignId===c.id).length,authored:CATALOG.filter(d=>d.campaignId===c.id).length}];
 });
 return {visible:m.arrivals.length>0||records.length>0,correspondents:earthObserversCorrespondenceView(s,(s.earthObservers?.people||[]).map(p=>p.id),'',''),reckonings:livingEarthStoryAftermathView(s,api),pending:current?{...current,choices:offered(pending)}:null,arrivals:(deprecatedPathsEnabled(s)?m.arrivals:[]).map(a=>{const d=scene(a.sceneId),r=readiness(s,d,api);return {id:d.id,siteId:a.siteId,title:d.title,campaignName:campaign(d.campaignId)?.name,siteName:earthSiteName(a.siteId,s),unread:a.readAt===null,arrivedAt:a.arrivedAt,reason:m.pending?'Answer or defer the current encounter.':s.event||s.lifeStory?.pending?'Answer or defer the current moment.':r.reason};}),records,promises:m.promises.map(p=>({...p,siteName:earthSiteName(p.siteId,s)})),campaigns,authored:CATALOG.length,bound:CATALOG.filter(d=>d.aftermathBinding||d.nativeTrigger&&(d.presentation?.readOnly||d.choices.some(c=>pathSemantics.has(c.actionSemantic)||optionSemantics.has(c.actionSemantic)||!!c.nativeBinding&&(policySemantics[c.actionSemantic]||['build-anatomy','reserve-material','fund-service','fund-regional-work','fund-civic-backup','publish-inspection','restrict-inspection','close-arrangement','relieve-quota','enforce-quota','limit-frontier','convert-footprint','harvest-finite-stock'].includes(c.actionSemantic))))).length};
}
/** Read-only source rows for actor-local human evidence; acceptance itself grants no trust. */
export function livingEarthStoryCommitmentSources(s) {return (s.livingEarthStory?.promises||[]).filter(p=>p.type.startsWith('support-')&&p.status!=='active').map(p=>({id:p.id,sceneId:p.sceneId,siteId:p.siteId,nativeFamily:p.nativeFamily,nativeId:p.nativeId,status:p.status,createdAt:p.createdAt,occurredAt:p.endedAt,reviewAt:p.reviewAt,baselinePaid:p.baselinePaid,requiredPaid:p.requiredPaid,paidObserved:p.paidObserved,reason:p.reason,casualtyRefs:(s.lifeAccount?.receipts||[]).filter(r=>r.sourceSystem==='incorporation'&&r.sourceId===p.nativeId&&r.at>=p.createdAt&&['conversion-death','destroyed','consumed'].includes(r.outcome)).map(r=>({sourceSystem:r.sourceSystem,sourceId:r.sourceId,eventId:r.eventId,siteId:r.siteId,at:r.at,people:r.people,outcome:r.outcome}))}));}
export function livingEarthStoryHistory(s) {return rows(s).map(r=>`${earthSiteName(r.siteId,s)}: ${scene(r.sceneId)?.title}. ${r.observations.at(-1)?.summary||'No completed native outcome is certified.'}`);}

/** Saves contain references and historical observations, never executable commands.
 * Native owners restore before this module. Imported prose cannot define actions. */
export function restoreLivingEarthStory(raw,s={},legacy=false) {
 if(legacy||raw===undefined)return createLivingEarthStory(s);
 const fail=()=>{throw new Error('The Living Earth correspondence memory is malformed.');};
 const shape=(v,keys)=>{if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).length!==keys.length||keys.some(k=>!Object.hasOwn(v,k)))fail();};
 const num=(v,max=MAX)=>{if(!Number.isFinite(v)||v<0||v>max)fail();};
 const str=(v,max=300)=>{if(typeof v!=='string'||v.length>max)fail();};
 const list=(v,max)=>{if(!Array.isArray(v)||v.length>max)fail();};
 const timestamp=v=>num(v,time(s));
 const checkRef=r=>{shape(r,['kind','id','siteId','at','amount']);str(r.kind,60);str(r.id,240);if(!at(s,r.siteId))fail();timestamp(r.at);num(r.amount);};
 shape(raw,['version','createdAt','nextAt','pending','arrivals','records','promises']);if(raw.version!==1)fail();timestamp(raw.createdAt);num(raw.nextAt,Math.min(MAX,time(s)+30));
 list(raw.arrivals,12);list(raw.records,108);list(raw.promises,LIVING_EARTH_STORY_LIMITS.promises);
 const ids=new Set(),promises=new Map();
 for(const p of raw.promises) {
  const support=typeof p.type==='string'&&p.type.startsWith('support-');shape(p,['id','type','siteId','sceneId','createdAt','afterReceipt','status','endedAt','reason',...(support?['nativeFamily','nativeId','nativeCount','baselinePaid','requiredPaid','reviewAt','reserveFloor','paidObserved']:[])]);str(p.id);str(p.reason,1000);const d=scene(p.sceneId),choiceId=p.id.slice(p.sceneId.length+1),c=d?.choices.find(c=>c.id===choiceId);
  if(!d||!c||p.id!==`${d.id}:${c.id}`||promises.has(p.id)||!PROMISE_TYPES.includes(p.type)||(support?c.actionSemantic!=='maintain-service':p.type!==(policySemantics[c.actionSemantic]||c.promise?.type))||p.siteId!==(d.nativeTrigger?.path?raw.records.find(r=>r.sceneId===d.id)?.path?.siteId:context(s,d).siteId)||!at(s,p.siteId)||!['active','withdrawn','breached',...(support?['fulfilled']:[])].includes(p.status))fail();
  if(support){if(!['cohort','service'].includes(p.nativeFamily)||p.type!==`support-${p.nativeFamily}`)fail();str(p.nativeId);const target=(p.nativeFamily==='cohort'?s.hungerIncorporation?.batches:s.hungerServices?.jobs)?.find(t=>t.id===p.nativeId);if(!target)fail();for(const key of ['nativeCount','baselinePaid','requiredPaid','reviewAt','reserveFloor','paidObserved'])num(p[key]);if(!Number.isInteger(p.nativeCount)||p.reviewAt!==p.createdAt+120||!reserveValues.includes(p.reserveFloor)||p.requiredPaid!==(p.nativeFamily==='cohort'?.01*p.nativeCount:{water:.025,carbon:.04,remediation:.035}[target.kind])*120||p.requiredPaid<=0||p.paidObserved<p.baselinePaid)fail();}
  num(p.afterReceipt,s.lifeAccount?.receipts?.length||0);if(!Number.isSafeInteger(p.afterReceipt))fail();timestamp(p.createdAt);if(p.createdAt<raw.createdAt)fail();if(p.status==='active'){if(p.endedAt!==null||p.reason!=='')fail();}else{timestamp(p.endedAt);if(p.endedAt<p.createdAt||!p.reason)fail();}promises.set(p.id,p);
 }
 let last=raw.createdAt;
 for(const r of raw.records) {
  shape(r,['sceneId','siteId','choiceId','time','variantKey','proofRefs','receipt','observations',...(scene(r.sceneId)?.nativeTrigger?.path?['path']:[])]);const d=scene(r.sceneId),c=d?.choices.find(c=>c.id===r.choiceId);
  if(!d||(!c&&!(d.presentation?.readOnly&&d.choices.length===0&&r.choiceId===null&&r.receipt===null))||ids.has(d.id)||r.siteId!==(d.nativeTrigger?.path?r.path?.siteId:context(s,d).siteId)||!at(s,r.siteId)||r.variantKey!==null&&!['fatalConsumption','coerciveLiving','voluntaryLiving','groundOnly'].includes(r.variantKey))fail();ids.add(d.id);timestamp(r.time);if(r.time<last)fail();last=r.time;
  list(r.proofRefs,20);r.proofRefs.forEach(checkRef);list(r.observations,8);let observed=r.time;
  for(const o of r.observations){shape(o,['time','status','summary']);timestamp(o.time);if(o.time<observed||!['waiting','fulfilled','interrupted','failed','unverified'].includes(o.status))fail();str(o.summary,2000);observed=o.time;}
  if(r.receipt!==null) {
   const e=r.receipt;shape(e,['family','id','siteId','kind','startedAt','paid','baseline','target','index',...(e.family==='passengers'?['destinationId','manifest']:[]),...(e.family==='host-work'?['terms']:[]),...(e.family==='pairing-acknowledgement'?['nativeChangedAt','nativeSourceId']:[])]);str(e.id);str(e.kind,100);if(!['core','service','regional','community','reserve','quota','promise','response','swarm','incorporation','incorporation-release','habitat','fleet','support','resident','defense','support-promise','institution','disclosure','passengers','mind-contact','mind-resume','host-offer','host-work','path-decision','pairing-mode','pairing-acknowledgement','quota-end','compact-end','daughter-gift'].includes(e.family)||!(e.family==='daughter-gift'?at(s,e.siteId):d.siteIds.includes(e.siteId))||e.startedAt!==r.time)fail();for(const k of ['paid','baseline','target','index'])num(e[k]);if(!Number.isSafeInteger(e.index))fail();
   const j=families[e.family]?.(s).find(j=>j.id===e.id);
   if(e.family==='support-promise'){const p=promises.get(e.id);if(!p||c.actionSemantic!=='maintain-service'||e.id!==`${r.sceneId}:${r.choiceId}`||e.kind!==p.type||e.paid!==0||e.baseline!==p.baselinePaid||e.target!==p.requiredPaid||e.index!==p.nativeCount)fail();}
   else if(e.family==='promise'){if(!promises.has(e.id)||e.id!==`${r.sceneId}:${r.choiceId}`||e.paid!==0||e.kind!==promises.get(e.id).type)fail();}
   else if(e.family==='mind-contact'){if(c.actionSemantic!=='fund-mind-contact'||!j||j.kind!=='contact'||j.siteId!==e.siteId||j.startedAt!==e.startedAt||j.cost!==e.paid)fail();}
   else if(e.family==='mind-resume'){if(c.actionSemantic!=='stop-mind-operation'||!j||!j.entries.some(x=>x.id==='resume'&&x.time===e.startedAt)||e.paid!==0)fail();}
   else if(e.family==='host-offer'){if(c.actionSemantic!=='negotiate-host-terms'||e.kind!=='terms'||e.paid!==0||j&&(j.siteId!==e.siteId||j.createdAt!==e.startedAt))fail();}
   else if(e.family==='host-work'){shape(e.terms,['service','extraction','autonomy']);if(!['steady','generous'].includes(e.terms.service)||![15,35].includes(e.terms.extraction)||e.terms.autonomy!=='local')fail();if(c.actionSemantic!=='negotiate-host-terms'||e.kind!=='terms'||e.paid!==30||j&&(j.siteId!==e.siteId||j.startedAt!==e.startedAt||j.cost!==e.paid))fail();}
   else if(e.family==='path-decision'){if(!['path-release','path-renew'].includes(c.actionSemantic)||e.kind!==c.actionSemantic||e.paid!==0||e.id!==r.path?.journeyId||!j)fail();}
   else if(e.family==='pairing-acknowledgement'){
    const st=s.hungerSovereignty,mode=st?.pairing,cost=HUNGER_PAIRINGS['parasitism-dominion'].cost;
    if(d.id!=='le-path-parasitism-dominion-1'||c.id!=='larder'||c.actionSemantic!=='pairing-mode'||e.id!==r.path?.pairId||e.kind!=='protected-larder'||e.paid!==0||e.baseline!==cost||e.target<cost||e.target%cost!==0||st.pairingPaid<e.target||e.index!==0||!at(s,e.nativeSourceId))fail();
    timestamp(e.nativeChangedAt);if(e.nativeChangedAt>r.time)fail();
    // The current native row can prove exact identity until a later paid mode
    // replaces it. Thereafter the bounded acknowledgement remains historical.
    if(st.pairingPaid===e.target&&(!mode||mode.id!==e.id||mode.choice!==e.kind||mode.paid!==e.baseline||mode.sourceId!==e.nativeSourceId||mode.changedAt!==e.nativeChangedAt)||st.pairingPaid>e.target&&(!mode||mode.changedAt<r.time))fail();
   }
   else if(e.family==='pairing-mode'){if(c.actionSemantic!=='pairing-mode'||e.id!==r.path?.pairId||e.kind!==c.nativeBinding?.mode||!HUNGER_PAIRINGS[e.id]?.choices.some(c=>c.id===e.kind)||e.paid!==HUNGER_PAIRINGS[e.id].cost||e.target-e.baseline!==e.paid||s.hungerSovereignty.pairingPaid<e.target)fail();}
   else if(e.family==='quota-end'){if(c.actionSemantic!=='end-quota'||e.paid!==0||e.id!==r.siteId||!s.hungerSovereignty?.tributes[e.id])fail();}
   else if(e.family==='compact-end'){if(c.actionSemantic!=='end-compact'||e.paid!==0||e.id!==s.hungerPaths?.journeys.find(j=>j.id===r.path?.journeyId)?.bound.agreementId||!j)fail();}
   else if(e.family==='daughter-gift'){if(c.actionSemantic!=='gift-independent-daughter'||e.id!==s.hungerPaths?.journeys.find(j=>j.id===r.path?.journeyId)?.bound.memberId||e.paid!==120||e.target-e.baseline!==120||!j||j.earned<e.target)fail();}
   else if(e.family==='disclosure'){if(c.actionSemantic!=='disclose-capability'||!j||j.siteId!==e.siteId||j.time!==e.startedAt||j.capabilityId!==e.kind||j.count!==e.target||e.paid!==0||!d.characterIds.includes(j.observerId))fail();}
   else if(e.family==='institution'){const kinds={'fund-habitat':['ecology_restoration','independent_habitat'],'fund-defense':['protected_refuge'],'fund-evacuation':['evacuation','shelter_evacuation']}[c.actionSemantic];if(!kinds?.includes(e.kind)||!j||j.kind!==e.kind||j.siteId!==e.siteId||j.startedAt!==e.startedAt||j.paid.player!==e.paid||!j.joint||j.plannedPopulation!==e.target)fail();}
   else if(e.family==='passengers'){if(c.actionSemantic!=='fund-evacuation'||e.kind!=='evacuation'||!at(s,e.destinationId)||!e.id.startsWith('fleet-event-')||e.target<=0||j&&(j.kind!=='departed'||j.actorId!=='player'||j.siteId!==e.siteId||j.targetId!==e.destinationId||j.time!==e.startedAt||j.amount!==e.paid))fail();list(e.manifest,64);const seen=new Set();for(const c of e.manifest){shape(c,['id','count','originId','civicId']);str(c.id);str(c.civicId);num(c.count);if(seen.has(c.id)||!Number.isSafeInteger(c.count)||c.count<=0||!at(s,c.originId))fail();seen.add(c.id);}if(e.manifest.reduce((n,c)=>n+c.count,0)!==e.target)fail();}
   else if(e.family==='fleet'){if(c.actionSemantic!=='fund-transport'||e.kind!=='freight'||!e.id.startsWith('fleet-event-')||e.target<=0||j&&(j.kind!=='departed'||j.actorId!=='player'||j.siteId!==e.siteId||j.time!==e.startedAt||j.amount!==e.paid))fail();}
   else if(e.family==='support'){const [kind,id]=e.kind.split(':'),target=(kind==='cohort'?s.hungerIncorporation?.batches:s.hungerServices?.jobs)?.find(x=>x.id===id);if(c.actionSemantic!=='maintain-service'||!['cohort','service'].includes(kind)||!target||target.siteId!==e.siteId||e.target<=e.baseline||e.paid!==0||!e.id.startsWith('fleet-event-')||j&&(j.kind!=='unloaded'||j.actorId!=='player'||j.siteId!==e.siteId||j.time!==e.startedAt||j.amount<=0))fail();}
   else if(e.family==='resident'){if(c.actionSemantic!=='fund-evacuation'||e.kind!=='evacuation'||!j||j.sourceId!==e.siteId||j.startedAt!==e.startedAt||j.playerPaid!==e.paid||j.planned!==e.target)fail();}
   else if(e.family==='defense'){if(c.actionSemantic!=='fund-defense'||e.kind!=='defend'||!j||j.actorId!=='player'||j.sourceId!==e.siteId||j.targetId!==e.siteId||j.startedAt!==e.startedAt||j.initialSupport!==e.target||e.paid!==0)fail();}
   else if(e.family==='incorporation'){const kind={'petition-living-incorporation':'petition','force-living-incorporation':'incorporate','consume-residents':'feed'}[c.actionSemantic];if(e.kind!==kind||!j||j.kind!==kind||j.siteId!==e.siteId||j.startedAt!==e.startedAt||j.cost!==e.paid||j.count!==e.target||kind!=='petition'&&!j.coercive)fail();}
   else if(e.family==='incorporation-release'){if(c.actionSemantic!=='release-living-custody'||e.kind!=='release'||!j||j.releaseSiteId!==e.siteId||j.releasedAt!==e.startedAt||e.paid!==0)fail();}
   else if(e.family==='habitat'){if(c.actionSemantic!=='fund-habitat'||!j||j.target!==e.kind||j.siteId!==e.siteId||j.startedAt!==e.startedAt||j.cost!==e.paid||!['native_habitat','origin_return','origin_tidal','origin_commons'].includes(e.kind))fail();}
   else if(e.family==='reserve'){if(c.actionSemantic!=='reserve-material'||e.paid!==0||e.id!==r.siteId||!reserveValues.includes(e.target))fail();}
   else if(e.family==='service'){if(c.actionSemantic!=='fund-service'||e.kind!==c.nativeBinding?.kind||!j||j.siteId!==e.siteId||j.kind!==e.kind||j.startedAt!==e.startedAt||j.cost!==e.paid)fail();}
   else if(e.family==='regional'){if(c.actionSemantic!=='fund-regional-work'||e.kind!==c.nativeBinding?.kind||!j||j.siteId!==e.siteId||j.kind!==e.kind||j.startedAt!==e.startedAt||j.paid.player!==e.paid)fail();}
   else if(e.family==='response'){if(c.actionSemantic!=='limit-frontier'||!j||j.siteId!==e.siteId||j.acceptedAt!==e.startedAt||j.paid!==e.paid)fail();}
   else if(e.family==='swarm'){if(!['convert-footprint','harvest-finite-stock'].includes(c.actionSemantic)||e.kind!==c.nativeBinding?.kind||!j||j.siteId!==e.siteId||j.kind!==e.kind||j.startedAt!==e.startedAt||j.cost!==e.paid)fail();}
   else if(e.family==='core'){if(c.actionSemantic!=='build-anatomy'||e.kind!==c.nativeBinding?.kind||j&&(j.siteId!==e.siteId||j.target!==e.kind||j.cost!==e.paid))fail();}
   else if(e.family==='community'){const item=j?.choices?.[e.index];if(!['fund-civic-backup','publish-inspection','restrict-inspection','close-arrangement'].includes(c.actionSemantic)||!j||j.siteId!==e.siteId||!item||item.choice!==e.kind||item.cost!==e.paid||item.at!==e.startedAt)fail();}
   else if(e.family==='quota'){if(!['relieve-quota','enforce-quota'].includes(c.actionSemantic)||e.kind!==c.actionSemantic||e.target>=e.baseline||e.paid!==(e.kind==='relieve-quota'?0:40))fail();}
  }
 }
 for(const d of CATALOG)if(ids.has(d.id)&&predecessor(d)&&!ids.has(predecessor(d).id))fail();
 for(const p of raw.promises)if(!raw.records.some(r=>r.sceneId===p.sceneId&&p.id===`${r.sceneId}:${r.choiceId}`))fail();
 for(const a of raw.arrivals){shape(a,['sceneId','siteId','arrivedAt','readAt','proofRefs',...(scene(a.sceneId)?.nativeTrigger?.path?['path']:[])]);const d=scene(a.sceneId);if(!d||ids.has(d.id)||a.siteId!==(d.nativeTrigger?.path?a.path?.siteId:context(s,d).siteId)||!at(s,a.siteId))fail();ids.add(d.id);timestamp(a.arrivedAt);if(a.arrivedAt<raw.createdAt)fail();if(a.readAt!==null){timestamp(a.readAt);if(a.readAt<a.arrivedAt)fail();}list(a.proofRefs,20);a.proofRefs.forEach(checkRef);}
 if(raw.pending!==null){shape(raw.pending,['sceneId','openedAt']);timestamp(raw.pending.openedAt);const a=raw.arrivals.find(a=>a.sceneId===raw.pending.sceneId);if(!a||a.readAt===null||raw.pending.openedAt<a.arrivedAt)fail();}
 for(const row of [...raw.arrivals,...raw.records]){const d=scene(row.sceneId);if(!d.nativeTrigger?.path)continue;const b=row.path;shape(b,['journeyId','pairId','siteId','receiptSystem','receiptId','receiptStartedAt','receiptCost','authorityId','fulfilledAt']);const j=s.hungerPaths?.journeys.find(j=>j.id===b.journeyId);if(!j?.receipt||j.pairId!==d.nativeTrigger.path.pairId||!d.siteIds.includes(b.siteId)||b.siteId!==row.siteId||JSON.stringify(snapshotPath(j))!==JSON.stringify(b)||!(b.receiptCost>0)||b.fulfilledAt===null)fail();const before=predecessor(d)&&raw.records.find(r=>r.sceneId===predecessor(d).id);if(d.nativeTrigger.path.sameJourneyAsPredecessor&&(!before||JSON.stringify(before.path)!==JSON.stringify(b)))fail();if(!row.proofRefs.some(r=>r.kind==='path-outcome'&&r.id===b.journeyId&&r.siteId===b.siteId&&r.at===b.fulfilledAt&&r.amount===b.receiptCost))fail();}
 if(!earthObserversValidateStorySources({...s,livingEarthStory:raw},CATALOG))fail();
 return structuredClone(raw);
}
