import assert from 'node:assert/strict';
import { step as engineStep, act, getView } from '../../src/engine.js';

let supplementalDriver = null;
// Scoped, opt-in acceptance policy. The callback must use public actions only.
export function useSupplementalStoryDriver(driver) {
  const previous = supplementalDriver; supplementalDriver = driver;
  return () => { supplementalDriver = previous; };
}

// Focused mechanics journeys decline supplemental offers through ordinary UI
// choices. Story tests exercise all 207 alternatives separately. Core campaign
// decisions remain visible to their existing drivers; no timer or actor is disabled.
export function resolveSupplementalStory(s){
 if(supplementalDriver?.(s))return true;
 // Legacy mechanism journeys keep their already-earned ending explicitly;
 // dedicated experience scenarios exercise the additional staged undertaking.
 if(s.experienceFinales?.resolution?.pendingEnding&&!s.event&&!s.lifeStory?.pending){const result=act(s,'life-finale-keep-ending');assert.equal(result.ok,true,result.message);return true;}
 if(s.lifeStory?.pending&&!s.event&&!s.ending){const result=act(s,'life-story-defer');assert.equal(result.ok,true,result.message);if(s.paused&&!s.event&&!s.lifeStory.pending){const resumed=act(s,'pause');assert.equal(resumed.ok,true,resumed.message);}return true;}
  if(s.event?.id==='identity_name'){const result=act(s,'choice',{id:'wait'});assert.equal(result.ok,true,result.message);return true;}
  if(!s.event?.id.startsWith('story_'))return false;
  const choices=getView(s).story.pending.choices;
  const exit=choices.find(c=>c.harmless&&!c.disabledReason)||choices.find(c=>c.exit&&!c.disabledReason); 
  assert.ok(exit,'An authored moment must retain a legal exit');
  const result=act(s,'choice',{id:exit.id});assert.equal(result.ok,true,result.message);
  return true;
}
export function step(s,seconds){
  resolveSupplementalStory(s);
  if(s.paused||s.event||s.ending)return engineStep(s,seconds);
  const target=s.elapsed+Math.min(seconds,3600)*s.speed;
  engineStep(s,seconds);
  for(let i=0;i<100&&resolveSupplementalStory(s)&&s.elapsed<target&&!s.ending;i++)engineStep(s,(target-s.elapsed)/s.speed);
  return s;
}
