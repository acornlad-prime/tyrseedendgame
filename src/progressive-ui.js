import {formatMass,formatMassRate} from './physical-scale.js';
/** Read-only discovery rules. This module never unlocks an action or changes a save.
 * Costs, consent, capability checks and paid work remain with the engine. */
const rows = value => Array.isArray(value) ? value : [];
const any = value => rows(value).length > 0;
export const supplyNetworkAvailable = v => v.ownedCount > 1 && Object.values(v.siteRates || {}).filter(rate => rate.connected).length > 1;
const phaseOf = s => Number(s.campaign?.act) || 1;
const has = (s, id) => rows(s.discoveries).includes(id) || (s.organs?.[id] || 0) > 0;
const grown = s => Object.values(s.organs || {}).some(n => n > 0);
const paid = order => order.enabled || order.runs > 0 || order.spent > 0 || order.lastAt != null || order.phase && order.phase !== 'idle' || order.targetId || order.vesselId || order.partnerId;
const knownRequirement = r => /^(prerequisite:|knowledge:)/.test(r.id) || ['Knowledge', 'Installed anatomy'].includes(r.category);
export function unfoldingState(s, v = {}) {
  const phase = phaseOf(s), vessels = rows(v.fleet?.vessels).filter(x => x.body?.built), daughters = rows(s.campaign?.daughters);
  const contact = s.actors?.cities?.relation && s.actors.cities.relation !== 'Unknown' || s.actors?.cities?.pact || s.actors?.directorate?.awareness || s.flags?.contact || s.flags?.encounter || rows(s.sites).some(x => x.discovered && x.population > 0);
  const stories = any(v.story?.offers) || any(v.story?.records) || v.lifeStory?.pending || v.lifeStory?.reader || any(v.lifeStory?.records) || any(v.lifeStory?.attention) || rows(v.lifeStory?.threads).some(x => x.available || x.experienced || x.stage || x.receipt) || any(v.experienceBonds?.records);
  const campaign = any(v.campaignLegacy?.people) || any(v.campaignLegacy?.records) || any(v.campaignRivals?.lives) || any(v.campaignResidents?.organizations) || any(v.campaignCrises?.available) || any(v.campaignCrises?.history) || any(v.campaignFrontiers?.jobs) || any(v.campaignFrontiers?.history);
  const operations = has(s, 'senses') || any(v.forces?.groups) || rows(v.creatures).some(x => !x.disabledReason);
  const world = phase >= 3;
  const life = v.evolutionMother?.available || any(v.evolutionExpeditions?.available) || any(v.evolutionExpeditions?.records) || v.evolutionBody?.visible || v.evolutionRegions?.visible || v.evolutionSociety?.available || v.evolutionConflicts?.available || any(v.experienceWorld?.jobs) || any(v.experienceWorld?.assets) || any(v.experiencePlans?.plans) || any(v.lifeRhythm?.history) || any(v.lifeBody?.jobs) || grown(s) || phase >= 2 || stories || campaign || any(v.lifeWorld?.jobs) || any(v.lifeWorld?.history) || rows(v.lifeRhythm?.orders).some(paid);
  return {
    phase, logistics: supplyNetworkAvailable(v), grown: grown(s), life, stories, operations, world,
    relations: phase >= 2 || !!contact || daughters.length > 0 || !!s.sibling?.awakened,
    horizons: phase >= 4 || vessels.length > 0 || !!v.hungerMarine?.visible || rows(v.forces?.groups).some(g=>g.actorId==='player'&&g.travel),
    vessels: vessels.length > 0,
    politics: !!v.lifePolitics?.available || any(v.lifePolitics?.history) || any(v.lifePolitics?.commitments),
    descendants: phase >= 5 && has(s, 'independent_broods') || any(v.descendants?.jobs) || any(v.descendants?.records),
    construction: has(s, 'rooting') || phase >= 2 || any(v.experiencePlans?.plans),
    anatomy: any(s.lifeBody?.layouts) || any(s.lifeBody?.scars) || Object.values(s.organs || {}).reduce((a, b) => a + b, 0) >= 3 || any(v.lifeBody?.jobs) || rows(v.lifeBody?.options).some(x => x.installed),
    coordination: rows(s.sites).filter(x => x.owned).length > 1 || any(v.forces?.groups) || rows(s.projects).length > 1 || any(v.governance?.agreements),
  };
}
function establishedPlan(s, p) {
  if (p.complete) return true;
  return rows(s.projects).some(j => (j.kind === p.kind || j.type === p.kind) && (j.target === p.id || j.targetId === p.id || j.definitionId === p.id));
}
/** The planner offers reached knowledge, current usable work and one chapter
 * recommendation. A hidden late goal cannot be exposed by a stale selection. */
export function visiblePlanningPlans(s, v, selection = null) {
  const plans = rows(v.planning?.plans), phase = phaseOf(s), u = unfoldingState(s, v);
  const allowed = p => establishedPlan(s, p) || (p.act || 1) <= phase;
  const selected = plans.find(p => p.key === selection && allowed(p));
  const required = new Set();
  const visit = p => { if (!p || required.has(p.key) || !allowed(p)) return; required.add(p.key); for (const key of p.dependencies || []) visit(plans.find(x => x.key === key)); };
  if (selected) visit(selected);
  return plans.filter(p => {
    if (!allowed(p)) return false;
    if (establishedPlan(s, p) || required.has(p.key)) return true;
    if (p.kind === 'resolve' && !u.relations || p.kind === 'defend' && !has(s, 'defense')) return false;
    if (p.kind === 'treaty' && !u.world || p.kind.startsWith('fleet') && !u.horizons || p.kind.startsWith('federation') && !rows(s.campaign?.daughters).length) return false;
    if (['explore', 'colonize', 'creature'].includes(p.kind) && !u.operations) return false;
    if (p.key === v.planning?.defaultKey) return true;
    return rows(p.requirements).filter(knownRequirement).every(r => r.met) && rows(p.requirements).filter(r => ['act', 'relations', 'partner', 'named-location'].includes(r.id)).every(r => r.met);
  });
}
export function availableCampaignIds(s, v = {}) {
  const ids = [], legacy = v.campaignLegacy, crises = v.campaignCrises, frontiers = v.campaignFrontiers, residents = v.campaignResidents;
  if (v.evolutionConflicts?.available || any(crises?.available) || crises?.selected || any(crises?.history)) ids.push('crises');
  if (v.evolutionSociety?.descendantsAvailable || any(legacy?.people) || legacy?.selected || any(legacy?.records) || legacy?.recordCount > 0) ids.push('legacy');
  if (any(v.campaignRivals?.lives) || any(v.campaignRivals?.pairs) || any(v.campaignRivals?.aid)) ids.push('rivals');
  if (v.evolutionRegions?.visible || any(frontiers?.regions) && (grown(s) || phaseOf(s) >= 2) || any(frontiers?.jobs) || any(frontiers?.history)) ids.push('frontiers');
  if (v.evolutionSociety?.residentsAvailable || any(residents?.organizations) || any(residents?.history)) ids.push('residents');
  return ids;
}
/** Copy presentation projections only. Historical and started rows survive loss
 * of a current prerequisite, including disabled paid arrangements and orders. */
export function progressiveView(s, v) {
  if(v.displayProjection?.mode==='operations-summary')return {...v};
  const u = unfoldingState(s, v), out = { ...v }, learned = id => has(s, id);
  const visible = new Set(visiblePlanningPlans(s, v).map(p => p.key));
  out.creatures = rows(v.creatures).filter(c => visible.has(`creature:${c.id}`) || rows(v.forces?.groups).some(g => g.formId === c.id));
  if (v.story) out.story = { ...v.story, chapters: rows(v.story.chapters).filter(c => c.act <= u.phase) };
  if (v.coordination) {
    const reached = id => ['projects', 'gathering'].includes(id) || id === 'agreements' && any(v.governance?.agreements) || id === 'transport' && (u.vessels || any(v.mobility?.jobs)) || id === 'settlements' && (u.phase >= 5 || any(v.settlements?.programs)) || id === 'descendants' && u.descendants || id === 'government' && u.world || ['adaptations', 'operations'].includes(id) && any(v.forces?.groups) || id === 'concealment' && u.relations;
    out.coordination = { ...v.coordination, attention: rows(v.coordination.attention).filter(r => reached(r.id)), power: rows(v.coordination.power).filter(r => reached(r.id)) };
  }
  if (v.experiencePlans) out.experiencePlans = { ...v.experiencePlans, presets: rows(v.experiencePlans.presets).filter(p => rows(v.experiencePlans.plans).some(plan => plan.goalId === p.id) || (p.id === 'shore' ? u.construction : p.id === 'nursery' ? learned('rooting') || learned('nursery') : u.vessels)) };
  if (v.lifeBody) out.lifeBody = { ...v.lifeBody, options: rows(v.lifeBody.options).filter(o => o.installed || rows(v.lifeBody.jobs).some(j => j.layoutId === o.id || j.definitionId === o.id) || rows(o.requires).every(learned) && rows(o.dependencies).every(d => d.met)) };
  if (v.lifeStory) out.lifeStory = { ...v.lifeStory, threads: rows(v.lifeStory.threads).filter(t => t.available || t.experienced || t.stage || t.receipt) };
  if (v.experienceBonds) out.experienceBonds = { ...v.experienceBonds, visits: rows(v.experienceBonds.visits).filter(t => t.available || t.experienced) };
  if (v.lifeWorld) out.lifeWorld = { ...v.lifeWorld,
    discoveries: rows(v.lifeWorld.discoveries).filter(d => d.learned || rows(v.lifeWorld.jobs).some(j => j.definitionId === d.id || j.discoveryId === d.id) || (d.act || 1) <= u.phase && learned('cortex')),
    ambitions: rows(v.lifeWorld.ambitions).filter(a => a.observed || a.stage > 0 || a.status === 'lost'),
  };
  if (v.lifeRhythm) {
    const orderVisible = o => paid(o) || (o.kind === 'reserve' ? u.logistics || any(s.production?.orders) : o.kind === 'maintenance' ? u.logistics || rows(s.sites).some(t=>t.owned&&t.health<1) : o.kind === 'reconstruction' ? u.world && rows(v.regionalDevelopment?.regions).some(r=>r.damage>0||r.infrastructure<1) : o.kind === 'evacuation' ? any(v.forces?.groups) || u.vessels : o.kind === 'transport' && u.vessels);
    out.lifeRhythm = { ...v.lifeRhythm, orders: rows(v.lifeRhythm.orders).filter(orderVisible) };
  }
  if (v.campaignResidents) out.campaignResidents = { ...v.campaignResidents, unformed: [], available: v.campaignResidents.available || any(v.campaignResidents.organizations) || any(v.campaignResidents.history) };
  return out;
}

/** One useful next step, using this body's actual store and paid work. */
export function firstGrowthHint(s, view) {
  const site=rows(s.sites).find(x=>x.id===s.selectedSite);
  if (!site) return '';
  if (site.organs?.feeder) return 'Your feeding tendrils gather biomass on their own.';
  if (rows(s.projects).some(p=>p.kind==='build'&&p.target==='feeder'&&p.siteId===site.id)) return 'Your feeding tendrils are growing. The arrow beside the speed controls skips ahead to the next change.';
  const cost=rows(view.organs).find(o=>o.id==='feeder')?.cost||18;
  const needed=Math.max(0,cost-site.biomass);
  const film=view.microbialRates?.siteId===site.id?view.microbialRates:null;
  if(film?.intakeKgPerSecond>0)return `Your original film already gathers ${formatMassRate(film.intakeKgPerSecond)}. Feeding tendrils cost ${formatMass(cost)} and replace it with stronger harvesting. ${needed>0?(s.microbialOrigin?.version===4 ? `${formatMass(needed)} more food needed. Choose faster saving or fewer traces in Feeding strategy, then decide: feeding tendrils for stronger harvesting, or save ${formatMass(rows(view.organs).find(o=>o.id==='senses')?.cost||35)} for listening tissue to reveal the world.` : `${formatMass(needed)} more food needed; waiting gathers it without clicking.`):'You can afford them now, or save for senses.'}`;
  return needed>0 ? `${formatMass(needed)} more food is needed for Feeding tendrils (${formatMass(cost)}). Inspect the local source or gather available food.` : `Feeding tendrils cost ${formatMass(cost)}. Compare their intake and running energy with your other organ choices.`;
}
