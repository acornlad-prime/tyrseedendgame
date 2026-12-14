import { EARTH_POLITICS_RULES as R, EARTH_CONSTITUENCIES as ROLES, EARTH_POLITICS_STANCES as STANCES, EARTH_POLITICS_FARMS as FARMS, EARTH_POLITICS_PORTS as PORTS } from './earth-politics-content.js';
import { HUMAN_AGENDA_ACTORS as ACTORS, HUMAN_AGENDA_PLANS as PLANS, HUMAN_AGENDA_RULES as HUMAN } from './human-agendas-content.js';
export { EARTH_CONSTITUENCIES, EARTH_POLITICS_RULES } from './earth-politics-content.js';
const rows = x => Array.isArray(x) ? x : [];
const now = s => s.elapsed || 0;
const at = (s, id) => rows(s.sites).find(t => t.id === (id?.id || id));
const finite = (n, max = 1e12) => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= max;
const good = (message = '', extra = {}) => ({ ok: true, message, ...extra });
const bad = message => ({ ok: false, message });
const evidence = (s, id) => rows(s.humanAgendas?.evidence).find(e => e.id === id);
const plan = (s, id) => rows(s.humanAgendas?.plans).find(p => p.id === id);
const observedAt = e => e.series?.lastObservedAt ?? e.observedAt;
const observations = e => e.series?.observations ?? 1;
const witnessId = e => e.series?.lastWitnessId || e.witnessId;
const occupation = (s, siteId) => rows(s.forces?.occupations).find(o => o.siteId === siteId);
const civicOwner = (s, t) => ACTORS[t?.owner] ? t.owner : occupation(s, t?.id)?.previousOwner || s.hungerSovereignty?.tributes?.[t?.id]?.civicId;
const serialOf = id => Number(typeof id === 'string' && id.match(/^human-([1-9]\d*)$/)?.[1]) || 0;
const visible = (s, siteId, api) => !!at(s, siteId)?.discovered && typeof api.nativeTargetVisible === 'function' && api.nativeTargetVisible(s, siteId) === true;
const severe = e => ['death', 'devouring', 'custody'].includes(e?.kind);
const sourceCurrent = (s, d) => {
  const t = at(s, d.witnessId);
  return !!t && t.population > 0 && civicOwner(s, t) === d.actorId && (t.act || 1) <= (s.campaign?.act || 1);
};
function rolePresent(s, roleId, e) {
  const t = at(s, witnessId(e)); if (!t || !(t.population > 0)) return false;
  if (roleId === 'farmers') return FARMS.includes(t.id);
  if (roleId === 'ports') return PORTS.includes(t.id);
  if (roleId === 'labor') return t.industry > 0;
  return true;
}
function log(s, kind, d, text, api = {}) {
  s.earthPolitics.history.push({ at: now(s), kind, siteId: d.siteId, actorId: d.actorId, text });
  s.earthPolitics.history = s.earthPolitics.history.slice(-R.historyLimit);
  if (at(s, d.siteId)?.discovered) api.note?.(s, text, 'story');
}
export function createEarthPolitics(s = {}) {
  return { version: R.version, createdAt: now(s), lastTickAt: now(s), nextDecisionAt: now(s) + R.decisionInterval, serial: 0, operationBaselineSerial: s.forces?.serial || 0, humanBaselineSerial: s.humanAgendas?.serial || 0,
    seen: Object.fromEntries(rows(s.humanAgendas?.evidence).map(e => [e.id, observations(e)])), demands: [], responses: [], history: [] };
}
export function ensureEarthPolitics(s) { s.earthPolitics ||= createEarthPolitics(s); return s.earthPolitics; }
/** Native evidence is the only source of witnessed conduct. Capturing a baseline
 * never invents earlier political meetings, demands, losses or paid responses. */
function observe(s, api) {
  const m = s.earthPolitics;
  for (const e of rows(s.humanAgendas?.evidence)) {
    const count = observations(e); if (count <= (m.seen[e.id] || 0)) continue;
    if (!Object.hasOwn(m.seen, e.id) && Object.keys(m.seen).length >= R.evidenceLimit) continue;
    m.seen[e.id] = count;
    if (observedAt(e) < m.createdAt || !ACTORS[e.actorId] || !s.campaign?.factions?.[e.actorId]) continue;
    for (const [roleId, role] of Object.entries(ROLES)) {
      if (!role.kinds.includes(e.kind) || !rolePresent(s, roleId, e)) continue;
      let d = m.demands.find(d => d.actorId === e.actorId && d.siteId === e.siteId && d.role === roleId);
      if (d) {
        d.evidenceId = e.id; d.witnessId = witnessId(e); d.lastObservedAt = observedAt(e); d.observation = count;
        if (severe(e) && !d.severeEvidenceId) d.severeEvidenceId = e.id;
      } else if (m.demands.length < R.demandLimit) {
        d = { id: `earth-politics-${++m.serial}`, role: roleId, actorId: e.actorId, siteId: e.siteId, witnessId: witnessId(e),
          firstEvidenceId: e.id, evidenceId: e.id, firstObservedAt: observedAt(e), lastObservedAt: observedAt(e), observation: count, severeEvidenceId: severe(e) ? e.id : null };
        m.demands.push(d);
      }
    }
  }
}
function access(s, d, api) { return typeof api.humanAgendaAccess === 'function' ? api.humanAgendaAccess(s, d.actorId, d.siteId, 'local-works') : null; }
function demandState(s, d, api = {}) {
  if (!sourceCurrent(s, d)) return { stance: 'absent', reason: 'The original civic witness no longer has a surviving local mandate. Its earlier evidence remains.' };
  const t = at(s, d.witnessId);
  if (occupation(s, t.id) || t.administration === 'rule') return { stance: 'suppressed', reason: 'Occupation can compel output; it does not turn this witnessed refusal into consent.' };
  if (!access(s, d, api)) return { stance: 'organized', reason: 'An independently inspected, currently operating local safeguard has not been earned.' };
  if (d.role === 'farmers' && !['balanced', 'reserve'].includes(s.livingPlanet?.regions?.[d.siteId]?.policy)) return { stance: 'dissenting', reason: 'The local agreement permits limited cooperation, but growers still require a bounded native harvest or living refuge.' };
  if (d.role === 'survivors' && d.severeEvidenceId) return { stance: 'conditional', reason: 'A narrow working agreement protects survivors. The witnessed deaths or custody remain in the public account.' };
  return { stance: 'conditional', reason: 'Current paid inspection and enforceable safeguards permit this limited local cooperation. Withdrawal or renewed harm ends it.' };
}
/** Apply to the existing human industrial rate exactly once. The withheld
 * fraction is work not performed, never a new pool of biomass to transfer. */
export function earthPoliticsEffects(s, site, api = {}) {
  const t = at(s, site); let industryMultiplier = 1; const withholding = [];
  if (!t || !(t.population > 0) || !(t.industry > 0)) return { industryMultiplier, withholding, reason: '' };
  for (const d of rows(s.earthPolitics?.demands)) {
    if (d.siteId !== t.id || d.witnessId !== t.id || d.actorId !== civicOwner(s, t) || ROLES[d.role].industryMultiplier === 1) continue;
    const state = demandState(s, d, api);
    // Under coercion resistance still reduces actual organized work. It is not
    // a new occupation/resistance meter or a source of free rebel formations.
    if (!['organized', 'dissenting', 'suppressed'].includes(state.stance)) continue;
    industryMultiplier = Math.min(industryMultiplier, ROLES[d.role].industryMultiplier);
    withholding.push(d.id);
  }
  return { industryMultiplier, withholding, reason: withholding.length ? 'Local crews withhold part of existing industrial work over witnessed harm and unfulfilled safeguards.' : '' };
}
/** New scoped commercial permissions only. Never use this to close care,
 * ordinary residence, inspection, protected exits or an existing agreement. */
export function earthPoliticsAccessReason(s, { actorId, siteId, purpose } = {}, api = {}) {
  if (!['trade', 'production', 'local-works'].includes(purpose)) return '';
  for (const d of rows(s.earthPolitics?.demands)) {
    if (d.actorId !== actorId || d.siteId !== siteId || !['ports', 'labor'].includes(d.role)) continue;
    const status = demandState(s, d, api);
    if (['organized', 'dissenting', 'suppressed'].includes(status.stance)) return `${ROLES[d.role].name} withhold new commercial permissions here. Earn the existing inspected local safeguard; care, inspection and departure remain available.`;
  }
  return '';
}
function nativeArgs(s, d, kind) { return { actorId: d.actorId, siteId: d.siteId, evidenceId: d.evidenceId, kind }; }
function nativeReason(s, action, p, api) {
  return typeof api.humanAgendasActionReason === 'function' ? api.humanAgendasActionReason(s, action, p) : 'The native funded civic decision is unavailable.';
}
function responseFor(s, p) { return rows(s.earthPolitics?.responses).find(r => r.nativePlanId === p.id); }
function preferredPlan(s, d, api, requested = null) {
  const kinds = requested ? [requested] : ROLES[d.role].plans;
  let first = null;
  for (const kind of kinds) {
    if (!ROLES[d.role].plans.includes(kind)) continue;
    const payload = nativeArgs(s, d, kind), reason = nativeReason(s, 'life-human-plan-start', payload, api);
    first ||= { kind, payload, reason };
    if (!reason) return { kind, payload, reason };
  }
  return first || { kind: null, payload: {}, reason: 'Choose one of this constituency’s ordinary funded responses.' };
}
function currentContract(s, d) { return rows(s.humanAgendas?.contracts).find(c => c.actorId === d.actorId && c.siteId === d.siteId && ['probation', 'cooperating'].includes(c.status)); }
function actionSpec(s, action, p, api) {
  const d = rows(s.earthPolitics?.demands).find(d => d.id === p.id);
  if (!d) return { reason: 'Choose an existing witnessed local demand.' };
  if (!visible(s, d.siteId, api)) return { reason: 'Restore a current report from this community before proposing its decision.' };
  if (action === 'life-earth-politics-respond') {
    if (s.earthPolitics.responses.length >= R.responseLimit) return { reason: 'The bounded political response record is full; existing native plans continue.' };
    const q = preferredPlan(s, d, api, p.kind);
    return { d, nativeAction: 'life-human-plan-start', payload: q.payload, reason: q.reason, cost: PLANS[q.kind]?.cost || 0, kind: q.kind };
  }
  if (action === 'life-earth-politics-safeguard') {
    const payload = { actorId: d.actorId, siteId: d.siteId, sourceId: p.sourceId || d.siteId };
    return { d, nativeAction: 'life-human-contract-open', payload, reason: nativeReason(s, 'life-human-contract-open', payload, api), cost: HUMAN.contractCost + HUMAN.firstInspectionCost };
  }
  if (action === 'life-earth-politics-cooperate') {
    const c = currentContract(s, d), payload = { id: c?.id };
    return { d, nativeAction: 'life-human-contract-cooperate', payload, reason: c ? nativeReason(s, 'life-human-contract-cooperate', payload, api) : 'Open and maintain an independently inspected safeguard first.', cost: 0 };
  }
  return { reason: 'Choose a supported political response.' };
}
export function earthPoliticsActionReason(s, action, p = {}, api = {}) {
  if (!s.earthPolitics) return 'Prospective civic deliberation is unavailable.';
  if (s.ending || s.event || s.lifeStory?.pending) return 'Resolve the current moment first.';
  if (typeof api.humanAgendasAction !== 'function') return 'The native funded civic decision is unavailable.';
  return actionSpec(s, action, p, api).reason;
}
function recordResponse(s, d, p, api) {
  if (!p || responseFor(s, p) || s.earthPolitics.responses.length >= R.responseLimit) return null;
  const r = { id: `earth-politics-${++s.earthPolitics.serial}`, demandId: d.id, nativePlanId: p.id, evidenceId: p.evidenceId, kind: p.kind, createdAt: now(s) };
  s.earthPolitics.responses.push(r);
  log(s, 'response', d, `${ROLES[d.role].name} secure ${PLANS[p.kind].name.toLowerCase()} through ${ACTORS[d.actorId].name}. Its ${p.cost} biomass is paid by that existing civic treasury; forces and passengers remain in their native records.`, api);
  return r;
}
export function earthPoliticsAction(s, action, p = {}, api = {}) {
  if (typeof action !== 'string' || !action.startsWith('life-earth-politics-')) return null;
  const why = earthPoliticsActionReason(s, action, p, api); if (why) return bad(why);
  const q = actionSpec(s, action, p, api), result = api.humanAgendasAction(s, q.nativeAction, q.payload);
  if (!result?.ok) return result || bad('The native civic owner did not commit this decision.');
  if (action === 'life-earth-politics-respond') {
    const native = plan(s, result.planId);
    if (!native || native.actorId !== q.d.actorId || native.siteId !== q.d.siteId || native.evidenceId !== q.payload.evidenceId || native.kind !== q.kind || native.cost !== PLANS[q.kind].cost || native.startedAt !== now(s)) throw new Error('Political response requires the exact paid native plan receipt.');
    const r = recordResponse(s, q.d, native, api);
    return { ...result, politicalResponseId: r.id };
  }
  return result;
}
/** Native plans own preparation, maintenance, movement, military supply and all
 * outcomes. A coalition is separate institutions coordinating these real plans,
 * not another army, population or treasury. */
export function earthPoliticsTick(s, _forecast = {}, dt = 0, api = {}) {
  const m = s.earthPolitics; if (!m || s.ending || !finite(dt) || dt <= 0 || now(s) <= m.lastTickAt) return;
  m.lastTickAt = now(s); observe(s, api);
  if ((s.campaign?.act || 1) < 3 || now(s) < m.nextDecisionAt) return;
  m.nextDecisionAt = now(s) + R.decisionInterval;
  for (const actorId of Object.keys(ACTORS)) {
    const demands = m.demands.filter(d => d.actorId === actorId && sourceCurrent(s, d) && !['conditional', 'absent'].includes(demandState(s, d, api).stance))
      .sort((a, b) => Number(!!b.severeEvidenceId) - Number(!!a.severeEvidenceId) || b.lastObservedAt - a.lastObservedAt || Object.keys(ROLES).indexOf(a.role) - Object.keys(ROLES).indexOf(b.role));
    // Adopt only post-baseline native commitments tied to our exact witness.
    for (const d of demands) {
      const p = rows(s.humanAgendas?.plans).find(p => p.actorId === actorId && p.siteId === d.siteId && p.evidenceId === d.evidenceId && p.startedAt >= m.createdAt && serialOf(p.id) > m.humanBaselineSerial && ROLES[d.role].plans.includes(p.kind));
      if (p) recordResponse(s, d, p, api);
    }
    if (s.event || s.lifeStory?.pending || typeof api.humanAgendasAction !== 'function' || m.responses.length >= R.responseLimit) continue;
    for (const d of demands) {
      const q = preferredPlan(s, d, api); if (q.reason) continue;
      const r = api.humanAgendasAction(s, 'life-human-plan-start', q.payload);
      if (r?.ok) {
        const p = plan(s, r.planId);
        if (!p || p.actorId !== d.actorId || p.siteId !== d.siteId || p.evidenceId !== d.evidenceId || p.kind !== q.kind || p.cost !== PLANS[q.kind].cost || p.startedAt !== now(s)) throw new Error('Political coordination requires a committed native plan.');
        recordResponse(s, d, p, api);
      }
      break; // At most one new funded native response per actor per cadence.
    }
  }
}
function responseSource(s, r) {
  const d = s.earthPolitics.demands.find(d => d.id === r.demandId), p = plan(s, r.nativePlanId);
  const archived = rows(s.humanAgendas?.planArchive).find(a => a.evidenceId === r.evidenceId)?.outcomes?.[r.kind];
  return { id: r.id, siteId: d.siteId, actorId: d.actorId, role: d.role, createdAt: r.createdAt, kind: r.kind, nativePlanId: r.nativePlanId,
    paid: p?.cost ?? (archived ? PLANS[r.kind].cost : 0), status: p?.status || (archived ? `archived-${archived}` : 'unavailable'), resultId: p?.resultId || null,
    scope: 'This institution’s witnessed place and separately funded response.', reason: p ? p.reason || '' : archived ? 'The paid outcome remains in the institutional record.' : 'The payment record is retained, but a current progress report is unavailable.' };
}
export function earthPoliticsResponseSources(s) { return rows(s.earthPolitics?.responses).map(r => responseSource(s, r)); }
function actionRows(s, d, api) {
  return [
    ['life-earth-politics-respond', 'Fund the council’s response'],
    ['life-earth-politics-safeguard', 'Open an inspected safeguard'],
    ['life-earth-politics-cooperate', 'Accept earned local cooperation'],
  ].map(([action, label]) => {
    const payload = { id: d.id }, q = actionSpec(s, action, payload, api), cost = q.cost || 0;
    return { action, payload, label, reason: earthPoliticsActionReason(s, action, payload, api), cost,
      currency: action.endsWith('-respond') ? 'civic biomass' : 'biomass',
      costLabel: action.endsWith('-safeguard') ? `${HUMAN.contractCost} biomass from your local body + ${HUMAN.firstInspectionCost} from the civic treasury` : cost ? `${cost} biomass from the civic treasury` : 'No additional setup payment',
      confirmation: cost ? action.endsWith('-safeguard') ? `Spend ${HUMAN.contractCost} from the named local body and ${HUMAN.firstInspectionCost} from this civic treasury on the native safeguard? Inspection and restraint must still be earned.` : `Fund this ordinary response with ${cost} biomass from the institution’s existing treasury? Its actual routes, people and forces remain subject to native requirements.` : null };
  });
}
export function earthPoliticsView(s, api = {}) {
  const m = s.earthPolitics, visibleDemand = rows(m?.demands).filter(d => visible(s, d.siteId, api));
  const sites = [...new Set(visibleDemand.map(d => d.siteId))].map(siteId => {
    const constituencies = visibleDemand.filter(d => d.siteId === siteId).map(d => ({ id: d.id, actorId: d.actorId, actorName: ACTORS[d.actorId].name, role: d.role,
      name: ROLES[d.role].name, priority: ROLES[d.role].priority, demand: ROLES[d.role].demand, ...demandState(s, d, api),
      stanceLabel: STANCES[demandState(s, d, api).stance], witnessedAt: d.lastObservedAt, evidenceId: d.evidenceId, severeMemory: !!d.severeEvidenceId, actions: actionRows(s, d, api) }));
    return { siteId, siteName: at(s, siteId).name || siteId, divided: new Set(constituencies.map(d => d.stance)).size > 1 || new Set(constituencies.map(d => d.role)).size > 1, industryMultiplier: earthPoliticsEffects(s, siteId, api).industryMultiplier, constituencies };
  });
  const responses = earthPoliticsResponseSources(s).filter(r => visible(s, r.siteId, api)).map(r => ({ ...r, siteName: at(s, r.siteId).name || r.siteId, actorName: ACTORS[r.actorId].name, name: PLANS[r.kind].name, cost: r.paid, startedAt: r.createdAt }));
  const coalitions = sites.map(t => {
    const members = responses.filter(r => r.siteId === t.siteId && ['preparing', 'ready', 'committed'].includes(r.status)), actors = [...new Set(members.map(r => r.actorId))];
    return { siteId: t.siteId, siteName: t.siteName, name: 'Independent civic response coalition', actors, responseIds: members.map(r => r.id), status: actors.length >= 2 ? 'coordinating' : 'separate local response' };
  }).filter(c => c.actors.length >= 2);
  return { visible: !!m && ((s.campaign?.act || 1) >= 3 || sites.length > 0), recordingStartedAt: m?.createdAt ?? null,
    summary: 'Human communities disagree about what can be risked. Every response uses existing civic money, workers, routes and forces; a limited agreement never erases a witnessed loss.',
    sites, responses, coalitions, history: structuredClone(rows(m?.history).filter(h => visible(s, h.siteId, api))) };
}
/** Source owners restore before this module. These records reference their
 * exact witnessed conduct and paid plans; no copied balance can authorize work. */
export function restoreEarthPolitics(raw, s) {
  if (raw === undefined) return createEarthPolitics(s);
  const fail = () => { throw new Error('The witnessed human political response record is malformed.'); };
  const shape = (x, keys) => { if (!x || typeof x !== 'object' || Array.isArray(x) || Object.keys(x).sort().join(' ') !== keys.split(' ').sort().join(' ')) fail(); };
  const list = (x, limit) => { if (!Array.isArray(x) || x.length > limit) fail(); };
  const time = x => { if (!finite(x, now(s))) fail(); };
  const integer = (x, limit = 1e9) => { if (!Number.isSafeInteger(x) || !finite(x, limit)) fail(); };
  shape(raw, 'version createdAt lastTickAt nextDecisionAt serial operationBaselineSerial humanBaselineSerial seen demands responses history');
  if (raw.version !== R.version) fail(); time(raw.createdAt); time(raw.lastTickAt);
  if (raw.lastTickAt < raw.createdAt || !finite(raw.nextDecisionAt, raw.lastTickAt + R.decisionInterval) || raw.nextDecisionAt < raw.createdAt) fail();
  integer(raw.serial, R.demandLimit + R.responseLimit); integer(raw.operationBaselineSerial, s.forces?.serial || 0); integer(raw.humanBaselineSerial, s.humanAgendas?.serial || 0);
  if (!raw.seen || typeof raw.seen !== 'object' || Array.isArray(raw.seen) || Object.keys(raw.seen).length > R.evidenceLimit) fail();
  for (const [id, count] of Object.entries(raw.seen)) { const e = evidence(s, id); integer(count); if (!e || count < 1 || count > observations(e)) fail(); }
  list(raw.demands, R.demandLimit); list(raw.responses, R.responseLimit); list(raw.history, R.historyLimit);
  const ids = new Set(), demandKeys = new Set(), planIds = new Set();
  const identity = id => { const serial = Number(typeof id === 'string' && id.match(/^earth-politics-([1-9]\d*)$/)?.[1]); if (!serial || serial > raw.serial || ids.has(id)) fail(); ids.add(id); };
  for (const d of raw.demands) {
    shape(d, 'id role actorId siteId witnessId firstEvidenceId evidenceId firstObservedAt lastObservedAt observation severeEvidenceId'); identity(d.id);
    if (!Object.hasOwn(ROLES, d.role) || !Object.hasOwn(ACTORS, d.actorId) || !s.campaign?.factions?.[d.actorId] || !at(s, d.siteId) || !at(s, d.witnessId)) fail();
    const key = `${d.actorId}:${d.siteId}:${d.role}`; if (demandKeys.has(key)) fail(); demandKeys.add(key);
    time(d.firstObservedAt); time(d.lastObservedAt); integer(d.observation);
    if (d.firstObservedAt < raw.createdAt || d.lastObservedAt < d.firstObservedAt || d.lastObservedAt > raw.lastTickAt || d.observation < 1) fail();
    const first = evidence(s, d.firstEvidenceId), e = evidence(s, d.evidenceId);
    for (const source of [first, e]) if (!source || source.actorId !== d.actorId || source.siteId !== d.siteId || !ROLES[d.role].kinds.includes(source.kind) || !raw.seen[source.id]) fail();
    if (d.firstObservedAt < first.observedAt || d.firstObservedAt > observedAt(first) || d.lastObservedAt < e.observedAt || d.lastObservedAt > observedAt(e) || d.observation > raw.seen[e.id] || d.observation > observations(e)) fail();
    // A historical witness may have subsequently moved or been lost; never
    // require its present population/ownership to manufacture past continuity.
    if (d.witnessId !== e.witnessId && d.witnessId !== e.series?.lastWitnessId) fail();
    if (d.role === 'farmers' && !FARMS.includes(d.witnessId) || d.role === 'ports' && !PORTS.includes(d.witnessId)) fail();
    if ((severe(first) || severe(e)) && d.severeEvidenceId === null) fail();
    if (d.severeEvidenceId !== null) {
      const loss = evidence(s, d.severeEvidenceId);
      if (!loss || !severe(loss) || loss.actorId !== d.actorId || loss.siteId !== d.siteId || !ROLES[d.role].kinds.includes(loss.kind) || !raw.seen[loss.id]) fail();
    }
  }
  for (const r of raw.responses) {
    shape(r, 'id demandId nativePlanId evidenceId kind createdAt'); identity(r.id); time(r.createdAt);
    const d = raw.demands.find(d => d.id === r.demandId), e = evidence(s, r.evidenceId), p = plan(s, r.nativePlanId);
    if (serialOf(r.nativePlanId) <= raw.humanBaselineSerial || !d || !e || e.actorId !== d.actorId || e.siteId !== d.siteId || !ROLES[d.role].plans.includes(r.kind) || !ROLES[d.role].kinds.includes(e.kind) || !raw.seen[e.id] || r.createdAt < Math.max(raw.createdAt, d.firstObservedAt) || planIds.has(r.nativePlanId)) fail();
    planIds.add(r.nativePlanId);
    if (p) {
      if (p.actorId !== d.actorId || p.siteId !== d.siteId || p.kind !== r.kind || p.evidenceId !== r.evidenceId || p.cost !== PLANS[r.kind].cost || p.startedAt < raw.createdAt || p.startedAt > r.createdAt) fail();
    } else {
      const archived = rows(s.humanAgendas?.planArchive).find(a => a.evidenceId === r.evidenceId)?.outcomes?.[r.kind];
      const nativeSerial = Number(typeof r.nativePlanId === 'string' && r.nativePlanId.match(/^human-([1-9]\d*)$/)?.[1]);
      if (!['completed', 'interrupted'].includes(archived) || !nativeSerial || nativeSerial > s.humanAgendas.serial) fail();
    }
  }
  if (ids.size !== raw.serial) fail();
  for (const h of raw.history) {
    shape(h, 'at kind siteId actorId text'); time(h.at);
    if (h.at < raw.createdAt || h.kind !== 'response' || !at(s, h.siteId) || !Object.hasOwn(ACTORS, h.actorId) || typeof h.text !== 'string' || h.text.length > 800 || !raw.responses.some(r => r.createdAt === h.at && raw.demands.some(d => d.id === r.demandId && d.siteId === h.siteId && d.actorId === h.actorId))) fail();
  }
  return structuredClone(raw);
}
export function validateEarthPolitics(raw, s) { restoreEarthPolitics(raw, s); return true; }
export const normalizeEarthPolitics = restoreEarthPolitics;
