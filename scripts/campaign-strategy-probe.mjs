// Authored native module-boundary comparison, NOT an earned campaign or pacing run.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createGame} from '../src/engine.js';
import {addGroup} from '../src/forces.js';
import {createHungerDomains,hungerDomainsAction,hungerDomainsTick,hungerDomainsBiomassDemand,hungerDomainsView,restoreHungerDomains} from '../src/hunger-domains.js';
import {createHungerBiosphere} from '../src/hunger-biosphere.js';
import {earthSiteForState} from '../src/earth-setting.js';
import {dominionIndustry} from '../src/dominion.js';
import {campaignGeography} from '../src/campaign-strategy.js';
import {swarmRaidEconomics} from '../src/swarm-raids.js';
const api={frontierSpaceReason:()=>'',hungerMarineAccess:()=>({passage:true})};
function compare(siteId,domainId,mode,staffed=true){
 const s=createGame();s.campaign.act=4;s.event=null;s.discoveries.push('planetary_metabolism','language');s.selectedSite=siteId;
 const t=s.sites.find(t=>t.id===siteId);Object.assign(t,{owned:true,discovered:true,ruined:false,health:1,biomass:100000,administration:'rule',industry:12,population:staffed?earthSiteForState(s,siteId).population:0});
 s.hungerDomains=createHungerDomains(s);s.hungerBiosphere=createHungerBiosphere(s);
 const group=addGroup(s,{formId:'warden',siteId,capital:Array(80).fill(40),biomass:1000}),out=[];
 for(let stage=0;stage<6;stage++){
  const offer=hungerDomainsView(s,api).domains.find(d=>d.id===domainId).offers.find(o=>o.id===mode),bank=t.biomass,begin=s.elapsed;
  const result=hungerDomainsAction(s,'life-hunger-domain-start',{domainId,mode,siteId,groupIds:[group.id],fraction:offer.fraction,confirm:true},api);if(!result.ok)throw new Error(result.message);
  const j=s.hungerDomains.jobs.at(-1);
  for(let tick=0;tick<30000&&j.status!=='completed';tick++){
   s.elapsed++;const demand=hungerDomainsBiomassDemand(s,t),paid=Math.min(t.biomass,demand);t.biomass-=paid;
   hungerDomainsTick(s,{siteRates:{[siteId]:{hungerDomainsUpkeep:paid,maintenanceFactor:paid>=demand?1:0,service:1}},hungerDomainsRates:{[j.id]:{rate:1}}},1,api);
   if(['lost','returned'].includes(j.status))break;
  }
  restoreHungerDomains(s.hungerDomains,s);
  out.push({tract:stage+1,status:j.status,areaKm2:j.targetArea,nativeSeconds:s.elapsed-begin,launchCostKg:j.cost,deliveredKg:j.cargoDelivered,retainedFieldKg:j.frontCapital,paidGatewayUpkeepKg:j.paidUpkeep,finiteFuelSpentKg:j.fuelSpent,reserveChangeKg:t.biomass-bank,transportKgPerSecond:j.transportCapacity,realForceLossKg:j.bodyLoss,closingReserveKg:t.biomass});
 }
 return {siteId,domainId,mode,staffed,geography:campaignGeography(s,siteId,domainId,mode),receipts:out};
}
const results=[compare('foundry','europe','harvest'),compare('foundry','europe','convert'),compare('coast','south_america','harvest'),compare('coast','south_america','harvest',false),compare('forest','africa','convert'),compare('forest','africa','harvest')];
const sourceHashes=Object.fromEntries(['src/campaign-strategy.js','src/hunger-domains.js','src/living-conflict.js','src/dominion.js','src/swarm-raids.js','scripts/campaign-strategy-probe.mjs'].map(p=>[p,createHash('sha256').update(readFileSync(new URL('../'+p,import.meta.url))).digest('hex')]));
console.log(JSON.stringify({sourceHashes,classification:'authored native boundary; no campaign progression or engagement claim',assistance:'Author-assigned starting reserve and formations, explicitly not an unassisted earned playthrough',raidComparisons:[10,100].map(n=>({people:n,field:swarmRaidEconomics(n,'field'),center:swarmRaidEconomics(n,'center')})),results},null,2));
