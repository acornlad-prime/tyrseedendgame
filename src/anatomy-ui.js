const escapeText = value => String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));

/** Display-only; growth and transplantation retain their ordinary engine actions.
 * Pass getView's anatomy model, never infer capacity from rendered organ counts. */
export function anatomyPanel(state, view, helpers = {}) {
  const anatomy = view?.anatomy;
  if (!anatomy || !state?.sites?.find(site => site.id === anatomy.siteId)?.discovered) return '';
  const local = state.sites.find(site => site.id === anatomy.siteId);
  const known = id => (local.organs?.[id] || 0) > 0 || anatomy.reservations.some(job => job.organId === id);
  const packing = (state.discoveries?.includes('mobility') && state.discoveries?.includes('modular_bodies')) || state.mobility?.cargo?.length || state.mobility?.jobs?.some(job => ['pack', 'unpack'].includes(job.kind));
  const conduitKnown = state.discoveries?.includes('rooting') || known('conduit');
  const text = value => (helpers.escape || escapeText)(String(value ?? ''));
  const number = value => helpers.num ? helpers.num(value, Number.isInteger(value) ? 0 : 1) : String(Math.round(value * 10) / 10);
  const meter = (label, resource) => `<div class="stat-line"><span>${text(label)}</span><strong>${number(resource.used)} / ${number(resource.availableCapacity)}</strong></div><p class="governance-note">${number(resource.installed)} installed · ${number(resource.reserved)} reserved · ${number(resource.free)} free${resource.availableCapacity < resource.capacity ? ` · ${number(resource.capacity - resource.availableCapacity)} retiring support` : ''}</p>`;
  return `<section class="panel anatomy-panel" data-key="anatomy-${text(anatomy.siteId)}" aria-label="Local anatomy constraints">
    <div class="eyebrow">A body must fit somewhere</div><h2>Room inside ${text(anatomy.siteName)}</h2>
    <p>${text(anatomy.terrain.description)}. ${number(anatomy.terrain.space)} natural body space and ${number(anatomy.terrain.support)} natural structural support.</p>
    ${!anatomy.controlled ? `<p class="site-authority-note">${text(anatomy.controller)} controls this anatomy. You need their permission to change it.</p>` : ''}
    <div class="stat-list">${meter('Shared body space', anatomy.space)}${meter('Structural load', anatomy.support)}</div>
    ${anatomy.warning ? `<p class="blocked-reason">${text(anatomy.warning)}</p>` : ''}
    <p class="governance-note">New work reserves room as soon as it starts. Extra room from a new support organ becomes available when that organ is finished.</p>
    ${anatomy.supports.length ? `<details><summary>What adds room here</summary><ul>${anatomy.supports.map(support => `<li>${text(support.name)} × ${number(support.count)}: +${number(support.space)} space, +${number(support.support)} support</li>`).join('')}</ul></details>` : conduitKnown ? '<p class="governance-note">Grow a living conduit to add 6 space and 4 structural support.</p>' : ''}
    ${['collector', 'shell', 'nursery', 'mobile_nursery', 'bulwark'].some(known) || packing ? `<details><summary>How this body uses room</summary><ul>
      ${known('collector') ? '<li>A collector crown uses 5 space and produces 5 energy without burning biomass.</li>' : ''}
      ${known('shell') ? '<li>An armored mantle uses 1 space, 3 support and 0.8 energy.</li>' : ''}
      ${known('nursery') ? '<li>A brood nursery uses 5 space and 1.5 energy.</li>' : ''}
      ${known('mobile_nursery') ? '<li>A folded nursery uses 2 space and 3 energy. Packing it is faster than packing a brood nursery.</li>' : ''}
      ${packing && known('shell') ? '<li>Packing an armored mantle takes 75% longer than normal and costs a higher fee.</li>' : ''}
      ${packing && known('bulwark') ? '<li>Packing a bastion takes twice as long as normal and costs a higher fee.</li>' : ''}
      ${packing ? '<li>Packed organs stop working until transplanted. Packing keeps room reserved so cancelling can put the organ back.</li>' : ''}
    </ul></details>` : ''}
    ${anatomy.reservations.length ? `<details><summary>${number(anatomy.reservations.length)} reserved work</summary><ul>${anatomy.reservations.map(job => `<li>${text(job.name)} (${text(job.kind)}): ${number(job.space)} space, ${number(job.load)} support${job.retiringSpace || job.retiringSupport ? '; supporting tissue is retiring' : ''}</li>`).join('')}</ul></details>` : ''}
  </section>`;
}

/** Render beneath an ordinary grow-organ card without adding a second purchase
 * path. Existing controls remain responsible for the full disabled reason. */
export function anatomyOrganNote(organ, helpers = {}) {
  const text = value => (helpers.escape || escapeText)(String(value ?? ''));
  const layout = organ?.anatomy || organ;
  if (!Number.isFinite(layout?.space) || !Number.isFinite(layout?.load)) return '';
  const support = layout.spaceGain || layout.supportGain ? `; adds ${layout.spaceGain} space and ${layout.supportGain} support when installed` : '';
  return `<p class="governance-note anatomy-footprint">${text(layout.space)} body space · ${text(layout.load)} structural support${text(support)}.</p>`;
}
