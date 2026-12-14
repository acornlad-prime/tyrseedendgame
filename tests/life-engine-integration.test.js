import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createGame, act, step, getView, restoreGame, ORGANS } from '../src/engine.js';
import { step as advance, resolveSupplementalStory } from './helpers/story-driver.js';
import { waitableProjects } from '../src/project-wait.js';
import { endingBody, endingLedger, personalClosingEncounter } from '../src/epilogue.js';
const copy=x=>structuredClone(x),at=(s,id=s.selectedSite)=>s.sites.find(x=>x.id===id);
const command=(s,a,p={})=>{const r=act(s,a,p);assert.equal(r.ok,true,`${a}: ${r.message}`);return r;};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`);
// Prepared single-root accounting fixture, not an earned campaign.
function fixture(){const s=createGame();s.campaign.act=4;s.campaign.city.status='aided';s.actors.directorate.defeated=true;s.flags={encounter:true,echo:true,pactOffered:true};s.discoveries=['rooting','language','defense','symbiosis','mobility'];at(s).biomass=10000;
 for(const [id,count] of Object.entries({collector:4,cortex:3,feeder:2,heart:1,senses:1,conduit:2,nursery:1,shell:2})){at(s).organs[id]=count;at(s).organCosts[id]=Array.from({length:count},(_,i)=>Math.ceil(ORGANS.find(x=>x.id===id).cost*1.25**i));}command(s,'stance',{id:'balanced'});return s;}
const run=(s,seconds)=>{for(let i=0;i<seconds*4;i++)advance(s,.25);resolveSupplementalStory(s);};

test('all fresh origins expose integrated views and strict current schema without read-time mutation',()=>{
 for(const id of ['hollow','marsh','quarry','reservoir']){const s=createGame(id),before=copy(s),v=getView(s);for(const key of ['lifeBody','lifeStory','lifePolitics','lifeWorld','lifeRhythm'])assert.ok(v[key]);assert.deepEqual(s,before);assert.equal(s.version,21);assert.deepEqual(restoreGame(copy(s)),s);step(s,.25);assert.deepEqual(restoreGame(copy(s)),s);}
});
test('actual v0.18 paid work migrates without resources, progress, fresh origin bonuses or invented encounters',()=>{
 const raw=JSON.parse(readFileSync(new URL('./fixtures/published-v18-paid-growth.json',import.meta.url))),s=restoreGame(raw);
 assert.equal(s.version,21);for(const key of ['sites','stats','projects','elapsed','totalGathered','discoveries'])assert.deepEqual(s[key],raw[key]);assert.equal(s.lifeWorld.origin.initialized,false);assert.equal(s.lifeStory.records.length,0);assert.equal(s.lifeBody.layouts.length,0);assert.ok(s.lifeRhythm.orders.every(o=>!o.enabled));assert.deepEqual(restoreGame(copy(s)),s);
});
test('native life memories cannot silently discard any expansion subsystem',()=>{
 const s=createGame();for(const key of ['lifeBody','lifeStory','lifePolitics','lifeWorld','lifeRhythm']){const raw=copy(s);delete raw[key];assert.throws(()=>restoreGame(raw),key);}
});
test('body specialization shares real work allocation, waiting and installed effects',()=>{
 const s=fixture(),before=at(s).biomass;command(s,'life-body-start',{id:'sun-fan',siteId:'hollow'});const j=s.lifeBody.jobs[0];near(at(s).biomass,before-j.cost);assert.equal(getView(s,{includePlanning:false}).lifeBodyRates[j.id].rate,1);assert.ok(waitableProjects(s).some(p=>p.ref===`life-body:${j.id}`));
 run(s,j.duration);assert.equal(j.status,'completed');const view=getView(s,{includePlanning:false});assert.ok(view.lifeBody.activeSpecializations.some(r=>r.id==='sun-fan'));assert.ok(view.siteRates.hollow.supply>8+4*ORGANS.find(x=>x.id==='collector').supply);assert.deepEqual(restoreGame(copy(s)),s);
});
test('world work shares allocation and its ongoing upkeep is charged exactly once',()=>{
 const s=fixture();command(s,'life-world-callback',{id:'origin_commons',siteId:'hollow'});const j=s.lifeWorld.jobs[0];assert.ok(waitableProjects(s).some(p=>p.ref===`life-world:${j.id}`));run(s,j.duration+1);assert.equal(j.status,'complete');
 const f=getView(s,{includePlanning:false}),asset=s.lifeWorld.assets[0],before=at(s).biomass,paid=asset.upkeepPaid,spent=s.stats.spent;near(f.siteRates.hollow.lifeWorldUpkeep,.015);step(s,.25);near(asset.upkeepPaid-paid,.015*.25);near(at(s).biomass-before,f.siteRates.hollow.biomassRate*.25);near(s.stats.spent-spent,.015*.25);assert.deepEqual(restoreGame(copy(s)),s);
});
test('continuing policy costs enter the local forecast and settle once',()=>{
 const s=fixture();command(s,'life-politics-policy',{id:'preservation',choice:'gardens',siteId:'hollow'});const f=getView(s,{includePlanning:false}),before=at(s).biomass,spent=s.stats.spent;
 near(f.siteRates.hollow.lifePoliticsUpkeep,.06);assert.equal(f.lifePoliticsFunding.length,1);step(s,.25);near(s.lifePolitics.policies.preservation.paid,.06*.25);near(s.stats.spent-spent,.06*.25);near(at(s).biomass-before,f.siteRates.hollow.biomassRate*.25);assert.deepEqual(restoreGame(copy(s)),s);
});
test('a pending personal scene stops time and blocks unrelated mutation but can be deferred',()=>{
 const s=fixture();run(s,90);const available=getView(s,{includePlanning:false}).lifeStory.threads.find(t=>t.available);assert.ok(available);command(s,'life-story-open',{id:available.id});const elapsed=s.elapsed,stock=at(s).biomass;
 step(s,20);assert.equal(s.elapsed,elapsed);for(const [a,p] of [['build',{id:'collector'}],['life-body-start',{id:'sun-fan'}],['life-world-callback',{id:'origin_commons'}],['life-politics-policy',{id:'preservation',choice:'gardens'}]])assert.equal(act(s,a,p).ok,false);near(at(s).biomass,stock);assert.deepEqual(restoreGame(copy(s)),s);command(s,'life-story-defer');command(s,'pause');step(s,.25);assert.ok(s.elapsed>elapsed);
});
test('new life jobs are listed once in unified commitments with the real wait reference',()=>{
 const s=fixture();command(s,'life-body-start',{id:'sun-fan'});command(s,'life-world-callback',{id:'origin_commons'});const v=getView(s,{includePlanning:false});for(const j of [...s.lifeBody.jobs,...s.lifeWorld.jobs])assert.equal(v.lifeRhythm.commitments.filter(r=>r.id.endsWith(`:${j.id}`)).length,1);
});
test('ending prose and the closing encounter include actually earned expansion history',()=>{
 const s=fixture();command(s,'life-body-start',{id:'sun-fan'});run(s,56);s.ending={kind:'extinction',title:'Prepared ending fixture',body:'This prepared accounting scenario ends.'};s.paused=true;assert.match(endingLedger(s),/opened fan/);assert.doesNotMatch(endingBody(s),/Great Departure reached/);const coda=personalClosingEncounter(s);assert.ok(coda);command(s,'life-rhythm-coda',{id:'remember'});assert.equal(s.lifeRhythm.coda.choice,'remember');assert.deepEqual(restoreGame(copy(s)),s);
});

test('autonomous vessel work cannot gain a quarter second in its birth quantum',async()=>{
 const {fleetTick}=await import('../src/fleet.js');const s=fixture();s.sibling.awakened=true;const job={id:'clock-fixture',vesselId:'missing-clock-fixture',actorId:'sibling',siteId:'hollow',startedAt:s.elapsed,progress:0,duration:100};s.fleet.jobs.push(job);
 // The same-quantum skip precedes ownership/support and cannot consume work.
 fleetTick(s,{},.25,{fleetBuildFactor:()=>{throw new Error('New work must not allocate this quantum');}});assert.equal(job.progress,0);
});
