import test from 'node:test';import assert from 'node:assert/strict';
import{createBiologicalScenario}from'../scripts/helpers/v050-biological-scenario.mjs';
import{hungerDomainsView,hungerDomainsGatewayOccupationReason}from'../src/hunger-domains.js';
const seed=createBiologicalScenario().state;
function compare(s,api={}){const before=JSON.stringify(s),a=hungerDomainsView(s,api),b=hungerDomainsView(s,api,{}, {reuseReads:false});assert.deepEqual(a,b);assert.equal(JSON.stringify(s),before);return a;}
test('one-view gateway reuse preserves all domain offers and clears before changed owners',()=>{
 const s=structuredClone(seed);compare(s);
 const t=s.sites.find(t=>t.owned&&t.administration==='rule')||s.sites.find(t=>t.owned);s.selectedSite=t.id;t.administration='rule';s.forces.occupations??=[];s.forces.occupations.push({siteId:t.id,actorId:'player'});
 compare(s);t.biomass=0;compare(s);t.health=.1;compare(s);
 s.forces.reservations.push({id:'projection-review',groupIds:s.forces.groups.slice(0,2).map(g=>g.id)});compare(s);
 for(const n of Object.values(s.planetaryMetabolism.nodes))n.fuelKg=0;compare(s);
});
test('external API readings remain per-view and direct native occupation proof stays uncached',()=>{
 const s=structuredClone(seed);let blocked=false;const api={authorityReason:()=>blocked?'Authored blocked read':''};compare(s,api);blocked=true;compare(s,api);blocked=false;compare(s,api);
 const t=s.sites.find(t=>t.owned);s.selectedSite=t.id;t.administration='rule';s.forces.occupations.push({siteId:t.id,actorId:'player'});const expected=hungerDomainsGatewayOccupationReason(s,t);compare(s);assert.equal(hungerDomainsGatewayOccupationReason(s,t),expected);
});
