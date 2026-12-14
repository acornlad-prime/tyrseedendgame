import {hungerSpaceReserved} from './hunger.js';
import { evolutionRegionsSpaceReserved } from './evolution-regions.js';
import { campaignFrontiersSpaceReserved } from './campaign-frontiers.js';
import { ORGANS as EARLY_ORGANS, SITES as BASIN_SITES } from './content.js';
import { LATE_ORGANS } from './late-content.js';
import { WORLD_SITES, STAR_SYSTEMS } from './world-content.js';

// Physical space is deliberately separate from an organ's existing exposure
// weight. No campaign phase, knowledge, policy or ownership switch grants room.
// All numbers describe the authored ground or an actually installed, paid asset.
const freezeRows = rows => Object.freeze(Object.fromEntries(Object.entries(rows).map(([id, row]) => [id, Object.freeze(row)])));
export const ANATOMY_TERRAIN = freezeRows({
  hollow: { space: 36, support: 24, description: 'Confined foundation chambers' },
  marsh: { space: 48, support: 16, description: 'Broad wetland; soft load-bearing ground' },
  quarry: { space: 36, support: 36, description: 'Sheltered, load-bearing mineral beds' },
  reservoir: { space: 40, support: 26, description: 'Waterworks chambers and reinforced banks' },
  city: { space: 44, support: 30, description: 'Limited civic corridors and foundations' },
  ridge: { space: 48, support: 24, description: 'Open collecting slopes and narrow chambers' },
  uplands: { space: 90, support: 70, description: 'Open limestone slopes and deep core chambers' },
  coast: { space: 96, support: 62, description: 'Long seawalls and inhabited coastal corridors' },
  floodplain: { space: 120, support: 48, description: 'Extensive wetland with soft foundations' },
  granary: { space: 120, support: 62, description: 'Irrigation corridors through inhabited farmland' },
  forest: { space: 72, support: 46, description: 'Narrow root corridors beneath a protected canopy' },
  foundry: { space: 96, support: 110, description: 'Industrial foundations along a freight canal' },
  plateau: { space: 88, support: 110, description: 'Hardened mineral chambers and logistics' },
  metropolis: { space: 80, support: 76, description: 'Dense inhabited ground and civic foundations' },
  archipelago: { space: 136, support: 70, description: 'Separated islands and broad tidal margins' },
  saltfront: { space: 128, support: 90, description: 'Continental shelf and desalination foundations' },
  shield: { space: 104, support: 116, description: 'Hardened tracking stations and defensive ground' },
  caldera: { space: 144, support: 120, description: 'Exposed volcanic rock and geothermal fields' },
  desert: { space: 180, support: 82, description: 'Unrestricted collecting surface on salt pans' },
  southern: { space: 116, support: 66, description: 'Inhabited gardens and cooperative roof corridors' },
  icevault: { space: 72, support: 88, description: 'Confined protected archive chambers' },
  abyss: { space: 120, support: 102, description: 'Deep mineral seams and pressure-sheltered chambers' },
  meridian: { space: 120, support: 116, description: 'Continental exchange halls and freight foundations' },
  orbital: { space: 144, support: 132, description: 'Launch coast and reinforced tether anchorage' },
  lunar_refuge: { space: 80, support: 100, description: 'Limited habitat chambers beneath regolith' },
  cinderbelt: { space: 160, support: 96, description: 'Dispersed mineral bodies and open collecting space' },
  pelagos: { space: 168, support: 80, description: 'Broad ocean ecology with limited solid support' },
  vesper: { space: 120, support: 100, description: 'Contested landing ground and settlement corridors' },
  rendezvous: { space: 168, support: 144, description: 'An ancient ring of load-bearing living stations' },
  cradle: { space: 220, support: 180, description: 'The immense existing stellar nursery grounds' },
});

// space: shared room occupied; load: support required. Gains come online only
// after paid installation. A queued support organ cannot power other quotes.
const ORGAN_LAYOUT = {
  feeder: [2, 1], collector: [5, 1], senses: [1, 1], cortex: [2, 3],
  shell: [1, 3], nursery: [5, 3], heart: [2, 2], conduit: [1, 1, 6, 4],
  furnace: [3, 5], solar: [12, 3], reef: [7, 2], extractor: [5, 7],
  deepcortex: [4, 8], relay: [3, 3, 10, 8], bulwark: [3, 10],
  carrier_gate: [4, 4, 16, 14], mobile_nursery: [2, 4], refinery: [9, 12],
  canopy_organ: [8, 4], worldroot: [12, 12, 40, 32], ark: [18, 20],
  void_nursery: [8, 10], stellar_heart: [6, 12], archive: [3, 6],
};
const MOVEMENT = {
  shell: { feeMultiplier: 1.5, durationMultiplier: 1.75 },
  bulwark: { feeMultiplier: 1.75, durationMultiplier: 2 },
  nursery: { feeMultiplier: 1, durationMultiplier: 1.25 },
  mobile_nursery: { feeMultiplier: .75, durationMultiplier: .3 },
};
const ORGANS = [...EARLY_ORGANS, ...LATE_ORGANS];
const DEFINITIONS = Object.fromEntries(ORGANS.map(organ => [organ.id, organ]));
const SITE_DEFINITIONS = Object.fromEntries([...BASIN_SITES, ...WORLD_SITES, ...STAR_SYSTEMS].map(site => [site.id, site]));
export const ANATOMY_ORGANS = freezeRows(Object.fromEntries(ORGANS.map(organ => {
  const [space, load, spaceGain = 0, supportGain = 0] = ORGAN_LAYOUT[organ.id];
  return [organ.id, { id: organ.id, name: organ.name, space, load, spaceGain, supportGain,
    feeMultiplier: 1, durationMultiplier: 1, ...MOVEMENT[organ.id] }];
})));
export const ANATOMY_STRUCTURES = freezeRows({
  thinking_network: { id: 'thinking_network', name: 'The continental mind', space: 8, load: 8, spaceGain: 0, supportGain: 0 },
  crown_array: { id: 'crown_array', name: 'A second sky', space: 20, load: 8, spaceGain: 0, supportGain: 0 },
  living_transit: { id: 'living_transit', name: 'The roads within you', space: 6, load: 4, spaceGain: 40, supportGain: 32 },
  orbital_nursery: { id: 'orbital_nursery', name: 'The nursery above the weather', space: 10, load: 8, spaceGain: 28, supportGain: 24 },
});

const positive = value => Number.isFinite(value) ? Math.max(0, value) : 0;
const count = (site, id) => Math.floor(positive(site?.organs?.[id]));
const at = (state, site) => typeof site === 'string' ? state.sites?.find(row => row.id === site) : site || state.sites?.find(row => row.id === state.selectedSite);
const paidCount = (site, id) => Math.min(count(site, id), (site.organCosts?.[id] || []).filter(cost => Number.isFinite(cost) && cost > 0).length);
const profile = (kind, id) => (kind === 'structure' ? ANATOMY_STRUCTURES : ANATOMY_ORGANS)[id];
const activeDaughters = state => (state.campaign?.daughters || []).filter(daughter => ['entrusted', 'independent'].includes(daughter.status || 'entrusted'));
const EPS = 1e-8;

export function anatomyOrganProfile(id) { return ANATOMY_ORGANS[typeof id === 'string' ? id : id?.id] || null; }

/** Exact quotes for newly started work. Existing jobs retain their stored fees
 * and durations. Restore may accept either this or legacyAnatomyPackingQuote;
 * it must not rewrite the paid quote or completed work to the new schedule. */
export function legacyAnatomyPackingQuote(id, capital) {
  const definition = DEFINITIONS[id];
  if (!definition || ['ark', 'worldroot'].includes(id) || !Number.isFinite(capital) || capital <= 0) return null;
  return { fee: Math.max(8, Math.ceil(capital * .1)), duration: Math.max(20, Math.ceil(definition.duration * .5)), energy: 2, attention: 1 };
}
export function anatomyPackingQuote(id, capital) {
  const base = legacyAnatomyPackingQuote(id, capital), layout = ANATOMY_ORGANS[id];
  return base ? { ...base, fee: Math.max(8, Math.ceil(base.fee * layout.feeMultiplier)), duration: Math.max(10, Math.ceil(base.duration * layout.durationMultiplier)) } : null;
}

function pendingProjects(state) {
  // Do not borrow a daughter's assets. Her own already-paid work nevertheless
  // occupies physical ground, as does a sibling project before consensual fusion.
  return [...(state.projects || []), ...(state.livingBodyNetwork?.jobs || []).filter(job => job.status === 'building'), ...(state.fleet?.jobs||[]).map(job=>({...job,kind:'build',target:'ark'})), ...(state.descendants?.jobs || []).map(job=>({...job,kind:'build',target:'cortex'})), ...activeDaughters(state).map(daughter => daughter.project), state.sibling?.project].filter(Boolean);
}

/** Derived reservations only: inserting/removing the real paid job reserves or
 * releases its space. There is no second mutable ledger to drift after a cancel,
 * lost site, save migration or duplicate click. A molt keeps its source installed
 * until completion and reserves only its additional footprint/load. */
function commitments(state, site) {
  const result = [], seen = new Set();
  for (const project of pendingProjects(state)) {
    if (project.siteId !== site.id || seen.has(project)) continue;
    seen.add(project);
    const kind = project.kind === 'megaproject' ? 'structure' : 'organ';
    const target = profile(kind, project.target);
    if (!target || !['build', 'megaproject', 'reabsorb', 'molt'].includes(project.kind)) continue;
    const old = project.kind === 'molt' ? ANATOMY_ORGANS[project.fromOrganId] : null;
    if (project.kind === 'molt' && !old) continue;
    const removing = project.kind === 'reabsorb';
    result.push({ id: project.id || `${project.kind}:${project.target}`, kind: project.kind, assetKind: kind,
      organId: kind === 'organ' ? project.target : null, name: target.name, fromOrganId: old?.id || null,
      space: removing ? 0 : Math.max(0, target.space - (old?.space || 0)),
      load: removing ? 0 : Math.max(0, target.load - (old?.load || 0)),
      retiringSpace: removing ? target.spaceGain : Math.max(0, (old?.spaceGain || 0) - target.spaceGain),
      retiringSupport: removing ? target.supportGain : Math.max(0, (old?.supportGain || 0) - target.supportGain),
      slots: removing ? 0 : 1 });
  }
  for (const job of state.mobility?.jobs || []) {
    if (job.siteId !== site.id || !['pack', 'unpack'].includes(job.kind)) continue;
    const id = job.kind === 'pack' ? job.organId : job.cargo?.organId, target = ANATOMY_ORGANS[id];
    if (!target) continue;
    // Packing removed the organ at start. Retain a return slot until packing
    // completes so a lawful cancellation can restore the original paid organ.
    result.push({ id: job.id, kind: job.kind, assetKind: 'organ', organId: id, name: target.name,
      fromOrganId: null, space: target.space, load: target.load, retiringSpace: 0, retiringSupport: 0, slots: 1 });
  }
  for(const job of state.regionalMobility?.jobs||[]){
    if(job.targetId!==site.id&&!(job.sourceId===site.id&&job.progress<job.packDuration))continue;
    const organ=ANATOMY_ORGANS[job.organId];if(!organ)continue;
    result.push({id:job.id,kind:job.sourceId===site.id?'regional-return':'regional-install',assetKind:'organ',organId:job.organId,name:organ.name,fromOrganId:null,space:organ.space,load:organ.load,retiringSpace:0,retiringSupport:0,slots:1});
  }
  for(const job of state.strategicOperations?.jobs||[]){
    if(job.kind!=='withdrawal'||job.targetId!==site.id)continue;
    for(const [index,item] of job.manifest.filter(m=>m.status==='pending').entries()){
      const organ=ANATOMY_ORGANS[item.organId];if(!organ)continue;
      result.push({id:`${job.id}-pending-${index}`,kind:'withdrawal-install',assetKind:'organ',organId:item.organId,name:organ.name,fromOrganId:null,space:organ.space,load:organ.load,retiringSpace:0,retiringSupport:0,slots:1});
    }
  }
  for(const record of state.daughterPlans?.records||[])if(record.kind==='redesign'&&['building','completed'].includes(record.status)&&record.targetId===site.id)result.push({id:record.id,kind:'shelter-interface',assetKind:'structure',organId:null,name:'A sheltered ark interface',fromOrganId:null,space:2,load:1,retiringSpace:0,retiringSupport:0,slots:1});
  for(const record of state.federation?.records||[])if(['funding','building','active','ended','lost'].includes(record.status)&&!(record.lostSiteIds||[]).includes(site.id)&&['trade','hybrid'].includes(record.kind)&&(record.siteId===site.id||record.kind==='trade'&&record.sourceId===site.id))result.push({id:record.id,kind:'federation-station',assetKind:'structure',organId:null,name:record.kind==='trade'?'Owned exchange station':'Three-party civic grid',fromOrganId:null,space:2,load:1,retiringSpace:0,retiringSupport:0,slots:1});
  return result;
}

function layoutAt(state, site) {
  const terrain = ANATOMY_TERRAIN[site.id] || { space: 0, support: 0, description: 'Unsurveyed ground' };
  let installedSpace = 0, installedLoad = 0, spaceGain = 0, supportGain = 0;
  const supports = [], installed = [];
  for (const organ of ORGANS) {
    const amount = count(site, organ.id), layout = ANATOMY_ORGANS[organ.id], paid = paidCount(site, organ.id);
    if (!amount) continue;
    installedSpace += amount * layout.space; installedLoad += amount * layout.load;
    spaceGain += paid * layout.spaceGain; supportGain += paid * layout.supportGain;
    installed.push({ ...layout, count: amount, spaceUsed: amount * layout.space, loadUsed: amount * layout.load });
    if (paid && (layout.spaceGain || layout.supportGain)) supports.push({ id: organ.id, name: organ.name, count: paid, space: paid * layout.spaceGain, support: paid * layout.supportGain });
  }
  for (const structure of site.structures || []) {
    const layout = ANATOMY_STRUCTURES[structure.id]; if (!layout) continue;
    installedSpace += layout.space; installedLoad += layout.load;
    if (Number.isFinite(structure.cost) && structure.cost > 0) {
      spaceGain += layout.spaceGain; supportGain += layout.supportGain;
      if (layout.spaceGain || layout.supportGain) supports.push({ id: layout.id, name: layout.name, count: 1, space: layout.spaceGain, support: layout.supportGain });
    }
  }
  const reservations = commitments(state, site);
  const habitatSpace=campaignFrontiersSpaceReserved(state,site);
  if(habitatSpace>0)reservations.push({id:`frontier-${site.id}`,kind:'local-commitment',name:'Local habitat commitments',space:habitatSpace,load:0,retiringSpace:0,retiringSupport:0,slots:0});
  const hungerSpace=hungerSpaceReserved(state,site);
  if(hungerSpace>0)reservations.push({id:`hunger-${site.id}`,kind:"living-infrastructure",name:"Living services and swarm infrastructure",space:hungerSpace,load:0,retiringSpace:0,retiringSupport:0,slots:0});
  const regionalSpace=evolutionRegionsSpaceReserved(state,site);
  if(regionalSpace>0)reservations.push({id:`evolution-region-${site.id}`,kind:'regional-protection',name:'Downstream protection',space:regionalSpace,load:0,retiringSpace:0,retiringSupport:0,slots:0});
  const sum = key => reservations.reduce((total, item) => total + item[key], 0);
  const spaceCapacity = terrain.space + spaceGain, supportCapacity = terrain.support + supportGain;
  const reservedSpace = sum('space'), reservedLoad = sum('load');
  const committedSpaceCapacity = Math.max(terrain.space, spaceCapacity - sum('retiringSpace'));
  const committedSupportCapacity = Math.max(terrain.support, supportCapacity - sum('retiringSupport'));
  return { siteId: site.id, siteName: site.name || SITE_DEFINITIONS[site.id]?.name || site.id,
    terrain: { ...terrain }, installed, supports, reservations,
    space: { installed: installedSpace, reserved: reservedSpace, used: installedSpace + reservedSpace, capacity: spaceCapacity,
      availableCapacity: committedSpaceCapacity, free: Math.max(0, committedSpaceCapacity - installedSpace - reservedSpace),
      over: Math.max(0, installedSpace + reservedSpace - committedSpaceCapacity) },
    support: { installed: installedLoad, reserved: reservedLoad, used: installedLoad + reservedLoad, capacity: supportCapacity,
      availableCapacity: committedSupportCapacity, free: Math.max(0, committedSupportCapacity - installedLoad - reservedLoad),
      over: Math.max(0, installedLoad + reservedLoad - committedSupportCapacity) } };
}

/** Pure physical permission only. The caller retains authority, land-use,
 * knowledge, local payment and attention checks. Check BEFORE paying/inserting
 * a new project, never on completion or save restoration. Existing oversized
 * bodies and existing paid work remain real; only worsening overcommitment is
 * forbidden. A new support asset may use the room it itself creates, but that
 * promised support is unavailable to other work until installation completes. */
export function anatomyPlan(state, siteOrId, id, options = {}) {
  const site = at(state, siteOrId), kind = options.kind || 'organ', target = profile(kind, typeof id === 'string' ? id : id?.id);
  if (!site) return { allowed: false, reason: 'Choose a real location for this anatomy.' };
  if (!target) return { allowed: false, reason: 'This anatomy has no authored physical layout.' };
  if (!ANATOMY_TERRAIN[site.id]) return { allowed: false, reason: 'Survey this ground’s physical capacity before adding anatomy.' };
  const before = layoutAt(state, site), old = options.fromOrganId ? ANATOMY_ORGANS[options.fromOrganId] : null;
  if (options.fromOrganId && (!old || kind !== 'organ' || !count(site, old.id))) return { allowed: false, reason: 'A molt needs its original installed organ; packed cargo cannot molt in place.' };
  if (old && before.reservations.some(job => job.organId === old.id || job.fromOrganId === old.id)) return { allowed: false, reason: 'Finish or cancel work already committed to the original organ before molting it.' };
  const reservedCount = before.reservations.filter(job => job.assetKind === 'organ' && job.organId === target.id).reduce((sum, job) => sum + job.slots, 0);
  if (kind === 'organ' && count(site, target.id) + reservedCount - (old?.id === target.id ? 1 : 0) >= 12) return { allowed: false, reason: 'Twelve installed or reserved organs of this kind already occupy this location.' };
  const extraSpace = Math.max(0, target.space - (old?.space || 0)), extraLoad = Math.max(0, target.load - (old?.load || 0));
  const spaceCapacity = before.space.availableCapacity + target.spaceGain - (old?.spaceGain || 0);
  const supportCapacity = before.support.availableCapacity + target.supportGain - (old?.supportGain || 0);
  const spaceOver = Math.max(0, before.space.used + extraSpace - spaceCapacity), supportOver = Math.max(0, before.support.used + extraLoad - supportCapacity);
  const shortages = [];
  if (spaceOver > before.space.over + EPS) shortages.push(`${Math.ceil(spaceOver - before.space.over)} more body space`);
  if (supportOver > before.support.over + EPS) shortages.push(`${Math.ceil(supportOver - before.support.over)} more structural support`);
  const reason = shortages.length ? `${target.name} needs ${shortages.join(' and ')} at ${before.siteName}. Installed tissue and pending work already occupy this ground. Complete paid conduits or transport supports, reabsorb other anatomy, or use another site.` : '';
  return { allowed: !reason, reason, id: target.id, kind, profile: { ...target }, fromOrganId: old?.id || null,
    extraSpace, extraLoad, spaceGain: target.spaceGain - (old?.spaceGain || 0), supportGain: target.supportGain - (old?.supportGain || 0),
    before, after: { spaceUsed: before.space.used + extraSpace, supportUsed: before.support.used + extraLoad, spaceCapacity, supportCapacity } };
}
export function anatomyBuildReason(state, site, id, options = {}) { return anatomyPlan(state, site, id, options).reason; }
export function anatomyStructureReason(state, site, id) { return anatomyBuildReason(state, site, id, { kind: 'structure' }); }
export function anatomyMoltReason(state, site, fromOrganId, toOrganId) { return anatomyBuildReason(state, site, toOrganId, { fromOrganId }); }

/** Installed-only operating totals, preserving the authored economy. Use these
 * in the engine's single forecast; never apply another multiplier during tick.
 * No queued, packed, or future molt organ supplies abilities early. fuelFactor
 * is calculated by that same forecast from opening local reserves. */
export function anatomyEffects(state, siteOrId, options = {}) {
  const site = at(state, siteOrId), fuelFactor = Math.max(0, Math.min(1, Number.isFinite(options.fuelFactor) ? options.fuelFactor : 1));
  const effects = { supply: 0, maintenance: 0, gather: 0, regeneration: 0, defense: 0, transport: 0, exposure: 0,
    armorMaintenance: 0, nurseryMaintenance: 0, fixedNurseries: 0, mobileNurseries: 0, collectorSpace: 0, armoredSpace: 0 };
  if (!site) return effects;
  for (const organ of ORGANS) {
    const amount = count(site, organ.id), powered = amount * (organ.fuel ? fuelFactor : 1);
    effects.supply += (organ.supply || 0) * powered;
    effects.maintenance += organ.energy * amount;
    effects.gather += (organ.rate || 0) * powered;
    effects.regeneration += (organ.regen || 0) * powered;
    effects.defense += (organ.defense || (organ.id === 'shell' ? 3 : 0)) * powered;
    effects.transport += (organ.transport || 0) * powered;
    effects.exposure += (organ.footprint ?? 1) * amount;
    if (['collector', 'solar'].includes(organ.id)) effects.collectorSpace += ANATOMY_ORGANS[organ.id].space * amount;
    if (['shell', 'bulwark'].includes(organ.id)) { effects.armorMaintenance += organ.energy * amount; effects.armoredSpace += ANATOMY_ORGANS[organ.id].space * amount; }
    if (['nursery', 'void_nursery'].includes(organ.id)) effects.fixedNurseries += amount;
    if (organ.id === 'mobile_nursery') effects.mobileNurseries += amount;
    if (['nursery', 'mobile_nursery', 'void_nursery'].includes(organ.id)) effects.nurseryMaintenance += organ.energy * amount;
  }
  return effects;
}

/** No migration record is needed: old anatomy, paid capital and funded projects
 * are read exactly where they already live. Overcapacity is a planning warning,
 * not damage, a construction-completion veto, or a reason to reject a save. */
export function anatomyView(state, siteOrId, {includeOptions = true} = {}) {
  const site = at(state, siteOrId); if (!site) return null;
  const view = layoutAt(state, site), effects = anatomyEffects(state, site);
  const daughter = activeDaughters(state).find(mind => (mind.holdings || [mind.siteId]).includes(site.id));
  const controlled = !!site.owned && !daughter && site.owner !== 'sibling';
  return { ...view, effects, controlled,
    controller: daughter?.name || (site.owner === 'sibling' ? state.sibling?.name || 'The sibling' : site.owned ? 'You' : 'No established root'),
    grandfathered: view.space.over > EPS || view.support.over > EPS,
    warning: view.space.over > EPS || view.support.over > EPS ? 'Existing anatomy and funded work are preserved. New work may not increase the physical shortfall; install support, reshape the body, or spread to another site.' : '',
    options: includeOptions ? ORGANS.filter(organ => (organ.act || 1) <= (state.campaign?.act || 1)).map(organ => ({
      ...ANATOMY_ORGANS[organ.id], count: count(site, organ.id), maintenance: organ.energy, supply: organ.supply || 0,
      fuel: organ.fuel || 0, gather: organ.rate || 0, packing: anatomyPackingQuote(organ.id, organ.cost),
      physicalReason: anatomyBuildReason(state, site, organ.id),
    })) : [],
  };
}
