/** Local native choices survive a break elsewhere in the network. Only the
 * received localControls contract is consumed; this renderer never consults
 * native state, recalculates a price, or reconstructs an absent report. */
import { evolutionBodyPanel } from './evolution-body-ui.js';
import { regionalMobilityPanel } from './regional-mobility-ui.js';

const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rows = value => Array.isArray(value) ? value : [];
const number = value => Number.isFinite(value) ? value.toLocaleString('en-US', { maximumFractionDigits: 2 }) : 'Not received';
const blocked = reason => reason ? `<p class="blocked-reason">${escape(reason)}</p>` : '';
const button = (label, action, payload, reason = '') => `<button type="button" class="small-button secondary" data-action="${escape(action)}" data-life-payload="${escape(JSON.stringify(payload))}"${reason ? ` disabled title="${escape(reason)}"` : ''}>${escape(label)}</button>`;

function context(state, view) {
  const p = view?.presentation, site = p?.selectedSite;
  if (p?.selectedDetail !== 'current' || site?.id !== state?.selectedSite || site?.owned !== true || site.information?.current !== true || site.information?.status !== 'direct' || !p.localControls) return null;
  return { siteId: site.id, controls: p.localControls };
}
function quote(q) {
  if (!q) return '';
  return `<p>${number(q.cost)} kg from this body · ${number(q.duration)} supplied seconds · ${number(q.energy)} energy · ${number(q.attention ?? 1)} attention.</p>`;
}
function localArrangements(model, siteId) {
  if (!model || model.siteId !== siteId) return '';
  const options = rows(model.options).map(o => {
    const title = `<h4>${escape(o.name)}${o.installed ? ' · installed here' : ''}</h4><p>${escape(o.description)}</p>`;
    const dependencies = rows(o.dependencies).map(d => `<li>${escape(d.label)} · ${number(d.installed)} / ${number(d.amount)}${d.met ? ' · present' : ' · needed'}</li>`).join('');
    let controls;
    if (o.installed) {
      controls = blocked(o.activeReason);
      if (o.renewalNeeded) controls += button('Renew the building agreement', 'life-body-renew', { id: o.rowId }, o.renewalReason) + blocked(o.renewalReason);
      if (o.maneuver) controls += `<h5>${escape(o.maneuver.name)}</h5><p>${escape(o.maneuver.description)}</p><p>${number(o.maneuver.cost)} kg${o.maneuverRemaining ? ` · ${number(o.maneuverRemaining)} seconds remaining` : ''}.</p>${button('Begin maneuver', 'life-body-maneuver', { id: o.rowId }, o.maneuverReason)}${blocked(o.maneuverReason)}`;
      controls += `<details><summary>Dismantle this arrangement</summary><p>Installed organs remain. The old arrangement’s paid capital is lost; resident protection and continuing services stay funded.</p>${quote(o.removeQuote)}${button('Begin paid dismantling', 'life-body-remove', { id: o.id, siteId }, o.removeReason)}${blocked(o.removeReason)}</details>`;
    } else {
      controls = `${quote(o.quote)}${o.replacing ? `<p>Replaces ${escape(o.replacing)} after completion. Its paid capital is not refunded.</p>` : ''}${button(o.replacing ? 'Replace this arrangement' : 'Grow this arrangement', 'life-body-start', { id: o.id, siteId }, o.disabledReason)}${blocked(o.disabledReason)}`;
    }
    return `<article class="project-card" data-key="local-arrangement-${escape(o.id)}">${title}${dependencies ? `<ul>${dependencies}</ul>` : ''}${controls}</article>`;
  }).join('');
  const renewals = rows(model.jobs).filter(j => j.siteId === siteId && j.renewalNeeded).map(j => `<article><h4>${escape(j.name)}</h4>${blocked(j.reason)}${button('Renew the building agreement', 'life-body-renew', { id: j.id }, j.renewalReason)}${blocked(j.renewalReason)}</article>`).join('');
  return options || renewals ? `<section class="panel local-body-arrangements" aria-label="Local body arrangements"><h3>Shape the anatomy at ${escape(model.siteName)}</h3><p>These changes use this body’s installed organs and local material.</p>${renewals}${options}</section>` : '';
}

export function currentLocalBodyControls(state, view, helpers = {}) {
  const c = context(state, view); if (!c) return '';
  const { lifeBody, evolutionBody, regionalMobility } = c.controls;
  const senses = evolutionBody?.siteId === c.siteId ? evolutionBodyPanel(null, { evolutionBody }, helpers) : '';
  const movement = regionalMobility?.siteId === c.siteId ? regionalMobilityPanel(null, { regionalMobility }, helpers) : '';
  return localArrangements(lifeBody, c.siteId) + senses + movement;
}

export function currentLocalStrategicControls(state, view) {
  const c = context(state, view), m = c?.controls.strategicOperations;
  if (!m || m.siteId !== c.siteId || !m.available) return '';
  const settlement = m.settlement?.sourceId === c.siteId ? `<details data-key="local-settlement-protection"><summary>Protect the residents at ${escape(m.siteName)}</summary><p>${number(m.settlement.population)} actual residents. ${rows(m.settlement.groupIds).length} ready local formations; ${number(m.settlement.support)} kg support and two attention. Hold for 180 supplied seconds; withdraw at ${number(m.settlement.withdrawAt * 100)}% surviving capital.</p>${button('Commit local settlement protection', 'strategic-settlement', { sourceId: m.settlement.sourceId, groupIds: m.settlement.groupIds, support: m.settlement.support, withdrawAt: m.settlement.withdrawAt }, m.settlement.reason)}${blocked(m.settlement.reason)}</details>` : '';
  const selection = m.selection;
  const manifest = selection?.siteId === c.siteId && rows(m.withdrawals).length ? `<details data-key="local-withdrawal-manifest"><summary>Choose what this branch will carry</summary><p>Choose the actual installed organs, loose food and rear guard before reviewing the covered withdrawal below. Packing stops the moved organ’s abilities; cargo must arrive before abandonment. The original core stays behind.</p>${selection.emergency ? '<p class="blocked-reason">Under hostile pressure, preserve at most three mobile organs and 240 kg loose food. The rear guard stays exposed until cargo arrives.</p>' : ''}<div class="faction-grid">${rows(selection.organs).map(o => `<label>${escape(o.name)} to preserve (${number(o.installed)} installed)<select data-strategic-organ="${escape(o.id)}" aria-label="${escape(o.name)} salvage count">${Array.from({ length: Math.min(12, Math.max(0, Math.floor(o.installed))) + 1 }, (_, count) => `<option value="${count}"${count === o.selected ? ' selected' : ''}>${count}</option>`).join('')}</select></label>`).join('')}<label>Loose food to preserve (kg)<input type="number" min="0" max="1000000" step="1" data-strategic-reserve="true" value="${escape(selection.reserve)}" aria-label="Loose food salvage amount in kilograms"></label></div><p>${number(selection.retainedCollectors)} collector crowns remain to power packing. Removing their power too early can stall departure.</p>${selection.emergency ? `<fieldset><legend>Choose the actual rear guard</legend>${rows(selection.rearGuardOptions).map(g => `<label><input type="checkbox" data-strategic-rearguard="${escape(g.id)}"${g.selected ? ' checked' : ''}>${escape(g.name)} · ${number(g.bodies)} bodies · ${number(g.capital)} kg paid tissue · ${number(g.strength)} defense · ${number(g.readiness * 100)}% ready</label>`).join('')}</fieldset>` : ''}</details>` : '';
  return settlement || manifest ? `<section class="panel current-local-strategic-controls" aria-label="Local protection and withdrawal"><h3>Protect this body or prepare its departure</h3>${settlement}${manifest}</section>` : '';
}
