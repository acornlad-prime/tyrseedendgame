/** Conventional human supply is not edible swarm biomass. A materiel unit is a
 * standardized equipment/ammunition work unit; a fuel unit is refinery output. */
export const PLANETARY_WAR_RULES = Object.freeze({
 version:1,reviewSeconds:30,reportDelaySeconds:45,maxFormationsPerTheater:4,maxFormations:112,maxAssaults:28,maxObservations:112,maxReports:112,
 equipmentPerPerson:12,carriedSupplyRatio:.25,carriedFuelPerPerson:1.5,minimumPersonnel:20,
 mobilizedPopulationFraction:.018,formationPopulationFraction:.0012,
 equipmentCombatKg:40,occupationKgPerKm2:20000,assaultSeconds:120,pursuitEngagementSeconds:120,
 manufacturingPerIndustrySecond:.003,refiningPerInfrastructureSecond:.002,manufacturingFuelPerUnit:.12,
 supplyPerEquipmentSecond:.00025,fuelPerPersonSecond:.0008,
 casualtyPerEquipmentUnit:1/48,reportFuelCost:8,reportSupplyCost:12,
});
export const PLANETARY_HUMAN_OPERATIONS=Object.freeze({
 'defend-industry':{name:'Defend productive corridors',description:'Protect surviving factories and fuel works with paid formations.',defense:1.25},
 'defend-refuge':{name:'Defend refuge and evacuation routes',description:'Keep living residents and neighboring escape routes open.',defense:1.05},
 interdict:{name:'Interdict a witnessed living artery',description:'Strike only a locally observed route with carried fuel and ammunition.',defense:.75},
 evacuate:{name:'Evacuate to a neighboring refuge',description:'Move actual uncommitted residents over a real geographic connection.',defense:.6},
 reinforce:{name:'Reinforce a neighboring front',description:'Move a real supplied formation and its living personnel over a geographic route.',defense:.5},
 retreat:{name:'Preserve surviving formations',description:'Move living personnel and surviving equipment, rather than replacing losses.',defense:.3},
 scorch:{name:'Deny remaining feeding stocks',description:'Pay for destruction of actual remaining ecological stock, without granting food.',defense:.5},
});
export function planetaryHumanDoctrine(d={}){
 const route=String(d.routeType||''),terrain=String(d.terrain||'');
 const maritime=/sea|ocean/.test(route),river=/river/.test(route),mountain=/mountain|Alp|Andean|Himalay|highland|rift/i.test(terrain),cold=/polar|Arctic|ice|cold|Siber/i.test(`${route} ${terrain}`);
 return {maritime,river,mountain,cold,defenseFactor:(mountain?1.2:1)*(river?1.1:1)*(cold?1.15:1),travelSeconds:(maritime?80:45)*(cold?1.4:1)/Math.max(.25,d.infrastructure||.25),fuelFactor:(maritime?1.5:1)*(cold?1.4:1),preferred:maritime?'interdict':mountain?'defend-refuge':(d.industry||0)>1.1?'defend-industry':'defend-refuge'};
}
