import test from 'node:test';
import assert from 'node:assert/strict';
import {runPolicy} from '../scripts/reactive-opening-playthrough.mjs';
const run=policy=>{const result=runPolicy({policy,stop:'body',seconds:1200,wall:30,seed:36036});assert.equal(result.reason,'compact body reached',JSON.stringify(result.failures));assert.deepEqual(result.failures,[]);return result;};

test('earned early emergence and paid specialized stay yield distinct bodies, not a waiting-time buff',()=>{
 const early=run('early'),special=run('specialist');
 assert.ok(special.nativeSeconds>early.nativeSeconds);
 assert.equal(early.final.microbial.physiology.processedKg,0);
 assert.ok(special.final.microbial.physiology.processedKg>=1.5);
 assert.ok(special.final.microbial.physiology.spentKg>0);
 assert.ok(special.final.adultEffects.intakeMultiplier>early.final.adultEffects.intakeMultiplier);
 assert.ok(special.final.adultEffects.tissueShares.protection<early.final.adultEffects.tissueShares.protection,'Digestive specialists allocate less tissue to protection');
 assert.ok(special.final.adultEffects.maintenanceMultiplier>early.final.adultEffects.maintenanceMultiplier,'Specialized throughput has higher ongoing energy demand');
 assert.ok(special.checkpoints.some(c=>c.name==='mid-remodel'));
 assert.deepEqual(special.assistance,[]);
});

test('public low oxygen, fermentation waste and flowing-water counterplay all reach exact saved boundaries',()=>{
 const r=run('ferment');for(const name of ['oxygen-depleted','fermentation-waste','flow-recovery'])assert.ok(r.checkpoints.some(c=>c.name===name),name);
 assert.ok(r.final.microbial.cellular.habitat.metabolicWasteKg>0);
 assert.equal(r.final.microbial.cellular.metabolism,'ferment');assert.equal(r.final.microbial.cellular.patch,'surface');
});

test('earned exposed predator loss can be survived by compact shelter retreat',()=>{
 const r=run('hazard');for(const name of ['predator-warning','predator-loss','hazard-retreat'])assert.ok(r.checkpoints.some(c=>c.name===name),name);
 assert.ok(r.final.microbial.cellular.habitat.tissueConsumedKg>0);
 assert.ok(r.final.microbial.automaticGrowthKg>=0);assert.equal(r.final.microbial.cellular.geometry,'cluster');assert.equal(r.final.microbial.cellular.patch,'shelter');
});

test('earned depleted reserve has a no-grant rest-and-relocate escape',()=>{
 const r=run('recovery');for(const name of ['reserve-exhausted','rest-funded-escape'])assert.ok(r.checkpoints.some(c=>c.name===name),name);
 assert.ok(r.decisions.some(x=>x.action==='life-microbe-allocation'&&x.p.id==='rest'));
});

test('same-age neighbor decisions change ongoing populations without conjuring food',()=>{
 const rows={};for(const policy of ['digest','incorporate','leave']){const r=runPolicy({policy,stop:'colony-ecology',seconds:200,wall:20,seed:36036});assert.equal(r.reason,'same-age colony ecology observed');assert.deepEqual(r.failures,[]);rows[policy]=r.final.microbial.cellular.habitat;}
 assert.ok(rows.digest.digestedKg>0);assert.equal(rows.incorporate.patches.shelter.preyKg,0);assert.equal(rows.incorporate.patches.shelter.identity,'incorporated');
 assert.ok(rows.leave.patches.shelter.preyKg>rows.digest.patches.shelter.preyKg);
 for(const h of Object.values(rows)){assert.ok(h.neighborSourceKg>0);assert.ok(h.patches.shelter.competitorKg>0);assert.ok(h.patches.shelter.predatorKg>0);}
});

test('earned branching transport and compact protection retain distinct funded anatomy',()=>{
 const branch=run('branch'),compact=run('compact');
 assert.equal(branch.final.microbial.cellular.geometry,'branch');assert.equal(compact.final.microbial.cellular.geometry,'cluster');
 assert.equal(branch.final.microbial.physiology.plan,'transport');assert.equal(compact.final.microbial.physiology.plan,'protective');
 assert.ok(branch.final.adultEffects.tissueShares.transport>compact.final.adultEffects.tissueShares.transport);
 assert.ok(compact.final.adultEffects.defenseMultiplier>branch.final.adultEffects.defenseMultiplier);
 assert.ok(branch.final.microbial.physiology.spentKg>0&&compact.final.microbial.physiology.spentKg>0);
});


test('adaptive paid refits shorten a maladapted fermentation path without grants',()=>{
 const adaptive=run('adaptive'),naive=run('ferment');
 assert.ok(adaptive.nativeSeconds<naive.nativeSeconds*.65);
 assert.ok(adaptive.longestIdleSeconds<naive.longestIdleSeconds);
 assert.ok(adaptive.decisions.some(x=>x.action==='life-microbe-metabolism'&&x.p.id==='aerobic'));
 assert.equal(adaptive.final.microbial.cellular.metabolism,'aerobic');
 assert.equal(adaptive.final.microbial.cellular.geometry,'film');
});
