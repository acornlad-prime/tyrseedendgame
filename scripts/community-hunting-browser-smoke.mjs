#!/usr/bin/env node
// Focused CI interface acceptance. Every input below is explicitly AUTHORED.
// Native preparation/response continuation does not turn it into an earned run.
import assert from 'node:assert/strict';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {writeFileSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {restoreGame, getView, act, step} from '../src/engine.js';

const preflightOnly = process.argv.includes('--preflight-only');
assert.ok(process.argv.slice(2).every(arg => arg === '--preflight-only'), 'Unknown argument');
if (!preflightOnly && !process.env.CI) throw Error('Browser launch is CI-only. Use --preflight-only for cloud fixture checks.');
const output = resolve('browser-results/community-hunting');
await mkdir(output, {recursive: true});
const report = {kind: 'authored-interface-acceptance', campaignAcceptance: false, normalSpeedCampaign: false, checks: [], latencies: [], errors: [], gitCommit: process.env.GITHUB_SHA || null};
const sourcePath = 'tests/fixtures/early-organism/earned-hunt-v2-targeted/aftermath.json';
const source = await readFile(sourcePath);
const state = restoreGame(JSON.parse(source));
const body = state.sites.find(site => site.id === state.microbialOrigin.siteId);
const populationBaseline = Object.fromEntries(state.sites.map(site => [site.id, site.population]));
const journal = [], fixtures = {};
state.paused = true;
state.openingGuidance.dismissed = true;
state.lifeStory.pending = null;
state.event = null;
// Minimal authored interface setup: no source census, custody, threat, case,
// search, travel or completed preparation is granted.
body.biomass = 250;
body.organs.senses = 1;
body.organCosts.senses = [18];
state.organs.senses = 1;
state.biomass = state.sites.filter(site => site.owned).reduce((total, site) => total + site.biomass, 0);
const byId = (s, id) => s.communityHunting?.cases.find(item => item.id === id);
const opportunity = s => s.communityHunting?.cases.find(item => !item.external && item.status === 'opportunity');
function command(s, action, payload) {
  const result = act(s, action, payload);
  assert.ok(result?.ok, `${action} ${JSON.stringify(payload)}: ${result?.message || 'rejected'}`);
  journal.push({at: s.elapsed, action, payload: structuredClone(payload)});
}
function until(s, predicate, label, {budget = 600, onTick} = {}) {
  const started = s.elapsed, wall = performance.now();
  try { while (!predicate(s)) {
    assert.ok(!s.event, `${label}: unexpected decision ${s.event?.id}`);
    assert.ok(!s.lifeStory?.pending, `${label}: unexpected life story ${s.lifeStory?.pending?.id}`);
    assert.ok(s.elapsed - started < budget, `${label}: native budget exceeded`);
    assert.ok(performance.now() - wall < 20000, `${label}: compute budget exceeded`);
    s.paused = false;
    const before = s.elapsed;
    step(s, .25);
    assert.ok(s.elapsed > before, `${label}: native simulation stalled`);
    onTick?.(s);
  } } catch(error) { writeFileSync(`${output}/blocked-state.json`,JSON.stringify(s)); writeFileSync(`${output}/blocked-preflight.json`,JSON.stringify({label,message:error.message,elapsed:s.elapsed,scope:'Authored interface continuation; not campaign pacing'},null,2)); throw error; }
  s.paused = true;
  console.log(`${label}: reached at ${s.elapsed} native seconds`);
}
async function snapshot(name, s) {
  const saved = JSON.parse(JSON.stringify(s)); saved.paused = true;
  assert.deepEqual(restoreGame(structuredClone(saved)), saved, `${name}: exact strict native import`);
  assert.ok(getView(saved).communityHunting?.communities.length, `${name}: native community view`);
  fixtures[name] = saved;
  const bytes = JSON.stringify(saved);
  await writeFile(`${output}/authored-${name}.json`, bytes);
  return {name, sha256: createHash('sha256').update(bytes).digest('hex'), elapsed: saved.elapsed};
}
command(state, 'stance', {id: 'conceal'});
until(state, s => !!opportunity(s), 'First recurring opportunity', {budget: 90});
const caseId = opportunity(state).id;
assert.equal(opportunity(state).count, 2, 'Legacy missing visitor should produce a paid buddy response');
assert.deepEqual(Object.fromEntries(state.sites.map(site => [site.id, site.population])), populationBaseline, 'An offered route never creates or removes people');
const checkpoints = [await snapshot('opportunity', state)];
command(state, 'community-hunt', {id: 'observe', caseId});
until(state, s => byId(s, caseId).observed, 'Observe the actual route', {budget: 30});
command(state, 'community-hunt', {id: 'ambush', caseId});
until(state, s => byId(s, caseId).method === 'ambush', 'Paid restraint preparation', {budget: 50});
command(state, 'local-habitat', {kind: 'select', id: 'meltwater'});
command(state, 'stance', {id: 'balanced'});
// Repeated physical cleanup is paid and goes through the native action. It keeps
// this fixture about the new case rather than silently resetting the old one.
until(state, s => s.event?.id === 'community-hunt', 'Prepared contact decision', {budget: 700, onTick(s) {
  const item = byId(s, caseId);
  if (!s.event && item.evidence.feeding + item.evidence.residue > 1.5) command(s, 'community-hunt', {id: 'purge', caseId});
}});
assert.equal(state.event.caseId, caseId);
checkpoints.push(await snapshot('contact', state));
command(state, 'choice', {id: 'capture'});
assert.equal(byId(state, caseId).outcome, 'captured');
assert.equal(state.event, null);
const capturedCount = byId(state, caseId).count, sourceId = byId(state, caseId).communityId;
assert.equal(state.sites.find(site => site.id === sourceId).population, populationBaseline[sourceId] - capturedCount);
command(state, 'stance', {id: 'conceal'});
command(state, 'local-habitat', {kind: 'select', id: 'sediment'});
// Capture leaves physical residue at the body. Pay to clean it before the
// older case reopens; its missing person and response costs are not reset.
command(state, 'community-hunt', {id: 'purge', caseId});
state.paused = true;
checkpoints.push(await snapshot('held', state));
until(state, s => byId(s, caseId).status === 'search', 'Actually funded missing-person search', {budget: 90});
assert.equal(byId(state, caseId).suppliesCommitted, 40);
assert.equal(byId(state, caseId).outcome, 'captured');
checkpoints.push(await snapshot('search', state));
command(state, 'community-hunt', {id: 'process', caseId});
command(state, 'community-hunt', {id: 'purge', caseId});
until(state, s => opportunity(s)?.id && opportunity(s).id !== caseId, 'Next tailored opportunity with old cases intact', {budget: 300});
const repeatedCaseId = opportunity(state).id;
assert.equal(byId(state, caseId).outcome, 'processed');
assert.equal(byId(state, caseId).missing, capturedCount);
assert.ok(state.communityHunting.cases.some(item => item.external && item.missing === 1));
assert.equal(opportunity(state).count, 3, 'Repeated missing people should produce a funded escort');
assert.equal(opportunity(state).protections.escort, true);
assert.equal(state.sites.find(site => site.id === sourceId).population, populationBaseline[sourceId] - capturedCount);
checkpoints.push(await snapshot('repeat', state));
report.provenance = {
  sourcePath, sourceSha256: createHash('sha256').update(source).digest('hex'),
  assistance: ['Authored the original body reserve at 250 kg and one installed sensing organ with its 18 kg cost history.', 'Dismissed automatic opening guidance and cleared pending unrelated dialog state for isolated interface acceptance.'],
  scope: 'Authored interface fixtures, continued through public native actions and quarter-second simulation. No population, custody, threat, case, response budget or completed preparation grants. Not an earned campaign or pacing claim.',
  populationBaseline, caseId, repeatedCaseId, sourceId, capturedCount, checkpoints, journal,
};
await writeFile(`${output}/preflight.json`, JSON.stringify(report, null, 2));
if (preflightOnly) { console.log('Strict authored community-hunting fixture checks passed. No browser launched.'); process.exit(0); }

const manifest = JSON.parse(await readFile('dist/build-manifest.json', 'utf8'));
report.sourceSha256 = manifest.sourceSha256;
report.recipeSha256 = createHash('sha256').update(await readFile(new URL(import.meta.url))).digest('hex');
report.release = manifest.release;
const {chromium} = await import('playwright');
let browser, server, page;
const port = 4194;
const timer = setTimeout(() => { console.error('Community-hunting browser acceptance exceeded 180 seconds'); process.exit(1); }, 180000); timer.unref();
const saved = p => p.evaluate(() => JSON.parse(localStorage.getItem('the-long-hunger:v1')));
async function ready(p, modal = false) {
  await p.locator('#app[aria-busy="false"]').waitFor();
  if (!modal) await p.locator('main.workspace:not([inert])').waitFor();
}
async function importFixture(p, name) {
  await p.getByRole('button', {name: 'Settings and saves', exact: true}).click();
  const chooser = p.waitForEvent('filechooser');
  await p.getByRole('button', {name: 'Import memory', exact: true}).click();
  await (await chooser).setFiles(`${output}/authored-${name}.json`);
  // Wait for the imported state itself, never merely an already-existing panel.
  await p.waitForFunction(expected => {
    const value = JSON.parse(localStorage.getItem('the-long-hunger:v1'));
    return value?.elapsed === expected.elapsed && value?.biomass === expected.biomass && value?.paused === true &&
      JSON.stringify(value?.communityHunting) === JSON.stringify(expected.communityHunting) &&
      JSON.stringify(value?.communityHuntLedger) === JSON.stringify(expected.communityHuntLedger) &&
      JSON.stringify(value?.localHabitat) === JSON.stringify(expected.localHabitat) && value?.event?.caseId === expected.event?.caseId;
  }, fixtures[name]);
  await ready(p, !!fixtures[name].event);
  assert.equal(await p.getByRole('dialog', {name: 'Memory recovery', exact: true}).count(), 0);
  assert.deepEqual(await saved(p), fixtures[name], `${name}: exact imported browser state`);
}
async function pause(p) {
  if (await p.locator('[data-action="pause"]').getAttribute('aria-label') === 'Pause') await p.locator('[data-action="pause"]').click();
  await p.waitForFunction(() => JSON.parse(localStorage.getItem('the-long-hunger:v1'))?.paused === true);
}
async function audit(p, name, width) {
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2), false, `${name}/${width}: horizontal overflow`);
  assert.equal(await p.locator('.community-hunting-panel').evaluate(node => ['sticky', 'fixed'].includes(getComputedStyle(node).position)), false, 'Hunting context is not a sticky block');
  assert.equal(await p.locator('[data-community-detail]').count(), 1);
  await p.screenshot({path: `${output}/${name}-${width}.png`, fullPage: true});
  report.checks.push({name, width});
  assert.deepEqual(report.errors, []);
}
try {
  server = spawn(process.execPath, ['scripts/serve.mjs', '--dist'], {env: {...process.env, PORT: String(port)}, stdio: ['ignore', 'pipe', 'inherit']});
  await new Promise((resolve, reject) => {server.stdout.once('data', resolve); server.once('error', reject);});
  browser = await chromium.launch({headless: true});
  for (const width of [1440, 390]) {
    const context = await browser.newContext({viewport: {width, height: width === 390 ? 844 : 1000}, reducedMotion: 'reduce'});
    page = await context.newPage(); page.setDefaultTimeout(15000);
    page.on('pageerror', error => report.errors.push(error.message));
    await page.goto(`http://127.0.0.1:${port}`, {waitUntil: 'networkidle'});
    await page.locator('[data-ui="begin-life"]').click();
    await page.locator('[data-ui="tutorial-continue"]').waitFor();
    await page.locator('[data-ui="tutorial-continue"]').click();
    await ready(page);
    await importFixture(page, 'opportunity');
    await page.locator('[data-community-opportunity]').waitFor();
    const beforeInspect = await saved(page);
    await page.locator(`[data-community-inspect="${sourceId}"]`).focus();
    await page.locator(`[data-community-inspect="${sourceId}"]`).press('Enter');
    await page.locator('.local-map-inspect[data-local-inspect="meltwater"]').click();
    await page.locator('#local-source-meltwater').waitFor();
    assert.deepEqual(await saved(page), beforeInspect, 'Source/community inspection does not mutate or spend');
    assert.match(await page.locator('.community-hunt-assessment').innerText(), /Threat to this community[\s\S]*Known evidence[\s\S]*Response capacity/);
    const started = performance.now();
    await page.locator(`[data-action="community-hunt"][data-id="observe"][data-case-id="${caseId}"]`).click();
    await page.waitForFunction(id => JSON.parse(localStorage.getItem('the-long-hunger:v1'))?.communityHunting?.cases.find(item => item.id === id)?.preparation?.id === 'observe', caseId);
    report.latencies.push({action: 'native-observation-dispatch', width, actionToSavedStateMs: performance.now() - started});
    const preparing = await saved(page);
    assert.equal(preparing.paused, true);
    assert.equal(byId(preparing, caseId).observed, false);
    await audit(page, 'community-and-preparation', width);
    await page.getByRole('button', {name: 'Settings and saves', exact: true}).click();
    await page.getByRole('dialog', {name: 'Settings', exact: true}).waitFor();
    await page.keyboard.press('Escape'); await ready(page);
    assert.deepEqual(await saved(page), preparing, 'Closing settings preserves paused committed preparation');
    await page.reload({waitUntil: 'networkidle'}); await ready(page);
    assert.deepEqual(await saved(page), preparing, 'Save and reopen preserve the same preparation and old case');
    await audit(page, 'paused-save-reopen', width);

    await importFixture(page, 'contact');
    const dialog = page.getByRole('dialog'); await dialog.waitFor();
    assert.equal((await saved(page)).paused, true);
    assert.equal(await page.locator('[data-action="choice"][data-id="capture"]').isDisabled(), false);
    const frozen = await saved(page);
    await page.keyboard.press('Escape');
    assert.equal(await dialog.count(), 1, 'A pending hunt decision cannot be dismissed to resume hidden time');
    assert.deepEqual(await saved(page), frozen);
    await audit(page, 'native-contact-modal-pauses', width);
    await page.locator('[data-action="choice"][data-id="capture"]').click();
    await page.waitForFunction(id => JSON.parse(localStorage.getItem('the-long-hunger:v1'))?.communityHunting?.cases.find(item => item.id === id)?.outcome === 'captured', caseId);
    await pause(page); await ready(page);
    const held = await saved(page);
    assert.equal(held.sites.find(site => site.id === sourceId).population, populationBaseline[sourceId] - capturedCount);
    assert.equal(held.localHabitat.communityInputKg || 0, 0, 'Capture creates no food');
    assert.equal(byId(held, caseId).missing, capturedCount);
    assert.equal(await page.locator(`[data-action="community-hunt"][data-id="process"][data-case-id="${caseId}"]`).isVisible(), true);
    assert.equal(await page.locator(`[data-action="community-hunt"][data-id="release"][data-case-id="${caseId}"]`).isVisible(), true);
    await audit(page, 'living-group-custody', width);

    for (const outcome of ['process', 'release']) {
      await importFixture(page, 'search');
      const before = await saved(page), search = byId(before, caseId), tick = performance.now();
      await page.locator(`[data-action="community-hunt"][data-id="${outcome}"][data-case-id="${caseId}"]`).click();
      await page.waitForFunction(({id, outcome}) => { const s=JSON.parse(localStorage.getItem('the-long-hunger:v1')); return outcome==='process' ? s?.communityHunting?.cases.find(item=>item.id===id)?.outcome==='processed' : s?.communityHuntLedger?.records.find(item=>item.caseId===id)?.returnJourney?.status==='travelling' || s?.communityHunting?.cases.find(item=>item.id===id)?.outcome==='released'; }, {id:caseId,outcome});
      const after = await saved(page), current = byId(after, caseId);
      report.latencies.push({action: `held-${outcome}`, width, actionToSavedStateMs: performance.now() - tick});
      assert.equal(current.searchRemaining, search.searchRemaining, 'Custody resolution does not restart a funded search');
      assert.equal(current.suppliesCommitted, search.suppliesCommitted);
      if (outcome === 'process') {
        assert.equal(after.localHabitat.communityInputKg - (before.localHabitat.communityInputKg || 0), capturedCount * 45);
        assert.equal(after.biomass, before.biomass, 'Processing enters digestion, not spendable biomass');
        assert.equal(current.missing, capturedCount);
      } else {
        assert.equal(after.localHabitat.communityInputKg || 0, before.localHabitat.communityInputKg || 0);
        const custody=after.communityHuntLedger.records.find(item=>item.caseId===caseId);
        if(custody.returnJourney?.status==='travelling'){
          assert.equal(after.sites.find(site=>site.id===sourceId).population,populationBaseline[sourceId]-capturedCount,'Walking survivors have not teleported home');
          assert.equal(custody.remaining,capturedCount);assert.equal(current.missing,capturedCount);
          assert.ok(custody.returnJourney.path.length>1,'Actual return route retained');
          await page.reload({waitUntil:'networkidle'});await ready(page);assert.deepEqual(await saved(page),after,'Paused living return journey survives reopen');
        }else{assert.equal(custody.state,'released');assert.equal(custody.remaining,0);assert.equal(current.missing,0);assert.ok(current.evidence.witness>0);}
      }
      assert.deepEqual(restoreGame(structuredClone(after)), after);
      await audit(page, `funded-response-${outcome}`, width);
    }

    await importFixture(page, 'repeat');
    assert.equal(await page.locator(`[data-community-opportunity="${repeatedCaseId}"]`).count(), 1);
    assert.match(await page.locator('.community-hunt-opportunity').innerText(), /3 · 2 companions|3[\s\S]*companions/);
    assert.match(await page.locator('.community-hunt-protections').innerText(), /escort/i);
    const older = page.locator('.community-older-cases'); await older.locator('summary').click();
    assert.equal(await older.getAttribute('open'), '');
    const persisted = await saved(page);
    assert.ok(persisted.communityHunting.cases.some(item => item.external && item.missing === 1));
    assert.equal(byId(persisted, caseId).missing, capturedCount);
    await page.locator(`[data-action="community-hunt"][data-id="observe"][data-case-id="${repeatedCaseId}"]`).click();
    await page.waitForFunction(id => JSON.parse(localStorage.getItem('the-long-hunger:v1'))?.communityHunting?.cases.find(item => item.id === id)?.preparation?.id === 'observe', repeatedCaseId);
    assert.equal(await older.getAttribute('open'), '', 'Stable keyed case disclosure survives an action repaint');
    const repeated = await saved(page);
    assert.equal(byId(repeated, caseId).missing, capturedCount);
    assert.deepEqual(restoreGame(structuredClone(repeated)), repeated);
    await audit(page, 'repeated-tailored-route-and-persistent-cases', width);
    await context.close();
  }
  report.passed = true;
} catch (error) {
  report.passed = false; report.failure = {message: error.message, stack: error.stack};
  if (page) {await page.screenshot({path: `${output}/failure.png`, fullPage: true}).catch(() => {}); await writeFile(`${output}/failure-state.json`, JSON.stringify(await saved(page).catch(() => null), null, 2));}
  throw error;
} finally {
  clearTimeout(timer);
  await writeFile(`${output}/result.json`, JSON.stringify(report, null, 2));
  await browser?.close(); server?.kill();
}
