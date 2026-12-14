import { visiblePlanningPlans } from './progressive-ui.js';
import { primaryPlan } from './deprecated-paths.js';
import { actionPlanSummary as nativeSummary, requirementsMarkup } from './planning-ui.js';
import { discoveryProvenance as nativeProvenance } from './origins-ui.js';
import { formatMass } from './physical-scale.js';

const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const PURPOSES = [
  ['feeding', 'Feeding & energy', ['symbiosis','canopy','alien_digest','thermal_symbiosis','radiant_lattices','cultivated_ecology','mineral_metabolism','planetary_metabolism','metabolic_refining','stellar_hearts','experienced_metabolism']],
  ['survival', 'Survival & defense', ['defense','loadbearing_memory','heavy_frames','closed_ecologies','void_adaptation','experienced_resilience']],
  ['movement', 'Movement & transport', ['rooting','mobility','cartography','continental','modular_bodies','living_transit','ark_design','stellar_navigation','experienced_mobility']],
  ['coordination', 'Coordination & inheritance', ['language','sovereignty','delegation','deep_cognition','treaty_architecture','worldmind','lineage_memory','independent_broods','reciprocal_inheritance','memory_continuity','chosen_hunger','seedcraft','experienced_coordination','experienced_compatibility']],
];
// These missing descriptions name existing paid adaptations, not free research bonuses.
const EXPERIENCE_BENEFITS = {
  experienced_metabolism: 'Unlock paid local body arrangements that trade gathering capacity against organ maintenance. Learning alone changes neither rate.',
  experienced_resilience: 'Unlock paid local body arrangements that trade defense against construction speed. Learning alone does not reinforce a body.',
  experienced_coordination: 'Unlock paid local body arrangements that trade construction speed against freight capacity. Existing routes and ownership still apply.',
  experienced_compatibility: 'Unlock paid local body arrangements that trade gathering capacity against civic-service energy demand. People, food and consent remain separate.',
  experienced_mobility: 'Unlock paid local body arrangements that trade packing speed against defense or maintenance. No vessel, passage or journey is supplied.',
};
export function patternPurpose(definition) {
  return PURPOSES.find(([, , ids]) => ids.includes(definition.id))?.[0] || 'coordination';
}
const PRACTICAL_BENEFITS = {
  sovereignty: 'Meet the knowledge prerequisite for occupying human-held territory under direct rule or a committed conversion swarm. Forces, supplies and the required authority are still separate.',
  rooting: 'Unlock distributed anatomy: grow nurseries, living arteries and independent reserve hearts, then establish more roots with paid work.',
  mobility: 'Learn a prerequisite for leaving the birthplace and developing mobile anatomy. Research does not pack, move or provision a body.',
  cartography: 'Open the wider world map by studying observed human maps. Places still need reconnaissance and access before you can act there.',
};
export function patternBenefit(definition, plan) {
  return EXPERIENCE_BENEFITS[definition.id] || PRACTICAL_BENEFITS[definition.id] || definition.description || plan?.effect || plan?.description || 'Learn this pattern for the uses shown below. Research does not grow or equip a body.';
}
const link = (navigation, label) => navigation?.tab ? `<button type="button" class="small-button secondary" data-tab="${escape(navigation.tab)}"${navigation.key ? ` data-plan-key="${escape(navigation.key)}"` : ''}${navigation.siteId ? ` data-inspect-site="${escape(navigation.siteId)}"` : ''}${navigation.section ? ` data-section="${escape(navigation.section)}"` : ''}>${escape(label)}</button>` : '';

/** Read-only presentation. Visibility, quotes, route blockers and research actions
 * remain native. Never reads hidden catalog entries to manufacture unlocks. */
export function patternsWorkspace(state, view, options = {}) {
  const summary = options.actionPlanSummary || nativeSummary, provenance = options.discoveryProvenance || nativeProvenance;
  const expanded = options.expandedDisclosures || new Set();
  const plans = visiblePlanningPlans(state, view, options.planningSelection).filter(primaryPlan);
  const index = new Map(plans.map(p => [p.key, p]));
  const discoveries = view.discoveries || options.fallbackDiscoveries || [];
  const learned = new Set(state.discoveries || []);
  const current = discoveries.filter(d => !learned.has(d.id) && index.has(`research:${d.id}`));
  const known = discoveries.filter(d => learned.has(d.id));
  const useLinks = d => {
    const campaignUse = d.id === 'planetary_metabolism' ? `<p class="pattern-use-note">The research prerequisite is complete. Review the required learned genetic patterns and completed, supplied consuming regional front before opening the invasion.</p>${link({tab:'operations',section:'planetary-invasion'}, 'Review planetary invasion requirements')}` : '';
    if (EXPERIENCE_BENEFITS[d.id]) return link({tab:'body',section:'body-arrangements'}, 'Use in Organism → Living anatomy & senses');
    const uses = plans.filter(p => p.kind !== 'research' && p.dependencies?.includes(`research:${d.id}`) && p.navigation?.tab);
    if (uses.length) return campaignUse + uses.map(p => link({...p.navigation,key:p.key}, `${p.kind === 'build' || p.kind === 'creature' ? 'Grow' : 'Use'} ${p.name}`)).join('');
    const further = plans.filter(p => p.kind === 'research' && p.dependencies?.includes(`research:${d.id}`) && p.navigation?.tab);
    if (further.length) return campaignUse + further.map(p => link({...p.navigation,key:p.key}, `Continue with ${p.name}`)).join('');
    if (campaignUse) return campaignUse;
    const destination = d.id === 'sovereignty' ? {tab:'operations'} : ['cartography','continental'].includes(d.id) ? {tab:'map'} : d.id === 'language' ? {tab:'life'} : ['stellar_navigation','mobility'].includes(d.id) ? {tab:'horizons'} : {tab:'body'};
    return `<p class="pattern-use-note">No further dependent action is currently offered here. Other prerequisites may still be needed.</p>${link(destination, destination.tab === 'operations' ? 'Review occupation orders in Operations' : destination.tab === 'map' ? 'Inspect known territory' : destination.tab === 'life' ? 'Read Human front' : destination.tab === 'horizons' ? 'Inspect Transport' : 'Inspect this body')}`;
  };
  const card = d => {
    const complete = learned.has(d.id), plan = index.get(`research:${d.id}`) || view.planning?.plans?.find(p => p.key === `research:${d.id}`);
    const route = d.routes?.find(r => r.id === d.routeId) || d.routes?.[0];
    const blocked = d.disabledReason || route?.disabledReason || route?.reason || plan?.blocked;
    const unmet = (plan?.requirements || []).filter(r => !r.met && !r.advisory);
    const source = plan?.sourceName;
    const quickAction = !complete && route ? `<button type="button" class="small-button" data-action="research" data-id="${escape(d.id)}" data-route="${escape(route.id)}"${blocked ? ` disabled title="${escape(blocked)}"` : ''}>Research this pattern</button>` : '';
    const scope = EXPERIENCE_BENEFITS[d.id] ? 'Knowledge is learned by your organism; each arrangement is paid for and installed in one selected body.' : 'Knowledge is learned by your organism. Unlocked anatomy and new units must be grown separately at a chosen location; existing bodies are not automatically rebuilt.';
    return `<article class="discovery-card pattern-card" data-key="discovery-${escape(d.id)}"><span class="category">${complete ? 'KNOWN PATTERN' : 'RESEARCH · NOT CONSTRUCTION'}</span><p class="pattern-benefit">${escape(patternBenefit(d,plan))}</p><h3>${escape(d.name)}</h3><p class="pattern-scope">${escape(scope)}</p>${complete ? `<div class="pattern-use-links">${useLinks(d)}</div>${provenance({...d,earned:true},{escape,num:options.num})}` : `${source ? `<p class="pattern-payment"><strong>${formatMass(plan.cost)} consumed from ${escape(source)}${plan.sourceOwnerName ? ` · ${escape(plan.sourceOwnerName)}` : ''}.</strong> Paid food is committed to research, not reserved for a later body. Attention is occupied while research runs; local energy supplies its work.</p>` : ''}<div class="pattern-actions">${quickAction}<button type="button" class="small-button secondary" data-ui="plan-open" data-plan-key="research:${escape(d.id)}">Review prerequisites</button></div>${blocked ? `<p class="blocked-reason">${escape(blocked)}</p>` : ''}${unmet.length ? requirementsMarkup({...plan,requirements:unmet}) : '<p class="pattern-ready">Current prerequisites met.</p>'}${summary(view,`research:${d.id}`)}<details class="pattern-methods" data-key="pattern-methods-${escape(d.id)}"${expanded.has(`pattern-methods-${d.id}`) ? ' open' : ''}><summary>Research methods & observed sources${route ? ` · ${escape(route.label)}` : ''}</summary>${provenance(d,{escape,num:options.num})}</details>`}</article>`;
  };
  const groups = PURPOSES.map(([id,label]) => ({id,label,items:current.filter(d => patternPurpose(d) === id)})).filter(g => g.items.length);
  return `<section class="patterns-workspace" aria-label="Patterns by purpose"><header class="patterns-overview"><h2>Choose what to learn</h2><p>Discover a pattern, pay for research, then grow or apply it separately. Learning does not supply free tissue.</p><nav aria-label="Pattern purposes">${groups.map(g => `<a class="small-button secondary" href="#patterns-${g.id}">${g.label} · ${g.items.length}</a>`).join('')}${known.length ? '<button class="small-button secondary" data-tab="discoveries" data-section="patterns-known">Use learned patterns</button>' : ''}</nav></header>${groups.map(g => `<section id="patterns-${g.id}" class="pattern-purpose" tabindex="-1"><h2>${g.label}</h2><div class="card-grid">${g.items.map(card).join('')}</div></section>`).join('')}${!current.length ? `<section class="panel unfolding-hint"><h2>No new research is currently offered.</h2><p>${(view.presentation ? view.presentation.known?.cortex : state.organs?.cortex) ? 'Explore with your senses and develop your body. New patterns appear when their knowledge and sources are within reach.' : 'Grow listening tissue, then a nerve chamber. Thought will open your first patterns.'}</p>${link({tab:'body'},'Open Organism')}</section>` : ''}${known.length ? `<section id="patterns-known" tabindex="-1"><details class="future-controls" data-key="known-patterns" data-lazy-disclosure="known-patterns"${expanded.has('known-patterns') ? ' open' : ''}><summary>Patterns already known · ${known.length} · where to use them</summary><div class="card-grid">${expanded.has('known-patterns') ? known.map(card).join('') : ''}</div></details></section>` : ''}</section>`;
}
