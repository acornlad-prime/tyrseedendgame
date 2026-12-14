// Prepared native systems proof, not an earned campaign or a full playthrough.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGame,restoreGame,getView,act,step,ORGANS,SAVE_VERSION,quoteEarthPressureNative} from '../src/engine.js';
import {earthPressureFleetIds,earthPressurePlanetIds,earthPressureMigrationIds,trimUnreferencedHistory} from '../src/earth-pressure-retention.js';
import {pinnedEarthPressureOperations} from '../src/earth-pressure-native.js';
import {createWaterServiceAgreement} from '../src/governance.js';
import {baseRegionalDevelopmentEffects} from '../src/regional-development.js';
import {livingPlanetTick} from '../src/living-planet.js';
import {earthPressureStoryTick} from '../src/earth-pressure-story.js';
import {paidGroup} from './helpers/force-fixtures.js';
const at=(s,id)=>s.sites.find(t=>t.id===id),copy=structuredClone;
const call=(s,a,p={})=>{const r=act(s,a,p);assert(r.ok,r.message||r.reason);return r;};
function prepared(){
 const s=createGame('hollow',{initializeMicrobial:false});s.campaign.act=2;s.discoveries.push('rooting','defense','sovereignty');s.event=null;s.paused=false;s.flags.encounter=true;s.lifeStory.pending=null;
 for(const id of ['hollow','quarry','ridge']){const t=at(s,id);Object.assign(t,{owned:true,discovered:true,biomass:3000,reserve:40});for(const [id,n]of Object.entries({cortex:2,senses:1,collector:4})){t.organs[id]=n;t.organCosts[id]=Array.from({length:n},(_,i)=>Math.ceil(ORGANS.find(o=>o.id===id).cost*1.25**i));}}
 Object.assign(at(s,'marsh'),{owned:false,discovered:true,owner:'cities',population:100,industry:8});Object.assign(at(s,'reservoir'),{discovered:true,owner:'cities',population:100,industry:8});
 Object.assign(s.hungerSovereignty,{strategy:'conversion',government:'unified',strategyOrigin:'legacy',governmentOrigin:'legacy'});return s;
}
test('schema28 owners migrate neutrally, require strict data, and leave old frozen endings unchanged',()=>{
 const original=createGame('hollow',{initializeMicrobial:false}),legacy=copy(original);legacy.version=27;legacy.elapsed=10;for(const k of ['earthPolitics','predatoryCampaign','earthPressureStory'])delete legacy[k];
 const loaded=restoreGame(legacy);assert.equal(loaded.version,SAVE_VERSION);assert.equal(SAVE_VERSION,29);
 for(const key of ['earthPolitics','predatoryCampaign','earthPressureStory']){assert.equal(loaded[key].createdAt,10);assert.deepEqual(restoreGame(copy(loaded))[key],loaded[key]);const broken=copy(loaded);delete broken[key];assert.throws(()=>restoreGame(broken));}
 assert.deepEqual(loaded.earthPolitics.demands,[]);assert.deepEqual(loaded.predatoryCampaign.campaigns,[]);assert.deepEqual(loaded.earthPressureStory.records,[]);
 const old=JSON.parse(readFileSync(new URL('./fixtures/published-v22-completed-life.json',import.meta.url)));const frozen=copy(old.ending),ended=restoreGame(old);assert.deepEqual(ended.ending,frozen);const before=copy([ended.earthPolitics,ended.predatoryCampaign,ended.earthPressureStory]);step(ended,60);assert.deepEqual([ended.earthPolitics,ended.predatoryCampaign,ended.earthPressureStory],before);assert.equal(act(ended,'life-predatory-begin',{}).ok,false);assert.deepEqual(ended.ending,frozen);
});
test('staged predatory opening transfers actual supply into exact native operation and reloads',()=>{
 const s=prepared(),source=at(s,'hollow'),g=paidGroup(s,'warden','hollow',{biomass:20}),p={sourceId:'hollow',siteId:'marsh',connectionId:'reservoir',groupIds:[g.id],support:80,withdrawAt:.5};
 const before=copy(s),q=quoteEarthPressureNative(s,'life-conflict-sever',{...p,targetId:p.siteId});assert(q.ok,q.reason||q.message);assert.deepEqual(s,before);
 const reserve=source.biomass,result=call(s,'life-predatory-begin',p);assert.equal(source.biomass,reserve-80);const c=s.predatoryCampaign.campaigns[0],objective=s.livingConflict.objectives.find(o=>o.id===c.isolationId),operation=s.forces.operations.find(o=>objective.operationIds.includes(o.id));assert.equal(operation.kind,'sever');assert.equal(operation.initialSupport,80);assert.equal(operation.groupIds[0],g.id);assert.equal(s.forces.occupations.length,0);assert.equal(at(s,'marsh').population,100);
 const loaded=restoreGame(copy(s));for(const key of ['predatoryCampaign','livingConflict','forces','humanAgendas'])assert.deepEqual(loaded[key],s[key]);const evidence=s.humanAgendas.evidence.find(e=>e.source.id===operation.id);assert.equal(evidence.kind,'military-threat');assert.equal(evidence.people,0);
 const snapshot=copy(s);getView(s,{includePlanning:false});assert.deepEqual(s,snapshot);const broken=copy(s);broken.humanAgendas.evidence[0].source.id='o999';assert.throws(()=>restoreGame(broken));
});
test('ordinary current-information projections hide new campaign controls after actual separation',()=>{
 const s=prepared();call(s,'mind-isolate',{siteId:'ridge'});const v=getView(s,{includePlanning:false});assert.equal(v.presentation.partial,true);assert(!v.predatoryCampaign.targets.some(t=>t.siteId==='reservoir'||t.id==='reservoir'));assert.equal(quoteEarthPressureNative(s,'operation',{kind:'secure',sourceId:'ridge',siteId:'reservoir',groupIds:[],support:80}).ok,false);
});
test('witnessed military threat withholds actual native industrial output and funds exact civic inspection',()=>{
 const s=prepared(),g=paidGroup(s,'warden','hollow',{biomass:20});
 const rate=getView(s,{includePlanning:false}).dominion.regions.find(r=>r.siteId==='marsh').industry.total;
 call(s,'life-predatory-begin',{sourceId:'hollow',siteId:'marsh',connectionId:'reservoir',groupIds:[g.id],support:80,withdrawAt:.5});
 step(s,1);s.event=null;s.paused=false; // Keep this prepared owner proof separate from unrelated introductory prompts.
 const view=getView(s,{includePlanning:false}),d=s.earthPolitics.demands.find(d=>d.siteId==='marsh'&&d.role==='science'&&d.actorId==='cities');assert(d);
 const multiplier=view.earthPolitics.sites.find(r=>r.siteId==='marsh').industryMultiplier;assert(multiplier<1);assert.equal(view.dominion.regions.find(r=>r.siteId==='marsh').industry.total,rate*multiplier);
 const bank=s.campaign.factions.cities,biomass=bank.biomass,spent=bank.spent,pop=at(s,'marsh').population,army=s.forces.groups.length;
 const result=call(s,'life-earth-politics-respond',{id:d.id,kind:'inspect'}),plan=s.humanAgendas.plans.find(p=>p.id===result.planId);assert.equal(plan.cost,18);assert.equal(bank.biomass,biomass-18);assert.equal(bank.spent,spent+18);assert.equal(at(s,'marsh').population,pop);assert.equal(s.forces.groups.length,army);
 const loaded=restoreGame(copy(s));assert.deepEqual(loaded.earthPolitics,s.earthPolitics);assert.deepEqual(loaded.humanAgendas,s.humanAgendas);assert.deepEqual(loaded.campaign.factions.cities,s.campaign.factions.cities);
});

function regionalPrepared(){const s=prepared(),t=at(s,'city');Object.assign(t,{owned:true,discovered:true,owner:'cities',administration:'negotiated',population:180,biomass:3000,reserve:40,industry:4});t.organs=copy(at(s,'ridge').organs);t.organCosts=copy(at(s,'ridge').organCosts);t.organs.feeder=1;t.organCosts.feeder=[ORGANS.find(o=>o.id==='feeder').cost];createWaterServiceAgreement(s,'hollow');s.campaign.factions.cities.relation=40;s.discoveries.push('language');s.selectedSite='city';return s;}
// Drive the existing ecological owner through one measured day. No cycle,
// arrival, outcome, promise, population change or completed work is fabricated.
function locatedDay(s){s.elapsed+=60;livingPlanetTick(s,{},60,{baseRegionalDevelopmentEffects});earthPressureStoryTick(s,{},60,{nativeTargetVisible:()=>true});}
test('regional care choice pays the exact native setup and persists its accountable promise',()=>{
 const s=regionalPrepared();locatedDay(s);assert(s.earthPressureStory.arrivals.some(a=>a.sceneId==='pressure-antarctic-01'),JSON.stringify({cycle:s.livingPlanet.settlements.city.lastCycle,stage:s.microbialOrigin.stage}));call(s,'earth-pressure-story-open',{id:'pressure-antarctic-01'});assert.equal(act(s,'pause').ok,false);
 const t=at(s,'city'),biomass=t.biomass,spent=s.stats.spent;call(s,'earth-pressure-story-choice',{id:'care',option:'care'});assert.equal(t.biomass,biomass-30);assert.equal(s.stats.spent,spent+30);assert.equal(s.livingPlanet.regions.city.care.enabled,true);assert.equal(s.earthPressureStory.records[0].receipt.paid,30);assert.equal(s.earthPressureStory.commitments[0].requiredPaid,2.4);assert.equal(s.earthPressureStory.commitments[0].status,'active');
 const loaded=restoreGame(copy(s));assert.deepEqual(loaded.earthPressureStory,s.earthPressureStory);assert.deepEqual(loaded.livingPlanet,s.livingPlanet);
});
test('regional stop binds real harvest and command guards, with explicit withdrawal and exact reload',()=>{
 const s=regionalPrepared();locatedDay(s);call(s,'earth-pressure-story-open',{id:'pressure-antarctic-01'});call(s,'earth-pressure-story-choice',{id:'record',option:'record'});locatedDay(s);assert(s.earthPressureStory.arrivals.some(a=>a.sceneId==='pressure-antarctic-02'));
 const before=getView(s,{includePlanning:false}).siteRates.city.gather;assert(before>0);call(s,'earth-pressure-story-open',{id:'pressure-antarctic-02'});call(s,'earth-pressure-story-choice',{id:'stop',option:'stop'});assert.equal(getView(s,{includePlanning:false}).siteRates.city.gather,0);assert.equal(act(s,'feed').ok,false);
 assert.deepEqual(restoreGame(copy(s)).earthPressureStory,s.earthPressureStory);const id=s.earthPressureStory.commitments[0].id;call(s,'earth-pressure-story-withdraw',{id});assert.equal(s.earthPressureStory.commitments[0].status,'withdrawn');assert.equal(getView(s,{includePlanning:false}).siteRates.city.gather,before);assert.deepEqual(restoreGame(copy(s)).earthPressureStory,s.earthPressureStory);
});

test('bounded history trimming keeps exact referenced native sources and ordinary recent history',()=>{
 // Retention-only fixture: it supplies existing source rows, never certifies a
 // campaign result or changes a game economy/population owner.
 const manifest=[{id:'cohort-one',count:3,originId:'city',civicId:'cities'}],history=[
  {id:'fleet-event-1',kind:'departed',vesselId:'vessel-1',targetId:'coast',time:1,amount:3},
  {id:'fleet-event-2',kind:'arrived',vesselId:'vessel-1',targetId:'coast',time:2},
  {id:'fleet-event-3',kind:'landed-passengers',vesselId:'vessel-1',targetId:'coast',time:3,detail:JSON.stringify({cost:150,cohorts:manifest})},
  {id:'fleet-event-4',kind:'departed',vesselId:'vessel-1',targetId:'city',time:4}];
 const s={fleet:{history},earthPressureStory:{records:[{receipt:{family:'passengers',id:'fleet-event-1',destinationId:'coast',manifest},proofRefs:[{kind:'resistance',id:'o7'},{kind:'care',id:'care:city:1',siteId:'city'},{kind:'migration',id:'city:ridge:2'}]}],arrivals:[]},livingPlanet:{history:[{id:'planet-1',kind:'care',siteId:'city',at:1}]}};
 const pins=earthPressureFleetIds(s);assert.deepEqual([...pins],['fleet-event-1','fleet-event-4','fleet-event-2','fleet-event-3']);assert(earthPressurePlanetIds(s).has('planet-1'));assert(earthPressureMigrationIds(s).has('city:ridge:2'));assert(pinnedEarthPressureOperations(s).includes('o7'));
 const first=copy(history);for(let i=5;i<=1500;i++)history.push({id:`fleet-event-${i}`});trimUnreferencedHistory(history,300,pins);assert.equal(history.length,304);assert.deepEqual(history.slice(0,4),first);assert.equal(history.at(-1).id,'fleet-event-1500');
});
