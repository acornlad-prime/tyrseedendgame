/** Fictional strategic abstractions only. There are no biochemical recipes,
 * independent food stocks, free organs or transferable civic reserves here. */
export const DISTRIBUTED_BODY_TERMS = Object.freeze({
  preservation: .15, sleepCost: .04, wakeCost: .18, wakeDuration: .75,
  interval: 5, instinctEnergy: .25, maxJobs: 64, maxHistory: 80,
  minimumWindow: 60, maximumWindow: 86400, defaultWindow: 300,
});

export const DISTRIBUTED_BODY_ROLES = Object.freeze([
  { id: 'feeding', name: 'Feeding tissue', organs: ['feeder', 'reef', 'extractor', 'refinery'], layouts: ['sun-fan', 'deep-roots'] },
  { id: 'reservoir', name: 'Reserve body', organs: ['heart', 'stellar_heart'], layouts: ['reserve-vault'] },
  { id: 'civic', name: 'Inhabited support', organs: ['canopy_organ', 'nursery'], layouts: ['living-sanctuary'] },
  { id: 'mobile', name: 'Passage body', organs: ['mobile_nursery', 'carrier_gate'], layouts: ['folded-caravan'] },
  { id: 'defensive', name: 'Defensive tissue', organs: ['shell', 'bulwark'], layouts: ['fortress-ring'] },
  { id: 'thinking', name: 'Thinking tissue', organs: ['cortex', 'deepcortex', 'relay', 'archive'], layouts: ['exchange-mesh'] },
].map(Object.freeze));

export const DISTRIBUTED_BODY_APPETITES = Object.freeze([
  { id: 'generalist', name: 'The broad mouth', cost: 40, duration: 35, energy: 1,
    organs: ['feeder', 'reef', 'extractor', 'refinery'], affinities: {},
    description: "Return to broad feeding at ordinary throughput. The arrangement adds no processing upkeep and favors no narrow source type." },
  { id: 'softfall', name: 'Softfall: living organic matter', cost: 65, duration: 55, energy: 1.5,
    organs: ['feeder', 'reef'], affinities: { softfall: 1.3, stonegrain: .65, aftermath: .85 },
    description: "Refit existing tendrils and reefs for living organic matter. Matching ground gives up to 30% more throughput, while mineral-rich ground gives 35% less. Processing consumes additional energy." },
  { id: 'stonegrain', name: 'Stonegrain: mineral-rich ground', cost: 95, duration: 75, energy: 2,
    organs: ['extractor', 'refinery'], affinities: { softfall: .6, stonegrain: 1.3, aftermath: .9 },
    description: "Refit existing extractors and refineries for mineral-rich ground. Matching throughput rises by up to 30%; work on living organic matter falls by 40%. Processing requires additional energy." },
  { id: 'aftermath', name: 'Aftermath: dead organic matter', cost: 80, duration: 65, energy: 1.5,
    organs: ['feeder', 'refinery'], affinities: { softfall: .8, stonegrain: .8, aftermath: 1.25 },
    description: "Refit existing feeders and refineries for the dead organic matter and ecological remains recorded here. Matching throughput rises by up to 25%, falls 20% elsewhere and needs additional operating energy." },
].map(Object.freeze));

export const DISTRIBUTED_BODY_INSTINCTS = Object.freeze([
  { id: 'care', name: 'Keep the inner life', description: "Give resident services their ordinary first claim, then prioritize existing agreements and gathering over new projects. This instinct permits neither construction nor evacuation." },
  { id: 'seasonal', name: 'Fold an exhausted mouth', description: "Put the named feeding organ to sleep when its source falls below your chosen threshold. Pay to wake it only after that source passes the higher recovery threshold. Reserve, budget and run limits govern both actions." },
  { id: 'vigilance', name: 'Wake the named guard', description: "After a threat is observed locally, pay to wake the named sleeping armor. Allow time for waking: an attack arriving immediately will find the sleeping tissue unable to defend." },
].map(Object.freeze));

export const DISTRIBUTED_BODY_ALLOWANCES = Object.freeze([
  { id: 'once', name: 'One-off allowance', description: "Allow automatic spending only until its allowance or action limit is reached. A fresh permission is required afterward, however much time passes." },
  { id: 'recurring', name: 'Renew each time window', description: "Renew the same spending and action limits each chosen interval of simulated time, discarding any unused allowance. Local material, authority and protected reserves still limit what can be done." },
].map(Object.freeze));

export const DISTRIBUTED_BODY_RULES = Object.freeze([
  "A role describes the anatomy installed and the arrangements paid for. Giving a body that name adds no capacity.",
  "Sleeping organs keep their space and paid capital, and still consume preservation energy. They provide no output, attention, transport or defense until awake.",
  "Dormancy leaves the outpost vulnerable to starvation and destruction. Its core must survive, and any residents remain there while it sleeps.",
  "Processing texture describes existing feedstock in fictional terms. A harvested unit is deducted once from its original finite source.",
  "You can disable or override standing instincts. They cannot recruit daughters, use human treasuries, relocate residents or set political terms.",
  "A renewed allowance restores permission, not supplies. Lifetime spending and action totals persist when windows turn over or instructions change.",
]);
