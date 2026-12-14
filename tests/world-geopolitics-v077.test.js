import test from 'node:test';
import assert from 'node:assert/strict';
import {WORLD_GEOPOLITICS_V077_ARTICLES as articles,WORLD_GEOPOLITICS_V077_INDEX as index} from '../src/world-geopolitics-v077-content.js';
import {PLANETARY_THEATERS} from '../src/planetary-theater-content.js';
const theaters=new Map(PLANETARY_THEATERS.map(t=>[t.id,t]));
test('global politics has thirty-one unique articles in ten connected political networks',()=>{
 assert.equal(articles.length,31);assert.equal(new Set(articles.map(a=>a.id)).size,31);
 const networks=new Map();for(const a of articles){assert.match(a.id,/^G077\d{3}$/);assert.ok(a.body.length>450&&a.body.length<5000);assert.equal(a.format,'expanded');for(const key of ['headline','place','category','topic','worldSystemId','worldSystemTitle'])assert.ok(a[key]);if(!networks.has(a.worldSystemId))networks.set(a.worldSystemId,[]);networks.get(a.worldSystemId).push(a);}
 assert.equal(networks.size,10);for(const group of networks.values()){assert.ok(group.some(a=>a.trigger==='world'));assert.ok(group.some(a=>a.trigger!=='world'));assert.equal(new Set(group.map(a=>a.worldSystemTitle)).size,1);}
});
test('index preserves all exact evidence gates and every theater is native',()=>{
 const keys=['id','trigger','theaterIds','siteIds','worldSystemId','worldSystemTitle','topic','eventTheaterIds','publisherTheaterIds','eventSiteIds','requiresEventSite','requiresInhabitedTarget','capability','eventKinds'];
 for(const a of articles){const row=index.find(i=>i.id===a.id);for(const key of keys)assert.deepEqual(row[key],a[key]);for(const key of ['theaterIds','eventTheaterIds','publisherTheaterIds'])for(const id of a[key]||[])assert.ok(theaters.has(id),`${a.id}: ${id}`);if(a.trigger==='world'){assert.ok(a.theaterIds.length);assert.doesNotMatch(a.body,/organism|cortex|feeding edge|biological border/i);}else{assert.ok(a.eventTheaterIds?.length);assert.ok(a.publisherTheaterIds?.length);}}
});
test('marine, capture, consumption and territorial loss retain distinct native meanings',()=>{
 for(const a of articles.filter(a=>a.trigger==='marine')){for(const id of a.eventTheaterIds)assert.equal(theaters.get(id).domainId,'ocean');for(const id of a.publisherTheaterIds){assert.notEqual(theaters.get(id).domainId,'ocean');assert.ok(theaters.get(id).neighborIds.some(n=>theaters.get(n).domainId==='ocean'));}}
 assert.deepEqual(articles.find(a=>a.trigger==='consumption').eventKinds,['people-processed']);assert.deepEqual(articles.find(a=>a.trigger==='captivity').eventKinds,['swarm-captured']);assert.deepEqual(articles.find(a=>a.trigger==='territorial_loss').eventKinds,['swarm-won']);assert.equal(articles.find(a=>a.trigger==='neural').capability,'cortex');
});
test('politics reconnects named household movements instead of resetting the world',()=>{
 const text=articles.map(a=>a.body).join('\n');for(const name of ['Food Before Contracts','Human Priority','Sailing Guarantee','Stay Together'])assert.ok(text.includes(name));assert.match(text,/thermal citizenship/i);
});
