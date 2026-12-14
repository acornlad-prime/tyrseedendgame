/** Finite supplies at the regional contact network, not a region's total biomass.
 * Industry is a contracted production/service-capacity index, not factories or
 * a second population ledger. These are gameplay initial conditions. */
const baseline=(feedstock,regen,industry,owner)=>Object.freeze({feedstock,regen,industry,owner});
const local=Object.freeze({
 hollow:baseline(2200,.12,0,null),marsh:baseline(4000,.12,0,null),quarry:baseline(1800,0,0,null),
 reservoir:baseline(1400,.06,0,null),city:baseline(2200,.1,12,'cities'),ridge:baseline(1600,.02,0,null),
});
const legacy=Object.freeze({
 ...local,
 uplands:baseline(8200,.08,0,null),coast:baseline(11000,.4,14,'cities'),floodplain:baseline(17000,1.2,6,'renewal'),
 granary:baseline(24000,1.8,12,'cities'),forest:baseline(28000,1.5,3,'renewal'),foundry:baseline(19000,.18,32,'combine'),
 plateau:baseline(12500,.12,20,'directorate'),metropolis:baseline(16000,.35,28,'cities'),archipelago:baseline(20000,.75,0,null),
 saltfront:baseline(22500,.25,26,'combine'),shield:baseline(18000,.08,18,'directorate'),caldera:baseline(31000,.05,0,null),
 desert:baseline(38000,0,0,null),southern:baseline(27000,2,15,'renewal'),icevault:baseline(14500,.04,8,'directorate'),
 abyss:baseline(42000,1.1,0,null),meridian:baseline(30000,.3,40,'combine'),orbital:baseline(36000,.2,30,'directorate'),
});
const current=Object.freeze({
 ...local,
 uplands:baseline(24000,.35,10,'renewal'),coast:baseline(18000,.6,12,'cities'),floodplain:baseline(60000,3,60,'renewal'),
 granary:baseline(180000,12,120,'cities'),forest:baseline(140000,6,40,'renewal'),foundry:baseline(100000,1.5,120,'combine'),
 plateau:baseline(24000,.4,30,'directorate'),metropolis:baseline(80000,3,100,'cities'),archipelago:baseline(60000,3,35,'cities'),
 saltfront:baseline(50000,.8,80,'combine'),shield:baseline(90000,1,60,'directorate'),caldera:baseline(60000,2.5,40,'cities'),
 desert:baseline(80000,.08,12,'renewal'),southern:baseline(90000,5,35,'renewal'),icevault:baseline(12000,.02,2,'directorate'),
 abyss:baseline(42000,1.1,0,null),meridian:baseline(140000,3.5,140,'combine'),orbital:baseline(60000,.6,20,'directorate'),
});
export function earthOperationalBaseline(profile,id,geography) {
 const old=profile==='earth-v029',b=(old?legacy:current)[id];if(!b)return null;
 const operationalScale=old?1:Math.ceil(Math.max(1,Math.sqrt((geography.population||0)/1000000),Math.sqrt(geography.areaKm2/1000)));
 return Object.freeze({...b,...(!local[id]?{access:b.owner?'treaty':'open'}:{}),operationalScale,operationalAreaKm2:old||local[id]||id==='abyss'?geography.areaKm2:Math.min(geography.areaKm2,b.feedstock/1000),
  operationalScope:old?'Original finite site supplies and service-capacity index, retained for this existing life.':'Finite recoverable supplies and contracted production at regional contact grounds. Industry is a service-capacity index, not a factory count. These supplies are a small accessible share of the region, not its total biomass or economy.',
  operationalAreaBasis:old?'Original ecological footprint retained.':local[id]||id==='abyss'?'Original authored local study footprint.':'Authored contact ground: one km² per 1,000 kg of initially accessible substrate, capped by regional area. All remaining ground is in the separately operated ecological domain.',
 });
}
