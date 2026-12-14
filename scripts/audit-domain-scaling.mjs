/** Prepared-resource domain scaling audit, not an earned whole-campaign run.
 * Legal installed anatomy, ordinary paid creature dispatch/completion, actual
 * source forecasts and the ordinary force maintenance loop are exercised.
 */
import {pathToFileURL} from 'node:url';
import {restoreMicrobialOrigin} from '../src/microbial-origin.js';
import {createGame,act,getView} from '../src/engine.js';
import {createAccessAgreement} from '../src/governance.js';
import {addGroup,forcesTick,groupTotals,restoreForces,validateForceReservationLinks} from '../src/forces.js';
import {ORGANS,DISCOVERIES} from '../src/content.js';
import {LATE_ORGANS,LATE_DISCOVERIES} from '../src/late-content.js';
import {anatomyPlan,anatomyView} from '../src/anatomy.js';
import {hungerMarineAccess,hungerMarineTick} from '../src/hunger-marine.js';
import {hungerSovereigntyTick} from '../src/hunger-sovereignty.js';
import {hungerServicesTick} from '../src/hunger-services.js';
import {EARTH_DOMAINS} from '../src/earth-setting.js';
import {regionalOccupationSupport} from '../src/region-scale.js';
import {createHungerDomains,hungerDomainsTick,hungerDomainsView,hungerDomainsQualification,hungerDomainsSpaceReserved,restoreHungerDomains} from '../src/hunger-domains.js';
const definitions=[...ORGANS,...LATE_ORGANS];
const live=j=>['survey','foothold','working','returning'].includes(j.status);
export function auditDomainScaling({mode:requested='convert',domainId:only=null,wallBudgetMs=60000,includeState=false,occupiedGateway=false}={}){
 if(!['harvest','convert','tribute','steward'].includes(requested))throw new Error('Choose a domain mode.');
 if(occupiedGateway&&(!only||!['convert','harvest'].includes(requested)))throw new Error('The occupied boundary is one explicit destructive-domain segment, not simultaneous free world ownership.');
 const wall=Date.now(),s=createGame();s.campaign.act=4;s.discoveries=[...DISCOVERIES,...LATE_DISCOVERIES].filter(d=>(d.act||1)<=4).map(d=>d.id);s.event=null;s.microbialOrigin=restoreMicrobialOrigin(undefined,s,true);s.hungerDomains=createHungerDomains(s);
 const domains=EARTH_DOMAINS.filter(d=>(!only||d.id===only)&&(requested!=='tribute'||d.scenarioPopulation>0));
 // Ocean work can be based at its real sunlit island gateway; the abyss cannot
 // power solar crowns. All other choices use the authored first real gateway.
 const gateway=d=>d.id==='ocean'?'archipelago':d.gatewaySiteIds[0];
 const sourceIds=[...new Set(domains.map(gateway))],forces={},prepared={organKg:0,organCount:0,recruitedKg:0,recruitedBodies:0,maximumFormCount:0,peakSourceDemand:0,minimumSourceMargin:Infinity,forecastChecks:0,attentionCapacity:Infinity,concurrentDomainAttention:domains.length*(requested==='convert'?4:3),bodyLossKg:0};
 const api={frontierSpaceReason:(state,t,extra)=>{const a=anatomyView(state,t);return a.space.used+extra>a.space.availableCapacity+1e-8?'No physical terminal room.':'';},hungerMarineAccess,militaryStrategy:()=>null};
 function sync(){s.creatures=groupTotals(s);s.organs=Object.fromEntries(definitions.map(d=>[d.id,s.sites.filter(t=>t.owned).reduce((n,t)=>n+(t.organs[d.id]||0),0)]));}
 for(const id of sourceIds){const t=s.sites.find(t=>t.id===id);Object.assign(t,{owned:true,discovered:true,ruined:false,health:1,biomass:1e11,administration:occupiedGateway?'rule':'access'});if(!occupiedGateway&&t.owner&&s.campaign.factions[t.owner]){createAccessAgreement(s,t.owner);}
  // Explicit prepared paid fixtures, checked one organ at a time against the
  // ordinary per-kind cap, physical space/support and exact increasing price.
  for(const [organ,count]of [['worldroot',8],['solar',12],['furnace',12],['senses',1],['cortex',1],['deepcortex',1],['nursery',1],['bulwark',1],['heart',1]])for(let n=0;n<count;n++){
   const p=anatomyPlan(s,t,organ);if(!p.allowed)throw new Error(`${t.id}: ${p.reason}`);const d=definitions.find(x=>x.id===organ),cost=Math.ceil(d.cost*1.25**t.organs[organ]);t.biomass-=cost;s.stats.spent+=cost;t.organs[organ]++;t.organCosts[organ].push(cost);prepared.organKg+=cost;prepared.organCount++;
  }
  if(occupiedGateway&&t.owner){
   // Authored initial occupation, not a won battle or invented civic consent.
   // Every garrison body and carried reserve is debited from this finite bank;
   // actual regional capacity and subsequent native upkeep still apply.
   const need=regionalOccupationSupport(s,t),count=Math.ceil(Math.max(need.requiredForceCapital/450,need.required/24)),cost=count*450,reserve=count*20;
   if(count+1>12)throw new Error('This boundary cannot retain a lawful garrison and expedition under the real form cap.');
   t.biomass-=cost+reserve;s.stats.spent+=cost;addGroup(s,{formId:'colossus',siteId:id,capital:Array(count).fill(450),biomass:reserve});
   s.forces.occupations.push({siteId:id,actorId:'player',previousOwner:t.owner,resistance:35,establishedAt:s.elapsed});
   prepared.garrisonKg=(prepared.garrisonKg||0)+cost;prepared.garrisonBodies=(prepared.garrisonBodies||0)+count;
   if(!regionalOccupationSupport(s,t).supplied)throw new Error('The prepared occupation lacks its actual native garrison capacity.');
  }
 }
 sync();let cache=null,quanta=0;const results=[];
 function forecast(){sync();const f=getView(s,{includePlanning:false});prepared.forecastChecks++;prepared.attentionCapacity=Math.min(prepared.attentionCapacity,f.attentionCapacity);for(const id of sourceIds){const a=anatomyView(s,id);if(a.space.over>1e-8||a.support.over>1e-8)throw new Error('Prepared anatomy exceeds physical terrain/support.');const r=f.siteRates[id];if(!r||r.maintenanceFactor<.999||r.service<.999)throw new Error(`Unmaintainable source ${id}: ${JSON.stringify(r)}`);prepared.peakSourceDemand=Math.max(prepared.peakSourceDemand,r.demand);prepared.minimumSourceMargin=Math.min(prepared.minimumSourceMargin,r.supply-r.demand);}cache=f;return f;}
 function tick(dt=20,refresh=false){if(dt>20){for(let left=dt;left>1e-9;left-=20){tick(Math.min(20,left),refresh);refresh=false;}return;}const f=refresh||!cache?forecast():cache;s.elapsed+=dt;
  for(const t of s.sites){const r=f.siteRates[t.id];if(!r)continue;const upkeep=(r.fuel||0)+(r.arkSupply||0)+(r.healing||0)+(r.settlementUpkeep||0)+(r.dominionUpkeep||0)+(r.lifeWorldUpkeep||0)+(r.experienceWorldUpkeep||0)+(r.campaignFrontiersUpkeep||0)+(r.evolutionRegionsUpkeep||0)+(r.hungerUpkeepTotal||0)+(r.lifePoliticsUpkeep||0);if(t.biomass<upkeep*dt)throw new Error('Prepared local bank exhausted.');t.biomass-=upkeep*dt;s.stats.spent+=upkeep*dt;}
  // Same ordering as engine.step: ordinary supplied force recovery precedes
  // domain resistance. External faction strategy is outside this diagnostic.
  forcesTick(s,f,dt,api);hungerSovereigntyTick(s,f,dt,api);hungerServicesTick(s,f,dt,api);hungerMarineTick(s,f,dt,api);hungerDomainsTick(s,f,dt,api);quanta++;
 }
 function fundedJob(action,p,rows){const result=act(s,action,p);if(!result.ok)throw new Error(`${action}: ${result.message}`);cache=null;let j=rows().at(-1),old=j.status;for(let n=0;n<1000&&['building','suspended'].includes(j.status);n++){tick();if(j.status!==old){cache=null;old=j.status;}}if(j.status!=='active')throw new Error(`Preparation stalled: ${j.reason}`);cache=null;}
 // Actual paid local marine structures and public-service projects; no mock
 // passage callback and no fabricated service-delivery receipt.
 for(const id of sourceIds){s.selectedSite=id;for(const kind of ['osmotic-skin','swimming-nursery'])fundedJob('life-hunger-marine-build',{siteId:id,kind},()=>s.hungerMarine.structures);if(requested==='steward'){fundedJob('life-hunger-service-build',{siteId:id,kind:'carbon'},()=>s.hungerServices.jobs);tick(121,true);}}
 function recruit(d){const siteId=gateway(d),formId=requested==='steward'?'envoy':'colossus';s.selectedSite=siteId;sync();const result=act(s,'creature',{id:formId,siteId});if(!result.ok)throw new Error(`Paid recruitment: ${result.message}`);const p=s.projects.at(-1);prepared.recruitedKg+=p.cost;prepared.recruitedBodies++;cache=null;
  // Isolated ordinary project scheduler: the dispatch paid the actual cost and
  // checked the global form cap. Only allocated work completes paid body mass.
  while(p.progress+1e-8<p.duration){const f=cache||forecast(),rate=f.projectRates[p.id]?.rate||0;if(rate<.999)throw new Error(`Recruitment allocation: ${f.projectRates[p.id]?.reason}`);const dt=Math.min(20,(p.duration-p.progress)/rate);tick(dt);p.progress+=dt*rate;}
  s.projects=s.projects.filter(x=>x.id!==p.id);const g=addGroup(s,{actorId:'player',formId:p.target,capital:[p.cost],siteId:p.siteId});sync();prepared.maximumFormCount=Math.max(prepared.maximumFormCount,s.creatures[formId]);if(s.creatures[formId]>12)throw new Error('Ordinary global form cap exceeded.');cache=null;forces[d.id]=g.id;
 }
 for(const d of domains)recruit(d);
 if(requested==='tribute'){const t=s.sites.find(t=>t.id===sourceIds[0]);t.administration='rule';s.forces.occupations.push({siteId:t.id,actorId:'player',previousOwner:t.owner,resistance:35,establishedAt:s.elapsed});cache=null;}
 for(const [kind,id] of [['strategy',['convert','harvest'].includes(requested)?'conversion':'cultivation'],['government',requested==='tribute'?'dominion':requested==='steward'&&sourceIds.some(id=>{const t=s.sites.find(t=>t.id===id);return t.owner&&t.population>0;})?'partnership':'unified']]){const paid=act(s,`life-hunger-policy-${kind}`,{id,sourceId:sourceIds[0]});if(!paid.ok)throw new Error(`Paid policy: ${paid.message}`);cache=null;while(s.hungerSovereignty.pending)tick();cache=null;}
 const preparationSeconds=s.elapsed;
 for(const d of domains){const began=s.elapsed,first=s.hungerDomains.jobs.length;let blocker='',maxGatewaySlots=0;
  while(true){const row=hungerDomainsQualification(s,api).domains.find(r=>r.id===d.id),fraction=row[requested==='tribute'?'dominionFraction':requested==='steward'?'coexistenceFraction':'harvestFraction'];if(fraction>=.8-1e-6)break;
   if(Date.now()-wall>wallBudgetMs){blocker='Bounded diagnostic wall-clock limit reached';break;}
   if(!s.forces.groups.some(g=>g.id===forces[d.id]))recruit(d);
   s.selectedSite=gateway(d);const offer=hungerDomainsView(s,api).domains.find(r=>r.id===d.id)?.offers.find(m=>m.id===requested);if(!offer){blocker='No offer';break;}
   const result=act(s,'life-hunger-domain-start',{domainId:d.id,siteId:s.selectedSite,mode:requested,groupIds:[forces[d.id]],fraction:offer.fraction,confirm:true});if(!result.ok){blocker=result.message;break;}cache=null;
   const j=s.hungerDomains.jobs.at(-1);let ticks=0;
   // Energy/attention and quoted upkeep are constant across these stages.
   // Political service demand grows monotonically; its completed-batch peak
   // is checked against the real allocator immediately below, before reuse.
   while(live(j)&&ticks++<10000){tick();if(Date.now()-wall>wallBudgetMs)break;}
   if(j.status!=='completed'){blocker=`${j.status}: ${j.reason}`;break;}
   tick(121,true);maxGatewaySlots=Math.max(maxGatewaySlots,hungerDomainsSpaceReserved(s,s.selectedSite));
   try{restoreHungerDomains(s.hungerDomains,s);}catch(e){blocker=`SAVE: ${e.message}`;break;}
  }
  const row=hungerDomainsQualification(s,api).domains.find(r=>r.id===d.id);results.push({id:d.id,siteId:gateway(d),jobs:s.hungerDomains.jobs.length-first,seconds:s.elapsed-began,maxGatewaySlots,coverage:row,blocker});if(blocker)break;
 }
 forecast();restoreForces(s.forces,s);validateForceReservationLinks(s);prepared.forceSaveValid=true;prepared.bodyLossKg=s.hungerDomains.jobs.reduce((n,j)=>n+j.bodyLoss,0);
 const input=s.hungerDomains.jobs.reduce((n,j)=>n+j.cost+j.materialConsumed+j.tributeTaken+j.civicContribution,0);
 const output=s.hungerDomains.jobs.reduce((n,j)=>n+j.frontCapital+(!j.seedEstablished?j.seed:0)+j.supplies+j.suppliesSpent+j.suppliesLost+j.suppliesRefunded+j.cargo+j.cargoDelivered+j.cargoLost+j.remoteFuel+j.fuelSpent+j.fuelLost+j.materialWaste,0);
 const stockError=Math.max(...Object.values(s.hungerDomains.domains).map((r,i)=>Math.abs(r.initialStock-r.stock-s.hungerDomains.jobs.filter(j=>j.domainId===EARTH_DOMAINS[i].id).reduce((n,j)=>n+j.materialConsumed,0))));
 return {...(includeState?{state:s,forecast:cache}:{}),diagnostic:occupiedGateway?'Authored already-held gateway with materially paid native garrison and finite bank; occupation battle is not earned. Native domain work, allocator, force maintenance and loss remain active.':'Prepared lawful gateways and banks; legally paid capped forces/anatomy, actual allocator and force maintenance; external strategic campaign not simulated',mode:requested,totalJobs:s.hungerDomains.jobs.length,seconds:s.elapsed,preparationSeconds,quanta,wallMs:Date.now()-wall,prepared,results,qualification:hungerDomainsQualification(s,api),material:{inputKg:input,accountedKg:output,errorKg:input-output,relativeError:Math.abs(input-output)/Math.max(1,input),maximumStockErrorKg:stockError,maximumLocalBankKg:Math.max(...s.sites.map(t=>t.biomass)),maximumFieldKg:Math.max(...s.hungerDomains.jobs.map(j=>j.frontCapital)),maximumJobCargoKg:Math.max(...s.hungerDomains.jobs.map(j=>j.cargoDelivered))},saveChecks:s.hungerDomains.jobs.length};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)console.log(JSON.stringify(auditDomainScaling({mode:process.argv[2]||'convert',domainId:process.argv[3]}),null,2));
