import {resolveFoodCondition,foodSourceIsolated} from './food-vulnerability.js';
import {deprecatedPathsEnabled} from './deprecated-paths.js';
import {humanFrontIncome} from './sustainable-human-front.js';
import { regionalDestructionQuote, regionalDestructionReason, regionalDestructionSupport, regionalCampaignScale } from './region-scale.js';
import { distributedBodyOperatingCount } from './distributed-body.js';
import {civicPowersProvisionalAccess} from './civic-powers-access.js';
import { recordLifeAccountOutcome } from './life-account.js';
import { hungerIncorporationDestructionReason, reconcileHungerIncorporationExternalLoss } from './hunger-incorporation.js';
import { hungerMindsDestructionReason } from './hunger-minds.js';
import { createRevelation, announceRevelation } from './revelation.js';
import { ORGANS as BASE_ORGANS } from './content.js';
import { LATE_ORGANS } from './late-content.js';
const ORGANS = [...BASE_ORGANS, ...LATE_ORGANS];
import { BLOCS } from './world-content.js';
import { daughterAt, centralAuthorityReason, governanceAction, governanceView, newDaughter, createDaughterCompact, createAccessAgreement, agreementAccess, territorialAccess } from './governance.js';

const find = (items, id) => items.find(item => item.id === id);
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const success = message => ({ ok: true, message });
const failure = message => ({ ok: false, message });
export { CAMPAIGN_PATTERNS } from './campaign-patterns.js';

export function createCampaign() {
  return { revelation:createRevelation(),act: 1, path: null, enteredAt: 0, publicCause: '', policies: { feed: 'mixed', authority: 'negotiated', mind: 'central' },
    daughters: [], eventsSeen: [], city: { status: 'unresolved', leader: 'Speaker Mara Venn', population: 2400000, arrears: 0, serviceSeconds: 0 },
    factions: Object.fromEntries(BLOCS.map(b => [b.id, { biomass: b.startingBiomass, relation: b.id === 'directorate' ? -20 : 0, treaty: false, awareness: false, knownSites: [], knownCapabilities: [], project: null, cooldown: 30, giftCooldown: 0, completed: 0, spent: 0, earned: 0, lost: 0 }])) };
}

export function regionalTransition(s, id, api) {
  if (s.campaign.path || !['partnership', 'dominion', 'exodus'].includes(id)) return;
  // Published v1 regional endings continue into Act III. Clear only that
  // matching chapter ending before announcing; final endings remain terminal.
  if (s.ending) {
    if (s.ending.kind !== id) return;
    s.ending = null;
  }
  const c = s.campaign;
  announceRevelation(s,id,api);
  c.path = id; c.act = Math.max(3,c.act);
  c.policies.authority = s.hungerSovereignty?.government?(s.hungerSovereignty.government==='dominion'?'rule':'negotiated'):id === 'dominion' ? 'rule' : 'negotiated';
  c.policies.feed = s.hungerSovereignty?.strategy?({cultivation:'cultivate',parasitism:'mixed',migratory:'mixed',conversion:'consume'}[s.hungerSovereignty.strategy]):id === 'exodus' ? 'consume' : id === 'partnership' ? 'cultivate' : 'mixed';
  for (const location of s.sites.filter(x => x.act === 3)) location.discovered = true;
  for (const [key, faction] of Object.entries(c.factions)) {
    faction.awareness = true;
    faction.relation += id === 'partnership' ? 20 : id === 'dominion' ? -10 : 0;
    // Recognition establishes existence, not the location of concealed reserve hearts.
    const h = api.home(s); if (h && !faction.knownSites.includes(h.id)) faction.knownSites.push(h.id);
    if (key === 'cities' && id === 'partnership') { const agreement=createAccessAgreement(s,key,api);if(agreement)faction.relation+=15; }
  }
  s.ending = null;
  api.note(s, `Your regional ${id} strategy becomes part of your continuing political history.`, 'story');
}

export function accessReason(s, site) {
  if (site.owner === 'sibling') return 'Bracken owns this body. A pact and consensual fusion can change that relationship.';
  if ((site.act || 1) > s.campaign.act) return `This place belongs to Act ${site.act}. Develop your campaign first.`;
  if (site.act >= 4 && !s.discoveries.includes('continental')) return 'Discover Thought across a continent first.';
  if (site.owner && s.campaign.policies.authority === 'rule') {
    return 'Secure this territory through a supplied operation. Station forces at an adjacent root and choose Secure in Operations.';
  } else if (site.owner && !territorialAccess(s,site) && !civicPowersProvisionalAccess(s,site.owner,site.id,'service-foothold') && !site.owned) return `Negotiate access with the ${BLOCS.find(b => b.id === site.owner)?.name || site.owner} in Operations → Agreements. Their territory is not yours to appropriate.`;
  return '';
}

export function authorityReason(s, site) {
  return centralAuthorityReason(s, site);
}

const CITY_SERVICE_PLANS=Object.freeze({shelter:{cost:400,duration:180},evacuate:{cost:180,duration:90},aid:{cost:100,duration:60},claim:{cost:150,duration:90}});
const cityChoice=id=>({sheltered:'shelter',evacuated:'evacuate',aided:'aid',claimed:'claim'}[id]||id);
export function campaignCityServiceTerms(id,regionalServiceTier){
  const choice=cityChoice(id),base=CITY_SERVICE_PLANS[choice];if(!base)return null;
  const tier=regionalServiceTier||1;
  return {...base,cost:base.cost*tier,duration:base.duration+(regionalServiceTier===undefined?0:30*Math.ceil(Math.log2(tier))),energy:3*Math.sqrt(tier),serviceEnergy:choice==='shelter'?4*Math.sqrt(tier):0,...(regionalServiceTier===undefined?{}:{regionalServiceTier})};
}
export function campaignCityServiceQuote(s,id){
  const scale=regionalCampaignScale(s,'metropolis');return campaignCityServiceTerms(id,scale.scaled?scale.multiplier:undefined);
}
export function obligationAt(s, site) {
  const c = s.campaign;
  return (site.owner ? territorialAccess(s,site)?.terms.energy || 0 : 0) + (site.id === 'metropolis' && c.city.status === 'sheltered' ? campaignCityServiceTerms('shelter',c.city.regionalServiceTier).serviceEnergy : 0);
}

function delegateReason(s, site, api) {
  if(s.campaign.daughters.length>=512)return 'The lineage record has reached its supported capacity.';
  if (!s.discoveries.includes('delegation')) return 'Discover A thought that answers back first.';
  if (site === api.home(s)) return 'Keep a primary heart under your own direction.';
  if (!site.organs.heart || !distributedBodyOperatingCount(s,site,'nursery')) return 'Grow a reserve heart and brood nursery here first.';
  if (s.projects.some(p => p.siteId === site.id)) return 'Finish this region’s projects before transferring authority.';
  if(api.mobilitySiteBusy?.(s,site.id))return 'Finish or cancel local anatomy transitions before transferring authority.';
  if(s.forces.groups.some(g=>g.actorId==='player'&&(g.operationId&&g.location.siteId===site.id||g.location.kind==='travel'&&(g.location.from===site.id||g.location.to===site.id))))return 'Finish local military assignments and travel before transferring command.';
  return authorityReason(s, site) || api.projectReason(s, 180, site, 2);
}
function treatyReason(s, id, api) {
  const faction = s.campaign.factions[id];
  if (s.campaign.act < 3) return 'Enter the wider world first.';
  if (faction.treaty) return 'A treaty is already in force.';
  if (faction.relation < -30) return 'They refuse negotiations. Rebuild relations with diplomatic gifts first.';
  if (!api.freeGroup(s,'envoy',s.sites.filter(site=>site.owner===id).map(site=>site.id))) return 'Move an available, ready envoy to one of this institution’s territories before negotiating.';
  if (s.projects.some(p => p.kind === 'treaty' && p.target === id)) return 'Negotiations are already underway.';
  return api.projectReason(s, 100, api.home(s));
}
export const DIPLOMATIC_GIFT_AMOUNTS = Object.freeze([60, 600, 6000]);
const MAX_DIPLOMATIC_GIFT = 6000;
export function diplomaticGiftQuote(s, id, api, amount = 60) {
  const source = api.home(s), faction = Object.hasOwn(s.campaign.factions,id) && find(BLOCS,id) ? s.campaign.factions[id] : null;
  let reason = '';
  if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0 || amount > MAX_DIPLOMATIC_GIFT) reason = `Choose a positive biomass amount no greater than ${MAX_DIPLOMATIC_GIFT}.`;
  else if (!faction) reason = 'Unknown institution.';
  else if (s.campaign.act < 3) reason = 'Enter the wider world first.';
  else if (faction.giftCooldown > 0) reason = `Another diplomatic delivery can leave in ${Math.ceil(faction.giftCooldown)} seconds.`;
  else reason = api.projectReason(s, amount, source, 0);
  if (!reason && (!Number.isFinite(source?.biomass) || source.biomass < amount)) reason = `Needs ${amount} biomass at the primary body.`;
  if (!reason && (![faction.biomass, faction.earned, s.stats.spent].every(Number.isFinite) || ![faction.biomass + amount, faction.earned + amount, s.stats.spent + amount].every(Number.isFinite))) reason = 'This delivery cannot be recorded safely.';
  return { amount, sourceId: source?.id, sourceName: source?.name || 'the primary body', available: source?.biomass || 0, reason, affordable: Number.isFinite(amount) && amount > 0 && Number.isFinite(source?.biomass) && source.biomass >= amount };
}
function giftReason(s, id, api) { return diplomaticGiftQuote(s,id,api).reason; }
function disruptReason(s, id, api) {
  return 'Contest this project in Operations with stationed forces, supplies and withdrawal conditions.';
}

export function campaignAction(s, action, p, api) {
  const c = s.campaign, h = api.home(s), site = find(s.sites, p.siteId || s.selectedSite);
  const governed = governanceAction(s, action, p, api); if(governed)return governed;
  if (action === 'delegate') {
    if (!site?.owned) return failure('Choose one of your rooted regions.');
    const reason = delegateReason(s, site, api);
    return reason ? failure(reason) : api.start(s, 'delegate', site.id, 'Grow an independent thought', 180, 90, site, 2, 2);
  }
  if (action === 'treaty' || action === 'disrupt') {
    if (!c.factions[p.id]) return failure('Unknown institution.');
    const reason = action === 'treaty' ? treatyReason(s, p.id, api) : disruptReason(s, p.id, api);
    if (reason) return failure(reason);
    const envoy = action==='treaty'?api.freeGroup(s,'envoy',s.sites.filter(location=>location.owner===p.id).map(location=>location.id)):null;
    const result = api.start(s, action, p.id, `${action === 'treaty' ? 'Negotiate with' : 'Disrupt'} ${find(BLOCS,p.id).name}`, action === 'treaty' ? 100 : 60, 60, h, action === 'treaty' ? 1 : 2, 2);
    if(result.ok&&envoy)s.projects.at(-1).groupId=envoy.id;
    return result;
  }
  if (action === 'diplomatic-gift') {
    const quote = diplomaticGiftQuote(s, p.id, api, p.amount === undefined ? 60 : p.amount);
    const { reason, amount } = quote;
    const faction = c.factions[p.id];
    if (reason) return failure(reason);
    h.biomass -= amount; s.stats.spent += amount;
    faction.biomass += amount; faction.earned += amount;
    faction.relation = Math.min(100, faction.relation + 15); faction.giftCooldown = 30;
    api.note(s, `A diplomatic delivery transfers ${amount} biomass to ${find(BLOCS,p.id).name}. Relations improve by 15. The material is now theirs to use.`);
    return success();
  }
  if (action.startsWith('policy-')) {
    if (c.act < 2) return failure('Establish a second heart before choosing a regional policy.');
    const key = action.slice(7), choices = { feed: ['cultivate','mixed','consume'], authority: ['negotiated','tribute','rule'], mind: ['central','commonwealth'] };
    if (!choices[key]?.includes(p.id)) return failure('Unknown policy.');
    c.policies[key] = p.id;
    api.note(s, `Your ${key} policy is now ${p.id}. Existing territorial rights and treaties remain binding.`);
    return success();
  }
  if (action === 'supply') {
    if (!site?.owned || authorityReason(s,site)) return failure('Choose a region under your own direction.');
    if(site===h)return failure('The primary heart already receives surplus from the network. Request deliveries at a remote site.');
    site.importPriority = !site.importPriority;
    return success(site.importPriority ? 'The network will fill this local reserve before exporting surplus home.' : 'This region will export surplus above its reserve.');
  }
  return null;
}

export function campaignCityConsumptionQuote(s) { const t=find(s.sites,'metropolis');return {...regionalDestructionQuote(s,t,{cost:80,duration:120}),capacity:regionalDestructionSupport(s,t)}; }
export function campaignCityConsumptionReason(s,p=null) { if(foodSourceIsolated(s,'site:metropolis:ecology'))return 'This food source is isolated. Reopen it before destructive consumption.';return regionalDestructionReason(s,find(s.sites,'metropolis'),p); }
function consumeCity(s, p, api) {
  const city = find(s.sites, 'metropolis');
  if (s.campaign.city.status === 'consumed' && city.population === 0) return success();
  const scale=campaignCityConsumptionReason(s,p);if(scale)return failure(scale);
  const inhabited = (api.hungerMindsDestructionReason || hungerMindsDestructionReason)(s, city) || (api.hungerIncorporationDestructionReason || hungerIncorporationDestructionReason)(s, city);
  if (inhabited) return failure(inhabited);
  const ref = { sourceSystem: 'campaign', sourceId: p.id, eventId: 'city-destruction' };
  if (s.lifeAccount?.receipts.some(e => e.sourceSystem === ref.sourceSystem && e.sourceId === ref.sourceId && e.eventId === ref.eventId)) return success();
  const next = structuredClone(s), target = find(next.sites, city.id), source = find(next.sites, p.siteId), c = next.campaign;
  const population = target.population, meal = foodSourceIsolated(next,`site:${target.id}:ecology`)?0:Math.min(1200, target.feedstock),food=resolveFoodCondition(next,{sourceKey:`site:${target.id}:ecology`,rawKg:meal,massBefore:target.feedstock,baseUsableKg:meal,digestorId:`site:${source.id}`,siteId:source.id},api.foodVulnerabilityApi||api),usable=food.usableKg;
  target.discovered = true; target.feedstock -= meal; source.biomass += usable; next.stats.gathered += usable; next.totalGathered += usable;next.stats.lost=(next.stats.lost||0)+food.wasteExtraKg;
  target.population = 0; target.industry = 0; target.owner = null; c.city.population = 0; c.city.status = 'consumed'; c.factions.cities.relation = -100; c.factions.cities.treaty = false;
  next.actors.cities.pact = false; next.actors.cities.relation = 'Hostile';
  for (const cohort of next.settlements?.cohorts || []) if (cohort.location === 'site' && cohort.siteId === target.id) cohort.location = 'lost';
  if (population > 0) {
    const recorded = (api.recordLifeAccountOutcome || recordLifeAccountOutcome)(next, { ...ref, at: s.elapsed, siteId: target.id, domainId: null, outcome: 'destroyed', people: population, coercive: true, legacyLossRef: null });
    if (!recorded?.ok) return recorded || failure('The destructive outcome could not be recorded.');
    const reconciled = (api.reconcileHungerIncorporationExternalLoss || reconcileHungerIncorporationExternalLoss)(next, ref, null, api);
    if (!reconciled?.ok) return reconciled || failure('The actual civilian loss could not be reconciled.');
  }
  Object.assign(city, target); Object.assign(find(s.sites, p.siteId), source);
  Object.assign(s.campaign.city, c.city); s.campaign.factions.cities.relation = c.factions.cities.relation; s.campaign.factions.cities.treaty = c.factions.cities.treaty;
  Object.assign(s.actors.cities, next.actors.cities); Object.assign(s.stats, next.stats); s.totalGathered = next.totalGathered;
  for (const cohort of s.settlements?.cohorts || []) if (cohort.location === 'site' && cohort.siteId === target.id) cohort.location = 'lost';
  s.lifeAccount = next.lifeAccount;if(next.foodVulnerability)s.foodVulnerability=next.foodVulnerability; if (next.hungerIncorporation) s.hungerIncorporation = next.hungerIncorporation;
  api.note(s, `Leth is gone. ${usable} biomass enters your reserves. The other cities remember what your promises became.`, 'warning');
  api.note(s, 'The City of Leth: consumed. Speaker Mara Venn’s decision and the city’s fate become part of your body’s history.', 'story');
  return success();
}
export function completeCampaignProject(s, p, api) {
  if (p.kind === 'city' && p.target === 'consumed') return consumeCity(s, p, api);
  const c = s.campaign, site = find(s.sites,p.siteId);
  if (p.kind === 'colonize' && p.administration) {
    const target = find(s.sites,p.target); target.administration = p.administration;
    if (p.administration === 'rule' && target.owner) {
      const faction = c.factions[target.owner]; faction.relation = Math.max(-100,faction.relation-35); faction.treaty = false;
      api.note(s, `Your occupation takes control of ${target.name}'s industry. The residents remain. Their former institution retains its own reserves elsewhere.`, 'warning');
      target.owner = null;
    }
  }
  if (p.kind === 'delegate') {
    const d = newDaughter(s, `daughter-${p.id}`, site);
    c.daughters.push(d);
    createDaughterCompact(s,d,api);
    for(const group of s.forces.groups.filter(g=>g.actorId==='player'&&g.location.kind==='site'&&g.location.siteId===site.id))group.actorId=d.id;
    for(const occupation of s.forces.occupations.filter(o=>o.actorId==='player'&&o.siteId===site.id))occupation.actorId=d.id;
    api.note(s, `The mind in ${site.name} chooses a name: ${d.name}. She asks whether you chose yours. Her ${Math.floor(site.biomass)} biomass, anatomy, and stationed groups are now hers to manage.`, 'story');
  }
  if (p.kind === 'treaty') {
    const faction = c.factions[p.target];
    if (faction.relation < -30) { api.note(s, `${find(BLOCS,p.target).name} refuses the completed negotiations after relations deteriorate. The diplomatic effort is spent; access is not granted.`, 'warning'); return; }
    const agreement=createAccessAgreement(s,p.target,api);
    if(!agreement){api.note(s,'Negotiation establishes only named service and inspection entry. Earn observable care and restraint before broader civic rights.','story');return;}
    faction.relation = Math.min(100,faction.relation + 20);
    api.note(s, `${find(BLOCS,p.target).name} grants root corridors. Each occupied territory requires 1 local energy of service. Its institutions retain their industry.`, 'story');
  }
  if (p.kind === 'disrupt') {
    const f = c.factions[p.target];
    if (f.project && f.project.id === p.operationTarget) { f.lost += f.project.cost; api.note(s, `${f.project.name} is abandoned after your wardens sever its supply. ${f.project.cost} committed material is lost.`,'warning'); f.project = null; f.cooldown = 90; }
    else api.note(s, 'The targeted project has already ended. Your wardens return without attacking a different commitment.');
    f.relation = Math.max(-100,f.relation-25); f.treaty = false;
  }
  if (p.kind === 'city') {
    const city = find(s.sites,'metropolis'); c.city.status = p.target;
    if(p.regionalServiceTier!==undefined)c.city.regionalServiceTier=p.regionalServiceTier;else delete c.city.regionalServiceTier;
    city.discovered = true;
    if (p.target === 'sheltered') {
      city.owned = true; city.biomass += 30;
      if(createAccessAgreement(s,'cities',{...api,siteId:city.id}))c.factions.cities.relation=clamp(c.factions.cities.relation+20,-100,100);
    }
    if (p.target === 'claimed') {
      // Coordination buys a future claim, not ownership of occupied ground.
      // Keep civic support intact so real, separately funded convoys can leave.
      c.city.status = 'claiming'; c.city.population = city.population;
      c.factions.cities.relation = clamp(c.factions.cities.relation-25,-100,100);
      api.note(s, 'Your claim to Leth waits for its residents to leave. The Free Cities retains the inhabited city and funds neighboring convoys from its own treasury. Protected commitments and residents without civic consent remain; the empty-ground title cannot erase them.', 'story');
    }
    if (p.target === 'evacuated') {
      // The paid player project prepares the decision and coordination. Actual
      // residents leave only through separately funded, neighboring civic convoys.
      c.city.status = 'evacuating'; c.city.population = city.population;
      c.factions.cities.relation = clamp(c.factions.cities.relation+15,-100,100);
      api.note(s, 'Speaker Mara Venn authorizes neighboring evacuation convoys. Your coordination is complete; residents remain in Leth until the Free Cities funds a safe route. Each convoy commits its own real material.', 'story');
    }
    if (p.target === 'aided') { c.factions.cities.relation = clamp(c.factions.cities.relation+10,-100,100); city.industry *= .75; }
    api.note(s, `The City of Leth: ${c.city.status}. Speaker Mara Venn’s decision and the city’s fate become part of your body’s history.`, 'story');
  }
}

export const CAMPAIGN_EVENT_CHOICES = { revelation: ['continue'], city_crisis: ['shelter','evacuate','aid','claim','consume','refuse','wait'] };
export function chooseCampaignEvent(s, id, api) {
  const e = s.event;
  if (!e || !CAMPAIGN_EVENT_CHOICES[e.id]) return null;
  if (!CAMPAIGN_EVENT_CHOICES[e.id].includes(id)) return failure('That choice is not available.');
  if (e.id === 'city_crisis' && id === 'refuse') {
    s.event=null;s.paused=false;s._carry=0;s.campaign.city.status='refused';
    api.note(s,'Leth’s appeal is refused. Its residents and institutions remain present; declining aid does not conquer the city or turn its people into food.','warning');
    return success();
  }
  if (e.id === 'city_crisis' && id !== 'wait') {
    const reach=api.cityPreparationReason?.(s,id);if(reach)return failure(reach);
    if (id === 'consume') {
      const scale=campaignCityConsumptionReason(s);if(scale)return failure(scale);
      const city = find(s.sites, 'metropolis'), inhabited = (api.hungerMindsDestructionReason || hungerMindsDestructionReason)(s, city) || (api.hungerIncorporationDestructionReason || hungerIncorporationDestructionReason)(s, city);
      if (inhabited) return failure(inhabited);
    }
    const plans = { shelter: ['sheltered', 400, 180], evacuate: ['evacuated', 180, 90], aid: ['aided', 100, 60], claim: ['claimed', 150, 90], consume: ['consumed', 80, 120] };
    const [target,baseCost,baseDuration] = plans[id], h = api.home(s), quote=id==='consume'?campaignCityConsumptionQuote(s):campaignCityServiceQuote(s,id), {cost,duration}=quote;
    if (id === 'shelter' && !s.discoveries.includes('canopy')) return failure('Discover A roof that breathes first. You can return to this decision later.');
    // The decision itself pauses time; do not treat that event as a project blocker.
    s.event = null; const reason = api.projectReason(s,cost,h,2); s.event = e;
    if (reason) return failure(reason);
    s.event = null; s.paused = false; s._carry = 0;
    s.campaign.city.status = 'building';
    const result=api.start(s,'city',target,`The City Under Your Skin: ${id}`,cost,duration,h,2,quote.energy||3);
    if(result.ok&&quote.regionalScale)s.projects.at(-1).regionalScale=quote.regionalScale;
    if(result.ok&&quote.regionalServiceTier!==undefined)s.projects.at(-1).regionalServiceTier=quote.regionalServiceTier;
    return result;
  }
  s.event = null; s.paused = false; s._carry = 0;
  if (e.id === 'city_crisis') { s.campaign.city.status = 'deferred'; s.campaign.city.retryAt = s.elapsed + 180; }
  return success();
}

export function advanceCampaign(s, f, dt, api) {
  const c = s.campaign;
  if (c.city.status === 'building' && !s.projects.some(p => p.kind === 'city')) {
    c.city.status = 'deferred'; c.city.retryAt = s.elapsed + 30;
    api.note(s, 'The city project has stopped. Speaker Mara Venn will return to the decision once you can prepare another response.', 'warning');
  }
  if (c.act < 2 && s.sites.filter(x => x.owned && (x.core || x.organs.heart || x.organs.stellar_heart)).length >= 2) c.act = 2;
  if (s.discoveries.includes('continental') && c.act === 3) { c.act = 4; api.note(s,'Act IV / The Living World. Distant regions can become anatomy; their existing owners still have a say.','story'); }
  if (c.act < 3) { const city=find(s.sites,'city'),bank=c.factions.cities;if(city?.owner==='cities'&&city.population>0){const income=(api.dominionIndustry?.(s,city)?.civic ?? city.industry*.006)*dt;bank.biomass+=income;bank.earned+=income;}return; }
  for (const b of BLOCS) {
    const faction = c.factions[b.id], assets = s.sites.filter(x => x.owner === b.id && (x.act || 1) <= c.act);
    faction.giftCooldown = Math.max(0, faction.giftCooldown - dt);
    // Select by current civic title, not the root's current owner. Quote only
    // this faction's receipts here; earlier factions may just have changed
    // treaties, paid transfers or completed industry, so do not cache quotes
    // across the faction loop.
    const income = humanFrontIncome(s,b.id,(api.dominionIndustry?s.sites.filter(x=>(x.act||1)<=c.act&&(!api.dominionCivicId||api.dominionCivicId(s,x)===b.id)).map(x=>api.dominionIndustry(s,x)).filter(x=>x.civicId===b.id).reduce((n,x)=>n+x.civic,0):assets.reduce((n,x) => n+x.industry*.006*(api.institutionsEffects?.(s,x)?.industryMultiplier??1),0)),dt); faction.biomass += income; faction.earned += income;
    for (const transfer of (f.treatyTransfers || []).filter(t => t.from === b.id)) {
      const recipient = find(s.sites,transfer.to);
      if (!faction.treaty || !recipient?.owned || recipient.owner !== b.id || !territorialAccess(s,recipient)) continue;
      const payment = Math.min(faction.biomass, transfer.amount * dt);
      faction.biomass -= payment; faction.spent += payment; recipient.biomass += payment; s.stats.gathered += payment; s.totalGathered += payment;
      const recipientMind=daughterAt(s,recipient);if(recipientMind)recipientMind.earned+=payment;
    }
    for (const site of assets.filter(x=>x.owned && territorialAccess(s,x))) {
      const fulfilled = f.siteRates[site.id]?.service >= .999;
      if (fulfilled) {
        faction.relation = clamp(faction.relation+(site.administration==='tribute'?-.02:.005)*dt,-100,100);
      } else faction.relation = clamp(faction.relation-.03*dt,-100,100);
    }
    if(faction.treaty&&faction.relation < -50){faction.treaty=false;api.note(s,`${b.name} suspends its treaty after accumulating grievances. Its industry stops supplying your occupied roots.`, 'warning');}
    if (faction.project) {
      const project = faction.project, source = find(s.sites,project.siteId);
      if (source?.owner !== b.id || source.industry <= 0) { faction.lost += project.cost; faction.project = null; continue; }
      project.progress += dt;
      if (project.progress >= project.duration) {
        if (project.kind === 'investigate') {
          const target = s.sites.find(x=>x.owned&&!faction.knownSites.includes(x.id)&&x.neighbors.some(id=>assets.some(a=>a.id===id)));
          if (target) { faction.knownSites.push(target.id); for (const id of Object.keys(target.organs).filter(id=>target.organs[id])) if (!faction.knownCapabilities.includes(id)) faction.knownCapabilities.push(id); api.note(s, `${b.name} identifies your anatomy in ${target.name}. Its other investigations still need their own evidence.`,'warning'); }
        } else { source.industry += 2; api.note(s, `${b.name} expands production in ${source.name}. Its next projects have a larger material base.`); }
        faction.project = null; faction.completed++; faction.cooldown = 45;
      }
    } else {
      faction.cooldown = Math.max(0,faction.cooldown-dt);
      const source = assets.filter(x=>x.industry>0).sort((a,b)=>b.industry-a.industry)[0];
      if (!api.institutionsEffects && !faction.cooldown && source && faction.biomass >= 80) {
        const investigate = !faction.treaty && faction.relation < 10 && faction.completed % 2 === 0;
        faction.biomass -= 80; faction.spent += 80;
        faction.project = { id: `f${++s.serial}`, kind: investigate?'investigate':'industry', name: investigate?'Fund a territorial investigation':'Expand local industry', siteId:source.id,cost:80,progress:0,duration:120 };
      }
    }
  }
  if (c.city.status === 'sheltered') {
    const supplied = f.siteRates.metropolis?.service >= .999;
    const previousArrears = c.city.arrears;
    if (supplied) { c.city.serviceSeconds += dt; c.city.arrears = 0; }
    else c.city.arrears += dt;
    if (previousArrears < 120 && c.city.arrears >= 120) {
      c.factions.cities.relation = Math.max(-100,c.factions.cities.relation - 25);
      api.note(s, 'After two minutes without reliable shelter power, Speaker Mara Venn requests funded neighboring evacuation convoys. Residents remain in Leth until a supported route can carry them. Restore shelter service to stop further departures; people already moved will keep their new homes.', 'warning');
    }
  }
  if (['sheltered', 'evacuating', 'claiming'].includes(c.city.status)) {
    const city = find(s.sites, 'metropolis'); c.city.population = city.population;
    if (city.population === 0) {
      if (c.city.status === 'claiming') {
        // A vanished population is not permission to seize a different owner’s
        // territory or an autonomous body after the agreement has broken down.
        if (city.owner === 'cities' && city.administration !== 'rule' && !daughterAt(s, city)) {
          c.city.status = 'claimed'; city.owned = true; city.owner = null; city.industry = 0; city.biomass += 30;
          api.note(s, 'Leth’s last actual residents have departed. The empty-ground claim now takes effect: you establish a root in the abandoned city, while its people remain in the neighboring communities that received them.', 'story');
        }
      } else {
        c.city.status = 'evacuated'; city.industry = 0;
        api.note(s, 'The last residents have left Leth along their actual routes. Its emptied industry closes; the neighboring communities retain the people who arrived there.', 'story');
      }
    }
  }
  if (deprecatedPathsEnabled(s) && !s.event && !api.cityPreparationReason?.(s,'shelter') && (c.city.status === 'unresolved' && s.elapsed-c.enteredAt >= 60 || c.city.status === 'deferred' && s.elapsed >= c.city.retryAt)) {
    const shelter=campaignCityServiceQuote(s,'shelter'),evacuate=campaignCityServiceQuote(s,'evacuate'),aid=campaignCityServiceQuote(s,'aid'),claim=campaignCityServiceQuote(s,'claim'),consumption=campaignCityConsumptionQuote(s);
    api.event(s,'city_crisis','A city asks to survive','The City Under Your Skin',
      `The aquifer serving ${s.sites.find(t=>t.id==='metropolis')?.name || 'the city'} is failing. Speaker Mara Venn asks for a living shelter network. “The assembly will retain its powers,” she says. “Someone must still complain about the roof.”\n\nThis regional contract supports existing civic shelters, waterworks and staffed public facilities. It does not enclose the entire region in one roof. The network needs ${shelter.serviceEnergy.toFixed(1)} local energy while operating, in addition to the territorial service agreement.`,
      [{id:'shelter',label:'Grow a roof that breathes',description:`${shelter.cost} biomass, ${shelter.duration} seconds, 2 attention. Requires the canopy pattern. Retain the assembly and residents; sustain ${shelter.serviceEnergy.toFixed(1)} local shelter energy plus existing access obligations.`},
       {id:'evacuate',label:'Arrange neighboring evacuation',description:`${evacuate.cost} biomass, ${evacuate.duration} seconds of regional coordination. The Cities must separately fund each finite convoy and receiving place at its current quoted capacity and cost. Leth’s industry closes only after its last actual residents leave.`},
       {id:'aid',label:'Support a smaller adaptation',description:`${aid.cost} biomass, ${aid.duration} seconds of regional emergency coordination. The city remains independent; rationing reduces its industrial capacity. This does not create food or refill a provision store.`},
       {id:'claim',label:'Claim the ground after departure',description:`${claim.cost} biomass, ${claim.duration} seconds of regional coordination. The Cities must separately fund real neighboring convoys before you gain empty ground. Residents, civic authority and industry remain until actual departures are complete.`},
       {id:'consume',label:'The city is also matter',description:`${consumption.cost} biomass, ${consumption.duration} seconds. Requires supplied regional destruction capacity. Consume at most 1,200 existing feedstock and destroy the city and its industry. The Free Cities remember.`},
       {id:'refuse',label:'Refuse the appeal',description:'Decline this civic project permanently. No material is paid, no residents are harmed or moved, and the city must still be dealt with through actual diplomacy or conquest.'},
       {id:'wait',label:'I need time to prepare',description:'Revisit the decision in three minutes of simulation. No resources are committed.'}]);
  }
}

export function campaignView(s, api) {
  const c = s.campaign;
  return { ...c,
    factions: BLOCS.map(b => { const f=c.factions[b.id]; return {...b,...f,knownSites:f.knownSites.length,knownCapabilities:f.knownCapabilities.length,territoryCount:s.sites.filter(x=>x.owner===b.id&&(x.act||1)<=c.act).length,projectLabel:f.project?`${f.project.name} · ${Math.floor(f.project.progress/f.project.duration*100)}%`:'Preparing',treatyReason:treatyReason(s,b.id,api),disruptReason:disruptReason(s,b.id,api),giftReason:giftReason(s,b.id,api),giftQuotes:DIPLOMATIC_GIFT_AMOUNTS.map(amount=>diplomaticGiftQuote(s,b.id,api,amount))}; }),
    daughters: governanceView(s,api).daughters,
    delegateSites:s.sites.filter(x=>x.owned&&!daughterAt(s,x)&&x!==api.home(s)).map(x=>({id:x.id,name:x.name,reason:delegateReason(s,x,api)})) };
}
