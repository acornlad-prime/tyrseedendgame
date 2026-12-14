import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {act, step, getView, restoreGame} from '../src/engine.js';
import {dominionTick} from '../src/dominion.js';

const saved = JSON.parse(gunzipSync(Buffer.from(readFileSync(new URL('./fixtures/v030-dominion/real-challenge-recovery.json.gz.b64', import.meta.url), 'utf8'), 'base64')));
const view = s => getView(s, {includePlanning: false});
const region = s => s.dominion.regions.city;
const occupation = s => s.forces.occupations.find(o => o.siteId === 'city');
const native = s => assert.deepEqual(restoreGame(structuredClone(s)), s);
const command = (s, action, payload = {}) => {
  const result = act(s, action, payload);
  assert.equal(result.ok, true, action + ': ' + result.message);
};
function advance(s, seconds) {
  const end = s.elapsed + seconds;
  while (s.elapsed < end) {
    if (s.event) {
      const choices = s.event.id.startsWith('story_') ? view(s).story.pending.choices : s.event.choices;
      const choice = choices.find(c => c.harmless && !c.disabledReason) || choices.find(c => c.exit && !c.disabledReason) || choices.find(c => ['wait', 'listen', 'consider', 'continue', 'observe'].includes(c.id) && !c.disabledReason);
      assert.ok(choice, 'a non-escalating public story response is available');
      command(s, 'choice', {id: choice.id});
      continue;
    }
    if (s.lifeStory.pending) { command(s, 'life-story-defer'); continue; }
    if (s.paused) command(s, 'pause');
    const before = s.elapsed;
    step(s, .25);
    assert.equal(s.elapsed, before + .25);
  }
}
function supported(s) {
  const v = view(s), o = v.forces.occupations.find(o => o.siteId === 'city'), rates = v.siteRates.city;
  assert.equal(o.support.supplied, true);
  assert.equal(rates.service, 1);
  assert.equal(rates.maintenanceFactor, 1);
  assert.ok(rates.dominionUpkeep >= rates.dominionUpkeepDemand);
  return v;
}

test('a genuine recovered occupation contains its challenge without repeating the resistance penalty', () => {
  // This is the untouched native Tithe campaign at 9090.25s, not a prepared
  // reward fixture. All recovery and challenge progression below use public time.
  const s = restoreGame(structuredClone(saved));
  native(s);
  supported(s);
  assert.equal(s.elapsed, 9090.25);
  assert.equal(region(s).challenge, 0);
  assert.ok(occupation(s).resistance > 60);
  for (let elapsed = 0; elapsed < 400 && !region(s).challenge; elapsed += .25) advance(s, .25);
  assert.ok(region(s).challenge > 0, 'sixty controlled seconds start the real challenge');
  assert.ok(occupation(s).resistance > 60, 'the actual +20 resistance penalty is preserved');
  assert.equal(region(s).challenged, false);
  supported(s);
  native(s);
  const resistance = occupation(s).resistance, challenge = region(s).challenge;
  advance(s, .25);
  assert.equal(region(s).challenge, challenge + .25, 'resistance alone must not erase the supported challenge');
  assert.equal(region(s).sustained, 0, 'uncontrolled resistance still interrupts live qualification');
  assert.ok(occupation(s).resistance < resistance, 'supplied guards contain the same challenge without another +20');
  native(s);

  // Negative controls use the actual native state and an otherwise actual
  // forecast. Missing power, maintenance or paid biomass must still erase
  // unfinished proof; these checks do not invent campaign progress.
  for (const field of ['service', 'maintenanceFactor', 'dominionUpkeep']) {
    const interrupted = restoreGame(structuredClone(s)), forecast = supported(interrupted);
    forecast.siteRates.city[field] = 0;
    dominionTick(interrupted, forecast, .25);
    assert.equal(region(interrupted).challenge, 0, field + ' lapse interrupts the attempt');
    assert.equal(region(interrupted).sustained, 0);
    assert.equal(region(interrupted).challenged, false);
    native(interrupted);
  }
  const unguarded = restoreGame(structuredClone(s));
  for (const g of unguarded.forces.groups.filter(g => g.actorId === 'player' && g.location.kind === 'site' && g.location.siteId === 'city')) command(unguarded, 'group-move', {groupId: g.id, siteId: 'quarry'});
  advance(unguarded, .25);
  assert.equal(region(unguarded).challenge, 0, 'actual departing guards interrupt the attempt');
  assert.equal(region(unguarded).challenged, false);
  native(unguarded);

  advance(s, 120);
  assert.equal(region(s).challenge, 120);
  assert.ok(occupation(s).resistance > 60);
  assert.equal(region(s).challenged, false, 'elapsed time cannot certify uncontrolled resistance');
  assert.equal(supported(s).dominion.qualification.qualifiedCount, 0);
  native(s);
  for (let elapsed = 0; elapsed < 400 && !region(s).challenged; elapsed += .25) advance(s, .25);
  assert.equal(region(s).challenged, true, 'continued real support eventually contains the challenge');
  assert.ok(occupation(s).resistance <= 60);
  assert.ok(region(s).sustained < 180);
  assert.equal(supported(s).dominion.qualification.qualifiedCount, 0, 'controlled supply must still earn its full continuous interval');
  native(s);
  advance(s, 180);
  assert.equal(region(s).sustained, 180);
  assert.equal(supported(s).dominion.qualification.qualifiedCount, 1);
  assert.equal(view(s).dominion.qualification.qualified, false, 'one real region does not grant the three-region ending');
  native(s);
});
