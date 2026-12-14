import { expeditionSiteBusy } from './evolution-reservations.js';
import * as forces from './forces.js';
import { groupTravelDuration, groupModifiers } from './adaptations.js';
import { CREATURES } from './content.js';
import { LATE_CREATURES } from './late-content.js';
import { daughterAt, landUseReason } from './governance.js';
import { anatomyBuildReason, anatomyOrganProfile } from './anatomy.js';
import { REGIONAL_MOBILE_ORGANS, regionalMobilityAction, regionalMobilityReason, regionalMobilityQuote, regionalMobilityStage, regionalEmergencyLink } from './regional-mobility.js';

const at = (s, id) => s.sites.find(x => x.id === id);
const groupAt = (s, id) => s.forces.groups.find(g => g.id === id);
const commanded = (s, site) => !!site?.owned && !daughterAt(s, site) && site.owner !== 'sibling';
const heart = site => !!(site?.core || site?.organs.heart || site?.organs.stellar_heart);
const activeOperation = op => op && ['moving', 'holding', 'fighting'].includes(op.status);
const sum = rows => rows.reduce((n, x) => n + x, 0);
const good = (message = '') => ({ ok: true, message });
const bad = message => ({ ok: false, message });
const note = (s, api, text, tone = 'normal') => api.note?.(s, text, tone);
export const createStrategicOperations = () => ({ version: 2, serial: 0, jobs: [], records: [] });
export const strategicWork = s => (s.strategicOperations?.jobs || []).filter(j => j.kind === 'withdrawal');
export const strategicAttention = s => strategicWork(s).length;
export const strategicSiteBusy = (s, site) => strategicWork(s).some(j => [j.sourceId, j.targetId].includes(typeof site === 'string' ? site : site?.id));
const jobs = s => s.strategicOperations?.jobs || [];
const localGroups = (s, id) => s.forces.groups.filter(g => g.actorId === 'player' && g.location.kind === 'site' && g.location.siteId === id);
const edge = (a, b) => a && b && a.id !== b.id && a.neighbors.includes(b.id) && b.neighbors.includes(a.id);
const liveProgram = p => p && p.status === 'active';
const pendingFees = j => sum(j.manifest.filter(m => m.status === 'pending').map(m => m.fee));
const unspentFee = j => j.fee * Math.max(0, 1 - j.progress / j.duration);
const reserveRemaining = j => Math.max(0, j.reserve - j.delivered);
const operation = (s, id) => s.forces.operations.find(o => o.id === id);
const form = id => [...CREATURES, ...LATE_CREATURES].find(g => g.id === id);
const groupStrength = g => (form(g.formId)?.defense ?? (g.formId === 'warden' ? 2 : 0)) * g.capital.length * g.readiness * groupModifiers(g).strength;
const sourceAttack = (o, sourceId) => activeOperation(o) && o.actorId !== 'player' && o.kind !== 'defend' && o.targetId === sourceId;
const underAttack = (s, sourceId) => s.forces.operations.some(o => sourceAttack(o, sourceId));
const passageNeeded = g => Math.max(0, g.capital.length * Math.max(3, .04 * groupTravelDuration(g) * groupModifiers(g).field) - g.biomass);
const cargoArrived = job => job.delivered + 1e-8 >= job.reserve && job.progress >= job.duration && job.manifest.every(m => m.status === 'arrived');
function provisionDeparture(s, source, groupIds) {
  for (const id of groupIds) { const g = groupAt(s, id), amount = passageNeeded(g); source.biomass -= amount; g.biomass += amount; }
}

function rights(s, site, api) {
  if (!site?.discovered || !commanded(s, site)) return 'Choose an established body under your own command.';
  return api.authorityReason?.(s, site) || '';
}
function objectiveConflict(s, sourceId, targetId) {
  return jobs(s).some(j => [j.sourceId, j.targetId].some(id => [sourceId, targetId].includes(id)));
}
function defensePlan(s, kind, p, api, atomic = false) {
  const sourceId = p.sourceId || p.siteId || s.selectedSite, targetId = kind === 'connection' ? p.targetId : sourceId;
  const source = at(s, sourceId), target = at(s, targetId);
  if (s.campaign.act < 2) return bad('Reach Rooting before organizing a regional objective.');
  const reason = rights(s, source, api) || rights(s, target, api); if (reason) return bad(reason);
  if (objectiveConflict(s, sourceId, targetId)) return bad('Finish the objective already committed to these bodies first.');
  if (kind === 'connection' && (!edge(source, target) || source.act === 5 || target.act === 5)) return bad('Defend one actual direct Earth connection with a garrison at each end.');
  let programId = null;
  if (kind === 'settlement') {
    const program = p.programId ? s.settlements?.programs.find(x => x.id === p.programId) : s.settlements?.programs.find(x => x.siteId === sourceId && liveProgram(x));
    if (p.programId && (!program || program.siteId !== sourceId || !liveProgram(program))) return bad('Choose an active settlement program physically located at this site.');
    if (!(source.population > 0)) return bad('Protection needs actual residents at this location.');
    programId = program?.id || null;
  }
  const support = p.support ?? 40, withdrawAt = p.withdrawAt ?? .35;
  const specs = [{ actorId: 'player', kind: 'defend', sourceId, siteId: sourceId, groupIds: p.groupIds || [], support, withdrawAt }];
  if (kind === 'connection') specs.push({ actorId: 'player', kind: 'defend', sourceId: targetId, siteId: targetId, groupIds: p.targetGroupIds || [], support: p.targetSupport ?? support, withdrawAt });
  // Routine quotes use pure canonical validation and aggregate attention.
  // Only an actual action runs the complete paired launch on a private copy.
  for (const spec of specs) { const checked = forces.validateOperation(s, spec, api); if (!checked.ok) return checked; }
  if (!api.allowAttentionOverextension?.(s) && api.attention && api.usedAttention && api.usedAttention(s) + specs.length * 2 > api.attention(s)) return bad(`Keep ${specs.length * 2} free attention for the complete objective.`);
  if (atomic) {
    const probe = structuredClone(s);
    for (const spec of specs) { const result = forces.launchOperation(probe, spec, api); if (!result.ok) return result; }
  }
  return { ok: true, sourceId, targetId, programId, specs };
}
function branchReason(s, source, target, api, ownJob = null) {
  const reason = rights(s, source, api) || rights(s, target, api); if (reason) return reason;
  if (s.campaign.act < 2 || !s.discoveries.includes('mobility')) return 'Reach Rooting and recover the regional mobility pattern first.';
  if (!edge(source, target) || source.act === 5 || target.act === 5) return 'Withdraw into one directly connected commanded Earth body.';
  if (source.core) return 'The original core is not portable. Choose a secondary branch.';
  if (!heart(target)) return 'Establish a real viable heart at the destination before withdrawing this branch.';
  if (source.owner || source.lineage || source.population > 0 || source.industry > 0) return 'Only an uninhabited, noncivic branch solely yours may be abandoned by this order.';
  if (jobs(s).some(j => j !== ownJob && [j.sourceId, j.targetId].some(id => [source.id, target.id].includes(id)))) return 'Another strategic objective already commits these bodies.';
  if ((s.governance?.agreements || []).some(a => ['active', 'breached'].includes(a.status) && (a.siteIds?.includes(source.id) || a.project?.siteId === source.id || a.asset?.siteId === source.id && !a.asset.lost))) return 'Resolve the branch’s agreements and shared infrastructure before leaving.';
  const endpoints = [source.id, target.id];
  if(endpoints.some(siteId=>expeditionSiteBusy(s,siteId)))return 'Return or retreat the expedition before withdrawing its supporting body.';
  if(endpoints.some(siteId=>api.evolutionBodyBusy?.(s,siteId)))return 'Finish or cancel the sensory adaptation before withdrawing this body.';
  if (s.projects.some(j => endpoints.includes(j.siteId) || endpoints.includes(j.fundingSiteId)) ||
      (s.mobility?.jobs || []).some(j => endpoints.includes(j.siteId)) ||
      (s.descendants?.jobs || []).some(j => endpoints.includes(j.siteId)) ||
      (s.dominion?.jobs || []).some(j => endpoints.includes(j.siteId)) ||
      (s.forces.refits || []).some(j => endpoints.includes(j.siteId)) ||
      (s.settlements?.programs || []).some(j => endpoints.includes(j.siteId) && ['building', 'active', 'breached'].includes(j.status))) return 'Finish local construction, civic commitments, refits, and authority changes first.';
  const ownRegional = ownJob?.manifest.find(m => m.status === 'moving')?.jobId;
  if ((s.regionalMobility?.jobs || []).some(j => j.id !== ownRegional && endpoints.some(id => [j.sourceId, j.targetId].includes(id)))) return 'Finish other anatomy journeys involving these bodies first.';
  const emergency = ownJob ? ownJob.emergency : underAttack(s, source.id);
  if (s.forces.operations.some(o => activeOperation(o) && endpoints.some(id => [o.sourceId, o.targetId].includes(id)) &&
      !(emergency && sourceAttack(o, source.id) && o.sourceId !== target.id))) return 'Resolve other military operations first; an emergency withdrawal can face attacks on its source, never an occupied destination or another operation.';
  return '';
}
function manifestFor(s, source, target, requested) {
  if (!Array.isArray(requested) || requested.length > 36 || requested.some(id => !REGIONAL_MOBILE_ORGANS.includes(id))) return bad('Choose a bounded manifest of installed feeders, collectors, and folded nurseries.');
  const used = {}, arrived = {}, manifest = [], probe = { ...s, projects: [...s.projects] }, targetProbe = target;
  for (const organId of requested) {
    const index = used[organId] || 0, capital = source.organCosts[organId]?.at(-1 - index);
    if (!(capital > 0) || index >= source.organs[organId]) return bad('The selected manifest exceeds the paid organs actually installed in this branch.');
    if (organId === 'mobile_nursery' && !s.discoveries.includes('modular_bodies')) return bad('Recover Modular bodies before relocating a folded nursery.');
    const physical = anatomyBuildReason(probe, targetProbe, organId); if (physical) return bad(physical);
    // Reserve the entire selected manifest in the same ordinary physical model.
    probe.projects.push({ id: `withdrawal-probe-${manifest.length}`, kind: 'build', target: organId, siteId: target.id });
    const quote = regionalMobilityQuote(organId, capital);
    manifest.push({ organId, capital, fee: quote.fee, status: 'pending', jobId: null, targetCount: target.organs[organId] + (arrived[organId] || 0) + 1 });
    used[organId] = index + 1; arrived[organId] = (arrived[organId] || 0) + 1;
  }
  return { ok: true, manifest };
}
export function strategicReservations(s, site) {
  const id = typeof site === 'string' ? site : site?.id;
  return strategicWork(s).filter(j => j.targetId === id).flatMap(j => j.manifest.filter(m => m.status === 'pending').map((m, i) => {
    const p = anatomyOrganProfile(m.organId);
    return { id: `${j.id}-pending-${i}`, kind: 'withdrawal-install', assetKind: 'organ', organId: m.organId, name: p.name,
      fromOrganId: null, space: p.space, load: p.load, retiringSpace: 0, retiringSupport: 0, slots: 1 };
  }));
}
export function strategicTransitDemand(s) {
  return strategicWork(s).filter(j => j.progress >= j.prepareDuration && j.delivered < j.reserve).map(j => ({ id: j.id, from: j.sourceId, to: j.targetId, rate: .8 }));
}
function withdrawalPlan(s, p, api, atomic = false) {
  const sourceId = p.sourceId || p.siteId || s.selectedSite, targetId = p.targetId;
  const source = at(s, sourceId), target = at(s, targetId), reason = branchReason(s, source, target, api);
  if (reason) return bad(reason);
  if (!forces.reserveForceGroups || !forces.moveReservedForceGroup) return bad('The located force reservation service is unavailable.');
  const manifestResult = manifestFor(s, source, target, p.manifest || []); if (!manifestResult.ok) return manifestResult;
  if (manifestResult.manifest.length) { const consent = landUseReason(s, target, 'infrastructure'); if (consent) return bad(consent); }
  const reserve = p.reserve ?? 0;
  if (!Number.isFinite(reserve) || reserve < 0 || reserve > 1e6) return bad('Choose between 0 and 1,000,000 actual local reserve biomass.');
  const groupIds = localGroups(s, sourceId).map(g => g.id), emergency = underAttack(s, sourceId);
  const rearGuardIds = p.rearGuardIds ?? [];
  if (!Array.isArray(rearGuardIds) || rearGuardIds.length > 8 || new Set(rearGuardIds).size !== rearGuardIds.length ||
      rearGuardIds.some(id => !groupIds.includes(id) || groupStrength(groupAt(s, id)) <= 0)) return bad('Choose up to eight distinct combat-capable local groups as the rear guard.');
  if (emergency && !rearGuardIds.length) return bad('An attack is already approaching: reserve a real local rear guard to cover packing and departure.');
  if (!emergency && rearGuardIds.length) return bad('A rear guard is required only for an emergency withdrawal under hostile pressure.');
  if (emergency && (manifestResult.manifest.length > 3 || reserve > 240)) return bad('An emergency withdrawal can preserve at most three mobile organs and 240 loose biomass beside its actual groups.');
  if (!manifestResult.manifest.length && !groupIds.length && !reserve) return bad('Select actual anatomy or reserve material, or station groups to withdraw.');
  if (s.forces.groups.some(g => g.location.kind === 'travel' && [g.location.from, g.location.to].includes(sourceId) && !(emergency && g.operationId && sourceAttack(operation(s, g.operationId), sourceId)))) return bad('Let existing journeys involving the branch arrive before organizing its withdrawal.');
  const fee = (emergency ? 60 : 30) + Math.ceil(reserve * .1), feeEscrow = sum(manifestResult.manifest.map(m => m.fee));
  if (source.biomass < reserve + fee + feeEscrow) return bad(`Keep ${reserve + fee + feeEscrow} local biomass for selected reserves, coordination, and every anatomy relocation fee, plus group passage supplies.`);
  const attention = 1 + (manifestResult.manifest.length ? 1 : 0);
  if (!api.allowAttentionOverextension?.(s) && api.attention && api.usedAttention && api.usedAttention(s) + attention > api.attention(s)) return bad(`Keep ${attention} free attention for coordinated withdrawal and its anatomy work.`);
  if (groupIds.length) {
    const spec = { kind: 'withdrawal', jobId: `so${(s.strategicOperations?.serial || 0) + 1}`, siteId: sourceId, groupIds };
    const claimReason = forces.forceReservationReason(s, spec); if (claimReason) return bad(claimReason);
    for (const groupId of groupIds) { const result = forces.validateGroupMove(s, groupId, targetId, api); if (!result.ok) return result; }
    const passage = sum(groupIds.map(id => passageNeeded(groupAt(s, id))));
    if (source.biomass + 1e-8 < reserve + fee + feeEscrow + passage) return bad(`Keep ${reserve + fee + feeEscrow + passage} local biomass including all groups’ actual passage provisions.`);
    if (atomic) {
      const probe = structuredClone(s); at(probe, sourceId).biomass -= reserve + fee + feeEscrow;
      const claim = forces.reserveForceGroups(probe, spec); if (!claim.ok) return claim;
      for (const groupId of groupIds) { const result = forces.moveReservedForceGroup(probe, claim.reservationId, groupId, targetId, api); if (!result.ok) return result; }
    }
  }
  const prepareDuration = emergency ? 60 : 30, travelDuration = reserve / .8;
  return { ok: true, sourceId, targetId, groupIds, emergency, rearGuardIds: [...rearGuardIds], manifest: manifestResult.manifest, reserve, fee, feeEscrow, prepareDuration, travelDuration, duration: prepareDuration + travelDuration };
}
export function strategicReason(s, kind, p = {}, api = {}) {
  if (s.ending || s.event) return 'Resolve the current moment before committing an objective.';
  if (jobs(s).length >= 128) return 'Finish an existing strategic commitment first.';
  const plan = kind === 'withdrawal' ? withdrawalPlan(s, p, api) : ['connection', 'settlement'].includes(kind) ? defensePlan(s, kind, p, api) : bad('Choose connection defense, settlement protection, or branch withdrawal.');
  return plan.ok ? '' : plan.message;
}
function archive(s, job, status, description) {
  // Installation runs before combat. A capture in that same tick must still
  // record tissue already delivered, even before this wrapper observed it.
  for (const m of job.manifest || []) if (m.status === 'moving' && !s.regionalMobility.jobs.some(r => r.id === m.jobId) &&
      at(s, job.targetId).organs[m.organId] === m.targetCount && at(s, job.targetId).organCosts[m.organId]?.at(-1) === m.capital) m.status = 'arrived';
  s.strategicOperations.jobs = jobs(s).filter(j => j !== job);
  s.strategicOperations.records.push({ id: job.id, kind: job.kind, sourceId: job.sourceId, targetId: job.targetId, status,
    startedAt: job.startedAt, endedAt: s.elapsed, description, delivered: job.delivered || 0,
    rescuedCapital: job.manifest ? sum(job.manifest.filter(m => m.status === 'arrived').map(m => m.capital)) : 0, groupIds: [...job.groupIds],
    emergency: !!job.emergency, departedJobIds: job.emergency ? (s.regionalMobility?.jobs || []).filter(r => r.withdrawalId === job.id && regionalMobilityStage(r) !== 'packing').map(r => r.id) : [] });
  // An in-flight escaped organ still needs its exact archived authority link.
  while (s.strategicOperations.records.length > 100) {
    const index = s.strategicOperations.records.findIndex(r => !(s.regionalMobility?.jobs || []).some(j => j.withdrawalId === r.id));
    if (index < 0) break;
    s.strategicOperations.records.splice(index, 1);
  }
}
function releaseWithdrawal(s, job, api, status, description) {
  const source = at(s, job.sourceId), refund = reserveRemaining(job) + pendingFees(job) + unspentFee(job);
  if (commanded(s, source) && !api.authorityReason?.(s, source)) { source.biomass += refund; s.stats.recovered += refund; }
  else s.stats.lost += refund;
  if (job.reservationId) forces.releaseForceGroups(s, job.reservationId);
  // A departed body continues its real journey. Only an organ still physically
  // packing at source can be restored there by its canonical cancellation.
  const moving = job.manifest.find(m => m.status === 'moving');
  const regional = moving && s.regionalMobility.jobs.find(j => j.id === moving.jobId);
  if (regional && regionalMobilityStage(regional) === 'packing') regionalMobilityAction(s, 'regional-mobility-cancel', { id: regional.id }, api);
  archive(s, job, status, description); note(s, api, description, status === 'completed' ? 'story' : 'warning');
}
function stopDefense(s, job, api, status, description) {
  for (const id of job.operationIds) if (activeOperation(operation(s, id))) forces.forcesAction(s, 'operation-withdraw', { id }, api);
  archive(s, job, status, description); note(s, api, description, 'warning');
}
export function strategicAction(s, action, p = {}, api = {}) {
  if (!action.startsWith('strategic-')) return null;
  if (action === 'strategic-cancel') {
    const job = jobs(s).find(j => j.id === p.id); if (!job) return bad('That strategic objective is no longer active.');
    if (job.kind === 'withdrawal') releaseWithdrawal(s, job, api, 'aborted', 'The branch withdrawal is aborted. Unshipped escrow returns only at its source; departed groups and anatomy retain their real journeys. The branch is not abandoned.');
    else stopDefense(s, job, api, 'aborted', 'The protection objective ends. Its real operations withdraw and carry unused support with their surviving groups.');
    return good();
  }
  const kind = action.slice('strategic-'.length);
  const reason = strategicReason(s, kind, p, api); if (reason) return bad(reason);
  if (kind === 'withdrawal' && p.confirm !== true) return bad('Confirm withdrawal: selected material and groups travel; all remaining fixed anatomy and reserves will be sacrificed when the branch is abandoned. The core is not moved.');
  const plan = kind === 'withdrawal' ? withdrawalPlan(s, p, api, true) : defensePlan(s, kind, p, api, true);
  if (!plan.ok) return plan;
  s.strategicOperations ||= createStrategicOperations();
  const id = `so${++s.strategicOperations.serial}`;
  if (kind !== 'withdrawal') {
    const operationIds = plan.specs.map(spec => forces.launchOperation(s, spec, api).operationId);
    jobs(s).push({ id, kind, siteId: plan.sourceId, sourceId: plan.sourceId, targetId: plan.targetId,
      programId: plan.programId, operationIds, groupIds: plan.specs.flatMap(spec => spec.groupIds), startedAt: s.elapsed, attention: 0 });
    note(s, api, kind === 'connection' ? 'Both ends of the actual connection receive separately supplied, located defensive commitments. Either endpoint failing ends the connection objective.' : 'A real local garrison and its committed supplies protect the residents at this location.', 'story');
    return good();
  }
  const source = at(s, plan.sourceId); source.biomass -= plan.reserve + plan.fee + plan.feeEscrow; s.stats.spent += plan.fee;
  let reservationId = null;
  if (plan.groupIds.length) {
    if (plan.emergency) provisionDeparture(s, source, plan.groupIds);
    const claim = forces.reserveForceGroups(s, { kind: 'withdrawal', jobId: id, siteId: source.id, groupIds: plan.groupIds }); reservationId = claim.reservationId;
    if (!plan.emergency) for (const groupId of plan.groupIds) forces.moveReservedForceGroup(s, reservationId, groupId, plan.targetId, api);
  }
  const { ok, ...data } = plan;
  jobs(s).push({ id, kind, ...data, siteId: source.id, reservationId, delivered: 0, progress: 0, energy: 1, attention: 1, startedAt: s.elapsed });
  note(s, api, `The branch commits ${plan.reserve} loose biomass, ${plan.manifest.length} paid organs, and ${plan.groupIds.length} groups to a physical withdrawal. Remaining fixed tissue is explicitly left behind.`, 'story'); return good();
}
export function strategicJobReason(s, job, api = {}) {
  if (job.kind !== 'withdrawal') return '';
  const reason = branchReason(s, at(s, job.sourceId), at(s, job.targetId), api, job);
  if (reason || job.manifest.some(item => item.status === 'moving')) return reason;
  const item = job.manifest.find(entry => entry.status === 'pending');
  if (!item) return '';
  const source = at(s, job.sourceId);
  if (source.organCosts[item.organId]?.at(-1) !== item.capital) return 'The selected paid anatomy no longer matches this withdrawal manifest.';
  // Quote the same next launch without mutating the live job or charging twice:
  // its fee is already escrowed and its pending space reservation is replaced
  // by the ordinary regional installation reservation when launch succeeds.
  const probe = { ...s,
    sites: s.sites.map(site => site.id === source.id ? { ...site, biomass: site.biomass + item.fee } : site),
    strategicOperations: { ...s.strategicOperations, jobs: s.strategicOperations.jobs.map(entry => entry.id === job.id ? { ...entry, manifest: entry.manifest.map(part => part === item ? { ...part, status: 'starting' } : part) } : entry) },
  };
  return regionalMobilityReason(probe, job.sourceId, job.targetId, item.organId, api);
}
function launchNextOrgan(s, job, api) {
  if (job.manifest.some(m => m.status === 'moving')) return;
  const item = job.manifest.find(m => m.status === 'pending'); if (!item) return;
  const source = at(s, job.sourceId);
  if (source.organCosts[item.organId]?.at(-1) !== item.capital) return;
  // Remove just this pending reservation while the canonical regional action
  // creates its own reservation. All remaining manifest entries keep their room.
  item.status = 'starting'; source.biomass += item.fee;
  const result = regionalMobilityAction(s, 'regional-mobility-start', { sourceId: job.sourceId, targetId: job.targetId, organId: item.organId }, job.emergency ? { ...api, emergencyWithdrawalId: job.id } : api);
  if (!result.ok) { source.biomass -= item.fee; item.status = 'pending'; return; }
  job.feeEscrow -= item.fee; item.status = 'moving'; item.jobId = s.regionalMobility.jobs.at(-1).id;
}
export function strategicTick(s, forecast, dt, api = {}) {
  if (s.ending || !Number.isFinite(dt) || dt <= 0) return;
  for (const job of [...jobs(s)]) {
    if (job.kind !== 'withdrawal') {
      const source = at(s, job.sourceId), target = at(s, job.targetId), ops = job.operationIds.map(id => operation(s, id));
      const program = job.programId && s.settlements.programs.find(p => p.id === job.programId);
      if (!commanded(s, source) || !commanded(s, target) || job.kind === 'connection' && !edge(source, target) ||
          job.kind === 'settlement' && (!(source.population > 0) || job.programId && !liveProgram(program)) ||
          ops.some(op => !op || ['lost', 'withdrawn'].includes(op.status))) {
        stopDefense(s, job, api, 'failed', 'The protection objective ends because its actual connection, residents, or committed garrison no longer meets the objective.'); continue;
      }
      if (ops.every(op => op.status === 'won')) { archive(s, job, 'completed', job.kind === 'connection' ? 'Both real endpoint garrisons completed their supplied holding period.' : 'The local supplied garrison completed protection while the settlement remained present.'); note(s, api, 'The located protection objective is complete.', 'story'); }
      continue;
    }
    const source = at(s, job.sourceId), target = at(s, job.targetId);
    if (!commanded(s, source) || !commanded(s, target) || !heart(target) || job.reservationId && !forces.reservedForceStatus(s, job.reservationId).ok || job.groupIds.some(id => !groupAt(s, id))) {
      releaseWithdrawal(s, job, api, 'failed', 'The organized withdrawal loses a required body, group, or destination heart. Surviving shipments stay at their actual locations; the branch is not automatically abandoned.'); continue;
    }
    const moving = job.manifest.find(m => m.status === 'moving');
    if (moving && !s.regionalMobility.jobs.some(j => j.id === moving.jobId)) {
      if (target.organs[moving.organId] !== moving.targetCount || target.organCosts[moving.organId]?.at(-1) !== moving.capital) {
        releaseWithdrawal(s, job, api, 'failed', 'The selected anatomy did not arrive intact. The branch remains and the withdrawal commitment stops.'); continue;
      }
      moving.status = 'arrived';
    }
    if (strategicJobReason(s, job, api)) continue;
    launchNextOrgan(s, job, api);
    const raw = forecast?.strategicRates?.[job.id]?.rate ?? 0, rate = Number.isFinite(raw) ? Math.max(0, Math.min(1, raw)) : 0;
    if (job.progress < job.prepareDuration) job.progress = Math.min(job.prepareDuration, job.progress + dt * rate);
    else if (job.delivered < job.reserve) {
      const delivered = Math.min(reserveRemaining(job), .8 * rate * dt);
      job.delivered += delivered; target.biomass += delivered;
      job.progress = Math.min(job.duration, job.prepareDuration + job.delivered / .8);
    } else job.progress = job.duration;
    if (job.emergency && job.progress >= job.prepareDuration) {
      // The rear guard stays physically exposed until every selected cargo has
      // arrived. Both groups of bodies then use their prepaid real journeys.
      const releaseRearGuard = cargoArrived(job);
      for (const id of job.groupIds) {
        const g = groupAt(s, id);
        if (g.location.kind === 'site' && g.location.siteId === source.id && (!job.rearGuardIds.includes(id) || releaseRearGuard))
          forces.moveReservedForceGroup(s, job.reservationId, id, target.id, api);
      }
    }
    if (!cargoArrived(job) ||
        job.groupIds.some(id => { const g = groupAt(s, id); return g.location.kind !== 'site' || g.location.siteId !== target.id; })) continue;
    if (localGroups(s, source.id).length || !api.abandonBranch) continue;
    if (job.reservationId) forces.releaseForceGroups(s, job.reservationId);
    // Remove the objective before the loss callback invokes lost-site cleanup.
    archive(s, job, 'completed', 'The selected organs, groups, and loose reserves arrived physically. Remaining fixed source tissue was sacrificed; continuity stays in the preexisting destination heart.');
    api.abandonBranch(s, source.id);
    note(s, api, 'The organized withdrawal is complete. Only actually transported material survives at the destination; the emptied branch is abandoned.', 'story');
  }
}
export function strategicLostSite(s, site, api = {}) {
  const id = typeof site === 'string' ? site : site?.id;
  for (const job of [...jobs(s)].filter(j => [j.sourceId, j.targetId].includes(id))) {
    if (job.kind === 'withdrawal') {
      // A loss callback can precede setting owned=false. Never refund escrow to
      // the very reserve which is being destroyed after its loss tally was made.
      if (id === job.sourceId) {
        s.stats.lost += reserveRemaining(job) + pendingFees(job) + unspentFee(job);
        if (job.reservationId) forces.releaseForceGroups(s, job.reservationId);
        archive(s, job, 'failed', 'The source branch was lost with all unshipped escrow. Departed groups and organs keep their physical outcomes.');
      } else releaseWithdrawal(s, job, api, 'failed', 'The withdrawal destination was lost. Unshipped material returns only at its surviving source; departed bodies are not teleported.');
    } else stopDefense(s, job, api, 'failed', 'A protected endpoint was lost. The connection or settlement objective fails.');
  }
}

export function strategicView(s, api = {}, forecast = {}, draft = {}) {
  const source = at(s, s.selectedSite);
  const freeGroups = id => forces.groupsAvailable(s, 'player', null, id).filter(g => g.location.kind === 'site' && g.readiness >= .35);
  const groupIds = source ? freeGroups(source.id).map(g => g.id) : [];
  const candidates = source?.discovered ? s.sites.filter(t => t.discovered && edge(source, t) && t.act !== 5 && source.act !== 5) : [];
  const selected = draft?.siteId === source?.id ? draft : {};
  const emergency = !!source && underAttack(s, source.id), guardOptions = source ? freeGroups(source.id).filter(g => groupStrength(g) > 0) : [];
  const rearGuardIds = emergency ? (Array.isArray(selected.rearGuardIds) ? [...new Set(selected.rearGuardIds)].filter(id => guardOptions.some(g => g.id === id)) : [...guardOptions].sort((a, b) => groupStrength(b) - groupStrength(a)).slice(0, 1).map(g => g.id)) : [];
  const counts = Object.fromEntries(REGIONAL_MOBILE_ORGANS.map(id => {
    const installed = Math.min(12, source?.organs[id] || 0), fallback = id === 'collector' ? Math.max(0, installed - 1) : installed;
    const requested = selected.counts?.[id];
    return [id, Number.isFinite(requested) ? Math.max(0, Math.min(installed, Math.floor(requested))) : fallback];
  }));
  const manifest = ['mobile_nursery', 'feeder', 'collector'].flatMap(id => Array.from({ length: counts[id] }, () => id));
  const fees = source ? sum(manifest.map((id, index) => { const prior = manifest.slice(0, index).filter(x => x === id).length; return regionalMobilityQuote(id, source.organCosts[id]?.at(-1 - prior) || 1).fee; })) : 0;
  const reserve = Number.isFinite(selected.reserve) ? Math.max(0, Math.min(1e6, selected.reserve)) : Math.max(0, Math.min(120, Math.floor(((source?.biomass || 0) - fees - 60) / 1.1)));
  // Per-organ counts and reserve amount are an explicit local UI draft. The
  // default retains one source collector while the player reviews sacrifices.
  const connections = candidates.map(target => {
    const payload = { sourceId: source.id, targetId: target.id, groupIds, targetGroupIds: freeGroups(target.id).map(g => g.id), support: 40, targetSupport: 40, withdrawAt: .35 };
    return { ...payload, targetName: target.name, reason: strategicReason(s, 'connection', payload, api) };
  });
  const settlementPayload = { sourceId: source?.id, groupIds, support: 40, withdrawAt: .35 };
  const withdrawals = candidates.map(target => {
    const payload = { sourceId: source.id, targetId: target.id, manifest, reserve, rearGuardIds };
    const salvageCapital = sum(manifest.map((id, index) => source.organCosts[id]?.at(-1 - manifest.slice(0, index).filter(x => x === id).length) || 0));
    const fixedCapital = sum(Object.values(source.organCosts).flat()) + (source.infrastructureCost || 0) - salvageCapital;
    return { ...payload, emergency, targetName: target.name, fee: (emergency ? 60 : 30) + Math.ceil(reserve * .1), relocationFees: fees, salvageCapital,
      fixedCapital, groupIds: localGroups(s, source.id).map(g => g.id), reason: strategicReason(s, 'withdrawal', payload, api) };
  });
  return { selection: { siteId: source?.id, counts, reserve, emergency, rearGuardIds,
      rearGuardOptions: guardOptions.map(g => ({ id: g.id, name: form(g.formId).name, bodies: g.capital.length, strength: groupStrength(g), capital: sum(g.capital), readiness: g.readiness, selected: rearGuardIds.includes(g.id) })), retainedCollectors: (source?.organs.collector || 0) - counts.collector, organs: REGIONAL_MOBILE_ORGANS.map(id => ({ id, name: anatomyOrganProfile(id).name, installed: source?.organs[id] || 0, selected: counts[id] })) }, available: s.campaign.act >= 2, siteId: source?.id, siteName: source?.discovered ? source.name : 'Undiscovered ground', connections,
    settlement: { ...settlementPayload, population: source?.population || 0, reason: strategicReason(s, 'settlement', settlementPayload, api) }, withdrawals,
    jobs: jobs(s).map(job => ({ ...structuredClone(job), sourceName: at(s, job.sourceId).name, targetName: at(s, job.targetId).name,
      reason: job.kind === 'withdrawal' ? strategicJobReason(s, job, api) || forecast?.strategicRates?.[job.id]?.reason || forecast?.regionalMobilityRates?.[job.manifest.find(m => m.status === 'moving')?.jobId]?.reason || '' : '',
      operations: (job.operationIds || []).map(id => operation(s, id)).filter(Boolean).map(o => ({ id: o.id, status: o.status, progress: o.progress, duration: o.duration, support: o.support, reason: o.reason })),
      rearGuard: (job.rearGuardIds || []).map(id => { const g = groupAt(s, id); return { id, name: g ? form(g.formId).name : 'Lost group', bodies: g?.capital.length || 0, readiness: g?.readiness || 0, location: g ? structuredClone(g.location) : null }; }),
      refund: job.kind === 'withdrawal' ? reserveRemaining(job) + pendingFees(job) + unspentFee(job) : 0 })),
    records: structuredClone(s.strategicOperations?.records || []) };
}

export function restoreStrategicOperations(raw, s, legacy = false, legacyEmergency = false) {
  if (legacy) return createStrategicOperations();
  const fail = () => { throw new Error('The strategic objective memory is malformed.'); };
  if (legacyEmergency && raw?.version === 1) {
    raw = structuredClone(raw); raw.version = 2;
    for (const job of raw.jobs || []) if (job.kind === 'withdrawal') {
      if (Object.hasOwn(job, 'emergency') || Object.hasOwn(job, 'rearGuardIds')) fail();
      job.emergency = false; job.rearGuardIds = [];
    }
    for (const record of raw.records || []) {
      if (Object.hasOwn(record, 'emergency') || Object.hasOwn(record, 'departedJobIds')) fail();
      record.emergency = false; record.departedJobIds = [];
    }
  }
  const shape = (x, keys) => { if (!x || typeof x !== 'object' || Array.isArray(x) || ![Object.prototype, null].includes(Object.getPrototypeOf(x)) || Object.keys(x).length !== keys.length || keys.some(k => !Object.hasOwn(x, k))) fail(); };
  const number = (n, lo = 0, hi = 1e12) => { if (!Number.isFinite(n) || n < lo || n > hi) fail(); return n; };
  const string = (v, max = 200) => { if (typeof v !== 'string' || v.length > max) fail(); return v; };
  const choice = (x, values) => { if (!values.includes(x)) fail(); return x; };
  const list = (xs, max = 2000) => { if (!Array.isArray(xs) || xs.length > max || new Set(xs).size !== xs.length) fail(); return xs; };
  const site = id => { if (!at(s, id)) fail(); return id; };
  shape(raw, ['version', 'serial', 'jobs', 'records']);
  if (raw.version !== 2 || !Number.isSafeInteger(raw.serial) || raw.serial < 0 || raw.serial > 1e9 || !Array.isArray(raw.jobs) || raw.jobs.length > 128 || !Array.isArray(raw.records) || raw.records.length > 612) fail();
  const result = createStrategicOperations(); result.serial = raw.serial;
  const ids = new Set(), claimedOps = new Set(), claimedRegional = new Set(), claimedReservations = new Set(), endpoints = new Set();
  const identity = id => { if (typeof id !== 'string' || !/^so[1-9]\d*$/.test(id) || Number(id.slice(2)) > result.serial || ids.has(id)) fail(); ids.add(id); };
  const common = ['id', 'kind', 'siteId', 'sourceId', 'targetId', 'groupIds', 'startedAt', 'attention'];
  for (const saved of raw.jobs) {
    const kind = choice(saved?.kind, ['connection', 'settlement', 'withdrawal']);
    shape(saved, [...common, ...(kind === 'withdrawal' ? ['manifest', 'reserve', 'fee', 'feeEscrow', 'prepareDuration', 'travelDuration', 'duration', 'reservationId', 'delivered', 'progress', 'energy', 'emergency', 'rearGuardIds'] : ['programId', 'operationIds'])]);
    identity(saved.id); site(saved.sourceId); site(saved.targetId); if (saved.siteId !== saved.sourceId) fail(); number(saved.startedAt, 0, s.elapsed);
    list(saved.groupIds); saved.groupIds.forEach(id => { if (typeof id !== 'string' || !/^g[1-9]\d*$/.test(id)) fail(); });
    for (const id of new Set([saved.sourceId, saved.targetId])) { if (endpoints.has(id)) fail(); endpoints.add(id); }
    if (kind !== 'withdrawal') {
      if (saved.attention !== 0 || !Array.isArray(saved.operationIds) || saved.operationIds.length !== (kind === 'connection' ? 2 : 1)) fail();
      if (kind === 'connection' ? !edge(at(s, saved.sourceId), at(s, saved.targetId)) || at(s, saved.sourceId).act === 5 || at(s, saved.targetId).act === 5 || saved.programId !== null : saved.sourceId !== saved.targetId) fail();
      if (saved.programId !== null && (typeof saved.programId !== 'string' || !s.settlements.programs.some(p => p.id === saved.programId && p.siteId === saved.sourceId))) fail();
      const groups = [];
      saved.operationIds.forEach((id, i) => {
        const op = operation(s, id), siteId = i === 0 ? saved.sourceId : saved.targetId;
        if (!op || claimedOps.has(id) || op.actorId !== 'player' || op.kind !== 'defend' || op.sourceId !== siteId || op.targetId !== siteId || op.startedAt !== saved.startedAt) fail();
        claimedOps.add(id); groups.push(...op.groupIds);
      });
      // Casualty-cleanup can remove extinct groups from the canonical operation.
      if (groups.some(id => !saved.groupIds.includes(id))) fail();
    } else {
      const source = at(s, saved.sourceId), target = at(s, saved.targetId);
      if (!edge(source, target) || source.act === 5 || target.act === 5 || source.core || saved.attention !== 1 || saved.energy !== 1 || typeof saved.emergency !== 'boolean' || saved.prepareDuration !== (saved.emergency ? 60 : 30)) fail();
      number(saved.reserve, 0, 1e6); number(saved.delivered, 0, saved.reserve); number(saved.progress, 0, saved.duration);
      if (saved.fee !== (saved.emergency ? 60 : 30) + Math.ceil(saved.reserve * .1) || saved.travelDuration !== saved.reserve / .8 || saved.duration !== saved.prepareDuration + saved.travelDuration || saved.progress > s.elapsed - saved.startedAt + 1e-6) fail();
      if (saved.progress < saved.prepareDuration ? saved.delivered !== 0 : saved.reserve > 0 && Math.abs(saved.progress - saved.prepareDuration - saved.delivered / .8) > 1e-6) fail();
      list(saved.rearGuardIds, 8);
      if (saved.emergency ? !saved.rearGuardIds.length || saved.reserve > 240 || saved.manifest?.length > 3 : saved.rearGuardIds.length) fail();
      if (saved.rearGuardIds.some(id => !saved.groupIds.includes(id) || groupAt(s, id) && groupStrength(groupAt(s, id)) <= 0)) fail();
      for (const id of saved.groupIds) {
        const g = groupAt(s, id); if (!g) continue;
        const localSource = g.location.kind === 'site' && g.location.siteId === source.id;
        const localTarget = g.location.kind === 'site' && g.location.siteId === target.id;
        const traveling = g.location.kind === 'travel' && g.location.from === source.id && g.location.to === target.id;
        if (!localSource && !localTarget && !traveling) fail();
        if (saved.emergency && (saved.progress < saved.prepareDuration || saved.rearGuardIds.includes(id) && !cargoArrived(saved)) && !localSource) fail();
      }
      if (saved.groupIds.length) {
        const r = s.forces.reservations?.find(r => r.id === saved.reservationId);
        if (!r || r.kind !== 'withdrawal' || r.jobId !== saved.id || r.siteId !== saved.sourceId || r.actorId !== 'player' || claimedReservations.has(r.id) || JSON.stringify(r.groupIds) !== JSON.stringify(saved.groupIds)) fail();
        claimedReservations.add(r.id);
      } else if (saved.reservationId !== null) fail();
      if (!Array.isArray(saved.manifest) || saved.manifest.length > 36 || !saved.manifest.length && !saved.groupIds.length && !saved.reserve) fail();
      let phase = 'arrived', moving = 0; const targetCounts = {}, pendingCapital = {};
      for (const item of saved.manifest) {
        shape(item, ['organId', 'capital', 'fee', 'status', 'jobId', 'targetCount']);
        if (!REGIONAL_MOBILE_ORGANS.includes(item.organId)) fail(); number(item.capital, 1, 1e6);
        if (regionalMobilityQuote(item.organId, item.capital).fee !== item.fee || !Number.isInteger(item.targetCount) || item.targetCount < 1 || item.targetCount > 12) fail();
        choice(item.status, ['pending', 'moving', 'arrived']);
        if (phase === 'pending' && item.status !== 'pending' || phase === 'moving' && item.status !== 'pending') fail(); phase = item.status;
        if (targetCounts[item.organId] && item.targetCount !== targetCounts[item.organId] + 1) fail(); targetCounts[item.organId] = item.targetCount;
        if (item.status === 'pending') {
          if (item.jobId !== null) fail(); (pendingCapital[item.organId] ||= []).push(item.capital);
        } else {
          if (typeof item.jobId !== 'string' || !/^rm[1-9]\d*$/.test(item.jobId)) fail();
          if (item.status === 'moving') {
            if (++moving > 1 || claimedRegional.has(item.jobId)) fail(); claimedRegional.add(item.jobId);
            const r = s.regionalMobility.jobs.find(j => j.id === item.jobId);
            // Completion can be saved between canonical installation and wrapper
            // observation only if that exact paid destination count is present.
            if (r ? r.sourceId !== saved.sourceId || r.targetId !== saved.targetId || r.organId !== item.organId || r.capital !== item.capital : target.organs[item.organId] !== item.targetCount || target.organCosts[item.organId]?.at(-1) !== item.capital) fail();
          }
        }
      }
      if (saved.feeEscrow !== pendingFees(saved)) fail();
      for (const [id, capitals] of Object.entries(pendingCapital)) if (capitals.some((capital, i) => source.organCosts[id]?.at(-1 - i) !== capital)) fail();
      if (s.projects.some(p => [saved.sourceId, saved.targetId].includes(p.siteId)) || (s.descendants?.jobs || []).some(j => [saved.sourceId, saved.targetId].includes(j.siteId))) fail();
    }
    result.jobs.push(structuredClone(saved));
  }
  for (const record of raw.records) {
    shape(record, ['id', 'kind', 'sourceId', 'targetId', 'status', 'startedAt', 'endedAt', 'description', 'delivered', 'rescuedCapital', 'groupIds', 'emergency', 'departedJobIds']);
    identity(record.id); choice(record.kind, ['connection', 'settlement', 'withdrawal']); choice(record.status, ['completed', 'aborted', 'failed']);
    site(record.sourceId); site(record.targetId); number(record.startedAt, 0, s.elapsed); number(record.endedAt, record.startedAt, s.elapsed);
    string(record.description, 1500); number(record.delivered); number(record.rescuedCapital); list(record.groupIds); record.groupIds.forEach(id => string(id, 80));
    if (typeof record.emergency !== 'boolean' || record.emergency && record.kind !== 'withdrawal') fail();
    list(record.departedJobIds, 36);
    if (!record.emergency && record.departedJobIds.length || record.departedJobIds.some(id => typeof id !== 'string' || !/^rm[1-9]\d*$/.test(id) || Number(id.slice(2)) > s.regionalMobility.serial)) fail();
    result.records.push(structuredClone(record));
  }
  if (result.jobs.length && s.campaign.act < 2 || result.jobs.some(j => j.kind === 'withdrawal') && !s.discoveries.includes('mobility')) fail();
  return result;
}

// Run after regional anatomy and strategic objectives are both restored. A lost
// source grants no general transport exemption; only its exact paid cargo survives.
export function validateEmergencyWithdrawalLinks(s) {
  const fail = () => { throw new Error('An emergency anatomy journey has no matching withdrawal commitment.'); };
  const linked = new Set();
  for (const r of s.strategicOperations?.records || []) for (const id of r.departedJobIds || []) {
    if (linked.has(id)) fail(); linked.add(id);
    const job = s.regionalMobility?.jobs.find(j => j.id === id);
    if (job && (job.withdrawalId !== r.id || !regionalEmergencyLink(s, job))) fail();
  }
  for (const job of s.regionalMobility?.jobs || []) if (job.withdrawalId && !regionalEmergencyLink(s, job)) fail();
  for (const withdrawal of jobs(s)) if (withdrawal.emergency) for (const m of withdrawal.manifest) if (m.status === 'moving') {
    const job = s.regionalMobility.jobs.find(j => j.id === m.jobId);
    if (job && job.withdrawalId !== withdrawal.id) fail();
  }
  return true;
}
