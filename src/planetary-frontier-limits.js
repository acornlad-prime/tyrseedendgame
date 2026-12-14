import {MEMBRANE_FORMS} from './planetary-frontier.js';
import {PLANETARY_METABOLISM as C} from './planetary-metabolism-content.js';
const rows=x=>Array.isArray(x)?x:[],n=x=>Number.isFinite(x)?Math.max(0,x):0,sum=xs=>xs.reduce((a,b)=>a+n(b),0),EPS=1e-7;
/** Pure diagnosis of the existing owner and its spending limits. A cap ending
 * absorption does not cancel paid construction, refund tissue or end transit. */
export function planetaryFrontierLimits(r,elapsed,{link=null,sourceKg=null,upkeepKgPerSecond=0,accessOk=true,availableWorkKg=null,extractionFactor=1,workPerKg=C.maturationWorkPerKg,supplied=true}={}){
 const f=r?.frontier,a=rows(r?.fixedAnatomy).find(a=>a.id===f?.anatomyId);if(!f||!a)return null;
 const connection=f.goal.kind==='connection',broods=connection?rows(link?.constructionBroods).filter(b=>b.frontierId===f.id):rows(a.broods);
 const materialHeldKg=connection?n(link?.capitalKg)+sum(rows(link?.constructionBroods).map(b=>b.capitalKg)):n(a.capitalKg)+sum(broods.map(b=>b.capitalKg));
 const goalKg=f.goal.kind==='watershed'?n(f.goal.amount)*n(MEMBRANE_FORMS[a.form]?.densityKgPerKm2):n(f.goal.amount),tissueGapKg=Math.max(0,goalKg-materialHeldKg),sourceAreaGapKm2=f.goal.kind==='watershed'?Math.max(0,f.goal.amount-f.sourceAreaKm2):0;
 const tissueBudgetKg=Math.max(0,f.tissueKgCap-f.committedKg),sourceBudgetKg=Math.max(0,f.sourceKgCap-f.processedKg),workFuelBudgetKg=Math.max(0,f.fuelKgCap-f.fuelSpentKg),workRemainingKg=sum(broods.map(b=>Math.max(0,b.capitalKg*workPerKg-b.workKg))),pendingKg=sum(broods.map(b=>b.capitalKg));
 const deadlineReached=elapsed>=f.deadlineAt,extensionEnabled=['active','wound'].includes(f.status)&&!deadlineReached;
 const needsNewTissue=tissueGapKg>EPS&&tissueBudgetKg>EPS,needsSource=sourceAreaGapKm2>EPS||needsNewTissue;
 const spendableReserveKg=Math.max(0,n(r.reserveKg)-n(f.reserveFloorKg)),maintenanceRefuelKg=extensionEnabled&&accessOk&&supplied?Math.min(spendableReserveKg,Math.max(0,n(upkeepKgPerSecond)*120-n(r.fuelKg))):0,reserveAboveFloorKg=spendableReserveKg-maintenanceRefuelKg,safeFuelKg=Math.max(0,n(r.fuelKg)+maintenanceRefuelKg-n(upkeepKgPerSecond)*30);
 const reasons=[];
 if(deadlineReached)reasons.push({kind:'deadline',text:'The approved growth deadline has been reached. Review a new bounded direction before further extension.'});
 if(workFuelBudgetKg<=EPS)reasons.push({kind:'work-fuel-cap',text:'The approved extension and construction fuel budget is exhausted. More local fuel alone does not enlarge this authorization.'});
 if(tissueBudgetKg<=EPS&&tissueGapKg>EPS)reasons.push({kind:'tissue-cap',text:'The approved new-tissue limit is reached before the chosen tissue goal. Review a new bounded tissue budget; existing paid anatomy remains.'});
 if(sourceBudgetKg<=EPS&&needsSource)reasons.push({kind:'source-cap',text:'The approved source-input cap is exhausted. This direction cannot absorb more source under its current authorization.'});
 if(sourceKg!==null&&sourceKg<=EPS&&needsSource)reasons.push({kind:'finite-source',text:'No finite source remains in this exact source account. Distant stock is not local access.'});
 if(!supplied)reasons.push({kind:'supply',text:'This front is not fully supplied for extension. Restore its actual living support and circulation before committing or absorbing more tissue.'});
 if(!accessOk)reasons.push({kind:'access',text:'The chosen local source is not currently accessible. Restore actual control and supplied access before absorption.'});
 if(safeFuelKg<=EPS)reasons.push({kind:'maintenance-floor',text:'Local field fuel is at its protected 30-second maintenance margin. Absorption cannot spend that margin.'});
 if((availableWorkKg!==null&&availableWorkKg<=EPS)||extractionFactor<=0)reasons.push({kind:'shared-work',text:'No supplied shared processing work is allocated to this extension now.'});
 const canAbsorb=extensionEnabled&&accessOk&&supplied&&needsSource&&sourceBudgetKg>EPS&&workFuelBudgetKg>EPS&&safeFuelKg>EPS&&(sourceKg===null||sourceKg>EPS)&&(availableWorkKg===null||availableWorkKg>EPS)&&extractionFactor>0;
 const canFundTissue=extensionEnabled&&accessOk&&supplied&&needsNewTissue&&reserveAboveFloorKg>EPS;
 const constructionAllowed=workRemainingKg>EPS&&!deadlineReached&&workFuelBudgetKg>EPS&&r.fuelKg>EPS;
 const biologicalWait=broods.some(b=>b.readyAt>elapsed),inTransitKg=sum(rows(f.perfusion?.cohorts).map(c=>c.amountKg));
 const pendingReason=workRemainingKg>EPS?'Already-paid anatomy still needs shared construction work and its existing fuel budget.':pendingKg>EPS&&biologicalWait?'The quoted tissue is already paid; biological development still has time remaining.':!needsSource&&pendingKg<=EPS?'The material goal needs no further tissue or food. Remaining work and development must still finish.':'';
 return {maintenanceRefuelKg,status:f.status,extensionEnabled,tissueGapKg,sourceAreaGapKm2,tissueBudgetKg,sourceBudgetKg,workFuelBudgetKg,workRemainingKg,pendingKg,canAbsorb,canFundTissue,constructionAllowed,biologicalWait,inTransitKg,reasons,pendingReason,canReviewHold:['active','wound'].includes(f.status),controllerAttention:['active','wound'].includes(f.status)?2+(f.perfusion?.path.length||0):0};
}
