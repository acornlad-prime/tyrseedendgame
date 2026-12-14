/** PREPARED scenario, not an earned campaign. Never touches storage or a live
 * save. Intended for focused tests and the final native-save browser import. */
import { createGame } from '../../src/engine.js';
import { ORGANS } from '../../src/content.js';
import { createEvolutionBody, evolutionBodyAction, evolutionBodyTick, evolutionBodyWork } from '../../src/evolution-body.js';

export function preparedEvolutionBodyFixture(stage = 'choice') {
  if (!['choice', 'installed', 'withdrawn'].includes(stage)) throw new Error('Choose a prepared embodied scenario stage.');
  const s = createGame('marsh');
  s.evolutionBody ||= createEvolutionBody(s);
  s.event = null; s.paused = true;
  s.discoveries = [...new Set([...s.discoveries, 'rooting', 'defense'])];
  const at = id => s.sites.find(x => x.id === id);
  const install = (id, counts) => {
    const site = at(id); site.owned = site.discovered = true; site.biomass = 3000;
    for (const [organId, count] of Object.entries(counts)) {
      const d = ORGANS.find(d => d.id === organId);
      site.organs[organId] = count;
      site.organCosts[organId] = Array.from({ length: count }, (_, i) => Math.ceil(d.cost * 1.25 ** i));
    }
  };
  install('marsh', { feeder: 2, collector: 4, senses: 2, cortex: 1, shell: 2, conduit: 1 });
  install('hollow', { heart: 1, collector: 1, feeder: 1, senses: 1 });
  s.stats.spent = s.sites.reduce((n, site) => n + Object.values(site.organCosts).flat().reduce((m, value) => m + value, 0), 0);
  s.totalGathered = 6000 + s.stats.spent;
  const api = { attention: () => 10, usedAttention: () => 0 };
  const complete = (action, payload) => {
    const result = evolutionBodyAction(s, action, payload, api); if (!result.ok) throw new Error(result.message);
    const j = evolutionBodyWork(s).at(-1);
    s.elapsed += j.duration;
    evolutionBodyTick(s, { evolutionBodyRates: { [j.id]: { rate: 1, reason: '' } } }, j.duration, api);
  };
  if (stage !== 'choice') complete('life-evolve-body-start', { id: 'estuary-skin', siteId: 'marsh' });
  if (stage === 'withdrawn') complete('life-evolve-body-remove', { id: s.evolutionBody.bodies[0].id, siteId: 'marsh' });
  s.log.push({ id: ++s.serial, time: s.elapsed, text: `PREPARED embodied adaptation scenario: ${stage}. Seeded anatomy, reserves and knowledge; this is not earned campaign evidence.`, tone: 'story' });
  return s;
}
