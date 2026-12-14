import { HUMAN_AGENDA_ACTORS as ACTORS } from './human-agendas-content.js';
import { civicOperatingBudget } from './civic-finance.js';
import { earthSiteForState } from './earth-setting.js';
import { civicWorkforceFraction, humanTheaterDoctrine, observedHumanResponse } from './campaign-strategy.js';
const rows=x=>Array.isArray(x)?x:[],now=s=>s.elapsed||0,at=(s,id)=>rows(s.sites).find(t=>t.id===id),bank=(s,id)=>s.campaign?.factions?.[id];
const active=o=>['moving','holding','fighting','returning'].includes(o?.status),observed=e=>e.series?.lastObservedAt??e.observedAt;
const harmful=e=>['death','devouring','custody','ecological','military-threat'].includes(e?.kind);
export const HUMAN_FRONT_RULES=Object.freeze({reportCost:6,reportDelay:45,reportLifetime:900,reportLimit:128,reviewInterval:30,retryAfter:180});
export function humanFrontSource(s,t,actorId=t?.owner){return !!t&&!!ACTORS[actorId]&&t.owner===actorId&&t.population>0&&t.industry>0&&!t.ruined&&t.administration!=='rule'&&t.act!==5&&!rows(s.forces?.occupations).some(o=>o.siteId===t.id)&&!rows(s.campaign?.daughters).some(d=>['entrusted','independent'].includes(d.status)&&rows(d.holdings||[d.siteId]).includes(t.id));}
const sources=(s,id)=>rows(s.sites).filter(t=>humanFrontSource(s,t,id));
function severity(s,e){
 if(!harmful(e))return 0;
 if(e.kind==='military-threat')return e.amount>=70?2:e.amount>=40?1:0;
 if(e.kind==='ecological')return e.amount>=.2?2:0;
 const initial=earthSiteForState(s,e.siteId)?.population||at(s,e.siteId)?.population||0;
 const major=Math.max(10,Math.min(1000,initial*.02));
 return e.people>=major?2:e.people>0?1:0;
}
/** Public warnings carry only a witnessed event. They never copy an organ,
 * concealed site, army, casualty outcome or remote tactical target. */
export function createHumanFront(s={},evidence=rows(s.humanAgendas?.evidence)){
 return {version:2,standing:[],createdAt:now(s),lastTickAt:now(s),nextReviewAt:now(s)+30,serial:0,baseline:evidence.map(e=>({id:e.id,observedAt:observed(e)})),broadcasts:[],archivedSpent:Object.fromEntries(Object.keys(ACTORS).map(id=>[id,0]))};
}
const reparative=e=>e?.kind==='working-cooperation';
function strategicConcernResolved(s,c){
 // A native inspected-cooperation receipt attests independent civic rights.
 // Never re-read hidden current control to resurrect a resolved remote alarm;
 // only a newer received actual-harm receipt can invalidate this proof.
 const reports=[...rows(s.humanAgendas?.evidence).filter(e=>e.actorId===c.actorId&&e.siteId===c.siteId).map(e=>({...e,receivedAt:observed(e)})),...rows(s.planetaryResponseNetwork?.reports).filter(r=>r.actorId===c.actorId&&r.siteId===c.siteId&&r.receivedAt<=now(s))];
 const repair=Math.max(-1,...reports.filter(e=>reparative(e)&&observed(e)>c.confirmedAt).map(observed));
 return repair>=0&&!reports.some(e=>harmful(e)&&e.kind!=='military-threat'&&observed(e)>repair);
}
function rememberStrategicReport(s,r,recipient){
 if(r.kind==='military-threat')return; // An unfulfilled threat alone never funds permanent emergency output.
 const m=s.humanAgendas.front,key=x=>x.actorId===recipient.actorId&&x.siteId===r.siteId,prior=m.standing.find(key);
 if(prior&&prior.confirmedAt>=r.observedAt)return;
 const c={actorId:recipient.actorId,siteId:r.siteId,evidenceId:r.evidenceId,confirmedAt:r.observedAt,receivedAt:r.deliveredAt,senderId:r.actorId,witnessId:r.witnessId,recipientSiteId:recipient.siteId,broadcastId:r.id};
 if(prior)Object.assign(prior,c);else if(m.standing.length<Object.keys(ACTORS).length*rows(s.sites).length)m.standing.push(c);
}
export function humanFrontAlarm(s,actorId,siteId=null){
 const remembered=rows(s.humanAgendas?.front?.standing).filter(c=>c.actorId===actorId&&!strategicConcernResolved(s,c));
 const unresolvedLocal=rows(s.humanAgendas?.evidence).filter(e=>e.actorId===actorId&&e.kind!=='military-threat'&&severity(s,e)>=2&&!strategicConcernResolved(s,{actorId,siteId:e.siteId,confirmedAt:observed(e)}));
 const direct=rows(s.humanAgendas?.evidence).filter(e=>e.actorId===actorId&&harmful(e)&&now(s)-observed(e)<=HUMAN_FRONT_RULES.reportLifetime&&(!siteId||e.siteId===siteId||rows(at(s,siteId)?.neighbors).includes(e.siteId)));
 const received=rows(s.humanAgendas?.front?.broadcasts).filter(r=>r.status==='delivered'&&now(s)-r.observedAt<=HUMAN_FRONT_RULES.reportLifetime&&r.recipients.some(x=>x.actorId===actorId&&(!siteId||x.siteId===siteId)));
 const persistent=remembered.length>0||unresolvedLocal.length>0;
 const level=Math.max(persistent?1:0,...direct.map(e=>severity(s,e)),...received.map(r=>r.level));
 return {level,persistent,local:direct.length>0,reported:received.length>0,methods:[...new Set([...direct.map(e=>e.kind),...received.map(r=>r.kind)])],reportIds:received.map(r=>r.id)};
}
/** Native human accounts already measure conventional supply equivalents.
 * Extra emergency output is staffed factory work, not consumed residents or
 * alien food. The ordinary income owner posts this amount to earned once. */
export function humanFrontIncome(s,actorId,baseRate,dt){
 const ordinary=Math.max(0,baseRate||0)*Math.max(0,dt||0),m=s.humanAgendas?.front;
 if(!m||(s.campaign?.act||1)<3||!bank(s,actorId))return ordinary;
 const sites=sources(s,actorId).filter(t=>(t.act||1)<=s.campaign.act),industry=sites.reduce((n,t)=>n+t.industry*civicWorkforceFraction(s,t.id),0);
 const alarm=humanFrontAlarm(s,actorId).level,cap=600+industry*40;
 const emergency=industry*.018*alarm*Math.max(0,dt||0);
 return ordinary+Math.min(emergency,Math.max(0,cap-bank(s,actorId).biomass-ordinary));
}
export function humanFrontBudget(s,actorId,{exceptAdmissionId=null}={}){
 const treasury=Math.max(0,bank(s,actorId)?.biomass||0),groups=rows(s.forces?.groups).filter(g=>g.actorId===actorId),bodies=groups.reduce((n,g)=>n+rows(g.capital).length,0);
 const attacks=rows(s.livingConflict?.plans).filter(p=>p.actorId===actorId&&['preparing','ready'].includes(p.status)&&['strike','interdict','clearance','rescue'].includes(p.kind));
 const militaryPromised=attacks.length?Math.max(...attacks.map(p=>observedHumanResponse(rows(s.livingConflict?.observations).find(e=>e.id===p.observationId),p.kind,actorId).support)):0;
 const civilianPromised=rows(s.humanCoalitions?.admissions).filter(a=>a.actorId===actorId&&a.id!==exceptAdmissionId&&a.status==='active'&&a.nativeId).reduce((n,a)=>{const p=rows(a.nativeSystem==='human-agendas'?s.humanAgendas?.plans:s.institutions?.projects).find(p=>p.id===a.nativeId);return n+(['preparing','building'].includes(p?.status)?Math.max(0,Math.min(a.quota,p.plannedPopulation||p.count||0)-a.moved)*a.feePerPerson:0);},0);
 const promised=militaryPromised+civilianPromised;
 const reserve=s.humanAgendas?.front?Math.max(60+Math.min(120,bodies*3),civicOperatingBudget(s,actorId)?.reserve||0):0;
 return {treasury,reserve,promised,militaryPromised,civilianPromised,available:Math.max(0,treasury-reserve-promised),operatingSites:sources(s,actorId).length};
}
export function humanFrontCanSpend(s,actorId,cost,{commitment=false,emergency=false}={}){
 if(!s.humanAgendas?.front||!ACTORS[actorId])return true;
 const b=humanFrontBudget(s,actorId),floor=emergency?Math.min(12,b.reserve):b.reserve+b.civilianPromised+(commitment?0:b.militaryPromised);
 return Number.isFinite(cost)&&cost>=0&&b.treasury-cost+1e-7>=floor;
}
export function humanFrontSourceCapacity(s,source){return source&&source.population>0&&source.industry>0?Math.max(1,Math.min(24,Math.floor(Math.sqrt(source.population/25)),Math.ceil(source.industry*civicWorkforceFraction(s,source.id)))):0;}
export function humanFrontRecruitReason(s,actorId,source,cost){
 if(!s.humanAgendas?.front||!ACTORS[actorId])return '';
 if(!humanFrontSource(s,source,actorId))return 'No surviving independent workforce can equip this formation.';
 const local=rows(s.forces?.groups).filter(g=>g.actorId===actorId&&(g.location?.siteId===source.id||g.location?.kind==='travel'&&g.location.to===source.id||rows(s.forces?.operations).some(o=>o.id===g.operationId&&o.sourceId===source.id&&active(o)))).reduce((n,g)=>n+rows(g.capital).length,0);
 const capacity=humanFrontSourceCapacity(s,source);
 if(local>=capacity)return 'The surviving local workforce and workshops cannot sustain another formation.';
 return humanFrontCanSpend(s,actorId,cost)?'':'Keep the operating reserve and already promised supply before replacing formations.';
}
/** Remote warnings prepare existing local defenses. Only native local evidence
 * can choose an offensive target, and every body and supply still gets paid. */
export function humanFrontStrategy(s,actorId,base){
 if(!s.humanAgendas?.front||!ACTORS[actorId])return base;
 const alarm=humanFrontAlarm(s,actorId);
 const bound=base?.hungerResponse||rows(s.humanAgendas?.plans).some(p=>p.actorId===actorId&&['protect','reclaim'].includes(p.kind)&&['ready','committed'].includes(p.status)&&p.sourceId===base?.sourceId);
 if(alarm.level&&(!base||base.kind==='defend'&&!bound)){
  const candidates=sources(s,actorId).filter(t=>(t.act||1)<=(s.campaign?.act||1));
  const duties=rows(s.forces?.operations).filter(o=>o.actorId===actorId&&active(o));
  const score=t=>Number(humanFrontAlarm(s,actorId,t.id).local)*100+Number(duties.length<3&&!duties.some(o=>o.sourceId===t.id||o.targetId===t.id))*200+Number(rows(s.humanAgendas?.plans).some(p=>p.actorId===actorId&&p.kind==='evacuate'&&p.sourceId===t.id&&p.status==='preparing'))*150+t.industry*civicWorkforceFraction(s,t.id)+Number(humanTheaterDoctrine(s,t.id).anchor)*20;
  const source=candidates.sort((a,b)=>score(b)-score(a)||a.id.localeCompare(b.id))[0];
  if(source)base={kind:'defend',formId:'warden',sourceId:source.id,targetId:source.id,desiredGroups:alarm.level>1?2:1,support:ACTORS[actorId].support,withdrawAt:.75};
 }
 if(!base)return base;
 const source=at(s,base.sourceId);if(!humanFrontSource(s,source,actorId))return null;
 const doctrine=humanTheaterDoctrine(s,base.sourceId),b=humanFrontBudget(s,actorId);
 const capacity=Math.max(1,Math.min(4,Math.ceil(source.industry*civicWorkforceFraction(s,source.id)/4)));
 return {...base,desiredGroups:Math.min(base.desiredGroups||1,capacity),support:Math.max(20,Math.min(base.support||40,Math.max(20,b.treasury-b.reserve))),withdrawAt:Math.max(base.withdrawAt||.5,doctrine.withdrawAt),purpose:base.purpose||doctrine.defense};
}
/** At most three independently supplied fronts per institutional network.
 * A remote alarm can open a local defense, never a second speculative assault.
 * Returning and exact native objectives still occupy their physical sources. */
export function humanFrontCurrentOperation(s,actorId,proposed){
 const duties=rows(s.forces?.operations).filter(o=>o.actorId===actorId&&active(o));
 if(!s.humanAgendas?.front||!proposed||!humanFrontAlarm(s,actorId).level)return duties[0]||null;
 const matching=duties.find(o=>o.sourceId===proposed.sourceId||o.targetId===proposed.targetId);
 if(matching)return matching;
 if(proposed.kind==='defend'&&duties.length<3&&humanFrontSource(s,at(s,proposed.sourceId),actorId))return null;
 return duties[0]||null;
}
export function humanFrontRetreatReason(s,o){
 if(!s.humanAgendas?.front||!ACTORS[o?.actorId]||!active(o))return '';
 if(!humanFrontSource(s,at(s,o.sourceId),o.actorId))return 'The supporting workforce or workshops were lost; surviving formations disengage rather than respawn.';
 if(o.kind==='defend')return '';
 const elapsed=now(s)-o.startedAt;
 if(elapsed>=150&&o.progress<o.duration*.25&&o.losses>o.initialCapital*.12)return 'The observed assault is losing materiel without reaching its objective; preserve survivors and rebuild supply.';
 if(o.support<Math.max(4,o.initialSupport*.12)&&o.progress<o.duration*.8)return 'The attack cannot finish on its remaining carried supply; withdraw before the formation is stranded.';
 return '';
}
export function humanFrontTick(s,dt,api={}){
 const m=s.humanAgendas?.front;if(!m||s.ending||!(dt>0)||now(s)<=m.lastTickAt)return;m.lastTickAt=now(s);
 for(const r of m.broadcasts)if(r.status==='travelling'&&now(s)>=r.arrivesAt){
  r.status='delivered';r.deliveredAt=now(s);
  for(const x of r.recipients)rememberStrategicReport(s,r,x);
  for(const x of r.recipients){const b=bank(s,x.actorId);if(b&&humanFrontSource(s,at(s,x.siteId),x.actorId)){b.awareness=true;if(!rows(b.knownSites).includes(r.siteId))b.knownSites.push(r.siteId);}}
  if(at(s,r.siteId)?.discovered)api.note?.(s,`Reports of ${r.kind==='military-threat'?'the attack':r.kind==='ecological'?'lost living terrain':'mass harm'} at ${at(s,r.siteId).name} reach other continents. Surviving authorities prepare their own ports, refuges and industry; the warning reveals no hidden anatomy.`,'warning');
 }
 if(now(s)<m.nextReviewAt)return;m.nextReviewAt=now(s)+HUMAN_FRONT_RULES.reviewInterval;
 // Retire only expired delivery records; paid totals remain in the source account.
 const retire=m.broadcasts.filter(r=>r.status==='delivered'&&now(s)-r.observedAt>HUMAN_FRONT_RULES.reportLifetime&&!m.standing.some(c=>c.broadcastId===r.id)).slice(0,Math.max(0,m.broadcasts.length-32));
 for(const r of retire)m.archivedSpent[r.actorId]+=r.cost;
 m.broadcasts=m.broadcasts.filter(r=>!retire.includes(r));
 const candidates=rows(s.humanAgendas?.evidence).filter(e=>severity(s,e)>=2&&observed(e)>=m.createdAt&&now(s)-observed(e)<=180&&!m.baseline.some(b=>b.id===e.id&&b.observedAt>=observed(e)));
 for(const e of candidates){
  const sourceKey=x=>JSON.stringify(x?.source);
  if(m.broadcasts.some(r=>sourceKey(rows(s.humanAgendas.evidence).find(x=>x.id===r.evidenceId))===sourceKey(e)&&r.observedAt>=observed(e)))continue;
  const prior=m.broadcasts.filter(r=>r.evidenceId===e.id).at(-1);
  if(prior&&(observed(e)<=prior.observedAt||now(s)-prior.sentAt<180||e.people<Math.max(1,prior.people)*2&&e.amount<prior.amount+.2))continue;
  if(m.broadcasts.length>=HUMAN_FRONT_RULES.reportLimit)break;
  const source=at(s,e.series?.lastWitnessId||e.witnessId);if(!humanFrontSource(s,source,e.actorId)||!humanFrontCanSpend(s,e.actorId,HUMAN_FRONT_RULES.reportCost,{emergency:true}))continue;
  const recipients=rows(s.sites).filter(t=>humanFrontSource(s,t)&&t.id!==source.id).map(t=>({actorId:t.owner,siteId:t.id}));if(!recipients.length)continue;
  const b=bank(s,e.actorId);b.biomass-=HUMAN_FRONT_RULES.reportCost;b.spent+=HUMAN_FRONT_RULES.reportCost;
  m.broadcasts.push({id:`human-alarm-${++m.serial}`,actorId:e.actorId,evidenceId:e.id,siteId:e.siteId,witnessId:source.id,observedAt:observed(e),kind:e.kind,people:e.people||0,amount:e.amount||0,level:2,cost:HUMAN_FRONT_RULES.reportCost,sentAt:now(s),arrivesAt:now(s)+HUMAN_FRONT_RULES.reportDelay,deliveredAt:null,status:'travelling',recipients});
 }
}
export function humanFrontView(s,siteId=s.selectedSite){
 const t=at(s,siteId),doctrine=humanTheaterDoctrine(s,siteId),known=t?.discovered;
 if(!s.humanAgendas?.front||!known)return null;
 const messages=rows(s.humanAgendas.front.broadcasts).filter(r=>r.status==='delivered'&&(r.siteId===siteId||r.recipients.some(x=>x.siteId===siteId))).slice(-3).map(r=>({kind:r.kind,siteId:r.siteId,sourceName:at(s,r.siteId)?.discovered?at(s,r.siteId).name:'another reported region',receivedAt:r.deliveredAt}));
 const persistent=!!ACTORS[t?.owner]&&humanFrontAlarm(s,t.owner,siteId).persistent;
 return {name:doctrine.name,geography:doctrine.defense,methods:doctrine.methods,alarm:persistent?'Standing preparedness continues after confirmed major harm. It requires a newer received report of inspected, independent civic cooperation to stand down.':messages.length?'Warnings have reached this region. Existing productive communities are funding preparations.':'No public worldwide warning has reached this report.',reports:messages,explanation:'Human supplies come from surviving workers and operating infrastructure. Evacuation, occupation and destruction reduce production; paid reserves and formations are not replaced for free.'};
}
export function restoreHumanFront(raw,s,evidence=rows(s.humanAgendas?.evidence)){
 if(raw===undefined)return createHumanFront(s,evidence);
 const fail=()=>{throw new Error('The sustainable human front record is malformed.');},shape=(x,keys)=>{if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).sort().join(' ')!==keys.split(' ').sort().join(' '))fail();},num=(x,max=1e12)=>{if(typeof x!=='number'||!Number.isFinite(x)||x<0||x>max)fail();},time=x=>num(x,now(s));
 if(raw?.version===1){raw=structuredClone(raw);raw.version=2;raw.standing=[];const model={...s,humanAgendas:{...s.humanAgendas,front:raw}};for(const r of rows(raw.broadcasts).filter(r=>r.status==='delivered'))for(const x of rows(r.recipients))rememberStrategicReport(model,r,x);}
 shape(raw,'version standing createdAt lastTickAt nextReviewAt serial baseline broadcasts archivedSpent');if(raw.version!==2)fail();time(raw.createdAt);time(raw.lastTickAt);num(raw.nextReviewAt,now(s)+30);num(raw.serial,1e9);if(!Number.isInteger(raw.serial)||raw.lastTickAt<raw.createdAt||!Array.isArray(raw.baseline)||raw.baseline.length>4096||!Array.isArray(raw.broadcasts)||raw.broadcasts.length>128)fail();
 const baseline=new Set();for(const b of raw.baseline){shape(b,'id observedAt');const e=evidence.find(e=>e.id===b.id);if(!e||baseline.has(b.id)||b.observedAt>observed(e)||b.observedAt>raw.createdAt)fail();time(b.observedAt);baseline.add(b.id);}
 shape(raw.archivedSpent,Object.keys(ACTORS).join(' '));const paid={...raw.archivedSpent};for(const n of Object.values(paid))num(n);
 const ids=new Set();for(const r of raw.broadcasts){shape(r,'id actorId evidenceId siteId witnessId observedAt kind people amount level cost sentAt arrivesAt deliveredAt status recipients');const e=evidence.find(e=>e.id===r.evidenceId),serial=Number(r.id?.match(/^human-alarm-([1-9]\d*)$/)?.[1]);if(!serial||serial>raw.serial||ids.has(r.id)||!e||r.actorId!==e.actorId||r.siteId!==e.siteId||r.kind!==e.kind||!ACTORS[r.actorId]||!at(s,r.witnessId)||(r.witnessId!==r.siteId&&!rows(at(s,r.witnessId).neighbors).includes(r.siteId))||r.level!==2||r.cost!==6||!['travelling','delivered'].includes(r.status))fail();ids.add(r.id);time(r.observedAt);time(r.sentAt);num(r.people,e.people);num(r.amount,e.amount);if(severity(s,{...e,people:r.people,amount:r.amount})<2)fail();if(r.observedAt<raw.createdAt||r.observedAt>observed(e)||r.sentAt<r.observedAt||r.arrivesAt!==r.sentAt+45)fail();if(r.status==='travelling'){if(r.deliveredAt!==null)fail();}else{time(r.deliveredAt);if(r.deliveredAt<r.arrivesAt)fail();}if(!Array.isArray(r.recipients)||!r.recipients.length||r.recipients.length>rows(s.sites).length)fail();const recipients=new Set();for(const x of r.recipients){shape(x,'actorId siteId');if(!ACTORS[x.actorId]||!at(s,x.siteId)||recipients.has(x.siteId)||x.siteId===r.witnessId)fail();recipients.add(x.siteId);}paid[r.actorId]+=r.cost;}
 if(!Array.isArray(raw.standing)||raw.standing.length>Object.keys(ACTORS).length*rows(s.sites).length)fail();const standingKeys=new Set();
 for(const c of raw.standing){shape(c,'actorId siteId evidenceId confirmedAt receivedAt senderId witnessId recipientSiteId broadcastId');const e=evidence.find(e=>e.id===c.evidenceId),r=raw.broadcasts.find(r=>r.id===c.broadcastId),serial=Number(c.broadcastId?.match(/^human-alarm-([1-9]\d*)$/)?.[1]),key=c.actorId+':'+c.siteId;if(standingKeys.has(key)||!e||!ACTORS[c.actorId]||e.actorId!==c.senderId||e.siteId!==c.siteId||e.kind==='military-threat'||severity(s,e)<2||!at(s,c.witnessId)||!at(s,c.recipientSiteId)||!serial||serial>raw.serial)fail();standingKeys.add(key);time(c.confirmedAt);time(c.receivedAt);if(c.confirmedAt>observed(e)||c.confirmedAt<raw.createdAt||c.receivedAt<c.confirmedAt+45)fail();if(r){if(r.status!=='delivered'||r.evidenceId!==c.evidenceId||r.actorId!==c.senderId||r.witnessId!==c.witnessId||r.observedAt!==c.confirmedAt||r.deliveredAt!==c.receivedAt||!r.recipients.some(x=>x.actorId===c.actorId&&x.siteId===c.recipientSiteId))fail();}else fail();}
 for(const [id,value]of Object.entries(paid))if(value>(bank(s,id)?.spent||0)+1e-7)fail();
 return structuredClone(raw);
}
