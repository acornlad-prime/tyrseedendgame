// Thin living network tissue, not solid flesh filling every square kilometre.
export const PLANETARY_SCALE = Object.freeze({densityKgPerKm2:500000,seedAreaKm2:.001,seedCost:1500,growthKgPerKm2Second:1000,extractionKgPerKm2Second:2400,renewalKgPerKm2Second:2000,upkeepKgPerKm2Second:10,serviceKgPerPersonSecond:.001,yield:.8,maxDistricts:192,maxLinks:192});
export const PLANETARY_ROLES = Object.freeze(['cultivation','circulation','habitation','industry','cognition','defense']);
export const PLANETARY_MODES = Object.freeze(['service','occupation','conversion']);
export const DOMAIN_CENTRES = Object.freeze({europe:[51,20],africa:[2,20],asia:[35,95],north_america:[45,-100],south_america:[-18,-60],oceania:[-25,135],antarctica:[-80,0],ocean:[0,-160]});
export const DOMAIN_NEIGHBORS = Object.freeze({europe:['asia','africa','north_america'],africa:['europe','asia','south_america','ocean'],asia:['europe','africa','north_america','oceania','ocean'],north_america:['europe','asia','south_america','ocean'],south_america:['north_america','africa','antarctica','ocean'],oceania:['asia','antarctica','ocean'],antarctica:['south_america','oceania','ocean'],ocean:['africa','asia','north_america','south_america','oceania','antarctica']});
export const PLANETARY_CONTINUITY_BANDS = Object.freeze([100000,1000000,10000000,25000000,50000000,100000000,500000000,1000000000]);
