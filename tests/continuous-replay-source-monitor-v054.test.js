import test from 'node:test';import assert from 'node:assert/strict';
import {replaySourceMonitor} from '../scripts/helpers/continuous-replay-source-monitor-v054.mjs';
test('replay full-byte checks remain initial, periodic and forced final with evidence',()=>{
 let clock=0,reads=0;const m=replaySourceMonitor(()=>{reads++;return 'same';},{now:()=>clock});
 assert.equal(reads,1);clock=999;assert.equal(m.sourceNow(),'same');assert.equal(reads,1);
 clock=1000;m.sourceNow();assert.equal(reads,2);clock=2001;m.sourceNow();assert.equal(reads,3);
 clock=2002;m.finish();assert.equal(reads,4);const p=m.proof();assert.deepEqual(p.checks.map(x=>[x.reason,x.wallMilliseconds]),[['initial',0],['periodic',1000],['periodic',2001],['final',2002]]);assert.equal(p.checkCount,4);m.sourceNow();assert.equal(reads,5);assert.equal(m.proof().checks.at(-1).reason,'post-final-guard');
});
test('periodic guard rejects actual source drift',()=>{let clock=0,value='before';const m=replaySourceMonitor(()=>value,{now:()=>clock});value='after';clock=1000;assert.throws(()=>m.sourceNow(),/source bytes changed/);});
test('forced final scan catches drift inside the periodic interval',()=>{let clock=0,value='before';const m=replaySourceMonitor(()=>value,{now:()=>clock});assert.throws(()=>m.proof(),/final full source/);clock=2;value='after';assert.throws(()=>m.finish(),/source bytes changed/);});
