import test from 'node:test';
import assert from 'node:assert/strict';
import { act, getView, restoreGame } from '../src/engine.js';
import { anatomyBuildReason } from '../src/anatomy.js';
import { mobileBody, site, command, run, copy, near } from './helpers/mobility-fixture.js';
import { advanceHostMigration } from './helpers/host-player.js';
import { paidHarvestDelivery } from './helpers/configuration-fixture.js';

test('the Host driver strips uninhabited ground, transports real source lots and waits for a different independent home', () => {
  // Only the prepared launch anatomy is a fixture. Depletion, transport,
  // destination anatomy and its entire observation use public paid actions.
  const s = mobileBody(), vesselId = s.fleet.selectedVesselId;
  command(s, 'fleet-load', { vesselId, amount: 5000, reserve: 1000 });
  command(s, 'fleet-voyage', { vesselId, targetId: 'cinderbelt' }); run(s, 240);
  command(s, 'fleet-unload', { vesselId, amount: 4000, reserve: 600 });
  const actions = [], start = s.elapsed;
  const attempt = (action, payload) => {
    const result = act(s, action, payload);
    if (result.ok) actions.push({ action, ...payload });
    return result.ok;
  };
  const ensure = id => { assert.ok(s.discoveries.includes(id)); return true; };
  while (s.elapsed - start < 900 && !advanceHostMigration(s, { attempt, ensure })) run(s, 1);
  assert.equal(s.late.ark.location, 'pelagos');
  assert.ok(s.mobility.stripped.cinderbelt.consumed >= 600);
  assert.equal(site(s, 'cinderbelt').population, 0);
  assert.ok(actions.some(a => a.action === 'mobility-strip' && a.siteId === 'cinderbelt'));
  assert.ok(actions.some(a => a.action === 'fleet-voyage' && a.targetId === 'pelagos'));
  const delivery = s.configurations.hostDeliveries.find(r => r.sourceId === 'cinderbelt' && r.targetId === 'pelagos');
  assert.ok(delivery?.amount >= 300);
  const unloaded = s.fleet.history.find(h => h.kind === 'unloaded' && h.targetId === 'pelagos');
  assert.ok(unloaded.detail.sourceLots.filter(l => l.harvestSourceId === 'cinderbelt').reduce((n, l) => n + l.harvestedAmount, 0) >= 300);
  const credited = unloaded.detail.sourceLots.reduce((n, l) => n + (l.hostCreditAmount || 0), 0);
  assert.ok(credited >= 300);
  near(s.fleet.harvestCredits.cinderbelt, credited);
  assert.deepEqual(s.fleet.harvestReserves.pelagos?.lots || [], [], 'delivered biomass cannot reuse its consumed Host certificate');
  assert.equal(getView(s).configurations.host.qualified, false, 'cargo and a fresh landing are not independent operation');
  for (const id of ['reef', 'solar', 'senses', 'cortex', 'nursery']) {
    while (anatomyBuildReason(s, site(s, 'pelagos'), id)) {
      command(s, 'build', { id: 'conduit', siteId: 'pelagos' });
      while (s.projects.some(p => p.kind === 'build' && p.target === 'conduit' && p.siteId === 'pelagos')) run(s, 1);
    }
    command(s, 'build', { id, siteId: 'pelagos' });
    while (s.projects.some(p => p.kind === 'build' && p.target === id && p.siteId === 'pelagos')) run(s, 1);
  }
  run(s, 240);
  assert.equal(getView(s).configurations.host.qualified, true);
  assert.ok(s.late.commissioning.records.pelagos.qualifiedAt !== null);
  assert.ok(s.late.ark.biomass >= 1000, 'cargo delivery preserves independent inheritance provisions');
  assert.deepEqual(restoreGame(copy(s)), s);
});

test('historical finale fixtures conserve depleted yield and pay transport without assigning an independent proof', () => {
  const s = mobileBody();
  command(s, 'fleet-load', { vesselId: s.fleet.selectedVesselId, amount: 1000, reserve: 1000 });
  command(s, 'fleet-voyage', { vesselId: s.fleet.selectedVesselId, targetId: 'cinderbelt' });
  run(s, 240); // The arrival story pays the actual 200-biomass founding.
  const source = site(s, 'hollow'), target = site(s, 'cinderbelt');
  const before = { feedstock: source.feedstock, mass: source.biomass + target.biomass, gathered: s.totalGathered, spent: s.stats.spent };
  paidHarvestDelivery(s, target.id);
  near(before.feedstock - source.feedstock, 600);
  near(s.totalGathered - before.gathered, 480);
  near(source.biomass + target.biomass - before.mass, 480 - (s.stats.spent - before.spent));
  near(s.fleet.harvestCredits.hollow, 300);
  near(s.fleet.harvestReserves.hollow.lots.reduce((n, l) => n + l.amount, 0), 180);
  assert.deepEqual(s.fleet.harvestReserves.cinderbelt.lots, []);
  assert.equal(s.late.commissioning.records.cinderbelt, undefined);
  assert.equal(getView(s).configurations.host.qualified, false);
  assert.deepEqual(restoreGame(copy(s)), s);
});
