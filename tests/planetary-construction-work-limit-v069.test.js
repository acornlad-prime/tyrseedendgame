import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/engine.js';
import {ensurePlanetaryTheaters} from '../src/planetary-theaters.js';
import {planetaryConstructionWorkLimit} from '../src/planetary-construction-work-limit.js';
import {PLANETARY_METABOLISM as M} from '../src/planetary-metabolism-content.js';
import {createPlanetaryMetabolism,restorePlanetaryMetabolism,planetaryMetabolismAction,planetaryMetabolismTick,planetaryFrontierAction,growPlanetaryFixedAnatomy} from '../src/planetary-metabolism.js';
import {planetaryPaidProjects,planetaryPaidShadow,finishPaidProject} from '../src/planetary-paid-projects.js';
const ID='sa_southern',api={planetaryWarHarvestAccess:(s,id)=>({ok:true,extractionFactor:1,securedAreaKm2:s.planetaryTheaters.theaters[id].initialAreaKm2,reason:''}),planetaryGeneticCapability:()=>({ok:true})};
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
// Authored module checkpoint: an explicitly paid legacy mature founder. Only
// new native orders below create construction; no campaign outcome is claimed.
function fixture(){
 const s=createGame('hollow',{initializeLife:false,initializeMicrobial:false});s.event=null;s.lifeStory.pending=null;s.campaign.act=4;s.discoveries.push('planetary_metabolism');s.hiveMutations=undefined;s.planetaryMetabolism=createPlanetaryMetabolism(s);
 for(const t of s.sites){t.owned=true;t.discovered=true;t.owner=null;t.health=1;t.ruined=false;t.biomass=1e7;t.reserve=0;}assert.equal(ensurePlanetaryTheaters(s).ok,true);
 const raw=structuredClone(s.planetaryMetabolism),capitalKg=100000,fuelKg=50000,reserveKg=30000;s.sites.find(t=>t.id==='coast').biomass-=capitalKg+fuelKg+reserveKg;raw.version=1;
 raw.nodes[ID]={theaterId:ID,createdAt:s.elapsed,roles:{assault:20000,infiltration:0,feeding:35000,freight:20000,defense:15000,synapse:10000},reserveKg,fuelKg,profile:'balanced',commitment:'hold',legacyReachKm2:0,harvestedAreaKm2:0,maintainedSeconds:0,operatingFactor:0,processingRateKgPerSecond:0,freightRateKgPerSecond:0,fuelSpentKg:0,lastReason:'Supply this paid body before it can operate.',standingHarvest:null,processingOrder:null,samplingOrder:null,expressions:[]};
 raw.imports.push({sourceType:'site',sourceId:'coast',theaterId:ID,capitalKg,fuelKg,reserveKg,count:1,lastAt:s.elapsed,receipt:null});raw.totals.importedKg+=capitalKg+fuelKg+reserveKg;s.planetaryMetabolism=restorePlanetaryMetabolism(raw,s);
 const r=s.planetaryMetabolism.nodes[ID];r.operatingFactor=1;
 const order=planetaryMetabolismAction(s,'planetary-metabolism-link',{fromId:ID,toId:'sa_amazon',capitalKg:10000},api);assert.ok(order.ok,order.reason);const l=s.planetaryMetabolism.links[0];
 const start=planetaryFrontierAction(s,'planetary-frontier-start',{theaterId:ID,form:'thin',goal:{kind:'connection',id:l.id,amount:20000},sourceKgCap:100000,tissueKgCap:20000,fuelKgCap:1000,deadlineSeconds:1000,reserveFloorKg:0,confirm:true},api);assert.ok(start.ok,start.reason);
 const order2=growPlanetaryFixedAnatomy(s,{theaterId:ID,kind:'membrane',form:'thin',targetKind:'link',targetId:l.id,amountKg:10000});assert.ok(order2.ok,order2.reason);
 const a=r.fixedAnatomy.find(a=>a.id===r.frontier.anatomyId);assert.equal(a.broods.length,1);l.constructionBroods[0].frontierId=r.frontier.id;r.frontier.status='held';return {s,r,l,a};
}

test('shared work helper is arithmetically equivalent to both former native limit expressions',()=>{
 for(const frontier of [null,{deadlineAt:100,fuelKgCap:100,fuelSpentKg:0},{deadlineAt:100,fuelKgCap:100,fuelSpentKg:99},{deadlineAt:100,fuelKgCap:100,fuelSpentKg:100}])for(const elapsed of [0,99,100,101])for(const held of [false,true])for(const budget of [0,1,10000,Infinity])for(const needed of [0,1,30000])for(const fuelKg of [0,5,1000]){
  const old=Math.min(needed,held?0:budget,fuelKg/M.processingFuelKgPerRawKg,frontier?elapsed>=frontier.deadlineAt?0:Math.max(0,frontier.fuelKgCap-frontier.fuelSpentKg)/M.processingFuelKgPerRawKg:Infinity),current=Math.min(needed,planetaryConstructionWorkLimit(elapsed,frontier,held,budget),fuelKg/M.processingFuelKgPerRawKg);assert.equal(current,old);
 }
});

test('native artery and rooted owners still hold new work while maturing paid work under replaced, expired and exhausted limits',()=>{
 for(const kind of ['artery','fixed'])for(const limit of ['replaced','expired','exhausted'])for(const priorWork of [0,10000]){
  const {s,r,l,a}=fixture(),b=kind==='artery'?l.constructionBroods[0]:a.broods[0];b.readyAt=0;b.workKg=priorWork;
  if(kind==='artery')a.broods=[];else l.constructionBroods=[];
  if(limit==='replaced'){if(kind==='artery')b.frontierId='previous-goal';else r.frontier.anatomyId='replacement-anatomy';}
  if(limit==='expired')r.frontier.deadlineAt=0;if(limit==='exhausted')r.frontier.fuelSpentKg=r.frontier.fuelKgCap;
  const beforeFuel=r.frontier.fuelSpentKg,p=planetaryPaidProjects(s,api).find(p=>p.kind===(kind==='fixed'?'anatomy':kind)),shadow=planetaryPaidShadow(s),expected=finishPaidProject(shadow,p);assert.equal(expected.workedKg,0);
  s.elapsed+=.25;planetaryMetabolismTick(s,{},.25,api);const owner=kind==='artery'?l:a,pending=kind==='artery'?l.constructionBroods:a.broods;
  close(owner.capitalKg,expected.maturedKg);close(pending.reduce((sum,b)=>sum+b.capitalKg,0),expected.remainingPaidKg);close(pending.reduce((sum,b)=>sum+b.workKg,0),0);close(r.frontier.fuelSpentKg,beforeFuel);
 }
});

test('native fixed and artery work spend one finite goal cap in native queue order',()=>{
 const {s,r,l,a}=fixture();r.frontier.fuelKgCap=.008;l.constructionBroods[0].readyAt=a.broods[0].readyAt=0;
 s.elapsed+=.25;planetaryMetabolismTick(s,{},.25,api);close(r.frontier.fuelSpentKg,.008);close(l.capitalKg,.5);close(a.capitalKg,0);close(l.construction.workKg,1);close(a.ledger.workKg,0);
 const nativeMatured=l.capitalKg+a.capitalKg;assert.ok(nativeMatured<1);assert.equal(l.constructionBroods[0].capitalKg,9999.5);assert.equal(a.broods[0].capitalKg,10000);
});
