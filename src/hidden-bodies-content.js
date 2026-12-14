/** Paid local anatomy. These modes never mint hosts, food, knowledge or territory. */
export const HIDDEN_BODY_RULES=Object.freeze({version:1,activeLimit:32,recentHistory:64,hostOrganicKg:45,conversionYield:.65,emergenceSeconds:30,implantSeconds:20,travelSecondsPerEdge:30,inspectionCost:8,inspectionSeconds:25,isolationSeconds:30,maxFoodPerHost:200});
export const HIDDEN_BODY_MODES=Object.freeze({
 impersonator:{id:'impersonator',name:'Maintained impersonator',minHosts:1,maxHosts:1,implantKg:4,targetKg:12,developmentSeconds:100,upkeepKgPerSecond:.035,defaultFoodKg:24,description:"Build a paid outer contour, breath valve and tendon control around a coerced living host. Ordinary-looking movement consumes carried food and limits growth. The body acquires neither the host's personality nor its memories."},
 colony:{id:'colony',name:'Rooted hidden cell',minHosts:1,maxHosts:3,implantKg:3,targetKg:10,developmentSeconds:120,upkeepKgPerSecond:.022,defaultFoodKg:22,description:"Bring a small living cohort to a known place and anchor its parasite tissue there. The rooted cells grow slowly and cannot move again. Extending the network requires additional hosts and a separate payment for each cell."},
});
export const HIDDEN_JOB_KINDS=Object.freeze(['recon','prepare','sabotage','access']);
export const HIDDEN_BODY_STATUSES=Object.freeze(['implanting','growing','concealed','travelling','working','isolated','emerging','emerged','purged','abandoned','destroyed']);
