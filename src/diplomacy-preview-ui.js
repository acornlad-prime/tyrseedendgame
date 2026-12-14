import {diplomacyAccessPreview} from './diplomacy-preview.js';
import {formatMass} from './physical-scale.js';

/** Supported entry point for received institutions and the player's own rights.
 * It exposes existing native negotiations, never a new grant or legacy policy. */
export function diplomacyAccessPanel(state, view, {escape, actionButton}) {
  const factions = view.campaign?.factions;
  if ((view.campaign?.act || 0) < 3 || !Array.isArray(factions) || !factions.length) return '';
  return `<section class="panel diplomacy-access-panel" id="diplomacy-access" data-key="diplomacy-access" aria-label="Entry and local rights"><h2>Entry and local rights</h2><p>Arrival does not grant permission to root or feed. An Envoy negotiates with the institution that still governs the destination.</p>${factions.map(f => {
    const q = diplomacyAccessPreview(state, f.id, {homeId:view.homeId || view.planning?.homeId, reason:f.treatyReason});
    if (!q) return '';
    return `<article class="diplomacy-access-card" data-key="diplomacy-access-${escape(f.id)}"><h3>${escape(f.name)}</h3><p role="status"><strong>${escape(q.status)}.</strong>${q.treatySiteNames.length ? ` Treaty sites: ${q.treatySiteNames.map(escape).join(', ')}.` : ''}${q.limitedSiteNames.length ? ` Limited service sites: ${q.limitedSiteNames.map(escape).join(', ')}.` : ''}${q.pending ? ' Paid talks are underway; no new permission is complete yet.' : ''}</p>${q.limitedSiteNames.length ? `<p class="governance-note">${escape(q.scope)}</p>` : ''}${q.repeatWarning ? `<p>${escape(q.repeatWarning)}</p>` : ''}<details data-key="diplomacy-terms-${escape(f.id)}"><summary>Review negotiation requirements · ${formatMass(q.costKg)} from ${escape(q.payerName)}</summary><ul><li>${escape(q.roleRequirement)}</li><li>${formatMass(q.costKg)} from ${escape(q.payerName)}${Number.isFinite(q.availableKg) ? ` (${formatMass(q.availableKg)} available)` : ''}.</li><li>${q.duration} supplied seconds, ${q.attention} shared attention and ${q.energy} local construction energy.</li></ul><p>${escape(q.outcome)}</p><p class="governance-note">${escape(q.scope)}</p><p>${escape(q.treatyTerms)}</p><p>${escape(q.risk)}</p>${actionButton('Fund access negotiations · 100 kg', 'treaty', f.id, f.treatyReason)}${f.treatyReason ? `<p class="blocked-reason">${escape(f.treatyReason)}</p>` : ''}</details></article>`;
  }).join('')}</section>`;
}
