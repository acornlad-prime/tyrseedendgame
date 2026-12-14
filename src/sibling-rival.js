import { ORGANS } from './content.js';
import { WORLD_SITES } from './world-content.js';
import { anatomyBuildReason } from './anatomy.js';
import { daughterAt } from './governance.js';
import { groupsAvailable, moveGroupForActor, reserveForceGroups, releaseForceGroups, reservedForceStatus } from './forces.js';
import { endSiblingAccords } from './sibling-diplomacy.js';
import { groupUpkeep } from './adaptations.js';

// Repeated materially funded late-game objectives, never a free technology tree. The
// exact named source owns every construction payment and every possible refund.
export const SIBLING_RIVAL = Object.freeze({ cost:240, duration:180, notice:30, energy:2, bodies:{cultivator:['heart','feeder','feeder','collector'],consumer:['heart','feeder','collector','collector'],wanderer:['heart','feeder','collector','senses'],loyalist:['heart','feeder','collector','cortex']} });
const at=(s,id)=>s.sites.find(t=>t.id===id);
const live=p=>!!p&&['travel','claiming'].includes(p.status);
const own=(s,t)=>!!t&&!s.sibling.fused&&t.owner==='sibling'&&!t.owned&&s.sibling.holdings.includes(t.id)&&t.organs.heart>0;
const note=(s,api,text,tone='story')=>api.note?.(s,text,tone);
const empty=(s,t)=>!!t&&WORLD_SITES.some(d=>d.id===t.id)&&t.act===4&&!t.owner&&!t.owned&&!t.population&&!t.industry&&!t.lineage&&!daughterAt(s,t)&&Object.values(t.organs).every(n=>n===0);
const colony=(s,id)=>s.projects.find(p=>p.kind==='colonize'&&p.target===id);
const bodyCapital=personality=>SIBLING_RIVAL.bodies[personality].reduce((n,id)=>n+ORGANS.find(o=>o.id===id).cost,0);
function fits(s,t,personality=s.sibling.personality) { const copy={...t,organs:{...t.organs}};for(const id of SIBLING_RIVAL.bodies[personality]){if(anatomyBuildReason(s,copy,id))return false;copy.organs[id]++;}return true; }
export function createSiblingRivalry(){return {version:3,serial:0,plan:null,history:[],reviewAt:0,exchanges:[]};}
// One durable aggregate per actual directional land pair. Tactical failures keep
// their short history; successful transfers are never evicted by later failures.
function rememberExchange(rivalry,p){
 if(p.status!=='completed'||p.response!=='compromise')return;
 const serial=+p.id.slice(6),previous=rivalry.exchanges.find(e=>e.sourceId===p.sourceId&&e.targetId===p.targetId);
 if(previous){if(serial<=previous.lastSerial)return;previous.count++;previous.cededStock+=p.cededStock;previous.cededCapital+=p.cededCapital;previous.lastAt=p.endedAt;previous.lastSerial=serial;}
 else rivalry.exchanges.push({sourceId:p.sourceId,targetId:p.targetId,count:1,cededStock:p.cededStock,cededCapital:p.cededCapital,firstAt:p.endedAt,lastAt:p.endedAt,lastSerial:serial});
}
export function siblingRivalWorking(s,siteId){const p=s.sibling?.rivalry?.plan;return live(p)&&p.sourceId===siteId;}
export function siblingRivalActive(s){return live(s.sibling?.rivalry?.plan);}
export function siblingRivalLandReason(s,site){const id=typeof site==='string'?site:site?.id,p=s.sibling?.rivalry?.plan;return live(p)&&p.response==='compromise'&&p.targetId===id?'You promised this exact refuge to Bracken in exchange for its old holding. Renounce the compromise before competing for it.':'';}
function lawfulSource(s,t){return own(s,t)&&!t.core&&!t.population&&!t.industry&&!daughterAt(s,t)&&!(s.settlements?.cohorts||[]).some(c=>c.location==='site'&&c.siteId===t.id);}
export function planSiblingRival(s,api={}) {
 const m=s.sibling;if(!m?.awakened||m.fused||s.campaign.act<4||live(m.rivalry.plan)||s.elapsed<m.rivalry.reviewAt||m.project||!m.discoveries.includes('sovereignty')||m.diplomacy.agreements.some(a=>a.status==='negotiating'))return false;
 const choices=[];
 for(const source of s.sites.filter(t=>lawfulSource(s,t)&&t.biomass>=SIBLING_RIVAL.cost+60))for(const id of source.neighbors){const target=at(s,id);if(!empty(s,target)||!target.neighbors.includes(source.id)||!m.knownSites.includes(id)||!fits(s,target))continue;
  const envoy=groupsAvailable(s,'sibling','envoy',source.id).find(g=>g.readiness>=.6)||groupsAvailable(s,'sibling','envoy',target.id).find(g=>g.readiness>=.6);if(!envoy)continue;
  const previous=m.rivalry.history.filter(p=>p.targetId===target.id&&p.status==='abandoned');
  if(previous.some(p=>s.elapsed-p.endedAt<180))continue;
  const score=m.personality==='cultivator'?target.regen*1000+target.baseEnergy:target.feedstock/100+target.baseEnergy;
  choices.push({source,target,envoy,score});
 }
 const choice=choices.sort((a,b)=>b.score-a.score||a.target.id.localeCompare(b.target.id))[0];if(!choice)return false;
 const {source,target,envoy}=choice;
 if(envoy.location.siteId===source.id&&!moveGroupForActor(s,'sibling',envoy.id,target.id,api).ok)return false;
 source.biomass-=SIBLING_RIVAL.cost;m.spent+=SIBLING_RIVAL.cost;
 if(m.rivalry.plan){m.rivalry.history.push(structuredClone(m.rivalry.plan));if(m.rivalry.history.length>24)m.rivalry.history.shift();}
 const p={id:`rival-${++m.rivalry.serial}`,personality:m.personality,sourceId:source.id,targetId:target.id,envoyId:envoy.id,reservationId:null,status:'travel',response:'pending',cost:SIBLING_RIVAL.cost,duration:SIBLING_RIVAL.duration,progress:0,startedAt:s.elapsed,endedAt:null,refunded:0,lost:0,cededStock:0,cededCapital:0,reason:''};m.rivalry.plan=p;
 target.discovered=true;
 note(s,api,`Bracken stakes a ${p.personality==='cultivator'?'renewable refuge':'concentrated material foothold'} at ${target.name}: ${p.cost} biomass leaves its actual reserve at ${source.name}, escorted by its existing envoy. It offers ${source.name} and its surviving anatomy in exchange for leaving this new refuge to it. You have at least ${SIBLING_RIVAL.notice} seconds before construction can begin; you can accept the territorial compromise or openly compete for the same ground.`);
 return true;
}
export function endSiblingRival(s,api={},destroyed=false,reason='The independent claim is withdrawn.'){
 const p=s.sibling?.rivalry?.plan;if(!live(p))return;
 const source=at(s,p.sourceId);p.refunded=!destroyed&&own(s,source)?p.cost*(1-p.progress/p.duration):0;p.lost=p.cost-p.refunded;
 if(p.refunded)source.biomass+=p.refunded;s.sibling.spent=Math.max(0,s.sibling.spent-p.refunded);s.sibling.lost+=p.lost;
 if(p.reservationId)releaseForceGroups(s,p.reservationId);p.status='abandoned';p.endedAt=s.elapsed;p.reason=reason;s.sibling.rivalry.reviewAt=s.elapsed+60;
 note(s,api,`Bracken’s claim at ${at(s,p.targetId).name} ends. ${reason} ${p.refunded.toFixed(1)} unworked biomass returns only to ${source?.name||'its lost source'}; ${p.lost.toFixed(1)} is lost.`,'warning');
}
export function siblingRivalLostSite(s,siteId,api={}){const p=s.sibling?.rivalry?.plan;if(live(p)&&p.sourceId===siteId)endSiblingRival(s,api,true,'The named construction source was destroyed.');}
export function siblingRivalTick(s,rates,dt,api={}) {
 const p=s.sibling?.rivalry?.plan;if(!live(p))return;
 const source=at(s,p.sourceId),target=at(s,p.targetId),envoy=s.forces.groups.find(g=>g.id===p.envoyId);
 if(!own(s,source)){endSiblingRival(s,api,true,'Its named support body no longer exists under Bracken’s command.');return;}
 if(!empty(s,target)||!fits(s,target)){endSiblingRival(s,api,false,'Another rooted claimant or existing rights now occupy the promised ground. Completed foreign assets are not seized.');return;}
 if(!envoy||envoy.actorId!=='sibling'||envoy.formId!=='envoy'||envoy.operationId){endSiblingRival(s,api,false,'The actual assigned envoy was lost or reassigned.');return;}
 if(envoy.location.kind==='travel'){
  if(envoy.location.from!==p.sourceId||envoy.location.to!==p.targetId)endSiblingRival(s,api,false,'The envoy left the named adjacent route.');
  else p.reason='The paid envoy is still physically traveling to the claim.';
  return;
 }
 if(envoy.location.kind!=='site'||envoy.location.siteId!==p.targetId){endSiblingRival(s,api,false,'The envoy no longer occupies the claimed location.');return;}
 if(!p.reservationId){const reservation=reserveForceGroups(s,{kind:'sibling-rival',jobId:p.id,siteId:p.targetId,groupIds:[envoy.id]});if(!reservation.ok){endSiblingRival(s,api,false,reservation.message);return;}p.reservationId=reservation.reservationId;p.status='claiming';}
 if(!reservedForceStatus(s,p.reservationId).ready){endSiblingRival(s,api,false,'The envoy’s located commitment has become invalid.');return;}
 if(p.response==='compromise'&&!lawfulSource(s,source)){endSiblingRival(s,api,false,'Its promised old holding can no longer be lawfully handed over.');return;}
 const provision=Math.min(source.biomass,Math.max(0,groupUpkeep(envoy)*.01*dt-envoy.biomass));source.biomass-=provision;envoy.biomass+=provision;
 const workWindow=Math.max(0,Math.min(dt,s.elapsed-(p.startedAt+SIBLING_RIVAL.notice)));
 const rate=envoy.readiness>=.6?Math.max(0,Math.min(1,rates?.[p.sourceId]?.projectFactor||0)):0;
 p.reason=!workWindow?'The communicated claim remains open for a reply.':rate<.999?'Construction waits for its actual source energy and a ready local envoy.':colony(s,p.targetId)?'A player root is competing for this exact ground. The first completed body keeps it.':'';
 p.progress=Math.min(p.duration,p.progress+workWindow*rate);
 if(p.progress<p.duration)return;
 // Install paid anatomy only after supplied work and the final physical check.
 target.owner='sibling';target.owned=false;target.discovered=true;target.ruined=false;target.core=false;target.health=1;
 for(const id of SIBLING_RIVAL.bodies[p.personality]){target.organs[id]++;target.organCosts[id].push(ORGANS.find(o=>o.id===id).cost);}
 s.sibling.holdings.push(target.id);s.sibling.lost+=p.cost-bodyCapital(p.personality);p.lost=p.cost-bodyCapital(p.personality);
 releaseForceGroups(s,p.reservationId);
 if(p.response==='compromise'){
  endSiblingAccords(s,api,source.id);
  p.cededStock=source.biomass;p.cededCapital=Object.values(source.organCosts).flat().reduce((n,x)=>n+x,0);
  source.owner=null;source.owned=true;source.discovered=true;s.sibling.holdings=s.sibling.holdings.filter(id=>id!==source.id);
  s.stats.gathered+=p.cededStock+p.cededCapital;s.totalGathered+=p.cededStock+p.cededCapital;s.stats.spent+=p.cededCapital;
  note(s,api,`Bracken completes its paid heart at ${target.name}, then honors the compromise: ${source.name}, ${p.cededStock.toFixed(1)} surviving biomass and ${p.cededCapital.toFixed(1)} embodied material pass to your command. Existing independent formations retain their identities and locations.`);
 }else note(s,api,`Bracken’s existing envoy completes the funded refuge at ${target.name}. Its ${bodyCapital(p.personality)} biomass of actual organs now occupy the ground; a competing unfinished root cannot overwrite this body.`,'warning');
 p.status='completed';p.endedAt=s.elapsed;p.reason='';rememberExchange(s.sibling.rivalry,p);s.sibling.cooldown=20;s.sibling.rivalry.reviewAt=s.elapsed+90;
}
function compromiseReason(s,p){if(!live(p))return 'No live rival claim awaits an answer.';if(p.response==='compromise')return 'The territorial compromise is already accepted.';if(!lawfulSource(s,at(s,p.sourceId)))return 'The exact old holding cannot be lawfully transferred.';if(colony(s,p.targetId))return 'Cancel your conflicting root project before promising this exact territory to Bracken.';return '';}
export function siblingRivalAction(s,action,payload={},api={}){
 if(!['sibling-rival-compromise','sibling-rival-oppose'].includes(action))return null;
 const p=s.sibling?.rivalry?.plan;if(!live(p)||s.sibling.fused)return {ok:false,message:'No live independent claim awaits your answer.'};
 if(payload.id&&payload.id!==p.id)return {ok:false,message:'That is not the current rival claim.'};
 if(action==='sibling-rival-compromise'){
  const problem=compromiseReason(s,p);if(problem)return {ok:false,message:problem};if(p.response==='compromise')return {ok:false,message:'The territorial compromise is already accepted.'};
  p.response='compromise';s.sibling.relation=Math.min(100,s.sibling.relation+10);
  note(s,api,`You leave ${at(s,p.targetId).name} to Bracken. It promises the exact old body at ${at(s,p.sourceId).name} after its replacement heart is functioning. Neither territory changes hands before the funded work completes.`);
 }else{
  if(p.response==='oppose')return {ok:false,message:'Your opposition is already recorded.'};
  const renounced=p.response==='compromise';p.response='oppose';s.sibling.relation=Math.max(-100,s.sibling.relation-(renounced?20:10));
  note(s,api,`${renounced?'You renounce the accepted territorial exchange.':'You reject Bracken’s territorial compromise.'} Its paid claim continues, but you may fund a competing root at ${at(s,p.targetId).name}. Existing completed bodies will be respected.`,'warning');
 }
 return {ok:true};
}
export function siblingRivalView(s){const p=s.sibling?.rivalry?.plan;if(!p)return null;return {...structuredClone(p),sourceName:at(s,p.sourceId)?.name,targetName:at(s,p.targetId)?.name,noticeRemaining:live(p)?Math.max(0,p.startedAt+SIBLING_RIVAL.notice-s.elapsed):0,compromiseReason:compromiseReason(s,p),opposeReason:!live(p)?'This claim has ended.':p.response==='oppose'?'Opposition already recorded.':'',conflictingProjectId:colony(s,p.targetId)?.id||null,energy:SIBLING_RIVAL.energy};}
export function restoreSiblingRivalry(raw,s,legacy=false){
 if(legacy)return createSiblingRivalry();
 const fail=()=>{throw new Error('Bracken’s rival objective record is malformed.');};
 const shape=(o,keys)=>{if(!o||typeof o!=='object'||Array.isArray(o)||![Object.prototype,null].includes(Object.getPrototypeOf(o))||Object.keys(o).length!==keys.length||keys.some(k=>!Object.hasOwn(o,k)))fail();};
 const num=(n,min=0,max=1e12)=>{if(typeof n!=='number'||!Number.isFinite(n)||n<min||n>max)fail();};
 const old=raw?.version===1;shape(raw,old?['version','serial','plan']:raw?.version===2?['version','serial','plan','history','reviewAt']:['version','serial','plan','history','reviewAt','exchanges']);if(![1,2,3].includes(raw.version)||!Number.isSafeInteger(raw.serial)||raw.serial<0||raw.serial>1e9||old&&raw.serial>1||raw.serial===0&&raw.plan!==null||raw.serial>0&&raw.plan===null)fail();
 const history=old?[]:raw.history;if(!Array.isArray(history)||history.length>24)fail();if(!old)num(raw.reviewAt,0,s.elapsed+90);
 const ids=new Set();for(const p of [...history,...(raw.plan?[raw.plan]:[])]){if(ids.has(p.id))fail();ids.add(p.id);shape(p,['id','personality','sourceId','targetId','envoyId','reservationId','status','response','cost','duration','progress','startedAt','endedAt','refunded','lost','cededStock','cededCapital','reason']);
  if(!/^rival-[1-9]\d*$/.test(p.id)||+p.id.slice(6)>raw.serial||p===raw.plan&&+p.id.slice(6)!==raw.serial||history.includes(p)&&live(p)||!['cultivator','consumer','wanderer','loyalist'].includes(p.personality)||!at(s,p.sourceId)?.neighbors.includes(p.targetId)||!at(s,p.targetId)?.neighbors.includes(p.sourceId)||at(s,p.targetId)?.act!==4||!/^g[1-9]\d*$/.test(p.envoyId)||p.reservationId!==null&&!/^q[1-9]\d*$/.test(p.reservationId)||!['travel','claiming','completed','abandoned'].includes(p.status)||!['pending','compromise','oppose'].includes(p.response)||p.cost!==240||p.duration!==180)fail();
  num(p.progress,0,180);num(p.startedAt,0,s.elapsed);num(p.refunded,0,240);num(p.lost,0,240);num(p.cededStock);num(p.cededCapital);if(typeof p.reason!=='string'||p.reason.length>600)fail();
  if(p.progress>Math.max(0,s.elapsed-p.startedAt-30)+1e-6||live(p)!==(p.endedAt===null))fail();if(p.endedAt!==null)num(p.endedAt,p.startedAt,s.elapsed);
  if(p.status==='travel'&&(p.reservationId!==null||p.progress!==0)||p.status==='claiming'&&p.reservationId===null||live(p)&&(p.progress>=180||p.refunded||p.lost||p.cededStock||p.cededCapital)||p.status==='completed'&&(p.progress!==180||p.refunded||p.lost!==240-bodyCapital(p.personality))||p.status==='abandoned'&&(Math.abs(p.refunded+p.lost-240)>1e-6||p.refunded>240*(1-p.progress/180)+1e-6)||p.status!=='completed'&&(p.cededStock||p.cededCapital)||p.response!=='compromise'&&(p.cededStock||p.cededCapital))fail();
 }
 const result={...structuredClone(raw),version:3,history:structuredClone(history),reviewAt:old?0:raw.reviewAt,exchanges:[]};
 const retained=[...history,...(raw.plan?[raw.plan]:[])].filter(p=>p.status==='completed'&&p.response==='compromise');
 if(raw.version<3){for(const p of retained.sort((a,b)=>+a.id.slice(6)-+b.id.slice(6)))rememberExchange(result,p);return result;}
 if(!Array.isArray(raw.exchanges)||raw.exchanges.length>s.sites.length*s.sites.length)fail();const pairs=new Set();let count=0;
 for(const e of raw.exchanges){
  shape(e,['sourceId','targetId','count','cededStock','cededCapital','firstAt','lastAt','lastSerial']);const key=`${e.sourceId}:${e.targetId}`;
  if(pairs.has(key)||!at(s,e.sourceId)?.neighbors.includes(e.targetId)||!at(s,e.targetId)?.neighbors.includes(e.sourceId)||at(s,e.targetId)?.act!==4||!Number.isSafeInteger(e.count)||!Number.isSafeInteger(e.lastSerial))fail();pairs.add(key);
  num(e.count,1,raw.serial);num(e.lastSerial,e.count,raw.serial);num(e.cededStock);num(e.cededCapital);num(e.firstAt,0,s.elapsed);num(e.lastAt,e.firstAt,s.elapsed);count+=e.count;
  const known=retained.filter(p=>p.sourceId===e.sourceId&&p.targetId===e.targetId);
  const stock=known.reduce((n,p)=>n+p.cededStock,0),capital=known.reduce((n,p)=>n+p.cededCapital,0);
  if(known.length>e.count||known.some(p=>+p.id.slice(6)>e.lastSerial||p.endedAt<e.firstAt||p.endedAt>e.lastAt)||stock>e.cededStock+1e-6||capital>e.cededCapital+1e-6)fail();
  if(known.length===e.count&&(Math.abs(stock-e.cededStock)>1e-6||Math.abs(capital-e.cededCapital)>1e-6||e.firstAt!==Math.min(...known.map(p=>p.endedAt))||e.lastAt!==Math.max(...known.map(p=>p.endedAt))||e.lastSerial!==Math.max(...known.map(p=>+p.id.slice(6)))))fail();
  result.exchanges.push({...e});
 }
 if(count>raw.serial||retained.some(p=>!pairs.has(`${p.sourceId}:${p.targetId}`)))fail();return result;
}
export function validateSiblingRivalLinks(s){const p=s.sibling?.rivalry?.plan;if(!p)return;
 if(+p.envoyId.slice(1)>s.forces.serial||p.reservationId!==null&&+p.reservationId.slice(1)>s.forces.serial)throw new Error('Bracken’s rival plan invents a physical identity.');
 
 if(live(p)){const g=s.forces.groups.find(g=>g.id===p.envoyId);if(p.status==='travel'&&(s.forces.reservations.some(r=>r.groupIds.includes(p.envoyId))||g&&(g.location.kind==='travel'?g.location.from!==p.sourceId||g.location.to!==p.targetId:g.location.kind!=='site'||g.location.siteId!==p.targetId)))throw new Error('Bracken’s rival envoy has another assignment or route.');if(!s.sibling.awakened||s.sibling.fused||s.sibling.project||s.sibling.diplomacy.agreements.some(a=>a.status==='negotiating')||g&&(g.actorId!=='sibling'||g.formId!=='envoy'))throw new Error('Bracken’s rival plan has conflicting authority or work.');}
}
