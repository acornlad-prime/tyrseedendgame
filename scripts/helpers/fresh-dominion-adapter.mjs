// Four independent Dominion lives; all game writes go through the audited driver.
import { advanceFreshEnding, endingDriverState, advanceFreshStellarFoundation, establishFreshRefuge, maintainFreshStellarHome } from './fresh-ending-driver.mjs';
import { stellarControlActors } from '../../src/forces.js';
import { daughterAt } from '../../src/governance.js';
import { regionalOccupationSupport } from '../../src/region-scale.js';
import { distributedBodyOperatingCount } from '../../src/distributed-body.js';
import { vesselHold } from '../../src/fleet-state.js';
import { motherHasSupport, motherCapability } from '../../src/mother.js';
import { earthRoute } from '../../src/earth-setting.js';
import { positionGroup, exploreToward } from '../../tests/helpers/campaign-player.js';
/** Minimum paid colossi to meet the actual regional force and defense quotes. */
export function dominionRegionalColossi(s,siteId){const q=regionalOccupationSupport(s,s.sites.find(t=>t.id===siteId),{actorId:'player'});return Math.max(1,Math.ceil(q.requiredForceCapital/450),Math.ceil(q.required/24));}
/** Establish real automated feeding after the first paid power organ, before expansion. */
export function prepareDominionReceivingMetabolism(d, siteId) {
 return d.ensure('solar',1,siteId)&&d.ensure('feeder',2,siteId)&&d.ensure('solar',2,siteId);
}
/** Stage actual defensive anatomy and bodies before inviting a real intervention. */
export function prepareDominionDefenders(d, siteId) {
 const s=d.state,t=d.at(siteId);if(!t?.owned||t.ruined||t.health<.9||daughterAt(s,t)||t.owner==='sibling')return {blocked:'A real commanded healthy stellar root is required for defensive staging.',siteId};
 for(const [id,count]of [['solar',3],['nursery',1],['bulwark',1]])if(!d.ensure(id,count,siteId))return {working:true};
 const groups=s.forces.groups.filter(g=>g.actorId==='player'&&g.formId==='colossus'&&g.location.kind==='site'&&g.location.siteId===siteId&&!g.operationId&&!s.forces.reservations.some(r=>r.groupIds.includes(g.id)));
 if(groups.length<3){if(!d.pending('creature','colossus',siteId))d.command('creature',{id:'colossus',siteId});return {working:true};}
 for(const g of groups){if(g.readiness<.9)return {working:true};if(g.biomass<60){const result=d.command('group-supply',{groupId:g.id,amount:100});return result.ok?{working:true}:{blocked:result.message};}}
 if(t.biomass<500)return {working:true,reason:'Accumulate actual local defense and upkeep reserves.'};
 return null;
}
/** Pure route choice over actual current holdings. A route is not a conquest receipt. */
export function nextDominionConquestPort(s, fromId, capability) {
 const wanted=new Set([...capability.productiveSites,...capability.supportSites,...(capability.strongholdControlled?[]:['cradle'])]);
 for(const g of s.forces.groups)if(g.actorId==='mother'&&['warden','colossus'].includes(g.formId)&&g.capital.length&&g.location.kind==='site')wanted.add(g.location.siteId);
 for(const j of s.lineage.jobs)wanted.add(j.siteId);
 const queue=[[fromId]],seen=new Set([fromId]);
 while(queue.length){const path=queue.shift(),id=path.at(-1),t=s.sites.find(t=>t.id===id);if(path.length>1&&wanted.has(id))return path[1];for(const next of t?.neighbors||[]){const n=s.sites.find(t=>t.id===next);if(!n||n.act!==5||seen.has(next)||daughterAt(s,n)||n.owner==='sibling'||n.owner&&!n.owned)continue;seen.add(next);queue.push([...path,next]);}}
 return null;
}
/** Actual paid force buildup, physical embarkation, voyage and local ark assault. */
export function advanceDominionConquest(d) {
 const s=d.state,p=endingDriverState(d),capacity=motherCapability(s);if(capacity.defeated)return null;
 const vessel=s.fleet.vessels.find(v=>v.id===p.vesselId&&v.ownerId==='player'&&v.controllerId==='player'&&v.body.built);
 if(!vessel)return {blocked:'Replace needs its actual commanded inhabited vessel.'};
 const issue=(action,payload={})=>{const r=d.command(action,payload);return r.ok?{working:true}:{blocked:r.message,action,payload};};
 if(s.fleet.selectedVesselId!==vessel.id)return issue('fleet-select',{vesselId:vessel.id});
 const a=vessel.body;if(a.voyage)return {working:true};
 if(s.forces.operations.some(o=>o.actorId==='player'&&['moving','fighting','holding'].includes(o.status)))return {working:true};
 const t=d.at(a.location),free=g=>g.actorId==='player'&&g.formId==='colossus'&&g.capital.length&&!g.operationId&&!s.forces.reservations.some(r=>r.groupIds.includes(g.id)),aboard=s.forces.groups.filter(g=>free(g)&&g.location.kind==='ark'&&(g.location.vesselId||'vessel-1')===vessel.id),local=s.forces.groups.filter(g=>free(g)&&g.location.kind==='site'&&g.location.siteId===t.id);
 const enemy=stellarControlActors(s,t).includes('mother')||t.lineage&&!t.owned;
 if(!t.owned){
  if(enemy){
   if(!s.late.mother.opposed)return issue('mother-oppose');
   if(aboard.length<6||a.biomass<1200||aboard.some(g=>g.readiness<.9)){const refuge=t.neighbors.map(id=>d.at(id)).find(n=>n?.owned&&!daughterAt(s,n)&&n.owner!=='sibling');if(refuge)return issue('fleet-voyage',{vesselId:vessel.id,targetId:refuge.id});return {blocked:'The surviving assault needs a real supplied withdrawal route; no commanded adjacent port remains.',siteId:t.id};}
   return issue('operation',{kind:'secure',sourceId:t.id,siteId:t.id,groupIds:aboard.map(g=>g.id),support:300,withdrawAt:.35});
  }
  return issue('ark-found');
 }
 if(daughterAt(s,t)||t.owner==='sibling')return {blocked:'The conquered route now belongs to another independent mind; no appropriation is permitted.',siteId:t.id};
 // Captured shores get real carried material and feeding before becoming supply bases.
 if(t.biomass<500&&a.biomass>1000)return issue('fleet-unload',{vesselId:vessel.id,amount:Math.min(1200,a.biomass-300),reserve:300});
 if(!d.ensure('feeder',2,t.id))return {working:true};
 const metabolism=maintainFreshStellarHome(d,t.id);if(metabolism)return metabolism;
 for(const [id,count]of [['solar',4],['nursery',1],['bulwark',1]])if(!d.ensure(id,count,t.id))return {working:true};
 if(t.reserve!==1000)return issue('reserve',{siteId:t.id,value:1000});
 if(s.forces.occupations.some(o=>o.siteId===t.id&&o.actorId==='player')){const guards=s.forces.groups.filter(g=>g.actorId==='player'&&g.formId==='warden'&&g.location.kind==='site'&&g.location.siteId===t.id);if(guards.length<2){if(!d.pending('creature','warden',t.id))return issue('creature',{id:'warden',siteId:t.id});return {working:true};}for(const g of guards)if(g.biomass<30)return issue('group-supply',{groupId:g.id,amount:60});}
 const chosenLocal=[...local].sort((a,b)=>(a.biomass+a.capital.reduce((n,x)=>n+x,0))-(b.biomass+b.capital.reduce((n,x)=>n+x,0))).slice(0,Math.max(0,6-aboard.length)),army=[...aboard,...chosenLocal];
 if(army.length<6){if(!d.pending('creature','colossus',t.id))return issue('creature',{id:'colossus',siteId:t.id});return {working:true};}
 for(const g of army){if(g.readiness<.9)return {working:true};if(g.biomass<60)return issue('group-supply',{groupId:g.id,amount:100});}
 if(chosenLocal.length){const g=chosenLocal[0],mass=g.biomass+g.capital.reduce((n,x)=>n+x,0),hold=vesselHold(s,vessel.id);if(hold.free<mass){const amount=mass-hold.free;if(a.biomass-amount<300)return {blocked:'Actual vessel capacity cannot carry the surviving conquest army beside its retained cargo.',hold};return issue('fleet-unload',{vesselId:vessel.id,amount,reserve:300});}return issue('group-embark',{groupId:g.id});}
 const hold=vesselHold(s,vessel.id),goal=Math.min(2500,a.biomass+hold.free);
 if(goal<1400)return {blocked:'Actual hold leaves insufficient operational reserve beside embarked bodies and anatomy.',hold};
 if(a.biomass<goal-1)return issue('fleet-load',{vesselId:vessel.id,amount:goal-a.biomass,reserve:500});
 if(!s.late.mother.opposed)return issue('mother-oppose');
 const next=nextDominionConquestPort(s,t.id,capacity);
 if(!next)return {working:true,reason:'Observe real remaining Mother formations in transit; no victory is inferred while capability remains.'};
 p.conquest={fromId:t.id,nextId:next,groupIds:aboard.map(g=>g.id),capability:capacity,observedAt:s.elapsed};
 return issue('fleet-voyage',{vesselId:vessel.id,targetId:next});
}
function advanceDominionEnding(d){
 const s=d.state,p=endingDriverState(d);p.refugeId='pelagos';
 if(p.resolution==='join'&&!s.lineage.compact&&!s.lineage.negotiation){
  const foundation=advanceFreshStellarFoundation(d);if(foundation)return foundation;
  const supported=s.sites.filter(t=>motherHasSupport(s,t.id));
  const source=s.sites.find(t=>t.act===5&&t.owned&&!daughterAt(s,t)&&t.owner!=='sibling'&&supported.some(port=>t.neighbors.includes(port.id)));
  if(source){p.paymentSiteId=source.id;p.motherPortId=supported.find(port=>source.neighbors.includes(port.id)).id;}
  else {const refuge=d.at(p.refugeId),holders=stellarControlActors(s,refuge),port=supported.find(port=>refuge.neighbors.includes(port.id));if(!port||holders.some(id=>id!=='player')||refuge.lineage||refuge.contested)return {blocked:'No actual commanded payment route or open adjacent staging ground beside a supported Mother nursery.',holders};p.paymentSiteId=refuge.id;p.motherPortId=port.id;}
 }
 if(p.resolution==='resist'&&!s.late.mother.opposed&&!s.experienceFinales.resolution&&!s.ending){
  const foundation=advanceFreshStellarFoundation(d);if(foundation)return foundation;
  const refuge=d.at(p.refugeId),holders=stellarControlActors(s,refuge);
  if(!refuge.owned&&(holders.some(id=>id!=='player')||refuge.lineage||refuge.contested))return {blocked:'The intended defensive refuge has a real current independent holder; inspect the earned map and plan actual lawful settlement or supplied conquest before opposition.',siteId:refuge.id,holders};
  const arrival=establishFreshRefuge(d,p.refugeId);if(arrival)return arrival;
  const targets=[p.homeId,p.refugeId].filter(id=>d.at(id).neighbors.some(other=>motherHasSupport(s,other)));
  if(!targets.length)return {blocked:'Neither real stellar home is adjacent to a currently supported Mother nursery. Inspect the actual lineage before selecting a defense route.'};
  for(const id of targets){const defense=prepareDominionDefenders(d,id);if(defense)return defense;}
 }
 if(p.resolution==='replace'&&!s.experienceFinales.resolution&&!s.ending){const foundation=advanceFreshStellarFoundation(d);if(foundation)return foundation;const conquest=advanceDominionConquest(d);if(conquest)return conquest;}
 return advanceFreshEnding(d);
}
/** Consensual inherited deep-water port, followed by actual transported military landing. */
export function stabilizeDominionInheritedPort(d){
 const s=d.state,t=d.at('abyss');if(!s.sibling.fused||!t.owned)return;
 // Never spend a simulation tick knowingly brownout-stalling the inherited body.
 for(let n=0;n<40;n++){const q=d.view().siteRates.abyss;if(!q||!(q.maintenanceDeficit>1e-8||(q.maintenance||0)+(q.serviceDemand||0)+6>(q.supply??Infinity)))return;
  const id=['deepcortex','reef','collector','solar','feeder','cortex','shell'].find(id=>distributedBodyOperatingCount(s,t,id)>(id==='cortex'?1:0));
  if(!id&&!(q.maintenanceDeficit>1e-8))return;
  if(!id||!d.command('body-sleep',{siteId:t.id,organId:id,amount:1}).ok)return {blocked:'Inherited Abyss support deficit cannot be safely reduced through available public sleep actions.'};
 }
 return {blocked:'Inherited Abyss support needs another explicit review.'};
}
export function advanceDominionSiblingCorridor(d){
 const s=d.state,m=s.sibling,a=d.at('abyss'),o=d.at('orbital');
 if(!m.awakened)return {blocked:'No living sibling is available for a consensual orbital corridor.'};
 if(!m.fused){
  if(!s.sites.some(t=>t.owner==='sibling'&&t.health>0))return {blocked:'The sibling has no surviving body to join.'};
  if((m.relation<20||m.pact&&m.relation<50)&&!m.giftCooldown)d.command('sibling-gift');
  else if(!s.projects.some(p=>p.kind==='sibling')){if(!m.pact&&m.relation>=20)d.command('sibling-pact');else if(m.pact&&m.relation>=50)d.command('sibling-fuse');}
  return;
 }
 if(!a.owned)return {blocked:'The consensually inherited Abyss body is no longer held.'};
 d.milestone('consensual sibling orbital corridor',{holdings:m.holdings,perspective:m.perspective});
 const safety=stabilizeDominionInheritedPort(d);if(safety)return safety;
 if(m.perspective?.proposal)d.command('sibling-decline');
 const packets=s.hungerMarine.passages.filter(p=>p.sourceId==='abyss'&&p.targetId==='orbital');
 for(const p of packets.filter(p=>p.status==='delivered'))d.command('life-hunger-marine-disembark',{id:p.id});
 if(o.owned){
  for(const p of packets.filter(p=>['delivered','landed'].includes(p.status)))d.command('life-hunger-marine-unload',{id:p.id});
  if(o.reserve!==3000)d.command('reserve',{siteId:o.id,value:3000});if(!o.importPriority)d.command('supply',{siteId:o.id});
  if(!prepareDominionReceivingMetabolism(d,o.id)||!d.ensure('heart',1,o.id)||!d.ensure('reef',3,o.id))return {working:true};return;
 }
 const landed=packets.filter(p=>p.status==='landed'&&s.forces.groups.some(g=>g.id===p.groupId&&g.formId==='colossus'));
 if(landed.length>=2&&!s.forces.operations.some(o=>o.actorId==='player'&&['moving','fighting','holding'].includes(o.status)))d.command('life-hunger-marine-assault',{id:landed[0].id});
 if(!d.ensure('nursery',1,a.id))return;
 for(const kind of ['osmotic-skin','swimming-nursery','surface-raft']){const p=s.hungerMarine.structures.find(p=>p.siteId===a.id&&p.kind===kind&&['building','active','suspended'].includes(p.status));if(!p){const result=d.command('life-hunger-marine-build',{siteId:a.id,kind});if(!result.ok&&/room/.test(result.message))d.ensure('conduit',a.organs.conduit+1,a.id);}if(p?.status!=='active')return;}
 if(!o.discovered){if(!packets.some(p=>['preparing','travelling'].includes(p.status))){const scout=s.forces.groups.find(g=>g.actorId==='player'&&g.formId==='scout'&&g.location.kind==='site'&&g.location.siteId===a.id&&!g.operationId);if(scout)d.command('life-hunger-marine-passage',{sourceId:a.id,targetId:o.id,groupId:scout.id});else if(!d.pending('creature','scout',a.id))d.command('creature',{id:'scout',siteId:a.id});}return;}
 const militaryPackets=packets.filter(p=>s.forces.groups.some(g=>g.id===p.groupId&&g.formId==='colossus'));
 const army=s.forces.groups.filter(g=>g.actorId==='player'&&g.formId==='colossus'&&g.location.kind==='site'&&g.location.siteId===a.id&&!g.operationId&&!s.forces.reservations.some(r=>r.groupIds.includes(g.id)));
 if(militaryPackets.length<2){if(army.length)d.command('life-hunger-marine-passage',{sourceId:a.id,targetId:o.id,groupId:army[0].id});else if(!d.pending('creature','colossus',a.id))d.command('creature',{id:'colossus',siteId:a.id});}
}
export async function advanceFreshPath(d) {
 // Native aftermath is paused: its public visits must bypass simulation-time throttles.
 if(d.state.experienceFinales?.resolution?.status==='completed'||d.state.ending)return advanceFreshEnding(d);
 const s=d.state, record=d.record.progress, at=d.at.bind(d), pending=d.pending.bind(d), attempt=d.attempt.bind(d), ensure=d.ensure.bind(d), creature=d.creature.bind(d);
 const mark=(label,detail={})=>d.milestone(label,detail);
const chain=['city','coast','floodplain','granary','metropolis','meridian','orbital'];
function actualAccess(siteId){return s.governance.agreements.some(a=>a.kind==='access'&&a.status==='active'&&a.siteIds.includes(siteId));}
function advanceMilitaryWorld(){
 for(let i=3;i<chain.length;i++){
  const id=chain[i],t=at(id),source=at(chain[i-1]);if(!source.owned||(t.act||1)>s.campaign.act)continue;
  const packets=s.hungerMarine.passages.filter(p=>p.sourceId===source.id&&p.targetId===id);
  for(const packet of packets.filter(p=>p.status==='delivered'))attempt('life-hunger-marine-disembark',{id:packet.id});
  if(t.owned&&t.administration==='rule'){
   for(const packet of packets.filter(p=>['delivered','landed'].includes(p.status)))attempt('life-hunger-marine-unload',{id:packet.id});
   if(t.reserve!==3000)attempt('reserve',{siteId:id,value:3000});if(!t.importPriority)attempt('supply',{siteId:id});
   for(const [organ,count]of [['solar',2],['feeder',2],['heart',1],['conduit',4],['reef',3],['senses',1],['cortex',2],['nursery',1],['bulwark',1]])if(!ensure(organ,count,id))break;
   continue;
  }
  if(packets.some(p=>p.status==='landed')&&!s.forces.operations.some(o=>o.actorId==='player'&&['moving','fighting','holding'].includes(o.status)))attempt('life-hunger-marine-assault',{id:packets.find(p=>p.status==='landed').id});
  if(!t.discovered&&earthRoute(source.id,id).kind!=='long-distance')exploreToward(s,id,attempt);
  let ready=true;for(const [organ,count]of [['solar',2],['feeder',2],['heart',1],['conduit',4],['reef',2],['nursery',1],['bulwark',1]])if(!ensure(organ,count,source.id)){ready=false;break;}if(!ready)continue;
  const localArmy=s.forces.groups.filter(g=>g.actorId==='player'&&g.formId==='colossus'&&g.location.kind==='site'&&g.location.siteId===source.id&&!g.operationId&&!s.forces.reservations.some(r=>r.groupIds.includes(g.id)));
  if(localArmy.length<3&&!pending('creature','colossus',source.id))attempt('creature',{id:'colossus',siteId:source.id});
  if(earthRoute(source.id,id).kind!=='long-distance'){
   if(localArmy.length>=3&&t.discovered&&!s.forces.operations.some(o=>o.actorId==='player'&&['moving','fighting','holding'].includes(o.status)))attempt('operation',{kind:'secure',sourceId:source.id,siteId:id,groupIds:localArmy.slice(1).map(g=>g.id),support:300,withdrawAt:.3});
   continue;
  }
  for(const kind of ['osmotic-skin','swimming-nursery','surface-raft']){const structure=s.hungerMarine.structures.find(j=>j.siteId===source.id&&j.kind===kind&&['building','active','suspended'].includes(j.status));if(!structure){const result=d.command('life-hunger-marine-build',{siteId:source.id,kind});if(!result.ok&&/room/.test(result.message))ensure('conduit',source.organs.conduit+1,source.id);}if(structure?.status!=='active'){ready=false;break;}}
  if(ready&&localArmy.length>=3&&packets.filter(p=>!['lost','cancelled'].includes(p.status)).length<2)attempt('life-hunger-marine-passage',{sourceId:source.id,targetId:id,groupId:localArmy.at(-1).id});
 }
}
function advanceCooperativeWorld(){
 if(at('granary').owned&&!s.regionalDevelopment.projects.some(p=>p.kind==='granary_canals')&&s.campaign.factions.cities.biomass<2100&&at('hollow').biomass>400)attempt('diplomatic-gift',{id:'cities'});
 
 if(false){const water=s.hungerServices.jobs.find(j=>j.siteId==='city'&&j.kind==='water'&&['building','active','suspended'].includes(j.status));if(!water){const ok=attempt('life-hunger-service-build',{kind:'water',siteId:'city'});if(!ok&&/room/.test(d.record.blockers[JSON.stringify(['life-hunger-service-build',{kind:'water',siteId:'city'}])]?.message||''))ensure('conduit',at('city').organs.conduit+1,'city');}}

 for(let i=3;i<chain.length;i++){
  const id=chain[i],t=at(id),source=at(chain[i-1]);if((t.act||1)>s.campaign.act||!source.owned)continue;
  const faction=s.campaign.factions[t.owner],entry=s.civicPowers.accesses.find(a=>a.siteId===id);
  const landed=s.hungerMarine.passages.find(p=>p.targetId===id&&p.status==='delivered')||s.hungerMarine.passages.find(p=>p.targetId===id&&p.status==='landed');
  if(landed&&landed.status==='delivered'&&!entry)attempt('life-hunger-marine-disembark',{id:landed.id});
  if(!entry&&!actualAccess(id)&&landed){if(faction.relation<0&&at('hollow').biomass>160)attempt('diplomatic-gift',{id:t.owner});if(!pending('treaty',t.owner))attempt('treaty',{id:t.owner});}
  if(t.owned){
   for(const delivery of s.hungerMarine.passages.filter(p=>p.targetId===id&&['delivered','landed'].includes(p.status)))attempt('life-hunger-marine-unload',{id:delivery.id});
   const next=at(chain[i+1]),goal=id==='granary'&&!s.regionalDevelopment.projects.some(p=>p.kind==='granary_canals')?6000:next&&!next.owned?1000:id==='orbital'?6000:120;
   if(t.reserve!==goal)attempt('reserve',{siteId:id,value:goal});if(!t.importPriority)attempt('supply',{siteId:id});
   if(!actualAccess(id)){
    const assetKind={cities:'civic_utilities',renewal:'ecology_restoration',combine:'alternative_factory',directorate:'protected_refuge'}[t.owner];const asset=s.institutions.projects.find(p=>p.actorId===t.owner&&p.siteId===id&&['protected_refuge','orbital_guard','civic_utilities','alternative_factory','ecology_restoration','independent_habitat'].includes(p.kind)&&['building','active','suspended'].includes(p.status));
    const contract=s.humanAgendas.contracts.find(c=>c.actorId===t.owner&&c.siteId===id);
    if(!asset){if(faction.biomass<200&&at('hollow').biomass>160)attempt('diplomatic-gift',{id:t.owner});attempt('institution-pledge',{siteId:id,id:assetKind});attempt('institution-sponsor',{siteId:id,id:assetKind});}
    if(asset?.status==='active'&&asset.upkeepPaid>0&&!contract)attempt('life-human-contract-open',{actorId:t.owner,siteId:id,institutionId:asset.id,sourceId:id});
    if(contract?.status==='probation'&&contract.verifiedSeconds>=contract.requiredSeconds)attempt('life-human-contract-cooperate',{id:contract.id});
    if(contract?.status==='cooperating'){
     const agreement=s.governance.agreements.find(a=>a.kind==='access'&&a.status==='active'&&a.participants.includes(t.owner));
     if(agreement)attempt('agreement-extend',{id:agreement.id,siteId:id,sourceId:id});else if(!pending('treaty',t.owner))attempt('treaty',{id:t.owner});
    }
   }
   let ready=true;for(const [organ,count]of [['collector',4],['feeder',2],['heart',1],['conduit',2],['senses',1],['cortex',1],['nursery',1]])if(!ensure(organ,count,id)){ready=false;break;}
   if(ready&&actualAccess(id)&&s.discoveries.includes('cultivated_ecology'))ensure('reef',2,id);
   if(ready&&actualAccess(id)&&s.discoveries.includes('radiant_lattices'))ensure('solar',1,id);
   continue;
  }
  const diplomat=s.forces.groups.some(g=>g.actorId==='player'&&g.formId==='envoy'&&g.location.kind==='site'&&g.location.siteId===id);
  if(landed&&(entry||actualAccess(id)||diplomat)||earthRoute(source.id,id).kind!=='long-distance'){
   if(t.discovered&&!pending('colonize',id))attempt('colonize',{siteId:id});continue;
  }
  if(s.hungerMarine.passages.some(p=>p.targetId===id&&['preparing','travelling'].includes(p.status))||(!actualAccess(source.id)&&source.administration!=='rule'))continue;
  let ready=true;for(const [organ,count]of [['collector',4],['feeder',2],['heart',1],['conduit',2],['senses',1],['cortex',1],['nursery',1]])if(!ensure(organ,count,source.id)){ready=false;break;}
  if(!ready)continue;
  for(const kind of ['osmotic-skin','swimming-nursery','surface-raft']){
   const structure=s.hungerMarine.structures.find(j=>j.siteId===source.id&&j.kind===kind&&['building','active','suspended'].includes(j.status));
   if(!structure){const ok=attempt('life-hunger-marine-build',{siteId:source.id,kind});if(!ok&&/room/.test(d.record.blockers[JSON.stringify(['life-hunger-marine-build',{siteId:source.id,kind}])]?.message||''))ensure('conduit',source.organs.conduit+1,source.id);}
   if(structure?.status!=='active'){ready=false;break;}
  }
  if(!ready)continue;
  const form=t.discovered?'envoy':'scout';let g=s.forces.groups.find(g=>g.actorId==='player'&&g.formId===form&&g.location.kind==='site'&&g.location.siteId===source.id&&!g.operationId&&!s.forces.reservations.some(r=>r.groupIds.includes(g.id)));
  if(!g&&!pending('creature',form,source.id))attempt('creature',{id:form,siteId:source.id});
  if(g)attempt('life-hunger-marine-passage',{sourceId:source.id,targetId:id,groupId:g.id});
 }
}

 if(s.event){const choices={encounter:'display',identity_name:'claim',echo:'answer',revelation:'continue',assault:'stand',late_contact:'listen',late_demands:'consider'}; const id=choices[s.event.id]; if(!id)return {blocked:`Unreviewed story event ${s.event.id}`}; if(!attempt('choice',{id}))return {blocked:`Story choice failed ${s.event.id}`};}
 for(const [key,action] of [['lifeStory','life-story-choice'],['livingEarthStory','living-earth-story-choice'],['earthPressureStory','earth-pressure-story-choice']]) if(s[key]?.pending){const v=d.view()[key]?.pending;const choice=v?.choices?.find(c=>!c.disabledReason&&!c.reason&&!c.command)||v?.choices?.find(c=>!c.disabledReason&&!c.reason);if(!choice)return {blocked:`No available reviewed ${key} choice`};if(!attempt(action,{id:choice.id}))return {blocked:`Unable to resolve ${key}`};}
 const inheritedSafety=stabilizeDominionInheritedPort(d);if(inheritedSafety)return inheritedSafety;
 if(s.paused)attempt('pause');
 if(!d.microscopicOpening())return;
 mark('genuine microscopic emergence',{route:s.microbialOrigin.routeId});
 if(s.elapsed<(record.lastThink??-10)+10)return;record.lastThink=s.elapsed;
 const needsHandFeeding=s.projects.some(p=>p.kind==='sibling'&&p.target==='fuse')||s.sites.some(t=>t.owned&&(t.act||1)<5&&t.organs.feeder<2);if(needsHandFeeding&&s.speed!==1)attempt('speed',{value:1});else if(!needsHandFeeding&&s.elapsed>=5000&&s.speed===1)attempt('speed',{value:10});
   const coastPackets=s.hungerMarine.passages.filter(p=>p.targetId==='coast'&&p.startedAt>=(record.secondExpeditionAt||0));
   for(const p of coastPackets.filter(p=>p.status==='delivered'))attempt('life-hunger-marine-disembark',{id:p.id});
   if(!at('coast').owned&&coastPackets.filter(p=>p.status==='landed').length>=2&&!s.forces.operations.some(o=>o.actorId==='player'&&['moving','fighting','holding'].includes(o.status)))attempt('life-hunger-marine-assault',{id:coastPackets.find(p=>p.status==='landed').id});
   if(at('coast').owned){
    mark('Magallanes living occupation',{population:at('coast').population,industry:at('coast').industry,occupation:s.forces.occupations.find(o=>o.siteId==='coast')});
    for(const p of coastPackets.filter(p=>['delivered','landed'].includes(p.status)))attempt('life-hunger-marine-unload',{id:p.id});
    const coastReserve=record.coastBodyReady?1000:3000;if(at('coast').reserve!==coastReserve)attempt('reserve',{siteId:'coast',value:coastReserve});if(!at('coast').importPriority)attempt('supply',{siteId:'coast'});
    if(!record.secondExpeditionAt&&at('coast').organs.solar<1){
     if(!at('uplands').owned&&!pending('colonize','uplands'))attempt('colonize',{siteId:'uplands'});
     if(at('uplands').owned){if(at('uplands').reserve!==1000)attempt('reserve',{siteId:'uplands',value:1000});if(!at('uplands').importPriority)attempt('supply',{siteId:'uplands'});if(ensure('solar',1,'uplands'))for(const g of s.forces.groups.filter(g=>g.actorId==='player'&&g.formId==='colossus'&&g.location.kind==='site'&&g.location.siteId==='coast'&&!g.operationId).slice(1))attempt('group-move',{groupId:g.id,siteId:'uplands'});}
    }else if(at('coast').organs.solar>=2){for(const g of s.forces.groups.filter(g=>g.actorId==='player'&&g.formId==='colossus'&&g.location.kind==='site'&&g.location.siteId==='uplands'&&!g.operationId))attempt('group-move',{groupId:g.id,siteId:'coast'});}
    if(record.secondExpeditionAt)mark('second paid Magallanes occupation',{population:at('coast').population,occupation:s.forces.occupations.find(o=>o.siteId==='coast')});
    // Establish power before any added metabolism or administration at this larger receiving body.
    if(prepareDominionReceivingMetabolism(d,'coast')&&ensure('heart',1,'coast')&&ensure('conduit',4,'coast')&&ensure('reef',3,'coast')&&ensure('senses',1,'coast')&&ensure('cortex',2,'coast')&&ensure('bulwark',1,'coast')){mark('Magallanes sustained field body');record.coastBodyReady=true;}
    for(const g of s.forces.groups.filter(g=>g.actorId==='player'&&g.location.kind==='site'&&g.location.siteId==='coast'))if(g.biomass<60)attempt('group-supply',{groupId:g.id,amount:150});
   }

   if(record.coastBodyReady){
    if(!s.hungerSovereignty.tributes.coast)attempt('life-hunger-policy-quota',{siteId:'coast',amount:10});
    if(!record.coastIndependentCheck){record.coastIndependentCheck=true;attempt('dominion-terms',{siteId:'coast',terms:{service:'generous',extraction:15,autonomy:'independent'}});}
    let ready=ensure('nursery',1,'coast')&&ensure('conduit',6,'coast');
    for(const kind of ['osmotic-skin','swimming-nursery','surface-raft']){
     if(!ready)break;const structure=s.hungerMarine.structures.find(j=>j.siteId==='coast'&&j.kind===kind&&['building','active','suspended'].includes(j.status));
     if(!structure){const result=d.command('life-hunger-marine-build',{siteId:'coast',kind});if(!result.ok&&/room/.test(result.message))ensure('conduit',at('coast').organs.conduit+1,'coast');}if(structure?.status!=='active')ready=false;
    }
    const packets=s.hungerMarine.passages.filter(p=>p.targetId==='floodplain');
    const coastGarrison=dominionRegionalColossi(s,'coast'),landingGarrison=dominionRegionalColossi(s,'floodplain');
    if(ready){creature('colossus',coastGarrison+landingGarrison,'coast');const army=s.forces.groups.filter(g=>g.actorId==='player'&&g.formId==='colossus'&&g.location.kind==='site'&&g.location.siteId==='coast'&&!g.operationId&&!s.forces.reservations.some(r=>r.groupIds.includes(g.id))).sort((a,b)=>b.id.localeCompare(a.id,undefined,{numeric:true}));
     if(army.length>coastGarrison&&packets.length<landingGarrison&&(!packets.length||at('floodplain').owned&&at('floodplain').organs.solar>=1))attempt('life-hunger-marine-passage',{sourceId:'coast',targetId:'floodplain',groupId:army[0].id});
    }
    for(const p of packets.filter(p=>p.status==='delivered'))attempt('life-hunger-marine-disembark',{id:p.id});
    if(!at('floodplain').owned&&packets.some(p=>p.status==='landed')&&!s.forces.operations.some(o=>o.actorId==='player'&&['moving','fighting','holding'].includes(o.status)))attempt('life-hunger-marine-assault',{id:packets.find(p=>p.status==='landed').id});
    if(at('floodplain').owned){
     mark('South Holland living occupation',{population:at('floodplain').population,industry:at('floodplain').industry,occupation:s.forces.occupations.find(o=>o.siteId==='floodplain')});
     for(const p of packets.filter(p=>['delivered','landed'].includes(p.status)))attempt('life-hunger-marine-unload',{id:p.id});
     const reserve=record.deltaBodyReady?1000:3000;if(at('floodplain').reserve!==reserve)attempt('reserve',{siteId:'floodplain',value:reserve});if(!at('floodplain').importPriority)attempt('supply',{siteId:'floodplain'});
     if(prepareDominionReceivingMetabolism(d,'floodplain')&&ensure('heart',1,'floodplain')&&ensure('conduit',4,'floodplain')&&ensure('reef',2,'floodplain')&&ensure('senses',1,'floodplain')&&ensure('cortex',1,'floodplain'))record.deltaBodyReady=true;
     for(const g of s.forces.groups.filter(g=>g.actorId==='player'&&g.location.kind==='site'&&g.location.siteId==='floodplain'))if(g.biomass<60)attempt('group-supply',{groupId:g.id,amount:150});
     if(record.deltaBodyReady&&!s.hungerSovereignty.tributes.floodplain)attempt('life-hunger-policy-quota',{siteId:'floodplain',amount:10});
    }
   }

   if(s.stance!=='conceal'&&!s.stats.assaultsSurvived&&s.creatures.warden<3)attempt('stance',{id:'conceal'});
   if(s.elapsed>=(record.lastFeed??-30)+15){for(const t of s.sites.filter(t=>t.owned&&(t.act||1)<5&&t.organs.feeder<2))attempt('feed',{siteId:t.id});record.lastFeed=s.elapsed;}
   ensure('feeder',2);ensure('collector',3);ensure('senses');ensure('cortex',2);ensure('rooting');ensure('language');ensure('defense');ensure('sovereignty');ensure('nursery');creature('scout');ensure('shell',2);ensure('conduit');creature('warden',3);
   for(const id of (d.row.strategy==='conversion'&&s.campaign.path?['marsh','quarry','reservoir','ridge']:['marsh','quarry'])){if(!at(id).discovered)exploreToward(s,id,attempt);else if(!at(id).owned&&!pending('colonize',id))attempt('colonize',{siteId:id});}
   for(const id of (d.row.strategy==='conversion'&&s.campaign.path?['marsh','quarry','reservoir','ridge']:['marsh','quarry']))if(at(id).owned){const reserve=d.row.strategy==='conversion'&&id==='marsh'&&!at('coast').owned?40:200;if(at(id).reserve!==reserve)attempt('reserve',{siteId:id,value:reserve});if(!at(id).importPriority)attempt('supply',{siteId:id});ensure('collector',2,id);ensure('feeder',2,id);ensure('heart',1,id);ensure('shell',1,id);ensure('conduit',1,id);}
   if(!s.campaign.path){

    if(at('quarry').owned)positionGroup(s,'warden','quarry',attempt);
    if(s.creatures.warden>=3&&s.organs.shell>=2&&!s.actors.directorate.awareness)attempt('reveal');
    if(s.creatures.warden>=3&&s.organs.shell>=2&&s.stance!=='growth')attempt('stance',{id:'growth'});
    attempt('resolve',{id:'dominion'});
   }else{
    record.reachedRegional=true;mark('regional dominion',{path:s.campaign.path});
    const foundation=ensure('solar',2)&&ensure('reef',3)&&ensure('deepcortex',2);if(foundation){for(const id of ['continental','planetary_metabolism','worldmind','living_transit','heavy_frames','closed_ecologies','ark_design','void_adaptation','stellar_navigation'])if(!ensure(id))break;if(s.campaign.act>=4){ensure('extractor');ensure('heavy_frames');ensure('bulwark',1,'city');}}
    if(!at('city').discovered)exploreToward(s,'city',attempt);
    if(at('city').discovered&&!at('city').owned){
     if(at('city').ruined){mark('first city body lost',{population:at('city').population,incorporation:s.hungerIncorporation.batches});for(const g of s.forces.groups.filter(g=>g.actorId==='player'&&g.location.kind==='site'&&g.location.siteId==='city'&&!g.operationId))attempt('group-move',{groupId:g.id,siteId:'quarry'});}
     for(const g of s.forces.groups.filter(g=>g.actorId==='player'&&g.formId==='warden'&&g.location.kind==='site'&&g.location.siteId==='hollow'&&!g.operationId)){if(g.biomass<60)attempt('group-supply',{groupId:g.id,amount:100});attempt('group-move',{groupId:g.id,siteId:'quarry'});}
     const guards=s.forces.groups.filter(g=>g.actorId==='player'&&g.formId==='warden'&&g.location.kind==='site'&&g.location.siteId==='quarry'&&!g.operationId);
     for(const g of guards)if(g.biomass<60)attempt('group-supply',{groupId:g.id,amount:100});
     if(guards.length>=3&&!s.forces.operations.some(o=>o.actorId==='player'&&['moving','fighting','holding'].includes(o.status)))attempt('operation',{kind:'secure',sourceId:'quarry',siteId:'city',groupIds:guards.map(g=>g.id),support:180,withdrawAt:.3});
    }
    if(at('city').owned){
     if(at('city').organs.solar<1){const guards=s.forces.groups.filter(g=>g.actorId==='player'&&g.formId==='warden'&&g.location.kind==='site'&&g.location.siteId==='city'&&!g.operationId);for(const g of guards.slice(at('city').organs.collector>=1?1:0))attempt('group-move',{groupId:g.id,siteId:'quarry'});}
     mark('first living occupied subjects',{siteId:'city',population:at('city').population,occupation:s.forces.occupations.find(o=>o.siteId==='city')});
     const cityReserve=at('city').organs.collector>=4&&at('city').organs.heart&&at('city').organs.senses&&at('city').organs.cortex?(record.quotaObserved?1000:200):500;if(at('city').reserve!==cityReserve)attempt('reserve',{siteId:'city',value:cityReserve});if(!at('city').importPriority)attempt('supply',{siteId:'city'});
     if(at('city').organs.solar>=1)for(const g of s.forces.groups.filter(g=>g.actorId==='player'&&g.formId==='warden'&&g.location.kind==='site'&&g.location.siteId==='quarry'&&!g.operationId))attempt('group-move',{groupId:g.id,siteId:'city'});
     if(s.discoveries.includes('radiant_lattices')&&at('city').organs.solar<1){if(at('city').organs.collector<2)ensure('collector',2,'city');else if(at('city').organs.feeder<2)ensure('feeder',2,'city');else ensure('solar',1,'city');}else {ensure('senses',1,'city');ensure('collector',4,'city');ensure('feeder',2,'city');ensure('heart',1,'city');ensure('conduit',2,'city');ensure('cortex',1,'city');}
     for(const g of s.forces.groups.filter(g=>g.actorId==='player'&&g.location.kind==='site'&&g.location.siteId==='city'))if(g.biomass<60)attempt('group-supply',{groupId:g.id,amount:120});
     if(at('city').organs.collector>=1&&!s.hungerSovereignty.pending){if(s.hungerSovereignty.government!=='dominion')attempt('life-hunger-policy-government',{id:'dominion',sourceId:'hollow'});else if(s.hungerSovereignty.strategy!==d.row.strategy)attempt('life-hunger-policy-strategy',{id:d.row.strategy,sourceId:'hollow'});}
     if(s.hungerSovereignty.government==='dominion'&&(!s.hungerSovereignty.tributes.city||s.hungerSovereignty.tributes.city.occupationAt!==s.forces.occupations.find(o=>o.siteId==='city')?.establishedAt)&&at('city').biomass>=110){attempt('reserve',{siteId:'city',value:40});attempt('life-hunger-policy-quota',{siteId:'city',amount:10});}

     if(record.quotaObserved){
      let ready=ensure('solar',2,'city')&&ensure('nursery',1,'city')&&ensure('conduit',4,'city');
      for(const kind of ['osmotic-skin','swimming-nursery','surface-raft']){
       if(!ready)break;const structure=s.hungerMarine.structures.find(j=>j.siteId==='city'&&j.kind===kind&&['building','active','suspended'].includes(j.status));
       if(!structure){const result=d.command('life-hunger-marine-build',{siteId:'city',kind});if(!result.ok&&/room/.test(result.message))ensure('conduit',at('city').organs.conduit+1,'city');}if(structure?.status!=='active')ready=false;
      }
      if(ready){creature('colossus',6,'city');const army=s.forces.groups.filter(g=>g.actorId==='player'&&g.formId==='colossus'&&g.location.kind==='site'&&g.location.siteId==='city'&&!g.operationId&&!s.forces.reservations.some(r=>r.groupIds.includes(g.id)));
       for(const g of army)if(g.biomass<60)attempt('group-supply',{groupId:g.id,amount:100});
       if(army.length>=1&&coastPackets.length<6&&(coastPackets.length<2||at('coast').owned&&at('coast').organs.solar>=1))attempt('life-hunger-marine-passage',{sourceId:'city',targetId:'coast',groupId:army[0].id});
      }
     }
     if(s.hungerSovereignty.tributes.city?.cycles>=1){mark('first actual subject quota cycle',{quota:s.hungerSovereignty.tributes.city});record.quotaObserved=true;}
    }
   }
   
 if(s.hungerSovereignty.strategy===d.row.strategy&&s.hungerSovereignty.government==='dominion'&&at('city').owned){
  const stance=d.row.stances.find(choice=>!d.record.evidence.stances.some(e=>e.choice===choice&&e.observedSeconds>=20))||d.row.stances[0];
  if(stance&&s.hungerSovereignty.pairing?.choice!==stance&&at('city').biomass>=105){attempt('reserve',{siteId:'city',value:40});attempt('life-hunger-policy-pairing',{siteId:'city',choice:stance});}
  const journey=s.hungerPaths.journeys.find(j=>j.pairId===d.row.id);
  if(!journey)attempt('life-path-open',{pairId:d.row.id,siteId:'city'});
  else if(!journey.receipt){if(at('city').biomass>=110)attempt('reserve',{siteId:'city',value:40});attempt('life-path-choose',{id:journey.id,choice:d.row.journeyChoice,maxCost:1000,...(d.row.journeyChoice==='forced'?{confirm:true,count:1,maxCost:100}:{})});}
  if(journey?.fulfilledAt!==null&&journey?.receipt)mark('earned assigned journey',{journey});
 }
 if(s.elapsed>=(record.lastObservation??0)+30&&s.forces.occupations.length){record.lastObservation=s.elapsed;const v=d.view();if(v.dominion.qualification.qualified){mark('three productive supplied occupations',{qualification:v.dominion.qualification});record.threeOccupied=true;}}
 for(const siteId of ['city','coast','floodplain']){const q=s.hungerSovereignty.tributes[siteId],journey=s.hungerPaths.journeys.find(j=>j.pairId===d.row.id);if(q?.cycles>=1&&!q.pending&&q.amount>8&&(d.row.strategy!=='parasitism'||journey?.fulfilledAt!=null)&&at(siteId).biomass>=110){attempt('reserve',{siteId,value:40});attempt('life-hunger-policy-quota',{siteId,amount:8});}}
 if(record.deltaBodyReady){const corridor=advanceDominionSiblingCorridor(d);if(corridor)return corridor;}
 if(at('orbital').owned&&s.campaign.act>=4){const result=advanceDominionEnding(d);record.endingBlocker=result?.blocked?result:null;}
 // Native connected occupation qualification, not optional political projects, gates Join.

}
export default advanceFreshPath;
