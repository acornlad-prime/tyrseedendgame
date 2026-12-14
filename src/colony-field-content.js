/** Local colonial anatomy: no world-territory or population ownership. */
export const COLONY_FIELD_FAMILIES=Object.freeze([
 {id:'absorptive',name:'Absorptive mat',parts:[.65,.2,.1,.05],intake:1.4,yield:.72,description:'Broad intake surfaces gather finite ecological material; lightly protected.'},
 {id:'digestive',name:'Digestive bed',parts:[.55,.2,.2,.05],intake:.8,yield:.88,description:'Slower, higher-yield digestion keeps more ecological material in reserve.'},
 {id:'transport',name:'Transport cord',parts:[.15,.65,.15,.05],intake:.5,yield:.75,description:'Thick circulation supports downstream branches rather than maximizing local intake.'},
 {id:'coordination',name:'Coordination knot',parts:[.15,.2,.6,.05],intake:.4,yield:.75,description:'More coordination tissue supports local work; it is not global attention or a free cortex.'},
 {id:'shield',name:'Shield rind',parts:[.2,.2,.15,.45],intake:.6,yield:.75,description:'Protective tissue absorbs local surface injury before vulnerable feeding tissue.'},
 {id:'cryptic',name:'Cryptic mesh',parts:[.3,.3,.3,.1],intake:.55,yield:.78,description:'Thin, low-throughput branches expose less active surface; hidden does not mean undetectable.'},
]);
export const COLONY_FIELD_DENSITIES=Object.freeze({dense:{name:'Dense',intake:1,reach:1,exposure:1},spreading:{name:'Spreading',intake:.65,reach:2,exposure:1.4}});
export const COLONY_FIELD_SYSTEMS=Object.freeze(['feeding','transport','coordination','protective']);
export const COLONY_FIELD_TERMS=Object.freeze({minimumTissueKg:4,minimumReserveKg:1,maxPatches:128,maxPerSite:24,workPerTissueKg:2,workFuelPerKg:.02,upkeepPerTissueSecond:.0002,intakePerFeedingSecond:.02,transportPerTissueSecond:.04,localWorkPerCoordinationSecond:.05,minimumJobSeconds:8});
export const COLONY_FIELD_HABITATS=Object.freeze([
 {id:'sheltered',name:'Sheltered crevice',sites:['hollow','relay','plateau'],intake:.9,upkeep:.8,description:'Protected local interfaces reduce maintenance but offer less intake.'},
 {id:'wetland',name:'Wet channels',sites:['marsh','reservoir','floodplain'],intake:1.2,upkeep:1.1,description:'Waterborne material supports intake at a higher circulation bill.'},
 {id:'cold',name:'Cold exposed ground',sites:['ridge','uplands','icevault','city'],intake:.7,upkeep:.65,description:'Cold-adapted mats persist cheaply but process more slowly.'},
 {id:'loam',name:'Organic soil',sites:['forest','granary','southern','caldera','shield'],intake:1.15,upkeep:1,description:'Soil interfaces favor ecological digestion without creating new source stock.'},
 {id:'saline',name:'Saline shore',sites:['coast','archipelago','saltfront'],intake:1.1,upkeep:1.2,description:'Salt-tolerant circulation supports coastal intake at extra upkeep.'},
 {id:'built',name:'Built surfaces',sites:['city','foundry','metropolis','meridian','orbital','desert'],intake:.85,upkeep:.9,description:'Crevice growth along built surfaces trades intake for modest maintenance.'},
]);
