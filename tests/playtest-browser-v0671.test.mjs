import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {preflightPlaytestV0671} from '../scripts/playtest-browser-v0671.mjs';
import {restoreGame,act} from '../src/engine.js';
import {sha256} from '../scripts/verify-gameplay-v061.mjs';
test('exact browser inputs support every current render, native commit and two-step late-wait oracle',async()=>{
 const p=await preflightPlaytestV0671();assert(p.passed);assert.equal(p.entries.length,3);assert.equal(p.browserChecksRun,false);
 for(const e of p.entries){const bytes=await readFile(e.path),raw=JSON.parse(bytes),s=restoreGame(structuredClone(raw)),before=s.elapsed;
 if(e.prefix){assert(act(s,'advance-until-start',{kind:'completion',ref:e.targetRef,maxSeconds:.5}).ok);assert.equal(s.elapsed,before);assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))),s);assert(act(s,'advance-until-cancel').ok);assert.equal(s.elapsed,before);assert.equal(s.advanceUntil.last.status,'cancelled');assert(s.paused);assert(act(s,'advance-until-start',{kind:'completion',ref:e.targetRef,maxSeconds:.5}).ok);assert(act(s,'advance-until-step').waiting);const last=act(s,'advance-until-step');assert.equal(last.summary.status,'budget');assert.equal(s.elapsed-before,.5);assert.equal(s.ending,null);assert(s.paused);assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))),s);}
 else{const old=s.planetaryInvasion.cradles.length,reserve=s.planetaryMetabolism.nodes.as_west.reserveKg;assert(act(s,'planetary-invasion-grow-fleet',{theaterId:'as_west',amountKg:1000001}).ok);assert.equal(s.planetaryInvasion.cradles.length,old+1);assert.equal(s.planetaryMetabolism.nodes.as_west.reserveKg,reserve-1000001);assert.equal(s.elapsed,before);assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))),s);}
 assert.equal(sha256(await readFile(e.path)),e.sha256);
 }
});
