/** Read-only terminal audit. Supply an immutable detached worktree at the run commit.
 * Does not step the game, replay a campaign, edit evidence, or certify affordability.
 */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
const [rootArg,relative,expectedCommit]=process.argv.slice(2);
assert(rootArg&&relative&&expectedCommit,'Usage: node scripts/audit-assisted-terminal.mjs IMMUTABLE_WORKTREE RELATIVE_RUN_DIRECTORY EXACT_COMMIT');
const root=resolve(rootArg),git=(...args)=>execFileSync('git',args,{cwd:root,maxBuffer:256*1024*1024});
assert.equal(git('rev-parse','HEAD').toString().trim(),expectedCommit);
assert.equal(git('status','--porcelain','--','src','scripts','tests').toString().trim(),'','Audited source must be clean.');
const sha=x=>createHash('sha256').update(x).digest('hex');
const bytes=p=>git('show',`${expectedCommit}:${join(relative,p)}`);
const json=p=>JSON.parse(bytes(p));
const checkpointBytes=bytes('checkpoint.json.gz'),record=JSON.parse(gunzipSync(checkpointBytes));
const report=json('report.json'),planetary=json('planetary-report.json');
const load=p=>import(pathToFileURL(join(root,p)).href);
const {restoreGame}=await load('src/engine.js');
const {resourceInvariants}=await load('tests/helpers/campaign-player.js');
const {pathRow,assessPath}=await load('scripts/helpers/fresh-path-matrix.mjs');
// Use the independent current acceptance contract; native restore remains tied to the exact run source.
const goals=await import('./helpers/planetary-goal-evidence.mjs');
const {planetaryScaleRegions}=await load('src/planetary-scale.js');
assert(['resource-assisted-functional-not-earned','fixture-assisted-functional-not-earned'].includes(record.validationMode));
assert.equal(report.validationMode,record.validationMode);assert.equal(planetary.validationMode,record.validationMode);
assert.equal(report.checkpointSha256,sha(checkpointBytes));
assert.deepEqual(restoreGame(structuredClone(record.state)),record.state);resourceInvariants(record.state);
const entries=bytes('events.jsonl').toString().trim().split('\n').filter(Boolean).map(JSON.parse);
let previous='',sequence=0;
for(const {hash,...e} of entries){assert.equal(e.previous,previous);assert.equal(e.sequence,++sequence);assert.equal(hash,sha(JSON.stringify(e)));previous=hash;}
assert.equal(record.sequence,sequence);assert.equal(record.eventHash,previous);
// Verify the actual preserved earned boundary, not just a self-reported parent hash.
const earnedBoundaries={
 'cultivation-partnership':{commit:'2436647',directory:'docs/qa/v032/fresh/cultivation-partnership-recovery-1'},
 'migratory-unified':{commit:'4388787',directory:'docs/qa/v032/fresh/migratory-unified-recovery-1'},
};
const boundary=earnedBoundaries[record.rowId];assert(boundary,'No independently selected earned boundary for this row');
const earnedCheckpoint=git('show',`${boundary.commit}:${boundary.directory}/checkpoint.json.gz`),earnedJournal=git('show',`${boundary.commit}:${boundary.directory}/events.jsonl`);
const earnedRecord=JSON.parse(gunzipSync(earnedCheckpoint));
assert.equal(sha(earnedCheckpoint),record.assistance.parent.checkpointSha256);assert.equal(sha(earnedJournal),record.assistance.parent.journalSha256);
assert.equal(sha(JSON.stringify(earnedRecord.state)),record.assistance.parent.stateSha256);assert.equal(earnedRecord.provenance.runId,record.provenance.runId);
assert.equal(earnedRecord.sequence,record.assistance.parent.sequence);assert.equal(earnedRecord.eventHash,record.assistance.parent.eventHash);assert.equal(earnedRecord.state.elapsed,record.assistance.parent.elapsed);
assert.deepEqual(git('show',`${expectedCommit}:${boundary.directory}/checkpoint.json.gz`),earnedCheckpoint,'Earned checkpoint changed in terminal tree');
assert.deepEqual(git('show',`${expectedCommit}:${boundary.directory}/events.jsonl`),earnedJournal,'Earned journal changed in terminal tree');
const earnedEntries=earnedJournal.toString().trim().split('\n').filter(Boolean).map(JSON.parse);
assert.deepEqual(entries.slice(0,earnedRecord.sequence),earnedEntries.slice(0,earnedRecord.sequence),'Assisted continuation replaced earned history');
const {recoveries,...freshProvenance}=record.provenance;assert.deepEqual(entries[0].detail,freshProvenance);assert.equal(entries[0].kind,'fresh-start');
const grants=entries.filter(e=>e.kind==='external-test-resource-grant').map(e=>e.detail);
assert.deepEqual(grants,record.assistance.externalInputs);
let total=0;for(const [index,g]of grants.entries()){assert.equal(g.id,index+1);assert.equal(g.resource,'biomass');assert(/^sites\.[^.]+\.biomass$/.test(g.store));assert(g.amount>0&&g.amount<=1e9&&Number.isFinite(g.amount));assert(Math.abs(g.afterBalance-g.beforeBalance-g.amount)<1e-6);assert(/^[a-f0-9]{64}$/.test(g.beforeStateSha256)&&/^[a-f0-9]{64}$/.test(g.afterStateSha256));total+=g.amount;}
assert(Math.abs(total-record.assistance.totalExternalBiomass)<1e-6);
const fixtures=entries.filter(e=>e.kind==='external-test-infrastructure-fixture').map(e=>e.detail);
assert.deepEqual(fixtures,record.assistance.fixtureSetups||[]);
let fixtureEmbodied=0,fixtureReserve=0;
for(const [index,f]of fixtures.entries()){
 assert.equal(f.id,index+1);assert(f.changes.length>0);
 const snapshots={};for(const label of ['before','after']){const ref=f[label+'Snapshot'],b=bytes(ref.file);assert.equal(sha(b),ref.sha256);const state=JSON.parse(gunzipSync(b));assert.equal(sha(JSON.stringify(state)),ref.stateSha256);assert.equal(ref.stateSha256,f[label+'StateSha256']);assert.equal(state.elapsed,f.elapsed);resourceInvariants(state);assert.deepEqual(restoreGame(structuredClone(state)),state);snapshots[label]=state;}
 const expected=structuredClone(snapshots.before),changed=new Set();let embodied=0,reserve=0;
 for(const c of f.changes){
  assert(!changed.has(c.districtId));changed.add(c.districtId);const d=expected.planetaryScale.districts.find(d=>d.id===c.districtId);assert(d);assert.equal(d.regionId,c.regionId);assert.equal(d.role,c.role);assert(['domain:africa','domain:south_america','site:orbital'].includes(d.regionId));assert(d.rightsValid&&d.operating&&expected.elapsed>=d.commissioningUntil);assert(expected.sites.find(s=>s.id===d.sourceSiteId)?.owned);
  assert.equal(d.areaKm2,c.beforeAreaKm2);assert.equal(d.biomass,c.beforeBiomass);assert(c.afterAreaKm2>=c.beforeAreaKm2&&c.afterBiomass>=c.beforeBiomass);assert.equal(c.externalEmbodiedKg,c.afterAreaKm2*500000-d.capitalKg);assert.equal(c.externalReserveKg,c.afterBiomass-d.biomass);
  d.areaKm2=c.afterAreaKm2;d.targetAreaKm2=Math.max(d.targetAreaKm2,d.areaKm2);d.capitalKg=d.areaKm2*500000;d.growthKg=d.capitalKg;d.biomass=c.afterBiomass;d.importedKg+=c.externalEmbodiedKg+c.externalReserveKg;embodied+=c.externalEmbodiedKg;reserve+=c.externalReserveKg;
 }
 assert.deepEqual(snapshots.after,expected,'Fixture changed state beyond explicit tissue, capital and reserves');assert.equal(f.totalExternalEmbodiedKg,embodied);assert.equal(f.totalExternalReserveKg,reserve);fixtureEmbodied+=embodied;fixtureReserve+=reserve;
 if(index===0){assert.equal(record.assistance.fixtureBoundary.elapsed,f.elapsed);assert.equal(record.assistance.fixtureBoundary.stateSha256,f.beforeStateSha256);}
}
if(record.validationMode==='fixture-assisted-functional-not-earned')assert(fixtures.length>0);

const a=record.progress.planetaryAcceptance;assert(a);
const sourceRefs=new Map();
for(const r of [...(a.sourceFiles||[]),...(a.endingAdmission?.sourceFile?[{file:a.endingAdmission.sourceFile,sha256:a.endingAdmission.sourceStateSha256}]:[]),...(a.completionEvidence?.sourceFile?[{file:a.completionEvidence.sourceFile,sha256:a.completionEvidence.sourceStateSha256}]:[])])sourceRefs.set(r.sha256,r.file);
const sourceStates=new Map();for(const [hash,file]of sourceRefs){const state=JSON.parse(gunzipSync(bytes(file)));assert.equal(sha(JSON.stringify(state)),hash,`Source mismatch ${file}`);sourceStates.set(hash,state);}
const sampleEntries=entries.filter(e=>e.kind==='planetary-native-sample').map(e=>e.detail);
const nativeSamples=new Map(sampleEntries.map(s=>[s.sourceStateSha256,s]));
for(const s of a.samples||[])assert.deepEqual(nativeSamples.get(s.sourceStateSha256),s,'Recent live sample must match journal');
const current=goals.capturePlanetaryEvidence(record.state,planetaryScaleRegions(record.state));
const assessment=goals.assessCurrentPlanetaryProfile(record.rowId,a.samples||[],current,{provenance:record.provenance,validationMode:record.validationMode,assistanceParent:record.assistance.parent,fixtureParent:record.assistance.fixtureBoundary,relianceEvidence:a.relianceDemonstrated?.assessment,migrationLandingEvidence:a.migrationLandingEvidence||[]});
const terminal=assessPath(pathRow(record.rowId),record.state,record.evidence);assert(terminal.complete,terminal.missing.join(' '));
assert(a.endingAdmission?.accepted&&a.endingAdmission.assessment.ready);
const admissionSource=sourceStates.get(a.endingAdmission.sourceStateSha256);assert(admissionSource,'Admission needs full native source');
const admissionSample=goals.capturePlanetaryEvidence(admissionSource,planetaryScaleRegions(admissionSource));
const admissionAssessment=goals.assessCurrentPlanetaryProfile(record.rowId,sampleEntries.filter(s=>s.elapsed<=admissionSource.elapsed).slice(-12),admissionSample,{provenance:record.provenance,validationMode:record.validationMode,assistanceParent:record.assistance.parent,fixtureParent:record.assistance.fixtureBoundary,relianceEvidence:a.relianceDemonstrated?.assessment,migrationLandingEvidence:a.migrationLandingEvidence||[]});
assert(admissionAssessment.ready,admissionAssessment.missing.join(' '));
assert(planetary.complete,'Runner has not recorded complete');
const requiredHashes=new Set([a.endingAdmission.sourceStateSha256]);
for(const p of a.relianceDemonstrated?.assessment?.sourceStates||[])requiredHashes.add(p.sha256);
if(record.rowId==='migratory-unified'){
 assert(assessment.final.offworld.met);assert(assessment.final.offworld.landedPopulation>=1000000);assert(assessment.final.offworld.waves>=2);
 assert(assessment.migrationSupport.ready);assert(assessment.migrationSupport.sustainedSeconds>=120);
 for(const p of assessment.migrationSupport.sourceStates)requiredHashes.add(p.sha256);
 for(const w of a.migrationLandingEvidence||[]){requiredHashes.add(w.sourceStateSha256);const source=sourceStates.get(w.sourceStateSha256);assert(source,'Landing witness needs full native source');const rebuilt=goals.captureMigrationLandingWitnesses(goals.capturePlanetaryEvidence(source,planetaryScaleRegions(source)));assert(rebuilt.some(r=>JSON.stringify(r)===JSON.stringify(w)),'Landing witness must reproduce from native source');}
}
const proof=[];for(const hash of requiredHashes){const source=sourceStates.get(hash)|| (hash===current.sourceStateSha256?record.state:null);assert(source,`Full proof source missing ${hash}`);const sample=goals.capturePlanetaryEvidence(source,planetaryScaleRegions(source));assert.equal(sample.sourceStateSha256,hash);const recorded=nativeSamples.get(hash);if(recorded)assert.deepEqual(Object.fromEntries(Object.keys(recorded).map(k=>[k,sample[k]])),recorded);assert(goals.inspectPlanetarySample(sample).valid);proof.push({sha256:hash,elapsed:source.elapsed});}
assert.equal(git('rev-parse','HEAD').toString().trim(),expectedCommit);
console.log(JSON.stringify({verdict:'pass',classification:record.validationMode,commit:expectedCommit,rowId:record.rowId,runId:record.provenance.runId,elapsed:record.state.elapsed,checkpointSha256:sha(checkpointBytes),sequence,eventHash:previous,earnedBoundary:{commit:boundary.commit,directory:boundary.directory,elapsed:earnedRecord.state.elapsed,sequence:earnedRecord.sequence,checkpointSha256:sha(earnedCheckpoint),journalSha256:sha(earnedJournal)},externalBiomass:total,grantCount:grants.length,fixtureSetupCount:fixtures.length,externalFixtureEmbodiedKg:fixtureEmbodied,externalFixtureReserveKg:fixtureReserve,terminal,preEndingPlanetary:admissionAssessment,postEndingPlanetary:assessment,sourceStatesVerified:sourceStates.size,fullProofSources:proof,limitations:['No claim of earned affordability, natural growth/construction or pacing; receiving tissue was explicitly prepared where recorded.','No story, transport or ending completion is granted by the audited fixture.','No replay of every historical command; immutable hash chain, native strict state/accounting and full proof sources verified.','New engagement systems are tested separately, not retroactively covered by this run.']},null,2));
