import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, getView } from '../src/engine.js';
import { anatomyView } from '../src/anatomy.js';
import { anatomyPanel } from '../src/anatomy-ui.js';
import { lifeStoryPanel } from '../src/life-story-ui.js';
import { experiencePlansPanel } from '../src/experience-plans-ui.js';
import { experienceWorldPanel } from '../src/experience-world-ui.js';
import { productionView } from '../src/production.js';
import { productionPanel } from '../src/production-ui.js';
const esc = value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const helpers = { escape: esc, num: String, actionButton: (label, action) => `<button data-action="${action}">${label}</button>` };

test('early anatomy explains current room without introducing packing or unbuilt organ types', () => {
  const s = createGame(), site = s.sites.find(x => x.id === 'hollow');
  site.organs.collector = 1;
  const before = structuredClone(s), html = anatomyPanel(s, { anatomy: anatomyView(s) });
  assert.match(html, /collector crown uses 5 space/);
  assert.doesNotMatch(html, /[Pp]ack|folded nursery|bastion|armored mantle|transport structures|living conduit/);
  assert.match(html, /New work reserves room as soon as it starts/);
  assert.deepEqual(s, before);
});

test('anatomy reveals relevant packing tradeoffs when the player has the capability', () => {
  const s = createGame(), site = s.sites.find(x => x.id === 'hollow');
  s.discoveries.push('mobility', 'modular_bodies');
  site.organs.shell = 1; site.organs.mobile_nursery = 1;
  const html = anatomyPanel(s, { anatomy: anatomyView(s) });
  assert.match(html, /Packing an armored mantle takes 75% longer/);
  assert.match(html, /folded nursery uses 2 space and 3 energy/);
  assert.match(html, /Packed organs stop working until transplanted/);
  assert.doesNotMatch(html, /Packing a bastion/);
});

test('Life keeps the reader target but omits unencountered categories and future scene totals', () => {
  const s = createGame(), v = getView(s, { includePlanning: false });
  let html = lifeStoryPanel(s, v);
  assert.match(html, /id="life-story-reader"[^>]* hidden/);
  assert.doesNotMatch(html, /life-story-group|Infrastructure and living land|Disputed rights|Shared possibilities|Recovery after a loss|\/ 60 encounters/);
  const first = v.lifeStory.threads[0];
  v.lifeStory.pending = { threadId: first.id, title: 'An open question' };
  html = lifeStoryPanel(s, v);
  assert.match(html, /The continuing voices/);
  assert.match(html, new RegExp(`life-story-thread-${first.id}`));
  assert.doesNotMatch(html, /Infrastructure and living land|\/ 3 encounters/);
});

test('construction plans explain approval and the payer without advertising a future vessel', () => {
  const s = createGame(), v = getView(s, { includePlanning: false });
  const before = structuredClone(s);
  let html = experiencePlansPanel(s, v);
  assert.match(html, /Nothing starts until you approve/);
  assert.match(html, /Total spending limit \(biomass\)/);
  assert.match(html, /Research paid from/);
  assert.match(html, /<summary>How this works<\/summary>/);
  assert.doesNotMatch(html, /plan-preset-migration|Vessel to prepare|passengers and departure|gross biomass debit|ordinary command/);
  v.experiencePlans.vessels.push({ id: 'vessel-1', name: 'The First Vessel' });
  html = experiencePlansPanel(s, v);
  assert.match(html, /plan-preset-migration/);
  assert.match(html, /Vessel to prepare/);
  assert.match(html, /passengers and departure separately/);
  assert.deepEqual(s, before);
});

test('exploration quotes name the paying site and preserve partner share, time, energy and attention', () => {
  const m = { jobs: [], assets: [], dilemmas: [], mysteries: [{ id: 'test', siteName: '<Marsh>', actorName: 'Local council', name: 'A clue', question: 'What lives here?', stakes: 'The ground may change.', revealed: false, options: [], approaches: [{ id: 'negotiate', name: 'Ask the council', description: 'Compare observations.', cost: 64, duration: 50, energy: 1.2, attention: 1, actorPaid: 32, disabledReason: 'Bring an envoy here first.' }] }] };
  const html = experienceWorldPanel({}, m);
  assert.match(html, /64 biomass from &lt;Marsh&gt; · 50s · 1.2 energy · 1 attention/);
  assert.match(html, /32 of the cost goes to Local council/);
  assert.match(html, /pay for the survey before learning the answer/);
  assert.match(html, /disabled title="Bring an envoy here first/);
  assert.match(html, /data-life-payload=/);
  assert.doesNotMatch(html, /life-explore-appetite|Six mysteries|Glasswater marsh|<Marsh>/);
  assert.doesNotMatch(experienceWorldPanel({}, { jobs: [], assets: [], mysteries: [], dilemmas: [] }), /<h3>/);
});

test('standing growth tells the player what the nursery needs and keeps detail optional', () => {
  const s = createGame(), site = s.sites.find(x => x.id === 'hollow');
  site.organs.nursery = 1; site.biomass = 150;
  s.production.orders.push({ id: 'production-1', siteId: site.id, formId: 'warden', desired: 1, reserve: 120, enabled: true });
  const before = structuredClone(s), production = productionView(s, { creatureQuote: () => ({ cost: 70, disabledReason: '' }) });
  assert.equal(production.orders[0].disabledReason, 'This site needs 190 biomass: 70 for the next body and 120 to keep aside. It has 150.');
  const html = productionPanel(s, { production }, helpers, { siteId: site.id, formId: 'warden' });
  assert.match(html, /70 kg from this site per body/);
  assert.match(html, /<summary>How this works<\/summary>/);
  assert.match(html, /Moving a body away can trigger a replacement/);
  assert.match(html, /Work already paid for continues/);
  assert.deepEqual(s, before);
});
