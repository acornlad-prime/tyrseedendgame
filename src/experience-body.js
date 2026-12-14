/** A visual phenotype, read only from installed anatomy and its existing memory.
 * This module owns no resources, organs, residents, rights or save state. */
import { BODY_SPECIALIZATIONS } from './life-body.js';
import { EVOLUTION_BODY_PATHS, evolutionBodySenses } from './evolution-body.js';

const clamp = (value, max = 1000000) => Math.max(0, Math.min(max, Number(value) || 0));
const visible = site => !!(site?.owned || site?.discovered);
const sum = (organs, ids) => ids.reduce((total, id) => total + clamp(organs[id]), 0);
const specializations = new Map(BODY_SPECIALIZATIONS.map(row => [row.id, row]));
const adaptations = new Map(EVOLUTION_BODY_PATHS.map(row => [row.id, row]));
export const BODY_SURFACES = Object.freeze({
  collecting: ['collector', 'solar'], rooting: ['feeder', 'reef', 'extractor', 'refinery'],
  armored: ['shell', 'bulwark'], connected: ['conduit', 'relay', 'worldroot', 'carrier_gate'],
  brooding: ['nursery', 'mobile_nursery', 'void_nursery'], mobile: ['mobile_nursery', 'void_nursery', 'ark'],
  thinking: ['senses', 'cortex', 'deepcortex', 'archive'],
});
function stableHash(value) { let h = 2166136261; for (const c of String(value)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
export function scarMark(scar) {
  // The position and shape depend on its durable identity, never health, time or zoom.
  const seed = stableHash(`${scar.siteId}:${scar.id}:${scar.kind}`);
  return { ...scar, angle: 205 + seed % 116, reach: .67 + (seed % 11) / 100, bend: seed % 2 ? 1 : -1 };
}
function originMemory(s) {
  const id = s.lifeBody?.originId || s.origins?.id;
  const site = (s.sites || []).find(row => row.id === id && visible(row));
  const memory = s.lifeBody?.landmarks?.find(row => row.kind === 'origin');
  return id && (site || memory) ? { siteId: id, name: site?.name || memory.name,
    present: !!site?.owned && !site?.ruined, alive: !!site && !site.ruined && site.health > 0,
    heartHere: !!site?.core || sum(site?.organs || {}, ['heart', 'stellar_heart']) > 0 } : null;
}
function sensoryTissue(s, sites) {
  // Only installed, surviving local tissue has a visible form. Work records,
  // retired capital and a bound peer's private interior never become anatomy.
  return sites.flatMap(site => {
    if (!site.owned || site.ruined || site.health <= 0) return [];
    const row = s.evolutionBody?.bodies?.find(part => part.siteId === site.id && part.status === 'installed');
    const definition = adaptations.get(row?.adaptationId), mode = definition?.modes.find(part => part.id === row.mode);
    if (!mode) return [];
    const sense = evolutionBodySenses(s, site);
    if (!sense || ['lost', 'separate'].includes(sense.state)) return [];
    return [{ id: definition.id, siteId: site.id, name: definition.name, mode: mode.id, modeName: mode.name,
      state: sense.state, active: sense.state === mode.id }];
  });
}
function appearance(s, sites, node = {}, body = {}) {
  const ids = new Set(sites.map(site => site.id));
  const organs = {};
  for (const site of sites) for (const [id, value] of Object.entries(site.organs || {})) organs[id] = (organs[id] || 0) + clamp(value);
  if (!sites.length) for (const organ of node.organs || []) organs[organ.id] = clamp(organ.count);
  const layouts = (s.lifeBody?.layouts || []).filter(row => ids.has(row.siteId) && specializations.has(row.specializationId));
  const active = new Set((body.activeSpecializations || []).map(row => row.layoutId));
  const tissue = Object.fromEntries(Object.entries(BODY_SURFACES).map(([id, parts]) => [id, sum(organs, parts)]));
  const housedPopulation = sites.length ? sites.filter(site => site.owned || site.core || Object.values(site.organs || {}).some(value => value > 0)).reduce((total, site) => total + clamp(site.population, 1e12), 0) : clamp(node.population || node.passengers, 1e12);
  const population = sites.length ? sites.reduce((total, site) => total + clamp(site.population, 1e12), 0) : clamp(node.population || node.passengers, 1e12);
  const health = sites.length ? sites.reduce((total, site) => total + clamp(site.health ?? 1, 1), 0) / sites.length : clamp(node.health ?? 1, 1);
  const scars = (s.lifeBody?.scars || body.scars || []).filter(row => ids.has(row.siteId) || row.siteId === node.siteId).map(scarMark);
  const origin = originMemory(s);
  const sensory = node.kind === 'vessel' ? [] : sensoryTissue(s, sites);
  const alive = sites.length ? sites.some(site => !site.ruined && site.health > 0 && (site.owned || sum(site.organs || {}, Object.keys(site.organs || {})) > 0 || site.core)) : node.owned !== false && health > 0;
  const features = [];
  if (tissue.collecting) features.push('collecting membranes');
  if (tissue.armored) features.push('interlocked armor');
  if (housedPopulation) features.push('inhabited cavities');
  else if (population) features.push('a settlement outside living tissue');
  if (tissue.mobile) features.push('folded mobile chambers');
  if (tissue.rooting) features.push('feeding roots');
  if (tissue.connected) features.push('living arteries');
  for (const label of new Set(sensory.map(part => `${part.name.toLowerCase()} (${part.modeName.toLowerCase()}${part.active ? '' : '; dormant'})`))) features.push(label);
  return { ...tissue, organs, population, housedPopulation, health, alive, scars,
    adaptations: sensory,
    inhabited: housedPopulation > 0, origin: !!origin && ids.has(origin.siteId), originMemory: origin,
    core: sites.some(site => site.core), reserveHearts: sum(organs, ['heart', 'stellar_heart']),
    total: Object.values(organs).reduce((total, count) => total + count, 0),
    layouts: layouts.map(row => ({ id: row.specializationId, tendency: specializations.get(row.specializationId).tendency,
      name: specializations.get(row.specializationId).name, active: active.has(row.id), maneuver: active.has(row.id) && row.maneuverUntil > (s.elapsed || 0) })),
    description: features.length ? features.join(', ') : alive ? 'a small, soft living chamber' : 'remembered tissue',
    // Paused worlds and lost tissue must not continue to pant or travel.
    still: !!(s.paused || s.event || s.lifeStory?.pending || s.ending) || !alive,
    regions: node.kind === 'earth' || sites.length > 1 ? sites.map(site => ({ id: site.id, name: site.name, population: clamp(site.population, 1e12), owned: !!site.owned, origin: site.id === origin?.siteId })) : [],
  };
}
export function experienceBodyView(s = {}, body) {
  if (!body) return null;
  const sites = new Map((s.sites || []).filter(visible).map(site => [site.id, site]));
  return { ...body, firstHeart: originMemory(s), nodes: body.nodes.map(node => {
    const represented = node.kind === 'earth' ? (node.siteIds || []).map(id => sites.get(id)).filter(Boolean) : sites.has(node.siteId) ? [sites.get(node.siteId)] : [];
    const form = appearance(s, represented, node, body);
    if (node.kind === 'vessel') {
      // Packed organs are cargo, never working wings or armor on a built vessel.
      Object.assign(form, { moving: !!node.moving, mobile: 1, inhabited: !!node.passengers, population: clamp(node.passengers, 1e12), housedPopulation: clamp(node.passengers, 1e12), origin: false, core: false, scars: [], still: form.still || !node.moving });
    }
    const localCenter = body.scale === 'local' && node.kind === 'city' ? body.nodes.find(part => part.kind === 'site' && part.siteId === node.siteId) : null;
    return { ...node, ...(localCenter ? { x: localCenter.x, y: localCenter.y + localCenter.radius * .38, radius: 15, situated: true } : {}), embodiment: form };
  }) };
}
export function experienceBodySpecimenModel(s = {}, view = {}) {
  const site = (s.sites || []).find(row => row.id === s.selectedSite && visible(row)) || (s.sites || []).find(visible);
  if (!site) return null;
  const body = view.lifeBody || {};
  return { id: `site:${site.id}`, kind: 'site', siteId: site.id, name: site.name, owned: site.owned,
    controller: body.nodes?.find(node => node.siteId === site.id && node.kind === 'site')?.controller || '',
    radius: 105, heart: !!site.core || sum(site.organs || {}, ['heart', 'stellar_heart']) > 0,
    embodiment: appearance(s, [site], { siteId: site.id }, body) };
}
export function experienceBodyKey(s, view = {}) {
  // Includes every visible input, including healed scars, location and ownership;
  // excludes elapsed time/resources so ordinary ticks preserve SVG animation/focus.
  return JSON.stringify(experienceBodySpecimenModel(s, view));
}
