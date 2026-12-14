#!/usr/bin/env node
/** One independent bounded segment. All outputs are new directories, never user saves. */
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,renameSync,appendFileSync,readdirSync} from 'node:fs';
import {resolve,join,relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {gunzipSync,gzipSync} from 'node:zlib';
import {runSegment,checkpointEnvelope,restoreSegmentCheckpoint,hash} from './helpers/campaign-segment-runner.mjs';
const args=Object.fromEntries(process.argv.slice(2).map(arg=>{assert(/^--[a-z-]+=.+$/.test(arg),`Use --key=value: ${arg}`);const i=arg.indexOf('=');return [arg.slice(2,i),arg.slice(i+1)];}));
for(const key of Object.keys(args))assert(['checkpoint','resume','scenario','plan','output','mode'].includes(key),`Unknown option ${key}`);
assert(args.output,'A new --output directory is required');
assert([args.checkpoint,args.resume,args.scenario].filter(Boolean).length===1,'Choose exactly one --checkpoint, --resume, or --scenario');
let loaded,plan;
if(args.resume){const bytes=readFileSync(resolve(args.resume)); loaded=restoreSegmentCheckpoint(JSON.parse(args.resume.endsWith('.gz')?gunzipSync(bytes):bytes));loaded.provenance={...loaded.provenance,parentSegmentSha256:hash(loaded.state)};}
else {
  const {loadCampaignCheckpoint,campaignScenarios}=await import('./helpers/campaign-checkpoint-catalog.mjs');
  if(args.scenario){const scenario=campaignScenarios().find(s=>s.id===args.scenario);assert(scenario,`Unknown scenario ${args.scenario}`);loaded=loadCampaignCheckpoint(scenario.checkpointId);plan=scenario.plan;}
  else loaded=loadCampaignCheckpoint(args.checkpoint);
}
if(args.plan)plan=JSON.parse(readFileSync(resolve(args.plan),'utf8'));
assert(plan,'Supply --plan or select a catalog scenario');
const root=fileURLToPath(new URL('../',import.meta.url));
const list=directory=>readdirSync(directory,{withFileTypes:true}).flatMap(e=>e.isDirectory()?list(join(directory,e.name)):[join(directory,e.name)]);
const sourceFiles=[...list(join(root,'src')),...list(join(root,'scripts/helpers')),join(root,'scripts/campaign-segment.mjs')].sort();
loaded.provenance={...loaded.provenance,execution:{scenario:args.scenario || null,planSha256:hash(plan),sourceRevision:execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),sourceSha256:hash(sourceFiles.map(p=>[relative(root,p),readFileSync(p,'utf8')]))}};
const output=resolve(args.output);mkdirSync(output); // Existing output is always rejected.
const mode=args.mode || 'functional';
function atomic(name,bytes){const dest=join(output,name),temp=dest+'.tmp';writeFileSync(temp,bytes);renameSync(temp,dest);}
function save(state,report,assistance){const envelope=checkpointEnvelope(state,loaded.provenance,report,assistance);atomic('checkpoint.json.gz',gzipSync(JSON.stringify(envelope)));atomic('report.json',JSON.stringify({...report,provenance:loaded.provenance,stateSha256:envelope.stateSha256},null,2)+'\n');}
// A valid initial checkpoint survives an externally killed process. Final writes are atomic.
save(loaded.state,{mode,reason:'initialized',scenario:args.scenario || null},loaded.assistance || {externalInputs:[],totalExternalBiomass:0});
const result=runSegment(loaded.state,plan,{mode,provenance:loaded.provenance,sourceValidationMode:loaded.validationMode,assistance:loaded.assistance,onEvent:e=>appendFileSync(join(output,'events.jsonl'),JSON.stringify(e)+'\n'),onCheckpoint:save});
console.log(JSON.stringify({...result.report,output}));
if(['failure','exception','stalled'].includes(result.report.reason))process.exitCode=2;
else if(!result.report.completedExpected)process.exitCode=3;

