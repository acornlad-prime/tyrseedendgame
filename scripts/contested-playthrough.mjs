// Review console: public commands, time and UI-equivalent known-place selection.
// Never injects resources, history, capabilities or completed work.
// Usage: node scripts/contested-playthrough.mjs SAVE init [SOURCE_JSON]
//        node scripts/contested-playthrough.mjs SAVE view [VIEW_KEY]
//        node scripts/contested-playthrough.mjs SAVE inspect KNOWN_SITE_ID
//        node scripts/contested-playthrough.mjs SAVE action ACTION [JSON_PAYLOAD]
//        node scripts/contested-playthrough.mjs SAVE advance SECONDS
import {readFileSync,writeFileSync,appendFileSync,existsSync,mkdirSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {createGame,restoreGame,getView,act,step} from '../src/engine.js';
const [fileArg,mode,arg,payload]=process.argv.slice(2);
assert(fileArg&&['init','view','inspect','action','advance'].includes(mode),'Specify SAVE and init/view/inspect/action/advance.');
const file=resolve(fileArg),journal=file+'.journal.jsonl';
let state;
const start=performance.now();
const log=entry=>{mkdirSync(dirname(file),{recursive:true});appendFileSync(journal,JSON.stringify({at:new Date().toISOString(),elapsed:state.elapsed,...entry})+'\n');};
const save=()=>{assert.deepEqual(restoreGame(structuredClone(state)),state,'Review save must restore exactly.');writeFileSync(file,JSON.stringify(state));};
if(mode==='init'){
 assert(!existsSync(file),'Use a new review save; never overwrite an existing life.');
 if(arg){const bytes=readFileSync(resolve(arg));state=restoreGame(JSON.parse(bytes));log({kind:'init',source:resolve(arg),sourceSha256:createHash('sha256').update(bytes).digest('hex'),method:'Restored existing campaign; no injected progress.'});}
 else{state=createGame();log({kind:'init',method:'Fresh public createGame; no injected progress.'});}
 save();
}else{
 state=restoreGame(JSON.parse(readFileSync(file,'utf8')));
 if(mode==='inspect'){
  assert(state.sites.some(t=>t.id===arg&&t.discovered),'Inspect an already known place only.');
  state.selectedSite=arg;log({kind:'inspect',siteId:arg,method:'Same selectedSite-only navigation used by the public app.'});save();
 }else if(mode==='action'){
  const p=payload?JSON.parse(payload):{},result=act(state,arg,p);log({kind:'action',action:arg,payload:p,result});save();console.log(JSON.stringify(result));
 }else if(mode==='advance'){
  const seconds=Number(arg);assert(Number.isFinite(seconds)&&seconds>0&&seconds<=600,'Advance 0–600 simulation seconds per review chunk.');
  const opening=state.elapsed;
  const resume=state.paused?act(state,'pause'):null;
  for(let i=0;i<Math.ceil(seconds/.25);i++){
   if(state.ending||state.paused)break;
   const before=state.elapsed;step(state,Math.min(.25,seconds-(state.elapsed-opening))/state.speed);
   if(state.elapsed===before||state.elapsed-opening>=seconds-1e-8)break;
  }
  log({kind:'advance',requestedSeconds:seconds,actualSeconds:state.elapsed-opening,resume,wallSeconds:(performance.now()-start)/1000});save();
 }
}
const view=getView(state),summary={elapsed:state.elapsed,paused:state.paused,ending:state.ending,selectedSite:state.selectedSite,event:state.event,objective:view.objective,phase:view.phaseLabel,availableBiomass:view.availableBiomass,ownedCount:view.ownedCount};
if(mode==='view'&&arg)console.log(JSON.stringify(arg==='state-summary'?summary:view[arg]??null,null,2));
else console.log(JSON.stringify({...summary,contested:Object.fromEntries(['contestedFreight','contestedBody','contestedPolitics','contestedStrategy'].map(k=>[k,view[k]?{visible:view[k].visible,local:view[k].sites?.find(t=>(t.siteId||t.id)===state.selectedSite),history:view[k].history?.slice(-4)}:null]))},null,2));
