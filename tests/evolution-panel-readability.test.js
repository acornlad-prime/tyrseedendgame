import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { prepareEvolutionBrowserFixtures, renderEvolutionScenario, evolutionCommand } from '../scripts/helpers/evolution-browser-fixtures.mjs';

const fixtures = prepareEvolutionBrowserFixtures();

test('connected panels use scoped readable typography and standard buttons without mutating state', () => {
  for (const id of ['body', 'expeditions', 'regions', 'residents', 'descendants']) {
    const state = structuredClone(fixtures[id].state), before = structuredClone(state);
    const html = renderEvolutionScenario(id, state);
    assert.match(html, /class="[^"]*evolution-panel/);
    assert.doesNotMatch(html, /class="agreement-benefits"/);
    for (const [tag] of html.matchAll(/<button\b[^>]*>/g)) {
      assert.match(tag, /type="button" class="small-button"/);
      assert.match(tag, /data-action="life-/);
      assert.match(tag, /data-life-payload=/);
    }
    assert.deepEqual(state, before);
  }
  const css = readFileSync(new URL('../src/evolution-panels.css', import.meta.url), 'utf8');
  assert.match(css, /max\(16px, 1rem\).*var\(--sans\)/);
  assert.match(css, /min-height: 44px/);
  assert.match(css, /padding: clamp\(16px/);
});

test('starting body work closes alternative choices with a fresh disclosure identity', () => {
  const { state: original, steps: [start] } = fixtures.body;
  const state = structuredClone(original), before = renderEvolutionScenario('body', state);
  assert.match(before, /<details data-key="evolution-body-choices-marsh-ready" open>/);
  assert.match(before, /<details class="evolution-costs"><summary>Costs and requirements · 92 biomass · 75s<\/summary>/);
  evolutionCommand(state, start.action, start.payload);
  const after = renderEvolutionScenario('body', state);
  assert.match(after, /<details data-key="evolution-body-choices-marsh-working">/);
  assert.doesNotMatch(after, /evolution-body-choices-marsh-working" open/);
  assert.match(after, /data-action="life-evolve-body-cancel"/);
  assert.match(after, /92 biomass paid/);
});

test('household guidance describes remembered years and the required work in plain language', () => {
  const state = structuredClone(fixtures.residents.state);
  for (const { action, payload } of fixtures.residents.steps) evolutionCommand(state, action, payload);
  const html = renderEvolutionScenario('residents', state);
  assert.doesNotMatch(html, /actual local census|simulation seconds|actual honored local undertaking/);
  assert.match(html, /Both generations are adults when you meet them/);
  assert.match(html, /First fulfill a local agreement with their delegates, or complete the civic project that supports their work/);
  assert.match(html, /data-life-payload="[^\"]*handover[^\"]*" disabled/);
});
