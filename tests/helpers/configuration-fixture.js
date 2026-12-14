import assert from 'node:assert/strict';
import { configurationsTick } from '../../src/configurations.js';
import { fleetRecord, currentVessel, VESSEL_ROLES } from '../../src/fleet-state.js';

// Focused fixtures may reconstruct a paid past expedition. This removes finite
// feedstock, records its exact yield, pays the strip fee and every actual map
// passage, and moves the delivered mass out of the source reserve. It does not
// assign a configuration or commissioning proof. Earned journeys never call it.
export function paidHarvestDelivery(state, targetId, { sourceId = 'hollow', amount = 300 } = {}) {
  const source = state.sites.find(s => s.id === sourceId), target = state.sites.find(s => s.id === targetId);
  const vessel = currentVessel(state), role = VESSEL_ROLES[vessel.role];
  assert.ok(vessel.body.built && source.owned && source.population === 0 && source.industry === 0);
  assert.ok(target.owned && source !== target && source.feedstock >= 600 && amount <= 480);
  assert.ok(target.act === 5 && target.health > 0 && !target.ruined && (target.core || target.organs.heart || target.organs.stellar_heart), 'historical Host credit requires a living stellar destination');
  const queue = [[sourceId]], visited = new Set([sourceId]);
  let path;
  while (queue.length && !path) {
    const candidate = queue.shift();
    if (candidate.at(-1) === targetId) { path = candidate; break; }
    for (const next of state.sites.find(s => s.id === candidate.at(-1)).neighbors) {
      if (!visited.has(next)) { visited.add(next); queue.push([...candidate, next]); }
    }
  }
  assert.ok(path, 'historical transport must follow real authored connections');
  const seconds = path.slice(1).reduce((n, id, index) => n + (state.sites.find(s => s.id === id).act === 5 || state.sites.find(s => s.id === path[index]).act === 5 ? 240 : 90), 0);
  const passage = (path.length - 1) * role.passageCost, upkeep = seconds * role.upkeep, fuel = passage + upkeep;
  assert.ok(source.biomass + 480 >= 30 + amount + fuel, 'historical transport spends existing reserves');
  source.feedstock -= 600; source.biomass += 480 - 30 - amount - fuel; target.biomass += amount;
  state.stats.gathered += 480; state.totalGathered += 480; state.stats.spent += 30 + fuel;
  const scar = state.mobility.stripped[sourceId] ||= { consumed: 0, yielded: 0, lostStock: 0 };
  scar.consumed += 600; scar.yielded += 480;
  // The delivery consumes its one-use certificate, while its actual biomass
  // remains ashore. Only the undelivered harvest retains certification.
  state.fleet.harvestReserves ||= {};
  for (const [port, certified] of [[source, 480 - amount], [target, 0]]) {
    const reserve = state.fleet.harvestReserves[port.id] ||= { balance: port.biomass, lots: [] };
    assert.ok(port.biomass >= certified, 'certified material must remain physically present');
    reserve.balance = port.biomass;
    if (certified) reserve.lots.push({ sourceId, amount: certified });
  }
  state.fleet.harvestCredits ||= {};
  state.fleet.harvestCredits[sourceId] = (state.fleet.harvestCredits[sourceId] || 0) + amount;
  state.elapsed = Math.max(state.elapsed, 120 + seconds);
  vessel.totals.loaded += amount + fuel; vessel.totals.unloaded += amount; vessel.totals.delivered += amount; vessel.totals.passageSpent += passage;
  fleetRecord(state, 'loaded', vessel, { siteId: sourceId, amount: amount + fuel });
  fleetRecord(state, 'unloaded', vessel, { siteId: targetId, targetId, amount, detail: { sourceLots: [{ siteId: sourceId, amount, loadedAt: state.elapsed, harvestSourceId: sourceId, harvestedAmount: amount, hostCreditAmount: amount }] } });
  configurationsTick(state, {}, 0);
  state.biomass = state.sites.filter(s => s.owned).reduce((n, s) => n + s.biomass, 0);
}
