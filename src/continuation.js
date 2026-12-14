import {distributedBodyOperatingCount} from './distributed-body.js';
import { daughterAt } from './governance.js';
import { operationalIndependence } from './operational-independence.js';

// A landing is not proof of an independent metabolism. Only completed economic
// steps can advance this observation; imported reserves never count as output.
export const COMMISSION_DURATION=240;
export const COMMISSION_PRODUCTION=120;
export function createCommissioning(){return {version:1,records:{}};}
const blank=()=>({progress:0,produced:0,qualifiedAt:null});
export function resetCommissioning(s,siteId){
  if(s.late?.commissioning?.records[siteId])s.late.commissioning.records[siteId]=blank();
}
export function commissioningView(s,site,f){
  const record=s.late.commissioning.records[site?.id]||blank(),r=f?.siteRates?.[site?.id];
  const imports=(r?.importRate||0)+(f?.treatyTransfers||[]).filter(t=>t.to===site?.id).reduce((n,t)=>n+t.amount,0)+(f?.controlledIncome?.[site?.id]||0)+(f?.homeId===site?.id?f.pactIncome||0:0);
  // Native local production already deducts every paid upkeep obligation,
  // including civic and political service; external income is separate.
  const viability=operationalIndependence(s,site,f),net=viability.operatingSurplus;
  const own=site?.owned&&site.act===5&&!daughterAt(s,site)&&site.owner!=='sibling'&&!f?.authorityReasons?.[site.id];
  const req=(id,label,value,required,unit='')=>({id,label,value,required,unit,met:value+1e-8>=required});
  const requirements=[
    req('home','A stellar home under your command',own&&(site.core||site.organs.heart||site.organs.stellar_heart)?1:0,1),
    req('health','Healthy living anatomy',site?.health||0,.9,'fraction'),
    req('cognition','Local nerve chambers',site?(distributedBodyOperatingCount(s,site,'cortex')+distributedBodyOperatingCount(s,site,'deepcortex')+distributedBodyOperatingCount(s,site,'archive')+site.organs.stellar_heart):0,1),
    req('nursery','Local growth chambers',site?(['nursery','mobile_nursery','void_nursery'].reduce((n,id)=>n+distributedBodyOperatingCount(s,site,id),0)):0,1),
    req('reserve','Local biomass reserve',Math.min(site?.biomass||0,r?.openingBiomass??site?.biomass??0),120,'biomass'),
    req('maintenance','Maintenance, fuel, and obligations supplied',r&&r.maintenanceDeficit<=1e-8&&r.fuelFactor>=.999999&&r.service>=.999999?1:0,1),
    req('yield','Earned operating surplus after essential costs',net,.25,'biomass/s'),
  ];
  const failed=requirements.find(q=>!q.met),qualified=!failed&&record.progress>=COMMISSION_DURATION&&record.produced+1e-8>=COMMISSION_PRODUCTION;
  const reason=failed?`${failed.label} is required.`:record.progress<COMMISSION_DURATION?`Observe this body for ${Math.ceil(COMMISSION_DURATION-record.progress)} more seconds of viable operation. Ordinary trade and gifts do not cancel sovereignty.`:record.produced<COMMISSION_PRODUCTION?`Produce ${Math.ceil(COMMISSION_PRODUCTION-record.produced)} more earned operating surplus; gifts do not count.`:'';
  return {siteId:site?.id||null,siteName:site?.name||'No stellar home',progress:record.progress,duration:COMMISSION_DURATION,produced:record.produced,productionRequired:COMMISSION_PRODUCTION,qualified,qualifiedAt:record.qualifiedAt,reason,requirements,rates:{gather:r?.gather||0,maintenance:r?.maintenance||0,energySupply:r?.supply||0,energyDemand:r?.demand||0,biomassRate:net,imports,...viability}};
}
export function commissioningTick(s,f,dt,api){
  for(const site of s.sites.filter(x=>x.act===5)){
    const status=commissioningView(s,site,f);
    if(status.requirements.some(r=>!r.met)){resetCommissioning(s,site.id);continue;}
    const record=s.late.commissioning.records[site.id]??=blank();
    record.progress=Math.min(COMMISSION_DURATION,record.progress+dt);
    record.produced=Math.min(COMMISSION_PRODUCTION,record.produced+Math.max(0,status.rates.biomassRate)*dt);
    if(record.qualifiedAt===null&&record.progress>=COMMISSION_DURATION&&record.produced+1e-8>=COMMISSION_PRODUCTION){
      record.qualifiedAt=s.elapsed;
      api.note(s,`${site.name} sustains its own body: four minutes of supplied maintenance and at least 120 net biomass earned through local production or funded service contracts. This proof remains valid only while the body can operate.`,'story');
    }
  }
}
export function restoreCommissioning(raw,s,legacy=false){
  if(legacy)return createCommissioning();
  const fail=()=>{throw new Error('Invalid offworld metabolism record.');};
  const shape=(o,keys)=>{if(!o||typeof o!=='object'||Array.isArray(o)||Object.keys(o).length!==keys.length||keys.some(k=>!Object.hasOwn(o,k)))fail();};
  const num=(n,max)=>{if(typeof n!=='number'||!Number.isFinite(n)||n<0||n>max)fail();return n;};
  shape(raw,['version','records']);if(raw.version!==1||!raw.records||typeof raw.records!=='object'||Array.isArray(raw.records)||![Object.prototype,null].includes(Object.getPrototypeOf(raw.records)))fail();
  const result=createCommissioning();
  for(const [id,r] of Object.entries(raw.records)){
    if(!s.sites.some(site=>site.id===id&&site.act===5))fail();shape(r,['progress','produced','qualifiedAt']);
    const progress=num(r.progress,Math.min(COMMISSION_DURATION,s.elapsed)),produced=num(r.produced,COMMISSION_PRODUCTION),qualifiedAt=r.qualifiedAt===null?null:num(r.qualifiedAt,s.elapsed);
    if(progress===0&&produced!==0||qualifiedAt!==null&&(progress!==COMMISSION_DURATION||produced+1e-8<COMMISSION_PRODUCTION||qualifiedAt<COMMISSION_DURATION)||qualifiedAt===null&&progress===COMMISSION_DURATION&&produced>=COMMISSION_PRODUCTION)fail();
    result.records[id]={progress,produced,qualifiedAt};
  }
  return result;
}
