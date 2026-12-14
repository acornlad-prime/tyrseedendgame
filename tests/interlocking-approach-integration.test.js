import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,restoreGame,getView,act,step} from '../src/engine.js';
import {approachAccountView} from '../src/approach-account.js';
import {approachAccountPanel} from '../src/approach-account-ui.js';
import {createLifeAccount,recordLifeAccountOutcome,lifeAccountView} from '../src/life-account.js';
import {validateInterlockingCheckpointCompatibility,INTERLOCKING_NEUTRAL_OWNERS} from '../scripts/helpers/interlocking-checkpoint-compatibility.mjs';

test('additive approach owners restore strictly while old saves gain only neutral owners',()=>{
 const current=createGame();assert.deepEqual(restoreGame(structuredClone(current)),current);
 const old=structuredClone(current);for(const key of Object.keys(INTERLOCKING_NEUTRAL_OWNERS))delete old[key];
 const restored=restoreGame(old);assert.equal(validateInterlockingCheckpointCompatibility(old,restored).length,5);
 const changed=structuredClone(restored);changed.biomass+=1;assert.throws(()=>validateInterlockingCheckpointCompatibility(old,changed));
 for(const key of Object.keys(INTERLOCKING_NEUTRAL_OWNERS)){const malformed=structuredClone(current);malformed[key]={version:999};assert.throws(()=>restoreGame(malformed),key);}
});

test('unification records living identity change, not death or autonomous incorporation',()=>{
 const s={elapsed:0,sites:[{id:'home',population:3}],hungerDomains:{domains:{}},hungerSwarm:{jobs:[],losses:[]}};s.lifeAccount=createLifeAccount(s,{legacy:false});
 const event={sourceSystem:'unification',sourceId:'unification-1',eventId:'unified',at:0,siteId:'home',domainId:null,outcome:'unified-living',people:2,coercive:true,legacyLossRef:null};
 assert.equal(recordLifeAccountOutcome(s,event).ok,true);assert.equal(recordLifeAccountOutcome(s,event).duplicate,true);
 const people=lifeAccountView(s).groups.find(g=>g.id==='people').metrics;
 assert.equal(people.find(x=>x.id==='unified').value,2);assert.equal(people.find(x=>x.id==='losses').value,0);assert.equal(people.find(x=>x.id==='converted').value,0);
});

test('four-axis account excludes hidden current population and distinguishes recorded identity',()=>{
 const s={campaign:{act:4},forces:{occupations:[{actorId:'player',siteId:'known'},{actorId:'player',siteId:'hidden'}]},lifeAccount:{receipts:[{outcome:'unified-living',people:2,coercive:true}]}};
 const v={presentation:{mapSites:[{id:'known',information:{current:true}},{id:'hidden',information:{current:false}}]},planetaryScale:{regions:[{id:'site:known',siteId:'known',population:3,physicalAreaKm2:1,servedPopulation:2},{id:'site:hidden',siteId:'hidden',population:9000,physicalAreaKm2:900,servedPopulation:9000}]}};
 const account=approachAccountView(s,v);assert.deepEqual(account.axes.map(a=>a.value),[1,3,2,2]);
 const html=approachAccountPanel({approachAccount:account});assert.match(html,/not proof of captivity/);assert.doesNotMatch(html,/9,000/);
});

test('public engine exposes all approach views without native tick requiring a full view',()=>{
 const s=createGame();const v=getView(s,{includePlanning:false});for(const key of Object.keys(INTERLOCKING_NEUTRAL_OWNERS))assert(v[key],key);
 for(const action of ['migration-plan','cooperation-start','jurisdiction-open','life-unification-unify']){const result=act(s,action,{});assert.equal(result.ok,false);assert(!/unknown action/i.test(result.message||''));}
 s.paused=false;step(s,.25);assert.deepEqual(restoreGame(structuredClone(s)),s);
});

test('partial unification keeps paid setup and embodied input in one physical holder',async()=>{
 const {physicalScaleView}=await import('../src/physical-scale.js');
 const s={sites:[{id:'home',owned:true,health:1,biomass:0,organs:{},organCosts:{},infrastructureCost:0}],campaign:{daughters:[]},projects:[],hungerUnification:{tissues:[{siteId:'home',status:'supported',capital:60,embodied:125}],jobs:[{siteId:'home',kind:'unify',status:'building',cost:120,count:10,processed:5,progress:50,duration:100}]}};
 const v=physicalScaleView(s);assert.equal(v.livingMassKg,185);assert.equal(v.constructionMassKg,60);assert.equal(v.storedFoodKg,0);
 s.hungerUnification.jobs[0].status='cancelled';const cancelled=physicalScaleView(s);assert.equal(cancelled.livingMassKg,185);assert.equal(cancelled.constructionMassKg,0);
});

test('public domain panels render from one projected immutable checkpoint',async()=>{
 const {loadCampaignCheckpoint}=await import('../scripts/helpers/campaign-checkpoint-catalog.mjs');
 const {migrationCampaignPanel}=await import('../src/migration-campaign-ui.js');
 const {cooperationProgrammesPanel}=await import('../src/cooperation-programmes-ui.js');
 const {dominionCampaignsPanel}=await import('../src/dominion-campaigns-ui.js');
 const {hungerUnificationPanel}=await import('../src/hunger-unification-ui.js');
 const {state:s}=loadCampaignCheckpoint('proposalTerms'),before=structuredClone(s),v=getView(s,{includePlanning:false});
 const helpers={escape:String,num:String};
 const html=migrationCampaignPanel(s,v)+cooperationProgrammesPanel(v.cooperationProgrammes)+dominionCampaignsPanel(s,v,helpers)+hungerUnificationPanel(s,v,helpers);
 assert.equal(typeof html,'string');assert.deepEqual(s,before);
 assert.match(html,/data-life-payload/);
});

test('unified biological art is a single living network, not autonomous rooms, and needs current contact',async()=>{
 const {bodyCutawayView}=await import('../src/body-cutaway.js');const {bodyCutawaySvg}=await import('../src/body-cutaway-ui.js');const {planetaryLandscapeSvg}=await import('../src/planetary-landscape-art.js');
 const s={selectedSite:'home',campaign:{act:4},sites:[{id:'home',name:'Home',discovered:true,owned:true,core:true,health:1,population:0,organs:{cortex:1}}],hungerUnification:{tissues:[{siteId:'home',count:4,status:'supported'}]},lifeAccount:{receipts:[{siteId:'home',outcome:'consumed',people:2}]}};
 const m=bodyCutawayView(s);assert.equal(m.unifiedPeople,4);assert.equal(m.cohortPeople,0);assert.equal(m.identityLosses,2);const art=bodyCutawaySvg(m);assert.match(art,/cut-unified-tissue/);assert.doesNotMatch(art,/>Continuing lives</);
 assert.equal(bodyCutawayView(s,{presentation:{mapSites:[{id:'home',information:{current:false}}]}}),null);
 const region={id:'site:home',name:'Home',discovered:true,information:{current:true},areaKm2:10,physicalAreaKm2:1,population:0,unifiedPopulation:4,identityDeaths:2};const landscape=planetaryLandscapeSvg(region);assert.match(landscape,/unified-living-network/);assert.doesNotMatch(landscape,/people-and-road/);assert.equal(planetaryLandscapeSvg({...region,information:{current:false}}),'');
});

test('domain identity art data comes only from the current received domain projection',()=>{
 const s={campaign:{act:4},lifeAccount:{receipts:[]}},region={id:'domain:asia',domainId:'asia',siteId:null,physicalAreaKm2:1,population:100,servedPopulation:20};
 const base={presentation:{mapSites:[]},planetaryScale:{regions:[region]},planetaryCivilization:{regions:[]}};
 assert.deepEqual(approachAccountView(s,base).identityRegions,{});
 const shown=approachAccountView(s,{...base,domainUnification:{domains:[{regionId:region.id,livingPopulation:10,historicalDeadPopulation:2}]}});
 assert.deepEqual(shown.identityRegions[region.id],{unifiedPopulation:10,identityDeaths:2});assert.equal(shown.axes[0].value,1);
});

test('four-axis history includes canonical domain identity ranges exactly once',()=>{
 const s={campaign:{act:4},lifeAccount:{receipts:[{outcome:'unified-living',people:2,coercive:false}],sourceRanges:[{outcome:'unified-living',people:100,coercive:true}]}},v=approachAccountView(s,{presentation:{mapSites:[]},planetaryScale:{regions:[]}});
 assert.equal(v.axes.find(a=>a.id==='identity').value,102);assert.match(v.axes.find(a=>a.id==='identity').note,/100 transitions were coerced/);
});

test('whole-body material panel cannot leak unreceived domain tissue losses',async()=>{
 const {physicalScalePanel}=await import('../src/physical-scale-ui.js');const s={domainUnification:{jobs:[{domainId:'asia'}],tissues:[{domainId:'asia',status:'supported',count:10,capital:120,embodied:250}]}};
 const v={domainUnification:{domains:[]}};const before=physicalScalePanel(s,v);assert.match(before,/current total unconfirmed/);s.domainUnification.tissues[0].status='lost';s.domainUnification.tissues[0].capital=0;assert.equal(physicalScalePanel(s,v),before);
});

test('approach account keeps explanatory notes inside their definition values',async()=>{
 const {approachAccountPanel}=await import('../src/approach-account-ui.js');
 const html=approachAccountPanel({approachAccount:{visible:true,scope:'Regional account',axes:[{label:'Tissue',value:10,unit:'kg',note:'Actual living tissue'},{label:'Control',value:20,unit:'%',note:'Not ownership'}]}});
 assert.equal((html.match(/<dt>/g)||[]).length,2);
 assert.equal((html.match(/<dd>/g)||[]).length,2);
 assert.match(html,/<dd>10 kg<p class="governance-note">Actual living tissue<\/p><\/dd>/);
 assert.match(html,/<dd>20 %<p class="governance-note">Not ownership<\/p><\/dd>/);
 const list=html.match(/<dl class="stat-list">(.*?)<\/dl>/)[1];
 assert.equal(list.replace(/<div class="stat-line"><dt>[^<]*<\/dt><dd>[^<]*<p class="governance-note">[^<]*<\/p><\/dd><\/div>/g,''),'','Definition list contains only valid term/value groups');
});
