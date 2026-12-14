#!/usr/bin/env node
// Deterministic packaging only. Civic events are authored fiction selected under
// native viability conditions; no entry creates resources or changes an owner.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const pairs=[['content/news/articles-v055.json','src/world-news-catalog.js','WORLD_NEWS_ARTICLES'],['content/news/index-v055.json','src/world-news-index.js','WORLD_NEWS_INDEX']];
for(const [source,target,name] of pairs){const rows=JSON.parse(fs.readFileSync(source,'utf8'));const packed=name==='WORLD_NEWS_ARTICLES'?rows.map(a=>Object.fromEntries(['id','headline','body','place','category','format','trigger'].map(k=>[k,a[k]]))):rows;const text=JSON.stringify(packed,null,2);assert.equal(rows.length,400);assert.equal(new Set(rows.map(a=>a.id)).size,400);const output=`// Generated from ${source}; authored content, not simulation effects.\nexport const ${name} = ${text};\n`;if(process.argv.includes('--write'))fs.writeFileSync(target,output);else assert.equal(fs.readFileSync(target,'utf8'),output,`${target} differs from its reviewed authored catalog`);}
console.log('400 authored news entries and their eligibility index match the packaged source.');
