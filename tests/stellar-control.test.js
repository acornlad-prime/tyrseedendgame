import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, act, getView, restoreGame, DISCOVERIES } from '../src/engine.js';
import { addGroup, stellarControlActors, validateOperation } from '../src/forces.js';
import { anatomy, run, command, site, near, copy } from './helpers/mobility-fixture.js';
import { paidGroup } from './helpers/force-fixtures.js';

function expedition({ garrison = true, armed = true } = {}) {
  const s = createGame(); s.campaign.act = 5; s.campaign.path = 'partnership'; s.campaign.city.status = 'aided';
  s.actors.directorate.defeated = true; s.flags = { encounter: true, echo: true, pactOffered: true };
  s.discoveries = DISCOVERIES.map(d => d.id);
  site(s, 'hollow').biomass = 10000; anatomy(s, 'hollow', { cortex: 6, solar: 2 });
  Object.assign(site(s, 'cinderbelt'), { owned: true, discovered: true, biomass: 6000 });
  anatomy(s, 'cinderbelt', { heart: 1, solar: 1, collector: 1 });
  site(s, 'hollow').biomass -= 2200; s.stats.spent += 2200; site(s, 'cinderbelt').biomass -= 1500;
  Object.assign(s.late.ark, { built: true, capital: 2200, siteId: 'orbital', location: 'cinderbelt', launched: true, biomass: 1500 });
  const groups = [];
  if (armed) for (let i = 0; i < 2; i++) {
    const g = paidGroup(s, 'colossus', 'cinderbelt', { fundingSiteId: 'cinderbelt', count: 3, biomass: 60 });
    command(s, 'group-embark', { groupId: g.id }); groups.push(g);
  }
  if (garrison) {
    s.late.mother.biomass -= 1100; s.late.mother.spent += 1100;
    addGroup(s, { actorId: 'mother', formId: 'colossus', capital: [450, 450], siteId: 'pelagos', biomass: 200 });
  }
  s.late.mother.opposed = true; s.late.mother.stage = 'demands'; s.selectedSite = 'cinderbelt';
  anatomy(s, 'hollow', {}); // Refresh derived totals after the fixture's paid transfers.
  return { s, groups };
}

// This shore has no authored lineage/owner marker and no retained victory log.
// Only its surviving, paid local bodies demonstrate the changed control.
test('a physically held neutral stellar shore cannot auto-found; recapture fights its garrison before a separate paid root', () => {
  const { s, groups } = expedition(), shore = site(s, 'pelagos');
  assert.equal(shore.owner, null); assert.equal(shore.lineage, undefined); assert.equal(s.forces.operations.length, 0);
  assert.deepEqual(stellarControlActors(s, shore), ['mother']);
  command(s, 'voyage', { id: shore.id }); run(s, 240);
  assert.equal(s.late.ark.voyage, null); assert.equal(s.late.ark.location, shore.id);
  assert.equal(shore.owned, false); assert.equal(shore.organs.heart, 0); assert.equal(shore.biomass, 0);
  assert.ok(getView(s).late.ark.hostileShore); assert.equal(act(s, 'ark-found').ok, false);
  assert.ok(groups.every(g => g.location.kind === 'ark')); assert.deepEqual(restoreGame(copy(s)), s);
  const opening = s.late.ark.biomass, lost = s.late.mother.lost;
  command(s, 'operation', { kind: 'secure', sourceId: shore.id, siteId: shore.id, groupIds: groups.map(g => g.id), support: 100, withdrawAt: .2 });
  const op = s.forces.operations.at(-1); assert.equal(op.sourceKind, 'ark'); near(opening - s.late.ark.biomass, 100);
  run(s, 1); assert.equal(op.status, 'fighting'); assert.ok(getView(s).forces.operations.find(o => o.id === op.id).opposition > 0);
  assert.deepEqual(restoreGame(copy(s)), s); run(s, 100);
  assert.equal(op.status, 'won'); assert.equal(shore.owned, true); assert.equal(shore.organs.heart, 0);
  assert.ok(s.late.mother.lost > lost, 'the actual defending formation suffers paid casualties');
  const arkBefore = s.late.ark.biomass, spent = s.stats.spent, localBefore = shore.biomass;
  command(s, 'ark-found'); near(arkBefore - s.late.ark.biomass, 200); near(s.stats.spent - spent, 146); near(shore.biomass - localBefore, 54);
  assert.equal(shore.organs.heart, 1); assert.equal(shore.organs.feeder, 1); assert.equal(shore.organs.collector, 1);
  assert.deepEqual(shore.organCosts.heart, [100]); assert.deepEqual(restoreGame(copy(s)), s);
});

test('unarmed arrival and unopposed attack cannot bypass a surviving Mother garrison', () => {
  const { s } = expedition({ armed: false }); const before = copy(s);
  const refused = act(s, 'voyage', { id: 'pelagos' }); assert.equal(refused.ok, false); assert.match(refused.message, /combat-ready/); assert.deepEqual(s, before);
  const armed = expedition(); armed.s.late.mother.opposed = false;
  assert.match(act(armed.s, 'voyage', { id: 'pelagos' }).message, /oppose Mother/);
  armed.s.late.ark.location = 'pelagos'; site(armed.s, 'pelagos').discovered = true;
  assert.match(validateOperation(armed.s, { kind: 'secure', sourceId: 'pelagos', siteId: 'pelagos', groupIds: armed.groups.map(g => g.id), support: 100 }).message, /oppose Mother/);
});

test('unrelated neutral planets retain their ordinary paid foundation and cannot be occupied for free', () => {
  const { s } = expedition({ garrison: false, armed: false });
  assert.deepEqual(stellarControlActors(s, 'pelagos'), []);
  const before = s.late.ark.biomass; command(s, 'voyage', { id: 'pelagos' }); run(s, 240);
  const shore = site(s, 'pelagos'); assert.equal(shore.owned, true); assert.equal(shore.organs.heart, 1);
  near(before - s.late.ark.biomass, 180 + 200 + 240 * .02);
  assert.match(validateOperation(s, { kind: 'secure', sourceId: 'pelagos', siteId: 'pelagos', groupIds: [], support: 40 }).message, /Unclaimed ground/);
});

test('control follows located capable bodies and held assets, never historical victories or nonmilitary visitors', () => {
  const { s } = expedition(); const g = s.forces.groups.find(g => g.actorId === 'mother');
  g.location = { kind: 'travel', from: 'pelagos', to: 'rendezvous', progress: 0, duration: 50 };
  assert.deepEqual(stellarControlActors(s, 'pelagos'), []);
  g.location = { kind: 'site', siteId: 'pelagos' }; g.formId = 'envoy'; assert.deepEqual(stellarControlActors(s, 'pelagos'), []);
  s.forces.operations.push({ id: 'historical-only', actorId: 'mother', kind: 'secure', targetId: 'pelagos', status: 'won' });
  assert.deepEqual(stellarControlActors(s, 'pelagos'), []);
  s.lineage.sites.push({ siteId: 'pelagos', assets: [{ kind: 'relay', capital: 500, health: 1, status: 'held' }] });
  assert.deepEqual(stellarControlActors(s, 'pelagos'), ['mother']);
  s.lineage.sites[0].assets[0].status = 'destroyed'; assert.deepEqual(stellarControlActors(s, 'pelagos'), []);
});

test('a lawful Mother berth grants access but no foundation, territory or command', () => {
  const { s } = expedition({ garrison: false, armed: false });
  s.late.mother.opposed = false; s.lineage.legacyBerths.push('rendezvous');
  s.late.ark.location = 'pelagos'; site(s, 'pelagos').discovered = true;
  command(s, 'voyage', { id: 'rendezvous' }); run(s, 240);
  const shore = site(s, 'rendezvous'); assert.equal(s.late.ark.voyage, null); assert.equal(shore.owned, false); assert.equal(shore.organs.heart, 0);
  assert.equal(getView(s).late.ark.hostileShore, false); assert.equal(act(s, 'ark-found').ok, false); assert.deepEqual(restoreGame(copy(s)), s);
});
