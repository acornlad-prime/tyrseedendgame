#!/usr/bin/env node
// Deterministic packaging. Authored reporting never changes native outcomes.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {LIVING_CONFLICT_CAPABILITIES} from '../src/living-conflict-content.js';
import {PLANETARY_THEATERS,PLANETARY_NAMED_SITE_THEATERS} from '../src/planetary-theater-content.js';
const sources=['a','b','c','d'].map(part=>`content/news/horror-reports-${part}-v076.json`);
const rows=sources.flatMap(path=>JSON.parse(fs.readFileSync(path,'utf8')));
const triggers=new Set(['anomaly','discovery','visible_growth','feeding','captivity','consumption','hidden_exposed','marine','neural','escape','territorial_loss','defense','retreat','evacuation','displacement','catastrophe','nuclear','supply_disruption','food-discovery','food-deployment','food-report']);
const places=new Set(PLANETARY_THEATERS.map(t=>t.id)),capabilities=new Set(LIVING_CONFLICT_CAPABILITIES),kinds=new Set(['swarm-captured','captives-escaped','swarm-won','swarm-withdrawn','swarm-defeated','feeding-interdicted','artery-interdicted','human-evacuate','human-retreat','human-reinforce','nuclear-detonation','food-vulnerability','people-processed']);
assert.equal(rows.length,480,'Authored standalone count, excluding runtime mirrors');
for(const key of ['id','headline','body'])assert.equal(new Set(rows.map(a=>a[key])).size,rows.length,`Duplicate ${key}`);
for(const [i,a] of rows.entries()){
 assert.equal(a.id,`N076${String(i+1).padStart(3,'0')}`);
 for(const key of ['headline','body','place','category'])assert(typeof a[key]==='string'&&a[key].trim().length>0&&a[key].length<5000,`${a.id}: ${key}`);
 assert(triggers.has(a.trigger),`${a.id}: unsupported evidence trigger`);
 assert(['brief','expanded'].includes(a.format),`${a.id}: format`);
 assert(Array.isArray(a.theaterIds)&&Array.isArray(a.siteIds),`${a.id}: geography`);
 for(const id of [...a.theaterIds,...(a.eventTheaterIds||[]),...(a.publisherTheaterIds||[])])assert(places.has(id),`${a.id}: unknown theater ${id}`);
 for(const id of a.siteIds)assert(PLANETARY_NAMED_SITE_THEATERS[id],`${a.id}: unknown site ${id}`);
 if(a.capability)assert(capabilities.has(a.capability)&&['neural','visible_growth'].includes(a.trigger),`${a.id}: unsupported capability contract`);
 for(const kind of a.eventKinds||[])assert(kinds.has(kind),`${a.id}: unsupported event kind ${kind}`);
 assert(typeof a.requiresInhabitedTarget==='boolean',`${a.id}: locality premise`);
 assert(Array.isArray(a.prerequisites)&&a.prerequisites.length>0,`${a.id}: editorial evidence boundary`);
 const count=a.body.match(/\b[\p{L}\p{N}]+(?:[-’'][\p{L}\p{N}]+)*\b/gu)?.length||0;
 assert(count>=(a.format==='expanded'?130:55)&&count<=(a.format==='expanded'?210:100),`${a.id}: ${count} body words`);
}
assert.equal(rows.filter(a=>a.format==='brief').length,320,'Brief count');
assert.equal(rows.filter(a=>a.format==='expanded').length,160,'Expanded count');
for(const a of rows){
 if(a.trigger==='neural')assert.equal(a.capability,'cortex',`${a.id}: neural observations require cortex`);
 if(a.trigger==='escape')assert(a.eventKinds?.includes('captives-escaped'),`${a.id}: escaped captives require the actual outcome`);
}
const pick=(a,keys)=>Object.fromEntries(keys.filter(k=>a[k]!==undefined).map(k=>[k,a[k]]));
const texts=rows.map(a=>pick(a,['id','headline','body','place','category','format','trigger']));
const index=rows.map(a=>pick(a,['id','trigger','theaterIds','eventTheaterIds','siteIds','requiresInhabitedTarget','capability','eventKinds','publisherTheaterIds']));
for(const [path,name,data] of [['src/world-news-horror-v076-catalog.js','HORROR_V076_NEWS_ARTICLES',texts],['src/world-news-horror-v076-index.js','HORROR_V076_NEWS_INDEX',index]]){
 const packed=`// Generated from ${sources.join(' and ')}. Authored fiction, not native effects.\nexport const ${name} = ${JSON.stringify(data,null,2)};\n`;
 if(process.argv.includes('--write'))fs.writeFileSync(path,packed);else assert.equal(fs.readFileSync(path,'utf8'),packed,`${path} differs from authored source`);
}
console.log(`${rows.length} distinct v0.76 standalone reports; ${rows.filter(a=>a.format==='expanded').length} expanded. Authoritative JSON and packaged mirrors match.`);
