import { earthSiteDefinition, EARTH_POLITIES } from './earth-setting.js';
/**
 * Earth geography beyond King George Island.
 * Nodes have explicit, disjoint geographic scopes. Links are transport corridors, not
 * literal territorial adjacency; earth-setting.js owns distance and route class.
 * Coordinates are normalized within each map. Population counts people; industry
 * measures functioning local industrial capacity, not spendable alien biomass.
 * Existing sites need reciprocal links: ridge -> uplands; city -> coast.
 */
const site = definition => ({
  ...definition,
  baseEnergy: definition.energy,
  neighbors: [...definition.connections],
});

export const WORLD_SITES = [
  {
    id: 'uplands', name: 'The Bellwether Uplands', x: .18, y: .26, act: 3,
    description: 'Cold uplands, farms and inhabited settlements lie within Argentina’s Santa Cruz province. Provincial authorities and communities retain their rights. Chilean Magallanes is outside this boundary. To arrive from Antarctica, you need a supplied sea passage across the water between them.',
    trait: 'Protected core chambers · exposed collecting ground',
    feedstock: 8200, regen: .08, energy: 14, owner: null, access: 'open', population: 0, industry: 0,
    connections: ['ridge', 'coast', 'forest', 'plateau', 'archipelago'],
  },
  {
    id: 'coast', name: 'The Orison Coast', x: .14, y: .51, act: 3,
    description: 'Punta Arenas anchors Chile’s Magallanes region and its links between Antarctic programs and the wider world. The footprint excludes Chile’s Antarctic claim and neighboring Argentine provinces. Regional and municipal governments continue to govern; a port contract specifies only the access they grant.',
    trait: 'Coastal access · continuing flood protection',
    feedstock: 11000, regen: .4, energy: 12, owner: 'cities', access: 'treaty', population: 380000, industry: 14,
    connections: ['city', 'uplands', 'floodplain', 'archipelago'],
  },
  {
    id: 'floodplain', name: 'The Lowwater Commons', x: .28, y: .63, act: 3,
    description: 'Water boards, provincial government and municipalities share responsibilities across South Holland’s cities, farms and delta wetlands. The population represents the province; rounded land area excludes open water. Restoration custodians negotiate for particular parcels within that jurisdiction.',
    trait: 'Renewal settlements · fertile wetland',
    feedstock: 17000, regen: 1.2, energy: 10, owner: 'renewal', access: 'treaty', population: 240000, industry: 6,
    connections: ['coast', 'granary', 'southern'],
  },
  {
    id: 'granary', name: 'The Nine-River Granary', x: .43, y: .53, act: 3,
    description: 'Uttar Pradesh includes farming countryside and inhabited cities and towns. Delhi NCT is counted separately at the Delhi site. State and local authorities can agree to residue collection, while productive soils and crops sustain a food system that consumption would damage.',
    trait: 'Renewable feedstock · essential human food supply',
    feedstock: 24000, regen: 1.8, energy: 13, owner: 'cities', access: 'treaty', population: 720000, industry: 12,
    connections: ['floodplain', 'metropolis', 'foundry', 'forest'],
  },
  {
    id: 'forest', name: 'The Old Rainwood', x: .34, y: .29, act: 3,
    description: 'Cities and farms stand among extensive Congo Basin forests in the Republic of the Congo. The neighboring Democratic Republic of the Congo has its own government and remains in the continental remainder. National and local custodians can grant particular corridors through this inhabited forest.',
    trait: 'Natural concealment · protected living ecology',
    feedstock: 28000, regen: 1.5, energy: 9, owner: 'renewal', access: 'treaty', population: 61000, industry: 3,
    connections: ['uplands', 'granary', 'shield'],
  },
  {
    id: 'foundry', name: 'The Vey Foundry Belt', x: .49, y: .34, act: 3,
    description: 'The defined Ruhr regional association area includes industrial cities and their residents within North Rhine-Westphalia. Through the North Sea Industrial Partnership, participating factories and works councils can contract for plant capacity. Their authority does not extend to selling the region or Germany.',
    trait: 'Industrial fabrication · concentrated waste heat',
    feedstock: 19000, regen: .18, energy: 25, owner: 'combine', access: 'treaty', population: 540000, industry: 32,
    connections: ['granary', 'plateau', 'meridian'],
  },
  {
    id: 'plateau', name: 'The Bastion Plateau', x: .34, y: .13, act: 3,
    description: 'An imagined 2040 civil-protection center operates in Luxembourg with local consent. National and municipal governments remain independent of the UK–EU Directorate. Roads and factories sustain the protected stores and command facilities here; Belgian territory lies outside the site.',
    trait: 'Directorate headquarters · hardened logistics',
    feedstock: 12500, regen: .12, energy: 22, owner: 'directorate', access: 'treaty', population: 310000, industry: 20,
    connections: ['uplands', 'foundry', 'icevault'],
  },
  {
    id: 'metropolis', name: 'The City of Leth', x: .57, y: .60, act: 3,
    description: 'Delhi’s authorities and local councils govern a territory under heat and water stress. The rounded 2040 scenario places 28 million residents within the National Capital Territory’s 1,483 km², excluding neighboring National Capital Region districts. Providing shade leaves their government and India’s sovereignty intact.',
    trait: 'The city under your skin · endangered metropolis',
    feedstock: 16000, regen: .35, energy: 18, owner: 'cities', access: 'treaty', population: 2400000, industry: 28,
    connections: ['granary', 'saltfront', 'meridian', 'southern'],
  },
  {
    id: 'archipelago', name: 'The Unlit Archipelago', x: .11, y: .78, act: 4,
    description: 'Indonesian provincial and local governments serve Southeast Sulawesi’s mainland and island communities. This land footprint excludes surrounding sea and other provinces. Residents are counted before your arrival; utility access requires an agreement, and sea freight needs continuing support.',
    trait: 'Remote refuge · tidal collecting grounds',
    feedstock: 20000, regen: .75, energy: 24, owner: null, access: 'open', population: 0, industry: 0,
    connections: ['coast', 'southern', 'abyss', 'uplands'],
  },
  {
    id: 'saltfront', name: 'The Saltfront Works', x: .71, y: .67, act: 4,
    description: 'Desalination plants and other infrastructure supply Qatar’s residents and municipalities. The footprint includes Qatar only, leaving Saudi and Emirati districts outside it. The industrial partnership can contract with participating operators. Replacing their works with living services may improve supply while concentrating control over it.',
    trait: 'Water infrastructure · contested service monopoly',
    feedstock: 22500, regen: .25, energy: 27, owner: 'combine', access: 'treaty', population: 430000, industry: 26,
    connections: ['metropolis', 'caldera', 'desert'],
  },
  {
    id: 'shield', name: 'The Auroral Shield', x: .53, y: .18, act: 4,
    description: 'In this fictional 2040, Manitoba’s settlements and Shield observatories host a warning network. The footprint counts land only, excluding inland water and other provinces. Canadian, provincial and Indigenous authorities retain their rights. The network can study your origin and cooperate with you while maintaining preparations against you.',
    trait: 'Planetary warning array · defensive coordination',
    feedstock: 18000, regen: .08, energy: 30, owner: 'directorate', access: 'treaty', population: 92000, industry: 18,
    connections: ['forest', 'icevault', 'meridian'],
  },
  {
    id: 'caldera', name: 'The Red Caldera Chain', x: .84, y: .55, act: 4,
    description: 'Nakuru County’s towns and farms share Kenya’s Rift Valley with geothermal infrastructure. Its millions of residents are included in the count. County and national authorities and local landholders retain their rights over this inhabited land and its limited opportunities for geothermal work.',
    trait: 'Exceptional geothermal energy · distant power source',
    feedstock: 31000, regen: .05, energy: 46, owner: null, access: 'open', population: 0, industry: 0,
    connections: ['saltfront', 'meridian', 'orbital'],
  },
  {
    id: 'desert', name: 'The Pale Interior', x: .87, y: .76, act: 4,
    description: 'Australia’s Northern Territory includes sparsely settled interior country and a more populated north. Traditional Owners and public authorities keep their land and rights. Growing collector crowns here requires deliveries over long distances between inhabited places.',
    trait: 'Sparse settlement · little accessible renewable matter',
    feedstock: 38000, regen: 0, energy: 36, owner: null, access: 'open', population: 0, industry: 0,
    connections: ['saltfront', 'orbital'],
  },
  {
    id: 'southern', name: 'The Southern Canopy', x: .40, y: .82, act: 4,
    description: 'Between the Paraná and Uruguay rivers, the farms, towns and basin cooperatives of Argentina’s Entre Ríos province share a fictional 2040 adaptation agreement. Public government remains in place. The footprint excludes neighboring Brazilian, Uruguayan and Paraguayan regions; a daughter takes responsibility for local promises here.',
    trait: 'Interdependent settlements · daughter stewardship',
    feedstock: 27000, regen: 2, energy: 21, owner: 'renewal', access: 'treaty', population: 880000, industry: 15,
    connections: ['floodplain', 'metropolis', 'archipelago', 'abyss'],
  },
  {
    id: 'icevault', name: 'The Last Ice Vault', x: .64, y: .08, act: 4,
    description: 'Svalbard’s small permanent communities and seed facilities are hosted by Norway. This 2040 scenario places the archipelago’s population near three thousand. Deposits in the protected archives belong to many communities, whose rights remain intact under Directorate support.',
    trait: 'Civilizational archive · protected reserve habitat',
    feedstock: 14500, regen: .04, energy: 20, owner: 'directorate', access: 'treaty', population: 28000, industry: 8,
    connections: ['plateau', 'shield', 'meridian'],
  },
  {
    id: 'abyss', name: 'The Sable Trench', x: .61, y: .90, act: 4,
    description: 'A designated research-and-refuge corridor occupies part of the Mid-Atlantic Ridge among native hydrothermal habitats. Pressure and distance offer concealment for a reserve heart. Building in this dark, international water still places your body beside living marine ecology.',
    trait: 'Concealed abyssal refuge · hydrothermal sustenance',
    feedstock: 42000, regen: 1.1, energy: 32, owner: null, access: 'open', population: 0, industry: 0,
    connections: ['archipelago', 'southern', 'orbital'],
  },
  {
    id: 'meridian', name: 'The Meridian Exchange', x: .73, y: .34, act: 4,
    description: 'The defined freight and industrial region is Guangzhou municipality in Guangdong, excluding its Pearl River Delta neighbors. Local operators may contract overseas while residents, factories and government remain separately governed and accounted for from the North Sea consortium.',
    trait: 'Continental transport junction · strategic industrial hub',
    feedstock: 30000, regen: .3, energy: 34, owner: 'combine', access: 'treaty', population: 1200000, industry: 40,
    connections: ['foundry', 'metropolis', 'shield', 'icevault', 'caldera', 'orbital'],
  },
  {
    id: 'orbital', name: 'The Equatorial Ascension', x: .89, y: .20, act: 4,
    description: 'Kourou commune’s launch facilities bring together French, Guianese and space-agency partners. Its population is counted separately from neighboring communes. In this fictional 2040, conventional launch systems meet speculative alien lift anatomy at a gateway still on Earth, in South America.',
    trait: 'Orbital gateway · planetary nursery anchorage',
    feedstock: 36000, regen: .2, energy: 38, owner: 'directorate', access: 'treaty', population: 170000, industry: 30,
    connections: ['meridian', 'caldera', 'desert', 'abyss', 'lunar_refuge', 'cinderbelt'],
  },
].map(definition => site(earthSiteDefinition(definition)));

export const STAR_SYSTEMS = [
  {
    id: 'lunar_refuge', name: 'The Far-Side Refuge', x: .16, y: .65, act: 5,
    description: 'Under lunar regolith, 24 personnel occupy a small speculative international research outpost of 2040. Earth resupply keeps its conventional systems operating. An independent refuge would need carried people, delivered material and paid living support built here.',
    trait: 'Offworld continuity · limited habitable capacity', purpose: 'Establish an independently powered refuge and preserve a viable heart beyond Earth.',
    feedstock: 18000, regen: 0, energy: 28, owner: 'directorate', access: 'treaty', population: 24, industry: 2,
    connections: ['orbital', 'cinderbelt', 'pelagos'],
  },
  {
    id: 'cinderbelt', name: 'The Cinder Belt', x: .38, y: .72, act: 5,
    description: 'Around an uninhabited red star, carbon-rich rocks lie scattered along an inherited transit path. Their material could build a migration fleet. Your organs must obtain energy here and carry each harvest across the gaps between rocks.',
    trait: 'Rich uninhabited feedstock · dispersed extraction', purpose: 'Build a material base for a brood fleet without consuming an inhabited world.',
    feedstock: 180000, regen: 0, energy: 22, owner: null, access: 'open', population: 0, industry: 0,
    connections: ['orbital', 'lunar_refuge', 'pelagos', 'vesper'],
  },
  {
    id: 'pelagos', name: 'Pelagos, the Quiet Ocean', x: .57, y: .34, act: 5,
    description: 'Warm ocean chemistry offers a beginning for life on this moon, with no native civilization to displace. You can plant the first nursery here and choose a purpose for it beyond Mother’s instructions.',
    trait: 'Independent settlement · renewable ocean ecology', purpose: 'Found a sustainable new lineage and settle the beings your ark carries.',
    feedstock: 76000, regen: 3.2, energy: 42, owner: null, access: 'open', population: 0, industry: 0,
    connections: ['lunar_refuge', 'cinderbelt', 'vesper', 'rendezvous'],
  },
  {
    id: 'vesper', name: 'Vesper Landing', x: .70, y: .69, act: 5,
    description: 'At the campaign’s beginning, older roots on this world answer another alien mind. No human expedition has arrived. A later settlement needs residents carried aboard a supplied vessel before it can establish a council.',
    trait: 'Uninhabited landing ground · rival alien claim', purpose: 'Reach a new world, and establish any later settlement with actual transported residents and their civic rights.',
    feedstock: 94000, regen: 1.4, energy: 39, owner: null, access: 'open', population: 0, industry: 0, contested: true,
    connections: ['cinderbelt', 'pelagos', 'cradle'],
  },
  {
    id: 'rendezvous', name: 'The Choir Rendezvous', x: .80, y: .20, act: 5,
    description: 'The living stations of an ancient ring repeat your planted designation. Mother offers their protection and patterns, then asks what you intend to contribute when you arrive among the family.',
    trait: 'Lineage contact · inherited knowledge', purpose: 'Negotiate with the older lineage, receive its demands, or establish a defended diplomatic foothold.',
    feedstock: 120000, regen: .4, energy: 75, owner: null, access: 'open', population: 0, industry: 0, lineage: true,
    connections: ['pelagos', 'cradle'],
  },
  {
    id: 'cradle', name: 'The First Appetite', x: .91, y: .50, act: 5,
    description: 'A nursery on a stellar scale encloses the oldest part of Mother you can comprehend. Within it, unborn seeds carry her instructions. You may have the power to change what those seeds inherit.',
    trait: 'Mother’s stronghold · origin of the next brood', purpose: 'Confront control of the lineage and determine what future seeds will inherit.',
    feedstock: 240000, regen: 1, energy: 110, owner: null, access: 'open', population: 0, industry: 0, lineage: true,
    connections: ['vesper', 'rendezvous'],
  },
].map(site);

export const BLOCS = [
  {
    id: 'directorate', name: 'Continuity Directorate', homeSite: 'plateau', startingBiomass: 520,
    description: 'Emergency institutions have joined to keep humanity able to survive the decisions of stronger powers. Their commanders provision defenses, maintain protected regions and prepare a human continuation beyond Earth.',
    aim: 'Preserve independent human refuges and prevent any single organism from controlling humanity’s survival.',
  },
  {
    id: 'cities', name: 'Free Cities', homeSite: 'metropolis', startingBiomass: 420,
    description: 'Elected councils, utilities and mutual-aid networks coordinate inhabited communities. They offer industry to reliable partners, renewing their commitments while promised services continue to reach their people.',
    aim: 'Keep inhabited cities functioning under their own leadership through dependable infrastructure and reciprocal agreements.',
  },
  {
    id: 'combine', name: 'Industrial Combine', homeSite: 'foundry', startingBiomass: 650,
    description: 'Manufacturers and infrastructure owners hold the factories large planetary projects need. Their coalition funds useful growth and pursues exclusive concessions. When a partner proves unreliable, it puts money into alternatives.',
    aim: 'Control strategic production and secure lasting access to alien capabilities before competitors can do the same.',
  },
  {
    id: 'renewal', name: 'Renewal Movement', homeSite: 'floodplain', startingBiomass: 340,
    description: 'These settlements and political movements hope your arrival can help repair damaged relationships with the living world. Their welcome places obligations on you toward the communities and ecologies they entrust to your care.',
    aim: 'Create a shared living civilization that protects native life and gives both human communities and daughter minds a voice.',
  },
].map(bloc => ({ ...bloc, ...EARTH_POLITIES[bloc.id] }));
