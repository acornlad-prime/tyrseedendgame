import {createForceRecovery,forceRecoveryFieldAttention,forceRecoveryFieldGroup,captureLocalForceCasualty,forceRecoveryQuote,forceRecoveryAction,tickForceRecovery,forceRecoveryView,restoreForceRecovery} from './forces-recovery.js';
export {forceRecoveryFieldAttention,forceRecoveryFieldGroup,forceRecoveryWorkDemands,forceRecoveryHeldKg,forceRecoveryReservations} from './forces-recovery.js';
import {createForceCoordination,forceCoordinationHeld,forceCoordinationAttention,forceCoordinationQuote,forceCoordinationAction,tickForceCoordination,forceCoordinationView,restoreForceCoordination,formationOffenseFactor,formationDamageBands} from './forces-coordination.js';
import {createMolting,moltAssignment,moltQuote,beginMolt,cancelMolt,tickMolting,moltingView,restoreMolting} from './forces-molting.js';
import {HIDDEN_COMPOSITE_FORM} from './hidden-body-forms.js';
import {humanFrontRecruitReason,humanFrontCanSpend,humanFrontStrategy,humanFrontRetreatReason,humanFrontCurrentOperation} from './sustainable-human-front.js';
import {hiveMutationExpressionReason} from './hive-mutations.js';
import { regionalOccupationRequirement, regionalOccupationSupport, regionalPlanetaryGarrison } from './region-scale.js';
import {planetaryCombatReservation,planetaryNamedGarrison,damagePlanetaryCombatTissue,consumePlanetaryCombatFuel,settlePlanetaryCombatTissue} from './planetary-metabolism.js';
import {controlPlanetaryNamedSite,planetaryTheaterNamedSites,nativeNamedControl,reconcilePlanetaryNativeNamedControl} from './planetary-theaters.js';
import {PLANETARY_WAR_RULES} from './planetary-war-content.js';
import {HUMAN_AGENDA_ACTORS} from './human-agendas-content.js';
import { humanTransportQuote } from './human-coalition-transport.js';
import {distributedBodyOperatingCount,distributedBodyMaintenanceCount} from './distributed-body.js';
import {livingConflictLinkReason} from './living-conflict-links.js';
import { marinePassageReason, marineRequiresPassage, marineLandingReason, marineLandingPacket, marineLandingPackets, marineOperationReceiptReason, marineOperationSupported } from './hunger-marine.js';
import { aboard, currentVesselId, vesselById, vesselBodyFor, vesselHold, fleetVessels } from './fleet-state.js';
import { CREATURES as BASE, ORGANS as BASE_ORGANS } from './content.js';
import { LATE_CREATURES, LATE_ORGANS } from './late-content.js';
import { BLOCS } from './world-content.js';
import { territorialAccess, daughterAt, canTransit, agreementAccess } from './governance.js';
import { mobilityCapacity } from './mobility.js';
import { ADAPTATIONS, adaptationFor, adaptationQuote, groupModifiers, groupUpkeep, groupTravelDuration } from './adaptations.js';
export { ADAPTATIONS, groupUpkeep } from './adaptations.js';

const FORMS = [...BASE, ...LATE_CREATURES,HIDDEN_COMPOSITE_FORM];
const form = id => FORMS.find(x => x.id === id);
const find = (list, id) => list.find(x => x.id === id);
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const ok = (message = '') => ({ ok: true, message });
const no = message => ({ ok: false, message });
const sum = a => a.reduce((n, x) => n + x, 0);
const active = o => ['moving', 'fighting', 'holding', 'returning', 'feeding'].includes(o.status);
const actorName = id => id === 'player' ? 'Your body' : id === 'mother' ? 'Mother' : id === 'sibling' ? 'Bracken' : BLOCS.find(b => b.id === id)?.name || id;
const siteAt = (s, id) => find(s.sites, id);
const local = (g, id) => g.location.kind === 'site' && g.location.siteId === id;
const authority = (s, site, api = {}) => api.authorityReason?.(s, site) || (daughterAt(s,site) ? 'A daughter controls this region. Negotiate authority first.' : '');
const note = (s, api, message, tone = 'normal') => api.note?.(s, message, tone);
const projectAssignment = (s, g) => s.projects?.find(p => p.groupId === g.id);
const rescueAssignment = (s,g) => (s.swarmRaids?.records || []).some(r => (r.status === 'rescuing' && r.rescue?.groupIds.includes(g.id) || (r.status === 'stranded' && r.remaining > 0 || r.status === 'failed' && (r.kitCapital > 0 || r.carriedYield > 0)) && !r.rescue && !r.escortReleased && r.groupIds.includes(g.id)));
const available = (s, g, exceptReservationId = null) => !g.parked && !moltAssignment(s,g) && !rescueAssignment(s,g) && (!reservationAssignment(s, g) || reservationAssignment(s, g).id === exceptReservationId) && !g.operationId && !projectAssignment(s, g) && !refitAssignment(s, g) && g.location.kind !== 'travel';
const reservationAssignment = (s, g) => (s.forces?.reservations || []).find(r => r.groupIds.includes(g.id));
const actorReserve = (s, id, source) => id === 'player' || id === 'sibling' ? source : actor(s, id);
const syncSiblingStock = s => { if (s.sibling && !s.sibling.fused) s.sibling.biomass = s.sites.filter(site => site.owner === 'sibling' && !site.owned && s.sibling.holdings.includes(site.id)).reduce((n, site) => n + site.biomass, 0); };
const refitAssignment = (s, g) => s.forces?.refits?.find(j => j.groupId === g.id);
const passageReserve = g => bodies(g) * Math.max(3, .04 * groupTravelDuration(g) * groupModifiers(g).field);
const bodies = g => g.capital.length;
const strength = g => (form(g.formId)?.defense ?? (g.formId === 'warden' ? 2 : 0)) * bodies(g) * g.readiness * groupModifiers(g).strength;
const operationSupplyRate=(gs,standing=false,threatened=false)=>(standing && !threatened ? .005 : .04)*sum(gs.map(g=>bodies(g)*groupModifiers(g).field))+.008*sum(gs.map(groupUpkeep));
const combatProgressRate=(attack,defense)=>{const ratio=attack/Math.max(1,defense);return ratio>=.4?Math.min(1.5,Math.max(.2,ratio*.65)):0;};
const actor = (s, id) => id === 'mother' ? s.late?.mother : id === 'sibling' ? s.sibling : s.campaign?.factions?.[id];
const playerSite = (s, site, api) => site?.owned && !authority(s, site, api);
const sourceHeld = (s, id, site, api = {}) => id === 'player' ? playerSite(s, site, api) : id === 'sibling' ? api.siblingHasSupport ? api.siblingHasSupport(s, site?.id) : !!site && site.owner === 'sibling' && !site.owned && !!site.organs?.heart : id === 'mother' ? api.motherHasSupport ? !!site && api.motherHasSupport(s, site.id) : !!site?.lineage && !site.owned : site?.owner === id && site.industry > 0 && site.administration !== 'rule';
const knownTo = (s, id, site, api = {}) => id === 'player' ? site.discovered : id === 'sibling' ? !!site && ((api.siblingKnows?.(s, site.id) ?? s.sibling?.knownSites?.includes(site.id)) || site.owner === 'sibling') : id === 'mother' ? api.motherKnows ? api.motherKnows(s, site.id) : site.lineage || Object.values(s.campaign?.factions || {}).some(f => f.knownSites.includes(site.id)) || (s.late?.ark?.location === site.id && s.late.ark.launched) : actor(s, id)?.knownSites?.includes(site.id) || site.owner === id;
const arkSupport = (s, sourceId, targetId, api) => sourceId === targetId && s.late?.ark?.built && !s.late.ark.voyage && s.late.ark.location === sourceId && !playerSite(s, siteAt(s, sourceId), api) && !authority(s, siteAt(s, sourceId), api) && siteAt(s, sourceId)?.owner !== 'sibling';
const compositeKinds=['secure','contest','sever','organ'];
const compositeGroup=g=>g?.actorId==='player'&&g.formId===HIDDEN_COMPOSITE_FORM.id&&typeof g.hiddenSourceId==='string'&&g.capital?.length>0;
function compositeSourceGroups(s,siteId,ids=null){return (s.forces?.groups||[]).filter(g=>compositeGroup(g)&&local(g,siteId)&&(!ids||ids.includes(g.id)));}
function compositeSupport(s,o){const targetId=o.siteId||o.targetId;return o.actorId==='player'&&compositeKinds.includes(o.kind)&&o.sourceId===targetId&&Array.isArray(o.groupIds)&&o.groupIds.length>0&&o.groupIds.every(id=>{const g=find(s.forces.groups,id);return compositeGroup(g)&&local(g,o.sourceId);});}
const supportHeld = (s, o, api) => o.sourceKind === 'composite' ? compositeSupport(s,o) : o.sourceKind === 'marine' ? marineOperationSupported(s,o) : o.sourceKind === 'ark' ? vesselBodyFor(s,o.vesselId)?.built && !vesselBodyFor(s,o.vesselId).voyage && vesselBodyFor(s,o.vesselId).location === o.sourceId : o.actorId === 'mother' && api.motherOperationSupport ? api.motherOperationSupport(s, o) : sourceHeld(s, o.actorId, siteAt(s, o.sourceId), api);
const coalitionPermission = (s, o, actorId, purpose, api = {}) => !!o.coalitionId && !!api.humanCoalitionAllies?.(s, o.actorId, actorId, { coalitionId: o.coalitionId, siteId: o.targetId || o.siteId, purpose: purpose || o.coalitionPurpose });
// Only formations assigned to an accepted, exact local coalition duty can guard
// another authority. Unbound visitors never become a global allied army.
const coalitionGuard = (s, g, hostId, siteId, api) => {
 const o = find(s.forces.operations, g.operationId);
 return !!o && active(o) && o.targetId === siteId && ['defend','escort'].includes(o.coalitionPurpose) && coalitionPermission(s,o,hostId,o.coalitionPurpose,api);
};
const alliedToOperation = (s,o,actorId,api) => coalitionPermission(s,o,actorId,o.coalitionPurpose,api);
function coalitionOperationReason(s,o,api={}) {
 if(!o.coalitionId)return '';
 if(o.kind!==(o.coalitionPurpose==='contain'?'secure':'defend'))return 'This coalition permission does not authorize that military objective.';
 if(!s.campaign?.factions?.[o.actorId]||!s.campaign.factions[o.hostActorId]||!['defend','escort','contain'].includes(o.coalitionPurpose)||!coalitionPermission(s,o,o.hostActorId,o.coalitionPurpose,api))return 'The exact human coalition duty no longer has active local consent.';
 const target=siteAt(s,o.targetId||o.siteId);
 if(o.sourceId!==target?.id){const cut=livingConflictLinkReason(s,o.sourceId,target?.id);if(cut)return cut;}
 if(['defend','escort'].includes(o.coalitionPurpose)&&(target?.owner!==o.hostActorId||target.owned||target.administration==='rule'||target.ruined||target.industry<=0))return 'The consenting host no longer controls this protected place.';
 if(o.coalitionPurpose==='contain'&&(target?.owner===o.hostActorId||coalitionPermission(s,o,target?.owner,'contain',api)))return 'A limited containment duty cannot attack a coalition member’s authority.';
 return '';
}


// Serialization/performance safeguards, not progression or balance limits.
export const NATIVE_GROUP_BODY_LIMIT = 1000;
export const NATIVE_GROUP_RECORD_LIMIT = 2000;
export const NATIVE_BODY_STORAGE_LIMIT = NATIVE_GROUP_BODY_LIMIT * NATIVE_GROUP_RECORD_LIMIT;
const storageReason = 'Native formation storage is full. Free a separate formation record or use the aggregate planetary body for larger armies; this is a save-size safeguard, not an attention limit.';
const broodMergeTarget = (s, g, actorId, formId, place, readiness, count, biomass = 0) =>
  g.actorId === actorId && g.formId === formId && place.kind === 'site' && local(g, place.siteId) &&
  !g.adaptation && !g.broodId && available(s, g) && g.readiness === readiness &&
  g.capital.length + count <= NATIVE_GROUP_BODY_LIMIT && g.biomass + biomass <= 10000;

// Quote the representation of pending paid bodies as well as this new one.
// Only idle, unadapted broods with exactly matching readiness can cohere.
export function nativeBroodStorageReason(s, formId, siteId, includePending = true) {
  const groups = s.forces?.groups || [];
  const rooms = new Map();
  const key = (formId, siteId) => `${formId}:${siteId}`;
  for (const g of groups) if (broodMergeTarget(s, g, 'player', g.formId, g.location, 1, 0)) {
    const k = key(g.formId, g.location.siteId);
    rooms.set(k, (rooms.get(k) || 0) + NATIVE_GROUP_BODY_LIMIT - g.capital.length);
  }
  let records = groups.length;
  const pending = includePending ? (s.projects || []).filter(p => p.kind === 'creature').map(p => ({ formId: p.target, siteId: p.siteId })) : [];
  for (const body of [...pending, { formId, siteId }]) {
    const k = key(body.formId, body.siteId), room = rooms.get(k) || 0;
    if (room > 0) rooms.set(k, room - 1);
    else {
      if (records >= NATIVE_GROUP_RECORD_LIMIT) return storageReason;
      records++; rooms.set(k, NATIVE_GROUP_BODY_LIMIT - 1);
    }
  }
  return '';
}

export function createForces() { return { version: 3, groups: [], operations: [], occupations: [], refits: [], reservations: [], molting:createMolting(), coordination:createForceCoordination(), recovery:createForceRecovery(), serial: 0, aiClock: 0 }; }

// The caller has already paid for these bodies. This function never creates a reserve.
export function addGroup(s, options) {
  s.forces ||= createForces();
  const { actorId = 'player', formId, capital, siteId, location, biomass = 0, readiness = 1, aggregate = false, hiddenSourceId } = options;
  if (!form(formId) || !Array.isArray(capital) || !capital.length || capital.length > NATIVE_GROUP_BODY_LIMIT || capital.some(x => !Number.isFinite(x) || x <= 0 || x > 1e9) || !Number.isFinite(biomass) || biomass < 0 || biomass > 10000 || !Number.isFinite(readiness)) throw new Error('Invalid paid creature group.');
  if(formId===HIDDEN_COMPOSITE_FORM.id?actorId!=='player'||typeof hiddenSourceId!=='string'||!/^hidden-body-[1-9]\d*$/.test(hiddenSourceId):hiddenSourceId!==undefined)throw new Error('Composite anatomy needs its exact hidden-body source.');
  if(formId===HIDDEN_COMPOSITE_FORM.id&&aggregate)throw new Error('Different host sources cannot be merged into an anonymous brood.');
  const place = location ? structuredClone(location) : { kind: 'site', siteId };
  if (place.kind === 'site' && !siteAt(s, place.siteId)) throw new Error('Creature group needs a real location.');
  if (!['site', 'ark'].includes(place.kind)) throw new Error('New groups must complete at a site or aboard the ark.');
  if (aggregate) {
    const existing = s.forces.groups.find(g => broodMergeTarget(s, g, actorId, formId, place, clamp(readiness, 0, 1), capital.length, biomass));
    if (existing) { existing.capital.push(...capital); existing.biomass += biomass; return existing; }
  }
  if (s.forces.groups.length >= NATIVE_GROUP_RECORD_LIMIT) throw new Error(storageReason);
  const g = { id: `g${++s.forces.serial}`, actorId, formId, capital: [...capital], readiness: clamp(readiness, 0, 1), biomass, location: place, operationId: null, adaptation: null,...(hiddenSourceId?{hiddenSourceId}:{}) };
  s.forces.groups.push(g); return g;
}

export function groupTotals(s, actorId = 'player') {
  const result = Object.fromEntries(FORMS.filter(c=>!c.emergenceOnly).map(c => [c.id, 0]));
  for (const g of s.forces?.groups || []) if (g.actorId === actorId) result[g.formId] = (result[g.formId]||0)+bodies(g);
  return result;
}
export function groupsAvailable(s, actorId = 'player', formId = null, siteId = null) {
  return (s.forces?.groups || []).filter(g => g.actorId === actorId && (!formId || g.formId === formId) && (!siteId || local(g, siteId)) && available(s, g));
}
// Control of a captured stellar shore follows surviving material, not the
// bounded operation journal. A visiting envoy or an army still in transit does
// not hold it; neither does a remembered victory after its garrison is gone.
export function stellarControlActors(s, site) {
  const target = typeof site === 'string' ? siteAt(s, site) : site;
  if (target?.act !== 5 || target.owned) return [];
  const holders = (s.forces?.groups || []).filter(g => g.actorId !== 'player' && local(g, target.id) && strength(g) > 0).map(g => g.actorId);
  if (s.lineage?.sites?.some(row => row.siteId === target.id && row.assets.some(a => a.status === 'held' && a.health > 0 && a.capital > 0))) holders.push('mother');
  return [...new Set(holders)];
}
export function forcesAttention(s) { return (s.forces?.operations || []).filter(o => active(o) && o.actorId === 'player').reduce((n, o) => n + o.attention, 0)+forceCoordinationAttention(s)+forceRecoveryFieldAttention(s); }
// Sustained direction of separate autonomous formations shares the same mind.
// A coherent brood is cheaper than separate orders; upkeep remains per body.
// Active operations already pay their separate command demand above.
export function forcesFormationAttention(s) {
  return (s.forces?.groups || []).filter(g => g.actorId === 'player' && !g.parked && !g.operationId && bodies(g) > 0)
    .reduce((n, g) => n + .25 + .05 * Math.log2(bodies(g)), 0);
}
export function groupEffects(s, site, actorId = 'player') {
  const id = typeof site === 'string' ? site : site?.id;
  const result = { energy: 0, defense: 0, gather: 0, transport: 0, scout: 0, envoy: 0, bodies: 0 };
  for (const g of s.forces?.groups || []) if (g.actorId === actorId && local(g, id)) {
    const d = form(g.formId), n = bodies(g), work = n * g.readiness * groupModifiers(g).work;
    if(!forceRecoveryFieldGroup(s,g))result.energy += groupUpkeep(g); result.defense += strength(g); result.bodies += n;
    if (available(s, g)) { result.gather += (d.rate || 0) * work; result.transport += (d.transport || 0) * work; if (g.formId === 'scout') result.scout += work; if (g.formId === 'envoy') result.envoy += work; }
  }
  result.defense += regionalPlanetaryGarrison(s,id,actorId).defense;
  return result;
}

function groupReason(s, g, api) {
  if (!g || g.actorId !== 'player') return 'That group is not under your direction.';
  if(moltAssignment(s,g))return 'Finish or stop the actual molt before another commitment.';
  if (g.parked) return 'This body is parked: resume coordination before work, defense, travel or a new commitment.';
  if (reservationAssignment(s, g) && reservationAssignment(s, g).id !== api?.forceReservationId) return 'This group is reserved for another physical commitment.';
  if (refitAssignment(s, g)) return 'This group is committed to a material adaptation. Finish or cancel its refit first.';
  if (!available(s, g, api?.forceReservationId)) return projectAssignment(s, g) ? 'This body is committed to an ongoing project.' : g.location.kind === 'travel' ? 'This group is already in passage.' : 'Withdraw the group from its operation first.';
  // Player bodies may leave a former partner's territory; this grants no access
  // to its reserves, construction, ports, or military command.
  return '';
}
export function validateParkedCustody(s){if((s.forces?.groups||[]).some(g=>(g.parked||g.moltJobId)&&rescueAssignment(s,g)))throw new Error('A parked or molting body cannot remain assigned to living custody or material rescue.');}
export function groupParkingReason(s,g,api={},resume=false){
 if(!g||g.actorId!=='player')return 'Choose an actual body under your command.';
 if(resume?!g.parked:g.parked)return resume?'This body is already coordinated.':'This body is already parked.';
 if(g.location.kind!=='site'||g.operationId||moltAssignment(s,g)||projectAssignment(s,g)||refitAssignment(s,g)||reservationAssignment(s,g)||rescueAssignment(s,g))return 'Arrive and finish or withdraw every existing reservation, project, refit and operation first.';
 const site=siteAt(s,g.location.siteId);if(!site?.owned||site.ruined||site.health<=0||!playerSite(s,site,api))return 'Park or resume only at a surviving local body you command.';
 const why=api.groupParkingSupportReason?.(s,site.id);if(why)return why;
 if(resume){const attention=.25+.05*Math.log2(bodies(g));if(api.attention&&api.usedAttention&&api.usedAttention(s)+attention>api.attention(s)+1e-9)return 'Free the formation’s coordination attention before resuming; parked tissue still needs upkeep.';if(g.biomass+1e-9<sum(g.capital)*.01)return 'Load carried food for the reactivation pulse: 1% of this body’s current tissue mass.';}
 return '';
}
function splitReason(s, g) {
  const reason = groupReason(s, g, {}); if (reason) return reason;
  if (bodies(g) < 2) return 'This formation has only one body.';
  if (s.forces.groups.length >= NATIVE_GROUP_RECORD_LIMIT) return storageReason;
  return '';
}
function splitGroup(s, g, count) {
  const reason = splitReason(s, g); if (reason) return no(reason);
  if (!Number.isInteger(count) || count < 1 || count >= bodies(g)) return no('Separate a whole number of bodies and leave at least one in the original formation.');
  const originalCount = bodies(g), capital = g.capital.slice(-count), biomass = g.biomass * count / originalCount;
  const investment = g.adaptation ? g.adaptation.investment * sum(capital) / sum(g.capital) : 0;
  // Create the independent record before changing its former owner. No payment,
  // refund, population or body is manufactured by dividing an existing brood.
  const separated = addGroup(s, {actorId: g.actorId, formId: g.formId, capital, location: g.location, biomass, readiness: g.readiness,...(g.hiddenSourceId?{hiddenSourceId:g.hiddenSourceId}:{})});
  g.broodId ||= g.id; separated.broodId=g.broodId;
  g.capital.splice(-count); g.biomass -= biomass;
  if (g.adaptation) { separated.adaptation = {id: g.adaptation.id, investment}; g.adaptation.investment -= investment; }
  return {ok: true, message: `${count} bodies form a separate group at the same location. Both groups keep their actual tissue and supplies.`, groupId: separated.id, remainingGroupId: g.id};
}

function needsHiddenEntry(s,g,target){return !!target&&(!target.owned||target.owner&&s.campaign.factions[target.owner]&&target.administration!=='rule')&&!['scout','envoy'].includes(g.formId)&&!territorialAccess(s,target);}
function maintainedHiddenEntry(s,g,target,api){return g?.actorId==='player'&&g.location?.kind==='site'&&needsHiddenEntry(s,g,target)?api.hiddenAccessOptions?.(s,g.location.siteId,target.id)?.[0]||null:null;}

function moveReason(s, g, target, api) {
  const reason = groupReason(s, g, api); if (reason) return reason;
  if (g.location.kind !== 'site') return 'Disembark at the current port before moving overland.';
  const from = siteAt(s, g.location.siteId);
  if (!target?.discovered) return 'The destination has not been explored.';
  if ((target.act || 1) > (s.campaign?.act || 1)) return 'This region is not yet within the campaign’s reach.';
  if (target.id === from.id) return 'This group is already here.';
  if (from.act === 5 || target.act === 5) return 'Stellar travel requires physical embarkation aboard your ark.';
  if (!from.neighbors.includes(target.id)) return 'Move to an adjacent location; bodies cannot teleport.';
  const cut=livingConflictLinkReason(s,from.id,target.id);if(cut)return cut;
  const crossing = marinePassageReason(s, from, target); if (crossing) return crossing;
  if (authority(s, target, api) && !canTransit(s,target)) return authority(s, target, api);
  if (target.owner === 'sibling') return 'Another mind controls this region.';
  if (needsHiddenEntry(s,g,target)&&!maintainedHiddenEntry(s,g,target,api)) return 'Military entry requires an operation, an access treaty, or a maintained concealed entry.';
  const reserve = g.biomass + (playerSite(s, from, api) ? from.biomass : 0);
  if (reserve < passageReserve(g)) return `Carry ${passageReserve(g).toFixed(1)} biomass for the passage.`;
  return '';
}
function supplyReason(s, g, api) {
  if (!g || g.actorId !== 'player') return 'That group is not yours to provision.';
  if (g.biomass >= 1000) return 'This group’s material hold is full.';
  if (g.location.kind === 'travel') return 'Meet the group at a rooted site or ark port.';
  if (g.operationId) return 'The operation carries its own committed supply.';
  if (moltAssignment(s,g) || refitAssignment(s, g) || reservationAssignment(s, g)) return 'This body is reserved for another physical commitment.';
  if (g.location.kind === 'ark') return !vesselBodyFor(s,g.location.vesselId)?.built || vesselBodyFor(s,g.location.vesselId).biomass <= 0 ? 'The ark has no reserve to transfer.' : '';
  const site = siteAt(s, g.location.siteId);
  return !playerSite(s, site, api) ? 'Provision at a region under your direction.' : site.biomass <= 0 ? 'This region has no stored biomass.' : '';
}
function embarkReason(s, g, api, disembark = false) {
  const reason = groupReason(s, g, api); if (reason) return reason;
  const a = disembark?vesselBodyFor(s,g.location.vesselId):s.late?.ark;
  if (!a?.built || a.voyage) return 'Bring a functioning ark to port first.';
  if (disembark) return g.location.kind !== 'ark' ? 'This body is not aboard the ark.' : !playerSite(s, siteAt(s, a.location), api) ? 'Disembark at a port under your direction.' : '';
  if (g.location.kind !== 'site' || g.location.siteId !== a.location) return 'Move this group to the ark’s current port.';
  if (!playerSite(s, siteAt(s, a.location), api)) return 'Your port must remain under your direction.';
  const load = (s.forces?.groups || []).filter(x => x.location.kind === 'ark' && aboard(s,x.location)).reduce((n, x) => n + sum(x.capital) + x.biomass, 0);
  if (a.biomass + load + sum(g.capital) + g.biomass + mobilityCapacity(s) > (a.capacity || 6000)) return 'The ark has no capacity for this group beside its cargo and embarked anatomy.';
  return '';
}

// Only a located recurring case can authorize this bounded human overland
// response. It buys no access through another living authority or across sea.
export function communityForceRouteReason(s, spec, structuralOnly = false) {
  const r=spec.communityRoute;if(!r)return '';
  const sourceId=spec.sourceId,targetId=spec.siteId||spec.targetId;
  if(!s.campaign?.factions?.[spec.actorId]||spec.kind!=='secure'||!r||Object.keys(r).sort().join(',')!=='caseId,retreatReason,siteIds'||typeof r.caseId!=='string'||!Array.isArray(r.siteIds)||r.siteIds.length<2||r.siteIds.length>3||new Set(r.siteIds).size!==r.siteIds.length||r.siteIds[0]!==sourceId||r.siteIds.at(-1)!==targetId||typeof r.retreatReason!=='string'||r.retreatReason.length>1000)return 'This response needs its exact located community and bounded physical route.';
  for(let i=1;i<r.siteIds.length;i++){
    const a=siteAt(s,r.siteIds[i-1]),b=siteAt(s,r.siteIds[i]);
    if(!a||!b||!a.neighbors.includes(b.id)||marineRequiresPassage(a,b)||a.act===5||b.act===5)return 'A community response may follow only its actual neighboring overland route.';
    if(!structuralOnly){const cut=livingConflictLinkReason(s,a.id,b.id);if(cut)return cut;if(i<r.siteIds.length-1&&(b.owned||b.lineage||b.owner&&b.owner!==spec.actorId))return 'Another authority blocks the observed response corridor.';}
  }
  if(!structuralOnly){const c=s.communityHunting?.cases?.find(c=>c.id===r.caseId);if(!c||!c.locationKnown||c.communityId!==sourceId||c.bodySiteId!==targetId||c.sourceOwnerId!==spec.actorId||!Array.isArray(c.routePath)||c.routePath.slice().reverse().join('|')!==r.siteIds.join('|'))return 'The exact case does not authenticate this source, route and known body.';}
  return '';
}
function responseReturn(s,o,reason) {
  if(!o.communityRoute||o.status==='returning')return false;
  o.communityRoute.retreatReason=reason;o.status='returning';o.reason=reason;
  for(const id of o.groupIds){const g=find(s.forces.groups,id);if(g?.location.kind==='travel'){const v=g.location;g.location={kind:'travel',from:v.to,to:v.from,progress:0,duration:Math.max(.001,v.progress)};}}
  return true;
}
function responseMovement(s,o,gs,dt) {
  const path=o.communityRoute.siteIds,returning=o.status==='returning';
  for(const g of gs){let time=dt;
    // At most two native edges per microstep; no skipped supply/combat work.
    for(let leg=0;leg<3&&time>0;leg++){
      if(g.location.kind==='site'){
        const i=path.indexOf(g.location.siteId),next=i+(returning?-1:1);if(i<0||next<0||next>=path.length)break;
        if(livingConflictLinkReason(s,path[i],path[next])){o.reason='The physical return corridor is cut; surviving formations remain located.';break;}
        g.location={kind:'travel',from:path[i],to:path[next],progress:0,duration:groupTravelDuration(g)};
      }
      const v=g.location;if(v.kind!=='travel')break;
      if(livingConflictLinkReason(s,v.from,v.to)){o.reason='The physical corridor is cut; the supplied formation cannot cross it.';break;}
      const used=Math.min(time,v.duration-v.progress);v.progress+=used;time-=used;
      if(v.progress<v.duration)break;g.location={kind:'site',siteId:v.to};
    }
  }
  return gs.every(g=>local(g,returning?o.sourceId:o.targetId));
}

export function operationReason(s, options, api, checkGroups = true) {
  const { actorId = 'player', kind, sourceId, siteId, groupIds = [], support = 40, withdrawAt = .35 } = options;
  const source = siteAt(s, sourceId), target = siteAt(s, siteId);
  const communityReason=communityForceRouteReason(s,{...options,actorId,kind},false);if(communityReason)return communityReason;
  const coalitionReason=coalitionOperationReason(s,{...options,actorId,targetId:siteId},api);if(coalitionReason)return coalitionReason;
  const coalitionHost=!!options.coalitionId&&['defend','escort'].includes(options.coalitionPurpose);
  const objectiveReason=api.livingConflictOperationReason?.(s,options,api);if(objectiveReason)return objectiveReason;
  const limited = api.conflictOperationReason?.(s, { ...options, actorId, kind, sourceId, siteId }); if (limited) return limited;
  const stellarHolders = stellarControlActors(s, target);
  const fromArk = !options.marinePassageId && actorId === 'player' && arkSupport(s, sourceId, siteId, api);
  if(options.marinePassageIds!==undefined&&!options.marinePassageId)return 'Name the primary packet for this explicit coordinated landing.';
  if(options.marinePassageId){const why=marineLandingReason(s,{...options,actorId,kind});if(why)return why;}
  const fromMarine=!!options.marinePassageId, landings=fromMarine?marineLandingPackets(s,options):[],fromComposite=!fromArk&&!fromMarine&&!sourceHeld(s,actorId,source,api)&&compositeSupport(s,{...options,actorId,kind,groupIds:groupIds.length?groupIds:checkGroups?[]:compositeSourceGroups(s,sourceId).filter(g=>available(s,g)).map(g=>g.id)});
  if (actorId === 'sibling' && kind !== 'defend') return 'Bracken deploys formations to defend its own living territory.';
  if (kind === 'raid' && (actorId !== 'player' || !api.swarmRaidOperationReason)) return 'Raids require their exact capture commitment.';
  const raidReason = api.swarmRaidOperationReason?.(s, options, api); if (raidReason) return raidReason;
  if (!['defend', 'secure', 'contest', 'sever', 'organ', 'raid'].includes(kind)) return 'Choose defend, secure, or contest.';
  if (!source || !target || !(fromArk || fromMarine || fromComposite || sourceHeld(s, actorId, source, api))) return 'The operation needs a functioning support region under its actor’s control, or a landed ark at its target.';
  if (!knownTo(s, actorId, target, api)) return 'The target is not known to this actor.';
  if ((target.act || 1) > (s.campaign?.act || 1)) return 'This theater is not yet within reach.';
  if (actorId === 'player' && authority(s, target, api)) return authority(s, target, api);
  if (actorId === 'player' && target.owner === 'sibling') return 'Another mind’s authority cannot be appropriated by this operation.';
  if(source.id!==target.id&&api.livingConflictConnectionReason?.(s,source.id,target.id))return api.livingConflictConnectionReason(s,source.id,target.id);
  if (source.id !== target.id && !source.neighbors.includes(target.id) && !options.communityRoute) return 'The target must border the support region.';
  if (source.id !== target.id && marineRequiresPassage(source, target) && !coalitionHost) return 'A supplied military body must physically cross this ocean before conducting a local operation.';
  if(coalitionHost&&!Array.isArray(groupIds))return 'Assign distinct actual groups to this coalition duty.';
  if(coalitionHost&&source.id!==target.id){const q=humanTransportQuote(s,{sourceId,targetId:siteId,actorId,receivingActorId:options.hostActorId,transportTier:options.transportTier||'district',load:support+sum(groupIds.map(id=>sum(find(s.forces?.groups||[],id)?.capital||[])+(find(s.forces?.groups||[],id)?.biomass||0)))});if(!q.ok)return q.reason;if((actor(s,actorId)?.biomass||0)<support+q.cost)return 'The contributor must fund both the actual charter and carried operational supply.';}
  if (source.act === 5 !== (target.act === 5)) return 'Carry bodies aboard the ark before beginning a stellar operation.';
  if (actorId === 'player' && source.act === 5 && source.id !== target.id) return 'Carry bodies aboard the ark to the target first. An operation cannot fly them between stars.';
  if (kind === 'defend' && !coalitionHost && !sourceHeld(s, actorId, target, api)) return 'Defend a region under your control.';
  if (kind === 'secure' && sourceHeld(s, actorId, target, api) && target.administration === 'rule') return 'This region is already secured.';
  if (kind === 'secure' && !target.owner && !target.lineage && !target.contested && !stellarHolders.some(id => id !== actorId) && !(actorId !== 'player' && target.owned)) return 'Unclaimed ground needs a root, not an occupation.';
  const conversionAuthority = s.hungerSovereignty?.government === 'unified' && s.hungerSovereignty?.strategy === 'conversion';
  if (actorId === 'player' && kind === 'secure' && target.owner && ((!conversionAuthority && s.campaign?.policies?.authority !== 'rule') || !s.discoveries.includes('sovereignty'))) return 'A human occupation requires direct rule or a committed unified conversion swarm, plus An answer of your own. This changes who holds authority.';
  if (actorId === 'player' && ['secure', 'contest'].includes(kind) && (target.lineage || stellarHolders.includes('mother')) && !target.owned && !s.late?.mother?.opposed) return 'Openly oppose Mother before attempting to seize her territory.';
  if (kind === 'contest' && !contestProjectAt(s, target.id, api)) return 'There is no committed institutional or lineage project at this target.';
  if (!Number.isFinite(support) || support < 20 || support > 2000) return 'Commit between 20 and 2,000 biomass of operational supply.';
  if (!Number.isFinite(withdrawAt) || withdrawAt < .1 || withdrawAt > .9) return 'Choose a withdrawal threshold from 10% to 90% surviving strength.';
  const bank = fromArk ? s.late.ark : actorReserve(s, actorId, source), staged=stagedEscrow(s,options,api);
  if (fromComposite ? sum(compositeSourceGroups(s,sourceId,groupIds.length?groupIds:null).map(g=>g.biomass)) < support : fromMarine ? sum(landings.map(j=>j.cargo)) < support : !bank || bank.biomass+(staged?.escrowKg||0) < support) return `Keep ${support} biomass in the operation’s actual supply reserve.`;
  if (actorId === 'player' && !api.allowAttentionOverextension?.(s) && api.attention && api.usedAttention && api.usedAttention(s) + 2 > api.attention(s)) return 'An operation needs two free attention.';
  if (!checkGroups) return '';
  if (!Array.isArray(groupIds) || !groupIds.length || groupIds.length > 2000 || new Set(groupIds).size !== groupIds.length) return 'Assign at least one distinct group.';
  for (const id of groupIds) {
    const g = find(s.forces.groups, id);
    if (!g || g.actorId !== actorId || !(fromArk ? g.location.kind === 'ark' && aboard(s,g.location) : local(g, sourceId)) || !available(s, g, fromMarine?landings.find(j=>j.groupId===id&&j.status==='delivered')?.reservationId:staged?.reservationId)) return fromArk ? 'Assign free bodies physically aboard the landed ark.' : 'Each assigned group must be free and physically present at the support region.';
    if (g.readiness < .35) return 'Let the assigned bodies recover to at least 35% readiness.';
  }
  if (!groupIds.some(id => strength(find(s.forces.groups, id)) > 0)) return 'An operation needs bodies capable of defending themselves.';
  return '';
}

export function launchOperation(s, options, api = {}) {
  s.forces ||= createForces();
  const spec = { actorId: 'player', support: 40, withdrawAt: .35, ...options, kind: options.kind || options.id };
  const reason = operationReason(s, spec, api); if (reason) return no(reason);
  const source = siteAt(s, spec.sourceId), target = siteAt(s, spec.siteId), fromArk = !spec.marinePassageId && spec.actorId === 'player' && arkSupport(s, source.id, target.id, api), landing=spec.marinePassageId?marineLandingPacket(s,spec.marinePassageId):null, bank = fromArk ? s.late.ark : actorReserve(s, spec.actorId, source),fromComposite=!fromArk&&!landing&&!sourceHeld(s,spec.actorId,source,api)&&compositeSupport(s,spec);
  const transport=spec.coalitionId&&source.id!==target.id&&['defend','escort'].includes(spec.coalitionPurpose)?humanTransportQuote(s,{sourceId:source.id,targetId:target.id,actorId:spec.actorId,receivingActorId:spec.hostActorId,transportTier:spec.transportTier||'district',load:spec.support+sum(spec.groupIds.map(id=>sum(find(s.forces.groups,id).capital)+find(s.forces.groups,id).biomass))}):null;
  if(transport){bank.biomass-=transport.cost;bank.spent=(bank.spent||0)+transport.cost;}
  const landings=landing?marineLandingPackets(s,spec):[];
  if(landing){for(const j of landings){if(j.status==='delivered')releaseForceGroups(s,j.reservationId);j.cargo=0;}}else if(fromComposite){let remaining=spec.support;for(const g of compositeSourceGroups(s,source.id,spec.groupIds)){const paid=Math.min(g.biomass,remaining);g.biomass-=paid;remaining-=paid;}}else if(!stagedEscrow(s,spec,api))bank.biomass -= spec.support;
  // Player supply remains owned material; only actual consumption enters spent.
  if (spec.actorId !== 'player') { const ledger = actor(s, spec.actorId); ledger.spent = (ledger.spent || 0) + spec.support; }
  syncSiblingStock(s);
  const o = { ...(spec.communityRoute?{communityRoute:structuredClone(spec.communityRoute)}:{}),...(spec.coalitionId?{coalitionId:spec.coalitionId,coalitionPurpose:spec.coalitionPurpose,hostActorId:spec.hostActorId}:{}),...(transport?{conventionalTransport:{carriedSupply:sum(spec.groupIds.map(id=>find(s.forces.groups,id).biomass)),transportTier:transport.transportTier,scaleMultiplier:transport.scaleMultiplier,mode:transport.mode,duration:transport.duration,cost:transport.cost,capacity:transport.capacity,load:transport.load}}:{}),...(fromArk?{vesselId:currentVesselId(s)}:{}),...(landing?{marinePassageId:landing.id}:{}),id: `o${++s.forces.serial}`, actorId: spec.actorId, kind: spec.kind, sourceKind: landing ? 'marine' : fromArk ? 'ark' : fromComposite ? 'composite' : 'site', sourceId: source.id, targetId: target.id, targetProjectId: spec.kind === 'contest' ? contestProjectAt(s, target.id, api).id : null, groupIds: [...spec.groupIds], support: spec.support, initialSupport: spec.support, progress: 0, duration: spec.kind === 'defend' ? 180 : 120, withdrawAt: spec.withdrawAt, initialCapital: sum(spec.groupIds.map(id => sum(find(s.forces.groups, id).capital))), losses: 0, status: source.id === target.id ? (spec.kind === 'defend' ? 'holding' : 'fighting') : 'moving', reason: '', attention: 2, startedAt: s.elapsed };
  s.forces.operations.push(o);
  for(const j of landings){j.status='assault';j.operationId=o.id;j.endedAt=s.elapsed;j.reason='The arrived military bodies and their actual carried cargo are committed together to ordinary supplied combat.';}
  for (const id of o.groupIds) { const g = find(s.forces.groups, id); g.operationId = o.id; if (fromArk) g.location = { kind: 'site', siteId: target.id }; else if (source.id !== target.id) g.location = { kind: 'travel', from: source.id, to: spec.communityRoute?.siteIds[1] || target.id, progress: 0, duration: transport?.duration || groupTravelDuration(g) }; }
  if (spec.actorId === 'player' && spec.kind !== 'defend' && target.owner && s.campaign.factions[target.owner]) { const f = s.campaign.factions[target.owner]; f.relation = Math.max(-100, f.relation - 30); f.treaty = false; if (!f.knownSites.includes(source.id)) f.knownSites.push(source.id); }
  note(s, api, `${actorName(o.actorId)} commits ${o.initialSupport} biomass and ${o.groupIds.length} groups to ${o.kind} ${target.name}.`, o.actorId === 'player' ? 'normal' : 'warning');
  return { ok: true, message: 'The operation begins with committed bodies and supply.', operationId: o.id };
}


function moltAssignmentReason(s,g){return rescueAssignment(s,g)?'Resolve this group’s actual custody or rescue before molting.':reservationAssignment(s,g)||projectAssignment(s,g)||refitAssignment(s,g)?'Finish the existing material reservation, project or refit before molting.':'';}
function moltWithdrawalReason(s,g,o,api={}){
 if(!o||o.actorId!=='player'||!['fighting','holding'].includes(o.status)||!o.groupIds.includes(g.id)||['raid','feeding'].includes(o.kind)||o.sourceKind!=='site'||o.communityRoute||o.conventionalTransport)return 'Molt withdrawal requires an arrived ordinary local operation, without a custody or special transport duty.';
 if(o.groupIds.some(id=>{const x=find(s.forces.groups,id);return !x||rescueAssignment(s,x)||reservationAssignment(s,x)||projectAssignment(s,x)||refitAssignment(s,x);}))return 'Every participating body must be free of custody and other commitments before the operation can withdraw.';
 const from=siteAt(s,g.location.siteId),to=siteAt(s,o.sourceId);if(!from||!to||from.id===to.id||!from.neighbors.includes(to.id)||!supportHeld(s,o,api))return 'An actual adjacent supplied return region must remain available.';
 return livingConflictLinkReason(s,from.id,to.id)||marinePassageReason(s,from,to)||authority(s,to,api)||'';
}
function moltApi(s,api={}){return {assignmentReason:moltAssignmentReason,localBank:(s,g,t)=>playerSite(s,t,api),withdrawalReason:(s,g,o)=>moltWithdrawalReason(s,g,o,api),withdraw:(s,o)=>conclude(s,o,'withdrawn',api,'The surviving group casts its armor and the operation begins its physical withdrawal.'),humanActor:(s,id)=>!!HUMAN_AGENDA_ACTORS[id]||!!s.campaign?.factions?.[id],note:api.note,inspected:(s,shell,inspection)=>api.moltInspected?.(s,{shellId:shell.id,siteId:shell.siteId,actorId:inspection.actorId,witnessGroupId:inspection.witnessGroupId,observedAt:inspection.endedAt,kg:shell.inspectedKg})};}
export function forcesMoltQuote(s,group,mode='refit',api={}){const g=typeof group==='string'?find(s.forces?.groups||[],group):group;return moltQuote(s,g,mode,moltApi(s,api));}

export function forcesAction(s, action, p = {}, api = {}) {
  const recovered=forceRecoveryAction(s,action,p,recoveryApi(s,api));if(recovered)return recovered;
  const coordinated=forceCoordinationAction(s,action,p,coordinationApi(s,api));if(coordinated)return coordinated;
  if(action==='group-molt'){const g=find(s.forces?.groups||[],p.groupId||p.id),q=forcesMoltQuote(s,g,p.mode||'refit',api);return q.ok?beginMolt(s,g,q):q;}
  if(action==='group-molt-stop')return cancelMolt(s,p.id);
  const adaptationResult = adaptationsAction(s, action, p, api); if (adaptationResult) return adaptationResult;
  const names = ['group-park','group-resume','group-split', 'group-move', 'group-supply', 'group-embark', 'group-disembark', 'operation', 'operation-withdraw'];
  if (!names.includes(action)) return null;
  s.forces ||= createForces();
  if (s.ending || s.event) return no('Resolve the current moment before issuing orders.');
  if (action === 'operation') { if (p.actorId && p.actorId !== 'player') return no('You cannot issue orders for another actor.'); return launchOperation(s, { ...p, actorId: 'player', sourceId: p.sourceId || s.selectedSite, kind: p.kind || p.id }, api); }
  if (action === 'operation-withdraw') {
    const o = find(s.forces.operations, p.id); if (!o || o.actorId !== 'player' || !active(o)) return no('There is no active operation here under your direction.');
    conclude(s, o, 'withdrawn', api, 'You order a withdrawal.'); return ok('The surviving groups begin returning to their support region.');
  }
  const g = find(s.forces.groups, p.groupId || p.id);
  if(action==='group-park'||action==='group-resume'){const resume=action==='group-resume',reason=groupParkingReason(s,g,api,resume);if(reason)return no(reason);if(resume){const cost=sum(g.capital)*.01;g.biomass-=cost;s.stats.spent+=cost;delete g.parked;}else g.parked=true;return ok(resume?'The same physical body resumes coordinated work. A carried-food pulse was spent; its formation attention is committed again.':'The body folds into an inactive local resting posture. Its tissue, reserve, maintenance and vulnerability remain; work, defense and mission use stop while coordination is freed.');}
  if (action === 'group-split') return splitGroup(s, g, p.count ?? p.amount);
  if (action === 'group-supply') {
    const reason = supplyReason(s, g, api); if (reason) return no(reason);
    const amount = p.amount ?? 30; if (!Number.isFinite(amount) || amount <= 0 || amount > 1000) return no('Transfer between 1 and 1,000 biomass.');
    const source = g.location.kind === 'ark' ? vesselBodyFor(s,g.location.vesselId) : siteAt(s, g.location.siteId), transfer = Math.min(amount, source.biomass, Math.max(0, 1000 - g.biomass));
    if (transfer <= 0) return no('This group’s material hold is full.');
    source.biomass -= transfer; g.biomass += transfer; return ok(`${transfer.toFixed(1)} biomass transferred into the group’s own reserve.`);
  }
  if (action === 'group-move') {
    const target = siteAt(s, p.siteId), reason = moveReason(s, g, target, api); if (reason) return no(reason);
    const source = siteAt(s, g.location.siteId), needed = Math.max(0, passageReserve(g) - g.biomass),entry=maintainedHiddenEntry(s,g,target,api);
    if(entry){const used=api.consumeHiddenAccess?.(s,entry.bodyId,g.id,source.id,target.id);if(!used?.ok)return no(used?.reason||used?.message||'The concealed entry is no longer available.');}
    source.biomass -= needed; g.biomass += needed;
    g.location = { kind: 'travel', from: source.id, to: target.id, progress: 0, duration: groupTravelDuration(g) };
    return ok(`The group travels to ${target.name}. Its effects leave ${source.name} now.`);
  }
  const disembark = action === 'group-disembark', reason = embarkReason(s, g, api, disembark); if (reason) return no(reason);
  g.location = disembark ? { kind: 'site', siteId: vesselBodyFor(s,g.location.vesselId).location } : { kind: 'ark',vesselId:currentVesselId(s) };
  return ok(disembark ? 'The group disembarks at this port.' : 'The group is physically aboard the ark.');
}

// Force loss is body/supply capital in kg. It does not remove a civilian
// census place and must never fabricate a people-event receipt.
function loss(s, g, amount, heldKg=0) {
  if (g.actorId === 'player') s.stats.lost += amount-heldKg;
  else if(s.campaign.daughters.some(d=>d.id===g.actorId)){s.campaign.daughters.find(d=>d.id===g.actorId).lost+=amount;s.stats.lost+=amount;}
  else if (actor(s, g.actorId)) actor(s, g.actorId).lost = (actor(s, g.actorId).lost || 0) + amount;
  const o = find(s.forces.operations, g.operationId); if (o) o.losses += amount;
}
function damage(s, groups, amount, combat = false) {
  if (!groups.length || amount <= 0) return;
  const total = groups.reduce((n, g) => n + bodies(g), 0);
  // Pressure hits an exposed body first. Uniform fractional damage would let
  // every unit retreat together forever without ever losing embodied capital.
  let pressure = amount * Math.sqrt(Math.max(1, total));
  const bands=combat?formationDamageBands(s,groups,pressure):[{groups,pressure}];let spill=0;
  for(const band of bands){pressure=band.pressure+spill;const ordered=band.ordered?band.groups:[...band.groups].sort((a,b)=>a.readiness-b.readiness||a.id.localeCompare(b.id));for(const g of ordered) {
    while (pressure > 0 && g.capital.length) {
      const resistance = groupModifiers(g).damage, toCasualty = Math.max(.001, g.readiness - .5), used = Math.min(pressure, toCasualty / resistance);
      g.readiness = Math.max(0, g.readiness - used * resistance); pressure -= used;
      if (g.readiness > .500001) break;
      const previous = sum(g.capital), lost = g.capital.pop(), armorKg=g.adaptation?.id==='armor'?g.adaptation.investment*lost/previous:0, heldKg=combat?captureLocalForceCasualty(s,g,lost,armorKg):0; if (g.adaptation) g.adaptation.investment *= (previous - lost) / previous; loss(s, g, lost, heldKg);
      abandonAdaptation(s, refitAssignment(s, g), {}, 'interrupted by casualties');
      if (g.capital.length) g.readiness = .8;
    }
    if (!g.capital.length) { loss(s, g, g.biomass); g.biomass = 0; }
    if (pressure <= 0) break;
  }spill=pressure;}
}
/** Exact native material owner for a paid planetary pursuit. No civilian
 * ledger, site authority or completed historical operation is re-opened. */
export function planetaryNativeForceClash(s,{operationId,groupId,siteId,attackKg,seconds}={},api={}){
 const o=s.planetaryWar?.assaults.find(x=>x.id===operationId),g=find(s.forces?.groups||[],groupId),site=siteAt(s,siteId),named=planetaryTheaterNamedSites(s,o?.targetTheaterId).find(t=>t.siteId===siteId),r=o?planetaryCombatReservation(s,o.reservationId):null;
 const guard=planetaryNamedGarrison(s,siteId),observer=site?.owned||guard.arrived&&guard.supplied||s.forces?.groups.some(x=>x.actorId==='player'&&x.capital.length&&local(x,siteId));
 const since=s.elapsed-(o?.nativeClashAt??o?.arrivedAt??s.elapsed);
 if(!o||o.kind!=='assault'||o.objective!=='pursuit'||o.targetNativeGroupId!==groupId||o.targetSiteId!==siteId||o.status!=='fighting'||!named||!site?.discovered||!observer||!g||!HUMAN_AGENDA_ACTORS[g.actorId]||!local(g,siteId)||!g.capital.length||!r||r.status!=='reserved'||r.operationId!==o.id||r.sourceTheaterId!==o.sourceTheaterId||r.targetTheaterId!==o.targetTheaterId||!(o.fuelSpentKg>0)||!Number.isFinite(seconds)||seconds<=0||seconds>since+1e-8||!Number.isFinite(attackKg)||attackKg<=0)return {ok:false,reason:'The exact paid, observed local pursuit or surviving native target is unavailable.'};
 const actualAttack=Math.min(attackKg,r.assaultKg+r.infiltrationKg*1.4+r.defenseKg*.35);if(!(actualAttack>0))return {ok:false,reason:'No attacking tissue survives in this exact escrow.'};
 o.nativeClashAt=s.elapsed;
 const nativeOperation=find(s.forces.operations,g.operationId),supportOwner=nativeOperation&&active(nativeOperation)&&nativeOperation.groupIds.includes(g.id)?nativeOperation:g,key=supportOwner===g?'biomass':'support',demand=operationSupplyRate([g])*seconds,paid=Math.min(supportOwner[key],demand);supportOwner[key]-=paid;
 // Native operation supply was already charged when it left its real bank.
 // Consume its escrow here, but never charge that same bank a second time.
 const fraction=demand?paid/demand:1,defense=strength(g)*fraction,counterattackKg=defense*35*.0012*seconds,capitalBefore=sum(g.capital),supplyBefore=g.biomass;
 const boundedPressure=.5*seconds/PLANETARY_WAR_RULES.pursuitEngagementSeconds/Math.sqrt(Math.max(1,bodies(g))),pressure=Math.min(boundedPressure,seconds*.003*(actualAttack/35)/Math.max(1,defense));
 damage(s,[g],pressure);const lostCapitalKg=capitalBefore-sum(g.capital);let lostSupplyKg=supplyBefore-g.biomass;
 cleanGroups(s);s.creatures=groupTotals(s);
 if(nativeOperation&&active(nativeOperation)&&!nativeOperation.groupIds.length){const abandoned=nativeOperation.support;if(abandoned>0){loss(s,g,abandoned);nativeOperation.support=0;lostSupplyKg+=abandoned;}conclude(s,nativeOperation,'lost',api,'Its last actual formation was destroyed by the supplied local pursuit.',true);}
 return {ok:true,counterattackKg,lostCapitalKg,lostSupplyKg,supplySpentKg:paid,remainingCapitalKg:sum(g.capital)};
}
function cleanGroups(s) {
  const removed = new Set(s.forces.groups.filter(g => !g.capital.length).map(g => g.id));
  for(const j of [...(s.forces.molting?.jobs||[])])if(removed.has(j.groupId))cancelMolt(s,j.id);
  s.forces.groups = s.forces.groups.filter(g => g.capital.length);
  for (const o of s.forces.operations) o.groupIds = o.groupIds.filter(id => !removed.has(id));
  for (const job of [...(s.forces.refits || [])]) if (removed.has(job.groupId)) abandonAdaptation(s, job, {}, 'lost with its group');
}
function conclude(s, o, status, api, message = '', combatRetreat = false, negotiated = false) {
  if (!active(o)) return;
  for(const j of [...(s.forces.molting?.jobs||[])])if(j.operationId===o.id)cancelMolt(s,j.id);
  const sourceSupported = supportHeld(s, o, api);
  if(o.communityRoute&&status==='withdrawn'&&o.status!=='returning'&&sourceSupported&&o.support>0&&responseReturn(s,o,message))return;
  // Arrival alone is not combat, and conquest progress is not the only proof
  // of resistance: a strong defense can destroy every invader at zero progress.
  // Only combat/supply outcomes may earn credit, never cancellation or diplomacy.
  const repelled = combatRetreat && o.actorId === 'mother' && o.status === 'fighting'
    && sourceSupported && siteAt(s, o.targetId)?.owned && (o.progress > 0 || o.losses > 0)
    && !(s.late.mother.parley && s.late.mother.paid >= 500 && !s.late.mother.opposed);
  o.status = status; o.reason = message;
  const source = siteAt(s, o.sourceId), returning = status !== 'won' || !!o.coalitionId || o.actorId !== 'player' && ['sever','organ','clearance'].includes(o.kind);
  const gs = o.groupIds.map(id => find(s.forces.groups, id)).filter(Boolean);
  for (const g of gs) {
    g.operationId = null;
    // Unused supply travels with surviving bodies; it cannot teleport to a lost source.
    const share = o.support / Math.max(1, gs.length);
    if(o.sourceKind==='marine'&&status==='won'&&siteAt(s,o.targetId)?.owned)siteAt(s,o.targetId).biomass+=share;else g.biomass += share;
    if (!returning) continue;
    if (o.sourceKind === 'ark' && sourceSupported) {
      const a=vesselBodyFor(s,o.vesselId),hold=vesselHold(s,o.vesselId||'vessel-1');
      if(a&&hold.free>=sum(g.capital)+g.biomass){g.location={kind:'ark',vesselId:o.vesselId||'vessel-1'};continue;}
    }
    if (g.location.kind === 'travel') {
      const v = g.location; if (!(o.kind === 'raid' && v.to === o.sourceId && sourceSupported)) g.location = { kind: 'travel', from: v.from, to: v.from, duration: Math.max(1, v.progress), progress: 0 };
    } else if (g.location.kind === 'site' && g.location.siteId !== o.sourceId && source && siteAt(s, g.location.siteId)?.neighbors.includes(source.id) && sourceSupported) {
      g.location = { kind: 'travel', from: g.location.siteId, to: source.id, progress: 0, duration: o.conventionalTransport?.duration || groupTravelDuration(g) };
    }
  }
  if (!gs.length && o.actorId === 'player') s.stats.lost += o.support;
  if (!gs.length && ['sibling', 'mother'].includes(o.actorId)) actor(s, o.actorId).lost = (actor(s, o.actorId).lost || 0) + o.support;
  o.support = 0;
  if (repelled) s.late.mother.repelled++;
  if (o.actorId === 'directorate' && status !== 'won' && !negotiated) { s.stats.assaultsSurvived++; s.actors.directorate.defeated = true; }
  note(s, api, `${actorName(o.actorId)}: ${o.kind} at ${siteAt(s, o.targetId)?.name || o.targetId} ${status === 'won' ? 'is complete' : 'ends in withdrawal'}. ${message}`, status === 'won' && o.actorId === 'player' ? 'story' : 'warning');
}
/** A paid, exact objective may request withdrawal; ordinary return/supply rules
 * still own the material. This never awards combat or conquest credit. */
export function withdrawNegotiatedOperation(s, operationId, conflictId, api = {}) {
  const c = s.evolutionConflicts?.records.find(c => c.id === conflictId), o = s.forces.operations.find(o => o.id === operationId);
  if (!c || c.kind !== 'nursery' || c.approach !== 'truce' || c.status !== 'proving' || c.truceUntil <= s.elapsed ||
      !c.receipts.some(r => r.action === 'diplomatic-gift' && r.amount === 60 && r.referenceId === c.evidenceId) ||
      !o || !active(o) || o.actorId === 'player' || o.actorId !== c.actorId || o.kind === 'defend' || o.targetId !== c.siteId)
    return no('This exact operation has no paid, accepted local ceasefire.');
  conclude(s, o, 'withdrawn', api, `An agreed local pause protects the nursery at ${siteAt(s, c.siteId).name}.`, false, true);
  return ok('The surviving formations return with their actual unused support.');
}
/** Exact theater-owned discharge after a won secure operation. The material
 * is already carried by real survivors; this transfers it locally, never from
 * a remote source or an invented reward. The owner receipt closes replay. */
export function contestedStrategyDischarge(s,{planId,operationId,amount=30}={}) {
  const j=s.contestedStrategy?.operations?.find(x=>x.id===planId),o=s.forces?.operations?.find(x=>x.id===operationId);
  const target=siteAt(s,j?.targetId);
  if(s.ending||amount!==30||!j||j.objective!=='tribute'||j.status!=='objective'||j.termsDelivered!==0||j.termsJobId!==null||j.operationId!==operationId||
    !o||o.actorId!=='player'||o.kind!=='secure'||o.status!=='won'||o.targetId!==j.targetId||o.sourceId!==j.sourceId||!target?.owned||target.ruined||
    !Array.isArray(j.groupIds)||!j.groupIds.length||JSON.stringify(j.groupIds.filter(id=>find(s.forces.groups,id)).sort())!==JSON.stringify([...o.groupIds].sort()))return no('Only this completed tribute approach may unload its surviving supply at the captured place.');
  const groups=j.groupIds.map(id=>find(s.forces.groups,id)).filter(Boolean);
  if(!groups.length||groups.some(g=>g.actorId!=='player'||!g.capital.length||!local(g,j.targetId)||!available(s,g))||sum(groups.map(g=>g.biomass))+1e-8<amount)return no('The actual local survivors no longer carry the thirty biomass needed for civic terms.');
  let remaining=amount;for(const g of groups){const paid=Math.min(g.biomass,remaining);g.biomass-=paid;remaining-=paid;}
  target.biomass+=amount;j.termsDelivered=amount;return ok('Surviving formations unload thirty biomass here for the existing civic terms work.');
}
function opposition(s, o, api) {
  const target = siteAt(s, o.targetId), gs = s.forces.groups.filter(g => g.actorId !== o.actorId && !alliedToOperation(s,o,g.actorId,api) && local(g, target.id));
  if (o.actorId !== 'player' && target.owned) return Math.max(0, api.defenseAt?.(s, target) ?? (groupEffects(s, target).defense + distributedBodyOperatingCount(s,target,'shell') * 3));
  if (target.owner === 'sibling' && api.siblingDefense) return api.siblingDefense(s, target.id);
  const holders = stellarControlActors(s, target);
  const guard = gs.filter(g => g.actorId === target.owner || coalitionGuard(s,g,target.owner,target.id,api) || g.actorId === 'mother' && target.lineage || holders.includes(g.actorId)).reduce((n, g) => n + strength(g), 0);
  if ((target.lineage || holders.includes('mother')) && !target.owned && api.motherDefense) return guard + api.motherDefense(s, target.id);
  const civil = target.owner && target.administration !== 'rule' ? 1 + target.industry * .1 : target.lineage && !target.owned ? 8 : 0;
  return guard + (civil + (api.institutionsEffects?.(s, target)?.defense || 0)) * Math.max(.1, target.health ?? 1);
}
/** Read-only pre-click evidence, from the same native combat terms as the tick.
 * Presence gives current local opposition; a remote target remains an estimate. */
export function operationPreview(s,options={},api={}){
  const spec={actorId:'player',support:40,withdrawAt:.35,...options,kind:options.kind||options.id},target=siteAt(s,spec.siteId),reason=!target||!siteAt(s,spec.sourceId)?'Choose an actual support region and target.':operationReason(s,spec,api);
  const gs=(Array.isArray(spec.groupIds)?spec.groupIds:[]).map(id=>find(s.forces.groups,id)).filter(Boolean),attack=sum(gs.map(strength));
  const observed=!!target&&s.forces.groups.some(g=>g.actorId==='player'&&g.capital.length&&local(g,target.id));
  const defense=!target?null:observed?opposition(s,{...spec,targetId:target.id},api):target.discovered?(target.owner?1+target.industry*.1:target.lineage&&!target.owned?8:0):null;
  const supplyRate=operationSupplyRate(gs),ratio=defense===null?null:attack/Math.max(1,defense),progressRate=defense===null?null:combatProgressRate(attack,defense);
  const holding=observed&&spec.kind==='secure'?regionalOccupationSupport(s,target):null,selectedReadyCapital=sum(gs.filter(g=>g.readiness>=.75&&g.biomass>0).map(g=>sum(g.capital)*g.readiness));
  const occupation=holding?{requiredCapital:holding.requiredCapital,requiredForceCapital:holding.requiredForceCapital,requiredDefense:holding.required,selectedReadyCapital,selectedDefense:attack,understrength:selectedReadyCapital+1e-7<holding.requiredForceCapital||attack+1e-7<holding.required}:null;
  return {ok:!reason,reason,hiddenBodyFinding:target&&spec.actorId==='player'?api.returnedHiddenBodyFinding?.(s,target.id)||null:null,occupation,attack,opposition:defense,oppositionIsEstimate:!observed,support:spec.support,supplyRate,supplySeconds:supplyRate>0?spec.support/supplyRate:null,ratio,progressRate,minimumSeconds:progressRate>0?120/progressRate:null,withdrawAt:spec.withdrawAt,warning:'Current strength is not a victory guarantee: casualties, readiness, reinforcements and supply change during the fight.'};
}
function alreadySecured(s, o, site) {
  if (o.kind !== 'secure') return false;
  if (o.actorId === 'player') return site.owned && site.administration === 'rule' && s.forces.occupations.some(x => x.siteId === site.id && x.actorId === 'player');
  if (site.owned) return false;
  if (o.actorId !== 'mother') return site.owner === o.actorId;
  return site.lineage || stellarControlActors(s, site).includes('mother');
}
export function livingConflictStandingGuardReason(s,p,api={}){
 const plan=s.livingConflict?.plans.find(x=>x.id===p.planId),o=s.forces?.operations.find(x=>x.id===p.operationId),e=s.livingConflict?.observations.find(x=>x.id===plan?.observationId),source=siteAt(s,p.sourceId);
 if(!plan||!['strike','interdict','clearance','rescue'].includes(plan.kind)||plan.actorId!==p.actorId||p.actorId==='player'||plan.sourceId!==p.sourceId||plan.siteId!==p.targetId||plan.status!=='ready'||plan.resultId!==null||plan.endedAt!==null||plan.progress!==plan.duration||plan.cost!==({strike:35,interdict:40,clearance:55,rescue:30}[plan.kind])||!e||e.actorId!==p.actorId||e.siteId!==p.targetId)return 'Only this actual paid, completed local human preparation can request a guard reassignment.';
 if(!o||o.kind!=='defend'||o.status!=='holding'||o.actorId!==p.actorId||o.sourceId!==p.sourceId||o.targetId!==p.sourceId||o.sourceKind!=='site'||!sourceHeld(s,p.actorId,source,api)||o.livingObjectiveId||(s.livingConflict?.objectives||[]).some(j=>j.operationIds.includes(o.id)))return 'Choose only this actor’s unbound local standing defense.';
 if(!Array.isArray(p.groupIds)||!p.groupIds.length||JSON.stringify([...p.groupIds].sort())!==JSON.stringify([...o.groupIds].sort()))return 'The exact standing formation changed.';
 if(p.groupIds.some(id=>{const g=find(s.forces.groups,id);return !g||g.actorId!==p.actorId||g.operationId!==o.id||!local(g,p.sourceId)||g.readiness<.35||!g.capital.length||reservationAssignment(s,g)||projectAssignment(s,g)||refitAssignment(s,g);}))return 'A named formation is unavailable, elsewhere, or reserved for another duty.';
 if(s.forces.operations.some(x=>x.id!==o.id&&x.actorId!==p.actorId&&active(x)&&x.targetId===p.sourceId)||s.forces.groups.some(g=>g.actorId!==p.actorId&&g.location.kind==='travel'&&g.location.to===p.sourceId))return 'An actual incoming threat still requires this local guard.';
 if((s.civicPowers?.charters||[]).some(c=>c.siteId===p.sourceId&&c.status==='active')||(s.evolutionConflicts?.records||[]).some(c=>c.operationId===o.id&&c.status==='proving'))return 'An existing local protection commitment still needs this guard.';
 for(const owner of [s.humanAgendas,s.institutions,s.hungerIncorporation,s.campaignResidents])for(const list of Object.values(owner||{}))if(Array.isArray(list)&&list.some(j=>j&&[j.siteId,j.sourceId].includes(p.sourceId)&&['preparing','building','ready','moving'].includes(j.status)&&['evacuate','evacuation','shelter_evacuation'].includes(j.kind)))return 'A real civilian departure still needs the source guard.';
 return '';
}
export function livingConflictReleaseStandingGuard(s,p,api={}){const reason=livingConflictStandingGuardReason(s,p,api);if(reason)return no(reason);const o=s.forces.operations.find(o=>o.id===p.operationId);conclude(s,o,'withdrawn',api,'The same paid local force is reassigned after its original protective duties were checked.',false,true);return ok();}
/** Reassign only a safe, unbound local standing guard to a signed coalition
 * duty. Read-only preflight uses the exact surviving capital and unused supply;
 * the real release and new dispatch still run their ordinary native ledgers. */
export function humanCoalitionStandingGuardQuote(s,p,api={}){
 const reason=message=>({ok:false,reason:message});
 if(!['defend','escort','contain'].includes(p.kind)||p.actorId==='player'||!api.humanCoalitionAllies?.(s,p.actorId,p.receivingActorId,{coalitionId:p.coalitionId,siteId:p.targetId,purpose:p.kind}))return reason('An active exact coalition duty is required.');
 const o=s.forces?.operations.find(o=>o.actorId===p.actorId&&o.kind==='defend'&&o.status==='holding'&&o.sourceKind==='site'&&o.sourceId===p.sourceId&&o.targetId===p.sourceId&&!o.coalitionId&&!o.livingObjectiveId);
 if(!o||!sourceHeld(s,p.actorId,siteAt(s,p.sourceId),api)||(s.livingConflict?.objectives||[]).some(j=>j.operationIds.includes(o.id))||(s.evolutionConflicts?.records||[]).some(c=>c.operationId===o.id&&c.status==='proving'))return reason('No unbound local standing guard can be reassigned.');
 const gs=o.groupIds.map(id=>find(s.forces.groups,id));
 if(!gs.length||gs.some(g=>!g||g.actorId!==p.actorId||g.operationId!==o.id||!local(g,p.sourceId)||g.readiness<.35||!g.capital.length||reservationAssignment(s,g)||projectAssignment(s,g)||refitAssignment(s,g)))return reason('The standing guard has another physical commitment.');
 if(s.forces.operations.some(x=>x.id!==o.id&&x.actorId!==p.actorId&&active(x)&&x.targetId===p.sourceId&&!api.humanCoalitionAllies?.(s,p.actorId,x.actorId,{coalitionId:p.coalitionId,siteId:p.sourceId,purpose:'defend'}))||s.forces.groups.some(g=>g.actorId!==p.actorId&&g.location.kind==='travel'&&g.location.to===p.sourceId))return reason('An actual incoming threat still needs this guard.');
 if((s.civicPowers?.charters||[]).some(c=>c.siteId===p.sourceId&&c.status==='active'))return reason('The existing local protection charter still needs this guard.');
 for(const owner of [s.humanAgendas,s.institutions,s.hungerIncorporation,s.campaignResidents])for(const list of Object.values(owner||{}))if(Array.isArray(list)&&list.some(j=>j&&[j.siteId,j.sourceId].includes(p.sourceId)&&['preparing','building','ready','moving'].includes(j.status)&&['evacuate','evacuation','shelter_evacuation'].includes(j.kind)))return reason('An actual civilian departure still needs this guard.');
 const preview={...s,forces:structuredClone(s.forces)},prior=preview.forces.operations.find(x=>x.id===o.id);prior.status='withdrawn';prior.support=0;
 for(const id of o.groupIds){const g=find(preview.forces.groups,id);g.operationId=null;g.biomass+=o.support/o.groupIds.length;}
 const quote=api.humanCoalitionDispatchQuote?.(preview,p);
 return quote?.ok?{ok:true,operationId:o.id,quote}:reason(quote?.reason||'The exact new coalition duty cannot be funded or routed.');
}
export function releaseHumanCoalitionStandingGuard(s,p,operationId,api={}){
 const q=humanCoalitionStandingGuardQuote(s,p,api);if(!q.ok||q.operationId!==operationId)return no(q.reason||'The exact standing guard changed.');
 const o=find(s.forces.operations,operationId);conclude(s,o,'withdrawn',api,'The same paid standing guard takes a new signed coalition duty; its surviving bodies and unused supply remain with its own institution.',false,true);return ok();
}
export function withdrawLivingConflictOperation(s,operationId,objectiveId,reason,api={}){
 const o=s.forces?.operations.find(o=>o.id===operationId),j=s.livingConflict?.objectives.find(j=>j.id===objectiveId);
 if(!o||!active(o)||o.actorId==='player'||!j||j.status!=='active'||!j.operationIds.includes(o.id)||j.actorId!==o.actorId||j.sourceId!==o.sourceId||j.targetId!==o.targetId)return no('The exact active human objective binding is unavailable.');
 conclude(s,o,'withdrawn',api,reason,false,true);return active(o)?no('The native operation remains active.'):ok();
}
function capture(s, o, api) {
  if (o.kind === 'raid') { const r = api.swarmRaidCapture?.(s,o,api); if (!r?.ok) { conclude(s,o,'withdrawn',api,r?.message || 'The bounded raid can no longer capture this population.'); return; } if(r.fieldProcessing){o.status='feeding';return;} o.status='returning'; if(r.fleetLoading)return; for (const id of o.groupIds) { const g=find(s.forces.groups,id); if(g)g.location={kind:'travel',from:o.targetId,to:o.sourceId,progress:0,duration:groupTravelDuration(g)}; } return; }
  if(o.coalitionId){const reason=coalitionOperationReason(s,o,api);conclude(s,o,reason?'withdrawn':'won',api,reason||'The bounded coalition duty is complete. The host keeps authority and every survivor retains its original command.');return;}
  const objective=api.livingConflictResolveOperation?.(s,o,api);if(objective?.handled){conclude(s,o,objective.ok?'won':'withdrawn',api,objective.message);return;}
  const site = siteAt(s, o.targetId);
  if (alreadySecured(s, o, site)) { conclude(s, o, 'won', api, 'The target is already secured. These bodies reinforce it without changing its existing authority or occupation history.'); return; }
  if (o.kind === 'contest') {
    if (!disruptContestProject(s, site.id, o.targetProjectId, api)) { conclude(s, o, 'withdrawn', api, 'The original project is no longer present.'); return; }
    conclude(s, o, 'won', api, 'The specific committed project loses its support. The residents and industry remain.'); return;
  }
  if (o.kind === 'defend') { conclude(s, o, 'won', api, 'The assigned defense interval is complete.'); return; }
  if (o.actorId === 'player') {
    const previousOwner = site.owner;
    o.civicCapture={previousOwner,at:s.elapsed};
    site.owned = true; site.discovered = true; site.owner = null; site.administration = 'rule'; site.health = Math.max(.35, site.health || 1); site.ruined = false;
    s.forces.occupations = s.forces.occupations.filter(x => x.siteId !== site.id);
    s.forces.occupations.push({ siteId: site.id, actorId: 'player', previousOwner, resistance: 35, establishedAt: s.elapsed });
    conclude(s, o, 'won', api, 'Its residents and productive industry remain. Control now depends on a local garrison.');
  } else {
    const population = site.population, industry = site.industry;
    if (site.owner === 'sibling') { if (!api.siblingLoseSite) { conclude(s, o, 'withdrawn', api, 'The sibling loss handler is unavailable.'); return; } api.siblingLoseSite(s, site.id, api); }
    if (site.owned && api.loseBranch) api.loseBranch(s, site, false, `${actorName(o.actorId)} military operation`);
    else if (site.owned) { loseSiteGroups(s, site.id, api); site.owned = false; site.core = false; site.biomass = 0; }
    site.population = population; site.industry = industry;
    if (o.actorId !== 'mother') site.owner = o.actorId;
    delete site.administration;
    invalidatePlanetaryNamedControl(s,site.id,{destroyGarrison:true});
    s.forces.occupations = s.forces.occupations.filter(x => x.siteId !== site.id);
    conclude(s, o, 'won', api, 'The defending anatomy loses control. Civilian society and its industry remain.');
  }
}

function tickGroups(s, forecast, dt, api) {
  for (const g of s.forces.groups) {
    if (g.operationId) continue; // A committed operation pays this group's entire field supply.
    const d = form(g.formId), count = bodies(g);
    if (g.location.kind === 'site') {
      const site = siteAt(s, g.location.siteId);
      const daughter = daughterAt(s,site)?.id===g.actorId;
      if (g.actorId === 'sibling' && sourceHeld(s, 'sibling', site, api)) {
        const factor = api.siblingMaintenanceFactor?.(s, site.id) ?? 0;
        g.readiness = clamp(g.readiness + (factor >= .999 ? .003 : -.006 * (1 - factor)) * dt, .05, 1); continue;
      }
      if ((g.actorId === 'player' && playerSite(s,site,api) || daughter) && site.owned && !forceRecoveryFieldGroup(s,g)) {
        const factor = forecast?.siteRates?.[site.id]?.maintenanceFactor ?? 0;
        g.readiness = clamp(g.readiness + (factor >= .999 ? .003 : -.006 * (1 - factor)) * dt, .05, 1);
        continue;
      }
      if (g.actorId !== 'player' && sourceHeld(s, g.actorId, site, api)) {
        const bank = actor(s, g.actorId), cost = groupUpkeep(g) * .005 * dt, paid = Math.min(bank?.biomass || 0, cost);
        if (bank) { bank.biomass -= paid; bank.spent = (bank.spent || 0) + paid; }
        g.readiness = clamp(g.readiness + (paid + 1e-9 >= cost ? .003 : -.004) * dt, .05, 1); continue;
      }
    }
    const demand = (g.location.kind === 'travel' ? .04 * count * groupModifiers(g).field : .01 * groupUpkeep(g)) * dt;
    let paid = Math.min(g.biomass, demand); g.biomass -= paid;
    if (g.location.kind === 'ark' && paid < demand) { const a=vesselBodyFor(s,g.location.vesselId);if(a?.built){const extra=Math.min(a.biomass,demand-paid);a.biomass-=extra;paid+=extra;} }
    if (g.actorId === 'player') s.stats.spent += paid;
    else if (g.actorId === 'sibling') s.sibling.spent += paid;
    if (paid + 1e-9 < demand) damage(s, [g], .003 * dt); else g.readiness = Math.min(1, g.readiness + .001 * dt);
    if (g.location.kind === 'travel') {
      const v = g.location; v.progress = Math.min(v.duration, v.progress + (paid + 1e-9 >= demand ? dt : dt * .2));
      if (v.progress >= v.duration) { for(const p of s.forces.coordination?.sequences||[])for(const x of p.steps){const r=x.receipt;if(x.status==='working'&&r?.owner==='forces'&&r.action==='group-move'&&r.groupId===g.id&&r.fromId===v.from&&r.toId===v.to&&r.duration===v.duration&&r.arrivedAt===null)r.arrivedAt=s.elapsed;} g.location = { kind: 'site', siteId: v.to }; if (g.actorId === 'player') note(s, api, `${d.name} reaches ${siteAt(s, v.to).name}. Its carried reserve is ${g.biomass.toFixed(1)} biomass.`); }
    }
  }
}

function tickOperations(s, forecast, dt, api) {
  // Construction, shared work, and operations consume one opening attention
  // allocation. A lost cortex cannot leave two systems using the same slot.
  let free = Number.isFinite(forecast.operationAttentionAvailable) ? forecast.operationAttentionAvailable : api.attention ? Math.max(0, api.attention(s) - (s.projects || []).reduce((n, p) => n + p.attention, 0)) : Infinity;
  const overextended=!!api.allowAttentionOverextension?.(s),playerDemand=sum(s.forces.operations.filter(o=>active(o)&&o.actorId==='player').map(o=>o.attention)),sharedFraction=overextended&&playerDemand?clamp(free/playerDemand,0,1):1;
  for (const o of s.forces.operations.filter(active)) {
    const coalitionReason=coalitionOperationReason(s,o,api);if(coalitionReason){conclude(s,o,'withdrawn',api,coalitionReason);continue;}
    const treatyReason=api.contestedStrategyOperationReason?.(s,o);if(treatyReason){conclude(s,o,'withdrawn',api,treatyReason);continue;}
    const objectiveReason=api.livingConflictOperationReason?.(s,o,api);if(objectiveReason){conclude(s,o,'withdrawn',api,objectiveReason);continue;}
    const gs = o.groupIds.map(id => find(s.forces.groups, id)).filter(Boolean), source = siteAt(s, o.sourceId), target = siteAt(s, o.targetId);
    if (!gs.length) { conclude(s, o, 'lost', api, 'No assigned body remains.', true); continue; }
    if (o.kind!=='raid' && alreadySecured(s, o, target)) { conclude(s, o, 'won', api, 'The target is already secured. These bodies reinforce it without changing its existing authority or occupation history.'); continue; }
    if(o.communityRoute&&o.status!=='returning'){const routeReason=communityForceRouteReason(s,o,false);if(routeReason){responseReturn(s,o,routeReason);continue;}}
    if (!supportHeld(s, o, api)) { conclude(s, o, 'withdrawn', api, o.sourceKind === 'ark' ? 'The supporting ark has left or been lost.' : 'The support region has been lost.'); continue; }
    if (o.actorId === 'player' && (authority(s, source, api) || authority(s, target, api))) { conclude(s, o, 'withdrawn', api, 'A daughter now holds decision authority in this theater.'); continue; }
    if (o.actorId === 'mother' && s.late.mother.parley && s.late.mother.paid >= 500 && !s.late.mother.opposed) { conclude(s, o, 'withdrawn', api, 'A funded parley suspends the intervention.'); continue; }
    if (o.kind === 'contest') { const project = contestProjectAt(s, target.id, api, o.targetProjectId); if (!project || project.id !== o.targetProjectId) { conclude(s, o, 'withdrawn', api, 'The specific project has completed or disappeared; the operation cannot retarget silently.'); continue; } }
    const standing = !o.coalitionId && o.kind === 'defend' && !!s.campaign.factions[o.actorId];
    const threatened = s.forces.operations.some(other => active(other) && other.actorId !== o.actorId && !alliedToOperation(s,o,other.actorId,api) && other.kind !== 'defend' && other.targetId === o.targetId);
    const colonialEffects = o.actorId !== 'player' ? api.colonyHumanOperationEffects?.(s,o.id) : null;
    const supplyCostFactor = colonialEffects?.supplyCostFactor === 1.5 ? 1.5 : 1;
    const commandFactor = colonialEffects?.commandFactor === .5 ? .5 : 1;
    const supplyRate = operationSupplyRate(gs,standing,threatened) * supplyCostFactor;
    if (standing) {
      const bank = actor(s, o.actorId), replenishment = Math.min(bank?.biomass || 0, Math.max(0, Math.min(o.initialSupport, supplyRate * dt * 30) - o.support));
      if (replenishment) { bank.biomass -= replenishment; bank.spent += replenishment; o.support += replenishment; }
    }
    const paid = Math.min(o.support, supplyRate * dt); o.support -= paid;
    if (o.actorId === 'player') s.stats.spent += paid;
    if (paid + 1e-8 < supplyRate * dt) { conclude(s, o, 'withdrawn', api, 'Its committed supply is exhausted.', true); continue; }
    const remaining = gs.reduce((n, g) => n + sum(g.capital), 0), readiness = gs.reduce((n, g) => n + g.readiness, 0) / gs.length;
    if (remaining < o.initialCapital * o.withdrawAt || readiness < .2) { if(responseReturn(s,o,'The acceptable-loss threshold was reached; surviving bodies retrace their physical route.'))continue; conclude(s, o, 'withdrawn', api, 'The acceptable-loss or minimum-readiness threshold is reached.', true); continue; }
    if (o.actorId === 'player' && !overextended && free < o.attention) { o.reason = 'Waiting for two attention; field supply is still consumed.'; continue; }
    const attentionFactor=o.actorId==='player'?sharedFraction:1,workDt=dt*attentionFactor*commandFactor;
    if (o.actorId === 'player') free = Math.max(0,free-o.attention*attentionFactor);
    o.reason = attentionFactor<1?'Shared attention is stretched; this paid formation works more slowly while consuming its full field supply.':'';
    if (o.status === 'returning') {
      if(o.communityRoute){if(responseMovement(s,o,gs,workDt))conclude(s,o,'withdrawn',api,o.communityRoute.retreatReason||'The supplied response returns to its civic source.');continue;}
      if(api.swarmRaidMovement?.(s,o,workDt,api)===false)continue;
      const cut=api.livingConflictConnectionReason?.(s,o.targetId,o.sourceId); if(cut){o.reason=cut;continue;}
      for(const g of gs)if(g.location.kind==='travel'){const v=g.location;v.progress=Math.min(v.duration,v.progress+workDt);if(v.progress>=v.duration)g.location={kind:'site',siteId:v.to};}
      if(gs.every(g=>local(g,o.sourceId))){const result=api.swarmRaidArrive?.(s,o,api);conclude(s,o,result?.ok?'won':'withdrawn',api,result?.message||'The raid convoy returned.');}
      continue;
    }
    if (o.status === 'moving') {
      if(o.communityRoute){if(responseMovement(s,o,gs,workDt))o.status='fighting';continue;}
      if(api.swarmRaidMovement?.(s,o,workDt,api)===false)continue;
      for (const g of gs) if (g.location.kind === 'travel') { const v = g.location; v.progress = Math.min(v.duration, v.progress + workDt); if (v.progress >= v.duration) g.location = { kind: 'site', siteId: v.to }; }
      if (gs.every(g => local(g, target.id))) o.status = o.kind === 'defend' ? 'holding' : 'fighting';
      continue;
    }
    if (o.status === 'holding' && standing) { o.progress = Math.min(o.duration, o.progress + workDt); o.reason = threatened ? 'Standing defense responds to the located threat; actual field supply is funded.' : 'Standing defense maintained at peacetime supply cost. No repeated assignment charge.'; continue; }
    if (o.status === 'holding') { o.progress = Math.min(o.duration, o.progress + workDt); if (o.progress >= o.duration) capture(s, o, api); continue; }
    const attack = gs.reduce((n, g) => n + strength(g)*formationOffenseFactor(s,g), 0)*attentionFactor, defense = opposition(s, o, api);
    const holders = stellarControlActors(s, target);
    const defenders = s.forces.groups.filter(g => g.actorId !== o.actorId && !alliedToOperation(s,o,g.actorId,api) && local(g, target.id) && (g.actorId === 'player' || g.actorId === daughterAt(s,target)?.id || g.actorId === target.owner || coalitionGuard(s,g,target.owner,target.id,api) || g.actorId === 'mother' && target.lineage || holders.includes(g.actorId)));
    damage(s, gs, dt * .003 * (defense / Math.max(1, attack)),true);
    damage(s, defenders, dt * .003 * (attack / Math.max(1, defense)),true);
    const planetaryGuard=o.actorId!=='player'&&target.owned?regionalPlanetaryGarrison(s,target):null;
    if(planetaryGuard?.eligible&&planetaryGuard.defenseKg>0)damagePlanetaryCombatTissue(s,planetaryGuard.reservationId,{defenseKg:Math.min(planetaryGuard.defenseKg,planetaryGuard.defenseKg*dt*.003*attack/Math.max(1,defense)/Math.max(1,planetaryGuard.armorFactor||1))});
    if (defense > 0 && target.owned) target.health = Math.max(.1, (target.health ?? 1) - dt * .0004 * attack / Math.max(1, defense));
    // Soldiers sent to a first body cut it apart as they work. A braced body gives them nothing.
    if(o.communityRoute&&target.owned&&(s.campaign?.act||1)===1&&attack/Math.max(1,defense)>=.4){const torn=Math.min(target.biomass,target.biomass*.012*workDt);target.biomass-=torn;s.stats.lost=(s.stats.lost||0)+torn;}
    if(o.status==='feeding'){const result=api.swarmRaidFieldTick?.(s,o,workDt,api);if(!result?.ok){conclude(s,o,'withdrawn',api,result?.message||'The mobile processor stopped.');continue;}if(result.done){o.status='returning';for(const g of gs)g.location={kind:'travel',from:o.targetId,to:o.sourceId,progress:0,duration:groupTravelDuration(g)};}continue;}
    const ratio = attack / Math.max(1, defense);
    if (ratio >= .4) o.progress = Math.min(o.duration, o.progress + workDt * combatProgressRate(attack,defense));
    else o.reason = 'The defenders hold the objective. Losses continue until withdrawal.';
    if (o.progress >= o.duration) capture(s, o, api);
  }
}

function invalidatePlanetaryNamedControl(s,siteId,{destroyGarrison=false}={}) {
  const record=s.planetaryTheaters?.namedSites?.[siteId],independent=planetaryNamedGarrison(s,siteId);
  // A separately supplied regional occupation survives metabolic failure of
  // the tiny native body. Actual conquest/defeat still destroys its escrow.
  if(!destroyGarrison&&record?.controlOrigin==='planetary'&&independent.arrived&&independent.supplied)return;
  if(record?.controlled)controlPlanetaryNamedSite(s,siteId,{theaterId:record.theaterId,operationId:record.controlOperationId||`native-loss-${siteId}`,controlled:false});
  if(destroyGarrison){const g=planetaryNamedGarrison(s,siteId);if(g.reservationId){damagePlanetaryCombatTissue(s,g.reservationId,{defenseKg:g.defenseKg});consumePlanetaryCombatFuel(s,g.reservationId,g.fuelKg);settlePlanetaryCombatTissue(s,g.reservationId);}}
}
function occupationNeed(s,site) { return regionalOccupationRequirement(s,site); }
function tickOccupations(s, dt, api) {
  for(const r of Object.values(s.planetaryTheaters?.namedSites||{})){
    if(reconcilePlanetaryNativeNamedControl(s,r.siteId))continue;
    const site=siteAt(s,r.siteId);
    if(r.controlled&&(!site?.owned||site.administration!=='rule'||r.controlOrigin==='native'&&!nativeNamedControl(s,site)))invalidatePlanetaryNamedControl(s,r.siteId);
  }
  for (const o of [...s.forces.occupations]) {
    const site = siteAt(s, o.siteId);
    if (!site.owned || site.administration !== 'rule') { invalidatePlanetaryNamedControl(s,site.id);s.forces.occupations = s.forces.occupations.filter(x => x !== o); continue; }
    const garrison = groupEffects(s, site, o.actorId).defense, required = occupationNeed(s,site),support=regionalOccupationSupport(s,site,{actorId:o.actorId});
    o.resistance = clamp(o.resistance + ((support.scaled?support.supplied:garrison >= required) ? -.04 : .08 * (support.scaled?Math.max(.05,1-Math.min(garrison/required,support.localCapital/Math.max(1,support.requiredCapital),support.forceCapital/Math.max(1,support.requiredForceCapital))):1-garrison/required)) * dt, 0, 100);
    if (o.resistance < 100) continue;
    const population = site.population, industry = site.industry;
    api.loseBranch?.(s, site, false, 'resistance to an unsupported occupation');
    invalidatePlanetaryNamedControl(s,site.id,{destroyGarrison:true});
    // A former civic claim can survive occupation. A destroyed independent
    // organism cannot: siblingLoseSite already removed its actual body and
    // holding. Only a later real reconquest may establish that owner again.
    site.owned = false; site.owner = o.previousOwner === 'sibling' ? null : o.previousOwner; delete site.administration; site.population = population; site.industry = industry;
    s.forces.occupations = s.forces.occupations.filter(x => x !== o);
    note(s, api, `Your garrison can no longer hold ${site.name}. ${population > 0 ? 'Its surviving residents are no longer under your occupation.' : site.owner ? 'The former regional claim remains, but no residents are restored.' : 'The ground is left unheld; no residents or independent body return.'}`, 'warning');
  }
}

function recruit(s, actorId, source, formId, api) {
  const bank = actor(s, actorId), d = form(formId);
  if(!d||d.emergenceOnly)return null;
  if(d&&humanFrontRecruitReason(s,actorId,source,d.cost))return null;
  if (!bank || bank.biomass < d.cost + 45 || s.forces.groups.length >= NATIVE_GROUP_RECORD_LIMIT) return null;
  bank.biomass -= d.cost; bank.spent = (bank.spent || 0) + d.cost;
  const g = addGroup(s, { actorId, formId, capital: [d.cost], siteId: source.id, readiness: .6 });
  if (source.discovered) note(s, api, `${actorName(actorId)} commits ${d.cost} biomass to a formation at ${source.name}.`);
  return g;
}
function tickAI(s, dt, api) {
  s.forces.aiClock += dt;
  if (s.forces.aiClock < 30) return;
  s.forces.aiClock -= 30;
  if ((s.campaign?.act || 1) >= 3) for (const b of BLOCS) {
    const bank = actor(s, b.id), supports = s.sites.filter(x => sourceHeld(s, b.id, x, api) && (x.act || 1) <= s.campaign.act);
    if (!supports.length) continue;
    const proposed=humanFrontStrategy(s,b.id,api.militaryStrategy?.(s,b.id,api));
    const current=humanFrontCurrentOperation(s,b.id,proposed);
    let redirected = null;
    if (current) {
      const retreat=humanFrontRetreatReason(s,current);if(retreat){conclude(s,current,'withdrawn',api,retreat,true);continue;}
      const next = proposed, source = siteAt(s,current.sourceId);
      const defenseRedeploy = next?.kind === 'defend' && next.targetId !== current.targetId && source?.neighbors.includes(next.targetId);
      // An evidence-bound human response may redirect its existing local
      // garrison into a paid adjacent assault. Other strategy labels cannot
      // release a force, teleport it, or bypass the operation validator below.
      const responseAssault = next?.hungerResponse === true && next.kind === 'secure' && current.targetId === current.sourceId && source && (source.id === next.targetId || source.neighbors.includes(next.targetId));
      if (current.kind !== 'defend' || current.status !== 'holding' || !(defenseRedeploy || responseAssault)) continue;
      redirected = { ...next, sourceId: source.id };
      conclude(s,current,'withdrawn',api,'The standing force redeploys along its existing local route in response to a changed threat.');
    }
    if (api.militaryStrategy) {
      const plan = redirected || proposed; if (!plan) continue;
      const source = supports.find(x => x.id === plan.sourceId), d = form(plan.formId), desired = plan.desiredGroups ?? 1;
      if (!source || !d || !Number.isInteger(desired) || desired < 1 || desired > 1000) continue;
      const options = { actorId: b.id, kind: plan.kind, sourceId: source.id, siteId: plan.targetId, support: plan.support ?? 40, withdrawAt: plan.withdrawAt ?? .4 };
      if(!humanFrontCanSpend(s,b.id,options.support,{commitment:true}))continue;
      if (operationReason(s, options, api, false)) continue;
      const gs = groupsAvailable(s, b.id, null, source.id).filter(g => strength(g) > 0);
      if (gs.length < desired) { recruit(s, b.id, source, d.id, api); continue; }
      const ready = gs.filter(g => g.readiness >= .35); if (ready.length >= desired) launchOperation(s, { ...options, groupIds: ready.map(g => g.id) }, api);
      continue;
    }
    const hostile = !bank.treaty && bank.relation < -15;
    const pair = hostile ? supports.flatMap(source => source.neighbors.map(id => ({ source, target: siteAt(s, id) }))).find(({ target }) => target?.owned && knownTo(s, b.id, target, api) && target.act !== 5) : null;
    const source = pair?.source || supports.sort((a, b) => b.industry - a.industry)[0];
    const gs = groupsAvailable(s, b.id, null, source.id).filter(g => strength(g) > 0);
    if (gs.length < (hostile ? 3 : 1)) { recruit(s, b.id, source, 'warden', api); continue; }
    if (pair && gs.some(g => g.readiness >= .6) && bank.biomass >= 40) launchOperation(s, { actorId: b.id, kind: 'secure', sourceId: source.id, siteId: pair.target.id, groupIds: gs.filter(g => g.readiness >= .35).map(g => g.id), support: 40, withdrawAt: .4 }, api);
  }
  if (api.motherHasSupport) return;
  const m = s.late?.mother;
  if (!m || s.campaign.act < 5 || !['demands', 'intervention'].includes(m.stage) || m.elapsed < 420 || (m.parley && m.paid >= 500 && !m.opposed)) return;
  if (s.forces.operations.some(o => active(o) && o.actorId === 'mother')) return;
  const sources = s.sites.filter(x => sourceHeld(s, 'mother', x, api));
  const pair = sources.flatMap(source => source.neighbors.map(id => ({ source, target: siteAt(s, id) }))).find(({ target }) => target?.owned && knownTo(s, 'mother', target, api));
  if (!pair) return;
  const gs = groupsAvailable(s, 'mother', null, pair.source.id).filter(g => strength(g) > 0);
  if (gs.length < 2 && m.biomass >= form('colossus').cost + 60) { recruit(s, 'mother', pair.source, 'colossus', api); return; }
  if (gs.length && m.biomass >= 60) {
    const result = launchOperation(s, { actorId: 'mother', kind: 'secure', sourceId: pair.source.id, siteId: pair.target.id, groupIds: gs.filter(g => g.readiness >= .35).map(g => g.id), support: 60, withdrawAt: .35 }, api);
    if (result.ok) { m.interventions++; m.stage = 'intervention'; }
  }
}

export function forcesTick(s, forecast, dt, api = {}) {
  if (!s.forces || s.ending || !Number.isFinite(dt) || dt <= 0) return;
  tickGroups(s, forecast, dt, api); cleanGroups(s);
  tickOperations(s, forecast, dt, api); cleanGroups(s);
  tickForceCoordination(s,forecast,dt,coordinationApi(s,api));
  tickMolting(s,forecast,dt,moltApi(s,api));
  tickForceRecovery(s,forecast,dt,recoveryApi(s,api));
  tickOccupations(s, dt, api); if (!s.ending) tickAI(s, dt, api);
  // Preserve recent results while keeping long sessions and saves bounded.
  const pinned=new Set([...(s.hungerMarine?.passages||[]).map(j=>j.operationId).filter(Boolean),...(s.swarmRaids?.records||[]).flatMap(r=>[r.operationId,r.rescue?.operationId]).filter(Boolean),...(s.organismPaths?.records||[]).map(r=>r.data?.operationId).filter(Boolean),...(s.humanAgendas?.evidence||[]).filter(e=>e.source?.system==='operation').map(e=>e.source.id),...(s.hungerIncorporation?.jobs||[]).map(j=>j.civicOrigin?.operationId).filter(Boolean),...(s.forces.coordination?.plans||[]).filter(p=>p.status==='launched').map(p=>p.operationId),...(api.pinnedEarthPressureOperations?.(s)||[]),...(s.contestedStrategy?.operations||[]).map(j=>j.operationId).filter(Boolean),...(s.humanCoalitions?.contributions||[]).filter(j=>j.nativeSystem==='forces').map(j=>j.nativeId||j.referenceId||j.id)]);
  const historical = s.forces.operations.filter(o => !active(o)&&!pinned.has(o.id));
  if (historical.length > 40) { const drop = new Set(historical.slice(0, historical.length - 40).map(o => o.id)); s.forces.operations = s.forces.operations.filter(o => !drop.has(o.id)); }
  s.creatures = groupTotals(s); syncSiblingStock(s);
}

export function loseSiteGroups(s, siteId, api = {}, {preservePlanetaryGarrison=false} = {}) {
  const g=planetaryNamedGarrison(s,siteId);
  invalidatePlanetaryNamedControl(s,siteId,{destroyGarrison:!(preservePlanetaryGarrison&&g.arrived&&g.supplied)});
  if (!s.forces) return;
  const doomed = s.forces.groups.filter(g => local(g, siteId) && (g.actorId === 'player' || daughterAt(s,siteId)?.id===g.actorId));
  for (const g of doomed) { loss(s, g, sum(g.capital) + g.biomass); g.capital = []; g.biomass = 0; }
  cleanGroups(s); s.creatures = groupTotals(s);
}
export function loseArkGroups(s, api = {}) {
  if (!s.forces) return;
  for (const g of s.forces.groups.filter(g => g.location.kind === 'ark' && aboard(s,g.location))) { loss(s, g, sum(g.capital) + g.biomass); g.capital = []; g.biomass = 0; }
  cleanGroups(s); s.creatures = groupTotals(s);
}

export function forceGroupObserved(s, g) {
  if (g.actorId === 'player') return true;
  if (s.campaign?.daughters?.some(d => d.id === g.actorId)) return true;
  if (g.location.kind !== 'site') return false;
  const site = siteAt(s, g.location.siteId);
  return site?.discovered && (site.owned || s.forces.groups.some(x => x.actorId === 'player' && local(x, site.id) && ['scout', 'envoy'].includes(x.formId)));
}
export function forcesView(s, api = {}, draft = {}, forecast = {}) {
  const f = s.forces || createForces(), sourceId = draft.sourceId || s.selectedSite;
  const playerGroups = f.groups.filter(g => g.actorId === 'player');
  const groups = f.groups.filter(g => forceGroupObserved(s, g)).map(g => {
    const d = form(g.formId), project = projectAssignment(s, g), operation = find(f.operations, g.operationId), refit = refitAssignment(s, g), reservation = reservationAssignment(s, g);
    const name = g.actorId === 'player' || s.campaign?.daughters?.some(x => x.id === g.actorId) ? d.name : `${actorName(g.actorId)} ${g.formId === 'colossus' ? 'heavy formation' : 'formation'}`;
    const locationName = g.location.kind === 'site' ? siteAt(s, g.location.siteId).name : g.location.kind === 'ark' ? 'Aboard the living ark' : `${siteAt(s, g.location.from).name} → ${siteAt(s, g.location.to).name}`;
    const sourceIsArk = arkSupport(s, sourceId, sourceId, api);
    const eligibleReason = groupReason(s, g, api) || (!(sourceIsArk ? g.location.kind === 'ark' && aboard(s,g.location) : local(g, sourceId)) ? sourceIsArk ? 'Embark this group aboard the landed ark.' : 'Move this group to the selected support region.' : g.readiness < .35 ? 'At least 35% readiness is required.' : '');
    return { ...structuredClone(g), molt:structuredClone(moltAssignment(s,g)||null),moltOptions:['refit','withdraw'].map(mode=>({action:'group-molt',payload:{groupId:g.id,mode},quote:forcesMoltQuote(s,g,mode,api)})), parkReason:groupParkingReason(s,g,api,false),resumeReason:groupParkingReason(s,g,api,true),formationAttention:.25+.05*Math.log2(bodies(g)),resumeCost:sum(g.capital)*.01, human:!!s.campaign.factions[g.actorId], name, actorName: actorName(g.actorId), count: bodies(g), capitalTotal: sum(g.capital), locationName, player: g.actorId === 'player', assignment: reservation ? `Committed: ${reservation.kind}` : refit ? `Refit: ${adaptationFor(refit.adaptationId).name}` : project?.name || (operation ? `${operation.kind} ${siteAt(s, operation.targetId).name}` : ''), defense: strength(g), energy: groupUpkeep(g), travelDuration: groupTravelDuration(g), adaptationName: adaptationFor(g.adaptation?.id)?.name || 'Unadapted', adaptationDescription: adaptationFor(g.adaptation?.id)?.description || '', adaptationOptions: ADAPTATIONS.map(a => ({ id: a.id, name: a.name, description: a.description, ...adaptationQuote(g, a.id), disabledReason: adaptationReason(s, g, a.id, api), sourceName: g.location.kind === 'site' ? siteAt(s, g.location.siteId).name : 'A commanded nursery' })), refit: refit ? adaptationJobView(s, refit, api, forecast) : null, eligibleReason, splitReason: splitReason(s, g), supplyReason: supplyReason(s, g, api), embarkReason: embarkReason(s, g, api), disembarkReason: embarkReason(s, g, api, true), movementQuote: {duration:groupTravelDuration(g),reserve:passageReserve(g),automaticProvision:Math.max(0,passageReserve(g)-g.biomass),upkeep:.04*bodies(g)*groupModifiers(g).field}, supplyQuote:{amount:supplyReason(s,g,api)?0:Math.min(30,g.location.kind==='ark'?(vesselBodyFor(s,g.location.vesselId)?.biomass||0):siteAt(s,g.location.siteId)?.biomass||0,Math.max(0,1000-g.biomass)),sourceName:g.location.kind==='ark'?'The ark hold':siteAt(s,g.location.siteId)?.name||'No local reserve'}, destinations: s.sites.filter(x => x.discovered&&g.location.kind==='site'&&(siteAt(s,g.location.siteId)?.neighbors||[]).includes(x.id)).map(x => ({ id: x.id, name: x.name, hiddenAccessBodyId:maintainedHiddenEntry(s,g,x,api)?.bodyId||null, disabledReason: moveReason(s, g, x, api) })) };
  });
  const operations = f.operations.filter(o => o.actorId === 'player' || siteAt(s, o.targetId)?.owned && active(o)).map(o => {
    const source = siteAt(s, o.sourceId), target = siteAt(s, o.targetId), gs = o.groupIds.map(id => find(f.groups, id)).filter(Boolean);
    const sourceKnown = source.discovered, enemyObserved = gs.every(g => forceGroupObserved(s, g));
    const oppositionIsEstimate = o.actorId === 'player' && !f.groups.some(g => g.actorId === 'player' && local(g, target.id));
    const knownOpposition = oppositionIsEstimate ? (target.owner ? 1 + target.industry * .1 : target.lineage && !target.owned ? 8 : 0) : opposition(s, o, api);
    const logisticsKnown = o.actorId === 'player' || enemyObserved;
    const publicOperation=structuredClone(o);if(o.actorId!=='player')delete publicOperation.communityRoute;
    return { ...publicOperation, support: logisticsKnown ? o.support : null, initialSupport: logisticsKnown ? o.initialSupport : null, initialCapital: logisticsKnown ? o.initialCapital : null, losses: logisticsKnown ? o.losses : null, withdrawAt: logisticsKnown ? o.withdrawAt : null, sourceId: sourceKnown || o.actorId === 'player' ? o.sourceId : null, groupIds: logisticsKnown ? [...o.groupIds] : [], name: `${o.kind[0].toUpperCase() + o.kind.slice(1)} ${target.name}`, actorName: actorName(o.actorId), targetName: target.name, sourceName: sourceKnown || o.actorId === 'player' ? source.name : 'Unidentified support region', strength: logisticsKnown ? gs.reduce((n, g) => n + strength(g)*formationOffenseFactor(s,g), 0) : null, opposition: knownOpposition, oppositionIsEstimate, logisticsKnown, supplyRate: logisticsKnown ? .04 * gs.reduce((n, g) => n + bodies(g) * groupModifiers(g).field, 0) + .008 * gs.reduce((n, g) => n + groupUpkeep(g), 0) : null, coordinationOffers:o.actorId==='player'?operationCoordinationOffers(s,o,api):[],withdrawReason: o.actorId !== 'player' ? 'You do not command this operation.' : !active(o) ? 'This operation has ended.' : '' };
  });
  const objectives = [{ id: 'defend', name: 'Defend', description: 'Commit bodies and supply to hold a controlled location for 180 seconds.' }, { id: 'secure', name: 'Secure', description: 'Defeat local opposition, then maintain an occupation with a real garrison.' }, { id: 'contest', name: 'Contest', description: 'Disrupt one identified project through sustained action at its support region.' }];
  const defaults = { actorId: 'player', kind: draft.kind || draft.id || 'defend', sourceId, siteId: draft.siteId || sourceId, groupIds: draft.groupIds || [], support: draft.support ?? 40, withdrawAt: draft.withdrawAt ?? .35 };
  return { groups, operations, recovery:forceRecoveryView(s,recoveryApi(s,api)), coordination:forceCoordinationView(s,coordinationApi(s,api)),stagedQuote:forcesCoordinationQuote(s,'force-plan-start',defaults,api),stagedPayload:defaults,sequenceOffers:(api.coordinationSequenceOffers?.(s,sourceId)||[]).slice(0,8).map(offer=>({action:'force-sequence-start',name:offer.name,description:offer.description,payload:offer.payload,quote:forcesCoordinationQuote(s,'force-sequence-start',offer.payload,api)})), molting:moltingView(s), refits: adaptationsWork(s).map(j => adaptationJobView(s, j, api, forecast)), adaptationAttentionUsed: adaptationsAttention(s), occupations: f.occupations.filter(o => siteAt(s, o.siteId)?.discovered).map(o => ({ ...o, name: siteAt(s, o.siteId).name, garrison: groupEffects(s, o.siteId, o.actorId).defense, required: occupationNeed(s,siteAt(s, o.siteId)),support:regionalOccupationSupport(s,siteAt(s,o.siteId),{actorId:o.actorId}) })), attentionUsed: forcesAttention(s), objectives, selectedSiteId: sourceId,
    sourceOptions: s.sites.filter(x => x.owned || arkSupport(s, x.id, x.id, api)||compositeSourceGroups(s,x.id).some(g=>available(s,g))).map(x => {const ark=arkSupport(s,x.id,x.id,api);return {id:x.id,name:x.owned?x.name:ark?`Ark at ${x.name}`:`Carried composite supply at ${x.name}`,sourceKind:x.owned?'site':ark?'ark':'composite',reserve:x.owned?x.biomass:ark?s.late.ark.biomass:sum(compositeSourceGroups(s,x.id).filter(g=>available(s,g)).map(g=>g.biomass)),disabledReason:authority(s,x,api)};}),
    sites: s.sites.filter(x => x.discovered).map(x => ({ id: x.id, name: x.name, owned: x.owned, defense: x.owned ? api.defenseAt?.(s, x) ?? groupEffects(s, x).defense : null, known: true })),
    targets: s.sites.filter(x => x.discovered).map(x => ({ id: x.id, name: x.name, operationReasons: Object.fromEntries(objectives.map(d => [d.id, operationReason(s, { ...defaults, kind: d.id, siteId: x.id }, api, false)])) })),
    startReason: operationReason(s, defaults, api), totals: groupTotals(s), playerGroups: playerGroups.length,
  };
}

// Reconstructed function header; body transcribed from the complete observed
// restoreForces source and subsequent verified migration patch. Private helper
// dependencies must come from the baseline forces.js. Not standalone runtime.
export function restoreForces(raw, s, legacy = false, api = {}, legacyGovernance = false, legacyAdaptations = false, legacyReservations = false) {
  const fail = () => { throw new Error('The creature and operations memory is malformed.'); };
  const number = (n, min = 0, max = 1e12) => { if (typeof n !== 'number' || !Number.isFinite(n) || n < min || n > max) fail(); return n; };
  const integer = (n, min = 0, max = 1e9) => { number(n, min, max); if (!Number.isInteger(n)) fail(); return n; };
  const string = (v, max = 160) => { if (typeof v !== 'string' || v.length > max) fail(); return v; };
  const shape = (v, keys) => { if (!v || typeof v !== 'object' || Array.isArray(v) || ![Object.prototype, null].includes(Object.getPrototypeOf(v)) || Object.keys(v).some(k => !keys.includes(k)) || keys.some(k => !Object.hasOwn(v, k))) fail(); return v; };
  const choice = (v, options) => { if (!options.includes(v)) fail(); return v; };
  const site = id => { if (!siteAt(s, id)) fail(); return id; };
  const actors = ['player', 'mother', 'sibling', ...BLOCS.map(b => b.id), ...(s.campaign?.daughters || []).map(d => d.id)];
  const result = createForces();
  if (legacy) {
    const root = api.home?.(s) || s.sites.find(x => x.owned && x.core) || s.sites.find(x => x.owned);
    const location = root ? { kind: 'site', siteId: root.id } : s.late?.ark?.built ? { kind: 'ark' } : null;
    for (const d of FORMS) { const count = integer(s.creatures?.[d.id] || 0, 0, 1000); if (count && !location) continue; if (count) result.groups.push({ id: `g${++result.serial}`, actorId: 'player', formId: d.id, capital: Array(count).fill(d.cost), readiness: 1, biomass: 0, location: { ...location }, operationId: null, adaptation: null }); }
    // A legacy paid intervention becomes physical anatomy and its remaining supply.
    // The prior 600 payment remains in Mother's spent ledger; no reserve is recharged.
    const commitment = s.late?.mother?.project;
    if (commitment) {
      const target = siteAt(s, commitment.siteId), source = s.sites.find(x => x.lineage && !x.owned && x.neighbors.includes(target?.id)) || s.sites.find(x => x.lineage && !x.owned);
      if (source) {
        const capital = form('colossus').cost, supply = Math.max(0, commitment.cost - capital) * Math.max(0, 1 - commitment.progress / commitment.duration);
        result.groups.push({ id: `g${++result.serial}`, actorId: 'mother', formId: 'colossus', capital: [capital], readiness: 1, biomass: supply, location: { kind: 'site', siteId: source.id }, operationId: null, adaptation: null });
      }
      s.late.mother.project = null;
      note(s, api, 'The old intervention commitment is now a paid, located formation. No new reserve was granted.', 'story');
    }
    const legacyLoad = result.groups.filter(g => g.location.kind === 'ark' && aboard(s,g.location)).reduce((n, g) => n + sum(g.capital) + g.biomass, s.late?.ark?.biomass || 0);
    if (legacyLoad > (s.late?.ark?.capacity || 6000)) throw new Error('This older memory has more unlocated bodies than the surviving ark can carry. Restore it before the final Earth heart was lost.');
    return result;
  }
  const oldAdaptations = legacyAdaptations && raw?.version === 1;
  const oldReservations = (legacyReservations || oldAdaptations) && [1, 2].includes(raw?.version);
  shape(raw, Object.keys(result).filter(k => (k!=='recovery'||Object.hasOwn(raw,'recovery')) && (k!=='molting'||Object.hasOwn(raw,'molting')) && (k!=='coordination'||Object.hasOwn(raw,'coordination')) && (!oldAdaptations || k !== 'refits') && (!oldReservations || k !== 'reservations' || Object.hasOwn(raw, 'reservations')))); choice(raw.version, oldAdaptations ? [1] : oldReservations ? [2] : [3]); result.serial = integer(raw.serial); result.aiClock = number(raw.aiClock, 0, 30);
  if (!Array.isArray(raw.groups) || raw.groups.length > NATIVE_GROUP_RECORD_LIMIT || !Array.isArray(raw.operations) || raw.operations.length > 10000 || !Array.isArray(raw.occupations) || raw.occupations.length > s.sites.length) fail();
  const ids = new Set(), groupIds = new Set(), operationIds = new Set();
  for (const saved of raw.groups) {
    shape(saved, ['id', 'actorId', 'formId', 'capital', 'readiness', 'biomass', 'location', 'operationId', ...(!oldAdaptations ? ['adaptation'] : []),...(saved.formId===HIDDEN_COMPOSITE_FORM.id?['hiddenSourceId']:[]),...(saved.parked!==undefined?['parked']:[]),...(saved.moltJobId!==undefined?['moltJobId']:[]),...(saved.broodId!==undefined?['broodId']:[])]);
    if(saved.formId===HIDDEN_COMPOSITE_FORM.id&&(saved.actorId!=='player'||typeof saved.hiddenSourceId!=='string'||!/^hidden-body-[1-9]\d*$/.test(saved.hiddenSourceId)))fail();
    const id = string(saved.id, 80); if (!/^g[1-9]\d*$/.test(id) || ids.has(id) || Number(id.slice(1)) > result.serial) fail(); ids.add(id); groupIds.add(id);
    choice(saved.actorId, actors); if (saved.actorId === 'sibling' && (!s.sibling?.awakened || s.sibling.fused)) fail(); choice(saved.formId, FORMS.map(d => d.id));
    if (!Array.isArray(saved.capital) || !saved.capital.length || saved.capital.length > NATIVE_GROUP_BODY_LIMIT) fail();
    const capital = saved.capital.map(x => number(x, .000001, 1e9));
    let location;
    if (saved.location?.kind === 'site') { shape(saved.location, ['kind', 'siteId']); location = { kind: 'site', siteId: site(saved.location.siteId) }; }
    else if (saved.location?.kind === 'ark') { shape(saved.location, ['kind',...(saved.location.vesselId!==undefined?['vesselId']:[])]);if(!vesselBodyFor(s,saved.location.vesselId)?.built)fail();location={kind:'ark',...(saved.location.vesselId!==undefined?{vesselId:saved.location.vesselId}:{})}; }
    else if (saved.location?.kind === 'travel') {
      shape(saved.location, ['kind', 'from', 'to', 'progress', 'duration']); const v = saved.location, from = site(v.from), to = site(v.to), duration = number(v.duration, .000001, 10000);
      if (from !== to && !siteAt(s, from).neighbors.includes(to)) fail();
      if (['player', 'sibling'].includes(saved.actorId) && from !== to && (siteAt(s, from).act === 5 || siteAt(s, to).act === 5)) fail();
      location = { kind: 'travel', from, to, duration, progress: number(v.progress, 0, duration) };
    } else fail();
    const daughter = s.campaign?.daughters?.find(d => d.id === saved.actorId);
    if (daughter && (location.kind !== 'site' || daughterAt(s,location.siteId)?.id !== daughter.id)) fail();
    let adaptation = null;
    if (!oldAdaptations && saved.adaptation !== null) {
      shape(saved.adaptation, ['id', 'investment']);
      const definition = adaptationFor(saved.adaptation.id); if (!definition) fail();
      if (definition.combatOnly && !(form(saved.formId)?.defense || saved.formId === 'warden')) fail();
      const investment = number(saved.adaptation.investment, Number.MIN_VALUE, 1e12), expected = sum(capital) * definition.ratio / (1 + definition.ratio);
      if (Math.abs(investment - expected) > Math.max(1e-6, expected * 1e-10)) fail();
      adaptation = { id: definition.id, investment };
    }
    if(saved.broodId!==undefined&&(typeof saved.broodId!=='string'||!/^g[1-9]\d*$/.test(saved.broodId)||Number(saved.broodId.slice(1))>result.serial))fail();
    if(saved.moltJobId!==undefined&&(typeof saved.moltJobId!=='string'||!/^molt-[1-9]\d*$/.test(saved.moltJobId)))fail();
    if(saved.parked!==undefined&&(saved.parked!==true||saved.actorId!=='player'||location.kind!=='site'||saved.operationId!==null))fail();
    const operationId = saved.operationId === null ? null : string(saved.operationId, 80);
    // Completed operations return unused paid supply to survivors. These reserves
    // can exceed recruitment/provisioning limits without creating new material.
    result.groups.push({ id, actorId: saved.actorId, formId: saved.formId, capital, readiness: number(saved.readiness, 0, 1), biomass: number(saved.biomass), location, operationId, adaptation,...(saved.broodId?{broodId:saved.broodId}:{}),...(saved.parked?{parked:true}:{}),...(saved.moltJobId?{moltJobId:string(saved.moltJobId,80)}:{}),...(saved.hiddenSourceId?{hiddenSourceId:saved.hiddenSourceId}:{}) });
  }
  for (const saved of raw.operations) {
    shape(saved, [...(saved.communityRoute!==undefined?['communityRoute']:[]),...(saved.coalitionId!==undefined?['coalitionId','coalitionPurpose','hostActorId']:[]),...(saved.conventionalTransport!==undefined?['conventionalTransport']:[]),...(saved.vesselId!==undefined?['vesselId']:[]),...(saved.marinePassageId!==undefined?['marinePassageId']:[]),...(saved.civicCapture!==undefined?['civicCapture']:[]),'id', 'actorId', 'kind', 'sourceKind', 'sourceId', 'targetId', 'targetProjectId', 'groupIds', 'support', 'initialSupport', 'progress', 'duration', 'withdrawAt', 'initialCapital', 'losses', 'status', 'reason', 'attention', 'startedAt']);
    const id = string(saved.id, 80); if (!/^o[1-9]\d*$/.test(id) || ids.has(id) || Number(id.slice(1)) > result.serial) fail(); ids.add(id); operationIds.add(id);
    const actorId = choice(saved.actorId, actors), kind = choice(saved.kind, ['defend', 'secure', 'contest', 'sever', 'organ', 'raid']), status = choice(saved.status, ['moving', 'fighting', 'holding', 'returning', 'feeding', 'won', 'lost', 'withdrawn']);
    const sourceId = site(saved.sourceId), targetId = site(saved.targetId);
    if(['returning','feeding'].includes(status) && kind!=='raid' && !(status==='returning'&&saved.communityRoute) || kind==='raid' && (actorId!=='player' || sourceId===targetId))fail();
    if (sourceId !== targetId && !siteAt(s, sourceId).neighbors.includes(targetId) && !saved.communityRoute) fail();
    if(saved.communityRoute&&(saved.coalitionId||saved.sourceKind!=='site'||communityForceRouteReason(s,saved,true)))fail();
    if (!Array.isArray(saved.groupIds) || saved.groupIds.length > 2000 || new Set(saved.groupIds).size !== saved.groupIds.length || saved.groupIds.some(id => !groupIds.has(id))) fail();
    const initialSupport = number(saved.initialSupport, 20, 2000), duration = number(saved.duration, .000001, 10000);
    const targetProjectId = saved.targetProjectId === null ? null : string(saved.targetProjectId, 80);
    if ((kind === 'contest') !== (targetProjectId !== null)) fail();
    const sourceKind = choice(saved.sourceKind, ['site', 'ark', 'marine','composite']); if (['ark','marine'].includes(sourceKind) && (actorId !== 'player' || sourceId !== targetId)) fail();
    if(sourceKind==='composite'&&(actorId!=='player'||sourceId!==targetId||!compositeKinds.includes(kind)||saved.groupIds.some(id=>!compositeGroup(find(result.groups,id)))))fail();
    if(sourceKind==='marine'?(typeof saved.marinePassageId!=='string'||!/^hunger-marine-[1-9]\d*$/.test(saved.marinePassageId)||kind!=='secure'||initialSupport%110!==0||initialSupport>1980):saved.marinePassageId!==undefined)fail();
    if(saved.vesselId!==undefined&&!vesselById(s,saved.vesselId))fail();
    if(saved.civicCapture!==undefined){shape(saved.civicCapture,['previousOwner','at']);choice(saved.civicCapture.previousOwner,[null,...actors]);number(saved.civicCapture.at,saved.startedAt,s.elapsed);if(actorId!=='player'||kind!=='secure'||status!=='won')fail();}
    if(saved.coalitionId!==undefined){string(saved.coalitionId,100);choice(saved.actorId,BLOCS.map(b=>b.id));choice(saved.hostActorId,BLOCS.map(b=>b.id));choice(saved.coalitionPurpose,['defend','escort','contain']);if(kind!==(saved.coalitionPurpose==='contain'?'secure':'defend')||sourceKind!=='site')fail();}
    if(saved.conventionalTransport!==undefined){const t=saved.conventionalTransport;shape(t,['carriedSupply','transportTier','scaleMultiplier','mode','duration','cost','capacity','load']);choice(t.transportTier,['district','regional']);integer(t.scaleMultiplier,1,100);if(t.transportTier==='district'&&t.scaleMultiplier!==1)fail();number(t.carriedSupply,0,1e7);choice(t.mode,['land','sea']);number(t.duration,1,10000);number(t.cost,1,1e6);number(t.capacity,1,1200*t.scaleMultiplier);number(t.load,1,t.capacity);if(!saved.coalitionId||sourceId===targetId||!['defend','escort'].includes(saved.coalitionPurpose)||Math.abs(t.load-saved.initialSupport-saved.initialCapital-t.carriedSupply)>1e-6)fail();const q=humanTransportQuote(s,{sourceId,targetId,actorId,receivingActorId:saved.hostActorId,transportTier:t.transportTier,scaleMultiplier:t.scaleMultiplier,load:t.load});if(t.mode!==q.mode||t.duration!==q.duration||t.cost!==q.cost)fail();}
    if(saved.coalitionId&&sourceId!==targetId&&['defend','escort'].includes(saved.coalitionPurpose)&&!saved.conventionalTransport)fail();
    if(saved.coalitionId&&saved.coalitionPurpose==='contain'&&sourceId!==targetId&&marineRequiresPassage(siteAt(s,sourceId),siteAt(s,targetId)))fail();
    result.operations.push({ ...(saved.communityRoute!==undefined?{communityRoute:structuredClone(saved.communityRoute)}:{}),...(saved.coalitionId!==undefined?{coalitionId:saved.coalitionId,coalitionPurpose:saved.coalitionPurpose,hostActorId:saved.hostActorId}:{}),...(saved.conventionalTransport!==undefined?{conventionalTransport:{...saved.conventionalTransport}}:{}),...(saved.vesselId!==undefined?{vesselId:saved.vesselId}:{}),...(saved.marinePassageId!==undefined?{marinePassageId:saved.marinePassageId}:{}),...(saved.civicCapture!==undefined?{civicCapture:{...saved.civicCapture}}:{}),id, actorId, kind, sourceKind, sourceId, targetId, targetProjectId, groupIds: [...saved.groupIds], support: number(saved.support, 0, initialSupport), initialSupport, duration, progress: number(saved.progress, 0, duration), withdrawAt: number(saved.withdrawAt, .1, .9), initialCapital: number(saved.initialCapital, .000001, 1e12), losses: number(saved.losses), status, reason: string(saved.reason, 1000), attention: choice(saved.attention, [2]), startedAt: number(saved.startedAt, 0, s.elapsed) });
  }
  const assigned = new Set();
  for (const o of result.operations.filter(active)) for (const id of o.groupIds) {
    const g = find(result.groups, id);
    if (assigned.has(id) || g.actorId !== o.actorId || g.operationId !== o.id || s.projects?.some(p => p.groupId === id)) fail();
    assigned.add(id);
    if (g.location.kind === 'ark') fail();
    if(o.communityRoute){const path=o.communityRoute.siteIds,v=g.location;if(v.kind==='site'&&!path.includes(v.siteId))fail();if(v.kind==='travel'){const i=path.indexOf(v.from),j=path.indexOf(v.to);if(i<0||j!==i+(o.status==='returning'?-1:1))fail();}}else{
    if (g.location.kind === 'site' && g.location.siteId !== o.targetId && g.location.siteId !== o.sourceId) fail();
    if (g.location.kind === 'travel' && (g.location.from !== (o.status==='returning'?o.targetId:o.sourceId) || g.location.to !== (o.status==='returning'?o.sourceId:o.targetId))) fail();}
  }
  for (const g of result.groups) if (g.operationId && (!operationIds.has(g.operationId) || !assigned.has(g.id))) fail();
  if (!oldAdaptations) {
    if (!Array.isArray(raw.refits) || raw.refits.length > result.groups.length) fail();
    const refitting = new Set();
    for (const saved of raw.refits) {
      shape(saved, ['id', 'groupId', 'siteId', 'adaptationId', 'cost', 'duration', 'energy', 'attention', 'baseCapital', 'bodyCount', 'progress', 'startedAt']);
      const id = string(saved.id, 80); if (!/^r[1-9]\d*$/.test(id) || ids.has(id) || Number(id.slice(1)) > result.serial) fail(); ids.add(id);
      const group = find(result.groups, saved.groupId), sourceId = site(saved.siteId), definition = adaptationFor(saved.adaptationId);
      if (!group || !definition || refitting.has(group.id) || assigned.has(group.id) || s.projects?.some(p => p.groupId === group.id) || group.operationId || group.adaptation || group.actorId !== 'player' || !local(group, sourceId)) fail();
      if (definition.combatOnly && !(form(group.formId)?.defense || group.formId === 'warden')) fail();
      if (s.projects?.some(p => p.kind === 'delegate' && p.siteId === sourceId) || s.descendants?.jobs?.some(p => p.siteId === sourceId)) fail();
      const quote = adaptationQuote(group, definition.id);
      for (const key of Object.keys(quote)) if (number(saved[key], Number.MIN_VALUE) !== quote[key]) fail();
      const progress = number(saved.progress, 0, quote.duration); if (progress >= quote.duration) fail();
      refitting.add(group.id);
      result.refits.push({ id, groupId: group.id, siteId: sourceId, adaptationId: definition.id, ...quote, progress, startedAt: number(saved.startedAt, 0, s.elapsed) });
    }
  }
  if (oldReservations && raw.groups.some(g => g.actorId === 'sibling') || oldReservations && raw.operations.some(o => o.actorId === 'sibling')) fail();
  if (oldReservations && Object.hasOwn(raw, 'reservations') && (!Array.isArray(raw.reservations) || raw.reservations.length)) fail();
  if (!oldReservations) {
    if (!Array.isArray(raw.reservations) || raw.reservations.length > 2000) fail();
    const reserved = new Set(), jobs = new Set();
    for (const saved of raw.reservations) {
      shape(saved, ['id', 'kind', 'jobId', 'siteId', 'sourceId', 'actorId', 'controllerId', 'groupIds', 'initialCapital', 'createdAt']);
      const id = string(saved.id, 80); if (!/^q[1-9]\d*$/.test(id) || ids.has(id) || Number(id.slice(1)) > result.serial) fail(); ids.add(id);
      const kind = choice(saved.kind, ['reintegration', 'withdrawal', 'sibling-diplomacy', 'sibling-rival', 'exploration', 'marine-passage', 'contested-strategy', 'colony-objective','staged-operation','brood-reunion','battlefield-recovery']), actorId = choice(saved.actorId, [['sibling-diplomacy','sibling-rival'].includes(kind) ? 'sibling' : 'player']), jobId = string(saved.jobId, 100);
      if (!jobId || jobs.has(`${kind}:${jobId}`)) fail(); jobs.add(`${kind}:${jobId}`);
      if (!Array.isArray(saved.groupIds) || !saved.groupIds.length || saved.groupIds.length > 2000 || new Set(saved.groupIds).size !== saved.groupIds.length) fail();
      for (const groupId of saved.groupIds) {
        if (typeof groupId !== 'string' || !/^g[1-9]\d*$/.test(groupId) || Number(groupId.slice(1)) > result.serial || reserved.has(groupId) || assigned.has(groupId) || result.refits.some(j => j.groupId === groupId) || s.projects?.some(p => p.groupId === groupId)) fail();
        const g = find(result.groups, groupId); if (g && (g.actorId !== actorId || g.operationId)) fail(); reserved.add(groupId);
      }
      const destination = site(saved.siteId), origin = site(saved.sourceId);
      if (!['reintegration','marine-passage'].includes(kind) && origin !== destination || ['reintegration','marine-passage'].includes(kind) && origin !== destination && (!siteAt(s, origin).neighbors.includes(destination) || siteAt(s, origin).act === 5 || siteAt(s, destination).act === 5)) fail();
      const actualCapital = saved.groupIds.reduce((n, id) => n + (find(result.groups, id)?.capital.reduce((v, c) => v + c, 0) || 0), 0);
      if (number(saved.initialCapital, Number.MIN_VALUE) + 1e-6 < actualCapital) fail();
      for (const groupId of saved.groupIds) { const g = find(result.groups, groupId); if (!g) continue; if (g.location.kind === 'ark') fail(); if (!['withdrawal','battlefield-recovery'].includes(kind) && !local(g, destination) && !(kind === 'marine-passage' && local(g, origin)) && !(['reintegration','marine-passage'].includes(kind) && g.location.kind === 'travel' && g.location.from === origin && g.location.to === destination)) fail(); }
      result.reservations.push({ id, kind, jobId, siteId: destination, sourceId: origin, actorId, controllerId: choice(saved.controllerId, [null, ...actors]), groupIds: [...saved.groupIds], initialCapital: saved.initialCapital, createdAt: number(saved.createdAt, 0, s.elapsed) });
    }
  }
  for(const v of fleetVessels(s).length?fleetVessels(s):[{id:'vessel-1',body:s.late.ark}]){const load=result.groups.filter(g=>g.location.kind==='ark'&&aboard(s,g.location,v.id)).reduce((n,g)=>n+sum(g.capital)+g.biomass,v.body.biomass);const cargo=(s.mobility?.cargo||[]).filter(c=>aboard(s,c,v.id)).reduce((n,c)=>n+c.capital,0),reserved=(s.mobility?.jobs||[]).filter(j=>j.kind==='pack'&&aboard(s,j,v.id)).reduce((n,j)=>n+j.capital,0);if(load+cargo+reserved>v.body.capacity+1e-6)fail();}
  for(const g of result.groups.filter(g=>g.parked))if(result.refits.some(j=>j.groupId===g.id)||result.reservations.some(r=>r.groupIds.includes(g.id))||s.projects?.some(p=>p.groupId===g.id)||rescueAssignment(s,g))fail();
  const occupied = new Set();
  for (const saved of raw.occupations) {
    shape(saved, ['siteId', 'actorId', 'previousOwner', 'resistance', 'establishedAt']); const id = site(saved.siteId);
    if (occupied.has(id) || !siteAt(s, id).owned || siteAt(s, id).administration !== 'rule') fail(); occupied.add(id);
    const controller=daughterAt(s,id)?.id||'player';
    const actorId=legacyGovernance?controller:choice(saved.actorId,[controller]);
    if(legacyGovernance&&saved.actorId!=='player')fail();
    result.occupations.push({ siteId: id, actorId, previousOwner: choice(saved.previousOwner, [null, 'sibling', ...BLOCS.map(b => b.id)]), resistance: number(saved.resistance, 0, 100), establishedAt: number(saved.establishedAt, 0, s.elapsed) });
  }
  result.coordination=restoreForceCoordination(raw.coordination,{...s,forces:result});
  result.molting=restoreMolting(raw.molting,s,result);
  result.recovery=restoreForceRecovery(raw.recovery,{...s,forces:result});
  return result;
}

// Exact recovered additions to forces.js. These depend on its private helpers.
export function forceReservationReason(s, spec = {}) {
  if (!spec || typeof spec !== 'object' || Array.isArray(spec) || Object.keys(spec).some(k => !['kind','jobId','siteId','sourceId','groupIds'].includes(k))) return 'This commitment contains unsupported authority or identity fields.';
  const { kind, jobId, siteId, groupIds } = spec;
  if (!['reintegration', 'withdrawal', 'sibling-diplomacy', 'sibling-rival', 'exploration', 'marine-passage', 'contested-strategy', 'colony-objective','staged-operation','brood-reunion','battlefield-recovery'].includes(kind) || typeof jobId !== 'string' || !jobId || jobId.length > 100) return 'Choose a real supported force commitment.';
  const owner = ['sibling-diplomacy','sibling-rival'].includes(kind) ? 'sibling' : 'player', site = siteAt(s, siteId), source = siteAt(s, spec.sourceId || siteId);
  if (kind === 'reintegration' && (!daughterAt(s, site) || !source || source.id !== siteId && (!playerSite(s, source, {}) || !source.neighbors.includes(siteId) || source.act === 5 || site?.act === 5))) return 'A hostile approach needs an adjacent commanded source and the named daughter holding.';
  if(kind==='reintegration'&&source&&site&&source.id!==site.id&&marineRequiresPassage(source,site))return 'Bring actual supplied forces across the sea before approaching this independent mind. An atlas edge is not an overland reintegration route.';
  if (!site) return 'A force commitment needs an actual location.';
  if (kind === 'marine-passage' && (!source || !playerSite(s, source, {}) || !source.neighbors.includes(siteId) || !marineRequiresPassage(source, site))) return 'A marine commitment needs an actual commanded launch site and an ocean corridor.';
  if (!Array.isArray(groupIds) || !groupIds.length || groupIds.length > 2000 || new Set(groupIds).size !== groupIds.length) return 'Commit distinct actual groups.';
  if ((s.forces?.reservations || []).some(r => r.kind === kind && r.jobId === jobId)) return 'This job already has a force commitment.';
  for (const id of groupIds) {
    const g = find(s.forces?.groups || [], id);
    if (!g || g.actorId !== owner || !local(g, source?.id || siteId) || !available(s, g) || g.readiness < .35) return 'Each committed group must be free, ready, and physically present under the correct actor’s command.';
    if (kind === 'reintegration' && source.id !== siteId && g.biomass + 1e-8 < passageReserve(g)) return 'Provision every approaching group with its own passage supply before committing it.';
  }
  return '';
}
const controllerAt = (s, site) => daughterAt(s, site)?.id || (site?.owned ? 'player' : site?.owner || null);
export function reserveForceGroups(s, spec) {
  const reason = forceReservationReason(s, spec); if (reason) return no(reason);
  s.forces.reservations ||= [];
  const reservation = { id: `q${++s.forces.serial}`, kind: spec.kind, jobId: spec.jobId, siteId: spec.siteId, sourceId: spec.sourceId || spec.siteId, actorId: ['sibling-diplomacy','sibling-rival'].includes(spec.kind) ? 'sibling' : 'player', controllerId: controllerAt(s, siteAt(s, spec.siteId)), groupIds: [...spec.groupIds], initialCapital: sum(spec.groupIds.map(id => sum(find(s.forces.groups, id).capital))), createdAt: s.elapsed };
  s.forces.reservations.push(reservation);
  if (spec.kind === 'reintegration' && reservation.sourceId !== reservation.siteId) for (const id of reservation.groupIds) { const g = find(s.forces.groups, id); g.location = { kind: 'travel', from: reservation.sourceId, to: reservation.siteId, progress: 0, duration: groupTravelDuration(g) }; }
  return { ok: true, reservationId: reservation.id };
}
export function reservedForceStatus(s, id) {
  const r = find(s.forces?.reservations || [], id);
  if (!r) return { ok: false, reason: 'This force commitment no longer exists.', groupIds: [], missing: [], groups: [], bodies: 0, strength: 0, capital: 0, carriedSupply: 0 };
  const groups = r.groupIds.map(id => find(s.forces.groups, id)).filter(Boolean), missing = r.groupIds.filter(id => !groups.some(g => g.id === id));
  const reason = missing.length ? 'Some committed bodies have been lost.' : groups.some(g => g.actorId !== r.actorId || g.operationId) ? 'Command or assignment of the committed bodies has changed.' : r.kind !== 'marine-passage' && controllerAt(s, siteAt(s, r.siteId)) !== r.controllerId ? 'Authority at the commitment’s original location has changed.' : r.kind !== 'withdrawal' && groups.some(g => !local(g, r.siteId) && !(r.kind === 'marine-passage' && local(g, r.sourceId)) && !(['reintegration','marine-passage'].includes(r.kind) && g.location.kind === 'travel' && g.location.from === r.sourceId && g.location.to === r.siteId)) ? 'The committed bodies have left the named location.' : '';
  const phase = groups.some(g => g.location.kind === 'travel') ? 'approaching' : 'stationed';
  return { ...structuredClone(r), ok: !reason, ready: !reason && phase === 'stationed', phase, reason, missing, groups: groups.map(g => ({ id: g.id, actorId: g.actorId, readiness: g.readiness, location: structuredClone(g.location), capital: sum(g.capital), bodies: bodies(g), biomass: g.biomass })), bodies: sum(groups.map(bodies)), strength: sum(groups.map(strength)), capital: sum(groups.map(g => sum(g.capital))), carriedSupply: sum(groups.map(g => g.biomass)) };
}
export function releaseForceGroups(s, id, options = {}) {
  if (!s.forces?.reservations?.some(r => r.id === id)) return no('This force commitment is no longer active.');
  const r = find(s.forces.reservations, id);
  if (r.kind === 'reintegration') for (const groupId of r.groupIds) { const g = find(s.forces.groups, groupId); if (g?.location.kind === 'travel' && g.location.from === r.sourceId && g.location.to === r.siteId) g.location = { kind: 'travel', from: r.sourceId, to: r.sourceId, progress: 0, duration: Math.max(1, g.location.progress) }; }
  let stranded = false;
  if (r.kind === 'reintegration' && options.withdraw && r.sourceId !== r.siteId) for (const groupId of r.groupIds) { const g = find(s.forces.groups, groupId); if (g && local(g, r.siteId)) { if (playerSite(s, siteAt(s, r.sourceId), {}) && siteAt(s, r.siteId).neighbors.includes(r.sourceId)) g.location = { kind: 'travel', from: r.siteId, to: r.sourceId, progress: 0, duration: groupTravelDuration(g) }; else stranded = true; } }
  s.forces.reservations = s.forces.reservations.filter(r => r.id !== id); return ok(stranded ? 'The original source is no longer commanded. Surviving bodies remain physically stranded.' : '');
}
export function validateOperation(s, options, api = {}) { const reason = operationReason(s, { actorId: 'player', support: 40, withdrawAt: .35, ...options }, api); return reason ? no(reason) : ok(); }
export function validateGroupMove(s, groupId, targetId, api = {}) { const reason = moveReason(s, find(s.forces?.groups || [], groupId), siteAt(s, targetId), api); return reason ? no(reason) : ok(); }
export function moveReservedForceGroup(s, reservationId, groupId, targetId, api = {}) {
  const r = find(s.forces?.reservations || [], reservationId);
  if (!r || r.kind !== 'withdrawal' || r.actorId !== 'player' || !r.groupIds.includes(groupId)) return no('This journey is not part of that withdrawal commitment.');
  return forcesAction(s, 'group-move', { groupId, siteId: targetId }, { ...api, forceReservationId: reservationId });
}

// Coercion spends only carried player provision. Ordinary idle maintenance is
// still charged by tickGroups; this additional field cost buys the actual clash.
export function reservedForceClash(s, reservationId, defenderActorId, dt, api = {}) {
  const status = reservedForceStatus(s, reservationId), r = find(s.forces?.reservations || [], reservationId);
  if (!status.ok || !status.ready || r?.kind !== 'reintegration' || !Number.isFinite(dt) || dt <= 0 || daughterAt(s, r.siteId)?.id !== defenderActorId) return { ok: false, reason: status.reason || 'The named daughter no longer controls this location.', paidFraction: 0, attack: 0, defense: 0 };
  const attackers = r.groupIds.map(id => find(s.forces.groups, id)), target = siteAt(s, r.siteId), defenders = s.forces.groups.filter(g => g.actorId === defenderActorId && local(g, r.siteId));
  const demand = .04 * sum(attackers.map(g => bodies(g) * groupModifiers(g).field)) * dt;
  let remaining = demand;
  for (const g of attackers) { const paid = Math.min(g.biomass, remaining); g.biomass -= paid; remaining -= paid; s.stats.spent += paid; }
  const paidFraction = demand ? (demand - remaining) / demand : 1;
  const attack = sum(attackers.map(strength)), organs = [...BASE_ORGANS, ...LATE_ORGANS];
  const maintenance = .5 + organs.reduce((n, d) => n + (d.energy || 0) * distributedBodyMaintenanceCount(s,target,d.id), 0) + sum(defenders.map(groupUpkeep));
  const supply = target.baseEnergy + organs.reduce((n, d) => n + (d.supply || 0) * distributedBodyOperatingCount(s,target,d.id), 0);
  const physicalDefense = (sum(defenders.map(strength)) + organs.reduce((n, d) => n + (d.defense || (d.id === 'shell' ? 3 : 0)) * distributedBodyOperatingCount(s,target,d.id), 0)) * Math.min(1, supply / Math.max(1e-6, maintenance));
  const defendersState = { ...s, forces: { ...s.forces, groups: s.forces.groups.filter(g => !r.groupIds.includes(g.id)) } };
  const defense = Math.max(0, api.defenseAt?.(defendersState, target) ?? physicalDefense);
  if (paidFraction < .999999) damage(s, attackers, .003 * dt * (1 - paidFraction));
  if (attack > 0 && paidFraction > 0) { damage(s, attackers, dt * paidFraction * .003 * defense / Math.max(1, attack)); damage(s, defenders, dt * paidFraction * .003 * attack / Math.max(1, defense)); }
  cleanGroups(s); s.creatures = groupTotals(s);
  return { ok: reservedForceStatus(s, reservationId).ok, capital: reservedForceStatus(s, reservationId).capital, paidFraction, supportSpent: demand - remaining, attack, defense, progressFactor: attack / Math.max(1, defense) >= .4 ? Math.min(1.5, attack / Math.max(1, defense) * .65) : 0, ...(!reservedForceStatus(s, reservationId).ok ? { reason: reservedForceStatus(s, reservationId).reason } : {}) };
}

// Called once after all dependent job systems have been restored.
export function validateForceReservationLinks(s) {
  const reservations = s.forces?.reservations || [], expected = [];
  const marineOperations=(s.forces?.operations||[]).filter(o=>o.sourceKind==='marine');
  for(const o of marineOperations){const reason=marineOperationReceiptReason(s,o);if(reason)throw new Error(reason);if(active(o)&&o.groupIds.length&&!marineOperationSupported(s,o))throw new Error('An active marine operation lost its exact surviving local group bindings.');}
  if(new Set(marineOperations.map(o=>o.marinePassageId)).size!==marineOperations.length)throw new Error('A marine cargo packet is committed twice.');
  const fail = () => { throw new Error('A physical force reservation does not match its live commitment.'); };
  const same = (a, b) => Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((id, i) => id === b[i]);
  for(const j of s.forces.recovery?.jobs||[])if(!['completed','cancelled','lost'].includes(j.status))expected.push({id:j.reservationId,kind:j.kind==='reunion'?'brood-reunion':'battlefield-recovery',jobId:j.id,siteId:j.siteId,sourceId:j.siteId,actorId:'player',groupIds:j.groupIds});
  for(const j of s.forces.coordination?.plans||[])if(j.reservationId)expected.push({id:j.reservationId,kind:'staged-operation',jobId:j.id,siteId:j.sourceId,sourceId:j.sourceId,controllerId:'player',actorId:'player',groupIds:j.groupIds});
  for(const j of s.forces.coordination?.sequences||[])if(j.reservationId){const g=find(s.forces.groups,j.groupId),r=reservations.find(r=>r.id===j.reservationId),id=g?.location.kind==='site'?g.location.siteId:r?.siteId;expected.push({id:j.reservationId,kind:'staged-operation',jobId:j.id,siteId:id,sourceId:id,controllerId:'player',actorId:'player',groupIds:[j.groupId]});}
  for(const j of [...(s.colonyHumanResponse?.objectives||[]),...(s.colonyHumanResponse?.decoys||[])])if(j.status==='preparing')expected.push({id:j.reservationId,kind:'colony-objective',jobId:j.id,siteId:j.siteId,sourceId:j.siteId,controllerId:'player',actorId:'player',groupIds:[j.groupId]});
  for(const j of s.contestedStrategy?.operations||[])if(j.status==='staging')expected.push({id:j.reservationId,kind:'contested-strategy',jobId:j.id,siteId:j.sourceId,sourceId:j.sourceId,controllerId:'player',initialCapital:j.initialCapital,actorId:'player',groupIds:j.groupIds});
  for (const j of s.daughterPlans?.records || []) if (j.kind === 'coerce' && j.status === 'building') expected.push({ id: j.reservationId, kind: 'reintegration', jobId: j.id, siteId: j.siteId, sourceId: j.sourceId, controllerId: j.daughterId, initialCapital: j.initialCapital, actorId: 'player', groupIds: j.groupIds });
  for (const j of s.strategicOperations?.jobs || []) if (j.kind === 'withdrawal') {
    if (!j.groupIds?.length) { if (j.reservationId !== null) fail(); continue; }
    expected.push({ id: j.reservationId, kind: 'withdrawal', jobId: j.id, siteId: j.sourceId, sourceId: j.sourceId, actorId: 'player', groupIds: j.groupIds });
  }
  for (const j of s.sibling?.diplomacy?.agreements || []) if (['negotiating','active','suspended'].includes(j.status)) expected.push({ id: j.reservationId, kind: 'sibling-diplomacy', jobId: j.id, siteId: j.targetId, sourceId: j.targetId, controllerId: j.actorId, actorId: 'sibling', groupIds: [j.envoyId] });
  for (const j of s.experienceWorld?.jobs || []) if (j.status === 'building' && j.reservationId) expected.push({ id: j.reservationId, kind: 'exploration', jobId: j.id, siteId: j.siteId, sourceId: j.siteId, controllerId: 'player', actorId: 'player', groupIds: [j.groupId] });
  for(const r of s.evolutionExpeditions?.records||[])if(['preparing','encounter','working','returning'].includes(r.status))expected.push({id:r.reservationId,kind:'exploration',jobId:r.id,siteId:r.siteId,sourceId:r.siteId,controllerId:'player',actorId:'player',groupIds:[r.groupId],initialCapital:r.initialCapital});
  for (const j of s.hungerMarine?.passages || []) if (['preparing','travelling','delivered'].includes(j.status)) expected.push({id:j.reservationId,kind:'marine-passage',jobId:j.id,siteId:j.targetId,sourceId:j.sourceId,actorId:'player',groupIds:[j.groupId],initialCapital:j.initialCapital});
  for (const j of s.hungerDomains?.jobs || []) if (['survey','foothold','working','returning'].includes(j.status)) expected.push({id:j.reservationId,kind:'exploration',jobId:j.id,siteId:j.siteId,sourceId:j.siteId,controllerId:'player',actorId:'player',groupIds:j.groupIds,initialCapital:j.initialCapital});
  const rival=s.sibling?.rivalry?.plan;
  if(rival?.status==='claiming')expected.push({id:rival.reservationId,kind:'sibling-rival',jobId:rival.id,siteId:rival.targetId,sourceId:rival.targetId,controllerId:null,actorId:'sibling',groupIds:[rival.envoyId]});
  if (expected.length !== reservations.length || new Set(expected.map(j => j.id)).size !== expected.length) fail();
  for (const job of expected) {
    const r = reservations.find(r => r.id === job.id); if (!r || !same(r.groupIds, job.groupIds)) fail();
    for (const key of ['kind','jobId','siteId','sourceId','actorId','controllerId','initialCapital']) if (Object.hasOwn(job, key) && r[key] !== job[key]) fail();
  }
  return true;
}

export function moveGroupForActor(s, actorId, groupId, targetId, api = {}) {
  const movingGroup = find(s.forces?.groups || [], groupId);
  if (movingGroup?.location?.kind === 'site' && marineRequiresPassage(siteAt(s,movingGroup.location.siteId),siteAt(s,targetId))) return no('This body needs real marine transport across the ocean.');
  if (actorId !== 'sibling') return no('Only Bracken’s independent movement uses this internal order.');
  const g = find(s.forces?.groups || [], groupId), target = siteAt(s, targetId), source = g?.location.kind === 'site' ? siteAt(s, g.location.siteId) : null;
  if (!g || g.actorId !== actorId || !available(s, g) || !source || !target || source.id === target.id || !source.neighbors.includes(target.id) || source.act === 5 || target.act === 5 || (target.act || 1) > s.campaign.act || !knownTo(s, actorId, target, api)) return no('The independent group needs a free, known neighboring route.');
  if (target.owner !== 'sibling' && !(form(g.formId).id === 'scout' || form(g.formId).id === 'envoy') || target.owned || daughterAt(s, target)) return no('Only scouts and envoys may enter independent civic ground; another mind’s roots remain closed.');
  const needed = Math.max(0, passageReserve(g) - g.biomass);
  if (needed && (!sourceHeld(s, actorId, source, api) || source.biomass + 1e-8 < needed)) return no('This group lacks carried supply and cannot draw on foreign reserves.');
  if (needed) { source.biomass -= needed; g.biomass += needed; }
  g.location = { kind: 'travel', from: source.id, to: target.id, progress: 0, duration: groupTravelDuration(g) }; syncSiblingStock(s); return ok();
}

export function withdrawActorOperations(s, actorId, api = {}) {
  if (!['sibling', 'player'].includes(actorId)) return no('This withdrawal interface is limited to the named living actor.');
  for (const o of s.forces?.operations || []) if (o.actorId === actorId && active(o)) conclude(s, o, 'withdrawn', api, 'The actor ends its independent commitment.');
  return ok();
}

export function loseActorSiteGroups(s, actorId, siteId, api = {}) {
  if (!s.forces) return;
  for (const g of s.forces.groups.filter(g => g.actorId === actorId && local(g, siteId))) { loss(s, g, sum(g.capital) + g.biomass); g.capital = []; g.biomass = 0; }
  cleanGroups(s); s.creatures = groupTotals(s);
}

// Reconstructed paid material refits. Completion changes existing capital entries,
// never group identity or body count. Pending fees cannot be embarked or refunded twice.
export function adaptationsWork(s) { return s.forces?.refits || []; }
export const adaptationWork = adaptationsWork;
export function adaptationsAttention(s) { return adaptationsWork(s).reduce((n, j) => n + j.attention, 0); }
function adaptationRights(s, site, api = {}) {
  if (!site?.owned || daughterAt(s, site) || site.owner === 'sibling') return 'Refit at a nursery under your own command; another mind’s reserves are not yours.';
  const reason = authority(s, site, api); if (reason) return reason;
  if (site.owner && s.campaign?.factions?.[site.owner] && site.administration !== 'rule' && !territorialAccess(s,site)) return 'Restore this institution’s access agreement before using the local nursery.';
  if (!distributedBodyOperatingCount(s,site,'nursery')) return 'A living nursery must support the refit.';
  return '';
}
function adaptationReason(s, g, id, api = {}) {
  const definition = adaptationFor(id); if (!definition) return 'Choose an authored material adaptation.';
  const genetics = hiveMutationExpressionReason(s, 'adaptation', id); if (genetics) return genetics;
  const reason = groupReason(s, g, api); if (reason) return reason;
  if (g.adaptation) return 'This group already has an adaptation. Armor can be physically molted before a new paid refit; other adaptations need a different group.';
  if (g.location.kind !== 'site') return 'Disembark at a commanded nursery before refitting.';
  const site = siteAt(s, g.location.siteId), rights = adaptationRights(s, site, api); if (rights) return rights;
  if (!s.discoveries.includes(definition.requires)) return `Discover ${definition.requires} before this adaptation.`;
  if (definition.combatOnly && !strength(g)) return 'Layered armor requires bodies with a defensive role.';
  if (s.projects?.some(p => p.kind === 'delegate' && p.siteId === site.id) || s.descendants?.jobs?.some(p => p.siteId === site.id)) return 'Finish the pending transfer of this body’s authority before refitting.';
  const quote = adaptationQuote(g, id);
  if (site.biomass + 1e-9 < quote.cost) return `Keep ${quote.cost.toFixed(1)} biomass in this actual nursery.`;
  if (!api.allowAttentionOverextension?.(s) && api.attention && api.usedAttention && api.usedAttention(s) + quote.attention > api.attention(s)) return 'A refit needs one free attention.';
  return '';
}
export function adaptationProjectReason(s, j, api = {}) {
  const g = find(s.forces?.groups || [], j.groupId), site = siteAt(s, j.siteId);
  if (!g || g.actorId !== 'player' || !local(g, j.siteId) || g.operationId || g.adaptation || g.capital.length !== j.bodyCount || Math.abs(sum(g.capital) - j.baseCapital) > 1e-6) return 'The original bodies are no longer available for this refit.';
  if (reservationAssignment(s, g) || projectAssignment(s, g)) return 'Another physical commitment conflicts with this refit.';
  return adaptationRights(s, site, api);
}
const adaptationRefund = j => j.cost * Math.max(0, 1 - j.progress / j.duration);
function removeAdaptationJob(s, j) { if (j) s.forces.refits = s.forces.refits.filter(x => x.id !== j.id); }
function abandonAdaptation(s, j, api = {}, reason = 'lost') {
  if (!j || !adaptationsWork(s).some(x => x.id === j.id)) return;
  s.stats.lost += j.cost; removeAdaptationJob(s, j);
  note(s, api, `The unfinished refit is ${reason}. Its committed material is lost; no free adaptation is installed.`, 'warning');
}
function adaptationCancelReason(s, j, api = {}) { return !j ? 'This refit no longer exists.' : adaptationRights(s, siteAt(s, j.siteId), api); }
export function adaptationsAction(s, action, p = {}, api = {}) {
  if (!['group-adapt', 'adaptation-cancel'].includes(action)) return null;
  if (s.ending || s.event) return no('Resolve the current moment before changing commitments.');
  if (action === 'adaptation-cancel') {
    const j = find(adaptationsWork(s), p.id), reason = adaptationCancelReason(s, j, api); if (reason) return no(reason);
    const refund = adaptationRefund(j); siteAt(s, j.siteId).biomass += refund; s.stats.spent -= refund; s.stats.lost += j.cost - refund; removeAdaptationJob(s, j);
    return ok(`${refund.toFixed(1)} unworked biomass returns only to the original nursery.`);
  }
  const g = find(s.forces?.groups || [], p.groupId), id = p.adaptationId || p.id;
  const reason = adaptationReason(s, g, id, api); if (reason) return no(reason);
  const quote = adaptationQuote(g, id), site = siteAt(s, g.location.siteId);
  site.biomass -= quote.cost; s.stats.spent += quote.cost;
  const job = { id: `r${++s.forces.serial}`, groupId: g.id, siteId: site.id, adaptationId: id, ...quote, progress: 0, startedAt: s.elapsed };
  s.forces.refits.push(job); return { ok: true, message: 'The original bodies are committed to a paid local refit.', jobId: job.id };
}
export function adaptationsTick(s, forecast, dt, api = {}) {
  if (!Number.isFinite(dt) || dt <= 0 || s.ending) return;
  for (const j of [...adaptationsWork(s)]) {
    const reason = adaptationProjectReason(s, j, api);
    if (reason) { abandonAdaptation(s, j, api, reason); continue; }
    const rate = clamp(forecast?.adaptationRates?.[j.id]?.rate || 0, 0, 1);
    j.progress = Math.min(j.duration, j.progress + dt * rate);
    if (j.progress < j.duration) continue;
    const g = find(s.forces.groups, j.groupId), multiplier = 1 + j.cost / j.baseCapital;
    g.capital = g.capital.map(cost => cost * multiplier); g.adaptation = { id: j.adaptationId, investment: j.cost };
    removeAdaptationJob(s, j); note(s, api, `${adaptationFor(j.adaptationId).name} completes on the same ${g.capital.length} bodies at ${siteAt(s, j.siteId).name}.`, 'story');
  }
}
export function adaptationsLostSite(s, site, api = {}) {
  const id = typeof site === 'string' ? site : site?.id;
  for (const j of [...adaptationsWork(s)]) if (j.siteId === id) abandonAdaptation(s, j, api, 'lost with its nursery');
}
function adaptationJobView(s, j, api, forecast) {
  return { ...structuredClone(j), name: adaptationFor(j.adaptationId).name, siteName: siteAt(s, j.siteId).name, sourceName: siteAt(s, j.siteId).name, rate: forecast?.adaptationRates?.[j.id]?.rate || 0, reason: adaptationProjectReason(s, j, api) || forecast?.adaptationRates?.[j.id]?.reason || '', cancelReason: adaptationCancelReason(s, j, api), refund: adaptationRefund(j) };
}

function contestProjectAt(s, siteId, api, projectId = null) {
  const civic = api.institutionsProjectAt?.(s, siteId, projectId ?? undefined); if (civic?.siteId === siteId && (!projectId || civic.id === projectId)) return civic;
  const lineage = api.motherProjectAt?.(s, siteId, projectId ?? undefined); if (lineage?.siteId === siteId && (!projectId || lineage.id === projectId)) return lineage;
  const old = s.campaign?.factions?.[siteAt(s, siteId)?.owner]?.project; return old?.siteId === siteId && (!projectId || old.id === projectId) ? old : null;
}
function disruptContestProject(s, siteId, projectId, api) {
  const civic = api.institutionsProjectAt?.(s, siteId, projectId); if (civic?.id === projectId && civic.siteId === siteId) return !!api.institutionsDisrupt?.(s, projectId, api);
  const lineage = api.motherProjectAt?.(s, siteId, projectId); if (lineage?.id === projectId && lineage.siteId === siteId) return !!api.motherDisrupt?.(s, projectId, api);
  const f = s.campaign?.factions?.[siteAt(s, siteId)?.owner], old = f?.project;
  if (!old || old.id !== projectId || old.siteId !== siteId) return false;
  f.lost += old.cost; f.project = null; f.cooldown = Math.max(60, f.cooldown); return true;
}
export function recruitForActor(s, actorId, source, formId, api = {}) {
  source = typeof source === 'string' ? siteAt(s, source) : source;
  if (actorId === 'sibling' || actorId === 'player' || !form(formId) || !source || !sourceHeld(s, actorId, source, api)) return null;
  return recruit(s, actorId, source, formId, api);
}

// Called only after an authoritative successful rescue transaction validates its proof.
export function interruptSwarmRaid(s,id,api={}) { const o=find(s.forces?.operations,id);if(o?.kind==='raid'&&active(o))conclude(s,o,'withdrawn',api,'A human rescue breaks captive custody and disables the field processor; surviving raiders withdraw.'); }

function stagedEscrow(s,spec,api){const p=api.stagedForcePlan;return p&&s.forces?.coordination?.plans.includes(p)&&p.status==='preparing'&&p.progress>=20-1e-8&&p.sourceId===spec.sourceId&&p.targetId===(spec.siteId||spec.targetId)&&p.kind===spec.kind&&p.supportKg===spec.support&&p.escrowKg+1e-8>=spec.support&&JSON.stringify(p.groupIds)===JSON.stringify(spec.groupIds)&&s.forces.reservations.some(r=>r.id===p.reservationId&&r.kind==='staged-operation'&&r.jobId===p.id)?p:null;}
function extractionQuote(s,p,api={}){const o=s.forces?.operations.find(o=>o.id===p.operationId&&o.actorId==='player');if(!o||!['fighting','holding'].includes(o.status)||o.sourceKind!=='site'||o.kind==='raid'||o.communityRoute||o.conventionalTransport)return no('Extract only an arrived ordinary local operation. Custody, ocean packets and chartered convoys keep their own return controls.');const from=siteAt(s,o.targetId),to=siteAt(s,o.sourceId),gs=o.groupIds.map(id=>find(s.forces.groups,id)).filter(Boolean);if(!from||!to||from.id===to.id||!from.neighbors.includes(to.id)||!sourceHeld(s,'player',to,api))return no('An adjacent commanded return source must still survive.');const route=livingConflictLinkReason(s,from.id,to.id)||marinePassageReason(s,from,to)||authority(s,to,api);if(route)return no(route);if(gs.length!==o.groupIds.length||gs.some(g=>!local(g,from.id)||rescueAssignment(s,g)||reservationAssignment(s,g)||moltAssignment(s,g)||projectAssignment(s,g)))return no('Every group must be present and free of custody, molting or another reservation.');const rear=p.rearguardIds||[];if(!Array.isArray(rear)||new Set(rear).size!==rear.length||rear.some(id=>!o.groupIds.includes(id))||rear.length>=gs.length)return no('Leave only a distinct subset as rearguard; at least one body must return.');const returning=gs.filter(g=>!rear.includes(g.id)),share=o.support/gs.length;const journeys=returning.map(g=>({groupId:g.id,tissueKg:sum(g.capital),carriedKg:g.biomass+share,travelSeconds:groupTravelDuration(g),maintenanceKg:groupTravelDuration(g)*.04*bodies(g)*groupModifiers(g).field}));if(journeys.some(j=>j.carriedKg>10000||j.carriedKg+1e-8<j.maintenanceKg))return no('The operation’s own carried food cannot fund every selected return journey. Resupply it or choose a different surviving group; source food is not teleported forward.');return {ok:true,name:rear.length?'Extract survivors; leave the rearguard fighting':'Withdraw all surviving groups',fromId:from.id,toId:to.id,fromName:from.name,toName:to.name,returningIds:returning.map(g=>g.id),rearguardIds:[...rear],returningTissueKg:sum(returning.map(g=>sum(g.capital))),rearguardTissueKg:sum(gs.filter(g=>rear.includes(g.id)).map(g=>sum(g.capital))),supplyTransferredKg:share*returning.length,estimatedSeconds:Math.max(...journeys.map(j=>j.travelSeconds)),roles:gs.map(g=>({name:form(g.formId)?.name||g.formId,role:rear.includes(g.id)?'Rear guard remains':'Physically returning',count:g.capital.length,readiness:g.readiness,tissueKg:sum(g.capital)})),maintenanceKg:sum(journeys.map(j=>j.maintenanceKg)),journeys,warning:'Returned groups physically travel and consume their own food. The rear guard stays in the original battle and takes its real casualties; it is not destroyed for a guaranteed escape. Custody and cargo outside these groups are not moved.'};}
function executeExtraction(s,p,q,api){for(const x of s.forces.coordination?.screens||[])if(x.operationId===p.operationId&&x.endedAt===null)x.endedAt=s.elapsed;const o=find(s.forces.operations,p.operationId),gs=q.returningIds.map(id=>find(s.forces.groups,id)),share=o.support/o.groupIds.length;for(const g of gs){g.biomass+=share;g.operationId=null;g.location={kind:'travel',from:q.fromId,to:q.toId,progress:0,duration:groupTravelDuration(g)};}o.support-=q.supplyTransferredKg;o.groupIds=o.groupIds.filter(id=>!q.returningIds.includes(id));if(!o.groupIds.length){o.status='withdrawn';o.reason='All survivors began their funded physical extraction.';o.support=0;}else{o.initialCapital=Math.max(sum(o.groupIds.map(id=>sum(find(s.forces.groups,id).capital))),o.initialCapital-q.returningTissueKg);o.reason='A deliberately retained rear guard remains in the actual battle.';}return {ok:true,message:q.rearguardIds.length?'Selected survivors begin returning; the rear guard remains exposed at the objective.':'Survivors begin their actual return route.'};}
function coordinationApi(s,api={}){return {groupName:g=>form(g.formId)?.name||g.formId,reservationReason:forceReservationReason,quoteStage:(s,step,plan)=>coordinationStageQuote(s,step,plan,api),executeStage:(s,step,plan,q)=>coordinationStageExecute(s,step,plan,q,api),stageStatus:(s,step,receipt,plan)=>coordinationStageStatus(s,step,receipt,plan,api),sourceHeld:(s,id)=>sourceHeld(s,'player',siteAt(s,id),api),operationPreview:(s,p)=>operationPreview(s,p,api),reserve:reserveForceGroups,release:releaseForceGroups,launch:(s,p,spec)=>{const r=launchOperation(s,spec,{...api,stagedForcePlan:p});if(r.ok)releaseForceGroups(s,p.reservationId);return r;},workFactor:(s,f)=>{const demand=forceCoordinationAttention(s);return demand?Math.min(1,Math.max(0,(f.operationAttentionAvailable??0)-s.forces.operations.filter(o=>active(o)&&o.actorId==='player').reduce((n,o)=>n+o.attention,0))/demand):0;},operationWorkFactor:(s,f,o)=>Math.min(1,Math.max(0,f.operationAttentionAvailable??0)/Math.max(1,s.forces.operations.filter(o=>active(o)&&o.actorId==='player').reduce((n,o)=>n+o.attention,0))),extractionQuote:(s,p)=>extractionQuote(s,p,api),extract:(s,p,q)=>executeExtraction(s,p,q,api)};}
export function forcesCoordinationQuote(s,action,p={},api={}){return forceRecoveryQuote(s,action,p,recoveryApi(s,api))||forceCoordinationQuote(s,action,p,coordinationApi(s,api));}
export {forceCoordinationHeld};
function operationCoordinationOffers(s,o,api){const ids=o.groupIds.filter(id=>find(s.forces.groups,id)?.capital.length),existing=s.forces.coordination?.screens.find(x=>x.operationId===o.id&&x.endedAt===null);const first=existing?.screenIds[0]===ids[0]&&ids.length>1?ids[1]:ids[0];const requests=[{action:'force-screen-set',payload:{operationId:o.id,screenIds:first?[first]:[],reserveIds:ids.filter(id=>id!==first).slice(-1)}},{action:'force-extract',payload:{operationId:o.id,rearguardIds:[]}}];if(existing)requests.push({action:'force-screen-set',payload:{operationId:o.id,screenIds:[],reserveIds:[]}});if(ids.length>1)requests.push({action:'force-extract',payload:{operationId:o.id,rearguardIds:[ids[0]]}});return requests.map(x=>({...x,quote:forcesCoordinationQuote(s,x.action,x.payload,api)}));}

function coordinationStageQuote(s,step,plan,api){
 if(!['group-move','group-supply'].includes(step.action))return api.quoteCoordinationStage?.(s,step,plan)||no('This colony stage has no current owner.');
 const g=find(s.forces.groups,step.payload.groupId),reason=step.action==='group-move'?moveReason(s,g,siteAt(s,step.payload.siteId),api):supplyReason(s,g,api);if(reason)return no(reason);if(g.location.kind!=='site')return no('Stage supply requires a real local site, not an ark.');const source=siteAt(s,g.location.siteId),amount=step.payload.amount??30;if(step.action==='group-supply'&&(!Number.isFinite(amount)||amount<=0||amount>1000))return no('Choose a finite supply transfer up to 1,000 kg.');const costKg=step.action==='group-move'?Math.max(0,passageReserve(g)-g.biomass):Math.min(amount,source.biomass,1000-g.biomass);return {ok:true,costKg,budgetKind:'site-food',sourceReserveKg:source.biomass,sourceId:source.id,duration:step.action==='group-move'?groupTravelDuration(g):0};
}
function coordinationStageExecute(s,step,plan,q,api){if(!['group-move','group-supply'].includes(step.action))return api.executeCoordinationStage?.(s,step,plan)||no('This colony stage has no current owner.');const g=find(s.forces.groups,step.payload.groupId),fromId=g.location.siteId,before=siteAt(s,fromId).biomass,r=forcesAction(s,step.action,step.payload,api);if(!r.ok)return r;return {...r,costKg:before-siteAt(s,fromId).biomass,budgetKind:'site-food',receipt:{owner:'forces',action:step.action,groupId:g.id,fromId,toId:step.action==='group-move'?step.payload.siteId:fromId,at:s.elapsed,duration:step.action==='group-move'?g.location.duration:0,arrivedAt:step.action==='group-move'?null:s.elapsed}};}
function coordinationStageStatus(s,step,r,plan,api){if(r.owner!=='forces')return api.coordinationStageStatus?.(s,step,r,plan)||{status:'failed',reason:'The original stage owner cannot prove completion.'};if(r.action==='group-supply')return {status:'completed',reason:'The exact paid handoff was completed.'};const g=find(s.forces.groups,r.groupId);if(!g||!g.capital.length)return {status:'failed',reason:'The travelling group has been lost.'};if(r.arrivedAt!==null)return {status:'completed',reason:'The assigned group physically arrived.'};if(g.location.kind==='travel'&&g.location.from===r.fromId&&g.location.to===r.toId&&g.location.duration===r.duration)return {status:'pending',reason:'The assigned group is still physically travelling.'};return {status:'failed',reason:'The assigned group no longer follows the issued route.'};}

function recoveryApi(s,api={}){return {bodyLimit:NATIVE_GROUP_BODY_LIMIT,groupName:g=>form(g.formId)?.name||g.formId,groupReason:(s,g)=>groupReason(s,g,api),nurseryReason:(s,t)=>!t||t.ruined||!(t.health>0)?'A surviving, functioning nursery must receive this work.':adaptationRights(s,t,api),collectionCapacity:g=>['hive_porter','hive_crawler','carrier'].includes(g.formId)?sum(g.capital)*.25:0,defense:strength,upkeep:groupUpkeep,reserve:reserveForceGroups,release:releaseForceGroups,passageReserve,travelDuration:groupTravelDuration,movePairReason:(s,gs,t,reservationId)=>{const reasons=gs.map(g=>moveReason(s,g,t,{...api,forceReservationId:reservationId})).find(Boolean);if(reasons)return reasons;const source=siteAt(s,gs[0].location.siteId),deficit=sum(gs.map(g=>Math.max(0,passageReserve(g)-g.biomass)));return deficit>(playerSite(s,source,api)?source.biomass:0)+1e-8?'The same local bank cannot fund both return passages. Provision both groups before collection.':'';},moveReason:(s,g,t,reservationId)=>moveReason(s,g,t,{...api,forceReservationId:reservationId}),move:(s,g,t,reservationId)=>forcesAction(s,'group-move',{groupId:g.id,siteId:t.id},{...api,forceReservationId:reservationId}),supplied:(s,g,f,j)=>j.status==='collecting'?g.biomass>0:playerSite(s,siteAt(s,g.location.siteId),api)?(f.siteRates?.[g.location.siteId]?.maintenanceFactor??0)>=.999:g.biomass>0,fieldWorkFactor:(s,id,f)=>api.forceRecoveryFieldWorkFactor?.(s,id,f)??Math.min(1,Math.max(0,(f.operationAttentionAvailable??0)-sum(s.forces.operations.filter(o=>active(o)&&o.actorId==='player').map(o=>o.attention))-forceCoordinationAttention(s))/Math.max(.5,forceRecoveryFieldAttention(s))),workFactor:(s,id,f)=>api.forceRecoveryWorkFactor?.(s,id,f)??0};}
export function forcesRecoveryQuote(s,action,p={},api={}){return forceRecoveryQuote(s,action,p,recoveryApi(s,api));}
