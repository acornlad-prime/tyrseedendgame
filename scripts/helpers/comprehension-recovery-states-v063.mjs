/** Bounded native cancellation evidence from the accepted authored-capacity input.
 * No grants, direct state edits, forced arrivals, selected decisions or browser waits.
 */
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {act,restoreGame,step} from '../../src/engine.js';
import {json,replay,sha256} from '../verify-gameplay-v061.mjs';

export const RECOVERY_INPUT_V063={
 path:'docs/qa/v061-gameplay-inputs/battlefield-recovery.json',
 sha256:'6b1029b367ea554350fbf789b3d2da32c6726056ba1f8d4a9aa2e0e2586c6d8a',
 manifestPath:'docs/qa/v061-gameplay-inputs/manifest.json',
};
const defaultRoot=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
const interrupted=s=>s.event||s.lifeStory?.pending||s.ending;

export async function prepareComprehensionRecoveryStatesV063({out,root=defaultRoot,budgetSeconds=120}={}){
 assert(out,'Supply a separate output directory for native evidence.');
 assert(Number.isFinite(budgetSeconds)&&budgetSeconds>0&&budgetSeconds<=120,'The continuation budget must be between 0 and 120 simulation seconds.');
 out=resolve(out);await mkdir(out,{recursive:true});
 const inputBytes=await readFile(join(root,RECOVERY_INPUT_V063.path));
 assert.equal(sha256(inputBytes),RECOVERY_INPUT_V063.sha256,'Accepted recovery input changed.');
 const manifestBytes=await readFile(join(root,RECOVERY_INPUT_V063.manifestPath));
 const entry=JSON.parse(manifestBytes).entries.find(x=>x.id==='battlefield-recovery');
 assert.equal(entry.path,RECOVERY_INPUT_V063.path);assert.equal(entry.sha256,RECOVERY_INPUT_V063.sha256);
 assert.equal(entry.provenance.kind,'authored-capacity-native-continuation');
 assert.deepEqual(entry.selected,{action:'battlefield-recover',payload:{siteId:'city',destinationId:'quarry',groupIds:['g4','g5'],remainsId:'remains-city',amountKg:52}});
 const input=JSON.parse(inputBytes),s=restoreGame(json(input)),commands=[],stages=[];
 assert.deepEqual(json(s),input,'Only an exact current-save restore is accepted.');
 assert(s.paused&&!interrupted(s));assert.equal(s.speed,1);assert.equal(s._carry,0);
 const result={kind:'v063-recovery-native-cancellation-states',passed:false,browserChecksRun:false,budgetSeconds,nativeStepSeconds:.25,input:{...RECOVERY_INPUT_V063,manifestSha256:sha256(manifestBytes)},provenance:{kind:entry.provenance.kind,description:entry.provenance.description,limitation:'Authored initial capacity followed by native public operations; not an earned full glacier campaign. This continuation adds no grants or fabricated outcomes.'},sources:[],stages};
 for(const path of ['src/engine.js','src/forces.js','src/forces-recovery.js','scripts/helpers/comprehension-recovery-states-v063.mjs'])result.sources.push({path,sha256:sha256(await readFile(join(root,path)))});
 const put=async(path,value)=>{const bytes=JSON.stringify(value,null,2)+'\n';await writeFile(join(out,path),bytes);return {path,sha256:sha256(bytes)};};
 const command=(action,payload={})=>{
  assert(!interrupted(s),'Unexpected native decision or ending; no automatic choice is permitted.');
  const at=s.elapsed,r=act(s,action,payload);assert(r.ok,`${action}: ${r.reason||r.message}`);commands.push({at,action,payload:json(payload)});
 };
 const last=()=>s.forces.recovery.jobs.at(-1);
 const capture=async(id,filename)=>{
  assert(!interrupted(s),'Stop before capturing an unexpected decision as an ordinary stage.');
  if(!s.paused)command('pause');
  const state=json(s);assert.deepEqual(json(restoreGame(json(state))),state);
  replay(input,commands,state);
  const file=await put(filename,state),journal=await put(filename.replace(/\.json$/,'-commands.json'),commands);
  const stage={id,...file,elapsed:s.elapsed,paused:s.paused,status:last().status,stopRequested:last().stopRequested,job:json(last()),remains:json(s.forces.recovery.remains),groups:s.forces.groups.filter(g=>last().groupIds.includes(g.id)).map(g=>({id:g.id,location:json(g.location),capitalKg:g.capital.reduce((n,v)=>n+v,0),carriedFoodKg:g.biomass})),journal,replayVerified:true};
  stages.push(stage);return stage;
 };
 const advance=predicate=>{
  if(s.paused)command('pause');
  while(!predicate()){
   assert(!interrupted(s),'Unexpected native decision or ending; stop without selecting it.');
   assert(s.elapsed-input.elapsed+.25<=budgetSeconds,'Native continuation reached its simulation-time budget.');
   const at=s.elapsed;step(s,.25);assert.equal(s.elapsed,at+.25,'Native stepping was blocked or changed cadence.');
  }
 };
 result.inputCopy=await put('recovery-input.json',input);
 try{
  command(entry.selected.action,entry.selected.payload);assert.equal(last().status,'collecting');
  await capture('collecting','recovery-collecting.json');
  advance(()=>last().status==='transporting');await capture('transporting','recovery-transporting.json');
  command('force-recovery-stop',{id:last().id});assert(last().stopRequested);assert.equal(last().status,'transporting');
  await capture('stopRequested','recovery-stop-requested.json');
  advance(()=>['completed','cancelled','lost'].includes(last().status));
  assert.equal(last().status,'cancelled');assert.equal(last().cargoKg,0);assert.equal(last().returnedRawKg,52);assert.equal(last().recoveredKg,0);
  assert(s.forces.groups.filter(g=>last().groupIds.includes(g.id)).every(g=>g.location.kind==='site'&&g.location.siteId==='quarry'));
  await capture('cancelled','recovery-cancelled.json');result.passed=true;result.stopReason='Native physical return completed; raw load released at destination without processing.';
 }catch(error){
  result.error=String(error.stack||error);result.stopReason=interrupted(s)?'unexpected-native-decision-or-ending':'bounded-continuation-failed';
  if(!s.paused&&!interrupted(s))command('pause');
  result.failureState=await put('recovery-failure-state.json',json(s));
 }
 result.nativeElapsedSeconds=s.elapsed-input.elapsed;result.commandJournal=await put('recovery-command-journal.json',commands);
 result.manifest=await put('recovery-states-manifest.json',result);
 return {...result,out,statePaths:Object.fromEntries(stages.map(stage=>[stage.id,join(out,stage.path)]))};
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const out=process.argv.find(x=>x.startsWith('--out='))?.slice(6);assert(out,'Use --out=/absolute/separate/evidence-directory');
 const result=await prepareComprehensionRecoveryStatesV063({out});
 console.log(JSON.stringify({passed:result.passed,out:result.out,statePaths:result.statePaths,nativeElapsedSeconds:result.nativeElapsedSeconds,commandJournal:result.commandJournal,manifest:result.manifest,error:result.error},null,2));
 if(!result.passed)process.exitCode=1;
}
