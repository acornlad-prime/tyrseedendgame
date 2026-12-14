import test from 'node:test';
import assert from 'node:assert/strict';
import { currentLocalBodyControls, currentLocalStrategicControls } from '../src/current-local-controls-ui.js';
import { evolutionBodyAction, evolutionBodyView } from '../src/evolution-body.js';
import { preparedEvolutionBodyFixture } from '../scripts/helpers/evolution-body-fixture.mjs';
import { strategicAction, strategicView } from '../src/strategic-operations.js';
import { paidGroup } from './helpers/force-fixtures.js';

const siteId = 'marsh';
const quote = { cost: 137, duration: 95, energy: 2, attention: 1 };
const option = extra => ({ id: 'woven-body', name: 'Woven body', description: 'A local arrangement.', dependencies: [], quote, disabledReason: '', installed: false, ...extra });
function fixture() {
  const localControls = {
    lifeBody: { siteId, siteName: 'Marsh home', options: [option()], jobs: [] },
    evolutionBody: null,
    regionalMobility: { available: true, siteId, siteName: 'Marsh home', options: [{ organId: 'feeder', name: 'Feeding tendril', sourceId: siteId, targetId: 'hollow', targetName: 'Primary root', capital: 25, fee: 9, duration: 84, packDuration: 20, travelDuration: 44, installDuration: 20, disabledReason: '' }], jobs: [] },
    strategicOperations: { available: true, siteId, siteName: 'Marsh home', settlement: { sourceId: siteId, population: 240, groupIds: ['group-local'], support: 40, withdrawAt: .35, reason: '' }, withdrawals: [{ sourceId: siteId, targetId: 'hollow' }], selection: { siteId, reserve: 87, retainedCollectors: 1, emergency: true, organs: [{ id: 'feeder', name: 'Feeding tendril', installed: 3, selected: 2 }], rearGuardOptions: [{ id: 'group-local', name: 'Warden', bodies: 2, capital: 80, strength: 12, readiness: .8, selected: true }] } },
  };
  return { state: { selectedSite: siteId }, view: { presentation: { partial: true, selectedDetail: 'current', selectedSite: { id: siteId, owned: true, information: { current: true, status: 'direct' } }, localControls } }, localControls };
}
const decode = value => value.replaceAll('&quot;', '"').replaceAll('&#39;', "'").replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
const payload = (html, action) => JSON.parse(decode(html.match(new RegExp(`data-action="${action}" data-life-payload="([^"]+)"`))[1]));

test('local arrangement and relocation choices remain present with a partial network', () => {
  const { state, view } = fixture(), html = currentLocalBodyControls(state, view);
  assert.deepEqual(payload(html, 'life-body-start'), { id: 'woven-body', siteId });
  assert.match(html, /137 kg from this body/);
  assert.match(html, /data-action="regional-mobility-start"/);
  assert.match(html, /data-source-id="marsh" data-target-id="hollow"/);
  assert.doesNotMatch(html, /Planetary anatomy|Stellar body|global-proof/);
});

test('installed local arrangement preserves native renewal, maneuver and dismantling IDs', () => {
  const { state, view, localControls } = fixture();
  localControls.lifeBody.options = [option({ installed: true, rowId: 'layout-12', renewalNeeded: true, renewalReason: 'Restore the local agreement.', maneuver: { name: 'Brace', description: 'Brace the installed tissue.', cost: 21 }, maneuverReason: '', removeQuote: { ...quote, cost: 48 }, removeReason: '' })];
  const html = currentLocalBodyControls(state, view);
  assert.deepEqual(payload(html, 'life-body-renew'), { id: 'layout-12' });
  assert.deepEqual(payload(html, 'life-body-maneuver'), { id: 'layout-12' });
  assert.deepEqual(payload(html, 'life-body-remove'), { id: 'woven-body', siteId });
  assert.match(html, /data-action="life-body-renew"[^>]+disabled/);
  assert.match(html, /48 kg from this body/);
});

test('withdrawal edits preserve existing draft attributes and settlement uses exact native payload', () => {
  const { state, view } = fixture(), html = currentLocalStrategicControls(state, view);
  assert.match(html, /data-strategic-organ="feeder"/);
  assert.match(html, /option value="2" selected/);
  assert.match(html, /data-strategic-reserve="true" value="87"/);
  assert.match(html, /data-strategic-rearguard="group-local" checked/);
  assert.deepEqual(payload(html, 'strategic-settlement'), { sourceId: siteId, groupIds: ['group-local'], support: 40, withdrawAt: .35 });
  assert.doesNotMatch(html, /data-action="strategic-(cancel|withdrawal|connection)"/);
});

test('strategic controls honor unavailable native quote and omit manifest without a current route', () => {
  const { state, view, localControls } = fixture();
  localControls.strategicOperations.settlement.reason = 'Station a ready local garrison.';
  localControls.strategicOperations.withdrawals = [];
  const html = currentLocalStrategicControls(state, view);
  assert.match(html, /data-action="strategic-settlement"[^>]+disabled/);
  assert.match(html, /Station a ready local garrison/);
  assert.doesNotMatch(html, /data-strategic-(organ|reserve|rearguard)/);
});

test('report, unknown, foreign and mismatched selections cannot render local controls', () => {
  for (const change of [p => { p.selectedDetail = 'report'; }, p => { p.selectedDetail = 'unknown'; }, p => { p.selectedSite.owned = false; }, p => { p.selectedSite.id = 'elsewhere'; }, p => { p.selectedSite.information.current = false; }, p => { p.selectedSite.information.status = 'reported'; }, p => { delete p.localControls; }]) {
    const { state, view } = fixture(); change(view.presentation);
    assert.equal(currentLocalBodyControls(state, view), '');
    assert.equal(currentLocalStrategicControls(state, view), '');
  }
});

test('received renderers do not read raw state or raw models and do not mutate their inputs', () => {
  const { state, view } = fixture(), before = structuredClone(view);
  const guardedState = new Proxy(state, { get(target, key) { assert.equal(key, 'selectedSite'); return target[key]; } });
  const guardedView = new Proxy(view, { get(target, key) { assert.equal(key, 'presentation'); return target[key]; } });
  const body = currentLocalBodyControls(guardedState, guardedView), strategic = currentLocalStrategicControls(guardedState, guardedView);
  assert.ok(body && strategic); assert.deepEqual(view, before);
  view.lifeBody = { options: [option({ name: 'SECRET REMOTE TISSUE' })] };
  view.evolutionBody = { visible: true, sense: { title: 'SECRET' } };
  view.regionalMobility = { options: [{ name: 'SECRET REMOTE ROUTE' }] };
  view.strategicOperations = { selection: { reserve: 999999 } };
  assert.equal(currentLocalBodyControls(state, view), body);
  assert.equal(currentLocalStrategicControls(state, view), strategic);
});

test('received native sensory choice pays the quoted local cost through the unchanged owner', () => {
  const native = preparedEvolutionBodyFixture(), api = { attention: () => 50, usedAttention: () => 0 };
  native.selectedSite = siteId;
  const m = evolutionBodyView(native, api), { state, view, localControls } = fixture();
  localControls.lifeBody = null; localControls.regionalMobility = null; localControls.evolutionBody = m;
  const html = currentLocalBodyControls(state, view), p = payload(html, 'life-evolve-body-start');
  const selected = m.options.find(o => o.id === p.id), site = native.sites.find(t => t.id === siteId), before = site.biomass;
  assert.equal(selected.disabledReason, '');
  const result = evolutionBodyAction(native, 'life-evolve-body-start', p, api);
  assert.equal(result.ok, true, result.message);
  assert.equal(before - site.biomass, selected.quote.cost);
  assert.equal(native.evolutionBody.jobs.at(-1).siteId, siteId);
});

test('local settlement button launches the existing supplied protection operation', () => {
  const native = preparedEvolutionBodyFixture(), api = { attention: () => 50, usedAttention: () => 0 };
  native.selectedSite = siteId; native.campaign.act = 2;
  const site = native.sites.find(t => t.id === siteId); site.population = 240;
  const group = paidGroup(native, 'warden', siteId, { fundingSiteId: siteId, biomass: 5 });
  const { state, view, localControls } = fixture();
  localControls.strategicOperations = strategicView(native, api);
  const html = currentLocalStrategicControls(state, view), p = payload(html, 'strategic-settlement'), before = site.biomass;
  assert.deepEqual(p.groupIds, [group.id]);
  assert.equal(localControls.strategicOperations.settlement.reason, '');
  const result = strategicAction(native, 'strategic-settlement', p, api);
  assert.equal(result.ok, true, result.message);
  assert.equal(before - site.biomass, p.support);
  assert.equal(native.strategicOperations.jobs.at(-1).siteId, siteId);
  assert.equal(native.strategicOperations.jobs.at(-1).kind, 'settlement');
});
