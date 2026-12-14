import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCampaignCohesionCheckpoint} from '../scripts/helpers/campaign-cohesion-fixture.mjs';
for(const id of ['act-iii','regional-terminal'])test(`immutable earned-derived ${id} verifies hashes and strictly restores without replaying its prefix`,()=>{
 const {state:s,manifest,provenance}=loadCampaignCohesionCheckpoint(id);assert.equal(s.campaign.act,3);assert.equal(s.campaign.path,'exodus');assert.deepEqual(provenance.assistance,[]);assert.equal(provenance.unchangedSingleSourceRun,false);assert.deepEqual(manifest.runtimeRepair.files.map(x=>x.path),['src/hunger-swarm.js']);
 const raid=s.swarmRaids.records.find(r=>r.captured===1);assert(raid);assert.equal(raid.status,'complete');assert.equal(s.sites.find(t=>t.id==='city').population,179);assert.equal(s.sites.find(t=>t.id==='city').owned,false);
 if(id==='act-iii'){assert.equal(s.elapsed,3914);assert.equal(s.hungerSwarm.jobs.length,0);assert.equal(s.feedingFronts.plans.length,0);}
 else{assert.equal(s.elapsed,4130);const p=s.feedingFronts.plans[0],j=s.hungerSwarm.jobs.find(j=>j.id===p.nativeJobId);assert.equal(p.status,'completed');assert.equal(j.processed,j.stock);assert.equal(j.yielded,j.stock*.7);assert.equal(p.delivered,60);assert.equal(p.growthCost,60);assert.equal(s.sites.find(t=>t.id==='hollow').organs.conduit,1);}
});
