// Prepared/unearned local anatomy isolates native conservation and contract hooks.
// Only the schema24 migration fixture was produced by an unchanged older engine.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGame,restoreGame,act,step,getView,ORGANS,SAVE_VERSION} from '../src/engine.js';
import {territorialAccess} from '../src/governance.js';
import {prepareScopedCivicAccess} from './helpers/prepared-scoped-access.js';
import {livingPlanetHeldMaterial,livingPlanetEffects} from '../src/living-planet.js';
import {baseRegionalDevelopmentEffects,regionalDevelopmentEffects} from '../src/regional-development.js';
import {dominionIndustry,dominionCivicId} from '../src/dominion.js';
import {physicalScaleView} from '../src/physical-scale.js';
const at=(s,id)=>s.sites.find(t=>t.id===id);
const close=(a,b)=>assert(Math.abs(a-b)<1e-6,`${a} != ${b}`);
const call=(s,a,p={})=>{const r=act(s,a,p);assert.equal(r.ok,true,r.message);return r;};
function install(t,counts){for(const[id,n]of Object.entries(counts)){t.organs[id]=n;t.organCosts[id]=Array.from({length:n},(_,i)=>Math.ceil(ORGANS.find(o=>o.id===id).cost*1.25**i));}}
function fixture(civic=false){const s=createGame('marsh',{initializeMicrobial:false}),id=civic?'metropolis':'marsh',t=at(s,id);s.campaign.act=civic?3:2;s.discoveries.push('rooting','language');Object.assign(t,{owned:true,discovered:true,health:1,biomass:10000,administration:'negotiated'});install(t,{collector:8,cortex:3,feeder:2,...(civic?{heart:1}:{})});s.selectedSite=id;s.event=null;s.lifeStory.pending=null;s.paused=false;s.flags.encounter=true;if(civic){prepareScopedCivicAccess(s,t.owner,[t.id]);s.campaign.factions[t.owner].relation=80;s.campaign.factions[t.owner].biomass=10000;}return s;}
function settle(s){if(s.event)call(s,'choice',{id:s.event.choices.some(c=>c.id==='wait')?'wait':s.event.choices[0].id});if(s.lifeStory.pending)call(s,'life-story-defer');s.paused=false;}
function run(s,seconds){for(let i=0;i<seconds;i++){settle(s);step(s,1);}settle(s);}

test('authentic schema24 retains v25 owners and starts prospective Wave1 records',()=>{
 const raw=JSON.parse(readFileSync(new URL('./fixtures/v025-schema24-paid-growth.json',import.meta.url),'utf8'));assert.equal(raw.version,24);
 const s=restoreGame(raw);assert.equal(s.version,SAVE_VERSION);assert.ok(SAVE_VERSION>=25);
 for(const key of ['lifeAccount','hungerIncorporation','hungerPaths','hungerMinds','hungerSwarm','hungerDomains'])assert.deepEqual(s[key],raw[key]);
 for(const key of ['livingPlanet','humanAgendas','livingEarthStory'])assert.equal(s[key].createdAt,raw.elapsed);
 assert.deepEqual(s.humanAgendas.evidence,[]);assert.deepEqual(s.livingEarthStory.records,[]);close(livingPlanetHeldMaterial(s),0);
 const loaded=restoreGame(structuredClone(s));for(const key of ['livingPlanet','humanAgendas','livingEarthStory']){assert.deepEqual(loaded[key],s[key]);const bad=structuredClone(s);delete bad[key];assert.throws(()=>restoreGame(bad));}
});

test('native manual and automatic gathering debit one source and report actual output once',()=>{
 const s=fixture(),t=at(s,'marsh'),r=s.livingPlanet.regions.marsh,stock=t.feedstock,food=t.biomass;
 call(s,'feed');close(stock-t.feedstock,3);close(t.biomass-food,3);close(r.pending.gathered,3);
 const f=getView(s,{includePlanning:false}),g=f.siteRates.marsh.gather,previous=r.pending.gathered,total=s.totalGathered;
 step(s,.25);close(r.pending.gathered-previous,g*.25);close(s.totalGathered-total,g*.25);
 const restored=restoreGame(structuredClone(s));assert.deepEqual(restored.livingPlanet,s.livingPlanet);
});

test('regional care uses the native opening-reserve upkeep allocation exactly once',()=>{
 const s=fixture(),t=at(s,'marsh'),opening=t.biomass;call(s,'life-planet-care',{siteId:t.id,enabled:true});close(opening-t.biomass,30);
 const f=getView(s,{includePlanning:false}),rate=f.siteRates.marsh;close(rate.livingPlanetUpkeep,.02);
 const food=t.biomass,spent=s.stats.spent,paid=s.livingPlanet.regions.marsh.care.upkeepPaid;
 step(s,.25);close(t.biomass-food,rate.biomassRate*.25);close(s.livingPlanet.regions.marsh.care.upkeepPaid-paid,.005);
 close(s.stats.spent-spent,(rate.gather-rate.biomassRate)*.25);
 call(s,'life-planet-care',{siteId:t.id,enabled:false});close(getView(s,{includePlanning:false}).siteRates.marsh.livingPlanetUpkeep,0);
});

test('civic provisions escrow existing funds and never become player food or new production',()=>{
 const s=fixture(true),t=at(s,'metropolis'),bank=s.campaign.factions[t.owner],before=bank.biomass,spent=bank.spent,player=physicalScaleView(s),gathered=s.totalGathered;
 call(s,'life-planet-provision',{siteId:t.id,amount:100});close(bank.biomass,before-100);close(bank.spent-spent,0);close(livingPlanetHeldMaterial(s),100);
 const after=physicalScaleView(s);close(after.civicProvisionKg,100);close(after.storedFoodKg,player.storedFoodKg);close(after.livingMassKg,player.livingMassKg);close(s.totalGathered,gathered);
 assert.deepEqual(restoreGame(structuredClone(s)).livingPlanet,s.livingPlanet);
});

test('regional conditions apply each new industry food water and housing factor once',()=>{
 const s=fixture(true),t=at(s,'metropolis');s.livingPlanet.regions.metropolis.pools.producers=.55;s.livingPlanet.regions.metropolis.pools.water=.7;
 const base=baseRegionalDevelopmentEffects(s,t),factor=livingPlanetEffects(s,t),combined=regionalDevelopmentEffects(s,t);
 close(combined.food,base.food*factor.foodMultiplier);close(combined.water,base.water*factor.waterMultiplier);
 close(combined.industryMultiplier,base.industryMultiplier*factor.industryMultiplier);assert.equal(combined.habitableSpace,Math.floor(base.habitableSpace*factor.habitableSpaceMultiplier));
});


test('native civic production credits its existing actor once after the regional modifier',()=>{
 const s=fixture(true),owner='cities',bank=s.campaign.factions[owner];
 s.livingPlanet.regions.metropolis.pools.producers=.55;
 const expected=s.sites.filter(t=>(t.act||1)<=s.campaign.act&&dominionCivicId(s,t)===owner).reduce((n,t)=>n+dominionIndustry(s,t).civic,0)*.25;
 const earned=bank.earned;step(s,.25);close(bank.earned-earned,expected);
});

test('paid native civic upkeep earns local trust, guards harm and transfers support only once',()=>{
 const s=fixture(true),t=at(s,'metropolis'),bank=s.campaign.factions.cities;
 call(s,'institution-pledge',{id:'civic_utilities',siteId:t.id});call(s,'institution-sponsor',{id:'civic_utilities',siteId:t.id});run(s,125);
 const institution=s.institutions.projects.find(p=>p.siteId===t.id&&p.kind==='civic_utilities');assert.equal(institution.status,'active');assert(institution.upkeepPaid>0);
 const reserve=t.biomass,civic=bank.biomass,spent=bank.spent;
 const result=call(s,'life-human-contract-open',{actorId:'cities',siteId:t.id,institutionId:institution.id});
 close(reserve-t.biomass,45);close(civic-bank.biomass,18);close(bank.spent-spent,18);
 const contract=s.humanAgendas.contracts.find(c=>c.id===result.contractId);assert(contract);assert.equal(contract.verifiedSeconds,0);
 assert.equal(act(s,'life-human-contract-cooperate',{id:contract.id}).ok,false);
 const before=JSON.stringify([t.biomass,t.population,s.lifeAccount.receipts]);
 const denied=act(s,'life-incorporation-feed',{siteId:t.id,count:1,confirm:true});assert.equal(denied.ok,false);assert.match(denied.message,/safeguard/);assert.equal(JSON.stringify([t.biomass,t.population,s.lifeAccount.receipts]),before);
 run(s,245);assert(contract.verifiedSeconds>=contract.requiredSeconds);call(s,'life-human-contract-cooperate',{id:contract.id});
 const bankBefore=bank.biomass,food=t.biomass,gathered=s.totalGathered;call(s,'life-human-contract-support',{id:contract.id});
 close(bankBefore-bank.biomass,60);close(t.biomass-food,60);close(s.totalGathered-gathered,60);
 assert.equal(act(s,'life-human-contract-support',{id:contract.id}).ok,false);
 const loaded=restoreGame(structuredClone(s));assert.deepEqual(loaded.humanAgendas,s.humanAgendas);assert.equal(act(loaded,'life-human-contract-support',{id:contract.id}).ok,false);
 // An earned local-works agreement is useful without conferring general access.
 for(const agreement of s.governance.agreements.filter(a=>a.kind==='access'))call(s,'agreement-terminate',{id:agreement.id});assert.equal(bank.treaty,false);assert.equal(territorialAccess(s,t),null);s.regionalDevelopment.regions.metropolis.infrastructure=.7;
 call(s,'regional-development-start',{id:'reconstruct',siteId:t.id});const project=s.regionalDevelopment.projects.find(p=>p.siteId===t.id&&p.kind==='reconstruct');assert(project);
 run(s,2);assert(project.progress>0,'The paid scoped undertaking must actually progress.');
 call(s,'life-human-contract-close',{id:contract.id});const progress=project.progress;run(s,2);close(project.progress,progress);assert.match(project.reason,/withdrawn|consent|trust/);
});

test('actual native casualty is witnessed once and a human plan spends its existing actor bank',()=>{
 const s=fixture(true),t=at(s,'foundry');Object.assign(t,{owned:true,discovered:true,owner:null,administration:'rule',health:1,biomass:10000,population:100,industry:20});install(t,{heart:1,collector:8,cortex:3,feeder:1});
 Object.assign(s.hungerSovereignty,{strategy:'conversion',government:'unified',strategyOrigin:'legacy',governmentOrigin:'legacy'});
 call(s,'life-incorporation-feed',{siteId:t.id,count:1,confirm:true});const job=s.hungerIncorporation.jobs.at(-1);run(s,Math.ceil(job.duration)+2);
 assert.equal(s.hungerIncorporation.jobs.find(j=>j.id===job.id).status,'complete');assert.equal(t.population,99);
 const evidence=s.humanAgendas.evidence.filter(e=>e.actorId==='cities'&&e.siteId===t.id&&e.kind==='devouring');assert.equal(evidence.length,1);assert.equal(evidence[0].people,1);
 const bank=s.campaign.factions.cities,before=bank.biomass,spent=bank.spent;
 call(s,'life-human-plan-start',{actorId:'cities',siteId:t.id,kind:'inspect',evidenceId:evidence[0].id});close(before-bank.biomass,18);close(bank.spent-spent,18);
 const plan=s.humanAgendas.plans.at(-1);assert.equal(plan.kind,'inspect');
 assert.equal(act(s,'life-human-plan-start',{actorId:'cities',siteId:t.id,kind:'inspect',evidenceId:evidence[0].id}).ok,false);
 run(s,65);assert.equal(plan.status,'completed');assert.equal(s.humanAgendas.evidence.filter(e=>e.actorId==='cities'&&e.siteId===t.id&&e.kind==='devouring').length,1);
 assert.deepEqual(restoreGame(structuredClone(s)).humanAgendas,s.humanAgendas);
});

test('civic freight uses the native shared edge budget and moves the same escrow once',()=>{
 const s=fixture(true),from=at(s,'metropolis'),to=at(s,'granary');Object.assign(to,{owned:true,discovered:true,health:1,biomass:10000,administration:'negotiated'});install(to,{heart:1,collector:8,conduit:2});
 prepareScopedCivicAccess(s,from.owner,[from.id,to.id]);call(s,'life-planet-provision',{siteId:from.id,amount:100});const player=from.biomass;
 call(s,'life-planet-trade',{siteId:from.id,targetId:to.id,amount:40});close(player-from.biomass,2);close(livingPlanetHeldMaterial(s),100);
 const job=s.livingPlanet.shipments.at(-1),f=getView(s,{includePlanning:false}),move=f.livingPlanetFreight.find(m=>m.id===job.id);assert(move&&move.amount>0);
 const link=f.logisticsLinks.find(e=>e.ids.includes(from.id)&&e.ids.includes(to.id));assert(link);assert(link.used<=link.capacity+1e-8);
 const before=s.livingPlanet.settlements[to.id].provisionStock;step(s,.25);close(job.held,40-move.amount);close(s.livingPlanet.settlements[to.id].provisionStock-before,move.amount);close(livingPlanetHeldMaterial(s),100);
 assert.deepEqual(restoreGame(structuredClone(s)).livingPlanet,s.livingPlanet);
});

test('actual manual depletion changes native food-web output after a paid-clock cycle',()=>{
 const s=fixture(),t=at(s,'marsh'),r=s.livingPlanet.regions.marsh;const animal=r.pools.animals;
 for(let i=0;i<150;i++)call(s,'feed',{siteId:t.id});close(r.pending.gathered,450);
 run(s,60);assert(r.harvested>=450);assert(r.pools.animals<animal);assert(livingPlanetEffects(s,t).gatherMultiplier<1);
 assert.deepEqual(restoreGame(structuredClone(s)).livingPlanet,s.livingPlanet);
});

test('an authored native story choice pauses safely and enforces its actual local harvest stop',()=>{
 const s=fixture(true),t=at(s,'saltfront');s.campaign.act=4;Object.assign(t,{owned:true,discovered:true,health:1,biomass:10000,administration:'negotiated'});install(t,{heart:1,collector:8,cortex:2,feeder:2});prepareScopedCivicAccess(s,t.owner,[t.id]);s.campaign.factions[t.owner].relation=80;s.selectedSite=t.id;
 run(s,31);assert(s.livingEarthStory.arrivals.some(a=>a.sceneId==='le-dryland-01'));
 assert(getView(s,{includePlanning:false}).siteRates[t.id].gather>0);
 call(s,'living-earth-story-open',{id:'le-dryland-01'});assert(s.paused);const time=s.elapsed;step(s,1);assert.equal(s.elapsed,time);assert.equal(act(s,'feed',{siteId:t.id}).ok,false);
 const biomass=t.biomass,trust=s.trust;call(s,'living-earth-story-choice',{id:'stop'});close(t.biomass,biomass);close(s.trust,trust);assert.equal(s.livingEarthStory.pending,null);assert(s.paused);
 const promise=s.livingEarthStory.promises.find(p=>p.siteId===t.id&&p.type==='stop-work');assert(promise);
 const stopped=getView(s,{includePlanning:false}).siteRates[t.id];close(stopped.gather,0);assert(stopped.regen>0);
 assert.equal(act(s,'feed',{siteId:t.id}).ok,false);assert.equal(act(s,'life-planet-policy',{siteId:t.id,policy:'strip'}).ok,false);
 const loaded=restoreGame(structuredClone(s));assert.deepEqual(loaded.livingEarthStory,s.livingEarthStory);close(getView(loaded,{includePlanning:false}).siteRates[t.id].gather,0);
 call(s,'living-earth-story-withdraw-promise',{id:promise.id});assert(getView(s,{includePlanning:false}).siteRates[t.id].gather>0);
});
