import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {restoreGame,step} from '../src/engine.js';
import {planetaryTheaterTerminalResidueKg,planetaryTheaterTerminalSurface,withdrawPlanetaryTheaterMaterial,planetaryWorldSourceExhaustion} from '../src/planetary-theaters.js';
import {planetaryWarHarvestAccess} from '../src/planetary-war.js';
import {createPlanetaryMetabolism,planetaryMetabolismTick,planetaryMetabolismStatus} from '../src/planetary-metabolism.js';
import {PLANETARY_METABOLISM as M} from '../src/planetary-metabolism-content.js';
import {planetaryAreaTolerance} from '../src/hunger-biosphere.js';
import {planetarySourceArithmeticValid} from '../src/planetary-source-arithmetic.js';
import {hungerDomainSourceArithmeticValid} from '../src/hunger-domain-source-arithmetic.js';
const path=new URL('./fixtures/planetary-mind-v045/earned-final-support-recycling-v1.json.gz.b64',import.meta.url),bytes=gunzipSync(Buffer.from(fs.readFileSync(path,'utf8').trim(),'base64')),raw=JSON.parse(bytes),O='ocn_n_pacific',A='as_north',api={planetaryWarHarvestAccess};
const earned=()=>restoreGame(structuredClone(raw)),close=(a,b)=>assert(Math.abs(a-b)<1e-8,`${a} != ${b}`);
const mirror=s=>planetaryWorldSourceExhaustion(s).unavailableMirrorDomains.find(r=>r.domainId==='asia');
function drainPacific(s){const kg=s.planetaryTheaters.theaters[O].stockKg;assert.equal(withdrawPlanetaryTheaterMaterial(s,O,kg,{sourceId:'test-terminal-debit',maxAreaKm2:0}).amountKg,kg);return s;}
// Explicitly authored small-body owner boundary, not earned pacing or a save.
// The earned source and its native parent remain unchanged before real debit.
function smallBody(){const s=earned(),r=structuredClone(s.planetaryMetabolism.nodes[O]);s.planetaryMetabolism=createPlanetaryMetabolism(s);s.planetaryMetabolism.nodes[O]=r;Object.assign(r,{roles:{assault:0,infiltration:0,feeding:10,freight:10,defense:0,synapse:10},broods:[],reclaimOrder:null,samplingOrder:null,processingOrder:null,reserveKg:0,fuelKg:100,fuelSpentKg:0,expressions:[{id:'marine-circulation'}],commitment:'resupply',standingHarvest:{enabled:true,sourceSiteId:null,sourceDomainId:null,limitKg:s.planetaryTheaters.theaters[O].stockKg,processedKg:0,setupFuelKg:0,startedAt:s.elapsed}});return s;}
function ownerStep(s,dt=.25){s.elapsed+=dt;planetaryMetabolismTick(s,{},dt,api);}

test('immutable earned terminal input restores unchanged; access and mirror proof do not credit material',()=>{
 assert.equal(createHash('sha256').update(bytes).digest('hex'),'a99c38ae49db7270c21afd6d4264dd6c3c33048aec4bbaee7af1b2fa3216e569');
 const s=earned(),before=JSON.stringify(s),o=s.planetaryTheaters.theaters[O],a=s.planetaryTheaters.theaters[A];assert.deepEqual(s,raw);assert.equal(s.elapsed,49582.5);
 assert.equal(planetaryTheaterTerminalSurface(o),false);assert(o.stockKg/(o.initialStockKg/o.initialAreaKm2)>planetaryAreaTolerance(o.initialAreaKm2));
 const access=planetaryWarHarvestAccess(s,O);assert.equal(access.ok,true);assert.equal(access.allowedHarvestAreaKm2,0);assert.equal(access.terminalResidueKg,o.stockKg);
 const p=planetaryWorldSourceExhaustion(s);assert.equal(p.complete,false);assert.equal(p.residualKg,5.731714591383934);assert.equal(p.resolutionKg,13.070318515304939);assert.deepEqual(mirror(s),{domainId:'asia',residualKg:1.4065469950437546,frozenOffsetBudgetKg:1.40771484375});
 assert.equal(s.hungerDomains.domains.asia.stock,0);assert.equal(planetaryTheaterTerminalResidueKg(s,A),0);assert.equal(a.stockKg,1.389397144317627);assert.equal(JSON.stringify(s),before);
});

test('ordinary earned standing review and next microstep pay for Pacific residue and preserve Asia trace',()=>{
 const s=earned(),o=s.planetaryTheaters.theaters[O],native=s.hungerDomains.domains.ocean,kg=o.stockKg,parentStock=native.stock,area=o.consumedAreaKm2,asia=structuredClone(s.planetaryTheaters.theaters[A]),beforeFuel=s.planetaryMetabolism.totals.fuelBurnedKg;
 step(s,.25/s.speed);const order=s.planetaryMetabolism.nodes[O].standingHarvest;assert.equal(order.enabled,true);assert.equal(order.limitKg,kg);assert(order.setupFuelKg>0);assert.equal(o.stockKg,kg);assert.equal(order.processedKg,0);assert(s.planetaryMetabolism.totals.fuelBurnedKg>beforeFuel);assert.equal(planetaryWorldSourceExhaustion(s).complete,false);
 step(s,.25/s.speed);assert.equal(s.elapsed,49583);assert.equal(o.stockKg,0);assert.equal(native.stock,parentStock-kg);assert.equal(order.processedKg,kg);assert.equal(order.enabled,false);assert.equal(o.consumedAreaKm2,area);
 const receipt=s.planetaryTheaters.history.findLast(r=>r.theaterId===O&&r.kind==='harvest');assert.equal(receipt.amountKg,kg);assert.equal(receipt.areaKm2,0);assert.equal(receipt.sourceId,`metabolism:${O}`);assert.deepEqual(s.planetaryTheaters.theaters[A],asia);
 const p=planetaryWorldSourceExhaustion(s);assert.equal(p.complete,true);assert.equal(p.residualKg,3.328607901930809);assert.equal(p.unavailableMirrorResidualKg,1.4065469950437546);assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))),s);
});

test('authored small-body terminal processing spends capacity and exact fuel, credits only its actual partition, then stops',()=>{
 const s=smallBody(),r=s.planetaryMetabolism.nodes[O],m=s.planetaryMetabolism,kg=s.planetaryTheaters.theaters[O].stockKg,parent=s.hungerDomains.domains.ocean.stock,area=s.planetaryTheaters.theaters[O].consumedAreaKm2;
 ownerStep(s);const processed=.15;close(r.standingHarvest.processedKg,processed);close(m.totals.ecologyInputKg,processed);close(m.totals.wasteKg,processed*.15);close(r.reserveKg,processed*.60);close(m.totals.fuelBurnedKg,30*M.upkeepFuelKgPerTissueKgSecond*.25+processed*M.processingFuelKgPerRawKg);close(r.fuelKg,100-m.totals.fuelBurnedKg+processed*.25);close(s.hungerDomains.domains.ocean.stock,parent-processed);
 for(let i=0;i<16;i++)ownerStep(s);close(m.totals.ecologyInputKg,kg);assert.equal(s.planetaryTheaters.theaters[O].stockKg,0);assert.equal(r.standingHarvest.enabled,false);close(m.totals.wasteKg,kg*.15);close(r.reserveKg,kg*.60);assert.equal(s.planetaryTheaters.theaters[O].consumedAreaKm2,area);close(s.hungerDomains.domains.ocean.stock,parent-kg);
 const input=m.totals.ecologyInputKg;ownerStep(s);assert.equal(m.totals.ecologyInputKg,input);
});

test('uncontrolled, partially secured, unavailable, protected, fuel-starved and missing-role terminal sources do not yield',()=>{
 for(const edit of [s=>s.planetaryTheaters.theaters[O].controlledAreaKm2=0,s=>s.planetaryTheaters.theaters[O].controlledAreaKm2-=1,s=>s.hungerDomains.domains.ocean.stock=0,s=>s.livingPlanet.domains.ocean.policy='reserve',s=>s.planetaryMetabolism.nodes[O].fuelKg=0,s=>s.planetaryMetabolism.nodes[O].roles.feeding=0,s=>s.planetaryMetabolism.nodes[O].expressions=[]]){
  const s=smallBody();edit(s);const stock=s.planetaryTheaters.theaters[O].stockKg;ownerStep(s);assert.equal(s.planetaryTheaters.theaters[O].stockKg,stock);assert.equal(s.planetaryMetabolism.totals.ecologyInputKg,0);
 }
 for(const edit of [s=>s.planetaryTheaters.theaters[O].controlledAreaKm2=0,s=>s.planetaryTheaters.theaters[O].controlledAreaKm2-=1,s=>s.planetaryTheaters.theaters[O].arithmetic.offsets.stockKg+=.125,s=>delete s.planetaryTheaters.theaters[O].arithmetic,s=>s.planetaryTheaters.theaters[O].stockKg+=1e6]){
  const s=earned();edit(s);assert.equal(planetaryWarHarvestAccess(s,O).ok,false);assert.equal(withdrawPlanetaryTheaterMaterial(s,O,1,{sourceId:'test-denied-terminal',maxAreaKm2:0}).amountKg,0);
 }
});

test('empty-parent mirror exception rejects changed offsets, outside scopes, unsecured ground and exact-budget excess',()=>{
 const cases=[s=>s.hungerDomains.domains.asia.stock=.01,s=>delete s.hungerDomains.domains.asia.stockArithmetic,s=>s.hungerDomains.domains.asia.stockArithmetic.offset-=.01,s=>delete s.planetaryTheaters.theaters[A].arithmetic,s=>s.planetaryTheaters.theaters[A].arithmetic.offsets.stockKg+=.01,s=>s.planetaryTheaters.theaters[A].controlledAreaKm2-=1,s=>s.planetaryTheaters.theaters[A].consumedAreaKm2-=1,s=>s.planetaryTheaters.domains.asia.retainedStockKg=1,s=>s.planetaryScale.domains.asia.renewedKg=1,s=>s.planetaryTheaters.domains.asia.excludedAreaKm2=1,s=>s.planetaryTheaters.theaters[A].stockKg+=1e6];
 for(const edit of cases){const s=drainPacific(earned());edit(s);const before=JSON.stringify(s);assert.equal(mirror(s),undefined);assert.equal(planetaryWorldSourceExhaustion(s).complete,false);assert.equal(JSON.stringify(s),before);}
 const s=drainPacific(earned()),south=s.planetaryTheaters.theaters.as_south,china=s.planetaryTheaters.theaters.as_china;south.stockKg+=.0007;china.stockKg+=.0007;
 // This excess is inside the unchanged broad owner conservation resolution,
 // and even keeps the exact rounded offset identities. The fixed budget alone
 // must reject it rather than quietly growing a new epsilon.
 for(const r of [south,china]){assert(planetarySourceArithmeticValid(r));assert.equal(r.stockKg+r.withdrawnKg-r.initialStockKg,r.arithmetic.offsets.stockKg);}assert(hungerDomainSourceArithmeticValid(s,'asia'));assert.equal(mirror(s),undefined);assert.equal(planetaryWorldSourceExhaustion(s).complete,false);
});

test('terminal harvest reserves actual projected shared work rather than advertising the same freight twice',()=>{
 const s=smallBody(),r=s.planetaryMetabolism.nodes[O],template=raw.planetaryMetabolism.links.find(l=>l.fromId===O||l.toId===O);assert(template);
 // Authored intact route with no developing jobs, sufficient capacity and no
 // second endpoint: compare the same projection with this exact order held.
 const l=structuredClone(template);l.fromId=O;l.toId=template.fromId===O?template.toId:template.fromId;l.capitalKg=1000;l.designCapitalKg=1000;l.constructionBroods=[];l.enabled=true;s.planetaryMetabolism.links=[l];
 const active=planetaryMetabolismStatus(s,api).links[0];r.standingHarvest.enabled=false;const held=planetaryMetabolismStatus(s,api).links[0];close(active.freightCapacityKgPerSecond,.9);close(held.freightCapacityKgPerSecond,1.5);close(held.freightCapacityKgPerSecond-active.freightCapacityKgPerSecond,.6);
});
