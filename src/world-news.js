import {FOOD_NEWS_ARTICLES,FOOD_NEWS_INDEX,foodNewsEvidence,validFoodNewsProof} from './food-vulnerability-news.js';
import {WORLD_NEWS_ARC_ARTICLES} from './world-news-arcs-content.js';
import {createNewsArcState,selectNewsArc,recordNewsArc,newsArcArticle,newsArcCurrent,validateNewsArcs} from './world-news-arcs.js';
import {WORLD_NEWS_ARTICLES} from './world-news-catalog.js';
import {WORLD_NEWS_INDEX} from './world-news-index.js';
import {HORROR_NEWS_ARTICLES} from './world-news-horror-catalog.js';
import {HORROR_NEWS_INDEX} from './world-news-horror-index.js';
import {HORROR_NEWS_ARC_ARTICLES} from './horror-news-arcs-content.js';
import {HORROR_V076_NEWS_ARTICLES} from './world-news-horror-v076-catalog.js';
import {HORROR_V076_NEWS_INDEX} from './world-news-horror-v076-index.js';
import {HORROR_V076_NEWS_ARC_ARTICLES} from './horror-news-arcs-v076-content.js';
import {HORROR_V077_NEWS_ARTICLES} from './world-news-horror-v077-catalog.js';
import {HORROR_V077_NEWS_INDEX} from './world-news-horror-v077-index.js';
import {WORLD_BACKGROUND_V077_ARTICLES,WORLD_BACKGROUND_V077_INDEX} from './world-background-v077-content.js';
import {HORROR_V077_NEWS_ARC_ARTICLES} from './horror-news-arcs-v077-content.js';
import {WORLD_GEOPOLITICS_V077_ARTICLES} from './world-geopolitics-v077-content.js';
import {WORLD_GEOPOLITICS_V078_ARTICLES,WORLD_GEOPOLITICS_V078_INDEX,GEOPOLITICS_V078_RETIRED_INDEX} from './world-geopolitics-v078-content.js';
import {earthDomainInitialPopulation} from './earth-setting.js';
import {PLANETARY_THEATERS,PLANETARY_NAMED_SITE_THEATERS} from './planetary-theater-content.js';
const rows=v=>Array.isArray(v)?v:[],n=v=>Number.isFinite(v)?Math.max(0,v):0;
// Archived generations stay exact and addressable. Only this curated edition
// can publish new reports; migration never rewrites a player's dated journal.
const legacyNewsIndex=[...WORLD_NEWS_INDEX,...FOOD_NEWS_INDEX,...HORROR_NEWS_INDEX,...HORROR_V076_NEWS_INDEX,...GEOPOLITICS_V078_RETIRED_INDEX];
const activeNewsIndex=[...WORLD_BACKGROUND_V077_INDEX,...WORLD_GEOPOLITICS_V078_INDEX,...HORROR_V077_NEWS_INDEX];
const allNewsIndex=[...legacyNewsIndex,...activeNewsIndex],allNewsArticles=[...WORLD_NEWS_ARTICLES,...FOOD_NEWS_ARTICLES,...HORROR_NEWS_ARTICLES,...HORROR_V076_NEWS_ARTICLES,...WORLD_BACKGROUND_V077_ARTICLES,...WORLD_GEOPOLITICS_V077_ARTICLES,...WORLD_GEOPOLITICS_V078_ARTICLES,...HORROR_V077_NEWS_ARTICLES];
const arcArticleCount=WORLD_NEWS_ARC_ARTICLES.length+HORROR_NEWS_ARC_ARTICLES.length+HORROR_V076_NEWS_ARC_ARTICLES.length+HORROR_V077_NEWS_ARC_ARTICLES.length;
const byId=new Map(allNewsIndex.map(a=>[a.id,a]));
const articles=new Map(allNewsArticles.map(a=>[a.id,a]));
const pools=new Map();for(const a of activeNewsIndex){if(!pools.has(a.trigger))pools.set(a.trigger,[]);pools.get(a.trigger).push(a);}
const historyPools=new Map();for(const a of allNewsIndex){if(!historyPools.has(a.trigger))historyPools.set(a.trigger,[]);historyPools.get(a.trigger).push(a);}
const activeIds=new Set(activeNewsIndex.map(a=>a.id));
const receiptLimitedIds=new Set([...GEOPOLITICS_V078_RETIRED_INDEX,...activeNewsIndex].map(a=>a.id));
const expandedIds=new Set([...HORROR_V076_NEWS_INDEX,...GEOPOLITICS_V078_RETIRED_INDEX,...activeNewsIndex].map(a=>a.id));
const definitions=new Map(PLANETARY_THEATERS.map(t=>[t.id,t]));
export function createWorldNews(s){return {version:1,startedAt:n(s.elapsed),nextAt:n(s.elapsed)+10,nextWorldAt:n(s.elapsed)+10,nextReactionAt:n(s.elapsed)+10,serial:0,topicCursor:0,cursors:{},evidence:[],publications:[],...createNewsArcState(s)};}
/** News is a reader-facing account, not intelligence delivered to the organism.
 * Native outcomes remain owned by their existing systems. No news changes them. */
export function newsRegionViable(s,id,{ordinary=false}={}){
 const d=definitions.get(id);if(!d)return false;
 const t=s.planetaryTheaters?.theaters?.[id];
 if(t){if(n(t.population)<=0)return false;if(ordinary&&(n(t.controlledAreaKm2)>0||n(t.population)<n(t.initialPopulation)*.8))return false;return true;}
 const domain=s.hungerDomains?.domains?.[d.domainId];
 if(domain&&n(domain.population)<=0)return false;
 if(ordinary&&domain&&(n(domain.consumedArea)>0||n(domain.convertedArea)>0||n(domain.population)<earthDomainInitialPopulation(s,d.domainId)*.95))return false;
 return !s.ending;
}
const where=id=>PLANETARY_NAMED_SITE_THEATERS[id];
function validProcessingProof(e){
 if(e.eventSiteId!==undefined&&where(e.eventSiteId)!==e.theaterId)return false;
 if(e.eventKind==='food-vulnerability')return validFoodNewsProof(e);
 if(e.eventKind!=='people-processed')return e.proof===undefined;
 const p=e.proof;if(!p||Object.keys(p).sort().join()!=='formationId,observationAt,observationId,people,receiptId,sourceDomainId,sourceSiteId'||!['consumption','catastrophe'].includes(e.trigger)||!Number.isSafeInteger(p.people)||p.people<=0||e.trigger==='catastrophe'&&p.people<100000||typeof p.receiptId!=='string'||!p.receiptId||p.receiptId.length>240||e.id!=='people-processed:'+p.receiptId)return false;
 if(p.sourceSiteId!==null&&where(p.sourceSiteId)!==e.theaterId||p.sourceDomainId!==null&&definitions.get(e.theaterId)?.domainId!==p.sourceDomainId||p.sourceSiteId&&p.sourceDomainId)return false;
 return p.sourceSiteId?p.formationId===null&&p.observationId===null&&p.observationAt===e.at:typeof p.formationId==='string'&&p.formationId.length>0&&p.formationId.length<120&&typeof p.observationId==='string'&&p.observationId.length>0&&p.observationId.length<120&&Number.isFinite(p.observationAt)&&p.observationAt>=0&&p.observationAt<=e.at&&e.at-p.observationAt<=120;
}

export function worldNewsEvidence(s){
 const evidence=[],now=n(s.elapsed);
 const add=(trigger,id,at,theaterId,witness,capability=null,eventKind=null,proof=null,eventSiteId=null)=>{if(!Number.isFinite(at)||at>now||now-at>1800||!definitions.has(theaterId)||!witness)return;const local=rows(s.sites).find(t=>t.id===witness);if(local&&(local.ruined||n(local.population)<=0))return;evidence.push({trigger,id,at,theaterId,witness,reporterTheaterId:definitions.has(witness)?witness:(where(witness)||theaterId),capability,eventKind,...(proof?{proof}:{} ),...(eventSiteId?{eventSiteId}:{} )});};
 for(const e of foodNewsEvidence(s,where))add(e.trigger,e.id,e.at,e.theaterId,e.witness,null,'food-vulnerability',e.proof);
 const contact=s.firstContact;if(contact?.choice==='display'&&s.actors?.directorate?.knownSites?.includes(contact.siteId))add('discovery','first-contact:'+contact.resolvedAt,contact.resolvedAt,where(contact.siteId),'city',null,null,null,contact.siteId);
 for(const e of rows(s.humanAgendas?.evidence)){
  const at=e.series?.lastObservedAt??e.observedAt,id=e.id,tid=where(e.siteId);
  const topic={devouring:'consumption',death:'catastrophe',ecological:'feeding'}[e.kind];
  if(topic){if(topic!=='catastrophe'||n(e.people)>=100000)add(topic,id,at,tid,e.series?.lastWitnessId||e.witnessId,null,null,null,e.siteId);add('discovery',id,at,tid,e.series?.lastWitnessId||e.witnessId,null,null,null,e.siteId);}
 }
 for(const e of rows(s.livingConflict?.observations))for(const capability of rows(e.capabilities)){
  add(capability==='cortex'?'neural':'visible_growth',e.id,e.lastSeenAt??e.observedAt,where(e.siteId),e.witnessId,typeof capability==='string'?capability:capability.id,null,null,e.siteId);
 }
 for(const c of rows(s.communityHunting?.cases))if(c.reported&&n(c.missing)>0)add('anomaly',c.id,c.choiceAt??c.createdAt,where(c.communityId),c.communityId,null,null,null,c.communityId);
 for(const b of rows(s.hiddenBodies?.bodies))for(const e of rows(b.events))if(e.kind==='isolation')add('hidden_exposed',b.id,e.at,where(b.locationSiteId),b.locationSiteId,null,null,null,b.locationSiteId);
 for(const [witness,a] of Object.entries(s.planetaryWar?.accounts||{})){
  const x=a.lastDirectSighting;if(!x||!newsRegionViable(s,witness))continue;
  const o=rows(s.planetaryWar?.observations).find(o=>o.id===x.observationId&&o.observedAt===x.observedAt&&o.latestSourceId===x.sourceId&&o.theaterId===x.theaterId);if(!o)continue;
  const id=x.observationId+':'+x.observedAt;
  add('discovery',id,x.observedAt,x.theaterId,witness);
  add('visible_growth',id,x.observedAt,x.theaterId,witness);
  if(o.kind==='neural')add('neural',id,x.observedAt,x.theaterId,witness,'cortex');
  if(o.kind==='harvest')add('feeding',id,x.observedAt,x.theaterId,witness);
  if(definitions.get(x.theaterId)?.domainId==='ocean')add('marine',id,x.observedAt,x.theaterId,witness);

 }
 for(const r of rows(s.planetaryWar?.reports).slice(-16))if(r.status==='delivered'&&r.deliveredAt<=now)for(const recipient of rows(r.recipientIds))if(newsRegionViable(s,recipient))add('discovery',r.id,r.observedAt,r.observedTheaterId,recipient);
 for(const r of rows(s.planetaryResponseNetwork?.reports))if(r.receivedAt<=now){
  const office=rows(s.sites).find(t=>t.owner===r.actorId&&n(t.population)>0&&n(t.industry)>0&&!t.ruined&&t.administration!=='rule'&&!rows(s.forces?.occupations).some(o=>o.siteId===t.id));
  const topic={devouring:'consumption',death:'catastrophe',ecological:'feeding'}[r.kind];
  if(office&&topic&&(topic!=='catastrophe'||n(r.people)>=100000))add(topic,r.evidenceId||r.id,r.observedAt,where(r.siteId),office.id,null,null,null,r.siteId);
 }
 for(const r of rows(s.hungerResponse?.reports))if(r.status==='verified'&&r.paid>0&&r.evidence){
  const id=`verified:${r.actorId}:${r.siteId}`,tid=where(r.siteId),e=r.evidence;
  if(n(e.consumed)>0||n(e.consumedPeople)>0)add('consumption',id,r.observedAt,tid,r.sourceId,null,null,null,r.siteId);
  if(rows(e.fronts).some(f=>n(f.residentsLost)>=100000))add('catastrophe',id,r.observedAt,tid,r.sourceId,null,null,null,r.siteId);
 }
 for(const r of rows(s.swarmRaids?.records))for(const e of rows(r.custodyObservations))add('captivity',e.id,e.at,where(e.siteId),e.witnessId);
 for(const c of rows(s.hungerResponse?.convoys))if(c.status==='completed'&&n(c.moved)>0)add('displacement',c.id,c.endedAt,where(c.targetId),c.targetId);
 for(const e of rows(s.planetaryWar?.events))if(e.kind==='human-arrived'&&e.operationKind==='evacuate'&&n(e.civilians)>0)add('displacement',e.formationId+':'+e.at,e.at,e.toTheaterId,e.toTheaterId);
 for(const e of rows(s.worldNews?.evidence))add(e.trigger,e.id,e.at,e.theaterId,e.witness,e.capability,e.eventKind,e.proof,e.eventSiteId);
 for(const e of rows(s.planetaryWar?.events))if(['human-evacuate','human-retreat','human-reinforce'].includes(e.kind)){
  const tid=e.fromTheaterId||e.theaterId;
  if(newsRegionViable(s,tid))add(e.kind==='human-evacuate'?'evacuation':e.kind==='human-retreat'?'retreat':'defense',e.formationId+':'+e.at,e.at,tid,tid,null,e.kind);
 }
 for(const w of rows(s.planetaryNuclear?.strikes))if(w.status==='detonated'&&newsRegionViable(s,w.commandTheaterId))add('nuclear',w.id,w.endedAt,w.targetTheaterId,w.commandTheaterId,null,'nuclear-detonation');
 return evidence;
}
function currentEvidence(s,e){
 if(!e)return false;
 const office=rows(s.sites).find(t=>t.id===e.witness);if(office&&(office.ruined||n(office.population)<=0||office.owned||office.administration==='rule'))return false;
 if(e.trigger==='anomaly')return rows(s.communityHunting?.cases).some(c=>c.id===e.id&&c.reported&&n(c.missing)>0);
 if(e.trigger==='hidden_exposed')return rows(s.hiddenBodies?.bodies).some(b=>b.id===e.id&&b.status==='isolated');
 if(e.trigger==='evacuation')return rows(s.planetaryWar?.formations).some(f=>e.id.startsWith(f.id+':')&&f.status==='moving'&&f.kind==='evacuate'&&f.startedAt===e.at&&f.theaterId===e.theaterId);
 if(e.trigger==='captivity'){const raid=rows(s.swarmRaids?.records).find(r=>rows(r.custodyObservations).some(o=>o.id===e.id));if(raid)return n(raid.remaining)>0&&raid.status!=='rescued'&&raid.status!=='rescuing';}
 if(e.trigger==='captivity'&&e.eventKind==='swarm-captured'){
  const o=rows(s.planetaryWar?.assaults).find(o=>e.id.startsWith('swarm-captured:'+o.id+':'));if(!o||o.status!=='custody')return false;
  const pool=o.sourceDomainId?s.planetaryTheaters?.nativeRemainders?.[o.sourceDomainId]:o.strongholdSiteId?s.planetaryTheaters?.namedSites?.[o.strongholdSiteId]:s.planetaryTheaters?.theaters?.[o.targetTheaterId];return n(pool?.captured)>0;
 }
 return true;
}
function reporterAlive(s,e){
 if(where(e.witness)){const office=rows(s.sites).find(x=>x.id===e.witness);return !!office&&!office.ruined&&n(office.population)>0&&!office.owned&&office.administration!=='rule';}
 return newsRegionViable(s,e.reporterTheaterId||e.theaterId);
}
function inhabitedEventPlace(s,a,e){
 if(e.eventSiteId){const site=rows(s.sites).find(x=>x.id===e.eventSiteId);if(!site||site.ruined||n(site.population)<=0||a.siteIds?.length&&!a.siteIds.includes(e.eventSiteId))return false;}
 else{if(!newsRegionViable(s,e.theaterId))return false;const t=s.planetaryTheaters?.theaters?.[e.theaterId];if(t&&n(t.initialAreaKm2)-n(t.consumedAreaKm2)-n(t.convertedAreaKm2)<=0)return false;}
 // Named places have their own census, separate from their continental remainder.
 return !(a.siteIds||[]).some(id=>{const site=rows(s.sites).find(x=>x.id===id);return !site||site.ruined||n(site.population)<=0;});
}
function eligible(s,a,e){
 if(a.trigger==='world'&&(a.siteIds||[]).some(id=>{const t=rows(s.sites).find(t=>t.id===id);return !t||t.ruined||n(t.population)<=0||t.owned||t.administration==='rule';}))return false;
 if(a.trigger==='world')return a.theaterIds.length>0&&a.theaterIds.every(id=>newsRegionViable(s,id,{ordinary:true}));
 return !!e&&currentEvidence(s,e)&&(!a.requiresEventSite||!!e.eventSiteId&&where(e.eventSiteId)===e.theaterId)&&(!a.requiresInhabitedTarget||inhabitedEventPlace(s,a,e))&&(!a.theaterIds.length||a.theaterIds.includes(e.theaterId)||!a.requiresInhabitedTarget&&a.theaterIds.includes(e.reporterTheaterId))&&(!a.eventSiteIds?.length||a.eventSiteIds.includes(e.eventSiteId))&&(!a.eventTheaterIds?.length||a.eventTheaterIds.includes(e.theaterId))&&(!a.publisherTheaterIds?.length||a.publisherTheaterIds.includes(e.reporterTheaterId))&&(!a.capability||a.capability===e.capability)&&(!a.eventKinds?.length||a.eventKinds.includes(e.eventKind))&&reporterAlive(s,e);
}
export function worldNewsTick(s){
 const m=s.worldNews||(s.worldNews=createWorldNews(s));if(s.ending||n(s.elapsed)<m.nextAt||m.publications.length>=allNewsIndex.length+arcArticleCount)return;
 const now=n(s.elapsed),worldDue=now>=m.nextWorldAt,reactionDue=now>=m.nextReactionAt,arcDue=now>=m.nextArcAt;
 if(reactionDue)m.nextReactionAt=now+30;
 if(worldDue)m.nextWorldAt=now+120;
 if(arcDue)m.nextArcAt=now+60;
 m.nextAt=Math.min(m.nextWorldAt,m.nextReactionAt,m.nextArcAt);
 const seen=new Set(m.publications.map(p=>p.articleId));
 // An editorial replacement is not a new event or a second baseline. Keep the
 // original dated article when this life already published its earlier edition.
 for(const a of activeNewsIndex)if(a.priorArticleId&&seen.has(a.priorArticleId))seen.add(a.id);
 const facts=reactionDue||arcDue?worldNewsEvidence(s):[];
 const uses=new Map(),standaloneUses=new Set();
 for(const p of m.publications)if(p.evidence){uses.set(p.evidence.id,(uses.get(p.evidence.id)||0)+1);if(!p.arc)standaloneUses.add(p.evidence.id);}
 const publish=(text,e,extra={})=>{const p={id:++m.serial,articleId:text.id,publishedAt:now,headline:text.headline,body:text.body,place:text.place,category:text.category,sourceLabel:e?(rows(s.sites).find(t=>t.id===e.witness)?.name||definitions.get(e.reporterTheaterId)?.name||'Local dispatch'):'World desk',evidence:e?{...e}:null,read:false,...extra};m.publications.push(p);return p;};
 // A real continuation takes precedence over another treatment of the receipt.
 // Arc openings no longer wait for unrelated civic news or consume no budget.
 if(arcDue){const chosen=selectNewsArc(s,m,{facts:facts.filter(e=>currentEvidence(s,e)),uses,regionViable:newsRegionViable,reporterAlive});if(chosen){const p=publish(chosen.text,chosen.evidence,{arc:chosen.arc});recordNewsArc(m,p,chosen.nextCursor);return;}}
 const available=reactionDue?[...new Set(facts.map(e=>e.trigger))]:[],offset=m.topicCursor%Math.max(1,available.length),topics=[...available.slice(offset),...available.slice(0,offset)];
 if(worldDue){if(m.serial%2===0)topics.push('world');else topics.unshift('world');}
 const lastWorld=m.publications.findLast(p=>byId.get(p.articleId)?.worldSystemId),lastSystem=lastWorld&&byId.get(lastWorld.articleId).worldSystemId;
 for(const topic of topics){const pool=pools.get(topic)||[],start=(m.cursors[topic]||0)%Math.max(1,pool.length);
  const ordered=Array.from({length:pool.length},(_,k)=>({a:pool[(start+k)%pool.length],next:(start+k+1)%pool.length}));
  // Connected world subjects recur, but do not flood consecutive background slots.
  if(topic==='world'&&lastSystem)ordered.sort((x,y)=>Number(x.a.worldSystemId===lastSystem)-Number(y.a.worldSystemId===lastSystem));
  for(const {a,next} of ordered){if(seen.has(a.id))continue;const e=topic==='world'?null:facts.slice().reverse().find(e=>e.trigger===topic&&(uses.get(e.id)||0)<2&&!standaloneUses.has(e.id)&&eligible(s,a,e));if(!eligible(s,a,e))continue;
   const text=articles.get(a.id);if(!text)continue;if(topic!=='world')m.topicCursor++;m.cursors[topic]=next;publish(text,e);return;
  }
 }
}
export function newsPublicationCurrent(s,p){if(p.arc)return n(s.elapsed)-p.publishedAt<=300&&newsArcCurrent(s,p,{regionViable:newsRegionViable,reporterAlive});const a=byId.get(p.articleId);if(!a||!activeIds.has(a.id)||n(s.elapsed)-p.publishedAt>300)return false;return eligible(s,a,p.evidence);}
// A worldline links only reports actually published in this life. It is setting
// continuity, never a synthetic causal receipt or a simulated political modifier.
export function newsWorldSystem(articleId){const a=byId.get(articleId);return a?.worldSystemId?{id:a.worldSystemId,title:a.worldSystemTitle||a.category||'Connected world reports'}:null;}
export function worldNewsView(s){const ps=rows(s.worldNews?.publications);return {count:ps.length,unread:ps.filter(p=>!p.read).length,current:ps.filter(p=>newsPublicationCurrent(s,p)).slice(-12).map(p=>p.id)};}
export function worldNewsAction(s,id){const p=rows(s.worldNews?.publications).find(p=>p.id===id);if(!p)return {ok:false,message:'This article is not in this life’s journal.'};p.read=true;return {ok:true,message:'Article marked read.'};}
export function restoreWorldNews(raw,s){
 if(raw===undefined)return createWorldNews(s);
 raw=structuredClone(raw);if(raw.arcStates===undefined&&raw.arcCursor===undefined&&raw.nextArcAt===undefined)Object.assign(raw,createNewsArcState(s));
 const bad=()=>{throw Error('Invalid world news history.');};
 if(!raw||raw.version!==1||!Number.isFinite(raw.startedAt)||raw.startedAt<0||raw.startedAt>s.elapsed||!Number.isFinite(raw.nextAt)||raw.nextAt<raw.startedAt||raw.nextAt>s.elapsed+120||!Number.isFinite(raw.nextWorldAt)||raw.nextWorldAt<raw.startedAt||raw.nextWorldAt>s.elapsed+120||!Number.isFinite(raw.nextReactionAt)||raw.nextReactionAt<raw.startedAt||raw.nextReactionAt>s.elapsed+30||!Number.isInteger(raw.topicCursor)||raw.topicCursor<0||raw.topicCursor>allNewsIndex.length+arcArticleCount||!Number.isInteger(raw.serial)||!Array.isArray(raw.publications)||raw.publications.length>allNewsIndex.length+arcArticleCount||raw.serial!==raw.publications.length||!raw.cursors||typeof raw.cursors!=='object'||!Array.isArray(raw.evidence)||raw.evidence.length>128)bad();
 for(const e of raw.evidence)if(!e||!historyPools.has(e.trigger)||typeof e.id!=='string'||!Number.isFinite(e.at)||e.at<0||e.at>s.elapsed||!definitions.has(e.theaterId)||(!definitions.has(e.witness)&&!where(e.witness))||!validProcessingProof(e))bad();
 const seen=new Set();let previous=raw.startedAt;
 for(const [i,p] of raw.publications.entries()){if(!['headline','body','place','category','sourceLabel'].every(k=>typeof p[k]==='string'&&p[k].length>0&&p[k].length<5000)||p.id!==i+1||!byId.has(p.articleId)&&!newsArcArticle(p.articleId)||seen.has(p.articleId)||typeof p.read!=='boolean'||!Number.isFinite(p.publishedAt)||p.publishedAt<previous||p.publishedAt>s.elapsed)bad();seen.add(p.articleId);previous=p.publishedAt;if(newsArcArticle(p.articleId))continue;const a=byId.get(p.articleId);if(receiptLimitedIds.has(a.id)&&p.evidence){const previousUses=raw.publications.slice(0,i).filter(q=>q.evidence?.id===p.evidence.id);if(previousUses.length>=2||previousUses.some(q=>!q.arc))bad();}if(expandedIds.has(a.id)){const text=articles.get(a.id);if(['headline','body','place','category'].some(key=>p[key]!==text[key]))bad();}if(a.trigger==='world'){if(p.evidence!==null)bad();}else{const e=p.evidence;if(!e||e.trigger!==a.trigger||typeof e.id!=='string'||!e.id||!Number.isFinite(e.at)||e.at>p.publishedAt||p.publishedAt-e.at>1800||e.at<0||!definitions.has(e.theaterId)||typeof e.witness!=='string'||!e.witness||!definitions.has(e.reporterTheaterId)||!validProcessingProof(e)||(!definitions.has(e.witness)&&!where(e.witness))||(definitions.has(e.witness)?e.witness:where(e.witness))!==e.reporterTheaterId||a.eventSiteIds?.length&&!a.eventSiteIds.includes(e.eventSiteId)||a.eventTheaterIds?.length&&!a.eventTheaterIds.includes(e.theaterId)||a.publisherTheaterIds?.length&&!a.publisherTheaterIds.includes(e.reporterTheaterId)||a.theaterIds.length&&!a.theaterIds.includes(e.theaterId)&&(a.requiresInhabitedTarget||!a.theaterIds.includes(e.reporterTheaterId))||a.requiresEventSite&&(!e.eventSiteId||where(e.eventSiteId)!==e.theaterId)||a.capability&&a.capability!==e.capability||a.eventKinds?.length&&!a.eventKinds.includes(e.eventKind))bad();}}
 if(raw.nextAt<previous)bad();
 for(const [key,value] of Object.entries(raw.cursors))if(!historyPools.has(key)||!Number.isInteger(value)||value<0||value>=historyPools.get(key).length)bad();
 validateNewsArcs(raw,s,{validEvidence:(e,at)=>!!e&&historyPools.has(e.trigger)&&typeof e.id==='string'&&e.id.length>0&&Number.isFinite(e.at)&&e.at>=0&&e.at<=at&&definitions.has(e.theaterId)&&typeof e.witness==='string'&&(definitions.has(e.witness)||!!where(e.witness))&&definitions.has(e.reporterTheaterId)&&(definitions.has(e.witness)?e.witness:where(e.witness))===e.reporterTheaterId&&validProcessingProof(e)});
 return structuredClone(raw);
}

/** Called at the actual event boundary. Freezes a surviving local human witness,
 * rather than borrowing a later sighting or granting the swarm intelligence. */
export function recordWorldNewsWarEvent(s,kind,e){
 const trigger={'swarm-captured':'captivity','captives-escaped':'escape','swarm-won':'territorial_loss','swarm-withdrawn':'retreat','swarm-defeated':'defense','feeding-interdicted':'supply_disruption','artery-interdicted':'supply_disruption'}[kind];
 if(!trigger||kind==='swarm-won'&&!(e.securedAreaKm2>0))return;
 const tid=e.theaterId;if(!definitions.has(tid))return;
 const human=rows(s.planetaryWar?.formations).find(f=>f.theaterId===tid&&n(f.personnel)>0&&f.status==='active');
 const observed=rows(s.planetaryWar?.observations).some(o=>o.theaterId===tid&&o.kind==='attack'&&(o.sourceId===e.operationId||o.latestSourceId===e.operationId));
 const participating=rows(s.planetaryWar?.formations).find(f=>f.id===e.formationId&&n(f.personnel)>0),humanOperation=!!participating;
 const observedReporter=Object.entries(s.planetaryWar?.accounts||{}).find(([id,a])=>{const x=a.lastDirectSighting;return x&&x.theaterId===tid&&x.sourceId===e.operationId&&rows(s.planetaryWar?.observations).some(o=>o.id===x.observationId&&o.latestSourceId===x.sourceId&&o.observedAt===x.observedAt)&&newsRegionViable(s,id);})?.[0];
 if(!humanOperation&&(!observed||(!human&&!observedReporter&&!newsRegionViable(s,tid))))return;
 const reporter=[participating?.populationTheaterId,human?.populationTheaterId,observedReporter,tid].find(id=>definitions.has(id)&&newsRegionViable(s,id));if(!reporter)return;
 const m=s.worldNews||(s.worldNews=createWorldNews(s)),id=`${kind}:${e.operationId||e.formationId}:${s.elapsed}`;
 if(m.evidence.some(x=>x.id===id))return;
 m.evidence.push({trigger,id,at:n(s.elapsed),theaterId:tid,witness:reporter,capability:null,eventKind:kind,...(where(e.siteId)===tid?{eventSiteId:e.siteId}:{})});m.evidence=m.evidence.slice(-128);
}

/** Only exposed, actually completed person processing can produce this report.
 * It neither raises human alarm nor changes the transaction's material owners. */
export function recordWorldNewsProcessing(s,e,api={},concealed=()=>true){
 if(!e||!Number.isSafeInteger(e.people)||e.people<=0||!e.receipt||e.receipt.kind!=='consume'||e.receipt.people!==e.people||e.receipt.at!==s.elapsed||!definitions.has(e.theaterId))return;
 let witness=null,formationId=null,observationId=null,observationAt=s.elapsed;
 if(e.sourceSiteId){
  const target=rows(s.sites).find(t=>t.id===e.sourceSiteId);if(!target||n(target.organs?.veil)>0)return;
  for(const actor of Object.keys(s.actors||{})){const observer=api.humanAgendaObserver?.(s,actor,e.sourceSiteId);if(observer&&n(observer.population)>0&&!observer.ruined&&!observer.owned&&observer.administration!=='rule'&&where(observer.id)){witness=observer.id;break;}}
 }else{
  const f=rows(s.planetaryWar?.formations).find(f=>f.status==='active'&&f.theaterId===e.theaterId&&['personnel','equipmentUnits','supplyUnits','fuelUnits'].every(k=>n(f[k])>0)&&newsRegionViable(s,f.populationTheaterId)&&rows(s.planetaryWar?.observations).some(o=>o.id===f.observationId&&o.theaterId===e.theaterId&&o.kind==='harvest'&&Number.isFinite(o.observedAt)&&o.observedAt<=s.elapsed&&s.elapsed-o.observedAt<=120));
  if(f){witness=f.populationTheaterId;formationId=f.id;observationId=f.observationId;observationAt=s.planetaryWar.observations.find(o=>o.id===f.observationId).observedAt;}
 }
 if(!witness||concealed()!==false)return;
 const m=s.worldNews||(s.worldNews=createWorldNews(s)),receiptId=e.receipt.id||`${e.receipt.sourceSystem}:${e.receipt.sourceId}:${e.receipt.eventId}`,id=`people-processed:${receiptId}`;
 if(m.evidence.some(x=>x.id===id))return;
 const proof={sourceSiteId:e.sourceSiteId||null,sourceDomainId:e.sourceDomainId||null,receiptId,people:e.people,formationId,observationId,observationAt};
 for(const trigger of ['consumption',...(e.people>=100000?['catastrophe']:[])])m.evidence.push({trigger,id,at:s.elapsed,theaterId:e.theaterId,witness,capability:null,eventKind:'people-processed',proof,...(e.sourceSiteId?{eventSiteId:e.sourceSiteId}:{})});
 m.evidence=m.evidence.slice(-128);
}
