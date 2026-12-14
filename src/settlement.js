import {settlementCohortAccounted} from './settlement-identity.js';
export {settlementUnificationQuote,settlementUnificationCommit,validateSettlementUnification} from './settlement-identity.js';
import {motherResidenceCapacity,motherResidenceRates,residenceOwner,migrationResidenceLandingReason,migrationHostedExitPopulation,migrationHostedExitCohort} from './migration-residence.js';
import { earthDomainForState } from './earth-setting.js';
import {migrationLandingCohorts,migrationProofKey} from './migration-proof.js';
import { regionalPassengerBoarding } from './regional-transport.js';
import { distributedBodyOperatingCount } from './distributed-body.js';
import {cohortPortraitMovement,cohortPortraitUncertain,cohortPortraitBeforeEmbark} from './cohort-portrait-reservations.js';
import {hungerIncorporationNativePopulation} from './hunger-incorporation.js';
import { retainedNativePopulation } from './hunger-minds-continuity.js';
import { reserveCivicPledge, pledgedAmount, payCivicShare, civicPledge } from './civic-commitments.js';
import { aboard, currentVesselId, vesselById, vesselBodyFor, fleetVessels, fleetRecord } from './fleet-state.js';
import { agreementAccess, territorialAccess, daughterAt } from './governance.js';
import { BLOCS } from './world-content.js';

// People are located records. Civic participation does not convey command over
// the host body's organs, and a body's destruction does not silently kill a city.
export const SETTLEMENT_TERMS = Object.freeze({ population: 100000, setupCost: 150, playerCost: 300, partnerCost: 200, duration: 180, energy: 3, attention: 2, serviceEnergy: 2, serviceBiomass: .1, qualificationDuration: 120, compensation: 100 });
const find = (items, id) => items.find(item => item.id === id);
const place = (s, id) => find(s.sites, id);
const name = id => find(BLOCS, id)?.name || 'Unrecorded civic representation';
const live = p => ['building', 'active', 'breached'].includes(p.status);
const complete = p => p.progress >= SETTLEMENT_TERMS.duration;
const state = s => s.settlements || (s.settlements = createSettlements());
const good = (message = '') => ({ ok: true, message });
const bad = message => ({ ok: false, message });
const note = (s, api, text, tone = 'story') => api.note?.(s, text, tone);
const record = (s, p, text) => { p.history.push({ time: s.elapsed, text }); p.history = p.history.slice(-40); };
const commanded = (s, site) => !!site?.owned && !daughterAt(s, site) && site.owner !== 'sibling';
const livingHeart = site => !!(site?.core || site?.organs?.heart || site?.organs?.stellar_heart);
const onboard = s => (s.settlements?.cohorts || []).filter(c => c.location === 'ark' && aboard(s,c));
const aboardCount = s => onboard(s).reduce((total, c) => total + c.count, 0);
const cohortPopulation = (s, p) => p.cohortIds.reduce((total, id) => { const c = find(s.settlements.cohorts, id); return total + (c?.location === 'site' && c.siteId === p.siteId ? c.count : 0); }, 0);
const civicConsent = (s, id) => typeof id === 'string' && Object.hasOwn(s.campaign.factions, id) && !!agreementAccess(s, id) && s.campaign.factions[id].relation >= 20;

function regionalOriginName(s,id){
 const from=s.regionalTransport?.passengerReceipts?.find(r=>r.id===id)?.fromId;
 return from?.startsWith('site:')?place(s,from.slice(5))?.name||'Unrecorded regional origin':from?.startsWith('domain:')?earthDomainForState(s,from.slice(7))?.name||'Unrecorded regional origin':'Unrecorded regional origin';
}
export function createSettlements() { return { version: 1, serial: 0, cohorts: [], programs: [] }; }
export function settlementWork(s) { return (s.settlements?.programs || []).filter(p => p.status === 'building').map(p => ({ ...p, energy: SETTLEMENT_TERMS.energy, attention: SETTLEMENT_TERMS.attention })); }
export function settlementAttention(s) { return settlementWork(s).length * SETTLEMENT_TERMS.attention; }
export function settlementDemand(s, site) { const id = typeof site === 'string' ? site : site?.id; return settlementWork(s).filter(p => p.siteId === id).length * SETTLEMENT_TERMS.energy; }
/** Located residents, not program badges, create continuing life-support needs.
 * The original native outpost census is not invented again as passengers. */
export function settlementResidentPopulation(s, site) {
  const target = typeof site === 'string' ? place(s, site) : site;
  if (target?.act !== 5) return 0;
  return (s.settlements?.cohorts || []).filter(c => c.location === 'site' && c.siteId === target.id).reduce((n, c) => n + c.count, 0);
}
export function settlementServiceDemand(s, site) { return settlementResidentPopulation(s, site) / SETTLEMENT_TERMS.population * SETTLEMENT_TERMS.serviceEnergy; }
export function settlementBiomassDemand(s, site) { return settlementResidentPopulation(s, site) / SETTLEMENT_TERMS.population * SETTLEMENT_TERMS.serviceBiomass; }
export function settlementHabitatCapacity(s, site) {
  const target = typeof site === 'string' ? place(s, site) : site;
  if(residenceOwner(s,target?.id)==='mother')return motherResidenceCapacity(s,target.id);
  if (target?.act !== 5 || !target.owned || target.ruined || !livingHeart(target)) return 0;
  const collective = (s.settlements?.programs || []).filter(p => p.siteId === target.id && live(p)).reduce((n, p) => n + p.progress / SETTLEMENT_TERMS.duration, 0);
  return Math.floor((distributedBodyOperatingCount(s, target, 'canopy_organ') + collective) * SETTLEMENT_TERMS.population);
}
export function settlementSupportFraction(s, site, rates = {}) {
  const demand = settlementBiomassDemand(s, site);
  if (!demand) return 1;
  return Math.max(0, Math.min(1, settlementHabitatCapacity(s, site) / settlementResidentPopulation(s, site), rates.service ?? 0, (rates.settlementUpkeep ?? rates.settlementSupport ?? 0) / demand));
}

// The regional receiver loses its occupancy when passengers embark. Follow only
// those same receipt-backed people to their real offworld home; never a census.
export function offworldMigrationView(s, forecast = {}) {
  const proof=s.settlements?.migrationSupport||{}, candidates=migrationLandingCohorts(s);
  const cohorts=candidates.map(c=>{
    const site=place(s,c.siteId),hosted=residenceOwner(s,c.siteId)==='mother',rates=hosted?motherResidenceRates(s,c.siteId):forecast.siteRates?.[c.siteId]||{};
    const valid=hosted?motherResidenceCapacity(s,c.siteId)>0:site?.owned&&!site.ruined&&livingHeart(site)&&site.health>=.8;
    const fraction=valid?Math.max(0,Math.min(1,settlementSupportFraction(s,site,rates),rates.maintenanceFactor||0)):0;
    const supportedPeople=Math.floor(c.count*(fraction>=1-1e-9?1:fraction));
    const prior=proof[c.cohortId],key=migrationProofKey(c);
    const seconds=prior?.key===key&&prior.supportedPeople===supportedPeople?prior.seconds:0;
    return {...c,key,supportedPeople,seconds,sustainedPeople:seconds>=120?supportedPeople:0};
  });
  return {people:cohorts.reduce((n,c)=>n+c.count,0),supportedPeople:cohorts.reduce((n,c)=>n+c.supportedPeople,0),sustainedPeople:cohorts.reduce((n,c)=>n+c.sustainedPeople,0),landings:Math.min(new Set(cohorts.filter(c=>c.supportedPeople>0).map(c=>c.arrivalId)).size,new Set(cohorts.filter(c=>c.supportedPeople>0).map(c=>c.departureId)).size),sustainedLandings:Math.min(new Set(cohorts.filter(c=>c.sustainedPeople>0).map(c=>c.arrivalId)).size,new Set(cohorts.filter(c=>c.sustainedPeople>0).map(c=>c.departureId)).size),seconds:cohorts.length?Math.min(...cohorts.map(c=>c.seconds)):0,cohorts};
}
function migrationSupportTick(s,forecast,dt,hosted=false){
  if(!(dt>0&&Number.isFinite(dt)))return;
  const view=offworldMigrationView(s,forecast),next={};
  for(const c of view.cohorts){if((residenceOwner(s,c.siteId)==='mother')!==hosted){if(s.settlements.migrationSupport?.[c.cohortId])next[c.cohortId]=s.settlements.migrationSupport[c.cohortId];continue;}next[c.cohortId]={key:c.key,supportedPeople:c.supportedPeople,seconds:c.supportedPeople>0?Math.min(120,c.seconds+dt):0};}
  s.settlements.migrationSupport=next;
}

function hostReason(s, site, api = {}) {
  if (!site?.discovered || site.act !== 5) return 'Choose a known stellar destination.';
  if (!commanded(s, site) || !livingHeart(site)) return 'Establish a viable stellar heart under your own command; another mind’s holding is not yours to settle.';
  const authority = api.authorityReason?.(s, site); if (authority) return authority;
  if (site.administration === 'rule' || s.campaign.policies.authority === 'rule') return 'Independent civic partners refuse settlement under direct rule.';
  if (site.owner && !territorialAccess(s,site)) return 'The destination’s own institution must grant access; passenger consent cannot replace its rights.';
  if (site.lineage && !s.late.mother.parley) return 'Mother must consent to a collective program in this lineage holding.';
  if (api.descendantsSiteBusy?.(s, site.id)) return 'Finish the descendant birth already committed at this shore before making another civic promise.';
  if (s.projects.some(p => p.kind === 'delegate' && p.siteId === site.id)) return 'Finish or cancel the transfer of this body before making a new civic promise.';
  return '';
}
function populationReason(s) { return aboardCount(s) === s.late.ark.passengers ? '' : 'The passenger manifest does not match the people aboard. Restore a valid memory before moving them.'; }
function reservedCohort(s, id) { return (s.settlements?.programs || []).some(p => live(p) && p.cohortIds.includes(id)) || (s.hungerUnification?.jobs || []).some(j => j.status === 'building' && j.sourceCohortId === id); }

/** Extra checks after late.js has checked the actual embarkation port. */
export function passengerEmbarkReason(s, site) {
  if(migrationHostedExitPopulation(s,site?.id)>0){const invalid=populationReason(s);if(invalid)return invalid;return (s.settlements?.cohorts||[]).some(c=>migrationHostedExitCohort(s,c,site.id)&&reservedCohort(s,c.id))?'Resolve these residents’ existing collective or identity commitment before re-embarking.':'';}
  if (site?.owner && Object.hasOwn(s.campaign.factions, site.owner) && (!civicConsent(s, site.owner)||!territorialAccess(s,site))) return 'The local civic institution requires an active agreement and 20 relation before consenting to embarkation.';
  const invalid = populationReason(s); if (invalid) return invalid;
  const cohorts = (s.settlements?.cohorts || []).filter(c => c.location === 'site' && c.siteId === site.id);
  if (cohorts.some(c => reservedCohort(s, c.id))) return 'These residents have an ongoing collective or identity commitment. Explicitly cancel or complete it before asking them to embark again.';
  if (cohorts.some(c => c.civicId && !civicConsent(s, c.civicId))) return 'The returning residents’ own civic institution has withdrawn consent to embarkation.';
  return '';
}
function newCohort(s, data) { const c = { id: `passenger-${++state(s).serial}`, ...data }; s.settlements.cohorts.push(c); return c; }
function portion(s, c, count) {
  if (count === c.count) return c;
  cohortPortraitUncertain(s,c.id,'The original passenger cohort was divided without identifying which part carried this person. Their whereabouts remain unconfirmed.');
  c.count -= count;
  const { id, unificationDispositions, ...copy } = c;
  return newCohort(s, { ...copy, count });
}
/** Source population is debited exactly once; re-embarkation keeps its origins. */
export function embarkPassengers(s, site, count, api = {}) {
  state(s);
  const problem = passengerEmbarkReason(s, site); if (problem) return bad(problem);
  if (!Number.isSafeInteger(count) || count < 1 || count > site.population - (retainedNativePopulation(s, site)+hungerIncorporationNativePopulation(s, site)) || count + s.late.ark.passengers > s.late.ark.passengerCapacity) return bad('Choose a real, available passenger population.');
  const hosted=residenceOwner(s,site.id)!=='player'&&migrationHostedExitPopulation(s,site.id)>0;
  if(hosted&&count>migrationHostedExitPopulation(s,site.id))return bad('Only the exact independently admitted residents may exercise this hosted exit.');
  const native = site.population - s.settlements.cohorts.filter(c => c.location === 'site' && c.siteId === site.id).reduce((n,c) => n+c.count,0);
  if (native < (retainedNativePopulation(s, site)+hungerIncorporationNativePopulation(s, site))) return bad('The native census cannot locate the supported household separately from passenger records.');
  let remaining = count;
  for (const c of [...s.settlements.cohorts].filter(c => c.location === 'site' && c.siteId === site.id&&(!hosted||migrationHostedExitCohort(s,c,site.id)))) {
    if (!remaining) break;
    cohortPortraitBeforeEmbark(s,c);
    const moving = portion(s, c, Math.min(remaining, c.count));
    remaining -= moving.count;
    if(moving.regionalArrivalId){const previous=[...(s.fleet?.history||[])].reverse().find(h=>{if(h.kind!=='landed-passengers'||h.siteId!==site.id||h.time!==c.settledAt)return false;try{return JSON.parse(h.detail).cohortIds.includes(c.id);}catch{return false;}});fleetRecord(s,'reembarked-passengers',currentVesselId(s),{siteId:site.id,targetId:site.id,amount:moving.count,detail:JSON.stringify({cohortId:moving.id,previousCohortId:c.id,landingEventId:previous?.id||null})});}
    moving.location = 'ark'; moving.vesselId=currentVesselId(s); moving.siteId = null; if(!moving.regionalArrivalId)moving.embarkedAt = s.elapsed;cohortPortraitMovement(s,moving,'embark',site.id,currentVesselId(s));
  }
  // Existing located cohorts are re-embarked first. Only the remaining native
  // census can contain regional arrivals; do not debit either population twice.
  for(const part of regionalPassengerBoarding(s,site.id,remaining)) {
    const receipt=s.regionalTransport.passengerReceipts?.find(r=>r.id===part.regionalArrivalId);
    newCohort(s,{count:part.count,regionalPortId:site.id,originId:receipt?site.id:null,civicId:null,consent:receipt?'voluntary':'unknown',location:'ark',vesselId:currentVesselId(s),siteId:null,embarkedAt:s.elapsed,settledAt:null,...(receipt?{regionalArrivalId:receipt.id}:{})});
    remaining-=part.count;
  }
  if (remaining) newCohort(s, { count: remaining, originId: site.id, civicId: s.campaign.factions[site.owner] ? site.owner : null, consent: 'voluntary', location: 'ark', vesselId:currentVesselId(s), siteId: null, embarkedAt: s.elapsed, settledAt: null });
  site.population -= count; s.late.ark.passengers += count;
  if (site.id === 'metropolis') s.campaign.city.population = site.population;
  note(s, api, `${count.toLocaleString('en-US')} people embark at ${site.name}. Their original homes and civic representation remain in the passenger manifest.`);
  return good();
}
// All ordinary passenger landings use the same located-record transfer. Callers
// finish their own authority, manifest, capacity, and payment checks first.
function landPassengerCohorts(s, site, cohorts, body) {
  const count = cohorts.reduce((n, c) => n + c.count, 0);
  for (const c of cohorts) { c.location = 'site'; c.siteId = site.id; c.settledAt = s.elapsed;cohortPortraitMovement(s,c,'arrival',site.id,c.vesselId||currentVesselId(s)); }
  site.population += count; body.passengers -= count;
  if (site.id === 'metropolis') s.campaign.city.population = site.population;
  return count;
}
function earthReceivingReason(s, site, api) {
  if (!site?.discovered || (site.act || 1) >= 5) return 'Choose a discovered Earth receiving shelter.';
  if (!commanded(s, site) || !livingHeart(site) || site.ruined || !(site.health >= .8)) return 'Restore a healthy living shelter under your own direction at this exact destination.';
  if (site.administration === 'rule' || s.campaign.policies?.authority === 'rule' || (s.forces?.occupations || []).some(o => o.siteId === site.id)) return 'Passengers cannot be landed into occupation or imposed rule.';
  if (!site.owner || !s.campaign.factions[site.owner] || !territorialAccess(s, site) || s.campaign.factions[site.owner].relation < 20) return 'The receiving civic owner must grant actual local access and retain at least 20 relation.';
  const authority = api.authorityReason?.(s, site); if (authority) return authority;
  if (site.lineage || api.motherOwnsPort?.(s, site.id)) return 'A lineage holding has not granted these civilians an Earth receiving agreement.';
  if (api.descendantsSiteBusy?.(s, site.id) || (s.projects || []).some(p => p.kind === 'delegate' && p.siteId === site.id)) return 'Finish the receiving body’s existing transfer or differentiation commitment first.';
  return '';
}
/** Explicit, read-only Earth receiver/manifest quote. Prospective mode checks a
 * proposed receiver without treating passage or a berth as a completed rescue.
 * Native fleet voyage validation remains responsible for route and provisions. */
export function earthPassengerLandingQuote(s, p = {}, api = {}) {
  const v = typeof p.vesselId === 'string' ? vesselById(s, p.vesselId) : null;
  const target = typeof p.targetId === 'string' ? place(s, p.targetId) : null;
  const q = { vesselId: v?.id || null, sourceId: v?.body.location || null, siteId: target?.id || null, targetId: target?.id || null, prospective: p.prospective === true, cost: SETTLEMENT_TERMS.setupCost, count: 0, cohortIds: [], cohorts: [], receiverReason: '' };
  const result = (reason = '') => ({ ...q, ok: !reason, message: reason, reason });
  if (s.ending || s.event || s.lifeStory?.pending) return result('Resolve the current moment before landing civilians.');
  if (!v || !target) return result('Choose an explicit existing vessel and receiving destination.');
  if ((p.actorId || 'player') !== 'player' || v.controllerId !== 'player') return result('The named vessel must be under your actual command.');
  if (!v.body.built || v.body.passengerCapacity < 1 || v.lostAt !== null) return result('Use an operational inhabited vessel with a real passenger manifest.');
  if (!q.prospective && (v.body.voyage || v.body.location !== target.id)) return result('Arrive with this exact vessel at this exact receiving shelter before landing passengers.');
  if (q.prospective && ((place(s, v.body.location)?.act || 1) >= 5 || v.body.voyage && v.body.voyage.to !== target.id)) return result('Choose this Earth passage’s actual intended receiving shelter.');
  if (!Array.isArray(s.settlements?.cohorts)) return result('A located passenger manifest is required; no passenger records can be invented.');
  const aboard = s.settlements.cohorts.filter(c => c.location === 'ark' && (c.vesselId || 'vessel-1') === v.id);
  const occurrences = new Map();
  for (const c of s.settlements.cohorts) occurrences.set(c.id, (occurrences.get(c.id) || 0) + 1);
  if (!Number.isSafeInteger(v.body.passengers) || v.body.passengers < 0 || v.body.passengers > v.body.passengerCapacity || aboard.some(c => typeof c.id !== 'string' || occurrences.get(c.id) !== 1 || !Number.isSafeInteger(c.count) || c.count < 1 || c.count > 3000000 || c.siteId !== null) || aboard.reduce((n, c) => n + c.count, 0) !== v.body.passengers) return result('The passenger manifest does not match the people aboard. Restore a valid memory before moving them.');
  if (aboard.some(c => reservedCohort(s, c.id))) return result('An ongoing collective commitment reserves these passengers; resolve it before landing them.');
  const eligible = aboard.filter(c => c.consent === 'voluntary' && !!place(s, c.originId) && c.civicId === target.owner && !!s.campaign.factions[c.civicId]);
  q.cohorts = eligible.map(c => ({ id: c.id, count: c.count, originId: c.originId, civicId: c.civicId }));
  q.cohortIds = q.cohorts.map(c => c.id); q.count = q.cohorts.reduce((n, c) => n + c.count, 0);
  q.receiverReason = earthReceivingReason(s, target, api);
  if (q.receiverReason) return result(q.receiverReason);
  if (!q.count) return result('No voluntary passengers aboard have recorded origins and this receiving civic authority.');
  const present = s.settlements.cohorts.filter(c => c.location === 'site' && c.siteId === target.id).reduce((n, c) => n + c.count, 0) + retainedNativePopulation(s, target) + hungerIncorporationNativePopulation(s, target);
  if (!Number.isSafeInteger(target.population) || target.population < present || target.population > 1e10 - q.count) return result('The receiving census has no consistent capacity for this exact passenger manifest.');
  if (!Number.isFinite(v.body.biomass) || v.body.biomass < q.cost) return result(`Keep ${q.cost} carried biomass for local passenger landing and shelter handling.`);
  if (!Number.isFinite(s.stats?.spent)) return result('The native spending account must be available before committing the landing.');
  return result();
}
export function landEarthPassengers(s, p = {}, api = {}) {
  // Prospective previews never confer permission to move a ship or its people.
  const q = earthPassengerLandingQuote(s, { ...p, prospective: false }, api);
  if (!q.ok) return bad(q.reason);
  const v = vesselById(s, q.vesselId), site = place(s, q.targetId), cohorts = q.cohortIds.map(id => find(s.settlements.cohorts, id));
  landPassengerCohorts(s, site, cohorts, v.body);
  v.body.biomass -= q.cost; s.stats.spent += q.cost;
  return { ...good(`${q.count.toLocaleString('en-US')} passengers land at ${site.name}, retaining their exact origins and civic identity.`), count: q.count, cost: q.cost, cohortIds: q.cohortIds, cohorts: q.cohorts };
}
export function settlePassengers(s, site, api = {}) {
  const reason = populationReason(s); if (reason) return bad(reason);
  const count = s.late.ark.passengers;
  if (!count) return bad('No passengers are aboard.');
  const cohorts=onboard(s),vesselId=currentVesselId(s);
  const receiving=migrationResidenceLandingReason(s,site.id,cohorts,settlementHabitatCapacity(s,site));if(receiving)return bad(receiving);
  // Use actual existing travel events, never infer a voyage from cohort/load count.
  const history=s.fleet?.history||[],arrival=[...history].reverse().find(h=>h.kind==='arrived'&&h.vesselId===vesselId&&h.siteId===site.id);
  const departure=arrival?[...history.slice(0,history.indexOf(arrival))].reverse().find(h=>h.kind==='departed'&&h.vesselId===vesselId&&h.targetId===site.id):null;
  landPassengerCohorts(s, site, cohorts, s.late.ark);
  // Each detail remains below the existing 30k save bound even for a very
  // fragmented manifest. Chunks share the same arrival ID: they are one wave.
  for(let offset=0;offset<cohorts.length;offset+=1000){const part=cohorts.slice(offset,offset+1000);
    fleetRecord(s,'landed-passengers',vesselId,{siteId:site.id,targetId:site.id,amount:part.reduce((n,c)=>n+c.count,0),detail:JSON.stringify({arrivalEventId:arrival?.id||null,departureEventId:departure?.id||null,cohortIds:part.map(c=>c.id),regionalPassengers:part.filter(c=>c.regionalArrivalId).reduce((n,c)=>n+c.count,0),unrecordedRegionalPassengers:part.filter(c=>c.regionalPortId&&!c.regionalArrivalId).reduce((n,c)=>n+c.count,0)})});
  }
  note(s, api, `${count.toLocaleString('en-US')} passengers settle at ${site.name}, retaining their origins and civic institutions. The landing fee covers arrival only. These residents now require local energy and biomass every second; no funded collective program has been invented.`);
  return good();
}

function startReason(s, site, partnerId, api = {}, pledgeOnly = false) {
  const a = s.late.ark;
  if (!a.built || a.voyage || a.location !== site?.id) return 'Bring the ark and its actual passengers to this exact stellar port.';
  const reason = hostReason(s, site, api) || populationReason(s); if (reason) return reason;
  if (typeof partnerId !== 'string' || !Object.hasOwn(s.campaign.factions, partnerId)) return 'Choose a real civic institution represented among these passengers.';
  if (!civicConsent(s, partnerId)) return 'The participating institution requires an active access agreement and at least 20 relation.';
  if (s.settlements.programs.some(p => live(p) && p.siteId === site.id)) return 'This shore already has a live collective program. Sustain or end that commitment first.';
  const people = onboard(s).filter(c => c.civicId === partnerId && c.consent === 'voluntary' && c.originId).reduce((n, c) => n + c.count, 0);
  if (people < SETTLEMENT_TERMS.population) return 'Embark 100,000 willing people with recorded origins and this civic institution before funding their shared settlement.';
  if (!pledgeOnly && a.biomass < SETTLEMENT_TERMS.playerCost) return 'Carry 300 biomass aboard for your share of the settlement.';
  if (!pledgeOnly && s.campaign.factions[partnerId].biomass + pledgedAmount(s,partnerId,'settlement',site.id,'collective') < SETTLEMENT_TERMS.partnerCost) return `${name(partnerId)} must accumulate its own 200 biomass contribution.`;
  if (api.attention && api.usedAttention && api.usedAttention(s) + SETTLEMENT_TERMS.attention > api.attention(s)) return 'The collective program needs two free attention.';
  return '';
}
export function settlementProgramReason(s, p, api = {}) {
  if (!live(p)) return 'This collective commitment has ended.';
  if (p.status === 'breached') return p.breach || 'Repair the outstanding breach first.';
  const reason = hostReason(s, place(s, p.siteId), api); if (reason) return reason;
  if (!civicConsent(s, p.partnerId)) return 'The participating institution has withdrawn consent; restore its agreement and trust.';
  if (cohortPopulation(s, p) !== SETTLEMENT_TERMS.population) return 'The agreed civic population is no longer present at this shore.';
  return '';
}
function compensationReason(s, p, api = {}) {
  if (p.status !== 'breached') return 'This program has no outstanding breach.';
  const reason = hostReason(s, place(s, p.siteId), api); if (reason) return reason;
  if (!civicConsent(s, p.partnerId)) return 'Restore the participating institution’s own consent before offering compensation.';
  if (cohortPopulation(s, p) !== SETTLEMENT_TERMS.population) return 'The program’s original residents must still be present.';
  return place(s, p.siteId).biomass < SETTLEMENT_TERMS.compensation ? 'Keep 100 local biomass for compensation to the civic institution.' : '';
}
function cancelReason(s, p) { return !live(p) ? 'This collective commitment has ended.' : !commanded(s, place(s, p.siteId)) ? 'The destination is no longer under your command. Its material cannot be recalled remotely.' : ''; }
function end(s, p, destroyed, api = {}) {
  if (!live(p)) return;
  const remaining = destroyed ? 0 : Math.max(0, 1 - p.progress / SETTLEMENT_TERMS.duration);
  const player = p.playerContribution, partner = p.partnerContribution;
  player.refunded = (player.amount - SETTLEMENT_TERMS.setupCost) * remaining; partner.refunded = partner.amount * remaining;
  if (player.refunded) { place(s, p.siteId).biomass += player.refunded; s.stats.recovered += player.refunded; }
  const institution = s.campaign.factions[p.partnerId];
  if (partner.refunded) { institution.biomass += partner.refunded; institution.spent = Math.max(0, institution.spent - partner.refunded); }
  player.lost = player.amount - player.refunded; partner.lost = partner.amount - partner.refunded;
  s.stats.lost += player.lost + partner.lost; institution.lost += partner.lost;
  p.status = destroyed ? 'destroyed' : 'cancelled'; p.endedAt = s.elapsed; p.sustained = 0; p.serviceRate = 0;
  p.breach = destroyed ? 'The host body and the program’s paid infrastructure were lost. Civic residents remain at their real location.' : 'The shared program ended. Its civic residents remain ashore with their own institutions.';
  record(s, p, p.breach);
  note(s, api, `${name(p.partnerId)} at ${place(s, p.siteId).name}: ${p.breach} ${player.refunded.toFixed(1)} unspent player biomass returns locally; ${partner.refunded.toFixed(1)} returns to the institution’s bank.`, destroyed ? 'warning' : 'story');
}
export function settlementAction(s, action, payload = {}, api = {}) {
  if (!action.startsWith('settlement-')) return null;
  state(s);
  if (action === 'settlement-pledge') {
    const site=place(s,payload.siteId||s.late.ark.location),partnerId=payload.partnerId,reason=startReason(s,site,partnerId,api,true);
    return reason ? bad(reason) : reserveCivicPledge(s,partnerId,'settlement',site.id,'collective',SETTLEMENT_TERMS.partnerCost);
  }
  if (action === 'settlement-start') {
    const site = place(s, payload.siteId || s.late.ark.location), partnerId = payload.partnerId, reason = startReason(s, site, partnerId, api);
    if (reason) return bad(reason);
    let remaining = SETTLEMENT_TERMS.population; const cohortIds = [];
    for (const c of onboard(s).filter(c => c.civicId === partnerId && c.consent === 'voluntary' && c.originId)) {
      if (!remaining) break;
      const moving = portion(s, c, Math.min(c.count, remaining)); remaining -= moving.count;
      moving.location = 'site'; moving.siteId = site.id; moving.settledAt = s.elapsed;cohortPortraitMovement(s,moving,'arrival',site.id,moving.vesselId||currentVesselId(s)); cohortIds.push(moving.id);
    }
    site.population += SETTLEMENT_TERMS.population; s.late.ark.passengers -= SETTLEMENT_TERMS.population;
    s.late.ark.biomass -= SETTLEMENT_TERMS.playerCost; s.stats.spent += SETTLEMENT_TERMS.playerCost;
    payCivicShare(s,partnerId,'settlement',site.id,'collective',SETTLEMENT_TERMS.partnerCost);
    const p = { id: `settlement-${++s.settlements.serial}`, siteId: site.id, partnerId, cohortIds, status: 'building', progress: 0, playerContribution: { amount: SETTLEMENT_TERMS.playerCost, refunded: 0, lost: 0 }, partnerContribution: { amount: SETTLEMENT_TERMS.partnerCost, refunded: 0, lost: 0 }, startedAt: s.elapsed, completedAt: null, endedAt: null, sustained: 0, arrears: 0, serviceRate: 0, breach: '', history: [] };
    s.settlements.programs.push(p);
    record(s, p, '100,000 people establish a civic camp. The player commits 300 carried biomass; their institution commits 200 from its own bank.');
    note(s, api, `A shared settlement begins at ${site.name}. ${name(partnerId)} retains civic representation; the host anatomy keeps its existing authority. Both paid shares are committed ashore.`);
    return good();
  }
  const p = find(s.settlements.programs, payload.id); if (!p) return bad('Choose a recorded collective program.');
  if (action === 'settlement-cancel') { const reason = cancelReason(s, p); if (reason) return bad(reason); end(s, p, false, api); return good(); }
  if (action === 'settlement-compensate') {
    const reason = compensationReason(s, p, api); if (reason) return bad(reason);
    place(s, p.siteId).biomass -= SETTLEMENT_TERMS.compensation; s.stats.spent += SETTLEMENT_TERMS.compensation;
    s.campaign.factions[p.partnerId].biomass += SETTLEMENT_TERMS.compensation; s.campaign.factions[p.partnerId].earned += SETTLEMENT_TERMS.compensation;
    p.status = complete(p) ? 'active' : 'building'; p.arrears = 0; p.sustained = 0; p.serviceRate = 0; p.breach = '';
    record(s, p, 'The institution receives 100 local biomass in compensation and freely renews the shared commitment. Sustained service must be demonstrated again.');
    note(s, api, `${name(p.partnerId)} accepts compensation at ${place(s, p.siteId).name}. Its shared commitment resumes without restoring destroyed material.`); return good();
  }
  return bad('Unknown collective-settlement instruction.');
}
function breach(s, p, reason, api) { p.status = 'breached'; p.sustained = 0; p.serviceRate = 0; p.breach = reason; record(s, p, reason); note(s, api, `The collective program at ${place(s, p.siteId).name} is suspended: ${reason}`, 'warning'); }
export function settlementTick(s, forecast, dt, api = {}) {
  if (!s.settlements || s.ending) return;
  migrationSupportTick(s,forecast,dt);
  for (const p of s.settlements.programs.filter(live)) {
    if (!place(s, p.siteId)?.owned) { end(s, p, true, api); continue; }
    if (p.status === 'breached') continue;
    const reason = settlementProgramReason(s, p, api);
    if (reason) { breach(s, p, reason, api); continue; }
    const rates = forecast?.siteRates?.[p.siteId];
    if (p.status === 'building') {
      const work = forecast?.settlementRates?.[p.id]?.rate ?? rates?.settlementFactor ?? 0;
      p.progress = Math.min(SETTLEMENT_TERMS.duration, p.progress + dt * Math.max(0, Math.min(1, work)));
      if (complete(p)) { p.status = 'active'; p.completedAt = s.elapsed; record(s, p, 'Both contributions become completed civic infrastructure. Local service and the participants’ consent remain obligations.'); note(s, api, `The collective settlement at ${place(s, p.siteId).name} is built. Sustain two local energy and 0.1 local biomass per second for its residents.`); }
      continue;
    }
    p.serviceRate = SETTLEMENT_TERMS.serviceBiomass * Math.max(0, Math.min(1, (rates?.settlementUpkeep ?? rates?.settlementSupport ?? 0) / settlementBiomassDemand(s, p.siteId)));
    const supplied = settlementSupportFraction(s, p.siteId, rates) >= .999 && (rates?.service ?? 0) >= .999 && p.serviceRate + 1e-9 >= SETTLEMENT_TERMS.serviceBiomass && (rates?.maintenanceFactor ?? 0) >= .999 && place(s, p.siteId).health >= .8;
    p.sustained = supplied ? Math.min(SETTLEMENT_TERMS.qualificationDuration, p.sustained + dt) : 0;
    p.arrears = supplied ? Math.max(0, p.arrears - dt * .5) : Math.min(60, p.arrears + dt);
    if (p.arrears >= 60) breach(s, p, 'Sixty seconds of unmet local energy, biomass, or healthy shelter suspend the civic agreement. Compensation and renewed consent are required.', api);
  }
}
/** Qualification is live, not a permanently earned population badge. */
export function collectiveSettlement(s, siteId = null, forecast = null) {
  return (s.settlements?.programs || []).find(p => {
    if (settlementHabitatCapacity(s, p.siteId) < settlementResidentPopulation(s, p.siteId) || siteId && p.siteId !== siteId || p.status !== 'active' || p.sustained < SETTLEMENT_TERMS.qualificationDuration || p.arrears > 0 || settlementProgramReason(s, p) || place(s, p.siteId).health < .8) return false;
    if (forecast) { const rate = forecast.siteRates?.[p.siteId]; if (!rate || rate.service < .999 || rate.maintenanceFactor < .999 || settlementSupportFraction(s, p.siteId, rate) < .999) return false; }
    return true;
  }) || null;
}
export function settlementLostSite(s, site, api = {}) { const id = typeof site === 'string' ? site : site?.id; for (const p of s.settlements?.programs || []) if (p.siteId === id && live(p)) end(s, p, true, api); }
export function settlementLostArk(s, api = {}) { const cohorts = onboard(s), count = cohorts.reduce((n, c) => n + c.count, 0); for (const c of cohorts) { cohortPortraitUncertain(s,c.id,'The passenger record was lost. It no longer proves this person’s individual fate.');c.location = 'lost'; c.siteId = null; } if (count) note(s, api, `${count.toLocaleString('en-US')} embarked lives are lost with the ark. Their origins and civic identities remain in the record.`, 'warning'); }

export function settlementView(s, api = {}, forecast = {}) {
  const actual = place(s, s.late.ark.location), programs = s.settlements?.programs || [];
  return { requirements: { ...SETTLEMENT_TERMS },
    residentSupport: s.sites.filter(site => settlementResidentPopulation(s, site) > 0).map(site => {
      const rates = residenceOwner(s,site.id)==='mother'?motherResidenceRates(s,site.id):forecast?.siteRates?.[site.id] || {}, population = settlementResidentPopulation(s, site);
      const supportFraction = settlementSupportFraction(s, site, rates), habitatCapacity = settlementHabitatCapacity(s, site);
      return { siteId: site.id, siteName: site.name, population, habitatCapacity, unhousedPopulation: Math.max(0, population - habitatCapacity), serviceEnergy: settlementServiceDemand(s, site), serviceBiomass: settlementBiomassDemand(s, site), suppliedBiomass: rates.settlementUpkeep ?? 0, supportFraction, unsupportedPopulation: Math.ceil(population * (1 - supportFraction)), reason: supportFraction < .999 ? 'Housing or local life support is short. After 60 seconds, unmet needs damage the host shelter. Grow Civic canopies (100,000 residents each), supply local biomass and power, or move residents with their consent.' : 'Housing and ongoing local life support are supplied. Landing alone does not earn collective civic qualification.' };
    }),
    cohorts: (s.settlements?.cohorts || []).map(c => ({ ...c, willing: !['unified','captured'].includes(c.location)&&c.consent === 'voluntary' && !!c.civicId && civicConsent(s, c.civicId), originName: c.regionalArrivalId ? regionalOriginName(s,c.regionalArrivalId) : place(s, c.originId)?.name || 'Unrecorded origin', civicName: name(c.civicId), siteName: c.location === 'ark' ? 'Aboard the living ark' : c.location === 'lost' ? 'Lost with the ark' : c.location==='unified'?'Living unified tissue; no independent residents':c.location==='captured'?'Historical capture disposition; current outcomes remain in planetary custody':place(s, c.siteId)?.name })),
    options: BLOCS.map(b => ({ ...SETTLEMENT_TERMS, partnerId: b.id, name: b.name, siteId: actual?.id, siteName: actual?.name || 'No landed ark', fundingSourceName: 'Carried ark biomass', passengers: onboard(s).filter(c => c.civicId === b.id && c.consent === 'voluntary').reduce((n, c) => n + c.count, 0), pledge:civicPledge(s,b.id,'settlement',actual?.id,'collective'),pledgeReason:startReason(s,actual,b.id,api,true),disabledReason: startReason(s, actual, b.id, api) })),
    programs: programs.map(p => ({ ...structuredClone(p), siteName: place(s, p.siteId).name, partnerName: name(p.partnerId), population: cohortPopulation(s, p), duration: SETTLEMENT_TERMS.duration, progress: p.progress / SETTLEMENT_TERMS.duration, capital: p.status === 'destroyed' || p.status === 'cancelled' ? 0 : SETTLEMENT_TERMS.setupCost + (p.playerContribution.amount + p.partnerContribution.amount - SETTLEMENT_TERMS.setupCost) * p.progress / SETTLEMENT_TERMS.duration, workRate: forecast?.settlementRates?.[p.id]?.rate ?? forecast?.siteRates?.[p.siteId]?.settlementFactor ?? 0, serviceEnergy: SETTLEMENT_TERMS.serviceEnergy, serviceBiomass: SETTLEMENT_TERMS.serviceBiomass, serviceSeconds: p.sustained, qualified: collectiveSettlement(s, p.siteId, forecast)?.id === p.id, reason: settlementProgramReason(s, p, api) || forecast?.settlementRates?.[p.id]?.reason || (p.status === 'active' && p.sustained < SETTLEMENT_TERMS.qualificationDuration ? 'Prove 120 continuous seconds of fully supplied local service.' : ''), cancelReason: cancelReason(s, p), cancelDescription: `${((p.playerContribution.amount - SETTLEMENT_TERMS.setupCost) * (1 - p.progress / SETTLEMENT_TERMS.duration)).toFixed(1)} unspent player biomass returns to this local reserve; ${(p.partnerContribution.amount * (1 - p.progress / SETTLEMENT_TERMS.duration)).toFixed(1)} returns to the institution’s bank. Completed capital is not refunded. Residents remain ashore.`, compensateReason: compensationReason(s, p, api) })),
  };
}

/** Native validation is strict. Earlier scalars carry no invented provenance or consent. */
export function restoreSettlements(raw, s, legacy = false) {
  if (legacy) {
    const migrated = createSettlements(), count = s.late?.ark?.passengers || 0;
    if (count) { migrated.serial = 1; migrated.cohorts.push({ id: 'passenger-1', count, originId: null, civicId: null, consent: 'unknown', location: 'ark', siteId: null, embarkedAt: s.elapsed, settledAt: null }); }
    return migrated;
  }
  const fail = () => { throw new Error('The collective settlement memory is malformed.'); };
  const shape = (x, keys) => { if (!x || typeof x !== 'object' || Array.isArray(x) || ![Object.prototype, null].includes(Object.getPrototypeOf(x)) || Object.keys(x).length !== keys.length || keys.some(k => !Object.hasOwn(x, k))) fail(); };
  const number = (x, min = 0, max = 1e12) => { if (typeof x !== 'number' || !Number.isFinite(x) || x < min || x > max) fail(); return x; };
  const integer = (x, min = 0, max = 1e9) => { number(x, min, max); if (!Number.isSafeInteger(x)) fail(); return x; };
  const text = (x, max = 1500) => { if (typeof x !== 'string' || x.length > max) fail(); return x; };
  const siteId = (x, nullable = false) => { if (nullable && x === null) return null; if (typeof x !== 'string' || !place(s, x)) fail(); return x; };
  const choice = (x, options) => { if (!options.includes(x)) fail(); return x; };
  const civic = (x, nullable = false) => { if (nullable && x === null) return null; if (typeof x !== 'string' || !Object.hasOwn(s.campaign.factions, x)) fail(); return x; };
  const time = x => x === null ? null : number(x, 0, s.elapsed);
  shape(raw, ['version', 'serial', 'cohorts', 'programs',...(raw.migrationSupport===undefined?[]:['migrationSupport']),...(raw.planetaryCaptures===undefined?[]:['planetaryCaptures'])]); if (raw.version !== 1) fail();
  const result = createSettlements(); result.serial = integer(raw.serial); const ids = new Set();
  const identity = (x, prefix) => { if (typeof x !== 'string' || !new RegExp(`^${prefix}-[1-9]\\d*$`).test(x) || +x.slice(prefix.length + 1) > result.serial || ids.has(x)) fail(); ids.add(x); return x; };
  if (!Array.isArray(raw.cohorts) || raw.cohorts.length > 10000 || !Array.isArray(raw.programs) || raw.programs.length > 1000) fail();
  result.cohorts = raw.cohorts.map(c => {
    shape(c, ['id', 'count', 'originId', 'civicId', 'consent', 'location', 'siteId', 'embarkedAt', 'settledAt',...(c.vesselId!==undefined?['vesselId']:[]),...(c.regionalArrivalId!==undefined?['regionalArrivalId']:[]),...(c.regionalPortId!==undefined?['regionalPortId']:[]),...(c.unificationDispositions!==undefined?['unificationDispositions']:[])]);
    if(c.vesselId!==undefined&&!vesselById(s,c.vesselId))fail();
    if(c.regionalPortId!==undefined)siteId(c.regionalPortId);
    if(c.regionalArrivalId!==undefined&&(!c.regionalPortId||c.originId!==c.regionalPortId||c.civicId!==null))fail();
    if(c.regionalPortId!==undefined&&c.regionalArrivalId===undefined&&(c.originId!==null||c.civicId!==null||c.consent!=='unknown'))fail();
    if(c.regionalArrivalId!==undefined&&(typeof c.regionalArrivalId!=='string'||!/^regional-voyage-[1-9][0-9]*$/.test(c.regionalArrivalId)))fail();
    const item = { ...(c.regionalPortId!==undefined?{regionalPortId:c.regionalPortId}:{}),...(c.regionalArrivalId!==undefined?{regionalArrivalId:c.regionalArrivalId}:{}),...(c.vesselId!==undefined?{vesselId:c.vesselId}:{}),id: identity(c.id, 'passenger'), count: integer(c.count, ['unified','captured'].includes(c.location)?0:1, 3000000), originId: siteId(c.originId, true), civicId: civic(c.civicId, true), consent: choice(c.consent, ['unknown', 'voluntary']), location: choice(c.location, ['ark', 'site', 'lost', 'unified', 'captured']), siteId: siteId(c.siteId, true), embarkedAt: number(c.embarkedAt, 0, s.elapsed), settledAt: time(c.settledAt) };
    if(c.unificationDispositions!==undefined){
      if(!Array.isArray(c.unificationDispositions)||!c.unificationDispositions.length||c.unificationDispositions.length>3000)fail();
      const seen=new Set();item.unificationDispositions=c.unificationDispositions.map(d=>{shape(d,['receiptRef','count','siteId','at']);shape(d.receiptRef,['sourceSystem','sourceId','eventId']);if(d.receiptRef.sourceSystem!=='unification'||typeof d.receiptRef.sourceId!=='string'||typeof d.receiptRef.eventId!=='string')fail();const key=JSON.stringify(d.receiptRef);if(seen.has(key))fail();seen.add(key);return {receiptRef:{sourceSystem:'unification',sourceId:text(d.receiptRef.sourceId,200),eventId:text(d.receiptRef.eventId,200)},count:integer(d.count,1,3000000),siteId:siteId(d.siteId),at:number(d.at,0,s.elapsed)};});
      if(settlementCohortAccounted(item)>3000000)fail();
    }
    if(item.location==='captured'&&(item.count!==0||!item.siteId||item.settledAt===null))fail();
    if(item.location==='unified'&&(item.count!==0||!item.unificationDispositions?.length||!item.siteId||item.settledAt===null))fail();
    if (item.location === 'site' && (!item.siteId || item.settledAt === null) || item.location === 'ark' && item.siteId !== null || item.location === 'lost' && item.siteId !== null && item.settledAt === null || item.location === 'ark' && !vesselBodyFor(s,item.vesselId)?.built) fail();
    if (item.settledAt !== null && item.settledAt < item.embarkedAt) fail();
    if (item.consent === 'unknown' && (item.originId !== null || item.civicId !== null) || item.consent === 'voluntary' && !item.originId) fail();
    return item;
  });
  if(raw.planetaryCaptures!==undefined){
    if(!Array.isArray(raw.planetaryCaptures)||raw.planetaryCaptures.length>10000)fail();
    const seen=new Set();result.planetaryCaptures=raw.planetaryCaptures.map(d=>{shape(d,['cohortId','siteId','count','originId','civicId','consent','embarkedAt','settledAt','firstAt','lastAt',...(d.regionalPortId===undefined?[]:['regionalPortId']),...(d.regionalArrivalId===undefined?[]:['regionalArrivalId'])]);
      if(typeof d.cohortId!=='string'||!/^passenger-[1-9]\d*$/.test(d.cohortId)||+d.cohortId.slice(10)>result.serial)fail();const key=JSON.stringify([d.cohortId,d.siteId]);if(seen.has(key))fail();seen.add(key);
      const r={...(d.regionalPortId===undefined?{}:{regionalPortId:siteId(d.regionalPortId)}),...(d.regionalArrivalId===undefined?{}:{regionalArrivalId:text(d.regionalArrivalId,100)}),cohortId:d.cohortId,siteId:siteId(d.siteId),count:integer(d.count,1,1e12),originId:siteId(d.originId,true),civicId:civic(d.civicId,true),consent:choice(d.consent,['unknown','voluntary']),embarkedAt:number(d.embarkedAt,0,s.elapsed),settledAt:number(d.settledAt,0,s.elapsed),firstAt:number(d.firstAt,0,s.elapsed),lastAt:number(d.lastAt,0,s.elapsed)};
      if(r.regionalArrivalId!==undefined&&(!r.regionalPortId||!/^regional-voyage-[1-9]\d*$/.test(r.regionalArrivalId)||r.originId!==r.regionalPortId||r.civicId!==null)||r.regionalPortId!==undefined&&r.regionalArrivalId===undefined&&(r.originId!==null||r.civicId!==null||r.consent!=='unknown'))fail();
      if(r.embarkedAt>r.settledAt||r.settledAt>r.firstAt||r.firstAt>r.lastAt||r.consent==='unknown'&&(r.originId!==null||r.civicId!==null)||r.consent==='voluntary'&&!r.originId)fail();return r;
    });
  }
  // Old saves start at zero. Arrival timestamps cannot reconstruct supplied time.
  if(raw.migrationSupport!==undefined){
    const proof=raw.migrationSupport;
    if(!proof||typeof proof!=='object'||Array.isArray(proof)||Object.keys(proof).length>result.cohorts.length)fail();
    result.migrationSupport={};
    for(const [id,p] of Object.entries(proof)){
      const c=result.cohorts.find(c=>c.id===id);if(!c)fail();
      shape(p,['key','supportedPeople','seconds']);
      if(typeof p.key!=='string'||p.key.length>100000)fail();
      const supportedPeople=integer(p.supportedPeople,0,3000000),seconds=number(p.seconds,0,Math.min(120,s.elapsed));
      if(!supportedPeople&&seconds)fail();
      result.migrationSupport[id]={key:p.key,supportedPeople,seconds};
    }
  }
  for(const v of fleetVessels(s).length?fleetVessels(s):[{id:'vessel-1',body:s.late.ark}])if(result.cohorts.filter(c=>c.location==='ark'&&aboard(s,c,v.id)).reduce((n,c)=>n+c.count,0)!==v.body.passengers)fail();
  for (const site of s.sites) if (result.cohorts.filter(c => c.location === 'site' && c.siteId === site.id).reduce((n, c) => n + c.count, 0) > site.population) fail();
  const activeSites = new Set(), committed = new Set();
  result.programs = raw.programs.map(p => {
    shape(p, ['id', 'siteId', 'partnerId', 'cohortIds', 'status', 'progress', 'playerContribution', 'partnerContribution', 'startedAt', 'completedAt', 'endedAt', 'sustained', 'arrears', 'serviceRate', 'breach', 'history']);
    const contribution = (x, amount) => { shape(x, ['amount', 'refunded', 'lost']); if (x.amount !== amount) fail(); const value = { amount, refunded: number(x.refunded, 0, amount), lost: number(x.lost, 0, amount) }; if (value.refunded + value.lost > amount + 1e-6) fail(); return value; };
    const value = { id: identity(p.id, 'settlement'), siteId: siteId(p.siteId), partnerId: civic(p.partnerId), cohortIds: [], status: choice(p.status, ['building', 'active', 'breached', 'cancelled', 'destroyed']), progress: number(p.progress, 0, SETTLEMENT_TERMS.duration), playerContribution: contribution(p.playerContribution, SETTLEMENT_TERMS.playerCost), partnerContribution: contribution(p.partnerContribution, SETTLEMENT_TERMS.partnerCost), startedAt: number(p.startedAt, 0, s.elapsed), completedAt: time(p.completedAt), endedAt: time(p.endedAt), sustained: number(p.sustained, 0, SETTLEMENT_TERMS.qualificationDuration), arrears: number(p.arrears, 0, 60), serviceRate: number(p.serviceRate, 0, SETTLEMENT_TERMS.serviceBiomass), breach: text(p.breach), history: [] };
    if (place(s, value.siteId).act !== 5 || value.progress > s.elapsed - value.startedAt + 1e-6) fail();
    if (!Array.isArray(p.cohortIds) || !p.cohortIds.length || p.cohortIds.length > 10000 || new Set(p.cohortIds).size !== p.cohortIds.length) fail();
    value.cohortIds = p.cohortIds.map(id => { if (typeof id !== 'string') fail(); const c = find(result.cohorts, id); if (!c || c.consent !== 'voluntary' || c.civicId !== value.partnerId || !c.originId) fail(); if (live(value)) { if (committed.has(id) || c.location !== 'site' || c.siteId !== value.siteId) fail(); committed.add(id); } return id; });
    if (live(value) && value.cohortIds.reduce((n, id) => n + find(result.cohorts, id).count, 0) !== SETTLEMENT_TERMS.population) fail();
    if (live(value)) { if (activeSites.has(value.siteId) || !place(s, value.siteId).owned || value.endedAt !== null) fail(); activeSites.add(value.siteId); }
    else if (value.endedAt === null || value.endedAt < value.startedAt) fail();
    if (value.status === 'building' && complete(value) || value.status === 'active' && !complete(value) || (complete(value) !== (value.completedAt !== null))) fail();
    if (value.completedAt !== null && (value.completedAt < value.startedAt + SETTLEMENT_TERMS.duration - 1e-6 || value.completedAt > (value.endedAt ?? s.elapsed))) fail();
    if (value.status !== 'active' && (value.sustained || value.serviceRate) || value.sustained > s.elapsed - (value.completedAt ?? s.elapsed) + 1e-6) fail();
    for (const c of [value.playerContribution, value.partnerContribution]) {
      if (live(value) && (c.refunded || c.lost)) fail();
      if (!live(value) && Math.abs(c.refunded + c.lost - c.amount) > 1e-6) fail();
      if (value.status === 'destroyed' && c.refunded) fail();
      if (value.status === 'cancelled' && Math.abs(c.refunded - (c.amount - (c === value.playerContribution ? SETTLEMENT_TERMS.setupCost : 0)) * (1 - value.progress / SETTLEMENT_TERMS.duration)) > 1e-6) fail();
    }
    if (!Array.isArray(p.history) || !p.history.length || p.history.length > 40) fail(); let previous = value.startedAt;
    value.history = p.history.map(h => { shape(h, ['time', 'text']); const time = number(h.time, previous, s.elapsed); previous = time; return { time, text: text(h.text) }; });
    return value;
  });
  return result;
}

// Called exactly once after Mother pays native local service, not before it.
export function settlementHostedMigrationTick(s,forecast,dt){if(s.settlements&&!s.ending)migrationSupportTick(s,forecast,dt,true);}
