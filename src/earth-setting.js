import { earthOperationalBaseline } from './earth-operational-baselines.js';
import { EARTH_DEMOGRAPHICS, EARTH_LEGACY_SITE_DESCRIPTIONS } from './earth-demographics.js';
/** The human setting is a speculative 2040, not a claim about today's governments.
 * Static atlas metadata never grants ownership, knowledge, biomass or consent.
 * areaKm2 describes the administrative population scope or authored study parcel.
 * operationalAreaKm2 is the separately modeled local ecological ground.
 * Domain ecology covers everything outside those operational grounds, including
 * the rest of named administrative regions. Its population excludes named people.
 */
export const EARTH_SETTING = Object.freeze({
  year: 2040,
  title: 'Earth, 2040',
  startingRegion: 'King George Island, Antarctica',
  premise: 'A microscopic alien propagule preserved in Antarctic ice reactivates in 2040, after an unknown long dormancy. Its deposition predates the people sampling it; the original journey is still a mystery. National Antarctic programs cooperate under treaty arrangements while functioning countries continue beyond the ice.',
  speculation: 'Human technology in this fictional 2040 remains recognizable: stations, ships, aircraft, pumps, satellites, factories and conventional launch vehicles. Heat, water stress, changing fisheries, crop pressure and coastal defense create material problems without a total collapse. Alien biology is the major unknown. The new councils, treaties, characters and alien technology are imagined; recognizable countries and geography are its starting point.',
  politics: 'The four negotiating seats are overlapping institutions, not four empires. National governments, elected councils, public utilities, workers and local custodians retain distinct claims. A facility contract never transfers a country to its contractor.',
  scale: 'The Antarctic map shows nearby King George Island microhabitats and research infrastructure. The Earth atlas later reaches Patagonia and selected regional catchments across the inhabited continents. An atlas link can be a sea or air passage, not neighboring soil. Named populations occupy explicit, nonoverlapping regions, sometimes whole administrative units. Local ecological work covers smaller contact grounds; paid continental operations cover all ground outside them. Antarctica remains a local research network. The rounded population and ecological-area budgets each count their own scope exactly once.',
});
const place = (name, latitude, longitude, continent, jurisdiction, localAuthority, areaKm2, nativeFraction, biome, extra = {}) => Object.freeze({
  name, latitude, longitude, continent, jurisdiction, localAuthority, areaKm2, representedArea: areaKm2, nativeFraction,
  ecosystem: 'terrestrial', terrestrial: true, biome, ...extra,
});
const LEGACY_EARTH_SITES = Object.freeze({
  hollow: place('Collins Glacier core', -62.17, -58.88, 'Antarctica', 'Antarctic Treaty framework; no new sovereignty implied', 'National Antarctic programs and permitted scientific custodians', .2, .22, 'glacial-microbial', { scale: 'local' }),
  marsh: place('Fildes coastal brine pools', -62.20, -58.98, 'Antarctica', 'Antarctic Treaty framework; protected coastal environment', 'Local station environmental officers and research custodians', 1.2, .90, 'polar-coastal', { scale: 'local' }),
  quarry: place('Fildes moraine', -62.19, -58.91, 'Antarctica', 'Antarctic Treaty framework; environmental safeguards apply', 'Permitted Antarctic field teams and environmental custodians', .6, .08, 'polar-mineral', { scale: 'local' }),
  reservoir: place('Fildes meltwater basin', -62.18, -58.95, 'Antarctica', 'Antarctic Treaty framework; station utility jurisdiction', 'Station water crews and national program environmental officers', 1.8, .55, 'polar-freshwater', { scale: 'local' }),
  city: place('Frei–Escudero research hub', -62.21, -58.96, 'Antarctica', 'Antarctic Treaty framework; Chilean station-program authority', 'Chilean Antarctic programs and a fictional 2040 station utilities board', .25, .12, 'research-station', { scale: 'local', population:180, populationScope:'Fictional 2040 represented research and logistics personnel, not a city population.' }),
  ridge: place('King George Island relay', -62.06, -58.45, 'Antarctica', 'Antarctic Treaty framework; shared research communications', 'Participating national station programs', 9, .62, 'polar-upland', { scale: 'local' }),
  uplands: place('Patagonian upland corridors', -50.7, -72.5, 'South America', 'Chile and Argentina', 'Separate provincial authorities and local landholders', 400, .65, 'patagonian-steppe'),
  coast: place('Magellan port network', -53.5, -70.0, 'South America', 'Chile and Argentina', 'Punta Arenas and Ushuaia logistics partners under separate national governments', 1200, .30, 'coastal'),
  floodplain: place('Rhine–Meuse delta', 51.85, 4.8, 'Europe', 'Netherlands', 'Dutch water boards, municipalities and national government', 3000, .58, 'wetland'),
  granary: place('Indo-Gangetic farm districts', 27.2, 80.9, 'Asia', 'India', 'Indian state governments, panchayats and agricultural cooperatives', 50000, .40, 'farmland'),
  forest: place('Congo Basin forest districts', -.8, 21.4, 'Africa', 'Democratic Republic of the Congo and Republic of the Congo', 'National authorities, forest communities and customary custodians', 80000, .96, 'rainforest'),
  foundry: place('Rhine–Ruhr industrial corridor', 51.45, 7.0, 'Europe', 'Germany and the European Union', 'North Rhine-Westphalia municipalities, works councils and industry', 2200, .10, 'industrial'),
  plateau: place('Ardennes civil-protection district', 50.2, 5.7, 'Europe', 'Belgium, Luxembourg and the European Union', 'National civil-protection services under a shared European mandate', 800, .50, 'woodland'),
  metropolis: place('Delhi metropolitan districts', 28.61, 77.21, 'Asia', 'India', 'Delhi and neighboring state authorities and elected municipal councils', 1200, .10, 'urban'),
  archipelago: place('Indonesian island corridors', -4.2, 121.0, 'Asia', 'Indonesia', 'Indonesian provincial governments and island communities', 20000, .82, 'island'),
  saltfront: place('Gulf desalination corridor', 25.2, 52.0, 'Asia', 'Saudi Arabia, Qatar and the United Arab Emirates', 'Separate national water authorities and licensed operators', 4000, .10, 'arid-coastal'),
  shield: place('Canadian Shield observatories', 56.0, -96.0, 'North America', 'Canada', 'Canadian federal and provincial authorities, Indigenous governments and US liaison teams', 20000, .88, 'boreal'),
  caldera: place('East African Rift energy districts', -.7, 36.3, 'Africa', 'Kenya and Tanzania', 'National energy agencies, county authorities and local landholders', 10000, .78, 'savanna'),
  desert: place('Australian interior stations', -25.0, 134.0, 'Oceania', 'Australia', 'Australian and state authorities with Traditional Owner land councils', 60000, .91, 'arid'),
  southern: place('Paraná–La Plata cooperatives', -29.0, -57.0, 'South America', 'Brazil, Argentina, Paraguay and Uruguay', 'National and provincial governments, basin cities and farm cooperatives', 30000, .58, 'grassland'),
  icevault: place('Svalbard archive district', 78.2, 15.6, 'Europe', 'Norway', 'Norwegian authorities and international archive depositors', 1000, .90, 'tundra'),
  abyss: place('Mid-Atlantic Ridge habitats', 25.0, -45.0, 'Atlantic Ocean', 'International waters and relevant maritime jurisdictions', 'Scientific habitat operators under marine agreements', 50000, .99, 'deep-ocean', { ecosystem: 'marine', terrestrial: false }),
  meridian: place('Pearl River Delta exchange', 23.1, 113.3, 'Asia', 'China', 'Guangdong authorities, city governments and licensed port operators', 5000, .16, 'urban-industrial'),
  orbital: place('Guiana launch coast', 5.16, -52.65, 'South America', 'France, French Guiana and the European Union', 'French and Guianese authorities with ESA launch partners', 1000, .78, 'coastal-rainforest'),
});
/** Initial census/area profiles are immutable scenario baselines. Existing lives
 * keep the authored footprint and finite remainder they began with. Neither a
 * demographic revision nor a later loss can refill a person or material ledger. */
export const EARTH_CENSUS_PROFILE = 'earth-2040-v030';
export const EARTH_LEGACY_CENSUS_PROFILE = 'earth-v029';
const LEGACY_SITE_POPULATIONS = Object.freeze({ hollow:0, marsh:0, quarry:0, reservoir:0, city:180, ridge:0,
  uplands:0, coast:380000, floodplain:240000, granary:720000, forest:61000, foundry:540000, plateau:310000,
  metropolis:2400000, archipelago:0, saltfront:430000, shield:92000, caldera:0, desert:0, southern:880000,
  icevault:28000, abyss:0, meridian:1200000, orbital:170000 });
const legacySites = Object.freeze(Object.fromEntries(Object.entries(LEGACY_EARTH_SITES).map(([id,site])=>[id,Object.freeze({
  ...site, ...earthOperationalBaseline(EARTH_LEGACY_CENSUS_PROFILE,id,{...site,population:LEGACY_SITE_POPULATIONS[id]}), ...(EARTH_LEGACY_SITE_DESCRIPTIONS[id]?{description:EARTH_LEGACY_SITE_DESCRIPTIONS[id]}:{}), population:LEGACY_SITE_POPULATIONS[id], censusProfile:EARTH_LEGACY_CENSUS_PROFILE,
  authorityIds:EARTH_DEMOGRAPHICS[id].legacyAuthorityIds || EARTH_DEMOGRAPHICS[id].authorityIds,
  populationBasis:'legacy-scenario', populationScope:site.populationScope || 'Original authored district population retained for this existing life; not a current census or a revised 2040 forecast.',
  populationYear:2040, geographicScope:site.name, sourceUrls:Object.freeze([]),
  areaScope:'Original disjoint management footprint retained for this existing life. New geography does not enlarge historical territory.'
})])));
export const EARTH_SITES = Object.freeze(Object.fromEntries(Object.entries(LEGACY_EARTH_SITES).map(([id,site])=>[id,Object.freeze({
  ...site, ...EARTH_DEMOGRAPHICS[id], ...earthOperationalBaseline(EARTH_CENSUS_PROFILE,id,{...site,...EARTH_DEMOGRAPHICS[id]}), representedArea:EARTH_DEMOGRAPHICS[id].areaKm2 ?? site.areaKm2,
  censusProfile:EARTH_CENSUS_PROFILE,
})])));
export function earthCensusProfile(state) {
  const profile=typeof state==='string'?state:state?.earthCensusProfile;
  if(profile===undefined)return EARTH_CENSUS_PROFILE;
  if(profile!==EARTH_CENSUS_PROFILE&&profile!==EARTH_LEGACY_CENSUS_PROFILE)throw new Error('Earth census profile is malformed.');
  return profile;
}
export function earthSitesForState(state) { return earthCensusProfile(state)===EARTH_LEGACY_CENSUS_PROFILE?legacySites:EARTH_SITES; }
export function earthSiteForState(state,id) { return earthSitesForState(state)[typeof id==='string'?id:id?.id]; }
export function earthSiteOperationalBaseline(state,id) { const site=earthSiteForState(state,id);return Number.isFinite(site?.feedstock)?site:null; }

export const EARTH_POLITIES = Object.freeze({
  directorate: Object.freeze({ name: 'UK–EU Civil Protection Directorate', shortName: 'Civil Protection',
    description: 'In this 2040 scenario, UK and EU national emergency services maintain a joint alien-contact directorate, descended from European civil-protection cooperation. Its first Antarctic involvement is liaison under the host station programs; Chile and other participating countries retain their own authority. Its emergency mandate does not make it a world government.',
    aim: 'Protect residents, independent human refuges and national decision-making; contain dangerous alien growth with accountable, supplied defenses.' }),
  cities: Object.freeze({ name: 'Metropolitan Adaptation Assembly', shortName: 'Municipal Assembly',
    description: 'Antarctic station utility representatives begin the contact; Chilean and Argentine port councils, then Dutch, Indian and other municipal authorities, send their own delegates. Elected local government and national sovereignty continue. The assembly coordinates utilities and bargains for dependable services.',
    aim: 'Keep water, food, shelter and the right to leave under public control; negotiate with an organism as a separate political actor.' }),
  combine: Object.freeze({ name: 'North Sea Industrial Partnership', shortName: 'Industrial Partnership',
    description: 'An imagined 2040 consortium of European manufacturers, utilities and works cooperatives. Its Gulf and Chinese partners retain their own governments and contracts. It owns particular industrial assets and concessions, never the countries around them.',
    aim: 'Secure reliable energy, production and negotiated access to alien fabrication while protecting workers, plant and independent supply chains.' }),
  renewal: Object.freeze({ name: 'Watershed Restoration Alliance', shortName: 'Watershed Alliance',
    description: 'A fictional 2040 network linking Antarctic environmental custodians, Dutch water boards and locally mandated forest and river custodians. African and South American communities speak for their own land; participation does not dissolve their governments or customary rights.',
    aim: 'Protect native life, local consent and functioning watersheds; make ecological limits binding on humans and growing minds alike.' }),
});

// UI aliases translate authored place references without modifying historical
// records, consent, custom mind names or stable mechanical IDs.
const aliases = [
  ['Swanscombe hollow','Collins Glacier core'], ['Rainham Marshes','Fildes coastal brine pools'], ['Ebbsfleet chalk works','Fildes moraine'], ['Hanningfield water district','Fildes meltwater basin'], ['North Downs relay','King George Island relay'], ['Gravesend','Frei–Escudero research hub'], ['Thames estuary','King George Island'], ['Weald upland corridors','Patagonian upland corridors'], ['North Sea port network','Magellan port network'],
  ['The Equatorial Ascension','Guiana launch coast'], ['Equatorial Ascension','Guiana launch coast'],
  ['The Bellwether Uplands','Patagonian upland corridors'], ['Bellwether Uplands','Patagonian upland corridors'],
  ['The Orison Coast','Magellan port network'], ['Orison Coast','Magellan port network'],
  ['The Lowwater Commons','Rhine–Meuse delta'], ['Lowwater Commons','Rhine–Meuse delta'],
  ['The Nine-River Granary','Indo-Gangetic farm districts'], ['Nine-River Granary','Indo-Gangetic farm districts'],
  ['The Old Rainwood','Congo Basin forest districts'], ['Old Rainwood','Congo Basin forest districts'],
  ['The Vey Foundry Belt','Rhine–Ruhr industrial corridor'], ['Vey Foundry Belt','Rhine–Ruhr industrial corridor'],
  ['The Bastion Plateau','Ardennes civil-protection district'], ['Bastion Plateau','Ardennes civil-protection district'],
  ['The City of Leth','Delhi metropolitan districts'], ['City of Leth','Delhi metropolitan districts'],
  ['The Unlit Archipelago','Indonesian island corridors'], ['Unlit Archipelago','Indonesian island corridors'],
  ['The Saltfront Works','Gulf desalination corridor'], ['Saltfront Works','Gulf desalination corridor'],
  ['The Auroral Shield','Canadian Shield observatories'], ['Auroral Shield','Canadian Shield observatories'],
  ['The Red Caldera Chain','East African Rift energy districts'], ['Red Caldera Chain','East African Rift energy districts'],
  ['The Pale Interior','Australian interior stations'], ['Pale Interior','Australian interior stations'],
  ['The Southern Canopy','Paraná–La Plata cooperatives'], ['Southern Canopy','Paraná–La Plata cooperatives'],
  ['The Last Ice Vault','Svalbard archive district'], ['Last Ice Vault','Svalbard archive district'],
  ['The Sable Trench','Mid-Atlantic Ridge habitats'], ['Sable Trench','Mid-Atlantic Ridge habitats'],
  ['The Meridian Exchange','Pearl River Delta exchange'], ['Meridian Exchange','Pearl River Delta exchange'],
  ['Glasswater marsh','Fildes coastal brine pools'], ['Glasswater Marsh','Fildes coastal brine pools'], ['Glasswater','Fildes'],
  ['Northwater reservoir','Fildes meltwater basin'], ['Northwater Reservoir','Fildes meltwater basin'], ['Northwater','Fildes'],
  ['The white quarry','Fildes moraine'], ['The listening ridge','King George Island relay'], ['The first hollow','Collins Glacier core'],
  ['Saint Orison','Frei–Escudero research hub'], ['Hollow Basin','King George Island'],
  ['Continuity Directorate','UK–EU Civil Protection Directorate'], ['Free Cities','Metropolitan Adaptation Assembly'],
  ['Industrial Combine','North Sea Industrial Partnership'], ['Renewal Movement','Watershed Restoration Alliance'],
];
export function earthText(text) {
  let value = String(text ?? '');
  for (const [oldName, newName] of aliases) value = value.replaceAll(oldName, newName);
  return value.replace(/\bLeth\b/g, 'Delhi').replace(/\bOrison\b/g, 'Frei–Escudero research hub');
}
export function earthSiteName(siteOrId,state) {
  const id = typeof siteOrId === 'string' ? siteOrId : siteOrId?.id;
  return earthSiteForState(state ?? (typeof siteOrId==='object'?siteOrId.censusProfile:undefined),id)?.name || (typeof siteOrId === 'object' ? siteOrId?.name : id) || '';
}
/** Apply only immutable definition fields. Saves reconstruct definitions through
 * the ordinary engine migration; historical prose and paid ledgers stay intact. */
export function earthSiteDefinition(definition, state) {
  const meta = earthSiteForState(state, definition.id);
  const localPositions={hollow:[29,58],marsh:[18,40],quarry:[43,65],reservoir:[78,16],city:[64,58],ridge:[65,84]};
  const position=localPositions[definition.id];
  return meta ? { ...definition, ...meta, ...(position?{x:position[0],y:position[1]}:{}) } : definition;
}
const radians = x => x * Math.PI / 180;
export function earthDistanceKm(from, to, state) {
  const context=state ?? (typeof from==='object'?from?.censusProfile:undefined);
  const a = earthSiteForState(context,from), b = earthSiteForState(context,to);
  if (!a || !b) return null;
  const dlat = radians(b.latitude-a.latitude), dlon = radians(b.longitude-a.longitude);
  const h = Math.sin(dlat/2)**2 + Math.cos(radians(a.latitude))*Math.cos(radians(b.latitude))*Math.sin(dlon/2)**2;
  return Math.round(6371 * 2 * Math.asin(Math.min(1, Math.sqrt(h))));
}
/** Route class is independent of schematic screen coordinates. Multipliers are
 * compressed game logistics, not literal hours or a claim of open public routes.
 * Call only after the existing neighbor/access checks have accepted an edge. */
export function earthRoute(from, to, state) {
  const fromId = typeof from === 'string' ? from : from?.id, toId = typeof to === 'string' ? to : to?.id;
  const context=state ?? (typeof from==='object'?from?.censusProfile:undefined);
  const a = earthSiteForState(context,fromId), b = earthSiteForState(context,toId), distanceKm = earthDistanceKm(fromId, toId,context);
  if (!a || !b) return { kind: 'offworld', label: 'Offworld passage', distanceKm: null, durationFactor: 1, capacityFactor: 1 };
  if (fromId === toId) return { kind: 'local', label: 'At this site', distanceKm: 0, durationFactor: 1, capacityFactor: 1 };
  if (a.scale === 'local' && b.scale === 'local') return { kind: 'local', label: 'King George Island local passage', distanceKm, durationFactor: 1, capacityFactor: 1 };
  if (distanceKm <= 1500 && a.continent === b.continent && a.terrestrial && b.terrestrial) return { kind: 'regional', label: 'Regional freight corridor', distanceKm, durationFactor: 1.5, capacityFactor: .8 };
  return { kind: 'long-distance', label: a.ecosystem === 'marine' || b.ecosystem === 'marine' ? 'Ocean-surface / deep-sea passage' : 'Long-distance sea / air corridor', distanceKm,
    durationFactor: distanceKm > 8000 ? 4 : 3, capacityFactor: distanceKm > 8000 ? .3 : .45 };
}
export function earthSettingView(state) {
  const known = (state.sites || []).filter(s => s.discovered || s.owned);
  const language = state.discoveries?.includes('language'), wider = (state.campaign?.act || 1) >= 3;
  return { year: EARTH_SETTING.year, title: EARTH_SETTING.title, region: EARTH_SETTING.startingRegion,
    premise: language ? EARTH_SETTING.premise : 'Earth, 2040. A microscopic anomaly preserved in Antarctic ice begins to wake. How long it slept, and how it arrived, are not yet known.',
    speculation: EARTH_SETTING.speculation, politics: language ? EARTH_SETTING.politics : null, scale: wider ? EARTH_SETTING.scale : 'These six nearby sites lie on King George Island in maritime Antarctica. They begin as microhabitats and a research-station network, not a city-state.',
    polities: language ? Object.entries(EARTH_POLITIES).filter(([id]) => id === 'cities' || id === 'directorate' || wider).map(([id,p]) => ({ id, ...p })) : [],
    observedContinents: [...new Set(known.map(s => EARTH_SITES[s.id]?.continent).filter(Boolean))],
  };
}

/** Late-game domain budgets are deliberately explicit scenario abstractions.
 * A gateway reveals a domain's existence; it does NOT transfer that domain's
 * land, people, supply or consent. Domain actions must separately pay for reach,
 * establish access and record actual affected area. No passive site multiplier.
 * Approximate continental proportions are normalized to a 149m km² game land
 * budget; these are not surveyed national areas or a demographic forecast.
 */
export const EARTH_LAND_BUDGET_KM2 = 149000000;
export const EARTH_OCEAN_BUDGET_KM2 = 361000000;
const domainNativeFractions = {europe:.65,africa:.82,asia:.65,north_america:.8,south_america:.88,oceania:.8,antarctica:.05};
const domainDefinitions = [
  { id:'europe', name:'European hinterlands', continent:'Europe', weight:10.18, scenarioPopulation:700000000, gatewaySiteIds:['foundry','plateau','floodplain'], countries:'European national governments, the United Kingdom and European Union institutions', biome:'temperate forests, farms, mountains and cities' },
  { id:'africa', name:'African continental bioregions', continent:'Africa', weight:30.37, scenarioPopulation:2000000000, gatewaySiteIds:['forest','caldera'], countries:'African national governments, African Union coordination, regional and customary authorities', biome:'rainforest, savanna, drylands, farms and cities' },
  { id:'asia', name:'Asian continental bioregions', continent:'Asia', weight:44.58, scenarioPopulation:5200000000, gatewaySiteIds:['granary','metropolis','saltfront','meridian','archipelago'], countries:'Separate Asian national governments, provincial authorities and local communities', biome:'monsoon forests, steppes, deserts, farms and metropolitan regions' },
  { id:'north_america', name:'North American bioregions', continent:'North America', weight:24.71, scenarioPopulation:750000000, gatewaySiteIds:['shield'], countries:'Canada, United States, Mexico and other national and Indigenous governments', biome:'boreal forests, prairies, deserts, farms and cities' },
  { id:'south_america', name:'South American bioregions', continent:'South America', weight:17.84, scenarioPopulation:500000000, gatewaySiteIds:['coast','uplands','southern','orbital'], countries:'South American national and Indigenous governments; French authorities in French Guiana', biome:'Amazonian and Atlantic forests, Andes, grasslands, farms and cities' },
  { id:'oceania', name:'Australian and Pacific bioregions', continent:'Oceania', weight:8.56, scenarioPopulation:49995000, gatewaySiteIds:['desert','archipelago'], countries:'Australia, New Zealand and independent Pacific states, with Indigenous and island authorities', biome:'drylands, tropical forests, islands, reefs and cities' },
  { id:'antarctica', name:'Antarctic terrestrial refuges', continent:'Antarctica', weight:14.2, scenarioPopulation:5000, gatewaySiteIds:['ridge','coast','southern','desert','icevault'], countries:'Participating Antarctic Treaty states and scientific stations; no single national sovereignty assumed', biome:'ice-free refuges, ice sheets and research stations' },
];
const totalLandWeight = domainDefinitions.reduce((sum,d) => sum+d.weight,0);
// Administrative population scopes and operational ecological scopes partition
// independently. A local withdrawal cannot consume all of a named province.
const ecologicalArea = site => site.operationalAreaKm2 ?? site.areaKm2;
const landFootprint = (sites,continent) => Object.values(sites).filter(s => s.terrestrial && s.continent===continent).reduce((sum,s) => sum+ecologicalArea(s),0);
function domainProfile(sites) {
let assignedLand = 0;
return Object.freeze([
  ...domainDefinitions.map((d,index) => {
    const continentalAreaKm2 = index===domainDefinitions.length-1 ? EARTH_LAND_BUDGET_KM2-assignedLand : Math.round(EARTH_LAND_BUDGET_KM2*d.weight/totalLandWeight);
    assignedLand += continentalAreaKm2;
    const representedSiteAreaKm2 = landFootprint(sites,d.continent);
    return Object.freeze({ ...d, nativeFraction:domainNativeFractions[d.id], ecosystem:'terrestrial', terrestrial:true, minAct:4, continentalAreaKm2, representedSiteAreaKm2,
      areaKm2:continentalAreaKm2-representedSiteAreaKm2,
      populationScope:'Fictional 2040 continental scenario total, including represented districts; subtract actual initial site population before assigning a remainder ledger.',
      areaScope:sites===legacySites?'Unrepresented continental remainder; excludes named site footprints. Revealing a gateway does not damage, own or supply this area.':'Continental ecological remainder, including ground within named administrative regions outside their local contact grounds. Named residents are counted separately. A gateway grants no area, supply or consent.' });
  }),
  Object.freeze({ id:'ocean', name:'Global ocean bioregions', continent:'Ocean', nativeFraction:.99, ecosystem:'marine', terrestrial:false, minAct:4,
    continentalAreaKm2:EARTH_OCEAN_BUDGET_KM2, representedSiteAreaKm2:ecologicalArea(sites.abyss),
    areaKm2:EARTH_OCEAN_BUDGET_KM2-ecologicalArea(sites.abyss), scenarioPopulation:0, gatewaySiteIds:['abyss','archipelago','coast'],
    countries:'Coastal states within their maritime jurisdictions and international ocean agreements', biome:'continental shelves, open ocean and deep-sea habitats',
    populationScope:'Marine ecology budget; people on islands remain in their land-domain records.', areaScope:'Ocean remainder, excluding the represented Mid-Atlantic habitat footprint.' }),
]);
}
export const EARTH_DOMAINS = domainProfile(EARTH_SITES);
const legacyDomains = domainProfile(legacySites);
export function earthDomainsForState(state) { return earthCensusProfile(state)===EARTH_LEGACY_CENSUS_PROFILE?legacyDomains:EARTH_DOMAINS; }
export function earthDomainForState(state,id) { return earthDomainsForState(state).find(d=>d.id===(typeof id==='string'?id:id?.id)); }
export function earthDomainInitialPopulation(state,id) {
  const d=earthDomainForState(state,id);if(!d)return 0;
  const sites=Object.values(earthSitesForState(state));
  const detailed=sites.filter(site=>site.terrestrial&&site.continent===d.continent).reduce((n,site)=>n+site.population,0);
  return Math.max(0,d.scenarioPopulation-detailed);
}
export function earthDomainGateways(state, domainId) {
  const domain = earthDomainForState(state,domainId);
  if (!domain) return [];
  return domain.gatewaySiteIds.map(id => (state.sites||[]).find(s => s.id===id)).filter(s => s?.discovered || s?.owned);
}
