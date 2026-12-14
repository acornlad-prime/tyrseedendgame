import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,readdir} from 'node:fs/promises';
import {resolve} from 'node:path';

export const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');

export async function fingerprintContactTree(directory,{root=process.cwd()}={}) {
  const hash=createHash('sha256'),files=[];
  async function visit(path,prefix='') {
    for(const entry of(await readdir(resolve(root,path),{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name,'en'))){
      const relative=prefix+entry.name,next=path+'/'+entry.name;
      if(entry.isDirectory())await visit(next,relative+'/');
      else {
        const bytes=await readFile(resolve(root,next));
        hash.update(relative);hash.update('\0');hash.update(bytes);hash.update('\0');
        files.push({path:relative,sha256:sha256(bytes),bytes:bytes.length});
      }
    }
  }
  await visit(directory);
  return {sha256:hash.digest('hex'),files};
}

/** Verify the complete source tree and the actual shared-chunk deployment,
 * including its unbundled assets. Never equate source hashes with output hashes. */
export async function verifyContactBuild({root=process.cwd(),expectedRelease='0.37.0'}={}) {
  const bytes=path=>readFile(resolve(root,path));
  const manifestBytes=await bytes('dist/build-manifest.json'),manifest=JSON.parse(manifestBytes);
  const source=await fingerprintContactTree('src',{root});
  assert.equal(manifest.schemaVersion,1);
  assert.equal(manifest.release,expectedRelease);
  assert.equal(JSON.parse(await bytes('package.json')).version,expectedRelease);
  assert.equal(manifest.sourceSha256,source.sha256,'Complete runtime fingerprint');
  assert.deepEqual(manifest.inputs,source.files.map(row=>({...row,path:'src/'+row.path})),'Complete input list and hashes');
  assert.deepEqual(manifest.bundler,{name:'esbuild',version:'0.28.2'});
  assert.deepEqual(manifest.entrypoints,['app.js','view-worker.js','simulation-worker.js']);
  assert.match(manifest.assetSha256,/^[a-f0-9]{64}$/);
  assert.equal(manifest.assetPath,`assets/${manifest.assetSha256.slice(0,16)}`);
  const output=await fingerprintContactTree('dist/'+manifest.assetPath,{root});
  assert.equal(output.sha256,manifest.assetSha256,'Actual deployed asset fingerprint');
  assert.deepEqual(manifest.outputs,output.files,'Complete output list and hashes');
  const chunks=manifest.outputs.filter(row=>/^chunk-[A-Z0-9]+\.js$/.test(row.path));
  assert.ok(chunks.length>0,'Preserve shared cached ESM chunks');
  for(const entry of [...manifest.entrypoints,...chunks.map(row=>row.path)]){
    assert.ok(manifest.outputs.some(row=>row.path===entry),`Missing bundle ${entry}`);
    const code=String(await bytes(`dist/${manifest.assetPath}/${entry}`));
    // Inspect emitted ESM declarations, not English UI strings containing
    // "from" or the data-ui="import" attribute elsewhere in the bundle.
    for(const match of code.matchAll(/^\s*(?:import|export)\s+(?:[\w*$ ,{}\n]+?\s+from\s+)?["']([^"']+)["']\s*;/gm)){
      assert.ok(match[1].startsWith('./'),'Bundle imports remain relative');
      assert.ok(manifest.outputs.some(row=>row.path===match[1].slice(2)),`Unmanifested bundle dependency ${match[1]}`);
    }
  }
  const html=String(await bytes('dist/index.html')),inputHtml=String(await bytes('index.html'));
  assert.equal(html,inputHtml.replaceAll('./src/',`./${manifest.assetPath}/`).replace('</head>',`  <meta name="game-release" content="${expectedRelease}" />\n</head>`),'Exact built HTML entrypoint');
  assert.equal(sha256(await bytes('dist/favicon.svg')),sha256(await bytes('favicon.svg')));
  assert.equal((await bytes('dist/.nojekyll')).length,0);
  return {
    manifestBytes,manifest,
    evidence:{manifestSha256:sha256(manifestBytes),sourceSha256:source.sha256,assetSha256:manifest.assetSha256,assetPath:manifest.assetPath,bundler:manifest.bundler,sharedChunks:chunks.map(row=>row.path)},
  };
}

export async function hashContactRecipes(paths,{root=process.cwd()}={}) {
  return Promise.all(paths.map(async path=>({path,sha256:sha256(await readFile(resolve(root,path)))})));
}
