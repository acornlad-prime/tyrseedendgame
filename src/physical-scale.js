import {planetarySectorHeldReserveKg} from './planetary-sector-posts.js';
import {forceRecoveryHeldKg} from './forces-recovery.js';
import {forceCoordinationHeld} from './forces-coordination.js';
import {colonyFieldsPhysical,colonyFieldsRawFoodKg} from './colony-fields.js';
import {moltRemainsKg} from './forces-molting.js';
import {planetaryMindPhysicalMaterial} from './planetary-physical-material.js';
import {planetaryInvasionCradleMaturity} from './planetary-metabolism-content.js';
import {hungerDomainsTransportHeldMaterial} from './hunger-domains.js';
import {predatoryFinaleHeldMaterial} from './predatory-finale.js';
import {communityHuntingPreparedCapital} from './community-hunting.js';
import {livingBodyHeldMaterial} from './living-body-network.js';
import {domainUnificationCapital} from './domain-unification.js';
import {contestedStrategyHeldMaterial} from './contested-strategy.js';
import {livingConflictHeld} from './living-conflict.js';
import {planetaryDevelopmentHeldMaterial} from './planetary-development.js';
import {distributedBodyMaterial} from './distributed-body.js';
import {livingPlanetHeldMaterial} from './living-planet.js';
import { OCEAN_CHOICES } from './hunger-ocean-content.js';
/** Physical presentation uses one immutable conversion: one material unit is one
 * kilogram of wet organic material. Never rescale a bank, cost, save or history
 * when the body crosses a size threshold. Size is an illustrative compact
 * volume, not the area of territory controlled or inhabited. */
export const BIOMASS_KG_PER_UNIT = 1;
export const WET_TISSUE_DENSITY_KG_M3 = 1000;
const MASS_UNITS = Object.freeze([
  ['pg', 1e-15], ['ng', 1e-12], ['µg', 1e-9], ['mg', 1e-6],
  ['g', 1e-3], ['kg', 1], ['t', 1000], ['kt', 1e6], ['Mt', 1e9], ['Gt', 1e12],
]);
const positive = value => Number.isFinite(value) && value > 0 ? value : 0;
const sum = values => (values || []).reduce((n, value) => n + positive(value), 0);
const rows = value => Array.isArray(value) ? value : [];
const alive = site => !!site?.owned && !site.ruined && (site.health ?? 1) > 0;
const remaining = job => Math.max(0, Math.min(1, 1 - positive(job.progress) / (positive(job.duration) || 1)));
const building = job => job.status === undefined || job.status === 'building';
// Formatting policy is immutable; reuse the eight supported display formatters,
// never cache values or world readings.
const scalarFormats=new Map();
const scalar = (value, digits = 3) => {
 let format=scalarFormats.get(digits);
 if(!format){format=new Intl.NumberFormat('en-US',{maximumSignificantDigits:digits,useGrouping:true});scalarFormats.set(digits,format);}
 return format.format(Number(value));
};

/** Preserve subnanogram amounts. Invalid/nonfinite display data is unknown,
 * never a fabricated zero or a claim of a valid physical measurement. */
export function formatMass(value, { significantDigits = 3, signed = false } = {}) {
  if (!Number.isFinite(value)) return '—';
  if (value === 0) return '0 kg';
  const magnitude = Math.abs(value), digits = Math.max(1, Math.min(8, Math.floor(significantDigits) || 3));
  let index = MASS_UNITS.findLastIndex(([, factor]) => magnitude >= factor);
  index = Math.max(0, index);
  let amount = magnitude / MASS_UNITS[index][1];
  // Choose the next prefix when rounding would otherwise show “1,000 mg”.
  if (index < MASS_UNITS.length - 1 && Number(amount.toPrecision(digits)) >= 1000) {
    index++; amount = magnitude / MASS_UNITS[index][1];
  }
  const sign = value < 0 ? '−' : signed ? '+' : '';
  return `${sign}${scalar(amount, digits)} ${MASS_UNITS[index][0]}`;
}
export function formatMassRate(value, options = {}) {
  const mass = formatMass(value, options);
  return mass === '—' ? mass : `${mass}/s`;
}
export function formatLength(metres) {
  if (!Number.isFinite(metres) || metres < 0) return '—';
  if (metres === 0) return '0 m';
  const [unit, factor] = metres < 1e-6 ? ['nm', 1e-9] : metres < 1e-3 ? ['µm', 1e-6]
    : metres < .01 ? ['mm', 1e-3] : metres < 1 ? ['cm', .01] : metres < 1000 ? ['m', 1] : ['km', 1000];
  return `${scalar(metres / factor, 2)} ${unit}`;
}
export function compactDiameter(livingMassKg) {
  return 2 * Math.cbrt(3 * positive(livingMassKg) / (4 * Math.PI * WET_TISSUE_DENSITY_KG_M3));
}

/** Only explicitly unit-bearing authored prose is eligible. This does not
 * guess that a bare number is material, and must not be applied to save JSON,
 * datasets, commands, input values, or arbitrary HTML. */
const massNumber = '[+−-]?(?:\\d{1,3}(?:,\\d{3})+|\\d+)(?:\\.\\d+)?(?:e[+−-]?\\d+)?';
const massModifiers = '(?:(?:local|actual|paid|stored|embodied|physical|committed|reserved|loose|free|spare|unspent|remaining|shared|living|finite|processed|usable|available|organic|extra)\\s+)*';
const massPattern = new RegExp(`(^|[^\\w.])(${massNumber})(?:\\s+|-)((?:${massModifiers}))(biomass|bm)(?![\\w])(?:\\s*(?:/\\s*(?:second|sec|s)\\b|per\\s+second\\b))?`, 'gi');
export function massText(value) {
  const text = String(value ?? '');
  // Most UI text (and every inter-tag whitespace fragment) has no mass unit.
  // Avoid rebuilding/scanning the full numeric conversion expression for it.
  if(!/\b(?:biomass|bm)\b/i.test(text))return text;
  massPattern.lastIndex=0;
  return text.replace(massPattern, (match, prefix, raw, qualifier, unit) => {
    const amount = Number(raw.replaceAll(',', '').replaceAll('−', '-'));
    const rate = /(?:\/\s*(?:second|sec|s)\b|per\s+second\b)\s*$/i.test(match);
    const formatted = rate ? formatMassRate(amount, { signed: raw.startsWith('+') }) : formatMass(amount, { signed: raw.startsWith('+') });
    return `${prefix}${formatted}${qualifier ? ` ${qualifier.trim()} biomass` : ''}`;
  });
}

function scopeFor(s) {
  const independent = new Set(rows(s.campaign?.daughters).filter(d => ['entrusted', 'independent'].includes(d.status || 'entrusted')).flatMap(d => d.holdings || [d.siteId]));
  const commanded = site => alive(site) && site.owner !== 'sibling' && !independent.has(site.id);
  const sites = rows(s.sites).filter(commanded), ids = new Set(sites.map(site => site.id));
  const vesselRows = Array.isArray(s.fleet?.vessels) ? s.fleet.vessels : s.late?.ark ? [{ id: 'vessel-1', ownerId: 'player', controllerId: 'player', body: s.late.ark }] : [];
  const vessels = vesselRows.filter(v => v.controllerId === 'player' && v.ownerId === 'player' && v.body?.built && v.lostAt == null);
  const vesselIds = new Set(vessels.map(v => v.id));
  return { sites, ids, vessels, vesselIds, at: id => rows(s.sites).find(site => site.id === id) };
}

/** The read model follows current physical holders, not cumulative spending.
 * In particular late.ark aliases a fleet vessel, reservations alias force
 * groups, strategic manifests alias organs, and historical completed jobs alias
 * the installed assets. None of those aliases creates another body. */
export function physicalScaleView(s = {}) {
  const { sites, ids, vessels, vesselIds, at } = scopeFor(s);
  const body = { origin: 0, organs: 0, structures: 0, adaptedTissue: 0, mobileBodies: 0, vessels: 0, travellingOrgans: 0, remoteFronts: 0 };
  const food = { sites: sum(sites.map(site => site.biomass)), vessels: sum(vessels.map(v => v.body.biomass)), groups: 0, expeditions: 0, escrow: 0, remote: 0 };
  food.remote+=hungerDomainsTransportHeldMaterial(s);
  const committed = { construction: 0, work: 0 };
  for(const j of rows(s.hiveMutations?.jobs))if(ids.has(j.siteId))committed.work+=positive(j.costKg);
  const finale=predatoryFinaleHeldMaterial(s);if(ids.has(finale.siteId)){body.structures+=positive(finale.capital);food.escrow+=positive(finale.provisions);}
  // Living captives are people, not organism tissue or a food reserve. Their
  // processed material is counted only through the existing local gut below.
  const communityCaptives=rows(s.communityHuntLedger?.records).reduce((n,r)=>n+positive(r.remaining),0);
  // Local source stocks are terrain, not reserves. Only removed, undigested
  // material is held food; it is neither spendable biomass nor living tissue.
  let heldFoodKg = sum(rows(s.communityHuntLedger?.digestion).filter(h=>ids.has(h.siteId)).map(h=>h.gutKg));
  const communityPreparation={constructionKg:0,tissueKg:0};
  for(const id of ids){const p=communityHuntingPreparedCapital(s,id);communityPreparation.constructionKg+=p.constructionKg;communityPreparation.tissueKg+=p.tissueKg;}
  committed.construction+=communityPreparation.constructionKg;body.adaptedTissue+=communityPreparation.tissueKg;
  for(const r of rows(s.predatoryGrowth?.bodies).filter(r=>ids.has(r.siteId))){body.adaptedTissue+=positive(r.capitalKg);committed.construction+=positive(r.job?.costKg);}
  // Alive hosts remain in the custody census; only paid parasite and converted
  // dead-host matter are organism material. Transferred groups are counted below.
  for(const b of rows(s.hiddenBodies?.bodies)){
    body.adaptedTissue+=positive(b.parasiteKg)+positive(b.convertedKg);
    food.remote+=positive(b.foodKg);food.escrow+=positive(b.preparedKg);
    committed.construction+=positive(b.rawRemainingKg);
  }
  const local = s.localHabitat;
  if (local?.started && ids.has(local.siteId)) {
    heldFoodKg += positive(local.gutKg);
    // Retained connection capital includes repairable sealed routes; severing
    // or reclaiming zeroes investment at the authoritative action boundary.
    body.adaptedTissue += sum(rows(local.nodes).map(n => n.investmentKg));
    body.adaptedTissue += positive(local.organs?.digestion)*12 + positive(local.organs?.transport)*10 + positive(local.organs?.insulation)*8;
    body.adaptedTissue += local.territorialIntegrated ? 120 : 0;
    const job = local.job;
    if (job) {
      if (['connect','reroute','organ','integrate'].includes(job.kind)) committed.construction += positive(job.costKg);
      // Refits and repairs consume remodeling work, not a second copy of the
      // tissue being changed. Flushes are already consumed immediate upkeep.
      else committed.work += positive(job.costKg)*remaining(job);
    }
  }
  const contact = s.firstContact, hunt = contact?.hunt;
  if (contact?.version===2 && hunt && ids.has(contact.siteId) && !s.flags?.visitorLost && contact.choice!=='attack' && s.visitorCustody?.state!=='released' && (s.visitorCustody?.state==='held'||contact.phase===undefined||['quiet','approach','contact'].includes(contact.phase))) {
    const method = hunt.preparation?.id || hunt.method;
    const paid = rows(hunt.actions).find(a => a.id===method);
    if (['ambush','direct'].includes(method) && paid) {
      if (hunt.preparation) committed.construction += positive(paid.costKg);
      else body.adaptedTissue += positive(paid.costKg);
    }
  }

  const origin = s.microbialOrigin;
  const originId = origin?.siteId || s.origins?.id || s.lifeBody?.originId || 'hollow';
  if (origin && ids.has(originId)) body.origin = positive(origin.seedLivingMassKg) + positive(origin.investedLivingMassKg) + positive(origin.cellular?.structuralMassKg);
  for (const site of sites) {
    // organCosts already reflect paid escalation and body losses. Counts alone
    // are never sufficient evidence for inventing an unrecorded organ mass.
    body.organs += sum(Object.values(site.organCosts || {}).flatMap(rows));
    body.structures += positive(site.infrastructureCost); // structures[] is the same capital
  }
  body.adaptedTissue += sum(rows(s.lifeBody?.layouts).filter(r => ids.has(r.siteId)).map(r => r.cost));
  body.adaptedTissue += sum(rows(s.evolutionBody?.bodies).filter(r => r.status === 'installed' && ids.has(r.siteId)).map(r => r.capital));
  body.adaptedTissue += sum(rows(s.hungerSwarm?.traits).filter(r => r.status === 'installed' && ids.has(r.siteId)).map(r => r.capital));
  for (const group of rows(s.forces?.groups).filter(g => g.actorId === 'player')) {
    body.mobileBodies += sum(group.capital); // adaptation investment is included in capital
    food.groups += positive(group.biomass);
  }
  body.vessels = sum(vessels.map(v => v.body.capital));
  const aboardPlayer = row => vesselIds.has(row.vesselId || 'vessel-1');
  body.travellingOrgans += sum(rows(s.mobility?.cargo).filter(aboardPlayer).map(c => c.capital));
  for (const job of rows(s.mobility?.jobs)) {
    if (job.kind === 'pack' && (aboardPlayer(job) || ids.has(job.siteId))) body.travellingOrgans += positive(job.capital);
    if (job.kind === 'unpack' && ids.has(job.siteId)) body.travellingOrgans += positive(job.cargo?.capital);
    if (ids.has(job.siteId)) committed.work += positive(job.fee) * remaining(job);
  }
  for (const job of rows(s.regionalMobility?.jobs)) {
    if (ids.has(job.sourceId) || ids.has(job.targetId)) { body.travellingOrgans += positive(job.capital); committed.work += positive(job.fee) * remaining(job); }
  }
  // Main engine work: only material becoming an asset is construction. Research,
  // exploration and diplomacy consume work; they never enlarge the body.
  for (const job of rows(s.projects)) {
    if (!ids.has(job.fundingSiteId || job.siteId)) continue;
    if (['build', 'creature', 'megaproject', 'predatory-finale'].includes(job.kind)) committed.construction += positive(job.cost);
    else committed.work += positive(job.cost) * remaining(job);
  }
  for (const job of rows(s.fleet?.jobs).filter(j => j.actorId === 'player')) committed.construction += positive(job.capital);
  for (const job of rows(origin?.jobs).filter(building)) if (ids.has(originId)) committed.construction += positive(job.cost);
  for (const job of rows(s.lifeBody?.jobs).filter(j => building(j) && ids.has(j.siteId))) {
    if (job.remove) committed.work += positive(job.cost) * remaining(job); else committed.construction += positive(job.cost);
  }
  for (const job of rows(s.evolutionBody?.jobs).filter(j => building(j) && ids.has(j.siteId))) {
    if (job.kind === 'remove') committed.work += positive(job.cost) * remaining(job); else committed.construction += positive(job.cost);
  }
  for (const job of rows(s.forces?.refits).filter(j => ids.has(j.siteId))) committed.construction += positive(job.cost);
  // Service tissue retains its paid body while suspended. Processed carbon,
  // contaminant/water throughput and upkeep totals are not additional tissue.
  for (const module of [s.hungerServices, s.evolutionRegions]) for (const job of rows(module?.jobs).filter(j => ids.has(j.siteId))) {
    if (job.status === 'building') committed.construction += positive(job.cost);
    else if (['active', 'suspended'].includes(job.status)) body.structures += positive(job.cost);
  }
  // Chamber material is recorded on the individual; the preserve job aliases
  // that same paid stock. Contact and transport fees never become tissue.
  for (const person of rows(s.hungerMinds?.people).filter(r => ids.has(r.siteId))) {
    if (person.status === 'building') committed.construction += positive(person.capital);
    else if (['active', 'suspended'].includes(person.status)) body.structures += positive(person.capital);
  }
  // Unified tissue contains its paid preparation AND actual embodied input.
  // Neither is a spendable reserve; completed source jobs alias this tissue.
  for (const tissue of rows(s.hungerUnification?.tissues).filter(b => ids.has(b.siteId) && b.status !== 'lost')) body.structures += positive(tissue.capital) + positive(tissue.embodied);
  for (const job of rows(s.hungerUnification?.jobs).filter(j => ids.has(j.siteId) && j.status === 'building')) {
    if (job.kind === 'unify') committed.construction += positive(job.cost) * Math.max(0,1-positive(job.processed)/Math.max(1,positive(job.count)));
    else committed.work += positive(job.cost) * remaining(job);
  }
  // Surviving chambers own their paid capital; completed source jobs alias it.
  for (const batch of rows(s.hungerIncorporation?.batches).filter(b => ids.has(b.siteId) && ['supported','suspended'].includes(b.status))) body.structures += positive(batch.capital);
  for (const job of rows(s.hungerIncorporation?.jobs).filter(j => ids.has(j.siteId) && j.status === 'building')) {
    if (['incorporate','coordinate'].includes(job.kind)) committed.construction += positive(job.cost);
    else committed.work += positive(job.cost) * remaining(job);
  }
  for(const series of rows(s.hungerIncorporation?.feedSeries)){const job=series.work;if(job&&ids.has(job.siteId)&&job.status==='building')committed.work+=positive(job.cost)*remaining(job);}
  for (const asset of rows(s.experienceWorld?.assets).filter(a => a.status !== 'lost')) {
    const job = rows(s.experienceWorld?.jobs).find(j => j.id === asset.jobId);
    if (job && ids.has(job.siteId)) body.structures += Math.max(0, positive(job.cost) - positive(job.actorPaid));
  }
  for (const job of rows(s.experienceWorld?.jobs).filter(j => j.status === 'building' && ids.has(j.siteId))) {
    const paid = Math.max(0, positive(job.cost) - positive(job.actorPaid));
    if (job.kind === 'survey') committed.work += paid * remaining(job); else committed.construction += paid;
  }
  for (const asset of rows(s.lifeWorld?.assets).filter(a => a.ownerId === 'player' && !['destroyed', 'retired'].includes(a.status) && ids.has(a.siteId))) {
    const job = rows(s.lifeWorld?.jobs).find(j => j.id === asset.sourceJobId);
    if (job) body.structures += positive(job.cost);
  }
  for (const job of rows(s.lifeWorld?.jobs).filter(j => j.status === 'building' && ids.has(j.siteId))) committed.work += positive(job.cost) * remaining(job);
  for (const job of rows(s.campaignFrontiers?.jobs).filter(j => ids.has(j.siteId))) {
    if (job.status === 'building') committed.construction += positive(job.cost);
    else if (job.status === 'complete' && ['active', 'suspended'].includes(s.campaignFrontiers?.records?.[job.regionId]?.status)) body.structures += positive(job.cost);
  }
  for (const territory of rows(s.hungerSwarm?.territories).filter(r => r.status !== 'lost' && ids.has(r.siteId))) {
    for (const id of [territory.footholdJobId, territory.nurseryJobId].filter(Boolean)) {
      const job = rows(s.hungerSwarm?.jobs).find(j => j.id === id && j.status === 'complete');
      if (job) body.structures += positive(job.cost);
    }
  }
  for (const job of rows(s.hungerSwarm?.jobs).filter(j => j.status === 'building' && ids.has(j.siteId))) {
    if (['foothold', 'nursery', 'evolve'].includes(job.kind)) committed.construction += positive(job.cost);
    else committed.work += positive(job.cost) * remaining(job);
  }
  for (const agreement of rows(s.governance?.agreements)) {
    const share = sum(rows(agreement.contributions).filter(c => c.actorId === 'player').map(c => c.amount));
    if (agreement.asset && !agreement.asset.lost && ids.has(agreement.asset.siteId)) body.structures += Math.min(share, positive(agreement.asset.capital));
    else if (!agreement.asset && agreement.project && ids.has(agreement.project.siteId) && ['active', 'breached'].includes(agreement.status)) committed.construction += Math.min(share, positive(agreement.project.cost));
  }
  for (const program of rows(s.settlements?.programs).filter(p => ids.has(p.siteId))) {
    if (program.status === 'building') committed.construction += positive(program.playerContribution?.amount);
    else if (['active', 'breached'].includes(program.status)) body.structures += positive(program.playerContribution?.amount);
  }
  for (const job of rows(s.dominion?.jobs).filter(j => ids.has(j.siteId))) {
    food.escrow += positive(job.compensation);
    committed.work += Math.max(0, positive(job.cost) - positive(job.compensation)) * remaining(job);
  }
  // Expedition bodies are already in forces.groups. Only their separate pack
  // and recovered, undelivered cargo belong in the stored-food account.
  for (const trip of rows(s.evolutionExpeditions?.records).filter(r => ['preparing', 'encounter', 'working', 'returning'].includes(r.status))) food.expeditions += positive(trip.supplies) + positive(trip.cargo);
  for (const op of rows(s.forces?.operations).filter(o => o.actorId === 'player' && ['moving', 'holding', 'fighting'].includes(o.status))) food.escrow += positive(op.support);
  for (const job of rows(s.descendants?.jobs).filter(j => ids.has(j.siteId))) {
    food.escrow += positive(job.provision); committed.construction += positive(job.capital); committed.work += positive(job.fee) * remaining(job);
  }
  for (const job of rows(s.strategicOperations?.jobs).filter(j => j.kind === 'withdrawal')) {
    food.escrow += Math.max(0, positive(job.reserve) - positive(job.delivered));
    committed.work += positive(job.feeEscrow) + positive(job.fee) * remaining(job);
  }
  for (const record of rows(s.daughterPlans?.records)) {
    food.escrow += positive(record.escrow) + positive(record.provision) + positive(record.civicEscrow);
    if (record.status === 'building') committed.work += positive(record.fee) * remaining(record);
  }
  for (const record of rows(s.federation?.records)) for (const share of rows(record.contributions).filter(c => c.actorId === 'player')) {
    // Contribution stocks are the same shares travelling through route nodes,
    // not the source bank or another whole copy at every node.
    if (record.kind === 'aid' || record.status === 'returning') food.escrow += sum(share.stock);
    else if (['funding', 'building'].includes(record.status)) committed.construction += sum(share.stock);
    if (['trade', 'hybrid'].includes(record.kind) && ['active', 'ended'].includes(record.status) && !rows(record.lostSiteIds).includes(share.targetId) && alive(at(share.targetId))) body.structures += positive(share.consumed);
  }
  // Marine passage escrow is zeroed as fuel is burned/provision moves to
  // actual force groups. Initial snapshots and historical totals are aliases.
  for (const structure of rows(s.hungerMarine?.structures)) {
    if (structure.status === 'building') committed.construction += positive(structure.cost);
    else if (['active', 'suspended'].includes(structure.status)) body.structures += positive(structure.cost);
  }
  for (const passage of rows(s.hungerMarine?.passages).filter(p => ['preparing', 'travelling', 'delivered', 'landed'].includes(p.status))) {
    food.remote += positive(passage.cargo) + positive(passage.fuelRemaining) + positive(passage.provision);
  }
  // Community rosters are consumed shared work, not constructed anatomy.
  // The funded relief share already lives in the civic treasury and is not
  // another player reserve. Only the initial building choice funds this job.
  for (const arc of rows(s.hungerCommunities?.arcs)) {
    if (arc.stage !== 'building' || !ids.has(arc.siteId) || (at(arc.siteId).owner || null) !== arc.ownerAtStart) continue;
    const offer = rows(arc.choices).find(c => c.stage === 'offer');
    committed.work += Math.max(0, positive(arc.cost) - positive(offer?.reliefFunded)) * remaining(arc);
  }
  // Soundings and crossings keep only their explicit unworked refundable
  // material. Their completed observations and paid repairs are not permanent
  // equipment; the separate structures ledger below owns that equipment.
  for (const job of rows(s.hungerOcean?.jobs)) {
    if (!['building', 'blocked'].includes(job.status) || !ids.has(job.siteId) || (at(job.siteId).owner || null) !== job.ownerAtStart) continue;
    committed.work += positive(job.cost) * remaining(job);
  }
  // Ocean equipment owns its sealed supplies, already removed from the local
  // bank. Sounding/history snapshots and initial reserves are not more food.
  // A changed or lost gateway cannot keep displaying the old holder's assets.
  for (const structure of rows(s.hungerOcean?.structures)) {
    const source = at(structure.siteId), definition = OCEAN_CHOICES.find(d => d.id === structure.choiceId);
    if (!definition || !ids.has(structure.siteId) || (source.owner || null) !== structure.ownerAtStart || !['building', 'active', 'suspended'].includes(structure.status)) continue;
    food.escrow += positive(structure.reserveRemaining);
    if (structure.status === 'building') {
      // Controlled withdrawal consumes work; its completed marker is memory,
      // not another pressure body. Ordinary equipment stays committed until built.
      if (definition.oneShot) committed.work += positive(structure.cost) * remaining(structure);
      else committed.construction += positive(structure.cost);
    } else {
      body.structures += positive(structure.cost);
      // Repair/resurvey totals are historical expenses, never cumulative tissue.
      const recoveryCost = structure.recoveryKind === 'storm' ? 18 : structure.recoveryKind === 'pursuit' ? 22 : 0;
      committed.work += recoveryCost * Math.min(1, positive(structure.recoveryRemaining) / 30);
    }
  }
  // A continent/ocean front owns actual sparse field tissue and local food.
  // Domain-level frontCapital/convertedCapital are aliases of these jobs;
  // neither native area nor recoverable native stock is an owned living body.
  for (const job of rows(s.hungerDomains?.jobs).filter(j => !['lost', 'abandoned'].includes(j.status))) {
    body.remoteFronts += positive(job.frontCapital);
    food.remote += positive(job.remoteFuel) + positive(job.supplies) + positive(job.cargo);
    if (!job.seedEstablished && ['survey', 'foothold'].includes(job.status)) committed.construction += positive(job.seed);
  }
  // Regional districts and arteries own material outside the small-site bank.
  // Count current holdings once, never imported/growth cumulative receipts.
  const regional=rows(s.planetaryScale?.districts).filter(d=>ids.has(d.sourceSiteId));
  const regionalIds=new Set(regional.map(d=>d.regionId));
  body.remoteFronts+=sum(regional.map(d=>positive(d.capitalKg)+positive(d.adaptationCapitalKg)));
  food.remote+=sum(regional.map(d=>positive(d.biomass)+positive(d.adaptationStockKg)));
  body.remoteFronts+=sum(rows(s.planetaryScale?.links).filter(l=>regionalIds.has(l.fromId)&&regionalIds.has(l.toId)).map(l=>l.capitalKg));
  food.remote+=sum(rows(s.planetaryScale?.priming).filter(p=>regional.some(d=>d.id===p.sourceDistrictId)).map(p=>p.amount));
  // Regional identity material is distinct from already-paid habitat districts.
  body.remoteFronts+=domainUnificationCapital(s)+sum(rows(s.domainUnification?.tissues).filter(b=>b.status!=='lost').map(b=>b.embodied));
  committed.work+=contestedStrategyHeldMaterial(s);
  committed.construction+=livingBodyHeldMaterial(s)+planetaryDevelopmentHeldMaterial(s)+livingConflictHeld(s);const distributed=distributedBodyMaterial(s);committed.construction+=distributed.capital;committed.work+=distributed.work;
  body.travellingOrgans+=rows(s.swarmRaids?.records).reduce((sum,r)=>sum+positive(r.kitCapital),0);food.remote+=rows(s.swarmRaids?.records).reduce((sum,r)=>sum+positive(r.carriedYield)+positive(r.fleet?.provisions),0);committed.work+=rows(s.swarmRaids?.jobs).filter(j=>j.status==='building').reduce((sum,j)=>sum+positive(j.cost)*Math.max(0,1-j.progress/j.duration),0);
  // Planetary roles are literal paid tissue; food, cargo and fuel stay separate.
  for(const node of Object.values(s.planetaryMetabolism?.nodes||{})){
    body.remoteFronts+=sum(Object.values(node.roles||{}));
    committed.construction+=sum(rows(node.broods).map(b=>sum(Object.values(b.roles||{}))));
    committed.work+=node.reclaimOrder?.status==='working'?positive(node.reclaimOrder.remainingKg):0;
    food.remote+=positive(node.reserveKg)+positive(node.fuelKg);
  }
  const movedNeural=new Map();for(const holder of Object.values(s.planetaryNeuralSupport?.holders||{}))for(const parcel of rows(holder.retained)){movedNeural.set(parcel.sourceNodeId,(movedNeural.get(parcel.sourceNodeId)||0)+positive(parcel.kg));if(holder.id?.startsWith('mobile:'))body.travellingOrgans+=positive(parcel.kg);else body.remoteFronts+=positive(parcel.kg);}
  for(const [id,node] of Object.entries(s.planetaryNeuralHarvest?.nodes||{})){body.remoteFronts+=Math.max(0,positive(node.matureKg)-(movedNeural.get(id)||0));committed.construction+=sum(rows(node.broods).map(b=>positive(b.kg)));} 
  // Colonial branch capital is transferred out of site banks and has one owner.
  heldFoodKg+=colonyFieldsRawFoodKg(s)+forceRecoveryHeldKg(s);food.escrow+=forceCoordinationHeld(s)+planetarySectorHeldReserveKg(s);
  const colony=colonyFieldsPhysical(s);body.remoteFronts+=colony.tissueKg;food.remote+=colony.reserveKg;committed.construction+=colony.committedKg;
  const planetaryAnatomy=planetaryMindPhysicalMaterial(s);body.remoteFronts+=planetaryAnatomy.livingKg;body.travellingOrgans+=planetaryAnatomy.travellingKg;committed.construction+=planetaryAnatomy.developingKg;food.remote+=planetaryAnatomy.reserveAndFuelKg;
  body.remoteFronts+=sum(rows(s.planetaryMetabolism?.links).map(l=>l.capitalKg));
  committed.construction+=sum(rows(s.planetaryMetabolism?.links).flatMap(l=>rows(l.constructionBroods)).map(b=>b.capitalKg));
  for(const shipment of rows(s.planetaryMetabolism?.shipments).filter(r=>r.status==='travelling')){
    if(shipment.kind==='tissue'){body.travellingOrgans+=sum(Object.values(shipment.roles||{}));food.remote+=positive(shipment.carriedFuelKg)+positive(shipment.carriedReserveKg);}else food.remote+=positive(shipment.amountKg);
  }
  for(const allocation of rows(s.planetaryMetabolism?.reservations).filter(r=>r.status==='reserved')){
    body.remoteFronts+=positive(allocation.assaultKg)+positive(allocation.infiltrationKg)+positive(allocation.defenseKg);
    food.remote+=positive(allocation.fuelKg)+positive(allocation.garrisonSupply?.amountKg);
  }
  for(const cradle of rows(s.planetaryInvasion?.cradles).filter(c=>!rows(s.planetaryInvasion?.expeditionTransfers).some(r=>r.cradleId===c.id))){
    const mature=planetaryInvasionCradleMaturity(s,cradle).maturedKg;
    body.travellingOrgans+=mature;committed.construction+=Math.max(0,positive(cradle.structureKg)-mature);food.remote+=positive(cradle.fuelKg);
  }
  const livingMassKg = sum(Object.values(body)), storedFoodKg = sum(Object.values(food));
  const diameterMetres = compactDiameter(livingMassKg);
  const sizeName = livingMassKg === 0 ? 'No measured living tissue' : livingMassKg < 1e-9 ? 'Microscopic colony'
    : livingMassKg < 1e-6 ? 'Tiny biofilm' : livingMassKg < 1e-3 ? 'Visible colony'
      : livingMassKg < 1 ? 'Growing tissue mat' : livingMassKg < 1000 ? 'Distributed living body' : 'Large living network';
  return {
    shedRemainsKg:moltRemainsKg(s),
    shedRemainsNote:'Inert cast armor, separate from living tissue and edible reserves.',
    civicProvisionKg: livingPlanetHeldMaterial(s),
    planetaryAnatomy,
    unit: 'kg', convention: 'Wet organic mass; 1 internal material unit = 1 kg.',
    livingMassKg, storedFoodKg, heldFoodKg, colonialRawFoodKg:colonyFieldsRawFoodKg(s), communityCaptives, availableFoodKg: food.sites, carriedFoodKg: food.vessels + food.groups + food.expeditions + food.remote,
    escrowFoodKg: food.escrow, constructionMassKg: committed.construction, workReserveKg: committed.work,
    body, food, committed, sizeName, diameterMetres,
    sizeComparison: livingMassKg > 0 ? `About ${formatLength(diameterMetres)} across if gathered into one compact body.` : 'Grow recorded tissue to establish a physical size.',
    sizeCaveat: 'Approximate water-density volume. Your tissue is spread between living sites and bodies; this is not its territorial footprint.',
    territory: { rootedSites: sites.length, representedAreaKm2: sum(sites.map(site => site.areaKm2)) },
    historicalBaselineKnown: !!origin && !origin.legacy,
  };
}
