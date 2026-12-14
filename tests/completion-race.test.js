import test from 'node:test';
import { step } from './helpers/story-driver.js';
import { createAccessAgreement } from '../src/governance.js';
import assert from 'node:assert/strict';
import { createGame, act, getView, restoreGame, ORGANS } from '../src/engine.js';

const site = (s, id = 'hollow') => s.sites.find(x => x.id === id);
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, `${a} versus ${b}`);
const run = (s, seconds) => { for (let t = 0; t < seconds; t += .25) step(s, .25); };
function command(s, action, payload = {}) {
  const result = act(s, action, payload);
  assert.equal(result.ok, true, `${action}: ${result.message}`);
}
function readyCityResponse() {
  const s = createGame();
  s.campaign.act = 3; s.campaign.path = 'partnership'; s.elapsed = 60;
  s.actors.directorate.defeated = true;
  s.flags = { encounter: true, echo: true, pactOffered: true };
  s.discoveries = ['rooting', 'language', 'canopy'];
  createAccessAgreement(s, 'cities');
  createAccessAgreement(s, 'renewal');
  for (const faction of Object.values(s.campaign.factions)) faction.cooldown = 10000;
  site(s).biomass = 5000;
  for (const [id, count] of Object.entries({ cortex: 2, collector: 2 })) {
    const definition = ORGANS.find(x => x.id === id);
    site(s).organs[id] = count;
    site(s).organCosts[id] = Array.from({ length: count }, (_, index) => Math.ceil(definition.cost * 1.25 ** index));
    s.organs[id] = count;
  }
  for (const id of ['marsh', 'reservoir', 'city', 'coast', 'floodplain', 'granary']) Object.assign(site(s, id), { owned: true, discovered: true });
  site(s, 'metropolis').discovered = true;
  step(s, .25);
  assert.equal(s.event.id, 'city_crisis');
  command(s, 'choice', { id: 'shelter' });
  return s;
}

test('same-cycle city ownership blocks colonization completion without resetting the acquired body', () => {
  const s = readyCityResponse();
  run(s, 135);
  command(s, 'colonize', { siteId: 'metropolis' });
  const reservation = s.projects.find(p => p.kind === 'colonize');
  run(s, 45);
  assert.equal(s.campaign.city.status, 'sheltered');
  assert.equal(site(s, 'metropolis').owned, true);
  near(site(s, 'metropolis').biomass, 30);
  assert.ok(s.projects.includes(reservation), 'the redundant reservation remains visible and cancellable');
  assert.equal(reservation.progress, reservation.duration);
  assert.match(reservation.blockedReason, /already contains your anatomy/);
  assert.equal(getView(s).projectRates[reservation.id].rate, 0);
  assert.deepEqual(restoreGame(structuredClone(s)), s);

  command(s, 'feed', { siteId: 'metropolis' });
  const cityStock = site(s, 'metropolis').biomass;
  const payment = getView(s).treatyTransfers.filter(t => t.to === 'metropolis').reduce((n, t) => n + t.amount, 0);
  run(s, 1);
  near(site(s, 'metropolis').biomass, cityStock + payment, 'later completion attempts cannot reset the existing reserve or its actual civic payment');
  const stock = site(s).biomass, recovered = s.stats.recovered, spent = s.stats.spent;
  command(s, 'cancel', { id: reservation.id });
  near(site(s).biomass, stock);
  near(s.stats.recovered, recovered);
  near(s.stats.spent, spent);
  assert.equal(s.projects.includes(reservation), false);
  assert.deepEqual(restoreGame(structuredClone(s)), s);
});

test('a city response that preempts partial colonization preserves the exact unspent refund', () => {
  const s = readyCityResponse();
  run(s, 150);
  command(s, 'colonize', { siteId: 'metropolis' });
  const reservation = s.projects.find(p => p.kind === 'colonize');
  run(s, 30.25);
  assert.equal(site(s, 'metropolis').owned, true);
  near(reservation.progress, 30);
  assert.match(reservation.blockedReason, /already contains your anatomy/);
  const refund = reservation.cost * (1 - reservation.progress / reservation.duration);
  const stock = site(s).biomass, recovered = s.stats.recovered, cityStock = site(s, 'metropolis').biomass;
  command(s, 'cancel', { id: reservation.id });
  near(site(s).biomass - stock, refund);
  near(s.stats.recovered - recovered, refund);
  near(site(s, 'metropolis').biomass, cityStock);
  assert.deepEqual(restoreGame(structuredClone(s)), s);
});
