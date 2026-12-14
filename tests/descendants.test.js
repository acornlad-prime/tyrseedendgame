import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, act, step, getView, restoreGame, DISCOVERIES } from '../src/engine.js';
import { createAccessAgreement } from '../src/governance.js';
import { createDescendants, descendantsLostSite, restoreDescendants } from '../src/descendants.js';
import { anatomy, site, command, run, copy, near, mobileBody, fundInstitution } from './helpers/mobility-fixture.js';
import { waitForIdleMind } from './helpers/governance-fixture.js';
import { paidGroup } from './helpers/force-fixtures.js';

const capitalAt = location => Object.values(location.organCosts).flat().reduce((n, x) => n + x, location.infrastructureCost);
// Prepared late-campaign bodies keep the focused tests small. Actual birth,
// cancellation, observation, consent and loss use the same public actions/step.
function family(ids = ['ridge']) {
  const state = createGame();
  state.campaign.act = 5; state.campaign.path = 'partnership'; state.campaign.city.status = 'aided';
  state.actors.directorate.defeated = true; state.flags = { encounter: true, echo: true, pactOffered: true };
  state.discoveries = DISCOVERIES.map(d => d.id);
  site(state, 'hollow').biomass = 10000;
  anatomy(state, 'hollow', { cortex: 6, solar: 2 });
  for (const faction of Object.values(state.campaign.factions)) faction.cooldown = 10000;
  for (const id of ids) {
    Object.assign(site(state, id), { owned: true, discovered: true, biomass: 1800, reserve: 3000 });
    anatomy(state, id, { heart: 1, nursery: 1, reef: 1, solar: 1 });
  }
  state.selectedSite = ids[0];
  return state;
}
function birth(state, id = state.selectedSite) {
  command(state, 'descendant-create', { siteId: id });
  run(state, 180);
  const record = state.descendants.records.find(r => r.siteId === id);
  assert.ok(record, 'the paid work must actually finish');
  return { record, mind: state.campaign.daughters.find(d => d.id === record.daughterId) };
}
function proof(state, id = state.selectedSite) { return getView(state).descendants.records.find(r => r.siteId === id).proof; }


test('descendant commitment pays only its local source, reserves a real body, and cancels unworked material once', () => {
  const state = family(), location = site(state, 'ridge');
  const opening = location.biomass, parent = site(state, 'hollow').biomass, capital = capitalAt(location);
  const option = getView(state).descendants.create;
  command(state, 'descendant-create', { siteId: location.id });
  const job = state.descendants.jobs[0];
  near(location.biomass, opening - option.cost); near(site(state, 'hollow').biomass, parent);
  near(capitalAt(location), capital); assert.equal(location.organs.cortex, 0);
  assert.equal(state.campaign.daughters.length, 0); assert.equal(state.descendants.records.length, 0);
  assert.equal(getView(state).attentionUsed, 3);
  const before = copy(state); getView(state); getView(state); assert.deepEqual(state, before, 'views cannot advance work or manufacture ancestry');
  assert.equal(act(state, 'descendant-create', { siteId: location.id }).ok, false);
  assert.equal(act(state, 'build', { id: 'collector', siteId: location.id }).ok, false);
  assert.equal(act(state, 'delegate', { siteId: location.id }).ok, false);
  assert.equal(act(state, 'reabsorb', { id: 'heart', siteId: location.id }).ok, false);
  run(state, 90); near(job.progress, 90);
  assert.deepEqual(restoreGame(copy(state)), state);
  const stored = location.biomass, recovered = state.stats.recovered;
  command(state, 'descendant-cancel', { id: job.id });
  const refund = job.provision + .5 * (job.fee + job.capital);
  near(location.biomass, stored + refund); near(state.stats.recovered, recovered + refund);
  near(capitalAt(location), capital); assert.equal(location.organs.cortex, 0);
  assert.equal(state.descendants.records.length, 0); assert.equal(state.campaign.daughters.length, 0);
  const after = copy(state); assert.equal(act(state, 'descendant-cancel', { id: job.id }).ok, false); assert.deepEqual(state, after);
  assert.deepEqual(restoreGame(copy(state)), state);
});

test('material birth installs paid cognition and transfers actual anatomy, reserves and stationed groups to a persistent mind', () => {
  const state = family(), location = site(state, 'ridge'), group = paidGroup(state, 'warden', 'ridge', { biomass: 20 });
  const anatomyBefore = copy(location.organCosts), bodyCapital = capitalAt(location);
  command(state, 'inheritance-priority', { id: 'explore' });
  command(state, 'inheritance-natives', { id: 'avoid' });
  command(state, 'descendant-create', { siteId: location.id });
  const job = copy(state.descendants.jobs[0]);
  command(state, 'inheritance-priority', { id: 'consume' });
  command(state, 'inheritance-autonomy', { id: 'bound' });
  run(state, 180);
  const record = state.descendants.records[0], mind = state.campaign.daughters[0];
  assert.equal(record.daughterId, mind.id); assert.equal(record.parentId, 'player'); assert.equal(record.siteId, location.id);
  assert.deepEqual(record.inheritance, { priority: 'explore', natives: 'avoid', autonomy: 'free' });
  assert.equal(mind.status, 'independent'); assert.equal(mind.mandate, 'expand');
  assert.deepEqual(mind.holdings, [location.id]); assert.equal(group.actorId, mind.id); assert.equal(group.location.siteId, location.id);
  assert.equal(state.creatures.warden, 0); assert.equal(state.organs.nursery, 0);
  near(record.capital, job.capital); near(record.bodyCapital, bodyCapital + job.capital);
  for (const [id, costs] of Object.entries(anatomyBefore)) if (id !== 'cortex') assert.deepEqual(location.organCosts[id], costs);
  assert.deepEqual(location.organCosts.cortex, [job.capital]);
  assert.ok(record.reserveAtBirth >= job.provision); assert.ok(location.biomass > 0);
  assert.equal(state.governance.agreements.some(a => a.kind === 'daughter-compact' && a.participants.includes(mind.id)), false, 'free birth cannot silently grant central transit or contribution rights');
  near(record.proof.progress, 0); assert.equal(proof(state).qualified, false);
  assert.equal(act(state, 'feed', { siteId: location.id }).ok, false);
  assert.equal(act(state, 'build', { id: 'solar', siteId: location.id }).ok, false);
  assert.equal(act(state, 'mandate-cultivate', { id: mind.id }).ok, false);
  assert.deepEqual(restoreGame(copy(state)), state);
});

test('each of three independent bodies needs its own live observed local metabolism, not a policy switch or daughter total', () => {
  const state = family(['ridge', 'marsh', 'quarry']);
  command(state, 'policy-mind', { id: 'commonwealth' });
  assert.equal(getView(state).descendants.commonwealthQualified, false);
  for (const id of ['ridge', 'marsh', 'quarry']) command(state, 'descendant-create', { siteId: id });
  run(state, 180);
  assert.equal(state.descendants.records.length, 3);
  for (const record of state.descendants.records) near(record.proof.progress, 0);
  anatomy(state, 'quarry', { nursery: 0 });
  const first = proof(state, 'ridge'), opening = site(state, 'ridge').biomass;
  step(state, .25);
  near(proof(state, 'ridge').progress, .25);
  near(proof(state, 'ridge').produced, first.rates.biomassRate * .25);
  near(site(state, 'ridge').biomass - opening, first.rates.biomassRate * .25);
  run(state, 239.75);
  assert.equal(getView(state).descendants.qualifiedCount, 2);
  assert.equal(getView(state).descendants.commonwealthQualified, false);
  assert.equal(proof(state, 'quarry').qualified, false); assert.ok(proof(state, 'quarry').requirements.find(q => q.id === 'nursery' && !q.met));
  anatomy(state, 'quarry', { nursery: 1 });
  run(state, 240);
  assert.equal(getView(state).descendants.qualifiedCount, 3);
  assert.equal(getView(state).descendants.commonwealthQualified, true);
  assert.equal(new Set(state.descendants.records.map(r => r.proof.siteId)).size, 3);
  const before = copy(state); getView(state); assert.deepEqual(state, before);
  assert.deepEqual(restoreGame(copy(state)), state);
});

test('bound inheritance preserves authority rights and cannot qualify until recognition of independence', () => {
  const state = family();
  command(state, 'inheritance-autonomy', { id: 'bound' });
  const { record, mind } = birth(state);
  assert.equal(mind.status, 'entrusted');
  assert.ok(state.governance.agreements.some(a => a.kind === 'daughter-compact' && a.participants.includes(mind.id)));
  run(state, 260);
  near(record.proof.progress, 0); assert.equal(proof(state).qualified, false);
  assert.ok(proof(state).requirements.find(q => q.id === 'independence' && !q.met));
  waitForIdleMind(state, mind);
  const reserves = site(state, 'ridge').biomass, assets = copy(site(state, 'ridge').organCosts);
  command(state, 'daughter-independence', { id: mind.id });
  near(site(state, 'ridge').biomass, reserves); assert.deepEqual(site(state, 'ridge').organCosts, assets);
  run(state, 240);
  assert.equal(proof(state).qualified, true);
  assert.equal(record.inheritance.autonomy, 'bound', 'origin remains recorded after a real change of rights');
  assert.deepEqual(restoreGame(copy(state)), state);
});

test('gifts, civic imports and failed local output interrupt rather than purchase descendant proof', () => {
  const state = family(); const { record, mind } = birth(state);
  run(state, 240); assert.equal(proof(state).qualified, true);
  command(state, 'daughter-gift', { id: mind.id, amount: 60 });
  near(record.proof.progress, 0); near(record.proof.produced, 0);
  run(state, 240); assert.equal(proof(state).qualified, true);
  const location = site(state, 'ridge'); location.owner = 'cities';
  createAccessAgreement(state, 'cities');
  assert.ok(proof(state).rates.imports > 0);
  step(state, .25); near(record.proof.progress, 0);
  assert.equal(proof(state).qualified, false);
  location.owner = null; run(state, 240);
  assert.equal(proof(state).qualified, true);
  anatomy(state, location.id, { feeder: 0, reef: 0 }); location.feedstock = 0;
  step(state, .25); near(record.proof.progress, 0); assert.equal(proof(state).qualified, false);
  assert.deepEqual(restoreGame(copy(state)), state);
});

test('paid military assignments pause local differentiation and restore with their actual reserved material', () => {
  for (const travel of [false, true]) {
    const state = family(['marsh', 'reservoir']);
    const group = paidGroup(state, 'warden', 'marsh', { biomass: 20 });
    command(state, 'descendant-create', { siteId: 'marsh' }); run(state, 10);
    const job = state.descendants.jobs[0], opening = job.progress;
    if (travel) command(state, 'group-move', { id: group.id, siteId: 'reservoir' });
    else command(state, 'operation', { kind: 'defend', siteId: 'marsh', sourceId: 'marsh', groupIds: [group.id], support: 60, withdrawAt: .25 });
    assert.ok(getView(state).descendants.jobs[0].reason);
    assert.deepEqual(restoreGame(copy(state)), state, 'a lawful suspended job is not a corrupt save');
    step(state, .25); near(job.progress, opening);
    command(state, 'descendant-cancel', { id: job.id });
    assert.equal(state.descendants.records.length, 0);
    assert.deepEqual(restoreGame(copy(state)), state);
  }
});

test('birth consumes forecast opening attention and local power, with no unpowered or unfunded progress', () => {
  const state = family(['marsh']);
  // The paid body has maintenance but no spare power for four-energy work.
  anatomy(state, 'marsh', { solar: 0, deepcortex: 1, conduit: 1 });
  command(state, 'descendant-create', { siteId: 'marsh' });
  const job = state.descendants.jobs[0];
  assert.equal(getView(state).descendantRates[job.id].rate, 0);
  run(state, 1); near(job.progress, 0);
  assert.deepEqual(restoreGame(copy(state)), state);
  command(state, 'descendant-cancel', { id: job.id });
  // Two bodies compete for the same three remaining commanded attention.
  const concurrent = family(['marsh', 'ridge']);
  command(concurrent, 'descendant-create', { siteId: 'marsh' });
  command(concurrent, 'descendant-create', { siteId: 'ridge' });
  anatomy(concurrent, 'hollow', { cortex: 1 });
  const [first, second] = concurrent.descendants.jobs;
  step(concurrent, .25);
  near(first.progress, .25); near(second.progress, 0);
  assert.match(getView(concurrent).descendantRates[second.id].reason, /attention/i);
  assert.deepEqual(restoreGame(copy(concurrent)), concurrent);
});

test('local loss destroys committed escrow once and cannot leave a phantom daughter', () => {
  const state = family(['marsh']);
  command(state, 'descendant-create', { siteId: 'marsh' }); run(state, 15);
  const failed = site(state, 'marsh');
  anatomy(state, failed.id, { solar: 0, deepcortex: 12 });
  failed.biomass = 0; failed.feedstock = 0; failed.health = .00001; failed.brownout = 60;
  step(state, .25);
  assert.equal(site(state, 'marsh').owned, false);
  assert.equal(state.descendants.jobs.length, 0); assert.equal(state.descendants.records.length, 0); assert.equal(state.campaign.daughters.length, 0);
  const losses = state.stats.lost, reserve = site(state, 'hollow').biomass;
  descendantsLostSite(state, 'marsh');
  near(state.stats.lost, losses); near(site(state, 'hollow').biomass, reserve);
  assert.deepEqual(restoreGame(copy(state)), state);
});

test('lost and integrated descendants retain ancestry but cannot preserve living commonwealth qualification', () => {
  for (const lost of [false, true]) {
    const state = family(), { mind, record } = birth(state);
    run(state, 240); assert.equal(proof(state).qualified, true);
    if (lost) {
      const location = site(state, 'ridge');
      anatomy(state, location.id, { solar: 0, feeder: 0, reef: 0, deepcortex: 12 });
      location.biomass = 0; location.feedstock = 0; location.health = .00001; location.brownout = 60;
      step(state, .25); assert.equal(mind.status, 'lost'); assert.deepEqual(mind.holdings, []);
    } else {
      waitForIdleMind(state, mind); mind.loyalty = 100; mind.grievance = 0;
      command(state, 'recall', { id: mind.id }); assert.equal(mind.status, 'integrated');
    }
    assert.equal(state.descendants.records[0], record); assert.equal(record.daughterId, mind.id);
    assert.equal(proof(state).qualified, false); near(record.proof.progress, 0);
    assert.deepEqual(restoreGame(copy(state)), state);
  }
});

test('a free descendant does not become the player or lose her reserves when the original core dies', () => {
  const state = family(), { mind } = birth(state);
  run(state, 240);
  const failed = site(state, 'hollow'), assets = copy(site(state, 'ridge').organCosts);
  anatomy(state, failed.id, { solar: 0, deepcortex: 12 });
  failed.biomass = 0; failed.feedstock = 0; failed.health = .00001; failed.brownout = 60;
  const reserve = site(state, 'ridge').biomass, produced = proof(state).rates.biomassRate * .25;
  step(state, .25);
  assert.equal(state.ending.kind, 'extinction'); assert.equal(mind.status, 'independent');
  near(site(state, 'ridge').biomass, reserve + produced); assert.deepEqual(site(state, 'ridge').organCosts, assets);
  assert.deepEqual(restoreGame(copy(state)), state);
});

test('current descendant memories reject forged funding, ancestry, ownership and impossible proof histories', () => {
  const pending = family(); command(pending, 'descendant-create', { siteId: 'ridge' }); run(pending, 30);
  for (const mutate of [
    raw => { delete raw.descendants; },
    raw => { raw.descendants.jobs[0].provision++; },
    raw => { raw.descendants.jobs[0].capital++; raw.descendants.jobs[0].cost++; },
    raw => { raw.descendants.jobs[0].progress = 31; },
    raw => { raw.descendants.jobs[0].anatomy.heart = []; },
    raw => { raw.descendants.jobs[0].siteId = 'hollow'; },
    raw => { raw.descendants.jobs.push(copy(raw.descendants.jobs[0])); },
  ]) { const raw = copy(pending); mutate(raw); assert.throws(() => restoreGame(raw)); }
  const state = family(); birth(state); run(state, 240);
  for (const mutate of [
    raw => { raw.descendants.records = []; },
    raw => { raw.descendants.records[0].daughterId = 'daughter-other'; },
    raw => { raw.descendants.records[0].parentId = raw.descendants.records[0].daughterId; },
    raw => { raw.descendants.records[0].bodyCapital++; },
    raw => { raw.descendants.records[0].inheritance.autonomy = 'anything'; },
    raw => { raw.descendants.records[0].proof.siteId = 'hollow'; },
    raw => { raw.descendants.records[0].proof.progress = 241; },
    raw => { raw.descendants.records[0].proof.qualifiedAt = 240; },
    raw => { raw.descendants.records[0].proof.produced = 121; },
    raw => { raw.descendants.records[0].bornAt = raw.elapsed; },
    raw => { raw.descendants.records.push(copy(raw.descendants.records[0])); },
  ]) { const raw = copy(state); mutate(raw); assert.throws(() => restoreGame(raw)); }
  assert.deepEqual(restoreGame(copy(state)), state);
});

test('legacy versions one through six create no descendant bodies, ancestry or qualification', () => {
  const state = family(), original = copy(state);
  for (let version = 1; version <= 6; version++) {
    const restored = restoreDescendants({ version, records: [{ invented: true }] }, state, true);
    assert.deepEqual(restored, createDescendants()); assert.deepEqual(state, original);
  }
  const raw = copy(state); raw.version = 6; delete raw.descendants; delete raw.settlements;
  const migrated = restoreGame(raw);
  assert.deepEqual(migrated.descendants, createDescendants());
  assert.deepEqual(migrated.campaign.daughters, state.campaign.daughters);
  for (const location of state.sites) { near(site(migrated, location.id).biomass, location.biomass); assert.deepEqual(site(migrated, location.id).organCosts, location.organCosts); }
  assert.deepEqual(restoreGame(copy(migrated)), migrated);
});

test('personal inherited priorities drive local metabolism and native commitments after the parent changes direction', () => {
  const state = family(['ridge', 'marsh']);
  command(state, 'inheritance-priority', { id: 'consume' });
  command(state, 'inheritance-natives', { id: 'avoid' });
  command(state, 'descendant-create', { siteId: 'ridge' });
  command(state, 'inheritance-priority', { id: 'cultivate' });
  command(state, 'inheritance-natives', { id: 'partner' });
  command(state, 'descendant-create', { siteId: 'marsh' });
  run(state, 180);
  const consumption = state.campaign.daughters.find(d => d.siteId === 'ridge'), partnership = state.campaign.daughters.find(d => d.siteId === 'marsh');
  assert.equal(consumption.mandate, 'expand'); assert.equal(partnership.mandate, 'shelter');
  const f = getView(state);
  near(f.siteRates.ridge.gather, f.siteRates.marsh.gather * 2, 'a consume heir applies 1.6x and a cultivate heir applies .8x to the same physical feeders');
  command(state, 'policy-feed', { id: 'consume' });
  near(getView(state).siteRates.marsh.gather, f.siteRates.marsh.gather, 'the parent cannot silently rewrite her personal metabolism');
  assert.equal(act(state, 'mandate-expand', { id: partnership.id }).ok, false);
  assert.deepEqual(restoreGame(copy(state)), state);
});

test('abandoning funded differentiation destroys escrow without refund or body duplication', () => {
  const state = family(); command(state, 'descendant-create', { siteId: 'ridge' }); run(state, 45);
  const job = state.descendants.jobs[0], local = site(state, 'ridge').biomass, central = site(state, 'hollow').biomass, lost = state.stats.lost, body = capitalAt(site(state, 'ridge'));
  command(state, 'descendant-abandon', { id: job.id });
  near(site(state, 'ridge').biomass, local); near(site(state, 'hollow').biomass, central);
  near(state.stats.lost - lost, job.provision + job.capital + .75 * job.fee);
  near(capitalAt(site(state, 'ridge')), body); assert.equal(state.campaign.daughters.length, 0); assert.equal(state.descendants.records.length, 0);
  assert.deepEqual(restoreGame(copy(state)), state);
});

test('passenger landing and collective settlement cannot race an allocated descendant body in either direction', () => {
  const state = mobileBody();
  command(state, 'ark-load', { id: 'people' });
  for (let i = 0; i < 5; i++) command(state, 'ark-load', { id: 'biomass' });
  command(state, 'voyage', { id: 'cinderbelt' }); run(state, 240);
  const target = site(state, 'cinderbelt'); target.biomass = 1000;
  anatomy(state, target.id, { nursery: 1, reef: 1, solar: 1 }); state.selectedSite = target.id;
  command(state, 'descendant-create', { siteId: target.id });
  const before = copy(state);
  for (const [action, payload] of [['settle-passengers', {}], ['settlement-start', { partnerId: 'directorate' }]]) {
    const result = act(state, action, payload);
    assert.equal(result.ok, false); assert.match(result.message, /descendant/i);
    assert.deepEqual(state, before, 'refusal leaves located passengers, ownership and escrow unchanged');
  }
  assert.match(getView(state).late.ark.settleReason, /descendant/i);
  assert.deepEqual(restoreGame(copy(state)), state);
  command(state, 'descendant-cancel', { id: state.descendants.jobs[0].id });
  fundInstitution(state, 'directorate', 200);
  command(state, 'settlement-start', { partnerId: 'directorate' });
  const shared = copy(state), result = act(state, 'descendant-create', { siteId: target.id });
  assert.equal(result.ok, false); assert.match(result.message, /uninhabited|settlement|civic/i);
  assert.deepEqual(state, shared); assert.equal(state.descendants.jobs.length, 0);
  assert.deepEqual(restoreGame(copy(state)), state);
});

test('birth-time ancestry survives rolling daughter memories and older births migrate without invented history', () => {
  const state = family(); state.name = 'Undertow';
  const { record, mind } = birth(state);
  assert.match(record.ancestry, /Inherited from Undertow: Ilya/);
  assert.match(record.ancestry, /Leth: aided/);
  assert.match(record.ancestry, /0 earlier materially founded births/);
  const remembered = record.ancestry;
  mind.history = Array.from({ length: 40 }, (_, i) => ({ time: state.elapsed, text: `A later decision ${i}.` }));
  state.campaign.city.status = 'consumed';
  const restored = restoreDescendants(copy(state.descendants), state);
  assert.equal(restored.records[0].ancestry, remembered);
  const old = copy(state.descendants); old.version = 1; delete old.records[0].ancestry;
  const migrated = restoreDescendants(old, state);
  assert.equal(migrated.version, 2); assert.equal(migrated.records[0].ancestry, null);
  assert.deepEqual(migrated.records[0].inheritance, record.inheritance);
  for (const value of ['', 12, 'x'.repeat(1001)]) { const malformed = copy(state.descendants); malformed.records[0].ancestry = value; assert.throws(() => restoreDescendants(malformed, state)); }
});
