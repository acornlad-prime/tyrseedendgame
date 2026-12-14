import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, ORGANS } from '../src/engine.js';
import { bodyOperatingQuote, bodyEnergyBalance, advanceBodyCondition } from '../src/body-operation.js';
import { siblingOperatingQuote, siblingFusionPreview, siblingTick } from '../src/sibling.js';
const at=(s,id)=>s.sites.find(t=>t.id===id),near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
function fixture(id='abyss') {
  const s=createGame('hollow',{initializeMicrobial:false});s.event=null;s.campaign.act=4;
  const t=at(s,id); Object.assign(t,{owned:false,owner:'sibling',discovered:true,biomass:1000,health:1,brownout:0});
  for(const o of ORGANS){t.organs[o.id]=0;t.organCosts[o.id]=[];}
  for(const[id,n]of Object.entries({heart:1,collector:3,solar:2,deepcortex:2,reef:2,cortex:1})) { t.organs[id]=n;t.organCosts[id]=Array(n).fill(ORGANS.find(o=>o.id===id).cost); }
  Object.assign(s.sibling,{awakened:true,awakenedAt:0,personality:'cultivator',holdings:[t.id],knownSites:[t.id],cooldown:1000,discoveries:['language','rooting'],relation:60,pact:true});
  return {s,t};
}
test('body physics is identical under different controllers given identical operating conditions',()=>{
  const{s,t}=fixture(),before=bodyOperatingQuote(s,t),copy=structuredClone(s),u=at(copy,t.id);u.owned=true;u.owner=null;
  assert.deepEqual(bodyOperatingQuote(copy,u),before);
  near(siblingOperatingQuote(s,t).supply,before.supply);near(siblingOperatingQuote(s,t).maintenance,before.maintenance);
});
test('lightless deep cannot gain solar energy while another mind owns it',()=>{
  const{s,t}=fixture(),q=bodyOperatingQuote(s,t);near(q.solarMultiplier,0);
  const empty=structuredClone(s),u=at(empty,t.id);u.organs.collector=0;u.organs.solar=0;near(bodyOperatingQuote(empty,u).supply,q.supply);
});
test('fuel uses opening biomass, including exact exhaustion and preservation dormancy',()=>{
  const{s,t}=fixture('uplands');t.organs.furnace=2;t.biomass=.1;
  let q=bodyOperatingQuote(s,t);near(q.fuelCapacity,1.6);near(q.fuelFactor,.25);near(q.fuel,.4);
  s.distributedBody.sleepers.push({siteId:t.id,organId:'furnace',amount:2});q=bodyOperatingQuote(s,t);near(q.fuel,0);near(q.fuelCapacity,0);
});
test('explicit policy can change quoted upkeep but never creates fuel or material',()=>{
  const{s,t}=fixture(),before=structuredClone(s),a=bodyOperatingQuote(s,t),b=bodyOperatingQuote(s,t,{maintenanceMultiplier:1.1});
  near(b.maintenance,a.maintenance*1.1);near(b.supply,a.supply);near(b.fuel,a.fuel);assert.deepEqual(s,before);
});
test('common energy allocation handles zero need, shortages and oversupply without negative work',()=>{
  assert.deepEqual(bodyEnergyBalance(0,0),{supply:0,maintenance:0,maintenanceDeficit:0,maintenanceFactor:1,deficitFraction:0,available:0});
  near(bodyEnergyBalance(5,10).maintenanceFactor,.5);near(bodyEnergyBalance(5,10).available,0);near(bodyEnergyBalance(15,10).available,5);
});
test('brownout grace, damage and paid healing are controller-independent',()=>{
  const{s,t}=fixture(),q=bodyEnergyBalance(0,10),u=structuredClone(t);u.owner=null;u.owned=true;
  advanceBodyCondition(t,q,60);advanceBodyCondition(u,q,60);near(t.health,1);
  advanceBodyCondition(t,q,120);advanceBodyCondition(u,q,120);near(t.health,.5);near(u.health,t.health);
  advanceBodyCondition(t,bodyEnergyBalance(10,10),10,{healingRate:.005});near(t.health,.55);near(t.brownout,0);
});
test('numeric fusion preview quotes original anatomy under the proposed policy without mutation',()=>{
  const{s,t}=fixture(),before=structuredClone(s);const preview=siblingFusionPreview(s,{bodyOperatingQuote:(candidate,site)=>bodyOperatingQuote(candidate,site,{maintenanceMultiplier:1.1})});
  assert.equal(preview.rows.length,1);near(preview.rows[0].after.maintenance,preview.rows[0].before.maintenance*1.1);assert.deepEqual(s,before);
});
test('unsupported sibling anatomy suffers actual brownout rather than surviving by ownership',()=>{
  const{s,t}=fixture();t.organs.deepcortex=30;t.organCosts.deepcortex=Array(30).fill(900);t.brownout=60;
  const before=t.health;s.sibling.rivalry.reviewAt=10000;
  siblingTick(s,{},.25,{note(){},militaryStrategy:()=>null,motherHasSupport:()=>false});
  assert.ok(t.health<before);assert.equal(t.owner,'sibling');
});
test('the historical Abyss anatomy quotes its real darkness, Conversion upkeep and paid recovery', async()=>{
  const {distributedBodySiblingPreserve}=await import('../src/distributed-body.js');
  const{s,t}=fixture();for(const o of ORGANS)t.organs[o.id]=0;
  Object.assign(t.organs,{feeder:4,collector:1,senses:1,cortex:1,nursery:1,heart:1,solar:1,reef:4,extractor:1,deepcortex:4});
  t.baseEnergy=32;const quote=(state,body)=>bodyOperatingQuote(state,body,{mobileEnergy:3});
  near(quote(s,t).supply,35);near(quote(s,t).maintenance,45.9);
  near(bodyOperatingQuote(s,t,{mobileEnergy:3,maintenanceMultiplier:1.1}).maintenance,50.49);
  const stock=t.biomass,capital=structuredClone(t.organs),spent=s.sibling.spent;let asleep=0;
  while(distributedBodySiblingPreserve(s,t,quote))asleep++;
  assert.equal(asleep,3);near(stock-t.biomass,54);near(s.sibling.spent-spent,54);assert.deepEqual(t.organs,capital);
  near(quote(s,t).maintenance,30.6);near(bodyOperatingQuote(s,t,{mobileEnergy:3,maintenanceMultiplier:1.1}).maintenance,33.66);
});
test('paid NPC preservation refuses existing obligations and insufficient reserves',async()=>{
  const{distributedBodySiblingPreserve}=await import('../src/distributed-body.js');const{s,t}=fixture();t.organs.deepcortex=10;
  const quote=(state,body)=>bodyOperatingQuote(state,body);const original=t.biomass;
  s.sibling.project={siteId:t.id};assert.equal(distributedBodySiblingPreserve(s,t,quote),false);near(t.biomass,original);
  s.sibling.project=null;t.biomass=0;assert.equal(distributedBodySiblingPreserve(s,t,quote),false);near(t.biomass,0);
});
test('a genuinely new arriving sibling has sustainable ordinary anatomy without free upkeep',()=>{
  const s=createGame('hollow',{initializeMicrobial:false});s.event=null;s.campaign.act=4;s.campaign.enteredAt=0;s.elapsed=121;
  siblingTick(s,{},.25,{note(){},counts:()=>Object.fromEntries(ORGANS.map(o=>[o.id,0])),tissue:()=>Object.fromEntries(ORGANS.map(o=>[o.id,[]]))});
  assert.equal(s.sibling.awakened,true);const t=at(s,s.sibling.holdings[0]);const q=siblingOperatingQuote(s,t);assert.equal(q.maintenanceDeficit,0);assert.ok(q.available>0);
  const balance=()=>t.biomass+Object.values(t.organCosts).flat().reduce((a,b)=>a+b,0)+s.sibling.spent-Object.values(t.organCosts).flat().reduce((a,b)=>a+b,0)-s.sibling.earned;
  near(balance(),0);
});
test('paid independent preservation survives ordinary body tick and save validation without waking for free',async()=>{
  const{distributedBodySiblingPreserve,distributedBodyTick,restoreDistributedBody}=await import('../src/distributed-body.js');const{s,t}=fixture();t.organs.deepcortex=10;
  assert.equal(distributedBodySiblingPreserve(s,t,bodyOperatingQuote),true);const before=structuredClone(s.distributedBody.sleepers),stock=t.biomass;
  distributedBodyTick(s,{},.25,{});assert.deepEqual(s.distributedBody.sleepers,before);near(t.biomass,stock);
  assert.deepEqual(restoreDistributedBody(structuredClone(s.distributedBody),s).sleepers,before);
});
test('a marine sibling builds real paid adaptation before gathering and preserves it through fusion',async()=>{
  const{hungerMarineEffects,hungerMarineWork,siblingMarinePlan,siblingMarineTick,siblingMarineFuse,restoreHungerMarine}=await import('../src/hunger-marine.js');
  const{anatomyView}=await import('../src/anatomy.js');
  const{s,t}=fixture();for(const o of ORGANS)t.organs[o.id]=0;Object.assign(t.organs,{heart:1,feeder:1,collector:1,senses:1,cortex:1});t.biomass=1080;
  const api={frontierSpaceReason:(s,t,n)=>anatomyView(s,t).space.free>=n?'':'No space'};
  const opening=t.biomass,spent=s.sibling.spent;assert.equal(siblingOperatingQuote(s,t).gather,0);
  for(let n=0;n<2200;n++){s.elapsed+=.25;siblingMarinePlan(s,t,api);assert.equal(hungerMarineWork(s).length,0);siblingMarineTick(s,t,.25,siblingOperatingQuote(s,t));}
  assert.equal(s.hungerMarine.structures.length,4);assert.ok(s.hungerMarine.structures.every(j=>j.status==='active'));near(hungerMarineEffects(s,t).gatherMultiplier,.65);
  near(opening-t.biomass,s.sibling.spent-spent);near(s.hungerMarine.structures.reduce((n,j)=>n+j.cost,0),745);
  assert.deepEqual(restoreHungerMarine(structuredClone(s.hungerMarine),s),s.hungerMarine);
  const before=hungerMarineEffects(s,t);near(siblingMarineFuse(s,[t.id]),745);t.owned=true;t.owner=null;
  assert.deepEqual(hungerMarineEffects(s,t),before);assert.ok(siblingOperatingQuote(s,t).gather>0);
});
test('ordinary autonomous ticking funds deep adaptation and starts lawful finite gathering',async()=>{
  const{anatomyView}=await import('../src/anatomy.js');
  const s=createGame('hollow',{initializeMicrobial:false});s.event=null;s.campaign.act=4;s.campaign.enteredAt=0;s.elapsed=121;
  const api={note(){},counts:()=>Object.fromEntries(ORGANS.map(o=>[o.id,0])),tissue:()=>Object.fromEntries(ORGANS.map(o=>[o.id,[]])),frontierSpaceReason:(s,t,n)=>anatomyView(s,t).space.free>=n?'':'No space',militaryStrategy:()=>null,motherHasSupport:()=>false};
  siblingTick(s,{},.25,api);const t=at(s,s.sibling.holdings[0]);assert.equal(t.id,'abyss');const earned=s.sibling.earned;
  for(let i=0;i<2400;i++){s.elapsed+=.25;siblingTick(s,{},.25,api);}
  assert.equal(t.health,1);assert.ok(s.hungerMarine.structures.some(j=>j.kind==='abyss-mantle'&&j.status==='active'),JSON.stringify({marine:s.hungerMarine.structures,project:s.sibling.project,stock:t.biomass,rates:siblingOperatingQuote(s,t),cooldown:s.sibling.cooldown}));assert.ok(s.sibling.earned>earned);
});
