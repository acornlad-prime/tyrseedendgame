import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createGame } from '../src/engine.js';
import { newDaughter } from '../src/governance.js';
import { STORY_EVENTS } from '../src/story-content.js';
import { storyView, restoreStory } from '../src/story.js';
import { LIFE_STORY_ARCS, LIFE_STORY_SCENES } from '../src/life-story-content.js';
import { lifeStoryAction, lifeStoryView } from '../src/life-story.js';
import { lifeStoryMoment } from '../src/life-story-ui.js';
import { BOND_VISITS } from '../src/experience-bonds-content.js';
import { storyOffersPanel } from '../src/story-ui.js';
import { NARRATIVE_TOKENS, resolveNarrativeText, motherQuestionCallback, brackenBelief } from '../src/narrative-cohesion.js';
import { endingBody, endingLedger, endingPortrait } from '../src/epilogue.js';
const at=(s,id)=>s.sites.find(x=>x.id===id);
const ready=()=>{const s=createGame();s.flags.encounter=true;s.discoveries.push('language');s.elapsed=1000;s.campaign.act=5;s.event=null;return s;};
const context=(id,contact='Ilya',more={})=>({eventId:id,openedAt:1000,sourceSiteId:'hollow',focusSiteId:'hollow',daughterId:null,daughterPlaceId:null,contact,...more});
const record=(s,id,choice,time=10)=>s.story.records.push({...context(id),openedAt:undefined,eventId:id,choiceId:`${id}_${choice}`,time});
const prose=(s,id,contact='Ilya')=>resolveNarrativeText(s,STORY_EVENTS.find(e=>e.id===id).body,{contact});
const finish=(s,resolution='separate')=>{s.name='Undertow';s.ending={kind:'inheritance',title:'A chosen future',body:'Old generic ending'};s.late.outcome={resolution,siteId:'cinderbelt',inheritance:{priority:'cultivate',natives:'partner',autonomy:'free'}};return s;};

test('narrative pass preserves all 85 canonical scene identities and every preexisting mechanical effect',()=>{
 assert.equal(STORY_EVENTS.length,85);assert.equal(LIFE_STORY_ARCS.length,6);
 const fingerprint=createHash('sha256').update(JSON.stringify(STORY_EVENTS.map(e=>({id:e.id,choices:e.choices.map(c=>({id:c.id,effects:c.effects}))})))).digest('hex');
 assert.equal(fingerprint,'d1a389778aebd2e5b495b848ddee0f182ba6ce5665d6954ee40de8471c487d9b');
});

test('every conditional passage renders bounded, nonempty, read-only prose for both contacts and all four sibling outlooks',()=>{
 const s=ready();
 for(const contact of ['Ilya','Sora'])for(const personality of ['consumer','cultivator','wanderer','loyalist']){
  s.sibling.personality=personality;const before=structuredClone(s);
  for(const token of NARRATIVE_TOKENS){const text=resolveNarrativeText(s,`{narrative:${token}}`,{contact});assert.ok(text.length>80&&text.length<5000,token);assert.ok(!text.includes('{narrative:'),token);}
  assert.deepEqual(s,before);
 }
 assert.throws(()=>resolveNarrativeText(s,'{narrative:unwritten}'),/Unknown authored/);
});

test('Ilya and Sora keep different early, ordinary, public and late histories',()=>{
 const s=ready();
 for(const id of ['story_word_for_hunger','story_name_a_door','story_contact_map','story_public_record','story_contact_last_bottle','story_conduit_labels','story_hollow_guestbook']){
  const ilya=prose(s,id,'Ilya'),sora=prose(s,id,'Sora');assert.notEqual(ilya,sora,id);assert.match(ilya,/Ilya/);assert.match(sora,/Sora/);
 }
 assert.match(prose(s,'story_public_record','Sora'),/earlier page, folded around a photograph/);
 assert.match(prose(s,'story_contact_last_bottle','Sora'),/no message attributed to Ilya/);
 const table=BOND_VISITS.find(v=>v.id==='bottle-table');
 assert.match(table.body(s,{actorId:'ilya',siteId:'hollow'}),/Terrible table/);
 assert.doesNotMatch(table.body(s,{actorId:'sora',siteId:'hollow'}),/Terrible table/);
 assert.match(table.body(s,{actorId:'sora',siteId:'hollow'}),/distance for today/);
 const rain=BOND_VISITS.find(v=>v.id==='rain-lesson');assert.match(rain.body(s,{actorId:'sora'}),/come home wet/);
});

test('bound historical contact identity overrides present flags, while an interrupted living correspondence cannot substitute Sora for Ilya',()=>{
 const s=ready();s.flags.visitorLost=true;
 assert.match(resolveNarrativeText(s,'{narrative:public}',{contact:'Ilya'}),/Ilya brings/);
 s.flags.visitorLost=false;assert.match(resolveNarrativeText(s,'{narrative:public}',{contact:'Sora'}),/Sora has read the proposed official history/);
 assert.equal(lifeStoryAction(s,'life-story-open',{id:'contact'}).ok,true);
 s.flags.visitorLost=true;const v=lifeStoryView(s);
 assert.match(v.pending.body,/Ilya did not return/);assert.match(v.pending.body,/Sora cannot take over/);
 assert.equal(v.pending.choices.length,1);assert.match(v.pending.choices[0].id,/:archive$/);
});

test('Consumer Bracken never becomes an unsolicited cultivation teacher; its disagreement remains in the choices',()=>{
 const s=ready(),v=BOND_VISITS.find(v=>v.id==='bracken-observation'),ctx={siteId:'hollow',actorId:'sibling'};
 s.sibling.personality='consumer';assert.match(v.body(s,ctx),/quick meal/);assert.match(v.body(s,ctx),/cultivation would be your disagreement/);
 assert.match(v.choices(s,ctx).find(c=>c.id==='cultivate').label,/despite Bracken/);
 assert.match(prose(s,'story_bracken_second_voice'),/take enough to thicken this part/);
 s.sibling.personality='cultivator';assert.match(v.body(s,ctx),/second would have been/);assert.match(prose(s,'story_bracken_second_voice'),/Leave them enough for next season/);
 const beliefs=['consumer','cultivator','wanderer','loyalist'].map(personality=>{s.sibling.personality=personality;return brackenBelief(s);});assert.equal(new Set(beliefs).size,4);
});

test('Mara progresses from labor to emergency authority, a lost vote and ordinary government, without replaying the umbrella lesson',()=>{
 const s=ready();s.campaign.city.status='sheltered';const arc=LIFE_STORY_ARCS.find(a=>a.id==='leader'),ctx={id:'leader',actorId:'mara',siteId:'metropolis'};
 const text=arc.scenes.map((sc,stage)=>sc.body(s,{...ctx,stage}));
 for(const [i,phrase]of ['night roster','emergency crew','lost the vote','street market'].entries())assert.ok(text[i].includes(phrase));
 assert.doesNotMatch(text.join(' '),/umbrella|landlord/);
 s.campaign.city.status='consumed';at(s,'metropolis').population=0;
 for(const [stage,sc]of arc.scenes.entries()){const body=sc.body(s,{...ctx,stage});assert.match(body,/archive/);assert.doesNotMatch(body,/Mara sends the next agenda|Mara has lost a vote/);}
 assert.equal(BOND_VISITS.find(v=>v.id==='mara-anniversary').bind(s),null);
});

test('Mother has a survival motive, a real argument for obedience and a hunger question with three distinct earned callbacks',()=>{
 const s=ready();assert.match(prose(s,'story_mother_designation'),/You survived/);assert.match(prose(s,'story_mother_table_places'),/bodies that must be fed/);assert.match(prose(s,'story_mother_legacy_question'),/how long a new body could live while it waited for an answer/);
 assert.equal(motherQuestionCallback(s),'');
 for(const [choice,phrase]of [['question','what a younger mind might ask'],['certainty','defended giving a young mind a purpose'],['pause','let the question rest there']]){
  s.story.records=[];record(s,'story_mother_legacy_question',choice);assert.ok(motherQuestionCallback(s).includes(phrase));
  assert.equal(motherQuestionCallback(s,{time:5}),'','future decisions cannot be recalled by an earlier historical moment');
 }
 const certainty=STORY_EVENTS.find(e=>e.id==='story_mother_legacy_question').choices.find(c=>c.id.endsWith('_certainty'));
 assert.match(resolveNarrativeText(s,certainty.outcome),/Something they can do before they understand/);
});

test('live narrative does not expose raw earlier choice IDs or payment totals, while correspondence receipts remain separately inspectable',()=>{
 const s=ready(),sc=LIFE_STORY_SCENES.find(sc=>sc.id==='contact-callback');
 s.lifeStory.records.push({threadId:'contact',stage:0,choiceId:'gift',command:'diplomatic-gift',paid:60,actorId:'ilya'});
 const body=sc.body(s,{id:'contact',actorId:'ilya',stage:3});assert.match(body,/sent material into other hands/);assert.doesNotMatch(body,/choiceId|diplomatic-gift|60 biomass|Earlier you chose/);
 const view={lifeStory:{pending:{id:'receipt-test',name:'A reply',category:'relationship',siteName:'Hollow',title:'The next morning',body:'Someone answers.',choices:[],receipt:{status:'completed',summary:'60 biomass was actually committed.'}}}};
 const html=lifeStoryMoment(s,view);assert.match(html,/<details class="narrative-receipt"><summary>Work and payment record/);assert.match(html,/60 biomass/);
});

test('birth and consequence accounting moves into view-only evidence; save event shape does not change',()=>{
 const s=ready(),d=newDaughter(s,'daughter-1',at(s,'marsh'));d.name='Aster';s.campaign.daughters.push(d);
 s.descendants.records=[{daughterId:d.id,siteId:'marsh',inheritance:{priority:'consume',natives:'avoid',autonomy:'bound'},reserveAtBirth:210}];
 s.story.pending=context('story_daughter_first_breath','Ilya',{daughterId:d.id,daughterPlaceId:'marsh'});
 const v=storyView(s);assert.match(v.pending.evidence,/Reserve at birth: 210/);assert.doesNotMatch(v.pending.body,/210|bound autonomy|paid body/);
 s.event={id:v.pending.id,eyebrow:v.pending.eyebrow,title:v.pending.title,body:v.pending.body,choices:v.pending.choices.map(({disabledReason,exit,harmless,...choice})=>choice)};s.paused=true;
 restoreStory(structuredClone(s.story),s);assert.equal(Object.hasOwn(s.event,'evidence'),false);
 const html=storyOffersPanel({story:{offers:[{...v.pending,eventKey:'birth',act:2,thread:'daughter'}]}});assert.match(html,/<summary>Historical record/);assert.match(html,/210/);
});

test('ending foregrounds the most-developed relationship and an irreversible cost before Mother, while the ledger preserves everyone',()=>{
 const s=finish(ready()),d=newDaughter(s,'daughter-1',at(s,'marsh'));d.name='Aster';d.status='independent';s.campaign.daughters.push(d);s.flags.visitorLost=true;s.flags.pactOffered=true;
 s.lifeStory.records=[0,1,2].map(stage=>({actorId:d.id,threadId:'first-daughter',stage,sceneId:LIFE_STORY_ARCS.find(a=>a.id==='first-daughter').scenes[stage].id,choiceId:'remember',command:null,paid:0,siteId:'marsh',time:stage}));
 const portrait=endingPortrait(s),body=endingBody(s);assert.equal(portrait.relationshipId,d.id);assert.match(portrait.relationship,/Aster/);assert.match(portrait.cost,/Ilya never returned/);assert.ok(body.indexOf('Aster')<body.indexOf('Ilya never returned'));assert.ok(body.indexOf('Ilya never returned')<body.indexOf('You chose a beginning'));
 const ledger=endingLedger(s);for(const phrase of ['Aster','Sora','No compact with Mother','No materially founded descendant'])assert.ok(ledger.includes(phrase),phrase);
 assert.ok(body.length<2500);assert.doesNotMatch(body,/actual encounters|serviceSeconds|No compact with Mother/);
});

test('ending cannot resurrect a lost daughter, conscript an integrated one’s consent, or claim a displaced city still lives at Leth',()=>{
 const s=finish(ready()),d=newDaughter(s,'daughter-1',at(s,'marsh'));d.name='Aster';d.status='lost';s.campaign.daughters.push(d);
 assert.match(endingPortrait(s).relationship,/no longer answers/);assert.doesNotMatch(endingPortrait(s).relationship,/She agreed/);
 d.status='integrated';s.daughterPlans.records.push({daughterId:d.id,kind:'coerce',status:'completed'});assert.match(endingPortrait(s).relationship,/by force/);assert.doesNotMatch(endingPortrait(s).relationship,/She agreed/);
 s.campaign.daughters=[];s.campaign.city.status='evacuated';s.flags.encounter=false;assert.match(endingPortrait(s).relationship,/people carried the city’s names to new addresses, leaving the old streets behind/);assert.doesNotMatch(endingPortrait(s).relationship,/beneath your canopy/);
});

test('all five final answers are distinct, and only an earned Mother question receives a payoff',()=>{
 const s=finish(ready()),answers=[];
 for(const resolution of ['join','resist','bargain','replace','separate']){s.late.outcome.resolution=resolution;answers.push(endingPortrait(s).mother);assert.doesNotMatch(endingBody(s),/Mother answered your question about her hunger/);}
 assert.equal(new Set(answers).size,5);assert.match(answers[0],/agreed to take up your part in supplying the family/);assert.match(answers[3],/instructions waiting for the next young body/);
 record(s,'story_mother_legacy_question','question');assert.match(endingBody(s),/Mother answered your question about her hunger/);
 assert.match(endingBody(s),/No descendant has yet been born from these preparations/);assert.doesNotMatch(endingBody(s),/descendants already born/);
});

test('an extinction ending has no newly achieved future, and every ending/ledger renderer is pure',()=>{
 const s=ready();s.name='Undertow';s.stats.lost=400;s.ending={kind:'extinction',body:'The last heart is gone.'};const before=structuredClone(s),body=endingBody(s);
 assert.match(body,/Undertow: The last heart is gone/);assert.match(body,/400 biomass/);assert.doesNotMatch(body,/prepared inheritance|chose belonging|chose a beginning/);endingLedger(s);endingPortrait(s);assert.deepEqual(s,before);
});

test('defining contact counts early language and threshold scenes as well as later contact-named scenes',()=>{
 const s=finish(ready());const d=newDaughter(s,'daughter-1',at(s,'marsh'));s.campaign.daughters.push(d);
 record(s,'story_returned_bottle','witness');record(s,'story_word_for_hunger','distinction',20);record(s,'story_name_a_door','knock',30);
 assert.equal(endingPortrait(s).relationshipId,'contact');
});
