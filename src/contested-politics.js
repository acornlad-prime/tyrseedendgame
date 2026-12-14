import { HUMAN_AGENDA_ACTORS as ACTORS, HUMAN_AGENDA_PLANS as PLANS, HUMAN_AGENDA_RULES as HUMAN } from './human-agendas-content.js';
import { INSTITUTION_PROJECTS, institutionProjectTerms } from './institutions.js';
import { humanAgendaAccess, humanAgendaPlanTerms } from './human-agendas.js';
import { marineRequiresPassage } from './hunger-marine.js';
import { CONTESTED_POLITICS_RULES as R, CONTESTED_DOCTRINES as DOCTRINES, CONTESTED_LEADERS as LEADERS, CONTESTED_REVIEWS as REVIEWS } from './contested-politics-content.js';
export { CONTESTED_POLITICS_RULES, CONTESTED_DOCTRINES } from './contested-politics-content.js';
const EPS = 1e-7, kinds = ['inspect', 'alternative', 'evacuate', 'protect'];
const rows = x => Array.isArray(x) ? x : [];
const now = s => s.elapsed || 0;
const at = (s, id) => rows(s.sites).find(t => t.id === (id?.id || id));
const bank = (s, id) => s.campaign?.factions?.[id];
const evidence = (s, id) => rows(s.humanAgendas?.evidence).find(e => e.id === id);
const plan = (s, id) => rows(s.humanAgendas?.plans).find(p => p.id === id);
const asset = (s, id) => rows(s.institutions?.projects).find(p => p.id === id);
const observedAt = e => e.series?.lastObservedAt ?? e.observedAt;
const observations = e => e.series?.observations ?? 1;
const witnessId = e => e.series?.lastWitnessId || e.witnessId;
const harmful = e => ['devouring', 'death', 'custody', 'ecological', 'military-threat'].includes(e?.kind);
const cooperative = e => ['support-kept', 'working-cooperation'].includes(e?.kind);
const witnessedConduct = e => harmful(e) || cooperative(e);
const severe = e => ['devouring', 'death', 'custody', 'support-broken', 'support-withdrawn'].includes(e?.kind);
const finite = (n, max = 1e12) => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= max;
const occupation = (s, id) => rows(s.forces?.occupations).find(o => o.siteId === id && o.actorId === 'player');
const civicOwner = (s, t) => occupation(s, t?.id)?.previousOwner || t?.owner;
const visible = (s, id, api) => !!at(s, id)?.discovered && typeof api.nativeTargetVisible === 'function' && api.nativeTargetVisible(s, id) === true;
const active = p => ['preparing', 'ready', 'committed'].includes(p?.status);
const liveAsset = p => ['building', 'active', 'suspended'].includes(p?.status);
const nativeSerial = id => Number(typeof id === 'string' && id.match(/^human-([1-9]\d*)$/)?.[1]) || 0;
const good = (message = '', extra = {}) => ({ ok: true, message, ...extra });
const bad = message => ({ ok: false, message });
const officeFor = (s, actorId, siteId) => rows(s.contestedPolitics?.offices).find(o => o.actorId === actorId && o.siteId === siteId);
const latestInitiatives = s => rows(s.contestedPolitics?.initiatives).filter((i, index, all) => !all.slice(index + 1).some(q => q.actorId === i.actorId && q.siteId === i.siteId));
const institutionDef = actorId => INSTITUTION_PROJECTS.find(d => d.id === ACTORS[actorId]?.alternative);
const ownOffice = (s, o) => !!at(s, o?.siteId)?.population && civicOwner(s, at(s, o?.siteId)) === o.actorId;
function nextId(s) { return `contested-politics-${++s.contestedPolitics.serial}`; }
function log(s, ref, kind, text, api) {
  s.contestedPolitics.history.push({ id: ref.id, siteId: ref.siteId, at: now(s), kind, text });
  s.contestedPolitics.history = s.contestedPolitics.history.slice(-R.history);
  if (visible(s, ref.siteId, api)) api.note?.(s, text, 'story');
}
function regime(s, o) {
  if (occupation(s, o.siteId) || at(s, o.siteId)?.administration === 'rule') return 'dominion';
  const charter = rows(s.civicPowers?.charters).find(c => c.siteId === o.siteId && c.status === 'active');
  if (charter) return charter.government;
  return s.campaign?.policies?.mind === 'commonwealth' ? 'commonwealth' : 'partnership';
}
function leader(o) { return LEADERS[o.actorId][o.turnoverCount % LEADERS[o.actorId].length]; }
export function createContestedPolitics(s = {}) {
  return { version: R.version, createdAt: now(s), lastTickAt: now(s), nextDecisionAt: now(s) + R.decisionInterval, serial: 0,
    humanBaselineSerial: s.humanAgendas?.serial || 0,
    seen: Object.fromEntries(rows(s.humanAgendas?.evidence).map(e => [e.id, observations(e)])),
    offices: [], initiatives: [], events: [], history: [] };
}
export function ensureContestedPolitics(s) { return s.contestedPolitics ||= createContestedPolitics(s); }
function preferredDoctrine(e) { return cooperative(e) ? 'joint-rescue' : e.kind === 'custody' ? 'dispersion' : e.kind === 'military-threat' ? 'containment' : e.kind === 'ecological' ? 'independent' : 'evacuation'; }
function observe(s, api) {
  const m = s.contestedPolitics;
  for (const e of rows(s.humanAgendas?.evidence)) {
    const count = observations(e); if (count <= (m.seen[e.id] || 0)) continue;
    m.seen[e.id] = count;
    if (observedAt(e) < m.createdAt || !ACTORS[e.actorId] || !bank(s, e.actorId) || !witnessedConduct(e)) continue;
    let o = officeFor(s, e.actorId, e.siteId);
    if (!o && m.offices.length < R.offices) {
      o = { id: nextId(s), actorId: e.actorId, siteId: e.siteId, witnessId: witnessId(e), createdAt: now(s), founderEvidenceId: e.id,
        termStartedAt: now(s), turnoverCount: 0, mandate: 'local-protection', lastEventId: null, acknowledgedAt: now(s) };
      m.offices.push(o);
      log(s, o, 'delegation', `${ACTORS[e.actorId].name} names ${leader(o)} as a local contact ${cooperative(e) ? 'for the working partnership' : 'for the witnessed danger'}. The surrounding governments and communities keep their own authority.`, api);
    }
    if (!o || m.initiatives.length >= R.initiatives || m.initiatives.some(i => i.evidenceId === e.id) || latestInitiatives(s).some(i => i.actorId === e.actorId && i.siteId === e.siteId && !['deployed', 'interrupted'].includes(stage(s, i).name) && !(harmful(e) && cooperative(evidence(s, i.evidenceId))))) continue;
    const i = { id: nextId(s), actorId: e.actorId, siteId: e.siteId, witnessId: witnessId(e), evidenceId: e.id, createdAt: now(s), doctrine: preferredDoctrine(e), paused: false,
      receipts: { inspect: null, alternative: null, evacuate: null, protect: null }, demonstration: null, revisions: [] };
    m.initiatives.push(i);
    log(s, i, 'proposal', `${ACTORS[e.actorId].name} proposes ${DOCTRINES[i.doctrine].name.toLowerCase()} ${cooperative(e) ? 'after inspectors confirm the promised care is working' : 'after its own dated witness report'}. Investigation, demonstration and deployment still need funding.`, api);
  }
}
function nativeEvidence(s, i) { const e = evidence(s, i.evidenceId); return e && e.actorId === i.actorId && e.siteId === i.siteId && witnessedConduct(e) ? e : null; }
function localSource(s, i) {
  const t = at(s, i.witnessId);
  return !!t && t.population > 0 && t.industry > 0 && t.owner === i.actorId && t.administration !== 'rule' && !occupation(s, t.id) && (t.act || 1) <= (s.campaign?.act || 1);
}
function neighboringCivicSource(s, i, siteId) {
  const source = at(s, i.witnessId), target = at(s, siteId);
  return !!source && !!target && source.id !== target.id && rows(source.neighbors).includes(target.id) && rows(target.neighbors).includes(source.id) && !marineRequiresPassage(source, target);
}
function dispersionDestination(s, i) {
  return rows(s.sites).filter(t => neighboringCivicSource(s, i, t.id) && localSource(s, { ...i, witnessId: t.id }) && (!t.owned || t.health >= .75))
    .sort((a, b) => a.population - b.population || a.id.localeCompare(b.id))[0] || null;
}
function demonstrationSite(s, i) {
  return plan(s, i.receipts.alternative)?.sourceId || (i.doctrine === 'dispersion' ? dispersionDestination(s, i)?.id : i.witnessId) || null;
}
function validPlanSource(s, i, p) {
  return p.sourceId === i.witnessId || ['alternative', 'protect'].includes(p.kind) && neighboringCivicSource(s, i, p.sourceId);
}
// A trial belongs to the asset that was actually inspected. A later paid plan
// can rebuild the same service after retirement, but cannot inherit that trial
// or make its different native owner replace the historical observation.
function demonstrationPlanMatches(s, i, d, p, alternative) {
  if (!p) return false;
  if (!alternative) return true;
  if (p.siteId !== alternative.sourceId) return false;
  if (!alternative.resultId || alternative.resultId === p.id) return true;
  const replacement = asset(s, alternative.resultId);
  return ['abandoned', 'disrupted'].includes(p.status) && p.endedAt !== null && p.endedAt >= d.startedAt &&
    replacement?.actorId === i.actorId && replacement.siteId === p.siteId && replacement.kind === p.kind && !replacement.joint &&
    replacement.paid?.institution === institutionProjectTerms(replacement)?.cost && replacement.paid.player === 0 &&
    replacement.startedAt >= alternative.startedAt && replacement.startedAt >= p.endedAt && replacement.startedAt > d.startedAt && replacement.startedAt <= now(s);
}
function demonstrationState(s, i) {
  const d = i.demonstration, p = asset(s, d?.projectId);
  if (!d || !p) return { earned: false, current: false, seconds: 0, reason: 'Keep an independently owned civic asset running through an inspected trial.' };
  const def = institutionProjectTerms(p), seconds = Math.min(Math.max(0, now(s) - d.startedAt), Math.max(0, (p.uptime || 0) - d.baselineUptime)), paid = Math.max(0, (p.upkeepPaid || 0) - d.baselineUpkeep);
  const earned = seconds + EPS >= R.demonstrationSeconds && paid + EPS >= def.upkeep * R.demonstrationSeconds;
  const current = p.status === 'active' && !(p.arrears > 0) && localSource(s, { ...i, witnessId: p.siteId });
  return { earned, current, seconds: Math.min(R.demonstrationSeconds, seconds), reason: !current ? 'Restore the independent asset and its local civic authority.' : earned ? '' : 'Keep the service running and its upkeep paid through thirty seconds of inspection.' };
}
function deploymentKind(s, i) { return i.doctrine === 'joint-rescue' && cooperative(evidence(s, i.evidenceId)) ? 'protect' : DOCTRINES[i.doctrine].deployment; }
function stage(s, i) {
  if (!localSource(s, i)) return { name: 'disrupted', kind: null, reason: 'The workshop behind this plan is unavailable. Restore its industry and independent council before commissioning more work.' };
  if (i.paused) return { name: 'paused', kind: null, reason: 'New commitments are paused. Crews finish paid work and keep existing services running.' };
  const investigation = plan(s, i.receipts.inspect);
  if (!investigation) return { name: 'investigation', kind: 'inspect', reason: '' };
  if (investigation.status !== 'completed') return { name: investigation.status === 'interrupted' ? 'interrupted' : 'investigating', kind: null, reason: investigation.reason || 'The paid local investigation must finish.' };
  const d = demonstrationState(s, i), trial = plan(s, i.receipts.alternative);
  if (!i.demonstration) {
    if (!trial && i.doctrine === 'dispersion' && !dispersionDestination(s, i)) return { name: 'awaiting a receiving district', kind: null, reason: 'Dispersion needs a separate neighboring civic home with functioning industry, shelter and a reciprocal land route.' };
    if (trial) return { name: trial.status === 'interrupted' ? 'interrupted' : 'demonstrating', kind: null, reason: trial.reason || 'The council must finish building its separately funded asset.' };
    return { name: 'demonstration', kind: 'alternative', reason: '' };
  }
  if (!liveAsset(asset(s, i.demonstration.projectId))) return { name: 'interrupted', kind: null, reason: 'The inspected asset has ended. A replacement keeps its own paid construction and needs a new inspected trial.' };
  if (!d.earned || !d.current) return { name: 'demonstrating', kind: null, reason: d.reason };
  const kind = deploymentKind(s, i);
  if (!kind) return { name: 'deployed', kind: null, reason: '' };
  const p = plan(s, i.receipts[kind]);
  if (!p) return { name: 'deployment', kind, reason: '' };
  return { name: p.status === 'completed' ? 'deployed' : p.status === 'interrupted' ? 'interrupted' : 'deploying', kind: null, reason: p.reason || '' };
}
function cooperationReason(s, i, api) {
  return i.doctrine !== 'joint-rescue' || api.humanAgendaAccess?.(s, i.actorId, i.siteId, 'local-works') ? '' : 'Joint rescue requires this institution’s current paid, independently inspected local cooperation agreement.';
}
function fundedPayload(s, i, kind) {
  const sourceId = kind === 'alternative' ? demonstrationSite(s, i) : kind === 'protect' ? asset(s, i.demonstration?.projectId)?.siteId || i.witnessId : i.witnessId;
  const targetId = kind === 'evacuate' && i.doctrine === 'dispersion' ? asset(s, i.demonstration?.projectId)?.siteId : undefined;
  return { actorId: i.actorId, siteId: i.siteId, sourceId, evidenceId: i.evidenceId, kind, ...(targetId ? { targetId } : {}) };
}
function fundingReason(s, i, api) {
  const q = stage(s, i); if (!q.kind) return q.reason || 'This funded stage is already committed or complete.';
  const cooperative = q.name === 'deployment' && cooperationReason(s, i, api); if (cooperative) return cooperative;
  return typeof api.humanAgendasActionReason === 'function' && typeof api.humanAgendasAction === 'function'
    ? api.humanAgendasActionReason(s, 'life-human-plan-start', fundedPayload(s, i, q.kind)) : 'The civic office cannot accept this funding proposal right now.';
}
function attachReceipt(s, i, p, api) {
  if (p?.kind === 'alternative' && i.doctrine === 'dispersion' && p.sourceId === i.witnessId) return false;
  if (!p || !kinds.includes(p.kind) || i.receipts[p.kind] || p.actorId !== i.actorId || p.siteId !== i.siteId || p.evidenceId !== i.evidenceId || !validPlanSource(s, i, p) || p.startedAt < i.createdAt || nativeSerial(p.id) <= s.contestedPolitics.humanBaselineSerial || p.cost !== humanAgendaPlanTerms(p)?.cost) return false;
  if (p.kind === 'alternative' && i.demonstration && !demonstrationPlanMatches(s, i, i.demonstration, asset(s, i.demonstration.projectId), p)) return false;
  i.receipts[p.kind] = p.id;
  log(s, i, 'funding', `${ACTORS[i.actorId].name} records ${p.cost} civic biomass paid for ${PLANS[p.kind].name.toLowerCase()}. Further infrastructure and deployment keep their ordinary separate costs.`, api);
  return true;
}
function synchronize(s, i, api) {
  for (const p of rows(s.humanAgendas?.plans)) attachReceipt(s, i, p, api);
  if (i.demonstration || plan(s, i.receipts.inspect)?.status !== 'completed') return;
  const p = asset(s, plan(s, i.receipts.alternative)?.resultId) || rows(s.institutions?.projects).find(p => p.actorId === i.actorId && p.siteId === demonstrationSite(s, i) && p.kind === ACTORS[i.actorId].alternative && !p.joint && ['building', 'active', 'suspended'].includes(p.status) && p.paid?.institution > 0);
  if (!p || !liveAsset(p) || p.startedAt > now(s) || p.kind !== ACTORS[i.actorId].alternative || p.joint || p.actorId !== i.actorId || p.siteId !== demonstrationSite(s, i) || !(p.paid?.institution > 0)) return;
  i.demonstration = { projectId: p.id, startedAt: now(s), baselineUptime: p.uptime || 0, baselineUpkeep: p.upkeepPaid || 0 };
  log(s, i, 'demonstration', `Local inspectors begin a fresh operating trial of ${institutionDef(i.actorId).name.toLowerCase()}. They will watch the pumps, the upkeep payments and the right to refuse unsafe work.`, api);
}
/** Preference narrows the existing human planning owner. It cannot pay, reveal
 * targets, mint formations or replace the existing plan's requirements. */
export function contestedPoliticsPlanPreference(s, actorId) {
  const candidates = latestInitiatives(s).filter(i => i.actorId === actorId && !i.paused).sort((a, b) => b.createdAt - a.createdAt);
  const i = candidates.find(i => localSource(s, i)) || candidates[0];
  if (!i) return null;
  const q = stage(s, i);
  const cooperative = i.doctrine !== 'joint-rescue' || q.name !== 'deployment' || !!humanAgendaAccess(s, actorId, i.siteId, 'local-works');
  const payload = fundedPayload(s, i, q.kind);
  return { evidenceId: i.evidenceId, siteId: i.siteId, sourceId: payload.sourceId, ...(payload.targetId ? { targetId: payload.targetId } : {}), kinds: q.kind && cooperative ? [q.kind] : [] };
}
/** Paid capacity changes the military request, not combat statistics.
 * The force owner still supplies/recruits/charges every formation and route. */
export function contestedPoliticsStrategy(s, actorId, base, api = {}) {
  if (!base || s.ending) return base;
  const i = latestInitiatives(s).find(i => i.actorId === actorId && !i.paused && ['containment', 'independent', 'joint-rescue'].includes(i.doctrine) && plan(s, i.receipts.inspect)?.status === 'completed' && demonstrationState(s, i).earned && demonstrationState(s, i).current && !cooperationReason(s, i, api));
  if (!i || !nativeEvidence(s, i) || !localSource(s, i) || !rows(bank(s, actorId)?.knownSites).includes(i.siteId)) return base;
  const refugeId = asset(s, i.demonstration.projectId).siteId;
  if (base.kind === 'defend' && base.targetId !== refugeId) return base;
  return { ...base, sourceId: refugeId, targetId: refugeId, kind: 'defend', formId: 'warden', desiredGroups: ACTORS[actorId].groups, support: ACTORS[actorId].support, withdrawAt: ACTORS[actorId].withdrawAt };
}
function futureHarms(s, o) {
  const used = new Set([o.founderEvidenceId, ...rows(s.contestedPolitics.events).filter(r => r.officeId === o.id).flatMap(r => r.proof.evidenceIds)]);
  return rows(s.humanAgendas?.evidence).filter(e => e.actorId === o.actorId && e.siteId === o.siteId && severe(e) && observedAt(e) >= o.termStartedAt && !used.has(e.id) && (s.contestedPolitics.seen[e.id] || 0) > 0);
}
function reviewProof(s, o, type) {
  const es = futureHarms(s, o), occupationRow = occupation(s, o.siteId);
  if (type === 'appointment') return occupationRow && es.length ? { evidenceIds: [es.at(-1).id], nativeIds: [], occupationAt: occupationRow.establishedAt } : null;
  if (type === 'emergency') {
    const c = rows(s.civicPowers?.charters).find(c => c.siteId === o.siteId && c.status === 'active' && c.authority?.civicId === o.actorId);
    const e = rows(s.civicPowers?.emergencies).find(e => e.charterId === c?.id && e.startedAt >= o.termStartedAt && e.paid > 0 && ['active', 'used'].includes(e.status) && !s.contestedPolitics.events.some(r => r.proof.nativeIds.includes(e.id)));
    return e ? { evidenceIds: [], nativeIds: [e.id], occupationAt: null } : null;
  }
  if (type === 'coalition') {
    if (!['commonwealth', 'partnership'].includes(regime(s, o))) return null;
    const plans = rows(s.humanAgendas?.plans).filter(p => p.siteId === o.siteId && p.startedAt >= o.termStartedAt && p.cost === humanAgendaPlanTerms(p)?.cost && p.status !== 'interrupted');
    const own = plans.find(p => p.actorId === o.actorId), other = plans.find(p => p.actorId !== o.actorId && ACTORS[p.actorId]);
    return own && other && !s.contestedPolitics.events.some(r => r.proof.nativeIds.includes(own.id)) ? { evidenceIds: [], nativeIds: [own.id, other.id], occupationAt: null } : null;
  }
  if (occupationRow || at(s, o.siteId)?.administration === 'rule') return null;
  if (type === 'election') return ['cities', 'renewal'].includes(o.actorId) && es.length ? { evidenceIds: [es.at(-1).id], nativeIds: [], occupationAt: null } : null;
  if (type === 'confidence') return es.length >= 2 ? { evidenceIds: es.slice(-2).map(e => e.id), nativeIds: [], occupationAt: null } : null;
  return null;
}
const reviewDoctrine = (s, type, i) => type === 'election' && cooperative(evidence(s, i?.evidenceId)) ? 'independent' : ({ election: 'evacuation', confidence: 'independent', coalition: 'joint-rescue', emergency: 'containment', appointment: 'containment' })[type];
function reviewReason(s, o, type, api) {
  if (!REVIEWS[type]) return 'Choose a council proceeding.';
  if (!ownOffice(s, o)) return 'The local office no longer represents a surviving community at this place.';
  if (s.contestedPolitics.events.length >= R.events) return 'This delegation has exhausted its available reviews. Its current office and agreements continue.';
  const mandate = latestInitiatives(s).find(i => i.actorId === o.actorId && i.siteId === o.siteId);
  if (mandate && mandate.doctrine !== reviewDoctrine(s, type, mandate) && mandate.revisions.length >= R.revisions) return 'The delegation has exhausted this mandate’s available revisions.';
  if (!reviewProof(s, o, type)) return 'The council needs a new documented failure, separately funded partners, or an emergency session before opening this proceeding.';
  if (type === 'appointment') {
    const t = at(s, o.siteId);
    if (!t.owned || t.ruined || !(t.health > 0) || api.authorityReason?.(s, t)) return 'A current supplied occupying authority must authorize this appointment.';
    if (!rows(s.forces?.groups).some(g => g.actorId === 'player' && g.location?.kind === 'site' && g.location.siteId === o.siteId && g.readiness >= .75 && g.biomass > 0 && rows(g.capital).length)) return 'The appointment needs a ready garrison at the occupied place.';
    return t.biomass + EPS < R.appointmentCost ? `Keep ${R.appointmentCost} biomass in this local occupied body for the replacement administration.` : '';
  }
  if (occupation(s, o.siteId)) return 'An occupying appointment cannot stand in for an independent civic decision.';
  return bank(s, o.actorId)?.biomass + EPS < R.reviewCost ? `The existing civic treasury needs ${R.reviewCost} biomass to conduct this proceeding.` : '';
}
function getInitiative(s, p) { return rows(s.contestedPolitics?.initiatives).find(i => i.id === p.id); }
function getOffice(s, p) { return rows(s.contestedPolitics?.offices).find(o => o.id === p.id); }
function commonReason(s, target, api) {
  if (!s.contestedPolitics) return 'The local delegations have not opened their records yet.';
  if (s.ending) return 'This life has ended; political records are frozen.';
  if (s.event || s.lifeStory?.pending) return 'Resolve the current moment first.';
  if ((s.campaign?.act || 1) < 3) return 'Enter the wider world before making this local political proposal.';
  if (!target || !visible(s, target.siteId, api)) return 'Restore a current report from this named community before making a decision.';
  return '';
}
function nativeAction(s, action, p, api) {
  if (typeof api.humanAgendasAction !== 'function') return bad('The civic office cannot accept this proposal right now.');
  return api.humanAgendasAction(s, action, p);
}
export function contestedPoliticsActionReason(s, action, p = {}, api = {}) {
  const officeAction = ['contested-politics-review', 'contested-politics-acknowledge'].includes(action), target = officeAction ? getOffice(s, p) : getInitiative(s, p);
  const common = commonReason(s, target, api); if (common) return common;
  if (officeAction) {
    if (action === 'contested-politics-review') return reviewReason(s, target, p.kind, api);
    if (target.acknowledgedAt !== null) return 'This delegation’s current mandate has already been acknowledged.';
    if (regime(s, target) === 'dominion') return 'An appointee cannot give the occupied population’s consent. Restore independent civic authority and earn the existing local safeguards.';
    return ownOffice(s, target) ? '' : 'A surviving local civic community must still stand behind the delegate.';
  }
  if (!latestInitiatives(s).includes(target)) return 'This older doctrine is retained as history. Address the latest witnessed mandate for this community.';
  if (action === 'contested-politics-fund') return fundingReason(s, target, api);
  if (action === 'contested-politics-select') {
    if (!DOCTRINES[p.doctrine]) return 'Choose one of the civic proposals.';
    if (cooperative(evidence(s, target.evidenceId)) && ['evacuation', 'dispersion'].includes(p.doctrine)) return 'A working partnership can prepare refuge and rescue crews. Moving households requires a separately witnessed danger.';
    if (p.doctrine === target.doctrine) return 'That doctrine is already the current mandate.';
    if (target.revisions.length >= R.revisions) return 'The delegation will not reopen this mandate again.';
    if (!localSource(s, target)) return 'The original local civic preparation source must still function independently.';
    if (kinds.some(k => active(plan(s, target.receipts[k])))) return 'Allow already paid existing preparation to finish before changing the next commitment.';
    if (p.doctrine === 'dispersion' && (plan(s, target.receipts.alternative)?.sourceId === target.witnessId || asset(s, target.demonstration?.projectId)?.siteId === target.witnessId)) return 'This plan has already committed its refuge at the source. Finish that response before proposing a separately prepared receiving district.';
    if (p.doctrine === 'joint-rescue') return cooperationReason(s, { ...target, doctrine: p.doctrine }, api);
    return '';
  }
  if (action === 'contested-politics-pause') return target.paused ? 'New funding is already paused.' : '';
  if (action === 'contested-politics-resume') return target.paused ? '' : 'This doctrine is already considering new funding.';
  if (action === 'contested-politics-safeguard') return api.humanAgendasActionReason?.(s, 'life-human-contract-open', { actorId: target.actorId, siteId: target.siteId, sourceId: p.sourceId || target.siteId }) ?? 'The existing inspected safeguard is unavailable.';
  if (action === 'contested-politics-cooperate') {
    const c = rows(s.humanAgendas?.contracts).find(c => c.actorId === target.actorId && c.siteId === target.siteId && ['probation', 'cooperating'].includes(c.status));
    return c ? api.humanAgendasActionReason?.(s, 'life-human-contract-cooperate', { id: c.id }) ?? 'The existing cooperation gateway is unavailable.' : 'Open and maintain an independently inspected local safeguard first.';
  }
  return 'Choose a supported political action.';
}
export function contestedPoliticsAction(s, action, p = {}, api = {}) {
  if (typeof action !== 'string' || !action.startsWith('contested-politics-')) return null;
  const why = contestedPoliticsActionReason(s, action, p, api); if (why) return bad(why);
  if (['contested-politics-review', 'contested-politics-fund', 'contested-politics-safeguard'].includes(action) && p.confirm !== true) return bad('Confirm the shown payment and its continuing obligations.');
  const i = getInitiative(s, p), o = getOffice(s, p);
  if (action === 'contested-politics-fund') {
    const kind = stage(s, i).kind, result = nativeAction(s, 'life-human-plan-start', fundedPayload(s, i, kind), api);
    if (!result?.ok) return result || bad('The existing civic owner did not accept this commitment.');
    const receipt = plan(s, result.planId);
    if (!receipt || receipt.startedAt !== now(s) || !attachReceipt(s, i, receipt, api)) throw new Error('Adaptive doctrine requires its exact paid existing plan receipt.');
    return { ...result, doctrineId: i.id };
  }
  if (action === 'contested-politics-select') {
    i.revisions.push({ at: now(s), from: i.doctrine, to: p.doctrine }); i.doctrine = p.doctrine;
    log(s, i, 'revision', `The local mandate now prioritizes ${DOCTRINES[i.doctrine].name.toLowerCase()}. Existing paid assets, undertakings and adverse evidence remain.`, api); return good();
  }
  if (action === 'contested-politics-pause' || action === 'contested-politics-resume') { i.paused = action.endsWith('-pause'); log(s, i, 'revision', i.paused ? 'The office pauses new doctrine commitments. Existing paid plans and obligations continue.' : 'The office resumes considering separately funded doctrine commitments.', api); return good(); }
  if (action === 'contested-politics-safeguard') return nativeAction(s, 'life-human-contract-open', { actorId: i.actorId, siteId: i.siteId, sourceId: p.sourceId || i.siteId }, api);
  if (action === 'contested-politics-cooperate') {
    const c = rows(s.humanAgendas.contracts).find(c => c.actorId === i.actorId && c.siteId === i.siteId && ['probation', 'cooperating'].includes(c.status));
    return nativeAction(s, 'life-human-contract-cooperate', { id: c.id }, api);
  }
  if (action === 'contested-politics-acknowledge') { o.acknowledgedAt = now(s); log(s, o, 'acknowledgment', `${leader(o)} records that the new negotiating mandate has been heard. Existing contracts, inspection requirements, refusal rights and witnessed losses are unchanged.`, api); return good(); }
  if (action === 'contested-politics-review') {
    const proof = reviewProof(s, o, p.kind), cost = p.kind === 'appointment' ? R.appointmentCost : R.reviewCost;
    if (p.kind === 'appointment') { at(s, o.siteId).biomass -= cost; s.stats.spent += cost; occupation(s, o.siteId).resistance = Math.min(100, occupation(s, o.siteId).resistance + 8); }
    else { bank(s, o.actorId).biomass -= cost; bank(s, o.actorId).spent = (bank(s, o.actorId).spent || 0) + cost; }
    const e = { id: nextId(s), officeId: o.id, actorId: o.actorId, siteId: o.siteId, kind: p.kind, at: now(s), predecessor: o.turnoverCount, successor: o.turnoverCount + 1, paid: cost, payer: p.kind === 'appointment' ? 'player' : o.actorId, proof };
    s.contestedPolitics.events.push(e); o.turnoverCount++; o.termStartedAt = now(s); o.mandate = REVIEWS[p.kind].mandate; o.lastEventId = e.id; o.acknowledgedAt = null;
    const mandate = latestInitiatives(s).find(i => i.actorId === o.actorId && i.siteId === o.siteId), doctrine = reviewDoctrine(s, p.kind, mandate);
    if (mandate && mandate.doctrine !== doctrine) { mandate.revisions.push({ at: now(s), from: mandate.doctrine, to: doctrine }); mandate.doctrine = doctrine; }
    log(s, e, 'turnover', `${REVIEWS[p.kind].name}: ${leader(o)} takes the local ${o.mandate.replaceAll('-', ' ')} mandate. ${REVIEWS[p.kind].text} The next funding decision will prioritize ${DOCTRINES[doctrine].name.toLowerCase()}; crews finish work already paid for.`, api);
    return good('The local delegation changes. Public agreements and evidence survive its members.', { eventId: e.id });
  }
  return bad('Choose a supported political action.');
}
export function contestedPoliticsTick(s, _forecast = {}, dt = 0, api = {}) {
  const m = s.contestedPolitics; if (!m || s.ending || !finite(dt) || dt <= 0 || now(s) <= m.lastTickAt) return;
  m.lastTickAt = now(s); observe(s, api);
  for (const i of m.initiatives) synchronize(s, i, api);
  if ((s.campaign?.act || 1) < 3 || now(s) < m.nextDecisionAt || s.event || s.lifeStory?.pending) return;
  m.nextDecisionAt = now(s) + R.decisionInterval;
  const used = new Set();
  for (const i of latestInitiatives(s)) {
    if (used.has(i.actorId) || fundingReason(s, i, api)) continue;
    const kind = stage(s, i).kind, result = nativeAction(s, 'life-human-plan-start', fundedPayload(s, i, kind), api);
    if (result?.ok) { if (!attachReceipt(s, i, plan(s, result.planId), api)) throw new Error('Automatic doctrine funding needs the exact paid existing receipt.'); used.add(i.actorId); }
  }
}
/** A new mandate cannot cancel an existing delivery, protected exit or treaty. */
export function contestedPoliticsCorridorReason(s, fromId, toId, purpose = 'trade') {
  if (fromId && typeof fromId === 'object') { const p = fromId; fromId = p.siteId || p.sourceId; toId = p.targetId; purpose = p.purpose || 'trade'; }
  if (!['trade', 'production', 'new-contract'].includes(purpose)) return '';
  const o = rows(s.contestedPolitics?.offices).find(o => [fromId, toId].includes(o.siteId) && o.acknowledgedAt === null && ownOffice(s, o));
  return o ? `${leader(o)} requires a hearing of the successor’s current mandate before a new commercial commitment. Existing promised deliveries, inspection and protected departure continue.` : '';
}
export function contestedPoliticsDecisionReason(s, action, p = {}, _api = {}) {
  if (action === 'life-human-contract-support') {
    const c = rows(s.humanAgendas?.contracts).find(c => c.id === p.id), o = c && officeFor(s, c.actorId, c.siteId);
    return o?.acknowledgedAt === null ? 'Hear the successor’s current mandate before requesting new discretionary support. The existing safeguard and its duties continue.' : '';
  }
  return '';
}
export const contestedPoliticsPinnedPlanIds = s => [...new Set([...rows(s.contestedPolitics?.initiatives).flatMap(i => Object.values(i.receipts).filter(Boolean)), ...rows(s.contestedPolitics?.events).filter(e => e.kind === 'coalition').flatMap(e => e.proof.nativeIds)])];
export const contestedPoliticsPinnedInstitutionIds = s => [...new Set(rows(s.contestedPolitics?.initiatives).flatMap(i => [i.demonstration?.projectId, plan(s, i.receipts.alternative)?.resultId]).filter(Boolean))];
export function contestedPoliticsSources(s) { return rows(s.contestedPolitics?.initiatives).map(i => ({ id: i.id, actorId: i.actorId, siteId: i.siteId, evidenceId: i.evidenceId, doctrine: i.doctrine, stage: stage(s, i).name, nativePlanIds: Object.values(i.receipts).filter(Boolean), nativeProjectId: i.demonstration?.projectId || null })); }
function actionRow(s, action, payload, label, api, cost = 0, costLabel = '', confirmation = null, duration = 0) {
  const reason = contestedPoliticsActionReason(s, action, payload, api);
  return { action, payload, label, ok: !reason, reason, cost, costLabel: costLabel || (cost ? `${cost} civic biomass` : 'No new payment'), duration, confirmation };
}
export function contestedPoliticsView(s, api = {}) {
  const m = s.contestedPolitics, visibleOffices = rows(m?.offices).filter(o => visible(s, o.siteId, api));
  const sites = [...new Set(visibleOffices.map(o => o.siteId))].map(siteId => {
    const offices = visibleOffices.filter(o => o.siteId === siteId), initiatives = rows(m.initiatives).filter(i => i.siteId === siteId), actions = [], jobs = [];
    const selected = s.selectedSite === siteId, current = true;
    for (const i of initiatives) {
      const q = stage(s, i), baseDef = institutionDef(i.actorId), assetQuote = api.institutionResidentProjectQuote?.(s,i.actorId,baseDef.id,demonstrationSite(s,i)), def = assetQuote ? institutionProjectTerms({kind:baseDef.id,regionalTier:assetQuote.regionalTier}) : baseDef;
      for (const id of Object.values(i.receipts).filter(Boolean)) { const p = plan(s, id); if (p) jobs.push({ id: p.id, name: `${ACTORS[i.actorId].name}: ${PLANS[p.kind].name}`, status: p.status, reason: p.reason, progress: p.progress, duration: p.duration }); }
      if (!selected || !latestInitiatives(s).includes(i)) continue;
      const planQuote = q.kind ? api.humanAgendaPlanQuote?.(s,fundedPayload(s,i,q.kind)) : null, cost = q.kind ? planQuote?.cost ?? PLANS[q.kind].cost : 0;
      actions.push(actionRow(s, 'contested-politics-fund', { id: i.id, confirm: true }, `Fund ${q.name} for ${ACTORS[i.actorId].name}`, api, cost, q.kind === 'alternative' ? `24 civic biomass for planning; ${def.cost} more for the existing asset, plus ${def.upkeep}/s upkeep` : `${cost} civic biomass; existing deployment costs remain separate`, `Commit ${cost} biomass from the existing civic treasury? ${q.kind === 'alternative' ? `The asset still costs ${def.cost} more and ${def.upkeep}/s upkeep.` : 'Existing paid work and duties will continue.'}`, q.kind ? planQuote?.duration ?? PLANS[q.kind].duration : 0));
      for (const [doctrine, d] of Object.entries(DOCTRINES)) actions.push(actionRow(s, 'contested-politics-select', { id: i.id, doctrine }, `Propose ${d.name.toLowerCase()}`, api));
      actions.push(actionRow(s, i.paused ? 'contested-politics-resume' : 'contested-politics-pause', { id: i.id }, i.paused ? 'Resume new commitments' : 'Pause new commitments', api));
      actions.push(actionRow(s, 'contested-politics-safeguard', { id: i.id, sourceId: siteId, confirm: true }, 'Open an inspected local safeguard', api, HUMAN.contractCost, `${HUMAN.contractCost} from this local body + ${HUMAN.firstInspectionCost} civic biomass, then paid inspection`, `Pay ${HUMAN.contractCost} local biomass and ${HUMAN.firstInspectionCost} civic biomass for the binding local safeguard?`));
      actions.push(actionRow(s, 'contested-politics-cooperate', { id: i.id }, 'Accept earned local cooperation', api));
    }
    const governments = offices.map(o => {
      const last = rows(m.events).find(e => e.id === o.lastEventId), available = Object.keys(REVIEWS).filter(kind => reviewProof(s, o, kind));
      if (selected) {
        for (const kind of available) { const cost = kind === 'appointment' ? R.appointmentCost : R.reviewCost;
          actions.push(actionRow(s, 'contested-politics-review', { id: o.id, kind, confirm: true }, REVIEWS[kind].name, api, cost, `${cost} ${kind === 'appointment' ? 'local' : 'civic'} biomass`, `Fund this local proceeding for ${cost} biomass? ${kind === 'appointment' ? 'Replacing the appointee adds 8 occupation resistance.' : 'The civic institution chooses its successor.'} Public contracts and loss records survive.`)); }
        if (o.acknowledgedAt === null) actions.push(actionRow(s, 'contested-politics-acknowledge', { id: o.id }, `Hear ${leader(o)}’s revised mandate`, api));
      }
      return { id: o.id, actorName: ACTORS[o.actorId].name, leaderName: leader(o), government: regime(s, o), mandate: o.mandate.replaceAll('-', ' '), turnoverCount: o.turnoverCount, continuity: 'The office keeps its contracts, debts, property and public record when its delegate leaves.', scene: last ? REVIEWS[last.kind].text : cooperative(evidence(s, o.founderEvidenceId)) ? 'The delegate brings the inspectors’ signed account of the working service. Crews ask for a shared rescue plan, while the council keeps its own stores and keys.' : 'The delegate lays a dated witness report on the table. Inspectors want a budget; the evacuation crews want somewhere safe to take people.', acknowledged: o.acknowledgedAt !== null, reviews: available };
    });
    const doctrines = initiatives.map(i => ({ id: i.id, actorId: i.actorId, actorName: ACTORS[i.actorId].name, name: DOCTRINES[i.doctrine].name, stage: stage(s, i).name, description: DOCTRINES[i.doctrine].description, evidence: `${cooperative(evidence(s, i.evidenceId)) ? 'Paid care and cooperation' : (evidence(s, i.evidenceId)?.kind || 'Local report').replaceAll('-', ' ')} witnessed at ${observedAt(evidence(s, i.evidenceId))}s`, paid: Object.values(i.receipts).reduce((n, id) => n + (plan(s, id)?.cost || 0), 0), consequence: i.doctrine === 'joint-rescue' && cooperative(evidence(s, i.evidenceId)) ? 'Fund rescue readiness at the independent service. Civic formations still need paid bodies and supplies; households stay in their homes unless a later danger calls for departure.' : DOCTRINES[i.doctrine].consequence, reason: stage(s, i).reason, demonstratedSeconds: demonstrationState(s, i).seconds }));
    return { id: `contested-politics-site-${siteId}`, siteId, siteName: at(s, siteId).name || siteId, current, summary: doctrines.map(d => `${d.name}: ${d.stage}`).join(' · '), description: governments.map(g => `${g.leaderName}: ${g.mandate}. ${g.scene}`).join(' '), metrics: [{ label: 'Civic planning paid', value: doctrines.reduce((n, d) => n + d.paid, 0), unit: 'biomass' }, { label: 'Leadership changes', value: governments.reduce((n, g) => n + g.turnoverCount, 0) }], jobs, actions, governments, doctrines };
  });
  return { visible: !!m && sites.length > 0, sites, history: structuredClone(rows(m?.history).filter(h => visible(s, h.siteId, api))), summary: 'Councils investigate what they have seen, test services and fund a response. Their offices and agreements outlast the people holding them.' };
}
/** Strict restoration follows the source owners. Migration records a neutral
 * prospective baseline; it never invents investigations, votes or successors. */
export function restoreContestedPolitics(raw, s) {
  if (raw === undefined) return createContestedPolitics(s);
  const fail = () => { throw new Error('The contested political mandate record is malformed.'); };
  const shape = (x, keys) => { if (!x || typeof x !== 'object' || Array.isArray(x) || Object.keys(x).sort().join(' ') !== keys.split(' ').sort().join(' ')) fail(); };
  const list = (x, max) => { if (!Array.isArray(x) || x.length > max) fail(); };
  const integer = (x, max = 1e9) => { if (!Number.isSafeInteger(x) || !finite(x, max)) fail(); };
  const time = (x, min = raw.createdAt) => { if (!finite(x, now(s)) || x < min) fail(); };
  const str = (x, max = 1600) => { if (typeof x !== 'string' || x.length > max) fail(); };
  const actor = id => { if (!Object.hasOwn(ACTORS, id) || !bank(s, id)) fail(); };
  const site = id => { if (!at(s, id)) fail(); };
  shape(raw, 'version createdAt lastTickAt nextDecisionAt serial humanBaselineSerial seen offices initiatives events history');
  if (raw.version !== R.version) fail(); time(raw.createdAt, 0); time(raw.lastTickAt);
  if (!finite(raw.nextDecisionAt, raw.lastTickAt + R.decisionInterval) || raw.nextDecisionAt < raw.createdAt) fail();
  integer(raw.serial, R.initiatives + R.offices + R.events); integer(raw.humanBaselineSerial, s.humanAgendas?.serial || 0);
  if (!raw.seen || typeof raw.seen !== 'object' || Array.isArray(raw.seen) || Object.keys(raw.seen).length > HUMAN.evidenceLimit) fail();
  for (const [id, count] of Object.entries(raw.seen)) { const e = evidence(s, id); integer(count); if (!e || count < 1 || count > observations(e)) fail(); }
  list(raw.offices, R.offices); list(raw.initiatives, R.initiatives); list(raw.events, R.events); list(raw.history, R.history);
  const ids = new Set(), keys = new Set(), receipts = new Set();
  const identity = id => { const n = Number(typeof id === 'string' && id.match(/^contested-politics-([1-9]\d*)$/)?.[1]); if (!n || n > raw.serial || ids.has(id)) fail(); ids.add(id); };
  const source = (id, row, conductOnly = true) => { const e = evidence(s, id); if (!e || e.actorId !== row.actorId || e.siteId !== row.siteId || !raw.seen[id] || conductOnly && !witnessedConduct(e) || observedAt(e) < raw.createdAt) fail(); return e; };
  for (const o of raw.offices) {
    shape(o, 'id actorId siteId witnessId createdAt founderEvidenceId termStartedAt turnoverCount mandate lastEventId acknowledgedAt'); identity(o.id); actor(o.actorId); site(o.siteId); site(o.witnessId); time(o.createdAt); time(o.termStartedAt, o.createdAt); integer(o.turnoverCount, R.events);
    const e = source(o.founderEvidenceId, o), key = `${o.actorId}:${o.siteId}`;
    if (keys.has(key) || e.observedAt > o.createdAt || ![e.witnessId, e.series?.lastWitnessId].includes(o.witnessId)) fail(); keys.add(key);
    if (o.acknowledgedAt !== null) time(o.acknowledgedAt, o.termStartedAt);
    if (o.turnoverCount === 0 && (o.lastEventId !== null || o.termStartedAt !== o.createdAt || o.mandate !== 'local-protection' || o.acknowledgedAt !== o.createdAt)) fail();
  }
  keys.clear();
  for (const i of raw.initiatives) {
    shape(i, 'id actorId siteId witnessId evidenceId createdAt doctrine paused receipts demonstration revisions'); identity(i.id); actor(i.actorId); site(i.siteId); site(i.witnessId); time(i.createdAt);
    if (!Object.hasOwn(DOCTRINES, i.doctrine) || typeof i.paused !== 'boolean') fail();
    const e = source(i.evidenceId, i), key = `${i.actorId}:${i.siteId}:${i.evidenceId}`, o = raw.offices.find(o => o.actorId === i.actorId && o.siteId === i.siteId);
    if (keys.has(key) || !o || i.createdAt < o.createdAt || e.observedAt > i.createdAt || ![e.witnessId, e.series?.lastWitnessId].includes(i.witnessId)) fail(); keys.add(key);
    shape(i.receipts, 'inspect alternative evacuate protect');
    for (const [kind, id] of Object.entries(i.receipts)) {
      if (id === null) continue;
      const p = plan(s, id);
      if (receipts.has(id) || !p || p.actorId !== i.actorId || p.siteId !== i.siteId || !validPlanSource(s, i, p) || p.evidenceId !== i.evidenceId || p.kind !== kind || p.cost !== humanAgendaPlanTerms(p)?.cost || p.startedAt < i.createdAt || nativeSerial(id) <= raw.humanBaselineSerial) fail(); receipts.add(id);
    }
    if (i.doctrine === 'dispersion' && (plan(s, i.receipts.alternative)?.sourceId === i.witnessId || asset(s, i.demonstration?.projectId)?.siteId === i.witnessId)) fail();
    if (i.demonstration !== null) {
      const d = i.demonstration; shape(d, 'projectId startedAt baselineUptime baselineUpkeep'); time(d.startedAt, i.createdAt);
      const p = asset(s, d.projectId), inspected = plan(s, i.receipts.inspect);
      if (!inspected || inspected.status !== 'completed' || inspected.endedAt > d.startedAt || !p || p.actorId !== i.actorId || p.siteId !== i.witnessId && !neighboringCivicSource(s, i, p.siteId) || p.kind !== ACTORS[i.actorId].alternative || p.joint || !(p.paid?.institution > 0) || p.startedAt > d.startedAt || p.endedAt !== null && p.endedAt < d.startedAt || !finite(d.baselineUptime, p.uptime || 0) || !finite(d.baselineUpkeep, p.upkeepPaid || 0)) fail();
      const alternative = plan(s, i.receipts.alternative);
      if (!demonstrationPlanMatches(s, i, d, p, alternative)) fail();
      // The existing owner already validates upkeep versus operating time.
      // A baseline cannot exceed the amount physically possible by this trial.
      if (d.baselineUptime > d.startedAt - p.startedAt + EPS || d.baselineUpkeep > (d.startedAt - p.startedAt) * institutionProjectTerms(p).upkeep + EPS || d.baselineUptime + (now(s) - d.startedAt) + EPS < p.uptime || d.baselineUpkeep + (now(s) - d.startedAt) * institutionProjectTerms(p).upkeep + EPS < p.upkeepPaid) fail();
    }
    list(i.revisions, R.revisions); let prior = preferredDoctrine(e), priorAt = i.createdAt;
    for (const r of i.revisions) { shape(r, 'at from to'); time(r.at, priorAt); if (r.from !== prior || !Object.hasOwn(DOCTRINES, r.to) || r.to === r.from) fail(); prior = r.to; priorAt = r.at; }
    if (prior !== i.doctrine || cooperative(e) && ['evacuation', 'dispersion'].includes(i.doctrine)) fail();
  }
  const reviewSources = new Set();
  for (const e of raw.events) {
    shape(e, 'id officeId actorId siteId kind at predecessor successor paid payer proof'); identity(e.id); actor(e.actorId); site(e.siteId); time(e.at);
    const o = raw.offices.find(o => o.id === e.officeId); if (!o || o.actorId !== e.actorId || o.siteId !== e.siteId || !Object.hasOwn(REVIEWS, e.kind)) fail();
    integer(e.predecessor, R.events); integer(e.successor, R.events); if (e.successor !== e.predecessor + 1 || e.at < o.createdAt) fail();
    if (e.paid !== (e.kind === 'appointment' ? R.appointmentCost : R.reviewCost) || e.payer !== (e.kind === 'appointment' ? 'player' : e.actorId)) fail();
    shape(e.proof, 'evidenceIds nativeIds occupationAt'); list(e.proof.evidenceIds, 2); list(e.proof.nativeIds, 2);
    const previous = raw.events.find(r => r.officeId === o.id && r.successor === e.predecessor), start = previous?.at ?? o.createdAt;
    for (const id of e.proof.evidenceIds) {
      const sourceEvidence = source(id, e, false), key = `${o.id}:${id}`;
      if (!severe(sourceEvidence) || id === o.founderEvidenceId || observedAt(sourceEvidence) < start || sourceEvidence.observedAt > e.at || reviewSources.has(key)) fail(); reviewSources.add(key);
    }
    if (e.kind === 'election' && (!['cities', 'renewal'].includes(o.actorId) || e.proof.evidenceIds.length !== 1) || e.kind === 'confidence' && e.proof.evidenceIds.length !== 2 || e.kind === 'appointment' && e.proof.evidenceIds.length !== 1) fail();
    if (['election', 'confidence', 'appointment'].includes(e.kind) && e.proof.nativeIds.length) fail();
    if (e.kind !== 'appointment' && e.proof.occupationAt !== null) fail();
    if (e.kind === 'appointment') { time(e.proof.occupationAt, 0); if (e.proof.occupationAt > e.at) fail(); }
    if (e.kind === 'coalition') {
      if (e.proof.evidenceIds.length || e.proof.nativeIds.length !== 2 || new Set(e.proof.nativeIds).size !== 2) fail();
      const ps = e.proof.nativeIds.map(id => plan(s, id));
      if (ps.some(p => !p || p.siteId !== o.siteId || p.startedAt < start || p.startedAt > e.at || p.cost !== humanAgendaPlanTerms(p)?.cost) || ps[0].actorId !== o.actorId || ps[1].actorId === o.actorId) fail();
      const key = `${o.id}:${ps[0].id}`; if (reviewSources.has(key)) fail(); reviewSources.add(key);
    }
    if (e.kind === 'emergency') {
      if (e.proof.evidenceIds.length || e.proof.nativeIds.length !== 1) fail();
      const r = rows(s.civicPowers?.emergencies).find(r => r.id === e.proof.nativeIds[0]), c = rows(s.civicPowers?.charters).find(c => c.id === r?.charterId);
      if (!r || !c || c.siteId !== o.siteId || c.authority?.civicId !== o.actorId || r.startedAt < start || r.startedAt > e.at || !(r.paid > 0) || reviewSources.has(r.id)) fail(); reviewSources.add(r.id);
    }
  }
  for (const o of raw.offices) {
    const es = raw.events.filter(e => e.officeId === o.id).sort((a, b) => a.successor - b.successor);
    if (es.length !== o.turnoverCount || es.some((e, n) => e.predecessor !== n || n > 0 && e.at < es[n - 1].at)) fail();
    const last = es.at(-1); if (last && (o.lastEventId !== last.id || o.termStartedAt !== last.at || o.mandate !== REVIEWS[last.kind].mandate)) fail();
  }
  const civicPaid = {};
  for (const e of raw.events) civicPaid[e.payer] = (civicPaid[e.payer] || 0) + e.paid;
  for (const [id, paid] of Object.entries(civicPaid)) if (paid > (id === 'player' ? s.stats?.spent || 0 : bank(s, id)?.spent || 0) + EPS) fail();
  if (ids.size !== raw.serial) fail();
  for (const h of raw.history) { shape(h, 'id siteId at kind text'); if (!ids.has(h.id)) fail(); site(h.siteId); time(h.at); str(h.text); if (!['delegation', 'proposal', 'funding', 'demonstration', 'revision', 'turnover', 'acknowledgment'].includes(h.kind)) fail(); const ref = [...raw.offices, ...raw.initiatives, ...raw.events].find(r => r.id === h.id); if (ref.siteId !== h.siteId || h.at < (ref.createdAt ?? ref.at)) fail(); }
  return structuredClone(raw);
}
export function validateContestedPolitics(raw, s) { restoreContestedPolitics(raw, s); return true; }
export const normalizeContestedPolitics = restoreContestedPolitics;
