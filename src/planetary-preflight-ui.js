import {planetaryForceBudgetPanel} from './planetary-starter-budget-ui.js';
import {planetaryArteryPreflight,planetaryArteryPreflightPanel} from './planetary-artery-preflight.js';
import {planetaryRoutePreflight} from './planetary-route-preflight.js';
import {formatMass} from './physical-scale.js';
import {formatNativeDuration,formatWorkAttention} from './planetary-operation-status.js';
const rows=x=>Array.isArray(x)?x:[];
const finite=x=>Number.isFinite(x)&&x>=0;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const mass=x=>finite(x)?formatMass(x):'Not reported';
const budgetMass=x=>finite(x)?formatMass(x,{significantDigits:8}):'Not reported';
const first=(...xs)=>xs.find(finite);
const percent=x=>finite(x)?`${formatWorkAttention(x*100)}%`:'Not reported';
const row=(label,value)=>`<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`;
const fuelActions=new Set(['planetary-metabolism-ship','planetary-metabolism-found','planetary-metabolism-retreat','planetary-metabolism-harvest','planetary-metabolism-allocate','planetary-metabolism-adapt','planetary-metabolism-organization','planetary-metabolism-posture','planetary-metabolism-recycle-brood','planetary-metabolism-recycle-artery-construction']);
const reserveActions=new Set(['planetary-metabolism-grow','planetary-metabolism-link','planetary-metabolism-repair','planetary-neural-support-grow','planetary-neural-cortex-grow','planetary-awakening-resupply']);

/** Display only fields supplied by the native quote and the known local view.
 * A review never spends, sums disconnected stores, or advances its projection. */
export function planetaryPreflightModel(preview,view={}){
 if(!preview)return null;
 const q=preview.quote||{},p=preview.payload||{},action=preview.action||'';
 const sourceId=q.sourceTheaterId||q.fromId||q.holderId||q.theaterId||p.sourceTheaterId||p.fromId||p.holderId||p.theaterId;
 const ids=[...new Set([sourceId,...rows(q.components).map(c=>c.theaterId),...rows(q.supplies).map(c=>c.theaterId),...rows(q.sources).map(c=>typeof c==='string'?c:c.theaterId)].filter(Boolean))];
 const sources=ids.map(id=>{
  const t=rows(view.theaters).find(t=>t.id===id),organ=rows(view.awakening?.sources).find(s=>(s.id||s.theaterId)===id),organBill=rows(view.awakening?.maintenance?.sources).find(s=>s.theaterId===id);
  const attention=rows(view.cognition?.attention?.components).find(c=>rows(c.holderIds).includes(id));
  const incoming=rows(view.shipments).filter(s=>s.toId===id&&!s.returning&&s.kind!=='native-body-supply'&&['loading','travelling','waiting-window','departure-unobserved'].includes(s.status));
  return {id,name:t?.name||organ?.name||'Quoted source',reserveKg:t?.availableReserveKg,reserveReported:finite(t?.availableReserveKg),fieldFuelKg:t?.fuelKg,organFuelKg:organ?.fuelKg,organRate:organBill?.rateKgPerSecond,maintenance:t?.localFuelMaintenance,attention,incoming};
 });
 const costs=[];
 if(finite(q.costKg))costs.push({label:fuelActions.has(action)?'Paid now from field fuel':reserveActions.has(action)?'Paid now from local reserve':'Material committed now',value:mass(q.costKg)});
 if(finite(q.departureFuelKg))costs.push({label:'Departure fuel paid now',value:mass(q.departureFuelKg)});
 if(finite(q.workFuelKg))costs.push({label:'Further fuel as work advances',value:mass(q.workFuelKg)});
 if(finite(q.upkeepFuelKgPerSecond))costs.push({label:'Continuing upkeep',value:`${mass(q.upkeepFuelKgPerSecond)}/s`});
 if(finite(q.fuelKg)&&['planetary-assault','planetary-roundup','planetary-recon'].includes(action))costs.push({label:'Carried field fuel committed',value:mass(q.fuelKg)});
 const work=first(q.constructionWorkKg,q.maturationWorkKg,q.workKg,q.freightWorkKg),age=first(q.maturationSeconds,q.minimumMaturationSeconds,q.maturitySeconds);
 const timing=[];
 if(action==='planetary-assault'&&finite(q.duration)&&finite(q.route?.travelSeconds))timing.push({label:'Travel and work estimate',value:formatNativeDuration(q.route.travelSeconds+q.duration)}, {label:'Travel / work',value:`${formatNativeDuration(q.route.travelSeconds)} / ${formatNativeDuration(q.duration)}`});
 else if(finite(q.minimumLoadingSeconds)&&finite(q.minimumTravelSeconds))timing.push({label:'Minimum loading plus travel',value:formatNativeDuration(q.minimumLoadingSeconds+q.minimumTravelSeconds)});
 else if(finite(q.duration))timing.push({label:finite(q.loadingCapacityKgPerSecond)?'Current loading, queue and travel estimate':'Operation estimate',value:formatNativeDuration(q.duration)});
 if(finite(work))timing.push({label:'This order’s shared work',value:`${formatWorkAttention(work)} work-kg`});
 if(finite(q.queuedConstructionWorkKg))timing.push({label:'Already queued construction',value:`${formatWorkAttention(q.queuedConstructionWorkKg)} work-kg`});
 if(finite(q.constructionCapacityKgPerSecond))timing.push({label:'Current construction allocation',value:`${formatWorkAttention(q.constructionCapacityKgPerSecond)} work-kg/s`});
 if(finite(q.minimumConstructionSeconds))timing.push({label:'Current queue and construction estimate',value:formatNativeDuration(q.minimumConstructionSeconds)});
 if(finite(age))timing.push({label:'Minimum development time',value:formatNativeDuration(age)});
 const requested=[['assaultKg','Assault tissue'],['infiltrationKg','Infiltration tissue'],['defenseKg','Boundary tissue'],['amountKg','Requested material'],['maxSourceKg','Feeding limit']].filter(([key])=>finite(q[key]??p[key])).map(([key,label])=>({label,value:mass(q[key]??p[key])}));
 const potential=finite(q.projectedSupportedEquivalentMinds)?{equivalents:q.projectedSupportedEquivalentMinds,attention:q.projectedSupportedEquivalentMinds*2}:null;
 return {artery:planetaryArteryPreflight(preview,view),route:planetaryRoutePreflight(preview,view),ok:q.ok===true&&!q.reason,reason:q.reason||q.message||'',sources,costs,timing,requested,role:q.role||p.role,attention:q.attentionProjection,attentionProjections:rows(q.attentionProjections),fuelBudget:finite(q.fuelBudget?.requiredFuelKg)?q.fuelBudget:null,budgets:rows(q.budgets).length?q.budgets:finite(q.budget?.requiredKg)?[q.budget]:[],deployment:q.deployment,modeSources:rows(q.sources).filter(s=>finite(s?.projectedUpkeepKgPerSecond)),potential,minimumFuel:q.minimumFuel,fuelKg:q.fuelKg??p.fuelKg,setupSourceRatio:action==='planetary-metabolism-harvest'&&q.maxSourceKg>0&&finite(q.costKg)?q.costKg/q.maxSourceKg:null,bindingConstraint:q.bindingConstraint||q.idleReason||'',queueBlocked:q.constructionCapacityKgPerSecond===0&&work>0,estimatedAt:preview.at};
}

export function planetaryPreflightPanel(preview,view={}){
 const m=planetaryPreflightModel(preview,view);if(!m)return '';
 const source=m.sources.map(s=>`<article><h5>${esc(s.name)}</h5><dl class="invasion-metrics">${row('Spendable reserve after protection',s.reserveReported?mass(s.reserveKg):'Not reported for this source')}${row('Field fuel',mass(s.fieldFuelKg))}${finite(s.organFuelKg)?row('Dedicated organ fuel',mass(s.organFuelKg)):''}${finite(s.maintenance?.fullHolderFuelKgPerSecond)?row('Shared-body upkeep',mass(s.maintenance.fullHolderFuelKgPerSecond)+'/s'):''}${finite(s.maintenance?.maintenanceRunwaySeconds)?row('Fuel lasts at current upkeep',formatNativeDuration(s.maintenance.maintenanceRunwaySeconds)):''}${finite(s.organRate)?row('Separate organ upkeep',mass(s.organRate)+'/s'):''}${s.attention?row('Attention needed / available',`${formatWorkAttention(s.attention.demand)} / ${formatWorkAttention(s.attention.capacity)}`):''}</dl>${s.incoming.length?`<p>${s.incoming.length} incoming shipment${s.incoming.length===1?' is':'s are'} still on the way. Cargo becomes spendable after arrival.</p>`:''}</article>`).join('');
 const r=m.route;
 const route=r?`<section aria-label="Route supply and arrival"><h5>Fuel until arrival</h5>
 ${r.arrivalGapSeconds!==null?`<p${r.arrivalGapSeconds<0?' class="blocked-reason"':''}>${r.arrivalGapSeconds<0?`At current upkeep, destination fuel runs out ${esc(formatNativeDuration(-r.arrivalGapSeconds))} before arrival. Refuel there or fund an earlier delivery.`:`At current upkeep, destination fuel covers arrival with ${esc(formatNativeDuration(r.arrivalGapSeconds))} to spare.`}</p>`:'<p>Fuel until arrival cannot be compared yet. The arrival time or destination upkeep is unknown.</p>'}
 ${r.senderArrivalGapSeconds!==null&&r.senderArrivalGapSeconds<0?`<p class="blocked-reason">Sender fuel runs out ${esc(formatNativeDuration(-r.senderArrivalGapSeconds))} before this journey ends at current upkeep. Refuel the sender to keep loading and route support working.</p>`:''}
 ${r.sourceOperationalAfter===false?'<p class="blocked-reason">Moving this tissue removes required roles. Local processing will stop.</p>':''}
 <details data-key="preflight-route-supply"><summary>How this works: route fuel and arrival</summary><p>${esc(r.sourceName)} → ${esc(r.destinationName)}</p><dl class="invasion-metrics">${row('Departure fuel burned',mass(r.departureFuelKg))}${row('Fuel carried away',mass(r.carriedFuelKg))}${row('Sender fuel left after commitment',mass(r.sourceRemainingFuelKg))}${finite(r.sourceRunwaySeconds)?row('Sender fuel lasts at current upkeep',formatNativeDuration(r.sourceRunwaySeconds)):''}${finite(r.primaryArteryRate)?row('Artery upkeep included in sender bill',mass(r.primaryArteryRate)+'/s'):''}${row('Destination fuel now',mass(r.destinationFuelKg))}${finite(r.destinationRunwaySeconds)?row('Destination fuel lasts at current upkeep',formatNativeDuration(r.destinationRunwaySeconds)):''}${finite(r.arrivalSeconds)?row('Queue, loading and travel estimate',formatNativeDuration(r.arrivalSeconds)):''}${finite(r.fallbackArteryRate)&&r.fallbackArteryRate>0?row('Extra upkeep if the receiver must sustain the route',mass(r.fallbackArteryRate)+'/s'):''}</dl><p>These comparisons use current upkeep. Work, damage and route changes can consume more fuel. ${r.tissueCargo?'The sender uses its pre-departure bill; moving anatomy can change that bill. ':''}Artery upkeep is included once. Incoming fuel becomes available after arrival; fuel carried by tissue stays with that body in transit.</p></details></section>`:'';
 const projections=m.attentionProjections.length?m.attentionProjections:m.attention?[m.attention]:[];
 const seen=new Set();
 const attention=projections.filter(p=>{const id=p.projected?.componentId;if(id&&seen.has(id))return false;if(id)seen.add(id);return true;}).map(p=>{const a=p.current,b=p.projected;return a&&b?`<p><strong>Attention after this order${p.holderId?` · ${esc(m.sources.find(s=>s.id===p.holderId)?.name||'Quoted source')}`:''}:</strong> demand ${formatWorkAttention(a.demand)} → ${formatWorkAttention(b.demand)}; capacity ${formatWorkAttention(a.capacity)} → ${formatWorkAttention(b.capacity)}. Work allocation ${percent(a.frontFactor)} → ${percent(b.frontFactor)}. ${b.connectedToHome?'Connected to the central mind.':'Only connected local tissue can think for this body.'}</p>`:'';}).join('');
 const detailedTiming=new Set(['Travel / work','This order’s shared work','Already queued construction','Current construction allocation']);
 const timing=m.timing.filter(x=>!detailedTiming.has(x.label));
 return `<section class="planetary-preflight" aria-label="Local cost and bottleneck preflight"><h4>Before you commit</h4>
 ${!m.ok?`<p class="blocked-reason"><strong>Unavailable:</strong> ${esc(m.reason||'This order is unavailable. Review its requirements.')}</p>`:''}
 ${m.role?`<p>Selected role: ${esc(m.role==='defense'?'boundary':m.role)}.</p>`:''}
 <dl class="invasion-metrics">${[...m.requested,...m.costs,...timing].map(x=>row(x.label,x.value)).join('')}</dl>
 ${finite(m.minimumFuel)?`<p>Minimum carried fuel: ${esc(mass(m.minimumFuel))}.${finite(m.fuelKg)?` Selected ${esc(mass(m.fuelKg))}; ${m.fuelKg>=m.minimumFuel?'margin above minimum':'shortfall'} ${esc(mass(Math.abs(m.fuelKg-m.minimumFuel)))}.`:''} Long fights and delays need more.</p>`:''}
 ${m.setupSourceRatio>1?`<p class="blocked-reason">Setup fuel exceeds all the raw food in this feeding limit. The full setup fee still applies.</p>`:''}
 ${m.fuelBudget?`<h5>Fuel needed here</h5><p>Required ${esc(budgetMass(m.fuelBudget.requiredFuelKg))}; available ${esc(budgetMass(m.fuelBudget.availableFuelKg))}; shortfall ${esc(budgetMass(m.fuelBudget.shortfallKg))}.${finite(m.fuelBudget.retainedMaintenanceFuelKg)?` Includes ${esc(budgetMass(m.fuelBudget.retainedMaintenanceFuelKg))} kept here for upkeep.`:''} Processing and ongoing upkeep need further fuel.</p>`:''}
 ${m.budgets.length?`<h5>Each source pays its share</h5><ul>${m.budgets.map(b=>`<li>${esc(m.sources.find(s=>s.id===b.theaterId)?.name||'Quoted source')}: requested ${esc(mass(b.requiredKg))}; spendable ${esc(mass(b.availableReserveKg))}; protected reserve ${esc(mass(b.reserveFloorKg??b.protectedReserveKg))}; shortfall ${esc(mass(b.shortfallKg))}.</li>`).join('')}</ul>`:''}
 ${m.queueBlocked?'<p class="blocked-reason">Construction has no work available. Restore supply or free shared work before this tissue can grow.</p>':''}
 ${m.bindingConstraint?`<p><strong>Holding this up:</strong> ${esc(m.bindingConstraint)}</p>`:''}
 ${attention}
 ${m.modeSources.length?`<ul>${m.modeSources.map(s=>`<li>${esc(m.sources.find(x=>x.id===s.theaterId)?.name||'Quoted source')}: organ upkeep ${esc(mass(s.currentUpkeepKgPerSecond))}/s → ${esc(mass(s.projectedUpkeepKgPerSecond))}/s.</li>`).join('')}</ul>`:''}
 ${m.potential?`<p>Planned growth: ${esc(formatWorkAttention(m.potential.equivalents))} useful equivalents = ${esc(formatWorkAttention(m.potential.attention))} attention. Developing: unavailable until mature and supplied.</p>`:''}
 ${planetaryForceBudgetPanel(preview,view)}${planetaryArteryPreflightPanel(m.artery)}${route}
 <details data-key="preflight-calculation"><summary>How this works: costs and timing</summary>
 ${finite(m.estimatedAt)?`<p>Reviewed at ${esc(formatNativeDuration(m.estimatedAt))} campaign time. Costs and access are checked again when you commit.</p>`:''}
 <dl class="invasion-metrics">${m.timing.filter(x=>detailedTiming.has(x.label)).map(x=>row(x.label,x.value)).join('')}</dl>
 ${m.setupSourceRatio>1?`<p>Setup uses ${esc(formatWorkAttention(m.setupSourceRatio))} kg fuel per kg raw food in the limit. ${m.deployment?.sourceSized?'This source-sized setup includes the minimum fee.':'The setup fee applies to this deployment.'} Recovered yield depends on processing the food.</p>`:''}
 ${m.fuelBudget&&finite(m.fuelBudget.retainedMaintenanceFuelKg)?'<p>Retained maintenance fuel stays in the body. It is part of the required balance, not a second immediate payment.</p>':''}
 <p>Growth, feeding and transport share work. Estimates assume continued supply and allocation. Biological development and construction must both finish.</p></details>
 ${source?`<details data-key="preflight-local-supply"><summary>How this works: local stores and upkeep</summary>${source}<p>Each source pays from its own stores. Incoming cargo, food still in the ground and distant reserves cannot cover a local shortfall. Fuel duration uses current upkeep; construction, travel and changing demand need more.</p></details>`:''}</section>`;
}
