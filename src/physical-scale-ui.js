import { formatMass, physicalScaleView, massText } from './physical-scale.js';
const escapeText = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Call on completed UI markup only. Display text changes; command attributes,
 * numeric form values, URLs, script/style content and saved data never do.
 * Prefer direct formatMass/formatMassRate at numeric interpolation sites, which
 * preserves precision that an earlier Math.floor/toFixed would otherwise lose. */
export function massMarkup(markup) {
  const source = String(markup ?? '');
  const tag = /<!--[^]*?-->|<(?:"[^"]*"|'[^']*'|[^'">])*>/g;
  let output = '', cursor = 0, protectedTag = null;
  for (const match of source.matchAll(tag)) {
    output += protectedTag ? source.slice(cursor, match.index) : massText(source.slice(cursor, match.index));
    output += match[0]; cursor = match.index + match[0].length;
    const element = /^<\s*(\/?)\s*([a-z][\w:-]*)/i.exec(match[0]);
    if (!element) continue;
    const name = element[2].toLowerCase();
    if (element[1] && name === protectedTag) protectedTag = null;
    else if (!element[1] && ['script', 'style', 'textarea', 'code', 'pre'].includes(name)) protectedTag = name;
  }
  output += protectedTag ? source.slice(cursor) : massText(source.slice(cursor));
  return output;
}

/** A compact, meaningful size readout alongside ordinary growth. Food is not
 * body mass, construction does not acquire organ benefits early, and the map's
 * represented land area is never substituted for tissue surface area. */
export function physicalScalePanel(state, view = {}, helpers = {}) {
  // Historical own commitments are known; their current remote material is not.
  // Keep authoritative accounting intact, but never infer live losses through a
  // whole-body total when a committed domain has no current received report.
  const currentDomains=new Set((view.domainUnification?.domains||[]).map(d=>d.domainId));
  const committedDomains=new Set([...(state.domainUnification?.jobs||[]),...(state.domainUnification?.tissues||[])].map(d=>d.domainId));
  if(view.domainUnification&&[...committedDomains].some(id=>!currentDomains.has(id)))return '<section class="panel physical-scale-panel"><h2>Part of your body is out of touch</h2><p>Reconnect to learn what remains there. Until then, a whole-body total would hide the missing report.</p></section>';

  const data = view.physicalScale || physicalScaleView(state);
  const e = value => (helpers.escape || escapeText)(String(value ?? ''));
  const old = !data.historicalBaselineKnown ? ' Older memories retain their recorded balances and paid anatomy; an unrecorded starting body is not invented.' : '';
  return `<section class="panel physical-scale-panel" aria-labelledby="physical-scale-title" data-key="physical-scale">
    <div class="eyebrow">Your physical scale</div><h3 id="physical-scale-title">${e(data.sizeName)}</h3>
    <p class="physical-size-comparison">${e(data.sizeComparison)}</p>
    <div class="stat-list">
      <div class="stat-line"><span>Living tissue</span><strong data-mass="living">${e(formatMass(data.livingMassKg))}</strong></div>
      <div class="stat-line"><span>Stored food and carried reserves</span><strong data-mass="stored">${e(formatMass(data.storedFoodKg))}</strong></div>
      ${data.constructionMassKg > 0 ? `<div class="stat-line"><span>Committed to unfinished growth</span><strong data-mass="construction">${e(formatMass(data.constructionMassKg))}</strong></div>` : ''}
    </div>
    <details class="physical-scale-explanation"><summary>How size is estimated</summary><p>${e(data.sizeCaveat)} Food, research and work fees do not enlarge this size. Paid anatomy stays counted while packed or moving; another mind’s body and stores remain theirs.${e(old)}</p><p>Mass uses the same fixed wet-organic units for feeding, growth, freight and upkeep: pg, ng, µg, mg, g, kg and tonnes. Land area on the atlas describes represented territory, not the area covered by your flesh.</p></details>
  </section>`;
}
