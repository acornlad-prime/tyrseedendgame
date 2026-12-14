import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {planetaryCognitionAttention,planetaryCognitionAttentionDemand} from '../src/planetary-cognition.js';
import {planetaryTheaterDefinition} from '../src/planetary-theater-content.js';
const A='eu_atlantic',B='eu_central',D=planetaryTheaterDefinition(A).domainId;
function fixture(){return {elapsed:100,sites:[{id:'icevault',feedstock:100}],planetaryMetabolism:{nodes:{[A]:{theaterId:A,roles:{assault:200000,infiltration:100000,defense:300000,feeding:400000,freight:200000,synapse:100000},fuelKg:100000,operatingFactor:1,commitment:'expand',standingHarvest:{enabled:true,limitKg:100,processedKg:0,sourceSiteId:null,sourceDomainId:null},broods:[]}},links:[],shipments:[],reservations:[],imports:[]},planetaryTheaters:{theaters:{[A]:{id:A,domainId:D,stockKg:1000,controlledAreaKm2:1}},nativeRemainders:{}},hungerDomains:{domains:{[D]:{stock:1000,population:0}},jobs:[]},planetaryCognition:{plans:[],focus:{}},planetaryWar:{formations:[],assaults:[],observations:[],accounts:{}}};}
const api={planetaryNeuralMeldStatus:()=>({nodes:[]}),planetaryMetabolismOperationalArteries:()=>[]};
function allocation(s){return planetaryCognitionAttention(s,{capacity:0,used:planetaryCognitionAttentionDemand(s,api)},api);}
function body(s){return allocation(s).nodeFactors[A];}
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-9*Math.max(1,Math.abs(a),Math.abs(b)),`${a} != ${b}`);

test('disabled, fully processed and native completion-tolerance orders idle without spending or changing guards',()=>{
 for(const order of [{enabled:false,limitKg:100,processedKg:100},{enabled:true,limitKg:100,processedKg:100},{enabled:true,limitKg:1e14,processedKg:1e14-1}]){const s=fixture(),r=s.planetaryMetabolism.nodes[A];Object.assign(r.standingHarvest,order);s.planetaryTheaters.theaters[A].stockKg=.47;const before=JSON.stringify(s),q=body(s);assert.equal(q.activeKg,0);assert.equal(q.combatActiveKg,0);assert.equal(q.workloadIdle,true);assert.match(q.workloadReason,/idle/);assert.match(q.workloadReason,/Guards and maintenance remain/);assert.equal(q.attentionDemand,.1);assert.equal(JSON.stringify(s),before);}
});

test('unfinished selected source stays charged despite zero local supply, control or completed throughput',()=>{
 const s=fixture(),r=s.planetaryMetabolism.nodes[A],before=body(s);r.fuelKg=0;r.operatingFactor=0;r.processingRateKgPerSecond=0;s.planetaryTheaters.theaters[A].controlledAreaKm2=0;const q=body(s);assert.equal(q.activeKg,before.activeKg);assert.equal(q.attentionDemand,before.attentionDemand);assert.equal(q.workloadTargets[0].remainingKg,100);assert.match(q.workloadReason,/geographic source/);
});

test('named source exhaustion or missing identity never falls through to the large geographic pool',()=>{
 const s=fixture(),r=s.planetaryMetabolism.nodes[A];r.standingHarvest.sourceSiteId='icevault';s.sites[0].feedstock=0;assert.equal(body(s).workloadIdle,true);s.sites[0].feedstock=10;r.fuelKg=0;assert.equal(body(s).harvestActive,true);assert.equal(body(s).workloadTargets[0].sourceKind,'named');assert.equal(body(s).workloadTargets[0].remainingKg,10);r.standingHarvest.sourceSiteId='nonexistent';assert.equal(body(s).workloadIdle,true);r.standingHarvest.sourceSiteId='floodplain';s.sites.push({id:'floodplain',feedstock:1e12});assert.equal(body(s).workloadIdle,true);
});

test('native remainder uses its own physical stock; temporary tract blockage does not erase work',()=>{
 const s=fixture(),r=s.planetaryMetabolism.nodes[A];r.standingHarvest.sourceDomainId=D;assert.equal(body(s).workloadIdle,true);s.hungerDomains.domains[D].stock+=50;s.hungerDomains.jobs=[{domainId:D,status:'working'}];const q=body(s);assert.equal(q.harvestActive,true);assert.equal(q.workloadTargets[0].sourceKind,'native');assert.equal(q.workloadTargets[0].remainingKg,50);
});

test('person processing and developing anatomy remain independent of exhausted expansion',()=>{
 const s=fixture(),r=s.planetaryMetabolism.nodes[A];r.standingHarvest.enabled=false;r.processingOrder={requestedPeople:2,processedPeople:1};r.broods=[{roles:{feeding:10},workKg:20}];const q=body(s);assert.equal(q.combatActiveKg,0);assert.equal(q.harvestActiveKg,600000);assert.equal(q.developingActiveKg,10);assert.equal(q.workloadIdle,false);assert.match(q.workloadReason,/captive commitment/);assert.match(q.workloadReason,/immature anatomy/);
});

test('obsolete harvest releases only its own scope; paid operations, transport and observation tactics retain rows',()=>{
 const s=fixture(),r=s.planetaryMetabolism.nodes[A];s.planetaryMetabolism.reservations=[{id:'reserve-1',status:'reserved',assaultKg:300000,infiltrationKg:100000,defenseKg:200000,garrisonSiteId:'icevault'}];s.planetaryWar.assaults=[{id:'assault-1',sourceTheaterId:A,targetTheaterId:B,status:'fighting',reservationId:'reserve-1'}];s.planetaryMetabolism.shipments=[{id:'cargo-1',fromId:A,status:'travelling',amountKg:10000}];s.planetaryNuclear={strikes:[{targetTheaterId:A,status:'preparing'}]};s.planetaryCognition.plans=[{id:'plan-1',kind:'warning-dispersal',theaterId:A}];const before=allocation(s).rows.filter(r=>!r.id.startsWith('body:'));r.standingHarvest.enabled=false;const state=JSON.stringify(s),after=allocation(s);assert.deepEqual(after.rows.filter(r=>!r.id.startsWith('body:')),before);assert.equal(after.nodeFactors[A].combatActiveKg,0);assert.ok(after.nodeFactors[A].attentionDemand>13);assert.equal(JSON.stringify(s),state);
});

test('a supplied witnessed stationary counterattack keeps real unreserved defense after food is exhausted',()=>{
 const s=fixture(),r=s.planetaryMetabolism.nodes[A];r.commitment='defend';r.standingHarvest.enabled=false;s.planetaryWar.accounts[A]={lastWitnessAt:90};s.planetaryWar.formations=[{id:'human-1',theaterId:A,status:'active',personnel:1,equipmentUnits:1,supplyUnits:1,fuelUnits:1}];const q=body(s);assert.equal(q.defenseActive,true);assert.equal(q.combatActiveKg,600000);assert.equal(q.workloadIdle,false);assert.match(q.workloadReason,/supplied local force/);s.planetaryWar.formations[0].fuelUnits=0;assert.equal(body(s).workloadIdle,true);
});

test('live paid observed blockades preserve guard coordination at either physical artery endpoint',()=>{
 const s=fixture();s.planetaryMetabolism.nodes[A].standingHarvest.enabled=false;s.planetaryMetabolism.links=[{id:'artery-1',fromId:A,toId:B,enabled:true,capitalKg:1000}];s.planetaryWar.observations=[{id:'observation-1',kind:'artery',linkId:'artery-1',theaterId:B,observedAt:99}];s.planetaryWar.formations=[{id:'human-1',theaterId:B,status:'active',kind:'interdict',arrivesAt:120,observationId:'observation-1',operationSupplyCost:1,personnel:1,equipmentUnits:1,supplyUnits:1,fuelUnits:1}];assert.equal(body(s).defenseActive,true);assert.match(body(s).workloadReason,/observed artery blockade/);s.planetaryWar.formations[0].arrivesAt=99;assert.equal(body(s).workloadIdle,true);
});

const earned=new URL('../artifacts/planetary-mind-v045/retention-scale-02/final.json',import.meta.url);
test('read-only earned 20903 checkpoint idles all eight obsolete bodies and preserves actual operation rows',{skip:!fs.existsSync(earned)},()=>{
 const raw=fs.readFileSync(earned,'utf8'),s=JSON.parse(raw),before=JSON.stringify(s),a=allocation(s),obsolete=Object.values(s.planetaryMetabolism.nodes).filter(r=>r.commitment==='expand'&&!r.standingHarvest?.enabled);assert.equal(s.elapsed,20903);assert.equal(obsolete.length,8);for(const r of obsolete){const q=a.nodeFactors[r.theaterId];assert.equal(q.workloadIdle,true,r.theaterId);assert.equal(q.activeKg,0,r.theaterId);assert.ok(a.rows.find(x=>x.id===`body:${r.theaterId}`).demand<=.1,r.theaterId);}
 for(const o of s.planetaryWar.assaults.filter(o=>['deploying','fighting','returning','custody'].includes(o.status))){const r=s.planetaryMetabolism.reservations.find(r=>r.id===o.reservationId&&r.status==='reserved'),kg=r?r.assaultKg+r.infiltrationKg+r.defenseKg:0;close(a.rows.find(r=>r.id===`operation:${o.id}`).demand,1+kg/100000*2);}
 assert.equal(JSON.stringify(s),before);assert.equal(fs.readFileSync(earned,'utf8'),raw);assert.ok(a.used<37000000);
});
