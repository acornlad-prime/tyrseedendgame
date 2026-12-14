import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
test('visible production release comes from package metadata, never a stale app literal',()=>{
 const root=fileURLToPath(new URL('../',import.meta.url)),version=JSON.parse(readFileSync(new URL('../package.json',import.meta.url))).version;
 execFileSync(process.execPath,['scripts/build.mjs'],{cwd:root,timeout:30000});
 const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8'),source=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
 assert(html.includes(`<meta name="game-release" content="${version}"`));
 assert.match(source,/document\.querySelector\('meta\[name="game-release"\]'\)/);
 assert(source.includes('AN UNFOLDING LIFE · ${escape(RELEASE_LABEL)}'));
 assert.doesNotMatch(source,/AN UNFOLDING LIFE · v\d/);
 assert.match(source,/'development build'/);
});
