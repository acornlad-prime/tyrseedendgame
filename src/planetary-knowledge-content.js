/** Bounded purposes and actual biological sources; these are not new mutations. */
export const PLANETARY_RECON_QUESTIONS=Object.freeze([
 {id:'supply',name:'Where is supply still moving?',channel:'heat',known:"Heat distinguishes a productive, active approach from quiet ground. Reserves hidden beneath it remain uncounted."},
 {id:'approach',name:'Which approach is defended?',channel:'chemical',known:"Chemical residue marks recent use of an approach, but leaves concealed defenders and distant reinforcements unobserved."},
 {id:'landing',name:'Can a body survive this landing?',channel:'pressure',known:"A pressure sounding covers the crossing you sampled. Other depths and weather conditions still need their own evidence."},
 {id:'site',name:'Is this source worth a route?',channel:'chemical',known:"Ecological traces support an estimate of local biological value. They establish no ownership and do not locate every named site."},
]);
export const PLANETARY_RECON_DEPTHS=Object.freeze([
 {id:'quick',name:'Quick trace',surveySeconds:30,workFuelPerKgSecond:.00006,description:"Take a brief reading for a broad estimate with less exposure."},
 {id:'deep',name:'Repeated close reading',surveySeconds:120,workFuelPerKgSecond:.00012,description:"Keep tissue exposed for repeated local readings and a narrower estimate."},
]);
export const PLANETARY_CAPABILITY_SOURCES=Object.freeze([
 {id:'forest-soil',theaterId:'af_central',name:'Congo forest-soil food web',categories:['forest','soil'],mutations:['forest_gatherer','buried-nodes'],alternate:"Harvest another forest source to obtain these same patterns. For a different paid form of surface defense, use protective membranes."},
 {id:'dryland-film',theaterId:'oc_australia',name:'Australian dryland microbial films',categories:['arid','stress-microbial'],mutations:['arid-dormancy','radiation-repair'],alternate:"A surviving arid source can still supply this branch. Sacrificial layers offer a separate, costly defense against heat; neither option makes the body immune to radiation."},
 {id:'southern-abyssal-web',theaterId:'ocn_southern',name:'Southern Ocean lightless food web',categories:['deep'],mutations:['abyssal_frames'],bootstrapSourceIds:['an_refuges'],alternate:"Send a one-use probe from the Antarctic body, committing exactly 1,012 kg: 1,000 kg of sampling tissue plus a 12 kg pressure shell that is consumed. Fund its outward passage, exposed analysis and return. It carries no cargo and holds no ground; learning marine circulation remains a separate requirement."},
 {id:'abyssal-web',theaterId:'ocn_n_atlantic',name:'North Atlantic lightless food web',categories:['deep'],mutations:['abyssal_frames'],alternate:"Gather the same evidence through a maintained abyssal route. Armor and interceptor anatomy provide less specialized protection, but cannot confer pressure tolerance."},
]);
export const PLANETARY_KNOWLEDGE_LIMITS=Object.freeze({version:2,maxRecords:32,reportLifetime:600});
