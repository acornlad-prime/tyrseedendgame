import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/engine.js';
import {ensurePlanetaryTheaters, transferPlanetaryTheaterPeople, controlPlanetaryNamedSite, transferPlanetaryNamedPeople} from '../src/planetary-theaters.js';
import {createPlanetaryMetabolism, restorePlanetaryMetabolism, planetaryMetabolismAction, planetaryMetabolismTick, planetaryMetabolismProof} from '../src/planetary-metabolism.js';
import {WORLD_NEWS_ARTICLES} from '../src/world-news-catalog.js';
import {WORLD_NEWS_INDEX} from '../src/world-news-index.js';
import {PLANETARY_THEATERS, PLANETARY_NAMED_SITE_THEATERS} from '../src/planetary-theater-content.js';
import {LIVING_CONFLICT_CAPABILITIES} from '../src/living-conflict-content.js';
import {
  createWorldNews, worldNewsEvidence, worldNewsTick, worldNewsView,
  newsPublicationCurrent, restoreWorldNews, recordWorldNewsWarEvent, recordWorldNewsProcessing,
} from '../src/world-news.js';

// Authored, finite news-projection fixtures only. These are NOT earned campaign
// saves, gameplay runs, resource grants, population transfers or pacing evidence.
// The news module reads these owner-shaped facts; no native simulation is run.
const definitions = new Map(PLANETARY_THEATERS.map(t => [t.id, t]));
const textById = new Map(WORLD_NEWS_ARTICLES.map(a => [a.id, a]));
function projection() {
  const s = {
    elapsed: 100, ending: null,
    sites: Object.entries(PLANETARY_NAMED_SITE_THEATERS).map(([id]) => ({
      id, name: `Authored ${id} witness`, population: 20, industry: 2,
      owner: id === 'foundry' ? 'combine' : 'cities', ruined: false,
      owned: false, administration: 'independent', neighbors: [],
    })),
    planetaryTheaters: {
      theaters: Object.fromEntries(PLANETARY_THEATERS.map(t => [t.id, {
        population: t.domainId === 'ocean' ? 0 : 100,
        initialPopulation: t.domainId === 'ocean' ? 0 : 100,
        controlledAreaKm2: 0, initialAreaKm2: 100, captured: 0,
      }])), namedSites: {},
    },
    planetaryWar: {accounts: {}, observations: [], reports: [], events: [], formations: []},
    humanAgendas: {evidence: []}, planetaryResponseNetwork: {reports: []},
    communityHunting: {cases: []}, hiddenBodies: {bodies: []},
    livingConflict: {observations: []}, hungerResponse: {reports: [], convoys: []},
    swarmRaids: {records: []}, planetaryNuclear: {strikes: []},
    forces: {occupations: []},
  };
  s.worldNews = createWorldNews(s);
  return s;
}
const site = (s, id) => s.sites.find(t => t.id === id);
function article(trigger, predicate = () => true) {
  const a = WORLD_NEWS_INDEX.find(a => a.trigger === trigger && predicate(a));
  assert(a, `Final catalog needs a ${trigger} article matching this condition fixture`);
  return a;
}
function evidenceFor(a, overrides = {}) {
  const theaterId = a.theaterIds[0] || 'eu_central';
  const reporterTheaterId = a.publisherTheaterIds?.[0] ||
    (definitions.get(theaterId)?.domainId === 'ocean' ? 'eu_atlantic' : theaterId);
  return {
    trigger: a.trigger, id: `authored-${a.trigger}-receipt`, at: 90,
    theaterId, reporterTheaterId, witness: reporterTheaterId,
    capability: a.capability || null, eventKind: a.eventKinds?.[0] || null,
    ...overrides,
  };
}
function publication(a, evidence = a.trigger === 'world' ? null : evidenceFor(a), overrides = {}) {
  const text = textById.get(a.id);
  assert(text, `Full prose missing for ${a.id}`);
  return {
    id: 1, articleId: a.id, publishedAt: 95, headline: text.headline,
    body: text.body, place: text.place, category: text.category,
    sourceLabel: evidence ? 'Authored received dispatch' : 'World desk',
    evidence, read: false, ...overrides,
  };
}
function history(s, p) {
  return {...createWorldNews({...s, elapsed: 80}), nextAt: 125, nextWorldAt: 215, nextReactionAt: 125, serial: 1, publications: [p]};
}
function direct(s, {target = 'eu_central', reporter = target, kind = 'harvest', at = 90, source = 'receipt-current'} = {}) {
  const observation = {
    id: 'planetary-observation-authored', theaterId: target, kind,
    sourceId: 'receipt-original', latestSourceId: source,
    observedAt: at, firstObservedAt: 20, witnessTheaterId: reporter,
    witnessTheaterIds: [reporter],
  };
  s.planetaryWar.observations.push(observation);
  s.planetaryWar.accounts[reporter] = {lastDirectSighting: {
    observationId: observation.id, sourceId: source, observedAt: at,
    theaterId: target, massKg: 1,
  }};
  return observation;
}
function issue(s) { s.worldNews.nextAt = s.elapsed; worldNewsTick(s); }

test('authored projection: private consumption, anatomy and covert outcomes give no psychic report', () => {
  const s = projection();
  s.lifeAccount = {receipts: [{outcome: 'consumed', people: 100, at: 99}]};
  s.organs = {cortex: 20, veil: 20};
  s.hiddenBodies.bodies = [{id: 'hidden-unnoticed', locationSiteId: 'city', status: 'active', events: []}];
  s.planetaryWar.concealedHarvest = {na_us: {harvestedKg: 100, lastAt: 99}};
  s.planetaryWar.events.push({kind: 'swarm-won', operationId: 'private', theaterId: 'na_us', securedAreaKm2: 1000, at: 99});
  assert.deepEqual(worldNewsEvidence(s), []);
  const original = structuredClone(s);
  issue(s);
  assert(s.worldNews.publications.every(p => p.articleId.startsWith('W')));
  const projected = structuredClone(s); delete projected.worldNews; delete original.worldNews;
  assert.deepEqual(projected, original, 'News must not mutate owner state, supplies, people or geography');
});

test('reported missing people establish anomaly at their community, never consumption or hidden-body geography', () => {
  const s = projection();
  s.communityHunting.cases.push({id: 'missing-authored', communityId: 'foundry', bodySiteId: 'city', reported: false, missing: 2, choiceAt: 90});
  assert.deepEqual(worldNewsEvidence(s), []);
  s.communityHunting.cases[0].reported = true;
  const facts = worldNewsEvidence(s);
  assert.deepEqual(facts.map(e => e.trigger), ['anomaly']);
  assert.equal(facts[0].theaterId, PLANETARY_NAMED_SITE_THEATERS.foundry);
  assert.notEqual(facts[0].theaterId, PLANETARY_NAMED_SITE_THEATERS.city);
  assert(!facts.some(e => ['consumption', 'catastrophe', 'marine'].includes(e.trigger)));
});

test('direct report requires the exact current source and timestamp, not historical witness union membership', () => {
  const s = projection(); const o = direct(s, {kind: 'neural'});
  assert(worldNewsEvidence(s).some(e => e.trigger === 'neural' && e.capability === 'cortex'));
  const sighting = s.planetaryWar.accounts.eu_central.lastDirectSighting;
  sighting.sourceId = 'receipt-original'; sighting.observedAt = 20;
  o.witnessTheaterIds.push('eu_central');
  assert.deepEqual(worldNewsEvidence(s), [], 'A witness present in the lifetime union did not necessarily see the newest source');
  sighting.sourceId = o.latestSourceId;
  assert.deepEqual(worldNewsEvidence(s), [], 'Matching source with the wrong observation time is insufficient');
  sighting.observedAt = o.observedAt;
  assert(worldNewsEvidence(s).some(e => e.at === 90 && e.witness === 'eu_central'));
});

test('series updates use the latest witness for both discovery and the observed harm', () => {
  const s = projection();
  s.humanAgendas.evidence.push({
    id: 'human-series-authored', kind: 'devouring', siteId: 'city',
    witnessId: 'hollow', observedAt: 20, people: 2,
    series: {lastObservedAt: 90, lastWitnessId: 'ridge'},
  });
  const facts = worldNewsEvidence(s).filter(e => e.id === 'human-series-authored');
  assert(facts.some(e => e.trigger === 'consumption'));
  assert(facts.every(e => e.at === 90 && e.witness === 'ridge'),
    'The original witness cannot acquire the later series observation by association');
});

test('received planetary warning waits for delivery and identifies the live recipient, not the observed target', () => {
  const s = projection();
  s.planetaryTheaters.theaters.na_us.population = 0;
  s.planetaryWar.reports.push({id: 'received-authored', status: 'travelling',
    observedAt: 80, sentAt: 85, deliveredAt: null, sourceTheaterId: 'na_mexico',
    observedTheaterId: 'na_us', recipientIds: ['eu_atlantic']});
  assert.deepEqual(worldNewsEvidence(s), []);
  Object.assign(s.planetaryWar.reports[0], {status: 'delivered', deliveredAt: 101});
  assert.deepEqual(worldNewsEvidence(s), []);
  s.planetaryWar.reports[0].deliveredAt = 99;
  const facts = worldNewsEvidence(s);
  assert.equal(facts.length, 1);
  assert.equal(facts[0].theaterId, 'na_us');
  assert.equal(facts[0].reporterTheaterId, 'eu_atlantic');
  assert.equal(facts[0].witness, 'eu_atlantic');
  assert.equal(facts[0].at, 80, 'Receipt must not become a fresh observation');
});

test('ocean observation has a coastal reporter despite the ocean having zero residents', () => {
  const s = projection(); direct(s, {target: 'ocn_n_atlantic', reporter: 'eu_atlantic'});
  assert.equal(s.planetaryTheaters.theaters.ocn_n_atlantic.population, 0);
  const e = worldNewsEvidence(s).find(e => e.trigger === 'marine');
  assert(e, 'A real surviving coastal witness can report an ocean observation');
  const a = article('marine', a => !a.theaterIds.length || a.theaterIds.includes(e.theaterId) || a.theaterIds.includes(e.reporterTheaterId));
  const p = publication(a, e);
  assert.equal(newsPublicationCurrent(s, p), true);
  s.planetaryTheaters.theaters.eu_atlantic.population = 0;
  assert.equal(newsPublicationCurrent(s, p), false);
});

test('a dead target can be reported by a live external office, but a destroyed publishing office is not current', () => {
  const s = projection();
  site(s, 'city').population = 0; site(s, 'city').ruined = true;
  s.planetaryTheaters.theaters.an_refuges.population = 0;
  s.planetaryResponseNetwork.reports.push({id: 'external-authored', actorId: 'combine',
    kind: 'devouring', siteId: 'city', witnessId: 'hollow', observedAt: 80, receivedAt: 90, people: 2});
  const e = worldNewsEvidence(s).find(e => e.id === 'external-authored');
  assert(e); assert.equal(e.witness, 'foundry'); assert.equal(e.reporterTheaterId, 'eu_central');
  const a = article('consumption', a => !a.theaterIds.length);
  const p = publication(a, e); s.worldNews = history(s, p);
  assert.equal(newsPublicationCurrent(s, p), true);
  site(s, 'foundry').population = 0; site(s, 'foundry').ruined = true;
  assert(s.planetaryTheaters.theaters.eu_central.population > 0);
  assert.equal(worldNewsEvidence(s).some(e => e.id === 'external-authored'), false);
  assert.equal(newsPublicationCurrent(s, p), false, 'The exact newsroom cannot borrow a different surviving district');
  assert.equal(s.worldNews.publications[0].body, p.body, 'The historical article remains intact');
});

test('ordinary named-site article is suppressed at a ruined site even while its theater lives', () => {
  const s = projection();
  const a = article('world', a => a.siteIds?.length);
  const p = publication(a);
  assert.equal(newsPublicationCurrent(s, p), true);
  const required = site(s, a.siteIds[0]); assert(required, 'Catalog required site must resolve to a native named site');
  required.ruined = true; required.population = 0;
  assert(a.theaterIds.every(id => s.planetaryTheaters.theaters[id].population > 0));
  assert.equal(newsPublicationCurrent(s, p), false);
});

test('ordinary bilateral article requires every surviving participant, not just the publisher theater', () => {
  const s = projection(); const a = article('world', a => a.theaterIds.length > 1);
  const p = publication(a); assert.equal(newsPublicationCurrent(s, p), true);
  s.planetaryTheaters.theaters[a.theaterIds[1]].population = 0;
  assert.equal(newsPublicationCurrent(s, p), false);
});

test('native raid custody stays reportable after planetary promotion without borrowing a planetary captive pool', () => {
  const s = projection();
  s.swarmRaids.records.push({id: 'raid-authored', status: 'holding', remaining: 2,
    custodyObservations: [{id: 'custody-authored', at: 90, siteId: 'foundry', witnessId: 'floodplain'}]});
  const e = worldNewsEvidence(s).find(e => e.trigger === 'captivity'); assert(e);
  const a = article('captivity', a => !a.theaterIds.length); const p = publication(a, e);
  assert.equal(s.planetaryTheaters.theaters[e.theaterId].captured, 0);
  assert.equal(newsPublicationCurrent(s, p), true, 'Native raid.remaining owns this custody, not the planetary captured pool');
  s.swarmRaids.records[0].remaining = 0;
  assert.equal(newsPublicationCurrent(s, p), false);
});

test('departure is not arrival, and explicit zero civilians cannot borrow a military people count', () => {
  const s = projection();
  s.planetaryWar.formations.push({id: 'evac-authored', status: 'moving', kind: 'evacuate', startedAt: 90});
  s.planetaryWar.events.push({kind: 'human-evacuate', formationId: 'evac-authored', fromTheaterId: 'eu_eastern', at: 90});
  assert(worldNewsEvidence(s).some(e => e.trigger === 'evacuation'));
  assert(!worldNewsEvidence(s).some(e => e.trigger === 'displacement'));
  s.planetaryWar.events.push({kind: 'human-arrived', operationKind: 'evacuate', formationId: 'military-only', toTheaterId: 'eu_central', civilians: 0, people: 8, at: 95});
  assert(!worldNewsEvidence(s).some(e => e.trigger === 'displacement'), 'Military crew are not arrived civilian evacuees');
  s.hungerResponse.convoys.push({id: 'convoy-arrived', targetId: 'foundry', status: 'completed', moved: 2, endedAt: 96});
  const arrival = worldNewsEvidence(s).find(e => e.id === 'convoy-arrived');
  assert.equal(arrival?.trigger, 'displacement'); assert.equal(arrival.at, 96);
});

test('a witnessed large territorial loss does not infer deaths or consumption', () => {
  const s = projection(); direct(s, {kind: 'attack', source: 'battle-authored'});
  recordWorldNewsWarEvent(s, 'swarm-won', {operationId: 'battle-authored', theaterId: 'eu_central', securedAreaKm2: 1000});
  const facts = worldNewsEvidence(s);
  assert(facts.some(e => e.trigger === 'territorial_loss'));
  assert(!facts.some(e => ['catastrophe', 'consumption'].includes(e.trigger)));
});

test('finite issues deduplicate articles, rotate reactive topics and use a single receipt at most three times', () => {
  const s = projection(); direct(s, {target: 'af_west', kind: 'harvest'});
  for (let i = 0; i < 16; i++) { s.elapsed = 100 + i * 25; issue(s); }
  const publications = s.worldNews.publications;
  assert.equal(new Set(publications.map(p => p.articleId)).size, publications.length);
  const reactive = publications.filter(p => p.evidence);
  assert(reactive.length >= 2, 'Fixture needs multiple eligible reactive articles, not a vacuous rate-limit pass');
  const uses = new Map();
  for (const p of reactive) uses.set(p.evidence.id, (uses.get(p.evidence.id) || 0) + 1);
  assert([...uses.values()].every(count => count <= 3));
  assert(new Set(reactive.map(p => p.evidence.trigger)).size >= 2, 'Distinct topics should share the bounded opportunity');
  const before = structuredClone(s.worldNews.publications);
  worldNewsTick(s);
  assert.deepEqual(s.worldNews.publications, before, 'Repeated tick before nextAt must not republish');
});

test('expired observations cannot create current reactive issues', () => {
  const s = projection(); s.elapsed = 2000; direct(s, {at: 100});
  assert.deepEqual(worldNewsEvidence(s), []);
  issue(s); assert(s.worldNews.publications.every(p => p.evidence === null));
});

test('current contradiction and display expiry remove current items without rewriting the dated archive', () => {
  const s = projection();
  const a = article('anomaly', a => a.theaterIds.includes('eu_central') && !a.eventKinds?.length);
  const c = {id: 'missing-current', communityId: a.siteIds?.[0] || 'foundry', reported: true, missing: 1, choiceAt: 90};
  s.communityHunting.cases.push(c);
  const e = worldNewsEvidence(s).find(e => e.id === c.id); assert(e);
  const p = publication(a, e); s.worldNews = history(s, p); const frozen = structuredClone(p);
  assert.equal(newsPublicationCurrent(s, p), true);
  c.missing = 0;
  assert.equal(newsPublicationCurrent(s, p), false);
  assert.deepEqual(s.worldNews.publications[0], frozen);
  c.missing = 1; s.elapsed = p.publishedAt + 301;
  assert.equal(newsPublicationCurrent(s, p), false);
  assert.deepEqual(worldNewsView(s).current, []);
  assert.equal(worldNewsView(s).count, 1);
  assert.deepEqual(s.worldNews.publications[0], frozen);
});

test('restore preserves a valid frozen article after source pruning and accepts absent old-save news without invented history', () => {
  const s = projection(); const a = article('defense'); const p = publication(a);
  const raw = history(s, p); const frozen = structuredClone(raw);
  s.planetaryWar.observations = []; s.planetaryWar.accounts = {};
  assert.deepEqual(restoreWorldNews(raw, s), frozen);
  const empty = restoreWorldNews(undefined, s);
  assert.deepEqual(empty.publications, []); assert.deepEqual(empty.evidence, []);
  assert.equal(empty.startedAt, s.elapsed);
  assert.deepEqual(raw, frozen, 'Restoring must not mutate the saved prose or source snapshot');
});

test('restore rejects malformed publication identity, chronology, source and theater metadata', async t => {
  const s = projection(); const a = article('defense'); const valid = history(s, publication(a));
  assert.doesNotThrow(() => restoreWorldNews(valid, s));
  const cases = {
    'unknown article': r => { r.publications[0].articleId = 'R999'; },
    'non-string frozen prose': r => { r.publications[0].body = {}; },
    'future publication': r => { r.publications[0].publishedAt = 101; },
    'publication before history': r => { r.publications[0].publishedAt = 79; },
    'future evidence': r => { r.publications[0].evidence.at = 96; },
    'next issue before latest publication': r => { r.nextAt = 80; },
    'negative evidence time': r => { r.publications[0].evidence.at = -1; },
    'unknown observed theater': r => { r.publications[0].evidence.theaterId = 'not-a-theater'; },
    'unknown reporter theater': r => { r.publications[0].evidence.reporterTheaterId = 'not-a-theater'; },
    'unknown witness': r => { r.publications[0].evidence.witness = 'invented-psychic-newsroom'; },
    'wrong source trigger': r => { r.publications[0].evidence.trigger = 'world'; },
    'invalid current cursor': r => { r.cursors.defense = -1; },
    'nonboolean read flag': r => { r.publications[0].read = 'yes'; },
  };
  for (const [name, mutate] of Object.entries(cases)) await t.test(name, () => {
    const raw = structuredClone(valid); mutate(raw);
    assert.throws(() => restoreWorldNews(raw, s), /Invalid world news history/, name);
  });
});


test('restore rejects an article whose observation was already expired at publication', () => {
  const s = projection(); s.elapsed = 2500;
  const a = article('defense');
  const p = publication(a, evidenceFor(a, {at: 100}), {publishedAt: 2400});
  const raw = {...createWorldNews({...s, elapsed: 2000}), nextAt: 2430, nextWorldAt: 2520, nextReactionAt: 2430, serial: 1, publications: [p]};
  assert.throws(() => restoreWorldNews(raw, s), /Invalid world news history/,
    'Native publication only accepts observations up to 1800 seconds old; restore must not invent an impossible publication');
});


test('ticker cadence is ten seconds initially, then 120 for world and 30 for reactions', () => {
  const quiet = projection();
  assert.equal(quiet.worldNews.nextAt, 110);
  quiet.elapsed = 109; worldNewsTick(quiet); assert.equal(quiet.worldNews.publications.length, 0);
  quiet.elapsed = 110; worldNewsTick(quiet); assert.equal(quiet.worldNews.publications.length, 1);
  assert.equal(quiet.worldNews.publications[0].publishedAt, 110);
  assert.equal(quiet.worldNews.nextWorldAt, 230);
  for (const elapsed of [139, 140, 170, 200, 229]) { quiet.elapsed = elapsed; worldNewsTick(quiet); }
  assert.equal(quiet.worldNews.publications.length, 1);
  quiet.elapsed = 230; worldNewsTick(quiet); assert.equal(quiet.worldNews.publications.length, 2);
  assert.equal(quiet.worldNews.publications[1].publishedAt, 230);
  const reactive = projection(); direct(reactive, {target: 'af_west', at: 100});
  reactive.elapsed = 109; worldNewsTick(reactive); assert.equal(reactive.worldNews.publications.length, 0);
  reactive.elapsed = 110; worldNewsTick(reactive);
  assert.equal(reactive.worldNews.publications.filter(p => p.evidence).length, 1);
  reactive.elapsed = 139; worldNewsTick(reactive); assert.equal(reactive.worldNews.publications.length, 1);
  reactive.elapsed = 140; worldNewsTick(reactive);
  assert.deepEqual(reactive.worldNews.publications.filter(p => p.evidence).map(p => p.publishedAt), [110, 140]);
});

test('planetary captivity currentness belongs to the exact operation and capture pool', () => {
  const s = projection(); const operationId = 'capture-owner-authored';
  direct(s, {kind: 'attack', source: operationId});
  s.planetaryWar.assaults = [{id: operationId, status: 'custody', targetTheaterId: 'eu_central', strongholdSiteId: 'foundry', sourceDomainId: null}];
  s.planetaryTheaters.namedSites = {foundry: {captured: 2}, floodplain: {captured: 8}};
  recordWorldNewsWarEvent(s, 'swarm-captured', {operationId, theaterId: 'eu_central', siteId: 'foundry', people: 2});
  const e = worldNewsEvidence(s).find(e => e.trigger === 'captivity'); assert(e);
  const a = article('captivity', a => !a.theaterIds.length);
  const p = publication(a, e, {publishedAt: s.elapsed});
  assert.equal(newsPublicationCurrent(s, p), true);
  s.planetaryTheaters.namedSites.foundry.captured = 0;
  s.planetaryTheaters.theaters.eu_central.captured = 9;
  assert.equal(newsPublicationCurrent(s, p), false, 'Other named-site and theater captives cannot sustain this operation’s story');
  s.planetaryTheaters.namedSites.foundry.captured = 2;
  s.planetaryWar.assaults[0].status = 'completed';
  assert.equal(newsPublicationCurrent(s, p), false);
});

// This diagnostic asks whether each metadata combination has at least one
// supported owner-shaped input. It does not play or claim to earn 400 events.
// It never inserts an arbitrary finished evidence row to bypass source dispatch.
function authoredSourceCandidates() {
  const candidates = new Map();
  const collect = (s, source) => {
    for (const e of worldNewsEvidence(s)) {
      if (!candidates.has(e.trigger)) candidates.set(e.trigger, []);
      candidates.get(e.trigger).push({s, e, source});
    }
  };
  for (const [id] of Object.entries(PLANETARY_NAMED_SITE_THEATERS)) {
    { const s = projection(); s.communityHunting.cases.push({id: `missing-${id}`, communityId: id, reported: true, missing: 2, choiceAt: 90}); collect(s, 'reported native community case'); }
    for (const kind of ['devouring', 'death', 'ecological']) {
      const s = projection();
      s.humanAgendas.evidence.push({id: `human-${id}-${kind}`, kind, siteId: id, witnessId: id, observedAt: 90, people: kind === 'death' ? 100000 : 2});
      collect(s, 'native human observed outcome');
    }
    for (const capability of LIVING_CONFLICT_CAPABILITIES) {
      const s = projection(); s.livingConflict.observations.push({id: `cap-${id}-${capability}`, siteId: id, witnessId: id, observedAt: 90, lastSeenAt: 90, capabilities: [capability]});
      collect(s, 'supported externally observed native capability');
    }
    { const s = projection(); s.hiddenBodies.bodies.push({id: `isolated-${id}`, locationSiteId: id, status: 'isolated', events: [{kind: 'isolation', at: 90}]}); collect(s, 'native isolated body investigation'); }
    { const s = projection(); s.swarmRaids.records.push({id: `raid-${id}`, status: 'holding', remaining: 2, custodyObservations: [{id: `custody-${id}`, siteId: id, witnessId: id, at: 90}]}); collect(s, 'native remaining raid custody'); }
  }
  for (const t of PLANETARY_THEATERS) {
    const coastal = t.domainId === 'ocean' ? t.neighborIds.find(id => definitions.get(id)?.domainId !== 'ocean') : t.id;
    if (!coastal) continue;
    for (const kind of ['harvest', 'neural', 'attack']) {
      const s = projection(); direct(s, {target: t.id, reporter: coastal, kind}); collect(s, 'exact direct regional or coastal sighting');
    }
    for (const kind of ['swarm-won', 'swarm-defeated', 'captives-escaped', 'feeding-interdicted', 'artery-interdicted']) {
      const s = projection(); const operationId = `boundary-${t.id}-${kind}`;
      direct(s, {target: t.id, reporter: coastal, kind: 'attack', source: operationId});
      s.planetaryWar.formations.push({id: `human-${t.id}`, theaterId: t.id, populationTheaterId: coastal, personnel: 2, status: 'active'});
      const source = kind.endsWith('interdicted') ? {formationId: `human-${t.id}`} : {operationId};
      recordWorldNewsWarEvent(s, kind, {...source, theaterId: t.id, securedAreaKm2: 1});
      collect(s, 'witnessed authoritative war-event boundary');
    }
    if (t.domainId !== 'ocean') {
      for (const kind of ['human-evacuate', 'human-retreat', 'human-reinforce']) {
        const s = projection(); const formationId = `formation-${t.id}-${kind}`;
        s.planetaryWar.formations.push({id: formationId, status: 'moving', kind: kind === 'human-evacuate' ? 'evacuate' : 'reinforce', startedAt: 90, theaterId: t.id, personnel: 2});
        s.planetaryWar.events.push({kind, formationId, fromTheaterId: t.id, theaterId: t.id, at: 90});
        collect(s, 'native human formation departure');
      }
      { const s = projection(); s.planetaryWar.events.push({kind: 'human-arrived', operationKind: 'evacuate', formationId: `arrived-${t.id}`, toTheaterId: t.id, civilians: 2, people: 3, personnel: 1, at: 90}); collect(s, 'native arrived civilians'); }
      { const s = projection(); s.planetaryNuclear.strikes.push({id: `strike-${t.id}`, status: 'detonated', commandTheaterId: t.id, targetTheaterId: t.id, endedAt: 90}); collect(s, 'native completed strike receipt'); }
    }
  }
  return candidates;
}

test('all catalog metadata combinations have a supported authored source-shaped projection', () => {
  const candidates = authoredSourceCandidates(); const ordinary = projection(); const gaps = [];
  for (const a of WORLD_NEWS_INDEX) {
    const reachable = a.trigger === 'world'
      ? newsPublicationCurrent(ordinary, publication(a))
      : (candidates.get(a.trigger) || []).some(({s, e}) => newsPublicationCurrent(s, publication(a, e, {publishedAt: s.elapsed})));
    if (!reachable) gaps.push(`${a.id} ${a.trigger} theaters=${a.theaterIds.join(',') || '*'} capability=${a.capability || '*'} events=${a.eventKinds?.join(',') || '*'}`);
  }
  assert.deepEqual(gaps, [], `Unsupported metadata combinations (authored projection diagnostic, not earned campaign evidence):\n${gaps.join('\n')}`);
});

test('coastal-only war boundary reporting needs an exact live sighting, not residents in the ocean', () => {
  const s = projection();
  direct(s, {target: 'ocn_indian', reporter: 'as_west', kind: 'attack', source: 'ocean-boundary-authored'});
  assert.equal(s.planetaryWar.formations.length, 0);
  recordWorldNewsWarEvent(s, 'swarm-won', {operationId: 'ocean-boundary-authored', theaterId: 'ocn_indian', securedAreaKm2: 1});
  const e = worldNewsEvidence(s).find(e => e.trigger === 'territorial_loss');
  assert(e, 'The actual exact coastal sighting is sufficient even with no local ocean formation');
  assert.equal(e.reporterTheaterId, 'as_west');
  assert.equal(e.theaterId, 'ocn_indian');
  const a = article('territorial_loss', a => a.theaterIds.includes('ocn_indian'));
  assert.equal(newsPublicationCurrent(s, publication(a, e, {publishedAt: s.elapsed})), true);
  const stale = projection();
  const o = direct(stale, {target: 'ocn_indian', reporter: 'as_west', kind: 'attack', source: 'different-operation'});
  o.sourceId = 'ocean-boundary-authored';
  recordWorldNewsWarEvent(stale, 'swarm-won', {operationId: 'ocean-boundary-authored', theaterId: 'ocn_indian', securedAreaKm2: 1});
  assert(!worldNewsEvidence(stale).some(e => e.trigger === 'territorial_loss'), 'A lifetime union/original source is not the current exact coastal operation sighting');
});

test('a moving formation still bearing its departure theater is not a present witness to a new outcome', () => {
  const s = projection(); s.planetaryTheaters.theaters.eu_central.population = 0;
  s.planetaryWar.formations.push({id: 'already-departed', theaterId: 'eu_central', populationTheaterId: 'eu_atlantic', status: 'moving', personnel: 2});
  s.planetaryWar.observations.push({id: 'old-attack', theaterId: 'eu_central', kind: 'attack', sourceId: 'new-outcome', latestSourceId: 'new-outcome', observedAt: 90});
  recordWorldNewsWarEvent(s, 'swarm-won', {operationId: 'new-outcome', theaterId: 'eu_central', securedAreaKm2: 1});
  assert(!worldNewsEvidence(s).some(e => e.trigger === 'territorial_loss'));
});


test('retasking one evacuation formation does not revive an older departure article', () => {
  const s = projection(); const formationId = 'reused-evacuation';
  const f = {id: formationId, kind: 'evacuate', status: 'moving', startedAt: 90, theaterId: 'eu_eastern', targetTheaterId: 'eu_central'};
  s.planetaryWar.formations.push(f);
  s.planetaryWar.events.push({kind: 'human-evacuate', formationId, fromTheaterId: 'eu_eastern', targetTheaterId: 'eu_central', at: 90});
  const e = worldNewsEvidence(s).find(e => e.trigger === 'evacuation'); assert(e);
  const a = article('evacuation', a => a.theaterIds.includes('eu_eastern'));
  const p = publication(a, e); s.worldNews = history(s, p); const frozen = structuredClone(p);
  assert.equal(newsPublicationCurrent(s, p), true);
  f.status = 'active'; assert.equal(newsPublicationCurrent(s, p), false);
  s.elapsed = 120; Object.assign(f, {status: 'moving', startedAt: 115, theaterId: 'eu_central', targetTheaterId: 'eu_atlantic'});
  assert.equal(newsPublicationCurrent(s, p), false, 'The same formation ID on a later assignment is not the old departure');
  assert.deepEqual(s.worldNews.publications[0], frozen);
});


// Bounded processor integration fixture, separate from the metadata projections.
// It migrates an AUTHORED pre-maturation existing-body checkpoint, not an earned
// campaign or newly completed construction. Its 10.8kg import is debited from
// the actual default hollow's existing 12kg bank: no bank/population addition.
// Capture and every processing-work increment use the native finite owners.
function nearlyProcessedNativePerson() {
  const s = createGame('hollow', {initializeLife: false, initializeMicrobial: false});
  s.event = null; s.lifeStory.pending = null; s.campaign.act = 4;
  s.discoveries.push('planetary_metabolism'); s.hiveMutations = undefined;
  s.planetaryMetabolism = createPlanetaryMetabolism(s);
  assert.equal(ensurePlanetaryTheaters(s).ok, true);
  const id = 'an_refuges', capitalKg = 6, fuelKg = 3, reserveKg = 1.8;
  const gateway = s.sites.find(t => t.id === 'hollow');
  const originalBank = gateway.biomass; assert.equal(originalBank, 12);
  gateway.biomass -= capitalKg + fuelKg + reserveKg;
  const raw = structuredClone(s.planetaryMetabolism); raw.version = 1;
  raw.nodes[id] = {theaterId: id, createdAt: s.elapsed,
    roles: {assault: 1.2, infiltration: 0, feeding: 2.1, freight: 1.2, defense: .9, synapse: .6},
    reserveKg, fuelKg, profile: 'balanced', commitment: 'hold', legacyReachKm2: 0,
    harvestedAreaKm2: 0, maintainedSeconds: 0, operatingFactor: 0, processingRateKgPerSecond: 0,
    freightRateKgPerSecond: 0, fuelSpentKg: 0, lastReason: 'Authored legacy body projection',
    standingHarvest: null, processingOrder: null, samplingOrder: null, expressions: []};
  raw.imports.push({sourceType: 'site', sourceId: 'hollow', theaterId: id, capitalKg, fuelKg, reserveKg, count: 1, lastAt: s.elapsed, receipt: null});
  raw.totals.importedKg = capitalKg + fuelKg + reserveKg;
  s.planetaryMetabolism = restorePlanetaryMetabolism(raw, s);
  assert.equal(originalBank - gateway.biomass, raw.totals.importedKg);
  assert.equal(transferPlanetaryTheaterPeople(s, id, 1, {kind: 'capture', source: 'population', sourceId: 'authored-native-news-capture'}).people, 1);
  assert.equal(planetaryMetabolismAction(s, 'planetary-metabolism-process', {theaterId: id, people: 1, confirm: true}, {}).ok, true);
  const node = s.planetaryMetabolism.nodes[id];
  let steps = 0;
  while (node.processingOrder.workKg < 44.97 && steps < 1500) {
    s.elapsed += .25; planetaryMetabolismTick(s, {}, .25, {}); steps++;
  }
  assert(steps < 1500); assert.equal(node.processingOrder.processedPeople, 0);
  assert.equal(s.planetaryTheaters.theaters[id].captured, 1);
  assert.equal(s.planetaryTheaters.theaters[id].consumed, 0);
  assert.equal(s.worldNews.evidence.length, 0);
  assert(planetaryMetabolismProof(s).conserved);
  return s;
}
function suppliedProcessingObserver(s) {
  // The observer/contact is an explicitly authored owner-shaped precondition,
  // not a claim that this fixture earned or paid a military deployment.
  s.planetaryWar = {accounts: {}, events: [], reports: [], assaults: [],
    observations: [{id: 'processing-harvest-contact', theaterId: 'an_refuges', kind: 'harvest', observedAt: s.elapsed}],
    formations: [{id: 'processing-observer', theaterId: 'an_refuges', populationTheaterId: 'eu_atlantic',
      status: 'active', personnel: 1, equipmentUnits: 1, supplyUnits: 1, fuelUnits: 1, observationId: 'processing-harvest-contact'}]};
}
function finishNativeProcessing(s, api = {}) {
  const before = structuredClone(s.planetaryWar); const node = s.planetaryMetabolism.nodes.an_refuges;
  for (let i = 0; i < 20 && node.processingOrder.processedPeople === 0; i++) {
    s.elapsed += .25; planetaryMetabolismTick(s, {}, .25, api);
  }
  assert.equal(node.processingOrder.processedPeople, 1);
  assert.equal(s.planetaryTheaters.theaters.an_refuges.captured, 0);
  assert.equal(s.planetaryTheaters.theaters.an_refuges.consumed, 1);
  assert.equal(s.planetaryMetabolism.totals.personInputKg, 45);
  assert(planetaryMetabolismProof(s, api).conserved);
  assert.deepEqual(s.planetaryWar, before, 'Reporting must not raise alarm or alter military stores');
  return s.worldNews.evidence.filter(e => e.eventKind === 'people-processed');
}

test('native processor calls news only after actual consumed-person debit and a current supplied observer', async t => {
  const checkpoint = nearlyProcessedNativePerson();
  await t.test('positive actual native debit, receipt and no news-owned material effect', () => {
    const s = structuredClone(checkpoint); suppliedProcessingObserver(s);
    const records = finishNativeProcessing(s); assert.equal(records.length, 1);
    assert.equal(records[0].trigger, 'consumption'); assert.equal(records[0].proof.people, 1);
    assert.equal(records[0].witness, 'eu_atlantic');
    const receipt = s.planetaryTheaters.history.find(e => e.id === records[0].proof.receiptId);
    assert(receipt); assert.equal(receipt.kind, 'consume'); assert.equal(receipt.people, 1);
    assert.equal(receipt.at, records[0].at);
    assert(!records.some(e => e.trigger === 'catastrophe'), 'One consumed person is not mass catastrophe');
    issue(s); assert.doesNotThrow(() => restoreWorldNews(s.worldNews, s));
  });
  const variants = {
    unobserved: s => { s.planetaryWar.formations = []; },
    moving: s => { s.planetaryWar.formations[0].status = 'moving'; },
    unsupplied: s => { s.planetaryWar.formations[0].supplyUnits = 0; },
    'stale harvest contact': s => { s.planetaryWar.observations[0].observedAt = s.elapsed - 121; },
    'wrong contact geography': s => { s.planetaryWar.observations[0].theaterId = 'eu_atlantic'; },
    'wrong contact identity': s => { s.planetaryWar.formations[0].observationId = 'not-the-observed-contact'; },
    'attack is not observed processing access': s => { s.planetaryWar.observations[0].kind = 'attack'; },
  };
  for (const [name, mutate] of Object.entries(variants)) await t.test(name, () => {
    const s = structuredClone(checkpoint); suppliedProcessingObserver(s); mutate(s);
    assert.deepEqual(finishNativeProcessing(s), [], 'The real person debit alone must not become public knowledge');
  });
  await t.test('clandestine physical access', () => {
    const s = structuredClone(checkpoint); suppliedProcessingObserver(s);
    assert.deepEqual(finishNativeProcessing(s, {planetaryWarHarvestAccess: () => ({ok: true, clandestine: true, extractionFactor: 1})}), []);
  });
  await t.test('paid covert feeding', () => {
    const s = structuredClone(checkpoint); suppliedProcessingObserver(s);
    assert.equal(planetaryMetabolismAction(s, 'planetary-metabolism-allocate', {theaterId: 'an_refuges', profile: 'infiltration'}, {}).ok, true);
    const api = {planetaryCognitionEffects: state => ({covertFeeding: 1, paidThroughAt: state.elapsed + .25})};
    assert.deepEqual(finishNativeProcessing(s, api), []);
  });
});


test('actual named-person debit can publish through a free neighbor and round-trip its site-witness proof', () => {
  const s = createGame('hollow', {initializeLife: false, initializeMicrobial: false});
  s.campaign.act = 4; s.discoveries.push('planetary_metabolism'); s.elapsed = 100;
  assert.equal(ensurePlanetaryTheaters(s).ok, true);
  // Register an explicitly UNCONTROLLED source account, then exercise bounded
  // native person-owner transactions. This is not proof of a traveled campaign
  // route, conquest, consent or a new resident grant: two existing residents move.
  assert.equal(controlPlanetaryNamedSite(s, 'city', {theaterId: 'an_refuges', operationId: 'authored-independent-source', controlled: false}).ok, true);
  const originalPopulation = site(s, 'city').population + site(s, 'hollow').population;
  assert.equal(transferPlanetaryNamedPeople(s, 'city', 2, {kind: 'evacuate', source: 'population', targetSiteId: 'hollow', sourceId: 'authored-owner-relocation'}).people, 2);
  assert.equal(transferPlanetaryNamedPeople(s, 'hollow', 1, {kind: 'capture', source: 'population', sourceId: 'authored-owner-custody'}).people, 1);
  const outcome = transferPlanetaryNamedPeople(s, 'hollow', 1, {kind: 'consume', source: 'captured', sourceId: 'authored-owner-processing'});
  assert.equal(outcome.people, 1); assert.equal(outcome.receipt.kind, 'consume');
  assert.equal(site(s, 'city').population + site(s, 'hollow').population + 1, originalPopulation);
  assert(site(s, 'hollow').population > 0 && site(s, 'hollow').owned);
  const payload = {theaterId: 'an_refuges', sourceSiteId: 'hollow', sourceDomainId: null, people: outcome.people, receipt: outcome.receipt};
  const api = {humanAgendaObserver: (state, actor) => site(state, actor === 'directorate' ? 'hollow' : 'city')};
  const veiled = structuredClone(s); site(veiled, 'hollow').organs.veil = 1;
  recordWorldNewsProcessing(veiled, payload, api, () => false);
  assert.equal(veiled.worldNews.evidence.length, 0);
  recordWorldNewsProcessing(s, payload, api, () => false);
  assert.equal(s.worldNews.evidence.length, 1);
  assert.equal(s.worldNews.evidence[0].witness, 'city', 'Skip the positive-population but owned first observer and select the free neighbor');
  assert.equal(s.worldNews.evidence[0].proof.sourceSiteId, 'hollow');
  assert.equal(s.worldNews.evidence[0].eventSiteId, 'hollow');
  assert.doesNotThrow(() => restoreWorldNews(s.worldNews, s));
  issue(s);
  const p = s.worldNews.publications.find(p => p.evidence?.eventKind === 'people-processed');
  assert(p); assert.equal(p.evidence.witness, 'city');
  assert.equal(p.evidence.eventSiteId, 'hollow');
  assert.equal(p.evidence.proof.receiptId, s.worldNews.evidence[0].proof.receiptId);
  assert.deepEqual(restoreWorldNews(s.worldNews, s), s.worldNews);
});

test('processing proof stays in the frozen publication and malformed raw or published proof is rejected', async t => {
  const s = nearlyProcessedNativePerson(); suppliedProcessingObserver(s);
  finishNativeProcessing(s); issue(s);
  const p = s.worldNews.publications.find(p => p.evidence?.eventKind === 'people-processed');
  assert(p); assert.deepEqual(p.evidence.proof, s.worldNews.evidence[0].proof);
  const valid = structuredClone(s.worldNews); assert.doesNotThrow(() => restoreWorldNews(valid, s));
  const mutations = {
    'missing proof': e => { delete e.proof; },
    'zero observed people': e => { e.proof.people = 0; },
    'fractional observed people': e => { e.proof.people = .5; },
    'mismatched receipt identity': e => { e.proof.receiptId = 'unrelated-receipt'; },
    'unknown named source': e => { e.proof.sourceSiteId = 'imaginary-site'; },
    'wrong source domain': e => { e.proof.sourceDomainId = 'europe'; },
    'missing field observer': e => { e.proof.formationId = null; },
    'missing observed contact': e => { e.proof.observationId = null; },
    'future observed contact': e => { e.proof.observationAt = e.at + 1; },
    'stale observed contact': e => { e.proof.observationAt = e.at - 121; },
  };
  for (const [name, mutate] of Object.entries(mutations)) for (const target of ['raw', 'published']) {
    await t.test(`${target}: ${name}`, () => {
      const raw = structuredClone(valid); mutate(target === 'raw' ? raw.evidence[0] : raw.publications.find(p => p.evidence?.eventKind === 'people-processed').evidence);
      assert.throws(() => restoreWorldNews(raw, s), /Invalid world news history/);
    });
  }
});

// Locality regression fixtures exercise conditional prose, not an earned run.
// They distinguish the people at an event from an external reporting office.
test('locality: inhabited-target prose cannot borrow a live external publisher after the target is empty or consumed', () => {
  const s = projection();
  const a = article('visible_growth', a => a.requiresInhabitedTarget === true && !a.theaterIds.length && !a.capability);
  direct(s, {target: 'oc_pacific', reporter: 'oc_australia', kind: 'attack'});
  const e = worldNewsEvidence(s).find(e => e.trigger === 'visible_growth'); assert(e);
  const p = publication(a, e);
  assert.equal(newsPublicationCurrent(s, p), true, 'The initial authored locality is inhabited and usable');
  const target = s.planetaryTheaters.theaters.oc_pacific;
  target.population = 0;
  assert(s.planetaryTheaters.theaters.oc_australia.population > 0);
  assert.equal(newsPublicationCurrent(s, p), false, 'A living Australian relay cannot invent Pacific tenants');
  target.population = target.initialPopulation;
  target.consumedAreaKm2 = target.initialAreaKm2;
  assert.equal(newsPublicationCurrent(s, p), false, 'Residual population data cannot make wholly consumed ground usable');
  target.consumedAreaKm2 = 40; target.convertedAreaKm2 = 60;
  assert.equal(newsPublicationCurrent(s, p), false, 'No local ground remains when consumed and converted areas exhaust it together');
});

test('locality: a local geographic constraint matches the event, not the reporter location', () => {
  const s = projection();
  const a = article('visible_growth', a => a.requiresInhabitedTarget === true && a.theaterIds.length === 1 && !a.capability);
  const expectedTarget = a.theaterIds[0];
  const wrongTarget = PLANETARY_THEATERS.find(t => t.domainId !== 'ocean' && t.id !== expectedTarget).id;
  // Deliberately incompatible event/publisher pair: a metadata guard check,
  // not an assertion that a native direct sighting earned this impossible story.
  const e = evidenceFor(a, {theaterId: wrongTarget, reporterTheaterId: expectedTarget, witness: expectedTarget});
  assert(s.planetaryTheaters.theaters[wrongTarget].population > 0);
  assert(s.planetaryTheaters.theaters[expectedTarget].population > 0);
  assert.equal(newsPublicationCurrent(s, publication(a, e)), false,
    'An Eastern European publisher cannot turn a different event theater into a local stairwell story');
  e.theaterId = expectedTarget;
  assert.equal(newsPublicationCurrent(s, publication(a, e)), true);
});

test('locality: a known ruined or empty event site suppresses local prose while its theater and witness remain alive', () => {
  const s = projection();
  const a = article('visible_growth', a => a.requiresInhabitedTarget === true && !a.theaterIds.length && !a.capability);
  s.livingConflict.observations.push({id: 'locality-site-observation', siteId: 'foundry', witnessId: 'floodplain', observedAt: 90, lastSeenAt: 90, capabilities: ['feeder']});
  const e = worldNewsEvidence(s).find(e => e.id === 'locality-site-observation'); assert(e);
  assert.equal(e.eventSiteId, 'foundry');
  const p = publication(a, e); s.worldNews = history(s, p); const frozen = structuredClone(p);
  assert.equal(newsPublicationCurrent(s, p), true);
  site(s, 'foundry').ruined = true;
  assert(s.planetaryTheaters.theaters.eu_central.population > 0 && site(s, 'floodplain').population > 0);
  assert.equal(newsPublicationCurrent(s, p), false);
  site(s, 'foundry').ruined = false; site(s, 'foundry').population = 0;
  assert.equal(newsPublicationCurrent(s, p), false);
  assert.deepEqual(s.worldNews.publications[0], frozen, 'Local contradiction removes the live item, not the dated archive');
});

test('locality: a generic external discovery or consumption account can still report a lost target', () => {
  const directState = projection();
  direct(directState, {target: 'oc_pacific', reporter: 'oc_australia', kind: 'attack'});
  const discovery = worldNewsEvidence(directState).find(e => e.trigger === 'discovery'); assert(discovery);
  const discoveryArticle = article('discovery', a => a.requiresInhabitedTarget === false && !a.theaterIds.length && !a.publisherTheaterIds?.length);
  directState.planetaryTheaters.theaters.oc_pacific.population = 0;
  directState.planetaryTheaters.theaters.oc_pacific.consumedAreaKm2 = 100;
  assert.equal(newsPublicationCurrent(directState, publication(discoveryArticle, discovery)), true);
  const received = projection();
  site(received, 'city').population = 0; site(received, 'city').ruined = true;
  received.planetaryTheaters.theaters.an_refuges.population = 0;
  received.planetaryResponseNetwork.reports.push({id: 'locality-external-loss', actorId: 'combine', kind: 'devouring', siteId: 'city', witnessId: 'hollow', observedAt: 80, receivedAt: 90, people: 2});
  const consumption = worldNewsEvidence(received).find(e => e.id === 'locality-external-loss'); assert(consumption);
  assert.equal(consumption.eventSiteId, 'city'); assert.equal(consumption.witness, 'foundry');
  const consumptionArticle = article('consumption', a => a.requiresInhabitedTarget === false && !a.theaterIds.length && !a.publisherTheaterIds?.length);
  assert.equal(newsPublicationCurrent(received, publication(consumptionArticle, consumption)), true);
});

test('locality: source projection preserves the actual event site separately from the publishing witness', () => {
  const setups = [
    ['human outcome', s => s.humanAgendas.evidence.push({id: 'site-outcome', kind: 'devouring', siteId: 'foundry', witnessId: 'floodplain', observedAt: 90, people: 1}), 'site-outcome', 'foundry'],
    ['observed anatomy', s => s.livingConflict.observations.push({id: 'site-anatomy', siteId: 'foundry', witnessId: 'floodplain', observedAt: 90, capabilities: ['feeder']}), 'site-anatomy', 'foundry'],
    ['reported absence', s => s.communityHunting.cases.push({id: 'site-missing', communityId: 'foundry', bodySiteId: 'city', reported: true, missing: 1, choiceAt: 90}), 'site-missing', 'foundry'],
    ['exposed hidden body', s => s.hiddenBodies.bodies.push({id: 'site-isolation', locationSiteId: 'foundry', status: 'isolated', events: [{kind: 'isolation', at: 90}]}), 'site-isolation', 'foundry'],
    ['received report', s => s.planetaryResponseNetwork.reports.push({id: 'site-received', actorId: 'combine', kind: 'devouring', siteId: 'city', observedAt: 80, receivedAt: 90, people: 1}), 'site-received', 'city'],
  ];
  for (const [name, setup, id, expected] of setups) {
    const s = projection(); setup(s); const facts = worldNewsEvidence(s).filter(e => e.id === id);
    assert(facts.length > 0, name); assert(facts.every(e => e.eventSiteId === expected), name);
  }
});

test('locality: an exact surviving named community and free newsroom are not erased by an exhausted regional remainder', () => {
  const s = projection();
  const a = article('visible_growth', a => a.requiresInhabitedTarget === true && !a.theaterIds.length && !a.capability);
  s.livingConflict.observations.push({id: 'separate-named-population', siteId: 'foundry', witnessId: 'floodplain', observedAt: 90, capabilities: ['feeder']});
  const e = worldNewsEvidence(s).find(e => e.id === 'separate-named-population'); assert(e);
  assert.equal(e.eventSiteId, 'foundry'); assert.equal(e.witness, 'floodplain');
  // Native named sites have their own finite people/ground, excluded from the
  // continental remainder; zero remainder is not proof these sites were lost.
  Object.assign(s.planetaryTheaters.theaters.eu_central, {population: 0, consumedAreaKm2: 100});
  assert(site(s, 'foundry').population > 0 && site(s, 'floodplain').population > 0);
  const p = publication(a, e);
  assert.equal(newsPublicationCurrent(s, p), true);
  site(s, 'floodplain').owned = true;
  assert.equal(newsPublicationCurrent(s, p), false, 'A claimed newsroom cannot stand in for an independent human reporting office');
});
