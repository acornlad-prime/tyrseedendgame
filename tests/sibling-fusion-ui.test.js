import test from 'node:test';
import assert from 'node:assert/strict';
import { latePanel } from '../src/late-ui.js';

const helpers = {
  escape: value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;'),
  num: value => String(value ?? 0),
  icon: () => '',
  actionButton: (label, action, id, reason) => `<button data-action="${action}"${reason ? ' disabled' : ''}>${label}</button>`,
};
function fixture(siteId = 'abyss') {
  return {
    state: { campaign: { act: 3 }, sites: [] },
    view: { sibling: {
      name: 'Bracken', personality: 'consumer', fused: false, relation: 60,
      biomass: 30000, holdings: [{ siteId, name: siteId }], projectLabel: 'Considering its own needs',
      giftReason: '', pactReason: 'A sibling pact is already in force.', fuseReason: '',
    } },
  };
}
const warning = html => html.match(/<p data-key="sibling-fusion-upkeep">([^<]+)<\/p>/)?.[1];

test('unfused deep holding warns about actual upkeep limits without changing fusion permission or state', () => {
  const { state, view } = fixture(), before = structuredClone({ state, view });
  const html = latePanel(state, view, helpers), copy = warning(html);
  assert.ok(copy);
  assert.match(copy, /stored biomass cannot cover an energy shortfall/);
  assert.match(copy, /In the lightless deep, collectors and solar tissue produce no energy/);
  assert.match(copy, /Review the operating forecast before joining/);
  assert.match(copy, /costs local biomass and can immediately reduce upkeep/);
  assert.match(copy, /output stops, and preservation still needs energy/);
  assert.ok(copy.split(/\s+/).length >= 40 && copy.split(/\s+/).length <= 70);
  assert.doesNotMatch(copy, /\d/, 'No invented power estimate or reserve guarantee.');
  assert.match(html, /<button data-action="sibling-fuse">Propose fusion<\/button>/);
  assert.deepEqual({ state, view }, before);
  assert.equal(latePanel(state, view, helpers), html, 'Repeated rendering is read-only.');
});

test('non-deep holding receives general upkeep advice without an irrelevant deep-water warning', () => {
  const { state, view } = fixture('uplands'), copy = warning(latePanel(state, view, helpers));
  assert.match(copy, /Joining retains the same physical rules/);
  assert.doesNotMatch(copy, /lightless deep|solar tissue/);
  assert.ok(copy.split(/\s+/).length >= 40 && copy.split(/\s+/).length <= 70);
});

test('fused rerender removes the pre-fusion warning and retains the existing policy choice', () => {
  const { state, view } = fixture();
  assert.ok(warning(latePanel(state, view, helpers)));
  view.sibling.fused = true;
  view.sibling.perspective = { proposal: 'cultivate', preferredFeed: 'cultivate', loyalty: 75 };
  const before = structuredClone({ state, view }), html = latePanel(state, view, helpers);
  assert.equal(warning(html), undefined);
  assert.doesNotMatch(html, /data-action="sibling-fuse"/);
  assert.match(html, /data-action="sibling-accept"/);
  assert.match(html, /data-action="sibling-decline"/);
  assert.deepEqual({ state, view }, before);
});

test('no surviving holding or an earlier act does not show a pre-fusion warning', () => {
  const { state, view } = fixture();
  view.sibling.holdings = [];
  assert.equal(warning(latePanel(state, view, helpers)), undefined);
  view.sibling.holdings = [{ siteId: 'abyss', name: 'Abyss' }];
  state.campaign.act = 2;
  assert.equal(warning(latePanel(state, view, helpers)), undefined);
});


test('fusion forecast presents actual before/after power and explicit shortfall without changing state', () => {
  const {state,view}=fixture();
  view.sibling.fusionPreview={explanation:'Same physical rules; chosen policies change demand.',rows:[{name:'Abyss',before:{supply:35,maintenance:28},after:{supply:35,maintenance:38.5,deficit:3.5,spare:0,fuel:0}}]};
  const before=structuredClone({state,view}),html=latePanel(state,view,helpers);
  assert.match(html,/Operating power after joining/);assert.match(html,/28 → 38.5/);assert.match(html,/3.5 energy shortfall/);assert.deepEqual({state,view},before);
});
