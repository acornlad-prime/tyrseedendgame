/** Coarse operational partitions of the existing uncommitted theater, not new
 * countries, census, named-city territory, or surveyed tactical borders. */
export const PLANETARY_SECTOR_PILOTS={
 as_china:{name:'Chinese represented heartlands',entry:'coast',gatewaySiteId:'meridian',sectors:[{id:'coast',name:'Coastal industrial approaches',share:.3,industrialShare:.5},{id:'river',name:'River transport junctions',share:.3,industrialShare:.35},{id:'interior',name:'Interior supply basins',share:.4,industrialShare:.15}],links:[['coast','river'],['river','interior']]},
 oc_australia:{name:'Australian represented continental systems',entry:'east',gatewaySiteId:'desert',gatewaySectorId:'interior',sectors:[{id:'east',name:'Eastern coastal systems',share:.3,industrialShare:.5},{id:'interior',name:'Interior freight junctions',share:.4,industrialShare:.15},{id:'west',name:'Western coastal systems',share:.3,industrialShare:.35}],links:[['east','interior'],['interior','west']]}
};
export const SECTOR_ASSET_KEYS=['industryUnits','infrastructureUnits','materielUnits','fuelUnits','rawMaterialsUnits','refineryFeedUnits'];
