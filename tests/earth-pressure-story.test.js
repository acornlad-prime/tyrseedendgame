import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/engine.js';
import { createLivingPlanet, livingPlanetAction, livingPlanetTick } from '../src/living-planet.js';
import { hungerServicesAction, hungerServicesTick } from '../src/hunger-services.js';
import { EARTH_PRESSURE_STORY_SCENES as SCENES, EARTH_PRESSURE_CAMPAIGNS as CAMPAIGNS, EARTH_PRESSURE_DOCUMENTARY_EXCERPTS as PAPERS } from '../src/earth-pressure-story-content.js';
import { createEarthPressureStory, earthPressureStoryTick, earthPressureStoryAction, earthPressureStoryChoiceQuote, earthPressureStoryView, earthPressureStoryEvidence, earthPressureStoryReceipt, earthPressureStoryHarvestFactor, earthPressureStoryGuard, restoreEarthPressureStory } from '../src/earth-pressure-story.js';
import { prepareScopedCivicAccess } from './helpers/prepared-scoped-access.js';
const at=(s,id)=>s.sites.find(t=>t.id===id);
function fixture(){
 const s=createGame();s.event=null;s.paused=false;s.campaign.act=4;s.flags.encounter=true;s.discoveries.push('language');s.microbialOrigin.stage='emerged';
 for(const id of ['city','coast','granary'])Object.assign(at(s,id),{owned:true,discovered:true,health:1,ruined:false,biomass:10000,reserve:0,population:180,industry:1,administration:'negotiated'});
 s.campaign.factions.cities.relation=70;s.campaign.factions.cities.biomass=10000;prepareScopedCivicAccess(s,'cities',['city','coast','granary']);s.livingPlanet=createLivingPlanet(s);s.earthPressureStory=createEarthPressureStory(s);return s;
}
const api={earthPressureStoryGuards:true,earthPressureStoryHarvestGuards:true,livingEarthStoryGuards:true,livingEarthStoryHarvestGuards:true,nativeTargetVisible:()=>true,authorityReason:()=>'',frontierSpaceReason:()=>'',baseRegionalDevelopmentEffects:(s,t)=>({food:0,water:1,habitableSpace:Math.max(1,t.population),shortage:1}),command:(s,a,p)=>livingPlanetAction(s,a,p,api)??hungerServicesAction(s,a,p,api)};
function tick(s,dt=60,forecast={},a=api){s.elapsed+=dt;livingPlanetTick(s,forecast,dt,a);earthPressureStoryTick(s,forecast,dt,a);}
function open(s,id,a=api){const r=earthPressureStoryAction(s,'earth-pressure-story-open',{id},a);assert.equal(r.ok,true,r.message);}
function choose(s,id,option,a=api){const r=earthPressureStoryAction(s,'earth-pressure-story-choice',{id,option},a);assert.equal(r.ok,true,r.message);}
function roundtrip(s){assert.deepEqual(restoreEarthPressureStory(structuredClone(s.earthPressureStory),s),s.earthPressureStory);}

test('three staged campaigns contain 36 substantial distinct scenes and exact combat gates',()=>{
 assert.equal(CAMPAIGNS.length,3);assert.equal(SCENES.length,36);assert.equal(new Set(SCENES.map(s=>s.id)).size,36);
 for(const c of CAMPAIGNS){const scenes=SCENES.filter(s=>s.campaignId===c.id);assert.deepEqual(scenes.map(s=>s.order),Array.from({length:12},(_,i)=>i+1));assert.ok(scenes.every(s=>s.body.length>400&&s.choices.length>=3));}
 assert.deepEqual(SCENES.find(s=>s.id==='pressure-coast-05').kinds,['resistance']);assert.deepEqual(SCENES.find(s=>s.id==='pressure-coast-06').kinds,['force-loss']);
});
test('migration is empty and completed endings are frozen even for withdraw and defer',()=>{
 const s=fixture();s.elapsed=90;const m=createEarthPressureStory(s);assert.deepEqual(restoreEarthPressureStory(undefined,s,true),m);assert.equal(m.records.length,0);assert.equal(m.commitments.length,0);
 s.ending={title:'Finished'};const before=structuredClone(s);earthPressureStoryTick(s,{},100,api);assert.equal(earthPressureStoryAction(s,'earth-pressure-story-defer',{},api).ok,false);assert.equal(earthPressureStoryAction(s,'earth-pressure-story-withdraw',{id:'x'},api).ok,false);assert.deepEqual(s,before);
});
test('native cycles invite only first stages; quotes and snapshot-safe view are read-only',()=>{
 const s=fixture();tick(s);assert.deepEqual(s.earthPressureStory.arrivals.map(a=>a.sceneId).sort(),['pressure-antarctic-01','pressure-coast-01','pressure-granary-01']);
 const before=structuredClone(s);earthPressureStoryView(s,api);const d=SCENES[0];for(const c of d.choices)earthPressureStoryChoiceQuote(s,d,c,api);assert.deepEqual(s,before);roundtrip(s);
});
test('real care setup pays once, waits for supplied paid operation and reloads exactly',()=>{
 const s=fixture();tick(s);open(s,'pressure-antarctic-01');const start=at(s,'city').biomass,spent=s.stats.spent;choose(s,'care','care');assert.equal(at(s,'city').biomass,start-30);assert.equal(s.stats.spent,spent+30);assert.equal(s.earthPressureStory.records[0].observations.at(-1).status,'waiting');
 assert.equal(earthPressureStoryAction(s,'earth-pressure-story-choice',{id:'care',option:'care'},api).ok,false);roundtrip(s);
 const f={siteRates:{city:{livingPlanetUpkeep:.02,service:1,maintenanceFactor:1}}};at(s,'city').biomass-=2.4;s.stats.spent+=2.4;tick(s,120,f);assert.equal(s.earthPressureStory.commitments[0].status,'fulfilled');assert.equal(s.earthPressureStory.commitments[0].paid,2.4);assert.equal(s.earthPressureStory.records[0].observations.at(-1).status,'fulfilled');assert.ok(s.earthPressureStory.arrivals.some(a=>a.sceneId==='pressure-antarctic-02'));roundtrip(s);
});
test('time without paid care fails rather than certifying a support promise',()=>{
 const s=fixture();tick(s);open(s,'pressure-antarctic-01');choose(s,'care','care');const before=at(s,'city').biomass;tick(s,120);assert.equal(s.earthPressureStory.commitments[0].status,'failed');assert.equal(at(s,'city').biomass,before);assert.match(s.earthPressureStory.records[0].observations.at(-1).summary,/short/);roundtrip(s);
});
test('native denial keeps the open decision and all balances untouched',()=>{
 const s=fixture();tick(s);open(s,'pressure-antarctic-01');const before=structuredClone(s);const a={...api,command:()=>({ok:false,message:'Authority changed.'})};const r=earthPressureStoryAction(s,'earth-pressure-story-choice',{id:'care',option:'care'},a);assert.equal(r.ok,false);assert.deepEqual(s,before);
});
test('a paid service binds its native job and cannot finish from time alone',()=>{
 const s=fixture();tick(s);open(s,'pressure-antarctic-01');const q=earthPressureStoryChoiceQuote(s,SCENES[0],SCENES[0].choices[0],api)[0];assert.equal(q.cost,110);choose(s,'water',q.id);const j=s.hungerServices.jobs.at(-1);assert.equal(s.earthPressureStory.records[0].receipt.id,j.id);roundtrip(s);
 tick(s,80);assert.equal(s.earthPressureStory.records[0].observations.at(-1).status,'waiting');const f={hungerServicesRates:{[j.id]:{rate:1}},siteRates:{city:{service:1,maintenanceFactor:1,hungerServicesUpkeep:.025}}};s.elapsed+=80;hungerServicesTick(s,f,80,api);s.elapsed+=30;at(s,'city').biomass-=.75;s.stats.spent+=.75;hungerServicesTick(s,f,30,api);earthPressureStoryTick(s,f,30,api);assert.equal(s.earthPressureStory.records[0].observations.at(-1).status,'fulfilled');roundtrip(s);
 const forged=structuredClone(s.earthPressureStory);forged.records[0].receipt.paid=1;assert.throws(()=>restoreEarthPressureStory(forged,s));
});
test('bounded harvest stop changes actual guards, expires, and does not grant food or trust',()=>{
 const s=fixture();tick(s);open(s,'pressure-coast-01');const before=at(s,'coast').biomass;choose(s,'stop','stop');assert.equal(at(s,'coast').biomass,before);assert.equal(earthPressureStoryHarvestFactor(s,'coast',api),0);assert.equal(earthPressureStoryHarvestFactor(s,'city',api),1);assert.match(earthPressureStoryGuard(s,'feed',{siteId:'coast'},api),/stop/);assert.equal(earthPressureStoryGuard(s,'life-planet-care',{siteId:'coast',enabled:true},api),'');roundtrip(s);
 tick(s,120);assert.equal(s.earthPressureStory.commitments[0].status,'fulfilled');assert.equal(earthPressureStoryHarvestFactor(s,'coast',api),1);roundtrip(s);
});
test('food decision moves finite civic funds and awaits actual provision issue',()=>{
 const s=fixture();tick(s);open(s,'pressure-granary-01');const bank=s.campaign.factions.cities.biomass,body=at(s,'granary').biomass;choose(s,'food','60');assert.equal(s.campaign.factions.cities.biomass,bank-60);assert.equal(at(s,'granary').biomass,body);assert.equal(s.livingPlanet.settlements.granary.provisionStock,60);assert.equal(s.earthPressureStory.records[0].observations.at(-1).status,'waiting');roundtrip(s);
 tick(s);assert.equal(s.livingPlanet.settlements.granary.provisionSpent,60);assert.equal(s.earthPressureStory.records[0].observations.at(-1).status,'fulfilled');roundtrip(s);
});
test('next stages need new evidence and retain the exact earlier choice memory',()=>{
 const s=fixture();tick(s);open(s,'pressure-antarctic-01');choose(s,'record','record');s.elapsed+=45;earthPressureStoryTick(s,{},45,api);assert.equal(s.earthPressureStory.arrivals.some(a=>a.sceneId==='pressure-antarctic-02'),false);tick(s,60);open(s,'pressure-antarctic-02');const v=earthPressureStoryView(s,api);assert.match(v.pending.memory,/Decline new work/);choose(s,'record','record');roundtrip(s);
 const forged=structuredClone(s.earthPressureStory);forged.records[0].proofRefs[0].id='invented-prerequisite';assert.throws(()=>restoreEarthPressureStory(forged,s));
});
test('unreceived sites expose immutable choices but no updated live status or cost',()=>{
 const s=fixture();tick(s);open(s,'pressure-antarctic-01');choose(s,'care','care');const old=s.earthPressureStory.records[0].observations.length,a={...api,nativeTargetVisible:()=>false};tick(s,120,{},a);const v=earthPressureStoryView(s,a);assert.equal(v.pending,null);assert.equal(v.arrivals.length,0);assert.equal(v.records[0].status,'unreceived');assert.equal(v.records[0].observations.length,old);assert.equal(v.commitments[0].status,'unreceived');assert.equal(v.commitments[0].paid,null);assert.match(v.commitments[0].withdrawReason,/current information/);assert.equal(earthPressureStoryAction(s,'earth-pressure-story-withdraw',{id:s.earthPressureStory.commitments[0].id},a).ok,false);
});

import { humanAgendasAction, humanAgendasTick, humanAgendaAccess } from '../src/human-agendas.js';
test('an already earned native cooperation can be chosen and reloads with useful site-only access',()=>{
 const s=fixture();
 // Prepared existing maintained civic installation isolates the narrative
 // adapter. This is not an earned construction/full-campaign fixture.
 s.institutions.projects.push({id:'institution-1',kind:'civic_utilities',actorId:'cities',siteId:'city',joint:true,status:'active',paid:{institution:72,player:48},uptime:10,upkeepPaid:1,arrears:0,startedAt:0});s.institutions.serial=1;
 const a={...api,command:(s,action,p)=>humanAgendasAction(s,action,p,a)??api.command(s,action,p)};
 // humanAgendasAction claims only its own prefix; dispatch it explicitly.
 a.command=(s,action,p)=>action.startsWith('life-human-')?humanAgendasAction(s,action,p,a):api.command(s,action,p);
 tick(s);open(s,'pressure-antarctic-01',a);choose(s,'care','care',a);
 const opened=humanAgendasAction(s,'life-human-contract-open',{actorId:'cities',siteId:'city',sourceId:'city',institutionId:'institution-1'},a);assert.equal(opened.ok,true,opened.message);const contract=s.humanAgendas.contracts.find(c=>c.id===opened.contractId);
 const f={siteRates:{city:{livingPlanetUpkeep:.02,service:1,maintenanceFactor:1}}};
 const inspect=()=>{s.institutions.projects[0].uptime+=120;s.institutions.projects[0].upkeepPaid+=3;humanAgendasTick(s,{},120,a);};
 tick(s,120,f,a);inspect();open(s,'pressure-antarctic-02',a);choose(s,'record','record',a);tick(s,120,f,a);inspect();assert.equal(contract.verifiedSeconds,contract.requiredSeconds);assert.equal(humanAgendaAccess(s,'cities','city'),null);
 open(s,'pressure-antarctic-03',a);const options=earthPressureStoryView(s,a).pending.choices.find(c=>c.id==='cooperate').options;const q=options.find(o=>!o.reason);assert.ok(q,JSON.stringify(options));choose(s,'cooperate',q.id,a);assert.ok(humanAgendaAccess(s,'cities','city'));assert.equal(humanAgendaAccess(s,'cities','coast'),null);roundtrip(s);
 const forged=structuredClone(s.earthPressureStory);forged.records.at(-1).receipt.id='invented-contract';assert.throws(()=>restoreEarthPressureStory(forged,s));
});

// Narrow status-adapter fixtures: no full combat or departure is claimed.
test('native lost-defense and ended-journey statuses are terminal failures, not endless promises',()=>{
 const s=fixture();s.forces.operations.push({id:'o1',status:'lost',targetId:'coast',losses:27});s.campaignResidents.journeys.push({id:'journey-1',status:'ended',sourceId:'coast',targetId:'uplands',moved:7});
 const defense=earthPressureStoryReceipt(s,{family:'defense',id:'o1',siteId:'coast'},api),route=earthPressureStoryReceipt(s,{family:'resident',id:'journey-1',siteId:'coast'},api);assert.equal(defense.status,'failed');assert.match(defense.summary,/27.0 kg/);assert.equal(route.status,'failed');assert.match(route.summary,/7 actual arrivals/);assert.equal(s.lifeAccount.receipts.length,0);
});

import { earthObserversRecordCorrespondence } from '../src/earth-observers.js';
test('every unlocated-speaker fallback retains distinct scene substance without invented attributed speech',()=>{
 assert.deepEqual(Object.keys(PAPERS).sort(),SCENES.map(d=>d.id).sort());assert.equal(new Set(Object.values(PAPERS)).size,36);
 for(const d of SCENES){const text=PAPERS[d.id];assert.ok(text.length>350&&text.length<1000,d.id);assert.equal(text.split('\n\n').length,2,d.id);assert.doesNotMatch(text,/\bRao\b|\bRuth\b|\bInés\b|no verified current reply|native accounts|missing person's voice|says|she writes/i,d.id);}
 for(const id of ['pressure-antarctic-01','pressure-coast-01','pressure-granary-01']){const s=fixture();tick(s);open(s,id);const before=structuredClone(s),v=earthPressureStoryView(s,api);assert.equal(v.pending.body,PAPERS[id]);assert.equal(v.pending.correspondence,'Regional papers; no current named reply.');assert.deepEqual(s,before);choose(s,'record','record');assert.equal(s.earthPressureStory.records[0].body,PAPERS[id]);roundtrip(s);}
});
test('verified correspondence keeps its authored voice and later uncertainty does not rewrite a dated account',()=>{
 const s=fixture();tick(s);open(s,'pressure-antarctic-01');const statement=earthObserversRecordCorrespondence(s,'anika-rao',{system:'story',id:'le-antarctic-01',siteId:'hollow'});assert.ok(statement);assert.equal(earthPressureStoryView(s,api).pending.body,SCENES[0].body);choose(s,'record','record');const original=s.earthPressureStory.records[0].body;s.earthObservers.people.find(p=>p.id==='anika-rao').status='unlocated';assert.equal(earthPressureStoryView(s,api).records[0].body,original);
});
