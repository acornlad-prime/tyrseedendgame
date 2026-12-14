import test from 'node:test';
import assert from 'node:assert/strict';
import { formatMass, formatMassRate, formatLength, compactDiameter, massText, physicalScaleView } from '../src/physical-scale.js';
import { massMarkup, physicalScalePanel } from '../src/physical-scale-ui.js';

const site = (id, biomass = 0, organCosts = {}) => ({ id, owned: true, health: 1, ruined: false, biomass, organCosts, organs: {}, infrastructureCost: 0, areaKm2: 2 });
const state = () => ({ sites: [site('hollow', 1.2e-11)], origins: { id: 'hollow' }, microbialOrigin: { seedLivingMassKg: 1e-14, investedLivingMassKg: 0, jobs: [] }, campaign: { daughters: [] }, projects: [] });

test('fixed kilograms display correctly from picograms to tonnes without touching amounts', () => {
  const cases = [[1e-14, '10 pg'], [1.2e-11, '12 ng'], [5e-8, '50 µg'], [1e-6, '1 mg'], [.001, '1 g'], [1, '1 kg'], [6000, '6 t']];
  for (const [value, expected] of cases) assert.equal(formatMass(value), expected);
  assert.equal(formatMass(.9999), '1 kg');
  assert.equal(formatMass(0), '0 kg');
  assert.equal(formatMass(NaN), '—');
  assert.equal(formatMass(Infinity), '—');
  assert.equal(formatMassRate(-.000002), '−2 mg/s');
  assert.equal(formatMassRate(1.2e-11, { signed: true }), '+12 ng/s');
  assert.equal(formatMass(1e-18), '0.001 pg');
});

test('size depends only on actual tissue, never stored food or territorial area', () => {
  const s = state(), before = structuredClone(s), view = physicalScaleView(s);
  assert.equal(view.livingMassKg, 1e-14); assert.equal(view.storedFoodKg, 1.2e-11);
  assert.equal(view.sizeName, 'Microscopic colony');
  assert.equal(formatLength(view.diameterMetres), '2.7 µm');
  s.sites[0].biomass = 6000; s.sites[0].areaKm2 = 20000;
  assert.equal(physicalScaleView(s).diameterMetres, view.diameterMetres);
  assert.ok(Math.abs(compactDiameter(1) - .12407009818) < 1e-10);
  physicalScaleView(before); assert.deepEqual(before, state());
});

test('growth moves food into completed tissue and keeps unfinished structure separate', () => {
  const s = state(); s.sites[0].biomass = 2;
  s.microbialOrigin.investedLivingMassKg = .5;
  s.microbialOrigin.jobs.push({ cost: 1, status: 'building', progress: 4, duration: 10 });
  s.projects.push({ kind: 'build', siteId: 'hollow', cost: 18, duration: 14, progress: 7 }, { kind: 'research', siteId: 'hollow', cost: 40, duration: 20, progress: 10 });
  let v = physicalScaleView(s);
  assert.equal(v.livingMassKg, .5 + 1e-14); assert.equal(v.constructionMassKg, 19); assert.equal(v.workReserveKg, 20);
  s.microbialOrigin.jobs[0].status = 'completed'; s.microbialOrigin.investedLivingMassKg += 1;
  s.projects.shift(); s.sites[0].organCosts.feeder = [18];
  v = physicalScaleView(s); assert.equal(v.livingMassKg, 19.5 + 1e-14); assert.equal(v.constructionMassKg, 0);
});

test('old saves keep all banks and recorded paid mass with no fictitious opening baseline', () => {
  const s = state(); delete s.microbialOrigin;
  s.sites[0].biomass = 12; s.sites[0].organCosts = { feeder: [18, 23] }; s.sites[0].infrastructureCost = 100;
  s.sites[0].structures = [{ cost: 100 }];
  const original = JSON.stringify(s), v = physicalScaleView(s);
  assert.equal(v.availableFoodKg, 12); assert.equal(v.livingMassKg, 141); assert.equal(v.historicalBaselineKnown, false);
  assert.equal(JSON.stringify(s), original);
});

test('fleet aliases, packed cargo, force reservations and manifests never duplicate tissue', () => {
  const s = state(); delete s.microbialOrigin;
  const vessel = { built: true, capital: 2200, biomass: 40 };
  s.fleet = { vessels: [{ id: 'vessel-1', ownerId: 'player', controllerId: 'player', body: vessel, lostAt: null }], jobs: [] };
  s.late = { ark: vessel };
  s.sites[0].organCosts = { feeder: [18] };
  s.forces = { groups: [{ id: 'g1', actorId: 'player', capital: [70], biomass: 10, adaptation: { investment: 7 }, location: { kind: 'ark', vesselId: 'vessel-1' } }], reservations: [{ initialCapital: 70 }] };
  s.mobility = { cargo: [{ id: 'cargo-1', vesselId: 'vessel-1', capital: 28 }], jobs: [{ kind: 'pack', siteId: 'hollow', vesselId: 'vessel-1', capital: 35, fee: 8, progress: 0, duration: 20 }, { kind: 'unpack', siteId: 'hollow', cargo: { capital: 50 }, fee: 8, progress: 0, duration: 20 }] };
  s.regionalMobility = { jobs: [{ sourceId: 'hollow', targetId: 'marsh', capital: 90, fee: 20, progress: 0, duration: 100 }] };
  s.strategicOperations = { jobs: [{ kind: 'withdrawal', manifest: [{ capital: 90, status: 'moving' }], reserve: 30, delivered: 0, feeEscrow: 0, fee: 0 }] };
  const v = physicalScaleView(s);
  assert.equal(v.livingMassKg, 2200 + 18 + 70 + 28 + 35 + 50 + 90);
  assert.equal(v.carriedFoodKg, 50); assert.equal(v.escrowFoodKg, 30);
  assert.equal(v.workReserveKg, 36);
});

test('another mind’s anatomy, food, vessel and packed organs stay outside your body', () => {
  const s = state(); delete s.microbialOrigin;
  s.sites.push(site('marsh', 200, { heart: [100] }));
  s.campaign.daughters = [{ id: 'daughter-1', status: 'independent', holdings: ['marsh'] }];
  s.fleet = { vessels: [{ id: 'daughter-ship', ownerId: 'daughter-1', controllerId: 'daughter-1', body: { built: true, capital: 2200, biomass: 90 } }] };
  s.mobility = { cargo: [{ vesselId: 'daughter-ship', capital: 28 }] };
  const v = physicalScaleView(s);
  assert.equal(v.livingMassKg, 0); assert.equal(v.storedFoodKg, 1.2e-11); assert.equal(v.territory.rootedSites, 1);
});

test('destroyed or replaced anatomy and cumulative throughput are not living mass', () => {
  const s = state(); delete s.microbialOrigin;
  s.lifeBody = { layouts: [{ siteId: 'hollow', cost: 64, maneuverSpent: 3000 }] };
  s.evolutionBody = { bodies: [{ siteId: 'hollow', status: 'installed', capital: 92 }, { siteId: 'hollow', status: 'replaced', capital: 120 }] };
  s.hungerServices = { jobs: [{ siteId: 'hollow', status: 'suspended', cost: 180, processed: 200000, paidUpkeep: 500 }, { siteId: 'hollow', status: 'lost', cost: 100 }] };
  assert.equal(physicalScaleView(s).livingMassKg, 64 + 92 + 180);
  s.sites[0].ruined = true;
  assert.equal(physicalScaleView(s).livingMassKg, 0);
});

test('real expedition packs and undelivered freight remain held food, not growth or income', () => {
  const s = state(); delete s.microbialOrigin; s.sites[0].biomass = 5;
  s.evolutionExpeditions = { records: [{ status: 'working', supplies: 24, cargo: 10, cost: 120, initialCapital: 70 }, { status: 'completed', supplies: 0, cargo: 0, cargoDelivered: 40 }] };
  s.federation = { records: [{ kind: 'aid', status: 'funding', contributions: [{ actorId: 'player', amount: 80, stock: [50, 30] }, { actorId: 'daughter-1', stock: [80] }] }] };
  const v = physicalScaleView(s); assert.equal(v.storedFoodKg, 5 + 24 + 10 + 80); assert.equal(v.livingMassKg, 0);
});

test('authored mass prose is converted conservatively and existing physical units stay intact', () => {
  assert.equal(massText('Grow · 1,200 biomass. +0.55 biomass / second; 40 bm/s.'), 'Grow · 1.2 t. +550 g/s; 40 kg/s.');
  assert.equal(massText('Keep 18 local biomass and 3 attention; 70-biomass warden.'), 'Keep 18 kg local biomass and 3 attention; 70 kg warden.');
  assert.equal(massText('50 µg, 2 kg, 4 energy, 6000 people, v0.23, 2040'), '50 µg, 2 kg, 4 energy, 6000 people, v0.23, 2040');
  assert.equal(massText('Cost 1.2e-11 biomass'), 'Cost 12 ng');
  assert.equal(massText(massText('18 local biomass')), '18 kg local biomass');
});

test('markup conversion cannot rewrite commands, form values, saved JSON or user input', () => {
  const html = '<button data-cost="6000" title="6000 biomass > 1">6000 biomass</button><input value="6000"><textarea>6000 biomass</textarea><script type="application/json">{"biomass":6000,"text":"6000 biomass"}</script><span>+0.55 bm/s</span>';
  assert.equal(massMarkup(html), '<button data-cost="6000" title="6000 biomass > 1">6 t</button><input value="6000"><textarea>6000 biomass</textarea><script type="application/json">{"biomass":6000,"text":"6000 biomass"}</script><span>+550 g/s</span>');
  assert.equal(massMarkup(massMarkup(html)), massMarkup(html));
});

test('physical panel puts meaningful size and food first with no territorial-size claim', () => {
  const html = physicalScalePanel(state());
  assert.match(html, /Microscopic colony/); assert.match(html, /2.7 µm/); assert.match(html, /10 pg/); assert.match(html, /12 ng/);
  assert.match(html, /Stored food and carried reserves/); assert.match(html, /not its territorial footprint/);
  assert.doesNotMatch(html, /0 biomass|0 bm/);
});

test('marine and continental growth includes actual tissue and remaining escrow exactly once', () => {
  const s = state(); delete s.microbialOrigin; s.sites[0].biomass = 0;
  s.hungerMarine = { structures: [{ status: 'active', cost: 140 }, { status: 'building', cost: 200 }, { status: 'lost', cost: 300 }], passages: [{ status: 'travelling', cargo: 40, fuelRemaining: 5, provision: 0, initialCargo: 80, initialFuel: 30, initialProvision: 20, initialCapital: 70 }, { status: 'landed', cargo: 110, fuelRemaining: 0, provision: 0 }, { status: 'completed', cargo: 0, fuelRemaining: 0, provision: 0 }] };
  s.forces = { groups: [{ actorId: 'player', capital: [70], biomass: 20 }] };
  s.hungerDomains = { domains: { ocean: { frontCapital: 1200, convertedCapital: 800, areaKm2: 1000000 } }, jobs: [{ status: 'working', frontCapital: 1200, remoteFuel: 60, supplies: 10, cargo: 80, seedEstablished: true, seed: 100 }, { status: 'foothold', frontCapital: 0, remoteFuel: 0, supplies: 12, cargo: 0, seedEstablished: false, seed: 100 }, { status: 'lost', frontCapital: 5000, remoteFuel: 500, supplies: 12, cargo: 300 }] };
  const v = physicalScaleView(s);
  assert.equal(v.livingMassKg, 140 + 70 + 1200);
  assert.equal(v.constructionMassKg, 200 + 100);
  assert.equal(v.storedFoodKg, 40 + 5 + 20 + 60 + 10 + 80 + 12 + 110);
});

test('withdrawing a local future retires its completed capital and a lost carrier does not erase ashore packing', () => {
  const s = state(); delete s.microbialOrigin;
  s.campaignFrontiers = { records: { future: { status: 'withdrawn' } }, jobs: [{ id: 'frontier-1', siteId: 'hollow', regionId: 'future', status: 'complete', cost: 140 }] };
  s.fleet = { vessels: [{ id: 'vessel-1', ownerId: 'player', controllerId: 'player', lostAt: 20, body: { built: false, capital: 0, biomass: 0 } }] };
  s.mobility = { jobs: [{ kind: 'pack', siteId: 'hollow', vesselId: 'vessel-1', capital: 18, fee: 8, duration: 20, progress: 5 }] };
  assert.equal(physicalScaleView(s).livingMassKg, 18);
});
