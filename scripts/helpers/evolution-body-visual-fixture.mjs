/** Prepared visual coverage only: seeded local anatomy, then real paid work.
 * No storage access and no modification of a live save. */
import { restoreGame } from '../../src/engine.js';
import { EVOLUTION_BODY_PATHS, evolutionBodyAction, evolutionBodyTick, evolutionBodyWork } from '../../src/evolution-body.js';
import { experienceBodySpecimen } from '../../src/experience-body-ui.js';
import { preparedEvolutionBodyFixture } from './evolution-body-fixture.mjs';

const api = { attention: () => 10, usedAttention: () => 0 };
const esc = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function complete(state, action, payload) {
  const result = evolutionBodyAction(state, action, payload, api);
  if (!result.ok) throw new Error(result.message);
  const job = evolutionBodyWork(state).at(-1);
  state.elapsed += job.duration;
  evolutionBodyTick(state, { evolutionBodyRates: { [job.id]: { rate: 1, reason: '' } } }, job.duration, api);
  if (job.status !== 'completed') throw new Error(job.reason || 'Prepared sensory work did not complete.');
}
export function preparedEvolutionBodyVisualFixtures({ allModes = false } = {}) {
  return EVOLUTION_BODY_PATHS.flatMap(path => {
    const state = preparedEvolutionBodyFixture('choice');
    complete(state, 'life-evolve-body-start', { id: path.id, siteId: 'marsh', ...(path.id === 'nerve-braid' ? { peerId: 'hollow' } : {}) });
    const fixture = () => ({ id: path.id, name: path.name, mode: state.evolutionBody.bodies.at(-1).mode,
      state: restoreGame(JSON.parse(JSON.stringify(state))) });
    const rows = [fixture()];
    if (allModes) {
      complete(state, 'life-evolve-body-mode', { id: state.evolutionBody.bodies.at(-1).id, mode: path.modes[1].id, siteId: 'marsh' });
      rows.push(fixture());
    }
    return rows;
  });
}
export function evolutionBodyVisualGallery({ assetPath = './src/' } = {}) {
  const rows = preparedEvolutionBodyVisualFixtures({ allModes: true });
  const specimen = row => {
    let html = experienceBodySpecimen(row.state);
    // Multiple specimens share a page here; keep accessible labels and SVG
    // paint references local to their own card, unlike the single in-game view.
    for (const token of ['title', 'desc', 'skin', 'leaf', 'plate']) html = html.replaceAll(`eb-specimen-${token}`, `visual-${row.id}-${row.mode}-${token}`);
    return html;
  };
  return `<!doctype html><html lang="en" data-motion="reduce"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Prepared paid sensory bodies</title><link rel="stylesheet" href="${esc(assetPath)}experience-body.css"><style>body{margin:0;padding:24px;background:#142019;color:#dbe5cb;font:16px/1.5 Georgia,serif}main{max-width:1100px;margin:auto}h1{font-size:26px}p{max-width:850px}section{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}article{min-width:0;background:#1b2b20;border:1px solid #596b4e;padding:16px}h2{font-size:18px;margin:0}h3{font:13px monospace;color:#c3d5ab}.drawing{height:370px}.eb-specimen{overflow:hidden}@media(max-width:600px){body{padding:12px}section{grid-template-columns:1fr}.drawing{height:300px}}</style><main><h1>Prepared paid sensory bodies</h1><p>Prepared visual scenarios, not earned campaign evidence. Each adaptation and stance completed real paid work on seeded local anatomy, then passed native save restoration. All tissue is paused. No live save is read or changed.</p><section>${rows.map(row => `<article data-visual-adaptation="${esc(row.id)}" data-visual-mode="${esc(row.mode)}"><h2>${esc(row.name)}</h2><h3>${esc(row.mode)}</h3><div class="drawing">${specimen(row)}</div></article>`).join('')}</section></main></html>`;
}
