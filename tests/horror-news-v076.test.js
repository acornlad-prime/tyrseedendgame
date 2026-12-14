import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGame,restoreGame} from '../src/engine.js';
import {WORLD_NEWS_INDEX} from '../src/world-news-index.js';
import {WORLD_NEWS_ARTICLES} from '../src/world-news-catalog.js';
import {WORLD_NEWS_ARC_ARTICLES} from '../src/world-news-arcs-content.js';
import {HORROR_NEWS_ARC_ARTICLES} from '../src/horror-news-arcs-content.js';
import {HORROR_V076_NEWS_ARC_ARTICLES} from '../src/horror-news-arcs-v076-content.js';
import {FOOD_NEWS_ARTICLES} from '../src/food-vulnerability-news.js';
import {FOOD_NEWS_INDEX} from '../src/food-vulnerability-news.js';
import {HORROR_NEWS_ARTICLES} from '../src/world-news-horror-catalog.js';
import {HORROR_NEWS_INDEX} from '../src/world-news-horror-index.js';
import {HORROR_V076_NEWS_INDEX} from '../src/world-news-horror-v076-index.js';
import {HORROR_V076_NEWS_ARTICLES} from '../src/world-news-horror-v076-catalog.js';
import {PLANETARY_THEATERS} from '../src/planetary-theater-content.js';
import {createWorldNews,worldNewsTick,restoreWorldNews,newsPublicationCurrent,worldNewsAction} from '../src/world-news.js';
import {newsArchiveRows,newsRelatedReports} from '../src/world-news-ui.js';
const source=['a','b','c','d'].flatMap(part=>JSON.parse(readFileSync(new URL(`../content/news/horror-reports-${part}-v076.json`,import.meta.url))));
const textById=new Map(HORROR_V076_NEWS_ARTICLES.map(a=>[a.id,a]));
const words=s=>s.match(/\b[\p{L}\p{N}]+(?:[-’'][\p{L}\p{N}]+)*\b/gu)?.length||0;
function pool(trigger){const generations=[[...WORLD_NEWS_INDEX,...FOOD_NEWS_INDEX],HORROR_NEWS_INDEX,HORROR_V076_NEWS_INDEX].map(g=>g.filter(a=>a.trigger===trigger)),out=[];for(let i=0;i<Math.max(...generations.map(g=>g.length));i++)for(const g of generations)if(g[i])out.push(g[i]);return out;}
// Authored finite projection boundaries, not earned playthroughs. The saved
// reporting evidence is supplied explicitly. Existing v055/v061 tests exercise
// the native observation/debit/arrival adapters that create such evidence.
function projection(a,{at=90,publishedAt=100}={}){
 const s={elapsed:publishedAt,ending:null,sites:[],planetaryTheaters:{theaters:{eu_central:{population:100,initialPopulation:100,initialAreaKm2:100,controlledAreaKm2:0},eu_atlantic:{population:100,initialPopulation:100,initialAreaKm2:100,controlledAreaKm2:0}}},communityHunting:{cases:[]},hiddenBodies:{bodies:[]},planetaryWar:{formations:[],events:[],observations:[],accounts:{},reports:[]}};
 const e={id:'authored-'+a.id,trigger:a.trigger,at,theaterId:'eu_central',witness:'eu_atlantic',reporterTheaterId:'eu_atlantic',capability:a.capability||null,eventKind:a.eventKinds?.[0]||null};
 if(a.trigger==='anomaly')s.communityHunting.cases.push({id:e.id,reported:true,missing:1});
 if(a.trigger==='hidden_exposed')s.hiddenBodies.bodies.push({id:e.id,status:'isolated',events:[]});
 if(a.trigger==='evacuation'){e.id='authored-formation:'+at;e.eventKind='human-evacuate';s.planetaryWar.formations.push({id:'authored-formation',status:'moving',kind:'evacuate',startedAt:at,theaterId:e.theaterId});}
 if(e.eventKind==='people-processed'){e.proof={sourceSiteId:null,sourceDomainId:'europe',receiptId:'v076-receipt-'+a.id,people:a.trigger==='catastrophe'?100000:1,formationId:'authored-human-observer',observationId:'observed-'+a.id,observationAt:at};e.id='people-processed:'+e.proof.receiptId;}
 if(e.eventKind==='swarm-captured'){const op='authored-operation-'+a.id;e.id=`swarm-captured:${op}:${at}`;s.planetaryWar.assaults=[{id:op,status:'custody',targetTheaterId:e.theaterId}];s.planetaryTheaters.theaters[e.theaterId].captured=1;}
 if(a.trigger.startsWith('food-')){e.eventKind='food-vulnerability';e.proof={institutionId:'planetary:eu_atlantic',receiptIds:['food-digestion-1','food-digestion-2'],jobId:a.trigger==='food-deployment'?'food-job-1':null,reportId:a.trigger==='food-report'?'planetary-report-1':null};}
 s.worldNews={...createWorldNews({elapsed:0}),nextAt:publishedAt,nextReactionAt:publishedAt,nextWorldAt:publishedAt+120,nextArcAt:publishedAt+130,evidence:[e],cursors:{[a.trigger]:pool(a.trigger).findIndex(x=>x.id===a.id)}};
 return {s,e};
}
test('480 independent original reports match their canonical authoring sources and exact index',()=>{
 assert.equal(source.length,480);assert.equal(HORROR_V076_NEWS_ARTICLES.length,480);assert.equal(HORROR_V076_NEWS_INDEX.length,480);
 assert.equal(new Set(source.map(a=>a.id)).size,480);assert.equal(new Set(source.map(a=>a.headline)).size,480);assert.equal(new Set(source.map(a=>a.body)).size,480);
 assert.equal(source.filter(a=>a.format==='expanded').length,160);
 const all=[...WORLD_NEWS_ARTICLES,...WORLD_NEWS_ARC_ARTICLES,...FOOD_NEWS_ARTICLES,...HORROR_NEWS_ARTICLES,...HORROR_NEWS_ARC_ARTICLES,...HORROR_V076_NEWS_ARTICLES,...HORROR_V076_NEWS_ARC_ARTICLES];
 assert.equal(all.length,1459);assert.equal(new Set(all.map(a=>a.id)).size,1459,'Cross-catalog article identities must remain unique');
 for(const a of source){const t=textById.get(a.id),ix=HORROR_V076_NEWS_INDEX.find(x=>x.id===a.id);assert.equal(t.body,a.body);assert.equal(t.headline,a.headline);assert.equal(ix.trigger,a.trigger);assert(a.prerequisites.length);const n=words(a.body);assert(n>=(a.format==='expanded'?130:55)&&n<=(a.format==='expanded'?210:100),`${a.id}: ${n}`);}
});
test('every new report publishes from its explicitly authored eligible boundary, stays immutable, and restores',()=>{
 const seen=new Set();
 for(const a of HORROR_V076_NEWS_INDEX){const {s}=projection(a),before=structuredClone(s);worldNewsTick(s);const p=s.worldNews.publications[0];assert.equal(p?.articleId,a.id,`${a.id} did not publish`);seen.add(p.articleId);assert(newsPublicationCurrent(s,p),a.id);assert.deepEqual(restoreWorldNews(s.worldNews,s),s.worldNews);assert(worldNewsAction(s,p.id).ok);assert.equal(s.worldNews.publications[0].read,true);const frozen=structuredClone(p);s.planetaryTheaters.theaters.eu_atlantic.population=0;assert.equal(newsPublicationCurrent(s,p),false,`${a.id}: dead reporter`);assert.deepEqual(s.worldNews.publications[0],frozen);delete before.worldNews;const after=structuredClone(s);delete after.worldNews;after.planetaryTheaters.theaters.eu_atlantic.population=100;assert.deepEqual(after,before,`${a.id}: presentation changed native owners`);}
 assert.equal(seen.size,480);
});
test('new prose is not eligibility: absent, future and expired evidence never publishes new reports',()=>{
 for(const a of HORROR_V076_NEWS_INDEX){for(const age of ['absent','future','expired']){const {s}=projection(a);if(age==='absent')s.worldNews.evidence=[];else if(age==='future')s.worldNews.evidence[0].at=s.elapsed+1;else{s.elapsed=2000;s.worldNews.nextAt=2000;s.worldNews.nextReactionAt=2000;s.worldNews.nextWorldAt=2120;s.worldNews.nextArcAt=2130;s.worldNews.evidence[0].at=1;}worldNewsTick(s);assert(!s.worldNews.publications.some(p=>p.articleId===a.id),`${a.id}: ${age}`);}}
});
test('v0.76 perspectives appear third in existing reactive pools rather than waiting for old catalog exhaustion',()=>{
 const a=HORROR_V076_NEWS_INDEX.find(x=>x.trigger==='discovery'),{s}=projection(a);s.planetaryTheaters.theaters.af_west={population:100,initialPopulation:100,initialAreaKm2:100,controlledAreaKm2:0};s.worldNews.evidence[0].theaterId='af_west';s.worldNews.cursors.discovery=0;worldNewsTick(s);const first=s.worldNews.publications[0];assert(first&&!first.articleId.startsWith('H'));s.elapsed=130;worldNewsTick(s);assert(s.worldNews.publications[1]?.articleId.startsWith('H'));assert.equal(s.worldNews.publications[0],first);s.elapsed=160;worldNewsTick(s);assert.equal(s.worldNews.publications[2]?.articleId,a.id);s.elapsed=190;worldNewsTick(s);assert.equal(s.worldNews.publications.length,3,'Per-observation standalone budget remains three');
});
test('archive searches new text, composes read filters and links actual source without altering it',()=>{
 const a=HORROR_V076_NEWS_INDEX[0],{s}=projection(a);worldNewsTick(s);const p=s.worldNews.publications[0],copy={...structuredClone(p),id:2,articleId:'authored-related',read:true};s.worldNews.publications.push(copy);const before=JSON.stringify(s.worldNews);assert.equal(newsArchiveRows(s.worldNews.publications,{query:p.headline}).length,2);assert.equal(newsArchiveRows(s.worldNews.publications,{query:p.headline,unread:true}).length,1);assert.deepEqual(newsRelatedReports(s.worldNews.publications,p).map(x=>x.id),[2]);assert.equal(JSON.stringify(s.worldNews),before);
});
test('full current save retains a new authored reporting receipt and read state without enabling deprecated paths',()=>{
 const s=createGame();s.elapsed=100;const a=HORROR_V076_NEWS_INDEX.find(a=>a.trigger==='discovery'),f=projection(a);s.worldNews=f.s.worldNews;worldNewsTick(s);assert.equal(s.worldNews.publications[0]?.articleId,a.id);worldNewsAction(s,1);const restored=restoreGame(JSON.parse(JSON.stringify(s)));assert.deepEqual(restored.worldNews,s.worldNews);assert.notEqual(restored.deprecatedPathsEnabled,true);
});

test('v0.76 constrained reports reject wrong capability, wrong outcome and forged population-processing proof',()=>{
 for(const a of HORROR_V076_NEWS_INDEX){
  if(a.capability){const {s}=projection(a);s.worldNews.evidence[0].capability='not-observed';worldNewsTick(s);assert(!s.worldNews.publications.some(p=>p.articleId===a.id),`${a.id}: wrong capability`);}
  if(a.eventKinds?.length){const {s}=projection(a);s.worldNews.evidence[0].eventKind='not-the-outcome';worldNewsTick(s);assert(!s.worldNews.publications.some(p=>p.articleId===a.id),`${a.id}: wrong event kind`);}
  if(a.eventKinds?.includes('people-processed')){const {s}=projection(a);worldNewsTick(s);assert.equal(s.worldNews.publications[0]?.articleId,a.id);delete s.worldNews.publications[0].evidence.proof;assert.throws(()=>restoreWorldNews(s.worldNews,s),/Invalid world news/);}
 }
});
test('all surviving legacy articles remain byte-identical across the expanded pool and retain read state',()=>{
 const a=HORROR_NEWS_INDEX.find(x=>x.trigger==='discovery'),{s}=projection(a);worldNewsTick(s);const p=s.worldNews.publications[0];assert.equal(p.articleId,a.id);worldNewsAction(s,p.id);const snapshot=structuredClone(p);
 for(let i=0;i<3;i++){s.elapsed+=30;worldNewsTick(s);}assert.deepEqual(s.worldNews.publications[0],snapshot);assert.deepEqual(restoreWorldNews(s.worldNews,s).publications[0],snapshot);
});

test('new standalone histories cannot replace an authored report with unrelated prose',()=>{
 for(const key of ['headline','body','place','category']){const a=HORROR_V076_NEWS_INDEX.find(a=>a.trigger==='discovery'),{s}=projection(a);worldNewsTick(s);s.worldNews.publications[0][key]='Replaced content';assert.throws(()=>restoreWorldNews(s.worldNews,s),/Invalid world news history/);}
});

test('actual-event geography cannot borrow a terrestrial publisher for an ocean scene, while archives retain destroyed land origins',()=>{
 const constrained=HORROR_V076_NEWS_INDEX.filter(a=>a.eventTheaterIds?.length);assert(constrained.length>=6);
 for(const a of constrained){
  const f=projection(a);worldNewsTick(f.s);assert.equal(f.s.worldNews.publications[0]?.articleId,a.id);const frozen=structuredClone(f.s.worldNews.publications[0]);
  f.s.planetaryTheaters.theaters.eu_central.population=0;assert.deepEqual(restoreWorldNews(f.s.worldNews,f.s).publications[0],frozen,'Historical terrestrial scene must not vanish with later loss');
  const {s}=projection(a);s.worldNews.evidence[0].theaterId='ocn_n_atlantic';s.planetaryTheaters.theaters.ocn_n_atlantic={population:0,initialPopulation:0,initialAreaKm2:100};worldNewsTick(s);assert(!s.worldNews.publications.some(p=>p.articleId===a.id),`${a.id}: continental publisher must not launder an ocean origin`);
  const forged=structuredClone(f.s.worldNews);forged.publications[0].evidence.theaterId='ocn_n_atlantic';assert.throws(()=>restoreWorldNews(forged,f.s),/Invalid world news/);
 }
});
