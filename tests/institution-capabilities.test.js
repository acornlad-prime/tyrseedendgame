import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/engine.js';
import { institutionsTick, militaryStrategy, restoreInstitutions, institutionsView } from '../src/institutions.js';
import { forcesTick, addGroup } from '../src/forces.js';
import { institutionsPanel } from '../src/institutions-ui.js';

const site = (s, id) => s.sites.find(x => x.id === id);
function ready() {
  const s = createGame(); s.campaign.act = 3;
  s.campaign.factions.combine.relation = -50;
  s.campaign.factions.combine.knownSites.push('granary');
  site(s, 'granary').owned = true;
  // Isolate intelligence from unrelated construction; no bank is created.
  for (const plan of Object.values(s.institutions.plans)) plan.cooldown = 90;
  return s;
}
function observe(s) {
  s.elapsed += 30;
  for (const plan of Object.values(s.institutions.plans)) plan.cooldown = 90;
  institutionsTick(s, {}, 30);
}
const report = s => s.institutions.observations.find(o => o.actorId === 'combine' && o.siteId === 'granary');

test('observed exposed capabilities change a local paid force request without reading hidden anatomy', () => {
  const s = ready(), granary = site(s, 'granary');
  granary.organs.shell = 2; granary.organs.nursery = 1; granary.organs.heart = 1;
  assert.equal(militaryStrategy(s, 'combine').desiredGroups, 2);
  observe(s);
  assert.deepEqual(report(s).capabilities, ['shell', 'nursery']);
  assert.deepEqual(s.campaign.factions.combine.knownCapabilities, ['shell', 'nursery']);
  const plan = militaryStrategy(s, 'combine');
  assert.equal(plan.targetId, 'granary'); assert.equal(plan.kind, 'secure');
  assert.equal(plan.desiredGroups, 4); assert.equal(plan.support, 100);
  granary.organs.shell = 0; granary.organs.nursery = 0;
  assert.deepEqual(militaryStrategy(s, 'combine'), plan, 'unobserved changes do not update a cached belief');
  observe(s);
  assert.equal(militaryStrategy(s, 'combine').desiredGroups, 2);
  assert.deepEqual(s.campaign.factions.combine.knownCapabilities, ['shell', 'nursery'], 'historical discoveries are retained');
});

test('veils, remote map knowledge, and stale reports cannot supply fresh capability intelligence', () => {
  const s = ready(), granary = site(s, 'granary');
  granary.organs.shell = 1; granary.organs.veil = 1;
  const remote = site(s, 'hollow'); remote.organs.nursery = 1;
  s.campaign.factions.combine.knownSites.push('hollow');
  observe(s);
  assert.deepEqual(report(s).capabilities, []); assert.equal(report(s).capabilitySeenAt, null);
  assert.equal(s.institutions.observations.some(o => o.actorId === 'combine' && o.siteId === 'hollow'), false);
  assert.equal(militaryStrategy(s, 'combine').desiredGroups, 2);
  granary.organs.veil = 0; observe(s);
  assert.equal(militaryStrategy(s, 'combine').desiredGroups, 3);
  const seen = report(s).capabilitySeenAt;
  granary.organs.veil = 1; observe(s);
  assert.equal(report(s).capabilitySeenAt, seen);
  s.elapsed = seen + 181;
  assert.equal(militaryStrategy(s, 'combine').desiredGroups, 2, 'uncertain old observations do not indefinitely inflate commitments');
});

test('knowledge at an unrelated front does not change a commitment and decisions cannot create formations', () => {
  const s = ready(); observe(s);
  const baseline = militaryStrategy(s, 'combine');
  const bank = s.campaign.factions.combine;
  bank.knownCapabilities.push('shell', 'nursery');
  assert.deepEqual(militaryStrategy(s, 'combine'), baseline);
  const snapshot = JSON.stringify(s);
  for (let i = 0; i < 10; i++) militaryStrategy(s, 'combine');
  assert.equal(JSON.stringify(s), snapshot);
  assert.equal(s.forces.groups.length, 0);
});

test('reinforcement requests recruit through the existing local paid force pipeline', () => {
  const s = ready(); site(s, 'granary').organs.shell = 1; observe(s);
  const plan = militaryStrategy(s, 'combine'), bank = s.campaign.factions.combine;
  for (let i = 0; i < 2; i++) {
    bank.biomass -= 70; bank.spent += 70;
    addGroup(s, { actorId: 'combine', formId: 'warden', capital: [70], siteId: plan.sourceId });
  }
  const before = bank.biomass, spent = bank.spent;
  forcesTick(s, {}, 30, { militaryStrategy });
  const groups = s.forces.groups.filter(g => g.actorId === 'combine');
  assert.equal(groups.length, 3, 'observed armor requires a third real formation before an assault');
  assert.ok(groups.every(g => g.location.kind === 'site' && g.location.siteId === plan.sourceId));
  assert.ok(before - bank.biomass >= 70); assert.ok(bank.spent - spent >= 70);
  assert.equal(s.forces.operations.some(o => o.actorId === 'combine'), false);
  const count = groups.length; bank.biomass = 0;
  forcesTick(s, {}, 30, { militaryStrategy });
  assert.equal(s.forces.groups.filter(g => g.actorId === 'combine').length, count);
  assert.equal(s.forces.operations.some(o => o.actorId === 'combine'), false, 'support cannot be committed without funds');
});

test('native capability records validate identities, times, provenance, and bounded evidence; legacy migrates honestly', () => {
  const s = ready(); site(s, 'granary').organs.shell = 1; observe(s);
  assert.deepEqual(restoreInstitutions(structuredClone(s.institutions), s), s.institutions);
  for (const mutate of [o => o.capabilities.push('shell'), o => o.capabilities.push('heart'), o => o.capabilitySeenAt = s.elapsed + 1, o => o.capabilitySeenAt = null, o => delete o.capabilities, o => o.capabilities.push('nursery')]) {
    const raw = structuredClone(s.institutions), o = raw.observations.find(o => o.actorId === 'combine' && o.siteId === 'granary');
    mutate(o); assert.throws(() => restoreInstitutions(raw, s));
  }
  const legacy = structuredClone(s.institutions); legacy.version = 1;
  for (const o of legacy.observations) { delete o.capabilities; delete o.capabilitySeenAt; }
  assert.throws(() => restoreInstitutions(legacy, s));
  const migrated = restoreInstitutions(legacy, s, false, {}, { legacyCapabilities: true });
  assert.equal(migrated.version, 2);
  for (let i = 0; i < migrated.observations.length; i++) {
    const { capabilities, capabilitySeenAt, ...old } = migrated.observations[i];
    assert.deepEqual(old, legacy.observations[i]); assert.deepEqual(capabilities, []); assert.equal(capabilitySeenAt, null);
  }
});


test('reported capability uncertainty and paid response are visible without mutating simulation', () => {
  const s = ready(); site(s, 'granary').discovered = true; site(s, 'granary').organs.shell = 1; observe(s);
  const snapshot = JSON.stringify(s), view = { institutions: institutionsView(s) };
  const html = institutionsPanel(s, view, { escape: String, num: String, actionButton: () => '' });
  assert.match(html, /Reported armor/); assert.match(html, /one paid local formation/); assert.match(html, /180 seconds/);
  assert.equal(JSON.stringify(s), snapshot);
});
