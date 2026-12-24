import {seedFoodCondition,withdrawFoodCondition,holdFoodCondition,resolveFoodCondition,loseFoodCondition,foodSourceIsolated,consolidateFoodSource,foodTreatmentWorkFactor} from './food-vulnerability.js';
import {predatoryGrowthEffects} from './predatory-growth.js';
import {cellularCapabilities} from './cellular-ecology.js';
import {firstHuntLocalEvidence} from './first-hunt.js';
import {communityHuntingLocalEvidence} from './community-hunting.js';
/** Local feeding geography is a bounded claim on the existing site's food.
 * Only the gut holds removed material. No additional population ledger lives here. */
export const LOCAL_PATCHES = Object.freeze([
 {id:'sediment',name:'Sheltered sediment',parent:null,share:.08,oxygen:.4,cold:.2,trace:.03,x:18,y:70,cost:0,description:'A concealed pocket of microbial detritus. Safe, finite food close to your core.'},
 {id:'fissure',name:'Narrow ice fissure',parent:'sediment',share:.07,oxygen:.25,cold:.8,trace:.01,x:35,y:82,cost:6,description:'A cold concealed passage. Its narrow connection limits transport.'},
 {id:'carcass',name:'Trapped animal carcass',parent:'fissure',share:.14,oxygen:.3,cold:.9,trace:.1,x:52,y:75,cost:12,description:'A rich deposit behind frozen tissue. Heat or retained cold protection opens the route.'},
 {id:'meltwater',name:'Meltwater channel',parent:'sediment',share:.12,oxygen:1,cold:.2,trace:.18,x:38,y:48,cost:8,description:'Flow carries a finite local concentration of living microfauna and small aquatic prey among organic remains. The sieve catches this prey; moving water does not replenish the recorded food stock. Waste washes downstream toward the station.'},
 {id:'brine',name:'Stagnant brine basin',parent:'meltwater',share:.12,oxygen:.1,cold:.5,trace:.04,x:61,y:52,cost:10,description:'Plenty of organic sediment, little oxygen. Fermentation remains productive here.'},
 {id:'borehole',name:'Research borehole',parent:'meltwater',share:.1,oxygen:.9,cold:.1,trace:.6,x:52,y:22,cost:14,description:'Warm equipment and organic residue. Researchers regularly inspect this access.'},
 {id:'waste',name:'Station waste outlet',parent:'borehole',share:.2,oxygen:.65,cold:.1,trace:.4,x:76,y:31,cost:20,description:'A finite mixture of organic waste and resistant films. Insulation protects intake from chemical stress; some of the food can separately bind during digestion and be rejected as waste.'},
 {id:'shore',name:'Coastal prey bed',parent:'brine',share:.17,oxygen:.8,cold:.6,trace:.2,x:85,y:65,cost:18,description:'Living microfauna and small aquatic animals shelter among the organic remains in this finite exposed prey bed. The sieve traps the living prey; this is not an unlimited detritus filter. A long route requires strong circulation.'},
]);
export const LOCAL_METABOLISMS=Object.freeze({
 aerobic:{name:'Oxygen-fed digestion',yield:.92,rate:1,cost:6,description:'High material yield in flowing water; oxygen-poor sites slow digestion.'},
 ferment:{name:'Fermentation core',yield:.7,rate:.85,cost:6,description:'Works without oxygen. More food becomes metabolic waste.'},
 mixed:{name:'Mixed metabolic tissue',yield:.83,rate:.9,cost:10,description:'An oxygen-fed lining with a fermentation reserve. Reliable across habitats.'},
 thermal:{name:'Heat-producing digestion',yield:.75,rate:1.25,cost:12,description:'Faster processing opens frozen routes, but fuel waste and thermal traces reveal you.'},
});
const def=id=>LOCAL_PATCHES.find(p=>p.id===id);
const siteFor=s=>s.sites?.find(t=>t.id===s.localHabitat?.siteId);
const finite=x=>Number.isFinite(x)&&x>=0;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const visible=s=>s.localHabitat&&s.microbialOrigin?.stage==='emerged';
export const localHabitatActive=(s,site)=>Boolean(visible(s)&&s.localHabitat.started&&site?.id===s.localHabitat.siteId&&site.owned&&!site.ruined&&site.health>0);
export function createLocalHabitat(s){return {version:1,siteId:s.microbialOrigin?.siteId||s.selectedSite,started:false,initialStockKg:0,selectedId:'sediment',metabolism:'mixed',nodes:LOCAL_PATCHES.map(p=>({id:p.id,known:p.id==='sediment',connected:p.id==='sediment',health:1,consumedKg:0,investmentKg:0,wasteKg:0})),organs:{digestion:0,transport:0,insulation:0},gutKg:0,extractedKg:0,externalInputKg:0,assimilatedKg:0,wasteKg:0,spentKg:0,reclaimedKg:0,job:null,recent:[],lastRate:0};}
export const LOCAL_HABITAT_WORK_ENERGY = 1;
export const LOCAL_HABITAT_MAINTENANCE=Object.freeze({costKg:1,reserveKg:5,minimumIntervalSeconds:30,cleanRateThreshold:.6});
export function localHabitatWorkDemand(s,site){const h=s.localHabitat;return h?.started&&h.job&&site?.id===h.siteId?LOCAL_HABITAT_WORK_ENERGY:0;}
export function localHabitatUpkeep(s,site){const h=s.localHabitat;if(!h?.started||site?.id!==h.siteId||!site.owned||site.ruined)return 0;return (h.territorialIntegrated?.6:0)+h.organs.digestion*.18+h.organs.transport*.12+h.organs.insulation*.08+(h.metabolism==='thermal'?.8:h.metabolism==='mixed'?.25:.1)+h.nodes.filter(n=>n.connected).length*.035;}
const nodeFor=(h,id)=>h.nodes.find(n=>n.id===id);
const message=(s,text,api)=>{const h=s.localHabitat;h.recent.push({at:s.elapsed,text});h.recent=h.recent.slice(-8);api?.note?.(s,text,'normal');};
export function startLocalHabitat(s,api){
 const h=s.localHabitat,t=siteFor(s);if(!visible(s)||!t||h.started)return;
 h.started=true;h.initialStockKg=Math.max(0,t.feedstock);seedFoodCondition(s,`habitat:${h.siteId}:waste`,h.initialStockKg*.05,h.initialStockKg*.2,{origin:'station-organic-binding'});h.metabolism=LOCAL_METABOLISMS[s.microbialOrigin.cellular?.metabolism]?s.microbialOrigin.cellular.metabolism:'mixed';
 message(s,'Your first body feeds from sheltered sediment. Trace nearby routes before that finite pocket runs out. The source, gut and usable reserve are separate.',api);
}
const parentFor=n=>n.rerouted?'sediment':def(n.id).parent;
const connected=(h,n)=>n?.connected&&n.health>0&&(!parentFor(n)||connected(h,nodeFor(h,parentFor(n))));
function budget(h,n,t){return Math.max(0,Math.min(t.feedstock,h.initialStockKg*def(n.id).share-n.consumedKg));}
function regionalAnatomy(t,h){const o=t.organs||{};return h.territorialIntegrated?{transport:.15*(o.feeder||0)+2*(o.conduit||0)+4*(o.extractor||0)+6*(o.refinery||0)+30*(o.worldroot||0),digestion:.15*(o.feeder||0)+2*(o.extractor||0)+8*(o.refinery||0)+20*(o.worldroot||0)}:{transport:0,digestion:0};}
function capacities(s,t,h,n,deliveredOxygen){
 const shares=s.microbialOrigin?.physiology?.shares||[.35,.25,.25,.15];
 const d=def(n.id),met=LOCAL_METABOLISMS[h.metabolism],feeder=t.organs?.feeder||0;
 const caps=new Set(cellularCapabilities(s.microbialOrigin).map(c=>c.id));
 const transport=(.3+shares[1]*1.2+h.organs.transport*.45)*(n.id==='fissure'?.55:n.id==='shore'?.7:1)*n.health;
 const supplied=deliveredOxygen??(connected(h,n)?d.oxygen:.05);
 const oxygen=h.metabolism==='ferment'?1:h.metabolism==='mixed'?.65+.35*supplied:.05+.95*supplied;
 const contamination=n.id==='waste'&&h.organs.insulation===0?.65:1;
 const detritus=['sediment','brine','shore'].includes(n.id)&&caps.has('detritus-digestion')?1.15:1;
 const waste=1/(1+n.wasteKg/Math.max(1,h.initialStockKg*d.share*.1));
 const digestion=(.45+shares[0]+h.organs.digestion*.55)*met.rate*oxygen*contamination*waste*detritus;
 const regional=regionalAnatomy(t,h);return {transport:transport*(caps.has('linked-pockets')?1.12:1)+regional.transport,digestion:digestion+regional.digestion,feeder,yield:met.yield,trace:d.trace*(h.metabolism==='thermal'?2:1)/(1+h.organs.insulation*.5),oxygen:supplied,wasteMultiplier:waste};
}
function feedingNodes(h){const explicit=h.nodes.some(n=>n.active!==undefined);return h.nodes.filter(n=>explicit?n.active:n.id===h.selectedId);}
const cleanRate=(h,n)=>1/(1+n.wasteKg/Math.max(1,h.initialStockKg*def(n.id).share*.1));
const maintenanceBodyReason=(s,t)=>!localHabitatActive(s,t)||['sibling','mother'].includes(t?.owner)||(s.campaign?.daughters||[]).some(d=>['entrusted','independent'].includes(d.status||'entrusted')&&(d.holdings||[d.siteId]).includes(t?.id))?'Restore command of the original living body before waste care can resume.':'';
function standingMaintenance(s,power){
 const h=s.localHabitat,t=siteFor(s),enabled=h?.maintenance?.enabled===true,terms=LOCAL_HABITAT_MAINTENANCE;
 const elapsedSince=h?.maintenance?.lastFlushAt===null||h?.maintenance?.lastFlushAt===undefined?Infinity:s.elapsed-h.maintenance.lastFlushAt;
 const cooldownSeconds=Math.max(0,terms.minimumIntervalSeconds-elapsedSince);
 const candidates=h?feedingNodes(h).filter(n=>n.known&&connected(h,n)&&cleanRate(h,n)<terms.cleanRateThreshold).sort((a,b)=>(a.id===h.selectedId?-1:b.id===h.selectedId?1:cleanRate(h,a)-cleanRate(h,b))):[];
 const target=candidates[0]||null;
 const reason=!enabled?'Standing waste care is off.':maintenanceBodyReason(s,t)||(s.paused||s.event||s.ending||s.lifeStory?.pending?'Waiting while the current moment is paused.':!Number.isFinite(power)||power<.999?'Restore operating power before flushing waste.':t.biomass+1e-9<terms.costKg+terms.reserveKg?`Keep ${terms.reserveKg} kg usable reserve after each ${terms.costKg} kg flush.`:cooldownSeconds>0?`Allow ${Math.ceil(cooldownSeconds)} more seconds between waste disposals.`:!target?'No active connected outlet is below 60% of clean processing.':'');
 return {enabled,reason,targetId:target?.id||null,cooldownSeconds,reserveKg:terms.reserveKg,costKg:terms.costKg,status:!enabled?'Off':reason?`Standing care waiting: ${reason}`:`Standing care will flush ${def(target.id).name.toLowerCase()} for 1 kg, leaving a stronger trail.`};
}
/** Read-only precommit account. External meals may exceed capacity; they are
 * retained in this gut and stop further intake until digestion makes room. */
export function localHabitatGutCapacity(s, siteId = s.localHabitat?.siteId) {
 const h=s.localHabitat,t=s.sites?.find(t=>t.id===siteId);
 if(!h?.started||h.siteId!==siteId||!t)return null;
 return 8+h.organs.digestion*12+regionalAnatomy(t,h).digestion*20;
}
export function localHabitatRawFoodPreview(s, rawKg, siteId = s.localHabitat?.siteId) {
 const capacityKg=localHabitatGutCapacity(s,siteId);
 if(capacityKg===null||!Number.isFinite(rawKg)||rawKg<0)return null;
 const heldKg=s.localHabitat.gutKg,afterKg=heldKg+rawKg,overflowKg=Math.max(0,afterKg-capacityKg);
 return {siteId,rawKg,heldKg,capacityKg,afterKg,freeKg:Math.max(0,capacityKg-heldKg),overflowKg,
  warning:overflowKg>0?`This adds ${rawKg} kg raw tissue to ${heldKg.toFixed(1)} / ${capacityKg.toFixed(1)} kg held: ${afterKg.toFixed(1)} kg after processing, ${overflowKg.toFixed(1)} kg above capacity. No tissue is discarded; ordinary intake stops until digestion makes room. ${rawKg>capacityKg?'Even an empty gut is too small for this batch; grow digestive lining first to avoid the backlog.':'Let the existing gut clear or grow digestive lining before committing to avoid the backlog.'}`:`This adds ${rawKg} kg raw tissue to ${heldKg.toFixed(1)} / ${capacityKg.toFixed(1)} kg held: ${afterKg.toFixed(1)} kg after processing. Usable reserve arrives only through digestion; waste and losses still apply.`};
}
export function localHabitatQuote(s,t,maxExtraction=0,dt=.25,power=1){
 if(!localHabitatActive(s,t))return null;
 const h=s.localHabitat,n=nodeFor(h,h.selectedId),intended=feedingNodes(h),live=intended.filter(n=>!foodSourceIsolated(s,h.territorialIntegrated?`site:${h.siteId}:ecology`:`habitat:${h.siteId}:${n.id}`)&&connected(h,n)&& (predatoryGrowthEffects(s,t).form!=='sieve'||['meltwater','shore'].includes(n.id)));
 const deliveredOxygen=live.length?live.reduce((v,n)=>v+def(n.id).oxygen*n.health,0)/live.length:.05;
 const q=capacities(s,t,h,n,deliveredOxygen),sharedTransport=capacities(s,t,h,nodeFor(h,'sediment')).transport;
 const gutCapacity=localHabitatGutCapacity(s,t.id);
 const storageIntake=Math.max(0,gutCapacity-h.gutKg)/dt;
 let remaining=Math.min(Math.max(0,maxExtraction),sharedTransport,storageIntake);
 const sources=h.territorialIntegrated&&live.length?[{id:'territory',remainingKg:t.feedstock,capacity:Math.min(sharedTransport,t.feedstock/dt),extractionKgPerSecond:0,traceRate:0}]:live.map(node=>({id:node.id,remainingKg:budget(h,node,t),capacity:Math.min(capacities(s,t,h,node).transport,budget(h,node,t)/dt),extractionKgPerSecond:0,traceRate:0}));
 // Fair shared circulation, redistributing the unused share of exhausted routes.
 for(let pass=0;pass<sources.length+1&&remaining>1e-10;pass++){
  const available=sources.filter(r=>r.capacity-r.extractionKgPerSecond>1e-10);if(!available.length)break;
  const share=remaining/available.length;for(const r of available){const add=Math.min(share,r.capacity-r.extractionKgPerSecond);r.extractionKgPerSecond+=add;remaining-=add;}
 }
 const extraction=sources.reduce((v,r)=>v+r.extractionKgPerSecond,0);
 for(const r of sources)r.traceRate=r.extractionKgPerSecond*capacities(s,t,h,nodeFor(h,r.id)||n).trace;
 // A gut stretched far past its size works harder: a whole meal should feel like one.
 const feast=h.gutKg>gutCapacity*1.2?1.8:1;
 const processing=Math.min(q.digestion*feast*power*foodTreatmentWorkFactor(s,`gut:${h.siteId}`),(h.gutKg+extraction*dt)/dt),usable=processing*q.yield;
 // The native intake budget also includes gut headroom. A nearly full gut
 // oscillates just below capacity as it digests; do not call this a freight
 // shortage and send the player toward a circulation upgrade that cannot help.
 const storageLimited=storageIntake+1e-8<Math.min(Math.max(0,maxExtraction),sharedTransport,sources.reduce((sum,r)=>sum+r.capacity,0));
 const fouled=h.gutKg>0&&q.wasteMultiplier<.6;
 const limitation=!live.length&&predatoryGrowthEffects(s,t).form==='sieve'?'The prey sieve needs a connected, active meltwater or coastal prey source. It cannot filter food from dry sediment.':!live.length?'No active living route supplies food or oxygen. Reconnect, reroute or enable a source.':fouled?`Waste at ${def(n.id).name.toLowerCase()} slows local digestion to ${Math.round(q.wasteMultiplier*100)}% of its clean rate. Flush this outlet for 1 kg, leaving physical evidence, or feed through a cleaner connected route.`:(h.territorialIntegrated?t.feedstock<=1e-9:live.every(n=>budget(h,n,t)<=1e-9))?(h.territorialIntegrated?'This territory’s finite feeding stock is exhausted. Inspect its feeding policy and operating regeneration, import usable reserves, or seek another territory. Local pocket surveys do not refill integrated regional stock.':'Active sources are exhausted. Survey and connect another pocket.'):h.gutKg>=gutCapacity-.01||storageLimited?'The gut is full or backing up. Grow digestive lining or let it process the captured food before adding more intake.':processing+1e-8<extraction?'Digestion cannot keep up with intake. Food is accumulating in the gut.':extraction+1e-8<maxExtraction?'Shared circulation limits intake across the active sources. Broaden transport or suspend an inefficient branch.':maxExtraction<=0?(q.feeder>0?'Existing tendrils have no intake allocation. Check their operating state, energy and Projects priority before growing more mouths.':'Grow a feeding tendril in the organ list to extract these sources.'):h.territorialIntegrated?'Paid regional integration feeds the same gut from this territory’s finite stock. Installed feeding, conduit and processing organs set capacity.':'Your active sources share circulation and feed one digestive reserve.';
 return {sources,extractionKgPerSecond:extraction,transportKgPerSecond:sharedTransport,digestionKgPerSecond:processing,digestionCapacity:q.digestion,usableKgPerSecond:usable,heldKg:h.gutKg,gutCapacityKg:gutCapacity,wasteKg:h.wasteKg,selectedWasteKg:n.wasteKg,wasteMultiplier:q.wasteMultiplier,energyUpkeep:localHabitatUpkeep(s,t),deliveredOxygen,limitation,traceRate:sources.reduce((v,r)=>v+r.traceRate,0),yield:q.yield};
}
/** Transfer actual accessible ecological stock into a separately conserved colony.
 * This is not digestion here: no gut, usable reserve or human food credit. */
export function localHabitatEcologyAvailable(s,t){
 const h=s.localHabitat;if(!h?.started||h.siteId!==t?.id||!localHabitatActive(s,t))return 0;
 return h.territorialIntegrated?Math.max(0,t.feedstock):Math.min(Math.max(0,t.feedstock),feedingNodes(h).filter(n=>n.known&&connected(h,n)).reduce((sum,n)=>sum+budget(h,n,t),0));
}
export function localHabitatExportEcology(s,t,requestedKg){
 const h=s.localHabitat;if(!h?.started||h.siteId!==t?.id||!localHabitatActive(s,t)||!Number.isFinite(requestedKg)||requestedKg<=0)return null;
 let remaining=requestedKg,taken=0,affectedKg=0;
 if(h.territorialIntegrated){if(foodSourceIsolated(s,`site:${h.siteId}:ecology`))return null;taken=Math.min(remaining,Math.max(0,t.feedstock));affectedKg+=withdrawFoodCondition(s,`site:${h.siteId}:ecology`,taken,t.feedstock);h.territorialExtractedKg=(h.territorialExtractedKg||0)+taken;}
 else for(const node of feedingNodes(h).filter(n=>n.known&&connected(h,n)&&!foodSourceIsolated(s,`habitat:${h.siteId}:${n.id}`))){const kg=Math.min(remaining,budget(h,node,t),Math.max(0,t.feedstock-taken));if(kg>0){affectedKg+=withdrawFoodCondition(s,`habitat:${h.siteId}:${node.id}`,kg,budget(h,node,t));node.consumedKg+=kg;taken+=kg;remaining-=kg;}if(remaining<=0)break;}
 if(!(taken>0))return null;t.feedstock-=taken;h.extractedKg+=taken;h.colonyExportKg=(h.colonyExportKg||0)+taken;
 return {kind:'ecology',kg:taken,sourceId:`local-habitat:${h.siteId}`,affectedKg};
}
export function localHabitatHarvest(s,t,quote,dt,api={}){
 const h=s.localHabitat;if(!h||!quote)return false;
 const entries=quote.sources||[{id:h.selectedId,extractionKgPerSecond:quote.extractionKgPerSecond}];let totalTake=0;
 for(const r of entries){const n=nodeFor(h,r.id),take=Math.min(t.feedstock,r.extractionKgPerSecond*dt,r.id==='territory'?t.feedstock:budget(h,n,t));const affected=withdrawFoodCondition(s,r.id==='territory'?`site:${h.siteId}:ecology`:`habitat:${h.siteId}:${r.id}`,take,r.id==='territory'?t.feedstock:budget(h,n,t));holdFoodCondition(s,`gut:${h.siteId}`,affected);t.feedstock=Math.max(0,t.feedstock-take);h.extractedKg+=take;if(n)n.consumedKg+=take;else if(take)h.territorialExtractedKg=(h.territorialExtractedKg||0)+take;h.gutKg+=take;totalTake+=take;}
 const processed=Math.min(h.gutKg,quote.digestionKgPerSecond*dt),resolved=resolveFoodCondition(s,{holderKey:`gut:${h.siteId}`,rawKg:processed,massBefore:h.gutKg,baseUsableKg:processed*quote.yield,digestorId:`gut:${h.siteId}`,siteId:h.siteId},{...(api.foodVulnerabilityApi||api),payTreatment:(_s,{amountKg})=>{const paid=Math.min(t.biomass,amountKg);t.biomass-=paid;s.stats.spent+=paid;return paid;}}),usable=resolved.usableKg,waste=processed-usable;
 h.gutKg=Math.max(0,h.gutKg-processed);h.assimilatedKg+=usable;h.wasteKg+=waste;t.biomass+=usable;s.stats.gathered+=usable;s.totalGathered+=usable;h.lastRate=usable/dt;
 const deposits=entries.length?entries:[{id:'sediment',extractionKgPerSecond:0}];
 for(const r of deposits){const n=nodeFor(h,r.id)||nodeFor(h,h.selectedId),fraction=totalTake>0?r.extractionKgPerSecond*dt/totalTake:1/deposits.length;n.wasteKg+=waste*fraction;if(n.wasteKg>h.initialStockKg*def(n.id).share*.12&&n.id!=='sediment')n.health=Math.max(.25,n.health-dt*.0001/(1+h.organs.insulation));}
 return true;
}
export function localHabitatExternalFood(s,kg){const h=s.localHabitat;if(!h?.started||!finite(kg))return false;h.gutKg+=kg;h.externalInputKg+=kg;return true;}
/** Community meals are a separate additive source. The unique visitor's 0/45 kg
 * receipt remains untouched; this source must reconcile to its custody owner. */
export function localHabitatCommunityFood(s,kg){const h=s.localHabitat;if(!h?.started||!finite(kg)||kg<=0||!finite(h.gutKg)||!finite(h.communityInputKg??0))return false;h.gutKg+=kg;h.communityInputKg=(h.communityInputKg??0)+kg;return true;}
export function localHabitatBodyLost(s,siteId){
 const h=s.localHabitat;if(!h?.started||h.siteId!==siteId)return 0;
 const lost=h.gutKg+h.nodes.reduce((n,r)=>n+r.investmentKg,0)+h.organs.digestion*12+h.organs.transport*10+h.organs.insulation*8+(h.territorialIntegrated?120:0)+(h.job?.costKg||0);
 if(h.gutKg){loseFoodCondition(s,`gut:${h.siteId}`,h.gutKg,h.gutKg);h.lostInputKg=(h.lostInputKg||0)+h.gutKg;h.gutKg=0;}
 for(const n of h.nodes){n.investmentKg=0;if(n.id!=='sediment'){n.connected=false;n.health=0;}}h.organs={digestion:0,transport:0,insulation:0};if(h.territorialIntegrated)h.territorialIntegrated=false;h.job=null;h.lastRate=0;s.stats.lost=(s.stats.lost||0)+lost;return lost;
}
export function tickLocalHabitat(s,dt,api){
 startLocalHabitat(s,api);const h=s.localHabitat,t=siteFor(s);if(!h?.started||!t)return;
 if(Number.isFinite(dt)&&dt>0){const care=standingMaintenance(s,api?.power);if(care.enabled&&!care.reason)localHabitatAction(s,'local-habitat',{kind:'flush',id:care.targetId},api);}
 const j=h.job;
 if(j){const supplied=api?.workPower===undefined?api?.power:api.workPower,power=clamp(Number.isFinite(supplied)?supplied:supplied===undefined?1:0,0,1);j.progress=Math.min(j.duration,j.progress+dt*(t.owned&&!t.ruined&&t.health>0?power:0));if(j.progress>=j.duration){const n=nodeFor(h,j.id);
  if(j.kind==='connect'){n.connected=true;n.health=1;n.investmentKg+=j.costKg;if(h.nodes.some(x=>x.active!==undefined))n.active=true;h.selectedId=n.id;}
  if(j.kind==='repair')n.health=1;
  if(j.kind==='reroute'){n.rerouted=true;n.connected=true;n.health=1;n.investmentKg+=j.costKg;if(h.nodes.some(x=>x.active!==undefined))n.active=true;h.selectedId=n.id;}
  if(j.kind==='survey'){n.known=true;}
  if(j.kind==='metabolism')h.metabolism=j.id;
  if(j.kind==='organ')h.organs[j.id]++;
  if(j.kind==='integrate'){h.territorialIntegrated=true;for(const source of h.nodes)consolidateFoodSource(s,`habitat:${h.siteId}:${source.id}`,`site:${h.siteId}:ecology`);}
  message(s,`${j.name} completed. ${j.kind==='connect'?'The new route is available for feeding; active intakes share transport, digestion and delivered oxygen.':''}`,api);h.job=null;
 }}

}
function choice(s,kind,id){
 const h=s.localHabitat,t=siteFor(s),n=nodeFor(h,id),d=def(id);let costKg=0,duration=0,name='',reason='',description='';
 if(!localHabitatActive(s,t))reason='Local feeding choices belong to your first established body.';
 if(kind==='integrate'){costKg=120;duration=40;name='Integrate regional feeding';description='Keep this gut and its metabolic yield. Connect the finite territorial food stock to it; installed tendrils, conduits and processing organs determine expanded capacity.';if(h.territorialIntegrated)reason='Regional feeding is already integrated.';else if((t?.organs?.feeder||0)<4&&!(t?.organs?.extractor||t?.organs?.refinery||t?.organs?.worldroot))reason='Grow four feeding tendrils or a regional processing organ before integrating.';}
 else if(kind==='survey'){costKg=0;duration=20;name='Trace this nearby gradient';if(!n||n.known)reason='This location is already known.';else if(!nodeFor(h,d.parent)?.known)reason='Trace the neighboring route first.';}
 else if(kind==='connect'){costKg=d?.cost||0;duration=18;name=`Extend to ${d?.name||'a location'}`;if(!n?.known)reason='Trace this location first.';else if(n.connected)reason='This connection already exists.';else if(!connected(h,nodeFor(h,d.parent)))reason='Connect its neighboring route first.';else if(d.cold>=.8&&h.metabolism!=='thermal'&&s.microbialOrigin?.cellular?.adaptation!=='membrane'&&h.organs.insulation===0)reason='Grow protective lining or heat-producing digestion to enter this frozen route.';}
 else if(kind==='reroute'){costKg=(d?.cost||0)*.5;duration=18;name='Grow a bypass to the core';description='A separate sheltered connection survives the loss of its former upstream branch. It costs half the original route investment.';if(!n?.known||!n.connected||!d?.parent||d.parent==='sediment'||n.rerouted)reason='A known outer branch with an existing upstream connection is required.';}
 else if(kind==='reclaim-organ'){name='Reclaim '+({digestion:'digestive lining',transport:'circulating tissue',insulation:'protective lining'}[id]||'tissue');description='Recover half the tissue investment immediately, losing its capacity and upkeep. Held food is preserved.';if(!Object.hasOwn(h.organs,id)||h.organs[id]<=0)reason='No such tissue is installed.';}
 else if(kind==='intake'){name=n&&feedingNodes(h).includes(n)?'Suspend this intake':'Add to active feeding network';description='Active sources feed simultaneously through shared circulation. Suspending intake preserves source food and reduces physical traces.';if(!n?.known||!n.connected)reason='Connect this source first.';}
 else if(kind==='select'){name=`Feed at ${d?.name||'this site'}`;if(!connected(h,n))reason='A living connected route is required.';}
 else if(kind==='repair'){costKg=Math.max(1,(d?.cost||2)*.25);duration=12;name='Repair connection';if(!n?.connected||n.health>=.999)reason='This connection does not need repair.';}
 else if(kind==='sever'||kind==='reclaim'){name=kind==='sever'?'Sever endangered branch':'Reclaim connecting tissue';if(!n?.connected||id==='sediment')reason='Keep the core connection. Choose an outer branch.';}
 else if(kind==='metabolism'){const m=LOCAL_METABOLISMS[id];costKg=m?.cost||0;duration=25;name=m?`Grow ${m.name.toLowerCase()}`:'Choose metabolism';description=m?`${m.description} Retains ${Math.round(m.yield*100)}% of processed material; the rest becomes waste.`:'';if(!m||h.metabolism===id)reason='Choose a different metabolic tissue.';}
 else if(kind==='organ'){costKg={digestion:12,transport:10,insulation:8}[id]||0;duration=20;name={digestion:'Expand digestive lining',transport:'Broaden circulating tissue',insulation:'Grow protective lining'}[id]||'Choose tissue';description={digestion:'Process 0.55 kg/s more before metabolic and environmental limits; hold 12 kg more raw food. Uses 0.18 energy/s.',transport:'Move up to 0.45 kg/s more through each living connection. Uses 0.12 energy/s.',insulation:'Open frozen routes, protect against waste chemicals, and reduce exposed traces. Uses 0.08 energy/s.'}[id]||'';if(!Object.hasOwn(h.organs,id)||h.organs[id]>=3)reason='This early tissue is already fully developed.';}
 else if(kind==='flush'){costKg=1;duration=0;name='Flush accumulated waste';if(!n?.known||n.wasteKg<=0)reason='There is no accumulated waste here.';}
 else if(kind==='maintenance'){
  const enabled=h.maintenance?.enabled===true;name=id==='enable'?'Maintain active waste outlets':'Stop automatic waste care';
  description='Opt-in standing care flushes a fouled active, connected outlet below 60% clean processing. Every flush costs 1 kg, leaves 5 kg usable reserve, adds 2 exposure and physical evidence, and waits at least 30 seconds before the next. It needs a living powered body; it never cleans for free.';
  if(id==='disable')reason=enabled?'':'Standing waste care is already off.';else if(id!=='enable')reason='Choose whether to enable or stop standing waste care.';else if(enabled)reason='Standing waste care is already enabled.';else reason=reason||maintenanceBodyReason(s,t);
 }
 else reason='Choose a local feeding action.';
 if(!reason&&h.job&&duration>0)reason='Finish the committed local tissue work first.';
 if(!reason&&t.biomass+1e-9<costKg)reason=`Needs ${costKg} kg of usable biomass.`;
 return {action:'local-habitat',kind,id,name,costKg,duration,description,reason};
}
export function localHabitatAction(s,action,p,api){
 if(action!=='local-habitat')return null;startLocalHabitat(s,api);const h=s.localHabitat,t=siteFor(s);if(!h||!t)return {ok:false,message:'This life has no local feeding map.'};
 const c=choice(s,p.kind,p.id);if(c.reason)return {ok:false,message:c.reason};
 const n=nodeFor(h,p.id);t.biomass-=c.costKg;s.stats.spent+=c.costKg;h.spentKg+=c.costKg;
 if(c.duration){h.job={kind:c.kind,id:c.id,name:c.name,costKg:c.costKg,duration:c.duration,progress:0};message(s,`${c.name} committed: ${c.costKg} kg, ${c.duration} seconds. Existing feeding continues.`,api);}
 else if(c.kind==='intake'){if(!h.nodes.some(x=>x.active!==undefined))for(const x of h.nodes)x.active=x.id===h.selectedId;n.active=!n.active;message(s,`${def(n.id).name}: intake ${n.active?'enabled in the shared network':'suspended'}.`,api);}
 else if(c.kind==='select'){for(const x of h.nodes)if(x.active!==undefined)x.active=false;n.active=true;h.selectedId=n.id;message(s,`Feeding now follows ${def(n.id).name.toLowerCase()}. Its food, oxygen and exposure determine output.`,api);}
 else if(c.kind==='sever'||c.kind==='reclaim'){firstHuntLocalEvidence(s,{kind:c.kind,nodeId:n.id,kg:n.investmentKg},api);api?.communityHuntingLocalEvidence?.(s,{kind:c.kind,nodeId:n.id,kg:n.investmentKg,bodySiteId:t.id},api);const returned=c.kind==='reclaim'?n.investmentKg*.5:0;n.connected=false;n.health=0;n.investmentKg=0;t.biomass+=returned;h.reclaimedKg+=returned;if(h.selectedId===n.id)h.selectedId='sediment';s.exposure=clamp(s.exposure+(c.kind==='sever'?1:2),0,100);message(s,`${def(n.id).name} disconnected. ${returned.toFixed(1)} kg reclaimed; dead tissue remains as evidence. Downstream branches lose supply.`,api);}
 else if(c.kind==='reclaim-organ'){const returned={digestion:6,transport:5,insulation:4}[c.id];h.organs[c.id]--;t.biomass+=returned;h.reclaimedKg+=returned;message(s,`${c.name}: ${returned} kg returned. Capacity and energy upkeep fell; held food remains in digestion.`,api);}
 else if(c.kind==='flush'){firstHuntLocalEvidence(s,{kind:'flush',nodeId:n.id,kg:n.wasteKg},api);(api?.communityHuntingLocalEvidence||communityHuntingLocalEvidence)(s,{kind:'flush',nodeId:n.id,kg:n.wasteKg,bodySiteId:t.id},api);n.wasteKg=0;if(h.maintenance)h.maintenance.lastFlushAt=s.elapsed;s.exposure=clamp(s.exposure+2,0,100);message(s,'Waste leaves the pocket through meltwater. Digestion improves, but the downstream chemical trail becomes stronger.',api);}
 else if(c.kind==='maintenance'){h.maintenance??={enabled:false,lastFlushAt:null};h.maintenance.enabled=c.id==='enable';message(s,h.maintenance.enabled?'Standing waste care enabled. Each needed flush still spends 1 kg and leaves evidence; 5 kg usable reserve is protected.':'Standing waste care stopped. Future disposal needs an explicit order.',api);}
 return {ok:true,message:c.name};
}
export function localHabitatView(s,forecast={}){
 const h=s.localHabitat,t=siteFor(s);if(!visible(s)||!h?.started||!t)return null;
 const q=forecast.siteRates?.[t.id]?.localHabitat||localHabitatQuote(s,t,0);
 const maintenance=standingMaintenance(s,forecast.siteRates?.[t.id]?.maintenanceFactor),maintenanceChoice=choice(s,'maintenance',maintenance.enabled?'disable':'enable');maintenanceChoice.description+=` ${maintenance.status}`;
 const living=t.owned&&!t.ruined&&t.health>0,work=forecast.siteRates?.[t.id]?.localHabitatWork||{rate:living&&!forecast.siteRates?1:0,energyDemand:LOCAL_HABITAT_WORK_ENERGY,energyUsed:living&&!forecast.siteRates?LOCAL_HABITAT_WORK_ENERGY:0,reason:living?(forecast.siteRates?'No local work allocation is available.':''):'Local tissue work needs a living body.'};
 return {active:true,siteId:t.id,phase:s.firstContact?.phase||'establishment',selectedId:h.selectedId,metabolism:{id:h.metabolism,...LOCAL_METABOLISMS[h.metabolism]},job:h.job?{...h.job,...work,remaining:h.job.duration-h.job.progress}:null,flow:q,maintenance,body:{feeding:t.organs.feeder||0,digestion:h.organs.digestion,transport:h.organs.transport,sensing:t.organs.senses||0,protection:h.organs.insulation},recent:h.recent,
 nodes:h.nodes.map(n=>{const d=def(n.id);return {id:n.id,name:n.known?d.name:'Untraced gradient',known:n.known,connected:connected(h,n),active:feedingNodes(h).includes(n),remainingKg:n.known?budget(h,n,t):null,oxygen:n.known?d.oxygen:null,cold:n.known?d.cold:null,trace:n.known?d.trace:null,health:n.health,wasteKg:n.known?n.wasteKg:null,wasteMultiplier:n.known?1/(1+n.wasteKg/Math.max(1,h.initialStockKg*d.share*.1)):null,position:[d.x/100,d.y/100],parent:parentFor(n),description:n.known?d.description:'A nearby chemical gradient leads into an unexamined pocket.',actions:n.known?[choice(s,'connect',n.id),choice(s,'select',n.id),choice(s,'intake',n.id),choice(s,'repair',n.id),choice(s,'reroute',n.id),choice(s,'sever',n.id),choice(s,'reclaim',n.id),choice(s,'flush',n.id)]:[choice(s,'survey',n.id)]};}),
 links:h.nodes.filter(n=>parentFor(n)).map(n=>({from:parentFor(n),to:n.id,connected:connected(h,n)})),
 actions:[maintenanceChoice,...((t.organs?.feeder||0)>=4||t.organs?.extractor||t.organs?.refinery||t.organs?.worldroot||(s.campaign?.act||1)>=2?[choice(s,'integrate','territory')]:[]),...Object.keys(LOCAL_METABOLISMS).map(id=>choice(s,'metabolism',id)),...Object.keys(h.organs).flatMap(id=>[choice(s,'organ',id),choice(s,'reclaim-organ',id)])]};
}
export function restoreLocalHabitat(raw,s){
 if(raw===undefined)return undefined;const fail=()=>{throw Error('The local feeding map or digestion ledger does not reconcile.');};
 const base=createLocalHabitat(s);if(!raw||typeof raw!=='object'||Object.keys(raw).sort().join()!==[...Object.keys(base),...['communityInputKg','lostInputKg','territorialIntegrated','territorialExtractedKg','maintenance','colonyExportKg'].filter(k=>Object.hasOwn(raw,k))].sort().join()||raw.version!==1||!s.sites.some(t=>t.id===raw.siteId)||typeof raw.started!=='boolean'||!def(raw.selectedId)||!LOCAL_METABOLISMS[raw.metabolism])fail();
 if(Object.hasOwn(raw,'maintenance')){const m=raw.maintenance;if(!m||Object.keys(m).sort().join()!=='enabled,lastFlushAt'||typeof m.enabled!=='boolean'||m.lastFlushAt!==null&&(!finite(m.lastFlushAt)||m.lastFlushAt>s.elapsed||raw.spentKg<1)||!raw.started)fail();}
 for(const k of ['initialStockKg','gutKg','extractedKg','externalInputKg','assimilatedKg','wasteKg','spentKg','reclaimedKg','lastRate'])if(!finite(raw[k]))fail();
 if(Object.hasOwn(raw,'territorialIntegrated')&&typeof raw.territorialIntegrated!=='boolean'||!finite(raw.territorialExtractedKg??0))fail();
 if((raw.territorialExtractedKg||0)>0&&(!Object.hasOwn(raw,'territorialIntegrated')||raw.spentKg<120))fail();
 const communityInput=raw.communityInputKg??0;
 if(!finite(communityInput)||Object.hasOwn(raw,'communityInputKg')&&(!Number.isSafeInteger(communityInput)||communityInput<=0||communityInput%45!==0))fail();
 const lostInput=raw.lostInputKg??0;if(!finite(lostInput)||Object.hasOwn(raw,'lostInputKg')&&lostInput<=0)fail();
 const colonyExport=raw.colonyExportKg??0;if(!finite(colonyExport)||colonyExport>raw.extractedKg)fail();
 const input=raw.extractedKg+raw.externalInputKg+communityInput;
 if(Math.abs(input-raw.assimilatedKg-raw.wasteKg-raw.gutKg-lostInput-colonyExport)>Math.max(1e-7,input*1e-8))fail();
 if(!Array.isArray(raw.nodes)||raw.nodes.length!==LOCAL_PATCHES.length||new Set(raw.nodes.map(n=>n.id)).size!==LOCAL_PATCHES.length)fail();
 for(const n of raw.nodes){if(!def(n.id)||typeof n.known!=='boolean'||typeof n.connected!=='boolean'||!finite(n.health)||n.health>1||!finite(n.consumedKg)||!finite(n.investmentKg)||!finite(n.wasteKg)||n.consumedKg>raw.initialStockKg*def(n.id).share+1e-7)fail();}
 if(Math.abs(raw.nodes.reduce((a,n)=>a+n.consumedKg,0)+(raw.territorialExtractedKg||0)-raw.extractedKg)>Math.max(1e-7,raw.extractedKg*1e-8))fail();
 if(!raw.organs||Object.keys(raw.organs).sort().join()!=='digestion,insulation,transport'||Object.values(raw.organs).some(n=>!Number.isInteger(n)||n<0||n>3))fail();
 if(!Array.isArray(raw.recent)||raw.recent.length>8||raw.recent.some(e=>!finite(e.at)||e.at>s.elapsed||typeof e.text!=='string'||e.text.length>1000))fail();
 if(raw.job&&(!['survey','connect','repair','reroute','metabolism','organ','integrate'].includes(raw.job.kind)||typeof raw.job.name!=='string'||!finite(raw.job.costKg)||!finite(raw.job.progress)||!finite(raw.job.duration)||raw.job.duration<=0||raw.job.progress>=raw.job.duration||!(raw.job.kind==='integrate'&&raw.job.id==='territory'||def(raw.job.id)||LOCAL_METABOLISMS[raw.job.id]||Object.hasOwn(base.organs,raw.job.id))))fail();
 if(raw.job){const j=raw.job,d=def(j.id),m=LOCAL_METABOLISMS[j.id],o={digestion:12,transport:10,insulation:8};
  const expected=j.kind==='integrate'&&j.id==='territory'?[120,40]:j.kind==='survey'&&d?[0,20]:j.kind==='connect'&&d&&d.parent?[d.cost,18]:j.kind==='reroute'&&d&&d.parent&&d.parent!=='sediment'?[d.cost*.5,18]:j.kind==='repair'&&d?[Math.max(1,d.cost*.25),12]:j.kind==='metabolism'&&m?[m.cost,25]:j.kind==='organ'&&Object.hasOwn(o,j.id)?[o[j.id],20]:null;
  if(!expected||j.costKg!==expected[0]||j.duration!==expected[1]||Object.keys(j).sort().join()!=='costKg,duration,id,kind,name,progress')fail();
 }
 if(raw.nodes.some(n=>n.rerouted&&(!def(n.id).parent||def(n.id).parent==='sediment')))fail();
 if(raw.nodes.some(n=>n.investmentKg>def(n.id).cost*(n.rerouted?1.5:1)+1e-8||(n.rerouted!==undefined&&typeof n.rerouted!=='boolean')||(n.active!==undefined&&typeof n.active!=='boolean')||n.connected&&!n.known||n.wasteKg>raw.wasteKg+1e-8))fail();
 const committed=raw.nodes.reduce((v,n)=>v+n.investmentKg,0)+2*raw.reclaimedKg+raw.organs.digestion*12+raw.organs.transport*10+raw.organs.insulation*8+(raw.territorialIntegrated?120:0)+(raw.job?.costKg||0);
 if(committed>raw.spentKg+1e-7||raw.spentKg>s.stats.spent+1e-7||![0,45].includes(raw.externalInputKg)||!nodeFor(raw,'sediment').connected)fail();
 if(!raw.started&&(raw.initialStockKg!==0||raw.extractedKg!==0||raw.externalInputKg!==0||communityInput!==0||lostInput!==0||colonyExport!==0||raw.territorialIntegrated||(raw.territorialExtractedKg||0)!==0||raw.spentKg!==0||raw.job))fail();
 return structuredClone(raw);
}
