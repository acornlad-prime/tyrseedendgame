#!/usr/bin/env node
/** Current-version inputs: earned colony path plus explicitly authored diagnostics. */
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createColonyHumanBrowserFixture} from './helpers/colony-human-browser-fixture-v058.mjs';
import {colonyFieldDamage} from '../src/colony-fields.js';
import {restoreGame,getView,act} from '../src/engine.js';
import {verifyFreshColonyJournal} from './fresh-colony-path-v058.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
export async function prepareEarnedColonyInput(output='docs/qa/v058-colony-inputs'){
 const path='docs/qa/v058-fresh-path/colony-004/checkpoint.json',bytes=await readFile(path),input=JSON.parse(bytes);
 assert.deepEqual(verifyFreshColonyJournal(input.records),input.proof);
 assert.deepEqual(restoreGame(structuredClone(input.state)),input.state,'Fresh earned input must remain current-schema valid');
 const v=getView(input.state,{includePlanning:false});assert.equal(v.microbialOrigin.stage,'emerged');
 assert.equal(v.colonyFields.patches.length,2);assert.equal(input.state.paused,true);
 assert(!input.state.event&&!input.state.ending&&!input.state.lifeStory?.pending);
 await mkdir(output,{recursive:true});const raw=JSON.stringify(input.state),statePath=output+'/earned-colony.json';await writeFile(statePath,raw);
 const entry={id:'earned-colony',path:statePath,sha256:sha(raw),provenance:'Actual fresh public native path; no grants or authored owner values',proofPath:path,proofSha256:sha(bytes),elapsed:input.state.elapsed,sourceFingerprint:input.sourceFingerprint};
 await writeFile(output+'/earned-entry.json',JSON.stringify(entry,null,2)+'\n');
 const injured=structuredClone(input.state),patch=injured.colonyFields.patches[0],lost=patch.anatomy.transport;
 assert.equal(colonyFieldDamage(injured,{patchId:patch.id,system:'transport',kg:lost,sourceId:'authored-desktop-diagnostic-injury'}).ok,true);
 assert.deepEqual(restoreGame(structuredClone(injured)),injured);
 const injuryRaw=JSON.stringify(injured),injuryPath=output+'/authored-injury.json';await writeFile(injuryPath,injuryRaw);
 const injury={id:'authored-injury',path:injuryPath,sha256:sha(injuryRaw),provenance:'Authored diagnostic damage applied through native material-loss owner to a copy of earned-colony; not an earned hostile encounter',derivedFromSha256:entry.sha256,damage:{patchId:patch.id,system:'transport',kg:lost,sourceId:'authored-desktop-diagnostic-injury'}};
 await writeFile(output+'/injury-entry.json',JSON.stringify(injury,null,2)+'\n');return {entry,injury};
}
if(process.argv.includes('--prepare-earned'))console.log(JSON.stringify(await prepareEarnedColonyInput(),null,2));

export async function prepareHumanColonyInput(output='docs/qa/v058-colony-inputs'){
 const f=createColonyHumanBrowserFixture();assert.deepEqual(restoreGame(structuredClone(f.state)),f.state);await mkdir(output,{recursive:true});const raw=JSON.stringify(f.state),path=output+'/human-response.json';await writeFile(path,raw);const entry={id:'human-response',path,sha256:sha(raw),provenance:f.provenance,selected:f.selected};await writeFile(output+'/human-entry.json',JSON.stringify(entry,null,2)+'\n');return entry;
}
if(process.argv.includes('--prepare-human'))console.log(JSON.stringify(await prepareHumanColonyInput(),null,2));

export async function importLateColonyInputs(from,output='docs/qa/v058-colony-inputs'){
 const entries=[];for(const file of (await readdir(from)).filter(x=>/^late-.*\.json$/.test(x)).sort()){
 const bytes=await readFile(from+'/'+file),f=JSON.parse(bytes);assert(f.id&&f.state&&f.provenance);assert.deepEqual(restoreGame(structuredClone(f.state)),f.state);assert(!f.state.event&&!f.state.ending);const preparationCommands=[];if(!f.state.paused){const beforeSha256=sha(JSON.stringify(f.state));assert.equal(act(f.state,'pause',{}).ok,true);preparationCommands.push({action:'pause',payload:{},at:f.state.elapsed,beforeSha256,afterSha256:sha(JSON.stringify(f.state))});}assert.deepEqual(restoreGame(structuredClone(f.state)),f.state);
 const raw=JSON.stringify(f.state),path=output+'/'+f.id+'.json';await writeFile(path,raw);const proofPath=output+'/'+f.id+'-provenance.json';await writeFile(proofPath,bytes);
 entries.push({id:f.id,path,sha256:sha(raw),proofPath,proofSha256:sha(bytes),selected:f.selected,provenance:f.provenance,preparationCommands});}
 await writeFile(output+'/late-entries.json',JSON.stringify(entries,null,2)+'\n');return entries;
}
export async function sealColonyInputManifest(output='docs/qa/v058-colony-inputs'){
 const entries=[JSON.parse(await readFile(output+'/earned-entry.json')),JSON.parse(await readFile(output+'/injury-entry.json')),JSON.parse(await readFile(output+'/human-entry.json')),...JSON.parse(await readFile(output+'/late-entries.json'))];
 for(const id of ['late-regional-ready','late-focus-ready','late-network-ready','late-hunt-staged','late-hunt-surveyed','late-hunt-returning'])assert(entries.some(e=>e.id===id),'Missing actual diagnostic '+id);
 const manifest={kind:'v058-colony-inputs',version:1,entries,scope:'One fresh earned colony; one explicitly authored native-owned injury; one authored human-capacity scenario; and disclosed bounded continuations of earlier earned planetary life. Not one all-earned v058 campaign.'};await writeFile(output+'/manifest.json',JSON.stringify(manifest,null,2)+'\n');return manifest;
}
const lateArg=process.argv.find(x=>x.startsWith('--import-late='));if(lateArg)console.log(JSON.stringify(await importLateColonyInputs(lateArg.slice(14)),null,2));
if(process.argv.includes('--seal'))console.log(JSON.stringify(await sealColonyInputManifest(),null,2));
