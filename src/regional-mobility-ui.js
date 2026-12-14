import { formatMass } from './physical-scale.js';
const escapeText = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/** View-only; all permission, material and physical checks remain in the action. */
export function regionalMobilityPanel(state, view, helpers = {}) {
  const mobility = view?.regionalMobility;
  if (!mobility || !mobility.available && !mobility.jobs.length) return '';
  const escape = helpers.escape || escapeText;
  const num = n => helpers.num ? helpers.num(n, 1) : Number(n).toFixed(1);
  const button = (label, action, id, reason = '', attributes = '') => helpers.actionButton
    ? helpers.actionButton(label, action, id, reason, attributes, 'small-button secondary')
    : `<button data-action="${escape(action)}" data-id="${escape(id)}" ${attributes} ${reason ? `disabled title="${escape(reason)}"` : ''}>${escape(label)}</button>`;
  return `<section class="panel regional-mobility-panel" data-key="regional-mobility"><div class="eyebrow">Carry your work between roots</div><h2>Move an organ</h2>
    <p>Move a paid feeding organ, collector crown, or folded nursery to one directly connected Earth body. It stops working as soon as packing begins. The same tissue must travel and be installed at its destination.</p>
    <p class="governance-note">Moving an organ leaves your feeding policy unchanged. Migratory consumption requires a vessel and a separate metabolism change.</p>
    <p class="governance-note">Packing and installation use 2 local energy; the whole commitment uses 1 attention. Passage uses the shared connection’s actual freight capacity. The source pays the full fee. Cancellation returns the organ only before departure.</p>
    ${mobility.options.length ? `<details><summary>Relocate installed anatomy from ${escape(mobility.siteName)}</summary><div class="project-list">${mobility.options.map(option => `<article class="project-card"><h3>${escape(option.name)} → ${escape(option.targetName)}</h3>
      <p>${formatMass(option.capital)} original tissue · ${formatMass(option.fee)} fee · at least ${num(option.duration)}s</p>
      <p class="governance-note">Pack ${num(option.packDuration)}s · passage ${num(option.travelDuration)}s · install ${num(option.installDuration)}s. The destination reserves physical room now.</p>
      ${button('Begin paid relocation', 'regional-mobility-start', option.organId, option.disabledReason, `data-source-id="${escape(option.sourceId)}" data-target-id="${escape(option.targetId)}"`)}
      ${option.disabledReason ? `<p class="blocked-reason">${escape(option.disabledReason)}</p>` : ''}</article>`).join('')}</div></details>` : '<p class="governance-note">Select a body with a paid feeder, collector, or folded nursery beside another discovered Earth site.</p>'}
    ${mobility.jobs.map(job => `<article class="project-card" data-key="regional-${escape(job.id)}"><h3>${escape(job.name)}: ${escape(job.sourceName)} → ${escape(job.targetName)}</h3>
      <p>${escape(job.stage)} · ${num(job.progress)} / ${num(job.duration)} work-seconds · ${formatMass(job.capital)} dormant tissue</p>
      ${job.reason ? `<p class="blocked-reason">${escape(job.reason)}</p>` : ''}
      ${button('Cancel before departure', 'regional-mobility-cancel', job.id, job.cancelReason)}
      <p class="governance-note">${job.cancelReason ? escape(job.cancelReason) : `Returns the exact organ and ${formatMass(job.refund)} unspent fee at the source.`}</p>
      ${button('Abandon committed tissue', 'regional-mobility-abandon', job.id)}<p class="governance-note">Abandoning this organ loses ${formatMass(job.abandonLoss)} of committed biomass. Nothing is refunded.</p></article>`).join('')}
  </section>`;
}
