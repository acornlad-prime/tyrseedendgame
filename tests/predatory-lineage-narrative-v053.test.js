import test from 'node:test';
import assert from 'node:assert/strict';
import {STORY_EVENTS} from '../src/story-content.js';
import {isPrimaryStoryId} from '../src/story.js';
import {PREDATORY_STORY_CALLBACKS,predatoryLineageHistory,predatoryLineagePassages} from '../src/predatory-lineage-history.js';
import {planetaryEndingHistory,planetaryEndingHistoryPanel} from '../src/planetary-ending-history.js';
import {planetaryMilestoneNews} from '../src/planetary-milestone-news.js';
import {loadMindInputs,MIND_INPUT_SELECTION} from '../scripts/helpers/planetary-mind-browser-checkpoint.mjs';
import {restoreGame} from '../src/engine.js';

const record=(eventId,choice,time=10)=>({eventId,choiceId:`${eventId}_${choice}`,time,sourceSiteId:'hollow',focusSiteId:'hollow'});
const state=()=>({elapsed:100,origins:{id:'hollow'},sites:[],story:{records:[]}});
const text=s=>predatoryLineagePassages(s).map(r=>r.text).join(' ');
test('all fifteen active stories and every actual choice have distinct bounded callbacks, no secondary revival',()=>{
 const events=STORY_EVENTS.filter(e=>isPrimaryStoryId(e.id));
 assert.equal(events.length,15);assert.deepEqual(Object.keys(PREDATORY_STORY_CALLBACKS).sort(),events.map(e=>e.id).sort());
 for(const e of events){const rendered=[];for(const choice of e.choices){const s=state();s.story.records=[{...record(e.id,''),choiceId:choice.id}];const before=structuredClone(s),r=predatoryLineageHistory(s).find(p=>p.id===`lineage-${e.id}`);assert(r,choice.id);assert.match(r.receipts[0].choiceId,new RegExp(choice.id+'$'));assert.doesNotMatch(r.text,/undefined|\{home\}|\{place\}/);rendered.push(r.text);assert.deepEqual(s,before);}assert.equal(new Set(rendered).size,e.choices.length);}
 const s=state();s.story.records=[record('story_returned_bottle','listen'),record('story_first_scar','invented'),record('story_first_scar','repair',101)];assert.equal(predatoryLineageHistory(s).length,1);
});
test('all four origins remain the recorded origin after relocation, without present-place or surviving-memory claims',()=>{
 const seen=[];for(const id of ['hollow','marsh','quarry','reservoir']){const s=state();s.origins.id=id;s.selectedSite='elsewhere';s.sites=[{id:'elsewhere',core:true,name:'A new heart'}];const r=predatoryLineagePassages(s)[0];seen.push(r.text);assert.match(r.text,/recorded beginning/);assert.match(r.text,/not a report.*present condition/);assert.match(r.text,/original memory tissue survives/);assert.doesNotMatch(r.text,/A new heart/);}assert.equal(new Set(seen).size,4);assert.deepEqual(predatoryLineageHistory({elapsed:100}),[]);
});
test('reserve and repair callbacks describe the paid historical decision, never restore present policy or anatomy',()=>{
 const s=state();s.story.records=[record('story_two_mornings','reserve')];s.currentReserve=999;const reserve=text(s);s.story.records=[record('story_two_mornings','flow')];assert.notEqual(text(s),reserve);assert.match(text(s),/40 kg.*not material created or the reserve setting in force today/);s.story.records=[record('story_first_scar','repair')];assert.match(text(s),/15 kg/);assert.match(text(s),/branch[’']s later survival must be found in its own history/);assert.equal(s.currentReserve,999);
});
test('first contact keeps capture, consumption, neural identity end and release separate across historical cutoff',()=>{
 for(const outcome of ['held','consumed','incorporated','released']){const s=state();s.visitorCustody={sourceId:'first-visitor',capturedAt:20,resolvedAt:outcome==='held'?null:80,state:outcome};const history=predatoryLineageHistory(s);assert(history.some(r=>r.id==='lineage-first-contact'));const r=history.find(r=>r.id==='lineage-first-contact');assert.match(r.text,({held:/took the first visitor alive into custody/,consumed:/later processed them/,incorporated:/independent identity ended/,released:/alive on release/})[outcome]);assert.doesNotMatch(r.text,/Ilya says|Sora says|forgiven|rescued/);const early=predatoryLineageHistory(s,{at:40,current:false}).find(r=>r.id==='lineage-first-contact');assert.match(early.text,/took the first visitor alive into custody/);assert.doesNotMatch(early.text,/later processed|incorporated living|alive on release/);assert(!predatoryLineageHistory(s,{at:10,current:false}).some(r=>r.id==='lineage-first-contact'));}
 const s=state();s.encounterConsumption={at:30,sourceId:'first-visitor'};assert.match(text(s),/consumption of the first visitor/);s.encounterConsumption={at:null,legacy:true,sourceId:'first-visitor'};assert.match(text(s),/consumption of the first visitor/);assert(!predatoryLineageHistory(s,{at:40,current:false}).some(r=>r.id==='lineage-first-contact'));
});
test('learned predation requires a completed paid receipt; cancellation counts never become captures',()=>{
 const s=state();s.microbialOrigin={siteId:'hollow',physiology:{jobs:[{status:'building',to:'predatory',completedAt:20,cost:1,massKg:3}]},cellular:{predation:{completedCount:3,capturedKg:0,lostKg:1,lastOutcome:{at:40}}}};
 assert(!predatoryLineageHistory(s).some(r=>r.id==='lineage-predatory-mesh'));
 s.microbialOrigin.physiology.jobs[0].status='completed';let r=predatoryLineagePassages(s,{context:'predation'})[0];assert.equal(r.id,'lineage-predatory-mesh');assert.match(r.text,/record alone cannot establish that a hunt succeeded/);s.microbialOrigin.cellular.predation.capturedKg=2;r=predatoryLineagePassages(s,{context:'predation'})[0];assert.match(r.text,/predator tissue actually captured/);assert.match(r.text,/own tissue, development and fuel/);assert(!predatoryLineageHistory(s,{at:10,current:false}).some(r=>r.id==='lineage-predatory-mesh'));
 const receipt=s.microbialOrigin.physiology.jobs[0];s.microbialOrigin.physiology={jobs:[],archive:{predatoryProof:receipt}};assert.equal(predatoryLineagePassages(s,{context:'predation'})[0].text,r.text);
});
test('late milestone selects an earlier relevant decision and cannot learn a later one on rerender',()=>{
 const s=state();s.story.records=[record('story_two_mornings','flow',10),record('story_rain_count','private',20)];s.planetaryAwakening={firstMaturations:[{stageId:'cortex',at:50,theaterId:'as_south',matureKg:100,humanContext:null},{stageId:'senses',at:60,theaterId:'as_south',matureKg:10,humanContext:null}]};const before=structuredClone(s),news=planetaryMilestoneNews(s);assert.match(news[0].message,/40 kg/);assert.match(news[1].message,/No signal went back/);assert.deepEqual(s,before);s.elapsed=200;s.story.records.push(record('story_night_timetable','center',150));assert.deepEqual(planetaryMilestoneNews(s),news);assert(news.every(n=>n.channel==='body-record'&&n.lineageReceipts.length));
});
test('planetary ending carries origin, encounter and chosen story while preserving all physical receipts',()=>{
 const s=state();s.encounterConsumption={at:30,sourceId:'first-visitor'};s.story.records=[record('story_mara_absence','harvest',60)];s.ending={kind:'planetary-organism',planetary:{architecture:'central',grownEquivalentMinds:5,fieldReserveKg:10}};const before=structuredClone(s),p=planetaryEndingHistory(s);assert.match(p[0].text,/Antarctic ice-core fissure/);assert.match(p[0].text,/consumption of the first visitor/);assert.match(p[1].text,/defended the harvest as your purpose/);assert(p.some(r=>r.id==='architecture'));assert(p.some(r=>r.id==='minds'));assert(p.some(r=>r.id==='remaining'));assert.match(planetaryEndingHistoryPanel(s),/defended the harvest/);assert.deepEqual(s,before);
 s.story.records=[record('story_mara_absence','city',60)];assert.match(planetaryEndingHistoryPanel(s),/named the city and accepted responsibility/);assert.doesNotMatch(planetaryEndingHistoryPanel(s),/defended the harvest/);
});
test('pinned earned supported and actual terminal inputs preserve owners and exact current saves without grants or advancement',async()=>{
 const input=await loadMindInputs({inputs:MIND_INPUT_SELECTION});for(const key of ['supported','terminal']){const s=input.fixtures[key],before=structuredClone(s),result=predatoryLineageHistory(s);assert(result.some(r=>r.id==='lineage-origin'));assert(result.every(r=>r.at===null||r.at<=s.elapsed));assert.deepEqual(s,before);assert.deepEqual(restoreGame(s),before);for(const r of result.filter(r=>r.id.startsWith('lineage-story_')))assert(s.story.records.some(e=>e.choiceId===r.receipts[0].choiceId));if(key==='terminal'){assert.equal(s.ending.kind,'planetary-organism');assert(planetaryEndingHistory(s).some(r=>r.id==='lineage-origin'));assert(planetaryEndingHistory(s).some(r=>r.id==='return'));assert.match(planetaryEndingHistoryPanel(s),/recorded beginning/);assert.deepEqual(s,before);}}
});
