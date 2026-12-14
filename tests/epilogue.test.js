import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createGame } from '../src/engine.js';
import { newDaughter, createAccessAgreement } from '../src/governance.js';
import { endingBody, endingLedger, rememberedLife, inheritanceAccount, inheritedHistory } from '../src/epilogue.js';
const at = (s, id) => s.sites.find(x => x.id === id);
const end = s => { s.name = 'Undertow'; s.ending = { kind: 'inheritance', title: 'Begin beyond her reach', body: 'old generic settlement with Mother' }; s.late.outcome = { resolution: 'separate', siteId: 'cinderbelt', inheritance: { ...s.late.inheritance } }; return s; };

test('Separate epilogue names an actual life and never invents a Mother compact or actual births', () => {
  const s = end(createGame()); s.flags.encounter = true; s.identity.chosenAt = 100;
  s.campaign.city.status = 'sheltered'; s.campaign.city.serviceSeconds = 300;
  const d = newDaughter(s, 'daughter-one', at(s, 'marsh')); d.name = 'Aster'; s.campaign.daughters.push(d);
  s.sibling.awakened = true; s.sibling.holdings = ['uplands']; at(s, 'uplands').owner = 'sibling';
  s.sibling.rivalry.plan = { id: 'rival-1', sourceId: 'uplands', targetId: 'cinderbelt', status: 'completed', response: 'compromise', cededStock: 901.9, cededCapital: 394 };
  s.settlements.cohorts.push({ id: 'passenger-1', count: 100000, originId: 'directorate', civicId: 'directorate', consent: 'voluntary', location: 'site', siteId: 'lunar_refuge' });
  const text = endingLedger(s);
  for (const fragment of ['Undertow', 'Ilya', 'Mara Venn', 'Leth', 'Aster', 'existing body', 'Bracken kept the territorial exchange', '901', '394', '100,000 voluntary passengers', 'Far-Side Refuge', 'No compact with Mother was accepted', 'No materially founded descendant']) assert.ok(text.includes(fragment), fragment);
  assert.ok(!text.includes('Your separate settlement with Mother'));
});

test('epilogue distinguishes unfinished passage, unknown consent, deaths and completed settlement', () => {
  const s = end(createGame()); s.flags.encounter = true; s.flags.visitorLost = true;
  s.campaign.city.status = 'consumed';
  s.settlements.cohorts = [
    { id: 'passenger-1', count: 100, originId: 'city', civicId: 'cities', consent: 'voluntary', location: 'ark' },
    { id: 'passenger-2', count: 200, originId: 'city', civicId: 'cities', consent: 'voluntary', location: 'lost' },
    { id: 'passenger-3', count: 300, originId: null, civicId: null, consent: 'unknown', location: 'site', siteId: 'pelagos' },
  ];
  const text = endingLedger(s);
  for (const fragment of ['Ilya never returned', 'Sora', 'Leth was consumed', 'does not establish Mara’s individual fate', '100 voluntary passengers', 'remain aboard', '200 voluntary passengers', 'were lost', '300 passengers whose consent was not recorded']) assert.ok(text.includes(fragment), fragment);
});

test('accepted and broken commitments, failed work and real rescue arrivals survive the ending', () => {
  const s = end(createGame()); createAccessAgreement(s, 'cities');
  s.governance.agreements[0].status = 'breached'; s.governance.agreements[0].breach = 'The promised power was not supplied.';
  s.lineage.compact = { kind: 'autonomy', status: 'breached', terms: { id: 'provision' }, arrears: 10 };
  s.institutions.projects = [{ id: 'institution-1', actorId: 'cities', kind: 'evacuation', siteId: 'metropolis', targetId: 'city', joint: true, status: 'completed', movedPopulation: 70000 }, { id: 'institution-2', actorId: 'cities', kind: 'waterworks', siteId: 'city', status: 'disrupted', movedPopulation: 0, reason: 'The support was destroyed.' }];
  s.strategicOperations.records = [{ id: 'strategic-1', kind: 'withdrawal', sourceId: 'metropolis', targetId: 'city', status: 'failed' }];
  const text = endingLedger(s);
  for (const fragment of ['was breached', 'Mother’s accepted autonomy compact is breached', 'your funded cooperation moved 70,000 people', 'waterworks project', 'was disrupted', 'withdrawal', 'failed']) assert.ok(text.includes(fragment), fragment);
  assert.ok(!text.includes('No compact with Mother'));
});

test('intended inheritance and actual founded, lost and rejoined daughter histories remain distinct', () => {
  const s = end(createGame()); const d = newDaughter(s, 'daughter-one', at(s, 'marsh')); d.name = 'Aster'; d.status = 'integrated'; s.campaign.daughters.push(d);
  s.descendants.records = [{ id: 'descendant-1', daughterId: d.id, siteId: 'marsh', inheritance: { priority: 'consume', natives: 'avoid', autonomy: 'bound' } }];
  s.descendants.jobs = [{ id: 'descendant-2' }];
  assert.match(rememberedLife(s).join(' '), /Aster, a materially founded descendant born.*agreed to rejoin/);
  assert.match(inheritanceAccount(s), /1 materially founded descendant has actually been born/);
  assert.match(inheritanceAccount(s), /1 paid birth commitment remains unfinished/);
  s.daughterPlans.records.push({ kind: 'coerce', daughterId: d.id, status: 'completed' });
  assert.match(rememberedLife(s).join(' '), /forced back into your command/);
  d.status = 'lost'; assert.match(rememberedLife(s).join(' '), /no surviving autonomous body/);
});

test('birth history is bounded and preserves a specific past without predicting future births', () => {
  const s = end(createGame()); s.flags.encounter = true; s.campaign.city.status = 'sheltered';
  const history = inheritedHistory(s); s.campaign.city.status = 'consumed'; s.late.inheritance.priority = 'consume';
  assert.match(history, /Inherited from Undertow: Ilya/); assert.match(history, /Leth: sheltered/); assert.match(history, /0 earlier materially founded births/);
  assert.ok(history.length <= 1000); assert.match(inheritedHistory(s), /Leth: consumed/);
  assert.match(readFileSync(new URL('../src/descendants.js', import.meta.url), 'utf8'), /daughter.history.push\(\{ time: s.elapsed, text: history \}\)/);
});

test('ending UI uses live canonical epilogue; extinction remembers losses without claiming a future', () => {
  const source = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.match(source, /escape\(endingBody\(state\)\)/);
  const s = createGame(); s.name = 'Undertow'; s.flags.encounter = true; s.stats.lost = 400; s.ending = { kind: 'extinction', body: 'The last heart is gone.' };
  const before = JSON.stringify(s), text = endingBody(s); assert.equal(JSON.stringify(s), before);
  assert.match(text, /Undertow: The last heart is gone/); assert.match(text, /Ilya/); assert.match(text, /400 biomass/); assert.ok(!text.includes('The next inheritance asks'));
});

test('fleet, regional and inherited rival commitments use durable located facts after recent logs disappear', () => {
  const s = end(createGame());
  s.fleet = { history: [], vessels: [
    { id: 'vessel-1', role: 'carrier', ownerId: 'player', lostAt: 900, body: { built: false, location: 'city' }, totals: { unloaded: 325 } },
    { id: 'vessel-2', role: 'ark', ownerId: 'sibling', lostAt: null, body: { built: true, location: 'lunar_refuge', voyage: null }, totals: { unloaded: 75 } },
  ] };
  s.regionalDevelopment = { projects: [{ id: 'regional-1', kind: 'new_settlement', siteId: 'marsh', targetId: 'city', partnerId: 'cities', status: 'suspended', arrears: 5, movedPopulation: 25000 }], migrations: [{ fromId: 'city', toId: 'marsh', count: 25000, reason: 'A funded civic charter.' }] };
  s.sibling.agenda = { inherited: [{ actorId: 'renewal', sourceId: 'uplands', targetId: 'canopy', status: 'active', arrears: 3 }] };
  const text = endingLedger(s);
  for (const fragment of ['harvest carrier vessel-1 belonging to Undertow was lost', '325 biomass', 'inhabited ark vessel-2 belonging to Bracken', 'new settlement', 'service interrupted', '25,000 people', 'inherited commitment', 'unmet obligations']) assert.ok(text.includes(fragment), fragment);
});
