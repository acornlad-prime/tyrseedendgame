import {prepareScopedCivicAccess} from './helpers/prepared-scoped-access.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { SITES } from '../src/content.js';
import { WORLD_SITES } from '../src/world-content.js';
import { createHungerSovereignty } from '../src/hunger-sovereignty.js';
import { EARTH_OBSERVATIONS, createEarthObservers, earthObserversTick, earthObserversView, restoreEarthObservers } from '../src/earth-observers.js';
import { earthObserversPanel } from '../src/earth-observers-ui.js';
const fixture=()=>{
 const s={elapsed:100,flags:{encounter:true},actors:{directorate:{}},discoveries:['language'],sites:[...SITES,...WORLD_SITES].map(x=>({...x,health:1,owned:['hollow','quarry','city','marsh'].includes(x.id),discovered:true,organs:{feeder:2,collector:2},population:x.id==='city'?180:0})),
 campaign:{act:4,daughters:[],factions:{cities:{treaty:true},directorate:{},combine:{},renewal:{}}},governance:{agreements:[]},forces:{occupations:[],operations:[]},dominion:{regions:{}},federation:{records:[]},fleet:{vessels:[]},mobility:{stripped:{}},lifeWorld:{assets:[]}};
 s.sites.find(x=>x.id==='city').owner='cities';s.sites.find(x=>x.id==='city').industry=12;s.hungerSovereignty=createHungerSovereignty();s.earthObservers=createEarthObservers(s);return s;
};
function policies(s,strategy,government){
 s.hungerSovereignty.strategy=strategy;s.hungerSovereignty.government=government;
 s.governance.agreements=[{kind:'access',status:'active',participants:['player','cities'],rights:{access:true},siteIds:['city']}];
 if(government==='dominion')s.forces.occupations=[{actorId:'player',siteId:'city'}];
 if(government==='commonwealth'){
  s.campaign.daughters=[{id:'daughter-1',name:'Fern',status:'independent',holdings:['marsh']}];
  s.governance.agreements.push({kind:'daughter-compact',status:'active',participants:['player','daughter-1'],rights:{transit:true},siteIds:['marsh']});
 }
 if(strategy==='cultivation')s.lifeWorld.assets=[{id:'habitat-1',kind:'native_habitat',siteId:'hollow',sourceJobId:'native-work-1',status:'active',serviceSeconds:25,upkeepPaid:1}];
 if(strategy==='parasitism'){s.dominion.regions.city={extraction:.2,serviceBreached:false};s.hungerSovereignty.parasiticTaken.city=12;}
 if(strategy==='migratory'){s.fleet.vessels=[{id:'ship-1',ownerId:'player',controllerId:'player',body:{built:true,capital:200},totals:{passageSpent:5}}];s.mobility.stripped.hollow={consumed:40};}
 if(strategy==='conversion')s.hungerSwarm={territories:[{siteId:'quarry',converted:.2,convertedStock:40,footholdJobId:'front-1'}],jobs:[],losses:[]};
}
function tick(s){s.elapsed+=21;earthObserversTick(s,{},.25);}

test('all 16 pairings get distinct internal accounts only after ecology and political evidence',()=>{
 const texts=new Set();for(const strategy of ['cultivation','parasitism','migratory','conversion'])for(const government of ['unified','dominion','partnership','commonwealth']){
  const s=fixture();policies(s,strategy,government);tick(s);
  const record=earthObserversView(s).bodyRecords.find(r=>r.id===`pair-${strategy}-${government}`);assert.ok(record,`${strategy}-${government}`);texts.add(record.body);assert.ok(record.evidence);assert.ok(record.pairing);
 }assert.equal(texts.size,16);assert.equal(EARTH_OBSERVATIONS.length,25);
});
test('policy labels and funded-but-incomplete services cannot produce success observations',()=>{
 const s=fixture();s.flags.encounter=false;s.hungerSovereignty.strategy='cultivation';s.hungerSovereignty.government='partnership';
 s.hungerServices={jobs:[{id:'service-1',kind:'water',siteId:'city',status:'building',duration:40,progress:20,processed:0,paidUpkeep:0,serviceSeconds:0}]};tick(s);assert.equal(s.earthObservers.records.length,0);
 s.flags.encounter=true;tick(s);assert.ok(!s.earthObservers.records.some(r=>r.id.startsWith('pair-')||r.id==='service-water'));
});
test('microscopic stages stay private and do not produce political observers',()=>{
 const s=fixture();policies(s,'cultivation','partnership');for(const stage of ['frozen','cell','colony','habitat']){s.microbialOrigin={stage};tick(s);assert.equal(s.earthObservers.records.length,0);}
 s.microbialOrigin.stage='tissue';tick(s);assert.ok(s.earthObservers.records.length>0);
});
test('paid delivered civic services produce precise internal receipts, not invented scientist responses',()=>{
 const s=fixture();s.hungerServices={jobs:['carbon','remediation','water'].map((kind,i)=>({id:`service-${i}`,kind,siteId:'city',status:'active',duration:40,progress:40,processed:2+i,paidUpkeep:3,serviceSeconds:25}))};
 for(let i=0;i<3;i++)tick(s);assert.deepEqual(s.earthObservers.records.map(r=>r.id),['service-carbon','service-remediation','service-water']);assert.match(earthObserversPanel(earthObserversView(s)),/metered service/);
});
test('history binds the original deed, deduplicates and does not follow later policy toggles',()=>{
 const s=fixture();policies(s,'conversion','dominion');tick(s);const first=earthObserversView(s).bodyRecords[0];
 s.hungerSovereignty.strategy='cultivation';s.hungerSovereignty.government='partnership';s.hungerSwarm.territories=[];tick(s);assert.deepEqual(earthObserversView(s).bodyRecords[0],first);
 for(let i=0;i<40;i++)tick(s);assert.equal(s.earthObservers.records.filter(r=>r.id===first.id).length,1);
 const before=structuredClone(s);earthObserversView(s);earthObserversPanel(earthObserversView(s));assert.deepEqual(s,before);
});
test('new loss and completed evacuation require real quantities and late reports remain scoped',()=>{
 const s=fixture();s.hungerSwarm={losses:[{siteId:'city',population:3,time:99,jobId:'old'}],jobs:[]};tick(s);assert.ok(!s.earthObservers.records.some(r=>r.id==='resident-loss'));
 s.hungerSwarm.losses.push({siteId:'city',population:2,time:s.elapsed,jobId:'new'});tick(s);assert.ok(s.earthObservers.records.some(r=>r.id==='resident-loss'&&r.amount===2));
 s.hungerResponse={convoys:[{id:'evac-1',sourceId:'city',targetId:'coast',status:'completed',moved:8,endedAt:s.elapsed}]};tick(s);assert.ok(s.earthObservers.records.some(r=>r.id==='paid-evacuation'));
 s.hungerBiosphere={domains:{africa:{surveyedAt:s.elapsed,consumedArea:1200,convertedArea:800,lastChangedAt:s.elapsed}}};tick(s);const row=earthObserversView(s).bodyRecords.find(r=>r.id==='planetary-frontier');assert.equal(row.amount,2000);assert.match(row.body,/Uns urveyed|Unsurveyed/);assert.match(row.body,/must not be reported as dead/);
});
test('restore is bounded strict and creates no historical observations for old saves',()=>{
 const s=fixture();assert.deepEqual(restoreEarthObservers(undefined,s),createEarthObservers(s));policies(s,'cultivation','unified');tick(s);assert.deepEqual(restoreEarthObservers(s.earthObservers,s),s.earthObservers);
 for(const mutate of [r=>r.records.push({...r.records[0]}),r=>r.records[0].time=s.elapsed+1,r=>r.records[0].siteId='not-a-site',r=>r.records[0].extra=true,r=>r.records[0].amount=-1]){const raw=structuredClone(s.earthObservers);mutate(raw);assert.throws(()=>restoreEarthObservers(raw,s),/malformed/);}
 const v=earthObserversView(s);v.bodyRecords[0].relatedName='<script>';v.bodyRecords[0].body='<script>alert(1)</script>';assert.doesNotMatch(earthObserversPanel(v),/<script>/);
});

test('migratory observers recognize completed paid swimming and finite prey, never planned movement',()=>{
 const make=()=>{const s=fixture();policies(s,'migratory','unified');s.fleet.vessels=[];s.mobility.stripped={};
  s.hungerSwarm={territories:[{siteId:'marsh',harvestStock:8,convertedStock:0}],jobs:[],losses:[]};
  s.hungerMarine={passages:[{id:'crossing-1',sourceId:'marsh',targetId:'uplands',status:'delivered',departedAt:40,deliveredAt:100,travelDuration:60,initialFuel:5,fuelRemaining:0,initialCapital:40}]};return s;};
 for(const status of ['delivered','landed','used','unloaded']){const s=make();s.hungerMarine.passages[0].status=status;tick(s);assert.ok(s.earthObservers.records.some(r=>r.id==='pair-migratory-unified'&&r.evidenceId==='crossing-1'&&r.amount===8));}
 for(const mutate of [s=>s.hungerMarine.passages[0].status='preparing',s=>s.hungerMarine.passages[0].status='travelling',s=>s.hungerMarine.passages[0].status='lost',s=>s.hungerMarine.passages[0].fuelRemaining=5,s=>s.hungerMarine.passages[0].deliveredAt=80,s=>s.hungerSwarm.territories[0].harvestStock=0]){const s=make();mutate(s);tick(s);assert.ok(!s.earthObservers.records.some(r=>r.id==='pair-migratory-unified'));}
});

import {earthObserversActionQuote,earthObserversAction} from '../src/earth-observers.js';
test('a selected capability reaches only its named correspondence channel with a dated immutable source',()=>{
 const s=fixture(),payload={observerId:'anika-rao',siteId:'hollow',capabilityId:'feeder'},before=structuredClone(s),q=earthObserversActionQuote(s,'earth-observer-disclose',payload);assert.ok(q.ok,q.reason);assert.deepEqual(s,before);assert.equal(q.channelSiteId,'city');assert.equal(q.count,2);
 assert.ok(earthObserversAction(s,'earth-observer-disclose',payload).ok);assert.deepEqual(s.actors,before.actors);assert.deepEqual(s.campaign,before.campaign);assert.deepEqual(s.sites,before.sites);assert.equal(s.earthObservers.disclosures.length,1);assert.equal(s.earthObservers.disclosures[0].sourceId,'installed:hollow:feeder');assert.deepEqual(restoreEarthObservers(s.earthObservers,s),s.earthObservers);
 assert.equal(earthObserversAction(s,'earth-observer-disclose',payload).ok,false);s.sites.find(t=>t.id==='hollow').organs.feeder=0;assert.equal(s.earthObservers.disclosures[0].count,2);assert.deepEqual(restoreEarthObservers(s.earthObservers,s),s.earthObservers);
});
test('unknown capabilities, dead contact addresses and ended lives cannot acknowledge new correspondence',()=>{
 const p={observerId:'anika-rao',siteId:'hollow',capabilityId:'feeder'};
 for(const mutate of [s=>s.discoveries=[],s=>s.sites.find(t=>t.id==='city').ruined=true,s=>s.sites.find(t=>t.id==='city').population=0,s=>s.sites.find(t=>t.id==='city').health=0,s=>s.ending='quiet',s=>s.sites.find(t=>t.id==='hollow').organs.feeder=0]){const s=fixture();mutate(s);const before=structuredClone(s);assert.equal(earthObserversAction(s,'earth-observer-disclose',p).ok,false);assert.deepEqual(s,before);}
 const s=fixture();for(const payload of [{...p,observerId:'fictional'}, {...p,capabilityId:'invented'}])assert.equal(earthObserversAction(s,'earth-observer-disclose',payload).ok,false);
 const old={version:1,createdAt:s.elapsed,records:[]};assert.deepEqual(restoreEarthObservers(old,s),{...createEarthObservers(s),createdAt:old.createdAt});
 earthObserversAction(s,'earth-observer-disclose',p);for(const mutate of [r=>r.disclosures[0].channelSiteId='coast',r=>r.disclosures[0].count=0,r=>r.disclosures[0].time=s.elapsed+1,r=>r.disclosures.push({...r.disclosures[0]})]){const raw=structuredClone(s.earthObservers);mutate(raw);assert.throws(()=>restoreEarthObservers(raw,s),/malformed/);}
});

import {earthObserversRecordCorrespondence,earthObserversCorrespondenceView,earthObserverWhereabouts,earthObserversValidateStorySources} from '../src/earth-observers.js';
import {createSocietyScenario,societyApi,societyForecast} from './helpers/evolution-society-fixture.js';
import {campaignResidentsTick,campaignResidentsAction} from '../src/campaign-residents.js';
import {transferCivicPopulation} from '../src/institutions.js';
import {evolutionSocietyAction,residentPortraitReservations,residentPortraitReservationEnd,restoreEvolutionSociety} from '../src/evolution-society.js';
function namedDeparture(){const s=createSocietyScenario({pairs:false});s.microbialOrigin.stage='emerged';s.earthObservers=createEarthObservers(s);s.sites.find(t=>t.id==='plateau').owner='combine';prepareScopedCivicAccess(s,'combine',['foundry','plateau']);const hooks={...societyApi,transferPopulation:transferCivicPopulation};assert.ok(earthObserversAction(s,'earth-observer-disclose',{observerId:'lukas-adler',siteId:'foundry',capabilityId:'cortex'}).ok);const poor=societyForecast(s);poor.siteRates.foundry.service=.3;for(let i=0;i<2;i++){s.elapsed+=30;campaignResidentsTick(s,poor,30,hooks);}const result=campaignResidentsAction(s,'life-resident-depart',{organizationId:'shifts',targetId:'plateau'},hooks);assert.ok(result.ok,result.message);return{s,hooks,j:s.campaignResidents.journeys.at(-1)};}
test('personal correspondence identifies existing adults once and keeps dated words after address loss',()=>{
 const s=fixture(),pop=s.sites.reduce((n,t)=>n+t.population,0),p={observerId:'anika-rao',siteId:'hollow',capabilityId:'feeder'};assert.ok(earthObserversAction(s,'earth-observer-disclose',p).ok);assert.equal(s.sites.reduce((n,t)=>n+t.population,0),pop);assert.equal(s.earthObservers.people.length,1);const statement=structuredClone(s.earthObservers.statements[0]);
 s.elapsed++;s.sites.find(t=>t.id==='city').population--;assert.equal(earthObserverWhereabouts(s,'anika-rao').status,'unlocated');earthObserversTick(s,{},1);s.sites.find(t=>t.id==='city').population=180;s.elapsed++;assert.equal(earthObserversAction(s,'earth-observer-disclose',{...p,capabilityId:'collector'}).ok,false);assert.equal(s.earthObservers.people[0].status,'unlocated');assert.deepEqual(s.earthObservers.statements[0],statement);assert.deepEqual(restoreEarthObservers(s.earthObservers,s),s.earthObservers);assert.notEqual(s.earthObservers.people[0].status,'lost','regional change cannot identify an individual death');
});
test('a source-backed regional loss makes the individual unlocated, not automatically consumed or voluntarily incorporated',()=>{
 const s=fixture();s.lifeAccount={receipts:[]};earthObserversAction(s,'earth-observer-disclose',{observerId:'anika-rao',siteId:'hollow',capabilityId:'feeder'});s.elapsed++;s.lifeAccount.receipts.push({sourceSystem:'incorporation',sourceId:'job-1',eventId:'outcome',siteId:'city',at:s.elapsed,people:1,outcome:'converted-living',coercive:true});earthObserversTick(s,{},1);const r=s.earthObservers.people[0];assert.equal(r.status,'unlocated');assert.equal(r.entries.at(-1).sourceId,'job-1');assert.deepEqual(restoreEarthObservers(s.earthObservers,s),s.earthObservers);
});
test('named civic journey positions exclude household places in both allocation orders and move only through paid transport',()=>{
 for(const observerFirst of [true,false]){const {s,hooks,j}=namedDeparture(),person=s.earthObservers.people[0],original=person.siteId,pop=s.sites.reduce((n,t)=>n+t.population,0),spent=s.stats.spent;assert.ok(evolutionSocietyAction(s,'life-society-household',{id:'shift-house',choice:'meet'},hooks).ok);
 const follow=()=>earthObserversAction(s,'earth-observer-follow',{observerId:person.id,journeyId:j.id}),family=()=>evolutionSocietyAction(s,'life-society-household',{id:'shift-house',choice:'follow'},hooks);assert.ok((observerFirst?follow():family()).ok);assert.ok((observerFirst?family():follow()).ok);assert.equal(residentPortraitReservationEnd(s,j.id),3);assert.deepEqual(residentPortraitReservations(s,j.id).map(r=>[r.after,r.count]).sort((a,b)=>a[0]-b[0]),observerFirst?[[0,1],[1,2]]:[[0,2],[2,1]]);assert.equal(person.siteId,original);assert.equal(s.stats.spent,spent);assert.equal(s.sites.reduce((n,t)=>n+t.population,0),pop);assert.deepEqual(restoreEarthObservers(s.earthObservers,s),s.earthObservers);
 s.elapsed+=30;campaignResidentsTick(s,societyForecast(s),30,hooks);earthObserversTick(s,{},30);assert.equal(person.siteId,j.targetId);assert.equal(person.status,'corresponding');assert.equal(s.sites.reduce((n,t)=>n+t.population,0),pop);assert.ok(person.entries.some(e=>e.kind==='arrival'&&e.sourceId===j.id));assert.deepEqual(restoreEarthObservers(s.earthObservers,s),s.earthObservers);
 const raw=structuredClone(s.earthObservers);raw.people[0].journey.after=s.evolutionSociety.households.find(h=>h.id==='shift-house').journey.after;assert.throws(()=>restoreEarthObservers(raw,s),/malformed/);
 }
});
test('cancelled and unavailable departures keep their named position and cannot become an arrival',()=>{
 const {s,hooks,j}=namedDeparture();assert.ok(earthObserversAction(s,'earth-observer-follow',{observerId:'lukas-adler',journeyId:j.id}).ok);assert.ok(campaignResidentsAction(s,'life-resident-end-journey',{organizationId:'shifts',journeyId:j.id},hooks).ok);assert.equal(residentPortraitReservationEnd(s,j.id),1);s.elapsed+=30;earthObserversTick(s,{},30);assert.equal(s.earthObservers.people[0].siteId,'foundry');assert.ok(!s.earthObservers.people[0].entries.some(e=>e.kind==='arrival'));assert.equal(earthObserversAction(s,'earth-observer-follow',{observerId:'lukas-adler',journeyId:j.id}).ok,false);assert.deepEqual(restoreEarthObservers(s.earthObservers,s),s.earthObservers);
});
test('cast views and follow quotes are read-only and migration makes no retrospective identities',()=>{
 const {s,j}=namedDeparture(),before=structuredClone(s);earthObserversCorrespondenceView(s,['lukas-adler'],'','');earthObserversActionQuote(s,'earth-observer-follow',{observerId:'lukas-adler',journeyId:j.id});assert.deepEqual(s,before);const v2={version:2,createdAt:0,records:[],disclosures:[]};const migrated=restoreEarthObservers(v2,s);assert.equal(migrated.version,4);assert.equal(migrated.people.length,0);assert.equal(migrated.statements.length,0);assert.equal(migrated.continuitySince,s.elapsed);
 const raw=structuredClone(s.earthObservers);raw.people[0].mindId='mind-water-house';assert.throws(()=>restoreEarthObservers(raw,s),/malformed/);
});

test('Mateo uses the inhabited harbor office without relocating a previously recorded upland correspondent',()=>{
 const s=fixture();s.sites.find(t=>t.id==='coast').population=120;
 const source={system:'story',id:'le-patagonia-03',siteId:'uplands'},sites=structuredClone(s.sites);
 assert.equal(earthObserversRecordCorrespondence(s,'mateo-vera',source).channelSiteId,'coast');assert.deepEqual(s.sites,sites);
 const old=structuredClone(s.earthObservers),p=old.people.find(p=>p.id==='mateo-vera');
 // A structural compatibility fixture for the earlier authored initial address.
 p.originId=p.siteId=p.entries[0].siteId='uplands';old.statements[0].channelSiteId='uplands';
 assert.deepEqual(restoreEarthObservers(old,s),old,'retain every old whereabouts field');s.earthObservers=restoreEarthObservers(old,s);
 assert.equal(earthObserverWhereabouts(s,'mateo-vera').status,'unlocated');assert.equal(earthObserversRecordCorrespondence(s,'mateo-vera',{...source,id:'le-patagonia-04'}),null,'a live new office cannot revive the old unlocated person');assert.equal(s.earthObservers.people[0].originId,'uplands');
});
