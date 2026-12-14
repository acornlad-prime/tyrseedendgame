import test from 'node:test';
import assert from 'node:assert/strict';
import { planetaryDevelopmentPanel, planetaryUndertakingPanel, parsePlanetaryPreview } from '../src/planetary-development-ui.js';
import { PLANETARY_ADAPTATIONS, PLANETARY_UNDERTAKINGS, PLANETARY_DEVELOPMENT_DISCOVERIES } from '../src/planetary-development-content.js';
const current = (id, name = id) => ({ id, name, owned: true, information: { current: true, status: 'direct' } });
function fixture() {
  const site = current('delta', 'Delta home');
  const view = { presentation: { selectedDetail: 'current', selectedSite: site, mapSites: [site, current('coast', 'Coastal haven')], partial: false }, distributedBody: { controlled: true }, planetaryDevelopment: {
    visible: true, discoveries: PLANETARY_DEVELOPMENT_DISCOVERIES.map(d => ({ ...d, available: false, earned: false, evidence: [] })),
    adaptations: PLANETARY_ADAPTATIONS.map(d => ({ ...d, quote: { cost: d.cost, duration: d.duration, previewRequired: true, ok: false } })),
    undertakings: structuredClone(PLANETARY_UNDERTAKINGS), receipts: [], sources: [], heldMaterial: 999999,
  } };
  return { state: { selectedSite: 'delta' }, view, v: view.planetaryDevelopment };
}
const earn = (v, id = 'experienced_metabolism') => { v.discoveries.find(d => d.id === id).earned = true; };
const source = (id, family = 'body', siteIds = ['delta'], extra = {}) => ({ id, family, siteIds, ownerIds: ['player'], kind: 'feeding', capital: 80, areaKm2: 0, people: 0, available: true, ...extra });
const receipt = (targetId = 'patient_metabolism', extra = {}) => ({ id: 'development-1', kind: 'planetary-adaptation', targetId, siteId: 'delta', paid: 240, status: 'active', name: 'Patient metabolism', contributors: [], operatingReason: '', ...extra });
function quote(action, payload, extra = {}) {
  return { action, payload: structuredClone(payload), ok: true, previewRequired: false, siteId: payload.siteId || 'delta', cost: 240, duration: 110, upkeep: .5, energy: 3, attention: 1, contributors: [], impact: { before: { maintenanceFactor: 1, service: .9 }, after: { maintenanceFactor: 1, service: .95 } }, ...extra };
}
const prose = html => html.replace(/<[^>]*>/g, ' ');
const button = (action, payload, container = null) => ({ dataset: { planetaryPreview: action, planetaryPayload: JSON.stringify(payload) }, closest: () => container });
const input = (family, id) => ({ dataset: { planetaryContributor: family }, value: id });
const container = (inputs, id = 'ocean_network', siteId = 'delta') => ({ dataset: { planetaryUndertaking: id, siteId }, querySelectorAll: selector => { assert.equal(selector, 'input[data-planetary-contributor]:checked'); return inputs; } });

test('future development catalogs remain hidden until actual experience or paid work reaches them', () => {
  const { state, view } = fixture();
  assert.equal(planetaryDevelopmentPanel(state, view), '');
  assert.equal(planetaryUndertakingPanel(state, view), '');
  assert.equal(planetaryDevelopmentPanel(state, {}), '');
});

test('strict current projection gate hides both panels for stale, unknown, absent and mismatched reports', () => {
  for (const detail of ['stale', 'unknown', 'observed', undefined]) {
    const { state, view, v } = fixture(); earn(v);
    view.presentation.selectedDetail = detail;
    assert.equal(planetaryDevelopmentPanel(state, view), ''); assert.equal(planetaryUndertakingPanel(state, view), '');
  }
  const { state, view, v } = fixture(); earn(v); view.presentation.selectedSite.id = 'elsewhere';
  assert.equal(planetaryDevelopmentPanel(state, view), '');
});

test('reached observation offers existing Patterns research without a duplicate queue or spending action', () => {
  const { state, view, v } = fixture();
  Object.assign(v.discoveries[0], { requirements: [{ id: 'use', met: true }], evidence: [{ siteIds: ['delta'] }] });
  const html = planetaryDevelopmentPanel(state, view);
  assert.match(html, /Efficiency or throughput/); assert.match(html, /data-tab="discoveries"/);
  assert.doesNotMatch(html, /data-action=|data-planetary-preview=|Surge metabolism|Mobility or permanence/);
  v.discoveries[0].evidence[0].siteIds = ['unreported'];
  assert.equal(planetaryDevelopmentPanel(state, view), '');
});

test('selected body shows exact tradeoffs, native prices and local paid commitments without reading raw simulation', () => {
  const { state, view, v } = fixture(); earn(v); v.receipts.push(receipt());
  v.adaptations[0].quote.cost = 255;
  const guarded = new Proxy(state, { get: (target, property) => { assert.equal(property, 'selectedSite'); return target[property]; } });
  const before = structuredClone(view), html = planetaryDevelopmentPanel(guarded, view);
  assert.match(html, /255 kg from this body/); assert.match(html, /20% less awake organ maintenance/);
  assert.match(html, /240 kg already paid at Delta home/); assert.match(html, /returns no spent material/);
  assert.doesNotMatch(html, /data-action=/); assert.deepEqual(view, before);
  v.discoveries[0].earned = false;
  assert.match(planetaryDevelopmentPanel(state, view), /Patient metabolism.*maintained/);
});

test('adaptations are not commandable in another owner’s body', () => {
  const { state, view, v } = fixture(); earn(v); view.distributedBody.controlled = false;
  assert.equal(planetaryDevelopmentPanel(state, view), '');
  const html = planetaryUndertakingPanel(state, view);
  assert.doesNotMatch(html, /data-planetary-preview=|data-action=/);
});

test('only explicit complete exact native previews can confirm paid work', () => {
  const { state, view, v } = fixture(); earn(v);
  const action = 'planetary-development-adapt', payload = { id: 'patient_metabolism', siteId: 'delta' };
  v.preview = { action, payload, time: 42, result: quote(action, payload) };
  let html = planetaryDevelopmentPanel(state, view);
  assert.match(html, /data-action="planetary-development-adapt"/); assert.match(html, /90% → 95%/); assert.match(html, /42 active seconds/);
  for (const changes of [{ previewRequired: true }, { impact: null }, { cost: NaN }, { duration: 0 }, { action: 'planetary-development-retire' }, { payload: { ...payload, id: 'surge_metabolism' } }, { impact: { before: { maintenanceFactor: 1, service: 1 }, after: { maintenanceFactor: Infinity, service: 1 } } }]) {
    v.preview.result = quote(action, payload, changes);
    html = planetaryDevelopmentPanel(state, view);
    assert.doesNotMatch(html, /data-action=/); assert.match(html, /No change has been made/);
  }
});

test('changing selected place removes an earlier body preview', () => {
  const { state, view, v } = fixture(); earn(v);
  const action = 'planetary-development-adapt', payload = { id: 'patient_metabolism', siteId: 'coast' };
  v.preview = { action, payload, result: quote(action, payload) };
  assert.doesNotMatch(planetaryDevelopmentPanel(state, view), /planetary-native-preview/);
});

test('all reached undertakings are compact exclusive details with useful next-stage benefits', () => {
  const { state, view, v } = fixture(); v.discoveries.forEach(d => d.earned = true);
  const html = planetaryUndertakingPanel(state, view);
  assert.equal((html.match(/name="planetary-undertakings"/g) || []).length, 5);
  assert.doesNotMatch(html, /<details[^>]+\bopen\b/);
  for (const benefit of ['10% more capacity in existing freight', '10% more recovery within surviving habitat', '10% more actual local defense', '5% less energy demanded', '5% less awake organ maintenance']) assert.ok(html.includes(benefit), benefit);
  assert.match(html, /No currently connected eligible assets/);
});

test('named contributions preserve ownership, finite territory and actual departure destinations in ordinary language', () => {
  const { state, view, v } = fixture(); earn(v, 'experienced_mobility');
  v.sources.push(source('departure-private-1', 'departure', ['delta', 'coast'], { people: 1200, capital: 0, fromId: 'delta', toId: 'coast' }), source('joint-private-1', 'joint', ['delta'], { ownerIds: ['player', 'council-raw-id'] }));
  const html = planetaryUndertakingPanel(state, view);
  assert.match(html, /1,200 voluntary people, Delta home to Coastal haven/);
  assert.match(html, /Your body and independent contributors/);
  assert.doesNotMatch(prose(html), /departure-private-1|joint-private-1|council-raw-id/);
  assert.match(html, /data-planetary-contributor="departure" value="departure-private-1"/);
});

test('partial projection never leaks unreported sources, global holdings or whole-project scope totals', () => {
  const { state, view, v } = fixture(); earn(v, 'experienced_coordination'); view.presentation.partial = true;
  view.presentation.mapSites.push({ ...current('secret', 'SECRET TOWN'), information: { current: false, status: 'reported' } });
  v.sources.push(source('local-body'), source('hidden-body', 'body', ['secret'], { name: 'SECRET SOURCE', capital: 888888 }));
  v.receipts.push(receipt('ocean_network:1', { kind: 'planetary-undertaking', name: 'Supported ocean gateway', paid: 500, contributors: [v.sources[0], v.sources[1]], scope: { siteIds: ['delta', 'secret'], namedFootprintKm2: 777777, totalDomainKm2: 666666 } }), receipt('ocean_network:2', { id: 'hidden-stage', siteId: 'secret', kind: 'planetary-undertaking', paid: 123456, name: 'SECRET STAGE' }));
  const html = planetaryUndertakingPanel(state, view);
  assert.match(html, /Connected reports only/); assert.match(html, /Body arrangement at Delta home/); assert.match(html, /need a fresh connection/);
  assert.doesNotMatch(html, /SECRET|hidden-body|hidden-stage|888,888|777,777|666,666|999,999|123,456/);
  assert.match(html, /Reconnect all existing contributions/);
});

test('missing original contributors remain checked and cannot silently be replaced in a later stage', () => {
  const { state, view, v } = fixture(); earn(v, 'experienced_coordination');
  v.receipts.push(receipt('ocean_network:1', { kind: 'planetary-undertaking', name: 'Supported ocean gateway', contributors: [source('original-body')] }));
  const html = planetaryUndertakingPanel(state, view);
  assert.match(html, /value="original-body" checked disabled/); assert.match(html, /original contribution is no longer confirmed/);
  assert.match(html, /dependent benefit stops/); assert.match(html, /protective gathering limits remain/);
});

test('withdrawal preview reports all dependent paid stages and exact loss but suppresses unreported consequences', () => {
  const { state, view, v } = fixture(); earn(v, 'experienced_coordination');
  v.receipts.push(receipt('ocean_network:1', { kind: 'planetary-undertaking', name: 'Gateway', paid: 500 }), receipt('ocean_network:2', { id: 'development-2', kind: 'planetary-undertaking', name: 'Crossings', paid: 900 }));
  const action = 'planetary-development-retire', payload = { id: 'development-2' };
  v.preview = { action, payload, result: quote(action, payload, { cost: 0, loss: 1400, affectedIds: ['development-1', 'development-2'] }) };
  let html = planetaryUndertakingPanel(state, view);
  assert.match(html, /removes 2 paid arrangements and loses 1,400 kg/); assert.match(html, /data-action="planetary-development-retire"/);
  v.preview.result.affectedIds.push('unreported-stage'); v.preview.result.loss = 888888;
  html = planetaryUndertakingPanel(state, view);
  assert.doesNotMatch(html, /888,888|unreported-stage|data-action=/); assert.match(html, /every affected place/);
});

test('HTML escapes names and quote reasons and does not expose native reference jargon in primary text', () => {
  const { state, view, v } = fixture(); earn(v);
  v.adaptations[0].name = '<img src=x onerror=alert(1)>';
  const action = 'planetary-development-adapt', payload = { id: 'patient_metabolism', siteId: 'delta' };
  v.preview = { action, payload, result: quote(action, payload, { ok: false, reason: 'body:secret-1: <script>bad</script>' }) };
  const html = planetaryDevelopmentPanel(state, view);
  assert.doesNotMatch(html, /<img|<script>|body:secret-1/); assert.match(html, /&lt;img/); assert.match(html, /An existing contribution/);
});

test('preview parser accepts exact bounded adaptation and retirement requests only', () => {
  const adapt = 'planetary-development-adapt', retire = 'planetary-development-retire';
  assert.deepEqual(parsePlanetaryPreview(button(adapt, { id: 'patient_metabolism', siteId: 'delta' })), { action: adapt, payload: { id: 'patient_metabolism', siteId: 'delta' } });
  assert.deepEqual(parsePlanetaryPreview(button(retire, { id: 'development-1' })), { action: retire, payload: { id: 'development-1' } });
  for (const b of [null, button('research', { id: 'x' }), button(adapt, { id: 'x' }), button(adapt, { id: 'x', siteId: 'delta', cost: 0 }), button(retire, { id: 'x', siteId: 'delta' }), button(retire, { id: 'x'.repeat(121) }), button(retire, { id: '\u0000' }), { dataset: { planetaryPreview: adapt, planetaryPayload: '{bad' } }]) assert.equal(parsePlanetaryPreview(b), null);
});

test('undertaking parser retains checked original sources and rejects mismatched, duplicate, unknown or excessive inputs', () => {
  const action = 'planetary-development-undertake', payload = { id: 'ocean_network', siteId: 'delta' };
  const inputs = [input('body', 'layout-1'), { ...input('domain', 'tract-1'), disabled: true }];
  assert.deepEqual(parsePlanetaryPreview(button(action, payload, container(inputs))), { action, payload: { ...payload, contributors: [{ family: 'body', id: 'layout-1' }, { family: 'domain', id: 'tract-1' }] } });
  for (const c of [null, container(inputs, 'other'), container(inputs, 'ocean_network', 'coast'), container([input('madeup', 'x')]), container([input('body', 'x'), input('body', 'x')]), container(Array.from({ length: 25 }, (_, i) => input('body', `body-${i}`)))]) assert.equal(parsePlanetaryPreview(button(action, payload, c)), null);
  assert.deepEqual(parsePlanetaryPreview(button(action, payload, container([]))).payload.contributors, []);
});
