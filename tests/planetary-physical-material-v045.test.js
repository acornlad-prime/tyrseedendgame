import test from 'node:test';
import assert from 'node:assert/strict';
import {planetaryMindPhysicalMaterial} from '../src/planetary-physical-material.js';
import {physicalScaleView} from '../src/physical-scale.js';
test('new organic owners exclude project aliases, untouched geology and nonfood hunt cargo',()=>{
 const s={planetaryNeuralSupport:{holders:{a:{id:'a',supportKg:20,grownKg:30,broods:[{kg:4}],retained:[{kg:45}]}}},planetarySubstrate:{nodes:{a:{deposits:{mineralKg:1e18},plants:[{organicKg:10,mineralKg:8,waterKg:2}],projects:[{status:'completed',organicKg:10,mineralKg:8,waterKg:2},{status:'working',organicKg:3,mineralKg:2,waterKg:1}],mineralKg:5,waterKg:6,fixedScaffolds:[{remainingKg:7,preparedKg:100}]}}},planetaryAwakening:{stages:[{components:[{status:'mature',livingKg:100,mineralKg:200,waterKg:20},{status:'developing',livingKg:11,mineralKg:30,waterKg:4}]}],pools:{a:{reserveKg:5,fuelKg:6,inputKg:1000}},hunt:{cargo:{mineralKg:2,waterKg:3,carbonKg:4},sorties:[{status:'outbound',loans:[{livingKg:9,fuelKg:2}],cargo:{mineralKg:1,waterKg:2,carbonKg:3}}]}}};
 const q=planetaryMindPhysicalMaterial(s);assert.deepEqual(q,{livingKg:160,travellingKg:9,developingKg:18,reserveAndFuelKg:13,mineralKg:255,waterKg:38,unprocessedCarbonKg:7});
});
test('adopted cradle and physically moved retained minds remain counted once',()=>{
 const base={elapsed:1000,planetaryNeuralHarvest:{nodes:{a:{matureKg:45,broods:[]}}},planetaryInvasion:{cradles:[{id:'c',structureKg:100,fuelKg:10,maturedKg:100,createdAt:0}],expeditionTransfers:[]}};
 const before=physicalScaleView(base);const after=structuredClone(base);after.planetaryInvasion.expeditionTransfers=[{cradleId:'c'}];after.planetaryNeuralSupport={holders:{'mobile:e':{id:'mobile:e',supportKg:0,grownKg:0,retained:[{sourceNodeId:'a',kg:45}],broods:[]}}};after.planetaryLunar={earth:{stocks:{}},moon:{stocks:{}},assets:[],orders:[],expeditions:[{hullOrganicKg:100,fuelKg:10,kit:{},cargo:{},status:'travelling'}]};
 const q=physicalScaleView(after);assert.equal(q.livingMassKg,before.livingMassKg);assert.equal(q.storedFoodKg,before.storedFoodKg);assert.equal(q.body.travellingOrgans,145);assert.equal(q.body.remoteFronts,0);
});
test('fixed frontier tissue, developing anatomy and in-flight perfusion remain current holdings once',()=>{
 const s={planetaryMetabolism:{nodes:{a:{roles:{feeding:20},reserveKg:5,fuelKg:3,fixedAnatomy:[{capitalKg:100,broods:[{capitalKg:30}],ledger:{inputKg:999}}],fixedReclaim:{remainingKg:50},frontier:{perfusion:{sentKg:100,deliveredKg:40,lostKg:10,cohorts:[{amountKg:50}]}}}}},planetarySubstrate:{nodes:{a:{mineralKg:7,waterKg:8,preparedSources:[{material:'mineralKg',remainingKg:11,collectedKg:7},{material:'waterKg',remainingKg:13,collectedKg:8}],deposits:{mineralKg:1e19}}}}};
 const q=planetaryMindPhysicalMaterial(s);assert.equal(q.livingKg,100);assert.equal(q.developingKg,30);assert.equal(q.reserveAndFuelKg,50);assert.equal(q.mineralKg,18);assert.equal(q.waterKg,21);
});
