// Fresh independent Unified lives. Reuses public strategy, never historical state.
import { readFileSync } from 'node:fs';
import { advanceFreshEnding, endingDriverState, establishFreshRefuge } from './fresh-ending-driver.mjs';
import { earthRoute } from '../../src/earth-setting.js';
import { getView } from '../../src/engine.js';
import { settlementHabitatCapacity, settlementSupportFraction } from '../../src/settlement.js';
import { positionGroup, exploreToward } from '../../tests/helpers/campaign-player.js';
const decisions=JSON.parse(readFileSync(new URL('../../docs/qa/v030-cooperative/decisions.json',import.meta.url),'utf8'));
/** Preserve actual certified cargo, not credit inferred from an old harvest scar. */
export function prepareFreshUnifiedHostCargo(d, vessel) {
 const s=d.state,t=d.at('cinderbelt'),a=vessel?.body;
 if((s.configurations?.hostDeliveries||[]).filter(r=>r.sourceId===t.id&&r.targetId!==t.id).reduce((n,r)=>n+r.amount,0)>=300)return null;
 if(!a||a.location!==t.id||a.voyage)return null;
 const front=vessel.lots?.[0];
 if((front?.harvestedAmount||0)-(front?.hostCreditAmount||0)>=1000){if(a.biomass>=4000)return null;const r=d.command('fleet-load',{vesselId:vessel.id,amount:4000-a.biomass,reserve:500});return r.ok?{working:true}:{blocked:r.message};}
 const p=d.record.progress.hostCargoPreparation??={};
 const issue=(action,payload)=>{const r=d.command(action,payload);return r.ok?{working:true}:{blocked:r.message};};
 // Return old ordinary cargo physically before loading certified harvest first.
 if(a.biomass>0)return issue('fleet-unload',{vesselId:vessel.id,amount:a.biomass,reserve:0});
 const certified=(s.fleet.harvestReserves?.[t.id]?.lots||[]).reduce((n,l)=>n+l.amount,0);
 if(certified>=1000)return issue('fleet-load',{vesselId:vessel.id,amount:4000,reserve:500});
 if(p.jobId){const j=s.hungerSwarm.jobs.find(j=>j.id===p.jobId);if(j?.status==='building')return {working:true};return {blocked:'The bounded Host-cargo harvest did not retain 1,000 certified biomass; review actual spending and cargo before another commitment.'};}
 const before=new Set(s.hungerSwarm.jobs.map(j=>j.id));
 const result=d.command('life-hunger-swarm-harvest',{siteId:t.id});
 if(!result.ok)return {blocked:result.message};
 p.jobId=s.hungerSwarm.jobs.find(j=>!before.has(j.id)&&j.kind==='harvest'&&j.siteId===t.id)?.id;
 return {working:true};
}
/** Bind the required paid Separate escort passage to the same native passenger promise. */
export function advanceFreshUnifiedMigratoryPassage(d){
 const s=d.state,r=s.experienceFinales?.resolution;
 if(d.row.strategy!=='migratory'||r?.kind!=='separate'||r.status!=='active')return null;
 // A real completed mass evacuation already earns this native passenger promise.
 // Do not re-embark settled residents solely to repeat an old player sequence.
 if(s.hungerPaths.journeys.some(j=>j.pairId===d.row.id&&j.receipt?.system==='voyage'&&Number.isFinite(j.fulfilledAt)&&j.receipt.cohorts.every(id=>s.settlements.cohorts.some(c=>c.id===id&&c.count>0&&c.location!=='lost'))))return null;
 const v=s.fleet.vessels.find(v=>v.id===r.vesselId);
 if(!v||v.body.voyage||v.body.location!==r.sourceId||!r.receipts.some(x=>x.step==='load'&&x.finished)||!r.receipts.some(x=>x.step==='escort'))return null;
 const j=s.hungerPaths.journeys.find(j=>j.pairId===d.row.id&&j.siteId===r.sourceId);
 if(j?.receipt)return null;
 const action=j?'life-path-choose':'life-path-open',payload=j?{id:j.id,choice:`voyage:${v.id}:${r.targetId}`}:{pairId:d.row.id,siteId:r.sourceId};
 const result=d.command(action,payload);return result.ok?{working:true}:{blocked:result.message};
}
/** Pay for the required escort before loading provision drains the source to reserve. */
export function prepareFreshUnifiedEscort(d){
 const p=d.record.progress.endingDriver,s=d.state;
 if(p?.resolution!=='separate'||s.experienceFinales.resolution)return null;
 const t=d.at(p.refugeId),v=s.fleet.vessels.find(v=>v.ownerId==='player'&&v.body.built&&v.role!=='carrier');
 if(!t?.owned||!t.organs.nursery||!v||v.body.location!==t.id||v.body.voyage)return null;
 if(s.forces.groups.some(g=>g.actorId==='player'&&g.location.kind==='site'&&g.location.siteId===t.id&&!g.operationId&&g.capital.reduce((n,c)=>n+c,0)>=70)||d.pending('creature','warden',t.id))return null;
 const result=d.command('creature',{id:'warden',siteId:t.id});return result.ok?{working:true}:{blocked:result.message};
}
/** Explicitly forgo treaty income, never consent or service obligations, at the commissioned refuge. */
export function waiveFreshUnifiedRefugeIncome(d){
 const target=d.record.progress.endingDriver?.refugeId;
 if(!target||!d.at(target)?.owned)return null;
 const a=d.state.governance.agreements.find(a=>a.kind==='access'&&a.status==='active'&&a.participants[0]==='player'&&a.siteIds.includes(target)&&a.terms.paymentRate===.15);
 if(!a)return null;
 const result=d.command('agreement-waive-payment',{id:a.id});return result.ok?{working:true}:{blocked:result.message};
}
/** Configuration readiness may mask an otherwise valid native commissioning wait. */
export function waitFreshUnifiedHostCommissioning(d){
 const target=d.record.progress.endingDriver?.refugeId;
 if(!target||(d.state.configurations.hostDeliveries||[]).filter(x=>x.targetId===target&&x.sourceId!==target).reduce((n,x)=>n+x.amount,0)<300)return null;
 const v=d.view(),q=v.late.commissioning;
 if(v.configurations.host.qualified||q?.siteId!==target||!/^Observe this body|^Produce \d+ more net/.test(q.reason))return null;
 d.record.progress.hostCommissioningWait={elapsed:d.state.elapsed,siteId:target,reason:q.reason,progress:q.progress,produced:q.produced};return{working:true};
}
/** Actual passenger landing waits for paid operating housing, then records native support. */
export function advanceFreshUnifiedResidentLanding(d){
 const s=d.state,r=s.experienceFinales?.resolution,p=d.record.progress;
 if(d.row.strategy!=='migratory'||r?.kind!=='separate')return null;
 const v=s.fleet.vessels.find(v=>v.id===r.vesselId),t=d.at(r.targetId);
 if(p.residentLanding){
  const q=p.residentLanding,rates=d.view().siteRates[t.id],cohorts=s.settlements.cohorts.filter(c=>q.cohortIds.includes(c.id));
  const sample={elapsed:s.elapsed,count:cohorts.reduce((n,c)=>n+c.count,0),allLanded:cohorts.every(c=>c.location==='site'&&c.siteId===t.id),capacity:settlementHabitatCapacity(s,t),support:settlementSupportFraction(s,t,rates),health:t.health,biomass:t.biomass,service:rates.service,upkeep:rates.settlementUpkeep};
  if(!q.samples.some(x=>x.elapsed===s.elapsed))q.samples.push(sample);
  if(sample.support<.999||!sample.allLanded||sample.count!==q.count)return{blocked:'Actual landed passenger support requires review: '+JSON.stringify(sample)};
  if(s.elapsed-q.elapsed>=60&&!q.observed){q.observed=true;d.milestone('actual-migratory-resident-support',{...q,siteId:t.id});}
  return null;
 }
 if(r.status!=='active'||!v||v.body.voyage||v.body.location!==r.targetId||r.delivered<600||!v.body.passengers)return null;
 const count=v.body.passengers;
 if(!d.ensure('canopy_organ',Math.ceil(count/100000),t.id))return{working:true};
 if(settlementHabitatCapacity(s,t)<count){const result=d.command('body-wake',{siteId:t.id,organId:'canopy_organ',amount:1});return result.ok?{working:true}:{blocked:result.message};}
 const cohortIds=s.settlements.cohorts.filter(c=>c.location==='ark'&&c.vesselId===v.id).map(c=>c.id),result=d.command('settle-passengers');
 if(!result.ok)return{blocked:result.message};
 p.residentLanding={elapsed:s.elapsed,count,cohortIds,samples:[],observed:false};return{working:true};
}
/** Remove an observed structural civic deficit with an explicit public concession. */
export function repairFreshUnifiedGranaryFinance(d){
 const s=d.state,p=d.record.progress;
 if(s.regionalDevelopment?.projects.some(x=>x.kind==='granary_canals'))return null;
 const fiscal=Object.values(d.record.blockers||{}).some(x=>x.message?.includes('The civic owner earns')&&x.message.includes('Renegotiate'));
 if(!fiscal&&!p.granaryFinanceWaived)return null;
 const a=s.governance.agreements.find(x=>x.kind==='access'&&x.status==='active'&&x.participants[0]==='player'&&x.participants.includes('cities')&&x.terms.paymentRate===.15);
 if(a){const r=d.command('agreement-waive-payment',{id:a.id});if(r.ok)p.granaryFinanceWaived=true;return r.ok?{working:true}:{blocked:r.message};}
 if(p.granaryFinanceWaived&&s.elapsed>=(p.granaryFinanceReopenAt??-Infinity)+120&&!s.event&&!s.lifeStory?.pending&&d.at('granary').biomass>=3060&&s.campaign.factions.cities.biomass>=2300){const r=d.command('life-story-open',{id:'granary'});if(r.ok){p.granaryFinanceReopened=true;p.granaryFinanceReopenAt=s.elapsed;}return r.ok?{working:true}:{blocked:r.message};}
 return null;
}
export function advanceFreshPath(d){
 const s=d.state,record=d.record.progress;
 const residents=advanceFreshUnifiedResidentLanding(d);if(residents)return residents;
 const finance=repairFreshUnifiedGranaryFinance(d);if(finance)return finance;
 // Native final visits pause time; they must run before the ordinary timed economy.
 if(s.experienceFinales?.resolution?.status==='completed')return advanceFreshEnding(d);
 if(record.corridorNeedsReview)return {blocked:'Real corridor operation needs strategic review: '+JSON.stringify(record.corridorNeedsReview)};
 record.lastThink??=-10;record.lastFeed??=-30;
 const at=d.at.bind(d),pending=d.pending.bind(d),attempt=d.attempt.bind(d),ensure=d.ensure.bind(d),creature=d.creature.bind(d),mark=d.milestone.bind(d);
 record.blockers=d.record.blockers;
const chain=['city','coast','floodplain','granary','metropolis','meridian','orbital'];
function actualAccess(siteId){return s.governance.agreements.some(a=>a.kind==='access'&&a.status==='active'&&a.siteIds.includes(siteId));}
function commandedRoute(siteId){return actualAccess(siteId)||s.forces.occupations.some(o=>o.siteId===siteId&&o.actorId==='player');}
function advanceConversionCorridor(){
 const source=at('coast'),target=at('floodplain');
 if(source.reserve!==3000)attempt('reserve',{siteId:source.id,value:3000});
 if(!ensure('heavy_frames')||!ensure('bulwark',1,source.id)||!ensure('solar',2,source.id)||!ensure('conduit',6,source.id))return;
 const packets=s.hungerMarine.passages.filter(p=>p.targetId===target.id&&s.forces.groups.find(g=>g.id===p.groupId)?.formId==='colossus');
 for(const p of packets.filter(p=>p.status==='delivered'))attempt('life-hunger-marine-disembark',{id:p.id});
 const landed=packets.find(p=>p.status==='landed');
 if(landed&&!s.forces.operations.some(o=>o.actorId==='player'&&['moving','fighting','holding'].includes(o.status))){attempt('life-hunger-marine-assault',{id:landed.id});return;}
 const failed=packets.map(p=>s.forces.operations.find(o=>o.id===p.operationId)).find(o=>o&&['lost','withdrawn'].includes(o.status));
 if(failed){record.corridorNeedsReview={operationId:failed.id,status:failed.status,reason:failed.reason};return;}
 if(packets.some(p=>['preparing','travelling','delivered','landed'].includes(p.status)||p.status==='assault'&&s.forces.operations.some(o=>o.id===p.operationId&&['moving','fighting','holding'].includes(o.status))))return;
 const g=s.forces.groups.find(g=>g.actorId==='player'&&g.formId==='colossus'&&g.location.kind==='site'&&g.location.siteId===source.id&&!g.operationId&&!s.forces.reservations.some(r=>r.groupIds.includes(g.id)));
 if(g)attempt('life-hunger-marine-passage',{sourceId:source.id,targetId:target.id,groupId:g.id});
 else if(!pending('creature','colossus',source.id))attempt('creature',{id:'colossus',siteId:source.id});
}

function advanceCooperativeWorld(){
 if(!record.cityShelterSaving&&at('granary').owned&&!s.regionalDevelopment.projects.some(p=>p.kind==='granary_canals')&&s.campaign.factions.cities.biomass<2100&&at('hollow').biomass>400)attempt('diplomatic-gift',{id:'cities'});
 
 if(false){const water=s.hungerServices.jobs.find(j=>j.siteId==='city'&&j.kind==='water'&&['building','active','suspended'].includes(j.status));if(!water){const ok=attempt('life-hunger-service-build',{kind:'water',siteId:'city'});if(!ok&&/room/.test(record.blockers['life-hunger-service-build:water:city']||''))ensure('conduit',at('city').organs.conduit+1,'city');}}

 for(let i=1;i<chain.length;i++){
  const id=chain[i],t=at(id),source=at(chain[i-1]);if((t.act||1)>s.campaign.act||!source.owned)continue;
  if(d.row.strategy==='conversion'&&id==='floodplain'&&!commandedRoute(id)){advanceConversionCorridor();continue;}
  const faction=s.campaign.factions[t.owner],entry=s.civicPowers.accesses.find(a=>a.siteId===id);
  const landed=s.hungerMarine.passages.find(p=>p.targetId===id&&p.status==='delivered')||s.hungerMarine.passages.find(p=>p.targetId===id&&p.status==='landed');
  if(landed&&landed.status==='delivered'&&!entry)attempt('life-hunger-marine-disembark',{id:landed.id});
  if(!entry&&!commandedRoute(id)&&landed){if(faction.relation<0&&at('hollow').biomass>160)attempt('diplomatic-gift',{id:t.owner});if(!pending('treaty',t.owner))attempt('treaty',{id:t.owner});}
  if(t.owned){
   if(d.row.strategy==='conversion'&&id==='floodplain'&&s.forces.occupations.some(o=>o.siteId===id&&o.actorId==='player')){mark('actual-conversion-corridor-occupation',{siteId:id,population:t.population,occupation:s.forces.occupations.find(o=>o.siteId===id)});ensure('solar',2,id);for(const g of s.forces.groups.filter(g=>g.actorId==='player'&&g.location.kind==='site'&&g.location.siteId===id))if(g.biomass<60)attempt('group-supply',{groupId:g.id,amount:150});}
   for(const delivery of s.hungerMarine.passages.filter(p=>p.targetId===id&&['delivered','landed'].includes(p.status)))attempt('life-hunger-marine-unload',{id:delivery.id});
   const next=at(chain[i+1]),goal=id==='granary'&&!s.regionalDevelopment.projects.some(p=>p.kind==='granary_canals')?6000:next&&!next.owned?1000:id==='orbital'?6000:120;
   if(t.reserve!==goal)attempt('reserve',{siteId:id,value:goal});if(!t.importPriority)attempt('supply',{siteId:id});
   if(!commandedRoute(id)){
    const assetKind={cities:'civic_utilities',renewal:'ecology_restoration',combine:'alternative_factory',directorate:'protected_refuge'}[t.owner];const asset=s.institutions.projects.find(p=>p.actorId===t.owner&&p.siteId===id&&['protected_refuge','orbital_guard','civic_utilities','alternative_factory','ecology_restoration','independent_habitat'].includes(p.kind)&&['building','active','suspended'].includes(p.status));
    const contract=s.humanAgendas.contracts.find(c=>c.actorId===t.owner&&c.siteId===id);
    if(!asset){if(faction.biomass<200&&at('hollow').biomass>160)attempt('diplomatic-gift',{id:t.owner});attempt('institution-pledge',{siteId:id,id:assetKind});attempt('institution-sponsor',{siteId:id,id:assetKind});}
    if(asset?.status==='active'&&asset.upkeepPaid>0&&!contract)attempt('life-human-contract-open',{actorId:t.owner,siteId:id,institutionId:asset.id,sourceId:t.biomass>=45?id:source.id});
    if(contract?.status==='probation'&&contract.verifiedSeconds>=contract.requiredSeconds)attempt('life-human-contract-cooperate',{id:contract.id});
    if(contract?.status==='cooperating'){
     const agreement=s.governance.agreements.find(a=>a.kind==='access'&&a.status==='active'&&a.participants.includes(t.owner));
     if(agreement)attempt('agreement-extend',{id:agreement.id,siteId:id,sourceId:t.biomass>=100?id:source.id});else if(!pending('treaty',t.owner))attempt('treaty',{id:t.owner});
    }
   }
   if(!commandedRoute(id))continue;
   let ready=true;for(const [organ,count]of [['collector',4],['feeder',2],['heart',1],['conduit',2],['senses',1],['cortex',1],['nursery',1]])if(!ensure(organ,count,id)){ready=false;break;}
   if(ready&&commandedRoute(id)&&s.discoveries.includes('cultivated_ecology'))ensure('reef',2,id);
   if(ready&&commandedRoute(id)&&s.discoveries.includes('radiant_lattices'))ensure('solar',1,id);
   continue;
  }
  const diplomat=s.forces.groups.some(g=>g.actorId==='player'&&g.formId==='envoy'&&g.location.kind==='site'&&g.location.siteId===id);
  if(landed&&(entry||commandedRoute(id)||diplomat)||earthRoute(source.id,id).kind!=='long-distance'){
   if(t.discovered&&!pending('colonize',id))attempt('colonize',{siteId:id});continue;
  }
  if(s.hungerMarine.passages.some(p=>p.targetId===id&&['preparing','travelling'].includes(p.status))||!commandedRoute(source.id))continue;
  let ready=true;for(const [organ,count]of [['collector',4],['feeder',2],['heart',1],['conduit',2],['senses',1],['cortex',1],['nursery',1]])if(!ensure(organ,count,source.id)){ready=false;break;}
  if(!ready)continue;
  for(const kind of ['osmotic-skin','swimming-nursery','surface-raft']){
   const structure=s.hungerMarine.structures.find(j=>j.siteId===source.id&&j.kind===kind&&['building','active','suspended'].includes(j.status));
   if(!structure){const ok=attempt('life-hunger-marine-build',{siteId:source.id,kind});if(!ok&&/room/.test(record.blockers[`life-hunger-marine-build:${kind}:${source.id}`]||''))ensure('conduit',source.organs.conduit+1,source.id);}
   if(structure?.status!=='active'){ready=false;break;}
  }
  if(!ready)continue;
  const form=t.discovered?'envoy':'scout';let g=s.forces.groups.find(g=>g.actorId==='player'&&g.formId===form&&g.location.kind==='site'&&g.location.siteId===source.id&&!g.operationId&&!s.forces.reservations.some(r=>r.groupIds.includes(g.id)));
  if(!g&&!pending('creature',form,source.id))attempt('creature',{id:form,siteId:source.id});
  if(g)attempt('life-hunger-marine-passage',{sourceId:source.id,targetId:id,groupId:g.id});
 }
}
function advanceStellarFuture(){
 const orbital=at('orbital'),ark=s.late.ark;
 if(orbital.owned&&actualAccess('orbital')&&!ark.built){ensure('carrier_gate',1,'meridian');ensure('carrier_gate',1,'orbital');}
 if(orbital.owned&&actualAccess('orbital')&&s.discoveries.includes('stellar_navigation')&&!ark.built){
  if(ensure('solar',2,'orbital')&&ensure('mobile_nursery',1,'orbital')){
   if(s.campaign.factions.directorate.relation<30)attempt('diplomatic-gift',{id:'directorate'});
   for(const purpose of ['infrastructure','ark'])if(!s.governance.agreements.some(a=>a.status==='active'&&a.kind==='land-permission'&&a.siteIds.includes('orbital')&&a.rights.purpose===purpose))attempt('land-permission',{siteId:'orbital',purpose});
   if(!orbital.structures.some(x=>x.id==='orbital_nursery')&&!pending('megaproject','orbital_nursery','orbital'))attempt('megaproject',{id:'orbital_nursery',siteId:'orbital'});
   if(ensure('ark',1,'orbital'))attempt('ark-mobilize',{siteId:'orbital'});
  }
 }
 const carried=['reef','solar','mobile_nursery','cortex'];
 if(ark.built&&!ark.launched&&!ark.voyage){
  if(d.row.strategy==='migratory'&&!ark.passengers){if(s.campaign.factions.directorate.relation<20)attempt('diplomatic-gift',{id:'directorate'});attempt('ark-load',{id:'people'});if(!ark.passengers)return;}

  mark('real living ark mobilized',{capital:ark.capital,siteId:ark.siteId});
  for(const organId of carried){if(s.mobility.cargo.some(c=>c.organId===organId)||s.mobility.jobs.some(j=>j.kind==='pack'&&j.organId===organId))continue;if(ensure(organId,1,'orbital'))attempt('mobility-pack',{organId,siteId:'orbital'});}
  if(ark.biomass<1500)attempt('fleet-load',{vesselId:s.fleet.selectedVesselId,amount:1500-ark.biomass,reserve:100});
  if(ark.biomass>=1500&&carried.every(id=>s.mobility.cargo.some(c=>c.organId===id)))attempt('fleet-voyage',{vesselId:s.fleet.selectedVesselId,targetId:'cinderbelt'});
 }
 if(ark.location==='cinderbelt'&&!ark.voyage){
  mark('actual offworld arrival',{cargo:ark.biomass,passengers:ark.passengers});
  if(!at('cinderbelt').owned)attempt('ark-found');
  for(const cargo of [...s.mobility.cargo])if(!s.mobility.jobs.some(j=>j.cargoId===cargo.id))attempt('mobility-unpack',{cargoId:cargo.id,siteId:'cinderbelt'});
  if(at('cinderbelt').owned){
   if(d.row.strategy==='migratory'&&ark.passengers>0)ensure('canopy_organ',Math.ceil(ark.passengers/100000),'cinderbelt');
   if(at('cinderbelt').organs.cortex&&at('cinderbelt').organs.reef&&!s.hungerSwarm.jobs.some(j=>j.kind==='harvest'&&j.siteId==='cinderbelt'))attempt('life-hunger-swarm-harvest',{siteId:'cinderbelt'});
   if(!record.hostCargoPreparation&&!record.unloadedSeedReserve&&ark.biomass>=1200&&attempt('ark-unload',{amount:200,reserve:1000}))record.unloadedSeedReserve=true;
   const ready=ensure('solar',2,'cinderbelt')&&ensure('reef',4,'cinderbelt')&&ensure('deepcortex',1,'cinderbelt');
   // Fund independent prerequisite branches concurrently when native attention and supply permit.
   if(ready){for(const id of ['lineage_memory','independent_broods','reciprocal_inheritance','memory_continuity','chosen_hunger'])ensure(id);ensure('seedcraft');}
   if(ready&&s.discoveries.includes('seedcraft'))ensure('void_nursery',1,'cinderbelt');
   if(s.late.commissioning.records.cinderbelt?.qualifiedAt!=null)mark('supplied offworld home commissioned',s.late.commissioning.records.cinderbelt);
   if(s.discoveries.includes('seedcraft')&&at('cinderbelt').organs.void_nursery&&!record.finalDecisionReviewed){record.finalDecisionNeeded=true;}
  }
 }
}

 // Open actual unread civic conversations, and revisit the funded granary offer.
 if(!record.reopenedFundedGranary&&!s.event&&!s.lifeStory?.pending&&at('granary').owned&&at('granary').biomass>=3060&&s.campaign.factions.cities.biomass>=2040&&s.lifeStory.threads.find(t=>t.id==='granary')?.stage===1){if(attempt('life-story-open',{id:'granary'}))record.reopenedFundedGranary=true;}
 if(!record.reopenedGranary&&!s.event&&!s.lifeStory?.pending&&at('granary').owned&&at('granary').biomass>350&&s.lifeStory.threads.find(t=>t.id==='granary')?.stage===1){if(attempt('life-story-open',{id:'granary'}))record.reopenedGranary=true;}
 if(!s.event&&!s.lifeStory?.pending){const unread=s.lifeStory.arrivals.find(a=>a.readAt===null&&(!s.lifeStory.threads.find(t=>t.id===a.threadId)?.siteId||at(s.lifeStory.threads.find(t=>t.id===a.threadId).siteId)?.owned));if(unread)attempt('life-story-open',{id:unread.threadId});}
 if(s.event||s.lifeStory?.pending){
  const v=d.view(),event=v.currentEvent||s.event||s.lifeStory.pending,chosen=decisions[event.id];
  if(chosen&&attempt(chosen.action||'choice',chosen.payload||{id:chosen.id})){if(event.id==='city_crisis')record.cityShelterSaving=false;if(s.paused&&!s.event&&!s.lifeStory?.pending)attempt('pause');return;}
  if(event.id==='city_crisis'&&attempt('choice',{id:'wait'})){record.cityShelterSaving=true;return;}

  if(s.lifeStory?.pending&&attempt('life-story-defer')){if(s.paused)attempt('pause');return;}
  return {blocked:`Unresolved story ${event.id}: ${JSON.stringify(event)}`};
 }
 if(s.paused)attempt('pause');
 if(s.campaign.act>=4&&s.speed===1)attempt('speed',{value:10});
 if(!d.microscopicOpening())return;
 mark('microscopic-emergence',{route:s.microbialOrigin.routeId});
 if(s.campaign.path)mark('regional-transition',{path:s.campaign.path});
 record.firstAgreement=s.governance.agreements.some(a=>a.kind==='access'&&a.status==='active');
 if(s.elapsed<record.lastThink+10)return;
 record.lastThink=s.elapsed;
 if(record.cityShelterSaving&&at('hollow').reserve!==3000){attempt('reserve',{siteId:'hollow',value:3000});record.shelterReserveSet=true;}
 if(!record.cityShelterSaving&&record.shelterReserveSet){attempt('reserve',{siteId:'hollow',value:120});record.shelterReserveSet=false;}

 if(d.row.strategy==='migratory'&&s.campaign.path&&!s.hungerSovereignty.strategy&&s.campaign.policies.feed==='consume')attempt('policy-feed',{id:'mixed'});
 if(d.row.strategy==='parasitism'&&actualAccess('city')&&!s.hungerSovereignty.strategy){
  const offer=s.dominion.offers.find(o=>o.siteId==='city'&&o.status==='offered');
  if(offer)attempt('dominion-accept',{id:offer.id});
  else if(!(s.dominion.regions.city?.extraction>0)&&!s.dominion.jobs.some(j=>j.siteId==='city'))attempt('dominion-terms',{siteId:'city',terms:{extraction:15,service:'generous',autonomy:'independent'}});
 }

   if(s.identity.moment==='claimed'&&s.name!=='Stillwater')attempt('name',{name:'Stillwater'});if(s.stance!=='conceal')attempt('stance',{id:'conceal'});if(s.campaign.act>=2&&!s.hungerSovereignty.strategy&&!s.hungerSovereignty.pending)attempt('life-hunger-policy-strategy',{id:d.row.strategy,sourceId:'hollow'});if(s.campaign.path&&!s.hungerSovereignty.government&&!s.hungerSovereignty.pending)attempt('life-hunger-policy-government',{id:d.row.government,sourceId:'hollow'});
   if(s.elapsed>=record.lastFeed+15&&at('hollow').organs.feeder<2){attempt('feed',{siteId:'hollow'});record.lastFeed=s.elapsed;}
   ensure('feeder',2);ensure('collector',3);ensure('senses');ensure('cortex',2);ensure('rooting');ensure('language');ensure('defense');ensure('symbiosis');if(d.row.strategy==='migratory')ensure('mobility');ensure('nursery');creature('scout');ensure('shell');ensure('conduit');
   for(const id of (d.row.strategy==='migratory'?['marsh','quarry','ridge','city']:['marsh','quarry','city'])){if(!at(id).discovered)exploreToward(s,id,attempt);else if(!at(id).owned&&!pending('colonize',id))attempt('colonize',{siteId:id});}
   for(const id of (d.row.strategy==='migratory'?['marsh','quarry','ridge']:['marsh','quarry']))if(at(id).owned){if(at(id).reserve!==200)attempt('reserve',{siteId:id,value:200});if(!at(id).importPriority)attempt('supply',{siteId:id});ensure('collector',2,id);ensure('feeder',2,id);ensure('heart',1,id);ensure('conduit',1,id);}
   creature('envoy');if(at('city').discovered&&!s.campaign.path)positionGroup(s,'envoy','city',attempt);
   if(!s.campaign.path){if(d.row.regionalResolution==='exodus'){ensure('mobility');creature('warden',2);}if(s.trust<60&&at('hollow').biomass>100)attempt('trade');attempt('resolve',{id:d.row.regionalResolution});}
   else{
    if(s.hungerSovereignty.government){const foundation=!record.cityShelterSaving&&ensure('solar',2)&&ensure('reef',3)&&ensure('deepcortex',2);if(foundation){for(const id of ['continental','planetary_metabolism','worldmind','living_transit','heavy_frames','closed_ecologies','ark_design','void_adaptation','stellar_navigation'])if(!ensure(id))break;}advanceCooperativeWorld();advanceStellarFuture();}
    if(!record.cityShelterSaving&&(s.campaign.factions.cities.relation<25||s.campaign.factions.cities.biomass<35)&&at('hollow').biomass>160)attempt('diplomatic-gift',{id:'cities'});
    if(at('city').owned){
     const localAsset=s.institutions.projects.find(p=>p.actorId==='cities'&&p.siteId==='city'&&p.kind==='civic_utilities'&&p.status==='active'&&p.upkeepPaid>0);
     const localContract=s.humanAgendas.contracts.find(c=>c.actorId==='cities'&&c.siteId==='city');
     if(localAsset&&!localContract)attempt('life-human-contract-open',{actorId:'cities',siteId:'city',institutionId:localAsset.id,sourceId:'city'});
     if(localContract?.status==='probation'&&localContract.verifiedSeconds>=localContract.requiredSeconds)attempt('life-human-contract-cooperate',{id:localContract.id});
     if(localContract?.status==='cooperating'&&!s.governance.agreements.some(a=>a.kind==='access'&&a.status==='active'&&a.siteIds.includes('city'))&&!pending('treaty','cities')){positionGroup(s,'envoy','city',attempt);attempt('treaty',{id:'cities'});}

     const cityReserve=s.hungerSovereignty.government&&!at('coast').owned?1000:120;if(at('city').reserve!==cityReserve)attempt('reserve',{siteId:'city',value:cityReserve});if(!at('city').importPriority)attempt('supply',{siteId:'city'});
     let ready=true;for(const [id,count] of [['collector',4],['heart',1],['conduit',2],['senses',1],['cortex',1]])if(!ensure(id,count,'city')){ready=false;break;}
     if(ready){
      for(const kind of ['osmotic-skin','swimming-nursery','surface-raft']){
       const structure=s.hungerMarine.structures.find(j=>j.siteId==='city'&&j.kind===kind&&['building','active','suspended'].includes(j.status));
       if(!structure)attempt('life-hunger-marine-build',{siteId:'city',kind});if(structure?.status!=='active'){ready=false;break;}
      }
     }
     const passage=s.hungerMarine.passages.find(j=>j.targetId==='coast'&&['preparing','travelling','delivered','landed','used'].includes(j.status));
     if(ready&&!passage){positionGroup(s,'envoy','city',attempt);const envoy=s.forces.groups.find(g=>g.actorId==='player'&&g.formId==='envoy'&&g.location.kind==='site'&&g.location.siteId==='city');if(envoy)attempt('life-hunger-marine-passage',{sourceId:'city',targetId:'coast',groupId:envoy.id});}
     if(passage&&['delivered','landed'].includes(passage.status)){
      mark('paid first civic shore arrival',{passageId:passage.id,targetId:'coast',cargo:passage.cargo});
      if(!at('coast').owned&&!pending('colonize','coast')){
       const ok=attempt('colonize',{siteId:'coast'});
       if(!ok){record.preciseBlocker={action:'colonize',siteId:'coast',message:'See public command journal',passageId:passage.id,access:s.civicPowers.accesses.find(r=>r.siteId==='coast'),cargo:passage.cargo};mark('fresh provisional shore blocked',record.preciseBlocker);record.stoppedAtBlocker=true;return {blocked:'Provisional coast colonization rejected; inspect journal.'};}
      }
     }
    }
    if(at('coast').owned){
     const contract=s.humanAgendas.contracts.find(c=>c.actorId==='cities'&&c.siteId==='coast');
     const coastReserve=d.row.strategy==='conversion'&&!commandedRoute('floodplain')?3000:at('floodplain').owned?120:1000;if(at('coast').reserve!==coastReserve)attempt('reserve',{siteId:'coast',value:coastReserve});if(!at('coast').importPriority)attempt('supply',{siteId:'coast'});ensure('collector',1,'coast');
     const asset=s.institutions.projects.find(p=>p.actorId==='cities'&&p.siteId==='coast'&&p.kind==='civic_utilities'&&['building','active','suspended'].includes(p.status));
     if(!asset){attempt('institution-pledge',{siteId:'coast',id:'civic_utilities'});attempt('institution-sponsor',{siteId:'coast',id:'civic_utilities'});}
     if(asset?.status==='active'&&asset.upkeepPaid>0){mark('paid useful independent asset',{id:asset.id,paid:asset.paid,upkeepPaid:asset.upkeepPaid});if(!contract)attempt('life-human-contract-open',{actorId:'cities',siteId:'coast',institutionId:asset.id,sourceId:'coast'});}
     if(contract?.status==='probation'&&contract.verifiedSeconds>=contract.requiredSeconds)attempt('life-human-contract-cooperate',{id:contract.id});
     if(contract?.status==='cooperating'&&!s.governance.agreements.some(a=>a.kind==='access'&&a.status==='active'&&a.siteIds.includes('coast'))&&!pending('treaty','cities')){const agreement=s.governance.agreements.find(a=>a.kind==='access'&&a.status==='active'&&a.participants.includes('cities'));if(agreement)attempt('agreement-extend',{id:agreement.id,siteId:'coast',sourceId:'coast'});else attempt('treaty',{id:'cities'});}
    }
   }
 if(s.hungerSovereignty.strategy===d.row.strategy&&s.hungerSovereignty.government===d.row.government){
  const site=d.row.strategy==='parasitism'?s.sites.find(t=>t.owned&&actualAccess(t.id)&&t.population>0):at(d.row.strategy==='conversion'?'quarry':'hollow');
  if(site){
   const stance=d.row.stances.find(c=>!d.record.evidence.stances.some(e=>e.choice===c&&e.observedSeconds>=10));
   if(stance&&s.hungerSovereignty.pairing?.choice!==stance)attempt('life-hunger-policy-pairing',{id:d.row.id,choice:stance,siteId:site.id});
   if(d.row.strategy!=='migratory'&&!s.hungerPaths.journeys.some(j=>j.pairId===d.row.id&&j.siteId===site.id))attempt('life-path-open',{pairId:d.row.id,siteId:site.id});
   const j=s.hungerPaths.journeys.find(j=>j.pairId===d.row.id&&j.siteId===site.id);
   if(j&&!j.receipt&&d.row.strategy==='conversion'){ensure('cortex',1,site.id);if(s.selectedSite!==site.id)attempt('life-finale-inspect',{siteId:site.id});if(!s.hungerSwarm.territories.some(t=>t.siteId===site.id&&t.footholdJobId))attempt('life-hunger-swarm-foothold',{siteId:site.id});}
   if(j&&!j.receipt&&d.row.strategy!=='migratory'){const option=j.proposal?(j.proposal.system==='terms'?'accept':'incorporate'):d.row.journeyChoice;attempt('life-path-choose',{id:j.id,choice:option});}
   if(j?.fulfilledAt!=null)mark('earned-pair-journey',{id:j.id,receipt:j.receipt});
  }
 }
 if(at('cinderbelt').owned&&at('cinderbelt').organs.void_nursery){
  const p=endingDriverState(d),v=s.fleet.vessels.find(v=>v.ownerId==='player'&&v.body.built&&v.role!=='carrier');
  const harvest=s.hungerSwarm.jobs.find(j=>j.kind==='harvest'&&j.siteId==='cinderbelt');
  if(!harvest){attempt('life-hunger-swarm-harvest',{siteId:'cinderbelt'});return;}
  if(harvest.status!=='complete')return;
  mark('finite-host-harvest',{jobId:harvest.id,processed:harvest.processed,yielded:harvest.yielded});
  const cargo=prepareFreshUnifiedHostCargo(d,v);if(cargo)return cargo;
  if(v?.body.location==='cinderbelt'&&!v.body.voyage&&!record.hostLoaded){if(v.body.biomass<4000){attempt('fleet-load',{vesselId:v.id,amount:4000-v.body.biomass,reserve:500});return;}record.hostLoaded=true;}
  if(!actualAccess('lunar_refuge')){
   const agreement=s.governance.agreements.find(a=>a.kind==='access'&&a.status==='active'&&a.participants.includes('directorate'));
   if(!agreement)return {blocked:'Earn a real Directorate agreement before requesting lunar service entry.'};
   if(s.campaign.factions.directorate.relation<30){attempt('diplomatic-gift',{id:'directorate'});return;}
   const lunar=at('lunar_refuge'),entry=s.civicPowers.accesses.find(a=>a.siteId===lunar.id);
   if(!entry){attempt('agreement-request-entry',{id:agreement.id,siteId:lunar.id});return;}
   if(v.body.voyage)return;
   if(!lunar.owned){
    // First contact permits this real discovery voyage, not a pre-discovered journey option.
    attempt('fleet-voyage',{vesselId:v.id,targetId:lunar.id});
    return;
   }
   if(!p.foundationUnloaded.includes(lunar.id)){
    if(attempt('fleet-unload',{vesselId:v.id,amount:2000,reserve:1000}))p.foundationUnloaded.push(lunar.id);
    return;
   }
   const asset=s.institutions.projects.find(a=>a.actorId==='directorate'&&a.siteId===lunar.id&&a.kind==='orbital_guard'&&['building','active','suspended'].includes(a.status));
   if(!asset){
    if(s.campaign.factions.directorate.biomass<150)attempt('diplomatic-gift',{id:'directorate'});
    attempt('institution-pledge',{siteId:lunar.id,id:'orbital_guard'});
    attempt('institution-sponsor',{siteId:lunar.id,id:'orbital_guard'});return;
   }
   const contract=s.humanAgendas.contracts.find(c=>c.actorId==='directorate'&&c.siteId===lunar.id);
   if(!contract&&asset.status==='active'&&asset.upkeepPaid>0)attempt('life-human-contract-open',{actorId:'directorate',siteId:lunar.id,sourceId:lunar.id,institutionId:asset.id});
   if(contract?.status==='probation'&&contract.verifiedSeconds>=contract.requiredSeconds)attempt('life-human-contract-cooperate',{id:contract.id});
   if(contract?.status==='cooperating')attempt('agreement-extend',{id:agreement.id,siteId:lunar.id,sourceId:lunar.id});
   if(contract&&['breached','ended'].includes(contract.status))return {blocked:'Lunar inspection requires actual restitution or fresh consent: '+contract.reason};
   return;
  }
  if(['join','replace'].includes(d.row.ending)&&!d.view().configurations.host.qualified){
   const refuge=establishFreshRefuge(d,p.refugeId);if(refuge)return refuge;
   return;
  }
  const passage=advanceFreshUnifiedMigratoryPassage(d);if(passage)return passage;
  const escort=prepareFreshUnifiedEscort(d);if(escort)return escort;
  const waiver=waiveFreshUnifiedRefugeIncome(d);if(waiver)return waiver;
  const commissioning=waitFreshUnifiedHostCommissioning(d);if(commissioning)return commissioning;
  const result=advanceFreshEnding(d);if(result?.blocked)return result;
 }
}
export default advanceFreshPath;
