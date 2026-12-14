import { step, resolveSupplementalStory } from './helpers/story-driver.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, act, getView, restoreGame } from '../src/engine.js';
import { SITES as BASIN } from '../src/content.js';
import { delegatedRegion, preparedRegion, waitForIdleMind, site, command, run, near, anatomy } from './helpers/governance-fixture.js';
import { paidGroup } from './helpers/force-fixtures.js';
import { createAccessAgreement } from '../src/governance.js';

const copy = value => structuredClone(value);
const capital = location => Object.values(location.organCosts).flat().reduce((total, paid) => total + paid, 0) + location.infrastructureCost;

test('paid delegation creates a persistent mind with actual anatomy, reserves, and stationed bodies', () => {
  const { state, mind, group } = delegatedRegion({ stationedBody: true });
  assert.equal(mind.status, 'entrusted');
  assert.deepEqual(mind.holdings, ['marsh']);
  assert.equal(group.actorId, mind.id);
  assert.deepEqual(group.location, { kind: 'site', siteId: 'marsh' });
  assert.deepEqual(group.capital, [70]);
  assert.ok(site(state, 'marsh').biomass > 0);
  assert.ok(capital(site(state, 'marsh')) > 0);
  assert.equal(state.creatures.warden, 0, 'her transferred group no longer counts as a player-controlled body');
  near(state.biomass, site(state).biomass, 'her reserve is not spendable central biomass');
  assert.equal(state.organs.nursery, 0, 'her anatomy cannot satisfy a central construction prerequisite');
  assert.ok(mind.history.length > 0, 'the actor retains the provenance of her first authority');
  assert.deepEqual(restoreGame(copy(state)), state);
});

test('independence preserves the same actor and her material assets without giving the player command', () => {
  const { state, mind, group } = delegatedRegion({ stationedBody: true });
  waitForIdleMind(state, mind);
  const id = mind.id, reserves = site(state, 'marsh').biomass;
  const organs = copy(site(state, 'marsh').organs), paid = copy(site(state, 'marsh').organCosts);
  const project = copy(mind.project), groupCapital = [...group.capital];
  command(state, 'daughter-independence', { id });
  assert.equal(state.campaign.daughters.find(actor => actor.id === id), mind);
  assert.equal(mind.status, 'independent');
  near(site(state, 'marsh').biomass, reserves);
  assert.deepEqual(site(state, 'marsh').organs, organs);
  assert.deepEqual(site(state, 'marsh').organCosts, paid);
  assert.deepEqual(mind.project, project);
  assert.equal(group.actorId, id); assert.deepEqual(group.capital, groupCapital);
  for (const [action, payload] of [
    ['feed', { siteId: 'marsh' }], ['build', { id: 'feeder', siteId: 'marsh' }],
    ['creature', { id: 'scout', siteId: 'marsh' }], ['reabsorb', { id: 'collector', siteId: 'marsh' }],
    ['reserve', { value: 40, siteId: 'marsh' }], ['supply', { siteId: 'marsh' }],
    ['group-move', { groupId: group.id, siteId: 'hollow' }], ['group-supply', { groupId: group.id }],
    ['operation', { kind: 'defend', sourceId: 'marsh', siteId: 'marsh', groupIds: [group.id], support: 40 }],
  ]) {
    const before = copy(state), result = act(state, action, payload);
    assert.equal(result.ok, false, `${action} must respect independent authority`);
    assert.deepEqual(state, before, `${action} refusal must not take assets or reassign the actor`);
  }
  assert.deepEqual(restoreGame(copy(state)), state);
});

test('an independent mind negotiates real contributions and can refuse commands and reintegration', () => {
  const { state, mind, group } = delegatedRegion({ stationedBody: true });
  waitForIdleMind(state, mind);
  command(state, 'daughter-independence', { id: mind.id });
  assert.equal(act(state, 'recall', { id: mind.id }).ok, false, 'initial trust does not establish independent consent to integration');
  assert.equal(act(state, 'mandate-expand', { id: mind.id }).ok, false, 'an independent actor chooses her own priorities');
  const oldAgreements = state.governance.agreements.filter(a => a.kind === 'daughter-compact' && a.participants.includes(mind.id));
  assert.ok(oldAgreements.every(a => a.status !== 'active'));
  const forecastBefore = getView(state);
  assert.equal(forecastBefore.transfers.some(t => t.from === 'marsh' || t.to === 'marsh'), false, 'recognition ends inherited access and extraction');
  const central = site(state).biomass, local = site(state, 'marsh').biomass;
  command(state, 'daughter-compact', { id: mind.id });
  near(site(state).biomass, central - 60); near(site(state, 'marsh').biomass, local + 60);
  const compact = state.governance.agreements.find(a => a.kind === 'daughter-compact' && a.status === 'active' && a.participants.includes(mind.id));
  assert.ok(compact);
  assert.equal(group.actorId, mind.id, 'a transit agreement does not transfer her bodies');
  assert.equal(act(state, 'mandate-cultivate', { id: mind.id }).ok, false);
  const before = copy(state);
  assert.equal(act(state, 'daughter-compact', { id: mind.id }).ok, false);
  assert.deepEqual(state, before, 'repeated negotiation cannot charge or grant a duplicate compact');
  command(state, 'daughter-gift', { id: mind.id, amount: 200 });
  waitForIdleMind(state, mind);
  const integrationStock = site(state).biomass, ownedCapital = capital(site(state, 'marsh'));
  command(state, 'recall', { id: mind.id });
  near(site(state).biomass, integrationStock - 80);
  assert.equal(mind.status, 'integrated');
  assert.equal(state.campaign.daughters.find(actor => actor.id === mind.id), mind, 'integration retains the person and her history');
  assert.equal(group.actorId, 'player');
  near(capital(site(state, 'marsh')), ownedCapital);
  const completed = copy(state);
  assert.equal(act(state, 'recall', { id: mind.id }).ok, false);
  assert.deepEqual(state, completed, 'consented integration is not repeatable spending or asset creation');
  assert.deepEqual(restoreGame(copy(state)), state);
});

test('shared construction reserves both actual contributions and termination returns each unspent share once', () => {
  const { state, mind } = delegatedRegion();
  const central = site(state).biomass, local = site(state, 'marsh').biomass;
  command(state, 'joint-project', { id: 'joint-grid', siteId: 'marsh', partnerId: mind.id });
  near(site(state).biomass, central - 200); near(site(state, 'marsh').biomass, local - 120);
  const agreement = state.governance.agreements.find(a => a.kind === 'joint-project');
  assert.deepEqual(agreement.contributions.map(c => [c.actorId, c.amount, c.refunded]), [['player', 200, 0], [mind.id, 120, 0]]);
  assert.equal(agreement.project.cost, 320);
  run(state, 20);
  assert.ok(agreement.project.progress > 0 && agreement.project.progress < agreement.project.duration);
  assert.deepEqual(restoreGame(copy(state)), state);
  const fraction = 1 - agreement.project.progress / agreement.project.duration;
  const centralBefore = site(state).biomass, localBefore = site(state, 'marsh').biomass;
  command(state, 'agreement-terminate', { id: agreement.id });
  near(site(state).biomass - centralBefore, 200 * fraction);
  near(site(state, 'marsh').biomass - localBefore, 120 * fraction);
  assert.equal(agreement.asset, null);
  assert.equal(agreement.status, 'terminated');
  const after = copy(state);
  assert.equal(act(state, 'agreement-terminate', { id: agreement.id }).ok, false);
  assert.deepEqual(state, after, 'unspent contributions cannot be recovered twice');
  assert.deepEqual(restoreGame(copy(state)), state);
});

test('a daughter researches and expands through her own paid local commitments', () => {
  const { state, mind } = delegatedRegion();
  site(state, 'reservoir').discovered = true;
  command(state, 'mandate-expand', { id: mind.id });
  const observedKinds = new Set(), completedKnowledge = [];
  let expansion;
  for (let elapsed = 0; elapsed < 1200 && mind.holdings.length < 2; elapsed += .25) {
    const previous = mind.project, beforeKnowledge = [...mind.discoveries];
    const forecast = getView(state), opening = new Map(mind.holdings.map(id => [id, site(state, id).biomass]));
    step(state, .25);
    if (!previous && mind.project) {
      const project = mind.project, localRate = forecast.siteRates[project.siteId];
      const expected = opening.get(project.siteId) + (localRate.biomassRate + localRate.importRate - localRate.transfer) * .25 - project.cost;
      near(site(state, project.siteId).biomass, expected, 'every autonomous reservation is deducted from its actual local source');
      observedKinds.add(project.kind);
      if (project.kind === 'expand') expansion = copy(project);
    }
    for (const id of mind.discoveries.filter(id => !beforeKnowledge.includes(id))) completedKnowledge.push(id);
  }
  assert.ok(observedKinds.has('research'));
  assert.ok(observedKinds.has('expand'));
  assert.ok(['ecology', 'coordination', 'propagation'].every(id => mind.discoveries.includes(id)));
  assert.ok(completedKnowledge.includes('propagation'));
  assert.equal(state.discoveries.includes('propagation'), false, 'her innovation is not granted to the central mind for free');
  assert.equal(mind.holdings.length, 2);
  assert.equal(expansion.cost, 200);
  const root = site(state, expansion.target);
  near(root.biomass, 54, 'the balance of the same 200 becomes opening local reserve');
  near(capital(root), 146);
  assert.equal(root.organs.heart, 1);
  assert.equal(root.owner, null, 'her unclaimed expansion invents no civic ownership transfer');
  assert.equal(act(state, 'build', { id: 'feeder', siteId: root.id }).ok, false, 'authority follows the actor into every expanded holding');
  assert.deepEqual(restoreGame(copy(state)), state);
});

test('version-one through version-four memories migrate agreements and daughter identity without inventing capital', () => {
  for (const version of [1, 2, 3, 4]) {
    const legacy = version === 1 ? createGame() : preparedRegion();
    legacy.version = version; delete legacy.governance;
    if (version === 1) { delete legacy.campaign; legacy.sites = legacy.sites.filter(location => BASIN.some(definition => definition.id === location.id)); }
    if (version < 3) { delete legacy.sibling; delete legacy.late; }
    if (version < 4) delete legacy.forces;
    let actor, body;
    if (version > 1) {
      actor = { id: 'daughter-p17', name: 'Aster', siteId: 'marsh', mandate: 'cultivate', loyalty: 80, contributed: 3, project: null, decisions: 2 };
      legacy.campaign.daughters.push(actor);
      legacy.campaign.factions.cities.treaty = true;
      if (version === 4) { body = paidGroup(legacy, 'warden', 'marsh', { biomass: 20 }); body.actorId = actor.id; legacy.creatures.warden = 0; }
    }
    const stocks = legacy.sites.map(location => [location.id, location.biomass, capital(location)]);
    const spent = legacy.stats.spent;
    const restored = restoreGame(legacy);
    assert.equal(restored.version, createGame().version);
    for (const [id, reserve, tissue] of stocks) { near(site(restored, id).biomass, reserve); near(capital(site(restored, id)), tissue); }
    near(restored.stats.spent, spent);
    if (actor) {
      const current = restored.campaign.daughters.find(mind => mind.id === actor.id);
      assert.equal(current.name, actor.name); assert.equal(current.status, 'entrusted'); assert.deepEqual(current.holdings, ['marsh']);
      assert.ok(restored.governance.agreements.some(a => a.kind === 'daughter-compact' && a.participants.includes(actor.id)));
      assert.ok(restored.governance.agreements.some(a => a.kind === 'access' && a.participants.includes('cities')));
      if (body) assert.deepEqual(restored.forces.groups.find(group => group.id === body.id), body);
    }
    assert.deepEqual(restoreGame(copy(restored)), restored);
  }
});

test('native governance imports reject corrupt ownership, actor identities, and committed contributions', () => {
  const { state, mind } = delegatedRegion({ stationedBody: true });
  command(state, 'joint-project', { id: 'joint-grid', siteId: 'marsh', partnerId: mind.id });
  const shared = raw => raw.governance.agreements.find(a => a.kind === 'joint-project');
  for (const mutate of [
    raw => { delete raw.governance; },
    raw => { raw.campaign.daughters[0].holdings.push('marsh'); },
    raw => { raw.campaign.daughters[0].holdings.push('invented'); },
    raw => { raw.campaign.daughters[0].holdings.push('quarry'); },
    raw => { raw.campaign.daughters[0].discoveries.push('invented'); },
    raw => { raw.campaign.daughters[0].status = 'imaginary'; },
    raw => { raw.campaign.daughters[0].spent = Infinity; },
    raw => { raw.campaign.daughters.push(copy(raw.campaign.daughters[0])); },
    raw => { raw.forces.groups[0].actorId = 'daughter-missing'; },
    raw => { raw.governance.agreements.push(copy(raw.governance.agreements[0])); },
    raw => { shared(raw).participants[1] = 'daughter-missing'; },
    raw => { shared(raw).contributions[1].amount = 121; },
    raw => { shared(raw).contributions[0].refunded = 1; },
    raw => { shared(raw).project.cost = 319; },
    raw => { shared(raw).project.progress = 181; },
    raw => { shared(raw).asset = { kind: 'joint-grid', siteId: 'marsh', capital: 320 }; },
  ]) {
    const invalid = copy(state); mutate(invalid);
    assert.throws(() => restoreGame(invalid));
  }
  assert.deepEqual(restoreGame(copy(state)), state);
});

test('a shared asset pauses on withdrawn consent, resumes after paid repair, and never grants duplicate output', () => {
  const state = preparedRegion(); state.campaign.act = 3;
  const coast = site(state, 'coast'); Object.assign(coast, { owned: true, discovered: true, biomass: 500 });
  const faction = state.campaign.factions.cities; faction.relation = 60; faction.cooldown = 10000;
  createAccessAgreement(state, 'cities');
  paidGroup(state, 'envoy', 'coast', { biomass: 20 });
  command(state, 'joint-project', { id: 'joint-grid', siteId: 'coast', partnerId: 'cities' });
  const agreement = state.governance.agreements.find(a => a.kind === 'joint-project');
  run(state, 30);
  const progress = agreement.project.progress;
  const access = state.governance.agreements.find(a => a.kind === 'access' && a.status === 'active');
  command(state, 'agreement-terminate', { id: access.id });
  run(state, 5);
  assert.equal(agreement.status, 'breached'); near(agreement.project.progress, progress);
  assert.equal(agreement.asset, null);
  assert.deepEqual(restoreGame(copy(state)), state);
  command(state, 'treaty', { id: 'cities' }); run(state, 65);
  assert.equal(faction.treaty, true);
  const reserve = site(state).biomass, partnerReserve = faction.biomass;
  command(state, 'agreement-compensate', { id: agreement.id });
  near(site(state).biomass, reserve - 100); near(faction.biomass, partnerReserve + 100);
  near(agreement.project.progress, progress, 'compensation preserves the funded work instead of restarting it');
  run(state, 200);
  assert.equal(agreement.asset.capital, 320);
  near(agreement.project.progress, agreement.project.duration);
  const supply = getView(state).siteRates.coast.supply, beforeDuplicate = copy(state);
  assert.equal(act(state, 'joint-project', { id: 'joint-grid', siteId: 'coast', partnerId: 'cities' }).ok, false);
  assert.deepEqual(state, beforeDuplicate);
  command(state, 'agreement-terminate', { id: agreement.id });
  near(getView(state).siteRates.coast.supply, supply - 8, 'ending participation removes exactly the agreed energy benefit');
  assert.equal(agreement.asset.capital, 320, 'completed paid infrastructure remains historical capital, not a new cash refund');
  assert.deepEqual(restoreGame(copy(state)), state);
});

test('a funded planetary project needs her land permission and transit, and refunds its actual central payer', () => {
  const { state, mind } = delegatedRegion();
  waitForIdleMind(state, mind);
  command(state, 'daughter-independence', { id: mind.id });
  state.campaign.act = 4; state.discoveries.push('planetary_metabolism');
  anatomy(state, 'marsh', { conduit:2, solar: 1 });
  assert.equal(act(state, 'megaproject', { id: 'crown_array', siteId: 'marsh' }).ok, false);
  command(state, 'land-permission', { siteId: 'marsh', purpose: 'infrastructure' });
  assert.equal(act(state, 'megaproject', { id: 'crown_array', siteId: 'marsh' }).ok, false, 'permission alone cannot create a central funding route');
  command(state, 'daughter-compact', { id: mind.id });
  const central = site(state).biomass, local = site(state, 'marsh').biomass;
  command(state, 'megaproject', { id: 'crown_array', siteId: 'marsh' });
  const project = state.projects.find(p => p.kind === 'megaproject');
  assert.equal(project.siteId, 'marsh'); assert.equal(project.fundingSiteId, 'hollow');
  near(site(state).biomass, central - 1100); near(site(state, 'marsh').biomass, local);
  run(state, 10);
  assert.ok(project.progress > 0);
  assert.deepEqual(restoreGame(copy(state)), state);
  const permit = state.governance.agreements.find(a => a.kind === 'land-permission' && a.status === 'active');
  command(state, 'agreement-terminate', { id: permit.id });
  const progress = project.progress; run(state, 5);
  near(project.progress, progress); assert.ok(project.blockedReason);
  const beforeCancel = site(state).biomass, hers = site(state, 'marsh').biomass;
  command(state, 'cancel', { id: project.id });
  near(site(state).biomass, beforeCancel + 1100 * (1 - progress / project.duration));
  near(site(state, 'marsh').biomass, hers, 'her local account is neither charged nor gifted the central refund');
  assert.deepEqual(restoreGame(copy(state)), state);
});

test('an independent daughter without continuity consent is not annexed when the primary heart dies', () => {
  const { state, mind, group } = delegatedRegion({ stationedBody: true });
  waitForIdleMind(state, mind);
  command(state, 'daughter-independence', { id: mind.id });
  state.actors.directorate.defeated = false;
  state.actors.directorate.assault = .25;
  state.actors.directorate.knownSites = ['hollow'];
  step(state, .25);
  assert.equal(state.event.siteId, 'hollow');
  const reserve = site(state, 'marsh').biomass, project = copy(mind.project), holdings = [...mind.holdings];
  command(state, 'choice', { id: 'withdraw' });
  assert.equal(state.ending.kind, 'extinction', 'another sovereign mind is not an automatic continuation of the protagonist');
  assert.equal(mind.status, 'independent'); assert.equal(group.actorId, mind.id);
  near(site(state, 'marsh').biomass, reserve);
  assert.deepEqual(mind.project, project); assert.deepEqual(mind.holdings, holdings);
  assert.equal(site(state, 'marsh').owned, true, 'her surviving body and identity remain in the world record');
  assert.deepEqual(restoreGame(copy(state)), state);
});

test('a regional attack cannot give the player an order to sacrifice an independent body and seize its reserve', () => {
  const { state, mind } = delegatedRegion();
  waitForIdleMind(state, mind);
  command(state, 'daughter-independence', { id: mind.id });
  Object.assign(state.actors.directorate, { defeated: false, assault: .25, knownSites: ['marsh'] });
  const central = site(state).biomass;
  step(state, .25);
  assert.equal(state.event, null, 'the daughter resolves her own defense without a player destruction order');
  near(site(state).biomass, central, 'her defense or loss cannot gift the player an unagreed reserve');
  assert.deepEqual(restoreGame(copy(state)), state);
});

test('destroying a shared construction or completed asset records its capital loss once and cannot refund it', () => {
  for (const age of [20, 200]) {
    const { state, mind } = delegatedRegion();
    command(state, 'joint-project', { id: 'joint-grid', siteId: 'marsh', partnerId: mind.id });
    const agreement = state.governance.agreements.find(a => a.kind === 'joint-project');
    run(state, age);
    assert.equal(!!agreement.asset, age === 200);
    const compact = state.governance.agreements.find(a => a.kind === 'daughter-compact' && a.status === 'active');
    command(state, 'agreement-terminate', { id: compact.id });
    anatomy(state, 'marsh', { deepcortex: 12 });
    Object.assign(site(state, 'marsh'), { health: .000001, brownout: 60 });
    const lost = state.stats.lost;
    const rate = getView(state).siteRates.marsh;
    assert.ok(rate.maintenanceDeficit > 0);
    const expected = site(state, 'marsh').biomass + rate.biomassRate * .25 + capital(site(state, 'marsh')) + (mind.project?.cost || 0) + 320;
    step(state, .25);
    assert.equal(site(state, 'marsh').owned, false);
    assert.equal(mind.status, 'lost');
    near(state.stats.lost - lost, expected);
    assert.equal(agreement.status, 'terminated');
    if (agreement.asset) assert.equal(agreement.asset.lost, true);
    const central = site(state).biomass;
    assert.equal(act(state, 'agreement-compensate', { id: agreement.id }).ok, false);
    assert.equal(act(state, 'agreement-terminate', { id: agreement.id }).ok, false);
    near(site(state).biomass, central, 'lost funded shares cannot return to a surviving account');
    assert.deepEqual(restoreGame(copy(state)), state);
    step(state, .25);
    near(state.stats.lost - lost, expected, 'destruction is not charged a second time');
  }
});

test('consenting integration settles both unfinished shares into their actual original accounts once', () => {
  const { state, mind } = delegatedRegion();
  waitForIdleMind(state, mind);
  command(state, 'joint-project', { id: 'joint-grid', siteId: 'marsh', partnerId: mind.id });
  const agreement = state.governance.agreements.find(a => a.kind === 'joint-project');
  command(state, 'recall', { id: mind.id });
  const opening = new Map(['hollow', 'marsh'].map(id => [id, site(state, id).biomass]));
  const forecast = getView(state), recovered = state.stats.recovered, lost = state.stats.lost;
  step(state, .25);
  for (const [id, refund] of [['hollow', 200], ['marsh', 120]]) {
    const rate = forecast.siteRates[id];
    const freight = forecast.transfers.reduce((sum, transfer) => sum + (transfer.to === id ? transfer.rate : transfer.from === id ? -transfer.rate : 0), 0);
    near(site(state, id).biomass, opening.get(id) + (rate.biomassRate + freight) * .25 + refund);
  }
  assert.equal(agreement.status, 'terminated'); assert.equal(agreement.asset, null);
  assert.deepEqual(agreement.contributions.map(c => c.refunded), [200, 120]);
  near(state.stats.recovered - recovered, 320); near(state.stats.lost, lost);
  step(state, .25); near(state.stats.recovered - recovered, 320, 'automatic settlement cannot run twice');
  assert.deepEqual(restoreGame(copy(state)), state);
});

test('expiry settles only unworked shared capital and records abandoned work as a material loss', () => {
  const { state, mind } = delegatedRegion();
  command(state, 'joint-project', { id: 'joint-grid', siteId: 'marsh', partnerId: mind.id });
  const agreement = state.governance.agreements.find(a => a.kind === 'joint-project');
  run(state, 45);
  assert.ok(agreement.project.progress > 0 && !agreement.asset);
  const fraction = 1 - agreement.project.progress / agreement.project.duration;
  // Isolate a deadline whose construction was interrupted for most of its term.
  state.elapsed += agreement.terms.duration;
  agreement.elapsed = agreement.terms.duration - .25;
  const lost = state.stats.lost, recovered = state.stats.recovered;
  step(state, .25);
  assert.equal(agreement.status, 'completed'); assert.equal(agreement.asset, null);
  near(agreement.contributions[0].refunded, 200 * fraction);
  near(agreement.contributions[1].refunded, 120 * fraction);
  near(state.stats.lost - lost, 320 * (1 - fraction));
  near(state.stats.recovered - recovered, 200 * fraction);
  assert.deepEqual(restoreGame(copy(state)), state);
  step(state, .25); near(state.stats.lost - lost, 320 * (1 - fraction));
  near(state.stats.recovered - recovered, 200 * fraction);
});

test('delegation and consented reintegration transfer the occupation to its actual local garrison', () => {
  const state = preparedRegion(), region = site(state, 'marsh');
  region.administration = 'rule';
  const occupation = { siteId: region.id, actorId: 'player', previousOwner: null, resistance: 35, establishedAt: state.elapsed };
  state.forces.occupations.push(occupation);
  const group = paidGroup(state, 'warden', region.id, { count: 3, biomass: 30 });
  command(state, 'delegate', { siteId: region.id });
  for (let i = 0; i < 720 && !state.campaign.daughters.length; i++) step(state, .25);
  const mind = state.campaign.daughters[0]; assert.ok(mind);
  assert.equal(occupation.actorId, mind.id); assert.equal(group.actorId, mind.id);
  const report = getView(state).forces.occupations[0]; assert.ok(report.garrison >= report.required);
  const resistance = occupation.resistance; step(state, .25);
  near(occupation.resistance, resistance - .01, 'her supplied garrison restrains resistance');
  assert.deepEqual(restoreGame(copy(state)), state);
  waitForIdleMind(state, mind); command(state, 'recall', { id: mind.id });
  assert.equal(occupation.actorId, 'player'); assert.equal(group.actorId, 'player');
  assert.deepEqual(restoreGame(copy(state)), state);
});

test('root expansion needs agreed transit through the neighboring autonomous body throughout construction', () => {
  const { state, mind } = delegatedRegion();
  waitForIdleMind(state, mind); command(state, 'daughter-independence', { id: mind.id });
  site(state, 'reservoir').discovered = true;
  const original = site(state).biomass;
  assert.equal(act(state, 'colonize', { siteId: 'reservoir' }).ok, false);
  near(site(state).biomass, original);
  command(state, 'daughter-compact', { id: mind.id });
  command(state, 'colonize', { siteId: 'reservoir' });
  const project = state.projects.find(p => p.kind === 'colonize');
  run(state, 10); assert.ok(project.progress > 0);
  const compact = state.governance.agreements.find(a => a.kind === 'daughter-compact' && a.status === 'active');
  command(state, 'agreement-terminate', { id: compact.id });
  const progress = project.progress; run(state, 50);
  near(project.progress, progress); assert.equal(site(state, 'reservoir').owned, false);
  assert.match(project.blockedReason, /route/);
  const stock = site(state).biomass;
  command(state, 'cancel', { id: project.id });
  near(site(state).biomass - stock, project.cost * (1 - progress / project.duration));
  assert.deepEqual(restoreGame(copy(state)), state);
});

test('advance stops at shared completion while respecting the previous pause', () => {
  const state = preparedRegion(); state.campaign.act = 3;
  Object.assign(site(state, 'coast'), { owned: true, discovered: true, biomass: 500 });
  for (const faction of Object.values(state.campaign.factions)) faction.cooldown = 10000;
  state.campaign.factions.cities.relation = 60; createAccessAgreement(state, 'cities');
  command(state, 'joint-project', { id: 'joint-grid', siteId: 'coast', partnerId: 'cities' });
  const agreement = state.governance.agreements.find(a => a.kind === 'joint-project');
  state.paused = true; const start = state.elapsed;
  command(state, 'next');
  for(let n=0;n<40&&!agreement.asset;n++){resolveSupplementalStory(state);state.paused=true;command(state,'next');}
  assert.equal(state.paused, true); assert.ok(agreement.asset);
  near(state.elapsed - start, agreement.project.duration);
  assert.deepEqual(restoreGame(copy(state)), state);
});

test('joint construction and field operations share opening attention without creating unpaid progress', () => {
  const { state, mind } = delegatedRegion();
  anatomy(state, 'hollow', { cortex: 2 });
  const group = paidGroup(state, 'warden', 'hollow', { count: 2, biomass: 30 });
  command(state, 'joint-project', { id: 'joint-grid', siteId: 'marsh', partnerId: mind.id });
  command(state, 'joint-project', { id: 'watershed', siteId: 'marsh', partnerId: mind.id });
  command(state, 'operation', { kind: 'defend', sourceId: 'hollow', siteId: 'hollow', groupIds: [group.id], support: 40 });
  const operation = state.forces.operations.at(-1);
  anatomy(state, 'hollow', { cortex: 1 });
  const projects = state.governance.agreements.filter(a => a.kind === 'joint-project').map(a => a.project);
  const before = projects.map(p => p.progress), progress = operation.progress, support = operation.support;
  step(state, .25);
  projects.forEach((project, index) => assert.ok(project.progress > before[index]));
  near(operation.progress, progress, 'the field operation receives no duplicated attention');
  assert.ok(operation.support < support, 'committed forces still consume real field provisions while waiting');
  assert.deepEqual(restoreGame(copy(state)), state);
});
