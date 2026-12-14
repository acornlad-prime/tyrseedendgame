/** Pure metadata: safe for authored catalogs regardless of native import order. */
// Policy is present tense. Configurations and completed undertakings own their
// historical evidence elsewhere; a policy click cannot create either evidence.
export const HUNGER_STRATEGIES = Object.freeze({
  cultivation: { id:'cultivation', name:'Cultivation', cost:90, duration:60, description:"Cultivate renewable ground for slower harvests and living feedstock that regrows three times as fast.", consequence:"Cultivation uses 80% gathering and 3× regeneration under the existing metabolism. Supply 0.35 additional local energy for tending." },
  parasitism: { id:'parasitism', name:'Parasitism', cost:120, duration:90, description:"Feed on productive hosts’ output while keeping their population and industry alive to produce it.", consequence:"Gather at 55% of the ordinary rate, regenerate at 1.5× and reduce maintenance 10%. Take 15% of occupied hosts’ remaining civic output. Negotiated extraction retains its exact terms. Supervision requires 0.6 energy." },
  migratory: { id:'migratory', name:'Migratory consumption', cost:140, duration:90, description:"Harvest quickly, load your own fleet and travel from the depleted ground to an actual destination.", consequence:"Gain 15% gathering, lose 40% regeneration and add 5% maintenance. You still need vessels, paid passage and finite cargo." },
  conversion: { id:'conversion', name:'Total conversion', cost:160, duration:120, description:"Grow your body by converting permitted ground. To force assimilation, undertake and pay for a separate territorial act.", consequence:"Conversion uses the existing metabolism: 160% gathering with no regeneration. Add 10% maintenance for processing. Existing rights over inhabited and protected ground still apply." },
});
export const HUNGER_GOVERNMENTS = Object.freeze({
  unified: { id:'unified', name:'Unified Mind', cost:100, duration:75, description:"Command your body through one mind. Daughters outside it retain ownership of theirs and cannot be absorbed by decree.", consequence:"Reduce maintenance 10% in anatomy you directly command. Central coordination requires 0.2 energy." },
  dominion: { id:'dominion', name:'Living Dominion', cost:150, duration:120, description:"Maintain actual garrisons to govern surviving occupied communities and retain their civic production.", consequence:"In inhabited occupied regions, cut maintenance 15% and supply 0.75 extra energy to govern. Change government before consuming the last subject region." },
  partnership: { id:'partnership', name:'Planetary Partnership', cost:130, duration:100, description:"Maintain access and service agreements with living civic institutions as fellow inhabitants of the world.", consequence:"Partner regions gain 25% regeneration and lose 5% gathering. Supply 0.5 extra energy for shared administration. Members keep their titles and people." },
  commonwealth: { id:'commonwealth', name:'Brood Commonwealth', cost:160, duration:120, description:"Connect independent daughters through explicit compacts or reciprocal undertakings that continue with their agreement.", consequence:"Linked parent bodies gain 15% regeneration and use 5% less maintenance while members consent. Council work requires 0.5 energy. Members retain anatomy, reserves and fleets." },
});
// A feeding cycle is seven campaign days, compressed to 420 simulation seconds.
// This local tribute clock does not redefine narrative ages or other clocks.
export const HUNGER_FEEDING_CYCLE=420;
const mode=(id,name,description,effects)=>({id,name,description,effects});
const pair=(strategy,government,name,description,scope,choices)=>({id:`${strategy}-${government}`,strategy,government,name,description,scope,cost:25,choices});
export const HUNGER_PAIRINGS=Object.freeze(Object.fromEntries([
  pair('cultivation','unified','The Root Garden',"Direct one mind toward enduring gardens or faster crops for the next harvest.",'parent',[
    mode('deep-roots','Tend deep roots','Supply 0.5 extra tending energy for 20% more regeneration.',{regen:1.2,energy:.5}),
    mode('rapid-crops','Breed rapid crops',"Intensive crops gather 15% more, regenerate 20% less and require 0.3 energy.",{gather:1.15,regen:.8,energy:.3})]),
  pair('cultivation','dominion','The Living Granary',"Preserve occupied communities as a continuing food source, or demand intensive quotas from their surviving workers.",'subjects',[
    mode('seed-reserve','Protect the seed reserve',"Increase regeneration 30% and reduce gathering 10%. Leave 160 civic biomass after regular tribute for survival.",{regen:1.3,gather:.9,treasuryReserve:160,energy:.35}),
    mode('quota-fields','Intensify the quota fields',"Increase gathering 20% and reduce regeneration 25%. Supply 0.6 extra energy for occupation administration.",{gather:1.2,regen:.75,energy:.6})]),
  pair('cultivation','partnership','The Civic Garden',"Choose habitat or shared harvest while the civic partner retains its population and title.",'partners',[
    mode('habitat-first','Keep the habitat first',"The shared garden gains 40% regeneration and loses 15% gathering for 0.5 extra energy.",{regen:1.4,gather:.85,energy:.5}),
    mode('shared-harvest','Tend the shared harvest',"Intensive service adds 15% gathering, cuts regeneration 10% and requires 0.8 extra energy.",{gather:1.15,regen:.9,energy:.8})]),
  pair('cultivation','commonwealth','The Brood Orchards',"Cultivate the parent’s shared approaches without taking crops or reserves from independent daughters.",'members',[
    mode('seed-network','Keep a seed network',"Supply 0.7 council energy to increase regeneration 35% on linked parent ground.",{regen:1.35,energy:.7}),
    mode('family-reserve','Build the family reserve',"On linked parent ground, add 15% gathering and cut regeneration 15%. Supply 0.4 energy; stores remain locally owned.",{gather:1.15,regen:.85,energy:.4})]),
  pair('parasitism','unified','The Veins of One',"Use one mind to repair occupied productive hosts or draw a larger share of what remains to them.",'hosts',[
    mode('host-repair','Nurse the host',"Add 25% regeneration and cut gathering 10%, diverting only an additional 5% of the occupied civic remainder.",{regen:1.25,gather:.9,share:.05,energy:.5}),
    mode('deep-tap','Deepen the tap',"Divert 25% of the occupied civic remainder. Maintenance rises 10%, with 1 energy required for supervision.",{share:.25,maintenance:1.1,energy:1})]),
  pair('parasitism','dominion','The Tithe Dominion',"Collect the weekly tribute as food. Choose what to spend on preserving the host, or press for the fullest payment.",'subjects',[
    mode('protected-larder','Protect the larder',"Leave 160 civic biomass through regular tribute and add 20% local regeneration at 0.4 energy.",{treasuryReserve:160,regen:1.2,energy:.4}),
    mode('hungry-court','Feed the hungry court',"Leave only 40 civic biomass after regular tribute and supply 0.8 energy for supervision. Excess collection still harms industry.",{treasuryReserve:40,energy:.8})]),
  pair('parasitism','partnership','The Licensed Dependence',"Rely on productive civic partners without changing the exact output shares you negotiated with them.",'licensed-hosts',[
    mode('efficient-service','Make service efficient',"Reduce maintenance 15% and gathering 15%. Administration costs 0.4 energy; agreed output shares stay unchanged.",{maintenance:.85,gather:.85,energy:.4}),
    mode('backup-gardens','Grow backup gardens',"Add 35% ordinary gathering and cut regeneration 20%. Spend 0.8 extra energy on fallback gardens for host withdrawal.",{gather:1.35,regen:.8,energy:.8})]),
  pair('parasitism','commonwealth','The Dependent Brood',"Support the parent through agreed daughter contributions or a larger harvest of its own. Transfers from independent daughters cannot exceed their compacts.",'members',[
    mode('lean-parent','Keep the parent lean',"Cut linked parent maintenance 20% and gathering 20% for 0.4 council energy. No decree increases daughter contributions.",{maintenance:.8,gather:.8,energy:.4}),
    mode('self-provision','Provision the parent',"Increase linked parent gathering 40%, reduce regeneration 25% and spend 0.7 extra energy to rely less on others.",{gather:1.4,regen:.75,energy:.7})]),
  pair('migratory','unified','The Wandering Hive',"Keep a small shore body, or concentrate a larger final harvest before your mobile mind departs.",'parent',[
    mode('light-footprint','Keep a light footprint',"Cut maintenance 10% and gathering 10% while increasing regeneration 20%. Each ship must still pay for passage.",{maintenance:.9,gather:.9,regen:1.2}),
    mode('departure-feast','Prepare the departure feast',"Prepare with 0.7 extra energy to add 20% gathering and cut regeneration 50%.",{gather:1.2,regen:.5,energy:.7})]),
  pair('migratory','dominion','The Caravan Dominion',"Keep local garrisons even while the ruler travels. Neither civic title nor unpaid tribute moves or disappears with departing ships.",'subjects',[
    mode('garrison-stores','Keep garrison stores',"Cut occupied maintenance 10% and gathering 10%. Leave 160 civic biomass after tribute and pay 0.4 energy for administration.",{maintenance:.9,gather:.9,treasuryReserve:160,energy:.4}),
    mode('provision-caravan','Provision the caravan',"Increase occupied gathering 25% and reduce regeneration 30%. Spend 0.8 energy organizing provisions, then load actual cargo.",{gather:1.25,regen:.7,energy:.8})]),
  pair('migratory','partnership','The Pilgrim Compact',"Maintain living gardens for civic partners, or service a larger reserve to take on departure.",'partners',[
    mode('return-gardens','Leave return gardens',"Maintain return gardens for 0.6 energy, gaining 60% regeneration and losing 20% gathering.",{regen:1.6,gather:.8,energy:.6}),
    mode('passage-stores','Tend passage stores',"While supplying the caravan, spend 0.7 energy on service for 15% more gathering and 15% less regeneration.",{gather:1.15,regen:.85,energy:.7})]),
  pair('migratory','commonwealth','The Daughter Diaspora',"Prepare each voyage from its owner’s reserves through the continuing council. Fleets remain separately owned.",'members',[
    mode('staging-orchards','Tend staging orchards',"For 0.5 council energy, increase linked parent regeneration 40% and cut gathering 10%.",{regen:1.4,gather:.9,energy:.5}),
    mode('departure-council','Provision departure councils',"Spend 0.8 council energy for 25% more linked parent gathering and 10% more maintenance. Obtain each ship owner’s assent.",{gather:1.25,maintenance:1.1,energy:.8})]),
  pair('conversion','unified','The Devouring Hive',"Turn permitted ground of your own into a single body, using fast conversion or a metabolism with lower demands.",'conversion',[
    mode('fast-digestion','Accelerate digestion',"Add 25% permitted conversion gathering and 15% maintenance. Processing requires 0.8 extra energy.",{gather:1.25,maintenance:1.15,energy:.8}),
    mode('efficient-digestion','Digest efficiently',"Consume the finite ground more slowly with 15% less permitted conversion gathering and 15% less maintenance.",{maintenance:.85,gather:.85})]),
  pair('conversion','dominion','The Devouring Dominion',"Demand food each cycle in exchange for survival. Occupied subjects keep mixed feeding while you convert other permitted ground into the hive.",'subjects',[
    mode('kept-subjects','Keep subjects productive',"Increase subject regeneration 40% and cut gathering 15%. Leave 160 civic biomass after tribute and supply 0.5 energy for administration.",{regen:1.4,gather:.85,treasuryReserve:160,energy:.5}),
    mode('hungry-throne','Feed the hungry throne',"Increase subject gathering 25% and cut regeneration 30%. Leave 40 civic biomass after tribute; administration costs 1 energy. Overtaxing harms the future food supply.",{gather:1.25,regen:.7,treasuryReserve:40,energy:1})]),
  pair('conversion','partnership','The Consented Transformation',"Keep civic members alive and in possession of their land. Convert outside protected inhabited ground to support either a slower, richer refuge or a stronger local harvest.",'partners',[
    mode('living-refuges','Keep living refuges',"Add 50% member regeneration and cut gathering 20%. Protection costs 0.6 energy; members’ people remain separate.",{regen:1.5,gather:.8,energy:.6}),
    mode('reciprocal-provision','Provide reciprocal stores',"Add 15% member gathering and 10% maintenance for 0.8 service energy. Membership still rules out forced assimilation.",{gather:1.15,maintenance:1.1,energy:.8})]),
  pair('conversion','commonwealth','The Many-Minded Hunger',"Share a predatory frontier among separate minds while enforcing each one’s boundary around its body.",'members',[
    mode('council-boundaries','Maintain council boundaries',"Use 0.5 council energy to cut linked parent maintenance 10% and gathering 15%.",{maintenance:.9,gather:.85,energy:.5}),
    mode('frontier-appetite','Provision the frontier appetite',"Use 0.8 council energy for 20% more linked parent gathering and 15% more maintenance. This order converts no daughter territory.",{gather:1.2,maintenance:1.15,energy:.8})]),
].map(p=>[p.id,p])));
