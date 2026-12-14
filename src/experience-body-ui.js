/** Bounded SVG tissue shared by the specimen and all three anatomical scales. */
import { experienceBodySpecimenModel, experienceBodyKey } from './experience-body.js';
export { experienceBodyKey };
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const n = value => Number(value.toFixed(2));
const tiers = (count, max = 7) => count > 0 ? Math.min(max, 2 + Math.ceil(Math.log2(count + 1))) : 0;
const point = (angle, radius) => [n(Math.cos(angle * Math.PI / 180) * radius), n(Math.sin(angle * Math.PI / 180) * radius)];
const has = (f, id) => f.layouts?.some(layout => layout.id === id);
const moving = (f, id) => f.layouts?.some(layout => layout.id === id && layout.maneuver);

export function firstHeartSeal(size = 12) {
  // The asymmetrical three-lobed seal is a memory mark, not a new living heart.
  return `<g class="eb-first-heart" data-memory="first-heart" transform="scale(${n(size / 12)})"><path d="M0 13C-4 5-12 2-11-5C-10-12-3-12 0-6C5-14 13-8 10-1C8 4 3 6 0 13Z"/><path d="M0 8V-5M0 2L-6-3M0-2L5-6"/><circle cx="-7" cy="-8" r="1.5"/></g>`;
}
export function experienceBodyDefinitions(prefix = 'eb') {
  return `<defs><radialGradient id="${prefix}-skin" cx="43%" cy="35%"><stop stop-color="#8a9d6d" stop-opacity=".55"/><stop offset=".55" stop-color="#3c573d" stop-opacity=".9"/><stop offset="1" stop-color="#17291e"/></radialGradient><linearGradient id="${prefix}-leaf" x1="0" y1="1" x2="1" y2="0"><stop stop-color="#445d38"/><stop offset=".6" stop-color="#9aaf6a" stop-opacity=".5"/><stop offset="1" stop-color="#e4daa3" stop-opacity=".8"/></linearGradient><linearGradient id="${prefix}-plate"><stop stop-color="#33453c"/><stop offset=".55" stop-color="#88907a"/><stop offset="1" stop-color="#cfbfa0" stop-opacity=".85"/></linearGradient></defs>`;
}
function collector(f, prefix) {
  const count = tiers(f.collecting); if (!count) return '';
  const fan = has(f, 'sun-fan'), open = moving(f, 'sun-fan'), reach = open ? 175 : fan ? 159 : 143;
  const leaves = Array.from({ length: count }, (_, i) => {
    const angle = -155 + i * 130 / Math.max(1, count - 1), [x, y] = point(angle, reach), [a, b] = point(angle - 20, reach * .75), [c, d] = point(angle + 22, reach * .79);
    return `<path d="M0 9Q${a} ${b} ${x} ${y}Q${c} ${d} 0 9Z"/><path class="eb-vein" d="M0 9Q${n(x * .65)} ${n(y * .4)} ${x} ${y}"/>`;
  }).join('');
  return `<g class="eb-collector-membranes" data-surface="collecting" fill="url(#${prefix}-leaf)">${leaves}</g>`;
}
function roots(f) {
  const count = tiers(f.rooting + f.connected, 8); if (!count) return '';
  const deep = has(f, 'deep-roots');
  return `<g class="eb-roots" data-surface="rooting">${Array.from({ length: count }, (_, i) => {
    const side = i % 2 ? 1 : -1, k = Math.floor(i / 2), x = side * (53 + k * 26), y = 136 + k * 9 + (deep ? 18 : 0);
    return `<path d="M${side * 26} 50C${side * 28} 112 ${x} 98 ${x} ${y}m0-18q${side * 14}-4 ${side * 23} 11m${-side * 23}-7q${-side * 17} 4 ${-side * 21} 16"/>`;
  }).join('')}</g>`;
}
function armor(f, prefix) {
  let count = tiers(f.armored, 8); if (!count) return '';
  if (has(f, 'fortress-ring')) count = Math.max(6, count);
  const closed = moving(f, 'fortress-ring');
  let plates = Array.from({ length: count }, (_, i) => {
    const a = i * 360 / count - 90, [x, y] = point(a, 75);
    return `<path transform="translate(${x},${y}) rotate(${a + 90})" d="M-28-18L0-35L29-18L22 9L0 ${closed ? 25 : 17}L-22 9Z"/><path class="eb-plate-grain" transform="translate(${x},${y}) rotate(${a + 90})" d="M-16-11L0-22L17-11M-13-3L0-13L14-3"/>`;
  }).join('');
  if (has(f, 'reserve-vault') && f.reserveHearts) plates += '<ellipse class="eb-vault" rx="36" ry="47"/>';
  return `<g class="eb-armor" data-surface="armored" fill="url(#${prefix}-plate)">${plates}</g>`;
}
function chambers(f, prefix) {
  const count = tiers(f.brooding, 5); if (!count) return '';
  const fold = has(f, 'folded-caravan'), quick = moving(f, 'brood-foundry');
  return `<g class="eb-brood ${f.mobile ? 'eb-mobile' : ''} ${quick ? 'is-quickening' : ''}" data-surface="${f.mobile ? 'mobile' : 'brooding'}">${Array.from({ length: count }, (_, i) => {
    const x = (i - (count - 1) / 2) * (fold ? 25 : 34), y = 76 + Math.abs(x) * .18;
    return `<g transform="translate(${n(x)},${n(y)})"><path fill="url(#${prefix}-skin)" d="M0-24C-26-14-24 18 0 28C24 18 26-14 0-24Z"/><path class="eb-pod-fold" d="M0-17Q-12 0 0 19Q12 0 0-17Z"/><ellipse class="eb-seed" rx="4" ry="8"/>${f.mobile ? '<path class="eb-mobile-fin" d="M-16-1Q-30 10-28 27L-11 16M16-1Q30 10 28 27L11 16"/>' : ''}</g>`;
  }).join('')}</g>`;
}
function town(population, scale = 1) {
  if (!population) return '';
  const count = Math.min(6, 2 + Math.floor(Math.log10(Math.max(1, population))));
  return `<g class="eb-resident-lights" transform="scale(${scale})">${Array.from({ length: count }, (_, i) => {
    const x = (i - (count - 1) / 2) * 6, h = 8 + (i % 3) * 4;
    return `<path d="M${x - 2} 6V${-h}L${x + 1} ${-h - 3}L${x + 4} ${-h}V6Z"/><path class="eb-window" d="M${x} ${-h + 4}h1m-1 5h1"/>`;
  }).join('')}<path class="eb-walkway" d="M-24 7H24"/></g>`;
}
function inhabitants(f) {
  if (!f.inhabited) return '';
  const sanctuary = has(f, 'living-sanctuary'), size = sanctuary ? 1.22 : 1;
  return `<g class="eb-inhabited" data-surface="inhabited" transform="translate(0,38) scale(${size})"><title>${Math.round(f.housedPopulation).toLocaleString('en-US')} residents within the actual body</title><path class="eb-cavity" d="M-37 15V-3C-37-40 37-40 37-3V15Z"/><path class="eb-cavity-rim" d="M-41 15V-3C-41-45 41-45 41-3V15"/>${town(f.housedPopulation)}</g>`;
}
function scars(f, compact) {
  return (f.scars || []).slice(0, compact ? 4 : 8).map(scar => {
    const [x, y] = point(scar.angle, scar.reach * 100), d = scar.kind === 'lost-branch' ? 'M-13-10L-7-4L-12 1L-4 4L-7 12M-17-5L-11 2M-10 8L-2 13' : scar.kind === 'restructured' ? 'M-10-13Q1-2-3 12M-13-9L-4-12M-10-2L0-5M-8 5L1 3M-7 12L1 9' : 'M-11-13L-3-6L-9 0L1 6L-4 14M-13-5L0-9M-10 5L3 1';
    return `<g class="eb-scar eb-scar-${esc(scar.kind)}" data-scar-id="${esc(scar.id)}" data-scar-site="${esc(scar.siteId)}" transform="translate(${x},${y}) rotate(${scar.angle + 120}) scale(${scar.bend},1)"><title>${esc(scar.name || scar.siteId)} · ${esc(scar.kind.replaceAll('-', ' '))}; remembered after healing</title><path class="eb-scar-bed" d="${d}"/><path d="${d}"/></g>`;
  }).join('');
}
function skin(f, prefix) {
  const wide = f.collecting ? 103 : f.armored ? 83 : f.mobile ? 73 : 88;
  return `<path class="eb-skin" fill="url(#${prefix}-skin)" d="M-4-93C${-wide}-93 ${-wide - 25}-25 ${-wide + 6} 33C-66 78-24 93 0 107C28 85 64 76 ${wide - 4} 34C${wide + 28}-22 ${wide}-84 27-91C17-99 6-97-4-93Z"/><path class="eb-skin-grain" d="M-5-76C-51-52-66-7-49 36M23-75C58-46 69-8 48 34M-61 12Q-26 23-12 62M60 8Q28 23 14 65"/>`;
}
function sensoryTissue(parts = []) {
  // These marks are static and stay within the existing silhouette. Their
  // geometry conveys the paid stance even with motion and color unavailable.
  return parts.map(part => {
    let tissue = '';
    if (part.id === 'estuary-skin') {
      tissue = [-1, 1].map(side => `<g transform="scale(${side},1)"><path class="eb-watershed-vein" d="M44-62Q70-24 52 13M53-39L68-46M57-13L73-15"/>${[-47, -24, 0].map((y, i) => part.mode === 'open' ? `<ellipse class="eb-watershed-pore" cx="${54 + i * 3}" cy="${y}" rx="6" ry="3.5" transform="rotate(-30 ${54 + i * 3} ${y})"/>` : `<path class="eb-watershed-seam" d="M${49 + i * 3} ${y + 2}l10-5m-7-1 4 7"/>`).join('')}</g>`).join('');
    } else if (part.id === 'resonant-bone') {
      tissue = [-1, 1].map(side => `<g transform="scale(${side},1)">${[-50, -21, 8].map(y => part.mode === 'listening' ? `<path class="eb-pressure-ridge" d="M42 ${y + 11}l12-10 13 7m-25-2 12-10 13 7"/>` : `<path class="eb-pressure-ridge" d="M37 ${y + 8}l10-10m14 0 11 7"/><path class="eb-pressure-vent" d="M51 ${y - 3}l4 12m1-14 4 12"/>`).join('')}</g>`).join('');
    } else if (part.id === 'nerve-braid') {
      tissue = part.mode === 'shared' ? '<path class="eb-braid-strand" d="M-14-51C-37-86-69-61-76-27M-6-54C-58-53-56-87-79-58M14-51C37-86 69-61 76-27M6-54C58-53 56-87 79-58"/><path class="eb-braid-end" d="M-81-31L-76-24L-71-31M71-31L76-24L81-31"/>' : '<path class="eb-braid-strand" d="M-14-51C-61-85-45-99-18-75C1-59 1-53 14-51M14-51C61-85 45-99 18-75C-1-59-1-53-14-51"/><path class="eb-braid-end" d="M-24-59L-14-51L-14-62M24-59L14-51L14-62"/>';
    }
    return tissue ? `<g class="eb-sensory eb-sensory-${esc(part.id)}${part.active ? '' : ' is-sensory-dormant'}" data-adaptation="${esc(part.id)}" data-adaptation-site="${esc(part.siteId)}" data-mode="${esc(part.mode)}" data-sensory-state="${esc(part.state)}"><title>${esc(part.name)} · ${esc(part.modeName)}${part.active ? '' : ' · dormant installed tissue'}</title>${tissue}</g>` : '';
  }).join('');
}
function heart(f, present, compact) {
  if (!present) return '<ellipse class="eb-empty-chamber" cx="0" cy="-12" rx="17" ry="26"/>';
  const text = f.core ? 'The primary heart at this location' : 'Installed reserve heart';
  return `<g class="eb-heart" data-surface="heart"><title>${text}</title><ellipse class="eb-heart-halo" cy="-15" rx="31" ry="43"/><path d="M0-49C-24-37-25-13-11 8L0 22C13 10 29-7 20-27C13-37 13-46 0-49Z"/><path class="eb-heart-line" d="M0-39C-10-24 10-15 0-3L2 11"/>${!compact && f.thinking ? '<path class="eb-nerve" d="M0-49L-29-65L-46-43M0-49L29-65L47-43M0-49V-76"/><circle class="eb-nerve-tip" cy="-76" r="3"/>' : ''}</g>`;
}
function origin(f, compact) {
  return f.origin ? `<g transform="translate(-31,-29)">${firstHeartSeal(compact ? 17 : 13)}<title>First heart memory: ${esc(f.originMemory?.name || 'the first chamber')}${f.originMemory?.heartHere ? '' : '; the mark remembers the place, not a surviving heart'}</title></g>` : '';
}
function vessel(node, f, prefix) {
  const inhabited = f.population > 0;
  return `<g class="eb-vessel ${node.moving ? 'is-travelling' : ''}" data-surface="vessel">${node.moving ? '<path class="eb-wake" d="M-155-19H-112M-167 0H-123M-151 19H-112"/>' : ''}<path class="eb-skin" fill="url(#${prefix}-skin)" d="M-113 0C-66-75 66-69 128 0C67 68-69 73-113 0Z"/><path class="eb-vessel-ribs" d="M-69-29Q-40 0-69 29M-35-42Q-6 0-35 42M3-43Q34 0 3 43M43-34Q72 0 43 34"/><path class="eb-mobile-fin" d="M-66-38Q-82-75-120-75L-98-11M-66 38Q-82 75-120 75L-98 11"/>${inhabited ? `<g class="eb-inhabited" data-surface="inhabited"><ellipse class="eb-cavity" rx="33" ry="24"/>${town(f.population, .8)}</g>` : '<path class="eb-vessel-hold" d="M-25-16H25V16H-25Z"/>'}</g>`;
}
export function embodiedNodeGraphic(node, { prefix = 'lb', detail = false } = {}) {
  const f = node.embodiment;
  if (!f || !['site', 'neighbor', 'earth', 'vessel'].includes(node.kind)) return null;
  const compact = !detail, radius = node.radius || 24;
  const layoutClasses = f.layouts.map(layout => `eb-layout-${layout.id}${layout.active ? '' : ' is-layout-dormant'}`).join(' ');
  const world = node.kind === 'earth' ? `<ellipse class="eb-world-orbit" rx="116" ry="104"/><g class="eb-earth-regions">${f.regions.slice(0, 24).map((region, i) => {
    const [x, y] = point(i * 137.5, 25 + Math.sqrt(i + 1) * 11);
    return `<g data-region="${esc(region.id)}" transform="translate(${x},${y})"><title>${esc(region.name)}${region.population ? ` · ${Math.round(region.population).toLocaleString('en-US')} residents` : ''}${region.owned ? '' : ' · outside your ownership'}</title><ellipse class="${region.owned ? 'eb-region-rooted' : 'eb-region-independent'}" rx="7" ry="5"/>${region.population ? '<path class="eb-region-town" d="M-3 3V-3H0V-6H3V3Z"/>' : ''}<g transform="scale(.14)">${sensoryTissue(f.adaptations?.filter(part => part.siteId === region.id))}</g>${region.origin ? firstHeartSeal(9) : ''}${f.scars.some(scar => scar.siteId === region.id) ? `<g transform="scale(.3)">${scars({ scars: f.scars.filter(scar => scar.siteId === region.id) }, true)}</g>` : ''}</g>`;
  }).join('')}</g>` : '';
  const unrooted = ['site', 'neighbor'].includes(node.kind) && node.owned === false && !f.total && !f.core;
  const graphic = unrooted ? `<g class="eb-unrooted-ground"><path d="M-63 22Q-15 6 0 15T63 22"/>${f.population ? town(f.population, 1.5) : '<ellipse cx="0" cy="0" rx="27" ry="15" stroke-dasharray="2 5"/>'}${scars(f, compact)}${origin(f, compact)}</g>` : node.kind === 'vessel' ? vessel(node, f, prefix) : `${roots(f)}${collector(f, prefix)}${skin(f, prefix)}${f.connected ? `<path class="eb-arteries" data-surface="connected" d="M-63-40C-97 20-60 80 0 86C60 80 97 20 63-40${has(f, 'exchange-mesh') ? 'M-70 4Q0-85 70 4M-70 4Q0 71 70 4' : ''}"/>` : ''}${chambers(f, prefix)}${armor(f, prefix)}${node.kind === 'earth' ? '' : sensoryTissue(f.adaptations)}${heart(f, node.heart || node.kind === 'earth' && (f.core || f.reserveHearts), compact)}${world}${node.kind === 'earth' ? '' : `${inhabitants(f)}${scars(f, compact)}${origin(f, compact)}`}`;
  return `<g class="eb-body ${layoutClasses}${f.still ? ' is-still' : ''}${f.alive ? '' : ' is-lost'}${f.health < .65 ? ' is-hurt' : ''}" data-health="${f.health < .35 ? 'critical' : f.health < .65 ? 'wounded' : 'stable'}" data-site="${esc(node.siteId || node.id)}" transform="scale(${n(radius / 100)})"><g class="eb-respire">${graphic}</g></g>`;
}
/** A functional organ is drawn as exposed tissue rather than another chart dot. */
export function embodiedOrganGraphic(node, glyph) {
  if (node.kind !== 'organ') return null;
  const r = node.radius, type = node.organId;
  let membrane = '';
  if (['collector', 'solar'].includes(type)) membrane = `<path class="eb-organ-leaf" d="M0 ${r}C${-r * 2} 0 ${-r * 1.8} ${-r} ${-r * .3} ${-r * .8}L0 ${-r * 1.6}L${r * .3} ${-r * .8}C${r * 1.8} ${-r} ${r * 2} 0 0 ${r}Z"/>`;
  else if (['shell', 'bulwark'].includes(type)) membrane = `<path class="eb-organ-plate" d="M0 ${-r * 1.2}L${r * 1.1} ${-r * .5}L${r * .8} ${r * .6}L0 ${r * 1.2}L${-r * .8} ${r * .6}L${-r * 1.1} ${-r * .5}Z"/>`;
  else if (['nursery', 'mobile_nursery', 'void_nursery'].includes(type)) membrane = `<path class="eb-organ-pod" d="M0 ${-r * 1.2}C${-r * 1.6} ${-r} ${-r * 1.3} ${r} 0 ${r * 1.2}C${r * 1.3} ${r} ${r * 1.6} ${-r} 0 ${-r * 1.2}Z"/>`;
  else membrane = `<ellipse class="eb-organ-tissue" rx="${r * 1.14}" ry="${r}"/>`;
  return `<g data-organ-tissue="${esc(type)}">${membrane}${glyph(type, r * .65)}</g>${node.count > 1 ? `<g transform="translate(${r * .9},${-r * .8})"><circle class="lb-count" r="10"/><text class="lb-count-text" y="3" text-anchor="middle">${node.count}</text></g>` : ''}`;
}
export function experienceBodySpecimen(state, view = {}) {
  const node = experienceBodySpecimenModel(state, view); if (!node) return '';
  const f = node.embodiment, origin = f.originMemory;
  const name = esc(node.name), summary = esc(f.description);
  return `<svg class="lh-organism eb-specimen" viewBox="0 0 760 600" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="eb-specimen-title eb-specimen-desc" preserveAspectRatio="xMidYMid meet"><title id="eb-specimen-title">${name}: ${summary}</title><desc id="eb-specimen-desc">${f.total} actual installed organs. ${Math.round(f.population).toLocaleString('en-US')} local residents. ${f.scars.length} remembered scars.${origin ? ` The first heart began at ${esc(origin.name)}.` : ''}${node.owned === false ? ' This location is outside your ownership.' : ''}</desc>${experienceBodyDefinitions('eb-specimen')}
    <ellipse class="eb-specimen-halo" cx="380" cy="283" rx="270" ry="224"/><path class="eb-specimen-guide" d="M100 282H134M626 282H660M380 53V73M380 496V516"/><g transform="translate(380,271)">${embodiedNodeGraphic(node, { prefix: 'eb-specimen', detail: true })}</g>
    <g class="eb-specimen-caption"><text x="42" y="42">${name}</text><text class="eb-specimen-subtitle" x="42" y="62">${f.health < .65 ? 'WOUNDED TISSUE' : f.alive ? 'A BODY SHAPED BY ITS LIFE' : 'A REMEMBERED PLACE'}</text>${origin ? `<g transform="translate(53,548)">${firstHeartSeal(12)}</g><text x="77" y="545">FIRST HEART · ${esc(origin.name)}</text><text class="eb-specimen-subtitle" x="77" y="563">${f.origin ? 'THE ORIGINAL CHAMBER, STILL MARKED' : 'REMEMBERED AT ITS ORIGINAL LOCATION'}</text>` : ''}${f.scars.length ? `<text class="eb-specimen-scar-caption" x="714" y="545" text-anchor="end">${f.scars.length} ${f.scars.length === 1 ? 'SCAR' : 'SCARS'} REMEMBERED</text>` : ''}</g>
  </svg>`;
}
