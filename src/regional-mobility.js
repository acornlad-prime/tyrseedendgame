import {livingConflictLinkReason} from './living-conflict-links.js';
import {distributedBodyOrganBusy} from './distributed-body.js';
import { ORGANS } from './content.js';
import { LATE_ORGANS } from './late-content.js';
import { anatomyBuildReason, anatomyOrganProfile, anatomyPackingQuote } from './anatomy.js';
import { territorialAccess, daughterAt, agreementAccess, landUseReason } from './governance.js';

// A bounded, paid one-edge journey. No free-standing cargo inventory: the one
// original organ is either installed, in this job, or lost, never in two places.
export const REGIONAL_MOBILE_ORGANS = Object.freeze(['feeder', 'collector', 'mobile_nursery']);
const definitions = [...ORGANS, ...LATE_ORGANS];
const def = id => REGIONAL_MOBILE_ORGANS.includes(id) ? definitions.find(o => o.id === id) : null;
const at = (s, id) => s.sites.find(x => x.id === id);
const commanded = (s, site) => !!site?.owned && !daughterAt(s, site) && site.owner !== 'sibling';
const earth = site => !!site && (site.act || 1) < 5;
const EPS = 1e-8;
const good = () => ({ ok: true, message: '' });
const bad = message => ({ ok: false, message });
const note = (s, api, text, tone = 'normal') => api.note?.(s, text, tone);
export const createRegionalMobility = () => ({ version: 2, serial: 0, jobs: [] });
export const regionalMobilityWork = s => s.regionalMobility?.jobs || [];
export const regionalMobilityAttention = s => regionalMobilityWork(s).reduce((n, j) => n + j.attention, 0);
export const regionalMobilityStage = j => j.progress < j.packDuration ? 'packing' : j.progress < j.packDuration + j.travelDuration ? 'transit' : 'installing';
const remainingFee = j => j.fee * Math.max(0, 1 - j.progress / j.duration);
const touches = (j, id) => j.sourceId === id || j.targetId === id;
export function regionalMobilitySiteBusy(s, site) { return regionalMobilityWork(s).some(j => touches(j, typeof site === 'string' ? site : site?.id)); }
export function regionalMobilityOrganBusy(s, site, id) { return regionalMobilityWork(s).some(j => touches(j, typeof site === 'string' ? site : site?.id) && j.organId === id); }
export function regionalMobilityDemand(s, site) { return regionalMobilityWork(s).filter(j => regionalMobilityStage(j) !== 'transit' && j.siteId === (typeof site === 'string' ? site : site?.id)).reduce((n, j) => n + j.energy, 0); }
export function regionalMobilityQuote(id, capital) {
  const pack = anatomyPackingQuote(id, capital);
  if (!def(id) || !pack) return null;
  const travelDuration = Math.max(60, Math.ceil(capital / .8));
  return { fee: pack.fee * 2 + Math.max(12, Math.ceil(capital * .15)), packDuration: pack.duration,
    travelDuration, installDuration: pack.duration, duration: pack.duration * 2 + travelDuration, energy: 2, attention: 1 };
}
// The engine may allocate this physical freight from its existing shared edge
// budget. A rate of 1 moves capital / travelDuration biomass per second.
export function regionalMobilityTransitDemand(s) { return regionalMobilityWork(s).filter(j => regionalMobilityStage(j) === 'transit').map(j => ({ id: j.id, from: j.sourceId, to: j.targetId, rate: j.capital / j.travelDuration, departedEscape: !!j.withdrawalId && !commanded(s, at(s, j.sourceId)) })); }
export function regionalMobilityReservations(s, site) {
  const id = typeof site === 'string' ? site : site?.id;
  return regionalMobilityWork(s).filter(j => j.targetId === id || j.sourceId === id && regionalMobilityStage(j) === 'packing').map(j => {
    const organ = anatomyOrganProfile(j.organId);
    return { id: j.id, kind: j.sourceId === id ? 'regional-return' : 'regional-install', assetKind: 'organ', organId: j.organId,
      name: organ.name, fromOrganId: null, space: organ.space, load: organ.load, retiringSpace: 0, retiringSupport: 0, slots: 1 };
  });
}
function rights(s, site, api) {
  if (!site?.discovered || !earth(site)) return 'Choose discovered Earth ground.';
  if (!commanded(s, site)) return 'Both bodies must be under your own command; another mind’s anatomy is hers.';
  if (s.projects.some(p => p.kind === 'delegate' && p.siteId === site.id)) return 'Finish or cancel the pending transfer of authority first.';
  if (s.descendants?.jobs.some(j => j.siteId === site.id)) return 'Finish or cancel this body’s descendant commitment first.';
  if (s.dominion?.jobs.some(j => j.siteId === site.id)) return 'Finish or cancel the local government commitment first.';
  if (site.owner && s.campaign.factions[site.owner] && site.administration !== 'rule' && !territorialAccess(s,site)) return 'Restore the local institution’s access agreement first.';
  return api.authorityReason?.(s, site) || '';
}
function edgeReason(source, target) {
  return source?.id === target?.id || !source?.neighbors?.includes(target?.id) || !target?.neighbors?.includes(source?.id)
    ? 'Choose a different body on a directly connected Earth site. Longer journeys require successive paid relocations.' : '';
}
function organConflict(s, site, id) {
  return s.projects.some(p => p.siteId === site.id && [p.target, p.fromOrganId].includes(id) && ['build', 'reabsorb', 'molt'].includes(p.kind)) ||
    (s.mobility?.jobs || []).some(j => j.siteId === site.id && (j.organId === id || j.cargo?.organId === id)) || regionalMobilityOrganBusy(s, site, id);
}
export function regionalMobilityReason(s, sourceId, targetId, id, api = {}) {
  if(distributedBodyOrganBusy(s,sourceId,id))return 'Wake the sleeping organ and finish its paid work before relocating it.';
  if ([sourceId,targetId].some(siteId=>api.evolutionBodyBusy?.(s,siteId))) return 'Finish or cancel the sensory adaptation before moving anatomy between these bodies.';
  const source = at(s, sourceId), target = at(s, targetId);
  if (s.ending) return 'This life has ended.';
  if (s.campaign.act < 2 || !s.discoveries.includes('mobility')) return 'Reach Rooting and discover Carry the hollow with you first.';
  if (!def(id)) return 'Only feeding organs, collector crowns, and folded nurseries have this regional relocation pattern.';
  if (id === 'mobile_nursery' && !s.discoveries.includes('modular_bodies')) return 'Discover Modular bodies before relocating a folded nursery.';
  const reason = rights(s, source, api) || rights(s, target, api) || livingConflictLinkReason(s,sourceId,targetId) || edgeReason(source, target) || landUseReason(s, target, 'infrastructure');
  if (reason) return reason;
  if (regionalMobilityWork(s).length >= 512) return 'Finish an existing relocation before starting more.';
  if (!(source.organs[id] > 0) || !(source.organCosts[id]?.at(-1) > 0)) return 'Choose an actually installed, paid organ at the source.';
  if (organConflict(s, source, id) || organConflict(s, target, id)) return 'Finish or cancel existing work on this organ at either body first.';
  const physical = anatomyBuildReason(s, target, id); if (physical) return physical;
  const quote = regionalMobilityQuote(id, source.organCosts[id].at(-1));
  if (source.biomass + EPS < quote.fee) return `Keep ${quote.fee} biomass in the source reserve for packing, passage, and installation.`;
  if (!api.allowAttentionOverextension?.(s) && api.attention && api.usedAttention && api.usedAttention(s) + quote.attention > api.attention(s)) return 'Keep one free attention for the whole relocation.';
  return '';
}
export function regionalEmergencyLink(s, job) {
  if (!job.withdrawalId) return false;
  const live = s.strategicOperations?.jobs?.find(j => j.id === job.withdrawalId);
  if (live) return live.kind === 'withdrawal' && live.emergency && live.sourceId === job.sourceId && live.targetId === job.targetId &&
    live.manifest.some(m => m.status === 'moving' && m.jobId === job.id && m.organId === job.organId && m.capital === job.capital);
  const record = s.strategicOperations?.records?.find(r => r.id === job.withdrawalId);
  return !!record && regionalMobilityStage(job) !== 'packing' && record.kind === 'withdrawal' && record.emergency && record.sourceId === job.sourceId && record.targetId === job.targetId &&
    record.departedJobIds?.includes(job.id) && job.startedAt >= record.startedAt && job.startedAt <= record.endedAt;
}
export function regionalMobilityJobReason(s, job, api = {}) {
  const source = at(s, job.sourceId), target = at(s, job.targetId);
  const destination = rights(s, target, api) || landUseReason(s, target, 'infrastructure');
  if (job.withdrawalId && !regionalEmergencyLink(s, job)) return 'This escaped anatomy no longer matches its actual emergency withdrawal record.';
  if (regionalMobilityStage(job) === 'installing') return destination;
  if(livingConflictLinkReason(s,job.sourceId,job.targetId))return livingConflictLinkReason(s,job.sourceId,job.targetId);
  if (job.withdrawalId && regionalMobilityStage(job) === 'transit' && !commanded(s, source)) {
    return destination || edgeReason(source, target) || (!(target.core || target.organs.heart || target.organs.stellar_heart) ? 'Escaped anatomy needs the surviving destination heart.' : '');
  }
  return rights(s, source, api) || destination || edgeReason(source, target);
}
function cancelReason(s, job, api) {
  if (regionalMobilityStage(job) !== 'packing') return 'The organ has departed. Finish its local installation or abandon it; cancellation cannot teleport it home.';
  const source = at(s, job.sourceId);
  return rights(s, source, api) || (source.organs[job.organId] >= 12 ? 'The source return slot is occupied.' : '');
}
function remove(s, job) { s.regionalMobility.jobs = regionalMobilityWork(s).filter(j => j !== job); }
function abandon(s, job, api, cause = 'abandoned') {
  s.stats.lost += job.capital + remainingFee(job); remove(s, job);
  note(s, api, `${def(job.organId).name} relocation is ${cause}. Its exact committed tissue and unspent transport material are lost.`, 'warning');
}
export function regionalMobilityAction(s, action, p = {}, api = {}) {
  if (!action.startsWith('regional-mobility-')) return null;
  if (action === 'regional-mobility-cancel' || action === 'regional-mobility-abandon') {
    const job = regionalMobilityWork(s).find(j => j.id === p.id); if (!job) return bad('This regional relocation is no longer active.');
    if (action.endsWith('abandon')) { abandon(s, job, api); return good(); }
    const reason = cancelReason(s, job, api); if (reason) return bad(reason);
    const source = at(s, job.sourceId), refund = remainingFee(job);
    source.organs[job.organId]++; source.organCosts[job.organId].push(job.capital);
    source.biomass += refund; s.stats.recovered += refund; remove(s, job);
    note(s, api, 'Packing stops before departure. The original organ and only the unspent relocation fee return at the source.'); return good();
  }
  if (action !== 'regional-mobility-start') return bad('Unknown regional relocation instruction.');
  const sourceId = p.sourceId || p.siteId || s.selectedSite, targetId = p.targetId, id = p.organId || p.id;
  const reason = regionalMobilityReason(s, sourceId, targetId, id, api); if (reason) return bad(reason);
  const withdrawalId = api.emergencyWithdrawalId || null;
  if (withdrawalId) {
    const withdrawal = s.strategicOperations?.jobs.find(j => j.id === withdrawalId);
    if (!withdrawal?.emergency || withdrawal.kind !== 'withdrawal' || withdrawal.sourceId !== sourceId || withdrawal.targetId !== targetId ||
        !withdrawal.manifest.some(m => m.status === 'starting' && m.organId === id && m.capital === at(s, sourceId).organCosts[id]?.at(-1))) return bad('Only the exact paid emergency manifest can bind an escape route.');
  }
  s.regionalMobility ||= createRegionalMobility();
  const source = at(s, sourceId), capital = source.organCosts[id].pop(), quote = regionalMobilityQuote(id, capital);
  source.organs[id]--; source.biomass -= quote.fee; s.stats.spent += quote.fee;
  s.regionalMobility.jobs.push({ id: `rm${++s.regionalMobility.serial}`, organId: id, capital, sourceId, targetId,
    siteId: sourceId, withdrawalId, ...quote, progress: 0, startedAt: s.elapsed });
  note(s, api, `${def(id).name} leaves production at ${source.name}. ${quote.fee} local biomass funds packing, a physical passage, and installation at ${at(s, targetId).name}.`, 'story'); return good();
}
export function regionalMobilityTick(s, forecast, dt, api = {}) {
  if (s.ending || !Number.isFinite(dt) || dt <= 0) return;
  for (const job of [...regionalMobilityWork(s)]) {
    if (regionalMobilityJobReason(s, job, api)) continue;
    const rawRate = forecast?.regionalMobilityRates?.[job.id]?.rate ?? 0;
    const rate = Number.isFinite(rawRate) ? Math.max(0, Math.min(1, rawRate)) : 0;
    // Never spend source power on destination installation within the same tick.
    // Crossing a stage boundary needs a fresh forecast, including freight budget.
    const stage = regionalMobilityStage(job);
    const boundary = stage === 'packing' ? job.packDuration : stage === 'transit' ? job.packDuration + job.travelDuration : job.duration;
    job.progress = Math.min(boundary, job.progress + dt * rate);
    job.siteId = regionalMobilityStage(job) === 'installing' ? job.targetId : job.sourceId;
    if (job.progress < job.duration) continue;
    const target = at(s, job.targetId);
    target.organs[job.organId]++; target.organCosts[job.organId].push(job.capital); remove(s, job);
    note(s, api, `${def(job.organId).name} finishes installation at ${target.name}. Its original invested tissue is working here.`, 'story');
  }
}
export function regionalMobilityLostSite(s, site, api = {}) {
  const id = typeof site === 'string' ? site : site?.id;
  for (const job of [...regionalMobilityWork(s)]) {
    const stage = regionalMobilityStage(job);
    // Destination loss while packing does not destroy tissue still at source.
    // Source loss after arrival does not destroy tissue now at destination.
    const escaped = stage === 'transit' && id === job.sourceId && regionalEmergencyLink(s, job) && commanded(s, at(s, job.targetId)) &&
      (at(s, job.targetId).core || at(s, job.targetId).organs.heart || at(s, job.targetId).organs.stellar_heart) && !edgeReason(at(s, job.sourceId), at(s, job.targetId));
    if (!escaped && (stage === 'packing' ? id === job.sourceId : stage === 'installing' ? id === job.targetId : touches(job, id))) abandon(s, job, api, 'lost with its physical location');
  }
}
export function regionalMobilityView(s, api = {}, forecast = {}) {
  const source = at(s, s.selectedSite);
  return { available: s.campaign.act >= 2, siteId: source?.id, siteName: source?.discovered ? source.name : 'Undiscovered ground',
    options: source?.discovered ? REGIONAL_MOBILE_ORGANS.flatMap(id => (source.organs[id] > 0 ? s.sites.filter(t => t.discovered && earth(t) && source.neighbors.includes(t.id)).map(target => {
      const capital = source.organCosts[id]?.at(-1) || def(id).cost;
      return { organId: id, name: def(id).name, sourceId: source.id, targetId: target.id, targetName: target.name, capital,
        ...regionalMobilityQuote(id, capital), disabledReason: regionalMobilityReason(s, source.id, target.id, id, api) };
    }) : [])) : [],
    jobs: regionalMobilityWork(s).map(job => ({ ...structuredClone(job), name: def(job.organId).name, stage: regionalMobilityStage(job),
      sourceName: at(s, job.sourceId)?.name || job.sourceId, targetName: at(s, job.targetId)?.name || job.targetId,
      rate: forecast?.regionalMobilityRates?.[job.id]?.rate || 0,
      reason: regionalMobilityJobReason(s, job, api) || forecast?.regionalMobilityRates?.[job.id]?.reason || '',
      cancelReason: cancelReason(s, job, api), refund: remainingFee(job), abandonLoss: job.capital + remainingFee(job) })) };
}

export function restoreRegionalMobility(raw, s, legacy = false, legacyEmergency = false) {
  if (legacy) return createRegionalMobility();
  const fail = () => { throw new Error('The regional anatomy journey memory is malformed.'); };
  if (legacyEmergency && raw?.version === 1) {
    raw = structuredClone(raw); raw.version = 2;
    for (const job of raw.jobs || []) { if (Object.hasOwn(job, 'withdrawalId')) fail(); job.withdrawalId = null; }
  }
  const shape = (x, keys) => { if (!x || typeof x !== 'object' || Array.isArray(x) || ![Object.prototype, null].includes(Object.getPrototypeOf(x)) || Object.keys(x).length !== keys.length || keys.some(k => !Object.hasOwn(x, k))) fail(); };
  const number = (n, lo = 0, hi = 1e12) => { if (!Number.isFinite(n) || n < lo || n > hi) fail(); return n; };
  shape(raw, ['version', 'serial', 'jobs']);
  if (raw.version !== 2 || !Number.isSafeInteger(raw.serial) || raw.serial < 0 || raw.serial > 1e9 || !Array.isArray(raw.jobs) || raw.jobs.length > 512) fail();
  const result = createRegionalMobility(); result.serial = raw.serial;
  const ids = new Set(), occupied = new Set();
  for (const saved of raw.jobs) {
    shape(saved, ['id', 'organId', 'capital', 'sourceId', 'targetId', 'siteId', 'fee', 'packDuration', 'travelDuration', 'installDuration', 'duration', 'energy', 'attention', 'progress', 'startedAt', 'withdrawalId']);
    if (typeof saved.id !== 'string' || !/^rm[1-9]\d*$/.test(saved.id) || Number(saved.id.slice(2)) > raw.serial || ids.has(saved.id) || !def(saved.organId)) fail();
    ids.add(saved.id);
    const source = at(s, saved.sourceId), target = at(s, saved.targetId);
    if (!earth(source) || !earth(target) || !source.discovered || !target.discovered || edgeReason(source, target)) fail();
    number(saved.capital, 1, 1e6);
    const quote = regionalMobilityQuote(saved.organId, saved.capital);
    if (Object.keys(quote).some(k => saved[k] !== quote[k])) fail();
    number(saved.startedAt, 0, s.elapsed); number(saved.progress, 0, saved.duration);
    if (saved.progress >= saved.duration || saved.progress > s.elapsed - saved.startedAt + 1e-6) fail();
    if (saved.withdrawalId !== null && (typeof saved.withdrawalId !== 'string' || !/^so[1-9]\d*$/.test(saved.withdrawalId))) fail();
    const stage = regionalMobilityStage(saved);
    if (saved.siteId !== (stage === 'installing' ? saved.targetId : saved.sourceId)) fail();
    if (stage !== 'installing' && !commanded(s, source) && !(stage === 'transit' && saved.withdrawalId) || stage !== 'packing' && !commanded(s, target)) fail();
    for (const site of [source, target]) {
      const key = `${site.id}:${saved.organId}`;
      if (occupied.has(key)) fail(); occupied.add(key);
      if (s.projects.some(p => p.siteId === site.id && (p.kind === 'delegate' || ['build', 'reabsorb', 'molt'].includes(p.kind) && [p.target, p.fromOrganId].includes(saved.organId))) ||
          (s.descendants?.jobs || []).some(j => j.siteId === site.id) || (s.dominion?.jobs || []).some(j => j.siteId === site.id) ||
          (s.mobility?.jobs || []).some(j => j.siteId === site.id && [j.organId, j.cargo?.organId].includes(saved.organId))) fail();
      if (site.id === target.id || stage === 'packing') { if ((site.organs[saved.organId] || 0) >= 12) fail(); }
    }
    result.jobs.push(structuredClone(saved));
  }
  if (result.jobs.length && (s.campaign.act < 2 || !s.discoveries.includes('mobility') || result.jobs.some(j => j.organId === 'mobile_nursery') && !s.discoveries.includes('modular_bodies'))) fail();
  // Funded capacity reservations are preserved, including legacy oversized bodies.
  // Never charge the fee or remove an installed organ again during restoration.
  return result;
}
