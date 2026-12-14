import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/engine.js';
import { EARTH_DOMAINS, earthRoute } from '../src/earth-setting.js';
import { createHungerResponse, hungerResponseFrontEvidence, hungerResponseTick, hungerResponseAction, hungerResponseStrategy, hungerResponseView, restoreHungerResponse } from '../src/hunger-response.js';
import { hungerResponsePanel } from '../src/hunger-response-ui.js';
const at = (s, id) => s.sites.find(t => t.id === id);
const healthy = () => ({ severity: 0, nativeIntegrity: 1, alienFraction: 0, permanentLoss: 0, biodiversityLoss: 0, harvestedStock: 0, destructiveStock: 0, convertedStock: 0 });
// Adapter fixtures contain the actual fields consumed by the response reader.
// Domain production, force reservations and finite budgets have their own tests.
const receipt = (siteId = 'forest', domainId = 'africa', extra = {}) => ({ siteId, domainId, mode: 'harvest', affectedArea: 1000, materialConsumed: 820000, residentsLost: 50000, ...extra });
function fixture(jobs = [receipt()]) {
  const s = createGame(); s.campaign.act = 4; s.event = null; s.hungerResponse = createHungerResponse(); s.hungerDomains.jobs = jobs;
  for (const t of s.sites) if ((t.act || 1) <= 4) t.discovered = true;
  at(s, 'forest').owned = true; at(s, 'forest').biomass = 1000;
  return { s, api: { note() {}, hungerBiosphereEvidence: healthy } };
}
function tick(f, dt = 30) { f.s.elapsed += dt; hungerResponseTick(f.s, {}, dt, f.api); }
function inspect(f) { tick(f); tick(f); }
const report = (s, actorId = 'renewal', siteId = 'forest') => s.hungerResponse.reports.find(r => r.actorId === actorId && r.siteId === siteId);
const demand = (s, actorId = 'renewal', siteId = 'forest') => s.hungerResponse.demands.find(d => d.actorId === actorId && d.siteId === siteId);

test('paid observations distinguish a linked destructive front from healthy gateway habitat and unrelated receipts', () => {
  const f = fixture([receipt(), receipt('caldera', 'africa', { affectedArea: 9000, materialConsumed: 7380000, residentsLost: 900000 }), receipt('forest', 'africa', { mode: 'steward', affectedArea: 100, materialConsumed: 0, residentsLost: 0 })]);
  const before = f.s.campaign.factions.renewal.biomass; tick(f); assert.equal(report(f.s).evidence, null); assert.equal(f.s.campaign.factions.renewal.biomass, before - 18); tick(f);
  const e = report(f.s).evidence; assert.equal(e.nativeIntegrity, 1); assert.equal(e.permanentLoss, 0); assert.equal(e.residentsLost, 0); assert.equal(e.fronts.length, 1);
  assert.deepEqual(e.fronts[0], { domainId: 'africa', affectedAreaKm2: 1000, totalAreaKm2: EARTH_DOMAINS.find(d => d.id === 'africa').areaKm2, affectedFraction: 1000 / EARTH_DOMAINS.find(d => d.id === 'africa').areaKm2, processedKg: 820000, residentsLost: 50000 });
  assert.ok(demand(f.s)); const html = hungerResponsePanel(f.s, hungerResponseView(f.s)); assert.match(html, /100.0% native integrity/); assert.match(html, /820,000 kg processed/); assert.match(html, /separate from its local native integrity/);
  assert.deepEqual(restoreHungerResponse(structuredClone(f.s.hungerResponse), f.s), f.s.hungerResponse);
});

test('knowing a continent does not reveal an unreachable or veiled gateway front', () => {
  const f = fixture([receipt('caldera', 'africa')]); f.s.campaign.factions.cities.knownSites.push('caldera');
  assert.deepEqual(hungerResponseFrontEvidence(f.s, 'cities', 'caldera'), []); inspect(f); assert.equal(report(f.s, 'cities', 'caldera'), undefined);
  const v = fixture(); at(v.s, 'forest').organs.veil = 1;
  assert.deepEqual(hungerResponseFrontEvidence(v.s, 'cities', 'forest'), []); assert.equal(hungerResponseFrontEvidence(v.s, 'renewal', 'forest').length, 1);
  const cooperative = fixture([receipt('forest', 'africa', { mode: 'steward', materialConsumed: 0, residentsLost: 0 }), receipt('foundry', 'europe', { mode: 'tribute', materialConsumed: 0, residentsLost: 0 })]); inspect(cooperative); assert.equal(cooperative.s.hungerResponse.reports.length, 0);
});

test('accepted gateway terms freeze linked area, actual processed kg and resident losses without retroactive local damage', () => {
  const f = fixture(); inspect(f); const d = demand(f.s);
  assert.equal(hungerResponseAction(f.s, 'life-hunger-response-accept', { id: d.id, sourceId: 'forest' }, f.api).ok, true); assert.equal(d.frontLimits[0].affectedAreaKm2, 1000);
  f.s.hungerDomains.jobs[0].affectedArea += 10; f.s.hungerDomains.jobs[0].materialConsumed += 8200; f.s.hungerDomains.jobs[0].residentsLost += 500;
  tick(f, 60); assert.equal(d.status, 'accepted'); tick(f); tick(f);
  assert.equal(d.status, 'breached'); assert.match(d.breach, /linked through this gateway grew/); assert.match(d.breach, /further residents/); assert.doesNotMatch(d.breach, /native-habitat loss ceiling/); assert.equal(report(f.s).evidence.nativeIntegrity, 1); assert.equal(d.paid, 70);
  assert.deepEqual(restoreHungerResponse(structuredClone(f.s.hungerResponse), f.s), f.s.hungerResponse);
});

test('linked-front danger funds real civilian departures and targets the observed gateway with existing forces', () => {
  const f = fixture(), total = f.s.sites.reduce((n, t) => n + t.population, 0); inspect(f);
  const convoy = f.s.hungerResponse.convoys.find(c => c.actorId === 'cities'); assert.ok(convoy); assert.equal(convoy.sourceId, 'granary'); assert.equal(convoy.cost, 90); assert.equal(convoy.moved, 0);
  for (const d of f.s.hungerResponse.demands) hungerResponseAction(f.s, 'life-hunger-response-reject', { id: d.id }, f.api); tick(f);
  assert.ok(convoy.moved > 0); assert.equal(f.s.sites.reduce((n, t) => n + t.population, 0), total); assert.equal(f.s.forces.groups.length, 0);
  const coalition = f.s.hungerResponse.coalitions.find(c => c.siteId === 'forest'); assert.ok(coalition?.members.length >= 2);
  for (const id of coalition.members) { const plan = hungerResponseStrategy(f.s, id); const local=earthRoute(plan.sourceId,'forest').kind!=='long-distance';assert.equal(plan.targetId,local?'forest':plan.sourceId);assert.equal(plan.kind,local?'secure':'defend'); assert.ok(plan.sourceId === 'forest' || at(f.s, plan.sourceId).neighbors.includes('forest')); }
});

test('native linked reports reject geography or receipt inflation and older promises retain their original local-only scope', () => {
  const f = fixture(); inspect(f); const d = demand(f.s); hungerResponseAction(f.s, 'life-hunger-response-accept', { id: d.id, sourceId: 'forest' }, f.api);
  for (const mutate of [raw => { raw.reports.find(r => r.evidence).evidence.fronts[0].processedKg++; }, raw => { raw.reports.find(r => r.evidence).evidence.fronts[0].affectedFraction = .9; }, raw => { raw.reports.find(r => r.evidence).evidence.fronts[0].domainId = 'asia'; }]) { const raw = structuredClone(f.s.hungerResponse); mutate(raw); assert.throws(() => restoreHungerResponse(raw, f.s)); }
  const old = structuredClone(f.s.hungerResponse); old.version = 1; for (const r of old.reports) if (r.evidence) delete r.evidence.fronts; for (const d of old.demands) delete d.frontLimits;
  f.s.hungerResponse = restoreHungerResponse(old, f.s); assert.equal(f.s.hungerResponse.version, 2); assert.equal(demand(f.s).frontLimits, null);
  f.s.hungerDomains.jobs[0].affectedArea += 10; f.s.hungerDomains.jobs[0].materialConsumed += 8200; f.s.hungerDomains.jobs[0].residentsLost += 500; tick(f, 90); tick(f); assert.equal(demand(f.s).status, 'accepted'); assert.equal(demand(f.s).breach, '');
});
