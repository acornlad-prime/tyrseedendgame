/** Fresh-path ending adapter. No fixtures, game-state assignments, or free grants.
 * Call once per normal simulation pulse; the parent owns step(), story decisions,
 * and genuine opening provenance. Persist record.progress with this same life.
 * All success is read back from the engine, never inferred from a command call.
 */
import { motherCapability, motherResolutionReason } from '../../src/mother.js';
import { daughterAt, territorialAccess } from '../../src/governance.js';
import { distributedBodyOperatingCount } from '../../src/distributed-body.js';
import { settlementResidentPopulation, settlementSupportFraction } from '../../src/settlement.js';

export const FRESH_ENDINGS = Object.freeze(['separate', 'resist', 'join', 'bargain', 'replace']);
const busy = p => ['moving', 'fighting', 'holding'].includes(p.status);
const owned = (s, t) => !!t?.owned && !daughterAt(s, t) && t.owner !== 'sibling';
const viable = (s, t) => owned(s, t) && !t.ruined && t.health >= .9 && !!(t.core || t.organs.heart || t.organs.stellar_heart);
const receipt = (r, key) => r.receipts.find(x => x.step === key);

export function endingDriverState(d) {
  const resolution = d.row.ending;
  if (!FRESH_ENDINGS.includes(resolution)) throw new Error(`Unknown fresh inheritance: ${resolution}`);
  const plan = d.row.endingPlan || {};
  const existing = d.record.progress.endingDriver;
  if (existing) {
    if (existing.version !== 1 || existing.resolution !== resolution) throw new Error('Ending driver belongs to a different life/resolution.');
    return existing;
  }
  return d.record.progress.endingDriver = {
    version: 1, resolution, phase: 'stellar-foundation', startedAt: d.state.elapsed,
    homeId: plan.homeId || 'cinderbelt', refugeId: plan.refugeId || 'lunar_refuge',
    civicId: plan.civicId || 'city', paymentSiteId: plan.paymentSiteId || null,
    motherPortId: plan.motherPortId || null, vesselId: plan.vesselId || null,
    personalChoice: plan.personalChoice || 'listen',
    inheritance: plan.inheritance || { priority: d.row.strategy === 'migratory' ? 'consume' : 'cultivate', natives: d.row.government === 'dominion' ? 'rule' : 'partner', autonomy: 'free' },
    foundationUnloaded: [], decision: null, blocker: null, operationCursor: 0,
  };
}
function blocked(d, phase, message, evidence = {}) {
  const p = endingDriverState(d); p.phase = phase;
  p.blocker = { phase, message, elapsed: d.state.elapsed, ...structuredClone(evidence) };
  return { blocked: message, evidence: p.blocker };
}
function issue(d, action, payload = {}, phase = endingDriverState(d).phase) {
  const result = d.command(action, payload);
  if (!result.ok) return blocked(d, phase, `${action}: ${result.message}`, { action, payload });
  return null;
}
function waiting(d, phase, evidence = {}) {
  const p = endingDriverState(d); p.phase = phase; p.blocker = null;
  p.waiting = { elapsed: d.state.elapsed, ...structuredClone(evidence) };
}
function select(d, siteId) {
  if (d.state.selectedSite !== siteId) return issue(d, 'life-finale-inspect', { siteId });
  return null;
}
function ship(d) {
  const p = endingDriverState(d);
  const vessel = d.state.fleet.vessels.find(v => v.id === p.vesselId) ||
    (!p.vesselId && d.state.fleet.vessels.find(v => v.ownerId === 'player' && v.controllerId === 'player' && v.role !== 'carrier' && v.body.built));
  if (vessel) p.vesselId = vessel.id;
  return vessel;
}
function useShip(d) {
  const v = ship(d); if (!v) return blocked(d, 'fleet', 'Mobilize an actual player-owned inhabited vessel first.');
  if (v.ownerId !== 'player' || v.controllerId !== 'player' || !v.body.built) return blocked(d, 'fleet', 'The exact ending vessel is no longer built and under your ownership and command.', { vesselId: v.id });
  if (d.state.fleet.selectedVesselId !== v.id) return issue(d, 'fleet-select', { vesselId: v.id });
  return null;
}
function permissions(d, siteId, purpose = 'infrastructure') {
  const s = d.state, t = d.at(siteId);
  if (!t?.owner || t.administration === 'rule') return null;
  if (!territorialAccess(s, t)) return blocked(d, 'local-permission', `Earn actual ${t.owner} access at ${siteId}; a distant faction agreement or provisional landing is not site consent.`, { siteId, owner: t.owner });
  if (!s.governance.agreements.some(a => a.kind === 'land-permission' && a.status === 'active' && a.siteIds.includes(siteId) && a.rights.purpose === purpose)) return issue(d, 'land-permission', { siteId, purpose });
  return null;
}
/** Pays and grows ordinary local anatomy. No hand-feeding during commissioning. */
export function maintainFreshStellarHome(d, siteId) {
  const s = d.state, t = d.at(siteId);
  if (!owned(s, t)) return blocked(d, 'home', `Physically found or lawfully secure ${siteId} before sustaining it.`, { siteId });
  const consent = permissions(d, siteId); if (consent) return consent;
  if (t.reserve < 120) { const r = issue(d, 'reserve', { siteId, value: 120 }); if (r) return r; }
  // An import request defeats independent commissioning even with a full bank.
  if (t.importPriority) { const r = issue(d, 'supply', { siteId }); if (r) return r; }
  // Only actual transported residents create these demands. Native census is
  // not copied into passenger records, and no one is loaded or moved here.
  const residentUnits = settlementResidentPopulation(s, t) / 100000;
  const anatomy = residentUnits ? [['solar', 2 + Math.ceil(residentUnits * 6 / 24)], ['reef', 4 + Math.ceil(residentUnits * .1 / 1.6)], ['deepcortex', 1], ['mobile_nursery', 1]] : [];
  if (!residentUnits) {
    // Commissioning accepts ordinary local chambers. Retain existing advanced
    // anatomy instead of requiring an expensive identical template at every shore.
    for (const family of [['cortex', 'deepcortex', 'archive', 'stellar_heart'], ['nursery', 'mobile_nursery', 'void_nursery']]) {
      const operating = family.some(id => distributedBodyOperatingCount(s, t, id) > 0);
      if (!operating) anatomy.push([family.find(id => t.organs[id] > 0) || family[0], 1]);
    }
  }
  if (residentUnits) anatomy.push(['canopy_organ', Math.ceil(residentUnits)]);
  if (!(t.core || t.organs.heart || t.organs.stellar_heart)) anatomy.unshift(['heart', 1]);
  for (const [id, count] of anatomy) {
    if (!d.ensure(id, count, siteId)) { waiting(d, 'home-anatomy', { siteId, id, count }); return { working: true }; }
    const asleep = Math.min(t.organs[id] || 0, count) - distributedBodyOperatingCount(s, t, id);
    if (asleep > 0) return issue(d, 'body-wake', { siteId, organId: id, amount: asleep }, 'home-awake-support') || { working: true };
  }
  const rates = d.view().siteRates?.[siteId];
  if (!residentUnits && rates) {
    // Do not commission more capacity against a temporary construction load.
    if (s.projects?.some(j => j.siteId === siteId && j.kind === 'build')) { waiting(d, 'home-construction', { siteId }); return { working: true }; }
    const net = (rates.gather || 0) - (rates.fuel || 0) - (rates.arkSupply || 0) - (rates.healing || 0) - (rates.settlementUpkeep || 0) - (rates.dominionUpkeep || 0);
    const energyShort = rates.maintenanceDeficit > 1e-8 || (net < .25 || rates.service < .999999) && (rates.supply < rates.demand || rates.energyLimited);
    if (energyShort || net < .25) {
      const id = energyShort ? 'solar' : 'reef', count = (t.organs[id] || 0) + 1;
      if (!d.ensure(id, count, siteId)) { waiting(d, 'home-local-supply', { siteId, id, count, net }); return { working: true }; }
    }
  }
  if (residentUnits) {
    if (rates && settlementSupportFraction(s, t, rates) < .999) return blocked(d, 'resident-support', 'Actual landed residents still lack complete local housing, biomass or operating power.', { siteId, residents: residentUnits * 100000, rates });
  }
  return null;
}
/** Reuses the proven fresh cooperative launch, but never imports its checkpoint. */
export function advanceFreshStellarFoundation(d) {
  const p = endingDriverState(d), s = d.state, orbital = d.at('orbital');
  if (s.campaign.act < 4 || !s.late.ark.built && !owned(s, orbital)) return blocked(d, 'stellar-foundation', 'Earn the living-world stage and a physically established orbital launch site first.');
  if (!s.late.ark.built) {
    const right = permissions(d, 'orbital'); if (right) return right;
    for (const id of ['stellar_navigation']) if (!d.ensure(id)) return { working: true };
    for (const [id, count] of [['solar', 2], ['mobile_nursery', 1], ['carrier_gate', 1]]) if (!d.ensure(id, count, 'orbital')) return { working: true };
    const arkRight = permissions(d, 'orbital', 'ark'); if (arkRight) return arkRight;
    if (!orbital.structures.some(x => x.id === 'orbital_nursery')) {
      if (!d.pending('megaproject', 'orbital_nursery', 'orbital')) return issue(d, 'megaproject', { id: 'orbital_nursery', siteId: 'orbital' }) || { working: true };
      return { working: true };
    }
    if (!d.ensure('ark', 1, 'orbital')) return { working: true };
    return issue(d, 'ark-mobilize', { siteId: 'orbital' }) || { working: true };
  }
  const selection = useShip(d); if (selection) return selection;
  const v = ship(d), a = v.body;
  if (a.voyage) { waiting(d, 'stellar-voyage', a.voyage); return { working: true }; }
  if (!a.launched) {
    const carried = ['reef', 'solar', 'mobile_nursery', 'cortex'];
    for (const organId of carried) {
      if (s.mobility.cargo.some(c => c.organId === organId) || s.mobility.jobs.some(j => j.kind === 'pack' && j.organId === organId)) continue;
      if (!d.ensure(organId, 1, 'orbital')) return { working: true };
      return issue(d, 'mobility-pack', { organId, siteId: 'orbital' }) || { working: true };
    }
    if (s.mobility.jobs.length) return { working: true };
    if (a.biomass < 1500) return issue(d, 'fleet-load', { vesselId: v.id, amount: 1500 - a.biomass, reserve: 120 }) || { working: true };
    return issue(d, 'fleet-voyage', { vesselId: v.id, targetId: p.homeId }) || { working: true };
  }
  const home = d.at(p.homeId);
  if (!owned(s, home)) {
    if (a.location !== p.homeId) return blocked(d, 'stellar-foundation', `Bring the actual inhabited ark to ${p.homeId}; it is currently at ${a.location}.`);
    return issue(d, 'ark-found') || { working: true };
  }
  if (a.location === p.homeId) {
    for (const cargo of s.mobility.cargo) if (!s.mobility.jobs.some(j => j.cargoId === cargo.id)) return issue(d, 'mobility-unpack', { cargoId: cargo.id, siteId: p.homeId }) || { working: true };
    if (!p.foundationUnloaded.includes(p.homeId) && a.biomass >= 1200) {
      const result = issue(d, 'fleet-unload', { vesselId: v.id, amount: 200, reserve: 1000 });
      if (result) return result; p.foundationUnloaded.push(p.homeId); return { working: true };
    }
  }
  const upkeep = maintainFreshStellarHome(d, p.homeId); if (upkeep) return upkeep;
  if (!d.ensure('seedcraft') || !d.ensure('void_nursery', 1, p.homeId)) return { working: true };
  waiting(d, 'stellar-foundation-ready'); return null;
}

function maintainCompact(d) {
  const p = endingDriverState(d), s = d.state, c = s.lineage.compact;
  if (!c || c.status !== 'active') return null;
  if (c.terms.id === 'provision' && c.nextDueAt - s.elapsed <= 90) return issue(d, 'mother-clause-pay', { siteId: p.paymentSiteId || c.siteId, recipientId: c.recipientId });
  const live = d.view().late.mother.compact;
  if (live?.clauseReason) return blocked(d, 'compact-upkeep', live.clauseReason, { compact: live });
  return null;
}
function motherTerms(d) {
  const s = d.state, p = endingDriverState(d), kind = p.resolution === 'join' ? 'join' : 'autonomy';
  if (!['join', 'bargain'].includes(p.resolution)) return null;
  if (s.lineage.compact?.status === 'active' && s.lineage.compact.kind === kind) return maintainCompact(d);
  if (s.lineage.negotiation) {
    const n = d.view().late.mother.negotiation;
    if (n?.reason) return blocked(d, 'mother-talks', n.reason, { negotiation: n });
    waiting(d, 'mother-talks', s.lineage.negotiation); return { working: true };
  }
  if (!d.ensure('lineage_memory')) return { working: true };
  const held = d.view().late.mother.sites.filter(t => t.held);
  const source = p.paymentSiteId ? d.at(p.paymentSiteId) : s.sites.find(t => owned(s, t) && t.act === 5 && held.some(m => t.neighbors.includes(m.siteId)));
  if (!source) return blocked(d, 'mother-payment-route', 'Establish a commanded stellar reserve physically adjacent to a currently held Mother port. No Earth or nonadjacent transfer is permitted.', { heldPorts: held.map(t => t.siteId), requestedSite: p.paymentSiteId });
  p.paymentSiteId = source.id;
  p.motherPortId ||= held.find(m => source.neighbors.includes(m.siteId))?.siteId;
  const payload = { siteId: source.id, sourceKind: 'site', recipientId: p.motherPortId };
  if (s.late.mother.paid < (kind === 'join' ? 1000 : 500)) return issue(d, 'mother-pay', payload) || { working: true };
  // Explicitly choose the finite recurring provision offer; never silently pledge a civic body.
  return issue(d, 'mother-compact', { ...payload, id: kind, kind: 'provision' }) || { working: true };
}
function localGroups(d, siteId, capital = 0) {
  return d.state.forces.groups.filter(g => g.actorId === 'player' && g.location.kind === 'site' && g.location.siteId === siteId && !g.operationId && g.capital.reduce((n, c) => n + c, 0) >= capital && g.readiness >= .5 && !d.state.forces.reservations.some(r => r.groupIds.includes(g.id)));
}
function recruit(d, siteId, form = 'colossus') {
  if (!d.pending('creature', form, siteId)) return issue(d, 'creature', { id: form, siteId });
  return null;
}
function warTerms(d) {
  const p = endingDriverState(d), s = d.state;
  if (!['resist', 'replace'].includes(p.resolution)) return null;
  if (!s.late.mother.opposed) return issue(d, 'mother-oppose') || { working: true };
  const capability = motherCapability(s);
  if (p.resolution === 'replace' && !capability.defeated) {
    // Explicit commands are a per-life operation plan, not a claim that conquest occurred.
    const orders = d.row.endingPlan?.operations || [], order = orders[p.operationCursor];
    if (order) {
      const result = issue(d, order.action, order.payload || {}, 'mother-conquest');
      if (result) return result; p.operationCursor++; return { working: true };
    }
    const active = s.forces.operations.filter(o => o.actorId === 'player' && busy(o));
    if (active.length) { waiting(d, 'mother-conquest', { operations: active.map(o => o.id), capability }); return { working: true }; }
    return blocked(d, 'mother-conquest', motherResolutionReason(s, 'replace'), { capability, nextAction: 'Supply, transport and commit real combat formations; secure surviving Mother ports and cradle. Add exact ordinary commands to endingPlan.operations or continue this same life manually.' });
  }
  if (p.resolution === 'resist' && s.late.mother.repelled < 1) {
    const threat = s.forces.operations.find(o => o.actorId === 'mother' && busy(o));
    if (!threat) {
      const observable = capability.supportSites.some(id => d.at(id).neighbors.some(targetId => owned(s, d.at(targetId)) && s.lineage.knowledge.includes(targetId)));
      if (observable) { waiting(d, 'mother-intervention', { elapsed: s.late.mother.elapsed, interventions: s.late.mother.interventions, capability }); return { working: true }; }
      return blocked(d, 'mother-intervention', 'Mother has not yet sent a real intervention to repel. Sustain an observed stellar home adjacent to her supported nursery; do not invent an enemy.', { interventions: s.late.mother.interventions, capability });
    }
    const siteId = threat.targetId;
    if (!owned(s, d.at(siteId))) return blocked(d, 'mother-intervention', 'The real intervention is not targeting a home under your command.', { operationId: threat.id, siteId });
    if (s.forces.operations.some(o => o.actorId === 'player' && o.kind === 'defend' && o.targetId === siteId && busy(o))) return { working: true };
    const groups = localGroups(d, siteId).filter(g => ['warden', 'colossus'].includes(g.formId));
    if (groups.length < 3) return recruit(d, siteId) || { working: true };
    for (const g of groups) if (g.biomass < g.capital.length * 6) return issue(d, 'group-supply', { groupId: g.id, amount: 60 }) || { working: true };
    return issue(d, 'operation', { kind: 'defend', sourceId: siteId, siteId, groupIds: groups.map(g => g.id), support: 160, withdrawAt: .35 }) || { working: true };
  }
  return null;
}

/** Earn exact local consent using only paid public actions. A service root
 * does not transfer civic title, census, industry, custody or construction rights. */
export function advanceFreshCivicEntry(d, siteId) {
  const s = d.state, t = d.at(siteId), p = endingDriverState(d);
  if (!t?.owner || t.administration === 'rule' || territorialAccess(s, t)) return null;
  const agreement = s.governance.agreements.find(a => a.kind === 'access' && a.status === 'active' && a.participants[1] === t.owner);
  if (!agreement) return blocked(d, 'civic-entry', 'Retain an actual active access agreement with this independent shore’s owner.', { siteId, owner: t.owner });
  const selection = useShip(d); if (selection) return selection;
  const v = ship(d), a = v.body;
  if (a.voyage) { waiting(d, 'civic-arrival', a.voyage); return { working: true }; }
  const entry = s.civicPowers?.accesses.find(r => r.actorId === t.owner && r.siteId === siteId);
  if (!entry) return issue(d, 'agreement-request-entry', { id: agreement.id, siteId }, 'civic-entry') || { working: true };
  if (a.location !== siteId) {
    if (!d.at(a.location)?.neighbors.includes(siteId)) return blocked(d, 'civic-arrival', 'Bring the actual inhabited vessel to a lawful neighboring port first.', { fromId: a.location, siteId });
    if (a.biomass < 2500) return issue(d, 'fleet-load', { vesselId: v.id, amount: 2500 - a.biomass, reserve: 500 }, 'civic-supply') || { working: true };
    return issue(d, 'fleet-voyage', { vesselId: v.id, targetId: siteId }, 'civic-arrival') || { working: true };
  }
  if (!owned(s, t)) return issue(d, 'ark-found', {}, 'civic-arrival') || { working: true };
  if (!p.foundationUnloaded.includes(siteId)) {
    const before = a.biomass;
    const result = issue(d, 'fleet-unload', { vesselId: v.id, amount: 1200, reserve: 300 }, 'civic-supply');
    if (result) return result;
    // A successful command can transfer less than requested. Read actual delivery.
    if (before - a.biomass >= 1200 - 1e-6) p.foundationUnloaded.push(siteId);
    else return blocked(d, 'civic-supply', 'The vessel did not carry the full local service reserve.', { siteId, delivered: before - a.biomass });
    return { working: true };
  }
  const projects = s.institutions?.projects || [];
  const kinds = ['protected_refuge', 'orbital_guard', 'civic_utilities', 'alternative_factory', 'ecology_restoration', 'independent_habitat'];
  const asset = projects.find(x => x.actorId === t.owner && x.siteId === siteId && x.status === 'active' && x.arrears === 0 && x.upkeepPaid > 0 && x.uptime > 0 && x.paid?.institution > 0 && kinds.includes(x.kind));
  if (!asset) {
    const busy = projects.find(x => x.actorId === t.owner && x.status === 'building') || s.campaign.factions[t.owner]?.project;
    if (busy) { waiting(d, 'civic-asset-construction', { siteId, commitment: busy }); return { working: true }; }
    const active = projects.find(x => x.actorId === t.owner && x.siteId === siteId && x.status === 'active' && kinds.includes(x.kind));
    if (active) {
      if (!active.arrears) { waiting(d, 'civic-asset-first-upkeep', { siteId, assetId: active.id }); return { working: true }; }
      return blocked(d, 'civic-asset-upkeep', 'Restore the independently owned local asset’s actual paid upkeep.', { siteId, asset: active });
    }
    const kind = { directorate: 'orbital_guard', cities: 'civic_utilities', combine: 'alternative_factory', renewal: 'ecology_restoration' }[t.owner];
    if (!kind) return blocked(d, 'civic-asset', 'Choose a lawful paid local service for this actual civic owner.', { siteId, owner: t.owner });
    const pledge = s.civicCommitments?.pledges.find(x => x.status === 'saving' && x.actorId === t.owner && x.siteId === siteId && x.target === kind && x.kind === 'institution');
    if (!pledge) return issue(d, 'institution-pledge', { siteId, id: kind }, 'civic-asset-pledge') || { working: true };
    if (pledge.held < pledge.amount) { waiting(d, 'civic-asset-funding', { siteId, pledge }); return { working: true }; }
    return issue(d, 'institution-sponsor', { siteId, id: kind }, 'civic-asset') || { working: true };
  }
  const contract = s.humanAgendas?.contracts.find(c => c.actorId === t.owner && c.siteId === siteId && ['probation', 'cooperating'].includes(c.status));
  if (!contract) return issue(d, 'life-human-contract-open', { actorId: t.owner, siteId, sourceId: siteId, institutionId: asset.id }, 'civic-inspection-open') || { working: true };
  if (contract.status !== 'cooperating') {
    if (contract.reason) return blocked(d, 'civic-inspection', contract.reason, { contract });
    if (contract.verifiedSeconds < contract.requiredSeconds || contract.lastInspectedAt !== s.elapsed) {
      waiting(d, 'civic-inspection', { siteId, verified: contract.verifiedSeconds, required: contract.requiredSeconds }); return { working: true };
    }
    return issue(d, 'life-human-contract-cooperate', { id: contract.id }, 'civic-cooperation') || { working: true };
  }
  return issue(d, 'agreement-extend', { id: agreement.id, siteId, sourceId: siteId }, 'civic-exact-extension') || { working: true };
}

/** Establish another real home, using the same ship and local permissions.
 * A contested route is returned as evidence, never converted into ownership. */
export function establishFreshRefuge(d, siteId) {
  const s = d.state, p = endingDriverState(d), t = d.at(siteId), v = ship(d);
  if (!t || t.act !== 5) return blocked(d, 'refuge', 'Choose a real stellar destination.', { siteId });
  const civic = advanceFreshCivicEntry(d, siteId); if (civic) return civic;
  if (owned(s, t)) {
    // Arrival can found automatically. Still unload the carried construction
    // reserve before attempting to build from the new root's initial 54 biomass.
    if (v?.body.location === siteId && !v.body.voyage && !p.foundationUnloaded.includes(siteId)) {
      const selected = useShip(d); if (selected) return selected;
      const result = issue(d, 'fleet-unload', { vesselId: v.id, amount: 2000, reserve: 1000 });
      if (result) return result; p.foundationUnloaded.push(siteId); return { working: true };
    }
    return maintainFreshStellarHome(d, siteId);
  }
  const consent = permissions(d, siteId); if (consent) return consent;
  const selected = useShip(d); if (selected) return selected;
  if (v.body.voyage) return { working: true };
  if (v.body.location !== siteId) {
    if (!d.at(v.body.location).neighbors.includes(siteId)) return blocked(d, 'refuge-route', 'The intended refuge is not adjacent to the actual vessel. Choose a real intermediate port and earn its passage rights.', { fromId: v.body.location, targetId: siteId });
    if (owned(s, d.at(v.body.location)) && v.body.biomass < 3500) return issue(d, 'fleet-load', { vesselId: v.id, amount: 3500 - v.body.biomass, reserve: 500 }) || { working: true };
    return issue(d, 'fleet-voyage', { vesselId: v.id, targetId: siteId }) || { working: true };
  }
  const result = issue(d, 'ark-found'); if (result) return result;
  if (!p.foundationUnloaded.includes(siteId)) {
    const unloaded = issue(d, 'fleet-unload', { vesselId: v.id, amount: 2000, reserve: 1000 });
    if (unloaded) return unloaded; p.foundationUnloaded.push(siteId);
  }
  return { working: true };
}
function aftermath(d) {
  const s = d.state, p = endingDriverState(d), a = s.experienceFinales.aftermath;
  p.phase = 'aftermath';
  if (!a) return issue(d, 'life-finale-aftermath') || { working: true };
  if (!['listen', 'name', 'quiet'].includes(p.personalChoice)) return blocked(d, 'aftermath-choice', 'Choose listen, name, or quiet for the personal final visit.');
  for (const siteId of a.siteIds) if (!a.visited.includes(siteId)) return issue(d, 'life-finale-visit', { siteId }) || { working: true };
  if (!a.choice) return issue(d, 'life-finale-personal', { choice: p.personalChoice }) || { working: true };
  if (!a.finished) return issue(d, 'life-finale-end') || { working: true };
  p.phase = 'completed';
  d.milestone(`fresh-${p.resolution}-ending`, { resolution: s.late.outcome?.resolution, undertaking: s.experienceFinales.resolution?.status, aftermath: a.choice });
  return { completed: true };
}
function resolutionConfig(d, r) {
  const p = endingDriverState(d), s = d.state, v = ship(d);
  if (r.kind === 'replace') return { sourceId: 'cradle' };
  if (r.kind === 'bargain') return { sourceId: p.civicId };
  if (r.kind === 'resist') return { sourceId: p.homeId, targetId: p.refugeId };
  if (!v) return null;
  // The ark must be at the chosen source now. This is not inferred from finalSite.
  const sourceId = v.body.location;
  if (!owned(s, d.at(sourceId)) || v.body.voyage) return null;
  const targetId = r.kind === 'join' ? s.lineage.compact?.recipientId : sourceId === p.homeId ? p.refugeId : p.homeId;
  return { sourceId, targetId, vesselId: v.id };
}
function advanceUndertaking(d) {
  const s = d.state, p = endingDriverState(d), r = s.experienceFinales.resolution;
  p.phase = 'resolution-undertaking';
  if (r.kind !== p.resolution) return blocked(d, p.phase, 'The earned inheritance does not match this independent life’s assigned resolution.');
  if (r.status === 'completed') return aftermath(d);
  if (['failed', 'abandoned'].includes(r.status)) return blocked(d, p.phase, 'The additional undertaking was not completed. Keeping the original ending cannot be reported as full resolution success.', { status: r.status, reason: r.reason });
  if (r.status === 'planning') {
    const config = resolutionConfig(d, r);
    if (!config) return blocked(d, p.phase, 'Bring the owned inhabited vessel to a real commanded source before configuring this undertaking.');
    return issue(d, 'life-finale-configure', { id: r.id, ...config }) || { working: true };
  }
  const live = d.view().experienceFinales.resolution;
  const work = (step, extra = {}) => issue(d, 'life-finale-work', { id: r.id, step, ...extra }) || { working: true };
  if (['separate', 'join'].includes(r.kind)) {
    const v = ship(d); const selected = useShip(d); if (selected) return selected;
    if (v.id !== r.vesselId) return blocked(d, p.phase, 'The named undertaking requires its exact original vessel.', { vesselId: r.vesselId });
    if (v.body.voyage) return { working: true };
    if (!receipt(r, 'load')?.finished) return work('load');
    if (r.kind === 'separate' && !receipt(r, 'escort')) {
      const g = localGroups(d, r.sourceId, 70)[0];
      if (!g) {
        if (!d.ensure('nursery', 1, r.sourceId) || !d.ensure('defense')) return { working: true };
        return recruit(d, r.sourceId, 'warden') || { working: true };
      }
      return work('embark', { groupId: g.id });
    }
    if (v.body.location !== r.targetId) {
      if (!d.at(v.body.location).neighbors.includes(r.targetId)) return blocked(d, p.phase, 'This undertaking needs a real intermediate voyage to its named destination.', { fromId: v.body.location, targetId: r.targetId });
      return work('sail');
    }
    if (r.kind === 'join' && !receipt(r, 'handover')) return work('handover');
    if (r.kind === 'separate') {
      if (r.delivered < 600) return work('unload');
      const escort = receipt(r, 'escort'), group = s.forces.groups.find(g => g.id === escort.refId);
      if (group?.location.kind === 'ark') return work('disembark');
    }
  } else if (r.kind === 'replace') {
    for (const key of ['collector', 'feeder', 'nursery']) if (!receipt(r, key)) return work(key);
  } else if (r.kind === 'bargain') {
    if (!receipt(r, 'water')) return work('water');
    if (s.lineage.compact?.terms.id === 'provision' && !receipt(r, 'clause')) return work('clause', { paymentSiteId: p.paymentSiteId || s.lineage.compact.siteId });
  } else if (r.kind === 'resist') {
    if (!receipt(r, 'wall')) return work('wall');
    if (!receipt(r, 'defense')) {
      const groups = localGroups(d, r.sourceId).filter(g => ['warden', 'colossus'].includes(g.formId));
      if (!groups.length) return recruit(d, r.sourceId) || { working: true };
      return work('defense', { groupIds: groups.map(g => g.id) });
    }
  }
  if (live.reason) return blocked(d, 'undertaking-upkeep', live.reason, { requirements: live.requirements, service: live.service, receipts: r.receipts });
  waiting(d, 'undertaking-service', { service: r.service, required: 60, requirements: live.requirements });
  return { working: true };
}

/** Adapter contract: returns blocked evidence, decision/yield, working, or complete.
 * Never calls step: wrapper must advance actual engine time after this returns.
 * Unrecognized stories are surfaced for the opening adapter; not auto-accepted.
 */
export function advanceFreshEnding(d) {
  const p = endingDriverState(d), s = d.state;
  p.blocker = null; p.decision = null;
  if (s.ending) {
    if (s.ending.kind !== 'inheritance' || s.late.outcome?.resolution !== p.resolution) return blocked(d, 'terminal', 'This life reached a different terminal outcome.', { ending: s.ending, outcome: s.late.outcome });
    return aftermath(d);
  }
  const prompt = s.event || s.lifeStory?.pending || s.story?.pending || s.livingEarthStory?.pending || s.earthPressureStory?.pending;
  if (prompt) {
    if (s.event?.id === 'late_contact') return issue(d, 'choice', { id: 'listen' }) || { working: true };
    if (s.event?.id === 'late_demands') return issue(d, 'choice', { id: 'consider' }) || { working: true };
    p.decision = { id: prompt.id, prompt: structuredClone(prompt), reason: 'An explicit story decision is required; ending automation does not invent one.' };
    return { yield: true, decision: p.decision };
  }
  if (s.experienceFinales.resolution?.status === 'completed') return aftermath(d);
  // Paying a standing clause is necessary even during construction and voyages.
  const compact = maintainCompact(d); if (compact) return compact;
  if (s.experienceFinales.resolution) return advanceUndertaking(d);
  if (s.paused) { const resume = issue(d, 'pause'); if (resume) return resume; }
  const foundation = advanceFreshStellarFoundation(d); if (foundation) return foundation;
  if (['separate', 'resist'].includes(p.resolution)) {
    const refuge = establishFreshRefuge(d, p.refugeId); if (refuge) return refuge;
  }
  // A per-life explicit staging choice allows lawful paid negotiations beside
  // Mother, without silently choosing to occupy another mind’s landing ground.
  if (['join', 'bargain'].includes(p.resolution) && p.paymentSiteId && !owned(s, d.at(p.paymentSiteId))) {
    const staging = establishFreshRefuge(d, p.paymentSiteId); if (staging) return staging;
  }
  const terms = motherTerms(d); if (terms) return terms;
  const war = warTerms(d); if (war) return war;
  const finalSite = p.resolution === 'separate' ? ship(d)?.body.location : p.homeId;
  if (!finalSite) return blocked(d, 'final-commitment', 'Choose a real stellar funding home.');
  const selected = select(d, finalSite); if (selected) return selected;
  if (p.resolution === 'separate' && ship(d).body.biomass < 1000) return issue(d, 'fleet-load', { vesselId: ship(d).id, amount: 1000 - ship(d).body.biomass, reserve: 120 }) || { working: true };
  for (const [key, id] of Object.entries(p.inheritance)) if (s.late.inheritance[key] !== id) {
    const result = issue(d, `inheritance-${key}`, { id }); if (result) return result;
  }
  const project = s.projects.find(j => j.kind === 'finale');
  if (project) {
    if (project.target !== p.resolution) return blocked(d, 'final-commitment', 'Another inheritance is already committed.', { project });
    if (project.blockedReason) return blocked(d, 'final-commitment', project.blockedReason, { project });
    waiting(d, 'final-commitment', { projectId: project.id, progress: project.progress, duration: project.duration }); return { working: true };
  }
  const offered = d.view().late.finales.find(f => f.id === p.resolution);
  if (offered?.disabledReason) {
    // Natural observation is a genuine wait, not a driver dead end.
    if (/Observe this body|Produce \d+ more net/.test(offered.disabledReason)) { waiting(d, 'commissioning', { reason: offered.disabledReason }); return { working: true }; }
    return blocked(d, 'final-eligibility', offered.disabledReason, { offered, configuration: d.view().configurations });
  }
  p.phase = 'final-commitment';
  return issue(d, 'finale', { id: p.resolution }) || { working: true };
}
