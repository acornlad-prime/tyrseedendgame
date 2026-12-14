import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/engine.js';
import {storyView,storyAction} from '../src/story.js';
import {lifeStoryTick,lifeStoryView,lifeStoryAction} from '../src/life-story.js';
import {experienceBondsView,experienceBondsAction} from '../src/experience-bonds.js';
import {livingEarthStoryTick} from '../src/living-earth-story.js';
import {earthPressureStoryTick} from '../src/earth-pressure-story.js';
const ready=()=>{const s=createGame();s.flags.encounter=true;s.discoveries.push('language');s.elapsed=1000;s.event=null;s.story.nextAt=0;s.lifeStory.nextAt=0;return s;};
test('secondary optional correspondence is off by default and returns only after explicit opt-in',()=>{
 const s=ready();assert(!storyView(s).offers.some(x=>x.id==='story_returned_bottle'));assert.equal(experienceBondsView(s).visits.length,0);lifeStoryTick(s,{},.25);assert(!s.lifeStory.arrivals.some(x=>x.threadId==='contact'));assert(!lifeStoryView(s).threads.some(x=>x.id==='contact'));
 s.deprecatedPathsEnabled=true;s.lifeStory.nextAt=0;assert(storyView(s).offers.some(x=>x.id==='story_returned_bottle'));assert(experienceBondsView(s).visits.length>0);lifeStoryTick(s,{},.25);assert(s.lifeStory.arrivals.some(x=>x.threadId==='contact'));assert(lifeStoryView(s).threads.some(x=>x.id==='contact'));
 const arrivals=structuredClone(s.lifeStory.arrivals);s.deprecatedPathsEnabled=false;assert(!lifeStoryView(s).attention.some(x=>x.threadId==='contact'));assert.deepEqual(s.lifeStory.arrivals,arrivals);
});
test('turning secondary menu off does not erase or prevent completion/defer of already-open dialogs',()=>{
 const s=ready();s.deprecatedPathsEnabled=true;const offer=storyView(s).offers.find(x=>x.id==='story_returned_bottle');assert(storyAction(s,'story-open',{id:offer.id,eventKey:offer.eventKey}).ok);s.deprecatedPathsEnabled=false;assert(storyView(s).pending);assert(storyAction(s,'choice',{id:s.event.choices.at(-1).id}).ok);assert.equal(s.story.records.length,1);
 const t=ready();t.deprecatedPathsEnabled=true;assert(lifeStoryAction(t,'life-story-open',{id:'contact'}).ok);t.deprecatedPathsEnabled=false;assert(lifeStoryView(t).pending);assert(lifeStoryAction(t,'life-story-defer',{}).ok);assert(t.lifeStory.arrivals.some(x=>x.threadId==='contact'));
 const b=ready();b.campaign.act=2;b.deprecatedPathsEnabled=true;assert(experienceBondsAction(b,'life-bond-open',{id:'bottle-table'}).ok);b.deprecatedPathsEnabled=false;assert(experienceBondsView(b).selected);assert(experienceBondsAction(b,'life-bond-close',{}).ok);
});
test('regional secondary schedulers do not enqueue or advance offer scans until opted in; historical owners remain',()=>{
 const s=ready();s.livingEarthStory.nextAt=0;s.earthPressureStory.nextAt=0;livingEarthStoryTick(s,{},.25);earthPressureStoryTick(s,{},.25);assert.equal(s.livingEarthStory.nextAt,0);assert.equal(s.earthPressureStory.nextAt,0);assert.equal(s.livingEarthStory.arrivals.length,0);assert.equal(s.earthPressureStory.arrivals.length,0);
 s.deprecatedPathsEnabled=true;livingEarthStoryTick(s,{},.25);earthPressureStoryTick(s,{},.25);assert(s.livingEarthStory.nextAt>s.elapsed);assert(s.earthPressureStory.nextAt>s.elapsed);
});
