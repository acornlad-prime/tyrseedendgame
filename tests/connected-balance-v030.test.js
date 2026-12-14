import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/engine.js';
import {createAccessAgreement} from '../src/governance.js';
import {regionalCampaignScale,regionalDestructionQuote,regionalDestructionSupport} from '../src/region-scale.js';
import {baseRegionalDevelopmentEffects,regionalDevelopmentQuote,regionalDevelopmentAction,regionalDevelopmentTick,regionalDevelopmentProjectTerms,regionalDevelopmentView,regionalDevelopmentWork,regionalServiceDemand,restoreRegionalDevelopment} from '../src/regional-development.js';
import {HUNGER_SERVICES,hungerServicesAction,hungerServicesTick,hungerServicesEffects,hungerServicesView,hungerWaterCapacity,restoreHungerServices} from '../src/hunger-services.js';
import {hungerServicesPanel} from '../src/hunger-services-ui.js';
import {campaignCityServiceQuote,campaignCityServiceTerms,chooseCampaignEvent,completeCampaignProject,obligationAt} from '../src/campaign.js';
import {livingPlanetAction,livingPlanetTick,restoreLivingPlanet} from '../src/living-planet.js';
import {restoreCampaign} from '../src/campaign-save.js';
const at=(s,id)=>s.sites.find(t=>t.id===id),close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
function ready(profile='earth-2040-v030'){
  const s=createGame('hollow',{earthCensusProfile:profile,initializeMicrobial:false});s.campaign.act=4;s.discoveries.push('canopy','symbiosis','continental');
  for(const t of s.sites){if(t.act===5)continue;t.discovered=true;t.owned=true;t.biomass=50000;t.health=1;}
  for(const [id,f]of Object.entries(s.campaign.factions)){f.relation=60;f.biomass=50000;createAccessAgreement(s,id,{civicPowersRequestAccess:()=>({broad:true,siteIds:s.sites.filter(t=>t.owner===id).map(t=>t.id)})});}
  return s;
}
function regionalTick(s,dt){s.elapsed+=dt;regionalDevelopmentTick(s,{regionalDevelopmentRates:Object.fromEntries(s.regionalDevelopment.projects.map(p=>[p.id,{rate:1}])),siteRates:Object.fromEntries(s.sites.map(t=>[t.id,{service:1,gather:0}]))},dt);}
const api={frontierSpaceReason:()=>''};
function waterTick(s,dt){s.elapsed+=dt;const jobs=s.hungerServices.jobs,upkeep=jobs.filter(j=>j.status!=='building').reduce((n,j)=>n+HUNGER_SERVICES.find(d=>d.id===j.kind).upkeep,0);at(s,'granary').biomass-=upkeep*dt;hungerServicesTick(s,{hungerServicesRates:Object.fromEntries(jobs.map(j=>[j.id,{rate:1}])),siteRates:{granary:{maintenanceFactor:1,service:1,hungerServicesUpkeep:upkeep}}},dt);}
test('station, district, Delhi, Uttar Pradesh and continental contracts have explicit rising scale and finite quotes',()=>{
  const s=ready(),cases=[{id:'city',k:1},{id:'district-reference',population:100000,areaKm2:100,k:1},{id:'metropolis',k:6},{id:'granary',k:17},{id:'continental-reference',population:1400000000,areaKm2:1000000,k:38}];
  for(const c of cases){let t=at(s,c.id);if(!t){t={...c,act:3,industry:20};s.sites.push(t);}
    const scale=regionalCampaignScale(s,t),quote=regionalDevelopmentQuote(s,'reconstruct',{site:t,path:[t.id]}),destruction=regionalDestructionQuote(s,t,{cost:80,duration:180});
    assert.equal(scale.multiplier,c.k,c.id);assert.equal(quote.playerCost,180*c.k,c.id);assert.equal(quote.partnerCost,80*c.k,c.id);assert.equal(quote.upkeep,.015*c.k,c.id);assert.equal(destruction.cost,80*c.k,c.id);assert.ok(Number.isFinite(regionalDestructionSupport(s,t).requiredCapital));
  }
});
test('a new regional canal debits both owners, retains allocated work, scales live obligations and refunds only unfinished capital',()=>{
  const s=ready(),t=at(s,'granary'),bank=s.campaign.factions[t.owner],a=t.biomass,b=bank.biomass;
  assert.equal(regionalDevelopmentAction(s,'regional-development-start',{id:'granary_canals',siteId:t.id}).ok,true);
  const p=s.regionalDevelopment.projects.at(-1),terms=regionalDevelopmentProjectTerms(p);assert.equal(p.regionalTier,17);assert.equal(p.duration,300);close(t.biomass,a-3060);close(bank.biomass,b-2040);close(regionalDevelopmentWork(s)[0].energy,2*Math.sqrt(17));
  regionalTick(s,150);const body=t.biomass,civic=bank.biomass;assert.equal(regionalDevelopmentAction(s,'regional-development-cancel',{id:p.id}).ok,true);close(t.biomass,body+1530);close(bank.biomass,civic+1020);assert.deepEqual(restoreRegionalDevelopment(s.regionalDevelopment,s),s.regionalDevelopment);
  assert.equal(terms.upkeep,.42500000000000004);
});
test('regional corridor prices cover the largest named reach, while bounded new settlements retain their 25,000-place terms',()=>{
  const s=ready();s.selectedSite='metropolis';const catchment=regionalDevelopmentView(s).options.find(o=>o.id==='civic_catchments');assert.equal(catchment.regionalTier,17);assert.equal(catchment.playerCost,5440);assert.equal(catchment.partnerCost,2720);assert.match(catchment.scaleDescription,/existing infrastructure/);
  const settlement=regionalDevelopmentQuote(s,'new_settlement',{site:at(s,'granary'),path:['granary']});assert.equal(settlement.playerCost,300);assert.equal(settlement.housing,25000);assert.equal(settlement.regionalTier,undefined);
});
test('old regional paid work keeps its historical terms and strict restore rejects forged regional funding',()=>{
  const s=ready(),newProfile=s.earthCensusProfile;s.earthCensusProfile='earth-v029';assert.equal(regionalDevelopmentAction(s,'regional-development-start',{id:'granary_canals',siteId:'granary'}).ok,true);s.earthCensusProfile=newProfile;
  const p=s.regionalDevelopment.projects[0];assert.equal(p.paid.player,180);assert.equal(p.duration,150);assert.equal(p.regionalTier,undefined);regionalTick(s,150);close(regionalServiceDemand(s,'granary'),1);assert.deepEqual(restoreRegionalDevelopment(s.regionalDevelopment,s),s.regionalDevelopment);
  for(const edit of [p=>p.regionalTier=17,p=>p.regionalTier=0,p=>p.regionalTier=449,p=>p.paid.player++]){const raw=structuredClone(s.regionalDevelopment);edit(raw.projects[0]);assert.throws(()=>restoreRegionalDevelopment(raw,s));}
});
test('5m³/s treatment supports a finite 6,000 resident-equivalents per ecological cycle, never a flat national bonus',()=>{
  const s=ready(),t=at(s,'granary');assert.equal(hungerServicesAction(s,'life-hunger-service-build',{kind:'water',siteId:t.id},api).ok,true);waterTick(s,80);waterTick(s,60);
  assert.equal(s.hungerServices.jobs[0].processed,300);assert.equal(hungerWaterCapacity(s,t).residentEquivalentCapacity,6000);close(hungerServicesEffects(s,t).water,6000/265000000);assert.deepEqual(restoreHungerServices(s.hungerServices,s),s.hungerServices);
  const view=hungerServicesView(s,api),job=view.jobs[0];close(job.waterCoverage,6000/265000000);assert.match(hungerServicesPanel(s,{hungerServices:view}),/6,000 resident-equivalents/);assert.match(hungerServicesPanel(s,{hungerServices:view}),/0\.002264%/);
  t.population*=2;close(hungerServicesEffects(s,t).water,6000/530000000);s.hungerServices.jobs[0].status='suspended';assert.equal(hungerServicesEffects(s,t).water,0);
  s.hungerServices.jobs[0].status='active';s.earthCensusProfile='earth-v029';assert.equal(hungerServicesEffects(s,t).water,.15);
});
test('finite treatment preserves station and district usefulness without claiming the same population share everywhere',()=>{
  const s=ready();for(const [population,expected]of [[180,.15],[100000,.06],[28000000,6000/28000000],[265000000,6000/265000000],[1400000000,6000/1400000000]])close(hungerWaterCapacity(s,{population}).coverage,expected);
});
test('Delhi civic coordination and shelter quotes scale new commitments but preserve historical costs',()=>{
  const s=ready(),q=campaignCityServiceQuote(s,'shelter');assert.equal(q.cost,2400);assert.equal(q.duration,270);assert.equal(q.regionalServiceTier,6);close(q.energy,3*Math.sqrt(6));close(q.serviceEnergy,4*Math.sqrt(6));
  assert.equal(campaignCityServiceQuote(s,'aid').cost,600);assert.equal(campaignCityServiceQuote(s,'evacuate').cost,1080);assert.equal(campaignCityServiceQuote(s,'claim').cost,900);assert.deepEqual(campaignCityServiceTerms('sheltered'),{cost:400,duration:180,energy:3,serviceEnergy:4});
  s.earthCensusProfile='earth-v029';assert.equal(campaignCityServiceQuote(s,'shelter').cost,400);
});
test('new city jobs carry frozen service terms through completion and strict campaign reconstruction',()=>{
  const s=ready();s.event={id:'city_crisis'};let funded=null;const api={home:s=>at(s,'hollow'),cityPreparationReason:()=>'',projectReason:()=>'',note:()=>{},start:(state,kind,target,name,cost,duration,site,attention,energy)=>{funded={kind,target,name,cost,duration,siteId:site.id,attention,energy};state.projects.push(funded);return{ok:true};}};
  assert.equal(chooseCampaignEvent(s,'shelter',api).ok,true);assert.equal(funded.regionalServiceTier,6);assert.equal(funded.cost,2400);completeCampaignProject(s,funded,api);assert.equal(s.campaign.city.regionalServiceTier,6);close(obligationAt(s,at(s,'metropolis'))-1,4*Math.sqrt(6));
  const fail=()=>{throw Error('bad campaign');},validators={fail,numeric:(n,lo=0,hi=1e12)=>{if(!Number.isFinite(n)||n<lo||n>hi)fail();return n;},boolean:x=>{if(typeof x!=='boolean')fail();return x;},string:(x,max=100000)=>{if(typeof x!=='string'||x.length>max)fail();return x;}};
  assert.equal(restoreCampaign(s.campaign,s,validators).city.regionalServiceTier,6);const raw=structuredClone(s.campaign);raw.city.regionalServiceTier=449;assert.throws(()=>restoreCampaign(raw,s,validators));
});

test('new regional contracts charge their frozen upkeep and suspend when the actual civic bank cannot pay',()=>{
  const s=ready(),t=at(s,'granary'),bank=s.campaign.factions[t.owner];
  assert.equal(regionalDevelopmentAction(s,'regional-development-start',{id:'granary_canals',siteId:t.id}).ok,true);const p=s.regionalDevelopment.projects[0];regionalTick(s,p.duration);const before=bank.biomass;regionalTick(s,10);
  close(bank.biomass,before-.025*17*10);close(p.upkeepPaid,.025*17*10);close(regionalServiceDemand(s,t),Math.sqrt(17));assert.equal(p.status,'active');
  bank.biomass=0;regionalTick(s,1);assert.equal(p.status,'suspended');assert.ok(p.arrears>0);assert.deepEqual(restoreRegionalDevelopment(s.regionalDevelopment,s),s.regionalDevelopment);
});
test('native standing plans use the scaled quote, debit actual regional project shares and retain their frozen authorized ceiling',()=>{
  const s=ready(),t=at(s,'metropolis');s.selectedSite=t.id;s.regionalDevelopment.regions[t.id].infrastructure=.4;
  const native={regionalDevelopmentView:s=>regionalDevelopmentView(s),command:(s,a,p)=>regionalDevelopmentAction(s,a,p)};
  assert.equal(livingPlanetAction(s,'life-planet-plan',{siteId:t.id,projectId:'reconstruct',maxStarts:1},native).ok,true);const plan=s.livingPlanet.settlements[t.id].standingPlan;assert.equal(plan.regionalTier,6);assert.equal(plan.playerBudget,1080);assert.equal(plan.civicBudget,480);
  s.elapsed+=60;livingPlanetTick(s,{},60,native);const p=s.regionalDevelopment.projects[0];assert.equal(p.regionalTier,6);assert.equal(p.paid.player,1080);assert.equal(p.paid.institution,480);assert.deepEqual(plan.receiptIds,[p.id]);assert.equal(plan.enabled,false);assert.deepEqual(restoreLivingPlanet(s.livingPlanet,s),s.livingPlanet);
});
test('fresh Delhi water support disappears when a paid shelter loses its ongoing service',()=>{
  const s=ready(),t=at(s,'metropolis'),before=baseRegionalDevelopmentEffects(s,t).water;s.campaign.city.status='sheltered';s.campaign.city.regionalServiceTier=6;s.campaign.city.serviceSeconds=20;
  close(baseRegionalDevelopmentEffects(s,t).water,before+.2);s.campaign.city.arrears=1;close(baseRegionalDevelopmentEffects(s,t).water,before);s.campaign.city.arrears=0;t.health=.5;close(baseRegionalDevelopmentEffects(s,t).water,before);
  s.earthCensusProfile='earth-v029';close(baseRegionalDevelopmentEffects(s,t).water,before+.2);
});

test('shared upstream food, water and freight capacity reaches each fresh consumer once',()=>{
  for(const [kind,siteId,key,delta]of [['granary_canals','granary','food',.3],['saltfront_refit','saltfront','water',.42],['meridian_rail','meridian','transport',.38]]){
    const s=ready(),before=baseRegionalDevelopmentEffects(s,'metropolis')[key];assert.equal(regionalDevelopmentAction(s,'regional-development-start',{id:kind,siteId}).ok,true);regionalTick(s,s.regionalDevelopment.projects[0].duration);close(baseRegionalDevelopmentEffects(s,'metropolis')[key]-before,delta);
  }
});
