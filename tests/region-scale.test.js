import test from 'node:test';
import assert from 'node:assert/strict';
import { regionalCampaignScale, regionalOccupationSupport, regionalDestructionSupport, regionalDestructionQuote, regionalDestructionReason } from '../src/region-scale.js';
import { createLifeAccount } from '../src/life-account.js';
import { createDominion, dominionAction, dominionTick, restoreDominion, dominionTermsActionQuote } from '../src/dominion.js';
import { createHungerSwarm, hungerSwarmAction, hungerSwarmTick, hungerSwarmQuote, hungerSwarmWorkReason, restoreHungerSwarm, hungerSwarmView } from '../src/hunger-swarm.js';
import { campaignCityConsumptionQuote, chooseCampaignEvent, completeCampaignProject } from '../src/campaign.js';
import { anatomyBuildReason, anatomyView } from '../src/anatomy.js';
import { ORGANS } from '../src/content.js';
import { LATE_ORGANS, LATE_CREATURES } from '../src/late-content.js';
import { hungerSwarmPanel } from '../src/hunger-swarm-ui.js';

const clone = s => structuredClone(s);
function fixture({ population=265000000, areaKm2=240928, id='regional', mature=true, profile='earth-2040-v030' }={}) {
  const roots=mature?7:0, t={id,name:'The actual region',act:4,owned:true,discovered:true,owner:'cities',health:1,ruined:false,biomass:100000,feedstock:2000,population,areaKm2,industry:28,neighbors:[],organs:{worldroot:roots,feeder:1,cortex:1},organCosts:{worldroot:Array.from({length:roots},(_,i)=>Math.ceil(1600*1.25**i)),feeder:[18],cortex:[55]}};
  return {earthCensusProfile:profile,elapsed:0,selectedSite:id,sites:[t],event:null,ending:null,projects:[],discoveries:[],totalGathered:0,stats:{spent:0,lost:0,gathered:0,recovered:0},lifeAccount:createLifeAccount(),dominion:createDominion(),hungerSwarm:createHungerSwarm(),campaign:{act:4,daughters:[],city:{status:'unresolved',population},factions:{cities:{biomass:2000,earned:0,relation:0,treaty:false}},policies:{authority:'rule',feed:'consume'}},actors:{cities:{pact:false}},governance:{agreements:[]},settlements:{programs:[],cohorts:[]},forces:{serial:1,groups:[{id:'g1',actorId:'player',formId:'colossus',capital:Array(mature?10:1).fill(450),biomass:1000,readiness:1,operationId:null,adaptation:null,location:{kind:'site',siteId:id}}],operations:[],refits:[],reservations:[],occupations:[{siteId:id,actorId:'player',previousOwner:'cities',resistance:35,establishedAt:0}]}};
}
const api={note(){},attention:()=>100,usedAttention:()=>0};
function dominionAdvance(s,dt){s.elapsed+=dt;dominionTick(s,{dominionRates:Object.fromEntries(s.dominion.jobs.map(j=>[j.id,{rate:1}]))},dt,api);}
function swarmAdvance(s,dt){s.elapsed+=dt;hungerSwarmTick(s,{hungerSwarmRates:Object.fromEntries(s.hungerSwarm.jobs.map(j=>[j.id,{rate:1}]))},dt,api);}
function startSwarm(s,kind){const answer=hungerSwarmAction(s,`life-hunger-swarm-${kind}`,{siteId:s.selectedSite,confirm:true},api);assert.equal(answer.ok,true,answer.message);return s.hungerSwarm.jobs.at(-1);}

test('whole-region scale rejects one colossus, remote wealth and merely declared anatomy',()=>{
  const s=fixture({mature:false}),t=s.sites[0],before=clone(s),q=regionalDestructionSupport(s,t);
  assert.equal(q.supplied,false);assert.ok(q.requiredCapital>24000);assert.match(q.reason,/Grow paid local anatomy/);assert.deepEqual(s,before);
  t.biomass=1e9;t.organs.worldroot=12;assert.equal(regionalDestructionSupport(s,t).supplied,false);
  s.hungerDomains={jobs:[{siteId:t.id,frontCapital:1e12,effective:true}]};assert.equal(regionalDestructionSupport(s,t).supplied,false);
  assert.equal(dominionAction(s,'dominion-consume',{siteId:t.id,confirm:true},api).ok,false);
});
test('existing paid anatomy and ten supplied colossi reach a 265-million-person region inside growth caps',()=>{
  const s=fixture(),t=s.sites[0],q=regionalDestructionSupport(s,t);
  assert.ok(t.organs.worldroot<=12);assert.ok(s.forces.groups[0].capital.length<=12);
  assert.equal(q.supplied,true,q.reason);assert.equal(q.requiredForceCapital,4500);assert.equal(regionalOccupationSupport(s,t).supplied,true);
  assert.equal(regionalCampaignScale(s,t).multiplier,17);assert.equal(regionalCampaignScale(s,t).tier,'region');
});
test('moving, empty, reserved, unready and sleeping physical support cannot be borrowed',()=>{
  for(const change of [s=>s.forces.groups[0].location={kind:'site',siteId:'elsewhere'},s=>s.forces.groups[0].biomass=0,s=>s.forces.groups[0].readiness=.74,s=>s.forces.groups[0].operationId='other-operation',s=>s.forces.reservations.push({groupIds:['g1']}),s=>s.distributedBody={sleepers:[{siteId:'regional',organId:'worldroot',amount:7}]}]){
    const s=fixture();change(s);assert.equal(regionalDestructionSupport(s,'regional').supplied,false);
  }
});
test('new whole-region quotes pay for scope and bounded work; legacy terms remain exact',()=>{
  const s=fixture(),base={cost:80,duration:180},q=regionalDestructionQuote(s,s.sites[0],base);
  assert.equal(q.cost,1360);assert.ok(q.duration>180&&q.duration<700);assert.equal(q.regionalScale.population,265000000);
  s.earthCensusProfile='earth-v029';assert.deepEqual(regionalDestructionQuote(s,s.sites[0],base),base);assert.equal(regionalDestructionReason(s,s.sites[0]),'');
});
test('funded dominion work rechecks support, preserves its paid quote and refunds unused work only',()=>{
  const s=fixture(),t=s.sites[0],q=dominionTermsActionQuote(s,'dominion-consume',{siteId:t.id,confirm:true},api),opening=t.biomass;
  assert.equal(q.capacity.supplied,true);assert.equal(dominionAction(s,'dominion-consume',{siteId:t.id,confirm:true},api).ok,true);
  const j=s.dominion.jobs[0];assert.equal(j.cost,q.cost);assert.equal(t.biomass,opening-q.cost);dominionAdvance(s,30);assert.deepEqual(restoreDominion(clone(s.dominion),s),s.dominion);
  const progress=j.progress,stock=t.feedstock;s.forces.groups[0].biomass=0;dominionAdvance(s,1000);assert.equal(j.progress,progress);assert.equal(t.population,265000000);assert.equal(t.feedstock,stock);
  s.forces.groups[0].biomass=1000;const bank=t.biomass;assert.equal(dominionAction(s,'dominion-cancel',{id:j.id},api).ok,true);assert.equal(t.biomass,bank+j.cost*(1-progress/j.duration));
});
test('mature dominion destruction retains actual population loss and finite material conservation',()=>{
  const s=fixture(),t=s.sites[0];assert.equal(dominionAction(s,'dominion-consume',{siteId:t.id,confirm:true},api).ok,true);
  const j=s.dominion.jobs[0],stock=j.stock;dominionAdvance(s,j.duration);assert.equal(t.population,0);assert.equal(t.industry,0);assert.equal(s.stats.gathered,stock*.8);assert.equal(s.dominion.jobs.length,0);assert.equal(s.lifeAccount.receipts.at(-1).people,265000000);
});
test('scaled swarm quote, UI, restore and final transaction use the same paid work',()=>{
  const s=fixture(),t=s.sites[0],foothold=startSwarm(s,'foothold');swarmAdvance(s,foothold.duration);
  const q=hungerSwarmQuote(s,'assimilate',t),j=startSwarm(s,'assimilate');assert.equal(j.cost,2040);assert.equal(j.cost,q.cost);swarmAdvance(s,30);assert.deepEqual(restoreHungerSwarm(clone(s.hungerSwarm),s),s.hungerSwarm);
  const before=j.progress;s.forces.groups[0].biomass=0;swarmAdvance(s,1000);assert.equal(j.progress,before);assert.equal(t.population,265000000);assert.match(j.reason,/capacity/);
  const view=hungerSwarmView(s,api);const html=hungerSwarmPanel(s,view);assert.match(html,/2,040 local biomass/);assert.match(html,/operational support/);
  s.forces.groups[0].biomass=1000;swarmAdvance(s,j.duration);assert.equal(j.status,'complete');assert.equal(t.population,0);assert.equal(s.lifeAccount.receipts.at(-1).people,265000000);assert.deepEqual(restoreHungerSwarm(clone(s.hungerSwarm),s),s.hungerSwarm);
});
test('new arrivals demand review without repricing an already funded destruction',()=>{
  const s=fixture(),t=s.sites[0];assert.equal(dominionAction(s,'dominion-consume',{siteId:t.id,confirm:true},api).ok,true);const j=s.dominion.jobs[0],price=j.cost;t.population++;
  dominionAdvance(s,1000);assert.equal(j.progress,0);assert.equal(j.cost,price);assert.match(regionalDestructionReason(s,t,j),/New residents/);
});
test('city consumption pays a scaled quote and cannot commit after its local military support leaves',()=>{
  const s=fixture({id:'metropolis',population:28000000,areaKm2:1483}),t=s.sites[0];s.event={id:'city_crisis'};
  const cityApi={...api,home:()=>t,projectReason:()=>'',start:(s,kind,target,name,cost,duration,site,attention,energy)=>{site.biomass-=cost;s.stats.spent+=cost;s.projects.push({id:'city-1',kind,target,name,cost,duration,siteId:site.id,attention,energy,progress:0});return{ok:true};}};
  const q=campaignCityConsumptionQuote(s);assert.equal(q.cost,480);assert.equal(chooseCampaignEvent(s,'consume',cityApi).ok,true);const j=s.projects[0];assert.deepEqual(j.regionalScale,q.regionalScale);
  s.forces.groups[0].biomass=0;const before=clone(s);assert.equal(completeCampaignProject(s,j,cityApi).ok,false);assert.deepEqual(s,before);
  s.forces.groups[0].biomass=1000;s.elapsed=j.duration;assert.equal(completeCampaignProject(s,j,cityApi).ok,true);assert.equal(t.population,0);assert.equal(s.lifeAccount.receipts.at(-1).people,28000000);
});
test('tampered scaled job fees and snapshot shapes fail native restoration',()=>{
  const s=fixture();assert.equal(dominionAction(s,'dominion-consume',{siteId:s.selectedSite,confirm:true},api).ok,true);s.elapsed=1;
  for(const change of [x=>x.jobs[0].cost=80,x=>x.jobs[0].regionalScale.free=true,x=>x.jobs[0].regionalScale.population=-1]){const raw=clone(s.dominion);change(raw);assert.throws(()=>restoreDominion(raw,s));}
});

test('a qualifying mature deployment fits native anatomy and supports its energy without infinite stock',()=>{
  const s=fixture({id:'granary',mature:false}),t=s.sites[0],organs=[...ORGANS,...LATE_ORGANS];t.organs={};t.organCosts={};
  const order=['solar','solar','solar','heart','feeder','cortex','nursery','deepcortex','bulwark',...Array(7).fill('worldroot')];
  for(const id of order){const d=organs.find(d=>d.id===id);assert.equal(anatomyBuildReason(s,t,id),'',id);const cost=Math.ceil(d.cost*1.25**(t.organs[id]||0));t.biomass-=cost;s.stats.spent+=cost;t.organCosts[id]||=[];t.organCosts[id].push(cost);t.organs[id]=(t.organs[id]||0)+1;}
  s.forces.groups[0].capital=Array(10).fill(450);t.biomass-=4500;s.stats.spent+=4500;
  const space=anatomyView(s,t);assert.equal(space.space.over,0);assert.equal(space.support.over,0);
  const supply=13+organs.reduce((n,d)=>n+(d.supply||0)*(t.organs[d.id]||0),0);
  const demand=5+organs.reduce((n,d)=>n+(d.energy||0)*(t.organs[d.id]||0),0)+10*LATE_CREATURES.find(d=>d.id==='colossus').energy;
  assert.ok(supply>=demand,`${supply} supply >= ${demand} body, forces and work energy`);assert.ok(s.stats.spent<40000);assert.equal(regionalDestructionSupport(s,t).supplied,true);
});
