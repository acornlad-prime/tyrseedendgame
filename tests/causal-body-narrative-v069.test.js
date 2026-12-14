import test from 'node:test';
import assert from 'node:assert/strict';
import {starterAuthored} from './helpers/planetary-starter-authored.js';
import {fixture as awakeningFixture} from './fixtures/planetary-awakening-authored-v045.js';
import {transferPlanetaryTheaterPeople,restorePlanetaryTheaters} from '../src/planetary-theaters.js';
import {planetaryCognitionAction,planetaryCognitionTick,planetaryCognitionAttentionDemand,restorePlanetaryCognition} from '../src/planetary-cognition.js';
import {planetaryMetabolismTick,takePlanetaryConstructionCapacity,consumePlanetaryLocalFuel,planetaryMetabolismProof} from '../src/planetary-metabolism.js';
import {planetaryNeuralSupportAction,planetaryNeuralSupportTick} from '../src/planetary-neural-support.js';
import {planetaryNeuralHarvestAction,planetaryNeuralHarvestTick} from '../src/planetary-neural-harvest.js';
import {planetaryAwakeningAction} from '../src/planetary-awakening.js';
import {createPlanetarySubstrate,planetarySubstrateProof,restorePlanetarySubstrate,exportPlanetarySubstrate} from '../src/planetary-substrate.js';
import {causalBodyNarrative,cognitionConsequenceRecords,infrastructureConsequenceRecords} from '../src/causal-body-narrative.js';
import {neuralTraceNarrative} from '../src/neural-trace-narrative.js';
import {earthObserversView} from '../src/earth-observers.js';

// Authored paid body, home connection, capacity and local threat. Population is
// native existing census: only owner transactions change it. No earned-campaign claim.
function thoughtFixture(){
 const s=starterAuthored({securedAreaKm2:1});
 s.planetaryWar.formations=[{id:'authored-supplied-local-threat',theaterId:'sa_southern',status:'active',personnel:100,equipmentUnits:1200,supplyUnits:300,fuelUnits:150}];
 const api={consumePlanetaryLocalFuel,planetaryNeuralLocalConnection:()=>true,attention:()=>100,usedAttention:planetaryCognitionAttentionDemand,takePlanetaryConstructionCapacity,
  planetaryCognitionComponents:()=>({homeComponentId:'home',byHolder:{sa_southern:'home'}})};
 const advance=seconds=>{for(let i=0;i<seconds*4;i++){s.elapsed+=.25;planetaryMetabolismTick(s,{},.25,api);planetaryNeuralSupportTick(s,.25,api);planetaryNeuralHarvestTick(s,{},.25,api);planetaryCognitionTick(s,.25,api);}};
 advance(.25);return {s,api,advance};
}
const start=f=>{const q=planetaryCognitionAction(f.s,'planetary-cognition-plan',{theaterId:'sa_southern',kind:'warning-dispersal'},f.api);assert(q.ok,q.reason);return q;};

test('native consumed source and paid working tactic produce one pure source-linked consequence; held/prepared/isolated thought cannot',()=>{
 const f=thoughtFixture(),{s,api}=f,population=s.planetaryTheaters.theaters.sa_southern.population;
 assert.deepEqual(causalBodyNarrative(s,{api}),[]);
 assert(transferPlanetaryTheaterPeople(s,'sa_southern',1,{kind:'consume',sourceId:'causal-native-source'}).ok);
 assert.equal(s.planetaryTheaters.theaters.sa_southern.population,population-1);
 start(f);assert.deepEqual(cognitionConsequenceRecords(s,{api}),[]);f.advance(40);
 const before=structuredClone(s),first=cognitionConsequenceRecords(s,{api});
 assert.equal(first.length,1);assert.match(first[0].body,/Southern Cone and Pampas: people consumed/);
 assert.match(first[0].body,/warning and dispersal/);assert(first[0].evidence.includes('fuel spent:'));
 assert.deepEqual(cognitionConsequenceRecords(s,{api}),first);assert.deepEqual(s,before);
 assert(planetaryMetabolismProof(s,api).conserved);assert.deepEqual(restorePlanetaryTheaters(s.planetaryTheaters,s),s.planetaryTheaters);
 assert.deepEqual(restorePlanetaryCognition(s.planetaryCognition,s,api),s.planetaryCognition);
 assert.deepEqual(cognitionConsequenceRecords(s,{api:{...api,planetaryCognitionComponents:()=>({homeComponentId:'home',byHolder:{sa_southern:'isolated'}})}}),[]);
 const expired=structuredClone(s);expired.elapsed+=2;assert.deepEqual(cognitionConsequenceRecords(expired,{api}),[]);
 const invented=structuredClone(s);invented.planetaryCognition.plans[0].sources[0].sourceId='invented';assert.deepEqual(cognitionConsequenceRecords(invented,{api}),[]);
 assert(earthObserversView(s,api).bodyRecords.some(r=>r.id===first[0].id));
});

test('native custody, support growth, retention and knowledge use select the matching intrusive impression; damage removes present sensation',()=>{
 const f=thoughtFixture(),{s,api}=f;
 assert(planetaryNeuralSupportAction(s,'planetary-neural-support-grow',{holderId:'sa_southern',amountKg:20000},api).ok);
 f.advance(301);assert(transferPlanetaryTheaterPeople(s,'sa_southern',1,{kind:'capture',sourceId:'causal-native-custody'}).ok);
 assert.deepEqual(neuralTraceNarrative(s,{api}),[]);
 const retained=planetaryNeuralHarvestAction(s,'planetary-neural-harvest',{theaterId:'sa_southern',people:1,confirm:true},api);assert(retained.ok,retained.reason);
 assert.equal(s.planetaryTheaters.theaters.sa_southern.captured,0);f.advance(151);start(f);f.advance(40);
 const trace=neuralTraceNarrative(s,{api})[0];assert.equal(trace.historical,false);assert.equal(trace.planKind,'warning-dispersal');assert.match(trace.body,/Southern Cone and Pampas.*flinch/);
 assert.match(cognitionConsequenceRecords(s,{api})[0].body,/independent identities ended/);
 assert.equal(trace.sourceRefs[0].sourceId,'sa_southern.incorporate');assert.equal(s.lifeAccount.sourceRanges.find(r=>r.sourceId==='sa_southern.incorporate').people,1);
 const broken=structuredClone(s);broken.planetaryNeuralHarvest.nodes.sa_southern.matureKg=0;
 assert.equal(neuralTraceNarrative(broken,{api})[0].historical,true);
 assert.deepEqual(neuralTraceNarrative({...s,planetaryNeuralHarvest:undefined},{api}),[]);
});

test('named industrial stock becomes a real mature intake; quotes and purchases alone earn no consequence',()=>{
 const f=awakeningFixture(),{s,api}=f;s.planetarySubstrate=createPlanetarySubstrate(s);
 s.sites=[{id:'foundry',name:'Central European foundry',discovered:true,population:1000,industry:1,feedstock:1e6,organs:{},owned:true,administration:'rule',health:1}];
 s.planetaryTheaters={theaters:{},namedSites:{foundry:{controlled:true,controlOrigin:'planetary'}}};
 const q=planetaryAwakeningAction(s,'planetary-awakening-gateway',{gatewayId:'foundry',mode:'source-intake',amountKg:2000000,confirm:true},api);assert(q.ok,q.reason);
 assert.deepEqual(infrastructureConsequenceRecords(s),[]);f.advance(299);assert.deepEqual(infrastructureConsequenceRecords(s),[]);f.advance(250);
 const before=structuredClone(s),record=infrastructureConsequenceRecords(s)[0];assert(record);assert.match(record.body,/Central European foundry/);assert.match(record.body,/Minerals prepared here for construction have passed through the grown intake/);assert.match(record.body,/intake is stopped/);
 assert.equal(s.sites[0].population,1000);assert.equal(s.sites[0].feedstock,1e6);assert(planetarySubstrateProof(s).conserved);
 assert.deepEqual(restorePlanetarySubstrate(s.planetarySubstrate,s),s.planetarySubstrate);assert.deepEqual(infrastructureConsequenceRecords(s),[record]);assert.deepEqual(s,before);
 const missing=structuredClone(s);missing.planetaryMetabolism.exports=[];assert.deepEqual(infrastructureConsequenceRecords(missing),[]);
 const unseen=structuredClone(s);unseen.sites[0].discovered=false;assert.deepEqual(infrastructureConsequenceRecords(unseen),[]);
 assert.equal(new Set(causalBodyNarrative(s,{api}).map(r=>r.id)).size,causalBodyNarrative(s,{api}).length);
 // Collection is cumulative history, not the present location of pooled cargo.
 const node=s.planetarySubstrate.nodes.eu_central,stock=node.preparedSources.find(p=>p.id==='foundry'),collectedKg=stock.collectedKg,mineralKg=node.mineralKg;assert(mineralKg>0);
 const exported=exportPlanetarySubstrate(s,'eu_central',{mineralKg,waterKg:0,receiptId:'causal-native-export',purpose:'causal-narrative-regression'});assert(exported.ok,exported.reason);
 assert.equal(node.mineralKg,0);assert.equal(stock.collectedKg,collectedKg);assert.equal(exported.receipt.mineralKg,mineralKg);assert(planetarySubstrateProof(s).conserved);
 const afterExport=structuredClone(s),historical=infrastructureConsequenceRecords(s);assert.deepEqual(historical,[record]);assert.doesNotMatch(historical[0].body,/now sit|now your|structural stores/);
 assert.deepEqual(infrastructureConsequenceRecords(s),historical);assert.deepEqual(s,afterExport);
});

import {planetaryFrontierAction} from '../src/planetary-metabolism.js';
import {earthObserverBodyRecords} from '../src/earth-observers.js';
test('a named feeding source becomes mature membrane through actual work, without changing its population',()=>{
 const s=starterAuthored({capitalKg:100000,fuelKg:50000,reserveKg:1000}),api={planetaryGeneticCapability:()=>({ok:true}),planetaryWarHarvestAccess:()=>({ok:true,extractionFactor:1,securedAreaKm2:100})};
 s.elapsed+=.25;planetaryMetabolismTick(s,{},.25,api);
 const site=s.sites.find(t=>t.id==='coast'),stock=site.feedstock,people=site.population;
 const q=planetaryFrontierAction(s,'planetary-frontier-start',{confirm:true,theaterId:'sa_southern',form:'thin',goal:{kind:'position',id:'coast',amount:10000},sourceKgCap:25000,tissueKgCap:10000,fuelKgCap:10000,deadlineSeconds:600,reserveFloorKg:1000},api);assert(q.ok,q.reason);
 for(let i=0;i<800;i++){s.elapsed+=.25;planetaryMetabolismTick(s,{},.25,api);}
 const node=s.planetaryMetabolism.nodes.sa_southern,anatomy=node.fixedAnatomy.find(a=>a.id===node.frontier.anatomyId),record=earthObserverBodyRecords(s).find(r=>r.id.startsWith('body-front:'));
 assert(anatomy.capitalKg>0);assert(s.sites.find(t=>t.id===site.id).feedstock<stock);assert.equal(s.sites.find(t=>t.id===site.id).population,people);assert(planetaryMetabolismProof(s,api).conserved);
 assert(record.body.includes(site.name));assert.match(record.body,/has matured into thin membrane/);assert.match(record.body,/feeding tissue.*boundary tissue/);assert.match(record.evidence,new RegExp(node.frontier.lastReceiptId));
 const before=structuredClone(s);assert.deepEqual(earthObserverBodyRecords(s),earthObserverBodyRecords(s));assert.deepEqual(s,before);
});
