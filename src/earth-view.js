/** Read-only terrestrial aggregate. Never insert this record into state.sites. */
import { SITES } from './content.js';
import { WORLD_SITES, STAR_SYSTEMS, BLOCS } from './world-content.js';
import { EARTH_SITES, earthSiteForState, EARTH_POLITIES, earthSettingView, earthRoute } from './earth-setting.js';
import { daughterAt, canTransit } from './governance.js';
const earthIds = new Set([...SITES, ...WORLD_SITES].map(site => site.id));
const starIds = new Set(STAR_SYSTEMS.map(site => site.id));
const basinIds = new Set(SITES.map(site => site.id));
const count = values => Object.values(values || {}).reduce((n, value) => n + (Number(value) || 0), 0);
const known = site => !!(site?.discovered || site?.owned);
const factionName = id => BLOCS.find(bloc => bloc.id === id)?.name || id || 'No civic institution';
export function earthView(state, view = {}) {
  const governance = new Map((view.governance?.sites || []).map(site => [site.id, site]));
  const regions = (state.sites || []).filter(site => earthIds.has(site.id)).map(site => {
    if (!known(site)) return { id: site.id, known: false, scale: basinIds.has(site.id) ? 'basin' : 'world', name: 'Unobserved region' };
    const mind = daughterAt(state, site), government = governance.get(site.id);
    const occupation = (state.forces?.occupations || []).find(item => item.siteId === site.id);
    const civicId = BLOCS.some(bloc => bloc.id === site.owner) ? site.owner : BLOCS.some(bloc => bloc.id === occupation?.previousOwner) ? occupation.previousOwner : null;
    const commanded = !!site.owned && !mind && site.owner !== 'sibling';
    return {
      id: site.id, known: true, scale: basinIds.has(site.id) ? 'basin' : 'world', name: site.name,
      geography: earthSiteForState(state,site.id),
      routes: (site.neighbors || []).filter(id => EARTH_SITES[id] && known(state.sites.find(s => s.id === id))).map(id => ({ toId:id, toName:state.sites.find(s => s.id === id).name, ...earthRoute(site.id,id,state) })),
      commanded, mindId: mind?.id || null, mindName: mind?.name || null, mindStatus: mind?.status || null,
      controller: mind?.name || government?.controllerName || (commanded ? 'Your commanded anatomy' : site.owner === 'sibling' ? state.sibling?.name || 'Bracken' : 'Unrooted'),
      civicId, civicName: civicId ? factionName(civicId) : null,
      civicAuthority: occupation ? `Occupied by ${occupation.actorId === 'player' ? 'you' : occupation.actorId}; civic assets retain their original owner` : civicId ? 'Civic institution retains authority' : 'No civic institution recorded',
      development:view.regionalDevelopment?.regions.find(r=>r.siteId===site.id)||null, population: Number(site.population) || 0, industry: Number(site.industry) || 0,
      biomass: Number(site.biomass) || 0, organCount: count(site.organs), structureCount: Array.isArray(site.structures) ? site.structures.length : count(site.structures),
      organs: Object.entries(site.organs || {}).filter(([, amount]) => amount > 0).map(([id, amount]) => ({ id, amount })),
      transit: canTransit(state, site), authorityReason: government?.authorityReason || (mind ? `${mind.name} controls this region's anatomy and reserves.` : ''),
      agreements: (view.governance?.agreements || []).filter(a => a.siteIds?.includes(site.id) && ['active', 'breached'].includes(a.status)).map(a => ({ id: a.id, kind: a.kind, status: a.status, partnerName: a.partnerName, rights: { ...a.rights } })),
    };
  });
  const visible = regions.filter(region => region.known), commanded = visible.filter(region => region.commanded), autonomous = visible.filter(region => region.mindId);
  const institutions = [...new Set(visible.map(region => region.civicId).filter(Boolean))].map(id => {
    const observed = view.institutions?.factions?.find(faction => faction.id === id);
    return { id, name: observed?.name || factionName(id), description: EARTH_POLITIES[id]?.description, reserve: observed?.reserve ?? null, reserveEstimate: observed?.reserveEstimate ?? true,
      siteIds: visible.filter(region => region.civicId === id).map(region => region.id),
      projects: (observed?.projects || []).filter(project => visible.some(region => region.id === project.siteId)).map(project => ({ id: project.id, name: project.name, siteId: project.siteId, siteName: project.siteName, rights: project.rights, effective: project.effective })) };
  });
  const port = state.sites.find(site => site.id === 'orbital'), portRegion = regions.find(region => region.id === 'orbital');
  const connections = known(port) ? (port.neighbors || []).filter(id => starIds.has(id)).map(id => state.sites.find(site => site.id === id)).filter(known).map(site => ({
    fromId: port.id, toId: site.id, name: site.name, x: Math.max(52, Math.min(708, site.x * 760)), y: Math.max(57, Math.min(391, site.y * 460)), outward: true, returning: (site.neighbors || []).includes(port.id),
  })) : [];
  const ark = state.late?.ark;
  const passage = ark?.built && ark.voyage && (ark.voyage.from === 'orbital' || ark.voyage.to === 'orbital') ? {
    fromId: ark.voyage.from, toId: ark.voyage.to, progress: Math.max(0, Math.min(1, ark.voyage.progress / Math.max(1, ark.voyage.duration))),
  } : null;
  return {
    kind: 'earth-aggregate', name: 'Earth', setting: earthSettingView(state), regions, institutions, serviceConnections:view.regionalDevelopment?.connections||[],
    totals: { regions: regions.length, observed: visible.length, unknown: regions.length - visible.length,
      commandedRegions: commanded.length, commandedBiomass: commanded.reduce((n, region) => n + region.biomass, 0), commandedOrgans: commanded.reduce((n, region) => n + region.organCount, 0),
      autonomousRegions: autonomous.length, autonomousMinds: new Set(autonomous.map(region => region.mindId)).size,
      autonomousBiomass: autonomous.reduce((n, region) => n + region.biomass, 0), autonomousOrgans: autonomous.reduce((n, region) => n + region.organCount, 0),
      observedPopulation: visible.reduce((n, region) => n + region.population, 0), observedIndustry: visible.reduce((n, region) => n + region.industry, 0) },
    gateway: portRegion?.known ? { ...portRegion, connections, arkHere: !!ark?.built && !ark.voyage && ark.location === port.id, passage,
      returnReason: (view.late?.destinations || []).find(destination => destination.id === port.id)?.disabledReason ?? null } : null,
  };
}
