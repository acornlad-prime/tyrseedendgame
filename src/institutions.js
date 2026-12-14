import {humanFrontCanSpend} from './sustainable-human-front.js';
import { civicProjectAffordability, civicOperatingBudget } from './civic-finance.js';
import * as earthMetadata from './earth-setting.js';
import { regionalCampaignScale, REGIONAL_SCALE_PROFILE } from './region-scale.js';
import { restoreInstitutionPassengers } from './institution-passengers.js';
export { departHumanPassengers, arriveHumanPassengers, loseHumanPassengers, civicPassengersInTransit, validateInstitutionPassengerReceipts } from './institution-passengers.js';
import {earthPressureReceiptIds} from './earth-pressure-retention.js';
import {livingConflictLinkReason} from './living-conflict-links.js';
import {civicPowersProvisionalAccess} from './civic-powers-access.js';
import {marineRequiresPassage} from './hunger-marine.js';
import {hungerIncorporationNativePopulation,hungerIncorporationInstitutionEffects} from './hunger-incorporation.js';
import { hungerMindsInstitutionEffects } from './hunger-minds.js';
import { retainedNativePopulation } from './hunger-minds-continuity.js';
import { reserveCivicPledge, pledgedAmount, payCivicShare, civicPledge } from './civic-commitments.js';
import { BLOCS, WORLD_SITES, STAR_SYSTEMS } from './world-content.js';
import { agreementAccess, territorialAccess, daughterAt } from './governance.js';

const DEFINITIONS = [...WORLD_SITES, ...STAR_SYSTEMS];
const find = (xs, id) => xs.find(x => x.id === id);
const siteAt = (s, id) => find(s.sites, typeof id === 'string' ? id : id?.id);
const clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));
const name = id => find(BLOCS, id)?.name || id;
const activeOperation = o => ['moving', 'fighting', 'holding'].includes(o.status);
const live = p => ['building', 'active', 'suspended'].includes(p.status);
const note = (s, api, text, tone = 'story') => api.note?.(s, text, tone);
const bad = message => ({ ok: false, message });
const good = (message = '') => ({ ok: true, message });

// These are paid local assets. Industry is only a multiplier of the existing
// campaign/dominion production pool; no project creates a second income stream.
export const INSTITUTION_PROJECTS = Object.freeze([
  { id: 'protected_refuge', actorId: 'directorate', name: 'Protected civic refuge', cost: 160, duration: 150, upkeep: .035, defense: 4, supply: 1, regen: 0, industryMultiplier: 1, rights: 'Human custodians retain the refuge, its archives, and the right to refuse incorporation.', effect: 'Four local defense and one local energy protect the actual inhabited refuge.' },
  { id: 'orbital_guard', actorId: 'directorate', name: 'Independent warning and defense array', cost: 220, duration: 180, upkeep: .06, defense: 7, supply: 0, regen: 0, industryMultiplier: 1, rights: 'The Directorate controls targeting and offworld access; sponsorship does not convey military command.', effect: 'Seven local defense; paid sensors update reports of adjacent exposed bodies every 30 seconds.' },
  { id: 'civic_utilities', actorId: 'cities', name: 'Council-owned service grid', cost: 120, duration: 120, upkeep: .025, defense: 0, supply: 3, regen: 0, industryMultiplier: 1.08, rights: 'The assembly owns the grid. Residents retain representation and freedom to leave.', effect: 'Three local energy and 8% more output from the existing industrial pool while services remain funded.' },
  { id: 'evacuation', actorId: 'cities', name: 'A funded neighboring evacuation', cost: 90, duration: 120, upkeep: 0, defense: 0, supply: 0, regen: 0, industryMultiplier: 1, rights: 'Voluntary residents use the named neighboring civic route. A different receiving community must sign a finite admission and receive its actual service fee.', effect: 'Moves up to 100,000 actual residents in installments over two minutes. No people or destination are invented.' },
  { id: 'shelter_evacuation', actorId: 'cities', name: 'Leth’s neighboring convoy', cost: 90, duration: 120, upkeep: 0, defense: 0, supply: 0, regen: 0, industryMultiplier: 1, rights: 'The assembly funds a real neighboring route. Protected commitments and other civic communities are not conscripted. Restored shelter service stops further emergency departures; those already moved keep their new homes.', effect: 'Moves up to 100,000 available residents and consenting civic cohorts over two minutes. Further convoys need new funding from the Cities treasury.' },
  { id: 'production_concession', actorId: 'combine', name: 'Exclusive production concession', cost: 180, duration: 150, upkeep: .03, defense: 0, supply: 0, regen: 0, industryMultiplier: 1.25, rights: 'The Combine retains the added industrial output. The location cannot simultaneously accept its competing factory charter.', effect: '25% more output from this existing factory, still distributed by its real civic and territorial rights.' },
  { id: 'alternative_factory', actorId: 'combine', name: 'An independently financed alternative', cost: 220, duration: 180, upkeep: .045, defense: 0, supply: 2, regen: 0, industryMultiplier: 1.18, rights: 'An independent manufacturing charter replaces exclusive sponsorship. A concession at this site must end first.', effect: 'An independent power plant provides two local energy and 18% additional industrial output when other sponsorship is refused.' },
  { id: 'ecology_restoration', actorId: 'renewal', name: 'Living-land restoration', cost: 120, duration: 150, upkeep: .025, defense: 0, supply: 0, regen: 1, industryMultiplier: 1, rights: 'Custodians retain native habitat and refuse destructive feeding or forced command.', effect: 'One additional renewable feedstock per second, within the terrain’s actual remaining ecological capacity.' },
  { id: 'independent_habitat', actorId: 'renewal', name: 'Independent settlement commons', cost: 160, duration: 180, upkeep: .03, defense: 1, supply: 2, regen: .5, industryMultiplier: 1, rights: 'Residents and daughter minds retain independent authority. No population is added by constructing a habitat.', effect: 'Two local energy, one local defense, and half a renewable feedstock per second support the people already living here.' },
]);
const definition = id => find(INSTITUTION_PROJECTS, id);
const evacuation = p => ['evacuation', 'shelter_evacuation'].includes(typeof p === 'string' ? p : p.kind || p.id);
const REFUGE_PLACES = Object.freeze({ protected_refuge: 100000, civic_utilities: 75000, independent_habitat: 100000 });
const scaledDefinition = (def, tier) => {
  if (!def || !tier) return def;
  const duration = def.duration + 30 * Math.ceil(Math.log2(tier));
  return { ...def, cost: def.cost * tier, duration, upkeep: def.upkeep * tier, regionalTier: tier, ...(evacuation(def) ? { effect: `Moves up to ${Math.min(10000000,100000*tier).toLocaleString('en-US')} actual residents in paid installments over ${duration} seconds. Signed receiving capacity and protected resident commitments still apply.` } : {}) };
};
function newProjectTerms(s, def, site, target = null) {
  const scale = regionalCampaignScale(s, site); if (!scale.scaled || !evacuation(def) && !REFUGE_PLACES[def.id]) return def;
  // Civilian accommodation serves people, not hectares of sparse territory.
  // Warning arrays, concessions and restoration retain their original scope.
  const populationTier = t => Math.max(1, Math.ceil(Math.sqrt(Math.max(0, t?.population || 0) / 1000000)));
  const tier = evacuation(def) && target ? Math.min(populationTier(site), populationTier(target)) : populationTier(site);
  return scaledDefinition(definition(def.id), tier);
}
export function institutionProjectTerms(project) { return scaledDefinition(definition(project.kind), project.regionalTier); }
export const institutionRegionalTierSupported = (s, project) => s.earthCensusProfile === REGIONAL_SCALE_PROFILE && (evacuation(project) || !!REFUGE_PLACES[project.kind]);
export function institutionRefugeCapacity(s, project) {
  const def = institutionProjectTerms(project), base = REFUGE_PLACES[project.kind] || 0;
  return base && def && project.status === 'active' && project.upkeepPaid > 0 && project.uptime > 0 && project.arrears === 0 && project.paid?.institution + (project.paid?.player || 0) >= def.cost && assetLive(s, project) ? Math.min(10000000, base * (project.regionalTier || 1)) : 0;
}

const shelterEvacuationNeeded = s => ['evacuating', 'claiming'].includes(s.campaign.city.status) || s.campaign.city.status === 'sheltered' && s.campaign.city.arrears >= 120;
const committedProgram = p => ['building', 'active', 'breached'].includes(p.status);

/** A signed human admission is a narrow permission, never a new population
 * owner. Its source module owns consent, finite accommodation and paid usage. */
export function civicPopulationAdmission(s, fromId, toId, api = {}, context = {}) {
  const from = siteAt(s, fromId), to = siteAt(s, toId);
  if (!from || !to || from.owner === to.owner || !s.campaign.factions[from.owner] || !s.campaign.factions[to.owner]) return null;
  const permit = api.humanCoalitionAdmission?.(s, from.owner, from.id, to.id, context);
  if (!permit || typeof permit.id !== 'string' || context.admissionId && permit.id !== context.admissionId || permit.actorId !== from.owner || permit.receivingActorId !== to.owner || permit.sourceId !== from.id || permit.targetId !== to.id || !Array.isArray(permit.route) || permit.route.length !== 2 || permit.route[0] !== from.id || permit.route[1] !== to.id || !Number.isSafeInteger(permit.remainingPopulation) || permit.remainingPopulation < 0 || !Number.isFinite(permit.feePerPerson) || permit.feePerPerson <= 0) return null;
  return permit;
}
export function civicPopulationRouteReason(s, from, to, api = {}, context = {}) {
  from = siteAt(s, from); to = siteAt(s, to);
  const cut=from&&to&&livingConflictLinkReason(s,from.id,to.id);if(cut)return cut;
  const protectedExit=from&&to&&api.civicPowersProtectedExit?.(s,to.owner,from.id,to.id)===true;
  if(from&&to&&marineRequiresPassage(from,to))return 'This route needs an actual inhabited marine passage; neighboring shores are not a land convoy.';
  if (!from || !to || from.id === to.id || !from.neighbors.includes(to.id) || !to.neighbors.includes(from.id) || from.act === 5 || to.act === 5) return 'Residents need a reciprocal, neighboring terrestrial route.';
  if ((!protectedExit&&(!from.owner || !s.campaign.factions[from.owner] || from.administration === 'rule')) || to.administration === 'rule') return 'Both ends need continuing independent civic authority, without forced rule.';
  if (!protectedExit && from.owner !== to.owner) {
    const admission = civicPopulationAdmission(s, from, to, api, context);
    if (!admission || !admission.remainingPopulation) return 'The receiving community must sign a funded admission with room for these residents.';
    if (typeof api.commitHumanCoalitionAdmission !== 'function') return 'The signed admission cannot yet debit its actual shelter and service fee.';
  }
  if (daughterAt(s, from) || daughterAt(s, to)) return 'An autonomous mind has not granted this civic convoy its own transit agreement.';
  if ((s.settlements?.programs || []).some(p => p.siteId === from.id && committedProgram(p))) return 'An ongoing collective commitment protects the source residents.';
  if (!Number.isSafeInteger(from.population) || !Number.isSafeInteger(to.population) || to.population >= 1e10) return 'The destination has no remaining population capacity.';
  return '';
}
const populationRouteReason = civicPopulationRouteReason;
function availablePopulation(s, from, includeCohorts = false) {
  if (!from || (s.settlements?.programs || []).some(p => p.siteId === from.id && committedProgram(p))) return 0;
  const cohorts = (s.settlements?.cohorts || []).filter(c => c.location === 'site' && c.siteId === from.id);
  const reserved = new Set((s.settlements?.programs || []).filter(committedProgram).flatMap(p => p.cohortIds));
  const eligible = includeCohorts ? cohorts.filter(c => c.consent === 'voluntary' && c.civicId === from.owner && !reserved.has(c.id)) : [];
  const natives = Math.max(0, from.population - cohorts.reduce((n, c) => n + c.count, 0) - (retainedNativePopulation(s, from)+hungerIncorporationNativePopulation(s, from)));
  return natives + eligible.reduce((n, c) => n + c.count, 0);
}

/** One real civic hop. Ordinary callers move natives only; emergency convoys
 * explicitly opt into uncommitted, voluntarily represented civic cohorts. */
export function transferCivicPopulation(s, fromId, toId, requested, options = {}) {
  const { includeCohorts = false, civicPowersProtectedExit = null, admissionId = null, nativeSystem = null, nativeId = null } = options;
  const from = siteAt(s, fromId), to = siteAt(s, toId), context = { admissionId, nativeSystem, nativeId };
  if (populationRouteReason(s, from, to, options, context) || !Number.isFinite(requested) || requested <= 0) return 0;
  const admission = civicPopulationAdmission(s, from, to, options, context);
  if (from.owner !== to.owner && !civicPowersProtectedExit?.(s, to.owner, fromId, toId) && (!admission || !['human-agendas', 'institutions'].includes(nativeSystem) || !nativeId || !Number.isSafeInteger(s.settlements?.serial))) return 0;
  const civicId=from.owner||(civicPowersProtectedExit?.(s,to.owner,fromId,toId)?to.owner:null);
  const all = s.settlements?.cohorts || [], located = all.filter(c => c.location === 'site' && c.siteId === fromId);
  const reserved = new Set((s.settlements?.programs || []).filter(committedProgram).flatMap(p => p.cohortIds));
  const recorded = located.reduce((n, c) => n + c.count, 0), retained = retainedNativePopulation(s, from)+hungerIncorporationNativePopulation(s, from);
  if (recorded + retained > from.population) return 0;
  const affordable = admission ? Math.floor((s.campaign.factions[from.owner].biomass + 1e-9) / admission.feePerPerson) : Infinity;
  const limit = Math.floor(Math.min(requested, from.population, 1e10 - to.population, admission?.remainingPopulation ?? Infinity, affordable));
  if (!(limit > 0)) return 0;
  let natives = Math.min(limit, from.population - recorded - retained), moved = natives, slots = all.length, serial = s.settlements?.serial || 0;
  const nativeArrivals = [];
  if (admission && natives) {
    // Larger regional convoys still use bounded ordinary cohort records.
    // Every chunk keeps source citizenship and actual native provenance.
    let remaining = natives;
    while (remaining > 0) {
      const count = Math.min(3000000, remaining);
      const arriving = all.find(c => c.location === 'site' && c.siteId === toId && !reserved.has(c.id) && c.originId === fromId && c.civicId === civicId && c.consent === 'voluntary' && c.count + count + nativeArrivals.filter(x => x.arriving === c).reduce((n,x) => n+x.count,0) <= 3000000);
      if (!arriving) { if (slots >= 10000 || serial >= 1e9) break; slots++; serial++; }
      nativeArrivals.push({arriving,count}); remaining -= count;
    }
    natives -= remaining; moved = natives;
  }
  const relocations = [];
  if (includeCohorts && moved < limit) {
    for (const c of located) {
      if (moved >= limit) break;
      if (c.consent !== 'voluntary' || c.civicId !== civicId || reserved.has(c.id)) continue;
      const count = Math.min(c.count, limit - moved);
      const arriving = count < c.count ? all.find(x => x.location === 'site' && x.siteId === toId && !reserved.has(x.id) && x.originId === c.originId && x.civicId === c.civicId && x.consent === c.consent && x.embarkedAt === c.embarkedAt && x.settledAt === c.settledAt && x.count + count + nativeArrivals.filter(r => r.arriving === x).reduce((n, r) => n + r.count, 0) + relocations.filter(r => r.arriving === x).reduce((n, r) => n + r.count, 0) <= 3000000) : null;
      if (count < c.count && !arriving) { if (slots >= 10000 || serial >= 1e9) continue; slots++; serial++; }
      relocations.push({ cohort: c, count, arriving }); moved += count;
    }
  }
  if (!moved) return 0;
  // The caller's paid native manifest and elapsed transport time are verified
  // by the admission owner. No census/cohort mutation precedes this debit.
  if (admission && options.commitHumanCoalitionAdmission?.(s, admission, moved, { nativeSystem, nativeId }) !== true) return 0;
  for (const {arriving,count} of nativeArrivals) {
    if (arriving) arriving.count += count;
    else all.push({ id: `passenger-${++s.settlements.serial}`, count, originId: fromId, civicId, consent: 'voluntary', location: 'site', siteId: toId, embarkedAt: s.elapsed, settledAt: s.elapsed });
  }
  for (const { cohort: c, count, arriving } of relocations) {
    if (count === c.count) c.siteId = toId;
    else { if (arriving) arriving.count += count; else all.push({ ...c, id: `passenger-${++s.settlements.serial}`, count, siteId: toId }); c.count -= count; }
  }
  from.population -= moved; to.population += moved;
  if (fromId === 'metropolis') s.campaign.city.population = from.population;
  if (toId === 'metropolis') s.campaign.city.population = to.population;
  return moved;
}
const emptyPlan = () => ({ cooldown: 30, completed: 0, lastKind: null });
export function createInstitutions() {
  return { version: 3, passengerSerial: 0, passengerManifests: [], serial: 0, observationClock: 0, plans: Object.fromEntries(BLOCS.map(b => [b.id, emptyPlan()])), projects: [], observations: [] };
}
const state = s => s.institutions || (s.institutions = createInstitutions());
const supported = (s, actorId, site) => !!site && site.owner === actorId && site.population > 0 && site.industry > 0 && site.administration !== 'rule' && (site.act || 1) <= s.campaign.act;
const projects = s => s.institutions?.projects || [];
const building = (s, actorId) => projects(s).find(p => p.actorId === actorId && p.status === 'building');
const duplicate = (s, kind, siteId) => projects(s).some(p => p.kind === kind && p.siteId === siteId && live(p));
const hostileAt = (s, actorId, siteId) => (s.forces?.operations || []).some(o => activeOperation(o) && o.actorId !== actorId && o.kind !== 'defend' && o.targetId === siteId && o.progress > 0);
function rightsReason(s, actorId, site, joint = false) {
  if (!supported(s, actorId, site)) return 'The institution no longer controls functioning industry at this support site.';
  if (actorId === 'renewal' && site.owned && (s.campaign.policies.feed === 'consume' || s.dominion?.regions?.[site.id]?.autonomy === 'command')) return 'Renewal refuses ecological destruction or the removal of local independent authority.';
  if (joint && (!territorialAccess(s,site)&&!civicPowersProvisionalAccess(s,actorId,site.id,'local-works') || s.campaign.factions[actorId].relation < 20)) return 'A functioning access agreement and at least 20 relation are required for shared sponsorship.';
  if (joint && (!site.owned || daughterAt(s, site))) return 'Your promised local contribution requires a rooted site under your own direction.';
  return '';
}
function evacuationTarget(s, source, api = {}) {
  return (source?.neighbors || []).map(id => siteAt(s, id)).filter(x => supported(s, x?.owner, x) && !populationRouteReason(s, source, x, api, { nativeSystem: 'institutions' }) && !hostileAt(s, x.owner, x.id) && (!x.owned || x.health >= .75)).sort((a, b) => a.population - b.population || a.id.localeCompare(b.id))[0] || null;
}
function evacuationReason(s, source, target, api, includeCohorts = false, context = {}) {
  if (source?.act === 5 || !target || !source?.neighbors.includes(target.id) || !target.neighbors.includes(source.id) || !supported(s, target.owner, target) || target.act === 5) return 'Evacuation needs a real neighboring civic destination with continuing consent.';
  const routeReason = populationRouteReason(s, source, target, api, context); if (routeReason) return routeReason;
  if (!Number.isSafeInteger(source.population) || source.population < 1) return 'There are no available residents at the source.';
  if (!availablePopulation(s, source, includeCohorts)) return 'The remaining residents belong to protected commitments or civic cohorts that have not consented to this route.';
  if (hostileAt(s, target.owner, target.id)) return 'The proposed destination is under direct attack.';
  if (typeof api.transferPopulation !== 'function') return 'Population transport is unavailable until its located passenger manifest can be updated safely.';
  return '';
}
function suitable(s, def, site) {
  if (!supported(s, def.actorId, site)) return false;
  if (def.id === 'shelter_evacuation') return site.id === 'metropolis' && site.population > 0;
  if (def.id === 'orbital_guard') return ['shield', 'orbital', 'lunar_refuge'].includes(site.id);
  if (def.id === 'protected_refuge' || def.id === 'independent_habitat' || def.id === 'civic_utilities') return site.population > 0;
  if (def.id === 'ecology_restoration') return site.regen > 0 && site.population > 0;
  if (def.id === 'alternative_factory') return !duplicate(s, 'production_concession', site.id);
  if (def.id === 'production_concession') return !duplicate(s, 'alternative_factory', site.id);
  return true;
}
function projectReason(s, def, site, joint, api, target = null, pledgeOnly = false, admissionId = null) {
  if (!def) return 'Choose a known civic undertaking.';
  def = newProjectTerms(s, def, site, target);
  if(joint&&def.id==='production_concession'){const refusal=api.earthPoliticsAccessReason?.(s,{actorId:def.actorId,siteId:site?.id,purpose:'production'});if(refusal)return refusal;}
  if (s.ending) return 'This life has ended.';
  if (s.campaign.act < 3) return 'Enter the wider world before proposing civic sponsorship.';
  const reason = rightsReason(s, def.actorId, site, joint); if (reason) return reason;
  if (!suitable(s, def, site)) return 'This location does not meet the undertaking’s local rights or physical requirements.';
  if (building(s, def.actorId) || s.campaign.factions[def.actorId].project) return 'The institution is already funding a material commitment; let it finish first.';
  if (!evacuation(def) && duplicate(s, def.id, site.id)) return 'This location already has that paid civic asset or commitment.';
  if (def.id === 'shelter_evacuation' && !shelterEvacuationNeeded(s)) return 'Leth needs either an agreed evacuation plan or 120 consecutive seconds of failed shelter service.';
  if (evacuation(def)) { const reason = evacuationReason(s, site, target, api, def.id === 'shelter_evacuation', { admissionId, nativeSystem: 'institutions' }); if (reason) return reason; }
  if (projects(s).filter(live).length >= 256) return 'The supported civic-asset record is full.';
  const playerCost = joint ? Math.ceil(def.cost * .4) : 0, institutionCost = def.cost - playerCost;
  const fiscal=civicProjectAffordability(s,def.actorId,{cost:institutionCost,upkeep:def.upkeep||0,pledged:joint?pledgedAmount(s,def.actorId,'institution',site.id,def.id):0,emergency:evacuation(def)},api);if(!fiscal.ok)return fiscal.reason;
  if (!pledgeOnly && s.campaign.factions[def.actorId].biomass + (joint ? pledgedAmount(s,def.actorId,'institution',site.id,def.id) : 0) < institutionCost) return `${name(def.actorId)} needs ${institutionCost} biomass in its own bank for its share.`;
  if (!pledgeOnly && evacuation(def) && site.owner !== target.owner) {
    const admission = civicPopulationAdmission(s, site, target, api, { admissionId, nativeSystem: 'institutions' });
    if (!admission || bankAvailable(s, def.actorId) - institutionCost < admission.feePerPerson) return 'The civic treasury must retain the actual receiving community’s service fee after transport is funded.';
  }
  if (!pledgeOnly && joint && site.biomass < playerCost) return `Your share is ${playerCost} biomass from this exact local reserve.`;
  return '';
}
const bankAvailable = (s, actorId) => s.campaign.factions[actorId].biomass;
function trim(s) {
  const all = s.institutions.projects,pinned=earthPressureReceiptIds(s,'institution');
  // The path register is capped at 128 records, including ended commitments.
  // Retain their exact replacement receipts, not an unbounded history stream.
  for (const r of s.organismPaths?.records || []) if(r.data?.alternativeId)pinned.add(r.data.alternativeId);
  for (const pledge of s.civicCommitments?.pledges || []) if (pledge.receiptId) pinned.add(pledge.receiptId);
  // Pre-snapshot scaled pledges retain their native cost evidence as well.
  for (const pledge of s.civicCommitments?.pledges || []) if (pledge.kind === 'institution' && pledge.status === 'committed' && !pledge.terms)
    for (const p of all) if (p.joint && p.actorId === pledge.actorId && p.kind === pledge.target && p.siteId === pledge.siteId && p.paid.institution === pledge.amount) pinned.add(p.id);
  for (const programme of s.cooperationProgrammes?.programmes || []) for (const duty of programme.duties || []) if (duty.nativeSystem === 'institutions') pinned.add(duty.nativeId);
  for (const a of s.humanCoalitions?.admissions || []) {
    if (a.nativeSystem === 'institutions' && a.nativeId) pinned.add(a.nativeId);
    for (const id of a.refugeIds || []) pinned.add(id);
  }
  for (const link of s.planetaryResponseNetwork?.links || []) { pinned.add(link.projectId); pinned.add(link.otherProjectId); }
  for (const contribution of s.humanCoalitions?.contributions || []) if (contribution.nativeSystem === 'institutions') pinned.add(contribution.nativeId);
  while (all.length > 320) { const i = all.findIndex(p => !live(p)&&!pinned.has(p.id)); if (i < 0) break; all.splice(i, 1); }
}
function startProject(s, def, site, joint, api, target = null, admissionId = null) {
  const reason = projectReason(s, def, site, joint, api, target, false, admissionId); if (reason) return bad(reason);
  def = newProjectTerms(s, def, site, target);
  const m = state(s), bank = s.campaign.factions[def.actorId], playerCost = joint ? Math.ceil(def.cost * .4) : 0, institutionCost = def.cost - playerCost;
  const admission = evacuation(def) ? civicPopulationAdmission(s, site, target, api, { admissionId, nativeSystem: 'institutions' }) : null;
  if (joint) payCivicShare(s,def.actorId,'institution',site.id,def.id,institutionCost,`institution-${m.serial + 1}`); else { bank.biomass -= institutionCost; bank.spent += institutionCost; }
  if (playerCost) { site.biomass -= playerCost; s.stats.spent += playerCost; }
  const p = { id: `institution-${++m.serial}`, actorId: def.actorId, kind: def.id, siteId: site.id, targetId: target?.id || null, status: 'building', joint, progress: 0, startedAt: s.elapsed, endedAt: null, paid: { institution: institutionCost, player: playerCost, institutionRefund: 0, playerRefund: 0, institutionLost: 0, playerLost: 0 }, plannedPopulation: evacuation(def) ? Math.min(10000000, 100000 * (def.regionalTier || 1), availablePopulation(s, site, def.id === 'shelter_evacuation')) : 0, movedPopulation: 0, upkeepPaid: 0, uptime: 0, arrears: 0, reason: '' };
  if (def.regionalTier) p.regionalTier = def.regionalTier;
  if (admission) { p.admissionId = admission.id; p.plannedPopulation = Math.min(p.plannedPopulation, admission.remainingPopulation, Math.floor(bank.biomass / admission.feePerPerson)); }
  m.projects.push(p); m.plans[def.actorId].lastKind = def.id; trim(s);
  if (site.discovered || joint) note(s, api, `${name(def.actorId)} commits ${institutionCost} of its own biomass${joint ? ` beside your ${playerCost} local biomass` : ''} to ${def.name} at ${site.name}.${target ? ` Its paid route leads to ${target.name}; residents have not moved yet.` : ''}`);
  return { ...good(), projectId: p.id, institutionCost, playerCost, duration: def.duration };
}
function endProject(s, p, status, reason, api, destroy = false) {
  if (!live(p)) return false;
  const def = institutionProjectTerms(p), bank = s.campaign.factions[p.actorId], site = siteAt(s, p.siteId);
  const remaining = destroy ? 0 : Math.max(0, 1 - p.progress / def.duration);
  p.paid.institutionRefund = p.paid.institution * remaining;
  // Player material is local, and cannot be returned into a lost or foreign body.
  p.paid.playerRefund = site?.owned && !daughterAt(s, site) ? p.paid.player * remaining : 0;
  p.paid.institutionLost = p.paid.institution - p.paid.institutionRefund;
  p.paid.playerLost = p.paid.player - p.paid.playerRefund;
  bank.biomass += p.paid.institutionRefund; bank.spent = Math.max(0, bank.spent - p.paid.institutionRefund); bank.lost += p.paid.institutionLost;
  if (p.paid.playerRefund) { site.biomass += p.paid.playerRefund; s.stats.recovered += p.paid.playerRefund; }
  s.stats.lost += p.paid.playerLost;
  p.status = status; p.endedAt = s.elapsed; p.reason = reason; p.arrears = 0;
  s.institutions.plans[p.actorId].cooldown = 90;
  if (site?.discovered || p.joint) note(s, api, `${def.name} at ${site?.name || p.siteId} ends: ${reason} ${p.paid.institutionRefund.toFixed(1)} unspent biomass returns to its institution; ${p.paid.playerRefund.toFixed(1)} returns locally. People already moved remain at their actual destination.`, 'warning');
  return true;
}
/** A resident council can ask its own existing institution to fund one of its
 * ordinary local assets. This is not player sponsorship or a new treasury. */
export function institutionResidentProjectQuote(s, actorId, kind, siteId, api = {}) {
  const def = definition(kind), site = siteAt(s, siteId);
  let reason = !def || def.actorId !== actorId || evacuation(def) ? 'Choose this civic owner’s ordinary local asset.' : '';
  if (!reason && (!site || site.owner !== actorId || daughterAt(s, site) || site.administration === 'rule' || (s.forces?.occupations || []).some(o => o.siteId === site.id))) reason = 'The council needs its own unoccupied civic home; another mind’s command cannot be assumed.';
  if (!reason && site.owned && !territorialAccess(s,site) && !civicPowersProvisionalAccess(s,actorId,site.id,'local-works')) reason = 'Restore the existing civic access agreement before a council invests beside the host body.';
  reason ||= projectReason(s, def, site, false, api);
  const terms = def ? newProjectTerms(s, def, site) : null;
  if(!reason&&!humanFrontCanSpend(s,actorId,terms.cost))reason='Retain the operating reserve and already promised military or civilian supply before starting another independent asset.';
  return {ok:!reason,reason,message:reason,playerCost:0,institutionCost:terms?.cost||0,cost:0,duration:terms?.duration||0,refugeCapacity:(REFUGE_PLACES[kind]||0)*(terms?.regionalTier||1),...(terms?.regionalTier ? {regionalTier:terms.regionalTier}: {})};
}
export function institutionResidentProject(s, actorId, kind, siteId, api = {}) {
  const q = institutionResidentProjectQuote(s, actorId, kind, siteId, api);
  if (!q.ok) return bad(q.reason);
  return startProject(s, definition(kind), siteAt(s, siteId), false, api);
}

// A read-only description of the same native action gates. In particular,
// quoting never calls state(), reserves a pledge, or starts population transport.
export function institutionsActionQuote(s, action, payload = {}, api = {}) {
  if (!action.startsWith('institution-')) return null;
  const operation = action.slice('institution-'.length);
  const q = { operation, id: null, kind: null, actorId: null, siteId: null, targetId: null, playerCost: 0, institutionCost: 0, cost: 0, totalCost: 0 };
  const result = (reason = '') => ({ ...q, ok: !reason, message: reason, reason });
  if (operation === 'pledge' || operation === 'sponsor') {
    let def = definition(payload.id); const site = siteAt(s, payload.siteId || s.selectedSite);
    // An explicit destination is never replaced with a more convenient neighbor.
    const target = def && evacuation(def) ? (Object.hasOwn(payload, 'targetId') ? siteAt(s, payload.targetId) : evacuationTarget(s, site, api)) : null;
    if (def) def = newProjectTerms(s, def, site, target);
    const playerCost = def ? Math.ceil(def.cost * .4) : 0, institutionCost = def ? def.cost - playerCost : 0;
    Object.assign(q, { id: def?.id || null, kind: def?.id || null, actorId: def?.actorId || null, siteId: site?.id || null, targetId: target?.id || null, playerCost, institutionCost, cost: operation === 'sponsor' ? playerCost : 0, totalCost: def?.cost || 0, ...(def?.regionalTier ? { regionalTier: def.regionalTier } : {}) });
    const reason = projectReason(s, def, site, true, api, target, operation === 'pledge', payload.admissionId || null);
    if (reason) return result(reason);
    const admission = evacuation(def) ? civicPopulationAdmission(s, site, target, api, { admissionId: payload.admissionId || null, nativeSystem: 'institutions' }) : null;
    if (admission) q.admissionId = admission.id;
    if (operation === 'pledge') {
      if (civicPledge(s, def.actorId, 'institution', site.id, def.id)) return result('This named contribution is already earmarked.');
      if ((s.civicCommitments?.pledges || []).some(p => p.status === 'saving' && p.actorId === def.actorId)) return result('This institution is already saving for a named undertaking. Release that pledge first.');
    }
    return result();
  }
  if (operation === 'withdraw') {
    const p = find(projects(s), payload.id);
    if (!p?.joint || !live(p)) return result('Choose a live undertaking that includes your own paid sponsorship.');
    Object.assign(q, { id: p.id, kind: p.kind, actorId: p.actorId, siteId: p.siteId, targetId: p.targetId || null });
    if (!siteAt(s, p.siteId)?.owned || daughterAt(s, siteAt(s, p.siteId))) return result('The original local contribution is no longer under your direction.');
    return result();
  }
  return result('Unknown civic sponsorship instruction.');
}
export function institutionsAction(s, action, payload = {}, api = {}) {
  if (!action.startsWith('institution-')) return null;
  state(s); // Preserve native initialization; the standalone quote never initializes.
  const q = institutionsActionQuote(s, action, payload, api);
  if (!q.ok) return bad(q.message);
  if (q.operation === 'pledge') return reserveCivicPledge(s, q.actorId, 'institution', q.siteId, q.kind, q.institutionCost, { actorId: q.actorId, kind: q.kind, siteId: q.siteId, regionalTier: q.regionalTier || null });
  if (q.operation === 'sponsor') return startProject(s, definition(q.kind), siteAt(s, q.siteId), true, api, siteAt(s, q.targetId), q.admissionId || null);
  const p = find(projects(s), q.id);
  endProject(s, p, 'abandoned', 'The player withdraws its sponsorship and the shared charter ends.', api);
  s.campaign.factions[p.actorId].relation = clamp(s.campaign.factions[p.actorId].relation - 5, -100, 100);
  return good();
}

function urgency(s, site) {
  return (hostileAt(s, 'cities', site.id) ? 10 : 0) + (site.id === 'metropolis' ? Math.min(5, s.campaign.city.arrears / 15) : 0) + (site.owned && site.health < .7 ? 5 : 0);
}
function candidatePlans(s, actorId, api = {}) {
  const places = s.sites.filter(x => supported(s, actorId, x)), bank = s.campaign.factions[actorId];
  const sorted = (kind, score) => places.filter(x => suitable(s, definition(kind), x) && !duplicate(s, kind, x.id)).sort((a, b) => score(b) - score(a) || a.id.localeCompare(b.id)).map(site => ({ def: definition(kind), site, target: null }));
  if (actorId === 'directorate') return [
    ...sorted('orbital_guard', x => (x.act === 5 ? 100 : x.id === 'orbital' ? 50 : 0)),
    ...sorted('protected_refuge', x => (x.id === 'icevault' ? 1000000 : x.id === 'lunar_refuge' ? 2000000 : 0) + x.population),
  ];
  if (actorId === 'cities') return [
    ...places.filter(x => x.id === 'metropolis' && shelterEvacuationNeeded(s)).map(site => ({ def: definition('shelter_evacuation'), site, target: evacuationTarget(s, site, api) })),
    ...places.filter(x => urgency(s, x) > 0 && x.population > 0 && !(x.id === 'metropolis' && ['sheltered', 'evacuating', 'claiming'].includes(s.campaign.city.status))).sort((a, b) => urgency(s, b) - urgency(s, a)).map(site => ({ def: definition('evacuation'), site, target: evacuationTarget(s, site, api) })).filter(x => x.target),
    ...sorted('civic_utilities', x => x.population * (x.owned ? 1.5 : 1)),
  ];
  if (actorId === 'combine') {
    const kinds = bank.relation < 20 || !agreementAccess(s, 'combine') ? ['alternative_factory', 'production_concession'] : ['production_concession', 'alternative_factory'];
    return kinds.flatMap(kind => sorted(kind, x => x.industry * (kind === 'alternative_factory' && !x.owned ? 2 : 1)));
  }
  const kinds = s.institutions.plans.renewal.lastKind === 'ecology_restoration' ? ['independent_habitat', 'ecology_restoration'] : ['ecology_restoration', 'independent_habitat'];
  return kinds.flatMap(kind => sorted(kind, x => kind === 'ecology_restoration' ? x.regen * 100 + (earthMetadata.earthSiteOperationalBaseline?.(s,x.id)?.feedstock ?? find(DEFINITIONS, x.id)?.feedstock ?? 0) - x.feedstock : x.population));
}
// Border reports identify only exposed military-relevant structures, never their
// exact strength, reserves, undiscovered patterns, or concealed reserve organs.
const OBSERVABLE_CAPABILITIES = ['shell', 'nursery'];
const CAPABILITY_REPORT_LIFETIME = 180;
function observe(s) {
  const m = s.institutions;
  for (const b of BLOCS) {
    const bank = s.campaign.factions[b.id], supports = s.sites.filter(x => supported(s, b.id, x));
    const sensorSites = projects(s).filter(p => p.actorId === b.id && p.kind === 'orbital_guard' && assetLive(s, p)).map(p => siteAt(s, p.siteId));
    // Co-located civic industry and known borders provide actual observation.
    // Paid sensors can identify new exposed neighbors; map knowledge alone
    // never provides a view of anatomy through a veil or across remote terrain.
    const observed = [...supports.filter(x => x.owned), ...supports.flatMap(x => x.neighbors.map(id => siteAt(s, id))).filter(x => x && (bank.knownSites.includes(x.id) || sensorSites.some(a => a.neighbors.includes(x.id)) && x.owned && !(x.organs?.veil > 0)))];
    for (const site of new Set(observed.filter(x => (x.act || 1) <= s.campaign.act))) {
      let report = m.observations.find(x => x.actorId === b.id && x.siteId === site.id);
      if (!report) { report = { actorId: b.id, siteId: site.id, seenAt: 0, rooted: false, industry: 0, population: 0, capabilities: [], capabilitySeenAt: null }; m.observations.push(report); }
      Object.assign(report, { seenAt: s.elapsed, rooted: !!site.owned, industry: site.industry, population: site.population });
      if (!(site.organs?.veil > 0)) {
        report.capabilities = site.owned ? OBSERVABLE_CAPABILITIES.filter(id => site.organs?.[id] > 0) : [];
        report.capabilitySeenAt = s.elapsed;
        for (const id of report.capabilities) if (!bank.knownCapabilities.includes(id)) bank.knownCapabilities.push(id);
      }
      if (!bank.knownSites.includes(site.id)) bank.knownSites.push(site.id);
    }
  }
}
function recentCapabilities(s, actorId, siteIds) {
  return new Set(s.institutions.observations.filter(o => o.actorId === actorId && siteIds.includes(o.siteId) && o.capabilitySeenAt !== null && Number.isFinite(o.capabilitySeenAt) && s.elapsed - o.capabilitySeenAt <= CAPABILITY_REPORT_LIFETIME).flatMap(o => o.capabilities || []));
}
function assetLive(s, p) {
  return p.status === 'active' && !rightsReason(s, p.actorId, siteAt(s, p.siteId), p.joint) && (definition(p.kind).defense > 0 || !hostileAt(s, p.actorId, p.siteId)) && p.arrears === 0;
}
/** Exact currently operating output of one paid native asset; no copied supply. */
export function institutionOperatingSupply(s, project) {
  const p=projects(s).find(x=>x===project||x.id===project?.id),d=p&&institutionProjectTerms(p);
  if(!p||!d||siteAt(s,p.siteId)?.ruined||!(siteAt(s,p.siteId)?.health>0)||p.status!=='active'||p.progress<d.duration||!(p.upkeepPaid>0)||!(p.uptime>0)||p.paid?.institution+(p.paid?.player||0)<d.cost||!assetLive(s,p))return 0;
  return Math.max(0,hungerIncorporationInstitutionEffects(s,p,hungerMindsInstitutionEffects(s,p,d)).supply||0);
}
export function institutionsEffects(s, site) {
  const id = typeof site === 'string' ? site : site?.id, result = { supply: 0, defense: 0, regen: 0, industryMultiplier: 1 };
  for (const p of projects(s).filter(p => p.siteId === id && assetLive(s, p))) {
    const d = hungerIncorporationInstitutionEffects(s,p,hungerMindsInstitutionEffects(s, p, definition(p.kind))); result.supply += d.supply; result.defense += d.defense; result.regen += d.regen; result.industryMultiplier += d.industryMultiplier - 1;
  }
  return result;
}
function ecologicalCap(s, site) {
  const original = earthMetadata.earthSiteOperationalBaseline?.(s,site.id)?.feedstock ?? find(DEFINITIONS, site.id)?.feedstock ?? site.feedstock;
  const stripped = s.mobility?.stripped?.[site.id]?.consumed || 0;
  const lostStock = s.mobility?.stripped?.[site.id]?.lostStock || 0;
  const reserved = [...(s.mobility?.jobs || []), ...(s.dominion?.jobs || [])].filter(j => j.siteId === site.id && ['strip', 'consume'].includes(j.kind)).reduce((n, j) => n + Math.max(0, j.stock - j.processed), 0);
  return Math.max(0, original - stripped - lostStock - reserved);
}
export function institutionsTick(s, forecast = {}, dt, api = {}) {
  if (!s.institutions || s.ending || s.campaign.act < 3 || !Number.isFinite(dt) || dt <= 0) return;
  const m = s.institutions;
  for (const p of [...m.projects].filter(live)) {
    const def = institutionProjectTerms(p), site = siteAt(s, p.siteId), bank = s.campaign.factions[p.actorId];
    // Identity change removes local civic staff, not externally owned capital.
    // Keep the actual asset and its bank dormant; repaired industry cannot
    // manufacture an independent constituency or restart its planning.
    if (site && !(site.population > 0)) { if (p.status !== 'building') p.status = 'suspended'; p.reason = 'No independent residents remain to staff this civic asset.'; continue; }
    if (!supported(s, p.actorId, site)) { endProject(s, p, 'abandoned', 'Control or functioning industrial support was lost.', api, true); continue; }
    const rights = rightsReason(s, p.actorId, site, p.joint);
    if (rights) { endProject(s, p, 'abandoned', rights, api); continue; }
    if (p.kind === 'shelter_evacuation' && !shelterEvacuationNeeded(s)) {
      endProject(s, p, 'abandoned', s.campaign.city.status === 'sheltered' ? 'Shelter service is restored. Further departures stop; residents already moved remain at their new homes.' : 'The assembly’s evacuation mandate has ended. Residents already moved remain at their actual destinations.', api); continue;
    }
    if (evacuation(p)) {
      const target = siteAt(s, p.targetId), reason = evacuationReason(s, site, target, api, p.kind === 'shelter_evacuation', { admissionId: p.admissionId || null, nativeSystem: 'institutions', nativeId: p.id });
      // A convoy can finish its paid duration after moving all available people.
      // It must not abandon and refund the completed portion of a full manifest.
      const manifestComplete = p.movedPopulation >= p.plannedPopulation;
      if (reason && site.population > 0 && !manifestComplete) { endProject(s, p, 'abandoned', reason, api); continue; }
    }
    const threatened = hostileAt(s, p.actorId, site.id);
    if (p.status === 'building') {
      if (threatened) { p.reason = 'Local fighting interrupts construction and the civilian route.'; continue; }
      p.reason = '';
      // Civic convoy provisions are already paid by their actual contributors;
      // a failed alien shelter does not also turn off the assembly’s vehicles.
      const localService = p.kind === 'shelter_evacuation' || !site.owned ? 1 : clamp(forecast.siteRates?.[site.id]?.maintenanceFactor ?? site.health ?? 1);
      const freightWork = typeof api.planetaryResponseProjectWork === 'function' ? clamp(api.planetaryResponseProjectWork(s, p)) : 1;
      if (freightWork === 0) p.reason = 'The contracted industrial work lane is serving the named priority project or its actual route is interrupted.';
      const previous = p.progress; p.progress = Math.min(def.duration, p.progress + dt * localService * freightWork);
      if (evacuation(p) && p.progress > previous) {
        const desired = Math.min(site.population, Math.max(0, Math.floor(p.plannedPopulation * p.progress / def.duration) - p.movedPopulation));
        if (desired) { const moved = api.transferPopulation(s, p.siteId, p.targetId, desired, { includeCohorts: p.kind === 'shelter_evacuation', ...(p.admissionId ? { admissionId: p.admissionId, nativeSystem: 'institutions', nativeId: p.id } : {}) }); if (!Number.isSafeInteger(moved) || moved < 0 || moved > desired) throw new Error('Civic evacuation requires an exact located population transfer.'); p.movedPopulation += moved; }
      }
      if (p.progress >= def.duration) {
        p.status = evacuation(p) ? 'completed' : 'active'; p.endedAt = evacuation(p) ? s.elapsed : null;
        m.plans[p.actorId].completed++; m.plans[p.actorId].cooldown = 60;
        if (evacuation(p)) p.reason = `${p.movedPopulation.toLocaleString('en-US')} residents reached ${siteAt(s, p.targetId).name}; everyone else remains at the actual source.`;
        if (site.discovered || p.joint) note(s, api, `${name(p.actorId)} completes ${def.name} at ${site.name}. ${evacuation(p) ? p.reason : `${def.effect} Continuing upkeep is ${def.upkeep} biomass/s from its own bank.`}`);
      }
    } else {
      const required = def.upkeep * dt, paid = Math.min(bank.biomass, required);
      bank.biomass -= paid; bank.spent += paid; p.upkeepPaid += paid;
      const supplied = paid + 1e-8 >= required && (!threatened || def.defense > 0);
      p.status = supplied ? 'active' : 'suspended'; p.arrears = supplied ? 0 : Math.min(3600, p.arrears + dt);
      p.reason = supplied ? '' : threatened ? 'Local fighting suspends civilian asset benefits.' : 'The institution cannot pay continuing upkeep from its actual bank.';
      if (supplied) { p.uptime += dt; if (!site.owned && def.regen) site.feedstock = Math.min(Math.max(site.feedstock, ecologicalCap(s, site)), site.feedstock + def.regen * dt); }
    }
  }
  m.observationClock += dt;
  if (m.observationClock >= 30) { m.observationClock %= 30; observe(s); }
  for (const b of BLOCS) {
    const plan = m.plans[b.id]; plan.cooldown = Math.max(0, plan.cooldown - dt);
    if (plan.cooldown || building(s, b.id) || s.campaign.factions[b.id].project) continue;
    const candidate = candidatePlans(s, b.id, api).find(x => !projectReason(s, x.def, x.site, false, api, x.target));
    if (candidate) startProject(s, candidate.def, candidate.site, false, api, candidate.target);
    else plan.cooldown = 30;
  }
}

/** Bind contests to a live paid identity. An ended project is never retargeted. */
export function institutionsProjectAt(s, siteId, projectId = null) {
  return projects(s).find(p => p.status === 'building' && p.siteId === siteId && (!projectId || p.id === projectId)) || null;
}
export function institutionsDisrupt(s, projectId, api = {}) {
  const p = find(projects(s), projectId);
  return p?.status === 'building' ? endProject(s, p, 'disrupted', 'A supplied operation severed this specific paid commitment.', api, true) : false;
}

/** A decision, never a free unit or strike. forces.js pays and moves real groups. */
export function militaryStrategy(s, actorId, api = {}) {
  if (!s.institutions || !s.campaign.factions[actorId] || s.campaign.act < 3) return null;
  const bank = s.campaign.factions[actorId], supports = s.sites.filter(x => supported(s, actorId, x));
  if (!supports.length) return null;
  const authoredOwner = site => find(DEFINITIONS, site.id)?.owner;
  const score = site => actorId === 'directorate' ? (site.act === 5 ? 1000 : site.id === 'orbital' ? 500 : 0) + institutionsEffects(s, site).defense * 10 + site.population / 10000 : actorId === 'cities' ? site.population / 1000 + urgency(s, site) * 500 : actorId === 'combine' ? site.industry * 10 + (site.id === 'meridian' ? 200 : 0) : site.regen * 100 + site.population / 10000;
  const attacked = supports.filter(x => hostileAt(s, actorId, x.id)).sort((a, b) => score(b) - score(a))[0];
  const hostile = !bank.treaty && bank.relation < -20;
  const pairs = hostile && !attacked ? supports.flatMap(source => source.neighbors.map(id => ({ source, target: siteAt(s, id), report: s.institutions.observations.find(x => x.actorId === actorId && x.siteId === id) }))).filter(({ source, target, report }) => target && target.act !== 5 && source.act !== 5 && bank.knownSites.includes(target.id) && report?.rooted && (actorId === 'combine' || authoredOwner(target) === actorId)) : [];
  // Reports can be old. The decision reads cached evidence, never current target anatomy, health, reserves, or unseen groups.
  const pair = pairs.sort((a, b) => actorId === 'combine' ? b.report.industry - a.report.industry : actorId === 'cities' ? b.report.population - a.report.population : (b.report.population - a.report.population) + (actorId === 'renewal' ? ((find(DEFINITIONS, b.target.id)?.regen || 0) - (find(DEFINITIONS, a.target.id)?.regen || 0)) * 100000 : 0))[0];
  const source = attacked || pair?.source || supports.sort((a, b) => score(b) - score(a))[0];
  const terms = { directorate: [2, 70, .6], cities: [1, 50, .75], combine: [2, 60, .5], renewal: [1, 40, .8] }[actorId];
  const targetId = pair && !attacked ? pair.target.id : source.id;
  // An assault budgets against its named target; a garrison budgets against
  // observed adjacent/co-located anatomy. Historical global discoveries alone
  // do not justify spending at an unrelated front. These remain paid requests.
  const capabilities = recentCapabilities(s, actorId, pair && !attacked ? [targetId] : [source.id, ...source.neighbors]);
  const reinforcement = Number(capabilities.has('shell')) + Number(capabilities.has('nursery'));
  return { sourceId: source.id, targetId, kind: pair && !attacked ? 'secure' : 'defend', formId: 'warden', desiredGroups: terms[0] + reinforcement, support: terms[1] + reinforcement * 20, withdrawAt: terms[2] };

}

export function institutionsView(s, api = {}, forecast = {}) {
  if (!s.institutions) return null;
  const selected = siteAt(s, s.selectedSite);
  const options = INSTITUTION_PROJECTS.map(def => {
    const site = selected?.owner === def.actorId ? selected : s.sites.filter(x => x.owned && !daughterAt(s, x) && suitable(s, def, x)).sort((a, b) => b.biomass - a.biomass)[0];
    const target = evacuation(def) ? evacuationTarget(s, site, api) : null;
    const terms = newProjectTerms(s, def, site, target);
    return { ...terms, siteId: site?.id || null, siteName: site?.name || 'No eligible shared site', targetName: target?.name || null, playerCost: Math.ceil(terms.cost * .4), institutionCost: terms.cost - Math.ceil(terms.cost * .4), pledge:civicPledge(s,def.actorId,'institution',site?.id,def.id),pledgeReason:projectReason(s,def,site,true,api,target,true),disabledReason: projectReason(s, def, site, true, api, target) };
  });
  const city = siteAt(s, 'metropolis'), cityConvoy = projects(s).find(p => p.kind === 'shelter_evacuation' && p.status === 'building');
  const needed = shelterEvacuationNeeded(s), destination = evacuationTarget(s, city, api);
  const cityEvacuation = { needed, pending: !!cityConvoy, status: s.campaign.city.status, remainingPopulation: city.population, availablePopulation: availablePopulation(s, city, true), sourceName: city.name, destinationName: cityConvoy ? siteAt(s, cityConvoy.targetId)?.name : destination?.name || null, projectId: cityConvoy?.id || null, reason: cityConvoy ? cityConvoy.reason : (needed ? projectReason(s, definition('shelter_evacuation'), city, false, api, destination) : ''), restored: s.campaign.city.status === 'sheltered' && s.campaign.city.arrears === 0 && projects(s).some(p => p.kind === 'shelter_evacuation' && p.status === 'abandoned' && p.reason.startsWith('Shelter service is restored.')) };
  return { cityEvacuation, factions: BLOCS.map(b => {
    const bank = s.campaign.factions[b.id], allied = !!agreementAccess(s, b.id), next = candidatePlans(s, b.id, api)[0];
    const nextTerms=next?newProjectTerms(s,next.def,next.site,next.target):null;
    const nextCost=nextTerms?.cost||0,nextFiscal=next?civicProjectAffordability(s,b.id,{cost:nextCost,upkeep:nextTerms.upkeep||0,emergency:evacuation(next.def)},api):null;
    const visible = projects(s).filter(p => p.actorId === b.id && (p.joint || siteAt(s, p.siteId)?.discovered));
    return { ...b, operatingBudget:allied?civicOperatingBudget(s,b.id,api):null, reserve: allied ? bank.biomass : Math.floor(bank.biomass / 50) * 50, reserveEstimate: !allied, strategy: { directorate: 'Fortify inhabited refuges and prepare independent offworld defense.', cities: 'Fund dependable civic services; evacuate endangered residents along real neighboring corridors.', combine: 'Seek exclusive production rights; finance independent alternatives when sponsorship is refused.', renewal: 'Restore living land and support self-governing settlements without manufacturing residents.' }[b.id], priority: next ? `${next.def.name} at ${next.site.discovered ? next.site.name : 'an unobserved supported site'}` : 'Maintain the assets already supported by its territories.', counteroffer: next ? `${next.def.rights} ${nextFiscal?.reason||'It can finance capital and ongoing services from its own production without your consent.'}` : 'Existing rights and ongoing upkeep remain in force.', options: options.filter(o => o.actorId === b.id), projects: visible.map(p => ({ ...structuredClone(p), name: definition(p.kind).name, siteName: siteAt(s, p.siteId).name, targetName: siteAt(s, p.targetId)?.name || null, duration: institutionProjectTerms(p).duration, upkeep: institutionProjectTerms(p).upkeep, refugeCapacity: institutionRefugeCapacity(s,p), rights: definition(p.kind).rights, effect: institutionProjectTerms(p).effect, effective: assetLive(s, p), cancelReason: !p.joint || !live(p) ? 'Only a live shared sponsorship can be withdrawn.' : !siteAt(s, p.siteId).owned || daughterAt(s, siteAt(s, p.siteId)) ? 'The original local contribution is no longer under your direction.' : '' })), observations: s.institutions.observations.filter(o => o.actorId === b.id && siteAt(s, o.siteId)?.discovered).map(o => ({ ...o, siteName: siteAt(s, o.siteId).name, age: Math.max(0, s.elapsed - o.seenAt) })) };
  }) };
}

/** Old worlds retain their existing faction banks and pending generic projects. */
export function restoreInstitutions(raw, s, legacy = false, api = {}, { legacyCapabilities = false } = {}) {
  if (legacy) return createInstitutions();
  const fail = () => { throw new Error('The institutional commitment memory is malformed.'); };
  const shape = (x, keys) => { if (!x || typeof x !== 'object' || Array.isArray(x) || ![Object.prototype, null].includes(Object.getPrototypeOf(x)) || Object.keys(x).length !== keys.length || keys.some(k => !Object.hasOwn(x, k))) fail(); };
  const number = (n, min = 0, max = 1e12) => { if (typeof n !== 'number' || !Number.isFinite(n) || n < min || n > max) fail(); return n; };
  const integer = (n, min = 0, max = 1e12) => { number(n, min, max); if (!Number.isSafeInteger(n)) fail(); return n; };
  const choice = (x, xs) => { if (!xs.includes(x)) fail(); return x; };
  const text = (x, max = 1000) => { if (typeof x !== 'string' || x.length > max) fail(); return x; };
  const siteId = x => { if (!siteAt(s, x)) fail(); return x; };
  const bool = x => { if (typeof x !== 'boolean') fail(); return x; };
  if (raw && [1, 2].includes(raw.version)) {
    if (Object.hasOwn(raw, 'passengerSerial') || Object.hasOwn(raw, 'passengerManifests')) fail();
    raw = { ...raw, passengerSerial: 0, passengerManifests: [] };
  }
  const m = createInstitutions(), actors = BLOCS.map(b => b.id), ids = new Set(), liveKinds = new Set();
  shape(raw, Object.keys(m)); choice(raw.version, legacyCapabilities ? [1] : [2, 3]); Object.assign(m, restoreInstitutionPassengers(raw, s)); m.serial = integer(raw.serial); m.observationClock = number(raw.observationClock, 0, 30);
  shape(raw.plans, actors);
  for (const id of actors) { const p = raw.plans[id]; shape(p, Object.keys(emptyPlan())); m.plans[id] = { cooldown: number(p.cooldown, 0, 90), completed: integer(p.completed), lastKind: choice(p.lastKind, [null, ...INSTITUTION_PROJECTS.filter(d => d.actorId === id).map(d => d.id)]) }; }
  if (!Array.isArray(raw.projects) || raw.projects.length > 2048) fail();
  for (const p of raw.projects) {
    shape(p, ['id', 'actorId', 'kind', 'siteId', 'targetId', 'status', 'joint', 'progress', 'startedAt', 'endedAt', 'paid', 'plannedPopulation', 'movedPopulation', 'upkeepPaid', 'uptime', 'arrears', 'reason', ...(Object.hasOwn(p, 'admissionId') ? ['admissionId'] : []), ...(Object.hasOwn(p, 'regionalTier') ? ['regionalTier'] : [])]);
    text(p.id, 80); if (!/^institution-[1-9]\d*$/.test(p.id) || Number(p.id.slice(12)) > m.serial || ids.has(p.id)) fail(); ids.add(p.id);
    if (Object.hasOwn(p, 'regionalTier')) { integer(p.regionalTier, 1, 512); if (!institutionRegionalTierSupported(s, p)) fail(); }
    const def = institutionProjectTerms(p); if (!def || p.actorId !== def.actorId) fail();
    siteId(p.siteId); if (p.targetId !== null) siteId(p.targetId);
    if (Object.hasOwn(p, 'admissionId')) {
      text(p.admissionId, 100); const a = (s.humanCoalitions?.admissions || []).find(a => a.id === p.admissionId);
      if (!evacuation(p) || !a || a.actorId !== p.actorId || a.sourceId !== p.siteId || a.targetId !== p.targetId || p.plannedPopulation > a.quota || a.nativeId && (a.nativeSystem !== 'institutions' || a.nativeId !== p.id) || p.movedPopulation && (a.nativeId !== p.id || a.moved !== p.movedPopulation)) fail();
    }
    if (p.kind === 'orbital_guard' && !['shield', 'orbital', 'lunar_refuge'].includes(p.siteId) || p.kind === 'shelter_evacuation' && p.siteId !== 'metropolis') fail();
    bool(p.joint); choice(p.status, ['building', 'active', 'suspended', 'completed', 'abandoned', 'disrupted']);
    const progress = number(p.progress, 0, def.duration); number(p.startedAt, 0, s.elapsed); if (progress > s.elapsed - p.startedAt + 1e-6) fail();
    if (p.endedAt !== null) number(p.endedAt, p.startedAt, s.elapsed);
    if (live(p) !== (p.endedAt === null)) fail();
    if (['active', 'suspended', 'completed'].includes(p.status) && progress !== def.duration || p.status === 'building' && progress >= def.duration) fail();
    if (evacuation(p) ? ['active', 'suspended'].includes(p.status) || !p.targetId || !siteAt(s, p.siteId).neighbors.includes(p.targetId) || !siteAt(s, p.targetId).neighbors.includes(p.siteId) || siteAt(s, p.siteId).act === 5 || siteAt(s, p.targetId).act === 5 : p.targetId !== null || p.status === 'completed') fail();
    shape(p.paid, ['institution', 'player', 'institutionRefund', 'playerRefund', 'institutionLost', 'playerLost']);
    const player = p.joint ? Math.ceil(def.cost * .4) : 0;
    if (p.paid.player !== player || p.paid.institution !== def.cost - player) fail();
    for (const side of ['institution', 'player']) {
      number(p.paid[`${side}Refund`], 0, p.paid[side]); number(p.paid[`${side}Lost`], 0, p.paid[side]);
      if (live(p) || p.status === 'completed') { if (p.paid[`${side}Refund`] || p.paid[`${side}Lost`]) fail(); }
      else if (Math.abs(p.paid[`${side}Refund`] + p.paid[`${side}Lost`] - p.paid[side]) > 1e-6 || p.paid[`${side}Refund`] > p.paid[side] * (1 - progress / def.duration) + 1e-6 || p.status === 'disrupted' && p.paid[`${side}Refund`]) fail();
    }
    integer(p.plannedPopulation, 0, Math.min(10000000, 100000 * (p.regionalTier || 1))); integer(p.movedPopulation, 0, p.plannedPopulation);
    if (evacuation(p) ? p.plannedPopulation < 1 || p.movedPopulation > Math.floor(p.plannedPopulation * progress / def.duration) : p.plannedPopulation || p.movedPopulation) fail();
    number(p.upkeepPaid); number(p.uptime, 0, Math.max(0, s.elapsed - p.startedAt - def.duration)); number(p.arrears, 0, 3600); text(p.reason); if (p.upkeepPaid + 1e-6 < p.uptime * def.upkeep) fail();
    if (p.status === 'active' && p.arrears !== 0 || p.status === 'suspended' && p.arrears <= 0 || p.status === 'building' && (p.upkeepPaid || p.uptime || p.arrears)) fail();
    if (live(p) && !evacuation(p)) { const key = `${p.kind}:${p.siteId}`; if (liveKinds.has(key)) fail(); liveKinds.add(key); }
    m.projects.push(structuredClone(p));
  }
  for (const id of actors) { if (m.projects.filter(p => p.actorId === id && p.status === 'building').length > 1) fail(); const committed = m.projects.filter(p => p.actorId === id).reduce((n, p) => n + p.paid.institution - p.paid.institutionRefund + p.upkeepPaid, 0); if (committed > s.campaign.factions[id].spent + 1e-5) fail(); }
  if (m.projects.reduce((n, p) => n + p.paid.player, 0) > s.stats.spent + 1e-5) fail();
  for (const p of m.projects.filter(live)) if (p.kind === 'production_concession' && m.projects.some(q => live(q) && q.kind === 'alternative_factory' && q.siteId === p.siteId)) fail();
  if (!Array.isArray(raw.observations) || raw.observations.length > s.sites.length * 4) fail();
  const reports = new Set();
  for (const o of raw.observations) {
    shape(o, ['actorId', 'siteId', 'seenAt', 'rooted', 'industry', 'population', ...(legacyCapabilities ? [] : ['capabilities', 'capabilitySeenAt'])]);
    choice(o.actorId, actors); siteId(o.siteId); number(o.seenAt, 0, s.elapsed); bool(o.rooted); number(o.industry, 0, 1e6); integer(o.population, 0, 1e10);
    const key = `${o.actorId}:${o.siteId}`;
    if (reports.has(key) || !s.campaign.factions[o.actorId].knownSites.includes(o.siteId)) fail();
    const report = structuredClone(o);
    if (legacyCapabilities) { report.capabilities = []; report.capabilitySeenAt = null; }
    else {
      if (!Array.isArray(o.capabilities) || o.capabilities.length > OBSERVABLE_CAPABILITIES.length || new Set(o.capabilities).size !== o.capabilities.length) fail();
      for (const id of o.capabilities) { choice(id, OBSERVABLE_CAPABILITIES); if (!s.campaign.factions[o.actorId].knownCapabilities.includes(id)) fail(); }
      if (o.capabilitySeenAt === null) { if (o.capabilities.length) fail(); }
      else number(o.capabilitySeenAt, 0, o.seenAt);
    }
    reports.add(key); m.observations.push(report);
  }
  return m;
}
