import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/engine.js';
import {currentContactName,contactVoice} from '../src/narrative-cohesion.js';
import {STORY_EVENTS} from '../src/story-content.js';
import {storyView,storyAction,restoreStory} from '../src/story.js';
import {experienceBondsAction,experienceBondsView,restoreExperienceBonds} from '../src/experience-bonds.js';
import {BOND_VISITS} from '../src/experience-bonds-content.js';
import {LIFE_STORY_ARCS} from '../src/life-story-content.js';
import {lifeStoryAction,lifeStoryView,restoreLifeStory} from '../src/life-story.js';
import {LIVING_EARTH_STORY_SCENES} from '../src/living-earth-story-content.js';
const ready=()=>{const s=createGame();s.deprecatedPathsEnabled=true;s.flags.encounter=true;s.discoveries.push('language');s.event=null;s.elapsed=1000;return s;};
const returned=STORY_EVENTS.find(x=>x.id==='story_returned_bottle');
test('held and incorporated visitors cannot be current contacts or silently become Sora',()=>{
 for(const state of ['held','incorporated']){const s=ready();s.visitorCustody={state};const before=structuredClone(s);assert.equal(currentContactName(s),null);assert.equal(returned.when(s),false);assert.equal(LIFE_STORY_ARCS.find(x=>x.id==='contact').bind(s),null);assert.equal(BOND_VISITS.find(x=>x.id==='bottle-table').bind(s),null);assert(!storyView(s).offers.some(x=>x.thread==='contact'));assert.doesNotMatch(contactVoice(s,{},'Ilya returns','Sora returns'),/returns/);assert.deepEqual(s,before);}
});
test('free and released identity stays Ilya; only documented death selects Sora; historical context remains bound',()=>{
 const s=ready();assert.equal(currentContactName(s),'Ilya');s.visitorCustody={state:'released'};assert.equal(currentContactName(s),'Ilya');assert(returned.when(s));s.visitorCustody={state:'incorporated'};assert.equal(contactVoice(s,{contact:'Ilya'},'earlier Ilya','earlier Sora'),'earlier Ilya');assert.equal(contactVoice(s,{actorId:'sora',historical:true},'earlier Ilya','earlier Sora'),'earlier Sora');s.visitorCustody={state:'consumed'};s.flags.visitorLost=true;assert.equal(currentContactName(s),'Sora');
});
test('pending optional reply cannot spend or speak after custody changes, while completed history keeps its speaker',()=>{
 const s=ready(),offer=storyView(s).offers.find(x=>x.id===returned.id);assert(offer);assert(storyAction(s,'story-open',{id:offer.id,eventKey:offer.eventKey}).ok);const old=structuredClone(s.story);s.visitorCustody={state:'incorporated'};assert.match(storyView(s).pending.body,/identity ended/);assert.equal(storyAction(s,'choice',{id:'story_returned_bottle_witness'}).ok,false);s.story=restoreStory(old,s);assert.match(s.event.body,/identity ended/);assert.equal(storyAction(s,'choice',{id:'story_returned_bottle_witness'}).ok,false);assert(storyAction(s,'story-defer',{}).ok);
 const history=ready(),prior=storyView(history).offers.find(x=>x.id===returned.id);assert(storyAction(history,'story-open',{id:prior.id,eventKey:prior.eventKey}).ok);assert(storyAction(history,'choice',{id:history.event.choices.at(-1).id}).ok);history.visitorCustody={state:'incorporated'};assert.equal(history.story.records[0].contact,'Ilya');assert.deepEqual(restoreStory(structuredClone(history.story),history),history.story);
 const t=ready();assert(lifeStoryAction(t,'life-story-open',{id:'contact'}).ok);t.visitorCustody={state:'held'};t.lifeStory=restoreLifeStory(structuredClone(t.lifeStory),t);assert.match(lifeStoryView(t).pending.body,/custody/);assert.equal(lifeStoryAction(t,'life-story-choice',{id:'contact-introduction:gift'}).ok,false);assert(lifeStoryAction(t,'life-story-defer',{}).ok);
 const b=ready();b.campaign.act=2;assert(experienceBondsAction(b,'life-bond-open',{id:'bottle-table'}).ok);b.visitorCustody={state:'held'};b.experienceBonds=restoreExperienceBonds(structuredClone(b.experienceBonds),b);assert.match(experienceBondsView(b).selected.body,/custody/);assert(experienceBondsAction(b,'life-bond-close',{}).ok);
});
test('regional authored returns do not assert unproved recovery, new passengers, or omniscient enemy learning',()=>{
 const get=id=>LIVING_EARTH_STORY_SCENES.find(x=>x.id===id).body;
 assert.doesNotMatch(get('le-atlantic-08'),/two workers are arguing|If the yard has been emptied/);assert.match(get('le-atlantic-08'),/does not prove/);
 assert.doesNotMatch(get('le-pacific-08'),/people are choosing to put a normal day/);assert.match(get('le-pacific-08'),/No passengers have been added merely because the timetable is ready\./);
 assert.doesNotMatch(get('le-pacific-07'),/They have learned from your routes/);
});
