import test from 'node:test';
import assert from 'node:assert/strict';
import { playStellarJourney, resourceInvariants } from './helpers/campaign-player.js';

test('fresh partnership carries earned anatomy to a self-supporting stellar home through real actions and saves', { timeout: 180000 }, t => {
  const journey = playStellarJourney({ withCommissioning: true });
  const { state } = journey;
  assert.equal(state.campaign.path, 'partnership');
  assert.equal(state.campaign.act, 5);
  assert.ok(state.elapsed < 20000, 'action-only journey must remain bounded');
  assert.ok(journey.cargoAtDeparture >= 1000);
  assert.ok(journey.observedContact, 'Mother contact was answered during passage');
  assert.deepEqual(journey.snapshots.map(s => s.label), ['continental','packing','in passage','stellar arrival','transplanted','commissioned']);
  assert.ok(state.sites.find(s => s.id === 'orbital').structures.some(s => s.id === 'orbital_nursery'));
  assert.equal(state.late.ark.location, 'cinderbelt');
  assert.equal(state.late.ark.voyage, null);
  const landing = state.sites.find(s => s.id === 'cinderbelt');
  assert.ok(landing.owned && landing.discovered && landing.organs.heart > 0, 'the landing establishes actual viable anatomy');
  assert.ok(landing.organCosts.heart[0] > 0, 'landed tissue has a material record');
  for (const [id, paid] of Object.entries(journey.carriedAnatomy)) {
    assert.deepEqual(landing.organCosts[id], [paid], `${id} keeps the same investment after physical transport and local transplantation`);
    assert.ok(journey.milestones.some(action => action.action === 'mobility-pack' && action.organId === id));
  }
  assert.equal(Object.keys(journey.carriedAnatomy).length, 4);
  assert.equal(state.mobility.cargo.length, 0); assert.equal(state.mobility.jobs.length, 0);
  const proof = state.late.commissioning.records.cinderbelt;
  assert.ok(proof.progress >= 240 && proof.produced >= 120 && proof.qualifiedAt !== null);
  assert.ok(landing.biomass >= 120);
  const transplantedAt = journey.snapshots.find(snapshot => snapshot.label === 'transplanted').elapsed;
  assert.ok(state.elapsed - transplantedAt >= 239, 'the one-second snapshot can lag installation by at most one second; the recorded proof still requires all 240 seconds');
  assert.ok(state.sites.find(s => s.id === 'hollow').owned, 'Earth and the earliest home persist');
  for (const id of ['city','coast','floodplain','granary','metropolis','meridian','orbital']) {
    assert.ok(state.sites.find(s => s.id === id).owned, `${id} remains part of the real connected route`);
  }
  for (const id of ['cities','renewal','combine','directorate']) assert.ok(state.campaign.factions[id].treaty, `${id} grants continued access`);
  resourceInvariants(state);
  t.diagnostic(`Commissioned Cinder Belt after ${state.elapsed.toFixed(2)} simulated seconds, with ${state.discoveries.length} discoveries, four physically transplanted organs, ${journey.cargoAtDeparture.toFixed(2)} biomass loaded before departure, and ${proof.produced.toFixed(2)} locally produced biomass during qualification. Six native saves restored exactly. Manual feeding is enabled during setup and stops at the destination for qualification; this verifies reachability, not pacing.`);
});
