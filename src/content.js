import { HIVE_BROODS } from './hive-mutations-content.js';
import { earthSiteDefinition } from './earth-setting.js';
// Authored patterns and geography for the regional campaign.
// Rates and costs use seconds and units of living biomass.
export const ORGANS = [
  {
    id: 'feeder', name: 'Feeding tendrils', subtitle: '+0.55 biomass / second',
    description: 'Fine tendrils spread through the wet ground, drawing organic matter along their walls. As they feed, the richest patches slowly thin around them.',
    cost: 18, energy: 0.7, duration: 14, attention: 1, requires: [], icon: 'feeder',
    rate: 0.55, supply: 0,
  },
  {
    id: 'collector', name: 'Collector crown', subtitle: '+5 energy · a larger silhouette',
    description: 'The crown unfolds above your shelter. Light and heat pass through its translucent membranes, supplying energy to the body below and exposing its outline to anyone nearby.',
    cost: 28, energy: 0, duration: 18, attention: 1, requires: [], icon: 'collector',
    rate: 0, supply: 5,
  },
  {
    id: 'senses', name: 'Listening tissue', subtitle: 'Reveals the world · earlier warnings',
    description: 'Through this tissue you can separate a footstep from the pressure of settling ice. Warm bodies have edges now, and you can follow their movement through the dark.',
    cost: 35, energy: 0.5, duration: 24, attention: 1, requires: [], icon: 'senses',
    rate: 0, supply: 0,
  },
  {
    id: 'cortex', name: 'Nerve chamber', subtitle: '+2 attention · unlocks discovery',
    description: 'Signals linger in the folded chamber after the touch that caused them has gone. You can return to a sensation, compare it with another, and begin to choose what to do.',
    cost: 55, energy: 1.2, duration: 30, attention: 1, requires: ['senses'], icon: 'cortex',
    rate: 0, supply: 0,
  },
  {
    id: 'shell', name: 'Armored mantle', subtitle: 'Protects local anatomy',
    description: 'Pale mineral plates overlap above the soft tissue. A blow that would have torn the body open can spend itself against these layers while the organs beneath keep working.',
    cost: 45, energy: 0.8, duration: 30, attention: 1, requires: ['defense'], icon: 'shell',
    rate: 0, supply: 0,
  },
  {
    id: 'nursery', name: 'Brood nursery', subtitle: 'Grows scouts, wardens, and envoys',
    description: 'Small bodies take shape in the warmth of the nursery. When they are ready, you can send them beyond the rooted body to scout, defend, or speak for you.',
    cost: 70, energy: 1.5, duration: 35, attention: 1, requires: ['rooting'], icon: 'nursery',
    rate: 0, supply: 0,
  },
  {
    id: 'heart', name: 'Reserve heart', subtitle: '+3 energy · preserves continuity',
    description: 'A branch with its own heart holds your pattern apart from the first body. If that body is lost, you can wake here among sensations that have continued without it.',
    cost: 100, energy: 0.4, duration: 40, attention: 1, requires: ['rooting'], icon: 'heart',
    rate: 0, supply: 3,
  },
  {
    id: 'conduit', name: 'Living conduit', subtitle: 'Increases material transfer',
    description: 'Muscular walls contract along the artery, carrying material between distant reserves. Each pulse brings another part of the body within reach of what you have gathered.',
    cost: 60, energy: 0.6, duration: 25, attention: 1, requires: ['rooting'], icon: 'conduit',
    rate: 0, supply: 0,
  },
];

export const DISCOVERIES = [
  {
    id: 'language', name: 'Understand the visitors',
    description: "Learn from the calls and gestures already observed until warnings carry meaning. Human institutions can then become a subject of study.",
    cost: 45, duration: 55, energy: 1.2, attention: 1, requires: ['cortex', 'senses'],
  },
  {
    id: 'rooting', name: 'More than one body',
    description: "Recover a distributed body's pattern: nurseries joined by living arteries to hearts that can remember on their own.",
    cost: 65, duration: 70, energy: 1.2, attention: 1, requires: ['cortex'],
  },
  {
    id: 'defense', name: 'The shape of danger',
    description: "Observe the visitors' methods of breaking living tissue, then develop armor and bodies capable of defending a boundary.",
    cost: 70, duration: 65, energy: 1.2, attention: 1, requires: ['cortex'],
  },
  {
    id: 'symbiosis', name: 'Selective exchange',
    description: 'Study the membranes that separate usable water from waste. With their exchange you can sustain your tissue and the life around its feeding surfaces, preserving a source you might otherwise exhaust.',
    cost: 110, duration: 90, energy: 1.5, attention: 1, requires: ['language'],
  },
  {
    id: 'mobility', name: 'Carry the hollow with you',
    description: 'Recover the pattern of a body that travels with its heart and nurseries. The hollow that sheltered you can become a shape you carry into unfamiliar ground.',
    cost: 150, duration: 110, energy: 1.5, attention: 1, requires: ['rooting', 'nursery'],
  },
  {
    id: 'sovereignty', name: 'An answer of your own',
    description: 'The distant signal addresses you as an instrument of its purpose. Gather the strength and shared understanding to send back an answer of your own.',
    cost: 180, duration: 120, energy: 1.8, attention: 1, requires: ['language', 'defense'],
  },
];

export const CREATURES = [
  ...HIVE_BROODS,
  {
    id: 'scout', name: 'Farwalker', subtitle: 'Finds paths and carries your senses',
    description: 'Listening organs cover this small body. It moves ahead of your roots, pausing at unfamiliar vibrations, and brings its observations back along the path it found.',
    cost: 40, energy: 0.4, duration: 30, attention: 1, requires: ['senses'], icon: 'scout',
  },
  {
    id: 'warden', name: 'Warden', subtitle: 'Defends branches and enforces borders',
    description: 'Heavy plates protect a body grown to hold a boundary. It takes the position you assign and waits for your decision about those who approach.',
    cost: 70, energy: 0.8, duration: 45, attention: 1, requires: ['nursery', 'defense'], icon: 'warden',
  },
  {
    id: 'envoy', name: 'Envoy', subtitle: 'Carries a visible presence into civic ground',
    description: 'The envoy walks carefully on human ground. Its face is an approximation, but its voice can carry your words and wait while someone considers a reply.',
    cost: 60, energy: 0.5, duration: 40, attention: 1, requires: ['nursery', 'language'], icon: 'envoy',
  },
];

export const SITES = [
  {
    id: 'hollow', name: 'The first hollow', x: 25, y: 60,
    description: "An expedition has disturbed the Collins Glacier ice core. Inside, an alien propagule lies in a deposit older than the people examining it. A thin liquid film begins to connect processes left dormant through an unknown length of cold.",
    trait: 'Concealed birthplace', feedstock: 2200, regen: 0.12, energy: 8, baseEnergy: 8,
    connections: ['marsh', 'quarry'], neighbors: ['marsh', 'quarry'],
  },
  {
    id: 'marsh', name: 'Glasswater marsh', x: 19, y: 27,
    description: "Along the Fildes coast, cold brine gathers over surfaces already occupied by native microbial films. Your earliest habitat comprises only a few wet interfaces. More of the coast enters reach as the body grows.",
    trait: 'Coastal microbial habitat', feedstock: 4000, regen: 0.12, energy: 3, baseEnergy: 3,
    connections: ['hollow', 'reservoir'], neighbors: ['hollow', 'reservoir'],
  },
  {
    id: 'quarry', name: 'The white quarry', x: 48, y: 77,
    description: "Thin moisture clings between mineral grains in the Fildes moraine, alongside finite chemical resources. The polar sediment has no working quarry. A retired sampling installation will later offer the body shelter among its structures.",
    trait: 'Sheltered polar mineral films', feedstock: 1800, regen: 0, energy: 3, baseEnergy: 3,
    connections: ['hollow', 'city', 'ridge'], neighbors: ['hollow', 'city', 'ridge'],
  },
  {
    id: 'reservoir', name: 'Northwater reservoir', x: 49, y: 24,
    description: "Water passes from the microscopic habitats of a Fildes meltwater basin into the station's collection system. Pumps, safeguards and human work keep that supply running. They belong to this place before anyone there can recognize you.",
    trait: 'Strong ambient energy', feedstock: 1400, regen: 0.06, energy: 6, baseEnergy: 6,
    connections: ['marsh', 'city', 'ridge'], neighbors: ['marsh', 'city', 'ridge'],
  },
  {
    id: 'city', name: 'Saint Orison', x: 74, y: 57,
    description: "At the Chilean Frei–Escudero research hub, the represented 2040 research and logistics team numbers 180. Water, power and scheduled supplies support these station personnel under national program authority. The settlement is not an Antarctic city of millions.",
    trait: 'Research logistics and station obligations', feedstock: 2200, regen: 0.1, energy: 4, baseEnergy: 4,
    connections: ['quarry', 'reservoir', 'ridge'], neighbors: ['quarry', 'reservoir', 'ridge'],
  },
  {
    id: 'ridge', name: 'The listening ridge', x: 81, y: 20,
    description: "A fictional research relay on King George Island connects the 2040 stations with expedition logistics beyond Antarctica. Your first view outward passes through ice, wind and communications equipment toward a planet that kept living during your long dormancy.",
    trait: 'A path beyond the region', feedstock: 1600, regen: 0.02, energy: 5, baseEnergy: 5,
    connections: ['quarry', 'reservoir', 'city'], neighbors: ['quarry', 'reservoir', 'city'],
  },
].map(earthSiteDefinition);

export const RESOLUTIONS = [
  {
    id: 'partnership', name: 'The living accord',
    description: 'Build permanent shelter and waterworks for the Metropolitan Adaptation Assembly. The people who depend on them retain their own institutions and authority while you maintain the living system.',
    cost: 300, duration: 90,
  },
  {
    id: 'dominion', name: 'A sovereign hunger',
    description: 'Extend a network of fortified bodies across the region. The cities will live within the defended boundaries, subject to the power that keeps those boundaries in place.',
    cost: 400, duration: 90,
  },
  {
    id: 'exodus', name: 'The wandering body',
    description: "Choose a future of wandering. The hearts and nurseries you already have remain rooted until you pay for relocation and transport. Founding a lineage requires its own work as well.",
    cost: 500, duration: 90,
  },
];
