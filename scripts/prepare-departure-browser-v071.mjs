/** Current restore of immutable earned native boundaries; no progress or grants. */
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {restoreGame,quotePlanetaryInvasion} from '../src/engine.js';
import {fingerprintFiles} from './build.mjs';
export const INPUTS_V071='docs/qa/departure-v071/browser-inputs.json';
export const SOURCE_INPUTS_V071='docs/qa/departure-v071/browser-source-inputs.json';
export const sha256=value=>createHash('sha256').update(typeof value==='string'||Buffer.isBuffer(value)?value:JSON.stringify(value)).digest('hex');
export function sourceStateV071(bytes,path){const parsed=JSON.parse(path.endsWith('.gz')?gunzipSync(bytes):bytes);return parsed.state||parsed;}
export async function prepareDepartureBrowserV071(){
 const source=await fingerprintFiles('src'),specs=JSON.parse(await readFile(SOURCE_INPUTS_V071)),fixtures={};await mkdir('docs/qa/departure-v071/inputs',{recursive:true});
 assert.deepEqual(specs.assistance,[]);assert.deepEqual(specs.fixtures.map(f=>f.id),['preparation','equipped-hunt','capture','ending']);
 for(const spec of specs.fixtures){
  const bytes=await readFile(spec.sourcePath);assert.equal(sha256(bytes),spec.rawSha256);const state=restoreGame(sourceStateV071(bytes,spec.sourcePath));state.paused=true;const before=sha256(state),quote=spec.action?quotePlanetaryInvasion(state,spec.action,spec.payload):null;assert(!spec.action||quote.ok,quote?.reason);assert.equal(sha256(state),before);assert.equal(!!state.ending,false);
  const path=`docs/qa/departure-v071/inputs/${spec.id}.json`,raw=JSON.stringify(state);assert.deepEqual(JSON.parse(JSON.stringify(restoreGame(JSON.parse(raw)))),JSON.parse(raw));await writeFile(path,raw);
  fixtures[spec.id]={...spec,path,sha256:sha256(raw),quote,provenance:{kind:'earned-derived',sourcePath:spec.sourcePath,rawSha256:spec.rawSha256,earnedReport:specs.earnedReport,normalization:'Native current-save restore and paused display only. No commands, ticks or grants.',assistance:[]}};
 }
 assert.equal((await fingerprintFiles('src')).sha256,source.sha256);const report={kind:'departure-v071-browser-inputs',sourceSha256:source.sha256,stepsRun:0,commandsIssued:0,fixtures};await writeFile(INPUTS_V071,JSON.stringify(report,null,2)+'\n');return report;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))console.log(JSON.stringify(await prepareDepartureBrowserV071()));
