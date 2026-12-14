// Checkpoint IO and zero-advance helper validation only; no continuation route.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {restoreGame,createGame} from '../src/engine.js';
import {continueInheritanceJourney} from './helpers/inheritance-player.js';
import {INCOMPLETE_EXIT_CODE,readEarnedCheckpoint,writeEarnedCheckpoint,validateEarnedCheckpoint} from '../scripts/helpers/earned-continuation-checkpoint.mjs';
const root=new URL('./fixtures/earned-v023/',import.meta.url);
const manifest=JSON.parse(readFileSync(new URL('manifest.json',root),'utf8'));
function original(branch){
 const fixture=manifest.fixtures.find(f=>f.branch===branch),bytes=gunzipSync(Buffer.from(readFileSync(new URL(fixture.file,root),'utf8'),'base64'));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),fixture.sha256);
 const raw=JSON.parse(bytes);
 return {state:restoreGame(raw),provenance:{branch,file:fixture.file,sha256:fixture.sha256,openingElapsed:raw.elapsed}};
}
test('each untouched earned branch checkpoint retains exact native state and immutable original provenance',()=>{
 const directory=mkdtempSync(join(tmpdir(),'earned-chunk-'));
 try{for(const branch of ['cooperative','dominion','unified']){
  const {state,provenance}=original(branch),before=structuredClone(state),path=join(directory,`${branch}.json`);
  const record=writeEarnedCheckpoint(path,state,provenance,restoreGame);
  assert.equal(record.completed,false);assert.equal(record.simulatedSeconds,0);
  assert.deepEqual(readEarnedCheckpoint(path,provenance,restoreGame).state,before);
  assert.deepEqual(state,before);assert.deepEqual(record.provenance,provenance);
 }}finally{rmSync(directory,{recursive:true,force:true});}
});
test('mismatched branch, fixture hash, time origin, altered bytes and non-native checkpoints cannot resume',()=>{
 const {state,provenance}=original('dominion'),directory=mkdtempSync(join(tmpdir(),'earned-chunk-')),path=join(directory,'state.json');
 try{
  const record=writeEarnedCheckpoint(path,state,provenance,restoreGame);
  for(const mutate of [r=>r.provenance.branch='unified',r=>r.provenance.sha256='0'.repeat(64),r=>r.provenance.openingElapsed--,r=>r.elapsed++,r=>r.simulatedSeconds++,r=>r.state.stats.spent++]){
   const bad=structuredClone(record);mutate(bad);assert.throws(()=>validateEarnedCheckpoint(bad,provenance,restoreGame));
  }
  const bytes=readFileSync(path,'utf8'),bad=structuredClone(state);bad.version=-1;
  assert.throws(()=>writeEarnedCheckpoint(path,bad,provenance,restoreGame));
  assert.throws(()=>writeEarnedCheckpoint(path,state,provenance,restoreGame,{completed:true}));
  assert.equal(readFileSync(path,'utf8'),bytes,'Invalid replacements cannot destroy the last good checkpoint');
 }finally{rmSync(directory,{recursive:true,force:true});}
});
test('zero-budget helper returns and snapshots a partial native state without advancing or injecting progress',()=>{
 const state=createGame(),before=structuredClone(state),snapshots=[];
 const result=continueInheritanceJourney(state,{maxSeconds:0,snapshotSeconds:30,onSnapshot:s=>snapshots.push(s)});
 assert.equal(result.completed,false);assert.equal(snapshots.length,1);
 assert.deepEqual(snapshots[0],before);assert.deepEqual(result.state,before);assert.deepEqual(state,before);
 assert.equal(result.report.elapsedSinceOpening,0);assert.equal(INCOMPLETE_EXIT_CODE,3);
 for(const options of [{maxSeconds:-1},{snapshotSeconds:0}])assert.throws(()=>continueInheritanceJourney(state,options));
});
