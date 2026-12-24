import test from 'node:test';
import assert from 'node:assert/strict';
import { createMicrobialOrigin, microbialOriginAction, microbialOriginRates, microbialOriginTick, restoreMicrobialOrigin, microbialOriginView } from '../src/microbial-origin.js';
import { microbialOriginPanel, microbialOriginMemory } from '../src/microbial-origin-ui.js';
import { readFileSync } from 'node:fs';
import { act as command, step as advance, getView, restoreGame } from '../src/engine.js';
const fresh = () => { const s = { elapsed: 0, totalGathered: 0, exposure: 0, stats: { gathered: 0, spent: 0 }, origins: { id: 'hollow' }, sites: [{ id: 'hollow', name: 'Ice core', owned: true, health: 1, biomass: 12, feedstock: 2200, baseEnergy: 4, organs: {} }] }; s.microbialOrigin = createMicrobialOrigin(s); /* Explicit authored v2 economy boundary; v3 ecology is covered by cellular-opening-depth.test.js. */ s.microbialOrigin.version = 2; delete s.microbialOrigin.cellular; delete s.microbialOrigin.physiology; s.microbialOrigin = restoreMicrobialOrigin(s.microbialOrigin,s); return s; };
const act = (s, action, id) => { const r = microbialOriginAction(s, action, { id }); assert.equal(r.ok, true, r.message); };
const step = (s, seconds) => { for (let t = 0; t < seconds; t += .25) { const rates = microbialOriginRates(s); s.elapsed += .25; microbialOriginTick(s, { microbialRates: rates }, .25); } };
const next = (s, id) => { let waited = 0; while (microbialOriginView(s).options.find(o => o.id === id)?.reason) { step(s, .25); if (++waited > 2400) throw Error(`Stalled at ${id}`); } act(s, 'life-microbe-start', id); while(s.microbialOrigin.jobs.some(j => j.status === 'building')) step(s, .25); };
const emerged = (rich = false) => { const s = fresh(); next(s, 'thaw'); act(s, 'life-microbe-sense'); step(s, 8); if (rich) act(s, 'life-microbe-access', 'rich'); next(s, 'colony-thaw'); next(s, 'habitat'); next(s, 'tissue'); next(s, 'emerge'); return s; };
test('normal microsteps reach body with finite conserved food and no exponential intake', () => {
 const s = emerged(); assert.equal(s.microbialOrigin.stage, 'emerged'); assert.ok(s.elapsed < 360); assert.ok(s.sites[0].biomass < 18); const background = microbialOriginRates(s).intakeKgPerSecond; assert.ok(background > 0);
 const held = s.sites[0].feedstock + s.sites[0].biomass + s.microbialOrigin.investedLivingMassKg;
 assert.ok(Math.abs(held - (2200 + 12e-12)) < 1e-9);
 assert.deepEqual(restoreMicrobialOrigin(s.microbialOrigin, s), s.microbialOrigin);
 step(s, 40); assert.equal(microbialOriginRates(s).intakeKgPerSecond, background, 'Stored food does not accelerate intake');
 step(s, 80); assert.ok(s.sites[0].biomass >= 18, 'First feeder is affordable without help'); assert.ok(microbialOriginRates(s).intakeKgPerSecond <= background);
});
test('first meaningful access decision is available twenty seconds after starting', () => {
 const s = fresh(); next(s, 'thaw'); act(s, 'life-microbe-sense'); step(s, 8); assert.equal(s.elapsed, 20); assert.ok(s.microbialOrigin.surveyed); const quiet = microbialOriginRates(s); act(s, 'life-microbe-access', 'rich'); const rich = microbialOriginRates(s); assert.ok(rich.intakeKgPerSecond > quiet.intakeKgPerSecond); assert.ok(rich.sources[0].accessibleKg > quiet.sources[0].accessibleKg);
});
test('rich access increases actual gathered food and exposure; concealment changes both', () => {
 const s = emerged(true); const before = s.totalGathered, exposure = s.exposure; step(s, 10); assert.ok(s.totalGathered - before > 3); assert.ok(s.exposure > exposure);
 const rich = microbialOriginRates(s).intakeKgPerSecond; act(s, 'life-microbe-access', 'sheltered'); const quiet = microbialOriginRates(s).intakeKgPerSecond; assert.ok(quiet < rich); act(s, 'life-microbe-allocation', 'conceal'); const hidden = microbialOriginRates(s).intakeKgPerSecond; assert.ok(hidden > 0 && hidden < quiet); const exposed = s.exposure; step(s, 10); assert.ok(s.exposure < exposed);
});
test('accessible pocket is subset of real source and cannot be reset by switching', () => {
 const s = emerged(); step(s, 500); assert.equal(microbialOriginRates(s).intakeKgPerSecond, 0); assert.ok(s.sites[0].feedstock >= 2120 - 1e-9); const used = s.microbialOrigin.economy.pocketUsedKg; act(s, 'life-microbe-access', 'rich'); assert.equal(s.microbialOrigin.economy.pocketUsedKg, used); assert.ok(microbialOriginRates(s).sources[0].accessibleKg <= 60 + 1e-6);
});
test('growth allocation pays living tissue and increases bounded collection capacity', () => {
 const s = fresh(); next(s, 'thaw'); const reserve = structuredClone(s); act(s, 'life-microbe-allocation', 'growth'); step(s, 10); step(reserve, 10); assert.ok(s.microbialOrigin.investedLivingMassKg > reserve.microbialOrigin.investedLivingMassKg); assert.ok(microbialOriginRates(s).intakeKgPerSecond > microbialOriginRates(reserve).intakeKgPerSecond); assert.ok(s.sites[0].biomass < reserve.sites[0].biomass); assert.deepEqual(restoreMicrobialOrigin(s.microbialOrigin,s),s.microbialOrigin);
});
test('v1 migration keeps balances and grandfathered access; a feeder replaces background intake', () => {
 const s = emerged(); const old = structuredClone(s.microbialOrigin); delete old.economy; old.version=1; const before = structuredClone(s.sites); s.microbialOrigin = restoreMicrobialOrigin(old,s); assert.deepEqual(s.sites,before); assert.ok(s.microbialOrigin.economy.grandfathered); assert.equal(microbialOriginRates(s).exposurePerSecond,0); assert.equal(microbialOriginRates(s).intakeKgPerSecond,.55);
 const n = emerged(true); assert.ok(microbialOriginRates(n).intakeKgPerSecond > 0); n.sites[0].organs.feeder=1; assert.equal(microbialOriginRates(n).intakeKgPerSecond,0);
});
test('first feeder clearly improves on settled background feeding in the native engine', () => {
 const s = restoreGame(JSON.parse(readFileSync(new URL('./fixtures/cellular-opening/earned-v4-early-emerged-20261022.json', import.meta.url))));
 const net = () => getView(s, { includePlanning: false }).siteRates.hollow.biomassRate, wait = done => { for (let i = 0; i < 200 && !done(); i++) { if (s.lifeStory?.pending) command(s, 'life-story-defer'); if (s.paused) command(s, 'pause'); assert.equal(s.event, null); advance(s, 1); } assert.ok(done()); };
 const start = s.elapsed; wait(() => s.elapsed >= start + 25 && s.sites[0].biomass >= 18); const background = net(); assert.ok(background > 0);
 const built = command(s, 'build', { id: 'feeder', siteId: 'hollow' }); assert.equal(built.ok, true, built.message); wait(() => s.sites[0].organs.feeder === 1); assert.ok(net() > background * 1.25, `${net()} after a feeder, ${background} before`);
});
test('opening and adult memory show actionable source and priorities', () => {
 const s = fresh(); next(s,'thaw'); assert.match(microbialOriginPanel(s),/Sheltered meltwater pocket/); assert.match(microbialOriginPanel(s),/life-microbe-allocation/); const adult = emerged(); assert.match(microbialOriginMemory(adult),/Reach exposed runoff/);
});
