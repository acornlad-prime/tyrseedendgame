import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LIVING_EARTH_STORY_SCHEMA_VERSION,
  LIVING_EARTH_ACTION_SEMANTICS,
  LIVING_EARTH_CHARACTERS,
  LIVING_EARTH_CAMPAIGNS,
  LIVING_EARTH_STORY_SCENES,
} from '../src/living-earth-story-content.js';
import { EARTH_SITES, earthDistanceKm } from '../src/earth-setting.js';
import { EARTH_OBSERVATIONS } from '../src/earth-observers.js';

const scenes = LIVING_EARTH_STORY_SCENES;
const words = text => text.trim().split(/\s+/).length;
const scene = id => scenes.find(s => s.id === id);
const proofIds = new Set(['contact', 'anatomy', 'inhabited', 'service', 'water', 'carbon', 'remediation', 'regional-work', 'evacuation', 'passage', 'passage-arrival', 'conversion', 'quota', 'incorporation', 'paid-inspection', 'dependence', 'shortage', 'region-cycle', 'habitat', 'service-interruption', 'arrival', 'people-arrival', 'coercive-incorporation', 'remediation-complete', 'resistance']);
const checkData = value => {
  assert.notEqual(typeof value, 'function', 'Exports must be declarative data, not executable actions.');
  if (value && typeof value === 'object') {
    assert.equal(Object.isFrozen(value), true, 'Every exported nested record is immutable.');
    for (const item of Object.values(value)) checkData(item);
  }
};

test('Living Earth authors exactly six ordered campaigns and 48 substantial distinct scenes', () => {
  assert.equal(LIVING_EARTH_STORY_SCHEMA_VERSION, 1);
  assert.equal(LIVING_EARTH_CAMPAIGNS.length, 6);
  assert.equal(scenes.length, 48);
  assert.equal(new Set(scenes.map(s => s.id)).size, 48);
  assert.equal(new Set(scenes.map(s => s.title)).size, 48);
  assert.equal(new Set(scenes.map(s => s.body)).size, 48);
  for (const c of LIVING_EARTH_CAMPAIGNS) {
    const entries = scenes.filter(s => s.campaignId === c.id);
    assert.deepEqual(entries.map(s => s.order), [1, 2, 3, 4, 5, 6, 7, 8]);
    assert.ok(c.geography.length > 80);
    for (const s of entries) {
      assert.ok(words(s.body) >= 100 && words(s.body) <= 250, `${s.id} has ${words(s.body)} words.`);
      assert.ok(s.body.includes('\n\n'), `${s.id} needs readable paragraphs.`);
      assert.ok(s.triggerIntent.length > 40);
      assert.ok(s.revisitCondition.length > 50);
      assert.ok(s.requiredProof.length > 0);
      assert.ok(s.siteIds.every(id => c.siteIds.includes(id)));
    }
  }
  // v0.74 keeps the 100–250-word completeness gate for EVERY scene.
  // The catalogue total follows that bound rather than requiring repeated prose.
  assert.ok(scenes.reduce((n, s) => n + words(s.body), 0) >= scenes.length * 100);
});

test('eight recurring adult profiles preserve the established Rao and Mensah observers', () => {
  assert.equal(LIVING_EARTH_CHARACTERS.length, 8);
  assert.equal(new Set(LIVING_EARTH_CHARACTERS.map(c => c.id)).size, 8);
  for (const c of LIVING_EARTH_CHARACTERS) {
    assert.equal(c.adult, true);
    assert.ok(Number.isInteger(c.age) && c.age >= 18);
    assert.ok(EARTH_SITES[c.primarySiteId]);
    for (const key of ['role', 'continuity', 'voice', 'desire', 'boundary', 'personalDetail', 'arc', 'presenceRule']) assert.ok(c[key]?.length > 20, `${c.id}: ${key}`);
    assert.ok(scenes.filter(s => s.characterIds.includes(c.id)).length >= 4, `${c.id} must recur.`);
  }
  for (const name of ['Dr Anika Rao', 'Ruth Mensah']) {
    assert.ok(LIVING_EARTH_CHARACTERS.some(c => c.name === name));
    assert.ok(EARTH_OBSERVATIONS.some(o => o.author.startsWith(name)), `${name}'s existing observer identity stays in use.`);
  }
  const known = new Set(LIVING_EARTH_CHARACTERS.map(c => c.id));
  for (const s of scenes) assert.ok(s.characterIds.every(id => known.has(id)));
});

test('scene geography uses the current Earth atlas, not legacy fantasy labels or invented adjacency', () => {
  for (const c of LIVING_EARTH_CAMPAIGNS) for (const id of c.siteIds) assert.ok(EARTH_SITES[id], `${c.id}: ${id}`);
  for (const s of scenes) for (const id of s.siteIds) assert.ok(EARTH_SITES[id], `${s.id}: ${id}`);
  const campaign = id => LIVING_EARTH_CAMPAIGNS.find(c => c.id === id);
  assert.ok(campaign('antarctic-first-witness').siteIds.every(id => EARTH_SITES[id].continent === 'Antarctica'));
  assert.ok(campaign('patagonian-bay').siteIds.every(id => EARTH_SITES[id].continent === 'South America'));
  assert.deepEqual(campaign('atlantic-industrial-port').siteIds, ['foundry', 'floodplain']);
  assert.match(campaign('atlantic-industrial-port').geography, /inland/);
  assert.equal(campaign('delta-evacuation').siteIds.includes('granary'), false);
  assert.match(campaign('delta-evacuation').geography, /Indian granary is not downstream/);
  assert.deepEqual(campaign('dryland-corridor').siteIds, ['saltfront', 'caldera', 'desert']);
  assert.equal(new Set(campaign('dryland-corridor').siteIds.map(id => EARTH_SITES[id].continent)).size, 3);
  assert.ok(earthDistanceKm('saltfront', 'caldera') > 1500);
  assert.ok(earthDistanceKm('caldera', 'desert') > 1500);
  assert.match(campaign('dryland-corridor').geography, /no overland adjacency/);
  assert.deepEqual(campaign('pacific-crossing').siteIds, ['archipelago']);
  assert.doesNotMatch(scenes.map(s => s.body).join('\n'), /\bLeth\b|\bOrison\b|\bLowwater\b|\bBellwether\b/);
});

test('every choice is a bounded outcome contract, never a reward or executable command', () => {
  const forbidden = ['effects', 'run', 'apply', 'command', 'payload', 'biomass', 'trust', 'relation', 'spawn'];
  for (const s of scenes) {
    assert.ok(s.choices.length >= 2 && s.choices.length <= 3, s.id);
    assert.equal(new Set(s.choices.map(c => c.id)).size, s.choices.length);
    for (const c of s.choices) {
      assert.ok(c.label.length > 15);
      assert.ok(LIVING_EARTH_ACTION_SEMANTICS[c.actionSemantic], `${s.id}/${c.id}`);
      assert.ok(c.outcomeIntent.length > 60, `${s.id}/${c.id}`);
      assert.ok(c.requiredProof.length > 0);
      assert.ok(c.requiredProof.every(p => typeof p === 'string' && p.length > 30));
      assert.ok(['unbound', 'requires-native-hook'].includes(c.hookStatus));
      for (const key of forbidden) assert.equal(Object.hasOwn(c, key), false, `${s.id}/${c.id} cannot execute ${key}.`);
      assert.doesNotMatch(c.outcomeIntent, /gain \d+ trust|free biomass|instantly restore|automatically forgive/i);
    }
  }
});

test('first contact offers an observation boundary, specific disclosure, and honest deferral', () => {
  const first = scene('le-antarctic-01');
  assert.deepEqual(first.choices.map(c => c.actionSemantic), ['accept-bounded-observation', 'disclose-capability', 'refuse-contact']);
  assert.deepEqual(first.choices[0].nativeBinding, { kind: 'bounded-observation' });
  assert.match(first.choices[2].outcomeIntent, /deferred.*unresolved/);
  assert.match(LIVING_EARTH_ACTION_SEMANTICS['refuse-contact'].proof, /cannot count as a resolved chapter/);
});

test('every scene has explicit machine proof and all multisite references are known-site gates', () => {
  for (const s of scenes) {
    const trigger = s.nativeTrigger;
    assert.ok(trigger, s.id);
    assert.ok(Number.isInteger(trigger.minAct) && trigger.minAct >= 1 && trigger.minAct <= 4);
    assert.ok(s.siteIds.includes(trigger.siteId));
    assert.deepEqual(trigger.knownSiteIds, s.siteIds);
    assert.ok(trigger.all.length > 0);
    for (const id of [...trigger.all, ...trigger.any]) assert.ok(proofIds.has(id), `${s.id}: ${id}`);
    assert.equal(s.presentation.noAutomaticRewards, true);
    assert.equal(s.presentation.immutablePriorTestimony, true);
    assert.match(s.presentation.namedPresence, /individual continuity/);
  }
  assert.equal(scene('le-antarctic-02').nativeTrigger.siteId, 'city', 'Water installation binds the inhabited station body, not the uninhabited basin.');
  assert.ok(scene('le-antarctic-06').nativeTrigger.all.includes('service-interruption'));
  assert.ok(scene('le-atlantic-04').nativeTrigger.all.includes('remediation-complete'));
  assert.ok(scene('le-delta-04').nativeTrigger.all.includes('people-arrival'));
  assert.ok(scene('le-delta-06').nativeTrigger.all.includes('coercive-incorporation'));
  assert.ok(scene('le-pacific-07').nativeTrigger.all.includes('resistance'));
  assert.ok(scene('le-patagonia-01').nativeTrigger.all.includes('passage-arrival'));
  for(const proof of ['passage-arrival','people-arrival','inhabited'])assert.ok(scene('le-pacific-01').nativeTrigger.all.includes(proof));
  assert.match(scene('le-pacific-01').body,/register describes this landing only/);
  assert.doesNotMatch(scene('le-pacific-01').body,/next ferry is already|before its lights appear/);
});

test('living, coerced and fatal continuities use distinct evidence and region-specific witness prose', () => {
  const uniqueText = new Set();
  for (const c of LIVING_EARTH_CAMPAIGNS) {
    assert.deepEqual(Object.keys(c.variants), ['voluntaryLiving', 'coerciveLiving', 'fatalConsumption']);
    for (const [kind, v] of Object.entries(c.variants)) {
      assert.ok(words(v.text) >= 35, `${c.id}: ${kind}`);
      assert.ok(v.requiredProof.every(p => p.length > 60));
      uniqueText.add(v.text);
    }
    assert.match(c.variants.voluntaryLiving.requiredProof.join(' '), /supported.*non-coercive.*affirmative/);
    assert.match(c.variants.coerciveLiving.requiredProof.join(' '), /surviving.*unresolved forced custody/);
    assert.match(c.variants.fatalConsumption.requiredProof.join(' '), /Completed fatal processing/);
    assert.match(c.variants.fatalConsumption.requiredProof.join(' '), /ecological damage, policy choice and departure are insufficient/);
  }
  assert.equal(uniqueText.size, 18, 'No fate boilerplate is reused across the six regions.');
  for (const s of scenes) assert.deepEqual(s.variants, LIVING_EARTH_CAMPAIGNS.find(c => c.id === s.campaignId).variants);
});

test('marine rescue and living-custody upkeep cannot silently use unrelated native actions', () => {
  const rescue = scene('le-pacific-04').choices.find(c => c.id === 'rescue');
  assert.match(rescue.requiredProof.join(' '), /terrestrial convoy adapter is insufficient/i);
  const departure = scene('le-pacific-07').choices.find(c => c.id === 'departure');
  assert.match(departure.requiredProof.join(' '), /terrestrial-only/);
  const custody = scene('le-delta-06').choices.find(c => c.id === 'support');
  assert.match(custody.requiredProof.join(' '), /living-support demand.*must not render/);
  assert.equal(Object.hasOwn(custody, 'nativeBinding'), false);
});

test('native descriptors distinguish carbon, water, remediation, footprint and bounded rights', () => {
  assert.equal(scene('le-dryland-03').choices.find(c => c.id === 'carbon').nativeBinding.kind, 'carbon');
  assert.equal(scene('le-antarctic-02').choices.find(c => c.id === 'water').nativeBinding.kind, 'water');
  assert.equal(scene('le-atlantic-01').choices.find(c => c.id === 'repair').nativeBinding.kind, 'remediation');
  for (const s of scenes) for (const c of s.choices) {
    if (c.actionSemantic === 'convert-footprint') assert.equal(c.nativeBinding.kind, 'convert');
    if (c.actionSemantic === 'harvest-finite-stock') assert.equal(c.nativeBinding.kind, 'harvest');
    if (c.actionSemantic === 'grant-stop-work') assert.equal(c.nativeBinding.kind, 'stop-work');
    if (['preserve-exit-route', 'honor-refusal'].includes(c.actionSemantic)) assert.equal(c.nativeBinding.kind, 'protect-residents');
  }
});

test('the content graph is immutable, serializable and contains no simulation functions', () => {
  for (const value of [LIVING_EARTH_ACTION_SEMANTICS, LIVING_EARTH_CHARACTERS, LIVING_EARTH_CAMPAIGNS, scenes]) {
    checkData(value);
    assert.doesNotThrow(() => JSON.parse(JSON.stringify(value)));
  }
});
