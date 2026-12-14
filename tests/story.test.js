// RECOVERY: exact retained fixtures and 12 of the original 18 tests. Six tests remain unavailable.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createGame, act, step, restoreGame, ORGANS, DISCOVERIES } from '../src/engine.js';
import { createAccessAgreement, newDaughter } from '../src/governance.js';
import { STORY_EVENTS } from '../src/story-content.js';
import { consequenceEvidence } from '../src/story-consequences.js';
import { createStory, storyTick, storyAction, storyView, restoreStory, STORY_EVENT_CHOICES, STORY_CADENCE, STORY_THREAD_COOLDOWN } from '../src/story.js';

const copy = x => structuredClone(x);
const at = (s, id) => s.sites.find(site => site.id === id);
const api = { home: s => at(s, 'hollow'), note: (s, text, tone) => s.log.push({ id: ++s.serial, time: s.elapsed, text, tone }) };

function prepared(act = 5, definition = null) {
  const s = createGame(); s.story = createStory(); s.elapsed = 1000; s.campaign.act = act;
  s.flags.encounter = true; s.flags.pactOffered = true; s.flags.echo = true;
  s.totalGathered = 10000; s.trust = 50; s.exposure = 35;
  s.discoveries = DISCOVERIES.map(d => d.id);
  for (const organ of ORGANS) s.organs[organ.id] = 1;
  for (const site of s.sites) {
    site.discovered = true; site.owned = true; site.biomass = 5000; site.health = .7;
    for (const organ of ORGANS) { site.organs[organ.id] = 1; site.organCosts[organ.id] = [organ.cost]; }
  }
  for (const [id, faction] of Object.entries(s.campaign.factions)) {
    faction.biomass = 5000; faction.relation = 50; faction.knownSites = []; faction.knownCapabilities = [];
    createAccessAgreement(s, id);
  }
  const daughter = newDaughter(s, 'daughter-story', at(s, definition?.siteId === 'marsh' ? 'quarry' : 'marsh'));
  s.campaign.daughters.push(daughter);
  if (definition?.daughterRole) {
    daughter.status = 'independent';
    const places = ['marsh', 'quarry', 'ridge', 'reservoir'].filter(id => id !== daughter.siteId && id !== definition.siteId);
    const needed = definition.daughterRole === 'second-independent' ? 2 : 3;
    while (s.campaign.daughters.length < needed) {
      const next = newDaughter(s, `daughter-story-${s.campaign.daughters.length + 1}`, at(s, places.shift()));
      next.status = 'independent'; s.campaign.daughters.push(next);
    }
  }
  s.campaign.city.status = 'sheltered'; s.campaign.city.serviceSeconds = 300;
  s.campaign.path = 'partnership'; s.campaign.policies = { feed: 'cultivate', authority: 'negotiated', mind: 'commonwealth' };
  s.actors.cities.pact = true; s.actors.cities.pactUptime = 300;
  s.sibling.awakened = true; s.sibling.pact = true; s.sibling.fused = true;
  s.sibling.perspective = { loyalty: 70, preferredFeed: 'cultivate', proposal: null, reviewIn: 180, accepted: 0, refused: 0 };
  if (definition?.consequence === 'failed-work') s.institutions.projects.push({ id: 'institution-1', actorId: 'cities', kind: 'waterworks', siteId: 'city', status: 'disrupted', reason: 'The source was lost.', paid: {} });
  if (definition?.consequence === 'disputed-migration') s.campaign.city.status = 'claiming';
  if (definition?.consequence === 'cooperative-rescue') s.institutions.projects.push({ id: 'institution-1', actorId: 'cities', kind: 'evacuation', siteId: 'metropolis', targetId: 'coast', joint: true, movedPopulation: 100000, paid: {} });
  s.late.mother.stage = 'demands'; s.motherContact = true;
  return s;
}

// Open a canonical context directly to exercise every choice, independently of
// each branch's historical eligibility. Scheduler tests below use storyTick.
function open(s, definition) {
  const eligible = s.campaign.daughters.filter(d => ['entrusted', 'independent'].includes(d.status) && d.holdings.some(id => at(s, id)?.owned && !at(s, id).ruined));
  const daughter = !definition.daughter ? null : definition.daughterRole
    ? eligible.filter(d => d.status === 'independent')[definition.daughterRole === 'second-independent' ? 1 : 2]
    : eligible[0];
  const evidence = definition.consequence ? consequenceEvidence(s, definition.consequence) : null;
  const focus = evidence?.siteId || definition.siteId || 'hollow', source = definition.source === 'place' ? focus : 'hollow';
  s.story.pending = { eventId: definition.id, ...(evidence ? { evidenceId: evidence.id } : {}), openedAt: s.elapsed, sourceSiteId: source, focusSiteId: focus, daughterId: daughter?.id || null, daughterPlaceId: daughter?.holdings.find(id => at(s, id)?.owned) || null, contact: s.flags.visitorLost ? 'Sora' : 'Ilya' };
  s.event = { id: definition.id, choices: definition.choices.map(c => ({ id: c.id })) }; s.paused = true;
  const view = storyView(s, api).pending;
  s.event = { id: view.id, eyebrow: view.eyebrow, title: view.title, body: view.body, choices: view.choices.map(({ disabledReason, exit, harmless, ...c }) => c) };
  return s.story.pending;
}
function openOffer(s,id) {
 const offer=storyView(s,api).offers.find(x=>!id||x.id===id);assert.ok(offer,`An earned offer exists for ${id||'the next correspondence'}`);
 const result=storyAction(s,'story-open',{id:offer.id,eventKey:offer.eventKey},api);assert.equal(result.ok,true,result.message);return offer;
}

const money = s => s.sites.reduce((sum, site) => sum + site.biomass, 0) + Object.values(s.campaign.factions).reduce((sum, bank) => sum + bank.biomass, 0);
const choiceWith = effect => STORY_EVENTS.flatMap(event => event.choices.map(choice => ({ event, choice }))).find(({ choice }) => effect(choice.effects || {}));
const freeChoice = event => event.choices.find(c => {
  const e = c.effects || {};
  return !(e.cost || e.payment || e.daughterPayment || e.intelSale || e.reveal || e.repair || e.reserve !== undefined || e.imports !== undefined || e.daughter || e.perspective || e.mother);
});

test('authored catalogue reaches full campaign scope with distinct prose and stateful choices', () => {
  assert.equal(STORY_EVENTS.length, 85);
  assert.deepEqual([1, 2, 3, 4, 5].map(act => STORY_EVENTS.filter(e => e.act === act).length), [12, 16, 21, 22, 14]);
  assert.equal(new Set(STORY_EVENTS.map(e => e.id)).size, STORY_EVENTS.length);
  assert.equal(new Set(STORY_EVENTS.map(e => e.title)).size, STORY_EVENTS.length);
  assert.equal(new Set(STORY_EVENTS.map(e => e.body)).size, STORY_EVENTS.length);
  for (const act of [1, 2, 3, 4, 5]) assert.ok(STORY_EVENTS.filter(e => e.act === act).length >= 8, `Act ${act} has a substantial chapter`);
  for (const thread of ['contact', 'hollow', 'daughter', 'sibling', 'mara', 'host', 'dominion', 'partnership', 'commonwealth', 'mother']) assert.ok(STORY_EVENTS.some(e => e.thread === thread), thread);
  assert.ok(new Set(STORY_EVENTS.filter(e => e.act === 5 && ['lunar_refuge', 'cinderbelt', 'pelagos', 'vesper', 'rendezvous', 'cradle'].includes(e.siteId)).map(e => e.siteId)).size >= 4, 'The stellar chapter keeps several actual destinations distinct');
  for (const event of STORY_EVENTS) {
    assert.ok(event.body.length >= 100 || event.body.startsWith('{narrative:'), event.id);
    assert.equal(typeof event.when, 'function');
    assert.deepEqual(STORY_EVENT_CHOICES[event.id], event.choices.map(c => c.id));
    assert.ok(freeChoice(event), `${event.id} cannot trap the player`);
    assert.ok(event.personalityOnly || event.choices.some(c => Object.keys(c.effects || {}).length), `${event.id} has a real consequence`);
    const s = prepared(event.act, event); open(s, event);
    assert.ok(s.event.title.length <= 200); assert.ok(s.event.eyebrow.length <= 150); assert.ok(s.event.body.length <= 5000);
    assert.ok(s.event.choices.every(c => c.label.length <= 200 && c.description.length <= 1000), `${event.id} fits native event persistence`);
    assert.ok(!/\{(?:contact|daughter|daughterPlace|home|place|sibling)\}/.test(JSON.stringify(s.event)), `${event.id} resolves character/place names`);
    const exits = storyView(s, api).pending.choices.filter(c => c.exit);
    assert.equal(exits.length, 1); assert.equal(exits[0].disabledReason, '');
    for (const c of storyView(s, api).pending.choices.filter(c => c.harmless)) assert.deepEqual(event.choices.find(choice => choice.id === c.id).effects, {});
  }
});

test('every authored continuity reference names a real scene and emitted choice', () => {
  const source = readFileSync(new URL('../src/story-content.js', import.meta.url), 'utf8');
  const definitions = new Map(STORY_EVENTS.map(e => [e.id, e]));
  for (const match of source.matchAll(/(?:seen|sameMind)\(s, '(story_[a-z0-9_]+)'\)/g)) assert.ok(definitions.has(match[1]), match[1]);
  for (const match of source.matchAll(/chose\(s, '(story_[a-z0-9_]+)', '([a-z0-9_]+)'\)/g)) assert.ok(definitions.get(match[1])?.choices.some(c => c.id === `${match[1]}_${match[2]}`), `${match[1]}/${match[2]}`);
});

test('contact, city, birthplace and daughter conditions preserve the actual history', () => {
  const event = id => STORY_EVENTS.find(e => e.id === id);
  const s = prepared(3);
  assert.equal(event('story_returned_bottle').when(s), true); assert.equal(event('story_unreturned_bottle').when(s), false);
  s.flags.visitorLost = true;
  assert.equal(event('story_returned_bottle').when(s), false); assert.equal(event('story_unreturned_bottle').when(s), true);
  const aftermath = { sheltered: 'story_mara_roof', aided: 'story_mara_aid', evacuated: 'story_mara_coast', claimed: 'story_mara_empty_lot', consumed: 'story_mara_absence' };
  for (const [status, id] of Object.entries(aftermath)) {
    s.campaign.city.status = status;
    for (const other of Object.values(aftermath)) assert.equal(event(other).when(s), other === id, `${status}/${other}`);
  }
  s.campaign.city.status = 'sheltered'; at(s, 'metropolis').ruined = true;
  assert.equal(event('story_mara_roof').when(s), false, 'A former shelter is not a living canopy');
  s.origins.id = 'quarry';
  assert.equal(event('story_mortar_seam').when(s), false); assert.equal(event('story_stone_birth').when(s), true);
  s.origins.id = 'marsh';
  assert.equal(event('story_water_birth').when(s), true); assert.equal(event('story_stone_birth').when(s), false);
  const daughter = s.campaign.daughters[0];
  s.story.records.push({ eventId: 'story_daughter_address', choiceId: 'story_daughter_address_name', daughterId: daughter.id });
  daughter.status = 'independent';
  assert.equal(event('story_daughter_foreign').when(s), true);
  daughter.status = 'lost';
  s.campaign.daughters.push(newDaughter(s, 'daughter-next', at(s, 'ridge')));
  s.campaign.daughters[1].status = 'independent';
  assert.equal(event('story_daughter_foreign').when(s), false, 'A successor does not inherit another daughter’s personal conversation');
});

test('late birthplace memories survive loss of their ground and spend only at the present heart', () => {
  const ids = { marsh: 'story_marsh_remembered_current', quarry: 'story_quarry_remembered_shelter', reservoir: 'story_reservoir_remembered_pressure' };
  for (const [origin, id] of Object.entries(ids)) {
    const event = STORY_EVENTS.find(e => e.id === id), s = prepared(4, event);
    for (const candidate of ['hollow', 'marsh', 'quarry', 'reservoir']) {
      s.origins.id = candidate;
      assert.equal(event.when(s), candidate === origin, `${origin}/${candidate}`);
    }
    s.origins.id = origin;
    const birthplace = at(s, origin); birthplace.owned = false; birthplace.ruined = true; birthplace.health = 0;
    assert.equal(event.when(s), true, 'A remembered beginning does not require a surviving birthplace');
    const context = open(s, event);
    assert.equal(context.focusSiteId, origin); assert.equal(context.sourceSiteId, 'hollow');
    const before = copy(birthplace), centralBefore = at(s, 'hollow').biomass;
    assert.equal(storyAction(s, 'choice', { id: event.choices[0].id }, api).ok, true);
    assert.deepEqual(birthplace, before, 'Remembering a lost place cannot repair, spend or reclaim it');
    assert.equal(at(s, 'hollow').biomass, centralBefore - (event.choices[0].effects.cost || 0));
    assert.deepEqual(restoreStory(copy(s.story), s), s.story);
  }
});

test('unfused Bracken has an Act V conclusion only while an actual sibling heart survives', () => {
  const event = STORY_EVENTS.find(e => e.id === 'story_bracken_other_horizon'), s = prepared(5);
  const place = at(s, 'ridge'); place.owner = 'sibling'; place.owned = false; place.core = false;
  place.organs = { heart: 1 }; place.health = .6; s.sibling.holdings = [place.id]; s.sibling.fused = false;
  assert.equal(event.when(s), true);
  for (const mutate of [
    state => { state.sibling.fused = true; }, state => { state.sibling.awakened = false; },
    state => { at(state, 'ridge').owner = null; }, state => { at(state, 'ridge').ruined = true; },
    state => { at(state, 'ridge').health = 0; }, state => { at(state, 'ridge').organs.heart = 0; },
  ]) { const changed = copy(s); mutate(changed); assert.equal(event.when(changed), false); }
  const before = copy(s); open(s, event);
  assert.equal(storyAction(s, 'choice', { id: event.choices[0].id }, api).ok, true);
  assert.equal(s.sibling.relation, Math.min(100, before.sibling.relation + 12));
  assert.deepEqual(s.sites, before.sites); assert.deepEqual(s.governance, before.governance);
  assert.deepEqual(s.campaign.factions, before.campaign.factions);
  assert.equal(s.sibling.pact, before.sibling.pact); assert.equal(s.sibling.fused, false);
});

test('additional daughter scenes bind distinct actual minds and keep their captured identities', () => {
  const second = STORY_EVENTS.find(e => e.id === 'story_daughter_unshared_clock');
  const third = STORY_EVENTS.find(e => e.id === 'story_daughter_unfinished_portrait');
  const reach = (s, id) => {
    s.story.nextAt = 0;
    for (let i = 0; i <= STORY_EVENTS.length; i++) {
      storyTick(s, {}, .25, api);
      if(!s.event&&storyView(s,api).offers.length)openOffer(s);
      if (s.event?.id === id) return;
      if (s.event) {
        const choices = storyView(s, api).pending.choices;
        const choice = choices.find(c => c.harmless && !c.disabledReason) || choices.find(c => c.exit && !c.disabledReason);
        assert.ok(choice); assert.equal(storyAction(s, 'choice', { id: choice.id }, api).ok, true);
      }
      s.elapsed += STORY_THREAD_COOLDOWN;
    }
    assert.fail(`The actual scheduler never reached ${id}`);
  };
  for (const [event, index] of [[second, 1], [third, 2]]) {
    const s = prepared(event.act, event), intended = s.campaign.daughters[index], first = s.campaign.daughters[0];
    assert.notEqual(intended.id, first.id); assert.notEqual(intended.name, first.name);
    reach(s, event.id);
    assert.equal(s.story.pending.daughterId, intended.id); assert.equal(s.story.pending.daughterPlaceId, intended.siteId);
    assert.ok(s.event.eyebrow.includes(intended.name)); assert.ok(s.event.body.includes(at(s, intended.siteId).name));
    const originalFirst = copy(first), originalIntended = copy(intended), assets = copy(s.sites), rights = copy(s.governance);
    // The captured speaker stays herself even if an earlier mind ceases to be
    // independent and the ordering no longer has a second/third participant.
    first.status = 'entrusted'; s.campaign.daughters.reverse();
    const pending = copy(s.story); s.story = restoreStory(pending, s);
    assert.equal(s.story.pending.daughterId, intended.id); assert.ok(s.event.body.includes(intended.name));
    assert.equal(storyAction(s, 'choice', { id: event.choices[0].id }, api).ok, true);
    assert.equal(intended.loyalty, Math.min(100, originalIntended.loyalty + event.choices[0].effects.daughter.loyalty));
    assert.equal(intended.history.length, originalIntended.history.length + 1);
    assert.deepEqual(first, { ...originalFirst, status: 'entrusted' });
    assert.deepEqual(s.sites, assets); assert.deepEqual(s.governance, rights);
    assert.deepEqual(restoreStory(copy(s.story), s), s.story);
  }
  for (const event of [second, third]) {
    const s = prepared(event.act, event); s.campaign.daughters.pop();
    assert.equal(event.when(s), false, 'Too few independent minds cannot silently select the first daughter');
    storyTick(s, {}, .25, api); assert.notEqual(s.event?.id, event.id);
  }
  // A change in independent ordering cannot give both new personal scenes to
  // the same correspondent under two different role labels.
  for (const [event, index, previous] of [[second, 1, third], [third, 2, second]]) {
    const s = prepared(5, third);
    s.story.records.push({ eventId: previous.id, daughterId: s.campaign.daughters[index].id });
    assert.equal(event.when(s), false);
    s.story.records[0].daughterId = s.campaign.daughters[0].id;
    assert.equal(event.when(s), true);
  }
});

test('every authored outcome conserves material and changes only authorized bounded facts', () => {
  for (const event of STORY_EVENTS) for (const choice of event.choices) {
    const s = prepared(event.act, event), context = open(s, event), before = copy(s), e = choice.effects || {};
    const source = at(s, context.sourceSiteId), opening = source.biomass, total = money(s);
    const result = storyAction(s, 'choice', { id: choice.id }, api);
    assert.equal(result.ok, true, `${event.id}/${choice.id}: ${result.message}`);
    assert.ok(Math.abs(money(s) - (total - (e.cost || 0))) < 1e-7, `${event.id}/${choice.id} material ledger`);
    assert.equal(source.biomass, opening - (e.cost || 0) - (e.payment?.amount || 0) - (e.daughterPayment || 0) + (e.intelSale?.amount || 0));
    assert.equal(s.stats.spent - before.stats.spent, (e.cost || 0) + (e.payment?.amount || 0) + (e.daughterPayment || 0));
    assert.deepEqual(s.discoveries, before.discoveries, 'Narrative knowledge never bypasses the discovery chain');
    assert.deepEqual(s.sites.map(x => [x.id, x.owner, x.owned, x.feedstock, x.population, x.industry, x.organs, x.organCosts]), before.sites.map(x => [x.id, x.owner, x.owned, x.feedstock, x.population, x.industry, x.organs, x.organCosts]), 'Decisions cannot conjure anatomy, take territory or consume third-party lives');
    assert.deepEqual(s.governance, before.governance, 'Policy dialogue cannot rewrite consent or civic shares');
    assert.deepEqual(s.campaign.daughters.map(d => [d.id, d.status, d.holdings, d.discoveries]), before.campaign.daughters.map(d => [d.id, d.status, d.holdings, d.discoveries]));
    assert.ok(s.campaign.daughters.every(d => d.history.length <= 40 && d.history.every(h => h.text.length <= 1000)));
    assert.equal(s.story.records.length, 1); assert.equal(s.story.pending, null); assert.equal(s.event, null); assert.equal(s.paused, false);
    assert.equal(s.story.nextAt, s.elapsed + STORY_CADENCE[s.campaign.act]);
    assert.deepEqual(restoreStory(copy(s.story), s), s.story, `${event.id}/${choice.id} outcome persistence`);
    assert.equal(storyAction(s, 'choice', { id: choice.id }, api), null, 'Resolved choices cannot replay');
  }
});

test('local event costs cannot spend the global display, remote reserves, or a daughter’s biomass', () => {
  const { event, choice } = choiceWith(e => e.cost > 0 && !e.payment && !e.intelSale);
  const s = prepared(event.act, event), context = open(s, event), source = at(s, context.sourceSiteId);
  source.biomass = 0; s.biomass = 1e9; at(s, 'ridge').biomass = 1e9;
  const before = copy(s);
  assert.equal(storyAction(s, 'choice', { id: choice.id }, api).ok, false);
  assert.deepEqual(s, before);
  source.biomass = 5000;
  const daughter = s.campaign.daughters[0]; daughter.holdings.push(source.id);
  const delegated = copy(s);
  assert.match(storyAction(s, 'choice', { id: choice.id }, api).message, /controls/);
  assert.deepEqual(s, delegated);
  assert.equal(storyAction(s, 'choice', { id: freeChoice(event).id }, api).ok, true, 'An altered source never strands the conversation');
});

test('scheduling respects acts, core-event priority, pauses, warnings and breathing room', () => {
  for (const act of [1, 2, 3, 4, 5]) {
    const s = prepared(act); s.story.nextAt = 0;
    storyTick(s, {}, .25, api);
    assert.equal(s.event,null,'Optional correspondence never autoopens');
    const before=copy(s);assert.ok(storyView(s,api).offers.length);assert.deepEqual(s,before);openOffer(s);
    assert.ok(s.event, `An earned Act ${act} offer opens on explicit request`);
    const definition = STORY_EVENTS.find(e => e.id === s.event.id);
    assert.ok(definition.act <= act && (definition.maxAct || definition.act) >= act);
    assert.equal(storyAction(s, 'choice', { id: freeChoice(definition).id }, api).ok, true);
    storyTick(s, {}, .25, api); assert.equal(s.event, null, 'No immediate replacement prompt');
    s.elapsed = s.story.nextAt; storyTick(s, {}, .25, api);assert.equal(s.event,null);
    if(storyView(s,api).offers.length)openOffer(s);
    if (s.event) {
      const next = STORY_EVENTS.find(e => e.id === s.event.id);
      assert.notEqual(next.id, definition.id);
      if (next.thread === definition.thread) assert.ok(s.elapsed - s.story.records[0].time >= STORY_THREAD_COOLDOWN);
    }
  }
  const s = prepared(1); s.story.nextAt = 0; s.event = { id: 'encounter' }; s.paused = true;
  storyTick(s, {}, .25, api); assert.deepEqual(s.event, { id: 'encounter' }); assert.equal(s.story.pending, null);
  assert.ok(s.story.nextAt >= s.elapsed + STORY_CADENCE[1]);
  s.event = null; s.paused = false; storyTick(s, {}, .25, api); assert.equal(s.event, null);
  s.story.nextAt = 0; s.actors.directorate.assault = 30;
  storyTick(s, {}, .25, api); assert.equal(s.event, null, 'Approaching assaults own the dramatic space');
  s.actors.directorate.assault = 0; s.paused = true; storyTick(s, {}, .25, api); assert.equal(s.event, null, 'No scene advances a paused world');
  s.paused = false; s.ending = { kind: 'inheritance' }; const before = copy(s.story);
  storyTick(s, {}, .25, api); assert.deepEqual(s.story, before);
});

test('story views are pure and unfinished scenes restore canonical text and stable context', () => {
  const event = STORY_EVENTS.find(e => e.daughter), s = prepared(event.act, event); open(s, event);
  const before = copy(s); const view = storyView(s, api);
  assert.deepEqual(s, before); assert.equal(view.total, STORY_EVENTS.length);
  const pending = copy(s.story), canonical = copy(s.event);
  s.event.body = 'An imported save is not allowed to write the story.';
  const restored = restoreStory(pending, s);
  assert.deepEqual(restored, pending); assert.deepEqual(s.event, canonical);
  const sora = prepared(1); sora.flags.visitorLost = true;
  const contact = STORY_EVENTS.find(e => e.id==='story_word_for_hunger');
  sora.campaign.act = contact.act; open(sora, contact);
  assert.equal(sora.story.pending.contact, 'Sora'); assert.match(sora.event.body, /Sora/);
  assert.deepEqual(restoreStory(copy(sora.story), sora), sora.story);
});

test('strict story imports reject malformed records, identities, chronology and contradictory pending events', () => {
  const event = STORY_EVENTS.find(e => e.daughter), s = prepared(event.act, event); open(s, event);
  for (const mutate of [
    r => { r.version = 2; }, r => { r.money = 9000; }, r => { r.nextAt = Infinity; }, r => { r.nextAt = s.elapsed + 2000; },
    r => { r.pending.eventId = 'story_invented'; }, r => { r.pending.sourceSiteId = 'imaginary'; },
    r => { r.pending.focusSiteId = 'imaginary'; }, r => { r.pending.daughterId = 'daughter-invented'; },
    r => { r.pending.daughterPlaceId = 'imaginary'; }, r => { r.pending.contact = 'Mother'; },
    r => { r.pending.openedAt = s.elapsed + 1; }, r => { r.pending.grant = ['stellar_hearts']; },
  ]) { const raw = copy(s.story); mutate(raw); assert.throws(() => restoreStory(raw, copy(s))); }
  const absentEvent = copy(s); absentEvent.event = null; assert.throws(() => restoreStory(copy(s.story), absentEvent));
  const noPending = copy(s.story); noPending.pending = null; assert.throws(() => restoreStory(noPending, copy(s)));
  const wrongChoices = copy(s); wrongChoices.event.choices[0].id = 'anything'; assert.throws(() => restoreStory(copy(s.story), wrongChoices));
  assert.equal(storyAction(s, 'choice', { id: freeChoice(event).id }, api).ok, true);
  for (const mutate of [
    r => { r.records.push(copy(r.records[0])); }, r => { r.records[0].choiceId = 'invented'; },
    r => { r.records[0].time = s.elapsed + 1; }, r => { r.records[0].extra = true; },
    r => { r.records[0].contact = 'Invented visitor'; }, r => { r.nextAt = 0; },
  ]) { const raw = copy(s.story); mutate(raw); assert.throws(() => restoreStory(raw, copy(s))); }
  assert.throws(() => restoreStory(undefined, s));
  const migrated = { ...createStory(), nextAt: s.elapsed + STORY_CADENCE[s.campaign.act] };
  assert.deepEqual(restoreStory(undefined, s, true), migrated);
  assert.deepEqual(restoreStory(null, s, true), migrated);
});

test('a real first-encounter attack preserves earlier story identity and native save roundtrips', () => {
  const s = createGame();
  for (let i = 0; i < 3; i++) assert.equal(act(s, 'feed').ok, true);
  assert.equal(act(s, 'build', { id: 'feeder' }).ok, true);
  let attacked = false;
  for (let i = 0; i < 1200 && !attacked; i++) {
    step(s, .25);
    if(!s.event&&storyView(s,api).offers.length)openOffer(s);
    if (s.event?.id.startsWith('story_')) {
      const choices = storyView(s).pending.choices;
      const choice = choices.find(c => c.harmless && !c.disabledReason) || choices.find(c => c.exit && !c.disabledReason);
      assert.ok(choice); assert.equal(act(s, 'choice', { id: choice.id }).ok, true);
    } else if (s.event?.id === 'encounter') {
      assert.ok(s.story.records.length > 0, 'A sensory scene occurred before the encounter');
      assert.equal(s.story.records[0].contact, 'Ilya');
      assert.equal(act(s, 'choice', { id: 'attack' }).ok, true); attacked = true;
    }
  }
  assert.equal(attacked, true); assert.equal(s.flags.visitorLost, true);
  assert.equal(s.story.records[0].contact, 'Ilya', 'The earlier context remains historical');
  const restored = restoreGame(copy(s));
  assert.deepEqual(restored, s);
  const future = STORY_EVENTS.find(e => e.id === 'story_unreturned_bottle');
  // Only test the later identity rendering; this does not grant language or
  // force the later scene into the real campaign's historical record.
  const preview = copy(s); open(preview, future);
  assert.equal(preview.story.pending.contact, 'Sora'); assert.match(preview.event.body, /Sora/);
});

test('optional authored scenes give genuine births and completed body changes the same breathing room',()=>{
 for(const kind of ['birth','body']){
  const s=prepared(2);s.paused=false;s.story.nextAt=0;
  if(kind==='birth')s.descendants.records.push({id:'quiet-birth',daughterId:s.campaign.daughters[0].id,siteId:'marsh',bornAt:s.elapsed,inheritance:{priority:'cultivate',natives:'partner',autonomy:'free'},reserveAtBirth:180});
  else s.lifeBody.jobs.push({id:'quiet-body',siteId:'hollow',status:'completed',remove:false,finishedAt:s.elapsed});
  storyTick(s,{},.25,api);assert.equal(s.story.pending,null);assert.equal(s.event,null);assert.equal(s.paused,false);
  assert.ok(storyView(s,api).quiet>0);assert.ok(storyView(s,api).offers.length,'explicit conversations remain accessible during a quiet window');
  s.elapsed+=76;storyTick(s,{},.25,api);assert.equal(s.story.pending,null);assert.equal(storyView(s,api).quiet,0);openOffer(s);assert.equal(s.paused,true);
 }
});

test('milestone presentation never clears or changes an existing main campaign emergency',()=>{
 const s=prepared(2);s.descendants.records.push({id:'quiet-birth',daughterId:s.campaign.daughters[0].id,siteId:'marsh',bornAt:s.elapsed,inheritance:{priority:'cultivate',natives:'partner',autonomy:'free'},reserveAtBirth:180});s.event={id:'assault',title:'Actual campaign emergency',choices:[{id:'stand'}]};s.paused=true;
 const event=copy(s.event);storyTick(s,{},.25,api);assert.deepEqual(s.event,event);assert.equal(s.paused,true);assert.equal(s.story.pending,null);
});


test('old correspondence remains nonmodal until explicit open and defer makes no answer or payment',()=>{
 const s=prepared(2);s.paused=false;const before=copy(s),offer=storyView(s,api).offers[0];assert.ok(offer);assert.equal(offer.deadlineAt,null);assert.deepEqual(s,before);
 storyTick(s,{},1,api);assert.equal(s.paused,false);assert.equal(s.event,null);openOffer(s,offer.id);assert.equal(s.paused,true);const record=copy(s.story.records),spent=s.stats.spent,sites=copy(s.sites);
 assert.equal(storyAction(s,'story-defer',{},api).ok,true);assert.equal(s.event,null);assert.equal(s.story.pending,null);assert.equal(s.paused,true);assert.deepEqual(s.story.records,record);assert.equal(s.stats.spent,spent);assert.deepEqual(s.sites,sites);
 openOffer(s,offer.id);assert.deepEqual(restoreStory(copy(s.story),s),s.story,'an old v1 pending decision keeps its exact context');
});

test('old offers expose only earned conditions and reject a changed daughter identity before opening',()=>{
 const fresh=createGame();assert.deepEqual(storyView(fresh,api).offers,[]);
 const event=STORY_EVENTS.find(e=>e.id==='story_daughter_unshared_clock'),s=prepared(5,event),offer=storyView(s,api).offers.find(x=>x.id===event.id);assert.ok(offer);
 s.campaign.daughters.reverse();const before=copy(s);assert.equal(storyAction(s,'story-open',{id:offer.id,eventKey:offer.eventKey},api).ok,false);assert.deepEqual(s,before);
});

test('unanswered old offers never accept expired prerequisites and never overwrite core events',()=>{
 const s=prepared(3),offer=storyView(s,api).offers[0];assert.ok(offer);s.event={id:'assault',title:'Actual attack'};s.paused=true;const before=copy(s);
 assert.equal(storyAction(s,'story-open',{id:offer.id,eventKey:offer.eventKey},api).ok,false);assert.equal(storyAction(s,'story-defer',{},api).ok,false);assert.deepEqual(s,before);
 s.event=null;s.campaign.act=1;assert.equal(storyAction(s,'story-open',{id:offer.id,eventKey:offer.eventKey},api).ok,false);assert.equal(s.story.records.length,0);
});
