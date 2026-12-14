import { installedAnatomy } from './living-anatomy-art.js';
import { livingAreaView } from './living-area.js';
import { livingLandscape } from './living-landscape.js';
const escape = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const number = n => Number(n || 0).toLocaleString('en-US', {maximumFractionDigits:3});
const slug = s => [...String(s)].map(c => c.codePointAt(0).toString(16)).join('-');

/** Selected landscape complements the existing body display. No listeners,
 * particle loop, timers, external assets, or extra mutation controls. */
export function livingAreaPanel(state, view = {}, helpers = {}) {
  const m = view.livingArea || livingAreaView(state, view);
  if (!m) return '';
  const e = helpers.escape || escape, id = `living-${slug(m.siteId)}`;
  const fractions = m.fractions ? Object.entries(m.fractions).map(([kind,value])=>`<span class="living-key living-key-${kind}"><i></i>${({native:'Native',alien:'Alien tissue',depleted:'Stripped bare',bare:m.motif==='antarctic'?'Ice / rock':'Naturally bare'})[kind]} <strong>${(value*100).toFixed(1)}%</strong></span>`).join('') : '<span>Ecological area coverage unmeasured</span>';
  return `<section class="panel living-area-panel" data-key="living-area-${e(m.siteId)}" data-paused="${m.paused}" data-motif="${m.motif}" aria-label="Selected area landscape">
    <div class="panel-head"><span class="panel-title">The ground around you</span><span class="living-scene-label">${m.deep?'Deep ocean · no sunlight':m.motif==='offworld'?'Offworld habitat':e(m.biome.replaceAll('-',' '))}</span></div>
    <h2>${e(m.name)}</h2>
    <svg class="living-area-scene" viewBox="0 0 1000 ${installedAnatomy(m).length?540:400}" role="img" aria-labelledby="${id}-title ${id}-desc" data-key="scene-${e(m.siteId)}">
      <title id="${id}-title">${e(m.name)}: local environmental impact</title><desc id="${id}-desc">${e(m.summary)}</desc>
      ${livingLandscape(m,id,e)}
    </svg>
    <div class="living-legend">${fractions}</div>
    <p class="living-anatomy-key">Installed here: ${installedAnatomy(m).map(o=>`${e(o.name)} ×${o.count}`).join(' · ') || 'No installed anatomy'}.${m.openedFan?' Collecting membranes: opened fan.':''}${m.growth?` ${m.growth} growth project(s) are still building, not installed.`:''}</p>
    <p class="governance-note">The cutaway reveals internal and rooted tissue, not tendrils waving above ground. Crowns collect warmth and light; structures in the landscape mark actual installations. Positions, depths and sizes are illustrative, not a placement mechanic. Up to three symbols represent each type; counts are exact.</p>
    <p class="governance-note">Exposure ${number(m.exposure)} / 100 · ${e(m.stance)} stance. Exposure measures notice across your body, not how much of each organ is above ground.${m.stance==='conceal'?' Concealment reduces gathering and lets exposure recede; it does not move organs underground.':''}</p>
    <details class="living-area-details"><summary>Area, resources and control</summary><p class="living-extent">${m.areaKm2!==null?`${number(m.areaKm2)} km² represented catchment · ${number(m.areaKm2*(m.fractions?.alien||0))} km² alien · ${number(m.areaKm2*(m.fractions?.depleted||0))} km² newly depleted. `:''}The scene shows this catchment in a stylized perspective; the percentages above are the measured coverage. Ice and naturally bare ground are counted separately from land you stripped.</p>
    <p>${number(m.destructiveStock)} kg destructively removed · ${number(m.convertedStock)} kg converted · ${number(m.feedstock)} kg food remains.</p>
    <p>${number(m.population)} residents · ${number(m.industry)} functioning industry · ${m.services.filter(j=>j.status==='active').length} active services${m.ruined?' · ruins':''}${m.growth?` · ${m.growth} funded growth`:''}${m.groups.length?` · ${m.groups.length} local creature groups`:''}${m.daughter?` · ${e(m.daughter.name)} has her own mind`:''}.</p>
    <p class="governance-note">${e(m.controller)}. Controlling a place is separate from replacing its living landscape.</p></details>
  </section>`;
}
