// Small change-aware gate. Exhaustive combinations remain an explicit full run.
import {appendFileSync, existsSync, readFileSync, readdirSync} from 'node:fs';
import {execFileSync, spawnSync} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const SMOKE = 'tests/experience-engine-integration.test.js';
const SELECTOR_TEST = 'tests/test-selection.test.js';
const SHARED = new Set([
  'src/engine.js', 'src/content.js', 'src/late-content.js', 'src/world-content.js',
  'src/life-expansion.js', 'src/experience-expansion.js', 'src/campaign-stories.js', 'src/evolution.js',
]);
// These modules are also used by many unrelated fixture helpers. Keep their
// routine coverage explicit and small; broad consumer combinations are manual.
const SHARED_SUITES = new Map([
  // app.js is shared by legacy source-slice/handbuilt fixtures. Use the current
  // composition contracts here; actual browser acceptance still runs for every app edit.
  ['src/app.js', ['human-coalitions-ui', 'contested-ui', 'coexistence-ui', 'compact-navigation-ui', 'hunger-browser-contract']],
  ['scripts/hunger-browser-smoke.mjs', ['hunger-browser-contract', 'release-ui-fixture-store']],
  ['scripts/engagement-browser-smoke.mjs', ['engagement-browser-fixture']],
  ['src/governance.js', ['governance', 'strategic-land-consent']],
  ['src/anatomy.js', ['anatomy', 'late-anatomy']],
  ['src/dominion.js', ['dominion-reconstruction', 'experience-dominion-regression']],
  ['src/institutions.js', ['institutions', 'institution-capabilities']],
  ['src/project-wait.js', ['project-wait', 'domain-project-wait']],
  ['src/epilogue.js', ['epilogue', 'narrative-cohesion']],
  ['src/life-body.js', ['life-body']],
  ['src/mobility.js', ['mobility']],
  ['src/regional-mobility.js', ['regional-mobility']],
  ['src/strategic-operations.js', ['strategic-operations']],
  ['src/forces.js', ['forces']],
]);
const BROWSER_SHARED = new Set([
  'src/engine.js', 'src/app.js', 'src/dom-patch.js', 'src/visuals.js',
  'src/earth-view.js', 'src/preferences.js', 'src/planning-navigation.js',
  'index.html', 'favicon.svg', 'scripts/build.mjs', 'scripts/serve.mjs',
]);
const BUILD_CONFIG = new Set(['package.json', 'package-lock.json', 'scripts/build.mjs']);
const isTest = file => /^tests\/[^/]+\.test\.js$/.test(file);
const isBrowser = file => BROWSER_SHARED.has(file) || /^src\/.*(?:-ui\.js|\.css)$/.test(file)
  || /^(?:assets|public)\//.test(file) || /^src\/.*\.(?:svg|png|webp|jpe?g|woff2?)$/.test(file)
  || /^scripts\/(?:(?:(?:hunger|engagement)-)?browser-smoke\.mjs|helpers\/.*browser.*\.mjs)$/.test(file);
const isArtifact = file => /^src\//.test(file) || /^(?:assets|public)\//.test(file)
  // A corrected browser gate must be able to release the preceding held build.
  || ['index.html', 'favicon.svg', 'scripts/browser-smoke.mjs', 'scripts/hunger-browser-smoke.mjs', 'scripts/helpers/hunger-browser-fixtures.mjs'].includes(file) || BUILD_CONFIG.has(file);

// Follow test/fixture helpers, but stop at production modules. Following engine's
// production imports would turn almost every edit into the entire campaign suite.
function testReferences(root, file, visited = new Set()) {
  if (visited.has(file) || !existsSync(path.join(root, file))) return visited;
  visited.add(file);
  if (file.startsWith('src/') || !/\.[cm]?js$/.test(file)) return visited;
  const source = readFileSync(path.join(root, file), 'utf8');
  for (const match of source.matchAll(/['"]((?:\.{1,2}\/|src\/|tests\/|scripts\/)[^'"\n]+)['"]/g)) {
    const reference = match[1].startsWith('.')
      ? path.posix.normalize(path.posix.join(path.posix.dirname(file), match[1])) : match[1];
    // Retain a missing/deleted reference too, so its surviving consumers run.
    if (visited.has(reference)) continue;
    if (!reference.startsWith('src/') && /\.[cm]?js$/.test(reference) && existsSync(path.join(root, reference))) {
      testReferences(root, reference, visited);
    } else visited.add(reference);
  }
  return visited;
}

export function selectChecks(changedFiles, {root = process.cwd(), mode = 'focused'} = {}) {
  if (!['focused', 'browser', 'full', 'hunger', 'living-earth', 'earth-pressure', 'coexistence', 'contested', 'coalitions', 'path-review', 'planetary', 'release-browser', 'engagement-browser'].includes(mode)) throw new Error(`Unknown check mode: ${mode}`);
  const files = [...new Set(changedFiles)].sort();
  const available = readdirSync(path.join(root, 'tests')).map(name => `tests/${name}`).filter(isTest).sort();
  if(mode==='engagement-browser') {
    const tests=['planetary-engagement','engagement-ui','engagement-interventions','engagement-browser-fixture','test-selection'].map(n=>`tests/${n}.test.js`);
    for(const file of tests)if(!available.includes(file))throw new Error(`Missing targeted engagement check: ${file}`);
    return {mode,files,tests,reasons:tests.map(f=>`${f}: targeted engagement acceptance`),browser:true,deploy:false};
  }
  if(mode==='release-browser') {
    const runtime=files.filter(file=>file.startsWith('src/') || /^(?:assets|public)\//.test(file)
      || BROWSER_SHARED.has(file)&&!file.startsWith('scripts/') || BUILD_CONFIG.has(file) || file==='scripts/serve.mjs');
    if(runtime.length)throw new Error(`Browser-only release retry requires unchanged runtime: ${runtime.join(', ')}. Use the living-earth gate.`);
    const tests=['tests/hunger-browser-contract.test.js','tests/release-ui-fixture-store.test.js','tests/earned-continuation-checkpoint.test.js',SELECTOR_TEST].filter(f=>available.includes(f));
    return {mode,files,tests,reasons:tests.map(f=>`${f}: current release browser/tool contract`),browser:true,deploy:files.some(isArtifact)};
  }
  if(mode==='planetary') {
    // One coherent planetary-scale checkpoint. This proves operating seams and
    // explicit goal scenarios, not every historical campaign permutation.
    const required=['tests/planetary-scale-goals.test.js'];
    for(const file of required)if(!available.includes(file))throw new Error(`Planetary acceptance requires ${file}; a missing goal suite cannot be counted as a pass.`);
    const names=['experience-engine-integration','planetary-scale-goals','planetary-scale-native',
      'human-regional-services','planetary-human-reserve-integration','civic-finance-earned','civic-support-earned-save','planetary-scale','planetary-scale-recovery','planetary-stockpile','planetary-scale-rights','planetary-ecology-total','planetary-progression','planetary-world-ui','planetary-landscape-art','planetary-services-ui','civilization-scale','regional-transport-orders','regional-transport','regional-transport-ui','regional-transport-adversarial',
      'planetary-goal-evidence','planetary-campaign-wrapper','planetary-campaign-planner','planetary-migration-native','operational-independence',
      'body-operation','independent-viability','planetary-browser-fixtures','v031-repair-browser-fixtures',
      'earned-continuation-checkpoint','public-command-matching','hunger-browser-contract','test-selection'];
    const tests=[...new Set([...names.map(n=>`tests/${n}.test.js`),
      ...available.filter(f=>/^tests\/v032-.*\.test\.js$/.test(f))])].filter(f=>available.includes(f));
    return {mode,files,tests,reasons:tests.map(f=>`${f}: planetary transformation operating/goal/save/UI boundary`),browser:true,deploy:files.some(isArtifact)};
  }
  if(mode==='path-review') {
    // Current repair checkpoint only: resident support, paid civic funding,
    // truthful path presentation and fresh-run evidence. No historical fanout.
    const names=['experience-engine-integration','forecast-work-reuse','settlement-resident-support',
      'fleet-provenance-rounding','scaled-civic-pledge-saves','dominion-challenge-recovery','regional-bulk-funding','campaign-operating-grants','stellar-civic-consent','stellar-consent-browser-fixtures','stellar-contact-projection','access-payment-waiver','sibling-fusion-ui',
      'v030-narrative-quality','life-story-existing-work','human-coalitions-ui','fresh-path-matrix','fresh-ending-driver','fresh-ending-civic-entry','fresh-ending-resident-support','biological-art','body-cutaway','living-interior-ui',
      'alien-social-reactions','earth-observers','living-earth-story-content','hunger-browser-contract','test-selection'];
    const tests=[...new Set([...names.map(n=>`tests/${n}.test.js`),
      ...available.filter(f=>/^tests\/v031-.*\.test\.js$/.test(f))])].filter(f=>available.includes(f));
    return {mode,files,tests,reasons:tests.map(f=>`${f}: fresh-path repair/save/UI boundary`),browser:true,deploy:files.some(isArtifact)};
  }
  if(mode==='coalitions') {
    const names=['earth-engine-profile','earth-demographic-profiles','earth-operational-baselines',
      'human-coalitions','human-coalition-logistics','shared-refuge-transit','human-cooperation-engine',
      'human-coalitions-ui','hunger-domain-civic-aid','region-scale','connected-balance-v030',
      'contested-native-integration','dominion-challenge-recovery','fleet-provenance-rounding','v030-narrative-quality','scaled-civic-pledge-saves',
      'earned-continuation-checkpoint','hunger-browser-contract','test-selection'];
    const tests=names.map(n=>`tests/${n}.test.js`).filter(f=>available.includes(f));
    return {mode,files,tests,reasons:tests.map(f=>`${f}: v0.30 scale/cooperation/native/save boundary`),browser:true,deploy:files.some(isArtifact)};
  }
  if(mode==='contested') {
    // One bounded v0.29 acceptance gate: current domains, real native seams,
    // prior-release continuity and actual browser interaction. No historical fanout.
    const names=['experience-engine-integration','contested-native-integration',
      'contested-freight','contested-body','contested-politics','contested-strategy','contested-strategy-freight-native',
      'body-control-permissions','distributed-body','contested-ui','contested-decision-ui','hunger-paths-presentation','hunger-swarm-presentation','hunger-response','predatory-campaign','coexistence-native-integration','earned-continuation-checkpoint',
      'hunger-browser-contract','test-selection'];
    const tests=names.map(n=>`tests/${n}.test.js`).filter(f=>available.includes(f));
    return {mode,files,tests,reasons:tests.map(f=>`${f}: v0.29 connected systems/native/save/UI boundary`),browser:true,deploy:files.some(isArtifact)};
  }
  if(mode==='coexistence') {
    // v0.28 owns a bounded current-expansion gate. Keep old campaign fixture
    // suites opt-in; these checks cover new owners, native seams and reloads.
    const names=['experience-engine-integration','coexistence-native-integration',
      'coexistence-cities','coexistence-body','coexistence-occupation','coexistence-lives',
      'coexistence-ui','earth-pressure-native-integration','earned-continuation-checkpoint',
      'hunger-browser-contract','test-selection'];
    const tests=names.map(n=>`tests/${n}.test.js`).filter(f=>available.includes(f));
    return {mode,files,tests,reasons:tests.map(f=>`${f}: v0.28 coexistence native/save/UI boundary`),browser:true,deploy:files.some(isArtifact)};
  }
  if(mode==='living-earth'||mode==='earth-pressure') {
    // One combined expansion acceptance gate. Module owners run their focused
    // unit checks during edits; this gate exercises native boundaries and UI.
    // Never fan out through every historical engine fixture.
    const names=['experience-engine-integration','living-earth-native-integration',
      'distributed-native-integration','civic-native-integration','civic-protected-exit-native',
      'final-owner-native-integration','operational-dormancy-native','living-earth-story','earth-observers',
      'received-horizons','partial-network-ui','earth-observer-cohorts',
      'earned-regional-story','pacific-story-arrival',
      'received-territory','knowledge-territory-ui','current-local-controls-ui',
      'knowledge-dominion-ui','knowledge-local-life-ui',
      'living-earth-ui','distributed-civic-ui','knowledge-presentation-ui',
      'planetary-development-ui','living-conflict-ui','living-regional-scenes',
      'hunger-browser-contract','test-selection'];
    if(mode==='earth-pressure')names.push('earth-pressure-native-owners','earth-politics','predatory-campaign','predatory-campaign-native-route','earth-pressure-story','earth-pressure-ui','earth-pressure-native-ui','earth-pressure-native-integration');
    const tests=names.map(n=>`tests/${n}.test.js`).filter(f=>available.includes(f));
    return {mode,files,tests,reasons:tests.map(f=>`${f}: combined current expansion boundary`),browser:true,deploy:files.some(isArtifact)};
  }
  if(mode==='hunger') {
    // Explicit major-release gate: the entry point changed from a macroscopic
    // seed to paid microscopic growth. Keep prior version fixture suites for
    // manual full runs; this gate uses the new contracts plus genuine routes.
    const names=['experience-engine-integration','microbial-origin','physical-scale','earth-setting','earth-observers','hunger-services','hunger-sovereignty','hunger-biosphere','hunger-swarm','hunger-response','hunger-response-force-ai','hunger-response-domains','hunger-marine','hunger-domains','hunger-outcomes','forecast-scope','campaign-income-selection','hunger-browser-contract','living-area','living-world-guidance','compact-navigation-ui','active-work-ui','progressive-ui','hunger-communities','hunger-minds','hunger-minds-continuity','hunger-ambitions','hunger-ocean','physical-scale-ocean','physical-scale-community-work','living-world-engine','body-plans','body-cutaway','hunger-incorporation','hunger-paths','life-account','life-account-ui','life-account-long-campaign','next-wave-ui','source-population-account','v025-native-integration'];
    const tests=names.map(n=>`tests/${n}.test.js`).filter(f=>available.includes(f));
    return {mode,files,tests,reasons:tests.map(f=>`${f}: explicit v0.24 release contract`),browser:true,deploy:files.some(isArtifact)};
  }
  const selected = new Set();
  const reasons = [];
  const add = (file, reason) => {
    if (available.includes(file) && !selected.has(file)) { selected.add(file); reasons.push(`${file}: ${reason}`); }
  };
  const references = new Map(available.map(file => [file, testReferences(root, file)]));
  for (const file of files) {
    if (isTest(file)) add(file, 'changed test');
    if (SHARED.has(file) || SHARED_SUITES.has(file) || BUILD_CONFIG.has(file)) {
      add(SMOKE, `shared/build smoke for ${file}`);
      for (const suite of SHARED_SUITES.get(file) || []) add(`tests/${suite}.test.js`, `dedicated shared-module coverage for ${file}`);
      continue;
    }
    if (file === 'scripts/select-tests.mjs' || file === '.github/workflows/pages.yml') {
      add(SELECTOR_TEST, `check-selection policy: ${file}`);
    }
    // No source-to-source fanout: run direct test consumers and their helpers.
    for (const [test, dependencies] of references) {
      if (dependencies.has(file)) add(test, `references ${file}`);
    }
    if (/^src\/.*\.js$/.test(file)) {
      const family = path.posix.basename(file, '.js').replace(/-(?:ui|content|save|state)$/, '');
      for (const test of available) {
        const name = path.posix.basename(test, '.test.js');
        if (name === family || name.startsWith(`${family}-`)) add(test, `subsystem ${family}`);
      }
      add(SMOKE, `runtime smoke for ${file}`);
    }
  }
  return {
    mode, files, tests: [...selected].sort(), reasons,
    browser: mode !== 'focused' || files.some(isBrowser),
    deploy: files.some(isArtifact),
  };
}

export function changedFiles({root = process.cwd(), base, head = 'HEAD', pullRequest = false, log = console.log} = {}) {
  const git = (...args) => execFileSync('git', args, {cwd: root, encoding: 'utf8', input: '', stdio: ['pipe', 'pipe', 'pipe']}).trim();
  if (!base || /^0+$/.test(base)) {
    // New-branch pushes have an all-zero "before". Inspect the last commit, not
    // the whole repository; a root commit is compared with the empty tree.
    try { base = git('rev-parse', '--verify', `${head}^`); }
    catch { base = git('hash-object', '-t', 'tree', '--stdin'); }
    log(`No previous push commit; compare ${head} with its first parent (or empty tree).`);
  } else {
    // A missing nonzero SHA is an error, never an excuse to silently skip tests.
    git('cat-file', '-e', `${base}^{commit}`);
  }
  if (pullRequest) base = git('merge-base', base, head);
  // --no-renames returns both old and new paths. Deleted files are kept as inputs.
  return execFileSync('git', ['diff', '--name-only', '--no-renames', '-z', base, head],
    {cwd: root, encoding: 'utf8'}).split('\0').filter(Boolean);
}

function main() {
  const args = process.argv.slice(2);
  const option = name => args.find(arg => arg.startsWith(`--${name}=`))?.slice(name.length + 3);
  const mode = option('mode') || process.env.CHECK_MODE || 'focused';
  const files = changedFiles({base: option('base') || process.env.BASE_SHA,
    head: option('head') || process.env.HEAD_SHA || 'HEAD', pullRequest: process.env.EVENT_NAME === 'pull_request'});
  const plan = selectChecks(files, {mode});
  console.log(`Check mode: ${mode}\nChanged files (${files.length}):\n${files.map(f => `  ${f}`).join('\n') || '  (none)'}`);
  console.log(mode === 'full' ? 'Full unit suite explicitly requested.' : `Focused test files (${plan.tests.length}):\n${plan.reasons.map(r => `  ${r}`).join('\n') || '  (none; no affected runtime tests)'}`);
  console.log(`Browser: ${plan.browser ? 'run' : 'skip'}; build: always.`);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT,
    `browser=${plan.browser}\nbrowser_mode=${mode}\ndeploy=${mode !== 'engagement-browser' && (plan.deploy || process.env.EVENT_NAME === 'workflow_dispatch')}\n`);
  if (args.includes('--run')) {
    if (mode !== 'full' && !plan.tests.length) return;
    const result = mode === 'full'
      ? spawnSync('npm', ['test'], {stdio: 'inherit'})
      : spawnSync(process.execPath, ['--test', ...(mode === 'planetary' ? ['--test-concurrency=2'] : []), ...plan.tests], {stdio: 'inherit', timeout: mode === 'planetary' ? 360000 : 180000});
    if (result.error) throw result.error;
    process.exitCode = result.status ?? 1;
  }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();

