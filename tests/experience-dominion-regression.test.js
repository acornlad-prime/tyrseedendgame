import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame, act, step, getView, restoreGame, DISCOVERIES} from '../src/engine.js';
import {anatomy} from './helpers/mobility-fixture.js';
import {paidGroup} from './helpers/force-fixtures.js';

const sites = ['coast', 'floodplain', 'granary'];
const at = (s, id) => s.sites.find(t => t.id === id);
const view = s => getView(s, {includePlanning: false});
const call = (s, action, payload = {}) => {
  const result = act(s, action, payload);
  assert.equal(result.ok, true, `${action}: ${result.message}`);
  return result;
};
function native(s) {
  const saved = JSON.parse(JSON.stringify(s));
  assert.deepEqual(restoreGame(saved), s);
}
// Prepared, strict-native bodies isolate the supply-change regression. Every
// appropriation, challenge, local policy and elapsed proof below is then earned
// by public commands and ordinary engine simulation, never assigned to a ledger.
function fixture() {
  const s = createGame();
  s.campaign.act = 4;
  s.campaign.path = 'dominion';
  s.campaign.city.status = 'aided';
  s.actors.directorate.defeated = true;
  s.flags = {encounter: true, echo: true, pactOffered: true};
  s.discoveries = DISCOVERIES.map(x => x.id);
  at(s, 'hollow').biomass = 50000;
  anatomy(s, 'hollow', {cortex: 6, solar: 2});
  for (const id of sites) {
    Object.assign(at(s, id), {owned: true, discovered: true, health: 1, biomass: 10000, reserve: 240});
    anatomy(s, id, {heart: 1, nursery: 1, collector: 2, cortex: 2, solar: 2, feeder: 2});
    paidGroup(s, 'colossus', id, {count: 3, biomass: 100});
  }
  native(s);
  return s;
}
function advance(s, seconds) {
  const end = s.elapsed + seconds;
  while (s.elapsed < end) {
    if (s.event) {
      const choices = s.event.id.startsWith('story_') ? view(s).story.pending.choices : s.event.choices;
      const choice = choices.find(c => c.harmless && !c.disabledReason) || choices.find(c => c.exit && !c.disabledReason) || choices.find(c => ['wait', 'listen', 'consider', 'continue', 'observe'].includes(c.id) && !c.disabledReason) || choices.find(c => !c.disabledReason);
      assert.ok(choice);
      call(s, 'choice', {id: choice.id});
      continue;
    }
    if (s.lifeStory.pending) { call(s, 'life-story-defer'); continue; }
    if (s.paused) call(s, 'pause');
    const before = s.elapsed;
    step(s, .25);
    assert.equal(s.elapsed, before + .25, 'ordinary simulation must advance');
  }
}
function occupy(s) {
  for (const siteId of sites) call(s, 'dominion-appropriate', {siteId, confirm: true});
  advance(s, 120);
  assert.equal(s.forces.occupations.filter(o => sites.includes(o.siteId)).length, 3);
  native(s);
}
function newTerms(s) {
  call(s, 'life-finale-start', {kind: 'dominion', sourceId: sites[0], targetId: sites[1], thirdId: sites[2]});
  const challenge = s.experienceFinales.challenges.at(-1);
  for (let i = 0; i < sites.length; i++) {
    call(s, 'life-finale-work', {id: challenge.id, step: `terms-${i}`});
    native(s);
  }
  return challenge;
}

test('new Dominion terms preserve an earned challenge while restarting current supply proof', () => {
  const s = fixture();
  occupy(s);
  advance(s, 180);
  for (const id of sites) {
    assert.equal(s.dominion.regions[id].challenged, true);
    assert.equal(s.dominion.regions[id].challenge, 120);
  }
  assert.equal(view(s).dominion.qualification.qualified, true);
  native(s);
  const challenge = newTerms(s);
  advance(s, 44.75);
  native(s);
  advance(s, .25);
  for (const id of ['coast', 'granary']) {
    const region = s.dominion.regions[id];
    assert.equal(region.service, 'generous');
    assert.equal(region.sustained, 0, 'opening steady provision cannot prove newly generous terms');
    assert.equal(region.challenged, true, 'the actual contained challenge remains witnessed');
    assert.equal(region.challenge, 120, 'completed proof remains internally consistent');
  }
  assert.equal(s.dominion.regions.floodplain.sustained, 180);
  assert.equal(view(s).dominion.qualification.qualified, false);
  native(s);
  advance(s, 59.75);
  assert.equal(challenge.status, 'active', '59.75 supported seconds cannot certify a full minute');
  assert.equal(challenge.service, 59.75);
  assert.equal(s.dominion.regions.coast.sustained, 59.75);
  assert.equal(view(s).dominion.qualification.qualified, false, 'the new undertaking is distinct from live Dominion qualification');
  native(s);
  advance(s, .25);
  assert.equal(challenge.status, 'completed');
  native(s);
  advance(s, 120);
  assert.equal(view(s).dominion.qualification.qualified, true);
  native(s);

  for (const progress of [0, 119.75]) {
    const forged = JSON.parse(JSON.stringify(s));
    forged.dominion.regions.coast.challenge = progress;
    assert.throws(() => restoreGame(forged), /Invalid government ledger/, 'the validator still rejects invented completion');
  }
  const previousEpoch = s.dominion.regions.coast.epoch;
  call(s, 'dominion-reconcile', {siteId: 'coast'});
  advance(s, 120);
  const reconciled = s.dominion.regions.coast;
  assert.equal(reconciled.epoch, null);
  assert.equal(reconciled.sustained, 0);
  assert.equal(reconciled.challenge, 0);
  assert.equal(reconciled.challenged, false, 'restored civic control ends the occupation’s history');
  native(s);
  call(s, 'dominion-appropriate', {siteId: 'coast', confirm: true});
  advance(s, 120);
  assert.ok(reconciled.epoch > previousEpoch);
  assert.equal(reconciled.challenge, 0);
  assert.equal(reconciled.challenged, false, 'a new occupation cannot inherit the old challenge');
  assert.equal(view(s).dominion.qualification.qualified, false);
  native(s);
});

test('changing terms interrupts an unfinished challenge and requires a fresh challenge attempt', () => {
  const s = fixture();
  occupy(s);
  advance(s, 70);
  assert.equal(s.dominion.regions.coast.challenged, false);
  assert.ok(s.dominion.regions.coast.challenge > 0);
  newTerms(s);
  advance(s, 44.75);
  const coast = s.dominion.regions.coast;
  assert.ok(coast.challenge > 0 && coast.challenge < 120);
  native(s);
  advance(s, .25);
  assert.equal(coast.sustained, 0);
  assert.equal(coast.challenge, 0);
  assert.equal(coast.challenged, false);
  native(s);
  advance(s, 59.75);
  assert.equal(coast.sustained, 59.75);
  assert.equal(coast.challenge, 0, 'a new local challenge cannot start before 60 supplied seconds');
  assert.equal(coast.challenged, false);
  native(s);
  advance(s, .25);
  assert.equal(coast.challenge, .25);
  assert.equal(coast.challenged, false, 'restarting an attempt cannot credit the interrupted challenge');
  assert.equal(view(s).dominion.qualification.qualified, false);
  native(s);
});
