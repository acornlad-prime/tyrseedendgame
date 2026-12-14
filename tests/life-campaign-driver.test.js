import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, act } from '../src/engine.js';
import { resolveSupplementalStory, useSupplementalStoryDriver } from './helpers/story-driver.js';

test('earned acceptance story policy is opt-in, scoped and reversible', () => {
  const s = createGame('marsh');
  let calls = 0;
  const restore = useSupplementalStoryDriver(state => {
    calls++;
    assert.equal(state, s);
    // The test hook exercises an ordinary paid-world command, not direct state edits.
    assert.equal(act(state, 'feed', { siteId: 'marsh' }).ok, true);
    return true;
  });
  const before = s.totalGathered;
  assert.equal(resolveSupplementalStory(s), true);
  assert.equal(calls, 1);
  assert.ok(s.totalGathered > before);
  restore();
  assert.equal(resolveSupplementalStory(s), false);
  assert.equal(calls, 1);
});

test('nested acceptance policies restore the earlier driver', () => {
  const s = createGame();
  const seen = [];
  const outer = useSupplementalStoryDriver(() => { seen.push('outer'); return true; });
  const inner = useSupplementalStoryDriver(() => { seen.push('inner'); return true; });
  resolveSupplementalStory(s); inner(); resolveSupplementalStory(s); outer();
  assert.deepEqual(seen, ['inner', 'outer']);
  assert.equal(resolveSupplementalStory(s), false);
});
