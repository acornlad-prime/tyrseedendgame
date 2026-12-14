import {discoveryPlan} from './origins.js';
import {deprecatedPathsEnabled} from './deprecated-paths.js';
import {hungerDomainsCurrentUpkeep,hungerDomainsGatewayOccupationReason} from './hunger-domains.js';
/** Read-only campaign handoffs. Every offer belongs to a native owner; this
 * module stores no progress, people, material, authority, or unlock flags. */
import { distributedBodyOperatingCount } from './distributed-body.js';
import { daughterAt } from './governance.js';
import { groupsAvailable, operationReason, forcesView } from './forces.js';
import { swarmRaidQuote, swarmRaidProcessingQuote } from './swarm-raids.js';
import { hungerSwarmQualification, hungerSwarmView } from './hunger-swarm.js';
import { hungerPlanetaryOutcome } from './hunger-outcomes.js';
import { hungerDomainsView, hungerDomainsQuote, hungerDomainsPrerequisites } from './hunger-domains.js';
import { hungerSovereigntyReason } from './hunger-sovereignty.js';
import { HUNGER_STRATEGIES, HUNGER_GOVERNMENTS } from './hunger-sovereignty-content.js';
import { feedingFrontsQuote } from './feeding-fronts.js';
import { livingConflictQuote } from './living-conflict.js';
import { ORGANS, DISCOVERIES } from './content.js';
import { CAMPAIGN_PATTERNS } from './campaign-patterns.js';
import { LATE_ORGANS, LATE_DISCOVERIES } from './late-content.js';

const rows=x=>Array.isArray(x)?x:[], n=x=>Number.isFinite(x)?Math.max(0,x):0;
const sum=(xs,fn=x=>x)=>xs.reduce((a,x)=>a+n(fn(x)),0), at=(s,id)=>rows(s.sites).find(t=>t.id===id);
const commanded=(s,t)=>!!t?.owned&&t.discovered&&!t.ruined&&t.health>0&&t.owner!=='sibling'&&!daughterAt(s,t);
const known=(s,t,api)=>!!t?.discovered&&(t.act||1)<=(s.campaign?.act||1)&&(!api.nativeTargetVisible||api.nativeTargetVisible(s,t.id));
const underway=j=>!['complete','completed','cancelled','lost','abandoned','failed','released','rescued'].includes(j.status);
const fmt=x=>Math.floor(n(x)).toLocaleString('en-US');
const absent=()=>({ok:false,reason:'The native quote is unavailable. Inspect this undertaking in its own controls.'});

/** A paid conversion metabolism may support either appetite or living identity.
 * Existing identity and passenger commitments keep their alternative guidance.
 * No choice is inferred from a mere kill, a flag, or an unrequested policy edit. */
export function devouringCampaignSelected(s){
 if(!deprecatedPathsEnabled(s))return true; // Main guidance, not a change to the native strategy.
 const strategy=s.hungerSovereignty?.strategy;
 if(strategy==='conversion')return !rows(s.hungerUnification?.tissues).some(t=>n(t.count)>0&&t.status!=='lost')&&!rows(s.hungerUnification?.jobs).some(underway)&&!rows(s.domainUnification?.tissues).some(t=>n(t.population||t.count)>0&&t.status!=='lost')&&!rows(s.domainUnification?.jobs).some(underway);
 if(strategy==='migratory')return !rows(s.settlements?.cohorts).some(c=>n(c.count)>0)&&!rows(s.regionalTransport?.orders).some(o=>o.kind==='evacuate'&&underway(o))&&(rows(s.hungerSwarm?.territories).some(t=>n(t.consumedStock)>0)||rows(s.swarmRaids?.records).some(r=>n(r.captured)>0));
 return false;
}

/** All quantities are observations. Historical deaths, current living custody,
 * occupied people and living unified identities are explicitly not summed. */
export function devouringCampaignProof(s,api={},forecast={}){
 const swarm=hungerSwarmQualification(s,forecast),planetary=api.legacyPlanetaryOutcome||hungerPlanetaryOutcome(s,api,forecast);
 const upkeep=new Map();for(const j of rows(s.hungerDomains?.jobs).filter(j=>!['lost','abandoned'].includes(j.status)&&(n(j.frontCapital)>0||['survey','foothold','working','returning'].includes(j.status))))upkeep.set(j.siteId,(upkeep.get(j.siteId)||0)+n(hungerDomainsCurrentUpkeep(s,j)));
 const materialWitness=j=>{const d=s.hungerDomains?.domains?.[j.domainId];return !!d&&n(j.materialConsumed)>0&&n(d.initialStock)-n(d.stock)+1e-5>=n(j.materialConsumed)&&n(d.consumedArea)+n(d.convertedArea)+1e-8>=n(j.affectedArea);};
 const currentFronts=rows(s.hungerDomains?.jobs).filter(j=>!hungerDomainsGatewayOccupationReason(s,at(s,j.siteId))&&materialWitness(j)&&['harvest','convert'].includes(j.mode)&&!['lost','abandoned'].includes(j.status)&&n(j.affectedArea)>0&&n(j.frontCapital)>0&&j.effective&&n(j.maintainedSeconds)>=120&&commanded(s,at(s,j.siteId))&&(at(s,j.siteId).owner||null)===j.ownerAtStart&&(forecast.siteRates?.[j.siteId]?.maintenanceFactor||0)>=.999&&(forecast.siteRates?.[j.siteId]?.service||0)>=.999&&(forecast.siteRates?.[j.siteId]?.hungerDomainsUpkeep||0)+1e-8>=(upkeep.get(j.siteId)||0));
 const fronts=currentFronts.map(j=>({id:j.id,domainId:j.domainId,siteId:j.siteId,areaKm2:j.affectedArea,capital:j.frontCapital,maintainedSeconds:j.maintainedSeconds}));
 const grounds=swarm.convertedSiteIds,connected=grounds.some(id=>grounds.some(other=>other!==id&&!!api.route?.(s,id,other)));
 const continental=fronts.length>0,regional=swarm.qualified||(grounds.length>=2&&connected)||continental;
 const raids=rows(s.swarmRaids?.records),settlement=raids.some(r=>n(r.captured)>0||['deploying','returning','field-processing'].includes(r.status))||rows(s.forces?.occupations).some(o=>o.actorId==='player'&&commanded(s,at(s,o.siteId)));
 const stage=planetary.harvest?'planetary':continental?'continental':regional?'regional':settlement?'settlement':'organism';
 const receipts=[...rows(s.lifeAccount?.receipts),...rows(s.lifeAccount?.sourceRanges)];
 const consumed=sum(receipts.filter(r=>r.outcome==='consumed'),r=>r.people)+sum(rows(s.lifeAccount?.resolvedArchive?.buckets),r=>r.people)+(s.flags?.visitorLost&&!receipts.some(r=>r.sourceSystem==='encounter'&&r.outcome==='consumed')?1:0);
 const custody=sum(raids,r=>r.remaining)+sum(rows(s.communityHuntLedger?.records),r=>r.remaining)+(s.visitorCustody?.state==='held'?1:0);
 const destroyed=sum(rows(s.hungerSwarm?.losses),r=>r.population)+sum(rows(s.hungerDomains?.jobs),r=>r.residentsLost)+sum(receipts.filter(r=>['destroyed','conversion-death'].includes(r.outcome)&&!r.legacyLossRef),r=>r.people);
 const selected=devouringCampaignSelected(s),label={organism:'Local hunting body',settlement:'Settlement raids and footholds',regional:'Regional feeding territory',continental:'Maintained continental feeding fronts',planetary:'Planetary harvest'}[stage];
 return {selected,stage,label,swarm,planetary,regional,continental,fronts,domainIds:[...new Set(fronts.map(j=>j.domainId))],operatingFrontCapital:sum(fronts,j=>j.capital),connectedGrounds:connected,consumed,custody,destroyed,qualified:swarm.qualified||planetary.harvest,planetaryQualified:!!planetary.harvest,
  scope:planetary.harvest?'planetary':stage==='continental'?'continental':stage==='regional'?'regional':'local',
  distinction:'Consumed people are dead; custody is living; occupation retains independent residents; living retention is not digestion; the recorded outcome determines whether independent identity remains. These are different outcomes, not interchangeable progress.',
  scopeNote:planetary.harvest?'Every continental and ocean remainder passes its own harvest proof, with separately checked local and global native habitat loss. Surviving people remain counted.':'This is a smaller continuation, not a whole-Earth harvest. A raid or a large body does not establish that Earth was consumed.'};
}

export function devouringCampaignObjective(s,api={},forecast={},proof=null){
 const p=proof||devouringCampaignProof(s,api,forecast);
 if((s.campaign?.act||1)===1){
  const bodies=rows(s.sites).filter(t=>commanded(s,t)),root=api.home?.(s)||bodies.find(t=>t.core)||bodies[0];
  const has=id=>bodies.some(t=>distributedBodyOperatingCount(s,t,id)>0);
  const grow=(id,title,description)=>{const pending=rows(s.projects).find(j=>j.kind==='build'&&j.target===id);return pending?{title:pending.name+' is growing',description:'Its material is already committed. Maintain power and local support until this anatomy matures.',progress:n(pending.progress),target:Math.max(1,n(pending.duration))}:{title,description,progress:0,target:1};};
  if(!has('feeder'))return grow('feeder','Extend the feeding body','Grow paid feeding tendrils into the finite local food source. Keep enough living tissue and power to continue.');
  if(!has('senses')||!has('cortex')){const id=has('senses')?'cortex':'senses',rate=forecast.siteRates?.[root?.id],d=ORGANS.find(d=>d.id===id);if(rate&&n(rate.supply)+1e-8<n(rate.maintenance)+d.energy+.55)return grow('collector','Power the next organ','Grow a collector crown so the current body can feed while new sensing and thinking tissue develops.');return grow(id,id==='senses'?'Sense the ground beyond you':'Sustain a deliberate thought',id==='senses'?'Grow listening tissue, then a nerve chamber. A larger appetite needs information before it can choose a direction.':'Grow a nerve chamber. Its supplied attention makes deliberate research possible.');}
  if(!rows(s.discoveries).includes('rooting'))return {title:'Imagine another body',description:'Recover More than one body in Patterns from your surviving core tissue. Research costs material and time; it does not create the next root.',progress:0,target:1};
  if(bodies.length<2)return {title:'Reach beyond the birthplace',description:'Grow a Farwalker, observe neighboring ground and pay to establish another root. Scouting reveals a place; it does not claim or supply it.',progress:bodies.length,target:2};
  const hearts=bodies.filter(t=>t.core||distributedBodyOperatingCount(s,t,'heart')>0).length;
  return {title:'Keep another body alive',description:'Supply the new root with actual food and power, then mature its reserve heart. A surviving second body makes wider feeding possible; an unfinished root is not that refuge.',progress:hearts,target:2};
 }
 if((s.campaign?.act||1)>=4&&api.planetaryInvasionObjective)return api.planetaryInvasionObjective(s);
 if(p.planetaryQualified)return {title:'Break the remaining planetary resistance',description:'Ecological devastation is not yet a completed devouring invasion. Secure the world’s remaining strongholds, maintain its feeding network and grow the next invasion from actual harvested material.',progress:1,target:1};
 if(p.continental)return {title:'Turn the infestation into a planetary invasion',description:'Your first feeding fronts are a foothold, not victory. Open Planetary invasion in Operations: carry actual tissue into geographic theaters, break supplied national defenses and build a world-scale metabolism.',progress:p.domainIds.length,target:6};
 if(p.regional||p.swarm.qualified)return {title:'Carry a supplied front beyond the region',description:'Research Thought across a continent and The circulation of a living world in Patterns, reach a real geographic gateway, and commit ready formations, paid supplies and actual sea passage where needed. Establish and maintain a bounded tract before expanding it.',progress:p.fronts.length,target:1};
 if(p.stage==='settlement')return {title:'Turn held ground into a feeding network',description:'A raid takes captives, not land. Root free ground or secure a real occupation and retain its supplied garrison. Pay for processing footholds, finite-ground conversion, nurseries and arteries. Freight must arrive before receiving growth can spend it.',progress:p.swarm.convertedSiteIds.length,target:3};
 return {title:'Prepare a real settlement raid',description:'Root a second living heart, choose a paid feeding strategy and grow ready, supplied formations at a neighboring body. A Warden can escort one person; larger convoys require actual gatherers or carriers. Return living captives to awake processing anatomy before separately funding consumption.',progress:rows(s.swarmRaids?.records).some(r=>n(r.captured)>0)?1:0,target:1};
}

function offer(s,api,label,action,payload,quote,detail=''){
 const q=quote||absent(),guard=api.earthPressureNativeGuard?.(s,action,payload)||'';
 const reason=guard||q.disabledReason||q.reason||(q.ok===false?q.message||'This work cannot begin.':'');
 return {label,action,payload,disabledReason:reason,available:!reason,cost:n(q.cost??q.support??q.fee),duration:n(q.duration),sourceId:q.sourceId||null,sourceName:q.sourceName||'',requirements:q.requirements||[],optionalRepeat:!!q.optionalRepeat,detail,quote:q};
}
function quoted(api,fn,...args){return typeof api[fn]==='function'?api[fn](...args):absent();}
const busyBuild=(s,id,siteId)=>rows(s.projects).some(j=>j.kind==='build'&&j.target===id&&j.siteId===siteId);
function preparationOffers(s,source,api){
 if(!source)return [];
 const out=[],build=(id,t=source)=>{if(!distributedBodyOperatingCount(s,t,id)&&!busyBuild(s,id,t.id)){const def=[...ORGANS,...LATE_ORGANS].find(d=>d.id===id);out.push(offer(s,api,`Grow ${def?.name||id} at ${t.name}`,'build',{siteId:t.id,id},quoted(api,'bodyPlanOrganQuote',s,id,t.id),'Paid anatomy must finish and remain awake.'));}};
 for(const id of ['feeder','collector','senses','cortex','nursery'])build(id);
 const catalog=[...DISCOVERIES,...CAMPAIGN_PATTERNS,...LATE_DISCOVERIES],visited=new Set();
 const research=id=>{if(visited.has(id)||rows(s.discoveries).includes(id)||rows(s.projects).some(j=>j.kind==='research'&&j.target===id))return;visited.add(id);const def=catalog.find(d=>d.id===id);if(!def)return;const missing=rows(def.requires).filter(req=>catalog.some(d=>d.id===req)&&!rows(s.discoveries).includes(req));if(missing.length){missing.forEach(research);return;}if((def.act||1)>(s.campaign?.act||1))return;for(const req of rows(def.requires))if([...ORGANS,...LATE_ORGANS].some(d=>d.id===req)&&!rows(s.sites).some(t=>commanded(s,t)&&distributedBodyOperatingCount(s,t,req)>0))build(req);const plan=discoveryPlan(s,def,api),payer=api.home?.(s);const requirements=[...rows(def.requires).map(req=>{const d=catalog.find(d=>d.id===req)||[...ORGANS,...LATE_ORGANS].find(d=>d.id===req),research=catalog.some(d=>d.id===req);return {id:req,label:d?.name||req,met:research?rows(s.discoveries).includes(req):rows(s.sites).some(t=>commanded(s,t)&&distributedBodyOperatingCount(s,t,req)>0),navigation:{tab:research?'discoveries':'body',key:`${research?'research':'build'}:${req}`}};}),...rows(plan.requirements)];out.push(offer(s,api,`Research ${def.name}`,'research',{id,routeId:plan.routeId},{...plan,requirements,sourceId:payer?.id,sourceName:payer?.name,disabledReason:typeof api.researchPlayerReason==='function'?api.researchPlayerReason(s,id):absent().reason},`Knowledge is paid work using ${plan.routeLabel||'the quoted method'}. Learning does not grow anatomy or change your strategy, government or living people.`));};
 ((s.campaign?.act||1)>=3?['rooting','defense','language','sovereignty','continental','planetary_metabolism','modular_bodies','alien_digest','living_transit']:['rooting','defense','language','sovereignty','mobility']).forEach(research);
 for(const t of rows(s.sites).filter(t=>!t.discovered&&(t.act||1)<=(s.campaign?.act||1)&&rows(t.neighbors).includes(source.id)).slice(0,3))out.push(offer(s,api,`Explore neighboring ground toward ${t.name}`,'explore',{siteId:t.id},{...quoted(api,'devouringExploreQuote',s,t.id),sourceId:api.home?.(s)?.id,sourceName:api.home?.(s)?.name},'An actual ready Farwalker must be at an adjacent support body. Observation creates neither a root nor a supply route.'));
 if((s.campaign?.act||1)<2){const remote=rows(s.sites).find(t=>commanded(s,t)&&!t.core&&!distributedBodyOperatingCount(s,t,'heart'));if(remote){build('feeder',remote);build('collector',remote);build('heart',remote);}}
 for(const t of rows(s.sites).filter(t=>known(s,t,api)&&!t.owned&&!t.owner&&rows(t.neighbors).some(id=>commanded(s,at(s,id)))).slice(0,3))out.push(offer(s,api,`Root in ${t.name}`,'colonize',{siteId:t.id},{...quoted(api,'devouringRootQuote',s,t.id),sourceId:api.home?.(s)?.id,sourceName:api.home?.(s)?.name},'Rooting pays for a real body. Local food, power, material reserves and a physical route must sustain its heart; a third root remains necessary for the regional transition.'));
 if((s.campaign?.act||1)===2&&!s.campaign.path&&sum(rows(s.sites).filter(t=>commanded(s,t)),t=>distributedBodyOperatingCount(s,t,'collector'))<3&&!busyBuild(s,'collector',source.id))out.push(offer(s,api,`Expand independent power at ${source.name}`,'build',{siteId:source.id,id:'collector'},quoted(api,'bodyPlanOrganQuote',s,'collector',source.id),'The existing wandering-body transition needs three operating collector crowns, not just knowledge of mobility.'));
 if(!['conversion','migratory'].includes(s.hungerSovereignty?.strategy)){
  const d=HUNGER_STRATEGIES.conversion,payload={id:d.id,sourceId:source.id};out.push(offer(s,api,'Adopt total conversion','life-hunger-policy-strategy',payload,{...d,disabledReason:hungerSovereigntyReason(s,'life-hunger-policy-strategy',payload,api)},'An explicit paid metabolism change. It changes no ownership, permission, or population.'));
 }
 if(s.hungerSovereignty?.strategy==='conversion'&&!s.hungerSovereignty?.government){const d=HUNGER_GOVERNMENTS.unified,payload={id:d.id,sourceId:source.id};out.push(offer(s,api,'Coordinate your own body as one mind','life-hunger-policy-government',payload,{...d,disabledReason:hungerSovereigntyReason(s,'life-hunger-policy-government',payload,api)},'Unified Mind is government of your own body, not assimilation of living people.'));}
 for(const id of ['scout','warden',...((s.campaign?.act||1)>=3?['gatherer']:[]),...((s.campaign?.act||1)>=4?['carrier']:[])])out.push(offer(s,api,id==='scout'?'Grow a Farwalker to explore neighboring ground':id==='warden'?'Grow a Warden and single-person escort':id==='gatherer'?'Grow a field gatherer':'Grow a long-haul carrier','creature',{siteId:source.id,id},{...quoted(api,'creatureQuote',s,id,source.id),optionalRepeat:id==='scout'&&groupsAvailable(s,'player','scout',source.id).some(g=>g.readiness>=.35)},'These are paid native bodies. Readiness, current location and other commitments still restrict deployment.'));
 return out.filter((a,i)=>out.findIndex(b=>b.action===a.action&&JSON.stringify(b.payload)===JSON.stringify(a.payload))===i);
}

/** Offers are deliberately bounded and exact. The selected place is respected;
 * an unrelated settlement is never silently substituted for a chosen target. */
export function devouringCampaignView(s,api={},forecast={}){
 const proof=devouringCampaignProof(s,api,forecast),strategy=s.hungerSovereignty?.strategy;
 const visible=['conversion','migratory'].includes(strategy)||!strategy&&(rows(s.communityHunting?.cases).length>0||!!s.encounterConsumption||s.visitorCustody?.state==='held')||rows(s.swarmRaids?.records).some(r=>n(r.remaining)>0||['deploying','returning','field-processing'].includes(r.status));
 const selected=at(s,s.selectedSite),sources=rows(s.sites).filter(t=>commanded(s,t)&&known(s,t,api));
 const targetCandidate=selected&&!selected.owned&&selected.owner&&known(s,selected,api)?selected:null;
 const requestedNeighbor=selected?.discovered&&!selected.owned?selected:null;
 const supportBodies=requestedNeighbor?sources.filter(t=>rows(t.neighbors).includes(requestedNeighbor.id)):[];
 const source=supportBodies.find(t=>groupsAvailable(s,'player',null,t.id).some(g=>g.readiness>=.35))||supportBodies[0]||sources.find(t=>t.id===selected?.id)||sources[0];
 const target=targetCandidate||(source?rows(source.neighbors).map(id=>at(s,id)).find(t=>known(s,t,api)&&!t.owned&&t.owner&&!['sibling','mother'].includes(t.owner)&&n(t.population)>0):null);
 const actionGroups=[],add=(id,label,actions)=>{if(actions.length)actionGroups.push({id,label,actions});};
 add('prepare','Build and supply the actual body',preparationOffers(s,source,api));
 if(source){const movement=rows(forcesView(s,api,{},forecast).groups).filter(g=>g.player&&g.location.kind==='site'&&g.location.siteId!==source.id&&rows(at(s,g.location.siteId)?.neighbors).includes(source.id)).slice(0,6).map(g=>{const destination=rows(g.destinations).find(d=>d.id===source.id),q={cost:g.movementQuote.automaticProvision,duration:g.movementQuote.duration,disabledReason:destination?.disabledReason||(!destination?'The native movement destination is unavailable.':'')};return offer(s,api,`Move ${g.name} to ${source.name}`,'group-move',{groupId:g.id,siteId:source.id},q,'The exact paid group leaves its old post, provisions its real carried reserve and travels. No new bodies or instant relocation.');});add('movement','Bring actual formations to this body',movement);}
 if(!s.campaign?.path&&(s.campaign?.act||1)>=2)add('transition','Choose the earned regional transition',rows(api.devouringResolutionOffers?.(s)).filter(r=>deprecatedPathsEnabled(s)||r.id==='exodus').map(r=>offer(s,api,r.name,'resolve',{id:r.id},r,`${r.description||''} This is the existing paid chapter transition, not a planetary ending; all prerequisites remain in force.`)));
 const groups=source?groupsAvailable(s,'player',null,source.id).filter(g=>g.readiness>=.35).slice(0,24):[],groupIds=groups.map(g=>g.id),support=Math.min(2000,Math.max(40,Math.ceil(sum(groups,g=>g.capital.length)*12+20))),military=[];
 if(source&&target){
  const payload={sourceId:source.id,siteId:target.id,groupIds,support,withdrawAt:.35,count:1,processingMode:'center'},q=swarmRaidQuote(s,payload,api);
  military.push(offer(s,api,`Raid ${target.name} for one captive`,'swarm-raid-start',payload,q,`Commits ${groupIds.length} actual groups and ${support} supply. Victory does not annex the settlement. The captive remains alive and must return; paid processing is separate.`));
  const secure={sourceId:source.id,siteId:target.id,groupIds,support,withdrawAt:.35,kind:'secure'};
  military.push(offer(s,api,`Secure and garrison ${target.name}`,'operation',secure,{cost:support,disabledReason:operationReason(s,secure,api)},'Authority changes only after real combat. The surviving garrison, supply and public services must remain. No automatic biomass reward.'));
  const connection=rows(target.neighbors).map(id=>at(s,id)).find(t=>known(s,t,api)&&(t.owned||t.id===source.id));
  if(connection){const p={sourceId:source.id,targetId:target.id,connectionId:connection.id,groupIds,support,withdrawAt:.35};military.push(offer(s,api,`Sever ${target.name} – ${connection.name}`,'life-conflict-sever',p,livingConflictQuote(s,'sever',p,api),'Cuts only the named actual connection; ownership and unrelated routes remain unchanged.'));}
  const organId=Object.keys(target.organs||{}).find(id=>!['heart','stellar_heart'].includes(id)&&distributedBodyOperatingCount(s,target,id)>0&&rows(target.organCosts?.[id]).length);
  if(organId){const p={sourceId:source.id,targetId:target.id,organId,groupIds,support,withdrawAt:.35};military.push(offer(s,api,`Disable observed anatomy at ${target.name}`,'life-conflict-organ',p,livingConflictQuote(s,'organ',p,api),'Removes only the exact paid organ after native combat; retained remains are not free food.'));}
 }
 for(const r of rows(s.swarmRaids?.records).filter(r=>r.status==='held').slice(0,8))military.push(offer(s,api,`Process the held cohort at ${at(s,r.sourceId)?.name||'its receiving body'}`,'swarm-raid-process',{raidId:r.id},swarmRaidProcessingQuote(s,{raidId:r.id},api),'Irreversibly kills only the quoted living cohort through separately paid native processing.'));
 for(const r of rows(s.swarmRaids?.records).filter(r=>r.status==='processing').slice(0,8))military.push(offer(s,api,'Stop processing; retain the living cohort','swarm-raid-stop',{raidId:r.id},{ok:true},'Stops unfinished processing. Already recorded deaths stay recorded and remaining people stay alive.'));
 add('settlement','Raid, occupy, and resolve custody separately',military);
 if(source){
  const projection={...s,selectedSite:source.id},swarm=hungerSwarmView(projection,api,forecast),ground=[];
  for(const o of rows(swarm?.options).filter(o=>['foothold','convert','harvest','nursery'].includes(o.kind)))ground.push(offer(s,api,o.name,`life-hunger-swarm-${o.kind}`,{siteId:source.id},o,`${o.nurseryForecast||''} Uses this ground’s finite native source and its current rights. A paid foothold is not continental land.`));
  for(const tr of rows(swarm?.traits).filter(t=>!t.installed&&t.evidence.length&&t.encounter!=='unified'))ground.push(offer(s,api,`Incubate ${tr.name}`,'life-hunger-swarm-evolve',{siteId:source.id,traitId:tr.id},{cost:100,disabledReason:tr.disabledReason},tr.description));
  const receiver=api.home?.(s)||source,p={siteId:source.id,receiverId:receiver.id,plan:'infrastructure',organId:'conduit',confirm:true},q=feedingFrontsQuote(s,p,api);
  const native=rows(swarm?.options).find(o=>o.kind==='convert');
  ground.push(offer(s,api,`Feed paid circulation at ${receiver.name}`,'feeding-front-start',p,{...q,cost:q.growth?.cost,disabledReason:q.reason||native?.disabledReason||(!native?'The native conversion quote is unavailable.':'')},'A bounded source-to-growth order: finite processing first, actual freight second, paid receiving anatomy last. No promised yield is spendable.'));
  add('regional','Maintain feeding grounds and real circulation',ground);
  if((s.campaign?.act||1)>=4){
   const domains=hungerDomainsView(projection,api,forecast),offers=[];
   for(const d of rows(domains.domains).filter(d=>d.gateways.some(g=>g.id===source.id)))for(const o of rows(d.offers).filter(o=>['harvest','convert'].includes(o.id))){
    const sizes=rows(o.sizeOffers),picked=[sizes.find(x=>x.goalId==='small'),sizes.find(x=>['domain30','affected300','tissue100'].includes(x.goalId)&&!x.disabledReason),sizes.find(x=>x.goalId==='suggested')].filter((x,i,a)=>x&&a.indexOf(x)===i);
    for(const size of picked.length?picked:[o]){const p={domainId:d.id,mode:o.id,siteId:source.id,groupIds:size.groupIds,fraction:size.fraction,allocationId:size.allocationId||'balanced',confirm:true};offers.push(offer(s,api,`${o.name}: ${d.name} · ${size.label||'bounded tract'}`,'life-hunger-domain-start',p,{...hungerDomainsQuote(s,p,api),requirements:hungerDomainsPrerequisites(s,p,api)},`Commits ${size.targetArea.toLocaleString('en-US',{maximumFractionDigits:3})} km² with a balanced field body. Compare feeding versus guarded freight allocations in the continental tract panel before choosing. Inhabitants in the actually affected tract die; native habitat is lost. Existing gateway defenders remain a separate commitment.`));}
   }
   add('continental','Commit an actual continental tract',offers);
  }
 }
 const actions=actionGroups.flatMap(g=>g.actions),blockers=[...new Set(actions.filter(a=>a.disabledReason).map(a=>a.disabledReason))];
 if(source&&forecast.siteRates?.[source.id]?.limitation)blockers.unshift(forecast.siteRates[source.id].limitation);
 if(!source)blockers.unshift('No surviving commanded body is available. Continue from a surviving heart or resolve the native defeat.');
 else if(!target)blockers.unshift('No human settlement is currently observed from this support body. Root a real neighboring body and keep its listening tissue awake; a remembered scouting report is neither live targeting information nor a supply route.');
 const theater=api.campaignTheatersView?.(s,forecast),objective=devouringCampaignObjective(s,api,forecast,proof);
 return {visible,selected:proof.selected,stage:proof.stage,label:proof.label,objective,proofs:proof,actionGroups,actions,blockers,sourceId:source?.id||null,targetId:target?.id||null,sourceName:source?.name||'',targetName:target?.name||'',resources:source?{siteId:source.id,biomass:n(source.biomass),protectedReserve:n(source.reserve),finiteFeedstock:n(source.feedstock),energySupply:n(forecast.siteRates?.[source.id]?.supply),energyDemand:n(forecast.siteRates?.[source.id]?.demand),maintenanceFactor:n(forecast.siteRates?.[source.id]?.maintenanceFactor),readyGroups:groupIds.length,processingUnits:distributedBodyOperatingCount(s,source,'feeder')+4*distributedBodyOperatingCount(s,source,'furnace')+10*distributedBodyOperatingCount(s,source,'refinery')}:null,theaters:theater||null,outcome:{scope:proof.scope,qualified:proof.qualified,planetaryQualified:proof.planetaryQualified,description:proof.scopeNote},alternatives:'Older unification, Dominion, civic cooperation and migration paths are retained in Lesser paths — deprecated / unsupported. They are not the primary devouring campaign.',distinction:proof.distinction};
}

export function devouringCampaignEndingText(s,api={},forecast={},proof=null){
 const p=proof||devouringCampaignProof(s,api,forecast);
 return `Scale of the devouring inheritance: ${p.scope}. ${p.scopeNote} The native account documents ${fmt(p.consumed)} people consumed and ${fmt(p.destroyed)} other destructive losses; ${fmt(p.custody)} people remain alive in custody. These are not living unified identities or supplied independent subjects. ${fmt(p.swarm.totalConverted)} kg of local finite ground was converted; this is substrate, not an area claim. ${fmt(p.operatingFrontCapital)} kg remains in currently maintained continental fronts. Smaller departure remains a valid continuation only when its own native ending and continuity requirements are met.`;
}
