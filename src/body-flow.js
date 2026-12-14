/** Selected, current body accounting. This projection owns no matter or work. */
import {ORGANS} from './content.js';
import {LATE_ORGANS} from './late-content.js';
const rows=x=>Array.isArray(x)?x:[], finite=x=>Number.isFinite(x)&&x>=0, n=x=>finite(x)?x:0;
const measured=x=>finite(x)?x:null;
const definitions=[...ORGANS,...LATE_ORGANS];
const organFamilies={intake:['feeder','extractor','reef'],digestion:['refinery','furnace'],reserve:['core','reservoir'],circulation:['conduit','worldroot','carrier_gate'],growth:['nursery','mobile_nursery','void_nursery'],waste:['refinery','furnace']};
const metric=(label,value,unit='kg')=>({label,value:measured(value),unit});
const action=a=>a?.action?{label:a.name||a.label||'Review action',action:a.action,payload:structuredClone(a.payload||{kind:a.kind,id:a.id}),reason:a.reason||a.disabledReason||'',costKg:measured(a.costKg)}:null;
const stage=(id,label,description,metrics=[],extra={})=>({id,label,description,metrics,organs:[],actions:[],...extra});
export function bodyFlowView(s,view={},siteId=s?.selectedSite){
 const presented=rows(view.presentation?.mapSites).find(t=>t.id===siteId);
 // Never fall back from a dated report to the raw site's current inventory.
 if(!presented?.information?.current||!presented.discovered||presented.ruined||presented.owned!==true||!(presented.health>0)||s?.microbialOrigin&&s.microbialOrigin.stage!=='emerged')return null;
 const t=rows(s.sites).find(t=>t.id===siteId);if(!t)return null;
 const f=view.forecast||view,r=f.siteRates?.[siteId]||{},local=view.localHabitat?.siteId===siteId?view.localHabitat:null,q=local?.flow||r.communityDigestion||null;
 const holder=rows(view.communityHuntLedger?.digestion).find(h=>h.siteId===siteId),gut=local?.flow?measured(local.flow.heldKg):measured(holder?.gutKg);
 const waste=local?.flow?measured(local.flow.wasteKg):measured(holder?.wasteKg);
 const transfers=rows(f.transfers),incoming=transfers.filter(x=>x.to===siteId),outgoing=transfers.filter(x=>x.from===siteId);
 const jobs=rows(view.presentation?.projects||s.projects).filter(p=>p.siteId===siteId&&!['completed','cancelled','lost'].includes(p.status));
 const upkeepKeys=['fuel','arkSupply','healing','settlementUpkeep','dominionUpkeep','lifeWorldUpkeep','experienceWorldUpkeep','campaignFrontiersUpkeep','evolutionRegionsUpkeep','coexistenceOccupationUpkeep','hungerUpkeepTotal'];
 const maintenanceMeasured=upkeepKeys.some(k=>finite(r[k])),upkeep=maintenanceMeasured?upkeepKeys.reduce((v,k)=>v+n(r[k]),0):null;
 const stages=[
  stage('intake','Intake','Finite source material is removed here. It is not yet a second reserve.',[metric('Food remaining',presented.feedstock),metric('Gross intake',q?.extractionKgPerSecond,'kg/s')]),
  stage('digestion',gut!==null?'Digestion':'Processing',gut!==null?'Held raw food is broken down before assimilation.':'No separate gut is reported for this body; processing output enters its existing reserve.',[...(gut!==null?[metric('Held raw food',gut)]:[]),metric('Raw digestion',q?.digestionKgPerSecond,'kg/s'),metric('Recovered output',q?.usableKgPerSecond??r.gather,'kg/s')]),
  stage('reserve','Usable reserve','This is the existing local bank. Growth payments, fuel and outgoing circulation draw from it.',[metric('Stored usable material',presented.biomass),{label:'Net local change',value:Number.isFinite(r.biomassRate)?r.biomassRate:null,unit:'kg/s'},metric('Current ongoing draw',upkeep,'kg/s')]),
  stage('circulation','Circulation','Only measured transfers are shown. In-transit material is not an arrival.',[metric('Incoming',incoming.reduce((v,x)=>v+n(x.rate),0),'kg/s'),metric('Outgoing',outgoing.reduce((v,x)=>v+n(x.rate),0),'kg/s')],{connections:[...incoming.map(x=>({direction:'from',id:x.from,rate:n(x.rate)})),...outgoing.map(x=>({direction:'to',id:x.to,rate:n(x.rate)}))]}),
  stage('growth','Growth','These are actual paid projects, not completed anatomy or an extra material store.',[metric('Active paid projects',jobs.length,'projects')],{jobs:jobs.map(p=>({id:p.id,name:p.name||p.organId||p.kind||'Tissue work',progress:measured(p.progress),duration:measured(p.duration)}))}),
  stage('waste','Waste','Recorded digestion waste is separate from reserves and recoverable food. This does not add an inferred waste ledger.',[metric('Recorded digestive waste',waste),metric('Current digestion loss',finite(q?.digestionKgPerSecond)&&finite(q?.yield)?q.digestionKgPerSecond*(1-q.yield):null,'kg/s')])
 ];
 for(const x of stages){x.organs=definitions.filter(d=>organFamilies[x.id].includes(d.id)&&n(presented.organs?.[d.id])>0).map(d=>({id:d.id,name:d.name,count:n(presented.organs[d.id])}));}
 if(local){for(const a of rows(local.actions)){const id=a.kind==='maintenance'?'waste':a.kind==='metabolism'||a.id==='digestion'?'digestion':a.id==='transport'?'circulation':null;if(id)stages.find(x=>x.id===id).actions.push(action(a));}for(const a of rows(local.nodes).filter(x=>x.active).flatMap(x=>rows(x.actions)).filter(a=>['intake','flush'].includes(a.kind)))stages.find(x=>x.id===(a.kind==='flush'?'waste':'intake')).actions.push(action(a));}
 const flowActivity={intake:n(q?.extractionKgPerSecond)>0,digestion:n(q?.usableKgPerSecond??r.gather)>0,circulation:incoming.some(x=>n(x.rate)>0)||outgoing.some(x=>n(x.rate)>0),growth:jobs.some(j=>n(j.rate)>0),waste:n(q?.digestionKgPerSecond)>0&&finite(q?.yield)&&q.yield<1};
 const paused=!!(s.paused||s.event||s.ending||s.lifeStory?.pending),limiter=r.limitation||local?.flow?.limitation||(!Object.keys(r).length?'No current work forecast is available.':'');
 return {id:siteId,name:presented.name||t.name,scale:'local',paused,flowActivity,active:!paused&&n(q?.usableKgPerSecond??r.gather)>0,limiter,stages,edges:[['intake','digestion'],['digestion','reserve'],['reserve','circulation'],['reserve','growth'],['digestion','waste']],note:'Illustrative anatomy, not organ size or a material scale. Stocks are kg; flow rates are kg/s.'};
}
/** Own planetary node only; processing work is not falsely labelled edible yield. */
export function planetaryBodyFlowView(node,{paused=true,actionsByStage={}}={}){
 if(!node||!node.theaterId||!finite(node.tissueKg)||!(node.tissueKg>0))return null;
 const stages=[stage('intake','Finite source','Only the recorded local source is shown.',[metric('Regional source stock',node.sourceStockKg)]),stage('digestion','Shared processing','This work budget can serve ecology, people, samples or construction. It is not a measured food-output rate; no gut is modeled here.',[metric('Processing capacity',node.processingCapacityKgPerSecond,'kg/s'),metric('Last recorded processing work',node.processingRateKgPerSecond,'kg/s')]),stage('reserve','Reserve & fuel','Reserve and field fuel are separate local holdings.',[metric('Reserve',node.reserveKg),metric('Fuel',node.fuelKg),metric('Field upkeep',node.upkeepFuelKgPerSecond,'kg/s')]),stage('circulation','Freight','Current freight work is not a delivered cargo receipt.',[metric('Freight work',node.freightRateKgPerSecond,'kg/s')]),stage('growth','Developing tissue','Only matured tissue operates. Work is shared with other paid commitments.',[metric('Immature tissue',node.immatureKg),metric('Remaining maturation work',node.remainingMaturationWorkKg,'work-kg')]),stage('waste','Waste accounting','Local waste stock is not separately reported. Whole-network losses must not be presented as waste belonging to this one body.',[metric('Local waste stock',null)])];
 for(const x of stages)x.actions=rows(actionsByStage[x.id]).map(action).filter(Boolean);
 return {id:node.theaterId,name:node.name||node.theaterId,scale:'planetary',paused:!!paused,flowActivity:{intake:false,digestion:false,circulation:n(node.freightRateKgPerSecond)>0,growth:false,waste:false},active:!paused&&n(node.operatingFactor)>0&&n(node.processingRateKgPerSecond)>0,limiter:node.lastReason||node.workReason||'',stages,edges:[['intake','digestion'],['digestion','reserve'],['reserve','circulation'],['reserve','growth']],note:'A field-body schematic. Processing capacity is work, not recovered food. No additional gut or waste store is implied.'};
}
