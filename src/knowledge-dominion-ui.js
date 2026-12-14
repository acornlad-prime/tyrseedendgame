import { formatMass, formatMassRate } from './physical-scale.js';

const rows = value => Array.isArray(value) ? value : [];
const unavailable = 'Restore contact with this body before inspecting or commanding its current work.';
const jobNames = { terms: 'Local terms', appropriate: 'Appropriation', reconcile: 'Civic reconciliation', consume: 'Ground consumption' };

/** Render only the received civic contract. Never fall back to live foreign
 * production, global qualification, or a disconnected body's current ledger. */
export function knowledgeDominionPanel(_state, view, helpers, draft = {}) {
  const v = view.presentation?.dominion;
  if (!v || ![v.regions, v.offers, v.jobs].some(list => rows(list).length)) return '';
  const { escape: e, num, actionButton: button } = helpers;
  const quantity = (value, digits = 0) => Number.isFinite(value) ? num(value, digits) : 'Not received';
  const mass = value => Number.isFinite(value) ? formatMass(value) : 'Not received';
  const terms = v.terms || {};
  const services = rows(terms.services), autonomy = rows(terms.autonomy);
  const label = (options, id) => options.find(option => option.id === id)?.name || 'Not received';
  const termsText = value => `${e(label(services, value?.service))} · ${quantity(value?.extraction)}% extraction · ${e(label(autonomy, value?.autonomy))}`;
  const reasonText = reason => reason ? `<p class="blocked-reason">${e(reason)}</p>` : '';
  const costText = kind => {
    const rule = terms[kind] || {};
    return `${mass(rule.cost)} local biomass · ${quantity(rule.duration)} supplied seconds · ${quantity(rule.energy)} energy · ${quantity(rule.attention)} attention`;
  };

  const offers = rows(v.offers).map(offer => {
    const current = offer.information?.current === true;
    const service = services.find(option => option.id === offer.terms?.service);
    const available = current && offer.status === 'offered';
    const canDecline = current && ['offered', 'refused'].includes(offer.status);
    const recorded = !current;
    const acceptReason = recorded ? unavailable : offer.acceptReason;
    const declineReason = recorded ? unavailable : offer.declineReason;
    const cost = Number.isFinite(offer.compensation) && Number.isFinite(terms.terms?.cost) ? terms.terms.cost + offer.compensation : null;
    return `<article class="force-card civic-offer" data-key="received-${e(offer.id)}">
      <h3>${e(offer.siteName || 'Recorded region')}: civic ${e(offer.response || 'response')} · ${e(current ? offer.status : 'recorded offer')}</h3>
      <p>Requested: ${termsText(offer.requested)}.</p>
      <p>Institution’s exact offer: ${termsText(offer.terms)}.</p>
      <p>${e(offer.reason || '')}</p>
      ${offer.response !== 'refuse' ? `<p>Accepting commits ${mass(cost)} local biomass: ${mass(terms.terms?.cost)} work fee + ${mass(offer.compensation)} civic compensation. ${quantity(offer.duration)} supplied seconds · ${quantity(terms.terms?.energy)} energy · ${quantity(terms.terms?.attention)} attention. Continuing services: ${quantity(service?.energy)} energy and ${Number.isFinite(service?.biomass) ? formatMassRate(service.biomass) : 'Not received'}. Existing terms stay in force until completion.</p>` : ''}
      ${offer.response !== 'refuse' && (available || recorded) ? button('Accept and fund exact offer', 'dominion-accept', offer.id, acceptReason, '', 'small-button') + reasonText(acceptReason) : ''}
      ${canDecline || recorded ? button('Decline proposal', 'dominion-decline', offer.id, declineReason, '', 'small-button secondary') + reasonText(declineReason) : ''}
      ${recorded ? '<p>The proposal is recorded. Its current availability has not been received.</p>' : ''}
    </article>`;
  }).join('');

  const jobs = rows(v.jobs).map(job => {
    const current = job.information?.current === true;
    const cancelReason = current ? job.cancelReason : unavailable;
    return `<article class="force-card" data-key="received-${e(job.id)}">
      <h3>${e(jobNames[job.kind] || 'Local commitment')} · ${e(job.siteName || 'Recorded region')}</h3>
      <p>${current ? `${quantity(job.progress, 1)} / ${quantity(job.duration)} supplied seconds` : `Current progress not received · ${quantity(job.duration)} supplied seconds committed`} · ${quantity(job.energy)} local energy · ${quantity(job.attention)} attention.</p>
      <p>Funded: ${mass(job.cost)}. Compensation escrow: ${mass(job.compensation)}. Cancellation returns only unused work and unpaid compensation. Existing terms stay in force until completion; processed ground cannot be restored.</p>
      ${job.kind === 'terms' ? `<p>Funded exact terms: ${termsText(job.terms)}.</p>` : ''}
      ${reasonText(current ? job.reason : unavailable)}
      ${button('Cancel unworked commitment', 'dominion-cancel', job.id, cancelReason, '', 'small-button secondary')}
      ${cancelReason !== job.reason && current ? reasonText(cancelReason) : ''}
    </article>`;
  }).join('');

  const regions = rows(v.regions).map(region => {
    const chosen = { service: region.service, extraction: region.extraction, autonomy: region.autonomy, ...draft[region.siteId] };
    const field = (name, title, options) => `<label>${title}<select data-dominion-site="${e(region.siteId)}" data-dominion-field="${name}">${options.map(option => `<option value="${e(option.id)}"${option.id === chosen[name] ? ' selected' : ''}>${e(option.name)}</option>`).join('')}</select></label>`;
    const action = (kind, text) => button(text, `dominion-${kind}`, region.siteId, region.actions?.[kind] ?? 'Current authority has not been received.', `data-site="${e(region.siteId)}"`, 'small-button');
    return `<article class="force-card" data-key="received-terms-${e(region.siteId)}">
      <h3>${e(region.name)}</h3>
      <p>${region.termsAt != null || region.occupation ? `${region.occupation ? 'Current occupied terms' : 'Current agreed terms'}: ${termsText(region)}.` : 'No negotiated terms are recorded. The fields below are a proposal.'}</p>
      <p>Permanent ground consumed: ${mass(region.consumed)}. Service breaches remembered: ${quantity(region.breaches)}. ${region.serviceBreached ? 'Civic extraction is suspended until 60 seconds of restored service.' : ''}</p>
      ${reasonText(region.authorityNote)}
      <div class="order-field" role="group" aria-label="Local terms for ${e(region.name)}">
        ${field('service', 'Service', services)}
        ${field('extraction', 'Extraction', rows(terms.extraction).map(value => ({ id: value, name: `${value}%` })))}
        ${field('autonomy', 'Autonomy', autonomy)}
      </div>
      <div class="force-card-actions">${action('terms', region.occupation ? `Impose occupied terms · ${mass(terms.terms?.cost)}` : 'Propose civic terms · no payment')}${action('appropriate', `Appropriate · ${mass(terms.appropriate?.cost)}`)}${action('reconcile', `Reconcile · ${mass(terms.reconcile?.cost)}`)}${action('consume', `Consume ground · ${mass(terms.consume?.cost)}`)}</div>
      ${[...new Set(Object.values(region.actions || {}).filter(Boolean))].map(reasonText).join('')}
      <details><summary>Costs, authority and consequences</summary>
        <p>New independent civic terms retain at least 85% of production for the institution. Local administration may negotiate a larger player share. Existing signed terms remain exact. Negotiated terms require accepting the institution’s exact offer before payment; imposed terms cost ${costText('terms')}.</p>
        <p>Appropriation: ${costText('appropriate')}. It needs a supplied local garrison, breaks civic consent and actual agreements, and requires explicit confirmation.</p>
        <p>Reconciliation: ${costText('reconcile')}. On completion, ${mass(terms.reconcile?.compensation)} goes to the prior civic owner. Occupied regions must complete reconciliation before negotiating independent authority; restore ordinary access afterward.</p>
        <p>Consumption: ${costText('consume')}. Up to ${mass(terms.consume?.maximum)} of finite ground becomes ${quantity(Number.isFinite(terms.consume?.yield) ? terms.consume.yield * 100 : null)}% biomass; remaining population and industry are destroyed. Explicit confirmation is required. Cancellation never restores processed ground.</p>
      </details>
    </article>`;
  }).join('');

  return `<details class="panel dominion-panel knowledge-dominion-panel" id="government"><summary>Local government and consumption</summary><p>Current local authority, recorded civic offers and your funded commitments. Civic production and private stores are not shared here.</p><div class="force-grid">${offers}${jobs}${regions}</div></details>`;
}
