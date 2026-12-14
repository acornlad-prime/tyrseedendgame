import { territorialAccess, daughterAt, canTransit, agreementAccess } from './governance.js';
import { groupsAvailable, withdrawNegotiatedOperation } from './forces.js';
import { BLOCS } from './world-content.js';
import { CONFLICT_OBJECTIVES, CONFLICT_PROOF_SECONDS, CONFLICT_TRUCE_SECONDS } from './evolution-conflicts-content.js';

const at = (s, id) => s.sites.find(x => x.id === id);
const rows = s => s.evolutionConflicts?.records || [];
const activeOperation = o => o && ['moving', 'fighting', 'holding'].includes(o.status);
const terminal = c => ['settled', 'failed', 'declined'].includes(c.status);
const operation = (s, id) => s.forces.operations.find(o => o.id === id);
const threats = (s, id) => s.forces.operations.filter(o => activeOperation(o) && o.actorId !== 'player' && o.kind !== 'defend' && o.targetId === id);
const central = (s, x, api = {}) => x?.owned && !x.ruined && x.health > 0 && x.owner !== 'sibling' && !daughterAt(s, x) && !api.authorityReason?.(s, x);
const nurseryCapital = x => ['nursery', 'mobile_nursery'].reduce((n, id) => n + (x?.organCosts?.[id] || []).reduce((a, b) => a + b, 0), 0);
const agreement = (s, id) => s.governance.agreements.find(a => a.id === id);
const daughter = (s, id) => s.campaign.daughters.find(d => d.id === id);
const compact = (s, id) => s.governance.agreements.find(a => a.kind === 'daughter-compact' && a.status === 'active' && a.participants.includes(id) && a.rights.transit);
const name = (s, id) => daughter(s, id)?.name || BLOCS.find(b => b.id === id)?.name || (id === 'mother' ? 'Mother' : id);
const good = (message = '', extra = {}) => ({ ok: true, message, ...extra });
const bad = message => ({ ok: false, message });
const receipt = (c, action) => c.receipts.find(r => r.action === action);
const record = (s, c, kind, text) => { s.evolutionConflicts.history.push({ conflictId: c.id, time: s.elapsed, kind, text }); if (s.evolutionConflicts.history.length > 160) s.evolutionConflicts.history.shift(); };
export const createEvolutionConflicts = () => ({ version: 1, serial: 0, records: [], history: [] });

function candidates(s) {
  if (s.campaign.act < 2) return [];
  const found = [], add = (kind, siteId, actorId, evidenceId, extra = {}) => found.push({ kind, siteId, actorId, evidenceId, sourceId: siteId, targetId: null, ...extra });
  for (const a of s.governance.agreements) if (a.kind === 'water-service' && a.status === 'breached' && at(s, 'city')?.population > 0 && at(s, 'city').owner === 'cities' && at(s, a.siteIds[0])?.discovered) add('water', a.siteIds[0], 'cities', a.id);
  for (const x of s.sites.filter(x => x.discovered && x.act <= s.campaign.act)) {
    const attacking = threats(s, x.id);
    if (x.owner === 'cities' && x.population > 0 && (attacking.length || x.id === 'metropolis' && (s.campaign.city.arrears >= 60 || ['evacuating', 'claiming'].includes(s.campaign.city.status)))) add('evacuation', x.id, 'cities', attacking[0]?.id || 'shelter-service');
    if (x.owned && nurseryCapital(x) > 0 && attacking.length) add('nursery', x.id, attacking[0].actorId, attacking[0].id);
    const o = s.forces.occupations.find(o => o.siteId === x.id && o.actorId === 'player' && s.campaign.factions[o.previousOwner]);
    if (o && x.population > 0) add('restitution', x.id, o.previousOwner, `occupation:${x.id}:${o.establishedAt}`);
    const d = daughterAt(s, x);
    if (d && !canTransit(s, x)) {
      const g = s.forces.groups.find(g => g.actorId === 'player' && !g.operationId && g.location.kind === 'site' && x.neighbors.includes(g.location.siteId) && at(s, g.location.siteId)?.owned && !daughterAt(s, g.location.siteId));
      if (g) add('passage', x.id, d.id, g.id, { sourceId: g.location.siteId, targetId: x.id });
    }
  }
  return found;
}
function discover(s, api) {
  for (const x of candidates(s)) {
    if (rows(s).length >= 48 || rows(s).some(c => c.kind === x.kind && c.siteId === x.siteId && c.actorId === x.actorId)) continue;
    const site = at(s, x.siteId), region = s.regionalDevelopment?.regions[x.siteId];
    const c = { id: `conflict-${++s.evolutionConflicts.serial}`, ...x, openedAt: s.elapsed, warnedAt: null, endedAt: null, status: 'demand', approach: null, proof: 0, truceUntil: 0,
      baseline: { population: site.population, nurseryCapital: nurseryCapital(site), infrastructure: region?.infrastructure ?? 1, ecology: region?.ecology ?? 1, reconstructed: region?.reconstructed ?? 0 },
      receipts: [], observed: { moved: 0, losses: 0 }, reason: CONFLICT_OBJECTIVES[x.kind].warning };
    rows(s).push(c); record(s, c, 'demand', `${name(s, c.actorId)}: ${CONFLICT_OBJECTIVES[c.kind].demand}`);
    api.note?.(s, `${CONFLICT_OBJECTIVES[c.kind].name}: a limited claim is now visible at ${site.name}.`, 'story');
  }
}
function addReceipt(s, c, action, referenceId, amount, sourceId = c.sourceId, targetId = c.targetId) {
  c.receipts.push({ action, referenceId, amount, sourceId, targetId, time: s.elapsed, completedAt: ['agreement-compensate', 'diplomatic-gift', 'daughter-compact'].includes(action) ? s.elapsed : null });
  c.status = 'proving'; c.proof = 0;
  record(s, c, 'funded', `The ordinary ${action.replaceAll('-', ' ')} command committed ${amount} biomass${referenceId ? ` (${referenceId})` : ''}. Its actual outcome is still required.`);
}
const mutableCollections = s => ({ projects: s.projects, institutions: s.institutions.projects, regional: s.regionalDevelopment.projects, dominion: s.dominion.jobs, operations: s.forces.operations, agreements: s.governance.agreements });
function run(s, c, action, payload, api, type, amount, fixedReference = null) {
  if (!api.command) return bad('The ordinary paid command is unavailable.');
  const collection = type && mutableCollections(s)[type], before = new Set(collection?.map(x => x.id));
  const paidBefore = s.stats.spent, result = api.command(s, action, payload);
  if (!result?.ok) return result || bad('The ordinary command could not run.');
  const fresh = type && mutableCollections(s)[type].find(x => !before.has(x.id));
  const referenceId = fixedReference || fresh?.id || result.operationId || result.projectId || null;
  addReceipt(s, c, action, referenceId, amount ?? Math.max(0, s.stats.spent - paidBefore), payload.sourceId || (action === 'group-move' ? c.sourceId : payload.siteId) || api.home?.(s)?.id || c.sourceId, fresh?.targetId || c.targetId);
  return good(result.message || 'The ordinary commitment is underway. Its outcome will be checked.', { conflictId: c.id, referenceId });
}
function truceReason(s, c, api) {
  if (c.kind !== 'nursery' || !s.campaign.factions[c.actorId]) return 'This commander is not covered by civic ceasefire terms.';
  if (!central(s, at(s, c.siteId), api) || nurseryCapital(at(s, c.siteId)) + 1e-8 < c.baseline.nurseryCapital) return 'The original nursery must still survive under your command.';
  if (!threats(s, c.siteId).some(o => o.actorId === c.actorId)) return 'The named commander has no active attack here to settle.';
  if (s.campaign.act < 3 || s.campaign.factions[c.actorId].relation < -45) return 'The commander refuses a pause while relations are below −45. A defense or ordinary diplomacy must change the situation first.';
  if (s.forces.operations.some(o => activeOperation(o) && o.actorId === 'player' && o.kind !== 'defend' && (at(s, o.targetId)?.owner === c.actorId || o.targetId === operation(s, c.evidenceId)?.sourceId))) return 'Withdraw your ongoing attacks against this institution before requesting its local pause.';
  if (s.campaign.factions[c.actorId].giftCooldown > 0) return `The diplomatic delivery route reopens in ${Math.ceil(s.campaign.factions[c.actorId].giftCooldown)} seconds.`;
  if (!api.home?.(s) || !central(s, api.home(s), api) || api.home(s).biomass < 60) return 'The primary commanded heart must pay the 60-biomass diplomatic delivery.';
  if (receipt(c, 'diplomatic-gift')) return 'This conflict already used its one paid pause; a new demand cannot reset the clock.';
  return '';
}
/** Hook into canonical operation validation. No global immunity or control transfer. */
export function evolutionConflictsOperationReason(s, spec) {
  if (spec.kind === 'defend') return '';
  const actorId = spec.actorId || 'player', targetId = spec.siteId || spec.targetId;
  for (const c of rows(s)) if (c.kind === 'nursery' && c.approach === 'truce' && c.truceUntil > s.elapsed && c.status !== 'failed' && at(s, c.siteId)?.owned && nurseryCapital(at(s, c.siteId)) + 1e-8 >= c.baseline.nurseryCapital) {
    if (actorId === c.actorId && targetId === c.siteId || actorId === 'player' && spec.sourceId === c.siteId && at(s, targetId)?.owner === c.actorId)
      return `The paid nursery pause at ${at(s, c.siteId).name} lasts ${Math.ceil(c.truceUntil - s.elapsed)} more seconds. Defensive operations remain available.`;
  }
  return '';
}

export function evolutionConflictsAction(s, action, p = {}, api = {}) {
  if (!action.startsWith('life-conflict-')) return null;
  if (s.ending || s.event) return bad('Resolve the present moment before changing a conflict.');
  const c = rows(s).find(c => c.id === p.id); if (!c) return bad('Choose an encountered conflict.');
  if (terminal(c)) return bad('This claim has already ended; its paid work and losses remain.');
  if (action === 'life-conflict-hear') {
    if (c.warnedAt !== null) return bad('These terms have already been heard.');
    c.warnedAt = s.elapsed; c.status = 'warned'; record(s, c, 'warning', CONFLICT_OBJECTIVES[c.kind].warning);
    return good('The limited objective and its warning are recorded. No force or service has changed.');
  }
  if (c.warnedAt === null) return bad('Hear the exact objective and warning before making a commitment.');
  if (action === 'life-conflict-decline') {
    if (c.truceUntil > s.elapsed) return bad('A paid pause remains binding until its stated expiry.');
    c.status = 'declined'; c.endedAt = s.elapsed; c.reason = 'The claim was left unresolved. Existing operations, damage and paid civilian work continue.'; record(s, c, 'declined', c.reason); return good(c.reason);
  }
  if (action === 'life-conflict-settle') {
    const check = evidence(s, c, api.forecast?.(s) || {}, api);
    if (c.proof < CONFLICT_PROOF_SECONDS || !check.met) return bad(check.reason || 'The exact objective has not yet been demonstrated for thirty seconds.');
    c.status = 'settled'; c.endedAt = s.elapsed; c.reason = CONFLICT_OBJECTIVES[c.kind].success;
    record(s, c, 'settled', `${c.reason}${c.observed.moved ? ` ${c.observed.moved.toLocaleString('en-US')} actual arrivals.` : ''}`); return good(c.reason);
  }
  if (action === 'life-conflict-compensate' && c.kind === 'water') {
    if (receipt(c, 'agreement-compensate')) return bad('This claim’s compensation is already recorded. Restore the actual service.');
    const a = agreement(s, c.evidenceId); if (!a || a.kind !== 'water-service') return bad('The original water agreement no longer exists.');
    const result = run(s, c, 'agreement-compensate', { id: a.id }, api, null, a.terms.compensation, a.id); if (result.ok) c.approach = 'service'; return result;
  }
  if (action === 'life-conflict-power' && c.kind === 'water') {
    if (receipt(c, 'build')) return bad('The paid collector is already recorded. Its work, power and maintenance must actually finish.');
    const a = agreement(s, c.evidenceId); return run(s, c, 'build', { id: 'collector', siteId: a?.siteIds[0] || c.siteId }, api, 'projects');
  }
  if (action === 'life-conflict-evacuate' && c.kind === 'evacuation') {
    if (receipt(c, 'institution-sponsor')) return bad('This exact convoy is already committed. Check its route and arrivals.');
    const result = run(s, c, 'institution-sponsor', { id: 'evacuation', siteId: c.siteId }, api, 'institutions', 36);
    if (result.ok) c.approach = 'evacuation'; return result;
  }
  if (action === 'life-conflict-defend' && c.kind === 'nursery') {
    if (receipt(c, 'operation')) return bad('This conflict’s defense was already committed. Its ordinary operation retains its result.');
    const result = run(s, c, 'operation', { kind: 'defend', sourceId: c.siteId, siteId: c.siteId, groupIds: p.groupIds || [], support: p.support ?? 60, withdrawAt: .5 }, api, 'operations', p.support ?? 60);
    if (result.ok && c.approach !== 'truce') c.approach = 'defense'; return result;
  }
  if (action === 'life-conflict-parley' && c.kind === 'nursery') {
    const reason = truceReason(s, c, api); if (reason) return bad(reason);
    const result = run(s, c, 'diplomatic-gift', { id: c.actorId }, api, null, 60, c.evidenceId); if (!result.ok) return result;
    c.approach = 'truce'; c.truceUntil = s.elapsed + CONFLICT_TRUCE_SECONDS;
    for (const o of threats(s, c.siteId).filter(o => o.actorId === c.actorId)) withdrawNegotiatedOperation(s, o.id, c.id, api);
    c.reason = 'The commander accepts 60 biomass and a 180-second pause at this nursery. Surviving formations return with their own unused support.';
    record(s, c, 'truce', c.reason); return good(c.reason);
  }
  if (action === 'life-conflict-compact' && c.kind === 'passage') {
    if (receipt(c, 'daughter-compact')) return bad('The paid compact is already recorded. Move the named body through it.');
    if (daughterAt(s, c.siteId)?.id !== c.actorId) return bad('The original daughter no longer holds this exact route.');
    const result = run(s, c, 'daughter-compact', { id: c.actorId }, api, 'agreements', 60); if (result.ok) c.approach = 'passage'; return result;
  }
  if (action === 'life-conflict-travel' && c.kind === 'passage') {
    if (!receipt(c, 'daughter-compact') || !compact(s, c.actorId)) return bad('The daughter must first accept her paid transit compact.');
    if (receipt(c, 'group-move')) return bad('This body’s actual journey is already recorded.');
    const g = s.forces.groups.find(g => g.id === c.evidenceId); if (!g || g.location.kind !== 'site' || g.location.siteId !== c.sourceId) return bad('Bring the originally named body back to its waiting place first.');
    return run(s, c, 'group-move', { groupId: c.evidenceId, siteId: c.siteId }, api, null, 0, c.evidenceId);
  }
  if (action === 'life-conflict-reconcile' && c.kind === 'restitution') {
    if (receipt(c, 'dominion-reconcile')) return bad('The paid reconciliation is already recorded.');
    const occupied = s.forces.occupations.find(o => o.siteId === c.siteId);
    if (!occupied || occupied.previousOwner !== c.actorId || `occupation:${c.siteId}:${occupied.establishedAt}` !== c.evidenceId) return bad('This exact occupation and original civic claim have changed.');
    const result = run(s, c, 'dominion-reconcile', { siteId: c.siteId }, api, 'dominion', 160); if (result.ok) c.approach = 'restitution'; return result;
  }
  if (action === 'life-conflict-rebuild' && c.kind === 'restitution') {
    if (receipt(c, 'regional-development-start')) return bad('The exact reconstruction is already funded.');
    if (receipt(c, 'dominion-reconcile')?.completedAt == null) return bad('The exact paid reconciliation must finish before this claim’s reconstruction.');
    if (at(s, c.siteId).owner !== c.actorId || s.forces.occupations.some(o => o.siteId === c.siteId)) return bad('Finish returning authority to the original civic institution before its reconstruction.');
    return run(s, c, 'regional-development-start', { id: 'reconstruct', siteId: c.siteId }, api, 'regional', 180);
  }
  return bad('That response does not belong to this limited claim.');
}

function evidence(s, c, f, api) {
  const site = at(s, c.siteId), regional = s.regionalDevelopment?.regions[c.siteId], has = action => receipt(c, action);
  const no = reason => ({ met: false, reason }), yes = () => ({ met: true, reason: 'The exact objective is being observed; confirm the settlement after thirty uninterrupted seconds.' });
  if (c.kind === 'water') {
    const a = agreement(s, c.evidenceId), source = a && at(s, a.siteIds[0]);
    if (!has('agreement-compensate')) return no('Pay the exact breached agreement’s compensation.');
    return a?.status === 'active' && central(s, source, api) && at(s, 'city')?.owner === 'cities' && at(s, 'city').population > 0 && a.arrears === 0 && (f.siteRates?.[source.id]?.service ?? 0) >= .999 ? yes() : no('The named water source still owes uninterrupted local service and continuing civic consent.');
  }
  if (c.kind === 'evacuation') {
    const p = s.institutions.projects.find(p => p.id === has('institution-sponsor')?.referenceId);
    if (!p) return no('Fund the ordinary convoy first. Unrelated population losses never count.');
    return p.status === 'completed' && p.movedPopulation > 0 && p.movedPopulation === p.plannedPopulation && at(s, p.targetId)?.owner === 'cities' ? yes() : no(p.reason || `${Math.floor(p.movedPopulation)} of ${p.plannedPopulation} willing residents have arrived on this exact convoy.`);
  }
  if (c.kind === 'nursery') {
    if (!central(s, site, api) || nurseryCapital(site) + 1e-8 < c.baseline.nurseryCapital) return no('The original paid nursery was lost or removed. A new nursery cannot retroactively save it.');
    if (!has('operation') && !has('diplomatic-gift')) return no('Commit a real defense or negotiate the commander’s local pause.');
    const original = operation(s, c.evidenceId);
    if (original && activeOperation(original) || threats(s, site.id).length) return no('An actual attack still threatens this nursery. A completed defense interval alone is not victory.');
    return yes();
  }
  if (c.kind === 'passage') {
    const g = s.forces.groups.find(g => g.id === c.evidenceId), d = daughterAt(s, site), a = compact(s, c.actorId);
    return has('daughter-compact') && has('group-move') && d?.id === c.actorId && a && g?.actorId === 'player' && g.location.kind === 'site' && g.location.siteId === c.siteId ? yes() : no('Keep the daughter’s transit consent and let the exact named body arrive.');
  }
  const j = has('dominion-reconcile'), repair = has('regional-development-start'), project = s.regionalDevelopment.projects.find(p => p.id === repair?.referenceId), needed = c.baseline.infrastructure < .95 || c.baseline.ecology < .95;
  if (!j || j.completedAt === null || s.dominion.jobs.some(p => p.id === j.referenceId) || site.owner !== c.actorId || site.administration === 'rule' || s.forces.occupations.some(o => o.siteId === c.siteId) || !territorialAccess(s,site)) return no('Complete paid reconciliation and restore the original civic owner’s continuing access agreement.');
  if (needed && (!project || project.status !== 'active' || project.completedAt === null || regional.reconstructed <= c.baseline.reconstructed || project.arrears > 0)) return no('The original damage requires the exact paid reconstruction to complete and operate.');
  return threats(s, site.id).length ? no('Fighting still interrupts the restored community.') : yes();
}
/** Called only by the canonical dominion completion after the real transfer. */
export function evolutionConflictsWorkCompleted(s, kind, job) {
  if (kind !== 'reconcile' || job.kind !== 'reconcile' || job.progress !== job.duration || job.compensation !== 100) return;
  for (const c of rows(s)) {
    const r = receipt(c, 'dominion-reconcile');
    if (c.kind !== 'restitution' || terminal(c) || !r || r.referenceId !== job.id || r.completedAt !== null || c.siteId !== job.siteId || at(s, c.siteId)?.owner !== c.actorId) continue;
    r.completedAt = s.elapsed;
    record(s, c, 'delivered', `The exact reconciliation ${job.id} completed. The original civic owner received 100 biomass and recovered its authority.`);
  }
}
export function evolutionConflictsTick(s, f = {}, dt = 0, api = {}) {
  if (s.ending || !(dt > 0)) return;
  s.evolutionConflicts ||= createEvolutionConflicts(); discover(s, api);
  for (const c of rows(s)) {
    const o = operation(s, c.evidenceId); if (c.kind === 'nursery' && o) c.observed.losses = Math.max(c.observed.losses, o.losses);
    const convoy = s.institutions.projects.find(p => p.id === receipt(c, 'institution-sponsor')?.referenceId); if (convoy) c.observed.moved = Math.max(c.observed.moved, convoy.movedPopulation);
    if (terminal(c)) continue;
    if (c.kind === 'nursery' && (!at(s, c.siteId).owned || nurseryCapital(at(s, c.siteId)) + 1e-8 < c.baseline.nurseryCapital)) {
      c.status = 'failed'; c.endedAt = s.elapsed; c.truceUntil = 0; c.reason = 'The original nursery was lost or removed before its objective was met. Its paid defense, military losses and surviving bodies remain real.'; record(s, c, 'failed', c.reason); continue;
    }
    if (!c.receipts.length) continue;
    const check = evidence(s, c, f, api); c.proof = check.met ? Math.min(CONFLICT_PROOF_SECONDS, c.proof + dt) : 0;
    c.status = c.proof >= CONFLICT_PROOF_SECONDS ? 'ready' : 'proving'; c.reason = c.status === 'ready' ? 'The limited objective is demonstrated. Confirm the settlement; no territory or people will be awarded.' : check.reason;
  }
}
export function evolutionConflictsView(s, api = {}, f = {}) {
  const records = rows(s).map(c => ({ ...structuredClone(c), ...CONFLICT_OBJECTIVES[c.kind], actorName: name(s, c.actorId), siteName: at(s, c.siteId)?.name,
    sourceName: at(s, c.sourceId)?.name, targetName: at(s, c.targetId)?.name || null, truceRemaining: Math.max(0, c.truceUntil - s.elapsed),
    defenseGroups: c.kind === 'nursery' ? groupsAvailable(s, 'player', null, c.siteId).filter(g => ['warden', 'colossus'].includes(g.formId)).map(g => ({ id: g.id, count: g.capital.length, formId: g.formId })) : [],
    parleyReason: c.kind === 'nursery' ? truceReason(s, c, api) : '', currentReason: terminal(c) ? c.reason : evidence(s, c, f, api).reason,
    needsRebuild: c.kind === 'restitution' && (c.baseline.infrastructure < .95 || c.baseline.ecology < .95),
    cost: c.kind === 'water' ? agreement(s, c.evidenceId)?.terms.compensation || 100 : c.kind === 'evacuation' ? 36 : c.kind === 'restitution' ? 160 : 60 }));
  return { available: records.length > 0, records, history: structuredClone(s.evolutionConflicts?.history || []), proofSeconds: CONFLICT_PROOF_SECONDS };
}
export function evolutionConflictsHistory(s) {
  return rows(s).filter(c => terminal(c)).map(c => `${CONFLICT_OBJECTIVES[c.kind].name} at ${at(s, c.siteId)?.name}: ${c.status}. ${c.reason}${c.observed.moved ? ` ${c.observed.moved.toLocaleString('en-US')} people arrived through its actual convoy.` : ''}${c.observed.losses ? ` The named attacking operation lost ${c.observed.losses.toFixed(1)} paid biomass; this was not refunded by the settlement.` : ''}`);
}

/** Native saves are receipts; they cannot execute commands or invent rights. */
export function restoreEvolutionConflicts(raw, s, legacy = false) {
  if (legacy) return createEvolutionConflicts();
  const fail = () => { throw new Error('The limited-conflict memory is malformed.'); };
  const shape = (x, keys) => { if (!x || typeof x !== 'object' || Array.isArray(x) || ![Object.prototype, null].includes(Object.getPrototypeOf(x)) || Object.keys(x).length !== keys.length || keys.some(k => !Object.hasOwn(x, k))) fail(); };
  const num = (x, lo = 0, hi = 1e12) => { if (typeof x !== 'number' || !Number.isFinite(x) || x < lo || x > hi) fail(); return x; };
  const integer = (x, lo = 0, hi = 1e9) => { num(x, lo, hi); if (!Number.isSafeInteger(x)) fail(); };
  const text = (x, max = 2000) => { if (typeof x !== 'string' || x.length > max) fail(); };
  const time = (x, nullable = false) => { if (nullable && x === null) return; num(x, 0, s.elapsed); };
  const choice = (x, xs) => { if (!xs.includes(x)) fail(); };
  const site = (x, nullable = false) => { if (!(nullable && x === null) && !at(s, x)) fail(); };
  const array = (x, max) => { if (!Array.isArray(x) || x.length > max) fail(); };
  shape(raw, ['version', 'serial', 'records', 'history']); if (raw.version !== 1) fail(); integer(raw.serial); array(raw.records, 48); array(raw.history, 160);
  const ids = new Set(), identities = new Set();
  const actions = {
    water: ['agreement-compensate', 'build'], evacuation: ['institution-sponsor'], nursery: ['operation', 'diplomatic-gift'],
    passage: ['daughter-compact', 'group-move'], restitution: ['dominion-reconcile', 'regional-development-start'],
  };
  for (const c of raw.records) {
    shape(c, ['id', 'kind', 'siteId', 'actorId', 'evidenceId', 'sourceId', 'targetId', 'openedAt', 'warnedAt', 'endedAt', 'status', 'approach', 'proof', 'truceUntil', 'baseline', 'receipts', 'observed', 'reason']);
    text(c.id, 100); if (!/^conflict-[1-9]\d*$/.test(c.id) || +c.id.slice(9) > raw.serial || ids.has(c.id)) fail(); ids.add(c.id);
    choice(c.kind, Object.keys(CONFLICT_OBJECTIVES)); site(c.siteId); site(c.sourceId); site(c.targetId, true); text(c.evidenceId, 150); text(c.actorId, 100);
    if (![...Object.keys(s.campaign.factions), ...s.campaign.daughters.map(d => d.id), 'mother', 'sibling'].includes(c.actorId)) fail();
    const key = `${c.kind}:${c.siteId}:${c.actorId}`; if (identities.has(key)) fail(); identities.add(key);
    if (['water', 'evacuation'].includes(c.kind) && c.actorId !== 'cities' || c.kind === 'passage' && (!daughter(s, c.actorId) || c.targetId !== c.siteId || !at(s, c.sourceId).neighbors.includes(c.siteId)) || c.kind === 'restitution' && !s.campaign.factions[c.actorId]) fail();
    if (c.kind !== 'passage' && (c.targetId !== null || c.sourceId !== c.siteId)) fail();
    time(c.openedAt); time(c.warnedAt, true); time(c.endedAt, true); if (c.warnedAt !== null && c.warnedAt < c.openedAt || c.endedAt !== null && c.endedAt < c.openedAt) fail();
    choice(c.status, ['demand', 'warned', 'proving', 'ready', 'settled', 'failed', 'declined']);
    choice(c.approach, [null, ...({ water: ['service'], evacuation: ['evacuation'], nursery: ['defense', 'truce'], passage: ['passage'], restitution: ['restitution'] }[c.kind])]);
    num(c.proof, 0, CONFLICT_PROOF_SECONDS); num(c.truceUntil, 0, s.elapsed + CONFLICT_TRUCE_SECONDS); text(c.reason);
    if (terminal(c) !== (c.endedAt !== null) || c.status === 'demand' && c.warnedAt !== null || c.status !== 'demand' && !['failed'].includes(c.status) && c.warnedAt === null) fail();
    if (['ready', 'settled'].includes(c.status) && c.proof !== CONFLICT_PROOF_SECONDS) fail();
    shape(c.baseline, ['population', 'nurseryCapital', 'infrastructure', 'ecology', 'reconstructed']); integer(c.baseline.population, 0, 1e10); num(c.baseline.nurseryCapital); num(c.baseline.infrastructure, .05, 1); num(c.baseline.ecology, .05, 1); num(c.baseline.reconstructed);
    if (c.kind === 'nursery' && c.baseline.nurseryCapital <= 0) fail();
    shape(c.observed, ['moved', 'losses']); integer(c.observed.moved, 0, 100000); num(c.observed.losses); if (c.kind !== 'evacuation' && c.observed.moved || c.kind !== 'nursery' && c.observed.losses) fail();
    array(c.receipts, 4); const seen = new Set(); let last = c.openedAt;
    for (const r of c.receipts) {
      shape(r, ['action', 'referenceId', 'amount', 'sourceId', 'targetId', 'time', 'completedAt']); choice(r.action, actions[c.kind]); if (seen.has(r.action)) fail(); seen.add(r.action);
      text(r.referenceId, 150); if (!r.referenceId) fail(); num(r.amount); site(r.sourceId); site(r.targetId, true); time(r.time); time(r.completedAt, true); if (r.completedAt !== null && r.completedAt < r.time) fail(); if (r.time < last || c.warnedAt === null || r.time < c.warnedAt || c.endedAt !== null && r.time > c.endedAt) fail(); last = r.time;
      const price = { 'diplomatic-gift': 60, 'daughter-compact': 60, 'group-move': 0, 'institution-sponsor': 36, 'dominion-reconcile': 160, 'regional-development-start': 180 }[r.action];
      if (price !== undefined && r.amount !== price) fail();
      if (['agreement-compensate', 'diplomatic-gift', 'daughter-compact'].includes(r.action) && r.completedAt !== r.time || !['agreement-compensate', 'diplomatic-gift', 'daughter-compact', 'dominion-reconcile'].includes(r.action) && r.completedAt !== null) fail();
      if (r.action === 'agreement-compensate' && (r.referenceId !== c.evidenceId || r.amount !== agreement(s, c.evidenceId)?.terms.compensation)) fail();
      if (r.action === 'diplomatic-gift' && r.referenceId !== c.evidenceId || r.action === 'group-move' && r.referenceId !== c.evidenceId) fail();
      if (r.action === 'institution-sponsor') {
        const p = s.institutions.projects.find(p => p.id === r.referenceId);
        if (!p && !terminal(c) || p && (p.siteId !== c.siteId || p.actorId !== 'cities' || p.kind !== 'evacuation' || p.paid.player !== 36 || p.targetId !== r.targetId || p.startedAt !== r.time)) fail();
        if (p && c.observed.moved > p.movedPopulation) fail();
      }
      if (r.action === 'operation') { num(r.amount, 20, 2000); const o = operation(s, r.referenceId); if (o && (o.actorId !== 'player' || o.kind !== 'defend' || o.targetId !== c.siteId || o.startedAt !== r.time || o.initialSupport !== r.amount)) fail(); }
      if (r.action === 'daughter-compact') { const a = agreement(s, r.referenceId); if (!a || a.kind !== 'daughter-compact' || !a.participants.includes(c.actorId)) fail(); }
      if (r.action === 'regional-development-start') { const p = s.regionalDevelopment.projects.find(p => p.id === r.referenceId); if (!p || p.kind !== 'reconstruct' || p.siteId !== c.siteId || p.partnerId !== c.actorId || p.startedAt !== r.time) fail(); }
    }
    if (['proving', 'ready', 'settled'].includes(c.status) && !c.receipts.length) fail();
    if (['ready', 'settled'].includes(c.status)) {
      const required = { water: ['agreement-compensate'], evacuation: ['institution-sponsor'], passage: ['daughter-compact', 'group-move'], restitution: ['dominion-reconcile'] }[c.kind];
      if (!c.approach || required?.some(action => !receipt(c, action)) || c.kind === 'nursery' && !receipt(c, 'operation') && !receipt(c, 'diplomatic-gift') || c.kind === 'restitution' && receipt(c, 'dominion-reconcile').completedAt === null) fail();
    }
    if (c.receipts.length && c.proof > (c.endedAt ?? s.elapsed) - c.receipts.at(-1).time + 1e-7) fail();
    if (c.approach === 'truce') {
      const r = receipt(c, 'diplomatic-gift'); if (!r || !s.campaign.factions[c.actorId] || c.truceUntil !== (c.status === 'failed' ? 0 : r.time + CONFLICT_TRUCE_SECONDS)) fail();
    } else if (c.truceUntil) fail();
    if (c.kind === 'water') { const a = agreement(s, c.evidenceId); if (!a || a.kind !== 'water-service') fail(); }
    if (c.kind === 'nursery') { const o = operation(s, c.evidenceId); if (o && (o.targetId !== c.siteId || o.actorId !== c.actorId || o.kind === 'defend')) fail(); }
  }
  let last = 0;
  for (const h of raw.history) { shape(h, ['conflictId', 'time', 'kind', 'text']); if (!ids.has(h.conflictId)) fail(); time(h.time); if (h.time < last || h.time < raw.records.find(c => c.id === h.conflictId).openedAt) fail(); last = h.time; choice(h.kind, ['demand', 'warning', 'funded', 'delivered', 'truce', 'declined', 'failed', 'settled']); text(h.text); }
  return structuredClone(raw);
}
