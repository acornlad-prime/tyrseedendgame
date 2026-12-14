import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/engine.js';
import { lifeAccountView } from '../src/life-account.js';
import { lifeAccountPanel, lifeAccountChronicleSummary } from '../src/life-account-ui.js';
const view = () => lifeAccountView(createGame('marsh'));
test('Chronicle summary explains people, recovered food, mass losses and surveyed habitat without technical identifiers', () => {
  const v = view(), before = structuredClone(v), html = lifeAccountChronicleSummary(v);
  for (const text of ['People consumed', 'Incorporated residents alive', 'Food recovered from people', 'Expedition bodies lost', 'Alien ground', 'Native habitat lost', 'not a count of lives', 'surveyed']) assert.ok(html.includes(text), text);
  for (const text of ['hungerIncorporation', 'Source:', 'legacy', 'prospective', 'receipts', 'recordingStartedAt']) assert.ok(!html.includes(text), text);
  assert.equal((html.match(/<li>/g) || []).length, 6); assert.deepEqual(v, before);
});
test('technical provenance and coverage live only inside closed evidence details', () => {
  const v = view(), html = lifeAccountPanel({}, v), start = html.indexOf('<details data-key="life-account-evidence">');
  assert.ok(start > 0); assert.doesNotMatch(html.slice(0, start), /Source:|hungerIncorporation|historical counts remain unknown|Prospective outcome recording/);
  assert.match(html.slice(start), /Source:/); assert.match(html.slice(start), /historical counts remain unknown/);
  assert.doesNotMatch(html, /<details[^>]*\sopen(?:\s|>)/);
});
test('unknown summary values stay unknown and all text is escaped', () => {
  const v = view(); const metric = v.groups.flatMap(g => g.metrics).find(m => m.id === 'consumed'); metric.value = null; metric.source = '<script>bad()</script>';
  const html = lifeAccountPanel({}, v); assert.match(lifeAccountChronicleSummary(v), /People consumed[^<]*<\/strong> Unknown/);
  assert.match(html, /&lt;script&gt;/); assert.doesNotMatch(html, /<script>/);
  assert.equal(lifeAccountChronicleSummary(null), ''); assert.equal(lifeAccountPanel({}, null), '');
});
