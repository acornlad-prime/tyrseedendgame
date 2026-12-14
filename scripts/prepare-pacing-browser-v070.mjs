/** Prepare two immutable earned boundaries; no simulation or commands. */
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {restoreGame,quotePlanetaryInvasion} from '../src/engine.js';
import {fingerprintFiles} from './build.mjs';
export const INPUTS_V070='docs/qa/pacing-v070/browser-inputs.json';
export const sha256=value=>createHash('sha256').update(typeof value==='string'||Buffer.isBuffer(value)?value:JSON.stringify(value)).digest('hex');
export const INPUT_SPECS_V070=[
 {id:'named-access',rawSha256:'095c90b11b28bb51091a09881e7585dc4d33eaf0ef352b255123e3a37d13fbd3',theaterId:'as_west',action:'planetary-invasion-cleanup-start',payload:{theaterId:'as_west',sourceKeys:['named:saltfront'],commitment:'resupply',confirm:true}},
 {id:'paid-surge',rawSha256:'bf66a6b4c57c03a1d80fd28d1054e864e3d813127e357cf625ad65708976bf50',theaterId:'oc_australia',action:'planetary-metabolism-surge',payload:{theaterId:'oc_australia',target:'maturation',seconds:20,confirm:true}}
];
export async function preparePacingBrowserV070(){
 const source=await fingerprintFiles('src'),fixtures={};await mkdir('docs/qa/pacing-v070/inputs',{recursive:true});
 for(const spec of INPUT_SPECS_V070){
  const sourcePath=`artifacts/browser-checkpoints/sha256/${spec.rawSha256}/save.json`,bytes=await readFile(sourcePath);assert.equal(sha256(bytes),spec.rawSha256);
  const state=restoreGame(JSON.parse(bytes));assert.equal(state.paused,true);assert.equal(state.event,null);assert.equal(state.ending,null);assert(!state.lifeStory?.pending);const before=sha256(state),quote=quotePlanetaryInvasion(state,spec.action,spec.payload);assert(quote.ok,quote.reason);assert.equal(sha256(state),before);
  if(spec.id==='named-access'){assert.equal(state.planetaryTheaters.theaters[spec.theaterId].stockKg,0);assert.equal(state.planetaryTheaters.theaters[spec.theaterId].population,0);assert.deepEqual(quote.scope.sourceKeys,spec.payload.sourceKeys);}
  else {assert(state.planetaryMetabolism.nodes[spec.theaterId].broods.length>0);assert(quote.costKg>0);}
  const path=`docs/qa/pacing-v070/inputs/${spec.id}.json`,raw=JSON.stringify(state);assert.deepEqual(JSON.parse(JSON.stringify(restoreGame(JSON.parse(raw)))),JSON.parse(raw));await writeFile(path,raw);
  fixtures[spec.id]={...spec,path,sha256:sha256(raw),quote,provenance:{kind:'earned-derived',sourcePath,rawSha256:spec.rawSha256,normalization:'Native current-save restore only; already paused. No commands, ticks or grants.',assistance:[]}};
 }
 assert.equal((await fingerprintFiles('src')).sha256,source.sha256);const report={kind:'pacing-v070-browser-inputs',sourceSha256:source.sha256,stepsRun:0,commandsIssued:0,fixtures};await writeFile(INPUTS_V070,JSON.stringify(report,null,2)+'\n');return report;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))console.log(JSON.stringify(await preparePacingBrowserV070()));
