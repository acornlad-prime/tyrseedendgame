import {createFirstHunt, tickFirstHunt, firstHuntTrace, firstHuntOutcome, firstHuntEscaped, firstHuntView, restoreFirstHunt, firstHuntSearchDamage, firstHuntSearchWarning, firstHuntTraceStrength} from './first-hunt.js';
export {firstHuntAction as firstContactAction,firstContactAttackReason,firstContactAttackReady} from './first-hunt.js';
import {distributedBodyOperatingCount} from './distributed-body.js';
/** A first feeding trail, not another resource or population ledger.
 * Optional on old saves: historical encounters keep their original contract. */
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const known=(s,siteId=s.firstContact?.siteId||s.microbialOrigin?.siteId)=>s.actors.directorate.knownSites.includes(siteId);
const active=s=>s.microbialOrigin?.version===4&&s.microbialOrigin.stage==='emerged'&&(s.campaign?.act||1)===1;
const fields=['version','siteId','phase','startedAt','progress','leadSeconds','choice','reportSeconds','searchAt','searchExposure','trailGoal','suppliesCommitted','resolvedAt'];
const record=(s,siteId,leadSeconds)=>({version:s.localHabitat?2:1,...(s.localHabitat?{hunt:createFirstHunt()}:{}),siteId,phase:'approach',startedAt:s.elapsed,progress:0,leadSeconds,choice:null,reportSeconds:0,searchAt:null,searchExposure:null,trailGoal:null,suppliesCommitted:0,resolvedAt:null});
export function firstContactApproach(s,{dt,siteId,harvest,traceRate,listening,effects},api){
 if(!active(s))return false;
 let c=s.firstContact;
 if(c?.version===2&&!api.traceHandled)firstHuntTrace(s,{dt,harvest,traceRate});
 if(s.flags.encounter)return false;
 const exposed=harvest>0&&traceRate>0&&s.exposure>=2&&!known(s,siteId);
 if(!c){if(known(s,siteId)||!exposed&&!s.localHabitat)return false;c=s.firstContact=record(s,siteId,45*(listening?1.6:1)*(effects.sensoryMultiplier??1));if(!exposed)c.phase='quiet';else api.note(s,listening?'Your listening tissue separates footsteps from the ice. Someone is following the disturbed feeding film.':'A repeated pressure travels along your feeding roots. Something outside is following the disturbed film.','warning');}
 if(!['approach','quiet'].includes(c.phase))return false;
 if(c.version===2&&c.hunt.returnSeconds>0)return false;
 // Protection alters the actual trace-generating body as well as this exposed
 // trail. Sensory organs add lead time; no amount of waiting grows those organs.
 c.leadSeconds=45*(listening?1.6:1)*(effects.sensoryMultiplier??1);
 const speed=exposed?Math.min(2,harvest/.55)*(c.version===2?firstHuntTraceStrength(traceRate):(effects.exposureMultiplier??1)):-1.5;
 c.progress=clamp(c.progress+dt*speed,0,c.leadSeconds);
 c.phase=c.progress>0?'approach':'quiet';
 if(c.progress<c.leadSeconds)return false;
 c.phase='contact';return true;
}
export function firstContactChoice(s,id,api){
 const c=s.firstContact;if(!c||c.phase!=='contact')return;
 c.choice=id;c.resolvedAt=s.elapsed;
 if(c.version===2){
  firstHuntOutcome(s,id);
  if(id==='withdraw'||id==='observe'){
   if(id==='observe'&&!c.hunt.observed){c.hunt.observed=true;if(!c.hunt.actions.some(a=>a.id==='observe'))c.hunt.actions.push({id:'observe',at:s.elapsed,costKg:0});if(c.hunt.preparation?.id==='observe')c.hunt.preparation=null;}
   c.hunt.returnSeconds=id==='withdraw'?90:60;c.phase='quiet';c.progress=0;c.choice=null;c.resolvedAt=null;s.flags.encounter=false;
   api.note(s,'The visitor leaves alive. Their route remains available: prepare your anatomy before exposed feeding brings them back.','story');return;
  }
 }
 if(id==='withdraw'||id==='observe'){c.phase='done';return;}
 c.phase='report';c.reportSeconds=['attack','capture'].includes(id)?30:0;
 if(id==='display'){
  const d=s.actors.directorate;d.awareness=true;
  if(!d.knownSites.includes(c.siteId))d.knownSites.push(c.siteId);
  api.note(s,'The witness carries a precise location back to the station. Hiding your growth cannot erase it.','warning');
 }else api.note(s,id==='capture'?'The visitor is held alive. A missed check-in in 30 seconds will bring a search. No death or usable food has been recorded.':'The visitor will miss a check-in in 30 seconds. Their material is in digestion; the missing person will bring a search.','warning');
}
export function firstContactResponseTick(s,dt,api){
 const c=s.firstContact,d=s.actors.directorate;
 if(c?.version===2){
  if(Number.isFinite(api.harvest)&&Number.isFinite(api.traceRate))firstHuntTrace(s,{dt,harvest:api.harvest,traceRate:api.traceRate,sources:api.sources});
  tickFirstHunt(s,dt,api);
 }
 if(!c||c.phase!=='report')return;
 if((s.campaign?.act||1)>=3&&s.campaign?.path){c.phase='done';return;}
 c.reportSeconds=Math.max(0,c.reportSeconds-dt);
 if(c.reportSeconds>0)return;
 if(d.defeated){c.phase='done';return;}
 // Never take ownership of a separately committed investigation or army.
 if(d.investigation>0||d.assault>0){c.phase='done';return;}
 if(d.supplies<40)return;
 d.supplies-=40;d.investigation=240;c.phase='search';c.searchAt=s.elapsed;c.searchExposure=s.exposure;c.trailGoal=Math.max(0,s.exposure-8);c.suppliesCommitted=40;
 if(c.version===2){api.note(s,firstHuntSearchWarning(s),'warning');api.note(s,c.choice==='capture'?'The station commits 40 supplies to search the missing visitor’s route for 240 seconds. The visitor is still alive in your custody. Hiding can break physical trails, not return the person.':c.choice==='attack'?'A missed check-in starts a funded search of the visitor’s route. You have 240 seconds to bury residue and break the local feeding trail, or prepare to defend the body. The death is not erased.':'A witness directs a funded inspection to this body. Concealment cannot erase its location.','warning');return;}
 api.note(s,c.choice==='attack'?`A missed check-in starts a search. The station spends 40 supplies following the visitor's route. Before 240 seconds pass, lower exposure to ${c.trailGoal.toFixed(1)} or less while shedding traces to leave no usable trail. The death and spent supplies remain.`:'The witness report starts an investigation. The station spends 40 supplies preparing a 240-second inspection of your known location. Grow defenses now; concealment cannot make the witness forget.','warning');
}
export function firstContactSearchEnds(s,traceRate,api){
 const c=s.firstContact;if(!c||c.phase!=='search')return false;
 const target=s.sites.find(t=>t.id===c.siteId);
 if(!target?.owned||target.ruined||!(target.health>0)){
  c.phase='done';c.resolvedAt=s.elapsed;
  api.note(s,'The search reaches the remains of the body it was following. That response ends here; it has no location for another concealed heart. The visitor outcome and 40 spent supplies remain.','story');
  return true;
 }
 const escaped=['attack','capture'].includes(c.choice)&&(c.version===2?firstHuntEscaped(s,traceRate):!known(s)&&s.exposure<=c.trailGoal+1e-8&&traceRate<=0);
 c.phase=escaped?'evaded':'located';c.resolvedAt=s.elapsed;
 if(!escaped&&c.version===2)firstHuntSearchDamage(s,api);
 if(escaped)api.note(s,c.choice==='capture'?'The search loses the local trail. The visitor remains alive in custody and missing to the station. Its 40 spent supplies remain spent.':'The search reaches a cold, broken feeding trail. This body remains unlocated. One person is still dead, and the station does not recover its 40 spent supplies. Exposed growth can bring another search.','story');
 return escaped;
}
export function firstContactAssaultWarning(s,base,effects){
 return s.firstContact?.phase==='located'?Math.min(240,Math.max(150,base)*(effects.sensoryMultiplier??1)):Math.min(156,base*(effects.sensoryMultiplier??1));
}
export function firstContactView(s){
 const c=s.firstContact;if(!c)return null;
 if(['quiet','approach'].includes(c.phase)&&!active(s))return null;
 if(['quiet','approach','evaded'].includes(c.phase)&&(known(s)||s.actors.directorate.investigation>0||s.actors.directorate.assault>0))return null;
 if(c.version===2)return firstContactV2View(s);
 const listening=distributedBodyOperatingCount(s,c.siteId,'senses')>0;
 const remaining=Math.max(0,c.leadSeconds-c.progress);
 if(c.phase==='approach')return {phase:c.phase,label:listening?'Footsteps following your feeding trail':'Movement along your feeding trail',detail:listening?'Listening tissue separates approaching footsteps from the ice. You can sense the visitor before they reach your body.':'Repeated pressure crosses the feeding film. Something is tracing your roots toward the body.',counterplay:'Keep feeding to bring it closer, or conceal growth to break the approach. Conceal growth keeps 62% of normal organ harvest (38% less food) and lowers exposure.',progress:c.progress/c.leadSeconds,remaining,listening};
 if(c.phase==='quiet')return {phase:c.phase,label:'Feeding trail lost',detail:'The movement has passed without reaching your body. Exposed feeding can draw it back.',counterplay:'You traded intake for a quieter trail. Existing food and tissue remain yours.'};
 if(c.phase==='report')return {phase:c.phase,label:c.choice==='attack'?'A person has not returned':'A witness knows your location',detail:c.choice==='attack'?`One visitor died and yielded 45 kg of food. Their missed check-in brings a search in ${Math.ceil(c.reportSeconds)} seconds, once the station can fund it.`:'The visitor survived and carried your location away. A search begins once the station can pay its 40-supply cost.',counterplay:c.choice==='attack'?'Begin shedding traces now, or spend the food preparing your body. The death cannot be undone.':'Grow defenses or a reserve heart. Concealment cannot erase a witnessed location.'};
 if(c.phase==='search')return {phase:c.phase,label:c.choice==='attack'&&!known(s)?'Search following the missing visitor':'Investigation of your known body',detail:`The station committed 40 supplies. ${Math.ceil(s.actors.directorate.investigation)} seconds remain.`,counterplay:c.choice==='attack'&&!known(s)?`This body is still unlocated: lower exposure to ${c.trailGoal.toFixed(1)} or less and keep shedding traces by the search deadline. Otherwise prepare for an attack.`:'Your location is known. Prepare anatomy and a perimeter; lowering exposure cannot stop this inspection.',suppliesCommitted:40};
 if(c.phase==='evaded')return {phase:c.phase,label:'Search lost the trail',detail:'This body remains unlocated. The visitor is still dead; the search spent 40 supplies.',counterplay:'Exposed growth can trigger a later investigation. Concealment has not erased the human loss.'};
 return null;
}
export function restoreFirstContact(raw,s){
 if(raw===undefined)return undefined;
 const fail=()=>{throw new Error('The first-contact trail does not reconcile.');};
 if(s.microbialOrigin?.version!==4||s.microbialOrigin.stage!=='emerged'||!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).sort().join()!==[...fields,...(raw.version===2?['hunt']:[])].sort().join()||![1,2].includes(raw.version)||!s.sites.some(t=>t.id===raw.siteId)||!['approach','quiet','contact','report','search','located','evaded','done'].includes(raw.phase))fail();
 const finite=x=>Number.isFinite(x)&&x>=0;
 if(!finite(raw.startedAt)||raw.startedAt>s.elapsed||!finite(raw.progress)||!finite(raw.leadSeconds)||raw.leadSeconds<45||raw.leadSeconds>240||raw.progress>raw.leadSeconds||!finite(raw.reportSeconds)||raw.reportSeconds>30||![0,40].includes(raw.suppliesCommitted))fail();
 if(![null,'withdraw','observe','display','attack',...(raw.version===2?['capture']:[])].includes(raw.choice))fail();
 for(const key of ['searchAt','resolvedAt'])if(raw[key]!==null&&(!finite(raw[key])||raw[key]<raw.startedAt||raw[key]>s.elapsed))fail();
 for(const key of ['searchExposure','trailGoal'])if(raw[key]!==null&&(!finite(raw[key])||raw[key]>100))fail();
 if(['approach','quiet'].includes(raw.phase)&&(s.flags.encounter||raw.choice!==null||raw.suppliesCommitted!==0||raw.resolvedAt!==null))fail();
 if(raw.phase==='quiet'&&raw.progress!==0)fail();
 if(raw.phase==='contact'&&raw.progress!==raw.leadSeconds)fail();
 if(['report','search','located','evaded'].includes(raw.phase)&&!['attack','display',...(raw.version===2?['capture']:[])].includes(raw.choice))fail();
 if(raw.suppliesCommitted===0&&(raw.searchAt!==null||raw.searchExposure!==null||raw.trailGoal!==null))fail();
 if(raw.phase==='contact'&&(!s.flags.encounter||s.event?.id!=='encounter'||raw.choice!==null))fail();
 if(['report','search','located','evaded','done'].includes(raw.phase)&&(!s.flags.encounter||raw.choice===null||raw.resolvedAt===null))fail();
 if(raw.choice==='attack'&&!s.flags.visitorLost||raw.choice==='display'&&!known(s,raw.siteId))fail();
 if(raw.choice==='capture'&&(!['held','incorporated'].includes(s.visitorCustody?.state)||s.visitorCustody.siteId!==raw.siteId||s.flags.visitorLost))fail();
 if(raw.suppliesCommitted===40&&(raw.searchAt===null||raw.searchExposure===null||raw.trailGoal!==Math.max(0,raw.searchExposure-8)))fail();
 if(['search','located','evaded'].includes(raw.phase)&&raw.suppliesCommitted!==40)fail();
 if(raw.phase==='search'&&!(s.actors.directorate.investigation>0)||raw.phase==='evaded'&&!['attack','capture','display'].includes(raw.choice))fail();
 if(raw.version===2){if(!s.localHabitat)fail();restoreFirstHunt(raw.hunt,s,raw);}
 return structuredClone(raw);
}

function firstContactV2View(s){
 const c=s.firstContact,h=c.hunt,d=s.actors.directorate,t=s.sites.find(x=>x.id===c.siteId),extras=firstHuntView(s);
 const listening=distributedBodyOperatingCount(s,c.siteId,'senses')>0;
 const common={phase:c.phase,version:2,siteId:c.siteId,siteName:t?.name||'your original body',listening,...extras};
 if(c.phase==='quiet')return {...common,label:h.returnSeconds>0?'Visitor returning to the station':'No visitor at your roots',detail:h.returnSeconds>0?`The visitor is alive and away for at least ${Math.ceil(h.returnSeconds)} seconds. Prepare or remain concealed.`:'Your body has not been located. Feeding can leave a trail toward it.',counterplay:'Study movement, prepare a restraint, or brace two feeding tendrils before inviting contact.'};
 if(c.phase==='approach')return {...common,label:listening?'A visitor follows the feeding outlet':'Movement along the feeding outlet',detail:`A visitor follows disturbed material toward ${common.siteName}. About ${Math.ceil(c.leadSeconds-c.progress)} seconds of exposed feeding remain before contact.`,counterplay:'Conceal growth to interrupt the approach while you prepare. The local residue remains until buried.',progress:c.progress/c.leadSeconds,remaining:c.leadSeconds-c.progress};
 if(c.phase==='contact')return {...common,label:'A visitor at the feeding outlet',detail:'The visitor is alive. Your prepared anatomy determines whether you can restrain them.',counterplay:extras.huntReason||'The prepared strike is available. Killing them will trigger a missed check-in and leave remains.'};
 if(c.phase==='report'&&c.choice==='capture')return {...common,label:'A living captive has missed their route',detail:`${s.visitorCustody?.state==='incorporated'?'The missing visitor’s identity has ended in living neural tissue. No food was credited.':'One visitor is held alive. No death or food has been credited.'} The missed check-in is due in ${Math.ceil(c.reportSeconds)} seconds.`,counterplay:s.visitorCustody?.state==='incorporated'?'Supply the developing neural meld while managing the unchanged search. The retained tissue cannot also become the same visitor’s food reward.':'Process the captive for material, retain living neural tissue, release them alive with knowledge of your location, or keep them while managing the search.'};
 if(c.phase==='report')return {...common,label:c.choice==='attack'?'The station is waiting for a check-in':'A witness carries your location',detail:c.choice==='attack'?`One visitor is dead. Their material is being processed by your digestion, not instantly converted to tissue. The missed check-in is due in ${Math.ceil(c.reportSeconds)} seconds.`:'The visitor escaped with the precise body location.',counterplay:c.choice==='attack'?'Bury the residue and quiet the feeding trail before the search arrives. The death remains recorded.':'Prepare defense or relocation. A witness cannot be made to forget by hiding.'};
 if(c.phase==='search')return {...common,label:noticedV2(s)?'Inspection of a witnessed body':'Search along the missing visitor’s route',detail:`The station spent 40 supplies. ${Math.ceil(d.investigation)} seconds remain.`,counterplay:(noticedV2(s)?'The location is known. Protect this body or preserve another heart.':extras.evidenceGoal)+' '+firstHuntSearchWarning(s),suppliesCommitted:40};
 if(c.phase==='evaded')return {...common,label:'The search lost the local trail',detail:c.choice==='capture'?(s.visitorCustody?.state==='incorporated'?'The visitor remains missing after incorporation into living tissue. The search spent 40 supplies.':'The visitor is held alive and remains missing. The search spent 40 supplies.'):'The body remains unlocated. The visitor is still dead and 40 station supplies remain spent.',counterplay:'New exposed feeding can create new evidence. Existing human records persist.'};
 if(c.phase==='located')return {...common,label:'Investigators found the body',detail:'The local trail led to your living tissue. Check the local map and recent activity for any sealed feeding connection. An armed response can now target this body.',counterplay:'Prepare defenses or a surviving second heart; lowering exposure cannot erase this location.'};
 return null;
}
function noticedV2(s){return s.actors.directorate.knownSites.includes(s.firstContact.siteId);}

/** Custody owns the person/material transition. This only updates human
 * knowledge, preserving a search or assault that has already been funded. */
export function firstContactCustodyOutcome(s,outcome,api={}){
 const c=s.firstContact;if(c?.version!==2||!['consumed','released','incorporated'].includes(outcome))return;
 if(outcome==='incorporated'){c.choice='capture';c.hunt.evidence.missing=1;api.note?.(s,'The captive’s identity ends in living neural tissue. No food is gained; their missed check-in and the funded search continue.','warning');return;}
 if(outcome==='consumed'){
  c.choice='attack';firstHuntOutcome(s,'attack');
  api.note?.(s,'The held visitor dies during processing. Their material enters digestion; the existing human search schedule does not restart.','warning');
 }else{
  c.choice='display';c.hunt.evidence.missing=0;c.hunt.evidence.witness=1;
  const d=s.actors.directorate;d.awareness=true;if(!d.knownSites.includes(c.siteId))d.knownSites.push(c.siteId);
  if(c.phase==='report')c.reportSeconds=0;
  if(c.phase==='evaded'||c.phase==='done'){c.phase='report';c.reportSeconds=0;}
  api.note?.(s,'The visitor leaves alive with knowledge of this body. No death or food is recorded. Existing funded response time is unchanged.','warning');
 }
}
