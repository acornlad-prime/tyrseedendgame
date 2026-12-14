#!/usr/bin/env node
// Authored inventory only. This neither exercises the browser nor advances time.
import assert from 'node:assert/strict';
import {HORROR_V077_NEWS_ARTICLES as reports} from '../src/world-news-horror-v077-catalog.js';
import {HORROR_V077_NEWS_INDEX as index} from '../src/world-news-horror-v077-index.js';
import {WORLD_BACKGROUND_V077_ARTICLES as background,WORLD_BACKGROUND_V077_INDEX as backgroundIndex} from '../src/world-background-v077-content.js';
import {HORROR_V077_NEWS_ARCS as arcs,HORROR_V077_NEWS_ARC_ARTICLES as installments} from '../src/horror-news-arcs-v077-content.js';
import {WORLD_GEOPOLITICS_V077_ARTICLES as geopolitics,WORLD_GEOPOLITICS_V077_INDEX as geopoliticsIndex} from '../src/world-geopolitics-v077-content.js';
import {CREATURE_V077_HORROR_PASSAGES as body} from '../src/creature-horror-v077-content.js';
import {CREATURE_HORROR_PASSAGES as originalBody} from '../src/creature-horror-content.js';
const all=[...reports,...background,...geopolitics,...installments,...body],news=[...reports,...background,...geopolitics,...installments];
assert.equal(geopolitics.length,31);assert.equal(geopoliticsIndex.length,31);assert.equal(reports.length,74);assert.equal(index.length,74);assert.equal(background.length,24);assert.equal(backgroundIndex.length,24);assert.equal(arcs.length,12);assert.equal(installments.length,48);assert.equal(body.length,60);assert.equal(all.length,237);
assert.equal(new Set(all.map(x=>x.body)).size,all.length);assert.equal(new Set(news.map(x=>x.id)).size,news.length);
assert.deepEqual(body.map(p=>p.id).sort(),originalBody.map(p=>p.id).sort());
assert.equal(new Set(body.map(p=>p.contentId)).size,60);assert(body.every(p=>p.contentId.startsWith('creature-v077-')));
assert(all.every(p=>p.body?.trim()&&!/TODO|PLACEHOLDER|\{[A-Za-z][A-Za-z0-9_:-]*\}/.test(p.body)));
for(const a of arcs)assert.deepEqual(installments.filter(p=>p.arcId===a.id).map(p=>p.id),a.articleIds);
for(const [texts,metadata] of [[reports,index],[background,backgroundIndex],[geopolitics,geopoliticsIndex]])assert.deepEqual(texts.map(p=>p.id),metadata.map(p=>p.id));
const words=s=>s.match(/\b[\p{L}\p{N}]+(?:[-’'][\p{L}\p{N}]+)*\b/gu)?.length||0;
const stats=rows=>({texts:rows.length,words:rows.reduce((n,x)=>n+words(x.body),0),minimumWords:Math.min(...rows.map(x=>words(x.body))),maximumWords:Math.max(...rows.map(x=>words(x.body)))});
console.log(JSON.stringify({version:'0.77.0',status:'Authored inventory only; not browser acceptance, attained gameplay or publication',new:{standalone:stats(reports),background:stats(background),geopolitics:stats(geopolitics),investigations:arcs.length,installments:stats(installments),creatureReplacements:stats(body),total:stats(all)},backgroundSystems:[...new Set(background.map(a=>a.worldSystemId))],geopoliticalSystems:[...new Set(geopolitics.map(a=>a.worldSystemId))],publicationKinds:Object.fromEntries([['background',background],['geopolitics',geopolitics]].map(([name,rows])=>[name,{world:rows.filter(a=>a.trigger==='world').length,reactions:rows.filter(a=>a.trigger!=='world').length}])),activeNews:news.length,stableBodyRecords:body.length},null,2));
