import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createGame, getView, act } from '../src/engine.js';
import { createWaterServiceAgreement } from '../src/governance.js';
import { DOMINION_TERMS } from '../src/dominion.js';
import { knowledgeDominionPanel } from '../src/knowledge-dominion-ui.js';

const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const helpers = {
  escape,
  num: (value, digits = 0) => Number(value).toFixed(digits),
  actionButton: (label, action, id, reason, extra = '', cls = '') => `<button class="${cls}" data-action="${action}" data-id="${escape(id)}" ${extra}${reason ? ` disabled title="${escape(reason)}"` : ''}>${label}</button>`,
};
const terms = { service: 'generous', extraction: 15, autonomy: 'independent' };
const region = { siteId: 'local', name: 'The local city', ...terms, termsAt: 10, occupation: false, consumed: 0, breaches: 0, serviceBreached: false, authorityNote: '', actions: { terms: '', appropriate: 'A supplied local garrison is required.', reconcile: 'There is no prior civic owner to restore here.', consume: 'These rights do not include consumption.' } };
const offer = { id: 'civic-offer-1', siteId: 'local', siteName: 'The local city', requested: { service: 'basic', extraction: 65, autonomy: 'command' }, terms, response: 'counter', status: 'offered', reason: 'The institution requires its own authority.', compensation: 30, duration: 45, acceptReason: '', declineReason: '', information: { current: true } };
const job = { id: 'dominion-2', siteId: 'local', siteName: 'The local city', kind: 'terms', cost: 60, compensation: 30, energy: 1, attention: 1, duration: 45, progress: 12.5, reason: '', cancelReason: '', terms, information: { current: true } };
const projected = (changes = {}) => ({ presentation: { dominion: { terms: DOMINION_TERMS, regions: [structuredClone(region)], offers: [structuredClone(offer)], jobs: [], ...changes } } });
const buttons = html => [...html.matchAll(/<button\b([^>]*)>([^<]*)<\/button>/g)].map(([, attributes, label]) => ({ attributes, label, action: /data-action="([^"]+)"/.exec(attributes)?.[1], id: /data-id="([^"]+)"/.exec(attributes)?.[1], siteId: /data-site="([^"]+)"/.exec(attributes)?.[1], disabled: /\bdisabled\b/.test(attributes) }));

test('received civic panel restores exact native actions, scopes, selected terms and costs', () => {
  const view = projected(), before = structuredClone(view);
  const html = knowledgeDominionPanel({}, view, helpers);
  const controls = buttons(html);
  for (const action of ['dominion-terms', 'dominion-appropriate', 'dominion-reconcile', 'dominion-consume']) {
    const control = controls.find(item => item.action === action);
    assert(control, action); assert.equal(control.siteId, 'local');
  }
  assert.equal(controls.find(item => item.action === 'dominion-accept').id, offer.id);
  assert.equal(controls.find(item => item.action === 'dominion-decline').id, offer.id);
  assert.equal(controls.find(item => item.action === 'dominion-appropriate').disabled, true);
  assert.match(html, /value="generous" selected/);
  assert.match(html, /value="15" selected/);
  assert.match(html, /value="independent" selected/);
  assert.match(html, /60 kg local biomass/);
  assert.match(html, /3 energy and 100 g\/s/);
  assert.match(html, /160 kg local biomass · 120 supplied seconds · 2 energy · 2 attention/);
  assert.match(html, /100 kg goes to the prior civic owner/);
  assert.match(html, /80 kg local biomass · 180 supplied seconds · 5 energy · 2 attention/);
  assert.match(html, /1.2 t of finite ground becomes 80% biomass/);
  assert.match(html, /Explicit confirmation is required/);
  assert.doesNotMatch(html, /data-life-payload|NaN|undefined/);
  assert.deepEqual(view, before);
});

test('unnegotiated defaults are proposals, and a partial draft retains the other displayed terms', () => {
  const view = projected({ regions: [{ ...region, termsAt: null }], offers: [] });
  const draft = { local: { extraction: 35 } }, before = structuredClone(draft);
  const html = knowledgeDominionPanel({}, view, helpers, draft);
  assert.match(html, /No negotiated terms are recorded/);
  assert.doesNotMatch(html, /Current agreed terms/);
  assert.match(html, /value="35" selected/);
  assert.match(html, /value="generous" selected/);
  assert.match(html, /value="independent" selected/);
  assert.deepEqual(draft, before);
});

test('recorded offers and paid work show immutable commitments without remote progress or live availability', () => {
  const view = projected({ regions: [], offers: [{ ...offer, status: 'completed', information: { current: false } }], jobs: [{ ...job, progress: 7654321, reason: 'Private progress 8765432', information: { current: false } }] });
  const html = knowledgeDominionPanel({}, view, helpers);
  assert.match(html, /recorded offer/);
  assert.match(html, /Current progress not received/);
  assert.match(html, /Funded exact terms/);
  assert.match(html, /Funded: 60 kg/);
  assert.doesNotMatch(html, /7654321|8765432|completed/);
  assert(buttons(html).every(button => button.disabled));
});

test('no raw state or raw Dominion view is consulted, and unknown values are not invented as zero', () => {
  const raw = new Proxy({}, { get() { throw new Error('Raw state read'); } });
  const view = projected({ regions: [], offers: [], jobs: [{ ...job, progress: null, compensation: null }] });
  Object.defineProperty(view, 'dominion', { get() { throw new Error('Private live Dominion read'); } });
  assert.match(knowledgeDominionPanel(raw, view, helpers), /Not received/);
  assert.equal(knowledgeDominionPanel(raw, { dominion: { regions: [region] } }, helpers), '');
  assert.equal(knowledgeDominionPanel(raw, projected({ regions: [], offers: [], jobs: [] }), helpers), '');
});

test('private production, garrison requirements and global qualification are never rendered', () => {
  const view = projected();
  Object.assign(view.presentation.dominion, { qualification: { reason: 'Secret world status 987654' } });
  Object.assign(view.presentation.dominion.regions[0], { industry: { total: 987654, player: 876543, civic: 765432 }, garrison: { defense: 654321, required: 543210 }, treasury: 432109 });
  const html = knowledgeDominionPanel({}, view, helpers);
  assert.doesNotMatch(html, /987654|876543|765432|654321|543210|432109|Secret world status/);
  assert.match(html, /Civic production and private stores are not shared/);
});

function nativeFixture() {
  const s = createGame('hollow', { initializeMicrobial: false });
  s.campaign.act = 2; s.selectedSite = 'city';
  const t = s.sites.find(site => site.id === s.selectedSite);
  Object.assign(t, { owned: true, discovered: true, owner: 'cities', biomass: 3000, health: 1 });
  s.campaign.factions.cities.relation = 50;
  assert(createWaterServiceAgreement(s, 'hollow'));
  return { s, t };
}

test('native received render preserves the proposal, accepted paid job and cancellation identities', () => {
  const { s, t } = nativeFixture();
  const proposal = act(s, 'dominion-terms', { siteId: t.id, terms: offer.requested });
  assert.equal(proposal.ok, true, proposal.message);
  const actualOffer = s.dominion.offers[0], opening = t.biomass;
  const render = () => {
    const v = getView(s, { includePlanning: false }), before = structuredClone(s);
    assert(v.presentation.dominion, 'Native getView must supply the received civic contract');
    const html = knowledgeDominionPanel(s, v, helpers);
    assert.deepEqual(s, before);
    return html;
  };
  const accept = buttons(render()).find(button => button.action === 'dominion-accept');
  assert.equal(accept?.id, actualOffer.id); assert.equal(accept.disabled, false);
  const result = act(s, accept.action, { id: accept.id });
  assert.equal(result.ok, true, result.message);
  const actualJob = s.dominion.jobs[0];
  assert.equal(actualJob.offerId, actualOffer.id);
  assert.deepEqual(actualJob.terms, actualOffer.terms);
  assert.equal(opening - t.biomass, actualJob.cost);
  const cancel = buttons(render()).find(button => button.action === 'dominion-cancel');
  assert.equal(cancel?.id, actualJob.id); assert.equal(cancel.disabled, false);
  const cancelled = act(s, cancel.action, { id: cancel.id });
  assert.equal(cancelled.ok, true, cancelled.message);
  assert.equal(s.dominion.jobs.length, 0); assert.equal(t.biomass, opening);
});

test('native destructive buttons still enter the explicit confirmation handler with their exact site', () => {
  const source = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  const start = source.indexOf("if(['dominion-appropriate','dominion-consume'].includes(action))");
  const end = source.indexOf("if(action==='tend')", start);
  assert(start >= 0 && end > start);
  const run = new Function('action', 'target', 'window', 'command', source.slice(start, end));
  const html = knowledgeDominionPanel({}, projected({ regions: [{ ...region, actions: { terms: '', appropriate: '', reconcile: '', consume: '' } }] }), helpers);
  for (const action of ['dominion-appropriate', 'dominion-consume']) {
    const button = buttons(html).find(item => item.action === action), commands = [];
    const target = { dataset: { site: button.siteId } };
    run(action, target, { confirm: () => false }, (...args) => commands.push(args));
    assert.equal(commands.length, 0);
    run(action, target, { confirm: warning => { assert.match(warning, /Break civic consent|Permanently consume/); return true; } }, (...args) => commands.push(args));
    assert.deepEqual(commands, [[action, { siteId: 'local', confirm: true }]]);
  }
});
