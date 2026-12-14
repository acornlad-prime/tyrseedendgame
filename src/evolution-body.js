import {distributedBodyOperatingCount} from './distributed-body.js';
/** Embodied adaptations occupy the existing sensory anatomy. Every change is
 * locally paid work; central allocation owns all ongoing energy and progress. */
import { daughterAt, canTransit, territorialAccess, landUseReason } from './governance.js';

const at = (s, id) => (s.sites || []).find(x => x.id === (typeof id === 'string' ? id : id?.id));
const count = (site, ids) => ids.reduce((n, id) => n + (id === 'core' ? Number(!!site?.core) : site?.organs?.[id] || 0), 0);
const visible = site => !!(site?.owned || site?.discovered);
const commanded = (s, site) => !!site?.owned && site.owner !== 'sibling' && !daughterAt(s, site);
const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, Number.isFinite(x) ? x : lo));
const wet = site => ['marsh', 'reservoir', 'coast', 'floodplain', 'archipelago', 'saltfront', 'pelagos'].includes(site?.id);
const heart = site => count(site, ['core', 'heart', 'stellar_heart']) > 0;
const need = (ids, amount, label) => ({ ids, amount, label });
const neutral = () => ({ supply: 0, maintenance: 0, regeneration: 0, defense: 0, transport: 0, gatherMultiplier: 1, projectMultiplier: 1, relocationMultiplier: 1 });
const ok = (message = '') => ({ ok: true, message });
const no = message => ({ ok: false, message });
const bodies = s => s.evolutionBody?.bodies || [];
const jobs = s => s.evolutionBody?.jobs || [];
const installed = (s, site) => bodies(s).find(b => b.siteId === site.id && b.status === 'installed');
const note = (s, api, text) => api.note?.(s, text, 'story');

export const EVOLUTION_BODY_PATHS = Object.freeze([
  { id: 'estuary-skin', name: 'A skin that tastes the watershed', cost: 92, duration: 75, energy: 2, modeCost: 18, modeDuration: 20, discovery: 'rooting', habitat: 'wet', initial: 'open',
    needs: [need(['senses'], 1, 'One installed sense cluster'), need(['feeder', 'reef'], 2, 'Two installed feeders or reefs')],
    description: 'Turn existing feeding membranes into a permeable chemical sense. Living wet ground becomes part of your skin; closed pores preserve armor at the cost of exchange.',
    modes: [
      { id: 'open', name: 'Open the pores', effects: { supply: 2, maintenance: 1.6, regeneration: .55, gatherMultiplier: .65, defense: -3, relocationMultiplier: .55 }, description: '+2 energy and +0.55 ground renewal/s. Costs 1.6 energy/s; gathering is 35% slower, relocation 45% slower, and defense falls by 3. Renewal still obeys feeding policy and ground limits.' },
      { id: 'sealed', name: 'Close the pores', effects: { maintenance: .8, defense: 3, gatherMultiplier: .6, projectMultiplier: .85, relocationMultiplier: .75 }, description: '+3 defense, with no exchange energy or extra renewal. Costs 0.8 energy/s; gathering is 40% slower, construction 15% slower and relocation 25% slower. The taste of the watershed goes quiet.' },
    ] },
  { id: 'resonant-bone', name: 'A skeleton that hears pressure', cost: 112, duration: 90, energy: 2.5, modeCost: 20, modeDuration: 24, discovery: 'defense', initial: 'listening',
    needs: [need(['senses'], 1, 'One installed sense cluster'), need(['shell', 'bulwark'], 2, 'Two installed armored organs'), need(['cortex', 'deepcortex'], 1, 'One installed nerve chamber')],
    description: 'Bind sense tissue into existing mineral plates. Impacts and damaged load-bearing tissue become distinct sensations; fine surface contact is muffled until you vent the plates.',
    modes: [
      { id: 'listening', name: 'Keep the plates interlocked', effects: { defense: 10, maintenance: 2, gatherMultiplier: .7, projectMultiplier: .8, relocationMultiplier: .5 }, description: '+10 defense. Costs 2 energy/s; gathering is 30% slower, construction 20% slower and relocation 50% slower. The body hears pressure but loses delicate surface contact.' },
      { id: 'vented', name: 'Vent the mineral plates', effects: { supply: 3, defense: 2, maintenance: 1.2, gatherMultiplier: .9, projectMultiplier: 1.15, relocationMultiplier: .75 }, description: '+3 recovered energy, +2 defense and 15% faster construction. Costs 1.2 energy/s; gathering is 10% slower and relocation 25% slower. Opening the plates gives up eight of their defense.' },
    ] },
  { id: 'nerve-braid', name: 'A thought held between hearts', cost: 140, duration: 105, energy: 3, modeCost: 22, modeDuration: 25, discovery: 'rooting', initial: 'shared',
    needs: [need(['senses'], 2, 'Two installed sense clusters'), need(['cortex', 'deepcortex'], 1, 'One installed nerve chamber'), need(['conduit', 'relay', 'worldroot'], 1, 'One installed route organ'), need(['core', 'heart', 'stellar_heart'], 1, 'One actual living heart')],
    description: 'Bind this body’s sensory rhythm to one real neighboring heart along an authorized, two-way route. You feel the route’s pulse, never the other mind’s thoughts or private reserves. Losing that route interrupts the shared form.',
    modes: [
      { id: 'shared', name: 'Keep the braid open', effects: { transport: 5, maintenance: 2.4, projectMultiplier: 1.25, gatherMultiplier: .75, defense: -3, relocationMultiplier: .85 }, description: '+5 shared freight capacity and 25% faster local construction. Costs 2.4 energy/s; gathering is 25% slower, relocation 15% slower and defense falls by 3. The named neighboring heart and its transit consent must remain.' },
      { id: 'folded', name: 'Fold attention back here', effects: { maintenance: 1.1, projectMultiplier: 1.1, defense: 1, gatherMultiplier: .9 }, description: '+1 defense and 10% faster construction, with no added freight. Costs 1.1 energy/s and 10% gathering. Can work while the neighboring route is broken; remote sensation falls silent.' },
    ] },
].map(d => Object.freeze(d)));
const definition = id => EVOLUTION_BODY_PATHS.find(d => d.id === id);
const modeOf = (d, id) => d?.modes.find(m => m.id === id);
export const createEvolutionBody = () => ({ version: 1, serial: 0, bodies: [], jobs: [] });
export const evolutionBodyWork = s => jobs(s).filter(j => j.status === 'building');

function authority(s, site, api = {}) {
  if (!commanded(s, site) || !visible(site) || site.ruined || site.health <= 0) return 'Choose a surviving living body under your command. Another mind’s body and reserves remain theirs.';
  return api.authorityReason?.(s, site) || (site.owner && !territorialAccess(s, site) && site.administration !== 'rule' ? 'Restore the local institution’s agreed access first.' : '');
}
function permission(s, site) {
  if (!site?.owner) return null;
  return (s.governance?.agreements || []).find(a => a.kind === 'land-permission' && a.status === 'active' && a.participants.includes(site.owner) && a.siteIds.includes(site.id) && a.rights.purpose === 'infrastructure') || null;
}
function consentReason(s, row, site) {
  if ((site.owner || null) !== row.ownerId) return 'The local authority changed. Bind its current infrastructure permission before continuing.';
  if (!row.ownerId) return '';
  const a = (s.governance?.agreements || []).find(a => a.id === row.permissionId);
  return a?.kind === 'land-permission' && ['active', 'completed'].includes(a.status) && a.participants.includes(row.ownerId) && a.siteIds.includes(site.id) && a.rights.purpose === 'infrastructure' && territorialAccess(s, site) ? '' : 'The named infrastructure permission or access was withdrawn. Renew consent before continuing.';
}
function routeReason(s, site, peerId) {
  const peer = at(s, peerId);
  if (!peer || !visible(peer) || !peer.owned || peer.ruined || peer.health < .5 || !heart(peer) || !distributedBodyOperatingCount(s,peer,'senses')) return 'The bound neighboring body needs a living heart, a sense cluster and at least half its health.';
  if (!(site.neighbors || []).includes(peer.id) || !(peer.neighbors || []).includes(site.id)) return 'The bound heart needs an actual two-way neighboring route.';
  if (!canTransit(s, site) || !canTransit(s, peer) || peer.owner === 'sibling' || peer.owner && !daughterAt(s, peer) && !territorialAccess(s, peer) && peer.administration !== 'rule') return 'The bound route needs continuing transit and local access consent.';
  if ((s.regionalDevelopment?.regions?.[site.id]?.infrastructure ?? 1) < .25 || (s.regionalDevelopment?.regions?.[peer.id]?.infrastructure ?? 1) < .25) return 'Repair the bound route’s infrastructure before sharing its pulse.';
  return '';
}
function physicalReason(s, d, site, mode, peerId) {
  if (site.health < .5) return 'Restore this body to at least half health before its adapted senses can work.';
  for (const n of d.needs) if (n.ids.reduce((n,id)=>n+(id==='core'?(site.core?1:0):distributedBodyOperatingCount(s,site,id)),0) < n.amount) return `${n.label} must remain installed here. Cargo and unfinished growth do not count.`;
  if (d.habitat === 'wet' && !wet(site)) return 'The chemical skin needs an actual wetland, waterworks, coast or ocean habitat.';
  if (d.id === 'nerve-braid' && mode === 'shared') return routeReason(s, site, peerId);
  return '';
}
function dependencies(s, site) {
  const ids = new Set();
  for (const a of s.governance?.agreements || []) if (['active', 'breached'].includes(a.status) && a.siteIds.includes(site.id)) ids.add(`agreement:${a.id}`);
  for (const p of s.settlements?.programs || []) if (p.siteId === site.id && ['building', 'active', 'breached'].includes(p.status)) ids.add(`settlement:${p.id}`);
  for (const p of s.regionalDevelopment?.projects || []) if (['active', 'building', 'suspended'].includes(p.status) && p.path?.includes(site.id)) ids.add(`service:${p.id}`);
  for (const v of s.fleet?.vessels || []) if (v.body?.built && !v.body.voyage && v.body.location === site.id) ids.add(`vessel:${v.id}`);
  return [...ids];
}
export function evolutionBodyQuote(s, id, siteOrId, kind = 'install') {
  const site = at(s, siteOrId), d = definition(id); if (!site || !d || !['install', 'mode', 'remove'].includes(kind)) return null;
  const population = Math.max(0, site.population || 0), dependencyIds = dependencies(s, site);
  const baseCost = kind === 'mode' ? d.modeCost : kind === 'remove' ? Math.ceil(d.cost * .35) : d.cost;
  const protectionCost = (population ? Math.ceil(Math.sqrt(population / 10000) * 6) : 0) + dependencyIds.length * 8;
  return { baseCost, protectionCost, cost: baseCost + protectionCost, population, dependencyIds,
    duration: (kind === 'mode' ? d.modeDuration : kind === 'remove' ? Math.ceil(d.duration * .5) : d.duration) + Math.min(90, Math.ceil(population / 30000)) + dependencyIds.length * 5,
    energy: (kind === 'mode' ? 1 : d.energy) + (population ? 1 : 0), attention: 1 };
}
export function evolutionBodyBusy(s, siteId) { return evolutionBodyWork(s).some(j => j.siteId === siteId); }
function otherWork(s, site) {
  return (s.lifeBody?.jobs || []).some(j => j.siteId === site.id && j.status === 'building') || (s.projects || []).some(j => j.siteId === site.id && ['delegate', 'reabsorb', 'molt'].includes(j.kind)) ||
    (s.regionalMobility?.jobs || []).some(j => [j.sourceId, j.targetId].includes(site.id)) || (s.strategicOperations?.jobs || []).some(j => [j.sourceId, j.targetId].includes(site.id)) || (s.descendants?.jobs || []).some(j => j.siteId === site.id);
}
function startReason(s, d, site, kind, mode, peerId, api = {}) {
  if (s.ending || s.event || s.lifeStory?.pending) return 'Resolve the current moment before changing this body.';
  let reason = authority(s, site, api); if (reason) return reason;
  if (evolutionBodyBusy(s, site.id) || otherWork(s, site)) return 'Finish or cancel this body’s existing reshaping or relocation first.';
  if (jobs(s).length >= 5000) return 'This body’s adaptation record is full; existing anatomy still works.';
  const old = installed(s, site);
  if (kind !== 'install' && (!old || old.adaptationId !== d.id)) return 'Choose this body’s installed adaptation.';
  if (kind === 'install' && old?.adaptationId === d.id && old.peerId === peerId) return 'This sensory adaptation is already installed here. Change its stance instead.';
  if (kind === 'mode' && old.mode === mode) return 'This body already holds that stance.';
  if (kind !== 'remove') {
    if (!(s.discoveries || []).includes(d.discovery)) return `Discover ${d.discovery} before making this adaptation.`;
    reason = physicalReason(s, d, site, mode, peerId); if (reason) return reason;
  }
  reason = landUseReason(s, site, 'infrastructure'); if (reason) return reason;
  const q = evolutionBodyQuote(s, d.id, site, kind);
  return api.projectReason?.(s, q.cost, site, 1) || (site.biomass < q.cost ? `Keep ${q.cost} local biomass here: ${q.baseCost} for reshaping and ${q.protectionCost} to protect residents and ongoing services.` : '') ||
    (!api.allowAttentionOverextension?.(s) && api.attention && api.usedAttention && api.usedAttention(s) + 1 > api.attention(s) ? 'Free one attention for this paid change.' : '');
}
export function evolutionBodyWorkReason(s, job, api = {}) {
  const site = at(s, job.siteId), d = definition(job.adaptationId);
  if (!site || !d) return 'This work has no real supporting anatomy.';
  const previous = installed(s, site);
  if ((previous?.id || null) !== job.previousId || previous && previous.lastJobId !== job.priorJobId) return 'The original sensory body changed; this work cannot replace another commitment.';
  return authority(s, site, api) || consentReason(s, job, site) || (job.kind === 'remove' ? '' : physicalReason(s, d, site, job.mode, job.peerId));
}
function bodyReason(s, row) {
  const site = at(s, row.siteId), d = definition(row.adaptationId);
  return authority(s, site) || consentReason(s, row, site) || physicalReason(s, d, site, row.mode, row.peerId) || (evolutionBodyBusy(s, site.id) ? 'The sensory tissue is being reshaped.' : '');
}
/** Add this once to the existing local forecast. Lost/uncommanded bodies grant
 * nothing. Dormant tissue retains ALL costs, preventing cancel-to-hide drawbacks. */
export function evolutionBodyEffects(s, siteOrId) {
  const site = at(s, siteOrId), result = neutral(); if (!commanded(s, site) || site.ruined || site.health <= 0) return result;
  const row = installed(s, site);
  if (row) {
    const effects = modeOf(definition(row.adaptationId), row.mode).effects, dormant = !!bodyReason(s, row);
    for (const [key, value] of Object.entries(effects)) {
      const kept = !dormant || key === 'maintenance' || (key.endsWith('Multiplier') ? value < 1 : value < 0);
      if (kept) result[key] = value;
    }
  }
  if (evolutionBodyWork(s).some(j => j.siteId === site.id && j.protectionCost > 0)) result.maintenance += 1;
  return result;
}
export function evolutionBodyAction(s, action, p = {}, api = {}) {
  if (!action.startsWith('life-evolve-body-')) return null;
  if (!s.evolutionBody) return no('The embodied adaptation record is unavailable.');
  if (s.ending || s.event || s.lifeStory?.pending) return no('Resolve the current moment before changing this body.');
  if (action === 'life-evolve-body-cancel') {
    const j = jobs(s).find(j => j.id === p.id && j.status === 'building'); if (!j) return no('Choose unfinished paid reshaping.');
    const site = at(s, j.siteId), reason = authority(s, site, api); if (reason) return no(reason);
    j.refund = j.cost * (1 - j.progress / j.duration); site.biomass += j.refund; s.stats.recovered += j.refund; s.stats.lost += j.cost - j.refund;
    j.status = 'cancelled'; j.finishedAt = s.elapsed; j.reason = 'Only unused material returned to the body that paid; the previous adaptation remains.';
    return ok(j.reason);
  }
  if (action === 'life-evolve-body-renew') {
    const row = bodies(s).find(b => b.id === p.id && b.status === 'installed') || jobs(s).find(j => j.id === p.id && j.status === 'building');
    if (!row) return no('Choose an existing paid adaptation or unfinished change.');
    const site = at(s, row.siteId), reason = authority(s, site, api); if (reason) return no(reason);
    const a = permission(s, site); if (!a) return no('Negotiate current infrastructure permission with the local authority first.');
    row.ownerId = site.owner; row.permissionId = a.id;
    for (const j of evolutionBodyWork(s).filter(j => j.siteId === site.id)) { j.ownerId = site.owner; j.permissionId = a.id; }
    return ok('The local authority’s current named permission now covers this paid anatomy.');
  }
  const kind = ({ 'life-evolve-body-start': 'install', 'life-evolve-body-mode': 'mode', 'life-evolve-body-remove': 'remove' })[action];
  if (!kind) return no('Unknown embodied adaptation instruction.');
  const site = at(s, p.siteId || s.selectedSite), old = site && installed(s, site), d = definition(kind === 'install' ? p.id : old?.adaptationId);
  if (!d || kind !== 'install' && p.id !== old?.id) return no('Choose an available adaptation at this location.');
  const mode = kind === 'install' ? d.initial : kind === 'mode' ? p.mode : old.mode;
  if (!modeOf(d, mode)) return no('Choose an authored stance for this adaptation.');
  const peerId = d.id === 'nerve-braid' ? kind === 'install' ? p.peerId || null : old.peerId : null;
  const reason = startReason(s, d, site, kind, mode, peerId, api); if (reason) return no(reason);
  const q = evolutionBodyQuote(s, d.id, site, kind);
  site.biomass -= q.cost; s.stats.spent += q.cost;
  const j = { id: `evolve-body-${++s.evolutionBody.serial}`, kind, adaptationId: d.id, siteId: site.id, mode, peerId,
    previousId: old?.id || null, priorJobId: old?.lastJobId || null, ...q, ownerId: site.owner || null, permissionId: permission(s, site)?.id || null,
    progress: 0, status: 'building', startedAt: s.elapsed, finishedAt: null, refund: 0, reason: '' };
  s.evolutionBody.jobs.push(j);
  note(s, api, `${d.name} at ${site.name}: ${q.cost} local biomass committed to ${kind === 'mode' ? modeOf(d, mode).name.toLowerCase() : kind === 'remove' ? 'dismantling' : 'reshaping'}. Existing organs and residents remain.`);
  return ok();
}
export function evolutionBodyTick(s, f = {}, dt, api = {}) {
  if (!s.evolutionBody || !Number.isFinite(dt) || dt <= 0 || s.ending) return;
  for (const j of evolutionBodyWork(s)) {
    const site = at(s, j.siteId);
    if (!site?.owned || site.ruined || site.health <= 0) { j.status = 'lost'; j.finishedAt = s.elapsed; j.reason = 'The paying body was lost. Its committed material could not return elsewhere.'; s.stats.lost += j.cost; continue; }
    const blocker = evolutionBodyWorkReason(s, j, api), rate = clamp(f.evolutionBodyRates?.[j.id]?.rate);
    j.reason = blocker || f.evolutionBodyRates?.[j.id]?.reason || (rate <= 0 ? 'Waiting for allocated local energy and attention.' : '');
    if (blocker || rate <= 0) continue;
    j.progress = Math.min(j.duration, j.progress + dt * rate);
    if (j.progress < j.duration) continue;
    const old = bodies(s).find(b => b.id === j.previousId && b.status === 'installed');
    if (j.kind === 'mode' && old) {
      old.mode = j.mode; old.capital += j.cost; old.changedAt = s.elapsed; old.lastJobId = j.id; old.ownerId = j.ownerId; old.permissionId = j.permissionId;
    } else {
      if (old) { old.status = j.kind === 'remove' ? 'removed' : 'replaced'; old.retiredAt = s.elapsed; s.stats.lost += old.capital; }
      if (j.kind === 'install') s.evolutionBody.bodies.push({ id: j.id, adaptationId: j.adaptationId, siteId: j.siteId, peerId: j.peerId, mode: j.mode,
        capital: j.cost, installedAt: s.elapsed, changedAt: s.elapsed, lastJobId: j.id, status: 'installed', retiredAt: null, ownerId: j.ownerId, permissionId: j.permissionId });
      else s.stats.lost += j.cost; // dismantling is paid work, not a recoverable asset
    }
    j.status = 'completed'; j.finishedAt = s.elapsed; j.reason = '';
    note(s, api, `${definition(j.adaptationId).name} at ${site.name}: ${j.kind === 'remove' ? 'dismantled; its paid history remains' : modeOf(definition(j.adaptationId), j.mode).name.toLowerCase()}.`);
  }
  for (const b of bodies(s).filter(b => b.status === 'installed')) {
    const site = at(s, b.siteId); if (!site?.owned || site.ruined || site.health <= 0) { b.status = 'lost'; b.retiredAt = s.elapsed; s.stats.lost += b.capital; }
  }
}

/** An actual situated perspective, not global omniscience or a new resource. */
export function evolutionBodySenses(s, siteOrId = s.selectedSite, f = {}) {
  const site = at(s, siteOrId); if (!visible(site)) return null;
  const b = installed(s, site), d = definition(b?.adaptationId), health = clamp(site.health), rate = f.siteRates?.[site.id], signals = [];
  const result = { siteId: site.id, siteName: site.name, adaptationId: b?.adaptationId || null, mode: b?.mode || null, state: 'ordinary', title: 'A body close to itself', description: '', signals, limits: [] };
  if (!site.owned || site.ruined || health <= 0) return { ...result, state: 'lost', title: 'A place remembered without sensation', description: 'There is no surviving commanded tissue here to feel this place. The paid history is still yours.' };
  if (!commanded(s, site)) return { ...result, state: 'separate', title: 'Someone else’s interior', description: 'This mind governs its own body. You cannot inhabit its senses.' };
  signals.push({ id: 'health', label: 'Living tissue', value: Math.round(health * 100), unit: '%' });
  if (rate && rate.maintenanceFactor < .999) return { ...result, state: 'brownout', title: 'Sensation narrows to hunger', description: `Only ${Math.round(clamp(rate.maintenanceFactor) * 100)}% of local maintenance is supplied. Fine distinctions disappear beneath the effort of staying alive.`, limits: ['Restore local energy before trusting fine sensory detail.'] };
  if (!distributedBodyOperatingCount(s,site,'senses')) return { ...result, state: 'unsensing', title: 'Pressure without a name', description: 'The living tissue feels its own strain and appetite. No installed sense cluster can separate those feelings into the world outside.' };
  if (health < .5) return { ...result, state: 'injured', title: 'Pain occupies the foreground', description: 'Less than half this body is healthy. Its adapted senses cannot distinguish the outside world through the damaged tissue.', limits: ['Repair the actual local body to at least half health.'] };
  if (b) {
    const reason = bodyReason(s, b);
    if (reason) return { ...result, state: 'suspended', title: 'An expected sensation is missing', description: reason, limits: ['The remaining tissue still carries its upkeep and physical drawbacks.'] };
    result.state = b.mode;
    if (d.id === 'estuary-skin') {
      result.title = b.mode === 'open' ? 'The watershed touches your whole skin' : 'The water is outside again';
      result.description = b.mode === 'open' ? site.feedstock > 0 ? 'Dissolved feeding ground arrives as a broad, uneven taste. What you take and what the roots restore remain the same finite ground.' : 'The water carries almost no nourishment. An open skin can distinguish exhaustion; it cannot make a harvest where nothing remains.' : 'Closed pores turn the watershed into distant pressure. The tougher boundary protects you while exchange and fine chemical sensation stop.';
      if (b.mode === 'open') { signals.push({ id: 'feedstock', label: 'Feeding ground tasted here', value: Math.round(site.feedstock || 0), unit: 'biomass' }); if (rate) signals.push({ id: 'regeneration', label: 'Actual ground renewal', value: rate.regen || 0, unit: '/s' }); }
      result.limits.push('This sense reaches only this wet habitat; it reveals no undiscovered places.');
    } else if (d.id === 'resonant-bone') {
      result.title = b.mode === 'listening' ? 'Pressure has a shape' : 'The plates part and the surface returns';
      result.description = b.mode === 'listening' ? health < .85 ? 'The interlocked plates carry a persistent off-center ache. The damaged part of this actual body interrupts every returning pressure wave.' : 'Returning pressure travels through the interlocked plates. Weight is precise; delicate surface contact arrives muffled.' : 'Warmth escapes through the opened plates. Surface contact is clearer, but the heavy enclosing defense is gone.';
      signals.push({ id: 'armor', label: 'Installed armored organs carrying pressure', value: count(site, ['shell', 'bulwark']), unit: '' });
      result.limits.push('Pressure does not identify unseen enemies or reveal their intentions.');
    } else {
      const peer = at(s, b.peerId);
      result.title = b.mode === 'shared' ? 'Another beat interrupts your own' : 'One place, one uninterrupted thought';
      result.description = b.mode === 'shared' ? `The living route toward ${peer.name} returns a second rhythm. Local work and freight can follow it while both real endpoints and their permissions survive.` : 'The braid is folded inward. Local thought continues even if the named distant heart or its route is gone.';
      if (b.mode === 'shared') {
        const link = f.logisticsLinks?.find(l => l.ids?.includes(site.id) && l.ids.includes(peer.id));
        signals.push({ id: 'peer', label: 'Bound neighboring heart', value: peer.name, unit: '' });
        if (link) signals.push({ id: 'freight', label: 'Actual shared route load', value: `${Math.round(link.used * 10) / 10} / ${Math.round(link.capacity * 10) / 10}`, unit: 'freight/s' });
      }
      result.limits.push('A route pulse grants no access to another mind’s thoughts, residents or private reserves.');
    }
  } else {
    const armored = count(site, ['shell', 'bulwark']) > 0, rooted = count(site, ['feeder', 'reef']) > 0, mobile = count(site, ['mobile_nursery', 'void_nursery']) > 0;
    result.title = armored ? 'The world arrives through plates' : rooted ? 'The ground reaches you first' : mobile ? 'A folded body attends to passage' : 'A cluster of distinct sensations';
    result.description = `${armored ? 'Existing armor muffles surface contact. ' : ''}${rooted ? 'Installed feeding roots make the nearby ground immediate. ' : ''}${mobile ? 'The installed folded nursery makes readiness to move part of the body. ' : ''}Your installed sense clusters belong to this place; packed organs contribute no sensation.`;
    signals.push({ id: 'senses', label: 'Installed sense clusters', value: count(site, ['senses']), unit: '' });
  }
  if (site.population > 0) signals.push({ id: 'residents', label: 'Actual residents within this place', value: site.population, unit: 'people' });
  return result;
}
export function evolutionBodyHistory(s) {
  return jobs(s).map(j => ({ id: j.id, kind: j.kind, adaptationId: j.adaptationId, name: definition(j.adaptationId).name, siteId: j.siteId, siteName: at(s, j.siteId)?.name,
    status: j.status, time: j.finishedAt ?? j.startedAt, mode: j.mode, peerId: j.peerId, paid: j.cost, refund: j.refund,
    bodyStatus: bodies(s).find(b => b.id === (j.kind === 'install' ? j.id : j.previousId))?.status || null }));
}
export function evolutionBodyView(s, api = {}, f = {}) {
  if (!s.evolutionBody) return null;
  const site = at(s, s.selectedSite), current = site && installed(s, site), sense = evolutionBodySenses(s, site, f);
  const relevant = d => distributedBodyOperatingCount(s,site,'senses') > 0 && (d.habitat === 'wet' ? wet(site) && count(site, ['feeder', 'reef']) > 0 : d.id === 'resonant-bone' ? count(site, ['shell', 'bulwark']) > 0 : count(site, ['cortex', 'deepcortex']) > 0 && count(site, ['conduit', 'relay', 'worldroot']) > 0);
  const peers = site ? (site.neighbors || []).map(id => at(s, id)).filter(p => p && !routeReason(s, site, p.id)).map(p => ({ id: p.id, name: p.name })) : [];
  const options = visible(site) && commanded(s, site) ? EVOLUTION_BODY_PATHS.filter(d => relevant(d) || current?.adaptationId === d.id).map(d => {
    const peerId = d.id === 'nerve-braid' ? current?.adaptationId === d.id ? current.peerId : peers[0]?.id || null : null;
    return { ...d, siteId: site.id, peerId, peers: d.id === 'nerve-braid' ? peers.map(p => ({ ...p, disabledReason: startReason(s, d, site, 'install', d.initial, p.id, api) })) : [], quote: evolutionBodyQuote(s, d.id, site), installed: current?.adaptationId === d.id,
      disabledReason: startReason(s, d, site, 'install', d.initial, peerId, api), replacing: current ? definition(current.adaptationId).name : null,
      needs: d.needs.map(n => ({ ...n, met: n.ids.reduce((sum,id)=>sum+(id==='core'?Number(!!site.core):distributedBodyOperatingCount(s,site,id)),0) >= n.amount, installed: count(site, n.ids) })) };
  }) : [];
  const active = current ? { ...current, name: definition(current.adaptationId).name, reason: bodyReason(s, current),
    renewalNeeded: !!site.owner && !!consentReason(s, current, site), renewalReason: permission(s, site) ? '' : 'Negotiate current infrastructure permission first.',
    modes: definition(current.adaptationId).modes.map(m => ({ ...m, quote: evolutionBodyQuote(s, current.adaptationId, site, 'mode'), disabledReason: startReason(s, definition(current.adaptationId), site, 'mode', m.id, current.peerId, api) })),
    removeQuote: evolutionBodyQuote(s, current.adaptationId, site, 'remove'), removeReason: startReason(s, definition(current.adaptationId), site, 'remove', current.mode, current.peerId, api) } : null;
  return { visible: !!sense && (count(site, ['senses']) > 0 || !!current || jobs(s).some(j => j.siteId === site.id)), siteId: site?.id, siteName: site?.name, sense, options, active,
    effects: evolutionBodyEffects(s, site), jobs: evolutionBodyWork(s).filter(j => visible(at(s, j.siteId))).map(j => ({ ...j, name: definition(j.adaptationId).name, siteName: at(s, j.siteId).name,
      reason: evolutionBodyWorkReason(s, j, api) || f.evolutionBodyRates?.[j.id]?.reason || j.reason, cancelReason: authority(s, at(s, j.siteId), api), refund: j.cost * (1 - j.progress / j.duration),
      renewalNeeded: !!at(s, j.siteId).owner && !!consentReason(s, j, at(s, j.siteId)), renewalReason: permission(s, at(s, j.siteId)) ? '' : 'Negotiate current infrastructure permission first.' })), history: evolutionBodyHistory(s) };
}

/** Native memories retain receipts and validate every state against completed
 * paid work. Schema20 migration grants no adaptation, material or achievement. */
export function restoreEvolutionBody(raw, s, legacy = false) {
  if (legacy) return createEvolutionBody(s);
  const fail = () => { throw new Error('The embodied adaptation memory is malformed.'); };
  const object = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const exact = (x, keys) => object(x) && Object.keys(x).length === keys.length && keys.every(k => Object.hasOwn(x, k));
  const finite = (x, max = 1e12) => typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= max;
  const time = x => finite(x, s.elapsed);
  if (!exact(raw, ['version', 'serial', 'bodies', 'jobs']) || raw.version !== 1 || !Number.isSafeInteger(raw.serial) || raw.serial < 0 || raw.serial > 5000 || !Array.isArray(raw.jobs) || raw.jobs.length > 5000 || !Array.isArray(raw.bodies) || raw.bodies.length > raw.jobs.length) fail();
  const nativeId = id => typeof id === 'string' && /^evolve-body-[1-9]\d*$/.test(id) && Number(id.split('-').at(-1)) <= raw.serial;
  const owner = row => {
    if (row.ownerId === null) return row.permissionId === null;
    if (typeof row.ownerId !== 'string' || !s.campaign?.factions?.[row.ownerId]) return false;
    const a = (s.governance?.agreements || []).find(a => a.id === row.permissionId);
    return a?.kind === 'land-permission' && a.participants.includes(row.ownerId) && a.siteIds.includes(row.siteId) && a.rights.purpose === 'infrastructure';
  };
  const ids = new Set(), byJob = new Map(), byBody = new Map();
  const jobKeys = ['id', 'kind', 'adaptationId', 'siteId', 'mode', 'peerId', 'previousId', 'priorJobId', 'baseCost', 'protectionCost', 'cost', 'population', 'dependencyIds', 'duration', 'energy', 'attention', 'ownerId', 'permissionId', 'progress', 'status', 'startedAt', 'finishedAt', 'refund', 'reason'];
  let lastNumber = 0;
  for (const j of raw.jobs) {
    const d = definition(j?.adaptationId), site = at(s, j?.siteId);
    if (!exact(j, jobKeys) || !nativeId(j.id) || ids.has(j.id) || !d || !site || !modeOf(d, j.mode) || !['install', 'mode', 'remove'].includes(j.kind) || !['building', 'completed', 'cancelled', 'lost'].includes(j.status) || !owner(j)) fail();
    const number = Number(j.id.split('-').at(-1)); if (number <= lastNumber) fail(); lastNumber = number;
    ids.add(j.id); byJob.set(j.id, j);
    if (j.peerId !== null && (!at(s, j.peerId) || j.peerId === j.siteId) || (d.id === 'nerve-braid') !== (j.peerId !== null) || d.habitat === 'wet' && !wet(site) || j.kind === 'install' && j.mode !== d.initial) fail();
    if (j.previousId !== null && !nativeId(j.previousId) || j.priorJobId !== null && !nativeId(j.priorJobId) || (j.previousId === null) !== (j.priorJobId === null) || j.kind !== 'install' && !j.previousId) fail();
    if (!time(j.startedAt) || j.finishedAt !== null && (!time(j.finishedAt) || j.finishedAt < j.startedAt) || (j.status === 'building') !== (j.finishedAt === null) || !finite(j.progress, j.duration) || j.progress > (j.finishedAt ?? s.elapsed) - j.startedAt + 1e-6 || !finite(j.cost) || !finite(j.population) || !finite(j.refund, j.cost) || typeof j.reason !== 'string' || j.reason.length > 1000) fail();
    if (!Array.isArray(j.dependencyIds) || j.dependencyIds.length > 1000 || new Set(j.dependencyIds).size !== j.dependencyIds.length || j.dependencyIds.some(id => typeof id !== 'string' || !/^(agreement|settlement|service|vessel):.{1,150}$/.test(id))) fail();
    const base = j.kind === 'mode' ? d.modeCost : j.kind === 'remove' ? Math.ceil(d.cost * .35) : d.cost;
    const protection = (j.population ? Math.ceil(Math.sqrt(j.population / 10000) * 6) : 0) + j.dependencyIds.length * 8;
    const duration = (j.kind === 'mode' ? d.modeDuration : j.kind === 'remove' ? Math.ceil(d.duration * .5) : d.duration) + Math.min(90, Math.ceil(j.population / 30000)) + j.dependencyIds.length * 5;
    if (j.baseCost !== base || j.protectionCost !== protection || j.cost !== base + protection || j.duration !== duration || j.energy !== (j.kind === 'mode' ? 1 : d.energy) + (j.population ? 1 : 0) || j.attention !== 1) fail();
    if (j.status === 'completed' && j.progress !== j.duration || j.status !== 'completed' && j.progress >= j.duration || j.status !== 'cancelled' && j.refund !== 0 || j.status === 'cancelled' && Math.abs(j.refund - j.cost * (1 - j.progress / j.duration)) > 1e-6) fail();
  }
  if (raw.serial !== lastNumber) fail();
  const bodyKeys = ['id', 'adaptationId', 'siteId', 'peerId', 'mode', 'capital', 'installedAt', 'changedAt', 'lastJobId', 'status', 'retiredAt', 'ownerId', 'permissionId'];
  for (const b of raw.bodies) {
    if (!exact(b, bodyKeys) || !nativeId(b.id) || byBody.has(b.id) || !['installed', 'replaced', 'removed', 'lost'].includes(b.status) || !time(b.installedAt) || !time(b.changedAt) || b.changedAt < b.installedAt || (b.status === 'installed') !== (b.retiredAt === null) || b.retiredAt !== null && (!time(b.retiredAt) || b.retiredAt < b.changedAt) || !owner(b)) fail();
    const j = byJob.get(b.id);
    if (!j || j.kind !== 'install' || j.status !== 'completed' || j.siteId !== b.siteId || j.adaptationId !== b.adaptationId || j.peerId !== b.peerId || j.finishedAt !== b.installedAt) fail();
    let mode = j.mode, capital = j.cost, changed = j.finishedAt, last = j.id;
    for (const k of raw.jobs.filter(k => k.kind === 'mode' && k.previousId === b.id && k.status === 'completed')) {
      if (k.priorJobId !== last || k.startedAt < changed || k.mode === mode || k.adaptationId !== b.adaptationId || k.siteId !== b.siteId || k.peerId !== b.peerId || b.retiredAt !== null && k.finishedAt > b.retiredAt) fail();
      mode = k.mode; capital += k.cost; changed = k.finishedAt; last = k.id;
    }
    if (b.mode !== mode || b.capital !== capital || b.changedAt !== changed || b.lastJobId !== last) fail();
    const retirements = raw.jobs.filter(k => k.previousId === b.id && k.kind !== 'mode' && k.status === 'completed');
    if (retirements.length > 1) fail();
    const retire = retirements[0];
    if (retire ? b.status !== (retire.kind === 'remove' ? 'removed' : 'replaced') || b.retiredAt !== retire.finishedAt || retire.priorJobId !== last : !['installed', 'lost'].includes(b.status)) fail();
    byBody.set(b.id, b);
  }
  for (const j of raw.jobs) {
    if (j.kind === 'install' && j.status === 'completed' && !byBody.has(j.id)) fail();
    if (j.previousId) {
      const b = byBody.get(j.previousId), p = byJob.get(j.priorJobId);
      if (!b || b.siteId !== j.siteId || b.installedAt > j.startedAt || b.retiredAt !== null && j.startedAt > b.retiredAt || !p || p.status !== 'completed' || p.finishedAt > j.startedAt || !(p.id === b.id || p.kind === 'mode' && p.previousId === b.id) || j.kind !== 'install' && (b.adaptationId !== j.adaptationId || b.peerId !== j.peerId)) fail();
      if (j.status === 'building' && (b.status !== 'installed' || b.lastJobId !== j.priorJobId)) fail();
      if (j.kind === 'mode' && j.mode === p.mode || j.kind === 'remove' && j.mode !== p.mode) fail();
    }
  }
  const active = raw.bodies.filter(b => b.status === 'installed');
  if (new Set(active.map(b => b.siteId)).size !== active.length) fail();
  const pending = raw.jobs.filter(j => j.status === 'building');
  if (new Set(pending.map(j => j.siteId)).size !== pending.length) fail();
  for (const j of pending) if ((active.find(b => b.siteId === j.siteId)?.id || null) !== j.previousId) fail();
  // A given sensory lattice cannot fund overlapping work, even if both receipts
  // independently look valid. Equality allows a completed change then a new one.
  for (const siteId of new Set(raw.jobs.map(j => j.siteId))) {
    let finish = -1;
    for (const j of raw.jobs.filter(j => j.siteId === siteId)) { if (j.startedAt < finish) fail(); finish = j.finishedAt ?? Infinity; }
  }
  return structuredClone(raw);
}
