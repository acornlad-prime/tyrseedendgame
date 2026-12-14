import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {restoreGame} from '../src/engine.js';
import {continueEmergencyCampaign,continueEmergencyAfterLoss} from './helpers/emergency-campaign-player.js';

export function verifyEmergencyFeasibility(result) {
  assert.equal(result.completed,false,'this earned checkpoint demonstrates a competing-front blocker, not emergency success');
  assert.equal(result.report.reason,'wrong-front',JSON.stringify(result.report));
  assert.ok(result.report.elapsedSinceOpening<=1200);
  const attack=result.report.attack;
  assert.equal(attack.actorId,'combine'); assert.equal(attack.kind,'secure');
  assert.equal(attack.sourceId,'foundry'); assert.equal(attack.targetId,'meridian');
  assert.equal(attack.status,'moving'); assert.equal(attack.initialSupport,60);
  assert.equal(attack.initialCapital,140);
  assert.equal(result.state.campaign.factions.combine.treaty,false);
  assert.ok(result.state.campaign.factions.combine.relation < -20);
  const reports=result.report.observations;
  assert.ok(reports.find(r=>r.siteId==='caldera')?.rooted);
  assert.ok(reports.find(r=>r.siteId==='meridian').industry>reports.find(r=>r.siteId==='caldera').industry);
  for(const id of attack.groupIds) {
    const group=result.state.forces.groups.find(g=>g.id===id);
    assert.equal(group.actorId,'combine');assert.equal(group.operationId,attack.id);
    assert.equal(group.location.kind,'travel');assert.equal(group.location.to,'meridian');
    assert.ok(group.capital.every(c=>c>0));
  }
  const source=result.state.sites.find(s=>s.id==='caldera');
  assert.ok(source.owned);assert.equal(source.owner,null);assert.equal(source.population,0);
  for(const organ of ['heart','feeder','collector','nursery'])assert.ok(source.organCosts[organ].length>0);
  assert.equal(result.state.forces.groups.filter(g=>g.actorId==='player'&&g.formId==='warden'&&g.location.kind==='site'&&g.location.siteId==='caldera').length,2);
  assert.equal(result.milestones.filter(m=>m.action==='operation').length,3);
  assert.equal(result.milestones.filter(m=>m.action==='operation-withdraw').length,3);
  assert.equal(result.milestones.some(m=>m.action==='strategic-withdrawal'),false);
  assert.equal(result.state.strategicOperations.jobs.length,0);
  for(const checkpoint of result.snapshots)assert.deepEqual(restoreGame(structuredClone(checkpoint.state)),checkpoint.state);
}

// Use only a serialized, genuinely earned commissioned opening. This is a
// diagnostic of that opening's competing front, NOT completed retreat coverage.
const openingPath=process.env.LONG_HUNGER_EMERGENCY_OPENING;
let prepared;
const preparation=()=>prepared ||= continueEmergencyCampaign(JSON.parse(readFileSync(openingPath,'utf8')));
test('earned Combine response identifies the competing-front emergency blocker',{
  timeout:60000,skip:!openingPath,
},t=>{
  const result=preparation();
  verifyEmergencyFeasibility(result);
  t.diagnostic(JSON.stringify({elapsed:result.state.elapsed,...result.report.attack,blocker:result.report.message}));
});

export function verifyCompletedEmergency(result) {
  assert.equal(result.completed,true,JSON.stringify(result.report));
  const s=result.state,record=s.strategicOperations.records.find(r=>r.kind==='withdrawal');
  assert.equal(record.status,'completed');assert.equal(record.emergency,true);
  assert.equal(record.sourceId,'caldera');assert.equal(record.targetId,'orbital');
  assert.equal(record.delivered,20);assert.equal(record.rescuedCapital,18);
  const source=s.sites.find(t=>t.id==='caldera'),destination=s.sites.find(t=>t.id==='orbital');
  assert.equal(source.owned,false);assert.equal(source.biomass,0);
  assert.equal(Object.values(source.organs).reduce((a,b)=>a+b,0),0);
  assert.deepEqual(destination.organCosts.feeder,[18]);assert.ok(destination.organs.heart>0);
  for(const id of record.groupIds){const g=s.forces.groups.find(g=>g.id===id);assert.deepEqual(g.capital,[70]);assert.equal(g.location.kind,'site');assert.equal(g.location.siteId,'orbital');}
  assert.equal(record.groupIds.length,2);assert.equal(s.regionalMobility.jobs.length,0);
  const capture=result.snapshots.find(x=>x.label==='Meridian root sacrificed; residents preserved');
  if(capture){
    assert.equal(capture.state.sites.find(t=>t.id==='meridian').population,1200000);
    assert.equal(capture.state.sites.find(t=>t.id==='meridian').industry,40);
    assert.equal(capture.state.sites.find(t=>t.id==='meridian').owned,false);
    assert.equal(capture.state.forces.groups.some(g=>g.id==='g1'),false,'stranded scout is a real sacrifice');
    assert.ok(capture.state.stats.lost>18000);
    const before=result.snapshots.find(x=>x.label==='actual post-loss hostile response').state;
    const funded=result.snapshots.find(x=>x.label==='funded rear-guard emergency').state;
    assert.equal(before.sites.find(t=>t.id==='hollow').biomass-funded.sites.find(t=>t.id==='hollow').biomass,100);
    assert.equal(before.sites.find(t=>t.id==='caldera').biomass-funded.sites.find(t=>t.id==='caldera').biomass,110);
    assert.equal(funded.stats.spent-before.stats.spent,162);
    assert.equal(funded.strategicOperations.jobs[0].feeEscrow,28,'relocation fee is reserved, not spent a second time before launch');
  }
  for(const checkpoint of result.snapshots)assert.deepEqual(restoreGame(structuredClone(checkpoint.state)),checkpoint.state);
}

test('earned real-loss continuation completes a lawful supplied emergency evacuation',{
  timeout:60000,skip:!openingPath,
},t=>{
  const opening=preparation();
  verifyEmergencyFeasibility(opening);
  const result=continueEmergencyAfterLoss(opening);
  verifyCompletedEmergency(result);
  t.diagnostic(JSON.stringify({elapsed:result.state.elapsed,lost:result.report.lost,record:result.state.strategicOperations.records[0]}));
});
