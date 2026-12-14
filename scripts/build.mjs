import { mkdir, cp, readFile, readdir, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { build, version as esbuildVersion } from 'esbuild';

export const BUNDLED_ENTRYPOINTS = ['app.js', 'view-worker.js', 'simulation-worker.js'];
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

// Keep the historical source fingerprint independent of packaging. Earned
// checkpoints continue to refer to these exact, unchanged source bytes.
export async function fingerprintFiles(directory) {
  const hash = createHash('sha256'), files = [];
  async function visit(current, prefix = '') {
    for (const entry of (await readdir(current, {withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name,'en'))) {
      const relative = `${prefix}${entry.name}`, source = path.join(current,entry.name);
      if (entry.isDirectory()) await visit(source,`${relative}/`);
      else {
        const bytes = await readFile(source);
        hash.update(relative); hash.update('\0'); hash.update(bytes); hash.update('\0');
        files.push({path:relative,sha256:sha256(bytes),bytes:bytes.length});
      }
    }
  }
  await visit(directory);
  return {sha256:hash.digest('hex'),files};
}

export async function buildGame({root=process.cwd()}={}) {
  root = path.resolve(root);
  const source = await fingerprintFiles(path.join(root,'src'));
  const release = JSON.parse(await readFile(path.join(root,'package.json'),'utf8')).version;
  if(typeof release!=='string'||!/^[0-9A-Za-z.+-]+$/.test(release))throw Error('Invalid package release label');
  const staging = await mkdtemp(path.join(tmpdir(),'long-hunger-assets-'));
  try {
    await cp(path.join(root,'src'),staging,{recursive:true});
    // Share cached ESM chunks across the app and both worker realms. Keep all
    // entries and chunks at the asset root so every import.meta.url directory,
    // worker URL and ./art reference still resolves beside the copied assets.
    // No minification, tree-shaking or query normalization in this first pass.
    const bundled = await build({
      absWorkingDir:root,
      entryPoints:BUNDLED_ENTRYPOINTS.map(file=>`src/${file}`),
      outdir:staging,
      entryNames:'[name]',
      bundle:true,
      splitting:true,
      chunkNames:'chunk-[hash]',
      format:'esm',
      platform:'browser',
      target:'es2022',
      minify:false,
      treeShaking:false,
      keepNames:true,
      sourcemap:false,
      metafile:true,
      logLevel:'warning',
    });
    const emittedPaths = new Set(Object.keys(bundled.metafile.outputs).map(file=>path.resolve(root,file)));
    for (const output of Object.values(bundled.metafile.outputs)) {
      for (const dependency of output.imports) {
        if(dependency.external||!emittedPaths.has(path.resolve(root,dependency.path)))throw Error('Bundled import must resolve inside the deployed asset manifest');
      }
    }
    if((await fingerprintFiles(path.join(root,'src'))).sha256!==source.sha256)throw Error('Sources changed during build; freeze edits and rebuild');
    // Unlike a source-only hash, this changes when the build recipe changes
    // the shipped bytes. Published URLs can never silently change contents.
    const artifact = await fingerprintFiles(staging);
    const assetPath = `assets/${artifact.sha256.slice(0,16)}`;
    const dist = path.join(root,'dist');
    await mkdir(dist,{recursive:true});
    await cp(staging,path.join(dist,assetPath),{recursive:true});
    await cp(path.join(root,'favicon.svg'),path.join(dist,'favicon.svg'));
    const html = (await readFile(path.join(root,'index.html'),'utf8')).replaceAll('./src/',`./${assetPath}/`).replace('</head>',`  <meta name="game-release" content="${release}" />\n</head>`);
    await writeFile(path.join(dist,'index.html'),html);
    await writeFile(path.join(dist,'.nojekyll'),'');
    const manifest = {
      schemaVersion:1,
      release,
      sourceSha256:source.sha256,
      assetSha256:artifact.sha256,
      assetPath,
      bundler:{name:'esbuild',version:esbuildVersion},
      entrypoints:[...BUNDLED_ENTRYPOINTS],
      inputs:source.files.map(file=>({...file,path:`src/${file.path}`})),
      outputs:artifact.files,
    };
    await writeFile(path.join(dist,'build-manifest.json'),JSON.stringify(manifest,null,2)+'\n');
    console.log(`Built static game in dist/ (${assetPath}; ${BUNDLED_ENTRYPOINTS.length} bundled ESM entries with shared chunks; release ${release}).`);
    return manifest;
  } finally {
    await rm(staging,{recursive:true,force:true});
  }
}

if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href)await buildGame();
