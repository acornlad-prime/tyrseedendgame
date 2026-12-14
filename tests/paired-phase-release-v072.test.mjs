import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {assertRuntimeDeltaV072} from '../scripts/verify-paired-phase-release-v072.mjs';
const before = [{path: 'src/planetary-awakening-hunt.js', sha256: 'a'}, {path: 'src/unchanged.js', sha256: 'b'}];
const after = [{path: 'src/planetary-awakening-hunt.js', sha256: 'c'}, {path: 'src/unchanged.js', sha256: 'b'}];
const declared = [{path: 'src/planetary-awakening-hunt.js', beforeSha256: 'a', afterSha256: 'c'}];
test('release composition allows only the declared bounded validator delta', () => {
  assert.doesNotThrow(() => assertRuntimeDeltaV072({before, after, declared}));
  assert.throws(() => assertRuntimeDeltaV072({before, after: [...after, {path: 'src/new.js', sha256: 'x'}], declared}));
  assert.throws(() => assertRuntimeDeltaV072({before, after: [after[0], {...after[1], sha256: 'x'}], declared}));
  assert.throws(() => assertRuntimeDeltaV072({before, after, declared: []}));
});
test('v0.72 routes to its own fail-closed composition, never historical acceptance', () => {
  const routing = readFileSync('scripts/verify-planetary-mind-browser.mjs', 'utf8');
  assert(routing.indexOf("version==='0.72.0'") < routing.indexOf("version==='0.71.0'"));
  assert.match(routing, /verify-paired-phase-release-v072\.mjs/);
  assert.match(readFileSync('scripts/later-mobile-browser-v053.mjs', 'utf8'), /version==='0\.72\.0'\)\{throw Error/);
});
test('restore regression remains mapped to its immutable earned checkpoint', () => {
  const maintenance = JSON.parse(readFileSync('tests/fixtures/campaign-checkpoints/maintenance.json'));
  assert(maintenance.modules['src/planetary-awakening-hunt.js'].focusedTests.includes('tests/planetary-hunt-survey-restore-v072.test.js'));
  const catalog = JSON.parse(readFileSync('tests/fixtures/campaign-checkpoints/catalog.json'));
  const scenario = catalog.supplementalScenarios.find(s => s.id === 'earned-hunt-survey-restore-v072');
  assert.equal(scenario.input.path, 'docs/qa/decision-pass-v069/after/final-hunt/terminal.json.gz');
  assert.equal(scenario.nativeStepsRun, 0);
});
