import {distributedBodyWork,distributedBodyWorkReason} from './distributed-body.js';
import {daughterPlansWork} from './daughter-plans.js';
import {hungerWork,hungerWorkReason,hungerRecord} from './hunger.js';
import { evolutionExpeditionsWork, evolutionExpeditionsProjectReason } from './evolution-expeditions.js';
import { evolutionBodyWork, evolutionBodyWorkReason } from './evolution-body.js';
import { evolutionRegionsWork, evolutionRegionsProjectReason } from './evolution-regions.js';
import { campaignResidentsWork } from './campaign-residents.js';
import { campaignFrontiersWork, campaignFrontiersProjectReason } from './campaign-frontiers.js';
import { experienceWorldWork, experienceWorldProjectReason } from './experience-world.js';
import { lifeBodyWork, lifeBodyWorkReason } from './life-body.js';
import { lifeWorldWork, lifeWorldProjectReason } from './life-world.js';
import { activityImportance } from './activity.js';
import { fleetJobReason, fleetQuote } from './fleet.js';
import { VESSEL_ROLES, vesselById } from './fleet-state.js';
import { FEDERATION_PLANS, federationReason, federationWork } from './federation.js';
import { federationPortConsent } from './federation-voyages.js';
import { regionalProjectReason, REGIONAL_PROJECTS } from './regional-development.js';
import { voyageReason } from './late.js';
import { daughterAt } from './governance.js';
import {HUNGER_STRATEGIES,HUNGER_GOVERNMENTS,hungerSovereigntyWorkReason} from './hunger-sovereignty.js';

const epsilon=1e-8;
const row=(kind,p,name=p.name)=>({ref:`${kind}:${p.id}`,name:name||`${p.kind||kind} at ${p.siteId||p.targetId||'your body'}`,progress:p.progress||0,duration:p.duration||1,siteId:p.siteId||p.targetId,reason:p.blockedReason||p.reason||'',record:p,status:p.status});
const consented=r=>r.consents?.player&&r.consents?.daughter;
const sum=xs=>xs.reduce((n,x)=>n+x,0);
const siteName=(s,id)=>s.sites.find(p=>p.id===id)?.name||id;
const policyName=p=>(p.kind==='strategy'?HUNGER_STRATEGIES:HUNGER_GOVERNMENTS)[p.to]?.name||'Paid policy';

function federationTarget(s,r){
 const target=row('federation',r,`${FEDERATION_PLANS[r.kind]?.name||'Shared undertaking'} at ${siteName(s,r.siteId)}`);
 // Construction uses work-seconds. Shipment/return phases use actual biomass
 // hops, including the final refund step; these are not elapsed-time estimates.
 if(r.status!=='building'){
  const returning=r.status==='returning';
  target.duration=sum(r.contributions.map(c=>(returning?c.amount-c.consumed-c.lost:c.amount)*(c.path.length-(returning?0:1))));
  target.progress=target.duration-sum(r.contributions.flatMap(c=>c.stock.map((amount,i)=>amount*(returning?i+1:c.path.length-1-i))));
 }
 target.progressKey=JSON.stringify([r.status,r.progress,r.contributions.map(c=>[c.stock,c.delivered,c.refunded,c.lost])]);
 if(r.status==='returning')target.name=`Return contributions: ${target.name}`;
 return target;
}
function federationVoyageTarget(s,r){
 const vessels=[vesselById(s,r.playerVesselId),vesselById(s,r.daughterVesselId)];
 const target=row('federation-voyage',r,`${r.status==='returning'?'Return from':'Complete'} joint expedition to ${siteName(s,r.targetId)}`);
 if(r.status==='landing'){
  target.progress=r.paid.foundation+r.paid.delivered;target.duration=280;
 }else{
  target.progress=sum(vessels.map(v=>v?.body.voyage?.progress||0));
  target.duration=sum(vessels.map(v=>v?.body.voyage?.duration||0));
 }
 // A vessel arriving removes its voyage object; phase-aware snapshots retain
 // that real advance even when the displayed sum of travelling work decreases.
 target.progressKey=JSON.stringify([r.status,r.paid.foundation,r.paid.delivered,vessels.map(v=>v?[v.body.location,v.body.voyage]:null)]);
 target.reason=r.reason||vessels.filter(Boolean).map(v=>s.fleet.history.findLast(h=>h.vesselId===v.id&&h.kind==='blocked'&&h.time>=r.acceptedAt)?.detail).find(x=>typeof x==='string'&&x)||'';
 return target;
}
/** References carry their collection so unrelated jobs can never alias. */
export function waitableProjects(s){
 return [
  ...(s.hungerSovereignty?.pending?[row('policy',{...s.hungerSovereignty.pending,siteId:s.hungerSovereignty.pending.sourceId,status:'working'},`${policyName(s.hungerSovereignty.pending)} transition at ${siteName(s,s.hungerSovereignty.pending.sourceId)}`)]:[]),
  ...(s.localHabitat?.job?[row('local-habitat',{...s.localHabitat.job,id:s.localHabitat.job.kind+'-'+s.localHabitat.job.id,siteId:s.localHabitat.siteId})]:[]),
  ...distributedBodyWork(s).map(p=>row('distributed-body',p,p.kind==='wake'?'Wake paid anatomy':'Arrange paid processing')),
  ...daughterPlansWork(s).map(p=>row('daughter-plan',p,'Complete a paid daughter agreement')),
  ...(s.livingConflict?.work||[]).filter(p=>p.actorId==='player'&&p.status==='working').map(p=>row('conflict-work',p,`${p.kind} at ${siteName(s,p.siteId)}`)),
  ...hungerWork(s).map(p=>({...row("hunger",p,p.hungerSystem==='Marine'&&p.kind==='passage'?`Prepare sea passage from ${siteName(s,p.sourceId)} to ${s.sites.find(t=>t.id===p.targetId)?.discovered?siteName(s,p.targetId):'an unsurveyed distant shore'}`:p.name||`${p.kind||"Living work"} at ${siteName(s,p.siteId)}`),progressKey:JSON.stringify([p.status,p.progress])})),
  ...evolutionExpeditionsWork(s).map(p=>({...row('evolution-expedition',p,p.name),progressKey:JSON.stringify([p.kind,p.startedAt,p.progress])})),
  ...evolutionBodyWork(s).map(p=>row('evolution-body',p,p.name||`Change your senses at ${siteName(s,p.siteId)}`)),
  ...evolutionRegionsWork(s).map(p=>row('evolution-region',p,p.name||`Protect ${siteName(s,p.siteId)}`)),
  ...campaignResidentsWork(s).map(p=>row('resident-journey',{...p,siteId:p.sourceId},p.name)),
  ...campaignFrontiersWork(s).map(p=>row('campaign-frontier',p,p.name||`Local commitment at ${siteName(s,p.siteId)}`)),
  ...experienceWorldWork(s).map(p=>row('experience-world',p,p.name||`Investigate ${p.target||p.kind} at ${siteName(s,p.siteId)}`)),
  ...s.projects.map(p=>row('project',p)),
  ...lifeBodyWork(s).map(p=>row('life-body',p,p.name||`Restructure ${p.specializationId} at ${siteName(s,p.siteId)}`)),
  ...lifeWorldWork(s).map(p=>row('life-world',p,p.name||`${p.kind}: ${p.target} at ${siteName(s,p.siteId)}`)),
  ...(s.mobility?.jobs||[]).map(p=>row('mobility',p)),
  ...(s.descendants?.jobs||[]).map(p=>row('descendant',p,'Found a descendant')),
  ...(s.regionalMobility?.jobs||[]).map(p=>row('regional',p,`Relocate ${p.organId}`)),
  ...(s.strategicOperations?.jobs||[]).map(p=>row('strategic',p)),
  ...(s.dominion?.jobs||[]).map(p=>row('government',p)),
  ...(s.governance?.agreements||[]).filter(a=>a.status==='active'&&a.project&&!a.asset).map(a=>row('agreement',{...a.project,id:a.id},'Complete a shared project')),
  ...(s.settlements?.programs||[]).filter(p=>p.status==='building').map(p=>row('settlement',{...p,duration:180},'Build a collective settlement')),
  ...(s.fleet?.jobs||[]).filter(p=>p.actorId==='player').map(p=>row('fleet',p,`Build ${VESSEL_ROLES[vesselById(s,p.vesselId)?.role]?.name||'vessel'} ${p.vesselId} at ${siteName(s,p.siteId)}`)),
  ...(s.regionalDevelopment?.projects||[]).filter(p=>p.status==='building').map(p=>row('regional-development',p,`${REGIONAL_PROJECTS.find(d=>d.id===p.kind)?.name||'Regional infrastructure'} at ${siteName(s,p.siteId)}`)),
  ...(s.federation?.records||[]).filter(r=>consented(r)&&['funding','building','returning'].includes(r.status)).map(r=>federationTarget(s,r)),
  ...(s.federation?.voyages||[]).filter(r=>consented(r)&&['sailing','landing','returning'].includes(r.status)).map(r=>federationVoyageTarget(s,r)),
 ];
}
export function findWaitTarget(s,ref){return waitableProjects(s).find(p=>p.ref===ref);}
export function waitTargetProgressed(previous,current){
 return previous.progressKey!==undefined||current.progressKey!==undefined?previous.progressKey!==current.progressKey:current.progress>previous.progress+1e-9;
}
/** An automatic withdrawal ends the original undertaking, not its refund work. */
export function selectedWaitTransition(previous,current){
 if(current.ref.startsWith('hunger:')&&previous.status!==current.status)return `The undertaking reached its ${current.status} stage.`;
 if(current.ref.startsWith('evolution-expedition:')&&current.status==='returning'&&!current.record.retreat)return '';
 if(current.ref.startsWith('evolution-expedition:')&&previous.status!=='returning'&&current.status==='returning')return current.reason||'The expedition is returning early with its surviving bodies and supplies.';
 return previous.status!=='returning'&&current.status==='returning'?current.reason||'A participant withdrew from the undertaking. Unused contributions are returning.':'';
}
function federationBlocker(s,r,forecast){
 if(r.status!=='returning'){
  const reason=federationReason(s,r);if(reason)return reason;
 }
 if(r.status==='building'){
  const rates=federationWork(s).filter(j=>j.recordId===r.id).map(j=>forecast.federationRates?.[j.id]);
  const stopped=rates.find(rate=>!rate||rate.rate<=epsilon);
  return rates.some(rate=>!rate||rate.rate<=epsilon)?stopped?.reason||'This shared work has no operating capacity at a participating body.':'';
 }
 // Funding can transition without transport when every share is already local.
 if(r.status==='funding'&&r.contributions.every(c=>c.stock.at(-1)+1e-7>=c.amount))return '';
 // Returning local stock is refunded directly by the canonical federation tick.
 if(r.status==='returning'&&r.contributions.some(c=>{
  const source=s.sites.find(p=>p.id===c.sourceId);
  return c.stock[0]>epsilon&&(s.campaign.factions[c.actorId]?source?.owner===c.actorId:source?.owned&&(daughterAt(s,source)?.id||'player')===c.actorId);
 }))return '';
 if(r.status==='returning'&&r.contributions.every(c=>sum(c.stock)<1e-7))return '';
 if((forecast.federationFreight||[]).some(m=>m.id===r.id&&m.amount>epsilon))return '';
 return 'The paid contributions have no working, consenting transport capacity along their actual route.';
}
function federationVoyageBlocker(s,r,api){
 const pv=vesselById(s,r.playerVesselId),dv=vesselById(s,r.daughterVesselId),vessels=[pv,dv];
 if(vessels.some(v=>!v?.body.built))return 'One committed vessel was lost. The surviving vessel retains its own cargo and command.';
 if(pv.ownerId!=='player'||pv.controllerId!=='player'||dv.ownerId!==r.daughterId||dv.controllerId!==r.daughterId)return 'A named vessel changed command or ownership; no further contribution is authorized.';
 const scoped={...api,fleetPortConsent:(...args)=>federationPortConsent(...args)||api.fleetPortConsent?.(...args)};
 const travelling=vessels.filter(v=>v.body.voyage);
 if(travelling.some(v=>v.body.voyage.progress+epsilon<v.body.voyage.duration))return '';
 if(travelling.length){
  const trip=pv.body.voyage,arrival=trip&&trip.from!==trip.to?voyageReason({...s,late:{...s.late,ark:pv.body}},s.sites.find(p=>p.id===trip.to),true,scoped):'';
  // Historical blocked messages cannot veto a repaired port. The next real
  // arrival tick rechecks each owner’s access; an unchanged target then uses
  // its actual recorded blockage as the engine’s stopped-work explanation.
  return arrival;
 }
 if(r.status==='returning')return '';
 if(vessels.some(v=>v.body.location!==r.targetId))return 'A named vessel is away from the agreed destination. No cargo or authority moves remotely.';
 if(!r.paid.foundation){
  const reason=fleetQuote(s,'fleet-found',{actorId:r.daughterId,vesselId:dv.id},scoped).reason;if(reason)return reason;
 }
 const amount=80-r.paid.delivered;
 if(amount>epsilon&&pv.body.biomass<amount+80)return 'Keep the promised cargo plus your vessel’s protected 80 reserve before unloading.';
 return '';
}
export function selectedWaitBlocker(s,target,forecast={},api={}){
 const kind=target.ref.split(':')[0],record=target.record;
 if(kind==='policy'){
  const reason=hungerSovereigntyWorkReason(s,record,api);if(reason)return reason;
  const rate=forecast.siteRates?.[record.sourceId];
  return Math.min(rate?.service||0,rate?.maintenanceFactor||0)>epsilon?'':'The paying body needs maintenance and service energy for this policy transition.';
 }
 if(kind==='local-habitat')return s.sites.find(t=>t.id===target.siteId)?.health>0?'':'The local body cannot support this work.';
 if(kind==='resident-journey')return record.status==='blocked'?record.reason||'The agreed route is blocked.':'';
 if(kind==='federation')return federationBlocker(s,record,forecast);
 if(kind==='federation-voyage')return federationVoyageBlocker(s,record,api);
 const maps={'distributed-body':'distributedBodyRates','daughter-plan':'daughterPlanRates',hunger:'hungerRates','evolution-expedition':'evolutionExpeditionsRates','evolution-body':'evolutionBodyRates','evolution-region':'evolutionRegionsRates','campaign-frontier':'campaignFrontiersRates','experience-world':'experienceWorldRates','life-body':'lifeBodyRates','life-world':'lifeWorldRates',project:'projectRates',mobility:'mobilityRates',descendant:'descendantRates',regional:'regionalMobilityRates',strategic:'strategicRates',government:'dominionRates',fleet:'fleetRates','regional-development':'regionalDevelopmentRates'};
 const domain=kind==='distributed-body'?distributedBodyWorkReason(s,record,api):kind==='conflict-work'?record.reason||'':kind==='hunger'?hungerWorkReason(s,record,api):kind==='evolution-expedition'?evolutionExpeditionsProjectReason(s,record,api):kind==='evolution-body'?evolutionBodyWorkReason(s,record,api):kind==='evolution-region'?evolutionRegionsProjectReason(s,record,api):kind==='campaign-frontier'?campaignFrontiersProjectReason(s,record,api):kind==='experience-world'?experienceWorldProjectReason(s,record,api):kind==='life-body'?lifeBodyWorkReason(s,record,api):kind==='life-world'?lifeWorldProjectReason(s,record,api):kind==='fleet'?fleetJobReason(s,record,api):kind==='regional-development'?regionalProjectReason(s,record):'';
 if(domain)return domain;
 const rate=forecast[maps[kind]]?.[record.id];
 if(rate&&rate.rate<=epsilon)return rate.reason||'This selected work has no operating capacity.';
 if(!rate&&['hunger','evolution-expedition','evolution-body','evolution-region','campaign-frontier','experience-world','life-body','life-world','fleet','regional-development'].includes(kind))return 'This selected work has no connected operating capacity.';
 return '';
}
// This selected work funds preparation, not arrival. Keep the real paid
// travel phase separate and direct the player to its physical manifest.
export function marinePreparationOutcome(s,ref){
 const p=s.hungerMarine?.passages?.find(p=>ref==='hunger:'+p.id);
 if(!p||p.status==='preparing')return null;
 if(p.status==='travelling'){
  const g=s.forces?.groups?.find(g=>g.id===p.groupId),remaining=Math.max(0,p.travelDuration-(g?.location?.kind==='travel'?g.location.progress:0));
  return {completed:true,interrupted:false,message:`Sea passage preparation finished. The paid journey is still travelling, with ${Number(remaining.toFixed(2))} game seconds remaining at the current route duration. Follow the actual body and cargo in Transport.`};
 }
 const arrived=['delivered','landed','used','unloaded','assault'].includes(p.status)&&p.deliveredAt!==null;
 return {completed:arrived,interrupted:!arrived,message:arrived?'The prepared sea passage has physically arrived. Inspect its body, cargo and access in Transport.':`The sea passage ${p.status==='lost'?'was lost':p.status==='cancelled'?'was cancelled':'ended without confirmed arrival'}. Inspect its actual outcome in Transport.`};
}
export function policyWaitOutcome(s,ref){
 if(!ref.startsWith('policy:'))return null;
 const p=s.hungerSovereignty?.history?.find(p=>ref==='policy:'+p.id);if(!p)return null;
 const completed=p.outcome==='completed';
 return {completed,interrupted:!completed,message:`${policyName(p)} transition ${completed?'completed; the new policy is now in force':p.outcome==='cancelled'?'was cancelled; the previous policy remains in force':'was abandoned; the previous policy remains in force'}.`};
}
/** Retained domain records distinguish success from cancellation or destruction. */
export function selectedWaitOutcome(s,target){
 const kind=target.ref.split(':')[0],id=target.record.id;
 const marine=marinePreparationOutcome(s,target.ref);if(marine)return marine;
 const policy=policyWaitOutcome(s,target.ref);if(policy)return policy;
 let completed=true,message=`${target.name} finished.`;
 if(kind==='policy')return {completed:false,interrupted:true,message:'The selected policy transition is no longer active. Its completion is not confirmed.'};
 if(['distributed-body','daughter-plan','conflict-work'].includes(kind)){
  const record=(kind==='distributed-body'?s.distributedBody?.jobs:kind==='daughter-plan'?s.daughterPlans?.records:s.livingConflict?.work)?.find(j=>j.id===id);completed=record?.status==='completed';if(!completed)message=`${target.name} ${record?.reason||record?.status||'ended without completion'}.`;
 }else if(kind==='resident-journey'){
  const record=s.campaignResidents?.journeys?.find(j=>j.id===id);completed=record?.status==='completed';if(!completed)message=`${target.name} ${record?.reason||'ended without completion'}.`;
 }else if(kind==='evolution-expedition'){
  const record=s.evolutionExpeditions?.records.find(r=>r.id===id);
  completed=!!record&&['encounter','completed','retreated'].includes(record.status);
  message=record?.status==='encounter'?`${target.name} reached the next encounter. Choose how to proceed in Life.`:completed?`${target.name} returned to its supporting body.`:`${target.name} ${record?.reason||'ended without a safe return'}.`;
 }else if(kind==='hunger'||kind==='evolution-body'||kind==='evolution-region'){
  const record=kind==='hunger'?hungerRecord(s,id):(kind==='evolution-body'?s.evolutionBody?.jobs:s.evolutionRegions?.jobs)?.find(j=>j.id===id);
  completed=!!record&&(kind==='hunger'?['complete','completed','returned','active','suspended','travelling','delivered','landed'].includes(record.status):kind==='evolution-body'?record.status==='completed':record.completedAt!=null&&record.progress>=record.duration&&['active','suspended'].includes(record.status));
  if(!completed)message=`${target.name} ${record?.reason||record?.status||'ended without completion'}.`;
 }else if(kind==='campaign-frontier'||kind==='experience-world'||kind==='life-body'||kind==='life-world'){
  const record=(kind==='campaign-frontier'?s.campaignFrontiers?.jobs:kind==='experience-world'?s.experienceWorld?.jobs:kind==='life-body'?s.lifeBody?.jobs:s.lifeWorld?.jobs)?.find(j=>j.id===id);
  completed=!!record&&['complete','completed'].includes(record.status);if(!completed)message=`${target.name} ${record?.status||'ended without completion'}.`;
 }else if(kind==='fleet'){
  completed=!!vesselById(s,target.record.vesselId)?.body.built;
  if(!completed)message=`${target.name} ended before its vessel was completed.`;
 }else if(kind==='regional-development'){
  const p=s.regionalDevelopment?.projects.find(p=>p.id===id);
  completed=!!p&&['active','suspended'].includes(p.status)&&p.progress>=p.duration;
  if(!completed)message=`${target.name} ${p?.status==='destroyed'?'was destroyed':p?.status==='cancelled'?'was cancelled':'is no longer available'}.`;
 }else if(kind==='federation'||kind==='federation-voyage'){
  const record=(kind==='federation'?s.federation?.records:s.federation?.voyages)?.find(r=>r.id===id);
  completed=!!record&&['active','completed'].includes(record.status);
  if(target.status==='returning'&&record?.status==='cancelled'){
   completed=true;message=kind==='federation'?'The unused contributions finished returning. The original undertaking remains cancelled.':'The committed vessels finished returning. The original expedition remains cancelled.';
  }else if(!completed)message=`${target.name} ${record?.status==='lost'?'was lost':record?.status==='cancelled'?'was cancelled':'ended without completion'}.${record?.reason?` ${record.reason}`:''}`;
 }
 return {completed,interrupted:!completed,message};
}
/** Changes that can demand a decision. Routine defense refreshes, unrelated
 * research, arrivals and institutional bookkeeping deliberately do not enter. */
export function importantWaitSnapshot(s){
 const rows=new Map(),add=(key,value,message)=>rows.set(key,{value:JSON.stringify(value),message});
 add('loss',s.stats.branchesLost,'A branch was lost.');
 add('ark',s.late.ark.built,'The ark changed its surviving state.');
 for(const v of (s.fleet?.vessels||[]).filter(v=>v.controllerId==='player'))add(`vessel:${v.id}`,[v.body.built,v.lostAt],`${VESSEL_ROLES[v.role]?.name||'Vessel'} ${v.id} was lost.`);
 add('threat',[s.actors.directorate.assault>0,s.actors.directorate.investigation>0],'The Directorate is preparing a new confrontation.');
 add('mother',s.late.mother.stage,'Mother’s position changed.');
 const compact=s.lineage?.compact;add('compact',compact?[compact.status,compact.arrears>0,compact.breach]:null,'Mother’s compact needs attention.');
 for(const site of s.sites.filter(x=>x.owned))add(`site:${site.id}`,[site.owner,site.ruined,site.health<.5,site.brownout>=30],`${site.name} has a new authority or survival warning.`);
 for(const g of s.forces.groups.filter(g=>g.actorId==='player'))add(`group:${g.id}`,g.capital.length,`${g.formId} ${g.id} has taken losses.`);
 for(const o of s.forces.operations.filter(o=>o.actorId!=='player'&&o.kind!=='defend'&&s.sites.some(x=>x.id===o.targetId&&x.owned)))add(`threat:${o.id}`,o.status,`A ${o.kind} operation threatens ${o.targetId}.`);
 for(const a of s.governance.agreements.filter(a=>['breached','terminated','expired'].includes(a.status)))add(`agreement:${a.id}`,a.status,`An agreement is ${a.status}.`);
 for(const d of s.campaign.daughters)add(`daughter:${d.id}`,[d.status,d.holdings],`${d.name} changed her authority or holdings.`);
 const warning=s.log.findLast(x=>x.tone==='warning'&&activityImportance(x)==='important');if(warning)add('warning',warning.id,warning.text);
 return rows;
}
export function importantWaitChange(before,after){
 for(const [key,row] of after){
  if(key.startsWith('vessel:')){
   if(before.has(key)){
    const [built,lost]=JSON.parse(row.value),[wasBuilt,wasLost]=JSON.parse(before.get(key).value);
    if(wasBuilt&&!built||wasLost===null&&lost!==null)return row.message;
   }
   continue;
  }
  if(key.startsWith('group:')){
   if(before.has(key)&&Number(row.value)<Number(before.get(key).value))return row.message;
   continue;
  }
  if(key.startsWith('site:')&&!before.has(key))continue;
  if(!before.has(key)||before.get(key).value!==row.value)return row.message;
 }
 for(const [key,row] of before)if(!after.has(key)&&!key.startsWith('warning')&&!key.startsWith('vessel:'))return row.message;
 return '';
}
