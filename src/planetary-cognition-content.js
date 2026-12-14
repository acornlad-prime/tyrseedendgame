/** Attention is the existing native resource, never a second brain currency.
 * These are distinct available tactics, not slots or a maximum army size.
 * Conditional idle retains paid preparation but consumes no work or attention. */
export const PLANETARY_COGNITION = Object.freeze({
 version:2,personKg:45,attentionPerEquivalent:2,activeKgPerAttention:100000,preparationSeconds:30,
 memoryHalfLifeSeconds:1800,minimumHistoricalConfidence:.35,
 paidProjectionSeconds:1,simpleInstinctFactor:.15,covertFeedingPerInfiltrationKg:4,
});
export const PLANETARY_COGNITION_PLANS = Object.freeze([
 {id:'warning-dispersal',name:'Prepare to scatter',category:'operations',complexity:1,attention:1,workKgPerSecond:4,preparationWorkKgPerSecond:10,description:"Prepare to disperse when a warning arrives. Scattering and sheltering the tissue will still require paid work and fuel."},
 {id:'convoy-coordination',name:'Coordinate urgent supply',category:'transport',complexity:2,attention:2,workKgPerSecond:8,preparationWorkKgPerSecond:20,description:"Give powerless bodies first claim on fuel carried by this artery. Its loading capacity and travel speed are unchanged."},
 {id:'deceptive-feint',name:'Shape a misleading trail',category:'concealment',complexity:3,attention:3,workKgPerSecond:12,preparationWorkKgPerSecond:30,description:"Use infiltration tissue and remembered local conditions to lay a false trail. It cannot conceal destruction already witnessed."},
 {id:'covert-feeding',name:'Feed beneath notice',category:'concealment',complexity:2,attention:2,workKgPerSecond:6,preparationWorkKgPerSecond:15,description:"Slow feeding behind an infiltration screen. A small foothold may remain unnoticed; after an invasion is known, the screen only protects some feeding tissue from precise raids. Nuclear strikes can still reach the body."},
]);
export const PLANETARY_COGNITION_FOCUS = Object.freeze({
 focused:{name:'Focus here',weight:2,demand:1},
 routine:{name:'Share attention',weight:1,demand:1},
 instinct:{name:'Simple instincts',weight:.5,demand:.25},
});
