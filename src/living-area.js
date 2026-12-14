import { ORGANS } from './content.js';
import { LATE_ORGANS } from './late-content.js';
import { earthSiteForState, earthSiteName } from './earth-setting.js';
import { livingRegionalEvidence } from './living-regional-scenes.js';
import { hungerBiosphereEvidence } from './hunger-biosphere.js';

const amount = n => Number.isFinite(n) ? Math.max(0, n) : 0;
const fraction = n => Math.min(1, amount(n));
const local = (rows, id) => (rows || []).filter(row => row.siteId === id);
const round = n => Number(n.toFixed(4));

/** Stable, contiguous perspective fronts. These are illustrative screen-space
 * shapes, not an equal-area map; the numerical receipts remain authoritative. */
export function livingAreaMasks(fractions) {
  let start = 0;
  const edge = (f, reverse = false) => {
    const x = round(f * 1200 - 100);
    return reverse ? `L${x+58} 400C${x-38} 310 ${x+65} 248 ${x} 145L${x} 100`
      : `M${x} 100L${x} 145C${x+65} 248 ${x-38} 310 ${x+58} 400`;
  };
  return Object.fromEntries(Object.entries(fractions).map(([kind, value]) => {
    const end = Math.min(1, start + fraction(value));
    const path = end > start ? edge(start) + edge(end, true) + 'Z' : '';
    start = end;
    return [kind, path];
  }));
}

export function livingAreaView(state, view = {}, siteId = state?.selectedSite) {
  const site = state?.sites?.find(s => s.id === siteId);
  if (!site?.discovered || (site.act || 1) > (state.campaign?.act || 1)) return null;
  const geography = earthSiteForState(state,siteId);
  const ecology = hungerBiosphereEvidence(state, siteId);
  const baseline = geography?.nativeFraction ?? null;
  const bare = ecology ? Math.min(ecology.barrenFraction, 1 - baseline) : null;
  const fractions = ecology ? {
    native: fraction(ecology.nativeFraction), depleted: Math.max(0, ecology.barrenFraction - bare),
    alien: fraction(ecology.alienFraction), bare,
  } : null;
  const biome = geography?.biome || site.biome || 'offworld';
  const deep = biome === 'deep-ocean';
  const motif = deep ? 'deep' : !geography ? 'offworld' : geography.continent === 'Antarctica' ? 'antarctic'
    : /urban|industrial|research-station/.test(biome) ? 'urban' : /coastal|island|marine/.test(biome) ? 'marine' : 'land';
  const anatomy = view.anatomy?.siteId === siteId ? view.anatomy : null;
  const daughter = (state.campaign?.daughters || []).find(d => ['entrusted','independent'].includes(d.status || 'entrusted') && (d.holdings || [d.siteId]).includes(siteId));
  const occupation = (state.forces?.occupations || []).find(o => o.siteId === siteId);
  const groups = (state.forces?.groups || []).filter(g => g.location?.kind === 'site' && g.location.siteId === siteId && g.capital?.length);
  const services = local(view.hungerServices?.jobs || state.hungerServices?.jobs, siteId);
  const marine = local(view.hungerMarine?.structures || state.hungerMarine?.structures, siteId);
  const swarm = Array.isArray(state.hungerSwarm?.territories) ? state.hungerSwarm.territories.find(t => t.siteId === siteId) : state.hungerSwarm?.territories?.[siteId];
  const organs = Object.entries(site.organs || {}).filter(([,count]) => amount(count) > 0).map(([id,count]) => ({id,count,name:[...ORGANS,...LATE_ORGANS].find(o=>o.id===id)?.name || id.replaceAll('_',' ')}));
  const structures = (site.structures || []).map(s => ({id:s.id,count:1}));
  const growth = anatomy?.reservations || local(state.projects, siteId).filter(p => ['build','megaproject','molt','unpack'].includes(p.kind));
  const activeServices = services.filter(j => j.status === 'active');
  const population = amount(site.population), industry = amount(site.industry);
  const ruined = !!site.ruined || (!population && !industry && local(state.hungerSwarm?.losses, siteId).some(l => l.population > 0 || l.industry > 0));
  const controller = daughter?.name || (occupation ? `${occupation.actorId === 'player' ? 'Your' : occupation.actorId} occupation` : site.owner ? (state.campaign?.factions?.[site.owner]?.name || site.owner) : site.owned ? 'Your local root' : 'No alien root');
  const extent = fractions ? `Native habitat ${(fractions.native*100).toFixed(1)}%; alien tissue ${(fractions.alien*100).toFixed(1)}%; newly depleted habitat ${(fractions.depleted*100).toFixed(1)}%; baseline bare ground ${(fractions.bare*100).toFixed(1)}%.` : 'Ecological area coverage is unmeasured here.';
  const regional = livingRegionalEvidence(state, view, siteId);
  const habitatVitality = regional.habitatProducers === null || regional.habitatProducers === undefined ? 1 : ecology?.nativeIntegrity > 0 ? fraction(regional.habitatProducers / ecology.nativeIntegrity) : 0;
  return {
    ...regional, habitatVitality,
    siteId, name: earthSiteName(site,state), motif, biome, deep, paused: !!state.paused, fractions,
    masks: fractions ? livingAreaMasks(fractions) : null, areaKm2: ecology?.operationalAreaKm2 ?? geography?.areaKm2 ?? null, regionalAreaKm2:geography?.areaKm2 ?? null,
    nativeIntegrity: ecology?.nativeIntegrity ?? null,
    destructiveStock: ecology?.destructiveStock ?? amount(state.mobility?.stripped?.[siteId]?.consumed) + amount(state.dominion?.regions?.[siteId]?.consumed) + amount(swarm?.harvestStock),
    convertedStock: ecology?.convertedStock ?? amount(swarm?.convertedStock), feedstock: amount(site.feedstock),
    organs, structures, growth: growth.length, services: services.map(j => ({id:j.id,kind:j.kind,status:j.status})),
    marine: marine.map(j => ({id:j.id,kind:j.kind,status:j.status})),
    foothold: !!swarm?.footholdJobId, swarmStatus: swarm?.status || null, nursery: !!swarm?.nurseryJobId,
    population, industry, ruined, core: !!site.core,
    openedFan: (state.lifeBody?.layouts || []).some(l=>l.siteId===siteId && l.specializationId==='sun-fan'),
    exposure: amount(state.exposure), stance: state.stance || 'balanced',
    daughter: daughter ? {id:daughter.id,name:daughter.name,status:daughter.status || 'entrusted'} : null,
    occupation: occupation ? {actorId:occupation.actorId} : null,
    groups: groups.map(g => ({id:g.id,actorId:g.actorId,formId:g.formId,bodies:g.capital.length,readiness:g.readiness})),
    controller, summary: `${earthSiteName(site,state)}. ${extent} ${population} residents; ${industry} functioning industry. ${activeServices.length} active environmental services. ${ruined ? 'Local ruins remain. ' : ''}${controller}. Authority does not measure tissue coverage.`,
  };
}
