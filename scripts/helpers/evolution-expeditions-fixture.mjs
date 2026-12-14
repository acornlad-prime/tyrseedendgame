/** Explicitly PREPARED native browser setup, not earned campaign proof.
 * Anatomy/material and prior public progression are staged. The prerequisite
 * research and surveys below use actual paid subsystem actions and receipts. */
import assert from 'node:assert/strict';
import { createGame, act, restoreGame, DISCOVERIES } from '../../src/engine.js';
import { anatomy, site } from '../../tests/helpers/mobility-fixture.js';
import { addGroup } from '../../src/forces.js';
import { newDaughter, createDaughterCompact, createAccessAgreement } from '../../src/governance.js';
import { lifeWorldAction, lifeWorldTick, lifeWorldWork } from '../../src/life-world.js';
import { experienceWorldAction, experienceWorldTick, experienceWorldWork } from '../../src/experience-world.js';
import { createEvolutionExpeditions, restoreEvolutionExpeditions } from '../../src/evolution-expeditions.js';
import { EVOLUTION_EXPEDITIONS } from '../../src/evolution-expeditions-content.js';
const api = { note() {}, route: () => true, projectReason: () => '' };
const must = result => { assert.equal(result.ok, true, result.message); };
function payPrerequisite(s, action, payload) {
  must(action.startsWith('life-world-') ? lifeWorldAction(s, action, payload, api) : experienceWorldAction(s, action, payload, api));
  for (let i = 0; i < 200 && [...lifeWorldWork(s), ...experienceWorldWork(s)].length; i++) {
    s.elapsed++;
    lifeWorldTick(s, { lifeWorldRates: Object.fromEntries(lifeWorldWork(s).map(j => [j.id, { rate: 1 }])) }, 1, api);
    experienceWorldTick(s, { experienceWorldRates: Object.fromEntries(experienceWorldWork(s).map(j => [j.id, { rate: 1 }])) }, 1, api);
  }
  assert.equal([...lifeWorldWork(s), ...experienceWorldWork(s)].length, 0);
}
export function prepareEvolutionExpeditionsFixture({ routeId = 'abandoned_nursery', witness = false, native = true, bodies = 2 } = {}) {
  const d = EVOLUTION_EXPEDITIONS.find(d => d.id === routeId); assert(d, 'Choose an authored expedition');
  const s = createGame(); s.evolutionExpeditions ||= createEvolutionExpeditions();
  s.elapsed = 1000; s.campaign.act = Math.max(3, d.act); s.campaign.path = 'partnership'; s.campaign.city.status = 'aided';
  s.discoveries = DISCOVERIES.filter(x => (x.act || 1) <= s.campaign.act).map(x => x.id);
  s.flags = { encounter: true, echo: true, pactOffered: true }; s.actors.directorate.defeated = true;
  Object.assign(s.identity, { communication: 60, unlockedAt: 60, moment: 'deferred' });
  const equipped = new Set(['hollow', 'marsh', 'quarry', 'ridge', 'city', d.siteId]);
  for (const id of equipped) {
    Object.assign(site(s, id), { owned: true, discovered: true, biomass: 5000 });
    anatomy(s, id, { heart: id === 'hollow' ? 0 : 1, senses: 1, cortex: 3, solar: 2, nursery: 1 });
    const owner = site(s, id).owner; if (owner && s.campaign.factions[owner]) { s.campaign.factions[owner].relation = 60; createAccessAgreement(s, owner); }
  }
  payPrerequisite(s, 'life-world-research', { id: d.knowledge, siteId: 'hollow' });
  if (d.mystery) payPrerequisite(s, 'life-explore-survey', { id: d.mystery, approach: 'observe' });
  addGroup(s, { formId: 'scout', capital: Array.from({ length: bodies }, () => 40), biomass: 25, siteId: d.siteId });
  if (witness) {
    const witnessSite = d.siteId === 'marsh' ? 'hollow' : 'marsh';
    const person = newDaughter(s, 'daughter-expedition-fixture', site(s, witnessSite)); s.campaign.daughters.push(person); createDaughterCompact(s, person);
    anatomy(s, d.siteId, { relay: 1 });
    // The browser scenario's central route must be physically connected. For
    // nursery this is the existing marsh–hollow edge; other witnesses are tests.
  }
  s.selectedSite = d.siteId; s.story.nextAt = s.elapsed + 1500; s.paused = true;
  must(act(s, 'speed', { value: s.speed }));
  const saved = JSON.parse(JSON.stringify(s));
  assert.deepEqual(restoreEvolutionExpeditions(saved.evolutionExpeditions, saved), saved.evolutionExpeditions);
  if (native) assert.deepEqual(restoreGame(structuredClone(saved)), saved, 'Prepared expedition scenario must survive the integrated native schema');
  return saved;
}
