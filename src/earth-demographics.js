/** Rounded 2040 scenario populations, not a live census or an official forecast.
 * These records describe disjoint geographic units. They are initial conditions,
 * never ownership, consent, a second population account or spendable resources.
 * Source anchors and the bounded extrapolation are documented in
 * docs/EARTH-DEMOGRAPHIC-BASELINES.md. Population changes remain in site ledgers. */
const region = (name, population, areaKm2, authorityIds, geographicScope, extra = {}) => Object.freeze({
  name, population, areaKm2, authorityIds:Object.freeze(authorityIds), populationYear:2040,
  populationBasis:'rounded-2040-scenario', populationScope:`Rounded 2040 scenario residents of ${geographicScope}. This is an authored starting estimate, not a census forecast.`,
  ecologyBasis:'Authored game habitat fractions and recovery budgets, not surveyed land-cover statistics.',
  geographicScope, areaScope:`The represented footprint is ${geographicScope}; no other named Earth site includes it.`,
  ...extra,
});
const polar = (name, population, areaKm2, scope, extra={})=>region(name,population,areaKm2,[],scope,{
  populationBasis:'fictional-station-scenario',populationScope:population?'Fictional 2040 research and logistics personnel at the represented station hub; not the population of all King George Island.':'No resident population assigned to this Antarctic microhabitat; visiting field teams remain at their home station.',...extra,
});
const demographicSites = Object.freeze({
  hollow:polar('Collins Glacier core',0,.2,'the Collins Glacier core microhabitat'),
  marsh:polar('Fildes coastal brine pools',0,1.2,'the designated Fildes brine-pool microhabitats'),
  quarry:polar('Fildes moraine',0,.6,'the designated Fildes moraine microhabitat'),
  reservoir:polar('Fildes meltwater basin',0,1.8,'the designated Fildes meltwater microhabitat'),
  city:polar('Frei–Escudero research hub',180,.25,'the Frei–Escudero research and logistics hub',{authorityIds:Object.freeze(['CHL'])}),
  ridge:polar('King George Island relay',0,9,'the designated King George Island relay upland'),
  uplands:region('Santa Cruz, Argentine Patagonia',400000,244000,['ARG'],'Santa Cruz province, Argentina',{
    latitude:-49.3,longitude:-69.5,jurisdiction:'Argentina',localAuthority:'Santa Cruz provincial and municipal governments, local communities and landholders',
    legacyAuthorityIds:Object.freeze(['CHL','ARG']),
  }),
  coast:region('Magallanes, Chile',200000,132300,['CHL'],'the Chilean Magallanes region excluding its Antarctic claim',{
    latitude:-53.16,longitude:-70.91,jurisdiction:'Chile',localAuthority:'Magallanes regional government, municipalities and port authorities',
    legacyAuthorityIds:Object.freeze(['CHL','ARG']),
  }),
  floodplain:region('South Holland delta',4200000,2700,['NLD'],'the land portion of South Holland province, Netherlands',{
    latitude:51.95,longitude:4.5,jurisdiction:'Netherlands',localAuthority:'South Holland provincial and municipal authorities and Dutch water boards',
  }),
  granary:region('Uttar Pradesh farm region',265000000,240928,['IND'],'Uttar Pradesh, India, including its towns and cities; Delhi NCT is a separate territory and is excluded',{
    latitude:27.2,longitude:80.9,localAuthority:'Uttar Pradesh state government, urban local bodies, panchayats and agricultural cooperatives',
  }),
  forest:region('Republic of the Congo',9000000,342000,['COG'],'the Republic of the Congo; the Democratic Republic of the Congo is excluded',{
    latitude:-.8,longitude:15.8,jurisdiction:'Republic of the Congo',localAuthority:'Congolese national and local authorities, forest communities and customary custodians',
    legacyAuthorityIds:Object.freeze(['COD','COG']),
  }),
  foundry:region('Ruhr industrial region',5000000,4439,['DEU'],'the Regionalverband Ruhr area in North Rhine-Westphalia, Germany',{
    latitude:51.45,longitude:7.0,jurisdiction:'Germany and the European Union',localAuthority:'Ruhr municipalities and districts, North Rhine-Westphalia, works councils and industry',
  }),
  plateau:region('Luxembourg civil-protection region',800000,2586,['LUX'],'Luxembourg',{
    latitude:49.8,longitude:6.1,jurisdiction:'Luxembourg and the European Union',localAuthority:'Luxembourg national and municipal authorities with European civil-protection partners',
    legacyAuthorityIds:Object.freeze(['BEL','LUX']),
  }),
  metropolis:region('Delhi NCT',28000000,1483,['IND'],'the National Capital Territory of Delhi, India; neighboring NCR districts are excluded',{
    latitude:28.61,longitude:77.21,localAuthority:'Delhi NCT authorities, elected local councils and the Indian Union within their respective powers',
  }),
  archipelago:region('Southeast Sulawesi',3500000,36100,['IDN'],'Southeast Sulawesi province, Indonesia, excluding surrounding sea area',{
    latitude:-4.2,longitude:122.0,jurisdiction:'Indonesia',localAuthority:'Southeast Sulawesi provincial and local governments and island communities',
  }),
  saltfront:region('Qatar desalination region',3700000,11600,['QAT'],'Qatar',{
    latitude:25.3,longitude:51.2,jurisdiction:'Qatar',localAuthority:'Qatari public authorities, municipalities and water-service operators',
    legacyAuthorityIds:Object.freeze(['SAU','QAT','ARE']),
  }),
  shield:region('Manitoba',1800000,540300,['CAN'],'the land portion of Manitoba, Canada',{
    latitude:55.0,longitude:-97.0,jurisdiction:'Canada',localAuthority:'Manitoba and Canadian public authorities, Indigenous governments and local communities',
  }),
  caldera:region('Nakuru Rift region',3300000,7500,['KEN'],'Nakuru County, Kenya',{
    latitude:-.3,longitude:36.1,jurisdiction:'Kenya',localAuthority:'Nakuru County and Kenyan public authorities, energy agencies and local landholders',
    legacyAuthorityIds:Object.freeze(['KEN','TZA']),
  }),
  desert:region('Northern Territory',300000,1350000,['AUS'],'the Northern Territory, Australia',{
    latitude:-20.0,longitude:134.0,jurisdiction:'Australia',localAuthority:'Northern Territory and Australian public authorities with Traditional Owner land councils',
  }),
  southern:region('Entre Ríos river communities',1600000,78800,['ARG'],'Entre Ríos province, Argentina',{
    latitude:-32.0,longitude:-59.0,jurisdiction:'Argentina',localAuthority:'Entre Ríos provincial and municipal governments and basin communities',
    legacyAuthorityIds:Object.freeze(['BRA','ARG','PRY','URY']),
  }),
  icevault:region('Svalbard archive region',3000,61000,['NOR'],'Svalbard',{
    latitude:78.2,longitude:15.6,jurisdiction:'Norway',localAuthority:'Norwegian authorities, Svalbard local communities and international archive depositors',
  }),
  abyss:region('Mid-Atlantic Ridge habitats',0,50000,[],'the designated Mid-Atlantic Ridge deep-ocean corridor',{
    populationBasis:'uninhabited-marine-scenario',populationScope:'No permanent human population is assigned to this deep-ocean habitat footprint. Island residents belong to terrestrial ledgers.',
  }),
  meridian:region('Guangzhou municipal region',22000000,7434,['CHN'],'Guangzhou municipality, Guangdong, China; neighboring Pearl River Delta municipalities are excluded',{
    latitude:23.1,longitude:113.3,jurisdiction:'China',localAuthority:'Guangzhou municipal and Guangdong provincial authorities and licensed operators',
  }),
  orbital:region('Kourou launch region',30000,2160,['FRA'],'Kourou commune, French Guiana; neighboring communes are excluded',{
    latitude:5.16,longitude:-52.65,jurisdiction:'France and French Guiana',localAuthority:'Kourou, Guianese and French public authorities with space-agency partners',
  }),
});

// Provenance links describe the reference anchors, not official 2040 forecasts.
const sourceUrls={
  metropolis:['https://des.delhi.gov.in/sites/default/files/DES/generic_multiple_files/statistical_abstract-2024.pdf','https://des.delhi.gov.in/sites/default/files/inline-files/women_and_men_in_delhi_2024.pdf'],
  granary:['https://www.nri.up.gov.in/article/en/district-profiles','https://cbhidghs.mohfw.gov.in/sites/default/files/NHP/National-health-2020.pdf'],
  floodplain:['https://www.cbs.nl/nl-nl/cijfers/detail/70072ned','https://www.cbs.nl/nl-nl/cijfers/detail/85171NED'],
  foundry:['https://www.rvr.ruhr/fileadmin/user_upload/01_RVR_Home/02_Themen/Regionalplanung_Entwicklung/Wohnungsmarkt/Sechster_Regionaler_Wohnungsmarkbericht_Ruhr.pdf'],
  plateau:['https://statistiques.public.lu/en/actualites/2025/stn16-population-2025.html','https://statistiques.public.lu/fr/donnees/themes/territoire-environnement.html'],
  forest:['https://developpement-durable.gouv.cg/wp-content/uploads/2026/02/CDN-3.0-de-la-Republique-du-Congo-version-finale.pdf','https://population.un.org/wpp/'],
  caldera:['https://www.knbs.or.ke/wp-content/uploads/2023/09/2019-Kenya-population-and-Housing-Census-Volume-2-Distribution-of-Population-by-Administrative-Units.pdf'],
  archipelago:['https://sultra.bps.go.id/id/pressrelease/2021/01/21/896/jumlah-penduduk-sulawesi-tenggara-hasil-sensus-penduduk-2020-september-2020-sebesar-2-62-juta-jiwa.html','https://www.bps.go.id/id/statistics-table/3/VUZwV01tSlpPVlpsWlRKbmMxcFhhSGhEVjFoUFFUMDkjMw%3D%3D/luas-daerah-dan-jumlah-pulau-menurut-provinsi--2019.html'],
  saltfront:['https://mofa.gov.qa/en/state-of-qatar/Key-Facts-and-Information','https://population.un.org/wpp/'],
  shield:['https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=9810000501'],
  desert:['https://www.abs.gov.au/census/find-census-data/quickstats/2021/7'],
  uplands:['https://www.indec.gob.ar/ftp/cuadros/publicaciones/anuario_estadistico_2023.pdf'],
  coast:['https://censo2024.ine.gob.cl/wp-content/uploads/2025/12/sintesis_resultados_censo2024.pdf','https://www.subdere.gov.cl/sites/default/files/4.17%20Regio%CC%81n%20de%20Magallanes%20y%20Antartica%20Agosto%202018.pdf'],
  southern:['https://www.indec.gob.ar/ftp/cuadros/publicaciones/anuario_estadistico_2023.pdf'],
  meridian:['https://tjj.gz.gov.cn/stats_newtjyw/tjsj/tjgb/qtgb/content/post_10186269.html','https://mzzjj.gz.gov.cn/xxgk/ghjh/content/post_9310900.html'],
  icevault:['https://www.ssb.no/en/befolkning/folketall/statistikk/befolkningen-pa-svalbard'],
  orbital:['https://www.insee.fr/fr/statistiques/1405599?geo=COM-97304'],
};
export const EARTH_DEMOGRAPHICS=Object.freeze(Object.fromEntries(Object.entries(demographicSites).map(([id,site])=>[id,Object.freeze({...site,sourceUrls:Object.freeze(sourceUrls[id]||[])})])));

/** Preserve the meaning of old named footprints when definitions reconstruct. */
export const EARTH_LEGACY_SITE_DESCRIPTIONS=Object.freeze({
  uplands: 'Across a separately supplied expedition passage from Antarctica, selected Patagonian upland corridors offer cold steppe, sheltered utility sites and working regional infrastructure. Chilean and Argentine authorities retain their separate jurisdictions. The Drake Passage is transport, not continuous rootable ground.',
  coast: 'Punta Arenas and Ushuaia serve separate Chilean and Argentine logistics districts linking Antarctic programs to the wider world. The represented 2040 port partnership is fictional. Each city retains its government; a utility contract grants specified access, not sovereignty over Patagonia.',
  floodplain: 'Dutch water boards and municipalities manage selected Rhine–Meuse floodplain districts. Restored wetlands share the map with working towns and farms. Alliance custodians can negotiate for their parcels, not surrender the Netherlands.',
  granary: 'Selected Indian farming districts in the Indo-Gangetic plain supply cities beyond this atlas. Cooperatives and state authorities can sell agricultural residues. Consuming productive soil and crops instead would damage a real food system.',
  forest: 'Congolese forest communities and public authorities oversee selected Congo Basin districts. Local custodians offer narrow corridors under a restoration agreement; the forest is inhabited land, never an empty planetary pantry.',
  foundry: 'Germany’s Rhine–Ruhr corridor still makes machinery, steel and precision components. The North Sea Industrial Partnership coordinates participating factories and works councils. It can contract for plant capacity, not sell the surrounding cities.',
  plateau: 'An imagined 2040 civil-protection district in the Ardennes coordinates Belgian, Luxembourgish and wider European services. The UK–EU Directorate operates protected stores and command facilities under national mandates, dependent on working roads and factories.',
  metropolis: 'Selected Delhi metropolitan districts face heat and water stress while their elected and state authorities continue to govern. A living canopy could shelter the represented residents. Neither providing shade nor winning their gratitude transfers India to you.',
  archipelago: 'Indonesian provincial authorities and island communities offer designated offshore utility parcels along a long shipping corridor. The islands remain inhabited and sovereign. The represented utility parcels and former pilot stations have been evacuated in this scenario; surrounding Indonesian communities remain. Sea freight needs sustained support.',
  saltfront: 'Saudi, Qatari and Emirati water agencies contract for selected Gulf desalination installations. The industrial partnership coordinates participating operators across separate national jurisdictions. Living replacements could improve supply or concentrate the same dangerous leverage.',
  shield: 'Canadian observatories and associated North American warning stations investigate the ancient material associated with your origin and watch for any future arrivals. Nothing proves that the seed fell during the current human lifetime. National and Indigenous authorities retain their land; European participation is an exchange agreement. A warning network can cooperate with you and still prepare against you.',
  caldera: 'Designated Kenyan and Tanzanian geothermal utility districts lie along the East African Rift. The modeled parcels offer strong heat, not limitless unclaimed land. Local landholders and national grids remain beyond the reach of a single permission.',
  desert: 'Australian interior stations offer large, sparsely built utility parcels with little accessible renewable matter. The land still has Traditional Owners and public authorities. Collector crowns need material delivered across long distances; sparse settlement is not absence of rights.',
  southern: 'Brazilian, Argentine, Paraguayan and Uruguayan basin cooperatives share selected Paraná–La Plata districts through a fictional 2040 adaptation agreement. Farms and inhabited towns cooperate without dissolving their countries. A daughter inherits local promises, not a continent.',
  icevault: 'Norway hosts Svalbard’s seed preservation and, in this fictional 2040, an expanded international archive district. The cold ground contains protected deposits belonging to many communities. Directorate support grants no right to consume their common future.',
  abyss: 'A designated research-and-refuge corridor follows part of the Mid-Atlantic Ridge. Hydrothermal habitats contain native marine life. Pressure and distance can conceal a reserve heart, but neither international waters nor darkness make the ecology expendable.',
  meridian: 'Chinese municipal and provincial authorities oversee the Pearl River Delta’s participating freight and industrial districts. Local operators contract with overseas partners. Their factories, workers and government remain separate from the North Sea consortium’s account.',
  orbital: 'France and Guianese authorities operate an expanded launch coast near Kourou with ESA partners in this fictional 2040. Conventional launch facilities meet speculative alien lift anatomy here. The gateway is in South America, not an orbital elevator that exists today.',
});
