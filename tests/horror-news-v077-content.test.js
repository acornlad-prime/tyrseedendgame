import test from 'node:test';
import assert from 'node:assert/strict';
import {HORROR_V077_NEWS_ARCS as arcs,HORROR_V077_NEWS_ARC_ARTICLES as articles} from '../src/horror-news-arcs-v077-content.js';
import {LIVING_CONFLICT_CAPABILITIES} from '../src/living-conflict-content.js';
test('v077 curated chains have complete immutable four-slot article definitions',()=>{
 assert.equal(arcs.length,12);assert.equal(articles.length,48);
 assert.equal(new Set(articles.map(a=>a.id)).size,articles.length);
 for(const arc of arcs){
  assert.match(arc.id,/^horror-v077-/);assert.equal(arc.kind,'causal');assert.equal(arc.distinctReceipts,true);
  assert.equal(arc.steps.length,2);assert.deepEqual(Object.keys(arc.resolutions),['continued','disrupted']);
  const rows=arc.articleIds.map(id=>articles.find(a=>a.id===id));assert.ok(rows.every(Boolean));
  rows.forEach((a,i)=>{assert.equal(a.arcId,arc.id);assert.equal(a.stage,i<2?i+1:3);assert.equal(a.branch,i<2?null:i===2?'continued':'disrupted');assert.ok(a.body.split(/\s+/).length>=60);assert.ok(a.body.length<5000);});
 }
});
test('physical scene continuations require one named site, never a regional join',()=>{
 for(const a of arcs.filter(a=>a.sceneAtOpeningSite)){
  assert.equal(a.steps[0].requiresEventSite,true);assert.equal(a.requiresInhabitedOrigin,true);
  assert.equal(a.requiresOpeningReporter,true);assert.equal(typeof a.allowDestroyedOriginResolution,'boolean');
  for(const step of [a.steps[1],...Object.values(a.resolutions)])assert.equal(step.link,'site');
 }
});
test('all anatomy gates refer to real native capabilities and human-loss endings require processing',()=>{
 for(const a of arcs)for(const step of [...a.steps,...Object.values(a.resolutions)]){
  if(step.capability)assert.ok(LIVING_CONFLICT_CAPABILITIES.includes(step.capability),step.capability);
  if(step.triggers.includes('consumption')||step.triggers.includes('catastrophe'))assert.deepEqual(step.eventKinds,['people-processed']);
 }
});
test('food threads retain source research rather than connecting unrelated regional events',()=>{
 const food=arcs.filter(a=>!a.sceneAtOpeningSite);assert.equal(food.length,2);
 for(const a of food){for(const step of [...a.steps,...Object.values(a.resolutions)])assert.deepEqual(step.eventKinds,['food-vulnerability']);
 for(const step of [a.steps[1],...Object.values(a.resolutions)])assert.ok(['institution','food-source'].includes(step.link));}
});
test('retired footbridge never returns and prose avoids evidence-caveat endings',()=>{
 assert.ok(!arcs.some(a=>/footbridge/.test(a.id)));
 for(const a of articles)assert.doesNotMatch(a.body,/does not (?:prove|establish)|not (?:a|an) (?:road clearance|rescue receipt)|news arrives|reaches the briefing/i);
});
test('onward research names a genuinely new institution and collector remains light anatomy',()=>{
 assert.equal(arcs.find(a=>a.id==='horror-v077-shared-weakness').resolutions.disrupted.newInstitution,true);
 for(const id of ['H077013','H077035']){
  const body=articles.find(a=>a.id===id).body;
  assert.match(body,/daylight|light/);assert.match(body,/membrane/);
  assert.doesNotMatch(body,/gather(?:ing)? (?:surface|material)|loose material/);
 }
});
