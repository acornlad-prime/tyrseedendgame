import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createGame, act, restoreGame, DISCOVERIES } from '../src/engine.js';
import { createAccessAgreement, newDaughter } from '../src/governance.js';
import { anatomy } from './helpers/mobility-fixture.js';
import { paidGroup } from './helpers/force-fixtures.js';
import { experienceBodySpecimenModel } from '../src/experience-body.js';
import { PublicCampaign, runFreshOpening, at, view, near, chooseBond, sha } from '../scripts/experience-campaign-acceptance.mjs';

// PREPARED NATIVE SCENARIOS. This factory explicitly supplies starting knowledge,
// tissue, stores, civic access and optional deployed people. These are not earned
// campaign outcomes. Every subsequent change uses public act/step, including all
// new research, surveys, installations, meals, relationships and undertakings.
function prepared({ origin = 'hollow', occupied = [], daughter = false, group = null, descendants = false, vesselSource = null, sourceStock = 5000 } = {}) {
  const s = createGame(origin);
  s.campaign.act = descendants || vesselSource ? 5 : 4; s.campaign.path = 'partnership'; s.campaign.city.status = 'aided';
  s.flags = { encounter: true, echo: true, pactOffered: true };
  s.actors.directorate.defeated = true; s.discoveries = DISCOVERIES.map(d => d.id);
  for (const site of s.sites) if (site.act < 5) site.discovered = true;
  for (const id of ['hollow', 'marsh', 'quarry', 'reservoir', 'city', 'metropolis', 'granary', 'floodplain', 'coast', ...(vesselSource ? ['cinderbelt', 'pelagos'] : [])]) {
    Object.assign(at(s, id), { owned: true, discovered: true, biomass: 12000 });
    anatomy(s, id, { heart: 1, feeder: 2, collector: 3, cortex: 3, senses: 1, conduit: 3, solar: 1 });
  }
  for (const [id, f] of Object.entries(s.campaign.factions)) { f.relation = 80; f.biomass = 12000; createAccessAgreement(s, id); }
  for (const siteId of occupied) {
    at(s, siteId).administration = 'rule';
    s.forces.occupations.push({ siteId, actorId: 'player', previousOwner: at(s, siteId).owner, resistance: 25, establishedAt: 0 });
    paidGroup(s, 'colossus', siteId, { biomass: 300 });
  }
  if (daughter) {
    for (const [index, siteId] of ['reservoir', 'quarry'].entries()) {
      const d = newDaughter(s, `daughter-${index + 1}`, at(s, siteId));
      Object.assign(d, { status: 'independent', holdings: [siteId], mandate: 'cultivate' }); s.campaign.daughters.push(d);
      anatomy(s, siteId, { nursery: 1 });
    }
    // Explicit prepared damage supports a real differential repair; the earned
    // route separately tests honest refusal when her actual ground is intact.
    s.regionalDevelopment.regions.reservoir.ecology = .5;
  }
  if (descendants) for (const id of ['hollow', 'marsh', 'quarry']) anatomy(s, id, { nursery: 1 });
  if (vesselSource) {
    const vessel = s.fleet.vessels[0];
    Object.assign(vessel.body, { built: true, capital: 2200, siteId: vesselSource, location: vesselSource, biomass: 1500, launched: true });
    vessel.lots = [{ sourceId: vesselSource, amount: 1500, loadedAt: 0 }]; vessel.totals.loaded = 1500;
    at(s, vesselSource).biomass -= 3700; s.stats.spent += 2200; at(s, vesselSource).feedstock = sourceStock;
    paidGroup(s, 'warden', vesselSource, { fundingSiteId: vesselSource, biomass: 120 });
  }
  if (group) paidGroup(s, group, 'marsh', { biomass: 80 });
  const p = new PublicCampaign(s); p.command('speed', { value: 1 }); p.native('prepared-input'); return p;
}
function job(p, action, payload) {
  p.settle(); p.command(action, payload); const j = p.state.experienceWorld.jobs.at(-1); p.native('paid-world-job');
  p.until(() => j.status !== 'building', 600, `${j.kind}:${j.target}`); assert.equal(j.status, 'complete', j.reason); return j;
}
function study(p, knowledge, siteId) {
  p.settle(); p.command('life-world-research', { id: knowledge, siteId });
  p.until(() => p.state.lifeWorld.discoveries.some(d => d.id === knowledge), 500, `ordinary paid ${knowledge}`); p.native('paid-field-knowledge');
}

test('EARNED fresh life: approved paid construction changes real anatomy, phenotype and cancellable work', () => {
  const { state, report } = runFreshOpening();
  assert.equal(report.provenance.classification, 'fresh-schema19-public-life');
  assert.equal(report.result.planStatus, 'completed'); assert.ok(report.result.planSpent > 250);
  assert.ok(state.experiencePlans.plans.every(p => p.receipts.every(r => r.cost > 0)));
  assert.ok(report.actions.some(a => a.action === 'life-plan-cancel'));
});

test('PREPARED connected life: paid plan, body specialization, interpretation, preservation and named room retain one strict world', () => {
  const p = prepared(), s = p.state;
  const beforeBody = experienceBodySpecimenModel({ ...s, selectedSite: 'marsh' }, view(s));
  p.command('life-plan-create', { goalId: 'nursery', layoutId: 'expanded', siteId: 'marsh', researchSiteId: 'hollow', vesselId: null, budget: 2000, reserve: 120, researchReserve: 120, provision: 0 });
  const plan = s.experiencePlans.plans.at(-1); p.command('life-plan-approve', { id: plan.id });
  p.until(() => plan.status === 'completed' || plan.status === 'paused', 700, 'paid nursery plan');
  assert.equal(plan.status, 'paused'); assert.match(plan.reason, /structural support/);
  const stoppedSpent = plan.spent; p.pass(5); near(plan.spent, stoppedSpent, 'paused plan never purchases through a physical blocker');
  for (let recovery = 0; plan.status !== 'completed' && recovery < 3; recovery++) {
    const count = at(s, 'marsh').organs.conduit;
    p.command('build', { id: 'conduit', siteId: 'marsh' }); p.until(() => at(s, 'marsh').organs.conduit > count, 200, 'paid structural support');
    p.command('life-plan-approve', { id: plan.id });
    p.until(() => plan.status !== 'active', 500, 'explicitly reapproved nursery plan');
  }
  assert.equal(plan.status, 'completed', plan.reason);
  assert.ok(plan.receipts.some(r => r.target === 'nursery' && r.cost > 0));
  const afterBody = experienceBodySpecimenModel({ ...s, selectedSite: 'marsh' }, view(s)); assert.ok(afterBody.embodiment.brooding > beforeBody.embodiment.brooding);
  p.command('life-body-start', { id: 'sun-fan', siteId: 'marsh' }); p.until(() => s.lifeBody.layouts.some(l => l.siteId === 'marsh' && l.specializationId === 'sun-fan'), 300, 'paid specialized living membrane');
  const investigated = job(p, 'life-explore-survey', { id: 'double_breath', approach: 'observe' }); assert.equal(investigated.cost, 24);
  const interpretation = view(s).experienceWorld.mysteries.find(m => m.id === 'double_breath').options.find(o => o.id === 'solo');
  p.command('life-explore-install', { id: 'double_breath', option: 'solo' }, { reject: true });
  study(p, interpretation.knowledge, 'marsh'); job(p, 'life-explore-install', { id: 'double_breath', option: 'solo' });
  if (!s.lifeWorld.discoveries.some(d => d.id === 'tidal_ecology')) study(p, 'tidal_ecology', 'marsh');
  job(p, 'life-explore-preserve', { id: 'reed_meal' }); p.pass(4);
  assert.equal(view(s).experienceWorld.dilemmas.find(d => d.id === 'reed_meal').protectedStock, 600);
  assert.ok(s.experienceWorld.assets.every(a => a.serviceSeconds > 0 && a.upkeepPaid > 0));
  chooseBond(p, 'room-name', 'rain'); assert.equal(view(s).experienceBonds.chambers[0].siteId, 'hollow');
  p.native('connected-lived-world');
  for (const mutate of [
    raw => { raw.experiencePlans.plans[0].spent += 1; },
    raw => { raw.experienceWorld.jobs[0].cost += 1; },
    raw => { raw.experienceWorld.jobs[0].progress += 1; },
    raw => { raw.experienceWorld.assets[0].jobId = 'not-a-paid-job'; },
    raw => { raw.experienceBonds.records[0].actorId = 'invented-person'; },
    raw => { delete raw.experienceFinales; },
  ]) { const raw = structuredClone(s); mutate(raw); assert.throws(() => restoreGame(raw)); }
});

for (const approach of ['scout', 'negotiate']) test(`PREPARED public ${approach} investigation reserves a real body, respects paid cancellation, and changes the lasting option`, () => {
  const p = prepared({ group: approach === 'scout' ? 'scout' : 'envoy' }), s = p.state;
  const g = s.forces.groups.find(g => g.actorId === 'player');
  p.command('speed', { value: 1 }); p.native('prepared-deployed-body'); p.settle();
  const stock = at(s, 'marsh').biomass, bank = s.campaign.factions.renewal.biomass;
  p.command('life-explore-survey', { id: 'double_breath', approach }); const first = s.experienceWorld.jobs.at(-1);
  near(at(s, 'marsh').biomass, stock - first.cost); near(s.campaign.factions.renewal.biomass, bank + first.actorPaid);
  p.command('group-move', { id: g.id, siteId: 'reservoir' }, { reject: true });
  p.pass(5); const refund = (first.cost - first.actorPaid) * (1 - first.progress / first.duration), before = at(s, 'marsh').biomass;
  p.command('life-explore-cancel', { id: first.id }); near(at(s, 'marsh').biomass, before + refund); assert.equal(s.forces.reservations.length, 0); p.native('cancelled-real-investigation');
  job(p, 'life-explore-survey', { id: 'double_breath', approach });
  const optionId = approach === 'negotiate' ? 'shared' : 'solo';
  const option = view(s).experienceWorld.mysteries.find(d => d.id === 'double_breath').options.find(o => o.id === optionId);
  assert.equal(option.discount, approach === 'scout' ? 20 : 0); study(p, option.knowledge, 'marsh');
  const completed = job(p, 'life-explore-install', { id: 'double_breath', option: optionId }); p.pass(5);
  assert.equal(completed.option, optionId); assert.ok(s.experienceWorld.assets[0].upkeepPaid > 0); p.native('paid-lasting-interpretation');
});

test('PREPARED finite appetite: cancellation conserves the unprocessed source; actual consumption permanently ends the paid preserved service', () => {
  const p = prepared(), s = p.state;
  study(p, 'factory_rhythm', 'quarry'); job(p, 'life-explore-preserve', { id: 'gallery_meal' }); p.pass(3);
  const asset = s.experienceWorld.assets[0]; assert.equal(asset.status, 'active');
  p.settle(); p.command('policy-feed', { id: 'consume' }); const stock = at(s, 'quarry').feedstock, balance = at(s, 'quarry').biomass;
  p.command('life-explore-consume', { id: 'gallery_meal' }); near(at(s, 'quarry').feedstock, stock - 600); near(at(s, 'quarry').biomass, balance - 30);
  p.pass(8); const meal = s.experienceWorld.dilemmas.find(d => d.id === 'gallery_meal').consume, work = s.mobility.jobs.find(j => j.id === meal.jobId);
  assert.ok(work.processed > 0 && work.processed < work.stock); const remaining = work.stock - work.processed, feedstock = at(s, 'quarry').feedstock;
  p.command('mobility-cancel', { id: work.id }); near(at(s, 'quarry').feedstock, feedstock + remaining);
  p.pass(.25); assert.equal(meal.status, 'interrupted'); near(meal.yielded, meal.processed * .8); assert.equal(asset.status, 'lost');
  p.command('life-explore-preserve', { id: 'gallery_meal' }, { reject: true }); p.command('life-explore-consume', { id: 'gallery_meal' }, { reject: true }); p.native('irreversible-real-ground-loss');
});

test('PREPARED reciprocal return: advice earns her own repair; joint work and independent freight preserve authority', () => {
  const p = prepared({ daughter: true }), s = p.state, daughter = s.campaign.daughters[0];
  chooseBond(p, 'daughter-advice', 'cultivate');
  p.command('life-bond-open', { id: 'daughter-drawing' }, { reject: true });
  p.pass(90); p.until(() => !daughter.project, 500, 'her autonomous work finishes before volunteering');
  const before = at(s, 'reservoir').biomass, ecology = s.regionalDevelopment.regions.reservoir.ecology;
  const repair = chooseBond(p, 'daughter-drawing', 'help');
  near(at(s, 'reservoir').biomass, before - 30); near(s.regionalDevelopment.regions.reservoir.ecology, Math.min(1, ecology + .15));
  assert.equal(repair.receipt.playerPaid, 0); assert.equal(repair.receipt.partnerPaid, 30); p.native('her-funded-ecology-return');
  const r = chooseBond(p, 'second-daughter', 'watershed');
  assert.equal(r.receipt.playerPaid, 150); assert.equal(r.receipt.partnerPaid, 100); p.native('paid-reciprocal-drawing');
  const agreement = s.governance.agreements.find(a => a.id === r.receipt.id);
  p.until(() => !!agreement.asset, 600, 'joint paid watershed');
  chooseBond(p, 'daughter-offer', 'offer'); const gift = s.experienceBonds.records.at(-1);
  p.command('life-bond-fund', { id: gift.id }); const aid = s.federation.records.find(r => r.id === gift.receipt.id);
  p.native('funded-daughter-help'); p.until(() => ['completed', 'cancelled', 'lost'].includes(aid.status), 900, 'actual incoming freight'); assert.equal(aid.status, 'completed', aid.reason);
  assert.equal(daughter.status, 'independent'); assert.ok(daughter.holdings.includes('reservoir')); assert.equal(gift.receipt.playerPaid, 0); assert.ok(gift.receipt.partnerPaid > 0);
  p.command('life-bond-fund', { id: gift.id }, { reject: true }); p.native('delivered-daughter-help');
});

for (const kind of ['partnership', 'dominion']) test(`PREPARED ${kind} late challenge requires distinct new paid obligations, continuing service and strict restoration`, () => {
  const ids = ['metropolis', 'granary', 'floodplain'], p = prepared({ occupied: kind === 'dominion' ? ids : [] }), s = p.state;
  p.command('life-finale-start', { kind, sourceId: ids[0], targetId: ids[1], ...(kind === 'dominion' ? { thirdId: ids[2] } : {}) });
  const r = s.experienceFinales.challenges.at(-1);
  p.command('life-finale-start', { kind, sourceId: ids[0], targetId: ids[1], thirdId: ids[2] }, { reject: true });
  for (const stage of kind === 'partnership' ? ['water', 'grid'] : ['terms-0', 'terms-1', 'terms-2']) { p.command('life-finale-work', { id: r.id, step: stage }); p.native(`paid-${stage}`); }
  assert.equal(r.status, 'active'); p.until(() => r.status === 'completed', 1000, `${kind} stage commitments and maintained time`);
  assert.equal(r.service, 60); assert.ok(r.receipts.every(x => x.amount > 0 && x.finished));
  assert.equal(s.ending, null, 'the challenge is not a substitute Mother ending'); p.native('completed-real-challenge');
});

test('PREPARED abandoning a challenge keeps ordinary paid work and never marks a new finale complete', () => {
  const p = prepared(), s = p.state;
  p.command('life-finale-start', { kind: 'partnership', sourceId: 'metropolis', targetId: 'granary' });
  const r = s.experienceFinales.challenges.at(-1); p.command('life-finale-work', { id: r.id, step: 'water' });
  const agreement = s.governance.agreements.find(a => a.id === r.receipts[0].refId), contributions = structuredClone(agreement.contributions);
  p.command('life-finale-cancel', { id: r.id }); assert.equal(r.status, 'abandoned'); assert.deepEqual(agreement.contributions, contributions);
  p.until(() => !!agreement.asset, 500, 'ordinary project survives abandoning authored challenge'); assert.equal(r.status, 'abandoned'); assert.equal(r.service, 0); p.native('abandoned-with-real-work');
});


test('PREPARED Commonwealth: two publicly differentiated descendants pay for and command their own new watches', () => {
  const p = prepared({ descendants: true }), s = p.state;
  for (const siteId of ['marsh', 'quarry']) {
    const supports = at(s, siteId).organs.conduit;
    p.command('build', { id: 'conduit', siteId });
    p.until(() => at(s, siteId).organs.conduit > supports, 200, 'paid support before actual differentiation');
    p.command('descendant-create', { siteId });
  }
  p.native('two-paid-differentiations'); p.until(() => s.descendants.records.length === 2, 700, 'actual descendant births');
  assert.ok(s.campaign.daughters.every(d => d.status === 'independent'));
  p.command('life-finale-start', { kind: 'commonwealth', sourceId: 'hollow', targetId: 'marsh', thirdId: 'quarry' });
  const r = s.experienceFinales.challenges.at(-1);
  for (const [index, stage] of ['watch-1', 'watch-2'].entries()) {
    const daughter = s.campaign.daughters.find(d => d.id === r.actorIds[index]);
    // Consent concerns this watch's participant. Independent minds keep
    // choosing paid work; their brief idle windows need not coincide.
    p.until(() => !daughter.project, 400, `${daughter.name} finishes her own autonomous work`);
    // Each new authored watch needs its own new proposal. Decline earlier
    // autonomous offers openly; do not silently rewrite their histories.
    for (const offer of s.federation.records.filter(x => x.kind === 'security' && x.status === 'offered')) p.command('federation-decline', { id: offer.id });
    p.command('life-finale-work', { id: r.id, step: stage }); p.native(`paid-${stage}`);
  }
  p.until(() => r.status === 'completed', 600, 'two separately owned border watches');
  assert.equal(r.service, 60); assert.equal(r.receipts.length, 2);
  const watches = r.receipts.map(x => s.federation.records.find(f => f.id === x.refId));
  assert.deepEqual(watches.map(w => w.daughterId), r.actorIds);
  assert.ok(watches.every(w => w.contributions.length === 2 && w.contributions.every(c => c.consumed === 80)));
  assert.ok(watches.every(w => w.groupIds.some(id => s.forces.groups.find(g => g.id === id).actorId === w.daughterId)));
  assert.ok(s.campaign.daughters.every(d => d.status === 'independent'));
  p.native('completed-independent-watches');
});

test('PREPARED Host: new source cargo, paid passage, supplied escort and sustained refuge are one strict native flow', () => {
  const p = prepared({ vesselSource: 'cinderbelt' }), s = p.state, vessel = s.fleet.vessels[0], escort = s.forces.groups.find(g => g.actorId === 'player');
  p.command('life-finale-start', { kind: 'host', sourceId: 'cinderbelt', targetId: 'pelagos', vesselId: vessel.id }); const r = s.experienceFinales.challenges.at(-1);
  for (const [stage, extra] of [['load', {}], ['embark', { groupId: escort.id }], ['sail', {}]]) p.command('life-finale-work', { id: r.id, step: stage, ...extra });
  p.native('paid-host-voyage'); p.until(() => !vessel.body.voyage, 600, 'real Host passage');
  for (let n = 0; r.delivered < 600 - 1e-6 && n < 8; n++) { p.command('life-finale-work', { id: r.id, step: 'unload' }); p.pass(.25); }
  assert.ok(r.delivered >= 600 - 1e-6); p.command('life-finale-work', { id: r.id, step: 'disembark' });
  p.until(() => r.status === 'completed', 300, 'actual supplied refuge');
  assert.equal(escort.location.siteId, 'pelagos'); assert.ok(vessel.totals.passageSpent > 0); assert.equal(r.service, 60); p.native('completed-host-refuge');
});

test('PREPARED Host failure: ordinary feeding exhausts its actual last stock before any rescue commitment', () => {
  const p = prepared({ vesselSource: 'quarry', sourceStock: 1 }), s = p.state;
  p.command('life-finale-start', { kind: 'host', sourceId: 'quarry', targetId: 'pelagos', vesselId: 'vessel-1' }); const r = s.experienceFinales.challenges.at(-1);
  p.until(() => r.status === 'failed', 30, 'actual exhausted feeding ground');
  assert.equal(at(s, 'quarry').feedstock, 0); assert.equal(r.delivered, 0); assert.equal(r.receipts.length, 0); assert.equal(r.service, 0);
  p.native('failed-real-exhaustion');
});


test('EVIDENCE repeated place visits retain distinct byte-exact checkpoint files', () => {
  const directory = mkdtempSync(join(tmpdir(), 'lh-experience-evidence-'));
  try {
    const p = new PublicCampaign(createGame(), { output: join(directory, 'visits') });
    p.native('same-place'); p.command('stance', { id: 'conceal' }); p.native('same-place');
    const [first, second] = p.checkpoints;
    assert.notEqual(first.path, second.path); assert.notEqual(first.sha256, second.sha256);
    for (const saved of p.checkpoints) assert.equal(sha(readFileSync(saved.path)), saved.sha256);
  } finally { rmSync(directory, { recursive: true, force: true }); }
});
