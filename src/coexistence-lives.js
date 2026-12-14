/** The correspondence owns offers and dated answers, never a second resource,
 * census, consent, or fate ledger. Native owners execute every material action. */
import {COEXISTENCE_LIVES_ROLES as ROLES,COEXISTENCE_LIVES_SCENES as SCENES} from './coexistence-lives-content.js';
import {earthSiteName} from './earth-setting.js';
import {earthObserverWhereabouts} from './earth-observers.js';
import {evolutionSocietyView} from './evolution-society.js';
import {livingEarthStoryChoiceQuote,livingEarthStoryReceipt} from './living-earth-story.js';
import {institutionsActionQuote,INSTITUTION_PROJECTS} from './institutions.js';
import {HUNGER_SERVICES} from './hunger-services.js';
const EPS=1e-7,MAX=1e12,REVIEW=60,STANCES=['cooperative','independent','refusing'];
const n=x=>Number.isFinite(x)?Math.max(0,x):0,now=s=>n(s.elapsed),at=(s,id)=>(s.sites||[]).find(t=>t.id===id);
const records=s=>s.coexistenceLives?.records||[],definition=id=>SCENES.find(d=>d.id===id);
const current=(s,id,api={})=>!!(at(s,id)?.discovered||at(s,id)?.owned)&&(!api.nativeTargetVisible||api.nativeTargetVisible(s,id)===true);
const inhabited=(s,id,api={})=>current(s,id,api)&&at(s,id).population>0&&!at(s,id).ruined&&at(s,id).health>0;
const good=message=>({ok:true,message}),bad=message=>({ok:false,message});
const harm=s=>(s.lifeAccount?.receipts||[]).filter(r=>r.people>0&&['consumed','conversion-death','destroyed'].includes(r.outcome));
const receiptKey=e=>`${e.sourceSystem}:${e.sourceId}:${e.eventId}`;
const ref=(family,kind,id,siteId,atTime,amount,paid,status)=>({family,kind,id:String(id),siteId,at:n(atTime),amount:n(amount),paid:n(paid),status});
const person=(s,id)=>(s.earthObservers?.people||[]).find(r=>r.id===id);
const last=(s,role)=>records(s).filter(r=>r.role===role).at(-1);
const same=(a,b)=>a.family===b.family&&a.kind===b.kind&&a.id===b.id&&a.siteId===b.siteId;
const nativeRows={service:s=>s.hungerServices?.jobs||[],institution:s=>s.institutions?.projects||[],community:s=>s.hungerCommunities?.arcs||[],'incorporation-release':s=>s.hungerIncorporation?.batches||[]};
export function createCoexistenceLives(s={}){return {version:1,createdAt:now(s),lastTickAt:now(s),records:[]};}
export const coexistenceLivesReceiptIds=(s,family)=>new Set(records(s).filter(r=>r.receipt.family===family).map(r=>r.receipt.id));

function household(s,api){if(!(s.evolutionSociety?.households||[]).some(h=>h.id==='water-house'))return null;return evolutionSocietyView(s,api,{})?.households.find(h=>h.id==='water-house')||null;}
function source(s,role,api={}){
 if(role==='miri'){
  const h=household(s,api);if(!h||h.location?.status!=='home'||!h.entries.some(e=>e.id==='meet')||!inhabited(s,h.location.siteId,api))return null;
  // An unresolved later casualty cannot be repaired by a surviving census.
  const checked=h.entries.filter(e=>['meet','arrival'].includes(e.id)).at(-1)?.time??h.formedAt;
  if(harm(s).some(e=>e.siteId===h.location.siteId&&e.at>=checked))return null;
  return {kind:'household',id:h.id,siteId:h.location.siteId,formedAt:h.formedAt,name:'Miri Sen',status:'identified',originId:h.originId};
 }
 const observerId=role==='scientist'?'anika-rao':role==='dockworkers'?'ines-alarcon':'ruth-mensah',where=earthObserverWhereabouts(s,observerId),p=person(s,observerId);
 if(role==='scientist'){
  if(where.status==='corresponding'&&inhabited(s,where.siteId,api))return {kind:'observer',id:observerId,siteId:where.siteId,formedAt:p.formedAt,name:'Dr Anika Rao',status:'identified',originId:p.originId};
  if(!inhabited(s,'city',api))return null;
  return {kind:'institution',id:'station-contact-desk',siteId:'city',formedAt:0,name:'The station contact desk',status:'institutional',originId:'city'};
 }
 if(role==='dockworkers'){
  if(!inhabited(s,'coast',api))return null;
  return {kind:'collective',id:'harbor-shifts',siteId:'coast',formedAt:0,name:where.status==='corresponding'&&where.siteId==='coast'?'The harbor shifts, relayed by Inés Alarcón':'The harbor shifts',status:'collective',originId:'coast'};
 }
 const previous=last(s,role),old=previous?.identity,losses=harm(s).filter(e=>e.outcome==='consumed'&&current(s,e.siteId,api));
 if(!losses.length)return null;
 // An existing collective address does not manufacture named survivors. A
 // funded arrival can provide a receiving address but never moves Ruth there.
 const candidates=old?[old.originId]:[...new Set(losses.map(e=>e.siteId))];
 for(const originId of candidates){if(!losses.some(e=>e.siteId===originId))continue;
  const journey=(s.campaignResidents?.journeys||[]).find(j=>j.sourceId===originId&&j.moved>0&&j.playerPaid+j.civicPaid>0&&inhabited(s,j.targetId,api)&&!(s.lifeAccount?.receipts||[]).some(e=>e.siteId===j.targetId&&e.people>0&&e.at>=j.startedAt));
  const siteId=old?.siteId||(journey?.targetId)||originId;if(!inhabited(s,siteId,api))continue;
  if(old?.kind==='arrived-collective'&&!(s.campaignResidents?.journeys||[]).some(j=>j.id===old.id&&j.sourceId===originId&&j.targetId===siteId&&j.moved>0))return null;
  const arrived=old?old.kind==='arrived-collective':journey?.targetId===siteId;
  if(arrived&&(s.lifeAccount?.receipts||[]).some(e=>e.siteId===siteId&&e.people>0&&e.at>=(old?.formedAt??journey.startedAt)))return null;
  return {kind:arrived?'arrived-collective':'institution',id:arrived?(old?.id||journey.id):'independent-loss-register',siteId,formedAt:arrived?(old?.formedAt||journey.startedAt):0,name:'The independent loss register',status:arrived?'arrived collective':'institutional',originId};
 }
 return null;
}
/** Strictly located snapshots of evidence retained by its original owner. */
export function coexistenceLivesEvidence(s,siteId,api={},originId=siteId){
 if(!current(s,siteId,api))return [];
 const out=[],add=(...a)=>out.push(ref(...a));
 for(const j of s.hungerServices?.jobs||[])if(j.siteId===siteId&&j.processed>0&&j.paidUpkeep>0){add('service','service',j.id,siteId,j.completedAt,j.processed,j.paidUpkeep,j.status);if(['ended','lost','suspended'].includes(j.status))add('service','interruption',j.id,siteId,j.completedAt,j.processed,j.paidUpkeep,j.status);}
 for(const j of s.lifeBody?.jobs||[])if(j.siteId===siteId&&j.status==='completed'&&j.cost>0&&j.finishedAt!==null)add('body','body',j.id,siteId,j.finishedAt,j.progress,j.cost,j.specializationId);
 for(const j of s.regionalDevelopment?.projects||[])if(j.siteId===siteId&&j.serviceSeconds>0&&j.upkeepPaid>0)add('regional','regional',j.id,siteId,j.completedAt,j.serviceSeconds,j.upkeepPaid,j.status);
 for(const c of s.coexistenceCities?.cities||[])if(c.siteId===siteId&&c.level&&c.funded>0&&c.serviceSeconds>0&&c.upkeepPaid>0)add('city','city',c.id,siteId,c.openedAt,c.serviceSeconds,c.upkeepPaid,c.level);
 for(const b of s.coexistenceOccupation?.sites||[])if(b.siteId===siteId)for(const j of b.bindings||[])if(j.status==='completed'&&Number.isFinite(j.completedAt))add('occupation','occupation',`${b.id}/${j.id}`,siteId,j.completedAt,j.cost,b.upkeepPaid,j.kind);
 for(const e of s.lifeAccount?.receipts||[])if(e.siteId===originId&&current(s,originId,api)&&e.people>0&&['consumed','conversion-death','destroyed'].includes(e.outcome))add('loss','harm',receiptKey(e),e.siteId,e.at,e.people,0,e.outcome);
 for(const b of s.hungerIncorporation?.batches||[])if(b.siteId===siteId&&b.count>0&&b.coercive&&['supported','suspended'].includes(b.status))add('cohort','coercion',b.id,siteId,b.completedAt,b.count,b.paidUpkeep,b.status);
 for(const c of s.humanAgendas?.contracts||[])if(c.siteId===siteId&&c.status==='cooperating'&&c.inspectionPaid>0&&c.verifiedSeconds>0)add('cooperation','cooperation',c.id,siteId,c.cooperationAt,c.verifiedSeconds,c.inspectionPaid,c.status);
 for(const e of s.earthObservers?.disclosures||[])if(e.siteId===siteId)add('disclosure','disclosure',e.id,siteId,e.time,e.count,0,'acknowledged');
 for(const j of s.campaignResidents?.journeys||[])if(j.targetId===siteId&&j.moved>0&&j.playerPaid+j.civicPaid>0)add('journey','arrival',j.id,siteId,j.startedAt,j.moved,j.playerPaid+j.civicPaid,j.status);
 for(const p of s.hungerMarine?.passages||[])if(p.targetId===siteId&&['delivered','landed','used','unloaded'].includes(p.status)&&p.initialFuel>0&&Number.isFinite(p.deliveredAt)&&p.deliveredAt>=p.departedAt+p.travelDuration)add('passage','passage',p.id,siteId,p.deliveredAt,p.initialFuel,p.initialCapital,p.status);
 const h=(s.evolutionSociety?.households||[]).find(h=>h.id==='water-house');
 if(h)for(const e of h.entries||[])if(e.siteId===siteId&&['meet','handover'].includes(e.id))add('household',e.id==='meet'?'household':'handover',`${h.id}/${e.id}`,siteId,e.time,1,0,'recorded');
 // Cross-body work is represented by exact native sources, never a body-plan
 // flag. Existing regional restoration and habitat maintenance remain owners.
 for(const a of s.lifeWorld?.assets||[])if(a.siteId===siteId&&a.serviceSeconds>0&&a.upkeepPaid>0&&['native_habitat','origin_return','origin_tidal','origin_commons'].includes(a.kind))add('habitat','restoration',a.id||a.sourceJobId,siteId,(s.lifeWorld?.jobs||[]).find(j=>j.id===a.sourceJobId)?.endedAt,a.serviceSeconds,a.upkeepPaid,a.status);
 return out.filter(e=>e.at<=now(s)).sort((a,b)=>b.at-a.at||a.family.localeCompare(b.family)||a.id.localeCompare(b.id));
}
function newEvidence(refs,previous){return !previous||refs.some(e=>!previous.proofRefs.some(p=>same(e,p))||previous.proofRefs.some(p=>same(e,p)&&(e.amount>p.amount+EPS||e.paid>p.paid+EPS||e.status!==p.status)));}
function outcome(s,r){
 const e=r.receipt;
 if(e.family==='boundary')return {status:'declined',summary:'This shared-work recommendation is closed. Independent offers remain possible; ordinary public services keep their own rules.'};
 if(e.family==='watch'){
  const fulfilled=r.observations?.find(o=>o.status==='fulfilled');if(fulfilled)return {status:'fulfilled',summary:'The agreed service review was completed and paid for. That limited result remains in the record; it promises no continuing allegiance.'};
  const j=(s.hungerServices?.jobs||[]).find(j=>j.id===e.id),d=HUNGER_SERVICES.find(d=>d.id===e.kind),newHarm=harm(s).some(x=>[r.siteId,r.identity.originId].includes(x.siteId)&&x.at>r.at);
  if(!j||j.siteId!==r.siteId||['ended','lost'].includes(j.status)||newHarm)return {status:'failed',summary:newHarm?'Later harm ended this limited opening. The earlier loss account remains.':'The named installation stopped before this review could certify continuing support.'};
  const paid=n(j.paidUpkeep)-e.index,seconds=n(j.serviceSeconds)-e.baseline,processed=n(j.processed)-e.outputBaseline;
  if(now(s)+EPS>=r.at+REVIEW&&seconds+EPS>=REVIEW&&paid+EPS>=d.upkeep*REVIEW&&processed>EPS)return {status:'fulfilled',summary:`The same installation supplied ${Math.floor(seconds)} more seconds of service, spending ${paid.toFixed(2)} kg on upkeep. This earned one limited practical opening; no earlier harm was erased.`};
  return {status:j.status==='suspended'?'interrupted':'waiting',summary:`The review needs ${Math.max(0,REVIEW-seconds).toFixed(0)} more supplied seconds and ${Math.max(0,d.upkeep*REVIEW-paid).toFixed(2)} kg of upkeep at the same installation.`};
 }
 if(e.family==='city-promise'){const city=(s.coexistenceCities?.cities||[]).find(c=>c.id===e.id),p=city?.promises.find(p=>p.id===e.kind);return !p?{status:'unverified',summary:'The original public undertaking is unavailable.'}:['active','repaired'].includes(p.status)?{status:'fulfilled',summary:'The paid public boundary now constrains this district. Its residents keep their own homes, land, or exit rights.'}:{status:'failed',summary:'The council has recorded a breach of this boundary. Earlier testimony and repair bills remain.'};}
 if(e.family==='city-repair'){const city=(s.coexistenceCities?.cities||[]).find(c=>c.id===e.id),p=city?.repairs[e.index];return !p?{status:'unverified',summary:'The original repair undertaking is unavailable.'}:p.completedAt!==null?{status:'fulfilled',summary:'The funded repair completed its maintained inspection period. Its earlier breach remains recorded.'}:{status:'waiting',summary:'The repair is paid for; residents are still checking it through the required working shifts.'};}
 if(e.family==='occupation-binding'){const row=(s.coexistenceOccupation?.sites||[]).find(r=>r.bindings?.some(b=>`${r.id}/${b.id}`===e.id)),b=row?.bindings.find(b=>`${row.id}/${b.id}`===e.id);return !b?{status:'unverified',summary:'The original occupation decision is unavailable.'}:b.status==='completed'?{status:'fulfilled',summary:'The specific paid administrative decision completed. Local ownership, earlier coercion and losses keep their separate records.'}:b.status==='interrupted'?{status:'failed',summary:'The paid administrative decision was interrupted; no improved conditions are presumed.'}:{status:'waiting',summary:'The funded administrative work still needs to finish before its terms take effect.'};}
 if(e.family==='service'){const j=(s.hungerServices?.jobs||[]).find(j=>j.id===e.id);if(j?.status==='active'&&j.serviceSeconds<20)return {status:'waiting',summary:`The installation is working; its operating review needs ${Math.ceil(20-j.serviceSeconds)} more supplied seconds before this exchange can judge the result.`};}
 return livingEarthStoryReceipt(s,e);
}
function effectiveStance(s,role){const r=last(s,role);if(!r)return 'independent';if(harm(s).some(e=>[r.siteId,r.identity.originId].includes(e.siteId)&&e.at>r.at)||outcome(s,r).status==='failed')return 'refusing';return r.stance;}
function available(s,d,api={}){
 const identity=source(s,d.role,api);if(!identity)return {ready:false,reason:'This correspondence has no currently located living address.',identity:null,refs:[]};
 if(!s.flags?.encounter||!s.discoveries?.includes('language')||s.microbialOrigin&&!['tissue','emerged'].includes(s.microbialOrigin.stage))return {ready:false,reason:'Establish language contact first.',identity,refs:[]};
 if(records(s).some(r=>r.sceneId===d.id))return {ready:false,reason:'This answer is already dated in the correspondence.',identity,refs:[]};
 const prior=last(s,d.role);if((prior?definition(prior.sceneId).order+1:1)!==d.order)return {ready:false,reason:'This letter follows the earlier exchange.',identity,refs:[]};
 if(prior&&['waiting','interrupted','unverified'].includes(outcome(s,prior).status))return {ready:false,reason:'The earlier undertaking still needs an outcome.',identity,refs:[]};
 if(prior&&now(s)<prior.at+d.minDelay)return {ready:false,reason:'Wait for the next working interval.',identity,refs:[]};
 const completed=link=>records(s).some(r=>r.role===link.role&&definition(r.sceneId).order>=link.order&&r.at<=now(s));
 if(d.link&&!completed(d.link)||d.anyLink&&!d.anyLink.some(completed))return {ready:false,reason:'The referenced correspondence has not yet arrived.',identity,refs:[]};
 const all=coexistenceLivesEvidence(s,identity.siteId,api,identity.originId),refs=all.filter(e=>d.kinds.includes(e.kind));
 if(!refs.length||!newEvidence(refs,prior))return {ready:false,reason:'Wait for a new delivered result, paid operating interval, or changed condition here.',identity,refs:[]};
 if(d.role==='miri'&&d.order>=4&&!all.some(e=>e.kind==='handover'))return {ready:false,reason:'The household’s own handover must actually take place first.',identity,refs:[]};
 if(d.role==='survivors'&&!all.some(e=>e.kind==='harm'&&e.status==='consumed'))return {ready:false,reason:'This exchange requires the original fatal loss account.',identity,refs:[]};
 // Retain the original harm in every later survivors' answer, even when this
 // chapter is triggered by successful work. It can never be netted against aid.
 const proofRefs=[...refs.slice(0,12)];for(const e of all.filter(e=>e.kind==='harm'||d.role==='miri'&&e.kind==='handover').slice(0,4))if(!proofRefs.some(p=>same(e,p)))proofRefs.push(e);
 return {ready:true,reason:'',identity,refs:proofRefs};
}
function nativeOptions(s,d,c,id,api){
 if(['city-promise','city-repair','occupation'].includes(c.semantic)){
  const view=c.semantic==='occupation'?api.coexistenceOccupationView?.(s):api.coexistenceCitiesView?.(s),wanted=c.semantic==='occupation'?`life-coexistence-occupation-${c.kind}`:c.semantic==='city-promise'?'life-coexistence-city-promise':'life-coexistence-city-restitution';
  return (view?.sites||[]).filter(t=>t.siteId===id&&t.current).flatMap(t=>t.actions||[]).filter(o=>o.action===wanted&&(c.semantic!=='city-promise'||o.payload?.kind===c.kind)).map(o=>({...o,key:'native',family:c.semantic==='occupation'?'occupation-binding':c.semantic,kind:c.kind,reason:o.reason||(!o.ok?'This local undertaking is unavailable.':'')}));
 }
 if(c.semantic==='institution'){
  const payload={siteId:id,id:c.kind},q=institutionsActionQuote(s,'institution-sponsor',payload,api);
  return [{key:'native',action:'institution-sponsor',payload,family:'institution',kind:c.kind,cost:q?.cost,partnerCost:q?.institutionCost,duration:q?.duration??INSTITUTION_PROJECTS.find(d=>d.id===c.kind)?.duration,reason:q?.reason||q?.message||(!q?'The civic project cannot be quoted.':'')}];
 }
 const projected={...d,siteIds:[id],characterIds:[],nativeTrigger:{siteId:id,all:[],any:[]}},choice={actionSemantic:c.semantic,nativeBinding:{kind:c.kind}},q=livingEarthStoryChoiceQuote(s,projected,choice,api),opts=q.options||[q];
 return opts.filter(o=>o.family&&['service','community','quota','incorporation-release'].includes(o.family)).map(o=>({...o,key:o.key||'native',duration:o.duration??(o.family==='service'?HUNGER_SERVICES.find(d=>d.id===o.kind)?.duration:0),reason:o.reason||(!o.bound&&!q.bound?'The ordinary project quote is unavailable.':'')}));
}
function options(s,d,c,ready,api){
 const id=ready.identity?.siteId;if(!id)return [];
 let opts=[];
 if(c.mode==='boundary')opts=[{key:'boundary',action:null,payload:null,family:'boundary',kind:c.stance,cost:0,duration:0,reason:''}];
 else if(c.mode==='watch')opts=(s.hungerServices?.jobs||[]).filter(j=>j.siteId===id&&j.status==='active'&&j.processed>0&&j.paidUpkeep>0).map(j=>({key:j.id,action:null,payload:null,family:'watch',kind:j.kind,targetId:j.id,cost:0,duration:REVIEW,upkeep:HUNGER_SERVICES.find(d=>d.id===j.kind).upkeep,reason:!at(s,id)?.owned?'A working body under your command must support the installation.':api.authorityReason?.(s,at(s,id))||''}));
 else opts=nativeOptions(s,d,c,id,api);
 if(!opts.length)opts=[{key:'unavailable',action:null,payload:null,family:'unavailable',kind:'',cost:0,duration:0,reason:'This response needs its own eligible installation, institution, or surviving cohort.'}];
 return opts.filter(o=>[o.payload?.siteId,o.payload?.sourceId,o.payload?.targetId].filter(Boolean).every(id=>current(s,id,api))).map(o=>{
  const reopen=d.order>=6&&ready.refs.some(e=>['service','restoration','city','cooperation'].includes(e.kind)&&e.paid>0),refusal=effectiveStance(s,d.role)==='refusing'&&c.stance==='cooperative'&&!reopen;
  let reason=s.ending?'This completed life is read-only.':!ready.ready?ready.reason:refusal?'This correspondent has withdrawn the shared-work recommendation. Independent offers remain; a later proven repair may reopen a limited invitation.':o.reason||'';
  if(o.action&&!api.command)reason||='The ordinary command gateway is unavailable.';
  if(!Number.isFinite(o.cost)||o.cost<0||o.cost>MAX||!Number.isFinite(o.duration??0)||o.duration<0)reason||='The cost or duration of this work is unavailable.';
  return {...o,cost:n(o.cost),duration:n(o.duration),reason};
 });
}
function before(s,q){return {ids:new Set((nativeRows[q.family]?.(s)||[]).map(j=>j.id)),spent:n(s.stats?.spent),choiceCount:(s.hungerCommunities?.arcs||[]).find(j=>j.id===q.targetId)?.choices.length||0,observed:n((s.hungerCommunities?.arcs||[]).find(j=>j.id===q.targetId)?.observed),arrears:n(s.hungerSovereignty?.tributes?.[q.payload?.siteId]?.arrears),forgiven:n(s.hungerSovereignty?.tributes?.[q.payload?.siteId]?.forgiven),cityPromises:new Set((s.coexistenceCities?.cities||[]).flatMap(c=>c.promises||[]).map(p=>p.id)),cityRepairs:(s.coexistenceCities?.cities||[]).find(c=>c.siteId===q.payload?.siteId)?.repairs.length||0,occupationIds:new Set((s.coexistenceOccupation?.sites||[]).flatMap(r=>r.bindings||[]).map(b=>b.id))};}
function bind(s,d,c,q,b,id){
 const base={family:q.family,id:q.targetId||id,siteId:id,kind:q.kind,startedAt:now(s),paid:Math.max(0,n(s.stats?.spent)-b.spent),baseline:0,target:0,index:0};
 if(q.family==='city-promise'){const city=(s.coexistenceCities?.cities||[]).find(c=>c.siteId===id),p=city?.promises.find(p=>!b.cityPromises.has(p.id));return p&&p.kind===q.kind&&p.madeAt===now(s)&&p.paid===base.paid?{...base,id:city.id,kind:p.id}:null;}
 if(q.family==='city-repair'){const city=(s.coexistenceCities?.cities||[]).find(c=>c.siteId===id),p=city?.repairs[b.cityRepairs];return p&&p.startedAt===now(s)&&p.cost===base.paid?{...base,id:city.id,index:b.cityRepairs,target:p.duration}:null;}
 if(q.family==='occupation-binding'){const row=(s.coexistenceOccupation?.sites||[]).find(r=>r.siteId===id&&r.bindings.some(j=>!b.occupationIds.has(j.id))),j=row?.bindings.find(j=>!b.occupationIds.has(j.id));return j&&j.kind===q.kind&&j.startedAt===now(s)&&j.cost===base.paid?{...base,id:`${row.id}/${j.id}`,target:j.duration}:null;}
 if(q.family==='boundary')return {...base,id:d.id,paid:0};
 if(q.family==='watch'){const j=s.hungerServices.jobs.find(j=>j.id===q.targetId);return {...base,paid:0,baseline:j.serviceSeconds,target:REVIEW,index:j.paidUpkeep,outputBaseline:j.processed};}
 const j=(nativeRows[q.family]?.(s)||[]).find(j=>!b.ids.has(j.id)&&j.siteId===id);
 if(['service','institution'].includes(q.family)){
  if(!j||j.startedAt!==now(s)||j.kind!==q.kind||(q.family==='service'?j.cost:j.paid.player)!==base.paid)return null;
  return {...base,id:j.id,target:q.family==='institution'?j.plannedPopulation||0:0};
 }
 if(q.family==='community'){const a=s.hungerCommunities.arcs.find(a=>a.id===q.targetId),e=a?.choices[b.choiceCount];return e&&a.choices.length===b.choiceCount+1&&e.choice===q.kind&&e.at===now(s)&&e.cost===base.paid?{...base,index:b.choiceCount,baseline:b.observed}:null;}
 if(q.family==='quota'){const a=s.hungerSovereignty.tributes[id];return a.arrears<b.arrears&&a.forgiven>b.forgiven?{...base,baseline:b.arrears,target:a.arrears,index:a.forgiven}:null;}
 if(q.family==='incorporation-release'){const a=s.hungerIncorporation.batches.find(a=>a.id===q.targetId);return a&&!a.coercive&&a.releasedAt===now(s)?{...base,target:a.count}:null;}
 return null;
}
function identitySnapshot(i){const {kind,id,siteId,formedAt,originId}=i;return {kind,id,siteId,formedAt,originId};}
export function coexistenceLivesAction(s,action,p={},api={}){
 if(typeof action!=='string'||!action.startsWith('life-coexistence-lives-'))return null;
 if(action!=='life-coexistence-lives-choose')return bad('Choose a response from the current correspondence.');
 if(s.ending)return bad('This completed life is read-only.');
 if(s.coexistenceLives?.version!==1)return bad('The correspondence is unavailable.');
 const d=definition(p.sceneId),c=d?.choices.find(c=>c.id===p.choiceId);if(!d||!c)return bad('Choose a current letter and response.');
 const ready=available(s,d,api);if(!ready.ready)return bad(ready.reason);
 const q=options(s,d,c,ready,api).find(q=>q.key===p.optionId);if(!q)return bad('Choose one of this response’s exact current targets.');if(q.reason)return bad(q.reason);
 if((q.confirmation||q.family==='incorporation-release')&&p.confirm!==true)return bad('Review and confirm this exact consequence before answering.');
 const b=before(s,q);if(q.action){const result=api.command(s,q.action,q.payload);if(!result?.ok)return result||bad('The ordinary owner did not accept the undertaking.');}
 const receipt=bind(s,d,c,q,b,ready.identity.siteId);if(!receipt)return bad('The command returned without an exact accountable receipt; no human answer has been invented.');
 const row={sceneId:d.id,role:d.role,siteId:ready.identity.siteId,at:now(s),choiceId:c.id,stance:c.stance,identity:identitySnapshot(ready.identity),proofRefs:ready.refs,receipt,observations:[]};
 row.observations.push({at:now(s),status:outcome(s,row).status});records(s).push(row);
 return good(c.mode==='boundary'?'The shared recommendation is withdrawn. Separate offers remain possible, and the earlier account is unchanged.':c.mode==='watch'?'The limited undertaking is recorded. Its next opening depends on more paid service from this exact installation.':'The ordinary project owner accepted the commitment. The correspondence will wait for what it actually does.');
}
export function coexistenceLivesTick(s,f={},dt=0,api={}){
 const m=s.coexistenceLives;if(!m||s.ending||!Number.isFinite(dt)||dt<=0||now(s)<=m.lastTickAt)return;
 m.lastTickAt=now(s);for(const r of m.records){const status=outcome(s,r).status;if(r.observations.at(-1)?.status!==status){r.observations.push({at:now(s),status});if(r.observations.length>8)r.observations.splice(1,1);}}
}
function prose(s,d,identity){
 const found=harm(s).filter(e=>[identity.siteId,identity.originId].includes(e.siteId)),forced=(s.hungerIncorporation?.batches||[]).some(b=>b.siteId===identity.siteId&&b.coercive&&b.count>0&&b.status!=='lost'),occupation=(s.forces?.occupations||[]).some(o=>o.siteId===identity.siteId&&o.actorId==='player');
 const route=found.some(e=>e.outcome==='consumed')?'A familiar workplace can still be useful after some of its people have been consumed. The absent voices do not answer from storage. The loss account names what happened, and no later kindness crosses it out.':forced?'People are being kept alive in chambers they did not choose. “Alive,” the reply says, “is an important word. It is not the only word you owe them.”':occupation?'The garrison is still here. A paid bill does not make the workers free to choose who governs them. The useful repair and the unwanted authority occupy the same street.':'The service has given people something useful to rely on. Their next question is what remains theirs to refuse when relying on it becomes ordinary.';
 const harbor=earthObserverWhereabouts(s,'ines-alarcon');
 const replacements={scientist:identity.kind==='observer'?'Rao':'The station contact desk',route,harbor:harbor.status==='corresponding'&&harbor.siteId==='coast'?'Inés Alarcón relays the pages from her harbor address. Her tug has its own crew; she does not sign for the dockworkers.':'The pages carry the shift office’s address. They do not establish the whereabouts of a captain or an individual worker.',survivor:identity.kind==='arrived-collective'?'A paid departure brought residents from the affected place to this receiving community. The register speaks for its own terms, not for every passenger.':'The register speaks from an inhabited address. It keeps the losses without claiming to know the fate of every person who once lived nearby.'};
 return d.body.replace(/\{(\w+)\}/g,(_,k)=>replacements[k]||'');
}
export function coexistenceLivesView(s,api={}){
 if(!s.coexistenceLives)return {visible:false,sites:[],history:[]};
 const sites=new Map(),history=[];
 for(const r of records(s)){
  const d=definition(r.sceneId),c=d.choices.find(c=>c.id===r.choiceId),result=current(s,r.siteId,api)?outcome(s,r):{status:r.observations.at(-1).status,summary:'Only the dated answer is available; no current local report is being claimed.'},text=`${d.title}: ${c.label}. ${result.summary}`;
  history.push({id:r.sceneId,sceneId:r.sceneId,role:r.role,siteId:r.siteId,siteName:earthSiteName(r.siteId,s),at:r.at,time:r.at,title:d.title,text,summary:result.summary,status:result.status,stance:r.stance});
  if(!sites.has(r.siteId))sites.set(r.siteId,{id:r.siteId,siteId:r.siteId,siteName:earthSiteName(r.siteId,s),current:current(s,r.siteId,api),description:'Dated correspondence with people and institutions whose lives continue here.',scenes:[],actions:[]});
 }
 if(!s.ending)for(const role of ROLES){const prior=last(s,role.id),d=SCENES.find(d=>d.role===role.id&&d.order===(prior?definition(prior.sceneId).order+1:1));if(!d)continue;
  const ready=available(s,d,api);if(!ready.ready)continue;const id=ready.identity.siteId;
  if(!sites.has(id))sites.set(id,{id,siteId:id,siteName:earthSiteName(id,s),current:true,description:role.description,scenes:[],actions:[]});
  const actions=d.choices.flatMap(c=>options(s,d,c,ready,api).map(o=>({action:'life-coexistence-lives-choose',payload:{sceneId:d.id,choiceId:c.id,optionId:o.key},label:o.key==='unavailable'?c.label:o.label?`${c.label}: ${o.label}`:c.label,ok:!o.reason,reason:o.reason,cost:o.cost,duration:o.duration,partnerCost:n(o.partnerCost),upkeep:n(o.upkeep),requiredUpkeep:n(o.upkeep)*o.duration,confirmation:o.confirmation||(o.family==='incorporation-release'?'Release the surviving people from forced custody here. Their continuing support and earlier forced treatment remain recorded.':''),consequence:c.mode==='boundary'?'Closes this shared-work offer; separate arrangements remain available.':c.mode==='watch'?'The next practical opening requires the same service to run and pay its upkeep.':'Commits the quoted native project under its existing owner.'})));
  const memories=records(s).filter(r=>r.role===d.role||d.link?.role===r.role||d.anyLink?.some(l=>l.role===r.role)).slice(-3).map(r=>`${definition(r.sceneId).title}: ${definition(r.sceneId).choices.find(c=>c.id===r.choiceId).label}. ${outcome(s,r).summary}`);
  sites.get(id).scenes.push({id:d.id,role:role.name,title:d.title,body:prose(s,d,ready.identity),speaker:ready.identity.name,identityStatus:ready.identity.status,ready:actions.some(a=>a.ok),reason:actions.some(a=>a.ok)?'':'These responses need the conditions shown below.',memories,consequences:'Useful work can change the next invitation. Earlier harm, ownership and personal boundaries remain.',actions});
 }
 return {visible:sites.size>0,sites:[...sites.values()],history};
}

function sourceValid(s,e){
 const max=(a,b)=>a<=n(b)+EPS,site=e.siteId;
 if(e.family==='service'){const j=(s.hungerServices?.jobs||[]).find(j=>j.id===e.id);return !!j&&j.siteId===site&&j.completedAt===e.at&&['service','interruption'].includes(e.kind)&&max(e.amount,j.processed)&&max(e.paid,j.paidUpkeep)&&e.amount>0&&e.paid>0&&['active','suspended','ended','lost'].includes(e.status)&&(!(e.kind==='interruption')||e.status!=='active');}
 if(e.family==='body'){const j=(s.lifeBody?.jobs||[]).find(j=>j.id===e.id);return !!j&&e.kind==='body'&&j.siteId===site&&j.status==='completed'&&j.finishedAt===e.at&&j.progress===e.amount&&j.cost===e.paid&&j.specializationId===e.status;}
 if(e.family==='regional'){const j=(s.regionalDevelopment?.projects||[]).find(j=>j.id===e.id);return !!j&&e.kind==='regional'&&j.siteId===site&&j.completedAt===e.at&&max(e.amount,j.serviceSeconds)&&max(e.paid,j.upkeepPaid)&&e.amount>0&&e.paid>0&&['active','suspended','destroyed','cancelled'].includes(e.status);}
 if(e.family==='city'){const c=(s.coexistenceCities?.cities||[]).find(c=>c.id===e.id);return !!c&&e.kind==='city'&&c.siteId===site&&c.openedAt===e.at&&max(e.amount,c.serviceSeconds)&&max(e.paid,c.upkeepPaid)&&e.amount>0&&e.paid>0&&['outside','embedded','deep'].includes(e.status);}
 if(e.family==='occupation'){const row=(s.coexistenceOccupation?.sites||[]).find(r=>r.siteId===site&&r.bindings?.some(j=>`${r.id}/${j.id}`===e.id)),j=row?.bindings?.find(j=>`${row.id}/${j.id}`===e.id);return !!j&&e.kind==='occupation'&&j.completedAt===e.at&&j.cost===e.amount&&max(e.paid,row.upkeepPaid)&&j.kind===e.status;}
 if(e.family==='loss'){const r=(s.lifeAccount?.receipts||[]).find(r=>receiptKey(r)===e.id);return !!r&&e.kind==='harm'&&r.siteId===site&&r.at===e.at&&r.people===e.amount&&r.outcome===e.status&&['consumed','conversion-death','destroyed'].includes(r.outcome)&&e.paid===0;}
 // Custody ends on native release or first completed evacuation, so its dated
 // address is the immutable incorporation source, never the batch's later home.
 if(e.family==='cohort'){const b=(s.hungerIncorporation?.batches||[]).find(b=>b.id===e.id),j=(s.hungerIncorporation?.jobs||[]).find(j=>j.id===b?.sourceJobId);return !!b&&!!j&&j.kind==='incorporate'&&j.status==='complete'&&j.coercive&&e.kind==='coercion'&&j.siteId===site&&b.completedAt===e.at&&e.amount<=j.count&&max(e.paid,b.paidUpkeep)&&['supported','suspended'].includes(e.status);}
 if(e.family==='cooperation'){const c=(s.humanAgendas?.contracts||[]).find(c=>c.id===e.id);return !!c&&e.kind==='cooperation'&&c.siteId===site&&c.cooperationAt===e.at&&max(e.amount,c.verifiedSeconds)&&max(e.paid,c.inspectionPaid)&&e.status==='cooperating';}
 if(e.family==='disclosure')return e.kind==='disclosure'&&e.status==='acknowledged'&&e.paid===0&&(s.earthObservers?.disclosures||[]).some(r=>r.id===e.id&&r.siteId===site&&r.time===e.at&&r.count===e.amount);
 if(e.family==='journey'){const j=(s.campaignResidents?.journeys||[]).find(j=>j.id===e.id);return !!j&&e.kind==='arrival'&&j.targetId===site&&j.startedAt===e.at&&e.amount>0&&max(e.amount,j.moved)&&e.paid===j.playerPaid+j.civicPaid&&e.paid>0&&['moving','blocked','completed','lost','cancelled'].includes(e.status);}
 if(e.family==='passage'){const p=(s.hungerMarine?.passages||[]).find(p=>p.id===e.id);return !!p&&e.kind==='passage'&&p.targetId===site&&p.deliveredAt===e.at&&p.initialFuel===e.amount&&p.initialCapital===e.paid&&['delivered','landed','used','unloaded'].includes(e.status);}
 if(e.family==='household'){const h=(s.evolutionSociety?.households||[]).find(h=>h.id==='water-house'),kind=e.kind==='handover'?'handover':'meet';return ['household','handover'].includes(e.kind)&&e.id===`water-house/${kind}`&&e.amount===1&&e.paid===0&&e.status==='recorded'&&h?.entries.some(r=>r.id===kind&&r.siteId===site&&r.time===e.at);}
 if(e.family==='habitat'){const a=(s.lifeWorld?.assets||[]).find(a=>(a.id||a.sourceJobId)===e.id);return !!a&&e.kind==='restoration'&&a.siteId===site&&(s.lifeWorld?.jobs||[]).find(j=>j.id===a.sourceJobId)?.endedAt===e.at&&max(e.amount,a.serviceSeconds)&&max(e.paid,a.upkeepPaid)&&e.amount>0&&e.paid>0&&['active','suspended','destroyed','retired'].includes(e.status);}
 return false;
}
export function restoreCoexistenceLives(raw,s){
 if(raw===undefined)return createCoexistenceLives(s);
 const fail=()=>{throw new Error('The recurring human correspondence is malformed.');},shape=(o,keys)=>{if(!o||typeof o!=='object'||Array.isArray(o)||Object.keys(o).length!==keys.length||keys.some(k=>!Object.hasOwn(o,k)))fail();},num=(v,min=0,max=MAX)=>{if(!Number.isFinite(v)||v<min||v>max)fail();},time=(v,min=0)=>num(v,min,now(s)),str=(v,max=300)=>{if(typeof v!=='string'||!v.length||v.length>max)fail();},place=id=>{if(!at(s,id))fail();};
 shape(raw,['version','createdAt','lastTickAt','records']);if(raw.version!==1||!Array.isArray(raw.records)||raw.records.length>SCENES.length)fail();time(raw.createdAt);time(raw.lastTickAt,raw.createdAt);
 const seen=new Set(),roleLast=new Map();let previousAt=raw.createdAt;
 for(const r of raw.records){
  shape(r,['sceneId','role','siteId','at','choiceId','stance','identity','proofRefs','receipt','observations']);const d=definition(r.sceneId),c=d?.choices.find(c=>c.id===r.choiceId),prior=roleLast.get(r.role);if(!d||!c||r.role!==d.role||r.stance!==c.stance||seen.has(r.sceneId)||d.order!==(prior?definition(prior.sceneId).order+1:1))fail();time(r.at,previousAt);previousAt=r.at;place(r.siteId);
  if(prior&&r.at<prior.at+d.minDelay-EPS||prior?.stance==='refusing'&&c.stance==='cooperative'&&d.order<6)fail();const linked=l=>raw.records.some(x=>x.role===l.role&&definition(x.sceneId)?.order>=l.order&&x.at<=r.at&&raw.records.indexOf(x)<raw.records.indexOf(r));if(d.link&&!linked(d.link)||d.anyLink&&!d.anyLink.some(linked))fail();
  const i=r.identity;shape(i,['kind','id','siteId','formedAt','originId']);if(i.siteId!==r.siteId)fail();place(i.originId);time(i.formedAt,0);if(i.formedAt>r.at)fail();
  if(i.kind==='observer'){const p=person(s,i.id);if(r.role!=='scientist'||i.id!=='anika-rao'||!p||p.formedAt!==i.formedAt||p.originId!==i.originId)fail();const addresses=[p.originId,p.siteId,...(p.entries||[]).map(e=>e.siteId),...(p.cohort?.moves||[]).map(e=>e.siteId),...(p.cohort?.archive?.arrivals||[]).filter(e=>e.firstAt<=r.at).map(e=>e.siteId)];if(!addresses.includes(i.siteId))fail();}
  else if(i.kind==='household'){const h=(s.evolutionSociety?.households||[]).find(h=>h.id===i.id);if(r.role!=='miri'||i.id!=='water-house'||!h||h.formedAt!==i.formedAt||h.originId!==i.originId||!h.entries.some(e=>e.id==='meet'&&e.time<=r.at)||![h.originId,h.siteId,...h.entries.map(e=>e.siteId)].includes(i.siteId))fail();}
  else if(i.kind==='collective'){if(r.role!=='dockworkers'||i.id!=='harbor-shifts'||i.siteId!=='coast'||i.originId!=='coast'||i.formedAt!==0)fail();}
  else if(i.kind==='arrived-collective'){const j=(s.campaignResidents?.journeys||[]).find(j=>j.id===i.id);if(r.role!=='survivors'||!j||j.sourceId!==i.originId||j.targetId!==i.siteId||j.startedAt!==i.formedAt||!(j.moved>0&&j.playerPaid+j.civicPaid>0))fail();}
  else if(i.kind==='institution'){if(i.formedAt!==0||!(r.role==='scientist'&&i.id==='station-contact-desk'&&i.siteId==='city'&&i.originId==='city'||r.role==='survivors'&&i.id==='independent-loss-register'&&i.siteId===i.originId))fail();}else fail();
  if(!Array.isArray(r.proofRefs)||!r.proofRefs.length||r.proofRefs.length>16)fail();const keys=new Set();for(const e of r.proofRefs){shape(e,['family','kind','id','siteId','at','amount','paid','status']);str(e.id);str(e.status);time(e.at,0);if(e.at>r.at)fail();place(e.siteId);num(e.amount);num(e.paid);if(e.siteId!==r.siteId&&!(e.family==='loss'&&e.siteId===i.originId)||!sourceValid(s,e))fail();const key=`${e.family}:${e.kind}:${e.id}:${e.siteId}`;if(keys.has(key))fail();keys.add(key);}
  if(!r.proofRefs.some(e=>d.kinds.includes(e.kind))||!newEvidence(r.proofRefs.filter(e=>d.kinds.includes(e.kind)),prior)||r.role==='miri'&&d.order>=4&&!r.proofRefs.some(e=>e.kind==='handover')||r.role==='survivors'&&!r.proofRefs.some(e=>e.kind==='harm'&&e.status==='consumed'))fail();
  const e=r.receipt;shape(e,['family','id','siteId','kind','startedAt','paid','baseline','target','index',...(e?.family==='watch'?['outputBaseline']:[])]);str(e.id);str(e.kind);if(e.siteId!==r.siteId||e.startedAt!==r.at)fail();for(const k of ['paid','baseline','target','index'])num(e[k]);
  if(e.family==='boundary'){if(c.mode!=='boundary'||e.id!==d.id||e.kind!==c.stance||e.paid||e.baseline||e.target||e.index)fail();}
  else if(e.family==='watch'){const j=(s.hungerServices?.jobs||[]).find(j=>j.id===e.id),def=HUNGER_SERVICES.find(d=>d.id===e.kind);num(e.outputBaseline);if(c.mode!=='watch'||!j||!def||j.kind!==e.kind||j.siteId!==r.siteId||j.startedAt>r.at||e.target!==REVIEW||e.paid!==0||e.baseline>j.serviceSeconds+EPS||e.index>j.paidUpkeep+EPS||e.outputBaseline>j.processed+EPS||e.index+EPS<e.baseline*def.upkeep||e.outputBaseline>e.baseline*def.rate+EPS)fail();}
  else if(c.mode!=='native')fail();
  else if(e.family==='city-promise'){const city=(s.coexistenceCities?.cities||[]).find(c=>c.id===e.id),p=city?.promises.find(p=>p.id===e.kind);if(c.semantic!=='city-promise'||!p||city.siteId!==r.siteId||p.kind!==c.kind||p.madeAt!==r.at||p.paid!==e.paid||e.baseline||e.target||e.index)fail();}
  else if(e.family==='city-repair'){const city=(s.coexistenceCities?.cities||[]).find(c=>c.id===e.id),p=city?.repairs[e.index];if(c.semantic!=='city-repair'||!p||city.siteId!==r.siteId||p.startedAt!==r.at||p.cost!==e.paid||p.duration!==e.target||e.kind!==c.kind||e.baseline||!Number.isSafeInteger(e.index))fail();}
  else if(e.family==='occupation-binding'){const row=(s.coexistenceOccupation?.sites||[]).find(r=>r.bindings?.some(b=>`${r.id}/${b.id}`===e.id)),b=row?.bindings.find(b=>`${row.id}/${b.id}`===e.id);if(c.semantic!=='occupation'||!b||row.siteId!==r.siteId||b.startedAt!==r.at||b.cost!==e.paid||b.duration!==e.target||b.kind!==e.kind||e.kind!==c.kind||e.baseline||e.index)fail();}
  else if(e.family==='service'){const j=(s.hungerServices?.jobs||[]).find(j=>j.id===e.id);if(c.semantic!=='fund-service'||!j||j.siteId!==r.siteId||j.kind!==c.kind||e.kind!==j.kind||j.startedAt!==r.at||j.cost!==e.paid||e.baseline||e.target||e.index)fail();}
  else if(e.family==='institution'){const j=(s.institutions?.projects||[]).find(j=>j.id===e.id);if(c.semantic!=='institution'||!j||j.siteId!==r.siteId||j.kind!==c.kind||e.kind!==j.kind||j.startedAt!==r.at||j.paid.player!==e.paid||e.target!==(j.plannedPopulation||0)||e.baseline||e.index)fail();}
  else if(e.family==='community'){const a=(s.hungerCommunities?.arcs||[]).find(a=>a.id===e.id),q=a?.choices[e.index],kind={'fund-civic-backup':'backup','publish-inspection':'publish'}[c.semantic];if(!a||a.siteId!==r.siteId||!Number.isSafeInteger(e.index)||q?.choice!==kind||e.kind!==kind||q.at!==r.at||q.cost!==e.paid||e.baseline>a.observed+EPS||e.target)fail();}
  else if(e.family==='quota'){const q=s.hungerSovereignty?.tributes?.[r.siteId];if(c.semantic!=='relieve-quota'||e.kind!==c.semantic||e.id!==r.siteId||!q||e.paid||e.baseline<=e.target||e.index>q.forgiven+EPS||e.baseline-e.target>e.index+EPS)fail();}
  else if(e.family==='incorporation-release'){const b=(s.hungerIncorporation?.batches||[]).find(b=>b.id===e.id);if(c.semantic!=='release-living-custody'||!b||b.releaseSiteId!==r.siteId||b.releasedAt!==r.at||e.kind!=='release'||e.paid||e.target<=0||e.baseline||e.index)fail();}
  else fail();
  if(!Array.isArray(r.observations)||!r.observations.length||r.observations.length>8)fail();let observedAt=r.at;for(const o of r.observations){shape(o,['at','status']);time(o.at,observedAt);observedAt=o.at;if(!['declined','waiting','fulfilled','interrupted','failed','unverified'].includes(o.status))fail();if(e.family==='watch'&&o.status==='fulfilled'){const j=s.hungerServices.jobs.find(j=>j.id===e.id),def=HUNGER_SERVICES.find(d=>d.id===e.kind);if(j.serviceSeconds+EPS<e.baseline+REVIEW||j.paidUpkeep+EPS<e.index+def.upkeep*REVIEW||j.processed<=e.outputBaseline)fail();}if(e.family==='boundary'&&o.status!=='declined'||e.family!=='boundary'&&o.status==='declined'||e.family==='watch'&&o.status==='fulfilled'&&o.at<r.at+REVIEW-EPS)fail();}if(r.observations[0].at!==r.at)fail();
  seen.add(r.sceneId);roleLast.set(r.role,r);
 }
 return structuredClone(raw);
}
