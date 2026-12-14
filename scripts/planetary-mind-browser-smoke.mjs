#!/usr/bin/env node
/** One bounded v0.45 desktop checkpoint, not a campaign or migration sweep.
 * --requirements-only: report missing earned inputs without running checks.
 * --preflight-only --supported-only: inspect current earned support/control seam.
 * --preflight-only --inputs=<actual selection>: validate all real inputs/commands.
 * CI only: --inputs=<selection> [--resume=<prior result.json>].
 * Authorized cloud QA: --cloud-local --inputs=<selection> --output=<new dir>.
 * Cloud reports are separate evidence, never a claimed CI run or release pass.
 * Every public commitment uses a throwaway isolated earned input. Tiny neural
 * probes verify controls/debits, NOT billion-scale affordability or more earned
 * campaign progress. Captures chiefly show the input's existing paid anatomy.
 * No native steps/grants. External CI bound: timeout --kill-after=10s 180s.
 */
import assert from 'node:assert/strict';
import {DEPTH_ORDERS,DEPTH_OWNERS,loadDepthInput,preflightDepthOrders} from './helpers/planetary-depth-browser-checkpoint.mjs';
import {verifyKnownMindSpeedWaitRepair, verifyKnownMindTerminalRepair} from './verify-planetary-mind-browser.mjs';
import {readFile, writeFile, mkdir, access, copyFile} from 'node:fs/promises';
import {resolve, dirname, join} from 'node:path';
import {spawn} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {createRequire} from 'node:module';
import {createReadStream} from 'node:fs';
import {createHash} from 'node:crypto';
import {fingerprintFiles} from './build.mjs';
import {act, restoreGame, quotePlanetaryInvasion} from '../src/engine.js';
import {MIND_INPUT_SELECTION, MIND_SUPPORTED, MIND_REQUIREMENTS, MIND_CHECKS, MIND_ORDERS, MIND_OWNERS, MIND_CLOUD_REPORT_KIND, hash, stateHash, loadMindInputs, prepareMindChecks, preflightMindOrders, verifyMindOrder, inspectMindFleet, currentSaveRoundtrip, mindCloudOrigin, mindExecutionIdentity, mindBuildIdentity} from './helpers/planetary-mind-browser-checkpoint.mjs';

const option = name => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const preflight = process.argv.includes('--preflight-only'), supportedOnly = process.argv.includes('--supported-only'), cloudLocal = process.argv.includes('--cloud-local');
if (process.argv.includes('--requirements-only')) {
  console.log(JSON.stringify({kind: 'planetary-mind-desktop-requirements', browserChecksRun: false, preflightRun: false, supportedAvailable: MIND_SUPPORTED, futureInputSelection: {path: MIND_INPUT_SELECTION, availability: 'not yet supplied; do not create until every named input is actually earned', schema: {kind: 'planetary-mind-desktop-inputs', version: 1, assistance: [], snapshots: {supported: MIND_SUPPORTED, earth: {path: 'ACTUAL_EARNED_PRE_HUNT_PATH', manifestPath: 'ACTUAL_EARNED_MANIFEST_PATH', stateSha256: 'ACTUAL_64_CHARACTER_HASH'}, terminal: {path: 'ACTUAL_EARNED_ENDING_PATH', manifestPath: 'ACTUAL_EARNED_MANIFEST_PATH', stateSha256: 'ACTUAL_64_CHARACTER_HASH'}}}}, requirements: MIND_REQUIREMENTS, screenshots: MIND_CHECKS, widths: [1440], timing: {throughputWindows: 1, observationSeconds: 10, requestedSpeed: 10, pausedInputCaptureSeconds: 10, claims: 'Separate native throughput, input-to-UI presentation estimates and view-worker durations. No statistical responsiveness or normal-speed campaign pass.'}, coverage: {newRetainedCaptiveAction: false, broadSaveSweep: false, mobile: false, freshCampaign: false}, workflowFilesChanged: false}, null, 2));
  process.exit(0);
}
assert(!supportedOnly || preflight, '--supported-only is a partial native preflight, never browser/release acceptance');
assert(!cloudLocal || !preflight, '--cloud-local is explicit browser QA, not a native preflight');
if (!preflight) {
  if (cloudLocal) {assert.notEqual(process.env.GITHUB_ACTIONS, 'true', 'Do not relabel a CI execution as cloud-local QA'); assert(option('output'), 'Cloud QA requires a distinct explicit output directory');}
  else assert.equal(process.env.GITHUB_ACTIONS, 'true', 'Default browser execution is the approved CI checkpoint; use explicit authorized --cloud-local or native --preflight-only here.');
  assert.equal(option('inputs'), MIND_INPUT_SELECTION, 'Browser checks must use the canonical earned selection. Alternate input paths are native preflight only.');
}
const inputs = await loadMindInputs({inputs: option('inputs'), supportedOnly});
const prepared = prepareMindChecks(inputs.fixtures);
if (preflight) {
  const result = preflightMindOrders(inputs.fixtures, prepared);
  const depthPreflight = supportedOnly ? null : await preflightDepthOrders();
  console.log(JSON.stringify({kind: 'planetary-mind-native-preflight', passed: true, fullCheckpointReady: !supportedOnly, browserChecksRun: false, campaignAcceptance: false, normalSpeedCampaign: false, probeScope: 'Throwaway paused public-command controls, not further earned campaign progress or billion-scale affordability.', inputs: inputs.provenance, selectionIdentity: inputs.selectionIdentity, coverage: {newRetainedCaptiveAction: false, laterEarthAndEnding: !supportedOnly}, support: prepared.support, fleet: prepared.fleet, ...result, depthPreflight, missingInputs: supportedOnly ? ['earth: actual earned pre-first-hunt input', 'terminal: actual earned planetary-organism ending'] : []}, null, 2));
  process.exit(0);
}

const out = option('output') || 'browser-results/planetary-mind', reportPath = join(out, 'result.json');
await mkdir(out, {recursive: true});
const cloudOrigin = cloudLocal ? mindCloudOrigin({executionId: randomUUID(), startedAt: new Date().toISOString()}) : undefined;
const build = await mindBuildIdentity({cloudOrigin});
const execution = mindExecutionIdentity(build);
const depthInput = ['0.47.0','0.48.0','0.49.0','0.50.0'].includes(build.release) ? await loadDepthInput() : null;
if (depthInput) inputs.fixtures.geological = depthInput.state;
const material = ({runId, runUrl, gitCommit, cloudOrigin, ...rest}) => rest;
let report = {kind: cloudLocal ? MIND_CLOUD_REPORT_KIND : 'planetary-mind-desktop-acceptance', version: 1, passed: false, browserChecksRun: true, ...(cloudLocal ? {ciExecution: false, releaseAcceptance: false} : {}), campaignAcceptance: false, normalSpeedCampaign: false, build, executionScope: 'focused-desktop-only', selectionIdentity: inputs.selectionIdentity, inputs: inputs.provenance, normalization: 'Public restore and pause only. Actual commands run on isolated earned inputs; no direct steps, grants, cleared endings or reconstructed campaigns.', coverage: {newRetainedCaptiveAction: false, futureFoodRetentionPolicy: true, actualEndingImported: true, fleetIsNonterminal: true, fleetRequired: false, fleetLaunchExecuted: false, lunaRequired: false, mobile: false, broadSaveSweep: false}, checks: [], orders: [], errors: [], support: prepared.support};
const resumePath = option('resume');
if (resumePath) {
  const bytes = await readFile(resumePath), prior = JSON.parse(bytes);
  assert.equal(prior.kind, report.kind); assert.equal(prior.version, 1); assert.equal(prior.passed, false);
  if (process.argv.includes('--resume-terminal-layout')) await verifyKnownMindTerminalRepair(prior, bytes, build);
  else if (process.argv.includes('--resume-speed-save-wait')) await verifyKnownMindSpeedWaitRepair(prior, bytes, build);
  else assert.deepEqual(material(prior.build), material(build), 'Resume requires the exact runtime, assets and acceptance recipe');
  assert.deepEqual(prior.selectionIdentity, report.selectionIdentity); assert.deepEqual(prior.inputs, report.inputs);
  assert.deepEqual(prior.errors, [], 'Page errors require diagnosis before reusing this evidence');
  assert(!prior.orders.some(o => o.started && !o.passed), 'A prior command has an uncertain outcome. Reconcile its saved result before resuming; never repeat it blindly.');
  assert(!prior.fleet || prior.fleet.actionExecuted === false, 'Fleet inspection must not perform an acceptance-only launch');
  for (const key of ['speedSample', 'inputResponse']) assert(!prior[key]?.started || prior[key].completed, `${key}: prior observation started but did not complete. Do not silently repeat the one permitted sample.`);
  for (const check of prior.checks) {
    assert.equal(check.passed, true); assert(MIND_CHECKS.includes(check.name));
    assert.equal(hash(await readFile(join(dirname(resumePath), check.screenshot))), check.screenshotSha256, 'Preserve the actual earlier screenshot');
    if (resolve(dirname(resumePath)) !== resolve(out)) await copyFile(join(dirname(resumePath), check.screenshot), join(out, check.screenshot));
  }
  if (cloudLocal && prior.terminal?.completed) {
    const exportedPath = join(dirname(resumePath), 'terminal-export.json');
    const exportedBytes = await readFile(exportedPath);
    assert.equal(hash(exportedBytes), prior.terminal.exportFileSha256, 'Preserve the actual earlier terminal export bytes');
    assert.equal(stateHash(JSON.parse(exportedBytes)), prior.terminal.saveSha256, 'Preserve the actual earlier terminal export');
    if (resolve(dirname(resumePath)) !== resolve(out)) await copyFile(exportedPath, join(out, 'terminal-export.json'));
  }
  const preservedReportPath = join(out, `prior-result-${hash(bytes)}.json`);
  await writeFile(preservedReportPath, bytes);
  const retainedChecks = process.argv.includes('--resume-terminal-layout') ? prior.checks.filter(c => c.name !== 'terminal-predatory-earth') : prior.checks;
  report = {...prior, checks: retainedChecks, passed: false, build, ...(process.argv.includes('--resume-terminal-layout') ? {carriedCoverage: {sourceSha256: prior.build.sourceSha256, scope: 'Three unaffected views, six commands and completed timing retain their original pre-terminal-layout source and execution IDs. Only ending layout and export are rechecked on final source.'}} : {}), executionScope: 'failed-and-unreached-only', resumedFrom: {...(process.argv.includes('--resume-terminal-layout') ? {repair: 'v045-terminal-layout-40225456958'} : {}), ...(process.argv.includes('--resume-speed-save-wait') ? {repair: 'v045-speed-save-wait-40224846572'} : {}), path: preservedReportPath, providedPath: resumePath, sha256: hash(bytes), build: prior.build, preservedChecks: retainedChecks.map(c => c.name), preservedOrders: prior.orders.map(o => o.name)}, errors: []};
  delete report.failure;
} else {
  try {await access(reportPath); throw Error('An acceptance result already exists here. Use a new output directory, or explicitly resume the failed/unreached remainder with --resume.');} catch (error) {if (error.code !== 'ENOENT') throw error;}
}
const persist = () => writeFile(reportPath, JSON.stringify(report, null, 2) + '\n');
for (const [id, state] of Object.entries(inputs.fixtures)) await writeFile(join(out, `${id}.json`), JSON.stringify(state));
await persist();
const require = createRequire(import.meta.url);
const {chromium} = cloudLocal ? require('playwright') : await import('playwright');
let cloudBrowserDependencies;
if (cloudLocal) {
  const binary = createHash('sha256');
  for await (const chunk of createReadStream('/usr/lib/chromium/chromium')) binary.update(chunk);
  cloudBrowserDependencies = {playwrightSha256: (await fingerprintFiles(dirname(require.resolve('playwright/package.json')))).sha256, playwrightCoreSha256: (await fingerprintFiles(dirname(require.resolve('playwright-core/package.json')))).sha256, browserBinaryPath: '/usr/lib/chromium/chromium', browserBinarySha256: binary.digest('hex')};
}
let browser, server, page;
try {
  server = spawn(process.execPath, ['scripts/serve.mjs', '--dist'], {env: {...process.env, PORT: '4198'}, stdio: ['ignore', 'pipe', 'inherit']});
  await new Promise((resolve, reject) => {server.stdout.once('data', resolve); server.once('error', reject); server.once('exit', code => reject(Error(`Preview server exited: ${code}`)));});
  browser = await chromium.launch({headless: true, ...(cloudLocal ? {executablePath: '/usr/bin/chromium'} : {})});
  if (cloudLocal) execution.browser = {engine: 'chromium', version: browser.version(), playwrightVersion: require('playwright/package.json').version, nodeVersion: process.version, executablePath: '/usr/bin/chromium', launcherSha256: hash(await readFile('/usr/bin/chromium')), ...cloudBrowserDependencies, headless: true};
  page = await browser.newPage({viewport: {width: 1440, height: 1000}, reducedMotion: 'reduce', acceptDownloads: true});
  page.setDefaultTimeout(15000);
  page.on('pageerror', error => report.errors.push(error.message));
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('the-long-hunger:v1')));
  const ready = async (terminal = false) => {
    await page.waitForFunction(isTerminal => {
      const visible = selector => !!document.querySelector(selector)?.getClientRects().length;
      return visible('[role="dialog"][aria-label="Memory recovery"] .recovery-error') || visible('#app[aria-busy="false"]') && (isTerminal ? visible('#planetary-organism-ending') : visible('main.workspace:not([inert])'));
    }, terminal);
    const recovery = page.locator('[role="dialog"][aria-label="Memory recovery"] .recovery-error');
    if (await recovery.isVisible()) throw Error(`Native save recovery: ${await recovery.innerText()}`);
  };
  const openSettings = async () => {await page.getByRole('button', {name: 'Settings and saves', exact: true}).click(); await page.getByRole('button', {name: 'Import memory', exact: true}).waitFor();};
  const load = async id => {
    await openSettings();
    const chooser = page.waitForEvent('filechooser'); await page.getByRole('button', {name: 'Import memory', exact: true}).click();
    await (await chooser).setFiles(join(out, `${id}.json`));
    await page.waitForFunction(expected => {const actual = JSON.parse(localStorage.getItem('the-long-hunger:v1')); return actual?.elapsed === expected.elapsed && actual?.ending?.kind === expected.ending?.kind && actual?.paused === true;}, inputs.fixtures[id]);
    for (let i = 0; i < 4 && await page.locator('[data-ui="tutorial-continue"]').isVisible(); i++) await page.locator('[data-ui="tutorial-continue"]').click();
    await ready(id === 'terminal');
    const actual = await saved();
    for (const key of MIND_OWNERS) assert.deepEqual(actual[key], inputs.fixtures[id][key], `${id}: imported ${key} differs`);
    assert.equal(actual.elapsed, inputs.fixtures[id].elapsed); assert.equal(actual.paused, true);
  };
  const select = async id => {await page.locator('.navigation [data-tab="operations"]').click(); await ready(); await page.locator('[data-invasion-theater]').selectOption(id); await ready();};
  const reveal = async locator => {for (const detail of await locator.locator('xpath=ancestor::details').all()) if (!await detail.evaluate(el => el.open)) await detail.locator(':scope > summary').click(); await locator.scrollIntoViewIfNeeded();};
  const review = async order => {
    if(order.name==='route'){const detail=page.locator(`details[data-key="manual-front-${order.theaterId}"]`);if(await detail.count()&&!await detail.evaluate(el=>el.open)){await detail.locator(':scope > summary').click();await ready();}}
    const form = page.locator(`[data-invasion-form-id="${order.formId}"]`); await reveal(form);
    for (const field of await form.locator('[data-invasion-field]').all()) {
      await reveal(field); const key = await field.getAttribute('data-invasion-field'); assert(Object.hasOwn(order.payload, key), `Unspecified real UI field ${key}`);
      if (await field.evaluate(el => el.tagName === 'SELECT')) await field.selectOption(String(order.payload[key])); else await field.fill(String(order.payload[key]));
    }
    const before = await saved(), quote = quotePlanetaryInvasion(restoreGame(structuredClone(before)), order.action, order.payload);
    assert.equal(quote?.ok, true, quote?.reason); await form.locator(`[data-invasion-review="${order.formId}"]`).click(); await ready();
    const preview = page.locator('.invasion-preview'), button = preview.locator(`[data-action="${order.action}"]`);
    assert.equal(await button.isEnabled(), true); assert.deepEqual(JSON.parse(await button.getAttribute('data-life-payload')), order.payload);
    const afterReview = await saved(); for (const key of MIND_OWNERS) assert.deepEqual(afterReview[key], before[key], 'Review cannot change authoritative owners');
    assert.equal(afterReview.elapsed, before.elapsed);
    return {before, quote, preview, button};
  };
  const capture = async (name, locator, facts) => {
    if (report.checks.some(c => c.name === name)) return;
    assert(MIND_CHECKS.includes(name), 'No extra screenshot matrix is permitted');
    assert.deepEqual(report.errors, []); await reveal(locator); await locator.evaluate(el => el.scrollIntoView({block: 'start'}));
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2), false, 'Desktop horizontal overflow');
    const screenshot = `${name}-1440.png`; await page.screenshot({path: join(out, screenshot), fullPage: false});
    report.checks.push({name, width: 1440, passed: true, screenshot, screenshotSha256: hash(await readFile(join(out, screenshot))), facts, execution}); await persist();
  };
  const commit = async (order, reviewed) => {
    if (report.orders.some(o => o.name === order.name && o.passed)) return;
    const {before, quote, button} = reviewed;
    const record = {name: order.name, snapshot: order.snapshot, action: order.action, payload: order.payload, quote, scope: 'throwaway-paused-public-command', earnedCampaignProgress: false, billionScaleAffordabilityClaim: false, started: true, passed: false, beforeSha256: stateHash(before), execution};
    report.orders.push(record); await persist();
    await button.click(); await ready(); const after = await saved();
    const expected = restoreGame(structuredClone(before)); assert.equal(act(expected, order.action, structuredClone(order.payload))?.ok, true);
    for (const key of MIND_OWNERS) assert.deepEqual(after[key], expected[key], `${order.name}: UI differs from public native command`);
    const roundtrip = verifyMindOrder(before, after, order, quote);
    await page.reload({waitUntil: 'networkidle'}); await ready(); const reopened = await saved();
    for (const key of MIND_OWNERS) assert.deepEqual(reopened[key], after[key], `${order.name}: browser current-save reload changed ${key}`);
    assert.equal(reopened.elapsed, before.elapsed); assert.equal(reopened.paused, true);
    Object.assign(record, {passed: true, costVerified: true, reloadVerified: true, ...roundtrip});
    if (order.name === 'hunt') report.huntStatus = {actualUiCommit: true, status: 'reaching', completed: false, noNativeSteps: true, returnedHuntOnlyProvenBySeparateEarnedTerminal: true};
    await persist();
  };
  await page.goto('http://127.0.0.1:4198', {waitUntil: 'networkidle'});
  await page.locator('[data-ui="begin-life"]').click(); await page.locator('[data-ui="tutorial-continue"]').click(); await ready();

  if (depthInput && !report.campaignDepth?.completed) {
    report.campaignDepth ||= {completed:false,campaignProgress:false,directSteps:0,input:depthInput.provenance,orders:[]};
    for (const order of DEPTH_ORDERS) {
      if (report.campaignDepth.orders.some(o=>o.name===order.name&&o.passed)) continue;
      await load('geological'); await select(order.theaterId); const reviewed=await review(order);
      if (order.name==='bounded-plan') {
        assert.match(await reviewed.preview.innerText(),/Explicit native recipe, no hidden planner/);
        await reveal(reviewed.preview); await reviewed.preview.evaluate(el=>el.scrollIntoView({block:'start'}));
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
        const screenshot='campaign-depth-1440.png';await page.screenshot({path:join(out,screenshot),fullPage:false});
        Object.assign(report.campaignDepth,{screenshot,screenshotSha256:hash(await readFile(join(out,screenshot))),width:1440,execution});
      }
      const expected=restoreGame(structuredClone(reviewed.before));assert.equal(act(expected,order.action,structuredClone(order.payload))?.ok,true);
      await reviewed.button.click();await ready();const after=await saved();
      for(const owner of DEPTH_OWNERS)assert.deepEqual(after[owner],expected[owner],`${order.name}: UI differs from native ${owner}`);
      assert.equal(after.elapsed,reviewed.before.elapsed);assert.equal(after.paused,true);
      await page.reload({waitUntil:'networkidle'});await ready();const reopened=await saved();
      for(const owner of DEPTH_OWNERS)assert.deepEqual(reopened[owner],after[owner],`${order.name}: reload changed ${owner}`);
      report.campaignDepth.orders.push({name:order.name,action:order.action,payload:order.payload,quote:reviewed.quote,passed:true,reloadVerified:true,nativeCommandEquality:true,elapsedUnchanged:true,ownersVerified:DEPTH_OWNERS,beforeSha256:stateHash(reviewed.before),afterSha256:stateHash(after),execution});await persist();
    }
    report.campaignDepth.completed=true;await persist();
  }

  if (!report.checks.some(c => c.name === MIND_CHECKS[0])) {
    await load('supported'); await select(prepared.strainedTheaterId);
    const strained = page.locator('.invasion-neural-support'); await reveal(strained.locator(':scope > summary')); if (!await strained.evaluate(el => el.open)) await strained.locator(':scope > summary').click();
    assert.match(await strained.textContent(), /Shortfall:/); assert.match(await strained.textContent(), /Isolated components neither donate nor consume distant attention/);
    const strainText = await strained.innerText();
    await select(prepared.theaterId); const panel = page.locator('.invasion-neural-support'); if (!await panel.evaluate(el => el.open)) await panel.locator(':scope > summary').click();
    assert.match(await panel.textContent(), /Grown tissue is not new people or human memories/); assert.match(await panel.textContent(), /Each equivalent needs/);
    const neuralStatus = await panel.locator('.invasion-neural-status').innerText();
    assert.match(neuralStatus, /Enough attention for this workload/);
    assert.equal(await panel.locator('.invasion-neural-preset').count(), 0, 'Sufficient earned component must not recommend a dust/min-one purchase');
    assert.match(await page.locator('.planetary-resources').innerText(), /Local spendable reserve/i);
    assert.match(await page.locator('[data-key="invasion-selected-summary"]').innerText(), /Only this front/);
    const operationsGeometry = await page.locator('.invasion-workspace').evaluate(el => ({workspaceWidth: el.getBoundingClientRect().width, ordersWidth: el.querySelector('.invasion-orders').getBoundingClientRect().width}));
    assert(operationsGeometry.workspaceWidth > 850 && operationsGeometry.ordersWidth > operationsGeometry.workspaceWidth * .9, 'Desktop Operations must use the full available workspace');
    await capture(MIND_CHECKS[0], panel, {holderId: prepared.theaterId, actualUsefulEquivalents: prepared.support.usefulHumanEquivalentMinds, strainedTheaterId: prepared.strainedTheaterId, strainText, newRetentionExecuted: false, interfaceReview: {release: build.release, neuralStatus, sufficientComponentRecommendations: 0, selectedLocalResourceScope: true, operationsGeometry}});
  }
  for (const name of MIND_ORDERS.slice(0, 5)) {
    const order = prepared.orders.find(o => o.name === name);
    if (report.orders.some(o => o.name === name && o.passed) && (name !== 'route' || report.checks.some(c => c.name === MIND_CHECKS[1]))) continue;
    await load(order.snapshot); await select(order.theaterId); const reviewed = await review(order);
    if (name === 'support' || name === 'cortex') {
      assert.match(await reviewed.preview.innerText(), /shared work-kg/); assert.match(await reviewed.preview.innerText(), /biological development/); assert.match(await reviewed.preview.innerText(), /Marginal gain:/);
    }
    if (name === 'route') {
      assert.match(await reviewed.preview.textContent(), /Transport time and bottleneck/);
      const headline = await reviewed.preview.locator('.invasion-quote-headline').first().innerText();
      assert.match(headline, /1 kt.*Indian Ocean.*8.72 t.*departure fuel.*ETA.*route open/);
      assert.equal(await reviewed.preview.locator('[data-key="invasion-quote-account"]').evaluate(el => el.open), false);
      const quoteGeometry = await reviewed.preview.evaluate(el => ({actions: el.querySelector('.invasion-quote-actions').getBoundingClientRect().top, accounting: el.querySelector('[data-key="invasion-quote-account"]').getBoundingClientRect().top}));
      assert(quoteGeometry.actions < quoteGeometry.accounting, 'Paid action and its headline precede expandable accounting');
      await capture(MIND_CHECKS[1], reviewed.preview, {quote: reviewed.quote, futurePolicyOrders: ['food-policy', 'retention-policy'], actualRetentionExecuted: false, noArrivalOnCommit: true, interfaceReview: {release: build.release, headline, quoteGeometry, accountingInitiallyCollapsed: true}});
    }
    await commit(order, reviewed);
  }

  const hunt = prepared.orders.find(o => o.name === 'hunt');
  if (!report.orders.some(o => o.name === 'hunt' && o.passed) || !report.checks.some(c => c.name === MIND_CHECKS[2]) || !report.fleet?.checked) {
    await load('earth'); await select(hunt.theaterId);
    const earth = page.locator('.planetary-awakening'); assert.equal(await earth.locator('[data-awakening-organ]').count(), prepared.views.earth.awakening.stages.flatMap(s => s.components.filter(c => c.livingKg > 0)).length);
    assert.match(await earth.innerText(), /One finite source:/); assert.match(await earth.innerText(), /Carbon is not food/); assert.match(await earth.locator('.awakening-hunt-account').innerText(), /Proof of reach, not profitable feeding/);
    if (!report.fleet?.checked) {
      const state = await saved(), fleet = inspectMindFleet({milestoneAt: state.planetaryInvasion.fleetMilestoneAt, ending: state.ending, elapsed: state.elapsed});
      assert.deepEqual(fleet, prepared.fleet, 'Inspect only the actual imported optional milestone; no fleet readiness or purchase is required');
      report.fleet = {...fleet, checked: true, execution}; await persist();
    }
    const reviewed = await review(hunt); assert.match(await reviewed.preview.innerText(), /Exclusive hunting commitment:/); assert.match(await reviewed.preview.innerText(), /return/);
    await capture(MIND_CHECKS[2], earth, {sourceBackedOrgans: true, nativeMineralKg: prepared.views.earth.awakening.mineralScaffoldKg, nativeWaterKg: prepared.views.earth.awakening.structuralWaterKg, target: prepared.views.earth.awakening.hunt.target, huntQuote: reviewed.quote, statusAtCapture: 'earned-pre-first-hunt', prospectiveQuoteIsNotEarnedCompletion: true});
    await commit(hunt, reviewed);
    report.huntStatus = {actualUiCommit: true, status: 'reaching', completed: false, noNativeSteps: true, returnedHuntOnlyProvenBySeparateEarnedTerminal: true}; await persist();
  }

  // Existing app diagnostics measure trusted input while paused. They are not
  // the throughput window and do not constitute a statistical latency pass.
  if (!report.inputResponse?.completed) {
    await load('supported'); await select(prepared.theaterId); const before = await saved();
    const timingBefore = await page.evaluate(() => window.longHungerPerformance.read());
    await openSettings(); const diagnostics = page.locator('[data-ui="measure-response"]'); await reveal(diagnostics);
    report.inputResponse = {started: true, completed: false, execution}; await persist();
    await diagnostics.click(); await page.getByRole('button', {name: 'Close settings', exact: true}).click();
    for (const tab of ['body', 'operations']) {await page.locator(`.navigation [data-tab="${tab}"]`).click(); await ready();}
    for (const speed of [3, 10]) {await page.locator(`.time-controls [data-action="speed"][data-value="${speed}"]`).click(); await ready();}
    await page.waitForTimeout(10000); await openSettings(); await reveal(page.locator('#ui-response-report'));
    const text = await page.locator('#ui-response-report').innerText(); assert.match(text, /^Capture complete:/); assert.match(text, /Page body:/); assert.match(text, /Page operations:/);
    const after = await saved(); assert.equal(after.elapsed, before.elapsed); assert.equal(after.paused, true);
    const timings = await page.evaluate(() => window.longHungerPerformance.read());
    let overlap = Math.min(timingBefore.length, timings.length);
    while (overlap && JSON.stringify(timingBefore.slice(-overlap)) !== JSON.stringify(timings.slice(0, overlap))) overlap--;
    const newTimings = timings.slice(overlap), worker = newTimings.filter(t => ['projection-roundtrip', 'worker-projection'].includes(t.phase));
    assert(worker.some(t => t.phase === 'projection-roundtrip')); assert(worker.some(t => t.phase === 'worker-projection'));
    report.inputResponse = {started: true, completed: true, requestedSeconds: 10, elapsedUnchanged: true, reportText: text, workerTimings: worker, internalTimingsAreNotInputLatency: true, statisticalResponsivenessPass: false, timingRingOverlap: overlap, execution}; await persist();
    await page.getByRole('button', {name: 'Close settings', exact: true}).click(); await ready();
  }
  if (!report.speedSample?.completed) {
    await load('supported'); await select(prepared.theaterId);
    await page.locator('.time-controls [data-action="speed"][data-value="10"]').click(); await ready();
    // Speed controls save after paint; readiness alone does not acknowledge persistence.
    await page.waitForFunction(() => {const state = JSON.parse(localStorage.getItem('the-long-hunger:v1')); return state?.speed === 10 && state?.paused === true;});
    const before = await saved(); assert.equal(before.speed, 10); assert.equal(before.paused, true);
    report.speedSample = {started: true, completed: false, execution}; await persist();
    await page.locator('.time-controls [data-action="pause"]').click(); const start = await page.evaluate(() => performance.now());
    // No projection polling, getView, direct simulation calls or UI input here.
    await page.waitForTimeout(10000);
    const observed = await saved();
    if (!observed.paused && !observed.event && !observed.ending && !observed.lifeStory?.pending) {await page.locator('.time-controls [data-action="pause"]').click(); await ready();}
    const end = await page.evaluate(() => performance.now()), after = await saved(), wallSeconds = (end - start) / 1000, nativeSeconds = after.elapsed - before.elapsed;
    report.speedSample = {started: true, completed: true, requestedSpeed: 10, observationSeconds: 10, wallSeconds, nativeSeconds, measuredNativePerWallSecond: nativeSeconds / wallSeconds, interrupted: !!(observed.paused || after.event || after.ending || after.lifeStory?.pending), directSteps: 0, projectionPolls: 0, inputLatencyClaim: false, definition: 'One actual native-elapsed / wall-clock observation. Final pause acknowledgement is included; selected 10× is not asserted to mean achieved 10×.', execution}; await persist();
    assert(nativeSeconds > 0 && wallSeconds >= 10, 'The single timing observation did not advance; report it honestly, do not repeat automatically');
  }

  if (!report.terminal?.completed || !report.checks.some(c => c.name === MIND_CHECKS[3])) {
    await load('terminal'); const imported = await saved();
    await page.reload({waitUntil: 'networkidle'}); await ready(true); const reopened = await saved();
    for (const key of MIND_OWNERS) assert.deepEqual(reopened[key], imported[key], `Terminal reload changed ${key}`);
    const account = page.locator('#planetary-organism-ending'); assert.match(await account.innerText(), /Earth is the body/); assert.match(await account.innerText(), /Useful supplied cognition/); assert.match(await account.innerText(), /The first hunt returned/); assert.match(await account.locator('.awakening-hunt-account').innerText(), /Proof of reach, not profitable feeding/); assert.match(await account.locator('.awakening-hunt-account').innerText(), /Committed fuel is not the same as fuel burned/);
    await capture(MIND_CHECKS[3], account, {endingKind: reopened.ending.kind, account: reopened.ending.planetary, actualEarnedInput: inputs.provenance.terminal.stateSha256});
    const geometry = await account.evaluate(el => {const figure = el.querySelector('.awakening-body'), heading = el.querySelector('h3'); return {figureBottom: figure.getBoundingClientRect().bottom, headingTop: heading.getBoundingClientRect().top, figurePosition: getComputedStyle(figure).position};});
    assert.equal(geometry.figurePosition, 'static'); assert(geometry.figureBottom <= geometry.headingTop, 'Ending artwork/caption must not overlap its account heading');
    const download = page.waitForEvent('download'); await page.locator('[role="dialog"] [data-ui="export"]').click();
    const exportedPath = join(out, 'terminal-export.json'); await (await download).saveAs(exportedPath);
    const exported = JSON.parse(await readFile(exportedPath, 'utf8')); for (const key of MIND_OWNERS) assert.deepEqual(exported[key], imported[key], `Actual terminal export changed ${key}`);
    const roundtrip = currentSaveRoundtrip(exported, 'actual terminal UI export');
    report.terminal = {completed: true, actualEarnedInput: true, syntheticFinishAction: false, browserReloadVerified: true, actualUiExportVerified: true, endingKind: exported.ending.kind, account: exported.ending.planetary, returnedHunt: prepared.terminalHunt, ...(cloudLocal ? {exportFileSha256: hash(await readFile(exportedPath))} : {}), ...roundtrip, execution}; await persist();
  }
  assert.deepEqual(report.errors, []); assert.deepEqual(report.checks.map(c => c.name).sort(), [...MIND_CHECKS].sort());
  assert.deepEqual(report.orders.filter(o => o.passed).map(o => o.name).sort(), [...MIND_ORDERS].sort());
  assert(report.fleet.checked && report.fleet.actionExecuted === false && report.terminal.completed && report.inputResponse.completed && report.speedSample.completed);
  assert(report.speedSample.nativeSeconds > 0 && report.speedSample.wallSeconds >= 10, 'An interrupted zero-progress observation is not a passing timing result, and is not silently repeated');
  if (cloudLocal) {
    assert.deepEqual(await mindBuildIdentity({cloudOrigin}), build, 'Source, assets and recipe must remain frozen throughout cloud QA');
    const currentInputs = await loadMindInputs({inputs: option('inputs')});
    assert.deepEqual(currentInputs.selectionIdentity, inputs.selectionIdentity); assert.deepEqual(currentInputs.provenance, inputs.provenance, 'Earned inputs must remain unchanged throughout cloud QA');
  }
  report.passed = true;
} catch (error) {
  report.failure = {message: error.message, stack: error.stack};
  if (page) await page.screenshot({path: join(out, 'failure.png'), fullPage: false}).catch(() => {});
  throw error;
} finally {await persist(); await browser?.close(); server?.kill();}
