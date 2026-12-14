import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/engine.js';
import { addGroup, launchOperation, forcesTick } from '../src/forces.js';
import { CREATURES } from '../src/content.js';
const at = (s, id) => s.sites.find(t => t.id === id);
function ready() {
  const s = createGame(); s.campaign.act = 3;
  const f = s.campaign.factions.directorate, cost = CREATURES.find(d => d.id === 'warden').cost;
  f.biomass -= cost; f.spent += cost; f.knownSites.push('foundry', 'forest'); at(s, 'foundry').owned = true;
  const g = addGroup(s, { actorId: 'directorate', formId: 'warden', capital: [cost], siteId: 'plateau', readiness: 1 });
  assert.equal(launchOperation(s, { actorId: 'directorate', kind: 'defend', sourceId: 'plateau', siteId: 'plateau', groupIds: [g.id], support: 90 }).ok, true);
  return { s, g };
}
const plan = (extra = {}) => ({ sourceId: 'plateau', targetId: 'foundry', kind: 'secure', formId: 'warden', desiredGroups: 1, support: 90, withdrawAt: .6, hungerResponse: true, ...extra });
test('an evidence-bound response redeploys its paid standing local force into an ordinary paid adjacent assault', () => {
  const { s, g } = ready(), before = s.campaign.factions.directorate.biomass;
  s.elapsed += 30; forcesTick(s, {}, 30, { militaryStrategy: (_, id) => id === 'directorate' ? plan() : null });
  assert.equal(s.forces.operations[0].status, 'withdrawn'); assert.equal(s.forces.operations[1].status, 'moving'); assert.deepEqual(s.forces.operations[1].groupIds, [g.id]); assert.equal(g.location.kind, 'travel'); assert.equal(g.location.from, 'plateau'); assert.equal(g.location.to, 'foundry');
  assert.ok(s.campaign.factions.directorate.biomass < before); assert.equal(s.forces.groups.length, 1);
});
test('generic strategy labels and unreachable response targets cannot release a standing force', () => {
  for (const extra of [{ hungerResponse: false }, { targetId: 'forest' }]) {
    const { s, g } = ready(); s.elapsed += 30; forcesTick(s, {}, 30, { militaryStrategy: (_, id) => id === 'directorate' ? plan(extra) : null });
    assert.equal(s.forces.operations.length, 1); assert.equal(s.forces.operations[0].status, 'holding'); assert.equal(g.location.siteId, 'plateau');
  }
});
