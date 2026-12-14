import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/engine.js';
import { continueInheritanceJourney } from './helpers/inheritance-player.js';

test('an unavailable expedition home stops the earned driver before repeated build attempts', () => {
  // A native save without that home has the same authority precondition as a
  // captured or destroyed nursery. No travel, research or capital is granted.
  const opening = createGame(), before = structuredClone(opening);
  const result = continueInheritanceJourney(opening, { resolution: 'replace', maxSeconds: 60 });
  assert.equal(result.completed, false);
  assert.equal(result.state.elapsed, before.elapsed);
  assert.deepEqual(result.milestones, []);
  assert.match(new Map(result.report.blockers).get('home:cinderbelt'), /lost its funding and nursery home/);
  assert.deepEqual(opening, before, 'the caller retains its original save');
});
