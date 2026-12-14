import {DISCOVERIES,ORGANS} from './content.js';
import {CAMPAIGN_PATTERNS} from './campaign-patterns.js';
import {LATE_DISCOVERIES,LATE_ORGANS} from './late-content.js';
import { formatMass, formatMassRate } from './physical-scale.js';
import { visiblePlanningPlans, supplyNetworkAvailable } from './progressive-ui.js';
import { dependencyChecklist } from './planning.js';
const e=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const planningNames=new Map([...DISCOVERIES,...CAMPAIGN_PATTERNS,...LATE_DISCOVERIES,...ORGANS,...LATE_ORGANS].map(d=>[d.id,d.name]));
export const planningText=value=>String(value??'').replace(/\b[a-z]+(?:_[a-z]+)+\b/g,id=>planningNames.get(id)||id);
const n=value=>Number(value||0).toLocaleString('en-US',{maximumFractionDigits:1});
const locationButton=(navigation,label='Inspect')=>navigation?.tab?`<button class="planning-link" data-tab="${e(navigation.tab)}"${navigation.siteId?` data-inspect-site="${e(navigation.siteId)}"`:''}${navigation.key?` data-plan-key="${e(navigation.key)}"`:''}${navigation.section?` data-section="${e(navigation.section)}"`:''}>${e(label)} →</button>`:'';
export function requirementsMarkup(plan,{includeMet=true}={}){
 const requirements=plan.requirements.filter(r=>includeMet||!r.met);
 return `<ul class="planning-requirements">${requirements.map(r=>`<li class="${r.met?'met':r.advisory?'advisory':'unmet'}"><span class="planning-status" aria-label="${r.met?'Met':r.advisory?'Work warning':'Unmet'}">${r.met?'✓':r.advisory?'!':'○'}</span><div><strong>${e(r.category)}</strong><span>${e(planningText(r.label))}${r.advisory?' (work may be slower, but you can begin)':''}</span></div>${locationButton(r.navigation)}</li>`).join('')}</ul>`;
}
export function transactionMarkup(plan,{logistics=false}={}){
 if(!plan)return '';
 const cost = plan.proposalCost!==undefined ? `${formatMass(plan.cost)} when accepted` : `${formatMass(plan.cost)}`;
 const account=plan.sourceAccount;
 const local=account?`<details class="quote-local-process"><summary>Where material and work come from</summary><p>${e(plan.sourceName)} holds ${formatMass(account.storedKg)} usable food; ${formatMass(account.exportReserveKg)} is reserved against automatic exports, not an extra pool or a block on this explicit purchase.</p>${Number.isFinite(account.powerSupply)&&Number.isFinite(account.powerDemand)?`<p>${e(account.workSiteName)} supplies ${n(account.powerSupply)} local power against ${n(account.powerDemand)} current demand. New work shares the remainder; the base duration is not a guaranteed arrival time.</p>`:''}${account.exportRate>0?`<p>Automatic exports currently send ${formatMassRate(account.exportRate)} away from ${e(plan.sourceName)}. To retain food for this goal, inspect this body's Keep food reserve and supply requests before waiting.</p>${locationButton({tab:'map',siteId:plan.sourceId,section:'territory-supply'},'Inspect competing exports')}`:''}${Number.isFinite(account.freeAttention)?`<p>${n(account.freeAttention)} shared attention is currently free. Other projects can claim it before you commit.</p>`:''}<p>${plan.kind==='research'?'Paid food and supplied cognitive work produce a learned pattern, not another body or free organs. Grow its unlocked anatomy separately.':'Paid material becomes the committed work or anatomy described above. Stored food, installed tissue and energy are not interchangeable.'}</p></details>`:'';
 const destination=plan.destinationId&&plan.destinationId!==plan.sourceId;
 const explanation=plan.paymentNote?`<p>${e(planningText(plan.paymentNote))}</p>`:`${logistics?`<p>Paid from this location’s biomass.</p><p>Automatic shipments leave ${formatMass(plan.reserve)} here. You can still choose to spend it.</p>`:''}${plan.duration?'<p>Construction slows when other work shares its power or attention.</p>':''}`;
 return `<div class="transaction-quote"><p class="quote-cost">${plan.shares?.length?`You pay <strong>${cost}</strong>.`:`Costs <strong>${cost}</strong> from ${e(plan.sourceName)}${plan.sourceOwnerName?` · ${e(plan.sourceOwnerName)}`:''}.`}</p><dl>
 ${plan.routeName?`<div><dt>Quoted research method</dt><dd>${e(plan.routeName)}</dd></div>`:''}
 ${destination?`<div><dt>Goes to</dt><dd>${e(plan.destinationName)}${plan.destinationOwnerName?` · ${e(plan.destinationOwnerName)} ${plan.destinationOwnerName==='You'?'stay':'stays'} in control`:''}</dd></div>`:''}
 ${plan.duration?`<div><dt>Time at full speed</dt><dd>${n(plan.duration)} seconds</dd></div>`:''}
 ${plan.attention||plan.energy?`<div><dt>${e(plan.workLabel||'Needed while working')}</dt><dd>${n(plan.attention)} attention · ${n(plan.energy)} local energy</dd></div>`:''}
 ${plan.transferAmount!==undefined?`<div><dt>Biomass moved, not spent</dt><dd>${formatMass(plan.transferAmount)}</dd></div>`:''}
 ${plan.passengerCount!==undefined?`<div><dt>Passengers moved</dt><dd>${n(plan.passengerCount)} people</dd></div>`:''}
 ${plan.proposalCost!==undefined?`<div><dt>Cost to propose</dt><dd>${formatMass(plan.proposalCost)}. Acceptance is a separate choice.</dd></div>`:''}
 ${plan.upkeep&&(plan.upkeep.energy||plan.upkeep.biomass)?`<div><dt>Running cost when finished</dt><dd>${n(plan.upkeep.energy)} local energy${plan.upkeep.scope?` ${e(plan.upkeep.scope)}`:''}${plan.upkeep.biomass?` + ${formatMassRate(plan.upkeep.biomass)}`:''}</dd></div>`:''}
 </dl>${plan.shares?.length?`<ul class="quote-shares">${plan.shares.map(c=>`<li>${e(c.ownerName)} contributes ${formatMass(c.amount)} from ${e(c.vesselId?`${c.vesselId} at ${c.sourceName}`:c.sourceName)}${c.reserve!==undefined?`; ${formatMass(c.reserve)} stays protected`:''}${c.passage!==undefined?` (${formatMass(c.passage)} travel + ${formatMass(c.provisions)} supplies + ${formatMass(c.contribution)} landing/gift)`:''}</li>`).join('')}</ul>`:''}${plan.effect&&plan.effect!==plan.description?`<p>${e(planningText(plan.effect))}</p>`:''}${local}${explanation?`<details class="quote-explanation"><summary>How this works</summary>${explanation}</details>`:''}</div>`;
}
export function actionPlanSummary(view,key){
 if(!view.planning)return '';
 const plan=view.uiPlanSource===view.planning&&view.uiPlanIndex?view.uiPlanIndex.get(key):view.planning.plans.find(p=>p.key===key);if(!plan)return '';
 const unmet=plan.requirements.filter(r=>!r.met&&!r.advisory);
 const disclosureKey=`quote-${key}`,expanded=!view.uiDisclosures||view.uiDisclosures.has(disclosureKey);
 const summary=`<summary>Cost & requirements${unmet.length?` · ${unmet.length} unmet`:''}</summary>`;
 const brief=plan.kind==='research'?`<p class="research-current-commitment">${plan.complete?'Known pattern':`${formatMass(plan.cost)} from ${e(plan.sourceName)} · ${plan.blocked?e(planningText(plan.blocked)):'Ready to begin'}`}</p>`:'';
 if(!expanded)return `${brief}<details class="action-plan" data-key="${e(disclosureKey)}" data-lazy-disclosure="${e(disclosureKey)}">${summary}</details>`;
 return `${brief}<details class="action-plan" data-key="${e(disclosureKey)}"${view.uiDisclosures?` data-lazy-disclosure="${e(disclosureKey)}" open`:''}>${summary}${transactionMarkup(plan,{logistics:supplyNetworkAvailable(view)})}${requirementsMarkup(plan,{includeMet:false})}<button class="small-button secondary" data-ui="plan-open" data-plan-key="${e(key)}">Plan the steps first</button></details>`;
}
/** Goal achievement and an existing paid project are not eligibility to buy again. */
export function planningGoalState(state,view,goal){
 const underway=(state.projects||[]).find(p=>`${p.kind}:${p.target}`===goal.key&&(goal.kind==='research'||goal.kind==='resolve'||p.siteId===(goal.sourceId||state.selectedSite)));
 const rate=underway?view.projectRates?.[underway.id]:null;
 if(underway)return {kind:'working',project:underway,status:rate?.rate===0?'Paid work paused':`Paid work underway · ${Math.max(0,Math.ceil((underway.duration-underway.progress)/(rate?.rate||1)))}s remaining`,reason:rate?.reason||'',repeatable:['build','creature','megaproject'].includes(goal.kind)};
 if(goal.complete)return {kind:'complete',status:'Goal fulfilled',repeatable:['build','creature','megaproject'].includes(goal.kind)};
 const unmet=goal.requirements.filter(r=>!r.met&&!r.advisory).length;
 return {kind:'ready',status:unmet?`${unmet} ${unmet===1?'requirement':'requirements'} still needed`:'Ready to begin'};
}
function fulfilledGoalMarkup(goal,lifecycle,view){
 if(lifecycle.kind==='complete'&&goal.key==='research:planetary_metabolism')return `<p>The research prerequisite is complete. Opening the planetary invasion still requires a completed, supplied consuming regional front and the required learned genetic patterns. Review those requirements in Operations; learning this pattern does not grow a body.</p>${locationButton({tab:'operations',section:'planetary-invasion'},'Review planetary invasion requirements')}`;
 const repeat=lifecycle.repeatable?`<details class="planning-repeat-purchase"><summary>Optional: cost of another copy</summary><p>This is a separate purchase, not a requirement for the goal already ${lifecycle.kind==='working'?'funded':'fulfilled'}.</p>${transactionMarkup(goal,{logistics:supplyNetworkAvailable(view)})}${requirementsMarkup(goal,{includeMet:false})}${locationButton(goal.navigation,'Inspect another purchase')}</details>`:'';
 return lifecycle.kind==='working'?`<p>Already committed: ${formatMass(lifecycle.project.cost)} at ${e(goal.sourceName)}. ${n(lifecycle.project.progress)} / ${n(lifecycle.project.duration)} supplied seconds completed. No second payment is needed for this work.</p>${lifecycle.reason?`<p class="blocked-reason">${e(lifecycle.reason)}</p>`:''}${locationButton(goal.navigation,'Inspect paid work')}${repeat}`:`<p>This goal is already fulfilled. Its next-copy price is not an unmet prerequisite.</p>${locationButton(goal.navigation,'Inspect what is already present')}${repeat}`;
}
export function planningPanel(state,view,selection=null,{expanded=true,secondary=false}={}){
 const displaySummary=view.planningSummary;
 if(displaySummary?.version===1&&!selection){const goal=displaySummary.goal;return `<section id="goal-planner" class="panel goal-planner" tabindex="-1"><details data-key="campaign-objective"><summary>Campaign objective · ${e(goal.title)}</summary><p>${e(goal.description)}</p>${locationButton(goal.navigation,'Review the devouring front')}<p>Research and construction are ordered at their own controls, not here.</p></details></section>`;}
 const planning=view.planning;if(!planning)return '';
 const visible=visiblePlanningPlans(state,view,selection);
 if(planning.campaignGoal&&!visible.some(p=>p.key===selection)){
  const goal=planning.campaignGoal;
  return `<section id="goal-planner" class="panel goal-planner" tabindex="-1"><details data-key="campaign-objective"><summary>Campaign objective · ${e(goal.title)}</summary><p>${e(goal.description)}</p>${locationButton(goal.navigation,'Review the devouring front')}<p>Research and construction are ordered at their own controls, not here.</p></details></section>`;
 }
 if(!visible.length)return '';
 const goal=visible.find(p=>p.key===(selection||planning.defaultKey))||visible.find(p=>p.key===planning.defaultKey)||visible[0];
 const lifecycle=planningGoalState(state,view,goal),status=lifecycle.status;
 const summary=`<summary><span>${secondary?'Legacy optional goal · only within Lesser paths':'Current objective · shared across tabs'}</span><strong>${e(goal.name)}</strong><small>${e(status)}</small></summary>`;
 // The collapsed planner needs the goal's current status, not every option,
 // transaction quote and recursive prerequisite card. Native plans remain intact.
 if(!expanded)return `<section id="goal-planner" class="panel goal-planner" tabindex="-1"><details data-key="goal-disclosure" data-lazy-disclosure="goal-disclosure">${summary}<p>This is guidance, not a second purchase. Open the action to see its costs and commit.</p></details>${locationButton(goal.navigation,'Go to this action')}</section>`;
 const chain=dependencyChecklist(planning,goal.key);
 const groups=[['Goals not yet fulfilled',visible.filter(p=>!p.complete)],['Already present',visible.filter(p=>p.complete)]];
 return `<section id="goal-planner" class="panel goal-planner" tabindex="-1"><details data-key="goal-disclosure" data-lazy-disclosure="goal-disclosure" open>${summary}<div class="planning-body"><p>${secondary?'This legacy goal belongs only to Lesser paths; it does not replace the supported campaign objective.':'This objective stays the same across tabs.'} Reviewing it does not spend food; use the linked action to commit.</p><div class="planning-selectors"><label>Goal<select id="planning-goal">${groups.filter(([,items])=>items.length).map(([name,items])=>`<optgroup label="${e(name)}">${items.map(p=>`<option value="${e(p.key)}"${p.key===goal.key?' selected':''}>${e(p.name)}${p.act>state.campaign.act?` · Act ${p.act}`:''}</option>`).join('')}</optgroup>`).join('')}</select></label><label>Location<select id="planning-site">${state.sites.filter(s=>s.discovered||s.owned).map(s=>`<option value="${e(s.id)}"${s.id===state.selectedSite?' selected':''}>${e(s.name)}</option>`).join('')}</select></label></div><p>${e(goal.description)}</p>${lifecycle.kind!=='ready'?fulfilledGoalMarkup(goal,lifecycle,view):`${transactionMarkup(goal,{logistics:supplyNetworkAvailable(view)})}${locationButton(goal.navigation,'Go to this action')}<h3>What you still need</h3>${requirementsMarkup(goal,{includeMet:false})}`}${lifecycle.kind==='ready'&&chain.length>1?`<details class="dependency-chain"><summary>Steps to this goal · ${chain.length} steps</summary><p class="governance-note">These steps show what to learn or grow first. Costs use this location’s current conditions. Each price is for one step; the list is not a total.</p><ol>${chain.map(p=>`<li data-key="dependency-${e(p.key)}"><details><summary>${e(p.name)} <small>${p.prerequisiteMet?'Already in place':p.blocked?'Needs preparation':'Can begin'}${p.act>state.campaign.act?` · Act ${p.act}`:''}</small></summary>${transactionMarkup(p,{logistics:supplyNetworkAvailable(view)})}${requirementsMarkup(p,{includeMet:false})}${locationButton(p.navigation,'Inspect this step')}</details></li>`).join('')}</ol></details>`:''}</div></details></section>`;
}
