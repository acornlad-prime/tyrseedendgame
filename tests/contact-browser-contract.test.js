import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {buildGame} from '../scripts/build.mjs';
import {verifyContactBuild,fingerprintContactTree,sha256} from '../scripts/helpers/contact-browser-evidence.mjs';

async function fixture(){
  const root=await mkdtemp(join(tmpdir(),'contact-build-proof-'));
  await mkdir(join(root,'src/art'),{recursive:true});
  const files={
    'package.json':JSON.stringify({version:'0.37.0'}),
    'index.html':'<html><head></head><body><script type="module" src="./src/app.js"></script></body></html>',
    'favicon.svg':'<svg/>','src/art/body.svg':'<svg/>','src/shared.js':'export const shared=37;',
    'src/app.js':"import {shared} from './shared.js'; console.log(shared);",
    'src/view-worker.js':"import {shared} from './shared.js'; self.onmessage=()=>self.postMessage(shared);",
    'src/simulation-worker.js':"import {shared} from './shared.js'; self.onmessage=()=>self.postMessage(shared+1);",
  };
  for(const [path,bytes]of Object.entries(files))await writeFile(join(root,path),bytes);
  await buildGame({root});return root;
}

test('v0.37 proof verifies complete inputs, shared chunks and actual deployed bytes',async()=>{
  const root=await fixture();
  try{
    const result=await verifyContactBuild({root}),source=await fingerprintContactTree('src',{root});
    assert.equal(result.evidence.sourceSha256,source.sha256);
    assert.notEqual(result.evidence.assetSha256,source.sha256);
    assert.ok(result.evidence.sharedChunks.length>0);
    assert.equal(result.evidence.manifestSha256,sha256(await readFile(join(root,'dist/build-manifest.json'))));
  }finally{await rm(root,{recursive:true,force:true});}
});
test('v0.37 proof rejects both changed sources and changed packaged output',async()=>{
  const root=await fixture();
  try{
    const original=await readFile(join(root,'src/shared.js'));
    await writeFile(join(root,'src/shared.js'),'export const shared=38;');
    await assert.rejects(verifyContactBuild({root}),/runtime fingerprint/);
    await writeFile(join(root,'src/shared.js'),original);
    const {manifest}=await verifyContactBuild({root});
    await writeFile(join(root,'dist',manifest.assetPath,'app.js'),'console.log("changed");');
    await assert.rejects(verifyContactBuild({root}),/asset fingerprint/);
  }finally{await rm(root,{recursive:true,force:true});}
});
test('v0.37 proof rejects omitted manifest files and altered entrypoint HTML',async()=>{
  const root=await fixture();
  try{
    const path=join(root,'dist/build-manifest.json'),original=await readFile(path),manifest=JSON.parse(original);
    manifest.outputs=manifest.outputs.filter(row=>row.path!=='art/body.svg');await writeFile(path,JSON.stringify(manifest));
    await assert.rejects(verifyContactBuild({root}),/Complete output list/);
    await writeFile(path,original);await writeFile(join(root,'dist/index.html'),'<html>wrong release</html>');
    await assert.rejects(verifyContactBuild({root}),/Exact built HTML/);
  }finally{await rm(root,{recursive:true,force:true});}
});
// The v0.77 workflow-routing assertions were removed with the old pages.yml; the harness rules remain.
test('contact acceptance harness drives the real UI without injected state',async()=>{
  const harness=await readFile(new URL('../scripts/contact-browser-smoke.mjs',import.meta.url),'utf8');
  assert.match(harness,/!preflightOnly&&!process.env.CI/);
  assert.doesNotMatch(harness,/localStorage\.setItem|addInitScript|\.evaluate\([^\n]*(?:act\(|step\(|firstContact\s*=)/);
  assert.doesNotMatch(harness,/\[data-action="next"\].*\.click/);
});

test('completed contact verifier never launches a browser or replays gameplay',async()=>{
  const verifier=await readFile(new URL('../scripts/verify-contact-browser.mjs',import.meta.url),'utf8');
  assert.doesNotMatch(verifier,/chromium|playwright|\.launch\(|runFirstContact|stepGame\(/);
});

test('completed evidence contract rejects preflight, incomplete scenarios and incomplete audits',async()=>{
  const {verifyContactResult}=await import('../scripts/verify-contact-browser.mjs');
  const lock={sourceHead:'0'.repeat(40),runId:1,runAttempt:1};
  const result={schemaVersion:1,release:'0.37.0',status:'preflight-passed',errors:[],gitCommit:lock.sourceHead,githubRun:{id:'1',attempt:'1'},checks:[],accessibility:[]};
  assert.throws(()=>verifyContactResult(result,lock));result.status='passed';
  assert.throws(()=>verifyContactResult(result,lock),/All four new bounded segments/);
  result.checks=[['compact-mobile-layout',390],['trail-warning-consumption',1440],['missing-person-evasion',390],['witnessed-location',390]].map(([label,width])=>({label,width,assistance:[]}));
  assert.throws(()=>verifyContactResult(result,lock),/All thirteen new accessibility/);
});
