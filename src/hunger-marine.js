import { CREATURES } from './content.js';
import { LATE_CREATURES } from './late-content.js';
import { distributedBodyOperatingCount } from './distributed-body.js';
import { EARTH_SITES, earthRoute } from './earth-setting.js';
import { daughterAt, territorialAccess } from './governance.js';
import { civicPowersProvisionalAccess } from './civic-powers-access.js';
import { groupModifiers } from './adaptations.js';
import { hungerBiosphereEvidence } from './hunger-biosphere.js';
import { HUNGER_MARINE_ANATOMY as ANATOMY, HUNGER_MARINE_HABITATS as HABITATS, HUNGER_MARINE_LIMITS as LIMITS } from './hunger-marine-content.js';

const EPS=1e-7, at=(s,id)=>s.sites?.find(t=>t.id===(typeof id==='string'?id:id?.id));
const structure=id=>ANATOMY.find(d=>d.id===id), local=(g,id)=>g?.location?.kind==='site'&&g.location.siteId===id;
const sum=xs=>xs.reduce((n,x)=>n+x,0), clamp=n=>Math.max(0,Math.min(1,n));
const bad=message=>({ok:false,message}), good=(message='')=>({ok:true,message});
const ongoing=j=>['preparing','travelling','delivered','landed'].includes(j.status);
const anatomyLive=j=>['building','active','suspended'].includes(j.status);
const rows=s=>s.hungerMarine?.structures||[], voyages=s=>s.hungerMarine?.passages||[];
const group=(s,id)=>s.forces?.groups?.find(g=>g.id===id);
const commanded=(s,t)=>!!t?.owned&&!t.ruined&&t.health>0&&!daughterAt(s,t)&&t.owner!=='sibling';
const embodied=(s,t)=>!!(t&&!t.ruined&&t.health>0&&(t.owned||t.owner==='sibling'&&s.sibling?.holdings.includes(t.id)));
const maintained=(s,id,kind)=>rows(s).some(j=>j.siteId===id&&j.kind===kind&&j.status==='active'&&embodied(s,at(s,id))&&distributedBodyOperatingCount(s,id,'senses')>0&&(at(s,id).owner||null)===j.ownerAtStart);
function rights(s,t,api={}) {
  if(!commanded(s,t)||!t.discovered)return 'Keep a surviving local body under your command.';
  if(t.owner&&t.administration!=='rule'&&!territorialAccess(s,t))return 'Restore the local government’s actual access agreement.';
  return api.authorityReason?.(s,t)||'';
}
function arrivalRights(s,t) {
  if(!t||daughterAt(s,t)||t.owner==='sibling')return 'The receiving place belongs to another mind.';
  if(t.owner&&!(t.owned&&t.administration==='rule'&&s.forces?.occupations?.some(o=>o.siteId===t.id&&o.actorId==='player'))&&!territorialAccess(s,t)&&!civicPowersProvisionalAccess(s,t.owner,t.id,'service-foothold'))return 'Negotiate actual receiving access or win an ordinary supplied occupation before founding here.';
  return '';
}
export const createHungerMarine=(s={})=>({version:1,serial:0,lastTickAt:s.elapsed||0,structures:[],passages:[]});
export function hungerMarineHabitat(site){const id=typeof site==='string'?site:site?.id;return HABITATS.find(h=>h.sites.includes(id))||null;}
export function hungerMarineAccess(s,site) {
  const t=at(s,site),id=t?.id,coastal=maintained(s,id,'osmotic-skin'),nursery=coastal&&maintained(s,id,'swimming-nursery');
  const surface=nursery&&maintained(s,id,'surface-raft'),deep=surface&&maintained(s,id,'abyss-mantle');
  return {coastal,surface,deep,passage:nursery,capacity:surface?1200:nursery?260:0,kind:surface?'surface-raft':nursery?'swimming-nursery':coastal?'osmotic-skin':null,reason:nursery?'':'Grow and maintain real osmotic shore tissue and a swimming nursery here.'};
}
export function hungerMarineEffects(s,site){
  const h=hungerMarineHabitat(site),a=hungerMarineAccess(s,site);if(!h)return{gatherMultiplier:1,regenMultiplier:1,solarMultiplier:1};
  const enabled=h.id==='deep'?a.deep:h.id==='surface'?a.surface:a.coastal;
  return{gatherMultiplier:enabled?h.gatherMultiplier:h.id==='deep'?0:1,regenMultiplier:h.regenMultiplier,solarMultiplier:h.sunlight?1:0};
}
export function marineRequiresPassage(source,target){return earthRoute(source,target).kind==='long-distance';}
export function marinePassageReason(s,source,target,kind='move'){
  if(!marineRequiresPassage(source,target))return '';
  return kind==='explore'?'Send an actual scout on a funded marine passage. A distant map link is not an exploration route.':'Transport these actual bodies and supplies in a funded marine passage; an atlas link cannot carry them across an ocean.';
}
export function marineRouteEffects(s,source,target){
  const base=earthRoute(source,target,s),a=at(s,source),b=at(s,target);if(base.kind!=='long-distance')return{...base,blocked:false,reason:''};
  const receipt=voyages(s).some(j=>['delivered','landed','used','unloaded','assault'].includes(j.status)&&((j.sourceId===a?.id&&j.targetId===b?.id)||(j.targetId===a?.id&&j.sourceId===b?.id)));
  const supported=receipt&&commanded(s,a)&&commanded(s,b)&&(hungerMarineAccess(s,a).passage||hungerMarineAccess(s,b).passage);
  return{...base,blocked:!supported,capacityFactor:supported?base.capacityFactor:0,reason:supported?'':'This ocean corridor needs a delivered real passage, two surviving roots and maintained marine transport.'};
}
function physicalStructure(s,j){const t=at(s,j.siteId);return !embodied(s,t)||(t.owner||null)!==j.ownerAtStart;}
export function hungerMarineWork(s){return[...rows(s).filter(j=>j.status==='building'&&j.ownerAtStart!=='sibling'),...voyages(s).filter(j=>j.status==='preparing')];}
export function hungerMarineWorkReason(s,j,api={}){
  if(j.kind!=='passage')return physicalStructure(s,j)?'The original supporting body has been lost.':rights(s,at(s,j.siteId),api)||(!distributedBodyOperatingCount(s,j.siteId,'senses')?'Grow or wake local listening tissue to coordinate this anatomy.':'');
  const t=at(s,j.sourceId),g=group(s,j.groupId);
  if(rights(s,t,api))return rights(s,t,api);
  if((t.owner||null)!==j.ownerAtStart)return 'The launch body’s original territorial authority has changed.';
  if(!hungerMarineAccess(s,t).passage)return 'Restore the actual maintained swimming nursery or raft before departure.';
  if(!local(g,t.id)||g.actorId!=='player'||g.readiness<.35)return 'The reserved group is not ready at the launch site.';
  return '';
}
export const hungerMarineBiomassDemand=(s,t)=>rows(s).filter(j=>j.siteId===(t.id||t)&&['active','suspended'].includes(j.status)&&!physicalStructure(s,j)).reduce((n,j)=>n+structure(j.kind).upkeep,0);
export const hungerMarineServiceDemand=(s,t)=>rows(s).filter(j=>j.siteId===(t.id||t)&&['active','suspended'].includes(j.status)&&!physicalStructure(s,j)).reduce((n,j)=>n+structure(j.kind).service,0);
export const hungerMarineSpaceReserved=(s,t)=>rows(s).filter(j=>j.siteId===(t.id||t)&&anatomyLive(j)).reduce((n,j)=>n+structure(j.kind).space,0);
export function hungerMarineHeldMaterial(s){return voyages(s).filter(ongoing).reduce((n,j)=>n+j.cargo+j.fuelRemaining+j.provision,0);}
function buildReason(s,t,d,api){
  if(!d)return 'Choose authored marine anatomy.';if((s.campaign?.act||1)<2)return 'Establish a second root before growing marine transport.';
  if(!EARTH_SITES[t?.id])return 'This marine anatomy belongs on Earth.';
  const why=rights(s,t,api);if(why)return why;
  if(rows(s).length>=LIMITS.structures)return 'The marine anatomy record is full.';
  if(rows(s).some(j=>j.siteId===t.id&&j.kind===d.id&&anatomyLive(j)))return 'This anatomy is already present or growing here.';
  if(d.requires&&!maintained(s,t.id,d.requires))return `Maintain ${structure(d.requires).name.toLowerCase()} here first.`;
  if(!distributedBodyOperatingCount(s,t,'senses'))return 'Grow actual local listening tissue to coordinate this anatomy.';
  if(t.biomass+EPS<d.cost)return `Keep ${d.cost} biomass in this actual local reserve.`;
  if(!api.frontierSpaceReason)return 'The shared anatomy space planner is unavailable.';
  return api.frontierSpaceReason(s,t,d.space)||'';
}
export function marinePassageQuote(s,source,target,groupId){
  const from=at(s,source),to=at(s,target),g=group(s,groupId);if(!from||!to||!g)return null;
  const route=earthRoute(from,to,s),duration=Math.max(90,Math.ceil(90*route.durationFactor)),provision=Math.ceil(.04*g.capital.length*groupModifiers(g).field*duration+8);
  const fuel=LIMITS.transportBase+LIMITS.transportPerFactor*route.durationFactor;
  return {duration,prepareDuration:LIMITS.prepareDuration,fuel,provision,cargo:LIMITS.foundingCargo,cost:fuel+provision+LIMITS.foundingCargo,load:sum(g.capital)+g.biomass+fuel+provision+LIMITS.foundingCargo,distanceKm:route.distanceKm};
}
function passageReason(s,source,target,groupId,api){
  const a=at(s,source),b=at(s,target),g=group(s,groupId),why=rights(s,a,api);if(why)return why;
  if(!b||!EARTH_SITES[b.id]||!a.neighbors?.includes(b.id)||a.id===b.id)return 'Choose an actual neighboring Earth corridor.';
  if((b.act||1)>(s.campaign?.act||1))return `Reach Act ${b.act} before undertaking that crossing.`;
  if(!marineRequiresPassage(a,b))return 'This nearby land corridor uses ordinary physical group movement.';
  if(!b.discovered&&g?.formId!=='scout')return 'An unknown shore must first be reached by an actual scout.';
  if(!g||g.actorId!=='player'||!local(g,a.id)||g.readiness<.35)return 'Choose a ready actual group at this launch site.';
  if(b.owner==='sibling'||daughterAt(s,b))return 'Another mind controls that shore; a transport cannot appropriate its authority.';
  const access=hungerMarineAccess(s,a);if(!access.passage)return access.reason;
  if(hungerMarineHabitat(b)?.id==='deep'&&!access.deep)return 'Grow a maintained pressure mantle before sending living tissue into the lightless deep.';
  if(voyages(s).length>=LIMITS.passages)return 'The bounded passage journal is full.';
  const q=marinePassageQuote(s,a,b,groupId);if(q.load>access.capacity+EPS)return `This load weighs ${q.load.toFixed(1)} biomass; the maintained transport carries ${access.capacity}. Grow a surface raft or send a smaller group.`;
  if(a.biomass+EPS<q.cost)return `Reserve ${q.cost} local biomass for transport, passage supply and 110 founding cargo.`;
  if(!api.forceReservationReason||!api.reserveForceGroups)return 'The shared physical force reservation system is unavailable.';
  return api.forceReservationReason(s,{kind:'marine-passage',jobId:`hunger-marine-${(s.hungerMarine?.serial||0)+1}`,siteId:b.id,sourceId:a.id,groupIds:[g.id]})||'';
}
export function marineColonizationDelivery(s,target){
  const t=at(s,target);return voyages(s).find(j=>['delivered','landed'].includes(j.status)&&j.targetId===t?.id&&j.cargo===LIMITS.foundingCargo&&local(group(s,j.groupId),t.id)&&group(s,j.groupId).actorId==='player'&&(j.status==='landed'?!group(s,j.groupId).operationId&&!(s.projects||[]).some(p=>p.groupId===j.groupId)&&!(s.forces?.reservations||[]).some(r=>r.groupIds.includes(j.groupId)):(s.forces?.reservations||[]).some(r=>r.id===j.reservationId&&r.kind==='marine-passage'&&r.jobId===j.id&&r.groupIds.length===1&&r.groupIds[0]===j.groupId)))||null;
}
export function marineColonizationReason(s,target){const t=at(s,target),j=marineColonizationDelivery(s,t);return !j?'Deliver an actual group and 110 founding biomass to this shore first.':arrivalRights(s,t);}
export function marineConsumeFoundingCargo(s,target,api={}){
  const why=marineColonizationReason(s,target);if(why)return bad(why);const j=marineColonizationDelivery(s,target);
  if(!api.releaseForceGroups)return bad('The shared force reservation system is unavailable.');
  if(j.status==='delivered'){const released=api.releaseForceGroups(s,j.reservationId);if(!released.ok)return released;}
  j.cargo=0;j.status='used';j.endedAt=s.elapsed;j.reason='Founding cargo became a paid local root and reserve.';s.stats.spent+=LIMITS.foundingCapital;
  return{ok:true,capital:LIMITS.foundingCapital,reserve:LIMITS.foundingReserve,passageId:j.id};
}
export function hungerMarineAction(s,action,p={},api={}){
  if(!action.startsWith('life-hunger-marine-'))return null;
  if(!s.hungerMarine)return bad('The marine record is unavailable.');
  if(s.ending||s.event||s.lifeStory?.pending)return bad('Resolve the current moment before committing marine work.');
  const m=s.hungerMarine;
  if(action==='life-hunger-marine-build'){
    const t=at(s,p.siteId||s.selectedSite),d=structure(p.kind),why=buildReason(s,t,d,api);if(why)return bad(why);
    t.biomass-=d.cost;s.stats.spent+=d.cost;m.structures.push({id:`hunger-marine-${++m.serial}`,kind:d.id,siteId:t.id,ownerAtStart:t.owner||null,status:'building',cost:d.cost,duration:d.duration,energy:d.energy,attention:d.attention,progress:0,startedAt:s.elapsed,completedAt:null,endedAt:null,paidUpkeep:0,serviceSeconds:0,refund:0,reason:''});return good('Marine anatomy is growing from the paid local reserve.');
  }
  if(action==='life-hunger-marine-passage'){
    const source=at(s,p.sourceId||s.selectedSite),target=at(s,p.targetId),why=passageReason(s,source,target,p.groupId,api);if(why)return bad(why);
    const q=marinePassageQuote(s,source,target,p.groupId),id=`hunger-marine-${m.serial+1}`;
    const held=api.reserveForceGroups(s,{kind:'marine-passage',jobId:id,siteId:target.id,sourceId:source.id,groupIds:[p.groupId]});if(!held.ok)return held;
    m.serial++;source.biomass-=q.cost;
    m.passages.push({id,kind:'passage',siteId:source.id,sourceId:source.id,targetId:target.id,groupId:p.groupId,reservationId:held.reservationId,operationId:null,ownerAtStart:source.owner||null,status:'preparing',cost:q.cost,duration:q.prepareDuration,travelDuration:q.duration,energy:2,attention:1,progress:0,startedAt:s.elapsed,departedAt:null,deliveredAt:null,endedAt:null,initialCapital:sum(group(s,p.groupId).capital),initialBodies:group(s,p.groupId).capital.length,fieldMultiplier:groupModifiers(group(s,p.groupId)).field,initialCargo:q.cargo,cargo:q.cargo,initialFuel:q.fuel,fuelRemaining:q.fuel,initialProvision:q.provision,provision:q.provision,refund:0,lost:0,reason:''});
    api.note?.(s,`${source.name}: an actual group and ${q.cargo} founding biomass are reserved for the ${q.distanceKm} km passage to ${target.discovered?target.name:'an unsurveyed distant shore'}. This does not grant authority at the destination.`,'story');return good('The paid passage is preparing its actual body and cargo.');
  }
  if(['life-hunger-marine-harvest','life-hunger-marine-convert'].includes(action)){
    const t=at(s,p.siteId||s.selectedSite),h=hungerMarineHabitat(t),a=hungerMarineAccess(s,t);
    if(!h||!(h.id==='deep'?a.deep:h.id==='surface'?a.surface:a.coastal))return bad('Maintain the actual marine anatomy needed for this habitat first.');
    if(!api.command)return bad('The shared finite feeding system is unavailable.');
    return api.command(s,action==='life-hunger-marine-harvest'?'life-hunger-swarm-harvest':'life-hunger-swarm-convert',{siteId:t.id});
  }
  if(action==='life-hunger-marine-retire'){
    const j=rows(s).find(j=>j.id===p.id);if(!j||!anatomyLive(j))return bad('Choose surviving marine anatomy.');
    const t=at(s,j.siteId),why=rights(s,t,api);if(why)return bad(why);
    if(voyages(s).some(v=>ongoing(v)&&v.sourceId===j.siteId))return bad('Complete or unload this body’s committed passages before retiring its transport anatomy.');
    j.refund=j.status==='building'?j.cost*(1-j.progress/j.duration):0;t.biomass+=j.refund;s.stats.recovered+=j.refund;s.stats.lost+=j.cost-j.refund;j.status='retired';j.endedAt=s.elapsed;return good();
  }
  if(action==='life-hunger-marine-assault'){
    const q=hungerMarineLandingQuote(s,p,api);if(!q.ok)return bad(q.reason);
    if(!api.command)return bad('The ordinary combat command system is unavailable.');
    return api.command(s,'operation',q.options);
  }
  const j=voyages(s).find(j=>j.id===p.id);if(!j||!ongoing(j))return bad('Choose an active physical passage.');
  if(action==='life-hunger-marine-cancel'){
    if(j.status!=='preparing')return bad('The actual cargo has departed. It must arrive before it can be unloaded; it cannot be refunded across the sea.');
    const t=at(s,j.sourceId);if(rights(s,t,api))return bad(rights(s,t,api));
    j.refund=j.cargo+j.fuelRemaining+j.provision;t.biomass+=j.refund;j.cargo=j.fuelRemaining=j.provision=0;s.stats.recovered+=j.refund;j.status='cancelled';j.endedAt=s.elapsed;api.releaseForceGroups?.(s,j.reservationId);return good();
  }
  if(action==='life-hunger-marine-disembark'){
    if(j.status!=='delivered'||!local(group(s,j.groupId),j.targetId))return bad('The actual group must arrive before disembarking.');
    const result=api.releaseForceGroups?.(s,j.reservationId);if(!result?.ok)return result||bad('The shared force reservation system is unavailable.');
    j.status='landed';return good('The arrived group can now undertake ordinary local diplomacy. Its founding cargo stays at this shore.');
  }
  if(action==='life-hunger-marine-unload'){
    const t=at(s,j.targetId);if(!['delivered','landed'].includes(j.status)||!local(group(s,j.groupId),t?.id))return bad('Wait for the actual group and cargo to arrive.');
    if(!commanded(s,t)||rights(s,t,api))return bad('Found a lawful local root before unloading cargo into its reserve.');
    t.biomass+=j.cargo;j.cargo=0;j.status='unloaded';j.endedAt=s.elapsed;api.releaseForceGroups?.(s,j.reservationId);return good('The existing cargo moves into this local reserve; no new matter was created.');
  }
  return bad('Choose an available marine instruction.');
}
export function hungerMarineTick(s,f={},dt,api={}){
  const m=s.hungerMarine;if(!m||s.ending||!(dt>0))return;dt=Math.min(dt,Math.max(0,s.elapsed-m.lastTickAt));if(!dt)return;m.lastTickAt=s.elapsed;
  const paid=new Map(s.sites.map(t=>[t.id,(f.siteRates?.[t.id]?.hungerMarineUpkeep||0)*dt]));
  for(const j of rows(s).filter(anatomyLive)){
    if(j.ownerAtStart==='sibling')continue;
    const d=structure(j.kind);if(physicalStructure(s,j)){j.status='lost';j.endedAt=s.elapsed;s.stats.lost+=j.cost;continue;}
    const why=rights(s,at(s,j.siteId),api)||(!distributedBodyOperatingCount(s,j.siteId,'senses')?'Grow or wake local listening tissue to coordinate this anatomy.':'');
    if(j.status==='building'){
      const r=f.hungerMarineRates?.[j.id]||f.hungerRates?.[j.id];j.reason=why||r?.reason||'';
      if(!why&&r)j.progress=Math.min(j.duration,j.progress+dt*clamp(r.rate||0));
      if(j.progress>=j.duration){j.status='suspended';j.completedAt=s.elapsed;j.reason='Awaiting funded upkeep and service power.';}continue;
    }
    const funding=Math.min(paid.get(j.siteId)||0,d.upkeep*dt);paid.set(j.siteId,(paid.get(j.siteId)||0)-funding);j.paidUpkeep+=funding;
    const r=f.siteRates?.[j.siteId],dependency=d.requires&&!maintained(s,j.siteId,d.requires);
    j.reason=why||(dependency?'Restore the required supporting marine anatomy.':funding+EPS<d.upkeep*dt?'Restore local biomass for marine upkeep.':(r?.service||0)<.999||(r?.maintenanceFactor||0)<.999?'Restore local service power and body maintenance.':'');
    j.status=j.reason?'suspended':'active';if(!j.reason)j.serviceSeconds+=dt;
  }
  for(const j of voyages(s).filter(ongoing)){
    const g=group(s,j.groupId),r=s.forces?.reservations?.find(r=>r.id===j.reservationId);
    if(!g||g.actorId!=='player'||j.status!=='landed'&&!r){j.lost=j.cargo+j.fuelRemaining+j.provision;s.stats.lost+=j.lost;j.cargo=j.fuelRemaining=j.provision=0;j.status='lost';j.endedAt=s.elapsed;api.releaseForceGroups?.(s,j.reservationId);continue;}
    if(j.status==='preparing'){
      const why=hungerMarineWorkReason(s,j,api),rate=f.hungerMarineRates?.[j.id]||f.hungerRates?.[j.id];j.reason=why||rate?.reason||'';
      if(why||!rate)continue;j.progress=Math.min(j.duration,j.progress+dt*clamp(rate.rate||0));
      if(j.progress>=j.duration){
        g.biomass+=j.provision;j.provision=0;s.stats.spent+=j.fuelRemaining;j.fuelRemaining=0;
        g.location={kind:'travel',from:j.sourceId,to:j.targetId,progress:0,duration:j.travelDuration};j.status='travelling';j.departedAt=s.elapsed;j.reason='';
      }
    }else if(j.status==='travelling'&&local(g,j.targetId)){
      const t=at(s,j.targetId);t.discovered=true;j.status='delivered';j.deliveredAt=s.elapsed;j.reason=arrivalRights(s,t);
      api.note?.(s,`${t.name}: the reserved group and ${j.cargo} founding biomass have physically arrived. ${j.reason||'A paid local root can now be grown; arrival itself grants no land.'}`,'story');
    }else if(['delivered','landed'].includes(j.status))j.reason=arrivalRights(s,at(s,j.targetId));
  }
}
/** Autonomous anatomy uses the same finite rows, prices, durations and service load. */
export const siblingMarineNeedsAdaptation = (s,t) => hungerMarineHabitat(t)?.id==='deep'&&!hungerMarineAccess(s,t).deep;
export const siblingMarineWork = (s,t) => rows(s).find(j=>j.siteId===t.id&&j.ownerAtStart==='sibling'&&j.status==='building');
export function siblingMarinePlan(s,t,api={}) {
  const h=hungerMarineHabitat(t);if(!h||h.id==='shallow'||hungerMarineEffects(s,t).gatherMultiplier>0&&h.id==='deep')return false;
  if(!embodied(s,t)||t.owner!=='sibling'||s.sibling.project||siblingMarineWork(s,t)||rows(s).length>=LIMITS.structures)return false;
  const required=ANATOMY.slice(0,ANATOMY.findIndex(d=>d.id===h.required)+1);
  const d=required.find(d=>!rows(s).some(j=>j.siteId===t.id&&j.kind===d.id&&anatomyLive(j)));
  if(!d||d.requires&&!maintained(s,t.id,d.requires)||!distributedBodyOperatingCount(s,t,'senses')||t.biomass<d.cost)return false;
  if(!api.frontierSpaceReason||api.frontierSpaceReason(s,t,d.space))return false;
  t.biomass-=d.cost;s.sibling.spent+=d.cost;
  s.hungerMarine.structures.push({id:`hunger-marine-${++s.hungerMarine.serial}`,kind:d.id,siteId:t.id,ownerAtStart:'sibling',status:'building',cost:d.cost,duration:d.duration,energy:d.energy,attention:d.attention,progress:0,startedAt:s.elapsed,completedAt:null,endedAt:null,paidUpkeep:0,serviceSeconds:0,refund:0,reason:''});
  api.note?.(s,`${s.sibling.name} commits ${d.cost} local biomass to ${d.name} at ${t.name}. It must finish and pay upkeep before enabling feeding.`,'story');return true;
}
export function siblingMarineTick(s,t,dt,rates) {
  for(const j of rows(s).filter(j=>j.siteId===t.id&&j.ownerAtStart==='sibling'&&anatomyLive(j))){
    const d=structure(j.kind);if(physicalStructure(s,j)){j.status='lost';j.endedAt=s.elapsed;s.sibling.lost+=j.cost;continue;}
    const sensory=distributedBodyOperatingCount(s,t,'senses')>0,dependency=!d.requires||maintained(s,t.id,d.requires);
    if(j.status==='building'){
      if(sensory&&dependency)j.progress=Math.min(j.duration,s.elapsed-j.startedAt,j.progress+dt*rates.projectFactor);
      if(j.progress>=j.duration){j.status='suspended';j.completedAt=s.elapsed;}continue;
    }
    const paid=Math.min(t.biomass,d.upkeep*dt);t.biomass-=paid;s.sibling.spent+=paid;j.paidUpkeep+=paid;
    j.reason=!sensory?'Restore listening tissue.':!dependency?'Restore supporting marine anatomy.':paid+EPS<d.upkeep*dt?'Restore local biomass for upkeep.':rates.serviceFactor<.999||rates.maintenanceFactor<.999?'Restore actual service power.':'';
    j.status=j.reason?'suspended':'active';if(!j.reason)j.serviceSeconds+=dt;
  }
}
export function siblingMarineLose(s,siteId){for(const j of rows(s).filter(j=>j.ownerAtStart==='sibling'&&j.siteId===siteId&&anatomyLive(j))){j.status='lost';j.endedAt=s.elapsed;s.sibling.lost+=j.cost;}}
export function siblingMarineFuse(s,siteIds){let capital=0;for(const j of rows(s).filter(j=>j.ownerAtStart==='sibling'&&siteIds.includes(j.siteId)&&anatomyLive(j))){j.ownerAtStart=null;capital+=j.cost;}return capital;}

export function hungerMarineHistory(s){return voyages(s).filter(j=>j.deliveredAt!==null||['lost','cancelled'].includes(j.status)).map(j=>`${at(s,j.sourceId)?.name} → ${at(s,j.targetId)?.name}: ${j.status}; ${j.initialCargo} biomass physically committed as founding cargo${j.lost?`, ${j.lost} lost`:''}.`);}
const marineCombatStrength=g=>g?Math.max(0,([...CREATURES,...LATE_CREATURES].find(d=>d.id===g.formId)?.defense||0)*(g.capital?.length||0)*(g.readiness||0)*groupModifiers(g).strength):0;
export function hungerMarineView(s,api={}){
  const t=at(s,s.selectedSite),h=hungerMarineHabitat(t),a=hungerMarineAccess(s,t),groups=(s.forces?.groups||[]).filter(g=>g.actorId==='player'&&local(g,t?.id));
  return{visible:(s.campaign?.act||1)>=2,siteId:t?.id,siteName:t?.name,access:a,habitat:h?{...h,stock:t.feedstock,regen:t.regen,ecology:hungerBiosphereEvidence(s,t.id),effects:hungerMarineEffects(s,t)}:null,
    offers:ANATOMY.map(d=>({...d,siteId:t?.id,disabledReason:buildReason(s,t,d,api)})),structures:rows(s).map(j=>({...j,name:structure(j.kind).name,siteName:at(s,j.siteId)?.name})),
    landingOffers:[...new Set(voyages(s).filter(j=>['delivered','landed'].includes(j.status)).map(j=>j.targetId))].flatMap(targetId=>{
      const packets=voyages(s).filter(j=>j.targetId===targetId&&['delivered','landed'].includes(j.status)&&marineCombatStrength(group(s,j.groupId))>0&&!marineLandingReason(s,hungerMarineLandingQuote(s,{id:j.id},api).options)).slice(0,18);
      if(packets.length<2)return [];
      const passageIds=packets.map(j=>j.id),q=hungerMarineLandingQuote(s,{id:passageIds[0],passageIds},api);
      return [{id:passageIds[0],passageIds,targetId,targetName:at(s,targetId)?.name,groups:packets.map(j=>({id:j.groupId,formId:group(s,j.groupId).formId})),cargo:q.options.support,preview:q.preview,disabledReason:q.reason}];
    }),
    passages:voyages(s).map(j=>{const q=['delivered','landed'].includes(j.status)?hungerMarineLandingQuote(s,{id:j.id},api):null;return {...j,assaultReason:q?q.reason:'Wait for the actual landing.',assaultPreview:q?.preview||null,sourceName:at(s,j.sourceId)?.name,targetName:at(s,j.targetId)?.discovered?at(s,j.targetId).name:'Unsurveyed distant shore',travelProgress:group(s,j.groupId)?.location?.kind==='travel'?group(s,j.groupId).location.progress:j.deliveredAt!==null?j.travelDuration:0};}),
    destinations:(t?.neighbors||[]).map(id=>at(s,id)).filter(x=>x&&EARTH_SITES[x.id]&&(x.act||1)<=(s.campaign?.act||1)&&marineRequiresPassage(t,x)).map(target=>({id:target.id,name:target.discovered?target.name:'Unsurveyed distant shore',options:groups.map(g=>({groupId:g.id,formId:g.formId,sourceId:t.id,targetId:target.id,quote:marinePassageQuote(s,t,target,g.id),disabledReason:passageReason(s,t,target,g.id,api)}))}))};
}
export function restoreHungerMarine(raw,s,legacy=false){
  if(raw?.passages?.some(j=>j.operationId===undefined)){raw=structuredClone(raw);for(const j of raw.passages)if(j.operationId===undefined)j.operationId=null;}
  if(legacy)return createHungerMarine(s);
  const fail=()=>{throw new Error('Marine anatomy or physical passage memory is malformed.');};
  const num=(n,min=0,max=1e12)=>Number.isFinite(n)&&n>=min&&n<=max;
  const shape=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join()===keys.split(' ').sort().join();
  if(!shape(raw,'version serial lastTickAt structures passages')||raw.version!==1||!Number.isInteger(raw.serial)||raw.serial<0||!num(raw.lastTickAt,0,s.elapsed)||!Array.isArray(raw.structures)||raw.structures.length>LIMITS.structures||!Array.isArray(raw.passages)||raw.passages.length>LIMITS.passages)fail();
  const ids=new Set(),live=new Set(),groupIds=new Set(),reservations=new Set();
  const identity=j=>{const id=Number(j.id?.match(/^hunger-marine-([1-9]\d*)$/)?.[1]);if(!id||id>raw.serial||ids.has(id))fail();ids.add(id);if(!at(s,j.siteId)||!num(j.startedAt,0,s.elapsed)||typeof j.reason!=='string'||j.reason.length>600)fail();if(j.ownerAtStart!==null&&j.ownerAtStart!=='sibling'&&!s.campaign?.factions?.[j.ownerAtStart])fail();};
  for(const j of raw.structures){
    if(!shape(j,'id kind siteId ownerAtStart status cost duration energy attention progress startedAt completedAt endedAt paidUpkeep serviceSeconds refund reason'))fail();identity(j);
    const d=structure(j.kind);if(!d||!['building','active','suspended','retired','lost'].includes(j.status)||!EARTH_SITES[j.siteId])fail();
    for(const k of ['cost','duration','energy','attention'])if(j[k]!==d[k])fail();
    if(!num(j.progress,0,d.duration)||j.progress>s.elapsed-j.startedAt+EPS||!num(j.serviceSeconds,0,s.elapsed-j.startedAt)||!num(j.paidUpkeep)||j.paidUpkeep+EPS<j.serviceSeconds*d.upkeep||!num(j.refund,0,j.cost))fail();
    for(const k of ['completedAt','endedAt'])if(j[k]!==null&&!num(j[k],j.startedAt,s.elapsed))fail();
    if(j.status==='building'&&(j.completedAt!==null||j.progress>=d.duration||j.serviceSeconds>0)||['active','suspended'].includes(j.status)&&(j.progress!==d.duration||j.completedAt===null)||anatomyLive(j)&&j.endedAt!==null||!anatomyLive(j)&&j.endedAt===null)fail();
    if(j.completedAt!==null&&j.completedAt+EPS<j.startedAt+d.duration)fail();
    if(j.status==='retired'&&Math.abs(j.refund-(j.completedAt===null?j.cost*(1-j.progress/j.duration):0))>EPS||j.status!=='retired'&&j.refund!==0)fail();
    if(anatomyLive(j)){const k=j.siteId+':'+j.kind;if(live.has(k))fail();live.add(k);}
  }
  for(const j of raw.passages){
    if(!shape(j,'id kind siteId sourceId targetId groupId reservationId operationId ownerAtStart status cost duration travelDuration energy attention progress startedAt departedAt deliveredAt endedAt initialCapital initialBodies fieldMultiplier initialCargo cargo initialFuel fuelRemaining initialProvision provision refund lost reason'))fail();identity(j);
    if(j.ownerAtStart==='sibling')fail();
    const a=at(s,j.sourceId),b=at(s,j.targetId),g=group(s,j.groupId),r=s.forces?.reservations?.find(r=>r.id===j.reservationId);
    if(j.kind!=='passage'||!a||!b||j.siteId!==a.id||!a.neighbors?.includes(b.id)||!marineRequiresPassage(a,b)||!['preparing','travelling','delivered','landed','used','unloaded','assault','cancelled','lost'].includes(j.status))fail();
    if(!/^g[1-9]\d*$/.test(j.groupId)||!/^q[1-9]\d*$/.test(j.reservationId)||j.duration!==LIMITS.prepareDuration||j.energy!==2||j.attention!==1||!num(j.initialCapital,Number.MIN_VALUE)||!num(j.initialProvision,8)||j.initialCargo!==LIMITS.foundingCargo)fail();
    if(!Number.isInteger(j.initialBodies)||j.initialBodies<1||j.initialBodies>1000||![1,1.3,1.15,.8].includes(j.fieldMultiplier))fail();
    const route=earthRoute(a,b,s),duration=Math.max(90,Math.ceil(90*route.durationFactor)),fuel=LIMITS.transportBase+LIMITS.transportPerFactor*route.durationFactor;
    if(j.initialProvision!==Math.ceil(.04*j.initialBodies*j.fieldMultiplier*duration+8)||j.travelDuration!==duration||j.initialFuel!==fuel||j.cost!==j.initialCargo+j.initialFuel+j.initialProvision||!num(j.progress,0,j.duration)||j.progress>s.elapsed-j.startedAt+EPS)fail();
    for(const k of ['cargo','fuelRemaining','provision','refund','lost'])if(!num(j[k],0,j.cost))fail();
    for(const k of ['departedAt','deliveredAt','endedAt'])if(j[k]!==null&&!num(j[k],j.startedAt,s.elapsed))fail();
    if(j.departedAt!==null&&(j.progress!==j.duration||j.departedAt+EPS<j.startedAt+j.duration))fail();
    if(j.deliveredAt!==null&&(j.departedAt===null||j.deliveredAt+EPS<j.departedAt+j.travelDuration))fail();
    if(j.status==='assault'){
      const o=s.forces?.operations?.find(o=>o.id===j.operationId);
      if(!o||marineOperationReceiptReason(s,o,raw.passages))fail();
    }else if(j.operationId!==null)fail();
    if(ongoing(j)&&j.endedAt!==null||!ongoing(j)&&j.endedAt===null)fail();
    if(ongoing(j)){
      if(groupIds.has(j.groupId)||reservations.has(j.reservationId))fail();groupIds.add(j.groupId);reservations.add(j.reservationId);
      if(!g||g.actorId!=='player'||j.status!=='landed'&&sum(g.capital)>j.initialCapital+EPS)fail();
      if(j.status==='landed'){if(r||j.deliveredAt===null||!b.discovered)fail();}
      else if(g.operationId||!r||r.kind!=='marine-passage'||r.jobId!==j.id||r.sourceId!==a.id||r.siteId!==b.id||r.groupIds.length!==1||r.groupIds[0]!==g.id||r.initialCapital!==j.initialCapital||r.createdAt!==j.startedAt)fail();
      if(j.cargo!==j.initialCargo||j.refund!==0||j.lost!==0)fail();
      if(j.status==='preparing'){
        if(g.capital.length!==j.initialBodies||groupModifiers(g).field!==j.fieldMultiplier||!local(g,a.id)||j.departedAt!==null||j.deliveredAt!==null||j.progress>=j.duration||j.fuelRemaining!==j.initialFuel||j.provision!==j.initialProvision)fail();
      }else{
        if(j.departedAt===null||j.fuelRemaining!==0||j.provision!==0)fail();
        if(j.status==='travelling'&&(j.deliveredAt!==null||g.location.kind!=='travel'||g.location.from!==a.id||g.location.to!==b.id||g.location.duration!==j.travelDuration))fail();
        if(j.status==='delivered'&&(j.deliveredAt===null||!local(g,b.id)||!b.discovered))fail();
      }
    }else{
      if(r||j.cargo!==0||j.fuelRemaining!==0||j.provision!==0)fail();
      if(['used','unloaded','assault'].includes(j.status)&&(j.deliveredAt===null||j.refund!==0||j.lost!==0))fail();
      if(j.status==='cancelled'&&(j.departedAt!==null||j.deliveredAt!==null||j.refund!==j.cost||j.lost!==0))fail();
      if(j.status==='lost'&&(j.refund!==0||j.lost!==(j.departedAt===null?j.cost:j.initialCargo)))fail();
    }
  }
  return structuredClone(raw);
}
/** Direct callers of the ordinary invasion allocator must obey deep pressure
 * and energy constraints too. The marine wrapper is not an alternate authority. */
export function hungerMarineFeedingReason(s,site,kind){
  return ['harvest','convert','foothold','nursery'].includes(kind)&&hungerMarineHabitat(site)?.id==='deep'&&!hungerMarineAccess(s,site).deep?'Maintain real pressure-resistant marine anatomy before working the lightless deep.':'';
}
/** Explicitly selected packets are consumed once by the ordinary allocator.
 * The existing operationId on each packet is the complete historical binding. */
export function marineLandingPackets(s,options={}){
  const ids=options.marinePassageIds===undefined?[options.marinePassageId]:options.marinePassageIds;
  return Array.isArray(ids)?ids.map(id=>marineLandingPacket(s,id)):[];
}
export function marineLandingReason(s,options={}){
  const ids=options.marinePassageIds===undefined?[options.marinePassageId]:options.marinePassageIds;
  if(!Array.isArray(ids)||!ids.length||ids.length>18||new Set(ids).size!==ids.length||ids[0]!==options.marinePassageId)return 'Choose up to eighteen distinct arrived packets, with the named primary packet first.';
  const packets=marineLandingPackets(s,options),target=packets[0]?.targetId;
  if(packets.some(j=>!j||!['delivered','landed'].includes(j.status)||j.operationId!==null||j.deliveredAt===null||j.cargo!==LIMITS.foundingCargo||j.targetId!==target))return 'Every selected packet must be unused and physically delivered to this same shore.';
  const groupIds=packets.map(j=>j.groupId);
  if(new Set(groupIds).size!==groupIds.length||options.actorId!=='player'||options.kind!=='secure'||options.sourceId!==target||options.siteId!==target||options.support!==sum(packets.map(j=>j.cargo))||!Array.isArray(options.groupIds)||options.groupIds.length!==groupIds.length||options.groupIds.some((id,i)=>id!==groupIds[i]))return 'Commit only these exact arrived groups and their summed actual cargo at the receiving shore.';
  for(const j of packets){
    const g=group(s,j.groupId),r=s.forces?.reservations?.find(r=>r.id===j.reservationId);
    if(!g||g.actorId!=='player'||!g.capital?.length||!local(g,target)||g.operationId)return 'An actual transported body is dead, assigned elsewhere, or no longer at this shore.';
    if(j.status==='delivered'&&(!r||r.kind!=='marine-passage'||r.jobId!==j.id||r.sourceId!==j.sourceId||r.siteId!==target||r.actorId!=='player'||r.initialCapital!==j.initialCapital||r.createdAt!==j.startedAt||r.groupIds.length!==1||r.groupIds[0]!==g.id)||j.status==='landed'&&(r||(s.forces?.reservations||[]).some(r=>r.groupIds.includes(g.id))))return 'Restore every exact physical landing reservation before committing these bodies.';
  }
  return '';
}
export function marineLandingPacket(s,id){return voyages(s).find(j=>j.id===id)||null;}
export function marineOperationReceiptReason(s,o,passages=voyages(s)){
  const packets=passages.filter(j=>j.operationId===o.id),ids=packets.map(j=>j.groupId),liveIds=ids.filter(id=>group(s,id));
  if(o.sourceKind!=='marine'||o.actorId!=='player'||o.kind!=='secure'||!packets.length||packets.length>18||!packets.some(j=>j.id===o.marinePassageId)||new Set(ids).size!==ids.length||new Set(packets.map(j=>j.reservationId)).size!==packets.length||o.initialSupport!==sum(packets.map(j=>j.initialCargo))||o.groupIds.length!==liveIds.length||o.groupIds.some(id=>!liveIds.includes(id)))return 'A marine operation lacks its complete arrived force and summed paid support receipts.';
  if(packets.some(j=>j.status!=='assault'||j.initialCargo!==LIMITS.foundingCargo||j.cargo!==0||j.fuelRemaining!==0||j.provision!==0||j.refund!==0||j.lost!==0||j.targetId!==o.sourceId||j.targetId!==o.targetId||j.deliveredAt===null||j.endedAt!==o.startedAt||j.endedAt<j.deliveredAt||(s.forces?.reservations||[]).some(r=>r.id===j.reservationId)))return 'A marine operation has an inconsistent delivery, target, time, or consumed packet receipt.';
  return '';
}
export function marineOperationSupported(s,o){
  if(marineOperationReceiptReason(s,o)||!o.groupIds.length)return false;
  const survivors=o.groupIds.map(id=>group(s,id)).filter(g=>g?.capital?.length);
  return survivors.length>0&&survivors.every(g=>g.actorId==='player'&&local(g,o.targetId)&&g.operationId===o.id);
}
export function hungerMarineLandingQuote(s,p={},api={}){
  const ids=p.passageIds===undefined?[p.id]:p.passageIds;
  const packets=Array.isArray(ids)?ids.map(id=>marineLandingPacket(s,id)):[],j=packets[0];
  const options={actorId:'player',kind:'secure',sourceId:j?.targetId,siteId:j?.targetId,groupIds:packets.map(j=>j?.groupId),support:sum(packets.map(j=>j?.cargo||0)),withdrawAt:.35,marinePassageId:p.id||ids?.[0],...(p.passageIds===undefined?{}:{marinePassageIds:ids})};
  const reason=marineLandingReason(s,options);
  if(reason)return {ok:false,reason,options,preview:null};
  if(!api.operationPreview)return {ok:false,reason:'The ordinary combat preview is unavailable.',options,preview:null};
  const preview=api.operationPreview(s,options);
  return {ok:preview.ok,reason:preview.reason||'',options,preview};
}
