import {PLANETARY_COGNITION as C} from './planetary-cognition-content.js';
import {PLANETARY_NEURAL_SUPPORT as N} from './planetary-neural-support-content.js';
import {PLANETARY_METABOLISM as M} from './planetary-metabolism-content.js';
import {PLANETARY_AWAKENING as A, awakeningStage, awakeningAttentionFor} from './planetary-awakening-content.js';
import {BIOLOGICAL_PASSAGES} from './planetary-biological-routes.js';
const rows=x=>Array.isArray(x)?x:[],n=x=>Number.isFinite(x)?Math.max(0,x):0,sum=x=>x.reduce((a,b)=>a+n(b),0);
/** A read-only counterfactual, not a scheduler: keep today's actual connections
 * and orders, finish already-paid tissue, and supply it. Never purchase or merge. */
export function planetaryCommittedProjectForecast(v,holderId){
 const native=v.cognition?.commitmentForecasts?.[holderId];if(native)return native;
 const attention=v.cognition?.attention,component=rows(attention?.components).find(c=>rows(c.holderIds).includes(holderId)||!rows(c.holderIds).length&&c.id===holderId);
 if(!component||!Number.isFinite(component.capacity)||!Number.isFinite(component.demand))return {available:false,omissions:['No connected attention report is available.'],futurePeakAttention:null,completionSeconds:null};
 const ids=new Set(rows(component.holderIds).length?component.holderIds:[holderId]),inComponent=id=>ids.has(id),currentRows=rows(attention.rows).filter(r=>r.componentId===component.id||!r.componentId&&inComponent(r.holderId||r.theaterId)),replacements=new Map(),projects=[],omissions=[];
 let restoredCapacity=0,developingCapacity=0;
 const coefficients=v.neuralSupport?.coefficients||N;
 for(const h of rows((v.neuralSupport||v.cognition?.support)?.holders).filter(h=>inComponent(h.holderId||h.id))){
  const neural=n(h.humanRetainedEquivalentMinds)+n(h.grownEquivalentMinds),support=n(h.supportEquivalentMinds),mature=Math.min(neural,support),paid=Math.min(neural+n(h.developingKg)/C.personKg+n(h.developingGrownKg)/coefficients.grownKgPerEquivalent,support+n(h.developingSupportKg)/coefficients.supportKgPerEquivalent);
  restoredCapacity+=Math.max(0,mature-n(h.effectiveEquivalentMinds))*C.attentionPerEquivalent;developingCapacity+=Math.max(0,paid-mature)*C.attentionPerEquivalent;
  projects.push({id:`neural:${h.holderId||h.id}`,kind:'neural',label:'Paid neural tissue',holderId:h.holderId||h.id,paidKg:n(h.supportKg)+n(h.grownKg)+n(h.matureKg)+n(h.developingKg)+n(h.developingSupportKg)+n(h.developingGrownKg),remainingWorkKg:Number.isFinite(h.remainingNeuralWorkKg)?h.remainingNeuralWorkKg:null,biologicallyMature:n(h.developingKg)?null:n(h.developingSupportKg)+n(h.developingGrownKg)>0?(rows(h.developmentBroods).length&&rows(h.developmentBroods).every(b=>Number.isFinite(b.biologicalSecondsRemaining))?rows(h.developmentBroods).every(b=>b.biologicalSecondsRemaining<=0):null):true,workingFactor:mature?n(h.effectiveEquivalentMinds)/mature:null,fullUpkeepFuelKgPerSecond:Number.isFinite(h.dedicatedFullUpkeepFuelKgPerSecond)?h.dedicatedFullUpkeepFuelKgPerSecond:null});
 }
 const awakening=v.awakening,coupled=awakening?.integration?.enabled||awakening?.hunt?.active;
 for(const stage of rows(awakening?.stages))for(const c of rows(stage.components).filter(c=>inComponent(c.theaterId))){
  const d=awakeningStage(stage.id),id=`awakening:${stage.id}:${c.theaterId}`,work=Number.isFinite(c.workKg)&&Number.isFinite(c.livingKg)?Math.max(0,c.livingKg*A.workPerKg-c.workKg)+n(c.scaffoldDamagedKg)*A.workPerKg:null;
  projects.push({id,kind:'awakening',label:d?.organ||'Paid planetary organ',holderId:c.theaterId,paidKg:n(c.livingKg),remainingWorkKg:work,biologicallyMature:Number.isFinite(c.ageFactor)?c.ageFactor>=1:null,workingFactor:Number.isFinite(c.operating?.factor)?c.operating.factor:null,fullUpkeepFuelKgPerSecond:n(c.livingKg)*A.upkeepPerKgSecond*(stage.mode==='active'?1:A.localUpkeepFactor)});
  if(d&&stage.mode==='active'&&!coupled&&Number.isFinite(c.livingKg)&&currentRows.some(r=>r.id===id))replacements.set(id,awakeningAttentionFor(c.livingKg*d.workloadPerKg*d.precision*(stage.id==='cortex'&&awakening.architecture==='distributed'?1.15:1)*(awakening.integration?.mode==='sequential'?.075:.3)));
 }
 if(coupled)omissions.push('Hunt and planetary coordination share an attention floor. Their present demand is kept; their later redistribution is not included.');
 for(const t of rows(v.theaters).filter(t=>inComponent(t.id||t.theaterId))){
  const id=t.id||t.theaterId;
  if(n(t.immatureKg)>0)projects.push({id:`body:${id}`,kind:'body',label:'Growing body',holderId:id,paidKg:n(t.immatureKg),remainingWorkKg:Number.isFinite(t.remainingMaturationWorkKg)?t.remainingMaturationWorkKg:null,biologicallyMature:false,workingFactor:null,fullUpkeepFuelKgPerSecond:null});
  for(const a of rows(t.fixedAnatomy)){const broods=rows(a.broods);if(!broods.length)continue;projects.push({id:`anatomy:${a.id}`,kind:'anatomy',label:'Rooted anatomy',holderId:id,paidKg:sum(broods.map(b=>b.capitalKg)),remainingWorkKg:sum(broods.map(b=>Math.max(0,n(b.capitalKg)*M.maturationWorkPerKg-n(b.workKg)))),biologicallyMature:false,workingFactor:null,fullUpkeepFuelKgPerSecond:sum(broods.map(b=>b.capitalKg))*M.upkeepFuelKgPerTissueKgSecond});}
 }
 for(const l of rows(v.links))for(const b of rows(l.constructionBroods).filter(b=>inComponent(b.payerTheaterId)))projects.push({id:`artery:${l.id}:${b.id}`,kind:'artery',label:'Paid artery growth',holderId:b.payerTheaterId,paidKg:n(b.capitalKg),remainingWorkKg:Math.max(0,n(b.capitalKg)*M.maturationWorkPerKg*(BIOLOGICAL_PASSAGES[l.passageId||'surface']?.workFactor||1)-n(b.workKg)),biologicallyMature:Number.isFinite(b.readyAt)&&Number.isFinite(v.elapsed)?b.readyAt<=v.elapsed:null,workingFactor:null,fullUpkeepFuelKgPerSecond:n(b.capitalKg)*M.linkUpkeepFuelPerKgSecond});
 // Owner-authored completed rows override derived rows, by stable identity.
 for(const r of rows(attention.committedRows).filter(r=>inComponent(r.holderId||r.theaterId)))if(typeof r.id==='string'&&Number.isFinite(r.completedDemand))replacements.set(r.id,n(r.completedDemand));
 let demand=n(component.demand);for(const [id,completed] of replacements){const current=currentRows.find(r=>r.id===id);demand+=completed-n(current?.demand);}
 const capacity=n(component.capacity)+restoredCapacity+developingCapacity;
 omissions.push('Future feeding, fighting, shipments and new purchases are not added. Native support newly grown in ordinary bodies is not credited as extra capacity. Ordinary body and rooted-anatomy workload stays at today’s demand unless its owner reports a completed row.','New arteries do not join disconnected minds in this forecast. Restore and recheck the actual route.','Work and upkeep shown cover the listed paid tissue, not every future expense. Retained-human development work is not reported here.');
 return {available:true,componentId:component.id,holderIds:[...ids],current:{demand:n(component.demand),capacity:n(component.capacity),shortfall:Math.max(0,n(component.demand)-n(component.capacity))},completed:{demand:Math.max(0,demand),capacity,shortfall:Math.max(0,demand-capacity)},restoredCapacity,developingCapacity,projects,replacedDemandIds:[...replacements.keys()],knownRemainingWorkKg:sum(projects.map(p=>p.remainingWorkKg)),knownRemainingWorkFuelKg:sum(projects.map(p=>p.remainingWorkKg))*M.processingFuelKgPerRawKg,knownFullUpkeepFuelKgPerSecond:sum(projects.map(p=>p.fullUpkeepFuelKgPerSecond)),complete:false,omissions,futurePeakAttention:null,completionSeconds:null};
}
