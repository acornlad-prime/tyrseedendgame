import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/engine.js';
import {createAccessAgreement} from '../src/governance.js';
import {civicPowersAction,civicPowersActionQuote,civicPowersTick,createCivicPowers,civicPowersDecisionReason} from '../src/civic-powers.js';
import {institutionsAction,institutionResidentProject,institutionsTick,institutionsEffects,institutionsProjectAt,institutionsDisrupt} from '../src/institutions.js';
import {launchOperation,validateOperation,forcesTick} from '../src/forces.js';
import {paidGroup} from './helpers/force-fixtures.js';
import {createCoexistenceCities,restoreCoexistenceCities,coexistenceCitiesAction,coexistenceCitiesActionQuote,coexistenceCitiesTick,coexistenceCitiesEffects,coexistenceCitiesGuard,coexistenceCitiesView} from '../src/coexistence-cities.js';
const at=(s,id='granary')=>s.sites.find(t=>t.id===id);
const c=s=>s.coexistenceCities.cities[0];
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`);
const forecast=s=>({operationAttentionAvailable:20,siteRates:Object.fromEntries(s.sites.map(t=>[t.id,{service:1,maintenanceFactor:1}]))});
function setup() {
 const s=createGame();s.event=null;s.lifeStory.pending=null;s.livingEarthStory.pending=null;s.campaign.act=4;s.selectedSite='granary';s.campaign.path='partnership';s.campaign.policies.feed='cultivate';
 s.hungerSovereignty.government='partnership';s.hungerSovereignty.strategy='cultivation';s.discoveries=['rooting','language','continental','symbiosis'];
 for(const id of ['granary','metropolis','hollow','marsh']){const t=at(s,id);Object.assign(t,{owned:true,discovered:true,health:1,biomass:10000,reserve:80});Object.assign(t.organs,{heart:1,collector:2,cortex:2,senses:1,conduit:1});}
 s.campaign.factions.cities.biomass=10000;s.campaign.factions.cities.relation=50;delete s.civicPowers;createAccessAgreement(s,'cities');s.civicPowers=createCivicPowers(s);s.coexistenceCities=createCoexistenceCities(s);
 for(const p of Object.values(s.institutions.plans))p.cooldown=1e8;
 const api={coexistenceCitiesGuards:true,coexistenceCitiesEffectsConnected:true,civicPowersGuards:true,civicPowersStandaloneFunding:true,authorityReason:()=>'',nativeTargetVisible:()=>true,note:()=>{},institutionsEffects,institutionsProjectAt,institutionsDisrupt};
 api.command=(s,a,p)=>{const why=coexistenceCitiesGuard(s,a,p,api)||civicPowersDecisionReason(s,a,p,api);if(why)return {ok:false,message:why};return civicPowersAction(s,a,p,api)||institutionsAction(s,a,p,api);};
 api.institutionResidentProject=(s,a,k,id)=>institutionResidentProject(s,a,k,id,api);
 api.nativeQuote=(s,a,p)=>{const why=coexistenceCitiesGuard(s,a,p,api);if(why)return {ok:false,reason:why};return {...validateOperation(s,p,api),cost:p.support,duration:120};};
 api.nativeAction=(s,a,p)=>launchOperation(s,p,api);
 const run=(kind,p={})=>{const r=coexistenceCitiesAction(s,`life-coexistence-city-${kind}`,{siteId:'granary',...p},api);assert.equal(r?.ok,true,r?.reason||r?.message);return r;};
 run('charter',{exitId:'metropolis'});run('council');run('science');
 function tick(dt=1,opts={}) {s.elapsed+=dt;const f=opts.forecast||forecast(s);civicPowersTick(s,f,dt,api);if(opts.native!==false)institutionsTick(s,f,dt,api);coexistenceCitiesTick(s,f,dt,api);}
 tick();return {s,api,run,tick};
}
function built() {const x=setup();x.run('build',{level:'outside'});x.tick(60);x.tick(1);return x;}
const restored=s=>assert.deepEqual(restoreCoexistenceCities(structuredClone(s.coexistenceCities),s),s.coexistenceCities);

test('neutral migration and pure finite quotes; actual construction and paid supply begin separately',()=>{
 const {s,api,run,tick}=setup(),t=at(s),before=structuredClone(s),legacy=restoreCoexistenceCities(undefined,s);assert.equal(legacy.cities.length,0);assert.deepEqual(s,before);
 const view=coexistenceCitiesView(s,api);assert.ok(view.sites.find(x=>x.siteId==='granary').actions.some(a=>a.action.endsWith('-build')&&a.ok));assert.deepEqual(s,before);
 const q=coexistenceCitiesActionQuote(s,'life-coexistence-city-build',{siteId:'granary',level:'outside'},api);assert.equal(q.cost,90);assert.equal(q.duration,60);assert.deepEqual(s,before);
 const money=t.biomass,pop=t.population,relation=s.campaign.factions.cities.relation;run('build',{level:'outside'});near(t.biomass,money-90);assert.equal(coexistenceCitiesEffects(s,t,api).supply,0);restored(s);
 tick(30);assert.equal(c(s).build.progress,30);assert.equal(coexistenceCitiesEffects(s,t,api).supply,0);restored(s);tick(30);assert.equal(c(s).level,'outside');assert.equal(coexistenceCitiesEffects(s,t,api).supply,0);tick();assert.equal(coexistenceCitiesEffects(s,t,api).supply,1.5);near(c(s).upkeepPaid,.035);assert.equal(t.population,pop);assert.equal(s.campaign.factions.cities.relation,relation);restored(s);
});

test('three integration depths are timed paid work and deep streets require maintained promises',()=>{
 const {s,api,run,tick}=built();assert.equal(coexistenceCitiesActionQuote(s,'life-coexistence-city-build',{siteId:'granary',level:'deep'},api).ok,false);
 tick(30);run('build',{level:'embedded'});tick(120);tick();assert.equal(coexistenceCitiesEffects(s,'granary',api).supply,3);
 let q=coexistenceCitiesActionQuote(s,'life-coexistence-city-build',{siteId:'granary',level:'deep'},api);assert.match(q.reason,/three paid/);
 for(const kind of ['homes','habitat','withdrawal'])run('promise',{kind});run('build',{level:'deep'});tick(180);tick();assert.equal(coexistenceCitiesEffects(s,'granary',api).supply,5);assert.deepEqual(c(s).completedWorks.map(w=>w.cost),[90,160,260]);assert.ok(c(s).upkeepPaid>0);restored(s);
});

test('native co-funding and tolerated independence use separate real banks and only maintained completion permits safe withdrawal',()=>{
 for(const choice of ['support','tolerate']) {
  const {s,api,run,tick}=built(),t=at(s),bank=s.campaign.factions.cities;run('promise',{kind:'withdrawal'});
  const a=t.biomass,b=bank.biomass,pop=t.population;run(choice);const p=s.institutions.projects.find(p=>p.id===c(s).independence.projectId);near(t.biomass,a-(choice==='support'?48:0));near(bank.biomass,b-(choice==='support'?72:120));
  assert.equal(p.status,'building');assert.equal(coexistenceCitiesActionQuote(s,'life-coexistence-city-withdraw',{siteId:t.id},api).ok,false);restored(s);
  tick(120);assert.equal(p.status,'active');assert.equal(coexistenceCitiesActionQuote(s,'life-coexistence-city-withdraw',{siteId:t.id},api).ok,false,'construction alone is not maintained operation');tick();assert.ok(p.upkeepPaid>0);assert.equal(coexistenceCitiesActionQuote(s,'life-coexistence-city-withdraw',{siteId:t.id},api).ok,true);
  run('withdraw');tick(60);assert.equal(c(s).level,null);assert.equal(coexistenceCitiesEffects(s,t,api).supply,0);assert.equal(institutionsEffects(s,t).supply,3);assert.equal(t.population,pop);assert.equal(p.status,'active');restored(s);
 }
});

test('authority, missing hooks, foreign control and insufficient funds reject atomically',()=>{
 const {s,api}=setup();for(const badApi of [{...api,authorityReason:()=> 'Another mind holds this body.'},{...api,coexistenceCitiesGuards:false},{...api,coexistenceCitiesEffectsConnected:false},{...api,nativeTargetVisible:()=>false},{...api,authorityReason:undefined}]) {const before=structuredClone(s);assert.equal(coexistenceCitiesAction(s,'life-coexistence-city-build',{siteId:'granary',level:'outside'},badApi).ok,false);assert.deepEqual(s,before);}
 at(s).biomass=100;const before=structuredClone(s);assert.equal(coexistenceCitiesAction(s,'life-coexistence-city-build',{siteId:'granary',level:'outside'},api).ok,false);assert.deepEqual(s,before);
});

test('actual maintenance failure stops energy without negative money or replay; ending freezes all new state',()=>{
 const {s,api,tick}=built(),t=at(s);t.biomass=80;const paid=c(s).upkeepPaid;tick();near(t.biomass,80);near(c(s).upkeepPaid,paid);assert.equal(coexistenceCitiesEffects(s,t,api).supply,0);
 const snapshot=structuredClone(s);coexistenceCitiesTick(s,forecast(s),1,api);assert.deepEqual(s,snapshot);t.biomass=10000;tick();assert.equal(coexistenceCitiesEffects(s,t,api).supply,1.5);
 s.ending={id:'test'};const final=structuredClone(s);coexistenceCitiesTick(s,forecast(s),100,api);assert.equal(coexistenceCitiesAction(s,'life-coexistence-city-promise',{siteId:t.id,kind:'homes'},api).ok,false);assert.deepEqual(s,final);restored(s);
});

test('enforceable specific promises survive charter changes, deliberate breach costs and maintained restitution restores local shifts',()=>{
 const {s,api,run,tick}=built(),t=at(s);for(const kind of ['homes','habitat','withdrawal'])run('promise',{kind});
 for(const [action,p]of [['life-incorporation-feed',{siteId:t.id}],['life-planet-policy',{siteId:t.id,policy:'strip'}],['strategic-withdrawal',{sourceId:t.id}],['policy-feed',{id:'consume'}]])assert.ok(coexistenceCitiesGuard(s,action,p,api),action);
 s.selectedSite='hollow';assert.ok(coexistenceCitiesGuard(s,'policy-feed',{id:'consume'},api));assert.equal(coexistenceCitiesGuard(s,'life-planet-policy',{siteId:'hollow',policy:'strip'},api),'');
 const money=t.biomass,relation=s.campaign.factions.cities.relation;const unconfirmed=coexistenceCitiesAction(s,'life-coexistence-city-breach',{siteId:t.id,kind:'homes'},api);assert.equal(unconfirmed.ok,false);near(t.biomass,money);run('breach',{kind:'homes',confirm:true});near(t.biomass,money-30);assert.equal(coexistenceCitiesEffects(s,t,api).industryMultiplier,.75);
 run('restitution');assert.equal(c(s).promises[0].status,'repairing');assert.ok(coexistenceCitiesGuard(s,'life-incorporation-feed',{siteId:t.id},api));tick(60);assert.equal(coexistenceCitiesEffects(s,t,api).industryMultiplier,.75);tick(60);assert.equal(coexistenceCitiesEffects(s,t,api).industryMultiplier,1);assert.equal(c(s).promises[0].breachCount,1);assert.ok(c(s).promises[0].brokenAt!==null);assert.equal(s.campaign.factions.cities.relation,relation);restored(s);
 const n=s.civicPowers.charters[0];n.status='withdrawn';assert.ok(coexistenceCitiesGuard(s,'life-incorporation-feed',{siteId:t.id},api));
});

test('armed obstruction funds an exact native contest and cannot instantly cancel human construction',()=>{
 const {s,api,run}=built();run('tolerate');const p=s.institutions.projects.find(p=>p.id===c(s).independence.projectId);const g=paidGroup(s,'colossus','granary',{fundingSiteId:'granary',count:4,biomass:100});g.readiness=1;
 const money=at(s).biomass,pop=at(s).population;run('obstruct',{groupIds:[g.id],support:100,confirm:true});near(at(s).biomass,money-100);assert.equal(p.status,'building');const o=s.forces.operations.find(o=>o.id===c(s).obstructions[0].operationId);assert.equal(o.targetProjectId,p.id);assert.equal(o.initialSupport,100);assert.equal(coexistenceCitiesEffects(s,'granary',api).industryMultiplier,.75);restored(s);
 // The ordinary supplied combat owner resolves the project. No city callback
 // creates success, destroys the project or moves its actual inhabitants.
 for(let i=0;i<200&&['moving','fighting','holding'].includes(o.status);i++){s.elapsed++;forcesTick(s,forecast(s),1,api);}
 assert.equal(o.status,'won');assert.equal(p.status,'disrupted');assert.equal(at(s).population,pop);assert.ok(p.paid.institutionLost>0);restored(s);
});

test('promised withdrawal forbids coercion, invalid native quotes and rejection spend no money or council capacity',()=>{
 const {s,api,run}=built();run('promise',{kind:'withdrawal'});run('tolerate');const before=structuredClone(s);assert.equal(coexistenceCitiesAction(s,'life-coexistence-city-obstruct',{siteId:'granary',confirm:true},api).ok,false);assert.deepEqual(s,before);
 const x=built(),before2=structuredClone(x.s);assert.equal(coexistenceCitiesAction(x.s,'life-coexistence-city-support',{siteId:'granary'},{...x.api,command:()=>({ok:false,message:'The owner refused.'})}).ok,false);assert.deepEqual(x.s,before2);
 const y=built();y.run('tolerate');const snap=structuredClone(y.s);assert.equal(coexistenceCitiesAction(y.s,'life-coexistence-city-obstruct',{siteId:'granary',confirm:true},{...y.api,nativeQuote:()=>({ok:true,cost:NaN,duration:120})}).ok,false);assert.deepEqual(y.s,snap);
});

test('remote projections expose no current money, people, jobs, promise state or newly witnessed history and remain detached',()=>{
 const {s,api,run,tick}=built();run('promise',{kind:'withdrawal'});let visible=false;api.nativeTargetVisible=()=>visible;
 at(s).biomass=80;tick(31);assert.equal(c(s).promises[0].status,'breached');const before=structuredClone(s),v=coexistenceCitiesView(s,api),remote=v.sites.find(t=>t.siteId==='granary');assert.equal(remote.current,false);for(const k of ['metrics','jobs','actions','promises'])assert.deepEqual(remote[k],[]);assert.equal(remote.independence,null);assert.equal(v.history.some(h=>h.kind==='breach'),false);assert.deepEqual(s,before);
 remote.description='tampered';assert.deepEqual(s,before);visible=true;at(s).biomass=10000;tick();assert.ok(coexistenceCitiesView(s,api).history.some(h=>h.kind==='breach'));restored(s);
});

test('new saves strictly reject unknown keys, false paid progress, duplicate identities, forged native refs and impossible repaired promises',()=>{
 const {s,run}=built();run('promise',{kind:'homes'});run('support');restored(s);
 const corrupt=[r=>{r.money=100;},r=>{r.cities[0].level='deep';},r=>{r.cities[0].upkeepPaid=-1;},r=>{r.cities[0].completedWorks[0].progress=0;},r=>{r.cities[0].completedWorks[0].cost=0;},r=>{r.cities[0].completedWorks[0].endedAt=r.cities[0].completedWorks[0].startedAt;},r=>{r.cities.push(structuredClone(r.cities[0]));},r=>{r.cities[0].independence.projectId='missing';},r=>{r.cities[0].promises[0].breachCount=1;},r=>{r.cities[0].promises[0].paid=0;},r=>{r.cities[0].promises[0].witnessId='hollow';},r=>{r.cities[0].funded=true;r.cities[0].serviceSeconds=0;},r=>{r.history[0].reportedAt=-1;}];
 for(const change of corrupt){const raw=structuredClone(s.coexistenceCities);change(raw);assert.throws(()=>restoreCoexistenceCities(raw,s),/malformed/);}
});

test('restitution pauses through an interrupted interval and resumes without a stranded repair or duplicate charge',()=>{
 const {s,api,run,tick}=built(),t=at(s);run('promise',{kind:'withdrawal'});run('breach',{kind:'withdrawal',confirm:true});run('restitution');tick(30);const r=c(s).repairs[0];assert.equal(r.progress,30);
 t.biomass=80;tick(35);assert.equal(r.progress,30);assert.equal(c(s).promises[0].status,'repairing');const paid=s.stats.spent;t.biomass=10000;tick(90);assert.equal(r.completedAt,s.elapsed);assert.equal(c(s).promises[0].status,'active');assert.equal(c(s).promises[0].breachCount,1);assert.ok(s.stats.spent-paid<90);restored(s);
});

test('disrupted independence can be funded again and a completed native replacement is required for coercion restitution',()=>{
 const {s,api,run,tick}=built();run('tolerate');const first=s.institutions.projects.find(p=>p.id===c(s).independence.projectId),g=paidGroup(s,'colossus','granary',{fundingSiteId:'granary',count:4,biomass:100});g.readiness=1;run('obstruct',{groupIds:[g.id],support:100,confirm:true});const o=s.forces.operations.at(-1);
 for(let i=0;i<200&&['moving','fighting','holding'].includes(o.status);i++){s.elapsed++;forcesTick(s,forecast(s),1,api);}assert.equal(first.status,'disrupted');
 assert.equal(coexistenceCitiesActionQuote(s,'life-coexistence-city-restitution',{siteId:'granary'},api).ok,false);
 // Restore the previously granted agreement in the test's starting civic owner,
 // then pay a second ordinary project, never replacing the lost receipt.
 s.campaign.factions.cities.treaty=true;s.campaign.factions.cities.relation=50;for(const p of Object.values(s.institutions.plans))p.cooldown=1e8;tick();run('tolerate');assert.notEqual(c(s).independence.projectId,first.id);assert.equal(c(s).obstructions[0].projectId,first.id);tick(120);tick();run('restitution');tick(120);assert.equal(coexistenceCitiesEffects(s,'granary',api).industryMultiplier,1);assert.equal(first.status,'disrupted');restored(s);
});

test('an already dismantled interface can still pay restitution through its maintained independent replacement',()=>{
 const {s,api,run,tick}=built();run('promise',{kind:'homes'});run('support');tick(120);tick();run('breach',{kind:'homes',confirm:true});run('withdraw');tick(60);assert.equal(c(s).level,null);assert.equal(coexistenceCitiesEffects(s,'granary',api).industryMultiplier,.75);
 const view=coexistenceCitiesView(s,api).sites.find(t=>t.siteId==='granary');assert.ok(view.actions.some(a=>a.action.endsWith('-restitution')&&a.ok));run('restitution');tick(120);assert.equal(coexistenceCitiesEffects(s,'granary',api).industryMultiplier,1);assert.equal(c(s).promises[0].breachCount,1);restored(s);
});
