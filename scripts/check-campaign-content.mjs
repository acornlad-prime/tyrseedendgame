#!/usr/bin/env node
// Read-only obligation check. Never generates checkpoints or runs campaigns.
import {execFileSync} from 'node:child_process';
import {selectCampaignScenarios,CATALOG_ROOT} from './helpers/campaign-checkpoint-catalog.mjs';
const args=process.argv.slice(2);let paths=args;
if(args[0]==='--base') {
 if(args.length!==2||args[1].startsWith('-'))throw Error('Usage: --base <commit> OR explicit changed paths');
 paths=execFileSync('git',['diff','--name-only',`${args[1]}...HEAD`],{cwd:CATALOG_ROOT,encoding:'utf8'}).trim().split('\n').filter(Boolean);
}
if(!paths.length)throw Error('Supply changed paths or --base <commit>; an empty check is not evidence.');
const result=selectCampaignScenarios(paths);console.log(JSON.stringify(result,null,2));
if(result.unmapped.length){console.error('Changed source modules need a checkpoint-backed scenario or a specific documented exemption in maintenance.json.');process.exitCode=1;}
