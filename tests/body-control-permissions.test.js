import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { act, createGame, getView, ORGANS, quoteDistributedBody, restoreGame, step } from '../src/engine.js';
import { territorialAccess } from '../src/governance.js';
import { civicPowersRequestAccess } from '../src/civic-powers.js';
import { distributedBodyOperatingCount } from '../src/distributed-body.js';
import { distributedOrganControls } from '../src/distributed-body-ui.js';
import { physicalScaleView } from '../src/physical-scale.js';

const at = (s, id) => s.sites.find(t => t.id === id);
const call = (s, a, p) => { const r = act(s, a, p); assert.equal(r.ok, true, r.message); return r; };
const near = (a, b) => assert(Math.abs(a - b) < 1e-6, `${a} differs from ${b}`);
function earned() {
  return restoreGame(JSON.parse(gunzipSync(Buffer.from(readFileSync(new URL('./fixtures/earned-v029-revoked-body-access.json.gz.b64', import.meta.url), 'utf8'), 'base64'))));
}

test('earned revoked access allows paid safe sleep of own tissue, never grants new growth or waking', () => {
  const s = earned(), t = at(s, 'metropolis'), p = { siteId: t.id, organId: 'feeder', amount: 5 };
  assert.equal(s.elapsed, 15140); assert.equal(t.owner, 'cities'); assert.equal(t.administration, 'negotiated');
  assert.equal(territorialAccess(s, t), null); assert.equal(s.campaign.factions.cities.treaty, false);
  assert.equal(t.organs.feeder, 6); assert.equal(s.forces.occupations.some(o => o.siteId === t.id), false);
  const before = structuredClone(s), q = quoteDistributedBody(s, 'body-sleep', p);
  assert(q.ok, q.message); assert.equal(q.cost, 5); assert(q.impact.before.gather > q.impact.before.regen);
  assert(q.impact.after.gather < q.impact.after.regen); assert.equal(q.impact.after.service, q.impact.before.service);
  assert.equal(q.impact.after.maintenanceFactor, q.impact.before.maintenanceFactor); assert.deepEqual(s, before);
  const grow = act(s, 'build', { siteId: t.id, id: 'feeder' });
  assert.equal(grow.ok, false); assert.match(grow.message, /local access agreement/); assert.deepEqual(s, before);
  s.selectedSite = t.id; // Ordinary UI navigation changes only the selected place.
  const selected = structuredClone(s), v = getView(s, { includePlanning: false });
  assert.equal(v.distributedBody.controlled, true);
  assert.match(v.organs.find(o => o.id === 'feeder').disabledReason, /local access agreement/);
  assert.match(distributedOrganControls(s, v, 'feeder'), /data-body-review="body-sleep"/); assert.deepEqual(s, selected);
  const mass = physicalScaleView(s).livingMassKg, stock = t.biomass, capital = structuredClone(t.organCosts), population = t.population;
  call(s, 'body-sleep', p);
  near(stock - t.biomass, 5); assert.equal(t.organs.feeder, 6); assert.equal(distributedBodyOperatingCount(s, t, 'feeder'), 1);
  assert.deepEqual(t.organCosts, capital); assert.equal(t.population, population); near(physicalScaleView(s).livingMassKg, mass);
  assert.deepEqual(restoreGame(structuredClone(s)).distributedBody, s.distributedBody);
  const sleeping = structuredClone(s), wake = act(s, 'body-wake', { siteId: t.id, organId: 'feeder', amount: 1 });
  assert.equal(wake.ok, false); assert.match(wake.message, /actual access/); assert.deepEqual(s, sleeping);
});

// The appropriation is paid native work; the starting military/body fixture is prepared.
test('an actual occupied footprint retains physical building authority without inventing civic consent', async () => {
  const { preparedCoexistenceOccupation, advanceCoexistence } = await import('./helpers/coexistence-fixtures.js');
  const s = preparedCoexistenceOccupation(), t = at(s, 'quarry');
  assert.equal(t.owner, 'cities'); assert.equal(t.administration, 'rule'); assert.equal(territorialAccess(s, t), null);
  assert(s.forces.occupations.some(o => o.siteId === t.id && o.actorId === 'player'));
  call(s, 'reabsorb', { siteId: t.id, id: 'feeder' }); advanceCoexistence(s, 16);
  call(s, 'build', { siteId: t.id, id: 'feeder' });
  const j = s.projects.at(-1); assert(getView(s, { includePlanning: false }).projectRates[j.id].rate > 0);
  assert.deepEqual(restoreGame(structuredClone(s)).projects, s.projects);
});

test('earned repaired access permits ordinary paid growth; later withdrawal suspends without removing its escrow or anatomy', () => {
  const s = earned(), t = at(s, 'metropolis');
  call(s, 'agreement-compensate', { id: 'agreement-2' }); assert(territorialAccess(s, t));
  const stock = t.biomass, capital = structuredClone(t.organCosts);
  call(s, 'build', { siteId: t.id, id: 'feeder' });
  const j = s.projects.find(j => j.siteId === t.id && j.kind === 'build' && j.target === 'feeder');
  near(stock - t.biomass, j.cost); assert.equal(j.cost, 69);
  call(s, 'agreement-terminate', { id: 'agreement-2' });
  const before = structuredClone(s), v = getView(s, { includePlanning: false });
  assert.equal(v.projectRates[j.id].rate, 0); assert.match(v.projectRates[j.id].reason, /local access agreement/); assert.deepEqual(s, before);
  s.paused = false; step(s, .25); assert.equal(j.progress, 0); assert(s.projects.includes(j)); assert.equal(j.cost, 69);
  assert.deepEqual(t.organCosts, capital); assert.deepEqual(restoreGame(structuredClone(s)).projects, s.projects);
});

test('existing bounded civic service foothold still permits support anatomy but not extraction anatomy', () => {
  const s = earned(), t = at(s, 'metropolis');
  assert.equal(civicPowersRequestAccess(s, 'cities', { siteId: t.id }).status, 'provisional');
  assert.equal(territorialAccess(s, t), null);
  const before = structuredClone(s), refused = act(s, 'build', { siteId: t.id, id: 'feeder' });
  assert.equal(refused.ok, false); assert.match(refused.message, /provisional service foothold/); assert.deepEqual(s, before);
  call(s, 'build', { siteId: t.id, id: 'collector' });
  const j = s.projects.at(-1), v = getView(s, { includePlanning: false });
  assert.equal(j.target, 'collector'); assert(v.projectRates[j.id].rate > 0);
  assert.deepEqual(restoreGame(structuredClone(s)).projects, s.projects);
});

// Explicit prepared anatomy isolates command boundaries; this is not earned progression.
test('safe sleep never bypasses isolated command, another mind, or resident life support', () => {
  const prepared = () => {
    const s = createGame('hollow', { initializeMicrobial: false }); s.campaign.act = 2; s.discoveries.push('rooting'); s.event = null;
    for (const id of ['hollow', 'marsh']) {
      const t = at(s, id); Object.assign(t, { owned: true, discovered: true, biomass: 500, reserve: 40, baseEnergy: 30 });
      for (const [organId, count] of Object.entries({ cortex: 1, feeder: 1, nursery: 1 })) {
        t.organs[organId] = count; t.organCosts[organId] = [ORGANS.find(o => o.id === organId).cost];
      }
    }
    return s;
  };
  const isolated = prepared(); call(isolated, 'mind-isolate', { siteId: 'marsh' });
  const before = structuredClone(isolated), denied = act(isolated, 'body-sleep', { siteId: 'marsh', organId: 'feeder' });
  assert.equal(denied.ok, false); assert.match(denied.message, /isolated/); assert.deepEqual(isolated, before);
  const foreign = prepared(); at(foreign, 'marsh').owner = 'sibling';
  assert.match(quoteDistributedBody(foreign, 'body-sleep', { siteId: 'marsh', organId: 'feeder' }).reason, /Another mind/);
  for (const organId of ['cortex', 'nursery']) {
    const s = prepared(); at(s, 'marsh').owner = 'cities';
    s.hungerIncorporation.batches.push({ siteId: 'marsh', status: 'supported', count: 1 });
    const old = structuredClone(s), q = quoteDistributedBody(s, 'body-sleep', { siteId: 'marsh', organId });
    assert.equal(q.ok, false); assert.match(q.reason, /residents|resettle/); assert.deepEqual(s, old);
  }
});
