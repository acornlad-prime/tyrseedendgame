import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {restoreGame,getView} from '/workspace/shared/lh-v023-campaign/src/engine.js';
import {resourceInvariants} from '/workspace/shared/lh-v023-campaign/tests/helpers/campaign-player.js';
const rows=[];
for(const branch of ['cooperative','dominion','unified']) {
 const filename=`/workspace/shared/v023-earned/${branch}-final-current.json`,s=JSON.parse(readFileSync(filename)),v=getView(s);
 assert.deepEqual(restoreGame(structuredClone(s)),s);resourceInvariants(s);
 assert.equal(s.ending.kind,'inheritance');assert.equal(s.late.outcome.resolution,'separate');assert.equal(s.late.outcome.legacy,false);
 assert.equal(s.microbialOrigin.legacy,false);assert.equal(s.microbialOrigin.seedLivingMassKg,1e-14);assert.equal(s.microbialOrigin.jobs.filter(j=>j.status==='completed').length,5);
 assert.equal(s.hungerMarine.passages.filter(p=>p.status==='used').length,6);
 for(const p of s.hungerMarine.passages.filter(p=>p.status==='used')){assert.equal(p.initialCargo,110);assert.equal(p.cargo,0);assert.ok(p.initialCapital>0&&p.cost>110&&p.departedAt<p.deliveredAt&&p.deliveredAt<p.endedAt);}
 const row={branch,filename,totalSimulatedSeconds:s.elapsed,configurations:s.late.outcome.configurations,nativeExact:true,resourceInvariants:true,microscopicAdultAt:s.microbialOrigin.emergedAt,physicalFoundings:6,government:s.hungerSovereignty.government,strategy:s.hungerSovereignty.strategy,inheritance:s.late.outcome.inheritance};
 if(branch==='cooperative') {
  assert.deepEqual(s.late.outcome.configurations,['partnership']);assert.equal(s.hungerSovereignty.strategy,'cultivation');assert.equal(s.hungerSovereignty.government,'partnership');
  const water=s.hungerServices.jobs.find(j=>j.kind==='water');assert.ok(water.serviceSeconds>=120&&water.processed>0);assert.ok(s.settlements.programs.some(p=>p.siteId==='cinderbelt'&&p.status==='active'));
  row.serviceSeconds=water.serviceSeconds;row.waterProcessedKg=water.processed;row.activeStellarSettlements=s.settlements.programs.filter(p=>p.status==='active').length;
 } else {
  assert.deepEqual(s.late.outcome.inheritance,{priority:'consume',natives:'rule',autonomy:'bound'});assert.equal(s.hungerSovereignty.strategy,'conversion');assert.equal(s.hungerSovereignty.government,branch);assert.equal(v.hungerSwarm.qualification.qualified,true);
  const d=s.hungerDomains.jobs.find(j=>j.domainId==='south_america'&&j.mode===(branch==='dominion'?'tribute':'convert'));
  assert.equal(d.status,'completed');assert.ok(d.affectedArea>=.1-1e-7);assert.ok(d.initialCapital>0&&d.cost>330&&d.returnProgress>0);
  row.domain={mode:d.mode,areaKm2:d.affectedArea,costKg:d.cost,actualForceCapitalKg:d.initialCapital,completedAt:d.endedAt,materialConsumedKg:d.materialConsumed,tributeTakenKg:d.tributeTaken,cargoDeliveredKg:d.cargoDelivered,residentsLost:d.residentsLost};
  row.swarm={qualified:true,convertedKg:v.hungerSwarm.qualification.totalConverted,convertedSites:v.hungerSwarm.qualification.convertedSiteIds,nurseries:v.hungerSwarm.qualification.nurserySiteIds,residentsLost:v.hungerSwarm.qualification.residentsLost};
  if(branch==='dominion') {
   assert.ok(s.late.outcome.configurations.includes('dominion'));assert.equal(v.configurations.dominion.qualified,true);row.tributes=[];
   for(const id of ['coast','floodplain','granary']){const q=s.hungerSovereignty.tributes[id],t=s.sites.find(t=>t.id===id);assert.ok(q.paid>=1&&q.cycles>=1&&t.population>0&&t.industry>0);row.tributes.push({site:id,paidKg:q.paid,cycles:q.cycles,arrearsKg:q.arrears,administrationAndEnforcementKg:q.workPaid,population:t.population,industry:t.industry});}
   assert.equal(d.residentsLost,0);assert.ok(d.tributeTaken>0&&d.cargoDelivered>0);
  }else{
   assert.deepEqual(s.late.outcome.configurations,['host']);assert.equal(s.settlements.programs.length,0);assert.ok(s.hungerSwarm.losses.some(l=>l.population>0));assert.ok(d.materialConsumed>0&&d.convertedCapital>0);row.cooperativeSettlements=0;
  }
 }
 rows.push(row);console.log('VERIFIED',JSON.stringify(row));
}
const report={verified:true,engineCommit:'f2cec30',driverCommit:'e25c78b',formalCommand:'node --test tests/hunger-campaign.test.js: 1 pass, 1 opt-in skipped; long release wrapper not rerun',method:'One genuinely earned microscopic-to-stellar history, native exported alternatives, public actions and elapsed time only. Saved continuations resumed during integration and driver corrections. All final route assertions executed against current engine after public restore migration. Domain receipts were earned under the prior v1 inaugural quote and preserved by v2 migration; root separately audits v2 scaling.',routes:rows};
writeFileSync('/workspace/shared/v023-earned/acceptance-report.json',JSON.stringify(report,null,2));
