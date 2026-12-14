// Fresh independent Partnership lives. Reuses public strategy, never historical state.
import { advanceFreshEnding } from './fresh-ending-driver.mjs';
import { readFileSync } from 'node:fs';
import { earthRoute } from '../../src/earth-setting.js';
import { getView } from '../../src/engine.js';
import { positionGroup, exploreToward } from '../../tests/helpers/campaign-player.js';
const decisions=JSON.parse(readFileSync(new URL('../../docs/qa/v030-cooperative/decisions.json',import.meta.url),'utf8'));
export function advanceFreshPath(d){
 const s=d.state,record=d.record.progress;
 if(s.experienceFinales?.resolution?.status==='completed')return advanceFreshEnding(d);
 record.lastThink??=-10;record.lastFeed??=-30;
 const at=d.at.bind(d),pending=d.pending.bind(d),attempt=d.attempt.bind(d),ensure=d.ensure.bind(d),creature=d.creature.bind(d),mark=d.milestone.bind(d);
 record.blockers=d.record.blockers;
const chain=['city','coast','floodplain','granary','metropolis','meridian','orbital'];
function actualAccess(siteId){return s.governance.agreements.some(a=>a.kind==='access'&&a.status==='active'&&a.siteIds.includes(siteId));}
function civicFunding(siteId,cost,neighborOnly=true){const local=at(siteId);if(local.biomass>=cost)return siteId;return s.sites.find(t=>t.owned&&t.biomass>=cost&&actualAccess(t.id)&&(!neighborOnly||t.neighbors.includes(siteId)))?.id||siteId;}
function advanceCooperativeWorld(){
 if(s.campaign.act>=4&&!record.operatingGrant&&at('hollow').biomass>=6500&&s.campaign.factions.cities.biomass<600){
  const before=s.campaign.factions.cities.biomass,homeBefore=at('hollow').biomass;
  if(attempt('diplomatic-gift',{id:'cities',amount:6000})){record.operatingGrant={elapsed:s.elapsed,amount:6000,sourceId:'hollow',before,after:s.campaign.factions.cities.biomass,sourceBefore:homeBefore,sourceAfter:at('hollow').biomass};mark('paid-operating-grant',record.operatingGrant);}
 }
 if(actualAccess('granary')&&actualAccess('metropolis')&&!s.regionalDevelopment.projects.some(p=>p.kind==='granary_canals')&&at('granary').biomass>=3060){
  const selected=s.selectedSite;attempt('life-finale-inspect',{siteId:'granary'});
  const option=d.view().regionalDevelopment.options.find(o=>o.id==='granary_canals');
  if(option&&!option.disabledReason)attempt('regional-development-start',{id:'granary_canals',siteId:'granary'});
  else if(option?.support&&!option.support.disabledReason)attempt('regional-development-start',{id:'granary_canals',siteId:'granary',amount:option.support.amount,reserve:option.support.total});
  if(selected!=='granary')attempt('life-finale-inspect',{siteId:selected});
 }
 if(at('granary').owned&&!s.regionalDevelopment.projects.some(p=>p.kind==='granary_canals')&&s.campaign.factions.cities.biomass<2100&&at('hollow').biomass>400)attempt('diplomatic-gift',{id:'cities'});
 
 if(false){const water=s.hungerServices.jobs.find(j=>j.siteId==='city'&&j.kind==='water'&&['building','active','suspended'].includes(j.status));if(!water){const ok=attempt('life-hunger-service-build',{kind:'water',siteId:'city'});if(!ok&&/room/.test(record.blockers['life-hunger-service-build:water:city']||''))ensure('conduit',at('city').organs.conduit+1,'city');}}

 for(let i=1;i<chain.length;i++){
  const id=chain[i],t=at(id),source=at(chain[i-1]);if((t.act||1)>s.campaign.act||!source.owned)continue;
  const faction=s.campaign.factions[t.owner],entry=s.civicPowers.accesses.find(a=>a.siteId===id);
  const landed=s.hungerMarine.passages.find(p=>p.targetId===id&&p.status==='delivered')||s.hungerMarine.passages.find(p=>p.targetId===id&&p.status==='landed');
  if(landed&&landed.status==='delivered'&&!entry)attempt('life-hunger-marine-disembark',{id:landed.id});
  if(!entry&&!actualAccess(id)&&landed){if(faction.relation<0&&at('hollow').biomass>160)attempt('diplomatic-gift',{id:t.owner});if(!pending('treaty',t.owner))attempt('treaty',{id:t.owner});}
  if(t.owned){
   if(faction&&faction.relation<25&&at('hollow').biomass>500)attempt('diplomatic-gift',{id:t.owner});
   for(const delivery of s.hungerMarine.passages.filter(p=>p.targetId===id&&['delivered','landed'].includes(p.status)))attempt('life-hunger-marine-unload',{id:delivery.id});
   const next=at(chain[i+1]),goal=id==='granary'&&!s.regionalDevelopment.projects.some(p=>p.kind==='granary_canals')?6000:next&&!next.owned?1000:id==='orbital'?6000:120;
   if(t.reserve!==goal)attempt('reserve',{siteId:id,value:goal});if(!t.importPriority)attempt('supply',{siteId:id});
   if(!actualAccess(id)){
    const assetKind={cities:'civic_utilities',renewal:'ecology_restoration',combine:'alternative_factory',directorate:'protected_refuge'}[t.owner];const asset=s.institutions.projects.find(p=>p.actorId===t.owner&&p.siteId===id&&['protected_refuge','orbital_guard','civic_utilities','alternative_factory','ecology_restoration','independent_habitat'].includes(p.kind)&&['building','active','suspended'].includes(p.status));
    const contract=s.humanAgendas.contracts.find(c=>c.actorId===t.owner&&c.siteId===id);
    if(!asset){if(faction.biomass<200&&at('hollow').biomass>160)attempt('diplomatic-gift',{id:t.owner});attempt('institution-pledge',{siteId:id,id:assetKind});attempt('institution-sponsor',{siteId:id,id:assetKind});}
    if(asset?.status==='active'&&asset.upkeepPaid>0&&!contract)attempt('life-human-contract-open',{actorId:t.owner,siteId:id,institutionId:asset.id,sourceId:civicFunding(id,45)});
    if(contract?.status==='probation'&&contract.verifiedSeconds>=contract.requiredSeconds)attempt('life-human-contract-cooperate',{id:contract.id});
    if(contract?.status==='cooperating'){
     const agreement=s.governance.agreements.find(a=>a.kind==='access'&&a.status==='active'&&a.participants.includes(t.owner));
     if(agreement)attempt('agreement-extend',{id:agreement.id,siteId:id,sourceId:civicFunding(id,100,false)});else if(!pending('treaty',t.owner))attempt('treaty',{id:t.owner});
    }
   }
   let ready=true;for(const [organ,count]of [['collector',4],['feeder',2],['heart',1],['conduit',2],['senses',1],['cortex',1],['nursery',1]])if(!ensure(organ,count,id))ready=false;
   if(ready&&actualAccess(id)&&s.discoveries.includes('cultivated_ecology'))ensure('reef',2,id);
   if(ready&&actualAccess(id)&&s.discoveries.includes('radiant_lattices'))ensure('solar',1,id);
   continue;
  }
  const diplomat=s.forces.groups.some(g=>g.actorId==='player'&&g.formId==='envoy'&&g.location.kind==='site'&&g.location.siteId===id);
  if(landed&&(entry||actualAccess(id)||diplomat)||earthRoute(source.id,id).kind!=='long-distance'){
   if(t.discovered&&!pending('colonize',id))attempt('colonize',{siteId:id});continue;
  }
  if(s.hungerMarine.passages.some(p=>p.targetId===id&&['preparing','travelling'].includes(p.status))||!actualAccess(source.id))continue;
  let ready=true;for(const [organ,count]of [['collector',4],['feeder',2],['heart',1],['conduit',2],['senses',1],['cortex',1],['nursery',1]])if(!ensure(organ,count,source.id))ready=false;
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
  mark('real living ark mobilized',{capital:ark.capital,siteId:ark.siteId});
  for(const organId of carried){if(s.mobility.cargo.some(c=>c.organId===organId)||s.mobility.jobs.some(j=>j.kind==='pack'&&j.organId===organId))continue;if(ensure(organId,1,'orbital'))attempt('mobility-pack',{organId,siteId:'orbital'});}
  if(ark.biomass<1500)attempt('fleet-load',{vesselId:s.fleet.selectedVesselId,amount:1500-ark.biomass,reserve:100});
  if(d.row.strategy==='migratory'){
   if(s.hungerSovereignty.strategy!=='migratory'&&!s.hungerSovereignty.pending)attempt('life-hunger-policy-strategy',{id:'migratory',sourceId:'hollow'});
   if(!ark.passengers&&ark.biomass>=1500)attempt('ark-load',{id:'people'});
   // The journey owns the public departure command and its native passenger receipt.
  }else if(ark.biomass>=1500&&carried.every(id=>s.mobility.cargo.some(c=>c.organId===id)))attempt('fleet-voyage',{vesselId:s.fleet.selectedVesselId,targetId:'cinderbelt'});
 }
 // Assisted functional play funds and schedules independent required research
 // branches concurrently. Public ensure/action rules still pay every project,
 // reserve attention and enforce prerequisites; no progress or discovery is granted.
 if(d.record.validationMode==='resource-assisted-functional-not-earned'&&s.campaign.act>=5&&at('cinderbelt').owned){
  for(const id of ['treaty_architecture','lineage_memory','independent_broods','reciprocal_inheritance','memory_continuity','chosen_hunger','seedcraft'])ensure(id);
 }
 if(ark.location==='cinderbelt'&&!ark.voyage){
  mark('actual offworld arrival',{cargo:ark.biomass,passengers:ark.passengers});
  if(!at('cinderbelt').owned)attempt('ark-found');
  for(const cargo of [...s.mobility.cargo])if(!s.mobility.jobs.some(j=>j.cargoId===cargo.id))attempt('mobility-unpack',{cargoId:cargo.id,siteId:'cinderbelt'});
  if(at('cinderbelt').owned){
   if(!record.unloadedSeedReserve&&ark.biomass>=1200&&attempt('ark-unload',{amount:200,reserve:1000}))record.unloadedSeedReserve=true;
   if(!record.initialCinderHarvest&&!at('cinderbelt').owner&&at('cinderbelt').organs.reef&&at('cinderbelt').organs.cortex&&attempt('life-hunger-swarm-harvest',{siteId:'cinderbelt'})){record.initialCinderHarvest={startedAt:s.elapsed};mark('paid finite Cinder harvest',record.initialCinderHarvest);}
   const ready=ensure('solar',2,'cinderbelt')&&ensure('reef',4,'cinderbelt')&&ensure('deepcortex',1,'cinderbelt');
   if(ready)ensure('seedcraft');
   if(ready&&s.discoveries.includes('seedcraft'))ensure('void_nursery',1,'cinderbelt');
   if(s.late.commissioning.records.cinderbelt?.qualifiedAt!=null)mark('supplied offworld home commissioned',s.late.commissioning.records.cinderbelt);
   if(s.discoveries.includes('seedcraft')&&at('cinderbelt').organs.void_nursery&&!record.finalDecisionReviewed){record.finalDecisionNeeded=true;}
  }
 }
}

 // Revisit the actual civic conversation after its quoted funding becomes available.
 if(!record.existingCanalAcknowledgementV2Visited&&!s.event&&!s.lifeStory?.pending&&s.lifeStory.threads.find(t=>t.id==='granary')?.stage===1&&s.regionalDevelopment.projects.some(p=>p.kind==='granary_canals'&&['building','active','suspended'].includes(p.status))){if(attempt('life-story-open',{id:'granary'}))record.existingCanalAcknowledgementV2Visited=true;}
 if(!record.reopenedFundedGranary&&!s.event&&!s.lifeStory?.pending&&at('granary').owned&&at('granary').biomass>=3060&&s.campaign.factions.cities.biomass>=2040&&s.lifeStory.threads.find(t=>t.id==='granary')?.stage===1){if(attempt('life-story-open',{id:'granary'}))record.reopenedFundedGranary=true;}
 if(!record.reopenedGranary&&!s.event&&!s.lifeStory?.pending&&at('granary').owned&&at('granary').biomass>350&&s.lifeStory.threads.find(t=>t.id==='granary')?.stage===1){if(attempt('life-story-open',{id:'granary'}))record.reopenedGranary=true;}
 if(!s.event&&!s.lifeStory?.pending){const unread=s.lifeStory.arrivals.find(a=>a.readAt===null&&(!s.lifeStory.threads.find(t=>t.id===a.threadId)?.siteId||at(s.lifeStory.threads.find(t=>t.id===a.threadId).siteId)?.owned));if(unread)attempt('life-story-open',{id:unread.threadId});}
 if(s.event||s.lifeStory?.pending){
  const v=d.view(),event=v.currentEvent||s.event||s.lifeStory.pending;let chosen=decisions[event.id];if(event.id==='life-story-granary-response'&&s.regionalDevelopment.projects.some(p=>p.kind==='granary_canals'&&['building','active','suspended'].includes(p.status)))chosen={action:'life-story-choice',payload:{id:'granary-response:granary_canals-existing'}};
  if(chosen&&attempt(chosen.action||'choice',chosen.payload||{id:chosen.id})){if(event.id==='city_crisis')record.cityShelterSaving=false;if(s.paused&&!s.event&&!s.lifeStory?.pending)attempt('pause');return;}
  if(event.id==='city_crisis'){record.cityShelterSaving=true;if(attempt('choice',{id:'wait'}))return;}
  if(s.lifeStory?.pending&&attempt('life-story-defer')){if(s.paused&&!s.event&&!s.lifeStory?.pending)attempt('pause');return;}
  return {blocked:`Unresolved story ${event.id}: ${JSON.stringify(event)}`};
 }
 if(s.paused)attempt('pause');
 if(!d.microscopicOpening())return;
 mark('microscopic-emergence',{route:s.microbialOrigin.routeId});
 if(s.campaign.path)mark('regional-transition',{path:s.campaign.path});
 record.firstAgreement=s.governance.agreements.some(a=>a.kind==='access'&&a.status==='active');
 if(s.elapsed<record.lastThink+10)return;
 record.lastThink=s.elapsed;
 if(s.campaign.path==='exodus'&&!s.hungerSovereignty.strategy&&s.campaign.policies.feed==='consume')attempt('policy-feed',{id:'mixed'});
 if(d.row.id==='cultivation-partnership'&&s.campaign.act>=4&&actualAccess('coast')&&actualAccess('city')){
  if(!s.experienceFinales.challenges.some(r=>r.kind==='partnership'))attempt('life-finale-start',{kind:'partnership',sourceId:'coast',targetId:'city'});
  const c=s.experienceFinales.challenges.find(r=>r.kind==='partnership');
  if(c?.status==='active')for(const step of ['water','grid'])if(!c.receipts.some(r=>r.step===step))attempt('life-finale-work',{id:c.id,step});
  if(c?.status==='completed')mark('partnership-undertaking-completed',{id:c.id,sourceId:c.sourceId,targetId:c.targetId,receipts:c.receipts});
 }
 if(record.cityShelterSaving&&at('hollow').reserve!==3000)attempt('reserve',{siteId:'hollow',value:3000});
 else if(s.campaign.path&&at('hollow').reserve<(s.campaign.act>=4?1000:500))attempt('reserve',{siteId:'hollow',value:s.campaign.act>=4?1000:500});
 for(const t of s.sites.filter(t=>t.owned&&t.population>=100000&&actualAccess(t.id))){if(!s.governance.agreements.some(a=>a.kind==='joint-project'&&a.siteIds.includes(t.id)&&['active','breached'].includes(a.status))){attempt('joint-pledge',{id:'joint-grid',siteId:t.id,partnerId:t.owner});attempt('joint-project',{id:'joint-grid',siteId:t.id,partnerId:t.owner});}}
 for(const id of ['floodplain','forest']){const t=at(id);if(t.owned&&actualAccess(id)&&!s.institutions.projects.some(p=>p.siteId===id&&p.kind==='independent_habitat'&&['building','active','suspended'].includes(p.status))){attempt('institution-pledge',{siteId:id,id:'independent_habitat'});attempt('institution-sponsor',{siteId:id,id:'independent_habitat'});}}

 if(s.elapsed>=5000&&s.speed===1)attempt('speed',{value:10});
 if(s.campaign.path==='exodus'&&!at('city').owned&&!pending('treaty','cities')){d.position('envoy','city');attempt('treaty',{id:'cities'});}
 if(d.row.regionalResolution==='exodus'&&!s.campaign.path){ensure('mobility');if(!at('ridge').discovered)d.explore('ridge');else if(!at('ridge').owned&&!pending('colonize','ridge'))attempt('colonize',{siteId:'ridge'});}
 if(s.campaign.path&&d.row.strategy==='parasitism'&&!s.hungerSovereignty.strategy&&actualAccess('city')){
  const offer=s.dominion.offers.find(o=>o.siteId==='city'&&o.status==='offered');
  if(offer&&offer.response!=='refuse')attempt('dominion-accept',{id:offer.id});
  else if(!s.dominion.jobs.some(j=>j.siteId==='city'))attempt('dominion-terms',{siteId:'city',terms:{extraction:15,service:'generous',autonomy:'independent'}});
 }
 if(s.campaign.act>=4&&at('orbital').owned&&s.late.ark.built&&at('cinderbelt').owned&&s.hungerPaths.journeys.some(j=>j.pairId===d.row.id&&j.fulfilledAt!=null)){
  if(s.experienceFinales.resolution?.kind==='bargain'&&!record.bargainOperatingGrant&&s.campaign.factions.cities.biomass<100&&at('hollow').biomass>=600){const before=s.campaign.factions.cities.biomass;if(attempt('diplomatic-gift',{id:'cities',amount:600})){record.bargainOperatingGrant={elapsed:s.elapsed,amount:600,before,after:s.campaign.factions.cities.biomass};mark('paid final civic operating grant',record.bargainOperatingGrant);}}
  const plan=record.endingDriver;
  if(plan?.phase==='mother-payment-route'&&!plan.paymentSiteId&&!at('pelagos').owner&&!s.lineage.strategy.holdings.some(t=>(typeof t==='string'?t:t.siteId)==='pelagos')&&!s.lineage.sites.some(t=>t.siteId==='pelagos'&&t.assets.some(a=>a.status==='held'))){plan.paymentSiteId='pelagos';plan.motherPortId='rendezvous';mark('selected lawful Mother payment staging',{siteId:'pelagos',recipientId:'rendezvous'});}
  const ending=advanceFreshEnding(d);if(ending?.blocked)record.endingBlocker=ending;else delete record.endingBlocker;
  if(s.ending)return;
  // Assisted terminal validation does not keep commissioning unrelated Earth
  // anatomy after its sustained planetary programme has already been proved.
  // Retain the actual required stellar research/builds and native ending work.
  if(d.record.validationMode==='resource-assisted-functional-not-earned'&&record.planetaryAcceptance?.programmeReady){advanceStellarFuture();return {working:true};}
 }

   if(s.identity.moment==='claimed'&&s.name!=='Stillwater')attempt('name',{name:'Stillwater'});if(s.stance!=='conceal')attempt('stance',{id:'conceal'});if(s.campaign.act>=2&&!s.hungerSovereignty.strategy&&!s.hungerSovereignty.pending)attempt('life-hunger-policy-strategy',{id:d.row.strategy,sourceId:'hollow'});if(record.firstAgreement&&!s.hungerSovereignty.government&&!s.hungerSovereignty.pending)attempt('life-hunger-policy-government',{id:'partnership',sourceId:'hollow'});
   if(s.elapsed>=record.lastFeed+15&&at('hollow').organs.feeder<2){attempt('feed',{siteId:'hollow'});record.lastFeed=s.elapsed;}
   ensure('feeder',2);ensure('collector',3);ensure('senses');ensure('cortex',2);ensure('rooting');ensure('language');ensure('defense');ensure('symbiosis');ensure('nursery');creature('scout');ensure('shell');ensure('conduit');
   for(const id of ['marsh','quarry','city']){if(!at(id).discovered)exploreToward(s,id,attempt);else if(!at(id).owned&&!pending('colonize',id))attempt('colonize',{siteId:id});}
   for(const id of ['marsh','quarry'])if(at(id).owned){if(at(id).reserve!==200)attempt('reserve',{siteId:id,value:200});if(!at(id).importPriority)attempt('supply',{siteId:id});ensure('collector',2,id);ensure('feeder',2,id);ensure('heart',1,id);ensure('conduit',1,id);}
   creature('envoy');if(at('city').discovered&&!s.campaign.path)positionGroup(s,'envoy','city',attempt);
   if(!s.campaign.path){if(s.trust<60&&at('hollow').biomass>100)attempt('trade');attempt('resolve',{id:d.row.regionalResolution});}
   else{
    if(s.campaign.path){const foundation=!record.cityShelterSaving&&ensure('solar',2)&&ensure('reef',3)&&ensure('deepcortex',2);if(foundation){for(const id of ['continental','planetary_metabolism','worldmind','living_transit','heavy_frames','closed_ecologies','ark_design','void_adaptation','stellar_navigation'])if(!ensure(id))break;}advanceCooperativeWorld();advanceStellarFuture();}
    if((s.campaign.factions.cities.relation<25||s.campaign.factions.cities.biomass<35)&&at('hollow').biomass>160)attempt('diplomatic-gift',{id:'cities'});
    if(at('city').owned){
     if(!s.institutions.projects.some(p=>p.actorId==='cities'&&p.siteId==='city'&&p.kind==='civic_utilities')){attempt('institution-pledge',{siteId:'city',id:'civic_utilities'});attempt('institution-sponsor',{siteId:'city',id:'civic_utilities'});}
     const localAsset=s.institutions.projects.find(p=>p.actorId==='cities'&&p.siteId==='city'&&p.kind==='civic_utilities'&&p.status==='active'&&p.upkeepPaid>0);
     const localContract=s.humanAgendas.contracts.find(c=>c.actorId==='cities'&&c.siteId==='city');
     if(localAsset&&!localContract)attempt('life-human-contract-open',{actorId:'cities',siteId:'city',institutionId:localAsset.id,sourceId:'city'});
     if(localContract?.status==='probation'&&localContract.verifiedSeconds>=localContract.requiredSeconds)attempt('life-human-contract-cooperate',{id:localContract.id});
     if(localContract?.status==='cooperating'&&!s.governance.agreements.some(a=>a.kind==='access'&&a.status==='active'&&a.siteIds.includes('city'))&&!pending('treaty','cities')){positionGroup(s,'envoy','city',attempt);attempt('treaty',{id:'cities'});}

     const cityReserve=s.experienceFinales.resolution?.kind==='bargain'||s.hungerSovereignty.government&&!at('coast').owned?1000:120;if(at('city').reserve!==cityReserve)attempt('reserve',{siteId:'city',value:cityReserve});if(!at('city').importPriority)attempt('supply',{siteId:'city'});
     let ready=true;for(const [id,count] of [['collector',4],['heart',1],['conduit',2],['senses',1],['cortex',1]])if(!ensure(id,count,'city'))ready=false;
     if(ready){
      for(const kind of ['osmotic-skin','swimming-nursery','surface-raft']){
       const structure=s.hungerMarine.structures.find(j=>j.siteId==='city'&&j.kind===kind&&['building','active','suspended'].includes(j.status));
       if(!structure){const result=d.command('life-hunger-marine-build',{siteId:'city',kind});if(!result.ok&&/room/.test(result.message))ensure('conduit',at('city').organs.conduit+1,'city');}if(structure?.status!=='active'){ready=false;break;}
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
     const coastReserve=at('floodplain').owned?120:1000;if(at('coast').reserve!==coastReserve)attempt('reserve',{siteId:'coast',value:coastReserve});if(!at('coast').importPriority)attempt('supply',{siteId:'coast'});ensure('collector',1,'coast');
     const asset=s.institutions.projects.find(p=>p.actorId==='cities'&&p.siteId==='coast'&&p.kind==='civic_utilities'&&['building','active','suspended'].includes(p.status));
     if(!asset){attempt('institution-pledge',{siteId:'coast',id:'civic_utilities'});attempt('institution-sponsor',{siteId:'coast',id:'civic_utilities'});}
     if(asset?.status==='active'&&asset.upkeepPaid>0){mark('paid useful independent asset',{id:asset.id,paid:asset.paid,upkeepPaid:asset.upkeepPaid});if(!contract)attempt('life-human-contract-open',{actorId:'cities',siteId:'coast',institutionId:asset.id,sourceId:'coast'});}
     if(contract?.status==='probation'&&contract.verifiedSeconds>=contract.requiredSeconds)attempt('life-human-contract-cooperate',{id:contract.id});
     if(contract?.status==='cooperating'&&!s.governance.agreements.some(a=>a.kind==='access'&&a.status==='active'&&a.siteIds.includes('coast'))&&!pending('treaty','cities')){const agreement=s.governance.agreements.find(a=>a.kind==='access'&&a.status==='active'&&a.participants.includes('cities'));if(agreement)attempt('agreement-extend',{id:agreement.id,siteId:'coast',sourceId:'coast'});else attempt('treaty',{id:'cities'});}
    }
   }
 if(s.hungerSovereignty.strategy===d.row.strategy&&s.hungerSovereignty.government===d.row.government){
  const stanceSite=s.sites.find(t=>t.owned&&actualAccess(t.id)&&t.population>0);
  const stance=d.row.stances.find(c=>!d.record.evidence.stances.some(e=>e.choice===c&&e.observedSeconds>=10));
  if(stanceSite&&stance&&s.hungerSovereignty.pairing?.choice!==stance&&stanceSite.biomass>=65){const reserve=stanceSite.reserve;attempt('reserve',{siteId:stanceSite.id,value:40});attempt('life-hunger-policy-pairing',{id:d.row.id,choice:stance,siteId:stanceSite.id});attempt('reserve',{siteId:stanceSite.id,value:reserve});}
  const site=s.sites.find(t=>t.owned&&actualAccess(t.id)&&t.population>0&&(d.row.strategy!=='conversion'||s.institutions.projects.some(p=>p.siteId===t.id&&p.actorId===t.owner&&p.status==='active'&&p.arrears===0&&p.paid.institution>0&&p.upkeepPaid>0&&p.uptime>0))&&(d.row.strategy!=='migratory'||s.late.ark.built&&s.late.ark.siteId===t.id));
  if(site){
   if(!s.hungerPaths.journeys.some(j=>j.pairId===d.row.id&&j.siteId===site.id))attempt('life-path-open',{pairId:d.row.id,siteId:site.id});
   const j=s.hungerPaths.journeys.find(j=>j.pairId===d.row.id&&j.siteId===site.id);
   if(j&&!j.receipt){const opts=d.view().hungerPaths.journeys.find(x=>x.id===j.id)?.choices||[]; const wanted=j.proposal?(j.proposal.system==='terms'?'accept':'incorporate'):d.row.journeyChoice;const option=opts.find(o=>(o.id===wanted||o.id.startsWith(wanted+':'))&&!o.reason&&(wanted!=='voyage'||o.payload.targetId==='cinderbelt'));if(option)attempt('life-path-choose',{id:j.id,choice:option.id});}
   if(j?.fulfilledAt!=null)mark('earned-pair-journey',{id:j.id,receipt:j.receipt});
  }
 }
}
export default advanceFreshPath;
