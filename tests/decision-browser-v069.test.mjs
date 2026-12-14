import test from 'node:test';import assert from 'node:assert/strict';
import {BROWSER_CHECKS_V069} from '../scripts/helpers/decision-browser-cases-v069.mjs';
import {assertResumeV069,assertDecisionBrowserReportV069} from '../scripts/verify-decision-pass-v069.mjs';
const build={sourceSha256:'a'.repeat(64),recipe:{runner:'b'.repeat(64)},inputManifestSha256:'c'.repeat(64)};
test('v069 cases are distinct changed flows with independent resettable inputs',()=>{assert.equal(new Set(BROWSER_CHECKS_V069.map(c=>c.id)).size,11);for(const c of BROWSER_CHECKS_V069){assert.equal(typeof c.run,'function');assert(c.input);}assert.equal(BROWSER_CHECKS_V069.find(c=>c.id==='frontier-feeding-owner-comprehension').input,'frontier');});
test('resume retains passed checks only, never failed or unreached',()=>{const r={kind:'decision-browser-v069',build,sessions:[{name:'pass',errors:[],checks:[{executed:true}]},{name:'fail',errors:[],checks:[{executed:false}]},{name:'crash',errors:['error'],checks:[{executed:true}]}]};assert.deepEqual([...assertResumeV069(r,build)],['pass']);assert.throws(()=>assertResumeV069(r,{...build,sourceSha256:'d'.repeat(64)}));assert.throws(()=>assertResumeV069(r,{...build,recipe:{runner:'e'.repeat(64)}}));});
test('report distinguishes cloud-local evidence from CI and refuses invented run identity',()=>{const r={kind:'decision-browser-v069',passed:true,campaignAcceptance:false,browserChecksRun:true,humanStudy:false,build,caseDefinitions:BROWSER_CHECKS_V069.map(({id,input,terminalPolicy})=>({id,input,terminalPolicy:terminalPolicy||'read-only'})),errors:[],elapsedMs:120,execution:{environment:'cloud-local',sourceCommit:'a'.repeat(40),runId:null,runUrl:null},sessions:BROWSER_CHECKS_V069.map(c=>({name:c.id,errors:[],checks:[{id:c.id,executed:true}],screens:[{horizontalOverflow:false}]}))};assert.doesNotThrow(()=>assertDecisionBrowserReportV069(r,build));assert.throws(()=>assertDecisionBrowserReportV069({...r,execution:{...r.execution,runId:'123'}},build));assert.throws(()=>assertDecisionBrowserReportV069({...r,humanStudy:true},build));});


test('fresh evidence output creates missing parents but refuses an existing final directory',async()=>{
 const {mkdtemp,stat,writeFile,readFile,rm}=await import('node:fs/promises');
 const {join}=await import('node:path'),{tmpdir}=await import('node:os');
 const {createDecisionOutputV069}=await import('../scripts/decision-browser-v069.mjs');
 const root=await mkdtemp(join(tmpdir(),'decision-v069-output-'));
 try{
  const output=join(root,'missing','parents','decision-pass-v069');
  await createDecisionOutputV069(output);
  assert((await stat(output)).isDirectory());
  const evidence=join(output,'preserved-evidence.txt');
  await writeFile(evidence,'keep existing evidence');
  await assert.rejects(createDecisionOutputV069(output),{code:'EEXIST'});
  assert.equal(await readFile(evidence,'utf8'),'keep existing evidence');
 }finally{await rm(root,{recursive:true,force:true});}
});
