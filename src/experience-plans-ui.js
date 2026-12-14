const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = n => Number(n || 0).toFixed(1).replace(/\.0$/, '');
const button = (text, action, p, disabled = false) => `<button type="button" class="small-button secondary" data-action="${action}" data-life-payload="${esc(JSON.stringify(p))}"${disabled ? ' disabled' : ''}>${esc(text)}</button>`;
const hidden = (name, value) => `<input type="hidden" name="${name}" value="${esc(value)}">`;
function select(p, name, label, options, blank = false) { return `<label for="${esc(p.id)}-${name}">${esc(label)}<select id="${esc(p.id)}-${name}" name="${name}" required>${blank ? `<option value=""${!p[name] ? ' selected' : ''}>Choose an option</option>` : ''}${options.map(o => `<option value="${esc(o.id)}"${o.id === p[name] ? ' selected' : ''}>${esc(o.name)}</option>`).join('')}</select></label>`; }
function number(p, name, label, min = 0) { return `<label for="${esc(p.id)}-${name}">${esc(label)}<input id="${esc(p.id)}-${name}" name="${name}" type="number" min="${min}" max="1000000000" step="1" value="${esc(p[name])}" required></label>`; }
function configuration(p, v, preset, create = false) {
  return `<form class="experience-plan-form" data-life-form="${create ? 'life-plan-create' : 'life-plan-edit'}">${!create ? hidden('id', p.id) : ''}${hidden('goalId', preset.id)}
    ${select(p, 'siteId', preset.id === 'migration' ? 'Departure shore' : 'Construction site', v.sites.map(s => ({ ...s, name: `${s.name} · ${num(s.biomass)} biomass${s.reason ? ' · unavailable' : ''}` })), true)}
    ${select(p, 'layoutId', 'Layout', preset.layouts, true)}
    ${select(p, 'researchSiteId', 'Research paid from', v.sites, true)}
    ${number(p, 'budget', 'Total spending limit (biomass)')}${number(p, 'reserve', 'Keep at construction site (biomass)')}${number(p, 'researchReserve', 'Keep at research site (biomass)')}
    ${preset.id === 'migration' ? `${select(p, 'vesselId', 'Vessel to prepare', v.vessels, true)}${number(p, 'provision', 'Target biomass aboard', 1)}` : `${hidden('vesselId', '')}${hidden('provision', 0)}`}
    <p class="experience-plan-help">Construction is paid from the selected site. Research is paid from your primary heart; select that site above.</p>
    <button type="submit" class="small-button">${create ? 'Review this plan' : 'Save changes for review'}</button></form>`;
}
function stepRow(p, st, i) {
  const state = st.pending ? `In progress: ${num(st.pending.progress)} / ${num(st.pending.duration)}s` : st.complete || ['done', 'met'].includes(st.status) ? 'Already achieved' : st.status;
  return `<li class="experience-plan-step" data-key="${esc(p.id)}-${esc(st.key)}"><div class="experience-plan-step-head"><strong>${esc(st.name)}</strong><span>${esc(state)}</span></div>
    <p>${num(st.projectedCost)} biomass from ${esc(st.sourceName)} · ${num(st.duration)}s of work · ${st.attention} attention${st.energy ? ` · ${num(st.energy)} work energy` : ''}${st.maxCost !== null ? ` · maximum approved cost ${num(st.maxCost)}` : ''}</p>
    ${st.space ? `<p>${st.space.space} body space / ${st.space.support} support; currently ${st.space.freeSpace} / ${st.space.freeSupport} free${st.space.gain ? `. Adds ${st.space.gain} space and ${st.space.supportGain} support when completed` : ''}.</p>` : ''}
    ${st.prerequisites.length ? `<p>Prerequisites: ${st.prerequisites.map(r => `${esc(r.name)} (${r.met ? 'present' : 'needed'})`).join('; ')}.</p>` : ''}
    ${st.routeLabel ? `<p>Research method: ${esc(st.routeLabel)}. ${st.sourceRequirements.map(r => `${esc(r.label)} (${r.met ? 'present' : 'needed'})`).join(' ')}</p>` : ''}
    ${!st.complete && st.reason ? `<p class="blocked-reason">${esc(st.reason)}</p>` : ''}
    ${st.pending?.blockedReason ? `<p class="blocked-reason">${esc(st.pending.blockedReason)}</p>` : ''}
    ${p.status === 'draft' ? `<div class="experience-plan-actions">${button('Earlier', 'life-plan-move', { id: p.id, stepKey: st.key, direction: 'up' }, i === 0 || !!st.projectId)}${button('Later', 'life-plan-move', { id: p.id, stepKey: st.key, direction: 'down' }, i === p.steps.length - 1 || !!st.projectId)}</div>` : ''}</li>`;
}
function planCard(p, v) {
  const preset = v.presets.find(g => g.id === p.goalId), ended = ['cancelled', 'completed'].includes(p.status);
  return `<article class="experience-plan-card" data-key="${esc(p.id)}"><header><span class="eyebrow">${esc(p.status)}</span><h3>${esc(p.name)} · ${esc(p.siteName)}</h3></header>
    <p>${esc(p.layoutName)}${p.vesselId ? ` · vessel ${esc(p.vesselId)}` : ''}. ${esc(p.reason)}</p>${p.scopeReason && !ended ? `<p class="blocked-reason">${esc(p.scopeReason)}</p>` : ''}
    <dl class="experience-plan-budget"><div><dt>Spent / limit (biomass)</dt><dd>${num(p.spent)} / ${num(p.budget)}</dd></div><div><dt>Estimated cost left (biomass)</dt><dd>${num(p.remainingEstimate)}</dd></div><div><dt>Keep at site / research heart</dt><dd>${num(p.reserve)} / ${num(p.researchReserve)}</dd></div></dl>
    <p class="experience-plan-help">${esc(p.reserveWarning)} The plan pauses if prices rise, work is lost or permissions change. Review it before approving again.</p>
    <details class="experience-plan-sequence"${p.status === 'draft' ? ' open' : ''}><summary>Review ${p.steps.length} steps in order</summary><ol>${p.steps.map((st, i) => stepRow(p, st, i)).join('')}</ol></details>
    <p class="experience-plan-proof">At this site now: ${num(p.proof.supply)} power / ${num(p.proof.maintenance)} maintenance; ${num(p.proof.gather)} biomass/s gathered / ${num(p.proof.upkeep)} used; ${num(p.proof.feedstock)} feedstock left, ${num(p.proof.regen)}/s renewed. ${esc(p.proof.reason || 'Food supply can change as the ground is harvested.')}</p>
    ${p.anatomy ? `<p>Room used: ${p.anatomy.space.used} / ${p.anatomy.space.capacity} space; ${p.anatomy.support.used} / ${p.anatomy.support.capacity} support. Includes installed organs and work in progress.</p>` : ''}
    <div class="experience-plan-actions">${['draft', 'paused'].includes(p.status) ? button(`Approve ${num(p.budget)} biomass limit`, 'life-plan-approve', { id: p.id }, !!p.scopeReason && p.status === 'draft') : ''}${!ended ? button('Pause future steps', 'life-plan-pause', { id: p.id }, p.status === 'paused') : ''}${p.status !== 'cancelled' ? button('Cancel plan', 'life-plan-cancel', { id: p.id }) : ''}</div>
    ${p.status !== 'cancelled' ? `<details class="experience-plan-edit"><summary>Edit layout, funding and limits</summary>${configuration(p, v, preset)}<p class="experience-plan-help">Changes need your approval before the plan resumes. Work already paid for continues; cancel it separately in Taking shape.</p></details>` : ''}
    ${p.receipts.length ? `<details class="experience-plan-receipts"><summary>${p.receipts.length} payments</summary><ul>${p.receipts.slice(-20).map(r => `<li>${num(r.at)}s: ${esc(r.action)} ${esc(r.target)}, ${num(r.cost)} biomass from ${esc(v.sites.find(s => s.id === r.siteId)?.name || r.siteId)}${r.projectId ? ` · ${esc(r.projectId)}` : ''}</li>`).join('')}</ul></details>` : ''}</article>`;
}
export function experiencePlansPanel(s, view, helpers = {}) {
  const v = view?.experiencePlans || view; if (!v?.plans) return '';
  return `<section class="panel experience-plans-panel" id="experience-plans-panel" data-key="experience-plans-panel"><span class="eyebrow">A chosen shape, one paid step at a time</span><h2>Construction plans</h2><p>Choose a site and layout, then review the costs. Nothing starts until you approve a spending limit and how much biomass to keep.</p><details class="experience-plan-help" data-key="plan-how-it-works"><summary>How this works</summary><p>Plans build one step at a time. Across all plans, at most one new step starts every ${v.interval} simulation seconds. The spending limit counts earlier payments too; refunds do not reset it. Upkeep and spending outside the plan can still use the biomass you set aside.</p><p>Pausing or cancelling stops new steps. Work already paid for continues, and completed work stays yours.</p>${v.vessels.length ? '<p>A vessel plan prepares and loads the selected vessel. Loaded biomass counts toward the spending limit. You choose passengers and departure separately.</p>' : ''}</details>
    <div class="experience-plan-presets">${v.presets.filter(g => g.id !== 'migration' || v.vessels.length || v.plans.some(p => p.goalId === 'migration')).map(g => { const p = { id: `new-plan-${g.id}`, goalId: g.id, siteId: '', layoutId: '', researchSiteId: '', vesselId: '', budget: g.id === 'migration' ? 2000 : 600, reserve: 40, researchReserve: 40, provision: g.id === 'migration' ? 1000 : 0 }; return `<details data-key="plan-preset-${g.id}"><summary>Plan ${esc(g.name.toLowerCase())}</summary><p>${esc(g.description)}</p>${configuration(p, v, g, true)}</details>`; }).join('')}</div>
    <div class="experience-plan-list">${v.plans.length ? v.plans.map(p => planCard(p, v)).join('') : '<p class="empty-state">No plans yet. Open a goal above to review its steps and costs.</p>'}</div></section>`;
}
