import test from 'node:test';
import assert from 'node:assert/strict';
import {auditDomainScaling} from '../scripts/audit-domain-scaling.mjs';
import {HUNGER_DOMAIN_JOB_LIMIT} from '../src/hunger-domains.js';
// Gateways/banks are prepared, but capped paid forces, physical anatomy, actual
// power/attention allocation and maintained force recovery are exercised.
for(const mode of ['convert','harvest','tribute','steward'])test(`${mode}: inaugural fronts can reach actual remainder thresholds with finite conserved kg and valid save receipts`,()=>{
 const r=auditDomainScaling({mode,wallBudgetMs:60000});
 assert.ok(r.results.every(x=>!x.blocker),JSON.stringify(r.results.filter(x=>x.blocker)));
 assert.ok(r.prepared.maximumFormCount<=12);
 assert.equal(r.prepared.forceSaveValid,true);
 assert.ok(r.prepared.minimumSourceMargin>0);
 assert.ok(r.prepared.attentionCapacity>=r.prepared.concurrentDomainAttention);
 assert.ok(r.prepared.recruitedKg>0&&r.prepared.recruitedBodies<=12);
 assert.equal(r.prepared.bodyLossKg,0);
 assert.ok(r.totalJobs<128,`Unexpected dispatch count ${r.totalJobs}`);
 assert.ok(HUNGER_DOMAIN_JOB_LIMIT>=r.totalJobs+900);
 assert.ok(r.results.every(x=>x.maxGatewaySlots===8));
 assert.ok(r.material.relativeError<1e-12,JSON.stringify(r.material));
 assert.equal(r.material.maximumStockErrorKg,0);
 assert.ok(r.material.maximumLocalBankKg<1e12&&r.material.maximumFieldKg<1e12&&r.material.maximumJobCargoKg<1e12);
 assert.equal(r.saveChecks,r.totalJobs);
 const key=mode==='tribute'?'planetaryDominion':mode==='steward'?'planetaryCoexistence':'planetaryHarvest';assert.equal(r.qualification[key],true);
 assert.equal(r.qualification[key==='planetaryHarvest'?'planetaryCoexistence':'planetaryHarvest'],false);
 if(mode==='tribute'||mode==='steward')assert.ok(r.qualification.domains.every(d=>d.harvestFraction===0));
});

