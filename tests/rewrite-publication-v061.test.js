import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {assertPublicationIdentity,verifyPublicationBridge,publicationReplayRequired,replayPaidWithCheckpoint,ACCEPTED_RESULT_SHA,ORIGINAL_VERIFIER_SHA,VERIFIER,HELPER,BRIDGE,ORIGINAL,RETAINED,ORIGINAL_RETAINED,ORIGINAL_RETAINED_SHA} from '../scripts/helpers/rewrite-publication-v061.mjs';
import {loadPublicationSourceBridge} from '../scripts/helpers/rewrite-retained-v061.mjs';
const clone=x=>structuredClone(x),hash=x=>createHash('sha256').update(x).digest('hex');
const bytes=await readFile(new URL('../docs/qa/rewrite-v061/result.json',import.meta.url)),report=JSON.parse(bytes);
const bridge=()=>({kind:'v061-publication-verification-only',acceptedResultSha256:ACCEPTED_RESULT_SHA,originalVerifierSha256:ORIGINAL_VERIFIER_SHA,originalRetainedHelperSha256:ORIGINAL_RETAINED_SHA,currentFiles:{[VERIFIER]:'new-verifier',[HELPER]:'new-helper',[RETAINED]:'new-retained'}});
const current=()=>({...clone(report.build),recipe:{...report.build.recipe,[VERIFIER]:'new-verifier',[RETAINED]:'new-retained'}});
const retained=report.metrics.samples.filter(s=>s.source==='before'||['early','recovery'].includes(s.scene));
test('original accepted bytes and exact two-file publication identity bridge',()=>{assert.equal(hash(bytes),ACCEPTED_RESULT_SHA);assertPublicationIdentity(report.build,current(),bridge());});
test('reject runtime, assets, unchanged recipe, old identity and extra bridge path tampering',()=>{
 for(const edit of [c=>c.sourceSha256='bad',c=>c.assetSha256='bad',c=>c.recipe['scripts/build.mjs']='bad',c=>c.recipe.extra='bad']){const c=current();edit(c);assert.throws(()=>assertPublicationIdentity(report.build,c,bridge()));}
 const a=clone(report.build);a.recipe[VERIFIER]='bad';assert.throws(()=>assertPublicationIdentity(a,current(),bridge()));
 const b=bridge();b.currentFiles.extra='bad';assert.throws(()=>assertPublicationIdentity(report.build,current(),b));
});
test('all seven sustained histories require exact source-bound accepted records',()=>{
 for(const s of retained)assert.equal(publicationReplayRequired(s,retained),false);
 for(const s of report.metrics.samples.filter(s=>!retained.includes(s))){assert.equal(publicationReplayRequired(s,retained),false);const altered=clone(s);altered.terminalStateSha256='bad';assert.throws(()=>publicationReplayRequired(altered,retained));}
 const altered=clone(retained[0]);altered.commands[0].payload.value=1;assert.throws(()=>publicationReplayRequired(altered,retained));
 assert.throws(()=>publicationReplayRequired(retained[0],retained.slice(1)));
 assert.throws(()=>publicationReplayRequired({...retained[0],scene:'unknown'},retained));
 const unverified=clone(retained);unverified[0].replayVerified=false;assert.throws(()=>publicationReplayRequired(unverified[0],unverified));
});
function tiny(){let steps=0;return{get steps(){return steps;},restoreGame:clone,realtimeStepSeconds:()=>.25,advanceRealtime(s){steps++;s.elapsed+=.25;s.value++;},act(s,a){if(a==='planetary-sector-post')s.paid++;if(a==='pause')s.paused=!s.paused;return{ok:true};}};}
const input={elapsed:0,paused:false,value:0,paid:0},checkpoint={elapsed:.5,paused:false,value:2,paid:0},commands=[{at:.5,action:'planetary-sector-post'},{at:1,action:'pause'}],terminal={elapsed:1,paused:true,value:4,paid:1};
test('paid checkpoint inspected before payment in one exact terminal traversal',()=>{const e=tiny();replayPaidWithCheckpoint(input,commands,terminal,checkpoint,e);assert.equal(e.steps,4);});
test('same native-owner scope and tampered prefix/terminal rejection',()=>{
 replayPaidWithCheckpoint(input,commands,terminal,{...checkpoint,selectedSite:'other',openingGuidance:{}},tiny());
 assert.throws(()=>replayPaidWithCheckpoint(input,commands,terminal,{...checkpoint,paid:1},tiny()));
 assert.throws(()=>replayPaidWithCheckpoint(input,commands,{...terminal,value:5},checkpoint,tiny()));
 assert.throws(()=>replayPaidWithCheckpoint(input,commands,{...terminal,paid:2},checkpoint,tiny()));
});
test('missing or duplicate paid commands cannot evade checkpoint assertion',()=>{
 assert.throws(()=>replayPaidWithCheckpoint(input,[{at:1,action:'pause'}],{...terminal,paid:0},checkpoint,tiny()));
 assert.throws(()=>replayPaidWithCheckpoint(input,[commands[0],commands[0],commands[1]],{...terminal,paid:2},checkpoint,tiny()));
});
test('filesystem bridge rejects original-result, archived-verifier and current helper tampering',async()=>{
 const root=await mkdtemp(join(tmpdir(),'v061-publication-'));try{
  const put=async(p,b)=>{await mkdir(dirname(join(root,p)),{recursive:true});await writeFile(join(root,p),b);};
  const original=await readFile(new URL('../docs/qa/rewrite-v061-publication/original-verifier.mjs',import.meta.url));
  const b=bridge();b.currentFiles={[VERIFIER]:hash('verifier'),[HELPER]:hash('helper'),[RETAINED]:hash('retained')};const c=current();c.recipe[VERIFIER]=b.currentFiles[VERIFIER];c.recipe[RETAINED]=b.currentFiles[RETAINED];
  await put(ORIGINAL_RETAINED,await readFile(new URL('../docs/qa/rewrite-v061-publication/original-retained-helper.mjs',import.meta.url)));await put(RETAINED,'retained');await put(ORIGINAL,original);await put(VERIFIER,'verifier');await put(HELPER,'helper');await put(BRIDGE,JSON.stringify(b));
  const args={root,resultBytes:bytes,accepted:report.build,current:c};await verifyPublicationBridge(args);
  await assert.rejects(verifyPublicationBridge({...args,resultBytes:Buffer.concat([bytes,Buffer.from(' ')] )}));
  await put(ORIGINAL,'bad');await assert.rejects(verifyPublicationBridge(args));await put(ORIGINAL,original);
  await put(HELPER,'bad');await assert.rejects(verifyPublicationBridge(args));
 }finally{await rm(root,{recursive:true,force:true});}
});

test('offline source proof rejects caller flag, changed complete tree and changed accepted bytes',async()=>{
 await assert.rejects(loadPublicationSourceBridge('unchecked'));
 const root=await mkdtemp(join(tmpdir(),'v061-source-proof-'));try{
  const p=join(root,'docs/qa/rewrite-v061/result.json');await mkdir(dirname(p),{recursive:true});await writeFile(p,bytes);await mkdir(join(root,'src'));await writeFile(join(root,'src','changed.js'),'different runtime');
  await assert.rejects(loadPublicationSourceBridge(report.build.sourceSha256,{root}),/changed runtime/);
  await writeFile(p,Buffer.concat([bytes,Buffer.from(' ')]));await assert.rejects(loadPublicationSourceBridge(report.build.sourceSha256,{root}));
 }finally{await rm(root,{recursive:true,force:true});}
});
