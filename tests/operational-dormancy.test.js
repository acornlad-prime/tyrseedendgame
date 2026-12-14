// Prepared, unearned anatomy. Candidate sleep states test owner selectors;
// native paid sleep/wake and continuity are proved separately.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, ORGANS, DISCOVERIES } from '../src/engine.js';
import { distributedBodySleepCandidate, distributedBodyOperatingCount } from '../src/distributed-body.js';
import { productionAction, productionTick, productionView } from '../src/production.js';
import { fleetJobReason, fleetView } from '../src/fleet.js';
import { hungerMarineAction, hungerMarineTick, hungerMarineAccess, hungerMarineBiomassDemand, hungerMarineWorkReason } from '../src/hunger-marine.js';
import { hungerOceanWorkReason } from '../src/hunger-ocean.js';
import { oceanChoiceWorkReason } from '../src/hunger-ocean-choices.js';
import { hungerSwarmAction, hungerSwarmWorkReason } from '../src/hunger-swarm.js';
import { hungerDomainsAction } from '../src/hunger-domains.js';
import { discoveryPlan } from '../src/origins.js';
import { addGroup } from '../src/forces.js';
const at=(s,id=s.selectedSite)=>s.sites.find(t=>t.id===id);
function install(s,organs,id=s.selectedSite){const t=at(s,id);for(const [key,n] of Object.entries(organs)){t.organs[key]=n;t.organCosts[key]=Array(n).fill(ORGANS.find(o=>o.id===key).cost);}}
function fixture(id='marsh'){
 const s=createGame('marsh',{initializeMicrobial:false});s.campaign.act=4;s.event=null;s.lifeStory.pending=null;s.paused=false;s.selectedSite=id;s.discoveries=DISCOVERIES.map(d=>d.id);
 const t=at(s);Object.assign(t,{owned:true,discovered:true,owner:null,health:1,ruined:false,biomass:20000,reserve:0});
 install(s,{heart:1,feeder:2,collector:8,cortex:2,nursery:1,senses:1,mobile_nursery:1});return s;
}
const sleep=(s,organId,amount=1)=>distributedBodySleepCandidate(s,{siteId:s.selectedSite,organId,amount});
const api={frontierSpaceReason:()=>'',authorityReason:()=>'',attention:()=>100,usedAttention:()=>0};

test('sleeping every nursery kind stops standing growth and fleet support without deleting capital',()=>{
 for(const organId of ['nursery','mobile_nursery','void_nursery']){
  const s=fixture();install(s,{nursery:0,mobile_nursery:0,void_nursery:0,[organId]:1});let grown=0;
  const hooks={...api,creatureQuote:()=>({cost:70,disabledReason:''}),growCreature:()=>{grown++;return {ok:true};}};
  assert(productionAction(s,'production-add',{siteId:'marsh',formId:'warden',desired:1,reserve:0},hooks).ok);
  const quiet=sleep(s,organId),capital=structuredClone(at(s).organCosts);productionTick(quiet,5,hooks);
  assert.equal(grown,0);assert.match(productionView(quiet,hooks).orders[0].disabledReason,/wake a nursery/);
  assert.deepEqual(at(quiet).organCosts,capital);assert.equal(distributedBodyOperatingCount(quiet,'marsh',organId),0);
  productionTick(s,5,hooks);assert.equal(grown,1);
  if(organId==='mobile_nursery'){
   assert.equal(fleetJobReason(s,{actorId:'player',siteId:'marsh'}), '');
   assert.match(fleetJobReason(quiet,{actorId:'player',siteId:'marsh'}),/nursery/);
   assert(fleetView(quiet).roles.every(r=>!r.requirements.find(q=>q.id==='nursery').met));
  }
 }
});

test('sleeping sensors suspends paid marine anatomy, passage preparation and soundings immediately',()=>{
 const s=fixture('coast'),t=at(s);
 for(const kind of ['osmotic-skin','swimming-nursery']){
  const built=hungerMarineAction(s,'life-hunger-marine-build',{siteId:t.id,kind},api);assert(built.ok,built.message);
  const job=s.hungerMarine.structures.at(-1);s.elapsed+=job.duration;
  hungerMarineTick(s,{hungerMarineRates:{[job.id]:{rate:1}}},job.duration,api);
  s.elapsed+=1;const upkeep=hungerMarineBiomassDemand(s,t);t.biomass-=upkeep;
  hungerMarineTick(s,{siteRates:{coast:{service:1,maintenanceFactor:1,hungerMarineUpkeep:upkeep}}},1,api);
 }
 assert(hungerMarineAccess(s,t).passage);assert.equal(oceanChoiceWorkReason(s,{siteId:t.id,choiceId:'fishery-restraint',ownerAtStart:null}),'');const quiet=sleep(s,'senses'),before=JSON.stringify(s);
 assert.equal(hungerMarineAccess(quiet,t).capacity,0);
 assert.match(hungerMarineWorkReason(quiet,{kind:'passage',sourceId:t.id,ownerAtStart:null}),/swimming nursery/);
 assert.match(hungerOceanWorkReason(quiet,{siteId:t.id,habitatId:'shelf',ownerAtStart:null}),/listening tissue/);
 assert.match(oceanChoiceWorkReason(quiet,{siteId:t.id,choiceId:'fishery-restraint',ownerAtStart:null}),/listening tissue/);
 assert.equal(JSON.stringify(s),before);assert.equal(s.hungerMarine.structures.length,2);assert(s.hungerMarine.structures.every(j=>j.cost>0));
});

test('sleeping feeder or cognition interrupts existing paid swarm work without yielding reserved stock',()=>{
 const s=fixture();s.hungerSovereignty.strategy='conversion';
 const result=hungerSwarmAction(s,'life-hunger-swarm-harvest',{siteId:'marsh'},api);assert(result.ok,result.message);
 const j=s.hungerSwarm.jobs.at(-1),capital=j.cost,stock=j.stock;
 assert.equal(hungerSwarmWorkReason(s,j,api),'');
 for(const [id,amount] of [['feeder',2],['cortex',2]]){
  const quiet=sleep(s,id,amount);assert(hungerSwarmWorkReason(quiet,j,api));assert.equal(j.progress,0);assert.equal(j.yielded,0);assert.equal(j.cost,capital);assert.equal(j.stock,stock);
 }
});

test('sleeping worldroot closes actual marine domain reach without creating a substitute vessel',()=>{
 const s=fixture('coast'),t=at(s);install(s,{worldroot:1});
 // Existing paid asset fixture. This test checks capability, not how it was earned.
 s.lifeWorld.assets.push({id:'prepared-lung',siteId:t.id,kind:'osmotic_lung',status:'active',cost:180});
 const g=addGroup(s,{formId:'warden',siteId:t.id,capital:Array(20).fill(70),biomass:1000});
 const p={domainId:'ocean',mode:'convert',siteId:t.id,groupIds:[g.id],confirm:true};
 const quiet=sleep(s,'worldroot'),before=JSON.stringify(quiet);
 assert.match(hungerDomainsAction(quiet,'life-hunger-domain-start',p,api).message,/Ocean and cross-sea reach/);
 assert.equal(JSON.stringify(quiet),before);const result=hungerDomainsAction(s,'life-hunger-domain-start',p,api);assert(result.ok,result.message);
});

test('research apparatus needs awake organs while previously learned knowledge stays learned',()=>{
 const s=fixture(),d=DISCOVERIES.find(d=>d.id==='closed_ecologies');install(s,{reef:1});
 const before=discoveryPlan(s,d,{},'study-experiment');assert(before.routes.find(r=>r.id==='study-experiment').available);
 const quiet=sleep(s,'nursery'),after=discoveryPlan(quiet,d,{},'study-experiment');
 assert.equal(after.routes.find(r=>r.id==='study-experiment').available,false);assert.deepEqual(quiet.discoveries,s.discoveries);
});
