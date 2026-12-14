import { groupsAvailable } from './forces.js';
import { HUMAN_AGENDA_ACTORS } from './human-agendas-content.js';
import { hungerIncorporationFeedQuote } from './hunger-incorporation.js';
import { SOCIETY_FAMILIES } from './evolution-society-content.js';
import { PREDATORY_CAMPAIGN_RULES as R, PREDATORY_CAMPAIGN_STAGES as STAGES, PREDATORY_INTERIOR_VOICES as VOICES } from './predatory-campaign-content.js';

const rows = x => Array.isArray(x) ? x : [];
const at = (s,id) => rows(s.sites).find(t => t.id === id);
const now = s => s.elapsed || 0;
const model = s => s.predatoryCampaign;
const campaigns = s => rows(model(s)?.campaigns);
const cohorts = s => rows(s.hungerIncorporation?.batches);
const jobs = s => rows(s.hungerIncorporation?.jobs);
const alive = b => ['supported','suspended'].includes(b?.status);
const occupation = (s,id) => rows(s.forces?.occupations).find(o => o.siteId === id && o.actorId === 'player');
const campaign = (s,id) => campaigns(s).find(c => c.id === id);
const visible = (s,id,api) => !!at(s,id)?.discovered && (api.nativeTargetVisible ? api.nativeTargetVisible(s,id) === true : !!at(s,id)?.owned);
const sum = xs => xs.reduce((a,b) => a+b,0);
const no = reason => ({ok:false,reason,message:reason});
const yes = data => ({ok:true,reason:'',message:'',...data});
const copy = x => structuredClone(x);
const event = (s,r,kind,referenceId=null,reason='') => {
  if (r.history.some(e => e.kind === kind && e.referenceId === referenceId) || r.history.length >= R.historyLimit) return;
  r.history.push({kind,at:now(s),referenceId,reason});
};
export const createPredatoryCampaign = (s={}) => ({version:1,serial:0,createdAt:now(s),lastTickAt:now(s),nextReviewAt:now(s)+R.reviewSeconds,campaigns:[],communities:[]});

function isolation(s,c) { return rows(s.livingConflict?.objectives).find(o => o.id === c.isolationId); }
function cut(s,c) { return rows(s.livingConflict?.cuts).find(r => r.objectiveId === c.isolationId && r.fromId === c.siteId && r.toId === c.connectionId); }
function assault(s,c) { return rows(s.forces?.operations).find(o => o.id === c.assaultId); }
function bindingJobs(s,c) { return c.bindings.filter(b => ['feed','incorporate'].includes(b.kind)).map(b => jobs(s).find(j => j.id === b.nativeId)).filter(Boolean); }
function captured(s,c) { const op=assault(s,c),o=occupation(s,c.siteId); return op?.status === 'won' && o && o.establishedAt >= op.startedAt && o.previousOwner === c.civicId; }
export function predatoryCampaignStage(s,c) {
  const i=isolation(s,c),a=assault(s,c),t=at(s,c.siteId);
  if (!i || ['interrupted','cancelled'].includes(i.status)) return 'interrupted';
  if (i.status !== 'completed') return 'isolation';
  if (!a) return cut(s,c)?.status === 'severed' ? 'defenses' : 'interrupted';
  if (['moving','holding','fighting'].includes(a.status)) return 'assault';
  if (!captured(s,c)) return 'interrupted';
  if (!c.decision) return 'decision';
  if (c.decision === 'preserve') {
    const q=s.hungerSovereignty?.tributes?.[c.siteId],r=s.dominion?.regions?.[c.siteId];
    return t?.population > 0 && t.industry > 0 && r?.termsAt >= c.decisionAt && q?.active && !q.pending && q.createdAt >= c.startedAt ? 'tributary' : 'administering';
  }
  const native=bindingJobs(s,c);
  if (native.some(j => j.status === 'building')) return 'processing';
  if (native.some(j => j.status === 'complete')) return c.decision === 'incorporate' ? 'interior' : 'aftermath';
  return 'decision';
}

/** Views only: these are native record projections, never an additive census. */
export function predatoryCampaignEvidence(s,siteId,after=0) {
  const receipts=rows(s.lifeAccount?.receipts).filter(e => e.siteId === siteId && e.at >= after);
  // Native campaign windows pin their claimed receipts. An arbitrary historical
  // cutoff inside an older aggregate is explicitly unknown, never interpolated.
  const archived=rows(s.lifeAccount?.resolvedArchive?.buckets).filter(b=>b.bodySiteId===siteId),exact=archived.every(b=>after<=b.firstAt||after>b.lastAt);
  const bs=cohorts(s).filter(b => b.siteId === siteId && alive(b));
  const originJobs=new Map(jobs(s).map(j => [j.id,j]));
  const supported=bs.filter(b => b.status === 'supported'),quota=s.hungerSovereignty?.tributes?.[siteId];
  return {
    consumed:exact?sum(receipts.filter(e => e.outcome === 'consumed').map(e => e.people))+sum(archived.filter(b=>b.firstAt>=after).map(b=>b.people)):null,
    converted:sum(receipts.filter(e => e.outcome === 'converted-living').map(e => e.people)),
    destroyed:sum(receipts.filter(e => ['destroyed','conversion-death'].includes(e.outcome)).map(e => e.people)),
    alive:sum(bs.map(b => b.count)),supported:sum(supported.map(b => b.count)),
    releasedAlive:sum(bs.filter(b => !b.coercive && originJobs.get(b.sourceJobId)?.coercive).map(b => b.count)),
    evacuated:sum(receipts.filter(e => e.outcome === 'evacuated').map(e => e.people)),
    population:at(s,siteId)?.population ?? null,industry:at(s,siteId)?.industry ?? null,
    food:sum(jobs(s).filter(j => j.siteId === siteId && j.kind === 'feed' && j.status === 'complete' && j.endedAt >= after).map(j => j.yielded)),
    tributePaid:quota?.paid || 0,tributeArrears:quota?.arrears || 0,
    sources:receipts.map(({sourceSystem,sourceId,eventId,outcome,people,at}) => ({sourceSystem,sourceId,eventId,outcome,people,at})),
    note:'Consumed, converted and moved are recorded events. Alive and released alive are current subsets of the local population. Movement and release do not add people.',
  };
}

function sourceFor(s,c,draft={}) {
  if (draft.sourceId) return draft.sourceId;
  if (c && at(s,c.siteId)?.owned && groupsAvailable(s,'player',null,c.siteId).some(g => g.readiness >= .35)) return c.siteId;
  return c?.sourceId || s.selectedSite;
}
function militaryPayload(s,c,draft={}) {
  const sourceId=sourceFor(s,c,draft);
  const groupIds=Array.isArray(draft.groupIds) ? [...draft.groupIds] : groupsAvailable(s,'player',null,sourceId).filter(g => g.readiness >= .35 && ['warden','colossus','burrower','stalker'].includes(g.formId)).slice(0,2).map(g => g.id);
  return {sourceId,groupIds,support:draft.support ?? 80,withdrawAt:draft.withdrawAt ?? .5};
}
function allowed(s) { return ['migratory','conversion'].includes(s.hungerSovereignty?.strategy) || s.hungerSovereignty?.government === 'dominion'; }
function nativeSpec(s,kind,p,c) {
  if (['begin','isolate'].includes(kind)) return {action:'life-conflict-sever',payload:{sourceId:kind==='isolate'?c.sourceId:p.sourceId,targetId:kind==='isolate'?c.siteId:p.siteId,connectionId:kind==='isolate'?c.connectionId:p.connectionId,groupIds:p.groupIds,support:p.support ?? 80,withdrawAt:p.withdrawAt ?? .5}};
  if (kind === 'regroup') return {action:'group-move',payload:{id:p.groupId,siteId:c.sourceId}};
  if (kind === 'assault') return {action:'operation',payload:{kind:'secure',sourceId:p.sourceId,siteId:c.siteId,groupIds:p.groupIds,support:p.support ?? 80,withdrawAt:p.withdrawAt ?? .5}};
  if (kind === 'preserve') return {action:'dominion-terms',payload:{siteId:c.siteId,terms:{service:'steady',extraction:15,autonomy:'local'}}};
  if (kind === 'quota') return {action:'life-hunger-policy-quota',payload:{siteId:c.siteId,amount:p.amount}};
  if (['feed','incorporate'].includes(kind)) return {action:`life-incorporation-${kind}`,payload:{siteId:c.siteId,count:p.count,confirm:p.confirm === true,...(kind === 'incorporate' ? {mode:'forced'} : {})}};
  if (['release','evacuate','coordinate','stop-coordinate'].includes(kind)) return {action:`life-incorporation-${kind}`,payload:{batchId:p.batchId,...(kind === 'evacuate' ? {targetId:p.targetId} : kind === 'coordinate' ? {institutionId:p.institutionId} : {})}};
  if (['mind-contact','mind-release','mind-transfer'].includes(kind)) return {action:`life-world-${kind}`,payload:{id:p.personId,...(kind === 'mind-transfer' ? {targetId:p.targetId,confirm:p.confirm === true} : {})}};
  return null;
}
export function predatoryCampaignActionQuote(s,action,p={},api={}) {
  if (typeof action !== 'string' || !action.startsWith('life-predatory-')) return null;
  const kind=action.slice('life-predatory-'.length),c=campaign(s,p.id),b=cohorts(s).find(b => b.id === p.batchId);
  let reason='';
  if (!model(s) || s.ending || s.event || s.lifeStory?.pending) reason='Resolve the current moment before committing this campaign.';
  else if (kind === 'begin') {
    const t=at(s,p.siteId),source=at(s,p.sourceId);
    if (!allowed(s)) reason='Choose a predatory feeding strategy or a Living Dominion before beginning this campaign.';
    else if (campaigns(s).length >= R.campaignLimit) reason='This life’s campaign record is full.';
    else if (!visible(s,p.siteId,api) || !visible(s,p.connectionId,api)) reason='Obtain current local knowledge of this community and its exact approach first.';
    else if (!source?.owned || !source.discovered || source.ruined || source.health <= 0) reason='Choose a surviving support body you actually command.';
    else if (!t?.owner || !s.campaign?.factions?.[t.owner] || t.owned || t.population <= 0) reason='Choose an independently held, living civic community.';
    else if (p.connectionId === p.sourceId) reason='Keep your actual attack approach open; isolate a different connection.';
    else if (campaigns(s).some(c => c.siteId === p.siteId)) reason='This community already has a campaign. Continue its existing commitments.';
  } else if (['isolate','assault','regroup','preserve','quota','feed','incorporate'].includes(kind)) {
    if (!c) reason='Choose an existing local campaign.';
    else if (!visible(s,c.siteId,api)) reason='Current local knowledge is required before issuing another order here.';
    else if (kind === 'isolate' && (c.decision || c.isolationIds.length >= 8 || isolation(s,c)?.status === 'active' || cut(s,c)?.status === 'severed' || ['moving','holding','fighting','won'].includes(assault(s,c)?.status) || at(s,c.siteId)?.owner !== c.civicId)) reason='Only an interrupted approach to the same independent community can be isolated again.';
    else if (kind === 'assault' && (c.assaultIds.length >= 8 || ['moving','holding','fighting','won'].includes(assault(s,c)?.status) || isolation(s,c)?.status !== 'completed' || cut(s,c)?.status !== 'severed')) reason='Finish the real isolation objective and keep that exact approach severed first.';
    else if (!['isolate','assault','regroup'].includes(kind) && !captured(s,c)) reason='Win the supplied assault and retain its real local occupation first.';
    else if (!['isolate','assault','regroup'].includes(kind) && c.bindings.length >= R.bindingLimit) reason='This campaign’s bounded commitment record is full.';
    else if (kind === 'regroup' && !rows(s.forces?.groups).some(g => g.id === p.groupId && g.actorId === 'player' && isolation(s,c)?.groupIds.includes(g.id))) reason='Choose an actual surviving formation from this isolation objective.';
    else if (kind === 'preserve' && c.decision && c.decision !== 'preserve') reason='This campaign already committed to its reviewed treatment of the community.';
    else if (kind === 'preserve' && c.decision === 'preserve' && s.dominion?.regions?.[c.siteId]?.termsAt >= c.decisionAt) reason='The paid preservation terms already took effect.';
    else if (kind === 'quota' && c.decision !== 'preserve') reason='Commit to preserving the community’s productive life first.';
    else if (kind === 'quota' && !(s.dominion?.regions?.[c.siteId]?.termsAt >= c.decisionAt)) reason='Finish the paid local service and production terms before imposing the quota.';
    else if (['feed','incorporate'].includes(kind) && c.decision && c.decision !== kind) reason='This campaign has a different standing commitment. Resolve its existing obligations instead of silently changing them.';
  } else if (['release','evacuate','coordinate','stop-coordinate'].includes(kind)) {
    if (!b || !alive(b)) reason='Choose an actual surviving incorporated community.';
    else if (!visible(s,b.siteId,api) || kind === 'evacuate' && !visible(s,p.targetId,api)) reason='Current knowledge of every affected home is required.';
  } else if (['mind-contact','mind-release','mind-transfer'].includes(kind)) {
    const r=rows(s.hungerMinds?.people).find(r => r.id === p.personId);
    if (!r || !visible(s,r.siteId,api) || kind === 'mind-transfer' && !visible(s,p.targetId,api)) reason='Choose an existing individual at a currently known home and destination.';
  } else reason='Choose a supported campaign or interior-life action.';
  const spec=reason ? null : nativeSpec(s,kind,p,c);
  if (!reason && (!spec || typeof api.nativeQuote !== 'function' || typeof api.nativeAction !== 'function')) reason='The required action controls are unavailable.';
  const native=!reason ? api.nativeQuote(s,spec.action,spec.payload) : null;
  if (!reason && !native?.ok) reason=native?.reason || native?.message || 'The responsible authority could not quote this exact commitment.';
  const cost=native?.cost ?? native?.support ?? (kind === 'quota' ? 30 : 0);
  return {ok:!reason,reason,message:reason,kind,siteId:c?.siteId || b?.siteId || p.siteId || null,campaignId:c?.id || null,nativeAction:spec?.action || null,nativePayload:spec ? copy(spec.payload) : null,cost,duration:native?.duration ?? null,native:native ? copy(native) : null};
}

export function predatoryCampaignAction(s,action,p={},api={}) {
  const q=predatoryCampaignActionQuote(s,action,p,api); if (!q || !q.ok) return q;
  const before={jobs:new Set(jobs(s).map(j => j.id)),terms:new Set(rows(s.dominion?.jobs).map(j => j.id))};
  const result=api.nativeAction(s,q.nativeAction,q.nativePayload);
  if (!result?.ok) return result || no('The responsible authority rejected this commitment.');
  const m=model(s); let c=campaign(s,p.id);
  if (q.kind === 'begin') {
    const i=rows(s.livingConflict?.objectives).find(o => o.id === result.objectiveId);
    if (!i || i.kind !== 'sever' || i.targetId !== p.siteId || i.connectionId !== p.connectionId) throw new Error('Campaign isolation requires the exact new native objective.');
    c={id:`predation-${++m.serial}`,siteId:p.siteId,sourceId:p.sourceId,connectionId:p.connectionId,civicId:at(s,p.siteId).owner,startedAt:now(s),isolationId:i.id,isolationIds:[i.id],assaultId:null,assaultIds:[],decision:null,decisionAt:null,bindings:[],history:[]};
    m.campaigns.push(c); event(s,c,'isolation-committed',i.id);
  } else if (q.kind === 'isolate') {
    const i=rows(s.livingConflict?.objectives).find(o=>o.id===result.objectiveId);
    if(!i || i.kind!=='sever' || i.targetId!==c.siteId || i.connectionId!==c.connectionId) throw new Error('A repeated isolation must have its exact new paid objective.');
    c.isolationId=i.id;c.isolationIds.push(i.id);event(s,c,'isolation-committed',i.id);
  } else if (q.kind === 'assault') {
    const o=rows(s.forces?.operations).find(o => o.id === result.operationId);
    if (!o || o.kind !== 'secure' || o.targetId !== c.siteId) throw new Error('Campaign assault requires the exact native operation.');
    c.assaultId=o.id;c.assaultIds.push(o.id); event(s,c,'assault-committed',o.id);
  } else if (['preserve','quota','feed','incorporate'].includes(q.kind)) {
    let nativeId=c.siteId;
    if (['feed','incorporate'].includes(q.kind)) nativeId=jobs(s).find(j => !before.jobs.has(j.id) && j.siteId === c.siteId && j.kind === q.kind)?.id;
    if (q.kind === 'preserve') nativeId=rows(s.dominion?.jobs).find(j => !before.terms.has(j.id) && j.siteId === c.siteId && j.kind === 'terms')?.id;
    if (!nativeId) throw new Error('Campaign treatment requires a concrete native commitment.');
    if (q.kind !== 'quota' && !c.decision) { c.decision=q.kind; c.decisionAt=now(s); }
    c.bindings.push({kind:q.kind,nativeId,at:now(s)}); event(s,c,`${q.kind}-committed`,nativeId);
  }
  return {...result,campaignId:c?.id || null};
}

function civicOrigin(s,b) {
  const j=jobs(s).find(j => j.id === b.sourceJobId),c=campaigns(s).find(c => c.bindings.some(r => r.nativeId === b.sourceJobId));
  return {siteId:j?.siteId || b.siteId,civicId:b.civicId || c?.civicId || null};
}
function reviewCommunity(s,r,api) {
  const b=cohorts(s).find(b => b.id === r.batchId); if (!b) return;
  if (!alive(b)) { event(s,r,'lost',b.id); return; }
  if (b.coercive) {
    event(s,r,'custody',b.id);
    if (!r.history.some(e => e.kind === 'resistance') && api.nativeCommunityResistance) {
      const result=api.nativeCommunityResistance(s,{batchId:b.id});
      if (result?.ok && result.nativeId) event(s,r,'resistance',result.nativeId);
    }
  }
  if (b.status === 'suspended') event(s,r,'support-interrupted',b.id);
  if (b.releasedAt !== null) event(s,r,'released',b.id);
  const departures=jobs(s).filter(j => j.batchId === b.id && j.kind === 'evacuate');
  for (const j of departures.filter(j => j.status === 'complete')) event(s,r,'departed',j.id);
  if (!b.coercive || r.attempts.length >= R.escapeAttempts || now(s) < r.nextAttemptAt || departures.some(j => j.status === 'building')) return;
  const origin=civicOrigin(s,b),destinations=rows(at(s,b.siteId)?.neighbors).map(id => at(s,id)).filter(t => t && t.owner === origin.civicId && t.administration !== 'rule' && !occupation(s,t.id));
  const offered=destinations.map(t => ({targetId:t.id,quote:api.nativeCommunityExitQuote?.(s,{batchId:b.id,targetId:t.id})}));
  const chosen=offered.find(x => x.quote?.ok),targetId=chosen?.targetId || offered[0]?.targetId || null;
  let reason=chosen ? '' : offered[0]?.quote?.reason || offered[0]?.quote?.message || 'No independently governed neighboring home with funded rescue transport is available.';
  let nativeId=null;
  if (chosen && api.nativeCommunityExit) {
    const result=api.nativeCommunityExit(s,{batchId:b.id,targetId});
    if (result?.ok) nativeId=result.jobId || result.nativeId || null;
    else reason=result?.reason || result?.message || 'The civic owner could not fund the exact physical departure.';
    if (result?.ok && !nativeId) throw new Error('An autonomous escape must return its authoritative recorded departure identity.');
  } else if (chosen) reason='The civic rescue authority is unavailable.';
  reason=String(reason).slice(0,1000);r.nextAttemptAt=now(s)+R.escapeWait;
  const prior=r.attempts.at(-1);
  // An unchanged blocked road is one continuing failed attempt. Keep the
  // bounded retry slot for a changed physical route, guard or civic budget.
  if (!nativeId && prior?.nativeId===null && prior.targetId===targetId && prior.reason===reason) return;
  r.attempts.push({at:now(s),targetId,nativeId,reason});
  event(s,r,nativeId ? 'escape-funded' : 'escape-blocked',nativeId || `attempt-${r.attempts.length}`,reason);
}

export function predatoryCampaignTick(s,forecast={},dt=0,api={}) {
  const m=model(s); if (!m || s.ending || !(dt > 0) || now(s) <= m.lastTickAt) return;
  m.lastTickAt=now(s); if (now(s) < m.nextReviewAt) return;
  m.nextReviewAt=now(s)+R.reviewSeconds;
  for (const c of campaigns(s)) {
    const i=isolation(s,c),a=assault(s,c);
    if (i?.status === 'completed') event(s,c,'isolation-completed',i.id);
    if (a?.status === 'won') event(s,c,'assault-completed',a.id);
    for (const j of bindingJobs(s,c).filter(j => j.status === 'complete')) event(s,c,`${j.kind}-completed`,j.id);
    if (predatoryCampaignStage(s,c) === 'tributary') event(s,c,'tribute-active',c.siteId);
  }
  for (const b of cohorts(s)) if (!m.communities.some(r => r.batchId === b.id) && m.communities.length < R.communityLimit) {
    const r={batchId:b.id,observedAt:now(s),nextAttemptAt:now(s)+R.escapeWait,attempts:[],history:[]};
    m.communities.push(r); event(s,r,'recognized',b.id);
  }
  // One review per elapsed interval, never replay a large offline jump as a
  // chain of rescue attempts or charge the same native departure repeatedly.
  for (const r of m.communities) reviewCommunity(s,r,api);
}

const historyText = {
  'isolation-committed':'Real formations and supply committed to the named junction.',
  'isolation-completed':'The supplied operation severed the reviewed connection.',
  'assault-committed':'A separate supplied assault committed to the actual community.',
  'assault-completed':'The supplied assault won. The residents and productive industry remained under a real occupation.',
  'preserve-committed':'Paid service and production terms committed to keeping the subject alive.',
  'quota-committed':'A finite quota administration was funded from the local body.',
  'tribute-active':'The paid quota entered force. Future payment still depends on real civic funds.',
  'feed-committed':'A reviewed number of actual people were reserved for irreversible feeding.',
  'feed-completed':'The paid feeding job completed, debiting real people and crediting only its recorded food.',
  'incorporate-committed':'Existing residents were reserved for compulsory living support.',
  'incorporate-completed':'The recorded community is alive inside paid support; its members still occupy the same census places.',
  recognized:'This existing community’s interior record begins. Its earlier identity and recorded history remain intact.',
  custody:'The community refuses to treat custody as permission to assign its work.',
  'support-interrupted':'Actual support was interrupted. The residents demand dependable service before new work.',
  released:'Compulsory custody ended. Support continues; the original coercion stays in the record.',
  departed:'A paid physical departure completed. Only its actual surviving passengers moved.',
  lost:'The recorded community no longer survives. This record cannot restore anyone.',
  'escape-funded':'An independent civic owner funded a real rescue departure.',
  'escape-blocked':'The community sought a physical way out, but the attempt could not obtain a safe funded route.',
  resistance:'The recorded community owner applied the community’s concrete resistance.',
};
function renderedHistory(history) { return history.map(e => ({...copy(e),text:`${historyText[e.kind] || 'An actual commitment changed.'}${e.reason ? ` ${e.reason}` : ''}`})); }
function actionRow(s,kind,p,label,api,confirmation='') {
  const action=`life-predatory-${kind}`,q=predatoryCampaignActionQuote(s,action,p,api);
  return {id:kind,label,action,payload:copy(p),ok:q?.ok === true,reason:q?.reason || '',cost:q?.cost ?? 0,currency:'biomass',duration:q?.duration ?? null,requiresConfirmation:!!confirmation,confirmation,...(q?.native?.count != null ? {people:q.native.count} : {})};
}
function metrics(e) {
  return [
    {id:'consumed',label:'People consumed',value:e.consumed,unit:'people',recorded:true,note:'Completed consumption receipts since this campaign began.'},
    {id:'other-deaths',label:'Other documented resident deaths',value:e.destroyed,unit:'people',recorded:true,note:'Recorded destruction and support deaths since this campaign began; excludes the separately shown consumption deaths.'},
    {id:'converted',label:'Living conversions',value:e.converted,unit:'people',recorded:true,note:'Cumulative completed conversion events; not a surviving-population total.'},
    {id:'alive',label:'Incorporated people alive here',value:e.alive,unit:'people',current:true,note:'A subset of this site’s existing population, including suspended support.'},
    {id:'released-alive',label:'Released survivors here',value:e.releasedAlive,unit:'people',current:true,note:'Living formerly coerced residents now out of custody; a subset of the living incorporated pool.'},
    {id:'evacuated',label:'Completed relocations from here',value:e.evacuated,unit:'people moved',recorded:true,note:'Movement events; never added to the population.'},
    {id:'population',label:'Residents still here',value:e.population,unit:'people',current:true,note:'Authoritative local census, already including living incorporated residents.'},
    {id:'food',label:'Food actually delivered',value:e.food,unit:'kg',recorded:true,note:'Actual feeding output; unfinished quoted yields do not count.'},
    {id:'tribute',label:'Tribute actually paid',value:e.tributePaid,unit:'kg',recorded:true,note:'Payments from the existing local civic treasury, over the quota’s recorded lifetime.'},
  ];
}
function campaignActions(s,c,api,draft) {
  const stage=predatoryCampaignStage(s,c),actions=[],base={id:c.id},military=militaryPayload(s,c,draft);
  if (['defenses','interrupted'].includes(stage) && !['moving','holding','fighting','won'].includes(assault(s,c)?.status)) {
    if (cut(s,c)?.status !== 'severed' && isolation(s,c)?.status !== 'active') actions.push(actionRow(s,'isolate',{...base,...military},'Recommit to the interrupted approach',api,`Commit ${military.groupIds.length} existing formations and ${military.support} biomass of supply to the same approach again. Prior losses remain.`));
    for (const g of groupsAvailable(s,'player',null,c.siteId).filter(g => isolation(s,c)?.groupIds.includes(g.id))) actions.push(actionRow(s,'regroup',{...base,groupId:g.id},'Return a surviving formation to its supply body',api));
    actions.push(actionRow(s,'assault',{...base,...military},'Commit the supplied assault',api,`Commit ${military.groupIds.length} existing formations and ${military.support} biomass of operational supply to taking ${at(s,c.siteId)?.name || 'this community'}. Actual battle losses and occupation apply.`));
  }
  if (['decision','aftermath','interior'].includes(stage)) {
    if (!c.decision) actions.push(actionRow(s,'preserve',base,'Preserve a productive tributary',api,'Fund 30 biomass of local administration with steady services, 15% extraction and local administration. Occupation continues; a separate quota still needs funding.'));
    const feed=hungerIncorporationFeedQuote(s,c.siteId),count=draft.count ?? Math.min(100,feed.maximum),meal=hungerIncorporationFeedQuote(s,c.siteId,count),industryPercent=at(s,c.siteId)?.population>0?100*count/at(s,c.siteId).population:0;
    if (!c.decision || c.decision === 'feed') actions.push(actionRow(s,'feed',{...base,count,confirm:true},`Consume ${count} actual residents`,api,`Irreversibly consume ${count} existing residents after paid processing. Pay ${meal.cost} biomass now; completion yields ${meal.yield} fictional food biomass and removes ${industryPercent.toFixed(1)}% of the community’s present industry. These people die, permanently reducing future productive life.`));
    const incorporated=draft.incorporateCount ?? Math.min(10,Math.max(1,at(s,c.siteId)?.population || 0));
    if (!c.decision || c.decision === 'incorporate') actions.push(actionRow(s,'incorporate',{...base,count:incorporated,confirm:true},`Retain ${incorporated} living residents within you`,api,`Impose custody on ${incorporated} actual residents and pay 100 biomass for living support. They remain people in the existing census and acquire continuing upkeep needs; they have not consented.`));
  }
  if (stage === 'administering') {
    if (!(s.dominion?.regions?.[c.siteId]?.termsAt >= c.decisionAt) && !rows(s.dominion?.jobs).some(j=>j.siteId===c.siteId)) actions.push(actionRow(s,'preserve',base,'Fund the interrupted preservation terms again',api));
    const amount=draft.amount ?? Math.max(1,Math.min(100,Math.floor((at(s,c.siteId)?.industry || 0)*.006*420*.15)));
    actions.push(actionRow(s,'quota',{...base,amount},`Fund a ${amount} biomass tribute quota`,api,`Pay 30 local biomass to administer a ${amount} biomass quota per feeding cycle. Collection transfers only actual civic treasury funds; arrears and resistance remain possible.`));
  }
  return actions;
}
function mindView(s,r,api) {
  const family=SOCIETY_FAMILIES.find(f => f.id === r.householdId),actions=[];
  if (['active','suspended'].includes(r.status)) {
    actions.push(actionRow(s,'mind-contact',{personId:r.id},'Fund private family contact',api));
    if (r.mode === 'compelled') actions.push(actionRow(s,'mind-release',{personId:r.id},'End this person’s compulsory custody',api));
    for (const t of rows(at(s,r.siteId)?.neighbors).map(id => at(s,id)).filter(t => t && visible(s,t.id,api))) actions.push(actionRow(s,'mind-transfer',{personId:r.id,targetId:t.id,confirm:true},`Move the existing household to ${t.name}`,api,r.mode === 'compelled' ? 'Forcibly relocate the existing supported individual, their adult companion and their actual chamber. The paid journey moves exactly two census places.' : 'Fund the existing household’s physical relocation with its supported chamber. Both existing adults move through the physical journey.'));
  }
  return {id:r.id,name:family?.elder || 'Existing supported individual',companion:family?.younger || null,status:r.status,mode:r.mode,siteId:r.siteId,householdId:r.householdId,scope:r.scope,contact:r.contact,history:copy(r.entries),actions,note:'This individual and their companion are existing household members, separately reserved from the incorporated cohort count.'};
}
function communityView(s,b,api) {
  const origin=civicOrigin(s,b),voice=VOICES[origin.civicId] || VOICES.unknown,r=rows(model(s)?.communities).find(r => r.batchId === b.id),actions=[];
  const occupied=!!occupation(s,b.siteId),demands=[];
  if (alive(b)) {
    if (b.coercive) { demands.push(voice.demand); actions.push(actionRow(s,'release',{batchId:b.id},'End the community’s compulsory custody',api)); }
    if (b.status === 'suspended') demands.push('Restore the actual upkeep and service energy supporting our lives.');
    if (occupied) demands.push('An occupation still controls this home. Release from custody alone does not restore independent government.');
    if (!b.coercive) demands.push('Ask our own civic institution before assigning a specific operating task.');
    if (b.operatingId) actions.push(actionRow(s,'stop-coordinate',{batchId:b.id},'End the agreed operating allocation',api));
    for (const t of rows(at(s,b.siteId)?.neighbors).map(id => at(s,id)).filter(t => t && visible(s,t.id,api))) actions.push(actionRow(s,'evacuate',{batchId:b.id,targetId:t.id},`Fund a physical exit to ${t.name}`,api));
    for (const p of rows(s.institutions?.projects).filter(p => p.siteId === b.siteId && p.joint)) actions.push(actionRow(s,'coordinate',{batchId:b.id,institutionId:p.id},'Ask the civic institution to share one operating task',api));
  }
  return {id:b.id,name:`Residents from ${at(s,origin.siteId)?.name || 'their recorded home'}`,siteId:b.siteId,siteName:at(s,b.siteId)?.name || 'Recorded home',originName:at(s,origin.siteId)?.name || 'Recorded home',identity:voice.identity,loyalty:origin.civicId ? `Their original civic affiliation remains ${HUMAN_AGENDA_ACTORS[origin.civicId]?.name || s.campaign?.factions?.[origin.civicId]?.name || 'their recorded civic community'}. No allegiance to you is inferred.` : 'Their prior identity survives; the recorded history does not establish a civic affiliation.',demands,alive:alive(b)?b.count:0,status:b.status,coercive:b.coercive,autonomy:b.coercive?'Compulsory custody':occupied?'Personal custody ended; occupation remains':'Free of compulsory custody',resistance:b.coercive?'Refusing forced labor; seeking a funded physical way out.':b.operatingId?'One specifically agreed operating task is active.':'No work is assigned without a new civic decision.',actions,attempts:copy(r?.attempts || []),history:renderedHistory(r?.history || []),people:rows(s.hungerMinds?.people).filter(p => p.siteId === b.siteId).map(p => mindView(s,p,api))};
}
export function predatoryCampaignView(s,api={},draft={}) {
  if (!model(s)) return {visible:false,targets:[],campaigns:[],communities:[]};
  const selected=at(s,draft.sourceId || s.selectedSite),source=selected?.owned && visible(s,selected.id,api) ? selected : rows(s.sites).find(t => t.owned && visible(s,t.id,api));
  const targets=allowed(s) && source ? rows(s.sites).filter(t => visible(s,t.id,api) && t.owner && s.campaign?.factions?.[t.owner] && !t.owned && t.population > 0 && !campaigns(s).some(c => c.siteId === t.id) && rows(source.neighbors).includes(t.id)).map(t => {
    const connections=rows(t.neighbors).filter(id => id !== source.id && visible(s,id,api)).map(id => ({id,name:at(s,id).name}));
    const military=militaryPayload(s,null,{...draft,sourceId:source.id}),payload={siteId:t.id,...military,connectionId:draft.connectionId || connections[0]?.id || null};
    return {id:t.id,sourceId:source.id,name:t.name,connections,begin:actionRow(s,'begin',payload,'Begin a staged campaign',api,`Commit ${military.groupIds.length} existing formations and ${military.support} biomass of supply to severing one approach to ${t.name}. Defenders retain their own forces and choices; capture requires a later assault.`)};
  }) : [];
  const current=campaigns(s).map(c => {
    const known=visible(s,c.siteId,api),stage=known?predatoryCampaignStage(s,c):'unreceived',stats=known?predatoryCampaignEvidence(s,c.siteId,c.startedAt):null;
    return {id:c.id,siteId:c.siteId,sourceId:c.sourceId,siteName:at(s,c.siteId)?.name || 'Recorded community',sourceName:at(s,c.sourceId)?.name || 'Recorded support body',stage,stageName:STAGES[stage].name,decision:c.decision,summary:STAGES[stage].text,reason:!known?'Current conditions require renewed local knowledge.':assault(s,c)?.reason || isolation(s,c)?.reason || '',stats,metrics:stats?metrics(stats):[],actions:known?campaignActions(s,c,api,draft):[],history:renderedHistory(known?c.history:c.history.filter(e=>e.kind.endsWith('-committed'))),startedAt:c.startedAt};
  });
  const communities=cohorts(s).filter(b => visible(s,b.siteId,api)).map(b => communityView(s,b,api));
  return {visible:!!(targets.length || current.length || communities.length),sourceId:source?.id || null,targets,campaigns:current,communities,rules:'Every military commitment, person, payment and physical departure is owned by its existing system. Narrative stages confer no population, material or authority.'};
}

/** Missing legacy state is neutral: no victories, historic allegiance or people
 * are reconstructed. Native owners must already have been restored first. */
export function restorePredatoryCampaign(raw,s,legacy=false) {
  if (raw === undefined && legacy) return createPredatoryCampaign(s);
  const fail=() => { throw new Error('Invalid prospective predatory campaign record.'); };
  const shape=(x,keys) => { const ks=keys.split(' '); if (!x || Object.getPrototypeOf(x) !== Object.prototype || Object.keys(x).length !== ks.length || ks.some(k => !Object.hasOwn(x,k))) fail(); };
  const number=(n,max=1e12) => { if (!Number.isFinite(n) || n < 0 || n > max) fail(); };
  const time=(n,min=0) => { number(n,now(s)); if (n < min) fail(); };
  const string=(v,max=1000) => { if (typeof v !== 'string' || v.length > max) fail(); };
  const site=id => { if (!at(s,id)) fail(); };
  const list=(v,limit) => { if (!Array.isArray(v) || v.length > limit) fail(); };
  shape(raw,'version serial createdAt lastTickAt nextReviewAt campaigns communities');
  if (raw.version !== 1 || !Number.isSafeInteger(raw.serial) || raw.serial < 0 || raw.serial > R.campaignLimit) fail();
  time(raw.createdAt);time(raw.lastTickAt,raw.createdAt);number(raw.nextReviewAt,now(s)+R.reviewSeconds);
  if (raw.nextReviewAt < raw.createdAt || raw.nextReviewAt > raw.lastTickAt+R.reviewSeconds) fail();
  list(raw.campaigns,R.campaignLimit); list(raw.communities,R.communityLimit);
  if (raw.serial !== raw.campaigns.length) fail();
  const campaignSites=new Set(),bindings=new Set();
  const history=(r,min,allowed) => {
    list(r.history,R.historyLimit); const seen=new Set(); let prior=min;
    for (const e of r.history) {
      shape(e,'kind at referenceId reason'); time(e.at,prior);prior=e.at;
      if (!allowed.includes(e.kind) || e.referenceId !== null && (typeof e.referenceId !== 'string' || e.referenceId.length > 100)) fail();
      string(e.reason);const key=JSON.stringify([e.kind,e.referenceId]);if (seen.has(key)) fail();seen.add(key);
    }
  };
  raw.campaigns.forEach((c,index) => {
    shape(c,'id siteId sourceId connectionId civicId startedAt isolationId isolationIds assaultId assaultIds decision decisionAt bindings history');
    if (c.id !== `predation-${index+1}` || campaignSites.has(c.siteId)) fail(); campaignSites.add(c.siteId);
    for (const k of ['siteId','sourceId','connectionId']) site(c[k]);
    if (new Set([c.siteId,c.sourceId,c.connectionId]).size !== 3 || !s.campaign?.factions?.[c.civicId]) fail();
    time(c.startedAt,raw.createdAt);
    list(c.isolationIds,8);list(c.assaultIds,8);if(!c.isolationIds.length || new Set(c.isolationIds).size!==c.isolationIds.length || new Set(c.assaultIds).size!==c.assaultIds.length || c.isolationId!==c.isolationIds.at(-1) || c.assaultId!==(c.assaultIds.at(-1)??null))fail();
    for(const [index,id] of c.isolationIds.entries()){const o=rows(s.livingConflict?.objectives).find(i=>i.id===id);if(!o || o.actorId!=='player' || o.kind!=='sever' || o.sourceId!==c.sourceId || o.targetId!==c.siteId || o.connectionId!==c.connectionId || o.startedAt<c.startedAt || index===0&&o.startedAt!==c.startedAt)fail();}
    for(const id of c.assaultIds){const o=rows(s.forces?.operations).find(o=>o.id===id);if(!o || o.actorId!=='player' || o.kind!=='secure' || o.targetId!==c.siteId || !c.isolationIds.some(id=>{const i=rows(s.livingConflict?.objectives).find(i=>i.id===id);return i.status==='completed'&&i.endedAt<=o.startedAt;}))fail();}
    const i=rows(s.livingConflict?.objectives).find(i => i.id === c.isolationId);
    if (c.assaultId !== null) {
      const o=rows(s.forces?.operations).find(o => o.id === c.assaultId);
      if (!o || o.actorId !== 'player' || o.kind !== 'secure' || o.targetId !== c.siteId || !c.isolationIds.some(id=>{const i=rows(s.livingConflict?.objectives).find(i=>i.id===id);return i.status==='completed' && i.endedAt<=o.startedAt;})) fail();
    }
    if (c.decision !== null && !['preserve','feed','incorporate'].includes(c.decision)) fail();
    if ((c.decision === null) !== (c.decisionAt === null)) fail();
    if (c.decisionAt !== null) {time(c.decisionAt,c.startedAt); if (!c.assaultId || assault(s,c)?.status !== 'won') fail();}
    list(c.bindings,R.bindingLimit);
    if (c.decision === null ? c.bindings.length !== 0 : !c.bindings.length || c.bindings[0].kind !== c.decision || c.bindings[0].at !== c.decisionAt) fail();
    for (const b of c.bindings) {
      shape(b,'kind nativeId at');time(b.at,c.decisionAt ?? c.startedAt);string(b.nativeId,100);
      if (!['preserve','quota','feed','incorporate'].includes(b.kind) || b.kind !== c.decision && !(b.kind === 'quota' && c.decision === 'preserve')) fail();
      const key=`${b.kind}:${b.nativeId}:${b.kind === 'quota' ? b.at : ''}`;if(bindings.has(key))fail();bindings.add(key);
      if (['feed','incorporate'].includes(b.kind)) {
        const j=jobs(s).find(j => j.id === b.nativeId);
        if (!j || j.kind !== b.kind || j.siteId !== c.siteId || j.startedAt !== b.at || !j.coercive) fail();
      } else if (b.kind === 'preserve') {
        if (!/^dominion-[1-9]\d*$/.test(b.nativeId) || +b.nativeId.slice(9) > (s.dominion?.serial || 0)) fail();
        const j=rows(s.dominion?.jobs).find(j => j.id === b.nativeId);
        if (j && (j.kind !== 'terms' || j.siteId !== c.siteId || j.startedAt !== b.at)) fail();
        // Dominion legitimately retires completed/cancelled jobs. This row
        // retains an intention only; current terms must independently prove
        // every material effect and the tributary stage.
      } else {
        const q=s.hungerSovereignty?.tributes?.[c.siteId];
        if (b.nativeId !== c.siteId || !q || q.createdAt > b.at || q.workPaid < 30) fail();
      }
    }
    history(c,c.startedAt,['isolation-committed','isolation-completed','assault-committed','assault-completed','preserve-committed','quota-committed','feed-committed','feed-completed','incorporate-committed','incorporate-completed','tribute-active']);
    for (const e of c.history) {
      if (e.kind.startsWith('isolation-') && !c.isolationIds.includes(e.referenceId) || e.kind.startsWith('assault-') && !c.assaultIds.includes(e.referenceId)) fail();
      if (e.kind === 'isolation-completed') {const o=rows(s.livingConflict?.objectives).find(o=>o.id===e.referenceId);if(o.status!=='completed'||o.endedAt>e.at)fail();}
      if (e.kind === 'assault-completed' && rows(s.forces?.operations).find(o=>o.id===e.referenceId)?.status !== 'won') fail();
      if (['feed-committed','feed-completed','incorporate-committed','incorporate-completed','preserve-committed','quota-committed'].includes(e.kind) && !c.bindings.some(b => b.nativeId === e.referenceId && `${b.kind}-${e.kind.endsWith('completed')?'completed':'committed'}` === e.kind && b.at <= e.at)) fail();
      if (['feed-completed','incorporate-completed'].includes(e.kind)) {const j=jobs(s).find(j => j.id === e.referenceId);if(j?.status !== 'complete' || j.endedAt > e.at)fail();}
      if (e.kind === 'tribute-active' && (c.decision !== 'preserve' || e.referenceId !== c.siteId)) fail();
    }
  });
  const communities=new Set();
  for (const r of raw.communities) {
    shape(r,'batchId observedAt nextAttemptAt attempts history');
    const b=cohorts(s).find(b => b.id === r.batchId);
    if (!b || communities.has(r.batchId)) fail();communities.add(r.batchId);time(r.observedAt,Math.max(raw.createdAt,b.completedAt));
    list(r.attempts,R.escapeAttempts); number(r.nextAttemptAt,now(s)+R.escapeWait);
    if (r.nextAttemptAt < (r.attempts.at(-1)?.at ?? r.observedAt)+R.escapeWait) fail();
    let previous=r.observedAt;
    for (const a of r.attempts) {
      shape(a,'at targetId nativeId reason');time(a.at,previous+R.escapeWait);previous=a.at;string(a.reason);
      if (a.targetId !== null) site(a.targetId);
      if (a.nativeId !== null) {
        const j=jobs(s).find(j => j.id === a.nativeId);
        if (!j || j.kind !== 'evacuate' || j.batchId !== b.id || j.targetId !== a.targetId || j.startedAt !== a.at || a.reason !== '') fail();
      } else if (!a.reason) fail();
    }
    history(r,r.observedAt,['recognized','custody','support-interrupted','released','departed','lost','escape-funded','escape-blocked','resistance']);
    for (const e of r.history) {
      if (['recognized','custody','support-interrupted','released','lost'].includes(e.kind) && e.referenceId !== b.id) fail();
      if (e.kind === 'released' && (b.releasedAt === null || b.releasedAt > e.at)) fail();
      if (e.kind === 'lost' && b.status !== 'lost') fail();
      if (e.kind === 'resistance' && (e.referenceId !== `${b.id}:resistance` || !b.resistance || b.resistance.at > e.at)) fail();
      if (e.kind === 'departed') {const j=jobs(s).find(j => j.id === e.referenceId);if(!j || j.kind !== 'evacuate' || j.batchId !== b.id || j.status !== 'complete' || j.endedAt > e.at)fail();}
      if (e.kind === 'escape-funded' && !r.attempts.some(a => a.nativeId === e.referenceId && a.at === e.at)) fail();
      if (e.kind === 'escape-blocked' && !r.attempts.some((a,index) => !a.nativeId && e.referenceId === `attempt-${index+1}` && e.at === a.at && e.reason === a.reason)) fail();
    }
  }
  return copy(raw);
}
