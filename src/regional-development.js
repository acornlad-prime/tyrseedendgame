import { civicProjectAffordability, civicOperatingBudget } from './civic-finance.js';
import * as earthMetadata from './earth-setting.js';
import {earthSiteDefinition} from './earth-setting.js';
import {regionalCampaignScale} from './region-scale.js';
import {earthPressureMigrationIds,trimUnreferencedHistory} from './earth-pressure-retention.js';
import {livingConflictLinkReason} from './living-conflict-links.js';
import {civicPowersProvisionalAccess} from './civic-powers-access.js';
import {livingPlanetEffects} from './living-planet.js';
import {humanAgendaAccess} from './human-agendas.js';
import {hungerBiosphereEffects} from './hunger-biosphere.js';
import {hungerServicesEffects} from './hunger-services.js';
import { SITES } from './content.js';
import { WORLD_SITES, BLOCS } from './world-content.js';
import { daughterAt, territorialAccess } from './governance.js';
import { transferCivicPopulation } from './institutions.js';

const DEFINITIONS = [...SITES.map(s=>({...s,population:s.id==='city'?(s.population??180):0})),...WORLD_SITES];
const at=(s,id)=>s.sites.find(x=>x.id===(typeof id==='string'?id:id?.id));
const clamp=(x,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x));
const living=p=>['building','active','suspended'].includes(p.status);
const complete=p=>p.progress>=p.duration;
const note=(s,api,text,tone='story')=>api.note?.(s,text,tone);
const bad=message=>({ok:false,message});
const good=message=>({ok:true,message});
const blank=d=>({ecology:1,infrastructure:1,housing:Math.ceil((d.population||0)*1.15),shortage:0,displaced:0,migrationClock:0,damage:0,reconstructed:0,growthCredit:0,births:0});
export function createRegionalDevelopment(s={}){return {version:1,serial:0,regions:Object.fromEntries(DEFINITIONS.map(d=>[d.id,blank(earthSiteDefinition(d,s))])),projects:[],migrations:[]};}
export const REGIONAL_PROJECTS=Object.freeze([
  {id:'granary_canals',name:'Repair the nine river canals',siteIds:['granary'],playerCost:180,partnerCost:120,duration:150,energy:2,serviceEnergy:1,upkeep:.025,food:.3,water:.12,transport:0,ecology:.04,housing:0,industry:0,path:['granary','metropolis'],description:'Paid irrigation repairs raise the Granary’s food output and its downstream supply to Leth. Both regions retain their own authority.'},
  {id:'granary_commons',name:'Restore soil and local food commons',siteIds:['granary'],playerCost:240,partnerCost:100,duration:180,energy:2,serviceEnergy:1,upkeep:.02,food:.24,water:0,transport:0,ecology:.18,housing:0,industry:0,path:['granary','floodplain'],description:'Less water-intensive growing restores soil and local food security. Renewal must consent to the named floodplain corridor.'},
  {id:'saltfront_refit',name:'Refit the existing desalination works',siteIds:['saltfront'],playerCost:240,partnerCost:180,duration:180,energy:3,serviceEnergy:2,upkeep:.04,food:0,water:.42,transport:0,ecology:0,housing:0,industry:2,path:['saltfront','metropolis'],description:'The Combine keeps its works and water contracts. Paid membranes restore regional water capacity through the existing Leth connection.'},
  {id:'civic_catchments',name:'Build independent civic water catchments',siteIds:['metropolis'],playerCost:320,partnerCost:160,duration:210,energy:3,serviceEnergy:2,upkeep:.035,food:0,water:.36,transport:0,ecology:.06,housing:0,industry:1,path:['metropolis','granary'],description:'A Cities-owned alternative lowers Leth and the Granary’s dependence on Saltfront. It does not seize or destroy the Combine’s works.'},
  {id:'meridian_rail',name:'Reconstruct the Meridian freight spine',siteIds:['meridian'],playerCost:260,partnerCost:180,duration:180,energy:3,serviceEnergy:1.5,upkeep:.03,food:0,water:0,transport:.38,ecology:0,housing:0,industry:2,path:['meridian','foundry','granary'],description:'Rebuild the actual freight route through the Foundry to the Granary. Existing industrial owners retain their facilities.'},
  {id:'living_corridor',requires:['continental'],name:'Grow a civic living-road alternative',siteIds:['metropolis'],playerCost:340,partnerCost:180,duration:210,energy:3,serviceEnergy:2,upkeep:.04,food:0,water:0,transport:.3,ecology:0,housing:0,industry:0,path:['metropolis','granary','floodplain'],description:'A separately funded living corridor carries food and services through three consenting regions. Damage or withdrawn access at any node interrupts it.'},
  {id:'reconstruct',name:'Rebuild damaged local infrastructure',siteIds:null,playerCost:180,partnerCost:80,duration:150,energy:2,serviceEnergy:.5,upkeep:.015,food:0,water:0,transport:0,ecology:.12,housing:0,industry:0,path:null,description:'Repair 35% of the region’s infrastructure and damaged habitat. Its people and current owners remain in place.'},
  {id:'new_settlement',requires:['symbiosis'],name:'Found a neighboring civic settlement',siteIds:null,playerCost:300,partnerCost:180,duration:210,energy:3,serviceEnergy:2,upkeep:.04,food:.55,water:.6,transport:0,ecology:0,housing:25000,industry:2,path:null,description:'Build 25,000 places, waterworks and workshops at a rooted empty neighboring region. Move only actual willing residents from a named civic source; the new settlement retains their civic institution.'},
]);
const def=id=>REGIONAL_PROJECTS.find(d=>d.id===id);
// Funding a regional utility is a contracted intervention in existing human
// infrastructure, not feeding its whole census from the player's body. Freeze
// these paid terms; later migration must not rewrite an old bill or refund.
const scaledTerms=(d,tier)=>!d||tier===undefined?d:{...d,regionalTier:tier,
  playerCost:d.playerCost*tier,partnerCost:d.partnerCost*tier,
  duration:d.duration+30*Math.ceil(Math.log2(tier)),
  energy:d.energy*Math.sqrt(tier),serviceEnergy:d.serviceEnergy*Math.sqrt(tier),upkeep:d.upkeep*tier,
  scaleDescription:`Paid regional contract, scale ${tier}: participating utilities operate the existing infrastructure across this named corridor. These shares fund the intervention, not residents' entire food or water supply.`};
export const regionalDevelopmentProjectTerms=p=>scaledTerms(def(p.kind),p.regionalTier);
export function regionalDevelopmentQuote(s,d,offer){
  if(typeof d==='string')d=def(d);
  if(!d||d.id==='new_settlement'||!regionalCampaignScale(s,offer?.site).scaled)return d;
  return scaledTerms(d,Math.max(1,...offer.path.filter(Boolean).map(id=>regionalCampaignScale(s,id).multiplier)));
}
export const regionalDevelopmentWork=s=>(s.regionalDevelopment?.projects||[]).filter(p=>p.status==='building').map(p=>({...p,energy:regionalDevelopmentProjectTerms(p).energy,attention:1}));
export const regionalDevelopmentAttention=s=>regionalDevelopmentWork(s).length;
export const regionalServiceDemand=(s,site)=>(s.regionalDevelopment?.projects||[]).filter(p=>living(p)&&complete(p)&&p.siteId===(typeof site==='string'?site:site?.id)).reduce((n,p)=>n+regionalDevelopmentProjectTerms(p).serviceEnergy,0);
function consent(s,site){return site&&!daughterAt(s,site)&&(!site.owner||(!!territorialAccess(s,site)&&s.campaign.factions[site.owner]?.relation>=20||!!humanAgendaAccess(s,site.owner,site.id,'local-works')||civicPowersProvisionalAccess(s,site.owner,site.id,'local-works')))&&site.administration!=='rule';}
function pathReason(s,path){
  for(let i=0;i<path.length;i++){
    const site=at(s,path[i]);if(!site?.discovered||(site.act||1)>s.campaign.act)return 'Discover every actual region along the agreed service corridor.';
    if(!consent(s,site))return `${site.name} has not retained consent for this civic corridor.`;
    if(i&&livingConflictLinkReason(s,path[i-1],site.id))return livingConflictLinkReason(s,path[i-1],site.id);
    if(i&&!at(s,path[i-1]).neighbors.includes(site.id))return 'The named neighboring route has been severed.';
    if((s.regionalDevelopment?.regions[site.id]?.infrastructure??1)<.25)return `The infrastructure at ${site.name} is too damaged for the corridor.`;
    if((s.forces?.operations||[]).some(o=>['moving','fighting'].includes(o.status)&&o.kind!=='defend'&&o.targetId===site.id))return `The service route is interrupted by fighting at ${site.name}.`;
  }return '';
}
function sourceForSettlement(s,target){return (target?.neighbors||[]).map(id=>at(s,id)).filter(x=>x?.population>=25000&&x.owner&&s.campaign.factions[x.owner]&&consent(s,x)&&x.neighbors.includes(target.id)).sort((a,b)=>b.population-a.population||a.id.localeCompare(b.id))[0]||null;}
function selectedPath(d,site,source){return d.path?[...d.path]:d.id==='new_settlement'?[source?.id,site?.id]:[site?.id];}
function projectOffer(s,d,site,sourceId=null){
  const source=d.id==='new_settlement'?(sourceId?at(s,sourceId):sourceForSettlement(s,site)):null;
  return {site,source,partnerId:source?.owner||site?.owner||null,path:selectedPath(d,site,source)};
}
function availableNatives(s,site){
  if(!site||(s.settlements?.programs||[]).some(p=>p.siteId===site.id&&['building','active','breached'].includes(p.status)))return 0;
  return Math.max(0,site.population-(s.settlements?.cohorts||[]).filter(c=>c.location==='site'&&c.siteId===site.id).reduce((n,c)=>n+c.count,0));
}
const requirement=(id,category,label,met,reason,extra={})=>({id,category,label,met:!!met,reason,...extra});
function startRequirements(s,d,offer,api={}){
  const {site,source,partnerId,path}=offer;
  if(!d||!site)return [requirement('site','Access','A real regional construction site',false,'Choose a discovered terrestrial root under your own command.')];
  const rows=[],add=(...args)=>rows.push(requirement(...args));
  add('site','Access','A discovered terrestrial root under your command',site.discovered&&site.act!==5&&site.owned,'Choose a discovered terrestrial root under your own command.');
  add('act','Access','Enter the wider world (Act 3)',s.campaign.act>=3,'Enter the wider world before funding regional infrastructure.');
  if(d.id==='new_settlement')add('healthy-heart','Installed anatomy','A healthy local reserve heart or primary core',!!(site.core||site.organs.heart)&&site.health>=.8,'A new civic settlement needs a healthy reserve heart and the known water-service pattern.',{dependencyId:site.core?null:'heart',siteId:site.id});
  for(const id of d.requires||[])add(`knowledge:${id}`,'Knowledge',`Discover ${id}`,s.discoveries.includes(id),id==='continental'?'Discover Thought across a continent before growing multi-region living roads.':'A new civic settlement needs a healthy reserve heart and the known water-service pattern.',{dependencyId:id});
  add('controller','Access','Retain command of the proposed anatomy',!daughterAt(s,site),'A daughter controls the proposed anatomy. Her own command is required.');
  add('named-location','Access','Build at the named regional problem',!d.siteIds||d.siteIds.includes(site.id),'This intervention belongs to its named regional problem.');
  add('civic-consent','Commitment','The local civic institution consents',consent(s,site),'The local civic institution must consent; occupation does not authorize a shared service project.');
  add('partner','Commitment','An actual participating civic institution',!!partnerId&&!!s.campaign.factions[partnerId],'Choose an actual participating civic institution.');
  if(d.id==='new_settlement')add('population-consent','Commitment','An existing access treaty authorizes the source population route',!!territorialAccess(s,source)&&(s.campaign.factions[partnerId]?.relation??-100)>=20,'Scoped local works do not authorize moving residents to a new settlement. Retain the source civic access treaty.');
  if(d.id==='new_settlement')add('population','Support','Empty rooted ground and 25,000 uncommitted neighboring civic residents',!site.population&&!site.industry&&!site.owner&&!!source&&availableNatives(s,source)>=25000,'A new settlement requires empty rooted ground and 25,000 uncommitted neighboring civic residents.',{siteId:source?.id});
  const route=pathReason(s,path);add('corridor','Access',`A consenting, connected service corridor: ${path.filter(Boolean).map(id=>at(s,id)?.name||id).join(' → ')}`,!route||(d.id==='reconstruct'&&route.includes('too damaged')),route,{siteIds:path.filter(Boolean)});
  if(d.id==='reconstruct')add('damage','Work','Material infrastructure or ecological damage to repair',s.regionalDevelopment.regions[site.id]?.infrastructure<.95||s.regionalDevelopment.regions[site.id]?.ecology<.95,'This region has no material infrastructure or ecological damage to repair.');
  add('duplicate','Work','No duplicate funded undertaking here',!s.regionalDevelopment.projects.some(p=>living(p)&&p.kind===d.id&&p.siteId===site.id&&(d.id!=='reconstruct'||!complete(p))),'This region already has that funded undertaking.');
  add('construction-slot','Work','No other regional construction at this site',!s.regionalDevelopment.projects.some(p=>p.status==='building'&&p.siteId===site.id),'Finish or cancel this region’s already funded development first.');
  add('player-material','Material',`${d.playerCost} biomass from your reserve at ${site.name}`,site.biomass>=d.playerCost,`Your share needs ${d.playerCost} biomass from ${site.name}, the exact construction reserve.`,{actorId:'player',siteId:site.id});
  const fiscal=civicProjectAffordability(s,partnerId,{cost:d.partnerCost,upkeep:d.upkeep||0},api);
  add('partner-operation','Support','Existing earned income covers all current and proposed recurring obligations',!fiscal.actorId||fiscal.futureSurplus>=-1e-8,fiscal.reason,{actorId:partnerId});
  add('partner-material','Material',`${d.partnerCost} capital plus ${Math.ceil(fiscal.requiredReserve||0)} essential reserve in the civic treasury`,(s.campaign.factions[partnerId]?.biomass||0)>=d.partnerCost+(fiscal.requiredReserve||0),fiscal.reason||'Preserve the civic operating reserve after construction.',{actorId:partnerId});
  add('attention','Attention','One free attention for regional construction',api.allowAttentionOverextension?.(s)||!api.attention||!api.usedAttention||api.usedAttention(s)+1<=api.attention(s),'Regional construction needs one free attention.');
  return rows;
}
function startReason(s,d,offer,api={}){return startRequirements(s,d,offer,api).find(r=>!r.met)?.reason||'';}
// A bulk gift changes ownership before paying the ordinary civic share. Keep
// that transfer and construction atomic, so no waiting treasury can spend it.
function supportQuote(s,d,offer,api={}){
  const bank=s.campaign.factions[offer.partnerId];
  const fiscal=civicProjectAffordability(s,offer.partnerId,{cost:d.partnerCost,upkeep:d.upkeep||0},api);
  const amount=Math.max(0,d.partnerCost+(fiscal.requiredReserve||0)-(bank?.biomass||0)),total=d.playerCost+amount;
  const prerequisite=startRequirements(s,d,offer,api).find(r=>!r.met&&!['player-material','partner-material'].includes(r.id));
  const disabledReason=prerequisite?.reason||(!amount?'The civic contribution is already available.':bank.giftCooldown>0?`Another diplomatic delivery can leave in ${Math.ceil(bank.giftCooldown)} seconds.`:offer.site.biomass<total?`Keep ${total} biomass at ${offer.site.name} for your share and the civic gift.`:'');
  return {amount,total,disabledReason};
}

export function regionalProjectReason(s,p){
  const site=at(s,p.siteId);
  if(!living(p))return 'This regional commitment has ended.';
  if(!site?.owned||daughterAt(s,site))return 'The agreed living support site is no longer under the founding controller.';
  if(p.kind!=='new_settlement'&&site.owner!==p.partnerId||p.kind==='new_settlement'&&complete(p)&&site.owner!==p.partnerId)return 'The local civic authority changed; the original charter cannot be transferred silently.';
  if(p.kind==='new_settlement'&&!complete(p)){
    if(site.owner||site.population||site.industry)return 'The founding ground is no longer empty; resolve its new residents or authority before continuing.';
    if(!(site.core||site.organs.heart)||site.health<.8)return 'Restore the healthy reserve heart promised to the new settlement.';
    if(at(s,p.targetId)?.owner!==p.partnerId||availableNatives(s,at(s,p.targetId))<25000)return 'The named civic source no longer has the agreed 25,000 uncommitted residents.';
  }
  if((!territorialAccess(s,site)||s.campaign.factions[p.partnerId].relation<20)&&!(p.kind!=='new_settlement'&&(humanAgendaAccess(s,p.partnerId,site.id,'local-works')||civicPowersProvisionalAccess(s,p.partnerId,site.id,'local-works'))))return 'The participating institution has withdrawn the agreed access or trust.';
  const route=pathReason(s,p.path);return p.kind==='reconstruct'&&route.includes('too damaged')?'':route;
}
function effectAt(s,site,key,excludeDependency=null){return (s.regionalDevelopment?.projects||[]).filter(p=>p.status==='active'&&complete(p)&&p.arrears<1&&p.path.includes(site.id)&&(!excludeDependency||!p.path.includes(excludeDependency))&&!regionalProjectReason(s,p)).reduce((n,p)=>n+(def(p.kind)[key]||0)*(p.siteId===site.id?1:.65),0);}
function local(s,id){const site=at(s,id),r=s.regionalDevelopment?.regions[id];return {site,r,condition:r?clamp(r.infrastructure*.7+Math.min(r.ecology,hungerBiosphereEffects(s,site).regionalEcologyCeiling)*.3,.1,1):1};}
export function baseRegionalDevelopmentEffects(s,site){
  site=at(s,site);const r=s.regionalDevelopment?.regions[site?.id];
  if(!r||s.campaign.act<3)return {food:1,water:1,transport:1,industryMultiplier:1,regenMultiplier:1,habitableSpace:r?.housing||0,shortage:0};
  const granary=local(s,'granary'),salt=local(s,'saltfront'),meridian=local(s,'meridian');
  const granaryFood=clamp(.76*granary.condition+effectAt(s,granary.site,'food'),0,1.25);
  const saltWater=clamp(.68*salt.condition+effectAt(s,salt.site,'water'),0,1.25);
  const meridianTransport=clamp(.7*meridian.condition+effectAt(s,meridian.site,'transport'),0,1.25);
  const colony=(s.regionalDevelopment?.projects||[]).some(p=>p.kind==='new_settlement'&&p.siteId===site.id&&p.movedPopulation>0);
  // Shared upstream capacity already includes its paid corridor projects. Do
  // not add that same project again at a downstream consumer.
  const finite=regionalCampaignScale(s,site).scaled;
  const food=clamp((['granary','metropolis','meridian','foundry'].includes(site.id)?granaryFood:colony?.45:1)+(site.id==='granary'?0:effectAt(s,site,'food',finite&&['granary','metropolis','meridian','foundry'].includes(site.id)?'granary':null)),0,1.3);
  const shelterSupplied=site.id==='metropolis'&&s.campaign.city.status==='sheltered'&&(!regionalCampaignScale(s,site).scaled||site.owned&&!site.ruined&&site.health>=.6&&s.campaign.city.arrears===0&&s.campaign.city.serviceSeconds>0);
  const water=clamp(hungerServicesEffects(s,site).water+(site.id==='saltfront'?saltWater:site.id==='metropolis'&&s.campaign.act>=4?saltWater:site.id==='granary'?.86:colony?.4:1)+(site.id==='saltfront'?0:effectAt(s,site,'water',finite&&site.id==='metropolis'&&s.campaign.act>=4?'saltfront':null))+(shelterSupplied?.2:0),0,1.3);
  const transport=clamp((['meridian','metropolis','foundry','granary'].includes(site.id)&&s.campaign.act>=4?meridianTransport:1)+(site.id==='meridian'?0:effectAt(s,site,'transport',finite&&['meridian','metropolis','foundry','granary'].includes(site.id)&&s.campaign.act>=4?'meridian':null)),0,1.3);
  const condition=clamp(r.infrastructure*.7+Math.min(r.ecology,hungerBiosphereEffects(s,site).regionalEcologyCeiling)*.3,.1,1),habitableSpace=Math.floor(r.housing*hungerBiosphereEffects(s,site).nativeSupportMultiplier*clamp(r.infrastructure,.15,1)*Math.min(1,water+.15,food+.15));
  const space=site.population?Math.min(1,habitableSpace/site.population):1;
  const shortage=clamp(1-Math.min(food,water,space));
  return {food,water,transport,industryMultiplier:condition*Math.min(1,food+.15,water+.15,transport+.2),regenMultiplier:r.ecology*Math.min(1,water),habitableSpace,shortage};
}
/** Regional conditions own these multipliers once for every native consumer.
 * Living Planet reads the base quote to avoid feeding its own shortage back. */
export function regionalDevelopmentEffects(s,site){
  const t=at(s,site),base=baseRegionalDevelopmentEffects(s,t),planet=livingPlanetEffects(s,t,base);
  const unsuppliedFood=base.food*planet.foodMultiplier,food=Math.max(unsuppliedFood,planet.foodCoverageFloor||0),water=base.water*planet.waterMultiplier;
  // Only actually issued, unexpired provisions raise this floor. The ratios
  // change native support once without counting escrow as another production.
  const housingSupport=Math.min(1,food+.15,water+.15)/Math.min(1,unsuppliedFood+.15,water+.15);
  const industrySupport=Math.min(1,food+.15,water+.15,base.transport+.2)/Math.min(1,unsuppliedFood+.15,water+.15,base.transport+.2);
  const habitableSpace=Math.floor(base.habitableSpace*planet.habitableSpaceMultiplier*housingSupport);
  const space=t?.population?Math.min(1,habitableSpace/t.population):1;
  return {...base,food,water,habitableSpace,industryMultiplier:base.industryMultiplier*planet.industryMultiplier*industrySupport,shortage:clamp(1-Math.min(food,water,space))};
}

function finish(s,p,api){
  const d=def(p.kind),site=at(s,p.siteId),r=s.regionalDevelopment.regions[p.siteId];
  if(d.id==='new_settlement'){
    const source=at(s,p.targetId);if(availableNatives(s,source)<25000){p.reason='The named source no longer has 25,000 uncommitted willing residents.';p.progress=Math.max(0,p.duration-.25);return;}
    site.owner=p.partnerId;r.housing+=d.housing;
    const count=transferCivicPopulation(s,source.id,site.id,25000);
    if(count!==25000){site.owner=null;r.housing-=d.housing;p.progress=Math.max(0,p.duration-.25);p.reason='The voluntary population route is no longer available.';return;}
    p.movedPopulation=count;recordMigration(s,source.id,site.id,count,'A funded new settlement with its own civic charter.');
  }
  site.industry+=d.industry;r.ecology=clamp(r.ecology+d.ecology);if(d.id==='reconstruct'){r.infrastructure=clamp(r.infrastructure+.35);r.reconstructed+=.35;}
  p.status='active';p.completedAt=s.elapsed;p.reason='';note(s,api,`${d.name} opens at ${site.name}. Its paid capital, local service needs and civic rights remain in the world.`);
}
function recordMigration(s,fromId,toId,count,reason){const records=s.regionalDevelopment.migrations,previous=records.at(-1),pinned=earthPressureMigrationIds(s);if(previous&&!pinned.has(`${previous.fromId}:${previous.toId}:${previous.at}`)&&previous.fromId===fromId&&previous.toId===toId&&previous.reason===reason&&s.elapsed-previous.at<120){previous.count+=count;previous.at=s.elapsed;}else records.push({fromId,toId,count,reason,at:s.elapsed});if(records.length>300)trimUnreferencedHistory(records,300,pinned,r=>`${r.fromId}:${r.toId}:${r.at}`);}
function end(s,p,status,api){
  if(!living(p))return;
  const remaining=status==='destroyed'?0:1-p.progress/p.duration,site=at(s,p.siteId),bank=s.campaign.factions[p.partnerId];
  const playerRefund=site?.owned&&!daughterAt(s,site)?p.paid.player*remaining:0,institutionRefund=p.paid.institution*remaining;
  if(playerRefund){site.biomass+=playerRefund;s.stats.recovered+=playerRefund;}bank.biomass+=institutionRefund;bank.spent=Math.max(0,bank.spent-institutionRefund);
  p.paid.playerRefund=playerRefund;p.paid.institutionRefund=institutionRefund;s.stats.lost+=p.paid.player-playerRefund;bank.lost+=p.paid.institution-institutionRefund;
  p.status=status;p.reason=status==='destroyed'?'The supporting anatomy was lost; committed infrastructure is destroyed.':'The shared service charter was cancelled. People already moved retain their actual homes.';
  note(s,api,`${def(p.kind).name}: ${p.reason}`,'warning');
}
/** Read-only single-project quote; avoids rebuilding every regional projection. */
export function regionalDevelopmentActionQuote(s,payload={},api={}) {
  const base=def(payload.id);if(!base)return {ok:false,reason:'Choose a known regional intervention.'};
  const offer=projectOffer(s,base,at(s,payload.siteId||s.selectedSite),payload.sourceId);
  const d=regionalDevelopmentQuote(s,base,offer),requirements=startRequirements(s,d,offer,api),reason=requirements.find(r=>!r.met)?.reason||'';
  return {ok:!reason,reason,playerCost:d.playerCost,partnerCost:d.partnerCost,duration:d.duration,siteId:offer.site?.id,partnerId:offer.partnerId};
}
export function regionalDevelopmentAction(s,action,payload={},api={}){
  if(!action.startsWith('regional-development-'))return null;
  if(action==='regional-development-start'){
    let d=def(payload.id);if(!d)return bad('Choose a known regional intervention.');const offer=projectOffer(s,d,at(s,payload.siteId||s.selectedSite),payload.sourceId);d=regionalDevelopmentQuote(s,d,offer);
    const support=payload.amount!==undefined?supportQuote(s,d,offer,api):null;
    const reason=support?support.disabledReason:startReason(s,d,offer,api);if(reason)return bad(reason);
    if(support&&(!Number.isFinite(payload.amount)||payload.amount!==support.amount||payload.reserve!==support.total))return bad('The funding quote changed. Review the exact gift and total before funding.');
    const {site,source,partnerId,path}=offer;
    if(support){
      const bank=s.campaign.factions[partnerId];site.biomass-=support.amount;s.stats.spent+=support.amount;
      bank.biomass+=support.amount;bank.earned+=support.amount;bank.relation=Math.min(100,bank.relation+15);bank.giftCooldown=30;
    }
    site.biomass-=d.playerCost;s.stats.spent+=d.playerCost;const bank=s.campaign.factions[partnerId];bank.biomass-=d.partnerCost;bank.spent+=d.partnerCost;
    const p={...(support?{civicGift:support.amount}:{}),...(d.regionalTier!==undefined?{regionalTier:d.regionalTier}:{}),id:`regional-${++s.regionalDevelopment.serial}`,kind:d.id,siteId:site.id,targetId:source?.id||null,partnerId,path,status:'building',progress:0,duration:d.duration,paid:{player:d.playerCost,institution:d.partnerCost,playerRefund:0,institutionRefund:0},startedAt:s.elapsed,completedAt:null,serviceSeconds:0,arrears:0,upkeepPaid:0,movedPopulation:0,reason:''};
    s.regionalDevelopment.projects.push(p);note(s,api,`${d.name} is funded at ${site.name}: ${d.playerCost} local biomass and ${d.partnerCost} civic biomass.${support?` Your additional ${support.amount} biomass gift now belongs to the civic institution, including any later refund.`:''} ${d.description}`);return good();
  }
  if(action==='regional-development-cancel'){const p=s.regionalDevelopment.projects.find(p=>p.id===payload.id&&living(p));if(!p)return bad('Choose a continuing regional commitment.');end(s,p,'cancelled',api);return good();}
  return bad('Unknown regional development instruction.');
}
export function regionalDevelopmentTick(s,f,dt,api={}){
  if(s.campaign.act<3||s.ending)return;
  for(const p of s.regionalDevelopment.projects.filter(living)){
    const site=at(s,p.siteId);if(!site.owned){end(s,p,'destroyed',api);continue;}
    const reason=regionalProjectReason(s,p);
    if(!complete(p)){p.reason=reason||f.regionalDevelopmentRates?.[p.id]?.reason||'';if(!p.reason){p.progress=Math.min(p.duration,p.progress+(f.regionalDevelopmentRates?.[p.id]?.rate||0)*dt);if(complete(p))finish(s,p,api);}continue;}
    const d=regionalDevelopmentProjectTerms(p),bank=s.campaign.factions[p.partnerId],due=d.upkeep*dt;
    const serviced=!reason&&(f.siteRates[site.id]?.service||0)>=.999&&site.health>=.6&&bank.biomass+1e-8>=due;
    if(serviced){bank.biomass-=due;bank.spent+=due;p.upkeepPaid+=due;p.arrears=0;p.serviceSeconds+=dt;p.status='active';p.reason='';}
    else{p.arrears+=dt;p.serviceSeconds=0;p.status='suspended';p.reason=reason||'Restore local energy, healthy supporting anatomy and the civic upkeep reserve.';}
  }
  for(const site of s.sites.filter(x=>s.regionalDevelopment.regions[x.id]&&(x.act||1)<=s.campaign.act)){
    const r=s.regionalDevelopment.regions[site.id],attack=(s.forces?.operations||[]).some(o=>o.kind!=='defend'&&o.targetId===site.id&&o.status==='fighting');
    const extraction=site.owned&&s.campaign.policies.feed==='consume'&&(f.siteRates[site.id]?.gather||0)>site.regen;
    if(attack){const damage=.0003*dt;r.infrastructure=clamp(r.infrastructure-damage,.05,1);r.damage+=damage;}
    if(extraction)r.ecology=clamp(r.ecology-.00008*dt,.05,1);
    else if(site.feedstock<(earthMetadata.earthSiteOperationalBaseline?.(s,site.id)?.feedstock||DEFINITIONS.find(d=>d.id===site.id)?.feedstock||1)*.1)r.ecology=clamp(r.ecology-.000015*dt,.05,1);
    const effect=regionalDevelopmentEffects(s,site);
    if(effect.food>=.999&&effect.water>=.999&&site.population>0&&effect.habitableSpace>site.population&&s.regionalDevelopment.projects.some(p=>p.siteId===site.id&&p.status==='active'&&p.serviceSeconds>=120)){r.growthCredit+=site.population*.000001*dt;const born=Math.min(Math.floor(r.growthCredit),effect.habitableSpace-site.population);if(born){site.population+=born;r.growthCredit=Math.min(.999999,r.growthCredit-born);r.births+=born;if(site.id==='metropolis')s.campaign.city.population=site.population;}}
    r.shortage=effect.shortage;r.displaced=Math.max(0,site.population-effect.habitableSpace);
    if(site.population&&r.shortage>.12){r.migrationClock+=dt;if(r.migrationClock>=60){
      r.migrationClock%=60;
      const destination=site.neighbors.map(id=>at(s,id)).filter(x=>x&&x.owner===site.owner&&x.population&&!daughterAt(s,x)&&x.administration!=='rule'&&regionalDevelopmentEffects(s,x).shortage<r.shortage-.05).sort((a,b)=>regionalDevelopmentEffects(s,b).habitableSpace-b.population-(regionalDevelopmentEffects(s,a).habitableSpace-a.population))[0];
      if(destination){const room=Math.max(0,regionalDevelopmentEffects(s,destination).habitableSpace-destination.population),requested=Math.min(room,Math.ceil(site.population*r.shortage*.004)),moved=transferCivicPopulation(s,site.id,destination.id,requested,{includeCohorts:true});if(moved)recordMigration(s,site.id,destination.id,moved,attack?'Residents leave located war damage.':'Residents seek functioning food, water and habitable space.');}
    }}else r.migrationClock=Math.max(0,r.migrationClock-dt);
  }
}
export function regionalDevelopmentLostSite(s,siteId,api={}){for(const p of s.regionalDevelopment?.projects||[])if(p.siteId===siteId&&living(p))end(s,p,'destroyed',api);const r=s.regionalDevelopment?.regions[siteId];if(r){r.infrastructure=clamp(r.infrastructure-.3,.05,1);r.damage+=.3;}}
export function regionalDevelopmentView(s,api={},f={}){
  const selected=at(s,s.selectedSite),regions=s.sites.filter(x=>x.discovered&&s.regionalDevelopment?.regions[x.id]&&(x.act||1)<=s.campaign.act).map(site=>({siteId:site.id,name:site.name,population:site.population,industry:site.industry,...s.regionalDevelopment.regions[site.id],...regionalDevelopmentEffects(s,site)}));
  const projects=(s.regionalDevelopment?.projects||[]).filter(p=>at(s,p.siteId)?.discovered).map(p=>({...structuredClone(p),name:def(p.kind).name,siteName:at(s,p.siteId).name,targetName:at(s,p.targetId)?.name||null,partnerName:BLOCS.find(b=>b.id===p.partnerId)?.name,serviceEnergy:regionalDevelopmentProjectTerms(p).serviceEnergy,upkeep:regionalDevelopmentProjectTerms(p).upkeep,scaleDescription:regionalDevelopmentProjectTerms(p).scaleDescription||'',workRate:f.regionalDevelopmentRates?.[p.id]?.rate||0,reason:regionalProjectReason(s,p)||p.reason,qualified:p.status==='active'&&complete(p)&&p.serviceSeconds>=120&&!regionalProjectReason(s,p)&&p.arrears===0}));
  const connections=projects.filter(p=>living(p)&&p.path.length>1).flatMap(p=>p.path.slice(1).map((toId,i)=>({projectId:p.id,name:p.name,fromId:p.path[i],toId,status:p.status==='building'?'building':p.status==='active'&&!p.reason?'operating':'interrupted',reason:p.reason,progress:p.progress/p.duration})));
  for(const site of s.sites.filter(x=>x.discovered&&x.owned&&(x.structures||[]).some(z=>z.id==='living_transit'||z.id==='thinking_network')))for(const id of site.neighbors){const neighbor=at(s,id);if(!neighbor?.discovered||!neighbor.owned)continue;const reason=pathReason(s,[site.id,id]);connections.push({projectId:`anatomy-${site.id}`,name:site.structures.some(z=>z.id==='living_transit')?'Living transit anatomy':'Continental thinking network',fromId:site.id,toId:id,status:reason||((f.siteRates?.[site.id]?.maintenanceFactor??1)<.999)?'interrupted':'operating',reason,progress:1});}
  const options=selected&&s.regionalDevelopment?.regions[selected.id]?REGIONAL_PROJECTS.filter(d=>!d.siteIds||d.siteIds.includes(selected.id)).map(base=>{const offer=projectOffer(s,base,selected),d=regionalDevelopmentQuote(s,base,offer),requirements=startRequirements(s,d,offer,api);return {...d,siteId:selected.id,siteName:selected.name,sourceId:offer.source?.id||null,sourceName:offer.source?.name||null,partnerId:offer.partnerId,support:supportQuote(s,d,offer,api),path:offer.path.filter(Boolean),pathNames:offer.path.filter(Boolean).map(id=>at(s,id)?.name),requirements,disabledReason:requirements.find(r=>!r.met)?.reason||''};}):[];
  return {regions,selected:regions.find(x=>x.siteId===selected?.id)||null,projects,connections,options,migrations:structuredClone((s.regionalDevelopment?.migrations||[]).filter(m=>at(s,m.fromId)?.discovered&&at(s,m.toId)?.discovered)),reciprocalProjects:projects.filter(p=>p.qualified&&p.path.length>1)};
}
export function restoreRegionalDevelopment(raw,s){
  if(raw===undefined)return createRegionalDevelopment(s);
  const fail=()=>{throw new Error('The regional development memory is malformed.');};
  const shape=(x,keys)=>{if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).length!==keys.length||keys.some(k=>!Object.hasOwn(x,k)))fail();};
  const num=(x,lo=0,hi=1e12)=>{if(!Number.isFinite(x)||x<lo||x>hi)fail();return x;};
  const integer=(x,lo=0,hi=1e12)=>{num(x,lo,hi);if(!Number.isSafeInteger(x))fail();return x;};
  const result=createRegionalDevelopment(s);shape(raw,Object.keys(result));if(raw.version!==1)fail();result.serial=integer(raw.serial,0,1e9);shape(raw.regions,Object.keys(result.regions));
  for(const [id,r]of Object.entries(raw.regions)){shape(r,Object.keys(result.regions[id]));result.regions[id]={ecology:num(r.ecology,.05,1),infrastructure:num(r.infrastructure,.05,1),housing:integer(r.housing,0,1e10),shortage:num(r.shortage,0,1),displaced:integer(r.displaced,0,1e10),migrationClock:num(r.migrationClock,0,60),damage:num(r.damage),reconstructed:num(r.reconstructed),growthCredit:num(r.growthCredit,0,1),births:integer(r.births,0,1e10)};}
  if(!Array.isArray(raw.projects)||raw.projects.length>5000||!Array.isArray(raw.migrations)||raw.migrations.length>960)fail();const ids=new Set();
  result.projects=raw.projects.map(p=>{
    shape(p,['id','kind','siteId','targetId','partnerId','path','status','progress','duration','paid','startedAt','completedAt','serviceSeconds','arrears','upkeepPaid','movedPopulation','reason',...(Object.hasOwn(p,'regionalTier')?['regionalTier']:[]),...(Object.hasOwn(p,'civicGift')?['civicGift']:[])]);if(Object.hasOwn(p,'regionalTier')){integer(p.regionalTier,1,448);if(p.kind==='new_settlement')fail();}const d=regionalDevelopmentProjectTerms(p),site=at(s,p.siteId),source=at(s,p.targetId);
    if(!d||!site||!result.regions[site.id]||!/^regional-[1-9]\d*$/.test(p.id)||+p.id.slice(9)>result.serial||ids.has(p.id)||!s.campaign.factions[p.partnerId]||!['building','active','suspended','cancelled','destroyed'].includes(p.status)||p.duration!==d.duration||d.siteIds&&!d.siteIds.includes(p.siteId)||d.id==='new_settlement'!==!!p.targetId||p.targetId&&!source)fail();ids.add(p.id);
    const expected=selectedPath(d,site,source);if(!Array.isArray(p.path)||JSON.stringify(p.path)!==JSON.stringify(expected))fail();shape(p.paid,['player','institution','playerRefund','institutionRefund']);if(p.paid.player!==d.playerCost||p.paid.institution!==d.partnerCost)fail();if(Object.hasOwn(p,'civicGift')){num(p.civicGift,Number.MIN_VALUE,d.partnerCost);}
    const progress=num(p.progress,0,d.duration);if(['active','suspended'].includes(p.status)&&progress!==d.duration||p.status==='building'&&p.completedAt!==null)fail();
    for(const [key,amount]of [['playerRefund',d.playerCost],['institutionRefund',d.partnerCost]]){num(p.paid[key],0,amount*(1-progress/d.duration)+1e-7);if(living(p)&&p.paid[key])fail();}
    num(p.startedAt,0,s.elapsed);if(p.completedAt!==null)num(p.completedAt,p.startedAt,s.elapsed);num(p.serviceSeconds,0,s.elapsed);num(p.arrears,0,s.elapsed);num(p.upkeepPaid);integer(p.movedPopulation,0,d.id==='new_settlement'?25000:0);if(d.id==='new_settlement'&&p.movedPopulation!==(progress===d.duration?25000:0))fail();if(typeof p.reason!=='string'||p.reason.length>1000)fail();
    return structuredClone(p);
  });
  for(const definition of DEFINITIONS){const d=earthSiteDefinition(definition,s);const expected=(d.id==='city'&&s.earthScenario==='legacy'?20700:blank(d).housing)+result.projects.filter(p=>p.siteId===d.id&&p.kind==='new_settlement'&&p.movedPopulation===25000).length*25000;if(result.regions[d.id].housing!==expected)fail();}
  result.migrations=raw.migrations.map(m=>{shape(m,['fromId','toId','count','reason','at']);if(!result.regions[m.fromId]||!result.regions[m.toId]||!at(s,m.fromId).neighbors.includes(m.toId)||typeof m.reason!=='string'||m.reason.length>1000)fail();integer(m.count,1,1e10);num(m.at,0,s.elapsed);return {...m};});
  return result;
}
