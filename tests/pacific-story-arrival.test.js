// Prepared receiving rights and existing vessel/passengers isolate this story
// adapter. This is not a fresh campaign: passage, upkeep and landing below use
// their native commands and ledgers rather than fabricated arrival receipts.
import test from 'node:test';
import assert from 'node:assert/strict';
import {cohortObserverFixture,landObserverCohort,place} from './helpers/cohort-observer-fixture.js';
import {fleetAction,fleetTick} from '../src/fleet.js';
import {authorityReason} from '../src/campaign.js';
import {act} from '../src/engine.js';
import {livingEarthStoryTick,livingEarthStoryView,livingEarthStoryProof,livingEarthStoryHarvestFactor,restoreLivingEarthStory} from '../src/living-earth-story.js';
import {earthObserverCorrespondenceReason,restoreEarthObservers} from '../src/earth-observers.js';
const api={livingEarthStoryGuards:true,livingEarthStoryHarvestGuards:true,authorityReason,command:act};
const chapter='le-pacific-01';
const hasArrival=s=>s.livingEarthStory.arrivals.some(a=>a.sceneId===chapter);
const cadence=s=>{s.elapsed=Math.max(s.elapsed,s.livingEarthStory.nextAt);livingEarthStoryTick(s,{},.25,api);};

test('Pacific opening waits for paid passage and actual landed people before identifying Ayu',()=>{
 const s=cohortObserverFixture(),v=s.fleet.vessels[0];v.body.location='coast';
 assert.equal(place(s,'archipelago').population,0);cadence(s);assert.equal(hasArrival(s),false);assert.match(earthObserverCorrespondenceReason(s,'ayu-pranoto'),/inhabited/);
 const beforeDeparture=s.stats.spent,departure=fleetAction(s,'fleet-voyage',{vesselId:v.id,targetId:'archipelago'},{note(){}});assert.equal(departure.ok,true,departure.message);assert(s.stats.spent>beforeDeparture);
 const duration=v.body.voyage.duration;s.elapsed+=duration;fleetTick(s,{},duration,{note(){}});
 assert.equal(v.body.location,'archipelago');assert.equal(v.body.voyage,null);assert(livingEarthStoryProof(s,'passage-arrival','archipelago'));assert.equal(livingEarthStoryProof(s,'people-arrival','archipelago'),null);
 cadence(s);assert.equal(hasArrival(s),false,'an arrived vessel does not invent an island correspondent');assert.equal(place(s,'archipelago').population,0);
 const beforeLanding=s.stats.spent;assert.equal(landObserverCohort(s).ok,true);assert(Math.abs(s.stats.spent-beforeLanding-150)<1e-8);assert.equal(place(s,'archipelago').population,3);
 const census=s.sites.map(t=>[t.id,t.population]),spent=s.stats.spent;cadence(s);assert.equal(hasArrival(s),true);
 const person=s.earthObservers.people.find(p=>p.id==='ayu-pranoto');assert.equal(person.siteId,'archipelago');assert.equal(person.cohort.id,'passenger-1');assert.equal(person.cohort.count,3);
 assert.equal(act(s,'living-earth-story-open',{id:chapter}).ok,true);
 const pending=livingEarthStoryView(s,api).pending;assert.match(pending.body,/new dispatch office/);assert.match(pending.body,/evacuated utility parcel/);assert.doesNotMatch(pending.body,/no identified reply/);assert.equal(pending.choices.find(c=>c.id==='pause').disabledReason,'');
 assert.equal(act(s,'living-earth-story-choice',{id:'pause'}).ok,true);assert.equal(livingEarthStoryHarvestFactor(s,'archipelago'),0);assert.deepEqual(s.sites.map(t=>[t.id,t.population]),census);assert.equal(s.stats.spent,spent,'correspondence and restraint do not refund the journey or create a reward');
 assert.deepEqual(restoreEarthObservers(structuredClone(s.earthObservers),s),s.earthObservers);assert.deepEqual(restoreLivingEarthStory(structuredClone(s.livingEarthStory),s),s.livingEarthStory);
});
