/** One finite lunar theater; Earth geology is owned by planetary-substrate. */
export const PLANETARY_LUNAR=Object.freeze({version:1,moonAreaKm2:37930000,refugeClaimKm2:1,travelSeconds:600,maturationSeconds:180,signalDelaySeconds:30,maintenanceWindowSeconds:120,upkeepFuelKgPerTissueKgSecond:.000003,starvationLossPerSecond:.00004,extractionYield:.8,extractionWorkPerKg:2,constructionWorkPerKg:2,energyPerWorkKg:1,workFuelKgPerWorkKg:.008,solarEnergyPerMineralKgSecond:10,energyStorageSeconds:30,workPerTissueKgSecond:.04,maximumOrders:128,maximumExpeditions:32,minimumCargoKg:1e6,launchFuelPerCargoKg:.02,refugeSiteId:'lunar_refuge'});
export const PLANETARY_LUNAR_DEPOSITS=Object.freeze([
{id:'lunar-regolith',location:'moon',material:'mineralKg',stockKg:6e13,name:'Surveyed unclaimed lunar regolith'},
{id:'lunar-ice',location:'moon',material:'waterKg',stockKg:3e12,name:'Accessible unclaimed polar ice'}
].map(Object.freeze));
const available=PLANETARY_LUNAR.moonAreaKm2-PLANETARY_LUNAR.refugeClaimKm2;
export const PLANETARY_LUNAR_SECTORS=Object.freeze([
{id:'near-belt',name:'Near-side hunting belt',share:.4,longitude:0,latitude:0},
{id:'far-belt',name:'Far-side hunting belt',share:.4,longitude:180,latitude:0},
{id:'north-cap',name:'Northern sensory crown',share:.1,longitude:0,latitude:75},
{id:'south-cap',name:'Southern dispersal crown',share:.1,longitude:180,latitude:-75}
].map(d=>Object.freeze({...d,surfaceAreaKm2:available*d.share,mantleAreaKm2:available*d.share*.25})));
export function planetaryLunarSectorRecipe(id){const d=PLANETARY_LUNAR_SECTORS.find(d=>d.id===id);if(!d)return null;const area=d.mantleAreaKm2,mantleKg=area*100000,captureKg=area*12000,dispersalKg=area*8000,supportKg=area*10000,solarMineralKg=area*5000;return {organicKg:mantleKg+captureKg+dispersalKg+supportKg,mineralKg:area*250000+solarMineralKg,waterKg:area*50000,fuelKg:0,mantleKg,captureKg,dispersalKg,supportKg,solarMineralKg,mantleAreaKm2:area,surfaceAreaKm2:d.surfaceAreaKm2};}
export const PLANETARY_LUNAR_INFRASTRUCTURE=Object.freeze({
power:{name:'Solar conversion field',organicKg:2e6,mineralKg:1e8,waterKg:2e6,fuelKg:0,solarMineralKg:1e8,supportKg:2e6},
works:{name:'Extraction and assembly body',organicKg:1e8,mineralKg:2e8,waterKg:1e7,fuelKg:0,solarMineralKg:0,supportKg:1e8},
relay:{name:'Earth–Moon signaling organ',organicKg:1e8,mineralKg:2e8,waterKg:1e7,fuelKg:0,solarMineralKg:1e7,supportKg:1e8}
});
