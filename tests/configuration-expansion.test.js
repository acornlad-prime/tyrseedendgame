import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, restoreGame } from '../src/engine.js';
import { createAccessAgreement, governanceAction, governanceTick } from '../src/governance.js';
import { createConfigurations, configurationsTick, configurationsView, restoreConfigurations } from '../src/configurations.js';
const at=(s,id)=>s.sites.find(x=>x.id===id);
const api={home:s=>at(s,'hollow'),attention:()=>100,usedAttention:()=>0};
function network(){
 const s=createGame();s.elapsed=500;s.campaign.act=4;at(s,'hollow').biomass=5000;s.campaign.factions.cities.biomass=5000;s.campaign.factions.cities.relation=80;createAccessAgreement(s,'cities');
 for(const id of ['coast','metropolis'])Object.assign(at(s,id),{owned:true,discovered:true,health:1});
 for(const id of ['coast','metropolis'])assert.equal(governanceAction(s,'joint-project',{id:'joint-grid',siteId:id,partnerId:'cities'},api).ok,true);
 const f={siteRates:{coast:{service:1,governanceFactor:1},metropolis:{service:1,governanceFactor:1}}};
 governanceTick(s,f,180,api);return {s,f};
}
test('Partnership accepts a sustained reciprocal terrestrial network with both paid shares',()=>{
 const {s,f}=network();assert.equal(configurationsView(s,api,f).partnership.qualified,false);
 configurationsTick(s,f,119);assert.equal(configurationsView(s,api,f).partnership.qualified,false);
 configurationsTick(s,f,1);const v=configurationsView(s,api,f).partnership;assert.equal(v.qualified,true);assert.equal(v.evidence.route,'reciprocal-services');assert.equal(v.network.capital,640);assert.equal(v.network.sites.length,2);
 f.siteRates.coast.service=0;assert.equal(configurationsView(s,api,f).partnership.qualified,false);configurationsTick(s,f,1);assert.equal(s.configurations.serviceProofs['agreement:agreement-2'],undefined);
});
test('rights, real population, partner funding and continuing service constrain network qualification',()=>{
 const {s,f}=network();configurationsTick(s,f,120);const original=structuredClone(s);
 at(s,'coast').administration='rule';assert.equal(configurationsView(s,api,f).partnership.qualified,false);
 const tiny=structuredClone(original);at(tiny,'coast').population=1;at(tiny,'metropolis').population=1;assert.equal(configurationsView(tiny,api,f).partnership.qualified,false);
 const unpaid=structuredClone(original);unpaid.governance.agreements.find(a=>a.kind==='joint-project').contributions[1].amount=0;assert.equal(configurationsView(unpaid,api,f).partnership.qualified,false);
});
test('peaceful launch plus an independent home no longer grants Host',()=>{
 const s=createGame();s.elapsed=1000;s.late.ark.launched=true;const t=at(s,'cinderbelt');Object.assign(t,{owned:true,discovered:true,biomass:500,health:1});Object.assign(t.organs,{heart:1,cortex:1,nursery:1});s.late.commissioning.records.cinderbelt={progress:240,produced:120,qualifiedAt:500};
 const f={siteRates:{cinderbelt:{openingBiomass:500,maintenanceDeficit:0,fuelFactor:1,service:1,gather:1}}};
 assert.equal(configurationsView(s,api,f).host.qualified,false);
 s.mobility.stripped.quarry={consumed:600,yielded:480,lostStock:0};
 s.fleet={history:[{id:'fleet-event-1',kind:'unloaded',vesselId:'vessel-1',actorId:'player',siteId:'cinderbelt',targetId:'cinderbelt',amount:350,time:900,detail:{sourceLots:[{siteId:'quarry',amount:350,loadedAt:800,harvestSourceId:'quarry',harvestedAmount:350,hostCreditAmount:350}]}}]};
 configurationsTick(s,f,.25);assert.equal(configurationsView(s,api,f).host.qualified,true);assert.equal(s.configurations.hostDeliveries[0].amount,350);
 configurationsTick(s,f,.25);assert.equal(s.configurations.hostDeliveries[0].amount,350,'same event is never credited twice');
 s.fleet.history.push({id:'fleet-event-2',kind:'unloaded',vesselId:'vessel-1',actorId:'player',siteId:'cinderbelt',targetId:'cinderbelt',amount:500,time:950,detail:{sourceLots:[{siteId:'quarry',amount:500,harvestSourceId:'quarry',harvestedAmount:500,hostCreditAmount:500}]}});configurationsTick(s,f,.25);assert.equal(s.configurations.hostDeliveries[0].amount,480,'finite harvest caps lifetime credit');
 f.siteRates.cinderbelt.importRate=1;assert.equal(configurationsView(s,api,f).host.qualified,false,'a supplied dependency is not an independent continuation');
 assert.deepEqual(restoreConfigurations(structuredClone(s.configurations),s),s.configurations);
});
test('configuration evidence migrates old records without granting new proofs and rejects malformed mass',()=>{
 const s=createGame();assert.deepEqual(restoreConfigurations({version:1},s),createConfigurations());assert.deepEqual(restoreGame(structuredClone(s)),s);
 const raw=createConfigurations();raw.hostDeliveries.push({sourceId:'quarry',targetId:'cinderbelt',vesselId:'vessel-1',amount:Infinity,time:0});assert.throws(()=>restoreConfigurations(raw,s));
 raw.hostDeliveries[0].amount=300;assert.throws(()=>restoreConfigurations(raw,s),'cannot claim more than actual depleted yield');
});
test('public commands cannot impersonate an autonomous fleet owner',async()=>{
 const {act}=await import('../src/engine.js');const s=createGame(),before=structuredClone(s);
 const result=act(s,'fleet-build',{actorId:'mother',role:'ark',siteId:'cradle'});assert.equal(result.ok,false);assert.match(result.message,/own fleet (orders|commands)/);assert.deepEqual(s,before);
});
test('paid multi-region service corridors count as reciprocal Partnership without an obligatory offworld settlement',()=>{
 const s=createGame();const f={siteRates:{metropolis:{service:1}}};
 const corridor={id:'regional-1',qualified:true,siteId:'metropolis',path:['metropolis','granary'],partnerId:'cities',kind:'civic_catchments',paid:{player:320,institution:160},serviceSeconds:120};
 const hooks={regionalDevelopmentView:()=>({reciprocalProjects:[corridor]})};assert.equal(configurationsView(s,hooks,f).partnership.qualified,true);
 corridor.qualified=false;assert.equal(configurationsView(s,hooks,f).partnership.qualified,false);
 corridor.qualified=true;f.siteRates.metropolis.service=0;assert.equal(configurationsView(s,hooks,f).partnership.qualified,false);
});

test('ordinary cargo loaded before depletion cannot earn retrospective harvested migration credit',()=>{
 const s=createGame();s.elapsed=1000;s.mobility.stripped.quarry={consumed:600,yielded:480,lostStock:0};
 s.fleet={history:[{id:'fleet-event-1',kind:'unloaded',vesselId:'vessel-1',actorId:'player',siteId:'cinderbelt',amount:350,time:900,detail:{sourceLots:[{siteId:'quarry',amount:350,loadedAt:100}]}}]};
 configurationsTick(s,{},1);assert.equal(s.configurations.hostDeliveries.length,0);
});
