import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {HORROR_V076_NEWS_ARCS as arcs,HORROR_V076_NEWS_ARC_ARTICLES as articles} from '../src/horror-news-arcs-v076-content.js';
import {HORROR_NEWS_ARCS as v075} from '../src/horror-news-arcs-content.js';
import {WORLD_NEWS_ARCS as legacy} from '../src/world-news-arcs-content.js';
import {selectNewsArc,recordNewsArc,validateNewsArcs,newsArcCurrent} from '../src/world-news-arcs.js';
import {createWorldNews,restoreWorldNews,worldNewsEvidence,worldNewsTick,worldNewsAction,recordWorldNewsWarEvent,recordWorldNewsProcessing,newsRegionViable} from '../src/world-news.js';
import {newsArchiveRows,newsRelatedReports} from '../src/world-news-ui.js';
import {createGame,restoreGame} from '../src/engine.js';
import {createFoodVulnerability,resolveFoodCondition,recordFoodWitness,deliverFoodKnowledge,prepareFoodCountermeasure,foodVulnerabilityTick} from '../src/food-vulnerability.js';
import {LIVING_CONFLICT_CAPABILITIES} from '../src/living-conflict-content.js';
const offset=legacy.length+v075.length;
const bySlug=slug=>arcs.find(a=>a.id==='horror-v076-'+slug);
const words=s=>s.match(/\b[\p{L}\p{N}]+(?:[-’'][\p{L}\p{N}]+)*\b/gu)?.length||0;
// Explicit authored gate projections, not earned campaigns. Adapter/owner tests
// below separately exercise where actual food, anatomy, anomaly and war receipts arise.
function proof(a,step,at,prior=null){
 const theaterId=a.theaterIds[0]||'an_refuges',eventKind=step.eventKinds?.[0]||null;
 const e={id:`${eventKind||'observation'}:source:${at}`,trigger:step.triggers[0],at,theaterId,witness:'eu_atlantic',reporterTheaterId:'eu_atlantic',capability:step.capability||null,eventKind,eventSiteId:theaterId==='an_refuges'?'city':'abyss'};
 if(eventKind==='people-processed'){const receiptId=`loss-${at}`;e.id='people-processed:'+receiptId;e.proof={receiptId,people:e.trigger==='catastrophe'?100000:10,sourceSiteId:e.eventSiteId,sourceDomainId:null,formationId:null,observationId:null,observationAt:at};}
 if(e.trigger.startsWith('food-')){
  const institutionId=step.link==='food-source'?'planetary:eu_central':prior?.proof?.institutionId||'planetary:eu_atlantic';
  e.proof={institutionId,receiptIds:['food-digestion-1','food-digestion-2'],jobId:e.trigger==='food-deployment'?'food-job-3':null,reportId:e.trigger==='food-report'||prior?.proof?.reportId?'planetary-report-1':null};
 }
 return e;
}
function fixture(a){const s={elapsed:100,sites:[{id:'city',population:100,industry:1}]},m=createWorldNews({elapsed:0});s.worldNews=m;return {a,s,m,api:{facts:[proof(a,a.steps[0],100)],uses:new Map(),regionViable:()=>true,reporterAlive:()=>true}};}
function choose(f){f.m.arcCursor=offset+arcs.indexOf(f.a);return selectNewsArc(f.s,f.m,f.api);}
function publish(f){const c=choose(f);assert.equal(c?.arc.id,f.a.id,`${f.a.id} at ${f.s.elapsed}`);const p={id:++f.m.serial,articleId:c.text.id,publishedAt:f.s.elapsed,headline:c.text.headline,body:c.text.body,category:c.text.category,place:c.text.place,sourceLabel:'Authored boundary projection',evidence:c.evidence,read:false,arc:c.arc};f.m.publications.push(p);recordNewsArc(f.m,p,c.nextCursor);return p;}
function advance(f,step){f.s.elapsed+=f.a.delaySeconds;f.api.facts=[proof(f.a,step,f.s.elapsed,f.m.publications.at(-1)?.evidence)];}
function readyForRestore(f){f.m.nextAt=f.s.elapsed+10;f.m.nextWorldAt=f.s.elapsed+10;f.m.nextReactionAt=f.s.elapsed+10;}
const validEvidence=(e,at)=>e&&e.at>=0&&e.at<=at;
test('48 new causal contracts have 192 original 90–150 word texts and byte-matching canonical source',()=>{
 const source=JSON.parse(readFileSync(new URL('../content/news/horror-arcs-v076.json',import.meta.url)));
 assert.deepEqual(source.arcs,arcs);assert.deepEqual(source.articles,articles);assert.equal(arcs.length,48);assert.equal(articles.length,192);
 assert.equal(new Set(arcs.map(a=>JSON.stringify([a.steps,a.resolutions]))).size,48,'No duplicated gate trajectory');
 for(const key of ['id','headline','body'])assert.equal(new Set(articles.map(a=>a[key])).size,192);
 const topics=new Set();for(const a of arcs){assert.equal(a.kind,'causal');assert.equal(a.distinctReceipts,true);assert(a.archival!==a.requiresOpeningReporter);assert.equal(a.articleIds.length,4);for(const st of [...a.steps,...Object.values(a.resolutions)]){topics.add(st.triggers[0]);if(st.capability)assert(LIVING_CONFLICT_CAPABILITIES.includes(st.capability));}}
 assert.equal(topics.size,21);
 for(const [i,a] of articles.entries()){assert.equal(a.id,`H076${String(i+1).padStart(3,'0')}`);assert(words(a.body)>=90&&words(a.body)<=150,`${a.id}: ${words(a.body)}`);assert(arcs.some(x=>x.id===a.arcId&&x.articleIds.includes(a.id)));}
});
test('v0.75 authored content remains byte unchanged from checkout HEAD',()=>{
 for(const path of ['src/horror-news-arcs-content.js','content/news/horror-arcs-v075.json']){const current=readFileSync(new URL('../'+path,import.meta.url)),original=execFileSync('git',['show','HEAD:'+path],{cwd:new URL('..',import.meta.url)});assert.equal(createHash('sha256').update(current).digest('hex'),createHash('sha256').update(original).digest('hex'),path);}
});
test('every new chain reaches both endings only through three distinct dated native-proof projections and restores read state',()=>{
 const reached=new Set();
 for(const a of arcs)for(const branch of ['continued','disrupted']){const f=fixture(a);reached.add(publish(f).articleId);advance(f,a.steps[1]);reached.add(publish(f).articleId);advance(f,a.resolutions[branch]);const final=publish(f);assert.equal(final.arc.branch,branch);reached.add(final.articleId);assert.equal(new Set(f.m.publications.map(p=>p.evidence.id)).size,3);assert(validateNewsArcs(f.m,f.s,{validEvidence}));readyForRestore(f);assert(worldNewsAction(f.s,2).ok);assert.deepEqual(restoreWorldNews(f.m,f.s),f.m);assert.equal(newsArchiveRows(f.m.publications,{query:final.headline}).length,1);assert.deepEqual(newsRelatedReports(f.m.publications,final).map(p=>p.id),[1,2]);}
 assert.equal(reached.size,192);
});
test('timers, newspapers, absent/future/stale/wrong-theater facts and repeated source IDs cannot advance any new chain',()=>{
 for(const a of arcs){const f=fixture(a),opening=publish(f);advance(f,a.steps[1]);const good=structuredClone(f.api.facts[0]);
  const wrong=[null,{...good,at:opening.evidence.at},{...good,at:f.s.elapsed+1},{...good,theaterId:'na_us'},{...good,trigger:'world'},{...good,id:opening.evidence.id}];
  for(const e of wrong){f.api.facts=e?[e]:[];assert.notEqual(choose(f)?.arc.id,a.id,`${a.id}: ${JSON.stringify(e)}`);}
  f.api.facts=[{...good,at:1}];f.s.elapsed=2000;assert.notEqual(choose(f)?.arc.id,a.id);
  f.s.elapsed=220;f.api.facts=[];f.m.publications.push({id:++f.m.serial,articleId:'authored-unrelated',publishedAt:220,evidence:good});assert.notEqual(choose(f)?.arc.id,a.id,'Another newspaper is not native evidence');
 }
});
test('third installments reject both earlier receipts, same date and unrelated native kinds',()=>{
 for(const a of arcs)for(const branch of ['continued','disrupted']){const f=fixture(a);const first=publish(f);advance(f,a.steps[1]);const second=publish(f);advance(f,a.resolutions[branch]);const good=structuredClone(f.api.facts[0]);for(const e of [{...good,id:first.evidence.id},{...good,id:second.evidence.id},{...good,at:second.evidence.at},{...good,trigger:'world'}]){f.api.facts=[e];assert.notEqual(choose(f)?.arc.id,a.id);}f.api.facts=[good];publish(f);}
});
test('all precise native event kinds and anatomical capabilities reject incompatible evidence',()=>{
 for(const a of arcs)for(const branch of ['continued','disrupted']){const f=fixture(a),steps=[...a.steps,a.resolutions[branch]];for(const [i,st] of steps.entries()){if(i)advance(f,st);const good=structuredClone(f.api.facts[0]);if(st.eventKinds){f.api.facts[0].eventKind='invented-native-outcome';assert.notEqual(choose(f)?.arc.id,a.id);}f.api.facts=[structuredClone(good)];if(st.capability){f.api.facts[0].capability='unrelated-anatomy';assert.notEqual(choose(f)?.arc.id,a.id);}f.api.facts=[good];publish(f);}}
});
test('site, operation, institution and original digestion-receipt links reject nearby unrelated evidence',()=>{
 for(const a of arcs)for(const branch of ['continued','disrupted']){const f=fixture(a),steps=[...a.steps,a.resolutions[branch]];for(const [i,st] of steps.entries()){if(i)advance(f,st);const good=structuredClone(f.api.facts[0]);if(st.link){const e=f.api.facts[0];if(st.link==='site')e.eventSiteId='marsh';if(st.link==='operation')e.id=`${e.eventKind}:other-operation:${e.at}`;if(st.link==='institution')e.proof.institutionId='planetary:na_us';if(st.link==='food-source')e.proof.receiptIds=['food-digestion-80','food-digestion-81'];assert.notEqual(choose(f)?.arc.id,a.id,`${a.id}: ${st.link}`);f.api.facts=[structuredClone(good)];if(['institution','food-source'].includes(st.link)){f.api.facts[0].proof.receiptIds=['food-digestion-80','food-digestion-81'];assert.notEqual(choose(f)?.arc.id,a.id);f.api.facts=[structuredClone(good)];if(st.link==='food-source'){f.api.facts[0].proof.institutionId=f.m.publications.at(-1).evidence.proof.institutionId;assert.notEqual(choose(f)?.arc.id,a.id);}}f.api.facts=[good];}publish(f);}}
});
test('all later passages need a surviving publisher, and live continuations also need the exact opening reporter',()=>{
 for(const a of arcs){const f=fixture(a),first=publish(f);advance(f,a.steps[1]);f.api.facts[0].witness='eu_central';f.api.facts[0].reporterTheaterId='eu_central';f.api.reporterAlive=()=>false;assert.notEqual(choose(f)?.arc.id,a.id);f.api.reporterAlive=(_s,e)=>e.witness!=='eu_atlantic';if(a.requiresOpeningReporter){assert.notEqual(choose(f)?.arc.id,a.id);f.api.reporterAlive=()=>true;}const second=publish(f);f.api.reporterAlive=(_s,e)=>e.witness!=='eu_atlantic';assert.equal(newsArcCurrent(f.s,second,f.api),!a.requiresOpeningReporter);assert.equal(first.evidence.witness,'eu_atlantic');assert(validateNewsArcs(f.m,f.s,{validEvidence}));}
});
test('restore rejects forged chronology, old receipt reuse, altered text, read state and proofVersion',()=>{
 for(const a of arcs){const f=fixture(a);publish(f);advance(f,a.steps[1]);publish(f);advance(f,a.resolutions.continued);publish(f);readyForRestore(f);const edits=[m=>m.publications[1].evidence.at=m.publications[0].evidence.at,m=>m.publications[2].evidence.id=m.publications[0].evidence.id,m=>m.publications[1].evidence.theaterId='na_us',m=>m.publications[1].arc.previousId=null,m=>m.publications[2].arc.branch='disrupted',m=>m.publications[2].arc.proofVersion=2,m=>m.publications[1].body+=' false',m=>m.publications[1].read=1,m=>m.publications[1].evidence.at=m.publications[1].publishedAt+1];if(a.steps[0].capability)edits.push(m=>m.publications[0].evidence.capability='wrong');if(a.steps[1].link==='food-source')edits.push(m=>m.publications[1].evidence.proof.receiptIds=['food-digestion-90','food-digestion-91']);for(const edit of edits){const m=structuredClone(f.m);edit(m);assert.throws(()=>restoreWorldNews(m,f.s),a.id);}}
});
test('delayed publication retains event-to-prior-evidence chronology without claiming newspapers cause events',()=>{
 const f=fixture(bySlug('bus-yard'));f.api.facts=[proof(f.a,f.a.steps[0],70)];const first=publish(f);advance(f,f.a.steps[1]);f.api.facts=[proof(f.a,f.a.steps[1],80)];const second=publish(f);advance(f,f.a.resolutions.continued);f.api.facts=[proof(f.a,f.a.resolutions.continued,90)];const final=publish(f);assert(first.evidence.at<second.evidence.at&&second.evidence.at<final.evidence.at);assert(final.evidence.at<first.publishedAt);readyForRestore(f);assert.deepEqual(restoreWorldNews(f.m,f.s),f.m);
});
test('native anomaly, isolation and discovery adapters produce the washhouse sequence without changing their owners',()=>{
 const f=fixture(bySlug('bath-house'));f.s.sites=[{id:'city',population:100,industry:1}];f.s.communityHunting={cases:[{id:'case-native-1',reported:true,missing:2,communityId:'city',createdAt:100}]};f.api.facts=worldNewsEvidence(f.s);assert.equal(publish(f).evidence.id,'case-native-1');
 f.s.elapsed=220;f.s.hiddenBodies={bodies:[{id:'hidden-native-1',locationSiteId:'city',status:'isolated',events:[{kind:'isolation',at:220}]}]};f.api.facts=worldNewsEvidence(f.s);assert.equal(publish(f).evidence.id,'hidden-native-1');
 f.s.elapsed=340;f.s.humanAgendas={evidence:[{id:'ecology-native-1',kind:'ecological',siteId:'city',witnessId:'city',observedAt:340}]};f.api.facts=worldNewsEvidence(f.s);const before=JSON.stringify({cases:f.s.communityHunting,bodies:f.s.hiddenBodies,agendas:f.s.humanAgendas});publish(f);assert.equal(JSON.stringify({cases:f.s.communityHunting,bodies:f.s.hiddenBodies,agendas:f.s.humanAgendas}),before);readyForRestore(f);assert.deepEqual(restoreWorldNews(f.m,f.s),f.m);
});
test('native capability observations do not let generic growth publish anatomy-specific openings',()=>{
 for(const a of arcs.filter(a=>a.steps[0].capability)){const f=fixture(a);f.s.sites=[{id:'city',population:100,industry:1}];f.s.livingConflict={observations:[{id:'le1',siteId:'city',witnessId:'city',observedAt:100,lastSeenAt:100,capabilities:['shell']}]};f.api.facts=worldNewsEvidence(f.s);if(a.steps[0].capability!=='shell')assert.notEqual(choose(f)?.arc.id,a.id);f.s.livingConflict.observations[0].capabilities=[a.steps[0].capability];f.api.facts=worldNewsEvidence(f.s);assert.equal(publish(f).evidence.capability,a.steps[0].capability);}
});
test('food owner earns two observed receipts, transfers the exact knowledge, and completes a paid deployment before its chain can finish',()=>{
 const f=fixture(bySlug('flour-silo'));f.s.foodVulnerability=createFoodVulnerability();f.s.planetaryWar={reports:[]};f.s.planetaryTheaters={theaters:{eu_atlantic:{population:100},eu_central:{population:100}}};
 const w={institutionId:'planetary:eu_atlantic',witnessId:'native-observer',reporterTheaterId:'eu_atlantic'};
 for(const at of [50,100]){f.s.elapsed=at;const r=resolveFoodCondition(f.s,{rawKg:10,baseUsableKg:8,affectedKg:2,digestorId:'native-digestor',theaterId:'an_refuges'});assert(r.wasteExtraKg>0);assert(recordFoodWitness(f.s,r.receiptId,w,{canWitness:()=>true}));}
 assert.equal(f.s.foodVulnerability.knowledge.length,1);f.api.facts=worldNewsEvidence(f.s);const first=publish(f);assert.equal(first.evidence.trigger,'food-discovery');
 f.s.elapsed=220;const k=f.s.foodVulnerability.knowledge[0],reportId='planetary-report-1';f.s.planetaryWar.reports.push({id:reportId,status:'delivered',foodWeakness:true,receivedAt:220});
 assert(deliverFoodKnowledge(f.s,{fromId:w.institutionId,toId:'planetary:eu_central',reportId},{deliveredReport:()=>true,deliveredFoodProof:()=>({receiptIds:k.receiptIds,learnedAt:100,sentAt:180,deliveredAt:220})}));assert.equal(f.s.foodVulnerability.knowledge.length,2);assert.notEqual(f.s.foodVulnerability.knowledge[0].institutionId,f.s.foodVulnerability.knowledge[1].institutionId);
 f.api.facts=worldNewsEvidence(f.s);const second=publish(f);assert.equal(second.evidence.trigger,'food-report');assert.deepEqual(second.evidence.proof.receiptIds,first.evidence.proof.receiptIds);
 f.s.elapsed=340;const api={countermeasureAccess:()=>({ok:true,remainingKg:1000,availableKg:20}),payHumanFood:(_s,{amountKg})=>amountKg};assert(prepareFoodCountermeasure(f.s,{institutionId:'planetary:eu_central',witnessId:'native-response',sourceKey:'theater:an_refuges:ecology',amountKg:100},api).ok);
 f.api.facts=worldNewsEvidence(f.s);assert.notEqual(choose(f)?.arc.id,f.a.id,'Working job is not a deployment');f.s.elapsed=370;foodVulnerabilityTick(f.s,30,api);assert.equal(f.s.foodVulnerability.jobs[0].result,'deployed');assert(f.s.foodVulnerability.jobs[0].paidKg>0);f.api.facts=worldNewsEvidence(f.s);const nativeBefore=JSON.stringify(f.s.foodVulnerability);const final=publish(f);assert.equal(final.evidence.trigger,'food-deployment');assert.equal(final.evidence.proof.institutionId,second.evidence.proof.institutionId);assert.equal(JSON.stringify(f.s.foodVulnerability),nativeBefore);readyForRestore(f);assert.deepEqual(restoreWorldNews(f.m,f.s),f.m);
});
test('native war adapter carries the same operation through witnessed capture and escape without inventing an arrival',()=>{
 const f=fixture(bySlug('custody-gate'));f.s.planetaryTheaters={theaters:{an_refuges:{population:100},eu_atlantic:{population:100}}};f.s.planetaryWar={formations:[{id:'human1',theaterId:'an_refuges',populationTheaterId:'eu_atlantic',personnel:100,status:'active'}],observations:[{id:'war1',theaterId:'an_refuges',kind:'attack',sourceId:'roundup1'}],accounts:{}};
 recordWorldNewsWarEvent(f.s,'swarm-captured',{operationId:'roundup1',theaterId:'an_refuges'});f.api.facts=worldNewsEvidence(f.s);assert.equal(publish(f).evidence.id,'swarm-captured:roundup1:100');f.s.elapsed=220;
 recordWorldNewsWarEvent(f.s,'captives-escaped',{operationId:'unrelated-roundup',theaterId:'an_refuges',formationId:'human1'});f.api.facts=worldNewsEvidence(f.s);assert.notEqual(choose(f)?.arc.id,f.a.id);
 recordWorldNewsWarEvent(f.s,'captives-escaped',{operationId:'roundup1',theaterId:'an_refuges'});f.api.facts=worldNewsEvidence(f.s);assert.equal(publish(f).evidence.id,'captives-escaped:roundup1:220');assert(!f.api.facts.some(e=>e.trigger==='displacement'));
});
test('world-news cadence advances a native chain without per-stage cursor manipulation, and full current save preserves it',()=>{
 const s=createGame();s.elapsed=0;s.ending=null;s.sites.find(t=>t.id==='city').population=100;s.sites.find(t=>t.id==='city').owned=false;s.sites.find(t=>t.id==='city').ruined=false;
 s.worldNews=createWorldNews(s);s.worldNews.arcCursor=offset; // Select only an opening; continuations use production priority.
 let began=false,developed=false;
 for(let at=10;at<=2200;at+=30){s.elapsed=at;s.communityHunting.cases=[{id:'bounded-case',reported:true,missing:1,communityId:'city',createdAt:at}];if(began)s.hiddenBodies={bodies:[{id:'bounded-hidden',locationSiteId:'city',status:'isolated',events:[{kind:'isolation',at}]}]};if(developed)s.humanAgendas={evidence:[{id:'bounded-ecology',kind:'ecological',siteId:'city',witnessId:'city',observedAt:at}]};worldNewsTick(s);const r=s.worldNews.arcStates[arcs[0].id];began||=!!r;developed||=r?.stage>=2;if(r?.stage===3)break;}
 assert.equal(s.worldNews.arcStates[arcs[0].id]?.stage,3);assert.equal(s.worldNews.publications.filter(p=>p.arc?.id===arcs[0].id).length,3);assert(worldNewsAction(s,s.worldNews.arcStates[arcs[0].id].latestId).ok);
 // Full-save check uses a pristine current owner state and the dated immutable
 // journal only; the adapter projections above are not claimed as an earned save.
 const clean=createGame();clean.elapsed=s.elapsed;clean.worldNews=structuredClone(s.worldNews);assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(clean))).worldNews,clean.worldNews);
});

test('a stable native neural observation updated in place cannot masquerade as a new causal receipt',()=>{
 const f=fixture(bySlug('listening-post'));f.s.sites=[{id:'city',population:100,industry:1}];f.s.livingConflict={observations:[{id:'le1',siteId:'city',witnessId:'city',observedAt:100,lastSeenAt:100,capabilities:['cortex']}]};f.api.facts=worldNewsEvidence(f.s);const first=publish(f);assert.equal(first.evidence.id,'le1');f.s.elapsed=220;f.s.livingConflict.observations[0].lastSeenAt=220;f.api.facts=worldNewsEvidence(f.s);assert.notEqual(choose(f)?.arc.id,f.a.id);f.s.livingConflict.observations.push({id:'le2',siteId:'city',witnessId:'city',observedAt:220,lastSeenAt:220,capabilities:['cortex','shell']});f.api.facts=worldNewsEvidence(f.s);assert.equal(publish(f).evidence.id,'le2');
});

test('live current-news presentation fails closed when its required opening publication is absent',()=>{
 const f=fixture(arcs.find(a=>a.requiresOpeningReporter));publish(f);advance(f,f.a.steps[1]);const second=publish(f);assert(newsArcCurrent(f.s,second,f.api));const original=f.m.publications;f.m.publications=[second];assert.equal(newsArcCurrent(f.s,second,f.api),false);f.m.publications=original;f.m.publications[0].evidence=null;assert.equal(newsArcCurrent(f.s,second,f.api),false);
});

test('ocean observations cannot open terrestrial scenes, even with a living external publisher',()=>{
 const s={elapsed:100,planetaryTheaters:{theaters:{eu_atlantic:{population:100},ocn_n_atlantic:{population:0}}},planetaryWar:{observations:[{id:'sea1',observedAt:100,latestSourceId:'source1',theaterId:'ocn_n_atlantic',kind:'neural'}],accounts:{eu_atlantic:{lastDirectSighting:{observationId:'sea1',observedAt:100,sourceId:'source1',theaterId:'ocn_n_atlantic'}}}}};s.worldNews=createWorldNews({elapsed:0});
 const facts=worldNewsEvidence(s),api={facts,uses:new Map(),regionViable:newsRegionViable,reporterAlive:(_s,e)=>newsRegionViable(s,e.reporterTheaterId)};
 for(const a of arcs.filter(a=>!a.theaterIds.some(id=>id.startsWith('ocn_')))){s.worldNews.arcCursor=offset+arcs.indexOf(a);assert.notEqual(selectNewsArc(s,s.worldNews,api)?.arc.id,a.id,a.id);}
});
test('a living publisher cannot continue a live scene after its regional or exact named-site population is gone',()=>{
 for(const slug of ['treatment-plant','reservoir-walk']){const f=fixture(bySlug(slug));f.s.planetaryTheaters={theaters:{an_refuges:{population:100,initialAreaKm2:100}}};f.api.regionViable=newsRegionViable;const first=publish(f);advance(f,f.a.steps[1]);if(f.a.sceneAtOpeningSite)f.s.sites[0].population=0;else f.s.planetaryTheaters.theaters.an_refuges.population=0;assert.notEqual(choose(f)?.arc.id,f.a.id);assert.equal(newsArcCurrent(f.s,first,f.api),false);assert(validateNewsArcs(f.m,f.s,{validEvidence}),'Historical evidence survives loss of its origin');}
 const f=fixture(bySlug('treatment-plant'));f.s.planetaryTheaters={theaters:{an_refuges:{population:0,initialAreaKm2:100}}};assert.notEqual(choose(f)?.arc.id,f.a.id,'An authored permissive publisher callback cannot override an extinct initialized origin');
});
test('a site-linked opening requires a real event-site anchor and cannot be stranded by generic regional growth',()=>{
 for(const a of arcs.filter(a=>a.sceneAtOpeningSite)){const f=fixture(a);delete f.api.facts[0].eventSiteId;assert.notEqual(choose(f)?.arc.id,a.id);f.api.facts[0].eventSiteId='not-a-native-place';assert.notEqual(choose(f)?.arc.id,a.id);f.api.facts[0].eventSiteId='city';publish(f);}
});
test('re-observed cumulative loss snapshots never supply a new person-loss installment',()=>{
 const f=fixture(bySlug('furnace-glow'));f.s.livingConflict={observations:[{id:'living1',siteId:'city',witnessId:'city',observedAt:100,lastSeenAt:100,capabilities:['furnace']}]};f.api.facts=worldNewsEvidence(f.s);publish(f);
 f.s.elapsed=220;f.s.hungerResponse={reports:[{actorId:'directorate',siteId:'city',sourceId:'city',status:'verified',paid:10,observedAt:220,evidence:{consumed:1,fronts:[{residentsLost:100000}]}}]};f.api.facts=worldNewsEvidence(f.s);assert.notEqual(choose(f)?.arc.id,f.a.id,'Cumulative snapshot cannot create the development loss');
 const lose=(people,id)=>recordWorldNewsProcessing(f.s,{theaterId:'an_refuges',sourceSiteId:'city',people,receipt:{id,kind:'consume',people,at:f.s.elapsed}},{humanAgendaObserver:()=>f.s.sites[0]},()=>false);
 f.s.actors={directorate:{}};lose(10,'real-loss-1');f.api.facts=worldNewsEvidence(f.s);assert.equal(publish(f).evidence.proof.receiptId,'real-loss-1');
 f.s.elapsed=340;f.s.hungerResponse.reports[0].observedAt=340;f.api.facts=worldNewsEvidence(f.s);assert.notEqual(choose(f)?.arc.id,f.a.id,'Refreshed unchanged totals cannot create a second death event');lose(100000,'real-loss-2');f.api.facts=worldNewsEvidence(f.s);assert.equal(publish(f).evidence.proof.receiptId,'real-loss-2');readyForRestore(f);assert.deepEqual(restoreWorldNews(f.m,f.s),f.m);
 for(const a of arcs)for(const st of [...a.steps,...Object.values(a.resolutions)])if(['consumption','catastrophe'].includes(st.triggers[0]))assert.deepEqual(st.eventKinds,['people-processed']);
});
