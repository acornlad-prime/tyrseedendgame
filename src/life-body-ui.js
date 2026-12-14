/** Pure presentation of actual installed tissue. The engine owns every quote,
 * permission and transition; no rendered count supplies gameplay abilities. */
import { experienceBodyView } from './experience-body.js';
import { embodiedNodeGraphic, embodiedOrganGraphic, experienceBodyDefinitions, firstHeartSeal } from './experience-body-ui.js';
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = value => Number(value || 0).toLocaleString('en-US', { maximumFractionDigits: 1 });
const short = text => text.length > 24 ? `${text.slice(0, 22)}…` : text;
const payload = data => `data-life-payload="${esc(JSON.stringify(data))}"`;
const button = (label, action, data, reason = '', cls = '') => `<button class="small-button secondary ${cls}" data-action="${esc(action)}" ${payload(data)} ${reason ? `disabled title="${esc(reason)}"` : ''}>${esc(label)}</button>`;
const glyph = (kind, radius = 12) => {
  const r = Math.max(8, radius), a = r * .55;
  if (['collector', 'solar'].includes(kind)) return `<path d="M0 ${a}Q${-r} ${-r} ${-a} ${-r}Q0 ${-a} 0 ${-r * 1.2}Q${a} ${-r} ${r} ${-a}L0 ${a}M0 ${a}V${-r}M0 ${a}L${a} ${-a}M0 ${a}L${-a} ${-a}"/>`;
  if (['heart', 'stellar_heart', 'core'].includes(kind)) return `<path d="M0 ${r*.8}C${-r*1.4} 0 ${-r} ${-r} 0 ${-a}C${r} ${-r} ${r*1.4} 0 0 ${r*.8}Z"/><path d="M${-a} 0H-2L1 -4L4 4L6 0H${a}"/>`;
  if (['shell', 'bulwark'].includes(kind)) return `<path d="M0 ${-r}L${r*.85} ${-a}L${a} ${r*.7}L0 ${r}L${-a} ${r*.7}L${-r*.85} ${-a}Z"/><path d="M${-a} ${-a}L0 ${-r*.7}L${a} ${-a}V${a}L0 ${r*.7}L${-a} ${a}Z"/>`;
  if (['nursery', 'mobile_nursery', 'void_nursery', 'body'].includes(kind)) return `<ellipse rx="${r}" ry="${r*.7}"/><ellipse cx="${-a}" rx="${r*.22}" ry="${r*.32}"/><ellipse rx="${r*.22}" ry="${r*.32}"/><ellipse cx="${a}" rx="${r*.22}" ry="${r*.32}"/>`;
  if (['cortex', 'deepcortex', 'senses'].includes(kind)) return `<circle r="${r*.7}"/><path d="M${-r} 0H${r}M0 ${-r}V${r}M${-a} ${-a}L${a} ${a}M${-a} ${a}L${a} ${-a}"/><circle r="${r*.25}"/>`;
  if (['conduit', 'relay', 'carrier_gate', 'worldroot'].includes(kind)) return `<path d="M${-r} ${-a}Q0 ${-a*2} ${r} ${-a}M${-r} ${a}Q0 ${a*2} ${r} ${a}M${-a} ${-a}V${a}M0 ${-a}V${a}M${a} ${-a}V${a}"/>`;
  return `<path d="M0 ${-r}V${r}M0 ${-a}Q${-a} ${-r} ${-r} ${-a}M0 0Q${a} ${-a} ${r} 0M0 ${a}Q${-a} 0 ${-r} ${r}M0 ${r}Q${a} ${a} ${r} ${r}"/>`;
};
function nodeGraphic(node, scale) {
  if (node.situated) return '<circle class="lb-situated-residents" r="18"/>';
  const embodied = embodiedNodeGraphic(node) || embodiedOrganGraphic(node, glyph);
  if (embodied) return embodied;
  const r = node.radius;
  if (node.kind === 'earth') return `<circle class="lb-body-fill" r="${r}"/><ellipse rx="${r*.48}" ry="${r*.94}"/><path d="M${-r} 0H${r}M${-r*.85} ${-r*.45}Q0 ${-r*.2} ${r*.85} ${-r*.45}M${-r*.85} ${r*.45}Q0 ${r*.2} ${r*.85} ${r*.45}"/><g transform="translate(-12,-4) scale(.45)">${glyph('core',18)}</g>${node.scars ? '<path class="lb-scar" d="M12 -29L5 -19L16 -13L7 -4"/>' : ''}`;
  if (node.kind === 'vessel') return `<path class="lb-vessel-fill" d="M${-r*1.4} 0Q0 ${-r*1.3} ${r*1.6} 0Q0 ${r*1.3} ${-r*1.4} 0Z"/><path d="M${-r} 0H${r}M-4 -6L2 0L-4 6"/>${node.passengers ? '<circle cx="-5" cy="0" r="2"/>' : ''}`;
  if (node.kind === 'city') return `<path class="lb-city-fill" d="M${-r} ${r*.6}V0H${-r*.6}V${-r*.7}H-3V${-r*.2}H3V${-r}H${r*.6}V0H${r}V${r*.6}Z"/><path d="M-7 -7V-3M5 -11V-7M-7 3V7M5 0V5"/>`;
  if (node.kind === 'organ') return `<circle class="lb-organ-fill" r="${r}"/>${glyph(node.organId, r*.65)}${node.count > 1 ? `<g transform="translate(${r*.8},${-r*.75})"><circle class="lb-count" r="10"/><text class="lb-count-text" y="3" text-anchor="middle">${node.count}</text></g>` : ''}`;
  const body = `<path class="lb-body-fill" d="M${-r} 0C${-r*.95} ${-r*.85} ${-r*.25} ${-r*1.2} 0 ${-r}C${r*.8} ${-r*1.2} ${r*1.2} ${-r*.35} ${r} 0C${r*1.2} ${r*.8} ${r*.3} ${r*1.1} 0 ${r}C${-r*.8} ${r*1.1} ${-r*1.2} ${r*.35} ${-r} 0Z"/>`;
  const heart = node.heart ? glyph('core', r * .42) : `<circle r="${r*.25}" stroke-dasharray="2 3"/>`;
  const organs = scale === 'local' ? '' : (node.organs || []).slice(0, 6).map((o, i) => { const theta = i * Math.PI / 3; return `<g class="lb-mini-organ" transform="translate(${Math.cos(theta)*r*.85},${Math.sin(theta)*r*.85}) scale(.33)">${glyph(o.id, 12)}</g>`; }).join('');
  const city = node.population ? `<path class="lb-city-marker" d="M${r-4} 0V-9H${r}V-14H${r+5}V-5H${r+9}V0Z"/>` : '';
  const scars = node.scars ? `<path class="lb-scar" d="M${-r*.8} ${-r*.6}l8 5l-6 6l8 5"/>` : '';
  const origin = node.origin ? `<circle class="lb-origin-ring" r="${r+8}" stroke-dasharray="2 5"/>` : '';
  const stronghold = node.layouts?.includes('stronghold') ? `<path class="lb-armor-outline" d="M0 ${-r-5}L${r+6} 0L0 ${r+5}L${-r-6} 0Z"/>` : '';
  return `${origin}${stronghold}${body}${heart}${organs}${city}${scars}`;
}
export function lifeBodyMap(body) {
  const tissue = body.scale === 'local' ? body.links.filter(link => link.kind === 'tissue').map(link => {
    const a = body.nodes.find(node => node.id === link.from), b = body.nodes.find(node => node.id === link.to);
    if (!a || !b) return '';
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 + 14;
    return `<g class="lb-tissue-bridge ${link.active ? '' : 'is-dormant'}" aria-hidden="true"><path class="lb-tissue-sheath" d="M${a.x} ${a.y}Q${mx} ${my} ${b.x} ${b.y}"/><path class="lb-tissue-skin" d="M${a.x} ${a.y}Q${mx} ${my} ${b.x} ${b.y}"/></g>`;
  }).join('') : '';
  const links = body.links.map(link => { const a = body.nodes.find(n => n.id === link.from), b = body.nodes.find(n => n.id === link.to); if (!a || !b) return '';
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 + (link.kind === 'tissue' ? 14 : -15);
    return `<path class="lb-link lb-link-${esc(link.kind)} ${link.active ? 'is-active' : 'is-dormant'}" d="M${a.x} ${a.y}Q${mx} ${my} ${b.x} ${b.y}"><title>${esc(a.name)} ${link.twoWay===false?'→':'↔'} ${esc(b.name)} · ${link.active ? 'functioning connection' : 'unrooted or interrupted connection'}</title></path>`;
  }).join('');
  const nodes = body.nodes.map(node => `<g class="lb-node lb-node-${esc(node.kind)} ${node.owned === false ? 'is-unowned' : ''} ${node.situated ? 'is-situated' : ''} ${body.selectedId === node.id ? 'is-selected' : ''}" data-key="anatomy-node-${esc(node.id)}" transform="translate(${node.x},${node.y})" data-ui="life-body-node" data-action="life-body-inspect" ${payload({id:node.id})} role="button" tabindex="0" aria-label="Inspect ${esc(node.name)}${node.count ? `, ${node.count} installed` : ''}${node.embodiment && ['site','neighbor','earth'].includes(node.kind) ? `; ${esc(node.embodiment.description)}` : ''}" aria-pressed="${body.selectedId === node.id}">
    <title>${esc(node.name)}${node.count ? ` × ${node.count}` : ''}${node.origin ? ' · your birthplace' : ''}${node.scars ? ' · carries remembered scars' : ''}${node.embodiment ? ` · ${esc(node.embodiment.description)}` : ''}</title>
    <circle class="lb-hit-target" r="${Math.max(22,node.radius+8)}"/>${nodeGraphic(node,body.scale)}
    ${node.situated ? '' : `<text class="lb-node-label" x="0" y="${node.radius+(node.embodiment ? 37 : 21)}" text-anchor="middle">${esc(short(node.name))}</text>`}
    ${node.origin ? `<text class="lb-node-caption" y="${node.radius+50}" text-anchor="middle">THE FIRST CHAMBER</text>` : ''}
  </g>`).join('');
  return `<div class="lb-map" data-scale="${esc(body.scale)}">${body.firstHeart ? `<button class="lb-first-heart-memory" data-tab="body" data-inspect-site="${esc(body.firstHeart.siteId)}" aria-label="Inspect the first heart’s original location: ${esc(body.firstHeart.name)}"><svg viewBox="-16 -16 32 34" aria-hidden="true">${firstHeartSeal(12)}</svg><span>FIRST HEART<strong>${esc(body.firstHeart.name)}</strong></span><small>${body.firstHeart.present ? 'Within your body' : 'Its place is remembered'}</small></button>` : ''}<svg viewBox="0 0 700 450" aria-label="${esc(body.scale)} living anatomy, ${body.nodes.length} observed parts" role="group">${experienceBodyDefinitions('lb')}<defs><radialGradient id="lb-body-light"><stop offset="0" stop-color="#314936"/><stop offset="1" stop-color="#17251c"/></radialGradient></defs><ellipse class="lb-ground-halo" cx="350" cy="220" rx="235" ry="180"/>${body.scale==='planetary'?'<path class="lb-map-boundary" d="M220 30V420"/><text class="lb-scale-caption" x="35" y="25">THE FIRST BASIN</text><text class="lb-scale-caption" x="260" y="25">THE LIVING WORLD</text>':''}${tissue}${links}${nodes}</svg><div class="lb-map-key"><span>♡ Living core</span><span>♧ Grown surfaces</span><span>▥ Homes within tissue</span><span class="lb-scar-key">⌁ Remembered scar</span></div></div>`;
}
function selectedPanel(body) {
  const d = body.detail; if (!d) return '';
  return `<aside class="lb-selected" aria-label="Selected anatomy dependencies"><div class="eyebrow">What this part needs</div><h3>${esc(d.name)}</h3><p>${esc(d.description)}</p>
    ${d.controller ? `<p class="lb-controller">${esc(d.controller)}</p>` : ''}
    ${d.kind==='organ'?`<div class="stat-line"><span>Installed · energy use</span><strong>${num(d.count)} · ${num(d.maintenance)} energy/s</strong></div>`:''}
    ${d.kind==='earth'?`<div class="stat-line"><span>Remembered beneath Earth</span><strong>${num(d.organCount)} organs</strong></div>`:''}
    <ul class="lb-dependencies">${d.dependencies.map(n=>`<li class="${n.met?'is-met':'is-blocked'}"><span aria-hidden="true">${n.met?'●':'○'}</span><span>${esc(n.label)}</span>${n.siteId?`<button class="lb-inline-link" data-tab="body" data-inspect-site="${esc(n.siteId)}">Inspect</button>`:''}</li>`).join('')}</ul>
    ${d.arrangements?.length?`<div class="lb-arrangement-list">${d.arrangements.map(a=>`<p>${esc(a.name)}${a.reason?`<small>${esc(a.reason)}</small>`:'<small>Installed and connected</small>'}</p>`).join('')}</div>`:''}
    ${Array.isArray(d.scars)&&d.scars.length?`<p class="lb-scar-note">This place remembers ${d.scars.map(s=>esc(s.kind.replaceAll('-',' '))).join(', ')}. Healing does not erase its history.</p>`:''}
  </aside>`;
}
export function lifeBodyPanel(state, view, helpers = {}) {
  const b = experienceBodyView(state, view?.lifeBody); if (!b) return '';
  const scaleLabels = { local:'Local body', planetary:'Planetary anatomy', stellar:'Stellar body' };
  const tendencies = b.tendencies.map(t=>`<article class="lb-tendency lb-${esc(t.id)}"><div class="eyebrow">${esc(t.name)}</div><strong>${num(t.installedOrgans)} installed organs</strong><p>${esc(t.description)}</p>${t.activeLayouts?`<span class="lb-active-tag">${t.activeLayouts} active specialization${t.activeLayouts===1?'':'s'}</span>`:''}</article>`).join('');
  const options = b.options.map(o=>`<article class="lb-specialization lb-${esc(o.tendency)} ${o.installed?'is-installed':''}" data-key="body-specialization-${esc(o.id)}"><div class="lb-specialization-head"><h3>${esc(o.name)}</h3>${o.installed?'<span class="lb-active-tag">Installed</span>':''}</div><p>${esc(o.description)}</p>
    <ul class="lb-prerequisites">${o.dependencies.map(n=>`<li class="${n.met?'is-met':'is-blocked'}">${esc(n.label)} · ${num(n.installed)}/${n.amount}${!n.met&&n.organId?` <button class="lb-inline-link" data-tab="body" data-plan-key="build:${esc(n.organId)}" data-inspect-site="${esc(b.siteId)}">Plan organ</button>`:''}</li>`).join('')}</ul>
    ${o.installed ? `<p class="${o.activeReason?'blocked-reason':'lb-operating'}">${esc(o.activeReason||'Paid arrangement connected to its installed dependencies.')}</p>${o.renewalNeeded?`<p>${button('Renew the building agreement','life-body-renew',{id:o.rowId},o.renewalReason)}${o.renewalReason?`<small>${esc(o.renewalReason)}</small><button class="lb-inline-link" data-tab="relations" data-inspect-site="${esc(b.siteId)}">Inspect local agreements</button>`:''}</p>`:''}<div class="lb-maneuver"><h4>${esc(o.maneuver.name)}</h4><p>${esc(o.maneuver.description)}</p>${button(`${o.maneuver.cost} biomass · ${o.maneuverRemaining ? `${Math.ceil(o.maneuverRemaining)}s remaining` : 'Begin maneuver'}`,'life-body-maneuver',{id:o.rowId},o.maneuverReason)}${o.maneuverReason?`<small>${esc(o.maneuverReason)}</small>`:''}</div><details class="lb-reshape"><summary>Dismantle this arrangement</summary><p>${o.removeQuote.cost} biomass · ${o.removeQuote.duration}s. Service bypass and resident protection stay funded. Installed organs remain; the old specialization’s paid capital is lost.</p>${button('Begin paid dismantling','life-body-remove',{id:o.id,siteId:b.siteId},o.removeReason)}</details>` : `<div class="lb-price"><strong>${num(o.quote.cost)} biomass</strong><span>${num(o.quote.duration)}s · ${o.quote.energy} local energy · 1 attention</span></div><p class="lb-cost-detail">${o.quote.baseCost} restructuring + ${o.quote.residentCost} resident protection + ${o.quote.dependencyCost} continuing dependencies.</p>${o.replacing?`<p class="lb-replacement">Replaces ${esc(o.replacing)} after completion. Its paid capital is not refunded.</p>`:''}${button(o.replacing?'Replace this arrangement':'Grow this arrangement','life-body-start',{id:o.id,siteId:b.siteId},o.disabledReason)}${o.disabledReason?`<p class="blocked-reason">${esc(o.disabledReason)}</p>`:''}`}
  </article>`).join('');
  return `<section class="panel life-body-panel" data-key="living-anatomy" aria-label="The body you have actually grown"><div class="lb-heading"><div><div class="eyebrow">The shape of a life</div><h2>A body made of places</h2></div><div class="lb-scale-controls" role="group" aria-label="Anatomy scale">${Object.entries(scaleLabels).filter(([id])=>b.availableScales.includes(id)).map(([id,label])=>button(label,'life-body-scale',{id},b.availableScales.includes(id)?'':id==='planetary'?'Reach the wider world to see planetary anatomy.':'Grow an actual vessel or reach stellar space.',b.scale===id?'is-active':'')).join('')}</div></div>
    <p class="lb-intro">This map shows the body you have grown. Select a part to see its food, power and support needs. Your first heart and old scars stay in its memory.</p>
    <div class="lb-atlas">${lifeBodyMap(b)}${selectedPanel(b)}</div>
    <details class="lb-part-index"><summary>Inspect an observed part (${b.nodes.length})</summary><div>${b.nodes.map(n=>button(n.name,'life-body-inspect',{id:n.id},'',b.selectedId===n.id?'is-active':'')).join('')}</div></details>
    <div class="lb-landmarks" aria-label="Places this life remembers">${b.landmarks.map(l=>`<button class="lb-landmark" data-tab="body" data-inspect-site="${esc(l.siteId)}"><span>${esc(l.kind==='origin'?'Where you began':l.kind==='city'?'The first city within you':l.kind==='daughter'?'The first separate voice':'The first carried horizon')}</span><strong>${esc(l.name)}</strong><small>${esc(l.status)}</small></button>`).join('')}</div>
    ${options||b.jobs.length?`<details class="lb-plans"><summary>Shape the anatomy at ${esc(b.siteName||'your selected body')}</summary><p class="lb-intro">Combine organs you already have into a stronger arrangement. The work costs biomass at this location. Each body can have one arrangement of each kind.</p><div class="lb-tendencies">${tendencies}</div>
    ${b.jobs.length?`<div class="lb-jobs" aria-label="Anatomy work in progress">${b.jobs.map(j=>`<article class="project-card" data-key="body-job-${esc(j.id)}"><h3>${esc(j.name)} · ${esc(j.siteName)}</h3><p>${num(j.progress)} / ${num(j.duration)} work-seconds · ${num(j.cost)} paid biomass</p><div class="progress-track"><i style="width:${Math.min(100,j.progress/j.duration*100)}%"></i></div>${j.reason?`<p class="blocked-reason">${esc(j.reason)}</p>`:''}${j.renewalNeeded?button('Renew the building agreement','life-body-renew',{id:j.id},j.renewalReason):''}<p>${j.population?`${num(j.population)} residents retain their homes. `:''}${j.protectedServices.length?`Bypass provisions preserve: ${j.protectedServices.map(esc).join('; ')}.`:''}</p>${button(`Cancel · recover ${num(j.refund)} unspent biomass`,'life-body-cancel',{id:j.id})}</article>`).join('')}</div>`:''}
    <div class="lb-specializations">${options}</div></details>`:''}
  </section>`;
}
