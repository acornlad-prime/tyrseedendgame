/** Read-only, received-view presentation. Prices and permissions are always
 * rechecked by the native command owner after a deliberate preview click. */
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rows = value => Array.isArray(value) ? value : [];
const number = value => Number.isFinite(value) ? value.toLocaleString('en-US', { maximumFractionDigits: 2 }) : 'Not measured';
const live = row => ['building', 'active'].includes(row.status);
const key = row => `${row.family}:${row.id}`;
const families = { regional: 'Regional works', service: 'Environmental service', body: 'Body arrangement', joint: 'Shared civic works', domain: 'Managed tract', charter: 'Protection charter', vessel: 'Provisioned vessel', departure: 'Voluntary departure' };
const axes = { metabolism: 'Efficiency or throughput', resilience: 'Resilience or expansion', coordination: 'Autonomy or coordination', compatibility: 'Human compatibility or alien specialization', mobility: 'Mobility or permanence' };
const benefits = { transportMultiplier: 'capacity in existing freight connections', regenMultiplier: 'recovery within surviving habitat', defenseMultiplier: 'actual local defense', serviceDemandMultiplier: 'energy demanded by existing civic services', organMaintenanceMultiplier: 'awake organ maintenance' };
const metric = (name, value) => `<div><dt>${escape(name)}</dt><dd>${escape(value)}</dd></div>`;
const review = (label, action, payload) => `<button type="button" class="small-button secondary" data-planetary-preview="${escape(action)}" data-planetary-payload="${escape(JSON.stringify(payload))}">${escape(label)}</button>`;
function context(state, view) {
  const p = view?.presentation, v = view?.planetaryDevelopment;
  if (!v?.visible || !p || p.selectedDetail !== 'current' || p.selectedSite?.id !== state.selectedSite) return null;
  const places = rows(p.mapSites).filter(t => t.information?.current === true && t.information?.status === 'direct');
  // selectedDetail is the native current-observation gate, even when the map is
  // deliberately coarser than the selected-place projection.
  if (!places.some(t => t.id === p.selectedSite.id)) places.push(p.selectedSite);
  const current = new Set(places.map(t => t.id));
  const known = source => rows(source?.siteIds).length > 0 && source.siteIds.every(id => current.has(id));
  const sources = rows(v.sources).filter(known);
  const receipts = rows(v.receipts).filter(r => current.has(r.siteId) && live(r));
  const own = p.selectedSite.owned === true && view.distributedBody?.controlled !== false;
  return { v, p, places, current, known, sources, receipts, own, siteId: p.selectedSite.id };
}
const placeName = (c, id) => c.places.find(t => t.id === id)?.name || 'a currently reported place';
function sourceName(c, source) {
  return source.name || `${families[source.family] || 'Existing contribution'} at ${source.siteIds.map(id => placeName(c, id)).join(' and ')}`;
}
function ownerNames(source) {
  if (rows(source.ownerNames).length) return source.ownerNames.join(', ');
  const own = rows(source.ownerIds).includes('player'), others = rows(source.ownerIds).some(id => id !== 'player');
  return own && others ? 'Your body and independent contributors' : own ? 'Your body' : 'Independent contributors';
}
function reasonText(c, value) {
  let text = String(value || '');
  for (const source of c.sources) text = text.replaceAll(key(source), sourceName(c, source));
  // Exact native keys remain in dispatch attributes, never in the main prose.
  return text.replace(/\b(regional|service|body|joint|domain|charter|vessel|departure):[^\s:]+:?/g, 'An existing contribution');
}
function sourceLine(c, source) {
  return `${escape(sourceName(c, source))} · ${escape(ownerNames(source))} · ${number(source.capital)} kg already committed${source.areaKm2 > 0 ? ` · ${number(source.areaKm2)} km² managed` : ''}${source.people > 0 ? ` · ${number(source.people)} voluntary people, ${escape(placeName(c, source.fromId))} to ${escape(placeName(c, source.toId))}` : ''}`;
}
function benefit(stage) {
  if (!stage || !Number.isFinite(stage.amount) || !benefits[stage.effect]) return '';
  const delta = Math.round(Math.abs(stage.amount - 1) * 100);
  return `${delta}% ${stage.amount < 1 ? 'less' : 'more'} ${benefits[stage.effect]}, only where the named contributions still operate.`;
}
function scopeText(c, r) {
  const scope = r.scope;
  if (!scope || c.p.partial || !rows(scope.siteIds).every(id => c.current.has(id))) return 'Only named contributions within reach are shown.';
  return `${scope.siteIds.map(id => placeName(c, id)).join(', ')}: ${number(scope.namedFootprintKm2)} km² of named management footprints and ${number(scope.totalDomainKm2)} km² of separately accounted tracts. These footprints cover only the named places.`;
}
function reached(c, discovery) {
  return discovery?.earned === true || (discovery?.available || rows(discovery?.requirements).some(r => r.id === 'use' && r.met)) && rows(discovery?.evidence).length > 0 && discovery.evidence.every(c.known);
}
function paidWork(c, r, description = '') {
  const currentSources = rows(r.contributors).filter(c.known), incomplete = currentSources.length !== rows(r.contributors).length;
  const reason = incomplete ? 'Some contributing places need a fresh connection before their current condition can be shown.' : reasonText(c, r.operatingReason);
  return `<article class="planetary-paid-work"><h4>${escape(r.name || 'Paid arrangement')} · ${r.status === 'building' ? 'funded work' : reason ? 'support interrupted' : 'maintained'}</h4><p>${number(r.paid)} kg already paid at ${escape(placeName(c, r.siteId))}.${r.nativeProject ? ` ${number(r.nativeProject.progress)} / ${number(r.nativeProject.duration)} seconds of allocated work.` : ''}</p>${description ? `<p>${escape(description)}</p>` : ''}${reason ? `<p class="blocked-reason">${escape(reason)}</p>` : ''}${currentSources.length ? `<ul aria-label="Current named contributors">${currentSources.map(s => `<li>${sourceLine(c, s)}</li>`).join('')}</ul>` : ''}${r.kind === 'planetary-undertaking' ? `<p>${escape(scopeText(c, r))}</p>` : ''}${r.status === 'building' ? '<p>This is already in the work queue. Review cancellation and its refund there.</p>' : ''}</article>`;
}
function preview(c, match) {
  const p = c.v.preview;
  if (!p || !match(p)) return '';
  const q = p.result || {}, payload = p.payload || {}, retire = p.action === 'planetary-development-retire';
  const knownReceipt = c.receipts.find(r => r.id === payload.id);
  const knownQuote = c.current.has(q.siteId || payload.siteId || knownReceipt?.siteId)
    && rows(q.contributors).every(c.known)
    && (!retire || rows(q.affectedIds).length > 0 && q.affectedIds.every(id => c.receipts.some(r => r.id === id && rows(r.contributors).every(c.known))));
  if (!knownQuote) return '<section class="planetary-native-preview" aria-label="Review this development"><p>A current connected report is needed for every affected place before this preview can be shown.</p><button type="button" class="small-button secondary" data-planetary-preview-dismiss="true">Dismiss preview</button></section>';
  const impact = q.impact, validImpact = ['before', 'after'].every(when => ['maintenanceFactor', 'service'].every(k => Number.isFinite(impact?.[when]?.[k]) && impact[when][k] >= 0 && impact[when][k] <= 1));
  const terms = Number.isFinite(q.cost) && q.cost >= 0 && (retire ? Number.isFinite(q.loss) && q.loss >= 0 : Number.isFinite(q.duration) && q.duration > 0);
  const exact = q.action === p.action && JSON.stringify(q.payload) === JSON.stringify(payload);
  const ready = c.own && exact && q.ok === true && q.previewRequired === false && validImpact && terms;
  const reason = reasonText(c, q.reason || q.message) || (!ready ? 'A complete cost and support preview is required before confirmation.' : '');
  const comparison = validImpact ? `<dl class="living-earth-metrics">${[['Maintained anatomy', 'maintenanceFactor'], ['Existing resident services', 'service']].map(([name, k]) => metric(name, `${number(impact.before[k] * 100)}% → ${number(impact.after[k] * 100)}%`)).join('')}</dl>` : '';
  return `<section class="planetary-native-preview" tabindex="-1" aria-label="Review this development"><h4>${retire ? 'Review withdrawal' : 'Review this paid change'}</h4><p>Read-only preview${Number.isFinite(p.time) ? ` at ${number(p.time)} active seconds` : ''}. Confirmation checks the current reserve, permission and support again.</p>${retire ? `<p>Withdrawing removes ${number(rows(q.affectedIds).length)} paid arrangement${rows(q.affectedIds).length === 1 ? '' : 's'} and loses ${number(q.loss)} kg of spent coordination material. No spent material is refunded. Existing assets, people and other owners’ rights remain.</p>` : `<p>The body at ${escape(placeName(c, q.siteId || payload.siteId))} pays <strong>${number(q.cost)} kg</strong>; ${number(q.duration)} seconds of allocated work.${Number.isFinite(q.energy) ? ` Work needs ${number(q.energy)} energy and ${number(q.attention)} attention.` : ''}${Number.isFinite(q.upkeep) ? ` Completed tissue adds ${number(q.upkeep)} maintenance energy.` : ''}</p>`}${rows(q.contributors).length ? `<ul>${q.contributors.map(s => `<li>${sourceLine(c, s)}</li>`).join('')}</ul><p>${escape(scopeText(c, q))}</p>` : ''}${q.commitment ? `<p>${escape(q.commitment)}</p>` : ''}${q.previousId && !retire && p.action === 'planetary-development-adapt' ? '<p>Completion replaces the current choice on this axis. Its spent material is lost without a refund.</p>' : ''}${comparison}${reason ? `<p class="blocked-reason">${escape(reason)}</p>` : ''}${ready ? `<button type="button" class="small-button" data-action="${escape(p.action)}" data-life-payload="${escape(JSON.stringify(payload))}">${retire ? 'Confirm withdrawal' : 'Confirm paid work'}</button>` : '<p>No change has been made.</p>'}<button type="button" class="small-button secondary" data-planetary-preview-dismiss="true">Dismiss preview</button></section>`;
}

export function planetaryDevelopmentPanel(state, view, helpers = {}) {
  const c = context(state, view); if (!c || !c.own) return '';
  const paid = c.receipts.filter(r => r.siteId === c.siteId && r.kind === 'planetary-adaptation');
  const options = rows(c.v.adaptations), discoveries = rows(c.v.discoveries);
  const shown = Object.keys(axes).filter(axis => reached(c, discoveries.find(d => d.axis === axis)) || paid.some(r => options.find(d => d.id === r.targetId)?.axis === axis));
  if (!shown.length) return '';
  return `<section class="panel planetary-development-panel" aria-label="Experienced body adaptations"><h2>What this body has learned</h2><p>Expensive arrangements change actual work and upkeep. Each direction is learned through use; its research remains in Patterns.</p>${shown.map(axis => {
    const discovery = discoveries.find(d => d.axis === axis), installed = paid.filter(r => options.find(d => d.id === r.targetId)?.axis === axis);
    return `<details data-key="planetary-axis-${escape(c.siteId)}-${axis}"><summary>${escape(axes[axis])}${installed.length ? ' · paid commitment' : ''}</summary>${installed.map(r => paidWork(c, r, options.find(d => d.id === r.targetId)?.description)).join('')}${discovery?.earned ? options.filter(d => d.axis === axis).map(d => `<article><h4>${escape(d.name)}</h4><p>${escape(d.description)}</p><p>${number(d.quote?.cost ?? d.cost)} kg from this body; ${number(d.quote?.duration ?? d.duration)} seconds of allocated work. Completed tissue adds ${number(d.upkeep)} maintenance energy.</p>${review(`Preview ${d.name}`, 'planetary-development-adapt', { id: d.id, siteId: c.siteId })}</article>`).join('') : '<p>This experience opens a direction to study. Complete its paid research in Patterns before changing the body.</p><button type="button" class="small-button secondary" data-tab="discoveries">Open Patterns</button>'}${installed.filter(r => r.status === 'active').map(r => `<p>Withdrawal removes this arrangement and returns no spent material.</p>${review('Preview withdrawal', 'planetary-development-retire', { id: r.id })}`).join('')}</details>`;
  }).join('')}${preview(c, p => p.action === 'planetary-development-adapt' && p.payload?.siteId === c.siteId || p.action === 'planetary-development-retire' && paid.some(r => r.id === p.payload?.id))}</section>`;
}
function relevant(id, source) {
  const allowed = { ocean_network: ['domain', 'body', 'service', 'joint', 'vessel'], continental_recovery: ['domain', 'regional', 'body', 'service', 'joint'], tribute_belt: ['domain', 'charter'], mass_departure: ['departure', 'body', 'service', 'regional', 'joint'], planetary_body: ['body', 'joint', 'domain'] }[id] || [];
  if (!allowed.includes(source.family)) return false;
  if (source.family !== 'domain') return true;
  return id === 'ocean_network' ? source.domainId === 'ocean' && source.kind === 'steward' : id === 'continental_recovery' ? source.domainId !== 'ocean' && source.kind === 'steward' : id === 'tribute_belt' ? source.kind === 'tribute' : ['convert', 'steward'].includes(source.kind);
}
export function planetaryUndertakingPanel(state, view, helpers = {}) {
  const c = context(state, view); if (!c) return '';
  const paid = c.receipts.filter(r => r.kind === 'planetary-undertaking');
  const entries = rows(c.v.undertakings).filter(u => paid.some(r => r.targetId.startsWith(`${u.id}:`)) || reached(c, rows(c.v.discoveries).find(d => d.id === u.requires)));
  if (!entries.length) return '';
  return `<section class="panel planetary-undertakings-panel" aria-label="Maintained planetary undertakings"><h2>Work across living places</h2><p>Each undertaking joins existing paid assets and their original owners. A stage brings a useful capability while its continuing commitments hold.</p>${c.p.partial ? '<p class="knowledge-network-notice">Connected reports only. Unreported holdings, global totals and disconnected contributions are not shown.</p>' : ''}${entries.map(u => {
    const stages = paid.filter(r => r.targetId.startsWith(`${u.id}:`)).sort((a, b) => Number(a.targetId.split(':')[1]) - Number(b.targetId.split(':')[1]));
    const latest = stages.at(-1), level = latest ? Number(latest.targetId.split(':')[1]) : 0, next = u.stages?.[level];
    const inherited = rows(latest?.contributors), inheritedKnown = inherited.every(c.known), ids = new Set(inherited.map(key));
    const candidates = c.sources.filter(s => relevant(u.id, s) && (s.available || ids.has(key(s))));
    for (const original of inherited.filter(c.known)) if (!candidates.some(s => key(s) === key(original))) candidates.push({ ...original, available: false, reason: 'The original contribution is no longer confirmed available.' });
    const selected = new Set([...ids]);
    const canReview = c.own && next && latest?.status !== 'building' && inheritedKnown;
    return `<details name="planetary-undertakings" data-key="planetary-undertaking-${escape(u.id)}"><summary>${escape(u.name)} · ${latest ? latest.status === 'building' ? 'funded work' : 'paid commitment' : 'reached direction'}</summary><p>${escape(u.commitment)}</p>${stages.map(r => paidWork(c, r, benefit(u.stages?.[Number(r.targetId.split(':')[1]) - 1]))).join('')}${next ? `<h3>${escape(next.name)}</h3><p>${escape(benefit(next))}</p><p>${number(next.cost)} kg of new coordination tissue; ${number(next.duration)} seconds of allocated work; ${number(next.upkeep)} continuing maintenance energy. Existing contributor capital is not charged again.</p>` : '<p>The authored stages are fully committed at the currently reported locations.</p>'}${canReview ? `<div data-planetary-undertaking="${escape(u.id)}" data-site-id="${escape(c.siteId)}"><p>Fund from your selected body at ${escape(placeName(c, c.siteId))}. It must be one of the actual contributing places.</p><details data-key="planetary-members-${escape(u.id)}"><summary>Choose existing contributors</summary><p>Earlier contributors remain required. Selecting one does not transfer its ownership or give permission to spend its reserves.</p>${candidates.length ? candidates.map(s => `<label class="planetary-contributor" data-key="planetary-contributor-${escape(key(s))}"><input type="checkbox" data-planetary-contributor="${escape(s.family)}" value="${escape(s.id)}"${selected.has(key(s)) ? ' checked disabled' : ''}> ${sourceLine(c, s)}${s.reason ? ` · ${escape(reasonText(c, s.reason))}` : ''}</label>`).join('') : '<p>No currently connected eligible assets are available. Build and maintain the actual regional, civic or bodily works first.</p>'}</details>${review('Preview the named contributions', 'planetary-development-undertake', { id: u.id, siteId: c.siteId })}</div>` : latest?.status === 'building' ? '<p>Finish or cancel the funded stage in the work queue before another commitment.</p>' : !inheritedKnown ? '<p>Reconnect all existing contributions before reviewing a further stage.</p>' : ''}<p>If a contributor withdraws, loses support or changes ownership, the dependent benefit stops until its original obligations are restored. Physical upkeep and protective gathering limits remain until withdrawal.</p>${latest?.status === 'active' && c.own ? `<p>Ending this undertaking withdraws every paid stage. Spent coordination material is not refunded; the existing assets, independent ownership and duties to people remain.</p>${review('Preview ending this undertaking', 'planetary-development-retire', { id: latest.id })}` : ''}</details>`;
  }).join('')}${preview(c, p => p.action === 'planetary-development-undertake' || p.action === 'planetary-development-retire' && paid.some(r => r.id === p.payload?.id))}</section>`;
}

/** Parse only explicit review controls; never invoke an engine or native action. */
export function parsePlanetaryPreview(button) {
  const action = button?.dataset?.planetaryPreview;
  if (!['planetary-development-adapt', 'planetary-development-undertake', 'planetary-development-retire'].includes(action)) return null;
  let payload;
  try { payload = JSON.parse(button.dataset.planetaryPayload || '{}'); } catch { return null; }
  const validId = value => typeof value === 'string' && value.length > 0 && value.length <= 120 && !/[\u0000-\u001f]/.test(value);
  if (!payload || Array.isArray(payload) || typeof payload !== 'object' || !validId(payload.id)) return null;
  if (action === 'planetary-development-retire') return Object.keys(payload).length === 1 ? { action, payload: { id: payload.id } } : null;
  if (!validId(payload.siteId) || Object.keys(payload).sort().join() !== 'id,siteId') return null;
  if (action === 'planetary-development-adapt') return { action, payload: { id: payload.id, siteId: payload.siteId } };
  const container = button.closest?.('[data-planetary-undertaking]');
  if (!container || container.dataset.planetaryUndertaking !== payload.id || container.dataset.siteId !== payload.siteId) return null;
  const contributors = Array.from(container.querySelectorAll('input[data-planetary-contributor]:checked')).map(input => ({ family: input.dataset.planetaryContributor, id: input.value }));
  if (contributors.length > 24 || contributors.some(s => !Object.hasOwn(families, s.family) || !validId(s.id)) || new Set(contributors.map(key)).size !== contributors.length) return null;
  return { action, payload: { id: payload.id, siteId: payload.siteId, contributors } };
}
