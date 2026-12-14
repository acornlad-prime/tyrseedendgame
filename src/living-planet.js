import { createHumanRegionalServices, restoreHumanRegionalServices, humanRegionalServicesTick, humanRegionalServicesView, humanRegionalObligationPopulation, humanRegionalUnmetFoodSubstitution } from './human-regional-services.js';
import {earthPressurePlanetIds,trimUnreferencedHistory} from './earth-pressure-retention.js';
import { civicPowersBoundaryReason } from './civic-powers-access.js';
import { REGIONAL_PROJECTS, regionalProjectReason } from './regional-development.js';
import { livingPlanetDomainNative as domainNative, livingPlanetDomainEffects, livingPlanetDomainRecoverySupport } from './living-planet-domain-effects.js';
import {livingConflictLinkReason} from './living-conflict-links.js';
import { SITES } from './content.js';
import { WORLD_SITES } from './world-content.js';
import { EARTH_SITES, EARTH_DOMAINS, earthSiteOperationalBaseline, earthSiteForState, earthDomainsForState, earthDomainForState } from './earth-setting.js';
import { hungerBiosphereEvidence, hungerBiosphereEffects } from './hunger-biosphere.js';
import { hungerServicesEffects } from './hunger-services.js';
import { hungerPathsTreasuryFloor } from './hunger-paths.js';
import { daughterAt, territorialAccess } from './governance.js';
import { LIVING_PLANET_TERMS as TERMS, LIVING_PLANET_POLICIES as POLICIES,
  LIVING_PLANET_PROFILES as PROFILES, LIVING_PLANET_ALTERNATIVES as ALTERNATIVES,
  LIVING_PLANET_POOL_LABELS, LIVING_PLANET_RATIONS as RATIONS } from './living-planet-content.js';

const EPS = 1e-8;
const IDS = Object.keys(EARTH_SITES), DOMAIN_IDS = EARTH_DOMAINS.map(d => d.id);
const DEFINITIONS = [...SITES, ...WORLD_SITES];
const at = (s, id) => s.sites?.find(t => t.id === (typeof id === 'string' ? id : id?.id));
const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, Number.isFinite(n) ? n : lo));
const amount = n => clamp(n, 0, 1e12);
const materialAmount = n => clamp(n, 0, 1e15);
const sum = xs => xs.reduce((a, b) => a + b, 0);
const stock = (s,id) => Math.max(1, earthSiteOperationalBaseline(s,id)?.feedstock ?? DEFINITIONS.find(d => d.id === id)?.feedstock ?? 1);
const visible = (s, t) => !!t?.discovered && (t.act || 1) <= (s.campaign?.act || 1);
const commanded = (s, t) => !!t?.owned && !t.ruined && t.health > 0 && t.owner !== 'sibling' && !daughterAt(s, t);
const occupied = (s, id) => (s.forces?.occupations || []).some(o => o.siteId === id);
const policy = r => POLICIES.find(p => p.id === r?.policy) || POLICIES[0];
const neutral = () => ({ gatherMultiplier: 1, regenMultiplier: 1, industryMultiplier: 1, habitableSpaceMultiplier: 1, foodMultiplier: 1, waterMultiplier: 1, foodCoverageFloor: 0, nativeIntegrity: 1 });
function profile(g) {
  return g.ecosystem === 'marine' ? PROFILES.marine : /polar|glacial|tundra|research-station/.test(g.biome) || g.continent === 'Antarctica' ? PROFILES.polar : /arid|desert|dryland/.test(g.biome) ? PROFILES.dryland : PROFILES.temperate;
}
function native(s, id) {
  const e = hungerBiosphereEvidence(s, id, { actorId: 'living-planet-owner' });
  return { integrity: clamp(e?.nativeIntegrity ?? 1), permanent: clamp(Math.max(e?.permanentLoss || 0, e?.biodiversityLoss || 0)), alien: clamp(e?.alienFraction || 0) };
}
function poolBlank(n) { return { producers: n.integrity, animals: Math.min(n.integrity, 1 - n.permanent), detritus: n.integrity * .5, soil: n.integrity, water: n.integrity }; }
function pendingBlank() { return { gathered: 0, regenerated: 0, maintenancePaid: 0, serviceSeconds: 0 }; }
function regionBlank(n) { return { policy: 'opportunistic', pools: poolBlank(n), irreversibleLoss: n.permanent, harvested: 0, regenerated: 0, pending: pendingBlank(), care: { enabled: false, ownerId: null, startedAt: null, setupPaid: 0, upkeepPaid: 0, serviceSeconds: 0 } }; }
function settlementBlank() { return { civicId: null, provisionStock: 0, provisionFunded: 0, provisionSpent: 0, imported: 0, exported: 0, shortageDays: 0, dependenceDays: 0, plannedAlternative: null, rationPolicy: 'need', rationOwnerId: null, standingPlan: null, lastCycle: null }; }
export function createLivingPlanet(s = {}) {
  return { version: 2, serial: 0, createdAt: amount(s.elapsed), lastTickAt: amount(s.elapsed), skippedSeconds: 0, catchupUntil: null, dayProgress: 0, days: 0,
    regions: Object.fromEntries(IDS.map(id => [id, regionBlank(native(s, id))])),
    domains: Object.fromEntries(earthDomainsForState(s).map(d => [d.id, { ...regionBlank(domainNative(s, d)), observedWithdrawal: amount((s.hungerDomains?.domains?.[d.id]?.initialStock || 0) - (s.hungerDomains?.domains?.[d.id]?.stock || 0)) }])),
    settlements: Object.fromEntries(IDS.map(id => [id, settlementBlank()])), shipments: [], history: [], humanServices: createHumanRegionalServices(s) };
}
function ecological(s, id) {
  const r = s.livingPlanet?.regions?.[id], n = native(s, id);
  if (!r) return { ...neutral(), quality: n.integrity, n };
  const p = r.pools, cap = n.integrity;
  // These are ceilings against the OLD biosphere effect, not a second copy of
  // its damage. A fully intact new layer is neutral on an already damaged save.
  const producers = Math.min(cap, p.producers), soil = Math.min(cap, p.soil), water = Math.min(cap, p.water);
  const animals = Math.min(cap, p.animals), quality = Math.min(cap, producers * .6 + soil * .2 + water * .1 + animals * .1);
  const ratio = (q, floor = .15) => (floor + (1 - floor) * q) / (floor + (1 - floor) * cap);
  return { n, quality, foodMultiplier: ratio(Math.min(producers, soil * .8 + animals * .2), .35), waterMultiplier: ratio(water, .35),
    gatherMultiplier: ratio(quality) * policy(r).gather, regenMultiplier: cap > EPS ? clamp(quality / cap) : 1,
    habitableSpaceMultiplier: ratio(Math.min(quality, water)), nativeIntegrity: quality };
}
export function livingPlanetEffects(s, site, baseline = null) {
  const id = typeof site === 'string' ? site : site?.id;
  if (!IDS.includes(id) || !s.livingPlanet) return neutral();
  const e = ecological(s, id), last = s.livingPlanet.settlements[id].lastCycle;
  const additionalShortage = last ? Math.max(0, last.shortage - last.baseShortage) : 0;
  const t = at(s, id), c = s.livingPlanet.settlements[id];
  const issued = last && last.provisionSpent > 0 && s.elapsed < last.coverageUntil && c.civicId === t.owner
    ? last.provisionSpent / (Math.max(last.population, amount(t.population)) * TERMS.foodKgPerResidentDay) : 0;
  const unmetFood = humanRegionalUnmetFoodSubstitution(s, `site:${id}`) / Math.max(1, amount(t.population));
  const effectiveFoodMultiplier = Math.max(0, e.foodMultiplier - unmetFood / Math.max(.0001, baseline?.food ?? last?.baseFoodCoverage ?? 1));
  const foodCoverageFloor = issued > 0 ? clamp(clamp(baseline?.food ?? last.baseFoodCoverage) * effectiveFoodMultiplier + issued) : 0;
  return { gatherMultiplier: e.gatherMultiplier, regenMultiplier: e.regenMultiplier,
    industryMultiplier: Math.min(e.foodMultiplier, e.waterMultiplier) * (1 - .35 * additionalShortage),
    habitableSpaceMultiplier: e.habitableSpaceMultiplier, foodMultiplier: effectiveFoodMultiplier,
    waterMultiplier: e.waterMultiplier, foodCoverageFloor, nativeIntegrity: e.nativeIntegrity };
}
/** `alreadyReserved` is another protected FLOOR, not material already debited.
 * The central owner's existing construction escrows are already out of stock. */
export function livingPlanetAvailableFeedstock(s, site, alreadyReserved = 0) {
  const t = at(s, site); if (!t) return 0;
  const r = s.livingPlanet?.regions?.[t.id];
  const floor = r ? stock(s,t.id) * policy(r).reserve * native(s, t.id).integrity : 0;
  return Math.max(0, amount(t.feedstock) - Math.max(amount(alreadyReserved), floor));
}
export function livingPlanetRecordHarvest(s, site, harvested) {
  const id = typeof site === 'string' ? site : site?.id, r = s.livingPlanet?.regions?.[id];
  if (r && Number.isFinite(harvested) && harvested > 0) r.pending.gathered += harvested;
}
function careReason(s, id) {
  const r = s.livingPlanet?.regions[id], t = at(s, id);
  if (!r?.care.enabled || !commanded(s, t) || (t.owner || null) !== r.care.ownerId) return 'The original supporting body or authority is unavailable.';
  return t.population > 0 && !civicConsent(s, t) ? 'Independent civic access is no longer maintained.' : '';
}
export function livingPlanetBiomassDemand(s, site) { const id = typeof site === 'string' ? site : site?.id; return !careReason(s, id) ? TERMS.careUpkeep : 0; }
export function livingPlanetServiceDemand(s, site) { const id = typeof site === 'string' ? site : site?.id; return !careReason(s, id) ? TERMS.careService : 0; }
/** Civic material, never player food or living anatomy. Transit is already
 * removed from its source store and belongs here exactly once. */
export function livingPlanetHeldMaterial(s) {
  return sum(Object.values(s.livingPlanet?.settlements || {}).map(r => r.provisionStock)) + sum((s.livingPlanet?.shipments || []).map(j => j.held));
}
function civicConsent(s, t) {
  return !!s.campaign?.factions?.[t?.owner] && !!territorialAccess(s, t) && s.campaign.factions[t.owner].relation >= 20 && t.administration !== 'rule' && !occupied(s, t.id);
}
function routeReason(s, from, to) {
  if(from&&to&&livingConflictLinkReason(s,from.id,to.id))return livingConflictLinkReason(s,from.id,to.id);
  if (!visible(s, from) || !visible(s, to) || !from.neighbors?.includes(to.id) || !to.neighbors?.includes(from.id)) return 'Use an existing, discovered neighboring corridor.';
  if (!commanded(s, from) || !commanded(s, to) || !civicConsent(s, from) || !civicConsent(s, to)) return 'Both civic authorities must retain independent access and supported local bodies.';
  for (const t of [from, to]) {
    const reason = civicPowersBoundaryReason(s, { siteId: t.id, actorId: t.owner, purpose: 'trade' });
    if (reason) return reason;
  }
  if ([from, to].some(t => (s.regionalDevelopment?.regions?.[t.id]?.infrastructure ?? 1) < .25)) return 'Repair the damaged corridor infrastructure.';
  if ((s.forces?.operations || []).some(o => [from.id, to.id].includes(o.targetId) && o.kind !== 'defend' && ['moving', 'fighting'].includes(o.status))) return 'Fighting interrupts this civic corridor.';
  return '';
}
function addHistory(s, siteId, kind, amountValue = 0, atTime = s.elapsed) {
  const m = s.livingPlanet;
  m.history.push({ id: `planet-${++m.serial}`, siteId, kind, at: Math.max(atTime, m.history.at(-1)?.at || 0), amount: amountValue });
  if(m.history.length>TERMS.historyLimit)trimUnreferencedHistory(m.history,TERMS.historyLimit,earthPressurePlanetIds(s));
}
const no = message => ({ ok: false, message });
function payloadFor(action, p) {
  const allowed = { 'life-planet-ration': ['siteId', 'policy'], 'life-planet-plan-stop': ['siteId'], 'life-planet-domain-policy': ['siteId', 'domainId', 'policy'], 'life-planet-policy': ['siteId', 'policy'], 'life-planet-care': ['siteId', 'enabled'], 'life-planet-provision': ['siteId', 'amount'], 'life-planet-trade': ['siteId', 'targetId', 'amount'], 'life-planet-plan': ['siteId', 'projectId', 'maxStarts'] }[action];
  return allowed && !Object.keys(p).some(k => !allowed.includes(k)) ? Object.fromEntries(allowed.map(k => [k, p[k]])) : null;
}
/** Quotes contain no authority token. Apply recomputes every live price, bank,
 * ownership, floor and consent check and rejects stale/modified quotes. */
export function livingPlanetPreflight(s, action, payload = {}, api = {}) {
  if (!action.startsWith('life-planet-')) return null;
  const p = payloadFor(action, { ...payload, siteId: payload.siteId || s.selectedSite });
  if (!p) return no('Choose a known Living Planet instruction.');
  const t = at(s, p.siteId), m = s.livingPlanet, r = m?.regions?.[p.siteId], c = m?.settlements?.[p.siteId];
  if (!r || !visible(s, t) || !commanded(s, t)) return no('Choose a discovered Earth region under your own living command.');
  if (s.ending || s.event) return no('Resolve the current moment before changing a regional commitment.');
  let localCost = 0, civicCost = 0, floor = 0, planTerms = null;
  if (action === 'life-planet-domain-policy') {
    const d = earthDomainForState(s,p.domainId), domain = m.domains[p.domainId];
    const planetaryAuthority=!!api.planetaryDomainPolicyAuthority?.(s,p.domainId);
    if (!d || !domain || (!planetaryAuthority&&(!d.gatewaySiteIds.includes(t.id)||(s.campaign?.act||1)<d.minAct||s.hungerDomains?.domains?.[d.id]?.surveyedAt==null))) return no('Use a supplied surveyed gateway or actual supplied planetary anatomy on secured ground in this domain.');
    if (!planetaryAuthority&&!s.hungerDomains.jobs.some(j => j.domainId === d.id && j.siteId === t.id && j.frontCapital > 0 && !['lost', 'abandoned'].includes(j.status))) return no('Maintain an actual paid field commitment at this gateway before setting its domain harvesting limits.');
    const authority = api.authorityReason?.(s, t) || (t.owner && t.administration !== 'rule' && !territorialAccess(s, t) ? 'Restore the gateway’s current access agreement.' : '');
    if (authority) return no(authority);
    if (!POLICIES.some(x => x.id === p.policy) || domain.policy === p.policy) return no('Choose a changed, known domain harvesting policy.');
  } else if (action === 'life-planet-policy') {
    if (!POLICIES.some(x => x.id === p.policy)) return no('Choose a known harvest policy.');
    if (r.policy === p.policy) return no('That harvesting policy is already in force.');
  } else if (action === 'life-planet-care') {
    if (typeof p.enabled !== 'boolean' || r.care.enabled === p.enabled) return no('Choose a changed habitat-care commitment.');
    if (p.enabled && t.population > 0 && !civicConsent(s, t)) return no('The inhabitants must retain independent access before shared habitat care.');
    localCost = p.enabled ? TERMS.careCost : 0;
  } else if (action === 'life-planet-plan-stop') {
    if (!c.standingPlan?.enabled) return no('No enabled standing construction plan remains here.');
  } else {
    if (!(t.population > 0) || !civicConsent(s, t)) return no('The actual inhabited civic community must consent; occupation grants no provision authority.');
    if (c.civicId !== null && c.civicId !== t.owner && c.provisionStock > EPS) return no('These provisions retain their earlier civic owner. Resolve that claim through its existing institution.');
    if (action === 'life-planet-provision') {
      if (!Number.isFinite(p.amount) || p.amount <= 0 || p.amount > TERMS.provisionLimit - c.provisionStock) return no('Choose a positive provision allocation within this finite store.');
      civicCost = p.amount;
      // Existing civic pledges are already removed from the bank. Preserve the
      // stricter existing protected floor across every holding of this owner.
      floor = Math.max(TERMS.civicReserveFloor, ...s.sites.filter(x => x.owner === t.owner).map(x => amount((api.hungerPathsTreasuryFloor || hungerPathsTreasuryFloor)(s, x))));
      if (s.campaign.factions[t.owner].biomass + EPS < civicCost + floor) return no(`Keep ${floor} kg in the civic treasury after funding these provisions.`);
    } else if (action === 'life-planet-trade') {
      const target = at(s, p.targetId), targetStore = m.settlements[p.targetId], reason = routeReason(s, t, target);
      if (reason) return no(reason);
      if (!targetStore || targetStore.civicId !== null && targetStore.civicId !== target.owner && targetStore.provisionStock > EPS) return no('The destination store has an unresolved civic owner.');
      if (!Number.isFinite(p.amount) || p.amount <= 0 || p.amount > c.provisionStock + EPS || targetStore.provisionStock + p.amount > TERMS.provisionLimit) return no('Ship only existing source provisions into available destination capacity.');
      if (m.shipments.filter(j => j.held > EPS).length >= TERMS.shipmentLimit) return no('Finish existing civic freight commitments first.');
      localCost = TERMS.freightSetupCost;
    } else if (action === 'life-planet-ration') {
      if (!RATIONS.some(r => r.id === p.policy) || c.rationPolicy === p.policy && c.rationOwnerId === t.owner) return no('Choose a changed civic provision rule.');
    } else if (action === 'life-planet-plan') {
      if (!ALTERNATIVES.some(d => d.id === p.projectId && (!d.siteIds || d.siteIds.includes(t.id)))) return no('Choose an existing local alternative-supply project.');
      const maxStarts = p.maxStarts ?? 1;
      if (!Number.isSafeInteger(maxStarts) || maxStarts < 1 || maxStarts > 3 || p.projectId !== 'reconstruct' && maxStarts !== 1) return no('Authorize one alternative project, or at most three local repairs.');
      if (c.standingPlan?.enabled) return no('Stop the current standing plan before authorizing a replacement allowance.');
      const offer = standingOffer(s, t.id, p.projectId, api);
      if (!offer || typeof api.command !== 'function') return no('The funded regional construction owner is unavailable. No spending permission has been recorded.');
      planTerms = { maxStarts, ...(offer.regionalTier!==undefined?{regionalTier:offer.regionalTier}:{}), playerBudget: offer.playerCost * maxStarts, civicBudget: offer.partnerCost * maxStarts,
        playerCost: offer.playerCost, civicCost: offer.partnerCost, currentReason: offer.disabledReason || '' };
    }
  }
  const localFloor = action === 'life-planet-plan-stop' ? 0 : amount(t.reserve);
  if (amount(t.biomass) + EPS < localCost + localFloor) return no(`Keep the local ${localFloor} kg reserve after paying ${localCost} kg.`);
  const reason = localCost && api.projectReason?.(s, localCost, t, 0); if (reason) return no(reason);
  return { ok: true, message: '', quote: { action, payload: p, at: amount(s.elapsed), revision: m.serial, ownerId: t.owner || null,
    localCost, civicCost, planTerms, civicFloor: floor, localBalance: amount(t.biomass), civicBalance: amount(s.campaign?.factions?.[t.owner]?.biomass), sourceStock: c.provisionStock,
    targetOwnerId: action === 'life-planet-trade' ? at(s, p.targetId).owner : null,
    targetStock: action === 'life-planet-trade' ? m.settlements[p.targetId].provisionStock : 0 } };
}
export function livingPlanetApply(s, quote, api = {}) {
  if (!quote || typeof quote !== 'object') return no('Obtain a current regional quote first.');
  const checked = livingPlanetPreflight(s, quote.action || '', quote.payload || {}, api);
  if (!checked?.ok) return checked || no('This regional instruction is unavailable.');
  if (JSON.stringify(checked.quote) !== JSON.stringify(quote)) return no('The region or its funding changed. Review a current quote.');
  const { action, payload: p, localCost, civicCost } = quote, m = s.livingPlanet, t = at(s, p.siteId), r = m.regions[t.id], c = m.settlements[t.id];
  if (localCost) { t.biomass -= localCost; s.stats.spent += localCost; }
  if (action === 'life-planet-policy') r.policy = p.policy;
  if (action === 'life-planet-domain-policy') m.domains[p.domainId].policy = p.policy;
  if (action === 'life-planet-care') {
    r.care.enabled = p.enabled;
    if (p.enabled) { r.care.ownerId = t.owner || null; r.care.startedAt = s.elapsed; r.care.setupPaid += localCost; }
  }
  if (action === 'life-planet-provision') {
    // Earmarking is a transfer, not expenditure or newly gathered material.
    s.campaign.factions[t.owner].biomass -= civicCost;
    c.civicId = t.owner; c.provisionStock += civicCost; c.provisionFunded += civicCost;
  }
  if (action === 'life-planet-trade') {
    c.provisionStock -= p.amount; c.exported += p.amount;
    m.shipments.push({ id: `planet-shipment-${m.serial + 1}`, fromId: t.id, toId: p.targetId, sourceCivicId: t.owner,
      targetCivicId: quote.targetOwnerId, held: p.amount, initial: p.amount, delivered: 0, startedAt: s.elapsed, deliveredAt: null, setupPaid: localCost });
    // Completed rows are receipts, bounded separately from active shipments.
    while (m.shipments.length > TERMS.shipmentLimit * 2) { const i = m.shipments.findIndex(j => j.held <= EPS); if (i < 0) break; m.shipments.splice(i, 1); }
  }
  if (action === 'life-planet-ration') { c.rationPolicy = p.policy; c.rationOwnerId = t.owner; }
  if (action === 'life-planet-plan-stop') c.standingPlan.enabled = false;
  if (action === 'life-planet-plan') {
    c.plannedAlternative = p.projectId;
    c.standingPlan = { projectId: p.projectId, ownerId: t.owner, startedAt: s.elapsed, enabled: true,
      maxStarts: quote.planTerms.maxStarts, ...(quote.planTerms.regionalTier!==undefined?{regionalTier:quote.planTerms.regionalTier}:{}), playerBudget: quote.planTerms.playerBudget, civicBudget: quote.planTerms.civicBudget,
      spentPlayer: 0, spentCivic: 0, receiptIds: [], lastReason: '' };
  }
  addHistory(s, t.id, action === 'life-planet-domain-policy' ? `domain-policy:${p.domainId}` : action.slice(12), civicCost || localCost);
  return { ok: true, message: action === 'life-planet-plan' ? 'The bounded standing plan is authorized. Each start still needs current consent, protected reserves, attention and its ordinary paid construction work.' : 'The located regional commitment is recorded.' };
}
export function livingPlanetAction(s, action, payload = {}, api = {}) {
  const result = livingPlanetPreflight(s, action, payload, api); return result?.ok ? livingPlanetApply(s, result.quote, api) : result;
}
/** Forecast-only: reserve the SAME edge budget as ordinary/federation freight.
 * No store mutates here; tick consumes the returned exact one-step movements. */
export function livingPlanetFreight(s, budgets, capacity, siteRates, dt = .25) {
  if (!Number.isFinite(dt) || dt <= 0) return [];
  const moves = [];
  for (const j of s.livingPlanet?.shipments || []) {
    if (j.held <= EPS) continue;
    const from = at(s, j.fromId), to = at(s, j.toId), target = s.livingPlanet.settlements[j.toId];
    if (from?.owner !== j.sourceCivicId || to?.owner !== j.targetCivicId || routeReason(s, from, to)) continue;
    if ([from, to].some(t => (siteRates[t.id]?.maintenanceFactor || 0) < .75)) continue;
    const edge = [from.id, to.id].sort().join(':'); if (!budgets.has(edge)) budgets.set(edge, Math.max(0, capacity(from, to)));
    const moved = Math.min(j.held, Math.max(0, budgets.get(edge)) * dt, TERMS.freightRate * dt, TERMS.provisionLimit - target.provisionStock - sum(moves.filter(m => m.toId === to.id).map(m => m.amount)));
    if (moved > EPS) { budgets.set(edge, Math.max(0, budgets.get(edge) - moved / dt)); moves.push({ id: j.id, fromId: from.id, toId: to.id, amount: moved }); }
  }
  return moves;
}
function applyFreight(s, moves, dt) {
  const seen = new Set();
  for (const move of moves || []) {
    const j = s.livingPlanet.shipments.find(j => j.id === move.id);
    if (!j || seen.has(j.id) || move.fromId !== j.fromId || move.toId !== j.toId || !Number.isFinite(move.amount) || move.amount < 0) continue;
    seen.add(j.id);
    const from = at(s, j.fromId), to = at(s, j.toId), c = s.livingPlanet.settlements[j.toId];
    if (from?.owner !== j.sourceCivicId || to?.owner !== j.targetCivicId || routeReason(s, from, to)) continue;
    const transferred = Math.min(j.held, move.amount, TERMS.freightRate * dt, TERMS.provisionLimit - c.provisionStock);
    j.held -= transferred; j.delivered += transferred; c.provisionStock += transferred; c.imported += transferred; c.civicId = j.targetCivicId;
    if (j.held <= EPS) { j.held = 0; j.deliveredAt = s.elapsed; }
  }
}
function ecologicalDay(r, n, g, base, service) {
  const p = r.pools, cfg = profile(g), harvest = r.pending.gathered, regen = r.pending.regenerated;
  const pressure = Math.max(0, harvest - regen) / base * policy(r).pressure * cfg.pressure;
  r.irreversibleLoss = Math.max(r.irreversibleLoss, n.permanent);
  if (pressure > 0 && p.animals < .2) r.irreversibleLoss = clamp(r.irreversibleLoss + pressure * .08);
  const cap = n.integrity, animalCap = Math.min(cap, 1 - r.irreversibleLoss);
  // Detritus is a recycling FUNCTION index, not mass generated from a harvest.
  // It permits recovery of capacity only; no material owner receives a credit.
  const recycled = Math.min(p.detritus, .025 * (1 + service));
  p.detritus = clamp(p.detritus + pressure * .25 - recycled + .008 * p.producers, 0, cap);
  p.soil = clamp(p.soil - pressure * .25 + recycled * .15 + cfg.substrateRecovery * (cap - p.soil) + service * .015, 0, cap);
  p.water = clamp(p.water - pressure * .22 + cfg.waterRecovery * (cap - p.water) + service * .02, 0, cap);
  p.producers = clamp(p.producers - pressure * .65 + cfg.producerRecovery * p.soil * p.water * (cap - p.producers) + recycled * .1 + service * .018, 0, cap);
  p.animals = clamp(p.animals - pressure * 1.2 - Math.max(0, p.animals - p.producers) * .035 + cfg.animalRecovery * (Math.min(animalCap, p.producers) - p.animals) + service * .004, 0, animalCap);
  r.harvested += harvest; r.regenerated += regen;
}
function standingOffer(s, siteId, projectId, api) {
  const offer = api.regionalDevelopmentView?.({ ...s, selectedSite: siteId })?.options?.find(o => o.id === projectId);
  return offer && Number.isFinite(offer.playerCost) && offer.playerCost > 0 && Number.isFinite(offer.partnerCost) && offer.partnerCost > 0 ? offer : null;
}
function standingReason(s, id, api = {}) {
  const c = s.livingPlanet?.settlements?.[id], p = c?.standingPlan, t = at(s, id);
  if (!p) return 'No spending permission is recorded.';
  if (!p.enabled) return p.receiptIds.length >= p.maxStarts ? 'The authorized number of starts has been used.' : 'This standing permission is stopped.';
  if (!commanded(s, t) || t.owner !== p.ownerId || !civicConsent(s, t)) return 'The original body, civic owner and independent access must remain available.';
  if (s.event || s.ending) return 'Resolve the current moment before starting another funded project.';
  if (p.receiptIds.length >= p.maxStarts) return 'The authorized number of starts has been used.';
  if ((s.regionalDevelopment?.projects || []).length >= 5000) return 'The existing regional project record is full; retained funded work cannot be discarded to make room.';
  const offer = standingOffer(s, id, p.projectId, api);
  if (!offer || typeof api.command !== 'function') return 'The funded regional construction owner is unavailable.';
  if (p.spentPlayer + offer.playerCost > p.playerBudget + EPS || p.spentCivic + offer.partnerCost > p.civicBudget + EPS) return 'The authorized spending ceiling is exhausted.';
  if (amount(t.biomass) - offer.playerCost < amount(t.reserve) - EPS) return 'Keep the protected local reserve before funding this repair or alternative.';
  const floor = Math.max(TERMS.civicReserveFloor, ...s.sites.filter(x => x.owner === p.ownerId).map(x => amount((api.hungerPathsTreasuryFloor || hungerPathsTreasuryFloor)(s, x))));
  if (amount(s.campaign.factions[p.ownerId]?.biomass) - offer.partnerCost < floor - EPS) return `Keep ${floor} kg in the original civic treasury before starting this work.`;
  return offer.disabledReason || '';
}
function runStandingPlan(s, id, api) {
  const c = s.livingPlanet.settlements[id], p = c.standingPlan, t = at(s, id);
  if (!p?.enabled) return;
  // Lost ownership/command ends the authorization, rather than silently
  // transferring another community's allowance to a future occupier.
  if (!commanded(s, t) || t.owner !== p.ownerId) { p.enabled = false; return; }
  const reason = standingReason(s, id, api);
  if (reason) { p.lastReason = reason.slice(0, 600); return; }
  const offer = standingOffer(s, id, p.projectId, api), before = new Set((s.regionalDevelopment?.projects || []).map(r => r.id));
  const result = api.command(s, 'regional-development-start', { id: p.projectId, siteId: id });
  if (!result?.ok) { p.lastReason = String(result?.message || 'The current project permission or capacity is unavailable.').slice(0, 600); return; }
  p.lastReason = '';
  const created = (s.regionalDevelopment?.projects || []).filter(r => !before.has(r.id));
  if (created.length !== 1 || created[0].kind !== p.projectId || created[0].siteId !== id || created[0].partnerId !== p.ownerId || created[0].paid.player !== offer.playerCost || created[0].paid.institution !== offer.partnerCost) throw new Error('A standing settlement plan requires its exact newly funded regional project.');
  p.receiptIds.push(created[0].id); p.spentPlayer += offer.playerCost; p.spentCivic += offer.partnerCost;
  if (p.receiptIds.length >= p.maxStarts) p.enabled = false;
  addHistory(s, id, 'plan-funded', offer.playerCost + offer.partnerCost);
}
function settlementControls(s, api) {
  const t = at(s, s.selectedSite), c = s.livingPlanet?.settlements?.[t?.id];
  if (!c || !visible(s, t)) return [];
  const controls = RATIONS.map(r => ({ action: 'life-planet-ration', payload: { siteId: t.id, policy: r.id }, label: r.name, description: r.description }));
  if (c.standingPlan?.enabled) controls.push({ action: 'life-planet-plan-stop', payload: { siteId: t.id }, label: 'Stop future project starts' });
  else controls.push({ action: 'life-planet-plan', payload: { siteId: t.id, projectId: 'reconstruct', maxStarts: 3 }, label: 'Authorize up to three repairs' });
  return controls.map(c => ({ ...c, quote: livingPlanetPreflight(s, c.action, c.payload, api) }));
}
function alternatives(s, id) {
  return ALTERNATIVES.filter(d => !d.siteIds || d.siteIds.includes(id)).map(d => {
    const p = (s.regionalDevelopment?.projects || []).find(p => p.siteId === id && p.kind === d.id && ['building', 'active', 'suspended'].includes(p.status));
    return { ...d, status: p?.status || (s.livingPlanet?.settlements[id]?.plannedAlternative === d.id ? 'planned' : 'unplanned'), projectId: p?.id || null,
      effective: !!p && p.status === 'active' && p.progress >= p.duration && p.arrears < 1 && !p.reason && !regionalProjectReason(s, p) };
  });
}
function settlementDay(s, id, cycleAt, api) {
  const t = at(s, id), m = s.livingPlanet, c = m.settlements[id], r = m.regions[id];
  if (!t || !(t.population > 0)) { c.lastCycle = null; return; }
  // Missing owner input is unknown, never invented baseline food production.
  const base = api.baseRegionalDevelopmentEffects?.(s, t); if (!base) return;
  const e = ecological(s, id), population = amount(t.population), needKg = population * TERMS.foodKgPerResidentDay;
  const baseFood = clamp(base.food), baseWater = clamp(base.water), shelter = clamp(amount(base.habitableSpace) / population);
  let food = clamp(baseFood * e.foodMultiplier - humanRegionalUnmetFoodSubstitution(s, `site:${id}`) / population), water = clamp(baseWater * e.waterMultiplier);
  const demand = needKg * (1 - food);
  // Native residents retain their material even when the supporting alien body
  // loses command. A changed civic owner cannot silently consume the old store.
  const ration = c.rationOwnerId === t.owner ? RATIONS.find(r => r.id === c.rationPolicy) || RATIONS[0] : RATIONS[0];
  const spent = c.civicId === t.owner ? Math.min(c.provisionStock * ration.fraction, demand) : 0;
  c.provisionStock -= spent; c.provisionSpent += spent;
  if (spent > 0) { s.campaign.factions[c.civicId].spent += spent; food = clamp(food + spent / needKg); }
  const service = hungerServicesEffects(s, t), independentWater = alternatives(s, id).some(x => x.need === 'water' && x.effective);
  const dependence = clamp((service.water || 0) / Math.max(.01, water) + ((s.settlements?.programs || []).some(p => p.siteId === id && p.status === 'active') ? .25 : 0), 0, 1) * (independentWater ? .5 : 1);
  const shortage = clamp(1 - Math.min(food, water, shelter * e.habitableSpaceMultiplier));
  const baseShortage = clamp(1 - Math.min(baseFood, baseWater, shelter));
  c.shortageDays += shortage; c.dependenceDays += dependence;
  c.lastCycle = { id: `planet-day-${m.days}:${id}`, at: cycleAt, coverageUntil: cycleAt + TERMS.daySeconds, population, foodNeedKg: needKg,
    baseFoodCoverage: baseFood, baseWaterCoverage: baseWater, foodCoverage: food, waterCoverage: water,
    shelterCoverage: clamp(shelter * e.habitableSpaceMultiplier), baseShortage, shortage, dependence,
    provisionSpent: spent, maintenancePaid: r.pending.maintenancePaid, serviceFraction: clamp(r.pending.serviceSeconds / TERMS.daySeconds),
    imports: c.imported, exports: c.exported };
  if (shortage >= .25 && (!m.history.some(h => h.siteId === id && h.kind === 'shortage') || c.shortageDays % 5 < shortage)) addHistory(s, id, 'shortage', shortage, cycleAt);
}
/** Deterministic daily operator. `f` is the actual fulfilled forecast, not a UI
 * hypothetical. A single call is bounded to 64 world days; any backlog remains
 * visible in the return value and lastTickAt, never silently discarded. */
export function livingPlanetTick(s, f = {}, dt, api = {}) {
  const m = s.livingPlanet;
  if (!m || s.ending || !Number.isFinite(dt) || dt <= 0) return { processed: 0, pending: 0 };
  humanRegionalServicesTick(s, dt, { ...api, nativeFoodMultiplier: (state, id) => ecological(state, id).foodMultiplier });
  const elapsed = amount(s.elapsed), gap = Math.max(0, elapsed - m.lastTickAt);
  if (gap <= EPS) return { processed: 0, pending: 0 };
  // A skipped microbial/paused module interval is not authorization to replay
  // today's forecast into the past. Move to this actual supplied interval.
  if (m.catchupUntil === null && gap > dt + EPS) {
    const skipped = gap - dt; m.lastTickAt += skipped; m.skippedSeconds += skipped;
  }
  const target = m.catchupUntil ?? elapsed;
  const available = Math.min(dt, Math.max(0, target - m.lastTickAt));
  const processed = Math.min(available, TERMS.maxDaysPerTick * TERMS.daySeconds);
  if (processed <= EPS) return { processed: 0, pending: Math.max(0, target - m.lastTickAt) };
  if (available > processed + EPS) m.catchupUntil = target;
  // One freight forecast is one step. It must not be replayed per coarse day.
  applyFreight(s, f.livingPlanetFreight, processed);
  let remaining = processed;
  while (remaining > EPS) {
    const span = Math.min(remaining, TERMS.daySeconds - m.dayProgress);
    for (const id of IDS) {
      const r = m.regions[id], rate = f.siteRates?.[id];
      r.pending.gathered += amount(rate?.gather) * span; r.pending.regenerated += amount(rate?.regen) * span;
      const paid = Math.min(amount(rate?.livingPlanetUpkeep), TERMS.careUpkeep) * span;
      r.pending.maintenancePaid += paid; r.care.upkeepPaid += paid;
      if (!careReason(s, id) && paid + EPS >= TERMS.careUpkeep * span && (rate?.service || 0) >= .999 && (rate?.maintenanceFactor || 0) >= .999) {
        r.pending.serviceSeconds += span; r.care.serviceSeconds += span;
      }
    }
    for (const d of earthDomainsForState(s)) {
      if (s.hungerDomains?.domains?.[d.id]?.surveyedAt == null) continue;
      m.domains[d.id].pending.serviceSeconds += livingPlanetDomainRecoverySupport(s, d.id, f) * span;
    }
    m.lastTickAt += span; m.dayProgress += span; remaining -= span;
    if (m.dayProgress + EPS < TERMS.daySeconds) continue;
    m.dayProgress = 0; m.days++;
    for (const id of IDS) ecologicalDay(m.regions[id], native(s, id), earthSiteForState(s,id), stock(s,id), m.regions[id].pending.serviceSeconds / TERMS.daySeconds);
    for (const d of earthDomainsForState(s)) {
      const r = m.domains[d.id], owner = s.hungerDomains?.domains?.[d.id];
      if (!owner || owner.surveyedAt == null) continue;
      const withdrawal = Math.max(0, owner.initialStock - owner.stock);
      r.pending.gathered = Math.max(0, withdrawal - r.observedWithdrawal); r.observedWithdrawal = Math.max(r.observedWithdrawal, withdrawal);
      ecologicalDay(r, domainNative(s, d), d, Math.max(1, owner.initialStock), clamp(r.pending.serviceSeconds / TERMS.daySeconds)); r.pending = pendingBlank();
    }
    for (const id of IDS) settlementDay(s, id, m.lastTickAt, api);
    for (const id of IDS) runStandingPlan(s, id, api);
    for (const id of IDS) m.regions[id].pending = pendingBlank();
  }
  if (m.catchupUntil !== null && m.lastTickAt + EPS >= m.catchupUntil) m.catchupUntil = null;
  return { processed, pending: m.catchupUntil === null ? 0 : Math.max(0, m.catchupUntil - m.lastTickAt) };
}
export function livingPlanetEvidence(s, siteId, options = {}) {
  const t = at(s, siteId), r = s.livingPlanet?.regions?.[siteId];
  if (!r || !t || !options.actorId && !options.observerId && !visible(s, t)) return null;
  const c = s.livingPlanet.settlements[siteId], n = native(s, siteId), e = livingPlanetEffects(s, siteId);
  return { siteId, observedAt: amount(s.elapsed), policy: r.policy,
    pools: Object.fromEntries(Object.entries(r.pools).map(([key, value]) => [key, Math.min(value, n.integrity)])),
    irreversibleLoss: Math.max(r.irreversibleLoss, n.permanent), nativeIntegrity: e.nativeIntegrity, alienFraction: n.alien,
    shortage: c.lastCycle?.shortage ?? null, dependence: c.lastCycle?.dependence ?? null,
    provisionStock: c.provisionStock, provisionOwner: c.civicId, shortageDays: c.shortageDays,
    lastCycle: c.lastCycle ? structuredClone(c.lastCycle) : null, effects: e };
}
export function livingPlanetView(s, api = {}) {
  const m = s.livingPlanet;
  return { visible: !!m && (s.campaign?.act || 1) >= 2, daySeconds: TERMS.daySeconds, days: m?.days || 0,
    labels: LIVING_PLANET_POOL_LABELS, policies: POLICIES, rations: RATIONS, settlementControls: settlementControls(s, api),
    regions: IDS.map(id => livingPlanetEvidence(s, id)).filter(Boolean).map(e => ({ ...e, name: earthSiteForState(s,e.siteId).name,
      population: amount(at(s, e.siteId).population), marine: profile(earthSiteForState(s,e.siteId)).marine, alternatives: alternatives(s, e.siteId),
      care: structuredClone(m.regions[e.siteId].care), availableFeedstock: livingPlanetAvailableFeedstock(s, e.siteId),
      provisionFunded: m.settlements[e.siteId].provisionFunded, provisionSpent: m.settlements[e.siteId].provisionSpent,
      rationPolicy: m.settlements[e.siteId].rationOwnerId === at(s, e.siteId).owner ? m.settlements[e.siteId].rationPolicy : 'need',
      standingPlan: m.settlements[e.siteId].standingPlan ? { ...structuredClone(m.settlements[e.siteId].standingPlan), reason: standingReason(s, e.siteId, api) || m.settlements[e.siteId].standingPlan.lastReason } : null })),
    domains: earthDomainsForState(s).filter(d => m && s.hungerDomains?.domains?.[d.id]?.surveyedAt != null && (s.campaign?.act || 1) >= d.minAct).map(d => ({ id: d.id, name: d.name, marine: !d.terrestrial,
      pools: Object.fromEntries(Object.entries(m.domains[d.id].pools).map(([key, v]) => [key, Math.min(v, domainNative(s, d).integrity)])),
      nativeIntegrity: domainNative(s, d).integrity, actualStock: s.hungerDomains.domains[d.id].stock,
      population: s.hungerDomains.domains[d.id].population, effects: livingPlanetDomainEffects(s, d.id),
      policyControls: POLICIES.filter(p => p.id !== m.domains[d.id].policy).map(p => ({ ...p, action: 'life-planet-domain-policy', payload: { siteId: s.selectedSite, domainId: d.id, policy: p.id }, quote: livingPlanetPreflight(s, 'life-planet-domain-policy', { siteId: s.selectedSite, domainId: d.id, policy: p.id }, api) })), scope: d.areaScope })),
    shipments: (m?.shipments || []).filter(j => visible(s, at(s, j.fromId)) && visible(s, at(s, j.toId))).map(j => ({ ...j, reason: routeReason(s, at(s, j.fromId), at(s, j.toId)) })),
    history: (m?.history || []).filter(h => visible(s, at(s, h.siteId))).map(h => ({ ...h })),
    humanServices: humanRegionalServicesView(s),
    scope: 'Regional ecological function and actual civic provisions. Existing source stocks, civic institutions and located people remain authoritative; a shortage is not a death count.' };
}

/** Restore after all native material/population/rights owners. The outer save
 * schema decides whether a missing field is an old save; never use this default
 * to forgive a missing current-version component. */
export function restoreLivingPlanet(raw, s) {
  if (raw === undefined) return createLivingPlanet(s);
  const fail = () => { throw new Error('Living Planet regional memory is malformed.'); };
  const shape = (x, keys) => { if (!x || typeof x !== 'object' || Array.isArray(x) || Object.keys(x).length !== keys.length || keys.some(k => !Object.hasOwn(x, k))) fail(); };
  const num = (v, max = 1e12) => { if (!Number.isFinite(v) || v < 0 || v > max + EPS) fail(); };
  const int = (v, max = 1e9) => { num(v, max); if (!Number.isSafeInteger(v)) fail(); };
  const equal = (a, b) => { if (Math.abs(a - b) > EPS * Math.max(1, Math.abs(a), Math.abs(b))) fail(); };
  const time = v => num(v, amount(s.elapsed));
  const knownCivic = id => id === null || !!s.campaign?.factions?.[id];
  const expected = createLivingPlanet(s);
  if (raw?.version === 1) {
    raw = structuredClone(raw);
    shape(raw.settlements, IDS);
    for (const id of IDS) {
      shape(raw.settlements[id], Object.keys(settlementBlank()).filter(k => !['rationPolicy', 'rationOwnerId', 'standingPlan'].includes(k)));
      Object.assign(raw.settlements[id], { rationPolicy: 'need', rationOwnerId: null, standingPlan: null });
    }
    raw.version = 2; // Existing plan labels gain no retrospective spending authority.
  }
  if (!Object.hasOwn(raw, 'humanServices')) raw = { ...structuredClone(raw), humanServices: createHumanRegionalServices(s) };
  raw.humanServices = restoreHumanRegionalServices(raw.humanServices, s);
  shape(raw, Object.keys(expected)); if (raw.version !== 2) fail();
  int(raw.serial); int(raw.days); time(raw.createdAt); time(raw.lastTickAt); num(raw.skippedSeconds); num(raw.dayProgress, TERMS.daySeconds);
  if (raw.catchupUntil !== null) { time(raw.catchupUntil); if (raw.catchupUntil <= raw.lastTickAt) fail(); }
  if (raw.lastTickAt < raw.createdAt || raw.dayProgress >= TERMS.daySeconds) fail();
  equal(raw.lastTickAt - raw.createdAt - raw.skippedSeconds, raw.days * TERMS.daySeconds + raw.dayProgress);
  shape(raw.regions, IDS); shape(raw.domains, DOMAIN_IDS); shape(raw.settlements, IDS);
  const region = (r, blank, domain = false) => {
    shape(r, Object.keys(blank)); if (!POLICIES.some(p => p.id === r.policy)) fail();
    shape(r.pools, Object.keys(blank.pools)); for (const v of Object.values(r.pools)) num(v, 1);
    num(r.irreversibleLoss, 1); num(r.harvested, 1e15); num(r.regenerated, 1e15);
    shape(r.pending, Object.keys(pendingBlank())); for (const [k,v] of Object.entries(r.pending)) num(v, ['gathered','regenerated'].includes(k) ? 1e15 : 1e12);
    num(r.pending.serviceSeconds, raw.dayProgress); num(r.pending.maintenancePaid, raw.dayProgress * TERMS.careUpkeep);
    if (!domain && r.pending.serviceSeconds * TERMS.careUpkeep > r.pending.maintenancePaid + EPS) fail();
    shape(r.care, Object.keys(blank.care));
    if (typeof r.care.enabled !== 'boolean' || !knownCivic(r.care.ownerId)) fail();
    for (const k of ['setupPaid', 'upkeepPaid', 'serviceSeconds']) num(r.care[k]);
    equal(r.care.setupPaid / TERMS.careCost, Math.round(r.care.setupPaid / TERMS.careCost));
    if (r.care.startedAt !== null) { time(r.care.startedAt); if (r.care.startedAt < raw.createdAt || r.care.setupPaid < TERMS.careCost) fail(); }
    if (r.care.enabled && r.care.startedAt === null || !r.care.setupPaid && (r.care.startedAt !== null || r.care.upkeepPaid || r.care.serviceSeconds)) fail();
    num(r.care.serviceSeconds, raw.lastTickAt - raw.createdAt);
    num(r.care.upkeepPaid, (raw.lastTickAt - raw.createdAt) * TERMS.careUpkeep);
    if (r.care.serviceSeconds * TERMS.careUpkeep > r.care.upkeepPaid + EPS || r.pending.maintenancePaid > r.care.upkeepPaid + EPS) fail();
    if (domain) {
      num(r.observedWithdrawal, 1e15);
      if (r.care.enabled || r.care.startedAt !== null || r.care.ownerId !== null || r.care.setupPaid || r.care.upkeepPaid || r.care.serviceSeconds || ['gathered', 'regenerated', 'maintenancePaid'].some(k => r.pending[k] !== 0) || r.regenerated !== 0) fail();
    }
  };
  for (const id of IDS) region(raw.regions[id], expected.regions[id]);
  for (const id of DOMAIN_IDS) {
    const r = raw.domains[id]; region(r, expected.domains[id], true);
    const owner = s.hungerDomains?.domains?.[id];
    num(r.observedWithdrawal, Math.max(0, materialAmount(owner?.initialStock) - materialAmount(owner?.stock)));
    if (r.harvested > r.observedWithdrawal + EPS || owner?.surveyedAt == null && r.harvested > 0) fail();
  }
  for (const id of IDS) {
    const c = raw.settlements[id]; shape(c, Object.keys(settlementBlank()));
    if (!knownCivic(c.civicId)) fail();
    for (const key of ['provisionStock', 'provisionFunded', 'provisionSpent', 'imported', 'exported', 'shortageDays', 'dependenceDays']) num(c[key]);
    num(c.provisionStock, TERMS.provisionLimit); num(c.shortageDays, raw.days); num(c.dependenceDays, raw.days);
    equal(c.provisionFunded + c.imported, c.provisionStock + c.provisionSpent + c.exported);
    if (c.civicId === null && c.provisionFunded + c.imported > 0) fail();
    if (c.plannedAlternative !== null && !ALTERNATIVES.some(d => d.id === c.plannedAlternative && (!d.siteIds || d.siteIds.includes(id)))) fail();
    if (!RATIONS.some(r => r.id === c.rationPolicy) || !knownCivic(c.rationOwnerId) || c.rationOwnerId === null && c.rationPolicy !== 'need') fail();
    if (c.standingPlan !== null) {
      const p = c.standingPlan;
      shape(p, ['projectId', 'ownerId', 'startedAt', 'enabled', 'maxStarts', 'playerBudget', 'civicBudget', 'spentPlayer', 'spentCivic', 'receiptIds', 'lastReason', ...(Object.hasOwn(p,'regionalTier')?['regionalTier']:[])]);
      if(Object.hasOwn(p,'regionalTier')){int(p.regionalTier,448);if(p.regionalTier<1)fail();}
      if (typeof p.lastReason !== 'string' || p.lastReason.length > 600) fail();
      if (p.projectId !== c.plannedAlternative || !knownCivic(p.ownerId) || p.ownerId === null || typeof p.enabled !== 'boolean') fail();
      time(p.startedAt); if (p.startedAt < raw.createdAt) fail(); int(p.maxStarts, 3); if (p.maxStarts < 1 || p.projectId !== 'reconstruct' && p.maxStarts !== 1) fail();
      num(p.playerBudget, 1e6); num(p.civicBudget, 1e6); num(p.spentPlayer, p.playerBudget); num(p.spentCivic, p.civicBudget);
      if (!Array.isArray(p.receiptIds) || p.receiptIds.length > p.maxStarts || new Set(p.receiptIds).size !== p.receiptIds.length || p.enabled && p.receiptIds.length === p.maxStarts) fail();
      let player = 0, civic = 0;
      for (const ref of p.receiptIds) {
        const project = s.regionalDevelopment?.projects?.find(r => r.id === ref);
        if (!project || project.kind !== p.projectId || project.siteId !== id || project.partnerId !== p.ownerId || project.startedAt < p.startedAt) fail();
        player += project.paid.player; civic += project.paid.institution;
      }
      equal(p.spentPlayer, player); equal(p.spentCivic, civic);
      // Native authored costs remain authoritative even before the first start.
      const costs = REGIONAL_PROJECTS.find(d => d.id === p.projectId);
      if (!costs) fail(); equal(p.playerBudget, costs.playerCost * (p.regionalTier||1) * p.maxStarts); equal(p.civicBudget, costs.partnerCost * (p.regionalTier||1) * p.maxStarts);
    }
    if (c.lastCycle !== null) {
      const p = c.lastCycle;
      shape(p, ['id', 'at', 'coverageUntil', 'population', 'foodNeedKg', 'baseFoodCoverage', 'baseWaterCoverage', 'foodCoverage', 'waterCoverage', 'shelterCoverage', 'baseShortage', 'shortage', 'dependence', 'provisionSpent', 'maintenancePaid', 'serviceFraction', 'imports', 'exports']);
      const day = Number(p.id?.match(new RegExp(`^planet-day-([1-9]\\d*):${id}$`))?.[1]);
      if (!day || day > raw.days) fail();
      time(p.at); if (p.at < raw.createdAt + day * TERMS.daySeconds - EPS || p.at > raw.createdAt + raw.skippedSeconds + day * TERMS.daySeconds + EPS || p.at > raw.lastTickAt + EPS) fail();
      num(p.coverageUntil, amount(s.elapsed) + TERMS.daySeconds); equal(p.coverageUntil, p.at + TERMS.daySeconds);
      num(p.population, 1e10); if (p.population <= 0) fail();
      num(p.foodNeedKg); equal(p.foodNeedKg, p.population * TERMS.foodKgPerResidentDay);
      for (const key of ['baseFoodCoverage', 'baseWaterCoverage', 'foodCoverage', 'waterCoverage', 'shelterCoverage', 'baseShortage', 'shortage', 'dependence', 'serviceFraction']) num(p[key], 1);
      for (const key of ['provisionSpent', 'maintenancePaid', 'imports', 'exports']) num(p[key]);
      equal(p.shortage, 1 - Math.min(p.foodCoverage, p.waterCoverage, p.shelterCoverage));
      num(p.provisionSpent, Math.min(c.provisionSpent, p.foodNeedKg)); num(p.maintenancePaid, Math.min(raw.regions[id].care.upkeepPaid, TERMS.careUpkeep * TERMS.daySeconds));
      if (p.serviceFraction * TERMS.daySeconds * TERMS.careUpkeep > p.maintenancePaid + EPS || p.foodCoverage > p.baseFoodCoverage + p.provisionSpent / p.foodNeedKg + EPS || p.waterCoverage > p.baseWaterCoverage + EPS || p.baseShortage + EPS < 1 - Math.min(p.baseFoodCoverage, p.baseWaterCoverage)) fail();
      num(p.imports, c.imported); num(p.exports, c.exported);
    }
  }
  if (!Array.isArray(raw.shipments) || raw.shipments.length > TERMS.shipmentLimit * 2 || raw.shipments.filter(j => j.held > EPS).length > TERMS.shipmentLimit) fail();
  const shipmentIds = new Set(), delivered = {}, exported = {};
  for (const j of raw.shipments) {
    shape(j, ['id', 'fromId', 'toId', 'sourceCivicId', 'targetCivicId', 'held', 'initial', 'delivered', 'startedAt', 'deliveredAt', 'setupPaid']);
    const n = Number(j.id?.match(/^planet-shipment-([1-9]\d*)$/)?.[1]);
    if (!n || n > raw.serial || shipmentIds.has(j.id) || !IDS.includes(j.fromId) || !IDS.includes(j.toId) || !at(s, j.fromId)?.neighbors?.includes(j.toId) || !at(s, j.toId)?.neighbors?.includes(j.fromId) || !j.sourceCivicId || !j.targetCivicId || !knownCivic(j.sourceCivicId) || !knownCivic(j.targetCivicId)) fail();
    shipmentIds.add(j.id); num(j.initial, TERMS.provisionLimit); num(j.held, j.initial); num(j.delivered, j.initial);
    if (j.initial <= 0 || j.setupPaid !== TERMS.freightSetupCost) fail(); equal(j.initial, j.held + j.delivered);
    time(j.startedAt); if (j.startedAt < raw.createdAt) fail();
    if (j.deliveredAt !== null) { time(j.deliveredAt); if (j.deliveredAt < j.startedAt || j.held > EPS) fail(); }
    if (j.held <= EPS && j.deliveredAt === null || j.delivered > Math.max(0, raw.lastTickAt - j.startedAt) * TERMS.freightRate + EPS) fail();
    delivered[j.toId] = (delivered[j.toId] || 0) + j.delivered;
    exported[j.fromId] = (exported[j.fromId] || 0) + j.initial;
  }
  for (const id of IDS) { num(delivered[id] || 0, raw.settlements[id].imported); num(exported[id] || 0, raw.settlements[id].exported); }
  // Removed completed receipts cannot erase material: imports across all stores
  // plus in-transit material exactly equals all historical exports.
  equal(sum(IDS.map(id => raw.settlements[id].imported)) + sum(raw.shipments.map(j => j.held)), sum(IDS.map(id => raw.settlements[id].exported)));
  if (!Array.isArray(raw.history) || raw.history.length > TERMS.historyLimit+660) fail();
  let lastSerial = 0, lastTime = raw.createdAt;
  for (const h of raw.history) {
    shape(h, ['id', 'siteId', 'kind', 'at', 'amount']);
    const n = Number(h.id?.match(/^planet-([1-9]\d*)$/)?.[1]);
    if (!n || n <= lastSerial || n > raw.serial || !IDS.includes(h.siteId) || !['policy', 'care', 'provision', 'trade', 'plan', 'plan-stop', 'plan-funded', 'ration', 'shortage', ...DOMAIN_IDS.map(id => `domain-policy:${id}`)].includes(h.kind)) fail();
    time(h.at); num(h.amount); if (h.at < lastTime) fail(); lastSerial = n; lastTime = h.at;
  }
  if (raw.serial !== lastSerial) fail();
  return structuredClone(raw);
}
