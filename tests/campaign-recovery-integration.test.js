import test, {after} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {act, step, restoreGame, getView} from '../src/engine.js';
import {planetaryScaleRegions} from '../src/planetary-scale.js';
import {microbialOriginPanel} from '../src/microbial-origin-ui.js';
import {hungerDomainsQualification} from '../src/hunger-domains.js';

// Bounded checkpoint acceptance, not a fresh campaign or pacing certificate.
// A37's native first-visitor survivor/extinction hooks are intentionally reused
// from visitor-custody-body-loss.test.js instead of manufacturing another copy.
// Every continuation below uses the public command owner and native .25s time.
const records = [];
const hash = value => createHash('sha256').update(typeof value === 'string' || Buffer.isBuffer(value) ? value : JSON.stringify(value)).digest('hex');
const plain = s => JSON.parse(JSON.stringify(s));
const at = (s, id) => s.sites.find(t => t.id === id);
const near = (a, b) => assert.ok(Math.abs(a - b) <= Math.max(1e-8, Math.abs(b) * 1e-10), `${a} != ${b}`);
const exact = s => assert.deepEqual(restoreGame(plain(s)), plain(s));
const command = (s, action, payload = {}) => { const r = act(s, action, payload); assert.ok(r.ok, `${action}: ${r.message}`); return r; };
function advance(s, seconds) {
  assert.ok(Number.isInteger(seconds * 4) && seconds <= 300);
  for (let i = 0; i < seconds * 4; i++) {
    if (s.lifeStory?.pending) command(s, 'life-story-defer');
    assert.equal(s.event, null, 'A real decision stops this bounded continuation');
    assert.equal(s.ending, null);
    if (s.paused) command(s, 'pause');
    const before = s.elapsed; step(s, .25); assert.equal(s.elapsed, before + .25, 'No skipped or stalled native microstep');
  }
}
function preparedRegional(id) {
  const root = 'tests/fixtures/release-ui-v1', bytes = readFileSync(`${root}/snapshots.json.gz.b64`);
  const manifest = JSON.parse(readFileSync(`${root}/manifest.json`));
  assert.equal(hash(bytes), manifest.archiveSha256);
  const bundle = JSON.parse(gunzipSync(Buffer.from(bytes.toString(), 'base64')));
  assert.equal(hash(bundle), manifest.bundleSha256);
  const f = bundle.fixtures[id]; assert.equal(hash(f), manifest.fixtures[id]);
  assert.equal(manifest.provenance.fixtureOrigins[id], 'authored-native-prepared');
  return {s: restoreGame(f.state), provenance: {kind: 'authored-native-prepared', checkpoint: `${root}/snapshots.json.gz.b64#${id}`, archiveSha256: hash(bytes), stateSha256: hash(f.state), originalConstruction: f.setup}};
}
function preparedWarfare(id) {
  const path = `tests/fixtures/swarm-warfare-v1/${id}.json.gz.b64`, bytes = readFileSync(path);
  const f = JSON.parse(gunzipSync(Buffer.from(bytes.toString(), 'base64')));
  assert.equal(hash(f.state), f.stateSha256);
  return {s: restoreGame(f.state), provenance: {kind: 'authored-funded-native-continuation', checkpoint: path, archiveSha256: hash(bytes), stateSha256: f.stateSha256, sourceCommit: f.sourceCommit, originalConstruction: f.provenance}};
}
function earnedCell(id) {
  const catalog = JSON.parse(readFileSync('tests/fixtures/cellular-opening/reactive-catalog.json'));
  const f = catalog.checkpoints.find(c => c.id === id); assert.ok(f);
  const bytes = readFileSync(f.path), proofBytes = readFileSync(f.provenancePath), proof = JSON.parse(proofBytes);
  assert.equal(hash(bytes), f.sha256); assert.equal(hash(proofBytes), f.provenanceSha256);
  assert.equal(proof.kind, 'earned'); assert.deepEqual(proof.assistance, []); assert.equal(proof.nativeStepSeconds, .25);
  return {s: restoreGame(JSON.parse(bytes)), provenance: {kind: 'earned-derived', checkpoint: f.path, checkpointSha256: f.sha256, originalSourceFingerprint: f.sourceFingerprint, assistance: []}};
}
function authoredAssault(s, siteId, strength = 100) {
  // Only the assault scheduling boundary is authored. Actual destruction,
  // population, material partition and continuation are the engine's transaction.
  s.event = {id: 'assault', siteId, strength, eyebrow: 'Acceptance boundary', title: 'Authored overwhelming assault', body: 'Exercise the native loss transaction.', choices: [{id: 'stand', label: 'Hold the boundary', description: 'Insufficient defense loses this body.'}]};
  s.paused = true; command(s, 'choice', {id: 'stand'});
}
const region = (s, id) => planetaryScaleRegions(s).find(r => r.id === id);
const pulseAccount = s => ({paid: s.planetaryScale.districts.reduce((n, d) => n + d.primingExportedKg, 0), delivered: s.planetaryScale.districts.reduce((n, d) => n + d.primingImportedKg, 0), fuel: s.planetaryScale.primingSpentKg, aboard: s.planetaryScale.priming.reduce((n, p) => n + p.amount, 0)});

test('A23 remote outage damages real tissue; paid interrupted priming arrives once without resetting the healthy source', () => {
  let {s, provenance} = preparedRegional('planetaryMature'); const start = s.elapsed;
  // A second receiver is commissioned with actual survey, civic consent and
  // paid tissue, not cloned anatomy or fabricated permission. Its own finite
  // cultivation/reserves continue operating after the first receiver fails.
  command(s, 'planetary-scale-survey', {fromId: 'domain:asia', toId: 'domain:europe'}); advance(s, 120);
  command(s, 'civilization-negotiate', {sourceSiteId: 'granary', regionId: 'domain:europe', kind: 'service', inspection: true, withdrawal: true}); advance(s, 120);
  const agreement = s.planetaryCivilization.agreements.find(a => a.regionId === 'domain:europe'); assert.equal(agreement.status, 'active'); assert.equal(agreement.paid, 80);
  command(s, 'planetary-scale-link', {fromId: 'domain:asia', toId: 'domain:europe'});
  const secondLinkId = s.planetaryScale.links.at(-1).id;
  command(s, 'planetary-scale-link-grow', {linkId: secondLinkId, capacityKgPerSecond: 10000});
  for (const role of ['cultivation', 'circulation', 'cognition']) {
    const result = command(s, 'planetary-scale-seed', {sourceSiteId: 'granary', regionId: 'domain:europe', role, mode: 'service'});
    command(s, 'planetary-scale-grow', {districtId: result.districtId, targetAreaKm2: .01});
  }
  advance(s, 120);
  for (const d of s.planetaryScale.districts.filter(d => d.regionId === 'domain:europe')) command(s, 'planetary-scale-toggle', {districtId: d.id, growthEnabled: false});
  command(s, 'planetary-scale-link-toggle', {linkId: secondLinkId, active: false});
  const independent = s.planetaryScale.districts.filter(d => d.regionId === 'domain:europe'), secondService = region(s, 'domain:europe').servedPopulation;
  assert.ok(secondService > 100); assert.ok(independent.every(d => d.health === 1 && d.operatingFactor === 1 && d.biomass > 0)); exact(s);
  const linkId = s.planetaryScale.links[0].id, fromId = 'site:granary', toId = 'domain:asia';
  const originalCapital = s.planetaryScale.districts.map(d => [d.id, d.capitalKg]);
  const healthyIds = s.planetaryScale.districts.filter(d => d.regionId === fromId).map(d => d.id);
  const originalService = region(s, fromId).servedPopulation;
  assert.ok(region(s, toId).servedPopulation >= 99000000);
  command(s, 'planetary-scale-link-toggle', {linkId, active: false}); advance(s, 60);
  command(s, 'planetary-scale-link-toggle', {linkId, active: true}); advance(s, 180);
  assert.equal(region(s, toId).servedPopulation, 0);
  assert.ok(s.planetaryScale.districts.filter(d => d.regionId === toId).every(d => d.biomass === 0 && d.health > 0 && d.health < 1));
  assert.equal(region(s, fromId).servedPopulation, originalService); exact(s);
  near(region(s, 'domain:europe').servedPopulation, secondService);
  assert.ok(independent.every(d => d.health === 1 && d.operatingFactor === 1 && d.biomass > 0));

  // Authored terminal receiver branch: the same public pulse cannot resurrect it.
  const dead = restoreGame(plain(s)); for (const d of dead.planetaryScale.districts.filter(d => d.regionId === toId)) d.health = 0;
  const deadBefore = plain(dead); assert.equal(act(dead, 'planetary-scale-prime-link', {linkId, fromId, amount: 1000000}).ok, false); assert.deepEqual(plain(dead), deadBefore);

  const before = pulseAccount(s), bank = s.planetaryScale.districts.find(d => d.regionId === fromId && d.role === 'cultivation'), reserve = bank.biomass;
  command(s, 'planetary-scale-prime-link', {linkId, fromId, amount: 1000000});
  near(reserve - bank.biomass, 1100000); const packet = structuredClone(s.planetaryScale.priming[0]);
  assert.equal(packet.amount, 1000000); assert.equal(packet.fuelKg, 100000); assert.equal(packet.paidKg, 1100000);
  assert.equal(act(s, 'planetary-scale-prime-link', {linkId, fromId, amount: 1000000}).ok, false);
  advance(s, 5); command(s, 'planetary-scale-link-toggle', {linkId, active: false});
  const remaining = s.planetaryScale.priming[0].remainingSeconds; advance(s, 5);
  assert.equal(s.planetaryScale.priming[0].remainingSeconds, remaining); assert.equal(pulseAccount(s).aboard, 1000000);
  exact(s); s = restoreGame(plain(s));
  command(s, 'planetary-scale-link-toggle', {linkId, active: true}); advance(s, 30);
  assert.equal(s.planetaryScale.priming.length, 0); assert.ok(region(s, toId).servedPopulation > 90000000);
  const delivered = pulseAccount(s); near(delivered.paid - before.paid, 1100000); near(delivered.delivered - before.delivered, 1000000); near(delivered.fuel - before.fuel, 100000); near(delivered.paid, delivered.delivered + delivered.fuel + delivered.aboard);
  assert.deepEqual(s.planetaryScale.districts.map(d => [d.id, d.capitalKg]), originalCapital);
  assert.ok(s.planetaryScale.districts.filter(d => d.regionId === toId).every(d => d.health < 1), 'Priming is not a free tissue repair');
  assert.ok(healthyIds.every(id => s.planetaryScale.districts.find(d => d.id === id).health === 1));
  assert.equal(region(s, fromId).servedPopulation, originalService);
  advance(s, 1); assert.deepEqual(pulseAccount(s), delivered); exact(s);
  near(region(s, 'domain:europe').servedPopulation, secondService);
  assert.ok(s.planetaryScale.districts.filter(d => d.regionId === 'domain:europe').every(d => d.health === 1 && d.operatingFactor === 1 && d.biomass > 0));
  records.push({id: 'A23', provenance, nativeSeconds: s.elapsed - start, outcome: {sourceServedPopulation: region(s, fromId).servedPopulation, remoteServedPopulation: region(s, toId).servedPopulation, independentSecondReceiver: {regionId: 'domain:europe', servedPopulation: secondService, charter: plain(agreement), disconnectedLinkId: secondLinkId, districts: plain(s.planetaryScale.districts.filter(d => d.regionId === 'domain:europe'))}, packet, pulseAccount: delivered, retainedDamage: s.planetaryScale.districts.filter(d => d.regionId === toId).map(d => ({id: d.id, health: d.health}))}, limits: 'Prepared regional starting network, not earned reachability. Second receiver uses public paid survey/negotiation/construction and its finite local operating stock; no indefinite endurance claim.'});
});

test('A24 loss of the paid receiving processor interrupts active work, retains finite ruins, and preserves the surviving heart', () => {
  const {s, provenance} = preparedWarfare('held'), start = s.elapsed, body = at(s, 'hollow'), survivor = at(s, 'quarry');
  const reserve = body.biomass, initialSpent = s.stats.spent;
  const result = command(s, 'swarm-raid-process', {raidId: 'sr1'}), job = s.swarmRaids.jobs.find(j => j.id === result.jobId);
  near(body.biomass, reserve - job.cost); near(s.stats.spent, initialSpent + job.cost); assert.equal(job.cost, 60);
  advance(s, 1); assert.ok(job.progress > 0 && job.progress < job.duration); exact(s);
  const raid = s.swarmRaids.records.find(r => r.id === 'sr1'), livePeople = raid.remaining, receipts = s.lifeAccount.receipts.length;
  const healthy = plain(survivor), oldLost = s.stats.lost, oldRecovered = s.stats.recovered;
  const capital = Object.values(body.organCosts).flat().reduce((n, x) => n + x, 0) + body.infrastructureCost, removed = body.biomass + capital;
  authoredAssault(s, body.id);
  assert.equal(s.ending, null); assert.equal(s.selectedSite, survivor.id); assert.deepEqual(plain(survivor), healthy, 'No teleported stock or global reset');
  assert.equal(body.biomass, 0); assert.equal(body.ruined, true); assert.equal(body.owned, false); assert.equal(Object.values(body.organs).reduce((n, x) => n + x, 0), 0);
  const ruin = s.livingConflict.ruins.find(r => r.sourceKind === 'branch' && r.siteId === body.id);
  near(ruin.removed, removed); near(ruin.retained + ruin.irreversible, removed); near(s.stats.lost - oldLost, ruin.irreversible); assert.equal(s.stats.recovered, oldRecovered);
  exact(s); advance(s, .25); assert.equal(job.status, 'cancelled'); assert.match(job.reason, /center was lost/); assert.equal(raid.status, 'stranded');
  assert.equal(raid.remaining, livePeople); assert.equal(raid.processed, 0); assert.equal(raid.yielded, 0); assert.equal(s.lifeAccount.receipts.length, receipts);
  assert.equal(act(s, 'swarm-raid-process', {raidId: raid.id}).ok, false);
  assert.equal(act(s, 'life-conflict-salvage', {id: ruin.id, amount: 20}).ok, false, 'Ruins do not teleport into the surviving remote bank');
  const remaining = ruin.remaining; advance(s, 1); near(ruin.remaining, remaining); assert.equal(raid.yielded, 0); exact(s);
  // The civic owner must distinguish its reserved standing guard from its
  // insufficient free escort. Previously those two counts deadlocked rescue.
  advance(s, 239.75 - s.elapsed);
  const civic = () => s.forces.groups.filter(g => g.actorId === 'cities' && g.location.kind === 'site' && g.location.siteId === 'marsh');
  const guard = civic().find(g => g.operationId), free = civic().filter(g => !g.operationId);
  assert.ok(guard); assert.equal(free.length, 1); assert.equal(free[0].capital.length * 40, 40);
  const guardOperation = guard.operationId, spent = s.campaign.factions.cities.spent;
  const rescuePlan = s.livingConflict.plans.find(p => p.kind === 'rescue' && p.siteId === 'hollow');
  assert.equal(rescuePlan.status, 'ready'); assert.equal(rescuePlan.cost, 30); assert.match(rescuePlan.reason, /cannot escort this whole/); exact(s);
  advance(s, .25);
  assert.equal(civic().filter(g => !g.operationId).length, 2);
  assert.ok(s.campaign.factions.cities.spent - spent >= 70, 'The missing actual 70 kg formation is treasury-paid, not a free capacity multiplier');
  assert.equal(guard.operationId, guardOperation); assert.equal(s.forces.operations.find(o => o.id === guardOperation).status, 'holding');
  advance(s, .25);
  const objective = s.livingConflict.objectives.find(o => o.kind === 'rescue' && o.raidId === raid.id), operation = s.forces.operations.find(o => o.id === objective.operationIds[0]);
  assert.equal(rescuePlan.status, 'committed'); assert.equal(operation.initialSupport, 50); assert.equal(operation.groupIds.length, 2); assert.ok(!operation.groupIds.includes(guard.id)); exact(s);
  advance(s, 110); assert.equal(raid.status, 'rescuing'); assert.equal(operation.status, 'won'); assert.equal(raid.rescued, 0); assert.equal(raid.remaining, 60);
  const receiving = at(s, raid.rescue.receivingSiteId), census = receiving.population; exact(s);
  advance(s, 30); assert.equal(raid.status, 'rescued'); assert.equal(raid.rescued, 60); assert.equal(raid.remaining, 0); assert.equal(receiving.population, census + 60);
  assert.equal(raid.processed, 0); assert.equal(raid.yielded, 0); assert.equal(s.lifeAccount.receipts.length, receipts); assert.equal(s.forces.groups.filter(g => g.actorId === 'cities').length, 3);
  const rescued = raid.rescued; advance(s, 1); assert.equal(raid.rescued, rescued); assert.equal(receiving.population, census + 60); assert.equal(s.forces.groups.filter(g => g.actorId === 'cities').length, 3); exact(s);
  records.push({id: 'A24-active-loss', provenance, authoredBoundary: 'Overwhelming assault scheduled while paid native processing is underway; no forced loss/custody/material/rescue results', nativeSeconds: s.elapsed - start, outcome: {processorCost: job.cost, processorProgress: job.progress, survivor: survivor.id, rescuedPeople: raid.rescued, custodyStatus: raid.status, rescuePlan: plain(rescuePlan), rescueOperation: plain(operation), reservedGuard: guard.id, addedEscortCapital: 70, receivingPopulationBeforeArrival: census, receivingPopulationAfterArrival: receiving.population, ruin: plain(ruin)}, limits: 'Actual autonomous paid human rescue and escorted return completes after processor loss. No player spending of human forces and no reoccupation of the ruined body.'});
});

test('A24 native continental gateway loss invalidates maintained fronts and is immediately exact-restorable', () => {
  const root = 'tests/fixtures/campaign-recovery-v1', manifest = JSON.parse(readFileSync(`${root}/manifest.json`)), archive = readFileSync(`${root}/europe-fronts.json.gz.b64`);
  assert.equal(hash(archive), manifest.archiveSha256);
  const bytes = gunzipSync(Buffer.from(archive.toString(), 'base64')); assert.equal(hash(bytes), manifest.stateSha256);
  const s = restoreGame(JSON.parse(bytes)); exact(s);
  const body = at(s, 'foundry'), before = plain(s.hungerDomains.domains.europe), fronts = s.hungerDomains.jobs.filter(j => j.effective);
  assert.equal(fronts.length, 10); assert.ok(fronts.every(j => j.maintainedSeconds >= 120));
  const irreversibleCoverage = hungerDomainsQualification(s).domains.find(d => d.id === 'europe').legacyHarvestFraction;
  const otherBodies = plain(s.sites.filter(t => t.id !== body.id)), otherOccupations = plain(s.forces.occupations.filter(o => o.siteId !== body.id));
  const priorLost = s.stats.lost; authoredAssault(s, body.id, 100000);
  assert.equal(body.owned, false); assert.equal(body.ruined, true); assert.equal(body.biomass, 0);
  assert.ok(fronts.every(j => j.effective === false && /supporting gateway was lost/.test(j.reason)));
  assert.deepEqual(plain(s.hungerDomains.domains.europe), before, 'Losing support does not undo already consumed ecology or revive past residents');
  assert.equal(hungerDomainsQualification(s).domains.find(d => d.id === 'europe').legacyHarvestFraction, irreversibleCoverage);
  assert.deepEqual(plain(s.sites.filter(t => t.id !== body.id)), otherBodies); assert.deepEqual(s.forces.occupations, otherOccupations);
  assert.ok(s.stats.lost > priorLost); exact(s); // Regression: previously required another forces tick to remove the stale occupation.
  records.push({id: 'A24-continental-gateway-loss', provenance: manifest, authoredBoundary: 'An overwhelming assault is scheduled against the existing prepared, materially funded occupied gateway. The loss and all owner invalidation are actual native transactions.', nativeSeconds: 0, outcome: {lostGateway: body.id, invalidatedMaintainedFronts: fronts.length, retainedIrreversibleEcologicalFraction: irreversibleCoverage, occupationsAfterLoss: s.forces.occupations, exactRestoreImmediatelyAfterLoss: true}, limits: 'Existing native component domain history is prepared/authored, not an earned continental campaign. Persistent ecological loss is not reversed by losing its supporting gateway.'});
});

test('A24 reachable native organ restoration and salvage spend exact replacement/fees and cannot recover twice', () => {
  let {s, provenance} = preparedWarfare('clearance'); const start = s.elapsed, body = at(s, 'hollow');
  const original = {organs: plain(body.organs), costs: plain(body.organCosts), reserve: body.biomass, spent: s.stats.spent, lost: s.stats.lost};
  const organ = s.livingConflict.ruins.find(r => r.organId === 'feeder'), salvage = s.livingConflict.ruins.find(r => r.organId === 'collector');
  assert.equal(organ.removed, 40); assert.equal(organ.retained, 4); assert.equal(organ.irreversible, 36);
  assert.ok(s.livingConflict.objectives.some(o => o.kind === 'clearance' && o.status === 'completed'), 'Archived loss contains its actual native combat receipt');
  const a = command(s, 'life-conflict-restore', {id: organ.id}), b = command(s, 'life-conflict-salvage', {id: salvage.id});
  const restore = s.livingConflict.work.find(w => w.id === a.workId), recover = s.livingConflict.work.find(w => w.id === b.workId);
  assert.equal(restore.makeup, 36); assert.equal(restore.fee, 28); near(recover.fee, 8.36);
  near(body.biomass, original.reserve - restore.fee - recover.fee); near(s.stats.spent - original.spent, restore.fee + recover.fee);
  assert.equal(act(s, 'life-conflict-restore', {id: organ.id}).ok, false); assert.equal(act(s, 'life-conflict-salvage', {id: salvage.id}).ok, false);
  advance(s, 10); assert.equal(restore.status, 'working'); assert.ok(recover.delivered > 0 && recover.delivered < salvage.retained); exact(s);
  s = restoreGame(plain(s)); advance(s, 79.75);
  // A same-tick control has identical native income/upkeep but cancels only the
  // restoration. The last quarter-second must really debit the missing 36 kg.
  const cancelled = restoreGame(plain(s)); command(cancelled, 'life-conflict-cancel', {id: a.workId});
  advance(s, .25); advance(cancelled, .25);
  near(at(cancelled, 'hollow').biomass - at(s, 'hollow').biomass, 36);
  near(s.stats.spent - cancelled.stats.spent, 36);
  const restored = s.livingConflict.work.find(w => w.id === a.workId), recovered = s.livingConflict.work.find(w => w.id === b.workId), currentBody = at(s, 'hollow');
  assert.equal(restored.status, 'completed'); assert.equal(recovered.status, 'completed'); assert.equal(restored.delivered, 4); near(recovered.delivered, 3);
  assert.equal(currentBody.organs.feeder, original.organs.feeder + 1); assert.deepEqual(currentBody.organCosts.feeder, [...original.costs.feeder, 40]);
  assert.equal(currentBody.organs.collector, original.organs.collector, 'Salvage does not also reconstruct the same organ');
  for (const id of [organ.id, salvage.id]) { const r = s.livingConflict.ruins.find(r => r.id === id); near(r.remaining + r.recovered + r.restored, r.retained); near(r.remaining, 0); near(r.retained + r.irreversible, r.removed); }
  assert.ok(s.stats.lost >= original.lost, 'Past irreversible loss is not reversed');
  const final = plain(s); for (const id of [organ.id, salvage.id]) for (const action of ['life-conflict-restore', 'life-conflict-salvage']) assert.equal(act(s, action, {id}).ok, false);
  assert.deepEqual(plain(s), final); exact(s);
  records.push({id: 'A24-reachable-recovery', provenance, nativeSeconds: s.elapsed - start, outcome: {restored: plain(restored), salvaged: plain(recovered), organCosts: currentBody.organCosts.feeder, ruins: s.livingConflict.ruins.filter(r => [organ.id, salvage.id].includes(r.id))}, limits: 'Native continuation of archived paid human clearance, not a new earned battle or reoccupation.'});
});

test('A40 earned microscopic exhaustion is nonterminal and remaining food pays an actual escape', () => {
  const {s, provenance} = earnedCell('earned-v4-recovery-reserve-exhausted-20261022'), start = s.elapsed, body = at(s, 'hollow');
  const opening = getView(s, {includePlanning: false}).microbialOrigin;
  assert.ok(body.biomass < 1e-8); assert.ok(opening.cellular.upkeepSupport < .99); assert.equal(s.ending, null);
  assert.match(opening.failureHelp, /recoverable.*do not end this life/); assert.match(microbialOriginPanel(s, {microbialOrigin: opening}), /microscopic opening is recoverable/);
  const gathered = s.totalGathered, spent = s.stats.spent; command(s, 'life-microbe-allocation', {id: 'rest'}); advance(s, 50);
  assert.ok(body.biomass > .0001); assert.ok(s.totalGathered > gathered); assert.equal(s.ending, null);
  const option = getView(s, {includePlanning: false}).microbialOrigin.cellular.patches.find(p => p.id === 'surface'), reserve = body.biomass;
  command(s, 'life-microbe-move', {id: 'surface'}); near(body.biomass, reserve - option.costKg); assert.equal(s.microbialOrigin.cellular.patch, 'surface'); assert.ok(s.stats.spent > spent); exact(s);
  records.push({id: 'A40-reserve-recovery', provenance, nativeSeconds: s.elapsed - start, outcome: {reserveBefore: opening.storedFoodKg, reserveAfter: body.biomass, paidMoveKg: option.costKg, ending: s.ending, explanation: opening.failureHelp}});
});

test('A40 earned hazard damage persists while paid shelter and shape stop further loss', () => {
  const {s, provenance} = earnedCell('earned-v4-hazard-predator-loss-20261022'), start = s.elapsed;
  const habitat = s.microbialOrigin.cellular.habitat, prior = habitat.tissueConsumedKg;
  advance(s, 1); assert.ok(habitat.tissueConsumedKg > prior); assert.equal(s.ending, null);
  const damage = habitat.tissueConsumedKg, spent = s.stats.spent;
  command(s, 'life-microbe-geometry', {id: 'cluster'}); command(s, 'life-microbe-move', {id: 'shelter'});
  assert.ok(s.stats.spent > spent); advance(s, 30); assert.equal(habitat.tissueConsumedKg, damage); assert.equal(s.ending, null); exact(s);
  records.push({id: 'A40-hazard-recovery', provenance, nativeSeconds: s.elapsed - start, outcome: {damageBefore: prior, irreversibleTissueConsumedKg: damage, patch: s.microbialOrigin.cellular.patch, geometry: s.microbialOrigin.cellular.geometry, ending: s.ending}});
});

test('A40 post-emergence last-heart defeat is terminal and its explanation says so', () => {
  const {s, provenance} = earnedCell('earned-v4-early-emerged-20261022');
  const view = getView(s, {includePlanning: false}).microbialOrigin; assert.equal(view.stage, 'emerged'); assert.match(view.failureHelp, /adult body can die.*last viable heart.*ends this life/);
  authoredAssault(s, 'hollow'); assert.equal(s.ending.kind, 'extinction'); assert.match(s.ending.body, /last viable heart is gone/); assert.equal(at(s, 'hollow').owned, false);
  const elapsed = s.elapsed, snapshot = plain(s); step(s, 1); assert.equal(s.elapsed, elapsed); assert.deepEqual(plain(s), snapshot); exact(s);
  records.push({id: 'A40-adult-extinction', provenance: {...provenance, kind: 'authored-defeat-branch-of-earned-checkpoint'}, authoredBoundary: 'Overwhelming assault only; actual last-heart destruction and extinction are native', nativeSeconds: 0, outcome: {ending: s.ending, explanation: view.failureHelp}});
});

after(() => {
  if (process.env.CAMPAIGN_RECOVERY_EVIDENCE) writeFileSync(process.env.CAMPAIGN_RECOVERY_EVIDENCE, JSON.stringify({nativeStepSeconds: .25, scenarios: records}, null, 2) + '\n');
});
