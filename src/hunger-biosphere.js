import {addHungerDomainArea} from './hunger-domain-area-arithmetic.js';
import { planetaryDomainEcologicalImpact } from './planetary-scale-ecology.js';
export { planetaryDomainEcologicalImpact } from './planetary-scale-ecology.js';
import { SITES } from './content.js';
import { WORLD_SITES } from './world-content.js';
import { earthSiteForState, earthSiteOperationalBaseline, earthDomainsForState, earthDomainForState, earthDomainInitialPopulation, EARTH_LAND_BUDGET_KM2, EARTH_OCEAN_BUDGET_KM2 } from './earth-setting.js';

// An ecological surface budget, never a second stock of spendable matter.
// Contact grounds + continental/ocean remainders form one disjoint surface.
// Administrative population scopes are a separate partition, never extra habitat.
const DEFINITIONS = [...SITES, ...WORLD_SITES];
const IDS = DEFINITIONS.map(d => d.id);
const definition = id => DEFINITIONS.find(d => d.id === id);
const at = (s, id) => s?.sites?.find(x => x.id === (typeof id === 'string' ? id : id?.id));
const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, Number.isFinite(n) ? n : lo));
const amount = n => clamp(n, 0, 1e12);
const EPS = 1e-8;
// Area accounts accumulate proportional withdrawals at continental scale. This
// permits only floating-point summation drift (64 ulps), never extra geography,
// stock, or a rewritten saved balance. Material and population use their owners.
export const planetaryAreaTolerance = area => Math.max(EPS, Math.abs(area) * Number.EPSILON * 64);
const LEVELS = [.1, .25, .5, .8];
const band = n => LEVELS.filter(x => n + EPS >= x).length;
const visible = (s, site) => !!site?.discovered && (site.act || 1) <= (s.campaign?.act || 1);
const meta = (s,id) => earthSiteForState(s,id);
const base = (s,id) => Math.max(600, earthSiteOperationalBaseline(s,id)?.feedstock ?? definition(id)?.feedstock ?? 600);
const area = (s,id) => earthSiteOperationalBaseline(s,id)?.operationalAreaKm2 ?? meta(s,id)?.areaKm2 ?? 0;
const nativeBase = (s,id) => clamp(meta(s,id)?.nativeFraction ?? 1, .001, 1);
export const HUNGER_BIOSPHERE_HISTORY_LIMIT = 120;
export const HUNGER_BIOSPHERE_LAND_REFERENCE_KM2 = EARTH_LAND_BUDGET_KM2;
const domainDefinition = (s,id) => earthDomainForState(s,id);
const domainNative = d => clamp(d.nativeFraction ?? (d.terrestrial ? .8 : .99));
const domainBlank = () => ({ surveyedAt: null, consumedArea: 0, convertedArea: 0, lastChangedAt: null });
function domainKnown(s, d) { return (s.campaign?.act || 1) >= d.minAct && (s.hungerBiosphere?.domains?.[d.id]?.surveyedAt !== null && s.hungerBiosphere?.domains?.[d.id]?.surveyedAt !== undefined || d.gatewaySiteIds.some(id => visible(s, at(s, id)))); }
function domainPopulation(s,d) { return earthDomainInitialPopulation(s,d.id); }

/** Swarm is an authoritative material owner. Read its receipts; never spend,
 * restore, or also add them to mobility/dominion harvesting receipts. */
function swarmReceipt(s, id) {
  const territories = s?.hungerSwarm?.territories;
  const t = Array.isArray(territories) ? territories.find(x => x.siteId === id) : territories?.[id];
  const converted = clamp(t?.converted || 0), consumed = amount(t?.consumedStock || 0);
  const convertedStock = amount(t?.convertedStock ?? Math.min(consumed, converted * base(s,id)));
  return { converted, convertedStock, harvestStock: amount((t?.harvestStock ?? Math.max(0, consumed - convertedStock)) + amount(t?.lostStock || 0)) };
}
function receipts(s, id) {
  const strip = s?.mobility?.stripped?.[id], swarm = swarmReceipt(s, id);
  return { stripped: amount((strip?.consumed || 0) + (strip?.lostStock || 0)),
    consumed: amount(s?.dominion?.regions?.[id]?.consumed || 0),
    swarmHarvest: swarm.harvestStock, convertedStock: swarm.convertedStock,
    converted: swarm.converted, ruined: !!at(s, id)?.ruined,
    ecology: clamp(s?.regionalDevelopment?.regions?.[id]?.ecology ?? 1) };
}
function blank(s, id) {
  const observed = receipts(s, id);
  return { harvestedStock: 0, recoverableLoss: 0, overharvestScar: 0,
    ruinScar: observed.ruined ? .2 : 0, biodiversityLoss: 0, recovered: 0,
    notifiedLoss: 0, notifiedConversion: 0, observed };
}
function snapshot(s, id, r = s?.hungerBiosphere?.regions?.[id] || blank(s, id)) {
  const p = receipts(s, id), habitat = nativeBase(s,id), stock = base(s,id);
  const stripLoss = clamp(p.stripped / stock);
  const harvestLoss = clamp((p.stripped + p.consumed + p.swarmHarvest) / stock);
  // Maxima conservatively treat scars from ruin and stripping as overlapping;
  // repeated physical material withdrawals themselves are summed once.
  const scar = Math.max(harvestLoss, r.overharvestScar, r.ruinScar, p.ruined ? .2 : 0);
  const conversionLoss = clamp(p.converted / habitat);
  const legacyIntegrity = (1 - stripLoss) * p.ecology;
  const integrity = Math.min(legacyIntegrity, clamp(1 - scar - r.recoverableLoss - conversionLoss));
  const nativeFraction = habitat * integrity;
  const alienFraction = p.converted;
  const barrenFraction = clamp(1 - nativeFraction - alienFraction);
  const permanentLoss = clamp(Math.max(scar, conversionLoss));
  const biodiversityLoss = Math.max(r.biodiversityLoss, permanentLoss * .65, clamp((1 - integrity - .45) / .55) * .8);
  const cause = alienFraction > EPS ? 'alien-conversion' : harvestLoss > EPS ? 'destructive-harvest'
    : (r.ruinScar > EPS || p.ruined) ? 'ruin' : r.recoverableLoss + r.overharvestScar > EPS ? 'overharvest'
      : p.ecology < 1 - EPS ? 'regional-damage' : 'intact';
  return { siteId: id, nativeFraction, alienFraction, barrenFraction, nativeIntegrity: integrity,
    operationalAreaKm2:area(s,id),regionalAreaKm2:meta(s,id).areaKm2,
    permanentLoss, biodiversityLoss, recoverableLoss: r.recoverableLoss,
    destructiveStock: p.stripped + p.consumed + p.swarmHarvest,
    convertedStock: p.convertedStock, harvestedStock: r.harvestedStock,
    severity: clamp(Math.max(1 - integrity, alienFraction)), cause,
    legacyIntegrity, stripLoss, ecology: p.ecology, receipts: p };
}
export function createHungerBiosphere(s) {
  const result = { version: 1, serial: 0, lastTickAt: amount(s?.elapsed || 0), regions: {}, domains: Object.fromEntries(earthDomainsForState(s).map(d => [d.id, domainBlank()])), history: [] };
  for (const id of IDS) {
    const r = blank(s, id), v = snapshot(s, id, r);
    // Existing saves start with their actual located damage, without invented
    // past harvest, replayed warnings, population edits, or refunds.
    r.biodiversityLoss = v.biodiversityLoss;
    r.notifiedLoss = band(v.severity); r.notifiedConversion = band(v.alienFraction);
    result.regions[id] = r;
  }
  return result;
}

/** Ratios are incremental to the existing central allocator's mobility and
 * regional regeneration factors. regionalEcologyCeiling belongs in regional
 * food/water/industry conditions, NOT a second regeneration multiplier.
 * nativeSupportMultiplier belongs in local housing capacity exactly once.
 * Existing regional links alone propagate dependent food/water consequences. */
export function hungerBiosphereEffects(s, site) {
  const id = typeof site === 'string' ? site : site?.id;
  if (!IDS.includes(id) || !meta(s,id)) return { gatherMultiplier: 1, regenMultiplier: 1, industryMultiplier: 1, regionalEcologyCeiling: 1, nativeSupportMultiplier: 1, nativeIntegrity: 1 };
  const v = snapshot(s, id), existingCapacity = Math.max(.15, 1 - .85 * v.stripLoss);
  // Regional conditions already account for r.ecology. Do not multiply that
  // same local injury into their existing service-network effects twice.
  const domain=earthDomainsForState(s).find(d=>d.continent===meta(s,id)?.continent),domainView=domain&&hungerBiosphereDomainView(s,domain.id),domainIntegrity=domainView?.nativeIntegrity??1,domainSupport=.15+.85*domainIntegrity;
  const regionalCeiling = Math.min(v.ecology, v.nativeIntegrity,domainIntegrity);
  return { gatherMultiplier: clamp((.15 + .85 * v.nativeIntegrity) / existingCapacity, .15, 1)*domainSupport,
    regenMultiplier: (v.legacyIntegrity > EPS ? clamp(v.nativeIntegrity / v.legacyIntegrity) : 1)*domainSupport,
    industryMultiplier:domainSupport, regionalEcologyCeiling: regionalCeiling,
    nativeSupportMultiplier:(.15 + .85 * v.nativeIntegrity)*domainSupport,
    nativeIntegrity: v.nativeIntegrity };
}

/** UI callers keep ordinary fog. An actor caller must first establish its own
 * observation range/authority; its authorized facts do not reveal the map. */
export function hungerBiosphereEvidence(s, siteId, options = {}) {
  const site = at(s, siteId);
  if (!site || !IDS.includes(site.id) || !meta(s,site.id) ||
      (!options.includeUndiscovered && !options.observerId && !options.actorId && !visible(s, site))) return null;
  const v = snapshot(s, site.id);
  return { siteId: site.id, observedLocation: { siteId: site.id, name: site.name },
    severity: v.severity, cause: v.cause, operationalAreaKm2:v.operationalAreaKm2,regionalAreaKm2:v.regionalAreaKm2, nativeFraction: v.nativeFraction,
    nativeIntegrity: v.nativeIntegrity, alienFraction: v.alienFraction,
    barrenFraction: v.barrenFraction, permanentLoss: v.permanentLoss,
    biodiversityLoss: v.biodiversityLoss, harvestedStock: v.harvestedStock,
    destructiveStock: v.destructiveStock, convertedStock: v.convertedStock,
    observedAt: amount(s.elapsed) };
}
function record(s, siteId, kind, severity, quantity, api) {
  const m = s.hungerBiosphere;
  m.history.push({ id: `biosphere-${++m.serial}`, siteId, domainId: null, kind,
    at: amount(s.elapsed), severity: clamp(severity), amount: amount(quantity) });
  if (m.history.length > HUNGER_BIOSPHERE_HISTORY_LIMIT) m.history.shift();
  const h = m.history.at(-1);
  if (visible(s, at(s, siteId))) api.note?.(s, historyText(s, h), kind === 'recovery' ? 'story' : 'warning');
}
function applyHarvest(s, id, harvested, regeneration = 0) {
  const r = s.hungerBiosphere?.regions?.[id]; if (!r) return;
  harvested = amount(harvested); regeneration = amount(regeneration);
  r.harvestedStock = amount(r.harvestedStock + harvested);
  // Only actual net withdrawal produces new pressure. Sparse mineral terrain
  // contributes proportionately less native-life damage than living wetlands.
  const draw = Math.max(0, harvested - regeneration) / base(s,id) * nativeBase(s,id);
  r.recoverableLoss = clamp(r.recoverableLoss + draw * .6);
  if (draw > 0 && r.recoverableLoss > .6) r.overharvestScar = clamp(r.overharvestScar + draw * .15 * (r.recoverableLoss - .6) / .4);
}
/** Call for a successful manual gather after the real stock transfer. Normal
 * allocator gathering is recorded by tick; do not send it through both paths. */
export function hungerBiosphereRecordHarvest(s, site, harvested) {
  const id = typeof site === 'string' ? site : site?.id;
  if (!IDS.includes(id) || !Number.isFinite(harvested) || harvested <= 0) return;
  s.hungerBiosphere ||= createHungerBiosphere(s);
  applyHarvest(s, id, harvested);
  const r = s.hungerBiosphere.regions[id];
  r.biodiversityLoss = Math.max(r.biodiversityLoss, snapshot(s, id, r).biodiversityLoss);
}
export function hungerBiosphereTick(s, f = {}, dt, api = {}) {
  if (s.ending || !Number.isFinite(dt) || dt <= 0) return;
  s.hungerBiosphere ||= createHungerBiosphere(s);
  const m = s.hungerBiosphere, elapsed = amount(s.elapsed);
  dt = Math.min(dt, Math.max(0, elapsed - m.lastTickAt)); if (!dt) return;
  m.lastTickAt = elapsed;
  for (const id of IDS) {
    const site = at(s, id), r = m.regions[id]; if (!site) continue;
    const p = receipts(s, id), rate = f.siteRates?.[id];
    const gathered = amount(rate?.gather || 0) * dt, regenerated = amount(rate?.regen || 0) * dt;
    applyHarvest(s, id, gathered, regenerated);
    if (p.ruined && !r.observed.ruined) r.ruinScar = clamp(r.ruinScar + .2);
    // Regional repairs are already paid by their existing projects. Treatment
    // can return a bounded, actually serviced recovery rate through this API.
    // Neither route rebuilds irreversible native diversity or creates biomass.
    const repair = Math.max(0, p.ecology - r.observed.ecology);
    const services = api.hungerServicesEffects?.(s, site) || {};
    const treatment = clamp(services.nativeRecovery ?? services.nativeRecoveryRate ?? 0, 0, .001) * dt;
    const surplus = Math.max(0, regenerated - gathered) / base(s,id) * nativeBase(s,id) * .6;
    const recovery = Math.min(r.recoverableLoss, repair + surplus + treatment);
    const beforeRecovered = Math.floor(r.recovered * 10 + EPS);
    r.recoverableLoss = clamp(r.recoverableLoss - recovery); r.recovered = amount(r.recovered + recovery);
    const v = snapshot(s, id, r); r.biodiversityLoss = Math.max(r.biodiversityLoss, v.biodiversityLoss);
    const lossBand = band(v.severity), conversionBand = band(v.alienFraction);
    if (lossBand > r.notifiedLoss) record(s, id, 'degradation', v.severity, v.destructiveStock, api);
    if (conversionBand > r.notifiedConversion) record(s, id, 'conversion', v.severity, p.convertedStock, api);
    if (p.ruined && !r.observed.ruined) record(s, id, 'ruin', v.severity, 0, api);
    if (Math.floor(r.recovered * 10 + EPS) > beforeRecovered) record(s, id, 'recovery', v.severity, recovery, api);
    r.notifiedLoss = Math.max(r.notifiedLoss, lossBand);
    r.notifiedConversion = Math.max(r.notifiedConversion, conversionBand);
    r.observed = p;
  }
}
function recoveryAdvice(s, id) {
  const site = at(s, id), v = snapshot(s, id);
  return `${site.name}: ${Math.round(v.nativeIntegrity * 100)}% of its initial native habitat function remains. ` +
    (v.recoverableLoss > EPS ? 'Reduce actual harvesting below regeneration. Existing funded soil restoration, reconstruction, and maintained remediation can recover reversible injury. ' : 'There is no tracked reversible harvest injury here. ') +
    (v.permanentLoss > EPS || v.biodiversityLoss > EPS ? 'Stripped ground, ruin scars, alien replacement, and lost native diversity remain recorded; a repair does not erase them.' : 'Protecting the remaining native habitat avoids permanent losses.');
}
export function hungerBiosphereAction(s, action, payload = {}, api = {}) {
  if (!action.startsWith('life-hunger-ecology-')) return null;
  if (action !== 'life-hunger-ecology-assess') return { ok: false, message: 'Unknown biosphere instruction.' };
  const id = payload.siteId || s.selectedSite, site = at(s, id);
  if (!IDS.includes(id) || !visible(s, site)) return { ok: false, message: 'Choose a discovered Earth catchment to assess.' };
  const message = recoveryAdvice(s, id); api.note?.(s, message, 'story');
  return { ok: true, message };
}
// Reuse locale setup; historical area text retains exactly the same rounding.
const historyAreaFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });
function historyText(s, h) {
  if (h.domainId) {
    const d = domainDefinition(s,h.domainId), area = historyAreaFormat.format(h.amount);
    if (h.kind === 'domain-survey') return `${d.name}: a separately funded survey established this explicit continental or ocean remainder budget. Its people, land and material were not transferred by discovering a gateway.`;
    return `${d.name}: an actual paid expedition ${h.kind === 'domain-conversion' ? 'converted' : 'stripped'} ${area} km² of previously unaffected domain surface. The rest of this domain was not silently consumed.`;
  }
  const name = at(s, h.siteId)?.name || meta(s,h.siteId)?.name || h.siteId;
  if (h.kind === 'conversion') return `${name}: native ground has been replaced by alien living terrain. Its invasion consumed finite local matter; it is not native ecological recovery.`;
  if (h.kind === 'ruin') return `${name}: a located ruin left a permanent ecological scar. Rebuilding the body does not undo that loss.`;
  if (h.kind === 'recovery') return `${name}: part of the reversible habitat injury recovered through regeneration or existing paid care. Permanent scars and native diversity losses remain.`;
  return `${name}: native habitat function fell by at least ${Math.round(h.severity * 100)}%. Local production and supported living space now reflect this ecological injury.`;
}
export function hungerBiosphereHistory(s) {
  return (s.hungerBiosphere?.history || []).filter(h => h.domainId ? domainKnown(s, domainDefinition(s,h.domainId)) : visible(s, at(s, h.siteId)))
    .map(h => ({ id: h.id, siteId: h.siteId, domainId: h.domainId, at: h.at, kind: 'biosphere-consequence', text: historyText(s, h) }));
}
/** Recorded native-habitat equivalent, not a union of administrative polygons.
 * Local contact grounds and domain remainders are the canonical disjoint surface.
 * Existing damage projections already overlap repeated scars conservatively.
 */
export function hungerBiosphereGlobalEcology(s) {
  let nativeHabitatLostKm2=0,observedAreaKm2=0,observedNativeBaselineKm2=0;
  for(const id of IDS){const t=at(s,id);if(!t||!meta(s,id)||!visible(s,t))continue;
    const v=snapshot(s,id),a=area(s,id),baseline=nativeBase(s,id);
    observedAreaKm2+=a;observedNativeBaselineKm2+=baseline*a;
    nativeHabitatLostKm2+=Math.max(0,baseline-v.nativeFraction)*a;
  }
  for(const d of earthDomainsForState(s)){
    const v=hungerBiosphereDomainView(s,d.id);
    const ownRecordedImpact=v.regionalExtraction.consumedArea+v.regionalExtraction.convertedArea>0;
    if(!ownRecordedImpact&&!(domainKnown(s,d)&&v.surveyed))continue;
    observedAreaKm2+=d.areaKm2;observedNativeBaselineKm2+=domainNative(d)*d.areaKm2;
    nativeHabitatLostKm2+=Math.min(d.areaKm2,Math.max(0,v.consumedArea+v.convertedArea))*domainNative(d);
  }
  return {nativeHabitatLostKm2,observedAreaKm2,observedNativeBaselineKm2,
    label:'Recorded native habitat loss',
    scope:'Area-weighted land and ocean habitat loss in recorded ecological accounts. Local operating grounds and domain remainders do not overlap. Unknown ground is not confirmed intact; this is not exact altered-map geometry.'};
}
export function hungerBiosphereView(s, api = {}) {
  const regions = IDS.map(id => at(s, id)).filter(site => visible(s, site) && meta(s,site.id)).map(site => {
    const v = snapshot(s, site.id), g = meta(s,site.id), r = s.regionalDevelopment?.regions?.[site.id];
    const effects = hungerBiosphereEffects(s, site), housing = amount(r?.housing || 0);
    const actual = api.regionalDevelopmentEffects?.(s, site);
    const supportedPopulation = Math.floor(actual ? amount(actual.habitableSpace) : housing * effects.nativeSupportMultiplier);
    return { ...hungerBiosphereEvidence(s, site.id), name: site.name, areaKm2: v.operationalAreaKm2, regionalAreaKm2:g.areaKm2,
      ecosystem: g.ecosystem, biome: g.biome, baselineNativeFraction: nativeBase(s,site.id),
      nativeAreaKm2: v.nativeFraction * v.operationalAreaKm2, alienAreaKm2: v.alienFraction * v.operationalAreaKm2,
      barrenAreaKm2: v.barrenFraction * v.operationalAreaKm2, nativeAreaLostKm2: (nativeBase(s,site.id) - v.nativeFraction) * v.operationalAreaKm2,
      recoverableLoss: v.recoverableLoss, recovered: s.hungerBiosphere?.regions?.[site.id]?.recovered || 0,
      population: amount(site.population), supportedPopulation,
      affectedPeople: Math.max(0, amount(site.population) - supportedPopulation),
      carryingCapacityLost: Math.max(0, housing - supportedPopulation), effects, recoveryAdvice: recoveryAdvice(s, site.id) };
  });
  const sum = (rows, fn) => rows.reduce((n, r) => n + fn(r), 0);
  const modeled = IDS.filter(id => meta(s,id)), land = modeled.filter(id => meta(s,id).ecosystem !== 'marine');
  const localFootprintAreaKm2 = sum(modeled, id => area(s,id));
  const localFootprintLandAreaKm2 = sum(land, id => area(s,id));
  const domains = earthDomainsForState(s).filter(d => domainKnown(s, d)).map(d => hungerBiosphereDomainView(s, d.id));
  const surveyedDomains = domains.filter(d => d.surveyed);
  const surveyedAreaKm2 = sum(regions, r => r.areaKm2) + sum(surveyedDomains, d => d.areaKm2);
  const representedAreaKm2 = localFootprintAreaKm2 + sum(earthDomainsForState(s), d => d.areaKm2);
  const representedLandAreaKm2 = localFootprintLandAreaKm2 + sum(earthDomainsForState(s).filter(d => d.terrestrial), d => d.areaKm2);
  const nativeAreaKm2 = sum(regions, r => r.nativeAreaKm2) + sum(surveyedDomains, d => d.nativeAreaKm2);
  const nativeBaselineAreaKm2 = sum(regions, r => r.baselineNativeFraction * r.areaKm2) + sum(surveyedDomains, d => d.baselineNativeFraction * d.areaKm2);
  const earth = { representedAreaKm2, representedLandAreaKm2,
    representedMarineAreaKm2: representedAreaKm2 - representedLandAreaKm2,
    localFootprintAreaKm2, localFootprintLandAreaKm2, localFootprintLandFraction: localFootprintLandAreaKm2 / HUNGER_BIOSPHERE_LAND_REFERENCE_KM2,
    surveyedAreaKm2, surveyedDomainAreaKm2: sum(surveyedDomains, d => d.areaKm2),
    unsurveyedRepresentedAreaKm2: Math.max(0, representedAreaKm2 - surveyedAreaKm2),
    landReferenceAreaKm2: HUNGER_BIOSPHERE_LAND_REFERENCE_KM2,
    oceanReferenceAreaKm2: EARTH_OCEAN_BUDGET_KM2,
    unmodeledLandAreaKm2: Math.max(0, HUNGER_BIOSPHERE_LAND_REFERENCE_KM2 - representedLandAreaKm2),
    representedLandFraction: representedLandAreaKm2 / HUNGER_BIOSPHERE_LAND_REFERENCE_KM2,
    nativeAreaKm2, alienAreaKm2: sum(regions, r => r.alienAreaKm2) + sum(surveyedDomains, d => d.alienAreaKm2),
    barrenAreaKm2: sum(regions, r => r.barrenAreaKm2) + sum(surveyedDomains, d => d.barrenAreaKm2),
    nativeAreaLostKm2: sum(regions, r => r.nativeAreaLostKm2) + sum(surveyedDomains, d => d.nativeAreaLostKm2),
    affectedPeople: sum(regions, r => r.affectedPeople), carryingCapacityLost: sum(regions, r => r.carryingCapacityLost),
    domainCapacityAtRiskPeople: sum(surveyedDomains, d => d.capacityAtRiskPeople),
    domainScenarioPopulation: sum(surveyedDomains, d => d.scenarioPopulation),
    observedPopulation: sum(regions, r => r.population),
    nativeIntegrity: nativeBaselineAreaKm2 > 0 ? nativeAreaKm2 / nativeBaselineAreaKm2 : 1,
    scope: 'Area-weighted surveyed Earth budgets with explicit, disjoint geographic scopes. Named ecology covers local operating grounds; administrative areas and resident populations are context, not extra habitat. Separate paid domain expeditions reach all remaining ground, including the rest of named regions. Unsurveyed land is unknown; a consumed gateway never means a consumed continent.' };
  return { visible: regions.length > 0, regions, domains, selected: regions.find(r => r.siteId === s.selectedSite) || null,
    earth, history: hungerBiosphereHistory(s) };
}

/** Domain hooks are called only by the paid expedition owner. They cannot award
 * matter, transfer residents, grant government, or apply damage from a gateway. */

export function hungerBiosphereDomainView(s, domainId) {
  const d = domainDefinition(s,domainId); if (!d) return null;
  const r = s.hungerBiosphere?.domains?.[domainId] || domainBlank(),regional=planetaryDomainEcologicalImpact(s,domainId),surveyed = r.surveyedAt !== null||regional.convertedArea>0;
  const consumedArea=r.consumedArea+regional.consumedArea,convertedArea=r.convertedArea+regional.convertedArea;
  const unaffectedAreaKm2 = Math.max(0, d.areaKm2 - consumedArea - convertedArea);
  const nativeAreaKm2 = domainNative(d) * unaffectedAreaKm2;
  const nativeIntegrity = d.areaKm2 > 0 ? unaffectedAreaKm2 / d.areaKm2 : 1;
  const scenarioPopulation = domainPopulation(s,d);
  return { domainId, name: d.name, ecosystem: d.ecosystem, biome: d.biome, areaKm2: d.areaKm2,
    gatewaySiteIds: [...d.gatewaySiteIds], surveyed, surveyedAt: r.surveyedAt, lastChangedAt: r.lastChangedAt,
    baselineNativeFraction: domainNative(d), consumedArea, convertedArea,regionalExtraction:regional,
    unaffectedAreaKm2, nativeAreaKm2: surveyed ? nativeAreaKm2 : null,
    alienAreaKm2: surveyed ? convertedArea : null,
    barrenAreaKm2: surveyed ? Math.max(0, d.areaKm2 - nativeAreaKm2 - convertedArea) : null,
    nativeAreaLostKm2: surveyed ? domainNative(d) * (consumedArea + convertedArea) : null,
    nativeIntegrity: surveyed ? nativeIntegrity : null, nativeSupportMultiplier: surveyed ? .15 + .85 * nativeIntegrity : null,
    scenarioPopulation: surveyed ? scenarioPopulation : null,
    capacityAtRiskPeople: surveyed ? Math.ceil(scenarioPopulation * .85 * (1 - nativeIntegrity)) : null,
    populationScope: 'Explicit fictional 2040 remainder population budget, excluding the initial named-site residents. Capacity at risk is exposure, not a death or migration count.',
    scope: d.areaScope };
}
function domainRecord(s, domainId, kind, quantity, api) {
  const m = s.hungerBiosphere, v = hungerBiosphereDomainView(s, domainId);
  const h = { id: `biosphere-${++m.serial}`, siteId: null, domainId, kind, at: amount(s.elapsed), severity: 1 - v.nativeIntegrity, amount: quantity };
  m.history.push(h); if (m.history.length > HUNGER_BIOSPHERE_HISTORY_LIMIT) m.history.shift();
  api.note?.(s, historyText(s, h), kind === 'domain-survey' ? 'story' : 'warning');
}
export function surveyHungerBiosphereDomain(s, domainId, api = {}) {
  const d = domainDefinition(s,domainId);
  if (!d || s.ending || (s.campaign?.act || 1) < d.minAct || !d.gatewaySiteIds.some(id => visible(s, at(s, id)))) return { ok: false, message: 'A late-game domain survey needs a known geographic gateway and a separately funded expedition.' };
  s.hungerBiosphere ||= createHungerBiosphere(s);
  const r = s.hungerBiosphere.domains[domainId];
  if (r.surveyedAt !== null) return { ok: true, changed: false };
  r.surveyedAt = amount(s.elapsed); domainRecord(s, domainId, 'domain-survey', d.areaKm2, api);
  return { ok: true, changed: true };
}
export function recordDomainChange(s, domainId, change = {}, api = {}) {
  const d = domainDefinition(s,domainId), r = s.hungerBiosphere?.domains?.[domainId];
  if (!d || !r || r.surveyedAt === null || s.ending || (s.campaign?.act || 1) < d.minAct) return { ok: false, message: 'Survey this domain separately before an expedition changes it.' };
  const consumed = change.consumedArea ?? 0, converted = change.convertedArea ?? 0;
  if (!Number.isFinite(consumed) || !Number.isFinite(converted) || consumed < 0 || converted < 0 || consumed + converted <= 0 || Object.keys(change).some(k => !['consumedArea', 'convertedArea'].includes(k))) return { ok: false, message: 'Record positive, finite areas of newly affected domain surface.' };
  if (r.consumedArea + r.convertedArea + consumed + converted > d.areaKm2 + planetaryAreaTolerance(d.areaKm2)) return { ok: false, message: 'This expedition exceeds the domain’s remaining unaffected area.' };
  addHungerDomainArea(s,domainId,'bio:consumedArea',consumed); addHungerDomainArea(s,domainId,'bio:convertedArea',converted); r.lastChangedAt = amount(s.elapsed);
  if (consumed > 0) domainRecord(s, domainId, 'domain-consumption', consumed, api);
  if (converted > 0) domainRecord(s, domainId, 'domain-conversion', converted, api);
  return { ok: true, consumedArea: consumed, convertedArea: converted };
}

export function restoreHungerBiosphere(raw, s) {
  if (raw === undefined) return createHungerBiosphere(s);
  const fail = () => { throw new Error('The planetary biosphere memory is malformed.'); };
  const shape = (x, keys) => { if (!x || typeof x !== 'object' || Array.isArray(x) || Object.keys(x).length !== keys.length || keys.some(k => !Object.hasOwn(x, k))) fail(); };
  const num = (x, lo = 0, hi = 1e12) => { if (!Number.isFinite(x) || x < lo || x > hi) fail(); return x; };
  const integer = (x, lo = 0, hi = 1e9) => { num(x, lo, hi); if (!Number.isSafeInteger(x)) fail(); return x; };
  const result = createHungerBiosphere(s), time = x => num(x, 0, amount(s.elapsed));
  shape(raw, Object.keys(result)); if (raw.version !== 1) fail();
  result.serial = integer(raw.serial); result.lastTickAt = time(raw.lastTickAt);
  shape(raw.regions, IDS);
  for (const id of IDS) {
    const r = raw.regions[id], expected = result.regions[id]; shape(r, Object.keys(expected));
    num(r.harvestedStock); num(r.recoverableLoss, 0, 1); num(r.overharvestScar, 0, 1);
    num(r.ruinScar, 0, 1); num(r.biodiversityLoss, 0, 1); num(r.recovered);
    integer(r.notifiedLoss, 0, 4); integer(r.notifiedConversion, 0, 4);
    shape(r.observed, Object.keys(expected.observed));
    for (const key of ['stripped', 'consumed', 'swarmHarvest', 'convertedStock']) num(r.observed[key]);
    num(r.observed.converted, 0, 1); num(r.observed.ecology, 0, 1);
    if (typeof r.observed.ruined !== 'boolean' || r.biodiversityLoss + EPS < Math.max(r.overharvestScar, r.ruinScar) * .65) fail();
    const current = receipts(s, id);
    for (const key of ['stripped', 'consumed', 'swarmHarvest', 'convertedStock', 'converted']) if (r.observed[key] > current[key] + EPS) fail();
    result.regions[id] = structuredClone(r);
  }
  shape(raw.domains, earthDomainsForState(s).map(d => d.id));
  for (const d of earthDomainsForState(s)) {
    const r = raw.domains[d.id]; shape(r, Object.keys(domainBlank()));
    num(r.consumedArea, 0, d.areaKm2 + planetaryAreaTolerance(d.areaKm2)); num(r.convertedArea, 0, d.areaKm2 + planetaryAreaTolerance(d.areaKm2));
    if (r.consumedArea + r.convertedArea > d.areaKm2 + planetaryAreaTolerance(d.areaKm2)) fail();
    if (r.surveyedAt !== null) { time(r.surveyedAt); if ((s.campaign?.act || 1) < d.minAct) fail(); }
    if (r.lastChangedAt !== null) { time(r.lastChangedAt); if (r.surveyedAt === null || r.lastChangedAt < r.surveyedAt) fail(); }
    if (r.surveyedAt === null && (r.consumedArea || r.convertedArea || r.lastChangedAt !== null) || r.consumedArea + r.convertedArea > 0 && r.lastChangedAt === null || r.consumedArea + r.convertedArea === 0 && r.lastChangedAt !== null) fail();
    result.domains[d.id] = { ...r };
  }
  if (!Array.isArray(raw.history) || raw.history.length > HUNGER_BIOSPHERE_HISTORY_LIMIT) fail();
  const seen = new Set(); let previousTime = 0, previousId = 0;
  result.history = raw.history.map(h => {
    shape(h, ['id', 'siteId', 'domainId', 'kind', 'at', 'severity', 'amount']);
    if (typeof h.id !== 'string' || !/^biosphere-[1-9]\d*$/.test(h.id) || seen.has(h.id)) fail();
    if (h.domainId !== null) {
      if (!domainDefinition(s,h.domainId) || h.siteId !== null || !['domain-survey', 'domain-consumption', 'domain-conversion'].includes(h.kind) || result.domains[h.domainId].surveyedAt === null) fail();
      num(h.amount, 0, domainDefinition(s,h.domainId).areaKm2 + planetaryAreaTolerance(domainDefinition(s,h.domainId).areaKm2));
      if (h.at < result.domains[h.domainId].surveyedAt) fail();
    } else if (!IDS.includes(h.siteId) || !['degradation', 'conversion', 'ruin', 'recovery'].includes(h.kind)) fail();
    const serial = Number(h.id.slice(10)); integer(serial, 1, result.serial);
    time(h.at); num(h.severity, 0, 1); num(h.amount);
    if (h.at < previousTime || serial <= previousId) fail(); previousTime = h.at; previousId = serial; seen.add(h.id);
    return { ...h };
  });
  if (result.history.length && previousId !== result.serial || !result.history.length && result.serial !== 0) fail();
  return result;
}
