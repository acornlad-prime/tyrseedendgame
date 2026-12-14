import { daughterAt, territorialAccess } from './governance.js';
import {EARTH_CENSUS_PROFILE} from './earth-setting.js';
import {LIVING_PLANET_TERMS} from './living-planet-content.js';

// Fictional planning allowance for a compressed ecological cycle, not a
// biological requirement. A measured district filter is not a regional utility.
export const HUNGER_WATER_TERMS=Object.freeze({cycleSeconds:LIVING_PLANET_TERMS.daySeconds,m3PerResidentCycle:.05,maxCoverage:.15});
const finiteWater=s=>s.earthCensusProfile===EARTH_CENSUS_PROFILE;
export function hungerWaterCapacity(s,site){
  const t=typeof site==='string'?s.sites?.find(x=>x.id===site):site;
  const volumePerCycle=5*HUNGER_WATER_TERMS.cycleSeconds,residentEquivalentCapacity=volumePerCycle/HUNGER_WATER_TERMS.m3PerResidentCycle;
  const coverage=finiteWater(s)?(t?.population>0?Math.min(HUNGER_WATER_TERMS.maxCoverage,residentEquivalentCapacity/t.population):0):HUNGER_WATER_TERMS.maxCoverage;
  return {finite:finiteWater(s),volumePerCycle,residentEquivalentCapacity,coverage,supportedResidentEquivalents:Math.min(Math.max(0,t?.population||0)*coverage,residentEquivalentCapacity)};
}

export const HUNGER_SERVICES = Object.freeze([
  {id:'carbon',name:'Grow a carbon-storing grove',cost:180,duration:120,energy:3,attention:1,service:3,upkeep:.04,rate:.5,unit:'tonnes of CO₂ stored',description:'Use sunlight and supplied energy to bind atmospheric carbon into durable underground tissue. The carbon stays here; it is not spendable biomass. Destroying the grove releases its stored carbon.'},
  {id:'remediation',name:'Contain an industrial legacy',cost:140,duration:100,energy:2,attention:1,service:2,upkeep:.035,rate:.4,unit:'tonnes of contaminated material contained',description:'Separate and immobilize contaminants in sealed tissue. The finite waste remains in monitored storage; it does not vanish or become food. Losing the site can release it again.'},
  {id:'water',name:'Grow public water-treatment tissue',cost:110,duration:80,energy:2,attention:1,service:2,upkeep:.025,rate:5,unit:'m³ of water treated',description:'Maintain filtration for the local community. Clean water supports existing homes and industry; it does not create residents or a new material reserve.'},
]);
const at=(s,id)=>s.sites.find(x=>x.id===(typeof id==='string'?id:id?.id));
const def=id=>HUNGER_SERVICES.find(x=>x.id===id);
const live=j=>['building','active','suspended'].includes(j.status);
const num=(n,min=0,max=1e12)=>Number.isFinite(n)&&n>=min&&n<=max;
const good=()=>({ok:true}),bad=message=>({ok:false,message});
const clamp=n=>Math.max(0,Math.min(1,n));
export function createHungerServices(s){return{version:1,serial:0,lastTickAt:s.elapsed||0,jobs:[]};}
function physical(s,j){const t=at(s,j.siteId);return !t?.owned||t.ruined||daughterAt(s,t)||(t.owner||null)!==j.ownerAtStart;}
function permission(s,t){
  if(!t?.owned||!t.discovered||t.ruined)return 'Establish a living root at this place.';
  if(daughterAt(s,t)||t.owner==='sibling')return 'This body belongs to another mind.';
  if(t.owner&&s.campaign.factions[t.owner]&&t.administration!=='rule'&&!territorialAccess(s,t))return 'Agree access with the local government first.';
  return '';
}
export function hungerServicesWork(s){return(s.hungerServices?.jobs||[]).filter(j=>j.status==='building');}
export function hungerServicesWorkReason(s,j){return !live(j)||physical(s,j)?'The project no longer has its original supporting body.':permission(s,at(s,j.siteId));}
export function hungerServicesBiomassDemand(s,t){return(s.hungerServices?.jobs||[]).filter(j=>j.siteId===(t.id||t)&&live(j)&&j.status!=='building'&&!hungerServicesWorkReason(s,j)).reduce((n,j)=>n+def(j.kind).upkeep,0);}
export function hungerServicesServiceDemand(s,t){return(s.hungerServices?.jobs||[]).filter(j=>j.siteId===(t.id||t)&&live(j)&&j.status!=='building'&&!hungerServicesWorkReason(s,j)).reduce((n,j)=>n+def(j.kind).service,0);}
export function hungerServicesSpaceReserved(s,t){return(s.hungerServices?.jobs||[]).filter(j=>j.siteId===(t.id||t)&&live(j)).length*6;}
function offerReason(s,d,t,api){
  if(s.ending)return 'This life has ended.';if(s.event)return 'Answer the current moment first.';
  if(!d)return 'Choose a named public service.';
  if(s.campaign.act<2)return 'Establish your second root before undertaking public environmental work.';
  const why=permission(s,t);if(why)return why;
  if((t.act||1)>=5)return 'These environmental services are for Earth.';
  if(s.hungerServices.jobs.length>=90)return 'The service record is full.';
  if(s.hungerServices.jobs.some(j=>j.siteId===t.id&&j.kind===d.id&&live(j)))return 'This service already exists here.';
  if(d.id==='water'&&!(t.population>0))return 'A public water service needs an inhabited community.';
  if(d.id==='remediation'&&!(t.industry>0||['quarry','foundry','saltfront','meridian','metropolis'].includes(t.id)))return 'No industrial contamination has been identified here.';
  if(t.biomass<d.cost)return `Keep ${d.cost} biomass at ${t.name} to grow this service.`;
  if(!api.frontierSpaceReason)return 'The shared terrain planner is unavailable.';
  return api.frontierSpaceReason(s,t,6)||'';
}
export function hungerServicesAction(s,action,p={},api={}){
  if(!action.startsWith('life-hunger-service-'))return null;
  if(!s.hungerServices)return bad('The service record is unavailable.');
  if(s.ending||s.event)return bad('Resolve the current moment before changing a service.');
  if(action==='life-hunger-service-build'){
    const d=def(p.kind),t=at(s,p.siteId||s.selectedSite),why=offerReason(s,d,t,api);if(why)return bad(why);
    t.biomass-=d.cost;s.stats.spent+=d.cost;
    // This is an explicit surveyed scenario burden, shared by later projects at this place.
    const prior=s.hungerServices.jobs.filter(j=>j.siteId===t.id&&j.kind==='remediation');
    const totalBurden=prior.length?prior[0].burden:Math.max(100,(t.industry||0)*50);
    s.hungerServices.jobs.push({id:`hunger-service-${++s.hungerServices.serial}`,kind:d.id,siteId:t.id,ownerAtStart:t.owner||null,status:'building',cost:d.cost,duration:d.duration,energy:d.energy,attention:d.attention,progress:0,startedAt:s.elapsed,completedAt:null,endedAt:null,paidUpkeep:0,serviceSeconds:0,processed:0,released:0,burden:d.id==='remediation'?totalBurden:0,refund:0,reason:''});
    api.note?.(s,`${t.name}: ${d.name}. ${d.cost} biomass paid locally.`,'story');return good();
  }
  const j=s.hungerServices.jobs.find(j=>j.id===p.id);if(!j||!live(j))return bad('Choose an existing service.');
  const why=hungerServicesWorkReason(s,j);if(why)return bad(why);
  if(action!=='life-hunger-service-end')return bad('Choose an available service action.');
  if(j.processed>0&&p.confirm!==true)return bad('Confirm ending this service; its stored carbon or contaminants will be released.');
  j.refund=j.status==='building'?j.cost*(1-j.progress/j.duration):0;
  at(s,j.siteId).biomass+=j.refund;s.stats.recovered+=j.refund;s.stats.lost+=j.cost-j.refund;
  j.status='ended';j.endedAt=s.elapsed;j.released=j.kind==='water'?0:j.processed;
  api.note?.(s,`${at(s,j.siteId).name}: the service ends. ${j.refund.toFixed(1)} unfinished biomass returns locally; old work stays in the record.`,'story');return good();
}
export function hungerServicesTick(s,f,dt,api={}){
  const m=s.hungerServices;if(!m||s.ending||!(dt>0))return;dt=Math.min(dt,Math.max(0,s.elapsed-m.lastTickAt));if(!dt)return;m.lastTickAt=s.elapsed;
  const paid=new Map(s.sites.map(t=>[t.id,(f.siteRates?.[t.id]?.hungerServicesUpkeep||0)*dt]));
  for(const j of m.jobs.filter(live)){
    const d=def(j.kind),t=at(s,j.siteId);
    if(physical(s,j)){j.status='lost';j.endedAt=s.elapsed;j.released=j.kind==='water'?0:j.processed;s.stats.lost+=j.cost;api.note?.(s,`${t?.name||'The site'} loses its ${d.name.toLowerCase()} service. Stored carbon or contaminants are no longer contained.`,'warning');continue;}
    const why=hungerServicesWorkReason(s,j);
    if(j.status==='building'){
      const rate=f.hungerServicesRates?.[j.id];j.reason=why||rate?.reason||'';
      if(!why&&rate)j.progress=Math.min(j.duration,j.progress+dt*clamp(rate.rate));
      if(j.progress>=j.duration){j.status='suspended';j.completedAt=s.elapsed;j.reason='Waiting for funded upkeep and service power.';}continue;
    }
    const amount=Math.min(paid.get(j.siteId)||0,d.upkeep*dt);paid.set(j.siteId,(paid.get(j.siteId)||0)-amount);j.paidUpkeep+=amount;
    const rate=f.siteRates?.[j.siteId];j.reason=why||(amount+1e-8<d.upkeep*dt?'Restore local biomass for upkeep.':(rate?.maintenanceFactor||0)<.999||(rate?.service||0)<.999?'Restore the supporting body and service power.':'');
    j.status=j.reason?'suspended':'active';if(j.reason)continue;
    j.serviceSeconds+=dt;
    const contained=m.jobs.filter(k=>k.siteId===j.siteId&&k.kind==='remediation').reduce((n,k)=>n+k.processed-k.released,0);
    const quantity=d.id==='remediation'?Math.min(d.rate*dt,Math.max(0,j.burden-contained)):d.rate*dt;
    j.processed+=quantity;
  }
}
export function hungerServicesEffects(s,t){
  const jobs=(s.hungerServices?.jobs||[]).filter(j=>j.siteId===(t.id||t)&&j.status==='active'&&!physical(s,j));
  const remediation=jobs.filter(j=>j.kind==='remediation').reduce((n,j)=>n+(j.burden?(j.processed-j.released)/j.burden:0),0);
  return {water:jobs.some(j=>j.kind==='water'&&!hungerServicesWorkReason(s,j))?hungerWaterCapacity(s,typeof t==='string'?at(s,t):t).coverage:0,nativeRecovery:Math.min(.00004,remediation*.00004),carbonStored:jobs.filter(j=>j.kind==='carbon').reduce((n,j)=>n+j.processed-j.released,0)};
}
export function hungerServicesView(s,api={}){
  const t=at(s,s.selectedSite);return{visible:s.campaign.act>=2,siteName:t?.name,offers:HUNGER_SERVICES.map(d=>({...d,siteId:t?.id,...(d.id==='water'?{waterCapacity:hungerWaterCapacity(s,t)}:{}),disabledReason:offerReason(s,d,t,api)})),jobs:(s.hungerServices?.jobs||[]).map(j=>({...j,name:def(j.kind).name,unit:def(j.kind).unit,siteName:at(s,j.siteId)?.name,...(j.kind==='water'?{waterCapacity:hungerWaterCapacity(s,at(s,j.siteId)),waterCoverage:j.status==='active'&&!hungerServicesWorkReason(s,j)?hungerWaterCapacity(s,at(s,j.siteId)).coverage:0}:{}),upkeep:def(j.kind).upkeep,service:def(j.kind).service}))};
}
export function hungerServicesHistory(s){return(s.hungerServices?.jobs||[]).filter(j=>j.processed>0).map(j=>`${at(s,j.siteId)?.name}: ${def(j.kind).name}; ${j.processed.toFixed(1)} ${def(j.kind).unit}${j.released?`, ${j.released.toFixed(1)} released after service loss`:''}.`);}
export function restoreHungerServices(raw,s,legacy=false){
  if(legacy)return createHungerServices(s);const fail=()=>{throw new Error('Environmental service memory is malformed.');};
  if(!raw||raw.version!==1||!Number.isInteger(raw.serial)||raw.serial<0||!Array.isArray(raw.jobs)||raw.jobs.length>90||!num(raw.lastTickAt,0,s.elapsed))fail();
  const expected=['id','kind','siteId','ownerAtStart','status','cost','duration','energy','attention','progress','startedAt','completedAt','endedAt','paidUpkeep','serviceSeconds','processed','released','burden','refund','reason'].sort().join();const ids=new Set(),liveKeys=new Set();
  for(const j of raw.jobs){const d=def(j.kind),id=Number(j.id?.match(/^hunger-service-(\d+)$/)?.[1]);if(!d||!at(s,j.siteId)||!id||id>raw.serial||ids.has(id)||Object.keys(j).sort().join()!==expected)fail();ids.add(id);
    if(!['building','active','suspended','ended','lost'].includes(j.status)||j.cost!==d.cost||j.duration!==d.duration||j.energy!==d.energy||j.attention!==d.attention||!num(j.progress,0,j.duration)||!num(j.startedAt,0,s.elapsed)||j.progress>s.elapsed-j.startedAt+1e-7||typeof j.reason!=='string'||j.reason.length>600)fail();
    for(const key of ['paidUpkeep','serviceSeconds','processed','released','burden','refund'])if(!num(j[key]))fail();
    if(j.refund>j.cost||j.released>j.processed||j.processed>j.serviceSeconds*d.rate+1e-6||j.paidUpkeep+1e-6<j.serviceSeconds*d.upkeep||j.serviceSeconds>s.elapsed-j.startedAt+1e-6)fail();
    if(j.kind!=='remediation'&&j.burden!==0||j.kind==='water'&&j.released!==0)fail();
    if(j.ownerAtStart!==null&&!s.campaign.factions[j.ownerAtStart])fail();
    for(const key of ['completedAt','endedAt'])if(j[key]!==null&&!num(j[key],j.startedAt,s.elapsed))fail();
    if(j.status==='building'&&(j.completedAt!==null||j.processed>0||j.progress>=j.duration)||['active','suspended'].includes(j.status)&&(j.progress!==j.duration||j.completedAt===null)||live(j)&&j.endedAt!==null||!live(j)&&j.endedAt===null)fail();
    if(live(j)){const k=j.siteId+':'+j.kind;if(liveKeys.has(k))fail();liveKeys.add(k);}
  }
  return structuredClone(raw);
}
