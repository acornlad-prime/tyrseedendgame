import {formatMass} from './physical-scale.js';

/** Current one-way quote plus an honest out-and-back budget. Never loads food. */
export function travelProvisionAdvice(group){
 if(group?.location?.kind==='travel')return '';
 const q=group?.movementQuote;
 if(!q||![q.reserve,q.duration,q.upkeep,group.biomass].every(Number.isFinite))return '';
 const departing=group.biomass+Math.max(0,q.automaticProvision||0);
 const consumed=q.duration*q.upkeep,arrival=Math.max(0,departing-consumed),roundTrip=q.reserve+consumed;
 return `<p class="travel-return-advice"><strong>${arrival+1e-8<q.reserve?'One-way provisions only.':'Return provisions at current travel rates.'}</strong> Expected arrival reserve: ${formatMass(arrival)}; starting a return currently requires ${formatMass(q.reserve)}. Carry at least ${formatMass(roundTrip)} before leaving to cover outward travel and that return requirement. Time ashore, injury or slower travel needs extra food. An unowned or depleted destination may not resupply you. Use Provision before moving; no extra food is loaded by this advice.</p>`;
}
