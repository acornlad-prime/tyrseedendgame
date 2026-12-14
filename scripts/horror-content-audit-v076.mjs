#!/usr/bin/env node
// Bounded authored inventory audit. It does not advance a campaign.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {HORROR_V076_NEWS_ARTICLES as reports} from '../src/world-news-horror-v076-catalog.js';
import {HORROR_V076_NEWS_INDEX as index} from '../src/world-news-horror-v076-index.js';
import {HORROR_V076_NEWS_ARCS as arcs,HORROR_V076_NEWS_ARC_ARTICLES as installments} from '../src/horror-news-arcs-v076-content.js';
import {CREATURE_V076_HORROR_PASSAGES as body} from '../src/creature-horror-v076-content.js';
import {HORROR_NEWS_ARTICLES as previousReports} from '../src/world-news-horror-catalog.js';
import {HORROR_NEWS_ARC_ARTICLES as previousArcs} from '../src/horror-news-arcs-content.js';
import {CREATURE_HORROR_PASSAGES as previousBody} from '../src/creature-horror-content.js';
import {WORLD_NEWS_ARTICLES as baseReports} from '../src/world-news-catalog.js';
import {WORLD_NEWS_ARC_ARTICLES as baseArcs} from '../src/world-news-arcs-content.js';
import {FOOD_NEWS_ARTICLES as food} from '../src/food-vulnerability-news.js';
const words=s=>s.match(/\b[\p{L}\p{N}]+(?:[-’'][\p{L}\p{N}]+)*\b/gu)?.length||0;
const all=[...reports,...installments,...body],old=[...previousReports,...previousArcs,...previousBody,...baseReports,...baseArcs,...food],news=[...reports,...installments,...previousReports,...previousArcs,...baseReports,...baseArcs,...food];
assert.equal(reports.length,480);assert.equal(index.length,480);assert.equal(arcs.length,48);assert.equal(installments.length,192);assert.equal(body.length,120);assert.equal(all.length,792);assert.equal(news.length,1459);
assert.equal(new Set(all.map(x=>x.body)).size,792,'New authored bodies must be distinct');
assert.equal(new Set(news.map(x=>x.id)).size,1459,'Every news text needs a stable unique identity');
assert.equal(new Set([...old,...all].map(x=>x.id)).size,old.length+all.length,'New identities cannot overwrite previous work');
const oldBodies=new Set(old.map(x=>x.body));assert(all.every(x=>!oldBodies.has(x.body)),'Do not count an old body as a new one');
assert(reports.every(x=>!x.body.includes('TODO')&&!x.body.includes('PLACEHOLDER')));
const canonical=['a','b','c','d'].flatMap(p=>JSON.parse(fs.readFileSync(`content/news/horror-reports-${p}-v076.json`,'utf8')));
assert.equal(canonical.length,480);for(const a of canonical){assert.equal(reports.find(r=>r.id===a.id)?.body,a.body);assert.equal(index.find(r=>r.id===a.id)?.trigger,a.trigger);}
const canonicalArcs=JSON.parse(fs.readFileSync('content/news/horror-arcs-v076.json','utf8'));
assert.deepEqual(canonicalArcs.arcs,arcs);assert.deepEqual(canonicalArcs.articles,installments);
const groupStats=rows=>({texts:rows.length,words:rows.reduce((n,x)=>n+words(x.body),0),minimumWords:Math.min(...rows.map(x=>words(x.body))),maximumWords:Math.max(...rows.map(x=>words(x.body)))});
const files=['a','b','c','d'].map(p=>`content/news/horror-reports-${p}-v076.json`).concat('content/news/horror-arcs-v076.json','src/creature-horror-v076-content.js');
const inventory={version:'0.76.0',status:'authored inventory only; not browser acceptance or publication',new:{standalone:groupStats(reports),investigations:arcs.length,installments:groupStats(installments),creature:groupStats(body),total:groupStats(all)},formats:{brief:reports.filter(r=>r.format==='brief').length,expanded:reports.filter(r=>r.format==='expanded').length},previousNews:787,totalNews:news.length,bodyContracts:new Set(body.map(p=>p.trigger)).size,standaloneTriggers:Object.fromEntries([...new Set(index.map(p=>p.trigger))].sort().map(t=>[t,index.filter(p=>p.trigger===t).length])),canonicalHashes:Object.fromEntries(files.map(p=>[p,createHash('sha256').update(fs.readFileSync(p)).digest('hex')]))};
console.log(JSON.stringify(inventory,null,2));
