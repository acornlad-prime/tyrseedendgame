import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/engine.js';
import { consequenceEvidence } from '../src/story-consequences.js';
import { storyTick, storyAction, storyView, restoreStory } from '../src/story.js';
const at = (s, id) => s.sites.find(x => x.id === id);
const api = { home: s => at(s, 'hollow') };
function state() { const s = createGame(); s.campaign.act = 3; s.elapsed = 1000; s.story.nextAt = 0; return s; }
function openOffer(s,id){storyTick(s,{},.25,api);assert.equal(s.event,null);const offer=storyView(s,api).offers.find(x=>x.id===id);assert.ok(offer);assert.equal(storyAction(s,'story-open',{id:offer.id,eventKey:offer.eventKey},api).ok,true);}

const finish = s => storyAction(s, 'choice', { id: storyView(s, api).pending.choices.find(c => c.harmless).id }, api);

test('failed-work scenes require a real failed commitment, bind its site and retain a safe exit', () => {
  const s = state(); assert.equal(consequenceEvidence(s, 'failed-work'), null);
  s.institutions.projects = [{ id: 'institution-1', actorId: 'cities', kind: 'civic_utilities', siteId: 'city', status: 'building', reason: '', paid: { playerLost: 30, institutionLost: 50 } }];
  assert.equal(consequenceEvidence(s, 'failed-work'), null);
  s.institutions.projects[0].status = 'disrupted'; s.institutions.projects[0].reason = 'A supplied assault severed the work.';
  openOffer(s,'story_failed_construction'); assert.equal(s.event.id, 'story_failed_construction'); assert.equal(s.story.pending.focusSiteId, 'city'); assert.equal(s.story.pending.evidenceId, 'institution:institution-1'); assert.match(storyView(s,api).pending.evidence, /80 committed biomass/);
  const before = structuredClone(s.story); assert.deepEqual(restoreStory(before, s, false, api), before);
  s.sites[0].biomass = 0; assert.equal(finish(s).ok, true); s.institutions.projects = [];
  assert.deepEqual(restoreStory(structuredClone(s.story), s, false, api), s.story, 'Archived operational detail cannot erase an already experienced scene');
});

test('cooperative rescue requires actual people moved by a jointly funded civic journey', () => {
  const s = state(); s.institutions.projects = [{ id: 'institution-1', actorId: 'cities', kind: 'evacuation', siteId: 'metropolis', targetId: 'coast', status: 'building', joint: true, plannedPopulation: 100000, movedPopulation: 0 }];
  assert.equal(consequenceEvidence(s, 'cooperative-rescue'), null);
  s.institutions.projects[0].movedPopulation = 4317;
  openOffer(s,'story_cooperative_rescue'); assert.equal(s.event.id, 'story_cooperative_rescue'); assert.equal(s.story.pending.focusSiteId, 'coast'); assert.match(storyView(s,api).pending.evidence, /4,317 people/); assert.ok(!storyView(s,api).pending.evidence.includes('100,000'));
  const population = s.sites.map(x => x.population); assert.equal(finish(s).ok, true); assert.deepEqual(s.sites.map(x => x.population), population);
  s.institutions.projects[0].joint = false; assert.equal(consequenceEvidence(s, 'cooperative-rescue'), null);
});

test('disputed migration acknowledges current residents, never treating a claim or broken agreement as relocation', () => {
  const s = state(); s.campaign.city.status = 'claiming'; at(s, 'metropolis').population = 123456;
  openOffer(s,'story_disputed_departure'); assert.equal(s.event.id, 'story_disputed_departure'); assert.match(storyView(s,api).pending.evidence, /123,456 residents still live in Leth/);
  const before = at(s, 'metropolis').population; assert.equal(finish(s).ok, true); assert.equal(at(s, 'metropolis').population, before);
  s.campaign.city.status = 'claimed'; assert.equal(consequenceEvidence(s, 'disputed-migration'), null);
});

test('pending consequence evidence is canonical and cannot be swapped to an invented project or place', () => {
  const s = state(); s.campaign.city.status = 'claiming'; openOffer(s,'story_disputed_departure');
  const original = structuredClone(s.story);
  for (const mutate of [raw => raw.pending.evidenceId = 'city:invented', raw => raw.pending.focusSiteId = 'marsh', raw => delete raw.pending.evidenceId]) { const raw = structuredClone(original); mutate(raw); assert.throws(() => restoreStory(raw, s, false, api)); }
  s.event.body = 'Untrusted save prose'; restoreStory(original, s, false, api); assert.match(storyView(s,api).pending.evidence, /residents still live in Leth/);
});
