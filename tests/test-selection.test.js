import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, mkdirSync, writeFileSync, rmSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {selectChecks, changedFiles} from '../scripts/select-tests.mjs';

const smoke = 'tests/experience-engine-integration.test.js';
function fixture(t, files = {}) {
  const root = mkdtempSync(path.join(tmpdir(), 'hunger-test-selection-'));
  t.after(() => rmSync(root, {recursive: true, force: true}));
  const put = (file, content = '') => {
    mkdirSync(path.dirname(path.join(root, file)), {recursive: true});
    writeFileSync(path.join(root, file), content);
  };
  put(smoke);
  put('tests/test-selection.test.js');
  for (const [file, content] of Object.entries(files)) put(file, content);
  return {root, put, select: (files, mode) => selectChecks(files, {root, mode})};
}

test('documentation-only changes have no game, browser or deploy work', t => {
  const {select} = fixture(t);
  const plan = select(['README.md', 'docs/design.md', '.gitignore']);
  assert.deepEqual(plan.tests, []);
  assert.equal(plan.browser, false);
  assert.equal(plan.deploy, false);
});

test('shared engine uses the four-test smoke rather than all engine consumers', t => {
  const {select} = fixture(t, {
    'tests/engine.test.js': "import '../src/engine.js'",
    'tests/campaign.test.js': "import '../src/engine.js'",
    'tests/fleet.test.js': "import '../src/engine.js'",
  });
  const plan = select(['src/engine.js']);
  assert.deepEqual(plan.tests, [smoke]);
  assert.equal(plan.browser, true);
  assert.equal(plan.deploy, true);
});

const sharedCases = [
  ['governance', ['governance', 'strategic-land-consent']],
  ['anatomy', ['anatomy', 'late-anatomy']],
  ['dominion', ['dominion-reconstruction', 'experience-dominion-regression']],
  ['institutions', ['institutions', 'institution-capabilities']],
  ['project-wait', ['project-wait', 'domain-project-wait']],
  ['epilogue', ['epilogue', 'narrative-cohesion']],
  ['life-body', ['life-body']],
  ['mobility', ['mobility']],
  ['regional-mobility', ['regional-mobility']],
  ['strategic-operations', ['strategic-operations']],
  ['forces', ['forces']],
];
for (const [module, suites] of sharedCases) {
  test(`${module} uses only its dedicated suites and smoke, not unrelated helper consumers`, t => {
    const {select} = fixture(t, {
      ...Object.fromEntries(suites.map(suite => [`tests/${suite}.test.js`, ''])),
      'tests/fleet.test.js': "import './helpers/shared.js'",
      'tests/settlement.test.js': "import './helpers/shared.js'",
      'tests/campaign.test.js': `import '../src/${module}.js'`,
      'tests/helpers/shared.js': `import '../../src/${module}.js'`,
    });
    const plan = select([`src/${module}.js`]);
    assert.deepEqual(plan.tests, [smoke, ...suites.map(suite => `tests/${suite}.test.js`)].sort());
    assert.equal(plan.browser, false);
    assert.equal(plan.mode, 'focused');
    // A deliberately changed consumer still runs alongside the shared selection.
    assert.ok(select([`src/${module}.js`, 'tests/fleet.test.js']).tests.includes('tests/fleet.test.js'));
  });
}

test('subsystem data selects its family and smoke without browser or engine fanout', t => {
  const {select} = fixture(t, {
    'tests/life-story.test.js': "import '../src/engine.js'",
    'tests/life-world.test.js': "import '../src/engine.js'",
    'src/engine.js': "import './life-story-content.js'",
  });
  const plan = select(['src/life-story-content.js']);
  assert.deepEqual(plan.tests, [smoke, 'tests/life-story.test.js']);
  assert.equal(plan.browser, false);
});

test('UI family selection never expands to every life subsystem', t => {
  const {select} = fixture(t, {
    'tests/life-story.test.js': '',
    'tests/life-body.test.js': '',
    'tests/life-world.test.js': '',
  });
  const plan = select(['src/life-story-ui.js']);
  assert.deepEqual(plan.tests, [smoke, 'tests/life-story.test.js']);
  assert.equal(plan.browser, true);
});

test('styles/assets run browser without unrelated game tests', t => {
  const {select} = fixture(t, {'tests/life-body.test.js': ''});
  for (const file of ['src/life-body.css', 'index.html', 'favicon.svg', 'public/atlas.png', 'src/dom-patch.js']) {
    assert.equal(select([file]).browser, true, file);
  }
  assert.deepEqual(select(['src/life-body.css', 'index.html']).tests, []);
});

test('direct test consumers and nested helpers are followed with cycles handled', t => {
  const {select} = fixture(t, {
    'tests/economy.test.js': "import './helpers/a.js'",
    'tests/other.test.js': "import '../src/engine.js'",
    'tests/helpers/a.js': "import './b.js'",
    'tests/helpers/b.js': "import './a.js'; import '../../src/production.js'",
    'src/production.js': '',
  });
  assert.deepEqual(select(['src/production.js']).tests, ['tests/economy.test.js', smoke]);
  assert.deepEqual(select(['tests/helpers/b.js']).tests, ['tests/economy.test.js']);
});

test('deleted dependencies select surviving consumers; deleted suites are not run', t => {
  const {select} = fixture(t, {
    'tests/economy.test.js': "import './helpers/deleted.js'",
    'tests/save.test.js': "const url = new URL('./fixtures/deleted.json', import.meta.url)",
  });
  assert.deepEqual(select(['tests/helpers/deleted.js', 'tests/deleted.test.js']).tests, ['tests/economy.test.js']);
  assert.deepEqual(select(['tests/fixtures/deleted.json']).tests, ['tests/save.test.js']);
});

test('changed tests run themselves, but not browser or deployment', t => {
  const {select} = fixture(t, {'tests/fleet.test.js': ''});
  const plan = select(['tests/fleet.test.js']);
  assert.deepEqual(plan.tests, ['tests/fleet.test.js']);
  assert.equal(plan.browser, false);
  assert.equal(plan.deploy, false);
});

test('a browser-runner-only fix can deploy a build held by the preceding failed gate', t => {
  const {select} = fixture(t);
  const plan = select(['scripts/browser-smoke.mjs']);
  assert.equal(plan.browser, true);
  assert.equal(plan.deploy, true);
  assert.equal(plan.mode, 'focused');
  assert.deepEqual(plan.tests, []);
});

test('workflow/selector edits run only selector regressions', t => {
  const {select} = fixture(t);
  const plan = select(['.github/workflows/pages.yml', 'scripts/select-tests.mjs']);
  assert.deepEqual(plan.tests, ['tests/test-selection.test.js']);
  assert.equal(plan.browser, false);
  assert.equal(plan.deploy, false);
});

test('browser/full modes are explicit and unknown modes fail', t => {
  const {select} = fixture(t);
  for (const mode of ['browser', 'full']) {
    assert.equal(select(['README.md'], mode).browser, true);
    assert.equal(select(['README.md'], mode).mode, mode);
  }
  assert.throws(() => select([], 'everything'), /Unknown check mode/);
  assert.equal(select([]).mode, 'focused');
});

test('changed files handle root/new-branch commits, rename/delete and PR merge bases', t => {
  const {root, put} = fixture(t);
  const git = (...args) => execFileSync('git', args, {cwd: root, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe']}).trim();
  git('init', '-q');
  git('config', 'user.email', 'selector@example.invalid');
  git('config', 'user.name', 'Selector test');
  put('README.md', 'first');
  git('add', '.'); git('commit', '-qm', 'root');
  const first = git('rev-parse', 'HEAD');
  assert.ok(changedFiles({root, base: '0'.repeat(40), log() {}}).includes('README.md'));
  git('mv', 'README.md', 'RENAMED.md');
  git('commit', '-qm', 'rename');
  const renamed = git('rev-parse', 'HEAD');
  assert.deepEqual(changedFiles({root, base: '0'.repeat(40), log() {}}).sort(), ['README.md', 'RENAMED.md']);
  git('rm', 'RENAMED.md'); git('commit', '-qm', 'delete');
  const deleted = git('rev-parse', 'HEAD');
  assert.deepEqual(changedFiles({root, base: renamed, head: deleted}), ['RENAMED.md']);
  git('checkout', '-qb', 'other', first);
  put('other.md', 'different base'); git('add', '.'); git('commit', '-qm', 'other branch');
  // Both branches descended from first, so other.md is not part of this PR.
  assert.deepEqual(changedFiles({root, base: 'HEAD', head: renamed, pullRequest: true}).sort(), ['README.md', 'RENAMED.md']);
  assert.deepEqual(changedFiles({root, base: 'HEAD', head: 'HEAD'}), []);
});

test('Living Earth release stays on explicit native and UI boundaries', t => {
  const {select} = fixture(t, {
    'tests/living-earth-native-integration.test.js': '',
    'tests/knowledge-presentation-ui.test.js': '',
    'tests/campaign.test.js': '',
    'tests/planetary-development.test.js': '',
  });
  const plan=select(['src/engine.js'],'living-earth');
  assert.equal(plan.browser,true);assert.equal(plan.deploy,true);
  assert.ok(plan.tests.includes('tests/living-earth-native-integration.test.js'));
  assert.ok(plan.tests.includes('tests/knowledge-presentation-ui.test.js'));
  assert.equal(plan.tests.includes('tests/campaign.test.js'),false);
  assert.equal(plan.tests.includes('tests/planetary-development.test.js'),false);
  assert.equal(select(['README.md'],'living-earth').deploy,false);
});

test('release browser retry cannot bypass a changed runtime or select historical fixture suites', t => {
 const {select}=fixture(t,{'tests/hunger-browser-contract.test.js':'','tests/earned-continuation-checkpoint.test.js':'','tests/evolution-browser-contracts.test.js':''});
 const plan=select(['scripts/helpers/native-browser-fixtures.mjs'],'release-browser');
 assert.equal(plan.browser,true);
 assert.deepEqual(plan.tests,['tests/hunger-browser-contract.test.js','tests/earned-continuation-checkpoint.test.js','tests/test-selection.test.js']);
 for(const file of ['src/engine.js','src/app.js','package.json','index.html','scripts/build.mjs','scripts/serve.mjs','public/map.svg'])assert.throws(()=>select([file],'release-browser'),/requires unchanged runtime/);
});

test('Earth Under Pressure release includes new native and UI boundaries without historical fanout', t => {
 const names=['earth-pressure-native-owners','earth-politics','predatory-campaign','predatory-campaign-native-route','earth-pressure-story','earth-pressure-ui','earth-pressure-native-ui','earth-pressure-native-integration'];
 const files=Object.fromEntries(names.map(n=>[`tests/${n}.test.js`,'']));
 files['tests/obsolete-fixture.test.js']="import '../src/engine.js'";
 const {select}=fixture(t,files);
 const plan=select(['src/engine.js'],'earth-pressure');
 for(const n of names)assert.ok(plan.tests.includes(`tests/${n}.test.js`));
 assert.equal(plan.tests.includes('tests/obsolete-fixture.test.js'),false);
 assert.equal(plan.browser,true);assert.equal(plan.deploy,true);
});


test('coexistence release gate is bounded to the current native/save/interface contracts', t => {
  const {select} = fixture(t, {
    'tests/coexistence-native-integration.test.js': '',
    'tests/coexistence-cities.test.js': '',
    'tests/coexistence-body.test.js': '',
    'tests/coexistence-occupation.test.js': '',
    'tests/coexistence-lives.test.js': '',
    'tests/coexistence-ui.test.js': '',
    'tests/earth-pressure-native-integration.test.js': '',
    'tests/earned-continuation-checkpoint.test.js': '',
    'tests/hunger-browser-contract.test.js': '',
    'tests/campaign.test.js': "import '../src/engine.js'",
    'tests/inheritance-campaign.test.js': "import '../src/engine.js'",
  });
  const plan=select(['src/engine.js','src/coexistence-cities.js'],'coexistence');
  assert.equal(plan.tests.length,11);
  for(const name of ['cities','body','occupation','lives','native-integration','ui'])assert(plan.tests.includes(`tests/coexistence-${name}.test.js`));
  assert(!plan.tests.includes('tests/campaign.test.js'));assert(!plan.tests.includes('tests/inheritance-campaign.test.js'));
  assert.equal(plan.browser,true);assert.equal(plan.deploy,true);
});


test('shared app edits use current composition checks and retain the real browser gate',()=>{
 const result=selectChecks(['src/app.js']);
 for(const name of ['experience-engine-integration','coexistence-ui','compact-navigation-ui','hunger-browser-contract'])assert(result.tests.includes(`tests/${name}.test.js`));
 for(const name of ['active-work-ui','evolution-browser-contracts','investigation-wait-ui','life-story-modal-cache'])assert(!result.tests.includes(`tests/${name}.test.js`));
 assert.equal(result.browser,true);assert.equal(result.deploy,true);
});


test('current browser runner does not load obsolete campaign fixture suites',()=>{
 const result=selectChecks(['scripts/hunger-browser-smoke.mjs']);
 assert(result.tests.includes('tests/hunger-browser-contract.test.js'));
 assert(!result.tests.includes('tests/evolution-browser-contracts.test.js'));
 assert.equal(result.browser,true);assert.equal(result.deploy,true);
});


test('contested release gate covers current domains and native continuity without historical fanout', t => {
 const names=['contested-native-integration','contested-freight','contested-body','contested-politics',
   'contested-strategy','contested-strategy-freight-native','contested-ui','coexistence-native-integration','earned-continuation-checkpoint','hunger-browser-contract'];
 const files=Object.fromEntries(names.map(n=>[`tests/${n}.test.js`,'']));
 files['tests/obsolete-full-campaign.test.js']="import '../src/engine.js'";
 const {select}=fixture(t,files);
 const plan=select(['src/engine.js','src/contested-body.js'],'contested');
 assert.equal(plan.tests.length,12);
 for(const n of names)assert(plan.tests.includes(`tests/${n}.test.js`));
 assert(!plan.tests.includes('tests/obsolete-full-campaign.test.js'));
 assert.equal(plan.browser,true);assert.equal(plan.deploy,true);
});

 test('fresh path checkpoint is bounded and includes current repair regressions', t => {
  const {select} = fixture(t, {
    'tests/settlement-resident-support.test.js': '',
    'tests/fresh-path-matrix.test.js': '',
    'tests/v031-regional-funding.test.js': '',
    'tests/engine.test.js': '',
    'tests/old-campaign.test.js': '',
  });
  const plan=select(['src/engine.js'], 'path-review');
  assert.ok(plan.tests.includes('tests/settlement-resident-support.test.js'));
  assert.ok(plan.tests.includes('tests/fresh-path-matrix.test.js'));
  assert.ok(plan.tests.includes('tests/v031-regional-funding.test.js'));
  assert.ok(!plan.tests.includes('tests/engine.test.js'));
  assert.ok(!plan.tests.includes('tests/old-campaign.test.js'));
  assert.equal(plan.browser,true);
});


test('planetary release requires goal evidence and stays on bounded new seams', t => {
  const {select,put}=fixture(t, {
    'tests/planetary-scale.test.js':'',
    'tests/v032-material-boundary.test.js':'',
    'tests/campaign.test.js':'',
    'tests/planetary-world-ui.test.js':'',
  });
  assert.throws(()=>select(['src/engine.js'],'planetary'),/Planetary acceptance requires tests\/planetary-scale-goals/);
  put('tests/planetary-scale-goals.test.js');
  const plan=select(['src/engine.js'],'planetary');
  assert.equal(plan.browser,true);assert.equal(plan.deploy,true);
  for(const file of ['planetary-scale-goals','planetary-scale','planetary-world-ui','v032-material-boundary'])assert(plan.tests.includes(`tests/${file}.test.js`));
  assert.equal(plan.tests.includes('tests/campaign.test.js'),false);
});
