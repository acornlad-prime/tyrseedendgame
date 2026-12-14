import {deprecatedPathsEnabled} from './deprecated-paths.js';
/** Staged regional decisions. Native systems own every kilogram, person,
 * permission and casualty. This module owns only dated decisions and finite
 * accountable promises, never replacement economy or population accounts. */
import { EARTH_PRESSURE_CAMPAIGNS as CAMPAIGNS, EARTH_PRESSURE_STORY_SCENES as SCENES, EARTH_PRESSURE_DOCUMENTARY_EXCERPTS } from './earth-pressure-story-content.js';
import { earthSiteName } from './earth-setting.js';
import { earthObserverWhereabouts } from './earth-observers.js';
import { LIVING_EARTH_CHARACTERS } from './living-earth-story-content.js';
import { livingEarthStoryChoiceQuote, livingEarthStoryReceipt } from './living-earth-story.js';
import { livingPlanetPreflight, livingPlanetBiomassDemand } from './living-planet.js';
import { LIVING_PLANET_TERMS } from './living-planet-content.js';
import { humanAgendasView, humanAgendasActionReason } from './human-agendas.js';
import { daughterAt } from './governance.js';

export const EARTH_PRESSURE_STORY_VERSION=1;
export const EARTH_PRESSURE_STORY_LIMITS=Object.freeze({records:36,arrivals:3,commitments:36,observations:8,cadence:30,duration:120});
const MAX=1e12,EPS=1e-7,n=x=>Number.isFinite(x)?Math.max(0,x):0,now=s=>n(s.elapsed);
const at=(s,id)=>s.sites?.find(t=>t.id===id),known=(s,id)=>!!(at(s,id)?.discovered||at(s,id)?.owned);
const controlled=(s,id)=>{const t=at(s,id);return !!(t?.owned&&t.health>0&&!t.ruined&&t.owner!=='sibling'&&!daughterAt(s,t));};
const current=(s,id,api)=>known(s,id)&&(api.nativeTargetVisible?api.nativeTargetVisible(s,id):true);
const scene=id=>SCENES.find(d=>d.id===id),campaign=id=>CAMPAIGNS.find(c=>c.id===id);
const records=s=>s.earthPressureStory?.records||[],commitments=s=>s.earthPressureStory?.commitments||[];
const good=message=>({ok:true,message:message||''}),bad=message=>({ok:false,message});
const terminal=x=>['fulfilled','failed','observed','withdrawn'].includes(x);
const ref=(kind,id,siteId,time,amount=0,status='observed')=>({kind,id:String(id),siteId,at:n(time),amount:n(amount),status});
const families={service:s=>s.hungerServices?.jobs||[],regional:s=>s.regionalDevelopment?.projects||[],institution:s=>s.institutions?.projects||[],resident:s=>s.campaignResidents?.journeys||[],defense:s=>s.forces?.operations||[],habitat:s=>s.lifeWorld?.jobs||[],passengers:s=>s.fleet?.history||[]};
const identity=(a,b)=>a.kind===b.kind&&a.id===b.id&&a.siteId===b.siteId;
export function createEarthPressureStory(s={}) {return {version:1,createdAt:now(s),nextAt:Math.min(MAX,now(s)+30),pending:null,arrivals:[],records:[],commitments:[]};}

/** Evidence is read-only, located and prospective in its use. Historical native
 * work may invite a NEW encounter; it never creates a retroactive decision. */
export function earthPressureStoryEvidence(s,siteId,api={}) {
 if(!current(s,siteId,api))return [];
 const out=[],add=(...args)=>out.push(ref(...args)),m=s.livingPlanet,r=m?.regions?.[siteId],c=m?.settlements?.[siteId],cycle=c?.lastCycle;
 if(cycle?.id)add('cycle',cycle.id,siteId,cycle.at,cycle.provisionSpent,'observed');
 if(cycle?.provisionSpent>0)add('food-issued',cycle.id,siteId,cycle.at,cycle.provisionSpent,'fulfilled');
 if(r?.care.upkeepPaid>0&&r.care.serviceSeconds>0)add('care',`care:${siteId}:${r.care.startedAt}`,siteId,Math.max(n(cycle?.at),n(r.care.startedAt)),r.care.upkeepPaid,r.care.enabled?'fulfilled':'failed');
 if(r?.harvested>0)add('harvest',`harvest:${siteId}`,siteId,cycle?.at??m.createdAt,r.harvested,'observed');
 for(const j of s.hungerServices?.jobs||[])if(j.siteId===siteId&&j.processed>0&&j.paidUpkeep>0)add('service',j.id,siteId,j.completedAt,j.processed,j.status==='active'?'fulfilled':'failed');
 for(const j of s.regionalDevelopment?.projects||[])if(j.siteId===siteId&&j.serviceSeconds>0&&j.upkeepPaid>0)add('regional',j.id,siteId,j.completedAt,j.serviceSeconds,j.status==='active'?'fulfilled':'failed');
 for(const j of s.earthObservers?.disclosures||[])if(j.siteId===siteId)add('disclosure',j.id,siteId,j.time,j.count,'observed');
 for(const j of s.humanAgendas?.contracts||[])if(j.siteId===siteId&&j.playerPaid>0&&j.inspectionPaid>0){add('safeguard',j.id,siteId,j.lastInspectedAt??j.openedAt,j.verifiedSeconds,j.status);if(j.status==='cooperating')add('cooperation',j.id,siteId,j.cooperationAt,j.verifiedSeconds,'fulfilled');}
 for(const j of api.earthPoliticsResponseSources?.(s)||[])if(j.siteId===siteId&&j.paid>0)add('political',j.id,siteId,j.createdAt,j.paid,j.status);
 for(const o of s.forces?.operations||[])if(o.targetId===siteId&&o.initialCapital>0&&o.initialSupport>0){if(o.actorId!=='player'&&o.kind!=='defend')add('resistance',o.id,siteId,o.startedAt,0,o.status);if(o.actorId==='player'&&o.losses>0)add('force-loss',o.id,siteId,o.startedAt,o.losses,o.status);}
 for(const e of s.lifeAccount?.receipts||[])if(e.siteId===siteId&&e.people>0){const id=`${e.sourceSystem}:${e.sourceId}:${e.eventId}`;if(['consumed','destroyed','conversion-death','converted-living'].includes(e.outcome))add('harm',id,siteId,e.at,e.people,e.outcome);if(e.outcome==='evacuated')add('evacuation',id,siteId,e.at,e.people,'fulfilled');}
 for(const j of s.campaignResidents?.journeys||[])if(j.moved>0&&j.playerPaid+j.civicPaid>0){if(j.sourceId===siteId)add('evacuation',j.id,siteId,j.endedAt??j.startedAt,j.moved,j.status);if(j.targetId===siteId)add('arrival',j.id,siteId,j.endedAt??j.startedAt,j.moved,j.status);}
 for(const j of s.regionalDevelopment?.migrations||[])if((j.fromId===siteId||j.toId===siteId)&&j.count>0)add('migration',`${j.fromId}:${j.toId}:${j.at}`,siteId,j.at,j.count,'observed');
 for(const h of s.fleet?.history||[])if(h.targetId===siteId&&['arrived','landed-passengers'].includes(h.kind)){if(h.kind==='landed-passengers'&&h.amount>0)add('arrival',h.id,siteId,h.time,h.amount,'fulfilled');else if(h.kind==='arrived'){const p=(s.fleet.history||[]).filter(p=>p.vesselId===h.vesselId&&p.kind==='departed'&&p.time<h.time&&p.targetId===siteId&&p.amount>0).at(-1);if(p)add('passage',h.id,siteId,h.time,p.amount,'fulfilled');}}
 for(const p of commitments(s))if(p.siteId===siteId&&p.kind==='stop'&&p.status==='fulfilled')add('stop',p.id,siteId,p.endedAt,p.duration,'fulfilled');
 return out.filter(e=>e.at<=now(s)).sort((a,b)=>b.at-a.at||a.id.localeCompare(b.id));
}
/** Validate reference identity against its owner, not a narrative flag. A
 * compacted periodic cycle is bounded by the native day counter and cumulative
 * issue total; arbitrary identifiers are never accepted as historical proof. */
function sourceValid(s,e,story=s.earthPressureStory){
 const site=e.siteId,m=s.livingPlanet,region=m?.regions?.[site],store=m?.settlements?.[site];
 const amountAtMost=value=>e.amount<=n(value)+EPS;
 if(['cycle','food-issued'].includes(e.kind)){const match=e.id.match(/^planet-day-([1-9]\d*):(.+)$/),day=Number(match?.[1]);if(!match||match[2]!==site||!m||day>m.days||e.at<m.createdAt+day*60-EPS||e.at>m.lastTickAt+EPS||!store||!amountAtMost(store.provisionSpent))return false;const live=store.lastCycle;if(live?.id===e.id&&Math.abs(e.amount-live.provisionSpent)>EPS)return false;return e.kind!=='food-issued'||e.amount>0;}
 if(e.kind==='care'){const match=e.id.match(/^care:([^:]+):([0-9.]+)$/),started=Number(match?.[2]);return !!region&&match?.[1]===site&&started<=e.at&&amountAtMost(region.care.upkeepPaid)&&(region.care.startedAt===started||(m.history||[]).some(h=>h.siteId===site&&h.kind==='care'&&h.at===started&&h.amount>0));}
 if(e.kind==='harvest')return !!region&&e.id===`harvest:${site}`&&e.amount>0&&amountAtMost(region.harvested);
 if(e.kind==='service'){const j=(s.hungerServices?.jobs||[]).find(j=>j.id===e.id);return !!j&&j.siteId===site&&j.completedAt===e.at&&j.paidUpkeep>0&&amountAtMost(j.processed);}
 if(e.kind==='regional'){const j=(s.regionalDevelopment?.projects||[]).find(j=>j.id===e.id);return !!j&&j.siteId===site&&j.completedAt===e.at&&j.upkeepPaid>0&&amountAtMost(j.serviceSeconds);}
 if(e.kind==='disclosure')return (s.earthObservers?.disclosures||[]).some(j=>j.id===e.id&&j.siteId===site&&j.time===e.at&&j.count===e.amount);
 if(['safeguard','cooperation'].includes(e.kind)){const j=(s.humanAgendas?.contracts||[]).find(j=>j.id===e.id);return !!j&&j.siteId===site&&j.playerPaid>0&&j.inspectionPaid>0&&e.at>=j.openedAt&&amountAtMost(j.verifiedSeconds)&&(e.kind!=='cooperation'||j.cooperationAt===e.at);}
 if(e.kind==='political'){const j=(s.earthPolitics?.responses||[]).find(j=>j.id===e.id),d=(s.earthPolitics?.demands||[]).find(d=>d.id===j?.demandId),plan=(s.humanAgendas?.plans||[]).find(p=>p.id===j?.nativePlanId);return !!j&&d?.siteId===site&&j.createdAt===e.at&&(plan?plan.cost===e.amount:!!(s.humanAgendas?.planArchive||[]).find(a=>a.evidenceId===j.evidenceId)?.outcomes?.[j.kind]);}
 if(['resistance','force-loss'].includes(e.kind)){const j=(s.forces?.operations||[]).find(j=>j.id===e.id);return !!j&&j.targetId===site&&j.startedAt===e.at&&j.initialCapital>0&&j.initialSupport>0&&(e.kind==='resistance'?j.actorId!=='player'&&e.amount===0:j.actorId==='player'&&e.amount>0&&amountAtMost(j.losses));}
 if(['harm','evacuation'].includes(e.kind)){const match=(s.lifeAccount?.receipts||[]).find(j=>`${j.sourceSystem}:${j.sourceId}:${j.eventId}`===e.id&&j.siteId===site);if(match)return match.at===e.at&&match.people===e.amount&&(e.kind==='evacuation'?match.outcome==='evacuated':['consumed','destroyed','conversion-death','converted-living'].includes(match.outcome));}
 if(['evacuation','arrival'].includes(e.kind)){const j=(s.campaignResidents?.journeys||[]).find(j=>j.id===e.id);if(j)return (e.kind==='evacuation'?j.sourceId:j.targetId)===site&&j.playerPaid+j.civicPaid>0&&amountAtMost(j.moved);}
 if(e.kind==='migration')return (s.regionalDevelopment?.migrations||[]).some(j=>`${j.fromId}:${j.toId}:${j.at}`===e.id&&(j.fromId===site||j.toId===site)&&j.at===e.at&&amountAtMost(j.count));
 if(['passage','arrival'].includes(e.kind)){const j=(s.fleet?.history||[]).find(j=>j.id===e.id);return !!j&&j.targetId===site&&j.time===e.at&&(e.kind==='arrival'?j.kind==='landed-passengers'&&j.amount===e.amount:j.kind==='arrived'&&(s.fleet.history||[]).some(p=>p.vesselId===j.vesselId&&p.kind==='departed'&&p.targetId===site&&p.time<j.time&&p.amount===e.amount));}
 if(e.kind==='stop')return (story?.commitments||[]).some(p=>p.id===e.id&&p.siteId===site&&p.kind==='stop'&&p.status==='fulfilled'&&p.endedAt===e.at&&p.duration===e.amount);
 return false;
}
function previous(s,d){return records(s).find(r=>scene(r.sceneId)?.campaignId===d.campaignId&&scene(r.sceneId)?.order===d.order-1);}
function availability(s,d,api={}) {
 if(!current(s,d.siteId,api))return {ready:false,reason:'This place needs current, discovered information.',refs:[]};
 if(!s.flags?.encounter||!s.discoveries?.includes('language')||s.microbialOrigin&&!['tissue','emerged'].includes(s.microbialOrigin.stage))return {ready:false,reason:'Establish actual language contact first.',refs:[]};
 if(d.linkCampaignId&&!records(s).some(r=>scene(r.sceneId)?.campaignId===d.linkCampaignId&&scene(r.sceneId)?.order>=3))return {ready:false,reason:'This comparison awaits the earlier region’s own recorded boundary decision.',refs:[]};
 const prior=previous(s,d),all=earthPressureStoryEvidence(s,d.siteId,api),refs=all.filter(e=>d.kinds.includes(e.kind));
 if(d.order>1&&!prior)return {ready:false,reason:'Resolve the preceding regional decision first.',refs:[]};
 if(prior&&!terminal(receiptOutcome(s,prior,api).status))return {ready:false,reason:'Wait for the preceding work to reach an outcome.',refs:[]};
 if(prior&&now(s)<prior.time+d.minDelay)return {ready:false,reason:'Allow the next regional operating interval to unfold.',refs:[]};
 if(!refs.length)return {ready:false,reason:'This chapter awaits a located operating record, crisis or actual consequence.',refs:[]};
 // No instant carousel: a later source, an additional paid interval or a real
 // changed outcome must exist beyond the previous decision's evidence snapshot.
 if(prior&&!refs.some(e=>e.at>prior.time||!prior.proofRefs.some(p=>identity(e,p))||prior.proofRefs.some(p=>identity(e,p)&&(e.amount>p.amount+EPS||e.status!==p.status))))return {ready:false,reason:'Wait for a new native result or additional paid operating evidence here.',refs:[]};
 return {ready:true,reason:'',refs:refs.slice(0,16)};
}
function bodyFor(s,d){const cast=campaign(d.campaignId),where=earthObserverWhereabouts(s,cast.speakerId);return where.status==='corresponding'?d.body:EARTH_PRESSURE_DOCUMENTARY_EXCERPTS[d.id];}
function memories(s,d,api={}){const ids=new Set([d.campaignId,...(d.linkCampaignId?[d.linkCampaignId]:[])]);return records(s).filter(r=>ids.has(scene(r.sceneId)?.campaignId)).slice(-4).map(r=>({sceneId:r.sceneId,choiceId:r.choiceId,time:r.time,status:r.observations.at(-1)?.status||'unverified'}));}
function memoryText(items){return items.map(r=>{const d=scene(r.sceneId),c=d?.choices.find(c=>c.id===r.choiceId);return `At ${Math.floor(r.time/60)}m, you chose “${c?.label||'the recorded response'}” in “${d?.title||'the earlier encounter'}”. Its recorded outcome was ${r.status}.`;}).join('\n');}
const rawNative=(s,d,c,api)=>livingEarthStoryChoiceQuote(s,{...d,siteIds:[d.siteId],nativeTrigger:{siteId:d.siteId,all:[],any:[]}},{...c},api);
function nativeOptions(s,d,c,api){const q=rawNative(s,d,c,api),opts=q.options||[q];return opts.filter(o=>o.family&&(!c.filterFamily||o.family===c.filterFamily)&&Object.hasOwn(families,o.family)).map((o,i)=>({...o,id:o.key||`${c.id}:${i}`,label:o.label||c.label,reason:o.reason||(!o.bound&&!q.bound?'The native quote is unavailable.':''),partnerCost:n(o.partnerCost)}));}
function optionBase(id,label,action,payload,reason='',extra={}){return {id,label,action,payload,reason,cost:0,partnerCost:0,...extra};}
function stopReason(s,id,api){
 if(!api.earthPressureStoryGuards||!api.earthPressureStoryHarvestGuards)return 'The native command and routine-harvest guards must be connected.';
 if(!controlled(s,id))return 'Accept restraint only for a living body under your own command.';
 const why=api.authorityReason?.(s,at(s,id));if(why)return why;
 if(commitments(s).some(p=>p.siteId===id&&p.kind==='stop'&&p.status==='active'))return 'A timed local harvest stop is already active.';
 const destructive=new Set(['harvest','convert','strip','consume','appropriate','feed','assimilate','breach']);
 for(const key of ['hungerSwarm','hungerIncorporation','mobility','dominion'])if((s[key]?.jobs||[]).some(j=>j.siteId===id&&destructive.has(j.kind)&&!['complete','completed','cancelled','ended','lost'].includes(j.status)))return 'Finish or cancel the existing destructive local job before accepting a stop.';
 if((s.hungerDomains?.jobs||[]).some(j=>j.siteId===id&&['harvest','convert'].includes(j.mode)&&['survey','foothold','working','returning'].includes(j.status)))return 'Return the funded domain harvest through this gateway before accepting a stop.';
 if((s.hungerMarine?.passages||[]).some(j=>(j.sourceId===id||j.targetId===id)&&['harvest','convert'].includes(j.kind)&&!['delivered','landed','used','unloaded','lost','cancelled'].includes(j.status)))return 'Finish or cancel the funded marine harvest before accepting a stop.';
 return '';
}
export function earthPressureStoryChoiceQuote(s,d,c,api={}) {
 if(typeof d==='string')d=scene(d);if(typeof c==='string')c=d?.choices.find(x=>x.id===c);if(!d||!c)return [];
 const id=d.siteId,opts=[];
 if(c.semantic==='record')opts.push(optionBase('record',c.label,null,null,'',{family:'record'}));
 else if(c.semantic==='stop')opts.push(optionBase('stop',c.label,null,null,stopReason(s,id,api),{family:'commitment',kind:'stop',duration:120,upkeep:0}));
 else if(c.semantic==='care'){
  const care=s.livingPlanet?.regions?.[id]?.care,active=care?.enabled;
  const q=active?null:livingPlanetPreflight(s,'life-planet-care',{siteId:id,enabled:true},api);
  const reason=!care?'The native habitat-care owner is unavailable.':active?(!controlled(s,id)||!(livingPlanetBiomassDemand(s,id)>0)?'Restore the original supporting body, civic permission and operating care.':api.authorityReason?.(s,at(s,id))||''):q?.ok?'':q?.message||'The care quote is unavailable.';
  opts.push(optionBase('care',active?'Promise two more minutes of paid care':`Start paid care, then support it for two minutes` ,active?null:'life-planet-care',active?null:{siteId:id,enabled:true},reason,{family:'commitment',kind:'care',cost:active?0:q?.quote?.localCost??LIVING_PLANET_TERMS.careCost,duration:120,upkeep:LIVING_PLANET_TERMS.careUpkeep}));
 }else if(c.semantic==='food')for(const amount of [60,180,360]){const payload={siteId:id,amount},q=livingPlanetPreflight(s,'life-planet-provision',payload,api);opts.push(optionBase(String(amount),`Allocate ${amount} kg from the consenting civic treasury`,'life-planet-provision',payload,q?.ok?'':q?.message||'The native provision owner is unavailable.',{family:'food',cost:0,partnerCost:amount}));}
 else if(c.semantic==='native')opts.push(...nativeOptions(s,d,c,api));
 else if(['safeguard','cooperate'].includes(c.semantic)){
  const v=humanAgendasView(s,api);
  if(c.semantic==='safeguard')for(const o of v.offers.filter(o=>o.siteId===id)){const payload={actorId:o.actorId,siteId:id,sourceId:o.sourceId,institutionId:o.institutionId};opts.push(optionBase(`safeguard:${o.actorId}`,`Fund the independent inspection at ${earthSiteName(id,s)}`,'life-human-contract-open',payload,o.reason,{family:'safeguard',cost:o.playerCost,partnerCost:o.civicCost}));}
  else for(const c of v.contracts.filter(c=>c.siteId===id)){const payload={id:c.id};opts.push(optionBase(c.id,'Accept the inspected local cooperation','life-human-contract-cooperate',payload,humanAgendasActionReason(s,'life-human-contract-cooperate',payload,api),{family:'cooperation',targetId:c.id}));}
 }else if(c.semantic==='politics'){
  for(const region of api.earthPoliticsView?.(s,api)?.sites||[])if(region.siteId===id)for(const row of region.constituencies||[])for(const o of row.actions||[])if(o.action==='life-earth-politics-respond')opts.push(optionBase(o.id||`${row.id}:${o.action}`,o.label||o.name||c.label,o.action,o.payload,o.reason??'The exact native response quote is unavailable.',{family:'politics',cost:0,partnerCost:n(o.cost??o.civicCost),confirmation:o.confirmation||''}));
 }
 return opts.map(o=>({...o,cost:n(o.cost),reason:s.ending?'This completed life is read-only.':!current(s,id,api)?'Current information at this place is required.':o.reason||((o.action&&!api.command)?'The native command gateway is unavailable.':'')||((['stop','care'].includes(c.semantic)&&commitments(s).length>=36)?'The bounded commitment register is full.':'')}));
}
function before(s,q,d){return {spent:n(s.stats?.spent),ids:(families[q.family]?.(s)||[]).map(j=>j.id),foodSpent:n(s.livingPlanet?.settlements?.[d.siteId]?.provisionSpent),funded:n(s.livingPlanet?.settlements?.[d.siteId]?.provisionFunded),history:(s.livingPlanet?.history||[]).map(h=>h.id),contracts:(s.humanAgendas?.contracts||[]).map(c=>c.id)};}
function bind(s,d,c,q,b,result){
 const base={family:q.family,id:'',siteId:d.siteId,kind:q.kind||c.semantic,startedAt:now(s),paid:n(s.stats?.spent)-b.spent,baseline:0,target:0,index:0};
 if(q.family==='record')return {...base,id:d.id,kind:'record'};
 if(q.family==='food'){const h=(s.livingPlanet?.history||[]).find(h=>!b.history.includes(h.id)&&h.siteId===d.siteId&&h.kind==='provision'),store=s.livingPlanet?.settlements?.[d.siteId];if(!h||h.amount!==q.partnerCost||!store||Math.abs(store.provisionFunded-b.funded-q.partnerCost)>EPS)return null;return {...base,id:h.id,baseline:b.foodSpent,target:q.partnerCost,kind:'provision',index:b.funded};}
 if(q.family==='safeguard'){const j=(s.humanAgendas?.contracts||[]).find(j=>j.id===result.contractId||!b.contracts.includes(j.id)&&j.siteId===d.siteId);return j&&j.siteId===d.siteId&&j.openedAt===now(s)&&j.playerPaid===base.paid?{...base,id:j.id,baseline:j.inspectionPaid,target:j.requiredSeconds}:null;}
 if(q.family==='cooperation'){const j=(s.humanAgendas?.contracts||[]).find(j=>j.id===q.targetId);return j?.status==='cooperating'&&j.cooperationAt===now(s)?{...base,id:j.id,target:j.requiredSeconds}:null;}
 if(q.family==='politics')return result.politicalResponseId?{...base,id:result.politicalResponseId,target:q.cost+q.partnerCost}:null;
 const j=(families[q.family]?.(s)||[]).find(j=>!b.ids.includes(j.id)&&(j.siteId===d.siteId||j.sourceId===d.siteId||j.targetId===d.siteId));if(!j)return null;
 const r={...base,id:j.id,kind:q.kind||j.kind};
 if(q.family==='service'&&j.cost!==r.paid||q.family==='regional'&&j.paid.player!==r.paid||q.family==='institution'&&j.paid.player!==r.paid||q.family==='resident'&&j.playerPaid!==r.paid)return null;
 if(q.family==='defense'){if(j.kind!=='defend'||j.initialSupport!==q.committed)return null;r.target=q.committed;}
 if(q.family==='institution')r.target=j.plannedPopulation||0;
 if(q.family==='resident')r.target=j.planned;
 if(q.family==='passengers'){if(j.kind!=='departed'||j.vesselId!==q.payload.vesselId||j.targetId!==q.payload.targetId)return null;Object.assign(r,{target:q.passengers,destinationId:q.payload.targetId,manifest:q.manifest.map(x=>({...x}))});}
 return r;
}
function addPromise(s,d,c,q){const care=s.livingPlanet?.regions?.[d.siteId]?.care,harvest=n(s.livingPlanet?.regions?.[d.siteId]?.harvested)+n(s.livingPlanet?.regions?.[d.siteId]?.pending?.gathered);
 const p={id:`${d.id}:${c.id}`,sceneId:d.id,choiceId:c.id,siteId:d.siteId,kind:q.kind,createdAt:now(s),reviewAt:now(s)+120,duration:120,setupPaid:n(q.cost),status:'active',endedAt:null,reason:'',baselinePaid:q.kind==='care'?n(care?.upkeepPaid):0,baselineSeconds:q.kind==='care'?n(care?.serviceSeconds):0,baselineHarvest:n(harvest),nativeStartedAt:q.kind==='care'?care?.startedAt:null,requiredPaid:q.kind==='care'?LIVING_PLANET_TERMS.careUpkeep*120:0,paid:0,afterReceipt:(s.lifeAccount?.receipts||[]).length};commitments(s).push(p);return {family:'commitment',id:p.id,siteId:d.siteId,kind:q.kind,startedAt:now(s),paid:n(q.cost),baseline:p.baselinePaid,target:p.requiredPaid,index:0};}
function observePromises(s,api){for(const p of commitments(s)){if(p.status!=='active')continue;const r=s.livingPlanet?.regions?.[p.siteId],care=r?.care;
 if(p.kind==='care')p.paid=Math.max(0,n(care?.upkeepPaid)-p.baselinePaid);
 const gone=!controlled(s,p.siteId)||!!api.authorityReason?.(s,at(s,p.siteId));
 const changed=p.kind==='care'&&(!care?.enabled||care.startedAt!==p.nativeStartedAt)||p.kind==='stop'&&n(r?.harvested)+n(r?.pending?.gathered)>p.baselineHarvest+EPS;
 const harm=(s.lifeAccount?.receipts||[]).slice(p.afterReceipt).find(e=>e.siteId===p.siteId&&e.people>0&&['consumed','conversion-death'].includes(e.outcome));
 if(gone||changed||p.kind==='stop'&&harm){p.status='failed';p.reason=gone?'The promised supporting authority was lost.':changed?'The exact care or local harvest limit was interrupted.':'A later native population-loss receipt contradicts the local stop.';p.endedAt=now(s);}
 else if(now(s)>=p.reviewAt){const paid=p.kind==='stop'||p.paid+EPS>=p.requiredPaid&&n(care?.serviceSeconds)-p.baselineSeconds+EPS>=p.duration;p.status=paid?'fulfilled':'failed';p.reason=paid?p.kind==='stop'?'The bounded interval ended without native harvesting through this body. Ordinary upkeep and earlier harm remain.':`The exact habitat care operated for the promised interval, paying ${p.paid.toFixed(2)} kg of actual upkeep.`:`The care interval ended short of ${p.requiredPaid.toFixed(2)} kg of upkeep and ${p.duration} seconds of operation.`;p.endedAt=now(s);}
 }}
export function earthPressureStoryReceipt(s,r,api={}){
 if(!r)return {status:'unverified',summary:'The command has no exact retained native receipt; no outcome is certified.'};
 if(r.family==='record')return {status:'observed',summary:'The located evidence was read and retained. This decision created no material, permission or life outcome.'};
 if(r.family==='commitment'){const p=commitments(s).find(p=>p.id===r.id);return p?{status:p.status==='active'?'waiting':p.status,summary:p.reason||`The ${p.duration}-second local commitment is still active; its result requires actual operating evidence.`}:{status:'unverified',summary:'The exact timed commitment is unavailable.'};}
 if(r.family==='food'){const c=s.livingPlanet?.settlements?.[r.siteId];if(!c||c.provisionFunded+EPS<r.index+r.target)return {status:'unverified',summary:'The exact native provision transfer is unavailable.'};const issued=Math.max(0,c.provisionSpent-r.baseline);return {status:issued+EPS>=r.target?'fulfilled':'waiting',summary:`${r.target} kg came from the consenting civic treasury; ${Math.min(issued,r.target).toFixed(1)} kg has been issued so far. These are existing civic provisions, not food for your body.`};}
 if(['safeguard','cooperation'].includes(r.family)){const c=(s.humanAgendas?.contracts||[]).find(c=>c.id===r.id);if(!c)return {status:'unverified',summary:'The original exact inspection contract is no longer retained.'};if(['closed','breached'].includes(c.status))return {status:'failed',summary:`The local contract is ${c.status}. ${c.reason||''} Earlier harm is unchanged.`};const complete=r.family==='cooperation'?c.status==='cooperating':c.verifiedSeconds+EPS>=r.target;return {status:complete?'fulfilled':c.reason?'interrupted':'waiting',summary:`The named local contract has ${c.verifiedSeconds.toFixed(1)} of ${r.target} verified seconds and ${c.inspectionPaid.toFixed(1)} kg of civic inspection spending. Scope remains this site; no other people's consent or land is conveyed.`};}
 if(r.family==='politics'){const p=(api.earthPoliticsResponseSources?.(s)||[]).find(p=>p.id===r.id);if(!p)return {status:'unverified',summary:'The outcome of this political response cannot be verified yet.'};const status=['completed','fulfilled','delivered','won','archived-completed'].includes(p.status)?'fulfilled':['failed','cancelled','lost','withdrawn','defeated','interrupted','archived-interrupted'].includes(p.status)?'failed':'waiting';return {status,summary:`The paid local ${p.kind} response remains ${p.status}. ${p.reason||''} Its outcome depends on the work that follows.`};}
 if(r.family==='defense'){const o=(s.forces?.operations||[]).find(o=>o.id===r.id);if(o?.status==='lost')return {status:'failed',summary:`The supplied defense was lost. Its operation records ${n(o.losses).toFixed(1)} kg of material losses; no civilian deaths are inferred from that amount.`};}
 if(r.family==='resident'){const j=(s.campaignResidents?.journeys||[]).find(j=>j.id===r.id);if(j?.status==='ended')return {status:'failed',summary:`The funded route ended after ${n(j.moved)} actual arrivals. Those residents remain at their recorded destination; unfinished journeys do not count as arrivals.`};}
 if(Object.hasOwn(families,r.family)&&!(families[r.family](s).some(j=>j.id===r.id)))return {status:'unverified',summary:'The original native source has left its bounded register. The dated decision remains, but no new accomplishment is inferred.'};
 return livingEarthStoryReceipt(s,r);
}
function receiptOutcome(s,r,api){if(r.receipt?.family==='record'&&!r.proofRefs.some(e=>sourceValid(s,e)))return {status:'unverified',summary:'The original prerequisite source is no longer retained. This dated response cannot certify a new stage.'};return earthPressureStoryReceipt(s,r.receipt,api);}
function observeRecords(s,api){for(const r of records(s)){if(!current(s,r.siteId,api))continue;const value=receiptOutcome(s,r,api),last=r.observations.at(-1);if(!last||last.status!==value.status){r.observations.push({time:now(s),...value});if(r.observations.length>8)r.observations.splice(1,1);}}}
export function earthPressureStoryTick(s,f={},dt=0,api={}) {
 const m=s.earthPressureStory;if(!m||s.ending||!(dt>0))return;observePromises(s,api);observeRecords(s,api);if(!deprecatedPathsEnabled(s))return;if(now(s)<m.nextAt)return;m.nextAt=Math.min(MAX,now(s)+30);
 const candidates=SCENES.filter(d=>!records(s).some(r=>r.sceneId===d.id)&&!m.arrivals.some(r=>r.sceneId===d.id)).map(d=>({d,q:availability(s,d,api)})).filter(x=>x.q.ready);
 candidates.sort((a,b)=>(b.d.turningPoint?1:0)-(a.d.turningPoint?1:0)||a.d.order-b.d.order||a.d.id.localeCompare(b.d.id));
 for(const {d,q}of candidates.slice(0,3-m.arrivals.length))m.arrivals.push({sceneId:d.id,siteId:d.siteId,arrivedAt:now(s),readAt:null,proofRefs:q.refs});
}
export function earthPressureStoryAction(s,action,p={},api={}) {
 if(typeof action!=='string'||!action.startsWith('earth-pressure-story-'))return null;const m=s.earthPressureStory;if(!m)return bad('This regional account is unavailable.');if(s.ending)return bad('This completed life and its dated decisions are read-only.');
 if(action==='earth-pressure-story-defer'){m.pending=null;return good('The decision remains unanswered. Resume time when ready.');}
 if(action==='earth-pressure-story-withdraw'){const row=m.commitments.find(r=>r.id===p.id&&r.status==='active');if(!row)return bad('Choose an active finite commitment.');if(!current(s,row.siteId,api))return bad('Restore current information before changing this commitment.');row.status='withdrawn';row.endedAt=now(s);row.reason='The remaining promise was explicitly withdrawn. Earlier costs, work and harm remain recorded.';observeRecords(s,api);return good(row.reason);}
 if(s.event||s.lifeStory?.pending||s.livingEarthStory?.pending)return bad('Answer or defer the other open encounter first.');
 if(action==='earth-pressure-story-open'){const d=scene(p.id),a=m.arrivals.find(a=>a.sceneId===p.id);if(!d||!a)return bad('Choose an arrived regional chapter.');if(m.pending)return bad('Answer or defer the open regional chapter first.');const q=availability(s,d,api);if(!q.ready)return bad(q.reason);a.readAt??=now(s);m.pending={sceneId:d.id,openedAt:now(s)};s.paused=true;return good();}
 if(action!=='earth-pressure-story-choice')return bad('Unknown regional decision.');
 const d=scene(m.pending?.sceneId),c=d?.choices.find(c=>c.id===p.id);if(!d||!c||records(s).some(r=>r.sceneId===d.id))return bad('Choose a response in the open regional chapter.');if(records(s).length>=36)return bad('The bounded regional account is full.');const readiness=availability(s,d,api);if(!readiness.ready)return bad(readiness.reason);
 const q=earthPressureStoryChoiceQuote(s,d,c,api).find(o=>o.id===p.option);if(!q)return bad('Choose the exact quoted target and amount.');if(q.reason)return bad(q.reason);if(q.confirmation&&p.confirm!==true)return bad(q.confirmation);
 const b=before(s,q,d),pending=m.pending;let result=good(),receipt;
 if(q.action){m.pending=null;try{result=api.command(s,q.action,q.payload)||bad('The native command returned no result.');}finally{m.pending=pending;}if(!result.ok)return result;}
 if(q.family==='commitment')receipt=addPromise(s,d,c,q);else receipt=bind(s,d,c,q,b,result);
 const row={sceneId:d.id,siteId:d.siteId,choiceId:c.id,time:now(s),proofRefs:readiness.refs,receipt,body:bodyFor(s,d),memories:memories(s,d,api),observations:[]};m.records.push(row);m.arrivals=m.arrivals.filter(a=>a.sceneId!==d.id);m.pending=null;observeRecords(s,api);return good(receipt?'The decision and the work it began are recorded.':'The action reported success, but its result could not be verified. No accomplishment has been recorded.');
}
const destructive=new Set(['feed','dominion-appropriate','dominion-consume','mobility-strip','molt','ark-mobilize','fleet-mobilize','strategic-withdrawal','life-hunger-swarm-convert','life-hunger-swarm-harvest','life-hunger-swarm-assimilate','life-hunger-swarm-breach','life-hunger-marine-harvest','life-hunger-marine-convert','life-incorporation-feed']);
export function earthPressureStoryHarvestFactor(s,site,api={}){const id=typeof site==='string'?site:site?.id;if(!controlled(s,id)||api.authorityReason?.(s,at(s,id)))return 1;return commitments(s).some(p=>p.kind==='stop'&&p.siteId===id&&p.status==='active')?0:1;}
export function earthPressureStoryGuard(s,action,p={},api={}){const id=p.siteId||p.sourceId||s.selectedSite;if(earthPressureStoryHarvestFactor(s,id,api)!==0)return '';return destructive.has(action)||action==='life-planet-policy'&&p.policy==='strip'||action==='life-hunger-domain-start'&&['harvest','convert'].includes(p.mode)?'The finite regional stop prevents harvesting or destructive work here until its review or explicit withdrawal.':'';}
function correspondence(s,d){const c=campaign(d.campaignId),v=earthObserverWhereabouts(s,c.speakerId),name=LIVING_EARTH_CHARACTERS.find(p=>p.id===c.speakerId)?.name||'The correspondent';return v.status==='corresponding'?`Correspondence from ${name} at ${earthSiteName(v.siteId,s)}. This does not place them at the worksite or give them its authority.`:'Regional papers; no current named reply.';}
export function earthPressureStoryView(s,api={}) {
 const m=s.earthPressureStory;if(!m)return {visible:false,campaigns:[],arrivals:[],pending:null,records:[],commitments:[]};
 const visibleRows=records(s).filter(r=>known(s,r.siteId)),d=scene(m.pending?.sceneId),canRead=d&&current(s,d.siteId,api);
 return {visible:!!(visibleRows.length||m.arrivals.length),readOnly:!!s.ending,recordingStartedAt:m.createdAt,
 campaigns:CAMPAIGNS.filter(c=>known(s,c.siteId)).map(c=>({...c,siteName:earthSiteName(c.siteId,s),stage:visibleRows.filter(r=>scene(r.sceneId)?.campaignId===c.id).length,total:12})),
 arrivals:(deprecatedPathsEnabled(s)?m.arrivals:[]).filter(a=>current(s,a.siteId,api)).map(a=>({id:a.sceneId,title:scene(a.sceneId).title,campaignName:campaign(scene(a.sceneId).campaignId).name,siteId:a.siteId,siteName:earthSiteName(a.siteId,s),reason:s.ending?'This completed life is read-only.':availability(s,scene(a.sceneId),api).reason})),
 pending:canRead?{id:d.id,title:d.title,campaignName:campaign(d.campaignId).name,siteId:d.siteId,siteName:earthSiteName(d.siteId,s),body:bodyFor(s,d),correspondence:correspondence(s,d),memory:memoryText(memories(s,d,api)),choices:d.choices.map(c=>({id:c.id,label:c.label,description:c.description,options:earthPressureStoryChoiceQuote(s,d,c,api).map(o=>({id:o.id,label:o.label,cost:o.cost,partnerCost:o.partnerCost,reason:o.reason,action:o.action,payload:o.payload,duration:o.duration||0,upkeep:o.upkeep||0,committed:n(o.committed),confirmation:o.confirmation||''}))}))}:null,
 records:visibleRows.map(r=>({id:r.sceneId,sceneId:r.sceneId,title:scene(r.sceneId).title,siteId:r.siteId,siteName:earthSiteName(r.siteId,s),time:r.time,choice:scene(r.sceneId).choices.find(c=>c.id===r.choiceId).label,body:r.body,memory:memoryText(r.memories),outcome:current(s,r.siteId,api)?r.observations.at(-1)?.summary||'':'The current outcome has not reached you. The dated decision and last received observations remain below.',status:current(s,r.siteId,api)?r.observations.at(-1)?.status||'unverified':'unreceived',observations:r.observations.map(o=>({...o}))})),
 commitments:commitments(s).filter(p=>known(s,p.siteId)).map(p=>({id:p.id,siteId:p.siteId,siteName:earthSiteName(p.siteId,s),label:p.kind==='care'?'Two minutes of supplied habitat care':'Two-minute local harvest stop',status:current(s,p.siteId,api)?p.status:'unreceived',reason:current(s,p.siteId,api)?p.reason:'Current operating evidence has not reached you.',paid:current(s,p.siteId,api)?p.paid:null,requiredPaid:p.requiredPaid,reviewAt:p.reviewAt,duration:p.duration,upkeep:p.kind==='care'?LIVING_PLANET_TERMS.careUpkeep:0,withdrawCost:0,withdrawReason:s.ending?'This completed life is read-only.':!current(s,p.siteId,api)?'Restore current information before changing this commitment.':p.status!=='active'?'The bounded commitment has ended.':'',withdrawConfirmation:''}))};
}
export function earthPressureStoryHistory(s){return records(s).filter(r=>known(s,r.siteId)).map(r=>`${earthSiteName(r.siteId,s)}: ${scene(r.sceneId)?.title}. ${r.observations.at(-1)?.summary||'No native outcome verified.'}`);}

/** Strict shape and source checks. Missing legacy state starts now, with no
 * completed chapter, promise, named survivor or retroactive cooperation. */
export function restoreEarthPressureStory(raw,s={},legacy=false){
 if(legacy||raw===undefined)return createEarthPressureStory(s);
 const fail=()=>{throw new Error('Regional pressure campaign memory is malformed.');},shape=(v,ks)=>{if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).length!==ks.length||ks.some(k=>!Object.hasOwn(v,k)))fail();},num=(v,max=MAX)=>{if(!Number.isFinite(v)||v<0||v>max)fail();},str=(v,max=1000)=>{if(typeof v!=='string'||v.length>max)fail();},arr=(v,max)=>{if(!Array.isArray(v)||v.length>max)fail();},time=v=>num(v,now(s));
 shape(raw,['version','createdAt','nextAt','pending','arrivals','records','commitments']);if(raw.version!==1)fail();time(raw.createdAt);num(raw.nextAt,Math.min(MAX,now(s)+30));arr(raw.records,36);arr(raw.arrivals,3);arr(raw.commitments,36);
 const refs=xs=>{arr(xs,16);for(const x of xs){shape(x,['kind','id','siteId','at','amount','status']);str(x.kind,80);str(x.id,300);str(x.status,80);if(!['observed','fulfilled','failed','active','suspended','ended','lost','probation','cooperating','closed','breached','preparing','ready','committed','completed','interrupted','archived-completed','archived-interrupted','moving','fighting','holding','won','withdrawn','defeated','cancelled','consumed','destroyed','conversion-death','converted-living','blocked'].includes(x.status)||!at(s,x.siteId))fail();time(x.at);num(x.amount);if(!sourceValid(s,x,raw))fail();}},ids=new Set(),ps=new Map();
 for(const p of raw.commitments){shape(p,['id','sceneId','choiceId','siteId','kind','createdAt','reviewAt','duration','setupPaid','status','endedAt','reason','baselinePaid','baselineSeconds','baselineHarvest','nativeStartedAt','requiredPaid','paid','afterReceipt']);const d=scene(p.sceneId),c=d?.choices.find(c=>c.id===p.choiceId);if(!d||!c||!['care','stop'].includes(c.semantic)||p.kind!==c.semantic||p.siteId!==d.siteId||p.id!==`${d.id}:${c.id}`||ps.has(p.id)||!['active','fulfilled','failed','withdrawn'].includes(p.status))fail();time(p.createdAt);if(p.createdAt<raw.createdAt||p.duration!==120||p.reviewAt!==p.createdAt+120||p.requiredPaid!==(p.kind==='care'?2.4:0)||![0,30].includes(p.setupPaid)||p.kind==='stop'&&p.setupPaid!==0)fail();for(const k of ['baselinePaid','baselineSeconds','baselineHarvest','paid','setupPaid','afterReceipt'])num(p[k]);if(!Number.isSafeInteger(p.afterReceipt)||p.afterReceipt>(s.lifeAccount?.receipts||[]).length)fail();if(p.nativeStartedAt!==null)time(p.nativeStartedAt);str(p.reason,2000);if(p.status==='active'){if(p.endedAt!==null||p.reason)fail();}else{time(p.endedAt);if(p.endedAt<p.createdAt||!p.reason||p.status==='fulfilled'&&p.endedAt<p.reviewAt)fail();}if(p.kind==='care'){const care=s.livingPlanet?.regions?.[p.siteId]?.care;if(!care||p.nativeStartedAt===null||p.baselinePaid+p.paid>care.upkeepPaid+EPS||p.status==='fulfilled'&&p.paid+EPS<p.requiredPaid)fail();}else if(p.nativeStartedAt!==null||p.paid||p.baselinePaid||p.baselineSeconds)fail();ps.set(p.id,p);}
 let last=raw.createdAt;
 for(const r of raw.records){shape(r,['sceneId','siteId','choiceId','time','proofRefs','receipt','body','memories','observations']);const d=scene(r.sceneId),c=d?.choices.find(c=>c.id===r.choiceId);if(!d||!c||ids.has(d.id)||r.siteId!==d.siteId||!at(s,r.siteId))fail();if(d.order>1&&!raw.records.some(p=>p.time<=r.time&&scene(p.sceneId)?.campaignId===d.campaignId&&scene(p.sceneId)?.order===d.order-1))fail();ids.add(d.id);time(r.time);if(r.time<last)fail();last=r.time;refs(r.proofRefs);if(!r.proofRefs.some(e=>e.siteId===r.siteId&&d.kinds.includes(e.kind)))fail();str(r.body,6000);arr(r.memories,4);for(const p of r.memories){shape(p,['sceneId','choiceId','time','status']);const prior=raw.records.find(x=>x.sceneId===p.sceneId);if(!prior||prior.time>r.time||prior.choiceId!==p.choiceId||prior.time!==p.time)fail();str(p.status,30);}
  arr(r.observations,8);let observed=r.time;for(const o of r.observations){shape(o,['time','status','summary']);time(o.time);if(o.time<observed||!['waiting','fulfilled','failed','interrupted','unverified','observed','withdrawn'].includes(o.status))fail();observed=o.time;str(o.summary,2500);}
  if(r.receipt){const e=r.receipt;shape(e,['family','id','siteId','kind','startedAt','paid','baseline','target','index',...(e.family==='passengers'?['destinationId','manifest']:[])]);str(e.id,300);str(e.kind,100);if(e.siteId!==r.siteId||e.startedAt!==r.time||!['record','commitment','food','safeguard','cooperation','politics',...Object.keys(families)].includes(e.family))fail();for(const k of ['paid','baseline','target','index'])num(e[k]);if(e.family==='record'&&(c.semantic!=='record'||e.id!==d.id||e.paid))fail();if(e.family==='commitment'){const p=ps.get(e.id);if(!p||p.sceneId!==d.id||p.choiceId!==c.id||p.createdAt!==r.time||p.baselinePaid!==e.baseline||p.requiredPaid!==e.target||e.paid!==p.setupPaid)fail();}if(e.family==='food'){const store=s.livingPlanet?.settlements?.[e.siteId];if(c.semantic!=='food'||![60,180,360].includes(e.target)||e.paid||!store||store.provisionFunded+EPS<e.index+e.target)fail();const h=(s.livingPlanet.history||[]).find(h=>h.id===e.id);if(h&&(h.siteId!==e.siteId||h.kind!=='provision'||h.at!==e.startedAt||h.amount!==e.target))fail();}if(['safeguard','cooperation'].includes(e.family)){const j=(s.humanAgendas?.contracts||[]).find(j=>j.id===e.id);if(c.semantic!==(e.family==='cooperation'?'cooperate':'safeguard')||!j||j.siteId!==e.siteId||e.family==='safeguard'&&(j.openedAt!==e.startedAt||j.playerPaid!==e.paid)||e.target!==j.requiredSeconds||e.family==='cooperation'&&(j.cooperationAt!==e.startedAt||e.paid!==0))fail();}if(e.family==='politics'){const response=(s.earthPolitics?.responses||[]).find(x=>x.id===e.id),demand=(s.earthPolitics?.demands||[]).find(x=>x.id===response?.demandId),plan=(s.humanAgendas?.plans||[]).find(x=>x.id===response?.nativePlanId);if(c.semantic!=='politics'||!response||demand?.siteId!==e.siteId||response.createdAt!==e.startedAt||e.paid!==0||plan&&e.target!==plan.cost)fail();}if(Object.hasOwn(families,e.family)){const allowed={'fund-service':['service'],'fund-regional-work':['regional'],'fund-defense':['defense','institution'],'fund-evacuation':['resident','institution','passengers']};if(c.semantic!=='native'||!allowed[c.actionSemantic]?.includes(e.family)||c.filterFamily&&c.filterFamily!==e.family)fail();const j=families[e.family](s).find(j=>j.id===e.id);if(!j)fail();if(j){if((j.siteId||j.sourceId||j.targetId)!==e.siteId&&j.targetId!==e.siteId)fail();const started=j.startedAt??j.time;if(started!==e.startedAt)fail();if(e.family==='service'&&(j.cost!==e.paid||j.kind!==c.nativeBinding?.kind||e.kind!==j.kind)||e.family==='regional'&&(j.paid.player!==e.paid||j.kind!==c.nativeBinding?.kind||e.kind!==j.kind)||e.family==='institution'&&(j.paid.player!==e.paid||e.kind!==j.kind||e.target!==j.plannedPopulation)||e.family==='resident'&&(j.playerPaid!==e.paid||e.target!==j.planned)||e.family==='defense'&&(j.actorId!=='player'||j.kind!=='defend'||e.kind!=='defend'||j.initialSupport!==e.target||e.paid!==0))fail();}}if(e.family==='passengers'){if(!at(s,e.destinationId))fail();arr(e.manifest,512);for(const c of e.manifest){str(c.id,300);num(c.count);if(!at(s,c.originId)||!Number.isSafeInteger(c.count)||c.count<=0)fail();}}}
 }
 for(const p of ps.values())if(!raw.records.some(r=>r.sceneId===p.sceneId&&r.receipt?.id===p.id))fail();
 for(const a of raw.arrivals){shape(a,['sceneId','siteId','arrivedAt','readAt','proofRefs']);const d=scene(a.sceneId);if(!d||a.siteId!==d.siteId||ids.has(d.id))fail();ids.add(d.id);time(a.arrivedAt);if(a.arrivedAt<raw.createdAt)fail();if(a.readAt!==null){time(a.readAt);if(a.readAt<a.arrivedAt)fail();}refs(a.proofRefs);}
 if(raw.pending!==null){shape(raw.pending,['sceneId','openedAt']);time(raw.pending.openedAt);const a=raw.arrivals.find(a=>a.sceneId===raw.pending.sceneId);if(!a||a.readAt===null||raw.pending.openedAt<a.readAt)fail();}
 return structuredClone(raw);
}
export function validateEarthPressureStory(raw,s={},legacy=false){restoreEarthPressureStory(raw,s,legacy);return true;}
