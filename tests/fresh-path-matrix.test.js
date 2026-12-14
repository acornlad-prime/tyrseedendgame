import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { FRESH_PATH_MATRIX, assessPath, matrixCoverage } from '../scripts/helpers/fresh-path-matrix.mjs';
import { FreshPathDriver } from '../scripts/helpers/fresh-path-driver.mjs';
import { auditFreshRow, auditFreshMatrix } from '../scripts/audit-fresh-path-matrix.mjs';
test('matrix covers exactly the authored 16 pairs, 32 stances, 4 configurations and 5 endings', () => {
  assert.equal(FRESH_PATH_MATRIX.length, 16); assert.equal(new Set(FRESH_PATH_MATRIX.map(r => r.id)).size, 16);
  assert.equal(FRESH_PATH_MATRIX.flatMap(r => r.stances).length, 32);
  assert.deepEqual([...new Set(FRESH_PATH_MATRIX.map(r => r.ending))].sort(), ['bargain', 'join', 'replace', 'resist', 'separate']);
  assert.equal(new Set(FRESH_PATH_MATRIX.map(r => r.configuration)).size, 4);
  assert(FRESH_PATH_MATRIX.filter(r => r.ending === 'replace').every(r => ['unified', 'dominion'].includes(r.government)));
});
test('a policy label or a terminal ending alone never completes path coverage', () => {
  const row = FRESH_PATH_MATRIX[0]; const s = { hungerSovereignty: row, ending: { kind: 'inheritance' }, late: { outcome: { resolution: row.ending, configurations: [row.configuration] } } };
  const result = assessPath(row, s); assert.equal(result.complete, false); assert.equal(result.endingEarned, true); assert.equal(result.journeyIds.length, 0); assert.equal(result.stagedEnding, false);
  assert.equal(matrixCoverage([]).completed, 0);
});
test('successful assessment requires receipts, paid observed modes, qualification, unchanged pair and sealed staged ending', () => {
  const row = FRESH_PATH_MATRIX[0]; const s = { hungerSovereignty: row, hungerPaths: { journeys: [{ id: 'earned', pairId: row.id, receipt: { system: 'service' }, fulfilledAt: 123 }] }, ending: { kind: 'inheritance' }, late: { outcome: { resolution: row.ending, configurations: [row.configuration] } }, experienceFinales: { resolution: { kind: row.ending, status: 'completed', pendingEnding: null } } };
  const evidence = { stances: row.stances.map(choice => ({ pairId: row.id, choice, paid: 25, observedSeconds: 1 })) };
  assert.equal(assessPath(row, s, evidence).complete, true);
  s.experienceFinales.resolution.status = 'abandoned'; assert.equal(assessPath(row, s, evidence).complete, false);
});
test('fresh driver starts its own frozen life, journals a public action, audits and resumes exactly', () => {
  const output = mkdtempSync(join(tmpdir(), 'lh-fresh-driver-')); const row = FRESH_PATH_MATRIX[0];
  try {
    const d = new FreshPathDriver({ rowId: row.id, output }); assert.equal(d.state.elapsed, 0); assert.equal(d.state.microbialOrigin.stage, 'frozen');
    assert.equal(d.command('life-microbe-start', { id: 'thaw' }).ok, true); d.save();
    const report = auditFreshRow(output, row); assert.equal(report.assessment.complete, false);
    const resumed = new FreshPathDriver({ rowId: row.id, output, resume: true }); assert.deepEqual(resumed.state, d.state);
    assert.throws(() => new FreshPathDriver({ rowId: row.id, output }), /unused output/);
    assert.throws(() => new FreshPathDriver({ rowId: FRESH_PATH_MATRIX[1].id, output, resume: true }));
    const checkpointText = readFileSync(join(output, 'report.json'), 'utf8'); assert(!checkpointText.includes('actions":['));
  } finally { rmSync(output, { recursive: true, force: true }); }
});

test('claimed completed status cannot override missing evidence or fresh provenance', () => {
 const reports=FRESH_PATH_MATRIX.map(row=>({rowId:row.id,status:'completed',assessment:{complete:false,missing:['No native receipt.']},provenance:{kind:'independent-fresh-createGame'}}));
 assert.equal(matrixCoverage(reports).completed,0);
 assert.ok(matrixCoverage(reports).rows.every(r=>r.status==='incomplete'));
 for(const r of reports){r.assessment.complete=true;r.provenance.kind='historical-continuation';}
 assert.equal(matrixCoverage(reports).completed,0);
 for(const r of reports)r.provenance.kind='independent-fresh-createGame';
 assert.equal(matrixCoverage(reports).completed,16);
});

test('explicit primary manifest audits recovered output without counting abandoned originals',()=>{
 const root=mkdtempSync(join(tmpdir(),'lh-primary-manifest-')),row=FRESH_PATH_MATRIX[0];
 try {const d=new FreshPathDriver({rowId:row.id,output:join(root,'recovered',row.id)});d.save();
 const audit=auditFreshMatrix(root,{[row.id]:`recovered/${row.id}`});assert.equal(audit.reports.length,1);assert.equal(audit.errors.length,0);assert.equal(audit.completed,0);
 assert.throws(()=>auditFreshMatrix(root,{[row.id]:'../outside'}),/inside/);
 assert.throws(()=>auditFreshMatrix(root,{unknown:'recovered'}),/Unknown/);
 }finally{rmSync(root,{recursive:true,force:true});}
});
