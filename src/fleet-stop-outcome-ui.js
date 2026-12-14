import {vesselDisplayName} from './vessel-display-ui.js';
/** Public result of an already accepted stop-repeat command, not a new order. */
export function fleetStopOutcome(vessel,sites=[],elapsed=0){
 if(!vessel)return null;
 const body=vessel.body,place=id=>sites.find(s=>s.id===id)?.name||'the recorded port';
 return {at:elapsed,title:`${vesselDisplayName(vessel)} · repeat route stopped`,detail:body?.voyage?`The passage already underway to ${place(body.voyage.to)} was not cancelled. Its cargo stayed aboard; this stop did not unload it, return it, or refund earlier spending. Previously delivered material stays ashore.`:`The vessel and its carried cargo stayed at ${place(body?.location)}. This stop did not unload cargo or order a return. Previously delivered material stays ashore.`};
}
