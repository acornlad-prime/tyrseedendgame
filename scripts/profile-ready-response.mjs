/** Bounded headless diagnostic, not a browser input/render acceptance test. */
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {getView,restoreGame,step} from '../src/engine.js';
import {loadCampaignCheckpoint,checkpointHash} from './helpers/campaign-checkpoint-catalog.mjs';
const stats=values=>{const sorted=values.slice().sort((a,b)=>a-b);return {samples:sorted.length,medianMs:sorted[Math.floor(sorted.length/2)]??null,p95Ms:sorted[Math.ceil(sorted.length*.95)-1]??null,maxMs:sorted.at(-1)??null};};
export function profileReadyState(input,{label='provided native state',samples=4}={}){
 assert(Number.isInteger(samples)&&samples>=1&&samples<=10,'Use 1–10 bounded samples');
 const state=restoreGame(structuredClone(input)),before=checkpointHash(state),phases={},views=[],steps=[];
 // Warm module/runtime code without changing the measured native state.
 getView(state,{includePlanning:false});
 for(let i=0;i<samples;i++){
  const start=performance.now();getView(state,{includePlanning:false,profile:(name,ms)=>(phases[name]??=[]).push(ms)});views.push(performance.now()-start);
 }
 assert.equal(checkpointHash(state),before,'Read projection mutated native save');
 // One quarter-second native step per restored copy. Never advance a campaign to prepare input.
 for(let i=0;i<samples;i++){
  const copy=restoreGame(structuredClone(state)),elapsed=copy.elapsed;copy.paused=false;
  const start=performance.now();step(copy,.25);steps.push({wallMs:performance.now()-start,nativeSeconds:copy.elapsed-elapsed,blocked:copy.elapsed===elapsed});
 }
 return {label,stateSha256:before,elapsed:state.elapsed,siteCount:state.sites?.length??0,headlessOnly:true,browserInputAcknowledgementMeasured:false,browserSiteRenderMeasured:false,view:stats(views),phases:Object.fromEntries(Object.entries(phases).map(([key,values])=>[key,stats(values)])),nativeQuarterStep:{...stats(steps.map(x=>x.wallMs)),advancedSamples:steps.filter(x=>x.nativeSeconds>0).length,blockedSamples:steps.filter(x=>x.blocked).length,nativeSeconds:steps.map(x=>x.nativeSeconds)}};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const ids=process.argv.slice(2).filter(x=>!x.startsWith('--'));
 const output=process.argv.slice(2).find(x=>x.startsWith('--output='))?.slice(9);
 const rows=[];
 for(const id of ids.length?ids:['living-native-body','interlocking-feeding-earned','stellarInspected']){
  console.error(`Measuring ready checkpoint ${id}; no campaign preparation or browser launch.`);
  const loaded=loadCampaignCheckpoint(id);rows.push({...profileReadyState(loaded.state,{label:id}),provenance:loaded.provenance.kind});
 }
 const report={version:1,scope:'Bounded Node native projection and quarter-step timings only; not browser p95 acceptance.',measurements:rows};
 if(output)writeFileSync(output,JSON.stringify(report,null,2)+'\n');else console.log(JSON.stringify(report,null,2));
}
