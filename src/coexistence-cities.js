import { daughterAt } from './governance.js';
import { civicPowersActionQuote } from './civic-powers.js';
import { INSTITUTION_PROJECTS, institutionsEffects } from './institutions.js';
import { distributedBodyOperatingCount } from './distributed-body.js';
import { COEXISTENCE_CITY_RULES as R, COEXISTENCE_CITY_LEVELS as LEVELS, COEXISTENCE_CITY_PROMISES as PROMISES, COEXISTENCE_CITY_ALTERNATIVES as ALTERNATIVES, COEXISTENCE_CITY_SCENES as SCENES } from './coexistence-cities-content.js';

const PREFIX = 'life-coexistence-city-';
const rows = x => Array.isArray(x) ? x : [];
const at = (s,id) => rows(s.sites).find(t => t.id === (id?.id || id));
const now = s => s.elapsed || 0;
const model = s => s.coexistenceCities;
const city = (s,id) => rows(model(s)?.cities).find(c => c.siteId === id || c.id === id);
const charter = (s,c) => rows(s.civicPowers?.charters).find(x => x.id === c?.charterId);
const localCharter = (s,id) => rows(s.civicPowers?.charters).find(x => x.siteId === id && x.status !== 'withdrawn');
const institution = (s,c,kind) => rows(s.civicPowers?.institutions).find(i => i.charterId === c?.id && i.kind === kind);
const nativeProject = (s,c) => rows(s.institutions?.projects).find(p => p.id === c?.independence?.projectId);
const projectDef = id => INSTITUTION_PROJECTS.find(d => d.id === id);
const finite = (x,max=1e12) => typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= max;
const floor = t => Math.max(R.reserve, finite(t?.reserve) ? t.reserve : 0);
const current = (s,id,api) => !!at(s,id)?.discovered && typeof api.nativeTargetVisible === 'function' && api.nativeTargetVisible(s,id) === true;
const no = reason => ({ok:false,reason,message:reason});
const yes = (message='',rest={}) => ({ok:true,reason:'',message,...rest});
const copy = x => structuredClone(x);
const paidService = (f,id) => finite(f.siteRates?.[id]?.maintenanceFactor,1) && f.siteRates[id].maintenanceFactor >= .999 && (f.siteRates[id].service ?? 1) >= .999;
const repair = c => c?.repairs.find(r => r.completedAt === null);
const unresolved = c => c?.promises.some(p => p.status !== 'active') || c?.obstructions.some(o => o.repairedAt === null);
const kept = p => p.status === 'active' || p.status === 'repairing';
const finalWork = c => c.completedWorks.at(-1);
function ownReason(s,t,api) {
  if (!t?.owned || !t.discovered || t.ruined || !(t.health > 0) || t.owner === 'sibling' || daughterAt(s,t)) return 'Choose a surviving body under your actual command.';
  if (typeof api.authorityReason !== 'function') return 'The local authority check is unavailable.';
  return api.authorityReason(s,t) || '';
}
function civicReason(s,c,api) {
  const t=at(s,c.siteId), n=charter(s,c), reason=ownReason(s,t,api); if (reason) return reason;
  if (!n || n.siteId !== t.id || n.authority.civicId !== c.civicId || n.authority.owner !== t.owner || n.status !== 'active' || !n.funded || !(n.upkeepPaid > 0)) return 'Restore this exact paid civic charter and its real local services.';
  if (n.government === 'dominion' || t.administration === 'rule' || rows(s.forces?.occupations).some(o => o.siteId === t.id)) return 'An occupied population cannot consent to this civic integration.';
  if (s.hungerSovereignty?.government !== n.government || s.hungerSovereignty?.strategy !== n.feeding) return 'The founding charter no longer matches the actual government and feeding bargain.';
  if (!(t.population > 0) || t.owner !== c.civicId) return 'The charter needs its original surviving resident community.';
  if (!institution(s,n,'council')) return 'Delegate a real residents’ council within the existing charter first.';
  const homes=n.zones.find(z => z.kind === 'homes'), exit=n.zones.find(z => z.kind === 'passage');
  if (homes?.mode !== 'resident' || exit?.mode !== 'public') return 'Keep resident privacy and the protected public way out.';
  const out=at(s,n.exitId);
  if (!out || out.ruined || !rows(t.neighbors).includes(out.id) || !rows(out.neighbors).includes(t.id) || out.owner !== c.civicId || out.administration === 'rule' || daughterAt(s,out) || rows(s.forces?.occupations).some(o => o.siteId === out.id)) return 'The charter’s named neighboring exit no longer preserves independent civic authority.';
  return '';
}
function independent(s,c) {
  const p=nativeProject(s,c),d=projectDef(p?.kind),t=at(s,c?.siteId);
  return !!(p && d && p.siteId === c.siteId && p.actorId === c.civicId && p.status === 'active' && p.progress >= d.duration && p.upkeepPaid > 0 && p.arrears === 0 && p.uptime > 0 && t?.population > 0 && t.owner === c.civicId && t.administration !== 'rule' && institutionsEffects(s,t).supply >= d.supply && d.supply > 0);
}
function availableAlternative(s,c) {
  if (!c) return null;
  return rows(s.institutions?.projects).find(p => p.siteId === c.siteId && p.actorId === c.civicId && p.kind === ALTERNATIVES[c.civicId] && ['building','active','suspended'].includes(p.status));
}
function outstandingHarm(s,id) {
  return rows(s.dominion?.jobs).some(j => j.siteId === id && ['consume','appropriate'].includes(j.kind)) ||
    rows(s.mobility?.jobs).some(j => j.siteId === id && j.kind === 'strip') ||
    rows(s.hungerIncorporation?.jobs).some(j => j.siteId === id && !['complete','cancelled','lost'].includes(j.status) && (j.kind === 'feed' || j.coercive)) ||
    rows(s.hungerSwarm?.jobs).some(j => j.siteId === id && j.status === 'building' && ['harvest','convert','assimilate','breach'].includes(j.kind)) ||
    rows(s.hungerMinds?.jobs).some(j => j.siteId === id && j.status === 'building' && rows(s.hungerMinds?.people).some(r => r.id===j.personId && r.mode==='compelled')) ||
    rows(s.hungerDomains?.jobs).some(j => j.siteId === id && ['survey','foothold','working','returning'].includes(j.status) && ['harvest','convert'].includes(j.mode)) ||
    rows(s.projects).some(j => j.siteId === id && (['delegate','molt'].includes(j.kind) || j.kind === 'city' && ['consumed','claimed'].includes(j.target))) ||
    rows(s.strategicOperations?.jobs).some(j => j.sourceId === id && !['completed','cancelled','lost'].includes(j.status)) ||
    rows(s.forces?.operations).some(o => o.actorId === 'player' && o.targetId === id && o.kind !== 'defend' && ['moving','holding','fighting'].includes(o.status));
}
function log(s,c,kind,text,api) {
  const m=model(s); m.history.push({id:`coexistence-event-${++m.serial}`,siteId:c.siteId,kind,at:now(s),reportedAt:current(s,c.siteId,api)?now(s):null,text});
  m.history=m.history.slice(-R.history);
  if (current(s,c.siteId,api)) api.note?.(s,text,['breach','obstruction','interrupted'].includes(kind)?'warning':'story');
}
export const createCoexistenceCities = (s={}) => ({version:R.version,createdAt:now(s),lastTickAt:now(s),serial:0,cities:[],history:[]});
function makeCity(s,t,n) {
  const c={id:`coexistence-city-${++model(s).serial}`,siteId:t.id,charterId:n.id,civicId:n.authority.civicId,openedAt:now(s),level:null,completedAt:null,build:null,completedWorks:[],funded:false,upkeepPaid:0,serviceSeconds:0,arrears:0,withdrawnAt:null,independence:null,nativeStatus:null,obstructions:[],promises:[],repairs:[]};
  model(s).cities.push(c); return c;
}
function prospective(s,t) { const n=localCharter(s,t?.id); return {siteId:t?.id,charterId:n?.id,civicId:n?.authority.civicId}; }
function quoteNative(s,action,p,api,civic=false) {
  if (typeof (civic?api.command:api.nativeAction) !== 'function' || !civic && typeof api.nativeQuote !== 'function') return no('The native action gateway is unavailable.');
  const q=civic?civicPowersActionQuote(s,action,p,api):api.nativeQuote(s,action,p);
  if (!q?.ok) return no(q?.reason || q?.message || 'This work cannot begin.');
  if (!finite(q.cost) || q.duration != null && !finite(q.duration) || q.partnerCost != null && !finite(q.partnerCost)) return no('The cost or duration of this work could not be verified.');
  return {...q,nativeAction:action,nativePayload:copy(p),civic};
}
function baseQuote(s,action,p,api) {
  const kind=action.slice(PREFIX.length), c=city(s,p.siteId || p.id), t=at(s,c?.siteId || p.siteId), n=c?charter(s,c):localCharter(s,t?.id);
  let reason=!model(s)?'The prospective city record is unavailable.':s.ending?'This life has ended; its city accounts remain.':s.event || s.lifeStory?.pending || s.livingEarthStory?.pending?'Resolve the current direct decision first.':!current(s,t?.id,api)?'Obtain a current local report before changing this community.':ownReason(s,t,api);
  if (!reason && (api.coexistenceCitiesGuards !== true || api.coexistenceCitiesEffectsConnected !== true)) reason='Connect enforceable city promises and real local supply before funding this undertaking.';
  if (!reason && model(s).serial >= 1e9-4) reason='The bounded city record is full.';
  return {kind,c,t,n,reason,cost:0,duration:0,confirmation:null,nativeAction:null,nativePayload:null,civic:false};
}
export function coexistenceCitiesActionQuote(s,action,p={},api={}) {
  if (typeof action !== 'string' || !action.startsWith(PREFIX)) return null;
  const q=baseQuote(s,action,p,api), {kind,c,t,n}=q;
  if (q.reason) return {...no(q.reason),action,payload:copy(p),cost:0,duration:0,confirmation:null};
  let why='', cost=0, duration=0, native=null, confirmation=null;
  if (kind === 'charter') native=quoteNative(s,'civic-powers-charter',{siteId:t.id,exitId:p.exitId},api,true);
  else if (['council','science'].includes(kind)) native=quoteNative(s,'civic-powers-institution',{id:n?.id,kind,budget:250},api,true);
  else if (kind === 'build') {
    const d=Object.hasOwn(LEVELS,p.level)?LEVELS[p.level]:null;
    why=!d?'Choose a known depth of civic integration.':c?.withdrawnAt !== null && c?.withdrawnAt !== undefined?'This interface has already been dismantled. Its existing civic replacement retains the district.':c?.build?'Finish the paid local construction first.':!c && model(s).cities.length >= R.cities?'The bounded city record is full.':civicReason(s,c||prospective(s,t),api);
    if (!why && (c?.level?Object.keys(LEVELS).indexOf(p.level)!==Object.keys(LEVELS).indexOf(c.level)+1:p.level!=='outside')) why='Build the exterior interface first, then commission each deeper layer in order.';
    if (!why && p.level !== 'outside' && (!distributedBodyOperatingCount(s,t,'conduit') || !distributedBodyOperatingCount(s,t,'cortex'))) why='Deeper streets need awake local conduits and a functioning nerve chamber.';
    if (!why && p.level !== 'outside' && (!institution(s,n,'science') || !c?.funded || c?.serviceSeconds < 30)) why='Keep services running for thirty seconds and open a scientific inspection institute before moving deeper.';
    if (!why && p.level === 'deep' && !['homes','habitat','withdrawal'].every(k => c.promises.some(p => p.kind === k && p.status === 'active'))) why='Deep integration needs the three paid, currently kept local promises.';
    if (!why && unresolved(c)) why='Repair witnessed local harm before asking residents to integrate more deeply.';
    if (!why && outstandingHarm(s,t.id)) why='Resolve already-funded destructive or coercive work before building this shared district.';
    cost=d?.cost||0; duration=d?.duration||0;
  } else if (['support','tolerate'].includes(kind)) {
    why=c?.completedAt==null?'Commission the shared exterior service before opening its independence decision.':civicReason(s,c,api);
    if (!why && availableAlternative(s,c)) why='The district already has an independent civic project. Continue that work.';
    if (!why) {
      native=quoteNative(s,'civic-powers-priority',{id:institution(s,n,'council')?.id,priority:kind==='support'?'utilities':'independent-works'},api,true);
      const d=projectDef(ALTERNATIVES[c.civicId]); duration=d?.duration||0;
      if (native.ok && kind === 'tolerate' && (!d || !finite(s.campaign?.factions?.[c.civicId]?.biomass) || s.campaign.factions[c.civicId].biomass < d.cost)) why='The independent civic treasury cannot yet pay the ordinary project’s full cost.';
    }
  } else if (kind === 'obstruct') {
    const project=availableAlternative(s,c), source=at(s,p.sourceId || t.id);
    why=!c?.level?'Choose an actual joined civic district.':!project || project.status !== 'building'?'Only an actual paid civic project still under construction can be obstructed.':c.obstructions.length>=R.obstructions?'The bounded local conflict record is full.':c.obstructions.some(o => rows(s.forces?.operations).some(n => n.id===o.operationId && ['moving','fighting','holding'].includes(n.status)))?'The existing supplied contest is still underway.':!current(s,source?.id,api)?'Obtain a current report from the actual military support body.':ownReason(s,source,api);
    if (!why && c.promises.some(p => p.kind==='withdrawal' && kept(p))) why='Your supported-withdrawal promise protects the independent replacement. An explicit witnessed breach must precede an armed contest.';
    if (!why) {
      const groupIds=Array.isArray(p.groupIds)?[...p.groupIds]:rows(s.forces?.groups).filter(g => g.actorId==='player' && g.location?.kind==='site' && g.location.siteId===source.id && !g.operationId && g.readiness>=.35 && g.capital?.length && g.biomass>0).slice(0,2).map(g => g.id);
      native=quoteNative(s,'operation',{kind:'contest',sourceId:source.id,siteId:t.id,groupIds,support:p.support??60,withdrawAt:p.withdrawAt??.5},api);
      if (native.ok && rows(s.institutions?.projects).find(p => p.siteId===t.id && p.status==='building')?.id !== project.id) why='Another native project currently occupies the contest target; it cannot silently substitute for this independence project.';
      duration=120; confirmation='Commit formations and paid supply against the residents’ independent project. Local crews will withhold work. The fighting will decide whether construction stops.';
    }
  } else if (kind === 'promise') {
    const d=Object.hasOwn(PROMISES,p.kind)?PROMISES[p.kind]:null;
    why=!c?.level?'Commission an actual shared service before binding its future.':!d?'Choose a named local undertaking.':c.promises.some(x => x.kind===p.kind)?'This undertaking already exists; repair its recorded breach instead of replacing the promise.':civicReason(s,c,api);
    if (!why && (outstandingHarm(s,t.id) || s.hungerSovereignty?.pending?.kind==='strategy' && s.hungerSovereignty.pending.to==='conversion')) why='Finish or cancel the already-funded opposite undertaking first.';
    if (!why && p.kind==='habitat' && (s.campaign?.policies?.feed==='consume' || s.livingPlanet?.regions?.[t.id]?.policy==='strip' || s.lifePolitics?.policies?.harvest?.choice==='pulse' && s.lifePolitics.policies.harvest.targetId===t.id)) why='End destructive feeding and stripping before promising habitat preservation.';
    cost=d?.cost||0;
  } else if (kind === 'breach') {
    const promise=c?.promises.find(x => x.id===p.promiseId || x.kind===p.kind);
    why=!promise || !kept(promise)?'Choose one currently binding local promise.':repair(c)?'Finish the already-funded restitution before another decision about this promise.':promise.breachCount>=16?'This bounded promise history is full.':'';
    cost=R.breachCost; confirmation='Publicly break this exact promise. The local witness keeps the history and crews withhold ordinary work. Other civic rights and promises remain binding.';
  } else if (kind === 'restitution') {
    why=!c || !unresolved(c)?'There is no unresolved witnessed harm in this district.':repair(c)?'The paid repair and inspection interval is already underway.':c.repairs.length>=16?'The bounded local restitution record is full.':civicReason(s,c,api);
    if (!why && outstandingHarm(s,t.id)) why='End the actual harmful operation before beginning restitution.';
    if (!why && !c.funded && !independent(s,c)) why='Restore paid city service or a maintained independent replacement before residents inspect the repair.';
    if (!why && c.obstructions.some(o=>o.repairedAt===null) && !independent(s,c)) why='Restore an operating independent civic replacement before repairing the consequences of obstructing it.';
    if (!why && c.promises.some(p=>p.kind==='habitat' && p.status==='breached') && (s.campaign?.policies?.feed==='consume' || s.livingPlanet?.regions?.[t.id]?.policy==='strip' || s.lifePolitics?.policies?.harvest?.choice==='pulse' && s.lifePolitics.policies.harvest.targetId===t.id)) why='Restore bounded native harvesting before repairing the habitat promise.';
    cost=R.repairCost; duration=R.repairDuration;
  } else if (kind === 'withdraw') {
    why=!c?.level?'There is no commissioned alien interface to dismantle.':c.build?'Finish the already-paid construction first.':repair(c)?'Complete the promised restitution interval first.':'';
    if (!why && !independent(s,c) && c.promises.some(p=>p.kind==='withdrawal' && kept(p))) why='Keep support until the native independent civic replacement actually operates.';
    cost=R.withdrawalCost; duration=R.withdrawalDuration;
    confirmation=independent(s,c)?null:'Dismantle the alien interface while residents still lack an operating independent civic replacement. Their population stays in place and the missing supply is real.';
  } else why='Choose a supported city decision.';
  if (native) { why ||= native.reason; cost=native.cost||0; duration=duration || native.duration || 0; }
  if (!why && !native && (!finite(t.biomass) || !finite(s.stats?.spent) || t.biomass+1e-8<floor(t)+cost)) why=`Keep ${cost} local biomass above the ${floor(t)} protected reserve.`;
  if (!finite(cost) || !finite(duration)) why='The exact local price or duration is unavailable.';
  return {ok:!why,reason:why,message:why,action,payload:copy(p),kind,siteId:t.id,cost,duration,confirmation,partnerCost:native?.partnerCost||0,nativeAction:native?.nativeAction||null,nativePayload:native?.nativePayload||null,civic:native?.civic||false};
}
function markBreach(s,c,p,reason,api) {
  if (!kept(p)) return;
  p.status='breached';p.brokenAt=now(s);p.breachCount=Math.min(16,p.breachCount+1);p.reason=reason;
  log(s,c,'breach',`${at(s,c.siteId).name}: the resident council witnesses a broken undertaking to ${PROMISES[p.kind].name.toLowerCase()}. ${reason}`,api);
}
function bindAlternative(s,c,p,choice,api) {
  if (!p || c.independence?.projectId===p.id) return;
  c.independence={projectId:p.id,kind:p.kind,choice,at:now(s)};c.nativeStatus=p.status;
  log(s,c,'independence',`${at(s,c.siteId).name}: ${projectDef(p.kind).name} remains owned and maintained by its actual civic institution. ${choice==='existing'?'Its earlier native funding is acknowledged; no new construction is claimed.':'Its ordinary native material is committed; the new plant is not operating yet.'}`,api);
}
export function coexistenceCitiesAction(s,action,p={},api={}) {
  const q=coexistenceCitiesActionQuote(s,action,p,api); if (!q || !q.ok) return q;
  if (q.confirmation && p.confirm !== true) return no(q.confirmation+' Confirm this exact decision to proceed.');
  const t=at(s,q.siteId);let c=city(s,q.siteId);
  if (q.nativeAction) {
    const before=new Set(rows(s.institutions?.projects).map(p=>p.id));
    const result=q.civic?api.command(s,q.nativeAction,q.nativePayload):api.nativeAction(s,q.nativeAction,q.nativePayload);
    if (!result?.ok) return result || no('This decision could not be carried out.');
    if (['support','tolerate'].includes(q.kind)) {
      const id=result.nativeId||result.projectId, project=rows(s.institutions?.projects).find(p=>p.id===id);
      if (!project || before.has(project.id) || project.siteId!==c.siteId || project.actorId!==c.civicId || project.kind!==ALTERNATIVES[c.civicId] || project.startedAt!==now(s) || project.status!=='building' || project.paid.player+project.paid.institution!==projectDef(project.kind).cost) throw Error('City independence requires the exact newly paid native project receipt.');
      bindAlternative(s,c,project,q.kind==='support'?'supported':'tolerated',api);
    }
    if (q.kind==='obstruct') {
      const op=rows(s.forces?.operations).find(o=>o.id===result.operationId), project=availableAlternative(s,c);
      if (!op || op.actorId!=='player' || op.kind!=='contest' || op.targetId!==c.siteId || op.targetProjectId!==project?.id || op.initialSupport!==q.cost || op.startedAt!==now(s)) throw Error('City obstruction requires its exact paid native force and project receipt.');
      if (c.independence?.projectId!==project.id) bindAlternative(s,c,project,'existing',api);
      c.obstructions.push({operationId:op.id,projectId:project.id,at:now(s),repairedAt:null});
      log(s,c,'obstruction',`${t.name}: armed groups commit ${op.initialSupport} supply against the independent civic plant. Residents witness the coercion. Construction continues unless the armed operation stops it.`,api);
    }
    return {...result,cityId:c?.id||null};
  }
  // Every fallible guard/quote has completed before the one exact local debit.
  t.biomass-=q.cost;s.stats.spent+=q.cost;
  if (q.kind==='build') {
    if (!c) c=makeCity(s,t,localCharter(s,t.id));
    c.build={kind:p.level,cost:q.cost,duration:q.duration,progress:0,startedAt:now(s)};
    log(s,c,'construction',`${t.name}: ${q.cost} local biomass funds ${LEVELS[p.level].name.toLowerCase()}. Actual supported construction must finish before any added supply is available.`,api);
    const existing=availableAlternative(s,c);if(existing)bindAlternative(s,c,existing,'existing',api);
  } else if (q.kind==='promise') {
    c.promises.push({id:`coexistence-promise-${++model(s).serial}`,kind:p.kind,status:'active',madeAt:now(s),paid:q.cost,witnessId:t.id,brokenAt:null,breachCount:0,reason:'',repairedAt:null});
    log(s,c,'promise',`${t.name}: the council records a paid undertaking to ${PROMISES[p.kind].name.toLowerCase()}. Its restrictions bind this exact footprint.`,api);
  } else if (q.kind==='breach') markBreach(s,c,c.promises.find(x=>x.id===p.promiseId||x.kind===p.kind),'The host openly withdraws the promise after paying the public breach cost.',api);
  else if (q.kind==='restitution') {
    c.repairs.push({cost:q.cost,duration:q.duration,progress:0,startedAt:now(s),completedAt:null});
    for(const p of c.promises)if(p.status==='breached')p.status='repairing';
    log(s,c,'restitution',`${t.name}: ${q.cost} local biomass funds repair and ${q.duration} seconds of maintained resident inspection. The promises bind again now; local withholding ends only after the work.`,api);
  } else if (q.kind==='withdraw') {
    c.build={kind:'withdraw',cost:q.cost,duration:q.duration,progress:0,startedAt:now(s)};
    log(s,c,'withdrawal',`${t.name}: paid crews begin dismantling the alien interface. The civic plant remains locally owned. Residents keep their own agreements.`,api);
  }
  return yes('',{cityId:c.id});
}

function auditPromises(s,c,api) {
  const t=at(s,c.siteId),n=charter(s,c);
  // A dated breach needs an actual civic witness, not the player's omniscience.
  const witness=t?.population>0 && t.owner===c.civicId ? t : api.humanAgendaObserver?.(s,c.civicId,c.siteId);
  if (!witness) return false;
  let violated=false;
  for (const p of c.promises.filter(kept)) {
    let why='';
    if (p.kind==='homes' && (n?.zones.find(z=>z.kind==='homes')?.mode!=='resident' || rows(s.lifeAccount?.receipts).some(e=>e.siteId===c.siteId && e.at>=(p.repairedAt??p.madeAt) && (e.at>(p.repairedAt??p.madeAt)) && (e.outcome==='consumed' || e.outcome==='converted-living' && e.coercive)))) why='The resident boundary or an actual people-event receipt contradicts the home exclusion.';
    if (p.kind==='habitat' && (s.campaign?.policies?.feed==='consume' || s.livingPlanet?.regions?.[c.siteId]?.policy==='strip' || s.lifePolitics?.policies?.harvest?.choice==='pulse' && s.lifePolitics.policies.harvest.targetId===c.siteId)) why='Actual destructive feeding or stripping replaced the promised bounded harvest.';
    if (p.kind==='withdrawal' && !independent(s,c)) {
      const out=at(s,n?.exitId),cut=rows(s.livingConflict?.cuts).some(x=>x.status==='severed'&&[x.fromId,x.toId].includes(c.siteId)&&[x.fromId,x.toId].includes(n?.exitId));
      if (c.arrears>=30 || c.withdrawnAt!==null || !t?.owned || !out || out.ruined || cut || out.owner!==c.civicId || out.administration==='rule') why='Promised support or the actual protected exit failed before a maintained independent replacement existed.';
    }
    if (why) {violated=true;if(p.status==='active')markBreach(s,c,p,why,api);}
  }
  return violated;
}
export function coexistenceCitiesTick(s,f={},dt=0,api={}) {
  const m=model(s);if(!m || s.ending || !finite(dt,1e6) || dt<=0)return;
  const elapsed=Math.min(dt,Math.max(0,now(s)-m.lastTickAt));if(elapsed<=0)return;m.lastTickAt=now(s);
  for(const c of m.cities) {
    const t=at(s,c.siteId),why=civicReason(s,c,api),wasFunded=c.funded;
    const ready=!why && paidService(f,c.siteId), d=LEVELS[c.level];
    c.funded=false;
    if(d && c.withdrawnAt===null) {
      const due=d.upkeep*elapsed;
      if(ready && finite(t.biomass) && finite(s.stats?.spent) && t.biomass+1e-8>=floor(t)+due) {
        t.biomass-=due;s.stats.spent+=due;c.upkeepPaid+=due;c.serviceSeconds+=elapsed;c.arrears=0;c.funded=true;
      } else c.arrears=Math.min(1e9,c.arrears+elapsed);
      if(wasFunded&&!c.funded)log(s,c,'interrupted',`${t.name}: extra city supply stops because its actual charter, local service or paid maintenance is unavailable. The inhabitants remain in the native census.`,api);
    }
    if(c.build && (c.build.kind==='withdraw' ? !ownReason(s,t,api)&&paidService(f,c.siteId) : ready) && (!c.level || c.funded || c.build.kind==='withdraw')) {
      c.build.progress=Math.min(c.build.duration,c.build.progress+elapsed);
      if(c.build.progress>=c.build.duration) {
        const w={...c.build,endedAt:now(s)};c.completedWorks.push(w);c.build=null;
        if(w.kind==='withdraw'){c.level=null;c.funded=false;c.withdrawnAt=now(s);log(s,c,'withdrawn',`${t.name}: the paid interface dismantling finishes. Its alien energy contribution ends; the real civic plant and native population continue on their own ledgers.`,api);}
        else {c.level=w.kind;c.completedAt=now(s);c.funded=false;log(s,c,'commissioned',`${t.name}: ${LEVELS[c.level].name.toLowerCase()} is built. ${LEVELS[c.level].scene} Its ${LEVELS[c.level].supply} extra local energy begins with the next fully paid maintenance interval.`,api);}
      }
    }
    const existing=availableAlternative(s,c);if(existing && (!c.independence || !['building','active','suspended'].includes(nativeProject(s,c)?.status)))bindAlternative(s,c,existing,'existing',api);
    const p=nativeProject(s,c),status=p?(independent(s,c)?'operating':p.status):c.independence?'unavailable':null;
    if(status!==c.nativeStatus) {
      c.nativeStatus=status;
      if(status==='operating')log(s,c,'independent-operation',`${t.name}: residents now maintain ${projectDef(p.kind).name.toLowerCase()} from their real civic treasury. Essential services have an independent replacement; the alien interface can be dismantled without calling dependence consent.`,api);
      else if(c.independence && ['suspended','disrupted','abandoned','unavailable'].includes(status))log(s,c,'independence-interrupted',`${t.name}: the native independent undertaking is ${status}. Its lost material and still-located residents remain with their ordinary owners.`,api);
    }
    const violated=auditPromises(s,c,api);
    const r=repair(c);
    if(r && !violated && (c.funded || independent(s,c)) && ready && !outstandingHarm(s,c.siteId) && (!c.obstructions.some(o=>o.repairedAt===null) || independent(s,c)) && !c.promises.some(p=>p.status==='breached')) {
      r.progress=Math.min(r.duration,r.progress+elapsed);
      if(r.progress>=r.duration) {
        r.completedAt=now(s);
        for(const p of c.promises)if(p.status==='repairing'){p.status='active';p.repairedAt=now(s);p.reason='The paid maintained repair finished. The dated breach remains in the public history.';}
        for(const o of c.obstructions)if(o.repairedAt===null)o.repairedAt=now(s);
        log(s,c,'repaired',`${t.name}: residents complete the paid repair and inspection interval. Their local industrial withholding ends. The original breach, military commitment and material costs remain recorded.`,api);
      }
    }
  }
  // A disconnected body may have civic witnesses, but reports travel only when
  // the native information owner says this place is current again.
  for(const e of m.history)if(e.reportedAt===null && current(s,e.siteId,api))e.reportedAt=now(s);
}
export function coexistenceCitiesEffects(s,site,api={}) {
  const c=city(s,typeof site==='string'?site:site?.id),t=at(s,site);let supply=0,industryMultiplier=1,reason='';
  if(!c)return {supply,industryMultiplier,reason};
  if(c.level && c.funded && c.upkeepPaid>0 && c.serviceSeconds>0 && c.withdrawnAt===null && !civicReason(s,c,api))supply=LEVELS[c.level].supply;
  if(unresolved(c) && t?.population>0 && t.owner===c.civicId){industryMultiplier=.75;reason='Resident crews withhold a quarter of their existing industrial work over witnessed unresolved harm.';}
  return {supply,industryMultiplier,reason};
}
function commandSite(s,action,p) {
  if(action.startsWith('civic-powers-'))return rows(s.civicPowers?.charters).find(c=>c.id===p.id)?.siteId || rows(s.civicPowers?.institutions).map(i=>({i,c:rows(s.civicPowers?.charters).find(c=>c.id===i.charterId)})).find(x=>x.i.id===p.id)?.c?.siteId || p.siteId || s.selectedSite;
  if(action==='institution-withdraw')return rows(s.institutions?.projects).find(j=>j.id===p.id)?.siteId;
  if(action.startsWith('life-world-mind-'))return rows(s.hungerMinds?.people).find(r=>r.id===p.id)?.siteId || p.siteId || s.selectedSite;
  if(action.startsWith('life-incorporation-'))return rows(s.hungerIncorporation?.batches).find(b=>b.id===p.batchId)?.siteId || p.siteId || s.selectedSite;
  if((action==='choice'&&s.event?.id==='city_crisis')||(action==='event'&&p.id==='city_crisis'))return 'metropolis';
  return p.siteId || p.targetId || p.sourceId || s.selectedSite;
}
/** A pure narrowing gate, including nested native commands. Never quotes or
 * dispatches another action; therefore safe inside the native quote gateway. */
export function coexistenceCitiesGuard(s,action,p={},api={}) {
  if(typeof action!=='string' || action.startsWith(PREFIX) || !model(s))return '';
  const id=commandSite(s,action,p),globalConsume=action==='policy-feed' && (p.id==='consume'||p.policy==='consume') || action==='life-hunger-policy-strategy' && p.id==='conversion';
  const destructive=['feed','dominion-consume','dominion-appropriate','mobility-strip','life-incorporation-feed','life-world-mind-end','life-hunger-swarm-convert','life-hunger-swarm-harvest','life-hunger-swarm-assimilate','life-hunger-swarm-breach','life-hunger-marine-harvest','life-hunger-marine-convert'].includes(action) || action==='life-hunger-domain-start'&&['harvest','convert'].includes(p.mode);
  const forced=action==='life-incorporation-incorporate'&&p.mode==='forced' || action==='life-world-mind-preserve'&&p.mode==='compelled' || action==='life-world-mind-transfer'&&rows(s.hungerMinds?.people).find(r=>r.id===p.id)?.mode==='compelled';
  const strip=action==='life-planet-policy'&&p.policy==='strip' || action==='life-politics-policy'&&p.id==='harvest'&&p.choice==='pulse';
  const leaving=['molt','ark-mobilize','fleet-mobilize','strategic-withdrawal'].includes(action);
  const attack=action==='operation'&&p.kind!=='defend'||['life-conflict-sever','life-conflict-organ','life-conflict-reclaim'].includes(action);
  for(const c of model(s).cities) {
    const n=charter(s,c), local=id===c.siteId, exitAttack=attack && (id===n?.exitId || p.connectionId===n?.exitId || p.connectionId===c.siteId);
    for(const vow of c.promises.filter(kept)) {
      let conflicts=false;
      if(vow.kind==='homes' && local)conflicts=destructive||forced || action==='civic-powers-zone'&&p.zoneId==='homes'&&p.mode!=='resident' || ['choice','event'].includes(action)&&['consume','claim'].includes(p.choice||p.id);
      if(vow.kind==='habitat')conflicts=globalConsume || local&&(destructive||strip);
      if(vow.kind==='withdrawal') {
        conflicts=exitAttack || local&&attack;
        if(local && !independent(s,c))conflicts ||= leaving || action==='civic-powers-withdraw' || action==='civic-powers-zone'&&p.zoneId==='passage'&&p.mode!=='public';
        if(action==='institution-withdraw' && p.id===c.independence?.projectId && c.withdrawnAt!==null)conflicts=true;
      }
      if(conflicts)return `The witnessed undertaking “${PROMISES[vow.kind].name}” still binds ${at(s,c.siteId)?.name||'this district'}. Keep it or explicitly record its costly breach first. Other owners retain their own rights.`;
    }
  }
  return '';
}
function sceneFor(s,c) {
  if(!c)return SCENES.proposal;
  if(repair(c))return SCENES.repairing;
  if(unresolved(c))return SCENES.breach;
  if(c.withdrawnAt!==null)return SCENES.withdrawn;
  if(c.build)return SCENES.building;
  if(c.level&&!c.funded)return SCENES.interrupted;
  if(independent(s,c))return SCENES.autonomous;
  if(c.level&&!c.independence)return SCENES.independence;
  return c.level?{title:LEVELS[c.level].name,text:LEVELS[c.level].scene}:SCENES.proposal;
}
function actionView(s,kind,p,label,api) {
  const action=PREFIX+kind,q=coexistenceCitiesActionQuote(s,action,p,api);
  return {action,payload:copy(p),label,ok:q.ok,reason:q.reason,cost:q.cost,duration:q.duration,confirmation:q.confirmation,...(q.partnerCost?{partnerCost:q.partnerCost}:{} )};
}
export function coexistenceCitiesView(s,api={}) {
  const m=model(s);if(!m)return {visible:false,sites:[],history:[]};
  const sites=[];
  for(const t of rows(s.sites)) {
    const c=city(s,t.id);if(!t.discovered || !c && !current(s,t.id,api) || !c && (!(t.population>0)||!t.owned||!ALTERNATIVES[t.owner]||(s.campaign?.act||1)<3))continue;
    const base={id:c?.id||t.id,siteId:t.id,siteName:t.name,current:current(s,t.id,api)};
    if(!base.current){sites.push({...base,description:'A current report is needed before this district’s services, residents or decisions can be inspected.',summary:'Current local report unavailable',metrics:[],jobs:[],actions:[],promises:[],independence:null,scene:null});continue;}
    const n=c?charter(s,c):localCharter(s,t.id),actions=[];
    if(!n)for(const id of rows(t.neighbors)){const out=at(s,id);if(out?.discovered&&out.owner===t.owner)actions.push(actionView(s,'charter',{siteId:t.id,exitId:id},`Agree a civic charter with an exit to ${out.name}`,api));}
    if(n&&!institution(s,n,'council'))actions.push(actionView(s,'council',{siteId:t.id},'Delegate the residents’ council',api));
    if(n&&!institution(s,n,'science'))actions.push(actionView(s,'science',{siteId:t.id},'Open a scientific inspection institute',api));
    if(c?.withdrawnAt==null&&!c?.build){const level=c?.level?Object.keys(LEVELS)[Object.keys(LEVELS).indexOf(c.level)+1]:'outside';if(level)actions.push(actionView(s,'build',{siteId:t.id,level},`Build ${LEVELS[level].name.toLowerCase()}`,api));}
    if(c?.completedAt!=null) {
      if(!availableAlternative(s,c)) {actions.push(actionView(s,'support',{siteId:t.id},'Help fund an independent civic replacement',api));actions.push(actionView(s,'tolerate',{siteId:t.id},'Let the council fund its independent replacement',api));}
      else if(availableAlternative(s,c)?.status==='building')actions.push(actionView(s,'obstruct',{siteId:t.id},'Commit force against the independent project',api));
      for(const [kind,d]of Object.entries(PROMISES))if(c.level&&!c.promises.some(p=>p.kind===kind))actions.push(actionView(s,'promise',{siteId:t.id,kind},d.name,api));
      for(const p of c.promises.filter(kept))actions.push(actionView(s,'breach',{siteId:t.id,promiseId:p.id},`Openly break: ${PROMISES[p.kind].name.toLowerCase()}`,api));
      if(unresolved(c))actions.push(actionView(s,'restitution',{siteId:t.id},'Fund repair and witnessed restitution',api));
      if(c.level&&!c.build)actions.push(actionView(s,'withdraw',{siteId:t.id},'Dismantle the alien interface',api));
    }
    const effects=coexistenceCitiesEffects(s,t,api),p=nativeProject(s,c),d=LEVELS[c?.level];
    const metrics=c?[{label:'Actual added local energy',value:effects.supply},{label:'City upkeep per second',value:d?.upkeep||0},{label:'Paid city upkeep',value:c.upkeepPaid},{label:'Maintained service seconds',value:c.serviceSeconds},{label:'Existing industrial work retained',value:`${effects.industryMultiplier*100}%`}]:[];
    if(c?.build)metrics.push({label:c.build.kind==='withdraw'?'Dismantling progress':'Construction progress',value:`${Math.floor(c.build.progress)} / ${c.build.duration} seconds`});
    if(repair(c))metrics.push({label:'Maintained restitution',value:`${Math.floor(repair(c).progress)} / ${repair(c).duration} seconds`});
    sites.push({...base,description:d?.description||'Shared streets and services can grow around your body. Residents keep their own civic institutions.',summary:c?.withdrawnAt!==null&&c?.withdrawnAt!==undefined?'Alien interface dismantled':c?.build?'Paid local work in progress':d?(c.funded?d.name:'City service interrupted'):'A local civic proposal',metrics,jobs:c?[...(c.build?[{id:`${c.id}-work`,name:c.build.kind==='withdraw'?'Dismantle the alien interface':LEVELS[c.build.kind].name,status:'building',reason:civicReason(s,c,api)||(!c.funded&&c.level?'Restore the city’s paid local maintenance to continue.':''),progress:c.build.progress,duration:c.build.duration}]:[]),...(repair(c)?[{id:`${c.id}-repair`,name:'Repair and resident inspection',status:'repairing',reason:!c.funded&&!independent(s,c)?'Restore paid local maintenance before inspection can continue.':'',progress:repair(c).progress,duration:repair(c).duration}]:[])]:[],scene:copy(sceneFor(s,c)),actions,
      promises:rows(c?.promises).map(p=>({id:p.id,name:PROMISES[p.kind].name,status:p.status,description:PROMISES[p.kind].description,breaches:p.breachCount,reason:p.reason})),
      independence:c?.independence?{name:projectDef(c.independence.kind).name,status:independent(s,c)?'operating':p?.status||'unavailable',description:independent(s,c)?'The council now maintains independent services. You can dismantle the alien interface while the district keeps running.':'The council must finish building the replacement and keep it supplied before it can take over.',projectId:c.independence.projectId}:null});
  }
  return {visible:sites.length>0,sites,history:copy(m.history.filter(e=>e.reportedAt!==null).map(({reportedAt,...e})=>e))};
}

/** A missing field is neutral migration. Present new-format state is never
 * repaired by inventing paid work, resident consent or a native receipt. */
export function restoreCoexistenceCities(raw,s={}) {
  if(raw===undefined)return createCoexistenceCities(s);
  const fail=()=>{throw Error('The lived civic district record is malformed.');};
  const shape=(x,keys)=>{const ks=keys.split(' ');if(!x||![Object.prototype,null].includes(Object.getPrototypeOf(x))||Object.keys(x).length!==ks.length||ks.some(k=>!Object.hasOwn(x,k)))fail();};
  const num=(x,max=1e12)=>{if(!finite(x,max))fail();};
  const integer=(x,max=1e9)=>{num(x,max);if(!Number.isSafeInteger(x))fail();};
  const text=(x,max=1200)=>{if(typeof x!=='string'||x.length>max)fail();};
  const choice=(x,values)=>{if(!values.includes(x))fail();};
  const list=(x,max)=>{if(!Array.isArray(x)||x.length>max)fail();};
  const date=(x,min=raw.createdAt)=>{num(x,now(s));if(x<min)fail();};
  const ids=new Set(),serials=new Set(),siteIds=new Set();
  const id=(x,prefix)=>{if(typeof x!=='string'||!new RegExp(`^${prefix}-[1-9][0-9]*$`).test(x))fail();const n=Number(x.slice(prefix.length+1));if(n>raw.serial||!Number.isSafeInteger(n)||ids.has(x)||serials.has(n))fail();ids.add(x);serials.add(n);};
  shape(raw,'version createdAt lastTickAt serial cities history');
  if(raw.version!==R.version)fail();date(raw.createdAt,0);date(raw.lastTickAt);integer(raw.serial);list(raw.cities,R.cities);list(raw.history,R.history);
  for(const c of raw.cities) {
    shape(c,'id siteId charterId civicId openedAt level completedAt build completedWorks funded upkeepPaid serviceSeconds arrears withdrawnAt independence nativeStatus obstructions promises repairs');
    id(c.id,'coexistence-city');const t=at(s,c.siteId),n=rows(s.civicPowers?.charters).find(n=>n.id===c.charterId);
    if(!t||siteIds.has(c.siteId)||!Object.hasOwn(ALTERNATIVES,c.civicId)||!s.campaign?.factions?.[c.civicId]||!n||n.siteId!==c.siteId||n.authority?.civicId!==c.civicId||c.openedAt<n.startedAt)fail();siteIds.add(c.siteId);date(c.openedAt);
    choice(c.level,[null,...Object.keys(LEVELS)]);if(typeof c.funded!=='boolean')fail();num(c.upkeepPaid);num(c.serviceSeconds,Math.max(0,now(s)-c.openedAt));num(c.arrears,1e9);
    list(c.completedWorks,4);list(c.obstructions,R.obstructions);list(c.promises,R.promises);list(c.repairs,16);
    let lastEnd=c.openedAt,lastLevel=null,withdrawnAt=null,completedAt=null;
    const work=(w,complete)=>{
      shape(w,`kind cost duration progress startedAt${complete?' endedAt':''}`);
      const d=w.kind==='withdraw'?{cost:R.withdrawalCost,duration:R.withdrawalDuration}:LEVELS[w.kind];if(!d)fail();
      if(w.cost!==d.cost||w.duration!==d.duration)fail();date(w.startedAt,c.openedAt);if(w.startedAt<lastEnd)fail();num(w.progress,w.duration);if(w.progress>now(s)-w.startedAt+1e-7)fail();
      if(w.kind==='withdraw'){if(!lastLevel||withdrawnAt!==null)fail();}else if(w.kind!==(lastLevel?Object.keys(LEVELS)[Object.keys(LEVELS).indexOf(lastLevel)+1]:'outside')||withdrawnAt!==null)fail();
      if(complete){date(w.endedAt,w.startedAt);if(w.progress!==w.duration||w.endedAt-w.startedAt+1e-7<w.duration)fail();lastEnd=w.endedAt;if(w.kind==='withdraw'){withdrawnAt=w.endedAt;lastLevel=null;}else {lastLevel=w.kind;completedAt=w.endedAt;}}
    };
    for(const w of c.completedWorks)work(w,true);if(c.build!==null)work(c.build,false);
    if(!c.completedWorks.length&&!c.build||c.level!==lastLevel||c.completedAt!==completedAt||c.withdrawnAt!==withdrawnAt||withdrawnAt!==null&&c.build!==null)fail();
    if(c.funded&&(!c.level||!c.upkeepPaid||!c.serviceSeconds||c.arrears>0)||!c.level&&(c.funded||c.arrears>0&&withdrawnAt===null))fail();
    if(c.upkeepPaid>c.serviceSeconds*LEVELS.deep.upkeep+1e-6||c.serviceSeconds>0&&c.upkeepPaid+1e-6<c.serviceSeconds*LEVELS.outside.upkeep)fail();
    if(c.independence!==null) {
      const r=c.independence;shape(r,'projectId kind choice at');date(r.at,c.openedAt);choice(r.choice,['supported','tolerated','existing']);if(r.kind!==ALTERNATIVES[c.civicId])fail();
      const p=rows(s.institutions?.projects).find(p=>p.id===r.projectId),d=projectDef(r.kind);
      if(!p||p.siteId!==c.siteId||p.actorId!==c.civicId||p.kind!==r.kind||p.startedAt>r.at||p.paid?.player+p.paid?.institution!==d.cost)fail();
      if(r.choice!=='existing' && r.at<(c.completedWorks[0]?.endedAt??now(s)+1))fail();
      if(r.choice==='supported'&&(!p.joint||p.paid.player!==Math.ceil(d.cost*.4)||p.startedAt!==r.at)||r.choice==='tolerated'&&(p.joint||p.paid.player!==0||p.startedAt!==r.at))fail();
    }
    choice(c.nativeStatus,[null,'building','active','operating','suspended','completed','disrupted','abandoned','unavailable']);if(!c.independence&&c.nativeStatus!==null)fail();
    const operationIds=new Set();
    for(const r of c.obstructions) {
      shape(r,'operationId projectId at repairedAt');date(r.at,c.openedAt);if(r.repairedAt!==null)date(r.repairedAt,r.at);
      const o=rows(s.forces?.operations).find(o=>o.id===r.operationId),p=rows(s.institutions?.projects).find(p=>p.id===r.projectId);
      if(operationIds.has(r.operationId)||!o||o.actorId!=='player'||o.kind!=='contest'||o.targetId!==c.siteId||o.targetProjectId!==r.projectId||o.startedAt!==r.at||!p||p.siteId!==c.siteId||p.actorId!==c.civicId||p.kind!==ALTERNATIVES[c.civicId]||p.startedAt>r.at||!(o.initialSupport>=20))fail();operationIds.add(r.operationId);
    }
    const kinds=new Set();
    for(const p of c.promises) {
      shape(p,'id kind status madeAt paid witnessId brokenAt breachCount reason repairedAt');id(p.id,'coexistence-promise');choice(p.kind,Object.keys(PROMISES));if(kinds.has(p.kind))fail();kinds.add(p.kind);date(p.madeAt,c.completedWorks[0]?.endedAt??now(s)+1);choice(p.status,['active','breached','repairing']);if(p.paid!==PROMISES[p.kind].cost||p.witnessId!==c.siteId)fail();integer(p.breachCount,16);text(p.reason);
      if(p.brokenAt!==null)date(p.brokenAt,p.madeAt);if(p.repairedAt!==null)date(p.repairedAt,p.madeAt);
      if((p.brokenAt===null)!==(p.breachCount===0)||p.status!=='active'&&(!p.breachCount||!p.reason)||p.breachCount===0&&(p.repairedAt!==null||p.reason)||p.breachCount>0&&p.status==='active'&&(p.repairedAt===null||p.repairedAt<p.brokenAt))fail();
    }
    let lastRepairEnd=c.openedAt,unfinished=0;
    for(const r of c.repairs) {
      shape(r,'cost duration progress startedAt completedAt');if(r.cost!==R.repairCost||r.duration!==R.repairDuration)fail();date(r.startedAt,lastRepairEnd);num(r.progress,r.duration);if(r.progress>now(s)-r.startedAt+1e-7)fail();
      if(r.completedAt!==null){date(r.completedAt,r.startedAt);if(r.progress!==r.duration||r.completedAt-r.startedAt+1e-7<r.duration||unfinished)fail();lastRepairEnd=r.completedAt;}else if(++unfinished>1)fail();
    }
    if(c.promises.some(p=>p.status==='repairing')&&!unfinished)fail();
    for(const p of c.promises)if(p.repairedAt!==null&&!c.repairs.some(r=>r.completedAt===p.repairedAt))fail();
    for(const o of c.obstructions)if(o.repairedAt!==null&&!c.repairs.some(r=>r.completedAt===o.repairedAt))fail();
  }
  let previous=raw.createdAt;
  for(const e of raw.history){shape(e,'id siteId kind at reportedAt text');id(e.id,'coexistence-event');if(!siteIds.has(e.siteId))fail();date(e.at,previous);previous=e.at;if(e.reportedAt!==null)date(e.reportedAt,e.at);choice(e.kind,['construction','independence','obstruction','promise','breach','restitution','withdrawal','interrupted','withdrawn','commissioned','independent-operation','independence-interrupted','repaired']);text(e.text,1600);}
  return copy(raw);
}
