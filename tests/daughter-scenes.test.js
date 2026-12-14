import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/engine.js';
import { newDaughter } from '../src/governance.js';
import { storyTick, storyAction, storyView, restoreStory } from '../src/story.js';
const at = (s, id) => s.sites.find(x => x.id === id);
const api = { home: s => at(s, 'hollow') };
function state() {
  const s = createGame(); s.campaign.act = 2; s.elapsed = 1000; s.story.nextAt = 0;
  for (const id of ['marsh', 'quarry']) { const site = at(s, id); site.owned = true; site.discovered = true; site.organs.heart = 1; site.health = 1; }
  for (const [i, id] of ['marsh', 'quarry'].entries()) s.campaign.daughters.push(newDaughter(s, `daughter-${i + 1}`, at(s, id)));
  return s;
}
function openOffer(s,id) {
  storyTick(s, {}, .25, api);
  assert.equal(s.event,null,'Optional correspondence waits for an explicit decision open');
  assert.equal(s.story.pending,null,'Reading availability never selects an answer');
  const offer=storyView(s,api).offers.find(row=>row.id===id);
  assert.ok(offer,`The actual history supports ${id}`);
  const result=storyAction(s,'story-open',{id:offer.id,eventKey:offer.eventKey},api);
  assert.equal(result.ok,true,result.message);
  assert.equal(s.paused,true);
}

function choose(s) { const choice = storyView(s, api).pending.choices.find(c => c.harmless); assert.ok(choice); assert.equal(storyAction(s, 'choice', { id: choice.id }, api).ok, true); s.elapsed = s.story.nextAt; }

test('each actual daughter receives a distinct birth scene and repeated event IDs restore by stable identity', () => {
  const s = state();
  openOffer(s,'story_daughter_first_breath'); assert.equal(s.event.id, 'story_daughter_first_breath'); assert.equal(s.story.pending.daughterId, 'daughter-1'); assert.match(s.event.body, /entrusted a body/); assert.match(storyView(s,api).pending.evidence, /existing body/);
  choose(s); openOffer(s,'story_daughter_first_breath'); assert.equal(s.event.id, 'story_daughter_first_breath'); assert.equal(s.story.pending.daughterId, 'daughter-2');
  assert.deepEqual(restoreStory(structuredClone(s.story), s, false, api), s.story); choose(s);
  assert.deepEqual(restoreStory(structuredClone(s.story), s, false, api), s.story);
  assert.equal(new Set(s.story.records.map(r => r.daughterId)).size, 2);
  const forged = structuredClone(s.story); forged.records[1].daughterId = forged.records[0].daughterId; assert.throws(() => restoreStory(forged, s));
  storyTick(s, {}, .25, api); assert.equal(storyView(s,api).offers.some(row=>row.id==='story_daughter_first_breath'),false);
});

test('founded birth names exact paid inheritance without treating independent births as later emancipation', () => {
  const s = state(); s.campaign.act = 5; s.campaign.daughters = [s.campaign.daughters[0]]; s.campaign.daughters[0].status = 'independent';
  s.descendants.records = [{ daughterId: 'daughter-1', siteId: 'marsh', inheritance: { priority: 'explore', natives: 'avoid', autonomy: 'free' }, reserveAtBirth: 245 }];
  openOffer(s,'story_daughter_first_breath'); assert.match(s.event.body, /helped found this body/); assert.match(storyView(s,api).pending.evidence, /explore; avoid.*free autonomy/); assert.match(storyView(s,api).pending.evidence, /245 biomass/); choose(s);
  storyTick(s, {}, .25, api); assert.equal(storyView(s,api).offers.some(row=>row.id==='story_daughter_separate_signature'),false);
});

test('independence and reunion scenes distinguish recognition, secession and coercion', () => {
  const s = state(); s.campaign.daughters = [s.campaign.daughters[0]];
  openOffer(s,'story_daughter_first_breath'); choose(s);
  const d = s.campaign.daughters[0]; d.status = 'independent'; d.secession = 180;
  openOffer(s,'story_daughter_separate_signature'); assert.equal(s.event.id, 'story_daughter_separate_signature'); assert.match(s.event.body, /withdrew inherited consent/); choose(s);
  d.status = 'integrated'; s.daughterPlans.records = [{ daughterId: d.id, kind: 'coerce', status: 'completed' }];
  openOffer(s,'story_daughter_reunion'); assert.equal(s.event.id, 'story_daughter_reunion'); assert.match(s.event.body, /return of command was forced/);
  assert.deepEqual(restoreStory(structuredClone(s.story), s, false, api), s.story); choose(s);
  assert.equal(s.story.records.length, 3);
});

test('a lost daughter can be remembered from her original place without granting a surviving body', () => {
  const s = state(); s.campaign.daughters = [s.campaign.daughters[0]]; const d = s.campaign.daughters[0]; d.status = 'lost'; d.holdings = []; at(s, 'marsh').owned = false;
  openOffer(s,'story_daughter_absent_voice'); assert.equal(s.event.id, 'story_daughter_absent_voice'); assert.equal(s.story.pending.daughterPlaceId, 'marsh');
  const before = structuredClone(s.sites); choose(s); assert.deepEqual(s.sites, before); assert.equal(d.status, 'lost');
  assert.deepEqual(restoreStory(structuredClone(s.story), s, false, api), s.story);
});

test('a strategic daughter gift moves actual property once and is revalidated at the named destination', () => {
  const make = () => {
    const s = state(); s.campaign.act = 4; at(s, 'hollow').biomass = 200;
    s.story.pending = { eventId: 'story_daughter_roofline', openedAt: s.elapsed, sourceSiteId: 'hollow', focusSiteId: 'hollow', daughterId: 'daughter-1', daughterPlaceId: 'marsh', contact: 'Ilya' };
    const v = storyView(s, api).pending; s.event = { id: v.id, eyebrow: v.eyebrow, title: v.title, body: v.body, choices: v.choices.map(({ exit, harmless, disabledReason, ...choice }) => choice) }; s.paused = true;
    return s;
  };
  const s = make(), before = at(s, 'marsh').biomass, rights = structuredClone(s.governance);
  const choice = 'story_daughter_roofline_redraw'; assert.equal(storyAction(s, 'choice', { id: choice }, api).ok, true);
  assert.equal(at(s, 'hollow').biomass, 140); assert.equal(at(s, 'marsh').biomass, before + 60); assert.equal(s.campaign.daughters[0].earned, 60); assert.deepEqual(s.governance, rights);
  assert.equal(storyAction(s, 'choice', { id: choice }, api), null);
  const blocked = make(); blocked.campaign.daughters[0].holdings = ['quarry']; const snapshot = structuredClone(blocked);
  assert.equal(storyAction(blocked, 'choice', { id: choice }, api).ok, false); assert.deepEqual(blocked, snapshot);
  assert.equal(storyAction(blocked, 'choice', { id: 'story_daughter_roofline_shelve' }, api).ok, true);
});
