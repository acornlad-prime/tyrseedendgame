import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { restoreGame } from '../src/engine.js';
import { FRESH_PATH_MATRIX, assessPath, matrixCoverage } from './helpers/fresh-path-matrix.mjs';
import { digest } from './helpers/fresh-path-driver.mjs';
export function requiredFreshRows(ids) {
  if (ids === undefined) return FRESH_PATH_MATRIX.map(row => row.id);
  assert(Array.isArray(ids) && ids.length > 0, 'Required rows must be a nonempty array of explicit row IDs.');
  const seen = new Set();
  for (const id of ids) {
    assert(typeof id === 'string' && id.length > 0, 'Required rows cannot contain an empty row ID.');
    assert(FRESH_PATH_MATRIX.some(row => row.id === id), `Unknown required row ${id}`);
    assert(!seen.has(id), `Duplicate required row ${id}`);
    seen.add(id);
  }
  return [...ids];
}
export function requiredRowsFromArgs(args) {
  const indexes = args.flatMap((arg, index) => arg === '--required-rows' ? [index] : []);
  assert(indexes.length <= 1, 'Specify --required-rows only once.');
  if (!indexes.length) return undefined;
  const value = args[indexes[0] + 1];
  assert(typeof value === 'string' && value.length > 0 && !value.startsWith('--'), '--required-rows needs a nonempty comma-separated list of explicit row IDs.');
  return requiredFreshRows(value.split(',').map(id => id.trim()));
}
export function selectedFreshCoverage(reports, requiredIds) {
  const ids = requiredFreshRows(requiredIds), coverage = matrixCoverage(reports);
  // Keep the original sixteen-row result unchanged when no selection was given.
  if (requiredIds === undefined) return coverage;
  const required = new Set(ids), rows = ids.map(id => coverage.rows.find(row => row.id === id));
  const supplementary = coverage.rows.filter(row => !required.has(row.id));
  return {
    expected: rows.length, completed: rows.filter(row => row.status === 'completed').length, rows,
    requiredRowIds: ids,
    supplementary: { expected: supplementary.length, completed: supplementary.filter(row => row.status === 'completed').length, rows: supplementary },
  };
}
export function freshAuditPassed(result, requireComplete = false) {
  return result.errors.length === 0 && (!requireComplete || result.completed === result.expected);
}
export function auditFreshRow(directory, row) {
  const bytes = readFileSync(join(directory, 'checkpoint.json.gz'));
  const record = JSON.parse(gunzipSync(bytes)); const report = JSON.parse(readFileSync(join(directory, 'report.json'), 'utf8'));
  assert.equal(record.rowId, row.id); assert.equal(record.provenance.kind, 'independent-fresh-createGame');
  assert.equal(record.provenance.initialElapsed, 0); assert.equal(record.provenance.initialStage, 'frozen'); assert.equal(record.provenance.origin, row.origin);
  assert.equal(report.checkpointSha256, digest(bytes)); assert.equal(report.provenance.runId, record.provenance.runId);
  const state = restoreGame(structuredClone(record.state)); assert.deepEqual(state, record.state);
  const entries = readFileSync(join(directory, 'events.jsonl'), 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse);
  let previous = '', sequence = 0;
  for (const { hash, ...entry } of entries) { assert.equal(entry.previous, previous); assert.equal(entry.sequence, ++sequence); assert.equal(hash, digest(JSON.stringify(entry))); previous = hash; }
  assert.equal(sequence, record.sequence); assert.equal(previous, record.eventHash);
  assert.equal(entries[0]?.kind, 'fresh-start'); assert.equal(entries[0]?.elapsed, 0); assert.deepEqual(entries[0]?.detail, record.provenance);
  for (const stance of record.evidence.stances) assert(entries.some(e => e.kind === 'command' && e.detail.action === 'life-hunger-policy-pairing' && e.detail.payload.choice === stance.choice && e.elapsed === stance.elapsed), 'Every recorded stance needs its successful public command.');
  const assessment = assessPath(row, state, record.evidence); assert.deepEqual(report.assessment, assessment);
  return { ...report, assessment, audit: { checkpointSha256: digest(bytes), exactNativeRestore: true, eventChain: true } };
}
export function auditFreshMatrix(root, directories = {}, requiredIds) {
  requiredFreshRows(requiredIds);
  assert(directories && typeof directories === 'object' && !Array.isArray(directories), 'Primary manifest must map row IDs to relative directories.');
  for (const [id, path] of Object.entries(directories)) { assert(FRESH_PATH_MATRIX.some(r=>r.id===id), `Unknown primary row ${id}`); assert(typeof path==='string' && resolve(root,path).startsWith(resolve(root)+sep), 'Primary output must stay inside the supplied evidence root.'); }
  const reports = [], errors = [], runIds = new Set();
  for (const row of FRESH_PATH_MATRIX) {
    const directory = resolve(root, directories[row.id] || row.id); if (!existsSync(join(directory, 'checkpoint.json.gz'))) continue;
    try { const report = auditFreshRow(directory, row); assert(!runIds.has(report.provenance.runId), 'Two rows reuse one life.'); runIds.add(report.provenance.runId); reports.push(report); }
    catch (error) { errors.push({ rowId: row.id, error: error.message }); }
  }
  // Audit all retained evidence and preserve integrity errors. Selection changes
  // only which exact rows must be complete, never a row's native assessment.
  return { ...selectedFreshCoverage(reports, requiredIds), errors, reports };
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const root = process.argv[2]; if (!root) throw new Error('Usage: node scripts/audit-fresh-path-matrix.mjs OUTPUT_ROOT [--manifest PRIMARY_MAPPING.json] [--required-rows ROW_ID,ROW_ID,...] [--require-complete]');
  const manifestIndex=process.argv.indexOf('--manifest');
  const directories=manifestIndex<0?{}:JSON.parse(readFileSync(process.argv[manifestIndex+1],'utf8'));
  const requiredIds=requiredRowsFromArgs(process.argv.slice(3));
  const result = auditFreshMatrix(root, directories, requiredIds); console.log(JSON.stringify(result, null, 2));
  if (!freshAuditPassed(result, process.argv.includes('--require-complete'))) process.exitCode = 1;
}
