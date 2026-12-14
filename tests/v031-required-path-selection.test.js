// Coverage/gate units and fresh opening audits only, not completed campaign evidence.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { FRESH_PATH_MATRIX, assessPath, matrixCoverage } from '../scripts/helpers/fresh-path-matrix.mjs';
import { FreshPathDriver } from '../scripts/helpers/fresh-path-driver.mjs';
import { auditFreshMatrix, freshAuditPassed, requiredFreshRows, requiredRowsFromArgs, selectedFreshCoverage } from '../scripts/audit-fresh-path-matrix.mjs';

const selected = ['cultivation-partnership', 'parasitism-dominion', 'migratory-unified', 'conversion-commonwealth'];
function preparedReport(row) {
  const state = {
    hungerSovereignty: { strategy: row.strategy, government: row.government },
    hungerPaths: { journeys: [{ id: `prepared-${row.id}`, pairId: row.id, receipt: { system: 'prepared-unit-only' }, fulfilledAt: 123 }] },
    ending: { kind: 'inheritance' },
    late: { outcome: { resolution: row.ending, configurations: [row.configuration] } },
    experienceFinales: { resolution: { kind: row.ending, status: 'completed', pendingEnding: null } },
  };
  const evidence = { stances: row.stances.map(choice => ({ pairId: row.id, choice, paid: 25, observedSeconds: 1 })) };
  return { state, evidence, report: { rowId: row.id, status: 'completed', provenance: { kind: 'independent-fresh-createGame' }, assessment: assessPath(row, state, evidence) } };
}
const reportsFor = ids => ids.map(id => preparedReport(FRESH_PATH_MATRIX.find(row => row.id === id)).report);
const gate = coverage => freshAuditPassed({ ...coverage, errors: [] }, true);

test('required row selection is explicit, nonempty, known and duplicate-free', () => {
  assert.deepEqual(requiredFreshRows(undefined), FRESH_PATH_MATRIX.map(row => row.id));
  assert.deepEqual(requiredFreshRows(selected), selected);
  for (const ids of [[], null, '', [''], ['unknown'], [selected[0], selected[0]], [selected[0], ' ']]) assert.throws(() => requiredFreshRows(ids));
  assert.deepEqual(requiredRowsFromArgs(['--required-rows', selected.join(','), '--require-complete']), selected);
  assert.equal(requiredRowsFromArgs(['--require-complete']), undefined);
  for (const args of [
    ['--required-rows'], ['--required-rows', ''], ['--required-rows', '--require-complete'],
    ['--required-rows', `${selected[0]},`], ['--required-rows', `${selected[0]},${selected[0]}`],
    ['--required-rows', 'unknown'], ['--required-rows', selected[0], '--required-rows', selected[1]],
  ]) assert.throws(() => requiredRowsFromArgs(args));
});

test('no selection preserves the original sixteen-row default and completion gate', () => {
  const reports = reportsFor(selected), coverage = selectedFreshCoverage(reports);
  assert.deepEqual(coverage, matrixCoverage(reports));
  assert.equal(coverage.expected, 16); assert.equal(coverage.completed, 4); assert.equal(gate(coverage), false);
  assert.equal(gate(selectedFreshCoverage(reportsFor(FRESH_PATH_MATRIX.map(row => row.id)))), true);
});

test('four selected complete rows pass while twelve unselected rows remain supplementary and incomplete', () => {
  const reports = reportsFor(selected);
  for (const row of FRESH_PATH_MATRIX.filter(row => !selected.includes(row.id))) reports.push({
    rowId: row.id, status: 'incomplete', provenance: { kind: 'independent-fresh-createGame' },
    assessment: { complete: false, missing: ['No sealed final outcome.'] },
  });
  const coverage = selectedFreshCoverage(reports, selected);
  assert.equal(coverage.expected, 4); assert.equal(coverage.completed, 4); assert.equal(gate(coverage), true);
  assert.deepEqual(coverage.rows.map(row => row.id), selected);
  assert.equal(coverage.supplementary.expected, 12); assert.equal(coverage.supplementary.completed, 0);
  assert(coverage.supplementary.rows.every(row => row.status === 'incomplete'));
});

test('a completed unselected row cannot substitute for any missing or failed selected row', () => {
  const reports = reportsFor(FRESH_PATH_MATRIX.map(row => row.id).filter(id => id !== selected[0]));
  let coverage = selectedFreshCoverage(reports, selected);
  assert.equal(coverage.completed, 3); assert.equal(coverage.supplementary.completed, 12); assert.equal(gate(coverage), false);
  reports.push({ ...reportsFor([selected[0]])[0], assessment: { complete: false, missing: ['No sealed ending.'] } });
  coverage = selectedFreshCoverage(reports, selected);
  assert.equal(coverage.completed, 3); assert.equal(coverage.rows[0].status, 'incomplete'); assert.equal(gate(coverage), false);
});

test('selection retains every existing per-row completion predicate and fresh provenance requirement', () => {
  const row = FRESH_PATH_MATRIX.find(row => row.id === selected[0]);
  const mutations = [
    item => { item.state.hungerPaths.journeys[0].receipt = null; },
    item => { item.state.hungerPaths.journeys[0].pairId = selected[1]; },
    item => { item.state.hungerPaths.journeys[0].fulfilledAt = null; },
    item => { item.evidence.stances.pop(); },
    item => { item.evidence.stances[0].paid = 0; },
    item => { item.evidence.stances[0].observedSeconds = 0; },
    item => { item.state.hungerSovereignty.government = 'unified'; },
    item => { item.state.late.outcome.configurations = []; },
    item => { item.state.late.outcome.resolution = 'join'; },
    item => { item.state.ending = null; },
    item => { item.state.experienceFinales.resolution.status = 'abandoned'; },
    item => { item.state.experienceFinales.resolution.pendingEnding = {}; },
  ];
  for (const mutate of mutations) {
    const item = preparedReport(row); mutate(item);
    item.report.assessment = assessPath(row, item.state, item.evidence);
    assert.equal(item.report.assessment.complete, false);
    const coverage = selectedFreshCoverage([item.report, ...reportsFor(selected.slice(1))], selected);
    assert.equal(coverage.completed, 3); assert.equal(gate(coverage), false);
  }
  const reports = reportsFor(selected); reports[0].provenance.kind = 'historical-continuation';
  assert.equal(gate(selectedFreshCoverage(reports, selected)), false);
  assert.equal(freshAuditPassed({ expected: 4, completed: 4, errors: [{ rowId: selected[0], error: 'Native save failed.' }] }, true), false);
});

test('actual fresh audit and CLI select exact rows without changing untouched evidence or default denominator', () => {
  const root = mkdtempSync(join(tmpdir(), 'lh-four-selection-'));
  try {
    const first = selected[0], supplementary = FRESH_PATH_MATRIX.find(row => !selected.includes(row.id)).id;
    for (const id of [first, supplementary]) new FreshPathDriver({ rowId: id, output: join(root, id) }).save();
    const audit = auditFreshMatrix(root, {}, selected);
    assert.equal(audit.expected, 4); assert.equal(audit.completed, 0); assert.equal(audit.errors.length, 0);
    assert.equal(audit.reports.length, 2); assert.equal(audit.supplementary.expected, 12);
    assert.equal(audit.supplementary.completed, 0); assert.equal(freshAuditPassed(audit, true), false);
    assert.equal(auditFreshMatrix(root).expected, 16);
    const child = spawnSync(process.execPath, ['scripts/audit-fresh-path-matrix.mjs', root, '--required-rows', selected.join(','), '--require-complete'], { encoding: 'utf8', timeout: 20000 });
    assert.equal(child.status, 1, child.stderr);
    const parsed = JSON.parse(child.stdout);
    assert.equal(parsed.expected, 4); assert.equal(parsed.completed, 0); assert.equal(parsed.supplementary.expected, 12);
    // Selection cannot hide a malformed retained checkpoint or turn it into successful evidence.
    writeFileSync(join(root, supplementary, 'checkpoint.json.gz'), 'invalid');
    const damaged = auditFreshMatrix(root, {}, selected);
    assert(damaged.errors.some(error => error.rowId === supplementary));
    assert.equal(freshAuditPassed(damaged, false), false);
  } finally { rmSync(root, { recursive: true, force: true }); }
});
