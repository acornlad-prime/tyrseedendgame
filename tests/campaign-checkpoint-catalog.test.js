import test from 'node:test';
import assert from 'node:assert/strict';
import {act} from '../src/engine.js';
import {readCampaignCatalog,loadCampaignCheckpoint,selectCampaignScenarios,checkpointHash} from '../scripts/helpers/campaign-checkpoint-catalog.mjs';
test('catalog keeps source and migration provenance without global source invalidation',()=>{
 const c=readCampaignCatalog();assert(c.coverageGaps.some(g=>g.id==='earned-ending-eligibility'));
 for(const p of c.checkpoints){assert.equal(p.provenance.kind,['interlocking-feeding-earned','living-native-path-ready'].includes(p.id)?'earned-derived':'authored');assert(p.provenance.originalSourceSha256);assert(p.provenance.originalStateSha256);}
 const p=c.checkpoints.find(p=>p.id==='stellarExtension');assert(p.provenance.migrations.length);assert.notEqual(p.stateSha256,p.provenance.originalStateSha256);
});
test('authored proposal checkpoint branches independently and declines without breaking promise',()=>{
 const a=loadCampaignCheckpoint('proposalTerms'),b=loadCampaignCheckpoint('proposalTerms');const before=checkpointHash(b.state);
 assert(act(a.state,'life-engagement-abandon',{id:'engagement-2'}).ok);
 assert.equal(a.state.planetaryEngagement.operations[0].status,'declined');assert.equal(a.state.planetaryEngagement.institutions[0].broken,0);
 assert.equal(checkpointHash(b.state),before);assert.equal(checkpointHash(loadCampaignCheckpoint('proposalTerms').state),before);
});
test('selected reusable stellar checkpoint reloads exactly and exercises paid consent extension',()=>{
 const {state}=loadCampaignCheckpoint('stellarExtension');const site=state.sites.find(s=>s.id==='lunar_refuge'),before=site.biomass;
 assert(act(state,'agreement-extend',{id:'agreement-1',siteId:'lunar_refuge',sourceId:'lunar_refuge'}).ok);
 assert.equal(before-site.biomass,100);assert(state.governance.agreements[0].siteIds.includes('lunar_refuge'));
});
test('probation cannot claim immediate earned cooperation',()=>{
 const {state}=loadCampaignCheckpoint('stellarProbation');assert.equal(state.humanAgendas.contracts[0].verifiedSeconds,0);
 assert.equal(act(state,'life-human-contract-cooperate',{id:'human-1'}).ok,false);
});
test('archive substitution and state corruption fail before restore',()=>{
 const c=readCampaignCatalog();c.sources.proposal.archiveSha256='0'.repeat(64);assert.throws(()=>loadCampaignCheckpoint('proposalTerms',{catalog:c}),/archive checksum/);
 const next=readCampaignCatalog();next.checkpoints.find(p=>p.id==='proposalTerms').stateSha256='0'.repeat(64);assert.throws(()=>loadCampaignCheckpoint('proposalTerms',{catalog:next}),/state checksum/);
 assert.throws(()=>loadCampaignCheckpoint('not-a-save'),/Unknown campaign/);
});
test('affected selection is narrow; new source modules fail rather than claim broad coverage',()=>{
 const plan=selectCampaignScenarios(['src/planetary-engagement.js','README.md']);assert.deepEqual(plan.scenarios.map(s=>s.id),['proposal-decline']);assert.deepEqual(plan.unmapped,[]);
 assert.deepEqual(selectCampaignScenarios(['src/new-content.js']).unmapped,['src/new-content.js']);
 assert.throws(()=>selectCampaignScenarios(['src/new-content.js'],{manifest:{format:1,modules:{'src/new-content.js':{exemption:{reason:'skip'}}}}}),/Incomplete exemption/);
 const explicit=selectCampaignScenarios(['src/art/example.svg'],{manifest:{format:1,modules:{'src/art/example.svg':{exemption:{reason:'Static artwork only; no gameplay behavior changes.',test:'visual review'}}}}});assert.equal(explicit.exemptions.length,1);
});
test('adopted mass-arrival receipt conserves completed people without replaying voyage',()=>{
 const {state}=loadCampaignCheckpoint('planetaryMigrationArrival');
 assert.equal(state.regionalTransport.arrivals['domain:asia'],1000000);
 assert.equal(state.regionalTransport.lostPopulation,0);
 assert.equal(state.regionalTransport.orders[0].delivered,1000000);
 assert.equal(state.regionalTransport.voyages.reduce((n,v)=>n+v.people,0),0);
});

test("new warfare obligations retain cached scenarios and name narrow native/browser proofs",()=>{const p=selectCampaignScenarios(["src/engine.js","src/living-conflict.js","src/swarm-raids-ui.js"]);assert(p.scenarios.length>0);assert(p.focusedTests.includes("tests/swarm-warfare-engine.test.js"));assert(p.focusedTests.includes("tests/swarm-warfare-browser-fixtures.test.js"));assert.equal(p.focusedTests.filter(t=>t==="tests/swarm-warfare-engine.test.js").length,1);});
