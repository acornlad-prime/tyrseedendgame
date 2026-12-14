import test from 'node:test';
import assert from 'node:assert/strict';
import { getView, restoreGame } from '../src/engine.js';
import { playPoliticalJourney } from './helpers/political-player.js';

export function verifyPoliticalJourney(result, t = {diagnostic(){}}) {
  assert.equal(result.completed,true,JSON.stringify(result.report));
  const snapshots=result.snapshots;
  const at=label=>snapshots.find(s=>s.label===label).state;
  const partnership=at('partnership'), dominion=at('dominion'), repaired=at('reconciled partnership'), final=at('commonwealth');
  assert.ok(getView(partnership).configurations.qualified.includes('partnership'));
  assert.ok(getView(dominion).configurations.qualified.includes('dominion'));
  assert.equal(getView(dominion).configurations.qualified.includes('partnership'),false);
  assert.ok(getView(repaired).configurations.qualified.includes('partnership'));
  assert.equal(getView(repaired).configurations.qualified.includes('dominion'),false);
  assert.deepEqual(getView(final).configurations.qualified,['host','partnership','commonwealth']);
  const population=s=>s.sites.reduce((sum,site)=>sum+site.population,0)+s.late.ark.passengers;
  const opening=at('earned opening');
  assert.equal(population(partnership),population(opening));
  const provenance=c=>({id:c.id,count:c.count,originId:c.originId,civicId:c.civicId,consent:c.consent,embarkedAt:c.embarkedAt});
  assert.deepEqual(partnership.settlements.cohorts.map(provenance),opening.settlements.cohorts.map(provenance));
  assert.equal(opening.late.ark.passengers,100000);
  assert.equal(partnership.late.ark.passengers,0);
  const originalCohorts=partnership.settlements.cohorts;
  const program=partnership.settlements.programs[0];
  const descendant=partnership.descendants.records[0];
  const mind=partnership.campaign.daughters.find(d=>d.id===descendant.daughterId);
  assert.equal(partnership.descendants.records.length,1);
  for(const snapshot of snapshots.filter(s=>s.elapsed>=partnership.elapsed)) {
    const s=snapshot.state;
    assert.equal(population(s),population(partnership),`${snapshot.label}: no manufactured or destroyed residents`);
    assert.deepEqual(s.settlements.cohorts,originalCohorts,`${snapshot.label}: same actual civic cohort`);
    assert.equal(s.settlements.programs.length,1);
    assert.equal(s.settlements.programs[0].id,program.id);
    assert.deepEqual(s.settlements.programs[0].cohortIds,program.cohortIds);
    const live=s.campaign.daughters.find(d=>d.id===mind.id);
    assert.equal(live.status,mind.status);
    assert.deepEqual(live.holdings,mind.holdings,`${snapshot.label}: independent land is not appropriated`);
    const record=s.descendants.records.find(d=>d.daughterId===mind.id);
    assert.equal(record.id,descendant.id);
    assert.equal(record.bornAt,descendant.bornAt);
    assert.deepEqual(record.inheritance,descendant.inheritance);
    assert.deepEqual(record.proof,descendant.proof,`${snapshot.label}: her own continuously qualified metabolism survives`);
    for(const id of mind.holdings)assert.ok(s.sites.find(t=>t.id===id).biomass>=partnership.sites.find(t=>t.id===id).biomass,`${snapshot.label}: her sustainably growing reserve is not confiscated`);
    assert.deepEqual(restoreGame(structuredClone(s)),s);
  }
  const occupied=['coast','floodplain','meridian'];
  assert.equal(dominion.forces.occupations.length,3);
  assert.equal(repaired.forces.occupations.length,0);
  for(const id of occupied) {
    const before=partnership.sites.find(s=>s.id===id), after=repaired.sites.find(s=>s.id===id);
    assert.equal(after.owner,before.owner);
    assert.equal(after.population,before.population);
    assert.equal(after.administration,undefined);
    assert.equal(repaired.dominion.regions[id].extraction,0);
    const paid=at(`paid reconciliation ${id}`).dominion.jobs.find(j=>j.siteId===id);
    assert.equal(paid.kind,'reconcile'); assert.equal(paid.cost,160); assert.equal(paid.compensation,100);
  }
  const breached=dominion.governance.agreements.filter(a=>a.status==='breached');
  assert.ok(breached.length>=3);
  for(const original of breached) {
    const active=repaired.governance.agreements.find(a=>a.id===original.id);
    assert.equal(active.status,'active');
    assert.deepEqual(active.participants,original.participants);
    assert.deepEqual(active.rights,original.rights);
    assert.deepEqual(active.terms,original.terms);
    assert.ok(active.history.some(h=>h.text.startsWith('Forced appropriation')));
    assert.ok(active.history.some(h=>h.text==='The agreed compensation is paid; the participants resume their terms.'));
  }
  const reconciliations=result.milestones.filter(m=>m.action==='dominion-reconcile');
  assert.equal(reconciliations.length,3);
  for(const id of occupied){
    const index=snapshots.findIndex(s=>s.label===`paid reconciliation ${id}`);
    const before=snapshots[index-1].state, after=snapshots[index].state;
    assert.equal(before.sites.find(s=>s.id===id).biomass-after.sites.find(s=>s.id===id).biomass,160);
    assert.equal(after.stats.spent-before.stats.spent,160);
    for(const holding of mind.holdings)assert.equal(after.sites.find(s=>s.id===holding).biomass,before.sites.find(s=>s.id===holding).biomass,'reconciliation cannot debit independent reserves');
  }
  assert.ok(result.milestones.some(m=>m.action==='settlement-compensate'));
  assert.equal(final.descendants.records.length,3);
  t.diagnostic(JSON.stringify({snapshots:snapshots.map(({label,elapsed})=>({label,elapsed})),residentCohort:program.cohortIds,preservedDescendant:mind.id,finalConfigurations:getView(final).configurations.qualified}));
}

// The full starter is earned afresh; the continuation restores every checkpoint.
test('earned Partnership survives Dominion, paid reconciliation and Commonwealth', {
  timeout: 300000, skip: process.env.LONG_HUNGER_POLITICAL !== '1',
}, t => verifyPoliticalJourney(playPoliticalJourney(),t));
