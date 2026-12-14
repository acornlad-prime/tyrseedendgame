import {planetaryScaleQuote,planetaryScaleAction} from './planetary-scale.js';
import {vesselById,takeLots,fleetRecord} from './fleet-state.js';
import {regionalTransportAction,regionalTransportQuote} from './regional-transport.js';
import {offworldMigrationView,settlementHabitatCapacity} from './settlement.js';
import {motherResidenceBuild,motherResidenceBuildQuote,motherResidenceRepair,motherResidenceRepairQuote,motherMaterialBank} from './mother.js';
import {residenceOwner,residenceOwnerKey,residenceHostReason,residencePopulation,residenceAgreementReason,residenceWavesForCohorts,migrationResidenceLandingReason} from './migration-residence.js';
const rows=x=>Array.isArray(x)?x:[];
const at=(s,id)=>s.sites.find(t=>t.id===id);
const sum=xs=>xs.reduce((n,x)=>n+x,0);
const bad=message=>({ok:false,message,reason:message});
const good=message=>({ok:true,message,reason:''});
const state=s=>s.migrationCampaign??(s.migrationCampaign=createMigrationCampaign());
const priorities=['urgency','capacity','launch-economy'];
const policies=['support-first','expand'];
const modes=['independent','hosted','member'];
export function createMigrationCampaign(){return {version:1,serial:0,priority:'urgency',priorityRegionId:null,protectedLaunchReserveKg:0,secondCrossing:'support-first',waves:[],history:[],hostService:{},closedAt:null};}
const log=(s,kind,w,text)=>{const m=state(s);m.history.push({at:s.elapsed,kind,waveId:w?.id||null,text});if(m.history.length>128)m.history.shift();};
function visibleRegions(s,api){return (api.planetaryScaleRegions?.(s)||[]).filter(r=>r.discovered===true||r.id.startsWith('site:')&&at(s,r.id.slice(5))?.discovered||rows(s.planetaryCivilization?.contacts).some(c=>c===r.id||c.regionId===r.id)||rows(s.planetaryCivilization?.agreements).some(a=>a.regionId===r.id));}
const waveBy=(s,id)=>rows(s.migrationCampaign?.waves).find(w=>w.id===id);
function waveEvidence(s,w,offworld){
 const order=rows(s.regionalTransport?.orders).find(o=>o.id===w.orderId),receipts=rows(s.regionalTransport?.passengerReceipts).filter(r=>r.orderId===w.orderId),ids=new Set(receipts.map(r=>r.id));
 const cohorts=rows(s.settlements?.cohorts).filter(c=>ids.has(c.regionalArrivalId)),proof=offworld.cohorts.filter(c=>ids.has(c.receiptId)&&c.siteId===w.destinationId);
 const landed=sum(proof.map(c=>c.count)),sustained=sum(proof.map(c=>c.sustainedPeople)),unified=sum(cohorts.flatMap(c=>rows(c.unificationDispositions)).map(d=>d.count)),required=requiredPeople(s,w);
 const reason=residenceAgreementReason(s,w);
 return {order,receipts,cohorts,landed,sustained,unified,aboard:sum(cohorts.filter(c=>c.location==='ark').map(c=>c.count)),atPort:sum(receipts.map(r=>r.remainingPeople)),lost:sum(cohorts.filter(c=>c.location==='lost').map(c=>c.count)),reason,stage:w.withdrawnAt!==null?'withdrawn':reason?'receiving-rights':!w.orderId?'departure':required===0&&unified>0?'identity changed':landed<required?'crossing':sustained<required?'support': 'supported'};
}
function receivingQuote(s,w,p={}){
 const target=at(s,w.destinationId),owner=residenceOwner(s,w.destinationId),mode=p.mode||w.residence?.mode|| (owner==='player'?'independent':'hosted');
 let reason=residenceHostReason(s,w.destinationId);
 if(!reason&&!modes.includes(mode))reason='Choose independent, hosted, or member residence.';
 if(!reason&&mode==='hosted'&&owner==='player'&&!target.owner)reason='This body has no separate receiving political host. Use independent or Commonwealth member terms.';
 if(!reason&&mode==='independent'&&owner!=='player')reason='Independent founding requires your own paid body. Another mind’s home remains hosted.';
 if(!reason&&mode==='member'&&s.hungerSovereignty?.government!=='commonwealth')reason='Separate member residence requires the Commonwealth government.';
 if(!reason&&p.freeExit!==true)reason='Receiving terms must preserve independent residents and their right to leave.';
 if(!reason&&p.defense!=='host')reason='The receiving owner retains defense command. Passage does not transfer its forces.';
 const capacity=settlementHabitatCapacity(s,target),occupied=residencePopulation(s,w.destinationId);
 const reserved=sum(rows(s.migrationCampaign?.waves).filter(x=>x.id!==w.id&&x.destinationId===w.destinationId&&x.residence).map(x=>Math.max(0,requiredPeople(s,x)-waveLandedAt(s,x))));
 const remaining=Math.max(0,requiredPeople(s,w)-waveLandedAt(s,w));
 if(!reason&&capacity-occupied-reserved<remaining)reason='Fund and finish enough real receiving homes first, or reduce this proposed wave. Other accepted waves retain their reservations.';
 return {ok:!reason,reason,message:reason,mode,owner,capacity,occupied,reserved,available:Math.max(0,capacity-occupied-reserved),ownerKey:residenceOwnerKey(s,w.destinationId)};
}
function waveLandedAt(s,w){const ids=new Set(rows(s.regionalTransport?.passengerReceipts).filter(r=>r.orderId===w.orderId).map(r=>r.id));return sum(rows(s.settlements?.cohorts).filter(c=>ids.has(c.regionalArrivalId)&&c.location==='site'&&c.siteId===w.destinationId).map(c=>c.count));}
function requiredPeople(s,w){
 if(w.withdrawnAt===null){const ids=new Set(rows(s.regionalTransport?.passengerReceipts).filter(r=>r.orderId===w.orderId).map(r=>r.id));return Math.max(0,w.people-sum(rows(s.settlements?.cohorts).filter(c=>ids.has(c.regionalArrivalId)).flatMap(c=>rows(c.unificationDispositions)).map(d=>d.count)));}
 const receipts=rows(s.regionalTransport?.passengerReceipts).filter(r=>r.orderId===w.orderId),ids=new Set(receipts.map(r=>r.id));
 return sum(receipts.map(r=>r.remainingPeople+(r.regionalDepartedPeople||0)))+sum(rows(s.regionalTransport?.voyages).filter(v=>v.orderId===w.orderId).map(v=>v.people))+sum(rows(s.settlements?.cohorts).filter(c=>ids.has(c.regionalArrivalId)&&c.location!=='lost').map(c=>c.count));
}
export function migrationCampaignQuote(s,action,p={},api={}){
 const m=s.migrationCampaign||createMigrationCampaign(),w=waveBy(s,p.id),regions=visibleRegions(s,api);
 if(s.ending)return bad('This inheritance has already ended.');
 if(action==='migration-plan'){
  if(m.waves.length>=64)return bad('The bounded departure register is full.');
  if(!regions.some(r=>r.id===p.fromId)||!p.portId?.startsWith('site:')||!regions.some(r=>r.id===p.portId))return bad('Choose a known actual departure region and an actual receiving launch port.');
  if(!Number.isSafeInteger(p.people)||p.people<=0||p.people>3000000)return bad('Choose a bounded wave of 1–3,000,000 real consenting people.');
  if(!Number.isFinite(p.reserveKg)||p.reserveKg<0)return bad('Choose a nonnegative protected departure reserve.');
  const consent=api.planetaryCivilizationMigrationConsent?.(s,p.fromId,p.portId);
  if(!consent?.allowed)return bad(consent?.reason||'Negotiate native voluntary departure and receiving consent first.');
  const promised=sum(m.waves.filter(x=>x.fromId===p.fromId&&x.withdrawnAt===null).map(x=>Math.max(0,x.people-(rows(s.regionalTransport?.orders).find(o=>o.id===x.orderId)?.boardedPeople||0))));
  if(consent.remainingPeople-promised<p.people)return bad('This proposal exceeds the still-uncommitted consenting cohort.');
  if(!at(s,p.destinationId)?.discovered||at(s,p.destinationId).act!==5)return bad('Choose a known stellar destination; an unknown home cannot be promised.');
  return good();
 }
 if(action==='migration-priority'){
  const r=regions.find(r=>r.id===p.regionId);if(!priorities.includes(p.priority)||!r)return bad('Choose a real known region and departure priority.');
  if(p.priority==='launch-economy'){
   if(!Number.isFinite(p.reserveKg)||p.reserveKg<0)return bad('Set an explicit protected launch-economy reserve.');
   const work=planetaryScaleQuote(s,'planetary-scale-work-priority',{regionId:p.regionId,priority:'fleet-first'},api);if(!work.ok)return work;
   const duty=api.planetaryCivilizationDepartureObligation?.(s,'separate')?.regions.find(x=>x.regionId===p.regionId);
   const funded=sum(rows(s.planetaryCivilization?.transitions).filter(t=>t.regionId===p.regionId&&t.kind==='continuity').map(t=>t.remaining));
   if(duty?.people>0&&funded<duty.people*.001*360){const cp={regionId:p.regionId,sourceSiteId:p.sourceSiteId||r.sourceSiteId||s.selectedSite},q=api.planetaryCivilizationQuote?.(s,'civilization-continuity',cp);if(!q?.ok)return q||bad('The native continuity payer is unavailable.');return {...good(),continuity:cp,cost:q.cost};}
  }
  return good();
 }
 if(action==='migration-second-crossing')return policies.includes(p.policy)?good():bad('Choose support-first or an explicit expansion priority.');
 if(action==='migration-host-repair')return motherResidenceRepairQuote(s,p.siteId);
 if(action==='migration-host-homes')return motherResidenceBuildQuote(s,p.siteId);
 if(action==='migration-host-provision'){
  const v=vesselById(s,p.vesselId),owner=residenceOwner(s,p.siteId),permission=m.waves.some(w=>w.destinationId===p.siteId&&w.residence&&!residenceAgreementReason(s,w));
  if(!permission||!owner||owner==='player')return bad('A live hosted residence agreement must name this receiving owner.');
  if(!v||v.controllerId!=='player'||v.ownerId!=='player'||!v.body.built||v.body.voyage||v.body.location!==p.siteId)return bad('Bring your own provision vessel to the exact receiving home.');
  if(!Number.isSafeInteger(p.amount)||p.amount<25||p.amount%25||!Number.isFinite(p.reserve)||p.reserve<0||v.body.biomass-p.reserve<p.amount)return bad('Choose a positive multiple of 25 carried biomass above the protected vessel reserve.');
  return good();
 }
 if(action==='migration-complete'){
  const f=api.forecast?.(s)||{},offworld=offworldMigrationView(s,f),active=m.waves.filter(w=>requiredPeople(s,w)>0),shore=api.planetaryCivilizationDepartureObligation?.(s,'separate');
  if(!active.length)return bad('A completed undertaking needs at least one actual receiving wave.');
  for(const wave of active){const e=waveEvidence(s,wave,offworld);if(e.reason||e.sustained<requiredPeople(s,wave))return bad(e.reason||'Each promised wave must actually arrive and demonstrate its native uninterrupted support window.');}
  if(!shore)return bad('The native remaining-shore obligation account is unavailable.');
  return shore.reason?bad(shore.reason):good();
 }
 if(action==='migration-support'||action==='migration-shore'){
  const allowed=action==='migration-support'?['fleet-build','fleet-load','fleet-unload','fleet-voyage','build','regional-fleet-build','regional-order']:['civilization-continuity','civilization-abandon','civilization-support'];
  if(!allowed.includes(p.action)||!p.payload||typeof p.payload!=='object')return bad('Choose an explicit supported native work, supply, or shore action.');
  if(p.payload.actorId&&p.payload.actorId!=='player')return bad('This undertaking cannot command another actor’s assets.');
  if(action==='migration-support'&&p.action==='regional-order'&&p.payload.kind==='evacuate')return bad('Use the bounded departure action for new passengers.');
  return good();
 }
 if(!w)return bad('Choose a recorded migration wave.');
 if(w.withdrawnAt!==null&&!['migration-destination','migration-residence'].includes(action))return bad('This promise was withdrawn. Its arrivals and consequences remain recorded.');
 if(action==='migration-scope')return !w.orderId&&Number.isSafeInteger(p.people)&&p.people>0&&p.people<w.people?good():bad('Reduce only an undispatched proposed wave; already-moving manifests cannot be edited.');
 if(action==='migration-residence')return receivingQuote(s,w,p);
 if(action==='migration-destination'){
  if(!at(s,p.destinationId)?.discovered||at(s,p.destinationId).act!==5)return bad('Choose an actual known stellar destination.');
  if(waveLandedAt(s,w)>0)return bad('Residents already landed here. Preserve their home agreement; begin a separate wave rather than rewriting their history.');
  return good();
 }
 if(action==='migration-withdraw')return good();
 if(action==='migration-dispatch'){
  if(w.orderId)return bad('This wave already has a native transport order. Recover that order rather than duplicating it.');
  const right=residenceAgreementReason(s,w);if(right)return bad(right);
  const receiving=receivingQuote(s,w,{...w.residence,freeExit:true});if(!receiving.ok)return receiving;
  const offworld=offworldMigrationView(s,api.forecast?.(s)||{}),others=m.waves.filter(x=>x.id!==w.id&&x.orderId&&requiredPeople(s,x)>0).map(x=>({...waveEvidence(s,x,offworld),required:requiredPeople(s,x)}));
  if(m.secondCrossing==='support-first'&&others.some(e=>e.sustained<e.required))return bad('The first settlement has not demonstrated continuity. Supply or repair it, or explicitly choose expansion with the dependency visible.');
  const q=regionalTransportQuote(s,{batchId:p.batchId,fromId:w.fromId,toId:w.portId,amount:w.people,reserveKg:w.reserveKg,kind:'evacuate',protection:p.protection||'auto'},api);
  return {...q,ok:!q.reason,message:q.reason};
 }
 return bad('Unknown migration instruction.');
}
function applyDeparturePriority(s,m,api){
  const orders=rows(s.regionalTransport?.orders),movable=orders.filter(o=>o.kind==='evacuate'&&!o.loading&&['ready','blocked','waiting'].includes(o.status));
  const rank=o=>{
   if(m.priority==='urgency')return -(s.planetaryCivilization?.observations?.[o.fromId]?.shortage||0);
   if(m.priority==='capacity'){const quote=regionalTransportQuote(s,{...o,amount:Math.max(0,o.amount-o.delivered)},api);return quote.reason?Infinity:-quote.people/Math.max(1,quote.loadingMassKg*quote.duration);}
   return o.fromId===m.priorityRegionId?1:0; // Leave this industrial shore's next households until other ready waves load.
  };
  const sorted=[...movable].sort((a,b)=>rank(a)-rank(b)||Number(b.fromId===m.priorityRegionId)-Number(a.fromId===m.priorityRegionId));let i=0;
  s.regionalTransport.orders=orders.map(o=>movable.includes(o)?sorted[i++]:o);
}
export function migrationCampaignAction(s,action,p={},api={}){
 if(!action.startsWith('migration-'))return null;
 const q=migrationCampaignQuote(s,action,p,api);if(!q.ok)return q;
 const m=state(s),w=waveBy(s,p.id);
 if(action==='migration-plan'){
  const wave={id:`migration-wave-${++m.serial}`,fromId:p.fromId,portId:p.portId,destinationId:p.destinationId,people:p.people,reserveKg:p.reserveKg,proposedAt:s.elapsed,orderId:null,residence:null,withdrawnAt:null};m.waves.push(wave);log(s,'proposed',wave,'A bounded departure is proposed. Consent, homes, provisions and native hull work remain separate obligations.');return {...good(),id:wave.id};
 }
 if(action==='migration-scope'){w.people=p.people;log(s,'reduced',w,'The still-proposed voluntary wave is reduced. No worker is compelled to remain or promised an invented wage.');return good();}
 if(action==='migration-residence'){w.residence={siteId:w.destinationId,ownerKey:q.ownerKey,mode:q.mode,freeExit:true,defense:'host',acceptedAt:s.elapsed};log(s,'residence',w,'The receiving owner accepts bounded independent residents, continuing services and free exit. Defense command and all reserves stay with their existing owners.');return good();}
 if(action==='migration-destination'){w.destinationId=p.destinationId;w.residence=null;log(s,'destination',w,'The proposed home changes. No vessel or resident moves; new residence and actual paid passage are still required.');return good();}
 if(action==='migration-priority'){
  if(p.priority==='launch-economy'){
   if(q.continuity){const funded=api.planetaryCivilizationAction(s,'civilization-continuity',q.continuity);if(!funded.ok)return funded;}
   const work=planetaryScaleAction(s,'planetary-scale-work-priority',{regionId:p.regionId,priority:'fleet-first'},api);if(!work.ok)return work;
   m.protectedLaunchReserveKg=p.reserveKg;
   for(const wave of m.waves.filter(w=>!w.orderId&&w.fromId===p.regionId))wave.reserveKg=Math.max(wave.reserveKg,p.reserveKg);
  }
  m.priority=p.priority;m.priorityRegionId=p.regionId;
  applyDeparturePriority(s,m,api);
  log(s,'priority',null,p.priority==='urgency'?'Ready departures rank by received essential-service shortfall. Loading and travelling cohorts are untouched.':p.priority==='capacity'?'Ready departures rank by real consenting passengers per paid loading-mass and voyage duration. Unavailable routes wait.':'Paid continuity protects actual remaining dependents; native industry finishes hulls before adaptation, and the named reserve is protected in new proposed departures. Other ready regions load before the industrial shore; no labor or consent is confiscated.');return good();
 }
 if(action==='migration-second-crossing'){m.secondCrossing=p.policy;log(s,'second-crossing',null,p.policy==='expand'?'New departures may compete with support for the first settlement. Unsupported residents remain visible; no success is certified.':'New departures wait for the first settlement’s native support window. Existing orders must be explicitly cancelled if priorities change.');return good();}
 if(action==='migration-dispatch'){
  const result=regionalTransportAction(s,'regional-order',{batchId:p.batchId,fromId:w.fromId,toId:w.portId,kind:'evacuate',amount:w.people,reserveKg:w.reserveKg,protection:p.protection||'auto'},api);
  if(!result.ok)return result;w.orderId=s.regionalTransport.orders.at(-1).id;applyDeparturePriority(s,m,api);log(s,'dispatched',w,'A native finite-hull order is committed. People move only through its consent, provision, loading and arrival transactions.');return result;
 }
 if(action==='migration-withdraw'){
  if(w.orderId){const r=regionalTransportAction(s,'regional-order-cancel',{orderId:w.orderId},api);if(!r.ok)return r;}
  w.withdrawnAt=s.elapsed;log(s,'withdrawn',w,'Further regional departures stop. Existing passengers, actual arrivals, residence rights and remaining-shore obligations are not erased.');return good();
 }
 if(action==='migration-host-repair')return motherResidenceRepair(s,p.siteId,api);
 if(action==='migration-host-homes')return motherResidenceBuild(s,p.siteId,api);
 if(action==='migration-host-provision'){
  const v=vesselById(s,p.vesselId),owner=residenceOwner(s,p.siteId),bank=owner==='mother'?motherMaterialBank(s,p.siteId):at(s,p.siteId);
  takeLots(v,p.amount);v.body.biomass-=p.amount;bank.biomass+=p.amount;s.stats.spent+=p.amount;
  if(owner==='mother'){s.late.mother.earned+=p.amount;if(bank!==s.late.mother)s.late.mother.spent+=p.amount;s.lineage.received+=p.amount;}else {const d=s.campaign.daughters.find(d=>d.id===owner);d.earned+=p.amount;}
  v.totals.unloaded+=p.amount;fleetRecord(s,'residence-provision',v,{targetId:p.siteId,amount:p.amount,detail:'A local voluntary provision transfer. Receiving title and independent residents remain unchanged.'});
  log(s,'support',null,'Carried material reaches the actual host reserve. Ongoing services must still consume real power and provision.');return good();
 }
 if(action==='migration-support'||action==='migration-shore'){
  const result=api.command?.(s,p.action,p.payload)||bad('The native command owner is unavailable.');
  if(result.ok)log(s,action==='migration-support'?'support':'shore',null,`Native ${p.action} accepted. Only its actual payments, work and operating receipts count.`);return result;
 }
 if(action==='migration-complete'){m.closedAt=s.elapsed;log(s,'completed',null,'Every still-promised wave has supported homes; the remaining shore is supplied or its abandonment is explicit. These conditions remain live.');return good();}
 return bad('Unknown migration instruction.');
}
export function migrationCampaignGuard(s,action,p={},api={}){
 if(!s.migrationCampaign?.waves.length)return '';
 if(['fleet-voyage','voyage','launch'].includes(action)){
  const id=p.vesselId||api.currentVesselId?.(s)||s.fleet?.selectedVesselId,v=rows(s.fleet?.vessels).find(v=>v.id===id),target=p.targetId||p.id||(action==='launch'?'lunar_refuge':null);
  const cohorts=rows(s.settlements?.cohorts).filter(c=>c.location==='ark'&&(c.vesselId||'vessel-1')===id),waves=residenceWavesForCohorts(s,cohorts);
  // Intermediate/return passages remain legal native routes. Only an actual
  // promised final approach requires permanent residence, never a transit berth.
  if(at(s,target)?.act===5&&waves.some(w=>w.destinationId===target))return migrationResidenceLandingReason(s,target,cohorts,settlementHabitatCapacity(s,target));
  if(v?.body.voyage)return ''; // The native owner reports its own interruption.
 }
 return '';
}
export function migrationCampaignView(s,api={},forecast={}){
 const hooks={...api,forecast:()=>forecast},m=s.migrationCampaign||createMigrationCampaign(),offworld=offworldMigrationView(s,forecast),shore=api.planetaryCivilizationDepartureObligation?.(s,'separate')||{people:0,regions:[],reason:'Native shore account unavailable.'};
 const current=id=>residenceOwner(s,id)==='player'||api.nativeTargetVisible?.(s,id)===true||rows(s.fleet?.vessels).some(v=>v.controllerId==='player'&&v.body.built&&!v.body.voyage&&(v.body.location===id||at(s,v.body.location)?.neighbors.includes(id)));
 const controls=(action,payload,label)=>({action,payload,label,reason:migrationCampaignQuote(s,action,payload,hooks).reason||''});
 const waves=m.waves.map(w=>{const e=waveEvidence(s,w,offworld),target=at(s,w.destinationId),known=current(w.destinationId);return {...w,name:`${w.people.toLocaleString('en-US')} people to ${target?.name||'the agreed home'}`,stage:known?e.stage:'receiving report unconfirmed',receivingConfirmed:known,reason:known?(e.reason||e.order?.reason||''):'Refresh contact with the receiving owner before relying on its present homes or rights.',landed:known?e.landed:null,sustained:known?e.sustained:null,unified:known?e.unified:null,aboard:e.aboard,atPort:e.atPort,lost:known?e.lost:null,orderStatus:e.order?.status||null,receivingCapacity:known?settlementHabitatCapacity(s,target):null,controls:[...(known?modes.map(mode=>controls('migration-residence',{id:w.id,mode,freeExit:true,defense:'host'},mode==='independent'?'Agree an independent receiving home':mode==='member'?'Agree a separate Commonwealth member home':'Agree politically contingent hosted residence')):[]),...rows(s.regionalTransport?.batches).filter(b=>b.location===w.fromId).map(b=>known?controls('migration-dispatch',{id:w.id,batchId:b.id},`Commit this wave to fleet ${b.id.replace('regional-batch-','')}`):{action:'migration-dispatch',payload:{id:w.id,batchId:b.id},label:'Commit this wave',reason:'Refresh receiving contact first.'}),...(!w.orderId&&w.people>1?[controls('migration-scope',{id:w.id,people:Math.max(1,Math.floor(w.people/2))},'Offer a smaller voluntary wave')]:[]),controls('migration-withdraw',{id:w.id},'Withdraw further departures')],destinations:s.sites.filter(t=>t.discovered&&t.act===5&&t.id!==w.destinationId).map(t=>controls('migration-destination',{id:w.id,destinationId:t.id},`Propose ${t.name} instead`))};});
 const visible=visibleRegions(s,api),regions=visible.map(r=>{const o=s.planetaryCivilization?.observations?.[r.id],reserve=shore.regions.find(d=>d.regionId===r.id)?.requiredReserveKg||0;return {id:r.id,name:r.name,population:o?.population??null,servedPopulation:o?.served??null,observedAt:o?.at??null,controls:priorities.map(priority=>controls('migration-priority',{regionId:r.id,priority,reserveKg:reserve,sourceSiteId:r.sourceSiteId||s.selectedSite},`${priority==='urgency'?'Rank observed service urgency':priority==='capacity'?'Rank efficient receiving routes':'Fund continuity and finish hulls first'}: ${r.name}`))};});
 const proposals=[];const ports=visible.filter(r=>r.id.startsWith('site:')&&at(s,r.id.slice(5))?.act===4),destinations=s.sites.filter(t=>t.discovered&&t.act===5);
 for(const source of visible.filter(r=>rows(s.planetaryCivilization?.agreements).some(a=>a.regionId===r.id&&a.kind==='evacuation'&&a.status==='active')))for(const port of ports){
  const consent=api.planetaryCivilizationMigrationConsent?.(s,source.id,port.id);if(!consent?.allowed||consent.remainingPeople<=0)continue;
  for(const target of destinations){const people=Math.min(100000,consent.remainingPeople);proposals.push(controls('migration-plan',{fromId:source.id,portId:port.id,destinationId:target.id,people,reserveKg:source.id===m.priorityRegionId?m.protectedLaunchReserveKg:0},`Propose ${people.toLocaleString('en-US')} from ${source.name}, via ${port.name}, to ${target.name}`));}
 }
 const shoreControls=shore.regions.filter(r=>visible.some(v=>v.id===r.regionId)).flatMap(r=>['civilization-continuity','civilization-abandon'].map(action=>{const payload={regionId:r.regionId,sourceSiteId:visible.find(v=>v.id===r.regionId)?.sourceSiteId||s.selectedSite},q=api.planetaryCivilizationQuote?.(s,action,payload);return {action:'migration-shore',payload:{action,payload},label:action==='civilization-continuity'?`Fund actual continuity at ${r.name}`:`Record abandonment at ${r.name}`,reason:q?.ok?'':q?.reason||q?.message||'Native quote unavailable.',...(action==='civilization-abandon'?{confirmation:'These actual residents retain their dependence and its consequences. This does not safely hand over their services.'}:{}),cost:q?.cost};}));
 const provision=rows(s.fleet?.vessels).filter(v=>v.ownerId==='player'&&v.controllerId==='player'&&v.body.built&&!v.body.voyage&&m.waves.some(w=>w.residence&&w.destinationId===v.body.location&&residenceOwner(s,w.destinationId)!=='player')).map(v=>controls('migration-host-provision',{siteId:v.body.location,vesselId:v.id,amount:250,reserve:500},'Deliver 250 carried biomass to the receiving host; retain 500 aboard'));
 return {priority:m.priority,priorityRegionId:m.priorityRegionId,secondCrossing:m.secondCrossing,waves,regions,shore,shoreControls,proposals,landed:sum(waves.map(w=>w.landed||0)),sustained:sum(waves.map(w=>w.sustained||0)),unified:sum(waves.map(w=>w.unified||0)),unconfirmedWaves:waves.filter(w=>!w.receivingConfirmed).length,closedAt:m.closedAt,history:m.history,hostOffers:s.sites.filter(t=>t.discovered&&t.act===5&&current(t.id)&&residenceOwner(s,t.id)==='mother').flatMap(t=>[controls('migration-host-homes',{siteId:t.id},`Ask Mother to fund homes at ${t.name}`),controls('migration-host-repair',{siteId:t.id},`Ask Mother to repair existing homes at ${t.name}`)]),controls:[...provision,...policies.map(policy=>controls('migration-second-crossing',{policy},policy==='support-first'?'Supply the first settlement before expanding':'Prioritize another wave; retain support risk')),...(waves.some(w=>!w.receivingConfirmed)?[{action:'migration-complete',payload:{},label:'Settle the undertaking',reason:'Refresh each receiving report before judging current support.'}]:[controls('migration-complete',{},'Settle the undertaking')])],capacityNote:'Passenger berths and the material hold are distinct native limits. Voyages, hull construction, regional loading work and local life support consume their real shared budgets; this board does not invent a cargo/passenger exchange rate.'};
}
export function migrationCampaignEndingText(s,api={}){
 if(!s.migrationCampaign?.waves.length)return '';
 const view=migrationCampaignView(s,api,api.forecast?.(s)||{}),abandoned=sum(view.shore.regions.filter(r=>r.abandoned).map(r=>r.people));
 return `Migration commitments: ${view.landed.toLocaleString('en-US')} origin-linked residents are confirmed at their agreed homes; ${view.sustained.toLocaleString('en-US')} demonstrate continuous native support in current contact. ${view.unified} origin-linked people separately entered living unified tissue; they are neither independent supported residents nor casualties. ${view.unconfirmedWaves} receiving reports are unconfirmed; their current census and service are not asserted. ${view.waves.filter(w=>w.stage==='withdrawn').length} departure promises were explicitly withdrawn, without erasing those already moved. ${abandoned.toLocaleString('en-US')} remaining-shore residents face recorded abandonment. ${view.shore.reason?'Earth still has unresolved service obligations.':'The native remaining-shore account has no unacknowledged service gap.'} Receiving owners retain their bodies and defense; residents retain independent identity and exit rights. A prior completion mark never overrides current shortages.`;
}
export function restoreMigrationCampaign(raw,s){
 if(raw===undefined)return createMigrationCampaign();
 const fail=()=>{throw new Error('Invalid migration undertaking memory.');};
 const exact=(o,keys)=>{if(!o||typeof o!=='object'||Array.isArray(o)||Object.keys(o).length!==keys.length||keys.some(k=>!Object.hasOwn(o,k)))fail();};
 const time=t=>Number.isFinite(t)&&t>=0&&t<=s.elapsed;
 exact(raw,Object.keys(createMigrationCampaign()));if(raw.version!==1||!Number.isSafeInteger(raw.serial)||raw.serial<0||!priorities.includes(raw.priority)||!policies.includes(raw.secondCrossing)||!Number.isFinite(raw.protectedLaunchReserveKg)||raw.protectedLaunchReserveKg<0||raw.closedAt!==null&&!time(raw.closedAt)||raw.priorityRegionId!==null&&typeof raw.priorityRegionId!=='string')fail();
 if(!Array.isArray(raw.waves)||raw.waves.length>64||new Set(raw.waves.map(w=>w.id)).size!==raw.waves.length)fail();
 const orderIds=new Set();
 for(const w of raw.waves){exact(w,['id','fromId','portId','destinationId','people','reserveKg','proposedAt','orderId','residence','withdrawnAt']);if(!/^migration-wave-[1-9]\d*$/.test(w.id)||+w.id.slice(15)>raw.serial||typeof w.fromId!=='string'||!w.portId?.startsWith('site:')||!at(s,w.portId.slice(5))||at(s,w.destinationId)?.act!==5||!Number.isSafeInteger(w.people)||w.people<1||w.people>3000000||!Number.isFinite(w.reserveKg)||w.reserveKg<0||!time(w.proposedAt)||w.withdrawnAt!==null&&!time(w.withdrawnAt))fail();
  if(w.orderId!==null){const order=rows(s.regionalTransport?.orders).find(o=>o.id===w.orderId);if(!order||orderIds.has(w.orderId)||order.kind!=='evacuate'||order.fromId!==w.fromId||order.toId!==w.portId||order.amount!==w.people||order.reserveKg!==w.reserveKg)fail();orderIds.add(w.orderId);}
  if(w.residence!==null){const a=w.residence;exact(a,['siteId','ownerKey','mode','freeExit','defense','acceptedAt']);if(a.siteId!==w.destinationId||typeof a.ownerKey!=='string'||a.ownerKey.length>200||!modes.includes(a.mode)||a.freeExit!==true||a.defense!=='host'||!time(a.acceptedAt))fail();try{const key=JSON.parse(a.ownerKey);if(!Array.isArray(key)||key.length!==2||typeof key[0]!=='string'||key[1]!==null&&typeof key[1]!=='string')fail();}catch{fail();}}
 }
 if(!Array.isArray(raw.history)||raw.history.length>128)fail();for(const h of raw.history){exact(h,['at','kind','waveId','text']);if(!time(h.at)||typeof h.kind!=='string'||h.kind.length>40||h.waveId!==null&&!raw.waves.some(w=>w.id===h.waveId)||typeof h.text!=='string'||h.text.length>1500)fail();}
 if(!raw.hostService||typeof raw.hostService!=='object'||Array.isArray(raw.hostService))fail();for(const [id,r]of Object.entries(raw.hostService)){exact(r,['at','factor','population','paidBiomassPerSecond']);if(at(s,id)?.act!==5||!time(r.at)||!Number.isFinite(r.factor)||r.factor<0||r.factor>1||!Number.isFinite(r.paidBiomassPerSecond)||r.paidBiomassPerSecond<0||!Number.isSafeInteger(r.population)||r.population<0||r.population>1e10||r.paidBiomassPerSecond>r.population/100000*.1+1e-8)fail();}
 return structuredClone(raw);
}
