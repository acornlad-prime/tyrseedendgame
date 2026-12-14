import {campaignPriorities} from './campaign-priorities.js';
import {BODY_SPECIALIZATIONS} from './life-body.js';
import {BODY_PLANS} from './body-plans.js';
import {ORGANS, DISCOVERIES} from './content.js';
import {LATE_ORGANS} from './late-content.js';
import {hungerMarineAccess} from './hunger-marine.js';

/** Read-only pointers into already encountered work. No clocks, rewards or writes. */
const list = value => Array.isArray(value) ? value : [];
const knownSite = (s, id) => list(s.sites).find(t => t.id === id && t.discovered && (t.act || 1) <= (s.campaign?.act || 1));
const adult = s => !s.microbialOrigin || s.microbialOrigin.stage === 'emerged';
const met = (s, id) => list(s.evolutionSociety?.households).some(h => h.id === id && list(h.entries).some(e => e.id === 'meet'));
const destinations = Object.freeze({communities:'life-world-communities',minds:'life-world-minds',ambitions:'life-world-ambitions',ocean:'life-world-ocean',body:'living-world-body-plans'});
const number = x => Number(x || 0).toLocaleString('en-US', {maximumFractionDigits:1});

/** Keep future alternatives inspectable without presenting them as ready work. */
export function encounteredBodyPlansView(s, view = {}) {
 const b = view.bodyPlans;
 if (!b) return view;
 const organs = [...ORGANS,...LATE_ORGANS], phase = s.campaign?.act || 1;
 const plans = list(b.plans).map(p=>{
  const id = p.specializationId || BODY_PLANS.find(d=>d.id===p.id)?.specializationId;
  const d = BODY_SPECIALIZATIONS.find(d=>d.id===id);
  const missing = list(d?.requires).filter(id=>!list(s.discoveries).includes(id));
  const futureReason = p.installed || p.pending ? '' : !d ? 'This arrangement is not yet understood.' : (d.act||1)>phase ? `Available in a later chapter (Act ${d.act}).` : missing.length ? `First discover ${missing.map(id=>DISCOVERIES.find(x=>x.id===id)?.name || id.replaceAll('_',' ')).join(' and ')}.` : '';
  return {...p,futureReason,needs:list(p.needs).map(n=>({...n,alternatives:list(n.alternatives).map(a=>{
   const o=organs.find(o=>o.id===a.id);
   const locked=o && ((o.act||1)>phase || !list(o.requires).every(id=>list(s.discoveries).includes(id)));
   return {...a,locked:!!locked};
  })}))};
 });
 return {...view,bodyPlans:{...b,plans}};
}

/** Reached anatomy exposes exploration even before surveying. Paid history stays. */
export function encounteredOceanView(s, view = {}) {
 const ocean = view.hungerOcean;
 if (!ocean) return view;
 const site = knownSite(s,ocean.siteId), jobs = list(ocean.jobs), structures = list(ocean.commitments?.structures);
 const access = site ? hungerMarineAccess(s,site) : {};
 const habitats = site ? list(ocean.habitats).filter(h=>h.surveyed || jobs.some(j=>j.habitatId===h.id) || structures.some(j=>j.habitatId===h.id) || access[h.access] || list(h.offers).some(o=>o.kind==='survey' && !o.disabledReason)) : [];
 return {...view,hungerOcean:{...ocean,visible:adult(s) && !!site && !!(ocean.visible || jobs.length || structures.length),habitats,commitments:ocean.commitments ? {...ocean.commitments,offers:list(ocean.commitments.offers).filter(o=>habitats.some(h=>h.id===o.habitatId))} : undefined}};
}

/** Use this view for the panel too: offer catalogs must not introduce strangers. */
export function encounteredLivingWorldView(s, view = {}) {
 const safe = {...encounteredOceanView(s,encounteredBodyPlansView(s,view))};
 if (view.hungerMinds) {
  const people = list(view.hungerMinds.people).filter(p => met(s,p.householdId) && knownSite(s,p.siteId)).map(p=>({...p,transfers:list(p.transfers).filter(t=>knownSite(s,t.id))}));
  const offers = list(view.hungerMinds.offers).filter(o => met(s,o.householdId) && list(s.evolutionSociety?.households).some(h=>h.id===o.householdId && knownSite(s,h.siteId)));
  safe.hungerMinds = {...view.hungerMinds, people, offers, visible:adult(s) && !!(people.length || offers.length)};
 }
 return safe;
}

export function livingWorldGuidance(s = {}, source = {}) {
 const result = {visible:false, pressures:[], changes:[], sections:[]};
 if (s.ending || !adult(s)) return result;
 const view = encounteredLivingWorldView(s,source), candidates = campaignPriorities(s,source), receipts = [];
 const add = (system,id,title,detail,status,priority,siteId) => candidates.push({id:`${system}:${id}`,system,title,detail,status,priority,siteId:siteId || null,tab:system==='body'?'body':'life',section:destinations[system]});
 const receipt = (system,id,siteId,time,text) => {
  if (siteId === s.selectedSite && knownSite(s,siteId) && Number.isFinite(time) && time <= (s.elapsed ?? Infinity) && text) receipts.push({id:`${system}:${id}`,system,siteId,time,text});
 };
 const workStatus = reason => reason ? 'blocked' : s.paused ? 'paused' : 'working';
 const currentReason = why => s.event || s.ending ? 'Resolve the current moment first.' : why;
 const section = (system,label,count) => {if(count) result.sections.push({system,label,count,id:destinations[system]});};
 const communities = view.hungerCommunities?.visible ? list(view.hungerCommunities.arcs).filter(a=>knownSite(s,a.siteId)) : [];
 section('communities','Communities',communities.length);
 for (const a of communities) {
  const title = `${a.siteName || knownSite(s,a.siteId).name}: ${a.name || 'local livelihoods'}`;
  const choices = list(a.choices), ready = choices.find(c=>!currentReason(c.reason));
  if (a.stage==='withdrawn') continue;
  if (a.completionAvailable && ready) add('communities',a.id,title,`The dirty material has been contained. ${ready.name}.`,'ready',92,a.siteId);
  else if (a.reason && a.plan && Number.isFinite(a.reliefCost) && !currentReason(a.reliefReason)) add('communities',a.id,title,`The local service is interrupted. Review emergency civic support for ${number(a.reliefCost)} kg or close the arrangement with notice.`,'ready',90,a.siteId);
  else if (a.reason && a.plan) add('communities',a.id,title,a.reason,'blocked',90,a.siteId);
  else if (ready) add('communities',a.id,title,`${a.official || 'The local council'} has a decision for you. ${ready.name}.`,'ready',70,a.siteId);
  else if (choices.length) add('communities',a.id,title,currentReason(choices[0].reason) || a.reason,'blocked',60,a.siteId);
  else if (a.stage==='building') add('communities',a.id,title,a.reason || 'The funded roster needs supplied local work.',workStatus(a.reason),30,a.siteId);
  else if (['observing','review'].includes(a.stage)) add('communities',a.id,title,`The stewards need ${number(a.nextEvidence)} more ${a.unit || 'deliveries'} from the supporting service before their next request.`,a.reason?'blocked':'waiting',25,a.siteId);
 }
 for (const h of list(view.hungerCommunities?.history)) {
  const a = communities.find(a=>a.id===h.id);
  if (a && ['decision','quota','support','roster','revised'].includes(h.kind)) receipt('communities',`${h.id}:${h.time}:${h.kind}`,a.siteId,h.time,h.text);
 }
 const minds = view.hungerMinds?.visible ? list(view.hungerMinds.people) : [];
 section('minds','People within',minds.length || list(view.hungerMinds?.offers).length);
 for (const p of minds) {
  const title = `${p.name} at ${p.siteName || knownSite(s,p.siteId).name}`;
  if (p.status==='suspended') add('minds',p.id,title,`Restore local upkeep and service power. ${number(Math.max(0,(view.hungerMinds.terms?.grace || 0)-(p.unsupportedSeconds || 0)))} seconds of unsupported life reserve remain.`,'blocked',100,p.siteId);
  else if (p.status!=='lost') {
   const job = list(view.hungerMinds.jobs).find(j=>j.personId===p.id && j.status==='building');
   if (job) add('minds',p.id,title,job.reason || 'Their funded support work needs local power and attention.',workStatus(job.reason),job.reason?95:35,p.siteId);
   else if (p.status==='active' && !p.operatingId && list(p.operationOffers).some(o=>!currentReason(o.reason))) add('minds',p.id,title,`Review the agreed work: ${p.operation?.name || p.scopeName || 'their operating task'}.`,'ready',72,p.siteId);
  }
  const move = list(view.hungerMinds.jobs).find(j=>j.personId===p.id && j.kind==='transfer' && j.status==='complete');
  for (const e of list(p.entries)) if (['supported','release','contact','transfer','shortage','recovery','loss','operation','resume'].includes(e.id)) receipt('minds',`${p.id}:${e.id}`,move && e.time < move.endedAt ? p.originId : p.siteId,e.time,`${p.name}: ${e.text}`);
 }
 const lives = view.hungerAmbitions?.available ? list(view.hungerAmbitions.lives).filter(r=>list(s.campaign?.daughters).some(d=>d.id===r.actorId) && knownSite(s,r.anchorId)) : [];
 section('ambitions','Her own future',lives.length);
 for (const r of lives) {
  const place = knownSite(s,r.project?.siteId || r.anchorId), choices = list(r.choices);
  if (!place) continue;
  const title = `${r.name}: ${r.projectName || r.orientationName} at ${place.name}`;
  if (r.status==='suspended') add('ambitions',r.actorId,title,r.reason,'blocked',85,place.id);
  else if (r.status==='pursuing' && choices.some(c=>!currentReason(c.disabledReason))) add('ambitions',r.actorId,title,'Her request is open. Review support, passage or refusal.','ready',65,place.id);
  else if (r.status==='pursuing') add('ambitions',r.actorId,title,r.reason || 'Her undertaking needs her own supplied work.',r.delay?'waiting':r.project?workStatus(r.project.reason):'blocked',r.project?.reason?80:20,place.id);
  for (const o of list(r.outcomes)) receipt('ambitions',o.refId,o.siteId,o.endedAt,`${r.name}: ${o.success?'completed':'interrupted'} paid ${o.kind==='build'?'construction':o.kind==='expand'?'settlement work':'research'} at ${knownSite(s,o.siteId)?.name || 'this place'}. ${number(o.cost)} biomass committed.`);
 }
 const payoff = view.hungerAmbitions?.payoff;
 if (payoff && knownSite(s,payoff.siteId)) {
  const title = `${payoff.name}: who keeps the lights on?`;
  if (payoff.status==='offered') {
   const ready=list(payoff.choices).some(c=>!currentReason(c.reason));
   add('ambitions','care-payoff',title,`Her next project and the people at ${payoff.siteName} need a decision. Review funding, a negotiated wait, or more local power.`,ready?'ready':'blocked',82,payoff.siteId);
  } else if(payoff.status==='watching') add('ambitions','care-payoff',title,payoff.reason || `Keep the agreed support running for ${number(payoff.remaining)} more seconds.`,payoff.reason?'blocked':s.paused?'paused':'waiting',payoff.reason?85:45,payoff.siteId);
 }
 const conflict=list(view.hungerAmbitions?.conflicts).find(c=>c.active&&!c.resolution&&list(c.choices).some(o=>!currentReason(o.disabledReason)));
 if(conflict&&lives.length)add('ambitions',conflict.id,conflict.name,`${conflict.aName} and ${conflict.bName} have competing requests. Review a negotiated order.`,'ready',74,lives[0].anchorId);
 const ocean = view.hungerOcean;
 if (ocean?.visible && knownSite(s,ocean.siteId)) {
  const jobs = list(ocean.jobs), habitats = list(ocean.habitats), structures = list(ocean.commitments?.structures); 
  // Unknown layers are never named by guidance; a paid sounding is evidence of encounter.
  const known = h => h.surveyed || jobs.some(j=>j.habitatId===h.id);
  section('ocean','Ocean frontiers',jobs.filter(j=>['building','blocked'].includes(j.status)).length + structures.filter(j=>['building','active','suspended'].includes(j.status)).length || habitats.filter(known).length || 1);
  for (const j of jobs) {
   if (['building','blocked'].includes(j.status)) add('ocean',j.id,`${ocean.siteName}: ${j.name || 'ocean sounding'}`,j.reason || (j.status==='blocked'?'Review repair or withdrawal of the interrupted sounding.':'The funded sounding needs continuing support and allocated work.'),j.status==='blocked'?'blocked':workStatus(j.reason),j.status==='blocked'||j.reason?92:32,ocean.siteId);
   if (j.status==='completed') receipt('ocean',j.id,ocean.siteId,j.endedAt,`${ocean.siteName}: ${j.name || 'sounding'} completed with ${number(j.paidUpkeep)} biomass spent on continuing support.`);
  }
  for (const j of structures) {
   const title = `${ocean.siteName}: ${j.name}`;
   if (j.recoveryRemaining > 0) {
    const why = j.reason && !/^Recovery (work|needs)/.test(j.reason) ? j.reason : '';
    add('ocean',j.id,title,why || 'Paid recovery needs allocated power and attention.',workStatus(why),why?94:36,ocean.siteId);
   } else if (j.status==='suspended' || j.stormDue || j.pursuitStale) add('ocean',j.id,title,j.reason || (j.stormDue?'Storm braces need repair. Review the local repair cost or retire the equipment.':'The moving food band needs a new sounding. Review resurvey costs or retire the equipment.'),'blocked',93,ocean.siteId);
   else if (j.status==='building') add('ocean',j.id,title,j.reason || 'The funded equipment needs construction power and continuing support.',workStatus(j.reason),j.reason?91:33,ocean.siteId);
   if (Number.isFinite(j.completedAt)) receipt('ocean',`${j.id}:built`,ocean.siteId,j.completedAt,`${ocean.siteName}: ${j.name} completed; ${number(j.cost)} biomass committed to equipment.`);
   if (j.status==='lost') receipt('ocean',`${j.id}:lost`,ocean.siteId,j.endedAt,`${ocean.siteName}: ${j.name} was lost, including ${number(j.lostReserve)} biomass of sealed supplies.`);
   if (j.status==='retired') receipt('ocean',`${j.id}:retired`,ocean.siteId,j.endedAt,`${ocean.siteName}: ${j.name} retired; ${number(j.refund)} biomass returned to the gateway.`);
  }
  const arrangement = list(ocean.commitments?.offers).find(o=>!currentReason(o.disabledReason) && habitats.some(h=>h.id===o.habitatId && h.surveyed));
  if (arrangement && !structures.some(j=>j.status==='building')) add('ocean',`choice:${arrangement.id}`,`${ocean.siteName}: ${arrangement.name}`,'Review how to live in these surveyed waters and the support the arrangement will need.','ready',68,ocean.siteId);
  if (!arrangement && !jobs.some(j=>['building','blocked'].includes(j.status))) {
   const h = habitats.find(h=>known(h) && list(h.offers).some(o=>!currentReason(o.disabledReason)));
   if (h) add('ocean',h.id,`${ocean.siteName}: ${h.name}`,'Review the next funded preparation or observation.','ready',55,ocean.siteId);
   else if (!jobs.length && habitats.some(h=>list(h.offers).some(o=>o.kind==='survey' && !currentReason(o.disabledReason)))) add('ocean','first',`${ocean.siteName}: a first sounding`,'Review a reachable coastal sounding and its support costs.','ready',40,ocean.siteId);
  }
 }
 const body = view.bodyPlans;
 if (body && knownSite(s,body.siteId)) {
  const plans = list(body.plans);
  section('body','Body arrangements',plans.length);
  const bodySection=result.sections.find(x=>x.system==='body');
  if(bodySection){
   const counts=[['installed',plans.filter(p=>p.installed).length],['growing',plans.filter(p=>!p.installed&&p.pending).length],['optional',plans.filter(p=>!p.installed&&!p.pending&&!p.futureReason).length],['future',plans.filter(p=>!p.installed&&!p.pending&&p.futureReason).length]];
   bodySection.countLabel=counts.filter(([,count])=>count).map(([label,count])=>`${count} ${label}`).join(' · ');
  }
  // A catalog prerequisite is not a broken commitment. Building a feeder also
  // does not select every arrangement that happens to need one. Only paid
  // restructuring and actually installed layouts belong in urgent guidance.
  const nativeBody=view.lifeBody?.siteId===body.siteId?view.lifeBody:null;
  for(const option of list(nativeBody?.options).filter(o=>o.installed)){
   const why=option.activeReason || (option.renewalNeeded?option.renewalReason:'');
   if(why)add('body',`installed:${option.id}`,`${body.siteName}: ${option.name}`,why,'blocked',86,body.siteId);
  }
  const jobs=list(nativeBody?.jobs).filter(j=>j.siteId===body.siteId&&['building','blocked'].includes(j.status));
  for(const job of jobs){
   const why=job.reason || (job.renewalNeeded?job.renewalReason:'');
   add('body',`job:${job.id}`,`${body.siteName}: ${job.name}`,why || 'The paid arrangement needs supplied construction work.',workStatus(why),why?85:35,body.siteId);
  }
  // Some compact projections carry the paid-plan flag without native job rows.
  for(const p of plans.filter(p=>p.pending&&!jobs.some(j=>j.specializationId===p.specializationId)))
   add('body',p.id,`${body.siteName}: ${p.name}`,'The paid arrangement is taking shape.',workStatus(''),35,body.siteId);
 }
 // Read already-projected commitments only; a guidance row never requotes
 // native work or reveals a disconnected programme's live state.
 for(const [key,label] of [['migrationCampaign','Migration'],['cooperationProgrammes','Cooperation'],['dominionCampaigns','Dominion'],['hungerUnification','Unification']]) {
  const programme=source[key];if(!programme||programme.visible===false)continue;
  const commitments=list(programme.campaigns||programme.programmes||programme.jobs||programme.waves);
  const pending=commitments.find(x=>x.information?.current!==false&&!['complete','completed','cancelled','withdrawn','lost'].includes(x.status||x.stage)&&(x.reason||list(x.actions).some(a=>a.ok&&!a.reason)));
  if(!pending)continue;
  candidates.push({id:`approach:${key}:${pending.id}`,system:'approaches',title:`${label}: ${pending.name||pending.title||'connected undertaking'}`,detail:pending.reason||'Review the next funded commitment and its consequences.',status:pending.reason?'blocked':'ready',priority:pending.reason?94:78,siteId:pending.siteId||null,tab:'life',section:'life-interlocking-approaches'});
 }
 candidates.sort((a,b)=>b.priority-a.priority || a.id.localeCompare(b.id,'en'));
 for (const section of result.sections) section.notice = candidates.find(p=>p.system===section.system && ['blocked','ready'].includes(p.status)) || null;
 result.pressures = candidates.slice(0,3);
 result.changes = receipts.sort((a,b)=>b.time-a.time || a.id.localeCompare(b.id,'en')).slice(0,3);
 result.visible = !!(result.pressures.length || result.changes.length);
 return result;
}
