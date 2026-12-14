import {REGIONAL_SPECIALIZATIONS as TYPES,ORGANIZATION_COSTS as C,COORDINATION_MODES,ARTERY_LUMENS} from './planetary-organization-content.js';
const n=x=>Number.isFinite(x)&&x>=0?x:0,definition=id=>TYPES.find(x=>x.id===id)||COORDINATION_MODES.find(x=>x.id===id)||ARTERY_LUMENS.find(x=>x.id===id),near=(a,b)=>Math.abs(a-b)<=Math.max(1e-7,Math.abs(b)*1e-10),exact=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(' ')==k.split(' ').sort().join(' ');
export function regionalOrganizationState(){return {mode:'general',changes:0,setupFuelKg:0,workKg:0,workFuelKg:0,job:null,completed:null};}
export function regionalOrganizationEffects(p){const d=definition(p?.mode)||TYPES[0],f=p?.job?.5:1;return {mode:d.id,name:d.name,processing:d.processing*f,freight:d.freight*f,coordination:d.coordination*f,assaultSupport:d.assaultSupport*f,rebuilding:!!p?.job};}
export function regionalOrganizationQuote(node,p,mode){
 p??=regionalOrganizationState();const d=definition(mode),basisKg=Object.values(node?.roles||{}).reduce((a,b)=>a+n(b),0),setupFuelKg=basisKg*C.setupFuelPerKg,workKg=basisKg*C.workPerKg,workFuelKg=workKg*C.workFuelPerKg;
 const reason=!node?'Choose an existing field body.':!TYPES.some(x=>x.id===mode)?'Choose a regional specialization.':p.job?'Finish or stop the current regional rebuild.':p.mode===mode?'This body already has that specialization.':!(basisKg>0&&node.roles.freight>0&&node.roles.synapse>0)?'Maintain mature freight and synaptic tissue to rebuild this body.':n(node.fuelKg)<setupFuelKg+workFuelKg?'Fund setup and work fuel at this actual source.':'';
 return {ok:!reason,reason,mode,basisKg,setupFuelKg,workKg,workFuelKg,minimumSeconds:C.suppliedSeconds,before:regionalOrganizationEffects(p),after:regionalOrganizationEffects({mode}),description:'Rebuild the surviving body in place; no tissue is created or transferred. During rebuilding its processing, freight, coordination and assault-support ceilings are halved. Setup and performed work are not refundable.'};
}
/** Caller has already paid setup through the existing fuel owner. No new reservoir. */
export function beginRegionalOrganization(p,q,at,paidFuelKg,workPerKg=C.workPerKg){
 if(!q?.ok||p.job||!definition(q.mode)||q.mode===p.mode||!near(paidFuelKg,q.setupFuelKg)||!near(q.setupFuelKg,q.basisKg*C.setupFuelPerKg)||!near(q.workKg,q.basisKg*workPerKg))throw Error('Unpaid or invalid regional rebuild.');
 p.setupFuelKg+=paidFuelKg;p.job={mode:q.mode,basisKg:q.basisKg,setupFuelKg:paidFuelKg,requiredWorkKg:q.workKg,workKg:0,suppliedSeconds:0,startedAt:at};
}
/** Caller supplies a real shared work budget and fuel burner; returned work is deducted once. */
export function advanceRegionalOrganization(p,node,budgetKg,dt,at,burn){
 const j=p?.job;if(!j||!(dt>0))return 0;
 const available=Math.min(n(budgetKg),n(node?.fuelKg)/C.workFuelPerKg),desired=Math.min(available,Math.max(0,j.requiredWorkKg-j.workKg));
 const paid=desired>0?n(burn(desired*C.workFuelPerKg)):0;if(paid>desired*C.workFuelPerKg+1e-7)throw Error('Regional rebuild fuel overpayment.');
 const work=paid/C.workFuelPerKg;j.workKg+=work;p.workKg+=work;p.workFuelKg+=paid;
 if(node.operatingFactor>=1-1e-7&&n(node.roles?.freight)>0&&n(node.roles?.synapse)>0&&available>0)j.suppliedSeconds=Math.min(C.suppliedSeconds,j.suppliedSeconds+dt);
 if(near(j.workKg,j.requiredWorkKg)&&j.suppliedSeconds>=C.suppliedSeconds){p.mode=j.mode;p.changes++;p.completed={...j,completedAt:at};p.job=null;}
 return work;
}
export function stopRegionalOrganization(p){if(!p?.job)return {ok:false,reason:'No regional rebuild is active.'};p.job=null;return {ok:true,reason:'Unperformed work stopped; setup fuel and performed work remain spent.'};}
export function regionalOrganizationView(node,p){p??=regionalOrganizationState();return {...structuredClone(p),effects:regionalOrganizationEffects(p),options:TYPES.map(d=>({id:d.id,name:d.name,quote:regionalOrganizationQuote(node,p,d.id)}))};}
export function validRegionalOrganization(p,at,focus=false,workPerKg=C.workPerKg){
 const allowed=focus==='artery'?ARTERY_LUMENS:focus?COORDINATION_MODES:TYPES;if(!allowed.some(d=>d.id===p?.mode)||p?.job&&!allowed.some(d=>d.id===p.job.mode)||p?.completed&&!allowed.some(d=>d.id===p.completed.mode))return false;
 if(!exact(p,'mode changes setupFuelKg workKg workFuelKg job completed')||!definition(p.mode)||!Number.isSafeInteger(p.changes)||p.changes<0||![p.setupFuelKg,p.workKg,p.workFuelKg].every(x=>Number.isFinite(x)&&x>=0)||!near(p.workFuelKg,p.workKg*C.workFuelPerKg)||!Number.isFinite(at)||at<0)return false;
 const validJob=(j,done)=>exact(j,'mode basisKg setupFuelKg requiredWorkKg workKg suppliedSeconds startedAt'+(done?' completedAt':''))&&!!definition(j.mode)&&Number.isFinite(j.basisKg)&&j.basisKg>0&&near(j.setupFuelKg,j.basisKg*C.setupFuelPerKg)&&near(j.requiredWorkKg,j.basisKg*workPerKg)&&Number.isFinite(j.workKg)&&j.workKg>=0&&j.workKg<=j.requiredWorkKg+1e-7&&Number.isFinite(j.suppliedSeconds)&&j.suppliedSeconds>=0&&j.suppliedSeconds<=60&&Number.isFinite(j.startedAt)&&j.startedAt>=0&&j.startedAt<=at&&j.suppliedSeconds<=(done?j.completedAt:at)-j.startedAt+1e-7&&(!done||Number.isFinite(j.completedAt)&&j.completedAt<=at&&near(j.workKg,j.requiredWorkKg)&&j.suppliedSeconds===60);
 if(p.changes===0&&(p.mode!=='general'||p.completed!==null)||p.changes>0&&(!validJob(p.completed,true)||p.completed.mode!==p.mode))return false;
 if(p.job&&(!validJob(p.job,false)||p.job.mode===p.mode||p.completed&&p.job.startedAt<p.completed.completedAt))return false;
 const held=[p.job,p.completed].filter(Boolean);return held.reduce((a,j)=>a+j.setupFuelKg,0)<=p.setupFuelKg+1e-7&&held.reduce((a,j)=>a+j.workKg,0)<=p.workKg+1e-7;
}
/** Optional new operational doctrine. Physical structural admission remains the awakening owner's job. */
export function coordinationOrganizationEffects(mode,factors=[]){
 const d=COORDINATION_MODES.find(x=>x.id===mode)||COORDINATION_MODES[0],xs=factors.map(x=>Math.min(1,n(x))),minimum=xs.length?Math.min(...xs):0;
 // Distribution still needs every actual source; it cannot resurrect a dead/missing organ.
 const support=mode==='recovery-first'&&xs.length&&minimum>0?xs.reduce((a,b)=>a+b,0)/xs.length:minimum;
 return {mode:d.id,rate:d.rate,attention:d.attention,support,description:mode==='recovery-first'?'More attention and slower coherence, but uneven supplied organs share the coordination burden. Missing or wholly unsupported organs still block integration.':mode==='phase-lock'?'Faster potential coherence with more attention; the weakest supplied organ limits the whole operation.':'Existing coordination remains unchanged.'};
}

export function coordinationFocusQuote(component,p,mode,fuelKg){
 p??=regionalOrganizationState();const basisKg=n(component?.livingKg),setupFuelKg=basisKg*C.setupFuelPerKg,workKg=basisKg*C.workPerKg,workFuelKg=workKg*C.workFuelPerKg;
 const reason=!COORDINATION_MODES.some(x=>x.id===mode)?'Choose an operational synchronization priority.':!component||component.status!=='mature'||!(basisKg>0)?'Choose a living mature cortical hub.':p.job?'Finish or stop the current synchronization rebuild.':p.mode===mode?'That synchronization priority is already installed.':n(fuelKg)<setupFuelKg+workFuelKg?'Fund this hub from its actual organ fuel pool.':'';
 return {ok:!reason,reason,mode,basisKg,setupFuelKg,workKg,workFuelKg,minimumSeconds:60,before:coordinationOrganizationEffects(p.mode),after:coordinationOrganizationEffects(mode),description:'Rebuild a paid cortical synchronization hub. Other anatomy, existing architecture and parallel/sequential operation remain unchanged. A rebuilding or unsupported hub contributes no new doctrine benefit; its paid work competes with other construction.'};
}
/** Redistribute, never enlarge, the existing tactic's earned finite capture budget. */
export function huntCaptureAllocation(target,fraction,focus='balanced'){
 const keys=['mineralKg','waterKg','carbonKg'],amounts=Object.fromEntries(keys.map(k=>[k,n(target['remaining'+k[0].toUpperCase()+k.slice(1)])]));
 const f=Math.min(1,n(fraction));if(focus==='balanced')return Object.fromEntries(keys.map(k=>[k,amounts[k]*f]));
 const preferred=focus+'Kg';if(!keys.includes(preferred))throw Error('Unknown finite hunt collection focus.');
 let budget=Object.values(amounts).reduce((a,b)=>a+b,0)*f;const out=Object.fromEntries(keys.map(k=>[k,0]));out[preferred]=Math.min(amounts[preferred],budget);budget-=out[preferred];const rest=keys.filter(k=>k!==preferred),total=rest.reduce((a,k)=>a+amounts[k],0);for(const k of rest)out[k]=total?amounts[k]*budget/total:0;return out;
}

export function arteryLumenEffects(l){const p=l?.lumen?.organization,d=ARTERY_LUMENS.find(x=>x.id===p?.mode)||ARTERY_LUMENS[0];return {...d,mode:d.id,throughputFactor:d.throughputFactor*(p?.job?.5:1),rebuilding:!!p?.job};}
export function arteryLumenQuote(l,node,mode){
 const p=l?.lumen?.organization||regionalOrganizationState(),basisKg=n(l?.capitalKg),setupFuelKg=basisKg*.01,workKg=basisKg*.2,workFuelKg=workKg*.008;
 const reason=!l||!node||![l.fromId,l.toId].includes(node.theaterId)?'Choose an existing artery and its actual paying endpoint.':l.lumen&&l.lumen.theaterId!==node.theaterId?'The conduit refit remains attached to its original paying endpoint.':!ARTERY_LUMENS.some(d=>d.id===mode)?'Choose open lumen or sheathed conduit.':p.job?'Finish or stop the current conduit refit.':mode===p.mode?'That conduit form is already installed.':!(basisKg>0&&node.roles?.freight>0&&node.roles?.synapse>0)?'Maintain mature artery tissue and a working endpoint.':n(node.fuelKg)<setupFuelKg+workFuelKg?'Fund the actual local setup and work fuel.':'';
 return {ok:!reason,reason,theaterId:node?.theaterId,linkId:l?.id,mode,basisKg,setupFuelKg,costKg:setupFuelKg,workKg,workFuelKg,minimumSeconds:60,before:arteryLumenEffects(l),after:arteryLumenEffects({lumen:{organization:{mode}}}),name:'Refit the living conduit',description:'Rearrange this actual surviving conduit in place. Sheathing sacrifices 25% throughput for 30% less artery-tissue damage; it does not protect cargo or create a parallel route. Rebuilding halves throughput and preserves the previous protection until paid work and 60 supplied seconds finish.'};
}
