import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGame,getView,act,step,restoreGame} from '../src/engine.js';
import {anatomy,site} from './helpers/governance-fixture.js';
import {mindContinuityWithLocalInstinct} from '../src/mind-continuity.js';

// Deliberately prepared unit fixture, not campaign-progression evidence.
function fixture(){
  const s=createGame('hollow',{initializeMicrobial:false});
  s.campaign.act=2;s.campaign.city.status='aided';
  s.flags={encounter:true,echo:true,pactOffered:true};s.actors.directorate.defeated=true;
  s.discoveries=['language','rooting'];site(s).biomass=3000;
  Object.assign(site(s,'marsh'),{owned:true,discovered:true,biomass:150,reserve:240,importPriority:true});
  anatomy(s,'hollow',{cortex:3,collector:5,feeder:2,conduit:2});
  anatomy(s,'marsh',{heart:1,cortex:1,collector:3,feeder:2,conduit:2});
  return s;
}
const view=s=>getView(s,{includePlanning:false});
function freshView(s){
  const before=structuredClone(s),actual=view(s);
  assert.deepEqual(s,before,'forecast/view must not write cache data or effects into state');
  assert.deepEqual(actual,view(structuredClone(s)),'same-state reuse must match a fresh-state calculation');
  return actual;
}

test('forecast reads refresh after actions at the same elapsed time',()=>{
  const s=fixture(),initial=freshView(s),elapsed=s.elapsed;
  for(const [action,payload] of [
    ['stance',{id:'growth'}],['reserve',{siteId:'marsh',value:500}],
    ['feed',{siteId:'hollow'}],['life-hunger-policy-strategy',{id:'cultivation',sourceId:'hollow'}],
    ['life-hunger-policy-cancel',{}],
  ]){
    const result=act(s,action,payload);assert.equal(result.ok,true,result.message);
    freshView(s);assert.equal(s.elapsed,elapsed);
  }
  assert.notEqual(freshView(s).siteRates.hollow.capacity,initial.siteRates.hollow.capacity);
});

test('ecology, anatomy and route authority are reread for each forecast',()=>{
  const s=fixture(),first=freshView(s);
  s.hungerBiosphere.regions.hollow.recoverableLoss=.4;
  assert.ok(freshView(s).siteRates.hollow.capacity<first.siteRates.hollow.capacity);
  anatomy(s,'marsh',{heart:1,cortex:1,collector:3,feeder:2,conduit:0});
  const reduced=freshView(s);
  assert.ok(reduced.logisticsLinks[0].capacity<first.logisticsLinks[0].capacity);
  site(s,'marsh').owned=false;
  assert.equal(freshView(s).logisticsLinks.length,0);
});

test('batched fixed steps equal separate steps with intervening views',()=>{
  const batched=fixture(),separate=structuredClone(batched),start=batched.elapsed;
  step(batched,1);
  for(let i=0;i<4;i++){step(separate,.25);freshView(separate);}
  assert.equal(batched.elapsed-start,1,'all four physical fixed steps must execute');
  assert.deepEqual(batched,separate,'views cannot freeze effects or change the simulation');
  assert.deepEqual(freshView(batched),freshView(separate));
});

test('restored completed-life views are pure and exactly repeatable',()=>{
  const raw=JSON.parse(readFileSync(new URL('./fixtures/published-v22-completed-life.json',import.meta.url)));
  const first=restoreGame(raw),before=structuredClone(first);
  const expected=getView(first);assert.deepEqual(first,before);
  const restored=restoreGame(structuredClone(first));
  assert.deepEqual(getView(restored),expected);
  assert.deepEqual(getView(first),expected);
});


test('attention readings refresh for paid work, cancellation and sleeping cognition',()=>{
  const s=fixture(),initial=freshView(s),elapsed=s.elapsed;
  const started=act(s,'build',{id:'feeder',siteId:'hollow'});assert.equal(started.ok,true,started.message);
  assert.equal(freshView(s).attentionUsed,initial.attentionUsed+1);
  const cancelled=act(s,'cancel',{id:s.projects.at(-1).id});assert.equal(cancelled.ok,true,cancelled.message);
  assert.equal(freshView(s).attentionUsed,initial.attentionUsed);
  const asleep=act(s,'body-sleep',{siteId:'marsh',organId:'cortex'});assert.equal(asleep.ok,true,asleep.message);
  assert.equal(freshView(s).attentionCapacity,initial.attentionCapacity-2);
  assert.equal(s.elapsed,elapsed,'all changes must invalidate at the same simulated instant');
});

test('central and isolated local view contexts never reuse each other’s attention',()=>{
  const s=fixture();
  const policy=act(s,'body-instinct',{siteId:'marsh',kind:'seasonal',organId:'feeder',enabled:true,reserve:40,sleepBelow:100,wakeAbove:300,budget:10,maxRuns:2});
  assert.equal(policy.ok,true,policy.message);
  const separated=act(s,'mind-isolate',{siteId:'marsh'});assert.equal(separated.ok,true,separated.message);
  const before=structuredClone(s),central=view(s);
  const local=mindContinuityWithLocalInstinct(s,'marsh',{},()=>view(s));
  assert.equal(local.attentionCapacity,2);
  assert.equal(central.attentionCapacity,7);
  assert.equal(local.presentation.known.attentionCapacity,central.presentation.known.attentionCapacity);
  assert.deepEqual(view(s),central,'local context must end with the read');
  assert.deepEqual(s,before,'read scopes must not persist data or grant authority');
  assert.equal(act(s,'build',{id:'feeder',siteId:'marsh'}).ok,false,'local view cannot authorize a later central command');
});


test('fueled attention still reads exact current local stock without zero-contribution organs',()=>{
  const s=fixture(),t=site(s);
  anatomy(s,'hollow',{furnace:1,ark:1,stellar_heart:1});
  // All three fueled organs compete for this same opening stock. Only the
  // stellar heart contributes extra attention; the other fuel cannot vanish.
  t.biomass=.1;
  const scarce=freshView(s);
  assert.equal(scarce.attentionCapacity,9);
  assert.ok(Math.abs(scarce.siteRates.hollow.fuel-.4)<1e-8);
  t.biomass=1;
  const supplied=freshView(s);
  assert.equal(supplied.attentionCapacity,12);
  assert.ok(Math.abs(supplied.siteRates.hollow.fuel-1.6)<1e-8);
  t.biomass=0;
  assert.equal(freshView(s).attentionCapacity,9);
  assert.equal(freshView(s).siteRates.hollow.fuel,0);
});


test('shared route trees keep shortest neighbor order and refresh severed directed reachability',()=>{
  const s=fixture();
  for(const id of ['quarry','reservoir','ridge']){
    Object.assign(site(s,id),{owned:true,discovered:true,biomass:150,reserve:500,importPriority:true});
    anatomy(s,id,{heart:1,cortex:1,collector:3,conduit:2});
  }
  const expected=['hollow','quarry','ridge'];
  assert.deepEqual(freshView(s).siteRates.ridge.supplyRoute,expected);
  // Prepared physical cuts, not claims that a player earned these operations.
  s.livingConflict.cuts.push({id:'scope-cut-1',status:'severed',fromId:'hollow',toId:'quarry'});
  assert.deepEqual(freshView(s).siteRates.ridge.supplyRoute,['hollow','marsh','reservoir','ridge']);
  s.livingConflict.cuts.push({id:'scope-cut-2',status:'severed',fromId:'marsh',toId:'reservoir'});
  assert.equal(freshView(s).siteRates.ridge.supplyRoute,undefined);
  s.livingConflict.cuts=[];
  assert.deepEqual(freshView(s).siteRates.ridge.supplyRoute,expected);
  // A target's outward route is separate from the heart's route toward it.
  site(s,'quarry').neighbors=site(s,'quarry').neighbors.filter(id=>id!=='ridge');
  const directed=freshView(s);
  assert.deepEqual(directed.siteRates.ridge.supplyRoute,['hollow','marsh','reservoir','ridge']);
  assert.equal(directed.siteRates.ridge.connected,true);
});
