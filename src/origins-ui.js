import { ORIGINS } from './origins.js';

/** The picker owns no state and dispatches no campaign action. Render it before
 * creating a new life (also inside reset/recovery confirmation), then pass the
 * selected id to createGame. Do not mount this as a midcampaign control. */
export function originPicker(selectedId = 'hollow', helpers = {}, options = {}) {
  const escape = helpers.escape || (value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character])));
  const text = value => escape(String(value ?? ''));
  const selected = ORIGINS.some(origin => origin.id === selectedId) ? selectedId : 'hollow';
  const name = options.name || 'origin', legend = options.legend || 'Where does this life begin?';
  const summaries = {
    hollow: 'A dormant microscopic fragment in Antarctic ice. The most forgiving thaw.',
    marsh: 'A cold coastal film beside native microbial life. A wetter route toward a colony.',
    quarry: 'A dormant fragment among polar mineral grains. Accessible matter remains finite.',
    reservoir: 'An overlooked meltwater sample near a research station. Human attention comes later.',
  };
  return `<fieldset class="origin-picker settings-group" data-key="origin-picker"><legend>${text(legend)}</legend>
    <p>Earth, 2040. Something long frozen is waking. Choose the water around its first cell. A colony comes next; a visible body comes later.</p>
    <div class="origin-grid">${ORIGINS.map(origin => `<article class="origin-card${origin.id === selected ? ' selected' : ''}">
      <label class="origin-choice" for="${text(name)}-${text(origin.id)}">
        <input type="radio" id="${text(name)}-${text(origin.id)}" name="${text(name)}" value="${text(origin.id)}" data-origin="${text(origin.id)}"${origin.id === selected ? ' checked' : ''}/>
        <span class="origin-copy"><span class="origin-subtitle">${text(origin.subtitle)}</span><span class="origin-name">${text(origin.name)}</span><span class="origin-summary">${text(summaries[origin.id])}</span></span>
      </label>
      <details class="origin-mechanics"><summary>Resources & first steps</summary><p>${text(origin.description)}</p><p><strong>Opportunity.</strong> ${text(origin.advantage)}</p><p><strong>Constraint.</strong> ${text(origin.constraint)}</p><p><strong>First growth.</strong> ${text(origin.firstSteps)}</p><p>${text(origin.knowledge)}</p></details>
    </article>`).join('')}</div></fieldset>`;
}

/** Render below a discovery description. Route buttons re-use the engine's
 * research action and pass data-route; there is no separate purchasing path.
 * The parent supplies prerequisiteReason for the unchanged base prerequisites. */
export function discoveryProvenance(definition, helpers = {}, options = {}) {
  const escape = helpers.escape || (value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character])));
  const text = value => escape(String(value ?? ''));
  const number = value => helpers.num ? helpers.num(value, Number.isInteger(value) ? 0 : 1) : String(value);
  const record = definition.provenance;
  if (definition.earned) return `<div class="discovery-provenance"><p class="governance-note">${record ? `${text(record.category)} · ${text(record.routeId.replaceAll('-', ' '))}. Source: ${record.sources.map(source => text(source.label)).join('; ')}.` : 'An already earned pattern. Its older source history is preserved without inventing a new record.'}</p></div>`;
  if (!Array.isArray(definition.routes)) return '';
  return `<div class="discovery-provenance" data-key="sources-${text(definition.id)}"><p class="governance-note">${text(definition.category)} · Choose a source and method. Material is committed once, by the ordinary research project.</p>
    ${definition.routes.map(route => {
      const blocked = options.prerequisiteReason || route.disabledReason || route.reason;
      return `<div class="research-route${route.id === definition.routeId ? ' selected' : ''}" data-key="route-${text(route.id)}"><strong>${text(route.label)}</strong>
        <p>${number(route.cost)} biomass · ${number(route.duration)}s · ${number(route.attention)} attention · ${number(route.energy)} energy</p>
        <p class="governance-note">${route.sources.length ? `Source: ${route.sources.map(source => text(source.label)).join('; ')}.` : 'The necessary source has not been observed or established.'}</p>
        ${route.candidateSites?.length ? `<p class="governance-note">Eligible field sites: ${route.candidateSites.map(site=>options.buttons===false?text(site.name):`<button class="planning-link" data-tab="map" data-inspect-site="${text(site.id)}">${text(site.name)}</button>`).join(', ')}. Each needs a living root you command and local listening tissue.</p>` : ''}
        ${blocked ? `<p class="blocked-reason">${text(blocked)}</p>` : ''}
        ${options.buttons === false ? '' : `<button class="small-button secondary" data-action="research" data-id="${text(definition.id)}" data-route="${text(route.id)}"${blocked ? ` disabled title="${text(blocked)}"` : ''}>${route.id === definition.routeId ? 'Discover this way' : 'Use this route'}</button>`}
      </div>`;
    }).join('')}</div>`;
}
