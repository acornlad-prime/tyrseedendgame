import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LIVING_EARTH_LIFE_SCHEMA_VERSION,
  LIVING_EARTH_LIFE_ACTION_SEMANTICS,
  LIVING_EARTH_PATH_FOLLOWONS,
  LIVING_EARTH_ORDINARY_SCENES,
  LIVING_EARTH_RECKONING_SCENES,
  LIVING_EARTH_LIFE_THREADS,
  LIVING_EARTH_LIFE_SCENES,
  LIVING_EARTH_LIFE_CHARACTER_IDS,
} from '../src/living-earth-life-content.js';
import { LIVING_EARTH_CHARACTERS, LIVING_EARTH_STORY_SCENES } from '../src/living-earth-story-content.js';
import { HUNGER_PAIRINGS } from '../src/hunger-sovereignty.js';
import { PATH_JOURNEYS } from '../src/hunger-paths-content.js';
import { EARTH_SITES } from '../src/earth-setting.js';

const scenes = LIVING_EARTH_LIFE_SCENES;
const paths = LIVING_EARTH_PATH_FOLLOWONS;
const ordinary = LIVING_EARTH_ORDINARY_SCENES;
const reckonings = LIVING_EARTH_RECKONING_SCENES;
const words = text => text.trim().split(/\s+/).length;
const frozenData = v => {
  assert.notEqual(typeof v, 'function');
  if (v && typeof v === 'object') {
    assert.ok(Object.isFrozen(v));
    Object.values(v).forEach(frozenData);
  }
};

test('the second wave adds exactly 60 distinct substantial scenes without replacing the first 48', () => {
  assert.equal(LIVING_EARTH_LIFE_SCHEMA_VERSION, 1);
  assert.equal(LIVING_EARTH_STORY_SCENES.length, 48);
  assert.deepEqual([paths.length, ordinary.length, reckonings.length], [32, 20, 8]);
  assert.equal(scenes.length, 60);
  assert.equal(new Set([...scenes, ...LIVING_EARTH_STORY_SCENES].map(s => s.id)).size, 108);
  assert.equal(new Set(scenes.map(s => s.title)).size, 60);
  assert.equal(new Set(scenes.map(s => s.body)).size, 60);
  for (const s of scenes) {
    assert.ok(words(s.body) >= 100 && words(s.body) <= 250, `${s.id}: ${words(s.body)}`);
    assert.ok(s.body.includes('\n\n'));
    assert.ok(s.triggerIntent.length > 40);
    assert.ok(s.revisitCondition.length > 50);
    assert.ok(s.requiredProof.every(p => typeof p === 'string' && p.length > 40));
  }
  // v0.74 keeps the 100–250-word completeness gate for EVERY scene.
  // The catalogue total follows that bound rather than requiring repeated prose.
  assert.ok(scenes.reduce((n, s) => n + words(s.body), 0) >= scenes.length * 100);
});

test('each of the 16 real feeding/governance pairings receives exactly two anchored follow-ons', () => {
  assert.equal(Object.keys(HUNGER_PAIRINGS).length, 16);
  for (const [id, p] of Object.entries(HUNGER_PAIRINGS)) {
    const rows = paths.filter(s => s.pairingId === id);
    assert.deepEqual(rows.map(s => s.order), [1, 2], id);
    for (const s of rows) {
      assert.equal(s.pairingName, p.name);
      assert.equal(s.undertakingSignature, PATH_JOURNEYS[id].signature);
      assert.equal(s.campaignId, `le-path-${id}`);
      assert.equal(s.bindingScope, 'exact-path-record');
      assert.equal(s.sequence, 'bound-pair-sequence');
      assert.equal(s.nativeTrigger.siteId, null);
      assert.deepEqual(s.nativeTrigger.knownSiteIds, []);
      assert.deepEqual(s.nativeTrigger.all, ['path-outcome']);
      assert.equal(s.nativeTrigger.path.pairId, id);
      assert.equal(s.nativeTrigger.path.phase, 'outcome');
      assert.equal(s.nativeTrigger.path.receiptRequired, true);
      assert.equal(s.nativeTrigger.path.priorFulfillmentRequired, true);
      assert.equal(s.nativeTrigger.path.sameJourneyAsPredecessor, s.order > 1);
      assert.match(s.requiredProof.join(' '), /current policy alone is insufficient/);
      assert.match(s.requiredProof.join(' '), /Do not borrow another journey/);
    }
  }
});

test('pairing-mode choices name only actual native modes for their exact pairing', () => {
  let modeChoices = 0;
  for (const s of paths) for (const c of s.choices) if (c.actionSemantic === 'pairing-mode') {
    modeChoices += 1;
    assert.equal(c.nativeBinding.kind, 'pairing-mode');
    assert.ok(HUNGER_PAIRINGS[s.pairingId].choices.some(m => m.id === c.nativeBinding.mode), `${s.id}/${c.id}`);
    assert.match(c.requiredProof.join(' '), /quoted and paid/);
  }
  assert.ok(modeChoices >= 25);
  assert.ok(paths.some(s => s.choices.some(c => c.actionSemantic === 'end-compact')));
  assert.ok(paths.some(s => s.choices.some(c => c.actionSemantic === 'end-quota')));
  assert.ok(paths.some(s => s.choices.some(c => c.actionSemantic === 'negotiate-host-terms')));
});

test('ordinary life is independently situated and includes optional observations with no forced response', () => {
  assert.deepEqual(ordinary.map(s => s.order), Array.from({ length: 20 }, (_, i) => i + 1));
  const observations = ordinary.filter(s => s.presentation.type === 'observation');
  assert.equal(observations.length, 13);
  for (const s of ordinary) {
    assert.equal(s.sequence, 'independent');
    assert.equal(s.siteIds.length, 1);
    assert.ok(EARTH_SITES[s.siteIds[0]]);
    assert.equal(s.nativeTrigger.siteId, s.siteIds[0]);
    assert.deepEqual(s.nativeTrigger.knownSiteIds, s.siteIds);
    assert.equal(s.presentation.readOnly, s.choices.length === 0);
  }
  for (const s of observations) {
    assert.deepEqual(s.choices, []);
    assert.equal(s.presentation.noAutomaticRewards, true);
    assert.match(s.revisitCondition, /same dated observation/);
  }
  const subjects = ordinary.flatMap(s => [s.title, s.body]).join(' ');
  for (const text of ['market', 'Lunch', 'window', 'ceremony', 'family contact', 'glove', 'shutter']) assert.ok(subjects.includes(text), text);
});

test('the eight late scenes share the original bounded aftermath and only three existing debts are payable', () => {
  assert.deepEqual(reckonings.map(s => s.aftermathBinding.kind), ['advance', 'settlement', 'provision', 'service', 'project', 'federation', 'passengers', 'scar']);
  for (const s of reckonings) {
    assert.equal(s.nativeTrigger, null, 'Frozen-clock reckonings must never enter the normal live queue.');
    assert.equal(s.sequence, 'exclusive-existing-budget');
    assert.equal(s.bindingScope, 'exact-captured-aftermath-obligation');
    assert.equal(s.aftermathBinding.budget, 'existing-single-response');
    assert.equal(s.aftermathBinding.requiresExistingVisit, true);
    assert.equal(s.aftermathBinding.requiresUnusedResponse, true);
    assert.equal(s.aftermathBinding.keepEnding, true);
    assert.equal(s.aftermathBinding.advanceClock, false);
    assert.equal(s.presentation.afterEndingOnly, true);
    assert.equal(s.presentation.frozenClock, true);
    assert.equal(s.presentation.sharedAftermathBudget, true);
    assert.match(s.requiredProof.join(' '), /byte-for-byte/);
    assert.match(s.requiredProof.join(' '), /does not run new live communications/);
    const payable = ['advance', 'settlement', 'provision'].includes(s.aftermathBinding.kind);
    assert.equal(s.aftermathBinding.permitsPayment, payable);
    assert.deepEqual(s.choices.map(c => c.actionSemantic), [...(payable ? ['aftermath-pay'] : []), 'aftermath-retain', 'aftermath-leave']);
    assert.match(s.revisitCondition, /never reopen the ending, repeat payment, refill the response allowance or advance/);
  }
});

test('all choices remain declarative contracts with bounded counts and no direct rewards', () => {
  for (const s of scenes) {
    assert.ok(s.choices.length <= 3);
    if (!s.presentation.readOnly) assert.ok(s.choices.length >= 2);
    assert.equal(new Set(s.choices.map(c => c.id)).size, s.choices.length);
    for (const c of s.choices) {
      assert.ok(LIVING_EARTH_LIFE_ACTION_SEMANTICS[c.actionSemantic], `${s.id}/${c.id}`);
      assert.ok(c.label.length > 15);
      assert.ok(c.outcomeIntent.length > 60);
      assert.ok(c.requiredProof.every(p => p.length > 50));
      assert.equal(c.hookStatus, 'requires-native-hook');
      for (const field of ['effects', 'command', 'payload', 'run', 'apply', 'biomass', 'trust', 'spawn', 'ending']) assert.equal(Object.hasOwn(c, field), false, `${s.id}: ${field}`);
    }
  }
});

test('conversion continuities bind exact source receipts and preserve consent distinctions', () => {
  for (const s of paths.filter(s => s.pairingId.startsWith('conversion-'))) {
    assert.ok(s.variants.groundOnly);
    assert.ok(s.variants.voluntaryLiving);
    assert.match(s.variants.groundOnly.requiredProof.join(' '), /no human outcome/);
    assert.match(s.variants.voluntaryLiving.requiredProof.join(' '), /exact bound.*currently supported non-coercive.*affirmative/);
    const allowsForce = ['conversion-unified', 'conversion-dominion'].includes(s.pairingId);
    assert.equal(!!s.variants.coerciveLiving, allowsForce);
    assert.equal(!!s.variants.fatalConsumption, allowsForce);
    if (allowsForce) {
      assert.match(s.variants.coerciveLiving.requiredProof.join(' '), /released original batch is not current captivity/);
      assert.match(s.variants.fatalConsumption.requiredProof.join(' '), /completed fatal feed processing.*actual victims/);
    } else {
      assert.equal(s.choices.some(c => ['force-living-incorporation', 'consume-residents'].includes(c.actionSemantic)), false);
    }
  }
  for (const id of ['le-ordinary-06', 'le-ordinary-18']) {
    const s = ordinary.find(s => s.id === id);
    assert.ok(s.nativeTrigger.all.includes('consumed-loss'));
    assert.match(s.requiredProof.join(' '), /actual|Exact|exact/);
  }
});

test('the established eight adults recur without inherited ages, replacement people or unsupported chronology', () => {
  assert.deepEqual(LIVING_EARTH_LIFE_CHARACTER_IDS, LIVING_EARTH_CHARACTERS.map(c => c.id));
  const ids = new Set(LIVING_EARTH_LIFE_CHARACTER_IDS);
  for (const s of scenes) {
    assert.ok(s.characterIds.every(id => ids.has(id)));
    assert.equal(s.presentation.immutablePriorTestimony, true);
    if (s.presentation.type !== 'bounded-reckoning') assert.equal(s.presentation.fixedYearsElapsed, false);
    assert.match(s.presentation.namedPresence, /dated|attributable/);
  }
  for (const id of ids) assert.ok(scenes.filter(s => s.characterIds.includes(id)).length >= 3, id);
  assert.doesNotMatch(scenes.map(s => s.body).join(' '), /decades later|years later|child is now an adult|new playable heir/i);
});

test('thread collections cover every new scene exactly once and preserve dynamic binding boundaries', () => {
  assert.equal(LIVING_EARTH_LIFE_THREADS.length, 18);
  const listed = LIVING_EARTH_LIFE_THREADS.flatMap(t => t.sceneIds);
  assert.equal(listed.length, 60);
  assert.equal(new Set(listed).size, 60);
  assert.deepEqual(new Set(listed), new Set(scenes.map(s => s.id)));
  for (const t of LIVING_EARTH_LIFE_THREADS) assert.ok(t.geography.length > 50);
  for (const s of paths) assert.ok(s.siteIds.every(id => EARTH_SITES[id]));
  for (const s of reckonings) assert.deepEqual(s.siteIds, [], 'Captured offworld obligations are allowed only through their exact existing records, not invented Earth IDs.');
});

test('the complete second-wave content remains deeply immutable and serializable without executable callbacks', () => {
  for (const value of [LIVING_EARTH_LIFE_ACTION_SEMANTICS, scenes, LIVING_EARTH_LIFE_THREADS, LIVING_EARTH_LIFE_CHARACTER_IDS]) {
    frozenData(value);
    assert.doesNotThrow(() => JSON.parse(JSON.stringify(value)));
  }
});
