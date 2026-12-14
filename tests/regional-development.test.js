import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, act, step, getView, restoreGame } from '../src/engine.js';
import { createAccessAgreement, createWaterServiceAgreement, waterServiceAgreement, territorialAccess } from '../src/governance.js';
import { regionalDevelopmentAction, regionalDevelopmentEffects, regionalDevelopmentTick, regionalDevelopmentView, regionalDevelopmentLostSite } from '../src/regional-development.js';
import { dominionIndustry } from '../src/dominion.js';
import { regionalDevelopmentPanel } from '../src/regional-development-ui.js';
import { renderMap } from '../src/visuals.js';
import { anatomy, run } from './helpers/mobility-fixture.js';
const at=(s,id)=>s.sites.find(x=>x.id===id),near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
function ready(){const s=createGame();s.campaign.act=4;s.campaign.city.status='aided';s.discoveries.push('symbiosis','continental');for(const site of s.sites)if(site.act!==5)site.discovered=true;for(const id of ['granary','saltfront','meridian','metropolis','caldera']){Object.assign(at(s,id),{owned:true,biomass:2000});anatomy(s,id,{heart:1,cortex:1,collector:1});}for(const [id,b]of Object.entries(s.campaign.factions)){b.relation=60;b.biomass=2000;createAccessAgreement(s,id);}return s;}
function start(s,id,siteId,sourceId){const result=act(s,'regional-development-start',{id,siteId,sourceId});assert.equal(result.ok,true,result.message);return s.regionalDevelopment.projects.at(-1);}
function tick(s,seconds,rate=1,service=1){s.elapsed+=seconds;regionalDevelopmentTick(s,{regionalDevelopmentRates:Object.fromEntries(s.regionalDevelopment.projects.map(p=>[p.id,{rate,reason:rate?'':'Waiting for local energy'}])),siteRates:Object.fromEntries(s.sites.filter(x=>x.owned).map(x=>[x.id,{service,gather:0}]))},seconds);act(s,'speed',{value:s.speed});}
const roundTrip=s=>assert.deepEqual(restoreGame(structuredClone(s)),s);
test('Saint Orison has actual civic industry, local water consent and a bank-funded service ledger',()=>{
  const s=createGame();assert.equal(at(s,'city').owner,'cities');assert.equal(at(s,'city').industry,12);const initial=s.campaign.factions.cities.biomass;
  createWaterServiceAgreement(s,'hollow');assert.equal(s.campaign.factions.cities.treaty,false);const before=structuredClone(s),v=getView(s);assert.equal(v.pactIncome,.35);assert.deepEqual(s,before);assert.equal(waterServiceAgreement(s).siteIds[1],'city');assert.ok(dominionIndustry(s,at(s,'city')).civic>0);
  s.campaign.factions.cities.biomass=0;assert.equal(getView(s).pactIncome,0);s.campaign.factions.cities.biomass=initial;roundTrip(s);
});
test('water compensation pays from the real civic bank at its named source and cannot fall back after source loss',()=>{
  const s=createGame(),bank=s.campaign.factions.cities;createWaterServiceAgreement(s,'hollow');
  const balance=bank.biomass,spent=bank.spent,earned=bank.earned;step(s,.25);
  near(bank.spent-spent,.35*.25);near(bank.earned-earned,12*.006*.25);near(bank.biomass,balance+bank.earned-earned-.35*.25);
  const city=at(s,'city');Object.assign(city,{owned:true,biomass:200});anatomy(s,'city',{heart:1,collector:1});const before=bank.biomass;
  assert.equal(act(s,'water-service-relocate',{siteId:'city'}).ok,true);near(bank.biomass,before+100);assert.deepEqual(waterServiceAgreement(s).siteIds,['city']);assert.equal(getView(s).waterSourceId,'city');roundTrip(s);
  city.owned=false;assert.equal(getView(s).pactIncome,0,'a lost source cannot silently move its contract to the surviving primary heart');
});
test('regional construction commits named owners once, shares attention/energy and only finished maintained assets change production',()=>{
  const s=ready(),site=at(s,'granary'),bank=s.campaign.factions.cities,food=regionalDevelopmentEffects(s,site).food,industry=dominionIndustry(s,site).total,a=site.biomass,b=bank.biomass;
  const p=start(s,'granary_canals',site.id);near(site.biomass,a-180);near(bank.biomass,b-120);assert.equal(regionalDevelopmentEffects(s,site).food,food);
  const frozen=structuredClone(s);getView(s);regionalDevelopmentView(s);assert.deepEqual(s,frozen);
  tick(s,10,0);assert.equal(p.progress,0);assert.match(p.reason,/energy/);tick(s,p.duration);assert.equal(p.status,'active');assert.ok(regionalDevelopmentEffects(s,site).food>food);assert.ok(regionalDevelopmentEffects(s,site).food>food);near(dominionIndustry(s,site).total,industry); // Freight remains the binding output constraint.
  const rail=start(s,'meridian_rail','meridian');tick(s,rail.duration);assert.ok(dominionIndustry(s,site).total>industry);
  tick(s,120);assert.ok(regionalDevelopmentView(s).reciprocalProjects.length>=1);roundTrip(s);
});
test('water alternatives repair actual dependencies while preserving the original industrial owner',()=>{
  const s=ready(),before=regionalDevelopmentEffects(s,'metropolis').water,owner=at(s,'saltfront').owner;
  const p=start(s,'civic_catchments','metropolis');tick(s,p.duration);tick(s,1);assert.ok(regionalDevelopmentEffects(s,'metropolis').water>before);assert.equal(at(s,'saltfront').owner,owner);assert.ok(regionalDevelopmentEffects(s,'granary').water> .86);roundTrip(s);
});
test('a funded multi-region route stops on consent loss, real damage or a severed geographic edge and resumes with restored support',()=>{
  const s=ready(),p=start(s,'meridian_rail','meridian');tick(s,p.duration);tick(s,120);assert.equal(regionalDevelopmentView(s).connections[0].status,'operating');
  s.campaign.factions.cities.treaty=false;tick(s,1);assert.equal(p.status,'suspended');assert.match(p.reason,/consent/);s.campaign.factions.cities.treaty=true;tick(s,1);assert.equal(p.status,'active');assert.equal(p.serviceSeconds,1);
  s.regionalDevelopment.regions.foundry.infrastructure=.1;tick(s,1);assert.match(p.reason,/damaged/);s.regionalDevelopment.regions.foundry.infrastructure=1;const neighbors=at(s,'foundry').neighbors;at(s,'foundry').neighbors=neighbors.filter(x=>x!=='granary');tick(s,1);assert.match(p.reason,/severed/);at(s,'foundry').neighbors=neighbors;tick(s,1);roundTrip(s);
});
test('war damage and finite extraction lower located productive capacity and funded reconstruction repairs it',()=>{
  const s=ready(),r=s.regionalDevelopment.regions.saltfront; s.forces.operations.push({id:'test-war',kind:'secure',targetId:'saltfront',status:'fighting'});tick(s,300);assert.ok(r.infrastructure<1);s.forces.operations=[];r.ecology=.6;
  const before=regionalDevelopmentEffects(s,'saltfront').industryMultiplier,p=start(s,'reconstruct','saltfront');tick(s,p.duration);assert.ok(regionalDevelopmentEffects(s,'saltfront').industryMultiplier>before);assert.ok(r.reconstructed>0);roundTrip(s);
});
test('a paid new settlement moves real residents, gains civic production, and depends on maintained food, water and habitat',()=>{
  const s=ready(),source=at(s,'saltfront'),target=at(s,'caldera'),population=source.population+target.population,p=start(s,'new_settlement',target.id,source.id);assert.equal(target.population,0);assert.equal(target.owner,null);tick(s,p.duration);
  assert.equal(p.movedPopulation,25000);assert.equal(target.owner,'combine');assert.equal(source.population+target.population,population);assert.equal(target.industry,2);assert.equal(s.regionalDevelopment.regions.caldera.housing,25000);assert.ok(regionalDevelopmentEffects(s,target).water>=1);roundTrip(s);
  const before=regionalDevelopmentEffects(s,target).habitableSpace;tick(s,1,1,0);assert.equal(p.status,'suspended');assert.ok(regionalDevelopmentEffects(s,target).habitableSpace<before);roundTrip(s);
});
test('shortage migration conserves people along civic neighbors and cannot use protected or invented residents',()=>{
  const s=ready(),from=at(s,'granary'),to=at(s,'metropolis');to.population=900000;s.campaign.city.population=to.population;s.regionalDevelopment.regions.granary.infrastructure=.3;
  // Leth also lacks water, so restore its material needs before it can accept arrivals.
  const p=start(s,'civic_catchments','metropolis');tick(s,p.duration);s.regionalDevelopment.regions.granary.infrastructure=.3;const total=s.sites.reduce((n,x)=>n+x.population,0);tick(s,60);const moved=s.regionalDevelopment.migrations.find(x=>x.fromId===from.id&&x.toId===to.id);assert.ok(moved?.count>0);assert.equal(s.sites.reduce((n,x)=>n+x.population,0),total);roundTrip(s);
});
test('cancellation refunds unworked capital once, while loss preserves people and records destroyed infrastructure',()=>{
  const s=ready(),p=start(s,'granary_canals','granary');tick(s,75);const local=at(s,'granary').biomass,bank=s.campaign.factions.cities.biomass;assert.equal(act(s,'regional-development-cancel',{id:p.id}).ok,true);near(at(s,'granary').biomass,local+90);near(s.campaign.factions.cities.biomass,bank+60);assert.equal(act(s,'regional-development-cancel',{id:p.id}).ok,false);
  const q=start(s,'granary_commons','granary'),pop=at(s,'granary').population;regionalDevelopmentLostSite(s,'granary');assert.equal(q.status,'destroyed');assert.equal(at(s,'granary').population,pop);roundTrip(s);
});
test('regional memory rejects forged housing, impossible paid shares and mismatched real corridors',()=>{
  const s=ready();start(s,'granary_canals','granary');roundTrip(s);
  for(const change of [x=>x.regionalDevelopment.regions.granary.housing++,x=>x.regionalDevelopment.projects[0].paid.player=0,x=>x.regionalDevelopment.projects[0].path=['granary','caldera'],x=>x.regionalDevelopment.projects[0].progress=999]){const raw=structuredClone(s);change(raw);assert.throws(()=>restoreGame(raw));}
});
test('regional material effects and working, building and interrupted routes are exposed in actual controls and map geometry',()=>{
  const s=ready();s.selectedSite='granary';const p=start(s,'granary_canals','granary');tick(s,p.duration);const view=getView(s),before=structuredClone(s),helpers={escape:String,num:x=>String(x),actionButton:(label,action,id,reason,attrs='')=>`<button data-action="${action}" data-id="${id}" ${attrs} ${reason?'disabled':''}>${label}</button>`};
  const html=regionalDevelopmentPanel(s,view,helpers);assert.match(html,/regional-development-start/);assert.match(html,/Food \/ water/);assert.match(html,/Your exact local reserve/);const map=renderMap({...s,regionalDevelopmentView:view.regionalDevelopment});assert.match(map,/lh-regional-service-route/);assert.match(map,/data-status="operating"/);assert.deepEqual(s,before);
});

function earlyWaterRoots(){
  const s=createGame();s.discoveries.push('rooting','language','symbiosis');s.flags={encounter:true,echo:true,pactOffered:true};s.actors.directorate.defeated=true;
  at(s,'hollow').biomass=2000;anatomy(s,'hollow',{cortex:1,collector:2});for(const id of ['quarry','city'])at(s,id).discovered=true;
  createWaterServiceAgreement(s,'hollow');assert.equal(s.campaign.factions.cities.treaty,false);
  assert.equal(act(s,'colonize',{siteId:'quarry'}).ok,true);run(s,46);assert.equal(at(s,'quarry').owned,true);
  return s;
}
test('paid Saint Orison rooting completes under scoped water-service consent without a wider Cities treaty',()=>{
  const s=earlyWaterRoots(),city=at(s,'city'),population=city.population,industry=city.industry,opening=at(s,'hollow').biomass,spent=s.stats.spent;
  assert.equal(territorialAccess(s,at(s,'coast')),null,'the water pact does not authorize another Cities territory');
  assert.equal(act(s,'colonize',{siteId:'city'}).ok,true);const p=s.projects.find(p=>p.kind==='colonize'&&p.target==='city');
  near(at(s,'hollow').biomass,opening-80);near(s.stats.spent,spent+80);assert.equal(p.cost,80);
  run(s,10);assert.ok(p.progress>0);roundTrip(s);run(s,36);
  assert.equal(city.owned,true);assert.equal(city.owner,'cities');assert.equal(city.population,population);assert.equal(city.industry,industry);assert.equal(s.projects.some(x=>x.id===p.id),false);
  assert.equal(s.campaign.factions.cities.treaty,false);assert.equal(territorialAccess(s,at(s,'coast')),null);roundTrip(s);
});
test('withdrawing scoped water-service consent pauses the already paid city root and preserves its refundable progress',()=>{
  const s=earlyWaterRoots();assert.equal(act(s,'colonize',{siteId:'city'}).ok,true);const p=s.projects.find(p=>p.kind==='colonize'&&p.target==='city');run(s,10);assert.ok(p.progress>0);
  const agreement=waterServiceAgreement(s),progress=p.progress,cost=p.cost;assert.equal(act(s,'agreement-terminate',{id:agreement.id}).ok,true);run(s,60);
  assert.equal(at(s,'city').owned,false);near(p.progress,progress);assert.equal(p.cost,cost);assert.match(p.blockedReason,/access treaty/);assert.equal(territorialAccess(s,at(s,'city')),null);roundTrip(s);
  const before=at(s,'hollow').biomass;assert.equal(act(s,'cancel',{id:p.id}).ok,true);near(at(s,'hollow').biomass-before,cost*(1-progress/p.duration));roundTrip(s);
});
