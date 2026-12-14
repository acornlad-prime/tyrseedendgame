import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step,restoreGame,act} from '../src/engine.js';
import {STORY_EVENTS} from '../src/story-content.js';
import {isPrimaryStoryId,storyView,storyAction} from '../src/story.js';
import {lateTick} from '../src/late.js';
const event=id=>STORY_EVENTS.find(e=>e.id===id);
const authoredAssault=enabled=>{const s=createGame('hollow',{initializeMicrobial:false});s.deprecatedPathsEnabled=enabled;s.paused=false;s.event=null;s.actors.directorate.assault=.25;s.actors.directorate.awareness=true;s.actors.directorate.knownSites=['hollow'];step(s,.25);return s;};
test('new native assault offers primary defense and withdrawal, with settlement only in opted-in alternatives',()=>{
 for(const enabled of[false,true]){const s=authoredAssault(enabled);assert.equal(s.event.id,'assault');assert.deepEqual(s.event.choices.map(c=>c.id),enabled?['stand','withdraw','bargain']:['stand','withdraw']);assert.deepEqual(restoreGame(structuredClone(s)),s);}
});
test('already-pending saved settlement choice remains exact when optional paths are switched off',()=>{
 const s=authoredAssault(true);s.deprecatedPathsEnabled=false;const before=structuredClone(s);assert.deepEqual(restoreGame(s),before);assert(s.event.choices.some(c=>c.id==='bargain'));
 const malformed=structuredClone(s);malformed.event.choices.splice(0,1);assert.throws(()=>restoreGame(malformed));
});
test('new Mother negotiation scenes wait for opt-in without deleting clocks, existing work or pending events',()=>{
 const s=createGame('hollow',{initializeMicrobial:false});s.campaign.act=5;s.event=null;s.late.mother.elapsed=119;const original=structuredClone(s.late);let calls=[];const api={event(s,id,eyebrow,title,body,choices){calls.push(id);s.event={id,eyebrow,title,body,choices};}};
 lateTick(s,{},1,api);assert.equal(s.late.mother.elapsed,120);assert.equal(s.late.mother.stage,original.mother.stage);assert.deepEqual(calls,[]);assert.deepEqual(s.late.ark,original.ark);
 s.deprecatedPathsEnabled=true;lateTick(s,{},.25,api);assert.deepEqual(calls,['late_contact']);const pending=structuredClone(s.event);s.deprecatedPathsEnabled=false;lateTick(s,{},1,api);assert.deepEqual(s.event,pending);
 s.event=null;s.late.mother.stage='contact';s.late.mother.elapsed=240;lateTick(s,{},1,api);assert.equal(calls.length,1);s.deprecatedPathsEnabled=true;lateTick(s,{},.25,api);assert.equal(s.event.id,'late_demands');assert.match(s.event.choices[0].description,/Lesser paths/);
});
test('distributed self scenes require commanded hearts and branches, not daughter-owned minds',()=>{
 const s=createGame('hollow',{initializeMicrobial:false});const extras=s.sites.filter(x=>x.id!=='hollow').slice(0,2);for(const x of extras){x.owned=true;x.ruined=false;x.organs.heart=1;}s.campaign.daughters=[{id:'daughter-a',status:'independent',holdings:extras.map(x=>x.id)}];assert.equal(event('story_two_mornings').when(s),false);assert.equal(event('story_night_timetable').when(s),false);s.campaign.daughters=[];assert.equal(event('story_two_mornings').when(s),true);assert.equal(event('story_night_timetable').when(s),true);
});
test('water birthplace scene cannot relabel a relocated heart as its original shore',()=>{
 const s=createGame('reservoir',{initializeMicrobial:false});s.totalGathered=100;const origin=s.sites.find(x=>x.id==='reservoir');origin.organs.feeder=1;assert.equal(event('story_water_birth').when(s),true);origin.core=false;origin.organs.heart=0;origin.owned=false;const newHome=s.sites.find(x=>x.id==='quarry');newHome.owned=true;newHome.core=true;newHome.organs.feeder=1;assert.equal(event('story_water_birth').when(s),false);
});
test('the shared reviewed primary scene set supports actual open, paid response and exact current-save restore',()=>{
 assert.equal(STORY_EVENTS.filter(e=>isPrimaryStoryId(e.id)).length,15);assert.equal(isPrimaryStoryId('story_marsh_remembered_current'),false);assert.equal(isPrimaryStoryId('story_returned_bottle'),false);
 const s=createGame('hollow',{initializeMicrobial:false});s.elapsed=200;s.sites.find(x=>x.id==='hollow').organs.collector=1;s.sites.find(x=>x.id==='hollow').organCosts.collector=[18];s.organs.collector=1;s.sites.find(x=>x.id==='hollow').biomass=40;s.biomass=40;s.event=null;const offer=storyView(s).offers.find(x=>x.id==='story_crown_shadow');assert(offer);assert(storyAction(s,'story-open',{id:offer.id,eventKey:offer.eventKey}).ok);const before=s.sites.find(x=>x.id==='hollow').biomass;assert(act(s,'choice',{id:'story_crown_shadow_camouflage'}).ok);assert.equal(s.sites.find(x=>x.id==='hollow').biomass,before-8);assert.equal(s.stance,'conceal');assert.equal(s.story.records.at(-1).eventId,'story_crown_shadow');assert.deepEqual(restoreGame(structuredClone(s)),s);
});

test('naming uses learned language without resurrecting a held, retained or consumed visitor',async()=>{
 const {identityEvent,identityTick,restoreIdentity}=await import('../src/identity.js');
 for(const custody of ['held','incorporated','consumed','released']){const s=createGame('hollow',{initializeMicrobial:false});s.flags.encounter=true;s.visitorCustody={state:custody};s.flags.visitorLost=custody==='consumed';s.identity.moment='ready';s.identity.communication=60;s.identity.unlockedAt=60;s.elapsed=60;s.discoveries.push('language');s.event=null;s.paused=false;identityTick(s,{},.25);assert.equal(s.event.id,'identity_name');assert.doesNotMatch(s.event.body,/Ilya’s voice|Today a voice asks|You recognize her/);assert.match(s.event.body,/turn inward/);if(custody==='held')assert.match(s.event.body,/alive in your restraint/);if(custody==='incorporated')assert.match(s.event.body,/independent identity ended/);assert.deepEqual(s.event,identityEvent(s));const saved=structuredClone(s.identity);s.event.body="Ilya’s voice has become familiar.";assert.deepEqual(restoreIdentity(saved,s),saved);assert.deepEqual(s.event,identityEvent(s));}
});
