import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, act } from '../src/engine.js';
import { createAccessAgreement } from '../src/governance.js';
import { regionalDevelopmentTick } from '../src/regional-development.js';
import { anatomy } from './helpers/mobility-fixture.js';
import { createLifeStory, lifeStoryAction, lifeStoryView, restoreLifeStory } from '../src/life-story.js';
import { lifeStoryMoment } from '../src/life-story-ui.js';
const at=(s,id)=>s.sites.find(x=>x.id===id);
const api={command:act,home:s=>at(s,'hollow'),note:()=>{}};
const thread=(s,id)=>s.lifeStory.threads.find(x=>x.id===id);
function ready(){const s=createGame('hollow',{initializeMicrobial:false,initializeLife:false,earthCensusProfile:'earth-v029'});delete s.civicPowers;s.lifeStory=createLifeStory(s);s.campaign.act=4;s.campaign.city.status='aided';s.flags.encounter=true;s.discoveries.push('language','rooting','symbiosis','continental','defense');s.elapsed=1000;s.story.nextAt=1e9;for(const site of s.sites)if(site.act!==5)site.discovered=true;for(const id of ['hollow','granary','saltfront','meridian','metropolis','caldera','marsh','quarry']){Object.assign(at(s,id),{owned:true,biomass:3000});anatomy(s,id,{heart:1,cortex:1,collector:2});}for(const [id,b] of Object.entries(s.campaign.factions)){b.relation=60;b.biomass=3000;createAccessAgreement(s,id);}act(s,'speed',{value:1});return s;}
function open(s,id){const r=lifeStoryAction(s,'life-story-open',{id},api);assert.equal(r.ok,true,r.message);return lifeStoryView(s,api).pending;}
function choose(s,id){const p=lifeStoryView(s,api).pending,c=p.choices.find(x=>x.id.endsWith(`:${id}`));assert.ok(c,`${id} in ${p.id}`);const r=lifeStoryAction(s,'life-story-choice',{id:c.id},api);assert.equal(r.ok,true,r.message);return r;}
function later(s,seconds=91){s.elapsed+=seconds;}
function finishRegional(s,p){s.elapsed+=p.duration;regionalDevelopmentTick(s,{regionalDevelopmentRates:{[p.id]:{rate:1,reason:''}},siteRates:Object.fromEntries(s.sites.filter(x=>x.owned).map(x=>[x.id,{service:1,gather:0}]))},p.duration);}
const roundtrip=s=>assert.deepEqual(restoreLifeStory(structuredClone(s.lifeStory),s),s.lifeStory);

// Prepared regression: funding happened through the ordinary public command,
// after the story signal, not as a newly earned full campaign.
test('existing local regional receipts acknowledge building, active and suspended work without spending or awarding work',()=>{
 for(const status of ['building','active','suspended']){
  const s=ready();open(s,'granary');choose(s,'local');later(s);
  {const result=act(s,'regional-development-start',{id:'granary_canals',siteId:'granary'});assert.equal(result.ok,true,result.message);}
  const job=s.regionalDevelopment.projects.at(-1);
  if(status!=='building')finishRegional(s,job);
  if(status==='suspended'){job.status='suspended';job.reason='Continuing service lacks energy.';}
  const before=structuredClone({sites:s.sites,regional:s.regionalDevelopment,factions:s.campaign.factions,stats:s.stats});
  const v=open(s,'granary'),option=v.choices.find(c=>c.id==='granary-response:granary_canals-existing');
  assert.match(option.label,/Acknowledge existing work/);assert.match(option.description,new RegExp(`It is ${status}`));assert.equal(option.disabledReason,'');assert.match(lifeStoryMoment(s,{lifeStory:lifeStoryView(s,api)}),/Acknowledge existing work/);
  choose(s,'granary_canals-existing');assert.deepEqual({sites:s.sites,regional:s.regionalDevelopment,factions:s.campaign.factions,stats:s.stats},before);
  assert.equal(thread(s,'granary').receipt.id,job.id);assert.equal(thread(s,'granary').receipt.paid,0);assert.equal(s.lifeStory.records.at(-1).paid,0);
  const callback=lifeStoryView(s,api).threads.find(t=>t.id==='granary').receipt;
  assert.equal(callback.status,status==='active'?'completed':'waiting');assert.match(callback.summary,/no additional payment/);roundtrip(s);
  later(s);assert.equal(lifeStoryAction(s,'life-story-open',{id:'granary'},api).ok,status==='active');
  if(status==='active'){choose(s,'remember');assert.equal(s.lifeStory.scars.at(-1).paid,0);roundtrip(s);}
 }
});

test('other places, changed owners and cancelled regional work never offer existing-work acknowledgement',()=>{
 for(const invalid of ['site','owner','cancelled']){
  const s=ready();open(s,'granary');choose(s,'local');later(s);
  {const result=act(s,'regional-development-start',{id:'granary_canals',siteId:'granary'});assert.equal(result.ok,true,result.message);}
  const job=s.regionalDevelopment.projects.at(-1);
  if(invalid==='site')job.siteId='saltfront';
  if(invalid==='owner')job.partnerId='combine';
  if(invalid==='cancelled')job.status='cancelled';
  const v=open(s,'granary'),option=v.choices.find(c=>c.id==='granary-response:granary_canals');
  assert.doesNotMatch(option.label,/Acknowledge/);assert.equal(option.command,'regional-development-start');
 }
});

test('acknowledged native receipt survives later cancellation without inventing successful work',()=>{
 const s=ready();open(s,'granary');choose(s,'local');later(s);
 {const result=act(s,'regional-development-start',{id:'granary_canals',siteId:'granary'});assert.equal(result.ok,true,result.message);}
 const job=s.regionalDevelopment.projects.at(-1);open(s,'granary');choose(s,'granary_canals-existing');
 job.status='cancelled';later(s);roundtrip(s);
 const v=open(s,'granary');assert.equal(v.receipt.status,'failed');choose(s,'remember');assert.equal(thread(s,'granary').status,'closed');roundtrip(s);
});

test('missing work retains ordinary paid progression, and stale acknowledgement cannot fund a replacement',()=>{
 const s=ready();open(s,'granary');choose(s,'local');later(s);const v=open(s,'granary');
 assert.equal(v.choices.find(c=>c.id==='granary-response:granary_canals').command,'regional-development-start');
 const reserve=at(s,'granary').biomass,civic=s.campaign.factions.cities.biomass;
 choose(s,'granary_canals');const job=s.regionalDevelopment.projects.at(-1);
 assert.equal(at(s,'granary').biomass,reserve-job.paid.player);assert.equal(s.campaign.factions.cities.biomass,civic-job.paid.institution);
 assert.equal(thread(s,'granary').receipt.action,'regional-development-start');roundtrip(s);
 const other=ready();open(other,'granary');choose(other,'local');later(other);
 assert.equal(act(other,'regional-development-start',{id:'granary_canals',siteId:'granary'}).ok,true);
 const option=open(other,'granary').choices.find(c=>c.id.endsWith('-existing'));
 other.regionalDevelopment.projects.at(-1).status='cancelled';const before=structuredClone(other);
 assert.equal(lifeStoryAction(other,'life-story-choice',{id:option.id},api).ok,false);assert.deepEqual(other,before);
});

test('acknowledgement restore requires exact native work and a zero-new-payment receipt',()=>{
 const s=ready();open(s,'granary');choose(s,'local');later(s);
 assert.equal(act(s,'regional-development-start',{id:'granary_canals',siteId:'granary'}).ok,true);open(s,'granary');choose(s,'granary_canals-existing');
 for(const change of [t=>t.receipt=null,t=>t.receipt.id='regional-999',t=>t.receipt.siteId='saltfront',t=>t.receipt.target='granary_commons',t=>t.receipt.paid=1]){
  const raw=structuredClone(s.lifeStory);change(raw.threads.find(t=>t.id==='granary'));assert.throws(()=>restoreLifeStory(raw,s));
 }
});
