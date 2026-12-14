import test from 'node:test';
import assert from 'node:assert/strict';
import {WORLD_BACKGROUND_V077_ARTICLES as articles, WORLD_BACKGROUND_V077_INDEX as index} from '../src/world-background-v077-content.js';
import {WORLD_NEWS_ARTICLES as legacy} from '../src/world-news-catalog.js';
import {WORLD_NEWS_ARC_ARTICLES as civic} from '../src/world-news-arcs-content.js';
import {PLANETARY_THEATERS, PLANETARY_NAMED_SITE_THEATERS} from '../src/planetary-theater-content.js';

const baseline = articles.filter(a => a.trigger === 'world');
const responses = articles.filter(a => a.trigger !== 'world');
const byId = new Map(index.map(a => [a.id, a]));

test('grounded edition has 24 archive-safe independent texts, half baseline and half conditional', () => {
  assert.equal(articles.length, 24);
  assert.equal(baseline.length, 12);
  assert.equal(responses.length, 12);
  const old = new Set([...legacy, ...civic].map(a => a.id));
  assert.equal(new Set(articles.map(a => a.id)).size, articles.length);
  assert.equal(new Set(articles.map(a => a.body)).size, articles.length);
  for (const a of articles) {
    assert.match(a.id, /^W0771\d{2}$/);
    assert.ok(!old.has(a.id));
    for (const field of ['headline', 'body', 'place', 'category', 'topic', 'worldSystemId', 'worldSystemTitle']) {
      assert.equal(typeof a[field], 'string');
      assert.ok(a[field].trim());
    }
    assert.ok(a.body.length < 5000);
  }
});

test('each worldline connects two baseline entries to two deed-gated responses', () => {
  const systems = Map.groupBy(articles, a => a.worldSystemId);
  assert.deepEqual([...systems.keys()], ['climate-retreat', 'thermal-citizenship', 'insured-harvest', 'continuity-state', 'care-residence', 'sailing-guarantee']);
  for (const group of systems.values()) {
    assert.equal(group.filter(a => a.trigger === 'world').length, 2);
    assert.equal(group.filter(a => a.trigger !== 'world').length, 2);
    assert.equal(new Set(group.map(a => a.worldSystemTitle)).size, 1);
    assert.equal(new Set(group.map(a => a.topic)).size, 4);
  }
  for (const a of articles) {
    for (const forbidden of ['arcId', 'stage', 'delaySeconds', 'effects', 'reward', 'populationDelta']) assert.ok(!(forbidden in a));
  }
});

test('index preserves every geography, anatomy, outcome and named-site gate', () => {
  const valid = new Set(PLANETARY_THEATERS.map(t => t.id));
  assert.equal(index.length, articles.length);
  index.forEach((row, i) => {
    const a = articles[i];
    for (const key of ['id', 'trigger', 'worldSystemId', 'worldSystemTitle', 'topic', 'theaterIds', 'siteIds', 'eventTheaterIds', 'publisherTheaterIds', 'requiresEventSite', 'requiresInhabitedTarget', 'capability', 'eventKinds', 'eventSiteIds']) assert.deepEqual(row[key], a[key], `${a.id}: ${key}`);
    assert.notEqual(row.theaterIds, a.theaterIds);
    for (const id of [...row.theaterIds, ...(row.eventTheaterIds || []), ...(row.publisherTheaterIds || [])]) assert.ok(valid.has(id), `${a.id}: ${id}`);
    for (const id of row.eventSiteIds || []) {
      assert.ok(id in PLANETARY_NAMED_SITE_THEATERS);
      assert.ok(row.eventTheaterIds.includes(PLANETARY_NAMED_SITE_THEATERS[id]));
      assert.equal(row.requiresEventSite, true);
    }
    if (row.trigger === 'world') assert.ok(row.theaterIds.length);
    else {
      assert.deepEqual(row.theaterIds, []);
      assert.ok(row.eventTheaterIds.length);
    }
  });
});

test('ocean observations, exact structures and completed work cannot be substituted', () => {
  assert.deepEqual(byId.get('W077107').eventTheaterIds, ['ocn_indian']);
  assert.deepEqual(byId.get('W077107').publisherTheaterIds, ['as_west']);
  assert.deepEqual(byId.get('W077123').publisherTheaterIds, ['as_south']);
  assert.deepEqual(byId.get('W077108').eventSiteIds, ['saltfront']);
  assert.equal(byId.get('W077108').capability, 'conduit');
  assert.deepEqual(byId.get('W077111').eventSiteIds, ['granary']);
  assert.equal(byId.get('W077111').capability, 'collector');
  assert.equal(byId.get('W077112').trigger, 'food-deployment');
  assert.deepEqual(byId.get('W077112').eventKinds, ['food-vulnerability']);
  assert.equal(byId.get('W077115').capability, 'cortex');
  assert.deepEqual(byId.get('W077120').eventKinds, ['captives-escaped']);
  assert.deepEqual(byId.get('W077124').eventKinds, ['artery-interdicted']);
  assert.equal(byId.get('W077104').trigger, 'displacement');
});

test('intact-world baselines have no organism foreknowledge and rejected directions are gone', () => {
  for (const a of baseline) assert.doesNotMatch(`${a.headline} ${a.body}`, /organism|alien|cortex|captiv(?:e|ity)|devour|foretold|biomass|feeding frontier/i, a.id);
  for (const a of articles) assert.doesNotMatch(a.body, /service-commons|neighborhood broadcast exchange|portable-work register|resident-trust network/);
  assert.equal(articles.filter(a => /hearing|committee|budget dispute/i.test(a.headline)).length, 0);
});

// Proportionality regressions: an alien emergency cannot be reduced to the
// background institution's ordinary paperwork. Editorial review remains separate.
test('conditional headlines and scenes center the emergency rather than routine administration', () => {
  const text = id => articles.find(a => a.id === id);
  assert.match(text('W077103').headline, /evacuation/);
  assert.match(text('W077104').body, /beds, medicines/);
  assert.match(text('W077111').body, /keep workers away/);
  assert.match(text('W077115').body, /Military advisers/);
  assert.match(text('W077116').body, /keep the affected people alive/);
  assert.match(text('W077119').headline, /rescue plan/);
  assert.match(text('W077120').body, /medical reception/);
  assert.match(text('W077123').body, /Naval advisers/);
  for (const a of responses) assert.doesNotMatch(a.headline, /valuation|insurance forms|claims panel|property rights/i);
});
