import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {restoreGame} from '../src/engine.js';
import {validFixedAnatomy} from '../src/planetary-frontier.js';
import {PLANETARY_METABOLISM as C} from '../src/planetary-metabolism-content.js';
const checkpoints=[
 ['899:03','e429bae4702e13b282767cf2b1fc4fdc6f0fea8db28add9ec6c79d1107b9c0d8','FRONTIER_PRECISION_899'],
 ['912:34','1fd5f9f0c5345c78902ba7a5932fca844d7b1b650be4bfd1db96623df12fe6fc','FRONTIER_PRECISION_912'],
];
for(const [label,hash,override] of checkpoints)test(`earned ${label} fixed anatomy restores and roundtrips without material changes`,()=>{
 const bytes=readFileSync(process.env[override]||new URL(`../artifacts/browser-checkpoints/sha256/${hash}/save.json`,import.meta.url));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),hash);
 const raw=JSON.parse(bytes),before=structuredClone(raw),restored=restoreGame(raw);
 assert.deepEqual(raw,before);
 assert.deepEqual(restored.planetaryMetabolism,raw.planetaryMetabolism);
 assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(restored))),restored);
});
// Authored validator-only fixture, never applied to an earned campaign.
function fixture(capitalKg,shortfall){const workKg=capitalKg*C.maturationWorkPerKg-shortfall;return {fixedAnatomy:[{id:'fixed-test',kind:'membrane',targetKind:'theater',targetId:'test',form:'thin',goalBound:false,source:{areaKm2:0,processedKg:0,firstReceiptId:null,lastReceiptId:null},capitalKg,broods:[],ledger:{inputKg:capitalKg,maturedKg:capitalKg,lostKg:0,reclaimedKg:0,workKg,fuelSpentKg:workKg*C.processingFuelKgPerRawKg,discardedWorkKg:0}}]};}
test('large cumulative-work rounding is accepted but material work deficits remain invalid',()=>{
 assert.equal(validFixedAnatomy(fixture(3e11,.00390625),0),true);
 assert.equal(validFixedAnatomy(fixture(3e11,1000),0),false);
 assert.equal(validFixedAnatomy(fixture(1,5e-7),0),true);
 assert.equal(validFixedAnatomy(fixture(1,1e-4),0),false);
 for(const bad of [NaN,Infinity,-1]){const r=fixture(1,0);r.fixedAnatomy[0].ledger.workKg=bad;assert.equal(validFixedAnatomy(r,0),false);}
 const noFuel=fixture(3e11,.00390625);noFuel.fixedAnatomy[0].ledger.fuelSpentKg=0;assert.equal(validFixedAnatomy(noFuel,0),false);
});
