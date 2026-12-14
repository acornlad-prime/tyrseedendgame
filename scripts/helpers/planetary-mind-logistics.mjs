/** Read-only policy quotations. Prospective focus overlays are never restored or stepped. */
import {quotePlanetaryInvasion as quote, getView} from '../../src/engine.js';
import {PLANETARY_METABOLISM as M, PLANETARY_SWARM_PROFILES} from '../../src/planetary-metabolism-content.js';
import {createHash} from 'node:crypto';
import {PLANETARY_SUBSTRATE as G} from '../../src/planetary-substrate-content.js';
import {planetaryMetabolismReserveFloor} from '../../src/planetary-metabolism.js';

// Exact policy inputs only. This helper never chooses an unpriced plant count,
// mineral footprint, cooling-water lot or construction deadline.
export function geologicalLotActions(lot) {
  if (!lot?.id || !lot.theaterId || !Number.isSafeInteger(lot.units) || lot.units <= 0
    || !['mineralKg', 'footprintKm2', 'rawWaterKg', 'installationMaximumSeconds', 'extractionMaximumSeconds'].every(k => Number.isFinite(lot[k]) && lot[k] > 0)) {
    throw Error('A geological lot needs its exact priced source, units, fixed footprint, material amounts and bounded deadlines.');
  }
  return [
    {phase: 'install', action: 'planetary-substrate-install', payload: {theaterId: lot.theaterId, units: lot.units}, maximumSeconds: lot.installationMaximumSeconds},
    {phase: 'anchor', action: 'planetary-substrate-reconfigure', payload: {theaterId: lot.theaterId, mineralKg: lot.mineralKg, footprintKm2: lot.footprintKm2}, maximumSeconds: lot.extractionMaximumSeconds},
    {phase: 'water', action: 'planetary-substrate-extract', payload: {theaterId: lot.theaterId, material: 'waterKg', amountKg: lot.rawWaterKg}, maximumSeconds: lot.waterMaximumSeconds},
  ];
}

export function geologicalNativeReceipt(s, theaterId, job) {
  const node = s.planetarySubstrate?.nodes?.[theaterId];
  const native = job.phase === 'install' ? rows(node?.projects).find(r => r.id === job.nativeId)
    : rows(node?.orders).find(r => r.id === job.nativeId);
  const plant = job.phase === 'install' && rows(node?.plants).find(r => r.id === job.nativeId);
  if (!native && !plant) return {missing: true, nativeId: job.nativeId, phase: job.phase};
  const completed = native?.status === 'completed' || !!plant;
  const workKg = native?.workKg ?? job.observedWorkKg, processedKg = native?.processedKg || 0;
  const remainingWorkKg = job.phase === 'install' ? Math.max(0, (native?.requiredWorkKg || job.quotedWorkKg) - workKg)
    : Math.max(0, (native?.requestedKg || 0) - processedKg) * job.workPerRawKg;
  const biologicalWait = !completed && job.phase === 'install' && remainingWorkKg <= Math.max(1e-6, job.quotedWorkKg * 1e-10) && s.elapsed < native.readyAt;
  return {nativeId: job.nativeId, phase: job.phase, status: completed ? 'completed' : native.status,
    completed, completedAt: native?.completedAt ?? plant?.completedAt, workKg, processedKg, remainingWorkKg,
    biologicalWait, readyAt: native?.readyAt ?? null, operatingFactor: node?.operatingFactor,
    paused: node?.paused, ...(plant ? {survivingOrganicKg: plant.organicKg} : {}),
    ...(job.phase === 'anchor' ? {scaffold: rows(node.fixedScaffolds).find(f => f.orderId === job.nativeId)} : {}),
    ...(job.phase === 'water' ? {localWaterKg: node.waterKg} : {})};
}

export const MIND_LOGISTICS_ROUTES = Object.freeze([
  {id: 'indian-to-south-asia', linkId: 'planetary-artery-328', payerId: 'ocn_indian', fromId: 'ocn_indian', toId: 'as_south', repairKg: 1.5e12,
    action: 'planetary-metabolism-found', cargo: {capitalKg: 8e12, reserveKg: 5.05e12, fuelKg: 1.5e12, profile: 'balanced'}},
  {id: 'south-atlantic-to-africa', linkId: 'planetary-artery-267', payerId: 'ocn_s_atlantic', fromId: 'ocn_s_atlantic', toId: 'af_east_south', repairKg: 3e11,
    action: 'planetary-metabolism-ship', cargo: {kind: 'reserve', amountKg: 1.1e12}},
  {id: 'southern-to-andes', linkId: 'planetary-artery-262', payerId: 'sa_andes', fromId: 'sa_southern', toId: 'sa_andes', repairKg: 6e10,
    action: 'planetary-metabolism-ship', cargo: {kind: 'reserve', amountKg: 6e11}},
]);
const rows = value => Array.isArray(value) ? value : [];
export const uncommittedLogisticsRoutes = (policy, commitments) => rows(policy.logisticsRoutes).filter(route => !Object.hasOwn(commitments, route.id));
export function packageAssaultPayload(s, choice) {
  const {id, requiresRoutes, requiresAssaultWins, requiresSetup, requiresReclaims, maximumSeconds, refitAfterVictory, fullUnheldArea, independent, ...payload} = choice;
  if (fullUnheldArea) {
    const t = s.planetaryTheaters.theaters[payload.targetTheaterId];
    const committed = rows(s.planetaryWar.assaults).filter(o => o.kind === 'assault' && o.targetTheaterId === payload.targetTheaterId && !o.strongholdSiteId && ['deploying', 'fighting'].includes(o.status)).reduce((n, o) => n + o.areaKm2, 0);
    payload.areaKm2 = Math.max(0, t.initialAreaKm2 - t.controlledAreaKm2 - committed);
  }
  return payload;
}
export const logisticsPayload = (route, linkId = route.linkId || `prospective:${route.id}`) => ({linkId, fromId: route.fromId, ...route.cargo});
export const logisticsConstructionPayload = route => route.newLink ? {fromId: route.fromId, toId: route.toId, capitalKg: route.repairKg} : {linkId: route.linkId, theaterId: route.payerId, amountKg: route.repairKg};
export const logisticsReceiverReady = (policy, commitments, id) => !rows(policy.logisticsRoutes).some(route => !route.repairOnly && route.toId === id && commitments[route.id]?.status !== 'delivered');
function repairedRouteQuoteProjection(s, route) {
  if (!route.repairKg) return s;
  if (route.newLink) {
    const q = quote(s, 'planetary-metabolism-link', logisticsConstructionPayload(route));
    if (!q.ok) return s;
    return {...s, planetaryMetabolism: {...s.planetaryMetabolism, links: [...s.planetaryMetabolism.links,
      {id: `prospective:${route.id}`, fromId: route.fromId, toId: route.toId, capitalKg: route.repairKg, designCapitalKg: route.repairKg, health: 1, enabled: true, distanceKm: q.distanceKm, constructionBroods: []}]}};
  }
  return {...s, planetaryMetabolism: {...s.planetaryMetabolism, links: s.planetaryMetabolism.links.map(l => l.id !== route.linkId ? l : {...l,
    capitalKg: l.capitalKg + route.repairKg, designCapitalKg: Math.max(l.designCapitalKg, l.capitalKg + route.repairKg), health: 1})}};
}
export function routineWorkProjection(s, id, priority) {
  return {...s, planetaryCognition: {...s.planetaryCognition, focus: {...s.planetaryCognition.focus, [id]: 'routine'}},
    planetaryMetabolism: {...s.planetaryMetabolism, nodes: {...s.planetaryMetabolism.nodes,
      [id]: {...s.planetaryMetabolism.nodes[id], workPriority: priority}}}};
}
export function planMindLogistics(s, view, policy, commitments, upkeep, setupDone = {}) {
  const unpaidRefuels = rows(policy.foodPackage?.localRefuels).filter(r => !setupDone[r.id]);
  if (unpaidRefuels.length) {
    const nodes = {...s.planetaryMetabolism.nodes};
    for (const r of unpaidRefuels) {const body = nodes[r.theaterId]; nodes[r.theaterId] = {...body, reserveKg: body.reserveKg - r.amountKg, fuelKg: body.fuelKg + r.amountKg};}
    s = {...s, planetaryMetabolism: {...s.planetaryMetabolism, nodes}};
  }
  const body = new Map(view.proof.body.nodes.map(row => [row.theaterId, row]));
  const routes = rows(policy.logisticsRoutes).map(route => {
    const job = commitments[route.id], link = rows(s.planetaryMetabolism.links).find(l => l.id === (job?.linkId || route.linkId));
    const from = s.planetaryMetabolism.nodes[route.fromId], payer = s.planetaryMetabolism.nodes[route.payerId];
    const repairPayload = logisticsConstructionPayload(route), constructionAction = route.newLink ? 'planetary-metabolism-link' : 'planetary-metabolism-repair';
    const currentRepairQuote = quote(s, constructionAction, repairPayload);
    const projected = routineWorkProjection(s, route.payerId, 'growth');
    const repairQuote = quote(projected, constructionAction, repairPayload);
    const pendingDependencies = rows(route.requiresDelivered).filter(id => commitments[id]?.status !== 'delivered');
    const conditionalFuelKg = pendingDependencies.reduce((n, id) => {const incoming = policy.logisticsRoutes.find(r => r.id === id); return n + (incoming?.cargo.kind === 'fuel' ? incoming.cargo.amountKg : 0);}, 0);
    const cargoState = conditionalFuelKg ? {...s, planetaryMetabolism: {...s.planetaryMetabolism, nodes: {...s.planetaryMetabolism.nodes, [route.fromId]: {...from, fuelKg: from.fuelKg + conditionalFuelKg}}}} : s;
    const quoteRoute = route.linkFromRoute ? policy.logisticsRoutes.find(r => r.id === route.linkFromRoute) : route;
    const cargoQuote = route.repairOnly ? {ok: true, duration: 0, fuelKg: 0, repairOnly: true} : quote(routineWorkProjection(repairedRouteQuoteProjection(cargoState, quoteRoute), route.fromId, 'transport'), route.action, logisticsPayload(route, quoteRoute.linkId || `prospective:${quoteRoute.id}`));
    const sourceFloorKg = planetaryMetabolismReserveFloor(s, route.fromId), payerFloorKg = planetaryMetabolismReserveFloor(s, route.payerId);
    const cargoReserveKg = route.cargo.reserveKg || (route.cargo.kind === 'reserve' ? route.cargo.amountKg : 0);
    const sourceReserveAfterKg = from.reserveKg - cargoReserveKg - (route.fromId === route.payerId ? route.repairKg : 0);
    const payerReserveAfterKg = payer.reserveKg - route.repairKg - (route.fromId === route.payerId ? cargoReserveKg : 0);
    const horizonSeconds = policy.maximumLogisticsConstructionSeconds + policy.maximumLogisticsTravelSeconds;
    // Conservatively keep the pre-export body's full maintenance: actual export
    // can only reduce this field demand. New neural upkeep is checked at receiver.
    const sourceUpkeepKgPerSecond = upkeep(s, from, body.get(route.fromId)) + route.repairKg * M.linkUpkeepFuelPerKgSecond;
    const payerUpkeepKgPerSecond = upkeep(s, payer, body.get(route.payerId));
    const sourceFuelRequiredKg = sourceUpkeepKgPerSecond * horizonSeconds + (cargoQuote.fuelKg || 0) + (route.cargo.fuelKg || 0) + (route.cargo.kind === 'fuel' ? route.cargo.amountKg : 0)
      + (route.fromId === route.payerId ? route.repairKg * M.maturationWorkPerKg * M.processingFuelKgPerRawKg : 0);
    const payerFuelRequiredKg = payerUpkeepKgPerSecond * horizonSeconds + route.repairKg * M.maturationWorkPerKg * M.processingFuelKgPerRawKg;
    const upgradedArteryCeilingKgPerSecond = link ? (link.capitalKg + route.repairKg) * M.linkCapacityPerKgSecond / Math.max(1, link.distanceKm / 1000) : 0;
    const wholeCargoKg = (route.cargo.capitalKg || 0) + (route.cargo.reserveKg || 0) + (route.cargo.fuelKg || 0) + (route.cargo.amountKg || 0);
    const blockers = [];
    if (!job) {
      if (!route.newLink && !route.linkFromRoute && (!link || !link.enabled || ![link.fromId, link.toId].includes(route.fromId) || ![link.fromId, link.toId].includes(route.toId))) blockers.push('The named existing route is unavailable or has different endpoints.');
      if (rows(link?.constructionBroods).length) blockers.push('An unrelated artery construction commitment already occupies this route.');
      if (route.repairKg > 0 && !repairQuote.ok) blockers.push(`Repair quote: ${repairQuote.reason}`);
      if (!cargoQuote.ok) blockers.push(`Cargo source quote: ${cargoQuote.reason}`);
      if (route.repairKg > 0 && (!(repairQuote.minimumConstructionSeconds > 0) || repairQuote.minimumConstructionSeconds > policy.maximumLogisticsConstructionSeconds)) blockers.push('Actual prospective construction cannot finish inside the bounded repair window.');
      if (sourceReserveAfterKg < sourceFloorKg || payerReserveAfterKg < payerFloorKg) blockers.push('The combined repair and payload would consume a protected local reserve floor.');
      if (!policy.foodPackage && (from.fuelKg < sourceFuelRequiredKg || payer.fuelKg < payerFuelRequiredKg)) blockers.push('Actual source fuel cannot cover the whole bounded route, paid movement and construction while maintaining inherited anatomy.');
      if (route.cargo.capitalKg && (!cargoQuote.sourceOperationalAfter || (route.cargo.fuelKg || 0) < route.cargo.capitalKg * M.upkeepFuelKgPerTissueKgSecond * policy.maximumLogisticsTravelSeconds)) blockers.push('The founder lacks a bounded carried maintenance pack or leaves its source without required working roles.');
    }
    return {...route, status: job?.status || 'uncommitted', pendingDependencies, conditionalFuelKg, repairPayload, currentRepairQuote,
      prospectiveRoutineGrowthRepairQuote: repairQuote, prospectiveMatureRouteCargoQuote: cargoQuote, currentThinRouteCargoQuote: route.repairOnly ? null : quote(s, route.action, logisticsPayload(route, job?.linkId)),
      wholeCargoKg, upgradedArteryCeilingKgPerSecond,
      optimisticLoadingSeconds: upgradedArteryCeilingKgPerSecond > 0 ? wholeCargoKg / upgradedArteryCeilingKgPerSecond : null,
      unblockedTravelSeconds: link ? link.distanceKm / M.linkTravelKmPerSecond : null,
      sourceFloorKg, payerFloorKg, sourceReserveAfterKg, payerReserveAfterKg,
      horizonSeconds, sourceUpkeepKgPerSecond, payerUpkeepKgPerSecond, sourceFuelRequiredKg, payerFuelRequiredKg,
      sourceFuelKg: from.fuelKg, payerFuelKg: payer.fuelKg, blockers,
      limitation: 'The prospective paid-upgrade and local-refuel overlay is authored budgeting only, never restored or stepped. Current native rejection remains visible and no forecast is dispatch permission. Wait for the identified paid construction, then obtain a fresh bounded quote against actual mature capacity. Forecasts are authored allocation arithmetic, not earned arrivals.'};
  });
  return {classification: 'authored-connected-logistics-policy-not-earned-state', routes,
    postDepartureReclaims: rows(policy.logisticsReclaims).map(choice => ({...choice,
      trigger: 'Corresponding shipment observed fully loaded and making actual outward travel; never elapsed time alone.',
      prospectiveRoutineQuote: quote(routineWorkProjection(s, choice.theaterId, 'transport'), 'planetary-metabolism-reclaim', {theaterId: choice.theaterId, role: choice.role, amountKg: choice.amountKg, confirm: true}),
      limitation: 'This current-body quote is conditional. Requote the exact same ceiling after actual cargo departure; transferred body, changed attention, other work and losses can change its rate or invalidate the choice.'})),
    repairOrganicKg: routes.reduce((n, r) => n + r.repairKg, 0),
    reserveTransferredKg: routes.reduce((n, r) => n + (r.cargo.reserveKg || (r.cargo.kind === 'reserve' ? r.cargo.amountKg : 0)), 0),
    matureBodyRelocatedKg: routes.reduce((n, r) => n + (r.cargo.capitalKg || 0), 0),
    recovery: 'A blocked active shipment receives an actual recall quote. A viable bounded paid return may run once; native returned status ends this allocation for review. Otherwise stop with the exact recoverable blocker. No arrival or refund is manually credited.'};
}

export function planMindFocus(s, view, policy) {
  if (!policy.logisticsRoutes) return [];
  const routeWorkers = policy.logisticsRoutes.flatMap(route => [route.payerId, route.fromId]);
  const selectedFronts = rows(policy.foodPackage?.assaults).map(o => o.sourceTheaterId);
  const activeFronts = (s.planetaryWar.assaults || []).filter(o => policy.warTheaterIds.includes(o.sourceTheaterId)
    && o.kind === 'assault' && ['deploying', 'fighting'].includes(o.status)).map(o => o.sourceTheaterId);
  const ids = [...new Set([...routeWorkers, ...activeFronts, ...selectedFronts])].filter(id => s.planetaryCognition.focus[id] === 'instinct');
  if (!ids.length) return [];
  const projection = {...s, planetaryCognition: {...s.planetaryCognition, focus: {...s.planetaryCognition.focus, ...Object.fromEntries(ids.map(id => [id, 'routine']))}}};
  const after = getView(projection, {includePlanning: false}).planetaryInvasion.cognition.attention;
  return ids.map(id => {
    const current = view.cognition.attention.nodeFactors[id], proposed = after.nodeFactors[id];
    const component = after.components.find(c => c.id === proposed.componentId);
    return {action: 'planetary-cognition-focus', payload: {theaterId: id, mode: 'routine'}, quote: quote(s, 'planetary-cognition-focus', {theaterId: id, mode: 'routine'}),
      currentFrontFactor: current.frontFactor, prospectiveFrontFactor: proposed.frontFactor,
      prospectiveComponentDemand: component.demand, prospectiveComponentCapacity: component.capacity,
      affordable: component.capacity >= component.demand && proposed.frontFactor >= current.frontFactor,
      why: 'Explicitly use the already earned supplied cognition at this actual route worker or advancing front. Other quiet/withdrawn sources retain their current focus. This prospective allocation is not an earned throughput result.'};
  });
}

export function planPaidSurvivorRecovery(s, view, recovery, state = {}) {
  const id = recovery.reclaimTheaterId, source = s.planetaryMetabolism.nodes[id];
  const held = {...s, planetaryMetabolism: {...s.planetaryMetabolism, nodes: {...s.planetaryMetabolism.nodes,
    [id]: {...source, commitment: 'hold', standingHarvest: source.standingHarvest ? {...source.standingHarvest, enabled: false} : null}}}};
  const routine = routineWorkProjection(held, id, source.workPriority);
  const payload = {theaterId: id, role: 'feeding', amountKg: recovery.reclaimKg, confirm: true};
  const heldQuote = quote(held, 'planetary-metabolism-reclaim', payload), routineQuote = quote(routine, 'planetary-metabolism-reclaim', payload);
  let projectedComponent = null, protectedRowsPreserved = false;
  if (!state.reclaim && routineQuote.ok) {
    // A read-only allocation overlay moves existing feeding tissue into its
    // reclaim escrow. It is never restored, stepped, saved or treated as earned.
    const projectedNode = {...routine.planetaryMetabolism.nodes[id], roles: {...source.roles, feeding: source.roles.feeding - recovery.reclaimKg},
      reclaimOrder: {id: 'prospective-reclaim', role: 'feeding', initialKg: recovery.reclaimKg, remainingKg: recovery.reclaimKg,
        processedKg: 0, lostKg: 0, returnedKg: 0, workKg: 0, startedAt: s.elapsed, endedAt: null, status: 'working', reason: 'Read-only policy allocation'},
      reclamation: {...source.reclamation, committedKg: source.reclamation.committedKg + recovery.reclaimKg}};
    const projected = {...routine, planetaryMetabolism: {...routine.planetaryMetabolism, nodes: {...routine.planetaryMetabolism.nodes, [id]: projectedNode}}};
    const attention = getView(projected, {includePlanning: false}).planetaryInvasion.cognition.attention;
    const component = attention.components.find(c => c.id === attention.nodeFactors[id].componentId);
    projectedComponent = {id: component.id, capacity: component.capacity, demand: component.demand,
      workFrontFactor: attention.nodeFactors[id].frontFactor, currentDemand: view.cognition.attention.components.find(c => c.id === component.id)?.demand};
    protectedRowsPreserved = view.cognition.attention.rows.filter(r => r.componentId === component.id && r.theaterId !== id)
      .every(r => (attention.rows.find(next => next.id === r.id)?.factor ?? 0) + 1e-9 >= (r.factor || 0));
  }
  const arteryUpkeepKgPerSecond = rows(s.planetaryMetabolism.links).filter(l => l.enabled && l.fromId === id).reduce((n, l) => n + l.capitalKg * M.linkUpkeepFuelPerKgSecond, 0);
  const protectionPayload = {theaterId: recovery.theaterId, capability: recovery.protection};
  return {classification: 'authored-explicit-paid-survivor-recovery-not-earned-state', protectionPayload,
    protectionAlreadyExpressed: rows(s.planetaryMetabolism.nodes[recovery.theaterId].expressions).some(e => e.id === recovery.protection),
    protectionQuote: quote(s, 'planetary-metabolism-adapt', protectionPayload),
    holdPayload: {theaterId: id}, holdQuote: quote(s, 'planetary-metabolism-hold', {theaterId: id}),
    reclaimPayload: payload, heldInstinctQuote: heldQuote, heldRoutineQuote: routineQuote,
    projectedComponent, protectedRowsPreserved, arteryUpkeepKgPerSecond,
    routineAffordable: !!state.reclaim || !!projectedComponent && projectedComponent.capacity >= projectedComponent.demand && protectedRowsPreserved,
    limitation: 'Only actual public hold, focus, adaptation and reclamation commands can earn these changes. No replacement support, cargo or population is authorized.'};
}

export const NORTHERN_FOOD_PACKAGE = Object.freeze({
  id: 'northern-food-seasia-700m', protectedRunwaySeconds: 3900, territorialDeadlineSeconds: 1200,
  supportTheaterId: 'as_southeast', retainedTargetPeople: 7e8, supportKg: 14e12, supportLossFraction: .02,
  holdTheaterIds: ['ocn_s_atlantic', 'ocn_s_pacific', 'ocn_indian', 'sa_southern', 'sa_andes', 'as_south', 'as_southeast'],
  localRefuels: [{id: 'southern-earned-reclaim-fuel', theaterId: 'ocn_southern', amountKg: 3e12},
    {id: 'south-pacific-journey-fuel', theaterId: 'ocn_s_pacific', amountKg: 1e12},
    {id: 'antarctic-existing-field-fuel', theaterId: 'an_refuges', amountKg: 1e11}],
  assaults: [
    {id: 'north-atlantic-access', sourceTheaterId: 'ocn_s_atlantic', targetTheaterId: 'ocn_n_atlantic', assaultKg: 1e12, infiltrationKg: 0, defenseKg: 5e11, fuelKg: 4e11, objective: 'territory'},
    {id: 'north-pacific-access', sourceTheaterId: 'ocn_s_pacific', targetTheaterId: 'ocn_n_pacific', assaultKg: 1.2e12, infiltrationKg: 0, defenseKg: 5e11, fuelKg: 4e11, objective: 'territory'}],
  foodTheaterIds: ['ocn_n_atlantic', 'ocn_n_pacific'], minimumFoodHarvestFraction: .9,
  routes: [
    {id: 'south-asia-protected-fuel', linkId: 'planetary-artery-328', payerId: 'ocn_indian', fromId: 'ocn_indian', toId: 'as_south', repairKg: 0, action: 'planetary-metabolism-ship', cargo: {kind: 'fuel', amountKg: 1.5e12}},
    {id: 'andes-protected-fuel', linkId: 'planetary-artery-262', payerId: 'sa_southern', fromId: 'sa_southern', toId: 'sa_andes', repairKg: 0, action: 'planetary-metabolism-ship', cargo: {kind: 'fuel', amountKg: 2e11}},
    {id: 'north-atlantic-worker', linkId: 'planetary-artery-272', payerId: 'ocn_s_atlantic', fromId: 'ocn_s_atlantic', toId: 'ocn_n_atlantic', repairKg: 1.3e12, action: 'planetary-metabolism-found', cargo: {capitalKg: 1e13, reserveKg: 0, fuelKg: 1.5e12, profile: 'balanced'}},
    {id: 'north-pacific-worker', linkId: 'planetary-artery-412', payerId: 'ocn_s_pacific', fromId: 'ocn_s_pacific', toId: 'ocn_n_pacific', repairKg: 2.5e12, action: 'planetary-metabolism-found', cargo: {capitalKg: 2e13, reserveKg: 0, fuelKg: 2e12, profile: 'balanced'}},
    {id: 'southeast-retention-worker', linkId: 'planetary-artery-341', payerId: 'ocn_indian', fromId: 'ocn_indian', toId: 'as_southeast', repairKg: 1.4e12, action: 'planetary-metabolism-found', cargo: {capitalKg: 8e12, reserveKg: 7.5e12, fuelKg: 1.5e12, profile: 'balanced'}}],
});

export const AFRICAN_HYBRID_PACKAGE = Object.freeze({
  id: 'african-retention-grown-circulation', scopeName: 'African retention, grown cognition and ocean circulation',
  protectedRunwaySeconds: 4500, territorialDeadlineSeconds: 1200,
  supportTheaterId: 'af_east_south', retainedTargetPeople: 8e8, additionalRetainedPeople: 6e8,
  supportKg: 12e12, fixedSupportLotKg: 12e12, supportLossFraction: .02, captureFuelKg: 2e9,
  holdTheaterIds: ['af_west', 'an_refuges', 'ocn_n_atlantic', 'ocn_n_pacific', 'ocn_s_atlantic', 'ocn_s_pacific', 'ocn_indian', 'ocn_southern', 'sa_southern', 'sa_andes', 'as_south', 'as_southeast'],
  localRefuels: [{id: 'south-pacific-hybrid-fuel', theaterId: 'ocn_s_pacific', amountKg: 1.2e12},
    {id: 'west-africa-hybrid-fuel', theaterId: 'af_west', amountKg: 4e11},
    {id: 'antarctic-hybrid-fuel', theaterId: 'an_refuges', amountKg: 3e10}],
  assaults: [{id: 'african-local-access', sourceTheaterId: 'af_east_south', targetTheaterId: 'af_east_south', assaultKg: 1e11, infiltrationKg: 0, defenseKg: 5e10, fuelKg: 4e10, objective: 'territory'}],
  foodTheaterIds: ['af_east_south'], minimumFoodHarvestFraction: .98, holdFoodWhenComplete: true,
  regionalFoodPrerequisite: 'af_east_south',
  pairedNeural: {theaterId: 'ocn_n_atlantic', supportKg: 5e12, grownKg: 7.5e12, maximumSeconds: 1200, maximumLossFraction: .02},
  circulation: {sources: ['ocn_n_atlantic', 'ocn_n_pacific', 'ocn_indian'], supportSeconds: 4620, maximumSeconds: 1200, maximumLossFraction: .02},
  reclaims: [
    {routeId: 'indian-hybrid-reclaim', theaterId: 'ocn_indian', role: 'feeding', amountKg: 4e12, maximumSeconds: 600, trigger: 'initial'},
    {routeId: 'southern-hybrid-reclaim', theaterId: 'ocn_southern', role: 'feeding', amountKg: 5e12, maximumSeconds: 600, trigger: 'initial'}],
  routes: [
    {id: 'northern-africa-fuel', linkId: 'planetary-artery-272', payerId: 'ocn_n_atlantic', fromId: 'ocn_n_atlantic', toId: 'ocn_s_atlantic', repairKg: 0, action: 'planetary-metabolism-ship', cargo: {kind: 'fuel', amountKg: 3e12}},
    {id: 'indian-south-asia-hybrid-fuel', linkId: 'planetary-artery-328', payerId: 'ocn_indian', fromId: 'ocn_indian', toId: 'as_south', repairKg: 0, requiresReclaims: ['indian-hybrid-reclaim'], action: 'planetary-metabolism-ship', cargo: {kind: 'fuel', amountKg: 6e11}},
    {id: 'southern-relay-hybrid-fuel', linkId: 'planetary-artery-152', payerId: 'ocn_southern', fromId: 'ocn_southern', toId: 'sa_southern', repairKg: 0, requiresReclaims: ['southern-hybrid-reclaim'], action: 'planetary-metabolism-ship', cargo: {kind: 'fuel', amountKg: 3.5e11}},
    {id: 'andes-hybrid-fuel', linkId: 'planetary-artery-262', payerId: 'sa_southern', fromId: 'sa_southern', toId: 'sa_andes', repairKg: 0, requiresDelivered: ['southern-relay-hybrid-fuel'], action: 'planetary-metabolism-ship', cargo: {kind: 'fuel', amountKg: 1.2e11}},
    {id: 'african-hybrid-worker', linkId: 'planetary-artery-267', payerId: 'ocn_s_atlantic', fromId: 'ocn_s_atlantic', toId: 'af_east_south', repairKg: 1.5e12, requiresDelivered: ['northern-africa-fuel'], action: 'planetary-metabolism-found', cargo: {capitalKg: 6e12, reserveKg: 7e12, fuelKg: 2e12, profile: 'balanced'}}],
});

export function planNorthernFoodPackage(s, view, policy, state, upkeep, logistics = {}) {
  if (policy.foodPackage?.continuation) return planPaidTerritorialFollowon(s, view, policy, state, upkeep, logistics);
  if (policy.foodPackage?.geologyLots) return planGeologicalPackage(s, view, policy, state, upkeep);
  const data = policy.foodPackage, nodes = {...s.planetaryMetabolism.nodes}, commands = [], blockers = [];
  if (data.receiptBudgeted && !state.initialized && createHash('sha256').update(JSON.stringify(s)).digest('hex') !== data.originStateSha256) throw Error('This new paid package must start from its exact approved earned origin; resume uses its persisted commitments.');
  if (state.initialized) return {classification: 'persisted-earned-package-continuation', initialized: true, commands: [], blockers: [], state};
  for (const id of data.holdTheaterIds) {
    const r = nodes[id], body = view.proof.body.nodes.find(b => b.theaterId === id);
    if (r.commitment === 'hold') continue;
    if (r.processingRateKgPerSecond > 0 || r.standingHarvest?.enabled && body.harvestAccess?.ok) blockers.push(`Hold at ${id} would interrupt actual productive feeding.`);
    const payload = {theaterId: id}, q = quote(s, 'planetary-metabolism-hold', payload);
    if (!q.ok) blockers.push(`Hold at ${id}: ${q.reason}`);
    commands.push({action: 'planetary-metabolism-hold', payload, quote: q, why: 'Explicitly hold already exhausted or currently inaccessible feeding; preserve full neural operation, all working/guard anatomy and every real artery.'});
    nodes[id] = {...r, commitment: 'hold', standingHarvest: r.standingHarvest ? {...r.standingHarvest, enabled: false} : null};
  }
  for (const choice of data.localRefuels) {
    if (state.setupDone?.[choice.id]) continue;
    const r = nodes[choice.theaterId], payload = {theaterId: choice.theaterId, amountKg: choice.amountKg};
    if (data.disposition !== 'food' && choice.theaterId === 'ocn_southern' && !(r.reclaimOrder?.status === 'completed' && r.reclaimOrder.initialKg === 1e13)) blockers.push('The preceding exact Southern Ocean reclamation must actually finish before spending its earned reserve.');
    const q = quote(s, 'planetary-metabolism-refuel', payload);
    commands.push({action: 'planetary-metabolism-refuel', payload, quote: q, commitmentId: choice.id, why: 'Convert this exact actual local reserve into the declared long-package maintenance fuel; no food yield or remote money is precredited.'});
    if (!q.ok) blockers.push(`Local refuel at ${choice.theaterId}: ${q.reason}`);
    nodes[choice.theaterId] = {...r, reserveKg: r.reserveKg - choice.amountKg, fuelKg: r.fuelKg + choice.amountKg};
  }
  const projected = {...s, planetaryMetabolism: {...s.planetaryMetabolism, nodes}};
  const projectedView = getView(projected, {includePlanning: false}).planetaryInvasion;
  const body = new Map(projectedView.proof.body.nodes.map(r => [r.theaterId, r]));
  const budgets = Object.fromEntries(Object.values(nodes).map(r => [r.theaterId, {theaterId: r.theaterId,
    reserveKg: r.reserveKg, fuelKg: r.fuelKg, reserveFloorKg: planetaryMetabolismReserveFloor(projected, r.theaterId),
    upkeepKgPerSecond: upkeep(projected, r, body.get(r.theaterId)), reserveCommitmentKg: 0, fuelCommitmentKg: 0,
    incomingFuelKg: 0, incomingReserveKg: 0, committedFounderFuelKg: 0, conditionalReclaimFuelKg: 0, conditionalReclaimReserveKg: 0, conditionalFoodFuelKg: 0, conditionalFoodReserveKg: 0, arrivingBodyBootstrapFuelKg: 0, incomingRoles: {}, roleCommitments: Object.fromEntries(Object.keys(r.roles).map(k => [k, 0]))} ]));
  const assaults = data.assaults.filter(choice => !state.assaults?.[choice.id]).map(choice => {
    const {id} = choice, payload = packageAssaultPayload(projected, choice), currentQuote = quote(projected, 'planetary-assault', payload), budget = budgets[choice.sourceTheaterId];
    const founder = rows(policy.logisticsRoutes).find(r => rows(choice.requiresRoutes).includes(r.id) && r.toId === choice.sourceTheaterId && r.cargo.capitalKg);
    let assaultState = projected;
    if (founder) {
      const profile = PLANETARY_SWARM_PROFILES.find(p => p.id === founder.cargo.profile), donor = nodes[founder.fromId], receiver = nodes[founder.toId];
      const roles = Object.fromEntries(Object.entries(profile.roles).map(([role, fraction]) => [role, founder.cargo.capitalKg * fraction]));
      assaultState = {...projected, planetaryMetabolism: {...projected.planetaryMetabolism, nodes: {...nodes,
        [founder.fromId]: {...donor, roles: Object.fromEntries(Object.entries(donor.roles).map(([role, kg]) => [role, kg - roles[role]])), fuelKg: donor.fuelKg - founder.cargo.fuelKg, reserveKg: donor.reserveKg - founder.cargo.reserveKg},
        [founder.toId]: {...receiver, roles: Object.fromEntries(Object.entries(receiver.roles).map(([role, kg]) => [role, kg + roles[role]])), fuelKg: receiver.fuelKg + founder.cargo.fuelKg, reserveKg: receiver.reserveKg + founder.cargo.reserveKg}}}};
    }
    const q = quote(assaultState, 'planetary-assault', payload);
    if (!q.ok) blockers.push(`Territorial commitment ${id}: ${q.reason}`);
    for (const role of ['assault', 'infiltration', 'defense']) budget.roleCommitments[role] += choice[`${role}Kg`];
    budget.fuelCommitmentKg += choice.fuelKg;
    if (data.disposition === 'food' && !data.mobileFrontOnly && choice.sourceTheaterId !== choice.targetTheaterId) {
      const receiver = budgets[choice.targetTheaterId], bodyKg = choice.assaultKg + choice.infiltrationKg + choice.defenseKg;
      receiver.committedFounderFuelKg += Math.max(0, choice.fuelKg - (q.minimumFuel || choice.fuelKg));
      receiver.arrivingBodyBootstrapFuelKg += bodyKg * M.upkeepFuelKgPerTissueKgSecond * 1.2 * data.protectedRunwaySeconds + (data.maximumRefitFuelKg || 0) + .008e12 + bodyKg * .001;
    }
    const mobileFuelRequiredKg = data.mobileFrontOnly ? (q.minimumFuel || 0) + (choice.assaultKg + choice.infiltrationKg + choice.defenseKg) * M.upkeepFuelKgPerTissueKgSecond * 1.2 * data.protectedRunwaySeconds : null;
    if (mobileFuelRequiredKg !== null && mobileFuelRequiredKg > choice.fuelKg) blockers.push(`Mobile operation ${id} lacks its own whole-window carried fuel.`);
    return {id, action: 'planetary-assault', payload, quote: q, currentQuote, mobileFuelRequiredKg, mobileFuelMarginKg: mobileFuelRequiredKg === null ? null : choice.fuelKg - mobileFuelRequiredKg, requiresActualFounderReceipt: founder?.id || null, requiresRoutes: rows(choice.requiresRoutes)};
  });
  const routes = policy.logisticsRoutes.map(route => {
    const conditionalFuelKg = rows(route.requiresDelivered).reduce((n, id) => {const incoming = policy.logisticsRoutes.find(r => r.id === id); return n + (incoming?.cargo.kind === 'fuel' ? incoming.cargo.amountKg : 0);}, 0);
    const cargoState = conditionalFuelKg ? {...projected, planetaryMetabolism: {...projected.planetaryMetabolism, nodes: {...nodes, [route.fromId]: {...nodes[route.fromId], fuelKg: nodes[route.fromId].fuelKg + conditionalFuelKg}}}} : projected;
    const quoteRoute = route.linkFromRoute ? policy.logisticsRoutes.find(r => r.id === route.linkFromRoute) : route;
    const currentCargoQuote = route.repairOnly ? {ok: true, duration: 0, fuelKg: 0, repairOnly: true} : quote(routineWorkProjection(projected, route.fromId, 'transport'), route.action, logisticsPayload(route));
    const q = !route.repairOnly && (conditionalFuelKg || quoteRoute.repairKg) ? quote(routineWorkProjection(repairedRouteQuoteProjection(cargoState, quoteRoute), route.fromId, 'transport'), route.action, logisticsPayload(route, quoteRoute.linkId || `prospective:${quoteRoute.id}`)) : currentCargoQuote;
    const repair = route.repairKg > 0 ? quote(routineWorkProjection(projected, route.payerId, 'growth'), route.newLink ? 'planetary-metabolism-link' : 'planetary-metabolism-repair', logisticsConstructionPayload(route)) : null;
    const source = budgets[route.fromId], payer = budgets[route.payerId], receiver = budgets[route.toId];
    if (!q.ok) blockers.push(`Founder/cargo source ${route.id}: ${q.reason}`);
    if (repair && !repair.ok) blockers.push(`Route repair ${route.id}: ${repair.reason}`);
    payer.reserveCommitmentKg += route.repairKg; payer.fuelCommitmentKg += route.repairKg * M.maturationWorkPerKg * M.processingFuelKgPerRawKg;
    source.reserveCommitmentKg += route.cargo.reserveKg || (route.cargo.kind === 'reserve' ? route.cargo.amountKg : 0);
    receiver.incomingReserveKg += route.cargo.reserveKg || (route.cargo.kind === 'reserve' ? route.cargo.amountKg : 0);
    source.fuelCommitmentKg += (q.fuelKg || 0) + (route.cargo.fuelKg || 0) + (route.cargo.kind === 'fuel' ? route.cargo.amountKg : 0);
    source.upkeepKgPerSecond += route.repairKg * M.linkUpkeepFuelPerKgSecond;
    if (q.roles) for (const [role, kg] of Object.entries(q.roles)) source.roleCommitments[role] += kg;
    if (route.cargo.kind === 'fuel') {
      const earlierBridgeFuelKg = receiver.incomingFuelKg; receiver.incomingFuelKg += route.cargo.amountKg;
      if (!(q.duration > 0) || q.duration * 1.25 + 120 > (receiver.fuelKg + earlierBridgeFuelKg) / Math.max(1, receiver.upkeepKgPerSecond)) blockers.push(`Fuel bridge ${route.id} cannot reach its receiver before the actual protected local runway expires.`);
    }
    if (route.cargo.capitalKg) {
      for (const [role, kg] of Object.entries(q.roles || {})) receiver.incomingRoles[role] = (receiver.incomingRoles[role] || 0) + kg;
      if (data.disposition === 'food') receiver.fuelCommitmentKg += .018e12;
      const heldBody = body.get(route.toId), actualPerKg = heldBody.upkeepFuelKgPerSecond / Math.max(1, heldBody.tissueKg);
      // A combined transfer budget, not spendable receiver fuel: fund the whole
      // possible body lifetime across transit and destination, without counting
      // food yield or shortening the bill to a nominal arrival estimate.
      receiver.committedFounderFuelKg += route.cargo.fuelKg;
      receiver.arrivingBodyBootstrapFuelKg += route.cargo.capitalKg * Math.max(actualPerKg, M.upkeepFuelKgPerTissueKgSecond * (data.disposition === 'food' ? 1.2 : 1)) * data.protectedRunwaySeconds;
      if (data.pairedNeural || data.disposition === 'food') receiver.arrivingBodyBootstrapFuelKg += route.cargo.capitalKg * M.upkeepFuelKgPerTissueKgSecond * policy.maximumLogisticsTravelSeconds;
      if (route.cargo.fuelKg < route.cargo.capitalKg * M.upkeepFuelKgPerTissueKgSecond * policy.maximumLogisticsTravelSeconds) blockers.push(`Founder ${route.id} cannot maintain itself over the bounded gross-cargo journey.`);
    }
    return {...route, quote: q, currentCargoQuote, conditionalFuelKg, requiresActualReceipt: rows(route.requiresDelivered), requiresActualRouteMaturity: route.repairKg > 0, repairQuote: repair};
  });
  let capturePayload = null, captureQuote = null;
  if (data.supportTheaterId) {
  const target = budgets[data.supportTheaterId];
  target.reserveCommitmentKg += data.supportKg;
  capturePayload = {theaterId: data.supportTheaterId, people: data.additionalRetainedPeople || data.retainedTargetPeople, peopleSource: 'population', defenseKg: (data.additionalRetainedPeople || data.retainedTargetPeople) * policy.captureGuardKgPerPerson, fuelKg: 1e11};
  captureQuote = quote(projected, 'planetary-roundup', capturePayload);
  capturePayload.fuelKg = data.captureFuelKg || (captureQuote.minimumFuel || 0) * 1.1 + capturePayload.defenseKg * M.upkeepFuelKgPerTissueKgSecond * Math.max(0, policy.captureCustodyRunwaySeconds - 120);
  captureQuote = quote(projected, 'planetary-roundup', capturePayload);
  if (!captureQuote.ok && !data.regionalFoodPrerequisite) blockers.push(`Actual eligible retained capture source: ${captureQuote.reason}`);
  target.fuelCommitmentKg += capturePayload.fuelKg + (data.additionalRetainedPeople || data.retainedTargetPeople) * M.personRawKg * (2 * M.processingFuelKgPerRawKg + .00006 * data.protectedRunwaySeconds);
  target.arrivingBodyBootstrapFuelKg += data.supportKg * (4 * M.processingFuelKgPerRawKg + .00003 * data.protectedRunwaySeconds);
  }
  const reclaimQuotes = rows(data.reclaims).map(choice => {
    const payload = {theaterId: choice.theaterId, role: choice.role, amountKg: choice.amountKg, confirm: true};
    const q = quote(routineWorkProjection(projected, choice.theaterId, 'transport'), 'planetary-metabolism-reclaim', payload), b = budgets[choice.theaterId];
    if (!q.ok || !q.selfSustaining || q.coverageLostKm2 > 1e-7 || !(q.duration <= choice.maximumSeconds)) blockers.push(`Finite maintenance reclamation ${choice.routeId}: ${q.reason || 'protected amount, self-supply or deadline failed'}`);
    b.roleCommitments.feeding += choice.amountKg;
    b.upkeepKgPerSecond += (q.upkeepFuelKgPerSecondAfter || body.get(choice.theaterId).upkeepFuelKgPerSecond) - body.get(choice.theaterId).upkeepFuelKgPerSecond;
    b.conditionalReclaimFuelKg += q.netFuelYieldKg || 0; b.conditionalReclaimReserveKg += q.reserveYieldKg || 0;
    b.fuelCommitmentKg += 5e10; // Actual temporary maintenance during the work, not an extra yield.
    if (b.fuelKg < (body.get(choice.theaterId).upkeepFuelKgPerSecond * choice.maximumSeconds + b.fuelCommitmentKg)) blockers.push(`Source ${choice.theaterId} cannot maintain the actual reclaim before its finite receipts.`);
    return {...choice, payload, quote: q, limitation: 'Yields remain unavailable until native processing. Downstream loading and circulation wait for this identified real work.'};
  });
  let pairedNeural = null, circulation = null;
  if (data.pairedNeural) {
    const pair = data.pairedNeural, b = budgets[pair.theaterId], amount = pair.supportKg + pair.grownKg;
    pairedNeural = {support: quote(projected, 'planetary-neural-support-grow', {theaterId: pair.theaterId, amountKg: pair.supportKg}), grown: quote(projected, 'planetary-neural-cortex-grow', {theaterId: pair.theaterId, amountKg: pair.grownKg})};
    if (!pairedNeural.support.ok || !pairedNeural.grown.ok) blockers.push('The paired support/grown lot is not presently affordable at its real source.');
    b.reserveCommitmentKg += amount; b.fuelCommitmentKg += amount * (4 * M.processingFuelKgPerRawKg + .00003 * data.protectedRunwaySeconds);
  }
  if (data.circulation) {
    const c = data.circulation, payload = {stageId: 'circulation', sources: c.sources, confirm: true}, q = quote(projected, 'planetary-awakening-commit', payload);
    if (!q.ok) blockers.push(`Initial ocean circulation: ${q.reason}`);
    for (const component of q.components || []) {
      const b = budgets[component.theaterId]; b.reserveCommitmentKg += component.structureKg + component.targetKg * .000008 * c.supportSeconds;
      b.fuelCommitmentKg += component.structureKg * 2 * M.processingFuelKgPerRawKg;
    }
    const components = projectedView.cognition.attention.components, componentIds = [...new Set(c.sources.map(id => projectedView.cognition.attention.nodeFactors[id].componentId))];
    const attention = componentIds.map(id => {const current = components.find(c => c.id === id), sourceCount = c.sources.filter(source => projectedView.cognition.attention.nodeFactors[source].componentId === id).length; return {componentId: id, capacity: current.capacity, currentDemand: current.demand, addedDevelopingDemand: sourceCount * 2e12 / 6000 * 2};});
    circulation = {payload, quote: q, attention, dedicatedSupplySeconds: c.supportSeconds, limitation: 'Fresh actual component allocation is checked before commitment; no organ work or maturity is granted.'};
  }
  let organ = null;
  if (data.organ) {
    const o = data.organ, payload = {stageId: o.stageId, architecture: o.architecture, sources: o.sources, confirm: true};
    const q = quote(projected, 'planetary-awakening-commit', payload);
    if (!q.ok) blockers.push(`Selected ${o.stageId}: ${q.reason}`);
    for (const c of q.components || []) {
      const b = budgets[c.theaterId]; b.reserveCommitmentKg += c.structureKg + c.targetKg * .000008 * o.supportSeconds;
      b.fuelCommitmentKg += c.structureKg * 2 * M.processingFuelKgPerRawKg;
    }
    organ = {payload, quote: q, dedicatedSupplySeconds: o.supportSeconds, limitation: 'The actual new developing workload competes with all fronts and shared work; reduced attention can slow work but cannot create tissue or fuel.'};
  }
  const existingOrganSupply = data.existingOrganSupplySeconds ? quote(projected, 'planetary-awakening-supply-all', {seconds: data.existingOrganSupplySeconds}) : null;
  if (existingOrganSupply?.ok) for (const c of existingOrganSupply.supplies) budgets[c.theaterId].reserveCommitmentKg += c.amountKg;
  else if (data.existingOrganSupplySeconds && !/already holds/.test(existingOrganSupply?.reason || '')) blockers.push(`Existing organ maintenance: ${existingOrganSupply?.reason}`);
  if (data.regionalFoodPrerequisite) {
    const id = data.regionalFoodPrerequisite, b = budgets[id], stock = s.planetaryTheaters.theaters[id].stockKg;
    b.conditionalFoodReserveKg = stock * .6; b.conditionalFoodFuelKg = stock * (.25 - M.processingFuelKgPerRawKg);
    if (b.fuelKg - b.fuelCommitmentKg < b.upkeepKgPerSecond * data.territorialDeadlineSeconds) blockers.push('The African source lacks real fuel through its bounded initial territorial/food prerequisite.');
    b.foodReceiptRequiredBeforeSupport = true;
  }
  for (const b of Object.values(budgets)) {
    b.ringFencedReserveKg = data.protectedReserveKgByTheater?.[b.theaterId] || 0;
    b.futureWorkFuelRingFenceKg = data.futureWorkFuelRingFenceKgByTheater?.[b.theaterId] || 0;
    b.fuelCommitmentKg += b.futureWorkFuelRingFenceKg + (data.tacticalFuelAllowanceKg?.[b.theaterId] || 0);
    b.requiredFuelKg = b.upkeepKgPerSecond * data.protectedRunwaySeconds + b.fuelCommitmentKg + b.arrivingBodyBootstrapFuelKg;
    b.fuelMarginKg = b.fuelKg + b.incomingFuelKg + b.committedFounderFuelKg + b.conditionalReclaimFuelKg + b.conditionalFoodFuelKg - b.requiredFuelKg;
    b.reserveMarginKg = b.reserveKg + b.incomingReserveKg + b.conditionalReclaimReserveKg + b.conditionalFoodReserveKg - b.reserveCommitmentKg - b.reserveFloorKg - b.ringFencedReserveKg;
    const r = nodes[b.theaterId]; b.remainingRoles = Object.fromEntries(Object.entries(r.roles).map(([role, kg]) => [role, kg + (b.incomingRoles[role] || 0) - b.roleCommitments[role]]));
    if (b.fuelMarginKg < (data.receiptBudgeted ? b.upkeepKgPerSecond * 120 : 0)) blockers.push(`Regional holder ${b.theaterId} lacks ${-b.fuelMarginKg} kg of actually funded package fuel.`);
    if (b.reserveMarginKg < 0) blockers.push(`Combined local commitments at ${b.theaterId} exceed its protected reserve by ${-b.reserveMarginKg} kg.`);
    if (Object.values(b.remainingRoles).some(kg => kg < 0) || ['feeding', 'freight', 'synapse'].some(role => r.roles[role] > 0 && !(b.remainingRoles[role] > 0))) blockers.push(`Combined assault/founder roles at ${b.theaterId} remove unavailable or required working anatomy.`);
  }
  return {classification: 'authored-combined-local-package-preflight-not-earned-state', commands, assaults, routes, reclaimQuotes, pairedNeural, circulation, organ, existingOrganSupply, captureQuote: {payload: capturePayload, quote: captureQuote, limitation: 'Requote only after the real mature support and relocated guards arrive; this eligibility quote grants no captives.'}, budgets: Object.values(budgets), blockers,
    sourceFood: data.foodTheaterIds.map(id => ({theaterId: id, remainingStockKg: s.planetaryTheaters.theaters[id].stockKg, harvestedBeforeKg: s.planetaryTheaters.theaters[id].harvestedKg,
      access: body.get(id).harvestAccess, limitation: 'Not spendable until actual territorial work unlocks unconsumed ground. Any conditional food budget remains a prerequisite, not spendable currency; native receipt is mandatory before support.'}))};
}
export const CONTINENTAL_EARTH_PACKAGE = Object.freeze({
  id: 'continental-cortex-corridors-asia', scopeName: 'Continental cortex, worker corridors and three Asian fronts and two arrived-worker territorial fronts', disposition: 'food',
  protectedRunwaySeconds: 4500, territorialDeadlineSeconds: 1500, maximumCombatLossFraction: .25,
  holdTheaterIds: ['ocn_s_atlantic', 'ocn_s_pacific', 'ocn_indian', 'ocn_southern', 'ocn_n_atlantic', 'ocn_n_pacific', 'sa_southern', 'sa_andes', 'as_southeast', 'af_west', 'an_refuges', 'af_east_south', 'oc_pacific'],
  localRefuels: [
    {id: 'southeast-leading-arrival-buffer', theaterId: 'as_southeast', amountKg: .15e12},
    {id: 'indian-maintenance-and-bridge', theaterId: 'ocn_indian', amountKg: 2.6e12},
    {id: 'south-pacific-leading-buffer', theaterId: 'ocn_s_pacific', amountKg: .2e12},
    {id: 'southern-relay-maintenance', theaterId: 'ocn_southern', amountKg: 4.2e12},
    {id: 'west-african-maintenance', theaterId: 'af_west', amountKg: .4e12}],
  assaults: [
    {id: 'south-asian-territory', sourceTheaterId: 'as_south', targetTheaterId: 'as_south', assaultKg: .15e12, infiltrationKg: 0, defenseKg: .08e12, fuelKg: .06e12, objective: 'territory', fullUnheldArea: true},
    {id: 'chinese-territory', sourceTheaterId: 'as_southeast', targetTheaterId: 'as_china', assaultKg: .2e12, infiltrationKg: 0, defenseKg: .1e12, fuelKg: .08e12, objective: 'territory', fullUnheldArea: true, requiresRoutes: ['southeast-leading-fuel']},
    {id: 'northeast-territory', sourceTheaterId: 'ocn_n_pacific', targetTheaterId: 'as_northeast', assaultKg: .1e12, infiltrationKg: 0, defenseKg: .05e12, fuelKg: .06e12, objective: 'territory', fullUnheldArea: true, requiresRoutes: ['northeast-connection']},
    {id: 'european-territory', sourceTheaterId: 'eu_atlantic', targetTheaterId: 'eu_atlantic', assaultKg: .1e12, infiltrationKg: 0, defenseKg: .05e12, fuelKg: .06e12, objective: 'territory', fullUnheldArea: true, requiresRoutes: ['european-worker-corridor']},
    {id: 'american-territory', sourceTheaterId: 'na_us', targetTheaterId: 'na_us', assaultKg: .2e12, infiltrationKg: 0, defenseKg: .1e12, fuelKg: .12e12, objective: 'territory', fullUnheldArea: true, requiresRoutes: ['american-worker-corridor']}],
  foodTheaterIds: ['as_south', 'as_china', 'as_northeast', 'eu_atlantic', 'na_us'], firstFoodReceiptKg: 1e12, fullFoodTheaterIds: ['as_south'], minimumFoodHarvestFraction: .98,
  refitAfterVictory: ['as_china', 'as_northeast'], maximumRefitFuelKg: .005e12, holdFoodWhenComplete: true,
  existingOrganSupplySeconds: 4620,
  organ: {stageId: 'cortex', architecture: 'central', sources: ['oc_pacific'], structureKg: 1.2e12, supportSeconds: 4620, maximumSeconds: 1800, maximumLossFraction: .02},
  reclaims: [],
  routes: [
    {id: 'south-pacific-maintenance-fuel', linkId: 'planetary-artery-412', payerId: 'ocn_n_pacific', fromId: 'ocn_n_pacific', toId: 'ocn_s_pacific', repairKg: 0, action: 'planetary-metabolism-ship', cargo: {kind: 'fuel', amountKg: 3e12}},
    {id: 'south-atlantic-maintenance-fuel', linkId: 'planetary-artery-272', payerId: 'ocn_n_atlantic', fromId: 'ocn_n_atlantic', toId: 'ocn_s_atlantic', repairKg: 0, action: 'planetary-metabolism-ship', cargo: {kind: 'fuel', amountKg: 1e12}},
    {id: 'southern-relay-maintenance-fuel', linkId: 'planetary-artery-152', payerId: 'ocn_southern', fromId: 'ocn_southern', toId: 'sa_southern', repairKg: 0, action: 'planetary-metabolism-ship', cargo: {kind: 'fuel', amountKg: 1e12}},
    {id: 'antarctic-maintenance-fuel', linkId: 'planetary-artery-181', payerId: 'ocn_southern', fromId: 'ocn_southern', toId: 'an_refuges', repairKg: 0, action: 'planetary-metabolism-ship', cargo: {kind: 'fuel', amountKg: .08e12}},
    {id: 'andes-leading-fuel', linkId: 'planetary-artery-262', payerId: 'sa_southern', fromId: 'sa_southern', toId: 'sa_andes', repairKg: 0, action: 'planetary-metabolism-ship', cargo: {kind: 'fuel', amountKg: .05e12}},
    {id: 'andes-trailing-fuel', protectDonorHorizon: true, linkId: 'planetary-artery-262', payerId: 'sa_southern', fromId: 'sa_southern', toId: 'sa_andes', repairKg: 0, requiresDelivered: ['southern-relay-maintenance-fuel'], requiresDeparture: ['andes-leading-fuel'], action: 'planetary-metabolism-ship', cargo: {kind: 'fuel', amountKg: .25e12}},
    {id: 'south-asian-maintenance-fuel', linkId: 'planetary-artery-328', payerId: 'ocn_indian', fromId: 'ocn_indian', toId: 'as_south', repairKg: 0, action: 'planetary-metabolism-ship', cargo: {kind: 'fuel', amountKg: 1.2e12}},
    {id: 'southeast-leading-fuel', newLink: true, payerId: 'ocn_n_pacific', fromId: 'ocn_n_pacific', toId: 'as_southeast', repairKg: 2e12, action: 'planetary-metabolism-ship', cargo: {kind: 'fuel', amountKg: 1e12}},
    {id: 'southeast-trailing-fuel', linkFromRoute: 'southeast-leading-fuel', payerId: 'ocn_n_pacific', fromId: 'ocn_n_pacific', toId: 'as_southeast', repairKg: 0, requiresDeparture: ['southeast-leading-fuel'], action: 'planetary-metabolism-ship', cargo: {kind: 'fuel', amountKg: 3e12}},
    {id: 'indian-return-bridge', protectDonorHorizon: true, linkId: 'planetary-artery-341', payerId: 'as_southeast', fromId: 'as_southeast', toId: 'ocn_indian', repairKg: 0, requiresDelivered: ['southeast-leading-fuel', 'southeast-trailing-fuel'], action: 'planetary-metabolism-ship', cargo: {kind: 'fuel', amountKg: 1.5e12}},
    {id: 'northeast-connection', linkId: 'planetary-artery-1133', payerId: 'ocn_n_pacific', fromId: 'ocn_n_pacific', toId: 'as_northeast', repairKg: .1e12, repairOnly: true, cargo: {}},
    {id: 'european-worker-corridor', linkId: 'planetary-artery-705', payerId: 'ocn_n_atlantic', fromId: 'ocn_n_atlantic', toId: 'eu_atlantic', repairKg: 2e12, action: 'planetary-metabolism-found', cargo: {capitalKg: 10e12, reserveKg: 7e12, fuelKg: 7e12, profile: 'balanced'}},
    {id: 'american-worker-corridor', newLink: true, payerId: 'ocn_n_pacific', fromId: 'ocn_n_pacific', toId: 'na_us', repairKg: 1.5e12, requiresDeparture: ['southeast-leading-fuel', 'south-pacific-maintenance-fuel'], action: 'planetary-metabolism-found', cargo: {capitalKg: 10e12, reserveKg: .5e12, fuelKg: 3e12, profile: 'balanced'}}]
});

// Approved finite six-source mining policy. Senses/predation reserves remain
// protected local balances, never automatic organ purchases.
const geoShip = (id, n, fromId, toId, kind, amountKg, extra = {}) => ({id, linkId: `planetary-artery-${n}`, payerId: fromId, fromId, toId, repairKg: 0, action: 'planetary-metabolism-ship', cargo: {kind, amountKg}, ...extra});
const geoLot = (id, units, extractionMaximumSeconds, gates = {}) => ({id, theaterId: id, units, matchCurrentCapacity: true, mineralKg: 2e17, footprintKm2: 2500, rawWaterKg: 5e12, installationMaximumSeconds: 240, extractionMaximumSeconds, waterMaximumSeconds: 60, protectedReserveKg: 8.57e12, ...gates});
export const GEOLOGICAL_ANCHOR_PACKAGE = Object.freeze({
  id: 'six-source-fixed-geological-anchors', scopeName: 'Six actual fixed crust anchors and source-local cooling water', disposition: 'food',
  originStateSha256: '8a887e5f56a46daf8546673db4bd258532891687267a9b042b7ff36cf232c33b', protectedRunwaySeconds: 7500,
  territorialDeadlineSeconds: 1500, maximumCombatLossFraction: .25, assaults: [
    {id:'geo-meridian-territory',independent:true,sourceTheaterId:'as_china',targetTheaterId:'as_china',strongholdSiteId:'meridian',objective:'territory',assaultKg:150e6,infiltrationKg:0,defenseKg:0,fuelKg:30e6},
    {id:'geo-archipelago-territory',independent:true,sourceTheaterId:'as_southeast',targetTheaterId:'as_southeast',strongholdSiteId:'archipelago',objective:'territory',assaultKg:150e6,infiltrationKg:0,defenseKg:0,fuelKg:30e6}],
  holdTheaterIds: ['ocn_s_atlantic','ocn_s_pacific','ocn_indian','ocn_southern','ocn_n_atlantic','ocn_n_pacific','sa_southern','sa_andes','as_southeast','af_west','an_refuges','af_east_south','oc_pacific','as_south'],
  foodTheaterIds: ['eu_atlantic','na_us'], securedFoodTheaterIds: ['eu_atlantic','na_us'], fullFoodTheaterIds: ['eu_atlantic','na_us'], minimumFoodHarvestFraction: .98, holdFoodWhenComplete: true,
  existingOrganSupplySeconds: 7200, organSupplyRenewals: [{id:'existing-organ-renewal-6000',afterSeconds:6000,seconds:7200}],
  localRefuels: [
    {id:'geo-north-atlantic-refuel',theaterId:'ocn_n_atlantic',amountKg:4.2e12},
    {id:'geo-south-atlantic-leading-refuel',theaterId:'ocn_s_atlantic',amountKg:.6e12},
    {id:'geo-southern-leading-refuel',theaterId:'ocn_southern',amountKg:1e12},
    {id:'geo-indian-leading-refuel',theaterId:'ocn_indian',amountKg:.7e12},
    {id:'geo-eastern-europe-refuel',theaterId:'eu_eastern',amountKg:350e6},
    {id:'geo-southern-reclaim-refuel',theaterId:'ocn_southern',amountKg:5.2e12,requiresReclaims:['geo-southern-assault-reclaim','geo-southern-feeding-reclaim']},
    {id:'geo-indian-reclaim-refuel',theaterId:'ocn_indian',amountKg:2.7e12,requiresReclaims:['geo-indian-reclaim']},
    {id:'geo-south-atlantic-trailing-refuel',theaterId:'ocn_s_atlantic',amountKg:.6e12,requiresDelivered:['geo-atlantic-reserve']},
    {id:'geo-southern-trailing-refuel',theaterId:'ocn_southern',amountKg:1.3e12,requiresDelivered:['geo-southern-reserve']}],
  reclaims: [
    {routeId:'geo-south-pacific-reclaim',trigger:'initial',theaterId:'ocn_s_pacific',role:'feeding',amountKg:12e12,maximumSeconds:1200,minimumRemainingRoles:{feeding:3.947e12},maximumCoverageLossKm2:24000000},
    {routeId:'geo-southern-assault-reclaim',trigger:'initial',theaterId:'ocn_southern',role:'assault',amountKg:7e12,maximumSeconds:600,minimumRemainingRoles:{assault:1e12}},
    {routeId:'geo-southern-feeding-reclaim',trigger:'initial',theaterId:'ocn_southern',role:'feeding',amountKg:3e12,maximumSeconds:600,requiresReclaims:['geo-southern-assault-reclaim']},
    {routeId:'geo-indian-reclaim',trigger:'initial',theaterId:'ocn_indian',role:'feeding',amountKg:4e12,maximumSeconds:900},
    {routeId:'geo-west-african-reclaim',trigger:'initial',theaterId:'af_west',role:'feeding',amountKg:2e12,maximumSeconds:1900}],
  routes: [
    geoShip('geo-southern-sa-plant-reserve',152,'ocn_southern','sa_southern','reserve',.1e12),
    geoShip('geo-andes-leading-fuel',262,'sa_southern','sa_andes','fuel',.05e12),
    geoShip('geo-africa-leading-fuel',267,'ocn_s_atlantic','af_east_south','fuel',.7e12),
    geoShip('geo-central-europe-fuel',1241,'eu_eastern','eu_central','fuel',10e6),
    geoShip('geo-south-pacific-leading-fuel',412,'ocn_n_pacific','ocn_s_pacific','fuel',2e12),
    geoShip('geo-south-pacific-trailing-fuel',412,'ocn_n_pacific','ocn_s_pacific','fuel',4e12,{requiresDeparture:['geo-south-pacific-leading-fuel']}),
    geoShip('geo-southeast-leading-fuel',2358,'ocn_n_pacific','as_southeast','fuel',2.3e12),
    geoShip('geo-southeast-trailing-fuel',2358,'ocn_n_pacific','as_southeast','fuel',4.5e12,{requiresDeparture:['geo-southeast-leading-fuel']}),
    geoShip('geo-atlantic-leading-fuel',272,'ocn_n_atlantic','ocn_s_atlantic','fuel',4e12,{repairKg:2e12}),
    geoShip('geo-atlantic-trailing-fuel',272,'ocn_n_atlantic','ocn_s_atlantic','fuel',4.7e12,{linkFromRoute:'geo-atlantic-leading-fuel',requiresDeparture:['geo-atlantic-leading-fuel']}),
    geoShip('geo-atlantic-reserve',272,'ocn_n_atlantic','ocn_s_atlantic','reserve',20.8e12,{linkFromRoute:'geo-atlantic-leading-fuel',requiresDeparture:['geo-atlantic-trailing-fuel']}),
    geoShip('geo-africa-mining-fuel',267,'ocn_s_atlantic','af_east_south','fuel',3.2e12,{requiresDelivered:['geo-atlantic-leading-fuel'],requiresDeparture:['geo-africa-leading-fuel']}),
    geoShip('geo-africa-trailing-fuel',267,'ocn_s_atlantic','af_east_south','fuel',4e12,{requiresDelivered:['geo-atlantic-trailing-fuel'],requiresDeparture:['geo-africa-mining-fuel']}),
    geoShip('geo-africa-organ-reserve',267,'ocn_s_atlantic','af_east_south','reserve',8.6e12,{requiresDelivered:['geo-atlantic-reserve'],requiresSetup:['geo-south-atlantic-trailing-refuel'],requiresDeparture:['geo-africa-trailing-fuel']}),
    geoShip('geo-southern-reserve',159,'ocn_s_atlantic','ocn_southern','reserve',9.6e12,{repairKg:2e12,requiresConstructionDelivered:['geo-atlantic-reserve'],requiresDelivered:['geo-atlantic-reserve'],requiresSetup:['geo-south-atlantic-trailing-refuel']}),
    geoShip('geo-southern-sa-fuel',152,'ocn_southern','sa_southern','fuel',5.55e12,{requiresReclaims:['geo-southern-assault-reclaim','geo-southern-feeding-reclaim'],requiresSetup:['geo-southern-reclaim-refuel'],requiresDeparture:['geo-southern-sa-plant-reserve']}),
    geoShip('geo-antarctic-fuel',181,'ocn_southern','an_refuges','fuel',.08e12,{requiresSetup:['geo-southern-reclaim-refuel']}),
    geoShip('geo-andes-trailing-fuel',262,'sa_southern','sa_andes','fuel',.4e12,{requiresDelivered:['geo-southern-sa-fuel'],requiresDeparture:['geo-andes-leading-fuel'],protectDonorHorizon:true}),
    geoShip('geo-southern-sa-organ-reserve',152,'ocn_southern','sa_southern','reserve',8.6e12,{requiresDelivered:['geo-southern-reserve'],requiresSetup:['geo-southern-trailing-refuel'],requiresDeparture:['geo-southern-sa-fuel']}),
    geoShip('geo-south-asian-organ-reserve',328,'ocn_indian','as_south','reserve',3.3e12),
    geoShip('geo-indian-fuel-relay',341,'as_southeast','ocn_indian','fuel',3.9e12,{requiresDelivered:['geo-southeast-leading-fuel','geo-southeast-trailing-fuel'],protectDonorHorizon:true}),
    geoShip('geo-south-asian-mining-fuel',328,'ocn_indian','as_south','fuel',3.7e12,{requiresDelivered:['geo-indian-fuel-relay'],requiresSetup:['geo-indian-reclaim-refuel'],requiresDeparture:['geo-south-asian-organ-reserve']}),
    {id:'geo-oceania-founder',linkId:'planetary-artery-403',payerId:'ocn_s_pacific',fromId:'ocn_s_pacific',toId:'oc_pacific',repairKg:2e12,action:'planetary-metabolism-found',cargo:{capitalKg:10e12,reserveKg:1e12,fuelKg:6.5e12,profile:'balanced'},requiresReclaims:['geo-south-pacific-reclaim'],requiresDelivered:['geo-south-pacific-leading-fuel','geo-south-pacific-trailing-fuel']},
    geoShip('geo-oceania-organ-reserve',403,'ocn_s_pacific','oc_pacific','reserve',7.6e12,{linkFromRoute:'geo-oceania-founder',requiresDeparture:['geo-oceania-founder'],requiresReclaims:['geo-south-pacific-reclaim'],requiresDelivered:['geo-south-pacific-leading-fuel','geo-south-pacific-trailing-fuel']})],
  geologyLots: [
    geoLot('af_east_south',636,4400,{anchorRequiresDelivered:['geo-africa-mining-fuel']}),
    geoLot('as_south',676,4100,{anchorRequiresDelivered:['geo-indian-fuel-relay'],anchorRequiresDispatched:['geo-south-asian-mining-fuel']}),
    geoLot('eu_atlantic',901,3100,{requiresFood:['eu_atlantic']}),
    geoLot('na_us',901,3100,{requiresFood:['na_us']}),
    geoLot('sa_southern',740,3800,{installRequiresDelivered:['geo-southern-sa-plant-reserve'],anchorRequiresDelivered:['geo-southern-sa-fuel']}),
    geoLot('oc_pacific',970,2900,{installRequiresDelivered:['geo-oceania-founder']})],
  transitionFuelAllowanceKg: {ocn_s_pacific:.4626e12,ocn_southern:.153e12,ocn_indian:.0576e12,af_west:.0612e12},
  tacticalFuelAllowanceKg: {ocn_indian:.005458e12,ocn_southern:.004707e12,as_south:.003637e12,af_east_south:.003364e12,eu_atlantic:.003030e12,ocn_s_atlantic:.002008e12,ocn_n_pacific:.001436e12,oc_pacific:.001300e12,na_us:.001212e12,as_southeast:.000994e12,sa_southern:.000966e12,af_west:.000799e12,ocn_n_atlantic:.000398e12,an_refuges:.000103e12},
  laterOrganWorkFuelRingFenceKg: .1296e12, foodActivationAllowanceKg: .05e12
});

function planGeologicalPackage(s, view, policy, state, upkeep) {
  const data = policy.foodPackage, commands = [], blockers = [];
  if (state.initialized) return {classification:'persisted-earned-geological-package',initialized:true,commands,blockers,state};
  const actualHash=createHash('sha256').update(JSON.stringify(s)).digest('hex');
  if(actualHash!==data.originStateSha256) blockers.push('The new geological package requires its exact reviewed immutable origin; only a matching persisted stage may resume later.');
  const actual=s.planetaryMetabolism.nodes, body=new Map(view.proof.body.nodes.map(r=>[r.theaterId,r]));
  const budgets=Object.fromEntries(Object.values(actual).map(r=>[r.theaterId,{theaterId:r.theaterId,actualReserveKg:r.reserveKg,actualFuelKg:r.fuelKg,reserveKg:r.reserveKg,fuelKg:r.fuelKg,upkeepKgPerSecond:upkeep(s,r,body.get(r.theaterId)),fieldBillKgPerSecond:body.get(r.theaterId).upkeepFuelKgPerSecond,reserveCommitmentKg:0,fuelCommitmentKg:0,conditionalReserveKg:0,conditionalFuelKg:0,ringFencedReserveKg:0,receiptsRequired:[]} ]));
  const nodes=structuredClone(actual);
  for(const id of data.holdTheaterIds){if(actual[id].commitment!=='hold'){const payload={theaterId:id},q=quote(s,'planetary-metabolism-hold',payload);if(!q.ok)blockers.push(`Hold ${id}: ${q.reason}`);commands.push({action:'planetary-metabolism-hold',payload,quote:q,why:'Preserve exhausted source anatomy and its actual dormant field maintenance.'});}}
  const reclaimQuotes=[];
  for(const choice of data.reclaims){const payload={theaterId:choice.theaterId,role:choice.role,amountKg:choice.amountKg,confirm:true},projection={...s,planetaryMetabolism:{...s.planetaryMetabolism,nodes}},q=quote(routineWorkProjection(projection,choice.theaterId,'transport'),'planetary-metabolism-reclaim',payload),b=budgets[choice.theaterId];
    if(!q.ok||!q.selfSustaining||q.coverageLostKm2>(choice.maximumCoverageLossKm2||0)+1e-7||q.duration>choice.maximumSeconds)blockers.push(`Exact reclaim ${choice.routeId}: ${q.reason||'work/fuel/coverage bound changed'}`);
    if(q.ok){b.conditionalReserveKg+=q.reserveYieldKg;b.conditionalFuelKg+=q.netFuelYieldKg;b.upkeepKgPerSecond+=q.upkeepFuelKgPerSecondAfter-b.fieldBillKgPerSecond;b.fieldBillKgPerSecond=q.upkeepFuelKgPerSecondAfter;nodes[choice.theaterId]={...nodes[choice.theaterId],roles:{...q.remainingRoles}};}
    reclaimQuotes.push({...choice,payload,quote:q});
  }
  for(const entry of data.localRefuels){const b=budgets[entry.theaterId];b.reserveCommitmentKg+=entry.amountKg;b.fuelKg+=entry.amountKg;
    if(!rows(entry.requiresDelivered).length&&!rows(entry.requiresReclaims).length){const payload={theaterId:entry.theaterId,amountKg:entry.amountKg},q=quote(s,'planetary-metabolism-refuel',payload);if(!q.ok)blockers.push(`Initial refuel ${entry.id}: ${q.reason}`);commands.push({action:'planetary-metabolism-refuel',payload,quote:q,commitmentId:entry.id,why:'Pay this declared initial local maintenance conversion; later conversions wait for named native receipts.'});}}
  const assaults=data.assaults.map(entry=>{const payload=packageAssaultPayload(s,entry),q=quote(s,'planetary-assault',payload);if(!q.ok)blockers.push(`Named territorial order ${entry.id}: ${q.reason}`);budgets[entry.sourceTheaterId].fuelCommitmentKg+=entry.fuelKg;return {id:entry.id,action:'planetary-assault',payload,quote:q,independent:true,requiresRoutes:[]};});
  const sourceFood=data.foodTheaterIds.map(id=>{const t=s.planetaryTheaters.theaters[id],payload={theaterId:id,commitment:'resupply',maxSourceKg:t.stockKg,confirm:true},q=quote(s,'planetary-metabolism-harvest',payload),b=budgets[id];if(!q.ok)blockers.push(`Actual remaining food ${id}: ${q.reason}`);b.conditionalReserveKg+=t.stockKg*.6;b.conditionalFuelKg+=t.stockKg*(.25-M.processingFuelKgPerRawKg);b.fuelCommitmentKg+=(q.costKg||0)+data.foodActivationAllowanceKg;return {theaterId:id,remainingStockKg:t.stockKg,harvestedBeforeKg:t.harvestedKg,quote:q,payload,access:body.get(id).harvestAccess,limitation:'Only the actual remaining source and a new paid bounded order are selected. Prior food is not counted again.'};});
  for(const route of data.routes){const b=budgets[route.toId];b.conditionalReserveKg+=route.cargo.reserveKg||(route.cargo.kind==='reserve'?route.cargo.amountKg:0);b.conditionalFuelKg+=route.cargo.fuelKg||(route.cargo.kind==='fuel'?route.cargo.amountKg:0);b.receiptsRequired.push(route.id);}
  // A quote-only whole-package flow projection. Every incoming kilogram has
  // exactly one named finite donor/reclaim/food receipt; none is spendable here.
  const quoteNodes=Object.fromEntries(Object.entries(nodes).map(([id,r])=>[id,{...r,reserveKg:budgets[id].reserveKg+budgets[id].conditionalReserveKg-budgets[id].reserveCommitmentKg,fuelKg:budgets[id].fuelKg+budgets[id].conditionalFuelKg}]));
  let projected={...s,planetaryMetabolism:{...s.planetaryMetabolism,nodes:quoteNodes}};
  const routes=[];
  for(const route of data.routes){const parent=route.linkFromRoute?data.routes.find(r=>r.id===route.linkFromRoute):route,prospective=repairedRouteQuoteProjection(projected,parent),q=quote(routineWorkProjection(prospective,route.fromId,'transport'),route.action,logisticsPayload(route,parent.linkId)),repair=route.repairKg?quote(routineWorkProjection(projected,route.payerId,'growth'),'planetary-metabolism-repair',logisticsConstructionPayload(route)):null;
    if(!q.ok)blockers.push(`Funded route ${route.id}: ${q.reason}`);if(repair&&!repair.ok)blockers.push(`Funded repair ${route.id}: ${repair.reason}`);
    const from=budgets[route.fromId],payer=budgets[route.payerId],to=budgets[route.toId];payer.reserveCommitmentKg+=route.repairKg;payer.fuelCommitmentKg+=route.repairKg*M.maturationWorkPerKg*M.processingFuelKgPerRawKg;
    const link=s.planetaryMetabolism.links.find(l=>l.id===route.linkId);if(route.repairKg)budgets[link.fromId].upkeepKgPerSecond+=route.repairKg*M.linkUpkeepFuelPerKgSecond;
    from.reserveCommitmentKg+=route.cargo.reserveKg||(route.cargo.kind==='reserve'?route.cargo.amountKg:0);from.fuelCommitmentKg+=(q.fuelKg||0)+(route.cargo.fuelKg||0)+(route.cargo.kind==='fuel'?route.cargo.amountKg:0);
    if(route.cargo.capitalKg&&q.roles){const kg=route.cargo.capitalKg,fromFactor=body.get(route.fromId).upkeepFuelKgPerSecond/Math.max(1,body.get(route.fromId).tissueKg),toFactor=body.get(route.toId).upkeepFuelKgPerSecond/Math.max(1,body.get(route.toId).tissueKg);from.upkeepKgPerSecond-=kg*fromFactor;to.upkeepKgPerSecond+=kg*Math.max(toFactor,M.upkeepFuelKgPerTissueKgSecond*.6);to.fuelCommitmentKg+=kg*M.upkeepFuelKgPerTissueKgSecond*policy.maximumLogisticsTravelSeconds;
      for(const [role,amount]of Object.entries(q.roles)){quoteNodes[route.fromId].roles[role]-=amount;quoteNodes[route.toId].roles[role]+=amount;}}
    routes.push({...route,quote:q,repairQuote:repair,currentCargoQuote:quote(s,route.action,logisticsPayload(route)),requiresActualReceipt:true});
  }
  const existingOrganSupply=quote(s,'planetary-awakening-supply-all',{seconds:data.existingOrganSupplySeconds});if(!existingOrganSupply.ok)blockers.push(`Existing organ supply: ${existingOrganSupply.reason}`);
  for(const row of existingOrganSupply.supplies||[])budgets[row.theaterId].reserveCommitmentKg+=row.amountKg;
  for(const renewal of data.organSupplyRenewals)for(const stage of s.planetaryAwakening.stages)for(const c of stage.components)budgets[c.theaterId].reserveCommitmentKg+=c.livingKg*.000008*Math.min(renewal.afterSeconds,renewal.seconds);
  const geologyLots=data.geologyLots.map(lot=>{const b=budgets[lot.theaterId],p=routineWorkProjection(projected,lot.theaterId,'growth'),q=quote(p,'planetary-substrate-install',{theaterId:lot.theaterId,units:lot.units}),work=lot.units*(G.plantWorkKg+(G.plantRawMineralKg+G.plantRawWaterKg)*G.extractionWorkPerRawKg)+(lot.mineralKg/G.yield+lot.rawWaterKg)*G.extractionWorkPerRawKg;
    if(!q.ok)blockers.push(`Funded geological plant ${lot.id}: ${q.reason}`);b.reserveCommitmentKg+=lot.units*G.plantOrganicKg;b.fuelCommitmentKg+=work*M.processingFuelKgPerRawKg+data.laterOrganWorkFuelRingFenceKg;b.upkeepKgPerSecond+=lot.units*G.plantOrganicKg*G.upkeepPerOrganicKgSecond;b.ringFencedReserveKg=lot.protectedReserveKg;return {...lot,quote:q,workKg:work,limitation:'Capacity-matched actual units and phase gates are requoted at commitment. Future delivered body and local cash here are conditional planning only.'};});
  for(const b of Object.values(budgets)){b.fuelCommitmentKg+=(data.transitionFuelAllowanceKg[b.theaterId]||0)+(data.tacticalFuelAllowanceKg[b.theaterId]||0);b.reserveFloorKg=planetaryMetabolismReserveFloor(projected,b.theaterId);b.fuelMarginKg=b.fuelKg+b.conditionalFuelKg-b.fuelCommitmentKg-b.upkeepKgPerSecond*data.protectedRunwaySeconds;b.reserveMarginKg=b.reserveKg+b.conditionalReserveKg-b.reserveCommitmentKg-b.ringFencedReserveKg-b.reserveFloorKg;
    if(b.fuelMarginKg<b.upkeepKgPerSecond*120)blockers.push(`Holder ${b.theaterId} lacks its funded 120-second ending maintenance buffer by ${b.upkeepKgPerSecond*120-b.fuelMarginKg} kg.`);if(b.reserveMarginKg<0)blockers.push(`Holder ${b.theaterId} lacks ${-b.reserveMarginKg} kg protected local reserve.`);}
  return {classification:'authored-receipt-dependent-geological-budget-not-earned-state',originStateSha256:actualHash,commands,assaults,sourceFood,routes,reclaimQuotes,geologyLots,existingOrganSupply,budgets:Object.values(budgets),blockers,
    limitation:'All 7,500 seconds, both current-organ renewals, finite reclaim/food/cargo outputs, shared mining work, maintained refinery tissue and later-organ ring-fences are priced. Conditional outputs cannot pay a command before its named native receipt.'};
}

// One explicitly priced post-mining decision. Predation stays unpurchased.
export const SENSES_WESTASIA_PACKAGE = Object.freeze({
  "id": "six-continental-senses-and-west-asian-front",
  "scopeName": "Six continental senses and one funded West Asian territorial front",
  "disposition": "food",
  "originStateSha256": "def8d9171af0055ea9fc5a64da0ae653e03bca825a8642362c8524bd497b3a7a",
  "receiptBudgeted": true,
  "mobileFrontOnly": true,
  "protectedRunwaySeconds": 3000,
  "territorialDeadlineSeconds": 1800,
  "maximumCombatLossFraction": 0.25,
  "holdTheaterIds": [],
  "foodTheaterIds": [],
  "reclaims": [],
  "localRefuels": [
    {
      "id": "senses-refuel-ocn_n_atlantic",
      "theaterId": "ocn_n_atlantic",
      "amountKg": 3000000000000
    },
    {
      "id": "senses-refuel-ocn_indian",
      "theaterId": "ocn_indian",
      "amountKg": 240000000000
    },
    {
      "id": "senses-refuel-ocn_s_pacific",
      "theaterId": "ocn_s_pacific",
      "amountKg": 250000000000
    },
    {
      "id": "senses-refuel-af_west",
      "theaterId": "af_west",
      "amountKg": 100000000000
    },
    {
      "id": "senses-refuel-as_south",
      "theaterId": "as_south",
      "amountKg": 100000000000
    },
    {
      "id": "senses-refuel-eu_eastern",
      "theaterId": "eu_eastern",
      "amountKg": 150000000
    }
  ],
  "assaults": [
    {
      "id": "senses-west-asian-territory",
      "independent": true,
      "fullUnheldArea": true,
      "sourceTheaterId": "ocn_indian",
      "targetTheaterId": "as_west",
      "objective": "territory",
      "assaultKg": 600000000000,
      "infiltrationKg": 0,
      "defenseKg": 350000000000,
      "fuelKg": 300000000000
    }
  ],
  "organ": {
    "stageId": "senses",
    "sources": [
      "af_east_south",
      "as_south",
      "eu_atlantic",
      "na_us",
      "sa_southern",
      "oc_pacific"
    ],
    "structureKg": 600000000000.0,
    "supportSeconds": 7200,
    "additionalDedicatedFuelKg": 5280000000.0,
    "maximumSeconds": 420,
    "maximumLossFraction": 0.02
  },
  "routes": [
    {
      "id": "senses-southeast-leading",
      "arrivalByPackageSecond": 880,
      "linkId": "planetary-artery-2358",
      "payerId": "ocn_n_pacific",
      "fromId": "ocn_n_pacific",
      "toId": "as_southeast",
      "repairKg": 0,
      "action": "planetary-metabolism-ship",
      "cargo": {
        "kind": "fuel",
        "amountKg": 1000000000000.0
      }
    },
    {
      "id": "senses-southeast-trailing",
      "arrivalByPackageSecond": 1340,
      "linkId": "planetary-artery-2358",
      "payerId": "ocn_n_pacific",
      "fromId": "ocn_n_pacific",
      "toId": "as_southeast",
      "repairKg": 0,
      "action": "planetary-metabolism-ship",
      "cargo": {
        "kind": "fuel",
        "amountKg": 3000000000000.0
      },
      "requiresDeparture": [
        "senses-southeast-leading"
      ]
    },
    {
      "id": "senses-indian-leading",
      "dispatchByPackageSecond": 895,
      "arrivalByPackageSecond": 1370,
      "linkId": "planetary-artery-341",
      "payerId": "as_southeast",
      "fromId": "as_southeast",
      "toId": "ocn_indian",
      "repairKg": 0,
      "action": "planetary-metabolism-ship",
      "cargo": {
        "kind": "fuel",
        "amountKg": 800000000000.0
      },
      "requiresDelivered": [
        "senses-southeast-leading"
      ]
    },
    {
      "id": "senses-indian-trailing",
      "arrivalByPackageSecond": 1950,
      "linkId": "planetary-artery-341",
      "payerId": "as_southeast",
      "fromId": "as_southeast",
      "toId": "ocn_indian",
      "repairKg": 0,
      "action": "planetary-metabolism-ship",
      "cargo": {
        "kind": "fuel",
        "amountKg": 1600000000000.0
      },
      "requiresDelivered": [
        "senses-southeast-trailing"
      ],
      "requiresDeparture": [
        "senses-indian-leading"
      ]
    },
    {
      "id": "senses-south-asian-leading",
      "arrivalByPackageSecond": 1900,
      "linkId": "planetary-artery-328",
      "payerId": "ocn_indian",
      "fromId": "ocn_indian",
      "toId": "as_south",
      "repairKg": 0,
      "action": "planetary-metabolism-ship",
      "cargo": {
        "kind": "fuel",
        "amountKg": 200000000000.0
      },
      "requiresDelivered": [
        "senses-indian-leading"
      ]
    },
    {
      "id": "senses-south-asian-trailing",
      "arrivalByPackageSecond": 2450,
      "linkId": "planetary-artery-328",
      "payerId": "ocn_indian",
      "fromId": "ocn_indian",
      "toId": "as_south",
      "repairKg": 0,
      "action": "planetary-metabolism-ship",
      "cargo": {
        "kind": "fuel",
        "amountKg": 300000000000.0
      },
      "requiresDelivered": [
        "senses-indian-trailing"
      ],
      "requiresDeparture": [
        "senses-south-asian-leading"
      ]
    },
    {
      "id": "senses-south-atlantic",
      "linkId": "planetary-artery-272",
      "payerId": "ocn_n_atlantic",
      "fromId": "ocn_n_atlantic",
      "toId": "ocn_s_atlantic",
      "repairKg": 0,
      "action": "planetary-metabolism-ship",
      "cargo": {
        "kind": "fuel",
        "amountKg": 2400000000000.0
      },
      "requiresSetup": [
        "senses-refuel-ocn_n_atlantic"
      ]
    },
    {
      "id": "senses-african",
      "linkId": "planetary-artery-267",
      "payerId": "ocn_s_atlantic",
      "fromId": "ocn_s_atlantic",
      "toId": "af_east_south",
      "repairKg": 0,
      "action": "planetary-metabolism-ship",
      "cargo": {
        "kind": "fuel",
        "amountKg": 700000000000.0
      },
      "requiresDelivered": [
        "senses-south-atlantic"
      ]
    },
    {
      "id": "senses-southern",
      "linkId": "planetary-artery-159",
      "payerId": "ocn_s_atlantic",
      "fromId": "ocn_s_atlantic",
      "toId": "ocn_southern",
      "repairKg": 0,
      "action": "planetary-metabolism-ship",
      "cargo": {
        "kind": "fuel",
        "amountKg": 1000000000000.0
      },
      "requiresDelivered": [
        "senses-south-atlantic"
      ]
    },
    {
      "id": "senses-southern-sa",
      "linkId": "planetary-artery-152",
      "payerId": "ocn_southern",
      "fromId": "ocn_southern",
      "toId": "sa_southern",
      "repairKg": 0,
      "action": "planetary-metabolism-ship",
      "cargo": {
        "kind": "fuel",
        "amountKg": 200000000000.0
      }
    },
    {
      "id": "senses-antarctic",
      "linkId": "planetary-artery-181",
      "payerId": "ocn_southern",
      "fromId": "ocn_southern",
      "toId": "an_refuges",
      "repairKg": 0,
      "action": "planetary-metabolism-ship",
      "cargo": {
        "kind": "fuel",
        "amountKg": 20000000000.0
      }
    },
    {
      "id": "senses-andes",
      "linkId": "planetary-artery-262",
      "payerId": "sa_southern",
      "fromId": "sa_southern",
      "toId": "sa_andes",
      "repairKg": 0,
      "action": "planetary-metabolism-ship",
      "cargo": {
        "kind": "fuel",
        "amountKg": 150000000000.0
      }
    }
  ],
  "stopBeforeAllRoutes": true,
  "protectedReserveKgByTheater": {
    "af_east_south": 8464240000000.0,
    "as_south": 8464240000000.0,
    "eu_atlantic": 8464240000000.0,
    "na_us": 8464240000000.0,
    "sa_southern": 8464240000000.0,
    "oc_pacific": 8464240000000.0
  },
  "futureWorkFuelRingFenceKgByTheater": {
    "af_east_south": 128000000000.0,
    "as_south": 128000000000.0,
    "eu_atlantic": 128000000000.0,
    "na_us": 128000000000.0,
    "sa_southern": 128000000000.0,
    "oc_pacific": 128000000000.0
  },
  "tacticalFuelAllowanceKg": {
    "sa_southern": 392094913.65030205,
    "ocn_southern": 1418695586.6622956,
    "sa_amazon": 422199.855554787,
    "an_refuges": 41797014.25254981,
    "ocn_s_atlantic": 815190594.2237834,
    "ocn_indian": 2018945215.8254957,
    "af_west": 226077712.4781247,
    "af_east_south": 1365626857.2123427,
    "as_southeast": 403492990.043679,
    "ocn_n_atlantic": 161367279.45744377,
    "as_south": 1476513833.6259713,
    "as_west": 35954284.99249195,
    "oc_pacific": 527908958.02833873,
    "af_central": 890795.4312592362,
    "na_mexico": 4884.337021607802,
    "ocn_n_pacific": 583076717.8766047,
    "eu_eastern": 848269.97870175,
    "eu_atlantic": 1230001736.183821,
    "af_north": 456728.3145048732,
    "as_north": 192177.8467398151,
    "na_us": 492005708.913652,
    "na_northern": 52628.978770848706,
    "as_china": 14800878.60736517,
    "eu_central": 4625.8769789318385,
    "as_northeast": 7380947.342511186
  }
});

// Explicit follow-on from the senses review, not a restarted supply package.
export const NORTHASIA_FOLLOWON_PACKAGE = Object.freeze({
  ...SENSES_WESTASIA_PACKAGE, id: 'senses-maintenance-and-north-asian-command',
  scopeName: 'The existing senses and one paid North Asian territorial follow-on', stopForUnansweredNuclearWarning: true,
  continuation: {originStateSha256: '24be7a13565cefd48483599de7d6e1d50c15bb4dfa752810760e1f57e4239fea',
    inheritedPolicySha256: '9876ae87fd906b9b47793c10dddc62c628bbf05431fda368193de028c55bdda2', deadlineAt: 42732.5,
    commands: [
      {id: 'northasia-hold-west', action: 'planetary-metabolism-hold', payload: {theaterId: 'as_west'}},
      {id: 'northasia-hold-target', action: 'planetary-metabolism-hold', payload: {theaterId: 'as_north'}},
      {id: 'northasia-refuel-west', action: 'planetary-metabolism-refuel', payload: {theaterId: 'as_west', amountKg: 2e11}}]},
  tacticalFuelAllowanceKg: {...SENSES_WESTASIA_PACKAGE.tacticalFuelAllowanceKg, as_west: 1e9},
  assaults: [...SENSES_WESTASIA_PACKAGE.assaults,
    {id:'north-asian-territory',independent:true,sourceTheaterId:'as_west',targetTheaterId:'as_north',objective:'territory',
      assaultKg:2.5e11,infiltrationKg:0,defenseKg:1.5e11,fuelKg:1.2e11,fullUnheldArea:true,
      requiresAssaultWins:['senses-west-asian-territory']}]
});

function planPaidTerritorialFollowon(s, view, policy, state, upkeep, logistics) {
  if(policy.foodPackage.continuation.renewal)return planRenewedProductivePackage(s,view,policy,state,upkeep,logistics);
  const data=policy.foodPackage, commands=[], blockers=[], nodes={...s.planetaryMetabolism.nodes};
  if(state.extensionCommitments?.[data.id])return {classification:'persisted-earned-package-continuation',initialized:true,commands:[],blockers:[],state};
  if(state.deadlineAt!==data.continuation.deadlineAt)blockers.push('The inherited absolute supply deadline changed.');
  for(const entry of data.continuation.commands){if(state.setupDone?.[entry.id])continue;const q=quote(s,entry.action,entry.payload);if(!q.ok)blockers.push(`${entry.id}: ${q.reason}`);commands.push({...entry,commitmentId:entry.id,quote:q,why:'Select only the explicit post-milestone hold or local refuel. Preserve prior food, people, paid senses and every original cargo/deadline.'});const id=entry.payload.theaterId,r=nodes[id];nodes[id]=entry.action==='planetary-metabolism-refuel'?{...r,reserveKg:r.reserveKg-entry.payload.amountKg,fuelKg:r.fuelKg+entry.payload.amountKg}:{...r,commitment:'hold',standingHarvest:r.standingHarvest?{...r.standingHarvest,enabled:false}:null};}
  const remainingSeconds=state.deadlineAt-s.elapsed,body=new Map(view.proof.body.nodes.map(r=>[r.theaterId,r]));
  const budgets=Object.fromEntries(Object.values(nodes).map(r=>[r.theaterId,{theaterId:r.theaterId,reserveKg:r.reserveKg,fuelKg:r.fuelKg,upkeepKgPerSecond:upkeep(s,s.planetaryMetabolism.nodes[r.theaterId],body.get(r.theaterId)),incomingFuelKg:0,fuelCommitmentKg:(data.futureWorkFuelRingFenceKgByTheater[r.theaterId]||0)+(data.tacticalFuelAllowanceKg[r.theaterId]||0),reserveFloorKg:planetaryMetabolismReserveFloor(s,r.theaterId),ringFencedReserveKg:data.protectedReserveKgByTheater[r.theaterId]||0}]));
  for(const route of data.routes){const job=logistics[route.id];if(!job)blockers.push(`Inherited bridge ${route.id} has no persisted commitment.`);if(job?.status==='delivered')continue;if(!['ready','travelling'].includes(job?.status))blockers.push(`Inherited bridge ${route.id} is ${job?.status}; a new recovery decision is required.`);budgets[route.toId].incomingFuelKg+=Math.max(0,route.cargo.amountKg-(job?.lostKg||0));}
  const projected={...s,planetaryMetabolism:{...s.planetaryMetabolism,nodes:Object.fromEntries(Object.entries(nodes).map(([id,n])=>[id,{...n,fuelKg:n.fuelKg+budgets[id].incomingFuelKg}]))}},routes=[];
  for(const route of data.routes){const job=logistics[route.id];if(job?.status!=='ready')continue;const q=quote(routineWorkProjection(projected,route.fromId,'transport'),route.action,logisticsPayload(route));if(!q.ok)blockers.push(`Remaining receipt-funded relay ${route.id}: ${q.reason}`);budgets[route.fromId].fuelCommitmentKg+=route.cargo.amountKg+(q.fuelKg||0);routes.push({...route,quote:q,limitation:'Conditional cash comes only from the unchanged named pending bridge receipts; no native balance is credited.'});}
  const assaults=data.assaults.filter(a=>!state.assaults[a.id]).map(a=>{const payload=packageAssaultPayload(s,a),q=quote(s,'planetary-assault',payload);if(!q.ok)blockers.push(`Follow-on ${a.id}: ${q.reason}`);if(rows(a.requiresAssaultWins).some(id=>state.assaults[id]?.status!=='won'))blockers.push('The actual earlier territorial win is missing.');budgets[a.sourceTheaterId].fuelCommitmentKg+=a.fuelKg;const mobileFuelRequiredKg=(q.minimumFuel||0)+(a.assaultKg+a.infiltrationKg+a.defenseKg)*M.upkeepFuelKgPerTissueKgSecond*1.2*remainingSeconds;if(a.fuelKg<mobileFuelRequiredKg)blockers.push('The new mobile army lacks its own full remaining-window supply.');return {id:a.id,action:'planetary-assault',payload,quote:q,mobileFuelRequiredKg,mobileFuelMarginKg:a.fuelKg-mobileFuelRequiredKg};});
  for(const b of Object.values(budgets)){b.fuelMarginKg=b.fuelKg+b.incomingFuelKg-b.fuelCommitmentKg-b.upkeepKgPerSecond*remainingSeconds;b.reserveMarginKg=b.reserveKg-b.reserveFloorKg-b.ringFencedReserveKg;if(b.fuelMarginKg<b.upkeepKgPerSecond*120)blockers.push(`Holder ${b.theaterId} lacks its actual remaining-window fuel buffer.`);if(b.reserveMarginKg<0)blockers.push(`Holder ${b.theaterId} would spend protected local reserve.`);}
  return {classification:'explicit-paid-followon-preserving-earlier-commitments',initialized:true,commands,assaults,routes,sourceFood:[],budgets:Object.values(budgets),remainingSeconds,deadlineAt:state.deadlineAt,blockers};
}

// Two source-funded fronts within the unchanged senses maintenance window.
export const TWO_WORKER_FOLLOWON_PACKAGE = Object.freeze({
  ...NORTHASIA_FOLLOWON_PACKAGE, id: 'senses-maintenance-and-two-worker-fronts',
  scopeName: 'The existing senses and two paid continental territorial fronts',
  continuation: {originStateSha256: '03a4553c599f56b23bbb5d527dc12b1e3b098c9f6b7cdcf4cd432c468984b156',
    inheritedPolicySha256: 'e5b2d4f861d96d93d3620b4ec346e021cb7bc0c2a448bca4505a8df5b2760fb8', deadlineAt: 42732.5,
    reason: 'Explicit Europe and Northern America fronts after the earned North Asian win. Preserve every completed allocation and original maintenance bridge deadline.',
    scope: 'This continuation adds only the actual Northern American harvest hold and two source-funded territorial columns. Existing worker roles, guards, anatomy funds, paid senses and original maintenance cargoes remain protected. No food, capture, construction, predation or third front is selected. ',
    commands: [{id:'twofront-hold-northern-america',action:'planetary-metabolism-hold',payload:{theaterId:'na_northern'}}]},
  assaults: [...NORTHASIA_FOLLOWON_PACKAGE.assaults,
    {id:'central-europe-territory',independent:true,sourceTheaterId:'eu_atlantic',targetTheaterId:'eu_central',objective:'territory',
      assaultKg:3e11,infiltrationKg:0,defenseKg:1.5e11,fuelKg:1.5e11,fullUnheldArea:true,maximumSeconds:900,requiresAssaultWins:['north-asian-territory']},
    {id:'northern-america-territory',independent:true,sourceTheaterId:'na_us',targetTheaterId:'na_northern',objective:'territory',
      assaultKg:2e11,infiltrationKg:0,defenseKg:1e11,fuelKg:1.2e11,fullUnheldArea:true,maximumSeconds:1800,requiresAssaultWins:['north-asian-territory']}]
});

const RENEWED_PRODUCTIVE_SELECTION = {
  "id": "renewed-last-productive-fronts",
  "scopeName": "Four funded remaining productive fronts with actual maintenance renewal",
  "originStateSha256": "6f392529f2b8ec56679590e42213d7f0d0ee1b8e516c5aeef81f556e227dbb6e",
  "protectedRunwaySeconds": 3980,
  "continuation": {
    "renewal": true,
    "originStateSha256": "6f392529f2b8ec56679590e42213d7f0d0ee1b8e516c5aeef81f556e227dbb6e",
    "inheritedPolicySha256": "e2176507aab82edddb5cfb445a52c15a73d6336d8a7790c1c97f70ef5661ba5d",
    "previousDeadlineAt": 42732.5,
    "deadlineAt": 45732.5,
    "reason": "Explicit source-funded maintenance renewal and four bounded productive fronts. Preserve original paid bridge identities and their existing individual deadlines.",
    "scope": "Only four productive territorial columns, the specified finite fuel packets and one feeding reclamation are new. No named stronghold, capture, food, new anatomy, predation or ending purchase is selected. ",
    "commands": [
      {
        "id": "renewal-hold-amazon",
        "action": "planetary-metabolism-hold",
        "payload": {
          "theaterId": "sa_amazon"
        }
      },
      {
        "id": "renewal-refuel-ocn_n_atlantic",
        "action": "planetary-metabolism-refuel",
        "payload": {
          "theaterId": "ocn_n_atlantic",
          "amountKg": 5000000000000
        }
      },
      {
        "id": "renewal-refuel-ocn_southern",
        "action": "planetary-metabolism-refuel",
        "payload": {
          "theaterId": "ocn_southern",
          "amountKg": 300000000000
        }
      },
      {
        "id": "renewal-refuel-ocn_s_atlantic",
        "action": "planetary-metabolism-refuel",
        "payload": {
          "theaterId": "ocn_s_atlantic",
          "amountKg": 150000000000
        }
      },
      {
        "id": "renewal-refuel-ocn_s_pacific",
        "action": "planetary-metabolism-refuel",
        "payload": {
          "theaterId": "ocn_s_pacific",
          "amountKg": 1300000000000
        }
      },
      {
        "id": "renewal-refuel-af_west",
        "action": "planetary-metabolism-refuel",
        "payload": {
          "theaterId": "af_west",
          "amountKg": 300000000000
        }
      },
      {
        "id": "renewal-refuel-af_east_south",
        "action": "planetary-metabolism-refuel",
        "payload": {
          "theaterId": "af_east_south",
          "amountKg": 104000000000.0
        }
      },
      {
        "id": "renewal-refuel-as_south",
        "action": "planetary-metabolism-refuel",
        "payload": {
          "theaterId": "as_south",
          "amountKg": 94000000000.0
        }
      },
      {
        "id": "renewal-refuel-sa_southern",
        "action": "planetary-metabolism-refuel",
        "payload": {
          "theaterId": "sa_southern",
          "amountKg": 84000000000.0
        }
      },
      {
        "id": "renewal-refuel-na_us",
        "action": "planetary-metabolism-refuel",
        "payload": {
          "theaterId": "na_us",
          "amountKg": 200000000000
        }
      }
    ]
  },
  "newRoutes": [
    {
      "id": "renewal-atlantic-lead",
      "action": "planetary-metabolism-ship",
      "linkId": "planetary-artery-272",
      "payerId": "ocn_n_atlantic",
      "fromId": "ocn_n_atlantic",
      "toId": "ocn_s_atlantic",
      "repairKg": 0,
      "cargo": {
        "kind": "fuel",
        "amountKg": 500000000000
      },
      "arrivalByPackageSecond": 2730.0
    },
    {
      "id": "renewal-atlantic-tail",
      "action": "planetary-metabolism-ship",
      "linkId": "planetary-artery-272",
      "payerId": "ocn_n_atlantic",
      "fromId": "ocn_n_atlantic",
      "toId": "ocn_s_atlantic",
      "repairKg": 0,
      "cargo": {
        "kind": "fuel",
        "amountKg": 3450000000000
      },
      "arrivalByPackageSecond": 3010.0
    },
    {
      "id": "renewal-africa-lead",
      "action": "planetary-metabolism-ship",
      "linkId": "planetary-artery-267",
      "payerId": "ocn_s_atlantic",
      "fromId": "ocn_s_atlantic",
      "toId": "af_east_south",
      "repairKg": 0,
      "cargo": {
        "kind": "fuel",
        "amountKg": 500000000000
      },
      "arrivalByPackageSecond": 3260.0,
      "requiresDelivered": [
        "renewal-atlantic-lead"
      ],
      "dispatchWithinReceiptSeconds": 15,
      "requiresPaidRoutes": [
        "renewal-atlantic-tail"
      ],
      "donorPrefix": {
        "kind": "shipment",
        "routeId": "renewal-atlantic-tail",
        "deadlineAt": 42742.5
      }
    },
    {
      "id": "renewal-africa-tail",
      "action": "planetary-metabolism-ship",
      "linkId": "planetary-artery-267",
      "payerId": "ocn_s_atlantic",
      "fromId": "ocn_s_atlantic",
      "toId": "af_east_south",
      "repairKg": 0,
      "cargo": {
        "kind": "fuel",
        "amountKg": 1200000000000
      },
      "arrivalByPackageSecond": 3640.0,
      "requiresDelivered": [
        "renewal-atlantic-tail"
      ],
      "reservedRouteIds": [
        "renewal-africa-tail",
        "renewal-southern-atlantic"
      ]
    },
    {
      "id": "renewal-southern-atlantic",
      "action": "planetary-metabolism-ship",
      "linkId": "planetary-artery-159",
      "payerId": "ocn_s_atlantic",
      "fromId": "ocn_s_atlantic",
      "toId": "ocn_southern",
      "repairKg": 0,
      "cargo": {
        "kind": "fuel",
        "amountKg": 1350000000000
      },
      "arrivalByPackageSecond": 3510.0,
      "requiresDelivered": [
        "renewal-atlantic-tail"
      ],
      "reservedRouteIds": [
        "renewal-africa-tail",
        "renewal-southern-atlantic"
      ]
    },
    {
      "id": "renewal-northern-lead",
      "action": "planetary-metabolism-ship",
      "linkId": "planetary-artery-2358",
      "payerId": "ocn_n_pacific",
      "fromId": "ocn_n_pacific",
      "toId": "as_southeast",
      "repairKg": 0,
      "cargo": {
        "kind": "fuel",
        "amountKg": 1000000000000
      },
      "arrivalByPackageSecond": 2910.0
    },
    {
      "id": "renewal-northern-tail",
      "action": "planetary-metabolism-ship",
      "linkId": "planetary-artery-2358",
      "payerId": "ocn_n_pacific",
      "fromId": "ocn_n_pacific",
      "toId": "as_southeast",
      "repairKg": 0,
      "cargo": {
        "kind": "fuel",
        "amountKg": 3000000000000
      },
      "arrivalByPackageSecond": 3380.0
    },
    {
      "id": "renewal-indian-lead",
      "action": "planetary-metabolism-ship",
      "linkId": "planetary-artery-341",
      "payerId": "as_southeast",
      "fromId": "as_southeast",
      "toId": "ocn_indian",
      "repairKg": 0,
      "cargo": {
        "kind": "fuel",
        "amountKg": 1400000000000
      },
      "arrivalByPackageSecond": 3470.0,
      "requiresDelivered": [
        "renewal-northern-lead"
      ],
      "dispatchWithinReceiptSeconds": 15,
      "requiresPaidRoutes": [
        "renewal-northern-tail"
      ],
      "donorPrefix": {
        "kind": "shipment",
        "routeId": "renewal-northern-tail",
        "deadlineAt": 43112.5
      }
    },
    {
      "id": "renewal-indian-tail",
      "action": "planetary-metabolism-ship",
      "linkId": "planetary-artery-341",
      "payerId": "as_southeast",
      "fromId": "as_southeast",
      "toId": "ocn_indian",
      "repairKg": 0,
      "cargo": {
        "kind": "fuel",
        "amountKg": 1200000000000
      },
      "arrivalByPackageSecond": 3920.0,
      "requiresDelivered": [
        "renewal-northern-tail"
      ],
      "dispatchWithinReceiptSeconds": 15
    },
    {
      "id": "renewal-south-asian-renewal",
      "action": "planetary-metabolism-ship",
      "linkId": "planetary-artery-328",
      "payerId": "ocn_indian",
      "fromId": "ocn_indian",
      "toId": "as_south",
      "repairKg": 0,
      "cargo": {
        "kind": "fuel",
        "amountKg": 700000000000
      },
      "arrivalByPackageSecond": 3920.0,
      "requiresDelivered": [
        "renewal-indian-lead"
      ],
      "dispatchWithinReceiptSeconds": 15,
      "requiresPaidRoutes": [
        "renewal-indian-tail"
      ],
      "donorPrefix": {
        "kind": "shipment",
        "routeId": "renewal-indian-tail",
        "deadlineAt": 43652.5
      }
    },
    {
      "id": "renewal-southern-sa",
      "action": "planetary-metabolism-ship",
      "linkId": "planetary-artery-152",
      "payerId": "ocn_southern",
      "fromId": "ocn_southern",
      "toId": "sa_southern",
      "repairKg": 0,
      "cargo": {
        "kind": "fuel",
        "amountKg": 600000000000
      },
      "arrivalByPackageSecond": 2620.0,
      "requiresAcceptedReclaims": [
        "renewal-southern-feeding"
      ],
      "donorPrefix": {
        "kind": "reclaim",
        "reclaimId": "renewal-southern-feeding",
        "deadlineAt": 42272.5,
        "reservedRouteIds": [
          "renewal-southern-sa",
          "renewal-antarctic"
        ]
      }
    },
    {
      "id": "renewal-antarctic",
      "action": "planetary-metabolism-ship",
      "linkId": "planetary-artery-181",
      "payerId": "ocn_southern",
      "fromId": "ocn_southern",
      "toId": "an_refuges",
      "repairKg": 0,
      "cargo": {
        "kind": "fuel",
        "amountKg": 50000000000
      },
      "arrivalByPackageSecond": 2300.0,
      "requiresAcceptedReclaims": [
        "renewal-southern-feeding"
      ],
      "donorPrefix": {
        "kind": "reclaim",
        "reclaimId": "renewal-southern-feeding",
        "deadlineAt": 42272.5,
        "reservedRouteIds": [
          "renewal-southern-sa",
          "renewal-antarctic"
        ]
      }
    },
    {
      "id": "renewal-andes",
      "action": "planetary-metabolism-ship",
      "linkId": "planetary-artery-262",
      "payerId": "sa_southern",
      "fromId": "sa_southern",
      "toId": "sa_andes",
      "repairKg": 0,
      "cargo": {
        "kind": "fuel",
        "amountKg": 220000000000
      },
      "arrivalByPackageSecond": 2700.0,
      "requiresPaidRoutes": [
        "renewal-southern-sa"
      ],
      "donorPrefix": {
        "kind": "shipment",
        "routeId": "renewal-southern-sa",
        "deadlineAt": 42352.5
      }
    },
    {
      "id": "renewal-eastern-bridge",
      "action": "planetary-metabolism-ship",
      "linkId": "planetary-artery-730",
      "payerId": "as_west",
      "fromId": "as_west",
      "toId": "eu_eastern",
      "repairKg": 0,
      "cargo": {
        "kind": "fuel",
        "amountKg": 1000000000
      },
      "arrivalByPackageSecond": 2500.0
    }
  ],
  "newAssaults": [
    {
      "sourceTheaterId": "eu_central",
      "targetTheaterId": "eu_eastern",
      "objective": "territory",
      "assaultKg": 150000000000,
      "infiltrationKg": 0,
      "defenseKg": 80000000000,
      "fuelKg": 80000000000,
      "id": "renewal-eastern-europe",
      "independent": true,
      "fullUnheldArea": true,
      "requiresAssaultWins": [
        "central-europe-territory",
        "northern-america-territory"
      ]
    },
    {
      "sourceTheaterId": "na_us",
      "targetTheaterId": "na_mexico",
      "objective": "territory",
      "assaultKg": 120000000000,
      "infiltrationKg": 0,
      "defenseKg": 80000000000,
      "fuelKg": 100000000000,
      "id": "renewal-mexico",
      "independent": true,
      "fullUnheldArea": true,
      "requiresAssaultWins": [
        "central-europe-territory",
        "northern-america-territory"
      ],
      "requiresSetup": [
        "renewal-refuel-na_us"
      ]
    },
    {
      "sourceTheaterId": "sa_southern",
      "targetTheaterId": "sa_amazon",
      "objective": "territory",
      "assaultKg": 200000000000,
      "infiltrationKg": 0,
      "defenseKg": 100000000000,
      "fuelKg": 100000000000,
      "id": "renewal-amazon",
      "independent": true,
      "fullUnheldArea": true,
      "requiresAssaultWins": [
        "central-europe-territory",
        "northern-america-territory"
      ],
      "requiresRoutes": [
        "renewal-southern-sa"
      ]
    },
    {
      "sourceTheaterId": "ocn_southern",
      "targetTheaterId": "oc_australia",
      "objective": "territory",
      "assaultKg": 150000000000,
      "infiltrationKg": 0,
      "defenseKg": 80000000000,
      "fuelKg": 100000000000,
      "id": "renewal-australia",
      "independent": true,
      "fullUnheldArea": true,
      "requiresAssaultWins": [
        "central-europe-territory",
        "northern-america-territory"
      ],
      "requiresReclaims": [
        "renewal-southern-feeding"
      ],
      "requiresSetup": [
        "renewal-refuel-southern-after-reclaim"
      ]
    }
  ],
  "newReclaims": [
    {
      "routeId": "renewal-southern-feeding",
      "trigger": "initial",
      "theaterId": "ocn_southern",
      "role": "feeding",
      "amountKg": 1500000000000.0,
      "maximumSeconds": 520,
      "deadlineAt": 42272.5,
      "maximumCoverageLossKm2": 0,
      "minimumRemainingRoles": {
        "feeding": 1103000000000.0,
        "freight": 11773000000000.0,
        "synapse": 5886000000000.0,
        "defense": 7382000000000.0
      }
    }
  ],
  "newConditionalRefuels": [
    {
      "id": "renewal-refuel-southern-after-reclaim",
      "theaterId": "ocn_southern",
      "amountKg": 850000000000.0,
      "requiresReclaims": [
        "renewal-southern-feeding"
      ]
    }
  ],
  "tacticalFuelAllowanceKg": {
    "sa_southern": 517055218.208133,
    "ocn_southern": 1870832716.720523,
    "oc_australia": 0,
    "sa_amazon": 556751.4785561659,
    "an_refuges": 55117688.713525034,
    "ocn_s_atlantic": 1074991173.8463223,
    "ocn_indian": 2600745414.6902065,
    "ocn_s_pacific": 0,
    "af_west": 298128495.64188474,
    "sa_andes": 0,
    "af_east_south": 1800851026.340179,
    "as_southeast": 532085867.5441581,
    "ocn_n_atlantic": 212794899.64306128,
    "as_south": 1947076896.5399072,
    "as_west": 190148744.3785293,
    "oc_pacific": 696149878.2453033,
    "af_central": 1174691.210977627,
    "na_mexico": 6440.9712593885,
    "ocn_n_pacific": 768902743.1484386,
    "eu_eastern": 1118612.9312636086,
    "eu_atlantic": 1549012289.5041933,
    "af_north": 602286.9424914703,
    "as_north": 26204483.78328314,
    "na_us": 629343510.7163233,
    "na_northern": 19533351.076145634,
    "as_china": 19517906.58629781,
    "eu_central": 29202092.28538233,
    "as_northeast": 9733248.462756606
  },
  "inheritedReserveFloorGapTheaterIds": [
    "eu_central"
  ],
  "budgetOriginAt": 41752.5
};
export const RENEWED_PRODUCTIVE_PACKAGE = Object.freeze({...TWO_WORKER_FOLLOWON_PACKAGE,...RENEWED_PRODUCTIVE_SELECTION,
  continuation: {originStateSha256:'63b5a665a33f8f3eb20883df4114a2afa339bd990fbbd98f65c58ddd96bf639f',
    inheritedPolicySha256:'4d4cb556ed7e7904d37a9182bc9e27a8915bda792fe37554917238429e0ce6f0',deadlineAt:45732.5,commands:[],
    reason:'Explicit paid replacement of two mistaken controller recalls; actual returned cargo, both original fees and all original deadlines are preserved.'},
  shipmentReplacements:[
    {routeId:'renewal-atlantic-tail',returnedShipmentId:'planetary-freight-2436',originalKg:3.45e12,amountKg:3.40e12,spentFeeKg:53260047455.36261,deadlineAt:42742.5},
    {routeId:'renewal-northern-tail',returnedShipmentId:'planetary-freight-2438',originalKg:3e12,amountKg:3e12,spentFeeKg:51551114417.40521,deadlineAt:43112.5}],
  routes:[...TWO_WORKER_FOLLOWON_PACKAGE.routes,...RENEWED_PRODUCTIVE_SELECTION.newRoutes.map(r=>({...r,
    ...(r.id==='renewal-atlantic-tail'?{cargo:{...r.cargo,amountKg:3.40e12}}:{}),
    strictNativeReceiptCap:true,protectDonorHorizon:['renewal-africa-tail','renewal-southern-atlantic'].includes(r.id)}))],
  assaults:[...TWO_WORKER_FOLLOWON_PACKAGE.assaults,...RENEWED_PRODUCTIVE_SELECTION.newAssaults],
  reclaims:RENEWED_PRODUCTIVE_SELECTION.newReclaims,
  localRefuels:[...TWO_WORKER_FOLLOWON_PACKAGE.localRefuels,...RENEWED_PRODUCTIVE_SELECTION.newConditionalRefuels]});

// The single reviewed renewal reuses the existing finite command arrays. These
// combined balances are conditional affordability, never spendable native cash.
function planRenewedProductivePackage(s,view,policy,state,upkeep,logistics){
  const d=policy.foodPackage;
  if(state.extensionCommitments?.[d.id])return {classification:'persisted-earned-package-continuation',initialized:true,commands:[],blockers:[],state};
  const blockers=[],commands=[],nodes=structuredClone(s.planetaryMetabolism.nodes),body=new Map(view.proof.body.nodes.map(n=>[n.theaterId,n]));
  if(createHash('sha256').update(JSON.stringify(s)).digest('hex')!==d.continuation.originStateSha256)blockers.push('Renewal must begin at its exact reviewed earned origin.');
  for(const entry of d.continuation.commands){const q=quote(s,entry.action,entry.payload);if(!q.ok)blockers.push(`${entry.id}: ${q.reason}`);commands.push({...entry,commitmentId:entry.id,quote:q,why:'Pay only this explicitly reviewed local maintenance conversion or inherited harvest hold. No future cargo or reclamation is credited.'});const n=nodes[entry.payload.theaterId];if(entry.action==='planetary-metabolism-refuel'){n.reserveKg-=entry.payload.amountKg;n.fuelKg+=entry.payload.amountKg;}else{n.commitment='hold';if(n.standingHarvest)n.standingHarvest.enabled=false;}}
  const budgets=Object.fromEntries(Object.entries(nodes).map(([id,n])=>[id,{theaterId:id,currentReserveKg:s.planetaryMetabolism.nodes[id].reserveKg,reserveKg:n.reserveKg,fuelKg:n.fuelKg,reserveFloorKg:planetaryMetabolismReserveFloor(s,id),upkeepKgPerSecond:upkeep(s,s.planetaryMetabolism.nodes[id],body.get(id)),incomingFuelKg:0,reclaimFuelKg:0,reclaimReserveKg:0,conditionalRefuelKg:0,reserveCommitmentKg:0,fuelCommitmentKg:(d.tacticalFuelAllowanceKg[id]||0)+(d.futureWorkFuelRingFenceKgByTheater[id]||0),ringFencedReserveKg:d.protectedReserveKgByTheater[id]||0}]));
  for(const r of policy.logisticsRoutes.filter(r=>!d.newRoutes.some(n=>n.id===r.id))){const j=logistics[r.id];if(!j)blockers.push(`Inherited route ${r.id} is missing.`);if(j?.status==='delivered')continue;const sh=s.planetaryMetabolism.shipments.find(sh=>sh.id===j?.shipmentId);if(j?.status!=='travelling'||sh?.status!=='travelling')blockers.push(`Inherited route ${r.id} no longer has its actual travelling owner.`);else budgets[r.toId].incomingFuelKg+=sh.amountKg;}
  const projected={...s,planetaryMetabolism:{...s.planetaryMetabolism,nodes}};
  const reclaimQuotes=d.newReclaims.map(r=>{const payload={theaterId:r.theaterId,role:r.role,amountKg:r.amountKg,confirm:true},q=quote(routineWorkProjection(projected,r.theaterId,'transport'),'planetary-metabolism-reclaim',payload),b=budgets[r.theaterId];if(!q.ok||!q.selfSustaining||q.coverageLostKm2>r.maximumCoverageLossKm2||q.duration>r.deadlineAt-s.elapsed)blockers.push(`Reclaim ${r.routeId} no longer fits its exact amount, footprint or deadline: ${q.reason}`);b.reclaimFuelKg+=q.netFuelYieldKg||0;b.reclaimReserveKg+=q.reserveYieldKg||0;return {...r,payload,quote:q};});
  for(const r of d.newConditionalRefuels){const b=budgets[r.theaterId];b.conditionalRefuelKg+=r.amountKg;b.reserveCommitmentKg+=r.amountKg;}
  for(const r of d.newRoutes)budgets[r.toId].incomingFuelKg+=r.cargo.amountKg;
  const conditional={...s,planetaryMetabolism:{...s.planetaryMetabolism,nodes:Object.fromEntries(Object.entries(nodes).map(([id,n])=>[id,{...n,fuelKg:n.fuelKg+budgets[id].incomingFuelKg+budgets[id].reclaimFuelKg+budgets[id].conditionalRefuelKg}]))}};
  const routes=d.newRoutes.map(r=>{const q=quote(routineWorkProjection(conditional,r.fromId,'transport'),r.action,logisticsPayload(r));if(!q.ok)blockers.push(`Funded route ${r.id}: ${q.reason}`);budgets[r.fromId].fuelCommitmentKg+=r.cargo.amountKg+(q.fuelKg||0);return {...r,quote:q,limitation:'Conditional source-local plan only. Actual named receipt and fresh dispatch quote are mandatory.'};});
  const assaults=d.newAssaults.map(a=>{const payload=packageAssaultPayload(s,a),q=quote(conditional,'planetary-assault',payload),b=budgets[a.sourceTheaterId],mobileFuelRequiredKg=(q.minimumFuel||0)+(a.assaultKg+a.defenseKg+a.infiltrationKg)*M.upkeepFuelKgPerTissueKgSecond*1.2*(d.continuation.deadlineAt-s.elapsed);if(!q.ok||a.fuelKg<mobileFuelRequiredKg)blockers.push(`Column ${a.id} lacks its native quote or whole-window mobile fuel: ${q.reason}`);b.fuelCommitmentKg+=a.fuelKg;return {id:a.id,action:'planetary-assault',payload,quote:q,mobileFuelRequiredKg,mobileFuelMarginKg:a.fuelKg-mobileFuelRequiredKg};});
  for(const b of Object.values(budgets)){b.fuelMarginKg=b.fuelKg+b.incomingFuelKg+b.reclaimFuelKg+b.conditionalRefuelKg-b.fuelCommitmentKg-b.upkeepKgPerSecond*(d.continuation.deadlineAt-s.elapsed);b.endingReserveKg=b.reserveKg+b.reclaimReserveKg-b.reserveCommitmentKg;b.inheritedReserveFloorGapKg=0;let floor=b.reserveFloorKg;if(d.inheritedReserveFloorGapTheaterIds.includes(b.theaterId)){if(b.reserveKg!==b.currentReserveKg||b.reserveCommitmentKg)blockers.push(`Inherited reserve-gap holder ${b.theaterId} must make no reserve debit.`);b.inheritedReserveFloorGapKg=Math.max(0,floor-b.currentReserveKg);floor=Math.min(floor,b.currentReserveKg);}b.reserveMarginKg=b.endingReserveKg-floor-b.ringFencedReserveKg;if(b.fuelMarginKg<b.upkeepKgPerSecond*120)blockers.push(`Holder ${b.theaterId} lacks its reviewed final fuel floor.`);if(b.reserveMarginKg<0)blockers.push(`Holder ${b.theaterId} spends its protected anatomy ring or local reserve floor.`);}
  return {classification:'authored-renewal-with-actual-receipt-dependencies',initialized:true,commands,assaults,routes,reclaimQuotes,budgets:Object.values(budgets),sourceFood:[],remainingSeconds:d.continuation.deadlineAt-s.elapsed,deadlineAt:d.continuation.deadlineAt,blockers};
}

// Only the named renewal prefixes can use these real-owner proofs. No receipt
// amount is added to current fuel. Unrelated dispatch guards are unchanged.
export function namedRenewalPrefixProof(s,policy,route,logistics,reclaims,sourceUpkeepKgPerSecond,postDebitFuelKg){
  const rule=route.donorPrefix;if(!rule)return null;
  const d=policy.foodPackage,source=s.planetaryMetabolism.nodes[route.fromId],blocked=[];
  const cap=rule.deadlineAt,tacticalAllowanceKg=d.tacticalFuelAllowanceKg[route.fromId]||0,protectedWorkFuelKg=d.futureWorkFuelRingFenceKgByTheater[route.fromId]||0;
  let ownerId=null,arrivalEstimateAt=null;
  if(rule.kind==='shipment'){
    const incoming=policy.logisticsRoutes.find(r=>r.id===rule.routeId),job=logistics[rule.routeId],sh=s.planetaryMetabolism.shipments.find(sh=>sh.id===job?.shipmentId);
    ownerId=sh?.id;if(!incoming||job?.status!=='travelling'||sh?.status!=='travelling'||sh.returning||sh.kind!=='fuel'||sh.fromId!==incoming.fromId||sh.toId!==route.fromId||sh.linkId!==job.linkId||sh.initialKg!==incoming.cargo.amountKg||sh.amountKg<sh.initialKg*(1-policy.maximumLogisticsLossFraction)||sh.lostKg>sh.initialKg*policy.maximumLogisticsLossFraction||!(sh.paidFuelKg>0)||!(job.shipmentDeadlineAt<=cap)||s.elapsed-job.lastProgressAt>=policy.ownedWorkStallSeconds)blocked.push('Named paid inbound identity, surviving cargo or physical progress no longer matches.');
    if(sh&&incoming){const q=quote(s,'planetary-metabolism-ship',{linkId:sh.linkId,fromId:sh.fromId,kind:'fuel',amountKg:1});arrivalEstimateAt=s.elapsed+(q.queueSeconds||0)+sh.travelRemainingSeconds;if(!q.ok||q.arteryAccess?.blocked||!Number.isFinite(q.queueSeconds)||arrivalEstimateAt+policy.reviewSeconds>Math.min(cap,job.shipmentDeadlineAt))blocked.push('Actual inbound loading/travel no longer fits its original cap.');}
    if(rows(source.broods).length||s.planetaryMetabolism.links.some(l=>rows(l.constructionBroods).some(b=>b.payerTheaterId===route.fromId))||rows(s.planetarySubstrate?.nodes?.[route.fromId]?.projects).some(p=>p.status==='working'))blocked.push('Unpriced source work precedes the named inbound receipt.');
  }else if(rule.kind==='reclaim'){
    const job=reclaims[rule.reclaimId],order=source.reclaimOrder,choice=policy.logisticsReclaims.find(r=>r.routeId===rule.reclaimId);ownerId=order?.id;
    if(!choice||job?.status!=='working'||order?.id!==job.orderId||order.status!=='working'||order.role!=='feeding'||order.initialKg!==choice.amountKg||job.deadlineAt!==cap||!job.quotedSelfSustaining||s.elapsed-job.lastProgressAt>=policy.ownedWorkStallSeconds)blocked.push('Named accepted self-sustaining reclaim no longer owns progressing work and its original cap.');
    const rate=source.reclaimRateKgPerSecond||0;arrivalEstimateAt=rate>0?s.elapsed+order.remainingKg/rate:(job?.at+job?.quotedDuration);if(!Number.isFinite(arrivalEstimateAt)||arrivalEstimateAt>cap)blocked.push('Observed reclaim work cannot finish inside its original cap.');
  }else blocked.push('No approved named prefix kind exists.');
  const requiredFuelKg=sourceUpkeepKgPerSecond*(cap-s.elapsed+120)+tacticalAllowanceKg+protectedWorkFuelKg;
  if(!(cap>s.elapsed)||postDebitFuelKg<requiredFuelKg)blocked.push('Actual current cash does not cover the whole pre-receipt interval, protected work and 120-second floor.');
  return {ok:!blocked.length,blocked,ownerId,deadlineAt:cap,arrivalEstimateAt,postDebitFuelKg,requiredFuelKg,tacticalAllowanceKg,protectedWorkFuelKg,futureFuelCreditedKg:0};
}

export function paidShipmentQueueProgress(s,view,policy,job,logistics){
  const all=s.planetaryMetabolism.shipments,sh=all.find(x=>x.id===job.shipmentId),projection=rows(view.shipments).find(x=>x.id===job.shipmentId);
  if(!sh||sh.returning||sh.loadedKg>=sh.amountKg||!projection||projection.arteryAccess?.blocked||!(projection.loadingCapacityKgPerSecond>0)||!(projection.supplyFactor>0)||!Number.isFinite(projection.duration)||s.elapsed+projection.duration>job.shipmentDeadlineAt)return {waiting:false,predecessors:{}};
  const predecessors={};let progressing=false;
  for(const prior of all.slice(0,all.indexOf(sh)).filter(p=>p.status==='travelling'&&!p.returning&&p.linkId===sh.linkId&&p.fromId===sh.fromId)){
    const owned=Object.values(logistics).find(j=>j.shipmentId===prior.id);if(!owned||!(prior.paidFuelKg>0))continue;
    predecessors[prior.id]=prior.loadedKg;
    const last=job.queuePredecessors?.[prior.id];
    if(last!==undefined?prior.loadedKg>last+1e-6:owned.lastProgressAt===s.elapsed&&prior.loadedKg>0)progressing=true;
  }
  return {waiting:progressing,predecessors,queueSeconds:projection.queueSeconds,arrivalEstimateAt:s.elapsed+projection.duration};
}

// Explicit next paid decisions after the four earned national victories.
export const FINAL_RESISTANCE_SELECTION = Object.freeze({
  "strongholds": [
    {
      "sourceTheaterId": "eu_central",
      "targetTheaterId": "eu_central",
      "strongholdSiteId": "floodplain",
      "objective": "territory",
      "assaultKg": 150000000,
      "infiltrationKg": 0,
      "defenseKg": 0,
      "fuelKg": 30000000
    },
    {
      "sourceTheaterId": "eu_central",
      "targetTheaterId": "eu_central",
      "strongholdSiteId": "foundry",
      "objective": "territory",
      "assaultKg": 150000000,
      "infiltrationKg": 0,
      "defenseKg": 0,
      "fuelKg": 30000000
    },
    {
      "sourceTheaterId": "eu_central",
      "targetTheaterId": "eu_central",
      "strongholdSiteId": "plateau",
      "objective": "territory",
      "assaultKg": 150000000,
      "infiltrationKg": 0,
      "defenseKg": 0,
      "fuelKg": 30000000
    },
    {
      "sourceTheaterId": "af_east_south",
      "targetTheaterId": "af_east_south",
      "strongholdSiteId": "caldera",
      "objective": "territory",
      "assaultKg": 150000000,
      "infiltrationKg": 0,
      "defenseKg": 0,
      "fuelKg": 30000000
    },
    {
      "sourceTheaterId": "oc_australia",
      "targetTheaterId": "oc_australia",
      "strongholdSiteId": "desert",
      "objective": "territory",
      "assaultKg": 150000000,
      "infiltrationKg": 0,
      "defenseKg": 0,
      "fuelKg": 30000000
    },
    {
      "sourceTheaterId": "eu_atlantic",
      "targetTheaterId": "eu_atlantic",
      "strongholdSiteId": "icevault",
      "objective": "territory",
      "assaultKg": 150000000,
      "infiltrationKg": 0,
      "defenseKg": 0,
      "fuelKg": 30000000
    },
    {
      "sourceTheaterId": "sa_amazon",
      "targetTheaterId": "sa_amazon",
      "strongholdSiteId": "orbital",
      "objective": "territory",
      "assaultKg": 150000000,
      "infiltrationKg": 0,
      "defenseKg": 0,
      "fuelKg": 30000000
    }
  ],
  "clearance": {
    "action": "planetary-clearance-start",
    "payload": {
      "theaterId": "af_central",
      "assaultKg": 1209278530.7412775,
      "infiltrationKg": 838.9447550713153,
      "defenseKg": 595664894.9202386,
      "fuelKg": 180494426.46062714,
      "lossLimitKg": 902472132.3031356,
      "confirm": true
    }
  },
  "indianReserve": {
    "fromId": "as_southeast",
    "linkId": "planetary-artery-341",
    "kind": "reserve",
    "amountKg": 50000000000
  }
});
export const FINAL_RESISTANCE_PACKAGE = Object.freeze({...RENEWED_PRODUCTIVE_PACKAGE, continuation:{originStateSha256:"fdf90c9b6aa90e77ea192a1fd3579eda909d4f9aacf2b965e94353bf18962881",inheritedPolicySha256:"445a5f7cb9dd0dd0f074ba624f5e49e4b7e68e260e573aad60a360e1da6eee85",deadlineAt:45732.5,commands:[],reason:"Preserve all inherited cargo deadlines; add only named local resistance clearance and a real Indian reserve shipment before predatory construction."}});

export const PREDATORY_ANATOMY_PACKAGE=Object.freeze({...FINAL_RESISTANCE_PACKAGE,continuation:{originStateSha256:"0b446f2bec590ec60b9d18ca91dfe54094ad660babacd07dc584a2dc87687f75",inheritedPolicySha256:"737375403b3044b44c27fda7c159879fcf05d19af82b65bfac6b7f320d061118",deadlineAt:45732.5,commands:[],reason:"After real inherited receipts, commit source-local predatory organs and preserve them locally once mature; no harvest or hunt yet."}});

export const CENTRAL_INDUSTRY_PACKAGE=Object.freeze({...PREDATORY_ANATOMY_PACKAGE,continuation:{originStateSha256:"b03ab52198e2832f45831afd67fd118de0ec66f444fc32ecdc8df7f03ea3abab",inheritedPolicySha256:"2dd963316924b426a32bbba5d84b557fdf54a42cdfbd581cfb45734facfbb1ff",deadlineAt:45732.5,commands:[],reason:"Attack the actual surviving Central African production source with a paid neighboring column, while preserving standing clearance and local predation."}});

const FIRST_HARVEST_RECOVERY_PACKAGE=Object.freeze({...CENTRAL_INDUSTRY_PACKAGE,harvestRecovery:{refuels:[{theaterId:"af_east_south",amountKg:30e9},{theaterId:"ocn_s_atlantic",amountKg:10e9},{theaterId:"ocn_n_atlantic",amountKg:10e9}],shipment:{fromId:"eu_atlantic",linkId:"planetary-artery-705",kind:"fuel",amountKg:210e9},reclaim:{theaterId:"ocn_s_atlantic",role:"feeding",amountKg:500e9,confirm:true}},continuation:{originStateSha256:"6615bd1af7a50b6d99f805277e79e952ce49b8e9b57b4e5c05f6cc0aabb94f19",inheritedPolicySha256:"671ee8131ed509fbb250292bb95143736cad02887a145ac7b0de26062f01c3e6",previousDeadlineAt:45732.5,deadlineAt:45792.5,renewal:true,commands:[],reason:"Pay three finite local refuels, a real North Atlantic supply shipment and South Atlantic surplus reclamation. The latter loses1Mkm² actual tissue footprint. Continue only180native seconds; no future cargo credited early."}});

const PRIOR_WORLD_HARVEST_PACKAGE=Object.freeze({...FIRST_HARVEST_RECOVERY_PACKAGE,harvestRenewal:{"actions": [{"action": "planetary-metabolism-refuel", "payload": {"theaterId": "af_east_south", "amountKg": 360000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "as_south", "amountKg": 140000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "ocn_southern", "amountKg": 60000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "sa_southern", "amountKg": 55000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "ocn_indian", "amountKg": 100000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "ocn_s_pacific", "amountKg": 130000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "sa_andes", "amountKg": 24000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "ocn_s_atlantic", "amountKg": 100000000000}}, {"action": "planetary-metabolism-ship", "payload": {"fromId": "eu_atlantic", "linkId": "planetary-artery-705", "kind": "fuel", "amountKg": 70000000000}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "ocn_southern", "role": "feeding", "amountKg": 500000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "ocn_indian", "role": "feeding", "amountKg": 300000000000, "confirm": true}}], "contingentRefuels": [{"theaterId": "ocn_southern", "amountKg": 90000000000.0}, {"theaterId": "ocn_indian", "amountKg": 70000000000.0}], "households": [{"householdId": "shift-house", "siteId": "foundry", "theaterId": "eu_central"}, {"householdId": "garden-house", "siteId": "floodplain", "theaterId": "eu_central"}, {"householdId": "refuge-house", "siteId": "orbital", "theaterId": "sa_amazon"}]},continuation:{originStateSha256:"c3e5d649fdbefc302ad7cd60355810c5ca330744b9211698f6e700bc749fac59",inheritedPolicySha256:"98380bf7b8f40f66d877ced39a7ae9ba8c5a58ff2945c4f444829c66af9a9e11",previousDeadlineAt:45792.5,deadlineAt:46392.5,renewal:true,commands:[],reason:"Fund actual postwar maintenance from local reserves, finite exhausted-body reclamation and real cargo; reconquer three named homes and explicitly capture their surviving households after paid garrisons arrive."}});

const PRIOR_SECOND_HARVEST_PACKAGE=Object.freeze({...PRIOR_WORLD_HARVEST_PACKAGE,...{"postwarRenewal": {"actions": [{"action": "planetary-metabolism-refuel", "payload": {"theaterId": "ocn_n_atlantic", "amountKg": 30000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "ocn_southern", "amountKg": 100000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "ocn_indian", "amountKg": 80000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "as_southeast", "amountKg": 70000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "as_south", "amountKg": 270000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "sa_southern", "amountKg": 130000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "ocn_s_pacific", "amountKg": 350000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "na_us", "amountKg": 150000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "af_west", "amountKg": 65000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "an_refuges", "amountKg": 10000000000}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "ocn_n_atlantic", "role": "assault", "amountKg": 1000000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "af_east_south", "role": "assault", "amountKg": 1000000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "sa_andes", "role": "assault", "amountKg": 150000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "ocn_southern", "role": "assault", "amountKg": 1000000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "ocn_indian", "role": "assault", "amountKg": 1200000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "ocn_s_atlantic", "role": "assault", "amountKg": 400000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "as_southeast", "role": "assault", "amountKg": 1000000000000, "confirm": true}}, {"action": "planetary-awakening-supply-all", "payload": {"seconds": 1080}}, {"action": "planetary-metabolism-repair", "payload": {"theaterId": "na_mexico", "linkId": "planetary-artery-476", "amountKg": 419641813.7277649}}, {"action": "planetary-metabolism-repair", "payload": {"theaterId": "na_northern", "linkId": "planetary-artery-848", "amountKg": 585049043.7431136}}], "reclaimTheaterIds": ["ocn_n_atlantic", "af_east_south", "sa_andes", "ocn_southern", "ocn_indian", "ocn_s_atlantic", "as_southeast"]}, "continuation": {"originStateSha256": "2ec409e004433bf631c7d1e1c5766672be05a29dea1ea45afdab9167295f6f05", "inheritedPolicySha256": "94ee5fb355a5f24aefdab7157e31398bb324cc2dc1969ed21924ac794d263e0d", "previousDeadlineAt": 46392.5, "deadlineAt": 47252.5, "renewal": true, "commands": [], "reason": "Reclaim selected exhausted assault anatomy with actual footprint reductions, pay source-local maintenance and finish finite postwar feeding under one bounded 900-second allocation."}}});

const PRIOR_THIRD_HARVEST_PACKAGE=Object.freeze({...PRIOR_SECOND_HARVEST_PACKAGE,...{"postwarRenewal": {"id": "final-food-47202", "actions": [{"action": "planetary-metabolism-refuel", "payload": {"theaterId": "af_east_south", "amountKg": 150000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "as_southeast", "amountKg": 200000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "as_south", "amountKg": 5000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "ocn_n_atlantic", "amountKg": 300000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "ocn_s_pacific", "amountKg": 230000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "sa_southern", "amountKg": 75000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "na_us", "amountKg": 95000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "af_west", "amountKg": 45000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "ocn_southern", "amountKg": 220000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "sa_andes", "amountKg": 15000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "ocn_indian", "amountKg": 75000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "ocn_s_atlantic", "amountKg": 25000000000}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "af_east_south", "role": "defense", "amountKg": 500000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "as_southeast", "role": "defense", "amountKg": 500000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "as_south", "role": "assault", "amountKg": 500000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "an_refuges", "role": "assault", "amountKg": 30000000000, "confirm": true}}, {"action": "planetary-awakening-supply-all", "payload": {"seconds": 780}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "as_south", "amountKg": 60000000000.0}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "ocn_indian", "role": "assault", "amountKg": 120000000000.0, "confirm": true}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "af_west", "amountKg": 20000000000}}, {"action": "planetary-assault", "payload": {"sourceTheaterId": "af_west", "targetTheaterId": "af_north", "objective": "territory", "areaKm2": 5204960.033154424, "assaultKg": 300000000000, "defenseKg": 0, "infiltrationKg": 0, "fuelKg": 12000000000}}, {"action": "planetary-metabolism-repair", "payload": {"theaterId": "af_central", "linkId": "planetary-artery-544", "amountKg": 500000000000}}], "reclaimTheaterIds": ["af_east_south", "as_southeast", "as_south", "an_refuges"], "refuelCaps": {"af_east_south": 150000000000.0, "as_southeast": 100000000000.0, "as_south": 45000000000.0, "an_refuges": 0}, "organSupplyReclaimGate": {"theaterId": "ocn_indian", "actionIndex": 18}}, "continuation": {"originStateSha256": "7ae4415fbc0583b65e7b0e0ef81c1708f20b6267dd533d394dd13e474f33ac9e", "inheritedPolicySha256": "63b031cf3894f7160a28d7228ab5ba8ce52766f5e15eb8f95e8772e57279bc3b", "previousDeadlineAt": 47802.5, "deadlineAt": 47802.5, "renewal": false, "commands": [], "reason": "Pay the actual West African reinforcement to secure the remaining North African frontage and grow the real Central-to-East African support artery during ongoing harvest; no early cargo or maintenance extension."}}});

const PRIOR_FOURTH_HARVEST_PACKAGE=Object.freeze({...PRIOR_THIRD_HARVEST_PACKAGE,...{"postwarRenewal": {"id": "final-food-47742", "actions": [{"action": "planetary-metabolism-refuel", "payload": {"theaterId": "as_southeast", "amountKg": 300000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "af_east_south", "amountKg": 150000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "ocn_n_atlantic", "amountKg": 50000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "ocn_southern", "amountKg": 50000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "ocn_indian", "amountKg": 50000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "ocn_s_pacific", "amountKg": 215000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "an_refuges", "amountKg": 16200000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "na_us", "amountKg": 95000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "af_west", "amountKg": 40000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "oc_pacific", "amountKg": 60000000000}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "as_southeast", "role": "assault", "amountKg": 150000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "af_east_south", "role": "defense", "amountKg": 300000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "ocn_n_atlantic", "role": "defense", "amountKg": 500000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "ocn_s_atlantic", "role": "assault", "amountKg": 500000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "ocn_southern", "role": "defense", "amountKg": 500000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "ocn_indian", "role": "assault", "amountKg": 800000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "sa_andes", "role": "assault", "amountKg": 100000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "sa_southern", "role": "assault", "amountKg": 300000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "as_south", "role": "assault", "amountKg": 300000000000, "confirm": true}}, {"action": "planetary-awakening-supply-all", "payload": {"seconds": 780}}, {"action": "planetary-metabolism-priority", "payload": {"theaterId": "af_central", "priority": "transport"}}, {"action": "planetary-metabolism-ship", "payload": {"fromId": "af_central", "linkId": "planetary-artery-544", "kind": "reserve", "amountKg": 1000000000000}}], "reclaimTheaterIds": ["as_southeast", "af_east_south", "ocn_n_atlantic", "ocn_s_atlantic", "ocn_southern", "ocn_indian", "sa_andes", "sa_southern", "as_south"], "organSupplyReclaimGate": {"theaterId": "ocn_indian", "actionIndex": 15}}, "continuation": {"originStateSha256": "5cbfa1ea037e24f38e0902e026b3fb5ed0b8887d51ad3b6e5d9c29b4b45c16cf", "inheritedPolicySha256": "04ec926be7b2063942b9ac25e8b819ca3acd29fe49aade9b1c0c36df5d84f8ed", "previousDeadlineAt": 48342.5, "deadlineAt": 48342.5, "renewal": false, "commands": [], "reason": "Reserve actual shared freight for a capacity-sized 1T African neural-support shipment, preserving feeding and capture; no arrival credit before paid travel. Existing maintenance ceiling remains."}}});

const PRIOR_FIFTH_HARVEST_PACKAGE=Object.freeze({...PRIOR_FOURTH_HARVEST_PACKAGE,...{"postwarRenewal": {"id": "final-food-48302", "actions": [{"action": "planetary-metabolism-refuel", "payload": {"theaterId": "af_east_south", "amountKg": 100000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "as_southeast", "amountKg": 100000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "ocn_n_atlantic", "amountKg": 100000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "na_us", "amountKg": 90000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "af_west", "amountKg": 30000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "oc_pacific", "amountKg": 110000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "eu_atlantic", "amountKg": 40000000000}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "as_southeast", "role": "defense", "amountKg": 400000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "ocn_n_atlantic", "role": "assault", "amountKg": 200000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "ocn_s_atlantic", "role": "assault", "amountKg": 300000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "ocn_southern", "role": "defense", "amountKg": 300000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "ocn_indian", "role": "assault", "amountKg": 500000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "sa_andes", "role": "assault", "amountKg": 150000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "sa_southern", "role": "assault", "amountKg": 600000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "as_south", "role": "assault", "amountKg": 400000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "ocn_s_pacific", "role": "assault", "amountKg": 150000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "an_refuges", "role": "assault", "amountKg": 50000000000, "confirm": true}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "ocn_s_pacific", "amountKg": 80000000000.0}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "ocn_s_pacific", "role": "assault", "amountKg": 150000000000.0, "confirm": true}}, {"action": "planetary-metabolism-allocate", "payload": {"theaterId": "af_north", "profile": "feeding"}}, {"action": "planetary-awakening-supply-all", "payload": {"seconds": 780}}, {"action": "planetary-clearance-stop", "payload": {"theaterId": "af_central"}}, {"action": "planetary-clearance-start", "payload": {"theaterId": "af_central", "assaultKg": 5000000000.0, "infiltrationKg": 0, "defenseKg": 5000000000.0, "fuelKg": 1000000000.0, "lossLimitKg": 902472132.3031356, "confirm": true}}, {"action": "planetary-metabolism-ship", "payload": {"fromId": "af_central", "linkId": "planetary-artery-544", "kind": "reserve", "amountKg": 2000000000000.0}}], "reclaimTheaterIds": ["as_southeast", "ocn_n_atlantic", "ocn_s_atlantic", "ocn_southern", "ocn_indian", "sa_andes", "sa_southern", "as_south", "ocn_s_pacific", "an_refuges"], "actionReclaimGates": {"17": {"theaterId": "ocn_s_pacific", "actionIndex": 15}, "18": {"theaterId": "ocn_s_pacific", "actionIndex": 15}}, "reclaimCompletionActionIndices": {"ocn_s_pacific": 18}, "refuelForNextReclaim": {"17": 18}, "clearanceReturnGates": {"22": "af_central"}, "arrivalRefuels": [{"theaterId": "af_east_south", "shipmentId": "planetary-freight-2632"}]}, "continuation": {"originStateSha256": "b28a8d8a250ff87c141a4b71092a7682a7fb7e9598ae605a524bcd9798ccbfcb", "inheritedPolicySha256": "a1e7b6603e31876c6536455eb4def0c7792868a7be1ca65e555a8dfdabc7f833", "previousDeadlineAt": 48902.5, "deadlineAt": 48902.5, "renewal": false, "commands": [], "reason": "Use canonical existing native upkeep for paid follow-ups and send the selected2T reserve packet through the real mature African artery. Preserve prior controller conservatism, damage, custody and paid outcomes."}}});

const PRIOR_SIXTH_HARVEST_PACKAGE=Object.freeze({...PRIOR_FIFTH_HARVEST_PACKAGE,...{"postwarRenewal": {"id": "final-food-48842", "actions": [{"action": "planetary-metabolism-refuel", "payload": {"theaterId": "af_east_south", "amountKg": 350000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "as_southeast", "amountKg": 80000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "ocn_n_atlantic", "amountKg": 80000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "ocn_southern", "amountKg": 35000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "ocn_s_pacific", "amountKg": 10000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "af_west", "amountKg": 40000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "eu_atlantic", "amountKg": 170000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "na_us", "amountKg": 80000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "oc_pacific", "amountKg": 90000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "sa_andes", "amountKg": 20000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "as_south", "amountKg": 150000000000}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "ocn_s_atlantic", "amountKg": 50000000000}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "as_southeast", "role": "feeding", "amountKg": 500000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "ocn_n_atlantic", "role": "defense", "amountKg": 200000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "ocn_southern", "role": "defense", "amountKg": 400000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "ocn_indian", "role": "assault", "amountKg": 300000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "as_south", "role": "defense", "amountKg": 200000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "ocn_s_pacific", "role": "assault", "amountKg": 150000000000, "confirm": true}}, {"action": "planetary-awakening-supply-all", "payload": {"seconds": 780}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "ocn_s_pacific", "amountKg": 80000000000.0}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "ocn_s_pacific", "role": "assault", "amountKg": 150000000000.0, "confirm": true}}, {"action": "planetary-assault", "payload": {"sourceTheaterId": "af_east_south", "targetTheaterId": "af_central", "strongholdSiteId": "forest", "objective": "territory", "assaultKg": 150000000.0, "infiltrationKg": 0, "defenseKg": 0, "fuelKg": 30000000.0}}, {"action": "planetary-invasion-garrison", "payload": {"theaterId": "af_central", "siteId": "forest", "defenseKg": 10000, "fuelKg": 1000000.0}}, {"action": "planetary-roundup", "payload": {"theaterId": "af_central", "sourceTheaterId": "af_central", "targetTheaterId": "af_central", "siteId": "forest", "peopleSource": "population", "people": 9000000, "defenseKg": 198000000.0, "fuelKg": 30000000.0}}, {"action": "planetary-metabolism-ship", "payload": {"fromId": "ocn_n_pacific", "linkId": "planetary-artery-2358", "kind": "reserve", "amountKg": 2000000000000.0}}], "reclaimTheaterIds": ["as_southeast", "ocn_n_atlantic", "ocn_southern", "ocn_indian", "as_south", "ocn_s_pacific"], "actionReclaimGates": {"19": {"theaterId": "ocn_s_pacific", "actionIndex": 17}, "20": {"theaterId": "ocn_s_pacific", "actionIndex": 17}}, "reclaimCompletionActionIndices": {"ocn_s_pacific": 20}, "refuelForNextReclaim": {"19": 20}, "priorityAfterLoading": [{"shipmentId": "planetary-freight-2653", "theaterId": "af_central", "priority": "feeding"}], "processNamedRoundups": [{"actionIndex": 23, "theaterId": "af_central", "siteId": "forest"}]}, "continuation": {"originStateSha256": "52c5ccb740a43ddacf5589ab8ea3f2609c2e0e091a1a11e2e12efbe68dab687c", "inheritedPolicySha256": "2e2583644631c01666f3ba22efff734537fc9dc2e5deacddaa3c64275ee5c826", "previousDeadlineAt": 49442.5, "deadlineAt": 49442.5, "renewal": false, "commands": [], "reason": "Pay the selected actual2T SoutheastAsian neural-support shipment now, without advancing simulation beyond the current maintenance boundary; final source-local funding is a separate next allocation."}}});

export const WORLD_HARVEST_PACKAGE=Object.freeze({...PRIOR_SIXTH_HARVEST_PACKAGE,...{"postwarRenewal": {"id": "final-support-49402", "actions": [{"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "ocn_n_atlantic", "role": "feeding", "amountKg": 400000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "as_southeast", "role": "feeding", "amountKg": 900000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "af_east_south", "role": "feeding", "amountKg": 600000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "sa_southern", "role": "defense", "amountKg": 1000000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "ocn_s_atlantic", "role": "defense", "amountKg": 2800000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "oc_pacific", "role": "assault", "amountKg": 800000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "eu_atlantic", "role": "assault", "amountKg": 1600000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "eu_atlantic", "role": "defense", "amountKg": 1000000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "sa_andes", "role": "defense", "amountKg": 250000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "ocn_indian", "role": "assault", "amountKg": 3000000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "ocn_southern", "role": "defense", "amountKg": 2700000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "ocn_s_pacific", "role": "assault", "amountKg": 1800000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "as_south", "role": "defense", "amountKg": 800000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "as_south", "role": "assault", "amountKg": 250000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "as_south", "role": "feeding", "amountKg": 1000000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "an_refuges", "role": "defense", "amountKg": 110000000000, "confirm": true}}, {"action": "planetary-metabolism-refuel", "payload": {"theaterId": "af_east_south", "amountKg": 121858221640}}, {"action": "planetary-metabolism-ship", "payload": {"fromId": "eu_atlantic", "linkId": "planetary-artery-705", "kind": "reserve", "amountKg": 800000000000}}, {"action": "planetary-metabolism-ship", "payload": {"fromId": "ocn_s_atlantic", "linkId": "planetary-artery-272", "kind": "reserve", "amountKg": 800000000000}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "oc_pacific", "role": "assault", "amountKg": 200000000000, "confirm": true}}, {"action": "planetary-metabolism-reclaim", "payload": {"theaterId": "ocn_southern", "role": "defense", "amountKg": 200000000000, "confirm": true}}], "reclaimTheaterIds": [], "actionReclaimGates": {"7": {"theaterId": "eu_atlantic", "actionIndex": 6}, "13": {"theaterId": "as_south", "actionIndex": 12}, "14": {"theaterId": "as_south", "actionIndex": 13}, "17": {"theaterId": "eu_atlantic", "actionIndex": 7}, "18": {"theaterId": "ocn_s_atlantic", "actionIndex": 4}, "19": {"theaterId": "oc_pacific", "actionIndex": 5}, "20": {"theaterId": "ocn_southern", "actionIndex": 10}}}, "continuation": {"originStateSha256": "c3884685fe6be369aae5aaa261f7173ed843867326f85d6e73a7f64d5accbb4e", "inheritedPolicySha256": "ac4bf5a2ec74ade50ca195df4421250ad0b1d75b7b1d7e83efb93a6158748dd1", "previousDeadlineAt": 53202.5, "deadlineAt": 53202.5, "renewal": false, "commands": [], "reason": "Earn sustained sequential integration after the actual first hunt returned. Original projects-first attention restored, all material losses and delivered non-food cargo retained. Accept only the native planetary-organism finish quote."}, "firstPlanetaryHunt": {"supplySeconds": 2800, "prepareOnly": false}}});
