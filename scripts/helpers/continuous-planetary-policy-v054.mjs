/** Bounded same-life planetary decisions. Quotes are read-only; only the campaign
 * driver executes returned public commands. No projected tissue is spendable. */
import {getView,quotePlanetaryInvasion} from '../../src/engine.js';
import {PLANETARY_COGNITION,PLANETARY_COGNITION_FOCUS} from '../../src/planetary-cognition-content.js';
import {continuousMarineStudyDecision,continuousSouthernLandfall} from './continuous-marine-policy-v054.mjs';
const rows=x=>Array.isArray(x)?x:[];
const num=x=>Number.isFinite(x)?Math.max(0,x):0;
const active=o=>['deploying','fighting','returning','custody'].includes(o.status);
const review=(reason,details={})=>({stop:reason,milestone:'planetary-native-body-review',...details});
/** Reuse the native full-holder maintenance bill, including supported neural
 * anatomy and assigned arteries. A quiet rear body still has physical costs. */
export function continuousPlanetaryFuel(s,v,{quote=quotePlanetaryInvasion}={}){
 for(const b of rows(v.planetaryInvasion?.proof?.body?.nodes)){
  const r=s.planetaryMetabolism?.nodes?.[b.theaterId];if(!r)continue;
  const bill=rows(v.planetaryInvasion?.theaters).find(t=>t.id===b.theaterId)?.localFuelMaintenance;
  const rate=num(bill?.fullHolderFuelKgPerSecond??b.upkeepFuelKgPerSecond),trigger=num(bill?.triggerFuelKg??rate*180),desired=num(bill?.desiredFuelKg??rate*1200);
  const order=r.standingHarvest,stock=num(s.planetaryTheaters?.theaters?.[b.theaterId]?.stockKg);
  // Renew only a real previously paid reserve-feeding direction. Never change
  // Hold, invent a source, reset unfinished work or launch a territorial order.
  // The one-kilogram driver spending floor leaves numerical residue untouched.
  if(num(r.reserveKg)+num(r.fuelKg)<rate*3600&&r.commitment==='resupply'&&num(order?.limitKg)>0&&num(order?.processedKg)>=num(order.limitKg)&&b.harvestAccess?.ok&&stock>1){
   const payload={theaterId:b.theaterId,commitment:'resupply',maxSourceKg:Math.min(stock,Math.max(1000,num(b.tissueKg)*20,num(b.processingCapacityKgPerSecond)*900)),confirm:true},q=quote(s,'planetary-metabolism-harvest',payload);
   if(q?.ok)return {action:'planetary-metabolism-harvest',payload,quote:q,desktop:false,why:'Renew this actually completed paid Resupply direction on native-accessible finite food while its combined local bank covers less than the chosen one-hour maintenance horizon. Hold and unfinished orders are unchanged.'};
  }
  if(num(r.fuelKg)>=trigger)continue;
  const amountKg=Math.min(num(r.reserveKg),Math.max(0,desired-num(r.fuelKg)));
  if(amountKg>0){const payload={theaterId:b.theaterId,amountKg},q=quote(s,'planetary-metabolism-refuel',payload);if(q?.ok)return {action:'planetary-metabolism-refuel',payload,quote:q,desktop:false,why:'Convert actual local reserve against this body’s native full-holder maintenance bill, including its paid neural anatomy and arteries.'};}
  if(num(r.fuelKg)<rate*30)return review('An actual living body lacks thirty seconds of full-holder fuel and spendable local resupply.',{theaterId:b.theaterId,fullHolderUpkeep:rate});
 }
 return null;
}
/** Native body workload math for the proposed geographic expansion order.
 * This read-only demand estimate is not earned cognition or future throughput. */
export function continuousExpansionDemand(s,v,id){
 const attention=v.planetaryInvasion?.cognition?.attention;
 const component=rows(attention?.components).find(c=>rows(c.holderIds).includes(id));
 if(!component)return null;
 const row=rows(attention.rows).find(r=>r.id===`body:${id}`),r=s.planetaryMetabolism?.nodes?.[id];
 if(!row||!r)return num(component.demand);
 const futureRoles={...r.roles};for(const brood of rows(r.broods))for(const [role,kg] of Object.entries(brood.roles||{}))futureRoles[role]=num(futureRoles[role])+num(kg);
 const neuralWork=rows(s.planetaryNeuralSupport?.holders?.[id]?.broods).reduce((n,b)=>n+num(b.kg),0);
 const developing=rows(r.broods).length?Math.min(num(futureRoles.freight)+num(futureRoles.synapse),neuralWork):num(row.developingActiveKg);
 const activeKg=['feeding','freight','assault','defense','infiltration'].reduce((n,k)=>n+num(futureRoles[k]),0)+developing;
 const focus=PLANETARY_COGNITION_FOCUS[s.planetaryCognition?.focus?.[id]||'routine'];
 const bodyDemand=(.1+activeKg/PLANETARY_COGNITION.activeKgPerAttention*num(row.precision||1))*focus.demand;
 return Math.max(num(component.demand),num(component.demand)-num(row.demand)+bodyDemand);
}
/** Pair real support and cortex only against measured component pressure.
 * Existing developing tissue is counted, never purchased a second time. */
export function continuousPlanetaryNeural(s,v,b,{quote=quotePlanetaryInvasion}={}){
 const id=b.theaterId,r=s.planetaryMetabolism?.nodes?.[id];
 const component=rows(v.planetaryInvasion?.cognition?.attention?.components).find(c=>rows(c.holderIds).includes(id));
 if(!r||!component)return null;
 const demand=Math.max(num(component.demand),continuousExpansionDemand(s,v,id)||0);
 const h=s.planetaryNeuralSupport?.holders?.[id]||{},broods=rows(h.broods);
 const support=num(h.supportKg)+broods.filter(x=>x.kind==='support').reduce((n,x)=>n+num(x.kg),0);
 const grown=num(h.grownKg)+broods.filter(x=>x.kind==='grown').reduce((n,x)=>n+num(x.kg),0);
 const reserve=num(b.availableReserveKg),supportUnits=support/20000,grownUnits=grown/30000;
 let action,amountKg;
 if(supportUnits>grownUnits+1e-7){action='planetary-neural-cortex-grow';amountKg=(supportUnits-grownUnits)*30000;}
 else if(grownUnits>supportUnits+1e-7){action='planetary-neural-support-grow';amountKg=(grownUnits-supportUnits)*20000;}
 else {
  if(broods.length)return null; // One fully-funded pair batch at a time, not per-tick top-ups.
  const status=rows(v.planetaryInvasion?.cognition?.support?.holders).find(x=>x.holderId===id);
  const matureEffective=status?num(status.effectiveEquivalentMinds):Math.min(num(h.supportKg)/20000,num(h.grownKg)/30000);
  const queuedCapacity=num(component.capacity)+Math.max(0,Math.min(supportUnits,grownUnits)-matureEffective)*2;
  if(demand<=num(component.capacity)*.9||queuedCapacity>=demand*1.5)return null;
  const units=Math.min(Math.ceil(Math.max(0,demand*1.5-queuedCapacity)/2),Math.floor(reserve/50000));
  if(units<1)return null;
  action='planetary-neural-support-grow';amountKg=units*20000;
 }
 // Reserve for the matching cortex is retained before starting support. The
 // chosen 900-second fuel runway includes the paid pair and construction work.
 const pairKg=action==='planetary-neural-support-grow'&&supportUnits>=grownUnits?amountKg*2.5:amountKg;
 const requiredFuel=(num(b.upkeepFuelKgPerSecond)+(support+grown+pairKg)*.00003)*900+pairKg*4*.008;
 if(reserve+1e-7<pairKg||num(r.fuelKg)<requiredFuel)return null;
 const payload={holderId:id,amountKg},q=quote(s,action,payload);
 return q?.ok?{action,payload,quote:q,desktop:false,why:'Pay measured local attention support and its matching cortex from actual reserve; developing anatomy is not current capacity.'}:null;
}
/** Respond to actual visible strategic warnings before routine growth or travel.
 * Use the native offered allocation; never credit projected interception. */
export function continuousPlanetaryWarning(s,v,{quote=quotePlanetaryInvasion}={}){
 const nuclear=v.planetaryInvasion?.nuclear,warnings=rows(nuclear?.warnings).slice().sort((a,b)=>a.impactAt-b.impactAt);
 for(const warning of warnings){
  if(rows(nuclear.responses).some(r=>r.strikeId===warning.id&&r.status==='active'))continue;
  for(const response of ['intercept','disperse']){
   const offer=rows(warning.responseOffers).find(o=>o.response===response&&o.quote?.ok);if(!offer)continue;
   const q=quote(s,offer.action,offer.payload);if(q?.ok)return {action:offer.action,payload:{...offer.payload},quote:q,desktop:false,why:'Respond to an actual strategic warning with native paid boundary tissue and fuel before routine commitments. Interception is not immunity.'};
  }
  return review('An actual nuclear warning has no affordable native response; review survival before advancing.',{warningId:warning.id,impactAt:warning.impactAt});
 }
 return null; // Existing paid responses may coexist with other native commitments.
}
export function continuousPlanetaryDecision(s,v,{quote=quotePlanetaryInvasion,theaterId:focusTheaterId=null,reviewedIndianResistance=false,reviewedPacificResistance=false,reviewedAtlanticResistance=false,reviewedPacificInterdiction=false,reviewedBasinLocalWork=false}={}){
 if(focusTheaterId&&!['an_refuges','ocn_s_atlantic','ocn_s_pacific','ocn_indian'].includes(focusTheaterId))return review('Choose only the reviewed Antarctic rear or one of the three actual circulation basins.');
 if(s.ending)return review('Never resume or replace an ended native life.');
 const warning=continuousPlanetaryWarning(s,v,{quote});if(warning)return warning;
 const nodes=rows(v.planetaryInvasion?.proof?.body?.nodes);
 const maintenance=continuousPlanetaryFuel(s,v,{quote});if(maintenance)return maintenance;
 const southernRaid=rows(s.planetaryWar?.assaults).find(o=>o.operationMode==='extracting-raid'&&o.sourceTheaterId==='ocn_southern'&&o.targetTheaterId==='sa_southern');
 if(southernRaid&&s.hiveMutations){
  const learned=rows(s.hiveMutations.learned).some(n=>n.id==='sacrificial-layers');
  if(!learned&&!rows(s.hiveMutations.jobs).some(n=>n.id==='sacrificial-layers')){
   const home=s.sites?.find(t=>t.id==='hollow');
   if(home?.biomass>=3000){const study=rows(getView({...structuredClone(s),selectedSite:'hollow'}).hiveMutations?.nodes).find(n=>n.id==='sacrificial-layers')?.quote;
    if(study?.kind==='learn'&&study.siteId==='hollow'&&!study.reason)return {action:'hive-mutation',payload:{kind:'learn',id:'sacrificial-layers',siteId:'hollow'},desktop:false,why:'Use actual received home biomass and earned protective prey evidence for the quoted thermal-layer study.'};
   }
  }
  if(learned&&!rows(s.planetaryMetabolism?.nodes?.ocn_southern?.expressions).some(e=>e.id==='sacrificial-layers')){
   const payload={theaterId:'ocn_southern',capability:'sacrificial-layers'},q=quote(s,'planetary-metabolism-adapt',payload);
   if(q?.ok)return {action:'planetary-metabolism-adapt',payload,quote:q,desktop:false,why:'Express paid thermal layers in the actual threatened body; increased upkeep and partial guard-dependent protection are not immunity.'};
  }
 }
 if(southernRaid&&active(southernRaid))return {wait:true,why:'The one paid Southern Cone industry raid is physically deploying, fighting or returning; warning responses retain priority.'};
 const b=focusTheaterId?nodes.find(n=>n.theaterId===focusTheaterId):nodes.find(n=>n.theaterId==='sa_southern')||nodes.find(n=>n.theaterId==='ocn_southern')||nodes.find(n=>n.theaterId==='an_refuges');
 if(!b)return review('Review the actual imported local body before issuing planetary orders.');
 const id=b.theaterId,r=s.planetaryMetabolism?.nodes?.[id];
 if(!r)return review('The current body view has no actual tissue owner.');
 if(focusTheaterId&&r.commitment==='hold'&&s.planetaryTheaters?.theaters?.[id]?.stockKg===0)return {wait:true,why:'This deliberately held source is genuinely exhausted; its supplied anatomy and paid neural work remain physical, while other sources may progress.'};
 let routeRiskReason='',deferAttackReview=false;
 if(focusTheaterId){const local=rows(v.planetaryInvasion?.theaters).find(t=>t.id===id),targets=rows(local?.pursuitTargets),pressure=num(local?.harvestAccess?.pressure);
  // Explicitly reviewed after actual Indian and Pacific patch victories.
  // These are harness choice budgets, not immunity or hidden-force reads.
  const links=rows(v.planetaryInvasion?.links).filter(l=>l.fromId===id||l.toId===id);
  const routeIntact=links.length>0&&links.every(l=>l.enabled&&l.capitalKg>0&&l.health===1&&num(l.lostKg)===0&&l.arteryAccess?.blocked===false&&l.arteryAccess?.blockadePowerKg===0);
  const quantifiedHumanContacts=targets.every(t=>Number.isFinite(t.equipmentUnits)&&t.equipmentUnits>=0);
  const budget=id==='ocn_indian'&&reviewedIndianResistance===true?{pressure:.25}:id==='ocn_s_pacific'&&reviewedPacificResistance===true?{pressure:.1}:id==='ocn_s_atlantic'&&reviewedAtlanticResistance===true?{pressure:.1}:null;
  const equipment=targets.reduce((n,t)=>n+num(t.equipmentUnits),0),area=Math.max(1,num(local?.initialAreaKm2??s.planetaryTheaters?.theaters?.[id]?.initialAreaKm2)),held=num(local?.controlledAreaKm2??s.planetaryTheaters?.theaters?.[id]?.controlledAreaKm2);
  const assault=num(r.roles?.assault)*.9,frontage=assault/20000*.7;
  // Relative exposure budgets use public geography and mature owned roles.
  // Multipliers are strategic margins, not predictions of doctrine or refill.
  const reviewed=budget&&pressure<=budget.pressure&&quantifiedHumanContacts&&(!targets.length||routeIntact)&&num(r.roles?.defense)>=equipment*40*Math.sqrt(held/area)*2&&assault>=equipment*40*Math.sqrt(frontage/area)*4;
  // Reviewed 148: these fleets did not hold our intact route. The 80:1
  // tissue/equipment margin is a driver risk heuristic, not predicted damage.
  const reviewedRoute=id==='ocn_s_pacific'&&reviewedPacificInterdiction===true&&pressure<=.1&&quantifiedHumanContacts&&num(r.roles?.defense)>=80*targets.reduce((n,t)=>n+num(t.equipmentUnits),0)&&links.length>0&&links.every(l=>l.enabled&&l.capitalKg>0&&l.health===1&&num(l.lostKg)===0&&l.arteryAccess?.blocked===false&&l.arteryAccess?.blockadePowerKg===0&&l.arteryAccess?.loadingFactor===1&&l.arteryAccess?.travelFactor===1);
  const localWork=reviewedBasinLocalWork===true&&['ocn_s_atlantic','ocn_s_pacific','ocn_indian'].includes(id)&&local?.harvestAccess?.guardedPace===1&&pressure<=.1&&links.length>0&&links.every(l=>l.enabled&&l.capitalKg>0&&l.health===1&&num(l.lostKg)===0&&l.arteryAccess?.blocked===false&&l.arteryAccess?.blockadePowerKg===0);
  deferAttackReview=!!localWork&&!(reviewed||reviewedRoute);
  if(localWork)routeRiskReason=' Current native local food access and intact unblocked routes permit bounded economic work; a new attack still requires its own posture review.';
  if(reviewedRoute)routeRiskReason=' Current public interdict contacts do not hold our intact route; retained defense meets the chosen risk margin, not a prediction of immunity.';
  if(rows(local?.nativePursuitTargets).length||(!(reviewed||reviewedRoute||localWork)&&(targets.some(t=>t.supplied)||pressure>0||budget&&targets.length>0)))return review('The focused body now has actually observed local resistance outside its reviewed bound; reassess tactics before continuing the growth loop.',{theaterId:id});
 }
 const lastLocal=rows(s.planetaryWar?.assaults).filter(o=>o.targetTheaterId===id&&o.objective==='territory'&&!active(o)).at(-1);
 const pursuit=rows(s.planetaryWar?.assaults).filter(o=>o.sourceTheaterId===id&&o.targetTheaterId===id&&o.objective==='pursuit').at(-1);
 if(pursuit&&pursuit.startedAt>=(lastLocal?.endedAt||0))return active(pursuit)?{wait:true,why:'The single explicitly paid pursuit resolves against its actual observed target; retain warning and maintenance priority, do not launch another attack.'}:review('The single paid pursuit ended; inspect actual target, casualties and returned fuel before any new combat.',{operationId:pursuit.id,status:pursuit.status,lostKg:pursuit.lostKg});
 if(lastLocal?.status==='withdrawn'){
  const recoveryCargo=rows(s.planetaryMetabolism?.shipments).find(sh=>sh.toId===id&&['reserve','fuel'].includes(sh.kind)&&sh.status==='travelling'&&sh.startedAt>=lastLocal.endedAt);
  if(recoveryCargo)return {wait:true,why:'The failed local assault is not repeated. Actual paid recovery supplies are travelling while warning responses and maintenance retain priority.'};
  return review('The latest local assault withdrew with unsustainable losses. Reassess actual force and recovery before any smaller repeat.',{operationId:lastLocal.id,lostKg:lastLocal.lostKg});
 }
 if(num(r.maintainedSeconds)===0&&s.elapsed===r.createdAt&&num(r.fuelKg)>0)return {wait:true,why:'Allow the actual newly imported paid body its first native supply and authority update before quoting an operation.'};
 const command=(action,payload,why)=>{const q=quote(s,action,payload);return q?.ok?{action,payload,quote:q,desktop:false,why:why+routeRiskReason}:null;};
 const upkeep=num(rows(v.planetaryInvasion?.theaters).find(t=>t.id===id)?.localFuelMaintenance?.fullHolderFuelKgPerSecond??b.upkeepFuelKgPerSecond),fuel=num(r.fuelKg),reserve=num(b.availableReserveKg),floor=upkeep*180;
 // This is a chosen survival margin, not a native unlock or invented reserve.
 if(fuel<floor&&reserve>0){
  const d=command('planetary-metabolism-refuel',{theaterId:id,amountKg:Math.min(reserve,Math.max(1,floor*2-fuel))},'Convert only actual spendable local reserve into maintenance fuel.');if(d)return d;
 }
 if(fuel<upkeep*30)return review('Actual body fuel is below thirty seconds of measured maintenance; inspect real resupply before waiting.',{fuelKg:fuel,upkeep});
 if(focusTheaterId?.startsWith('ocn_')&&!rows(r.expressions).some(e=>e.id==='marine-circulation')){
  return command('planetary-metabolism-adapt',{theaterId:id,capability:'marine-circulation'},'Pay marine circulation in this actually arrived basin body before local ecological work.')||review('The actual basin cannot yet fund or express its own marine circulation.',{theaterId:id});
 }
 if(!focusTheaterId){const marine=continuousMarineStudyDecision(s,v,{quote,continueAfterCrossing:true});if(marine)return marine;}
 if(id==='ocn_southern'){
  const rear=s.planetaryMetabolism?.nodes?.an_refuges,rearView=nodes.find(n=>n.theaterId==='an_refuges');
  if(rear&&rear.commitment!=='hold'&&!rearView?.harvestAccess?.ok&&!num(rearView?.immatureKg)&&!rows(s.planetaryWar?.assaults).some(o=>active(o)&&o.sourceTheaterId==='an_refuges')){
   const d=command('planetary-metabolism-hold',{theaterId:'an_refuges'},'Hold the rear body’s exhausted feeding intent, releasing unused work attention while preserving its actual anatomy, neural support and home garrison.');if(d)return d;
  }
 }
 if(!focusTheaterId&&id!=='sa_southern'){const landfall=continuousSouthernLandfall(s,v,{quote});if(landfall)return landfall;}
 if(id==='sa_southern'&&rows(s.hiveMutations?.learned).some(n=>n.id==='sacrificial-layers')&&!rows(r.expressions).some(e=>e.id==='sacrificial-layers')){
  const d=command('planetary-metabolism-adapt',{theaterId:id,capability:'sacrificial-layers'},'Pay this actually arrived body’s own learned thermal-layer expression; retain actual local guards and accept higher upkeep.');if(d)return d;
 }
 const neural=continuousPlanetaryNeural(s,v,b,{quote});if(neural)return neural;
 const access=b.harvestAccess||{},order=r.standingHarvest;
 const stock=num(s.planetaryTheaters?.theaters?.[id]?.stockKg);
 const component=rows(v.planetaryInvasion?.cognition?.attention?.components).find(c=>rows(c.holderIds).includes(id));
 const overloaded=component&&component.demand>component.capacity*1.1;
 const remainingOrder=order?.enabled&&r.commitment!=='hold'&&num(order.limitKg)>num(order.processedKg)+1e-7;
 const expansionDemand=continuousExpansionDemand(s,v,id);
 // A conscious feeding disposition change, not an every-tick renewal: reserve
 // harvest finances cortex instead of endlessly growing a faster new workload.
 const pendingNeural=rows(s.planetaryNeuralSupport?.holders?.[id]?.broods).length>0;
 const commitment=overloaded?'resupply':r.commitment==='resupply'&&(remainingOrder||pendingNeural||component&&component.capacity<expansionDemand*1.2)?'resupply':'expand';
 if(access.ok&&stock>1&&order?.enabled&&r.commitment!==commitment){
  const limit=commitment==='resupply'?Math.max(50000,Math.max(0,component.demand*1.5-component.capacity)*25000-reserve)/.6:Math.max(1000,num(b.tissueKg)*20);
  const d=command('planetary-metabolism-harvest',{theaterId:id,commitment,maxSourceKg:Math.min(stock,limit),confirm:true},commitment==='resupply'?'Explicitly redirect bounded secured food into actual local reserve and fuel to finance the measured cognition shortfall.':'Resume bounded anatomical expansion after actual supported capacity catches the measured workload.');if(d)return d;
 }
 // One finite order continues across genuinely secured patches; never reset its
 // processed counter each tick or pretend a depleted patch is productive.
 if(access.ok&&stock>1&&!remainingOrder){
  const d=command('planetary-metabolism-harvest',{theaterId:id,commitment,maxSourceKg:Math.min(stock,Math.max(1000,num(b.tissueKg)*20,commitment==='resupply'?num(b.processingCapacityKgPerSecond)*900:0)),confirm:true},'Pay one large finite ecological order on actual secured ground; same-mode resupply may continue during paid neural maturation without resetting an unfinished order.');if(d)return d;
 }
 if(access.ok&&remainingOrder&&num(b.processingCapacityKgPerSecond)>0)return {wait:true,why:'The actual bounded feeding order has accessible finite source and paid processing anatomy.'};
 if(access.ok&&r.roles?.feeding===0)return review('Accessible secured food remains but actual feeding anatomy is gone; restore paid local anatomy before any new territory attack.',{theaterId:id});
 const operations=rows(s.planetaryWar?.assaults).filter(active);
 if(operations.some(o=>o.sourceTheaterId===id))return {wait:true,why:'The actual paid local operation and its surviving tissue must complete the native return before reuse.'};
 // Let already-paid brood mature before reserving another force. Actual support
 // and fuel are required; a stalled brood is not permission to wait indefinitely.
 if(num(b.immatureKg)>1e-7){
  if(num(r.roles?.freight)>0&&num(r.roles?.synapse)>0)return {wait:true,why:'Actual immature tissue has mature freight, synapse and fuel for native biological development.'};
  return review('Actual brood lacks mature freight or synapse support.');
 }
 if(stock<=0)return review(`The finite ${id} source is exhausted; inspect actual adjacent passage and supplied founder quotes.`);
 const t=s.planetaryTheaters?.theaters?.[id],unheld=Math.max(0,num(t?.initialAreaKm2)-num(t?.controlledAreaKm2));
 if(deferAttackReview)return review('Existing local economic work may continue, but this witnessed posture requires review before a new territorial attack.',{theaterId:id});
 const assaultKg=Math.max(0,num(r.roles?.assault)*.9);
 if(assaultKg<1000)return review('Actual available assault tissue cannot meet the native 1000 kg minimum.',{assaultKg});
 // Preserve every defensive kg and ten percent of assault roles at the body.
 // Scale only with actual mature anatomy; use 70% of native occupation capacity.
 const payload={sourceTheaterId:id,targetTheaterId:id,assaultKg,infiltrationKg:0,defenseKg:0,fuelKg:0,objective:'territory',areaKm2:Math.min(unheld,assaultKg/20000*.7)};
 if(!(payload.areaKm2>0))return review('All local ground is held; inspect the real neighboring passage before wider expansion.');
 const probe=quote(s,'planetary-assault',payload);
 if(!(probe?.minimumFuel>0))return review('Current native assault prerequisites require review.',{blockers:[probe?.reason||'No current fuel quote']});
 payload.fuelKg=probe.minimumFuel*1.25;
 if(fuel-payload.fuelKg<floor)return review('The actual assault fuel would consume the chosen local maintenance margin.',{requiredFuelKg:payload.fuelKg,maintenanceMarginKg:floor,fuelKg:fuel});
 return command('planetary-assault',payload,'Commit actual mature local assault tissue and quoted carried fuel to a bounded new feeding patch; retain all boundary tissue.')||review('The fully funded current native assault quote rejected the operation.');
}
