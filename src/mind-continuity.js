import { ORGANS } from './content.js';
import { LATE_ORGANS } from './late-content.js';
import { MEGAPROJECTS } from './late.js';
import { daughterAt, territorialAccess } from './governance.js';
import { distributedBodyOperatingCount, distributedBodyWork } from './distributed-body.js';
import { MIND_CONTINUITY_RULES as R, MIND_CONTINUITY_MODES as MODES, MIND_CONTINUITY_LIMITS as LIMITS, MIND_INFORMATION_SOURCES as SOURCES } from './mind-continuity-content.js';

const rows = a => Array.isArray(a) ? a : [];
const at = (s, id) => rows(s.sites).find(t => t.id === (id?.id || id));
const now = s => s.elapsed || 0;
const record = (s, id) => rows(s.mindContinuity?.bodies).find(b => b.siteId === (id?.id || id));
const active = b => b && b.mode !== 'central' && b.lostAt === null;
const plain = v => !!v && typeof v === 'object' && !Array.isArray(v) && [Object.prototype, null].includes(Object.getPrototypeOf(v));
const finite = (v, max = 1e12) => Number.isFinite(v) && v >= 0 && v <= max;
const own = (s, t) => !!t?.owned && !t.ruined && t.health > 0 && t.owner !== 'sibling' && !daughterAt(s, t);
const cognition = (s, t) => ['cortex', 'deepcortex', 'relay'].reduce((n, id) => n + distributedBodyOperatingCount(s, t, id), 0);
const idOf = t => t?.id || t;
const localContexts = new WeakMap(); // Internal call stack capability; never a payload field.
// A caller opts into one synchronous immutable report. Native commands/ticks
// never enter this scope. Context capabilities and vessel aliases are separate,
// and every returned projection is still owned by its caller.
let projectionReadPhase=null;
export function withMindContinuityProjectionRead(s,work){
  if(projectionReadPhase?.state===s)return work();
  const previous=projectionReadPhase;projectionReadPhase={state:s,reads:new Map()};
  try{return work();}finally{projectionReadPhase=previous;}
}
const nativeOrgans = [...ORGANS, ...LATE_ORGANS];
const fields = ['owned', 'owner', 'ruined', 'health', 'population', 'industry', 'feedstock', 'biomass', 'reserve', 'organs', 'forces', 'contracts'];
const publicFields = ['owner', 'ruined', 'health', 'population', 'industry', 'feedstock', 'forces', 'contracts'];
const bad = reason => ({ ok: false, reason, message: reason });
const good = (message = '') => ({ ok: true, reason: '', message });
const nativeAuthority = (s, t, api = {}) => !own(s, t) ? 'Choose surviving anatomy that still belongs to this life, not another mind.' :
  t.owner && !territorialAccess(s, t) && t.administration !== 'rule' ? 'The local civic owner has not granted the required access.' : api.mindContinuityNativeAuthorityReason?.(s, t) || '';

/** Missing old saves start recording now, without invented observations or deeds. */
export function createMindContinuity(s = {}) {
  return { version: R.version, createdAt: now(s), lastTickAt: now(s), nextAt: now(s), serial: 0, bodies: [], reports: [], history: [] };
}
function anchor(s, exceptId = null) {
  const eligible = rows(s.sites).filter(t => t.id !== exceptId && own(s, t) && !active(record(s, t.id)));
  return eligible.find(t => t.core) || eligible.find(t => distributedBodyOperatingCount(s, t, 'heart') || distributedBodyOperatingCount(s, t, 'stellar_heart')) || null;
}
export const mindContinuityLocalSite = s => localContexts.get(s)?.siteId || null;
export function mindContinuityCoordinates(s, site) { return !active(record(s, idOf(site))); }
export function mindContinuityControlReason(s, site) {
  const b = record(s, site); if (!active(b)) return '';
  if (localContexts.get(s)?.siteId === b.siteId) return '';
  return b.mode === 'isolated' ? 'This body is isolated. Reunite through a real connection before giving a central order.' : 'This body holds local decision authority. Reunite its attention before giving a central order.';
}
/** Separate native authority remains mandatory. This guard does not grant it. */
export function mindContinuityDecisionReason(s, action, p = {}, api = {}) {
  const ctx = localContexts.get(s);
  if (ctx && (ctx.purpose !== 'instinct' || !['body-sleep', 'body-wake'].includes(action))) return 'Local instincts authorize only their existing bounded sleep and wake orders.';
  if (['mind-autonomy', 'mind-isolate', 'mind-reunite', 'pause', 'speed', 'name', 'select', 'next', 'wait-project'].includes(action)) return '';
  const explicit = [...new Set(['siteId', 'sourceId', 'fundingSiteId', 'fromId', 'targetId', 'toId'].map(k => p[k]).filter(id => at(s, id)))];
  const inferred = explicit.length ? null : api.mindContinuityActionSite?.(s, action, p);
  const targets = explicit.length ? explicit : [idOf(inferred) || s.selectedSite].filter(Boolean);
  for (const id of targets) { const why = mindContinuityControlReason(s, id); if (why) return why; }
  return '';
}
/** Local supply is removed from the central pool by Coordinates, never duplicated. */
export function mindContinuityLocalAttention(s, site) {
  const t = at(s, site); if (!own(s, t) || !cognition(s, t)) return 0;
  const fuelDemand = nativeOrgans.reduce((n, o) => n + (o.fuel || 0) * distributedBodyOperatingCount(s, t, o.id), 0);
  const fuel = fuelDemand ? Math.min(1, Math.max(0, t.biomass) / (fuelDemand * .25)) : 1;
  return Math.floor(distributedBodyOperatingCount(s, t, 'cortex') * 2 + nativeOrgans.reduce((n, o) => n + (o.attentionSupply || 0) * distributedBodyOperatingCount(s, t, o.id) * (o.fuel ? fuel : 1), 0) +
    rows(t.structures).reduce((n, x) => n + (MEGAPROJECTS.find(d => d.id === x.id)?.attentionSupply || 0), 0));
}
export function mindContinuityLocalUsedAttention(s, site) { return distributedBodyWork(s).filter(j => j.siteId === idOf(site)).reduce((n, j) => n + j.attention, 0); }
export function mindContinuityLocalAllocation(s, site, work = distributedBodyWork(s)) {
  const id = idOf(site), result = {}; let slots = mindContinuityLocalAttention(s, id);
  for (const j of work.filter(j => j.siteId === id)) { const allowed = finite(j.attention) && slots >= j.attention; result[j.id] = allowed; if (allowed) slots -= j.attention; }
  return result;
}
/** Only the native instinct runner may call this. Normal action payloads cannot
 * create this context. try/finally prevents a failed order leaking authority. */
function withLocalContext(s, t, api, callback, purpose = 'instinct') {
  const previous = localContexts.get(s); localContexts.set(s, { siteId: t.id, purpose });
  try { return callback({ ...api, attention: () => mindContinuityLocalAttention(s, t), usedAttention: () => mindContinuityLocalUsedAttention(s, t),
    note: (state, ...args) => { if (connected(state, at(state, t.id), api)) api.note?.(state, ...args); },
    authorityReason: (state, target) => (idOf(target) !== t.id ? 'A local instruction cannot command another body.' : '') || nativeAuthority(state, at(state, target), api) || api.authorityReason?.(state, target) || '' }); }
  finally { if (previous) localContexts.set(s, previous); else localContexts.delete(s); }
}
export function mindContinuityWithLocalInstinct(s, site, api, callback) {
  const t = at(s, site), b = record(s, site), policy = rows(s.distributedBody?.instincts).find(i => i.siteId === t?.id && i.enabled);
  const reason = nativeAuthority(s, t, api) || (!active(b) ? 'This body still uses ordinary central coordination.' : '') ||
    (!policy ? 'No actual enabled standing instinct authorizes a local decision.' : '') || (!cognition(s, t) ? 'No operating local cognition can hold the standing instruction.' : '') ||
    (b.ownerId !== (t.owner || null) ? 'The original local owner changed; the former instruction grants no new authority.' : '');
  if (reason) return bad(reason);
  return withLocalContext(s, t, api, callback);
}
/** Already paid local work can finish even after its purchase policy exhausts
 * its allowance. This grants no new purchase or cancellation authority. */
export function mindContinuityWithLocalWork(s, job, api, callback) {
  const native = distributedBodyWork(s).find(j => j.id === job?.id), t = at(s, native?.siteId), b = record(s, native?.siteId);
  const reason = nativeAuthority(s, t, api) || (!native || !active(b) || native.kind !== 'wake' ? 'Choose this separated body’s actual funded waking work.' : '') ||
    (b.ownerId !== (t.owner || null) ? 'The original owner changed; paid work grants no new command.' : '') || (!cognition(s, t) ? 'The local work has no operating cognition.' : '');
  if (reason) return bad(reason);
  return withLocalContext(s, t, api, callback, 'work');
}
/** Exact native destruction hook. Lost private memories cannot be delivered by
 * a replacement body subsequently rooted at the same geographic location. */
export function mindContinuityLoseSite(s, site) {
  const b = record(s, site); if (!b || b.lostAt !== null) return false;
  b.lostAt = now(s); b.localReports = [];
  if (b.experiences.some(e => e.receivedAt === null)) b.unrecorded = true;
  return true;
}

function pathTo(s, site, api, reconnect = false) {
  const t = at(s, site), root = anchor(s, t?.id);
  if (!t || !root || !api.mindContinuityRoute) return null;
  const path = api.mindContinuityRoute(s, root.id, t.id);
  if (!Array.isArray(path) || path.length < 2 || path.length > rows(s.sites).length || path[0] !== root.id || path.at(-1) !== t.id || new Set(path).size !== path.length) return null;
  for (let i = 0; i < path.length; i++) {
    const node = at(s, path[i]);
    if (nativeAuthority(s, node, api) || active(record(s, node)) && record(s, node)?.mode === 'isolated' && !(reconnect && i === path.length - 1)) return null;
    if (i && (!rows(at(s, path[i - 1]).neighbors).includes(node.id) || api.mindContinuityLinkReason?.(s, at(s, path[i - 1]), node))) return null;
  }
  return path;
}
function connected(s, t, api = {}) {
  if (!own(s, t)) return false;
  const b = record(s, t); if (!active(b)) return true; // Original native connected play is unchanged.
  return b.mode === 'autonomous' && cognition(s, t) > 0 && b.ownerId === (t.owner || null) && !!pathTo(s, t, api);
}
function localObserver(s, target, api = {}, localSiteId = null) {
  if (!target?.discovered) return null;
  const sources = rows(s.sites).filter(t => own(s, t) && (localSiteId ? t.id === localSiteId : connected(s, t, api)));
  const direct = sources.find(t => t.id === target.id);
  if (direct) return { kind: 'direct', siteId: direct.id, id: `body:${direct.id}` };
  for (const t of sources) {
    if (!rows(t.neighbors).includes(target.id) || distributedBodyOperatingCount(s, t, 'senses') < 1 || target.organs?.veil > 0) continue;
    if (api.mindContinuityObservationReason?.(s, t, target)) continue;
    return { kind: 'local', siteId: t.id, id: `senses:${t.id}` };
  }
  // A detached scout has local knowledge, not an instantaneous radio to home.
  // A native route adapter must certify the actual report path.
  for (const g of rows(s.forces?.groups)) {
    if (g.actorId !== 'player' || !['scout', 'envoy'].includes(g.formId) || g.location?.kind !== 'site' || g.location.siteId !== target.id || g.readiness < .25 || !rows(g.capital).length) continue;
    const sourceId = api.mindContinuityScoutReportSite?.(s, g);
    if (!sources.some(t => t.id === sourceId)) continue;
    return { kind: 'local', siteId: sourceId, id: `group:${g.id}` };
  }
  return null;
}
function forceFacts(s, siteId) {
  return rows(s.forces?.groups).filter(g => g.location?.kind === 'site' && g.location.siteId === siteId && rows(g.capital).length).slice(0, 512)
    .map(g => ({ id: g.id, actorId: g.actorId, formId: g.formId, count: g.capital.length, readiness: g.readiness, siteId }));
}
const contractFields = ['id', 'actorId', 'siteId', 'sourceId', 'status', 'openedAt', 'playerPaid', 'inspectionPaid', 'verifiedSeconds', 'requiredSeconds', 'supportTransferred', 'reason'];
function contractFacts(s, siteId) {
  return rows(s.humanAgendas?.contracts).filter(c => c.siteId === siteId).slice(0, 128).map(c => Object.fromEntries(contractFields.map(k => [k, c[k] ?? null])));
}
function facts(s, t, kind) {
  const result = Object.fromEntries(fields.map(k => [k, null]));
  for (const k of publicFields) result[k] = k === 'forces' ? forceFacts(s, t.id) : k === 'contracts' ? contractFacts(s, t.id) : structuredClone(t[k] ?? (k === 'owner' ? null : 0));
  if (kind === 'direct') for (const k of fields) result[k] = k === 'forces' ? forceFacts(s, t.id) : k === 'contracts' ? contractFacts(s, t.id) : structuredClone(t[k] ?? (k === 'owner' ? null : k === 'organs' ? {} : 0));
  return result;
}
function observation(s, t, observer) { return { siteId: t.id, observedAt: now(s), receivedAt: now(s), source: { kind: observer.kind, siteId: observer.siteId, id: observer.id }, facts: facts(s, t, observer.kind) }; }
function putReport(list, report) {
  const old = list.find(r => r.siteId === report.siteId);
  if (old && old.observedAt > report.observedAt) return;
  if (old) Object.assign(old, structuredClone(report)); else if (list.length < R.reportsPerBody) list.push(structuredClone(report));
}
function receiveLocal(s, b) {
  for (const report of b.localReports) putReport(s.mindContinuity.reports, { ...report, receivedAt: now(s) });
  for (const e of b.experiences.filter(e => e.receivedAt === null)) e.receivedAt = now(s);
}
function capture(s, api) {
  const m = s.mindContinuity;
  for (const t of rows(s.sites)) {
    const observer = localObserver(s, t, api); if (observer) putReport(m.reports, observation(s, t, observer));
  }
  for (const b of m.bodies.filter(active)) {
    const t = at(s, b.siteId); if (!own(s, t) || b.ownerId !== (t.owner || null)) continue;
    if (cognition(s, t)) for (const target of rows(s.sites)) { const observer = localObserver(s, target, api, b.siteId); if (observer) putReport(b.localReports, observation(s, target, observer)); }
    collectExperiences(s, b);
    if (connected(s, t, api)) receiveLocal(s, b);
  }
}
function promiseRefs(s, siteId) {
  return [...rows(s.livingEarthStory?.promises).filter(p => p.siteId === siteId).map(p => ({ system: 'story-promise', id: p.id, status: p.status })),
    ...rows(s.governance?.agreements).filter(a => rows(a.siteIds).includes(siteId)).map(a => ({ system: 'agreement', id: a.id, status: a.status }))].slice(0, R.references);
}
function sourceExperiences(s, b) {
  return [...rows(s.distributedBody?.history).filter(h => h.siteId === b.siteId && h.time >= b.separatedAt).map(h => ({ key: `body:${h.time}:${h.kind}:${h.detail}`, at: h.time, kind: 'instinct', sourceId: `${h.siteId}:${h.time}:${h.kind}`, detail: h.detail })),
    ...rows(s.lifeAccount?.receipts).filter(r => r.siteId === b.siteId && r.at >= b.separatedAt).map(r => ({ key: `life:${r.sourceSystem}:${r.sourceId}:${r.eventId}`, at: r.at, kind: 'outcome', sourceId: `${r.sourceSystem}:${r.sourceId}:${r.eventId}`, detail: `${r.people} people: ${r.outcome}.` })),
    ...rows(s.livingEarthStory?.promises).filter(p => p.siteId === b.siteId && p.endedAt !== null && finite(p.endedAt) && p.endedAt >= b.separatedAt).map(p => ({ key: `promise:${p.id}:${p.status}`, at: p.endedAt, kind: 'promise', sourceId: p.id, detail: `The local ${p.type} promise was ${p.status}.` }))].sort((a, b) => a.at - b.at || a.key.localeCompare(b.key));
}
function collectExperiences(s, b) {
  for (const e of sourceExperiences(s, b)) {
    if (b.experiences.some(r => r.key === e.key) || e.at <= b.compactedThrough) continue;
    if (b.experiences.length >= R.experiences) {
      const removable = b.experiences.findIndex(r => r.receivedAt !== null);
      if (removable < 0) { b.unrecorded = true; continue; } // Never pretend unrecorded experience was recovered.
      b.compactedThrough = Math.max(b.compactedThrough, b.experiences[removable].at); b.experiences.splice(removable, 1);
    }
    b.experiences.push({ ...e, receivedAt: null });
  }
}
function remember(s, siteId, kind, detail) {
  s.mindContinuity.history.push({ id: `continuity-${++s.mindContinuity.serial}`, siteId, at: now(s), kind, detail });
  s.mindContinuity.history = s.mindContinuity.history.slice(-R.history);
}
function busy(s, siteId, api) {
  if (rows(s.projects).some(j => j.siteId === siteId || j.fundingSiteId === siteId || j.target === siteId)) return 'Finish or cancel existing central work at this body before separating its attention.';
  for (const key of ['mobility', 'regionalMobility', 'strategicOperations', 'lifeBody', 'lifeWorld', 'experienceWorld', 'evolutionBody', 'evolutionRegions', 'evolutionExpeditions', 'descendants', 'daughterPlans', 'hungerMinds', 'hungerIncorporation', 'hungerUnification', 'hungerServices'])
    if (rows(s[key]?.jobs).some(j => !['completed', 'complete', 'cancelled', 'lost', 'ended', 'active'].includes(j.status) && [j.siteId, j.sourceId, j.targetId, j.fundingSiteId].includes(siteId))) return 'Finish or cancel this body’s existing paid cross-system work before separating local authority.';
  if (distributedBodyWork(s).some(j => j.siteId === siteId)) return 'Finish the already funded body change before beginning a separate local work allowance.';
  for (const key of ['institutions', 'regionalDevelopment', 'settlements']) if (rows(s[key]?.projects || s[key]?.programs).some(j => ['building', 'preparing'].includes(j.status) && [j.siteId, j.sourceId, j.targetId].includes(siteId))) return 'Finish the existing shared construction before separating its local coordination.';
  if (rows(s.governance?.agreements).some(a => a.project && !a.asset && (a.project.siteId === siteId || rows(a.contributions).some(c => c.siteId === siteId)))) return 'Finish or cancel the already paid shared agreement construction first.';
  if (rows(s.forces?.groups).some(g => g.actorId === 'player' && g.location?.kind === 'travel' && [g.location.from, g.location.to].includes(siteId))) return 'Let the actual departing or arriving formation finish its current journey first.';
  if (rows(s.forces?.operations).some(o => o.actorId === 'player' && ['moving', 'fighting', 'holding'].includes(o.status) && [o.sourceId, o.targetId].includes(siteId))) return 'Resolve or withdraw the current supplied operation before separating its command.';
  return api.mindContinuitySeparationReason?.(s, at(s, siteId)) || '';
}
export function mindContinuityActionQuote(s, action, p = {}, api = {}) {
  if (!['mind-autonomy', 'mind-isolate', 'mind-reunite'].includes(action)) return null;
  const t = at(s, p.siteId || s.selectedSite), b = record(s, t), m = s.mindContinuity;
  let reason = !m ? 'Prospective mind continuity is unavailable.' : s.ending ? 'This life has ended; its dated memories remain.' : s.event || s.lifeStory?.pending || s.livingEarthStory?.pending ? 'Finish or defer the current direct decision first.' : nativeAuthority(s, t, api);
  if (!reason && Object.keys(p).some(k => k !== 'siteId')) reason = 'Choose only the named body. A payload cannot grant local authority.';
  if (!reason && action !== 'mind-reunite') {
    if (active(b)) reason = 'Reunite the existing local authority before choosing another separation.';
    else if (!s.discoveries?.includes('rooting')) reason = 'Learn how to live in more than one body first.';
    else if (!cognition(s, t)) reason = 'An operating local nerve chamber or relay must retain the standing instructions.';
    else if (!anchor(s, t.id)) reason = 'Keep a surviving central heart for this same protagonist.';
    else if (!pathTo(s, t, api, true)) reason = 'Establish a verified native connection before agreeing to separation.';
    else reason = busy(s, t.id, api);
  }
  if (!reason && action === 'mind-reunite') {
    if (b?.lostAt !== null && b?.lostAt !== undefined) reason = 'That separated memory did not survive. Replacement anatomy cannot recover its unheard experiences.';
    else if (!active(b)) reason = 'This body is already part of central coordination.';
    else if (b.ownerId !== (t.owner || null)) reason = 'The original owner changed. Reunion cannot take another owner’s anatomy or reserve.';
    else if (!cognition(s, t)) reason = 'The local memory chambers must operate before experiences can be shared.';
    else if (!pathTo(s, t, api, true)) reason = 'Restore an actual lawful connection to a surviving central heart before reunion.';
    else if (distributedBodyWork(s).some(j => j.siteId === t.id)) reason = 'Finish the locally funded waking work before returning its attention to the central pool.';
  }
  return { ok: !reason, reason, message: reason, action, payload: { siteId: t?.id || null }, cost: 0, siteId: t?.id || null,
    mode: action === 'mind-autonomy' ? 'autonomous' : action === 'mind-isolate' ? 'isolated' : 'central', localAttention: t && (!active(b) || connected(s, t, api)) ? mindContinuityLocalAttention(s, t) : null,
    promises: t ? (active(b) ? structuredClone(b.promises) : promiseRefs(s, t.id)) : [], path: reason ? null : pathTo(s, t, api, true) };
}
export function mindContinuityAction(s, action, p = {}, api = {}) {
  const q = mindContinuityActionQuote(s, action, p, api); if (!q || !q.ok) return q;
  capture(s, api); let b = record(s, q.siteId);
  if (action === 'mind-reunite') {
    collectExperiences(s, b); receiveLocal(s, b); b.mode = 'central'; b.reunitedAt = now(s);
    remember(s, b.siteId, 'reunion', 'The original life shares this body’s dated local experiences and continuing commitments.');
  } else {
    const t = at(s, q.siteId);
    if (!b) { b = { siteId: t.id }; s.mindContinuity.bodies.push(b); }
    // Previously received experiences remain in the bounded record across cycles.
    Object.assign(b, { mode: q.mode, ownerId: t.owner || null, separatedAt: now(s), reunitedAt: null,
      lostAt: null, discoveries: [...rows(s.discoveries)], promises: promiseRefs(s, t.id), localReports: [], experiences: (b.experiences || []).filter(e => e.receivedAt !== null), compactedThrough: b.compactedThrough ?? -1, unrecorded: b.unrecorded || false });
    putReport(b.localReports, observation(s, t, { kind: 'direct', siteId: t.id, id: `body:${t.id}` }));
    remember(s, t.id, 'separation', q.mode === 'isolated' ? 'A body keeps its local promises and memories apart from central thought.' : 'A body holds its own attention under the existing bounded standing instructions.');
  }
  return good(action === 'mind-reunite' ? 'This same life reunites its remembered experience. Existing promises and their consequences remain.' : 'Local authority now uses its own operating attention. Existing care and bounded funded instincts continue.');
}
/** Continue this same original life after its last centrally coordinated heart
 * is actually gone. This is not inheritance and never reads a lost body's
 * private experience. Only the selected surviving body becomes central. */
export function mindContinuityContinueFromSurvivor(s,api={}){
 if(!s.mindContinuity||anchor(s))return null;
 const t=rows(s.sites).find(t=>{const b=record(s,t);return own(s,t)&&active(b)&&b.ownerId===(t.owner||null)&&cognition(s,t)>0&&(t.core||distributedBodyOperatingCount(s,t,'heart')>0||distributedBodyOperatingCount(s,t,'stellar_heart')>0)&&!nativeAuthority(s,t,api);});
 if(!t)return null;const b=record(s,t),isolated=b.mode==='isolated';
 if(isolated){s.mindContinuity.reports=s.mindContinuity.reports.filter(r=>r.receivedAt<=b.separatedAt);if(Array.isArray(s.log))s.log=s.log.filter(r=>r.time<=b.separatedAt);}
 collectExperiences(s,b);receiveLocal(s,b);b.mode='central';b.reunitedAt=now(s);s.selectedSite=t.id;
 remember(s,t.id,'continuation','The same life continues from this surviving original heart. Only this body’s retained experience becomes available; lost or unheard memories are not reconstructed.');
 api.note?.(s,`You continue inside ${t.name}. Its own memories survive; the lost central body cannot tell you what it never shared.`,'story');
 return t.id;
}
export function mindContinuityTick(s, _forecast = {}, dt = 0, api = {}) {
  const m = s.mindContinuity; if (!m || !finite(dt) || dt <= 0 || now(s) <= m.lastTickAt) return;
  m.lastTickAt = now(s); if (now(s) < m.nextAt) return;
  m.nextAt = now(s) + R.interval;
  for (const b of m.bodies.filter(active)) { const t = at(s, b.siteId); if (t?.ruined || t?.health <= 0) mindContinuityLoseSite(s, b.siteId); }
  capture(s, api);
}
/** Trusted native contact adapter supplies a real immutable dated receipt, never
 * facts reconstructed from today's remote state. This is not a player action. */
export function mindContinuityReceiveReport(s, receipt, api = {}) {
  const m = s.mindContinuity;
  if (!m || !plain(receipt) || !api.mindContinuityReportSource || api.mindContinuityReportSource(s, receipt) !== true) return bad('The native contact owner has not verified this dated report.');
  if (!at(s, receipt.siteId)?.discovered || !connected(s, at(s, receipt.observerSiteId), api) || !finite(receipt.observedAt, now(s)) || receipt.observedAt < m.createdAt || !plain(receipt.facts) || Object.keys(receipt.facts).some(k => !publicFields.includes(k)) || typeof receipt.id !== 'string' || !receipt.id || receipt.id.length > 240) return bad('This report lacks a known place, connected recipient, prospective date or bounded public facts.');
  const report = { siteId: receipt.siteId, observedAt: receipt.observedAt, receivedAt: now(s), source: { kind: 'contact', siteId: receipt.observerSiteId, id: receipt.id }, facts: { ...Object.fromEntries(fields.map(k => [k, null])), ...structuredClone(receipt.facts) } };
  if (!validFacts(report.facts, s, receipt.siteId)) return bad('The contact report’s public facts are malformed.');
  putReport(m.reports, report); return good('The exact contact report is retained with its source and observation date.');
}
// Native visibility needs the identical observer predicate, not a cloned report.
export function mindContinuitySiteCurrent(s,site,api={}){return !!localObserver(s,at(s,site),api);}
export function mindContinuitySiteProjection(s, site, api = {}) {
  const phase=projectionReadPhase;if(!phase)return computeSiteProjection(s,site,api);
  const t=at(s,site);if(!t?.discovered)return null;
  let cache=phase.reads;for(const key of [s,api,s.late?.ark,localContexts.get(s)]){if(!cache.has(key))cache.set(key,new Map());cache=cache.get(key);}
  if(!cache.has(t))cache.set(t,computeSiteProjection(s,t,api));
  return structuredClone(cache.get(t));
}
function computeSiteProjection(s, site, api = {}) {
  const t = at(s, site); if (!t?.discovered) return null;
  const observer = localObserver(s, t, api), remembered = rows(s.mindContinuity?.reports).find(r => r.siteId === t.id);
  const report = observer ? observation(s, t, observer) : remembered;
  const status = observer?.kind || (report?.source.kind === 'contact' ? 'contact' : report ? 'dated' : 'unknown');
  // Static authored geography only. Never spread the live site into this view.
  return { id: t.id, name: t.name, act: t.act || 1, neighbors: rows(t.neighbors).filter(id => at(s, id)?.discovered), discovered: true,
    ...structuredClone(report?.facts || Object.fromEntries(fields.map(k => [k, null]))),
    information: { status, label: SOURCES[status], observedAt: report?.observedAt ?? null, receivedAt: report?.receivedAt ?? null,
      age: report ? Math.max(0, now(s) - report.observedAt) : null, current: !!observer, source: report ? structuredClone(report.source) : null } };
}
export function mindContinuityForcesProjection(s, api = {}) {
  const result = [];
  for (const t of rows(s.sites).filter(t => t.discovered)) { const v = mindContinuitySiteProjection(s, t, api); for (const f of rows(v.forces)) result.push({ ...structuredClone(f), information: structuredClone(v.information) }); }
  // A commanded journey is an own-order record, not a new observation of its destination.
  // Site reports intentionally contain only arrived formations; retain our actual travellers separately.
  const seen = new Set(result.map(g => g.id));
  for (const g of rows(s.forces?.groups)) {
    if (g.actorId !== 'player' || g.location?.kind !== 'travel' || !rows(g.capital).length) continue;
    const i = result.findIndex(f => f.id === g.id);
    const record = { id: g.id, actorId: g.actorId, formId: g.formId, count: g.capital.length, readiness: g.readiness,
      location: structuredClone(g.location), information: { status: 'commanded', label: 'Your travelling formation', current: true,
        observedAt: now(s), receivedAt: now(s), age: 0, source: { kind: 'own-order', id: g.id } } };
    if (seen.has(g.id)) result[i] = record; else { result.push(record); seen.add(g.id); }
  }
  return result;
}
/** Pure replacement for omniscient actor/agenda rows. Observed forces and places
 * do not expose a treasury, planned destination, hidden intention or current bank. */
export function mindContinuityActorProjection(s, actorId, api = {}) {
  const sites = rows(s.sites).filter(t => t.discovered).map(t => mindContinuitySiteProjection(s, t, api)).filter(v => v.owner === actorId);
  return { id: actorId, sites, biomass: null, plans: null, knownSites: null,
    information: { status: sites.some(v => v.information.current) ? 'local' : sites.length ? 'dated' : 'unknown', treasury: 'unknown', privatePlans: 'unknown' } };
}
export function mindContinuityHumanAgendaProjection(s, nativeView = {}, api = {}) {
  const visible = siteId => { const t = at(s, siteId); return !!t && !!localObserver(s, t, api); };
  const disabled = 'Only a dated local contract report is available. Restore actual contact before changing its terms or requesting assistance.';
  const contracts = [];
  for (const c of rows(nativeView.contracts)) {
    const projection = mindContinuitySiteProjection(s, c.siteId, api);
    if (visible(c.siteId) && visible(c.sourceId || c.siteId)) {
      contracts.push({ ...structuredClone(c), information: structuredClone(projection.information) }); continue;
    }
    const old = rows(s.mindContinuity?.reports).find(r => r.siteId === c.siteId), snapshot = rows(old?.facts.contracts).find(r => r.id === c.id);
    if (!snapshot) continue;
    contracts.push({ ...structuredClone(snapshot), siteName: at(s, c.siteId)?.name || c.siteId,
      cooperateReason: disabled, supportReason: disabled, closeReason: disabled,
      information: { status: 'dated', observedAt: old.observedAt, receivedAt: old.receivedAt, age: Math.max(0, now(s) - old.observedAt), current: false, source: structuredClone(old.source) } });
  }
  return { visible: !!nativeView.visible, recordingStartedAt: nativeView.recordingStartedAt ?? null, contracts,
    front: visible(s.selectedSite) && nativeView.front ? structuredClone(nativeView.front) : null,
    actors: rows(nativeView.actors).map(a => ({ id: a.id, name: a.name, interest: a.interest, ...mindContinuityActorProjection(s, a.id, api), contracts: contracts.filter(c => c.actorId === a.id) })),
    offers: rows(nativeView.offers).filter(o => visible(o.siteId) && visible(o.sourceId || o.siteId)).map(o => structuredClone(o)), plans: [], planHistory: null, history: [] };
}
export function mindContinuityView(s, api = {}) {
  const m = s.mindContinuity;
  return { visible: !!m && (rows(s.sites).filter(t => own(s, t)).length > 1 || m.bodies.length > 0), recordingStartedAt: m?.createdAt ?? null,
    rules: [...LIMITS], sources: { ...SOURCES }, bodies: rows(m?.bodies).map(b => {
      const shared = b.mode === 'central' || connected(s, at(s, b.siteId), api);
      const knownLoss = b.lostAt !== null && (shared || rows(m.reports).some(r => r.siteId === b.siteId && r.observedAt >= b.lostAt && r.facts.ruined));
      return { siteId: b.siteId, name: at(s, b.siteId)?.name || b.siteId, mode: knownLoss ? 'lost' : b.mode, modeName: knownLoss ? 'Earlier local memory lost' : MODES.find(d => d.id === b.mode).name,
        separatedAt: b.separatedAt, reunitedAt: b.reunitedAt, promises: structuredClone(b.promises),
        experiences: b.experiences.filter(e => e.receivedAt !== null).map(e => structuredClone(e)), unrecorded: shared ? b.unrecorded : null,
        localAttention: shared ? mindContinuityLocalAttention(s, b.siteId) : null, controlReason: mindContinuityControlReason(s, b.siteId) };
    }), history: structuredClone(m?.history || []),
    sites: rows(s.sites).filter(t => t.discovered).map(t => mindContinuitySiteProjection(s, t, api)),
    controls: ['mind-autonomy', 'mind-isolate', 'mind-reunite'].map(action => ({ action, label: { 'mind-autonomy': 'Entrust local attention', 'mind-isolate': 'Keep this thought apart', 'mind-reunite': 'Reunite this thought' }[action], payload: { siteId: s.selectedSite }, quote: mindContinuityActionQuote(s, action, { siteId: s.selectedSite }, api) })) };
}
function validFacts(f, s, siteId) {
  if (!plain(f) || Object.keys(f).length !== fields.length || fields.some(k => !Object.hasOwn(f, k))) return false;
  for (const k of ['owned', 'ruined']) if (f[k] !== null && typeof f[k] !== 'boolean') return false;
  if (f.owner !== null && (typeof f.owner !== 'string' || f.owner.length > 120)) return false;
  for (const k of ['health', 'population', 'industry', 'feedstock', 'biomass', 'reserve']) if (f[k] !== null && !finite(f[k], k === 'health' ? 1 : 1e12)) return false;
  if (f.organs !== null && (!plain(f.organs) || Object.entries(f.organs).some(([id, n]) => !nativeOrgans.some(o => o.id === id) || !Number.isSafeInteger(n) || n < 0 || n > 1e6))) return false;
  if (f.forces !== null && (!Array.isArray(f.forces) || f.forces.length > 512 || new Set(f.forces.map(g => g.id)).size !== f.forces.length || f.forces.some(g => !plain(g) || Object.keys(g).sort().join() !== 'actorId,count,formId,id,readiness,siteId' || ![g.id, g.actorId, g.formId].every(v => typeof v === 'string' && v.length > 0 && v.length <= 120) || g.siteId !== siteId || !at(s, g.siteId) || !Number.isSafeInteger(g.count) || g.count < 1 || g.count > 1e9 || !finite(g.readiness, 1)))) return false;
  if (f.contracts !== null && (!Array.isArray(f.contracts) || f.contracts.length > 128 || new Set(f.contracts.map(c => c.id)).size !== f.contracts.length || f.contracts.some(c =>
    !plain(c) || Object.keys(c).length !== contractFields.length || contractFields.some(k => !Object.hasOwn(c, k)) || c.siteId !== siteId || !at(s, c.sourceId) ||
    !['id', 'actorId', 'status', 'reason'].every(k => typeof c[k] === 'string' && c[k].length <= 1200) ||
    !['openedAt', 'playerPaid', 'inspectionPaid', 'verifiedSeconds', 'requiredSeconds', 'supportTransferred'].every(k => finite(c[k])) ||
    !rows(s.humanAgendas?.contracts).some(r => r.id === c.id && r.siteId === c.siteId && r.actorId === c.actorId && r.sourceId === c.sourceId)))) return false;
  return true;
}
export function restoreMindContinuity(raw, s, api = {}) {
  if (raw === undefined) return createMindContinuity(s);
  const fail = () => { throw new Error('The dated mind-continuity records or local authority are malformed.'); };
  const shape = (v, keys) => { if (!plain(v) || Object.keys(v).length !== keys.split(' ').length || keys.split(' ').some(k => !Object.hasOwn(v, k))) fail(); };
  const time = v => { if (!finite(v, now(s) + 1e-7)) fail(); };
  const text = (v, max = 800) => { if (typeof v !== 'string' || v.length > max) fail(); };
  const site = id => { if (!at(s, id)) fail(); };
  const list = (v, max) => { if (!Array.isArray(v) || v.length > max) fail(); };
  const unique = (v, key) => { if (new Set(v.map(key)).size !== v.length) fail(); };
  shape(raw, 'version createdAt lastTickAt nextAt serial bodies reports history');
  if (raw.version !== R.version || !Number.isSafeInteger(raw.serial) || raw.serial < 0 || raw.serial > 1e12) fail();
  time(raw.createdAt); time(raw.lastTickAt); if (raw.lastTickAt < raw.createdAt || !finite(raw.nextAt, now(s) + R.interval) || raw.nextAt < raw.createdAt) fail();
  list(raw.bodies, rows(s.sites).length); list(raw.reports, R.reportsPerBody); list(raw.history, R.history); unique(raw.bodies, b => b.siteId); unique(raw.reports, r => r.siteId);
  const report = (r, localSiteId = null) => {
    shape(r, 'siteId observedAt receivedAt source facts'); site(r.siteId); time(r.observedAt); time(r.receivedAt);
    if (r.observedAt < raw.createdAt || r.receivedAt < r.observedAt) fail();
    shape(r.source, 'kind siteId id'); site(r.source.siteId); text(r.source.id, 240);
    if (!['direct', 'local', 'contact'].includes(r.source.kind) || !r.source.id || !validFacts(r.facts, s, r.siteId)) fail();
    if (localSiteId && (r.source.siteId !== localSiteId || r.source.kind === 'contact')) fail();
    if (r.source.kind === 'direct' && (r.source.siteId !== r.siteId || r.source.id !== `body:${r.siteId}`)) fail();
    if (r.source.kind !== 'direct' && ['owned', 'biomass', 'reserve', 'organs'].some(k => r.facts[k] !== null)) fail();
    if (r.source.kind === 'local' && r.source.id.startsWith('senses:') && (r.source.id !== `senses:${r.source.siteId}` || !rows(at(s, r.source.siteId).neighbors).includes(r.siteId))) fail();
  };
  raw.reports.forEach(r => report(r));
  for (const b of raw.bodies) {
    shape(b, 'siteId mode ownerId separatedAt reunitedAt lostAt discoveries promises localReports experiences compactedThrough unrecorded'); site(b.siteId); time(b.separatedAt);
    if (!MODES.some(d => d.id === b.mode) || b.ownerId !== null && (typeof b.ownerId !== 'string' || b.ownerId.length > 120) || b.separatedAt < raw.createdAt || typeof b.unrecorded !== 'boolean' || b.compactedThrough !== -1 && !finite(b.compactedThrough, now(s))) fail();
    if (b.lostAt !== null) { time(b.lostAt); if (b.lostAt < b.separatedAt) fail(); }
    if (b.mode === 'central') { time(b.reunitedAt); if (b.reunitedAt < b.separatedAt) fail(); } else if (b.reunitedAt !== null) fail();
    list(b.discoveries, rows(s.discoveries).length); unique(b.discoveries, x => x); if (b.discoveries.some(id => !rows(s.discoveries).includes(id))) fail();
    list(b.promises, R.references); unique(b.promises, p => `${p.system}:${p.id}`);
    for (const p of b.promises) { shape(p, 'system id status'); text(p.id, 330); text(p.status, 80); if (!['story-promise', 'agreement'].includes(p.system) || !(p.system === 'story-promise' ? rows(s.livingEarthStory?.promises) : rows(s.governance?.agreements)).some(r => r.id === p.id && (r.siteId === b.siteId || rows(r.siteIds).includes(b.siteId)))) fail(); }
    list(b.localReports, R.reportsPerBody); unique(b.localReports, r => r.siteId); for (const r of b.localReports) { report(r, b.siteId); if (r.observedAt < b.separatedAt) fail(); }
    list(b.experiences, R.experiences); unique(b.experiences, e => e.key);
    for (const e of b.experiences) { shape(e, 'key at kind sourceId detail receivedAt'); text(e.key, 1600); text(e.sourceId, 800); text(e.detail, 1200); time(e.at); if (e.at < raw.createdAt || !['instinct', 'outcome', 'promise'].includes(e.kind)) fail(); if (e.receivedAt !== null) { time(e.receivedAt); if (e.receivedAt < e.at) fail(); } if (b.mode === 'central' && e.receivedAt === null) fail(); if (b.lostAt !== null && e.at > b.lostAt) fail(); }
    const sources = sourceExperiences(s, { ...b, separatedAt: raw.createdAt });
    for (const e of b.experiences) {
      const source = sources.find(r => r.key === e.key);
      if (source) { if (['at', 'kind', 'sourceId', 'detail'].some(k => e[k] !== source[k])) fail(); }
      else {
        const match = e.sourceId.match(/^([^:]+):([\d.]+):(sleep|wake|tune|instinct)$/);
        const h = rows(s.distributedBody?.history);
        if (e.kind !== 'instinct' || !match || match[1] !== b.siteId || +match[2] !== e.at || e.key !== `body:${e.at}:${match[3]}:${e.detail}` || h.length < 80 || e.at > h[0].time) fail();
      }
    }
    if (api.mindContinuityRestoreReason?.(s, b)) fail();
  }
  unique(raw.history, h => h.id);
  for (const h of raw.history) { shape(h, 'id siteId at kind detail'); site(h.siteId); time(h.at); text(h.detail); if (h.at < raw.createdAt || !['separation', 'reunion', 'continuation'].includes(h.kind) || !/^continuity-[1-9]\d*$/.test(h.id) || +h.id.slice(11) > raw.serial) fail(); }
  return structuredClone(raw);
}
