import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {GAME_ART_MANIFEST} from '../src/game-art-manifest.js';
const digest=b=>createHash('sha256').update(b).digest('hex');
test('72 distinct reviewed paintings have real optimized bytes, recorded dimensions and provenance',async()=>{
 const source=JSON.parse(await readFile(new URL('../content/art/manifest-v056.json',import.meta.url)));
 assert.equal(GAME_ART_MANIFEST.length,72);assert.equal(new Set(GAME_ART_MANIFEST.map(a=>a.id)).size,72);
 const counts={},hashes=new Set();
 for(const a of GAME_ART_MANIFEST){counts[a.category]=(counts[a.category]||0)+1;assert.equal(a.status,'ready');assert(a.src&&a.width>0&&a.height>0);assert(a.requires.length);const b=await readFile(new URL(a.src));assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');assert(b.length<650000);hashes.add(digest(b));const p=source.assets.find(x=>x.id===a.id);assert.equal(digest(b),p.generation.assetSha256);assert.equal(p.review.status,'approved');}
 assert.equal(hashes.size,72);assert.deepEqual(counts,{organism:12,environment:16,anatomy:16,process:12,human:12,transition:4});
});
test('core surfaces import actual conditional artwork; no gallery-only fulfillment',async()=>{
 for(const file of ['app.js','microbial-origin-ui.js','biological-process-ui.js','hidden-bodies-ui.js','forces-ui.js','world-news-ui.js','planetary-substrate-ui.js','planetary-awakening-ui.js','planetary-invasion-ui.js']){const s=await readFile(new URL('../src/'+file,import.meta.url),'utf8');assert.match(s,/gameArtworkFor/);}
 const css=await readFile(new URL('../index.html',import.meta.url),'utf8');assert.match(css,/game-art\.css/);
});
