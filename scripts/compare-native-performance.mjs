/** Bounded A/B comparison on one immutable saved state; never writes the campaign. */
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import * as candidate from '../src/engine.js';
const [baselinePath,checkpointPath,outputPath,mode='step']=process.argv.slice(2);
if(!baselinePath||!checkpointPath||!outputPath||!['step','view','view-planning'].includes(mode))throw Error('Usage: node scripts/compare-native-performance.mjs BASELINE_ENGINE CHECKPOINT_GZ OUTPUT_JSON [step|view|view-planning]');
const baseline=await import(pathToFileURL(resolve(baselinePath)));
const bytes=readFileSync(checkpointPath),input=JSON.parse(gunzipSync(bytes));
const base=baseline.restoreGame(structuredClone(input.state));
assert.deepEqual(candidate.restoreGame(structuredClone(input.state)),base);
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const rows=[];let expected;
for(const [name,engine]of [['baseline',baseline],['candidate',candidate],['candidate',candidate],['baseline',baseline]]){
 const s=structuredClone(base),started=performance.now();
 const value=mode.startsWith('view')?engine.getView(s,{includePlanning:mode==='view-planning'}):(engine.step(s,1),s);
 const ms=performance.now()-started;
 if(expected===undefined)expected=structuredClone(value);else assert.deepEqual(value,expected);
 assert.deepEqual(engine.restoreGame(structuredClone(s)),s);
 if(mode.startsWith('view'))assert.deepEqual(s,base);
 rows.push({name,ms,elapsed:s.elapsed,hash:hash(value),stateHash:hash(s)});console.log(JSON.stringify(rows.at(-1)));
}
writeFileSync(outputPath,JSON.stringify({mode,checkpointSha256:createHash('sha256').update(bytes).digest('hex'),initialElapsed:base.elapsed,speed:base.speed,rows},null,2)+'\n');
