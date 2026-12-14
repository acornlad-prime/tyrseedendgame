import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/engine.js';
import {hungerSwarmPreparationOffers,hungerSwarmView} from '../src/hunger-swarm.js';
import {planetaryNamedPreparation,planetaryExistingCapture} from '../src/planetary-named-preparation.js';
import {planetaryNamedPreparationPanel} from '../src/planetary-named-preparation-ui.js';
import {planetaryInvasionPanel} from '../src/planetary-invasion-ui.js';

// Authored read-only scenarios, not earned continuations. No native time,
// population, construction or decisions are awarded by the tested readers.
function fixture(){
 const s=createGame('hollow',{initializeLife:false,initializeMicrobial:false});
 s.event=null;s.lifeStory.pending=null;s.campaign.act=4;s.hungerSovereignty.strategy='conversion';
 const t=s.sites.find(t=>t.id==='shield');Object.assign(t,{owned:true,discovered:true,ruined:false,owner:null,health:1,biomass:1000,population:2,industry:0});s.selectedSite=t.id;
 s.planetaryMetabolism={nodes:{},shipments:[],reservations:[{id:'authored-garrison',status:'reserved',garrisonSiteId:t.id,sourceTheaterId:'na_canada',garrisonReturnAt:null,garrisonArrivalAt:s.elapsed,defenseKg:1e6,fuelKg:1000}]};
 return {s,t};
}
const organApi={bodyPlanOrganQuote:(_s,id)=>({cost:id==='feeder'?18:55,disabledReason:''})};
const plan=(s,api=organApi)=>planetaryNamedPreparation(s,'shield',api);
const job=(kind,extra={})=>({id:'paid-'+kind,siteId:'shield',kind,status:'building',cost:kind==='foothold'?70:2880,duration:kind==='foothold'?60:725,progress:12,ownerAtStart:null,occupationAt:null,populationAtStart:2,...extra});

test('Manitoba preparation exposes the actual later 2.88 t decision before a generic 1 t delivery',()=>{
 const {s}=fixture(),before=structuredClone(s),p=plan(s),html=planetaryNamedPreparationPanel(p,'na_canada');
 assert.deepEqual(p.steps.map(s=>s.costKg),[18,55,70]);assert.equal(p.action.costKg,2880);assert.equal(p.action.duration,725);
 assert.equal(p.knownCostKg,3023);assert.equal(p.additionalMaterialKg,2023);assert.deepEqual(p.unknownCosts,[]);
 assert.match(html,/2.88 t/);assert.match(html,/prices cover material/);assert.match(html,/Incoming cargo is counted when it arrives/);
 assert.match(html,/data-plan-key="build:feeder"/);assert.match(html,/data-plan-key="build:cortex"/);assert.match(html,/data-section="hunger-unification"/);
 assert.doesNotMatch(html,/data-action=/);assert.deepEqual(s,before);
});

test('bounded native offers are identical to current native controls, including refusal reasons',()=>{
 const {s,t}=fixture();
 for(const edit of [()=>{},()=>{t.organs.feeder=1;},()=>{t.organs.cortex=1;},()=>{s.event={id:'pending'};}]){
  edit();const before=structuredClone(s),offers=hungerSwarmPreparationOffers(s,t.id),native=hungerSwarmView(s).options;
  for(const offer of offers){const original=native.find(o=>o.kind===offer.kind);for(const key of ['cost','duration','disabledReason'])assert.deepEqual(offer[key],original[key],key);}
  assert.deepEqual(s,before);
 }
 t.discovered=false;assert.deepEqual(hungerSwarmPreparationOffers(s,t.id),[]);assert.equal(plan(s),null);
});

test('installed alternatives, sleeping tissue, paid projects and native foothold work are not bought twice',()=>{
 const {s,t}=fixture();t.organs.reef=1;t.organs.relay=1;
 let p=plan(s);assert.deepEqual(p.steps.slice(0,2).map(s=>s.status),['installed','installed']);assert.deepEqual(p.steps.slice(0,2).map(s=>s.costKg),[0,0]);
 s.distributedBody.sleepers.push({siteId:t.id,organId:'relay',amount:1});p=plan(s);assert.equal(p.steps[1].status,'retained');assert.equal(p.steps[1].costKg,0);assert.match(p.steps[1].reason,/asleep/);
 t.organs.reef=0;t.organs.relay=0;
 s.projects.push({id:'paid-feeder',siteId:t.id,kind:'build',target:'feeder',cost:18,duration:14,progress:7,blockedReason:'Local power is unavailable.'});
 s.livingBodyNetwork.jobs.push({id:'paid-molt',siteId:t.id,status:'building',target:'cortex',fromOrganId:'collector',cost:55,duration:30,progress:5});
 s.hungerSwarm.jobs.push(job('foothold'));const before=structuredClone(s);p=plan(s);
 assert.deepEqual(p.steps.map(s=>s.status),['building','building','building']);assert.deepEqual(p.steps.map(s=>s.costKg),[0,0,0]);assert.equal(p.knownCostKg,2880);
 const html=planetaryNamedPreparationPanel(p,'na_canada');assert.match(html,/Already paid · work pending/);assert.match(html,/7 of 14 work seconds/);assert.match(html,/Local power is unavailable/);assert.doesNotMatch(html,/data-plan-key="build:/);assert.deepEqual(s,before);
});

test('foothold installed, suspended, lost and later decision pending retain their distinct owners',()=>{
 const {s,t}=fixture();t.organs.feeder=1;t.organs.cortex=1;
 s.hungerSwarm.jobs.push(job('foothold',{status:'complete',progress:60}));s.hungerSwarm.territories.push({siteId:t.id,footholdJobId:'paid-foothold',status:'active',reason:''});
 let p=plan(s);assert.equal(p.steps[2].status,'installed');assert.equal(p.steps[2].costKg,0);
 s.hungerSwarm.territories[0].status='suspended';s.hungerSwarm.territories[0].reason='Local upkeep is not supplied.';p=plan(s);assert.equal(p.steps[2].status,'retained');assert.equal(p.steps[2].costKg,0);assert.match(p.steps[2].reason,/upkeep/);
 s.hungerSwarm.territories[0].status='lost';p=plan(s);assert.equal(p.steps[2].status,'missing');assert.equal(p.steps[2].costKg,70);
 s.hungerSwarm.jobs.push(job('assimilate'));p=plan(s);assert.equal(p.action.status,'building');assert.equal(p.action.costKg,0);assert.equal(p.action.jobs[0].costKg,2880);assert.equal(p.knownCostKg,70);
});

test('unavailable quotes and non-arrived or returning supply never become free or arrived material',()=>{
 const {s}=fixture();s.planetaryMetabolism.shipments=[{id:'incoming',siteId:'shield',fromId:'na_canada',kind:'native-body-supply',status:'travelling',amountKg:3000,loadedKg:1000,returning:false},{id:'return',siteId:'shield',fromId:'na_canada',kind:'native-body-supply',status:'travelling',amountKg:5000,loadedKg:5000,returning:true},{id:'old',siteId:'shield',kind:'native-body-supply',status:'delivered',amountKg:1000}];
 let p=plan(s,{});assert.deepEqual(p.steps.slice(0,2).map(s=>s.costKg),[null,null]);assert.equal(p.knownCostKg,2950);assert.equal(p.additionalMaterialKg,1950);assert.equal(p.reserveKg,1000);assert.equal(p.deliveries.length,2);
 const html=planetaryNamedPreparationPanel(p,'na_canada',{deliveryAvailable:false});assert.match(html,/Meet those prerequisites to see the remaining prices/);assert.match(html,/invasion-shipment-incoming/);assert.match(html,/invasion-shipment-return/);assert.match(html,/it will not fund this site/);assert.doesNotMatch(html,/data-invasion-prepare=/);
 s.hungerSwarm=null;p=plan(s,{});assert.equal(p.steps[2].costKg,null);assert.equal(p.action.costKg,null);assert.equal(p.unknownCosts.length,4);
});

test('discovery, foreign ownership, lost command and unsupplied or travelling access expose no private preparation',()=>{
 for(const edit of [({t})=>{t.discovered=false;},({t})=>{t.owned=false;t.owner='directorate';},({t})=>{t.owner='sibling';},({t})=>{t.owner='mother';},({t})=>{t.ruined=true;},({t})=>{t.health=0;},({s})=>{s.planetaryMetabolism.reservations[0].fuelKg=0;},({s})=>{s.planetaryMetabolism.reservations[0].garrisonArrivalAt=s.elapsed+60;},({s})=>{s.planetaryMetabolism.reservations[0].garrisonReturnAt=s.elapsed+60;}]){
  const f=fixture();edit(f);let calls=0;const before=structuredClone(f.s);
  assert.equal(plan(f.s,{bodyPlanOrganQuote:()=>{calls++;return {cost:18};}}),null);assert.equal(calls,0);assert.deepEqual(f.s,before);
 }
 const {s}=fixture();assert.equal(plan(s,{...organApi,authorityReason:()=> 'Command is disconnected.'}),null);assert.equal(plan(s,{...organApi,nativeTargetVisible:()=>false}),null);
});

const op=(extra={})=>({id:'paid-roundup',kind:'roundup',status:'deploying',sourceTheaterId:'na_canada',targetTheaterId:'na_canada',strongholdSiteId:'shield',sourceDomainId:null,peopleSource:'population',requestedPeople:10,capturedPeople:0,initialMassKg:2000,lostKg:0,fuelSpentKg:0,...extra});
function view(operations=[]){
 const capacity={population:{people:40},displaced:{people:5}};
 const t={id:'na_canada',name:'Canada',domainId:'north_america',tissueKg:1e6,reserveKg:10000,fuelKg:10000,roles:{defense:10000},areaKm2:100,controlledAreaKm2:100,population:40,availablePopulation:40,displaced:5,captured:0,captureCapacity:capacity,namedSites:[{siteId:'shield',name:'Manitoba',discovered:true,controlled:true,population:12,availablePopulation:10,displaced:5,captured:0,feedstockKg:90000,protectedPopulation:2,captureCapacity:capacity,householdCaptures:[{householdId:'house',memberIds:['elder','younger'],people:2,ok:true}],garrison:{reservationId:'g',arrived:true,supplied:true,defenseKg:1000,fuelKg:1000}}],nativeRemainder:{domainId:'north_america',population:40,availablePopulation:40,displaced:5,captured:0,captureCapacity:capacity},siteSupplyTargets:[{siteId:'shield',nativeReserveKg:1000,payload:{amountKg:1000},quote:{ok:true}}]};
 return {active:true,visible:true,theaters:[t],operations,profiles:[],roles:[],links:[],shipments:[],sources:[],fronts:[],capabilities:[],totals:{},news:[]};
}
const formIds=html=>[...html.matchAll(/data-invasion-form-id="([^"]+)"/g)].map(m=>m[1]);

test('capture matching follows native source-wide ownership for every live status and no terminal duty',()=>{
 for(const status of ['deploying','fighting','custody','returning']){
  const existing=op({status,peopleSource:'displaced'});assert.equal(planetaryExistingCapture([existing],'na_canada',{siteId:'shield'}),existing);assert.equal(planetaryExistingCapture([existing],'na_canada',{}),null);assert.equal(planetaryExistingCapture([existing],'na_canada',{siteId:'another'}),null);
 }
 for(const status of ['won','withdrawn','defeated'])assert.equal(planetaryExistingCapture([op({status})],'na_canada',{siteId:'shield'}),null);
 const shared=op({strongholdSiteId:null,sourceDomainId:'north_america',targetTheaterId:'na_east'});assert.equal(planetaryExistingCapture([shared],'na_canada',{sourceDomainId:'north_america'}),shared);assert.equal(planetaryExistingCapture([shared],'na_canada',{}),null);
});

test('existing named duty replaces both generic and household duplicate reviews with its exact operation link',()=>{
 for(const status of ['deploying','fighting','custody','returning']){
  const v=view([op({status})]),before=structuredClone(v),html=planetaryInvasionPanel(v),ids=formIds(html);
  assert(!ids.some(id=>id.startsWith('roundup-named-shield-')||id==='household-capture-house'));assert(ids.includes('roundup-na_canada-population'));assert(ids.includes('roundup-remainder-na_canada-displaced'));
  assert.match(html,/data-invasion-open="na_canada" data-section="invasion-operation-paid-roundup"/);assert.match(html,/One duty already covers this source/);assert.deepEqual(v,before);
 }
 const ids=formIds(planetaryInvasionPanel(view()));assert(ids.includes('household-capture-house'));assert(ids.includes('roundup-named-shield-population'));assert(ids.includes('roundup-named-shield-displaced'));
});

test('regional duty links to its actual other theater without blocking named or coarse capture',()=>{
 const v=view([op({sourceDomainId:'north_america',strongholdSiteId:null,sourceTheaterId:'na_east',targetTheaterId:'na_east'})]),html=planetaryInvasionPanel(v),ids=formIds(html);
 assert(!ids.some(id=>id.startsWith('roundup-remainder-na_canada-')));assert(ids.includes('roundup-named-shield-population'));assert(ids.includes('roundup-na_canada-displaced'));
 assert.match(html,/data-invasion-open="na_east" data-section="invasion-operation-paid-roundup"/);
 v.operations=[op({strongholdSiteId:null})];const coarseIds=formIds(planetaryInvasionPanel(v));assert(!coarseIds.includes('roundup-na_canada-population'));assert(coarseIds.includes('roundup-named-shield-population'));
});

test('integrated named checklist retains current delivery form, native decision pointers and explicit processing',()=>{
 const {s}=fixture(),v=view([op({status:'custody',capturedPeople:10})]),site=v.theaters[0].namedSites[0];site.nativePreparation=plan(s);site.captured=10;
 const html=planetaryInvasionPanel(v),ids=formIds(html);assert.match(html,/Prepare this body/);assert.match(html,/2.88 t/);assert(ids.includes('native-supply-shield'));assert(ids.includes('process-named-shield'));assert(!ids.includes('roundup-named-shield-population'));
});
