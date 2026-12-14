import {formatMass} from './physical-scale.js';
import { withdrawFoodCondition, holdFoodCondition, resolveFoodCondition, foodTreatmentWorkFactor, loseFoodCondition, returnFoodCondition, foodSourceIsolated, foodHolderAdmission } from './food-vulnerability.js';
import { compactHungerSwarm, swarmArchivedSite, validateSwarmArchive } from './hunger-swarm-retention.js';
export { compactHungerSwarm } from './hunger-swarm-retention.js';
import * as earth from './earth-setting.js';
import { regionalScaleApplies, regionalOccupationSupport, regionalDestructionQuote, regionalDestructionReason, regionalDestructionSupport, regionalDestructionSnapshotValid, regionalDestructionTerms } from './region-scale.js';
import { distributedBodyOperatingCount } from './distributed-body.js';
import { recordLifeAccountOutcome } from './life-account.js';
import { hungerIncorporationDestructionReason, reconcileHungerIncorporationExternalLoss } from './hunger-incorporation.js';
import { hungerMindsDestructionReason } from './hunger-minds.js';
import { SITES } from './content.js';
import { WORLD_SITES, STAR_SYSTEMS } from './world-content.js';
import { daughterAt, governanceLostSite } from './governance.js';
import { groupEffects, groupsAvailable } from './forces.js';
import { settlementLostSite } from './settlement.js';
import { CAMPAIGN_FRONTIERS } from './campaign-frontiers-content.js';
import { HUNGER_SWARM_TERMS as TERMS, HUNGER_SWARM_TRAITS as TRAITS, HUNGER_SWARM_LIMITS as LIMITS } from './hunger-swarm-content.js';

const EPS = 1e-7;
const at = (s, id) => (s.sites || []).find(t => t.id === (typeof id === 'string' ? id : id?.id));
const definition = id => TRAITS.find(d => d.id === id);
const baseStock = (s,id) => earth.earthSiteOperationalBaseline?.(s,id)?.feedstock ?? ([...SITES, ...WORLD_SITES, ...STAR_SYSTEMS].find(t => t.id === id)?.feedstock || 1);
const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, Number.isFinite(x) ? x : 0));
const no = message => ({ ok: false, message });
const yes = (message = '') => ({ ok: true, message });
const note = (s, api, message) => api.note?.(s, message, 'warning');
const jobs = s => s.hungerSwarm?.jobs || [];
const rows = s => s.hungerSwarm?.territories || [];
const territory = (s, id) => rows(s).find(r => r.siteId === (typeof id === 'string' ? id : id?.id));
const occupation = (s, t) => (s.forces?.occupations || []).find(o => o.siteId === t?.id && o.actorId === 'player');
const traits = (s, id) => (s.hungerSwarm?.traits || []).filter(t => t.siteId === id && t.status === 'installed');
const completed = (s, id) => jobs(s).find(j => j.id === id && j.status === 'complete');
const localOrgans = (s, t, ids) => ids.reduce((n, id) => n + distributedBodyOperatingCount(s, t, id), 0);
const commanded = (s, t) => !!t?.owned && !t.ruined && t.health > 0 && t.owner !== 'sibling' && !daughterAt(s, t);
const neutral = () => ({ maintenance: 0, defense: 0, transport: 0, gatherMultiplier: 1, projectMultiplier: 1, creatureMultiplier: 1 });
const meals = j => ['convert', 'harvest'].includes(j.kind);
const terminal = j => j.status !== 'building';
const isProtected = x => ['building', 'active', 'suspended', 'breached'].includes(x.status);
const activeAttacks = (s, id) => (s.forces?.operations || []).some(o => o.targetId === id && o.actorId !== 'player' && ['moving', 'fighting', 'holding'].includes(o.status));
function newTerritory(id) { return { siteId: id, footholdJobId: null, nurseryJobId: null, status: 'unbuilt', converted: 0, convertedStock: 0, harvestStock: 0, consumedStock: 0, lostStock: 0, yielded: 0, residentsLost: 0, upkeepPaid: 0, serviceSeconds: 0, sustained: 0, reason: '', lostCapital: 0 }; }
function ensureTerritory(s, id) { let r = territory(s, id); if (!r) { r = newTerritory(id); s.hungerSwarm.territories.push(r); } return r; }
export const createHungerSwarm = (s = {}) => ({ version: 1, serial: 0, lastTickAt: s.elapsed || 0, jobs: [], territories: [], traits: [], encounters: [], losses: [] });
export const hungerSwarmWork = s => jobs(s).filter(j => !terminal(j));
export const hungerSwarmAttention = s => hungerSwarmWork(s).reduce((n, j) => n + j.attention, 0);
export const hungerSwarmLandBusy = (s, site) => hungerSwarmWork(s).some(j => j.siteId === (typeof site === 'string' ? site : site?.id));
export const hungerSwarmReservedFeedstock = (s, site) => hungerSwarmWork(s).filter(j => j.siteId === (typeof site === 'string' ? site : site?.id)).reduce((n, j) => n + j.stock - j.processed, 0);
export const hungerSwarmConvertedFraction = (s, site) => territory(s, site)?.converted || 0;
export function hungerSwarmGarrison(s, site) {
  if (regionalScaleApplies(s,site)) return regionalOccupationSupport(s,site);
  const t = at(s, site), required = 3 + Math.min(10, (t?.population || 0) / 500000) + (t?.industry || 0) * .1;
  const defense = groupEffects(s, t).defense;
  const supplied = groupsAvailable(s, 'player', null, t?.id).some(g => ['warden', 'colossus'].includes(g.formId) && g.readiness >= .75 && g.biomass > 0);
  return { required, defense, supplied: supplied && defense + EPS >= required };
}
function authority(s, t, api = {}) {
  if (!t?.discovered || !commanded(s, t)) return 'Establish surviving tissue under your actual command. Another mind’s body and reserve are not yours.';
  if (t.owner && !occupation(s, t)) return 'Win an ordinary supplied occupation before appropriating another society’s ground. Access permission is not conquest.';
  if (occupation(s, t) && !hungerSwarmGarrison(s, t).supplied) return hungerSwarmGarrison(s,t).reason || 'Keep a ready, supplied local garrison strong enough to hold this actual occupation.';
  return api.authorityReason?.(s, t) || '';
}
function politicalReason(s, kind) {
  const p = s.hungerSovereignty; if (!p) return '';
  if (['foothold', 'convert', 'nursery', 'evolve'].includes(kind) && p.strategy !== 'conversion') return 'Choose conversion as your feeding strategy before expanding the living invasion.';
  return '';
}
function otherBusy(s, t, api) {
  return (s.mobility?.jobs || []).some(j => j.siteId === t.id) || (s.dominion?.jobs || []).some(j => j.siteId === t.id) ||
    (s.projects || []).some(j => j.siteId === t.id && ['city', 'delegate', 'reabsorb', 'molt'].includes(j.kind)) ||
    (s.regionalMobility?.jobs || []).some(j => [j.sourceId, j.targetId].includes(t.id)) ||
    (s.strategicOperations?.jobs || []).some(j => [j.sourceId, j.targetId].includes(t.id)) ||
    api.descendantsSiteBusy?.(s, t.id) || api.evolutionBodyBusy?.(s, t.id);
}
/** Exact commitments are retired, never a permanent blanket exemption. */
function protections(s, t) {
  const ids = [];
  for (const a of s.governance?.agreements || []) if (a.status === 'active' && (a.siteIds?.includes(t.id) || t.owner && a.participants?.includes(t.owner)) || a.asset?.siteId === t.id && !a.asset.lost || !a.asset && a.project?.siteId === t.id && ['active', 'breached'].includes(a.status)) ids.push(`agreement:${a.id}`);
  for (const p of s.settlements?.programs || []) if (p.siteId === t.id && isProtected(p)) ids.push(`settlement:${p.id}`);
  for (const d of CAMPAIGN_FRONTIERS.filter(d => d.siteId === t.id)) { const r = s.campaignFrontiers?.records[d.id]; if (r && isProtected(r)) ids.push(`frontier:${d.id}`); }
  for (const a of s.experienceWorld?.assets || []) { const j = (s.experienceWorld.jobs || []).find(j => j.id === a.jobId); if (j?.siteId === t.id && a.status !== 'lost' && j.kind === 'preserve') ids.push(`habitat:${a.id}`); }
  return ids.sort();
}
function physicalReason(s, t, kind) {
  if (t.health < .35) return 'Repair local tissue to at least 35% health.';
  if (kind !== 'breach' && !localOrgans(s, t, ['feeder', 'reef'])) return 'Grow an actual local feeder or reef first. Packed anatomy cannot digest the ground.';
  if (kind !== 'breach' && !localOrgans(s, t, ['cortex', 'deepcortex', 'relay'])) return 'Keep installed local nerve tissue to coordinate the invasion.';
  if (['nursery', 'evolve'].includes(kind) && !localOrgans(s, t, ['nursery', 'mobile_nursery', 'void_nursery'])) return 'Build an ordinary local brood nursery first; this work does not grant free organs.';
  if (kind === 'assimilate') { const scale=regionalDestructionReason(s,t); if(scale)return scale; }
  if (['assimilate', 'breach'].includes(kind) && !hungerSwarmGarrison(s, t).supplied) return hungerSwarmGarrison(s,t).reason || 'Destruction of a community requires actual ready, supplied military bodies on this ground.';
  return '';
}
export function hungerSwarmQuote(s, kind, site, traitId = null) {
  const d = Object.hasOwn(TERMS, kind) && TERMS[kind], t = at(s, site); if (!d || !t) return null;
  const q=kind==='assimilate'?regionalDestructionQuote(s,t,d):d;
  return { cost: q.cost, duration: q.duration, energy: d.energy, attention: d.attention,...(q.regionalScale?{regionalScale:q.regionalScale}:{}), stock: meals({ kind }) ? Math.min(d.maximum, Math.max(0, t.feedstock), kind === 'convert' ? Math.max(0, baseStock(s,t.id) - (territory(s, t)?.convertedStock || 0)) : Infinity) : 0, yield: d.yield || 0, traitId };
}
/** Bounded read-only offers for an already known local preparation checklist.
 * Keep the same quotes and gates as the native controls, without projecting
 * every territory, trait and historical job for each named site. */
export function hungerSwarmPreparationOffers(s, siteId, api = {}) {
  const t = at(s, siteId);
  if (!s.hungerSwarm || !t?.discovered || !commanded(s, t)) return [];
  return ['foothold', 'assimilate'].map(kind => ({ kind, ...hungerSwarmQuote(s, kind, t), disabledReason: startReason(s, kind, t, null, api) }));
}
/** Read-only downstream warning, deliberately excluded from the strict native work quote/save. */
export function hungerSwarmNurseryForecast(s,kind,site){
 const t=at(s,site);if(!t||!['convert','harvest'].includes(kind))return '';
 const q=hungerSwarmQuote(s,kind,t),stock=q.stock,converted=territory(s,t)?.convertedStock||0;
 return `Connected nursery requires 300 kg actually converted here; ${formatMass(converted)} is recorded. ${kind==='convert'?`This finite batch can bring the total to at most ${formatMass(converted+stock)}${converted+stock<300?'; it cannot meet that nursery threshold by itself':''}.`:`Harvest does not add converted ground and removes ${formatMass(stock)} from the finite source that conversion could use.`} Ordinary feeding also competes for remaining stock. Imported usable food is not automatically unprocessed feedstock.`;
}
function commonReason(s, kind, t, api = {}) {
  const coexistence=api.coexistenceGuard?.(s,`life-hunger-swarm-${kind}`,{siteId:t?.id});if(coexistence)return coexistence;
  const a = authority(s, t, api); if (a) return a;
  if (['convert', 'harvest', 'assimilate'].includes(kind)) {
    const inhabited = (api.hungerMindsDestructionReason || hungerMindsDestructionReason)(s, t) || (api.hungerIncorporationDestructionReason || hungerIncorporationDestructionReason)(s, t);
    if (inhabited) return inhabited;
  }
  return api.hungerMarineFeedingReason?.(s,t,kind) || politicalReason(s, kind) || api.hungerSovereigntyReason?.(s, `life-hunger-swarm-${kind}`, { siteId: t.id }, api) || physicalReason(s, t, kind) || api.hungerResponseActionReason?.(s, { kind, siteId: t.id }) || '';
}
function startReason(s, kind, t, traitId, api = {}) {
  if (s.ending || s.event || s.lifeStory?.pending) return 'Resolve the current moment before committing this work.';
  if (!Object.hasOwn(TERMS, kind)) return 'Choose an authored invasive commitment.';
  const base = commonReason(s, kind, t, api); if (base) return base;
  if (jobs(s).length >= LIMITS.jobs) return 'The invasion record is occupied by live or explicitly referenced commitments.';
  if (hungerSwarmLandBusy(s, t) || otherBusy(s, t, api)) return 'Finish or cancel the existing local land, body or government work first.';
  const r = territory(s, t), installed = r?.footholdJobId && completed(s, r.footholdJobId) && r.status !== 'lost';
  if (kind === 'foothold' && installed) return 'This living foothold is already built.';
  if (!['foothold', 'breach', 'harvest'].includes(kind) && !installed) return 'Pay for and finish a digestive foothold here first.';
  if (['convert', 'harvest', 'assimilate', 'foothold'].includes(kind) && protections(s, t).length) return 'Break the named local protections through paid work first, or preserve this community and ground.';
  if (kind === 'breach' && !protections(s, t).length) return 'No current local protection needs breaking.';
  if(meals({kind})&&!foodHolderAdmission(s,`swarm:life-hunger-swarm-${(s.hungerSwarm?.serial||0)+1}`))return 'Resolve an existing held-food batch before reserving more food.';
  if(meals({kind})&&foodSourceIsolated(s,`site:${t.id}:ecology`))return 'This food source is isolated. Reopen it before reserving another meal.';
  if (meals({ kind }) && t.feedstock <= EPS) return 'No unreserved finite feedstock remains here. Import material or find another feeding ground.';
  if (kind === 'convert' && r.converted >= 1 - EPS) return 'This represented footprint is already fully converted. Harvest existing material or spread to another actual place.';
  if (kind === 'nursery' && r.nurseryJobId) return 'This connected brood nursery is already built.';
  if (kind === 'nursery' && r.convertedStock < 300) return 'Actually convert at least 300 local feedstock before connecting this brood nursery.';
  if (kind === 'assimilate' && !(t.population > 0 || t.industry > 0)) return 'No living community or productive civic industry remains here to destroy.';
  if (kind === 'evolve') {
    const d = definition(traitId); if (!d) return 'Choose a known fictional trait.';
    if (!r.nurseryJobId) return 'Finish the connected brood nursery before incubating a pattern.';
    if (traits(s, t.id).length >= LIMITS.traitsPerSite) return 'Both local pattern slots are occupied. Pay to shed one first.';
    if (traits(s, t.id).some(x => x.traitId === traitId)) return 'This body already carries that pattern.';
    if (d.encounter==='unified' ? !(s.lifeAccount?.receipts||[]).some(e=>e.sourceSystem==='unification'&&e.siteId===t.id&&e.outcome==='unified-living'&&e.people>=d.threshold) : !s.hungerSwarm.encounters.some(e => e.kind === d.encounter && e.amount >= d.threshold)) return `Earn ${d.threshold} actual ${d.encounter} encounter evidence through consumption before incubating this pattern.`;
  }
  if (kind === 'retire' && !traits(s, t.id).some(x => x.traitId === traitId)) return 'Choose one of this body’s installed patterns to shed.';
  const q = hungerSwarmQuote(s, kind, t, traitId);
  return t.biomass + EPS < q.cost ? `Keep ${q.cost} biomass in this exact local reserve.` : api.projectReason?.(s, q.cost, t, q.attention) ||
    (!api.allowAttentionOverextension?.(s) && api.attention && api.usedAttention && api.usedAttention(s) + q.attention > api.attention(s) ? 'Free the shared attention required for this work.' : '');
}
export function hungerSwarmWorkReason(s, j, api = {}) {
  if ((s.feedingFronts?.plans || []).some(p => p.nativeJobId === j.id && p.paused && !['completed', 'cancelled', 'lost', 'discarded'].includes(p.status))) return 'The feeding front is paused; its reserved finite source remains untouched.';
  if (terminal(j)) return 'This work has already concluded.';
  const t = at(s, j.siteId);
  if ((t?.owner || null) !== j.ownerAtStart || (occupation(s, t)?.establishedAt ?? null) !== j.occupationAt) return 'The actual territorial authority changed after this commitment was funded.';
  const reason = commonReason(s, j.kind, t, api) || (j.kind==='assimilate'?regionalDestructionReason(s,t,j):''); if (reason) return reason;
  if (['convert', 'harvest', 'assimilate', 'foothold'].includes(j.kind) && protections(s, t).length) return 'A new local protection interrupts this irreversible commitment. Cancel it before breaking that promise.';
  if (j.kind === 'breach' && protections(s, t).some(id => !j.protectionIds.includes(id))) return 'A new local protection appeared after this order. Cancel and review all changed commitments explicitly.';
  if (j.kind === 'assimilate' && t.population > j.populationAtStart) return 'New residents arrived after the destructive order. Cancel and review the changed community explicitly.';
  if (['nursery', 'evolve'].includes(j.kind) && territory(s, t)?.status === 'lost') return 'The supporting paid foothold was lost.';
  return '';
}
export const hungerSwarmProjectReason = hungerSwarmWorkReason;
function encounterKind(t) { return t.act === 5 ? 'stellar' : ['marsh', 'reservoir', 'coast', 'floodplain', 'archipelago', 'saltfront'].includes(t.id) ? 'wet' : ['forest', 'granary', 'southern'].includes(t.id) ? 'canopy' : 'mineral'; }
function addEncounter(s, kind, amount, j) {
  let row = s.hungerSwarm.encounters.find(e => e.kind === kind && e.siteId === j.siteId);
  if (!row) { row = { kind, siteId: j.siteId, amount: 0, firstAt: s.elapsed, lastAt: s.elapsed, jobIds: [], ...(s.hungerSwarm.version===2?{archivedAmount:0,thresholdAt:null}:{}) }; s.hungerSwarm.encounters.push(row); }
  row.amount += amount;if(s.hungerSwarm.version===2&&row.thresholdAt===null&&row.amount>=(kind==='civic'?1:120))row.thresholdAt=s.elapsed; row.lastAt = s.elapsed; if (!row.jobIds.includes(j.id)) row.jobIds.push(j.id);
}
function breakProtections(s, t, j, api) {
  const reason = `The invasion deliberately broke its protection at ${t.name}. Paid infrastructure and the promise are lost.`;
  const captured = new Set(j.protectionIds);
  for (const a of s.governance?.agreements || []) if (captured.has(`agreement:${a.id}`) && a.status === 'active') {
    a.status = 'breached'; a.breach = reason; a.history.push({ time: s.elapsed, text: reason }); a.history = a.history.slice(-30);
    for (const id of a.participants || []) if (s.campaign?.factions?.[id]) { s.campaign.factions[id].relation = Math.max(-100, s.campaign.factions[id].relation - 30); if (a.kind === 'access') s.campaign.factions[id].treaty = false; }
    if (a.kind === 'water-service' && s.actors?.cities) s.actors.cities.pact = false;
  }
  governanceLostSite(s, t.id, api);
  if ((s.settlements?.programs || []).some(p => captured.has(`settlement:${p.id}`))) settlementLostSite(s, t, api);
  for (const d of CAMPAIGN_FRONTIERS.filter(d => d.siteId === t.id && captured.has(`frontier:${d.id}`))) {
    const r = s.campaignFrontiers.records[d.id]; if (!isProtected(r)) continue;
    const linked = s.campaignFrontiers.jobs.filter(x => [r.jobId, r.developmentJobId].includes(x.id));
    r.lostCapital = linked.reduce((n, x) => n + x.cost - x.refund, 0); s.stats.lost += r.lostCapital;
    for (const x of linked.filter(x => x.status === 'building')) { x.status = 'lost'; x.endedAt = s.elapsed; x.reason = reason; }
    r.status = 'lost'; r.reason = reason; if (!r.reaction) { r.reaction = 'scar'; r.reactionAt = s.elapsed; }
  }
  for (const a of s.experienceWorld?.assets || []) if (captured.has(`habitat:${a.id}`) && a.status !== 'lost') {
    a.status = 'lost'; a.reason = reason; const p = s.experienceWorld.jobs.find(x => x.id === a.jobId); s.stats.lost += p.cost - p.actorPaid;
  }
  note(s, api, reason);
}
function destroyCommunity(s, t, j, api) {
  const scale=regionalDestructionReason(s,t,j); if(scale)return no(scale);
  const population = t.population || 0, industry = t.industry || 0;
  const cohorts = (s.settlements?.cohorts || []).filter(c => c.location === 'site' && c.siteId === t.id);
  for (const c of cohorts) c.location = 'lost';
  s.hungerSwarm.losses.push({ jobId: j.id, siteId: t.id, population, industry, cohortIds: cohorts.map(c => c.id), time: s.elapsed });
  territory(s, t).residentsLost += population;
  t.population = 0; t.industry = 0;
  if (t.id === 'metropolis' && s.campaign?.city) s.campaign.city.population = 0;
  if (population > 0) {
    addEncounter(s, 'civic', population, j);
    const ref = { sourceSystem: 'swarm', sourceId: j.id, eventId: 'destruction' };
    const recorded = (api.recordLifeAccountOutcome || recordLifeAccountOutcome)(s, { ...ref, at: s.elapsed, siteId: t.id, domainId: null, outcome: 'destroyed', people: population, coercive: true, legacyLossRef: `swarm:${j.id}` });
    if (!recorded?.ok) return recorded || no('The destructive outcome could not be recorded.');
    const reconciled = (api.reconcileHungerIncorporationExternalLoss || reconcileHungerIncorporationExternalLoss)(s, ref, null, api);
    if (!reconciled?.ok) return reconciled || no('The actual civilian loss could not be reconciled.');
  }
  const former = occupation(s, t)?.previousOwner || t.owner;
  if (s.campaign?.factions?.[former]) s.campaign.factions[former].relation = -100;
  note(s, api, `${t.name}: ${population.toLocaleString('en-US')} remaining residents and ${industry} civic industry were destroyed by the explicit order. Their loss is recorded; no bonus biomass or free bodies were created.`);
  return yes();
}
function finish(s, j, api, detached = false) {
  // Complete source census, legacy loss owner, account and cohort components
  // on a detached state. A rejected receipt cannot destroy people or capital.
  if (j.kind === 'assimilate' && !detached) {
    const c = structuredClone(s), cj = jobs(c).find(x => x.id === j.id), messages = [];
    const result = finish(c, cj, { ...api, note: (_s, ...args) => messages.push(args) }, true);
    if (!result.ok) return result;
    Object.assign(at(s, j.siteId), at(c, j.siteId)); Object.assign(j, cj);
    Object.assign(territory(s, j.siteId), territory(c, j.siteId));
    s.hungerSwarm.losses = c.hungerSwarm.losses; s.hungerSwarm.encounters = c.hungerSwarm.encounters;
    Object.assign(s.stats, c.stats);
    if (j.siteId === 'metropolis' && s.campaign?.city) s.campaign.city.population = c.campaign.city.population;
    const former = occupation(s, at(s, j.siteId))?.previousOwner || at(s, j.siteId).owner;
    if (s.campaign?.factions?.[former]) s.campaign.factions[former].relation = c.campaign.factions[former].relation;
    for (const cohort of s.settlements?.cohorts || []) if (cohort.location === 'site' && cohort.siteId === j.siteId) cohort.location = 'lost';
    s.lifeAccount = c.lifeAccount; if (c.hungerIncorporation) s.hungerIncorporation = c.hungerIncorporation;
    for (const args of messages) api.note?.(s, ...args);
    return yes();
  }
  const t = at(s, j.siteId), r = territory(s, t);
  j.status = 'complete'; j.endedAt = s.elapsed; j.progress = j.duration; j.reason = '';
  if (j.kind === 'foothold') { r.footholdJobId = j.id; r.nurseryJobId = null; r.status = 'suspended'; r.reason = 'The newly built foothold awaits its first full upkeep allocation.'; }
  if (j.kind === 'nursery') { r.nurseryJobId = j.id; r.status = 'suspended'; r.reason = 'The connected nursery awaits its first full upkeep allocation.'; }
  if (j.kind === 'breach') breakProtections(s, t, j, api);
  if (j.kind === 'assimilate') { const result = destroyCommunity(s, t, j, api); if (!result.ok) return result; }
  if (j.kind === 'evolve') s.hungerSwarm.traits.push({ jobId: j.id, siteId: j.siteId, traitId: j.traitId, status: 'installed', capital: j.cost, installedAt: s.elapsed, retiredAt: null });
  if (j.kind === 'retire') { const tr = traits(s, t.id).find(x => x.traitId === j.traitId); if (tr) { tr.status = 'shed'; tr.retiredAt = s.elapsed; s.stats.lost += tr.capital; } }
  if (['breach', 'assimilate', 'retire'].includes(j.kind)) s.stats.lost += j.cost;
  note(s, api, `${TERMS[j.kind].name} completed at ${t.name}${meals(j) ? `: ${j.processed.toFixed(1)} finite ground yielded ${j.yielded.toFixed(1)} local biomass` : ''}.`);
  return yes();
}
export function hungerSwarmAction(s, action, p = {}, api = {}) {
  if (typeof action !== 'string' || !action.startsWith('life-hunger-swarm-')) return null;
  if (!s.hungerSwarm) return no('The invasive-life record is unavailable.');
  const kind = action.slice('life-hunger-swarm-'.length);
  if(!s.ending&&!s.event)compactHungerSwarm(s,true);
  if (kind === 'grow') {
    if (s.ending || s.event) return no('Resolve the current moment first.');
    const t = at(s, p.siteId || s.selectedSite), r = territory(s, t), reason = authority(s, t, api);
    if (reason) return no(reason); if (!r?.nurseryJobId || r.status !== 'active') return no('Maintain the paid connected nursery before growing another body.');
    if (!['scout', 'warden', 'gatherer', 'colossus'].includes(p.id)) return no('Choose an existing physical brood form.');
    return api.command?.(s, 'creature', { id: p.id, siteId: t.id }) || no('The ordinary creature-growth command is unavailable.');
  }
  if (kind === 'reintegrate') {
    if (p.confirm !== true) return no('Confirm the supplied armed reintegration explicitly. Her independent identity remains in history.');
    return api.command?.(s, 'daughter-plan', { kind: 'coerce', daughterId: p.daughterId, siteId: p.siteId, sourceId: p.sourceId, groupIds: p.groupIds || [] }) || no('The ordinary supplied reintegration command is unavailable.');
  }
  if (kind === 'discard') {
    if (s.ending || s.event) return no('Resolve the current moment first.');
    if (p.confirm !== true) return no('Confirm destruction of unprocessed reserved ground with no food credit or refund.');
    const j = jobs(s).find(j => j.id === p.id && !terminal(j) && meals(j));
    if (!j) return no('Choose unfinished finite ecological processing.');
    const t = at(s, j.siteId), reason = authority(s, t, api); if (reason) return no(reason);
    if ((t.owner || null) !== j.ownerAtStart || (occupation(s, t)?.establishedAt ?? null) !== j.occupationAt) return no('The original source authority changed.');
    loseFoodCondition(s, `swarm:${j.id}`, j.stock-j.processed, j.stock-j.processed); j.lostStock = j.stock - j.processed; territory(s, t).lostStock += j.lostStock; s.stats.lost += j.cost + j.lostStock;
    j.status = 'discarded'; j.endedAt = s.elapsed; j.reason = 'Unprocessed reserved ground destroyed. No biomass credited; previous consumption remains irreversible.';
    return yes(j.reason);
  }
  if (kind === 'cancel') {
    if (s.ending || s.event) return no('Resolve the current moment first.');
    const j = jobs(s).find(j => j.id === p.id && !terminal(j)); if (!j) return no('Choose unfinished invasive work.');
    const t = at(s, j.siteId), reason = authority(s, t, api); if (reason) return no(reason);
    if ((t.owner || null) !== j.ownerAtStart || (occupation(s, t)?.establishedAt ?? null) !== j.occupationAt) return no('The original authority changed; the old commitment cannot refund a new owner.');
    j.refund = j.cost * (1 - j.progress / j.duration); t.biomass += j.refund; s.stats.recovered += j.refund; s.stats.lost += j.cost - j.refund;
    returnFoodCondition(s, `swarm:${j.id}`, `site:${t.id}:ecology`, j.stock-j.processed, j.stock-j.processed); t.feedstock += j.stock - j.processed; j.status = 'cancelled'; j.endedAt = s.elapsed; j.reason = 'Only unused cost and unprocessed reserved ground return locally. Actual consumption and losses remain.';
    return yes(j.reason);
  }
  const t = at(s, p.siteId || s.selectedSite), traitId = ['evolve', 'retire'].includes(kind) ? p.traitId || null : null, reason = startReason(s, kind, t, traitId, api); if (reason) return no(reason);
  if (['breach', 'assimilate'].includes(kind) && p.confirm !== true) return no('Explicitly confirm this irreversible local destruction. Protected infrastructure or actual residents will be lost.');
  const q = hungerSwarmQuote(s, kind, t, traitId), m = s.hungerSwarm;
  const j = { id: `life-hunger-swarm-${m.serial + 1}`, kind, siteId: t.id, ...q, progress: 0, processed: 0, yielded: 0, refund: 0, lostStock: 0, status: 'building', startedAt: s.elapsed, endedAt: null, ownerAtStart: t.owner || null, occupationAt: occupation(s, t)?.establishedAt ?? null, populationAtStart: t.population || 0, protectionIds: kind === 'breach' ? protections(s, t) : [], reason: '' };
  t.biomass -= j.cost; s.stats.spent += j.cost; holdFoodCondition(s, `swarm:${j.id}`, withdrawFoodCondition(s, `site:${t.id}:ecology`, j.stock, t.feedstock)); t.feedstock -= j.stock; m.serial++; m.jobs.push(j); ensureTerritory(s, t.id);
  note(s, api, `${TERMS[kind].name}: ${formatMass(j.cost)} paid at ${t.name}${j.stock ? `; ${formatMass(j.stock)} actual feedstock reserved once` : ''}.`);
  return yes();
}

function infrastructureReason(s, t, r) {
  if (!r?.footholdJobId || r.status === 'lost' || !completed(s, r.footholdJobId)) return 'No surviving paid digestive foothold remains here.';
  const founding = completed(s, r.footholdJobId);
  if ((t?.owner || null) !== founding.ownerAtStart || (occupation(s, t)?.establishedAt ?? null) !== founding.occupationAt) return 'The original territorial authority of this paid foothold changed.';
  return authority(s, t) || physicalReason(s, t, 'foothold') || (r.nurseryJobId && !localOrgans(s, t, ['nursery', 'mobile_nursery', 'void_nursery']) ? 'The actual ordinary brood nursery is no longer installed here.' : '');
}
export function hungerSwarmBiomassDemand(s, site) {
  const t = at(s, site), r = territory(s, site); if (!t || infrastructureReason(s, t, r)) return 0;
  return .025 + (r.nurseryJobId ? .05 : 0) + traits(s, t.id).reduce((n, tr) => n + definition(tr.traitId).upkeep, 0);
}
/** All output modifies existing local organs. There is no second population,
 * vessel, army, energy bank, or automatic renewable-biomass source. */
export function hungerSwarmEffects(s, site) {
  const t = at(s, site), r = territory(s, site), result = neutral(); if (!t || !commanded(s, t) || !r?.footholdJobId || r.status === 'lost') return result;
  result.maintenance = 1 + (r.nurseryJobId ? 2 : 0);
  const active = r.status === 'active' && !infrastructureReason(s, t, r);
  if (active) { result.defense += r.converted * 8; result.transport += r.converted * 3; if (r.nurseryJobId) result.creatureMultiplier = 1.25; }
  for (const tr of traits(s, t.id)) {
    const d = definition(tr.traitId); result.maintenance += d.maintenance;
    for (const [key, value] of Object.entries(d.effects)) {
      // Paid tissue retains its drawbacks when its coordinated service stops.
      if (!active && (key.endsWith('Multiplier') ? value >= 1 : value >= 0)) continue;
      if (key.endsWith('Multiplier')) result[key] *= value; else result[key] += value;
    }
  }
  return result;
}
export function hungerSwarmLostSite(s, site, api = {}) {
  const t = at(s, site), r = territory(s, site); if (!r) return;
  let changed = false;
  for (const j of hungerSwarmWork(s).filter(j => j.siteId === r.siteId)) {
    changed = true; j.status = 'lost'; j.endedAt = s.elapsed; j.reason = 'The original body or territorial command was lost. Reserved matter cannot refund another owner.';
    loseFoodCondition(s, `swarm:${j.id}`, j.stock-j.processed, j.stock-j.processed); j.lostStock = j.stock - j.processed; r.lostStock += j.lostStock; s.stats.lost += j.cost + j.lostStock;
  }
  if (r.status !== 'lost' && r.footholdJobId) {
    changed = true; const capital = [r.footholdJobId, r.nurseryJobId].filter(Boolean).reduce((n, id) => n + (completed(s, id)?.cost || 0), 0);
    r.lostCapital += capital; s.stats.lost += capital; r.status = 'lost'; r.reason = 'The living invasion tissue lost its original local body.'; r.sustained = 0;
  }
  for (const tr of traits(s, r.siteId)) { changed = true; tr.status = 'lost'; tr.retiredAt = s.elapsed; r.lostCapital += tr.capital; s.stats.lost += tr.capital; }
  if (t && changed) note(s, api, `Paid invasion work at ${t.name} was lost. Earlier consumption and its provenance remain in history.`);
}
export function hungerSwarmTick(s, f = {}, dt = 0, api = {}) {
  const m = s.hungerSwarm; if (!m || s.ending || !Number.isFinite(dt) || dt <= 0) return;
  dt = Math.min(dt, Math.max(0, s.elapsed - m.lastTickAt)); if (!dt) return; m.lastTickAt = s.elapsed;
  compactHungerSwarm(s);
  const opening = new Map(rows(s).map(r => [r.siteId, { cost: hungerSwarmBiomassDemand(s, r.siteId), nursery: r.nurseryJobId, traits: traits(s, r.siteId).length }]));
  for (const r of rows(s)) if (r.footholdJobId && r.status !== 'lost') {
    const t = at(s, r.siteId), founding = completed(s, r.footholdJobId);
    if (!commanded(s, t) || (t?.owner || null) !== founding.ownerAtStart || (occupation(s, t)?.establishedAt ?? null) !== founding.occupationAt) hungerSwarmLostSite(s, r.siteId, api);
  }
  for (const j of hungerSwarmWork(s)) {
    const t = at(s, j.siteId);
    if (!commanded(s, t) || (t.owner || null) !== j.ownerAtStart || (occupation(s, t)?.establishedAt ?? null) !== j.occupationAt) { hungerSwarmLostSite(s, j.siteId, api); continue; }
    const reason = hungerSwarmWorkReason(s, j, api), allocated = f.hungerSwarmRates?.[j.id], rate = clamp(allocated?.rate);
    j.reason = reason || allocated?.reason || (!rate ? 'Waiting for allocated local energy and shared attention.' : '');
    if (reason || rate <= 0) continue;
    const previousProgress = j.progress;
    j.progress = Math.min(j.duration, j.progress + Math.min(dt, Math.max(0, s.elapsed - j.startedAt - j.progress)) * rate * (meals(j)?foodTreatmentWorkFactor(s,`site:${t.id}`):1));
    if (meals(j)) {
      // Divide the bounded progress first: multiplying a decimal stock by the
      // duration and dividing back can exceed its finite reservation by an ULP.
      const processed = Math.min(j.stock, j.stock * (j.progress / j.duration)), amount = processed - j.processed, r = territory(s, t);
      if (amount > 0) {
        const food=resolveFoodCondition(s,{holderKey:`swarm:${j.id}`,rawKg:amount,massBefore:j.stock-j.processed,baseUsableKg:amount*j.yield,digestorId:`site:${t.id}`,siteId:t.id},api.foodVulnerabilityApi||api),output=food.usableKg;if(food.wasteExtraKg)j.rejectedWasteKg=(j.rejectedWasteKg||0)+food.wasteExtraKg;
        // The callback records provenance before the same exact local credit.
        api.recordHarvestOutput?.(s, t, output);
        t.biomass += output; s.stats.gathered += output; s.totalGathered += output;
        j.processed = processed; j.yielded = processed * j.yield-(j.rejectedWasteKg||0); r.consumedStock += amount; r.yielded += output;
        if (j.kind === 'convert') { r.convertedStock += amount; r.converted = clamp(r.convertedStock / baseStock(s,t.id)); }
        else r.harvestStock += amount;
        addEncounter(s, encounterKind(t), amount, j);
      }
    }
    if (j.progress + EPS >= j.duration) {
      const result = finish(s, j, api);
      if (!result.ok) { j.progress = previousProgress; j.reason = result.message || 'The destructive outcome could not be recorded.'; }
    }
  }
  for (const r of rows(s)) {
    if (!r.footholdJobId || r.status === 'lost') continue;
    const t = at(s, r.siteId), before = opening.get(r.siteId), rates = f.siteRates?.[r.siteId], demand = hungerSwarmBiomassDemand(s, t);
    const paidRate = Math.min(before?.cost || 0, Math.max(0, Number.isFinite(rates?.hungerSwarmUpkeep) ? rates.hungerSwarmUpkeep : 0));
    r.upkeepPaid += paidRate * dt;
    const changed = !before?.cost || before.nursery !== r.nurseryJobId || before.traits !== traits(s, r.siteId).length;
    r.reason = infrastructureReason(s, t, r) || (changed ? 'New invasion tissue awaits its first full upkeep allocation.' : '') || (paidRate + EPS < demand ? 'The local living terrain and traits need their full biomass upkeep.' : '') || ((rates?.maintenanceFactor || 0) < .999 ? 'Restore the actual body’s local maintenance power.' : '');
    if (r.reason) { r.status = 'suspended'; r.sustained = 0; }
    else { r.status = 'active'; r.serviceSeconds += dt; r.sustained = activeAttacks(s, r.siteId) ? 0 : Math.min(LIMITS.proofSeconds, r.sustained + dt); }
  }
}
export function hungerSwarmQualification(s, f = {}) {
  const converted = rows(s).filter(r => r.convertedStock + EPS >= LIMITS.localConvertedStock && r.status === 'active' && !infrastructureReason(s, at(s, r.siteId), r));
  const maintained = converted.filter(r => r.sustained >= LIMITS.proofSeconds && (f.siteRates?.[r.siteId]?.maintenanceFactor ?? 0) >= .999 && (f.siteRates?.[r.siteId]?.hungerSwarmUpkeep || 0) + EPS >= hungerSwarmBiomassDemand(s, r.siteId));
  const nurseries = maintained.filter(r => r.nurseryJobId);
  const conquered = maintained.filter(r => occupation(s, at(s, r.siteId)) || (s.daughterPlans?.records || []).some(j => j.kind === 'coerce' && j.status === 'completed' && j.siteId === r.siteId));
  const totalConverted = rows(s).reduce((n, r) => n + r.convertedStock, 0), totalYielded = rows(s).reduce((n, r) => n + r.yielded, 0);
  const encounterKinds = [...new Set((s.hungerSwarm?.encounters || []).filter(e => e.amount >= (e.kind === 'civic' ? 1 : 120)).map(e => e.kind))];
  const incorporated = (s.hungerSwarm?.traits || []).filter(tr => tr.status === 'installed' && maintained.some(r => r.siteId === tr.siteId));
  const proof = [
    { id: 'ground', met: totalConverted >= LIMITS.convertedStock, current: totalConverted, needed: LIMITS.convertedStock, label: 'Actual finite ground converted' },
    { id: 'territory', met: maintained.length >= LIMITS.convertedSites, current: maintained.length, needed: LIMITS.convertedSites, label: 'Converted sites maintained for 120 seconds' },
    { id: 'brood', met: nurseries.length >= 2, current: nurseries.length, needed: 2, label: 'Paid connected nurseries on maintained territory' },
    { id: 'conquest', met: conquered.length >= 1, current: conquered.length, needed: 1, label: 'Actual conquered or forcibly reintegrated holding maintained' },
    { id: 'encounters', met: encounterKinds.length >= 2, current: encounterKinds.length, needed: 2, label: 'Different actual consumed environments' },
    { id: 'evolution', met: incorporated.length >= 1, current: incorporated.length, needed: 1, label: 'Earned, paid and maintained local trait' },
  ];
  return { qualified: proof.every(x => x.met), proof, convertedSiteIds: maintained.map(r => r.siteId), nurserySiteIds: nurseries.map(r => r.siteId), conqueredSiteIds: conquered.map(r => r.siteId), totalConverted, totalYielded, encounterKinds, traits: incorporated.map(tr => tr.traitId), residentsLost: rows(s).reduce((n, r) => n + r.residentsLost, 0), migrationDelivered: Object.values(s.fleet?.harvestCredits || {}).reduce((n, x) => n + x, 0), stellarSiteIds: maintained.filter(r => at(s, r.siteId)?.act === 5).map(r => r.siteId) };
}
export function hungerSwarmHistory(s) {
  const history = rows(s).filter(r => r.consumedStock > 0 || r.footholdJobId).map(r => `${at(s, r.siteId)?.name}: ${r.convertedStock.toFixed(1)} finite ground converted into living terrain and ${r.harvestStock.toFixed(1)} harvested; ${r.yielded.toFixed(1)} biomass actually reached its local reserve. ${Math.round(r.converted * 100)}% of this represented footprint was converted. Its paid foothold ended ${r.status}, after ${Math.floor(r.serviceSeconds)} seconds of maintained service.`);
  for (const l of s.hungerSwarm?.losses || []) history.push(`${at(s, l.siteId)?.name}: the explicitly funded destructive order killed ${l.population.toLocaleString('en-US')} residents and destroyed ${l.industry} civic industry. ${l.cohortIds.length} actual passenger cohorts were recorded lost. No people were turned into bonus biomass.`);
  for (const j of jobs(s).filter(j => j.kind === 'breach' && j.status === 'complete')) history.push(`${at(s, j.siteId)?.name}: ${j.protectionIds.length} named protections were deliberately broken after ${j.cost} biomass of paid work.`);
  for (const tr of s.hungerSwarm?.traits || []) history.push(`${definition(tr.traitId).name} at ${at(s, tr.siteId)?.name}: ${tr.capital} biomass paid for an encountered form; ${tr.status}.`);
  for(const a of s.hungerSwarm?.archive?.sites||[])history.push(`${at(s,a.siteId)?.name}: ${a.count} terminal work records retained as non-spendable totals; ${a.converted+a.harvested} ground processed, ${a.yielded} biomass historically yielded, ${a.brokenProtections} protections broken.`);
  return history;
}
export function hungerSwarmView(s, api = {}, f = {}) {
  if (!s.hungerSwarm) return null;
  const t = at(s, s.selectedSite), r = territory(s, t);
  const options = t?.discovered && t.owned && !daughterAt(s, t) && t.owner !== 'sibling' ? ['foothold', 'convert', 'harvest', 'nursery', 'breach', 'assimilate'].map(kind => ({ kind, ...TERMS[kind], ...hungerSwarmQuote(s,kind,t), quote: hungerSwarmQuote(s, kind, t), nurseryForecast:hungerSwarmNurseryForecast(s,kind,t), capacity:kind==='assimilate'?regionalDestructionSupport(s,t):null, disabledReason: startReason(s, kind, t, null, api) })) : [];
  return { visible: !!t?.discovered && (!!s.discoveries?.includes('rooting') || rows(s).length > 0), siteId: t?.id, siteName: t?.name, feedstock: t?.feedstock || 0, population: t?.population || 0, industry: t?.industry || 0, territory: r ? structuredClone(r) : null, garrison: t && hungerSwarmGarrison(s, t), protections: t ? protections(s, t) : [], options,
    traits: TRAITS.map(d => ({ ...d, installed: !!t && traits(s, t.id).some(tr => tr.traitId === d.id), evidence: (d.encounter==='unified'?(s.lifeAccount?.receipts||[]).filter(e=>e.sourceSystem==='unification'&&e.siteId===t?.id&&e.outcome==='unified-living').map(e=>({siteId:e.siteId,amount:e.people})):(s.hungerSwarm.encounters || []).filter(e => e.kind === d.encounter)).map(e => ({ siteId: e.siteId, siteName: at(s, e.siteId)?.name, amount: e.amount })), disabledReason: t ? startReason(s, 'evolve', t, d.id, api) : 'Select a real body.', retireReason: t ? startReason(s, 'retire', t, d.id, api) : 'Select a real body.' })),
    jobs: hungerSwarmWork(s).map(j => ({ ...structuredClone(j), name: TERMS[j.kind].name, siteName: at(s, j.siteId)?.name, reason: hungerSwarmWorkReason(s, j, api) || f.hungerSwarmRates?.[j.id]?.reason || j.reason, refund: j.cost * (1 - j.progress / j.duration) })),
    territories: rows(s).map(row => ({ ...structuredClone(row), name: at(s, row.siteId)?.name, upkeep: hungerSwarmBiomassDemand(s, row.siteId) })), qualification: hungerSwarmQualification(s, f), history: hungerSwarmHistory(s), slots: LIMITS.traitsPerSite,
    brood: ['scout', 'warden', 'gatherer', 'colossus'].map(id => ({ id, reason: !r?.nurseryJobId || r.status !== 'active' ? 'Maintain the paid connected nursery first.' : api.creatureQuote?.(s, id, t.id)?.disabledReason || '', cost: api.creatureQuote?.(s, id, t?.id)?.cost || 0 })),
    daughter: t && daughterAt(s, t) ? { id: daughterAt(s, t).id, name: daughterAt(s, t).name, reason: 'This autonomous daughter remains a separate person. Armed reintegration requires the ordinary supplied operation and does not happen through a government label.' } : null };
}

/** Native receipts are strict and bounded. Restoration performs no actions,
 * harvests, population changes, unlocks or migrations. */
export function restoreHungerSwarm(raw, s, legacy = false) {
  if (legacy) return createHungerSwarm(s);
  const fail = () => { throw new Error('The invasive-swarm memory is malformed.'); };
  const shape = (x, keys) => { if (!x || typeof x !== 'object' || Array.isArray(x) || ![Object.prototype, null].includes(Object.getPrototypeOf(x)) || Object.keys(x).length !== keys.length || keys.some(k => !Object.hasOwn(x, k))) fail(); };
  const num = (x, lo = 0, hi = 1e12) => { if (typeof x !== 'number' || !Number.isFinite(x) || x < lo || x > hi) fail(); return x; };
  const integer = (x, lo = 0, hi = 1e10) => { num(x, lo, hi); if (!Number.isSafeInteger(x)) fail(); };
  const time = (x, nullable = false) => { if (nullable && x === null) return; num(x, 0, s.elapsed); };
  const text = (x, max = 2000) => { if (typeof x !== 'string' || x.length > max) fail(); };
  const list = (x, max) => { if (!Array.isArray(x) || x.length > max) fail(); };
  const near = (a, b) => Math.abs(a - b) <= 1e-6;
  const distinct = xs => { if (new Set(xs).size !== xs.length) fail(); };
  shape(raw, ['version', 'serial', 'lastTickAt', 'jobs', 'territories', 'traits', 'encounters', 'losses',...(raw.version===2?['archive']:[])]);
  if (![1,2].includes(raw.version)) fail(); integer(raw.serial, 0, raw.version===1?LIMITS.jobs:Number.MAX_SAFE_INTEGER); time(raw.lastTickAt);
  list(raw.jobs, LIMITS.jobs); list(raw.territories, s.sites.length); list(raw.traits, LIMITS.jobs); list(raw.encounters, s.sites.length * 2); list(raw.losses, LIMITS.jobs);
  if (raw.version===1&&raw.jobs.length !== raw.serial) fail();
  validateSwarmArchive(raw,s,{shape,num,integer,time,list,fail,near});
  const byJob = new Map(), endBySite = new Map();
  let lastStart = 0,lastId=0;
  for (const [i, j] of raw.jobs.entries()) {
    shape(j, [...(j.rejectedWasteKg!==undefined?['rejectedWasteKg']:[]),...(j.regionalScale!==undefined?['regionalScale']:[]), 'id', 'kind', 'siteId', 'cost', 'duration', 'energy', 'attention', 'stock', 'yield', 'traitId', 'progress', 'processed', 'yielded', 'refund', 'lostStock', 'status', 'startedAt', 'endedAt', 'ownerAtStart', 'occupationAt', 'populationAtStart', 'protectionIds', 'reason']);
    const d = Object.hasOwn(TERMS, j.kind) && TERMS[j.kind], t = at(s, j.siteId); if (!d || !t || !/^life-hunger-swarm-[1-9]\d*$/.test(j.id)||Number(j.id.slice(18))<=lastId||Number(j.id.slice(18))>raw.serial||raw.version===1&&j.id !== `life-hunger-swarm-${i + 1}`) fail();
    lastId=Number(j.id.slice(18));byJob.set(j.id, j);
    if(j.regionalScale!==undefined&&(j.kind!=='assimilate'||!regionalScaleApplies(s,t)||!regionalDestructionSnapshotValid(j.regionalScale)||j.regionalScale.population!==j.populationAtStart))fail();
    const expected=regionalDestructionTerms(d,j.regionalScale);
    for (const key of ['cost', 'duration', 'energy', 'attention']) if (j[key] !== expected[key]) fail();
    if (j.yield !== (d.yield || 0) || !['building', 'complete', 'cancelled', 'lost', 'discarded'].includes(j.status)) fail();
    if (['evolve', 'retire'].includes(j.kind) ? !definition(j.traitId) : j.traitId !== null) fail();
    time(j.startedAt); time(j.endedAt, true); time(j.occupationAt, true); text(j.reason); integer(j.populationAtStart);
    if (j.ownerAtStart !== null && !s.campaign?.factions?.[j.ownerAtStart]) fail();
    if ((j.status === 'building') !== (j.endedAt === null) || j.endedAt !== null && j.endedAt < j.startedAt) fail();
    if (j.startedAt < lastStart || j.startedAt < (endBySite.get(j.siteId) || 0)) fail(); lastStart = j.startedAt; endBySite.set(j.siteId, j.endedAt ?? Infinity);
    num(j.progress, 0, Math.min(j.duration, (j.endedAt ?? s.elapsed) - j.startedAt) + EPS);
    if (j.status === 'complete' ? j.progress !== j.duration : j.progress >= j.duration) fail();
    num(j.stock, 0, d.maximum || 0); num(j.processed, 0, j.stock); num(j.yielded, 0, j.stock); num(j.lostStock, 0, j.stock); num(j.refund, 0, j.cost);
    if (meals(j) ? j.stock <= 0 : j.stock !== 0) fail();
    if (j.status === 'discarded' && !meals(j)) fail();
    if(j.rejectedWasteKg!==undefined)num(j.rejectedWasteKg,0,j.processed*j.yield*.35);
    if (!near(j.processed, j.stock * j.progress / j.duration) || !near(j.yielded+(j.rejectedWasteKg||0), j.processed * j.yield) || !near(j.lostStock, ['lost', 'discarded'].includes(j.status) ? j.stock - j.processed : 0) || !near(j.refund, j.status === 'cancelled' ? j.cost * (1 - j.progress / j.duration) : 0)) fail();
    list(j.protectionIds, 1000); distinct(j.protectionIds); for (const id of j.protectionIds) { text(id, 180); if (!/^(agreement|settlement|frontier|habitat):.+/.test(id)) fail(); }
    if (j.kind === 'breach' ? !j.protectionIds.length : j.protectionIds.length) fail();
  }
  distinct(raw.territories.map(r => r.siteId));
  for (const r of raw.territories) {
    shape(r, Object.keys(newTerritory(''))); if (!at(s, r.siteId)) fail();
    const related = raw.jobs.filter(j => j.siteId === r.siteId); if (!related.length&&!swarmArchivedSite(raw,r.siteId)?.count) fail();
    for (const [key, kind] of [['footholdJobId', 'foothold'], ['nurseryJobId', 'nursery']]) if (r[key] !== null) { const j = byJob.get(r[key]); if (!j || j.siteId !== r.siteId || j.kind !== kind || j.status !== 'complete') fail(); }
    if (!['unbuilt', 'suspended', 'active', 'lost'].includes(r.status) || (r.status === 'unbuilt') !== (r.footholdJobId === null) || r.nurseryJobId && !r.footholdJobId) fail();
    for (const key of ['convertedStock', 'harvestStock', 'consumedStock', 'lostStock', 'yielded', 'residentsLost', 'upkeepPaid', 'serviceSeconds', 'sustained', 'lostCapital']) num(r[key]);
    num(r.converted, 0, 1); num(r.sustained, 0, LIMITS.proofSeconds); num(r.serviceSeconds, 0, s.elapsed); text(r.reason);
    const archive=swarmArchivedSite(raw,r.siteId);
    const converted = (archive?.converted||0)+related.filter(j => j.kind === 'convert').reduce((n, j) => n + j.processed, 0), harvested = (archive?.harvested||0)+related.filter(j => j.kind === 'harvest').reduce((n, j) => n + j.processed, 0);
    if (!near(r.convertedStock, converted) || !near(r.harvestStock, harvested) || !near(r.consumedStock, converted + harvested) || !near(r.converted, clamp(converted / baseStock(s,r.siteId))) || !near(r.yielded, (archive?.yielded||0)+related.reduce((n, j) => n + j.yielded, 0)) || !near(r.lostStock, (archive?.lostStock||0)+related.reduce((n, j) => n + j.lostStock, 0))) fail();
    if (r.sustained > r.serviceSeconds + EPS || r.upkeepPaid + EPS < r.serviceSeconds * .025 || r.status === 'active' && (r.serviceSeconds <= 0 || r.upkeepPaid <= 0)) fail();
    const built = byJob.get(r.footholdJobId); if (built && r.serviceSeconds > s.elapsed - related.find(j => j.kind === 'foothold' && j.status === 'complete').endedAt + EPS) fail();
    const maxUpkeep = .075 + TRAITS.reduce((n, d) => n + d.upkeep, 0); if (r.upkeepPaid > s.elapsed * maxUpkeep + EPS) fail();
  }
  for (const r of raw.territories) {
    const completedCapital = raw.jobs.filter(j => j.siteId === r.siteId && ['foothold', 'nursery'].includes(j.kind) && j.status === 'complete' && (r.status === 'lost' || ![r.footholdJobId, r.nurseryJobId].includes(j.id))).reduce((n, j) => n + j.cost, 0);
    const lostTraits = raw.traits.filter(tr => tr.siteId === r.siteId && tr.status === 'lost').reduce((n, tr) => n + tr.capital, 0);
    if (!near(r.lostCapital, completedCapital + lostTraits + (swarmArchivedSite(raw,r.siteId)?.lostCapital||0))) fail();
    if (r.convertedStock > baseStock(s,r.siteId) + EPS) fail();
  }
  for (const j of raw.jobs) if (!raw.territories.some(r => r.siteId === j.siteId)) fail();
  for (const j of raw.jobs) {
    const earlier = raw.jobs.filter(x => x.siteId === j.siteId && x.status === 'complete' && x.endedAt <= j.startedAt && x.id !== j.id);
    if (!['foothold', 'breach', 'harvest'].includes(j.kind) && !earlier.some(x => x.kind === 'foothold')) fail();
    if (j.kind === 'evolve' && !earlier.some(x => x.kind === 'nursery')) fail();
    if (j.kind === 'nursery' && !(swarmArchivedSite(raw,j.siteId)?.convertedProofAt!==null&&swarmArchivedSite(raw,j.siteId)?.convertedProofAt<=j.startedAt) && earlier.filter(x => x.kind === 'convert').reduce((n, x) => n + x.processed, 0) + EPS < 300 && raw.jobs.filter(x => x.kind === 'convert' && x.siteId === j.siteId && x.startedAt < j.startedAt && x.endedAt !== null && x.endedAt <= j.startedAt).reduce((n, x) => n + x.processed, 0) + EPS < 300) fail();
  }
  distinct(raw.traits.map(tr => tr.jobId));
  for (const tr of raw.traits) {
    shape(tr, ['jobId', 'siteId', 'traitId', 'status', 'capital', 'installedAt', 'retiredAt']);
    const j = byJob.get(tr.jobId); if (!j || j.kind !== 'evolve' || j.status !== 'complete' || j.traitId !== tr.traitId || j.siteId !== tr.siteId || tr.capital !== j.cost || tr.installedAt !== j.endedAt) fail();
    if (!['installed', 'shed', 'lost'].includes(tr.status)) fail(); time(tr.installedAt); time(tr.retiredAt, true); if ((tr.status === 'installed') !== (tr.retiredAt === null) || tr.retiredAt !== null && tr.retiredAt < tr.installedAt) fail();
    if (tr.status === 'shed' && !raw.jobs.some(x => x.kind === 'retire' && x.status === 'complete' && x.siteId === tr.siteId && x.traitId === tr.traitId && x.startedAt >= tr.installedAt && x.endedAt === tr.retiredAt)) fail();
  }
  for (const j of raw.jobs.filter(j => j.kind === 'evolve' && j.status === 'complete')) if (!raw.traits.some(tr => tr.jobId === j.id)) fail();
  // Replay local trait occupancy to reject duplicate slots, early replacement,
  // and patterns paid before their actual encounter evidence existed.
  for (const j of raw.jobs.filter(j => ['evolve', 'retire'].includes(j.kind))) {
    const present = raw.traits.filter(tr => tr.siteId === j.siteId && tr.installedAt <= j.startedAt && tr.jobId !== j.id && (tr.retiredAt === null || tr.retiredAt > j.startedAt));
    if (j.kind === 'evolve' && (present.length >= LIMITS.traitsPerSite || present.some(tr => tr.traitId === j.traitId))) fail();
    if (j.kind === 'retire' && !present.some(tr => tr.traitId === j.traitId)) fail();
  }
  distinct(raw.encounters.map(e => `${e.siteId}:${e.kind}`));
  for (const e of raw.encounters) {
    shape(e, ['kind', 'siteId', 'amount', 'firstAt', 'lastAt', 'jobIds',...(raw.version===2?['archivedAmount','thresholdAt']:[])]); const t = at(s, e.siteId); if (!t || !['wet', 'mineral', 'canopy', 'stellar', 'civic'].includes(e.kind)) fail();
    num(e.amount, EPS); time(e.firstAt); time(e.lastAt); if (e.lastAt < e.firstAt) fail(); list(e.jobIds, LIMITS.jobs); distinct(e.jobIds); if (!e.jobIds.length&&!(e.archivedAmount>0)) fail();
    if(raw.version===2){num(e.archivedAmount);const a=swarmArchivedSite(raw,e.siteId);if(!near(e.archivedAmount,e.kind==='civic'?0:(a?.converted||0)+(a?.harvested||0)))fail();if(e.thresholdAt!==null){time(e.thresholdAt);if(e.thresholdAt<e.firstAt||e.thresholdAt>e.lastAt||e.amount<(e.kind==='civic'?1:120))fail();}}
    let total = e.archivedAmount||0;
    for (const id of e.jobIds) { const j = byJob.get(id); if (!j || j.siteId !== e.siteId || j.startedAt > e.lastAt) fail();
      if (e.kind === 'civic') { const loss = raw.losses.find(l => l.jobId === id); if (j.kind !== 'assimilate' || j.status !== 'complete' || !loss || loss.population <= 0) fail(); total += loss.population; }
      else { if (!meals(j) || encounterKind(t) !== e.kind || j.processed <= 0) fail(); total += j.processed; }
    }
    if (!near(total, e.amount)) fail();
  }
  for (const j of raw.jobs.filter(meals)) if (j.processed > 0 && !raw.encounters.some(e => e.siteId === j.siteId && e.kind === encounterKind(at(s, j.siteId)) && e.jobIds.includes(j.id))) fail();
  distinct(raw.losses.map(l => l.jobId));
  for (const l of raw.losses) {
    shape(l, ['jobId', 'siteId', 'population', 'industry', 'cohortIds', 'time']); const j = byJob.get(l.jobId);
    if (!j || j.kind !== 'assimilate' || j.status !== 'complete' || j.siteId !== l.siteId || j.endedAt !== l.time) fail(); integer(l.population, 0, j.populationAtStart); num(l.industry); time(l.time); list(l.cohortIds, 1000); distinct(l.cohortIds);
    let count = 0; for (const id of l.cohortIds) { const c = (s.settlements?.cohorts || []).find(c => c.id === id); if (!c || c.location !== 'lost' || c.siteId !== l.siteId || c.settledAt > l.time) fail(); count += c.count; }
    if (count > l.population) fail();
    if (l.population > 0 && !raw.encounters.some(e => e.kind === 'civic' && e.jobIds.includes(l.jobId))) fail();
  }
  for (const j of raw.jobs.filter(j => j.kind === 'assimilate' && j.status === 'complete')) if (!raw.losses.some(l => l.jobId === j.id)) fail();
  for (const r of raw.territories) if (!near(r.residentsLost, raw.losses.filter(l => l.siteId === r.siteId).reduce((n, l) => n + l.population, 0))) fail();
  for (const j of raw.jobs.filter(j => j.kind === 'evolve' && j.traitId !== 'unified-memory')) {
    // Unified-memory receipt provenance is validated by Unification after the life account restores.
    const d = definition(j.traitId), evidence = raw.encounters.filter(e => e.kind === d.encounter && e.firstAt <= j.startedAt);
    if (!evidence.some(e => { if(raw.version===2&&e.thresholdAt!==null&&e.thresholdAt<=j.startedAt)return true;let total = 0; for (const id of e.jobIds) { const source = byJob.get(id); if (source.startedAt > j.startedAt) continue; if (d.encounter === 'civic') { const l = raw.losses.find(l => l.jobId === id); if (l.time <= j.startedAt) total += l.population; } else total += Math.min(source.processed, source.stock * Math.max(0, j.startedAt - source.startedAt) / source.duration); } return total + EPS >= d.threshold; })) fail();
  }
  return structuredClone(raw);
}
