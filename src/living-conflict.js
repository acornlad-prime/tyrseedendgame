import { humanFrontCanSpend, humanFrontRecruitReason, humanFrontSourceCapacity, HUMAN_FRONT_RULES } from './sustainable-human-front.js';
import { CREATURES as BASE_FORMS } from './content.js';
import { LATE_CREATURES } from './late-content.js';
import { groupModifiers } from './adaptations.js';
import { humanTheaterDoctrine, observedHumanResponse } from './campaign-strategy.js';
import { observedHumanPriorities, observedOrganTarget, observedConnectionTarget } from './campaign-strategy.js';
import { LIVING_CONFLICT_OBJECTIVES as OBJECTIVES, LIVING_CONFLICT_ADAPTATIONS as ADAPTATIONS, LIVING_CONFLICT_RULES as R, LIVING_CONFLICT_CAPABILITIES as CAPABILITIES, LIVING_CONFLICT_EXPOSED_ORGANS as EXPOSED } from './living-conflict-content.js';
import { validateOperation, launchOperation, forcesAction, groupsAvailable } from './forces.js';
import { strategicAction, strategicReason } from './strategic-operations.js';
import { humanAgendaObserver, humanAgendaAccess, humanAgendasAction, humanAgendaPlanQuote } from './human-agendas.js';
import { distributedBodyOperatingCount } from './distributed-body.js';
import { daughterAt, landUseReason } from './governance.js';
import { marineRequiresPassage } from './hunger-marine.js';
import { livingConflictLinkReason } from './living-conflict-links.js';
export { LIVING_CONFLICT_OBJECTIVES, LIVING_CONFLICT_ADAPTATIONS } from './living-conflict-content.js';
const EPS = 1e-7;
const HUMAN_OBSERVED_FORMS=[...BASE_FORMS,...LATE_CREATURES];
const rows = v => Array.isArray(v) ? v : [];
const at = (s, id) => rows(s.sites).find(t => t.id === (id?.id || id));
const now = s => s.elapsed || 0;
const finite = (n, max = 1e12) => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= max;
const text = (v, max = 250) => typeof v === 'string' && v.length > 0 && v.length <= max;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const sum = xs => xs.reduce((a, b) => a + b, 0);
const yes = (message = '', data = {}) => ({ ok: true, message, ...data });
const no = message => ({ ok: false, message, reason: message });
const objective = id => OBJECTIVES.find(d => d.id === id);
const live = o => ['moving', 'holding', 'fighting'].includes(o?.status);
const ongoing = o => o?.status === 'active';
const workLive = j => j?.status === 'working';
const state = s => s.livingConflict;
const objectives = s => rows(state(s)?.objectives);
const ruins = s => rows(state(s)?.ruins);
const operation = (s, id) => rows(s.forces?.operations).find(o => o.id === id);
const bank = (s, id) => s.campaign?.factions?.[id];
const knownActor = (s, id) => ['player', 'sibling', 'mother'].includes(id) || !!bank(s, id) || rows(s.campaign?.daughters).some(d => d.id === id);
const civicSource = (s, id, t) => !!t && t.owner === id && t.population > 0 && t.industry > 0 && t.administration !== 'rule' && !daughterAt(s, t) && !rows(s.forces?.occupations).some(o => o.siteId === t.id);
const physicalEdge = (s, a, b) => !!a && !!b && a.id !== b.id && a.act !== 5 && b.act !== 5 && rows(a.neighbors).includes(b.id) && rows(b.neighbors).includes(a.id) && !marineRequiresPassage(a, b);
const heldEndpoint = t => !!t && !t.ruined && (t.owned && t.health > 0 || t.owner && (t.population > 0 || t.industry > 0));
const localGroup = (g, siteId) => g.location?.kind === 'site' && g.location.siteId === siteId;
const playerPresent = (s, id) => !!at(s, id)?.discovered && (!!at(s, id)?.owned || rows(s.forces?.groups).some(g => g.actorId === 'player' && localGroup(g, id) && g.capital.length));
const targetVisible = (s, t, api) => !!t?.discovered && (playerPresent(s, t.id) || api.livingConflictTargetVisible?.(s, t) === true);
const offensivePlan = p => ['strike', 'interdict', 'clearance', 'rescue'].includes(p?.kind);
const planObjective = p => ({ strike: 'organ', interdict: 'sever', clearance: 'clearance', rescue: 'rescue' })[p?.kind];
const peripheral = ['feeder', 'collector', 'shell', 'conduit'];
const destructive = kind => ['sever', 'organ', 'clearance'].includes(kind);
const rescueTargets = (s, actorId, api) => rows(api.swarmRaidCaptiveTargets?.(s, actorId, api));
const fresh = (s, e) => e && now(s) - e.lastSeenAt <= R.observationLifetime;
function localAuthority(s, t, api = {}) {
  if (!t?.owned || !t.discovered || t.ruined || t.health <= 0) return 'Use a surviving, discovered local body under your command.';
  if (t.owner === 'sibling' || daughterAt(s, t)) return 'Another mind retains this place and its material.';
  return api.authorityReason?.(s, t) || (t.owner ? landUseReason(s, t, 'infrastructure') : '') || '';
}
function note(s, api, message) { api.note?.(s, message, 'story'); }
export function createLivingConflict(s = {}) { return { version: 1, serial: 0, createdAt: now(s), lastTickAt: now(s), nextDecisionAt: now(s) + R.decisionInterval, objectives: [], cuts: [], ruins: [], work: [], observations: [], plans: [] }; }

/** Pure edge predicate; never rewrite atlas neighbors or cancel a live convoy. */
export const livingConflictConnectionReason = livingConflictLinkReason;
export const livingConflictHeld = (s, ownerId = 'player') => sum(ruins(s).filter(r => ownerId === null || r.ownerId === ownerId).map(r => r.remaining));

/** Pure preflight for the authoritative loss owner. It must validate every
 * dependent population/source transaction before committing either owner. */
export function livingConflictLossQuote(s, p) {
  if (!p || !at(s, p.siteId) || !text(p.ownerId, 80) || !knownActor(s, p.ownerId) || !['branch', 'organ', 'infrastructure', 'group', 'supply'].includes(p.sourceKind) || !text(p.sourceId) || !finite(p.amount) || !(p.amount > 0) || !finite(p.recoverableFraction ?? R.retainedFraction, 1)) return no('A ruin requires an exact prospective native material loss.');
  if (ruins(s).some(r => r.sourceKind === p.sourceKind && r.sourceId === p.sourceId)) return no('This exact native loss already has its retained material partition.');
  if (p.sourceKind === 'organ' && (!text(p.organId, 80) || !Object.hasOwn(at(s, p.siteId).organs || {}, p.organId) || !finite(p.organCapital) || p.organCapital !== p.amount)) return no('Restorable anatomy requires its exact single paid organ capital.');
  const eligible = !!state(s) && ruins(s).length < R.ruinLimit;
  const retained = eligible ? p.amount * (p.recoverableFraction ?? R.retainedFraction) : 0;
  return yes('', { retained, irreversible: p.amount - retained, record: eligible });
}
/** Native-only synchronous commit after source preflight. Never reads stats.lost.
 * Caller removes exactly amount and charges only irreversible to its loss sink. */
export function partitionLivingConflictLoss(s, p) {
  const q = livingConflictLossQuote(s, p); if (!q.ok) throw new Error(q.message);
  if (!q.record) return { retained: 0, irreversible: p.amount, ruinId: null };
  const m = state(s), { retained, irreversible } = q;
  const r = { id: `lr${++m.serial}`, siteId: p.siteId, ownerId: p.ownerId, sourceKind: p.sourceKind, sourceId: p.sourceId, occurredAt: now(s), removed: p.amount, retained, irreversible, remaining: retained, recovered: 0, restored: 0, organId: p.sourceKind === 'organ' ? p.organId : null, organCapital: p.sourceKind === 'organ' ? p.organCapital : 0 };
  m.ruins.push(r); return { retained, irreversible, ruinId: r.id };
}

function departure(s, spec) {
  const list = spec?.system === 'human' ? s.humanAgendas?.plans : spec?.system === 'institution' ? s.institutions?.projects : spec?.system === 'incorporation' ? s.hungerIncorporation?.jobs : [];
  const p = rows(list).find(p => p.id === spec?.id);
  if (!p || !['evacuate', 'evacuation', 'shelter_evacuation'].includes(p.kind)) return null;
  const sourceId = p.sourceId || p.siteId, targetId = p.targetId;
  if (!at(s, sourceId) || !at(s, targetId)) return null;
  const completed = ['completed', 'complete'].includes(p.status), active = ['preparing', 'building', 'ready', 'moving'].includes(p.status);
  const moved = Number.isSafeInteger(p.movedPopulation) ? p.movedPopulation : completed && Number.isSafeInteger(p.count) ? p.count : 0;
  return { sourceId, targetId, status: completed ? 'completed' : active ? 'active' : 'failed', moved, native: p };
}
function priorClaim(s, actorId, targetId) {
  return ruins(s).some(r => r.siteId === targetId && r.ownerId === actorId && r.sourceKind === 'branch') || rows(s.forces?.occupations).some(o => o.siteId === targetId && o.previousOwner === actorId);
}
function protectedPromises(s, spec, api) {
  if (destructive(spec.kind) && typeof api.livingConflictObjectiveReason !== 'function') return 'The native promise and authority safeguards for destructive objectives are not connected.';
  return api.livingConflictObjectiveReason?.(s, spec) || '';
}
function exactOrganReason(s, j, api) {
  const target = at(s, j.targetId);
    if (['heart', 'stellar_heart'].includes(j.organId) || distributedBodyOperatingCount(s, target, j.organId) < 1 || !same(target.organCosts?.[j.organId], j.organCosts)) return 'The exact operating paid anatomy changed. Review the target again.';
    if (typeof api.livingConflictOrganReason !== 'function' || typeof api.livingConflictRemoveOrgan !== 'function') return 'The native anatomy-loss transaction is not connected.';
    return api.livingConflictOrganReason(s, j) || '';
}
function exactTargetReason(s, j, api = {}) {
  if (j.actorId !== 'player') { const why = humanObjectiveAuthority(s, j, api); if (why) return why; }
  const source = at(s, j.sourceId), target = at(s, j.targetId);
  if (!source || !target) return 'The exact objective location is absent.';
  const limited = protectedPromises(s, j, api); if (limited) return limited;
  if (j.kind === 'corridor') return !physicalEdge(s, source, target) || !heldEndpoint(source) || !heldEndpoint(target) ? 'Both actual corridor endpoints must survive.' : livingConflictConnectionReason(s, source.id, target.id);
  if (j.kind === 'evacuation') {
    const d = departure(s, j.departure);
    return !d || d.sourceId !== j.sourceId || d.targetId !== j.targetId || d.status === 'failed' ? 'The exact funded civilian departure is no longer proceeding.' : livingConflictConnectionReason(s, d.sourceId, d.targetId);
  }
  if (j.kind === 'reclaim') return !priorClaim(s, j.actorId, target.id) || target.population <= 0 ? 'Reclamation requires a real surviving claim and actual residents.' : '';
  if (j.kind === 'sever') {
    const other = at(s, j.connectionId);
    return !physicalEdge(s, target, other) || !heldEndpoint(target) || !heldEndpoint(other) ? 'The named functioning connection no longer exists.' : livingConflictConnectionReason(s, target.id, other.id);
  }
  if (j.kind === 'clearance') {
    if (!Array.isArray(j.clearanceTargets) || j.clearanceTargets.length !== 2 || new Set(j.clearanceTargets.map(t => t.organId)).size !== 2) return 'Clearance requires two distinct observed peripheral organs.';
    for (const t of j.clearanceTargets) {
      if (!peripheral.includes(t.organId)) return 'Clearance cannot reach internal or core anatomy.';
      const why = exactOrganReason(s, { ...j, kind: 'organ', organId: t.organId, organCosts: t.organCosts }, api);
      if (why) return why;
    }
    return '';
  }
  if (j.kind === 'rescue') {
    if (typeof api.swarmRaidRescueQuote !== 'function' || typeof api.swarmRaidRescue !== 'function') return 'The actual captive recovery owner is not connected.';
    if (!rescueTargets(s, j.actorId, api).some(t => t.raidId === j.raidId && t.targetId === j.targetId)) return 'The observed captives are no longer at this objective.';
    const q = api.swarmRaidRescueQuote(s, { raidId: j.raidId, actorId: j.actorId, receivingSiteId: j.receivingSiteId }, api);
    return q?.ok ? '' : q?.message || 'The captive cohort or receiving journey is unavailable.';
  }
  if (j.kind === 'organ') return exactOrganReason(s, j, api);

  return '';
}
function specFor(j, sourceId = j.sourceId, siteId = j.targetId, groupIds = j.groupIds, support = j.support) {
  return { actorId: j.actorId, kind: objective(j.kind).nativeKind, sourceId, siteId, groupIds, support, withdrawAt: j.withdrawAt, livingObjectiveId: j.id };
}
function operationSpecs(j) {
  if (j.kind === 'corridor') return [specFor(j, j.sourceId, j.sourceId), specFor(j, j.targetId, j.targetId, j.targetGroupIds, j.targetSupport)];
  if (j.kind === 'evacuation') return [specFor(j, j.sourceId, j.sourceId)];
  return [specFor(j)];
}
function findObjective(s, o) { return objectives(s).find(j => j.id === o.livingObjectiveId || j.operationIds.includes(o.id)); }
/** Called at native preflight and before a native objective's next combat pulse. */
export function livingConflictOperationReason(s, spec, api = {}) {
  const j = findObjective(s, spec);
  if (!j) return ['sever', 'organ'].includes(spec.kind) ? 'Bind this operation to a reviewed exact objective first.' : '';
  if (!ongoing(j) || j.actorId !== (spec.actorId || 'player') || objective(j.kind)?.nativeKind !== spec.kind) return 'The supplied operation no longer matches its exact objective.';
  const matches = operationSpecs(j).some(p => p.sourceId === spec.sourceId && p.siteId === (spec.siteId || spec.targetId));
  return !matches ? 'The supplied operation cannot silently change its objective or support source.' : exactTargetReason(s, j, api);
}
/** Native capture must call this BEFORE generic capture. Never applies damage. */
export function livingConflictResolveOperation(s, op, api = {}) {
  if (!['sever', 'organ'].includes(op.kind)) return { handled: false };
  const j = findObjective(s, op), reason = !j ? 'The exact objective binding is absent.' : livingConflictOperationReason(s, op, api);
  if (reason) return { handled: true, ...no(reason) };
  if (j.kind === 'sever') {
    if (rows(state(s).cuts).length >= R.objectiveLimit) return { handled: true, ...no('The bounded connection record is full; no new interruption was created.') };
    const cut = { id: `lc${++state(s).serial}`, objectiveId: j.id, actorId: j.actorId, fromId: j.targetId, toId: j.connectionId, createdAt: now(s), status: 'severed', repairedAt: null, repairedBy: null };
    state(s).cuts.push(cut); j.resultId = cut.id;
    return { handled: true, ...yes('The named connection is severed. Residents remain; the junction requires actual local repair.') };
  }
  if (j.kind === 'rescue') return { handled: true, ...yes('The supplied force reached the captive objective. The native cohort owner must now validate recovery and onward travel.') };
  if (j.kind === 'clearance') {
    const remove = (state, target) => api.livingConflictRemoveOrgan(state, { ...structuredClone(j), id: `${j.id}-${target.organId}`, clearanceObjectiveId: j.id, organId: target.organId, organCosts: [...target.organCosts], organCapital: target.organCosts.at(-1) });
    const probe = structuredClone(s);
    for (const target of j.clearanceTargets) { const result = remove(probe, target); if (!result?.ok) return { handled: true, ...no(result?.message || 'The native anatomy owner refused the complete clearance.') }; }
    const receipts = [];
    for (const target of j.clearanceTargets) {
      const result = remove(s, target);
      if (!result?.ok || result.removedCapital !== target.organCosts.at(-1) || !same(at(s, j.targetId).organCosts[target.organId], target.organCosts.slice(0, -1))) throw new Error('Preflighted clearance must remove exactly its two reviewed paid organs.');
      if (result.ruinId) receipts.push(result.ruinId);
    }
    j.clearanceRuins = receipts; j.resultId = receipts[0] || null;
    return { handled: true, ...yes('Supplied clearance removed two exposed peripheral organs. The region remains under its existing authority; regrowth requires real retained and replacement tissue.') };
  }
  const removed = api.livingConflictRemoveOrgan(s, { ...structuredClone(j), organCapital: j.organCosts.at(-1) });
  if (!removed?.ok) return { handled: true, ...no(removed?.message || 'The native anatomy owner refused this exact loss.') };
  if (removed.removedCapital !== j.organCosts.at(-1) || at(s, j.targetId).organs[j.organId] !== j.organCosts.length - 1 || !same(at(s, j.targetId).organCosts[j.organId], j.organCosts.slice(0, -1))) throw new Error('The native organ loss must remove and report exactly the single targeted paid organ.');
  j.resultId = removed.ruinId || null;
  return { handled: true, ...yes('The exact operating organ is disabled. Its native material and resident consequences remain in their source records.') };
}
/** Native loss owner may use the clearance recovery fraction only for this
 * exact paid, active, independently commanded bundle and original cost stack. */
export function livingConflictClearanceLossAuthorized(s, p) {
  const j = objectives(s).find(j => j.id === p.clearanceObjectiveId);
  const plan = rows(state(s)?.plans).find(x => x.id === j?.adaptationId);
  return !!j && j.kind === 'clearance' && ongoing(j) && j.actorId !== 'player' && plan?.kind === 'clearance' && plan.status === 'committed' && plan.resultId === j.id && plan.actorId === j.actorId && plan.cost === ADAPTATIONS.clearance.cost && plan.progress === plan.duration && p.targetId === j.targetId && p.id === `${j.id}-${p.organId}` && j.clearanceTargets.some(t => t.organId === p.organId && same(t.organCosts, p.organCosts));
}
function makeObjective(s, kind, p, actorId = 'player') {
  const target = at(s, p.targetId || p.sourceId || s.selectedSite);
  return { ...(kind === 'clearance' ? { clearanceTargets: structuredClone(rows(p.clearanceTargets)), clearanceRuins: [] } : {}), ...(kind === 'rescue' ? { raidId: p.raidId, receivingSiteId: p.receivingSiteId } : {}), id: `lo${(state(s)?.serial || 0) + 1}`, kind, actorId, adaptationId: actorId === 'player' ? null : p.adaptationId, sourceId: p.sourceId || s.selectedSite, targetId: target?.id || p.targetId, connectionId: kind === 'sever' ? p.connectionId : null, organId: kind === 'organ' ? p.organId : null, organCosts: kind === 'organ' ? [...rows(actorId === 'player' ? target?.organCosts?.[p.organId] : p.observedOrganCosts)] : [], departure: kind === 'evacuation' && p.departure ? { system: p.departure.system, id: p.departure.id } : null, groupIds: [...rows(p.groupIds)], targetGroupIds: [...rows(p.targetGroupIds)], support: p.support ?? 40, targetSupport: p.targetSupport ?? p.support ?? 40, withdrawAt: p.withdrawAt ?? .5, operationIds: [], nativeJobId: null, startedAt: now(s), endedAt: null, status: 'active', resultId: null, moved: 0, reason: '' };
}
function objectiveQuote(s, kind, p, api, actorId = 'player') {
  if (!state(s)) return no('Initialize prospective conflict records first.');
  if (!objective(kind)) return no('Choose a supported strategic objective.');
  if (objectives(s).length >= R.objectiveLimit) return no('The bounded objective record is full. Existing commitments remain available.');
  const j = makeObjective(s, kind, p, actorId), source = at(s, j.sourceId), target = at(s, j.targetId);
  if (!source || !target || (s.campaign?.act || 1) < 2) return no('Reach Rooting and choose actual known locations.');
  if (objectives(s).some(o => ongoing(o) && o.actorId === actorId && (o.sourceId === j.sourceId && o.targetId === j.targetId || kind === 'evacuation' && same(o.departure, j.departure)))) return no('Finish or withdraw the existing objective on this exact route first.');
  if (kind === 'withdrawal') { const reason = strategicReason(s, 'withdrawal', p, api); return reason ? no(reason) : yes('', { objective: j, nativeKind: 'strategic-withdrawal', costs: { ...p } }); }
  if (actorId === 'player' && !target.discovered) return no('Observe this actual target before choosing an objective.');
  if (kind === 'evacuation') { const d = departure(s, j.departure); if (!d || d.status !== 'active' || d.sourceId !== j.sourceId || d.targetId !== j.targetId) return no('Choose an already funded, active civilian departure on this exact route.'); j.moved = d.moved; }
  if (actorId === 'player' && destructive(kind) && target.owned) return no('A hostile objective cannot attack anatomy already under your command.');
  if (['clearance', 'rescue'].includes(kind) && actorId === 'player') return no('Independent human institutions command these responses; you cannot spend their forces.');
  if (kind === 'organ' && actorId === 'player' && !targetVisible(s, target, api)) return no('A current witness must identify the actual anatomy before it can be targeted.');
  if (kind === 'organ' && (!text(j.organId, 80) || !j.organCosts.length || j.organCosts.length !== target.organs?.[j.organId] || j.organCosts.some(x => !finite(x) || x <= 0))) return no('Choose one actually paid, operating non-core organ.');
  const reason = exactTargetReason(s, j, api); if (reason) return no(reason);
  const probe = structuredClone(s); probe.livingConflict.objectives.push(structuredClone(j));
  const specs = operationSpecs(j), validate = api.validateOperation || validateOperation;
  for (const spec of specs) { const result = validate(probe, spec, api); if (!result.ok) return result; }
  if (actorId === 'player' && api.attention && api.usedAttention && api.usedAttention(s) + specs.length * 2 > api.attention(s)) return no(`Keep ${specs.length * 2} free attention for every assigned garrison.`);
  return yes('', { objective: j, specs, support: sum(specs.map(p => p.support)), attention: specs.length * 2 });
}
function recoveryAccess(s, r, api) {
  const t = at(s, r?.siteId), reason = localAuthority(s, t, api); if (reason) return reason;
  if (r.ownerId !== 'player') return 'The surviving material claim belongs to another actor; military access does not transfer that claim.';
  return api.livingConflictRecoveryReason?.(s, r) || '';
}
function workQuote(s, kind, p, api) {
  const m = state(s); if (!m || m.work.length >= R.workLimit) return no('The bounded recovery work record is unavailable or full.');
  if (kind === 'repair') {
    const c = m.cuts.find(c => c.id === p.id && c.status === 'severed'); if (!c) return no('Choose an existing severed connection.');
    if (m.work.some(j => workLive(j) && j.cutId === c.id)) return no('Repairs already commit this connection.');
    const siteId = p.siteId || c.fromId; if (![c.fromId, c.toId].includes(siteId)) return no('Repair from one of this connection’s actual endpoints.');
    const t = at(s, siteId), other = at(s, c.fromId === siteId ? c.toId : c.fromId);
    const reason = localAuthority(s, t, api) || localAuthority(s, other, api); if (reason) return no(reason);
    if (t.biomass < R.repairCost) return no(`Keep ${R.repairCost} local biomass for real repair work.`);
    return yes('', { kind, actorId: 'player', siteId, cutId: c.id, ruinId: null, amount: 0, fee: R.repairCost, makeup: 0, duration: R.repairDuration });
  }
  const r = ruins(s).find(r => r.id === p.id); if (!r || r.remaining <= EPS) return no('Choose finite retained material that has not already been recovered.');
  const reason = recoveryAccess(s, r, api); if (reason) return no(reason);
  if (m.work.some(j => workLive(j) && j.ruinId === r.id)) return no('The same retained material is already assigned to recovery.');
  const amount = kind === 'restore' ? r.remaining : p.amount ?? r.remaining;
  if (!finite(amount) || amount <= 0 || amount > r.remaining + EPS) return no('Recover only material still physically retained in this ruin.');
  const fee = kind === 'restore' ? R.restoreBaseCost + r.organCapital * R.restoreCostRate : R.salvageBaseCost + amount * R.salvageCostRate;
  const makeup = kind === 'restore' ? r.organCapital - amount : 0;
  if (kind === 'restore') {
    if (!r.organId || ['heart', 'stellar_heart'].includes(r.organId)) return no('This lot does not contain a recoverable single non-core organ.');
    if (typeof api.livingConflictRestoreReason !== 'function' || typeof api.livingConflictRestoreOrgan !== 'function') return no('The native source-backed anatomy restoration transaction is not connected.');
    const why = api.livingConflictRestoreReason(s, { ...r, amount, makeup }); if (why) return no(why);
  }
  if (at(s, r.siteId).biomass < fee + makeup) return no(`Keep ${Math.ceil(fee + makeup)} local biomass for processing${makeup ? ' and replacement tissue' : ''}.`);
  return yes('', { kind, actorId: 'player', siteId: r.siteId, cutId: null, ruinId: r.id, amount, fee, makeup, duration: kind === 'restore' ? R.restoreDuration : Math.max(15, amount / R.salvageRate) });
}
export function livingConflictQuote(s, kind, p = {}, api = {}) {
  if (s.ending || s.event) return no('Resolve the current moment before committing this work.');
  return ['salvage', 'restore', 'repair'].includes(kind) ? workQuote(s, kind, p, api) : objectiveQuote(s, kind, p, api);
}
function finishObjective(s, j, status, reason, api) { j.status = status; j.endedAt = now(s); j.reason = reason; note(s, api, reason); }
function stopObjective(s, j, api, reason) {
  if (j.kind === 'withdrawal') { if (rows(s.strategicOperations?.jobs).some(o => o.id === j.nativeJobId)) strategicAction(s, 'strategic-cancel', { id: j.nativeJobId }, api); }
  else for (const id of j.operationIds) if (live(operation(s, id))) {
    const result = j.actorId === 'player' ? forcesAction(s, 'operation-withdraw', { id }, api) : api.livingConflictWithdrawOperation?.(s, id, j.id, reason);
    if (!result?.ok || live(operation(s, id))) { j.reason = result?.message || 'Waiting for the native force owner to withdraw this exact human commitment.'; return; }
  }
  finishObjective(s, j, 'interrupted', reason, api);
}
export function livingConflictAction(s, action, p = {}, api = {}) {
  if (![...OBJECTIVES.map(d => d.id), 'salvage', 'restore', 'repair', 'cancel'].some(kind => action === `life-conflict-${kind}`)) return null;
  if (action === 'life-conflict-cancel') {
    const j = objectives(s).find(j => j.id === p.id && ongoing(j));
    if (j && j.actorId !== 'player') return no('This human institution retains command of its own supplied operation.');
    if (j) { stopObjective(s, j, api, 'This objective ends. Native owners keep actual survivors, unused carried supply and already arrived people or cargo.'); return yes(); }
    const w = rows(state(s)?.work).find(j => j.id === p.id && workLive(j)); if (!w) return no('Choose an active objective or recovery job.');
    if (w.actorId !== 'player') return no('This civic institution retains authority over its own paid work.');
    w.status = 'cancelled'; w.endedAt = now(s); w.reason = 'Paid preparation remains spent; unrecovered source material remains in its real ruin.'; return yes(w.reason);
  }
  const kind = action.slice('life-conflict-'.length), q = livingConflictQuote(s, kind, p, api); if (!q.ok) return q;
  const m = state(s);
  if (['salvage', 'restore', 'repair'].includes(kind)) {
    const { ok, message, ...data } = q; at(s, q.siteId).biomass -= q.fee; s.stats.spent += q.fee;
    const j = { id: `lw${++m.serial}`, ...data, startedAt: now(s), endedAt: null, status: 'working', progress: 0, delivered: 0, reason: '' }; m.work.push(j);
    return yes('Local work is paid. Its exact retained source and remaining cost stay visible.', { workId: j.id });
  }
  if (kind === 'withdrawal') {
    const previous = new Set(rows(s.strategicOperations?.jobs).map(j => j.id)), result = strategicAction(s, 'strategic-withdrawal', p, api); if (!result.ok) return result;
    const native = rows(s.strategicOperations?.jobs).find(j => !previous.has(j.id)); if (!native) throw new Error('Covered withdrawal requires the exact native manifest commitment.');
    m.serial++; q.objective.nativeJobId = native.id; q.objective.groupIds = [...native.groupIds]; m.objectives.push(q.objective);
    return yes('The existing withdrawal now carries this reviewed objective. All cargo and survivors retain their actual native journeys.', { objectiveId: q.objective.id });
  }
  return beginObjective(s, q, api);
}
function beginObjective(s, q, api) {
  const m = state(s);
  // Paired garrisons are tested on a private copy before any real support debit.
  const probe = structuredClone(s), trial = structuredClone(q.objective), launch = api.launchOperation || launchOperation;
  probe.livingConflict.objectives.push(trial);
  for (const spec of q.specs) { const result = launch(probe, spec, { ...api, note: () => {} }); if (!result.ok) return result; trial.operationIds.push(result.operationId); }
  m.serial++; m.objectives.push(q.objective);
  for (const spec of q.specs) { const result = launch(s, spec, api); if (!result.ok) throw new Error('A preflighted native objective launch changed within one synchronous transaction.'); q.objective.operationIds.push(result.operationId); }
  return yes('The objective commits real supplied formations to the exact reviewed target.', { objectiveId: q.objective.id });
}
function tickObjectives(s, api) {
  for (const j of objectives(s).filter(ongoing)) {
    if (j.kind === 'withdrawal') {
      const native = rows(s.strategicOperations?.jobs).find(p => p.id === j.nativeJobId), record = rows(s.strategicOperations?.records).find(p => p.id === j.nativeJobId);
      if (native) { j.reason = native.progress < native.prepareDuration ? 'Packing the actual paid manifest; the rear guard remains exposed.' : 'Actual reserves, organs and surviving groups must reach the destination before abandonment.'; j.moved = native.delivered || 0; continue; }
      if (record) { j.moved = record.delivered; finishObjective(s, j, record.status === 'completed' ? 'completed' : 'interrupted', record.description, api); }
      else finishObjective(s, j, 'interrupted', 'The exact native withdrawal commitment is no longer available; no cargo was recreated.', api);
      continue;
    }
    const ops = j.operationIds.map(id => operation(s, id));
    if (j.kind === 'evacuation') {
      const d = departure(s, j.departure); if (d) j.moved = d.moved;
      if (d?.status === 'completed' && d.moved > 0 && ops.some(o => live(o) || o?.status === 'won')) {
        for (const o of ops.filter(live)) forcesAction(s, 'operation-withdraw', { id: o.id }, api);
        finishObjective(s, j, 'completed', `${d.moved} recorded residents reached the named destination. Surviving escorts retain their native return and supply.`, api); continue;
      }
    }
    if (ops.some(o => !o || ['lost', 'withdrawn'].includes(o.status))) { stopObjective(s, j, api, ops.find(o => ['lost', 'withdrawn'].includes(o?.status))?.reason || 'The supplied objective did not complete. Surviving formations and partial departures remain available at their actual locations.'); continue; }
    if (ops.every(o => o.status === 'won')) {
      if (j.kind === 'evacuation') { stopObjective(s, j, api, 'The paid holding interval ended before the native evacuation completed. Actual arrivals remain safe in their destination record.'); continue; }
      if (j.kind === 'rescue') {
        const result = api.swarmRaidRescue?.(s, { raidId: j.raidId, actorId: j.actorId, receivingSiteId: j.receivingSiteId, operationId: ops[0].id }, api);
        if (!result?.ok) { stopObjective(s, j, api, result?.message || 'The actual captive owner could not complete recovery.'); continue; }
        j.moved = result.count ?? result.rescued ?? result.moved ?? 0; j.resultId = result.raidId || j.raidId;
      }
      const reason = ['corridor', 'reclaim'].includes(j.kind) ? exactTargetReason(s, j, api) : '';
      if (reason) stopObjective(s, j, api, reason);
      else finishObjective(s, j, 'completed', objective(j.kind).outcome, api);
      continue;
    }
    const reason = exactTargetReason(s, j, api);
    if (reason) { stopObjective(s, j, api, reason); continue; }
    j.reason = ops.some(o => o.status === 'moving') ? 'Real formations are still travelling; supply is already committed.' : ops.some(o => o.reason) ? ops.map(o => o.reason).filter(Boolean).join(' ') : 'The supplied native operation is working toward its named intermediate objective.';
  }
}
function workReason(s, j, api) {
  const t = at(s, j.siteId);
  if (j.actorId !== 'player') {
    const c = state(s).cuts.find(c => c.id === j.cutId);
    return j.kind !== 'repair' || !c || c.status !== 'severed' || ![c.fromId, c.toId].every(id => civicSource(s, j.actorId, at(s, id))) ? 'The actual civic repair source or receiving endpoint is no longer independently operating.' : '';
  }
  const why = localAuthority(s, t, api); if (why) return why;
  if (j.kind === 'repair') {
    const c = state(s).cuts.find(c => c.id === j.cutId);
    if (!c || c.status !== 'severed') return 'This exact connection no longer needs repair.';
    return localAuthority(s, at(s, c.fromId === j.siteId ? c.toId : c.fromId), api);
  }
  const r = ruins(s).find(r => r.id === j.ruinId);
  if (!r || r.remaining + EPS < j.amount - j.delivered) return 'The exact retained material no longer covers this assignment.';
  return recoveryAccess(s, r, api);
}
function tickWork(s, forecast, dt, api) {
  for (const j of rows(state(s).work).filter(workLive)) {
    j.reason = workReason(s, j, api); if (j.reason) continue;
    const t = at(s, j.siteId), rate = j.actorId !== 'player' ? Math.min(1, t.industry / 4) : Math.min(1, Math.max(0, t.health), Math.max(0, forecast?.siteRates?.[t.id]?.maintenanceFactor ?? 0));
    if (!rate) { j.reason = 'Waiting for the actual local body to receive operating supply.'; continue; }
    j.progress = Math.min(j.duration, j.progress + dt * rate);
    const r = ruins(s).find(r => r.id === j.ruinId);
    if (j.kind === 'salvage') {
      const moved = Math.min(r.remaining, Math.max(0, j.amount * j.progress / j.duration - j.delivered));
      r.remaining -= moved; r.recovered += moved; j.delivered += moved; t.biomass += moved;
    }
    if (j.progress + EPS < j.duration) continue;
    if (j.kind === 'repair') { const c = state(s).cuts.find(c => c.id === j.cutId); c.status = 'repaired'; c.repairedAt = now(s); c.repairedBy = j.id; }
    if (j.kind === 'restore') {
      const spec = { ...structuredClone(r), amount: j.amount, makeup: j.makeup, workId: j.id };
      if (typeof api.livingConflictRestoreReason !== 'function' || typeof api.livingConflictRestoreOrgan !== 'function') { j.reason = 'The native restoration transaction is unavailable.'; continue; }
      const why = api.livingConflictRestoreReason(s, spec); if (why) { j.reason = why; continue; }
      if (t.biomass + EPS < j.makeup) { j.reason = `Keep ${Math.ceil(j.makeup)} actual local biomass to replace the missing tissue.`; continue; }
      // Native callback debits makeup and installs exact paid capital atomically.
      // Only after its verified receipt may retained material leave this owner.
      const before = t.biomass, beforeCosts = [...rows(t.organCosts[r.organId])], beforeCount = t.organs[r.organId], result = api.livingConflictRestoreOrgan(s, spec);
      if (!result?.ok) { j.reason = result?.message || 'The native anatomy owner cannot complete this restoration.'; continue; }
      if (result.restoredCapital !== r.organCapital || Math.abs((before - t.biomass) - j.makeup) > EPS || t.organs[r.organId] !== beforeCount + 1 || !same(t.organCosts[r.organId], [...beforeCosts, r.organCapital])) throw new Error('Restoration must spend only its exact missing tissue and install its exact paid capital.');
      r.remaining -= j.amount; r.restored += j.amount; j.delivered = j.amount;
    }
    j.status = 'completed'; j.endedAt = now(s); j.reason = j.kind === 'repair' ? 'Paid local work reopened this exact connection.' : j.kind === 'restore' ? 'Retained tissue and freshly funded replacement material restored one native organ.' : 'The assigned finite material reached its permitted local reserve.';
    note(s, api, j.reason);
  }
}
/** A surviving civic owner can repair its own witnessed interrupted road.
 * This spends its existing treasury and capacity, never player authority. */
export function livingConflictRepairHuman(s, actorId, cutId) {
  const m = state(s), c = rows(m?.cuts).find(c => c.id === cutId), treasury = bank(s, actorId);
  if (!m || !treasury || !c || c.status !== 'severed' || m.work.length >= R.workLimit || m.work.some(j => workLive(j) && j.cutId === cutId)) return no('The exact civic connection is not eligible for new repair work.');
  if (![c.fromId, c.toId].every(id => civicSource(s, actorId, at(s, id)))) return no('Both actual endpoints must retain this civic institution and its independent repair capacity.');
  if (treasury.biomass < R.repairCost) return no('The existing civic treasury cannot pay the repair cost.');
  treasury.biomass -= R.repairCost; treasury.spent = (treasury.spent || 0) + R.repairCost;
  const j = { id: `lw${++m.serial}`, kind: 'repair', actorId, siteId: c.fromId, cutId, ruinId: null, amount: 0, fee: R.repairCost, makeup: 0, duration: R.repairDuration, startedAt: now(s), endedAt: null, status: 'working', progress: 0, delivered: 0, reason: '' };
  m.work.push(j); return yes('The surviving civic institution funds repairs to its own actual connection.', { workId: j.id });
}
/** Prospective actor-local observation, not known-map omniscience. Each changed
 * observation is immutable apart from its most recent actual witnessed time. */
export function observeLivingConflict(s, api = {}) {
  const m = state(s); if (!m) return;
  for (const actorId of ['directorate', 'cities', 'combine', 'renewal']) {
    if (!bank(s, actorId)) continue;
    for (const t of rows(s.sites)) {
      const witness = humanAgendaObserver(s, actorId, t.id);
      if (!witness || distributedBodyOperatingCount(s, t, 'veil') > 0) continue;
      const capabilities = CAPABILITIES.filter(id => id === 'captives' ? rescueTargets(s, actorId, api).some(r => r.targetId === t.id) : id === 'armed-groups' ? rows(s.forces?.groups).some(g => g.actorId === 'player' && localGroup(g, t.id) && !['scout', 'envoy'].includes(g.formId) && g.capital.length > 0) : distributedBodyOperatingCount(s, t, id) > 0);
      const visibleForces=rows(s.forces?.groups).filter(g=>g.actorId==='player'&&localGroup(g,t.id)&&!['scout','envoy'].includes(g.formId)&&g.capital.length);
      const forceProfile={bodies:sum(visibleForces.map(g=>g.capital.length)),strength:sum(visibleForces.map(g=>(HUMAN_OBSERVED_FORMS.find(d=>d.id===g.formId)?.defense??(g.formId==='warden'?2:0))*g.capital.length*groupModifiers(g).strength))};
      const targets = EXPOSED.filter(id => capabilities.includes(id) && rows(t.organCosts?.[id]).length === t.organs?.[id] && rows(t.organCosts?.[id]).every(c => finite(c) && c > 0)).map(organId => ({ organId, organCosts: [...t.organCosts[organId]] }));
      const connections = t.owned ? rows(t.neighbors).map(id => { const other = at(s, id), observer = other?.owned && humanAgendaObserver(s, actorId, id); return observer && distributedBodyOperatingCount(s, other, 'veil') === 0 && physicalEdge(s, t, other) && !livingConflictConnectionReason(s, t.id, id) ? { toId: id, witnessId: observer.id } : null; }).filter(Boolean) : [];
      const previous = m.observations.filter(e => e.actorId === actorId && e.siteId === t.id).at(-1);
      if (!rows(bank(s, actorId).knownSites).includes(t.id)) { bank(s, actorId).knownSites ||= []; bank(s, actorId).knownSites.push(t.id); }
      if (previous && previous.witnessId === witness.id && same(previous.capabilities, capabilities) && same(previous.targets, targets) && same(previous.connections, connections) && same(previous.forceProfile||{bodies:0,strength:0},forceProfile)) { previous.lastSeenAt = now(s); continue; }
      if (m.observations.length >= R.observationLimit) continue;
      m.observations.push({ id: `le${++m.serial}`, actorId, siteId: t.id, witnessId: witness.id, observedAt: now(s), lastSeenAt: now(s), capabilities, targets, connections, forceProfile });
    }
  }
}
const alternatives = { directorate: 'protected_refuge', cities: 'civic_utilities', combine: 'alternative_factory', renewal: 'independent_habitat' };
function harmfulEvidence(s, actorId, siteId) { return rows(s.humanAgendas?.evidence).filter(e => e.actorId === actorId && e.siteId === siteId && ['death', 'devouring', 'custody', 'ecological'].includes(e.kind)).at(-1); }
function humanPlanReason(s, kind, actorId, e, source, api = {}) {
  const d = ADAPTATIONS[kind], m = state(s);
  if (!d || !e || e.actorId !== actorId || !fresh(s, e) || !civicSource(s, actorId, source)) return 'A current witnessed capability and surviving local civic preparation source are required.';
  if (e.siteId !== source.id && !rows(source.neighbors).includes(e.siteId)) return 'The preparation source must actually border its observed concern.';
  if (!d.capabilities.some(id => e.capabilities.includes(id))) return 'This paid adaptation does not respond to the witnessed capabilities.';
  if (m.plans.some(p => p.actorId === actorId && ['preparing', 'ready', 'committed'].includes(p.status))) return 'This institution already has an unfinished paid adaptation.';
  const previous=m.plans.filter(p=>p.observationId===e.id&&p.kind===kind).at(-1);
  if(previous&&(!['strike','interdict','clearance','rescue'].includes(kind)||previous.endedAt===null||now(s)-previous.endedAt<HUMAN_FRONT_RULES.retryAfter)) return 'This witnessed response is already committed or still rebuilding after its last attempt.';
  if (kind === 'interface' && !humanAgendaAccess(s, actorId, e.siteId)) return 'A compatible interface needs the existing inspected local agreement; aid alone grants no access.';
  if (['evacuation', 'strike', 'interdict', 'clearance', 'rescue'].includes(kind) && !harmfulEvidence(s, actorId, e.siteId)) return 'A civilian departure response needs this institution’s actual witnessed harmful event.';
  if (['strike', 'interdict', 'clearance', 'rescue'].includes(kind)) {
    if (bank(s, actorId).treaty || !(bank(s, actorId).relation < -20) || kind !== 'rescue' && !at(s, e.siteId)?.owned) return 'A targeted military response requires an actually hostile institution and an observed alien-held target.';
    if (kind === 'clearance' && e.targets.filter(t => peripheral.includes(t.organId)).length < 2) return 'Clearance needs two actually witnessed peripheral organs.';
    if (kind === 'rescue' && !rescueTargets(s, actorId, api).some(t => t.targetId === e.siteId)) return 'No actual witnessed captive cohort can be recovered at this location.';
    if (kind === 'strike' && !e.targets.length || kind === 'interdict' && !e.connections.length) return 'The paid report contains no exposed target or actually observed connection of this kind.';
  }
  if (['alternative', 'interface'].includes(kind) && rows(s.institutions?.projects).some(p => p.actorId === actorId && p.siteId === source.id && p.kind === alternatives[actorId] && ['building', 'active', 'suspended'].includes(p.status))) return 'This independent native asset is already funded here.';
  if(kind==='evacuation'){
    const q=humanAgendaPlanQuote(s,{actorId,kind:'evacuate',siteId:e.siteId,sourceId:source.id,evidenceId:harmfulEvidence(s,actorId,e.siteId)?.id},api);
    if(!q.ok)return q.reason||q.message;
    if(!humanFrontCanSpend(s,actorId,d.cost+q.cost))return 'Keep enough actual supply for both preparation and the existing safe civilian departure.';
  }

  const response=observedHumanResponse(e,kind,actorId),offense=['strike','interdict','clearance','rescue'].includes(kind);
  if(offense&&(response.overwhelming||response.desiredBodies>humanFrontSourceCapacity(s,source)))return 'The counted defenders exceed this source’s sustainable force. Protect civilians or choose a less defended witnessed junction instead.';
  const operatingSupply=offense?response.support:0;
  if(!humanFrontCanSpend(s,actorId,d.cost+operatingSupply))return 'Rebuild the operating reserve and the whole promised attack supply before buying another preparation.';
  return bank(s, actorId).biomass < d.cost ? 'The existing civic treasury cannot pay this preparation.' : '';
}
export function livingConflictPrepareHuman(s, { actorId, kind, observationId, sourceId }, api = {}) {
  const m = state(s); if (!m || m.plans.length >= R.planLimit) return no('The bounded adaptive plan record is unavailable or full.');
  const e = m.observations.find(e => e.id === observationId), source = at(s, sourceId), reason = humanPlanReason(s, kind, actorId, e, source, api); if (reason) return no(reason);
  const d = ADAPTATIONS[kind], treasury = bank(s, actorId); treasury.biomass -= d.cost; treasury.spent = (treasury.spent || 0) + d.cost;
  const p = { id: `lp${++m.serial}`, actorId, kind, observationId: e.id, sourceId: source.id, siteId: e.siteId, evidenceId: ['evacuation', 'strike', 'interdict', 'clearance', 'rescue'].includes(kind) ? harmfulEvidence(s, actorId, e.siteId).id : null, cost: d.cost, duration: d.duration, progress: 0, startedAt: now(s), endedAt: null, status: 'preparing', resultId: null, reason: '' };
  m.plans.push(p); if (p.evidenceId && playerPresent(s,p.siteId)) note(s,api,`${bank(s,actorId)?.name || actorId} broadcasts a warning at ${at(s,p.siteId).name}: ${d.name.toLowerCase()} is being prepared. Their supplies and formations must still reach the objective.`); return yes('The institution pays for a bounded response to what it actually witnessed.', { planId: p.id });
}
function humanObjectiveAuthority(s, j, api) {
  const p = rows(state(s)?.plans).find(p => p.id === j.adaptationId), e = rows(state(s)?.observations).find(e => e.id === p?.observationId);
  if (!p || !offensivePlan(p) || p.actorId !== j.actorId || p.sourceId !== j.sourceId || p.siteId !== j.targetId || p.cost !== ADAPTATIONS[p.kind].cost || p.progress !== p.duration || !['ready', 'committed'].includes(p.status) || j.kind !== planObjective(p)) return 'A human strike needs its exact paid and completed local observation plan.';
  if (objectives(s).some(o => o.id !== j.id && o.adaptationId === p.id)) return 'This paid observation already committed its one supplied operation.';
  if (!fresh(s, e) || !humanAgendaObserver(s, j.actorId, j.targetId) || distributedBodyOperatingCount(s, at(s, j.targetId), 'veil') > 0) return 'The institution lacks a fresh actual view of this exposed target.';
  if (bank(s, j.actorId)?.treaty || !(bank(s, j.actorId)?.relation < -20) || j.kind !== 'rescue' && !at(s, j.targetId)?.owned) return 'The hostile target or authority changed; the exact human strike cannot be silently retargeted.';
  if (j.kind === 'organ' && !e.targets.some(t => t.organId === j.organId && same(t.organCosts, j.organCosts))) return 'The target is not the exact exterior anatomy in this paid actor-local report.';
  if (j.kind === 'clearance' && !j.clearanceTargets.every(t => e.targets.some(v => v.organId === t.organId && same(v.organCosts, t.organCosts)))) return 'Clearance cannot retarget anatomy absent from its paid report.';
  if (j.kind === 'rescue' && !rescueTargets(s, j.actorId, api).some(t => t.raidId === j.raidId && t.targetId === j.targetId)) return 'The paid recovery plan no longer has a witnessed captive cohort here.';
  if (j.kind === 'sever' && !e.connections.some(c => c.toId === j.connectionId)) return 'The connection was not actually observed in this institution’s paid local report.';
  if (typeof api.livingConflictWithdrawOperation !== 'function') return 'This human operation cannot withdraw safely yet.';
  return '';
}
// Quote and paid reinforcement must count the same usable formation. A local
// standing guard still owns its bodies; it cannot satisfy an escort shortfall.
function humanLaunchGroups(s, p) {
  return groupsAvailable(s, p.actorId, null, p.sourceId).filter(g => g.readiness >= .35 && g.capital.length && !['scout', 'envoy'].includes(g.formId));
}
/** Read-only candidate. Unavailable or standing formations are never freed. */
function humanLaunchAvailableQuote(s, planId, api = {}) {
  const p = rows(state(s)?.plans).find(p => p.id === planId), e = rows(state(s)?.observations).find(e => e.id === p?.observationId);
  if (!p || !offensivePlan(p) || p.status !== 'ready' || p.progress !== p.duration || !e) return no('Choose a completed, paid human observation plan waiting for its native force commitment.');
  if (objectives(s).some(j => j.adaptationId === p.id)) return no('This exact paid plan already has its native operation.');
  const gs = humanLaunchGroups(s, p);
  if (!gs.length) return no('No available formation is here. Standing guards must be released from their current duties first.');
  const kind = planObjective(p), target = observedOrganTarget(e,s), connection = observedConnectionTarget(s,e);
  if (kind === 'organ' && !target || kind === 'sever' && !connection) return no('The exact paid report has no exposed target for this objective.');
  const captive = kind === 'rescue' ? rescueTargets(s, p.actorId, api).find(t => t.targetId === p.siteId) : null;
  if (kind === 'rescue' && !captive) return no('The paid report has no currently witnessed captive group.');
  if (kind === 'rescue' && (api.swarmRaidRescueCapacity?.(s,captive.raidId,gs.map(g=>g.id)) ?? sum(gs.map(g => g.capital.length)) * 40) < captive.count) return no('The local paid formation cannot escort this whole observed captive cohort.');
  const response=observedHumanResponse(e,p.kind,p.actorId);
  if(sum(gs.map(g=>g.capital.length))<response.desiredBodies)return no('The paid local report calls for more surviving formations before this defended objective can be attempted.');
  const support=response.support;
  if(!humanFrontCanSpend(s,p.actorId,support,{commitment:true}))return no('Keep the operating reserve while funding this exact offensive commitment.');
  const payload = { sourceId: p.sourceId, targetId: p.siteId, adaptationId: p.id, groupIds: gs.map(g => g.id), support, withdrawAt: humanTheaterDoctrine(s,p.sourceId).withdrawAt, ...(kind === 'organ' ? { organId: target.organId, observedOrganCosts: target.organCosts } : kind === 'clearance' ? { clearanceTargets: e.targets.filter(t => peripheral.includes(t.organId)).slice(0, 2) } : kind === 'rescue' ? { raidId: captive.raidId, receivingSiteId: p.sourceId } : { connectionId: connection.toId }) };
  return objectiveQuote(s, kind, payload, api, p.actorId);
}
/** A read-only quote may simulate the native release of one unbound local
 * standing guard. Neither quote nor preparation mutates a real reservation. */
export function livingConflictHumanLaunchQuote(s, planId, api = {}) {
  const direct = humanLaunchAvailableQuote(s, planId, api);
  if (direct.ok) return direct;
  const p = rows(state(s)?.plans).find(p => p.id === planId);
  if (!p || !offensivePlan(p) || p.status !== 'ready') return direct;
  if (typeof api.livingConflictStandingGuardReason !== 'function' || typeof api.livingConflictReleaseStandingGuard !== 'function') return direct;
  const candidates = rows(s.forces?.operations).filter(o => o.actorId === p.actorId && o.kind === 'defend' && o.status === 'holding' && o.sourceId === p.sourceId && o.targetId === p.sourceId && !o.livingObjectiveId && !objectives(s).some(j => j.operationIds.includes(o.id)));
  let why = direct.message;
  for (const o of candidates) {
    const proposal = { planId: p.id, actorId: p.actorId, sourceId: p.sourceId, targetId: p.siteId, operationId: o.id, groupIds: [...o.groupIds] };
    if (!proposal.groupIds.length || proposal.groupIds.some(id => { const g = rows(s.forces?.groups).find(g => g.id === id); return !g || g.actorId !== p.actorId || g.operationId !== o.id || !localGroup(g, p.sourceId) || !g.capital.length; })) continue;
    const blocked = api.livingConflictStandingGuardReason(s, proposal); if (blocked) { why = blocked; continue; }
    const probe = structuredClone(s), quiet = { ...api, note: () => {} }, released = api.livingConflictReleaseStandingGuard(probe, proposal);
    if (!released?.ok || live(operation(probe, o.id))) { why = released?.message || 'This standing guard cannot leave its current duty.'; continue; }
    const q = humanLaunchAvailableQuote(probe, planId, quiet); if (!q.ok) { why = q.message; continue; }
    const quoted = structuredClone(q), launch = beginObjective(probe, q, quiet); if (!launch.ok) { why = launch.message; continue; }
    return { ...quoted, redeployment: proposal };
  }
  return no(why);
}
/** Internal actor decision, never a player command. Native launch still owns
 * reservations, actual field supply, movement and all combat/casualty effects. */
export function livingConflictLaunchHuman(s, planId, api = {}) {
  const q = livingConflictHumanLaunchQuote(s, planId, api); if (!q.ok) return q;
  if (q.redeployment) {
    const why = api.livingConflictStandingGuardReason(s, q.redeployment); if (why) return no(why);
    const released = api.livingConflictReleaseStandingGuard(s, q.redeployment);
    if (!released?.ok || live(operation(s, q.redeployment.operationId))) throw new Error('A fully preflighted native standing-guard release changed within one synchronous transaction.');
  }
  const result = beginObjective(s, q, api); if (!result.ok) return result;
  const p = state(s).plans.find(p => p.id === planId); p.status = 'committed'; p.resultId = result.objectiveId; p.reason = 'Existing paid formations and their real supply are committed to the exact witnessed objective.';
  return result;
}
function finishHuman(s, p, status, reason) { p.status = status; p.endedAt = now(s); p.reason = reason; }
function recruitResponseShortfall(s, p, api) {
  if (now(s) < state(s).nextDecisionAt || typeof api.recruit !== 'function' || !civicSource(s,p.actorId,at(s,p.sourceId))) return;
  const e=state(s).observations.find(e=>e.id===p.observationId);
  if (!fresh(s,e) || !humanAgendaObserver(s,p.actorId,p.siteId)) return;
  const captive=p.kind==='rescue'?rescueTargets(s,p.actorId,api).find(t=>t.targetId===p.siteId):null;
  const local=rows(s.forces?.groups).filter(g=>g.actorId===p.actorId&&localGroup(g,p.sourceId)&&!['scout','envoy'].includes(g.formId));
  const available=humanLaunchGroups(s,p),bodies=sum(available.map(g=>g.capital.length));
  const capacity=captive?(api.swarmRaidRescueCapacity?.(s,captive.raidId,available.map(g=>g.id))??bodies*40):0;
  const required=observedHumanResponse(e,p.kind,p.actorId).desiredBodies;
  const shortfall=bodies<required||p.kind==='rescue'&&!!captive&&capacity<captive.count;
  // One native treasury-paid formation per normal decision. No remote release,
  // invented vehicles or regional multiplier; real raid capacity owns scale.
  if (shortfall&&sum(local.map(g=>g.capital.length))<32&&!humanFrontRecruitReason(s,p.actorId,at(s,p.sourceId),70)) api.recruit(s,p.actorId,at(s,p.sourceId),'warden',api);
}
function tickHuman(s, dt, api) {
  const m = state(s);
  for (const p of m.plans.filter(p => ['preparing', 'ready', 'committed'].includes(p.status))) {
    const source = at(s, p.sourceId), e = m.observations.find(e => e.id === p.observationId);
    if (p.status === 'committed') {
      const native = offensivePlan(p) ? objectives(s).find(j => j.id === p.resultId) : p.kind === 'evacuation' ? rows(s.humanAgendas?.plans).find(q => q.id === p.resultId) : rows(s.institutions?.projects).find(q => q.id === p.resultId);
      if (!native) finishHuman(s, p, 'interrupted', 'The exact native result no longer exists; no replacement was invented.');
      else if (offensivePlan(p) || p.kind === 'evacuation' ? native.status === 'completed' : native.status === 'active') finishHuman(s, p, 'completed', 'The separately paid native outcome completed with its actual resources and rights.');
      else if (offensivePlan(p) || p.kind === 'evacuation' ? native.status === 'interrupted' : !['building', 'suspended'].includes(native.status)) finishHuman(s, p, 'interrupted', 'The native commitment ended. Its actual costs, arrivals and losses remain.');
      continue;
    }
    if (!civicSource(s, p.actorId, source)) { finishHuman(s, p, 'interrupted', 'The actual preparation source lost independent operating capacity. Paid planning remains spent.'); continue; }
    if (p.kind === 'rescue' && humanAgendaObserver(s, p.actorId, p.siteId) && !rescueTargets(s, p.actorId, api).some(t => t.targetId === p.siteId)) { finishHuman(s, p, 'interrupted', 'The witnessed captives left this preparation’s exact location. Its cost remains spent; recovery elsewhere requires a new paid plan.'); continue; }
    if (!fresh(s, e)) { finishHuman(s, p, 'interrupted', 'The original paid report expired before commitment. Its preparation remains spent; a new witnessed situation needs a new plan.'); continue; }
    const latest=m.observations.filter(x=>x.actorId===p.actorId&&x.siteId===p.siteId).at(-1);
    if(offensivePlan(p)&&latest!==e&&fresh(s,latest)&&(latest.forceProfile?.strength||0)>(e?.forceProfile?.strength||0)+EPS){finishHuman(s,p,'interrupted','Newly witnessed defenders exceed the original paid estimate. Preserve survivors and prepare a fresh local response rather than launch the old assault.');continue;}
    if (!humanAgendaObserver(s, p.actorId, p.siteId)) { p.reason = 'Waiting for a fresh report from this institution’s actual local witnesses.'; continue; }
    if (p.kind === 'interface' && !humanAgendaAccess(s, p.actorId, p.siteId)) { p.reason = 'The inspected local interface permission is no longer in force.'; continue; }
    p.reason = ''; p.progress = Math.min(p.duration, p.progress + dt * Math.min(1, source.industry / 4));
    if (p.progress + EPS < p.duration) continue;
    if (p.kind === 'protection') { finishHuman(s, p, 'completed', 'The paid preparation can request more supplied protection from the ordinary force owner while this local report remains current.'); continue; }
    p.status = 'ready';
    if (offensivePlan(p)) { const result = livingConflictLaunchHuman(s, p.id, api); if (!result.ok) { p.reason = result.message; recruitResponseShortfall(s,p,api); } continue; }
    if (p.kind === 'evacuation') {
      const before = new Set(rows(s.humanAgendas?.plans).map(q => q.id));
      const result = humanAgendasAction(s, 'life-human-plan-start', { actorId: p.actorId, kind: 'evacuate', siteId: p.siteId, sourceId: p.sourceId, evidenceId: p.evidenceId }, api);
      if (!result?.ok) { p.reason = result?.message || 'The exact native civilian route is not yet eligible or funded.'; continue; }
      const native = rows(s.humanAgendas?.plans).find(q => !before.has(q.id) && q.actorId === p.actorId && q.kind === 'evacuate');
      if (!native) throw new Error('Adaptive evacuation must bind the actual newly paid human departure plan.');
      p.resultId = native.id; p.status = 'committed'; continue;
    }
    if (typeof api.institutionResidentProject !== 'function') { p.reason = 'The native civic investment owner is unavailable.'; continue; }
    const result = api.institutionResidentProject(s, p.actorId, alternatives[p.actorId], p.sourceId, api);
    if (!result?.ok) { p.reason = result?.message || 'The existing civic treasury or rights cannot fund this independent asset yet.'; continue; }
    const native = rows(s.institutions?.projects).find(q => q.id === result.projectId);
    if (!native || native.actorId !== p.actorId || native.siteId !== p.sourceId || native.joint || !(native.paid?.institution > 0)) throw new Error('An adaptive civic asset must identify its exact independently funded native project.');
    p.resultId = native.id; p.status = 'committed';
  }
}
/** Apply to an existing native strategy, after its own evidence and sovereignty
 * gates. This is only a funded request; normal recruitment/support still pay. */
export function livingConflictHumanStrategy(s, actorId, base) {
  if (!base) return base;
  const p = rows(state(s)?.plans).filter(p => p.actorId === actorId && p.kind === 'protection' && p.status === 'completed' && p.sourceId === base.sourceId && (p.siteId === base.targetId || base.kind === 'defend' && p.sourceId === base.targetId)).at(-1);
  const e = rows(state(s)?.observations).find(e => e.id === p?.observationId), latest = rows(state(s)?.observations).filter(e => e.actorId === actorId && e.siteId === p?.siteId).at(-1);
  if (!p || !fresh(s, e) || latest !== e || !civicSource(s, actorId, at(s, p.sourceId))) return base;
  const extra = Math.min(2, Number(e.capabilities.includes('shell')) + Number(e.capabilities.some(id => ['nursery', 'mobile_nursery', 'armed-groups'].includes(id))));
  return { ...base, desiredGroups: Math.max(1, base.desiredGroups || 1) + extra, support: Math.min(2000, (base.support || 40) + extra * 20), withdrawAt: Math.max(base.withdrawAt || .5, .6) };
}
export function livingConflictTick(s, forecast = {}, dt = 0, api = {}) {
  const m = state(s); if (!m || s.ending || s.event || !finite(dt) || dt <= 0) return;
  const elapsed = Math.min(dt, Math.max(0, now(s) - m.lastTickAt)); if (!elapsed) return; m.lastTickAt = now(s);
  tickObjectives(s, api); tickWork(s, forecast, elapsed, api); tickHuman(s, elapsed, api);
  if (now(s) < m.nextDecisionAt || (s.campaign?.act || 1) < 3) return;
  m.nextDecisionAt = now(s) + R.decisionInterval; observeLivingConflict(s, api);
  for (const c of m.cuts.filter(c => c.status === 'severed')) { const owner = at(s, c.fromId)?.owner; if (owner && at(s, c.toId)?.owner === owner) livingConflictRepairHuman(s, owner, c.id); }
  for (const actorId of ['directorate', 'cities', 'combine', 'renewal']) {
    if (!bank(s, actorId)) continue;
    const captiveSites = new Set(rescueTargets(s,actorId,api).map(t=>t.targetId));
    const candidates = m.observations.filter(e => e.actorId === actorId && fresh(s, e)).sort((a, b) => Number(captiveSites.has(b.siteId))-Number(captiveSites.has(a.siteId)) || (s.predatoryFinale?.current?.status==='committed' ? Number(b.siteId===s.predatoryFinale.current.siteId)-Number(a.siteId===s.predatoryFinale.current.siteId) : 0) || Number(!!harmfulEvidence(s,actorId,b.siteId))-Number(!!harmfulEvidence(s,actorId,a.siteId)) || b.lastSeenAt - a.lastSeenAt || b.observedAt - a.observedAt);
    let started = false;
    for (const e of candidates) {
      const source = rows(s.sites).find(t => civicSource(s, actorId, t) && (t.id === e.siteId || rows(t.neighbors).includes(e.siteId))); if (!source) continue;
      const kinds = observedHumanPriorities(s, actorId, e, {harmful:!!harmfulEvidence(s, actorId, e.siteId),access:!!humanAgendaAccess(s, actorId, e.siteId),captives:captiveSites.has(e.siteId)});
      for (const kind of kinds) if (!humanPlanReason(s, kind, actorId, e, source, api)) { started = livingConflictPrepareHuman(s, { actorId, kind, observationId: e.id, sourceId: source.id }, api).ok; break; }
      if (started) break;
    }
  }
}
/** User projections never turn map discovery into access to another actor's
 * private plans, military budget, or knowledge of anatomy. */
export function livingConflictView(s, api = {}, draft = {}) {
  const m = state(s), known = id => !!at(s, id)?.discovered;
  const present = id => playerPresent(s, id);
  const disclosed = (family, row, siteId = row.siteId || row.targetId || row.fromId) => api.livingConflictHumanDisclosure?.(s, { family, id: row.id, actorId: row.actorId || row.ownerId, siteId }) === true;
  const visibleOperation = o => !!o && (api.livingConflictOperationVisible?.(s, o) === true || present(o.targetId) && rows(s.forces?.groups).some(g => g.actorId === o.actorId && o.groupIds.includes(g.id) && localGroup(g, o.targetId)));
  const current = objectives(s).filter(j => j.actorId === 'player' || j.operationIds.some(id => visibleOperation(operation(s, id)))).map(j => {
    const ops = j.operationIds.map(id => operation(s, id)).filter(Boolean), native = rows(s.strategicOperations?.jobs).find(p => p.id === j.nativeJobId);
    if (j.actorId !== 'player') return { id: j.id, kind: j.kind, actorId: j.actorId, name: objective(j.kind).name, targetId: j.targetId, targetName: at(s, j.targetId)?.name || j.targetId, goal: objective(j.kind).goal, status: j.status, sourceId: null, sourceName: 'Unidentified support', supportRemaining: null, progress: null, survivorGroups: null, groupIds: [], targetGroupIds: [], organCosts: [], reason: 'A physically witnessed human formation is pursuing this local objective. Its private preparation and reserves are not visible.', cancelReason: 'This institution commands its own forces.' };
    return { ...structuredClone(j), name: objective(j.kind).name, goal: objective(j.kind).goal, sourceName: at(s, j.sourceId)?.name || j.sourceId, targetName: at(s, j.targetId)?.name || j.targetId, supportRemaining: sum(ops.map(o => o.support)), progress: native ? native.progress / native.duration : ops.length ? Math.min(...ops.map(o => o.progress / o.duration)) : j.status === 'completed' ? 1 : 0, survivorGroups: rows(s.forces?.groups).filter(g => [...j.groupIds, ...j.targetGroupIds].includes(g.id)).length, cancelReason: ongoing(j) ? '' : 'This objective has ended.' };
  });
  const sources = rows(s.sites).filter(t => !localAuthority(s, t, api));
  const picker = {
    sources: sources.map(t => ({ id: t.id, name: t.name })),
    targets: rows(s.sites).filter(t => t.discovered).map(t => ({ id: t.id, name: t.name })),
    groups: sources.flatMap(t => groupsAvailable(s, 'player', null, t.id).filter(g => g.readiness >= .35).map(g => ({ id: g.id, siteId: t.id, siteName: t.name, name: String(g.formId || 'Local formation').replaceAll('_', ' '), bodies: g.capital.length, readiness: g.readiness }))),
    organs: rows(s.sites).filter(t => !t.owned && targetVisible(s, t, api)).flatMap(t => Object.keys(t.organs || {}).filter(id => !['heart', 'stellar_heart'].includes(id) && distributedBodyOperatingCount(s, t, id) > 0 && rows(t.organCosts?.[id]).length).map(id => ({ siteId: t.id, siteName: t.name, organId: id, name: id.replaceAll('_', ' ') }))),
    connections: rows(s.sites).filter(t => targetVisible(s, t, api)).flatMap(t => rows(t.neighbors).map(id => at(s, id)).filter(other => targetVisible(s, other, api) && physicalEdge(s, t, other)).map(other => ({ targetId: t.id, connectionId: other.id, name: `${t.name} ↔ ${other.name}` }))),
    departures: ['human', 'institution', 'incorporation'].flatMap(system => {
      const list = system === 'human' ? s.humanAgendas?.plans : system === 'institution' ? s.institutions?.projects : s.hungerIncorporation?.jobs;
      return rows(list).map(p => ({ p, d: departure(s, { system, id: p.id }) })).filter(({ p, d }) => d?.status === 'active' && known(d.sourceId) && known(d.targetId) && (system !== 'human' && sources.some(t => t.id === d.sourceId) || api.livingConflictDepartureVisible?.(s, { system, id: p.id }) === true)).map(({ p, d }) => ({ system, id: p.id, sourceId: d.sourceId, targetId: d.targetId, name: `${at(s, d.sourceId).name} → ${at(s, d.targetId).name}` }));
    }),
  };
  return { picker, warnings:rows(m?.plans).filter(p=>p.evidenceId && playerPresent(s,p.siteId) && ['preparing','ready','committed'].includes(p.status)).map(p=>({siteId:p.siteId,siteName:at(s,p.siteId).name,description:`Human authorities publicly warn that ${ADAPTATIONS[p.kind].name.toLowerCase()} is being prepared. The warning does not reveal their reserve, force strength or exact target anatomy.`,status:p.status==='committed'?'Deployment announced':'Preparation announced'})), visible: !!m && ((s.campaign?.act || 1) >= 2 || ruins(s).some(r => r.ownerId === 'player')), recordedSince: m?.createdAt ?? null, objectives: current, options: OBJECTIVES.map(d => ({ ...d, ...livingConflictQuote(s, d.id, draft, api) })), retainedMaterial: livingConflictHeld(s),
    ruins: ruins(s).filter(r => known(r.siteId) && (r.ownerId === 'player' || disclosed('ruin', r))).map(r => ({ ...structuredClone(r), siteName: at(s, r.siteId).name, salvage: workQuote(s, 'salvage', { id: r.id }, api), restore: workQuote(s, 'restore', { id: r.id }, api) })),
    cuts: rows(m?.cuts).filter(c => known(c.fromId) && known(c.toId) && (c.actorId === 'player' || present(c.fromId) && present(c.toId) || disclosed('cut', c))).map(c => {
      const observed = present(c.fromId) && present(c.toId) || disclosed('cut', c);
      return observed ? { ...structuredClone(c), fromName: at(s, c.fromId).name, toName: at(s, c.toId).name, current: true, repair: workQuote(s, 'repair', { id: c.id }, api) } : { id: c.id, fromId: c.fromId, toId: c.toId, fromName: at(s, c.fromId).name, toName: at(s, c.toId).name, createdAt: c.createdAt, status: 'unconfirmed', reportedStatus: 'severed', current: false, repair: no('Observe the actual endpoints before relying on their present condition.') };
    }),
    work: rows(m?.work).filter(j => j.actorId === 'player' || disclosed('work', j)).map(j => j.actorId === 'player' ? { ...structuredClone(j), siteName: at(s, j.siteId).name, remainingMaterial: Math.max(0, j.amount - j.delivered), progressFraction: j.progress / j.duration } : { id: j.id, kind: j.kind, actorId: j.actorId, siteId: j.siteId, siteName: at(s, j.siteId).name, status: j.status, description: 'The civic institution has publicly disclosed its locally funded repair work.' }),
    observations: rows(m?.observations).filter(e => disclosed('observation', e)).map(e => ({ id: e.id, actorId: e.actorId, siteId: e.siteId, observedAt: e.observedAt, lastSeenAt: e.lastSeenAt, capabilities: [...e.capabilities], age: now(s) - e.lastSeenAt, current: fresh(s, e) })),
    plans: rows(m?.plans).filter(p => disclosed('plan', p)).map(p => ({ id: p.id, actorId: p.actorId, kind: p.kind, name: ADAPTATIONS[p.kind].name, siteId: p.siteId, siteName: at(s, p.siteId).name, status: p.status, description: ADAPTATIONS[p.kind].description, reason: p.status === 'ready' && offensivePlan(p) ? 'The institution is still preparing a separately supplied native force commitment; already assigned guards are not automatically released.' : 'The institution has announced this bounded preparation. Supplies and available troops still have to be paid and deployed; its private budget and exact anatomy reports remain hidden.' })) };
}
/** Restore is strict, prospective, and never replays losses or credits material.
 * Missing state is allowed only when the engine explicitly marks a legacy save. */
export function restoreLivingConflict(raw, s, api = {}, legacy = false) {
  if (raw === undefined || raw === null) { if (legacy) return createLivingConflict(s); throw new Error('The prospective conflict record is missing.'); }
  const fail = () => { throw new Error('The objective, witnessed adaptation or retained-material record is malformed.'); };
  const shape = (v, keys) => { if (!v || typeof v !== 'object' || Array.isArray(v) || !same(Object.keys(v).sort(), keys.split(' ').sort())) fail(); };
  const num = (v, max = 1e12) => { if (!finite(v, max)) fail(); };
  const integer = (v, max = 1e12) => { num(v, max); if (!Number.isSafeInteger(v)) fail(); };
  const site = id => { if (!at(s, id)) fail(); };
  const str = (v, max = 1000, empty = true) => { if (typeof v !== 'string' || v.length > max || !empty && !v.length) fail(); };
  const choice = (v, choices) => { if (!choices.includes(v)) fail(); };
  const list = (v, limit) => { if (!Array.isArray(v) || v.length > limit) fail(); };
  const time = v => num(v, now(s));
  const finishedTime = j => { time(j.startedAt); if (j.startedAt < raw.createdAt) fail(); if (j.endedAt !== null) { time(j.endedAt); if (j.endedAt < j.startedAt) fail(); } };
  shape(raw, 'version serial createdAt lastTickAt nextDecisionAt objectives cuts ruins work observations plans');
  if (raw.version !== 1) fail(); integer(raw.serial, 1e9); time(raw.createdAt); time(raw.lastTickAt); if (raw.lastTickAt < raw.createdAt) fail(); num(raw.nextDecisionAt, now(s) + R.decisionInterval); if (raw.nextDecisionAt < raw.createdAt) fail();
  list(raw.objectives, R.objectiveLimit); list(raw.cuts, R.objectiveLimit); list(raw.ruins, R.ruinLimit); list(raw.work, R.workLimit); list(raw.observations, R.observationLimit); list(raw.plans, R.planLimit);
  const ids = new Set(), nativeOps = new Set(), lossSources = new Set(), assignments = new Set();
  const id = (v, prefix) => { str(v, 80, false); const n = Number(v.match(new RegExp(`^${prefix}([1-9]\\d*)$`))?.[1]); if (!n || n > raw.serial || ids.has(v)) fail(); ids.add(v); };
    for (const r of raw.ruins) {
    shape(r, 'id siteId ownerId sourceKind sourceId occurredAt removed retained irreversible remaining recovered restored organId organCapital'); id(r.id, 'lr'); site(r.siteId); str(r.ownerId, 80, false); if (!knownActor(s, r.ownerId)) fail(); str(r.sourceId, 250, false); time(r.occurredAt); if (r.occurredAt < raw.createdAt) fail();
    choice(r.sourceKind, ['branch', 'organ', 'infrastructure', 'group', 'supply']);
    const key = `${r.sourceKind}:${r.sourceId}`; if (lossSources.has(key)) fail(); lossSources.add(key);
    for (const k of ['removed', 'retained', 'irreversible', 'remaining', 'recovered', 'restored', 'organCapital']) num(r[k]);
    if (r.removed <= 0 || Math.abs(r.retained + r.irreversible - r.removed) > EPS || Math.abs(r.remaining + r.recovered + r.restored - r.retained) > EPS) fail();
    if (r.sourceKind === 'organ') { str(r.organId, 80, false); if (!Object.hasOwn(at(s, r.siteId).organs || {}, r.organId)) fail(); if (r.organCapital !== r.removed) fail(); }
    else if (r.organId !== null || r.organCapital !== 0 || r.restored !== 0) fail();
  }
  for (const j of raw.objectives) {
    shape(j, 'id kind actorId adaptationId sourceId targetId connectionId organId organCosts departure groupIds targetGroupIds support targetSupport withdrawAt operationIds nativeJobId startedAt endedAt status resultId moved reason' + (j.kind === 'clearance' ? ' clearanceTargets clearanceRuins' : j.kind === 'rescue' ? ' raidId receivingSiteId' : ''));
    if (['clearance', 'rescue'].includes(j.kind) && j.actorId === 'player') fail();
    if (j.kind === 'clearance') {
      list(j.clearanceTargets, 2); if (j.clearanceTargets.length !== 2 || new Set(j.clearanceTargets.map(t => t.organId)).size !== 2) fail();
      for (const t of j.clearanceTargets) { shape(t, 'organId organCosts'); choice(t.organId, peripheral); list(t.organCosts, 1000); if (!t.organCosts.length) fail(); for (const c of t.organCosts) { num(c); if (c <= 0) fail(); } }
      list(j.clearanceRuins, 2); if (new Set(j.clearanceRuins).size !== j.clearanceRuins.length) fail();
      for (const id of j.clearanceRuins) { const r = raw.ruins.find(r => r.id === id); if (!r || r.sourceKind !== 'organ' || r.siteId !== j.targetId || !j.clearanceTargets.some(t => t.organId === r.organId && r.sourceId === `organ-${j.id}-${t.organId}` && r.organCapital === t.organCosts.at(-1))) fail(); }
      if (j.resultId !== (j.clearanceRuins[0] || null)) fail();
    }
    if (j.kind === 'rescue') { str(j.raidId, 80, false); site(j.receivingSiteId); } id(j.id, 'lo'); choice(j.kind, OBJECTIVES.map(d => d.id)); if (j.actorId !== 'player' && !bank(s, j.actorId)) fail(); if (j.actorId === 'player' ? j.adaptationId !== null : !text(j.adaptationId, 80)) fail(); site(j.sourceId); site(j.targetId); finishedTime(j); str(j.reason);
    choice(j.status, ['active', 'completed', 'interrupted']); if (ongoing(j) !== (j.endedAt === null)) fail();
    for (const ids of [j.groupIds, j.targetGroupIds, j.operationIds]) { list(ids, 2000); if (new Set(ids).size !== ids.length) fail(); for (const v of ids) str(v, 80, false); }
    num(j.support, 2000); num(j.targetSupport, 2000); if (j.support < 20 || j.targetSupport < 20) fail(); num(j.withdrawAt, .9); if (j.withdrawAt < .1) fail(); num(j.moved, 1e10);
    list(j.organCosts, 1000); for (const c of j.organCosts) { num(c); if (c <= 0) fail(); }
    if (j.kind === 'organ') { str(j.organId, 80, false); if (['heart', 'stellar_heart'].includes(j.organId) || !j.organCosts.length) fail(); } else if (j.organId !== null || j.organCosts.length) fail();
    if (j.kind === 'sever') { site(j.connectionId); if (!physicalEdge(s, at(s, j.targetId), at(s, j.connectionId))) fail(); } else if (j.connectionId !== null) fail();
    if (j.kind === 'evacuation') { shape(j.departure, 'system id'); choice(j.departure.system, ['human', 'institution', 'incorporation']); str(j.departure.id, 80, false); if (ongoing(j)) { const d = departure(s, j.departure); if (!d || d.sourceId !== j.sourceId || d.targetId !== j.targetId) fail(); } }
    else if (j.departure !== null) fail();
    if (j.kind === 'withdrawal') {
      str(j.nativeJobId, 80, false); if (j.operationIds.length) fail();
      const native = rows(s.strategicOperations?.jobs).find(p => p.id === j.nativeJobId), record = rows(s.strategicOperations?.records).find(p => p.id === j.nativeJobId);
      if (ongoing(j) && (!native || native.kind !== 'withdrawal' || native.sourceId !== j.sourceId || native.targetId !== j.targetId || !same(native.groupIds, j.groupIds))) fail();
      if (record && (record.sourceId !== j.sourceId || record.targetId !== j.targetId)) fail();
    } else {
      if (j.nativeJobId !== null || j.operationIds.length !== (j.kind === 'corridor' ? 2 : 1)) fail();
      for (const [i, opId] of j.operationIds.entries()) {
        if (nativeOps.has(opId)) fail(); nativeOps.add(opId); const o = operation(s, opId), spec = operationSpecs(j)[i];
        if (!o) { const n = Number(opId.match(/^o([1-9]\d*)$/)?.[1]); if (ongoing(j) || !n || n > (s.forces?.serial || 0)) fail(); }
        else if (o.groupIds.some(id => !spec.groupIds.includes(id)) || o.actorId !== j.actorId || o.kind !== spec.kind || o.sourceId !== spec.sourceId || o.targetId !== spec.siteId || o.startedAt !== j.startedAt || o.initialSupport !== spec.support || o.withdrawAt !== spec.withdrawAt || o.livingObjectiveId !== undefined && o.livingObjectiveId !== j.id) fail();
      }
    }
    if (j.resultId !== null) str(j.resultId, 80, false);
  }
  for (const c of raw.cuts) {
    shape(c, 'id objectiveId actorId fromId toId createdAt status repairedAt repairedBy'); id(c.id, 'lc'); site(c.fromId); site(c.toId); time(c.createdAt); if (!physicalEdge(s, at(s, c.fromId), at(s, c.toId))) fail();
    const j = raw.objectives.find(j => j.id === c.objectiveId); if (!j || j.kind !== 'sever' || j.actorId !== c.actorId || j.targetId !== c.fromId || j.connectionId !== c.toId || j.resultId !== c.id || c.createdAt < j.startedAt) fail();
    choice(c.status, ['severed', 'repaired']);
    if (c.status === 'severed') { if (c.repairedAt !== null || c.repairedBy !== null || raw.cuts.some(o => o !== c && o.status === 'severed' && [c.fromId, c.toId].includes(o.fromId) && [c.fromId, c.toId].includes(o.toId))) fail(); }
    else { time(c.repairedAt); if (c.repairedAt < c.createdAt) fail(); const w = raw.work.find(j => j.id === c.repairedBy); if (!w || w.kind !== 'repair' || w.cutId !== c.id || w.status !== 'completed' || w.endedAt !== c.repairedAt) fail(); }
  }
  for (const w of raw.work) {
    shape(w, 'id kind actorId siteId cutId ruinId amount fee makeup duration startedAt endedAt status progress delivered reason'); id(w.id, 'lw'); choice(w.kind, ['salvage', 'restore', 'repair']); if (w.actorId !== 'player' && (!bank(s, w.actorId) || w.kind !== 'repair')) fail(); site(w.siteId); finishedTime(w); str(w.reason); choice(w.status, ['working', 'completed', 'cancelled']); if (workLive(w) !== (w.endedAt === null)) fail();
    for (const k of ['amount', 'fee', 'makeup', 'duration', 'progress', 'delivered']) num(w[k]);
    if (w.duration <= 0 || w.progress > w.duration + EPS || w.delivered > w.amount + EPS || w.status === 'completed' && (Math.abs(w.progress - w.duration) > EPS || Math.abs(w.delivered - w.amount) > EPS)) fail();
    const r = raw.ruins.find(r => r.id === w.ruinId), c = raw.cuts.find(c => c.id === w.cutId);
    if (w.kind === 'repair') { if (!c || w.ruinId !== null || ![c.fromId, c.toId].includes(w.siteId) || w.amount !== 0 || w.delivered !== 0 || w.makeup !== 0 || w.fee !== R.repairCost || w.duration !== R.repairDuration) fail(); }
    else {
      if (!r || r.ownerId !== 'player' || w.cutId !== null || w.siteId !== r.siteId || w.amount <= 0 || w.amount > r.retained + EPS || w.startedAt < r.occurredAt) fail();
      if (w.kind === 'salvage') { if (Math.abs(w.fee - R.salvageBaseCost - w.amount * R.salvageCostRate) > EPS || w.duration !== Math.max(15, w.amount / R.salvageRate) || w.makeup !== 0 || Math.abs(w.delivered - w.amount * w.progress / w.duration) > EPS) fail(); }
      else if (!r.organId || ['heart', 'stellar_heart'].includes(r.organId) || Math.abs(w.fee - R.restoreBaseCost - r.organCapital * R.restoreCostRate) > EPS || Math.abs(w.makeup + w.amount - r.organCapital) > EPS || w.duration !== R.restoreDuration || (w.status !== 'completed' && w.delivered !== 0)) fail();
    }
    if (workLive(w)) { const key = w.cutId || w.ruinId; if (assignments.has(key)) fail(); assignments.add(key); if (r && r.remaining + EPS < w.amount - w.delivered) fail(); }
  }
  // Delivery totals are receipts, not independently editable credits.
  for (const r of raw.ruins) {
    if (Math.abs(sum(raw.work.filter(w => w.ruinId === r.id && w.kind === 'salvage').map(w => w.delivered)) - r.recovered) > EPS || Math.abs(sum(raw.work.filter(w => w.ruinId === r.id && w.kind === 'restore').map(w => w.delivered)) - r.restored) > EPS) fail();
  }
  for (const e of raw.observations) {
    shape(e, 'id actorId siteId witnessId observedAt lastSeenAt capabilities targets connections'+(Object.hasOwn(e,'forceProfile')?' forceProfile':''));
    if(e.forceProfile){shape(e.forceProfile,'bodies strength');integer(e.forceProfile.bodies,1e7);num(e.forceProfile.strength);if(e.forceProfile.bodies>0&&!e.capabilities.includes('armed-groups')||e.forceProfile.bodies===0&&e.forceProfile.strength!==0)fail();} id(e.id, 'le'); if (!bank(s, e.actorId) || !Object.hasOwn(alternatives, e.actorId)) fail(); site(e.siteId); site(e.witnessId); time(e.observedAt); time(e.lastSeenAt); if (e.observedAt < raw.createdAt || e.lastSeenAt < e.observedAt || e.siteId !== e.witnessId && !rows(at(s, e.witnessId).neighbors).includes(e.siteId)) fail();
    list(e.capabilities, CAPABILITIES.length); if (new Set(e.capabilities).size !== e.capabilities.length) fail(); for (const v of e.capabilities) choice(v, CAPABILITIES);
    list(e.targets, EXPOSED.length); if (new Set(e.targets.map(t => t.organId)).size !== e.targets.length) fail();
    for (const t of e.targets) { shape(t, 'organId organCosts'); choice(t.organId, EXPOSED); if (!e.capabilities.includes(t.organId)) fail(); list(t.organCosts, 1000); if (!t.organCosts.length) fail(); for (const cost of t.organCosts) { num(cost); if (cost <= 0) fail(); } }
    list(e.connections, rows(at(s, e.siteId).neighbors).length); if (new Set(e.connections.map(c => c.toId)).size !== e.connections.length) fail();
    for (const c of e.connections) { shape(c, 'toId witnessId'); site(c.toId); site(c.witnessId); if (!physicalEdge(s, at(s, e.siteId), at(s, c.toId)) || c.witnessId !== c.toId && !rows(at(s, c.witnessId).neighbors).includes(c.toId)) fail(); }
  }
  const plans = new Map();
  for (const p of raw.plans) {
    shape(p, 'id actorId kind observationId sourceId siteId evidenceId cost duration progress startedAt endedAt status resultId reason'); id(p.id, 'lp'); choice(p.kind, Object.keys(ADAPTATIONS)); site(p.sourceId); site(p.siteId); str(p.reason); finishedTime(p);
    const d = ADAPTATIONS[p.kind], e = raw.observations.find(e => e.id === p.observationId), key = `${p.observationId}:${p.kind}`;
    if (!e || e.actorId !== p.actorId || e.siteId !== p.siteId || p.startedAt < e.observedAt || p.startedAt > e.lastSeenAt + R.observationLifetime || !d.capabilities.some(c => e.capabilities.includes(c)) ) fail();
    const prior=plans.get(key);if(prior&&(!offensivePlan(p)||prior.endedAt===null||p.startedAt-prior.endedAt<HUMAN_FRONT_RULES.retryAfter))fail();plans.set(key,p);
    if (p.cost !== d.cost || p.duration !== d.duration) fail(); num(p.progress, p.duration); choice(p.status, ['preparing', 'ready', 'committed', 'completed', 'interrupted']); if (['completed', 'interrupted'].includes(p.status) !== (p.endedAt !== null)) fail(); if (['ready', 'committed', 'completed'].includes(p.status) && p.progress !== p.duration) fail();
    if (offensivePlan(p) || p.kind === 'evacuation') { const evidence = rows(s.humanAgendas?.evidence).find(e => e.id === p.evidenceId); if (!evidence || evidence.actorId !== p.actorId || evidence.siteId !== p.siteId || !['death', 'devouring', 'custody', 'ecological'].includes(evidence.kind)) fail(); }
    else if (p.evidenceId !== null) fail();
    if (p.resultId !== null) { str(p.resultId, 80, false); const native = rows(offensivePlan(p) ? raw.objectives : p.kind === 'evacuation' ? s.humanAgendas?.plans : s.institutions?.projects).find(q => q.id === p.resultId); if (p.status === 'committed' && !native) fail(); if (native && (native.actorId !== p.actorId || (native.sourceId || native.siteId) !== p.sourceId || native.startedAt < p.startedAt)) fail(); }
    if (p.kind === 'protection' && p.resultId !== null || p.kind !== 'protection' && ['committed', 'completed'].includes(p.status) && p.resultId === null) fail();
  }
  for (const j of raw.objectives.filter(j => j.actorId !== 'player')) {
    const p = raw.plans.find(p => p.id === j.adaptationId), e = raw.observations.find(e => e.id === p?.observationId);
    if (!p || !offensivePlan(p) || p.resultId !== j.id || p.actorId !== j.actorId || p.sourceId !== j.sourceId || p.siteId !== j.targetId || p.startedAt > j.startedAt || p.progress !== p.duration || j.kind !== planObjective(p)) fail();
    if (j.kind === 'organ' && !e.targets.some(t => t.organId === j.organId && same(t.organCosts, j.organCosts)) || j.kind === 'sever' && !e.connections.some(c => c.toId === j.connectionId) || j.kind === 'clearance' && !j.clearanceTargets.every(t => e.targets.some(v => v.organId === t.organId && same(v.organCosts, t.organCosts)))) fail();
    if (raw.objectives.some(o => o !== j && o.adaptationId === j.adaptationId)) fail();
  }
  // Every still-live native special operation must have exactly one real owner.
  for (const o of rows(s.forces?.operations).filter(o => live(o) && ['sever', 'organ'].includes(o.kind))) if (!raw.objectives.some(j => ongoing(j) && j.operationIds.includes(o.id))) fail();
  return structuredClone(raw);
}
