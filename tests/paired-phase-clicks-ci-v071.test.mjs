import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {assertPairedAuditContextV071, pairedAuditResumeArgumentsV071, pairedAuditScopeArgumentsV071, BASELINE_COMMIT, BASELINE_SOURCE_SHA256, BASELINE_FILES} from '../scripts/paired-phase-clicks-ci-v071.mjs';

const context = () => ({
  env: {GITHUB_ACTIONS: 'true', GITHUB_EVENT_NAME: 'workflow_dispatch', GITHUB_REF: 'refs/heads/development/connected-pacing-v043', CAMPAIGN_SOURCE_SHA: 'a'.repeat(40)},
  event: {inputs: {checks: 'campaign-browser', browser_resume: 'none'}},
  head: 'a'.repeat(40),
});
test('the paired audit requires an exact no-deploy official dispatch', () => {
  assert.doesNotThrow(() => assertPairedAuditContextV071(context()));
  for (const [field, value] of [['GITHUB_ACTIONS', 'false'], ['GITHUB_EVENT_NAME', 'push'], ['GITHUB_REF', 'refs/heads/main'], ['CAMPAIGN_SOURCE_SHA', 'b'.repeat(40)]]) {
    const c = context(); c.env[field] = value;
    assert.throws(() => assertPairedAuditContextV071(c));
  }
  for (const [field, value] of [['checks', 'browser'], ['browser_resume', 'completed-evidence']]) {
    const c = context(); c.event.inputs[field] = value;
    assert.throws(() => assertPairedAuditContextV071(c));
  }
});
test('baseline precedes the decision plan and uses the identical build recipe', async () => {
  assert.equal(BASELINE_COMMIT, 'e170d139f0368f9ef63e597c9ae5ffcf7d8dc1dd');
  assert.equal(BASELINE_SOURCE_SHA256, '366765123bd6b423b94630977a3ca10ca6ee8d50b073b0c853e7f445bf81fb66');
  const sha = bytes => createHash('sha256').update(bytes).digest('hex');
  assert.equal(sha(await readFile('scripts/build.mjs')), BASELINE_FILES['scripts/build.mjs']);
  assert.equal(sha(await readFile('.github/workflows/pages.yml')), '04ba7d383f693f69d518501f93eefc1f090c9c9c4f4feacc6e9c38fab6107d35');
  assert.equal(sha(await readFile('.github/workflows/checkpoint.yml')), 'e54db7ec1e1ad576d24fbb0892970c5df8bb0d5b173cf38c0c0a19ee69e14e3d');
});
test('continuation is explicit and hash-locked, never a silent rerun', async () => {
  assert.deepEqual(await pairedAuditResumeArgumentsV071({read: async () => { throw Object.assign(new Error('missing'), {code: 'ENOENT'}); }}), []);
  const prior = Buffer.from('{"passed":false}');
  const descriptor = {kind: 'paired-phase-clicks-failed-unreached-resume-v071', policy: 'failed-and-unreached-only', priorResult: {path: 'docs/qa/paired-phase-clicks-v071/attempt-1/result.json', sha256: createHash('sha256').update(prior).digest('hex')}};
  const read = async path => path.endsWith('ci-resume.json') ? Buffer.from(JSON.stringify(descriptor)) : prior;
  assert.deepEqual(await pairedAuditResumeArgumentsV071({read}), ['--resume=' + descriptor.priorResult.path]);
  descriptor.priorResult.sha256 = '0'.repeat(64);
  await assert.rejects(pairedAuditResumeArgumentsV071({read}));
  descriptor.priorResult.path = '../unrelated.json';
  await assert.rejects(pairedAuditResumeArgumentsV071({read}));
});
test('each deliberate shard is bounded and rejects unknown or duplicate phases', async () => {
  const plan = {kind: 'paired-phase-clicks-bounded-shard-v072', cases: ['early-feeding', 'regional-expansion', 'continental-growth'], browserBudgetMs: 110000, policy: 'each-required-pair-once; failed-or-unreached-only-continuation'};
  const read = async () => Buffer.from(JSON.stringify(plan));
  assert.deepEqual(await pairedAuditScopeArgumentsV071({read}), ['--only=early-feeding,regional-expansion,continental-growth', '--browserBudgetMs=110000']);
  plan.cases = ['fresh-campaign'];
  await assert.rejects(pairedAuditScopeArgumentsV071({read}));
  plan.cases = ['integration', 'integration'];
  await assert.rejects(pairedAuditScopeArgumentsV071({read}));
});
