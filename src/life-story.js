import {deprecatedPathsEnabled} from './deprecated-paths.js';
import {currentContactName,contactUnavailableReason} from './narrative-cohesion.js';
import { REGIONAL_PROJECTS, regionalProjectReason } from './regional-development.js';
import { INSTITUTION_PROJECTS } from './institutions.js';
import { LIFE_STORY_THREADS, LIFE_STORY_SCENES, at, home, central, daughter, living } from './life-story-content.js';
import { createStoryRhythm, observeStoryRhythm, storyRhythmView, restoreStoryRhythm } from './life-story-rhythm.js';
import { HUNGER_STRATEGIES, HUNGER_GOVERNMENTS } from './hunger-sovereignty-content.js';

export { LIFE_STORY_THREADS, LIFE_STORY_SCENES } from './life-story-content.js';
export const LIFE_STORY_VERSION = 2;
export const LIFE_STORY_CADENCE = 90;
const MAX = 1e12;
const good = (message='') => ({ok:true,message});
const bad = message => ({ok:false,message});
const definition = id => LIFE_STORY_THREADS.find(x=>x.id===id);
const scene = t => definition(t.id)?.scenes[t.stage];
const num = n => Math.floor(n||0).toLocaleString('en-US');
const blank = id => ({id,stage:0,status:'unmet',siteId:null,actorId:null,otherId:null,partnerId:null,evidenceId:null,branch:null,startedAt:0,changedAt:0,nextAt:0,baseline:null,receipt:null});
export function createLifeStory() { return {version:LIFE_STORY_VERSION,nextAt:LIFE_STORY_CADENCE,pending:null,reader:null,arrivals:[],rhythm:createStoryRhythm(),threads:LIFE_STORY_THREADS.map(x=>blank(x.id)),records:[],scars:[],supports:[]}; }
const state = s => s.lifeStory || (s.lifeStory=createLifeStory());
const text = (value,s,t) => typeof value==='function'?value(s,t):value;
const base = (s,t) => ({health:at(s,t.siteId)?.health || 0,infrastructure:s.regionalDevelopment?.regions?.[t.siteId]?.infrastructure ?? 1,ecology:s.regionalDevelopment?.regions?.[t.siteId]?.ecology ?? 1,population:at(s,t.siteId)?.population || 0,spent:s.stats?.spent || 0});
const actorExists = (s,id) => id===null || ['ilya','sora','mara','sibling','mother','cities','directorate','combine','renewal'].includes(id) || !!daughter(s,id);
const allProjects = s => [
 ...(s.projects||[]).map(p=>({family:'core',id:p.id,p})),
 ...(s.regionalDevelopment?.projects||[]).map(p=>({family:'regional',id:p.id,p})),
 ...(s.institutions?.projects||[]).map(p=>({family:'institution',id:p.id,p})),
 ...(s.governance?.agreements||[]).map(p=>({family:'agreement',id:p.id,p})),
 ...(s.lineage?.negotiation?[{family:'mother',id:'negotiation',p:s.lineage.negotiation}]:[]),
 ...(s.hungerSovereignty?.pending?[{family:'policy',id:`policy-${s.hungerSovereignty.pending.id}`,p:{...s.hungerSovereignty.pending,siteId:s.hungerSovereignty.pending.sourceId,target:s.hungerSovereignty.pending.to}}]:[]),
];
const policyJob=(st,id)=>[...(st?.history||[]),...(st?.pending?[st.pending]:[])].find(j=>`policy-${j.id}`===id);
const policyDefinition=r=>(r.action==='life-hunger-policy-strategy'?HUNGER_STRATEGIES:HUNGER_GOVERNMENTS)[r.target];
function unavailable(s,t) {
 if(['ilya','sora'].includes(t.actorId)&&!currentContactName(s))return contactUnavailableReason(s);
 if(t.actorId==='ilya'&&s.flags?.visitorLost)return 'Ilya did not return. Her earlier words remain hers; Sora cannot take over an unfinished conversation in her name.';
 if(t.actorId==='sora'&&!s.flags?.visitorLost)return 'This history has no basis for a new reply from Sora.';
 const d=t.actorId?.startsWith('daughter-')?daughter(s,t.actorId):null;
 if(d?.status==='lost')return `${d.name} no longer has a living autonomous body. The account can retain her decisions; it cannot invent another answer from her.`;
 if(d?.status==='integrated'&&definition(t.id).category!=='relationship')return `${d.name} has returned to shared command. The former autonomous negotiation cannot be continued as though her old rights still existed.`;
 if(t.actorId==='sibling'&&!s.sibling?.fused&&!(s.sibling?.holdings||[]).some(id=>at(s,id)?.owner==='sibling'&&!at(s,id)?.ruined)&&!(s.fleet?.vessels||[]).some(v=>v.ownerId==='sibling'&&v.body?.built))return 'Bracken has no surviving recorded body or vessel. The old correspondence remains; no new living reply is invented.';
 if(['body-recovery','works-recovery'].includes(t.id)&&(!at(s,t.siteId)?.owned||at(s,t.siteId)?.ruined))return `The named body at ${at(s,t.siteId)?.name || t.siteId} is no longer under your living command. No repair has been performed by this account.`;
 return '';
}
const ACK_REGIONAL='life-story-acknowledge-regional';
function existingRegional(s,cmd) {
 // Reconstruction is deliberately repeatable after new damage, not a duplicate.
 if(cmd.payload.id==='reconstruct')return null;
 const site=at(s,cmd.payload.siteId);
 if(!central(s,site))return null;
 return (s.regionalDevelopment?.projects||[]).find(p=>p.kind===cmd.payload.id&&p.siteId===site.id&&p.partnerId===site.owner&&['building','active','suspended'].includes(p.status)&&p.paid?.player>0&&!p.paid.playerRefund&&!p.paid.institutionRefund)||null;
}
function sceneChoices(s,t,sc=scene(t)) {
 return (sc?.choices(s,t)||[]).map(c=>{
  if(c.command?.action!=='regional-development-start')return c;
  // Historical funding stays funding even when its project now exists.
  if(t.historical&&t.recordedCommand!==ACK_REGIONAL)return c;
  const p=existingRegional(s,c.command);
  if(!p&&!(t.historical&&t.recordedCommand===ACK_REGIONAL))return c;
  return {...c,id:`${c.id}-existing`,label:`Acknowledge existing work: ${REGIONAL_PROJECTS.find(d=>d.id===c.command.payload.id)?.name||'regional work'}`,
   description:`Use the exact existing local funding receipt. ${p?`It is ${p.status}. `:''}No new capital, payment, completion or consent is created; construction and continuing service remain subject to their actual conditions.`,
   command:{action:ACK_REGIONAL,payload:{...c.command.payload,projectId:p?.id||null}},
   outcome:'The existing local undertaking is linked to this account without another payment. Its actual construction and service state still determine the callback.'};
 });
}
function choices(s,t) {
 if(unavailable(s,t))return [{id:'archive',label:'Keep the unfinished history without inventing a reply',description:'Close this correspondence as interrupted. No person, body, permission or material is restored.',command:null,outcome:'The history remains unfinished. The absent participant does not speak through a replacement.',archive:true}];
 return sceneChoices(s,t);
}
function receiptFor(s,before,choice,t,paid) {
 if(!choice.command)return null;
 const cmd=choice.command;
 if(cmd.action===ACK_REGIONAL)return {action:ACK_REGIONAL,paid:0,family:'regional',id:cmd.payload.projectId,siteId:cmd.payload.siteId,target:cmd.payload.id,initialCount:0,startedAt:s.elapsed};
 const old=new Set(before.projects.map(x=>`${x.family}:${x.id}`));
 let created=allProjects(s).find(x=>!old.has(`${x.family}:${x.id}`));
 if(cmd.action.startsWith('agreement-'))created=allProjects(s).find(x=>x.family==='agreement'&&x.id===cmd.payload.id);
 const siteId=created?.p.siteId||created?.p.project?.siteId||cmd.payload.siteId||home(s)?.id||t.siteId;
 return {action:cmd.action,paid,family:created?.family||'instant',id:created?.id||null,siteId:at(s,siteId)?siteId:t.siteId,target:created?.p.target||created?.p.kind||cmd.payload.id||null,
  initialCount:cmd.action==='build'?(before.organs[`${siteId}:${cmd.payload.id}`]||0):0,startedAt:s.elapsed};
}
/** Callback status is observed, never awarded. This function is read-only. */
function receiptStatus(s,t) {
 const r=t.receipt;if(!r)return {status:'none',summary:'No material command has been executed in this stage.'};
 const row=allProjects(s).find(x=>x.family===r.family&&x.id===r.id)?.p;
 const paid=r.action===ACK_REGIONAL?`This account acknowledges the exact existing local receipt${row?` for ${num(row.paid.player)} player and ${num(row.paid.institution)} civic biomass`:''}; no additional payment was made.`:`${num(r.paid)} player biomass was actually committed by ${r.action.replaceAll('-',' ')}.`;
 if(r.family==='instant')return {status:'completed',summary:`${paid} The command changed the current reserve, policy, delivery or rights recorded by its ordinary system.`};
 if(r.family==='policy') {
  const job=policyJob(s.hungerSovereignty,r.id),name=policyDefinition(r)?.name||'named policy';
  if(!job)return {status:'failed',summary:`${num(r.paid)} biomass was committed to ${name}, but its exact transition receipt is no longer retained. No completed transition is certified.`};
  if(!job.outcome)return {status:'waiting',summary:`${num(r.paid)} biomass was committed to ${name} at ${at(s,r.siteId)?.name||r.siteId}. The transition is still under way (${num(job.progress)}/${num(job.duration)} supplied seconds); the prior policy remains in force.`};
  if(job.outcome!=='completed')return {status:'failed',summary:`The funded ${name} transition was ${job.outcome}; ${num(job.refunded)} of its ${num(r.paid)} biomass was refunded. It did not adopt that policy.`};
  const current=s.hungerSovereignty?.[job.kind],currentName=(job.kind==='strategy'?HUNGER_STRATEGIES:HUNGER_GOVERNMENTS)[current]?.name;
  return {status:'completed',summary:`The exact funded ${name} transition completed. ${current===job.to?'That policy is still current.':`The current policy is now ${currentName||'uncommitted'}.`} This receipt creates no completed service or change of ownership.`};
 }
 if(r.family==='agreement') {
  if(!row)return {status:'failed',summary:`${paid} The named agreement is no longer retained. No completed service can be certified.`};
  if(r.action==='agreement-terminate')return {status:row.status==='terminated'?'completed':'waiting',summary:`${paid} Agreement ${r.id} is ${row.status}; its prior rights and refund settlement remain in the ordinary ledger.`};
  if(row.status==='breached'||row.status==='terminated')return {status:'failed',summary:`${paid} Agreement ${r.id} is ${row.status}. ${row.breach||'Its services are no longer available.'}`};
  if(row.project&&!row.asset)return {status:'waiting',summary:`${paid} The shared ${row.project.kind} is still under construction (${num(row.project.progress)}/${num(row.project.duration)} seconds).`};
  if(row.asset?.lost)return {status:'failed',summary:`${paid} The shared asset was lost. Its former funding does not make it available now.`};
  return {status:'completed',summary:`${paid} Agreement ${r.id} is ${row.status}${row.asset?`; its actual ${row.asset.kind} asset is present`:''}. Continuing service and consent still apply.`};
 }
 if(r.family==='regional'||r.family==='institution') {
  const name=(r.family==='regional'?REGIONAL_PROJECTS:INSTITUTION_PROJECTS).find(d=>d.id===row?.kind)?.name || 'regional work';
  if(!row)return {status:'failed',summary:`${paid} The named work is no longer retained; no completed replacement is certified.`};
  if(['destroyed','disrupted','cancelled','abandoned'].includes(row.status))return {status:'failed',summary:`${paid} The funded ${name} at ${at(s,row.siteId)?.name||row.siteId} was ${row.status}. ${row.reason||''}`};
  if(r.action===ACK_REGIONAL&&regionalProjectReason(s,row))return {status:'waiting',summary:`${paid} The funded ${name} cannot currently provide its promised service: ${regionalProjectReason(s,row)} No new consent is implied.`};
  if(row.status==='active'||row.status==='completed')return {status:'completed',summary:`${paid} The funded ${name} at ${at(s,row.siteId)?.name||row.siteId} is ${row.status}. ${row.movedPopulation?`${num(row.movedPopulation)} people actually moved through this project. `:''}The region and service remain playable under their real owners.`};
  return {status:'waiting',summary:`${paid} The ${name} is ${row.status}: ${row.reason||`${num(row.progress)}/${num(row.duration)} seconds of work`}.`};
 }
 if(r.family==='mother') {
  if(row&&row.startedAt===r.startedAt)return {status:'waiting',summary:`${paid} The lineage negotiation remains under way.`};
  const compact=s.lineage?.compact;
  return compact&&compact.ratifiedAt>=r.startedAt?{status:'completed',summary:`${paid} The ${compact.kind} compact was actually ratified and is now ${compact.status}. Its clause remains an ongoing obligation.`}:{status:'failed',summary:`${paid} The negotiation ended without a recorded ratified successor. No autonomy or belonging is invented.`};
 }
 if(row)return {status:'waiting',summary:`${paid} ${row.name||row.kind} is still under construction (${num(row.progress)}/${num(row.duration)} seconds). ${row.blockedReason||''}`};
 const target=at(s,r.siteId);
 if(r.action==='build') {
  if(!target?.owned||target.ruined)return {status:'failed',summary:`${paid} The named body was lost before a surviving completed ${r.target} could be certified.`};
  if((target.organs?.[r.target]||0)<=r.initialCount)return {status:'failed',summary:`${paid} The construction is no longer pending and no additional ${r.target} survives at its source. It is not counted as completed.`};
  if(t.id==='body-recovery'&&target.health<=t.baseline.health+.0001)return {status:'waiting',summary:`${paid} The ${r.target} is installed, but actual health has not improved beyond the recorded ${Math.round(t.baseline.health*100)}%. Restore local maintenance and material for real healing.`};
  return {status:'completed',summary:`${paid} An additional ${r.target} is actually installed at ${target.name}; current health is ${Math.round(target.health*100)}%.`};
 }
 if(r.action==='treaty')return {status:s.campaign.factions[r.target]?.treaty?'completed':'failed',summary:`${paid} The named institution ${s.campaign.factions[r.target]?.treaty?'has an actual access treaty':'does not have a completed access treaty'}.`};
 if(r.action==='sibling-pact'||r.action==='sibling-fuse') {const complete=r.action==='sibling-pact'?s.sibling?.pact:s.sibling?.fused;return {status:complete?'completed':'failed',summary:`${paid} The sibling ${r.action==='sibling-pact'?'pact':'fusion'} ${complete?'actually completed':'did not produce its intended result'}.`};}
 return {status:'failed',summary:`${paid} The funded work is no longer pending; its intended result cannot be certified by this account.`};
}
const arrival = (s,t) => s.lifeStory.arrivals.find(x=>x.sceneId===scene(t)?.id);
function readiness(s,t,manual=false) {
 if(['complete','closed'].includes(t.status))return {ready:false,reason:'This thread has reached its recorded conclusion.'};
 const def=definition(t.id),current=scene(t);
 if(t.status==='unmet')return {ready:s.campaign.act>=current.minAct&&!!def.bind(s),reason:'Its people, places or actual problem have not yet entered this life.'};
 if(unavailable(s,t))return {ready:true,reason:''};
 if(s.campaign.act<current.minAct)return {ready:false,reason:`The next encounter belongs to Act ${current.minAct}.`};
 if(s.elapsed<t.nextAt&&!(manual&&arrival(s,t)))return {ready:false,reason:`The next reply can arrive in ${Math.ceil(t.nextAt-s.elapsed)} seconds.`};
 const r=receiptStatus(s,t);
 if(r.status==='waiting')return {ready:false,reason:r.summary};
 return {ready:true,reason:''};
}
function bind(s,t) {
 if(t.status!=='unmet')return true;
 const ctx=definition(t.id).bind(s);if(!ctx||!at(s,ctx.siteId))return false;
 Object.assign(t,ctx,{status:'open',startedAt:s.elapsed,changedAt:s.elapsed,nextAt:s.elapsed});t.baseline=base(s,t);return true;
}
function arrive(s,t) {
 if(!bind(s,t))return null;
 let row=arrival(s,t);
 if(!row){row={sceneId:scene(t).id,threadId:t.id,stage:t.stage,time:s.elapsed,readAt:null};s.lifeStory.arrivals.push(row);}
 return row;
}
function decision(s,t) {const options=choices(s,t);return options.length>1||options.some(c=>c.command);}
function urgency(s,t,f={}) {
 const site=at(s,t.siteId),rate=f.siteRates?.[t.siteId];
 // Damage alone is not a timed emergency. Only the live maintenance forecast
 // provides a survival estimate, and only at a still-commanded living body.
 if(t.id==='body-recovery'&&central(s,site)&&rate?.maintenanceDeficit>0&&Number.isFinite(rate.survivalWindow)&&rate.survivalWindow<=90)
  return {tier:'emergency',deadlineAt:s.elapsed+Math.max(0,rate.survivalWindow),deadlineText:`Current maintenance predicts about ${Math.ceil(Math.max(0,rate.survivalWindow))} seconds before this body fails if nothing changes. This is a physical estimate, not a reply deadline.`};
 return {tier:decision(s,t)?'decision':'correspondence',deadlineAt:null,deadlineText:decision(s,t)?'No reply deadline. Resources, participants and consent are checked again when you decide.':'Read at leisure. No deadline or automatic answer.'};
}
function open(s,t,mode='manual') {
 if(!readiness(s,t,true).ready)return bad(readiness(s,t,true).reason);
 const row=arrive(s,t);if(!row)return bad('This encounter needs its actual person, place or disruption.');
 row.readAt??=s.elapsed;s.lifeStory.reader=null;
 s.lifeStory.pending={id:`life-story-${scene(t).id}`,threadId:t.id,stage:t.stage,openedAt:s.elapsed,mode};s.paused=true;return good();
}
export function lifeStoryTick(s,f={},dt=0,api={}) {
 const story=s.lifeStory;if(!story||s.ending)return;
 observeStoryRhythm(s);
 if(s.event||story.pending)return;
 const candidates=story.threads.filter(t=>(deprecatedPathsEnabled(s)||t.id==='body-recovery')&&readiness(s,t).ready).sort((a,b)=>a.nextAt-b.nextAt||a.changedAt-b.changedAt||definition(b.id).priority-definition(a.id).priority||LIFE_STORY_THREADS.findIndex(t=>t.id===a.id)-LIFE_STORY_THREADS.findIndex(t=>t.id===b.id));
 // Check genuine emergencies even during a quiet window or normal scan cooldown.
 const emergency=candidates.find(t=>{const ctx=t.status==='unmet'?{...t,...definition(t.id).bind(s)}:t;return urgency(s,ctx,f).tier==='emergency';});
 if(emergency){arrive(s,emergency);open(s,emergency,'emergency');return;}
 if(s.elapsed<story.nextAt||s.elapsed<story.rhythm.quietUntil)return;
 // Arrival binds real identities and places but answers nothing. There is no
 // per-letter toast, modal cascade or manufactured urgency.
 for(const t of candidates)arrive(s,t);
 story.nextAt=Math.min(MAX,s.elapsed+15);
}
function execute(s,cmd,api) {
 if(Object.hasOwn(cmd.payload,'siteId')&&!at(s,cmd.payload.siteId))return bad('No valid named source or alternative body is available for this plan.');
 if(!api.command)return bad('The ordinary command gateway is unavailable.');
 const pending=s.lifeStory.pending;s.lifeStory.pending=null;
 try{return api.command(s,cmd.action,cmd.payload)||bad('This ordinary command is unavailable.');}finally{s.lifeStory.pending=pending;}
}
function beforeCommand(s) {return {spent:s.stats?.spent||0,projects:allProjects(s),organs:Object.fromEntries(s.sites.flatMap(x=>Object.entries(x.organs||{}).map(([id,count])=>[`${x.id}:${id}`,count])))};}
function closePending(s,t,delay=LIFE_STORY_CADENCE) {s.lifeStory.pending=null;s.lifeStory.reader=null;s.lifeStory.nextAt=Math.min(MAX,s.elapsed+delay);t.nextAt=Math.min(MAX,s.elapsed+delay);}

/** Real specialized anatomy helps in two distinct situations per arrangement.
 * These are paid temporary maneuvers; none is mistaken for completed repair. */
export const LIFE_STORY_SUPPORTS=Object.freeze({
 'sun-fan':{threads:['body-recovery','shared-service'],name:'Open the daylight membranes',effect:'A real +6-energy window supports local maintenance or shared construction, at the cost of exposed defense.',cost:18},
 'deep-roots':{threads:['granary','works-recovery'],name:'Let the outer roots lie fallow',effect:'Actual feedstock regenerates faster while harvest falls. The temporary relief does not itself repair a regional canal.',cost:24},
 'exchange-mesh':{threads:['meridian','agreement-recovery'],name:'Prioritize the real arteries',effect:'More actual shared-route capacity can bring needed reserves through consenting connections; gathering and local growth slow.',cost:24},
 'living-sanctuary':{threads:['body-recovery','civic-cooperation'],name:'Put inhabited chambers first',effect:'A real local energy window supports existing residents and maintenance while growth and gathering slow.',cost:35},
 'fortress-ring':{threads:['works-recovery','land-dispute'],name:'Seal the outer gates',effect:'Actual local defense rises during threatened work; harvesting stops and construction slows. No permission is created.',cost:30},
 'reserve-vault':{threads:['body-recovery','works-recovery'],name:'Mend the surviving inner chambers',effect:'Pay for 15% actual local tissue repair if full maintenance is restored; extra support and slower growth remain for 75 seconds.',cost:40},
 'brood-foundry':{threads:['body-recovery','land-dispute'],name:'Quicken the paid replacement anatomy',effect:'Real organ and creature construction accelerates while energy supply drops and gathering halves. Previously committed capital is still required.',cost:28},
 'folded-caravan':{threads:['meridian','works-recovery'],name:'Prepare a departure season',effect:'Actual freight capacity and packing/installation speed increase. Paid relocation still needs a real route; defense and static growth weaken.',cost:35},
});
function supportOffers(s,t) {
 return (s.lifeBody?.layouts||[]).filter(row=>LIFE_STORY_SUPPORTS[row.specializationId]?.threads.includes(t.id)&&central(s,at(s,row.siteId))&&(row.siteId===t.siteId||at(s,t.siteId)?.neighbors.includes(row.siteId))).filter(row=>row.specializationId!=='fortress-ring'||(s.forces?.operations||[]).some(o=>o.actorId!=='player'&&['moving','fighting'].includes(o.status)&&o.targetId===row.siteId)).map(row=>({id:row.id,siteId:row.siteId,specializationId:row.specializationId,siteName:at(s,row.siteId).name,...LIFE_STORY_SUPPORTS[row.specializationId],disabledReason:row.maneuverUntil>s.elapsed?'This paid maneuver is already running.':at(s,row.siteId).biomass<LIFE_STORY_SUPPORTS[row.specializationId].cost?'The named local reserve cannot yet pay the maneuver.':''}));
}
export function lifeStoryAction(s,action,p={},api={}) {
 if(!action.startsWith('life-story-'))return null;
 const story=state(s);
 if(action==='life-story-close-reader'){story.reader=null;return good('The correspondence remains available.');}
 if(action==='life-story-read-passage'){const row=story.rhythm.passages.find(x=>x.id===p.id);if(!row)return bad('No such passage report is retained.');row.readAt??=s.elapsed;return good('The passage report remains in your correspondence.');}
 if(action==='life-story-defer') {const selected=story.pending||story.reader;const t=story.threads.find(x=>x.id===(selected?.threadId||p.id));if(!t||!arrival(s,t))return bad('No arrived encounter is waiting.');if(selected&&p.id&&p.id!==selected.threadId)return bad('Close the currently open correspondence first.');closePending(s,t,180);return good('The question stays open, with no answer or payment recorded. Return through Life at any time; resume time when ready.');}
 if(s.ending||s.event)return bad('Resolve the current campaign moment before opening this correspondence.');
 if(action==='life-story-read') {
  if(story.pending)return bad('Answer or defer the open decision first.');
  const t=story.threads.find(x=>x.id===p.id);if(!t)return bad('Unknown life-story thread.');
  const ready=readiness(s,t,true);if(!ready.ready)return bad(ready.reason);
  const row=arrive(s,t);if(!row)return bad('This correspondence needs its actual person and place.');row.readAt??=s.elapsed;
  story.reader={id:`life-story-${scene(t).id}`,threadId:t.id,stage:t.stage,openedAt:s.elapsed};return good('The correspondence is open in Life. Time keeps its existing setting.');
 }
 if(action==='life-story-open') {if(story.pending)return bad('Answer or defer the open encounter first.');const t=story.threads.find(x=>x.id===p.id);return t?open(s,t):bad('Unknown life-story thread.');}
 const pending=story.pending||story.reader,t=story.threads.find(x=>x.id===pending?.threadId);
 if(!pending||!t)return bad('This encounter is no longer awaiting an answer.');
 if(action==='life-story-support') {
  if(!story.pending)return bad('Open the decision before committing a paid maneuver.');
  const offer=supportOffers(s,t).find(x=>x.id===p.id);if(!offer)return bad('This installed specialization is not a located support for the open problem.');
  if(story.supports.length>=128)return bad('The supported maneuver-history capacity has been reached. Use the ordinary anatomy controls for further maneuvers.');
  const before=s.stats.spent,result=execute(s,{action:'life-body-maneuver',payload:{id:offer.id}},api);if(!result.ok)return result;
  story.supports.push({threadId:t.id,specializationId:offer.specializationId,siteId:offer.siteId,time:s.elapsed,paid:Math.max(0,s.stats.spent-before)});
  return good('The paid maneuver is active. It supports the real problem; it does not finish this undertaking. Defer this question if you need time to pass.');
 }
 if(action!=='life-story-choice')return bad('Unknown life-story instruction.');
 if(!story.pending&&decision(s,t))return bad('Open this decision before choosing. Reading never commits material, consent or a response.');
 const current=scene(t),choice=choices(s,t).find(c=>p.id===`${current.id}:${c.id}`);if(!choice)return bad('That answer does not belong to the open encounter.');
 const before=beforeCommand(s);let paid=0,receipt=null;
 if(choice.command) {const result=choice.command.action===ACK_REGIONAL?(existingRegional(s,{payload:choice.command.payload})?.id===choice.command.payload.projectId?good():bad('The exact local funded undertaking is no longer available for acknowledgement.')):execute(s,choice.command,api);if(!result.ok)return result;paid=Math.max(0,(s.stats.spent||0)-before.spent);receipt=receiptFor(s,before,choice,t,paid);}
 if(choice.branch)t.branch=choice.branch;
 if(choice.command)t.receipt=receipt;
 story.records.push({sceneId:current.id,threadId:t.id,stage:t.stage,choiceId:choice.id,time:s.elapsed,actorId:t.actorId,siteId:t.siteId,branch:t.branch,paid,command:choice.command?.action||null});
 const last=t.stage===definition(t.id).scenes.length-1;
 if(last||choice.archive) {
  const result=receiptStatus(s,t);t.status=choice.archive||result.status==='failed'?'closed':'complete';
  if(definition(t.id).category!=='relationship'&&t.receipt)story.scars.push({id:`life-story-scar-${t.id}`,threadId:t.id,siteId:t.siteId,evidenceId:t.evidenceId,time:s.elapsed,result:!choice.archive&&result.status==='completed'?'changed':'interrupted',paid:story.records.filter(r=>r.threadId===t.id).reduce((n,r)=>n+r.paid,0),baseline:{...t.baseline}});
 } else {t.stage++;t.status='open';}
 t.changedAt=s.elapsed;closePending(s,t);api.note?.(s,`${text(current.title,s,t)}: ${choice.label}. ${paid?`${num(paid)} biomass actually committed. `:''}${choice.outcome||''}`,'story');
 return good(choice.outcome||'The choice remains in the continuing account.');
}
function quote(s,t,c,api) {
 if(!c.command||c.command.action===ACK_REGIONAL)return '';
 if(Object.hasOwn(c.command.payload,'siteId')&&!at(s,c.command.payload.siteId))return 'No valid named source or alternative body is available for this plan.';
 if(!api.command)return 'The ordinary command gateway is unavailable.';
 // Bound to the currently displayed choices, never all thread cards.
 const copy=structuredClone(s);copy.lifeStory.pending=null;
 const result=api.command(copy,c.command.action,c.command.payload);
 return result?.ok?'':result?.message||'This ordinary command is unavailable.';
}
function recordView(s,r) {
 const t=s.lifeStory.threads.find(x=>x.id===r.threadId),d=definition(r.threadId),sc=d.scenes[r.stage],ctx={...t,siteId:r.siteId,actorId:r.actorId,branch:r.branch,stage:r.stage,historical:true,recordedCommand:r.command};
 const option=sceneChoices(s,ctx,sc).find(x=>x.id===r.choiceId);
 return {...r,title:text(sc.title,s,ctx),name:d.name,choice:option?.label||r.choiceId.replaceAll('-',' '),outcome:option?.outcome||(r.choiceId==='archive'?'The history closed without inventing a new living reply.':'The ordinary command and its payment remain recorded.'),siteName:at(s,r.siteId)?.name||r.siteId};
}
function sceneView(s,t,selection,api,f,modal=false) {
 if(!t)return null;const sc=scene(t),ctx={...t,receipt:t.receipt?{...t.receipt,...receiptStatus(s,t)}:null},hasDecision=decision(s,t);
 return {...selection,title:text(sc.title,s,ctx),body:unavailable(s,t)||text(sc.body,s,ctx),receipt:t.receipt?receiptStatus(s,t):null,name:definition(t.id).name,category:definition(t.id).category,kind:sc.presentation,siteId:t.siteId,siteName:at(s,t.siteId)?.name||t.siteId,hasDecision,...urgency(s,t,f),
  choices:modal||!hasDecision?choices(s,ctx).map(c=>({id:`${sc.id}:${c.id}`,label:c.label,description:c.description,disabledReason:quote(s,t,c,api),command:c.command?.action||null})):[],supports:modal?supportOffers(s,t):[]};
}
export function lifeStoryView(s,api={},f={}) {
 const story=s.lifeStory;if(!story)return null;
 const pending=sceneView(s,story.threads.find(t=>t.id===story.pending?.threadId),story.pending,api,f,true);
 const reader=sceneView(s,story.threads.find(t=>t.id===story.reader?.threadId),story.reader,api,f);
 const attention=story.arrivals.filter(row=>deprecatedPathsEnabled(s)||row.threadId==='body-recovery').flatMap(row=>{const t=story.threads.find(x=>x.id===row.threadId);if(!t||['complete','closed'].includes(t.status)||scene(t).id!==row.sceneId)return [];const sc=scene(t),ready=readiness(s,t,true);return [{...row,id:t.id,title:text(sc.title,s,t),name:definition(t.id).name,kind:sc.presentation,siteName:at(s,t.siteId)?.name||t.siteId,hasDecision:decision(s,t),...urgency(s,t,f),available:ready.ready&&!story.pending&&!s.event&&!s.ending,reason:ready.reason,deferredUntil:Math.max(0,t.nextAt>s.elapsed?t.nextAt:0),unread:row.readAt===null}];}).sort((a,b)=>({emergency:0,decision:1,correspondence:2})[a.tier]-({emergency:0,decision:1,correspondence:2})[b.tier]||a.time-b.time||LIFE_STORY_SCENES.findIndex(x=>x.id===a.sceneId)-LIFE_STORY_SCENES.findIndex(x=>x.id===b.sceneId));
 return {pending,reader,attention,rhythm:storyRhythmView(s),totalScenes:LIFE_STORY_SCENES.length,experienced:story.records.length,threads:story.threads.filter(row=>deprecatedPathsEnabled(s)||row.id==='body-recovery').map(row=>{const def=definition(row.id),r=readiness(s,row,true);return {id:row.id,name:def.name,category:def.category,stage:row.stage,status:row.status,experienced:story.records.filter(x=>x.threadId===row.id).length,total:def.scenes.length,siteId:row.siteId,siteName:at(s,row.siteId)?.name||'',actorName:daughter(s,row.actorId)?.name||'',available:r.ready&&!story.pending&&!s.event&&!s.ending,reason:r.reason,receipt:row.receipt?receiptStatus(s,row):null};}),records:story.records.map(r=>recordView(s,r)).reverse(),scars:story.scars.map(x=>({...x,siteName:at(s,x.siteId)?.name||x.siteId,description:text(definition(x.threadId).scar,s,story.threads.find(t=>t.id===x.threadId))})),supports:structuredClone(story.supports)};
}
export function lifeStoryEpilogue(s) {
 if(!s.lifeStory)return [];
 return s.lifeStory.threads.filter(t=>s.lifeStory.records.some(r=>r.threadId===t.id)).map(t=>`${definition(t.id).name}: ${s.lifeStory.records.filter(r=>r.threadId===t.id).length} actual encounters at ${at(s,t.siteId)?.name||t.siteId}; ${t.status==='complete'?'the correspondence reached its callback':t.status==='closed'?'the history retains an interruption':'the next answer remains unfinished'}.${t.receipt?` ${receiptStatus(s,t).summary}`:''}`).concat(s.lifeStory.scars.map(x=>text(definition(x.threadId).scar,s,s.lifeStory.threads.find(t=>t.id===x.threadId))));
}

/** Imported prose is never used. Strict native state keeps canonical definitions,
 * monotonic encounters and stable actor/place bindings. Legacy saves get no scenes. */
export function restoreLifeStory(raw,s,legacy=false,policyState=s.hungerSovereignty) {
 const fail=()=>{throw new Error('Invalid continuing-life story memory.');};
 const plain=x=>!!x&&typeof x==='object'&&!Array.isArray(x)&&[Object.prototype,null].includes(Object.getPrototypeOf(x));
 const exact=(x,keys)=>{if(!plain(x)||Object.keys(x).length!==keys.length||keys.some(k=>!Object.hasOwn(x,k)))fail();};
 const number=(x,min=0,max=MAX)=>{if(typeof x!=='number'||!Number.isFinite(x)||x<min||x>max)fail();return x;};
 const integer=(x,min,max)=>{number(x,min,max);if(!Number.isInteger(x))fail();return x;};
 const optional=(x,check)=>x===null||check(x);
 const validSite=id=>typeof id==='string'&&!!at(s,id);
 const short=x=>typeof x==='string'&&x.length<=160&&/^[a-zA-Z0-9_:-]+$/.test(x);
 const time=x=>number(x,0,s.elapsed);
 const baseline=x=>{exact(x,['health','infrastructure','ecology','population','spent']);number(x.health,0,1);number(x.infrastructure,0,1);number(x.ecology,0,1);number(x.population,0,1e10);number(x.spent);};
 if(legacy&&(raw===undefined||raw===null)){const fresh=createLifeStory();fresh.nextAt=s.elapsed+LIFE_STORY_CADENCE;return fresh;}
 if(raw?.version===1) {
  exact(raw,['version','nextAt','pending','threads','records','scars','supports']);
  // Upgrade actual answered scenes and the exact unanswered modal, without
  // claiming that any other newly available letter was opened or answered.
  const prior=structuredClone(raw);if(!Array.isArray(prior.records)||!Array.isArray(prior.threads))fail();
  const arrivals=prior.records.map(r=>({sceneId:r.sceneId,threadId:r.threadId,stage:r.stage,time:r.time,readAt:r.time}));
  if(prior.pending!==null){exact(prior.pending,['id','threadId','stage','openedAt']);const t=prior.threads.find(x=>x.id===prior.pending.threadId),sc=t&&definition(t.id)?.scenes[t.stage];if(!sc)fail();arrivals.push({sceneId:sc.id,threadId:t.id,stage:t.stage,time:prior.pending.openedAt,readAt:prior.pending.openedAt});prior.pending.mode='manual';}
  raw={...prior,version:LIFE_STORY_VERSION,reader:null,arrivals,rhythm:createStoryRhythm()};
 }
 exact(raw,['version','nextAt','pending','reader','arrivals','rhythm','threads','records','scars','supports']);if(raw.version!==LIFE_STORY_VERSION)fail();
 number(raw.nextAt,0,Math.min(MAX,s.elapsed+1800));
 if(!Array.isArray(raw.threads)||raw.threads.length!==LIFE_STORY_THREADS.length||new Set(raw.threads.map(x=>x?.id)).size!==raw.threads.length)fail();
 const result=structuredClone(raw);
 for(const t of result.threads){
  exact(t,Object.keys(blank('')));const def=definition(t.id);if(!def)fail();integer(t.stage,0,def.scenes.length-1);if(!['unmet','open','complete','closed'].includes(t.status))fail();
  for(const id of [t.actorId,t.partnerId])if(!actorExists(s,id))fail();if(t.id==='lineage-cooperation'?!optional(t.otherId,validSite):!actorExists(s,t.otherId))fail();
  if(!optional(t.siteId,validSite)||!optional(t.evidenceId,short)||![null,'local','alternative'].includes(t.branch))fail();
  time(t.startedAt);number(t.changedAt,t.startedAt,s.elapsed);number(t.nextAt,0,Math.min(MAX,s.elapsed+1800));
  if(t.status==='unmet'){if(t.stage!==0||t.siteId!==null||t.actorId!==null||t.otherId!==null||t.partnerId!==null||t.evidenceId!==null||t.branch!==null||t.baseline!==null||t.receipt!==null||t.startedAt||t.changedAt||t.nextAt)fail();continue;}
  if(!validSite(t.siteId)||t.baseline===null)fail();baseline(t.baseline);
  if(t.id==='first-daughter'&&t.actorId!==s.campaign.daughters[0]?.id||t.id==='second-daughter'&&(t.actorId!==s.campaign.daughters[1]?.id||t.otherId!==s.campaign.daughters[0]?.id))fail();
  if(t.id==='contact'&&!['ilya','sora'].includes(t.actorId)||t.id==='leader'&&t.actorId!=='mara'||t.id==='bracken'&&t.actorId!=='sibling'||t.id==='mother'&&t.actorId!=='mother')fail();
  if(t.receipt!==null){const r=t.receipt;exact(r,['action','paid','family','id','siteId','target','initialCount','startedAt']);if(typeof r.action!=='string'||!['instant','core','regional','institution','agreement','mother','policy'].includes(r.family)||!optional(r.id,short)||!validSite(r.siteId)||!optional(r.target,short))fail();number(r.paid);integer(r.initialCount,0,100000);number(r.startedAt,t.startedAt,s.elapsed);if(r.family==='instant'&&r.id!==null||r.family!=='instant'&&r.id===null)fail();}
 }
 if(!Array.isArray(result.records)||result.records.length>LIFE_STORY_SCENES.length||!Array.isArray(result.scars)||result.scars.length>12||!Array.isArray(result.supports)||result.supports.length>128)fail();
 let last=0;const encountered=new Set();
 for(const r of result.records){
  exact(r,['sceneId','threadId','stage','choiceId','time','actorId','siteId','branch','paid','command']);const t=result.threads.find(t=>t.id===r.threadId),def=definition(r.threadId),sc=def?.scenes[r.stage];
  if(!sc||sc.id!==r.sceneId||encountered.has(r.sceneId)||!actorExists(s,r.actorId)||r.actorId!==t.actorId||r.siteId!==t.siteId||![null,'local','alternative'].includes(r.branch))fail();
  const options=sceneChoices(s,{...t,stage:r.stage,branch:r.branch,historical:true,recordedCommand:r.command},sc),special=sc.id==='bracken-reversal'?['accept','refuse','fusion','gift','remember']:sc.id==='works-recovery-response'?['civic_utilities','protected_refuge','alternative_factory','ecology_restoration']:[];
  if(r.choiceId!=='archive'&&!options.some(c=>c.id===r.choiceId)&&!special.includes(r.choiceId))fail();
  const canonical=options.find(c=>c.id===r.choiceId);if(canonical&&r.command!==(canonical.command?.action||null))fail();if(!canonical&&r.choiceId!=='archive'){const actions={accept:'sibling-accept',refuse:'sibling-decline',fusion:'sibling-fuse',gift:'sibling-gift',remember:null,civic_utilities:'institution-sponsor',protected_refuge:'institution-sponsor',alternative_factory:'institution-sponsor',ecology_restoration:'institution-sponsor'};if(r.command!==actions[r.choiceId])fail();}if(r.choiceId==='archive'&&r.command!==null)fail();if(!optional(r.command,short))fail();
  number(r.paid);if(r.command===null&&r.paid!==0)fail();
  if(['life-hunger-policy-strategy','life-hunger-policy-government'].includes(r.command)&&r.paid!==policyDefinition({action:r.command,target:canonical?.command?.payload.id})?.cost)fail();
  number(r.time,last,s.elapsed);if(r.time<t.startedAt)fail();last=r.time;encountered.add(r.sceneId);
 }
 for(const t of result.threads){const rows=result.records.filter(r=>r.threadId===t.id);if(rows.some((r,i)=>r.stage!==i)||t.status==='unmet'&&rows.length||t.status==='open'&&rows.length!==t.stage||t.status==='complete'&&rows.length!==definition(t.id).scenes.length||t.status==='closed'&&rows.length!==t.stage+1)fail();
  if(rows.length&&t.changedAt!==rows.at(-1).time)fail();
  if([ACK_REGIONAL,'life-hunger-policy-strategy','life-hunger-policy-government'].includes(rows.filter(r=>r.command).at(-1)?.command)&&!t.receipt)fail();
  if(t.receipt){
   const lastCommand=rows.filter(r=>r.command).at(-1),r=t.receipt;
   if(!lastCommand||r.action!==lastCommand.command||r.paid!==lastCommand.paid||r.startedAt!==lastCommand.time)fail();
   const expectedFamily=[ACK_REGIONAL,'regional-development-start'].includes(r.action)?'regional':r.action==='institution-sponsor'?'institution':['build','treaty','sibling-pact','sibling-fuse'].includes(r.action)?'core':['joint-project','daughter-compact','land-permission','agreement-compensate','agreement-terminate'].includes(r.action)?'agreement':r.action==='mother-parley'?'mother':['life-hunger-policy-strategy','life-hunger-policy-government'].includes(r.action)?'policy':'instant';
   if(r.family!==expectedFamily)fail();
   const choiceScene=definition(t.id).scenes[lastCommand.stage],choice=sceneChoices(s,{...t,stage:lastCommand.stage,historical:true,recordedCommand:lastCommand.command},choiceScene).find(x=>x.id===lastCommand.choiceId),cmd=choice?.command;
   const expectedTarget=r.action==='build'?cmd?.payload.id:r.action==='treaty'?t.partnerId:r.action==='sibling-pact'?'pact':r.action==='sibling-fuse'?'fuse':[ACK_REGIONAL,'regional-development-start'].includes(r.action)?(cmd?.payload.id||lastCommand.choiceId):r.action==='institution-sponsor'?(lastCommand.choiceId==='grid'?'civic_utilities':lastCommand.choiceId):r.action==='mother-parley'?'autonomy':null;
   if(expectedTarget&&r.target!==expectedTarget)fail();
   if(r.family==='policy') {
    const def=policyDefinition(r),kind=r.action==='life-hunger-policy-strategy'?'strategy':'government';
    if(!/^policy-[1-9]\d*$/.test(r.id)||+r.id.slice(7)>(policyState?.serial||0)||!def||r.paid!==def.cost||r.target!==cmd?.payload.id||r.initialCount!==0)fail();
    const job=policyJob(policyState,r.id);
    // The native owner validates this ledger separately. Cross-check a retained
    // receipt here; expired bounded history must never become invented success.
    if(job&&(job.kind!==kind||job.to!==r.target||job.sourceId!==r.siteId||job.cost!==r.paid||job.startedAt!==r.startedAt))fail();
    if(!job&&!(policyState?.history?.length===80&&+r.id.slice(7)<policyState.history[0].id&&r.startedAt<policyState.history[0].startedAt))fail();
   }
   if(r.family==='core'&&(!/^p[1-9]\d*$/.test(r.id)||+r.id.slice(1)>s.serial)||r.family==='regional'&&(!/^regional-[1-9]\d*$/.test(r.id)||+r.id.slice(9)>s.regionalDevelopment.serial)||r.family==='institution'&&(!/^institution-[1-9]\d*$/.test(r.id)||+r.id.slice(12)>s.institutions.serial)||r.family==='agreement'&&(!/^agreement-[1-9]\d*$/.test(r.id)||+r.id.slice(10)>s.governance.serial)||r.family==='mother'&&r.id!=='negotiation')fail();
   if(r.action.startsWith('agreement-')&&r.id!==t.evidenceId)fail();
   const live=allProjects(s).find(x=>x.family===r.family&&x.id===r.id)?.p;
   if(r.action===ACK_REGIONAL){if(!live||r.paid!==0||r.initialCount!==0||live.startedAt>r.startedAt||!(live.paid?.player>0))fail();}
   else if(live&&['regional','institution'].includes(r.family)&&r.paid!==live.paid?.player)fail();
   if(live&&r.family!=='mother'&&((live.siteId||live.project?.siteId)&&r.siteId!==(live.siteId||live.project?.siteId)||live.target&&r.target!==live.target||['regional','institution'].includes(r.family)&&r.target!==live.kind))fail();
   // Site-specific alternatives are named by the recorded paid project. Never
   // rebind them to the currently selected site when a save is restored.
   if(cmd?.payload.siteId&&['regional','institution','core'].includes(r.family)&&r.action!=='build'&&r.siteId!==cmd.payload.siteId)fail();
  }
 }
 const scarIds=new Set();for(const x of result.scars){exact(x,['id','threadId','siteId','evidenceId','time','result','paid','baseline']);const t=result.threads.find(t=>t.id===x.threadId);if(!t||definition(t.id).category==='relationship'||!['complete','closed'].includes(t.status)||x.id!==`life-story-scar-${t.id}`||scarIds.has(x.id)||x.siteId!==t.siteId||x.evidenceId!==t.evidenceId||!['changed','interrupted'].includes(x.result))fail();time(x.time);number(x.paid);baseline(x.baseline);if(JSON.stringify(x.baseline)!==JSON.stringify(t.baseline)||x.paid!==result.records.filter(r=>r.threadId===t.id).reduce((n,r)=>n+r.paid,0))fail();scarIds.add(x.id);}
 for(const x of result.supports){exact(x,['threadId','specializationId','siteId','time','paid']);const t=result.threads.find(t=>t.id===x.threadId),support=LIFE_STORY_SUPPORTS[x.specializationId];if(!t||!support?.threads.includes(t.id)||!validSite(x.siteId)||x.paid!==support.cost)fail();number(x.time,t.startedAt,s.elapsed);}
 if(!Array.isArray(result.arrivals)||result.arrivals.length>LIFE_STORY_SCENES.length)fail();
 const arrived=new Set();last=0;
 for(const row of result.arrivals){
  exact(row,['sceneId','threadId','stage','time','readAt']);const t=result.threads.find(x=>x.id===row.threadId),sc=definition(row.threadId)?.scenes[row.stage],record=result.records.find(x=>x.sceneId===row.sceneId);
  if(!t||!sc||sc.id!==row.sceneId||arrived.has(row.sceneId)||t.status==='unmet'||row.stage>t.stage||row.stage<t.stage&&!record||!record&&t.status!=='open')fail();
  number(row.time,Math.max(last,t.startedAt),record?.time??s.elapsed);last=row.time;
  if(row.readAt!==null)number(row.readAt,row.time,record?.time??s.elapsed);
  if(record&&row.readAt===null)fail();
  const earlier=result.records.find(x=>x.threadId===row.threadId&&x.stage===row.stage-1);if(earlier&&row.time<earlier.time)fail();
  arrived.add(row.sceneId);
 }
 if(result.records.some(x=>!arrived.has(x.sceneId))||result.pending&&result.reader)fail();
 for(const [key,selection] of [['pending',result.pending],['reader',result.reader]])if(selection!==null){
  exact(selection,['id','threadId','stage','openedAt',...(key==='pending'?['mode']:[])]);const t=result.threads.find(t=>t.id===selection.threadId),a=t&&result.arrivals.find(x=>x.sceneId===scene(t)?.id);
  if(!t||t.status!=='open'||selection.stage!==t.stage||selection.id!==`life-story-${scene(t).id}`||!a||a.readAt===null||key==='pending'&&(!s.paused||s.ending||s.event||!['manual','emergency'].includes(selection.mode)))fail();
  number(selection.openedAt,Math.max(t.changedAt,a.time),s.elapsed);
 }
 result.rhythm=restoreStoryRhythm(result.rhythm,s,fail);
 return result;
}
