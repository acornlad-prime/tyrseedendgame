import { regionalCampaignScale } from './region-scale.js';
import { BLOCS } from './world-content.js';
import { humanTransportQuote, humanTransportSupported } from './human-coalition-transport.js';
import { groupsAvailable, launchOperation, operationReason } from './forces.js';
import { groupModifiers } from './adaptations.js';
import { CREATURES } from './content.js';
import { LATE_CREATURES } from './late-content.js';
import { livingConflictLinkReason } from './living-conflict-links.js';
const forms=[...CREATURES,...LATE_CREATURES],at=(s,id)=>s.sites.find(t=>t.id===id),bank=(s,id)=>s.campaign?.factions?.[id],sum=a=>a.reduce((n,x)=>n+x,0),ongoing=j=>['preparing','travelling','returning','stranded'].includes(j.status);
const bad=reason=>({ok:false,reason,message:reason});
const power=g=>(forms.find(d=>d.id===g.formId)?.defense??(g.formId==='warden'?2:0))*g.capital.length*g.readiness*groupModifiers(g).strength;
const active=o=>['moving','fighting','holding'].includes(o.status);
const allows=(s,p,api,purpose=p.kind)=>!!api.humanCoalitionAllies?.(s,p.actorId,p.receivingActorId,{coalitionId:p.coalitionId,siteId:p.targetId,purpose:purpose==='passengers'?'aid':purpose});
export const createHumanCoalitionLogistics=(s={})=>({version:1,createdAt:s.elapsed||0,lastTickAt:s.elapsed||0,serial:0,shipments:[]});
export function humanCoalitionDispatchQuote(s,p={},api={}) {
 if(!['aid','passengers','defend','escort','contain'].includes(p.kind)||!bank(s,p.actorId)||!bank(s,p.receivingActorId)||!allows(s,p,api))return bad('This exact coalition route needs active consent from both named human authorities.');
 if(s.ending)return bad('The campaign has ended.');
 const military=['defend','escort','contain'].includes(p.kind),amount=military?(p.amount??40):p.kind==='aid'?(p.amount??40):0;
 if(!Number.isFinite(amount)||amount<0||amount>(military?2000:120000)||p.kind==='aid'&&amount<1)return bad('Commit a finite positive aid cargo or operational supply.');
 if(military){
  const tier=p.transportTier==='regional'?Math.min(regionalCampaignScale(s,at(s,p.sourceId)).multiplier,regionalCampaignScale(s,at(s,p.targetId)).multiplier):1,desired=Math.min(8,Math.ceil(Math.sqrt(tier)));
  const ids=p.groupIds||groupsAvailable(s,p.actorId,null,p.sourceId).filter(g=>power(g)>0&&g.readiness>=.35).slice(0,desired).map(g=>g.id);
  if((s.forces?.operations||[]).some(o=>active(o)&&o.coalitionId===p.coalitionId&&o.actorId===p.actorId&&o.targetId===p.targetId&&o.coalitionPurpose===p.kind))return bad('That actor already has this exact local coalition duty.');
  const spec={transportTier:p.transportTier||'district',actorId:p.actorId,kind:p.kind==='contain'?'secure':'defend',sourceId:p.sourceId,siteId:p.targetId,groupIds:ids,support:amount,withdrawAt:.4,coalitionId:p.coalitionId,coalitionPurpose:p.kind,hostActorId:p.receivingActorId};
  const reason=operationReason(s,spec,api);if(reason)return bad(reason);
  const q=p.sourceId!==p.targetId&&p.kind!=='contain'?humanTransportQuote(s,{...p,scaleMultiplier:null,load:amount+sum(ids.map(id=>sum(s.forces.groups.find(g=>g.id===id).capital)+s.forces.groups.find(g=>g.id===id).biomass))}):null;
  return {ok:true,nativeSystem:'forces',cost:amount+(q?.cost||0),amount,spec,transport:q};
 }
 const q=humanTransportQuote(s,{...p,scaleMultiplier:null,hinterland:!!p.fundingDomainId,load:amount,passengers:p.kind==='passengers'?p.count:0});if(!q.ok)return bad(q.reason);
 if((s.humanCoalitionLogistics?.shipments||[]).length>=256)return bad('The bounded human transport record is full.');
 if((s.humanCoalitionLogistics?.shipments||[]).some(j=>ongoing(j)&&j.coalitionId===p.coalitionId&&j.actorId===p.actorId&&j.targetId===p.targetId&&j.kind===p.kind))return bad('This contributor already has an actual shipment on that coalition route.');
 if(p.kind==='passengers'&&(!api.departHumanPassengers||!api.arriveHumanPassengers||!api.loseHumanPassengers||!p.admissionId))return bad('A paid passenger charter needs its exact civic admission and native manifest handlers.');
 const cost=amount+q.cost;
 if(p.fundingDomainId){
  if(p.kind!=='aid'||!api.quoteHungerDomainCivicAid||!api.debitHungerDomainCivicAid||!api.returnHungerDomainCivicAid)return bad('This hinterland package has no authoritative finite source ledger.');
  const source=api.quoteHungerDomainCivicAid(s,{domainId:p.fundingDomainId,gatewaySiteId:p.sourceId,actorId:p.actorId,targetActorId:p.receivingActorId,coalitionId:p.coalitionId,amount:cost,shipmentId:`human-shipment-${(s.humanCoalitionLogistics?.serial||0)+1}`},api);if(!source?.ok)return bad(source?.reason||source?.message||'The hinterland cannot fund this package.');
 }else if(bank(s,p.actorId).biomass+1e-9<cost)return bad('The contributor must fund this actual cargo and conventional charter from its own reserve.');
 return {ok:true,nativeSystem:'human-coalition-logistics',cost,amount,transport:q};
}
export function dispatchHumanCoalition(s,p={},api={}) {
 const q=humanCoalitionDispatchQuote(s,p,api);if(!q.ok)return q;
 if(q.nativeSystem==='forces'){const result=launchOperation(s,q.spec,api);return result.ok?{...result,id:result.operationId,nativeSystem:q.nativeSystem,cost:q.cost,amount:q.amount}:result;}
 const m=s.humanCoalitionLogistics||=createHumanCoalitionLogistics(s),id=`human-shipment-${m.serial+1}`,b=bank(s,p.actorId);let fundingId=null;
 if(p.fundingDomainId){const result=api.debitHungerDomainCivicAid(s,{domainId:p.fundingDomainId,gatewaySiteId:p.sourceId,actorId:p.actorId,targetActorId:p.receivingActorId,coalitionId:p.coalitionId,amount:q.cost,shipmentId:id},api);if(!result?.ok)return bad(result?.reason||result?.message||'The finite hinterland debit was refused.');fundingId=result.receiptId||result.id;}
 else{b.biomass-=q.cost;b.spent+=q.cost;}
 m.serial++;
 const t=q.transport,j={id,coalitionId:p.coalitionId,actorId:p.actorId,receivingActorId:p.receivingActorId,sourceId:p.sourceId,targetId:p.targetId,kind:p.kind,fundingKind:p.fundingDomainId?'hinterland':'faction',fundingId,fundingDomainId:p.fundingDomainId||null,initialCargo:q.amount,cargo:q.amount,charterCost:t.cost,charterSpent:0,cost:q.cost,capacity:t.capacity,passengerCapacity:t.passengerCapacity,passengers:p.kind==='passengers'?p.count:0,manifestId:null,admissionId:p.admissionId||null,transportTier:t.transportTier,scaleMultiplier:t.scaleMultiplier,mode:t.mode,duration:t.duration,progress:0,returnDuration:0,status:'preparing',startedAt:s.elapsed,departedAt:null,arrivalAt:null,endedAt:null,delivered:0,refund:0,lost:0,reason:''};m.shipments.push(j);
 if(j.kind==='passengers'){
  const result=api.departHumanPassengers(s,{transportId:id,actorId:p.actorId,sourceId:p.sourceId,targetId:p.targetId,admissionId:p.admissionId,count:p.count,includeCohorts:p.includeCohorts===true},{...api,humanPassengerTransport});
  if(!result?.ok){b.biomass+=q.cost;b.spent-=q.cost;j.cargo=0;j.refund=q.cost;j.status='cancelled';j.endedAt=s.elapsed;j.reason=result?.message||'The native passenger manifest was refused.';return bad(j.reason);}
  j.manifestId=result.manifestId;j.passengers=result.count;
 }
 j.charterSpent=j.charterCost;j.status='travelling';j.departedAt=s.elapsed;
 return {ok:true,id,nativeSystem:q.nativeSystem,cost:q.cost,amount:q.amount,passengers:j.passengers,message:'The paid conventional charter departs with its actual manifest. Arrival is still ahead.'};
}
export function humanPassengerTransport(s,id){
 const j=s.humanCoalitionLogistics?.shipments.find(j=>j.id===id&&j.kind==='passengers');if(!j)return null;
 return {id:j.id,actorId:j.actorId,sourceId:j.sourceId,targetId:j.targetId,capacity:j.passengerCapacity,status:j.status==='stranded'?'travelling':j.status,paid:Math.max(0,j.cost-j.refund),departedAt:j.departedAt??j.startedAt,arrivalAt:j.arrivalAt??(j.departedAt??j.startedAt)+j.duration,manifestId:j.manifestId};
}
function refund(s,j,api){
 if(j.fundingKind==='hinterland'){const r=api.returnHungerDomainCivicAid?.(s,{receiptId:j.fundingId,shipmentId:j.id,amount:j.cargo});if(!r?.ok)return false;}
 else{const b=bank(s,j.actorId);b.biomass+=j.cargo;b.spent=Math.max(0,b.spent-j.cargo);}
 j.refund+=j.cargo;j.cargo=0;return true;
}
function lose(s,j,api,reason){
 if(j.kind==='passengers'&&j.manifestId){j.status='lost';const r=api.loseHumanPassengers?.(s,j.manifestId,reason,{...api,humanPassengerTransport});if(!r?.ok){j.status='stranded';j.reason=r?.message||'The native manifest loss could not be recorded.';return;}}
 if(j.fundingKind==='faction')bank(s,j.actorId).lost+=j.cargo;
 j.lost+=j.cargo;j.cargo=0;j.status='lost';j.endedAt=s.elapsed;j.reason=reason;
}
function interception(s,j,dt,api){
 const ends=[j.sourceId,j.targetId],hostile=(s.forces?.groups||[]).filter(g=>g.location.kind==='site'&&ends.includes(g.location.siteId)&&power(g)>0&&g.actorId!==j.actorId&&g.actorId!==j.receivingActorId&&!api.humanCoalitionAllies?.(s,j.actorId,g.actorId,{coalitionId:j.coalitionId,siteId:j.targetId,purpose:'escort'})&&(s.forces.operations||[]).some(o=>o.id===g.operationId&&active(o)&&o.kind!=='defend'&&ends.includes(o.targetId)));
 if(!hostile.length)return false;
 const guards=(s.forces?.groups||[]).filter(g=>g.location.kind==='site'&&ends.includes(g.location.siteId)&&(s.forces.operations||[]).some(o=>o.id===g.operationId&&active(o)&&o.coalitionId===j.coalitionId&&['defend','escort'].includes(o.coalitionPurpose)&&api.humanCoalitionAllies?.(s,j.actorId,g.actorId,{coalitionId:j.coalitionId,siteId:j.targetId,purpose:'escort'})));
 const danger=Math.max(0,sum(hostile.map(power))-sum(guards.map(power)));if(!danger)return false;
 if(j.kind==='passengers'){j.reason='Located hostile formations block the passenger corridor; the charter turns back with its manifest.';return true;}
 const lost=Math.min(j.cargo,danger*.03*dt);j.cargo-=lost;j.lost+=lost;if(j.fundingKind==='faction')bank(s,j.actorId).lost+=lost;
 j.reason='Located hostile formations intercept this route; cargo losses are recorded.';return j.cargo<=1e-9;
}
export function humanCoalitionLogisticsTick(s,forecast={},dt,api={}) {
 const m=s.humanCoalitionLogistics;if(!m||s.ending||!Number.isFinite(dt)||dt<=0)return;
 dt=Math.min(dt,Math.max(0,s.elapsed-m.lastTickAt));if(!dt)return;m.lastTickAt=s.elapsed;
 for(const j of m.shipments.filter(ongoing)){
  if(j.status==='preparing')continue;
  const source=at(s,j.sourceId),target=at(s,j.targetId),sourceOK=humanTransportSupported(s,source,j.actorId),targetOK=humanTransportSupported(s,target,j.receivingActorId)&&allows(s,j,api),cut=livingConflictLinkReason(s,j.sourceId,j.targetId);
  if(j.status==='stranded'){
   if(sourceOK&&!cut){j.status='returning';j.progress=0;j.returnDuration=j.duration;j.reason='A functioning original port can receive the surviving manifest.';}else if(targetOK&&!cut){j.status='travelling';j.progress=0;j.reason='The original consenting destination can safely receive the surviving manifest.';}else if(!sourceOK&&!targetOK){lose(s,j,api,'Both named human endpoints are lost; the stranded charter and its manifest are lost.');}continue;
  }
  const intercepted=interception(s,j,dt,api);
  if(j.kind==='aid'&&j.cargo<=1e-9){lose(s,j,api,'The shipment was lost to located hostile forces.');continue;}
  if(j.status==='travelling'&&(!targetOK||cut||intercepted)){
   if(sourceOK&&!cut){j.status='returning';j.returnDuration=Math.max(1,j.progress);j.progress=0;j.reason ||= 'The receiving authority or consent was lost; surviving cargo turns back.';}
   else{j.status='stranded';j.reason='The paid route is cut and no authorized landing is available.';}continue;
  }
  if(j.status==='returning'&&(!sourceOK||cut)){j.status='stranded';j.reason='The original receiving port for this return is unavailable.';continue;}
  const duration=j.status==='returning'?j.returnDuration:j.duration;j.progress=Math.min(duration,j.progress+dt);if(j.progress<duration)continue;
  const returning=j.status==='returning';j.status=returning?'returned':'arrived';j.arrivalAt=s.elapsed;
  if(j.kind==='passengers'){
   const result=api.arriveHumanPassengers?.(s,j.manifestId,returning?j.sourceId:j.targetId,{...api,humanPassengerTransport});if(!result?.ok){j.status='stranded';j.reason=result?.message||'The original manifest cannot be safely discharged here.';continue;}
  }else if(returning){if(!refund(s,j,api)){j.status='stranded';j.reason='The source ledger cannot accept the physically returned cargo.';continue;}}
  else{const b=bank(s,j.receivingActorId);b.biomass+=j.cargo;b.earned+=j.cargo;j.delivered+=j.cargo;j.cargo=0;}
  j.endedAt=s.elapsed;j.reason=returning?'The surviving manifest returns to its original authority.':'The actual carried manifest reaches the consenting destination.';
 }
}
export function humanCoalitionLogisticsView(s,api={}){
 const visible=id=>!!at(s,id)?.discovered&&typeof api.nativeTargetVisible==='function'&&api.nativeTargetVisible(s,id)===true;
 return (s.humanCoalitionLogistics?.shipments||[]).filter(j=>visible(j.sourceId)&&visible(j.targetId)&&(s.humanCoalitions?.contributions||[]).some(r=>r.nativeSystem==='human-coalition-logistics'&&r.nativeId===j.id)).map(j=>{
  const actorName=BLOCS.find(b=>b.id===j.actorId)?.name,receivingActorName=BLOCS.find(b=>b.id===j.receivingActorId)?.name,reported=!ongoing(j);
  return {id:j.id,coalitionId:j.coalitionId,actorId:j.actorId,receivingActorId:j.receivingActorId,actorName,receivingActorName,kind:j.kind,sourceId:j.sourceId,targetId:j.targetId,sourceName:at(s,j.sourceId).name,targetName:at(s,j.targetId).name,status:j.status,transportTier:j.transportTier,scaleMultiplier:j.scaleMultiplier,mode:j.mode,duration:j.duration,progress:j.progress,returnDuration:j.returnDuration,initialCargo:j.initialCargo,cargo:reported?j.cargo:null,delivered:reported?j.delivered:null,lost:reported?j.lost:null,refund:reported?j.refund:null,charterCost:j.charterCost,cost:j.cost,passengers:j.passengers,passengerCapacity:j.passengerCapacity,reason:reported?j.reason:j.status==='stranded'?'The published route has no confirmed safe landing.':'The paid manifest has not yet reported arrival.',startedAt:j.startedAt,arrivalAt:j.arrivalAt,endedAt:j.endedAt,fundingLabel:j.fundingKind==='hinterland'?'Finite independent hinterland reserves':`${actorName} treasury`,authorityLabel:`${receivingActorName} retains local authority; the contributor retains its own command.`};
 });
}

export function restoreHumanCoalitionLogistics(raw,s,legacy=false){
 if(legacy&&raw===undefined)return createHumanCoalitionLogistics(s);
 const fail=()=>{throw new Error('The paid human transport memory is malformed.');},num=(n,min=0,max=1e12)=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max,shape=(v,keys)=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.split(' ').length&&keys.split(' ').every(k=>Object.hasOwn(v,k));
 if(!shape(raw,'version createdAt lastTickAt serial shipments')||raw.version!==1||!num(raw.createdAt,0,s.elapsed)||!num(raw.lastTickAt,raw.createdAt,s.elapsed)||!Number.isSafeInteger(raw.serial)||raw.serial<0||!Array.isArray(raw.shipments)||raw.shipments.length>256)fail();
 const ids=new Set(),manifests=new Set();
 for(const j of raw.shipments){
  if(!shape(j,'id coalitionId actorId receivingActorId sourceId targetId kind fundingKind fundingId fundingDomainId initialCargo cargo charterCost charterSpent cost capacity passengerCapacity passengers manifestId admissionId transportTier scaleMultiplier mode duration progress returnDuration status startedAt departedAt arrivalAt endedAt delivered refund lost reason')||typeof j.id!=='string'||!/^human-shipment-[1-9]\d*$/.test(j.id)||Number(j.id.slice(15))>raw.serial||ids.has(j.id))fail();ids.add(j.id);
  if(typeof j.coalitionId!=='string'||!j.coalitionId||!bank(s,j.actorId)||!bank(s,j.receivingActorId)||!at(s,j.sourceId)||!at(s,j.targetId)||j.sourceId===j.targetId&&j.fundingKind!=='hinterland'||j.sourceId!==j.targetId&&!at(s,j.sourceId).neighbors.includes(j.targetId)||!['aid','passengers'].includes(j.kind)||!['faction','hinterland'].includes(j.fundingKind)||!['land','sea'].includes(j.mode)||!['preparing','travelling','returning','stranded','arrived','returned','lost','cancelled'].includes(j.status)||typeof j.reason!=='string'||j.reason.length>1000)fail();
  for(const k of ['initialCargo','cargo','charterCost','charterSpent','cost','capacity','passengerCapacity','passengers','duration','progress','returnDuration','delivered','refund','lost'])if(!num(j[k]))fail();
  const q=humanTransportQuote(s,{sourceId:j.sourceId,targetId:j.targetId,actorId:j.actorId,receivingActorId:j.receivingActorId,hinterland:j.fundingKind==='hinterland',transportTier:j.transportTier,scaleMultiplier:j.scaleMultiplier,load:j.initialCargo,passengers:j.passengers});
  if(j.mode!==q.mode||j.duration!==q.duration||j.charterCost!==q.cost||j.cost!==j.initialCargo+j.charterCost||Math.abs(j.cost-j.cargo-j.charterSpent-j.delivered-j.refund-j.lost)>1e-6||j.cargo>j.initialCargo||j.charterSpent>j.charterCost||j.initialCargo>j.capacity||j.passengers>j.passengerCapacity||!Number.isSafeInteger(j.passengers)||j.progress>Math.max(j.duration,j.returnDuration)||j.returnDuration>j.duration||j.capacity>1200*j.scaleMultiplier||j.passengerCapacity>100000*j.scaleMultiplier||!['district','regional'].includes(j.transportTier)||!Number.isSafeInteger(j.scaleMultiplier)||j.scaleMultiplier<1||j.scaleMultiplier>100||j.transportTier==='district'&&j.scaleMultiplier!==1)fail();
  if(j.fundingKind==='faction'?(j.fundingId!==null||j.fundingDomainId!==null):(typeof j.fundingId!=='string'||typeof j.fundingDomainId!=='string'||j.kind!=='aid'))fail();
  if(j.kind==='aid'?(j.passengers!==0||j.manifestId!==null||j.admissionId!==null||j.initialCargo<1):(j.initialCargo!==0||typeof j.admissionId!=='string'||j.passengers<1))fail();
  if(j.kind==='passengers'&&j.status!=='cancelled'){if(typeof j.manifestId!=='string'||manifests.has(j.manifestId))fail();manifests.add(j.manifestId);}
  if(!num(j.startedAt,raw.createdAt,s.elapsed))fail();for(const k of ['departedAt','arrivalAt','endedAt'])if(j[k]!==null&&!num(j[k],j.startedAt,s.elapsed))fail();
  if(ongoing(j)?j.endedAt!==null:j.endedAt===null)fail();if(j.status!=='cancelled'&&(j.departedAt===null||j.charterSpent!==j.charterCost))fail();if(['arrived','returned'].includes(j.status)&&j.arrivalAt===null)fail();if(!ongoing(j)&&j.cargo!==0)fail();
 }
 return structuredClone(raw);
}

// Coalition receipts are references to the native owner, never a second bank.
export function humanCoalitionReceipt(s,nativeSystem,id){
 if(nativeSystem==='forces'){const o=s.forces?.operations.find(o=>o.id===id&&o.coalitionId);return o?{coalitionId:o.coalitionId,actorId:o.actorId,receivingActorId:o.hostActorId,kind:o.coalitionPurpose,sourceId:o.sourceId,targetId:o.targetId,cost:o.initialSupport+(o.conventionalTransport?.cost||0),amount:o.initialSupport,createdAt:o.startedAt,status:o.status}:null;}
 if(nativeSystem!=='human-coalition-logistics')return null;const j=s.humanCoalitionLogistics?.shipments.find(j=>j.id===id);return j?{coalitionId:j.coalitionId,actorId:j.actorId,receivingActorId:j.receivingActorId,kind:j.kind,sourceId:j.sourceId,targetId:j.targetId,cost:j.cost,amount:j.initialCargo,createdAt:j.startedAt,status:j.status==='arrived'?'delivered':j.status}:null;
}
