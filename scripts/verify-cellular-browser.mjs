#!/usr/bin/env node
/** Publication gate for completed v0.35 browser evidence, NOT a browser rerun.
 * Any changed game/runtime, earned runner or tested harness invalidates this
 * narrowly pinned release evidence. Never falls back to older v0.34 evidence. */
import assert from 'node:assert/strict';
import {readFile,readdir,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const proofs={
 'docs/qa/cellular-browser-prior-result.json':'bde57843f687f9e5db06c882ddf4f22bf2ac4f1e4cf16ed0c83122c9dc9de271',
 'docs/qa/cellular-browser-passed-result.json':'dc3cc83ba9617577cc9a539aea38c10be5f25a96ac9c31cf00b4c019ed795204',
};
const pins={
 'index.html':'8e051f85e96f971bbfc60f7837ca9ee0f0c1ccae882b9fb3c5181d224f927049',
 'favicon.svg':'e0f379492a72ac946b80465d66feb16bfd47df3883e03478f73a5f90a51a0ee2',
 'package.json':'a92339b265f59f219611083c098265e58dd46509b3f1d58c59bd4b4160ffdfd8',
 'scripts/build.mjs':'a203aee2d375f78c84d8764d8c6b4bd5fcbb97fe370160520c9bbd663715a5a0',
 'scripts/cellular-opening-playthrough.mjs':'333064721d21218ec790129e1204bb25abc5afd4823ce74e50613b09e6848e03',
 'scripts/cellular-browser-smoke.mjs':'e382d87abf3d9881c3a4deaa0196b17791e60a9efb698be695e3356334b3e744',
};
const expectedRuntime='7aa6b135e8a795cb08ddeee17cd97c8df54684e401b6687c9d7d989898533c5b';
const expectedSources='fb6c8859b1366fb35b2d7642394cae7e33030f59114f5ea2f2c1cee5af074ed3';
const freshAudits=['fresh-birth','sensing-once','cellular-choices','separate-cell-encounters','cellular-reloaded'];
const adultAudits=['earned-emerged','earned-emerged-reloaded','earned-first-feeder','earned-first-feeder-reloaded'];
export async function verifyCellularBrowser({root=process.cwd(),read=readFile}={}){
 const bytes=async path=>read(resolve(root,path));
 for(const [path,expected] of Object.entries({...proofs,...pins}))assert.equal(sha(await bytes(path)),expected,`Pinned evidence/runtime changed: ${path}`);
 const prior=JSON.parse(await bytes('docs/qa/cellular-browser-prior-result.json'));
 const passed=JSON.parse(await bytes('docs/qa/cellular-browser-passed-result.json'));
 assert.equal(prior.status,'failed');assert.deepEqual(prior.errors,[]);
 assert.equal(prior.provenance.gitCommit,'4b2858e4f81e3e4c8fa674146816e202f1219a36');
 assert.equal(prior.checks.length,1);assert.equal(prior.checks[0].label,'fresh-cellular-choices');assert.equal(prior.checks[0].width,1440);assert.deepEqual(prior.checks[0].assistance,[]);
 assert.deepEqual(prior.accessibility.map(x=>[x.label,x.width,x.violations]),freshAudits.map(label=>[label,1440,[]]));
 assert.equal(passed.status,'passed');assert.deepEqual(passed.errors,[]);assert.equal(passed.failure,undefined);
 assert.equal(passed.provenance.gitCommit,'f086ad335a663d6c6dacbd35435a1c5289f05cb8');
 assert.deepEqual(passed.inheritedEvidence,{runId:39860125891,head:prior.provenance.gitCommit,resultSha256:proofs['docs/qa/cellular-browser-prior-result.json'],segment:'fresh-cellular-choices',width:1440,source:'https://github.com/acornlad-prime/tyrseedendgame/actions/runs/39860125891/artifacts/12462075392'});
 const expectedChecks=[['fresh-cellular-choices',1440,true],['adult-feeding-effort',1440,false],['earned-emerged',1440,false],['earned-first-feeder',1440,false],['fresh-cellular-choices',390,false],['adult-feeding-effort',390,false],['earned-emerged',390,false],['earned-first-feeder',390,false]];
 assert.deepEqual(passed.checks.map(x=>[x.label,x.width,x.inherited===true]),expectedChecks,'Required desktop/mobile segments missing or misclassified');
 const expectedAudits=[...freshAudits.map(x=>[x,1440,true]),...adultAudits.map(x=>[x,1440,false]),...freshAudits.map(x=>[x,390,false]),...adultAudits.map(x=>[x,390,false])];
 assert.deepEqual(passed.accessibility.map(x=>[x.label,x.width,x.inherited===true]),expectedAudits);
 for(const audit of passed.accessibility)assert.deepEqual(audit.violations,[],`Accessibility failure: ${audit.label}/${audit.width}`);
 const runtime=createHash('sha256');
 async function fingerprint(directory,prefix=''){
  for(const entry of(await readdir(resolve(root,directory),{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name,'en'))){
   const relative=prefix+entry.name,path=directory+'/'+entry.name;
   if(entry.isDirectory())await fingerprint(path,relative+'/');
   else{runtime.update(relative);runtime.update('\0');runtime.update(await bytes(path));runtime.update('\0');}
  }
 }
 await fingerprint('src');assert.equal(runtime.digest('hex'),expectedRuntime,'All-runtime/UI content changed since completed browser evidence');
 const sourceFiles=[];for(const name of(await readdir(resolve(root,'src'))).filter(x=>x.endsWith('.js')).sort())sourceFiles.push({path:'src/'+name,sha256:sha(await bytes('src/'+name))});
 assert.equal(sha(JSON.stringify(sourceFiles)),expectedSources,'Native source manifest changed');
 for(const result of [prior,passed]){assert.equal(result.provenance.sourceManifestSha256,expectedSources);assert.equal(result.provenance.runnerSha256,pins['scripts/cellular-opening-playthrough.mjs']);}
 return {passed:true,release:'0.35.0',browserChecksRun:false,verifiedPriorBrowserEvidence:true,sourceRun:39861241459,sourceHead:passed.provenance.gitCommit,resultSha256:proofs['docs/qa/cellular-browser-passed-result.json'],runtimeSha256:expectedRuntime,sourceManifestSha256:expectedSources,checks:expectedChecks.map(([label,width,inherited])=>({label,width,inherited})),accessibility:{newAudits:13,inheritedAudits:5,violations:0},artifact:'https://github.com/acornlad-prime/tyrseedendgame/actions/runs/39861241459/artifacts/12461886757',artifactSha256:'2ebc88878ff48d965a9a8af3e5f7c4fe0be2d7dbed7af6acd21016dd4010c925'};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 let result;
 try{result=await verifyCellularBrowser();console.log('Verified completed v0.35 desktop/mobile cellular evidence against unchanged runtime. No browser or campaign was rerun.');}
 catch(error){result={passed:false,browserChecksRun:false,message:error.message};process.exitCode=1;}
 await mkdir('browser-results',{recursive:true});await writeFile('browser-results/cellular-release-verification.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
}
