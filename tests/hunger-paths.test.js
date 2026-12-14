import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/engine.js';
import {createHungerPaths,hungerPathsAction,hungerPathsTick,hungerPathsView,hungerPathsReason,restoreHungerPaths} from '../src/hunger-paths.js';
import {hungerPathsPanel} from '../src/hunger-paths-ui.js';
import {HUNGER_PAIRINGS} from '../src/hunger-sovereignty.js';
import {PATH_JOURNEYS} from '../src/hunger-paths-content.js';
import {hungerServicesAction,hungerServicesTick,HUNGER_SERVICES} from '../src/hunger-services.js';
const at=(s,id)=>s.sites.find(t=>t.id===id);
function fixture(strategy='cultivation',government='unified'){
 const s=createGame();s.campaign.act=4;s.event=null;s.selectedSite='hollow';s.hungerPaths=createHungerPaths();s.hungerSovereignty.strategy=strategy;s.hungerSovereignty.government=government;
 Object.assign(at(s,'hollow'),{owned:true,discovered:true,health:1,biomass:10000,population:1000,industry:10,owner:null});return s;
}
const api={frontierSpaceReason:()=>'',home:s=>at(s,'hollow'),command:(s,a,p)=>hungerServicesAction(s,a,p,api)};
function open(s){const r=hungerPathsAction(s,'life-path-open',{},api);assert.ok(r.ok,r.message);return s.hungerPaths.journeys.at(-1);}
function choose(s,r,choice,extra={}){return hungerPathsAction(s,'life-path-choose',{id:r.id,choice,...extra},api);}
function serviceTick(s,dt,paid=true){
 s.elapsed+=dt;const costs=s.hungerServices.jobs.filter(j=>j.status!=='building').reduce((n,j)=>n+HUNGER_SERVICES.find(d=>d.id===j.kind).upkeep,0);
 at(s,'hollow').biomass-=paid?costs*dt:0;
 const f={hungerServicesRates:Object.fromEntries(s.hungerServices.jobs.map(j=>[j.id,{rate:1}])),siteRates:{hollow:{service:1,maintenanceFactor:1,hungerServicesUpkeep:paid?costs:0}}};
 hungerServicesTick(s,f,dt,api);hungerPathsTick(s,f,dt,api);
}
test('all sixteen pairings have three distinct authored stages and recurring perspectives',()=>{
 assert.deepEqual(Object.keys(PATH_JOURNEYS).sort(),Object.keys(HUNGER_PAIRINGS).sort());
 for(const d of Object.values(PATH_JOURNEYS)){assert.equal(d.stages.length,3);assert.equal(new Set(d.stages.map(x=>x.title)).size,3);for(const k of ['role','opening','funded','fulfilled','interrupted'])assert.ok(d.perspective[k]);}
});
test('only actual current pair and lawful local body opens; no spending on opening',()=>{
 const s=fixture(),before=at(s,'hollow').biomass;assert.equal(hungerPathsAction(s,'life-path-open',{pairId:'migratory-unified'},api).ok,false);const r=open(s);assert.equal(r.stage,0);assert.equal(at(s,'hollow').biomass,before);assert.equal(hungerPathsAction(s,'life-path-open',{},api).ok,false);
});
test('paid native carbon pledge requires actual processed output, persists across policy changes, and owns no bank',()=>{
 const s=fixture(),r=open(s),before=at(s,'hollow').biomass;assert.ok(choose(s,r,'protect').ok);assert.equal(at(s,'hollow').biomass,before-180);assert.equal(r.stage,1);
 s.elapsed+=10000;hungerPathsTick(s,{},10000);assert.equal(r.stage,1,'elapsed time alone must not complete a service');
 s.hungerSovereignty.strategy='migratory';assert.match(hungerPathsReason(s,'life-hunger-swarm-convert',{siteId:'hollow'}),/promised/);
 serviceTick(s,120);serviceTick(s,60);assert.equal(r.stage,2);assert.equal(r.status,'fulfilled');assert.equal(r.receipt.id,s.hungerServices.jobs[0].id);assert.equal(r.receipt.goal,30);
 assert.deepEqual(restoreHungerPaths(s.hungerPaths,s),s.hungerPaths);
});
test('water guarantee interrupts on loss of actual upkeep; requires explicit repaired response',()=>{
 const s=fixture(),r=open(s);assert.ok(choose(s,r,'guarantee').ok);serviceTick(s,80);serviceTick(s,60);assert.equal(r.status,'fulfilled');
 serviceTick(s,1,false);assert.equal(r.status,'interrupted');assert.equal(hungerPathsAction(s,'life-path-renew',{id:r.id},api).ok,false);
 serviceTick(s,1);assert.equal(r.status,'interrupted','restoration alone must not erase the request for a response');assert.ok(hungerPathsAction(s,'life-path-renew',{id:r.id},api).ok);assert.equal(r.status,'fulfilled');
 assert.ok(hungerPathsAction(s,'life-path-release',{id:r.id},api).ok);assert.equal(hungerPathsReason(s,'mobility-strip',{siteId:'hollow'}),'');assert.equal(s.hungerServices.jobs[0].status,'active','withdrawing a path promise never deletes another ledger’s paid asset');
});
test('native command failure cannot fund, progress, or mint a receipt',()=>{
 const s=fixture(),r=open(s),before=at(s,'hollow').biomass;const denied={...api,command:()=>({ok:false,message:'Native rights denied.'})};assert.equal(hungerPathsAction(s,'life-path-choose',{id:r.id,choice:'protect'},denied).ok,false);assert.equal(r.stage,0);assert.equal(r.receipt,null);assert.equal(at(s,'hollow').biomass,before);
});
test('legacy migration stays empty and malformed or forged output is rejected',()=>{
 const s=fixture(),r=open(s);choose(s,r,'protect');assert.deepEqual(restoreHungerPaths(null,s,true),createHungerPaths());
 for(const mutate of [x=>x.journeys[0].receipt.cost=1,x=>x.journeys[0].receipt.goal=0,x=>x.journeys[0].receipt.id='fake',x=>x.journeys[0].surprise=true,x=>x.serial=63,x=>{x.journeys[0].stage=2;x.journeys[0].fulfilledAt=0;}]){const raw=structuredClone(s.hungerPaths);mutate(raw);assert.throws(()=>restoreHungerPaths(raw,s));}
});
test('UI escapes native place names and only binds exact journey IDs',()=>{
 const s=fixture();at(s,'hollow').name='<img onerror=bad()>';const r=open(s),html=hungerPathsPanel(s,hungerPathsView(s,api));assert.ok(html.includes('&lt;img'));assert.equal(html.includes('<img'),false);assert.ok(html.includes('life-path-choose'));assert.ok(html.includes(r.id));
});
import {createAccessAgreement,createDaughterCompact,governanceAction} from '../src/governance.js';
import {dominionAction,dominionTick} from '../src/dominion.js';
import {hungerSovereigntyAction,hungerSovereigntyTick} from '../src/hunger-sovereignty.js';
import {hungerPathsTreasuryFloor} from '../src/hunger-paths.js';
function subject(s,id='granary'){
 const t=at(s,id);Object.assign(t,{owned:true,discovered:true,health:1,biomass:10000,population:100000,industry:100,administration:'rule'});
 s.forces.occupations.push({siteId:id,actorId:'player',previousOwner:t.owner,resistance:20,establishedAt:s.elapsed});s.forces.groups.push({id:`fixture-${id}`,actorId:'player',location:{kind:'site',siteId:id},biomass:100,readiness:1,capital:[100]});s.selectedSite=id;return t;
}
const nativeApi={...api,command:(s,a,p)=>hungerServicesAction(s,a,p,nativeApi)||hungerSovereigntyAction(s,a,p,nativeApi)||dominionAction(s,a,p,nativeApi)||governanceAction(s,a,p,nativeApi)};
const frame=s=>({dominionRates:Object.fromEntries((s.dominion?.jobs||[]).map(j=>[j.id,{rate:1}])),siteRates:Object.fromEntries(s.sites.map(t=>[t.id,{service:1,maintenanceFactor:1,dominionFactor:1,dominionUpkeep:.1}]))});
test('dominion survival promise guards only its own treasury and remembers independent depletion',()=>{
 const s=fixture('cultivation','dominion'),t=subject(s);s.campaign.factions[t.owner].biomass=300;const r=open(s);assert.ok(hungerPathsAction(s,'life-path-choose',{id:r.id,choice:'guarantee'},nativeApi).ok);
 assert.equal(hungerPathsTreasuryFloor(s,t),160);assert.match(hungerPathsReason(s,'life-hunger-policy-quota',{siteId:t.id,amount:200}),/floor/);assert.equal(hungerPathsReason(s,'life-hunger-policy-quota',{siteId:'hollow',amount:200}),'');
 s.campaign.factions[t.owner].biomass=150;hungerPathsTick(s,frame(s),1);assert.equal(r.status,'interrupted');assert.equal(s.campaign.factions[t.owner].biomass,150);assert.equal(hungerPathsTreasuryFloor(s,t),160);
 hungerPathsAction(s,'life-path-release',{id:r.id},nativeApi);assert.equal(hungerPathsTreasuryFloor(s,t),0);
});
test('parasitic tribute pays native quota work then waits for actual cycle remittance',()=>{
 const s=fixture('parasitism','dominion'),t=subject(s);s.campaign.factions[t.owner].biomass=1000;const r=open(s),before=t.biomass;
 assert.ok(hungerPathsAction(s,'life-path-choose',{id:r.id,choice:'quota-20'},nativeApi).ok);assert.equal(t.biomass,before-30);assert.equal(r.stage,1);
 s.elapsed+=45;hungerSovereigntyTick(s,frame(s),45,nativeApi);hungerPathsTick(s,frame(s),45);assert.equal(r.stage,1);
 s.elapsed+=420;hungerSovereigntyTick(s,frame(s),420,nativeApi);hungerPathsTick(s,frame(s),420);assert.equal(r.stage,2);assert.equal(r.status,'fulfilled');assert.equal(s.hungerSovereignty.tributes[t.id].paid,20);assert.deepEqual(restoreHungerPaths(s.hungerPaths,s),s.hungerPaths);
 s.hungerSovereignty.tributes[t.id].arrears=5;hungerPathsTick(s,frame(s),1);assert.equal(r.status,'interrupted');assert.ok(hungerPathsView(s,nativeApi).journeys[0].choices.some(o=>o.id==='relief'&&!o.reason));
 assert.ok(hungerPathsAction(s,'life-path-choose',{id:r.id,choice:'relief'},nativeApi).ok);assert.equal(s.hungerSovereignty.tributes[t.id].arrears,0);
});
test('partnership host negotiates an exact counteroffer before paying and actual terms change after work',()=>{
 const s=fixture('parasitism','partnership'),t=at(s,'metropolis');Object.assign(t,{owned:true,discovered:true,health:1,biomass:10000});s.selectedSite=t.id;createAccessAgreement(s,t.owner);s.campaign.factions[t.owner].relation=80;
 const r=open(s),before=t.biomass;assert.ok(hungerPathsAction(s,'life-path-choose',{id:r.id,choice:'terms-35'},nativeApi).ok);assert.equal(r.status,'offered');assert.equal(t.biomass,before);
 const offered=hungerPathsView(s,nativeApi).journeys[0].choices[0];assert.equal(offered.id,'accept');assert.match(offered.detail,/extraction/);
 assert.ok(hungerPathsAction(s,'life-path-choose',{id:r.id,choice:'accept'},nativeApi).ok);assert.equal(t.biomass,before-r.receipt.cost);s.elapsed+=100;dominionTick(s,frame(s),100,nativeApi);hungerPathsTick(s,frame(s),100);assert.equal(r.stage,1,'new terms need actual paid service after completion');s.elapsed+=1;dominionTick(s,frame(s),1,nativeApi);hungerPathsTick(s,frame(s),1);assert.equal(r.stage,2);assert.equal(s.dominion.regions[t.id].extraction,r.receipt.terms.extraction);assert.deepEqual(restoreHungerPaths(s.hungerPaths,s),s.hungerPaths);
});
test('commonwealth gift must produce daughter-owned result, never counts a transfer as completed work',()=>{
 const s=fixture('parasitism','commonwealth'),t=at(s,'marsh');Object.assign(t,{owned:true,discovered:true,health:1,biomass:500});const d={id:'daughter-1',name:'Aster',siteId:'marsh',status:'independent',holdings:['marsh'],loyalty:90,grievance:0,history:[],discoveries:[],spent:0,earned:0};s.campaign.daughters.push(d);createDaughterCompact(s,d);
 const r=open(s),before=t.biomass;assert.ok(hungerPathsAction(s,'life-path-choose',{id:r.id,choice:'support'},nativeApi).ok);assert.equal(t.biomass,before+120);hungerPathsTick(s,frame(s),1);assert.equal(r.stage,1);
 d.spent=75;d.project={kind:'research',target:'ecology',siteId:'marsh',cost:75,duration:75,progress:0};hungerPathsTick(s,frame(s),1);assert.equal(r.stage,1);d.project=null;d.discoveries.push('ecology');hungerPathsTick(s,frame(s),1);assert.equal(r.stage,2);
 assert.ok(hungerPathsAction(s,'life-path-choose',{id:r.id,choice:'end-compact'},nativeApi).ok);assert.equal(s.governance.agreements.find(a=>a.id===r.bound.agreementId).status,'terminated');assert.equal(d.status,'independent');assert.equal(t.biomass,before+120);assert.deepEqual(restoreHungerPaths(s.hungerPaths,s),s.hungerPaths);
});
test('view and pure preflight do not mutate the world; changing an unfunded policy cannot start old work',()=>{
 const s=fixture(),r=open(s),before=structuredClone(s);hungerPathsView(s,nativeApi);hungerPathsReason(s,'life-hunger-swarm-convert',{siteId:'hollow'});assert.deepEqual(s,before);
 s.hungerSovereignty.strategy='parasitism';assert.equal(choose(s,r,'protect').ok,false);
});
import {createHungerIncorporation,hungerIncorporationAction,hungerIncorporationTick,hungerIncorporationView,hungerIncorporationBiomassDemand,hungerIncorporationFeedQuote} from '../src/hunger-incorporation.js';
import {createLifeAccount,recordLifeAccountOutcome} from '../src/life-account.js';
const incorporationApi={...nativeApi,recordLifeAccountOutcome,hungerIncorporationView,hungerIncorporationFeedQuote,command:(s,a,p)=>hungerIncorporationAction(s,a,p,incorporationApi)||nativeApi.command(s,a,p)};
function incorporationFixture(government='partnership'){
 const s=fixture('conversion',government),t=at(s,'metropolis');Object.assign(t,{owned:true,discovered:true,health:1,biomass:10000});t.organs.cortex=1;s.selectedSite=t.id;s.discoveries.push('language');createAccessAgreement(s,t.owner);s.campaign.factions[t.owner].relation=80;
 s.institutions.projects.push({id:'path-civic-grid',siteId:t.id,actorId:t.owner,joint:true,status:'active',arrears:0});s.lifeAccount=createLifeAccount(s);s.hungerIncorporation=createHungerIncorporation(s);return s;
}
function incorporationStep(s,dt,support=true){s.elapsed+=dt;const f=frame(s);f.hungerRates=Object.fromEntries(s.hungerIncorporation.jobs.map(j=>[j.id,{rate:1}]));for(const t of s.sites)f.siteRates[t.id].hungerIncorporationUpkeep=support?hungerIncorporationBiomassDemand(s,t):0;hungerIncorporationTick(s,f,dt,incorporationApi);hungerPathsTick(s,f,dt,incorporationApi);}
test('consented path requires a paid civic decision and supported native living batch, never a label',()=>{
 const s=incorporationFixture(),r=open(s),t=at(s,r.siteId),pop=t.population;
 let options=hungerPathsView(s,incorporationApi).journeys[0].choices;assert.equal(options.some(o=>['forced','feed'].includes(o.id)),false);const petition=options.find(o=>o.id==='petition:path-civic-grid');assert.ok(petition&&!petition.reason);
 assert.ok(hungerPathsAction(s,'life-path-choose',{id:r.id,choice:petition.id},incorporationApi).ok);assert.equal(r.stage,1);assert.equal(r.receipt,null);assert.equal(t.population,pop);incorporationStep(s,30);
 assert.ok(hungerPathsAction(s,'life-path-choose',{id:r.id,choice:'incorporate'},incorporationApi).ok);incorporationStep(s,90);assert.equal(r.stage,2);assert.equal(t.population,pop);assert.equal(s.hungerIncorporation.batches[0].count,1);assert.equal(s.lifeAccount.receipts.at(-1).outcome,'converted-living');assert.deepEqual(restoreHungerPaths(s.hungerPaths,s),s.hungerPaths);
 incorporationStep(s,1,false);assert.equal(r.status,'interrupted');assert.equal(s.hungerIncorporation.batches[0].status,'suspended');
});
test('forced path has explicit irreversible confirmation and actual consumed people cannot become living proof',()=>{
 const s=incorporationFixture('dominion'),t=at(s,'metropolis');t.administration='rule';s.forces.occupations.push({siteId:t.id,actorId:'player',previousOwner:t.owner,resistance:0,establishedAt:s.elapsed});t.organs.feeder=1;const r=open(s),before=t.population,count=hungerIncorporationFeedQuote(s,t).count;
 assert.equal(hungerPathsAction(s,'life-path-choose',{id:r.id,choice:'feed'},incorporationApi).ok,false);assert.equal(s.hungerIncorporation.jobs.length,0);
 assert.ok(hungerPathsAction(s,'life-path-choose',{id:r.id,choice:'feed',confirm:true,count,maxCost:hungerIncorporationFeedQuote(s,t).cost},incorporationApi).ok);incorporationStep(s,200);assert.equal(t.population,before-count);assert.equal(s.hungerIncorporation.batches.length,0);assert.equal(s.lifeAccount.receipts.at(-1).outcome,'consumed');assert.equal(r.stage,2);assert.deepEqual(restoreHungerPaths(s.hungerPaths,s),s.hungerPaths);
});
import {fleetAction,fleetTick} from '../src/fleet.js';
test('migration moves actual named passengers through an ordinary paid vessel passage',()=>{
 const s=fixture('migratory','unified'),v=s.fleet.vessels[0];
 Object.assign(v.body,{built:true,capital:2200,biomass:3000,location:'hollow',siteId:'hollow',passengers:10});Object.assign(at(s,'marsh'),{owned:true,discovered:true,health:1,biomass:1000});
 s.settlements.cohorts.push({id:'passenger-1',vesselId:v.id,location:'ark',siteId:null,originId:'hollow',civicId:null,consent:'voluntary',count:10,embarkedAt:0,settledAt:null});
 const a={...api,note(){},command:(s,action,p)=>fleetAction(s,action,p,a)},r=open(s),original=structuredClone(s.settlements.cohorts[0]);
 const options=hungerPathsView(s,a).journeys[0].choices,option=options.find(o=>o.id===`voyage:${v.id}:marsh`&&!o.reason);assert.ok(option,JSON.stringify(options.map(o=>[o.id,o.reason])));
 const before=v.body.biomass;assert.ok(hungerPathsAction(s,'life-path-choose',{id:r.id,choice:option.id},a).ok);assert.ok(v.body.biomass<before);assert.equal(r.stage,1);assert.ok(v.body.voyage);s.elapsed+=100;fleetTick(s,frame(s),100,a);hungerPathsTick(s,frame(s),100,a);
 assert.equal(r.stage,2);const c=s.settlements.cohorts[0];assert.equal(c.originId,original.originId);assert.equal(c.count,original.count);assert.notEqual(c.location,'lost');
 assert.deepEqual(restoreHungerPaths(s.hungerPaths,s),s.hungerPaths);
});
