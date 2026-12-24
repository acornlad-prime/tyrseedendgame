// The opening screen: the creature, what it feels, and what it can do next.
// Everything else the simulation knows stays one step away, under "Look closer".
import { bodyMoment, originMoment } from './origin-moments.js';
import { formatMass, formatMassRate } from './physical-scale.js';
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const percent = n => Math.max(0, Math.min(100, Math.round((n || 0) * 100)));
const SIZES = [[1e-11, 'too small to see'], [1e-8, 'smaller than dust'], [1e-6, 'a speck of dust'], [1e-4, 'a grain of sand'], [.001, 'a drop of water'], [.005, 'a coin'], [.05, 'a grape'], [.3, 'an apple'], [1.5, 'a loaf of bread'], [6, 'a cat'], [25, 'a dog'], [90, 'a person'], [400, 'a horse'], [Infinity, 'larger than anything that walks here']];
export const bodySize = kg => SIZES.find(([limit]) => (kg || 0) < limit)[1];
/** Two or three meaningful digits, so a cell never reads as "0 kg". */
const mass = kg => (kg || 0) < 1e-17 ? 'nothing' : formatMass(kg || 0, { significantDigits: 3 });

/** What an answer changes, in the terms the player can feel. */
export function choiceEffect(after, now) {
  if (!after || !(now?.intakeKgPerSecond > 0)) return '';
  const ratio = (after.assimilatedKgPerSecond ?? after.intakeKgPerSecond) / Math.max(1e-30, now.foodFlow?.assimilatedKgPerSecond ?? now.intakeKgPerSecond);
  return ratio > 1.08 ? `Feeds you ${ratio >= 1.95 ? `${ratio.toFixed(ratio < 10 ? 1 : 0)}× as fast` : `${Math.round((ratio - 1) * 100)}% faster`}` : ratio < .92 ? `Feeds you ${Math.round((1 - ratio) * 100)}% slower` : '';
}
function card(c, food, rates) {
  const short = c.costKg > 0 && food + 1e-30 < c.costKg, blocked = c.reason && !short, effect = choiceEffect(c.after, rates);
  const price = [c.costKg > 0 ? `${mass(c.costKg)} food` : '', c.duration ? `${c.duration} s` : ''].filter(Boolean).join(' · ');
  return `<button type="button" class="living-choice${c.current ? ' is-current' : c.advised ? ' is-advised' : ''}"${c.current ? ' aria-pressed="true"' : ''} data-key="living-choice-${esc(c.action)}-${esc(c.payload?.id || '')}" data-action="${esc(c.action)}" data-life-payload="${esc(JSON.stringify(c.payload))}"${c.reason ? ' disabled' : ''}><strong>${esc(c.label)}${c.current ? ' <em>now</em>' : ''}</strong><span>${esc(c.text)}</span>${effect ? `<span class="living-effect">${esc(effect)}</span>` : ''}${price ? `<small>${esc(price)}</small>` : ''}${short ? `<span class="living-saving"><i style="width:${percent(food / c.costKg)}%"></i><b>${esc(mass(food))} of ${esc(mass(c.costKg))}</b></span>` : blocked ? `<small class="living-blocked">${esc(/free attention/i.test(c.reason) ? 'You can only do one thing at a time.' : c.reason)}</small>` : ''}</button>`;
}
/** Growth always has a visible finish line, even when the choices are about something else. */
function nextStep(v) {
  const next = v.options?.[0]; if (v.job || !next || v.stage === 'frozen' || !v.surveyed || v.stage === 'cell') return '';
  const rows = [['Food', v.storedFoodKg, next.cost]];
  if (next.support) rows.push(['Body', next.support.have, next.support.need]);
  if (rows.every(([, have, need]) => have >= need)) return '';
  return `<div class="living-next"><span>Next: ${esc({ habitat: 'spread', tissue: 'thicken', emerge: 'take shape' }[next.id] || next.name)}</span>${rows.map(([label, have, need]) => `<span class="living-bar"><em>${label}</em><i><b style="width:${percent(have / need)}%"></b></i><em>${have >= need ? 'enough' : `${percent(have / need)}%`}</em></span>`).join('')}</div>`;
}
export function livingStage(state, view, { grown = false } = {}) {
  const v = view?.microbialOrigin, moment = grown ? bodyMoment(state, view) : originMoment(v);
  if (!v || v.legacy || !moment) return '';
  const site = state.sites.find(s => s.id === v.siteId), food = site?.biomass || 0;
  const rate = grown ? view.siteRates?.[v.siteId]?.biomassRate ?? view.biomassRate ?? 0 : v.rates?.biomassRate || 0;
  const body = grown ? 4 + Object.values(site?.organs || {}).reduce((a, n) => a + n * 12, 0) : v.bodyMassKg;
  const frozen = v.stage === 'frozen', flow = grown && view.localHabitat?.siteId === site?.id ? view.localHabitat.flow : null;
  const canPulse = !frozen && !(grown && site?.organs?.feeder), feedReason = grown ? '' : v.feedReason;
  const size = bodySize(body), facts = [[/^(a|an) /.test(size) ? 'You are the size of' : 'You are', size, grown ? '' : frozen ? '' : mass(body)], ...(frozen ? [] : [['Stored food', mass(food), `${rate < 0 ? '−' : '+'}${formatMassRate(Math.abs(rate), { significantDigits: 3 })}`]]), ...(flow?.gutCapacityKg ? [['In your gut', mass(flow.heldKg), `${flow.heldKg > flow.gutCapacityKg * 1.2 ? 'stretched past' : 'holds'} ${mass(flow.gutCapacityKg)}`]] : [])];
  const status = moment.remaining > 0 ? `<div class="living-progress"><i style="width:${percent(moment.progress)}%"></i><span>${Math.ceil(moment.remaining)} s</span></div>` : moment.progress != null ? `<div class="living-progress"><i style="width:${percent(moment.progress)}%"></i></div>` : '';
  return `<section class="living-stage${grown ? ' is-grown' : ''}" data-key="living-stage" data-moment="${esc(moment.id)}" aria-label="Your body"><h1 class="sr-only">${grown ? 'Your body beneath the ice' : 'A life beneath the ice.'}</h1><div class="living-scene" data-static-key="living-scene" data-key="living-scene"><canvas data-origin-scene role="img" aria-label="Your living body, feeding"></canvas></div>
  <dl class="living-facts" data-key="living-facts">${facts.map(([k, a, b]) => `<div><dt>${esc(k)}</dt><dd>${esc(a)}${b ? `<small${/^−/.test(b) ? ' class="is-loss"' : ''}>${esc(b)}</small>` : ''}</dd></div>`).join('')}</dl>
  <div class="living-voice" data-key="living-voice"><h2>${esc(moment.title)}</h2><p>${esc(moment.text)}</p>${status}${moment.alert ? `<p class="living-alert">${esc(moment.alert)}</p>` : ''}${grown ? '' : nextStep(v)}</div>
  <div class="living-choices" data-key="living-choices">${moment.choices.map(c => card(c, food, v.rates)).join('')}${canPulse ? `<button type="button" class="living-feed" data-key="living-feed" data-action="feed" aria-disabled="${feedReason ? 'true' : 'false'}"><strong>Gulp</strong><small>${feedReason && !/settling/.test(feedReason) ? esc(feedReason) : 'Touch the water, or press F'}</small></button>` : ''}</div></section>`;
}
