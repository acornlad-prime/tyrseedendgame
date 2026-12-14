import {PLANETARY_AWAKENING as A} from './planetary-awakening-content.js';
import {awakeningComponentReadiness} from './planetary-awakening-anatomy.js';
import {PLANETARY_HUNT_TACTICS} from './planetary-awakening-hunt.js';
import {planetaryInvasionCradleMaturity} from './planetary-metabolism-content.js';

const rows=x=>Array.isArray(x)?x:[],n=x=>Number.isFinite(x)?Math.max(0,x):0,sum=xs=>xs.reduce((a,b)=>a+n(b),0),EPS=1e-7;
const near=(a,b)=>Math.abs(a-b)<=Math.max(EPS,Math.abs(b)*1e-10),m=s=>s.planetaryAwakening;
const parts=s=>rows(m(s)?.stages).flatMap(r=>rows(r.components)),activeHunt=s=>rows(m(s)?.hunt?.sorties).some(r=>!['returned','lost'].includes(r.status));
const integrationRef=s=>{const i=m(s)?.integration,f=m(s)?.focus;return i?.startedAt!==null&&i?.startedAt!==undefined?`late-integration:${i.startedAt}:${i.mode}:${f?.theaterId||'none'}:${n(f?.organization?.changes)}:${f?.organization?.job?.startedAt??'none'}`:null;};
const huntNames={reaching:'Reach the hunt’s contact decision',surveying:'Finish the paid close probe',intercepting:'Resolve the committed capture encounter',returning:'Return the surviving hunting anatomy'};
export const isFinaleWaitRef=ref=>typeof ref==='string'&&['late-integration:','late-hunt:','late-cradle:'].some(p=>ref.startsWith(p));

/** Persistent native owners only. A phase reference never follows a later
 * phase automatically, and a coherence threshold never claims the ending. */
export function readFinaleWait(s,ref){
 const [kind,id,phase]=String(ref).split(':');
 if(kind==='late-integration'){
  const i=m(s)?.integration;if(!i||integrationRef(s)!==ref)return null;
  const complete=i.enabled&&Number.isFinite(i.completedAt)&&i.activeSeconds>=A.integrationSeconds-EPS&&i.lastFactor>.5;
  return {kind,record:i,complete,active:i.enabled&&!complete,scope:{theaterIds:[...new Set(parts(s).map(c=>c.theaterId))],siteIds:[]},name:'Reach sustained planetary coherence',progress:n(i.activeSeconds),remainingWork:Math.max(0,A.integrationSeconds-n(i.activeSeconds)),state:i.enabled?'integrating':'paused'};
 }
 if(kind==='late-hunt'){
  const h=m(s)?.hunt,r=rows(h?.sorties).find(r=>r.id===id);if(!h?.observed||!r?.encounter||!huntNames[phase])return null;
  const complete=phase==='reaching'?Number.isFinite(r.encounter.contactAt):phase==='surveying'?r.encounter.revealed&&r.encounter.surveySeconds>=60-EPS:phase==='intercepting'?r.encounterResolved&&r.intercepted&&r.guidanceQuality>0:r.status==='returned'&&Number.isFinite(r.endedAt)&&r.loans.every(l=>l.livingKg===0&&l.fuelKg===0&&near(l.initialKg,l.lostKg+l.returnedKg));
  const progress=phase==='surveying'?n(r.encounter.surveySeconds):phase==='intercepting'?n(r.interceptionElapsedSeconds):n(r.phaseWorkSeconds),duration=phase==='surveying'?60:phase==='intercepting'?2*n(PLANETARY_HUNT_TACTICS[r.tactic]?.interceptionSeconds):600;
  return {kind,record:r,phase,complete:!!complete,active:r.status===phase,scope:{theaterIds:r.loans.map(l=>l.theaterId),siteIds:[]},name:huntNames[phase],progress,remainingWork:Math.max(0,duration-progress),state:r.status};
 }
 if(kind==='late-cradle'){
  const c=rows(s.planetaryInvasion?.cradles).find(c=>encodeURIComponent(c.id)===id);if(!c)return null;
  const transferred=rows(s.planetaryInvasion?.expeditionTransfers).some(r=>r.cradleId===c.id),q=planetaryInvasionCradleMaturity(s,c),complete=!transferred&&c.structureKg>0&&near(q.maturedKg,c.structureKg);
  return {kind,record:c,transferred,complete,active:!transferred&&!complete,scope:{theaterIds:[c.theaterId],siteIds:[]},name:'Mature the paid invasion vessel',progress:q.workedKg/Math.max(1,c.structureKg)+(1-q.readinessRemainingSeconds/q.maturationSeconds),remainingWork:Math.max(0,c.structureKg-q.workedKg),biologicalSeconds:q.readinessRemainingSeconds,state:transferred?'transferred':complete?'mature':'developing'};
 }
 return null;
}
export function finaleWaitRefs(s){
 const i=m(s)?.integration,ref=integrationRef(s);
 return [
  ...(i?.enabled&&ref?[ref]:[]),
  ...rows(m(s)?.hunt?.sorties).filter(r=>r.encounter&&huntNames[r.status]).map(r=>`late-hunt:${r.id}:${r.status}`),
  ...rows(s.planetaryInvasion?.cradles).map(c=>'late-cradle:'+encodeURIComponent(c.id)),
 ];
}
export function finaleWaitBlocker(s,t,api={}){
 const p=t.record;
 if(t.kind==='late-integration'){
  if(!p.enabled)return 'Planetary integration is paused.';
  if(activeHunt(s))return 'Return or recall the deployed hunt before waiting for planetary coherence.';
  if(typeof api.integrationProof!=='function')return 'Current native integration support cannot be verified.';
  const proof=api.integrationProof(s);if(!proof)return 'Current native integration support cannot be verified.';
  if(proof.structuralBlockers?.length)return proof.structuralBlockers[0];
  if(!(proof.operatingFactor>.5))return proof.blockers?.[0]||'Current planetary support cannot build positive coherence.';
  if(m(s)?.focus?.organization?.job)return 'Finish the paid synchronization rebuild before waiting for sustained coherence.';
 }
 if(t.kind==='late-hunt'&&t.active){
  if(p.loans.some(l=>!(l.livingKg>0&&l.fuelKg>0)))return 'The hunting anatomy lacks surviving tissue or carried fuel. Review its actual return and losses.';
  if(['intercepting','surveying'].includes(t.phase)){
   // lastFactor belongs to the previous paid tick. A restored source must be
   // admitted by current native support, never by mutating or refreshing it.
   if(typeof api.awakeningProof!=='function'||typeof api.cognitionAttention!=='function')return 'Current native hunting support cannot be verified.';
   const proof=api.awakeningProof(s),attention=api.cognitionAttention(s),organs=rows(proof?.stages).find(r=>r.id==='predation')?.components;
   if(!proof||!attention)return 'Current native hunting support cannot be verified.';
   for(const l of p.loans){const c=rows(organs).find(c=>c.theaterId===l.theaterId),factor=attention.externalFactors?.[`awakening:hunt:${l.theaterId}`]??attention.rowFactors?.[`awakening:hunt:${l.theaterId}`];
    if(!(c?.operating?.capacityFactor>0&&factor>0&&s.planetaryMetabolism?.nodes?.[l.theaterId]?.fuelKg>0))return 'The selected hunt phase has no current source support or guidance. Review source work, supply and attention.';
   }
  }
 }
 if(t.kind==='late-cradle'){
  if(t.transferred)return 'The selected cradle was transferred to a different owner. Its old development condition is no longer active.';
  const node=s.planetaryMetabolism?.nodes?.[p.theaterId];if(!node||node.operatingFactor<.999||!(node.fuelKg>0))return 'The selected vessel needs its actual supplied local cradle.';
  if(!(node.roles?.freight>0&&node.roles?.synapse>0))return 'The selected vessel needs mature local freight and synaptic work.';
 }
 return '';
}
export function finaleWaitMessage(t){
 const p=t.record;
 if(t.kind==='late-integration')return t.complete?'The current planetary integration reached sustained live coherence. The hunt and final ending remain separate conditions.':'The selected integration was paused or changed; coherence completion is not confirmed.';
 if(t.kind==='late-cradle')return t.complete?'The selected paid vessel completed construction and biological development. It has not launched or transferred.':'The selected cradle is no longer developing under its original owner.';
 if(t.kind==='late-hunt'){
  if(!t.complete)return p.recalled?'The selected hunt phase was recalled. Its surviving anatomy still needs the actual return journey.':p.encounterResolved&&!p.intercepted?'The bounded encounter ended without capture. Its surviving anatomy still needs to return.':'The selected hunt phase ended without its own completion receipt.';
  if(t.phase==='reaching')return 'The actual hunting anatomy reached contact. Choose probing, capture or withdrawal before advancing further.';
  if(t.phase==='surveying')return 'The paid close probe finished. Capture still requires an explicit choice.';
  if(t.phase==='intercepting')return 'The exact capture encounter resolved. Surviving anatomy and non-food cargo are still returning.';
  return p.intercepted?'The surviving hunting anatomy and actual non-food cargo returned. Planetary coherence and the ending remain separate.':'The surviving hunting anatomy returned without a capture. No completed hunt is claimed.';
 }
 return '';
}
export function finaleWaitMetric(s,t){
 const p=t.record;
 if(t.kind==='late-integration'){const cs=parts(s);return {remainingWork:t.remainingWork,tissueKg:sum(cs.map(c=>c.livingKg)),lostKg:sum(Object.values(m(s)?.pools||{}).map(p=>p.lostKg)),health:cs.length?Math.min(...cs.map(c=>awakeningComponentReadiness(s,c).scaffoldFactor)):0};}
 if(t.kind==='late-hunt')return {remainingWork:t.remainingWork,tissueKg:sum(p.loans.map(l=>n(l.livingKg)+n(l.returnedKg))),lostKg:sum(p.loans.map(l=>l.lostKg))+n(p.encounter?.jettisonMineralKg),cargoKg:sum(Object.values(p.cargo||{}))};
 if(t.kind==='late-cradle')return {remainingWork:t.remainingWork,tissueKg:n(p.structureKg)};
 return {};
}
export function finaleWaitProgressBlocker(s,ref,previous,stepped){
 if(!isFinaleWaitRef(ref)||!Number.isFinite(previous))return '';
 const t=readFinaleWait(s,ref);if(!t||t.complete)return '';
 if(t.kind==='late-hunt'&&t.phase==='intercepting'&&t.active&&stepped&&!(t.record.lastFactor>0))return 'The selected hunt phase has no effective paid guidance. Review source work, supply and attention.';
 if(t.kind==='late-hunt'&&t.phase==='surveying'&&t.active&&stepped&&t.progress<=previous)return 'The paid close probe has no effective shared work or guidance. Review its source support.';
 if(t.kind!=='late-integration')return '';
 return t.progress<previous||stepped&&t.progress<=previous?m(s)?.lastReason||'Paid support is no longer building planetary coherence.':'';
}
