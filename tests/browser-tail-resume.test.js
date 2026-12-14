import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {loadBrowserTailResume,validateBrowserTailEvidence,loadCompletedBrowserEvidence,validateCompletedBrowserEvidence} from '../scripts/helpers/browser-tail-resume.mjs';
const manifest=JSON.parse(readFileSync(new URL('../docs/qa/v034/browser-tail-evidence/manifest.json',import.meta.url)));
const prior=JSON.parse(readFileSync(new URL('../docs/qa/v034/browser-tail-evidence/prior-result.json',import.meta.url)));
test('explicit resume verifies all real prior checks and unchanged runtime inputs; default inherits none',()=>{
 assert.equal(loadBrowserTailResume({root:process.cwd(),labels:manifest.scenarioLabels}),null);
 const result=loadBrowserTailResume({root:process.cwd(),labels:manifest.scenarioLabels,mode:'stellar-desktop-tail'});
 assert.equal(result.inheritedChecks.length,31);assert.equal(result.verifiedUnchangedInputs,411);
});

test('missing/forged prior passes, runtime errors and changed catalog are rejected',()=>{
 for(const mutate of [p=>p.completedChecks.pop(),p=>p.completedChecks[0].width=390,p=>p.runtimeErrors.push('error'),p=>p.passed=true]){
  const p=structuredClone(prior);mutate(p);assert.throws(()=>validateBrowserTailEvidence(manifest,p,manifest.scenarioLabels));
 }
 assert.throws(()=>validateBrowserTailEvidence(manifest,prior,[...manifest.scenarioLabels,'new-check']));
});

test('altering the manifest to omit runtime inputs is rejected before inheriting a pass',()=>{
 const root=mkdtempSync('/tmp/lh-resume-tamper-'),directory=root+'/docs/qa/v034/browser-tail-evidence';
 try{
  mkdirSync(directory,{recursive:true});
  writeFileSync(directory+'/manifest.json',JSON.stringify({...manifest,unchangedInputs:[]}));
  writeFileSync(directory+'/prior-result.json',JSON.stringify(prior));
  assert.throws(()=>loadBrowserTailResume({root,labels:manifest.scenarioLabels,mode:'stellar-desktop-tail'}),/manifest checksum/);
 }finally{rmSync(root,{recursive:true,force:true});}
});


test('actual harness wrapper skips only validated inherited desktop work; full mode executes all 66',async()=>{
 const source=readFileSync(new URL('../scripts/hunger-browser-smoke.mjs',import.meta.url),'utf8');
 const wrapper=source.slice(source.indexOf('async function check('),source.indexOf('async function noOverflow('));
 assert(wrapper.startsWith('async function check('));
 const validated=loadBrowserTailResume({root:process.cwd(),labels:manifest.scenarioLabels,mode:'stellar-desktop-tail'});
 for(const inheritedChecks of [[],validated.inheritedChecks]){
  const overflow=[],executed=[],page={};
  const harness=Function('inheritedChecks','noOverflow','assert',
   'let activePage,activeStage;const errors=[],completedChecks=[];'+wrapper+';return {check,completedChecks};'
  )(inheritedChecks,async(p,label,width)=>{assert.equal(p,page);overflow.push({label,width});},assert);
  for(const width of [1440,390])for(const label of manifest.scenarioLabels){
   await harness.check(page,label,width,async()=>{executed.push({label,width});});
  }
  const expected=[1440,390].flatMap(width=>manifest.scenarioLabels.map(label=>({label,width})))
   .filter(check=>!inheritedChecks.some(prior=>prior.label===check.label&&prior.width===check.width));
  assert.deepEqual(executed,expected);assert.deepEqual(overflow,expected);assert.deepEqual(harness.completedChecks,expected);
  assert.equal(executed.length,inheritedChecks.length?35:66);
  if(inheritedChecks.length){
   assert.deepEqual(executed[0],{label:'prepared-stellar-civic-consent',width:1440});
   assert.deepEqual(executed[2],{label:'real-microscopic-opening',width:390});
  }
  await assert.rejects(()=>harness.check(page,'new-unproven-check',1440,async()=>{throw Error('actual failure');}),/actual failure/);
 }
});

test('completed evidence proves exactly 66 checks and rejects altered proof',()=>{
 const resumeEvidence=loadBrowserTailResume({root:process.cwd(),labels:manifest.scenarioLabels,mode:'stellar-desktop-tail'});
 const valid=loadCompletedBrowserEvidence({root:process.cwd(),labels:manifest.scenarioLabels,resumeEvidence});
 assert.equal(valid.combinedChecks.length,66);assert.equal(valid.optionalPacingPassed,false);
 const directory=new URL('../docs/qa/v034/browser-completed-evidence/',import.meta.url);
 const mandatory=JSON.parse(readFileSync(new URL('mandatory-checks.json',directory)));
 const result=JSON.parse(readFileSync(new URL('optional-failure.json',directory)));
 for(const mutate of [m=>m.completedChecks.pop(),m=>m.combinedChecks.pop(),m=>m.passed=false,m=>m.resumeEvidence.verifiedUnchangedInputs=0]){
  const changed=structuredClone(mandatory);mutate(changed);
  assert.throws(()=>validateCompletedBrowserEvidence(changed,result,manifest.scenarioLabels,resumeEvidence));
 }
 const changed=structuredClone(result);changed.runtimeErrors.push('error');
 assert.throws(()=>validateCompletedBrowserEvidence(mandatory,changed,manifest.scenarioLabels,resumeEvidence));
 const root=mkdtempSync('/tmp/lh-completed-tamper-');
 try{
  const target=root+'/docs/qa/v034/browser-completed-evidence';mkdirSync(target,{recursive:true});
  writeFileSync(target+'/mandatory-checks.json',JSON.stringify({...mandatory,passed:false}));
  assert.throws(()=>loadCompletedBrowserEvidence({root,labels:manifest.scenarioLabels,resumeEvidence}),/evidence checksum/);
 }finally{rmSync(root,{recursive:true,force:true});}
});

test('actual optional pacing loop is off by default and dismisses lesson before import when requested',async()=>{
 const source=readFileSync(new URL('../scripts/hunger-browser-smoke.mjs',import.meta.url),'utf8');
 const start=source.indexOf("  if(process.env.BROWSER_OPTIONAL_PACING==='1')for(");
 assert(start>0);
 const end=source.indexOf("  assert.deepEqual(errors,[],'Browser console/runtime errors, including optional observation');",start);
 assert(end>start);
 const loop=source.slice(start,end);
 const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
 for(const env of [{},{BROWSER_OPTIONAL_PACING:'0'},{BROWSER_OPTIONAL_PACING:'1'}]){
  const events=[],page={setDefaultTimeout(){},goto:async()=>events.push('goto'),
   getByRole:()=>({click:async()=>events.push('begin')}),
   locator:selector=>({click:async()=>{assert.equal(selector,'[data-ui="tutorial-continue"]');events.push('dismiss-lesson');}})};
  const context={newPage:async()=>page,close:async()=>events.push('close')};
  const run=new AsyncFunction('process','deferredPacing','browser','attachBrowserDiagnostics','importMemory','observeStellarPacing',
   'let activePage,activeStage;const errors=[],output="browser-results";'+loop);
  await run({env},[{width:390,before:{}}],{newContext:async()=>context},()=>{},
   async()=>events.push('import'),async()=>events.push('observe'));
  assert.deepEqual(events,env.BROWSER_OPTIONAL_PACING==='1'?['goto','begin','dismiss-lesson','import','observe','close']:[]);
 }
});
