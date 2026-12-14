// Fresh independent Commonwealth lives. Reuses public strategy, never historical state.
import { readFileSync } from 'node:fs';
import { advanceFreshStellarFoundation, advanceFreshEnding } from './fresh-ending-driver.mjs';
import { earthRoute } from '../../src/earth-setting.js';
import { daughterAt, canTransit } from '../../src/governance.js';
import { getView } from '../../src/engine.js';
import { positionGroup, exploreToward } from '../../tests/helpers/campaign-player.js';
const decisions=JSON.parse(readFileSync(new URL('../../docs/qa/v030-cooperative/decisions.json',import.meta.url),'utf8'));
// Pure readiness check. A planetary shortcut must not stand in for three live material proofs.
export function commonwealthEndingReady(d, configuration) {
 const s=d.state;
 return configuration?.qualified===true&&configuration.qualifiedCount>=3&&s.descendants.records.length>=3
  &&s.hungerSovereignty.strategy===d.row.strategy&&s.hungerSovereignty.government===d.row.government
  &&s.hungerPaths.journeys.some(j=>j.pairId===d.row.id&&j.receipt&&Number.isFinite(j.fulfilledAt))
  &&d.row.stances.every(choice=>d.record.evidence.stances.some(e=>e.pairId===d.row.id&&e.choice===choice&&e.paid>=25&&e.observedSeconds>0));
}
// This route asks an actual surviving sibling to consent; it never takes a civic shore.
export function advanceConsensualSiblingRoute(d){
 const s=d.state,m=s.sibling;
 if(d.row.strategy!=='conversion'||!m?.awakened)return;
 if(m.fused){d.milestone('consensual-kindred-reroute',{siteId:'abyss',perspective:m.perspective,commitments:m.agenda?.inherited||[]});return;}
 if(!s.sites.some(t=>t.owner==='sibling'&&t.health>0))return;
 if((m.relation<20||m.pact&&m.relation<50)&&!m.giftCooldown){d.command('sibling-gift');return;}
 if(s.projects.some(p=>p.kind==='sibling'))return;
 if(!m.pact&&m.relation>=20){d.command('sibling-pact');return;}
 if(m.pact&&m.relation>=50){
  d.record.progress.siblingFusionBefore??={elapsed:s.elapsed,holdings:s.sites.filter(t=>t.owner==='sibling').map(t=>({id:t.id,biomass:t.biomass,organs:{...t.organs}}))};
  d.command('sibling-fuse');
 }
}
export function advanceFreshPath(d){
 const s=d.state,record=d.record.progress;
 if(s.experienceFinales.resolution?.kind==='separate'&&s.experienceFinales.resolution.status==='active'){
  const r=s.experienceFinales.resolution,v=s.fleet.vessels.find(v=>v.id===r.vesselId);
  // Replace the vessel's protected provision with actual destination stock, never
  // relabel it as source cargo. Native FIFO unload certifies original Lunar lots only.
  if(v&&!v.body.voyage&&v.body.location===r.targetId&&r.delivered<600&&v.body.biomass<601){
   const sourceCargo=v.lots.filter(l=>l.sourceId===r.sourceId&&l.loadedAt>=r.startedAt).reduce((n,l)=>n+l.amount,0);
   if(sourceCargo>=600-r.delivered+1){
    const result=d.command('fleet-load',{vesselId:v.id,amount:600,reserve:120});
    if(result.ok){d.milestone('separate-vessel-provision-replacement',{siteId:r.targetId,sourceId:r.sourceId,originalSourceCargo:sourceCargo,delivered:r.delivered});return {working:true};}
   }
  }
 }
 if(s.ending||s.experienceFinales.resolution)return advanceFreshEnding(d);
 record.lastThink??=-10;record.lastFeed??=-30;
 const at=d.at.bind(d),pending=d.pending.bind(d),ensure=d.ensure.bind(d),creature=d.creature.bind(d),mark=d.milestone.bind(d);
 const attempt=(action,payload={})=>{const result=d.command(action,payload);if(!result.ok&&action==='life-hunger-marine-build'&&/room|space/.test(result.message))ensure('conduit',at(payload.siteId).organs.conduit+1,payload.siteId);return result.ok;};
 record.blockers=d.record.blockers;
const chain=d.row.strategy==='conversion'?['city','coast','archipelago','abyss','orbital']:['city','coast','floodplain','granary','metropolis','meridian','orbital'];
function actualAccess(siteId){if(at(siteId)?.owned&&!at(siteId).owner&&!daughterAt(s,at(siteId)))return true;return s.governance.agreements.some(a=>a.kind==='access'&&a.status==='active'&&a.siteIds.includes(siteId));}
function civicFunding(siteId,cost,neighborOnly=true){const local=at(siteId);if(local.biomass>=cost)return siteId;return s.sites.find(t=>t.owned&&!daughterAt(s,t)&&t.biomass>=cost&&actualAccess(t.id)&&(!neighborOnly||t.neighbors.includes(siteId)))?.id||siteId;}
function advanceCooperativeWorld(){
 if(at('granary').owned&&!s.regionalDevelopment.projects.some(p=>p.kind==='granary_canals')&&s.campaign.factions.cities.biomass<2100&&at('hollow').biomass>400)attempt('diplomatic-gift',{id:'cities'});
 
 if(false){const water=s.hungerServices.jobs.find(j=>j.siteId==='city'&&j.kind==='water'&&['building','active','suspended'].includes(j.status));if(!water){const ok=attempt('life-hunger-service-build',{kind:'water',siteId:'city'});if(!ok&&/room/.test(record.blockers['life-hunger-service-build:water:city']||''))ensure('conduit',at('city').organs.conduit+1,'city');}}

 for(let i=1;i<chain.length;i++){
  const id=chain[i],t=at(id),source=at(chain[i-1]);if(id==='abyss'&&!s.sibling.fused)continue;if((t.act||1)>s.campaign.act||!source.owned)continue;
  const faction=s.campaign.factions[t.owner],entry=s.civicPowers.accesses.find(a=>a.siteId===id);
  const landed=s.hungerMarine.passages.find(p=>p.targetId===id&&p.status==='delivered')||s.hungerMarine.passages.find(p=>p.targetId===id&&p.status==='landed');
  if(t.owner&&landed&&!entry&&!actualAccess(id)){const agreement=s.governance.agreements.find(a=>a.kind==='access'&&a.status==='active'&&a.participants.includes(t.owner));if(agreement)attempt('agreement-request-entry',{id:agreement.id,siteId:id});}
  for(const delivery of s.hungerMarine.passages.filter(p=>p.targetId===id&&p.status==='delivered'))attempt('life-hunger-marine-disembark',{id:delivery.id});
  if(t.owner&&!entry&&!actualAccess(id)&&landed&&(id!=='orbital'||s.humanAgendas.contracts.some(c=>c.actorId===t.owner&&c.siteId===id&&c.status==='cooperating'))){if(faction.relation<0&&at('hollow').biomass>160)attempt('diplomatic-gift',{id:t.owner});if(!pending('treaty',t.owner))attempt('treaty',{id:t.owner});}
   if(t.owner&&!actualAccess(id)&&(t.owned||landed)){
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
  if(t.owned){
   if(id==='orbital'&&faction&&!faction.giftCooldown){if(faction.biomass<200&&at('hollow').biomass>=1000)attempt('diplomatic-gift',{id:t.owner,amount:600});else if(faction.relation<35&&at('hollow').biomass>=160)attempt('diplomatic-gift',{id:t.owner});}
   for(const delivery of s.hungerMarine.passages.filter(p=>p.targetId===id&&['delivered','landed'].includes(p.status)))attempt('life-hunger-marine-unload',{id:delivery.id});
   const next=at(chain[i+1]),goal=id==='granary'&&!s.regionalDevelopment.projects.some(p=>p.kind==='granary_canals')?6000:next&&!next.owned?1000:id==='orbital'?6000:120;
   if(t.reserve!==goal)attempt('reserve',{siteId:id,value:goal});if(!t.importPriority)attempt('supply',{siteId:id});
   let ready=true;for(const [organ,count]of (id==='abyss'?[['heart',1],['conduit',2],['senses',1],['cortex',1],['nursery',1]]:[['collector',4],['feeder',2],['heart',1],['conduit',2],['senses',1],['cortex',1],['nursery',1]]))if(!ensure(organ,count,id)){ready=false;break;}
   if(id!=='abyss'&&ready&&actualAccess(id)&&s.discoveries.includes('cultivated_ecology'))ensure('reef',2,id);
   if(id!=='abyss'&&ready&&actualAccess(id)&&s.discoveries.includes('radiant_lattices'))ensure('solar',1,id);
   continue;
  }
  const diplomat=s.forces.groups.some(g=>g.actorId==='player'&&g.formId==='envoy'&&g.location.kind==='site'&&g.location.siteId===id);
  if(landed&&(!t.owner||actualAccess(id)||(id!=='orbital'&&entry))||earthRoute(source.id,id).kind!=='long-distance'){
   if(t.discovered&&!pending('colonize',id))attempt('colonize',{siteId:id});continue;
  }
  if(diplomat||s.hungerMarine.passages.some(p=>p.targetId===id&&['preparing','travelling'].includes(p.status))||!actualAccess(source.id))continue;
  let ready=true;for(const [organ,count]of (source.id==='abyss'?[['heart',1],['conduit',2],['senses',1],['cortex',1],['nursery',1]]:[['collector',4],['feeder',2],['heart',1],['conduit',2],['senses',1],['cortex',1],['nursery',1]]))if(!ensure(organ,count,source.id)){ready=false;break;}
  if(!ready)continue;
  if(source.id==='abyss'){const rate=d.view().siteRates.abyss;record.abyssForecast={elapsed:s.elapsed,supply:rate?.supply,demand:rate?.demand,service:rate?.service,maintenanceDeficit:rate?.maintenanceDeficit};if(!rate||rate.service<.999||rate.maintenanceDeficit>1e-8){return {blocked:'Deep route support deficit: inspect actual native forecast before further ticks.'};}}
  for(const kind of (id==='abyss'?['osmotic-skin','swimming-nursery','surface-raft','abyss-mantle']:source.id==='abyss'?['osmotic-skin','swimming-nursery']:['osmotic-skin','swimming-nursery','surface-raft'])){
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
// Reopen actual optional civic conversations when their quoted funding is available.
 if(!record.reopenedFundedGranary&&!s.event&&!s.lifeStory?.pending&&at('granary').owned&&at('granary').biomass>=3060&&s.campaign.factions.cities.biomass>=2040&&s.lifeStory.threads.find(t=>t.id==='granary')?.stage===1){if(attempt('life-story-open',{id:'granary'}))record.reopenedFundedGranary=true;}
 if(!record.reopenedGranary&&!s.event&&!s.lifeStory?.pending&&at('granary').owned&&at('granary').biomass>350&&s.lifeStory.threads.find(t=>t.id==='granary')?.stage===1){if(attempt('life-story-open',{id:'granary'}))record.reopenedGranary=true;}
 if(!s.event&&!s.lifeStory?.pending){const unread=s.lifeStory.arrivals.find(a=>a.readAt===null&&(!s.lifeStory.threads.find(t=>t.id===a.threadId)?.siteId||at(s.lifeStory.threads.find(t=>t.id===a.threadId).siteId)?.owned));if(unread)attempt('life-story-open',{id:unread.threadId});}

 if(s.event||s.lifeStory?.pending){
  const v=d.view(),event=v.currentEvent||s.event||s.lifeStory.pending,chosen=decisions[event.id];
  if(chosen&&attempt(chosen.action||'choice',chosen.payload||{id:chosen.id})){if(event.id==='city_crisis')record.fundShelter=false;if(s.paused&&!s.event&&!s.lifeStory?.pending)attempt('pause');return;}
  if(event.id==='city_crisis'&&attempt('choice',{id:'wait'})){record.fundShelter=true;return;}
  if(s.lifeStory?.pending&&attempt('life-story-defer')){if(s.paused&&!s.event&&!s.lifeStory?.pending)attempt('pause');return;}
  return {blocked:`Unresolved story ${event.id}: ${JSON.stringify(event)}`};
 }
 if(s.paused)attempt('pause');
 if(s.speed!==10)attempt('speed',{value:10});
 if(!d.microscopicOpening())return;
 mark('microscopic-emergence',{route:s.microbialOrigin.routeId});
 if(s.campaign.path)mark('regional-transition',{path:s.campaign.path});
 record.firstAgreement=s.governance.agreements.some(a=>a.kind==='access'&&a.status==='active');
 if(s.elapsed<record.lastThink+10)return;
 record.lastThink=s.elapsed;
 advanceConsensualSiblingRoute(d);
 const homeReserve=record.fundShelter||s.campaign.act>=5?3000:s.discoveries.includes('deep_cognition')?1000:500;
   // Prioritize the primary laboratory rather than exporting its entire research budget.
   if(s.campaign.path&&at('hollow').reserve!==homeReserve)attempt('reserve',{siteId:'hollow',value:homeReserve});
   const policyNeeded=!s.hungerSovereignty.strategy||!s.hungerSovereignty.government;
   if(policyNeeded&&!s.hungerSovereignty.pending&&at('hollow').biomass>=280&&at('hollow').reserve)attempt('reserve',{siteId:'hollow',value:40});
   if(s.identity.moment==='claimed'&&s.name!=='Stillwater')attempt('name',{name:'Stillwater'});if(s.stance!=='conceal')attempt('stance',{id:'conceal'});if(s.campaign.act>=2&&!s.hungerSovereignty.strategy&&!s.hungerSovereignty.pending)attempt('life-hunger-policy-strategy',{id:d.row.strategy,sourceId:'hollow'});if(s.campaign.daughters.some(d=>d.status==='independent')&&!s.hungerSovereignty.government&&!s.hungerSovereignty.pending)attempt('life-hunger-policy-government',{id:'commonwealth',sourceId:'hollow'});
   if(s.campaign.path&&at('hollow').reserve!==homeReserve)attempt('reserve',{siteId:'hollow',value:homeReserve});
   if(s.elapsed>=record.lastFeed+15&&at('hollow').organs.feeder<2){attempt('feed',{siteId:'hollow'});record.lastFeed=s.elapsed;}
   ensure('feeder',2);ensure('collector',3);ensure('senses');ensure('cortex',2);ensure('rooting');ensure('language');ensure('defense');ensure('symbiosis');if(d.row.strategy==='migratory')ensure('mobility');ensure('nursery');creature('scout');ensure('shell');ensure('conduit');
   for(const id of ['marsh','quarry','reservoir','ridge','city']){if(!at(id).discovered)exploreToward(s,id,attempt);else if(!at(id).owned&&!pending('colonize',id))attempt('colonize',{siteId:id});}
   for(const id of ['reservoir','ridge']){
    const body=at(id);record.frontierFeeds??={};
    if(body.owned&&!daughterAt(s,body)&&!body.organs.feeder&&body.biomass<80&&s.elapsed>=(record.frontierFeeds[id]??-Infinity)+20){attempt('feed',{siteId:id});record.frontierFeeds[id]=s.elapsed;}
   }
   for(const id of ['marsh','quarry'])if(at(id).owned&&!daughterAt(s,at(id))&&!s.descendants.jobs.some(j=>j.siteId===id)&&s.campaign.act<5){if(at(id).reserve!==200)attempt('reserve',{siteId:id,value:200});if(!at(id).importPriority)attempt('supply',{siteId:id});ensure('collector',2,id);ensure('feeder',2,id);ensure('heart',1,id);ensure('conduit',1,id);}
   creature('envoy');if(at('city').discovered&&!s.campaign.path)positionGroup(s,'envoy','city',attempt);
   if(!s.campaign.path){if(s.trust<60&&at('hollow').biomass>100)attempt('trade');attempt('resolve',{id:d.row.regionalResolution});}
   else{
    if(s.campaign.path){const foundation=ensure('solar',2)&&ensure('reef',3)&&ensure('deepcortex',2);if(foundation&&!record.fundShelter){for(const id of ['continental','planetary_metabolism','worldmind','living_transit','heavy_frames','closed_ecologies','ark_design','void_adaptation','stellar_navigation'])if(!ensure(id))break;}const worldResult=advanceCooperativeWorld();if(worldResult?.blocked)return worldResult;if((at('orbital').owned&&actualAccess('orbital'))||s.late.ark.built)advanceFreshStellarFoundation(d);}
    if((s.campaign.factions.cities.relation<25||s.campaign.factions.cities.biomass<35)&&at('hollow').biomass>160)attempt('diplomatic-gift',{id:'cities'});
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
     const coastReserve=d.row.strategy==='conversion'&&!at('archipelago').owned?1000:at('floodplain').owned?120:1000;if(at('coast').reserve!==coastReserve)attempt('reserve',{siteId:'coast',value:coastReserve});if(!at('coast').importPriority)attempt('supply',{siteId:'coast'});ensure('collector',1,'coast');
     const asset=s.institutions.projects.find(p=>p.actorId==='cities'&&p.siteId==='coast'&&p.kind==='civic_utilities'&&['building','active','suspended'].includes(p.status));
     if(!asset){attempt('institution-pledge',{siteId:'coast',id:'civic_utilities'});attempt('institution-sponsor',{siteId:'coast',id:'civic_utilities'});}
     if(asset?.status==='active'&&asset.upkeepPaid>0){mark('paid useful independent asset',{id:asset.id,paid:asset.paid,upkeepPaid:asset.upkeepPaid});if(!contract)attempt('life-human-contract-open',{actorId:'cities',siteId:'coast',institutionId:asset.id,sourceId:civicFunding('coast',45)});}
     if(contract?.status==='probation'&&contract.verifiedSeconds>=contract.requiredSeconds)attempt('life-human-contract-cooperate',{id:contract.id});
     if(contract?.status==='cooperating'&&!s.governance.agreements.some(a=>a.kind==='access'&&a.status==='active'&&a.siteIds.includes('coast'))&&!pending('treaty','cities')){const agreement=s.governance.agreements.find(a=>a.kind==='access'&&a.status==='active'&&a.participants.includes('cities'));if(agreement)attempt('agreement-extend',{id:agreement.id,siteId:'coast',sourceId:civicFunding('coast',100,false)});else attempt('treaty',{id:'cities'});}
    }
   }
 if(s.campaign.path){
  if(d.row.strategy==='parasitism'&&actualAccess('city')&&!s.dominion.regions.city?.termsAt&&!s.dominion.jobs.some(j=>j.siteId==='city')){
   const offer=s.dominion.offers?.find(o=>o.siteId==='city'&&o.status==='offered');
   if(offer)attempt('dominion-accept',{id:offer.id});else attempt('dominion-terms',{siteId:'city',terms:{extraction:15,service:'generous',autonomy:'independent'}});
  }
  ensure('delegation');
  if(!s.campaign.daughters.length&&at('marsh').owned){
   if(ensure('nursery',1,'marsh')&&ensure('cortex',1,'marsh')&&!pending('delegate','marsh'))attempt('delegate',{siteId:'marsh'});
  }
  for(const member of s.campaign.daughters){
   if(member.status==='entrusted')attempt('daughter-independence',{id:member.id});
   if(member.status==='independent'&&!s.governance.agreements.some(a=>a.kind==='daughter-compact'&&a.status==='active'&&a.participants.includes(member.id)))attempt('daughter-compact',{id:member.id});
  }
 }
 if(s.campaign.act>=4){
  if(s.campaign.act>=5){
  for(const id of ['independent_broods','lineage_memory','reciprocal_inheritance','memory_continuity','chosen_hunger','seedcraft'])ensure(id);
  if(s.late.inheritance.autonomy!=='free')attempt('inheritance-autonomy',{id:'free'});
  if(s.late.inheritance.priority!=='cultivate')attempt('inheritance-priority',{id:'cultivate'});
  if(s.late.inheritance.natives!=='partner')attempt('inheritance-natives',{id:'partner'});
  }
  for(const id of ['quarry','reservoir','ridge']){
   const t=at(id);if(!t.owned||daughterAt(s,t)||s.descendants.jobs.some(j=>j.siteId===id))continue;
   if(t.reserve!==6000)attempt('reserve',{siteId:id,value:6000});
   if(!t.importPriority)attempt('supply',{siteId:id});
   let ready=true;
   for(const [organ,n] of [['heart',1],['conduit',3],['solar',1],['reef',2],['nursery',1],['cortex',1]])if(!ensure(organ,n,id)){ready=false;break;}
   if(s.campaign.act>=5&&ready&&s.discoveries.includes('independent_broods')&&s.discoveries.includes('seedcraft')){
    const rate=d.view().siteRates[id];
    const upkeep=['fuel','arkSupply','healing','settlementUpkeep','dominionUpkeep','lifeWorldUpkeep','experienceWorldUpkeep','campaignFrontiersUpkeep','evolutionRegionsUpkeep','coexistenceOccupationUpkeep','hungerUpkeepTotal','lifePoliticsUpkeep','civicPowersUpkeep','transfer'].reduce((n,key)=>n+(rate?.[key]||0),0);
    const net=(rate?.gather||0)-upkeep;
    record.preBirthForecast??={};record.preBirthForecast[id]={elapsed:s.elapsed,net,supply:rate?.supply,demand:rate?.demand,service:rate?.service,maintenanceDeficit:rate?.maintenanceDeficit};
    if(!rate||rate.maintenanceDeficit>1e-8||rate.fuelFactor<1-1e-8||rate.service<.999){if(t.organs.collector<6)ensure('collector',t.organs.collector+1,id);continue;}
    const childCanRegenerate=d.row.strategy==='conversion'&&s.late.inheritance.priority==='cultivate'&&(rate.capacity||0)>=.5;
    if(net<.5&&!childCanRegenerate){if(t.organs.reef<4)ensure('reef',t.organs.reef+1,id);continue;}
    const birth=d.command('descendant-create',{siteId:id});if(!birth.ok&&/body space|room/.test(birth.message))ensure('conduit',t.organs.conduit+1,id);
   }
  }
  if(s.descendants.records.length)mark('material-descendants-born',{records:s.descendants.records.map(r=>({id:r.id,daughterId:r.daughterId,siteId:r.siteId}))});

 }
 if(s.hungerSovereignty.strategy===d.row.strategy&&s.hungerSovereignty.government===d.row.government){
  const site=s.sites.find(t=>t.owned&&!daughterAt(s,t)&&s.campaign.daughters.some(member=>member.status==='independent'&&member.holdings.some(id=>t.neighbors.includes(id))&&s.governance.agreements.some(a=>a.kind==='daughter-compact'&&a.status==='active'&&a.participants.includes(member.id))));
  if(site){
   if(d.row.strategy==='conversion'&&!s.hungerPaths.journeys.some(j=>j.pairId===d.row.id&&j.receipt&&Number.isFinite(j.fulfilledAt))){
    if(!record.daughterConversionDenied){
     const daughter=s.campaign.daughters.find(d=>d.status==='independent');
     if(daughter){const before=JSON.stringify(s),result=d.command('life-hunger-swarm-convert',{siteId:daughter.siteId});
      if(result.ok||JSON.stringify(s)!==before)throw new Error('Forbidden daughter conversion did not fail without native state effects.');
      record.daughterConversionDenied=true;mark('daughter-conversion-refused',{siteId:daughter.siteId,reason:result.message,nativeStateUnchanged:true});
     }
    }
    // The primary heart's water pact is protected. Convert only unencumbered parent ground.
    const target=at('reservoir');
    if(target.owned&&!daughterAt(s,target)){
     if(target.reserve!==500)attempt('reserve',{siteId:target.id,value:500});
     if(!target.importPriority)attempt('supply',{siteId:target.id});
     let ready=true;for(const [id,n] of [['collector',2],['feeder',2],['heart',1],['conduit',2],['cortex',1],['solar',2]])if(!ensure(id,n,target.id)){ready=false;break;}
     if(ready&&!s.hungerSwarm.jobs.some(j=>j.siteId===target.id&&j.kind==='foothold'))attempt('life-hunger-swarm-foothold',{siteId:target.id});
     if(s.selectedSite!==target.id)attempt('life-finale-inspect',{siteId:target.id});
    }
   }
   const stance=d.row.stances.find(c=>!d.record.evidence.stances.some(e=>e.choice===c&&e.observedSeconds>=10));
   if(stance&&s.hungerSovereignty.pairing?.choice!==stance&&site.biomass>=105){
    const priorReserve=site.reserve;
    if(priorReserve!==40)attempt('reserve',{siteId:site.id,value:40});
    attempt('life-hunger-policy-pairing',{id:d.row.id,choice:stance,siteId:site.id});
    if(site.reserve!==priorReserve)attempt('reserve',{siteId:site.id,value:priorReserve});
   }
   if(!s.hungerPaths.journeys.some(j=>j.pairId===d.row.id))attempt('life-path-open',{pairId:d.row.id,siteId:site.id});
   const j=s.hungerPaths.journeys.find(j=>j.pairId===d.row.id);
   if(j&&!j.receipt){const option=j.proposal?(j.proposal.system==='terms'?'accept':'incorporate'):d.row.journeyChoice;const result=d.command('life-path-choose',{id:j.id,choice:option});if(!result.ok&&/room|space|support/.test(result.message))ensure('conduit',site.organs.conduit+1,site.id);}
   if(j?.fulfilledAt!=null)mark('earned-pair-journey',{id:j.id,receipt:j.receipt});
   if(d.row.strategy==='parasitism'&&j?.fulfilledAt!=null&&!record.compactTerminationChecked){
    const daughter=s.campaign.daughters.find(x=>x.id===j.bound.memberId),body=at(daughter.siteId),before={parent:at('hollow').biomass,daughter:body.biomass};
    if(at('hollow').biomass>=120&&attempt('agreement-terminate',{id:j.bound.agreementId})){
     const noRefund=before.parent===at('hollow').biomass&&before.daughter===body.biomass,transitRemoved=!canTransit(s,body);
     if(!noRefund||!transitRemoved)throw new Error('Compact termination failed its native no-refund/transit boundary.');
     record.compactTerminationChecked=true;
     mark('compact-ended-without-refund',{agreementId:j.bound.agreementId,daughterId:daughter.id,noRefund,transitRemoved,independent:daughter.status==='independent'});
    }
   }

  }
 }
 // Read native live qualification; do not substitute a delegated daughter or historical flag.
 if(s.campaign.act>=5){
  const configuration=d.view().configurations.commonwealth;
  if(commonwealthEndingReady(d,configuration)){
   const civicIncome=s.governance.agreements.find(a=>a.kind==='access'&&a.status==='active'&&a.siteIds.includes('lunar_refuge')&&a.terms.paymentRate>0);
   if(at('lunar_refuge').owned&&civicIncome){const previousRate=civicIncome.terms.paymentRate;const result=d.command('agreement-waive-payment',{id:civicIncome.id});if(result.ok)mark('commissioning-payment-waiver',{agreementId:civicIncome.id,previousRate,siteIds:[...civicIncome.siteIds],rightsRetained:true});}
   mark('commonwealth-live-configuration-qualified',{configuration,descendants:s.descendants.records.map(r=>r.id)});
   return advanceFreshEnding(d);
  }
 }

}
export default advanceFreshPath;
