import test from 'node:test';
import assert from 'node:assert/strict';
import {communityHuntLedgerTick,communityHuntBodyLost,communityHuntDigestionQuote,communityHuntHarvest,communityHuntRescueOptions,createCommunityHuntLedger,communityHuntAvailable,communityHuntCapture,communityHuntProcess,communityHuntRelease,communityHuntLivingPopulation,communityHuntHeldMaterial,communityHuntLedgerView,restoreCommunityHuntLedger} from '../src/community-hunt-ledger.js';
import {createLocalHabitat,startLocalHabitat,localHabitatQuote,localHabitatHarvest,restoreLocalHabitat} from '../src/local-habitat.js';
import {createLifeAccount,restoreLifeAccount,lifeAccountView} from '../src/life-account.js';
import {consumeEncounterVisitor,restoreEncounterConsumption} from '../src/encounter-consumption.js';
import {physicalScaleView} from '../src/physical-scale.js';
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
// Explicit authored module boundary, not an earned campaign fixture.
function fixture(){
 const s={elapsed:0,totalGathered:0,exposure:0,flags:{},stats:{gathered:0,spent:0},campaign:{act:1,city:{population:20},cities:[{siteId:'metropolis',population:20}]},microbialOrigin:{stage:'emerged',siteId:'ice',cellular:{metabolism:'mixed',adaptation:null}},sites:[{id:'ice',neighbors:['metropolis'],owned:true,owner:null,health:1,population:0,biomass:100,feedstock:100,organs:{feeder:1}},{id:'metropolis',neighbors:['ice'],owned:false,owner:'cities',health:1,population:20,biomass:0,feedstock:500}],communityHunting:{cases:[]}};
 s.localHabitat=createLocalHabitat(s);startLocalHabitat(s);s.lifeAccount=createLifeAccount(s);return s;
}
function add(s,count=1){const c={id:`community-hunt-${s.communityHunting.cases.length+1}`,communityId:'metropolis',bodySiteId:'ice',count,external:false,outcome:null};s.communityHunting.cases.push(c);return c;}
function capture(s,c){const r=communityHuntCapture(s,{caseId:c.id,communityId:c.communityId,bodySiteId:c.bodySiteId,count:c.count});assert.ok(r.ok,r.message);c.outcome='captured';return r;}
function process(s,c){const r=communityHuntProcess(s,{caseId:c.id});assert.ok(r.ok,r.message);c.outcome='processed';return r;}
function release(s,c){const r=communityHuntRelease(s,{caseId:c.id});assert.ok(r.ok,r.message);if(r.pending){s.elapsed+=30;communityHuntLedgerTick(s,30,{onReleased:(_,record)=>{assert.equal(record.caseId,c.id);c.outcome='released';}});}else c.outcome='released';return {...r,witness:s.communityHuntLedger.records.find(x=>x.caseId===c.id).witness};}
function restore(s){const next=structuredClone(s);next.lifeAccount=restoreLifeAccount(next.lifeAccount,next);next.localHabitat=restoreLocalHabitat(next.localHabitat,next);next.communityHuntLedger=restoreCommunityHuntLedger(next.communityHuntLedger,next);return next;}
const metrics=s=>Object.fromEntries(lifeAccountView(s).groups.flatMap(g=>g.metrics).map(m=>[m.id,m.value]));
const census=s=>s.sites.reduce((n,t)=>n+t.population,0)+communityHuntLivingPopulation(s)+metrics(s).losses;

test('capture debits real source exactly once, retains living people and synchronizes native campaign census',()=>{
 const s=fixture(),c=add(s,3),before=physicalScaleView(s);capture(s,c);
 assert.equal(s.sites[1].population,17);assert.equal(s.campaign.city.population,17);assert.equal(s.campaign.cities[0].population,17);assert.equal(communityHuntLivingPopulation(s),3);assert.equal(census(s),20);
 assert.equal(s.lifeAccount.receipts.length,0);assert.equal(s.localHabitat.gutKg,0);assert.equal(s.sites[0].biomass,100);assert.equal(metrics(s)['captive-living'],3);
 const view=physicalScaleView(s);assert.equal(view.livingMassKg,before.livingMassKg);assert.equal(view.storedFoodKg,before.storedFoodKg);assert.equal(view.communityCaptives,3);assert.equal(communityHuntHeldMaterial(s),0);
 const saved=JSON.stringify(s);assert.equal(communityHuntCapture(s,{caseId:c.id,communityId:c.communityId,bodySiteId:c.bodySiteId,count:3}).ok,false);assert.equal(JSON.stringify(s),saved);assert.deepEqual(restore(s),s);
});
test('processing records one exact death and delivers raw gut input, never immediate usable food',()=>{
 const s=fixture(),c=add(s,2);capture(s,c);s.elapsed=10;process(s,c);
 assert.equal(s.sites[1].population,18);assert.equal(s.lifeAccount.receipts.length,1);assert.equal(s.lifeAccount.receipts[0].sourceId,c.id);assert.equal(s.lifeAccount.receipts[0].people,2);assert.equal(s.lifeAccount.receipts[0].siteId,'ice');assert.equal(metrics(s).losses,2);assert.equal(metrics(s).consumed,2);assert.equal(census(s),20);
 assert.equal(s.localHabitat.gutKg,90);assert.equal(s.localHabitat.communityInputKg,90);assert.equal(s.localHabitat.externalInputKg,0);assert.equal(s.sites[0].biomass,100);assert.equal(s.totalGathered,0);assert.equal(s.stats.gathered,0);assert.equal(s.sites[1].feedstock,500);
 assert.equal(physicalScaleView(s).heldFoodKg,90);assert.equal(communityHuntHeldMaterial(s),0);assert.equal(metrics(s)['community-raw-input'],90);
 const saved=JSON.stringify(s);assert.equal(communityHuntProcess(s,{caseId:c.id}).ok,false);assert.equal(communityHuntRelease(s,{caseId:c.id}).ok,false);assert.equal(JSON.stringify(s),saved);assert.deepEqual(restore(s),s);
 const t=s.sites[0],q=localHabitatQuote(s,t,0);localHabitatHarvest(s,t,q,.25);assert.ok(s.localHabitat.gutKg<90);assert.ok(t.biomass>100);assert.ok(s.localHabitat.wasteKg>0);close(s.localHabitat.communityInputKg,s.localHabitat.assimilatedKg+s.localHabitat.wasteKg+s.localHabitat.gutKg);assert.equal(t.feedstock,100);assert.deepEqual(restore(s),s);
});
test('release returns real residents and an alive witness without death, food or repeat refunds',()=>{
 const s=fixture(),c=add(s,2);capture(s,c);s.elapsed=5;const r=release(s,c);
 assert.equal(s.sites[1].population,20);assert.equal(s.campaign.city.population,20);assert.equal(communityHuntLivingPopulation(s),0);assert.equal(metrics(s).losses,0);assert.equal(s.localHabitat.gutKg,0);assert.equal(s.lifeAccount.receipts.length,0);assert.equal(r.witness.alive,true);assert.equal(r.witness.people,2);assert.equal(r.witness.bodySiteId,'ice');assert.equal(census(s),20);
 const saved=JSON.stringify(s);assert.equal(communityHuntRelease(s,{caseId:c.id}).ok,false);assert.equal(communityHuntProcess(s,{caseId:c.id}).ok,false);assert.equal(JSON.stringify(s),saved);assert.deepEqual(restore(s),s);
});
test('repeated cases keep distinct outcomes and cannot reuse a consumed or released case',()=>{
 const s=fixture();for(let n=0;n<6;n++){const c=add(s,2);s.elapsed++;capture(s,c);s.elapsed++;if(n%2)release(s,c);else process(s,c);assert.equal(census(s),20);}
 assert.equal(s.sites[1].population,14);assert.equal(s.lifeAccount.receipts.length,3);assert.equal(new Set(s.lifeAccount.receipts.map(r=>r.sourceId)).size,3);assert.equal(s.localHabitat.communityInputKg,270);assert.equal(communityHuntLedgerView(s).released,6);assert.deepEqual(restore(s),s);
});
test('availability excludes named households, incorporation, loading transport and settlement cohorts',()=>{
 const s=fixture();s.sites[1].population=10;s.evolutionSociety={households:[{siteId:'metropolis',status:'home'}]};s.hungerIncorporation={jobs:[],batches:[{siteId:'metropolis',status:'supported',count:2}]};s.regionalTransport={orders:[{fromId:'site:metropolis',loading:{people:3}}]};s.settlements={cohorts:[{siteId:'metropolis',location:'site',count:2}]};
 assert.equal(communityHuntAvailable(s,'metropolis'),1);const c=add(s,2),before=JSON.stringify(s);assert.equal(communityHuntCapture(s,{caseId:c.id,...c}).ok,false);assert.equal(JSON.stringify(s),before);
 c.count=1;capture(s,c);assert.equal(communityHuntAvailable(s,'metropolis'),0);const second=add(s),saved=JSON.stringify(s);assert.equal(communityHuntCapture(s,{caseId:second.id,...second}).ok,false);assert.equal(JSON.stringify(s),saved);
});
test('empty source and malformed counts fail without creating a ledger',()=>{
 for(const count of [0,-1,.5,4,NaN]){const s=fixture(),c=add(s,count),saved=JSON.stringify(s);assert.equal(communityHuntCapture(s,{caseId:c.id,...c}).ok,false);assert.equal(JSON.stringify(s),saved);assert.equal(Object.hasOwn(s,'communityHuntLedger'),false);}
 const s=fixture();s.sites[1].population=0;const c=add(s);assert.equal(communityHuntAvailable(s,'metropolis'),0);assert.equal(communityHuntCapture(s,{caseId:c.id,...c}).ok,false);
});
test('lost body never erases held people and explicit release rescues them alive',()=>{
 const s=fixture(),c=add(s,2);capture(s,c);s.sites[0].owned=false;s.sites[0].ruined=true;s.sites[0].health=0;
 assert.equal(communityHuntProcess(s,{caseId:c.id}).ok,false);assert.equal(communityHuntLivingPopulation(s),2);assert.equal(communityHuntLedgerView(s).records[0].stranded,true);assert.deepEqual(restore(s),s);release(s,c);assert.equal(s.sites[1].population,20);assert.equal(metrics(s).losses,0);assert.deepEqual(restore(s),s);
});
test('destroyed home and holder allow local escape into the actual existing census, never free food',()=>{
 const s=fixture(),c=add(s);capture(s,c);s.sites[0].ruined=true;s.sites[1].ruined=true;release(s,c);assert.equal(s.sites[0].population,1);assert.equal(s.sites[1].population,19);assert.equal(communityHuntLivingPopulation(s),0);assert.equal(metrics(s).losses,0);assert.equal(s.localHabitat.gutKg,0);assert.equal(s.communityHuntLedger.records[0].releaseDestinationId,'ice');assert.deepEqual(restore(s),s);
});
test('missing digestive holder and rejected death receipts are atomic',()=>{
 const s=fixture(),c=add(s);capture(s,c);const h=s.localHabitat;s.localHabitat.started=false;let before=JSON.stringify(s);assert.equal(communityHuntProcess(s,{caseId:c.id}).ok,false);assert.equal(JSON.stringify(s),before);s.localHabitat=h;s.localHabitat.started=true;
 s.lifeAccount.recordingStartedAt=50;before=JSON.stringify(s);assert.equal(communityHuntProcess(s,{caseId:c.id}).ok,false);assert.equal(JSON.stringify(s),before);assert.equal(s.communityHuntLedger.records[0].remaining,1);
});
test('the unique first visitor keeps its exact independent receipt and 45 kg input across community meals',()=>{
 const s=fixture();assert.ok(consumeEncounterVisitor(s,s.sites[0]).ok);const visitor=structuredClone(s.encounterConsumption),event=structuredClone(s.lifeAccount.receipts[0]);const c=add(s,3);capture(s,c);process(s,c);
 assert.equal(s.localHabitat.externalInputKg,45);assert.equal(s.localHabitat.communityInputKg,135);assert.equal(s.localHabitat.gutKg,180);assert.deepEqual(s.lifeAccount.receipts[0],event);assert.deepEqual(restoreEncounterConsumption(s.encounterConsumption,s),visitor);assert.equal(metrics(s).consumed,4);assert.equal(s.lifeAccount.receipts.length,2);assert.deepEqual(restore(s),s);
});
test('restore rejects changed counts, duplicated receipts, unsupported source input and mismatched core outcomes',()=>{
 const s=fixture(),c=add(s,2);capture(s,c);process(s,c);
 const mutate=[x=>x.communityHuntLedger.records.push(structuredClone(x.communityHuntLedger.records[0])),x=>x.communityHuntLedger.records[0].count++,x=>x.communityHuntLedger.records[0].rawInputKg++,x=>x.communityHuntLedger.records[0].resolvedAt++,x=>x.communityHuntLedger.records[0].communityId='ice',x=>x.lifeAccount.receipts=[],x=>x.lifeAccount.receipts[0].people++,x=>x.communityHunting.cases[0].outcome='captured',x=>x.communityHunting.cases[0].external=true,x=>x.localHabitat.communityInputKg+=45,x=>delete x.communityHuntLedger,x=>delete x.localHabitat.communityInputKg];
 for(const change of mutate){const branch=structuredClone(s);change(branch);assert.throws(()=>restoreCommunityHuntLedger(branch.communityHuntLedger,branch));}
 const released=fixture(),r=add(released);capture(released,r);release(released,r);released.communityHuntLedger.records[0].witness.alive=false;assert.throws(()=>restoreCommunityHuntLedger(released.communityHuntLedger,released));
});
test('absent optional ledgers and original local save shapes stay absent with no invented history',()=>{
 const s=fixture(),keys=Object.keys(s.localHabitat);assert.equal(restoreCommunityHuntLedger(undefined,s),undefined);assert.deepEqual(Object.keys(restoreLocalHabitat(s.localHabitat,s)),keys);assert.equal(Object.hasOwn(s.localHabitat,'communityInputKg'),false);assert.deepEqual(restoreCommunityHuntLedger(createCommunityHuntLedger(),s),{version:1,records:[]});
 s.communityHunting.cases.push({id:'community-hunt-legacy-first',external:true,outcome:'processed'});assert.equal(restoreCommunityHuntLedger(undefined,s),undefined);
});

test('release walks a native route, remains alive in transit and arrives once after reopen',()=>{
 const s=fixture(),c=add(s,2);capture(s,c);const releaseResult=communityHuntRelease(s,{caseId:c.id});assert.equal(releaseResult.pending,true);assert.equal(s.sites[1].population,18);assert.equal(communityHuntLivingPopulation(s),2);
 assert.equal(communityHuntProcess(s,{caseId:c.id}).ok,false);assert.equal(communityHuntRelease(s,{caseId:c.id}).ok,false);s.elapsed+=15;communityHuntLedgerTick(s,15);assert.equal(s.communityHuntLedger.records[0].returnJourney.progress,15);assert.deepEqual(restore(s),s);
 const reopened=restore(s);let arrivals=0;const api={onReleased:(_,r)=>{arrivals++;reopened.communityHunting.cases.find(c=>c.id===r.caseId).outcome='released';}};
 communityHuntLedgerTick(reopened,15,api);assert.equal(arrivals,0,'same elapsed tick cannot move twice');reopened.elapsed+=15;communityHuntLedgerTick(reopened,15,api);assert.equal(arrivals,1);assert.equal(reopened.sites[1].population,20);assert.equal(communityHuntLivingPopulation(reopened),0);assert.deepEqual(restore(reopened),reopened);reopened.elapsed++;communityHuntLedgerTick(reopened,1,api);assert.equal(arrivals,1);
});
test('destroyed source routes survivors to a real alternative without inventing home residents',()=>{
 const s=fixture(),c=add(s,3);s.sites.push({id:'refuge',name:'Refuge',neighbors:['ice'],owned:false,owner:'cities',ruined:false,population:4});s.sites[0].neighbors.push('refuge');capture(s,c);s.sites[1].ruined=true;s.sites[0].ruined=true;s.sites[0].owned=false;
 const q=communityHuntRescueOptions(s,c.id);assert.equal(q[0].siteId,'refuge');let observed=0;assert.equal(communityHuntRelease(s,{caseId:c.id,destinationId:'refuge'}).pending,true);assert.equal(s.sites[2].population,4);assert.equal(communityHuntLivingPopulation(s),3);assert.deepEqual(restore(s),s);
 s.elapsed+=30;communityHuntLedgerTick(s,30,{onReleased:()=>{observed++;c.outcome='released';}});assert.equal(observed,1);assert.equal(s.sites[2].population,7);assert.equal(s.sites[1].population,17);assert.equal(s.lifeAccount.receipts.length,0);assert.equal(s.totalGathered,0);assert.deepEqual(restore(s),s);assert.equal(communityHuntBodyLost(s,'ice'),0);
});
test('interrupted rescue keeps exact people and permits local escape at last reached endpoint',()=>{
 const s=fixture(),c=add(s);capture(s,c);assert.equal(communityHuntRelease(s,{caseId:c.id}).pending,true);s.elapsed+=5;communityHuntLedgerTick(s,5);s.sites[1].ruined=true;s.elapsed+=1;communityHuntLedgerTick(s,1);const r=s.communityHuntLedger.records[0];assert.equal(r.returnJourney.status,'blocked');assert.deepEqual(restore(s),s);
 const result=communityHuntRelease(s,{caseId:c.id});assert.ok(result.ok,result.message);assert.ok(!result.pending);c.outcome='released';assert.equal(s.sites[0].population,1);assert.equal(s.sites[1].population,19);assert.equal(r.returnJourney.status,'escaped');assert.deepEqual(restore(s),s);assert.equal(s.localHabitat.gutKg,0);
});
test('non-origin processing has its own actual gut sharing the native gathering capacity, not free food',()=>{
 const s=fixture();s.sites.push({id:'other',owned:true,owner:null,health:1,population:0,biomass:7,feedstock:20,organs:{feeder:1}});const c=add(s,2);c.bodySiteId='other';capture(s,c);process(s,c);const t=s.sites[2],h=s.communityHuntLedger.digestion[0];assert.equal(s.localHabitat.gutKg,0);assert.equal(h.gutKg,90);assert.equal(t.biomass,7);assert.equal(communityHuntHeldMaterial(s),90);assert.equal(physicalScaleView(s).heldFoodKg,90);assert.deepEqual(restore(s),s);
 const off=communityHuntDigestionQuote(s,t,0,1);communityHuntHarvest(s,t,off,1);assert.equal(h.gutKg,90);const q=communityHuntDigestionQuote(s,t,2,1);assert.equal(q.extractionKgPerSecond,0);communityHuntHarvest(s,t,q,1);close(h.gutKg,88);close(h.assimilatedKg,1.66);close(h.wasteKg,.34);close(t.biomass,8.66);assert.equal(t.feedstock,20);assert.equal(s.sites[0].biomass,100);assert.deepEqual(restore(s),s);
 const tail=communityHuntDigestionQuote(s,t,100,1);assert.equal(tail.digestionKgPerSecond,88);assert.equal(tail.extractionKgPerSecond,12);communityHuntHarvest(s,t,tail,1);assert.equal(t.feedstock,8);assert.equal(h.gutKg,0);close(h.inputKg,h.assimilatedKg+h.wasteKg);assert.deepEqual(restore(s),s);
});
test('sleeping remote feeding anatomy cannot process and body loss records raw material once',()=>{
 const s=fixture();s.sites.push({id:'other',owned:true,health:1,population:0,biomass:7,feedstock:0,organs:{feeder:1}});const c=add(s);c.bodySiteId='other';capture(s,c);s.distributedBody={sleepers:[{siteId:'other',organId:'feeder',amount:1}]};const before=JSON.stringify(s);assert.equal(communityHuntProcess(s,{caseId:c.id}).ok,false);assert.equal(JSON.stringify(s),before);s.distributedBody.sleepers=[];process(s,c);const t=s.sites[2],h=s.communityHuntLedger.digestion[0];communityHuntHarvest(s,t,communityHuntDigestionQuote(s,t,1,1),1);const gut=h.gutKg;
 communityHuntBodyLost(s,'other');assert.equal(h.gutKg,0);assert.equal(h.lostKg,gut);assert.equal(s.stats.lost,gut);communityHuntBodyLost(s,'other');assert.equal(s.stats.lost,gut);assert.equal(communityHuntHeldMaterial(s),0);assert.equal(s.lifeAccount.receipts.length,1);assert.deepEqual(restore(s),s);
});
test('remote material and return journey save tampering fails closed',()=>{
 const s=fixture();s.sites.push({id:'other',owned:true,health:1,population:0,biomass:0,feedstock:0,organs:{feeder:1}});const c=add(s);c.bodySiteId='other';capture(s,c);process(s,c);
 for(const mutate of [x=>x.communityHuntLedger.digestion[0].gutKg++,x=>x.communityHuntLedger.digestion[0].siteId='ice',x=>x.communityHuntLedger.digestion=[],x=>x.communityHuntLedger.digestion.push(structuredClone(x.communityHuntLedger.digestion[0])),x=>x.communityHuntLedger.records[0].bodySiteId='ice']){const raw=structuredClone(s);mutate(raw);assert.throws(()=>restore(raw));}
 const r=fixture(),rc=add(r);capture(r,rc);communityHuntRelease(r,{caseId:rc.id});for(const mutate of [x=>x.communityHuntLedger.records[0].returnJourney.edgeIndex=3,x=>x.communityHuntLedger.records[0].returnJourney.progress=30,x=>x.communityHuntLedger.records[0].returnJourney.destinationId='none',x=>x.communityHuntLedger.records[0].returnJourney.status='arrived']){const raw=structuredClone(r);mutate(raw);assert.throws(()=>restore(raw));}
});
test('long history projection is bounded, read-only and retains live actionable cohorts',()=>{
 const s=fixture();s.communityHuntLedger=createCommunityHuntLedger();for(let i=0;i<8191;i++){const id=`community-hunt-${i+1}`,c={id,communityId:'metropolis',bodySiteId:'ice',count:1,external:false,outcome:'released'};s.communityHunting.cases.push(c);s.communityHuntLedger.records.push({caseId:id,communityId:'metropolis',bodySiteId:'ice',count:1,remaining:0,processed:0,released:1,state:'released',capturedAt:i,resolvedAt:i,rawInputKg:0,witness:{communityId:'metropolis',bodySiteId:'ice',people:1,at:i,alive:true}});}s.elapsed=8192;const c=add(s);capture(s,c);const before=JSON.stringify(s),v=communityHuntLedgerView(s);assert.equal(v.totalRecords,8192);assert.equal(v.records.length,65);assert.equal(v.omittedRecords,8127);assert.equal(v.livingCaptives,1);assert.ok(v.records.some(r=>r.caseId===c.id&&r.remaining===1));assert.equal(JSON.stringify(s),before);assert.equal(communityHuntAvailable(s,'metropolis'),0);assert.deepEqual(restore(s),s);
});

test('A37 destroyed holding body frees survivors locally before extinction can stop native time',()=>{const s=fixture(),c=add(s,2);capture(s,c);let count=0;communityHuntBodyLost(s,'ice',{onReleased:(_,r)=>{count++;c.outcome='released';}});s.sites[0].owned=false;s.sites[0].ruined=true;s.sites[0].health=0;s.ending={kind:'extinction'};assert.equal(count,1);assert.equal(communityHuntLivingPopulation(s),0);assert.equal(s.sites[0].population,2);assert.equal(s.sites[1].population,18);assert.equal(s.lifeAccount.receipts.length,0);assert.deepEqual(restore(s),s);assert.equal(communityHuntBodyLost(s,'ice'),0);});
test('sleeping the sole feeder cannot expose raw gut as extra protected terrain allowance',()=>{const s=fixture();s.sites.push({id:'other',owned:true,health:1,population:0,biomass:0,feedstock:100,organs:{feeder:1,refinery:1}});const c=add(s);c.bodySiteId='other';capture(s,c);process(s,c);s.distributedBody={sleepers:[{siteId:'other',organId:'feeder',amount:1}]};assert.equal(communityHuntDigestionQuote(s,s.sites[2],100,1),null);assert.equal(communityHuntHeldMaterial(s),45);});
