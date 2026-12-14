import {PLANETARY_NAMED_SITE_THEATERS} from './planetary-theater-content.js';
import {WORLD_NEWS_ARCS as LEGACY_ARCS,WORLD_NEWS_ARC_ARTICLES as LEGACY_ARTICLES} from './world-news-arcs-content.js';
import {HORROR_NEWS_ARCS,HORROR_NEWS_ARC_ARTICLES} from './horror-news-arcs-content.js';
import {HORROR_V076_NEWS_ARCS,HORROR_V076_NEWS_ARC_ARTICLES} from './horror-news-arcs-v076-content.js';
import {HORROR_V077_NEWS_ARCS,HORROR_V077_NEWS_ARC_ARTICLES} from './horror-news-arcs-v077-content.js';
const WORLD_NEWS_ARCS=[...LEGACY_ARCS,...HORROR_NEWS_ARCS,...HORROR_V076_NEWS_ARCS,...HORROR_V077_NEWS_ARCS],WORLD_NEWS_ARC_ARTICLES=[...LEGACY_ARTICLES,...HORROR_NEWS_ARC_ARTICLES,...HORROR_V076_NEWS_ARC_ARTICLES,...HORROR_V077_NEWS_ARC_ARTICLES];
const arcs=new Map(WORLD_NEWS_ARCS.map(a=>[a.id,a])),texts=new Map(WORLD_NEWS_ARC_ARTICLES.map(a=>[a.id,a]));
const copy=x=>structuredClone(x),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export const newsArcArticle=id=>texts.get(id)||null;
export const newsArcDefinition=id=>arcs.get(id)||null;
export function createNewsArcState(s){return {arcStates:{},arcCursor:0,nextArcAt:s.elapsed+10};}
/** Compact metadata records are checked only on the news publication cadence.
 * Civic decisions are authored setting events, never material or intelligence actions. */
// New documentary chains advance only on a new dated native observation, never
// on elapsed time, another newspaper, or the same event relabeled as a new topic.
const fresh=(e,at)=>!!e&&Number.isFinite(e.at)&&e.at>=0&&e.at<=at&&at-e.at<=1800;
function operationKey(e){
 if(!e||typeof e.id!=='string'||!e.eventKind)return null;
 const prefix=e.eventKind+':',suffix=':'+e.at;
 if(!e.id.startsWith(prefix)||!e.id.endsWith(suffix))return null;
 return e.id.slice(prefix.length,-suffix.length)||null;
}
function matchesStep(e,step,prior){
 if(!step||!step.triggers.includes(e.trigger)||step.eventKinds?.length&&!step.eventKinds.includes(e.eventKind))return false;
 if(step.capability&&e.capability!==step.capability)return false;
 if(step.requiresEventSite&&(!e.eventSiteId||PLANETARY_NAMED_SITE_THEATERS[e.eventSiteId]!==e.theaterId))return false;
 if(step.link==='institution'||step.link==='food-source'){
  const p=e.proof,q=prior?.proof;
  if(!p?.institutionId||!q?.institutionId||!Array.isArray(p.receiptIds)||p.receiptIds.length!==2||!same(p.receiptIds,q.receiptIds))return false;
  if(step.link==='institution'?p.institutionId!==q.institutionId:p.institutionId===q.institutionId)return false;
 }
 if(step.link==='site'&&(!e.eventSiteId||e.eventSiteId!==prior?.eventSiteId))return false;
 if(step.link==='operation'&&(!operationKey(e)||operationKey(e)!==operationKey(prior)))return false;
 return true;
}
function causalEvidence(a,stage,branch,e,prior,at,history=[]){
 if(!fresh(e,at)||a.theaterIds?.length&&!a.theaterIds.includes(e.theaterId))return false;
 const step=stage===1?a.steps[0]:stage===2?a.steps[1]:a.resolutions[branch];
 if(!matchesStep(e,step,prior?.evidence))return false;
 if(step.newInstitution&&history.some(p=>p.arc?.id===a.id&&p.evidence?.proof?.institutionId===e.proof?.institutionId))return false;
 // v0.76 requires a genuinely distinct source receipt, not a stable observation
 // series with its timestamp moved or one receipt relabeled under another topic.
 // Older documentary histories keep their original compatibility contract.
 if(a.distinctReceipts&&history.some(p=>p.arc?.id===a.id&&p.evidence?.id===e.id))return false;
 return stage===1||!!prior&&e.theaterId===prior.arc.originTheaterId&&e.at>prior.evidence.at&&!(e.id===prior.evidence.id&&e.at===prior.evidence.at);
}
// Live terrestrial scenes need an inhabited scene origin as well as a working
// publisher. A named locality has its own census, separate from the remainder.
function inhabitedOrigin(s,a,e,regionViable){
 if(!a.requiresInhabitedOrigin)return true;
 if(a.sceneAtOpeningSite){const site=s.sites?.find(t=>t.id===e?.eventSiteId);return !!site&&!site.ruined&&site.population>0;}
 if(!e||!regionViable(s,e.theaterId))return false;
 const t=s.planetaryTheaters?.theaters?.[e.theaterId];
 return !t||t.population>0&&(!Number.isFinite(t.initialAreaKm2)||t.initialAreaKm2-(t.consumedAreaKm2||0)-(t.convertedAreaKm2||0)>0);
}
function selectCausal(s,m,a,r,facts,reporterAlive,index,regionViable,uses){
 const stage=(r?.stage||0)+1,prior=r?m.publications[r.latestId-1]:null;
 if(stage>3||r&&(!prior||prior.arc?.id!==a.id))return null;
 // Live recurring subjects cannot continue through a replacement newsroom after
 // their original reporting office is lost. Archival threads have no such gate.
 if(r&&a.requiresOpeningReporter){const opening=m.publications[r.openingId-1];if(!opening?.evidence||!reporterAlive(s,opening.evidence)||!(stage===3&&a.allowDestroyedOriginResolution)&&!inhabitedOrigin(s,a,opening.evidence,regionViable))return null;}
 for(const branch of stage===3?['disrupted','continued']:[null]){
  const evidence=facts.slice().reverse().find(e=>(uses.get(e.id)||0)<2&&(r||openingAvailable(m,a,e))&&causalEvidence(a,stage,branch,e,prior,s.elapsed,m.publications)&&reporterAlive(s,e)&&(!r?inhabitedOrigin(s,a,e,regionViable):true));
  if(!evidence)continue;
  return {text:texts.get(a.articleIds[stage===1?0:stage===2?1:branch==='continued'?2:3]),evidence:copy(evidence),arc:{id:a.id,stage,branch,previousId:prior?.id??null,originTheaterId:evidence.theaterId,branchEvidencePublicationId:null,proofVersion:1},nextCursor:(index+1)%WORLD_NEWS_ARCS.length};
 }
 return null;
}
const activeArcIds=new Set(HORROR_V077_NEWS_ARCS.map(a=>a.id));
function openingAvailable(m,a,e){
 if(m.publications.some(p=>p.arc?.stage===1&&p.evidence?.id===e.id))return false;
 // A physical place follows one unfinished investigation, not ten articles
 // inventing ten facilities around the same observation. Food stories share a
 // research identity instead; unrelated theaters cannot forge a continuation.
 return !Object.entries(m.arcStates).some(([id,r])=>{
  if(!activeArcIds.has(id)||r.stage===3)return false;
  const opening=m.publications[r.openingId-1]?.evidence;if(!opening)return false;
  if(e.eventSiteId&&opening.eventSiteId===e.eventSiteId)return true;
  return e.proof?.receiptIds&&opening.proof?.receiptIds&&same(e.proof.receiptIds,opening.proof.receiptIds);
 });
}
export function selectNewsArc(s,m,{facts,uses=new Map(),regionViable,reporterAlive}){
 // Old definitions remain solely for immutable historical validation. They
 // cannot continue a retired timer chain or borrow unrelated regional news.
 for(const continuing of [true,false])for(let k=0;k<WORLD_NEWS_ARCS.length;k++){
  const index=(m.arcCursor+k)%WORLD_NEWS_ARCS.length,a=WORLD_NEWS_ARCS[index],r=m.arcStates[a.id];
  if(!activeArcIds.has(a.id)||!!r!==continuing||r?.stage===3||r&&s.elapsed-r.lastAt<a.delaySeconds)continue;
  const chosen=selectCausal(s,m,a,r,facts,reporterAlive,index,regionViable,uses);if(chosen)return chosen;
 }
 return null;
}
export function recordNewsArc(m,p,nextCursor){const prev=m.arcStates[p.arc.id];m.arcStates[p.arc.id]={openingId:prev?.openingId||p.id,latestId:p.id,stage:p.arc.stage,branch:p.arc.branch,originTheaterId:p.arc.originTheaterId,startedAt:prev?.startedAt??p.publishedAt,lastAt:p.publishedAt};m.arcCursor=nextCursor;}
export function newsArcCurrent(s,p,{regionViable,reporterAlive}){
 const a=arcs.get(p.arc?.id);if(!a||!activeArcIds.has(a.id))return false;
 if(a.distinctReceipts&&a.requiresOpeningReporter){
  const opening=s.worldNews?.publications?.find(q=>q.arc?.id===a.id&&q.arc.stage===1);
  if(!opening?.evidence||!reporterAlive(s,opening.evidence)||!(p.arc.stage===3&&a.allowDestroyedOriginResolution)&&!inhabitedOrigin(s,a,opening.evidence,regionViable))return false;
 }
 if(p.evidence)return reporterAlive(s,p.evidence);
 return a.kind==='world'&&regionViable(s,p.arc.originTheaterId,{ordinary:true});
}
/** Validate chain state against the exact dated articles, not free completion flags.
 * No current-survival check on historical records: a destroyed newsroom stays in history. */
export function validateNewsArcs(m,s,{validEvidence}){
 const bad=()=>{throw Error('Invalid world news arc history.');};
 if(!m.arcStates||typeof m.arcStates!=='object'||Array.isArray(m.arcStates)||Object.keys(m.arcStates).length>WORLD_NEWS_ARCS.length||!Number.isInteger(m.arcCursor)||m.arcCursor<0||m.arcCursor>=WORLD_NEWS_ARCS.length||!Number.isFinite(m.nextArcAt)||m.nextArcAt<m.startedAt||m.nextArcAt>s.elapsed+130)bad();
 const derived={};
 for(const p of m.publications){const text=texts.get(p.articleId);if(!text){if(p.arc!==undefined)bad();continue;}const q=p.arc,a=arcs.get(text.arcId),prev=derived[a.id];if(!q||Object.keys(q).sort().join()!==(a.kind==='causal'?'branch,branchEvidencePublicationId,id,originTheaterId,previousId,proofVersion,stage':'branch,branchEvidencePublicationId,id,originTheaterId,previousId,stage')||q.id!==a.id||q.stage!==text.stage||q.branch!==text.branch)bad();/* Published wording is history and may differ from the revised catalog. */
  if(a.kind==='causal'){
   if(activeArcIds.has(a.id)){const history=m.publications.slice(0,p.id-1);if(history.filter(q=>q.evidence?.id===p.evidence?.id).length>=2||q.stage===1&&!openingAvailable({publications:history,arcStates:derived},a,p.evidence))bad();}
   const prior=prev?m.publications[prev.latestId-1]:null;
   if(q.proofVersion!==1||q.branchEvidencePublicationId!==null||!validEvidence(p.evidence,p.publishedAt)||q.originTheaterId!==p.evidence.theaterId||!causalEvidence(a,q.stage,q.branch,p.evidence,prior,p.publishedAt,m.publications.slice(0,p.id-1)))bad();
   if(q.stage===1){if(prev||q.previousId!==null)bad();}
   else if(!prev||prev.stage!==q.stage-1||q.previousId!==prev.latestId||q.originTheaterId!==prev.originTheaterId||p.publishedAt-prev.lastAt<a.delaySeconds)bad();
  }else if(q.stage===1){if(prev||q.previousId!==null||q.branchEvidencePublicationId!==null)bad();if(a.kind==='world'){if(p.evidence!==null||!a.theaterIds.includes(q.originTheaterId))bad();}else if(!validEvidence(p.evidence,p.publishedAt)||!a.startTriggers.includes(p.evidence.trigger)||p.evidence.theaterId!==q.originTheaterId||p.publishedAt-p.evidence.at>1800)bad();}
  else{if(!prev||prev.stage!==q.stage-1||q.previousId!==prev.latestId||q.originTheaterId!==prev.originTheaterId||p.publishedAt-prev.lastAt<a.delaySeconds)bad();const prior=m.publications[prev.latestId-1];if(q.branch==='disrupted'){const cause=m.publications[q.branchEvidencePublicationId-1];if(!Number.isInteger(q.branchEvidencePublicationId)||!cause||cause.arc||cause.id<=prev.openingId||cause.id>=p.id||cause.evidence?.theaterId!==q.originTheaterId||a.kind!=='world'&&!a.escalationTriggers.includes(cause.evidence.trigger)||!same(p.evidence,cause.evidence))bad();}else if(q.branchEvidencePublicationId!==null||!same(p.evidence,prior.evidence))bad();}
  if(p.evidence&&!validEvidence(p.evidence,p.publishedAt))bad();derived[a.id]={openingId:prev?.openingId||p.id,latestId:p.id,stage:q.stage,branch:q.branch,originTheaterId:q.originTheaterId,startedAt:prev?.startedAt??p.publishedAt,lastAt:p.publishedAt};
 }
 if(!same(derived,m.arcStates))bad();return true;
}
