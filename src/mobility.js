import { withdrawFoodCondition, holdFoodCondition, resolveFoodCondition, foodTreatmentWorkFactor, loseFoodCondition, returnFoodCondition, foodSourceIsolated, foodHolderAdmission } from './food-vulnerability.js';
import * as earthBaseline from './earth-setting.js';
import {distributedBodyOrganBusy} from './distributed-body.js';
import { recordHarvestOutput } from './harvest-provenance.js';
import { aboard, currentVesselId, vesselBodyFor, vesselHold, withVessel, vesselById } from './fleet-state.js';
import { ORGANS as BASE_ORGANS, CREATURES as BASE_CREATURES, SITES as BASIN_SITES } from './content.js';
import { LATE_ORGANS, LATE_CREATURES } from './late-content.js';
import { WORLD_SITES, STAR_SYSTEMS } from './world-content.js';
import { territorialAccess, daughterAt, agreementAccess, landUseReason } from './governance.js';
import { anatomyBuildReason, anatomyPackingQuote, legacyAnatomyPackingQuote } from './anatomy.js';

const ORGANS = [...BASE_ORGANS, ...LATE_ORGANS];
const CREATURES = [...BASE_CREATURES, ...LATE_CREATURES];
const SITES = [...BASIN_SITES, ...WORLD_SITES, ...STAR_SYSTEMS];
const PORTABLE = ORGANS.filter(d => !['ark', 'worldroot'].includes(d.id));
const find = (list, id) => list.find(x => x.id === id);
const siteAt = (s, id) => find(s.sites, id);
const organ = id => find(PORTABLE, id);
const sum = xs => xs.reduce((n, x) => n + x, 0);
const good = (message = '') => ({ ok: true, message });
const bad = message => ({ ok: false, message });
const note = (s, api, text, tone = 'normal') => api.note?.(s, text, tone);
const quoteFor = (id, capital) => anatomyPackingQuote(id, capital);
const hasHeart = site => site.core || site.organs.heart > 0 || site.organs.stellar_heart > 0;
const commanded = (s, site) => site?.owned && !daughterAt(s, site) && site.owner !== 'sibling';
const rawGroupCargo = s => (s.forces?.groups || []).filter(g => g.location.kind === 'ark' && aboard(s,g.location)).reduce((n, g) => n + sum(g.capital) + g.biomass, 0);
const capitalOf = job => job.kind === 'pack' ? job.capital : job.kind === 'unpack' ? job.cargo.capital : 0;
const organOf = job => job.kind === 'pack' ? job.organId : job.kind === 'unpack' ? job.cargo.organId : null;
const remainingFee = job => job.fee * Math.max(0, 1 - job.progress / job.duration);
const scar = (s, id) => s.mobility.stripped[id] ||= { consumed: 0, yielded: 0, lostStock: 0 };

export function createMobility() { return { version: 1, serial: 0, cargo: [], jobs: [], stripped: {} }; }
export function mobilityCapacity(s) { return (s.mobility?.cargo || []).filter(c=>aboard(s,c)).reduce((n, x) => n + x.capital, 0) + (s.mobility?.jobs || []).filter(j => j.kind === 'pack' && aboard(s,j)).reduce((n, j) => n + j.capital, 0); }
export function mobilityUpkeep(s) { return (s.mobility?.cargo || []).filter(c=>aboard(s,c)).reduce((n, x) => n + x.capital * .00002, 0); }
export function arkFormationShortfall(s, duration) {
  return (s.forces?.groups || []).filter(g => g.location.kind === 'ark' && aboard(s,g.location) && !g.operationId).reduce((n, g) => n + Math.max(0, .01 * find(CREATURES, g.formId).energy * g.capital.length * duration - g.biomass), 0);
}
export function mobilityAttention(s) { return (s.mobility?.jobs || []).reduce((n, j) => n + j.attention, 0); }
export function mobilityDemand(s, site) { const id = typeof site === 'string' ? site : site?.id; return (s.mobility?.jobs || []).filter(j => j.siteId === id).reduce((n, j) => n + j.energy, 0); }
export function mobilitySiteBusy(s, site) { const id = typeof site === 'string' ? site : site?.id; return (s.mobility?.jobs || []).some(j => j.siteId === id); }
export function mobilityOrganBusy(s, site, id) { const siteId = typeof site === 'string' ? site : site?.id; return (s.mobility?.jobs || []).some(j => j.siteId === siteId && organOf(j) === id); }
export function mobilityEcology(s, site) {
  const id = typeof site === 'string' ? site : site?.id, record = s.mobility?.stripped?.[id];
  const base = Math.max(600, earthBaseline.earthSiteOperationalBaseline?.(s,id)?.feedstock ?? find(SITES, id)?.feedstock ?? 600), damage = record ? (record.consumed + record.lostStock) / base : 0;
  return { regenFactor: Math.max(0, 1 - damage), capacityFactor: Math.max(.15, 1 - .85 * damage) };
}
function hold(s) { return vesselHold(s); }

function rights(s, site, api = {}) {
  if (!site?.discovered) return 'Discover this place first.';
  if (!site.owned) return 'Establish a living root here first.';
  if (!commanded(s, site)) return 'This region belongs to another mind. Its anatomy and reserves are not yours to move.';
  if (s.projects.some(p => p.kind === 'delegate' && p.siteId === site.id)) return 'Finish or cancel the pending transfer of this region to another mind first.';
  const authority = api.authorityReason?.(s, site); if (authority) return authority;
  if (site.owner && s.campaign.factions[site.owner] && site.administration !== 'rule' && !territorialAccess(s,site)) return 'Restore the local institution’s access agreement first.';
  return '';
}
function dockReason(s, site) {
  const a = s.late?.ark;
  return !a?.built ? 'Mobilize a living ark first.' : a.voyage ? 'Wait until the ark has completed its voyage.' : a.location !== site?.id ? 'Bring the ark to this exact location first.' : '';
}
function patternReason(s) { return !s.discoveries.includes('mobility') || !s.discoveries.includes('modular_bodies') ? 'Discover Carry the hollow with you and Modular bodies first.' : ''; }
function assignmentReason(s, site, id) {
  return s.projects.some(p => p.siteId === site.id && ['build', 'reabsorb'].includes(p.kind) && p.target === id) || mobilityOrganBusy(s, site, id) ? 'Finish the existing construction, reabsorption, or transplantation of this organ first.' : '';
}
function budgetReason(s, site, fee, slots, api, attentionRemoved = 0) {
  if (site.biomass + 1e-8 < fee) return `Keep ${fee} biomass in this local reserve for the work.`;
  if (!api.allowAttentionOverextension?.(s) && api.attention && api.usedAttention && api.usedAttention(s) + slots > api.attention(s) - attentionRemoved) return 'Keep enough commanded attention to sustain this work after the organ is removed.';
  return '';
}
function packReason(s, site, id, api) {
  if(distributedBodyOrganBusy(s,site?.id,id))return 'Wake the sleeping organ and finish its paid work before packing it.';
  const d = organ(id), a = s.late?.ark;
  if (!d) return 'This fixed anatomy cannot be packed into another vessel.';
  const reason = rights(s, site, api) || patternReason(s) || dockReason(s, site); if (reason) return reason;
  if (!site.organs[id] || !site.organCosts[id]?.length) return 'There is no paid installed organ of this kind here.';
  const assigned = assignmentReason(s, site, id); if (assigned) return assigned;
  if (api.evolutionBodyBusy?.(s,site.id)) return 'Finish or cancel the sensory adaptation before packing this anatomy.';
  const capital = site.organCosts[id].at(-1), quote = quoteFor(id, capital);
  if (['heart', 'stellar_heart'].includes(id) && !site.core && site.organs.heart + site.organs.stellar_heart === 1 && !s.sites.some(x => x.id !== site.id && commanded(s, x) && hasHeart(x))) {
    const continuation = 380 + (240 + quote.duration) * (.02 + mobilityUpkeep(s)) + 240 * capital * .00002 + arkFormationShortfall(s, 240 + quote.duration);
    if (a.biomass + 1e-8 < continuation) return `This is your last viable heart. Keep ${Math.ceil(continuation)} biomass aboard for packing upkeep, one passage, and a viable landing, or establish another heart first.`;
  }
  if (hold(s).free + 1e-8 < capital) return `The shared ark hold needs ${capital} free capacity for this paid anatomy.`;
  return budgetReason(s, site, quote.fee, quote.attention, api, id === 'cortex' ? 2 : d.attentionSupply || 0);
}
function unpackReason(s, site, cargo, api) {
  if (!cargo || !aboard(s,cargo)) return 'Choose anatomy actually carried aboard this ark.';
  const reason = rights(s, site, api) || patternReason(s) || dockReason(s, site) || landUseReason(s, site, 'infrastructure'); if (reason) return reason;
  if ((site.organs[cargo.organId] || 0) >= 12) return 'This location already contains twelve organs of this kind.';
  const quote = quoteFor(cargo.organId, cargo.capital);
  // Physical space is reserved by inserting this actual paid installation job.
  // Never apply this new-work gate again to an already-funded job or a restore.
  return assignmentReason(s, site, cargo.organId) || anatomyBuildReason(s, site, cargo.organId) || budgetReason(s, site, quote.fee, quote.attention, api);
}
function stripRights(s, site, api) {
  const coexistence=api.coexistenceGuard?.(s,'mobility-strip',{siteId:site?.id});if(coexistence)return coexistence;
  const reason = rights(s, site, api); if (reason) return reason;
  if (!s.discoveries.includes('alien_digest') || !s.discoveries.includes('mineral_metabolism')) return 'Recover alien digestion and mineral metabolism first.';
  if (s.campaign.policies.feed !== 'consume') return 'Choose the deliberate consumption policy before stripping territory.';
  if (site.population > 0) return 'Evacuate consenting inhabitants first. Stripping cannot consume people.';
  if (site.industry > 0) return 'Civic industry occupies this ground. It cannot be silently converted into biomass.';
  return landUseReason(s, site, 'consume');
}
function stripReason(s, site, api) {
  const reason = stripRights(s, site, api); if (reason) return reason;
  if (s.mobility.jobs.some(j => j.kind === 'strip' && j.siteId === site.id)) return 'A stripping commitment already reserves this ground’s material.';
  if(!foodHolderAdmission(s,`mobility:m${(s.mobility?.serial||0)+1}`))return 'Resolve an existing held-food batch before reserving more food.';
  if(foodSourceIsolated(s,`site:${site.id}:ecology`))return 'This food source is isolated. Reopen it before stripping.';
  if (site.feedstock < 1) return 'No meaningful finite feedstock remains to strip.';
  return budgetReason(s, site, 30, 2, api);
}
export function mobilityJobReason(s, job, api = {}) {
  if(job.vesselId&&job.vesselId!==currentVesselId(s))return vesselById(s,job.vesselId)?withVessel(s,job.vesselId,()=>mobilityJobReason(s,job,api)):'The assigned vessel is no longer available.';
  const site = siteAt(s, job.siteId), reason = rights(s, site, api); if (reason) return reason;
  if (job.kind === 'pack') return dockReason(s, site);
  if (job.kind === 'strip') return stripRights(s, site, api);
  return (site.organs[job.cargo.organId] >= 12 ? 'The destination has no free slot for this organ.' : '') || landUseReason(s, site, 'infrastructure');
}
function cancelReason(s, job, api) {
  if(job.vesselId&&job.vesselId!==currentVesselId(s))return withVessel(s,job.vesselId,()=>cancelReason(s,job,api));
  const site = siteAt(s, job.siteId);
  if (!commanded(s, site)) return 'The original place is no longer under your command. Abandon the commitment rather than reclaiming another actor’s property.';
  const access = rights(s, site, api); if (access) return access;
  if (job.kind === 'pack' && site.organs[job.organId] >= 12) return 'The original place has no free slot for the removed organ.';
  if (job.kind === 'unpack') return dockReason(s, site) || (hold(s).free + 1e-8 < job.cargo.capital ? 'The ark must have capacity to receive this exact committed organ again.' : '');
  return '';
}
function jobName(job) { return job.kind === 'strip' ? 'Strip the finite ground' : `${job.kind === 'pack' ? 'Pack' : 'Install'} ${organ(organOf(job)).name}`; }
function removeJob(s, job) { s.mobility.jobs = s.mobility.jobs.filter(j => j !== job); }
function abandon(s, job, api, cause = 'abandoned') {
  const lost = capitalOf(job) + remainingFee(job); s.stats.lost += lost;
  if (job.kind === 'strip') {loseFoodCondition(s,`mobility:${job.id}`,job.stock-job.processed,job.stock-job.processed);scar(s, job.siteId).lostStock += Math.max(0, job.stock - job.processed);}
  removeJob(s, job);
  note(s, api, `${jobName(job)} is ${cause} at ${siteAt(s, job.siteId).name}. Its committed material does not return to a distant reserve.`, 'warning');
}
export function mobilityAction(s, action, p = {}, api = {}) {
  if (!action.startsWith('mobility-')) return null;
  s.mobility ||= createMobility();
  const site = siteAt(s, p.siteId || s.selectedSite);
  if (action === 'mobility-cancel' || action === 'mobility-abandon') {
    const job = find(s.mobility.jobs, p.id); if (!job) return bad('This mobility commitment is no longer active.');
    if(job.vesselId&&job.vesselId!==currentVesselId(s))return withVessel(s,job.vesselId,()=>mobilityAction(s,action,p,api));
    if (action === 'mobility-abandon') { abandon(s, job, api); return good(); }
    const reason = cancelReason(s, job, api); if (reason) return bad(reason);
    const source = siteAt(s, job.siteId), refund = remainingFee(job);
    if (job.kind === 'pack') { source.organs[job.organId]++; source.organCosts[job.organId].push(job.capital); }
    else if (job.kind === 'unpack') s.mobility.cargo.push(job.cargo);
    else {returnFoodCondition(s,`mobility:${job.id}`,`site:${source.id}:ecology`,job.stock-job.processed,job.stock-job.processed);source.feedstock += Math.max(0, job.stock - job.processed);}
    source.biomass += refund; s.stats.recovered += refund; removeJob(s, job);
    note(s, api, `${jobName(job)} stops. Unspent matter returns at its actual location; completed stripping damage remains.`); return good();
  }
  let job;
  if (action === 'mobility-pack') {
    const id = p.organId || p.id, reason = packReason(s, site, id, api); if (reason) return bad(reason);
    const capital = site.organCosts[id].pop(); site.organs[id]--;
    job = { kind: 'pack', organId: id, capital, ...quoteFor(id, capital) };
  } else if (action === 'mobility-unpack') {
    const cargo = s.mobility.cargo.find(c=>c.id===(p.cargoId||p.id)&&aboard(s,c)), reason = unpackReason(s, site, cargo, api); if (reason) return bad(reason);
    s.mobility.cargo = s.mobility.cargo.filter(c => c !== cargo);
    job = { kind: 'unpack', cargo, ...quoteFor(cargo.organId, cargo.capital) };
  } else if (action === 'mobility-strip') {
    const reason = stripReason(s, site, api); if (reason) return bad(reason);
    const stock = Math.min(600, site.feedstock); site.feedstock -= stock;
    job = { kind: 'strip', stock, processed: 0, yielded: 0, fee: 30, duration: 120, energy: 4, attention: 2 };
  } else return bad('Unknown mobility instruction.');
  if(job.kind!=='strip')job.vesselId=currentVesselId(s);
  Object.assign(job, { id: `m${++s.mobility.serial}`, siteId: site.id, progress: 0, startedAt: s.elapsed });
  if(job.kind==='strip')holdFoodCondition(s,`mobility:${job.id}`,withdrawFoodCondition(s,`site:${site.id}:ecology`,job.stock,site.feedstock+job.stock));
  site.biomass -= job.fee; s.stats.spent += job.fee; s.mobility.jobs.push(job);
  note(s, api, `${jobName(job)} begins at ${site.name}. ${job.fee} biomass is committed from its local reserve.`, 'story'); return good();
}
export function mobilityTick(s, forecast, dt, api = {}) {
  if (!s.mobility || s.ending) return;
  const advanceJob=job=>{
    if (mobilityJobReason(s, job, api)) return;
    const site = siteAt(s, job.siteId), rate = forecast?.mobilityRates?.[job.id]?.rate ?? forecast?.siteRates?.[site.id]?.mobilityFactor ?? 0;
    const progress = Math.min(job.duration, job.progress + dt * Math.max(0, Math.min(1, rate))*(job.kind==='strip'?foodTreatmentWorkFactor(s,`site:${site.id}`):1));
    if (job.kind === 'strip') {
      const processed = job.stock * progress / job.duration, increment = Math.max(0, processed - job.processed), food=resolveFoodCondition(s,{holderKey:`mobility:${job.id}`,rawKg:increment,massBefore:job.stock-job.processed,baseUsableKg:increment*.8,digestorId:`site:${site.id}`,siteId:site.id},api.foodVulnerabilityApi||api),output=food.usableKg; if(food.wasteExtraKg)job.rejectedWasteKg=(job.rejectedWasteKg||0)+food.wasteExtraKg;
      job.processed = processed; job.yielded += output; recordHarvestOutput(s,site,output); site.biomass += output; s.totalGathered += output; s.stats.gathered += output;
      const record = scar(s, site.id); record.consumed += increment; record.yielded += output;if(food.wasteExtraKg)record.rejectedWasteKg=(record.rejectedWasteKg||0)+food.wasteExtraKg;
    }
    job.progress = progress; if (progress < job.duration) return;
    if (job.kind === 'pack') s.mobility.cargo.push({ id: `c${++s.mobility.serial}`, vesselId:job.vesselId||currentVesselId(s), organId: job.organId, capital: job.capital, sourceId: site.id, sourceJobId: job.id, packedAt: s.elapsed });
    else if (job.kind === 'unpack') { site.organs[job.cargo.organId]++; site.organCosts[job.cargo.organId].push(job.cargo.capital); }
    removeJob(s, job); note(s, api, `${jobName(job)} completes at ${site.name}. ${job.kind === 'pack' ? 'The dormant organ is physically aboard the ark.' : job.kind === 'unpack' ? 'The original paid tissue is installed here.' : 'The emptied ground retains the damage.'}`, 'story');
  };
  for(const job of [...s.mobility.jobs])if(job.vesselId)withVessel(s,job.vesselId,()=>advanceJob(job));else advanceJob(job);
}

export function mobilityLostSite(s, site, api = {}) { const id = typeof site === 'string' ? site : site?.id; for (const job of [...(s.mobility?.jobs || [])]) if (job.siteId === id) abandon(s, job, api, 'lost with the site'); }
export function mobilityLostArk(s, api = {}) {
  if (!s.mobility) return;
  const lost = s.mobility.cargo.filter(c=>aboard(s,c)).reduce((n, c) => n + c.capital, 0); s.stats.lost += lost; s.mobility.cargo = s.mobility.cargo.filter(c=>!aboard(s,c));
  if (lost) note(s, api, `${lost} biomass of dormant paid anatomy is lost aboard the ark. Work ashore remains at its own location.`, 'warning');
}
export function mobilityView(s, api = {}, forecast = {}) {
  const site = siteAt(s, s.selectedSite), visible = site?.discovered, stock = visible ? Math.min(600, site.feedstock) : 0;
  const existing = s.mobility?.stripped?.[site?.id] || { consumed: 0, yielded: 0, lostStock: 0 }, base = Math.max(600, earthBaseline.earthSiteOperationalBaseline?.(s,site?.id)?.feedstock ?? find(SITES, site?.id)?.feedstock ?? 600), damageAfter = (existing.consumed + existing.lostStock + stock) / base;
  return { siteId: site?.id, siteName: visible ? site.name : 'Undiscovered ground',
    packOptions: PORTABLE.map(d => { const capital = visible ? site.organCosts[d.id]?.at(-1) || d.cost : d.cost; return { id: d.id, organId: d.id, name: d.name, count: visible ? site.organs[d.id] : 0, capital, ...quoteFor(d.id, capital), feeSourceName: visible ? site.name : 'Local reserve', disabledReason: packReason(s, site, d.id, api) }; }),
    cargo: (s.mobility?.cargo || []).filter(c=>aboard(s,c)).map(c => { const quote = quoteFor(c.organId, c.capital); return { ...c, name: organ(c.organId).name, sourceName: siteAt(s, c.sourceId).name, condition: 'Dormant; no operating abilities', upkeep: c.capital * .00002, unpackFee: quote.fee, unpackDuration: quote.duration, feeSourceName: visible ? site.name : 'Destination reserve', unpackReason: unpackReason(s, site, c, api) }; }),
    jobs: (s.mobility?.jobs || []).map(j => ({ ...structuredClone(j), name: jobName(j), siteName: siteAt(s, j.siteId).name, capital: capitalOf(j), feeSourceName: siteAt(s, j.siteId).name, rate: forecast?.mobilityRates?.[j.id]?.rate || 0, reason: mobilityJobReason(s, j, api) || forecast?.mobilityRates?.[j.id]?.reason || '', cancelReason: cancelReason(s, j, api), cancelDescription: `${remainingFee(j).toFixed(1)} unspent fee returns locally. ${j.kind === 'pack' ? 'The exact removed organ returns to its original root.' : j.kind === 'unpack' ? 'The exact organ returns aboard only while the ark is here with enough space.' : `${Math.max(0, j.stock - j.processed).toFixed(1)} unprocessed feedstock returns; yielded matter and permanent damage remain.`}`, abandonReason: '', abandonDescription: `Abandon ${capitalOf(j) + remainingFee(j)} committed biomass${j.kind === 'strip' ? ` and ${Math.max(0, j.stock - j.processed).toFixed(1)} unprocessed feedstock` : ''} at this location without a refund.` })),
    strip: { availableStock: visible ? site.feedstock : 0, stock, yield: stock * .8, fee: 30, duration: 120, energy: 4, attention: 2, feeSourceName: visible ? site.name : 'Local reserve', regenFactorAfter: Math.max(0, 1 - damageAfter), capacityFactorAfter: Math.max(.15, 1 - .85 * damageAfter), disabledReason: stripReason(s, site, api) },
    hold: hold(s), dormantUpkeep: mobilityUpkeep(s), ecology: mobilityEcology(s, site),
  };
}

export function restoreMobility(raw, s, legacy = false, api = {}) {
  if (legacy) return createMobility();
  const fail = () => { throw new Error('The mobile anatomy memory is malformed.'); };
  const shape = (x, keys) => { if (!x || typeof x !== 'object' || Array.isArray(x) || ![Object.prototype, null].includes(Object.getPrototypeOf(x)) || Object.keys(x).some(k => !keys.includes(k)) || keys.some(k => !Object.hasOwn(x, k))) fail(); };
  const num = (x, lo = 0, hi = 1e12) => { if (typeof x !== 'number' || !Number.isFinite(x) || x < lo || x > hi) fail(); return x; };
  const integer = x => { num(x, 0, 1e9); if (!Number.isSafeInteger(x)) fail(); return x; };
  const site = id => { if (typeof id !== 'string' || !siteAt(s, id)) fail(); return id; };
  shape(raw, ['version', 'serial', 'cargo', 'jobs', 'stripped']); if (raw.version !== 1) fail();
  const result = createMobility(); result.serial = integer(raw.serial); const ids = new Set(), sourceJobs = new Set();
  const identity = (id, prefix) => { if (typeof id !== 'string' || !new RegExp(`^${prefix}[1-9]\\d*$`).test(id) || +id.slice(1) > result.serial || ids.has(id)) fail(); ids.add(id); return id; };
  const cargo = c => { shape(c, ['id', 'organId', 'capital', 'sourceId', 'packedAt',...(c.vesselId!==undefined?['vesselId']:[]),...(c.sourceJobId!==undefined?['sourceJobId']:[])]);if(c.vesselId!==undefined&&!vesselById(s,c.vesselId))fail(); if(c.sourceJobId!==undefined&&(!/^m[1-9][0-9]*$/.test(c.sourceJobId)||Number(c.sourceJobId.slice(1))>=Number(c.id?.slice(1))||Number(c.sourceJobId.slice(1))>result.serial||sourceJobs.has(c.sourceJobId)))fail(); if(c.sourceJobId!==undefined)sourceJobs.add(c.sourceJobId); if (!organ(c.organId)) fail(); return { ...(c.sourceJobId!==undefined?{sourceJobId:c.sourceJobId}:{}), ...(c.vesselId!==undefined?{vesselId:c.vesselId}:{}),id: identity(c.id, 'c'), organId: c.organId, capital: num(c.capital, 1, 1e6), sourceId: site(c.sourceId), packedAt: num(c.packedAt, 0, s.elapsed) }; };
  if (!Array.isArray(raw.cargo) || raw.cargo.length > 512 || !Array.isArray(raw.jobs) || raw.jobs.length > 512) fail();
  result.cargo = raw.cargo.map(cargo); if (result.cargo.some(c=>!vesselBodyFor(s,c.vesselId)?.built)) fail();
  const assignments = new Set();
  result.jobs = raw.jobs.map(saved => {
    if(saved.rejectedWasteKg!==undefined&&saved.kind!=='strip')fail();
    const common = [...(saved.rejectedWasteKg!==undefined?['rejectedWasteKg']:[]),...(saved.vesselId!==undefined?['vesselId']:[]),'id', 'kind', 'siteId', 'fee', 'duration', 'progress', 'energy', 'attention', 'startedAt'];
    const extra = saved?.kind === 'pack' ? ['organId', 'capital'] : saved?.kind === 'unpack' ? ['cargo'] : saved?.kind === 'strip' ? ['stock', 'processed', 'yielded'] : null; if (!extra) fail(); shape(saved, [...common, ...extra]);
    const siteId = site(saved.siteId); if (!commanded(s, siteAt(s, siteId)) || !siteAt(s, siteId).discovered || s.projects.some(p => p.kind === 'delegate' && p.siteId === siteId)) fail();
    const job = { ...(saved.rejectedWasteKg!==undefined?{rejectedWasteKg:num(saved.rejectedWasteKg,0,saved.processed*.8*.35)}:{}),...(saved.vesselId!==undefined?{vesselId:saved.vesselId}:{}),id: identity(saved.id, 'm'), kind: saved.kind, siteId, fee: num(saved.fee, 1, 1e6), duration: num(saved.duration, 1, 10000), progress: num(saved.progress, 0, saved.duration), energy: num(saved.energy, 0, 100), attention: integer(saved.attention), startedAt: num(saved.startedAt, 0, s.elapsed) };
    if (job.progress >= job.duration || job.progress > s.elapsed - job.startedAt + 1e-6) fail();
    if (job.kind === 'pack') { if (!organ(saved.organId)) fail(); job.organId = saved.organId; job.capital = num(saved.capital, 1, 1e6); }
    else if (job.kind === 'unpack') { job.cargo = cargo(saved.cargo); if (job.cargo.packedAt > job.startedAt) fail(); }
    else { job.stock = num(saved.stock, 1, 600); job.processed = num(saved.processed, 0, job.stock); job.yielded = num(saved.yielded, 0, job.stock * .8); if (Math.abs(job.processed - job.stock * job.progress / job.duration) > 1e-6 || Math.abs(job.yielded+(job.rejectedWasteKg||0) - job.processed * .8) > 1e-6) fail(); }
    const id = organOf(job), key = `${siteId}:${id || 'strip'}`; if (assignments.has(key)) fail(); assignments.add(key);
    if (job.kind === 'strip') { if (job.fee !== 30 || job.duration !== 120 || job.energy !== 4 || job.attention !== 2) fail(); }
    else {
      // A paid pre-anatomy job keeps its complete original quote and progress.
      // Validate whole tuples: legacy fee + current duration is not a quote.
      const quotes = [legacyAnatomyPackingQuote(id, capitalOf(job)), quoteFor(id, capitalOf(job))];
      if (!quotes.some(quote => quote && ['fee', 'duration', 'energy', 'attention'].every(key => job[key] === quote[key])) ||
          s.projects.some(p => p.siteId === siteId && ['build', 'reabsorb'].includes(p.kind) && p.target === id)) fail();
    }
    return job;
  });
  if (!raw.stripped || typeof raw.stripped !== 'object' || Array.isArray(raw.stripped) || ![Object.prototype, null].includes(Object.getPrototypeOf(raw.stripped))) fail();
  for (const [id, record] of Object.entries(raw.stripped)) { site(id); shape(record, ['consumed', 'yielded', 'lostStock',...(record.rejectedWasteKg!==undefined?['rejectedWasteKg']:[])]); const consumed = num(record.consumed), yielded = num(record.yielded), lostStock = num(record.lostStock); const rejectedWasteKg=record.rejectedWasteKg===undefined?0:num(record.rejectedWasteKg,0,consumed*.8*.35);if (Math.abs(yielded+rejectedWasteKg - consumed * .8) > Math.max(1e-6, consumed * 1e-10)) fail(); result.stripped[id] = { consumed, yielded, lostStock,...(record.rejectedWasteKg!==undefined?{rejectedWasteKg}:{}) }; }
  for (const j of result.jobs.filter(j => j.kind === 'strip')) if (j.processed > (result.stripped[j.siteId]?.consumed || 0) + 1e-6 || j.yielded > (result.stripped[j.siteId]?.yielded || 0) + 1e-6 || siteAt(s, j.siteId).feedstock + j.stock - j.processed > (earthBaseline.earthSiteOperationalBaseline?.(s,j.siteId)?.feedstock ?? find(SITES, j.siteId).feedstock) + 1e-6) fail();
  if ((result.cargo.length || result.jobs.some(j => j.kind !== 'strip')) && (!s.discoveries.includes('mobility') || !s.discoveries.includes('modular_bodies'))) fail();
  if(result.jobs.some(j=>sourceJobs.has(j.id)))fail();
  const reserved = result.cargo.filter(c=>aboard(s,c)).reduce((n, c) => n + c.capital, 0) + result.jobs.filter(j => j.kind === 'pack' && aboard(s,j)).reduce((n, j) => n + j.capital, 0);
  if (reserved + (s.late?.ark?.biomass || 0) > (s.late?.ark?.capacity || 6000) + 1e-6) fail();
  return result;
}
