import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/engine.js';
import { addGroup, forcesAction, forcesTick, groupEffects, launchOperation, withdrawActorOperations } from '../src/forces.js';
import { paidGroup } from './helpers/force-fixtures.js';

const at = (s, id) => s.sites.find(x => x.id === id);
const active = o => ['moving', 'fighting', 'holding'].includes(o.status);

// Located unit scenarios pay every formation and expedition from its actual bank.
// Mother’s full autonomous production/arrival path is covered in mother.test.js.
function expedition({ count = 2, defenders = 4, support = 60, withdrawAt = .1 } = {}) {
  const s = createGame(); s.campaign.act = 5;
  Object.assign(at(s, 'pelagos'), { owned: true, discovered: true });
  at(s, 'hollow').biomass = 3000;
  if (defenders) paidGroup(s, 'colossus', 'pelagos', { count: defenders });
  const bank = s.late.mother;
  bank.biomass -= 450 * count; bank.spent += 450 * count;
  const g = addGroup(s, { actorId: 'mother', formId: 'colossus', capital: Array(count).fill(450), siteId: 'rendezvous', readiness: .6 });
  const api = {
    motherHasSupport: (s, id) => id === 'rendezvous' && !at(s, id).owned,
    motherKnows: () => true,
    militaryStrategy: () => null,
    defenseAt: (s, target) => groupEffects(s, target).defense,
  };
  const launched = launchOperation(s, { actorId: 'mother', kind: 'secure', sourceId: 'rendezvous', siteId: 'pelagos', groupIds: [g.id], support, withdrawAt }, api);
  assert.equal(launched.ok, true, launched.message);
  const o = s.forces.operations.find(x => x.id === launched.operationId);
  const tick = () => { s.elapsed += .25; forcesTick(s, { siteRates: { pelagos: { maintenanceFactor: 1 } } }, .25, api); };
  const until = predicate => { for (let n = 0; n < 2000 && !predicate(); n++) tick(); assert.ok(predicate()); };
  return { s, o, g, api, tick, until };
}

test('perfect local defense earns one resistance credit after actual arrival and losses at zero conquest progress', () => {
  const { s, o, until, tick } = expedition();
  until(() => o.status === 'fighting');
  assert.equal(o.progress, 0); assert.equal(o.losses, 0); assert.equal(s.late.mother.repelled, 0);
  assert.ok(o.groupIds.every(id => s.forces.groups.some(g => g.id === id && g.location.kind === 'site' && g.location.siteId === 'pelagos')));
  until(() => !active(o));
  assert.equal(o.status, 'lost'); assert.equal(o.progress, 0); assert.equal(o.losses, 900);
  assert.equal(s.late.mother.repelled, 1); assert.equal(at(s, 'pelagos').owned, true);
  tick(); assert.equal(s.late.mother.repelled, 1, 'terminal history cannot award resistance twice');
});

test('supplies exhausted before arrival do not count as repelling an invasion', () => {
  const { s, o, g, until } = expedition({ count: 8, support: 20 });
  until(() => {
    // Operations exclusively pay these bodies' field upkeep: shortage ends the
    // commitment instead of introducing transit injury into its combat losses.
    assert.equal(o.losses, 0); assert.equal(g.capital.length, 8); assert.equal(g.readiness, .6);
    return !active(o);
  });
  assert.equal(o.status, 'withdrawn'); assert.match(o.reason, /supply is exhausted/);
  assert.equal(g.location.kind, 'travel'); assert.equal(g.location.to, 'rendezvous');
  assert.equal(o.progress, 0); assert.equal(o.losses, 0); assert.equal(s.late.mother.repelled, 0);
});

test('arrival with no fought combat does not itself earn resistance credit', () => {
  const { s, o, until, tick } = expedition({ count: 8, support: 27.2 });
  until(() => o.status === 'fighting' || !active(o));
  assert.equal(o.status, 'fighting'); assert.equal(o.losses, 0); assert.equal(o.progress, 0);
  tick();
  assert.equal(o.status, 'withdrawn'); assert.equal(s.late.mother.repelled, 0);
});

for (const cause of ['parley', 'source loss']) {
  test(`an engaged intervention ended by ${cause} does not earn combat resistance`, () => {
    const { s, o, api, until, tick } = expedition({ defenders: 0 });
    until(() => o.progress > 0);
    assert.equal(o.status, 'fighting'); assert.equal(s.late.mother.repelled, 0);
    if (cause === 'parley') {
      s.late.mother.parley = true; s.late.mother.paid = 500; s.late.mother.opposed = false;
    } else if (cause === 'source loss') at(s, 'rendezvous').owned = true;
    tick();
    assert.equal(o.status, 'withdrawn'); assert.equal(s.late.mother.repelled, 0);
  });
}

test('a caller cannot cancel Mother’s intervention to manufacture resistance credit', () => {
  const { s, o, api, until } = expedition({ defenders: 0 });
  until(() => o.progress > 0);
  const before = structuredClone(s);
  assert.equal(forcesAction(s, 'operation-withdraw', { id: o.id }, api).ok, false);
  assert.equal(withdrawActorOperations(s, 'mother', api).ok, false);
  assert.deepEqual(s, before); assert.equal(s.late.mother.repelled, 0);
});
