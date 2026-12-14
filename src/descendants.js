import {distributedBodyOperatingCount} from './distributed-body.js';
import { anatomyBuildReason } from './anatomy.js';
import { operationalIndependence } from './operational-independence.js';
import { inheritedHistory } from './epilogue.js';
import { ORGANS as BASE_ORGANS } from './content.js';
import { LATE_ORGANS } from './late-content.js';
import { daughterAt, newDaughter, createDaughterCompact } from './governance.js';

// A descendant receives one existing, paid, local body. The founding reserve is
// escrow, the extra cortex becomes installed tissue, and differentiation is work.
// No population, territory, anatomy or distant material is created by this act.
const ORGANS = [...BASE_ORGANS, ...LATE_ORGANS];
const CORTEX = ORGANS.find(o => o.id === 'cortex');
export const DESCENDANT_DURATION = 180;
export const DESCENDANT_FEE = 180;
export const DESCENDANT_PROVISION = 180;
export const DESCENDANT_PROOF_DURATION = 240;
export const DESCENDANT_PROOF_PRODUCTION = 120;
export const COMMONWEALTH_DESCENDANTS = 3;
const ENERGY = 4, ATTENTION = 3, EPS = 1e-8;
const find = (xs, id) => xs.find(x => x.id === id);
const siteAt = (s, id) => find(s.sites, id);
const mindAt = (s, id) => find(s.campaign.daughters, id);
const active = d => !!d && ['entrusted', 'independent'].includes(d.status);
const heart = site => !!site && (site.core || site.organs.heart > 0 || site.organs.stellar_heart > 0);
const nursery = (s, site) => ['nursery', 'mobile_nursery', 'void_nursery'].some(id => distributedBodyOperatingCount(s, site, id) > 0);
const cognition = (s,site) => ['cortex','deepcortex','archive','stellar_heart'].reduce((n,id)=>n+distributedBodyOperatingCount(s,site,id),0);
const commanded = (s, site) => site?.owned && !daughterAt(s, site) && site.owner !== 'sibling';
const good = (message = '') => ({ ok: true, message });
const bad = message => ({ ok: false, message });
const note = (s, api, message, tone = 'normal') => api.note?.(s, message, tone);
const sum = xs => xs.reduce((n, x) => n + x, 0);
const anatomy = site => Object.fromEntries(ORGANS.filter(o => site.organCosts[o.id]?.length).map(o => [o.id, [...site.organCosts[o.id]]]));
const anatomyCapital = parts => sum(Object.values(parts).flat());
const sameAnatomy = (site, parts) => JSON.stringify(anatomy(site)) === JSON.stringify(parts);
const nextCortexCost = site => Math.ceil(CORTEX.cost * 1.25 ** (site?.organs.cortex || 0));
const emptyProof = (siteId = null) => ({ siteId, progress: 0, produced: 0, qualifiedAt: null });
const inheritedMandate = inheritance => inheritance.natives === 'partner' ? 'shelter' : inheritance.priority === 'cultivate' ? 'cultivate' : 'expand';

export function createDescendants() { return { version: 2, serial: 0, jobs: [], records: [] }; }
export function descendantsWork(s) { return s.descendants?.jobs || []; }
export function descendantsAttention(s) { return descendantsWork(s).reduce((n, p) => n + p.attention, 0); }
export function descendantsDemand(s, site) { const id = typeof site === 'string' ? site : site?.id; return descendantsWork(s).filter(p => p.siteId === id).reduce((n, p) => n + p.energy, 0); }
export function descendantsSiteBusy(s, site) { const id = typeof site === 'string' ? site : site?.id; return descendantsWork(s).some(p => p.siteId === id); }

// Birth instructions remain personal even if the parent changes its own policy.
// A later, accepted mandate is an actual change in governance, not overwritten by
// the inherited pattern. Protecting inhabitants constrains consumption locally.
export function descendantPolicy(s, daughter, site) {
  const record = s.descendants?.records.find(r => r.daughterId === daughter?.id);
  if (!record) return daughter?.mandate === 'expand' ? 'mixed' : 'cultivate';
  if (daughter.mandate !== inheritedMandate(record.inheritance)) return daughter.mandate === 'expand' ? 'mixed' : 'cultivate';
  if ((site?.population || 0) > 0 && (record.inheritance.natives !== 'rule' || daughter.mandate === 'shelter')) return 'cultivate';
  return record.inheritance.priority === 'consume' ? 'consume' : record.inheritance.priority === 'explore' ? 'mixed' : 'cultivate';
}

function localWorkReason(s, site) {
  if ((s.settlements?.programs || []).some(p => p.siteId === site.id && ['building', 'active', 'breached'].includes(p.status))) return 'Finish or end the funded civic settlement commitment before allocating this body.';
  if (s.projects.some(p => p.siteId === site.id || p.fundingSiteId === site.id)) return 'Finish this body’s existing projects before separating it.';
  if ((s.mobility?.jobs || []).some(p => p.siteId === site.id)) return 'Finish or cancel this body’s anatomy transitions first.';
  if ((s.governance?.agreements || []).some(a => ['active', 'breached'].includes(a.status) && (a.project?.siteId === site.id || a.asset?.siteId === site.id && !a.asset.lost))) return 'Shared infrastructure and commitments require their partners’ consent; choose an unencumbered body.';
  if ((s.forces?.groups || []).some(g => g.actorId === 'player' && (g.location.kind === 'travel' && [g.location.from, g.location.to].includes(site.id) || g.location.kind === 'site' && g.location.siteId === site.id && (g.operationId || s.projects.some(p => p.groupId === g.id))))) return 'Finish local military assignments and journeys before transferring their command.';
  if ((s.forces?.operations || []).some(o => ['moving', 'fighting', 'holding'].includes(o.status) && [o.sourceId, o.targetId].includes(site.id))) return 'Resolve the operation involving this body before separating its authority.';
  return '';
}
function bodyReason(s, site, api = {}) {
  if (!site?.discovered) return 'Discover this place first.';
  if (!commanded(s, site)) return 'Allocate a rooted body under your own command; another mind’s reserves and anatomy are hers.';
  if (site.core || !s.sites.some(x => x.id !== site.id && commanded(s, x) && heart(x))) return 'Keep a commanded heart outside this allocated body; the original core cannot be separated.';
  if (!heart(site) || !nursery(s, site)) return 'Grow a paid viable heart and a local nursery in this body first.';
  if (site.owner || site.population > 0 || site.industry > 0 || site.lineage) return 'Choose uninhabited, noncivic ground outside another institution’s or Mother’s territory.';
  if (site.organs.cortex >= 12) return 'Leave space for the descendant’s new paid nerve chamber.';
  if (site.health < .9) return 'Restore this body to at least 90% health before separating it.';
  return api.authorityReason?.(s, site) || localWorkReason(s, site);
}
function createReason(s, site, api = {}) {
  if (s.ending) return 'This life has ended.';
  if (s.campaign.act < 5 || !s.discoveries.includes('independent_broods') || !s.discoveries.includes('seedcraft')) return 'Reach Inheritance and discover independent broods and seedcraft first.';
  if (s.campaign.daughters.length + descendantsWork(s).length >= 512) return 'The lineage record has reached its supported capacity.';
  const reason = bodyReason(s, site, api); if (reason) return reason;
  if (descendantsSiteBusy(s, site)) return 'This body already has a funded descendant commitment.';
  const layout=anatomyBuildReason(s,site,'cortex');if(layout)return layout;
  const cost = DESCENDANT_FEE + DESCENDANT_PROVISION + nextCortexCost(site);
  if (site.biomass + EPS < cost) return `Keep ${cost} biomass here: ${DESCENDANT_FEE} differentiation, ${nextCortexCost(site)} nerve tissue, and ${DESCENDANT_PROVISION} reserved for her own metabolism.`;
  if (!api.allowAttentionOverextension?.(s) && api.attention && api.usedAttention && api.usedAttention(s) + ATTENTION > api.attention(s)) return 'Keep three free attention for the material separation.';
  return '';
}
export function descendantsProjectReason(s, job, api = {}) {
  const site = siteAt(s, job.siteId), reason = bodyReason(s, site, api); if (reason) return reason;
  if (!sameAnatomy(site, job.anatomy) || site.infrastructureCost !== job.infrastructureCapital) return 'The allocated body has changed. Restore its committed anatomy or cancel and prepare a new allocation.';
  return '';
}
export const descendantsJobReason = descendantsProjectReason;
function cancelReason(s, job, api = {}) {
  const site = siteAt(s, job.siteId);
  if (!commanded(s, site)) return 'The original body is no longer yours. Abandon the commitment without taking another mind’s property.';
  return api.authorityReason?.(s, site) || '';
}
const remainingFraction = job => Math.max(0, 1 - job.progress / job.duration);
const refundFor = job => job.provision + (job.fee + job.capital) * remainingFraction(job);
function removeJob(s, job) { s.descendants.jobs = s.descendants.jobs.filter(p => p !== job); }
function abandon(s, job, api, cause = 'abandoned') {
  // Paid differentiation already consumed is not a second physical asset.
  const lost = job.provision + job.capital + job.fee * remainingFraction(job);
  s.stats.lost += lost; removeJob(s, job);
  note(s, api, `The descendant commitment at ${siteAt(s, job.siteId).name} is ${cause}. ${lost.toFixed(1)} committed biomass is lost locally; no new mind is recorded.`, 'warning');
}
export function descendantsAction(s, action, p = {}, api = {}) {
  if (!action.startsWith('descendant-')) return null;
  s.descendants ||= createDescendants();
  if (action === 'descendant-cancel' || action === 'descendant-abandon') {
    const job = find(s.descendants.jobs, p.id); if (!job) return bad('This descendant commitment is no longer active.');
    if (action === 'descendant-abandon') { abandon(s, job, api); return good(); }
    const reason = cancelReason(s, job, api); if (reason) return bad(reason);
    const refund = refundFor(job); siteAt(s, job.siteId).biomass += refund; s.stats.recovered += refund;
    s.stats.lost += job.capital * (1 - remainingFraction(job)); removeJob(s, job);
    note(s, api, `Separation at ${siteAt(s, job.siteId).name} stops. ${refund.toFixed(1)} unspent biomass returns to that same body; no daughter or finished cortex is created.`); return good();
  }
  if (action !== 'descendant-create') return bad('Unknown descendant instruction.');
  const site = siteAt(s, p.siteId || s.selectedSite), reason = createReason(s, site, api); if (reason) return bad(reason);
  const capital = nextCortexCost(site), job = {
    id: `descendant-${++s.descendants.serial}`, siteId: site.id, parentId: 'player',
    inheritance: { ...s.late.inheritance }, cost: DESCENDANT_FEE + DESCENDANT_PROVISION + capital,
    fee: DESCENDANT_FEE, capital, provision: DESCENDANT_PROVISION, duration: DESCENDANT_DURATION,
    energy: ENERGY, attention: ATTENTION, progress: 0, startedAt: s.elapsed,
    anatomy: anatomy(site), infrastructureCapital: site.infrastructureCost,
  };
  site.biomass -= job.cost; s.stats.spent += job.cost; s.descendants.jobs.push(job);
  note(s, api, `${site.name} begins a separate life. ${job.cost} local biomass funds differentiation, a new nerve chamber, and ${job.provision} of her own starting reserve. The existing body remains here.`, 'story');
  return good();
}

function requirementsAt(s, record, daughter, site, forecast) {
  const r = forecast?.siteRates?.[site?.id];
  const imports = (r?.importRate || 0) + (forecast?.treatyTransfers || []).filter(t => t.to === site?.id).reduce((n, t) => n + t.amount, 0) + (forecast?.controlledIncome?.[site?.id] || 0) + (forecast?.homeId === site?.id ? forecast.pactIncome || 0 : 0);
  const viability = operationalIndependence(s, site, forecast), net = viability.operatingSurplus;
  const owns = active(daughter) && site?.owned && daughter.holdings.includes(site.id) && daughterAt(s, site)?.id === daughter.id;
  const req = (id, label, value, required, unit = '') => ({ id, label, value, required, unit, met: value + EPS >= required });
  const requirements = [
    req('authority', 'Her own surviving territory and heart', owns && heart(site) ? 1 : 0, 1),
    req('independence', 'Recognized independent decision rights', daughter?.status === 'independent' ? 1 : 0, 1),
    req('health', 'Healthy living anatomy', site?.health || 0, .9, 'fraction'),
    req('cognition', 'Her own local cognition', cognition(s,site), 1),
    req('nursery', 'Her own local nursery', nursery(s, site) ? 1 : 0, 1),
    req('reserve', 'Her opening local reserve', Math.min(site?.biomass || 0, r?.openingBiomass ?? site?.biomass ?? 0), 120, 'biomass'),
    req('maintenance', 'Maintenance, fuel, and obligations supplied', r && r.maintenanceDeficit <= EPS && r.fuelFactor >= 1 - EPS && r.service >= 1 - EPS ? 1 : 0, 1),
    req('yield', 'Earned operating surplus after essential costs', net, .25, 'biomass/s'),
  ];
  return { requirements, rates: { ...viability, biomassRate: net, imports, gather: r?.gather || 0, energySupply: r?.supply || 0, energyDemand: r?.demand || 0 } };
}
function proofView(s, record, forecast) {
  const daughter = mindAt(s, record.daughterId), sites = active(daughter) ? daughter.holdings.map(id => siteAt(s, id)).filter(Boolean) : [];
  const previous = sites.find(site => site.id === record.proof.siteId);
  const candidates = [...(previous ? [previous] : []), ...sites.filter(site => site !== previous)];
  const states = candidates.map(site => ({ site, ...requirementsAt(s, record, daughter, site, forecast) }));
  const selected = states.find(status => status.requirements.every(q => q.met)) || states[0] || { site: null, ...requirementsAt(s, record, daughter, null, forecast) };
  const proof = selected.site?.id === record.proof.siteId ? record.proof : emptyProof(selected.site?.id || null);
  const failed = selected.requirements.find(q => !q.met), qualified = !failed && proof.progress >= DESCENDANT_PROOF_DURATION && proof.produced + EPS >= DESCENDANT_PROOF_PRODUCTION;
  const reason = failed ? `${failed.label} is required.` : proof.progress < DESCENDANT_PROOF_DURATION ? `Observe her own body for ${Math.ceil(DESCENDANT_PROOF_DURATION - proof.progress)} more uninterrupted seconds.` : proof.produced < DESCENDANT_PROOF_PRODUCTION ? `Produce ${Math.ceil(DESCENDANT_PROOF_PRODUCTION - proof.produced)} more earned operating surplus; gifts do not count.` : '';
  return { siteId: selected.site?.id || null, siteName: selected.site?.name || 'No surviving body', progress: proof.progress, duration: DESCENDANT_PROOF_DURATION, produced: proof.produced, productionRequired: DESCENDANT_PROOF_PRODUCTION, qualified, qualifiedAt: qualified ? proof.qualifiedAt : null, reason, requirements: selected.requirements, rates: selected.rates };
}
export function resetDescendantProof(s, siteId) {
  for (const record of s.descendants?.records || []) if (record.proof.siteId === siteId || mindAt(s, record.daughterId)?.holdings.includes(siteId) || record.daughterId === siteId) record.proof = emptyProof();
}
export function descendantsQualification(s, forecast) {
  const qualifiedCount = (s.descendants?.records || []).filter(record => proofView(s, record, forecast).qualified).length;
  return { qualified: qualifiedCount >= COMMONWEALTH_DESCENDANTS, qualifiedCount, requiredCount: COMMONWEALTH_DESCENDANTS, reason: qualifiedCount >= COMMONWEALTH_DESCENDANTS ? '' : `Sustain ${COMMONWEALTH_DESCENDANTS} distinct materially founded descendants with their own live metabolism proofs (${qualifiedCount} qualified).` };
}
function completeBirth(s, job, api) {
  const history = inheritedHistory(s);
  const site = siteAt(s, job.siteId);
  site.organs.cortex++; site.organCosts.cortex.push(job.capital); site.biomass += job.provision;
  s.stats.recovered += job.provision; site.importPriority = false; site.reserve = Math.max(240, site.reserve);
  const daughter = newDaughter(s, `daughter-brood-${job.id.slice(11)}`, site);
  daughter.mandate = inheritedMandate(job.inheritance);
  daughter.status = job.inheritance.autonomy === 'free' ? 'independent' : 'entrusted';
  daughter.history = [{ time: s.elapsed, text: `She wakes in her paid body at ${site.name}. Her inheritance names ${job.inheritance.priority}, ${job.inheritance.natives} relations with natives, and ${job.inheritance.autonomy} autonomy. Her reserves and decisions are her own.` }];
  daughter.history.push({ time: s.elapsed, text: history });
  s.campaign.daughters.push(daughter);
  if (daughter.status === 'entrusted') createDaughterCompact(s, daughter, api);
  for (const group of s.forces?.groups || []) if (group.actorId === 'player' && group.location.kind === 'site' && group.location.siteId === site.id) group.actorId = daughter.id;
  for (const occupation of s.forces?.occupations || []) if (occupation.actorId === 'player' && occupation.siteId === site.id) occupation.actorId = daughter.id;
  const allocatedAnatomy = anatomy(site), infrastructureCapital = site.infrastructureCost;
  s.descendants.records.push({ id: job.id, daughterId: daughter.id, parentId: job.parentId, siteId: site.id, startedAt: job.startedAt, bornAt: s.elapsed, ancestry: history, inheritance: { ...job.inheritance }, fee: job.fee, capital: job.capital, provision: job.provision, cost: job.cost, bodyCapital: anatomyCapital(allocatedAnatomy) + infrastructureCapital, infrastructureCapital, allocatedAnatomy, reserveAtBirth: site.biomass, proof: emptyProof() });
  removeJob(s, job);
  note(s, api, `${daughter.name} wakes at ${site.name} as a ${daughter.status === 'independent' ? 'free' : 'self-governing entrusted'} descendant. Her body and ${site.biomass.toFixed(1)} biomass are hers. Independent viability must now be demonstrated through her own operation.`, 'story');
}
export function descendantsTick(s, forecast, dt, api = {}) {
  if (!s.descendants || s.ending || !Number.isFinite(dt) || dt <= 0) return;
  // Only already-born minds receive this executed step. New births below begin
  // their own observation on the next step, after ownership affects the forecast.
  for (const record of s.descendants.records) {
    const status = proofView(s, record, forecast);
    if (status.requirements.some(q => !q.met)) { record.proof = emptyProof(); continue; }
    if (record.proof.siteId !== status.siteId) record.proof = emptyProof(status.siteId);
    const proof = record.proof;
    proof.progress = Math.min(DESCENDANT_PROOF_DURATION, proof.progress + dt);
    proof.produced = Math.min(DESCENDANT_PROOF_PRODUCTION, proof.produced + Math.max(0, status.rates.biomassRate) * dt);
    if (proof.qualifiedAt === null && proof.progress >= DESCENDANT_PROOF_DURATION && proof.produced + EPS >= DESCENDANT_PROOF_PRODUCTION) {
      proof.qualifiedAt = s.elapsed;
      note(s, api, `${mindAt(s, record.daughterId).name} sustains her own body at ${status.siteName}: four uninterrupted minutes and 120 net biomass earned through production or funded service contracts. This proof remains conditional on her living autonomy and metabolism.`, 'story');
    }
  }
  for (const job of [...s.descendants.jobs]) {
    if (descendantsProjectReason(s, job, api)) continue;
    const rate = forecast?.descendantRates?.[job.id]?.rate ?? forecast?.descendantsRates?.[job.id]?.rate ?? 0;
    job.progress = Math.min(job.duration, job.progress + dt * Math.max(0, Math.min(1, rate)));
    if (job.progress + EPS >= job.duration) completeBirth(s, job, api);
  }
}
export function descendantsLostSite(s, site, api = {}) {
  const id = typeof site === 'string' ? site : site?.id;
  for (const job of [...descendantsWork(s)]) if (job.siteId === id) abandon(s, job, api, 'lost with the body');
  resetDescendantProof(s, id);
}
export function descendantsView(s, api = {}, forecast = {}) {
  const site = siteAt(s, s.selectedSite), visible = site?.discovered, capital = nextCortexCost(site), status = descendantsQualification(s, forecast);
  return {
    create: { siteId: site?.id || null, siteName: visible ? site.name : 'Undiscovered ground', fee: DESCENDANT_FEE, provision: DESCENDANT_PROVISION, capital, cost: DESCENDANT_FEE + DESCENDANT_PROVISION + capital, duration: DESCENDANT_DURATION, energy: ENERGY, attention: ATTENTION, inheritance: { ...s.late.inheritance }, description: 'Allocate this existing uninhabited heart-and-nursery body, its reserves, and stationed groups to a new mind. Fund her new nerve chamber and starting reserve here; retain another commanded heart.', disabledReason: createReason(s, site, api) },
    jobs: descendantsWork(s).map(job => ({ ...structuredClone(job), siteName: siteAt(s, job.siteId).name, rate: forecast.descendantRates?.[job.id]?.rate ?? forecast.descendantsRates?.[job.id]?.rate ?? 0, reason: descendantsProjectReason(s, job, api) || forecast.descendantRates?.[job.id]?.reason || forecast.descendantsRates?.[job.id]?.reason || '', cancelReason: cancelReason(s, job, api), cancelDescription: `${refundFor(job).toFixed(1)} unspent biomass returns to its original local reserve. Partly differentiated tissue is lost; no new mind or cortex is created.`, abandonReason: '', abandonDescription: 'Destroy the committed provision and unfinished tissue at this location without any refund or new descendant.' })),
    records: (s.descendants?.records || []).map(record => { const daughter = mindAt(s, record.daughterId); return { ...structuredClone(record), name: daughter?.name || 'Remembered descendant', parentName: s.name, siteName: siteAt(s, record.siteId).name, status: daughter?.status || 'lost', holdings: (daughter?.holdings || []).map(id => ({ id, name: siteAt(s, id).name, biomass: siteAt(s, id).biomass })), proof: proofView(s, record, forecast) }; }),
    ...status, commonwealthQualified: status.qualified,
  };
}

export function restoreDescendants(raw, s, legacy = false, api = {}) {
  if (legacy) return createDescendants();
  const fail = () => { throw new Error('The material descendant memory is malformed.'); };
  const shape = (o, keys) => { if (!o || typeof o !== 'object' || Array.isArray(o) || ![Object.prototype, null].includes(Object.getPrototypeOf(o)) || Object.keys(o).length !== keys.length || keys.some(k => !Object.hasOwn(o, k))) fail(); };
  const num = (x, lo = 0, hi = 1e12) => { if (typeof x !== 'number' || !Number.isFinite(x) || x < lo || x > hi) fail(); return x; };
  const integer = (x, lo = 0, hi = 1e9) => { num(x, lo, hi); if (!Number.isSafeInteger(x)) fail(); return x; };
  const siteId = id => { if (typeof id !== 'string' || !siteAt(s, id)) fail(); return id; };
  const choice = (x, options) => { if (!options.includes(x)) fail(); return x; };
  const inheritance = x => { shape(x, ['priority', 'natives', 'autonomy']); return { priority: choice(x.priority, ['cultivate', 'consume', 'explore']), natives: choice(x.natives, ['partner', 'rule', 'avoid']), autonomy: choice(x.autonomy, ['free', 'bound']) }; };
  const parts = x => {
    if (!x || typeof x !== 'object' || Array.isArray(x) || ![Object.prototype, null].includes(Object.getPrototypeOf(x))) fail();
    const result = {};
    for (const def of ORGANS) if (Object.hasOwn(x, def.id)) { if (!Array.isArray(x[def.id]) || !x[def.id].length || x[def.id].length > 12) fail(); result[def.id] = x[def.id].map(capital => num(capital, 1, 1e6)); }
    if (Object.keys(result).length !== Object.keys(x).length || !(result.heart?.length || result.stellar_heart?.length) || !(result.nursery?.length || result.mobile_nursery?.length || result.void_nursery?.length)) fail();
    return result;
  };
  shape(raw, ['version', 'serial', 'jobs', 'records']); if (![1, 2].includes(raw.version)) fail();
  const result = createDescendants(); result.serial = integer(raw.serial);
  if (!Array.isArray(raw.jobs) || raw.jobs.length > 512 || !Array.isArray(raw.records) || raw.records.length > 512 || raw.jobs.length + s.campaign.daughters.length > 512) fail();
  const ids = new Set(), daughters = new Set(), bodySites = new Set();
  const identity = id => { if (typeof id !== 'string' || !/^descendant-[1-9]\d*$/.test(id) || +id.slice(11) > result.serial || ids.has(id)) fail(); ids.add(id); return id; };
  const funding = saved => {
    const fee = num(saved.fee), provision = num(saved.provision), capital = num(saved.capital, 1, 1e6), cost = num(saved.cost);
    if (fee !== DESCENDANT_FEE || provision !== DESCENDANT_PROVISION || cost !== fee + provision + capital) fail();
    return { fee, provision, capital, cost };
  };
  result.jobs = raw.jobs.map(saved => {
    shape(saved, ['id', 'siteId', 'parentId', 'inheritance', 'cost', 'fee', 'capital', 'provision', 'duration', 'energy', 'attention', 'progress', 'startedAt', 'anatomy', 'infrastructureCapital']);
    const id = identity(saved.id), sourceId = siteId(saved.siteId), source = siteAt(s, sourceId), allocated = parts(saved.anatomy), infrastructureCapital = num(saved.infrastructureCapital);
    if (bodySites.has(sourceId) || !commanded(s, source) || !source.discovered || source.core || source.owner || source.population || source.industry || source.lineage) fail(); bodySites.add(sourceId);
    const job = { id, siteId: sourceId, parentId: choice(saved.parentId, ['player']), inheritance: inheritance(saved.inheritance), ...funding(saved), duration: num(saved.duration), energy: num(saved.energy), attention: integer(saved.attention), progress: num(saved.progress, 0, DESCENDANT_DURATION), startedAt: num(saved.startedAt, 0, s.elapsed), anatomy: allocated, infrastructureCapital };
    if (job.duration !== DESCENDANT_DURATION || job.energy !== ENERGY || job.attention !== ATTENTION || job.progress >= job.duration || job.progress > s.elapsed - job.startedAt + EPS || job.capital !== Math.ceil(CORTEX.cost * 1.25 ** (allocated.cortex?.length || 0)) || (allocated.cortex?.length || 0) >= 12 || !sameAnatomy(source, allocated) || source.infrastructureCost !== infrastructureCapital) fail();
    if (s.campaign.daughters.some(d => d.id === `daughter-brood-${id.slice(11)}`)) fail();
    return job;
  });
  result.records = raw.records.map(saved => {
    shape(saved, ['id', 'daughterId', 'parentId', 'siteId', 'startedAt', 'bornAt', 'inheritance', 'fee', 'capital', 'provision', 'cost', 'bodyCapital', 'infrastructureCapital', 'allocatedAnatomy', 'reserveAtBirth', 'proof', ...(raw.version >= 2 ? ['ancestry'] : [])]);
    const id = identity(saved.id), daughterId = saved.daughterId, daughter = mindAt(s, daughterId), origin = siteId(saved.siteId);
    if (!daughter || daughters.has(daughterId) || daughterId !== `daughter-brood-${id.slice(11)}` || daughter.siteId !== origin) fail(); daughters.add(daughterId);
    const allocatedAnatomy = parts(saved.allocatedAnatomy), infrastructureCapital = num(saved.infrastructureCapital), bodyCapital = num(saved.bodyCapital, 1), bornAt = num(saved.bornAt, DESCENDANT_DURATION, s.elapsed), startedAt = num(saved.startedAt, 0, bornAt - DESCENDANT_DURATION + EPS);
    const ancestry = raw.version >= 2 ? saved.ancestry : null;
    if (ancestry !== null && (typeof ancestry !== 'string' || !ancestry.trim() || ancestry.length > 1000)) fail();
    const record = { ancestry, id, daughterId, parentId: choice(saved.parentId, ['player']), siteId: origin, startedAt, bornAt, inheritance: inheritance(saved.inheritance), ...funding(saved), bodyCapital, infrastructureCapital, allocatedAnatomy, reserveAtBirth: num(saved.reserveAtBirth, DESCENDANT_PROVISION), proof: null };
    if (!allocatedAnatomy.cortex?.length || record.capital !== Math.ceil(CORTEX.cost * 1.25 ** (allocatedAnatomy.cortex.length - 1)) || allocatedAnatomy.cortex.at(-1) !== record.capital || bodyCapital !== anatomyCapital(allocatedAnatomy) + infrastructureCapital) fail();
    shape(saved.proof, ['siteId', 'progress', 'produced', 'qualifiedAt']);
    const proofSite = saved.proof.siteId === null ? null : siteId(saved.proof.siteId), progress = num(saved.proof.progress, 0, Math.min(DESCENDANT_PROOF_DURATION, s.elapsed - bornAt)), produced = num(saved.proof.produced, 0, DESCENDANT_PROOF_PRODUCTION), qualifiedAt = saved.proof.qualifiedAt === null ? null : num(saved.proof.qualifiedAt, bornAt + DESCENDANT_PROOF_DURATION, s.elapsed);
    if (proofSite === null && (progress || produced || qualifiedAt !== null) || progress === 0 && produced !== 0 || progress > 0 && (!daughter.holdings.includes(proofSite) || !active(daughter) || daughterAt(s, proofSite)?.id !== daughterId) || qualifiedAt !== null && (progress !== DESCENDANT_PROOF_DURATION || produced + EPS < DESCENDANT_PROOF_PRODUCTION) || qualifiedAt === null && progress === DESCENDANT_PROOF_DURATION && produced + EPS >= DESCENDANT_PROOF_PRODUCTION) fail();
    record.proof = { siteId: proofSite, progress, produced, qualifiedAt }; return record;
  });
  // The reserved namespace is bidirectional: deleting the lineage record cannot
  // disguise a founded child as a legacy delegated mind, or grant a free proof.
  if (s.campaign.daughters.some(d => /^daughter-brood-[1-9]\d*$/.test(d.id) && !daughters.has(d.id))) fail();
  if ((result.jobs.length || result.records.length) && (s.campaign.act < 5 || !s.discoveries.includes('seedcraft') || !s.discoveries.includes('independent_broods'))) fail();
  return result;
}
