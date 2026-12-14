import { EARTH_SITES, earthSiteForState, earthDomainForState } from './earth-setting.js';
import { daughterAt, territorialAccess, landUseReason } from './governance.js';
import { distributedBodyOperatingCount } from './distributed-body.js';
import { BODY_SPECIALIZATIONS, lifeBodyWorkReason } from './life-body.js';
import { regionalProjectReason } from './regional-development.js';
import { hungerServicesWorkReason } from './hunger-services.js';
import { civicPowersJointOperatingReason, civicPowersProtectedExit } from './civic-powers.js';
import { PLANETARY_DEVELOPMENT_LIMITS as L, PLANETARY_DEVELOPMENT_DISCOVERIES as DISCOVERIES,
  PLANETARY_ADAPTATIONS as ADAPTATIONS, PLANETARY_UNDERTAKINGS as UNDERTAKINGS,
  PLANETARY_NATIVE_PROJECTS as PROJECTS } from './planetary-development-content.js';
export { PLANETARY_DEVELOPMENT_DISCOVERIES, PLANETARY_ADAPTATIONS, PLANETARY_UNDERTAKINGS, PLANETARY_NATIVE_PROJECTS } from './planetary-development-content.js';

const EPS = 1e-7, rows = x => Array.isArray(x) ? x : [], finite = x => typeof x === 'number' && Number.isFinite(x);
const at = (s, id) => rows(s.sites).find(t => t.id === (typeof id === 'string' ? id : id?.id));
const find = (xs, id) => rows(xs).find(x => x.id === id), now = s => s.elapsed || 0;
const model = s => s.planetaryDevelopment, receipts = s => rows(model(s)?.receipts);
const definition = r => find(PROJECTS, r.targetId), key = r => `${r.family}:${r.id}`;
const sum = xs => xs.reduce((a, b) => a + b, 0), unique = xs => [...new Set(xs)];
const good = (message = '', extra = {}) => ({ ok: true, message, ...extra }), bad = reason => ({ ok: false, reason, message: reason });
const live = r => ['building', 'active'].includes(r.status);
const baseEffects = () => ({ gatherMultiplier: 1, organMaintenanceMultiplier: 1, defenseMultiplier: 1, projectMultiplier: 1, transportMultiplier: 1, serviceDemandMultiplier: 1, relocationMultiplier: 1, regenMultiplier: 1, maintenance: 0 });
const permission = (s, t) => t?.owner ? rows(s.governance?.agreements).find(a => a.kind === 'land-permission' && a.status === 'active' && a.siteIds.includes(t.id) && a.participants.includes(t.owner) && a.rights.purpose === 'infrastructure') : null;
const commanded = (s, t) => t?.owned && t.discovered && !t.ruined && t.health > 0 && t.owner !== 'sibling' && !daughterAt(s, t);
function authorityReason(s, t, api = {}) {
  if (!commanded(s, t)) return 'Choose a living, discovered body under your own command.';
  return api.authorityReason?.(s, t) || (t.owner && !territorialAccess(s, t) && t.administration !== 'rule' ? 'Restore the actual local access agreement.' : '');
}
function boundReason(s, r, api = {}) {
  const t = at(s, r.siteId), why = authorityReason(s, t, api); if (why) return why;
  if ((t.owner || null) !== r.ownerId) return 'The original civic owner changed; this paid arrangement cannot silently transfer permission.';
  if (r.ownerId) {
    const a = find(s.governance?.agreements, r.permissionId);
    if (!a || !['active', 'completed'].includes(a.status) || a.kind !== 'land-permission' || !a.siteIds.includes(t.id) || !a.participants.includes(r.ownerId) || a.rights.purpose !== 'infrastructure') return 'The original infrastructure permission was withdrawn.';
  }
  return '';
}
const awake = (s, t, ids) => sum(ids.map(id => id === 'core' ? Number(!!t?.core) : distributedBodyOperatingCount(s, t, id)));
function adaptationReason(s, d, site) {
  if (d.unified) {
    if (!rows(s.hungerUnification?.tissues).some(b => b.siteId === site?.id && b.status === 'supported' && b.count > 0)) return 'Actually maintained living unified tissue must inhabit this body; knowledge or government alone is not anatomy.';
    if (!awake(s,site,['heart','stellar_heart','core']) || !awake(s,site,['conduit','relay','worldroot'])) return 'Maintain an operating heart and actual circulation organ for unified architecture.';
  }
  return awake(s, site, d.organs) > 0 ? '' : 'Keep an actual supporting organ installed and awake for this development.';
}
export function createPlanetaryDevelopment(s = {}) { return { version: 1, createdAt: now(s), serial: 0, receipts: [], research: [], departures: [] }; }

/** Snapshot only native owners. A reference grants neither another owner's
 * command nor a claim over its reserves. Canonical keys prevent double-counting
 * a civic joint and the same underlying regional/institution asset. */
export function planetaryDevelopmentSource(s, ref) {
  if (!ref || typeof ref.id !== 'string' || typeof ref.family !== 'string') return null;
  let n, kind = '', siteIds = [], ownerIds = ['player'], capital = 0, areaKm2 = 0, domainId = null, people = 0, fromId = null, toId = null, assetKey = key(ref), reason = '', metrics = {};
  if (ref.family === 'regional') {
    n = find(s.regionalDevelopment?.projects, ref.id); if (!n) return null;
    kind = n.kind; siteIds = unique([n.siteId, ...rows(n.path)]); ownerIds.push(n.partnerId); capital = (n.paid?.player || 0) + (n.paid?.institution || 0);
    reason = n.status !== 'active' || n.progress !== n.duration || n.arrears > 0 || !(n.upkeepPaid > 0) ? 'The exact regional project is not completed and maintained.' : regionalProjectReason(s, n);
    metrics = { serviceSeconds: n.serviceSeconds || 0, upkeepPaid: n.upkeepPaid || 0 };
  } else if (ref.family === 'service') {
    n = find(s.hungerServices?.jobs, ref.id); if (!n) return null;
    kind = n.kind; siteIds = [n.siteId]; ownerIds = unique(['player', ...(n.ownerAtStart ? [n.ownerAtStart] : [])]); capital = n.cost;
    reason = n.status !== 'active' || !(n.paidUpkeep > 0) || !(n.serviceSeconds > 0) ? 'The exact environmental service must be paid and operating.' : hungerServicesWorkReason(s, n);
    metrics = { serviceSeconds: n.serviceSeconds || 0, processed: n.processed || 0, released: n.released || 0, paidUpkeep: n.paidUpkeep || 0 };
  } else if (ref.family === 'body') {
    n = find(s.lifeBody?.layouts, ref.id); if (!n) return null;
    const job = find(s.lifeBody?.jobs, ref.id), d = find(BODY_SPECIALIZATIONS, n.specializationId), t = at(s, n.siteId);
    kind = n.specializationId; siteIds = [n.siteId]; capital = n.cost;
    reason = !job || job.status !== 'completed' || job.cost !== n.cost || !d ? 'This arrangement lacks its exact completed native work receipt.' : lifeBodyWorkReason(s, job);
    if (!reason && d.needs.some(need => awake(s, t, need.ids) < need.amount)) reason = 'The supporting organs are asleep or absent.';
    if (!reason && rows(s.lifeBody?.jobs).some(j => j.status === 'building' && j.siteId === n.siteId && find(BODY_SPECIALIZATIONS, j.specializationId)?.tendency === d.tendency)) reason = 'The contributing body is being rebuilt.';
  } else if (ref.family === 'joint') {
    n = find(s.civicPowers?.joints, ref.id); if (!n) return null;
    kind = n.kind; siteIds = [n.siteId]; ownerIds = rows(n.shares).map(x => x.actorId); capital = sum(rows(n.shares).map(x => x.paid));
    assetKey = `${n.family}:${n.nativeId}`; reason = civicPowersJointOperatingReason(s, n);
    if (ownerIds.length < 2 || new Set(ownerIds).size !== ownerIds.length || rows(n.shares).some(x => !(x.paid > 0))) reason ||= 'Both original independent contributions must remain identifiable.';
  } else if (ref.family === 'domain') {
    n = find(s.hungerDomains?.jobs, ref.id); if (!n) return null;
    const d = earthDomainForState(s,n.domainId), t = at(s, n.siteId);
    kind = n.mode; siteIds = [n.siteId]; domainId = n.domainId; areaKm2 = n.affectedArea; capital = n.frontCapital;
    if (['steward', 'tribute'].includes(n.mode) && n.ownerAtStart) ownerIds.push(n.ownerAtStart);
    reason = !d || !d.gatewaySiteIds.includes(n.siteId) || !(n.affectedArea > 0) || n.affectedArea > d.areaKm2 || !(n.frontCapital > 0) || !n.effective || !(n.paidUpkeep > 0) || !['completed', 'returned'].includes(n.status) ? 'The named bounded tract lacks a completed, supplied native field commitment.' : authorityReason(s, t);
    if (!reason && (t.owner || null) !== n.ownerAtStart) reason = 'The field commitment lost its original gateway authority.';
    metrics = { maintainedSeconds: n.maintainedSeconds || 0, paidUpkeep: n.paidUpkeep || 0, convertedCapital: n.convertedCapital || 0, residentsLost: n.residentsLost || 0 };
  } else if (ref.family === 'charter') {
    n = find(s.civicPowers?.charters, ref.id); if (!n) return null;
    kind = n.government; siteIds = [n.siteId, n.exitId]; capital = n.setupPaid; ownerIds = unique(rows(n.members));
    reason = n.government !== 'dominion' || !civicPowersProtectedExit(s, n.authority?.civicId, n.siteId, n.exitId) ? 'A currently paid Dominion charter, supplied protection and an actual protected receiver are required.' : '';
  } else if (ref.family === 'vessel') {
    n = find(s.fleet?.vessels, ref.id); if (!n) return null;
    kind = n.role; siteIds = [n.body.siteId].filter(id => at(s, id)); ownerIds = [n.ownerId]; capital = n.body.capital;
    reason = !n.body.built || n.lostAt !== null || n.controllerId !== 'player' || n.ownerId !== 'player' || !(n.body.biomass > 0) ? 'Use an existing, provisioned vessel under its original player owner and command.' : '';
  } else if (ref.family === 'departure') {
    n = find(model(s)?.departures, ref.id); if (!n) return null;
    kind = 'voluntary-passage'; fromId = n.fromId; toId = n.toId; siteIds = [fromId, toId]; ownerIds = unique(['player', ...n.manifest.map(c => c.civicId).filter(Boolean)]); capital = 0; people = n.people;
    const v = find(s.fleet?.vessels, n.vesselId);
    reason = !v?.body.built || v.lostAt !== null ? 'The named departure vessel was lost.' : '';
    for (const original of n.manifest) {
      const c = find(s.settlements?.cohorts, original.id);
      if (!c || c.consent !== 'voluntary' || c.originId !== original.originId || c.civicId !== original.civicId || c.count !== original.count || !(c.location === 'ark' && c.vesselId === n.vesselId && (v?.body.voyage?.to === n.toId || !v?.body.voyage && v?.body.location === n.toId) || c.location === 'site' && c.siteId === n.toId && c.settledAt >= n.departedAt)) reason ||= 'The exact voluntary manifest no longer follows this destination; historical departure is retained, but current support cannot count it.';
    }
    metrics = { passagePaid: n.passagePaid, arrived: Number(n.arrivedAt !== null), landed: Number(!reason && n.manifest.every(x => find(s.settlements?.cohorts, x.id)?.location === 'site')) };
  } else return null;
  if (!siteIds.length || siteIds.some(id => !at(s, id)?.discovered)) reason ||= 'Only actually discovered contributor locations may be examined.';
  if (!finite(capital) || capital < 0 || !finite(areaKm2) || areaKm2 < 0 || !finite(people) || people < 0) reason ||= 'The native source has no finite material, territory or population account.';
  return { family: ref.family, id: ref.id, kind, assetKey, siteIds, ownerIds, capital, areaKm2, domainId, people, fromId, toId, metrics, reason, available: !reason };
}
function candidates(s, family) {
  const sources = { regional: s.regionalDevelopment?.projects, service: s.hungerServices?.jobs, body: s.lifeBody?.layouts, joint: s.civicPowers?.joints, domain: s.hungerDomains?.jobs, charter: s.civicPowers?.charters, vessel: s.fleet?.vessels, departure: model(s)?.departures };
  return rows(sources[family]).map(n => planetaryDevelopmentSource(s, { family, id: n.id })).filter(Boolean);
}
function proof(s, source, metrics = source.metrics) { return { family: source.family, id: source.id, siteIds: [...source.siteIds], observedAt: now(s), metrics: { ...metrics } }; }

/** Presentation of the exact same native evidence gates; never grants evidence.
 * Keep both metabolic counters at one location, and service counters on one job.
 * Unavailable historical work is labelled rather than counted as current proof. */
function discoveryEvidenceProgress(s, d) {
  const number = value => Number(value || 0).toLocaleString('en-US', { maximumFractionDigits: 2 });
  if (d.axis === 'metabolism') {
    const sites = rows(s.sites).filter(t => t.discovered && commanded(s, t) && s.livingPlanet?.regions?.[t.id]);
    sites.sort((a, b) => {
      const score = t => { const r = s.livingPlanet.regions[t.id]; return Math.min((r.harvested || 0) / 100, (r.regenerated || 0) / 20); };
      return score(b) - score(a);
    });
    const t = sites[0], r = t && s.livingPlanet.regions[t.id];
    return t ? `At ${t.name}: ${number(r.harvested)} / 100 harvested; ${number(r.regenerated)} / 20 renewed. Both must come from this same region.` : 'No observed commanded region has a recorded harvesting account.';
  }
  const family = { resilience: 'regional', coordination: 'joint', compatibility: 'service', mobility: 'departure' }[d.axis];
  const sources = candidates(s, family).filter(r => r.siteIds.every(id => at(s, id)?.discovered) && (d.axis !== 'resilience' || ['reconstruct', 'granary_commons'].includes(r.kind)));
  const qualifies = r => r.available && (d.axis !== 'compatibility' || r.metrics.processed > r.metrics.released && at(s, r.siteIds[0])?.population > 0);
  sources.sort((a, b) => Number(qualifies(b)) - Number(qualifies(a)) || (b.metrics.serviceSeconds || 0) - (a.metrics.serviceSeconds || 0));
  const r = sources[0];
  if (!r) return `0 qualifying recorded ${d.axis === 'compatibility' ? 'environmental services' : d.axis === 'resilience' ? 'recovery projects' : d.axis === 'coordination' ? 'shared assets' : 'voluntary departures'}; 1 required.`;
  const place = r.siteIds.map(id => at(s, id).name).join(' → ');
  if (d.axis === 'compatibility') return `At ${place}: ${number(r.metrics.serviceSeconds)} / 120 paid service seconds; ${number(r.metrics.processed)} processed, ${number(r.metrics.released)} released; ${number(r.metrics.paidUpkeep)} upkeep paid. Processed output must exceed released output. ${at(s, r.siteIds[0])?.population > 0 ? 'Inhabited location.' : 'An inhabited location is still required.'}${r.reason ? ` Not currently eligible: ${r.reason}` : ''}`;
  return `${sources.filter(qualifies).length} / 1 qualifying recorded sources. ${place}${r.reason ? `: ${r.reason}` : ': current operating evidence available.'}`;
}

/** Pure eligibility. Native research still pays every cost, reserves attention,
 * progresses work, grants the learned pattern and owns discovery provenance. */
export function planetaryDevelopmentDiscoveryPlan(s, discoveryOrId) {
  const d = find(DISCOVERIES, typeof discoveryOrId === 'string' ? discoveryOrId : discoveryOrId?.id);
  if (!d) return null;
  let evidence = [];
  if (d.axis === 'metabolism') {
    const t = rows(s.sites).find(t => commanded(s, t) && (s.livingPlanet?.regions?.[t.id]?.harvested || 0) >= 100 && (s.livingPlanet?.regions?.[t.id]?.regenerated || 0) >= 20);
    if (t) { const r = s.livingPlanet.regions[t.id]; evidence = [{ family: 'regional-observation', id: t.id, siteIds: [t.id], observedAt: now(s), metrics: { harvested: r.harvested, regenerated: r.regenerated } }]; }
  } else {
    const family = { resilience: 'regional', coordination: 'joint', compatibility: 'service', mobility: 'departure' }[d.axis];
    const r = candidates(s, family).find(r => r.available && (d.axis !== 'resilience' || ['reconstruct', 'granary_commons'].includes(r.kind)) && (d.axis !== 'compatibility' || r.metrics.serviceSeconds >= 120 && r.metrics.processed > r.metrics.released && at(s, r.siteIds[0])?.population > 0));
    if (r) evidence = [proof(s, r)];
  }
  const brains = rows(s.sites).filter(t => commanded(s, t) && awake(s, t, ['cortex', 'deepcortex', 'relay']) > 0);
  const requirements = [
    { id: 'record', label: 'Keep an initialized, bounded prospective development source record.', met: !!model(s) && model(s).research.length < L.proofs },
    { id: 'act', label: `Reach Act ${d.act}.`, met: (s.campaign?.act || 1) >= d.act },
    { id: 'patterns', label: `Learn ${d.requires.join(', ')}.`, met: d.requires.every(id => rows(s.discoveries).includes(id)) },
    { id: 'use', label: `${d.evidence} ${discoveryEvidenceProgress(s, d)}`, met: evidence.length > 0 },
    { id: 'cognition', label: 'Maintain actual awake cognition under your own direction.', met: brains.length > 0 },
  ];
  const reason = requirements.find(r => !r.met)?.label || '', sources = unique(evidence.flatMap(p => p.siteIds).concat(brains.map(t => t.id))).map(id => ({ kind: 'site', id, label: at(s, id).name }));
  const route = { id: 'innovate-laboratory', label: 'Develop from actual use and observation', category: 'INNOVATE', requirements, sources, cost: Math.ceil(d.cost * 1.2), duration: Math.ceil(d.duration * 1.2), attention: d.attention + 1, energy: d.energy, available: !reason, reason };
  return { ...d, ...route, id: d.id, discoveryId: d.id, routeId: route.id, routeLabel: route.label, routes: [route], baseCost: d.cost, baseDuration: d.duration, evidence, earned: rows(s.discoveries).includes(d.id) };
}
/** Called immediately after native research start. Captures durable quantitative
 * source references, never a free unlock or payment receipt for imaginary work. */
export function planetaryDevelopmentRecordResearch(s, project, plan) {
  if (!model(s) || !project || !rows(s.projects).includes(project) || project.kind !== 'research' || !plan?.available || project.target !== plan.discoveryId || !find(DISCOVERIES, project.target) || ['cost', 'duration', 'energy', 'attention'].some(k => project[k] !== plan[k]) || model(s).research.some(r => r.nativeId === project.id)) return false;
  const current = planetaryDevelopmentDiscoveryPlan(s, project.target);
  if (!current?.available || JSON.stringify(current.evidence) !== JSON.stringify(plan.evidence)) return false;
  if (model(s).research.length >= L.proofs) return false;
  model(s).research.push({ nativeId: project.id, discoveryId: project.target, startedAt: now(s), completedAt: null, status: 'building', evidence: structuredClone(plan.evidence) });
  return true;
}

function snapshot(source) { const { reason, available, ...rest } = source; return structuredClone(rest); }
function sourceReason(s, saved) {
  const current = planetaryDevelopmentSource(s, saved); if (!current) return 'An exact native contributor is no longer retained; no replacement is assumed.';
  if (current.reason) return current.reason;
  for (const k of ['assetKey', 'kind', 'domainId', 'fromId', 'toId']) if (current[k] !== saved[k]) return 'The contributor changed its original identity, purpose or location.';
  if (JSON.stringify(current.ownerIds) !== JSON.stringify(saved.ownerIds) || JSON.stringify(current.siteIds) !== JSON.stringify(saved.siteIds)) return 'The contributor changed its original owners or named support locations.';
  if (current.capital + EPS < saved.capital || current.areaKm2 + EPS < saved.areaKm2 || current.people !== saved.people) return 'The original finite contribution is no longer fully present.';
  return '';
}
function scope(s,sources) {
  const siteIds = unique(sources.flatMap(r => r.siteIds)).filter(id => EARTH_SITES[id]), domainAreas = {};
  for (const r of sources) if (r.domainId) domainAreas[r.domainId] = (domainAreas[r.domainId] || 0) + r.areaKm2;
  return { siteIds, namedFootprintKm2: sum(siteIds.map(id => earthSiteForState(s,id).areaKm2)), domainAreas, totalDomainKm2: sum(Object.values(domainAreas)), description: 'Only these named management footprints and distinct native remainder tracts are represented; no whole continent or planet is claimed.' };
}
function contributionReason(s, undertakingId, level, sources, historical = false) {
  if (!sources.length || sources.length > L.contributors) return `Name 1–${L.contributors} actual native contributors.`;
  if (new Set(sources.map(r => r.assetKey)).size !== sources.length) return 'A native asset cannot count twice through different ownership wrappers.';
  const cohorts = sources.filter(r => r.family === 'departure').flatMap(r => find(model(s)?.departures, r.id)?.manifest.map(c => c.id) || []);
  if (new Set(cohorts).size !== cohorts.length) return 'The same real people cannot count as multiple departures.';
  if (!historical) for (const r of sources) { const why = sourceReason(s, r); if (why) return `${r.family}:${r.id}: ${why}`; }
  const domains = sources.filter(r => r.family === 'domain'), bodies = sources.filter(r => r.family === 'body'), services = sources.filter(r => r.family === 'service'), joints = sources.filter(r => r.family === 'joint'), vessels = sources.filter(r => r.family === 'vessel'), departures = sources.filter(r => r.family === 'departure');
  const supported = new Set(sources.filter(r => ['body', 'service', 'regional', 'joint', 'charter'].includes(r.family)).flatMap(r => r.siteIds));
  const area = scope(s,sources);
  if (Object.entries(area.domainAreas).some(([id, amount]) => amount > earthDomainForState(s,id).areaKm2 + EPS)) return 'The contributions exceed the finite native domain budget.';
  if (undertakingId === 'ocean_network') {
    const tracts = domains.filter(r => r.domainId === 'ocean' && r.kind === 'steward'), gateways = unique(tracts.flatMap(r => r.siteIds));
    if (sources.some(r => r.family === 'domain' ? !tracts.includes(r) : !['body', 'service', 'joint', 'vessel'].includes(r.family) || r.siteIds.some(id => !gateways.includes(id)))) return 'Ocean contributors must belong to the named real ocean gateways and their paid vessels; unrelated regions do not acquire a network bonus.';
    if (gateways.length < level || tracts.some(r => !supported.has(r.siteIds[0])) || vessels.length < level) return `Maintain ${level} distinct ocean stewardship gateways, their real support assets, and ${level} paid provisioned vessels.`;
    if (level === 3 && sum(tracts.map(r => r.areaKm2)) < 10) return 'The third stage needs at least 10 km² of actual maintained ocean tracts.';
  } else if (undertakingId === 'continental_recovery') {
    const tracts = domains.filter(r => r.domainId !== 'ocean' && r.kind === 'steward'), regional = sources.filter(r => r.family === 'regional' && ['reconstruct', 'granary_commons', 'granary_canals', 'civic_catchments'].includes(r.kind));
    const recoverySites = new Set([...regional, ...tracts].flatMap(r => r.siteIds));
    if (sources.some(r => r.family === 'domain' ? !tracts.includes(r) : r.family === 'regional' ? !regional.includes(r) : !['body', 'service', 'joint'].includes(r.family) || r.siteIds.some(id => !recoverySites.has(id)))) return 'Every recovery contribution must support an actual named recovery district or continental stewardship gateway.';
    if (regional.length < level || unique(regional.map(r => r.siteIds[0])).length < level || !tracts.length || tracts.some(r => !supported.has(r.siteIds[0])) || !services.length) return `Maintain ${level} real recovery projects, an actual continental stewardship tract, and paid environmental service.`;
    if (level === 3 && sum(tracts.map(r => r.areaKm2)) < 100) return 'The third stage needs at least 100 km² of actual maintained continental stewardship.';
  } else if (undertakingId === 'tribute_belt') {
    const tracts = domains.filter(r => r.kind === 'tribute'), charters = sources.filter(r => r.family === 'charter');
    if (sources.some(r => !['domain', 'charter'].includes(r.family) || r.family === 'domain' && !tracts.includes(r) || r.family === 'charter' && !tracts.some(t => t.siteIds[0] === r.siteIds[0]))) return 'A tribute belt names only actual tribute tracts and their matching supplied protection charters.';
    if (tracts.length < level || unique(tracts.map(r => r.siteIds[0])).length < level || tracts.some(r => !charters.some(c => c.siteIds[0] === r.siteIds[0]))) return `Maintain ${level} distinct tribute gateways, each with its own supplied charter and protected exit.`;
  } else if (undertakingId === 'mass_departure') {
    const people = sum(departures.map(r => r.people)), endpoints = new Set(departures.flatMap(r => [r.fromId, r.toId]));
    if (sources.some(r => r.family !== 'departure' && (!['body', 'service', 'regional', 'joint'].includes(r.family) || r.siteIds.some(id => !endpoints.has(id))))) return 'Migration support must belong to the actual original homes and receiving destinations.';
    if (departures.length < level || unique(departures.map(r => find(model(s)?.departures, r.id)?.vesselId)).length < level || people < [1000, 10000, 100000][level - 1]) return `Provide ${level} distinct real vessel departures with at least ${[1000, 10000, 100000][level - 1].toLocaleString('en-US')} distinct voluntary people.`;
    if (departures.some(r => !supported.has(r.fromId) || !supported.has(r.toId))) return 'Name maintained native support at every original home and receiving destination; leaving does not erase earlier duties.';
    if (level === 3 && departures.some(r => !(historical ? r.metrics.landed : planetaryDevelopmentSource(s, r).metrics.landed))) return 'The third stage requires the exact people actually landed at their named destinations.';
  } else if (undertakingId === 'planetary_body') {
    const tracts = domains.filter(r => ['convert', 'steward'].includes(r.kind));
    if (sources.some(r => !['body', 'joint', 'domain'].includes(r.family) || r.family === 'domain' && !tracts.includes(r))) return 'The planetary body must assemble paid native body arrangements, shared assets and actual transformed or stewarded tracts.';
    if (bodies.length < level + 1 || unique(bodies.flatMap(r => r.siteIds)).length < level + 1 || !tracts.length || !joints.length) return `Maintain ${level + 1} separately located paid body arrangements, an actual transformed or stewarded tract, and a native shared asset with independent contributions.`;
    if (level === 3 && unique(bodies.flatMap(r => r.siteIds).map(id => EARTH_SITES[id]?.continent).filter(Boolean)).length < 3) return 'The third stage needs maintained bodily sites in three represented continents, not three labels on one region.';
  } else return 'Choose an authored undertaking.';
  return '';
}
function currentUndertaking(s, id) { return receipts(s).filter(r => r.kind === 'planetary-undertaking' && definition(r)?.undertakingId === id && live(r)).sort((a, b) => definition(b).level - definition(a).level)[0]; }
function impactReason(s, proposal, api) {
  if (typeof api.planetaryDevelopmentImpact !== 'function') return 'Preview the exact native maintenance, resident service and support consequences before committing this change.';
  const impact = api.planetaryDevelopmentImpact(s, proposal);
  if (!impact || !impact.before || !impact.after || ['before', 'after'].some(k => ['maintenanceFactor', 'service'].some(n => !finite(impact[k][n]) || impact[k][n] < 0 || impact[k][n] > 1))) return 'The native support preview is unavailable or invalid.';
  if (impact.reason) return impact.reason;
  if (impact.after.maintenanceFactor + EPS < impact.before.maintenanceFactor || impact.serviceRequired !== false && impact.after.service + EPS < impact.before.service) return 'This change would worsen maintained anatomy or existing resident services; fund support or make an actual protected departure first.';
  return '';
}
/** Read-only quote. A paid command always obtains a fresh native impact preview.
 * Views intentionally omit the preview hook rather than recursively forecasting. */
export function planetaryDevelopmentQuote(s, action, p = {}, api = {}) {
  if (!action.startsWith('planetary-development-')) return null;
  const t = at(s, p.siteId || s.selectedSite), m = model(s);
  let reason = !m ? 'Initialize the prospective development owner first.' : s.ending || s.event ? 'Resolve the current moment before a new planetary commitment.' : '', d, contributors = [], previousId = null;
  if (action === 'planetary-development-adapt') {
    d = find(ADAPTATIONS, p.id); if (!d) return bad('Choose an authored developmental arrangement.');
    const discovery = DISCOVERIES.find(x => x.axis === d.axis);
    reason ||= !rows(s.discoveries).includes(discovery.id) ? 'Complete the native use-based discovery first; eligibility alone grants no ability.' : '';
    reason ||= adaptationReason(s, d, t);
    const prior = receipts(s).find(r => r.siteId === t?.id && r.kind === 'planetary-adaptation' && live(r) && find(ADAPTATIONS, r.targetId)?.axis === d.axis);
    if (prior) { previousId = prior.id; if (prior.targetId === d.id) reason ||= 'This development is already installed or being built here.'; }
  } else if (action === 'planetary-development-undertake') {
    const u = find(UNDERTAKINGS, p.id); if (!u) return bad('Choose an authored planetary undertaking.');
    const previous = currentUndertaking(s, u.id), level = previous ? definition(previous).level + 1 : 1;
    d = find(PROJECTS, `${u.id}:${level}`); if (!d) return bad('The authored third stage is already present.');
    previousId = previous?.id || null;
    reason ||= previous?.status === 'building' ? 'Finish the already funded stage before starting another.' : '';
    reason ||= !rows(s.discoveries).includes(u.requires) || !rows(s.discoveries).includes('planetary_metabolism') ? 'Discover this undertaking and planetary metabolism first.' : '';
    if (!Array.isArray(p.contributors) || p.contributors.some(r => !r || Object.keys(r).sort().join() !== 'family,id')) return bad('Name exact native contributor families and IDs.');
    contributors = p.contributors.map(r => planetaryDevelopmentSource(s, r));
    if (contributors.some(r => !r)) return bad('Every contribution needs an existing source to pay it.');
    contributors = contributors.map(snapshot);
    reason ||= contributionReason(s, u.id, level, contributors);
    if (previous && previous.contributors.some(old => !contributors.some(r => r.assetKey === old.assetKey && key(r) === key(old)))) reason ||= 'A later stage must retain every earlier original contribution; withdraw the undertaking before renegotiating its membership.';
    if (!contributors.some(r => r.siteIds.includes(t?.id))) reason ||= 'Fund the coordination work at one of the named actual contributor locations.';
  } else if (action === 'planetary-development-retire') {
    const r = find(receipts(s), p.id); if (!r || r.status !== 'active') return bad('Choose an installed paid development or undertaking stage.');
    reason ||= boundReason(s, r, api);
    const rd = definition(r), affected = r.kind === 'planetary-undertaking' ? receipts(s).filter(x => x.kind === r.kind && definition(x)?.undertakingId === rd.undertakingId && live(x)) : [r];
    if (affected.some(x => x.status === 'building')) reason ||= 'Cancel the outstanding native funded work before withdrawing its installed foundation.';
    const loss = sum(affected.filter(x => x.status === 'active').map(x => x.paid));
    const proposal = { action, receiptId: r.id, siteId: r.siteId, targetId: r.targetId, contributors: [] };
    reason ||= impactReason(s, proposal, api);
    return { ok: !reason, reason, message: reason, action, payload: { id: r.id }, siteId: r.siteId, cost: 0, loss, affectedIds: affected.map(x => x.id), proposal, previewRequired: !api.planetaryDevelopmentImpact };
  } else return bad('Unknown planetary development action.');
  reason ||= authorityReason(s, t, api) || landUseReason(s, t, 'infrastructure');
  if (receipts(s).some(r => r.status === 'building' && r.siteId === t?.id)) reason ||= 'Finish or cancel this body’s existing funded planetary work first.';
  if (m && m.receipts.length >= L.receipts) reason ||= 'The bounded development receipt record is full.';
  if (!finite(t?.biomass) || t.biomass - d.cost < Math.max(0, t.reserve || 0) - EPS) reason ||= 'Pay from this exact local reserve while retaining its protected floor.';
  reason ||= api.projectReason?.(s, d.cost, t, d.attention) || '';
  const proposal = { action, siteId: t?.id || null, targetId: d.id, previousId, contributors };
  if (!reason) reason = impactReason(s, proposal, api);
  return { ...d, ok: !reason, reason, message: reason, action, payload: structuredClone(p), siteId: t?.id || null, previousId, contributors, ownerId: t?.owner || null, permissionId: permission(s, t)?.id || null, proposal, previewRequired: !api.planetaryDevelopmentImpact, ...(d.kind === 'planetary-undertaking' ? { scope: scope(s,contributors), commitment: find(UNDERTAKINGS, d.undertakingId).commitment } : {}) };
}

/** Commands use the ordinary native project owner for payment, work and refunds. */
export function planetaryDevelopmentAction(s, action, p = {}, api = {}) {
  if (!action.startsWith('planetary-development-')) return null;
  const q = planetaryDevelopmentQuote(s, action, p, api); if (!q?.ok) return q;
  const guard = api.planetaryDevelopmentGuard?.(s, action, p) || ''; if (guard) return bad(guard);
  if (action === 'planetary-development-retire') {
    const r = find(receipts(s), p.id), d = definition(r);
    // Decommissioning a prerequisite also withdraws its later paid stages. It
    // never terminates another owner's regional asset, passage, charter or title.
    const ended = d.kind === 'planetary-undertaking' ? receipts(s).filter(x => x.kind === d.kind && definition(x)?.undertakingId === d.undertakingId && live(x)) : [r];
    if (ended.some(x => x.status === 'building')) return bad('Cancel the outstanding native funded work before withdrawing its installed foundation.');
    const loss = sum(ended.map(x => x.paid));
    for (const x of ended) { x.status = 'retired'; x.endedAt = now(s); }
    s.stats.lost += loss;
    return good('Paid coordination tissue is retired without a refund. Native contributors, people, contracts and independent ownership remain.', { loss });
  }
  if (api.planetaryDevelopmentNativeReady !== true || typeof api.start !== 'function') return bad('The native project registration, completion and cancellation hooks must be installed before spending material.');
  const kind = action === 'planetary-development-adapt' ? 'planetary-adaptation' : 'planetary-undertaking', before = new Set(rows(s.projects).map(x => x.id));
  const result = api.start(s, kind, q.id, q.name, q.cost, q.duration, at(s, q.siteId), q.attention, q.energy);
  if (!result?.ok) return result || bad('The native project owner could not start this work.');
  const added = rows(s.projects).filter(x => !before.has(x.id));
  if (added.length !== 1 || added[0].kind !== kind || added[0].target !== q.id || added[0].siteId !== q.siteId || ['cost', 'duration', 'attention', 'energy'].some(k => added[0][k] !== q[k])) throw new Error('Planetary development requires the exact newly paid native project receipt.');
  const r = { id: `development-${++model(s).serial}`, kind, targetId: q.id, siteId: q.siteId, nativeId: added[0].id, ownerId: q.ownerId, permissionId: q.permissionId, paid: q.cost, startedAt: now(s), completedAt: null, endedAt: null, status: 'building', previousId: q.previousId, contributors: q.contributors };
  model(s).receipts.push(r);
  return good('The exact local reserve funded ordinary native work. No stage benefit is available before it completes.', { receiptId: r.id, nativeId: r.nativeId });
}

function receiptReason(s, r, api = {}) {
  const d = definition(r); if (!d) return 'This receipt has no authored native work definition.';
  const why = boundReason(s, r, api); if (why) return why;
  if (d.kind === 'planetary-adaptation') return adaptationReason(s, d, at(s, r.siteId));
  const prior = r.previousId && find(receipts(s), r.previousId);
  if (r.previousId && prior?.status !== 'active') return 'The undertaking’s original preceding stage is no longer installed.';
  return contributionReason(s, d.undertakingId, d.level, r.contributors);
}
/** Canonical installed-receipt operating contract for downstream native owners.
 * Resolves the exact original authority and permission, not substitute access. */
export function planetaryDevelopmentOperatingReceipt(s, receiptId) {
 const r=receipts(s).find(r=>r.id===receiptId);
 return r?.status==='active'&&!receipts(s).some(j=>j.status==='building'&&j.previousId===r.id)&&!receiptReason(s,r)?r:null;
}
export function planetaryDevelopmentProjectReason(s, project, api = {}) {
  if (!['planetary-adaptation', 'planetary-undertaking'].includes(project.kind)) return '';
  const r = receipts(s).find(r => r.nativeId === project.id && r.status === 'building'), d = r && definition(r);
  if (!r || !d || project.kind !== r.kind || project.target !== r.targetId || project.siteId !== r.siteId || ['cost', 'duration', 'attention', 'energy'].some(k => project[k] !== d[k])) return 'The funded native work and its exact development receipt do not match.';
  return receiptReason(s, r, api);
}
/** Native work must call this before accepting completion. It never advances
 * time, debits payment, inserts a discovery or changes the native project list. */
export function planetaryDevelopmentComplete(s, project, api = {}) {
  if (project.kind === 'research') {
    const r = rows(model(s)?.research).find(r => r.nativeId === project.id && r.status === 'building');
    if (!r) return null;
    if (project.progress + EPS < project.duration || !rows(s.discoveries).includes(r.discoveryId)) return bad('Native paid research has not completed.');
    r.status = 'completed'; r.completedAt = now(s); return good();
  }
  if (!['planetary-adaptation', 'planetary-undertaking'].includes(project.kind)) return null;
  const reason = planetaryDevelopmentProjectReason(s, project, api); if (reason) return bad(reason);
  if (project.progress + EPS < project.duration) return bad('Finish the actually allocated native work first.');
  const r = receipts(s).find(r => r.nativeId === project.id);
  // A later completion gets a fresh support review, so sleeping anatomy or an
  // intervening new resident contract cannot be bypassed by an earlier quote.
  const proposal = { action: 'complete', receiptId: r.id, siteId: r.siteId, targetId: r.targetId, previousId: r.previousId, contributors: r.contributors };
  const why = impactReason(s, proposal, api); if (why) return bad(why);
  if (r.kind === 'planetary-adaptation' && r.previousId) {
    const old = find(receipts(s), r.previousId);
    if (old?.status !== 'active') return bad('The original arrangement changed while its replacement was being built.');
    old.status = 'retired'; old.endedAt = now(s); s.stats.lost += old.paid;
  }
  r.status = 'active'; r.completedAt = now(s);
  return good('Paid development becomes operational while every named original commitment is maintained.');
}
/** Call from the native cancel/loss owner before it removes unfinished work.
 * That owner alone handles refund/spent work. Installed capital is not included. */
export function planetaryDevelopmentCancel(s, project, lost = false) {
  const r = receipts(s).find(r => r.nativeId === project.id && r.status === 'building');
  if (r) { r.status = lost ? 'lost' : 'cancelled'; r.endedAt = now(s); return true; }
  const research = rows(model(s)?.research).find(r => r.nativeId === project.id && r.status === 'building');
  if (research) { research.status = 'cancelled'; return true; }
  return false;
}
export function planetaryDevelopmentHeldMaterial(s) { return sum(receipts(s).filter(r => r.status === 'active').map(r => r.paid)); }
export function planetaryDevelopmentLoseSite(s, siteId) {
  const ended = receipts(s).filter(r => r.siteId === siteId && r.status === 'active'), lost = sum(ended.map(r => r.paid));
  for (const r of ended) { r.status = 'lost'; r.endedAt = now(s); }
  if (lost) s.stats.lost += lost;
  return lost;
}
/** Native upkeep, finite gathering, work, freight, defense and habitat owners
 * consume these multipliers once. No tick grants output or ages a new timer. */
export function planetaryDevelopmentEffects(s, site) {
  const t = at(s, site), result = baseEffects(); if (!t) return result;
  const active = receipts(s).filter(r => r.status === 'active');
  for (const r of active) {
    const d = definition(r);
    if (r.siteId === t.id && commanded(s, t)) result.maintenance += d.upkeep;
    if (receiptReason(s, r)) continue;
    if (r.kind === 'planetary-adaptation') {
      if (r.siteId !== t.id || receipts(s).some(j => j.status === 'building' && j.previousId === r.id)) continue;
      for (const [k, value] of Object.entries(d.effects)) result[k] *= value;
    } else {
      if (!r.contributors.some(c => c.siteIds.includes(t.id))) continue;
      // Highest currently viable stage only, never three stacked rewards for
      // the same contribution. Lower maintained stages remain useful on failure.
      if (active.some(other => other.kind === r.kind && definition(other)?.undertakingId === d.undertakingId && definition(other).level > d.level && !receiptReason(s, other))) continue;
      result[d.effect] *= d.amount;
    }
  }
  return result;
}
/** Protective extraction ceilings survive an unpaid or suspended stage until
 * explicit withdrawal. This narrows player harvest only, never human rights. */
export function planetaryDevelopmentHarvestFactor(s, site) {
  const id = typeof site === 'string' ? site : site?.id;
  return receipts(s).filter(r => r.status === 'active' && r.kind === 'planetary-undertaking' && r.contributors.some(c => c.siteIds.includes(id))).reduce((n, r) => Math.min(n, find(UNDERTAKINGS, definition(r).undertakingId).harvestCap), 1);
}
export function planetaryDevelopmentDecisionReason(s, action, p = {}) {
  // A commitment cannot be used as a pretext to stop protected evacuation or an
  // independent owner's withdrawal. Their departure simply suspends benefits.
  const destructive = action === 'life-hunger-domain-start' && ['harvest', 'convert'].includes(p.mode) || ['dominion-consume', 'life-hunger-biosphere-convert', 'life-hunger-swarm-convert', 'life-hunger-swarm-harvest', 'life-hunger-marine-harvest', 'life-hunger-marine-convert'].includes(action);
  if (!destructive) return '';
  const protectedRows = receipts(s).filter(r => r.status === 'active' && r.kind === 'planetary-undertaking' && ['ocean_network', 'continental_recovery'].includes(definition(r)?.undertakingId));
  return protectedRows.some(r => r.contributors.some(c => c.siteIds.includes(p.siteId || s.selectedSite) || c.domainId && c.domainId === p.domainId)) ? 'An explicit recovery commitment protects this named contribution. Withdraw its planetary coordination openly first; native story and civic promises still apply afterward.' : '';
}

/** Prospective durable receipt, taken only while the exact just-paid native
 * departure event and zero-progress voyage coexist. Never reconstruct old
 * passengers from aggregate counters or infer departure from a selected flag. */
export function planetaryDevelopmentRecordDeparture(s, vesselId, eventId) {
  const m = model(s), v = find(s.fleet?.vessels, vesselId), h = find(s.fleet?.history, eventId), trip = v?.body.voyage;
  if (!m || !v || !h || m.departures.length >= L.departures || m.departures.some(r => r.eventId === eventId) || h.kind !== 'departed' || h.vesselId !== vesselId || h.actorId !== v.ownerId || v.ownerId !== 'player' || v.controllerId !== 'player' || h.time !== now(s) || !trip || trip.progress !== 0 || trip.cost <= 0 || h.amount !== trip.cost || h.targetId !== trip.to || h.siteId !== trip.from || !at(s, trip.from) || !at(s, trip.to)) return false;
  const manifest = rows(s.settlements?.cohorts).filter(c => c.location === 'ark' && (c.vesselId || 'vessel-1') === vesselId);
  if (!manifest.length || manifest.length > L.manifest || new Set(manifest.map(c => c.id)).size !== manifest.length || manifest.some(c => c.consent !== 'voluntary' || !at(s, c.originId) || !Number.isSafeInteger(c.count) || c.count <= 0) || sum(manifest.map(c => c.count)) !== v.body.passengers) return false;
  const r = { id: `departure-${++m.serial}`, eventId, vesselId, ownerId: v.ownerId, fromId: trip.from, toId: trip.to, departedAt: now(s), arrivedAt: null, arrivalEventId: null, passagePaid: trip.cost, people: v.body.passengers,
    manifest: manifest.map(c => ({ id: c.id, originId: c.originId, civicId: c.civicId || null, consent: c.consent, count: c.count })) };
  m.departures.push(r); return r.id;
}
export function planetaryDevelopmentRecordArrival(s, vesselId, eventId) {
  const v = find(s.fleet?.vessels, vesselId), h = find(s.fleet?.history, eventId);
  if (!v?.body.built || v.body.voyage || !h || h.kind !== 'arrived' || h.vesselId !== vesselId || h.time !== now(s) || h.targetId !== v.body.location) return false;
  const r = rows(model(s)?.departures).filter(r => r.vesselId === vesselId && r.toId === h.targetId && r.arrivedAt === null && r.departedAt <= h.time).at(-1);
  if (!r || planetaryDevelopmentSource(s, { family: 'departure', id: r.id })?.reason) return false;
  r.arrivedAt = now(s); r.arrivalEventId = eventId; return true;
}

/** Pure hypothetical state for explicit native impact previews only. Native
 * resources, anatomy, residents and queues remain untouched and shared read-only. */
export function planetaryDevelopmentCandidate(s, proposal) {
  const candidate = { ...s, planetaryDevelopment: structuredClone(model(s)) }, m = model(candidate), d = find(PROJECTS, proposal.targetId);
  if (!m || !d) return candidate;
  if (proposal.action === 'planetary-development-retire') {
    const r = find(m.receipts, proposal.receiptId);
    if (r?.kind === 'planetary-undertaking') { for (const x of m.receipts) if (x.kind === r.kind && definition(x)?.undertakingId === d.undertakingId) x.status = 'retired'; }
    else if (r) r.status = 'retired';
    return candidate;
  }
  const prior = find(m.receipts, proposal.previousId);
  if (d.kind === 'planetary-adaptation' && prior) prior.status = 'retired';
  const existing = find(m.receipts, proposal.receiptId);
  if (existing) existing.status = 'active';
  else { const t = at(s, proposal.siteId); m.receipts.push({ id: 'preview', nativeId: 'preview', targetId: d.id, kind: d.kind, siteId: t.id, ownerId: t.owner || null, permissionId: permission(s, t)?.id || null, paid: d.cost, previousId: proposal.previousId || null, contributors: structuredClone(proposal.contributors || []), status: 'active' }); }
  return candidate;
}
export function planetaryDevelopmentView(s, api = {}) {
  const m = model(s); if (!m) return { visible: false, discoveries: [], adaptations: [], undertakings: [], receipts: [], sources: [], departures: [] };
  const pureApi = { ...api }; delete pureApi.planetaryDevelopmentImpact;
  return { visible: (s.campaign?.act || 1) >= 3, discoveries: DISCOVERIES.map(d => planetaryDevelopmentDiscoveryPlan(s, d)),
    adaptations: ADAPTATIONS.map(d => ({ ...d, discoveryId: DISCOVERIES.find(x => x.axis === d.axis).id, quote: planetaryDevelopmentQuote(s, 'planetary-development-adapt', { id: d.id, siteId: s.selectedSite }, pureApi) })),
    undertakings: UNDERTAKINGS.map(u => ({ ...u, currentLevel: definition(currentUndertaking(s, u.id) || {})?.level || 0, sourceFamilies: ['regional', 'service', 'body', 'joint', 'domain', 'charter', 'vessel', 'departure'] })),
    receipts: receipts(s).map(r => ({ ...structuredClone(r), name: definition(r).name, operatingReason: live(r) ? receiptReason(s, r, api) : r.status, nativeProject: structuredClone(find(s.projects, r.nativeId) || null), ...(r.kind === 'planetary-undertaking' ? { scope: scope(s,r.contributors) } : {}) })),
    sources: ['regional', 'service', 'body', 'joint', 'domain', 'charter', 'vessel', 'departure'].flatMap(family => candidates(s, family)), departures: structuredClone(m.departures), heldMaterial: planetaryDevelopmentHeldMaterial(s) };
}

/** Restore after all native source owners and ordinary projects. Missing legacy
 * state is empty/prospective. Current saves require this property at the outer
 * schema gate; null, partial records and inferred achievements are never migration. */
export function restorePlanetaryDevelopment(raw, s) {
  if (raw === undefined) {
    if (rows(s.discoveries).some(id => find(DISCOVERIES, id)) || rows(s.projects).some(p => ['planetary-adaptation', 'planetary-undertaking'].includes(p.kind) || p.kind === 'research' && find(DISCOVERIES, p.target))) throw new Error('Legacy memory cannot contain unrecorded planetary development achievements.');
    return createPlanetaryDevelopment(s);
  }
  const fail = () => { throw new Error('The planetary development memory is malformed.'); };
  const shape = (x, keys) => { if (!x || typeof x !== 'object' || Array.isArray(x) || Object.keys(x).sort().join() !== keys.split(' ').filter(Boolean).sort().join()) fail(); };
  const number = (x, max = 1e12, min = 0) => { if (!finite(x) || x < min || x > max) fail(); };
  const string = (x, max = 120) => { if (typeof x !== 'string' || !x || x.length > max) fail(); };
  const list = (x, max) => { if (!Array.isArray(x) || x.length > max) fail(); };
  const timestamp = (x, min = raw.createdAt) => number(x, now(s), min);
  const actor = x => { if (x !== 'player' && !s.campaign?.factions?.[x] && !rows(s.campaign?.daughters).some(d => d.id === x)) fail(); };
  const site = x => { if (!at(s, x)) fail(); };
  const ids = new Set(), nativeIds = new Set();
  const identity = (x, prefix) => { string(x); if (!new RegExp(`^${prefix}-[1-9]\\d*$`).test(x) || Number(x.split('-').at(-1)) > raw.serial || ids.has(x)) fail(); ids.add(x); };
  const nativeIdentity = x => { string(x); if (!/^p[1-9]\d*$/.test(x) || Number(x.slice(1)) > s.serial || nativeIds.has(x)) fail(); nativeIds.add(x); };
  shape(raw, 'version createdAt serial receipts research departures');
  if (raw.version !== 1 || !Number.isSafeInteger(raw.serial)) fail(); number(raw.serial, 1e9); timestamp(raw.createdAt, 0);
  list(raw.receipts, L.receipts); list(raw.research, L.proofs); list(raw.departures, L.departures);
  const candidate = { ...s, planetaryDevelopment: structuredClone(raw) };
  const events = new Set();
  for (const r of raw.departures) {
    shape(r, 'id eventId vesselId ownerId fromId toId departedAt arrivedAt arrivalEventId passagePaid people manifest');
    identity(r.id, 'departure'); string(r.eventId); string(r.vesselId); const v = find(s.fleet?.vessels, r.vesselId); if (!v || r.ownerId !== 'player') fail();
    if (!/^fleet-event-[1-9]\d*$/.test(r.eventId) || events.has(r.eventId)) fail(); events.add(r.eventId);
    site(r.fromId); site(r.toId); if (r.fromId === r.toId) fail(); timestamp(r.departedAt); if (r.arrivedAt !== null) timestamp(r.arrivedAt, r.departedAt);
    if ((r.arrivedAt === null) !== (r.arrivalEventId === null)) fail();
    if (r.arrivalEventId !== null) { string(r.arrivalEventId); if (!/^fleet-event-[1-9]\d*$/.test(r.arrivalEventId) || events.has(r.arrivalEventId)) fail(); events.add(r.arrivalEventId); }
    if (![100, 180, 220].includes(r.passagePaid)) fail();
    if (!Number.isSafeInteger(r.people)) fail(); number(r.people, 3000000, 1); list(r.manifest, L.manifest); if (!r.manifest.length) fail();
    const cohorts = new Set();
    for (const c of r.manifest) {
      shape(c, 'id originId civicId consent count'); string(c.id); site(c.originId); if (c.civicId !== null) actor(c.civicId);
      if (cohorts.has(c.id) || c.consent !== 'voluntary' || !Number.isSafeInteger(c.count)) fail(); cohorts.add(c.id); number(c.count, 3000000, 1);
      // The original cohort may subsequently split, move or die. The immutable
      // recorded census survives; it supplies no current population or benefit.
      const current = find(s.settlements?.cohorts, c.id);
      if (current && (current.originId !== c.originId || current.civicId !== c.civicId || current.consent !== c.consent)) fail();
    }
    if (sum(r.manifest.map(c => c.count)) !== r.people) fail();
    const h = find(s.fleet?.history, r.eventId);
    if (h && (h.kind !== 'departed' || h.vesselId !== r.vesselId || h.siteId !== r.fromId || h.targetId !== r.toId || h.time !== r.departedAt || h.amount !== r.passagePaid)) fail();
    const arrival = find(s.fleet?.history, r.arrivalEventId);
    if (arrival && (arrival.kind !== 'arrived' || arrival.vesselId !== r.vesselId || arrival.targetId !== r.toId || arrival.time !== r.arrivedAt)) fail();
  }
  function validateSource(c) {
    shape(c, 'family id kind assetKey siteIds ownerIds capital areaKm2 domainId people fromId toId metrics');
    const metricKeys = { regional: 'serviceSeconds upkeepPaid', service: 'serviceSeconds processed released paidUpkeep', body: '', joint: '', domain: 'maintainedSeconds paidUpkeep convertedCapital residentsLost', charter: '', vessel: '', departure: 'passagePaid arrived landed' }[c.family];
    if (metricKeys === undefined) fail(); shape(c.metrics, metricKeys); Object.values(c.metrics).forEach(x => number(x));
    if (!['regional', 'service', 'body', 'joint', 'domain', 'charter', 'vessel', 'departure'].includes(c.family)) fail(); string(c.id); string(c.kind); string(c.assetKey);
    list(c.siteIds, 40); list(c.ownerIds, 12); if (!c.siteIds.length || !c.ownerIds.length || new Set(c.siteIds).size !== c.siteIds.length || new Set(c.ownerIds).size !== c.ownerIds.length) fail(); c.siteIds.forEach(site); c.ownerIds.forEach(actor);
    number(c.capital); number(c.areaKm2); number(c.people, 3000000); if (!Number.isSafeInteger(c.people)) fail();
    if (c.domainId !== null) { const d = earthDomainForState(s,c.domainId); if (!d || c.family !== 'domain' || c.areaKm2 <= 0 || c.areaKm2 > d.areaKm2) fail(); } else if (c.areaKm2 !== 0) fail();
    if (c.family === 'departure') { site(c.fromId); site(c.toId); if (c.people <= 0 || c.capital !== 0 || c.fromId === c.toId) fail(); } else if (c.fromId !== null || c.toId !== null || c.people !== 0) fail();
    let current = planetaryDevelopmentSource(candidate, c);
    if (!current && c.family === 'body') {
      const j = find(s.lifeBody?.jobs, c.id);
      if (!j || j.status !== 'completed' || j.remove || j.siteId !== c.siteIds[0] || j.specializationId !== c.kind || j.cost !== c.capital || c.assetKey !== key(c)) fail();
      return; // Native job is durable even when its installed layout is retired.
    }
    if (!current) fail(); // All other native asset owners retain their records.
    if (current.kind !== c.kind || current.assetKey !== c.assetKey || current.domainId !== c.domainId || current.fromId !== c.fromId || current.toId !== c.toId) fail();
    if (c.family !== 'vessel' && JSON.stringify(current.siteIds) !== JSON.stringify(c.siteIds)) fail();
    // Ongoing owners can legitimately change after a signed contribution. That
    // suspends operation; it does not rewrite the historical paid share.
    if (c.family === 'departure' && current.people !== c.people) fail();
    if (c.family !== 'vessel' && current.capital + EPS < c.capital) fail();
    if (current.areaKm2 + EPS < c.areaKm2) fail();
  }
  const pendingSites = new Set(), activeAxes = new Set(), activeStages = new Set();
  for (const r of raw.receipts) {
    shape(r, 'id kind targetId siteId nativeId ownerId permissionId paid startedAt completedAt endedAt status previousId contributors');
    identity(r.id, 'development'); nativeIdentity(r.nativeId); const d = definition(r); if (!d || d.kind !== r.kind || r.paid !== d.cost) fail(); site(r.siteId); timestamp(r.startedAt);
    if (!['building', 'active', 'retired', 'cancelled', 'lost'].includes(r.status)) fail();
    if (r.completedAt !== null) timestamp(r.completedAt, r.startedAt); if (r.endedAt !== null) timestamp(r.endedAt, r.completedAt ?? r.startedAt);
    if (r.status === 'building' && (r.completedAt !== null || r.endedAt !== null) || r.status === 'active' && (r.completedAt === null || r.endedAt !== null) || r.status === 'retired' && (r.completedAt === null || r.endedAt === null) || r.status === 'cancelled' && (r.completedAt !== null || r.endedAt === null) || r.status === 'lost' && r.endedAt === null) fail();
    if (r.ownerId === null) { if (r.permissionId !== null) fail(); } else {
      actor(r.ownerId); string(r.permissionId); const a = find(s.governance?.agreements, r.permissionId);
      if (!a || a.kind !== 'land-permission' || !a.participants.includes(r.ownerId) || !a.siteIds.includes(r.siteId) || a.rights.purpose !== 'infrastructure') fail();
    }
    const native = find(s.projects, r.nativeId);
    if (r.status === 'building') {
      if (!native || pendingSites.has(r.siteId) || native.kind !== r.kind || native.target !== r.targetId || native.siteId !== r.siteId || ['cost', 'duration', 'energy', 'attention'].some(k => native[k] !== d[k])) fail(); pendingSites.add(r.siteId);
    } else if (native) fail();
    if (r.previousId !== null) {
      string(r.previousId); const previous = find(raw.receipts, r.previousId), pd = previous && definition(previous);
      if (!previous || previous === r || previous.startedAt > r.startedAt || previous.completedAt === null || previous.completedAt > r.startedAt || previous.kind !== r.kind) fail();
      if (r.kind === 'planetary-adaptation' && (previous.siteId !== r.siteId || pd.axis !== d.axis)) fail();
      if (r.kind === 'planetary-undertaking' && (pd.undertakingId !== d.undertakingId || pd.level + 1 !== d.level)) fail();
      if (r.kind === 'planetary-adaptation' && r.status === 'active' && previous.status !== 'retired') fail();
    } else if (r.kind === 'planetary-undertaking' && d.level !== 1) fail();
    list(r.contributors, L.contributors);
    if (r.kind === 'planetary-adaptation') {
      if (r.contributors.length) fail();
      if (r.status === 'active') { const slot = `${r.siteId}:${d.axis}`; if (activeAxes.has(slot)) fail(); activeAxes.add(slot); }
    } else {
      if (!r.contributors.length) fail(); r.contributors.forEach(validateSource);
      if (new Set(r.contributors.map(x => x.assetKey)).size !== r.contributors.length || contributionReason(candidate, d.undertakingId, d.level, r.contributors, true)) fail();
      if (!r.contributors.some(c => c.siteIds.includes(r.siteId))) fail();
      const old = find(raw.receipts, r.previousId);
      if (old && old.contributors.some(c => !r.contributors.some(x => key(x) === key(c) && x.assetKey === c.assetKey))) fail();
      if (r.status === 'active') { if (activeStages.has(r.targetId)) fail(); activeStages.add(r.targetId); }
    }
  }
  for (const p of rows(s.projects).filter(p => ['planetary-adaptation', 'planetary-undertaking'].includes(p.kind))) if (!raw.receipts.some(r => r.nativeId === p.id && r.status === 'building')) fail();
  for (const r of raw.research) {
    shape(r, 'nativeId discoveryId startedAt completedAt status evidence'); nativeIdentity(r.nativeId); const d = find(DISCOVERIES, r.discoveryId); if (!d) fail(); timestamp(r.startedAt);
    if (!['building', 'completed', 'cancelled'].includes(r.status) || r.status === 'completed' && r.completedAt === null || r.status !== 'completed' && r.completedAt !== null) fail();
    if (r.completedAt !== null) timestamp(r.completedAt, r.startedAt);
    const native = find(s.projects, r.nativeId), plan = planetaryDevelopmentDiscoveryPlan(candidate, d);
    if (r.status === 'building' && (!native || native.kind !== 'research' || native.target !== r.discoveryId || ['cost', 'duration', 'energy', 'attention'].some(k => native[k] !== plan[k])) || r.status !== 'building' && native || r.status === 'completed' && !rows(s.discoveries).includes(r.discoveryId)) fail();
    list(r.evidence, 8); if (!r.evidence.length) fail();
    for (const e of r.evidence) {
      shape(e, 'family id siteIds observedAt metrics'); string(e.id); timestamp(e.observedAt, raw.createdAt); if (e.observedAt !== r.startedAt) fail(); list(e.siteIds, 40); if (!e.siteIds.length) fail(); e.siteIds.forEach(site);
      const family = { metabolism: 'regional-observation', resilience: 'regional', coordination: 'joint', compatibility: 'service', mobility: 'departure' }[d.axis];
      if (e.family !== family || !e.metrics || typeof e.metrics !== 'object' || Array.isArray(e.metrics)) fail();
      const expected = { metabolism: 'harvested regenerated', resilience: 'serviceSeconds upkeepPaid', coordination: '', compatibility: 'serviceSeconds processed released paidUpkeep', mobility: 'passagePaid arrived landed' }[d.axis]; shape(e.metrics, expected);
      Object.values(e.metrics).forEach(x => number(x));
      if (d.axis === 'metabolism' && (e.id !== e.siteIds[0] || e.metrics.harvested < 100 || e.metrics.regenerated < 20)) fail();
      if (d.axis === 'compatibility' && (e.metrics.serviceSeconds < 120 || e.metrics.processed <= e.metrics.released || e.metrics.paidUpkeep <= 0)) fail();
      if (d.axis === 'mobility' && (!find(raw.departures, e.id) || ![100, 180, 220].includes(e.metrics.passagePaid))) fail();
      if (d.axis === 'resilience' && e.metrics.upkeepPaid <= 0) fail();
      if (!['metabolism', 'mobility'].includes(d.axis)) {
        const source = planetaryDevelopmentSource(candidate, { family: e.family, id: e.id });
        if (!source || JSON.stringify(source.siteIds) !== JSON.stringify(e.siteIds) || d.axis === 'resilience' && !['reconstruct', 'granary_commons'].includes(source.kind)) fail();
      }
    }
  }
  for (const d of DISCOVERIES) {
    const completed = raw.research.filter(r => r.discoveryId === d.id && r.status === 'completed');
    if (completed.length > 1 || rows(s.discoveries).includes(d.id) && completed.length !== 1) fail();
  }
  return structuredClone(raw);
}
