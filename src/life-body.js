import {distributedBodyOperatingCount} from './distributed-body.js';
/** Living anatomy: paid arrangements of existing tissue, never a second organ
 * inventory, material bank, ownership layer or source of free continuity. */
import { ORGANS as BASE_ORGANS, SITES as BASIN } from './content.js';
import { LATE_ORGANS } from './late-content.js';
import { WORLD_SITES, STAR_SYSTEMS, BLOCS } from './world-content.js';
import { anatomyView } from './anatomy.js';
import { daughterAt, canTransit, territorialAccess, landUseReason } from './governance.js';

const ORGANS = [...BASE_ORGANS, ...LATE_ORGANS];
const GEOGRAPHY = [...BASIN, ...WORLD_SITES, ...STAR_SYSTEMS];
const organ = id => ORGANS.find(o => o.id === id);
const at = (s, id) => (s.sites || []).find(x => x.id === (typeof id === 'string' ? id : id?.id));
const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
const count = (site, ids) => ids.reduce((n, id) => n + (id === 'core' ? Number(!!site?.core) : site?.organs?.[id] || 0), 0);
const totalOrgans = site => Object.values(site?.organs || {}).reduce((n, x) => n + x, 0);
const visible = site => !!(site?.owned || site?.discovered);
const commanded = (s, site) => !!site?.owned && site.owner !== 'sibling' && !daughterAt(s, site);
const good = (message = '') => ({ ok: true, message });
const bad = message => ({ ok: false, message });
const note = (s, api, message, tone = 'story') => api.note?.(s, message, tone);
const baseEffects = () => ({ supply: 0, maintenance: 0, gatherMultiplier: 1, regeneration: 0, defense: 0, transport: 0, projectMultiplier: 1, relocationMultiplier: 1 });
const need = (ids, amount, label) => ({ ids, amount, label });

export const BODY_TENDENCIES = Object.freeze([
  { id: 'collector', name: 'Rooted collector', description: 'A wide collecting surface and patient roots. Abundant local power and renewal; difficult withdrawal and exposed soft tissue.', organs: ['feeder', 'collector', 'solar', 'reef', 'extractor', 'refinery'] },
  { id: 'symbiont', name: 'Distributed symbiont', description: 'Useful connections and inhabited organs. Shared infrastructure sustains the body; relationships and remote dependencies remain real.', organs: ['conduit', 'cortex', 'relay', 'canopy_organ', 'worldroot', 'carrier_gate'] },
  { id: 'stronghold', name: 'Armored stronghold', description: 'Protected hearts and compact defensive tissue. Holds threatened ground; heavy support and reduced productive flexibility.', organs: ['shell', 'bulwark', 'heart', 'stellar_heart'] },
  { id: 'brood', name: 'Migratory brood', description: 'Nurseries arranged around passage and replacement. Grows bodies and relocates quickly; high operating needs and thinner defenses.', organs: ['nursery', 'mobile_nursery', 'void_nursery', 'ark'] },
]);

export const BODY_SPECIALIZATIONS = Object.freeze([
  { id: 'sun-fan', tendency: 'collector', name: 'The opened fan', cost: 64, duration: 55, energy: 2, requires: [],
    needs: [need(['collector', 'solar'], 2, 'Two installed collecting crowns'), need(['feeder', 'reef', 'extractor', 'refinery'], 1, 'An installed feeding organ')],
    effects: { supply: 4, maintenance: 1, gatherMultiplier: 1.15, defense: -1, relocationMultiplier: .7 },
    description: 'Interleave existing crowns and feeding tissue: +4 energy, 15% more harvest capacity. Costs 1 energy/s, 1 defense and 30% relocation speed.',
    maneuver: { name: 'Spread the daylight membranes', cost: 18, duration: 75, effects: { supply: 6, defense: -3 }, description: 'For 75s, gain 6 more energy and lose 3 defense. Opens a power-hungry construction or service window.' } },
  { id: 'deep-roots', tendency: 'collector', name: 'The patient rhizome', cost: 90, duration: 75, energy: 2, requires: ['rooting'],
    needs: [need(['feeder', 'reef'], 2, 'Two installed feeders or cultivation reefs'), need(['conduit', 'worldroot'], 1, 'An installed conduit or worldroot')],
    effects: { maintenance: 1.2, regeneration: .35, gatherMultiplier: .85, relocationMultiplier: .6 },
    description: 'Restore 0.35 local feedstock/s from a cultivated root ecology; harvest 15% more slowly. Costs 1.2 energy/s and 40% relocation speed.',
    maneuver: { name: 'Let the outer roots lie fallow', cost: 24, duration: 100, effects: { regeneration: .9, gatherMultiplier: .2 }, description: 'For 100s, restore 0.9 extra feedstock/s while gathering falls to one fifth. Rebuild exhausted feeding ground before resuming appetite.' } },
  { id: 'exchange-mesh', tendency: 'symbiont', name: 'The reciprocal mesh', cost: 100, duration: 85, energy: 2, requires: ['rooting'], peer: true,
    needs: [need(['conduit', 'relay', 'worldroot'], 1, 'An installed transport connection'), need(['cortex', 'deepcortex'], 1, 'An installed nerve chamber')],
    effects: { transport: 3, maintenance: 1.4, gatherMultiplier: .85 },
    description: '+3 shared freight capacity while a real neighboring, transit-authorized heart remains. Costs 1.4 energy/s and 15% local harvest capacity.',
    maneuver: { name: 'Give the arteries priority', cost: 24, duration: 90, effects: { transport: 6, gatherMultiplier: .25, projectMultiplier: .65 }, description: 'For 90s, add 6 shared freight capacity. Local gathering falls to one quarter and growth slows 35%; reserves and relocation use the same physical routes.' } },
  { id: 'living-sanctuary', tendency: 'symbiont', name: 'The inhabited chamber', cost: 130, duration: 100, energy: 2, requires: ['symbiosis'], residents: true,
    needs: [need(['canopy_organ', 'nursery', 'mobile_nursery'], 1, 'An installed canopy or nursery'), need(['core', 'heart', 'stellar_heart'], 1, 'An installed living heart')],
    effects: { supply: 4, maintenance: 1.5, regeneration: .2, projectMultiplier: .85 },
    description: 'Recover 4 energy through arranged heat-exchange membranes and 0.2 feedstock/s around actual residents. Costs 1.5 energy/s and 15% construction speed; civic rights remain theirs.',
    maneuver: { name: 'Put inhabited chambers first', cost: 35, duration: 100, effects: { supply: 5, projectMultiplier: .35, gatherMultiplier: .5 }, description: 'For 100s, another 5 energy supports existing local life-support obligations. New growth falls to 35% and gathering halves; no residents are silently moved.' } },
  { id: 'fortress-ring', tendency: 'stronghold', name: 'The enclosing citadel', cost: 90, duration: 80, energy: 2, requires: ['defense'],
    needs: [need(['shell', 'bulwark'], 2, 'Two installed armored organs'), need(['core', 'heart', 'stellar_heart'], 1, 'An installed living heart')],
    effects: { defense: 8, maintenance: 1.8, gatherMultiplier: .8, relocationMultiplier: .65 },
    description: '+8 local defense from interlocked existing armor. Costs 1.8 energy/s, 20% gathering and 35% relocation speed.',
    maneuver: { name: 'Seal the outer gates', cost: 30, duration: 90, effects: { defense: 12, gatherMultiplier: 0, projectMultiplier: .5 }, description: 'For 90s, gain 12 defense, stop harvesting and halve construction. Hold the threatened heart while reserves and incoming supply sustain it.' } },
  { id: 'reserve-vault', tendency: 'stronghold', name: 'The remembered vault', cost: 115, duration: 90, energy: 2, requires: ['rooting', 'defense'],
    needs: [need(['shell', 'bulwark'], 1, 'An installed armored organ'), need(['heart', 'stellar_heart'], 1, 'An actual reserve heart'), need(['cortex', 'deepcortex'], 1, 'An installed nerve chamber')],
    effects: { defense: 4, maintenance: .8, supply: 2, projectMultiplier: .8 },
    description: '+4 defense and +2 recovered energy around an existing reserve heart. Costs 0.8 energy/s and 20% construction speed. Continuity still requires that actual heart.',
    maneuver: { name: 'Mend the inner chambers', cost: 40, duration: 75, repair: .15, effects: { maintenance: 2, projectMultiplier: .5 }, description: 'Repair 15% of actual local tissue now; for 75s, repair support costs 2 energy/s and halves growth. Cannot repair a destroyed or unmaintained body.' } },
  { id: 'brood-foundry', tendency: 'brood', name: 'The quickening chambers', cost: 105, duration: 85, energy: 2, requires: ['rooting'],
    needs: [need(['nursery', 'void_nursery', 'mobile_nursery'], 1, 'An installed brood nursery'), need(['collector', 'solar'], 2, 'Two installed collecting crowns')],
    effects: { projectMultiplier: 1.35, maintenance: 2, gatherMultiplier: .85, defense: -2 },
    description: '35% faster organ and creature construction through existing nursery channels. Costs 2 energy/s, 15% gathering and 2 local defense.',
    maneuver: { name: 'Quickening pulse', cost: 28, duration: 80, effects: { projectMultiplier: 1.5, supply: -3, gatherMultiplier: .5 }, description: 'For 80s, construction is another 50% faster while supply drops 3 energy and gathering halves. All new organs and bodies retain their ordinary paid capital.' } },
  { id: 'folded-caravan', tendency: 'brood', name: 'The folded caravan', cost: 150, duration: 95, energy: 2, requires: ['mobility'],
    needs: [need(['mobile_nursery'], 1, 'An installed folded brood nursery'), need(['conduit', 'carrier_gate', 'worldroot'], 1, 'An installed transport support')],
    effects: { relocationMultiplier: 1.6, transport: 2, maintenance: 2, defense: -2, projectMultiplier: .85 },
    description: '60% faster paid regional packing and installation, +2 freight capacity. Costs 2 energy/s, 2 defense and 15% construction speed. Passage still uses its shared route.',
    maneuver: { name: 'Prepare a departure season', cost: 35, duration: 120, effects: { relocationMultiplier: 1.75, transport: 3, defense: -4, projectMultiplier: .5 }, description: 'For 120s, packing and installation accelerate another 75% and freight gains 3 capacity; defenses lose 4 and ordinary growth halves.' } },
].map(d => Object.freeze(d)));
const definition = id => BODY_SPECIALIZATIONS.find(d => d.id === id);
const layouts = s => s.lifeBody?.layouts || [];
const jobs = s => s.lifeBody?.jobs || [];
const heart = site => count(site, ['core', 'heart', 'stellar_heart']) > 0;
const snapshot = site => ({ owned: !!site.owned, health: clamp(site.health ?? 1), organs: totalOrgans(site) });
const controller = (s, site) => daughterAt(s, site)?.name || (site.owner === 'sibling' ? s.sibling?.name || 'Bracken' : site.owned ? 'Your commanded anatomy' : BLOCS.find(b => b.id === site.owner)?.name || 'Unrooted ground');
function residents(s, site) { return Math.max(0, site?.population || 0); }
function dependencies(s, site) {
  const rows = (s.governance?.agreements || []).filter(a => ['active', 'breached'].includes(a.status) && a.siteIds.includes(site.id)).map(a => ({ id: a.id, kind: a.kind, label: `${a.kind.replaceAll('-', ' ')}: ${a.status}`, siteIds: [...a.siteIds] }));
  for (const p of s.settlements?.programs || []) if (p.siteId === site.id && ['building', 'active', 'breached'].includes(p.status)) rows.push({ id: p.id, kind: 'residents', label: 'Existing settlement life support', siteIds: [site.id] });
  for (const p of s.regionalDevelopment?.projects || []) if (['active', 'building', 'suspended'].includes(p.status) && p.path?.includes(site.id)) rows.push({ id: p.id, kind: 'service', label: `${p.kind.replaceAll('_', ' ')}: ${p.status}`, siteIds: [...p.path] });
  for (const v of s.fleet?.vessels || []) if (v.body.built && !v.body.voyage && v.body.location === site.id) rows.push({ id: v.id, kind: 'fleet', label: `${v.role} ${v.id}: dockside support`, siteIds: [site.id] });
  return rows;
}
function peers(s, site) { return (site?.neighbors || []).map(id => at(s, id)).filter(p => visible(p) && p.owned && !p.ruined && p.health >= .5 && heart(p) && canTransit(s, p) && p.neighbors.includes(site.id)); }
function authority(s, site, api = {}) {
  if (!site || !visible(site) || !commanded(s, site)) return 'Choose a discovered living body under your command; another mind’s anatomy and reserves remain theirs.';
  return api.authorityReason?.(s, site) || (site.owner && !territorialAccess(s, site) && site.administration !== 'rule' ? 'Restore the local institution’s agreed access before changing this anatomy.' : '');
}
function physicalReason(s, d, site) {
  if (!site?.owned || site.ruined || site.health <= 0) return 'The supporting living body is gone.';
  for (const n of d.needs) if (n.ids.reduce((n,id)=>n+(id==='core'?(site.core?1:0):distributedBodyOperatingCount(s,site,id)),0) < n.amount) return `${n.label} must remain installed at ${site.name}. Packed cargo and promised construction do not qualify.`;
  if (d.peer && !peers(s, site).length) return 'The reciprocal mesh needs a healthy neighboring heart with a real two-way route and continuing transit rights.';
  if (d.residents && !residents(s, site)) return 'The inhabited chamber needs actual residents at this location.';
  return '';
}
function permission(s, site) {
  if (!site?.owner) return null;
  return (s.governance?.agreements || []).find(a => a.kind === 'land-permission' && a.status === 'active' && a.participants.includes(site.owner) && a.siteIds.includes(site.id) && a.rights.purpose === 'infrastructure') || null;
}
function boundConsentReason(s, record, site) {
  if ((site.owner || null) !== record.ownerId) return 'Local civic authority changed; the approved restructuring cannot silently change owners.';
  if (!record.ownerId) return '';
  const agreement = (s.governance?.agreements || []).find(a => a.id === record.permissionId);
  if (!agreement || agreement.kind !== 'land-permission' || !agreement.participants.includes(record.ownerId) || !agreement.siteIds.includes(site.id) || agreement.rights.purpose !== 'infrastructure' || !['active', 'completed'].includes(agreement.status) || !territorialAccess(s, site)) return 'Restore access and the named infrastructure permission; its withdrawal suspends this arrangement.';
  return '';
}
export function createLifeBody(s = {}) {
  const originId = s.origins?.id || (s.sites || []).find(site => site.core)?.id || 'hollow';
  const origin = at(s, originId);
  return { version: 1, serial: 0, originId, scale: 'local', selectedId: null, layouts: [], jobs: [],
    landmarks: [{ id: 'origin', kind: 'origin', siteId: originId, name: origin?.name || 'The first hollow', at: 0 }], scars: [],
    observed: Object.fromEntries((s.sites || []).filter(visible).map(site => [site.id, snapshot(site)])) };
}
export function lifeBodyQuote(s, id, siteOrId, remove = false) {
  const site = at(s, siteOrId), d = definition(id);
  if (!site || !d) return null;
  const dependent = dependencies(s, site), population = residents(s, site);
  const residentCost = population ? Math.ceil(Math.sqrt(population / 10000) * 8) : 0;
  const dependencyCost = dependent.length * 12;
  const base = remove ? Math.ceil(d.cost * .35) : d.cost;
  return { cost: base + residentCost + dependencyCost, baseCost: base, residentCost, dependencyCost, population,
    dependencyIds: dependent.map(x => x.id), duration: (remove ? Math.ceil(d.duration * .6) : d.duration) + Math.min(120, Math.ceil(population / 25000)) + dependent.length * 8,
    energy: d.energy + (population ? 1 : 0), attention: 1, protectedServices: dependent.map(x => x.label) };
}
export const lifeBodyWork = s => jobs(s).filter(j => j.status === 'building');
export function lifeBodyWorkReason(s, job, api = {}) {
  const site = at(s, job.siteId), d = definition(job.specializationId);
  if (!d || !site) return 'This funded arrangement has no real supporting anatomy.';
  const rights = authority(s, site, api) || boundConsentReason(s, job, site);
  if (rights) return rights;
  if (job.remove) return '';
  return physicalReason(s, d, site);
}
function layoutReason(s, row, site) {
  return !commanded(s, site) ? 'This arrangement is no longer under your command.' : boundConsentReason(s, row, site) || physicalReason(s, definition(row.specializationId), site) ||
    (jobs(s).some(j => j.status === 'building' && j.siteId === site.id && definition(j.specializationId).tendency === definition(row.specializationId).tendency) ? 'This branch of the anatomy is being restructured.' : '');
}
function addEffects(target, values) {
  for (const [key, value] of Object.entries(values || {})) if (key.endsWith('Multiplier')) target[key] *= value; else target[key] += value;
}
/** Single-forecast integration only. Never apply a second multiplier in tick.
 * Dormant arrangements keep their physical upkeep until paid dismantling. */
export function lifeBodyEffects(s, siteOrId) {
  const site = at(s, siteOrId), result = baseEffects();
  if (!site || !commanded(s, site)) return result;
  for (const row of layouts(s).filter(r => r.siteId === site.id)) {
    const d = definition(row.specializationId); if (!d) continue;
    if (layoutReason(s, row, site)) { result.maintenance += d.effects.maintenance || 0; continue; }
    addEffects(result, d.effects);
    if (row.maneuverUntil > s.elapsed) addEffects(result, d.maneuver.effects);
  }
  for (const job of lifeBodyWork(s).filter(j => j.siteId === site.id)) if (job.residentCost || job.dependencyCost) result.maintenance += 1;
  result.projectMultiplier = clamp(result.projectMultiplier, .1, 2.5);
  result.relocationMultiplier = clamp(result.relocationMultiplier, .1, 3);
  return result;
}
function startReason(s, d, site, api, remove = false) {
  if (s.ending || s.event) return 'Resolve the current moment before reshaping the body.';
  let reason = authority(s, site, api); if (reason) return reason;
  if (api.evolutionBodyBusy?.(s,site.id)) return 'Finish or cancel this body’s sensory adaptation first.';
  if (jobs(s).some(j => j.status === 'building' && j.siteId === site.id)) return 'Finish or cancel the already paid restructuring at this site.';
  if ((s.projects || []).some(p => p.siteId === site.id && ['delegate', 'reabsorb', 'molt'].includes(p.kind)) || (s.strategicOperations?.jobs || []).some(j => [j.sourceId, j.targetId].includes(site.id)) || (s.descendants?.jobs || []).some(j => j.siteId === site.id)) return 'Finish the existing withdrawal, differentiation or anatomical change before committing this body again.';
  if (remove && !layouts(s).some(r => r.siteId === site.id && r.specializationId === d.id)) return 'This specialization is not installed here.';
  if (!remove) {
    if (layouts(s).some(r => r.siteId === site.id && r.specializationId === d.id)) return 'This paid specialization is already installed here.';
    for (const id of d.requires) if (!(s.discoveries || []).includes(id)) return `Discover ${id.replaceAll('_', ' ')} before arranging this anatomy.`;
    reason = physicalReason(s, d, site); if (reason) return reason;
  }
  reason = landUseReason(s, site, 'infrastructure'); if (reason) return reason;
  const quote = lifeBodyQuote(s, d.id, site, remove);
  return api.projectReason?.(s, quote.cost, site, quote.attention) || (site.biomass < quote.cost ? `Keep ${quote.cost} biomass at ${site.name}: ${quote.baseCost} restructuring, ${quote.residentCost} resident protection and ${quote.dependencyCost} service bypass.` : '') ||
    (!api.allowAttentionOverextension?.(s) && api.attention && api.usedAttention && api.usedAttention(s) + quote.attention > api.attention(s) ? 'Free one attention for the paid restructuring.' : '');
}
function maneuverReason(s, row, api = {}, f = null) {
  const site = at(s, row?.siteId), d = definition(row?.specializationId);
  if (!d || !site) return 'Choose an installed specialization.';
  if (s.ending || s.event) return 'Resolve the current moment first.';
  const reason = authority(s, site, api) || layoutReason(s, row, site); if (reason) return reason;
  if (row.maneuverUntil > s.elapsed) return `This maneuver has ${Math.ceil(row.maneuverUntil - s.elapsed)}s remaining.`;
  if (site.biomass < d.maneuver.cost) return `Keep ${d.maneuver.cost} local biomass for this maneuver.`;
  if (d.maneuver.repair && site.health >= 1) return 'The inner chambers are already healthy.';
  if (d.maneuver.repair && (!f || (f.siteRates?.[site.id]?.maintenanceFactor || 0) < .999)) return 'Restore full local maintenance before attempting inner repairs.';
  return '';
}
export function lifeBodyAction(s, action, p = {}, api = {}) {
  if (!action.startsWith('life-body-')) return null;
  if (!s.lifeBody) return bad('The living anatomy record is unavailable.');
  if (action === 'life-body-scale') {
    const scale = p.id; if (!['local', 'planetary', 'stellar'].includes(scale) || !availableScales(s).includes(scale)) return bad('That anatomical scale has not yet been reached.');
    s.lifeBody.scale = scale; s.lifeBody.selectedId = null; return good();
  }
  if (action === 'life-body-inspect') {
    const model = graph(s, s.lifeBody.scale), node = model.nodes.find(n => n.id === p.id);
    if (!node) return bad('Choose an observed part of your living body.');
    s.lifeBody.selectedId = node.id;
    if (node.siteId && visible(at(s, node.siteId))) s.selectedSite = node.siteId;
    return good();
  }
  if (s.ending || s.event) return bad('Resolve the current moment before changing living anatomy.');
  if (action === 'life-body-renew') {
    const record = jobs(s).find(j => j.id === p.id && j.status === 'building') || layouts(s).find(r => r.id === p.id);
    const site = at(s, record?.siteId), rights = authority(s, site, api); if (rights) return bad(rights);
    if (!record || !site?.owner) return bad('Choose an existing civic arrangement with withdrawn permission.');
    const renewed = permission(s, site); if (!renewed) return bad('Negotiate a new infrastructure permission with the current local authority first.');
    record.ownerId = site.owner; record.permissionId = renewed.id;
    const corresponding = jobs(s).find(j => j.id === record.id);
    const installed = layouts(s).find(r => r.id === record.id);
    if (installed) { installed.ownerId = site.owner; installed.permissionId = renewed.id; }
    if (corresponding) { corresponding.ownerId = site.owner; corresponding.permissionId = renewed.id; }
    return good('The current authority’s named permission now covers this existing paid arrangement.');
  }
  if (action === 'life-body-grow') {
    const site = at(s, p.siteId || s.selectedSite);
    if (!site || !organ(p.id)) return bad('Choose an actual organ and location.');
    return api.command ? api.command(s, 'build', { id: p.id, siteId: site.id }) : bad('Use the ordinary organ construction controls to grow this prerequisite.');
  }
  if (action === 'life-body-start' || action === 'life-body-remove') {
    const d = definition(p.id), site = at(s, p.siteId || s.selectedSite), remove = action === 'life-body-remove';
    if (!d) return bad('Choose an authored anatomical specialization.');
    const reason = startReason(s, d, site, api, remove); if (reason) return bad(reason);
    const quote = lifeBodyQuote(s, d.id, site, remove), previous = layouts(s).find(r => r.siteId === site.id && definition(r.specializationId).tendency === d.tendency);
    site.biomass -= quote.cost; s.stats.spent += quote.cost;
    const job = { id: `body-${++s.lifeBody.serial}`, specializationId: d.id, siteId: site.id, remove, replacedId: previous?.id || null, ...quote,
      ownerId: site.owner || null, permissionId: permission(s, site)?.id || null, status: 'building', progress: 0, startedAt: s.elapsed, finishedAt: null, refund: 0, reason: '' };
    s.lifeBody.jobs.push(job);
    note(s, api, `${remove ? 'Dismantling' : 'Restructuring'} ${d.name} at ${site.name}: ${quote.cost} local biomass reserved, including ${quote.residentCost} for ${quote.population.toLocaleString('en-US')} residents and ${quote.dependencyCost} for continuing dependencies.`);
    return good();
  }
  if (action === 'life-body-cancel') {
    const job = jobs(s).find(j => j.id === p.id && j.status === 'building'); if (!job) return bad('Choose unfinished paid restructuring.');
    const site = at(s, job.siteId), reason = authority(s, site, api); if (reason) return bad(reason);
    const refund = job.cost * (1 - job.progress / job.duration);
    site.biomass += refund; s.stats.recovered += refund; s.stats.lost += job.cost - refund;
    job.status = 'cancelled'; job.refund = refund; job.finishedAt = s.elapsed; job.reason = 'Cancelled; the previous installed arrangement remains, and only unspent material returned to its own source.';
    note(s, api, `${definition(job.specializationId).name} cancelled at ${site.name}. ${Math.round(refund)} unspent biomass returns to that same body.`); return good();
  }
  if (action === 'life-body-maneuver') {
    const row = layouts(s).find(r => r.id === p.id), f = api.forecast?.(s), reason = maneuverReason(s, row, api, f); if (reason) return bad(reason);
    const d = definition(row.specializationId), site = at(s, row.siteId); site.biomass -= d.maneuver.cost; s.stats.spent += d.maneuver.cost;
    row.maneuverUntil = s.elapsed + d.maneuver.duration; row.maneuverSpent += d.maneuver.cost;
    if (d.maneuver.repair) site.health = Math.min(1, site.health + d.maneuver.repair);
    note(s, api, `${d.maneuver.name} at ${site.name}. ${d.maneuver.description}`); return good();
  }
  return bad('Unknown living anatomy instruction.');
}
function recordScar(s, site, kind, amount) {
  let scar = s.lifeBody.scars.find(x => x.siteId === site.id && x.kind === kind);
  if (!scar) { scar = { id: `scar-${++s.lifeBody.serial}`, siteId: site.id, kind, name: site.name, at: s.elapsed, severity: amount, occurrences: 0 }; s.lifeBody.scars.push(scar); }
  scar.severity = Math.max(scar.severity, amount); scar.occurrences++;
}
function rememberLandmarks(s) {
  const memory = s.lifeBody;
  const remember = (id, kind, siteId, name) => { if (!memory.landmarks.some(x => x.id === id)) memory.landmarks.push({ id, kind, siteId, name, at: s.elapsed }); };
  const city = s.sites.find(site => visible(site) && site.population > 0 && site.owned);
  if (city) remember('first-city', 'city', city.id, city.name);
  const daughter = (s.campaign?.daughters || []).find(d => d.siteId && at(s, d.siteId));
  if (daughter) remember('first-daughter', 'daughter', daughter.siteId, daughter.name);
  const vessel = (s.fleet?.vessels || []).find(v => v.ownerId === 'player' && v.body.built);
  if (vessel) remember('first-vessel', 'vessel', vessel.body.siteId || vessel.body.location || memory.originId, `${vessel.role} ${vessel.id}`);
  for (const site of s.sites.filter(visible)) {
    const old = memory.observed[site.id];
    if (old?.owned && !site.owned) recordScar(s, site, 'lost-branch', old.organs);
    if (old && site.health < .85 && site.health < old.health - .005 && !memory.scars.some(x => x.siteId === site.id && x.kind === 'wound')) recordScar(s, site, 'wound', 1 - site.health);
    if (site.ruined && !memory.scars.some(x => x.siteId === site.id && x.kind === 'lost-branch')) recordScar(s, site, 'lost-branch', old?.organs || 0);
    memory.observed[site.id] = snapshot(site);
  }
}
export function lifeBodyTick(s, f, dt, api = {}) {
  if (!s.lifeBody || !Number.isFinite(dt) || dt <= 0 || s.ending) return;
  rememberLandmarks(s);
  for (const job of lifeBodyWork(s)) {
    const site = at(s, job.siteId);
    if (!site?.owned || site.ruined) { job.status = 'lost'; job.finishedAt = s.elapsed; job.reason = 'The supporting body was lost. Committed material did not teleport elsewhere.'; s.stats.lost += job.cost; continue; }
    const blocker = lifeBodyWorkReason(s, job, api);
    job.reason = blocker || f.lifeBodyRates?.[job.id]?.reason || '';
    const rate = clamp(f.lifeBodyRates?.[job.id]?.rate || 0);
    if (blocker || rate <= 0) { if (!job.reason) job.reason = 'Waiting for allocated local energy and attention.'; continue; }
    job.progress = Math.min(job.duration, job.progress + rate * dt);
    if (job.progress < job.duration) continue;
    const old = layouts(s).find(r => r.id === job.replacedId);
    if (old) { s.stats.lost += old.cost; s.lifeBody.layouts = layouts(s).filter(r => r.id !== old.id); }
    if (!job.remove) s.lifeBody.layouts.push({ id: job.id, specializationId: job.specializationId, siteId: job.siteId, cost: job.cost, installedAt: s.elapsed, ownerId: job.ownerId, permissionId: job.permissionId, maneuverUntil: 0, maneuverSpent: 0 });
    job.status = 'completed'; job.finishedAt = s.elapsed; job.reason = '';
    recordScar(s, site, 'restructured', job.cost);
    note(s, api, `${definition(job.specializationId).name} ${job.remove ? 'is dismantled' : 'comes alive'} at ${site.name}. Earlier chambers, residents and their obligations remain.`);
  }
  for (const row of [...layouts(s)]) if (!at(s, row.siteId)?.owned || at(s, row.siteId).ruined) {
    s.stats.lost += row.cost; s.lifeBody.layouts = layouts(s).filter(r => r.id !== row.id);
  }
}
function availableScales(s) { return ['local', ...((s.campaign?.act || 1) >= 3 ? ['planetary'] : []), ...((s.campaign?.act || 1) >= 5 || (s.fleet?.vessels || []).some(v => v.body.built) ? ['stellar'] : [])]; }
function siteNode(s, site, x, y) {
  const scars = (s.lifeBody?.scars || []).filter(x => x.siteId === site.id);
  return { id: `site:${site.id}`, kind: 'site', siteId: site.id, name: site.name, x, y, radius: 18 + Math.min(15, Math.sqrt(totalOrgans(site)) * 2),
    owned: site.owned, controller: controller(s, site), heart: heart(site), health: site.health, population: site.population || 0,
    organs: ORGANS.filter(o => site.organs[o.id]).map(o => ({ id: o.id, count: site.organs[o.id], icon: o.icon })), scars: scars.length, origin: site.id === s.lifeBody?.originId,
    layouts: layouts(s).filter(l => l.siteId === site.id).map(l => definition(l.specializationId).tendency) };
}
function routeAlive(s, a, b) {
  return !!a?.owned && !!b?.owned && a.health > 0 && b.health > 0 && canTransit(s, a) && canTransit(s, b) && (s.regionalDevelopment?.regions[a.id]?.infrastructure ?? 1) >= .25 && (s.regionalDevelopment?.regions[b.id]?.infrastructure ?? 1) >= .25;
}
function graph(s, requestedScale) {
  const scale = availableScales(s).includes(requestedScale) ? requestedScale : 'local', nodes = [], links = [];
  const chosen = at(s, s.selectedSite), site = visible(chosen) ? chosen : s.sites.find(visible);
  if (scale === 'local' && site) {
    const center = siteNode(s, site, 350, 220); center.radius = 48; center.heart = !!site.core; nodes.push(center);
    const installed = ORGANS.filter(o => site.organs[o.id] > 0);
    for (const [i, d] of installed.entries()) {
      const angle = -Math.PI / 2 + i * Math.PI * 2 / Math.max(1, installed.length), r = 122 + (i % 2) * 30;
      const n = { id: `organ:${site.id}:${d.id}`, kind: 'organ', siteId: site.id, organId: d.id, name: d.name, count: site.organs[d.id], x: 350 + Math.cos(angle) * r, y: 220 + Math.sin(angle) * r,
        radius: 13 + Math.min(12, Math.sqrt(site.organs[d.id]) * 4), icon: d.icon, owned: site.owned, health: site.health };
      nodes.push(n); links.push({ from: center.id, to: n.id, kind: 'tissue', active: site.owned && site.health > 0 });
    }
    const neighborSites = (site.neighbors || []).map(id => at(s, id)).filter(visible);
    neighborSites.forEach((p, i) => { const n = siteNode(s, p, i % 2 ? 660 : 40, 60 + Math.floor(i / 2) * 84); n.radius = 15; n.kind = 'neighbor'; nodes.push(n); links.push({ from: center.id, to: n.id, kind: 'route', active: routeAlive(s, site, p), twoWay: p.neighbors.includes(site.id) }); });
    if (site.population > 0) { nodes.push({ id: `city:${site.id}`, kind: 'city', siteId: site.id, name: `${site.population.toLocaleString('en-US')} residents`, population: site.population, x: 350, y: 406, radius: 19 }); links.push({ from: center.id, to: `city:${site.id}`, kind: 'service', active: site.owned }); }
  } else if (scale === 'planetary') {
    for (const p of s.sites.filter(p => p.act !== 5 && visible(p))) {
      const basin = BASIN.some(b => b.id === p.id); const x = basin ? 45 + p.x * 1.5 : 240 + p.x * 420, y = basin ? 70 + p.y * 3.3 : 35 + p.y * 365;
      nodes.push(siteNode(s, p, x, y));
    }
  } else if (scale === 'stellar') {
    const earth = s.sites.filter(p => p.act !== 5 && visible(p));
    nodes.push({ id: 'earth', kind: 'earth', name: 'Earth · the living birthplace', x: 88, y: 220, radius: 51, population: earth.reduce((n, p) => n + (p.population || 0), 0), organCount: earth.reduce((n, p) => n + totalOrgans(p), 0), scars: s.lifeBody.scars.filter(r => at(s, r.siteId)?.act !== 5).length, origin: true, siteIds: earth.map(p => p.id) });
    for (const p of s.sites.filter(p => p.act === 5 && visible(p))) nodes.push(siteNode(s, p, 205 + p.x * 470, 45 + p.y * 340));
  }
  if (scale !== 'local') for (const n of nodes.filter(n => n.siteId)) for (const id of at(s, n.siteId).neighbors || []) {
    const other = nodes.find(x => x.siteId === id), target = other || (scale === 'stellar' && id === 'orbital' ? nodes.find(x => x.id === 'earth') : null);
    if (target && !links.some(l => [l.from, l.to].includes(n.id) && [l.from, l.to].includes(target.id))) links.push({ from: n.id, to: target.id, kind: 'route', active: routeAlive(s, at(s, n.siteId), at(s, target.kind === 'earth' ? 'orbital' : target.siteId)), twoWay: (at(s, target.kind === 'earth' ? 'orbital' : target.siteId)?.neighbors || []).includes(n.siteId) });
  }
  for (const v of s.fleet?.vessels || []) if (v.body.built && (v.ownerId === 'player' || visible(at(s, v.body.location)))) {
    const b = v.body, endpoint = id => nodes.find(n => n.siteId === id && ['site', 'neighbor'].includes(n.kind)) || (scale === 'stellar' && at(s, id)?.act !== 5 ? nodes.find(n => n.kind === 'earth') : null);
    const start = endpoint(b.voyage?.from || b.location), end = b.voyage && endpoint(b.voyage.to); if (!start && !end) continue;
    const t = b.voyage ? clamp(b.voyage.progress / b.voyage.duration) : 0;
    const x = end && start ? start.x + (end.x - start.x) * t : (start || end).x + 22, y = end && start ? start.y + (end.y - start.y) * t - 28 : (start || end).y - 40;
    nodes.push({ id: `vessel:${v.id}`, kind: 'vessel', vesselId: v.id, name: `${v.role} ${v.id}`, x, y, radius: v.role === 'ark' ? 16 : 12, ownerId: v.ownerId, passengers: b.passengers, biomass: b.biomass, moving: !!b.voyage, progress: t, role: v.role });
    if (end && start) links.push({ from: start.id, to: end.id, kind: 'voyage', active: true });
  }
  return { scale, nodes, links };
}
function detail(s, node, f) {
  if (!node) return null;
  if (node.kind === 'earth') return { ...node, description: 'The earlier body is still here: its cores, cities, separate owners and remembered places remain actual regions beneath Earth.', dependencies: node.siteIds.map(id => ({ id, label: at(s, id).name, met: true, siteId: id })) };
  if (node.kind === 'vessel') {
    const v = (s.fleet?.vessels || []).find(v => v.id === node.vesselId), b = v.body;
    return { ...node, controller: v.controllerId, description: `${v.ownerId} owns this ${v.role}. ${b.voyage ? `Travelling from ${at(s, b.voyage.from)?.name} to ${at(s, b.voyage.to)?.name}.` : `At ${at(s, b.location)?.name}.`}`, dependencies: [
      { id: 'cargo', label: `${Math.round(b.biomass)} biomass in this vessel’s separate hold`, met: b.biomass > 0 },
      { id: 'people', label: `${(b.passengers || 0).toLocaleString('en-US')} actual passengers need life support`, met: !b.passengers || b.biomass > 0 },
      ...(s.mobility?.cargo || []).filter(c => (c.vesselId || 'vessel-1') === v.id).map(c => ({ id: c.id, label: `${organ(c.organId)?.name || c.organId}: packed, no installed abilities`, met: true })) ] };
  }
  const site = at(s, node.siteId), rate = f.siteRates?.[site.id], d = organ(node.organId), layout = anatomyView(s, site);
  const needs = [
    { id: 'authority', label: controller(s, site), met: commanded(s, site) },
    { id: 'energy', label: rate ? `${rate.supply.toFixed(1)} local energy / ${rate.demand.toFixed(1)} demand` : 'No commanded local energy forecast', met: !!rate && rate.maintenanceFactor >= .999 },
    { id: 'ground', label: `${Math.round(site.feedstock)} remaining local feedstock`, met: site.feedstock > 0 },
    { id: 'space', label: `${layout.space.used}/${layout.space.availableCapacity} body space · ${layout.support.used}/${layout.support.availableCapacity} support`, met: !layout.grandfathered },
    ...(d?.requires || []).map(id => ({ id, label: organ(id)?.name || id.replaceAll('_', ' '), met: organ(id) ? s.sites.some(p => commanded(s, p) && distributedBodyOperatingCount(s,p,id)) : s.discoveries.includes(id), organId: organ(id) ? id : null })),
    ...dependencies(s, site).map(p => ({ id: p.id, label: p.label, met: !p.label.includes('breached') && !p.label.includes('suspended'), siteIds: p.siteIds })),
  ];
  if (rate?.supplyRoute) needs.push({ id: 'supply-route', label: `Incoming reserves: ${rate.supplyRoute.map(id => at(s, id).name).join(' → ')}`, met: rate.importRate > 0, siteIds: rate.supplyRoute });
  return { ...node, controller: controller(s, site), description: d?.description || site.description || '', maintenance: d ? d.energy * node.count : rate?.maintenance || 0,
    biomass: site.biomass, population: site.population || 0, dependencies: needs, scars: s.lifeBody.scars.filter(x => x.siteId === site.id),
    arrangements: layouts(s).filter(x => x.siteId === site.id).map(x => ({ name: definition(x.specializationId).name, reason: layoutReason(s, x, site) })) };
}
export function lifeBodyView(s, api = {}, f = {}) {
  if (!s.lifeBody) return null;
  const site = at(s, s.selectedSite), model = graph(s, s.lifeBody.scale), selected = model.nodes.find(n => n.id === s.lifeBody.selectedId) || model.nodes.find(n => n.siteId === site?.id && n.kind === 'site') || model.nodes[0];
  const options = site && visible(site) ? BODY_SPECIALIZATIONS.map(d => {
    const row = layouts(s).find(r => r.siteId === site.id && r.specializationId === d.id);
    const replace = layouts(s).find(r => r.siteId === site.id && definition(r.specializationId).tendency === d.tendency);
    return { ...d, quote: lifeBodyQuote(s, d.id, site), removeQuote: row ? lifeBodyQuote(s, d.id, site, true) : null, installed: !!row, replacing: replace ? definition(replace.specializationId).name : null,
      disabledReason: startReason(s, d, site, api), removeReason: row ? startReason(s, d, site, api, true) : '', rowId: row?.id || null, activeReason: row ? layoutReason(s, row, site) : '',
      renewalNeeded: !!row && !!site.owner && !!boundConsentReason(s, row, site), renewalReason: permission(s, site) ? '' : 'Negotiate current infrastructure permission with this authority first.',
      maneuverReason: row ? maneuverReason(s, row, api, f) : '', maneuverRemaining: row ? Math.max(0, row.maneuverUntil - s.elapsed) : 0,
      dependencies: d.needs.map(n => ({ ...n, installed: count(site, n.ids), met: n.ids.reduce((sum,id)=>sum+(id==='core'?Number(!!site.core):distributedBodyOperatingCount(s,site,id)),0) >= n.amount, organId: n.ids.find(id => id !== 'core' && organ(id)) })) };
  }) : [];
  return { ...model, availableScales: availableScales(s), selectedId: selected?.id || null, detail: detail(s, selected, f), siteId: site?.id, siteName: site?.name, options,
    tendencies: BODY_TENDENCIES.map(t => ({ ...t, installedOrgans: s.sites.filter(p => commanded(s, p)).reduce((n, p) => n + count(p, t.organs), 0), activeLayouts: layouts(s).filter(r => definition(r.specializationId).tendency === t.id && !layoutReason(s, r, at(s, r.siteId))).length })),
    effects: site ? lifeBodyEffects(s, site) : baseEffects(),
    activeSpecializations: layouts(s).filter(r => !layoutReason(s, r, at(s, r.siteId))).map(r => ({ id: r.specializationId, layoutId: r.id, tendency: definition(r.specializationId).tendency, name: definition(r.specializationId).name, siteId: r.siteId, siteName: at(s, r.siteId).name, maneuverActive: r.maneuverUntil > s.elapsed })),
    jobs: jobs(s).filter(j => j.status === 'building').map(j => ({ ...j, name: definition(j.specializationId).name, siteName: at(s, j.siteId).name, renewalNeeded: !!at(s, j.siteId).owner && !!boundConsentReason(s, j, at(s, j.siteId)), renewalReason: permission(s, at(s, j.siteId)) ? '' : 'Negotiate current infrastructure permission with this authority first.', reason: lifeBodyWorkReason(s, j, api) || f.lifeBodyRates?.[j.id]?.reason || j.reason, refund: j.cost * (1 - j.progress / j.duration) })),
    landmarks: s.lifeBody.landmarks.map(l => ({ ...l, currentName: at(s, l.siteId)?.name || l.name, surviving: !!at(s, l.siteId)?.owned, status: at(s, l.siteId)?.owned ? 'Still within the living body' : 'Remembered beyond your present roots' })), scars: structuredClone(s.lifeBody.scars) };
}

/** Strict native schema; old memories gain only observation and a birthplace.
 * No paid arrangement, free material, inferred victory or retroactive benefit. */
export function restoreLifeBody(raw, s, legacy = false) {
  if (legacy) return createLifeBody(s);
  const fail = () => { throw new Error('The living anatomy memory is malformed.'); };
  const object = x => x && typeof x === 'object' && !Array.isArray(x);
  const finite = (x, max = 1e12) => typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= max;
  const exact = (x, keys) => object(x) && Object.keys(x).length === keys.length && keys.every(k => Object.hasOwn(x, k));
  const time = x => finite(x, s.elapsed);
  if (!exact(raw, ['version', 'serial', 'originId', 'scale', 'selectedId', 'layouts', 'jobs', 'landmarks', 'scars', 'observed']) || raw.version !== 1 || !Number.isInteger(raw.serial) || raw.serial < 0 || !at(s, raw.originId) || raw.originId !== (s.origins?.id || 'hollow') || !['local', 'planetary', 'stellar'].includes(raw.scale) || raw.selectedId !== null && (typeof raw.selectedId !== 'string' || raw.selectedId.length > 100)) fail();
  for (const key of ['layouts', 'jobs', 'landmarks', 'scars']) if (!Array.isArray(raw[key]) || raw[key].length > (key === 'jobs' ? 5000 : key === 'layouts' ? 200 : 200)) fail();
  if (!object(raw.observed) || Object.keys(raw.observed).some(id => !at(s, id))) fail();
  for (const x of Object.values(raw.observed)) if (!exact(x, ['owned', 'health', 'organs']) || typeof x.owned !== 'boolean' || !finite(x.health, 1) || !Number.isInteger(x.organs) || x.organs < 0 || x.organs > 10000) fail();
  const ids = new Set(), nativeId = (id, prefix) => typeof id === 'string' && new RegExp(`^${prefix}-[1-9]\\d*$`).test(id) && Number(id.split('-').at(-1)) <= raw.serial;
  const owner = x => {
    if (x.ownerId === null) return x.permissionId === null;
    const consent = (s.governance?.agreements || []).find(a => a.id === x.permissionId);
    return BLOCS.some(b => b.id === x.ownerId) && consent?.kind === 'land-permission' && consent.participants.includes(x.ownerId) && consent.siteIds.includes(x.siteId) && consent.rights.purpose === 'infrastructure';
  };
  for (const j of raw.jobs) {
    if (!exact(j, ['id', 'specializationId', 'siteId', 'remove', 'replacedId', 'cost', 'baseCost', 'residentCost', 'dependencyCost', 'population', 'dependencyIds', 'duration', 'energy', 'attention', 'protectedServices', 'ownerId', 'permissionId', 'status', 'progress', 'startedAt', 'finishedAt', 'refund', 'reason']) || !nativeId(j.id, 'body') || ids.has(j.id) || !definition(j.specializationId) || !at(s, j.siteId) || typeof j.remove !== 'boolean' || j.replacedId !== null && !nativeId(j.replacedId, 'body') || !owner(j)) fail();
    ids.add(j.id); const d = definition(j.specializationId);
    if (!['building', 'completed', 'cancelled', 'lost'].includes(j.status) || !time(j.startedAt) || j.finishedAt !== null && (!time(j.finishedAt) || j.finishedAt < j.startedAt) || (j.status === 'building') !== (j.finishedAt === null) || !finite(j.progress, j.duration) || !finite(j.cost) || j.cost !== j.baseCost + j.residentCost + j.dependencyCost || j.baseCost !== (j.remove ? Math.ceil(d.cost * .35) : d.cost) || !finite(j.population) || j.residentCost !== (j.population ? Math.ceil(Math.sqrt(j.population / 10000) * 8) : 0) || !finite(j.refund, j.cost) || !Array.isArray(j.dependencyIds) || !Array.isArray(j.protectedServices) || j.dependencyIds.length !== j.protectedServices.length || j.dependencyIds.some(x => typeof x !== 'string') || j.protectedServices.some(x => typeof x !== 'string' || x.length > 500) || j.dependencyCost !== j.dependencyIds.length * 12 || j.energy !== d.energy + (j.population ? 1 : 0) || j.attention !== 1 || j.duration !== (j.remove ? Math.ceil(d.duration * .6) : d.duration) + Math.min(120, Math.ceil(j.population / 25000)) + j.dependencyIds.length * 8 || typeof j.reason !== 'string' || j.reason.length > 1000) fail();
    if (j.status === 'completed' && j.progress !== j.duration || j.status !== 'cancelled' && j.refund !== 0 || j.status === 'cancelled' && Math.abs(j.refund - j.cost * (1 - j.progress / j.duration)) > 1e-6) fail();
  }
  const slots = new Set();
  for (const r of raw.layouts) {
    if (!exact(r, ['id', 'specializationId', 'siteId', 'cost', 'installedAt', 'ownerId', 'permissionId', 'maneuverUntil', 'maneuverSpent']) || !nativeId(r.id, 'body') || !definition(r.specializationId) || !at(s, r.siteId) || !finite(r.cost) || !time(r.installedAt) || !owner(r) || !finite(r.maneuverUntil, s.elapsed + definition(r.specializationId).maneuver.duration) || !finite(r.maneuverSpent) || r.maneuverSpent % definition(r.specializationId).maneuver.cost !== 0 || r.maneuverUntil > 0 && r.maneuverSpent === 0) fail();
    const j = raw.jobs.find(j => j.id === r.id), slot = `${r.siteId}:${definition(r.specializationId).tendency}`;
    if (!j || j.remove || j.status !== 'completed' || j.siteId !== r.siteId || j.specializationId !== r.specializationId || j.cost !== r.cost || j.finishedAt !== r.installedAt || j.ownerId !== r.ownerId || j.permissionId !== r.permissionId || slots.has(slot)) fail();
    slots.add(slot);
  }
  for (const j of raw.jobs) {
    if (j.remove && !j.replacedId) fail();
    if (j.replacedId) { const prior = raw.jobs.find(p => p.id === j.replacedId);
      if (!prior || prior.id === j.id || prior.status !== 'completed' || prior.remove || prior.finishedAt > j.startedAt || prior.siteId !== j.siteId || definition(prior.specializationId).tendency !== definition(j.specializationId).tendency || j.remove && prior.specializationId !== j.specializationId) fail();
    }
  }
  const pending = raw.jobs.filter(j => j.status === 'building');
  if (new Set(pending.map(j => j.siteId)).size !== pending.length) fail();
  for (const j of pending) if (j.replacedId && !raw.layouts.some(r => r.id === j.replacedId && r.siteId === j.siteId && definition(r.specializationId).tendency === definition(j.specializationId).tendency)) fail();
  if (!raw.landmarks.length || raw.landmarks[0].id !== 'origin' || raw.landmarks[0].siteId !== raw.originId || raw.landmarks[0].at !== 0 || new Set(raw.landmarks.map(l => l.id)).size !== raw.landmarks.length) fail();
  for (const l of raw.landmarks) if (!exact(l, ['id', 'kind', 'siteId', 'name', 'at']) || !['origin', 'first-city', 'first-daughter', 'first-vessel'].includes(l.id) || ({origin:'origin','first-city':'city','first-daughter':'daughter','first-vessel':'vessel'})[l.id] !== l.kind || !at(s, l.siteId) || typeof l.name !== 'string' || !l.name || l.name.length > 200 || !time(l.at)) fail();
  for (const r of raw.scars) if (!exact(r, ['id', 'siteId', 'kind', 'name', 'at', 'severity', 'occurrences']) || !nativeId(r.id, 'scar') || ids.has(r.id) || !at(s, r.siteId) || !['lost-branch', 'wound', 'restructured'].includes(r.kind) || typeof r.name !== 'string' || !r.name || r.name.length > 200 || !time(r.at) || !finite(r.severity) || !Number.isInteger(r.occurrences) || r.occurrences < 1) fail(); else ids.add(r.id);
  if (new Set(raw.scars.map(x => `${x.siteId}:${x.kind}`)).size !== raw.scars.length) fail();
  return structuredClone(raw);
}
