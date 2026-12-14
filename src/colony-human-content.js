/** Bounded local contests over an infestation's actual tissue and dependencies. */
export const COLONY_HUMAN_RESPONSES=Object.freeze([
 {id:'surveillance',name:'Local surveillance',duration:20,supplyPerSecond:.012,description:"A stationed team uses supplies to trace the infestation it can see. Its report is dated and reaches only the local force."},
 {id:'containment',name:'Junction containment',duration:25,supplyPerSecond:.02,description:"Human forces close an observed colony junction. Tissue around it survives, but the colony must pay to reconnect the severed link."},
 {id:'supply-denial',name:'Supply denial',duration:30,supplyPerSecond:.025,description:"A supplied team attacks transport tissue at a junction it has observed. Damage there interrupts the field work dependent on that connection; the attack uses the team already present."},
 {id:'targeted-assault',name:'Targeted tissue assault',duration:35,supplyPerSecond:.04,description:"Local formations spend their supplies attacking the field they observed. Damage is limited by their strength and the local reports that survive."},
 {id:'inspection',name:'Remains and tissue inspection',duration:25,supplyPerSecond:.015,description:"Investigators examine a visible field or local lure. If they establish that a trail is false, that local knowledge is retained. It reveals nothing about a body that has left."},
]);
export const COLONY_INFESTATION_OBJECTIVES=Object.freeze([
 {id:'observation',name:'Observe the local response',costKg:.5,duration:15,effectSeconds:0,description:"Pay for local sensing. The dated report lists formations present at this place, with no access to distant reserves or secret orders."},
 {id:'supply',name:'Disrupt local supply handling',costKg:1.5,duration:25,effectSeconds:45,description:"Force one observed human operation to use more of its own supply for the same work. Its lost efficiency transfers no material to the colony."},
 {id:'command',name:'Disrupt local command',costKg:1,duration:25,effectSeconds:30,description:"Delay an observed human operation at this place. Fighting continues during the delay, with its ordinary casualties and supply costs."},
 {id:'evacuation-disruption',name:'Obstruct an evacuation route',costKg:2,duration:30,effectSeconds:30,description:"Hold up an observed convoy at its source. This order moves or kills nobody. The convoy's owner continues to record its actual departures and arrivals."},
]);
export const COLONY_RESPONSE_LIMITS=Object.freeze({responses:128,objectives:128,decoys:64,reports:128,active:16,decisionSeconds:20,reportSeconds:600,decoySeconds:90,decoyCostKg:1,decoyPreparationSeconds:15});
