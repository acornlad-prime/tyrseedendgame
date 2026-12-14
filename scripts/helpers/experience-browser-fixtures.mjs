// Explicitly prepared native UI inputs. Neither the staged anatomy nor a terminal
// snapshot is evidence of an earned campaign. Every tested transition uses act().
import assert from 'node:assert/strict';
import {createGame,act,getView,restoreGame} from '../../src/engine.js';
import {anatomy,site} from '../../tests/helpers/mobility-fixture.js';
import {createAccessAgreement,createWaterServiceAgreement} from '../../src/governance.js';
import {STORY_EVENTS} from '../../src/story-content.js';
import {lifeBodyTick} from '../../src/life-body.js';
import {experienceBodySpecimen} from '../../src/experience-body-ui.js';
import {experiencePlansPanel} from '../../src/experience-plans-ui.js';
import {experienceWorldPanel} from '../../src/experience-world-ui.js';
import {experienceBondsPanel} from '../../src/experience-bonds-ui.js';
import {experienceFinalesPanel} from '../../src/experience-finales-ui.js';

export const EXPERIENCE_BROWSER_SCENARIOS=Object.freeze([
  'Exact construction draft, interrupted edit, explicit approval, one paid step, pause and native reload',
  'Nonmodal correspondence and explicit decision, including the legacy authored-story queue',
  'Seven prepared actual-body shapes, stable scars and original-heart mark at 1440 and 390 pixels',
  'Mystery uncertainty, local survey debit, one cancellation refund, real timed evidence and reload',
  'Finite-meal warning and explicit choice with ordinary stripping, stock reservation and provenance',
  'Quiet reciprocal visit funded by the partner’s actual reserve, with no player charge',
  'Prepared terminal compatibility: new bounded aftermath replaces unchosen legacy visits without changing the earned world',
  'Authentic published v0.19 schema-18 migration without free approvals, evidence, visits or finales',
]);
// Authored choices are globally namespaced by story-content.js, including in
// native history. The browser must assert the exact stored canonical identity.
export const EXPERIENCE_STORY_CHOICE='story_returned_bottle_witness';
export const EXPERIENCE_PLAN_INPUT=Object.freeze({goalId:'shore',layoutId:'compact',siteId:'hollow',researchSiteId:'hollow',vesselId:null,budget:18,reserve:41,researchReserve:67,provision:0});
const copy=x=>structuredClone(x);
export function experienceCommand(s,action,p={}){const result=act(s,action,p);assert.equal(result.ok,true,`${action}: ${result.message}`);return result;}
export function checkExperienceNative(s){
  s.paused=true;experienceCommand(s,'speed',{value:s.speed});
  const json=JSON.parse(JSON.stringify(s));assert.equal(json.version,21);
  assert.deepEqual(restoreGame(copy(json)),json,'Prepared experience input must survive exact native restoration');return json;
}
function safeOpening(){
  const s=createGame();s.flags={encounter:true,echo:true,pactOffered:true};s.actors.directorate.defeated=true;
  s.story.nextAt=s.elapsed+1500;site(s,'hollow').biomass=3000;return s;
}
function worldFixture(){
  const s=safeOpening();s.campaign.act=2;s.discoveries=['language','rooting','alien_digest','mineral_metabolism'];
  anatomy(s,'hollow',{collector:3,cortex:2,senses:1});
  Object.assign(site(s,'marsh'),{owned:true,discovered:true,biomass:1800});
  anatomy(s,'marsh',{heart:1,collector:3,cortex:2,senses:1});s.selectedSite='marsh';
  s.campaign.policies.feed='consume';
  // The already-deferred naming moment is explicit prepared context; it must
  // not interrupt the unrelated sixty-second survey acceptance scenario.
  s.elapsed=100;Object.assign(s.identity,{communication:60,unlockedAt:60,moment:'deferred'});
  return checkExperienceNative(s);
}
function reciprocalFixture(){
  const s=safeOpening();s.campaign.act=3;s.discoveries=['language','rooting','symbiosis'];
  anatomy(s,'hollow',{collector:3,cortex:2,senses:1});site(s,'city').discovered=true;
  s.campaign.factions.cities.relation=65;s.campaign.factions.cities.biomass=300;
  createAccessAgreement(s,'cities');createWaterServiceAgreement(s,'hollow');
  // The agreement and time are prepared context, not claimed as earned history.
  s.elapsed=100;Object.assign(s.identity,{communication:60,unlockedAt:60,moment:'deferred'});site(s,'hollow').health=.7;
  return checkExperienceNative(s);
}
export function prepareExperienceBodyFixtures(){
  const defs=[
    {id:'seed',label:'Small first body',organs:{},surface:'heart'},
    {id:'collecting',label:'Collecting membranes',organs:{collector:4,feeder:1},surface:'collecting'},
    {id:'armored',label:'Armored body',organs:{shell:4},surface:'armored'},
    {id:'inhabited',label:'Inhabited cavities',organs:{canopy_organ:1},population:18000,surface:'inhabited'},
    {id:'mobile',label:'Mobile brood anatomy',organs:{mobile_nursery:2},surface:'mobile'},
    {id:'wounded',label:'Wounded tissue with a located scar',organs:{collector:2,shell:2},health:.4,surface:'collecting'},
    {id:'healed',label:'Healed tissue retaining the same scar',organs:{collector:2,shell:2},health:1,surface:'collecting'},
  ];
  let wound;
  return defs.map(d=>{
    const s=safeOpening();anatomy(s,'hollow',d.organs);if(d.population)site(s,'hollow').population=d.population;
    if(d.id==='wounded'){site(s,'hollow').health=.4;lifeBodyTick(s,{},.25);wound=copy(s.lifeBody);}
    if(d.id==='healed'){s.lifeBody=copy(wound);site(s,'hollow').health=1;}
    const state=checkExperienceNative(s);return {...d,state};
  });
}
export function prepareExperienceBrowserFixtures(ending){
  const planInput=safeOpening();planInput.discoveries=['rooting'];
  const plan=checkExperienceNative(planInput),world=worldFixture(),reciprocal=reciprocalFixture();
  return {plan,world,reciprocal,bodies:prepareExperienceBodyFixtures(),aftermath:ending?checkExperienceNative(copy(ending)):null};
}
export function verifyPublishedExperienceMigration(raw,migrated=restoreGame(copy(raw))){
  assert.equal(raw.version,18,'The actual published v0.19 memory uses schema 18');assert.equal(migrated.version,21);
  for(const key of ['elapsed','sites','organs','stats','projects','discoveries','forces','fleet','governance','origins','lifeBody','lifeWorld','lifePolitics','lifeRhythm'])assert.deepEqual(migrated[key],raw[key],`Published v0.19 migration preserves ${key}`);
  assert.equal(migrated.experiencePlans.plans.length,0);assert.equal(migrated.experienceWorld.jobs.length,0);assert.equal(migrated.experienceWorld.assets.length,0);
  assert(getView(migrated,{includePlanning:false}).experienceWorld.mysteries.every(m=>!m.revealed&&m.options.length===0),'No paid survey evidence is retroactively awarded');
  assert.equal(migrated.experienceBonds.records.length,0);assert.equal(migrated.experienceBonds.selected,null);
  assert.equal(migrated.experienceFinales.challenges.length,0);assert.equal(migrated.experienceFinales.resolution,null);assert.equal(migrated.experienceFinales.aftermath,null);
  assert.deepEqual(restoreGame(copy(migrated)),migrated);
  return {passed:true,fromRelease:'0.19.0',fromSchema:18,toSchema:21,browserChecksRun:false};
}
export function verifyExperienceBrowserContracts(f){
  const p=copy(f.plan),before=copy(p);assert.match(experiencePlansPanel(p,getView(p,{includePlanning:false})),/>Review this plan<\/button>/);experienceCommand(p,'life-plan-create',EXPERIENCE_PLAN_INPUT);
  const draftHtml=experiencePlansPanel(p,getView(p,{includePlanning:false}));assert.match(draftHtml,/>Save changes for review<\/button>/);assert.match(draftHtml,/>Approve 18 biomass limit<\/button>/);
  let plan=p.experiencePlans.plans[0];assert.equal(plan.status,'draft');assert.equal(plan.spent,0);assert.deepEqual(p.sites,before.sites);
  experienceCommand(p,'life-plan-edit',{id:plan.id,budget:19});experienceCommand(p,'life-plan-edit',{id:plan.id,budget:18});
  experienceCommand(p,'life-plan-approve',{id:plan.id});assert.equal(plan.status,'active');assert.equal(plan.spent,0);
  experienceCommand(p,'next');plan=p.experiencePlans.plans[0];assert.equal(plan.spent,18);assert.equal(plan.receipts.length,1);assert.equal(plan.receipts[0].target,'feeder');assert.equal(plan.receipts[0].siteId,'hollow');
  experienceCommand(p,'life-plan-pause',{id:plan.id});assert.equal(plan.status,'paused');checkExperienceNative(p);
  const w=copy(f.world),reserve=site(w,'marsh').biomass,organs=copy(w.organs),knowledge=copy(w.lifeWorld.discoveries);
  assert.equal(getView(w,{includePlanning:false}).experienceWorld.mysteries.find(m=>m.id==='double_breath').revealed,false);
  experienceCommand(w,'life-explore-survey',{id:'double_breath',approach:'observe'});let job=w.experienceWorld.jobs.at(-1);
  assert.match(experienceWorldPanel(w,getView(w,{includePlanning:false})),/>Cancel and refund the unspent local cost<\/button>/);
  assert.equal(job.cost,24);assert.equal(site(w,'marsh').biomass,reserve-24);assert.equal(job.progress,0);
  assert.equal(act(w,'life-explore-survey',{id:'double_breath',approach:'observe'}).ok,false);
  experienceCommand(w,'life-explore-cancel',{id:job.id});assert.equal(job.refund,24);assert.equal(site(w,'marsh').biomass,reserve);
  assert.equal(act(w,'life-explore-cancel',{id:job.id}).ok,false);
  experienceCommand(w,'life-explore-survey',{id:'double_breath',approach:'observe'});job=w.experienceWorld.jobs.at(-1);
  const wait=experienceCommand(w,'wait-project',{id:`experience-world:${job.id}`,seconds:300});assert.equal(wait.completed,true,wait.message);
  assert.match(experienceWorldPanel(w,getView(w,{includePlanning:false})),/INVESTIGATED/);
  assert.equal(job.progress,job.duration);assert.equal(getView(w,{includePlanning:false}).experienceWorld.mysteries.find(m=>m.id==='double_breath').revealed,true);
  assert.deepEqual(w.organs,organs);assert.deepEqual(w.lifeWorld.discoveries,knowledge);checkExperienceNative(w);
  const letter=copy(f.world),offer=getView(letter,{includePlanning:false}).story.offers.find(r=>r.id==='story_returned_bottle');assert(offer);
  const letterBefore=copy(letter);experienceCommand(letter,'story-open',{id:offer.id,eventKey:offer.eventKey});assert.equal(letter.event.id,'story_returned_bottle');checkExperienceNative(letter);
  experienceCommand(letter,'story-defer');assert.equal(letter.event,null);assert.equal(letter.story.records.length,0);assert.deepEqual(letter.sites,letterBefore.sites);checkExperienceNative(letter);
  const authored=STORY_EVENTS.find(e=>e.id===offer.id).choices.find(c=>c.id===EXPERIENCE_STORY_CHOICE);assert(authored);assert.equal(authored.label,'Tell them there is someone here');
  experienceCommand(letter,'story-open',{id:offer.id,eventKey:offer.eventKey});assert(letter.event.choices.some(c=>c.id===EXPERIENCE_STORY_CHOICE));
  experienceCommand(letter,'choice',{id:EXPERIENCE_STORY_CHOICE});assert.equal(letter.story.records.length,1);assert.equal(letter.story.records[0].eventId,offer.id);assert.equal(letter.story.records[0].choiceId,EXPERIENCE_STORY_CHOICE);
  assert.equal(letter.story.records[0].time,letterBefore.elapsed);assert.equal(letter.story.pending,null);assert.equal(letter.event,null);assert.deepEqual(letter.sites,letterBefore.sites);assert.deepEqual(letter.stats,letterBefore.stats);
  assert.equal(letter.trust,letterBefore.trust+7);assert.equal(letter.exposure,letterBefore.exposure+8);assert.equal(act(letter,'choice',{id:EXPERIENCE_STORY_CHOICE}).ok,false);assert.equal(letter.story.records.length,1);checkExperienceNative(letter);
  const meal=copy(f.world),stock=site(meal,'marsh').feedstock;
  const mealHtml=experienceWorldPanel(meal,getView(meal,{includePlanning:false}));assert.match(mealHtml,/>Strip this source for biomass<\/button>/);
  assert(mealHtml.includes(`30 biomass from ${site(meal,'marsh').name} · 120s · 4 energy · 2 attention. Converts 600 feedstock into 480 biomass.`));
  assert.match(mealHtml,/600 actual feedstock into 480 biomass/);assert.match(mealHtml,/unique reedbed service is lost/);
  experienceCommand(meal,'life-explore-consume',{id:'reed_meal'});
  assert.equal(site(meal,'marsh').feedstock,stock-600);assert.equal(site(meal,'marsh').biomass,reserve-30);assert.equal(meal.mobility.jobs.length,1);assert.equal(meal.experienceWorld.assets.length,0);checkExperienceNative(meal);
  const b=copy(f.reciprocal),civic=b.campaign.factions.cities.biomass,player=site(b,'hollow').biomass;
  experienceCommand(b,'life-bond-open',{id:'water-precedent'});assert.equal(b.event,null);assert.equal(b.lifeStory.pending,null);
  experienceCommand(b,'life-bond-choice',{id:'water-precedent:repair'});assert.equal(b.campaign.factions.cities.biomass,civic-32);assert.equal(site(b,'hollow').biomass,player);
  assert(Math.abs(site(b,'hollow').health-.82)<1e-8);assert.equal(b.experienceBonds.records[0].receipt.partnerPaid,32);assert.equal(act(b,'life-bond-choice',{id:'water-precedent:repair'}).ok,false);checkExperienceNative(b);
  if(f.aftermath){
    const a=copy(f.aftermath),material=copy(a);
    assert.equal(getView(a,{includePlanning:false}).evolutionAftermath.replacesLegacyPanels,true);
    experienceCommand(a,'life-aftermath-start');
    assert(a.evolutionAftermath.archive.account.body);
    experienceCommand(a,'life-aftermath-leave');
    assert.equal(act(a,'life-rhythm-coda',{id:'remember'}).ok,false);
    for(const k of ['sites','fleet','stats','ending','elapsed'])assert.deepEqual(a[k],material[k]);checkExperienceNative(a);
  }
  const rendered=[experiencePlansPanel(p,getView(p,{includePlanning:false})),experienceWorldPanel(w,getView(w,{includePlanning:false})),experienceBondsPanel(b,getView(b,{includePlanning:false})),...(f.aftermath?[experienceFinalesPanel(f.aftermath,getView(f.aftermath,{includePlanning:false}))]:[])].join('\n');
  for(const text of ['experience-plan-card','life-explore-mystery-double_breath','life-explore-appetite-reed_meal','bond-record-water-precedent'])assert(rendered.includes(text));
  return {passed:true,preparedFixtures:true,browserChecksRun:false,campaignAcceptance:false,scenarios:EXPERIENCE_BROWSER_SCENARIOS,bodyShapes:f.bodies.map(b=>b.id)};
}
export function renderExperienceBodyPreview(bodies,assetPath){
  assert.match(assetPath,/^\.\/assets\/[a-f0-9]+\/$/,'Preview CSS uses the current built relative asset directory');
  const figures=bodies.map(b=>`<figure id="preview-${b.id}" class="body-preview"><figcaption><h2>${b.label}</h2><p>Prepared native anatomy snapshot; not earned campaign evidence.</p></figcaption>${experienceBodySpecimen(b.state,getView(b.state,{includePlanning:false})).replace(/eb-specimen-(skin|leaf|plate|title|desc)/g,`eb-specimen-${b.id}-$1`)}</figure>`).join('\n');
  return `<!doctype html><html lang="en" data-motion="reduce"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Prepared body visual acceptance</title><link rel="stylesheet" href="${assetPath}styles.css"><link rel="stylesheet" href="${assetPath}experience-body.css"><style>body{display:block;margin:0;padding:24px;background:#101310;color:#d7dfca}main{max-width:1200px;margin:auto}.body-preview-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}.body-preview{margin:0;padding:16px;border:1px solid #63715b}.body-preview h2{font-size:22px}.body-preview p{font-size:14px;color:#b5c2a7}.body-preview svg{width:100%;height:auto;max-height:440px}@media(max-width:650px){body{padding:12px}.body-preview-grid{grid-template-columns:1fr}.body-preview{padding:10px}}</style></head><body><main><h1>Seven prepared body shapes</h1><p>Visual regression inputs only. Their resources, organs and histories are explicitly prepared, not earned. Each shape also enters the real application through its native save-import control.</p><div class="body-preview-grid">${figures}</div></main></body></html>`;
}
