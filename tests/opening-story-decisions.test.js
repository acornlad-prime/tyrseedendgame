import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, step } from '../src/engine.js';
import { storyAction, storyView, restoreStory } from '../src/story.js';
import { evolutionMotherTick, evolutionMotherAction, evolutionMotherView, restoreEvolutionMother } from '../src/evolution-mother.js';
import { evolutionMotherPanel } from '../src/evolution-mother-ui.js';

// Authored, independent module boundary, not an earned campaign or pacing save.
function boundary(id='story_mortar_seam') {
 const s=createGame('hollow',{initializeMicrobial:false});
 s.elapsed=90;s.totalGathered=24;s.exposure=12;
 const t=s.sites.find(t=>t.id==='hollow');t.biomass=20;t.organs.feeder=1;
 s.story.pending={eventId:id,openedAt:90,sourceSiteId:'hollow',focusSiteId:'hollow',daughterId:null,daughterPlaceId:null,contact:'Ilya'};
 s.event={id};return s;
}
test('opening choices debit actual reserve and set existing reversible gathering priorities',()=>{
 const conceal=boundary(),growth=boundary(),wait=boundary();
 for(const [s,id] of [[conceal,'seal'],[growth,'taste'],[wait,'wait']])assert.equal(storyAction(s,'choice',{id:`story_mortar_seam_${id}`}).ok,true);
 assert.equal(conceal.stance,'conceal');assert.equal(conceal.sites[0].biomass,14);assert.equal(conceal.stats.spent,6);assert.equal(conceal.exposure,8);
 assert.equal(growth.stance,'growth');assert.equal(growth.sites[0].biomass,20);assert.equal(growth.stats.spent,0);assert.equal(growth.exposure,15);
 assert.equal(wait.stance,'balanced');assert.equal(wait.sites[0].biomass,20);assert.equal(wait.exposure,12);
 for(const s of [conceal,growth,wait])assert.deepEqual(restoreStory(s.story,s),s.story);
 // Same real feedstock and powered feeder. One native step, no campaign traversal.
 const beforeC=conceal.totalGathered,beforeG=growth.totalGathered;
 step(conceal,.25);step(growth,.25);
 assert.ok(growth.totalGathered-beforeG>conceal.totalGathered-beforeC,'growth must actually collect faster');
 assert.ok(conceal.exposure<8);assert.ok(growth.exposure>15);
});
test('unaffordable camouflage is atomic and waiting never spends',()=>{
 const s=boundary();s.sites[0].biomass=5;const before=structuredClone(s.story);
 const result=storyAction(s,'choice',{id:'story_mortar_seam_seal'});assert.equal(result.ok,false);assert.match(result.message,/6 kg/);
 assert.equal(s.stance,'balanced');assert.equal(s.exposure,12);assert.equal(s.sites[0].biomass,5);assert.deepEqual(s.story,before);
 assert.equal(storyAction(s,'choice',{id:'story_mortar_seam_wait'}).ok,true);assert.equal(s.sites[0].biomass,5);
});
test('choice effects are shown once with units, a genuine exit and no fake daylight energy',()=>{
 const s=boundary(),v=storyView(s).pending,seal=v.choices.find(c=>c.id==='story_mortar_seam_seal'),taste=v.choices.find(c=>c.id==='story_mortar_seam_taste');
 assert.equal((seal.description.match(/Spend 6/g)||[]).length,1);assert.match(seal.description,/6 kg biomass/);assert.match(seal.description,/62%/);assert.match(taste.description,/135%/);
 assert.equal(v.choices.find(c=>c.id==='story_mortar_seam_wait').exit,true);assert.equal(seal.exit,false);
 const crown=boundary('story_crown_shadow');assert.match(storyView(crown).pending.choices.find(c=>c.id==='story_crown_shadow_unfold').description,/energy supply is unchanged/);
});
test('Mother gives concrete inherited instructions, with reflective replies distinct from quoted construction',()=>{
 const s=boundary();s.story.pending=null;s.event=null;
 evolutionMotherTick(s,{},.25);
 const api={bodyPlanOrganQuote:(_s,id)=>({cost:id==='feeder'?23:28,disabledReason:id==='shell'?'Discover defense first.':''})};
 const v=evolutionMotherView(s,api),e=v.episodes[0];
 assert.match(e.body,/not a live transmission/);assert.match(e.body,/Feeding tendrils supply biomass; the crown supplies power/);
 assert.doesNotMatch(e.body,/monument|adjusting your grip|old reflex/);assert.doesNotMatch(e.evidenceText,/already been spent/);
 const html=evolutionMotherPanel(s,v);assert.match(html,/Personal response only/);assert.match(html,/Construction lessons/);assert.match(html,/23 kg biomass/);assert.match(html,/Discover defense first/);
 const before={biomass:s.sites[0].biomass,spent:s.stats.spent,organs:structuredClone(s.sites[0].organs)};
 assert.equal(evolutionMotherAction(s,'life-mother-presence-answer',{id:e.id,choice:'keep'}).ok,true);
 assert.equal(s.sites[0].biomass,before.biomass);assert.equal(s.stats.spent,before.spent);assert.deepEqual(s.sites[0].organs,before.organs);
 assert.deepEqual(restoreEvolutionMother(s.evolutionMother,s),s.evolutionMother);
});
test('legacy first encounter remains restorable but no longer displays obsolete prose',()=>{
 const s=boundary();evolutionMotherTick(s,{},.25);const old=s.evolutionMother.episodes[0];old.title='A hand that cannot reach you';old.body='make a monument';old.evidenceText='1 biomass has already been spent in this life.';old.choice='question';
 s.evolutionMother=restoreEvolutionMother(s.evolutionMother,s);
 const v=evolutionMotherView(s);assert.equal(v.episodes[0].choice,'question');assert.equal(v.episodes[0].title,'Instructions stored in the seed');assert.doesNotMatch(v.episodes[0].evidenceText,/already been spent/);assert.equal(s.evolutionMother.episodes[0].title,'A hand that cannot reach you');
});
