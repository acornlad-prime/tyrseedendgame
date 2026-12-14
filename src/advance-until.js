import {isLateWaitRef,lateWaitTargets,lateWaitBlocker,lateWaitOutcome,lateWaitMetric,lateWaitProgressBlocker} from './late-wait.js';
import {PLANETARY_THEATERS} from './planetary-theater-content.js';
import {waitableProjects,marinePreparationOutcome,policyWaitOutcome} from './project-wait.js';
const rows=x=>Array.isArray(x)?x:[],n=x=>Number.isFinite(x)?x:0,copy=x=>structuredClone(x),sum=xs=>xs.reduce((a,b)=>a+n(b),0);
const finite=x=>Number.isFinite(x)&&x>=0;
const metricKeys=new Set(['reserveKg','tissueKg','committedKg','wasteKg','lostKg','harvestedKg','fuelKg','cargoKg','health','remainingWork']);
const validMetrics=(x,signed=false)=>!!x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).every(k=>metricKeys.has(k))&&Object.values(x).every(signed?Number.isFinite:finite);
const validCondition=a=>['completion','arrival','reserve','threat'].includes(a.kind)&&typeof a.ref==='string'&&a.ref.length<=200&&typeof a.name==='string'&&a.name.length<=300&&(a.kind==='reserve'?finite(a.threshold)&&['at-least','at-most'].includes(a.direction):a.threshold===null&&a.direction===null);
const regionNames=new Map(PLANETARY_THEATERS.map(t=>[t.id,t.name]));
export const createAdvanceUntil=()=>({version:1,active:null,last:null});
function targetRows(s,api={}){
 const out=lateWaitTargets(s);
 for(const p of waitableProjects(s))out.push({ref:'work:'+p.ref,kind:'completion',name:p.name,siteId:p.siteId||null,progress:n(p.progress),remaining:Math.max(0,n(p.duration)-n(p.progress)),state:p.status||'working'});
 for(const p of rows(s.colonyFields?.patches).filter(p=>!p.abandoned&&s.sites.some(t=>t.id===p.siteId&&t.owned&&!t.ruined))){
  out.push({ref:'patch:'+p.id,kind:'reserve',name:'Patch reserve at '+(s.sites.find(t=>t.id===p.siteId)?.name||'this body'),siteId:p.siteId,value:n(p.reserveKg)});
  if(p.job)out.push({ref:'patch-work:'+p.id+':'+p.job.startedAt,kind:'completion',name:'Paid '+p.job.kind+' at '+(s.sites.find(t=>t.id===p.siteId)?.name||'this body'),siteId:p.siteId,progress:n(p.job.workKg),remaining:Math.max(0,n(p.job.requiredWorkKg)-n(p.job.workKg)),state:'working'});
 }
 for(const t of rows(s.sites).filter(t=>t.owned&&!t.ruined))out.push({ref:'site:'+t.id,kind:'reserve',name:'Stored food at '+t.name,siteId:t.id,value:n(t.biomass)});
 for(const r of Object.values(s.planetaryMetabolism?.nodes||{}))out.push({ref:'region:'+r.theaterId,kind:'reserve',name:'Regional reserve at '+(regionNames.get(r.theaterId)||'this body'),siteId:null,value:n(r.reserveKg)});
 for(const sh of rows(s.planetaryMetabolism?.shipments).filter(x=>x.status==='travelling'))out.push({ref:'shipment:'+sh.id,kind:'arrival',name:'Cargo to '+(regionNames.get(sh.toId)||'the selected destination'),siteId:null,progress:n(sh.travelRemainingSeconds),remaining:n(sh.travelRemainingSeconds),state:sh.status});
 const filter=()=>out.filter(t=>api.targetKnown?api.targetKnown(s,t)===true:!t.ref.startsWith('region:')&&!isLateWaitRef(t.ref));
 return api.readTargets?api.readTargets(s,filter):filter();
}
function metric(s,ref){
 if(isLateWaitRef(ref))return lateWaitMetric(s,ref);
 const [kind,id]=ref.split(':'),out={};
 if(kind==='patch'||kind==='patch-work'){const p=rows(s.colonyFields?.patches).find(p=>p.id===id);if(p){out.reserveKg=n(p.reserveKg);out.tissueKg=sum(Object.values(p.anatomy));out.committedKg=n(p.job?.escrowKg);out.wasteKg=n(p.wasteKg);out.lostKg=n(p.lostKg);out.harvestedKg=n(p.harvestedKg);}}
 else if(kind==='site'){const t=rows(s.sites).find(t=>t.id===id);if(t){out.reserveKg=n(t.biomass);out.health=n(t.health);}}
 else if(kind==='region'){const r=s.planetaryMetabolism?.nodes?.[id];if(r){out.reserveKg=n(r.reserveKg);out.fuelKg=n(r.fuelKg);out.tissueKg=sum(Object.values(r.roles))+sum(rows(r.fixedAnatomy).map(a=>a.capitalKg));out.committedKg=sum(rows(r.broods).map(b=>sum(Object.values(b.roles||{}))))+sum(rows(r.fixedAnatomy).flatMap(a=>rows(a.broods).map(b=>b.capitalKg)));}}
 else if(kind==='shipment'){const r=rows(s.planetaryMetabolism?.shipments).find(r=>r.id===id);if(r){out.cargoKg=n(r.amountKg);out.lostKg=n(r.lostKg);}}
 else if(kind==='work'){const t=targetRows(s).find(t=>t.ref===ref);if(t)out.remainingWork=n(t.remaining);}
 return out;
}
// Ordinary build records are removed by their native completion tick. Retain
// only this step's exact records and original paid anatomy ledger, never a saved
// completion flag or a generic same-name log message. Other work stays neutral.
function buildStepProof(s,a,prior){
 if(a.kind!=='completion'||!prior||!a.ref.startsWith('work:project:'))return null;
 const project=rows(s.projects).find(p=>'work:project:'+p.id===a.ref),site=project&&rows(s.sites).find(t=>t.id===project.siteId);
 if(project?.kind!=='build'||!site||!Number.isInteger(site.organs?.[project.target])||!Array.isArray(site.organCosts?.[project.target]))return null;
 const candidates=rows(s.projects).filter(p=>p.kind==='build'&&p.siteId===project.siteId&&p.target===project.target).map(record=>({record,id:record.id,cost:record.cost,duration:record.duration}));
 return {project,siteId:project.siteId,target:project.target,count:site.organs[project.target],costs:[...site.organCosts[project.target]],candidates};
}
function buildStepCompleted(s,proof){
 if(!proof)return false;
 const completed=proof.candidates.filter(p=>finite(p.duration)&&p.duration>0&&finite(p.record.progress)&&p.record.progress+1e-8>=p.duration&&!rows(s.projects).some(q=>q.id===p.id));
 if(!completed.some(p=>p.record===proof.project))return false;
 const site=rows(s.sites).find(t=>t.id===proof.siteId),costs=site?.organCosts?.[proof.target];
 return site?.organs?.[proof.target]===proof.count+completed.length&&Array.isArray(costs)&&costs.length===proof.costs.length+completed.length&&proof.costs.every((cost,i)=>costs[i]===cost)&&completed.every((p,i)=>finite(p.cost)&&costs[proof.costs.length+i]===p.cost);
}
const threats=(s,api)=>rows(api.observedThreats?.(s)).filter(x=>x&&typeof x.id==='string'&&x.id.length<=160&&typeof x.message==='string').slice(-256);
export function advanceUntilQuote(s,p={},api={}){
 if(s.event||s.ending||api.pendingDecision?.(s))return {ok:false,reason:'Resolve the current decision first.'};
 if(typeof api.stepQuarter!=='function'||typeof api.observedThreats!=='function')return {ok:false,reason:'Current observed-warning and clock support is unavailable.'};
 if(s.advanceUntil?.active)return {ok:false,reason:'Stop the current advance before choosing another condition.'};
 const maxSeconds=p.maxSeconds??600;if(!Number.isFinite(maxSeconds)||maxSeconds<.25||maxSeconds>7200||!Number.isInteger(maxSeconds*4))return {ok:false,reason:'Choose a bounded advance of at most 7,200 game seconds.'};
 const t=p.kind==='threat'?{ref:'observed-threat',kind:'threat',name:'A new observed threat'}:targetRows(s,api).find(t=>t.ref===p.ref&&t.kind===p.kind);
 if(!t)return {ok:false,reason:'Choose actual current work, travelling cargo or an owned reserve.'};
 if(isLateWaitRef(t.ref)){const reason=lateWaitBlocker(s,t.ref,api);if(reason)return {ok:false,reason};}
 if(t.kind==='reserve'&&(!finite(p.threshold)||!['at-least','at-most'].includes(p.direction)))return {ok:false,reason:'Set an actual nonnegative reserve threshold and crossing direction.'};
 if(t.kind==='reserve'&&(p.direction==='at-least'?t.value>=p.threshold:t.value<=p.threshold))return {ok:false,reason:'That reserve condition is already met.'};
 return {ok:true,name:t.name,kind:t.kind,ref:t.ref,maxSeconds,threshold:t.kind==='reserve'?p.threshold:null,direction:t.kind==='reserve'?p.direction:null};
}
function finish(s,status,message,api={}){const m=s.advanceUntil,a=m.active,after=isLateWaitRef(a.ref)&&typeof api.targetKnown!=='function'||api.targetKnown&&api.targetKnown(s,a)!==true?{}:metric(s,a.ref);m.last={startedAt:a.startedAt,endedAt:s.elapsed,status,message,condition:{kind:a.kind,ref:a.ref,name:a.name,threshold:a.threshold,direction:a.direction},before:a.before,after,deltas:Object.fromEntries(Object.keys(after).filter(k=>Object.hasOwn(a.before,k)).map(k=>[k,n(after[k])-n(a.before[k])]))};m.active=null;s.paused=true;return {ok:true,waiting:false,completed:status==='condition',interrupted:status!=='condition',message,summary:copy(m.last)};}
export function advanceUntilAction(s,action,p={},api={}){
 const m=s.advanceUntil||createAdvanceUntil(),end=(status,message)=>finish(s,status,message,api);
 if(action==='advance-until-start'){const q=advanceUntilQuote(s,p,api);if(!q.ok)return q;s.advanceUntil=m;m.active={...q,startedAt:s.elapsed,lastProgressAt:s.elapsed,lastProgress:targetRows(s,api).find(t=>t.ref===q.ref)?.progress??null,before:metric(s,q.ref),threatIds:threats(s,api).map(x=>x.id)};delete m.active.ok;s.paused=true;return {ok:true,waiting:true,message:'Advancing only while this condition remains safe.',name:q.name};}
 if(action==='advance-until-cancel')return m.active?end('cancelled','You stopped advancing. Paid work and all outcomes remain.'): {ok:false,reason:'No bounded advance is active.'};
 if(action!=='advance-until-step'||!m.active)return {ok:false,reason:'No bounded advance is active.'};
 const a=m.active;
 if(s.event||s.ending||api.pendingDecision?.(s))return end('decision','A real decision needs you.');
 if(typeof api.stepQuarter!=='function'||typeof api.observedThreats!=='function')return end('blocked','The clock or observed-warning connection is unavailable.');
 if(isLateWaitRef(a.ref)&&typeof api.targetKnown!=='function')return end('blocked','Current knowledge of the selected work is unavailable.');
 const existing=threats(s,api).find(t=>!a.threatIds.includes(t.id));if(existing)return end('threat',existing.message);
 if(a.kind!=='threat'&&api.targetKnown&&api.targetKnown(s,a)!==true)return end('blocked','The selected target is no longer currently known.');
 const prior=targetRows(s,api).find(t=>t.ref===a.ref);
 if(isLateWaitRef(a.ref)){
  const now=metric(s,a.ref);if(n(now.lostKg)>n(a.before.lostKg)||Number.isFinite(now.health)&&now.health<n(a.before.health)||Number.isFinite(now.tissueKg)&&now.tissueKg<n(a.before.tissueKg))return end('loss','The selected body or cargo took a real loss.');
  const blocker=lateWaitBlocker(s,a.ref,api);if(blocker)return end('blocked',blocker);
  const stopped=lateWaitProgressBlocker(s,a.ref,a.lastProgress,false);if(stopped)return end('blocked',stopped);
  const outcome=lateWaitOutcome(s,a.ref);if(outcome)return end(outcome.completed?'condition':'ended',outcome.message);
 }
 if(a.kind==='reserve'&&prior&&(a.direction==='at-least'?prior.value>=a.threshold:prior.value<=a.threshold))return end('condition','The selected reserve threshold was reached.');
 if(a.kind==='arrival'&&!prior){const sh=rows(s.planetaryMetabolism?.shipments).find(x=>'shipment:'+x.id===a.ref);return end(sh?.status==='delivered'?'condition':'ended',sh?.status==='delivered'?'The selected cargo arrived.':'The selected journey is no longer travelling. Inspect its actual outcome.');}
 if(a.kind==='completion'&&!prior){const marine=marinePreparationOutcome(s,a.ref.slice('work:'.length))||policyWaitOutcome(s,a.ref.slice('work:'.length));return end(marine?.completed?'condition':'ended',marine?.message||'The selected work is no longer active. Inspect its actual outcome.');}
 if(a.maxSeconds-(s.elapsed-a.startedAt)<.25)return end('budget','The chosen time limit was reached; the condition is not claimed complete.');
 const buildProof=buildStepProof(s,a,prior),before=s.elapsed;s.paused=false;api.stepQuarter(s);s.paused=true;
 if(s.event||s.ending||api.pendingDecision?.(s))return end('decision','A real decision needs you.');
 if(s.elapsed!==before+.25)return end('blocked','The native clock stopped before a complete quarter-step.');
 const warning=threats(s,api).find(t=>!a.threatIds.includes(t.id));if(warning)return end('threat',warning.message);
 const buildCompleted=buildStepCompleted(s,buildProof)&&api.targetKnown?.(s,prior)===true;
 if(a.kind!=='threat'&&api.targetKnown&&api.targetKnown(s,buildCompleted?prior:a)!==true)return end('blocked','The selected target is no longer currently known.');
 const now=metric(s,a.ref);if(n(now.lostKg)>n(a.before.lostKg)||Number.isFinite(now.health)&&now.health<n(a.before.health))return end('loss','The selected body or cargo took a real loss.');
 if(isLateWaitRef(a.ref)){
  if(Number.isFinite(now.tissueKg)&&now.tissueKg<n(a.before.tissueKg))return end('loss','The selected body or cargo took a real loss.');
  const blocker=lateWaitBlocker(s,a.ref,api);if(blocker)return end('blocked',blocker);
  const stopped=lateWaitProgressBlocker(s,a.ref,a.lastProgress,true);if(stopped)return end('blocked',stopped);
  const outcome=lateWaitOutcome(s,a.ref);if(outcome)return end(outcome.completed?'condition':'ended',outcome.message);
 }
 if(buildCompleted)return end('condition','The organ is built.');
 const t=targetRows(s,api).find(t=>t.ref===a.ref);
 if(a.kind==='arrival'&&!t){const sh=rows(s.planetaryMetabolism?.shipments).find(x=>'shipment:'+x.id===a.ref);return end(sh?.status==='delivered'?'condition':'ended',sh?.status==='delivered'?'The selected cargo arrived.':'The selected journey ended; inspect its actual outcome.');}
 if(a.kind==='completion'&&!t){const marine=marinePreparationOutcome(s,a.ref.slice('work:'.length))||policyWaitOutcome(s,a.ref.slice('work:'.length));if(marine)return end(marine.completed?'condition':'ended',marine.message);const patchId=a.ref.startsWith('patch-work:')?a.ref.split(':')[1]:null,completed=patchId&&rows(s.colonyFields?.events).some(e=>e.kind==='growth-complete'&&e.patchId===patchId&&e.at>=a.startedAt);return end(completed?'condition':'ended',completed?'The selected paid patch work completed.':'The selected work ended; inspect its actual outcome. Completion is not inferred from its disappearance.');}
 if(a.kind==='reserve'){if(!t)return end('blocked','The selected reserve is no longer available.');if(a.direction==='at-least'?t.value>=a.threshold:t.value<=a.threshold)return end('condition','The selected reserve threshold was reached.');}
 if(t&&(t.progress??null)!==a.lastProgress){a.lastProgress=t.progress??null;a.lastProgressAt=s.elapsed;}
 if(a.kind==='completion'&&s.elapsed-a.lastProgressAt>=30)return end('blocked','The selected work has made no progress for 30 game seconds. Check its support.');
 if(s.elapsed-a.startedAt>=a.maxSeconds)return end('budget','The chosen time limit was reached; the condition is not claimed complete.');
 return {ok:true,waiting:true,message:a.name};
}
export function advanceUntilView(s,api={}){return {elapsed:s.elapsed,active:copy(s.advanceUntil?.active||null),last:copy(s.advanceUntil?.last||null),targets:targetRows(s,api),threatAvailable:typeof api.observedThreats==='function',note:'This uses the ordinary native clock. Decisions, new observed threats and selected-body losses stop it. Time stays paused afterward until you explicitly resume. Interval changes are not claims about which action caused them.'};}
export function restoreAdvanceUntil(raw,s){if(raw===undefined)return createAdvanceUntil();const bad=()=>{throw Error('Invalid bounded advance contract.');};if(!raw||Object.keys(raw).sort().join(' ')!=='active last version'||raw.version!==1)bad();if(raw.active){const a=raw.active;if(Object.keys(a).sort().join(' ')!=='before direction kind lastProgress lastProgressAt maxSeconds name ref startedAt threatIds threshold')bad();if(!['completion','arrival','reserve','threat'].includes(a.kind)||typeof a.ref!=='string'||a.ref.length>200||typeof a.name!=='string'||a.name.length>300||!finite(a.startedAt)||a.startedAt>s.elapsed||!finite(a.maxSeconds)||a.maxSeconds<.25||a.maxSeconds>7200||!Number.isInteger(a.maxSeconds*4)||!finite(a.lastProgressAt)||a.lastProgressAt<a.startedAt||a.lastProgressAt>s.elapsed||a.lastProgress!==null&&!finite(a.lastProgress)||!Array.isArray(a.threatIds)||a.threatIds.length>256||a.threatIds.some(x=>typeof x!=='string'||x.length>160)||!validMetrics(a.before)||!validCondition(a))bad();if(a.kind==='reserve'&&(!finite(a.threshold)||!['at-least','at-most'].includes(a.direction)))bad();}
 if(raw.last){const l=raw.last;if(Object.keys(l).sort().join(' ')!=='after before condition deltas endedAt message startedAt status')bad();if(!finite(l.startedAt)||!finite(l.endedAt)||l.startedAt>l.endedAt||l.endedAt>s.elapsed||!['condition','decision','threat','loss','blocked','budget','cancelled','ended'].includes(l.status)||typeof l.message!=='string'||l.message.length>1000||!l.condition||Object.keys(l.condition).sort().join(' ')!=='direction kind name ref threshold'||!validCondition(l.condition)||!validMetrics(l.before)||!validMetrics(l.after)||!validMetrics(l.deltas,true))bad();const keys=Object.keys(l.after).filter(k=>Object.hasOwn(l.before,k));if(Object.keys(l.deltas).sort().join(' ')!==keys.sort().join(' '))bad();for(const k of keys)if(l.deltas[k]!==n(l.after[k])-n(l.before[k]))bad();}return copy(raw);}
