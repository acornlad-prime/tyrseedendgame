import { isArchivedCommunityHunt, validateResolvedHuntLife } from './community-hunt-archive.js';
/** Read-only account selectors and prospective people-event receipts.
 * This module never changes population, reserves, cohorts or other ledgers. */
export const LIFE_ACCOUNT_LIMIT = 8192;
// One bounded range per native domain job; native owner itself caps jobs at1024.
export const LIFE_ACCOUNT_DOMAIN_LIMIT = 1024;
const indexes = new WeakMap();
export const LIFE_ACCOUNT_OUTCOMES = Object.freeze(['destroyed', 'consumed', 'converted-living', 'unified-living', 'conversion-death', 'evacuated', 'captured-living']);
const death = x => ['destroyed', 'consumed', 'conversion-death'].includes(x.outcome);
const sum = (rows, fn) => rows.reduce((n, r) => n + fn(r), 0);
const value = n => Number.isFinite(n) && n >= 0 ? n : 0;
const rows = x => Array.isArray(x) ? x : [];
const values = x => Object.values(x || {});
const key = e => JSON.stringify([e.sourceSystem, e.sourceId, e.eventId]);
const fail = () => { throw new Error('The life account receipt is malformed or conflicts with existing evidence.'); };
const shape = (x, keys) => { if (!x || ![Object.prototype, null].includes(Object.getPrototypeOf(x)) || Object.keys(x).length !== keys.length || keys.some(k => !Object.hasOwn(x, k))) fail(); };
const number = (x, max = 1e12) => { if (typeof x !== 'number' || !Number.isFinite(x) || x < 0 || x > max) fail(); };
const identifier = x => { if (typeof x !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,159}$/.test(x)) fail(); };
const legacyLosses = s => [
  ...rows(s.hungerSwarm?.losses).map(l => ({ ref: `swarm:${l.jobId}`, people: value(l.population) })),
  ...rows(s.hungerDomains?.jobs).map(j => ({ ref: `domain:${j.id}`, people: value(j.residentsLost) })),
];
export function createLifeAccount(s = {}, { legacy = (s.elapsed || 0) > 0 } = {}) {
  return { version: 2, recordingStartedAt: s.elapsed || 0, legacyCoverage: legacy ? 'partial' : 'new-life', receipts: [], domainLosses: [], sourceRanges: [] };
}
function validateEvent(e, s, start) {
  shape(e, ['sourceSystem', 'sourceId', 'eventId', 'at', 'siteId', 'domainId', 'outcome', 'people', 'coercive', 'legacyLossRef']);
  for (const k of ['sourceSystem', 'sourceId', 'eventId']) identifier(e[k]);
  number(e.at, s.elapsed || 0); if (e.at < start) fail();
  if (e.siteId !== null && !rows(s.sites).some(t => t.id === e.siteId)) fail();
  if (e.domainId !== null && !Object.hasOwn(s.hungerDomains?.domains || {}, e.domainId)) fail();
  if ((e.siteId === null) === (e.domainId === null)) fail();
  if (!LIFE_ACCOUNT_OUTCOMES.includes(e.outcome) || typeof e.coercive !== 'boolean') fail();
  number(e.people); if (!Number.isSafeInteger(e.people) || e.people === 0) fail();
  if (e.legacyLossRef !== null) {
    if (!death(e) || typeof e.legacyLossRef !== 'string') fail();
    const found = legacyLosses(s).find(l => l.ref === e.legacyLossRef); if (!found) fail();
    const owner = e.legacyLossRef.startsWith('swarm:') ? rows(s.hungerSwarm?.losses).find(l => `swarm:${l.jobId}` === e.legacyLossRef) : rows(s.hungerDomains?.jobs).find(j => `domain:${j.id}` === e.legacyLossRef);
    if (e.legacyLossRef.startsWith('swarm:') ? owner.siteId !== e.siteId : owner.domainId !== e.domainId) fail();
  }
}
const canonicalDomain = e => e.sourceSystem === 'domains' && e.siteId === null && e.outcome === 'destroyed' && e.coercive === true && e.legacyLossRef === `domain:${e.sourceId}` && /^residents-[1-9][0-9]*$/.test(e.eventId);
const domainCursorIdentity = e => e.sourceSystem === 'domains' && /^residents-[1-9][0-9]*$/.test(e.eventId);
const cursor = e => Number(e.eventId.slice('residents-'.length));
const aggregateKeys = ['sourceSystem','sourceId','siteId','domainId','outcome','coercive','legacyLossRef','startLoss','endLoss','people','eventCount','firstAt','lastAt','lastPeople'];
function aggregateEvent(a) { return {sourceSystem:a.sourceSystem,sourceId:a.sourceId,eventId:`residents-${a.endLoss}`,at:a.lastAt,siteId:null,domainId:a.domainId,outcome:a.outcome,people:a.lastPeople,coercive:a.coercive,legacyLossRef:a.legacyLossRef}; }
function validateAggregate(a,s,start) {
  shape(a,aggregateKeys);const e=aggregateEvent(a);validateEvent(e,s,start);
  if(!canonicalDomain(e)||a.siteId!==null)fail();
  for(const k of ['startLoss','endLoss','people','eventCount','lastPeople']){number(a[k]);if(!Number.isSafeInteger(a[k]))fail();}
  number(a.firstAt,s.elapsed||0);number(a.lastAt,s.elapsed||0);
  const owner=rows(s.hungerDomains?.jobs).find(j=>j.id===a.sourceId);
  if(a.firstAt<start||a.firstAt>a.lastAt||a.endLoss-a.startLoss!==a.people||a.people<1||a.eventCount<1||a.eventCount>a.people||a.lastPeople<1||a.lastPeople>a.people||a.endLoss>owner.residentsLost)fail();
  if(a.eventCount===1&&(a.firstAt!==a.lastAt||a.lastPeople!==a.people))fail();
  if(a.eventCount>1&&a.people-a.lastPeople<a.eventCount-1)fail();
}
// Canonical monotonic owners keep immutable site receipts untouched. Ranges
// preserve exact totals and latest retry, never invent individual archived events.
const theaterOutcomes={capture:'captured-living',kill:'destroyed',consume:'consumed',evacuate:'evacuated',incorporate:'unified-living'};
function theaterRange(e){if(!['planetary-theaters','planetary-named','planetary-remainder'].includes(e.sourceSystem))return null;const [theaterId,kind,...extra]=e.sourceId.split('.');return !extra.length&&theaterOutcomes[kind]===e.outcome&&(e.sourceSystem==='planetary-named'?e.siteId===theaterId&&e.domainId===null:e.siteId===null&&e.domainId!==null)&&e.coercive===(kind!=='evacuate')&&new RegExp(`^${kind}-[1-9][0-9]*$`).test(e.eventId)?{theaterId,kind,named:e.sourceSystem==='planetary-named',remainder:e.sourceSystem==='planetary-remainder'}:null;}
const rangeKind=e=>theaterRange(e)?.kind||(e.sourceSystem==='feeding-series'&&e.outcome==='consumed'&&e.coercive&&e.siteId!==null&&e.domainId===null&&/^consumed-[1-9][0-9]*$/.test(e.eventId)?'consumed':e.sourceSystem==='domain-unification'&&e.outcome==='unified-living'&&e.siteId===null&&e.domainId!==null&&/^identity-[1-9][0-9]*$/.test(e.eventId)?'identity':null);
const sourceCursor=e=>Number(e.eventId.slice(e.eventId.indexOf('-')+1));
const rangeKey=e=>JSON.stringify([e.sourceSystem,e.sourceId]);
const sourceRangeKeys=['sourceSystem','sourceId','siteId','domainId','outcome','coercive','legacyLossRef','kind','startCursor','endCursor','people','eventCount','firstAt','lastAt','lastPeople'];
const sourceRangeEvent=a=>({sourceSystem:a.sourceSystem,sourceId:a.sourceId,eventId:`${a.kind}-${a.endCursor}`,at:a.lastAt,siteId:a.siteId,domainId:a.domainId,outcome:a.outcome,people:a.lastPeople,coercive:a.coercive,legacyLossRef:a.legacyLossRef});
function validateSourceRange(a,s,start){shape(a,sourceRangeKeys);const e=sourceRangeEvent(a);validateEvent(e,s,start);if(rangeKind(e)!==a.kind||a.legacyLossRef!==null)fail();for(const k of ['startCursor','endCursor','people','eventCount','lastPeople']){number(a[k]);if(!Number.isSafeInteger(a[k]))fail();}number(a.firstAt,s.elapsed||0);if(a.firstAt<start||a.firstAt>a.lastAt||a.endCursor-a.startCursor!==a.people||a.people<1||a.eventCount<1||a.lastPeople<1||a.lastPeople>a.people||a.eventCount>a.people||a.eventCount===1&&(a.firstAt!==a.lastAt||a.lastPeople!==a.people))fail();}
export function lifeAccountSourceSummary(s,sourceSystem,sourceId){const a=rows(s.lifeAccount?.sourceRanges).find(a=>a.sourceSystem===sourceSystem&&a.sourceId===sourceId);return a?{...a}:null;}
function recordSourceRange(s,event,account,index){const kind=rangeKind(event);if(!kind){if(rows(account.sourceRanges).some(a=>rangeKey(a)===rangeKey(event)))fail();return null;}const end=sourceCursor(event),old=rows(account.sourceRanges).find(a=>rangeKey(a)===rangeKey(event));if(!old){const prior=account.receipts.filter(e=>rangeKind(e)&&rangeKey(e)===rangeKey(event));if(prior.length){if(prior.some(e=>key(e)===key(event)))return null;const last=prior.at(-1);if(end!==sourceCursor(last)+event.people||['siteId','domainId','outcome','coercive'].some(k=>last[k]!==event[k]))fail();return null;}}if(old&&end===old.endCursor){const last=sourceRangeEvent(old);if(Object.keys(last).some(k=>last[k]!==event[k]))fail();return {ok:true,duplicate:true};}if(!Number.isSafeInteger(end)||end<event.people||!old&&end!==event.people||old&&end!==old.endCursor+event.people||event.at<index.lastAt)fail();if(old&&['siteId','domainId','outcome','coercive'].some(k=>old[k]!==event[k]))fail();const a=old?{...old,endCursor:end,people:old.people+event.people,eventCount:old.eventCount+1,lastAt:event.at,lastPeople:event.people}:{sourceSystem:event.sourceSystem,sourceId:event.sourceId,siteId:event.siteId,domainId:event.domainId,outcome:event.outcome,coercive:event.coercive,legacyLossRef:null,kind,startCursor:end-event.people,endCursor:end,people:event.people,eventCount:1,firstAt:event.at,lastAt:event.at,lastPeople:event.people};validateSourceRange(a,s,account.recordingStartedAt);const theater=theaterRange(event),owner=theater?(theater.named?s.planetaryTheaters?.namedSites?.[theater.theaterId]:theater.remainder?s.planetaryTheaters?.nativeRemainders?.[theater.theaterId]:s.planetaryTheaters?.theaters?.[theater.theaterId]):kind==='consumed'?rows(s.hungerIncorporation?.feedSeries).find(r=>r.id===event.sourceId):rows(s.domainUnification?.jobs).find(j=>j.id===event.sourceId);if(!owner||theater&&((theater.named?owner.siteId!==event.siteId:owner.domainId!==event.domainId)||owner.outcomes?.[kind]!==end)||!theater&&kind==='consumed'&&(owner.consumed!==end||owner.siteId!==event.siteId)||kind==='identity'&&(owner.domainId!==event.domainId||end>owner.count))fail();if(!old&&rows(account.sourceRanges).length>=1024)fail();const sourceRanges=old?account.sourceRanges.map(r=>r===old?a:r):[...rows(account.sourceRanges),a];s.lifeAccount={...account,sourceRanges};return {ok:true,duplicate:false};}
function buildIndex(raw,s,legacy=false) {
  shape(raw,legacy?['version','recordingStartedAt','legacyCoverage','receipts']:['version','recordingStartedAt','legacyCoverage','receipts','domainLosses',...(raw.sourceRanges===undefined?[]:['sourceRanges']),...(raw.resolvedArchive===undefined?[]:['resolvedArchive'])]);
  if(raw.version!==(legacy?1:2)||!['partial','new-life'].includes(raw.legacyCoverage))fail();
  number(raw.recordingStartedAt,s.elapsed||0);if(raw.legacyCoverage==='new-life'&&raw.recordingStartedAt!==0)fail();
  if(!Array.isArray(raw.receipts)||raw.receipts.length>LIFE_ACCOUNT_LIMIT||!legacy&&(!Array.isArray(raw.domainLosses)||raw.domainLosses.length>LIFE_ACCOUNT_DOMAIN_LIMIT))fail();
  validateResolvedHuntLife(raw.resolvedArchive,s,raw.recordingStartedAt);
  const byId=new Map(),linked=new Map(),domains=new Map();let lastAt=Math.max(raw.recordingStartedAt,...rows(raw.resolvedArchive?.buckets).map(b=>b.lastAt));const sourceKeys=new Set();if(raw.sourceRanges!==undefined&&(!Array.isArray(raw.sourceRanges)||raw.sourceRanges.length>1024))fail();for(const a of rows(raw.sourceRanges)){validateSourceRange(a,s,raw.recordingStartedAt);if(sourceKeys.has(rangeKey(a)))fail();sourceKeys.add(rangeKey(a));lastAt=Math.max(lastAt,a.lastAt);}let receiptAt=raw.recordingStartedAt;
  for(const e of raw.receipts){validateEvent(e,s,raw.recordingStartedAt);if(byId.has(key(e))||rangeKind(e)&&sourceKeys.has(rangeKey(e))||e.at<receiptAt)fail();byId.set(key(e),e);receiptAt=e.at;lastAt=Math.max(lastAt,e.at);if(e.legacyLossRef!==null)linked.set(e.legacyLossRef,(linked.get(e.legacyLossRef)||0)+e.people);}
  for(const a of raw.domainLosses||[]){validateAggregate(a,s,raw.recordingStartedAt);if(domains.has(a.sourceId))fail();domains.set(a.sourceId,a);lastAt=Math.max(lastAt,a.lastAt);linked.set(a.legacyLossRef,(linked.get(a.legacyLossRef)||0)+a.people);}
  for(const e of raw.receipts){const a=domains.get(e.sourceId);if(a&&domainCursorIdentity(e)&&cursor(e)>a.startLoss&&cursor(e)<=a.endLoss)fail();}
  for(const l of legacyLosses(s))if((linked.get(l.ref)||0)>l.people)fail();
  return {byId,linked,domains,lastAt,receipts:raw.receipts,receiptLength:raw.receipts.length,aggregates:raw.domainLosses,aggregateLength:raw.domainLosses?.length||0,sourceRanges:raw.sourceRanges,resolvedArchive:raw.resolvedArchive};
}
function domainRange(e){const end=cursor(e);if(!Number.isSafeInteger(end)||end<e.people)fail();return {sourceSystem:e.sourceSystem,sourceId:e.sourceId,siteId:null,domainId:e.domainId,outcome:e.outcome,coercive:e.coercive,legacyLossRef:e.legacyLossRef,startLoss:end-e.people,endLoss:end,people:e.people,eventCount:1,firstAt:e.at,lastAt:e.at,lastPeople:e.people};}
function migrateV1(raw,s){
  buildIndex(raw,s,true);const next={...structuredClone(raw),version:2,domainLosses:[]},groups=new Map();
  for(const e of next.receipts)if(canonicalDomain(e)){const list=groups.get(e.sourceId)||[];list.push(e);groups.set(e.sourceId,list);}
  const compacted=new Set();
  for(const [id,es]of groups){let a;try{a=domainRange(es[0]);for(const e of es.slice(1)){if(cursor(e)!==a.endLoss+e.people||e.domainId!==a.domainId)throw Error();a={...a,endLoss:cursor(e),people:a.people+e.people,eventCount:a.eventCount+1,lastAt:e.at,lastPeople:e.people};}validateAggregate(a,s,next.recordingStartedAt);}catch{continue;}next.domainLosses.push(a);compacted.add(id);}
  next.receipts=next.receipts.filter(e=>!canonicalDomain(e)||!compacted.has(e.sourceId));return next;
}
export function restoreLifeAccount(raw,s){
  const next=raw?.version===1?migrateV1(raw,s):structuredClone(raw);
  indexes.set(next,buildIndex(next,s));return next;
}
function indexFor(account,s){
  const cached=indexes.get(account);
  // All loaded data receives strict full validation once. Native appends only
  // validate the new event; indexes are ephemeral and never enter save data.
  if(cached&&cached.receipts===account.receipts&&cached.receiptLength===account.receipts.length&&cached.aggregates===account.domainLosses&&cached.aggregateLength===account.domainLosses.length&&cached.sourceRanges===account.sourceRanges&&cached.resolvedArchive===account.resolvedArchive)return cached;
  const index=buildIndex(account,s);indexes.set(account,index);return index;
}
/** Atomic source transaction owns population mutation. Site receipts remain
 * immutable. Canonical domain increments extend a durable source-owned range;
 * exact latest retry is idempotent, older range replays fail closed. */
export function recordLifeAccountOutcome(s,event){
  try{
    if(!s.lifeAccount)return {ok:false,message:'Initialize the life account before recording outcomes.'};
    let account=s.lifeAccount;
    if(account.version===1)account=restoreLifeAccount(account,s);
    const index=indexFor(account,s);validateEvent(event,s,account.recordingStartedAt);if(event.sourceSystem==='community-hunts'&&isArchivedCommunityHunt(s,event.sourceId))fail();
    const ranged=recordSourceRange(s,event,account,index);if(ranged)return ranged;
    const existing=index.byId.get(key(event));
    if(existing){if(Object.keys(existing).some(k=>existing[k]!==event[k]))fail();return {ok:true,duplicate:true};}
    const aggregate=canonicalDomain(event)?index.domains.get(event.sourceId):null;
    if(aggregate&&cursor(event)===aggregate.endLoss){const latest=aggregateEvent(aggregate);if(Object.keys(latest).some(k=>latest[k]!==event[k]))fail();return {ok:true,duplicate:true};}
    const priorRange=index.domains.get(event.sourceId);
    if(priorRange&&domainCursorIdentity(event)&&cursor(event)>priorRange.startLoss&&cursor(event)<=priorRange.endLoss)fail();
    if(event.at<index.lastAt)fail();
    if(event.legacyLossRef!==null){const owner=legacyLosses(s).find(l=>l.ref===event.legacyLossRef);if((index.linked.get(event.legacyLossRef)||0)+event.people>owner.people)fail();}
    if(canonicalDomain(event)){
      const end=cursor(event),owner=rows(s.hungerDomains?.jobs).find(j=>j.id===event.sourceId);
      if(end!==owner.residentsLost||!Number.isSafeInteger(end))fail();
      if(aggregate&&(end!==aggregate.endLoss+event.people||event.domainId!==aggregate.domainId))fail();
      const next=aggregate?{...aggregate,endLoss:end,people:aggregate.people+event.people,eventCount:aggregate.eventCount+1,lastAt:event.at,lastPeople:event.people}:domainRange(event);
      validateAggregate(next,s,account.recordingStartedAt);
      if(!aggregate&&account.domainLosses.length>=LIFE_ACCOUNT_DOMAIN_LIMIT)fail();
      // Copy only the bounded range array. The source candidate may share its
      // old account safely: neither immutable site receipts nor old ranges move.
      const domainLosses=aggregate?account.domainLosses.map(a=>a===aggregate?next:a):[...account.domainLosses,next];
      const committed={...account,domainLosses},nextIndex={...index,domains:new Map(index.domains),linked:new Map(index.linked),aggregates:domainLosses,aggregateLength:domainLosses.length,lastAt:event.at};
      nextIndex.domains.set(event.sourceId,next);nextIndex.linked.set(event.legacyLossRef,(index.linked.get(event.legacyLossRef)||0)+event.people);
      indexes.set(committed,nextIndex);s.lifeAccount=committed;return {ok:true,duplicate:false};
    }else{
      if(account.receipts.length>=LIFE_ACCOUNT_LIMIT)fail();
      const stored=structuredClone(event);account.receipts.push(stored);index.byId.set(key(stored),stored);index.receiptLength=account.receipts.length;
    }
    if(event.legacyLossRef!==null)index.linked.set(event.legacyLossRef,(index.linked.get(event.legacyLossRef)||0)+event.people);
    index.lastAt=event.at;s.lifeAccount=account;return {ok:true,duplicate:false};
  }catch{return {ok:false,message:'The outcome was not recorded: invalid, conflicting or full discrete receipt ledger.'};}
}
/** Validate a non-additive cohort component against one authoritative death.
 * The component owner must sum ALL its allocations for this event and enforce
 * one component record per source identity. This helper does not write a second
 * account receipt, reserve people, or prove batch ownership/census changes. */
export function validateLifeAccountLossReference(s, ref, component) {
  try {
    shape(ref, ['sourceSystem', 'sourceId', 'eventId']);
    for (const k of ['sourceSystem', 'sourceId', 'eventId']) identifier(ref[k]);
    shape(component, ['siteId', 'at', 'people']);
    number(component.people); if (!Number.isSafeInteger(component.people)) fail();
    number(component.at, s.elapsed || 0);
    const matches = rows(s.lifeAccount?.receipts).filter(e => key(e) === key(ref));
    if (matches.length !== 1) fail();
    const e = matches[0];
    validateEvent(e, s, s.lifeAccount.recordingStartedAt);
    if (!death(e) || e.domainId !== null || e.siteId !== component.siteId || e.at !== component.at || component.people > e.people) fail();
    return { ok: true, receipt: structuredClone(e) };
  } catch { return { ok: false, message: 'The cohort loss does not match a recorded source death event.' }; }
}
const metric = (id, label, amount, unit, source, note = '') => ({ id, label, value: amount, unit, source, note });
export function lifeAccountView(s, { biosphereView = null } = {}) {
  const receipts = rows(s.lifeAccount?.receipts), legacy = legacyLosses(s), swarm = rows(s.hungerSwarm?.jobs), domains = rows(s.hungerDomains?.jobs);
  const sourceRanges=rows(s.lifeAccount?.sourceRanges);
  const encounterReceipts=receipts.filter(e=>e.sourceSystem==='encounter'&&e.sourceId==='first-visitor'&&e.eventId==='consumed');
  const legacyEncounter=s.flags?.visitorLost&&!encounterReceipts.length?1:0;
  const encounterFood=s.flags?.visitorLost?45:0;
  const communityHunts=rows(s.communityHuntLedger?.records),communityArchive=rows(s.communityHuntLedger?.resolvedArchive?.buckets),archivedDeaths=rows(s.lifeAccount?.resolvedArchive?.buckets);
  const archivedConsumed=sum(archivedDeaths,b=>b.people);
  const count = outcome => sum(receipts.filter(e => e.outcome === outcome), e => e.people)+sum(sourceRanges.filter(e=>e.outcome===outcome),e=>e.people)+(outcome==='consumed'?archivedConsumed:outcome==='unified-living'?sum(archivedDeaths,b=>value(b.incorporatedPeople)):0);
  const recordedDeaths = legacyEncounter + sum(legacy, l => l.people) + sum(receipts.filter(e => death(e) && e.legacyLossRef === null), e => e.people)+sum(sourceRanges.filter(death),e=>e.people)+archivedConsumed;
  const started = s.lifeAccount?.recordingStartedAt ?? null;
  const people = [
    metric('losses', 'Documented people killed', recordedDeaths, 'people', 'swarm.losses + domain.jobs + unlinked outcome receipts + legacy first visitor', 'Includes documented destruction and consumption deaths. Older Dominion destruction and other unrecorded causes are excluded.'),
    metric('consumed', 'Documented people consumed', started === null && !legacyEncounter ? null : count('consumed')+legacyEncounter, 'people', 'lifeAccount consumed receipts + legacy first visitor', 'Explicit consumption receipts plus the unique first-visitor attack recorded in older lives. An old visitor record has no exact time or place; other older losses are not relabeled.'),
    metric('converted', 'Living conversions since recording began', started === null ? null : count('converted-living'), 'people', 'lifeAccount receipts: converted-living', 'Cumulative conversion events, not a current living-population census. Existing destructive assimilation does not count.'),
    metric('unified', 'People irreversibly unified since recording began', started === null ? null : count('unified-living'), 'people', 'lifeAccount receipts: unified-living', 'Living identity transitions, not deaths, autonomous residents, or new population. These people no longer supply independent human labor or taxes.'),
    metric('converted-current', 'Living incorporated people now', s.hungerIncorporation ? sum(rows(s.hungerIncorporation.batches).filter(b => ['supported', 'suspended'].includes(b.status)), b => value(b.count)) : null, 'people', 'hungerIncorporation.batches: supported/suspended count', 'Current surviving cohort pool, already included in site populations. Suspended support does not mean death.'),
    metric('converted-losses', 'Recorded incorporated people lost', s.hungerIncorporation ? sum(receipts.filter(e => e.sourceSystem === 'incorporation' && e.outcome === 'conversion-death'), e => e.people) + sum(rows(s.hungerIncorporation.externalLosses), l => sum(rows(l.allocations), a => value(a.people))) : null, 'people', 'incorporation support-loss receipts + externalLosses.allocations', 'A subset of documented deaths, not an additional global death total. External components refer to their authoritative source event.'),
    metric('converted-moves', 'Completed incorporated relocations', s.hungerIncorporation ? sum(rows(s.hungerIncorporation.jobs).filter(j => j.kind === 'evacuate' && j.status === 'complete'), j => value(j.count)) : null, 'people moved', 'hungerIncorporation.jobs: completed evacuate count', 'Movement events, not unique people or deaths. Relocated survivors remain in the living incorporated pool.'),
    metric('captive-living', 'Living captives in swarm custody', sum(rows(s.swarmRaids?.records), r=>value(r.remaining))+sum(communityHunts,r=>value(r.remaining))+(s.visitorCustody?.state==='held'?1:0)+sum(values(s.planetaryTheaters?.theaters),r=>value(r.captured))+sum(values(s.planetaryTheaters?.namedSites),r=>value(r.captured))+sum(values(s.planetaryTheaters?.nativeRemainders),r=>value(r.captured)), 'people', 'swarmRaids.records + communityHuntLedger.records + planetaryTheaters.captured + first visitor held custody', 'Living people held or travelling in custody, never food. Community captives are absent from their source census until release. The external first visitor is not a local resident. Processing alone records death; release returns survivors alive.'),
    metric('community-releases', 'Community captives returned alive', sum(communityHunts,r=>value(r.released))+sum(communityArchive,b=>b.released), 'people moved', 'communityHuntLedger.records: released', 'Recorded returns or local escapes into an existing native census, with living witnesses. These are movement events, not extra residents or unique people across repeat encounters.'),
    metric('civic-in-transit', 'People travelling in civic transport', sum(rows(s.institutions?.passengerManifests).filter(p => p.status === 'travelling'), p => value(p.count)), 'people', 'institutions.passengerManifests: travelling count', 'Living people currently aboard paid civilian transport. They are absent from site populations until arrival; this is not a death or an additional copy of a site cohort.'),
    metric('evacuations', 'Completed response evacuations', sum(rows(s.hungerResponse?.convoys), c => value(c.moved)), 'people moved', 'hungerResponse.convoys.moved', 'Movement events, not unique people or new population. Outcome receipts are not added again.'),
  ];
  people.push(metric('planetary-displaced', 'Living displaced people in planetary shelters', sum(values(s.planetaryTheaters?.theaters),r=>value(r.displaced))+sum(values(s.planetaryTheaters?.namedSites),r=>value(r.displaced))+sum(values(s.planetaryTheaters?.nativeRemainders),r=>value(r.displaced)), 'people', 'planetaryTheaters.displaced', 'Removed from the source census, not dead. Transfers to another geographic census are not counted here again.'));
  const materials = [
    metric('community-held-input', 'Raw community material held at other bodies', sum(rows(s.communityHuntLedger?.digestion),h=>value(h.gutKg)), 'kg', 'communityHuntLedger.digestion: gutKg', 'Raw material still held at the actual receiving body. The original body’s gut is counted by local habitat. Neither is usable reserve.'),
    metric('community-digestion-loss', 'Community digestive material lost with other bodies', sum(rows(s.communityHuntLedger?.digestion),h=>value(h.lostKg)), 'kg', 'communityHuntLedger.digestion: lostKg', 'Irreversible loss of already processed raw input, not another death and never a recoverable reserve.'),
    metric('community-raw-input', 'Community victims transferred to digestion', sum(communityHunts,r=>Math.max(0,value(r.rawInputKg)-value(r.hiddenTransferKg)))+sum(communityArchive,b=>Math.max(0,value(b.rawInputKg)-value(b.hiddenTransferKg))), 'kg', 'communityHuntLedger: gross input excluding hidden-body transfer', 'Only material actually transferred into digestion. Host material committed to a composite body is excluded; digestion and metabolic waste determine usable food later. This is not a separate reserve or an instant food award.'),
    metric('hidden-host-transfer', 'Host material transferred into destructive emergence', sum(communityHunts,r=>value(r.hiddenTransferKg))+sum(communityArchive,b=>value(b.hiddenTransferKg)), 'kg', 'communityHuntLedger: hiddenTransferKg', 'These people died when emergence began. Their finite gross material entered conversion into alien anatomy, with recorded waste; it was not also awarded as food. This historical input is not a claim that the resulting body survives.'),
    metric('recovered-food', 'Material recovered from people consumed', s.hungerIncorporation ? encounterFood+ sum(rows(s.hungerIncorporation.jobs).filter(j => j.kind === 'feed' && j.status === 'complete'), j => value(j.yielded))+sum(rows(s.hungerIncorporation.feedSeries),r=>value(r.yielded)) : encounterFood||null, 'kg', 'completed feeding jobs/series + first visitor material receipt', 'Completed feeding output plus the unique first visitor’s 45 kg material receipt. For a local visitor meal those 45 kg are raw gut input, not instant usable food; digestion and waste remain separate. Old visitor output was already awarded, not added again. Quotes, unfinished jobs and global gathered are excluded.'),
    metric('local-processed', 'Swarm ground processed', sum(swarm, j => value(j.processed)) + sum(rows(s.hungerSwarm?.archive?.sites), a => value(a.converted)+value(a.harvested)), 'kg', 'hungerSwarm.jobs.processed'),
    metric('front-processed', 'Front native substrate processed', sum(domains, j => value(j.materialConsumed)), 'kg', 'hungerDomains.jobs.materialConsumed'),
    metric('conversion-input', 'Native substrate used in conversion', sum(swarm.filter(j => j.kind === 'convert'), j => value(j.processed)) + sum(rows(s.hungerSwarm?.archive?.sites), a => value(a.converted)) + sum(domains.filter(j => j.mode === 'convert'), j => value(j.materialConsumed)), 'kg', 'convert jobs in swarm and domains', 'A subset of processed input above, not extra matter or a current tissue reserve.'),
    metric('swarm-yield', 'Swarm biomass delivered locally', sum(swarm, j => value(j.yielded)) + sum(rows(s.hungerSwarm?.archive?.sites), a => value(a.yielded)), 'kg', 'hungerSwarm.jobs.yielded'),
    metric('cargo', 'Front cargo returned', sum(domains, j => value(j.cargoDelivered)), 'kg', 'hungerDomains.jobs.cargoDelivered', 'Includes finite tribute and compact goods; not all native harvest.'),
    metric('strip', 'Strip-harvest material processed', sum(values(s.mobility?.stripped), r => value(r.consumed)), 'kg', 'mobility.stripped.consumed'),
    metric('dominion-withdrawal', 'Dominion destructive stock withdrawn', sum(values(s.dominion?.regions), r => value(r.consumed)), 'kg', 'dominion.regions.consumed', 'Includes lost reserved stock; not an exact processed-material total.'),
  ];
  const earth = biosphereView?.earth;
  const land = [
    metric('alien-area', 'Surveyed alien cover', earth?.alienAreaKm2 ?? null, 'km²', 'hungerBiosphereView.earth.alienAreaKm2'),
    metric('native-loss', 'Surveyed native habitat lost', earth?.nativeAreaLostKm2 ?? null, 'km²', 'hungerBiosphereView.earth.nativeAreaLostKm2', 'Area-weighted named catchments and surveyed remainders; unsurveyed ground is unknown.'),
    metric('sites', 'Sites with converted ground', new Set(rows(s.hungerSwarm?.territories).filter(r => r.convertedStock > 0).map(r => r.siteId)).size, 'sites', 'hungerSwarm.territories'),
  ];
  const services = ['water', 'carbon', 'remediation'].map(kind => {
    const js = rows(s.hungerServices?.jobs).filter(j => j.kind === kind);
    return metric(kind, kind === 'water' ? 'Water treated' : kind === 'carbon' ? 'Carbon still stored' : 'Contaminated material still contained', sum(js, j => value(j.processed) - value(j.released)), kind === 'water' ? 'm³' : kind === 'carbon' ? 'tonnes CO₂' : 'tonnes', `hungerServices.jobs: ${kind}`, kind === 'water' ? 'Cumulative throughput.' : 'Processed minus released; never spendable biomass.');
  });
  const quotas = values(s.hungerSovereignty?.tributes);
  const agreements = [
    metric('tribute', 'Local tribute received', sum(quotas, q => value(q.paid)), 'kg', 'hungerSovereignty.tributes.paid'),
    metric('arrears', 'Tribute still owed', sum(quotas, q => value(q.arrears)), 'kg', 'hungerSovereignty.tributes.arrears', 'A claim, not held material.'),
    metric('forgiven', 'Tribute arrears forgiven', sum(quotas, q => value(q.forgiven)), 'kg', 'hungerSovereignty.tributes.forgiven'),
    metric('parasitic', 'Host output diverted', sum(values(s.hungerSovereignty?.parasiticTaken), value), 'kg', 'hungerSovereignty.parasiticTaken'),
    metric('agreements', 'Active negotiated agreements', rows(s.governance?.agreements).filter(a => a.status === 'active').length, 'agreements', 'governance.agreements', 'Current agreement records, not unique allies or all forms of compact.'),
  ];
  const losses = [
    metric('front-bodies', 'Expedition body capital lost', sum(domains, j => value(j.bodyLoss)), 'kg', 'hungerDomains.jobs.bodyLoss'),
    metric('front-supplies', 'Expedition body supplies lost', sum(domains, j => value(j.bodySupplyLoss)), 'kg', 'hungerDomains.jobs.bodySupplyLoss'),
    metric('operations', 'Player force-operation losses', sum(rows(s.forces?.operations).filter(o => o.actorId === 'player'), o => value(o.losses)), 'kg', 'forces.operations.losses', 'Recorded body and supply mass together; not soldier headcount or a complete military loss census.'),
  ];
  return { available: true, recordingStartedAt: started, coverage: 'Documented outcomes only. Missing historical counts remain unknown; current totals do not reconstruct unrecorded deaths.', groups: [
    { id: 'people', title: 'People', metrics: people }, { id: 'materials', title: 'Feeding and material', metrics: materials }, { id: 'land', title: 'Living ground', metrics: land }, { id: 'services', title: 'Public services', metrics: services }, { id: 'agreements', title: 'Agreements and tribute', metrics: agreements }, { id: 'losses', title: 'Bodies and supplies lost', metrics: losses },
  ], summary: [people[0], people.find(m => m.id === 'converted-current'), land[0], services[0]], receiptCount: receipts.length + sum(rows(s.lifeAccount?.domainLosses), a => a.eventCount)+sum(sourceRanges,a=>a.eventCount)+sum(archivedDeaths,b=>b.eventCount), archivedCommunityReceiptCount:sum(archivedDeaths,b=>b.eventCount), discreteReceiptCount: receipts.length, domainRangeCount: rows(s.lifeAccount?.domainLosses).length, sourceRangeCount:sourceRanges.length };
}
