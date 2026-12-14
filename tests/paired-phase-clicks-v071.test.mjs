import test from 'node:test';import assert from 'node:assert/strict';
import {summarizeEvents,open,assertNativeWaitStop,huntSurveyReady,integrationReady} from '../scripts/helpers/paired-phase-clicks-v071.mjs';
import {CASES,BASELINE_COMMIT} from '../scripts/prepare-paired-phase-clicks-v071.mjs';
import {assertResume,selectedArms} from '../scripts/paired-phase-clicks-v071.mjs';
const event=(type,dataset={},more={})=>({scope:'gameplay',type,trusted:true,tag:'BUTTON',dataset,...more});
test('DOM events distinguish actual order, native control, QA save and parameter edits',()=>{const r=summarizeEvents([event('click',{action:'build'}),event('click',{action:'pause'}),event('click',{advanceUntilCommit:'{}'}),event('click',{invasionReview:'review'}),event('click',{invasionDismiss:''}),event('click',{}, {tag:'SUMMARY',repeatOrdinal:2}),event('change',{}, {tag:'SELECT',trusted:false}),event('keydown',{}, {key:'2'}),event('input',{}, {tag:'INPUT'}),event('click',{ui:'save'},{scope:'control',trusted:false}),event('click',{ui:'begin-life'},{scope:'setup'})]);assert.equal(r.automatedTrustedClicks,6);assert.equal(r.byPurpose.commitment,1);assert.equal(r.byPurpose['native-time-control'],2);assert.equal(r.byPurpose.review,1);assert.equal(r.byPurpose.cancellation,1);assert.equal(r.programmaticSaveClicks,1);assert.equal(r.selectChanges,1);assert.equal(r.untrustedChanges,1);assert.equal(r.keyboardEvents,1);assert.equal(r.inputEvents,1);assert.equal(r.humanClicks,null);});
test('all six meaningful phases, original pre-plan baseline and no manufactured canceled orders',()=>{assert.equal(CASES.length,6);assert.equal(BASELINE_COMMIT,'e170d139f0368f9ef63e597c9ae5ffcf7d8dc1dd');assert(CASES.find(c=>c.id==='early-feeding').endpoint.includes('installed'));assert(CASES.find(c=>c.id==='continental-growth').endpoint.includes('shipment'));assert(CASES.find(c=>c.id==='integration').endpoint.includes('ending'));assert.equal(CASES.find(c=>c.id==='regional-expansion').commands.length,2);});
test('resume rejects source/input/build drift and only retains successful exact contracts',()=>{const identity={baselineSource:'b',currentSource:'a',inputs:{early:'i'},builds:{before:'x',after:'y'},recipeSha256:'r',contracts:{early:'c'}};const prior={identity,sessions:[{id:'early--before',caseId:'early',passed:true,contractSha256:'c'},{id:'early--after',caseId:'early',passed:false,contractSha256:'c'}]};assert.equal(assertResume(prior,identity).length,1);for(const key of ['baselineSource','currentSource','inputs','builds','recipeSha256'])assert.throws(()=>assertResume(prior,{...identity,[key]:'changed'}));});

test('raw dispatched count retains a documented harness diagnostic separately from objective clicks',()=>{
 const rows=[event('click',{tab:'operations'},{sequence:1}),event('click',{}, {sequence:2,tag:'SUMMARY',segment:'original',excludedFromObjective:'Unrelated child disclosure'}),event('click',{invasionReview:'cargo'},{sequence:3})];
 const r=summarizeEvents(rows);assert.equal(r.automatedTrustedClicks,3);assert.equal(r.objectiveTrustedClicks,2);assert.equal(r.diagnosticTrustedClicks,1);assert.deepEqual(r.objectiveExclusions,[{sequence:2,segment:'original',reason:'Unrelated child disclosure'}]);assert.equal(rows[1].scope,'gameplay');
});
test('disclosure inspection awaits lazy attachment and never opens an unrelated child of open details',async()=>{
 const calls=[],el={tagName:'DETAILS',open:true};const loc={waitFor:async()=>calls.push('attached'),evaluate:async fn=>fn(el),locator:selector=>{calls.push(selector);return {all:async()=>[],count:async()=>{throw Error('Must not inspect unrelated child')}};}};
 await open({},loc);assert.deepEqual(calls,['attached','xpath=ancestor::details']);
});

test('close survey decision stop is accepted only for the same fully revealed paid sortie',()=>{
 const state=(id,status,revealed,seconds)=>({planetaryAwakening:{hunt:{sorties:[{id,status,encounter:{revealed,surveySeconds:seconds}}]}},advanceUntil:{last:{status:'decision'}}});
 const before=state('h1','surveying',false,0),after=state('h1','staging',true,60);
 assert.doesNotThrow(()=>assertNativeWaitStop(before,after,{targetRef:'late-hunt:h1:surveying'}));
 for(const [s,ref]of [[state('h1','staging',false,60),'late-hunt:h1:surveying'],[state('h1','staging',true,59),'late-hunt:h1:surveying'],[state('h2','staging',true,60),'late-hunt:h1:surveying'],[after,'late-integration:x']])assert.throws(()=>assertNativeWaitStop(before,s,{targetRef:ref}));
});

test('read-only hunt/integration section inspection does not open optional direct-child reports',async()=>{
 const calls=[],el={tagName:'SECTION'};const loc={waitFor:async()=>calls.push('attached'),evaluate:async fn=>fn(el),locator:selector=>{calls.push(selector);return {all:async()=>[],count:async()=>{throw Error('Optional child report must remain untouched')}};}};
 await open({},loc,{openChild:false});assert.deepEqual(calls,['attached','xpath=ancestor::details']);
});

test('one-arm execution is explicit while final scope still requires both arms',()=>{assert.deepEqual(selectedArms(null),['before','after']);assert.deepEqual(selectedArms({executeArms:['before']}),['before']);for(const arms of [[],['before','before'],['unknown']])assert.throws(()=>selectedArms({executeArms:arms}));});
test('ordinary native clock endpoints require real revealed survey and paid coherent readiness',()=>{const hunt={planetaryAwakening:{hunt:{sorties:[{id:'planetary-hunt-1',status:'staging',encounter:{revealed:true,surveySeconds:60}}]}}};assert(huntSurveyReady(hunt));hunt.planetaryAwakening.hunt.sorties[0].status='surveying';assert(!huntSurveyReady(hunt));const integration={planetaryAwakening:{integration:{completedAt:100,activeSeconds:180,lastFactor:1}}};assert(integrationReady(integration));integration.planetaryAwakening.integration.completedAt=null;assert(!integrationReady(integration));integration.planetaryAwakening.integration.completedAt=100;integration.planetaryAwakening.integration.lastFactor=0.5;assert(!integrationReady(integration));});
