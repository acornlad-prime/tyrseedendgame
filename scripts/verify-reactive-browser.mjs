#!/usr/bin/env node
/** Strict v0.36 publication evidence gate. Does not launch any browser/campaign.
 * The ten real scenarios must already have passed against these exact sources,
 * immutable earned saves, reviewed presentation compatibility and build outputs. */
import assert from 'node:assert/strict';
import {readFile,readdir,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const sha=b=>createHash('sha256').update(b).digest('hex');
const pins={
  "docs/qa/reactive-browser-build-manifest.json": "75c6cf8d970feb4a6f9181288f09f28d9441194fb5c217f293e53699576bee7e",
  "docs/qa/reactive-browser-layout-build-manifest.json": "91911a736ef83d4c44a2606e198aa6dda793941654a09a0e71b357a4e66002f7",
  "docs/qa/reactive-browser-layout-result.json": "1434eec6025fcb2ae62c43701878e9c09cfefb68a35e0107a8c98e997086e283",
  "docs/qa/reactive-browser-passed-result.json": "e792a20d7bbe71c1f389fe385284e63e7eb042de63513841e431925790e7543e",
  "docs/qa/reactive-opening-runner-v4-20261022.mjs": "92da80036eb23ba3f456913341f64b556843a005eec290752943d6e74162ba00",
  "favicon.svg": "e0f379492a72ac946b80465d66feb16bfd47df3883e03478f73a5f90a51a0ee2",
  "index.html": "8e051f85e96f971bbfc60f7837ca9ee0f0c1ccae882b9fb3c5181d224f927049",
  "package-lock.json": "385fcd0af66d923a9a8d5ec77595584f7891cfb5f3bf2af0635804e6592705b6",
  "package.json": "4ec9fc9cdfd82eb5c244786bd5335c9126c62d8993a8389e8d472d40c7c64700",
  "scripts/build.mjs": "2c35690a178978969bec53c6819e060d328f439b7215af86eb4c3482a732f694",
  "scripts/helpers/reactive-checkpoint-compatibility.mjs": "e30fc1a64558740a6d69b66076543024e3c6d55f6e19e230ddaaadda209ca3d5",
  "scripts/reactive-browser-smoke.mjs": "876297af468bc3123f1abce2cc7e9cf1d1e548a6fe0907a35ac8f62de7dff849",
  "tests/fixtures/cellular-opening/browser-presentation-continuation.json": "abce85041b651fd0c5f69bf0cde30236062831ee5093c49de44574e3b332dd6b",
  "tests/fixtures/cellular-opening/earned-v4-early-20261022.provenance.json": "dd7740272b7f1e5c5dc31943d038307e39f7764efe88485db05b23223bf33fcf",
  "tests/fixtures/cellular-opening/earned-v4-early-colony-20261022.json": "f3fad5ba51f0a9c508c27728784895a0d951c92db9787d0696f54a23ac3a37ba",
  "tests/fixtures/cellular-opening/earned-v4-early-emerged-20261022.json": "830ad022e397b17503659f8e2c221555947e0d4eb7765417ce4cf5f58ea3129f",
  "tests/fixtures/cellular-opening/earned-v4-early-first-contact-20261022.json": "9bf999840bf4b652f4d320f763e92003cfb66eb5ff63d3343bd507d1ac311b5d",
  "tests/fixtures/cellular-opening/earned-v4-early-first-feeder-20261022.json": "592753b5b6b40b11bd67ee8caeee6f3bc56f684e01dcd2319b474f4203183e6c",
  "tests/fixtures/cellular-opening/earned-v4-specialist-20261022.provenance.json": "f33dfcfbf7257aad24c95c8d30e95766df3416802e6c2ec0e518da36d383fcdf",
  "tests/fixtures/cellular-opening/earned-v4-specialist-mid-remodel-20261022.json": "ca4f6ea9525056bb18cc418d6ca67da248e3cecadceb9bc80b979c78bd5f55b0",
  "tests/fixtures/cellular-opening/presentation-compatibility.json": "31c70d2d156ef5ee5b82cc47919b5b844fbfc024b5b99dcb56d64cc217d5abd9",
  "tests/fixtures/cellular-opening/reactive-catalog.json": "63e9c06951fd44808762d0216a3e94bb07bdb05f82f431068d2454ca892e08c8"
};
const segments=['fresh-custom-rest-sensing','earned-remodel','early-emerged','early-first-feeder','first-human-public-observe'];
const audits=['fresh-frozen','unknown-colony','sensed-colony','custom-preview-live-10x','custom-refit-midway','custom-refit-completed','connected-branch-flows','earned-mid-remodel','earned-remodel-completed','early-emerged','early-emerged-reload','early-first-feeder','early-first-feeder-reload','first-human-pending','first-human-observed'];
export async function verifyReactiveBrowser({root=process.cwd(),read=readFile}={}){
 const bytes=path=>read(resolve(root,path));
 for(const [path,expected]of Object.entries(pins))assert.equal(sha(await bytes(path)),expected,`Changed pinned evidence/recipe: ${path}`);
 const prior=JSON.parse(await bytes('docs/qa/reactive-browser-passed-result.json'));
 const priorManifest=JSON.parse(await bytes('docs/qa/reactive-browser-build-manifest.json'));
 const result=JSON.parse(await bytes('docs/qa/reactive-browser-layout-result.json'));
 const manifest=JSON.parse(await bytes('docs/qa/reactive-browser-layout-build-manifest.json'));
 assert.equal(result.status,'passed');assert.equal(result.failure,undefined);assert.equal(result.activeSegment,undefined);assert.deepEqual(result.errors,[]);
 assert.equal(prior.status,'passed');assert.deepEqual(prior.errors,[]);assert.equal(prior.gitCommit,'ef41c98cbdb4a28fdb0cb4be46e8abdecba0de45');
 assert.equal(result.gitCommit,'aa3777f46e7020d1c0f40a6f236ad2761c246cb1');
 assert.deepEqual(prior.checks.map(x=>[x.label,x.width]),[1440,390].flatMap(width=>segments.map(label=>[label,width])));
 assert.deepEqual(prior.accessibility.map(x=>[x.label,x.width]),[1440,390].flatMap(width=>audits.map(label=>[label,width])));for(const a of prior.accessibility)assert.deepEqual(a.violations,[]);
 const inheritedChecks=prior.checks.filter(x=>x.label!=='early-emerged').map(x=>({...x,inherited:true,sourceRun:39864365129}));
 assert.deepEqual(result.checks.filter(x=>x.inherited),inheritedChecks,'Eight inherited records must be exact original evidence');
 assert.deepEqual(result.checks.filter(x=>!x.inherited).map(x=>[x.label,x.width]),[['early-emerged',1440],['early-emerged',390]],'Only two newly executed layout records');
 const inheritedAudits=prior.accessibility.filter(x=>!['early-emerged','early-emerged-reload'].includes(x.label)).map(x=>({...x,inherited:true,sourceRun:39864365129}));
 assert.deepEqual(result.accessibility.filter(x=>x.inherited),inheritedAudits);
 assert.deepEqual(result.accessibility.filter(x=>!x.inherited).map(x=>[x.label,x.width]),[1440,390].flatMap(width=>['early-emerged','early-emerged-reload'].map(label=>[label,width])));
 assert.equal(result.inheritedEvidence.resultSha256,pins['docs/qa/reactive-browser-passed-result.json']);assert.equal(result.inheritedEvidence.manifestSha256,pins['docs/qa/reactive-browser-build-manifest.json']);
 assert.equal(result.inheritedEvidence.segments,8);assert.equal(result.inheritedEvidence.accessibilityAudits,26);
 assert.equal(result.inheritedEvidence.compatibility.compatibilityRecordSha256,pins['tests/fixtures/cellular-opening/browser-presentation-continuation.json']);
 assert.equal(result.inheritedEvidence.compatibility.currentRuntimeSha256,result.runtimeSha256);
 const delta=result.inheritedEvidence.compatibility.allowedChanges;
 assert.deepEqual(delta.map(x=>x.path).sort(),['src/app.js','src/microbial-origin-ui.js','src/microbial-origin.css'].sort());
 for(const input of priorManifest.inputs){const current=sha(await bytes(input.path)),change=delta.find(x=>x.path===input.path);if(change){assert.equal(change.priorSha256,input.sha256);assert.equal(change.currentSha256,current);}else assert.equal(current,input.sha256,`Unreviewed inherited-source delta: ${input.path}`);}

 assert.deepEqual(result.checks.map(x=>[x.label,x.width]).sort(),[1440,390].flatMap(width=>segments.map(label=>[label,width])).sort(),'All ten distinct desktop/mobile segments required');
 for(const check of result.checks){assert.deepEqual(check.assistance,[]);if(check.inherited)assert.equal(check.sourceRun,39864365129);}
 assert.deepEqual(result.accessibility.map(x=>[x.label,x.width]).sort(),[1440,390].flatMap(width=>audits.map(label=>[label,width])).sort());
 for(const audit of result.accessibility)assert.deepEqual(audit.violations,[]);
 assert.equal(result.harnessSha256,pins['scripts/reactive-browser-smoke.mjs']);
 assert.equal(result.build.manifestSha256,pins['docs/qa/reactive-browser-layout-build-manifest.json']);
 assert.equal(sha(await bytes('dist/build-manifest.json')),result.build.manifestSha256,'Current build manifest differs from the browser-tested output');
 const tree=async(directory,prefix='')=>{let files=[];for(const entry of(await readdir(resolve(root,directory),{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name,'en'))){const relative=prefix+entry.name,path=directory+'/'+entry.name;if(entry.isDirectory())files.push(...await tree(path,relative+'/'));else files.push({relative,path});}return files;};
 const fingerprint=async files=>{const h=createHash('sha256');for(const f of files){h.update(f.relative);h.update('\0');h.update(await bytes(f.path));h.update('\0');}return h.digest('hex');};
 const sources=await tree('src');assert.equal(await fingerprint(sources),result.runtimeSha256,'Current source/UI differs from tested runtime');assert.equal(manifest.sourceSha256,result.runtimeSha256);
 assert.deepEqual(manifest.inputs.map(x=>x.path).sort(),sources.map(x=>x.path).sort(),'Input list completeness');
 for(const input of manifest.inputs){const b=await bytes(input.path);assert.equal(sha(b),input.sha256);assert.equal(b.length,input.bytes);}
 assert.equal(manifest.schemaVersion,1);assert.equal(manifest.release,'0.36.0');assert.deepEqual(manifest.bundler,{name:'esbuild',version:'0.28.2'});assert.deepEqual(manifest.entrypoints,['app.js','view-worker.js','simulation-worker.js']);
 assert.equal(manifest.assetPath,`assets/${manifest.assetSha256.slice(0,16)}`);assert.equal(manifest.assetSha256,result.build.assetSha256);
 const outputs=await tree('dist/'+manifest.assetPath);assert.equal(await fingerprint(outputs),manifest.assetSha256,'Deployed asset bytes changed');
 assert.deepEqual(outputs.map(x=>x.relative).sort(),manifest.outputs.map(x=>x.path).sort(),'Output list completeness');
 for(const output of manifest.outputs){const b=await bytes('dist/'+manifest.assetPath+'/'+output.path);assert.equal(sha(b),output.sha256);assert.equal(b.length,output.bytes);}
 const html=String(await bytes('dist/index.html')),inputHtml=String(await bytes('index.html'));
 assert.equal(html,inputHtml.replaceAll('./src/',`./${manifest.assetPath}/`).replace('</head>',`  <meta name="game-release" content="0.36.0" />\n</head>`),'Deployed entrypoint changed');
 assert.equal(sha(await bytes('dist/favicon.svg')),pins['favicon.svg']);assert.equal((await bytes('dist/.nojekyll')).length,0);
 assert.equal(result.checkpointCompatibility.length,5);
 for(const compatibility of result.checkpointCompatibility){assert.equal(compatibility.runtimeSha256,result.runtimeSha256);assert.equal(compatibility.compatibilityRecordSha256,pins['tests/fixtures/cellular-opening/presentation-compatibility.json']);}
 return {passed:true,release:'0.36.0',browserChecksRun:false,verifiedPriorBrowserEvidence:true,sourceRun:39865656528,inheritedSourceRun:39864365129,sourceHead:result.gitCommit,resultSha256:pins['docs/qa/reactive-browser-layout-result.json'],runtimeSha256:result.runtimeSha256,build:result.build,segments:10,newSegments:2,inheritedSegments:8,accessibilityAudits:30,newAudits:4,inheritedAudits:26,violations:0,artifact:'https://github.com/acornlad-prime/tyrseedendgame/actions/runs/39865656528/artifacts/12464550076',artifactSha256:'7d5f363874304ed94d86efa1990eac403d86a58a3c7b5597b4d8b4a6bb30e971'};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 let result;try{result=await verifyReactiveBrowser();console.log('Verified ten completed v0.36 desktop/mobile scenarios against exact source and bundled outputs. No browser/campaign rerun.');}catch(error){result={passed:false,browserChecksRun:false,message:error.message};process.exitCode=1;}
 await mkdir('browser-results',{recursive:true});await writeFile('browser-results/reactive-release-verification.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
}
