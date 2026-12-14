import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {HORROR_V077_NEWS_ARCS as arcs,HORROR_V077_NEWS_ARC_ARTICLES as installments} from '../src/horror-news-arcs-v077-content.js';
import {HORROR_V077_NEWS_ARTICLES as reports} from '../src/world-news-horror-v077-catalog.js';
import {HORROR_V077_NEWS_INDEX as reportIndex} from '../src/world-news-horror-v077-index.js';
import {WORLD_BACKGROUND_V077_ARTICLES as background,WORLD_BACKGROUND_V077_INDEX as backgroundIndex} from '../src/world-background-v077-content.js';
import {WORLD_GEOPOLITICS_V078_ARTICLES as geopolitical,WORLD_GEOPOLITICS_V078_INDEX as geopoliticalIndex} from '../src/world-geopolitics-v078-content.js';
import {selectNewsArc,recordNewsArc,validateNewsArcs} from '../src/world-news-arcs.js';
import {restoreWorldNews,worldNewsTick,worldNewsEvidence,recordWorldNewsWarEvent,recordWorldNewsProcessing,newsPublicationCurrent} from '../src/world-news.js';
import {PLANETARY_NAMED_SITE_THEATERS,PLANETARY_THEATERS} from '../src/planetary-theater-content.js';
import {newsRelatedReports} from '../src/world-news-ui.js';
import {createFoodVulnerability,resolveFoodCondition,recordFoodWitness,prepareFoodCountermeasure,foodVulnerabilityTick} from '../src/food-vulnerability.js';
import {newsState,receipt} from './helpers/news-v077-projections.js';
import {WORLD_GEOPOLITICS_V077_ARTICLES as priorGeopolitics} from '../src/world-geopolitics-v077-content.js';
import {WORLD_NEWS_ARCS as oldArcs} from '../src/world-news-arcs-content.js';
import {HORROR_NEWS_ARCS as v075Arcs} from '../src/horror-news-arcs-content.js';
import {HORROR_V076_NEWS_ARCS as v076Arcs} from '../src/horror-news-arcs-v076-content.js';
const offset=oldArcs.length+v075Arcs.length+v076Arcs.length;
const activeIds=new Set([...reports,...background,...geopolitical,...installments].map(a=>a.id));
function fixture(a){const s=newsState();return {a,s,m:s.worldNews,api:{facts:[receipt(a,a.steps[0],100)],uses:new Map(),regionViable:()=>true,reporterAlive:()=>true}};}
function choose(f){f.m.arcCursor=offset+arcs.indexOf(f.a);return selectNewsArc(f.s,f.m,f.api);}
function publish(f){const c=choose(f);assert.equal(c?.arc.id,f.a.id,`${f.a.id} at ${f.s.elapsed}`);const p={id:++f.m.serial,articleId:c.text.id,publishedAt:f.s.elapsed,headline:c.text.headline,body:c.text.body,category:c.text.category,place:c.text.place,sourceLabel:'Authored projection',evidence:c.evidence,read:false,arc:c.arc};f.m.publications.push(p);recordNewsArc(f.m,p,c.nextCursor);f.api.uses.set(p.evidence.id,(f.api.uses.get(p.evidence.id)||0)+1);return p;}
function advance(f,step){f.s.elapsed+=f.a.delaySeconds;f.api.facts=[receipt(f.a,step,f.s.elapsed,f.m.publications.at(-1)?.evidence)];}
function ready(f){f.m.nextAt=f.s.elapsed+10;f.m.nextReactionAt=f.s.elapsed+10;f.m.nextWorldAt=f.s.elapsed+10;}
test('active catalogs have honest unique counts and exact text/index coverage',()=>{
 assert(arcs.length>0&&reports.length>0&&background.length>0);assert.equal(activeIds.size,reports.length+background.length+geopolitical.length+installments.length);assert.equal(installments.length,arcs.length*4);assert.equal(activeIds.size,177,'Only active edition news, not legacy padding');assert.equal(geopolitical.length,31);assert.equal([...backgroundIndex,...geopoliticalIndex].filter(a=>a.trigger==='world').length,31);assert.equal([...backgroundIndex,...geopoliticalIndex].filter(a=>a.trigger!=='world').length,24);
 for(const [texts,index] of [[reports,reportIndex],[background,backgroundIndex],[geopolitical,geopoliticalIndex]])assert.deepEqual(texts.map(a=>a.id).sort(),index.map(a=>a.id).sort());
 for(const a of backgroundIndex)assert(a.worldSystemId&&a.topic);
});
test('every new chain reaches both exact branches through linked distinct receipts and restores',()=>{
 for(const a of arcs)for(const branch of ['continued','disrupted']){const f=fixture(a);publish(f);advance(f,a.steps[1]);publish(f);advance(f,a.resolutions[branch]);assert.equal(publish(f).arc.branch,branch);assert.equal(new Set(f.m.publications.map(p=>p.evidence.id)).size,3);ready(f);assert.deepEqual(restoreWorldNews(f.m,f.s),f.m);assert(validateNewsArcs(f.m,f.s,{validEvidence:(e,at)=>e.at<=at}));}
});
test('wrong event, capability, site, operation or food receipt cannot impersonate a thread step',()=>{
 for(const a of arcs)for(const branch of ['continued','disrupted']){const f=fixture(a);for(const [i,step] of [...a.steps,a.resolutions[branch]].entries()){if(i)advance(f,step);const good=structuredClone(f.api.facts[0]);const mutations=[e=>e.trigger='world',e=>e.at=f.s.elapsed+1];if(step.eventKinds?.length)mutations.push(e=>e.eventKind='unrelated-outcome');if(step.capability)mutations.push(e=>e.capability='wrong-anatomy');if(step.link==='site')mutations.push(e=>delete e.eventSiteId);if(step.link==='operation')mutations.push(e=>e.id=`${e.eventKind}:unrelated-operation:${e.at}`);if(['institution','food-source'].includes(step.link))mutations.push(e=>e.proof.receiptIds=['food-digestion-90','food-digestion-91']);if(i)mutations.push(e=>e.id=f.m.publications[0].evidence.id,e=>e.at=f.m.publications.at(-1).evidence.at);for(const mutate of mutations){f.api.facts=[structuredClone(good)];mutate(f.api.facts[0]);assert.notEqual(choose(f)?.arc.id,a.id,`${a.id} stage ${i+1}`);}f.api.facts=[good];publish(f);}}
});
test('no timer, unrelated regional newspaper or old civic thread produces a new ending',()=>{
 for(const a of arcs){const f=fixture(a);publish(f);advance(f,a.steps[1]);publish(f);advance(f,a.resolutions.disrupted);f.api.facts=[];f.m.publications.push({id:++f.m.serial,articleId:'authored-unrelated',evidence:{...receipt(a,a.resolutions.disrupted,f.s.elapsed),trigger:'territorial_loss'}});assert.notEqual(choose(f)?.arc.id,a.id);}
});
test('pre-revamp exact histories and oversized legacy cursors survive while future selection is new only',()=>{
 const legacy=JSON.parse(readFileSync(new URL('./fixtures/news-v077/legacy-history.json',import.meta.url)));
 for(const c of legacy.cases){const s={...structuredClone(c.state),worldNews:restoreWorldNews(c.news,c.state)};assert.deepEqual(s.worldNews,c.news);for(const p of s.worldNews.publications)assert.equal(newsPublicationCurrent(s,p),false);const frozen=structuredClone(s.worldNews.publications);s.elapsed+=180;worldNewsTick(s);assert.deepEqual(s.worldNews.publications.slice(0,frozen.length),frozen);for(const p of s.worldNews.publications.slice(frozen.length))assert(activeIds.has(p.articleId));}
});
test('background publication alternates recurring systems and never generates legacy news',()=>{
 const s=newsState(10);for(let i=0;i<40;i++){s.elapsed=10+i*120;worldNewsTick(s);}assert.deepEqual(new Set(s.worldNews.publications.map(p=>p.articleId)),new Set([...backgroundIndex,...geopoliticalIndex].filter(a=>a.trigger==='world').map(a=>a.id)));let last=null;for(const p of s.worldNews.publications){assert(activeIds.has(p.articleId));const a=[...backgroundIndex,...geopoliticalIndex].find(a=>a.id===p.articleId);assert(a);assert.notEqual(a.worldSystemId,last);last=a.worldSystemId;}
});
test('one native source receives at most two publications total, one standalone and one thread opening',()=>{
 const a=arcs.find(a=>a.steps[0].capability==='shell')||arcs[0],s=newsState(100),e=receipt(a,a.steps[0],90);s.worldNews.evidence=[e];for(let i=0;i<12;i++){s.elapsed=100+i*60;worldNewsTick(s);}const same=s.worldNews.publications.filter(p=>p.evidence?.id===e.id);assert(same.some(p=>p.arc?.stage===1),'Eligible thread opening receives priority');assert(same.length<=2);assert(same.filter(p=>!p.arc).length<=1);assert(same.filter(p=>p.arc?.stage===1).length<=1);for(const p of s.worldNews.publications)assert(activeIds.has(p.articleId));
});
test('arc selection respects exhausted global receipt budgets',()=>{for(const a of arcs){const f=fixture(a);f.api.uses.set(f.api.facts[0].id,2);assert.equal(selectNewsArc(f.s,f.m,f.api),null);}});
test('an unfinished investigation reserves its exact site or research pair, but permits its continuation',()=>{
 for(const a of arcs){const f=fixture(a),opening=publish(f);f.s.elapsed+=a.delaySeconds;
  for(const b of arcs.filter(b=>b.id!==a.id)){const e=receipt(b,b.steps[0],f.s.elapsed,opening.evidence);if(opening.evidence.eventSiteId)e.eventSiteId=opening.evidence.eventSiteId;if(opening.evidence.proof?.receiptIds&&e.proof)e.proof.receiptIds=opening.evidence.proof.receiptIds;f.api.facts=[e];const candidate=choose(f);if(e.eventSiteId===opening.evidence.eventSiteId&&e.eventSiteId||e.proof?.receiptIds&&opening.evidence.proof?.receiptIds)assert.notEqual(candidate?.arc.stage,1);}
  f.api.facts=[receipt(a,a.steps[1],f.s.elapsed,opening.evidence)];assert.equal(choose(f)?.arc.stage,2);
 }
});
test('new history rejects rewritten prose and reused receipts without weakening old archives',()=>{
 for(const a of arcs){const f=fixture(a);publish(f);advance(f,a.steps[1]);publish(f);advance(f,a.resolutions.continued);publish(f);ready(f);for(const mutate of [m=>m.publications[1].body+=' false',m=>m.publications[2].evidence.id=m.publications[0].evidence.id,m=>m.publications[1].arc.previousId=null,m=>m.publications[0].read=1]){const bad=structuredClone(f.m);mutate(bad);assert.throws(()=>restoreWorldNews(bad,f.s));}}
});
test('destroyed scene blocks live follow-up but permits externally witnessed terminal account',()=>{
 for(const a of arcs.filter(a=>a.allowDestroyedOriginResolution)){
  const f=fixture(a);f.api.facts[0].witness='na_us';f.api.facts[0].reporterTheaterId='na_us';const opening=publish(f),site=f.s.sites.find(t=>t.id===opening.evidence.eventSiteId);assert(site);advance(f,a.steps[1]);site.population=0;assert.notEqual(choose(f)?.arc.id,a.id,'Live second installment cannot resurrect the scene');site.population=100;publish(f);advance(f,a.resolutions.disrupted);site.population=0;f.s.planetaryTheaters.theaters[opening.evidence.theaterId].population=0;
  const good=structuredClone(f.api.facts[0]);good.witness='eu_central';good.reporterTheaterId='eu_central';f.api.facts=[good];
  f.api.reporterAlive=(_s,e)=>e.reporterTheaterId!=='na_us';assert.notEqual(choose(f)?.arc.id,a.id,'Original newsroom must survive');
  f.api.reporterAlive=(_s,e)=>e.reporterTheaterId!=='eu_central';assert.notEqual(choose(f)?.arc.id,a.id,'Terminal newsroom must survive');
  f.api.reporterAlive=()=>true;const terminal=publish(f);assert.equal(terminal.arc.stage,3);ready(f);assert.deepEqual(restoreWorldNews(f.m,f.s),f.m,'Destroyed origin does not erase exact archival text');assert(newsPublicationCurrent(f.s,terminal));
  f.s.planetaryTheaters.theaters.eu_central.population=0;assert.equal(newsPublicationCurrent(f.s,terminal),false);assert.deepEqual(restoreWorldNews(f.m,f.s),f.m,'Later reporter loss also preserves archive');
 }
});
test('site-linked native loss cannot substitute a mismatched source site or below-threshold catastrophe',()=>{
 for(const a of arcs){const f=fixture(a);publish(f);advance(f,a.steps[1]);publish(f);const step=a.resolutions.disrupted;if(!step.eventKinds?.includes('people-processed'))continue;advance(f,step);publish(f);ready(f);const index=f.m.publications.length-1;
  for(const mutate of [e=>e.proof.sourceSiteId='abyss',e=>e.eventSiteId='abyss',e=>delete e.proof,...(step.triggers.includes('catastrophe')?[e=>e.proof.people=99999]:[])]){const bad=structuredClone(f.m);mutate(bad.publications[index].evidence);assert.throws(()=>restoreWorldNews(bad,f.s));}
 }
});
function reportFixture(a){
 const s=newsState(),e=receipt(a,{...a,triggers:[a.trigger]},90);s.worldNews.nextAt=100;s.worldNews.nextReactionAt=100;s.worldNews.nextWorldAt=220;s.worldNews.nextArcAt=230;s.worldNews.evidence=[e];s.worldNews.cursors[a.trigger]=[...backgroundIndex,...geopoliticalIndex,...reportIndex].filter(x=>x.trigger===a.trigger).findIndex(x=>x.id===a.id);
 if(a.trigger==='anomaly')s.communityHunting={cases:[{id:e.id,reported:true,missing:1}]};
 if(a.trigger==='hidden_exposed')s.hiddenBodies={bodies:[{id:e.id,status:'isolated'}]};
 if(a.trigger==='evacuation'){e.id='authored-formation:90';e.eventKind='human-evacuate';s.planetaryWar={formations:[{id:'authored-formation',status:'moving',kind:'evacuate',startedAt:90,theaterId:e.theaterId}]};}
 if(e.eventKind==='swarm-captured'){s.planetaryWar={assaults:[{id:'authored-operation',status:'custody',targetTheaterId:e.theaterId}]};s.planetaryTheaters.theaters[e.theaterId].captured=1;}
 return {s,e};
}
test('every standalone publishes from its precise gate, preserves owner state and roundtrips exact text',()=>{
 for(const a of reportIndex){const {s}=reportFixture(a),before=structuredClone(s);worldNewsTick(s);assert.equal(s.worldNews.publications[0]?.articleId,a.id);assert.deepEqual(restoreWorldNews(s.worldNews,s),s.worldNews);const after=structuredClone(s);delete before.worldNews;delete after.worldNews;assert.deepEqual(after,before);for(const key of ['headline','body','place','category']){const bad=structuredClone(s.worldNews);bad.publications[0][key]='Rewritten history';assert.throws(()=>restoreWorldNews(bad,s),a.id+': '+key);}}
});
test('standalone reports reject missing, future, stale, wrong-anatomy and wrong-outcome evidence',()=>{
 for(const a of reportIndex){const mutations=[f=>f.s.worldNews.evidence=[],f=>f.e.at=101,f=>{f.s.elapsed=2000;f.e.at=1;f.s.worldNews.nextArcAt=2130;f.s.worldNews.nextWorldAt=2120;}];if(a.capability)mutations.push(f=>f.e.capability='wrong-anatomy');if(a.eventKinds?.length)mutations.push(f=>f.e.eventKind='unrelated-outcome');for(const mutate of mutations){const f=reportFixture(a);mutate(f);worldNewsTick(f.s);assert(!f.s.worldNews.publications.some(p=>p.articleId===a.id),a.id);}}
});
test('restore rejects a second standalone treatment of the same receipt',()=>{
 const pair=reportIndex.filter(a=>a.trigger==='discovery').slice(0,2);assert.equal(pair.length,2);const {s}=reportFixture(pair[0]);worldNewsTick(s);const text=reports.find(a=>a.id===pair[1].id),p={...structuredClone(s.worldNews.publications[0]),id:2,articleId:text.id,headline:text.headline,body:text.body,category:text.category,place:text.place};s.worldNews.publications.push(p);s.worldNews.serial=2;assert.throws(()=>restoreWorldNews(s.worldNews,s));
});
function tickWithoutOwnerChanges(s){const before=structuredClone(s);worldNewsTick(s);const after=structuredClone(s);delete before.worldNews;delete after.worldNews;assert.deepEqual(after,before);}
function assertSourceBudget(s,id,{opening=false}={}){const ps=s.worldNews.publications.filter(p=>p.evidence?.id===id);assert(ps.length<=2);assert(ps.filter(p=>!p.arc).length<=1);assert(ps.filter(p=>p.arc?.stage===1).length<=1);if(opening)assert.equal(ps.filter(p=>p.arc?.stage===1).length,1);return ps;}
test('a delivered planetary report has one receipt across recipient copies and later forwarding',()=>{
 const s=newsState(),report={id:'native-delivered-report',status:'delivered',deliveredAt:90,observedAt:80,observedTheaterId:'eu_central',recipientIds:['eu_atlantic','na_us']};s.planetaryWar={reports:[report]};const facts=worldNewsEvidence(s);assert.equal(facts.length,2);assert.deepEqual(new Set(facts.map(e=>e.id)),new Set([report.id]));assert.equal(new Set(facts.map(e=>e.witness)).size,2);
 for(let i=0;i<8;i++){s.elapsed=100+i*60;if(i===2)report.recipientIds.push('as_south');tickWithoutOwnerChanges(s);assertSourceBudget(s,report.id);}assert.equal(s.worldNews.publications.filter(p=>p.evidence?.id===report.id).length,1);assert.deepEqual(restoreWorldNews(s.worldNews,s),s.worldNews);
});
test('response-network forwards share the original source with direct observations, even after date refresh',()=>{
 const s=newsState();s.sites.find(t=>t.id==='city').owner='office-a';s.sites.find(t=>t.id==='foundry').owner='office-b';
 const source='native-ecology-source';s.humanAgendas={evidence:[{id:source,kind:'ecological',siteId:'shield',witnessId:'city',observedAt:90}]};s.planetaryResponseNetwork={reports:[{id:'forward-a',evidenceId:source,receivedAt:95,observedAt:90,siteId:'shield',actorId:'office-a',kind:'ecological'},{id:'forward-b',evidenceId:source,receivedAt:96,observedAt:90,siteId:'shield',actorId:'office-b',kind:'ecological'}]};
 const facts=worldNewsEvidence(s);assert.equal(facts.length,4);assert.deepEqual(new Set(facts.map(e=>e.id)),new Set([source]));assert.deepEqual(new Set(facts.map(e=>e.trigger)),new Set(['feeding','discovery']));
 for(let i=0;i<10;i++){s.elapsed=100+i*120;s.humanAgendas.evidence[0].observedAt=s.elapsed-10;for(const r of s.planetaryResponseNetwork.reports)r.observedAt=s.elapsed-10;tickWithoutOwnerChanges(s);assertSourceBudget(s,source,{opening:true});}
 const ps=assertSourceBudget(s,source,{opening:true});assert.equal(ps.length,2);assert.equal(ps.filter(p=>p.arc).length,1,'Refreshed timestamp is not a distinct second-installment receipt');assert.deepEqual(restoreWorldNews(s.worldNews,s),s.worldNews);
 const fallback=newsState();fallback.sites.find(t=>t.id==='city').owner='office-a';fallback.planetaryResponseNetwork={reports:[{id:'old-forward-without-source',receivedAt:90,observedAt:80,siteId:'shield',actorId:'office-a',kind:'ecological'}]};assert.equal(worldNewsEvidence(fallback)[0].id,'old-forward-without-source');
});
test('verified cumulative snapshots retain actor/site identity across refreshed dates and topic aliases',()=>{
 const s=newsState(),r={actorId:'directorate',siteId:'shield',status:'verified',paid:5,observedAt:90,sourceId:'city',evidence:{consumed:10,consumedPeople:1,fronts:[{residentsLost:100000}]}};s.hungerResponse={reports:[r]};const id='verified:directorate:shield';let first=null;
 for(let i=0;i<10;i++){s.elapsed=100+i*120;r.observedAt=s.elapsed-10;r.evidence.consumed+=10;const facts=worldNewsEvidence(s);assert.equal(facts.length,2);assert.deepEqual(new Set(facts.map(e=>e.id)),new Set([id]));assert(facts.every(e=>e.at===r.observedAt));tickWithoutOwnerChanges(s);assertSourceBudget(s,id);if(!first)first=structuredClone(s.worldNews.publications.find(p=>p.evidence?.id===id));}
 assert(first);const ps=assertSourceBudget(s,id);assert.equal(ps.length,1);assert.equal(ps.filter(p=>p.arc).length,0,'Cumulative snapshots are not processing receipts for native-loss chains');assert.deepEqual(ps[0],first,'Later review must not rewrite the first account');assert.deepEqual(restoreWorldNews(s.worldNews,s),s.worldNews);
 s.hungerResponse.reports.push({...structuredClone(r),actorId:'other-command'},{...structuredClone(r),siteId:'city'});assert.deepEqual(new Set(worldNewsEvidence(s).map(e=>e.id)),new Set([id,'verified:other-command:shield','verified:directorate:city']),'Independent actor/site knowledge is not accidentally collapsed');
});
test('a third food command must be new, not a report returned to either prior institution',()=>{
 for(const a of arcs.filter(a=>Object.values(a.resolutions).some(st=>st.newInstitution))){const f=fixture(a);const first=publish(f);advance(f,a.steps[1]);const second=publish(f);const [branch,step]=Object.entries(a.resolutions).find(([,st])=>st.newInstitution);advance(f,step);const good=structuredClone(f.api.facts[0]);for(const old of [first,second]){f.api.facts=[{...structuredClone(good),proof:{...good.proof,institutionId:old.evidence.proof.institutionId}}];assert.notEqual(choose(f)?.arc.id,a.id);}f.api.facts=[good];assert.equal(publish(f).arc.branch,branch);ready(f);for(const old of [first,second]){const bad=structuredClone(f.m);bad.publications.at(-1).evidence.proof.institutionId=old.evidence.proof.institutionId;assert.throws(()=>restoreWorldNews(bad,f.s));}}
});
test('related worldline reports link only already-published same-system accounts',()=>{
 const first=backgroundIndex[0],same=backgroundIndex.filter(a=>a.worldSystemId===first.worldSystemId),other=backgroundIndex.find(a=>a.worldSystemId!==first.worldSystemId);assert(same.length>=2);assert(other);const p={id:1,articleId:first.id,publishedAt:100,evidence:null,topic:'shared-topic'};
 const pubs=[p,{id:2,articleId:same[1].id,publishedAt:120,evidence:null},{id:3,articleId:other.id,publishedAt:110,evidence:null,topic:'shared-topic'},{id:4,articleId:'unpublished-unknown',publishedAt:115,evidence:null,topic:'shared-topic'}];const before=structuredClone(pubs);assert.deepEqual(newsRelatedReports(pubs,p).map(p=>p.id),[2]);assert.deepEqual(newsRelatedReports([p],p),[]);assert.deepEqual(pubs,before);
});
function nativeWorldline(a,{theaterId=a.eventTheaterIds?.[0],publisher=a.publisherTheaterIds?.[0]||'eu_atlantic',capability=a.capability,siteId=a.eventSiteIds?.[0],securedAreaKm2=1,eventKind=a.eventKinds?.[0]}={}){
 const s=newsState(),at=90;siteId??=Object.keys(PLANETARY_NAMED_SITE_THEATERS).find(id=>PLANETARY_NAMED_SITE_THEATERS[id]===theaterId);
 s.worldNews.nextAt=100;s.worldNews.nextReactionAt=100;s.worldNews.nextWorldAt=220;s.worldNews.nextArcAt=230;s.worldNews.cursors[a.trigger]=[...backgroundIndex,...geopoliticalIndex,...reportIndex].filter(x=>x.trigger===a.trigger).findIndex(x=>x.id===a.id);
 if(['marine','feeding','discovery'].includes(a.trigger)){
  s.planetaryWar={observations:[{id:'native-sighting',observedAt:at,latestSourceId:'native-body',sourceId:'native-body',theaterId,kind:a.trigger==='feeding'?'harvest':'attack'}],accounts:{[publisher]:{lastDirectSighting:{observationId:'native-sighting',observedAt:at,sourceId:'native-body',theaterId}}}};
 }else if(a.trigger==='visible_growth'||a.trigger==='neural'){
  const witness=Object.keys(PLANETARY_NAMED_SITE_THEATERS).find(id=>PLANETARY_NAMED_SITE_THEATERS[id]===publisher)||'city';s.livingConflict={observations:[{id:'native-anatomy',siteId,witnessId:witness,observedAt:at,lastSeenAt:at,capabilities:[capability||'shell']}]};
 }else if(a.trigger==='displacement')s.planetaryWar={events:[{id:'native-arrival',kind:'human-arrived',operationKind:'evacuate',formationId:'native-evacuation',civilians:10,at,toTheaterId:theaterId}]};
 else if(a.trigger==='hidden_exposed')s.hiddenBodies={bodies:[{id:'native-hidden',locationSiteId:siteId,status:'isolated',events:[{kind:'isolation',at}]}]};
 else if(a.trigger==='captivity'&&!a.eventKinds?.includes('swarm-captured'))s.swarmRaids={records:[{id:'native-raid',remaining:10,status:'held',custodyObservations:[{id:'native-custody',at,siteId,witnessId:'icevault'}]}]};
 else if(['escape','supply_disruption','territorial_loss','captivity'].includes(a.trigger)){s.planetaryWar={formations:[{id:'native-human-operation',personnel:10,status:'active',theaterId,populationTheaterId:publisher}]};s.elapsed=90;recordWorldNewsWarEvent(s,eventKind,{operationId:'native-operation',formationId:'native-human-operation',theaterId,securedAreaKm2});if(a.trigger==='captivity'){s.planetaryWar.assaults=[{id:'native-operation',status:'custody',targetTheaterId:theaterId}];s.planetaryTheaters.theaters[theaterId].captured=10;}s.elapsed=100;}
 else if(a.trigger==='food-deployment'){
  s.foodVulnerability=createFoodVulnerability();const institutionId='planetary:'+publisher;for(const time of [30,60]){s.elapsed=time;const r=resolveFoodCondition(s,{rawKg:10,baseUsableKg:8,affectedKg:2,digestorId:'native-digestor',theaterId});assert(recordFoodWitness(s,r.receiptId,{institutionId,witnessId:'native-food-observer',reporterTheaterId:publisher},{canWitness:()=>true}));}
  const api={countermeasureAccess:()=>({ok:true,remainingKg:1000,availableKg:20}),payHumanFood:(_s,{amountKg})=>amountKg};assert(prepareFoodCountermeasure(s,{institutionId,witnessId:'native-response',sourceKey:'theater:'+theaterId+':ecology',amountKg:100},api).ok);s.elapsed=90;foodVulnerabilityTick(s,30,api);assert.equal(s.foodVulnerability.jobs[0].result,'deployed');s.elapsed=100;
 }
 else if(a.trigger==='consumption'){
  s.planetaryWar={formations:[{id:'native-loss-observer',status:'active',theaterId,populationTheaterId:publisher,personnel:10,equipmentUnits:1,supplyUnits:1,fuelUnits:1,observationId:'native-harvest-sighting'}],observations:[{id:'native-harvest-sighting',theaterId,kind:'harvest',observedAt:90}]};s.elapsed=90;recordWorldNewsProcessing(s,{people:10,theaterId,sourceDomainId:PLANETARY_THEATERS.find(t=>t.id===theaterId).domainId,receipt:{id:'native-processing-receipt',kind:'consume',people:10,at:90}},{},()=>false);s.elapsed=100;
 }
 else throw Error('Add actual adapter projection for '+a.id+' '+a.trigger);
 s.worldNews.topicCursor=[...new Set(worldNewsEvidence(s).map(e=>e.trigger))].indexOf(a.trigger);if(s.worldNews.topicCursor<0)s.worldNews.topicCursor=0;
 return s;
}
test('worldline reactions are reachable through native adapters with event-specific locations',()=>{
 const reactions=backgroundIndex.filter(a=>a.trigger!=='world');
 for(const a of reactions){const s=nativeWorldline(a),facts=worldNewsEvidence(s);assert(s.worldNews.evidence.every(e=>['captives-escaped','artery-interdicted'].includes(e.eventKind)),'Saved evidence only from native war recorder');assert(facts.some(e=>e.trigger===a.trigger&&a.eventTheaterIds.includes(e.theaterId)),a.id);tickWithoutOwnerChanges(s);assert.equal(s.worldNews.publications[0]?.articleId,a.id);assert.deepEqual(restoreWorldNews(s.worldNews,s),s.worldNews);}
 assert.equal(reactions.length,12);
});
test('worldline reactions reject absent events, wrong source geography, wrong anatomy and dead publishers',()=>{
 for(const a of backgroundIndex.filter(a=>a.trigger!=='world')){
  const absent=newsState();absent.worldNews.nextWorldAt=220;absent.worldNews.nextArcAt=230;worldNewsTick(absent);assert(!absent.worldNews.publications.some(p=>p.articleId===a.id));
  const wrong=nativeWorldline(a,{theaterId:'sa_southern',siteId:'coast'});tickWithoutOwnerChanges(wrong);assert(!wrong.worldNews.publications.some(p=>p.articleId===a.id),a.id+': geography');
  const mismatched=nativeWorldline(a);if(mismatched.planetaryWar?.accounts)for(const account of Object.values(mismatched.planetaryWar.accounts))account.lastDirectSighting.sourceId='unmatched-source';if(mismatched.planetaryWar?.events)for(const event of mismatched.planetaryWar.events)event.kind='human-departed';if(mismatched.livingConflict)for(const observation of mismatched.livingConflict.observations)observation.capabilities=[];if(mismatched.foodVulnerability)for(const job of mismatched.foodVulnerability.jobs)job.status='working';if(mismatched.hiddenBodies)for(const body of mismatched.hiddenBodies.bodies)body.events=[];if(mismatched.swarmRaids)for(const raid of mismatched.swarmRaids.records)raid.custodyObservations=[];mismatched.worldNews.evidence=[];tickWithoutOwnerChanges(mismatched);assert(!mismatched.worldNews.publications.some(p=>p.articleId===a.id),a.id+': unmatched native event');
  const dead=nativeWorldline(a);for(const t of Object.values(dead.planetaryTheaters.theaters))t.population=0;for(const site of dead.sites)site.population=0;tickWithoutOwnerChanges(dead);assert(!dead.worldNews.publications.some(p=>p.articleId===a.id),a.id+': publisher');
  if(a.capability){const wrong=nativeWorldline(a,{capability:'wrong-anatomy'});tickWithoutOwnerChanges(wrong);assert(!wrong.worldNews.publications.some(p=>p.articleId===a.id),a.id+': anatomy');}
  if(a.publisherTheaterIds?.length){const wrong=nativeWorldline(a,{publisher:'eu_atlantic'});tickWithoutOwnerChanges(wrong);assert(!wrong.worldNews.publications.some(p=>p.articleId===a.id),a.id+': publisher region');}
 }
 const thermal=backgroundIndex.find(a=>a.trigger==='marine'&&a.publisherTheaterIds?.includes('as_west'));assert(thermal);const inland=nativeWorldline(thermal,{theaterId:'as_west'});assert(!worldNewsEvidence(inland).some(e=>e.trigger==='marine'));tickWithoutOwnerChanges(inland);assert(!inland.worldNews.publications.some(p=>p.articleId===thermal.id));
});
test('worldline archives enforce exact event, publisher and named-site metadata',()=>{
 for(const a of backgroundIndex.filter(a=>a.trigger!=='world')){const s=nativeWorldline(a);worldNewsTick(s);assert.equal(s.worldNews.publications[0].articleId,a.id);const mutations=[e=>e.theaterId='sa_southern'];if(a.eventKinds?.length)mutations.push(e=>e.eventKind='unrelated-native-outcome');if(a.capability)mutations.push(e=>e.capability='unrelated-anatomy');if(a.requiresEventSite)mutations.push(e=>delete e.eventSiteId);if(a.publisherTheaterIds?.length)mutations.push(e=>{e.witness='eu_atlantic';e.reporterTheaterId='eu_atlantic';});for(const mutate of mutations){const bad=structuredClone(s.worldNews);mutate(bad.publications[0].evidence);assert.throws(()=>restoreWorldNews(bad,s),a.id);}
  if(a.eventSiteIds?.length){const other=Object.keys(PLANETARY_NAMED_SITE_THEATERS).find(id=>a.eventTheaterIds.includes(PLANETARY_NAMED_SITE_THEATERS[id])&&!a.eventSiteIds.includes(id));if(other){const wrong=nativeWorldline(a,{siteId:other});worldNewsTick(wrong);assert(!wrong.worldNews.publications.some(p=>p.articleId===a.id),'Same region is not the named event site');const bad=structuredClone(s.worldNews);bad.publications[0].evidence.eventSiteId=other;assert.throws(()=>restoreWorldNews(bad,s),'Exact named-site archive gate');}}
 }
});
test('all geopolitical reactions publish through native adapters without borrowing unrelated source geography',()=>{
 const reactions=geopoliticalIndex.filter(a=>a.trigger!=='world');assert.equal(reactions.length,12);
 for(const a of reactions){const s=nativeWorldline(a);assert(worldNewsEvidence(s).some(e=>e.trigger===a.trigger),a.id);tickWithoutOwnerChanges(s);assert.equal(s.worldNews.publications[0]?.articleId,a.id,a.id);assert.deepEqual(restoreWorldNews(s.worldNews,s),s.worldNews);
  const missing=nativeWorldline(a);delete missing.planetaryWar;delete missing.livingConflict;delete missing.swarmRaids;missing.worldNews.evidence=[];worldNewsTick(missing);assert(!missing.worldNews.publications.some(p=>p.articleId===a.id));
  const wrong=nativeWorldline(a,{theaterId:'sa_southern',siteId:'coast'});worldNewsTick(wrong);assert(!wrong.worldNews.publications.some(p=>p.articleId===a.id),a.id+': wrong event region');
  const dead=nativeWorldline(a);for(const site of dead.sites)site.population=0;for(const region of Object.values(dead.planetaryTheaters.theaters))region.population=0;worldNewsTick(dead);assert(!dead.worldNews.publications.some(p=>p.articleId===a.id),a.id+': dead reporter');
  const mutations=[e=>e.theaterId='sa_southern'];if(a.publisherTheaterIds?.length)mutations.push(e=>{e.witness='sa_southern';e.reporterTheaterId='sa_southern';});if(a.eventKinds?.length)mutations.push(e=>e.eventKind='unrelated-outcome');if(a.capability)mutations.push(e=>e.capability='wrong-anatomy');for(const mutate of mutations){const bad=structuredClone(s.worldNews);mutate(bad.publications[0].evidence);assert.throws(()=>restoreWorldNews(bad,s),a.id);}
  if(a.publisherTheaterIds?.length&&a.trigger!=='displacement'){const wrong=nativeWorldline(a,{publisher:'sa_southern'});worldNewsTick(wrong);assert(!wrong.worldNews.publications.some(p=>p.articleId===a.id),a.id+': wrong publisher region');}
  if(a.capability){const wrong=nativeWorldline(a,{capability:'wrong-anatomy'});worldNewsTick(wrong);assert(!wrong.worldNews.publications.some(p=>p.articleId===a.id));}
 }
});
test('geopolitical consumption requires its own processing proof and is not a captivity resolution',()=>{
 const capture=geopoliticalIndex.find(a=>a.trigger==='captivity'),loss=geopoliticalIndex.find(a=>a.trigger==='consumption');assert(capture&&loss);const s=nativeWorldline(capture);worldNewsTick(s);assert.equal(s.worldNews.publications[0]?.articleId,capture.id);s.worldNews.cursors.consumption=[...backgroundIndex,...geopoliticalIndex,...reportIndex].filter(a=>a.trigger==='consumption').findIndex(a=>a.id===loss.id);s.elapsed+=60;worldNewsTick(s);assert(!s.worldNews.publications.some(p=>p.articleId===loss.id),'Capture alone never produces a loss account');
 const t=nativeWorldline(loss);worldNewsTick(t);const p=t.worldNews.publications[0];assert.equal(p.articleId,loss.id);assert.equal(p.arc,undefined);assert.equal(p.evidence.eventKind,'people-processed');assert.equal(p.evidence.proof.receiptId,'native-processing-receipt');assert(!p.evidence.id.includes('native-operation'));const bad=structuredClone(t.worldNews);delete bad.publications[0].evidence.proof;assert.throws(()=>restoreWorldNews(bad,t));
});
test('G078031 needs a witnessed United States territorial win with actual secured area',()=>{
 const a=geopoliticalIndex.find(a=>a.id==='G078031');assert(a);assert.equal(a.trigger,'territorial_loss');assert(a.eventTheaterIds.includes('na_us'));assert(a.eventKinds.includes('swarm-won'));
 const positive=nativeWorldline(a);worldNewsTick(positive);assert.equal(positive.worldNews.publications[0]?.articleId,a.id);assert.equal(positive.worldNews.publications[0].evidence.theaterId,'na_us');assert.deepEqual(restoreWorldNews(positive.worldNews,positive),positive.worldNews);
 for(const override of [{securedAreaKm2:0},{securedAreaKm2:-1},{eventKind:'swarm-withdrawn'},{eventKind:'swarm-defeated'}]){const s=nativeWorldline(a,override);assert(!worldNewsEvidence(s).some(e=>e.trigger==='territorial_loss'));worldNewsTick(s);assert(!s.worldNews.publications.some(p=>p.articleId===a.id));}
});

// v0.78 revises prose without rewriting dated v0.77 publications or minting
// another publication from their original observation.
test('all twelve revised geopolitical articles preserve exact old archives and suppress editorial reprints',()=>{
 for(const a of geopoliticalIndex.filter(a=>a.priorArticleId)){
  const old=priorGeopolitics.find(p=>p.id===a.priorArticleId);
  let s;
  if(a.trigger==='world'){
   s=newsState();s.worldNews.nextArcAt=160;s.worldNews.nextReactionAt=130;
   s.worldNews.cursors.world=[...backgroundIndex,...geopoliticalIndex].filter(p=>p.trigger==='world').findIndex(p=>p.id===a.id);
  }else s=nativeWorldline(a);
  worldNewsTick(s);assert.equal(s.worldNews.publications[0]?.articleId,a.id);
  const p=s.worldNews.publications[0];
  Object.assign(p,{articleId:old.id,headline:old.headline,body:old.body,place:old.place,category:old.category});
  const archived=structuredClone(p);
  assert.deepEqual(restoreWorldNews(s.worldNews,s),s.worldNews,old.id);
  assert.equal(newsPublicationCurrent(s,p),false,'Retired edition is archived, not a current dispatch');
  for(const key of ['headline','body','place','category']){const bad=structuredClone(s.worldNews);bad.publications[0][key]+=' changed';assert.throws(()=>restoreWorldNews(bad,s),old.id+': '+key);}
  for(let i=0;i<35;i++){s.elapsed+=120;worldNewsTick(s);}
  assert.deepEqual(s.worldNews.publications[0],archived);
  assert(!s.worldNews.publications.some(p=>p.articleId===a.id),'Revision cannot repeat an existing subject');
  assert.deepEqual(restoreWorldNews(s.worldNews,s),s.worldNews);
 }
});
