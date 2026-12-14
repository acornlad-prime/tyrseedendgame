import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, act, getView, restoreGame, step } from '../src/engine.js';
import { anatomyBuildReason } from '../src/anatomy.js';
import { createRegionalMobility, regionalMobilityAction, regionalMobilityTick, regionalMobilityStage,
  regionalMobilityReason, regionalMobilityReservations, regionalMobilityTransitDemand, regionalMobilityDemand,
  regionalMobilityLostSite, regionalMobilityView, restoreRegionalMobility } from '../src/regional-mobility.js';
import { regionalMobilityPanel } from '../src/regional-mobility-ui.js';
const at = (s, id = 'hollow') => s.sites.find(x => x.id === id);
const api = { attention: () => 20, usedAttention: () => 0 };
function fixture() {
  const s = createGame(); s.campaign.act = 2; s.discoveries.push('rooting', 'mobility');
  s.regionalMobility = createRegionalMobility();
  for (const id of ['hollow', 'marsh', 'quarry']) { const site = at(s, id); site.owned = site.discovered = true; site.biomass = 1000; }
  at(s).organs.collector = 2; at(s).organCosts.collector = [30, 47];
  return s;
}
function start(s, extra = {}) { return regionalMobilityAction(s, 'regional-mobility-start', { organId: 'collector', sourceId: 'hollow', targetId: 'marsh', ...extra }, api); }
function advance(s, dt, rate = 1) {
  s.elapsed += dt;
  regionalMobilityTick(s, { regionalMobilityRates: Object.fromEntries(s.regionalMobility.jobs.map(j => [j.id, { rate }])) }, dt, api);
}
const clone = s => structuredClone(s);
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, `${a} != ${b}`);

test('Rooting relocation escrows exact inflated capital, takes three stages, and needs no ark', () => {
  const s = fixture(), source = at(s), target = at(s, 'marsh'), before = source.biomass;
  assert.equal(start(s).ok, true); const job = s.regionalMobility.jobs[0];
  assert.equal(job.capital, 47); assert.deepEqual(source.organCosts.collector, [30]); assert.equal(source.organs.collector, 1);
  assert.equal(target.organs.collector, 0); assert.equal(source.biomass, before - job.fee);
  assert.ok(job.fee >= 28); assert.ok(job.duration > 60);
  assert.equal(regionalMobilityReservations(s, source).length, 1); assert.equal(regionalMobilityReservations(s, target).length, 1);
  advance(s, job.packDuration); assert.equal(regionalMobilityStage(job), 'transit');
  assert.equal(regionalMobilityReservations(s, source).length, 0); assert.equal(regionalMobilityDemand(s, source), 0);
  assert.equal(target.organs.collector, 0); assert.ok(regionalMobilityTransitDemand(s)[0].rate <= .8);
  advance(s, job.travelDuration); assert.equal(regionalMobilityStage(job), 'installing'); assert.equal(job.siteId, target.id);
  assert.equal(target.organs.collector, 0); assert.equal(regionalMobilityDemand(s, target), 2);
  advance(s, job.installDuration); assert.equal(s.regionalMobility.jobs.length, 0);
  assert.deepEqual(target.organCosts.collector, [47]); assert.equal(target.organs.collector, 1);
  assert.equal(source.organs.collector + target.organs.collector, 2);
});

test('cancel before departure returns exact tissue and only unspent fee, once', () => {
  const s = fixture(); assert.equal(start(s).ok, true); const job = s.regionalMobility.jobs[0]; advance(s, job.packDuration / 2);
  const before = at(s).biomass, refund = job.fee * (1 - job.progress / job.duration);
  assert.equal(regionalMobilityAction(s, 'regional-mobility-cancel', { id: job.id }, api).ok, true);
  assert.deepEqual(at(s).organCosts.collector, [30, 47]); near(at(s).biomass - before, refund); near(s.stats.recovered, refund);
  const done = clone(s); assert.equal(regionalMobilityAction(s, 'regional-mobility-cancel', { id: job.id }, api).ok, false); assert.deepEqual(s, done);
});

test('no cancellation teleport after departure; abandon loses exact capital plus unused fee', () => {
  const s = fixture(); start(s); const j = s.regionalMobility.jobs[0]; advance(s, j.packDuration);
  const before = clone(s); assert.equal(regionalMobilityAction(s, 'regional-mobility-cancel', { id: j.id }, api).ok, false); assert.deepEqual(s, before);
  const loss = j.capital + j.fee * (1 - j.progress / j.duration);
  assert.equal(regionalMobilityAction(s, 'regional-mobility-abandon', { id: j.id }, api).ok, true);
  near(s.stats.lost, loss); assert.equal(at(s, 'marsh').organs.collector, 0); assert.equal(at(s).organs.collector, 1);
});

test('regional pattern, authority, one-edge Earth topology, local fee and attention are real gates', () => {
  for (const change of [s => s.campaign.act = 1, s => s.discoveries = [], s => at(s).biomass = 0,
    s => at(s, 'marsh').owned = false, s => at(s, 'marsh').owner = 'sibling', s => at(s, 'marsh').act = 5,
    s => at(s, 'marsh').neighbors = [], s => s.projects.push({ kind: 'delegate', siteId: 'marsh' }),
    s => s.descendants.jobs.push({ siteId: 'hollow' }), s => s.dominion.jobs.push({ siteId: 'marsh' })]) {
    const s = fixture(); change(s); const before = clone(s); assert.equal(start(s).ok, false); assert.deepEqual(s, before);
  }
  const s = fixture(); assert.match(regionalMobilityReason(s, 'hollow', 'hollow', 'collector', api), /different body/);
  assert.match(regionalMobilityReason(s, 'hollow', 'marsh', 'nursery', api), /Only/);
  assert.match(regionalMobilityReason(s, 'hollow', 'marsh', 'collector', { ...api, attention: () => 0 }), /attention/);
});

test('conflicting capital commitments cannot race relocation; duplicate starts cannot take a second organ', () => {
  for (const kind of ['build', 'reabsorb', 'molt']) {
    const s = fixture(); s.projects.push({ kind, siteId: 'marsh', target: 'collector' }); assert.equal(start(s).ok, false);
  }
  const s = fixture(); s.mobility.jobs.push({ kind: 'pack', siteId: 'hollow', organId: 'collector' }); assert.equal(start(s).ok, false);
  s.mobility.jobs = []; assert.equal(start(s).ok, true); const before = clone(s); assert.equal(start(s).ok, false); assert.deepEqual(s, before);
});

test('capacity is checked at destination before any payment or removal', () => {
  const s = fixture(), target = at(s, 'marsh'); target.organs.collector = 9; target.organCosts.collector = Array(9).fill(30);
  assert.match(anatomyBuildReason(s, target, 'collector'), /body space/);
  const before = clone(s); assert.equal(start(s).ok, false); assert.deepEqual(s, before);
});

test('zero allocated work, missing rates, and revoked access stall without movement', () => {
  const s = fixture(); start(s); const j = s.regionalMobility.jobs[0]; advance(s, 20, 0); assert.equal(j.progress, 0);
  regionalMobilityTick(s, {}, 20, api); assert.equal(j.progress, 0);
  at(s, 'marsh').owned = false; advance(s, 20); assert.equal(j.progress, 0);
  assert.equal(regionalMobilityAction(s, 'regional-mobility-cancel', { id: j.id }, api).ok, true);
});

test('site losses destroy only tissue physically there; a destination lost before departure permits local recovery', () => {
  const packing = fixture(); start(packing); const j = packing.regionalMobility.jobs[0];
  at(packing, 'marsh').owned = false; regionalMobilityLostSite(packing, 'marsh', api); assert.equal(packing.regionalMobility.jobs.length, 1);
  assert.equal(regionalMobilityAction(packing, 'regional-mobility-cancel', { id: j.id }, api).ok, true);
  for (const location of ['hollow', 'marsh']) {
    const s = fixture(); start(s); const job = s.regionalMobility.jobs[0]; advance(s, job.packDuration);
    regionalMobilityLostSite(s, location, api); assert.equal(s.regionalMobility.jobs.length, 0); assert.ok(s.stats.lost >= job.capital);
  }
  const installed = fixture(); start(installed); const job = installed.regionalMobility.jobs[0];
  advance(installed, job.packDuration); advance(installed, job.travelDuration);
  at(installed).owned = false; regionalMobilityLostSite(installed, 'hollow', api); assert.equal(installed.regionalMobility.jobs.length, 1);
  advance(installed, job.installDuration); assert.deepEqual(at(installed, 'marsh').organCosts.collector, [47]);
});

test('restoration preserves exact quote/progress, migrates absence, rejects malformed or duplicate commitments', () => {
  const s = fixture(); start(s); advance(s, 5);
  assert.deepEqual(restoreRegionalMobility(clone(s.regionalMobility), s), s.regionalMobility);
  assert.deepEqual(restoreRegionalMobility(undefined, s, true), createRegionalMobility());
  for (const change of [raw => raw.jobs.push(clone(raw.jobs[0])), raw => raw.jobs[0].capital += 1000, raw => raw.jobs[0].fee++,
    raw => raw.jobs[0].siteId = 'marsh', raw => raw.jobs[0].progress = 100, raw => raw.jobs[0].startedAt = -1,
    raw => raw.jobs[0].organId = 'ark', raw => raw.serial = 0, raw => raw.extra = 1, raw => raw.jobs[0].targetId = 'hollow']) {
    const raw = clone(s.regionalMobility); change(raw); assert.throws(() => restoreRegionalMobility(raw, s));
  }
  const original = clone(s); restoreRegionalMobility(clone(s.regionalMobility), s); assert.deepEqual(s, original, 'restore does not debit or remove again');
});

test('UI exposes destination, total cost/time, blocked reasons, source-only cancellation and abandonment', () => {
  const s = fixture(); start(s); const model = regionalMobilityView(s, api);
  const html = regionalMobilityPanel(s, { regionalMobility: model });
  for (const text of ['Regional anatomy relocation', 'shared connection', 'regional-mobility-cancel', 'regional-mobility-abandon', 'dormant tissue']) assert.ok(html.includes(text), text);
});

function engineFixture() {
  const s = fixture(); s.flags = { encounter: true, echo: true, pactOffered: true }; s.campaign.path = 'partnership';
  for (const id of ['hollow', 'marsh']) {
    const site = at(s, id); site.organs.cortex = 2; site.organCosts.cortex = [45, 57];
    if (id === 'marsh') { site.organs.collector = 2; site.organCosts.collector = [30, 38]; }
  }
  return s;
}
function runEngine(s, seconds) {
  for (let n = 0; n < seconds * 4; n++) {
    if (s.event) { const result = act(s, 'choice', { id: (s.event.choices.find(c => ['wait', 'listen', 'consider', 'continue'].includes(c.id)) || s.event.choices[0]).id }); assert.equal(result.ok, true, result.message); }
    s.paused = false; step(s, .25);
  }
}
test('engine integrates paid work, physical reservations, exclusions, forecast and exact save roundtrips', () => {
  const s = engineFixture();
  const result = act(s, 'regional-mobility-start', { sourceId: 'hollow', targetId: 'marsh', organId: 'collector' });
  assert.equal(result.ok, true, result.message);
  const j = s.regionalMobility.jobs[0], v = getView(s);
  assert.equal(v.attentionUsed, 1); assert.ok(v.regionalMobilityRates[j.id].rate > 0);
  assert.equal(v.anatomy.reservations.filter(x => x.id === j.id).length, 1);
  for (const action of ['delegate', 'descendant-create', 'mobility-strip', 'ark-mobilize', 'dominion-consume', 'dominion-appropriate', 'dominion-reconcile']) {
    const blocked = act(s, action, { siteId: 'marsh' }); assert.equal(blocked.ok, false); assert.match(blocked.message, /regional anatomy journey/);
  }
  for (const action of ['build', 'reabsorb', 'mobility-pack']) assert.equal(act(s, action, { siteId: 'marsh', id: 'collector' }).ok, false);
  assert.deepEqual(restoreGame(clone(s)), s);
  runEngine(s, 5); assert.ok(j.progress > 0); assert.deepEqual(restoreGame(clone(s)), s);
  const before = at(s, 'marsh').organs.collector;
  runEngine(s, j.duration + 10);
  assert.equal(s.regionalMobility.jobs.length, 0); assert.equal(at(s, 'marsh').organs.collector, before + 1);
  assert.equal(at(s, 'marsh').organCosts.collector.at(-1), 47); assert.deepEqual(restoreGame(clone(s)), s);
});
test('engine freight pauses behind actual priority supplies and uses no local energy while traveling', () => {
  const s = engineFixture(); assert.equal(act(s, 'regional-mobility-start', { sourceId: 'hollow', targetId: 'marsh', organId: 'collector' }).ok, true);
  const j = s.regionalMobility.jobs[0]; runEngine(s, j.packDuration); assert.equal(regionalMobilityStage(j), 'transit');
  at(s, 'marsh').importPriority = true; at(s, 'marsh').reserve = 3000;
  const blocked = getView(s); assert.equal(blocked.regionalMobilityRates[j.id].rate, 0); assert.match(blocked.regionalMobilityRates[j.id].reason, /shared connection/);
  const before = j.progress; runEngine(s, 2); assert.equal(j.progress, before);
  at(s, 'marsh').importPriority = false;
  const moving = getView(s); assert.equal(moving.regionalMobilityRates[j.id].rate, 1);
  const energy = moving.siteRates.hollow.demand, saved = s.regionalMobility.jobs; s.regionalMobility.jobs = [];
  assert.equal(getView(s).siteRates.hollow.demand, energy, 'transit has zero stationary power demand'); s.regionalMobility.jobs = saved;
  runEngine(s, 2); assert.ok(j.progress > before); assert.deepEqual(restoreGame(clone(s)), s);
});

test('funded destination and predeparture return reservations block competing space without duplication', () => {
  const s = engineFixture();
  const target = at(s, 'marsh'); target.organs.collector = 8; target.organCosts.collector = Array(8).fill(30); target.organs.cortex = 1; target.organCosts.cortex = [45];
  assert.equal(act(s, 'regional-mobility-start', { sourceId: 'hollow', targetId: 'marsh', organId: 'collector' }).ok, true);
  const j = s.regionalMobility.jobs[0];
  assert.match(anatomyBuildReason(s, target, 'collector'), /body space/);
  const targetReservations = regionalMobilityReservations(s, target);
  assert.equal(targetReservations[0].space, 5); assert.equal(targetReservations[0].slots, 1);
  assert.deepEqual(restoreGame(clone(s)), s);
  assert.equal(act(s, 'regional-mobility-cancel', { id: j.id }).ok, true);
  assert.equal(anatomyBuildReason(s, target, 'collector'), '');
});

test('save roundtrips retain packing, edge passage and installation; local loss recovery stays legal', () => {
  const s = fixture(); start(s); const j = s.regionalMobility.jobs[0];
  assert.deepEqual(restoreRegionalMobility(clone(s.regionalMobility), s), s.regionalMobility);
  at(s, 'marsh').owned = false; regionalMobilityLostSite(s, 'marsh');
  assert.deepEqual(restoreRegionalMobility(clone(s.regionalMobility), s), s.regionalMobility);
  at(s, 'marsh').owned = true; advance(s, j.packDuration);
  assert.deepEqual(restoreRegionalMobility(clone(s.regionalMobility), s), s.regionalMobility);
  advance(s, j.travelDuration); at(s).owned = false; regionalMobilityLostSite(s, 'hollow');
  assert.deepEqual(restoreRegionalMobility(clone(s.regionalMobility), s), s.regionalMobility);
});
