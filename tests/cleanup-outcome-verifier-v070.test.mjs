import test from 'node:test';import assert from 'node:assert/strict';
import {verifySourceOutcome,verifyCleanupEvidence} from '../scripts/verify-cleanup-progression-v070.mjs';
const before=[{siteId:'one',population:7,captured:2,displaced:1,consumed:3,stockKg:50}];
const after=()=>[{siteId:'one',population:0,captured:0,displaced:0,consumed:13,stockKg:0,executableStockKg:0}];
test('outcome requires true source exhaustion and actual consumed population gain',()=>assert.deepEqual(verifySourceOutcome(before,after()),{selectedSources:1,actualConsumedPeople:10,actualExhaustedSourceKg:50}));
test('inaccessible or preserved positive stock cannot pass completion',()=>{const x=after();x[0].stockKg=1;assert.throws(()=>verifySourceOutcome(before,x),/Recorded source/);});
test('population transferred elsewhere cannot pass as processed',()=>{const x=after();x[0].consumed=3;assert.throws(()=>verifySourceOutcome(before,x),/actually processed/);});
test('retained paired Southern Cone and valid Qatar manual evidence satisfy the stronger outcome contract',()=>{for(const id of ['baseline-southern','after-southern','baseline-qatar-manual','after-qatar-staged'])assert(verifyCleanupEvidence('docs/qa/cleanup-progression-v070/'+id).passed);});
