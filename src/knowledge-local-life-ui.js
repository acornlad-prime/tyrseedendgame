import { experiencePlansPanel } from './experience-plans-ui.js';
import { lifeRhythmPanel } from './life-rhythm-ui.js';
import { hungerServicesPanel } from './hunger-services-ui.js';
import { evolutionExpeditionsPanel } from './evolution-expeditions-ui.js';

const rows = value => Array.isArray(value) ? value : [];
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const number = value => Number.isFinite(value) ? value.toLocaleString('en-US', { maximumFractionDigits: 1 }) : 'Not reported';
const hidden = (name, value) => `<input type="hidden" name="${escape(name)}" value="${escape(value)}">`;
const button = (label, action, id, reason = '') => `<button type="button" class="small-button secondary" data-action="${action}" data-life-payload="${escape(JSON.stringify({ id }))}"${reason ? ` disabled title="${escape(reason)}"` : ''}>${escape(label)}</button>`;

// Only the engine-owned projection can establish current local authority. A
// partial network is not grounds to hide an otherwise accessible local program.
// Never substitute raw view/state inventories when that projection is absent.
function local(view, key) {
  return view?.presentation?.selectedDetail === 'current' ? view.presentation.localControls?.[key] : null;
}

function select(plan, name, label, choices, recordedName) {
  const options = rows(choices).map(row => ({ id: row.id, name: row.name }));
  if (plan[name] && !options.some(row => row.id === plan[name])) options.push({ id: plan[name], name: `${recordedName || 'Previously chosen source'} · outside current contact` });
  return `<label for="${escape(plan.id)}-${name}">${escape(label)}<select id="${escape(plan.id)}-${name}" name="${name}" required>${options.map(row => `<option value="${escape(row.id)}"${row.id === plan[name] ? ' selected' : ''}>${escape(row.name)}</option>`).join('')}</select></label>`;
}
function amount(plan, name, label, min = 0) {
  return `<label for="${escape(plan.id)}-${name}">${escape(label)}<input id="${escape(plan.id)}-${name}" name="${name}" type="number" min="${min}" max="1000000000" step="1" value="${escape(plan[name])}" required></label>`;
}
function recordedPlan(plan, model) {
  const preset = rows(model.presets).find(row => row.id === plan.goalId);
  const ended = ['cancelled', 'completed'].includes(plan.status);
  const reason = plan.scopeReason || 'Restore current contact with the named funding sources before approving new work.';
  const edit = preset && plan.status !== 'cancelled' ? `<details class="experience-plan-edit"><summary>Edit layout, funding and limits</summary><form class="experience-plan-form" data-life-form="life-plan-edit">${hidden('id', plan.id)}${hidden('goalId', plan.goalId)}
    ${select(plan, 'siteId', 'Construction site', model.sites, plan.siteName)}
    ${select(plan, 'layoutId', 'Layout', preset.layouts, plan.layoutName)}
    ${select(plan, 'researchSiteId', 'Research paid from', model.sites, plan.researchSiteName)}
    ${amount(plan, 'budget', 'Total spending limit (biomass)')}${amount(plan, 'reserve', 'Keep at construction site (biomass)')}${amount(plan, 'researchReserve', 'Keep at research site (biomass)')}
    ${plan.goalId === 'migration' ? `${select(plan, 'vesselId', 'Vessel to prepare', model.vessels, 'Previously chosen vessel')}${amount(plan, 'provision', 'Target biomass aboard', 1)}` : `${hidden('vesselId', '')}${hidden('provision', 0)}`}
    <button type="submit" class="small-button">Save changes for review</button></form><p>Changes need fresh approval. Already paid work continues under its ordinary rules.</p></details>` : '';
  return `<article class="experience-plan-card" data-key="${escape(plan.id)}"><span class="eyebrow">Recorded instructions · ${escape(plan.status)}</span><h3>${escape(plan.name)} · ${escape(plan.siteName)}</h3><p>${escape(plan.layoutName)}</p><p>Recorded payments: ${number(plan.spent)} / ${number(plan.budget)} biomass limit. Keep ${number(plan.reserve)} at the construction site and ${number(plan.researchReserve)} at the research source. These are instruction limits, not current reserves.</p><p class="blocked-reason">${escape(reason)}</p><p>Work progress and a new cost estimate are unavailable for the disconnected part of this plan. Pausing or cancelling stops future steps; completed anatomy and already paid work remain.</p><div class="experience-plan-actions">${['draft', 'paused'].includes(plan.status) ? button(`Approve ${number(plan.budget)} biomass limit`, 'life-plan-approve', plan.id, reason) : ''}${!ended ? button('Pause future steps', 'life-plan-pause', plan.id, plan.status === 'paused' ? 'Already paused.' : '') : ''}${plan.status !== 'cancelled' ? button('Cancel plan', 'life-plan-cancel', plan.id) : ''}</div>${edit}${rows(plan.receipts).length ? `<details class="experience-plan-receipts"><summary>Recorded payments</summary><ul>${plan.receipts.slice(-20).map(receipt => `<li>${number(receipt.at)}s: ${escape(receipt.action)} ${escape(receipt.target)}, ${number(receipt.cost)} biomass paid.</li>`).join('')}</ul></details>` : ''}</article>`;
}

export function localLifePlansPanel(_state, view, helpers = {}) {
  const model = local(view, 'experiencePlans');
  if (!model) return '';
  return experiencePlansPanel({}, { experiencePlans: model }, helpers) + (rows(model.recordedPlans).length ? `<section class="panel experience-plans-panel" data-key="recorded-construction-plans"><h2>Recorded construction instructions</h2>${model.recordedPlans.map(plan => recordedPlan(plan, model)).join('')}</section>` : '');
}
export function localStandingOrdersPanel(_state, view, helpers = {}) {
  const model = local(view, 'lifeRhythm');
  if (!model) return '';
  // Retain the exact recorded selection when its destination is disconnected.
  // Otherwise a budget-only form edit would silently choose the first option.
  const retain = (choices, field, label) => {
    const result = rows(choices).map(row => ({ ...row }));
    for (const order of rows(model.orders)) if (order[field] && !result.some(row => row.id === order[field])) result.push({ id: order[field], name: `${label} · outside current contact` });
    return result;
  };
  const safe = { ...model, sites: retain(model.sites, 'targetId', 'Previously chosen destination'), vessels: retain(model.vessels, 'vesselId', 'Previously chosen vessel') };
  return lifeRhythmPanel({}, { lifeRhythm: safe }, helpers);
}
export function localEnvironmentalServicesPanel(_state, view, helpers = {}) {
  const model = local(view, 'hungerServices');
  return model ? hungerServicesPanel({}, { hungerServices: model }, helpers) : '';
}
export function localActiveExpeditionsPanel(_state, view, helpers = {}) {
  const model = local(view, 'evolutionExpeditions');
  return model ? evolutionExpeditionsPanel({}, { evolutionExpeditions: model }, helpers) : '';
}
export function localLifeProgramsPanel(state, view, helpers = {}) {
  return localStandingOrdersPanel(state, view, helpers) + localEnvironmentalServicesPanel(state, view, helpers) + localActiveExpeditionsPanel(state, view, helpers);
}
