import { humanFrontCanSpend, humanFrontAlarm } from './sustainable-human-front.js';
import { humanTheaterDoctrine } from './campaign-strategy.js';
import { LIVING_PLANET_TERMS } from './living-planet-content.js';
import { HUMAN_AGENDA_ACTORS as ACTORS } from './human-agendas-content.js';
import { institutionRefugeCapacity, institutionProjectTerms, institutionOperatingSupply } from './institutions.js';
import { livingConflictLinkReason } from './living-conflict-links.js';
import { PLANETARY_RESPONSE_RULES as R, PLANETARY_RESPONSE_CONCERNS as CONCERNS, PLANETARY_RESPONSE_OBJECTIVES as OBJECTIVES } from './planetary-response-network-content.js';
const rows=x=>Array.isArray(x)?x:[],now=s=>s.elapsed||0,at=(s,id)=>rows(s.sites).find(t=>t.id===id),bank=(s,id)=>s.campaign?.factions?.[id],native=(s,id)=>rows(s.humanAgendas?.plans).find(p=>p.id===id),project=(s,id)=>rows(s.institutions?.projects).find(p=>p.id===id),evidence=(s,id)=>rows(s.humanAgendas?.evidence).find(e=>e.id===id);
const observed=e=>e.series?.lastObservedAt??e.observedAt,active=p=>['preparing','ready','committed'].includes(p?.status),num=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0;
const no=reason=>({ok:false,reason,message:reason}),yes=(extra={})=>({ok:true,reason:'',...extra});
const office=(s,actorId)=>rows(s.sites).some(t=>t.owner===actorId&&t.population>0&&t.industry>0&&t.administration!=='rule'&&!t.ruined&&!rows(s.forces?.occupations).some(o=>o.siteId===t.id));
const civic=(s,id,actorId)=>{const t=at(s,id);return !!t&&t.owner===actorId&&t.population>0&&t.industry>0&&t.administration!=='rule'&&!t.ruined&&!rows(s.forces?.occupations).some(o=>o.siteId===id);};
const permitted=(s,a,b,sourceId,targetId)=>a===b||rows(s.humanCoalitions?.coalitions).some(c=>c.status==='active'&&c.members.includes(a)&&c.members.includes(b)&&c.scopeSiteIds.includes(sourceId)&&c.scopeSiteIds.includes(targetId));
const channel=(s,a,b)=>{const x=at(s,a),y=at(s,b);return !!x&&!!y&&civic(s,a,x.owner)&&civic(s,b,y.owner)&&x.neighbors.includes(b)&&y.neighbors.includes(a)&&!x.organs?.veil&&!y.organs?.veil&&!livingConflictLinkReason(s,a,b)&&permitted(s,x.owner,y.owner,a,b);};
const fresh=(s,r)=>now(s)-r.observedAt<R.staleAfter;
const reportMagnitude=(s,r)=>{const e=evidence(s,r?.evidenceId);if(!e)return null;if(!e.series)return e.amount||0;return observed(e)===r.observedAt&&e.series.lastWitnessId===r.witnessId?(e.amount||0):null;};
const report=(s,id)=>s.planetaryResponseNetwork?.reports.find(r=>r.id===id);
const pay=(s,id,cost)=>{bank(s,id).biomass-=cost;bank(s,id).spent+=cost;};
export function createPlanetaryResponseNetwork(s={}){return {version:2,archive:emptyArchive(),createdAt:now(s),lastTickAt:now(s),nextReviewAt:now(s)+R.cadence,serial:0,baseline:rows(s.humanAgendas?.evidence).map(e=>({id:e.id,at:observed(e)})),reports:[],commitments:[],links:[],actors:Object.keys(ACTORS).map(actorId=>({actorId,mode:'responsive',objective:'conserve',changedAt:now(s),quietSince:null,failures:0})),history:[]};}
function log(s,kind,actorId,siteId,text){const m=s.planetaryResponseNetwork;m.history.push({at:now(s),kind,actorId,siteId,text});m.history=m.history.slice(-80);}
const emptyArchive=()=>({reports:0,commitments:0,links:0,spent:0});
const liveReplacement=(s,c)=>c.kind==='alternative'&&rows(s.contestedFreight?.markets).some(m=>m.status!=='ended'&&m.civicId===c.actorId&&m.siteId===c.sourceId)&&!!project(s,native(s,c.nativeId)?.resultId);
/** Only stale, unreferenced knowledge can retire. A traveling report pins its
 * full parent chain and paid dispatch, and live replacements pin their source. */
export function compactPlanetaryResponseNetwork(s){
 const m=s.planetaryResponseNetwork;if(!m)return;
 if(m.version===1){m.version=2;m.archive=emptyArchive();}
 if(m.reports.length<=128&&m.commitments.length<=32&&m.links.length<=8)return;
 const keepReports=new Set(m.reports.filter(r=>fresh(s,r)).map(r=>r.id));
 const keepCommitments=new Set(m.commitments.filter(c=>c.status==='active'||liveReplacement(s,c)).map(c=>c.id));
 for(const c of m.commitments.filter(c=>c.status!=='active').slice(-32))keepCommitments.add(c.id);
 // Investigations are needed to authenticate onward sharing of fresh reports.
 for(const c of m.commitments)if(c.kind==='inspect'&&m.reports.some(r=>fresh(s,r)&&r.actorId===c.actorId&&r.evidenceId===native(s,c.nativeId)?.evidenceId))keepCommitments.add(c.id);
 const reportById=new Map(m.reports.map(r=>[r.id,r])),commitById=new Map(m.commitments.map(c=>[c.id,c]));
 // Standing strategic concerns need their latest delivered restoration proof;
 // retiring it would resurrect an already resolved invasion alarm.
 for(const c of rows(s.humanAgendas?.front?.standing)){const repair=m.reports.filter(r=>r.actorId===c.actorId&&r.siteId===c.siteId&&r.kind==='working-cooperation'&&r.observedAt>c.confirmedAt).sort((a,b)=>b.observedAt-a.observedAt)[0];if(repair)keepReports.add(repair.id);}
 const queue=[...keepReports];
 const pin=id=>{if(id&&!keepReports.has(id)){keepReports.add(id);queue.push(id);}};
 for(const id of keepCommitments){const c=commitById.get(id);if(c.kind==='share'){pin(c.reportId);for(const r of m.reports)if(r.viaId===c.id)pin(r.id);}else{const n=native(s,c.nativeId);for(const r of m.reports)if(r.actorId===c.actorId&&r.evidenceId===n?.evidenceId&&!r.parentId&&r.receivedAt<=c.startedAt)pin(r.id);}}
 for(let i=0;i<queue.length;i++){const r=reportById.get(queue[i]);if(r?.parentId){pin(r.parentId);keepCommitments.add(r.viaId);}}
 const removed=m.commitments.filter(c=>!keepCommitments.has(c.id));
 m.archive.commitments+=removed.length;m.archive.spent+=removed.reduce((n,c)=>n+c.cost,0);
 m.commitments=m.commitments.filter(c=>keepCommitments.has(c.id));
 m.archive.reports+=m.reports.filter(r=>!keepReports.has(r.id)).length;m.reports=m.reports.filter(r=>keepReports.has(r.id));
 const finished=m.links.filter(l=>![project(s,l.projectId),project(s,l.otherProjectId)].some(p=>p?.status==='building'));
 const removedLinks=new Set(finished.slice(0,Math.max(0,finished.length-8)).map(l=>l.id));
 for(const l of m.links)if(removedLinks.has(l.id)){m.archive.links++;m.archive.spent+=l.cost;}
 m.links=m.links.filter(l=>!removedLinks.has(l.id));
}
const incomingReports=m=>m.commitments.filter(c=>c.kind==='share'&&c.status==='active').length;
function localReports(s){const m=s.planetaryResponseNetwork;for(const e of rows(s.humanAgendas?.evidence)){
 if(now(s)-observed(e)>=R.staleAfter||!CONCERNS[e.kind]||!ACTORS[e.actorId]||!office(s,e.actorId)||observed(e)<m.createdAt||m.baseline.some(b=>b.id===e.id&&b.at>=observed(e)))continue;
 if(m.reports.some(r=>r.actorId===e.actorId&&r.evidenceId===e.id&&r.observedAt===observed(e))||m.reports.length+incomingReports(m)>=R.reports)continue;
 m.reports.push({id:`response-${++m.serial}`,actorId:e.actorId,evidenceId:e.id,siteId:e.siteId,witnessId:e.witnessId,observedAt:observed(e),receivedAt:now(s),kind:e.kind,people:e.people||0,amount:e.series?0:(e.amount||0),parentId:null,viaId:null});
 }}
function objective(r,s){if(!r)return 'conserve';if(['support-broken','support-withdrawn','working-cooperation','support-kept'].includes(r.kind))return 'cooperation';if(r.kind==='custody'||at(s,r.siteId)?.administration==='rule')return 'dominion';if(r.kind==='displacement')return 'departure';return 'predator';}
function reconcile(s){const m=s.planetaryResponseNetwork;for(const c of m.commitments){if(c.status!=='active')continue;
 if(c.kind==='share'){
  if(!channel(s,c.sourceId,c.targetId)){c.status='failed';c.endedAt=now(s);c.reason='The permitted report channel failed; no distant casualty or arrival is inferred.';continue;}
  if(now(s)<c.startedAt+c.duration)continue;const original=report(s,c.reportId);if(!original){c.status='failed';c.endedAt=now(s);c.reason='The source report is unavailable.';continue;}if(m.reports.length>=R.reports){c.reason='Delivery is held until stale unreferenced reports retire; the paid dispatch remains in transit.';continue;}
  m.reports.push({...original,id:`response-${++m.serial}`,actorId:c.targetActorId,receivedAt:now(s),parentId:original.id,viaId:c.id});c.status='completed';c.endedAt=now(s);log(s,'report',c.targetActorId,original.siteId,'A paid neighboring channel delivered a dated report, not a new observation.');
 }else{const p=native(s,c.nativeId);if(!p||!active(p)){c.status=p?.status==='completed'?'completed':'failed';c.endedAt=now(s);c.reason=p?.reason||'The native commitment is unavailable.';if(c.status==='failed')m.actors.find(a=>a.actorId===c.actorId).failures++;}}
 }}
export function planetaryResponsePlanPreference(s,actorId,api={}){
 const m=s.planetaryResponseNetwork;if(!m)return null;
 if(m.commitments.some(c=>c.actorId===actorId&&c.status==='active'))return {kinds:[]};
 // A full or unaffordable network does not own an idle actor's planning slot.
 if(m.commitments.length>=R.commitments)return null;
 const local=m.reports.filter(r=>r.actorId===actorId&&!r.parentId&&fresh(s,r));
 const waiting=rows(s.humanAgendas?.evidence).some(e=>e.actorId===actorId&&CONCERNS[e.kind]&&observed(e)>=m.createdAt&&now(s)-observed(e)<R.staleAfter&&!m.baseline.some(b=>b.id===e.id&&b.at>=observed(e))&&!m.reports.some(r=>r.actorId===actorId&&r.evidenceId===e.id&&r.observedAt===observed(e)));
 if(waiting&&m.reports.length+incomingReports(m)<R.reports)return {kinds:[]};
 if(!local.length)return null;
 if(typeof api.humanAgendaPlanQuote!=='function')return {kinds:[]};
 for(const r of local)for(const kind of ['inspect','alternative','evacuate','protect','reclaim'])if(planetaryResponseNetworkActionQuote(s,'planetary-response-fund',{actorId,siteId:r.siteId,evidenceId:r.evidenceId,kind},api)?.ok)return {kinds:[]};
 return null;
}
export function planetaryResponseNetworkActionQuote(s,action,p={},api={}){
 if(typeof action!=='string'||!action.startsWith('planetary-response-'))return null;
 const m=s.planetaryResponseNetwork;if(!m||s.ending)return no('The live response network is unavailable.');
 if(!ACTORS[p.actorId]||!bank(s,p.actorId)||!office(s,p.actorId))return no('A surviving independent institution must own this decision. Unified tissue has no independent government.');
 if(action==='planetary-response-conserve')return yes({cost:0});
 if(action==='planetary-response-fund'){
  const r=m.reports.find(r=>r.actorId===p.actorId&&r.siteId===p.siteId&&r.evidenceId===p.evidenceId&&!r.parentId&&fresh(s,r));
  if(!r)return no('Fund work only from this actor’s current local witnessed evidence; a distant report is not local access.');
  if(!['inspect','alternative','evacuate','protect','reclaim'].includes(p.kind))return no('Choose a finite native response.');
  if(m.commitments.length>=R.commitments||m.commitments.some(c=>c.actorId===p.actorId&&c.kind!=='share'&&c.status==='active'))return no('Finish this institution’s existing commitment first.');
  if(typeof api.humanAgendaPlanQuote!=='function'||typeof api.humanAgendasAction!=='function')return no('The authoritative paid planning owner is unavailable.');
  return api.humanAgendaPlanQuote(s,p,api);
 }
 if(action==='planetary-response-share'){
  const r=report(s,p.reportId);if(!r||r.actorId!==p.actorId||!fresh(s,r))return no('Choose this actor’s current dated report.');
  const inspected=rows(s.humanAgendas?.plans).some(n=>n.actorId===p.actorId&&n.kind==='inspect'&&n.status==='completed'&&n.cost>0&&n.evidenceId===r.evidenceId&&n.startedAt>=r.observedAt);
  if(!inspected&&!r.parentId)return no('Finish the actual paid investigation before forwarding its report.');
  if(!ACTORS[p.targetActorId]||p.targetActorId===p.actorId||!civic(s,p.sourceId,p.actorId)||!civic(s,p.targetId,p.targetActorId)||!channel(s,p.sourceId,p.targetId))return no('Reports need neighboring functioning civic channels with current mutual permission.');
  if(m.commitments.filter(c=>c.actorId===p.actorId&&c.status==='active').length>=2)return no('This actor already has its bounded local work and report commitments.');
  if(m.reports.some(x=>x.actorId===p.targetActorId&&x.evidenceId===r.evidenceId&&x.observedAt===r.observedAt)||m.commitments.some(c=>c.kind==='share'&&c.reportId===r.id&&c.targetActorId===p.targetActorId)||m.commitments.length>=R.commitments||m.reports.length+incomingReports(m)>=R.reports)return no('This exact report is already assigned or the bounded register is full.');
  if(!humanFrontCanSpend(s,p.actorId,R.shareCost))return no('Retain operating and promised deployment reserves before forwarding another detailed report.');
  if(bank(s,p.actorId).biomass<R.shareCost)return no('The sending institution cannot pay its actual report channel.');return yes({cost:R.shareCost,duration:R.shareDuration});
 }
 if(action==='planetary-response-freight'){
  const a=project(s,p.projectId),b=project(s,p.otherProjectId),source=at(s,p.sourceId);
  if(p.actorId!=='combine'||!civic(s,p.sourceId,'combine')||source.industry<2||!a||!b||a.id===b.id||[a,b].some(x=>x.status!=='building'||!(x.paid.institution>0)||!channel(s,p.sourceId,x.siteId)))return no('Choose two actual paid neighboring construction commitments served by a functioning consenting industrial source.');
  if(m.links.length>=R.links||m.links.some(l=>[l.projectId,l.otherProjectId].some(id=>[a.id,b.id].includes(id))))return no('A project cannot reserve the same freight work twice.');
  if(!humanFrontCanSpend(s,'combine',R.freightCost))return no('Retain the industrial operating reserve before opening another freight commitment.');
  if(bank(s,'combine').biomass<R.freightCost)return no('The Industrial councils must fund the finite dispatch work.');return yes({cost:R.freightCost,duration:Math.max(institutionProjectTerms(a).duration-a.progress,institutionProjectTerms(b).duration-b.progress),sourceId:source.id});
 }
 return no('Unknown response decision.');
}
export function planetaryResponseNetworkAction(s,action,p={},api={}){const q=planetaryResponseNetworkActionQuote(s,action,p,api);if(q===null||!q.ok)return q;const m=s.planetaryResponseNetwork;
 if(action==='planetary-response-conserve'){const a=m.actors.find(a=>a.actorId===p.actorId);a.mode=a.mode==='conserve'?'responsive':'conserve';return yes({message:a.mode==='conserve'?'New planning is paused; paid commitments continue.':'Affordable local planning may resume.'});}
 if(action==='planetary-response-fund'){const result=api.humanAgendasAction(s,'life-human-plan-start',p,api);if(!result?.ok)return result;const n=native(s,result.planId);m.commitments.push({id:`response-${++m.serial}`,actorId:p.actorId,kind:p.kind,siteId:p.siteId,sourceId:n.sourceId,targetId:n.targetId,targetActorId:null,reportId:null,nativeId:n.id,cost:n.cost,duration:n.duration,startedAt:now(s),endedAt:null,status:'active',reason:''});return {...result,id:m.commitments.at(-1).id};}
 pay(s,p.actorId,q.cost);
 if(action==='planetary-response-share'){const r=report(s,p.reportId);const c={id:`response-${++m.serial}`,actorId:p.actorId,kind:'share',siteId:r.siteId,sourceId:p.sourceId,targetId:p.targetId,targetActorId:p.targetActorId,reportId:r.id,nativeId:null,cost:q.cost,duration:q.duration,startedAt:now(s),endedAt:null,status:'active',reason:''};m.commitments.push(c);return yes({id:c.id,cost:q.cost,duration:q.duration,message:'The paid report is in transit. No distant knowledge is granted before delivery.'});}
 const l={id:`response-${++m.serial}`,actorId:'combine',sourceId:p.sourceId,projectId:p.projectId,otherProjectId:p.otherProjectId,cost:q.cost,startedAt:now(s)};m.links.push(l);log(s,'allocation','combine',project(s,p.projectId).siteId,'Industrial dispatch assigns the shared paid work lane to the replacement first. The other named project waits; no additional production is created.');return yes({id:l.id,cost:q.cost,message:'The actual shared work lane now prioritizes the replacement; the other named project waits.'});
}
/** Only explicitly contracted project pairs share this industrial work lane.
 * A lane never accelerates native work above its original rate. */
export function planetaryResponseProjectWork(s,p){const l=s.planetaryResponseNetwork?.links.find(l=>[l.projectId,l.otherProjectId].includes(p.id));if(!l)return 1;const first=project(s,l.projectId),other=project(s,l.otherProjectId);if(!civic(s,l.sourceId,'combine')||at(s,l.sourceId).industry<2||!channel(s,l.sourceId,p.siteId))return 0;return p.id===other?.id&&first?.status==='building'?0:1;}
export function planetaryResponseStrategy(s,actorId,base){const a=s.planetaryResponseNetwork?.actors.find(a=>a.actorId===actorId);if(!a||a.objective==='conserve'||!base)return base;const p=rows(s.planetaryResponseNetwork.commitments).find(c=>c.actorId===actorId&&['protect','reclaim'].includes(c.kind)&&c.status==='active');if(!p)return base;return {...base,kind:a.objective==='dominion'&&p.kind==='reclaim'&&a.failures<2?'secure':'defend',sourceId:p.sourceId,targetId:p.targetId,desiredGroups:Math.min(base.desiredGroups||1,a.failures>=2?1:ACTORS[actorId].groups),support:Math.min(base.support||ACTORS[actorId].support,ACTORS[actorId].support),withdrawAt:Math.max(base.withdrawAt||0,ACTORS[actorId].withdrawAt),purpose:OBJECTIVES[a.objective]};}
/** Concrete local exposures, not a global anger score or biomass threshold. */
export function planetaryResponseAssessment(s,r,api={},f={}){const t=at(s,r?.siteId),current=!!r&&fresh(s,r),dependencies=rows(api.livingBodyNetworkDependencies?.(s,f)).filter(e=>e.targetId===r?.siteId),demand=dependencies.reduce((n,e)=>n+Math.max(0,e.demand||0),0),delivered=dependencies.reduce((n,e)=>n+Math.max(0,e.delivered||0),0),affectedShare=current&&t?Math.min(1,(r.people||0)/Math.max(1,(t.population||0)+(r.people||0))):null;
 const replacements=rows(s.institutions?.projects).filter(p=>p.siteId===r?.siteId&&p.actorId===r?.actorId),working=replacements.filter(p=>institutionOperatingSupply(s,p)>0),replacementTime=Math.max(0,...replacements.filter(p=>p.status==='building').map(p=>institutionProjectTerms(p).duration-p.progress));
 const magnitude=reportMagnitude(s,r);
 const irreversible=current&&['death','devouring','ecological'].includes(r.kind),identity=current&&['custody','conversion'].includes(r.kind),shortfall=demand>0?Math.max(0,1-delivered/demand):0;
 return {magnitudeKnown:magnitude!==null,observedMagnitude:magnitude,knowledge:!r?'unknown':current?'current':'stale',affectedShare,irreversibleObserved:irreversible,voluntaryIdentity:r?.kind==='conversion',identityExposure:identity,dependencyShortfall:shortfall,workingAlternatives:working.length,replacementTime,localReserve:current?Math.max(0,t?.biomass||0):null,concern:CONCERNS[r?.kind]||'No current local evidence',needsProtection:current&&(r.kind==='military-threat'||identity||irreversible&&(affectedShare>=.01||magnitude>=.2)||shortfall>=.25)};
}
export function planetaryResponseNetworkTick(s,f={},dt=0,api={}){const m=s.planetaryResponseNetwork;if(!m||s.ending||!num(dt)||dt<=0||now(s)<=m.lastTickAt)return;m.lastTickAt=now(s);if(now(s)<m.nextReviewAt)return;m.nextReviewAt=now(s)+R.cadence;compactPlanetaryResponseNetwork(s);reconcile(s);localReports(s);
 for(const a of m.actors){if(!office(s,a.actorId))continue;const r=m.reports.filter(r=>r.actorId===a.actorId&&fresh(s,r)).at(-1),desired=r?objective(r,s):humanFrontAlarm(s,a.actorId).level?'predator':'conserve';if(desired==='conserve'){a.quietSince??=now(s);if(now(s)-a.quietSince>=R.releaseAfter)a.objective='conserve';continue;}a.quietSince=null;if(a.objective!==desired&&now(s)-a.changedAt>=R.cadence){a.objective=desired;a.changedAt=now(s);}if(a.mode==='conserve'||!r||r.parentId||m.commitments.some(c=>c.actorId===a.actorId&&c.status==='active'))continue;
 const completed=kind=>rows(s.humanAgendas?.plans).some(p=>p.actorId===a.actorId&&p.siteId===r.siteId&&p.kind===kind&&p.evidenceId===r.evidenceId)||rows(s.humanAgendas?.planArchive).some(p=>p.evidenceId===r.evidenceId&&Object.hasOwn(p.outcomes,kind));
 const exposure=planetaryResponseAssessment(s,r,api,f);
 const regional=humanTheaterDoctrine(s,r.siteId).priorities.map(k=>({evacuation:'evacuate',protection:'protect',interdict:'protect',clearance:'protect',strike:'protect'}[k]));
 const kinds=!completed('inspect')?['inspect']:desired==='cooperation'?['alternative','protect']:desired==='dominion'?['evacuate','reclaim','alternative','protect']:a.actorId==='cities'?['evacuate','alternative','protect']:a.actorId==='combine'?['alternative','protect']:[...new Set([...regional,'protect','alternative'])];
 for(const kind of kinds){if(completed(kind)||['protect','reclaim'].includes(kind)&&!exposure.needsProtection)continue;const p={actorId:a.actorId,siteId:r.siteId,evidenceId:r.evidenceId,kind};if(planetaryResponseNetworkActionQuote(s,'planetary-response-fund',p,api)?.ok){planetaryResponseNetworkAction(s,'planetary-response-fund',p,api);break;}}
 }
 // Observed independent institutions also choose their own bounded channels.
 // The same quotes/native payers apply; no player instruction or extra budget.
 for(const a of m.actors){if(a.mode!=='responsive'||!office(s,a.actorId)||!m.reports.some(r=>r.actorId===a.actorId&&fresh(s,r)))continue;
  const option=responseLinkedCandidates(s,a.actorId,api).find(o=>o.action.type==='planetary-response-share'||o.action.type==='planetary-response-freight'&&rows(s.humanAgendas?.plans).some(p=>p.kind==='alternative'&&p.resultId===o.action.projectId));
  if(option){const {type,...p}=option.action;planetaryResponseNetworkAction(s,type,p,api);}
 }
}
export function planetaryResponseNetworkGraph(s,f={},api={}){const nodes=rows(s.sites).filter(t=>t.discovered&&api.nativeTargetVisible?.(s,t.id)===true).slice(0,R.nodes).map(t=>({id:t.id,name:t.name,actorId:t.owner,population:t.population,foodNeedKgPerDay:t.population*LIVING_PLANET_TERMS.foodKgPerResidentDay,admittedPopulation:rows(s.humanCoalitions?.admissions).filter(a=>a.targetId===t.id).reduce((n,a)=>n+a.moved,0),reservedRefugePlaces:rows(s.humanCoalitions?.admissions).filter(a=>a.targetId===t.id).reduce((n,a)=>n+(a.status==='active'?a.quota:a.moved),0),independent:!!bank(s,t.owner)&&t.population>0&&t.administration!=='rule',refugeCapacity:rows(s.institutions?.projects).filter(p=>p.siteId===t.id).reduce((n,p)=>n+institutionRefugeCapacity(s,p),0)})),ids=new Set(nodes.map(n=>n.id)),edges=[];const add=e=>{if(edges.length<R.edges&&ids.has(e.sourceId)&&ids.has(e.targetId))edges.push(e);};
 for(const e of rows(api.livingBodyNetworkDependencies?.(s,f)))add({...e,owner:'living-body'});
 for(const a of rows(s.contestedFreight?.agreements))add({id:a.id,sourceId:a.siteId,targetId:a.targetId,kind:'food',functioning:a.status==='active',delivered:a.delivered||0,demand:a.rate||0,owner:'contested-freight'});
 for(const j of rows(s.humanCoalitionLogistics?.shipments))add({id:j.id,sourceId:j.sourceId,targetId:j.targetId,kind:j.kind==='passengers'?'refuge':'food',functioning:['travelling','arrived'].includes(j.status),delivered:j.delivered||0,demand:j.initialCargo||j.passengers||0,owner:'human-coalition-logistics'});
 for(const a of rows(s.humanCoalitions?.admissions))add({id:a.id,sourceId:a.sourceId,targetId:a.targetId,kind:'refuge',functioning:a.status==='active',delivered:a.moved,demand:a.quota,owner:'human-coalitions'});
 for(const l of rows(s.planetaryResponseNetwork?.links))for(const id of [l.projectId,l.otherProjectId]){const p=project(s,id);if(p)add({id:`${l.id}:${id}`,sourceId:l.sourceId,targetId:p.siteId,kind:'industrial',functioning:planetaryResponseProjectWork(s,p)>0,delivered:p.progress,demand:institutionProjectTerms(p).duration,owner:'institutions'});}
 for(const c of rows(s.planetaryResponseNetwork?.commitments).filter(c=>c.kind==='share'))add({id:c.id,sourceId:c.sourceId,targetId:c.targetId,kind:'communication',functioning:channel(s,c.sourceId,c.targetId),delivered:c.status==='completed'?1:0,demand:1,owner:'planetary-response'});
 for(const o of rows(s.forces?.operations))add({id:o.id,sourceId:o.sourceId,targetId:o.targetId,kind:'military',functioning:['moving','holding','fighting'].includes(o.status),delivered:0,demand:o.initialSupport||0,owner:'forces'});
 return {nodes:nodes.map(n=>({...n,spareAdmittedHousing:Math.max(0,n.refugeCapacity-n.reservedRefugePlaces)})),edges};}
// Actor-to-actor channels use native permission, not the organism's fog.
// Player projections separately require every exposed route and report origin.
const playerVisible=(s,id,api)=>!!at(s,id)?.discovered&&api.nativeTargetVisible?.(s,id)===true;
function playerReportVisible(s,r,api){const visited=new Set();while(r){if(visited.has(r.id)||!playerVisible(s,r.siteId,api)||!playerVisible(s,r.witnessId,api))return false;visited.add(r.id);if(!r.parentId)return true;const c=s.planetaryResponseNetwork.commitments.find(c=>c.id===r.viaId);if(!c||!playerVisible(s,c.sourceId,api)||!playerVisible(s,c.targetId,api))return false;r=report(s,r.parentId);}return false;}
function responseLinkedOptions(s,actorId,api){return responseLinkedCandidates(s,actorId,api).filter(o=>{const p=o.action;return [p.sourceId,p.targetId,project(s,p.projectId)?.siteId,project(s,p.otherProjectId)?.siteId].filter(Boolean).every(id=>playerVisible(s,id,api))&&(!p.reportId||playerReportVisible(s,report(s,p.reportId),api));});}
export function planetaryResponseNetworkView(s,api={},f={}){const m=s.planetaryResponseNetwork;if(!m)return {actors:[],graph:{nodes:[],edges:[]},evidence:[],commitments:[]};const visible=id=>at(s,id)?.discovered&&api.nativeTargetVisible?.(s,id)===true;
 return {graph:planetaryResponseNetworkGraph(s,f,api),evidence:m.reports.filter(r=>playerReportVisible(s,r,api)).map(r=>({...r,magnitudeKnown:reportMagnitude(s,r)!==null,observedMagnitude:reportMagnitude(s,r),knowledge:fresh(s,r)?'current':'stale',concern:CONCERNS[r.kind],casualties:['death','devouring'].includes(r.kind)?r.people:0,predictedRisk:r.kind==='military-threat',scope:[r.siteId]})),actors:m.actors.filter(a=>office(s,a.actorId)).map(a=>{const r=m.reports.filter(r=>r.actorId===a.actorId&&playerReportVisible(s,r,api)&&!r.parentId&&fresh(s,r)).at(-1);const options=[{label:a.mode==='conserve'?'Resume local planning':'Conserve resources',action:{type:'planetary-response-conserve',actorId:a.actorId},disabledReason:''}];if(r)for(const kind of ['inspect','alternative','evacuate','protect','reclaim']){const p={actorId:a.actorId,siteId:r.siteId,evidenceId:r.evidenceId,kind};const q=planetaryResponseNetworkActionQuote(s,'planetary-response-fund',p,api);options.push({crisisIds:kind==='evacuate'?['refuge-dependency']:kind==='protect'?['contained-alliance']:kind==='reclaim'?['country-ruler']:['front-overrun'],label:{inspect:'Fund local investigation',alternative:'Fund independent replacement',evacuate:'Fund a safe departure',protect:'Protect the supplied route',reclaim:'Prepare supplied reclamation'}[kind],action:{type:'planetary-response-fund',...p},disabledReason:q.reason||'',cost:q.cost||0,duration:q.duration||0});}options.push(...responseLinkedOptions(s,a.actorId,api));return {...a,exposure:r?planetaryResponseAssessment(s,r,api,f):null,name:ACTORS[a.actorId].name,objectiveLabel:OBJECTIVES[a.objective],knowledge:r?'current local report':'unknown or received reports only',agency:'external-autonomous',options:options.map(o=>({...o,developmentOnly:true}))};}),nativeCommitments:rows(s.humanAgendas?.plans).filter(p=>[p.siteId,p.sourceId,p.targetId].filter(Boolean).every(visible)&&m.reports.some(r=>r.actorId===p.actorId&&r.evidenceId===p.evidenceId&&playerReportVisible(s,r,api))).slice(-R.commitments).map(p=>({...p,owner:'human-agendas',agency:'external-autonomous'})),commitments:m.commitments.filter(c=>[c.siteId,c.sourceId,c.targetId].filter(Boolean).every(visible)&&(!c.reportId||playerReportVisible(s,report(s,c.reportId),api))).map(c=>({...c,nativeResult:c.nativeId?native(s,c.nativeId)?.resultId||null:null})),history:m.history.filter(h=>visible(h.siteId)&&(h.kind!=='report'||m.reports.some(r=>r.actorId===h.actorId&&r.siteId===h.siteId&&r.receivedAt===h.at&&playerReportVisible(s,r,api))))};}
function responseLinkedCandidates(s,actorId,api){const m=s.planetaryResponseNetwork,out=[];const offer=(type,p,label,crisisIds)=>{const q=planetaryResponseNetworkActionQuote(s,type,p,api);if(q?.ok)out.push({label,crisisIds,action:{type,...p},disabledReason:'',cost:q.cost||0,duration:q.duration||0});};
 for(const r of m.reports.filter(r=>r.actorId===actorId&&fresh(s,r)).slice(-4))for(const source of rows(s.sites).filter(t=>civic(s,t.id,actorId)).slice(0,8))for(const targetId of rows(source.neighbors).slice(0,12)){const target=at(s,targetId);if(target&&target.owner!==actorId)offer('planetary-response-share',{actorId,reportId:r.id,sourceId:source.id,targetId,targetActorId:target.owner},`Send the dated report to ${ACTORS[target.owner]?.name||'the neighboring authority'}`,['contained-alliance']);if(out.length>=8)return out;}
 if(actorId==='combine'){const ps=rows(s.institutions?.projects).filter(p=>p.status==='building').slice(0,8);for(const source of rows(s.sites).filter(t=>civic(s,t.id,'combine')).slice(0,8))for(const a of ps)for(const b of ps){if(a.id===b.id)continue;offer('planetary-response-freight',{actorId,sourceId:source.id,projectId:a.id,otherProjectId:b.id},`Prioritize ${at(s,a.siteId)?.name} work; ${at(s,b.siteId)?.name} waits`,['contained-alliance','refuge-dependency']);if(out.length>=8)return out;}}
 return out;
}
const shape=(x,keys)=>!!x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.split(' ').length&&keys.split(' ').every(k=>Object.hasOwn(x,k));
export function restorePlanetaryResponseNetwork(raw,s={}){if(raw===undefined)return createPlanetaryResponseNetwork(s);const fail=()=>{throw new Error('The scoped planetary response record is malformed.');},time=t=>num(t)&&t<=now(s),id=t=>typeof t==='string'&&t.length>0&&t.length<=180;
 if(!shape(raw,raw.version===2?'version archive createdAt lastTickAt nextReviewAt serial baseline reports commitments links actors history':'version createdAt lastTickAt nextReviewAt serial baseline reports commitments links actors history')||![1,2].includes(raw.version)||!time(raw.createdAt)||!time(raw.lastTickAt)||raw.lastTickAt<raw.createdAt||!num(raw.nextReviewAt)||raw.nextReviewAt>now(s)+R.cadence||!Number.isSafeInteger(raw.serial)||raw.serial<0)fail();
 if(raw.version===2){if(!shape(raw.archive,'reports commitments links spent'))fail();for(const [k,v]of Object.entries(raw.archive))if(!num(v)||k!=='spent'&&!Number.isSafeInteger(v))fail();if(raw.serial!==raw.reports.length+raw.commitments.length+raw.links.length+raw.archive.reports+raw.archive.commitments+raw.archive.links)fail();}
 for(const [key,max] of [['baseline',4096],['reports',R.reports],['commitments',R.commitments],['links',R.links],['actors',4],['history',80]])if(!Array.isArray(raw[key])||raw[key].length>max)fail();
 const ids=new Set(),take=x=>{if(!id(x)||!/^response-[1-9]\d*$/.test(x)||Number(x.slice(9))>raw.serial||ids.has(x))fail();ids.add(x);};
 const baselineIds=new Set();for(const b of raw.baseline){if(!shape(b,'id at')||!id(b.id)||baselineIds.has(b.id)||!time(b.at)||b.at>raw.createdAt)fail();baselineIds.add(b.id);}
 for(const r of raw.reports){if(!shape(r,'id actorId evidenceId siteId witnessId observedAt receivedAt kind people amount parentId viaId'))fail();take(r.id);if(!ACTORS[r.actorId]||!id(r.evidenceId)||!at(s,r.siteId)||!at(s,r.witnessId)||!CONCERNS[r.kind]||!time(r.observedAt)||!time(r.receivedAt)||r.observedAt>r.receivedAt||r.receivedAt<raw.createdAt||!Number.isSafeInteger(r.people)||r.people<0||!num(r.amount)||(r.parentId===null)!==(r.viaId===null)||r.parentId!==null&&(!id(r.parentId)||!id(r.viaId)))fail();}
 for(const c of raw.commitments){if(!shape(c,'id actorId kind siteId sourceId targetId targetActorId reportId nativeId cost duration startedAt endedAt status reason'))fail();take(c.id);if(!ACTORS[c.actorId]||!['inspect','alternative','evacuate','protect','reclaim','share'].includes(c.kind)||![c.siteId,c.sourceId,c.targetId].every(id=>at(s,id))||!num(c.cost)||!num(c.duration)||!time(c.startedAt)||c.startedAt<raw.createdAt||!['active','completed','failed'].includes(c.status)||typeof c.reason!=='string'||c.reason.length>2000||(c.status==='active'?c.endedAt!==null:!time(c.endedAt)||c.endedAt<c.startedAt))fail();if(c.kind==='share'?(c.nativeId!==null||!ACTORS[c.targetActorId]||c.targetActorId===c.actorId||!id(c.reportId)||c.cost!==R.shareCost||c.duration!==R.shareDuration):(c.targetActorId!==null||c.reportId!==null||!id(c.nativeId)))fail();}
 const projects=new Set();for(const l of raw.links){if(!shape(l,'id actorId sourceId projectId otherProjectId cost startedAt'))fail();take(l.id);if(l.actorId!=='combine'||!at(s,l.sourceId)||!id(l.projectId)||!id(l.otherProjectId)||l.projectId===l.otherProjectId||projects.has(l.projectId)||projects.has(l.otherProjectId)||l.cost!==R.freightCost||!time(l.startedAt)||l.startedAt<raw.createdAt)fail();projects.add(l.projectId);projects.add(l.otherProjectId);}
 if(raw.actors.length!==4||new Set(raw.actors.map(a=>a.actorId)).size!==4)fail();for(const a of raw.actors)if(!shape(a,'actorId mode objective changedAt quietSince failures')||!ACTORS[a.actorId]||!['responsive','conserve'].includes(a.mode)||!OBJECTIVES[a.objective]||!time(a.changedAt)||a.changedAt<raw.createdAt||a.quietSince!==null&&!time(a.quietSince)||!Number.isSafeInteger(a.failures)||a.failures<0||a.failures>Number.MAX_SAFE_INTEGER)fail();
 for(const h of raw.history)if(!shape(h,'at kind actorId siteId text')||!time(h.at)||!['report','allocation'].includes(h.kind)||!ACTORS[h.actorId]||!at(s,h.siteId)||typeof h.text!=='string'||h.text.length>2000)fail();
 return structuredClone(raw);
}
/** Run after authoritative owners restore; never repair a missing paid receipt. */
export function validatePlanetaryResponseNetworkReceipts(s){const m=s.planetaryResponseNetwork;if(!m)return true;restorePlanetaryResponseNetwork(m,s);const fail=()=>{throw new Error('The planetary response references an inconsistent native receipt.');};
 for(const r of m.reports){const e=evidence(s,r.evidenceId);if(!e||e.siteId!==r.siteId||e.kind!==r.kind||e.witnessId!==r.witnessId||observed(e)<r.observedAt||r.observedAt<e.observedAt||(e.people||0)<r.people||r.amount!==(e.series?0:(e.amount||0))||(!e.series||observed(e)===r.observedAt)&&(e.people||0)!==r.people)fail();if(r.parentId){const parent=report(s,r.parentId),c=m.commitments.find(c=>c.id===r.viaId);if(!parent||!c||c.kind!=='share'||c.status!=='completed'||c.targetActorId!==r.actorId||c.actorId!==parent.actorId||c.reportId!==parent.id||c.endedAt!==r.receivedAt||c.startedAt+c.duration>r.receivedAt||parent.evidenceId!==r.evidenceId||parent.observedAt!==r.observedAt||parent.people!==r.people||parent.amount!==r.amount)fail();}else if(e.actorId!==r.actorId||r.observedAt< m.createdAt)fail();}
 for(const actorId of Object.keys(ACTORS)){if(m.commitments.filter(c=>c.actorId===actorId&&c.status==='active'&&c.kind!=='share').length>1||m.commitments.filter(c=>c.actorId===actorId&&c.status==='active').length>2)fail();}
 const nativeIds=new Set();for(const c of m.commitments){if(c.kind==='share'){if(!report(s,c.reportId)||c.status==='completed'&&!m.reports.some(r=>r.viaId===c.id))fail();continue;}const p=native(s,c.nativeId);if(!p||nativeIds.has(p.id)||p.actorId!==c.actorId||p.kind!==c.kind||p.siteId!==c.siteId||p.sourceId!==c.sourceId||p.targetId!==c.targetId||p.cost!==c.cost||p.duration!==c.duration||p.startedAt!==c.startedAt||!m.reports.some(r=>r.actorId===c.actorId&&r.evidenceId===p.evidenceId&&!r.parentId&&r.receivedAt<=c.startedAt)||c.status==='completed'&&p.status!=='completed')fail();nativeIds.add(p.id);}
 for(const l of m.links){const a=project(s,l.projectId),b=project(s,l.otherProjectId);if(!a||!b||a.startedAt>l.startedAt||b.startedAt>l.startedAt||!(a.paid.institution>0)||!(b.paid.institution>0))fail();}
 return true;
}
export const planetaryResponsePinnedPlanIds=s=>rows(s.planetaryResponseNetwork?.commitments).map(c=>c.nativeId).filter(Boolean);
export const planetaryResponsePinnedInstitutionIds=s=>rows(s.planetaryResponseNetwork?.links).flatMap(l=>[l.projectId,l.otherProjectId]);
