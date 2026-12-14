import {lazyDetails} from './lazy-details-ui.js';
/** Public engagement reports only: never infer permissions or hidden places from state. */
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rows = value => Array.isArray(value) ? value : [];
const number = value => Number.isFinite(value) ? value.toLocaleString('en-US',{maximumFractionDigits:2}) : 'Not reported';
const text = value => typeof value === 'string' ? value : '';
const paragraph = (value, cls = '') => text(value) ? `<p${cls ? ` class="${cls}"` : ''}>${escape(value)}</p>` : '';
const report = view => view?.engagement?.visible === true ? view.engagement : null;

export function engagementAction(choice) {
  if (!choice || typeof choice.action !== 'string' || !(/^(life-engagement-[a-z-]+|life-frontier-commit|life-frontier-develop)$/.test(choice.action)) || !choice.payload || Array.isArray(choice.payload) || typeof choice.payload !== 'object') return '';
  let reason = typeof choice.reason === 'string' ? choice.reason : 'The current permission check is not available.';
  if (!reason && choice.ok !== true) reason = 'This choice is not available in the current report.';
  if (!reason && (typeof choice.costLabel !== 'string' || typeof choice.consequence !== 'string')) reason = 'Review the current costs and consequences before choosing.';
  if (!reason && choice.requiresConfirmation && !text(choice.confirmation)) reason = 'The consequences requiring confirmation are not available.';
  const confirmation = text(choice.confirmation);
  return `<article class="engagement-choice">${choice.description ? paragraph(choice.description) : ''}${paragraph(choice.costLabel,'engagement-cost')}${paragraph(choice.consequence,'engagement-consequence')}${choice.obligation ? `<p class="engagement-obligation"><strong>Commitment:</strong> ${escape(choice.obligation)}</p>` : ''}${confirmation ? paragraph(confirmation,'engagement-obligation') : ''}<button type="button" class="small-button secondary" data-action="${escape(choice.action)}" data-life-payload="${escape(JSON.stringify(choice.payload))}"${confirmation ? ` data-pressure-confirm="${escape(confirmation)}"` : ''}${reason ? ` disabled aria-disabled="true" title="${escape(reason)}"` : ''}>${escape(choice.label || 'Review this choice')}</button>${paragraph(reason,'blocked-reason')}</article>`;
}
function choices(value) {
  const html = rows(value).map(engagementAction).join('');
  return html ? `<div class="engagement-choices">${html}</div>` : '';
}
function interventions(value) {
  if (!value) return '';
  return `<section class="engagement-interventions"><h4>${escape(value.title || 'Ways to advance this undertaking')}</h4>${paragraph(value.description)}${choices(value.choices)}${paragraph(value.reason,'blocked-reason')}</section>`;
}
function operation(row, index, expanded) {
  const pending = row.awaitingDecision === true;
  const title = `${escape(row.title || 'Ongoing undertaking')}${row.siteName ? ` · ${escape(row.siteName)}` : ''}`;
  const body=()=>{
  const progress = Number.isFinite(row.progress) && Number.isFinite(row.duration) && row.duration > 0 ? `<p>${number(Math.max(0,row.progress))} / ${number(row.duration)} ${escape(row.progressLabel || (['implementation','review','completed'].includes(row.status) ? 'seconds of demonstrated delivery' : 'seconds of work'))}</p><progress aria-label="${escape(row.title || 'Operation')} progress" value="${Math.max(0,Math.min(row.duration,row.progress))}" max="${row.duration}"></progress>` : '';
  return `<div class="engagement-heading"><h3>${title}</h3><span class="engagement-status">${escape(row.stageName || row.status || 'In progress')}</span></div>${paragraph(row.description)}${row.population !== undefined ? `<p>${number(row.population)} people affected</p>` : ''}${progress}${paragraph(row.reason,'blocked-reason')}${pending ? '<p class="engagement-obligation">Your decision is needed. Time will not choose an answer for you.</p>' : ''}${choices(row.choices)}${interventions(row.interventions)}`;

  };
  return index < 2 || pending ? `<article class="engagement-operation${pending ? ' is-waiting' : ''}" data-key="engagement-operation-${escape(row.id)}">${body()}</article>` : lazyDetails(`engagement-operation-${row.id}`,`${title} · ${escape(row.stageName || row.status || 'In progress')}`,body,{expanded,className:'engagement-operation'});
}
function institution(row) {
  const promises = rows(row.promises).map(p => typeof p === 'string' ? `<li>${escape(p)}</li>` : `<li>${escape(p.text)}${p.status ? ` · ${escape(p.status)}` : ''}</li>`).join('');
  const history = rows(row.history).map(p => `<li>${escape(typeof p === 'string' ? p : p.text)}</li>`).join('');
  return `<article class="engagement-institution" data-key="engagement-institution-${escape(row.id)}"><h4>${escape(row.name || 'Local institution')}</h4>${paragraph(row.stance)}${promises ? `<p>What you have promised</p><ul>${promises}</ul>` : ''}${history ? `<details data-key="engagement-memory-${escape(row.id)}"><summary>What they remember</summary><ul>${history}</ul></details>` : ''}</article>`;
}
export function engagementPanel(_state, view) {
  const m = report(view); if (!m) return '';
  const operations = rows(m.operations), policies = rows(m.policies), institutions = rows(m.institutions);
  if (!operations.length && !policies.length && !institutions.length) return '';
  const ordered = [...operations].sort((a,b) => Number(b.awaitingDecision === true)-Number(a.awaitingDecision === true));
  const attention = m.attention && Number.isFinite(m.attention.used) && Number.isFinite(m.attention.capacity) ? `<p class="engagement-cost">${number(m.attention.used)} / ${number(m.attention.capacity)} attention committed</p>` : '';
  return `<section class="panel engagement-panel" data-key="engagement-panel" aria-label="Undertakings and promises"><div class="section-label">While your body grows</div><h2>Undertakings and promises</h2>${paragraph(m.summary)}${attention}<p>Work can continue alongside growth. Time stops when a stage needs your decision.</p>${ordered.map((row,index)=>operation(row,index,view.uiDisclosures)).join('')}${policies.length ? lazyDetails('engagement-policies',`How your networks serve the world · ${policies.length} regional choices`,()=>`<p>Choose what each network prioritizes. Read the benefit and the capacity or upkeep it gives up.</p>${policies.map(p => `<article class="engagement-operation" data-key="engagement-policy-${escape(p.id)}"><h3>${escape(p.title || p.siteName || 'Network priorities')}</h3>${p.siteName && p.title ? paragraph(p.siteName) : ''}${p.currentLabel ? `<p class="engagement-status">Current priority: ${escape(p.currentLabel)}</p>` : ''}${paragraph(p.description)}${choices(p.choices)}</article>`).join('')}`,{expanded:view.uiDisclosures}) : ''}${institutions.length ? lazyDetails('engagement-institutions',`People who remember your choices · ${institutions.length} institutions`,()=>institutions.map(institution).join(''),{expanded:view.uiDisclosures}) : ''}</section>`;
}
export function engagementNotice(_state, view) {
  const m = report(view); if (!m) return '';
  const pending = rows(m.operations).filter(o => o.awaitingDecision === true);
  if (!pending.length) return '';
  return `<section class="engagement-notice" data-key="engagement-notice" aria-label="Undertaking needs a decision"><span><strong>${pending.length === 1 ? 'A decision is waiting' : `${pending.length} decisions are waiting`}.</strong> ${escape(pending[0].title || 'An undertaking needs your answer')}${pending.length > 1 ? ' and other undertakings' : ''}.</span><button type="button" class="small-button secondary" data-tab="life" data-section="life-engagement">Review the terms</button></section>`;
}
