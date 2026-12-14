#!/usr/bin/env node
// Deterministic packaging. Authored reporting never changes native outcomes.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const sources=['content/news/horror-reports-a-v075.json','content/news/horror-reports-b-v075.json'];
const rows=sources.flatMap(path=>JSON.parse(fs.readFileSync(path,'utf8')));
const triggers=new Set(['anomaly','discovery','visible_growth','feeding','captivity','consumption','hidden_exposed','marine','neural','escape','territorial_loss','defense','retreat','evacuation','displacement','catastrophe','nuclear','supply_disruption','food-discovery','food-deployment','food-report']);
assert.equal(rows.length,240,'Authored standalone count, excluding runtime mirrors');
for(const key of ['id','headline','body'])assert.equal(new Set(rows.map(a=>a[key])).size,rows.length,`Duplicate ${key}`);
for(const [i,a] of rows.entries()){
 assert.equal(a.id,`H${String(i+1).padStart(3,'0')}`);
 for(const key of ['headline','body','place','category'])assert(typeof a[key]==='string'&&a[key].trim().length>0&&a[key].length<5000,`${a.id}: ${key}`);
 assert(triggers.has(a.trigger),`${a.id}: unsupported evidence trigger`);
 assert(['brief','expanded'].includes(a.format),`${a.id}: format`);
 assert(Array.isArray(a.theaterIds)&&Array.isArray(a.siteIds),`${a.id}: geography`);
 assert(typeof a.requiresInhabitedTarget==='boolean',`${a.id}: locality premise`);
 assert(Array.isArray(a.prerequisites)&&a.prerequisites.length>0,`${a.id}: editorial evidence boundary`);
 const count=a.body.match(/\b[\p{L}\p{N}]+(?:[-’'][\p{L}\p{N}]+)*\b/gu)?.length||0;
 assert(count>=(a.format==='expanded'?110:45)&&count<=(a.format==='expanded'?190:90),`${a.id}: ${count} body words`);
}
const pick=(a,keys)=>Object.fromEntries(keys.filter(k=>a[k]!==undefined).map(k=>[k,a[k]]));
const texts=rows.map(a=>pick(a,['id','headline','body','place','category','format','trigger']));
const index=rows.map(a=>pick(a,['id','trigger','theaterIds','siteIds','requiresInhabitedTarget','capability','eventKinds','publisherTheaterIds']));
for(const [path,name,data] of [['src/world-news-horror-catalog.js','HORROR_NEWS_ARTICLES',texts],['src/world-news-horror-index.js','HORROR_NEWS_INDEX',index]]){
 const packed=`// Generated from ${sources.join(' and ')}. Authored fiction, not native effects.\nexport const ${name} = ${JSON.stringify(data,null,2)};\n`;
 if(process.argv.includes('--write'))fs.writeFileSync(path,packed);else assert.equal(fs.readFileSync(path,'utf8'),packed,`${path} differs from authored source`);
}
console.log(`${rows.length} distinct v0.75 standalone reports; ${rows.filter(a=>a.format==='expanded').length} expanded. Authoritative JSON and packaged mirrors match.`);
