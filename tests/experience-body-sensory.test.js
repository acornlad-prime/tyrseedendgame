import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { experienceBodyKey, experienceBodySpecimenModel, experienceBodyView } from '../src/experience-body.js';
import { experienceBodySpecimen, embodiedNodeGraphic } from '../src/experience-body-ui.js';
import { lifeBodyView } from '../src/life-body.js';
import { evolutionBodyAction } from '../src/evolution-body.js';
import { preparedEvolutionBodyFixture } from '../scripts/helpers/evolution-body-fixture.mjs';
import { preparedEvolutionBodyVisualFixtures, evolutionBodyVisualGallery } from '../scripts/helpers/evolution-body-visual-fixture.mjs';

// Prepared view contracts, not earned campaign or simulation acceptance.
const fixtures = preparedEvolutionBodyVisualFixtures({ allModes: true });
const stateFor = (id, mode) => structuredClone(fixtures.find(row => row.id === id && (!mode || row.mode === mode)).state);
const at = (s, id = 'marsh') => s.sites.find(site => site.id === id);
const form = s => experienceBodySpecimenModel(s).embodiment;
const mark = s => experienceBodySpecimen(s).match(/<g class="eb-sensory[\s\S]*?(?=<g class="eb-heart")/)?.[0] || '';

test('each paid installed adaptation and mode has distinct static tissue geometry', () => {
  const geometries = new Set();
  for (const { id, mode, state } of fixtures) {
    const snapshot = structuredClone(state), shape = mark(state), tissue = form(state).adaptations;
    assert.equal(tissue.length, 1); assert.equal(tissue[0].id, id); assert.equal(tissue[0].mode, mode); assert.equal(tissue[0].active, true);
    assert.match(shape, new RegExp(`data-adaptation="${id}"`)); assert.match(shape, new RegExp(`data-mode="${mode}"`));
    geometries.add([...shape.matchAll(/<(?:path|ellipse)\b[^>]*>/g)].map(row => row[0]).join(''));
    assert.deepEqual(state, snapshot);
    assert.doesNotMatch(shape, /<animate|<script|<filter|peerId|biomass|reserves/);
  }
  assert.equal(geometries.size, 6);
  assert.match(mark(stateFor('estuary-skin', 'open')), /eb-watershed-pore/);
  assert.match(mark(stateFor('estuary-skin', 'sealed')), /eb-watershed-seam/);
  assert.match(mark(stateFor('resonant-bone', 'vented')), /eb-pressure-vent/);
});
test('unfinished, retired, lost and separately controlled tissue never appears as living sensory anatomy', () => {
  const unbuilt = preparedEvolutionBodyFixture('choice');
  assert.equal(evolutionBodyAction(unbuilt, 'life-evolve-body-start', { id: 'estuary-skin', siteId: 'marsh' }, { attention: () => 10, usedAttention: () => 0 }).ok, true);
  assert.deepEqual(form(unbuilt).adaptations, []); assert.doesNotMatch(mark(unbuilt), /data-adaptation=/);
  for (const change of [s => s.evolutionBody.bodies[0].status = 'removed', s => s.evolutionBody.bodies[0].status = 'replaced', s => s.evolutionBody.bodies[0].status = 'lost', s => at(s).health = 0, s => at(s).ruined = true, s => at(s).owned = false, s => at(s).owner = 'sibling', s => s.campaign.daughters.push({ id: 'daughter-test', holdings: ['marsh'], status: 'independent' })]) {
    const s = stateFor('estuary-skin'); change(s);
    assert.deepEqual(form(s).adaptations, []); assert.doesNotMatch(mark(s), /data-adaptation=/);
  }
});
test('interrupted installed forms stay dormant and never disclose a hidden bound mind', () => {
  const s = stateFor('nerve-braid'), initial = experienceBodyKey(s);
  at(s, 'hollow').owned = at(s, 'hollow').discovered = false;
  at(s, 'hollow').name = 'PRIVATE REMOTE MIND'; at(s, 'hollow').biomass = 987654321;
  assert.equal(form(s).adaptations[0].active, false); assert.equal(form(s).adaptations[0].state, 'suspended');
  assert.match(mark(s), /is-sensory-dormant/); assert.notEqual(experienceBodyKey(s), initial);
  assert.doesNotMatch(JSON.stringify(form(s)) + experienceBodySpecimen(s), /PRIVATE REMOTE MIND|987654321|peerId/);
  const damaged = stateFor('resonant-bone'); at(damaged).health = .3;
  assert.equal(form(damaged).adaptations[0].state, 'injured'); assert.match(mark(damaged), /is-sensory-dormant/);
  at(damaged).health = 1; at(damaged).organs.senses = 0;
  assert.equal(form(damaged).adaptations[0].state, 'unsensing');
});
test('pending mode work retains the installed shape, and cache changes only for visible sensory state', () => {
  const s = stateFor('estuary-skin'), before = experienceBodyKey(s);
  s.elapsed += 3; at(s).biomass += 100;
  assert.equal(experienceBodyKey(s), before);
  const b = s.evolutionBody.bodies[0];
  assert.equal(evolutionBodyAction(s, 'life-evolve-body-mode', { id: b.id, siteId: 'marsh', mode: 'sealed' }, { attention: () => 10, usedAttention: () => 0 }).ok, true);
  assert.equal(form(s).adaptations[0].mode, 'open'); assert.equal(form(s).adaptations[0].active, false);
  assert.match(mark(s), /eb-watershed-pore/); assert.doesNotMatch(mark(s), /eb-watershed-seam/);
  assert.notEqual(experienceBodyKey(s), before);
  const sealed = stateFor('estuary-skin', 'sealed'); assert.notEqual(experienceBodyKey(sealed), before);
  sealed.evolutionBody.bodies[0].status = 'removed'; assert.equal(form(sealed).adaptations.length, 0);
});
test('all anatomical scales keep adaptation marks at the actual site and never on vessels', () => {
  const s = stateFor('nerve-braid'); s.campaign.act = 5;
  Object.assign(s.fleet.vessels[0].body, { built: true, location: 'marsh', siteId: 'marsh', passengers: 700 });
  for (const scale of ['local', 'planetary', 'stellar']) {
    s.lifeBody.scale = scale;
    const body = experienceBodyView(s, lifeBodyView(s)), node = body.nodes.find(part => scale === 'stellar' ? part.kind === 'earth' : part.kind === 'site' && part.siteId === 'marsh');
    assert.match(embodiedNodeGraphic(node), /data-adaptation-site="marsh"/);
    if (scale === 'stellar') assert.match(embodiedNodeGraphic(node), /data-region="marsh"[\s\S]*data-adaptation="nerve-braid"/);
    for (const vessel of body.nodes.filter(part => part.kind === 'vessel')) { assert.deepEqual(vessel.embodiment.adaptations, []); assert.doesNotMatch(embodiedNodeGraphic(vessel), /data-adaptation=/); }
  }
});
test('prepared gallery restores all six paid stances and preserves pause and reduced-motion support', () => {
  assert.equal(preparedEvolutionBodyVisualFixtures().length, 3);
  const html = evolutionBodyVisualGallery({ assetPath: '../src/' });
  assert.equal((html.match(/data-visual-adaptation=/g) || []).length, 6);
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
  assert.equal(ids.length, new Set(ids).size);
  assert.match(html, /href="\.\.\/src\/experience-body.css"/); assert.match(html, /data-motion="reduce"/);
  assert.doesNotMatch(html, /<script|localStorage/);
  for (const { state } of fixtures) {
    assert.equal(form(state).still, true); assert.match(experienceBodySpecimen(state), /is-still/);
    state.paused = false; assert.equal(form(state).still, false); state.paused = true;
  }
  const css = readFileSync(new URL('../src/experience-body.css', import.meta.url), 'utf8');
  assert.match(css, /prefers-reduced-motion:reduce/); assert.match(css, /html\[data-motion="reduce"\]/);
  assert.doesNotMatch(css, /eb-sensory[^{}]*\{[^}]*animation/);
});
