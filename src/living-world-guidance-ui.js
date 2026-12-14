import {lazyDetails} from './lazy-details-ui.js';
import {livingWorldGuidance} from './living-world-guidance.js';
const escape = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const labels = {objective:'Current objective',complete:'Recorded arrivals',ready:'Decision available',blocked:'Needs attention',paused:'Work paused',working:'Work underway',waiting:'Waiting for real deliveries'};
const destinations = {predatory:['operations','campaign-command'],transport:['planet','regional-transport'],objective:['planet',''],engagement:['life','life-engagement'],mother:['horizons','mother-negotiation'],arrival:['horizons','stellar-ark'],communities:['life','life-world-communities'],minds:['life','life-world-minds'],ambitions:['life','life-world-ambitions'],ocean:['life','life-world-ocean'],body:['body','living-world-body-plans']};
const link = row => {
 const target = destinations[row.system];
 if (!target) return '';
 // Destinations come from this fixed allowlist, never from names or supplied URLs.
 return `<button type="button" class="small-button secondary" data-tab="${target[0]}" data-section="${target[1]}"${row.regionId?` data-region-id="${escape(row.regionId)}"`:''}${row.siteId?` data-inspect-site="${escape(row.siteId)}"`:''}>Review ${escape(({predatory:'feeding campaign',transport:'evacuation',objective:'Earth',engagement:'undertaking',mother:'negotiations',arrival:'arrival',communities:'community',minds:'life support',ambitions:'her request',ocean:'ocean work',body:'body plan'})[row.system])}</button>`;
};
export function livingWorldGuidancePanel(s, view = {}) {
 const g = view.livingWorldGuidance || livingWorldGuidance(s,view);
 if (!g.visible) return '';
 return `<section class="panel living-world-guidance" data-key="living-world-guidance" aria-label="What needs you now"><h2>What needs you now</h2>${g.pressures.length?`<ol class="living-world-priorities">${g.pressures.slice(0,3).map(row=>`<li data-key="guidance-${escape(row.id)}"><p class="living-world-status">${escape(labels[row.status] || 'Review current work')}</p><h3>${escape(row.title)}</h3><p>${escape(row.detail)}</p>${link(row)}</li>`).join('')}</ol>`:''}${g.changes.length?`<details data-key="living-world-recap"><summary>What changed here · ${g.changes.length}</summary><ul>${g.changes.slice(0,3).map(row=>`<li>${escape(row.text)}</li>`).join('')}</ul></details>`:''}</section>`;
}

/** html must be trusted output from an existing panel renderer, never saved text.
 * Keep urgent/current notices outside the collapsed body; details carries no state. */
export function progressiveLivingWorldSection(s,view,system,html,guidance = null) {
 if (!html || !destinations[system]) return '';
 const g = guidance || view.livingWorldGuidance || livingWorldGuidance(s,view), section = g.sections.find(x=>x.system===system);
 if (!section) return '';
 const notice = section.notice || g.pressures.find(x=>x.system===system && ['blocked','ready'].includes(x.status));
 return `<section class="living-world-section" data-key="living-world-section-${system}"><div data-key="living-world-notice-slot">${notice?`<div class="living-world-notice" role="note"><strong>${escape(notice.title)}</strong><p>${escape(labels[notice.status])}: ${escape(notice.detail)}</p></div>`:''}</div>${lazyDetails(`living-world-details-${system}`,`${escape(section.label)} · ${escape(section.countLabel || `${section.count} current`)}`,()=>typeof html==='function'?html():html,{expanded:typeof html==='function'?view.uiDisclosures:null,className:'life-section'})}</section>`;
}

/** Call after a tab render, before revealPlanningTarget. Fixed targets only.
 * The standard navigation helper handles scrolling and focus afterward. */
export function openLivingWorldSection(root, section) {
 if (!Object.values(destinations).some(([,id])=>id===section)) return false;
 const target = root.getElementById(section);
 if (!target) return false;
 const details = target.tagName==='DETAILS' ? target : target.querySelector('.living-world-section > details, :scope > details');
 if (details) details.open=true;
 return true;
}
