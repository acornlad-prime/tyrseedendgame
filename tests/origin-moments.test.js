import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import { act, createGame, getView, restoreGame, step } from '../src/engine.js';
import { MICROBIAL_ROUTES, microbialOriginView } from '../src/microbial-origin.js';
import { bodyMoment, originMoment } from '../src/origin-moments.js';

// Every state here is played from a new game with public commands. The refusal
// cases below alter one named fact of an earned encounter and say so.
const LIMIT = 15 * 60;
const WATER = ['stale', 'foul', 'ready-stale'];
const plain = s => JSON.parse(JSON.stringify(s));
const exact = (s, label = 'an exact save') => assert.deepEqual(restoreGame(plain(s)), plain(s), label);
const command = (s, action, payload) => { const r = act(s, action, payload); assert.ok(r.ok, `${action} ${JSON.stringify(payload)}: ${r.message}`); return r; };
const wait = (s, seconds) => {
  if (s.lifeStory?.pending) command(s, 'life-story-defer');
  if (s.paused && !s.event) command(s, 'pause');
  const from = s.elapsed; step(s, seconds); assert.ok(s.elapsed > from, 'time moves');
};
const home = s => s.sites.find(t => t.id === s.microbialOrigin.siteId);

/** At most three choices, and nothing offered as available is then refused. */
const checked = new Set();
function checkChoices(s, moment, scope) {
  assert.ok(moment.choices.length <= 3, `${moment.id} offers ${moment.choices.length} choices`);
  for (const c of moment.choices) {
    const key = `${scope}/${moment.id}/${c.action}/${JSON.stringify(c.payload)}/${!c.reason}`;
    if (c.reason || checked.has(key)) continue;
    checked.add(key);
    const r = act(structuredClone(s), c.action, c.payload);
    assert.ok(r.ok, `${moment.id} offered "${c.label}", then refused it: ${r.message}`);
  }
}

const grows = c => c.action === 'life-microbe-start', open = m => m.choices.filter(c => !c.reason && !c.current);
const offered = m => m.recommended === false || m.id === 'resting' ? null : open(m).find(c => c.advised) || open(m)[0];
const ways = {
  // Takes whatever is offered first.
  follows: offered,
  // Never pays to change: lies still whenever the water or the hunger turns.
  rests: m => [...WATER, 'costly'].includes(m.id) ? open(m).find(grows) || open(m).find(c => c.payload.id === 'rest') : offered(m),
  // Takes the steps that make it larger and answers nothing else.
  silent: m => open(m).find(c => grows(c) || c.action === 'life-microbe-sense'),
  // Grows when told to, then ignores what that does to the water.
  heedless: m => [...WATER, 'costly'].includes(m.id) ? open(m).find(grows) : offered(m),
};
function live(s, way, done, { routeId, limit = LIMIT } = {}) {
  const seen = new Set();
  while (!done(s, seen) && s.elapsed < limit) {
    const view = microbialOriginView(s), moment = originMoment(view);
    if (!seen.has(moment.id)) assert.deepEqual(originMoment(getView(s, { includePlanning: false }).microbialOrigin), moment, 'the screen and this test read the same moment');
    seen.add(moment.id); checkChoices(s, moment, view.stage);
    if (done(s, seen)) break; // before answering the moment that was waited for
    const c = moment.id === 'divide' ? moment.choices.find(x => x.payload.id === `colony-${routeId}`) : ways[way](moment);
    if (c) command(s, c.action, c.payload);
    wait(s, 2);
  }
  return seen;
}
const reached = stage => s => s.microbialOrigin.stage === stage;
const soured = (s, seen) => WATER.some(id => seen.has(id));

const films = {}, waters = {}, bodies = {};
before(() => {
  // Until the film spreads, every kind of player has the same single step to take.
  // Those who grow when offered it also share everything up to the first bad water.
  for (const { id: routeId } of MICROBIAL_ROUTES) {
    const s = createGame('hollow'); live(s, 'follows', reached('habitat'), { routeId });
    assert.equal(s.microbialOrigin.stage, 'habitat'); assert.equal(s.microbialOrigin.routeId, routeId); films[routeId] = plain(s);
    assert.ok(soured(s, live(s, 'follows', soured)), 'growing sours the water'); waters[routeId] = plain(s);
  }
});

for (const { id: routeId } of MICROBIAL_ROUTES) for (const way of ['follows', 'rests', 'silent']) {
  test(`${routeId}: a player who ${{ follows: 'follows the offered choices', rests: 'only rests', silent: 'never answers anything' }[way]} takes shape within fifteen minutes`, () => {
    const s = restoreGame(structuredClone((way === 'silent' ? films : waters)[routeId])); live(s, way, reached('emerged'));
    assert.equal(s.microbialOrigin.stage, 'emerged', `still ${s.microbialOrigin.stage} at ${s.elapsed} s`);
    exact(s); if (way === 'follows') bodies[routeId] = plain(s);
  });
}

test('resting is offered only where it can help', () => {
  const s = restoreGame(structuredClone(waters.marine)), rest = m => m.choices.some(c => c.payload.id === 'rest');
  const now = () => microbialOriginView(s); assert.ok(WATER.includes(originMoment(now()).id)); assert.ok(rest(originMoment(now())));
  const v = now(); assert.ok(!rest(originMoment({ ...v, allocations: v.allocations.filter(a => a.id !== 'rest') })), 'older lives never learned to rest');
  // Authored food, so that the crossing itself is an ordinary paid move.
  home(s).biomass += v.cellular.patches.find(p => p.id === 'brine').costKg; command(s, 'life-microbe-move', { id: 'brine' });
  const still = originMoment(now()); assert.ok(WATER.includes(still.id), still.id); assert.ok(!rest(still), 'still salt water never clears for a body that needs air');
  assert.ok(open(still).length > 0, 'something else is possible'); checkChoices(s, still, 'brine');
});

test('an eaten place offers growth first, when it can be paid for', () => {
  const s = restoreGame(structuredClone(films.station)); live(s, 'follows', (_, seen) => seen.has('ready') || seen.has('ready-stale'));
  const v = microbialOriginView(s), empty = originMoment({ ...v, foodSource: { ...v.foodSource, accessibleKg: 0 } }); // Authored: only the eaten patch.
  assert.equal(empty.id, 'empty'); assert.ok(empty.choices.length <= 3); assert.ok(grows(empty.choices[0]) && !empty.choices[0].reason); command(s, empty.choices[0].action, empty.choices[0].payload);
});

test('growing without answering the water turns it stale, then foul, and lying still always recovers', () => {
  const s = restoreGame(structuredClone(waters.marine)), seen = live(s, 'heedless', (_, seen) => seen.has('foul'));
  assert.ok(seen.has('stale') && seen.has('foul'), [...seen].join(', '));
  assert.equal(s.microbialOrigin.stage, 'habitat');
  live(s, 'rests', reached('emerged')); assert.equal(s.microbialOrigin.stage, 'emerged', 'free rest leads out of foul water');
});

let contact;
const current = s => s.communityHunting.cases.find(c => c.id === (s.event?.caseId ?? contact.event.caseId));
const altered = change => { const s = structuredClone(contact); change(current(s), s); return s; };
const encounter = s => getView(s, { includePlanning: false }).currentEvent.choices;

test('the grown body keeps the same rules until somebody arrives', () => {
  const s = restoreGame(structuredClone(bodies.station)), seen = new Set(), start = s.elapsed;
  while (!s.event && s.elapsed < start + 600) {
    const moment = bodyMoment(s, getView(s, { includePlanning: false })); assert.ok(moment, 'the body still speaks');
    seen.add(moment.id); checkChoices(s, moment, 'body');
    // Grow each new part once, and prepare nothing for the visitor.
    const c = moment.choices.find(x => !x.reason && x.action === 'build' && !home(s).organs[x.payload.id]);
    if (c) command(s, c.action, c.payload);
    wait(s, 10);
  }
  assert.ok(seen.has('empty-body') && seen.has('deaf') && seen.has('footsteps'), [...seen].join(', '));
  assert.equal(s.event?.id, 'community-hunt'); contact = plain(s);
  const c = current(s); assert.equal(c.count, 1); assert.equal(c.method, null); assert.ok(home(s).organs.feeder >= 1);
});

test('a waiting encounter saves exactly', () => exact(contact));

test('a lone visitor can be seized unprepared for exactly 4 kg, loudly, and the save survives every step', () => {
  const s = restoreGame(structuredClone(contact)), c = current(s), source = s.sites.find(t => t.id === c.communityId);
  home(s).biomass = Math.max(home(s).biomass, 6); // Authored only if this body happened to arrive poorer.
  for (const id of ['capture', 'attack']) assert.equal(encounter(s).find(x => x.id === id).disabledReason, '');
  const food = home(s).biomass, spent = s.stats.spent, people = source.population, residue = c.evidence.residue;
  command(s, 'choice', { id: 'capture' });
  assert.ok(Math.abs(food - home(s).biomass - 4) < 1e-9); assert.ok(Math.abs(s.stats.spent - spent - 4) < 1e-9);
  assert.equal(c.method, 'lunge'); assert.equal(c.outcome, 'captured'); assert.equal(source.population, people - 1);
  assert.equal(c.evidence.residue, Math.min(20, residue + 12)); assert.equal(c.status, 'report'); assert.ok(c.reportRemaining <= 15);
  exact(s, 'held');
  const held = bodyMoment(s, getView(s, { includePlanning: false })); assert.equal(held.id, 'held'); checkChoices(s, held, 'body');
  const gut = s.localHabitat.gutKg, stored = home(s).biomass;
  command(s, 'community-hunt', { id: 'process', caseId: c.id });
  assert.equal(c.outcome, 'processed'); assert.ok(Math.abs(s.localHabitat.gutKg - gut - 45) < 1e-9); assert.equal(home(s).biomass, stored);
  exact(s, 'processed');
  const later = restoreGame(plain(s)); for (let i = 0; i < 16; i++) wait(later, 1);
  assert.equal(later.communityHunting.cases.find(x => x.id === c.id).reported, true, 'the alarm comes within fifteen seconds'); exact(later, 'after the alarm');
});

test('eating a lone visitor at once pays the same 4 kg and saves exactly', () => {
  const s = restoreGame(structuredClone(contact)), c = current(s); home(s).biomass = 4; // Authored: exactly enough.
  const gut = s.localHabitat.gutKg; command(s, 'choice', { id: 'attack' });
  assert.equal(home(s).biomass, 0); assert.equal(c.method, 'lunge'); assert.equal(c.outcome, 'processed'); assert.ok(Math.abs(s.localHabitat.gutKg - gut - 45) < 1e-9); exact(s);
});

for (const [name, change] of [
  ['a group', c => { c.count = 2; }],
  ['an escort', c => { c.protections.escort = true; }],
  ['a trap', c => { c.protections.trap = true; }],
  ['no feeder', (_, s) => { home(s).organs.feeder = 0; }],
  ['too little food', (_, s) => { home(s).biomass = 3.9; }],
]) test(`an unprepared seizure is refused with ${name}, and costs nothing`, () => {
  for (const id of ['capture', 'attack']) {
    const s = altered(change), facts = () => plain({ food: home(s).biomass, spent: s.stats.spent, hunting: s.communityHunting, people: s.sites.map(t => t.population), held: s.communityHuntLedger, gut: s.localHabitat.gutKg, event: s.event.id }), was = facts();
    assert.ok(encounter(s).find(x => x.id === id).disabledReason, 'the screen says why');
    assert.equal(act(s, 'choice', { id }).ok, false); assert.deepEqual(facts(), was);
    assert.equal(act(s, 'choice', { id: 'withdraw' }).ok, true, 'letting them pass is always possible');
  }
});

const speak = s => bodyMoment(s, getView(s, { includePlanning: false }));
const squad = s => s.forces.operations.find(o => o.communityRoute && o.targetId === home(s).id);
/** Lives on, letting later visitors pass, until a moment arrives. Answers nothing unless told how. */
function dwell(s, done, answer = () => null, limit = 450) {
  const from = s.elapsed, seen = [];
  while (s.elapsed < from + limit) {
    if (s.event) command(s, 'choice', { id: 'withdraw' });
    const moment = speak(s); assert.ok(moment); if (seen.at(-1) !== moment.id) seen.push(moment.id); checkChoices(s, moment, 'body');
    if (done(moment, s)) return seen;
    const c = answer(moment); if (c) command(s, c.action, c.payload);
    wait(s, 5);
  }
  assert.fail(`waited ${limit} s through ${seen.join(', ')}`);
}

let found, survived;
test('a meal whose marks are never buried brings soldiers to a living body', () => {
  const s = restoreGame(structuredClone(contact)); assert.equal(act(s, 'defend', { siteId: home(s).id }).ok, false, 'nothing to brace against yet');
  command(s, 'choice', { id: 'attack' }); assert.equal(act(s, 'defend', { siteId: home(s).id }).ok, false);
  const seen = dwell(s, m => m.id === 'found'); assert.ok(seen.includes('hunted'), seen.join(', '));
  assert.ok(home(s).owned && !home(s).ruined && !s.ending); assert.ok(['moving', 'fighting'].includes(squad(s).status)); exact(s); found = plain(s);
});

test('a first body braces by instinct, once, and the soldiers cannot cut it out', () => {
  const s = restoreGame(structuredClone(found)); assert.ok(!s.discoveries.includes('defense'));
  const brace = speak(s).choices.find(c => c.action === 'defend'); assert.equal(brace.reason, '');
  const food = home(s).biomass; command(s, brace.action, brace.payload); assert.ok(Math.abs(food - home(s).biomass - brace.costKg) < 1e-9);
  const paid = home(s).biomass; assert.equal(act(s, 'defend', brace.payload).ok, false, 'a second brace is refused'); assert.equal(home(s).biomass, paid);
  assert.ok(!speak(s).choices.some(c => c.action === 'defend')); exact(s, 'while bracing');
  dwell(s, () => s.defenseBoost > 0); assert.equal(s.defenseSiteId, home(s).id); exact(s, 'braced');
  const op = squad(s).id; dwell(s, m => m.id !== 'found');
  const spent = s.forces.operations.find(o => o.id === op); assert.equal(spent?.status, 'lost'); assert.equal(spent.progress, 0, 'they never begin to cut');
  assert.ok(home(s).owned && !home(s).ruined && !s.ending); assert.ok(!s.discoveries.includes('defense')); exact(s, 'after the soldiers'); survived = plain(s);
});

test('tendrils help an unbraced first body hold on, up to four of them', () => {
  const s = restoreGame(structuredClone(found)); while (squad(s).status !== 'fighting') { if (s.event) command(s, 'choice', { id: 'withdraw' }); wait(s, 1); }
  // Authored: only the number of tendrils differs between these bodies.
  const bodies = [1, 4, 8].map(n => { const t = structuredClone(s); home(t).organs.feeder = n; return t; }), over = t => squad(t).status !== 'fighting';
  const [one, four, eight] = bodies; let seconds = 0;
  while (!over(four)) { assert.ok(seconds++ < 120, 'four tendrils win'); for (const t of bodies) { if (t.event) command(t, 'choice', { id: 'withdraw' }); wait(t, 1); } }
  assert.ok(home(four).owned); assert.ok(over(eight)); assert.equal(squad(eight).progress, squad(four).progress, 'no more help beyond four'); assert.ok(!over(one), 'one tendril is still struggling');
});

test('an eaten pocket offers a way on, and following it ends in food', () => {
  const s = restoreGame(structuredClone(survived)); dwell(s, m => m.id === 'spent');
  const old = getView(s, { includePlanning: false }).localHabitat; assert.ok(old.nodes.filter(n => n.active).every(n => n.remainingKg < 1), 'nothing worth staying for');
  assert.ok(open(speak(s)).length > 0); exact(s);
  dwell(s, (m, t) => !['spent', 'growing'].includes(m.id) && getView(t, { includePlanning: false }).localHabitat.flow.extractionKgPerSecond > 0, m => m.id === 'spent' ? open(m)[0] : null);
  const fresh = getView(s, { includePlanning: false }).localHabitat; assert.notEqual(fresh.selectedId, old.selectedId); exact(s);
});

test('somebody walking home is no longer held', () => {
  const s = restoreGame(structuredClone(contact)); command(s, 'choice', { id: 'capture' }); const held = speak(s); assert.equal(held.id, 'held');
  const c = current(s), go = held.choices.find(x => x.payload.id === 'release'); assert.equal(go.reason, ''); command(s, go.action, go.payload);
  assert.equal(c.outcome, 'captured', 'still on the way'); assert.notEqual(speak(s).id, 'held'); exact(s, 'walking home');
  dwell(s, m => { assert.notEqual(m.id, 'held'); return c.outcome === 'released'; }); assert.notEqual(speak(s).id, 'held'); exact(s, 'home again');
});
