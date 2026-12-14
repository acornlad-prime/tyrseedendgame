import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {Worker} from 'node:worker_threads';
import {buildGame,fingerprintFiles,BUNDLED_ENTRYPOINTS} from '../scripts/build.mjs';

async function fixture() {
  const root=await mkdtemp(path.join(tmpdir(),'long-hunger-build-test-'));
  await mkdir(path.join(root,'src/art'),{recursive:true});
  const files={
    'package.json':JSON.stringify({type:'module',version:'9.8.7'}),
    'index.html':'<html><head><link rel="stylesheet" href="./src/styles.css"></head><body><script type="module" src="./src/app.js"></script></body></html>',
    'favicon.svg':'<svg/>',
    'src/styles.css':'body{color:green}',
    'src/art/body.svg':'<svg/>',
    'src/shared.js':'export const value=41;',
    'src/art-url.js':"export const art=new URL('./art/body.svg',import.meta.url).href;",
    'src/app.js':"import {value} from './shared.js'; import {art} from './art-url.js'; export {art}; export const result=value+1; export const viewWorker=new URL('./view-worker.js?v=retained',import.meta.url).href; export const simulationWorker=new URL('./simulation-worker.js?v=retained',import.meta.url).href;",
    'src/view-worker.js':"import {value} from './shared.js'; export const kind='view'; export const result=value+1;",
    'src/simulation-worker.js':"import {value} from './shared.js'; export const kind='simulation'; export const result=value+1;",
  };
  for(const [file,bytes] of Object.entries(files))await writeFile(path.join(root,file),bytes);
  return root;
}

test('bundling preserves source provenance, relative URLs and content-addressed output',async()=>{
  const root=await fixture();
  try{
    const before=await fingerprintFiles(path.join(root,'src'));
    const manifest=await buildGame({root});
    assert.equal(manifest.schemaVersion,1);assert.equal(manifest.release,'9.8.7');
    assert.deepEqual(manifest.bundler,{name:'esbuild',version:'0.28.2'});
    assert.equal(manifest.sourceSha256,before.sha256);
    assert.deepEqual(await fingerprintFiles(path.join(root,'src')),before,'Build must not alter sources');
    assert.deepEqual(manifest.inputs,before.files.map(row=>({...row,path:'src/'+row.path})));
    const output=await fingerprintFiles(path.join(root,'dist',manifest.assetPath));
    assert.equal(manifest.assetSha256,output.sha256);
    assert.deepEqual(manifest.outputs,output.files);
    assert.equal(manifest.assetPath,'assets/'+output.sha256.slice(0,16));
    assert.notEqual(manifest.assetSha256,manifest.sourceSha256,'Deployed bytes have their own identity');
    assert.deepEqual(manifest.entrypoints,BUNDLED_ENTRYPOINTS);
    const chunks=manifest.outputs.filter(row=>/^chunk-[A-Z0-9]+\.js$/.test(row.path));
    assert.ok(chunks.length>0,'Shared modules should become root-level cacheable chunks');
    for(const file of manifest.outputs.filter(row=>BUNDLED_ENTRYPOINTS.includes(row.path)||chunks.includes(row))){
      const code=await readFile(path.join(root,'dist',manifest.assetPath,file.path),'utf8');
      for(const match of code.matchAll(/(?:from\s*|import\s*)["']([^"']+)["']/g)){
        assert.ok(match[1].startsWith('./'),'Bundle imports must stay relative');
        assert.ok(manifest.outputs.some(row=>row.path===match[1].slice(2)),'Every bundle import must be a manifest output');
      }
    }
    const html=await readFile(path.join(root,'dist/index.html'),'utf8');
    assert.ok(html.includes(`./${manifest.assetPath}/app.js`));
    assert.ok(html.includes(`./${manifest.assetPath}/styles.css`));
    assert.ok(html.includes('content="9.8.7"'));
    assert.deepEqual(JSON.parse(await readFile(path.join(root,'dist/build-manifest.json'),'utf8')),manifest);
    const assetRoot=pathToFileURL(path.join(root,'dist',manifest.assetPath)+'/');
    const app=await import(new URL('app.js',assetRoot));
    assert.equal(app.result,42);
    assert.equal(app.art,new URL('art/body.svg',assetRoot).href);
    assert.equal(app.viewWorker,new URL('view-worker.js?v=retained',assetRoot).href);
    assert.equal(app.simulationWorker,new URL('simulation-worker.js?v=retained',assetRoot).href);
    for(const name of ['view-worker.js','simulation-worker.js']){
      const worker=await import(new URL(name,assetRoot));assert.equal(worker.result,42);
    }
    for(const file of before.files.filter(row=>!BUNDLED_ENTRYPOINTS.includes(row.path)))assert.equal(output.files.find(row=>row.path===file.path).sha256,file.sha256,'Unbundled files retain exact bytes');
    assert.deepEqual(await buildGame({root}),manifest,'Same sources/toolchain must produce the same manifest and artifact identity');
  }finally{await rm(root,{recursive:true,force:true});}
});

test('invalid release label fails before emitting a build',async()=>{
  const root=await fixture();
  try{await writeFile(path.join(root,'package.json'),JSON.stringify({version:'bad"label'}));await assert.rejects(buildGame({root}),/Invalid package release label/);}
  finally{await rm(root,{recursive:true,force:true});}
});

async function bundledWorker(entry,request) {
  // Node worker threads only. The shim exercises the actual shipped browser
  // worker entry; it does not create a browser or change simulation semantics.
  const shim=`import {parentPort,workerData} from 'node:worker_threads';globalThis.self={postMessage:value=>parentPort.postMessage(value)};await import(workerData);parentPort.on('message',data=>self.onmessage({data}));parentPort.postMessage({testReady:true});`;
  const worker=new Worker(new URL('data:text/javascript,'+encodeURIComponent(shim)),{workerData:pathToFileURL(entry).href});
  try{return await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('Bundled worker contract exceeded 10 seconds')),10000);
    worker.on('error',error=>{clearTimeout(timer);reject(error);});
    worker.on('message',data=>{if(data.testReady)worker.postMessage(request);else if(data.id===request.id){clearTimeout(timer);if(data.error)reject(Error(data.error));else resolve(data);}});
  });}finally{await worker.terminate();}
}

test('actual bundled projection and simulation workers match native opening behavior',async()=>{
  const root=path.resolve(import.meta.dirname,'..');
  const manifest=JSON.parse(await readFile(path.join(root,'dist/build-manifest.json'),'utf8'));
  const source=await fingerprintFiles(path.join(root,'src'));
  assert.equal(manifest.sourceSha256,source.sha256,'Run npm run build before the focused contract test');
  const {createGame,getView,advanceRealtime}=await import('../src/engine.js?v=20261023-campaign39');
  const initial=createGame();initial.paused=true;
  const expectedView=getView(structuredClone(initial));
  const projection=await bundledWorker(path.join(root,'dist',manifest.assetPath,'view-worker.js'),{id:1,state:initial,options:{}});
  assert.deepEqual(projection.view,expectedView);
  const native=structuredClone(initial),requestState=structuredClone(initial);native.paused=false;requestState.paused=false;
  const consumed=advanceRealtime(native,.25);
  const simulation=await bundledWorker(path.join(root,'dist',manifest.assetPath,'simulation-worker.js'),{id:2,kind:'realtime',state:requestState,seconds:.25,selectedSite:requestState.selectedSite});
  assert.equal(simulation.consumed,consumed);assert.equal(simulation.steps,1);
  assert.deepEqual(simulation.state,native);
});
