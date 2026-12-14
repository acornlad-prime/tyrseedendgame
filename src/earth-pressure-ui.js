/** Presentation helpers for source-owned Earth pressure projections. Never quote,
 * probe a command, or consult an unseen place while rendering these controls. */
export const pressureEscape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const pressureRows = value => Array.isArray(value) ? value : [];
export const pressureNumber = value => Number.isFinite(value) ? value.toLocaleString('en-US', {maximumFractionDigits: 1}) : 'Not received';
export const pressureAmount = value => Number.isFinite(value) ? value.toLocaleString('en-US', {maximumFractionDigits: 4}) : 'Not received';
export const pressureTime = value => Number.isFinite(value) ? `${pressureNumber(value / 60)} min` : 'Time not recorded';
export const pressureParagraphs = value => String(value ?? '').split('\n\n').filter(Boolean).map(p => `<p>${pressureEscape(p)}</p>`).join('');
export const pressureLocal = (rows, siteId) => pressureRows(rows).filter(row => row.siteId === siteId);
export const pressureActive = row => !['completed','cancelled','fulfilled','withdrawn','closed','ended','failed'].includes(row.status);
export function pressureCost(row) {
  if (typeof row.costLabel === 'string') return row.costLabel;
  if (!Number.isFinite(row.cost)) return '';
  return `${pressureAmount(row.cost)} ${row.currency || 'kg'}${row.payer ? ` · ${row.payer}` : ''}`;
}
export function pressureReason(row) {
  if (!row || typeof row.action !== 'string' || !row.payload || typeof row.payload !== 'object') return 'The terms for this action are not available.';
  if (row.reason) return String(row.reason);
  if (row.ok === false || row.available === false) return 'This action is unavailable in the current report.';
  if (row.ok !== true && row.available !== true && row.reason !== '') return 'A current permission check is unavailable.';
  if (row.requiresConfirmation && !(typeof row.confirmation === 'string' && row.confirmation.trim())) return 'The consequences of this change are not available for review.';
  return '';
}
export function pressureAction(row) {
  if (!row) return '';
  const e = pressureEscape, reason = pressureReason(row), cost = pressureCost(row);
  const confirmation = typeof row.confirmation === 'string' && row.confirmation.trim() ? row.confirmation : '';
  return `<div class="earth-pressure-action"><button type="button" class="small-button secondary" data-action="${e(row.action)}" data-life-payload="${e(JSON.stringify(row.payload || {}))}"${confirmation ? ` data-pressure-confirm="${e(confirmation)}"` : ''}${reason ? ` disabled aria-disabled="true" title="${e(reason)}"` : ''}>${e(row.label || 'Review this choice')}</button>${cost ? `<p class="earth-pressure-cost">Cost: ${e(cost)}</p>` : ''}${row.partnerCost > 0 ? `<p class="earth-pressure-cost">Partner funding: ${pressureAmount(row.partnerCost)} kg.</p>` : ''}${row.committed > 0 ? `<p class="earth-pressure-cost">Supplies committed: ${pressureAmount(row.committed)} kg.</p>` : ''}${row.upkeep > 0 ? `<p class="earth-pressure-cost">Ongoing cost: ${pressureAmount(row.upkeep)} kg per second.</p>` : ''}${row.duration > 0 ? `<p>Required work: ${pressureTime(row.duration)}.</p>` : ''}${reason ? `<p class="blocked-reason">${e(reason)}</p>` : ''}${confirmation ? `<p class="earth-pressure-consequence">${e(confirmation)}</p>` : ''}</div>`;
}
export function pressureHistory(rows, title = 'Earlier local changes') {
  const list = pressureRows(rows); if (!list.length) return '';
  return `<details class="earth-pressure-history"><summary>${pressureEscape(title)} · ${list.length} recorded</summary><p>Showing the latest ${Math.min(list.length, 12)} dated records.</p>${list.slice(-12).reverse().map(row => `<article><p class="knowledge-dateline">${pressureTime(row.at ?? row.time)}${row.siteName ? ` · ${pressureEscape(row.siteName)}` : ''}</p><p>${pressureEscape(row.text || row.summary || row.outcome || row.label || 'A change was recorded.')}</p>${row.status ? `<p>${pressureEscape(row.status)}</p>` : ''}</article>`).join('')}</details>`;
}
export function pressurePlaceLinks(rows, selectedSite, {tab, section, label = 'Other known places'} = {}) {
  const places = new Map(pressureRows(rows).filter(row => row.siteId && row.siteId !== selectedSite && row.siteName).map(row => [row.siteId, row.siteName]));
  if (!places.size) return '';
  return `<details class="earth-pressure-elsewhere"><summary>${pressureEscape(label)} · ${places.size}</summary><div class="living-earth-place-links">${[...places].map(([id,name]) => `<button type="button" class="small-button secondary" data-tab="${pressureEscape(tab)}" data-section="${pressureEscape(section)}" data-inspect-site="${pressureEscape(id)}">${pressureEscape(name)}</button>`).join('')}</div></details>`;
}
