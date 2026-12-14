/** Integration only. The existing simulation owns all material, people and rights. */
import { createLifeBody, lifeBodyAction, lifeBodyTick, lifeBodyView, restoreLifeBody } from './life-body.js';
import { createLifeStory, lifeStoryAction, lifeStoryTick, lifeStoryView, restoreLifeStory } from './life-story.js';
import { createLifePolitics, lifePoliticsAction, lifePoliticsTick, lifePoliticsView, restoreLifePolitics } from './life-politics.js';
import { createLifeWorld, initializeLifeWorld, lifeWorldAction, lifeWorldTick, lifeWorldView, restoreLifeWorld } from './life-world.js';
import { createLifeRhythm, lifeRhythmAction, lifeRhythmTick, lifeRhythmView, restoreLifeRhythm } from './life-rhythm.js';

export function createLifeExpansion(s,initialize=true){
  s.lifeBody=createLifeBody(s);s.lifeStory=createLifeStory(s);s.lifePolitics=createLifePolitics(s);
  s.lifeWorld=createLifeWorld(s);s.lifeRhythm=createLifeRhythm(s);
  if(initialize)initializeLifeWorld(s);
}
export function restoreLifeExpansion(raw,s,legacy){
  s.lifeWorld=restoreLifeWorld(raw.lifeWorld,s,legacy);
  s.lifeBody=restoreLifeBody(raw.lifeBody,s,legacy);
  s.lifePolitics=restoreLifePolitics(raw.lifePolitics,s,legacy);
  // Hunger restores later in the engine. Its native validator will check this
  // same ledger; story receipts need its exact IDs rather than a fresh default.
  s.lifeStory=restoreLifeStory(raw.lifeStory,s,legacy,raw.hungerSovereignty);
  s.lifeRhythm=restoreLifeRhythm(raw.lifeRhythm,s,legacy);
  if(lifeDecisionPending(s))s.paused=true;
}
export const lifeDecisionPending=s=>s.lifeStory?.pending||null;
export function lifeExpansionView(s,api,f){
  return {lifeBody:lifeBodyView(s,api,f),lifeStory:lifeStoryView(s,api,f),
    lifePolitics:lifePoliticsView(s,api,f),lifeWorld:lifeWorldView(s,api,f),lifeRhythm:lifeRhythmView(s,api,f)};
}
export function lifeExpansionAction(s,action,p,api){
  for(const [prefix,handler] of [['life-body-',lifeBodyAction],['life-story-',lifeStoryAction],['life-politics-',lifePoliticsAction],['life-world-',lifeWorldAction],['life-rhythm-',lifeRhythmAction]])
    if(action.startsWith(prefix))return handler(s,action,p,api)||{ok:false,message:'This action is not available.'};
  return null;
}
export function lifeExpansionTick(s,f,dt,api){
  lifeBodyTick(s,f,dt,api);lifeWorldTick(s,f,dt,api);lifePoliticsTick(s,f,dt,api);
  lifeStoryTick(s,f,dt,api);lifeRhythmTick(s,f,dt,api);
  if(lifeDecisionPending(s))s.paused=true;
}
