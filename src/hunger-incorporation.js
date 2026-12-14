import { withdrawFoodCondition, holdFoodCondition, resolveFoodCondition, foodTreatmentWorkFactor, loseFoodCondition, returnFoodCondition, foodSourceIsolated } from './food-vulnerability.js';
import {feedingSeriesWork,feedingSeriesQuote,feedingSeriesStart,feedingSeriesCancel,feedingSeriesTick,feedingSeriesResult,feedingSeriesCapacity,validateFeedingSeries} from './feeding-series.js';
export {feedingSeriesResult,feedingSeriesCapacity,validateFeedingSeries} from './feeding-series.js';
import { nativeNamedHouseholdPopulation } from './named-household-identity.js';
import {distributedBodyOperatingCount} from './distributed-body.js';
import { daughterAt, territorialAccess } from './governance.js';
import { marineRequiresPassage } from './hunger-marine.js';
import { INCORPORATION_TERMS as T, INCORPORATION_RULES } from './hunger-incorporation-content.js';
const at = (s, id) => s.sites.find(t => t.id === (id?.id || id));
const state = s => s.hungerIncorporation;
const jobs = s => state(s)?.jobs || [];
const batches = s => state(s)?.batches || [];
const present = b => ['supported', 'suspended'].includes(b.status);
const bad = message => ({ ok: false, message });
const good = () => ({ ok: true });
const time = s => s.elapsed || 0;
const occupied = (s, t) => (s.forces?.occupations || []).some(o => o.siteId === t?.id && o.actorId === 'player');
const passengers = (s, id) => (s.settlements?.cohorts || []).filter(c => c.location === 'site' && c.siteId === id).reduce((n, c) => n + c.count, 0);
// Reserve all named home households, including Minds' exact two-person household.
const households = (s, id) => nativeNamedHouseholdPopulation(s,id);
export const createHungerIncorporation = (s = {}) => ({ version: 2, serial: 0, lastTickAt: time(s), jobs: [], batches: [], decisions: [], externalLosses: [], identityTransitions: [], feedSeries: [] });
const processingUnits = (s,t) => Math.min(1000, Math.max(0, Math.floor(distributedBodyOperatingCount(s,t,'feeder'))) + 4 * Math.max(0, Math.floor(distributedBodyOperatingCount(s,t,'furnace'))) + 10 * Math.max(0, Math.floor(distributedBodyOperatingCount(s,t,'refinery'))));
const feedTerms = (count, units) => ({ cost: 60 + 2 * count, duration: 60 + count / (2 * Math.max(1, units)), energy: 4 + count / 100, attention: 2 });
export function hungerIncorporationFeedQuote(s, site, count = null, api = {}) {
  const t = at(s, site), units = processingUnits(s,t), maximum = Math.min(T.feedMaximum, units * T.peoplePerProcessingUnit, available(s, t));
  const amount = count ?? maximum;
  return { count: amount, maximum, processingUnits: units, ...feedTerms(amount, units), yield: amount * T.yieldPerPerson, grossInput: amount * 30, processingLoss: amount * (30-T.yieldPerPerson), industryLost: t?.population > 0 ? Math.max(0,t.industry || 0) * amount / t.population : 0, reason: api.swarmRaidWork?.(s).some(j=>j.siteId===t?.id) ? 'The actual processing anatomy is already committed to a captive cohort.' : !['migratory','conversion'].includes(s.hungerSovereignty?.strategy) ? 'Choose current migratory consumption or total conversion before destructive civilian feeding.' : !units ? 'Build actual local feeding tendrils, furnaces or refineries before processing civilians.' : !Number.isSafeInteger(amount) || amount < 1 || amount > maximum ? 'Choose a positive bounded count within the actual available population and processing anatomy.' : '' };
}
export const hungerIncorporationWork = s => [...jobs(s).filter(j => j.status === 'building'),...feedingSeriesWork(s)];
export function hungerIncorporationNativePopulation(s, t) {
  const id = t?.id || t;
  return (s.hungerUnification?.jobs || []).filter(j => j.siteId === id && j.kind === 'unify' && !j.sourceBatchId && !j.sourceCohortId && !j.sourceHouseholdId && j.status === 'building').reduce((n,j) => n+j.count-(j.processed||0),0) + (s.hungerUnification?.orders || []).filter(o => o.siteId === id && ['processing','paused'].includes(o.status)).reduce((n,o) => n+o.unassigned,0) + batches(s).filter(b => b.siteId === id && present(b)).reduce((n, b) => n + b.count, 0) + hungerIncorporationWork(s).filter(j => j.siteId === id && ['incorporate', 'feed'].includes(j.kind)).reduce((n, j) => n + j.count, 0);
}
export const hungerIncorporationTransportReserved = (s,t) => (s.regionalTransport?.orders || []).filter(o => o.fromId === `site:${t?.id || t}` && o.loading).reduce((n,o) => n + o.loading.people, 0);
const available = (s, t) => Math.max(0, (t?.population || 0) - passengers(s, t?.id) - households(s, t?.id) - hungerIncorporationNativePopulation(s, t) - hungerIncorporationTransportReserved(s,t));
export const hungerIncorporationBiomassDemand = (s, t) => batches(s).filter(b => b.siteId === (t?.id || t) && present(b)).reduce((n, b) => n + b.count * T.upkeepPerPerson, 0);
export const hungerIncorporationServiceDemand = (s, t) => hungerIncorporationBiomassDemand(s, t) / T.upkeepPerPerson * T.servicePerPerson + batches(s).filter(b => present(b) && b.siteId === (t?.id || t) && b.operatingId).length * .5;
export const hungerIncorporationSpaceReserved = (s, t) => (batches(s).filter(b => b.siteId === (t?.id || t) && present(b)).reduce((n,b) => n+b.count,0) + hungerIncorporationWork(s).filter(j => (!j.seriesId || j.processingMode==='local') && j.siteId === (t?.id || t) && ['incorporate','feed'].includes(j.kind)).reduce((n,j) => n+j.count,0) + hungerIncorporationWork(s).filter(j => j.kind === 'evacuate' && j.targetId === (t?.id || t)).reduce((n, j) => n + j.count, 0)) * T.spacePerPerson;
export const hungerIncorporationCapital = (s, t = null) => batches(s).filter(b => present(b) && (!t || b.siteId === (t?.id || t))).reduce((n, b) => n + b.capital, 0);
export const hungerIncorporationDestructionReason = (s, t) => hungerIncorporationNativePopulation(s, t) ? 'Living or reserved civilians remain here. Cancel pending processing and physically evacuate supported cohorts before destroying this site.' : '';
function access(s, t, api = {}) {
  if (!t?.owned || !t.discovered || t.ruined || !(t.health > 0)) return 'A surviving, discovered local body under your command is required.';
  if (daughterAt(s, t) || t.owner === 'sibling') return 'Another mind owns this body.';
  if (t.owner && !occupied(s, t) && !territorialAccess(s, t)) return 'Restore the actual local access agreement.';
  return api.authorityReason?.(s, t) || '';
}
// A civic institution's legitimacy does not depend on a player subsidy.
// Both independent and shared assets must retain their own paid, maintained body.
function maintainedCivicInstitution(p, t) {
  return !!p && p.siteId === t?.id && p.actorId === t?.owner && p.status === 'active'
    && p.arrears === 0 && p.paid?.institution > 0 && p.upkeepPaid > 0 && p.uptime > 0;
}
function civicReason(s, t, institutionId) {
  if (occupied(s, t) || t.administration === 'rule') return 'Residents refuse public enrollment under occupation or imposed rule.';
  if (!t.owner || !territorialAccess(s, t) || (s.campaign.factions[t.owner]?.relation ?? -100) < 20) return 'An independent civic partner with actual access and relations of at least 20 must consider the proposal.';
  const p = (s.institutions?.projects || []).find(p => p.id === institutionId);
  if (!maintainedCivicInstitution(p, t)) return 'A genuinely paid, maintained institution owned by this local civic authority must host the decision. Your co-funding is not required.';
  if (!s.discoveries?.includes('language')) return 'Establish actual communication before asking residents.';
  return '';
}
function coercionReason(s, t) {
  return occupied(s, t) || (s.hungerSovereignty?.government === 'unified' && t.administration === 'rule' && !t.owner) ? '' : 'Coercion requires an actual player occupation or a directly ruled, ownerless Unified Mind holding.';
}
function censusReason(s, t) {
  return !Number.isSafeInteger(t?.population) || t.population < passengers(s, t.id) + households(s, t.id) + hungerIncorporationNativePopulation(s, t) ? 'The reserved civilian census is inconsistent. Reconcile the source loss before proceeding.' : '';
}
function transferReason(s, b, target, api = {}, continuing = false) {
  const source = at(s, b?.siteId);
  if (!b || !present(b)) return 'Choose a surviving supported cohort.';
  if (!target || !(source.neighbors || []).includes(target.id) || marineRequiresPassage(source, target) || (source.act || 1) > 3 || (target.act || 1) > 3) return 'Use a real neighboring terrestrial route in the local campaign.';
  if (occupied(s, target) || target.administration === 'rule') return 'The receiving home must be free of occupation and imposed rule.';
  if ((b.civicId && target.owner !== b.civicId) || !territorialAccess(s, target)) return 'The receiving civic authority must be the cohort’s own partner with actual access.';
  if (!b.civicId) { const p = (s.institutions?.projects || []).find(p => maintainedCivicInstitution(p, target)); const why = civicReason(s, target, p?.id); if (why) return why; }
  if (!Number.isSafeInteger(target.population) || target.population > 1e10 - b.count) return 'The receiving census is full.';
  if (!(distributedBodyOperatingCount(s,target,'cortex') || distributedBodyOperatingCount(s,target,'deepcortex'))) return 'Build receiving cognition tissue first.';
  return access(s, target, api) || (!continuing && api.frontierSpaceReason?.(s, target, b.count * T.spacePerPerson)) || '';
}
function coordinationReason(s, b, institutionId, api = {}) {
  if (!b || b.status !== 'supported' || b.coercive) return 'A supported civilian cohort must freely agree to this specific allocation; forced custody grants no operating consent.';
  const t = at(s, b.siteId);
  return access(s, t, api) || censusReason(s, t) || civicReason(s, t, institutionId);
}
export function hungerIncorporationInstitutionEffects(s, p, effects) {
  const b = batches(s).find(b => b.operatingId === p.id && !coordinationReason(s, b, p.id));
  return b ? { ...effects, supply: (effects.supply || 0) + 2, industryMultiplier: (effects.industryMultiplier ?? 1) * .9 } : effects;
}
/** Existing civic owners can finance one physical escape route for a real
 * supported cohort. Preparation uses their maintained asset and treasury, not
 * the player's attention, construction allocation, or duplicated population. */
export function hungerIncorporationCommunityExitQuote(s,p={},api={},continuing=false) {
 const b=batches(s).find(b=>b.id===p.batchId),source=at(s,b?.siteId),target=at(s,p.targetId),actorId=b?.civicId;
 const asset=(s.institutions?.projects||[]).find(i=>i.id===(p.institutionId||p.civicRescue?.institutionId))||(s.institutions?.projects||[]).find(i=>i.siteId===target?.id&&i.actorId===actorId&&['civic_utilities','protected_refuge','independent_habitat'].includes(i.kind)&&i.status==='active'&&i.arrears===0&&i.upkeepPaid>0&&i.uptime>0&&i.paid?.institution>0);
 const result=reason=>({ok:!reason,reason:reason||'',message:reason||'',batchId:b?.id||p.batchId,siteId:source?.id||null,targetId:target?.id||p.targetId,payerId:actorId||null,institutionId:asset?.id||null,cost:T.evacuate.cost,duration:T.evacuate.duration,count:b?.count||0});
 if(!state(s)||s.ending)return result('No living civic departure can begin after this life has ended.');
 if(!b||!present(b)||!b.count||!continuing&&!b.coercive&&b.status!=='suspended')return result('Only a surviving coerced or unsupported cohort is seeking this independent departure.');
 if(!actorId||!s.campaign?.factions?.[actorId])return result('No existing civic treasury represents this cohort.');
 if(!source?.owned||source.ruined||!(source.health>0)||daughterAt(s,source))return result('The cohort’s actual supporting body cannot release a physical chamber.');
 if(occupied(s,source)||source.administration==='rule')return result('Actual occupying guards still block this exit; a resistance attempt cannot teleport people through them.');
 if(!target?.owned||target.ruined||!(target.health>0)||target.owner!==actorId||occupied(s,target)||target.administration==='rule'||daughterAt(s,target))return result('A surviving independent receiving body of this cohort’s civic authority is required.');
 if(!(source.neighbors||[]).includes(target.id)||!(target.neighbors||[]).includes(source.id)||marineRequiresPassage(source,target)||(source.act||1)>3||(target.act||1)>3)return result('No reciprocal neighboring terrestrial route can carry this chamber.');
 const cut=api.livingConflictConnectionReason?.(s,source.id,target.id);if(cut)return result(cut);
 if((s.forces?.operations||[]).some(o=>['moving','fighting','holding'].includes(o.status)&&o.actorId!==actorId&&[source.id,target.id].includes(o.targetId)))return result('A hostile physical deployment makes the rescue route unsafe.');
 if(!api.humanAgendaObserver?.(s,actorId,source.id))return result('This civic authority has no actual observation of the cohort’s place.');
 if(!asset||asset.siteId!==target.id||asset.actorId!==actorId||asset.status!=='active'||asset.arrears!==0||!(asset.upkeepPaid>0)||!(asset.uptime>0)||!(asset.paid?.institution>0))return result('A maintained, paid civic receiving installation must provide the rescue logistics.');
 if(!(distributedBodyOperatingCount(s,target,'cortex')||distributedBodyOperatingCount(s,target,'deepcortex')))return result('The receiving body needs real cognition tissue for these living chambers.');
 if(!Number.isSafeInteger(target.population)||target.population>1e10-b.count)return result('The receiving census has no room.');
 const census=censusReason(s,source);if(census)return result(census);
 if(!continuing&&hungerIncorporationWork(s).some(j=>j.batchId===b.id))return result('This cohort already has a physical commitment.');
 if(!continuing&&jobs(s).length>=T.limit)return result('The bounded incorporation record is full.');
 if(!continuing&&s.campaign.factions[actorId].biomass<T.evacuate.cost)return result('The existing civic treasury needs 80 biomass for rescue transport.');
 const space=!continuing&&api.frontierSpaceReason?.(s,target,b.count*T.spacePerPerson);if(space)return result(space);
 if(!api.recordLifeAccountOutcome||!s.lifeAccount)return result('The native departure recorder is unavailable.');
 return result('');
}
export function hungerIncorporationCommunityExit(s,p={},api={}) {
 const q=hungerIncorporationCommunityExitQuote(s,p,api);if(!q.ok)return q;
 const b=batches(s).find(b=>b.id===q.batchId),bank=s.campaign.factions[q.payerId],source=at(s,q.siteId);
 const j={id:`incorporation-job-${++state(s).serial}`,kind:'evacuate',siteId:q.siteId,ownerAtStart:source.owner||null,count:b.count,processingUnits:null,industryLost:0,yieldPerPerson:null,quotedYield:0,yielded:0,coercive:false,institutionId:null,decisionId:null,batchId:b.id,targetId:q.targetId,cost:q.cost,duration:q.duration,energy:0,attention:0,progress:0,status:'building',startedAt:time(s),endedAt:null,reason:'',civicRescue:{actorId:q.payerId,institutionId:q.institutionId}};
 bank.biomass-=q.cost;bank.spent=(bank.spent||0)+q.cost;state(s).jobs.push(j);
 return {ok:true,jobId:j.id,cost:q.cost,payerId:q.payerId,targetId:q.targetId};
}
export function hungerIncorporationCommunityResistance(s,{batchId}={}) {
 const b=batches(s).find(b=>b.id===batchId);if(!b||!present(b)||s.ending||b.resistance)return bad('This cohort has no new bounded resistance action.');
 const o=(s.forces?.occupations||[]).find(o=>o.siteId===b.siteId&&o.actorId==='player'),amount=b.coercive&&o?Math.min(5,Math.max(0,100-o.resistance)):0,withdrawnInstitutionId=b.operatingId;
 if(!amount&&!withdrawnInstitutionId)return bad('No held civic work or occupying administration can be opposed here.');
 b.resistance={at:time(s),siteId:b.siteId,occupationAt:o?.establishedAt??null,amount,withdrawnInstitutionId:withdrawnInstitutionId||null};
 if(amount)o.resistance+=amount;b.operatingId=null;
 return {ok:true,nativeId:`${b.id}:resistance`,batchId:b.id,resistanceAdded:amount,withdrawnInstitutionId:withdrawnInstitutionId||null};
}
export function hungerIncorporationWorkReason(s, j, api = {}) {
  const coexistence=api.coexistenceGuard?.(s,`life-incorporation-${j.kind}`,{siteId:j.siteId,mode:j.coercive?'forced':'voluntary'});if(coexistence)return coexistence;
  if(j.civicRescue)return hungerIncorporationCommunityExitQuote(s,{batchId:j.batchId,targetId:j.targetId,civicRescue:j.civicRescue},api,true).reason;
  const t = at(s, j.siteId);
  const base = access(s, t, api) || censusReason(s, t);
  if (base) return base;
  if ((t.owner || null) !== j.ownerAtStart) return 'The original local authority has changed.';
  if (j.kind === 'coordinate') return coordinationReason(s, batches(s).find(b => b.id === j.batchId), j.institutionId, api);
  if (j.kind === 'evacuate') return transferReason(s, batches(s).find(b => b.id === j.batchId), at(s, j.targetId), api, true);
  if (j.kind === 'feed' && !['migratory','conversion'].includes(s.hungerSovereignty?.strategy)) return 'The current feeding strategy no longer permits this destructive processing.';
  if (j.kind === 'feed' && processingUnits(s,t) < j.processingUnits) return 'Restore the actual processing anatomy committed to this batch.';
  if (j.coercive) return coercionReason(s, t);
  const why = civicReason(s, t, j.institutionId);
  if (why) return why;
  if (j.kind === 'incorporate') {
    const d = state(s).decisions.find(d => d.id === j.decisionId);
    if (!d || d.jobId !== j.id || time(s) > d.expiresAt) return 'This bounded civic decision has expired or does not cover this cohort.';
  }
  return '';
}
function start(s, kind, p) {
  const t = at(s, p.siteId), terms = kind === 'feed' ? hungerIncorporationFeedQuote(s, t, p.count) : T[kind];
  const j = { id: `incorporation-job-${++state(s).serial}`, kind, siteId: t.id, ownerAtStart: t.owner || null, count: p.count, processingUnits: kind === 'feed' ? terms.processingUnits : null, industryLost: 0, yieldPerPerson: kind === 'feed' ? terms.yield / p.count : null, quotedYield: kind === 'feed' ? terms.yield : 0, yielded: 0, coercive: !!p.coercive, institutionId: p.institutionId || null, decisionId: p.decisionId || null, batchId: p.batchId || null, targetId: p.targetId || null, cost: terms.cost, duration: terms.duration, energy: terms.energy, attention: terms.attention, progress: 0, status: 'building', startedAt: time(s), endedAt: null, reason: '' };
  if(kind==='incorporate'&&p.coercive&&!t.owner){const o=(s.forces?.occupations||[]).find(o=>o.siteId===t.id&&o.actorId==='player'),op=(s.forces?.operations||[]).filter(op=>op.actorId==='player'&&op.kind==='secure'&&op.targetId===t.id&&op.status==='won'&&op.startedAt<=o?.establishedAt).at(-1);if(o?.previousOwner&&op?.civicCapture?.previousOwner===o.previousOwner&&op.civicCapture.at===o.establishedAt)j.civicOrigin={civicId:o.previousOwner,occupationAt:o.establishedAt,operationId:op.id};}
  if(kind==='feed')j.material={grossPerPerson:30,grossInput:0,processingLoss:0};
  t.biomass -= j.cost; s.stats.spent += j.cost; state(s).jobs.push(j);
  return j;
}
function consequence(s, t) {
  const f = s.campaign.factions[t.owner];
  if (f) f.relation = Math.max(-100, f.relation - 20);
  for (const o of s.forces?.occupations || []) if (o.siteId === t.id && o.actorId === 'player') o.resistance = Math.min(100, (o.resistance || 0) + 15);
}
// Preview the same native gates used at commitment time. This function owns no
// state and never initializes records, reserves people, spends, or writes receipts.
// Injected authority/project/frontier reason providers must also be read-only.
export function hungerIncorporationActionQuote(s, action, p = {}, api = {}) {
  if (!action.startsWith('life-incorporation-')) return null;
  if(action==='life-incorporation-feed-series')return feedingSeriesQuote(s,p,seriesContext(),api);
  const kind = action.slice('life-incorporation-'.length);
  const q = { kind, siteId: null, count: null, cost: 0, duration: 0, energy: 0, attention: 0, coercive: false, id: null, batchId: null, institutionId: null, decisionId: null, targetId: null };
  const result = (reason = '') => ({ ...q, ok: !reason, message: reason, reason });
  if (!state(s) || s.ending || s.event || s.lifeStory?.pending) return result('Resolve the current moment before changing civilian support.');
  if (kind === 'cancel') {
    const j = hungerIncorporationWork(s).find(j => j.id === p.id);
    if (!j) return result('Choose an unfinished commitment.');
    if(j.civicRescue)return result('This independently financed civilian rescue is under civic command.');
    Object.assign(q, { id: j.id, siteId: j.siteId, count: j.count });
    const why = access(s, at(s, j.siteId), api); if (why) return result(why);
    return result();
  }
  if (kind === 'release') {
    const b = batches(s).find(b => b.id === p.batchId);
    if (!b || !present(b) || !b.coercive || b.releasedAt !== null) return result('Choose a surviving cohort still held in forced custody.');
    Object.assign(q, { batchId: b.id, siteId: b.siteId, count: b.count, coercive: true });
    const why = access(s, at(s, b.siteId), api); if (why) return result(why);
    return result();
  }
  if (kind === 'stop-coordinate') {
    const b = batches(s).find(b => b.id === p.batchId);
    if (!b || !b.operatingId) return result('No agreed operating allocation is active.');
    Object.assign(q, { batchId: b.id, siteId: b.siteId, count: b.count, institutionId: b.operatingId });
    const why = access(s, at(s, b.siteId), api); if (why) return result(why);
    return result();
  }
  if (!['petition', 'incorporate', 'feed', 'evacuate', 'coordinate'].includes(kind)) return result('Choose a supported incorporation action.');
  const b = batches(s).find(b => b.id === p.batchId), t = at(s, ['evacuate', 'coordinate'].includes(kind) ? b?.siteId : p.siteId);
  if(['evacuate','coordinate'].includes(kind)&&(s.hungerUnification?.jobs||[]).some(j=>j.sourceBatchId===b?.id&&j.status==='building'))return result('An exact identity transition reserves this cohort; cancel it before another movement or operating allocation.');
  const count = ['evacuate', 'coordinate'].includes(kind) ? b?.count : p.count;
  const terms = kind === 'feed' && Number.isSafeInteger(count) ? hungerIncorporationFeedQuote(s, t, count, api) : T[kind];
  Object.assign(q, { siteId: t?.id || null, count: Number.isSafeInteger(count) ? count : null, cost: terms.cost, duration: terms.duration, energy: terms.energy, attention: terms.attention });
  if (kind === 'feed' && Number.isSafeInteger(count)) Object.assign(q, { processingUnits: terms.processingUnits, maximum: terms.maximum, yield: terms.yield, industryLost: terms.industryLost });
  let why = access(s, t, api); if (why) return result(why);
  if (!api.feedSeriesBase&&(jobs(s).length >= T.limit || batches(s).length >= T.limit)) return result('The bounded incorporation record is full.');
  if (!Number.isSafeInteger(count) || count < 1 || count > (kind === 'feed' ? T.feedMaximum : T.maximum)) return result(`Choose a bounded number of real civilian places.`);
  const coercive = kind === 'feed' || kind === 'incorporate' && p.mode === 'forced';
  q.coercive = coercive;
  let d = null;
  if (kind === 'coordinate') {
    why = coordinationReason(s, b, p.institutionId, api);
    if (hungerIncorporationWork(s).some(j => j.batchId === b?.id) || jobs(s).some(j => j.batchId === b?.id && j.kind === 'coordinate' && j.status !== 'cancelled')) why = 'This cohort already has a movement or one-time operating commitment.';
    if (batches(s).some(q => q.operatingId === p.institutionId) || hungerIncorporationWork(s).some(j => j.kind === 'coordinate' && j.institutionId === p.institutionId)) why = 'This institution already has a cohort allocation.';
  } else if (kind === 'evacuate') {
    why = transferReason(s, b, at(s, p.targetId), api);
    if (hungerIncorporationWork(s).some(j => j.batchId === b?.id)) why = 'This cohort already has a physical movement commitment.';
  } else {
    if (count > available(s, t)) return result('These people are already reserved, named household members, passengers, or absent.');
    if (kind === 'feed' && terms.reason) return result(terms.reason);
    if (kind === 'petition') why = civicReason(s, t, p.institutionId);
    else if (coercive) why = coercionReason(s, t);
    else {
      d = state(s).decisions.find(d => d.id === p.decisionId);
      if (!d || d.siteId !== t.id || d.count !== count || d.jobId || time(s) > d.expiresAt) why = 'Obtain an unused, current civic decision for this exact cohort size.';
      else why = civicReason(s, t, d.institutionId);
    }
    if (kind === 'incorporate' && !(distributedBodyOperatingCount(s,t,'cortex') || distributedBodyOperatingCount(s,t,'deepcortex'))) why = 'Build actual local cognition tissue before incorporating living people.';
    if (coercive && p.confirm !== true) why = 'Explicitly confirm forced custody or irreversible civilian feeding.';
  }
  if (why) return result(why);
  if (!api.recordLifeAccountOutcome || !s.lifeAccount) return result('Prospective life-account recording must be available before committing people.');
  if (t.biomass < terms.cost) return result(`Keep ${terms.cost} local biomass for this paid commitment.`);
  why = api.projectReason?.(s, terms.cost, t, terms.attention) || (kind === 'incorporate' && api.frontierSpaceReason?.(s, t, count * T.spacePerPerson));
  if (why) return result(why);
  Object.assign(q, { coercive, institutionId: (['petition','coordinate'].includes(kind) ? p.institutionId : d?.institutionId) || null, decisionId: d?.id || null, batchId: ['evacuate','coordinate'].includes(kind) ? b.id : null, targetId: kind === 'evacuate' ? at(s, p.targetId).id : null });
  return result();
}
const seriesContext=()=>({available,consequence,workReason:hungerIncorporationWorkReason,baseQuote:(s,p,api)=>hungerIncorporationActionQuote(s,'life-incorporation-feed',p,{...api,feedSeriesBase:true})});
export function hungerIncorporationAction(s, action, p = {}, api = {}) {
  if(action==='life-incorporation-feed-series')return feedingSeriesStart(s,p,seriesContext(),api);
  const q = hungerIncorporationActionQuote(s, action, p, api);
  if (!q) return null;
  if (!q.ok) return bad(q.message);
  if (q.kind === 'cancel') {
    const j = hungerIncorporationWork(s).find(j => j.id === q.id);
    if(j.seriesId)return feedingSeriesCancel(s,j.id);
    j.status = 'cancelled'; j.endedAt = time(s); if(!j.civicRescue)s.stats.lost += j.cost;
  } else if (q.kind === 'release') {
    const b = batches(s).find(b => b.id === q.batchId);
    b.releasedAt = time(s); b.releaseSiteId = b.siteId; b.coercive = false; b.operatingId = null;
  } else if (q.kind === 'stop-coordinate') {
    batches(s).find(b => b.id === q.batchId).operatingId = null;
  } else {
    const j = start(s, q.kind, { siteId: q.siteId, count: q.count, coercive: q.coercive, institutionId: q.institutionId, decisionId: q.decisionId, batchId: q.batchId, targetId: q.kind === 'evacuate' ? p.targetId : null });
    if (q.decisionId) state(s).decisions.find(d => d.id === q.decisionId).jobId = j.id;
    if (q.coercive) consequence(s, at(s, q.siteId));
  }
  return good();
}
function sync(s, t) { if (t.id === 'metropolis' && s.campaign.city) s.campaign.city.population = t.population; }
// Prepare only owned mutation roots. The injected recorder mutates the detached
// account. Source references outside these roots remain stable on commit.
function transaction(s, mutate, event, api) {
  if (!api.recordLifeAccountOutcome || !s.lifeAccount) return bad('Life-account recorder unavailable.');
  const c = { ...s, foodVulnerability:s.foodVulnerability?structuredClone(s.foodVulnerability):undefined, sites: structuredClone(s.sites), campaign: structuredClone(s.campaign), stats: structuredClone(s.stats), hungerIncorporation: structuredClone(state(s)), lifeAccount: structuredClone(s.lifeAccount), fleet: s.fleet ? structuredClone(s.fleet) : undefined };
  mutate(c);
  const result = api.recordLifeAccountOutcome(c, event);
  if (!result?.ok || result.duplicate) return bad(result?.message || 'The outcome identity already exists; reconcile this transaction.');
  for (const t of s.sites) Object.assign(t, at(c, t.id));
  Object.assign(s.campaign, c.campaign); Object.assign(s.stats, c.stats);
  if(c.foodVulnerability)s.foodVulnerability=c.foodVulnerability;s.hungerIncorporation = c.hungerIncorporation; s.lifeAccount = c.lifeAccount; if(c.fleet)s.fleet=c.fleet; s.totalGathered=c.totalGathered;
  return good();
}
const receipt = (s, id, outcome, count, siteId, coercive, eventId = 'completion') => ({ sourceSystem: 'incorporation', sourceId: id, eventId, at: time(s), siteId, domainId: null, outcome, people: count, coercive, legacyLossRef: null });
function complete(s, id, api) {
  const j = jobs(s).find(j => j.id === id), t = at(s, j.siteId);
  if (j.kind === 'petition') {
    j.status = 'complete'; j.endedAt = time(s); j.reason = '';
    state(s).decisions.push({ id: `decision-${j.id}`, sourceJobId: j.id, siteId: t.id, civicId: t.owner, institutionId: j.institutionId, count: j.count, acceptedAt: time(s), expiresAt: time(s) + T.consentLifetime, jobId: null });
    return good();
  }
  if (j.kind === 'coordinate') {
    const b = batches(s).find(b => b.id === j.batchId);
    b.operatingId = j.institutionId; b.capital += j.cost;
    j.status = 'complete'; j.endedAt = time(s); j.reason = '';
    return good();
  }
  return transaction(s, c => {
    const q = jobs(c).find(q => q.id === id), source = at(c, q.siteId);
    q.status = 'complete'; q.endedAt = time(c); q.reason = '';
    if (q.kind === 'incorporate') batches(c).push({ id: `cohort-${id}`, sourceJobId: id, siteId: q.siteId, civicId: q.civicOrigin?.civicId||q.ownerAtStart, count: q.count, coercive: q.coercive, status: 'supported', capital: q.cost, completedAt: time(c), lostAt: null, unsupportedSeconds: 0, paidUpkeep: 0, operatingId: null, lossCause: null, releasedAt: null, releaseSiteId: null });
    if (q.kind === 'feed') { q.industryLost = Math.max(0, source.industry || 0) * q.count / source.population; source.industry = Math.max(0, (source.industry || 0) - q.industryLost); source.population -= q.count; const food=resolveFoodCondition(c,{holderKey:`incorporation:${q.id}`,rawKg:q.count*30,massBefore:q.count*30,baseUsableKg:q.quotedYield,digestorId:`site:${source.id}`,siteId:source.id},api.foodVulnerabilityApi||api);q.yielded=food.usableKg;if(food.wasteExtraKg)q.rejectedWasteKg=food.wasteExtraKg; if(q.material){q.material.grossInput=q.count*q.material.grossPerPerson;q.material.processingLoss=q.material.grossInput-q.yielded;} api.recordHarvestOutput?.(c, source, q.yielded); source.biomass += q.yielded; c.stats.gathered += q.yielded; c.totalGathered = (c.totalGathered || 0) + q.yielded; sync(c, source); }
    if (q.kind === 'evacuate') {
      const b = batches(c).find(b => b.id === q.batchId), target = at(c, q.targetId);
      source.population -= q.count; target.population += q.count; b.siteId = target.id; b.coercive = false; b.operatingId = null; sync(c, source); sync(c, target);
    }
  }, receipt(s, id, j.kind === 'incorporate' ? 'converted-living' : j.kind === 'feed' ? 'consumed' : 'evacuated', j.count, t.id, j.coercive), api);
}
export function hungerIncorporationTick(s, f = {}, dt, api = {}) {
  if (!state(s) || s.ending || !(dt > 0)) return;
  dt = Math.min(dt, Math.max(0, time(s) - state(s).lastTickAt)); if (!dt) return;
  state(s).lastTickAt = time(s);
  const paid = new Map(s.sites.map(t => [t.id, Math.max(0, f.siteRates?.[t.id]?.hungerIncorporationUpkeep || 0) * dt]));
  for (const id of batches(s).filter(present).map(b => b.id)) {
    const b = batches(s).find(b => b.id === id), t = at(s, b.siteId), rate = f.siteRates?.[b.siteId];
    if (censusReason(s, t)) continue; // Never invent or double-count an external loss.
    const due = b.count * T.upkeepPerPerson * dt, payment = Math.min(due, paid.get(t.id) || 0);
    paid.set(t.id, (paid.get(t.id) || 0) - payment); b.paidUpkeep += payment;
    const supported = !t.ruined && t.health > 0 && payment + 1e-8 >= due && rate?.service >= .999 && rate?.maintenanceFactor >= .999;
    b.status = supported ? 'supported' : 'suspended'; b.unsupportedSeconds = supported ? 0 : b.unsupportedSeconds + dt;
    if (b.unsupportedSeconds >= T.grace) transaction(s, c => {
      const q = batches(c).find(q => q.id === id), source = at(c, q.siteId);
      source.population -= q.count; sync(c, source); c.stats.lost += q.capital; q.capital = 0; q.status = 'lost'; q.lossCause = 'support'; q.operatingId = null; q.lostAt = time(c);
      for (const j of hungerIncorporationWork(c).filter(j => j.batchId === id)) { j.status = 'cancelled'; j.endedAt = time(c); if(!j.civicRescue)c.stats.lost += j.cost; }
    }, receipt(s, id, 'conversion-death', b.count, b.siteId, b.coercive, 'support-loss'), api);
  }
  for (const id of jobs(s).filter(j=>j.status==='building').map(j => j.id)) {
    const j = jobs(s).find(j => j.id === id), why = hungerIncorporationWorkReason(s, j, api), rate = f.hungerRates?.[id];
    const civicRate=j.civicRescue?Math.min(1,Math.max(0,at(s,j.targetId)?.industry||0)/4):null;
    j.reason = why || (j.civicRescue?'':rate?.reason || 'Waiting for shared work allocation.');
    if(j.civicRescue){if(why)continue;j.progress=Math.min(j.duration,j.progress+dt*civicRate);if(j.progress>=j.duration){const result=complete(s,id,api);if(!result.ok)jobs(s).find(j=>j.id===id).reason=result.message;}continue;}
    if (why || !rate || !Number.isFinite(rate.rate)) continue;
    j.progress = Math.min(j.duration, j.progress + dt * Math.max(0, Math.min(1, rate.rate))*(j.kind==='feed'?foodTreatmentWorkFactor(s,`site:${j.siteId}`):1));
    if (j.progress >= j.duration) { const result = complete(s, id, api); if (!result.ok) jobs(s).find(j => j.id === id).reason = result.message; }
  }
  feedingSeriesTick(s,f,dt,seriesContext(),api);
}
export function hungerIncorporationView(s, api = {}) {
  const reached = t => t.discovered && (t.act || 1) <= (s.campaign?.act || 1);
  const candidates = s.sites.filter(t => reached(t) && t.population > 0 && !access(s,t,api));
  const history = jobs(s).length || (state(s)?.feedSeries?.length||0) || batches(s).length || (state(s)?.decisions.length || 0);
  const selectedId = s.selectedSite || candidates[0]?.id || batches(s)[0]?.siteId || jobs(s)[0]?.siteId || null;
  const name = id => at(s,id)?.name || 'This place';
  const institutionName = p => p.name || (p.kind ? p.kind.replaceAll('_',' ') : 'Shared local institution');
  const predatory = ['migratory','conversion'].includes(s.hungerSovereignty?.strategy);
  const siteViews = candidates.map(t => {
    const custody = batches(s).some(b=>b.siteId===t.id && present(b) && b.coercive);
    return { id:t.id, name:t.name, available:available(s,t), reserved:hungerIncorporationNativePopulation(s,t), reason:access(s,t,api), forceReason:access(s,t,api)||coercionReason(s,t), showCoercion:!coercionReason(s,t)&&(predatory||custody), showFeeding:predatory&&!coercionReason(s,t), feedQuote:hungerIncorporationFeedQuote(s,t,null,api), institutions:(s.institutions?.projects||[]).filter(p=>p.siteId===t.id && p.actorId===t.owner).map(p=>({id:p.id,name:institutionName(p),reason:civicReason(s,t,p.id)})) };
  });
  const ongoingIds = new Set([...batches(s).filter(present).map(b=>b.siteId),...hungerIncorporationWork(s).map(j=>j.siteId),...(state(s)?.decisions||[]).filter(d=>!d.jobId&&time(s)<=d.expiresAt).map(d=>d.siteId)]);
  return { visible:!!state(s)&&!!(history||candidates.length), terms:T, rules:INCORPORATION_RULES, selectedId, selectedName:reached(at(s,selectedId)||{})?name(selectedId):'Selected place', living:batches(s).filter(present).reduce((n,b)=>n+b.count,0), sites:siteViews, otherSupport:[...ongoingIds].filter(id=>id!==selectedId).map(id=>({id,name:name(id),living:batches(s).filter(b=>b.siteId===id&&present(b)).reduce((n,b)=>n+b.count,0)})), feedSeries:structuredClone((state(s)?.feedSeries||[]).filter(r=>!access(s,at(s,r.siteId),api)&&(!api.nativeTargetVisible||api.nativeTargetVisible(s,r.siteId)))), jobs:[...jobs(s),...feedingSeriesWork(s).filter(j=>!access(s,at(s,j.siteId),api)&&(!api.nativeTargetVisible||api.nativeTargetVisible(s,j.siteId)))].map(j=>({...structuredClone(j),siteName:name(j.siteId),targetName:j.targetId?name(j.targetId):null})), decisions:structuredClone(state(s)?.decisions||[]), batches:batches(s).map(b=>({...structuredClone(b),siteName:name(b.siteId),originalCount:jobs(s).find(j=>j.id===b.sourceJobId)?.count||b.count,forcedOriginally:!!jobs(s).find(j=>j.id===b.sourceJobId)?.coercive,censusReason:censusReason(s,at(s,b.siteId)),operations:(s.institutions?.projects||[]).filter(p=>p.siteId===b.siteId&&p.actorId===at(s,b.siteId)?.owner).map(p=>({id:p.id,name:institutionName(p),reason:coordinationReason(s,b,p.id,api)})),transfers:s.sites.filter(t=>reached(t)&&(at(s,b.siteId)?.neighbors||[]).includes(t.id)).map(t=>({id:t.id,name:t.name,reason:transferReason(s,b,t,api)}))})) };
}

/** Native disposition of independent support chambers into unified tissue.
 * Caller owns the census subtraction and must commit this on its detached state. */
export function hungerIncorporationIdentitySource(s,batchId,count,excludeJobId=null) {
 const b=batches(s).find(b=>b.id===batchId);
 if(!b||!present(b)||!Number.isSafeInteger(count)||count<1||count>b.count)return bad('Choose a surviving supported civilian cohort.');
 if(hungerIncorporationWork(s).some(j=>j.batchId===batchId))return bad('Finish this cohort’s physical movement or operating preparation first.');
 if((s.hungerUnification?.jobs||[]).some(j=>j.sourceBatchId===batchId&&j.status==='building'&&j.id!==excludeJobId))return bad('This exact cohort already has an identity commitment.');
 return {ok:true,siteId:b.siteId,count:b.count,coercive:b.coercive,capital:b.capital*count/b.count};
}
export function hungerIncorporationApplyIdentityTransition(s,batchId,ref,count,jobId) {
 const q=hungerIncorporationIdentitySource(s,batchId,count,jobId);if(!q.ok)return q;
 const e=(s.lifeAccount?.receipts||[]).find(e=>e.sourceSystem===ref.sourceSystem&&e.sourceId===ref.sourceId&&e.eventId===ref.eventId);
 if(!e||e.sourceSystem!=='unification'||e.outcome!=='unified-living'||e.people!==count||e.siteId!==q.siteId)return bad('The native identity disposition requires the exact committed living-unification receipt.');
 const m=state(s);m.identityTransitions||=[];
 if(m.identityTransitions.some(r=>r.sourceSystem===ref.sourceSystem&&r.sourceId===ref.sourceId&&r.eventId===ref.eventId))return bad('This identity disposition was already applied.');
 const b=batches(s).find(b=>b.id===batchId);
 m.identityTransitions.push({...ref,batchId,siteId:b.siteId,at:time(s),people:count,capitalMoved:q.capital});
 b.count-=count;b.capital-=q.capital;b.operatingId=null;
 if(b.count===0){b.status='unified';b.unifiedAt=time(s);b.capital=0;}
 return {ok:true,capitalMoved:q.capital};
}

const referenceKey = r => JSON.stringify([r.sourceSystem, r.sourceId, r.eventId]);
function sourceLossReceipt(s, ref, api = {}, component = null) {
  if (!ref || Object.keys(ref).sort().join(',') !== 'eventId,sourceId,sourceSystem' || ref.sourceSystem === 'incorporation') return null;
  const receipt = (s.lifeAccount?.receipts || []).find(e => referenceKey(e) === referenceKey(ref));
  if (!receipt || !['destroyed','consumed','conversion-death'].includes(receipt.outcome) || !at(s, receipt.siteId) || receipt.domainId !== null) return null;
  if (component && (component.siteId !== receipt.siteId || component.at !== receipt.at || !Number.isSafeInteger(component.people) || component.people < 0 || component.people > receipt.people)) return null;
  if (component && api.validateLifeAccountLossReference && !api.validateLifeAccountLossReference(s, ref, component).ok) return null;
  return receipt;
}
/** Call inside the source's detached people/death-receipt transaction, after its
 * actual census mutation. This function never subtracts population or records
 * another death. It commits only module/capital changes on full validation. */
export function reconcileHungerIncorporationExternalLoss(s, ref, allocations = null, api = {}) {
  if (!state(s)) return good();
  if (!ref || typeof ref !== 'object') return bad('Choose the exact authoritative source death receipt.');
  const existing = state(s).externalLosses.find(e => referenceKey(e) === referenceKey(ref));
  if (existing) {
    if (allocations !== null && JSON.stringify(allocations) !== JSON.stringify(existing.allocations.map(({batchId,people})=>({batchId,people})))) return bad('Conflicting reuse of an external casualty identity.');
    return { ok: true, duplicate: true };
  }
  const receipt = sourceLossReceipt(s, ref, api);
  if (!receipt || receipt.at !== time(s)) return bad('Reconciliation needs the just-recorded, actual external site death receipt.');
  if (state(s).externalLosses.length >= T.limit) return bad('The external casualty record is full.');
  const c = { ...s, hungerIncorporation: structuredClone(state(s)), stats: structuredClone(s.stats) }, t = at(c, receipt.siteId);
  if (!Number.isSafeInteger(t.population) || t.population < 0) return bad('The source must first apply its exact actual census loss.');
  const cancelledJobIds = [];
  for (const j of hungerIncorporationWork(c).filter(j => j.siteId === t.id || j.targetId === t.id)) {
    j.status = 'cancelled'; j.endedAt = time(c); j.reason = 'External population loss interrupted this exact physical commitment.';
    if(!j.civicRescue)c.stats.lost += j.cost; cancelledJobIds.push(j.id);
  }
  let chosen = allocations;
  if (chosen === null) {
    let deficit = Math.max(0, hungerIncorporationNativePopulation(c, t) - Math.max(0, t.population - passengers(c,t.id) - households(c,t.id)));
    chosen = [];
    for (const b of batches(c).filter(b => b.siteId === t.id && present(b))) { const people = Math.min(deficit, b.count); if (people) chosen.push({ batchId: b.id, people }); deficit -= people; }
  }
  if (!Array.isArray(chosen) || chosen.length > T.limit) return bad('Choose an exact bounded list of actual affected cohorts.');
  const total = chosen.reduce((n,a) => n + (a?.people || 0), 0);
  if (!sourceLossReceipt(c, ref, api, {siteId:t.id,at:receipt.at,people:total})) return bad('Cohort components exceed or conflict with the authoritative source death receipt.');
  const ids = new Set(), components = [];
  for (const a of chosen) {
    const b = batches(c).find(b => b.id === a?.batchId);
    if (!a || Object.keys(a).sort().join(',') !== 'batchId,people' || ids.has(a.batchId) || !b || !present(b) || b.siteId !== t.id || !Number.isSafeInteger(a.people) || a.people < 1 || a.people > b.count) return bad('Each component must name distinct actual living cohort victims at this site.');
    ids.add(a.batchId);
    const capitalLost = b.capital * a.people / b.count;
    b.count -= a.people; b.capital -= capitalLost; b.operatingId = null; c.stats.lost += capitalLost;
    if (!b.count) { b.status = 'lost'; b.lossCause = 'external'; b.lostAt = receipt.at; b.capital = 0; }
    components.push({ batchId:b.id, people:a.people, capitalLost });
  }
  if (hungerIncorporationNativePopulation(c,t) && censusReason(c,t)) return bad('The source loss leaves more reserved civilians than its actual remaining census; include all affected cohorts.');
  state(c).externalLosses.push({ ...ref, siteId:t.id, at:receipt.at, allocations:components, cancelledJobIds });
  s.hungerIncorporation = state(c); Object.assign(s.stats,c.stats);
  return good();
}
export function restoreHungerIncorporation(raw, s, api = {}) {
  const fail = () => { throw new Error('Invalid prospective incorporation record.'); };
  const shape = (x, keys) => { if (!x || Object.getPrototypeOf(x) !== Object.prototype || Object.keys(x).length !== keys.length || keys.some(k => !Object.hasOwn(x, k))) fail(); };
  const num = (n, max = 1e12) => { if (!Number.isFinite(n) || n < 0 || n > max) fail(); };
  const when = n => num(n, time(s));
  const count = n => { if (!Number.isSafeInteger(n) || n < 1 || n > T.maximum) fail(); };
  const seen = new Set();
  shape(raw, ['version', 'serial', 'lastTickAt', 'jobs', 'batches', 'decisions', 'externalLosses',...(raw.identityTransitions===undefined?[]:['identityTransitions']),...(raw.feedSeries===undefined?[]:['feedSeries'])]);
 if(raw.identityTransitions!==undefined&&(!Array.isArray(raw.identityTransitions)||raw.identityTransitions.length>T.limit))fail();
 const identityKeys=new Set();for(const r of raw.identityTransitions||[]){shape(r,['sourceSystem','sourceId','eventId','batchId','siteId','at','people','capitalMoved']);const key=JSON.stringify([r.sourceSystem,r.sourceId,r.eventId]);if(identityKeys.has(key))fail();identityKeys.add(key);count(r.people);num(r.capitalMoved);when(r.at);const e=(s.lifeAccount?.receipts||[]).find(e=>e.sourceSystem===r.sourceSystem&&e.sourceId===r.sourceId&&e.eventId===r.eventId);if(!raw.batches.some(b=>b.id===r.batchId)||!e||e.sourceSystem!=='unification'||e.outcome!=='unified-living'||e.people!==r.people||e.siteId!==r.siteId||e.at!==r.at)fail();}
  if (raw.version !== 2 || !Number.isSafeInteger(raw.serial) || raw.serial < 0 || raw.serial > T.limit) fail();
  when(raw.lastTickAt);
  for (const key of ['jobs', 'batches', 'decisions', 'externalLosses']) if (!Array.isArray(raw[key]) || raw[key].length > T.limit) fail();
  if (raw.serial !== raw.jobs.length) fail();
  const proof = (id, eventId, outcome, people, siteId, coercive, atTime) => {
    const matches = (s.lifeAccount?.receipts || []).filter(e => e.sourceSystem === 'incorporation' && e.sourceId === id && e.eventId === eventId);
    if (matches.length !== 1) fail();
    const e = matches[0];
    if (e.outcome !== outcome || e.people !== people || e.siteId !== siteId || e.domainId !== null || e.coercive !== coercive || e.at !== atTime || e.legacyLossRef !== null) fail();
    seen.add(`${id}:${eventId}`);
  };
  const externalKeys = new Set(), cancelledByLoss = new Set();
  for (const e of raw.externalLosses) {
    shape(e, ['sourceSystem','sourceId','eventId','siteId','at','allocations','cancelledJobIds']);
    if (externalKeys.has(referenceKey(e)) || !Array.isArray(e.allocations) || e.allocations.length > T.limit || !Array.isArray(e.cancelledJobIds) || e.cancelledJobIds.length > T.limit) fail();
    externalKeys.add(referenceKey(e));
    const ids = new Set();
    for (const a of e.allocations) {
      shape(a, ['batchId','people','capitalLost']); count(a.people); num(a.capitalLost);
      if (ids.has(a.batchId) || !raw.batches.some(b => b.id === a.batchId)) fail(); ids.add(a.batchId);
    }
    const ref = {sourceSystem:e.sourceSystem,sourceId:e.sourceId,eventId:e.eventId};
    if (!sourceLossReceipt(s,ref,api,{siteId:e.siteId,at:e.at,people:e.allocations.reduce((n,a)=>n+a.people,0)})) fail();
    for (const id of e.cancelledJobIds) {
      const j = raw.jobs.find(j => j.id === id);
      if (cancelledByLoss.has(id) || !j || j.status !== 'cancelled' || j.endedAt !== e.at || j.siteId !== e.siteId && j.targetId !== e.siteId) fail();
      cancelledByLoss.add(id);
    }
  }
  raw.jobs.forEach((j, index) => {
    shape(j, ['id','kind','siteId','ownerAtStart','count','processingUnits','industryLost','yieldPerPerson','quotedYield','yielded','coercive','institutionId','decisionId','batchId','targetId','cost','duration','energy','attention','progress','status','startedAt','endedAt','reason',...(j.civicRescue===undefined?[]:['civicRescue']),...(j.civicOrigin===undefined?[]:['civicOrigin']),...(j.material===undefined?[]:['material']),...(j.rejectedWasteKg===undefined?[]:['rejectedWasteKg'])]);
    if (j.id !== `incorporation-job-${index + 1}` || !['petition','incorporate','feed','evacuate','coordinate'].includes(j.kind) || !at(s, j.siteId)) fail();
    if (j.kind === 'feed') { if (!Number.isSafeInteger(j.count) || j.count < 1 || j.count > T.feedMaximum || !Number.isSafeInteger(j.processingUnits) || j.processingUnits < 1 || j.processingUnits > 1000 || j.count > j.processingUnits * T.peoplePerProcessingUnit) fail(); } else { count(j.count); if (j.processingUnits !== null) fail(); }
    num(j.quotedYield); num(j.yielded);if(j.material!==undefined){shape(j.material,['grossPerPerson','grossInput','processingLoss']);const m=j.material;if(j.kind!=='feed'||m.grossPerPerson!==30||m.grossInput!==(j.status==='complete'?j.count*m.grossPerPerson:0)||m.processingLoss!==(j.status==='complete'?m.grossInput-j.yielded:0)||m.processingLoss<0)fail();}
    if(j.rejectedWasteKg!==undefined)num(j.rejectedWasteKg,j.quotedYield*.35);
    if (j.kind === 'feed') { num(j.yieldPerPerson, 1e6); if (!(j.yieldPerPerson > 0) || j.quotedYield !== j.count * j.yieldPerPerson || Math.abs(j.yielded+(j.rejectedWasteKg||0)-(j.status === 'complete' ? j.quotedYield : 0))>Math.max(1e-8,j.quotedYield*1e-10)) fail(); }
    else if (j.yieldPerPerson !== null || j.quotedYield !== 0 || j.yielded !== 0) fail();
    const terms = j.kind === 'feed' ? feedTerms(j.count, j.processingUnits) : T[j.kind];
    when(j.startedAt); num(j.progress, terms.duration); num(j.industryLost); if ((j.kind !== 'feed' || j.status !== 'complete') && j.industryLost !== 0) fail();
    for (const k of ['cost','duration','energy','attention']) if (j[k] !== (j.civicRescue&&['energy','attention'].includes(k)?0:terms[k])) fail();
    if(j.civicOrigin){const c=j.civicOrigin;shape(c,['civicId','occupationAt','operationId']);const o=(s.forces?.operations||[]).find(o=>o.id===c.operationId);if(j.kind!=='incorporate'||!j.coercive||j.ownerAtStart!==null||!s.campaign.factions[c.civicId]||!o||o.actorId!=='player'||o.kind!=='secure'||o.status!=='won'||o.targetId!==j.siteId||o.startedAt>c.occupationAt||c.occupationAt>j.startedAt||o.civicCapture?.previousOwner!==c.civicId||o.civicCapture?.at!==c.occupationAt)fail();when(c.occupationAt);}
    if(j.civicRescue){shape(j.civicRescue,['actorId','institutionId']);const b=raw.batches.find(b=>b.id===j.batchId),bank=s.campaign.factions[j.civicRescue.actorId],asset=(s.institutions?.projects||[]).find(i=>i.id===j.civicRescue.institutionId);if(j.kind!=='evacuate'||!b||b.civicId!==j.civicRescue.actorId||!bank||!asset||asset.actorId!==j.civicRescue.actorId||asset.siteId!==j.targetId||!(asset.paid?.institution>0))fail();if(j.progress>Math.max(0,(j.endedAt??time(s))-j.startedAt)+1e-7)fail();}
    if (typeof j.coercive !== 'boolean' || typeof j.reason !== 'string' || j.reason.length > 1000 || !['building','complete','cancelled'].includes(j.status)) fail();
    if (j.status === 'building' ? j.endedAt !== null : j.endedAt === null) fail();
    if (j.endedAt !== null) { when(j.endedAt); if (j.endedAt < j.startedAt) fail(); }
    if (j.status === 'complete' && j.progress !== j.duration) fail();
    if (j.ownerAtStart !== null && !s.campaign.factions[j.ownerAtStart]) fail();
    for (const k of ['institutionId','decisionId','batchId','targetId']) if (j[k] !== null && typeof j[k] !== 'string') fail();
    if (j.kind === 'feed' && !j.coercive || ['petition','evacuate','coordinate'].includes(j.kind) && j.coercive) fail();
    if (j.kind === 'evacuate') {
      const b = raw.batches.find(b => b.id === j.batchId);
      if (!b || !at(s, j.targetId) || !(at(s,j.siteId).neighbors || []).includes(j.targetId) || j.decisionId !== null || j.institutionId !== null || j.startedAt < b.completedAt) fail();
    } else if (j.kind === 'coordinate') {
      const b = raw.batches.find(b => b.id === j.batchId);
      if (!b || j.targetId !== null || !j.institutionId || j.decisionId !== null || j.startedAt < b.completedAt) fail();
    } else if (j.targetId !== null || j.batchId !== null) fail();
    if (j.kind === 'petition' && (!j.institutionId || j.decisionId !== null)) fail();
    if (j.kind === 'feed' && (j.decisionId !== null || j.institutionId !== null)) fail();
    if (j.kind === 'incorporate' && !j.coercive) {
      const d = raw.decisions.find(d => d.id === j.decisionId);
      if (!d || d.jobId !== j.id || d.siteId !== j.siteId || d.count !== j.count || d.institutionId !== j.institutionId || d.civicId !== j.ownerAtStart || j.startedAt < d.acceptedAt || j.startedAt > d.expiresAt || j.status === 'complete' && j.endedAt > d.expiresAt) fail();
    }
    if (j.kind === 'incorporate' && j.coercive && (j.decisionId !== null || j.institutionId !== null)) fail();
    if (j.status === 'complete' && !['petition','coordinate'].includes(j.kind)) proof(j.id, 'completion', j.kind === 'incorporate' ? 'converted-living' : j.kind === 'feed' ? 'consumed' : 'evacuated', j.count, j.siteId, j.coercive, j.endedAt);
    if (j.kind === 'incorporate' && (raw.batches.filter(b => b.sourceJobId === j.id).length !== (j.status === 'complete' ? 1 : 0))) fail();
    if (j.kind === 'petition' && (raw.decisions.filter(d => d.sourceJobId === j.id).length !== (j.status === 'complete' ? 1 : 0))) fail();
  });
  for (const d of raw.decisions) {
    shape(d, ['id','sourceJobId','siteId','civicId','institutionId','count','acceptedAt','expiresAt','jobId']);
    const j = raw.jobs.find(j => j.id === d.sourceJobId);
    if (!j || j.kind !== 'petition' || j.status !== 'complete' || d.id !== `decision-${j.id}` || d.siteId !== j.siteId || d.count !== j.count || d.civicId !== j.ownerAtStart || d.institutionId !== j.institutionId || d.acceptedAt !== j.endedAt || d.expiresAt !== d.acceptedAt + T.consentLifetime) fail();
    if (d.jobId !== null && !raw.jobs.some(j => j.id === d.jobId && j.decisionId === d.id && j.kind === 'incorporate')) fail();
  }
  const ids = new Set();
  for (const b of raw.batches) {
    shape(b, ['id','sourceJobId','siteId','civicId','count','coercive','status','capital','completedAt','lostAt','unsupportedSeconds','paidUpkeep','operatingId','lossCause','releasedAt','releaseSiteId',...(b.resistance===undefined?[]:['resistance']),...(b.unifiedAt===undefined?[]:['unifiedAt'])]);
    const j = raw.jobs.find(j => j.id === b.sourceJobId);
    if (!j || j.kind !== 'incorporate' || j.status !== 'complete' || b.id !== `cohort-${j.id}` || ids.has(b.id) || b.civicId !== (j.civicOrigin?.civicId||j.ownerAtStart) || b.completedAt !== j.endedAt || !['supported','suspended','lost','unified'].includes(b.status)) fail();
    if(b.resistance){const r=b.resistance;shape(r,['at','siteId','occupationAt','amount','withdrawnInstitutionId']);when(r.at);if(r.at<b.completedAt||!at(s,r.siteId))fail();if(r.occupationAt!==null){when(r.occupationAt);if(r.occupationAt>r.at)fail();}num(r.amount,5);if(r.amount>0&&!j.coercive)fail();if(r.withdrawnInstitutionId!==null&&!raw.jobs.some(q=>q.kind==='coordinate'&&q.batchId===b.id&&q.institutionId===r.withdrawnInstitutionId&&q.status==='complete'&&q.endedAt<=r.at))fail();if(!r.amount&&!r.withdrawnInstitutionId)fail();}
    ids.add(b.id); num(b.unsupportedSeconds, time(s) - b.completedAt); num(b.paidUpkeep, (time(s) - b.completedAt) * j.count * T.upkeepPerPerson + 1e-6);
    let location = j.siteId, coerced = j.coercive, last = b.completedAt;
    for (const move of raw.jobs.filter(j => j.batchId === b.id && j.kind === 'evacuate' && j.status === 'complete').sort((a,b) => a.endedAt - b.endedAt)) {
      if (move.siteId !== location || move.startedAt < last) fail(); location = move.targetId; last = move.endedAt; coerced = false;
    }
    if (b.releasedAt !== null) {
      when(b.releasedAt);
      if (!j.coercive || b.releasedAt < b.completedAt || b.lostAt !== null && b.releasedAt > b.lostAt || raw.jobs.some(q=>q.batchId===b.id&&q.kind==='evacuate'&&q.status==='complete'&&q.endedAt<=b.releasedAt) || b.releaseSiteId !== j.siteId) fail();
      coerced = false;
    } else if (b.releaseSiteId !== null) fail();
    if (b.siteId !== location || b.coercive !== coerced || !at(s, location)) fail();
    if (raw.jobs.filter(j => j.batchId === b.id && j.status === 'building').length > 1) fail();
    const operations = raw.jobs.filter(j => j.batchId === b.id && j.kind === 'coordinate' && j.status === 'complete');
    if (operations.length > 1) fail();
    const components = [...raw.externalLosses.flatMap(e => e.allocations.filter(a => a.batchId === b.id).map(a => ({...a,at:e.at,siteId:e.siteId}))),...(raw.identityTransitions||[]).filter(r=>r.batchId===b.id).map(r=>({at:r.at,siteId:r.siteId,people:r.people,capitalLost:r.capitalMoved,identity:true}))];
    let remaining = j.count, capital = T.incorporate.cost;
    const events = [...operations.map(o=>({at:o.endedAt,add:o.cost})), ...components].sort((a,b)=>a.at-b.at || (a.add ? -1 : 1));
    for (const e of events) {
      if (e.at < b.completedAt || b.lostAt !== null && e.at > b.lostAt) fail();
      if (e.add) capital += e.add;
      else {
        let locationAtLoss = j.siteId;
        for (const move of raw.jobs.filter(q=>q.batchId===b.id && q.kind==='evacuate' && q.status==='complete' && q.endedAt<=e.at).sort((a,b)=>a.endedAt-b.endedAt)) locationAtLoss=move.targetId;
        if (e.siteId !== locationAtLoss || e.people > remaining || Math.abs(e.capitalLost-capital*e.people/remaining)>1e-7) fail();
        capital -= e.capitalLost; remaining -= e.people;
      }
    }
    if (!Number.isSafeInteger(b.count) || b.count !== remaining) fail();
    for (const q of raw.jobs.filter(q=>q.batchId===b.id)) {
      const countAtStart = j.count - components.filter(e=>e.at<=q.startedAt).reduce((n,e)=>n+e.people,0);
      // An external event may interrupt a job at its exact start timestamp.
      if (q.count !== countAtStart && !cancelledByLoss.has(q.id)) fail();
    }

    if (b.operatingId !== null && (typeof b.operatingId !== 'string' || !operations.some(j => j.institutionId === b.operatingId && j.siteId === b.siteId && j.endedAt >= last))) fail();
    if (b.status === 'supported' && b.unsupportedSeconds !== 0) fail();
    if (b.status === 'lost') {
      when(b.lostAt); if (b.lostAt < last || b.operatingId !== null || b.capital !== 0 || !['external','support'].includes(b.lossCause) || raw.jobs.some(j => j.batchId === b.id && j.status === 'building')) fail();
      if (b.lossCause === 'support') { if (b.unsupportedSeconds < T.grace || b.count < 1) fail(); proof(b.id, 'support-loss', 'conversion-death', b.count, b.siteId, b.coercive, b.lostAt); }
      else if (b.count !== 0 || !components.some(e=>e.at===b.lostAt)) fail();
    } else if(b.status==='unified'){when(b.unifiedAt);if(b.count!==0||b.capital!==0||b.operatingId!==null||b.lostAt!==null||b.lossCause!==null||!components.some(e=>e.identity&&e.at===b.unifiedAt))fail();
    } else if (Math.abs(b.capital-capital)>1e-7 || b.count < 1 || b.lossCause !== null || b.lostAt !== null) fail();
  }
  for (const e of s.lifeAccount?.receipts || []) if (e.sourceSystem === 'incorporation' && !seen.has(`${e.sourceId}:${e.eventId}`)) fail();
  for(const [id,bank] of Object.entries(s.campaign.factions)){const paid=raw.jobs.filter(j=>j.civicRescue?.actorId===id).reduce((n,j)=>n+j.cost,0);if(paid>(bank.spent||0)+1e-7)fail();}
  const candidate = { ...s, hungerIncorporation: raw };if(raw.feedSeries!==undefined&&!Array.isArray(raw.feedSeries))fail();validateFeedingSeries(candidate);
  for (const t of s.sites) if (hungerIncorporationNativePopulation(candidate, t) && censusReason(candidate, t)) fail();
  return structuredClone(raw);
}
