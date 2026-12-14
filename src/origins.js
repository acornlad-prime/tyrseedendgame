import {PLANETARY_DEVELOPMENT_DISCOVERIES} from './planetary-development-content.js';
import {distributedBodyOperatingCount} from './distributed-body.js';
import { SITES as BASIN_SITES, DISCOVERIES as EARLY_DISCOVERIES } from './content.js';
import { LATE_DISCOVERIES } from './late-content.js';
import { CAMPAIGN_PATTERNS } from './campaign-patterns.js';

/** Birthplaces use existing, reciprocal geography. No production rule or capital
 * ledger is replaced: starting on three energy really does require a crown. */
export const ORIGINS = Object.freeze([
  { id: 'hollow', siteId: 'hollow', name: 'An ice-core fissure', subtitle: 'Frozen Antarctic beginning · sheltered thaw',
    description: 'Deep in a Collins Glacier core, a microscopic body has endured an unmeasured cold. The disturbed ice is thawing around it, and water begins to move along its surface.',
    opening: 'Water gathers against your membrane. For a long time there was only the pressure of ice; now something moves beyond you. A grain of silt would dwarf your body.', biomass: 12, exposure: 0,
    advantage: 'A protected starting microhabitat; the most forgiving path from dormancy to a colony.',
    constraint: 'The surrounding ice offers little accessible matter until a richer habitat is reached.',
    firstSteps: 'Reawaken, establish a microscopic colony, then reach a continuing source of nutrients.',
    knowledge: 'The inherited pattern is present before you have enough tissue to interpret it.' },
  { id: 'marsh', siteId: 'marsh', name: 'A coastal brine film', subtitle: 'Maritime Antarctica · a changing wet surface',
    description: 'Beside Fildes Bay, a dormant fragment lies in a film of brine. Other cells feed along its edges. As warmth loosens your membrane, their passage reaches you through the water.',
    opening: 'The brine shifts around you, drawing salt across your membrane. Nearby, small lives move through the same thin water.', biomass: 18, exposure: 0,
    advantage: 'A coastal route toward a richer microbial habitat once the colony can sustain itself.',
    constraint: 'The wet boundary changes. Later visible tissue must tolerate an unreliable local energy supply.',
    firstSteps: 'Complete the microscopic growth sequence before attempting visible anatomy.',
    knowledge: 'Water and native ecology will become things to study, not merely material to absorb.' },
  { id: 'quarry', siteId: 'quarry', name: 'A moraine mineral film', subtitle: 'Polar sediment · finite accessible matter',
    description: 'A dormant fragment rests between mineral grains in the Fildes moraine. Moisture clings to the sediment beneath a retired sampling frame. The equipment has been left to the weather.',
    opening: 'Water holds you against a grain of stone. Along its surface you begin to take in what the moisture carries, very slowly, while the cold presses on the other side.', biomass: 36, exposure: 0,
    advantage: 'A mineral-rich starting context and a sheltered route toward later load-bearing anatomy.',
    constraint: 'The accessible mineral stock is finite. Later machinery salvage cannot regrow.',
    firstSteps: 'Reawaken and form a colony before a larger feeding body becomes possible.',
    knowledge: 'The distinction between living habitat and mineral material begins on this surface.' },
  { id: 'reservoir', siteId: 'reservoir', name: 'A station meltwater sample', subtitle: 'A water-system sample · closer to human attention',
    description: 'Pumps draw meltwater through the Fildes station system. In a sample of that water, a dormant fragment begins to stir. The staff have labeled the sample and gone on with their work.',
    opening: 'The pressure changes as the sample settles. Warmth reaches you through the water, and your membrane yields a little. Outside the container, the label waits to be read.', biomass: 9, exposure: 8,
    advantage: 'A route toward a richer station-associated habitat and later contact with water-system operators.',
    constraint: 'Fewer starting reserves and more potential scrutiny once the anomaly becomes detectable.',
    firstSteps: 'Establish the colony and reach visible tissue; political contact belongs to a later scale.',
    knowledge: 'The station will need evidence before it can know what it has found.' },
].map(origin => Object.freeze(origin)));

const DEFINITIONS = [...EARLY_DISCOVERIES, ...CAMPAIGN_PATTERNS, ...LATE_DISCOVERIES, ...PLANETARY_DEVELOPMENT_DISCOVERIES];
const EARLY_CATEGORIES = { language: 'STUDY', rooting: 'REMEMBER', defense: 'STUDY', symbiosis: 'INNOVATE', mobility: 'REMEMBER', sovereignty: 'INNOVATE' };
const byId = (items, id) => items.find(item => item.id === id);
const finite = value => typeof value === 'number' && Number.isFinite(value);
const categoryOf = d => (d.category === 'INVENT' ? 'INNOVATE' : d.category) || EARLY_CATEGORIES[d.id] || 'INNOVATE';
const failure = message => ({ ok: false, message });

export function createOrigins(id = 'hollow') {
  if (!byId(ORIGINS, id)) throw new Error('Choose an authored birthplace.');
  return { version: 1, id, discoveries: [] };
}

/** Initialization only. Calling this on a running, restored, or already chosen
 * life cannot grant reserves, move the core, reset exposure, or reroll a site. */
export function initializeOrigin(s, id = 'hollow') {
  const origin = byId(ORIGINS, id), hollow = byId(s.sites || [], 'hollow');
  if (!origin) return failure('Choose an authored birthplace.');
  if (s.origins || s.elapsed !== 0 || s.totalGathered !== 0 || s.event || s.ending || s.projects?.length || s.discoveries?.length ||
      !hollow?.owned || !hollow.core || hollow.biomass !== 12 ||
      Object.values(s.stats || {}).some(value => value !== 0) ||
      (s.sites || []).some(site => Object.values(site.organs || {}).some(Boolean) || (site.id !== 'hollow' && (site.owned || site.core || site.biomass)))) {
    return failure('A birthplace can only be chosen before a new life begins.');
  }
  const birthplace = byId(s.sites, origin.siteId);
  if (!birthplace || birthplace.owner || (birthplace.act || 1) !== 1) return failure('This birthplace is unavailable.');
  if (id !== 'hollow') {
    hollow.owned = false; hollow.core = false; hollow.discovered = false; hollow.biomass = 0;
    birthplace.owned = true; birthplace.core = true; birthplace.discovered = true;
    birthplace.biomass = origin.biomass;
  }
  s.selectedSite = birthplace.id; s.biomass = origin.biomass; s.exposure = origin.exposure;
  s.origins = createOrigins(id);
  // Replace the opening, rather than add a second contradictory origin story.
  if (s.log?.length === 1 && s.log[0].time === 0) s.log[0].text = origin.opening;
  return { ok: true, message: `A microscopic life begins at ${birthplace.name}.` };
}

function authorityReason(s, site, api) {
  if (api.authorityReason) return api.authorityReason(s, site);
  const daughter = (s.campaign?.daughters || []).find(d => ['entrusted', 'independent'].includes(d.status || 'entrusted') && (d.holdings || [d.siteId]).includes(site.id));
  return daughter ? 'This anatomy belongs to a daughter’s decisions.' : '';
}
const commanded = (s, api) => (s.sites || []).filter(site => site.owned && !site.ruined && site.owner !== 'sibling' && !authorityReason(s, site, api));
const cognitive = (s,site) => (distributedBodyOperatingCount(s,site,'cortex') || 0) * 2 + (distributedBodyOperatingCount(s,site,'deepcortex') || 0) * 6 + (distributedBodyOperatingCount(s,site,'relay') || 0) * 3 + (site.structures || []).filter(x => x.id === 'thinking_network').length * 12;
const living = site => (site.health ?? 1) > 0 && (site.brownout || 0) <= 60;
const evidence = (kind, id, label) => ({ kind, id, label });
const siteEvidence = site => evidence('site', site.id, site.name);
const requirement = (id, label, met) => ({ id, label, met: !!met });
function route(d, id, label, requirements, sources, cost = 1, duration = 1, extraAttention = 0) {
  const distinct = sources.filter((source, index) => sources.findIndex(other => other.kind === source.kind && other.id === source.id) === index);
  return { id, label, category: categoryOf(d), requirements, sources: distinct, available: requirements.every(q => q.met),
    reason: requirements.filter(q => !q.met).map(q => q.label).join(' '),
    cost: Math.ceil(d.cost * cost), duration: Math.ceil(d.duration * duration), attention: d.attention + extraAttention, energy: d.energy };
}
export const FIELD_SITES = {
  language: ['reservoir', 'city', 'coast', 'metropolis', 'meridian'],
  defense: ['quarry', 'plateau', 'shield'], cartography: ['ridge', 'city', 'coast', 'meridian'],
  thermal_symbiosis: ['reservoir', 'foundry', 'caldera', 'abyss'],
  cultivated_ecology: ['marsh', 'floodplain', 'granary', 'forest', 'southern', 'abyss'],
  loadbearing_memory: ['quarry', 'plateau', 'shield'], heavy_frames: ['quarry', 'foundry', 'plateau'],
  closed_ecologies: ['icevault', 'abyss'],
  symbiosis: ['marsh', 'reservoir', 'coast'], sovereignty: ['quarry', 'ridge', 'city'],
  radiant_lattices: ['ridge', 'uplands', 'desert'], canopy: ['city', 'metropolis', 'southern'],
  modular_bodies: ['quarry', 'meridian'], treaty_architecture: ['city', 'coast', 'metropolis'],
  metabolic_refining: ['quarry', 'foundry', 'caldera'],
};
const FIELD_LABELS = {
  language: 'Observe working human waterworks or inhabited ground with local listening tissue.',
  defense: 'Observe mineral shelter or defensive ground with local listening tissue.',
  cartography: 'Observe a communications ridge or civic transport center with local listening tissue.',
  thermal_symbiosis: 'Observe a working water or heat-exchange site with local listening tissue.',
  cultivated_ecology: 'Observe a wetland, cultivated landscape or living forest with local listening tissue.',
  loadbearing_memory: 'Observe mineral shelter or defensive ground with local listening tissue.',
  heavy_frames: 'Observe mineral or industrial ground with local listening tissue.',
  closed_ecologies: 'Observe a protected archive habitat or deep-water ecology with local listening tissue.',
};
function fieldSourceLabel(s, d) { return `Eligible field sites: ${(FIELD_SITES[d.id]||[]).map(id=>byId(s.sites,id)?.name||id).join(', ')}. Operate local listening tissue in a living root you command at one of these sites.`; }
function fieldSite(s, sites, d) { return sites.find(site => site.discovered && living(site) && distributedBodyOperatingCount(s,site,'senses') > 0 && (FIELD_SITES[d.id] || []).includes(site.id)); }
function apparatusSite(s, sites, organs) { return sites.find(site => living(site) && organs.every(id => distributedBodyOperatingCount(s,site,id) > 0)); }
const EXPERIMENT_APPARATUS = {
  defense: ['senses', 'feeder'], thermal_symbiosis: ['collector', 'feeder'], cultivated_ecology: ['feeder', 'senses'],
  loadbearing_memory: ['shell', 'senses'], heavy_frames: ['shell', 'extractor'], closed_ecologies: ['nursery', 'reef'],
};
const cognitionNeeded = d => (d.act || 1) >= 5 ? 7 : (d.act || 1) >= 4 ? 5 : (d.act || 1) >= 3 ? 3 : 2;
function experimentSite(s, sites, d) {
  const apparatus = EXPERIMENT_APPARATUS[d.id], lab = apparatus && apparatusSite(s, sites, apparatus);
  return lab && (d.id !== 'cultivated_ecology' || lab.regen > 0 || distributedBodyOperatingCount(s,lab,'reef') > 0) ? lab : null;
}
/** Paid notes and source permissions are historical. Only the live apparatus
 * needed to execute the chosen research method is a continuing obligation. */
export function discoveryOperatingReason(s, project, api = {}) {
  if (project?.kind !== 'research') return '';
  const id = project.provenance?.routeId, d = byId(DEFINITIONS, project.target);
  if (!d || !['innovate-laboratory', 'innovate-field', 'innovate-network', 'study-experiment'].includes(id)) return '';
  const sites = commanded(s, api), brains = sites.filter(site => living(site) && cognitive(s,site) > 0);
  if (id === 'study-experiment') {
    if (!experimentSite(s, sites, d)) return 'Wake the controlled experiment’s supporting apparatus together at a living body you command.';
    return brains.some(site => cognitive(s,site) >= 2) ? '' : 'Wake a commanded nerve chamber to continue interpreting this experiment.';
  }
  if (brains.reduce((n,site) => n + cognitive(s,site), 0) < cognitionNeeded(d)) return 'Wake enough commanded cognition to continue this research.';
  if (id === 'innovate-network' && brains.length < 2) return 'Keep awake cognition at two distinct commanded bodies to continue this network research.';
  return '';
}


function studyRoutes(s, d, sites) {
  const routes = [], field = fieldSite(s, sites, d);
  if (FIELD_SITES[d.id]) routes.push(route(d, 'study-field', 'Study a situated field source', [requirement('field', fieldSourceLabel(s,d), field)], field ? [siteEvidence(field), evidence('organ', 'senses', 'Local listening tissue')] : [], .75, .8));
  if (d.id === 'language') {
    // Recurring encounters replaced the old singular visitor, not the knowledge
    // obtainable by observing a real person. Merely scheduling a hunt is not contact.
    const observed=(s.communityHunting?.cases||[]).find(c=>c.observed||Number.isFinite(c.choiceAt)),
      archived=(s.communityHunting?.resolvedArchive?.buckets||[]).find(c=>c.cases>0),
      source=observed||archived,met=s.flags?.encounter||source;
    const community=source&&byId(s.sites,source.communityId);
    routes.push(route(d, 'study-encounter', 'Study the visitors’ sounds and gestures',
      [requirement('encounter', 'Complete observation of a nearby human route or meet its visitors. A situated inhabited field source is another option.', met)],
      met?[evidence('encounter','visitor',source?`Observed visitors${community?' from '+community.name:''}`:s.flags?.visitorLost?'The first visitor’s last encounter':'The first visitor’s sounds and gestures'),...(source&&community?[siteEvidence(community)]:[])]:[]));
  }
  else if (d.id === 'cartography') {
    const agreement = (s.governance?.agreements || []).find(a => a.kind === 'access' && a.status === 'active' && a.participants?.some(id => s.campaign?.factions?.[id]?.treaty));
    routes.push(route(d, 'study-agreement', 'Study exchanged institutional maps', [requirement('agreement', 'Maintain a real civic access agreement to exchange maps, or establish a local field station.', agreement)], agreement ? [evidence('agreement', agreement.id, 'Maps exchanged under an active access agreement')] : []));
  } else if (d.id === 'reciprocal_inheritance') {
    const contact = s.motherContact === true && ['contact', 'demands', 'intervention'].includes(s.late?.mother?.stage);
    routes.push(route(d, 'study-contact', 'Study Mother’s actual terms', [requirement('contact', 'Hear Mother’s first actual contact and proposed terms. A distant echo alone is not an agreement to examine.', contact)], contact ? [evidence('encounter', 'mother', 'Mother’s contact and proposed terms')] : []));
    // The encoded instructions are a second concrete artifact; study is possible
    // even after refusing contact, without interpreting knowledge as obedience.
    const artifact = s.discoveries?.includes('lineage_memory');
    routes.push(route(d, 'study-artifact', 'Compare the recovered instructions', [requirement('artifact', 'Recover The instructions beneath the dream to examine an actual inherited text.', artifact)], artifact ? [evidence('discovery', 'lineage_memory', 'Recovered lineage instructions')] : [], 1.2, 1.2, 1));
  } else {
    const apparatus = EXPERIMENT_APPARATUS[d.id], suitable = experimentSite(s, sites, d), lab = suitable;
    if (apparatus) routes.push(route(d, 'study-experiment', 'Study a controlled living experiment', [
      requirement('apparatus', `Operate ${apparatus.join(' + ')} together at one site you command${d.id === 'cultivated_ecology' ? ' with actual ecological regeneration' : ''}.`, suitable),
      requirement('cognition', 'Keep a living nerve chamber under your own direction to interpret the experiment.', sites.some(site => living(site) && cognitive(s,site) >= 2)),
    ], suitable ? [siteEvidence(lab), ...apparatus.map(id => evidence('organ', id, id))] : [], 1.25, 1.3, 1));
  }
  return routes;
}

/** Pure quote. The caller still checks existing act/prerequisites and project
 * affordability, then calls its existing payment/start function exactly once.
 * Explicit route choices are never silently replaced with a different price. */
export function discoveryPlan(s, d, api = {}, routeId = null) {
  if (!d || !byId(DEFINITIONS, d.id)) return { reason: 'Unknown pattern.', routes: [], available: false };
  if (PLANETARY_DEVELOPMENT_DISCOVERIES.some(x=>x.id===d.id)&&api.planetaryDevelopmentDiscoveryPlan) return api.planetaryDevelopmentDiscoveryPlan(s,d.id);
  const sites = commanded(s, api), category = categoryOf(d), routes = [];
  if (category === 'REMEMBER') {
    const core = sites.find(site => living(site) && (site.core || site.organs?.heart > 0 || site.organs?.stellar_heart > 0));
    routes.push(route(d, 'remember-tissue', 'Read the inherited pattern in living core tissue', [requirement('core', 'Keep a living core or reserve heart under your own direction.', core)], core ? [siteEvidence(core), evidence('inheritance', 'seed', 'Inherited seed tissue')] : [], .85, .85));
    const ridge = sites.find(site => site.id === 'ridge' && living(site) && distributedBodyOperatingCount(s,site,'senses') > 0), contact = s.flags?.echo || s.motherContact;
    routes.push(route(d, 'remember-signal', 'Compare inherited tissue with a received lineage signal', [requirement('core', 'Keep a living core or reserve heart under your own direction.', core), requirement('signal', 'Listen on a ridge you command or receive an actual lineage echo.', ridge || contact)], core && (ridge || contact) ? [siteEvidence(core), ridge ? siteEvidence(ridge) : evidence('encounter', 'lineage-signal', 'A received lineage signal')] : [], .7, .7));
  } else if (category === 'STUDY') routes.push(...studyRoutes(s, d, sites));
  else {
    const brains = sites.filter(site => living(site) && cognitive(s,site) > 0), capacity = brains.reduce((sum, site) => sum + cognitive(s,site), 0);
    const need = cognitionNeeded(d);
    const thinking = requirement('cognition', `Maintain ${need} cognitive capacity in anatomy you command (${capacity} available; nerve chamber 2, deep chamber 6, relay 3).`, capacity >= need);
    routes.push(route(d, 'innovate-laboratory', 'Invent through deliberate cognitive work', [thinking], brains.map(siteEvidence), 1.2, 1.2, 1));
    const field = fieldSite(s, sites, d);
    if (FIELD_SITES[d.id]) routes.push(route(d, 'innovate-field', 'Invent from a situated living model', [thinking, requirement('field', fieldSourceLabel(s,d), field)], field ? [...brains.map(siteEvidence), siteEvidence(field)].filter((x, i, a) => a.findIndex(y => y.kind === x.kind && y.id === x.id) === i) : [], .9, 1, 1));
    routes.push(route(d, 'innovate-network', 'Compare independent experiments across your own body', [thinking, requirement('network', 'Maintain living cognition at two distinct sites under your direction. A daughter’s cognition remains hers.', brains.length >= 2)], brains.map(siteEvidence), 1, .85, 2));
  }
  for(const method of routes)if(method.id.endsWith('-field'))method.candidateSites=(FIELD_SITES[d.id]||[]).map(id=>({id,name:byId(s.sites,id)?.name||id}));
  const selected = routeId ? byId(routes, routeId) : [...routes].filter(r => r.available).sort((a, b) => a.cost - b.cost || a.duration - b.duration)[0] || routes[0];
  const reason = !selected ? 'Choose a valid research route.' : selected.reason;
  return { ...d, category, baseCost: d.cost, baseDuration: d.duration, discoveryId: d.id, routes,
    routeId: selected?.id || null, routeLabel: selected?.label || '', sources: selected?.sources || [], requirements: selected?.requirements || [],
    cost: selected?.cost ?? d.cost, duration: selected?.duration ?? d.duration, attention: selected?.attention ?? d.attention, energy: selected?.energy ?? d.energy,
    available: !!selected?.available, reason, earned: !!s.discoveries?.includes(d.id),
    provenance: structuredClone(s.origins?.discoveries.find(record => record.discoveryId === d.id) || null) };
}

/** Called only after the engine has paid and inserted this exact project. */
export function recordDiscoveryStart(s, project, plan) {
  if (!s.origins || !s.projects?.includes(project) || project.kind !== 'research' || project.provenance || !plan?.available || project.target !== plan.discoveryId ||
      ['cost', 'duration', 'attention', 'energy'].some(key => project[key] !== plan[key])) return false;
  project.provenance = { discoveryId: project.target, routeId: plan.routeId, category: plan.category,
    sources: structuredClone(plan.sources), startedAt: s.elapsed, cost: project.cost, duration: project.duration, attention: project.attention, energy: project.energy };
  return true;
}

/** Captured field notes are portable knowledge, not a continuing claim over the
 * source site. Its later loss never erases an already paid or earned discovery. */
export function recordDiscoveryComplete(s, project) {
  if (!s.origins || !project.provenance || project.kind !== 'research' || project.progress + 1e-8 < project.duration || !s.discoveries?.includes(project.target) || s.origins.discoveries.some(record => record.discoveryId === project.target)) return false;
  s.origins.discoveries.push({ ...structuredClone(project.provenance), completedAt: s.elapsed });
  return true;
}

const ROUTES = {
  REMEMBER: ['remember-tissue', 'remember-signal'],
  STUDY: ['study-field', 'study-encounter', 'study-agreement', 'study-contact', 'study-artifact', 'study-experiment'],
  INNOVATE: ['innovate-laboratory', 'innovate-field', 'innovate-network'],
};
function restoreRecord(raw, s, completed = false) {
  const fail = () => { throw new Error('The discovery source record is malformed.'); };
  const keys = ['discoveryId', 'routeId', 'category', 'sources', 'startedAt', 'cost', 'duration', 'attention', 'energy', ...(completed ? ['completedAt'] : [])];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || Object.keys(raw).length !== keys.length || keys.some(key => !Object.hasOwn(raw, key))) fail();
  const definition = byId(DEFINITIONS, raw.discoveryId);
  if (!definition || categoryOf(definition) !== raw.category || !ROUTES[raw.category]?.includes(raw.routeId)) fail();
  const quoted = discoveryPlan(s, definition, {}, raw.routeId);
  if (!quoted.routeId || ['cost', 'duration', 'attention', 'energy'].some(key => raw[key] !== quoted[key])) fail();
  if (!Array.isArray(raw.sources) || !raw.sources.length || raw.sources.length > 100 || !finite(raw.startedAt) || raw.startedAt < 0 || raw.startedAt > s.elapsed) fail();
  for (const key of ['cost', 'duration', 'attention', 'energy']) if (!finite(raw[key]) || raw[key] < (key === 'energy' ? 0 : 1) || raw[key] > 1e7) fail();
  if (!Number.isInteger(raw.cost) || !Number.isInteger(raw.attention) || raw.attention > 10) fail();
  const sources = raw.sources.map(source => {
    if (!source || typeof source !== 'object' || Array.isArray(source) || Object.keys(source).length !== 3 || !['kind', 'id', 'label'].every(key => Object.hasOwn(source, key)) ||
        !['site', 'organ', 'encounter', 'agreement', 'discovery', 'inheritance'].includes(source.kind) || typeof source.id !== 'string' || !source.id || source.id.length > 100 || typeof source.label !== 'string' || !source.label || source.label.length > 250) fail();
    if (source.kind === 'site' && !byId(s.sites, source.id)) fail();
    if (source.kind === 'discovery' && !byId(DEFINITIONS, source.id)) fail();
    if (source.kind === 'organ' && !Object.hasOwn(s.sites[0]?.organs || {}, source.id)) fail();
    if (source.kind === 'encounter' && !['visitor', 'mother', 'lineage-signal'].includes(source.id)) fail();
    if (source.kind === 'inheritance' && source.id !== 'seed') fail();
    return { kind: source.kind, id: source.id, label: source.label };
  });
  if (new Set(sources.map(source => `${source.kind}:${source.id}`)).size !== sources.length) fail();
  if (completed && (!finite(raw.completedAt) || raw.completedAt < raw.startedAt || raw.completedAt > s.elapsed || !s.discoveries.includes(raw.discoveryId))) fail();
  return { discoveryId: raw.discoveryId, routeId: raw.routeId, category: raw.category, sources, startedAt: raw.startedAt, cost: raw.cost,
    duration: raw.duration, attention: raw.attention, energy: raw.energy, ...(completed ? { completedAt: raw.completedAt } : {}) };
}

/** Restore this after ordinary project validation; absence is legitimate for an
 * older, already funded project and must not demand a new source or second fee. */
export function restoreDiscoveryProvenance(raw, project, s) {
  if (raw === undefined) return undefined;
  const record = restoreRecord(raw, s);
  if (project.kind !== 'research' || project.target !== record.discoveryId || ['cost', 'duration', 'attention', 'energy'].some(key => project[key] !== record[key])) throw new Error('The funded discovery and its source record do not match.');
  return record;
}

/** Migration records only the default identity. It never reapplies initialization
 * or rewrites feedstock, geography, stores, cores, existing projects or knowledge. */
export function restoreOrigins(raw, s, legacy = false) {
  if (legacy) return createOrigins();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || Object.keys(raw).length !== 3 || raw.version !== 1 || !byId(ORIGINS, raw.id) || !Array.isArray(raw.discoveries) || raw.discoveries.length > DEFINITIONS.length) throw new Error('The birthplace memory is malformed.');
  const result = createOrigins(raw.id); result.discoveries = raw.discoveries.map(record => restoreRecord(record, s, true));
  if (new Set(result.discoveries.map(record => record.discoveryId)).size !== result.discoveries.length) throw new Error('A discovery has duplicate source records.');
  return result;
}

export function originsView(s) {
  const origin = byId(ORIGINS, s.origins?.id || 'hollow');
  return { ...origin, choices: ORIGINS.map(item => ({ ...item, ambientEnergy: byId(BASIN_SITES, item.siteId).baseEnergy,
    feedstock: byId(BASIN_SITES, item.siteId).feedstock, regeneration: byId(BASIN_SITES, item.siteId).regen })),
    discoveries: structuredClone(s.origins?.discoveries || []) };
}
