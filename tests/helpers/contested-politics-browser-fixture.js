// Declared native boundary fixture, not an earned campaign or pacing evidence.
// A paid public military order supplies a witnessed threat; no political
// evidence, investigation, mandate or population outcome is forged here.
import assert from 'node:assert/strict';
import { act, getView, restoreGame, ORGANS } from '../../src/engine.js';
import { preparedCoexistenceBase, coexistenceSite, advanceCoexistence } from './coexistence-fixtures.js';
import { paidGroup } from './force-fixtures.js';
import { createContestedPolitics, contestedPoliticsTick, restoreContestedPolitics } from '../../src/contested-politics.js';

export function preparedContestedPolitics() {
  const s = preparedCoexistenceBase(), city = coexistenceSite(s, 'city');
  // Explicitly declared starting host/anatomy. Capital arrays match all organs.
  Object.assign(city, { owned: true, discovered: true, health: 1, biomass: 5000, reserve: 80, administration: 'negotiated' });
  for (const [id, count] of Object.entries({ heart: 1, collector: 6, cortex: 3, senses: 1, conduit: 1, feeder: 1 })) {
    city.organs[id] = count;
    city.organCosts[id] = Array.from({ length: count }, (_, n) => Math.ceil(ORGANS.find(o => o.id === id).cost * 1.25 ** n));
  }
  s.contestedPolitics ||= createContestedPolitics(s);
  const group = paidGroup(s, 'warden', 'quarry', { count: 1, biomass: 40 });
  const operation = act(s, 'operation', { kind: 'secure', sourceId: 'quarry', siteId: 'city', groupIds: [group.id], support: 40 });
  assert(operation.ok, operation.message);
  advanceCoexistence(s, .25);
  // On the pre-integration module branch, run only this new owner explicitly.
  // The integrated engine has already run it; duplicate-tick protection applies.
  contestedPoliticsTick(s, {}, .25, {});
  const witnessed = s.humanAgendas.evidence.find(e => e.siteId === 'city' && e.kind === 'military-threat' && e.source.id === operation.operationId);
  assert(witnessed, 'The native public paid order must create the witness evidence.');
  const withdrawal = act(s, 'operation-withdraw', { id: operation.operationId }); assert(withdrawal.ok, withdrawal.message);
  s.selectedSite = 'city'; s.paused = true;
  const speed = act(s, 'speed', { value: 1 }); assert(speed.ok, speed.message);
  assert(s.contestedPolitics.initiatives.some(i => i.evidenceId === witnessed.id), 'The witnessed order must create a prospective doctrine proposal.');
  const raw = JSON.parse(JSON.stringify(s));
  assert.deepEqual(restoreContestedPolitics(raw.contestedPolitics, raw), raw.contestedPolitics);
  const restored = restoreGame(structuredClone(raw));
  // Full integrated save schema restores this state; the isolated module
  // branch can only verify the pre-existing native save without the new field.
  if (restored.contestedPolitics) assert.deepEqual(restored, raw);
  else { const native = structuredClone(raw); delete native.contestedPolitics; assert.deepEqual(restored, native); }
  const before = structuredClone(raw), v = getView(raw, { includePlanning: false }); assert.deepEqual(raw, before);
  if (v.contestedPolitics) assert(v.contestedPolitics.sites.some(t => t.siteId === 'city' && t.current && t.actions.some(a => a.ok)), 'The observed city must offer a current actionable political choice.');
  return raw;
}
