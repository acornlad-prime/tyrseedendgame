// Synthetic adult UI input, NOT an earned campaign or a performance benchmark.
// Preparation is Node-only. Every subsequent undertaking uses native commands.
import assert from 'node:assert/strict';
import {createGame,act,restoreGame,getView} from '../../src/engine.js';
import {createAccessAgreement} from '../../src/governance.js';
import {anatomy} from '../../tests/helpers/mobility-fixture.js';
export const delegation={regionId:'site:granary',sourceSiteId:'granary',kind:'cooperation'};
export function prepareEngagementBrowserFixture(){
 const s=createGame('hollow',{initializeMicrobial:false});
 s.campaign.act=4;s.event=null;s.campaign.policies.feed='mixed';
 const g=s.sites.find(x=>x.id==='granary');
 Object.assign(g,{owned:true,discovered:true,health:1,biomass:1000,population:1000});
 // Explicit prepared territorial access, not a claim this fixture earned it.
 createAccessAgreement(s,g.owner,{civicPowersRequestAccess:()=>({broad:true,siteIds:[g.id]})});
 anatomy(s,g.id,{cortex:3,solar:3});s.selectedSite=g.id;
 assert(act(s,'speed',{value:1}).ok);s.paused=true;
 const raw=JSON.parse(JSON.stringify(s));assert.deepEqual(restoreGame(structuredClone(raw)),raw);
 return raw;
}
export function engagementPreflight(){
 const s=prepareEngagementBrowserFixture();
 assert(act(s,'life-engagement-start',delegation).ok);
 const o=s.planetaryEngagement.operations[0];assert.equal(o.status,'terms');assert(s.paused);
 const before=s.sites.find(x=>x.id==='granary').biomass;
 assert(act(s,'life-engagement-choose',{id:o.id,choice:'pilot'}).ok);
 assert(act(s,'life-engagement-choose',{id:o.id,choice:'supply'}).ok);
 assert.equal(before-s.sites.find(x=>x.id==='granary').biomass,80);
 const choice=getView(s,{includePlanning:false}).engagement.operations[0].interventions.choices.find(c=>c.ok);
 assert(choice);const reserve=s.sites.find(x=>x.id==='granary').biomass;
 assert(act(s,choice.action,choice.payload).ok);
 const job=s.campaignFrontiers.jobs.at(-1);assert.equal(reserve-s.sites.find(x=>x.id==='granary').biomass,job.cost);
 s.paused=true;assert.deepEqual(restoreGame(structuredClone(s)),s);
 return {elapsed:s.elapsed,charterCost:80,interventionCost:job.cost,action:choice.action,payload:choice.payload};
}
