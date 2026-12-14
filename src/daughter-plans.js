import { expeditionMindBusy } from './evolution-reservations.js';
// Reconstructed from the retained design contract; not an exact source recovery.
import { territorialAccess, daughterAt, canTransit, agreementAccess } from './governance.js';
import { anatomyPlan } from './anatomy.js';
const TERMS = Object.freeze({alternate:{fee:60,escrow:100,provision:400,duration:60,energy:2,attention:1},redesign:{fee:150,escrow:100,provision:400,duration:120,energy:2,attention:1},transfer:{fee:100,escrow:100,provision:0,duration:120,energy:2,attention:1},coerce:{fee:180,escrow:0,provision:0,duration:180,energy:4,attention:2}});
const at=(s,id)=>s.sites.find(x=>x.id===id), mind=(s,id)=>s.campaign.daughters.find(x=>x.id===id);
const active=d=>d&&['entrusted','independent'].includes(d.status||'entrusted');
const records=s=>s.daughterPlans?.records||[];
const heart=x=>x&&(x.core||x.organs?.heart>0||x.organs?.stellar_heart>0);
const command=(s,x,api={})=>!!x?.owned&&x.owner!=='sibling'&&!daughterAt(s,x)&&!api.authorityReason?.(s,x);
const planning=r=>['alternate','redesign'].includes(r.kind);
const ok=(message='')=>({ok:true,message}),bad=message=>({ok:false,message});
const route=(s,a,b,api)=>a===b||!!api.route?.(s,a,b);
const live=r=>r.status==='building'||r.status==='completed'&&planning(r)&&!['departed','lost','released'].includes(r.arkState);
const busy=(s,id)=>s.projects?.some(p=>p.siteId===id)||s.campaign.daughters.some(d=>d.project?.siteId===id)||s.governance?.agreements.some(a=>a.status==='active'&&a.project?.siteId===id&&a.project.progress<a.project.duration);
const civicReason=(s,x,civicId)=>x.owner!==civicId?'The civic ownership of this site has changed.':civicId&&(!territorialAccess(s,x)||(s.campaign.factions[civicId]?.relation||0)<30)?'Obtain civic access and at least 30 relations; daughter consent does not replace civic consent.':'';
const total=r=>r.fee+r.escrow+r.provision+r.civicEscrow;
export function createDaughterPlans(){return {version:1,serial:0,records:[]};}
export function daughterPlansWork(s){return records(s).filter(r=>r.status==='building').map(r=>({...r,siteId:r.sourceId}));}
export function daughterPlansMindBusy(s,id){return records(s).some(r=>r.status==='building'&&r.kind!=='coerce'&&r.daughterId===id);}
export function daughterPlansSiteBusy(s,id){return records(s).some(r=>r.status==='building'&&[r.siteId,r.targetId,r.sourceId,r.replacementId].includes(id));}
export function daughterPlansServiceDemand(s,id){return records(s).filter(r=>r.kind==='redesign'&&r.status==='completed'&&r.targetId===id).length*2;}
export function daughterPlansReservations(s,id){return records(s).filter(r=>r.kind==='redesign'&&['building','completed'].includes(r.status)&&r.targetId===id).map(r=>({id:r.id,kind:'shelter-interface',assetKind:'structure',siteId:id,space:2,load:1,slots:1}));}
export function daughterPlanReason(s,kind,p={},api={},ongoing=null){
 const def=TERMS[kind],d=mind(s,p.daughterId),site=at(s,p.siteId),source=at(s,p.sourceId),target=at(s,p.targetId||p.siteId);
 if(!def)return 'Choose a concrete daughter plan.';
 if(!ongoing&&expeditionMindBusy(s,p.daughterId))return 'Let her finish witnessing the expedition before another commitment.';
 if(s.campaign.act<4)return 'World-scale planning is not yet available.';
 if(!active(d)||daughterAt(s,site)?.id!==d.id)return 'This living daughter must actually control the refused holding.';
 if(!command(s,source,api))return 'Choose an actual commanded funding source.';
 if(!site?.owned||!target?.owned||!target.discovered||target.act===5)return 'Choose a known rooted terrestrial destination.';
 if(!ongoing&&records(s).some(r=>live(r)&&[r.siteId,r.targetId,r.replacementId].filter(Boolean).some(id=>[site.id,target.id,p.replacementId].includes(id))))return 'Finish or release the existing commitment on this holding.';
 if(kind!=='coerce'){
  if(d.loyalty<60||d.grievance>35)return 'Rebuild trust: at least 60 loyalty and at most 35 grievance.';
  if(d.project)return 'Let her finish her already-paid project first.';
  if(!canTransit(s,site)||!route(s,source.id,site.id,api)||!route(s,source.id,target.id,api))return 'Maintain a connected route with her agreed transit rights.';
 }
 if(planning({kind})){
  if(kind==='alternate'&&(target.id===site.id||target.population>0))return 'Choose a different uninhabited living site.';
  if(kind==='redesign'&&(target.id!==site.id||!(target.population>0)))return 'A shelter-preserving redesign belongs at the inhabited refused holding.';
  if(!command(s,target,api)&&daughterAt(s,target)?.id!==d.id)return 'The destination belongs to another mind.';
  const civic=ongoing?ongoing.civicId:target.owner||null,reason=civicReason(s,target,civic);if(reason)return reason;
  if((target.organs?.ark||0)>0||s.projects?.some(p=>p.siteId===target.id&&p.target==='ark'))return 'An ark already occupies or is growing at that site.';
  if(!ongoing){const a=anatomyPlan(s,target,'ark');if(!a.allowed)return a.reason;if(kind==='redesign'&&(a.after.spaceUsed+2>a.after.spaceCapacity||a.after.supportUsed+1>a.after.supportCapacity))return 'The ark and preserved shelter need two additional body spaces and one support.';}
 }
 if(kind==='transfer'){
  if(busy(s,site.id)||api.mobilitySiteBusy?.(s,site.id)||api.descendantsSiteBusy?.(s,site.id))return 'Settle paid work and travel at the transferred holding first.';
  const remaining=d.holdings.filter(id=>id!==site.id),replacement=at(s,p.replacementId);
  if((p.replacementId||!remaining.some(id=>heart(at(s,id))))&&(!replacement||replacement.id===source.id||!command(s,replacement,api)||!heart(replacement)||replacement.population>0||busy(s,replacement.id)||api.mobilitySiteBusy?.(s,replacement.id)||api.descendantsSiteBusy?.(s,replacement.id)))return 'Offer a separate idle, uninhabited commanded heart as her viable replacement.';
  if(replacement&&!s.sites.some(x=>x.id!==replacement.id&&command(s,x,api)&&heart(x)))return 'Keep a viable central heart after the replacement transfer.';
 }
 if(kind==='coerce'){
  if(!s.discoveries.includes('sovereignty')||s.campaign.policies?.authority!=='rule')return 'Coercion requires sovereignty and rule policies.';
  if(d.holdings.length>1&&!d.holdings.some(id=>id!==site.id&&heart(at(s,id))))return 'Subdue other holdings first; do not orphan her remaining living tissue without a heart.';
  if(!ongoing){if((p.groupIds||[]).some(id=>!['warden','colossus'].includes(s.forces?.groups.find(g=>g.id===id)?.formId)))return 'Commit actual wardens or colossi.';if(!api.forceReservationReason)return 'Physical force reservations are unavailable.';const reason=api.forceReservationReason(s,{kind:'reintegration',jobId:'preview',siteId:site.id,sourceId:source.id,groupIds:p.groupIds||[]});if(reason)return typeof reason==='string'?reason:reason.message||'';}
 }
 if(!ongoing){const price=total({...def,civicEscrow:planning({kind})&&target.owner?100:0});if(source.biomass+1e-8<price)return `The named source needs ${price} biomass, including all compensation and launch provisions.`;}
 return '';
}
function settle(s,r,api={},destroyed=false){
 if(r.status!=='building')return;
 const unused=r.fee*(1-r.progress/r.duration)+r.escrow+r.provision+r.civicEscrow,source=at(s,r.sourceId);
 if(!destroyed&&command(s,source,api)&&(r.kind==='coerce'||route(s,source.id,r.siteId,api))){source.biomass+=unused;r.refunded+=unused;s.stats.spent=Math.max(0,s.stats.spent-unused);}else r.lost+=unused;
 r.escrow=0;r.provision=0;r.civicEscrow=0;r.status=destroyed?'lost':'cancelled';r.endedAt=s.elapsed;
 if(r.reservationId)api.releaseForceGroups?.(s,r.reservationId,{withdraw:true});
}
export function daughterPlansAction(s,action,p={},api={}){
 if(!['daughter-plan','daughter-plan-cancel'].includes(action))return null;
 s.daughterPlans||=createDaughterPlans();
 if(action==='daughter-plan-cancel'){
  const r=records(s).find(r=>r.id===p.id);if(!r)return bad('Unknown plan.');
  if(r.status==='building'){settle(s,r,api);return ok('Unused material settled; paid work remains spent. Forces withdraw physically.');}
  if(r.status==='completed'&&r.arkState==='unbound'&&planning(r)){
   const source=at(s,r.sourceId);if(!command(s,source,api)||!route(s,source.id,r.targetId,api))return bad('Restore a commanded route to the original source to return unused provision.');
   source.biomass+=r.provision;r.refunded+=r.provision;s.stats.spent=Math.max(0,s.stats.spent-r.provision);r.provision=0;r.arkState='released';return ok('Unused launch provision returned. Paid shelter service and compensation remain.');
  }return bad('This commitment cannot be cancelled; mobilize an installed titled ark instead.');
 }
 const kind=p.kind||p.id,reason=daughterPlanReason(s,kind,p,api);if(reason)return bad(reason);
 if(kind==='coerce'&&p.confirm!==true)return bad('Confirm the costly armed seizure of this named holding.');
 const target=at(s,p.targetId||p.siteId),def=TERMS[kind],id=`daughter-plan-${s.daughterPlans.serial+1}`;
 const r={id,kind,daughterId:p.daughterId,siteId:p.siteId,targetId:target.id,sourceId:p.sourceId,replacementId:p.replacementId||null,...def,civicId:planning({kind})?(target.owner||null):null,civicEscrow:planning({kind})&&target.owner?100:0,civicPaid:0,progress:0,status:'building',startedAt:s.elapsed,endedAt:null,refunded:0,lost:0,paidCompensation:0,serviceSeconds:0,arrears:0,arkProjectId:null,arkCapital:0,arkState:'unbound',provisionReleased:0,reservationId:null,initialCapital:0,groupIds:[],reason:''};
 if(kind==='coerce'){const result=api.reserveForceGroups?.(s,{kind:'reintegration',jobId:id,siteId:r.siteId,sourceId:r.sourceId,groupIds:p.groupIds||[]});if(!result?.ok)return bad(result?.message||'Forces could not commit.');r.reservationId=result.reservationId;r.groupIds=[...p.groupIds];r.initialCapital=api.reservedForceStatus(s,r.reservationId).capital;}
 at(s,r.sourceId).biomass-=total(r);s.stats.spent+=total(r);s.daughterPlans.serial++;s.daughterPlans.records.push(r);return ok('Real material is committed to the agreed plan.');
}
function complete(s,r,api){
 const d=mind(s,r.daughterId);
 if(['transfer','coerce'].includes(r.kind)){
  if(!api.transferDaughterHolding){r.reason='Authority transfer integration is unavailable.';return;}
  const result=api.transferDaughterHolding(s,r.daughterId,r.siteId,r.replacementId,r.kind==='coerce',api);if(result===false||result?.ok===false){r.reason=result?.message||'Authority transfer cannot complete.';return;}
 }
 const origin=at(s,d.holdings.find(id=>at(s,id)?.owned)||d.siteId);
 if(r.escrow){if(!origin){r.reason='Her actual compensation source is unavailable.';return;}origin.biomass+=r.escrow;d.earned=(d.earned||0)+r.escrow;r.paidCompensation=r.escrow;r.escrow=0;}
 if(r.civicEscrow){s.campaign.factions[r.civicId].biomass+=r.civicEscrow;s.campaign.factions[r.civicId].earned=(s.campaign.factions[r.civicId].earned||0)+r.civicEscrow;r.civicPaid=r.civicEscrow;r.civicEscrow=0;}
 r.status='completed';r.endedAt=s.elapsed;if(r.reservationId)api.releaseForceGroups?.(s,r.reservationId);api.resetDescendantProof?.(s,d.id);
}
export function daughterPlansTick(s,f,dt,api={}){
 for(const r of records(s)){
  if(r.status==='completed'&&r.kind==='redesign'){
   if((f.siteRates?.[r.targetId]?.service||0)>=.999){r.serviceSeconds+=dt;r.arrears=Math.max(0,r.arrears-dt);}else{r.serviceSeconds=0;r.arrears+=dt;}continue;
  }
  if(r.status!=='building')continue;
  if(!at(s,r.siteId)?.owned||!at(s,r.targetId)?.owned){settle(s,r,api,true);continue;}
  const reason=daughterPlanReason(s,r.kind,r,api,r);r.reason=reason;if(reason)continue;
  let rate=Math.max(0,f.daughterPlanRates?.[r.id]?.rate||0);
  if(r.kind==='coerce'){
   let status=api.reservedForceStatus?.(s,r.reservationId);
   if(!status?.ok||status.capital<r.initialCapital*.35||status.carriedSupply<=0||status.groups?.length&&status.groups.reduce((n,g)=>n+g.readiness,0)/status.groups.length<.2){r.reason=status?.reason||'Forces must withdraw.';settle(s,r,api);continue;}
   if(status.phase==='approaching'||status.ready===false){r.reason='Committed forces are physically approaching.';continue;}
   const clash=api.reservedForceClash?.(s,r.reservationId,r.daughterId,dt,api);if(!clash?.ok){r.reason=clash?.reason||'No supplied confrontation.';continue;}
   const ratio=clash.attack/Math.max(1,clash.defense);rate*=clash.paidFraction*(ratio<.4?0:Math.min(1.5,ratio*.65));
  }
  r.progress=Math.min(r.duration,r.progress+rate*dt);if(r.progress+1e-8>=r.duration)complete(s,r,api);
 }
}
export function daughterPlansLostSite(s,id,api={}){
 for(const r of records(s)){
  if(r.status==='building'&&[r.siteId,r.targetId,r.sourceId,r.replacementId].includes(id)){settle(s,r,api,true);continue;}
  if(r.status==='completed'&&r.targetId===id){r.lost+=r.provision+(r.kind==='redesign'?150:0);r.provision=0;r.status='lost';r.endedAt=s.elapsed;if(!['departed','released'].includes(r.arkState))r.arkState='lost';}
 }
}
export function fundedArkPermission(s,siteId,api={},projectId=null){
 const target=at(s,siteId);if(!target?.owned)return null;
 return records(s).find(r=>{
  if(r.status!=='completed'||!planning(r)||r.targetId!==siteId||!['unbound','building','installed'].includes(r.arkState)||projectId&&r.arkProjectId!==projectId)return false;
  const d=mind(s,r.daughterId),local=daughterAt(s,target),successor=command(s,target,api);
  // Installed player title survives consensual integration only under actual successor command.
  if(local?(local.id!==r.daughterId||!active(d)||d.loyalty<60||d.grievance>35):!successor)return false;
  if(!active(d)&&!(r.arkState==='installed'&&d?.status==='integrated'&&successor))return false;
  if(civicReason(s,target,r.civicId))return false;
  if(r.kind==='redesign'&&(r.serviceSeconds<60||r.arrears>=30))return false;
  return r.arkState==='installed'||command(s,at(s,r.sourceId),api)&&route(s,r.sourceId,r.targetId,api);
 })||null;
}
export function bindFundedArk(s,siteId,p,api={}){const r=fundedArkPermission(s,siteId,api);if(!r||r.arkState!=='unbound'||p.kind!=='build'||p.target!=='ark'||p.siteId!==siteId||p.fundingSiteId!==r.sourceId||!(p.cost>0))return false;r.arkProjectId=p.id;r.arkCapital=p.cost;r.arkState='building';return true;}
export function completeFundedArk(s,p){const r=records(s).find(r=>r.arkProjectId===p.id&&r.arkState==='building');if(!r)return false;r.arkState='installed';return true;}
export function cancelFundedArk(s,p){const r=records(s).find(r=>r.arkProjectId===p.id&&r.arkState==='building');if(!r)return false;r.arkState='unbound';r.arkProjectId=null;r.arkCapital=0;return true;}
export function mobilizeFundedArk(s,siteId,capital,api={}){const r=fundedArkPermission(s,siteId,api);if(!r||r.arkState!=='installed'||r.arkCapital!==capital||r.provision!==400||r.provisionReleased)return false;r.arkState='departed';r.provisionReleased=r.provision;r.provision=0;return r.provisionReleased;}
export function daughterPlansView(s,api={}){
 const selected=at(s,s.selectedSite),d=daughterAt(s,selected),options=[];
 if(d)for(const source of s.sites.filter(x=>command(s,x,api))){
  const add=(kind,target=selected,replacement=null,groupIds=[])=>{const p={kind,daughterId:d.id,siteId:selected.id,targetId:target.id,sourceId:source.id,replacementId:replacement?.id||null,groupIds};options.push({...p,...TERMS[kind],civicEscrow:planning(p)&&target.owner?100:0,disabledReason:daughterPlanReason(s,kind,p,api)});};
  add('redesign');for(const target of s.sites.filter(x=>x.id!==selected.id&&x.owned&&!(x.population>0)))add('alternate',target);
  add('transfer');for(const replacement of s.sites.filter(x=>x.id!==source.id&&command(s,x,api)&&heart(x)&&!(x.population>0)))add('transfer',selected,replacement);
  const groups=(s.forces?.groups||[]).filter(g=>g.actorId==='player'&&g.location?.siteId===source.id&&['warden','colossus'].includes(g.formId));add('coerce',selected,null,groups.map(g=>g.id));
 }
 return {options,records:structuredClone(records(s))};
}
export function restoreDaughterPlans(raw,s,legacy=false,api={}){
 if(legacy)return createDaughterPlans();const fail=()=>{throw new Error('Invalid daughter planning record.');};
 if(!raw||Object.keys(raw).sort().join(',')!=='records,serial,version'||raw.version!==1||!Number.isInteger(raw.serial)||raw.serial<0||!Array.isArray(raw.records))fail();
 const ids=new Set(),claimed=new Set(),daughterPaid={},civicPaid={};let paid=0;
 for(const r of raw.records){
  const keys='id kind daughterId siteId targetId sourceId replacementId fee escrow provision duration energy attention civicId civicEscrow civicPaid progress status startedAt endedAt refunded lost paidCompensation serviceSeconds arrears arkProjectId arkCapital arkState provisionReleased reservationId initialCapital groupIds reason'.split(' ');if(!r||Object.keys(r).length!==keys.length||keys.some(k=>!Object.hasOwn(r,k)))fail();
  const t=TERMS[r.kind];if(!t||!/^daughter-plan-\d+$/.test(r.id)||ids.has(r.id)||Number(r.id.slice(14))>raw.serial||!mind(s,r.daughterId)||![r.siteId,r.targetId,r.sourceId].every(id=>at(s,id))||r.replacementId&&!at(s,r.replacementId))fail();ids.add(r.id);if(live(r)){if(claimed.has(r.targetId))fail();claimed.add(r.targetId);}
  for(const k of ['fee','duration','energy','attention'])if(r[k]!==t[k])fail();
  for(const k of ['progress','startedAt','refunded','lost','paidCompensation','serviceSeconds','arrears','arkCapital','provisionReleased','initialCapital','civicEscrow','civicPaid','escrow','provision'])if(!Number.isFinite(r[k])||r[k]<0)fail();
  if(r.progress>r.duration||r.startedAt>s.elapsed||r.progress>(s.elapsed-r.startedAt)*1.5+1e-6||!['building','completed','cancelled','lost'].includes(r.status)||!['unbound','building','installed','departed','lost','released'].includes(r.arkState)||!Array.isArray(r.groupIds)||new Set(r.groupIds).size!==r.groupIds.length)fail();
  if(r.civicId!==null&&typeof r.civicId!=='string'||r.replacementId!==null&&typeof r.replacementId!=='string')fail();
  if(r.civicId&&!s.campaign.factions[r.civicId]||r.civicEscrow+r.civicPaid>100||r.escrow+r.paidCompensation>t.escrow||r.provision+r.provisionReleased>t.provision)fail();
  if(r.endedAt!==null&&(!Number.isFinite(r.endedAt)||r.endedAt<r.startedAt||r.endedAt>s.elapsed)||r.status==='building'&&r.endedAt!==null||r.status!=='building'&&r.endedAt===null||typeof r.reason!=='string')fail();
  if(r.status==='building'&&(r.escrow!==t.escrow||r.provision!==t.provision||r.paidCompensation||r.civicPaid||r.refunded||r.lost))fail();
  if(r.status==='completed'&&(r.progress!==r.duration||r.escrow||r.civicEscrow||r.paidCompensation!==t.escrow||r.civicPaid!==(r.civicId?100:0)))fail();
  if(['cancelled','lost'].includes(r.status)&&(r.escrow||r.civicEscrow||r.provision))fail();
  if(r.status==='completed'&&(r.lost||r.refunded!==(r.arkState==='released'?400:0)))fail();
  if(r.arkState==='departed'&&(r.provision||r.provisionReleased!==400)||r.arkState==='released'&&(r.provision||r.refunded<400)||r.provisionReleased&&r.arkState!=='departed')fail();
  if(r.status==='cancelled'||r.status==='lost'&&r.progress<r.duration){const unused=t.fee*(1-r.progress/r.duration)+t.escrow+t.provision+(r.civicId?100:0);if(Math.abs(r.refunded+r.lost-unused)>1e-6)fail();}
  if(planning(r)&&r.status==='completed'&&['unbound','building','installed'].includes(r.arkState)&&r.provision!==400)fail();
  if(r.arkState==='unbound'&&(r.arkProjectId!==null||r.arkCapital!==0))fail();
  if(r.arkState==='building'){const p=s.projects.find(p=>p.id===r.arkProjectId);if(!p||p.kind!=='build'||p.target!=='ark'||p.siteId!==r.targetId||p.fundingSiteId!==r.sourceId||p.cost!==r.arkCapital)fail();}
  if(r.arkState==='installed'&&!(at(s,r.targetId).organCosts?.ark||[]).includes(r.arkCapital))fail();
  if(r.status==='building'&&r.kind==='coerce'){const rs=api.reservedForceStatus?.(s,r.reservationId);if(!rs?.ok||rs.kind!=='reintegration'||rs.jobId!==r.id||rs.sourceId!==r.sourceId||rs.siteId!==r.siteId||rs.controllerId!==r.daughterId||rs.initialCapital!==r.initialCapital||JSON.stringify(rs.groupIds)!==JSON.stringify(r.groupIds))fail();}
  daughterPaid[r.daughterId]=(daughterPaid[r.daughterId]||0)+r.paidCompensation;if(r.civicId)civicPaid[r.civicId]=(civicPaid[r.civicId]||0)+r.civicPaid;
  paid+=t.fee+t.escrow+t.provision+(r.civicId?100:0)-r.refunded;
 }
 for(const [id,n] of Object.entries(daughterPaid))if(n>(mind(s,id).earned||0)+1e-6)fail();for(const [id,n] of Object.entries(civicPaid))if(n>(s.campaign.factions[id].earned||0)+1e-6)fail();if(paid>s.stats.spent+1e-6)fail();return structuredClone(raw);
}
