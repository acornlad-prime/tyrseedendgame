import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,renameSync,mkdirSync} from 'node:fs';
import {dirname} from 'node:path';

export const INCOMPLETE_EXIT_CODE = 3;
const hash = state => createHash('sha256').update(JSON.stringify(state)).digest('hex');
export function validateEarnedCheckpoint(record, provenance, restore) {
  assert.deepEqual(Object.keys(record).sort(), ['format','version','provenance','completed','elapsed','simulatedSeconds','stateSha256','state'].sort(), 'Unknown continuation checkpoint shape');
  assert.equal(record.format, 'long-hunger-earned-continuation');
  assert.equal(record.version, 1);
  assert.deepEqual(record.provenance, provenance, 'Continuation checkpoint belongs to another original fixture or branch');
  assert.equal(typeof record.completed, 'boolean');
  assert(Number.isFinite(record.elapsed) && record.elapsed >= provenance.openingElapsed);
  assert.equal(record.state.elapsed, record.elapsed);
  assert.equal(record.simulatedSeconds, record.elapsed - provenance.openingElapsed, 'Total simulated time must retain the original fixture origin');
  assert.equal(hash(record.state), record.stateSha256, 'Continuation checkpoint bytes changed');
  const state = restore(structuredClone(record.state));
  assert.deepEqual(state, record.state, 'Continuation checkpoint must reload exactly, without migration or repair');
  if (record.completed) {
    assert.equal(state.ending?.kind, 'inheritance');
    assert.equal(state.late?.outcome?.resolution, 'separate');
  }
  return state;
}
export function readEarnedCheckpoint(path, provenance, restore) {
  const record = JSON.parse(readFileSync(path, 'utf8'));
  return {record, state: validateEarnedCheckpoint(record, provenance, restore)};
}
export function writeEarnedCheckpoint(path, state, provenance, restore, {completed = false} = {}) {
  const record = {format: 'long-hunger-earned-continuation', version: 1,
    provenance: structuredClone(provenance), completed, elapsed: state.elapsed,
    simulatedSeconds: state.elapsed - provenance.openingElapsed, stateSha256: hash(state), state};
  validateEarnedCheckpoint(record, provenance, restore);
  // Atomic replacement keeps the preceding valid checkpoint on interruption.
  mkdirSync(dirname(path), {recursive: true});
  const temporary = `${path}.${process.pid}.tmp`;
  writeFileSync(temporary, JSON.stringify(record));
  renameSync(temporary, path);
  return record;
}
