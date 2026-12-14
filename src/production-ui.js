import { formatMass } from './physical-scale.js';
/** A read-only rendering of standing orders; the app routes explicit edits/actions. */
export function productionPanel(state, view, helpers, draft = {}) {
  const production = view.production;
  if (!production) return '';
  const { escape: e, num, actionButton: button } = helpers;
  const siteId = production.sites.some(site => site.id === draft.siteId) ? draft.siteId : production.sites.find(site => site.id === state.selectedSite)?.id || production.sites[0]?.id || '';
  const formId = production.forms.some(form => form.id === draft.formId) ? draft.formId : production.forms[0]?.id || '';
  const desired = draft.desired ?? 1, reserve = draft.reserve ?? 120;
  const option = production.options.find(option => option.siteId === siteId && option.formId === formId);
  const selectedSite = production.sites.find(site => site.id === siteId), selectedForm = production.forms.find(form => form.id === formId);
  const reason = text => text ? `<p class="blocked-reason">${e(text)}</p>` : '';
  const selectOption = (item, selected) => `<option value="${e(item.id)}" ${item.id === selected ? 'selected' : ''}>${e(item.name)}</option>`;
  const addReason = production.addReason || (!siteId ? 'Choose a nursery under your control.' : !formId ? 'Choose a creature role.' : option?.existing ? 'This role already has a standing order at this nursery.' : !Number.isInteger(desired) || desired < 0 || desired > production.maxDesired ? 'Choose a whole number of bodies from 0 to 12.' : !Number.isFinite(reserve) || reserve < 0 || reserve > production.maxReserve ? `Enter how much biomass to keep, from 0 to ${production.maxReserve}.` : '');
  const constructor = `<div class="orders-grid"><div class="order-composer">
    <h3>Add a local target</h3>
    <div class="order-field"><label for="production-site">Nursery under your control</label><select id="production-site" ${production.sites.length ? '' : 'disabled'}>${production.sites.length ? production.sites.map(site => selectOption(site, siteId)).join('') : '<option value="">No nursery under your control</option>'}</select></div>
    <div class="order-field"><label for="production-form">Creature role</label><select id="production-form">${production.forms.map(form => selectOption(form, formId)).join('')}</select></div>
    <div class="order-field"><label for="production-desired">Desired bodies stationed here</label><input id="production-desired" type="number" min="0" max="${production.maxDesired}" step="1" value="${e(String(desired))}"></div>
    <div class="order-field"><label for="production-reserve">Keep local food after each purchase (kg)</label><input id="production-reserve" type="number" min="0" max="${production.maxReserve}" step="1" value="${e(String(reserve))}"></div>
    ${button('Add standing order', 'production-add', null, addReason, `data-site="${e(siteId)}" data-form="${e(formId)}"`)}${reason(addReason)}
  </div><div class="order-overview"><h3>Cost at this nursery</h3>
    ${selectedSite && selectedForm ? `<p>${e(selectedForm.name)} at ${e(selectedSite.name)} uses ${formatMass(option?.cost ?? selectedForm.cost)} from this site per body, needs ${num(selectedForm.attention)} attention while growing and uses ${num(selectedForm.energy, 1)} energy while alive.</p><p>${num(option?.stationed || 0)} stationed here · ${num(option?.pending || 0)} already paid and growing · ${formatMass(selectedSite.biomass)} stored here.</p>${reason(option?.disabledReason)}` : '<p>Establish a nursery under your command to create a standing order.</p>'}
    <p>The order grows replacements when fewer than your target are stationed here or already growing. Moving a body away can trigger a replacement.</p><details data-key="production-how-it-works"><summary>How this works</summary><p>Orders are checked from top to bottom every ${num(production.interval)} simulation seconds. Each can start one body per check, if the nursery has enough biomass, power and attention and the role limit allows it.</p><p>The amount you keep aside limits these purchases. Upkeep and other spending can still use it.</p><p>Disabling or removing an order stops new growth. Work already paid for continues; cancel it separately in Taking shape.</p></details>
  </div></div>`;
  const cards = production.orders.map(order => `<article class="force-card production-order" data-key="${e(order.id)}">
    <div class="force-card-heading"><div><span class="eyebrow">${e(order.siteName)} · ${e({ ready: 'Ready for next check', met: 'Target met', blocked: 'Waiting', disabled: 'Disabled' }[order.status] || order.status)}</span><h3>${e(order.name)}</h3></div></div>
    <p>${num(order.stationed)} stationed + ${num(order.pending)} already paid / ${num(order.desired)} desired here · ${num(order.need)} still needed.</p>
    <div class="order-field"><label for="${e(order.id)}-desired">Desired stationed bodies</label><input id="${e(order.id)}-desired" data-production-order="${e(order.id)}" data-production-field="desired" type="number" min="0" max="${production.maxDesired}" step="1" value="${num(order.desired)}"></div>
    <div class="order-field"><label for="${e(order.id)}-reserve">Keep local food after each purchase (kg)</label><input id="${e(order.id)}-reserve" data-production-order="${e(order.id)}" data-production-field="reserve" type="number" min="0" max="${production.maxReserve}" step="1" value="${e(String(order.reserve))}"></div>
    <p>Next body: ${formatMass(order.cost)} · local stock: ${formatMass(order.biomass)} · keep aside: ${formatMass(order.reserve)}.</p>${reason(order.disabledReason)}
    <div class="force-card-actions">${button(order.enabled ? 'Disable' : 'Enable', 'production-toggle', order.id, '', '', 'small-button secondary')}${button('Earlier', 'production-move', order.id, order.first ? 'Already first.' : '', 'data-direction="up"', 'small-button secondary')}${button('Later', 'production-move', order.id, order.last ? 'Already last.' : '', 'data-direction="down"', 'small-button secondary')}${button('Remove order', 'production-remove', order.id, '', '', 'small-button secondary')}</div>
  </article>`).join('');
  return `<details class="panel production-panel coordination-panel" id="standing-production" data-key="standing-production"><summary>Standing brood orders · ${num(production.orders.length)}</summary><p>Set how many bodies to keep at a nursery. An enabled order spends biomass from that site to replace missing bodies.</p>${constructor}<div class="section-label">Purchase priority</div>${cards ? `<div class="force-grid">${cards}</div>` : '<p class="empty-state">No standing orders. Bodies grow only when you request them.</p>'}</details>`;
}
