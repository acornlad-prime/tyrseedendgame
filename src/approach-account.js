import { archivedCommunityConsumed } from './community-hunt-archive.js';
/** Received, read-only distinctions. These are overlapping axes, never additive
 * population categories or a new source of authority. */
const rows=x=>Array.isArray(x)?x:[];
const amount=x=>Number.isFinite(x)&&x>=0?x:0;
export function approachAccountView(s,view) {
 const current=new Set(rows(view.presentation?.mapSites).filter(t=>t.information?.current===true).map(t=>t.id));
 const domainRows=new Map(rows(view.domainUnification?.domains).map(d=>[d.regionId||d.id,d]));
 const regions=rows(view.planetaryScale?.regions).filter(r=>r.siteId?current.has(r.siteId):domainRows.has(r.id));
 const civic=new Map(rows(view.planetaryCivilization?.regions).map(r=>[r.regionId,r]));
 const controlled=new Set(rows(s.forces?.occupations).filter(o=>o.actorId==='player'&&current.has(o.siteId)).map(o=>o.siteId));
 const outcomes=[...rows(s.lifeAccount?.receipts),...rows(s.lifeAccount?.sourceRanges)];
 const receipts=outcomes.filter(r=>r.outcome==='unified-living');
 const unified=receipts.reduce((n,r)=>n+amount(r.people),0);
 const coerced=receipts.filter(r=>r.coercive).reduce((n,r)=>n+amount(r.people),0);
 const identityRegions=Object.fromEntries(regions.map(r=>[r.id,domainRows.has(r.id)?{unifiedPopulation:amount(domainRows.get(r.id).livingPopulation),identityDeaths:amount(domainRows.get(r.id).historicalDeadPopulation)}:{unifiedPopulation:rows(s.hungerUnification?.tissues).filter(t=>t.siteId===r.siteId&&t.status!=='lost').reduce((n,t)=>n+amount(t.count),0),identityDeaths:outcomes.filter(t=>t.siteId===r.siteId&&['consumed','destroyed','conversion-death'].includes(t.outcome)).reduce((n,t)=>n+amount(t.people),0)+archivedCommunityConsumed(s,r.siteId)}]));
 return {identityRegions,visible:(s.campaign?.act||1)>=4||unified>0,scope:'Currently observed named regions and connected in-place domain bodies; unreceived regions are excluded. The identity count is recorded history, not a current census.',
  axes:[
   {id:'tissue',label:'Living tissue footprint',value:regions.reduce((n,r)=>n+amount(r.physicalAreaKm2),0),unit:'km²',note:'Physical network, not a national border or an independent population.'},
   {id:'control',label:'Residents under occupation',value:regions.filter(r=>controlled.has(r.siteId)||civic.get(r.id)?.occupation).reduce((n,r)=>n+amount(r.population),0),unit:'people',note:'Surviving separate residents. Occupation does not establish consent or hive identity.'},
   {id:'dependence',label:'Residents supplied by your network',value:regions.reduce((n,r)=>n+amount(r.servedPopulation),0),unit:'people',note:'Service exposure, not proof of captivity. Independent alternatives and exit rights are recorded separately in the agreements.'},
   {id:'identity',label:'People unified into one mind',value:unified,unit:'recorded transitions',note:`No longer autonomous human residents. ${coerced.toLocaleString('en-US')} transitions were coerced; these are not counted as deaths or independent taxpayers.`},
  ]};
}
