import { AMBITION_ORIENTATIONS, ambitionOrientation, AMBITION_CONFLICTS } from './hunger-ambitions-content.js';
import { ORGANS } from './content.js';
import { LATE_ORGANS } from './late-content.js';
import { hungerMarineHabitat } from './hunger-marine.js';
import { SOCIETY_FAMILIES } from './evolution-society-content.js';
import { DAUGHTER_PATTERNS, daughterAt } from './governance.js';
const ALL_ORGANS=[...ORGANS,...LATE_ORGANS], MAX_LIVES=512, MAX_CONFLICTS=128, MAX_HISTORY=16;
const site=(s,id)=>s.sites?.find(t=>t.id===id), daughter=(s,id)=>s.campaign?.daughters?.find(d=>d.id===id);
const records=s=>s.hungerAmbitions?.lives||[], record=(s,id)=>records(s).find(r=>r.actorId===id);
const live=(s,d)=>!!d&&['entrusted','independent'].includes(d.status)&&d.holdings.some(id=>{const t=site(s,id);return t?.owned&&t.owner!=='sibling'&&!t.ruined&&t.health>0&&(t.core||t.organs?.heart||t.organs?.stellar_heart);});
const holds=(s,d,id)=>live(s,d)&&d.holdings.includes(id)&&site(s,id)?.owned&&site(s,id)?.owner!=='sibling'&&!site(s,id)?.ruined&&site(s,id)?.health>0;
const organs=(s,d,id)=>(d?.holdings||[]).filter(t=>holds(s,d,t)).reduce((n,t)=>n+(site(s,t).organs?.[id]||0),0);
const result=(ok,message='')=>({ok,message});
const actual=(s,d)=>{const p=d?.project;return p?{...p,refId:p.id||`${d.id}:${d.decisions}:${p.kind}:${p.siteId}:${p.target}`}:null;};
const evidence=(s,d,p)=>p.kind==='research'?(d.discoveries.includes(p.target)?1:0):p.kind==='expand'?(holds(s,d,p.target)?1:0):holds(s,d,p.siteId)?site(s,p.siteId).organs?.[p.target]||0:0;
const label=p=>p.kind==='research'?({ecology:'ecological knowledge',coordination:'coordination',propagation:'propagation'})[p.target]||p.target:p.kind==='expand'?'a second heart':ALL_ORGANS.find(o=>o.id===p.target)?.name||p.target;
export function createHungerAmbitions(s={}){return {version:2,startedAt:s.elapsed||0,lives:[],conflicts:[],payoff:null};}
function remember(s,r,kind,text){r.history.push({time:s.elapsed,kind,text});if(r.history.length>MAX_HISTORY)r.history.shift();}
function historicalEvidence(s,d){
 const mother=s.lineage?.compact?.status||'none';
 const municipal=(s.governance?.agreements||[]).filter(a=>['access','water-service','joint-project'].includes(a.kind)).map(a=>({id:a.id,status:a.status})).slice(-8);
 const damaged=d.holdings.filter(id=>{const t=site(s,id),b=s.hungerBiosphere?.regions?.[id];return t?.ruined||(b?.overharvestScar||0)>0||(s.dominion?.regions?.[id]?.consumed||0)>0;});
 return {mother,municipal,damaged};
}
function orientation(s,d){
 const e=historicalEvidence(s,d),used=new Set(records(s).map(r=>r.orientation));
 const preferred=d.mandate==='shelter'||e.damaged.length?'refuge-builder':d.mandate==='expand'?'horizon-seeker':e.mother==='breached'||e.municipal.some(a=>a.status==='breached')?'witness':s.campaign?.policies?.mind==='commonwealth'?'willing-unifier':'witness';
 return !used.has(preferred)?preferred:AMBITION_ORIENTATIONS.find(o=>!used.has(o.id))?.id||preferred;
}
function objective(s,r){const d=daughter(s,r.actorId),def=ambitionOrientation(r.orientation),organ=r.recovering?'feeder':r.phase===0?def.organ:def.laterOrgan;return {research:r.recovering?'ecology':r.phase===0?def.research:'coordination',organ,count:organ?organs(s,d,organ)+1:0,holdings:[...d.holdings],proof:null};}
function enroll(s,d){
 if(record(s,d.id)||records(s).length>=MAX_LIVES||!live(s,d))return;
 const r={actorId:d.id,orientation:orientation(s,d),anchorId:d.holdings.find(id=>holds(s,d,id)),startedAt:s.elapsed,phase:0,status:'pursuing',recovering:false,goal:null,current:null,settled:0,completed:[],outcomes:[],responses:[],delay:null,evidence:historicalEvidence(s,d),history:[]};
 r.goal=objective(s,r);records(s).push(r);remember(s,r,'opening',ambitionOrientation(r.orientation).opening);
}
function goalMet(s,r){const d=daughter(s,r.actorId),g=r.goal;return !!g.proof&&d.discoveries.includes(g.research)&&(g.organ?organs(s,d,g.organ)>=g.count:d.holdings.some(id=>!g.holdings.includes(id)&&holds(s,d,id)));}
function snapshotProject(s,r,p){return {refId:`${p.refId}#${r.settled}`,sourceRef:p.refId,kind:p.kind,target:p.target,siteId:p.siteId,cost:p.cost,duration:p.duration,before:evidence(s,daughter(s,r.actorId),p),observedAt:s.elapsed};}
function observe(s,r){
 const d=daughter(s,r.actorId),p=actual(s,d),old=r.current,def=ambitionOrientation(r.orientation);
 if(old&&(!p||p.refId!==old.sourceRef)){
  const success=evidence(s,d,old)>old.before;
  r.settled++;r.outcomes.push({...old,endedAt:s.elapsed,success,phase:r.phase});
  if(r.outcomes.length>12){const index=r.outcomes.findIndex(o=>!r.completed.includes(o.refId)&&o.refId!==r.goal.proof);r.outcomes.splice(index,1);}
  remember(s,r,success?'completed':'interrupted',`${label(old)}: ${old.cost} biomass committed at ${site(s,old.siteId)?.name||old.siteId}; ${success?'a new asset survives under her authority.':'no promised asset survives under her authority. Ordinary settlement remains with its original system.'}`);
  if(success){if(old.kind==='build'&&old.target===r.goal.organ||old.kind==='expand'&&!r.goal.organ)r.goal.proof=old.refId;}
  else if(!r.recovering){r.recovering=true;r.goal=objective(s,r);remember(s,r,'setback',def.setback);}
  r.current=null;
 }
 if(p&&!r.current){r.current=snapshotProject(s,r,p);remember(s,r,'funded',`${def.funded} ${label(p)} has committed ${p.cost} biomass at ${site(s,p.siteId)?.name||p.siteId}.`);}
 if(goalMet(s,r)){
  r.completed.push(r.goal.proof);
  if(r.phase===0){const recovered=r.recovering;r.phase=1;r.recovering=false;r.goal=objective(s,r);remember(s,r,'next-objective',recovered?`Her smaller recovery base is now real. Her next objective is: ${def.later.toLowerCase()}. The earlier interruption stays in her account.`:def.success);}
  else {r.phase=2;r.status='fulfilled';r.current=null;remember(s,r,'callback',def.callback);}
 }
}
function candidates(s,r){const d=daughter(s,r.actorId);return [...new Set((d?.holdings||[]).flatMap(id=>site(s,id)?.neighbors||[]))].filter(id=>{const t=site(s,id);return t?.discovered&&(t.act||1)<=s.campaign.act&&t.act!==5&&!t.owned&&!t.owner&&!t.population&&!t.industry&&!t.lineage;});}
function conflicts(s,api={}){
 const x=s.hungerAmbitions,rows=x.lives.filter(r=>r.status==='pursuing'&&live(s,daughter(s,r.actorId)));
 for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){
  if(x.conflicts.length>=MAX_CONFLICTS)return;
  const [a,b]=[rows[i],rows[j]].sort((a,b)=>a.actorId.localeCompare(b.actorId));
  const source=api.home?.(s)||s.sites.find(t=>t.owned&&t.core&&!daughterAt(s,t));
  const unanswered=r=>!response(s,r,'support')&&!response(s,r,'decline');
  const needsContribution=r=>{const d=daughter(s,r.actorId);if(d.project)return false;const research=DAUGHTER_PATTERNS.find(p=>p.id===r.goal.research&&!d.discoveries.includes(p.id));const organ=ALL_ORGANS.find(o=>o.id===r.goal.organ);return d.holdings.filter(id=>holds(s,d,id)).every(id=>{const t=site(s,id),needed=research?research.cost+80:organ?Math.ceil(organ.cost*1.25**(t.organs[organ.id]||0))+120:280;return t.biomass<needed;});};
  const contested=a.orientation!==b.orientation&&source&&source.biomass<240&&unanswered(a)&&unanswered(b)&&needsContribution(a)&&needsContribution(b);
  const kinds=[contested?'priorities':'reserve'];const common=candidates(s,a).find(id=>candidates(s,b).includes(id));
  if(common&&a.orientation==='horizon-seeker'&&b.orientation==='horizon-seeker'&&a.phase===0&&b.phase===0)kinds.push('route');
  for(const kind of kinds){if(x.conflicts.some(c=>c.aId===a.actorId&&c.bId===b.actorId&&c.kind===kind))continue;
   x.conflicts.push({id:`ambition-conflict-${x.conflicts.length+1}`,kind,aId:a.actorId,bId:b.actorId,targetId:kind==='route'?common:null,startedAt:s.elapsed,aPhase:a.phase,bPhase:b.phase,resolution:null});
  }
 }
}
/** Observer only: no independent clock, stock, refunds, grants, or catch-up rewards. */
export function hungerAmbitionsTick(s,f={},dt=0,api={}){
 if(!s.hungerAmbitions||s.ending)return;
 for(const d of s.campaign?.daughters||[])enroll(s,d);
 for(const r of records(s)){
  const d=daughter(s,r.actorId);
  if(!live(s,d)){if(r.status!=='retained'){r.status='retained';r.current=null;r.delay=null;remember(s,r,'retained','Her independent living authority no longer survives. This ambition retains its history and grants no successor command.');}continue;}
  if(r.status==='retained')continue;
  if(r.phase>=2){
   const supported=r.completed.every(id=>{const p=r.outcomes.find(o=>o.refId===id);return p&&evidence(s,d,p)>p.before&&(f.siteRates?.[p.kind==='expand'?p.target:p.siteId]?.maintenanceFactor??1)>.5;});
   const next=supported?'fulfilled':'suspended';if(r.status!==next){r.status=next;remember(s,r,next==='suspended'?'suspended':'restored',supported?'Her completed undertaking again has surviving, maintained assets under her own authority.':'An asset behind her completed undertaking has been lost, changed owner, or lost ordinary maintenance. The earlier paid achievement remains history, but it no longer supports a current promise.');}continue;
  }
  if(r.delay){const other=record(s,r.delay.actorId);if(!other||other.phase!==r.delay.phase||other.status==='retained'||other.settled>r.delay.settled){r.delay=null;remember(s,r,'delay-ended','The other undertaking has an outcome. She reopens her own request against the ground and reserves that actually remain.');}}
  // A current paid project remains its owner’s work even while this request waits.
  observe(s,r);
 }
 conflicts(s,api);
 payoffTick(s,api);
}
/** Merge ahead of rotating purposes in the existing daughter planner. No command rights. */
export function hungerAmbitionGoals(s,id){const r=record(s,id);if(!r||!live(s,daughter(s,id)))return null;const held=hungerAmbitionHoldReason(s,id);if(held)return {agendaId:r.orientation,anchorId:r.anchorId,goals:[],expand:false,recovering:r.recovering,holdDiscretionary:true,holdReason:held};if(r.status!=='pursuing')return null;return {agendaId:r.orientation,anchorId:r.anchorId,goals:[{id:r.goal.research,count:1},...(r.goal.organ?[{id:r.goal.organ,count:r.goal.count}]:[])],expand:!r.goal.organ,recovering:r.recovering};}
function response(s,r,id){return r.responses.some(a=>a.phase===r.phase&&a.id===id);}
function availability(s,r,api){if(r.status!=='pursuing'||!live(s,daughter(s,r.actorId)))return 'This remembered ambition no longer has a current request.';if(r.delay)return 'Her request waits for the agreed undertaking’s outcome.';return '';}
function choices(s,r,api){const why=availability(s,r,api);if(why)return [];
 return [{id:'support',label:'Give 120 biomass to her reserve',action:'daughter-gift',payload:{id:r.actorId,amount:120},cost:120,consequence:'The ordinary gift pays her actual holding. It buys no authority and does not complete her project.'},{id:'compact',label:'Negotiate limited passage · 60 biomass',action:'daughter-compact',payload:{id:r.actorId},cost:60,consequence:'Ordinary consent and trust requirements apply. Transit remains separate from command.'},{id:'decline',label:'Decline this request',action:null,payload:null,cost:0,consequence:'She keeps this ambition and all unrelated rights. This phase will not ask you for the same gift again.'}].map(o=>({...o,disabledReason:response(s,r,o.id)||o.id==='support'&&response(s,r,'decline')||o.id==='decline'&&response(s,r,'support')?'This answer is already recorded.':o.action&&!api.command?'The ordinary command gateway is unavailable.':''}));
}
function conflictActive(s,c){if(c.resolution)return false;const a=record(s,c.aId),b=record(s,c.bId);if(!a||!b||a.phase!==c.aPhase||b.phase!==c.bPhase||[a,b].some(r=>r.status!=='pursuing'||!live(s,daughter(s,r.actorId))))return false;return c.kind==='route'||![a,b].every(r=>response(s,r,'support')||response(s,r,'decline'));}
export function hungerAmbitionsAction(s,action,p={},api={}){
 if(!action.startsWith('life-world-ambition-'))return null;
 if(action==='life-world-ambition-payoff')return payoffAction(s,p,api);
 if(action==='life-world-ambition-respond'){
  const r=record(s,p.actorId);if(!r||p.phase!==r.phase)return result(false,'This request has changed.');
  const option=choices(s,r,api).find(o=>o.id===p.id);if(!option||option.disabledReason)return result(false,option?.disabledReason||'This request is no longer available.');
  let receipt=null;
  if(option.action){const before= new Set((s.governance?.agreements||[]).map(a=>a.id));const out=api.command(s,option.action,option.payload);if(!out?.ok)return out||result(false,'The ordinary command could not complete.');receipt=option.action==='daughter-compact'?(s.governance?.agreements||[]).find(a=>!before.has(a.id)&&a.kind==='daughter-compact'&&a.participants.includes(r.actorId))?.id||null:null;}
  r.responses.push({phase:r.phase,id:p.id,time:s.elapsed,cost:option.cost,agreementId:receipt});remember(s,r,'response',`${option.label}. ${option.consequence}`);return result(true,option.consequence);
 }
 if(action==='life-world-ambition-delay'){
  const c=s.hungerAmbitions?.conflicts.find(c=>c.id===p.id),r=record(s,p.actorId);if(!c||!conflictActive(s,c)||![c.aId,c.bId].includes(p.actorId)||!r)return result(false,'That negotiation is no longer available.');
  const other=record(s,c.aId===p.actorId?c.bId:c.aId);
  if(r.status!=='pursuing'||other?.status!=='pursuing'||r.delay||other.delay||!live(s,daughter(s,r.actorId))||!live(s,daughter(s,other.actorId)))return result(false,'Both daughters need live, unresolved undertakings and no existing delay.');
  r.delay={actorId:other.actorId,phase:other.phase,settled:other.settled};c.resolution={kind:'delay',actorId:r.actorId,time:s.elapsed};remember(s,r,'delay',AMBITION_CONFLICTS[c.kind].delay);return result(true,'She agrees to defer this request until the other undertaking has an outcome. Existing paid work and unrelated rights continue.');
 }
 return result(false,'Unknown ambition action.');
}
export function hungerAmbitionsView(s,api={},f={}){
 return {available:records(s).length>0,payoff:payoffView(s,api),label:'Ambitions',sourceName:api.home?.(s)?.name||'your primary commanded heart',lives:records(s).map(r=>{
  const d=daughter(s,r.actorId),def=ambitionOrientation(r.orientation),p=actual(s,d);
  const why=r.status==='retained'?'Her living autonomous authority no longer survives.':r.status==='fulfilled'?'Both concrete objectives have surviving paid evidence.':r.status==='suspended'?'A completed asset no longer survives under her maintained authority. Its earlier achievement grants no present benefit.':r.delay?`Her request waits for ${daughter(s,r.delay.actorId)?.name||r.delay.actorId}’s current undertaking to have an outcome.`:p?(f.siteRates?.[p.siteId]?.daughterFactor===0?'Her paid work lacks its ordinary local work supply.':''):!r.goal.organ&&!candidates(s,r).length?'No lawful known empty neighboring ground is available. She keeps her ambition without taking another owner’s body.':'Her next commitment needs her own actual reserve, anatomy, knowledge, and ordinary work supply.';
  return {...structuredClone(r),name:d?.name||r.actorId,orientationName:def.name,projectName:r.recovering?def.fallback:r.phase===0?def.project:def.later,boundary:def.boundary,reason:why,project:p?{...p,label:label(p),siteName:site(s,p.siteId)?.name}:null,choices:choices(s,r,api),evidenceText:`Mother’s compact was ${r.evidence.mother}. ${r.evidence.municipal.length} observed municipal agreements; ${r.evidence.municipal.filter(a=>a.status==='breached').length} were breached. ${r.evidence.damaged.length} of her holdings had recorded ecological damage. These are observed facts from when she formed this ambition.`};
 }),conflicts:(s.hungerAmbitions?.conflicts||[]).map(c=>({...structuredClone(c),...AMBITION_CONFLICTS[c.kind],context:`${ambitionOrientation(record(s,c.aId)?.orientation)?.project || ''}; ${ambitionOrientation(record(s,c.bId)?.orientation)?.project || ''}. The current gifting reserve holds ${Math.floor(api.home?.(s)?.biomass || 0)} biomass. Both gifts require 240; neither daughter owns the other's reserve.`,aName:daughter(s,c.aId)?.name||c.aId,bName:daughter(s,c.bId)?.name||c.bId,targetName:site(s,c.targetId)?.name||null,active:conflictActive(s,c),choices:[c.aId,c.bId].map(id=>({actorId:id,label:`Ask ${daughter(s,id)?.name||id} to wait`,disabledReason:record(s,id)?.delay?'An existing delay is still open.':''}))}))};
}
export function hungerAmbitionsHistory(s){return records(s).map(r=>`${daughter(s,r.actorId)?.name||r.actorId}: ${ambitionOrientation(r.orientation).name}; ${r.phase} of two durable objectives completed, ${r.outcomes.filter(o=>o.success).length} observed paid assets, ${r.outcomes.filter(o=>!o.success).length} interrupted commitments. ${r.responses.filter(a=>a.id==='support').reduce((n,a)=>n+a.cost,0)} biomass given through ordinary gifts. ${r.status}.`);}

/** Strict native crossreferences; legacy imports start observing now, without invented gifts. */
export function restoreHungerAmbitions(raw,s,legacy=false){
 if(legacy)return createHungerAmbitions(s);
 const fail=()=>{throw new Error('Invalid durable daughter ambitions.');};
 const shape=(x,keys)=>{if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).length!==keys.length||keys.some(k=>!Object.hasOwn(x,k)))fail();};
 const number=(n,lo=0,hi=s.elapsed)=>{if(typeof n!=='number'||!Number.isFinite(n)||n<lo||n>hi)fail();};
 const integer=(n,lo=0,hi=1e9)=>{number(n,lo,hi);if(!Number.isSafeInteger(n))fail();};
 const text=(v,max=200)=>{if(typeof v!=='string'||v.length>max)fail();};
 const array=(a,max)=>{if(!Array.isArray(a)||a.length>max)fail();};
 const time=(n,lo=raw.startedAt)=>number(n,lo,s.elapsed);
 const identity=id=>{if(!daughter(s,id))fail();};
 const location=id=>{if(!site(s,id))fail();};
 if(raw?.version===1){shape(raw,['version','startedAt','lives','conflicts']);raw={...raw,version:2,payoff:null};}
 shape(raw,['version','startedAt','lives','conflicts','payoff']);if(raw.version!==2)fail();number(raw.startedAt);array(raw.lives,MAX_LIVES);array(raw.conflicts,MAX_CONFLICTS);
 const lives=new Map();
 function project(p,startedAt,extra=[]){
  shape(p,['refId','sourceRef','kind','target','siteId','cost','duration','before','observedAt',...extra]);text(p.refId);text(p.sourceRef);if(!p.sourceRef||!p.refId.startsWith(`${p.sourceRef}#`)||!/^\d+$/.test(p.refId.slice(p.sourceRef.length+1)))fail();if(!p.refId||!['research','build','expand'].includes(p.kind))fail();location(p.siteId);number(p.cost,Number.EPSILON,1e9);number(p.duration,Number.EPSILON,1e6);integer(p.before,0,8);time(p.observedAt,startedAt);
  if(p.kind==='research'){const def=DAUGHTER_PATTERNS.find(d=>d.id===p.target);if(!def||p.before!==0||p.cost!==def.cost||p.duration!==def.duration)fail();}
  if(p.kind==='build'){const def=ALL_ORGANS.find(o=>o.id===p.target);if(!def||p.before>=8||p.cost!==Math.ceil(def.cost*1.25**p.before)||p.duration!==def.duration)fail();}
  if(p.kind==='expand'){location(p.target);if(!site(s,p.siteId).neighbors.includes(p.target)||p.cost!==200||p.duration!==100||p.before!==0)fail();}
 }
 for(const r of raw.lives){
  shape(r,['actorId','orientation','anchorId','startedAt','phase','status','recovering','goal','current','settled','completed','outcomes','responses','delay','evidence','history']);identity(r.actorId);location(r.anchorId);if(lives.has(r.actorId)||!ambitionOrientation(r.orientation))fail();lives.set(r.actorId,r);time(r.startedAt);integer(r.phase,0,2);if(!['pursuing','fulfilled','suspended','retained'].includes(r.status)||typeof r.recovering!=='boolean'||['fulfilled','suspended'].includes(r.status)&&r.phase!==2||r.status==='pursuing'&&r.phase===2)fail();
  const g=r.goal,def=ambitionOrientation(r.orientation);shape(g,['research','organ','count','holdings','proof']);const organ=r.recovering?'feeder':r.phase===0?def.organ:def.laterOrgan;const research=r.recovering?'ecology':r.phase===0?def.research:'coordination';if(g.organ!==organ||g.research!==research)fail();integer(g.count,organ?1:0,organ?s.sites.length*8+1:0);array(g.holdings,s.sites.length);if(!g.holdings.length||new Set(g.holdings).size!==g.holdings.length)fail();g.holdings.forEach(location);
  integer(r.settled);array(r.outcomes,12);if(r.settled<r.outcomes.length)fail();const refs=new Set();let observed=r.startedAt,total=0;for(const o of r.outcomes){project(o,r.startedAt,['endedAt','success','phase']);time(o.observedAt,observed);observed=o.observedAt;time(o.endedAt,o.observedAt);if(typeof o.success!=='boolean'||refs.has(o.refId))fail();integer(o.phase,0,1);refs.add(o.refId);total+=o.cost;}
  if(r.current!==null){project(r.current,r.startedAt);if(refs.has(r.current.refId)||r.phase>=2)fail();total+=r.current.cost;const p=actual(s,daughter(s,r.actorId));if(p?.refId===r.current.sourceRef&&['kind','target','siteId','cost','duration'].some(k=>p[k]!==r.current[k]))fail();}
  if(total>(daughter(s,r.actorId).spent||0)+1e-6)fail();
  array(r.completed,2);if(r.completed.length!==r.phase||new Set(r.completed).size!==r.completed.length)fail();for(let i=0;i<r.completed.length;i++){const proof=r.outcomes.find(o=>o.refId===r.completed[i]);if(!proof?.success||proof.phase!==i||!['build','expand'].includes(proof.kind))fail();}
  if(g.proof!==null){const o=r.outcomes.find(o=>o.refId===g.proof);if(!o?.success||o.phase!==Math.min(1,r.phase))fail();if(g.organ?(o.kind!=='build'||o.target!==g.organ):o.kind!=='expand')fail();}
  array(r.responses,6);const answers=new Set();let paid=0;for(const a of r.responses){shape(a,['phase','id','time','cost','agreementId']);integer(a.phase,0,Math.min(r.phase,1));time(a.time,r.startedAt);if(!['support','compact','decline'].includes(a.id)||answers.has(`${a.phase}:${a.id}`))fail();answers.add(`${a.phase}:${a.id}`);if(a.cost!==({support:120,compact:60,decline:0})[a.id])fail();paid+=a.cost;if(a.agreementId!==null){const agreement=s.governance?.agreements.find(x=>x.id===a.agreementId);if(a.id!=='compact'||!agreement||agreement.kind!=='daughter-compact'||!agreement.participants.includes(r.actorId))fail();}if(a.id==='compact'&&a.agreementId===null)fail();}
  if([0,1].some(phase=>answers.has(`${phase}:support`)&&answers.has(`${phase}:decline`))||paid>(daughter(s,r.actorId).earned||0)+1e-6)fail();
  if(r.delay!==null){shape(r.delay,['actorId','phase','settled']);identity(r.delay.actorId);if(r.delay.actorId===r.actorId||r.status!=='pursuing')fail();integer(r.delay.phase,0,1);integer(r.delay.settled);}
  shape(r.evidence,['mother','municipal','damaged']);text(r.evidence.mother,40);array(r.evidence.municipal,8);const agreementIds=new Set();for(const e of r.evidence.municipal){shape(e,['id','status']);const a=s.governance?.agreements.find(a=>a.id===e.id);if(!a||!['access','water-service','joint-project'].includes(a.kind)||agreementIds.has(e.id)||!['active','breached','terminated','completed'].includes(e.status))fail();agreementIds.add(e.id);}array(r.evidence.damaged,s.sites.length);if(new Set(r.evidence.damaged).size!==r.evidence.damaged.length)fail();r.evidence.damaged.forEach(location);
  array(r.history,MAX_HISTORY);let last=r.startedAt;for(const h of r.history){shape(h,['time','kind','text']);time(h.time,last);last=h.time;if(!['opening','funded','completed','interrupted','setback','next-objective','callback','retained','delay-ended','response','delay','suspended','restored','care-opened','care-choice','care-outcome'].includes(h.kind))fail();text(h.text,2000);}
 }
 const pairs=new Set();for(let i=0;i<raw.conflicts.length;i++){
  const c=raw.conflicts[i];shape(c,['id','kind','aId','bId','targetId','startedAt','aPhase','bPhase','resolution']);if(c.id!==`ambition-conflict-${i+1}`||!AMBITION_CONFLICTS[c.kind]||!lives.has(c.aId)||!lives.has(c.bId)||c.aId.localeCompare(c.bId)>=0)fail();integer(c.aPhase,0,1);integer(c.bPhase,0,1);const key=`${c.aId}:${c.bId}:${c.kind}`;if(pairs.has(key))fail();pairs.add(key);time(c.startedAt,Math.max(lives.get(c.aId).startedAt,lives.get(c.bId).startedAt));if(c.kind==='route'){location(c.targetId);if([c.aId,c.bId].some(id=>lives.get(id).orientation!=='horizon-seeker'))fail();}else if(c.targetId!==null)fail();
  if(c.resolution!==null){shape(c.resolution,['kind','actorId','time']);if(c.resolution.kind!=='delay'||![c.aId,c.bId].includes(c.resolution.actorId))fail();time(c.resolution.time,c.startedAt);}
 }
 for(const r of raw.lives)if(r.delay){if(!lives.has(r.delay.actorId)||!raw.conflicts.some(c=>c.resolution?.actorId===r.actorId&&[c.aId,c.bId].includes(r.delay.actorId)))fail();const other=lives.get(r.delay.actorId);if(other.delay?.actorId===r.actorId)fail();}
 validatePayoff(raw.payoff,s,raw,fail);
 return structuredClone(raw);
}

// One late follow-through, anchored to an existing daughter, human support
// records and native construction. No parallel stock, clock or work allocator.
const payoffRecord=s=>s.hungerAmbitions?.payoff;
const careService=(s,p)=>(s.hungerServices?.jobs||[]).find(j=>j.id===p?.serviceId);
const carePerson=(s,p)=>(s.hungerMinds?.people||[]).find(r=>r.id===p?.personId);
const careProgress=(s,p)=>({service:careService(s,p)?.serviceSeconds||0,person:carePerson(s,p)?.supportedSeconds||0});
function commandedCare(s,t,api={}){return !!t?.owned&&t.discovered&&!t.ruined&&t.health>0&&t.population>0&&!daughterAt(s,t)&&t.owner!=='sibling'&&!api.authorityReason?.(s,t);}
function careInvalid(s,p,api={}){
 if(!live(s,daughter(s,p.actorId)))return 'Her independent living authority no longer survives.';
 if(!commandedCare(s,site(s,p.siteId),api))return 'The named inhabited support site is no longer available under your command.';
 const service=careService(s,p),person=carePerson(s,p);
 if(p.serviceId&&(!service||['lost','ended'].includes(service.status)||service.siteId!==p.siteId))return 'The named human service ended or was lost.';
 if(p.personId&&(!person||person.status==='lost'||person.siteId!==p.siteId))return 'The named person lost continuity or physically left this support site.';
 return '';
}
export function hungerAmbitionHoldReason(s,id){
 const r=record(s,id);if(r?.delay)return 'She agreed to defer discretionary work until her sister’s undertaking has an outcome.';
 const p=payoffRecord(s);return p?.actorId===id&&p.choice==='delay'&&p.status==='watching'?'She agreed to wait for 60 more actually supported seconds at the named human service and living chamber. Already-funded work and urgent survival continue.':'';
}
function finishPayoff(s,p,outcome,text){p.status='resolved';p.resolvedAt=s.elapsed;p.outcome=outcome;remember(s,record(s,p.actorId),'care-outcome',text);}
function payoffTick(s,api){
 let p=payoffRecord(s);
 if(!p){
  if(s.campaign.act<4)return;
  const r=records(s).find(r=>r.phase===2&&r.status==='fulfilled'&&live(s,daughter(s,r.actorId))&&daughter(s,r.actorId).project);if(!r)return;
  const candidates=s.sites.filter(t=>commandedCare(s,t,api)).map(t=>({t,person:(s.hungerMinds?.people||[]).find(p=>p.siteId===t.id&&['active','suspended'].includes(p.status)),service:(s.hungerServices?.jobs||[]).find(j=>j.siteId===t.id&&['active','suspended'].includes(j.status)&&j.paidUpkeep>0)})).filter(x=>x.person||x.service).sort((a,b)=>Number(!!b.person)-Number(!!a.person));
  const c=candidates[0];if(!c)return;
  const job=daughter(s,r.actorId).project;
  p={actorId:r.actorId,siteId:c.t.id,serviceId:c.service?.id||null,personId:c.person?.id||null,openedAt:s.elapsed,project:{kind:job.kind,target:job.target,siteId:job.siteId,cost:job.cost,duration:job.duration},baseline:{service:c.service?.serviceSeconds||0,person:c.person?.supportedSeconds||0},choice:null,chosenAt:null,status:'offered',sourceId:null,cost:0,organId:null,organBefore:0,buildId:null,resolvedAt:null,outcome:null};
  s.hungerAmbitions.payoff=p;remember(s,r,'care-opened',`${daughter(s,r.actorId).name} has finished both earlier undertakings and now has a real ${job.kind} commitment. “I still want a future,” she says, “but tell me who must keep working while I reach for it.” At ${c.t.name}, ${c.person?SOCIETY_FAMILIES.find(f=>f.id===c.person.householdId)?.elder||'the supported person':'the local service delegates'} asks to keep actual support in the account.`);return;
 }
 if(p.status==='resolved')return;
 const invalid=careInvalid(s,p,api);if(invalid){finishPayoff(s,p,'abandoned',`${invalid} The daughter’s promise is released. The old choice remains recorded; no missing person or service is replaced by this account.`);return;}
 if(p.status!=='watching')return;
 const person=carePerson(s,p),service=careService(s,p),progress=careProgress(s,p);
 if(p.choice==='delay'){const current=daughter(s,p.actorId)?.project;if(current&&['kind','target','siteId','cost','duration'].every(k=>current[k]===p.project[k])){p.baseline=progress;return;}}
 if(p.choice==='reconfigure'){
  const job=s.projects.find(j=>j.id===p.buildId);
  if(job)return;
  if((site(s,p.siteId).organs[p.organId]||0)<=p.organBefore){finishPayoff(s,p,'interrupted','The paid support anatomy was cancelled or lost. The human obligations remain; the daughter will not describe an unfinished organ as protection.');return;}
 }
 const supported=(!p.serviceId||service.status==='active'&&progress.service>=p.baseline.service+60)&&(!p.personId||person.status==='active'&&progress.person>=p.baseline.person+60);
 if(supported){finishPayoff(s,p,'supported',`${daughter(s,p.actorId).name} returns to the account after sixty more seconds of actual human support. ${p.choice==='delay'?'She resumes discretionary plans; her promised delay had a real endpoint.':p.choice==='reconfigure'?'The paid anatomy is installed, and the human support receipts show that both commitments were maintained.':'Her gift remained her property, while the people at the named site also remained supported.'} The earlier strain and any interruption remain in their records.`);}
}
function payoffOffers(s,p,api){
 const why=careInvalid(s,p,api)|| (p.status!=='offered'?'This answer is already recorded.':'') || (s.event||s.ending?'Resolve the current moment first.':'');
 const source=api.home?.(s),organId=hungerMarineHabitat(site(s,p.siteId))?.sunlight===false?'heart':'collector';
 const quote=api.bodyPlanOrganQuote?.(s,organId,p.siteId);
 return [
 {id:'gift',label:'Fund her next independent work',cost:120,sourceId:source?.id,reason:why||(!api.command?'The native gift command is unavailable.':!source||source.biomass<120?'Keep 120 biomass in the actual central gifting reserve.':''),detail:'Transfer 120 biomass through the ordinary daughter gift. It becomes hers. Human upkeep continues from its own named local reserve; this gift never pays it implicitly.'},
 {id:'delay',label:'Ask her to wait for supported human work',cost:0,sourceId:p.siteId,reason:why,detail:'Her already-funded project and urgent self-preservation continue. Afterward she defers discretionary research, expansion and growth until the named service/person records 60 more actually supported seconds after that paid project finishes. You can release the wait explicitly.'},
 {id:'reconfigure',label:`Grow ${organId==='heart'?'a reserve heart':'a collector crown'} beside the human support`,cost:quote?.cost??0,sourceId:p.siteId,organId,reason:why||(!api.command?'The native build command is unavailable.':!quote?'The current native anatomy quote is unavailable.':quote.disabledReason||(s.projects.some(j=>j.kind==='build'&&j.siteId===p.siteId&&j.target===organId)?'Finish the already-funded support organ before adding another.':'')),detail:'Pay the current ordinary organ price at this exact site. It consumes real space, attention and construction power. Benefits begin only after installation; civic permissions and existing upkeep remain.'}
 ];
}
function payoffAction(s,p,api){
 const record=payoffRecord(s);if(!record||p.actorId!==record.actorId)return result(false,'Choose the current named daughter and human commitment.');
 if(p.id==='resume'){
  if(s.event||s.ending)return result(false,'Resolve the current moment first.');
  if(record.choice!=='delay'||record.status!=='watching')return result(false,'No negotiated support wait remains open.');
  finishPayoff(s,record,'released','You release the negotiated wait before its human support target is met. She can resume discretionary work; the unfulfilled support promise and the existing human obligations remain recorded.');return result(true);
 }
 const option=payoffOffers(s,record,api).find(o=>o.id===p.id);if(!option||option.reason)return result(false,option?.reason||'Choose a current concrete response.');
 if(!Number.isFinite(p.maxCost)||p.maxCost<option.cost)return result(false,'Review the current price; it exceeds the supplied spending ceiling.');
 let out={ok:true},before=0;
 if(p.id==='gift')out=api.command(s,'daughter-gift',{id:record.actorId,amount:120});
 if(p.id==='reconfigure'){before=site(s,record.siteId).organs[option.organId]||0;out=api.command(s,'build',{id:option.organId,siteId:record.siteId});}
 if(!out?.ok)return out||result(false,'The native command did not complete.');
 record.choice=p.id;record.chosenAt=s.elapsed;record.status='watching';record.sourceId=option.sourceId;record.cost=option.cost;record.baseline=careProgress(s,record);
 if(p.id==='reconfigure'){record.organId=option.organId;record.organBefore=before;record.buildId=s.projects.findLast(j=>j.kind==='build'&&j.target===option.organId&&j.siteId===record.siteId)?.id||null;}
 remember(s,s.hungerAmbitions.lives.find(r=>r.actorId===record.actorId),'care-choice',`${option.label}. ${option.cost} biomass from ${site(s,option.sourceId)?.name||'the named reserve'}. ${option.detail}`);return result(true,'The concrete choice is recorded. Existing support and ordinary native work remain accountable.');
}
function payoffView(s,api){const p=payoffRecord(s);if(!p)return null;const person=carePerson(s,p),progress=careProgress(s,p),r=record(s,p.actorId);return {...structuredClone(p),name:daughter(s,p.actorId)?.name,siteName:site(s,p.siteId)?.name,projectSiteName:site(s,p.project.siteId)?.name,reason:careInvalid(s,p,api)||(person?.status==='suspended'?'Restore this person’s local upkeep and service power before their supported time can advance.':careService(s,p)?.status==='suspended'?careService(s,p).reason||'Restore the named public service’s upkeep and power.':''),personName:SOCIETY_FAMILIES.find(f=>f.id===person?.householdId)?.elder||null,serviceName:careService(s,p)?.kind||null,localReserve:site(s,p.siteId)?.biomass||0,remaining:Math.max(p.personId?60-(progress.person-p.baseline.person):0,p.serviceId?60-(progress.service-p.baseline.service):0,0),holdReason:hungerAmbitionHoldReason(s,p.actorId),history:r.history.filter(h=>h.kind.startsWith('care-')).map(h=>h.text),choices:payoffOffers(s,p,api).map(o=>({...o,sourceName:site(s,o.sourceId)?.name||'No current gifting reserve'}))};}
function validatePayoff(p,s,raw,fail){
 if(p===null)return;
 const keys='actorId siteId serviceId personId openedAt project baseline choice chosenAt status sourceId cost organId organBefore buildId resolvedAt outcome'.split(' '),exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
 const n=(x,max=1e12)=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=max;
 if(!exact(p,keys)||!raw.lives.some(r=>r.actorId===p.actorId&&r.phase===2)||!site(s,p.siteId)||!n(p.openedAt,s.elapsed)||p.openedAt<raw.startedAt||!['offered','watching','resolved'].includes(p.status)||![null,'gift','delay','reconfigure'].includes(p.choice)||!n(p.cost)||!Number.isInteger(p.organBefore)||p.organBefore<0||p.organBefore>12)fail();
 if(!exact(p.project,['kind','target','siteId','cost','duration'])||!['build','research','expand'].includes(p.project.kind)||!site(s,p.project.siteId)||!n(p.project.cost)||p.project.cost<=0||!n(p.project.duration)||p.project.duration<=0||typeof p.project.target!=='string'||p.project.cost>(daughter(s,p.actorId)?.spent||0))fail();
 const projectDef=p.project.kind==='build'?ALL_ORGANS.find(o=>o.id===p.project.target):p.project.kind==='research'?DAUGHTER_PATTERNS.find(d=>d.id===p.project.target):null;
 if(p.project.kind==='expand'? !site(s,p.project.target)||p.project.cost!==200||p.project.duration!==100 : !projectDef||p.project.duration!==projectDef.duration||(p.project.kind==='research'?p.project.cost!==projectDef.cost:!Array.from({length:8},(_,i)=>Math.ceil(projectDef.cost*1.25**i)).includes(p.project.cost)))fail();
 if(!exact(p.baseline,['service','person'])||!n(p.baseline.service)||!n(p.baseline.person)||!p.serviceId&&!p.personId||p.serviceId!==null&&typeof p.serviceId!=='string'||p.personId!==null&&typeof p.personId!=='string')fail();
 const service=careService(s,p),person=carePerson(s,p);
 if(p.serviceId&&(!service||service.siteId!==p.siteId||p.baseline.service>service.serviceSeconds)||p.personId&&(!person||p.baseline.person>person.supportedSeconds))fail();
 if(p.choice===null&&(p.chosenAt!==null||p.cost!==0||p.sourceId!==null)||p.status==='offered'&&p.choice!==null||p.status==='watching'&&!p.choice||p.outcome==='supported'&&!p.choice)fail();
 if(p.choice){if(!n(p.chosenAt,s.elapsed)||p.chosenAt<p.openedAt||!site(s,p.sourceId)||p.cost!==({gift:120,delay:0,reconfigure:p.cost})[p.choice])fail();}
 if(p.choice==='reconfigure'){if(!['collector','heart'].includes(p.organId)||p.sourceId!==p.siteId||p.cost!==Math.ceil(ALL_ORGANS.find(o=>o.id===p.organId).cost*1.25**p.organBefore)||typeof p.buildId!=='string'||!/^p\d+$/.test(p.buildId))fail();}else if(p.organId!==null||p.buildId!==null||p.organBefore!==0)fail();
 if(p.choice==='delay'&&p.sourceId!==p.siteId)fail();
 if(p.choice==='gift'&&p.cost+raw.lives.find(r=>r.actorId===p.actorId).responses.reduce((n,r)=>n+r.cost,0)>(daughter(s,p.actorId)?.earned||0))fail();
 if(p.status==='resolved'){if(!n(p.resolvedAt,s.elapsed)||p.resolvedAt<(p.chosenAt??p.openedAt)||!['supported','interrupted','abandoned','released'].includes(p.outcome))fail();}else if(p.resolvedAt!==null||p.outcome!==null)fail();
}
