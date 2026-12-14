import assert from 'node:assert/strict';

// One action-only continuation shared by release and pacing drivers. No fixture
// material, provenance, ownership, or observation is inserted into the save.
export function advanceHostMigration(state, { attempt, ensure, sourceId = 'cinderbelt', targetId = 'pelagos' }) {
  const source = state.sites.find(s => s.id === sourceId), target = state.sites.find(s => s.id === targetId);
  const vessel = state.fleet.vessels.find(v => v.id === state.fleet.selectedVesselId), ark = vessel.body;
  assert.ok(source.owned && source.population === 0 && source.industry === 0, 'the Host source must remain genuinely uninhabited');
  assert.equal(vessel.controllerId, 'player');
  const depleted = (state.mobility.stripped[sourceId]?.consumed || 0) >= 600;
  if (!depleted) {
    // Load ordinary passage fuel before harvesting. FIFO passage and founding
    // then consume that paid fuel rather than the finite migration cargo.
    if (ark.location === sourceId && !ark.voyage && ark.biomass < 500) {
      attempt('fleet-load', { vesselId: vessel.id, amount: 500 - ark.biomass, reserve: 120 });
      if (ark.biomass < 500) return false;
    }
    if (!ensure('mineral_metabolism')) return false;
    if (state.campaign.policies.feed !== 'consume') attempt('policy-feed', { id: 'consume' });
    if (!state.mobility.jobs.some(j => j.kind === 'strip' && j.siteId === sourceId)) attempt('mobility-strip', { siteId: sourceId });
    return false;
  }
  // Consumption is deliberate and located; resume ordinary ecological upkeep
  // before evaluating the destination's independent operating proof.
  if (state.campaign.policies.feed !== 'cultivate') attempt('policy-feed', { id: 'cultivate' });
  if (ark.voyage) return false;
  if (ark.location === sourceId) {
    // Keep the old ordinary fuel first. Loading takes actual certified harvest
    // before ordinary shore stock; passage consumes the older fuel first.
    const needed = 4000 - ark.biomass, available = Math.max(0, source.biomass - 500);
    const certified = (state.fleet.harvestReserves[sourceId]?.lots || []).reduce((n, l) => n + l.amount, 0);
    // Secure the certificate promptly, then batch ordinary provision instead
    // of issuing a tiny transfer for every second of fresh production.
    if (needed > 0 && available > 0 && (certified > 0 || available >= Math.min(needed, 200))) {
      attempt('fleet-load', { vesselId: vessel.id, amount: Math.min(needed, available), reserve: 500 });
    }
    if (ark.biomass >= 4000) attempt('fleet-voyage', { vesselId: vessel.id, targetId });
    return false;
  }
  if (ark.location !== targetId || !target.owned) return false;
  const delivered = state.configurations.hostDeliveries.filter(r => r.sourceId === sourceId && r.targetId === targetId).reduce((n, r) => n + r.amount, 0);
  if (delivered < 300) {
    attempt('fleet-unload', { vesselId: vessel.id, amount: 2200, reserve: 1000 });
    return false;
  }
  return true;
}
