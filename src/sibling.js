import {loseFoodSourceCondition} from './food-vulnerability.js';
import { bodyOperatingQuote, advanceBodyCondition } from './body-operation.js';
import { distributedBodyOperatingCount, distributedBodySiblingPreserve } from './distributed-body.js';
import { hungerMarineEffects, hungerMarineHabitat, hungerMarineServiceDemand, siblingMarineNeedsAdaptation, siblingMarineWork, siblingMarinePlan, siblingMarineTick, siblingMarineFuse, siblingMarineLose } from './hunger-marine.js';
import * as earthBaseline from './earth-setting.js';
import {hungerSovereigntyReason} from './hunger-sovereignty.js';
import { CREATURES } from './content.js';
import { SIBLING_ORGANS as ORGANS, SIBLING_DISCOVERIES as DISCOVERIES, SIBLING_OUTLOOKS, createSiblingAgenda, initialSiblingOutlook, siblingPreferredFeed, siblingNextDevelopment, siblingAgendaTick, siblingResearchFinished, siblingAgendaAction, preserveSiblingCommitments, siblingAgendaView, restoreSiblingAgenda, validateSiblingAgendaLinks } from './sibling-plans.js';
import { WORLD_SITES, STAR_SYSTEMS } from './world-content.js';
import { anatomyBuildReason, anatomyPlan } from './anatomy.js';
import { addGroup, groupTotals, groupEffects, groupsAvailable, launchOperation, withdrawActorOperations, loseActorSiteGroups, releaseForceGroups } from './forces.js';
import { createSiblingDiplomacy, siblingAccordDemand, siblingAccordWorking, planSiblingDiplomacy, siblingDiplomacyTick, endSiblingAccords, siblingDiplomacyView, restoreSiblingDiplomacy, validateSiblingForceLinks as validateDiplomacyLinks } from './sibling-diplomacy.js';
export { siblingInheritedServiceDemand, siblingFleetAccess } from './sibling-plans.js';
export { siblingInstitutionEffects } from './sibling-diplomacy.js';
import { createSiblingRivalry, planSiblingRival, siblingRivalWorking, siblingRivalActive, siblingRivalTick, siblingRivalAction, siblingRivalView, siblingRivalLostSite, endSiblingRival, restoreSiblingRivalry, validateSiblingRivalLinks } from './sibling-rival.js';
export { siblingRivalLandReason } from './sibling-rival.js';
export function validateSiblingForceLinks(s) { validateDiplomacyLinks(s); validateSiblingRivalLinks(s); validateSiblingAgendaLinks(s); }

const find = (items, id) => items.find(item => item.id === id);
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const ok = message => ({ ok: true, message });
const no = message => ({ ok: false, message });
const WORLD_IDS = new Set([...WORLD_SITES, ...STAR_SYSTEMS].map(site => site.id));
const EXPANSION_COST = 180;
const INITIAL_STOCK = 180;
const INITIAL_BODY = ['heart', 'feeder', 'collector', 'senses', 'cortex'];
const EXPANSION_BODY = ['heart', 'feeder', 'collector'];
const baseCost = ids => ids.reduce((sum, id) => sum + find(ORGANS, id).cost, 0);

export function createSibling() {
  return {
    version: 4, agenda: createSiblingAgenda(), rivalry: createSiblingRivalry(), knownSites: [], militaryClock: 0, diplomacy: createSiblingDiplomacy(),
    awakened: false, awakenedAt: 0, name: 'Bracken', personality: 'cultivator',
    relation: 0, biomass: 0, project: null, holdings: [], discoveries: [],
    pact: false, fused: false, perspective: null, cooldown: 0, giftCooldown: 0,
    earned: 0, spent: 0, lost: 0,
  };
}

function bodies(s) {
  return s.sibling.holdings.map(id => find(s.sites, id)).filter(site => site && site.owner === 'sibling' && !site.owned);
}
function sync(s) {
  // This is a display aggregate, never a second spendable inventory.
  s.sibling.biomass = bodies(s).reduce((sum, site) => sum + site.biomass, 0);
}
export const syncSibling = sync;
export function siblingHasSupport(s, siteId) { return !!s.sibling?.awakened && !s.sibling.fused && bodies(s).some(site => site.id === siteId && site.organs.heart > 0); }
export function siblingKnows(s, siteId) { return !!s.sibling?.knownSites.includes(siteId); }
export function siblingMaintenanceFactor(s, siteId) { const site = find(s.sites, siteId); return siblingHasSupport(s, siteId) ? siblingOperatingQuote(s, site).maintenanceFactor : 0; }
export function siblingFleetBuildFactor(s,job,work,dt,api={}){const site=find(s.sites,job.siteId);return siblingHasSupport(s,job.siteId)?siblingOperatingQuote(s,site,api).fleetFactors[job.id]||0:0;}
export function siblingDefense(s, siteId) { const site = find(s.sites, siteId); return siblingHasSupport(s, siteId) ? (groupEffects(s, site, 'sibling').defense + distributedBodyOperatingCount(s, site, 'shell') * 3) * siblingMaintenanceFactor(s, siteId) : 0; }
function capital(site) {
  return ORGANS.reduce((sum, organ) => sum + (site.organCosts[organ.id] || []).reduce((n, cost) => n + cost, 0), 0);
}
function install(site, ids, api) {
  site.organs = api.counts(); site.organCosts = api.tissue();
  for (const id of ids) { site.organs[id]++; site.organCosts[id].push(find(ORGANS, id).cost); }
}
function eligible(s, site) {
  return site && WORLD_IDS.has(site.id) && (site.act || 1) <= s.campaign.act && !site.owned && site.owner === null && !site.population && !site.industry
    && !s.projects.some(project => project.kind === 'colonize' && project.target === site.id);
}
function expansionTarget(s, source) {
  return source.neighbors.map(id => find(s.sites, id)).find(site => eligible(s, site) && !(s.campaign.act >= 4 && site.act >= 4) && bodyFits(s, site, EXPANSION_BODY));
}
function bodyFits(s, site, ids) {
  const projected = { ...site, organs: { ...site.organs } };
  for (const id of ids) {
    if (anatomyBuildReason(s, projected, id)) return false;
    projected.organs[id]++;
  }
  return true;
}
function knowsRequirements(s, requirements) {
  return requirements.every(id => find(ORGANS, id) ? bodies(s).some(site => site.organs[id] > 0) : s.sibling.discoveries.includes(id));
}
export function siblingOperatingQuote(s, site, api = {}) {
  const sibling = s.sibling;
  const physical = bodyOperatingQuote(s, site, { mobileEnergy: groupEffects(s, site, 'sibling').energy });
  const { supply, maintenance, fuelCapacity, fuelFactor } = physical;
  const available = Math.max(0, supply - maintenance), service = siblingAccordDemand(s, site.id) + hungerMarineServiceDemand(s,site);
  const serviceFactor = service ? Math.min(1, available / service) : 1;
  const marineWork=siblingMarineWork(s,site);
  const working = !!marineWork || sibling.project?.siteId === site.id || siblingAccordWorking(s, site.id) || siblingRivalWorking(s, site.id);
  const workDefinition=marineWork || (sibling.project?.siteId===site.id?(sibling.project.kind==='research'?find(DISCOVERIES,sibling.project.target):sibling.project.kind==='build'?find(ORGANS,sibling.project.target):null):null);
  const workEnergy=workDefinition?.energy||2, attention=bodies(s).reduce((n,t)=>n+distributedBodyOperatingCount(s,t,'cortex')*3+ORGANS.reduce((v,o)=>v+(o.attentionSupply||0)*distributedBodyOperatingCount(s,t,o.id),0),0),workAttention=workDefinition?.attention||1;
  const projectFactor = working && attention>=workAttention ? Math.min(1, Math.max(0, available - service * serviceFactor) / workEnergy) : 0;
  const capacity = hungerMarineEffects(s,site).gatherMultiplier * ORGANS.reduce((n,o)=>n+(o.rate||0)*distributedBodyOperatingCount(s,site,o.id),0) * (sibling.personality === 'consumer' ? 1.4 : .9) * (sibling.discoveries.includes('symbiosis') ? 1.15 : 1);
  let unallocated=Math.max(0,available-service*serviceFactor-projectFactor*workEnergy);
  const fleetJobs=(api.fleetConstructionWork?.(s)||[]).filter(j=>j.actorId==='sibling'),fleetFactors={},fleetAttention=fleetJobs.reduce((n,j)=>n+j.attention,0),ordinaryAttention=sibling.project?(find(DISCOVERIES,sibling.project.target)?.attention||find(ORGANS,sibling.project.target)?.attention||1):0;
  for(const j of fleetJobs.filter(j=>j.siteId===site.id)){const factor=attention>=ordinaryAttention+fleetAttention?Math.min(1,unallocated/Math.max(1,j.energy)):0;fleetFactors[j.id]=factor;unallocated-=factor*j.energy;}
  return { ...physical, serviceFactor, projectFactor, fleetFactors, gather: Math.min(capacity,unallocated) };
}
function begin(s, source, kind, target, cost, duration, api) {
  if (source.biomass < cost) return false;
  source.biomass -= cost; s.sibling.spent += cost;
  s.sibling.project = { id: `r${++s.serial}`, kind, target, siteId: source.id, cost, duration, progress: 0 };
  const label = kind === 'expand' ? `a new body in ${find(s.sites, target).name}` : kind === 'research' ? find(DISCOVERIES, target).name : kind === 'creature' ? find(CREATURES, target).name : find(ORGANS, target).name;
  api.note(s, `${s.sibling.name} commits ${cost} of its own biomass to ${label}.`);
  return true;
}
function planBuild(s, source, id, rates, api) {
  let organ = find(ORGANS, id);
  const price = candidate => Math.ceil(candidate.cost * 1.25 ** source.organs[candidate.id]);
  if (source.organs[id] >= 8 || (organ.act||1)>s.campaign.act || !knowsRequirements(s, organ.requires) || source.biomass < price(organ) + 60) return false;
  if (anatomyBuildReason(s, source, id)) {
    const blocked = anatomyPlan(s, source, id), support = ['carrier_gate','relay','conduit'].map(x=>find(ORGANS,x)).find(o=>knowsRequirements(s,o.requires)&&(o.act||1)<=s.campaign.act&&!anatomyBuildReason(s,source,o.id))||find(ORGANS,'conduit');
    // Only this actor’s own paid discoveries can justify advanced support.
    if (!blocked.before || source.organs[support.id] >= 8 || !knowsRequirements(s, support.requires)
      || source.biomass < price(support) + 60 || anatomyBuildReason(s, source, support.id)
      || rates.supply - rates.maintenance <= support.energy) return false;
    const plan = anatomyPlan(s, source, support.id);
    if (!(blocked.after.spaceUsed > blocked.after.spaceCapacity && plan.spaceGain > plan.extraSpace
      || blocked.after.supportUsed > blocked.after.supportCapacity && plan.supportGain > plan.extraLoad)) return false;
    organ = support;
  }
  const projected = { ...source, biomass: source.biomass - price(organ), organs: { ...source.organs, [organ.id]: (source.organs[organ.id] || 0) + 1 } };
  const projectedState = { ...s, sites: s.sites.map(t => t.id === source.id ? projected : t) };
  const nextPower = bodyOperatingQuote(projectedState, projected, { mobileEnergy: groupEffects(s, source, 'sibling').energy });
  if (nextPower.maintenanceDeficit > 1e-8 || nextPower.available < 2) return false;
  return begin(s, source, 'build', organ.id, price(organ), organ.duration, api);
}

function powerOrgan(s, source) {
  const before = siblingOperatingQuote(s, source);
  return ['collector', 'solar', 'furnace'].map(id => find(ORGANS, id)).filter(o => o && (o.act || 1) <= s.campaign.act && knowsRequirements(s, o.requires)).find(o => {
    const next = { ...source, organs: { ...source.organs, [o.id]: (source.organs[o.id] || 0) + 1 } };
    const state = { ...s, sites: s.sites.map(t => t.id === source.id ? next : t) };
    return bodyOperatingQuote(state, next, { mobileEnergy: groupEffects(s, source, 'sibling').energy }).available > before.available + 1;
  });
}
function plan(s, api) {
  const sibling = s.sibling;
  for(const t of bodies(s))if(siblingMarineWork(s,t)||siblingMarinePlan(s,t,api)||siblingMarineNeedsAdaptation(s,t))return true;
  const sources = bodies(s).sort((a, b) => b.biomass - a.biomass);
  for (const source of sources) {
    const target = expansionTarget(s, source);
    if (target && source.biomass >= EXPANSION_COST + 60) return begin(s, source, 'expand', target.id, EXPANSION_COST, 100, api);
  }
  for (const source of sources) {
    const rates = siblingOperatingQuote(s, source, api);
    const anatomy = rates.supply - rates.maintenance < 3 ? powerOrgan(s, source)?.id : source.organs.feeder < 4 ? 'feeder' : !source.organs.nursery ? 'nursery' : !source.organs.senses ? 'senses' : !source.organs.cortex ? 'cortex' : null;
    const researchOrder = sibling.personality === 'cultivator' ? ['symbiosis', 'defense', 'mobility', 'sovereignty'] : ['defense', 'sovereignty', 'symbiosis', 'mobility'];
    const research = researchOrder.map(id => find(DISCOVERIES, id)).find(pattern => !sibling.discoveries.includes(pattern.id) && knowsRequirements(s, pattern.requires));
    if (research && source.biomass >= research.cost + 60) return begin(s, source, 'research', research.id, research.cost, research.duration, api);
    if (anatomy && planBuild(s, source, anatomy, rates, api)) return true;
    if (!anatomy && source.organs.nursery) {
      const counts = groupTotals(s, 'sibling');
      const role = ['warden', 'envoy', 'scout'].map(id => find(CREATURES, id)).find(d => counts[d.id] < (d.id === 'warden' ? Math.max(2, sources.length) : d.id === 'envoy' && s.campaign.act >= 4 && !sibling.rivalry.plan ? 2 : 1) && knowsRequirements(s, d.requires) && source.biomass >= d.cost + 100 && rates.supply - rates.maintenance >= d.energy + 2);
      if (role) return begin(s, source, 'creature', role.id, role.cost, role.duration, api);
    }
    const next=siblingNextDevelopment(s);
    if(next){const d=next.definition;
      const powerChoice = powerOrgan(s, source);
      if(rates.supply-rates.maintenance<Math.max(4,d.energy||0)+1 && powerChoice && planBuild(s,source,powerChoice.id,rates,api))return true;
      const attention=distributedBodyOperatingCount(s,source,'cortex')*3+ORGANS.reduce((n,o)=>n+(o.attentionSupply||0)*distributedBodyOperatingCount(s,source,o.id),0);
      if(attention<(d.attention||1)&&planBuild(s,source,'cortex',rates,api))return true;
      if(next.kind==='build'&&planBuild(s,source,d.id,rates,api))return true;
      if(next.kind==='build' && powerChoice && planBuild(s,source,powerChoice.id,rates,api))return true;
      if (!powerChoice && rates.available < Math.max(4,d.energy||0)+1) {
        const heat = ['alien_digest', 'thermal_symbiosis'].map(id => find(DISCOVERIES,id)).find(q => q && !sibling.discoveries.includes(q.id) && knowsRequirements(s,q.requires));
        if (heat && source.biomass >= heat.cost + 120 && rates.available >= heat.energy) return begin(s,source,'research',heat.id,heat.cost,heat.duration,api);
      }
      if(next.kind==='research'&&attention>=d.attention&&rates.supply-rates.maintenance>=d.energy&&source.biomass>=d.cost+120)return begin(s,source,'research',d.id,d.cost,d.duration,api);
    }
  }
  return false;
}

function finishOwnProject(s, api) {
  const sibling = s.sibling, project = sibling.project, source = find(s.sites, project.siteId);
  if (project.kind === 'build') {
    source.organs[project.target]++; source.organCosts[project.target].push(project.cost);
    api.note(s, `${sibling.name} completes ${find(ORGANS, project.target).name.toLowerCase()} in ${source.name}.`);
  } else if (project.kind === 'research') {
    if (!sibling.discoveries.includes(project.target)) sibling.discoveries.push(project.target);
    if(project.target==='stellar_navigation')for(const t of STAR_SYSTEMS)if(!sibling.knownSites.includes(t.id))sibling.knownSites.push(t.id);
    siblingResearchFinished(s,project,api);
    api.note(s, `${sibling.name} develops ${find(DISCOVERIES, project.target).name}. Its knowledge can become part of a future fusion.`);
  } else if (project.kind === 'creature') {
    addGroup(s, { actorId: 'sibling', formId: project.target, siteId: source.id, capital: [project.cost] });
    api.note(s, `${sibling.name} completes a paid ${find(CREATURES, project.target).name} at ${source.name}. Its body and upkeep belong to this mind.`);
  } else {
    const target = find(s.sites, project.target);
    if (!eligible(s, target) || !source.neighbors.includes(target.id)) {
      // A competing claimant can win during construction. The expedition returns
      // surviving material rather than appropriating an existing owner's region.
      const refund = project.cost * .5;
      source.biomass += refund; sibling.lost += project.cost - refund;
      api.note(s, `${sibling.name} abandons its contested expansion and recovers ${refund} biomass. No existing territory changes hands.`, 'warning');
    } else {
      target.owner = 'sibling'; target.owned = false; target.core = false; target.discovered = true; target.ruined = false;
      install(target, EXPANSION_BODY, api);
      sibling.holdings.push(target.id);
      sibling.lost += project.cost - baseCost(EXPANSION_BODY);
      api.note(s, `${sibling.name} establishes a heart in ${target.name}. Its reserved material became real anatomy; the expedition consumed the remainder.`, 'story');
    }
  }
  sibling.project = null; sibling.cooldown = 20;
}

function militaryTick(s, dt, api) {
  const mind = s.sibling; mind.militaryClock = Math.min(30, mind.militaryClock + dt);
  if (mind.militaryClock < 30) return; mind.militaryClock = 0;
  if (s.forces.operations.some(o => o.actorId === 'sibling' && ['moving', 'fighting', 'holding'].includes(o.status))) return;
  const roots = bodies(s);
  for (const source of roots) {
    const groups = groupsAvailable(s, 'sibling', 'warden', source.id).filter(g => g.readiness >= .6);
    if (!groups.length || source.biomass < 100) continue;
    const target = source.neighbors.map(id => find(s.sites, id)).find(site => roots.includes(site) && groupEffects(s, site, 'sibling').defense < groupEffects(s, source, 'sibling').defense && groups.length > 1) || source;
    if (launchOperation(s, { actorId: 'sibling', kind: 'defend', sourceId: source.id, siteId: target.id, groupIds: [groups[0].id], support: 40, withdrawAt: .4 }, api).ok) return;
  }
}

function perspectiveTick(s, dt, api) {
  const sibling = s.sibling, perspective = sibling.perspective;
  if (!perspective) return;
  const conflict = perspective.preferredFeed === 'cultivate' ? s.campaign.policies.feed === 'consume' : s.campaign.policies.feed === 'cultivate';
  perspective.loyalty = clamp(perspective.loyalty + dt * (conflict ? -.025 : .008), 0, 100);
  perspective.reviewIn = Math.max(0, perspective.reviewIn - dt);
  if (conflict && !perspective.proposal && perspective.reviewIn === 0) {
    perspective.proposal = perspective.preferredFeed;
    api.note(s, `${sibling.name}'s voice remains inside you: “We joined our bodies, not our reasons. I propose that we ${perspective.preferredFeed === 'cultivate' ? 'cultivate the places that sustain us' : 'gather decisively before the old lineage arrives'}.” A counterproposal awaits your answer.`, 'story');
  }
}

export function siblingTick(s, forecast, dt, api) {
  const sibling = s.sibling;
  if (!sibling || !Number.isFinite(dt) || dt <= 0) return;
  if (sibling.fused) { siblingAgendaTick(s,forecast,dt,api); perspectiveTick(s, dt, api); return; }
  if (!sibling.awakened) {
    if (s.campaign.act < 3 || s.elapsed - s.campaign.enteredAt < 120) return;
    const site = s.sites.find(location => location.act >= 3 && location.act <= s.campaign.act && eligible(s, location) && bodyFits(s, location, INITIAL_BODY));
    if (!site) return;
    sibling.awakened = true; sibling.awakenedAt = s.elapsed;
    sibling.personality = initialSiblingOutlook(s);
    sibling.relation = s.campaign.path === 'partnership' ? 10 : 0;
    sibling.holdings = [site.id]; sibling.knownSites = [site.id, ...site.neighbors.filter(id => (find(s.sites, id)?.act || 1) <= s.campaign.act)]; sibling.discoveries = ['language', 'rooting']; sibling.cooldown = 15;
    site.owner = 'sibling'; site.owned = false; site.core = false; site.discovered = true; site.ruined = false;
    const arrivalStock=INITIAL_STOCK+(hungerMarineHabitat(site)?.id==='deep'?900:0);
    install(site, INITIAL_BODY, api); site.biomass += arrivalStock;
    sibling.earned += arrivalStock + baseCost(INITIAL_BODY); sibling.spent += baseCost(INITIAL_BODY);
    api.note(s, `Another seed wakes in ${site.name}. It names itself ${sibling.name}. Its arriving body carries ${arrivalStock} stored biomass and ${baseCost(INITIAL_BODY)} biomass already embodied in organs. ${sibling.personality === 'cultivator' ? 'It tends the land beneath its roots.' : 'It gathers quickly and watches the horizon.'} Its reserves are its own.`, 'story');
    sync(s); return;
  }
  sibling.giftCooldown = Math.max(0, sibling.giftCooldown - dt);
  const remaining = bodies(s);
  sibling.holdings = remaining.map(site => site.id);
  if (sibling.project && !remaining.some(site => site.id === sibling.project.siteId)) {
    sibling.lost += sibling.project.cost; sibling.project = null;
    api.note(s, `${sibling.name} loses the anatomy supporting its unfinished project. The committed material cannot be spent again.`, 'warning');
  }
  if (!remaining.length) { siblingRivalTick(s, {}, dt, api); siblingAgendaTick(s,forecast,dt,api); sibling.biomass = 0; if(!api.fleetVessels?.(s,'sibling').some(v=>v.lostAt===null))sibling.pact = false; return; }
  for (const site of remaining) for (const id of [site.id, ...(site.organs.senses ? site.neighbors : [])]) if ((find(s.sites, id)?.act || 1) <= s.campaign.act && !sibling.knownSites.includes(id)) sibling.knownSites.push(id);
  for (const g of s.forces.groups.filter(g => g.actorId === 'sibling' && g.formId === 'scout' && g.location.kind === 'site')) { const site = find(s.sites, g.location.siteId); for (const id of [site.id, ...site.neighbors]) if ((find(s.sites, id)?.act || 1) <= s.campaign.act && !sibling.knownSites.includes(id)) sibling.knownSites.push(id); }
  let projectFactor = 0; const localRates = {};
  for (const site of remaining) {
    while (distributedBodySiblingPreserve(s,site,(state,body)=>siblingOperatingQuote(state,body,api),api)) {}
    const rates = siblingOperatingQuote(s, site, api); localRates[site.id] = rates; const fuel=Math.min(site.biomass,rates.fuel*dt);site.biomass-=fuel;sibling.spent+=fuel;
    const healing = rates.maintenanceDeficit === 0 && site.health < 1 ? Math.min(.1 * dt, site.biomass, (1 - site.health) * 20) : 0;
    site.biomass -= healing; sibling.spent += healing;
    const condition = advanceBodyCondition(site, rates, dt, { healingRate: healing / dt / 20 });
    if (condition.warning) api.note(s, `${sibling.name}'s body at ${site.name} lacks operating power. Its tissue has the same 60-second grace as yours.`, 'warning');
    if (condition.collapsed) { siblingLoseSite(s, site.id, api); site.ruined = true; api.note(s, `${sibling.name}'s body at ${site.name} collapses after its power shortage. Its surviving history is not erased.`, 'warning'); continue; } const gathered = Math.min(site.feedstock, rates.gather * dt);
    siblingMarineTick(s,site,dt,rates);
    loseFoodSourceCondition(s,`site:${site.id}:ecology`,gathered,site.feedstock);site.feedstock -= gathered; site.biomass += gathered; sibling.earned += gathered;
    const ceiling = find([...WORLD_SITES,...STAR_SYSTEMS], site.id).feedstock;
    site.feedstock = Math.min(ceiling, site.feedstock + hungerMarineEffects(s,site).regenMultiplier * (site.regen * (sibling.personality === 'consumer' ? 0 : sibling.personality === 'cultivator' ? 1.5 : 1)+ORGANS.reduce((n,o)=>n+(o.regen||0)*distributedBodyOperatingCount(s,site,o.id)*(o.fuel?rates.fuelFactor:1),0)*rates.maintenanceFactor) * dt);
    if (sibling.project?.siteId === site.id) projectFactor = rates.projectFactor;
  }
  siblingRivalTick(s, localRates, dt, api);
  if (sibling.project) {
    sibling.project.progress = Math.min(sibling.project.duration, sibling.project.progress + dt * projectFactor);
    if (sibling.project.progress >= sibling.project.duration) finishOwnProject(s, api);
  } else if (!siblingRivalActive(s)) {
    sibling.cooldown = Math.max(0, sibling.cooldown - dt);
    if (!sibling.cooldown && !bodies(s).some(t=>siblingMarineWork(s,t)||siblingMarinePlan(s,t,api)||siblingMarineNeedsAdaptation(s,t)) && !sibling.diplomacy.agreements.some(a => a.status === 'negotiating') && !planSiblingRival(s, api) && !planSiblingDiplomacy(s, api) && !plan(s, api)) sibling.cooldown = 5;
  }
  siblingDiplomacyTick(s, localRates, dt, api); siblingAgendaTick(s,forecast,dt,api); militaryTick(s, dt, api);
  if (sibling.pact) sibling.relation = clamp(sibling.relation + dt * .002, -100, 100);
  sync(s);
}

export function siblingProjectReason(s, project) {
  if (project.kind !== 'sibling') return '';
  const sibling = s.sibling;
  if (sibling?.fused) return 'Your bodies are already joined.';
  if (!sibling?.awakened || !bodies(s).length) return 'No surviving sibling body can enter this agreement.';
  if (project.target === 'pact') return sibling.pact ? 'A sibling pact is already in force.' : sibling.relation < 20 ? 'Bracken requires 20 relations before agreeing to a pact.' : '';
  if (project.target === 'fuse') return !sibling.pact ? 'Establish a sibling pact first.' : sibling.relation < 50 ? 'Bracken requires 50 relations before agreeing to fusion.' : '';
  return 'Unknown sibling agreement.';
}
function actionReason(s, target, api) {
  const reason = siblingProjectReason(s, { kind: 'sibling', target });
  if (reason) return reason;
  if (s.projects.some(project => project.kind === 'sibling')) return 'An agreement with Bracken is already underway.';
  return api.projectReason(s, target === 'pact' ? 120 : 300, api.home(s), target === 'pact' ? 1 : 2);
}
function giftReason(s, api) {
  if (s.sibling?.fused) return 'Your reserves already belong to the joined body.';
  if (!s.sibling?.awakened || !bodies(s).length) return 'Wait until another seed has established a body.';
  if (s.sibling.giftCooldown) return `Another gift can leave in ${Math.ceil(s.sibling.giftCooldown)} seconds.`;
  return api.projectReason(s, 60, api.home(s), 0);
}

export function siblingAction(s, action, p, api) {
  const agendaResult=siblingAgendaAction(s,action,p,api);if(agendaResult){sync(s);return agendaResult;}
  const rivalResult=siblingRivalAction(s,action,p,api);if(rivalResult){sync(s);return rivalResult;}
  if (!['sibling-gift', 'sibling-pact', 'sibling-fuse', 'sibling-accept', 'sibling-decline'].includes(action)) return null;
  const sibling = s.sibling;
  if (!sibling) return no('No other seed is known.');
  if (action === 'sibling-gift') {
    const reason = giftReason(s, api); if (reason) return no(reason);
    const home = api.home(s), recipient = bodies(s)[0];
    home.biomass -= 60; s.stats.spent += 60;
    recipient.biomass += 60; sibling.earned += 60;
    sibling.relation = Math.min(100, sibling.relation + 15); sibling.giftCooldown = 30;
    sync(s); api.note(s, `Your gift transfers 60 biomass into ${sibling.name}'s reserve at ${recipient.name}. Relations improve by 15.`);
    return ok();
  }
  if (action === 'sibling-pact' || action === 'sibling-fuse') {
    const target = action === 'sibling-pact' ? 'pact' : 'fuse', reason = actionReason(s, target, api);
    if (reason) return no(reason);
    return api.start(s, 'sibling', target, target === 'pact' ? 'A boundary between kindred minds' : 'Two histories within one body', target === 'pact' ? 120 : 300, target === 'pact' ? 60 : 120, api.home(s), target === 'pact' ? 1 : 2, target === 'pact' ? 2 : 3);
  }
  const perspective = sibling.perspective;
  if (!sibling.fused || !perspective?.proposal) return no('Bracken has no counterproposal awaiting an answer.');
  if (action === 'sibling-accept') {
    if(s.campaign.policies.feed!==perspective.proposal){const why=hungerSovereigntyReason(s,'policy-feed',{id:perspective.proposal},api);if(why)return no(why);}
    s.campaign.policies.feed = perspective.proposal;
    perspective.loyalty = Math.min(100, perspective.loyalty + 12); perspective.accepted++;
    api.note(s, `You accept ${sibling.name}'s counterproposal. The joined body's feeding policy becomes ${perspective.proposal}; the change affects its actual gathering and regeneration.`, 'story');
  } else {
    perspective.loyalty = Math.max(0, perspective.loyalty - 10); perspective.refused++;
    api.note(s, `You refuse ${sibling.name}'s counterproposal. Your policy remains, and the disagreement remains inside you.`, 'story');
  }
  perspective.proposal = null; perspective.reviewIn = 180;
  return ok();
}

export function siblingComplete(s, project, api) {
  if (project.kind !== 'sibling') return false;
  const reason = siblingProjectReason(s, project), sibling = s.sibling;
  if (reason) { api.note(s, `The sibling agreement cannot complete: ${reason}`, 'warning'); return true; }
  if (project.target === 'pact') {
    sibling.pact = true; sibling.relation = Math.min(100, sibling.relation + 10);
    api.note(s, `${sibling.name} accepts a pact. Each mind keeps its territory and reserves; either can now propose joining their bodies.`, 'story');
    return true;
  }
  preserveSiblingCommitments(s);
  endSiblingRival(s, api, false, 'Consensual fusion replaces the separate territorial claim.');
  endSiblingAccords(s, api);
  for (const r of [...s.forces.reservations]) if (r.actorId === 'sibling') releaseForceGroups(s, r.id);
  if (sibling.project) {
    const source = find(s.sites, sibling.project.siteId), refund = sibling.project.cost * (1 - sibling.project.progress / sibling.project.duration);
    source.biomass += refund; sibling.lost += sibling.project.cost - refund; sibling.project = null;
  }
  const inherited = bodies(s);
  const fleet=api.fuseSiblingFleet?.(s)||{};
  let receivedStock = fleet.receivedStock||0, receivedCapital = (fleet.receivedCapital||0)+siblingMarineFuse(s,inherited.map(t=>t.id));
  for (const site of inherited) {
    receivedStock += site.biomass; receivedCapital += capital(site);
    site.owner = null; site.owned = true; site.discovered = true;
  }
  for (const group of s.forces.groups.filter(g => g.actorId === 'sibling')) { receivedCapital += group.capital.reduce((n, c) => n + c, 0); receivedStock += group.biomass; group.actorId = 'player'; }
  for (const operation of s.forces.operations.filter(o => o.actorId === 'sibling' && ['moving', 'fighting', 'holding'].includes(o.status))) { receivedStock += operation.support; operation.actorId = 'player'; }
  s.creatures = groupTotals(s);
  // Installed tissue arrives with the acquisition; it is not also liquid stock.
  s.stats.gathered += receivedStock + receivedCapital; s.totalGathered += receivedStock + receivedCapital; s.stats.spent += receivedCapital;
  for (const pattern of sibling.discoveries) if (!s.discoveries.includes(pattern)) s.discoveries.push(pattern);
  sibling.fused = true; sibling.biomass = 0; sibling.cooldown = 0; sibling.giftCooldown = 0;
  sibling.perspective = { loyalty: Math.max(65, sibling.relation), preferredFeed: siblingPreferredFeed(s), proposal: null, reviewIn: 180, accepted: 0, refused: 0 };
  api.note(s, `${sibling.name} joins you. ${inherited.length} actual regions, ${Math.floor(receivedStock)} stored, carried and committed biomass and ${Math.floor(receivedCapital)} embodied biomass become shared anatomy. Its knowledge joins yours; its perspective does not disappear.`, 'story');
  return true;
}

/** Read-only forecast of the same anatomy after the proposed controller and policy transition. */
export function siblingFusionPreview(s, api = {}) {
  if (!s.sibling?.awakened || s.sibling.fused || !api.bodyOperatingQuote) return null;
  const inherited = bodies(s), ids = new Set(inherited.map(t => t.id));
  const candidate = { ...s,
    sites: s.sites.map(t => ids.has(t.id) ? { ...t, owned: true, owner: null } : t),
    sibling: { ...s.sibling, fused: true },
    hungerMarine: {...s.hungerMarine,structures:(s.hungerMarine?.structures||[]).map(j=>j.ownerAtStart==='sibling'&&ids.has(j.siteId)?{...j,ownerAtStart:null}:j)},
    discoveries: [...new Set([...s.discoveries, ...s.sibling.discoveries])],
    forces: { ...s.forces, groups: s.forces.groups.map(g => g.actorId === 'sibling' ? { ...g, actorId: 'player' } : g) },
  };
  const rows = inherited.map(t => {
    const before = siblingOperatingQuote(s, t, api), after = api.bodyOperatingQuote(candidate, find(candidate.sites, t.id));
    const summary = q => ({ supply: q.supply, maintenance: q.maintenance, deficit: q.maintenanceDeficit,
      spare: q.available, fuel: q.fuel, fuelFactor: q.fuelFactor, survivalWindow: q.survivalWindow });
    return { siteId: t.id, name: t.name, reserve: t.biomass, before: summary(before), after: summary(after),
      maintenanceChange: after.maintenance - before.maintenance };
  });
  return { rows, shortfalls: rows.filter(r => r.after.deficit > 1e-8).length,
    currentFeed: siblingPreferredFeed(s), joinedFeed: s.campaign.policies.feed,
    policy: s.hungerSovereignty?.strategy || null,
    explanation: 'The same habitat, fuel and preservation rules apply before and after joining. The joined body adopts your explicit policies and local commitments. This is the current anatomy; unfinished construction may change it before fusion completes.' };
}

export function siblingView(s, api) {
  if (!s.sibling) return null;
  const sibling = s.sibling, holdings = sibling.holdings.map(id => find(s.sites, id)).filter(Boolean);
  const project = sibling.project;
  return {
    ...sibling, fusionPreview: siblingFusionPreview(s, api), agenda: siblingAgendaView(s,api), rival: siblingRivalView(s), competition: siblingDiplomacyView(s), formations: s.forces.groups.filter(g => g.actorId === 'sibling').map(g => ({ ...structuredClone(g), name: find(CREATURES, g.formId)?.name || g.formId, bodies: g.capital.length, capital: g.capital.reduce((n, c) => n + c, 0), locationName: g.location.kind === 'travel' ? `${find(s.sites, g.location.from).name} → ${find(s.sites, g.location.to).name}` : find(s.sites, g.location.siteId)?.name || 'Ark' })),
    holdings: holdings.map(site => ({ siteId: site.id, name: site.name, biomass: site.biomass, feedstock: site.feedstock, gather: sibling.fused ? 0 : Math.min(siblingOperatingQuote(s, site).gather, site.feedstock / .25) })),
    projectLabel: project ? `${project.kind === 'expand' ? `Reach ${find(s.sites, project.target).name}` : project.kind === 'build' ? find(ORGANS, project.target).name : project.kind === 'creature' ? find(CREATURES, project.target).name : find(DISCOVERIES, project.target).name} · ${Math.floor(project.progress / project.duration * 100)}%` : sibling.fused ? 'A second perspective within you' : 'Considering its own needs',
    expansionReason: !sibling.awakened ? 'The other seed has not appeared.' : sibling.fused ? 'Your territories are now joined.' : bodies(s).some(site => expansionTarget(s, site)) ? '' : 'No unclaimed neighboring region is currently available.',
    giftReason: giftReason(s, api), pactReason: actionReason(s, 'pact', api), fuseReason: actionReason(s, 'fuse', api),
  };
}

export function restoreSibling(raw, s, validators) {
  const { numeric, boolean, string, fail } = validators, result = createSibling();
  const shape = (value, keys) => {
    if (!value || typeof value !== 'object' || Array.isArray(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) fail();
    if (Object.keys(value).some(key => !keys.includes(key)) || keys.some(key => !Object.hasOwn(value, key))) fail();
  };
  const choice = (value, choices) => { if (!choices.includes(value)) fail(); return value; };
  const integer = value => { const checked = numeric(value); if (!Number.isSafeInteger(checked)) fail(); return checked; };
  const identities = (value, allowed) => {
    if (!Array.isArray(value) || value.length > allowed.size || new Set(value).size !== value.length || value.some(id => typeof id !== 'string' || !allowed.has(id))) fail();
    return [...value];
  };
  const legacy = !!validators.legacyCompetition && raw.version === undefined;
  const oldAgenda = raw.version!==4;
  const oldRival = legacy || !!validators.legacyRivalry && raw.version === 2;
  shape(raw, Object.keys(result).filter(k => !(oldAgenda&&k==='agenda') && !(oldRival && k === 'rivalry') && (!legacy || !['version', 'knownSites', 'militaryClock', 'diplomacy'].includes(k))));
  if (!legacy && raw.version !== (oldRival ? 2 : oldAgenda ? 3 : 4)) fail();
  result.agenda=restoreSiblingAgenda(raw.agenda,s,oldAgenda);
  result.rivalry = restoreSiblingRivalry(raw.rivalry, s, oldRival);
  result.knownSites = legacy ? [...raw.holdings] : identities(raw.knownSites, new Set(s.sites.map(site => site.id)));
  result.militaryClock = legacy ? 0 : numeric(raw.militaryClock, 0, 30);
  result.diplomacy = restoreSiblingDiplomacy(raw.diplomacy, s, legacy);
  result.awakened = boolean(raw.awakened); result.awakenedAt = numeric(raw.awakenedAt, 0, s.elapsed);
  result.name = choice(raw.name, ['Bracken']); result.personality = choice(raw.personality, Object.keys(SIBLING_OUTLOOKS));
  result.relation = numeric(raw.relation, -100, 100); result.biomass = numeric(raw.biomass);
  result.holdings = identities(raw.holdings, WORLD_IDS);
  result.discoveries = identities(raw.discoveries, new Set(DISCOVERIES.map(pattern => pattern.id)));
  result.pact = boolean(raw.pact); result.fused = boolean(raw.fused);
  result.cooldown = numeric(raw.cooldown, 0, 60); result.giftCooldown = numeric(raw.giftCooldown, 0, 30);
  result.earned = numeric(raw.earned); result.spent = numeric(raw.spent); result.lost = numeric(raw.lost);
  if (raw.project !== null) {
    shape(raw.project, ['id', 'kind', 'target', 'siteId', 'cost', 'duration', 'progress']);
    const project = raw.project, id = string(project.id, 80), kind = choice(project.kind, ['build', 'research', 'expand', ...(!legacy ? ['creature'] : [])]);
    if (!/^r[1-9]\d*$/.test(id)) fail();
    const targetIds = kind === 'build' ? ORGANS.map(organ => organ.id) : kind === 'research' ? DISCOVERIES.map(pattern => pattern.id) : kind === 'creature' ? CREATURES.map(d => d.id) : [...WORLD_IDS];
    const target = choice(project.target, targetIds), siteId = choice(project.siteId, result.holdings), duration = numeric(project.duration, .25, 10000);
    result.project = { id, kind, target, siteId, cost: numeric(project.cost, 1, 1e6), duration, progress: numeric(project.progress, 0, duration) };
    if(!oldAgenda&&kind==='research'&&(project.cost!==find(DISCOVERIES,target).cost||duration!==find(DISCOVERIES,target).duration))fail();
    if(!oldAgenda&&kind==='build'&&(project.cost!==Math.ceil(find(ORGANS,target).cost*1.25**find(s.sites,siteId).organs[target])||duration!==find(ORGANS,target).duration))fail();
    if (kind === 'creature' && (project.cost !== find(CREATURES, target).cost || duration !== find(CREATURES, target).duration || project.progress >= duration || !find(s.sites, siteId).organs.nursery)) fail();
  }
  if (raw.perspective !== null) {
    shape(raw.perspective, ['loyalty', 'preferredFeed', 'proposal', 'reviewIn', 'accepted', 'refused']);
    const perspective = raw.perspective, preferredFeed = choice(perspective.preferredFeed, ['cultivate', 'consume']);
    result.perspective = { loyalty: numeric(perspective.loyalty, 0, 100), preferredFeed, proposal: choice(perspective.proposal, [null, preferredFeed]), reviewIn: numeric(perspective.reviewIn, 0, 180), accepted: integer(perspective.accepted), refused: integer(perspective.refused) };
  }
  if (result.diplomacy.agreements.some(a => a.status === 'negotiating') && result.project || (result.fused || !result.awakened) && result.diplomacy.agreements.some(a => a.status !== 'ended')) fail();
  if (!result.awakened && (result.fused || result.pact || result.project || result.holdings.length || result.discoveries.length || result.biomass || result.perspective)) fail();
  if(!result.fused&&result.agenda.inherited.length||result.agenda.researchPact&&(!result.project||result.project.kind!=='research'||result.project.id!==result.agenda.researchPact.projectId||result.project.target!==result.agenda.researchPact.discoveryId))fail();
  if (result.fused && (!result.pact || !result.perspective || result.project || result.biomass)) fail();
  if (!result.fused && result.perspective) fail();
  if (!result.fused) {
    let stock = 0;
    for (const id of result.holdings) {
      const site = find(s.sites, id);
      if (!site || site.owner !== 'sibling' || site.owned) fail();
      stock += site.biomass;
    }
    if (Math.abs(stock - result.biomass) > 1e-6 || s.sites.some(site => site.owner === 'sibling' && !result.holdings.includes(site.id))) fail();
  } else if (s.sites.some(site => site.owner === 'sibling')) fail();
  return result;
}

// Capture destroys the located body before another actor changes ownership.
export function siblingLoseSite(s, siteId, api = {}) {
  const site = find(s.sites, typeof siteId === 'string' ? siteId : siteId?.id);
  if (!site || site.owner !== 'sibling' || site.owned) return false;
  api.fleetLostSite?.(s,site.id,api); siblingMarineLose(s,site.id);
  siblingRivalLostSite(s,site.id,api);
  endSiblingAccords(s, api, site.id, true);
  if (s.sibling.project?.siteId === site.id) { s.sibling.lost += s.sibling.project.cost; s.sibling.project = null; }
  s.sibling.lost += capital(site) + site.biomass; loseActorSiteGroups(s, 'sibling', site.id, api);
  site.biomass = 0; site.core = false; site.owner = null;
  for (const key of Object.keys(site.organs)) { site.organs[key] = 0; site.organCosts[key] = []; }
  s.sibling.holdings = s.sibling.holdings.filter(id => id !== site.id); sync(s);
  if (!s.sibling.holdings.length) s.sibling.pact = false; return true;
}
