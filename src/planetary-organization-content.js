/** Operational specialization, separate from anatomy, posture and cortex architecture. */
export const REGIONAL_SPECIALIZATIONS=Object.freeze([
 {id:'general',name:'General-purpose body',processing:1,freight:1,coordination:1,assaultSupport:1},
 {id:'digestive',name:'Digestive basin',processing:1.2,freight:.85,coordination:1,assaultSupport:1},
 {id:'coordination',name:'Coordination center',processing:.85,freight:1,coordination:1.15,assaultSupport:1},
 {id:'junction',name:'Transport junction',processing:.85,freight:1.2,coordination:1,assaultSupport:1},
 {id:'invasion',name:'Invasion front',processing:1,freight:.85,coordination:1,assaultSupport:1.15},
]);
export const ORGANIZATION_COSTS=Object.freeze({setupFuelPerKg:.01,workPerKg:.5,workFuelPerKg:.008,suppliedSeconds:60});
export const COORDINATION_MODES=Object.freeze([
 {id:'general',name:'Existing synchronization',rate:1,attention:1},
 {id:'recovery-first',name:'Recovery-first synchronization',rate:.9,attention:1.1},
 {id:'phase-lock',name:'Phase-locked synchronization',rate:1.15,attention:1.15},
]);
/** Three opportunities on the same finite object, not three replenishing targets. */
export const HUNT_ENCOUNTERS=Object.freeze([
 {id:'mineral',name:'Exposed mineral face',cargo:'mineralKg',description:"The exposed hard material would yield a mineral-heavy load. Giving it priority leaves less of the same capture budget for water and carbon."},
 {id:'water',name:'Water-bearing fracture',cargo:'waterKg',description:"Frozen water lies exposed in a fracture. Loading more of it means leaving some mineral and carbon behind."},
 {id:'carbon',name:'Carbonaceous mantle',cargo:'carbonKg',description:"Carbonaceous material lies loose in the outer mantle. It can be carried as cargo, but cannot be eaten; taking it displaces other material."},
]);
export const ARTERY_LUMENS=Object.freeze([{id:'general',name:'Open lumen',throughputFactor:1,damageFactor:1},{id:'sheathed',name:'Sheathed conduit',throughputFactor:.75,damageFactor:.7}]);
