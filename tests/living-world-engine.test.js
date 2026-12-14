import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, act, step, getView, restoreGame, ORGANS } from '../src/engine.js';
import { hungerMarineAction, hungerMarineTick, hungerMarineWork, hungerMarineBiomassDemand, marineRouteEffects } from '../src/hunger-marine.js';
import { hungerOceanAction, hungerOceanTick, hungerOceanWork, hungerOceanBiomassDemand, hungerOceanEffects, hungerOceanHeldMaterial } from '../src/hunger-ocean.js';
import { regionalDevelopmentEffects } from '../src/regional-development.js';
import { resolveSupplementalStory } from './helpers/story-driver.js';
const clone=x=>structuredClone(x),at=(s,id=s.selectedSite)=>s.sites.find(t=>t.id===id),near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
const api={frontierSpaceReason:()=>''};
// Prepared adult accounting fixture, NOT an earned opening or full-route run.
// Installed organs have paid-capital records. Marine prerequisites are created
// through their paid subsystem, with deliberately supplied fixture allocation.
function fixture(id='coast'){
 const s=createGame('hollow',{initializeMicrobial:false});s.campaign.act=4;s.actors.directorate.defeated=true;s.flags={encounter:true,echo:true,pactOffered:true};s.discoveries=['rooting','language','defense','symbiosis','mobility'];s.campaign.city.status='aided';s.selectedSite=id;at(s,'hollow').core=false;
 const t=at(s);Object.assign(t,{owned:true,discovered:true,owner:null,core:true,biomass:20000,health:1,ruined:false});
 const organs=id==='abyss'?{furnace:3,cortex:2,feeder:1,senses:1,conduit:1}:{solar:2,collector:2,cortex:2,feeder:1,senses:1,conduit:1};
 for(const [id,count]of Object.entries(organs)){t.organs[id]=count;t.organCosts[id]=Array.from({length:count},(_,i)=>Math.ceil(ORGANS.find(o=>o.id===id).cost*1.25**i));}
 if(id==='coast'){const peer=at(s,'uplands');Object.assign(peer,{owned:true,discovered:true,owner:null,biomass:0,health:1,ruined:false});}
 for(const kind of ['osmotic-skin','swimming-nursery','surface-raft',...(id==='abyss'?['abyss-mantle']:[])]){
  const r=hungerMarineAction(s,'life-hunger-marine-build',{kind},api);assert.equal(r.ok,true,r.message);const j=s.hungerMarine.structures.at(-1);
  for(const dt of [j.duration,1]){const upkeep=hungerMarineBiomassDemand(s,t),f={hungerRates:Object.fromEntries(hungerMarineWork(s).map(j=>[j.id,{rate:1}])),siteRates:{[id]:{maintenanceFactor:1,service:1,hungerMarineUpkeep:upkeep}}};t.biomass-=upkeep*dt;s.stats.spent+=upkeep*dt;s.elapsed+=dt;hungerMarineTick(s,f,dt,api);}
 }
 return s;
}
function allocatedOcean(s,dt){const t=at(s),upkeep=hungerOceanBiomassDemand(s,t),f={hungerRates:Object.fromEntries(hungerOceanWork(s).map(j=>[j.id,{rate:1}])),siteRates:{[t.id]:{maintenanceFactor:1,service:1,hungerOceanUpkeep:upkeep}}};t.biomass-=upkeep*dt;s.stats.spent+=upkeep*dt;s.elapsed+=dt;hungerOceanTick(s,f,dt,api);}
function arrange(s,habitatId,choiceId){let r=hungerOceanAction(s,'life-world-ocean-start',{habitatId,kind:'survey'},api);assert.equal(r.ok,true,r.message);allocatedOcean(s,s.hungerOcean.jobs.at(-1).duration);r=hungerOceanAction(s,'life-world-ocean-choose',{choiceId},api);assert.equal(r.ok,true,r.message);const j=s.hungerOcean.structures.at(-1);allocatedOcean(s,j.duration);allocatedOcean(s,1);assert.equal(j.status,'active');return j;}
const view=s=>getView(s,{includePlanning:false});
function advanceOne(s){resolveSupplementalStory(s);if(s.paused&&!s.event&&!s.lifeStory.pending)assert.equal(act(s,'pause').ok,true);const elapsed=s.elapsed;step(s,.25);resolveSupplementalStory(s);assert.equal(s.elapsed,elapsed+.25,`Fixture paused on ${s.event?.id||s.lifeStory?.pending?.id||'unknown moment'}`);}

test('prepared adult forecast applies maintained ocean gathering, maintenance and freight exactly once',()=>{
 const s=fixture(),j=arrange(s,'shelf','fishery-restraint'),neutral=clone(s);neutral.hungerOcean.structures.find(x=>x.id===j.id).status='suspended';const a=view(s),b=view(neutral),r=a.siteRates.coast,base=b.siteRates.coast;
 near(r.capacity,base.capacity*.65);near(r.gather,base.gather*.65);near(r.maintenance-base.maintenance,.4);near(r.supply,base.supply);
 const link=v=>v.logisticsLinks.find(x=>x.ids.includes('coast')&&x.ids.includes('uplands'));
 assert.ok(link(a)&&link(b),'Prepared neighboring root requests an actual supply route');
 const source=at(s),peer=at(s,'uplands'),regional=Math.max(.1,Math.min(regionalDevelopmentEffects(s,source).transport,regionalDevelopmentEffects(s,peer).transport)),condition=Math.min(s.regionalDevelopment.regions.coast?.infrastructure??1,s.regionalDevelopment.regions.uplands?.infrastructure??1);
 near(link(a).capacity-link(b).capacity,marineRouteEffects(s,source,peer).capacityFactor*regional*condition*r.maintenanceFactor);
 const result=act(s,'life-world-ocean-retire',{id:j.id});assert.equal(result.ok,true,result.message);const retired=view(s);near(retired.siteRates.coast.capacity,base.capacity);near(retired.siteRates.coast.maintenance,base.maintenance);near(link(retired).capacity,link(b).capacity);
});
test('native engine restore retains actual live ocean equipment and sealed reserves without duplicating material',()=>{
 const s=fixture('abyss'),j=arrange(s,'plain','plain-reserve'),before=at(s).biomass;assert.equal(hungerOceanHeldMaterial(s),80);const restored=restoreGame(clone(s));assert.deepEqual(restored.hungerOcean,s.hungerOcean);near(at(restored).biomass,before);assert.equal(hungerOceanHeldMaterial(restored),80);assert.equal(restored.hungerOcean.structures[0].status,'active');near(view(restored).siteRates.abyss.capacity,view(s).siteRates.abyss.capacity);assert.equal(act(restored,'life-world-ocean-retire',{id:j.id}).ok,true);near(at(restored).biomass,before+80);assert.equal(hungerOceanHeldMaterial(restored),0);assert.equal(act(restored,'life-world-ocean-retire',{id:j.id}).ok,false);
});
test('normal engine allocation advances and charges a newly paid ocean sounding',()=>{
 const s=fixture(),before=at(s).biomass,r=act(s,'life-world-ocean-start',{habitatId:'shelf',kind:'survey'});assert.equal(r.ok,true,r.message);const j=s.hungerOcean.jobs.at(-1);near(at(s).biomass,before-j.cost);const f=view(s);assert.equal(f.hungerRates[j.id].rate,1);const progress=j.progress,paid=j.paidUpkeep;advanceOne(s);near(j.progress-progress,.25);near(j.paidUpkeep-paid,.02*.25);assert.ok(view(s).siteRates.coast.hungerOceanUpkeep>0);assert.deepEqual(restoreGame(clone(s)).hungerOcean,s.hungerOcean);
});
test('a real engine support-loss tick suspends the ocean effect and stops its ongoing bonus',()=>{
 const s=fixture(),j=arrange(s,'shelf','fishery-intake');assert.equal(hungerOceanEffects(s,at(s)).gatherMultiplier,1.25);
 // Prepared power outage: remove the fixture's power organs and matching capital.
 for(const id of ['solar','collector']){at(s).organs[id]=0;at(s).organCosts[id]=[];}at(s).biomass=0;
 const before=view(s);assert.ok(before.siteRates.coast.service<1||before.siteRates.coast.hungerOceanUpkeep===0);advanceOne(s);assert.equal(j.status,'suspended');assert.equal(hungerOceanEffects(s,at(s)).gatherMultiplier,1);const restored=restoreGame(clone(s));assert.equal(restored.hungerOcean.structures[0].status,'suspended');
});
test('equipment construction and queued storm recovery both receive ordinary engine work allocation',()=>{
 const s=fixture();let r=act(s,'life-world-ocean-start',{habitatId:'surface',kind:'survey'});assert.equal(r.ok,true,r.message);allocatedOcean(s,s.hungerOcean.jobs.at(-1).duration);
 r=act(s,'life-world-ocean-choose',{choiceId:'surface-open'});assert.equal(r.ok,true,r.message);const j=s.hungerOcean.structures.at(-1);assert.equal(view(s).hungerRates[j.id].rate,1);advanceOne(s);near(j.progress,.25);
 allocatedOcean(s,j.duration-j.progress);allocatedOcean(s,91);allocatedOcean(s,1);assert.equal(j.stormDue,true);
 r=act(s,'life-world-ocean-repair',{id:j.id});assert.equal(r.ok,true,r.message);assert.equal(j.recoveryRemaining,30);assert.equal(view(s).hungerRates[j.id].rate,1);advanceOne(s);near(j.recoveryRemaining,29.75);assert.equal(j.status,'suspended');assert.equal(hungerOceanEffects(s,at(s)).gatherMultiplier,1);assert.deepEqual(restoreGame(clone(s)).hungerOcean,s.hungerOcean);
});
test('finite vent support reduces engine maintenance once without adding solar supply or food',()=>{
 const s=fixture('abyss'),j=arrange(s,'vent','vent-tap'),neutral=clone(s);neutral.hungerOcean.structures.find(x=>x.id===j.id).status='suspended';const a=view(s),b=view(neutral);near(a.siteRates.abyss.maintenance,b.siteRates.abyss.maintenance-2);near(a.siteRates.abyss.supply,b.siteRates.abyss.supply);near(a.siteRates.abyss.capacity,b.siteRates.abyss.capacity*.85);const chemistry=j.chemicalSpent;advanceOne(s);near(j.chemicalSpent-chemistry,.125);assert.deepEqual(restoreGame(clone(s)).hungerOcean,s.hungerOcean);
});
