import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';

test('v077 live checker compiles and plans all entrypoints, chunks and changed runtime modules without network',()=>{
 const code=String.raw`
import ast, importlib.util, pathlib
path=pathlib.Path('scripts/verify-live-game-v077.py')
ast.parse(path.read_text())
spec=importlib.util.spec_from_file_location('live',path);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
# Network must never be contacted while importing or planning.
m.urllib.request.urlopen=lambda *a,**k: (_ for _ in ()).throw(AssertionError('Unexpected network request'))
outputs=list(m.RUNTIME_MODULES)+['app.js','view-worker.js','simulation-worker.js','chunk-a.js','nested/chunk-b.js','unused.js']
manifest={'release':'0.77.0','assetSha256':'a'*64,'assetPath':'assets/'+'a'*16,'entrypoints':['app.js','view-worker.js','simulation-worker.js'],'outputs':[{'path':p} for p in outputs]}
paths=m.live_paths(manifest)
assert paths[:2]==['index.html','build-manifest.json']
assert len(paths)==len(set(paths))==17
for p in outputs[:-1]: assert manifest['assetPath']+'/'+p in paths
assert not any(p.endswith('unused.js') for p in paths)
for bad in ['', '.', '../outside', '/absolute', 'a/../b', 'a\\b']:
 try: m.relative_path(bad)
 except ValueError: pass
 else: raise AssertionError(bad)
for key,value in [('release','0.76.0'),('assetPath','assets/stale'),('outputs',[])]:
 bad={**manifest,key:value}
 try: m.live_paths(bad)
 except ValueError: pass
 else: raise AssertionError(key)
print('syntax and bounded live plan pass; zero network requests')
`;
 const result=spawnSync('python3',['-B','-c',code],{encoding:'utf8',timeout:10000});assert.equal(result.status,0,result.stderr);assert.match(result.stdout,/zero network requests/);
});

test('live checker requires accepted identity, preserves exact failures, and cannot overwrite receipts',async()=>{
 const source=await readFile('scripts/verify-live-game-v077.py','utf8');
 for(const text of ["'scripts/verify-horror-release-v077.mjs'","identity['manifestSha256']","out.open('x')","'stderr': gate.stderr","'stdout': gate.stdout","actual != expected","'world-geopolitics-v077-content.js'","'world-background-v077-content.js'","'world-news-ui.js'"])assert(source.includes(text),text);
 assert.doesNotMatch(source,/npm.*build|runHorrorBrowser|playwright/);
});
