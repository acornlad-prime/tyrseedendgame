#!/usr/bin/env node
// Packages authored prose only. Never manufactures text or native effects.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {LIVING_CONFLICT_CAPABILITIES} from '../src/living-conflict-content.js';
import {WORLD_NEWS_INDEX} from '../src/world-news-index.js';
import {HORROR_NEWS_INDEX} from '../src/world-news-horror-index.js';
import {HORROR_V076_NEWS_INDEX} from '../src/world-news-horror-v076-index.js';
const source='content/news/horror-reports-v077.json';
const rows=JSON.parse(fs.readFileSync(source,'utf8'));
const previous=[...WORLD_NEWS_INDEX,...HORROR_NEWS_INDEX,...HORROR_V076_NEWS_INDEX].filter(a=>a.trigger!=='world');
const triggers=new Set(previous.map(a=>a.trigger));
assert.equal(rows.length,74);
for(const key of ['id','headline','body'])assert.equal(new Set(rows.map(a=>a[key])).size,rows.length,`Duplicate ${key}`);
for(const [i,a] of rows.entries()){
 assert.equal(a.id,`N077${String(i+1).padStart(3,'0')}`);
 for(const key of ['headline','body','place','category'])assert(typeof a[key]==='string'&&a[key].trim()&&a[key].length<5000,`${a.id}: ${key}`);
 assert(triggers.has(a.trigger),`${a.id}: unsupported trigger`);
 assert.equal(a.format,'expanded');
 assert.deepEqual(a.theaterIds,[]);assert.deepEqual(a.siteIds,[]);
 assert.equal(a.requiresInhabitedTarget,false);
 assert(a.prerequisites?.length,`${a.id}: documented evidence boundary`);
 assert((a.body.match(/\S+/g)||[]).length>=45,`${a.id}: substantial authored report`);
 assert(!/\{\{|\$\{|TODO|TBD/.test(a.body),`${a.id}: unfinished placeholder`);
 if(a.capability)assert(LIVING_CONFLICT_CAPABILITIES.includes(a.capability));
 if(a.trigger==='neural')assert.equal(a.capability,'cortex');
 if(['food-discovery','food-deployment','food-report'].includes(a.trigger))assert.deepEqual(a.eventKinds,['food-vulnerability']);
 if(a.trigger==='escape')assert.deepEqual(a.eventKinds,['captives-escaped']);
}
for(const trigger of triggers)assert(rows.filter(a=>a.trigger===trigger).length>=2,`Missing native trigger ${trigger}`);
for(const capability of LIVING_CONFLICT_CAPABILITIES)assert(rows.filter(a=>a.capability===capability).length>=2,`Missing native capability ${capability}`);
const pairs=new Set(previous.flatMap(a=>(a.eventKinds||[]).map(kind=>`${a.trigger}:${kind}`)));
for(const pair of pairs){const [trigger,kind]=pair.split(':');assert(rows.filter(a=>a.trigger===trigger&&a.eventKinds?.includes(kind)).length>=2,`Missing native event condition ${pair}`);}
const pick=(a,keys)=>Object.fromEntries(keys.filter(k=>a[k]!==undefined).map(k=>[k,a[k]]));
for(const [path,name,keys] of [
 ['src/world-news-horror-v077-catalog.js','HORROR_V077_NEWS_ARTICLES',['id','headline','body','place','category','format','trigger']],
 ['src/world-news-horror-v077-index.js','HORROR_V077_NEWS_INDEX',['id','trigger','theaterIds','siteIds','requiresInhabitedTarget','requiresEventSite','capability','eventKinds']]
]){
 const packed=`// Generated from ${source}. Authored fiction; native evidence owns outcomes.\nexport const ${name} = ${JSON.stringify(rows.map(a=>pick(a,keys)),null,2)};\n`;
 if(process.argv.includes('--write'))fs.writeFileSync(path,packed);else assert.equal(fs.readFileSync(path,'utf8'),packed,`${path}: stale package`);
}
console.log(`${rows.length} authored reports; ${triggers.size} reaction triggers; ${LIVING_CONFLICT_CAPABILITIES.length} capabilities; ${pairs.size} trigger/event-kind conditions. Source and runtime mirrors match.`);
