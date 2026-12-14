import test, {after} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {act, step, restoreGame} from '../src/engine.js';
import {communityHuntAvailable, communityHuntCapture} from '../src/community-hunt-ledger.js';

// These are short actual engine continuations of immutable AUTHORED prepared
// checkpoints. They do not certify earned reachability, pacing or a fresh game.
const records = [];
const plain = s => JSON.parse(JSON.stringify(s));
const hash = x => createHash('sha256').update(typeof x === 'string' || Buffer.isBuffer(x) ? x : JSON.stringify(x)).digest('hex');
const at = (s, id) => s.sites.find(t => t.id === id);
const near = (a, b) => assert.ok(Math.abs(a - b) <= Math.max(1e-8, Math.abs(b) * 1e-10), `${a} != ${b}`);
const exact = s => assert.deepEqual(restoreGame(plain(s)), plain(s));
const command = (s, action, payload = {}) => { const r = act(s, action, payload); assert.ok(r.ok, `${action}: ${r.message}`); return r; };
function advance(s, seconds) {
  assert.ok(Number.isInteger(seconds * 4) && seconds <= 400);
  for (let i = 0; i < seconds * 4; i++) {
    if (s.lifeStory?.pending) command(s, 'life-story-defer');
    assert.equal(s.event, null, 'A real decision stops the bounded continuation');
    assert.equal(s.ending, null);
    if (s.paused) command(s, 'pause');
    const elapsed = s.elapsed; step(s, .25); assert.equal(s.elapsed, elapsed + .25);
  }
}
function checkpoint(id) {
  const root = 'tests/fixtures/release-ui-v1', bytes = readFileSync(`${root}/snapshots.json.gz.b64`);
  const manifest = JSON.parse(readFileSync(`${root}/manifest.json`));
  assert.equal(hash(bytes), manifest.archiveSha256);
  const bundle = JSON.parse(gunzipSync(Buffer.from(bytes.toString(), 'base64')));
  assert.equal(hash(bundle), manifest.bundleSha256);
  const f = bundle.fixtures[id]; assert.equal(hash(f), manifest.fixtures[id]);
  assert.equal(manifest.provenance.fixtureOrigins[id], 'authored-native-prepared');
  const s = restoreGame(f.state); exact(s);
  return {s, provenance: {kind: 'authored-native-prepared', checkpoint: `${root}/snapshots.json.gz.b64#${id}`, archiveSha256: hash(bytes), stateSha256: hash(f.state), originalConstruction: f.setup}};
}
function assault(s, siteId) {
  // Only scheduling/strength is authored. Destruction, losses and voyage
  // continuation are executed by the real native choice and microsteps.
  s.event = {id: 'assault', siteId, strength: 100, eyebrow: 'Acceptance boundary', title: 'Authored overwhelming assault', body: 'Exercise native port loss.', choices: [{id: 'stand', label: 'Hold', description: 'Native loss'}]};
  s.paused = true; command(s, 'choice', {id: 'stand'});
}

test('A24 a paid marine voyage survives real source-port loss, arrives physically and spends its founding cargo once', () => {
  let {s, provenance} = checkpoint('marine'); const start = s.elapsed;
  const source = at(s, 'coast'), reserve = source.biomass;
  command(s, 'life-hunger-marine-passage', {sourceId: 'coast', targetId: 'archipelago', groupId: 'g11'});
  let p = s.hungerMarine.passages.at(-1); const id = p.id;
  assert.equal(p.cost, 199); assert.equal(p.initialFuel + p.initialProvision + p.initialCargo, p.cost);
  near(reserve - source.biomass, p.cost); assert.equal(p.initialCargo, 110);
  advance(s, 55); p = s.hungerMarine.passages.find(p => p.id === id);
  assert.equal(p.status, 'travelling'); assert.equal(p.fuelRemaining, 0); assert.equal(p.provision, 0);
  const g = s.forces.groups.find(g => g.id === p.groupId);
  assert.equal(g.location.kind, 'travel'); assert.equal(g.location.progress, 10);
  const ship = plain(g), held = plain(p), survivor = plain(at(s, 'hollow'));
  const coastPopulation = source.population, sourceReserve = source.biomass;
  const sourceCapital = Object.values(source.organCosts).flat().reduce((n, x) => n + x, 0) + source.infrastructureCost;
  const portCapital = s.hungerMarine.structures.filter(j => j.siteId === 'coast').reduce((n, j) => n + j.cost, 0);
  assert.equal(portCapital, 185); exact(s);
  assault(s, 'coast');
  assert.equal(source.owned, false); assert.equal(source.ruined, true); assert.equal(source.biomass, 0);
  assert.equal(source.population, coastPopulation); assert.equal(s.ending, null);
  assert.deepEqual(plain(at(s, 'hollow')), survivor, 'Surviving heart is not reset or paid a remote refund');
  assert.deepEqual(plain(g), ship); assert.deepEqual(plain(p), held, 'An already departed vessel is not magically recalled');
  const ruin = s.livingConflict.ruins.find(r => r.sourceKind === 'branch' && r.siteId === 'coast');
  near(ruin.removed, sourceReserve + sourceCapital); near(ruin.retained + ruin.irreversible, ruin.removed);
  const oldLost = s.stats.lost; advance(s, .25); near(s.stats.lost - oldLost, portCapital);
  assert.ok(s.hungerMarine.structures.filter(j => j.siteId === 'coast').every(j => j.status === 'lost' && j.refund === 0));
  assert.ok(s.hungerMarine.structures.filter(j => j.siteId === 'abyss').every(j => j.status !== 'lost'));
  assert.equal(act(s, 'life-hunger-marine-cancel', {id}).ok, false, 'No cancellation refund after departure');
  assert.equal(act(s, 'life-hunger-marine-passage', {sourceId: 'coast', targetId: 'archipelago', groupId: 'g11'}).ok, false);
  exact(s); s = restoreGame(plain(s)); advance(s, 350);
  p = s.hungerMarine.passages.find(p => p.id === id);
  const arrived = s.forces.groups.find(g => g.id === p.groupId), target = at(s, 'archipelago');
  assert.equal(p.status, 'delivered'); assert.equal(p.deliveredAt - p.departedAt, p.travelDuration);
  assert.equal(p.cargo, 110); assert.equal(p.refund, 0); assert.equal(p.lost, 0);
  assert.deepEqual(arrived.capital, ship.capital); assert.deepEqual(arrived.location, {kind: 'site', siteId: 'archipelago'});
  assert.ok(arrived.biomass < ship.biomass && arrived.biomass > 0, 'The physical ship consumes its paid carried provisions');
  assert.equal(at(s, 'coast').biomass, 0); assert.equal(target.owned, false);
  const targetPopulation = target.population; exact(s);
  command(s, 'colonize', {siteId: 'archipelago'});
  const project = s.projects.find(j => j.marinePassageId === id); assert.ok(project);
  assert.equal(project.cost, 0); assert.equal(p.cargo, 110, 'Founding cargo stays reserved until the real project completes');
  advance(s, 45); assert.equal(p.status, 'used'); assert.equal(p.cargo, 0);
  assert.equal(target.owned, true); assert.equal(target.population, targetPopulation);
  const finalCargo = plain(p); assert.equal(act(s, 'colonize', {siteId: 'archipelago'}).ok, false);
  advance(s, 1); assert.deepEqual(plain(p), finalCargo); assert.equal(at(s, 'coast').biomass, 0); exact(s);
  records.push({id: 'A24-ships-away-port-loss', provenance, authoredBoundary: 'Only an overwhelming source-port assault is scheduled after actual paid departure; no voyage, destruction, arrival or construction result is assigned', nativeSeconds: s.elapsed - start, outcome: {paidPassage: p.cost, paidPortCapitalLost: portCapital, ruin: plain(ruin), voyage: plain(p), survivingShipCapital: arrived.capital, destinationPopulation: targetPopulation, destinationOwned: target.owned}, limits: 'Prepared marine access and funding, not earned port construction. Existing provisions permit this voyage to continue; this is not a claim of indefinite unsupported fleets.'});
});

test('A06 two native civilian owners reserve distinct people; legal exclusion and either cancellation order preserve the other holder', () => {
  const {s, provenance} = checkpoint('nativeIncorporation'), start = s.elapsed;
  const decision = s.hungerIncorporation.decisions.find(d => d.count === 10 && !d.jobId);
  assert.ok(decision);
  command(s, 'life-hunger-policy-strategy', {id: 'conversion', sourceId: 'metropolis'}); advance(s, 120);
  command(s, 'life-unification-petition', {siteId: 'metropolis', institutionId: 'institution-1', count: 7}); advance(s, 45);
  const identity = s.hungerUnification.decisions.find(d => d.count === 7 && !d.jobId); assert.ok(identity);
  const body = at(s, 'metropolis'), population = body.population, available = communityHuntAvailable(s, body.id), reserve = body.biomass, spent = s.stats.spent;
  assert.equal(population - available, 2, 'The existing named household remains protected');
  command(s, 'life-incorporation-incorporate', {siteId: body.id, decisionId: decision.id, count: 10});
  assert.equal(communityHuntAvailable(s, body.id), available - 10);
  command(s, 'life-unification-unify', {siteId: body.id, decisionId: identity.id, count: 7, confirm: true});
  assert.equal(communityHuntAvailable(s, body.id), available - 17); assert.equal(body.population, population);
  const incorporation = s.hungerIncorporation.jobs.find(j => j.kind === 'incorporate' && j.status === 'building');
  const unification = s.hungerUnification.jobs.find(j => j.kind === 'unify' && j.status === 'building');
  near(reserve - body.biomass, incorporation.cost + unification.cost); near(s.stats.spent - spent, 214);
  const beforeRaid = plain(s), rejectedRaid = act(s, 'swarm-raid-start', {sourceId: 'marsh', siteId: body.id, count: 1, groupIds: []});
  assert.equal(rejectedRaid.ok, false); assert.match(rejectedRaid.message, /distinct human-held population/); assert.deepEqual(plain(s), beforeRaid);
  // The public encounter owner correctly offers no hunt against one's own
  // negotiated city. A separate authored unresolved-case boundary exercises
  // the ledger's owned-source rejection, not a fabricated legal hunt scenario.
  const guard = restoreGame(plain(s)); guard.communityHunting ??= {cases: []};
  const caseId = 'community-hunt-999'; guard.communityHunting.cases.push({id: caseId, communityId: body.id, bodySiteId: 'marsh', count: 1, external: false, outcome: null});
  const guardBefore = plain(guard), rejectedHunt = communityHuntCapture(guard, {caseId, communityId: body.id, bodySiteId: 'marsh', count: 1});
  assert.equal(rejectedHunt.ok, false); assert.match(rejectedHunt.message, /no longer an eligible source/); assert.deepEqual(plain(guard), guardBefore);
  exact(s);
  const branches = [];
  for (const first of ['incorporation', 'unification']) {
    const b = restoreGame(plain(s)), second = first === 'incorporation' ? 'unification' : 'incorporation';
    const jobs = {incorporation, unification}, jobAt = key => b[key === 'incorporation' ? 'hungerIncorporation' : 'hungerUnification'].jobs.find(j => j.id === jobs[key].id);
    const survivor = plain(jobAt(second)), receipts = plain(b.lifeAccount), stock = at(b, body.id).biomass, gathered = b.totalGathered, lost = b.stats.lost;
    const wrong = plain(b); assert.equal(act(b, `life-${first}-cancel`, {id: jobs[second].id}).ok, false); assert.deepEqual(plain(b), wrong);
    command(b, `life-${first}-cancel`, {id: jobs[first].id});
    assert.equal(communityHuntAvailable(b, body.id), available - jobs[second].count); assert.deepEqual(plain(jobAt(second)), survivor);
    assert.equal(at(b, body.id).population, population); assert.equal(at(b, body.id).biomass, stock);
    assert.equal(b.totalGathered, gathered); assert.deepEqual(plain(b.lifeAccount), receipts); near(b.stats.lost - lost, jobs[first].cost);
    const once = plain(b); assert.equal(act(b, `life-${first}-cancel`, {id: jobs[first].id}).ok, false); assert.deepEqual(plain(b), once); exact(b);
    command(b, `life-${second}-cancel`, {id: jobs[second].id});
    assert.equal(communityHuntAvailable(b, body.id), available); near(b.stats.lost - lost, 214);
    assert.equal(at(b, body.id).biomass, stock); assert.deepEqual(plain(b.lifeAccount), receipts); exact(b);
    branches.push({cancelledFirst: first, sourcePopulation: population, availableAfterBoth: communityHuntAvailable(b, body.id), paidCostLost: b.stats.lost - lost});
  }
  records.push({id: 'A06-civilian-owner-cancellation', provenance, nativeSeconds: s.elapsed - start, outcome: {sourcePopulation: population, protectedHousehold: 2, simultaneousReservations: {incorporation: 10, unification: 7}, costs: {incorporation: incorporation.cost, unification: unification.cost}, huntExclusion: rejectedHunt.message, raidExclusion: rejectedRaid.message, cancellationBranches: branches}, limits: 'Actual paid incorporation and unification with actual pre-existing/new petition consent. Their legally owned source cannot concurrently be raided or hunted. The separate unresolved-case clone tests rejection only and is not a valid earned encounter/save.'});
});

test('A06 concurrent evacuation loaders reserve once; cancellation frees only its people and cannot erase another manifest', () => {
  let {s, provenance} = checkpoint('planetaryMigrationOrder'); const start = s.elapsed;
  command(s, 'regional-fleet-build', {regionId: 'site:granary', count: 1, reserveKg: 1000});
  const added = s.regionalTransport.batches.at(-1); assert.equal(added.capitalKg, 20000); assert.equal(added.workRemainingKg, 20000);
  advance(s, 2); assert.equal(added.workRemainingKg, 0);
  const firstBatch = s.regionalTransport.batches.find(b => b.id !== added.id), source = at(s, 'granary'), population = source.population;
  const available = communityHuntAvailable(s, source.id), defaults = {fromId: 'site:granary', toId: 'domain:asia', kind: 'evacuate', reserveKg: 1000, protection: 'auto'};
  command(s, 'regional-order', {...defaults, batchId: firstBatch.id, amount: 900000}); const firstId = s.regionalTransport.orders.at(-1).id;
  command(s, 'regional-order', {...defaults, batchId: added.id, amount: 10000}); const secondId = s.regionalTransport.orders.at(-1).id;
  assert.equal(source.population, population); advance(s, .25);
  const order = (state, id) => state.regionalTransport.orders.find(o => o.id === id);
  const one = order(s, firstId), two = order(s, secondId);
  assert.equal(one.loading.people, 900000); assert.equal(two.loading.people, 10000);
  assert.ok(one.loading.progressKg > 0); assert.equal(two.loading.progressKg, 0, 'The real shared loading corridor cannot serve both without budget');
  assert.equal(one.loading.agreementId, two.loading.agreementId); assert.ok(one.loading.agreementId, 'Actual existing migration consent, never granted by this scenario');
  assert.equal(communityHuntAvailable(s, source.id), available - 910000); assert.equal(source.population, population);
  assert.equal(s.regionalTransport.voyages.length, 0); exact(s);
  const staged = plain(s), receipt = plain(s.lifeAccount), gathered = s.totalGathered;
  const outcomes = [];
  for (const [cancelId, keepId, keepPeople] of [[firstId, secondId, 10000], [secondId, firstId, 900000]]) {
    const b = restoreGame(staged), survivor = plain(order(b, keepId)), populationBefore = at(b, source.id).population;
    command(b, 'regional-order-cancel', {orderId: cancelId});
    assert.equal(communityHuntAvailable(b, source.id), available - keepPeople); assert.equal(at(b, source.id).population, populationBefore);
    assert.deepEqual(plain(order(b, keepId)), survivor); assert.deepEqual(plain(b.lifeAccount), receipt); assert.equal(b.totalGathered, gathered);
    const once = plain(b); command(b, 'regional-order-cancel', {orderId: cancelId}); assert.deepEqual(plain(b), once, 'Idempotent cancellation cannot refund bodies or supplies twice'); exact(b);
    command(b, 'regional-order-cancel', {orderId: keepId}); assert.equal(communityHuntAvailable(b, source.id), available); exact(b);
    outcomes.push({cancelledFirst: cancelId, survivingReservedPeople: keepPeople, availableAfterBoth: communityHuntAvailable(b, source.id)});
  }
  // Continue a separate branch: cancelling the large loader lets the paid
  // small ship depart. Cancelling its standing order then cannot erase it.
  s = restoreGame(staged); command(s, 'regional-order-cancel', {orderId: firstId}); advance(s, .25);
  let voyage = s.regionalTransport.voyages.find(v => v.orderId === secondId); assert.ok(voyage);
  assert.equal(voyage.people, 10000); assert.equal(at(s, source.id).population, population - 10000);
  assert.equal(communityHuntAvailable(s, source.id), available - 10000, 'Departure exchanges reservation for a physical census debit, not both');
  const ship = plain(voyage); command(s, 'regional-order-cancel', {orderId: secondId}); assert.deepEqual(plain(voyage), ship); exact(s);
  s = restoreGame(plain(s)); advance(s, 120);
  assert.equal(s.regionalTransport.arrivals['domain:asia'], 10000); assert.equal(order(s, secondId).delivered, 10000);
  assert.equal(s.regionalTransport.lostPopulation, 0); assert.equal(order(s, firstId).boardedPeople, 0); exact(s);
  advance(s, 120); assert.equal(s.regionalTransport.voyages.length, 0); assert.equal(order(s, secondId).delivered, 10000);
  assert.equal(s.regionalTransport.arrivals['domain:asia'], 10000); assert.equal(order(s, secondId).boardedPeople, 10000);
  const transfers = s.planetaryScale.transfers.filter(t => t.id.startsWith(`${ship.id}:`));
  assert.deepEqual(transfers.map(t => ({id: t.id, regionId: t.regionId, delta: t.delta})), [
    {id: `${ship.id}:departure`, regionId: 'site:granary', delta: -10000},
    {id: `${ship.id}:arrival`, regionId: 'domain:asia', delta: 10000}
  ]);
  // Other native institutions keep moving/growing their own residents over
  // these four minutes. Check the voyage's exact once-only transfer receipts,
  // not an incorrect claim that all unrelated population is frozen.
  exact(s);
  records.push({id: 'A06-regional-loading-cancellation', provenance, nativeSeconds: s.elapsed - start, outcome: {additionalHullCapital: 20000, stagedPeople: [900000, 10000], cancellationBranches: outcomes, actualDeparted: order(s, secondId).boardedPeople, actualDelivered: order(s, secondId).delivered, transfers, lostPopulation: s.regionalTransport.lostPopulation, sourcePopulation: at(s, source.id).population, otherNativeSourcePopulationDelta: at(s, source.id).population - population + 10000, activeVoyagesAfterReturn: s.regionalTransport.voyages.length}, limits: 'Authored established regional network and consent. Native second hull construction, corridor contention, departures, cancellation and physical arrival/return. Other native civilian systems keep operating. No fake simultaneous hostile capture or new consent.'});
});

after(() => {
  if (process.env.CAMPAIGN_RESERVATION_PORT_EVIDENCE) writeFileSync(process.env.CAMPAIGN_RESERVATION_PORT_EVIDENCE, JSON.stringify({nativeStepSeconds: .25, scenarios: records}, null, 2) + '\n');
});
