#!/usr/bin/env node
/** Small independent scenario queue: each worker is a separate native process. */
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
import {campaignScenarios} from './helpers/campaign-checkpoint-catalog.mjs';
const args=Object.fromEntries(process.argv.slice(2).map(a=>{assert(/^--[a-z-]+=.+$/.test(a));const i=a.indexOf('=');return[a.slice(2,i),a.slice(i+1)];}));
for(const k of Object.keys(args))assert(['scenarios','output','jobs','mode'].includes(k),`Unknown option ${k}`);
assert(args.output && args.scenarios,'Specify --scenarios=id,id and a new --output directory');
const jobs=Number(args.jobs || 1);assert([1,2].includes(jobs),'Use --jobs=1 or 2');
const ids=args.scenarios.split(','),available=new Set(campaignScenarios().map(s=>s.id));
assert(new Set(ids).size===ids.length && ids.every(id=>available.has(id)),'Choose unique catalog scenario IDs');
const output=resolve(args.output);mkdirSync(output);let next=0;const results=[];
async function worker(){while(next<ids.length){const id=ids[next++];const result=await new Promise(resolveResult=>{
 const child=spawn(process.execPath,[fileURLToPath(new URL('./campaign-segment.mjs',import.meta.url)),`--scenario=${id}`,`--output=${join(output,id)}`,`--mode=${args.mode || 'functional'}`],{stdio:['ignore','pipe','pipe'],timeout:130000});
 let stdout='',stderr='';child.stdout.on('data',b=>{stdout+=b;});child.stderr.on('data',b=>{stderr+=b;});child.on('error',error=>{stderr+=error.message;});child.on('close',(code,signal)=>resolveResult({id,code,signal,stdout,stderr}));
 });results.push(result);console.log(JSON.stringify({id,code:result.code,signal:result.signal}));}}
await Promise.all(Array.from({length:Math.min(jobs,ids.length)},worker));
writeFileSync(join(output,'batch-report.json'),JSON.stringify({jobs,results},null,2)+'\n');
if(results.some(r=>r.code!==0))process.exitCode=2;

