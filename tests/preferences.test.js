import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_PREFERENCES, PREFERENCES_KEY, createPreferences, createFeedback, normalizePreferences } from '../src/preferences.js';
import { preferencesMarkup, bindPreferenceControls, createModalFocus } from '../src/preferences-ui.js';

class Events {
  constructor() { this.listeners = new Map(); }
  addEventListener(type, listener) { if (!this.listeners.has(type)) this.listeners.set(type, new Set()); this.listeners.get(type).add(listener); }
  removeEventListener(type, listener) { this.listeners.get(type)?.delete(listener); }
  emit(type, event = {}) { event.type = type; for (const listener of [...(this.listeners.get(type) ?? [])]) listener(event); }
}
class Element {
  constructor(tag = 'div', doc) {
    this.tagName = tag.toUpperCase(); this.ownerDocument = doc; this.attributes = new Map();
    this.children = []; this.parent = null; this.disabled = false; this.isConnected = true;
    this.hidden = false; this.inert = false; this.id = ''; this.dataset = {}; this.type = ''; this.name = ''; this.form = null; this.value = ''; this.checked = false;
    this.textContent = ''; this.visible = true;
  }
  setAttribute(key, value) { this.attributes.set(key, String(value)); if (key === 'id') this.id = String(value); }
  getAttribute(key) { return this.attributes.get(key) ?? null; }
  removeAttribute(key) { this.attributes.delete(key); }
  appendChild(node) { this.children.push(node); node.parent = this; return node; }
  remove() { this.isConnected = false; if (this.parent) this.parent.children = this.parent.children.filter(child => child !== this); }
  contains(element) { return element === this || this.children.some(child => child.contains(element)); }
  focus() { this.ownerDocument.activeElement = this; }
  getClientRects() { return this.visible ? [{}] : []; }
  matches(selector) {
    if (selector === ':disabled') return this.disabled;
    if (selector === '[data-preference]') return !!this.dataset.preference;
    if (selector === '[data-feedback-test]') return this.attributes.has('data-feedback-test');
    if (selector.includes('[hidden]')) return this.hidden || this.inert || this.getAttribute('aria-hidden') === 'true';
    if (selector.startsWith('input,textarea,select')) return ['INPUT', 'TEXTAREA', 'SELECT'].includes(this.tagName) || this.getAttribute('contenteditable') === 'true';
    return false;
  }
  closest(selector) { return this.matches(selector) ? this : this.parent?.closest(selector) ?? null; }
  querySelectorAll(selector) {
    const descendants = this.children.flatMap(child => [child, ...child.querySelectorAll('*')]);
    if (selector === '*') return descendants;
    if (selector.startsWith('button:not')) return descendants.filter(element => ['BUTTON', 'INPUT', 'SELECT', 'TEXTAREA', 'A'].includes(element.tagName) || element.attributes.has('tabindex'));
    return descendants.filter(element => element.matches(selector));
  }
  querySelector(selector) { return selector.startsWith('#') ? this.querySelectorAll('*').find(element => element.id === selector.slice(1)) ?? null : this.querySelectorAll(selector)[0] ?? null; }
}
class Document extends Events {
  constructor() { super(); this.hidden = false; this.documentElement = new Element('html', this); this.body = new Element('body', this); this.documentElement.appendChild(this.body); this.activeElement = this.body; }
  createElement(tag) { return new Element(tag, this); }
  getElementById(id) { return this.body.querySelectorAll('*').find(element => element.id === id) ?? null; }
  querySelectorAll(selector) {
    const nodes = this.body.querySelectorAll('*');
    if (selector === '[aria-modal="true"]') return nodes.filter(node => node.getAttribute('aria-modal') === 'true');
    if (selector === '[data-preference]') return nodes.filter(node => node.dataset.preference);
    if (selector.startsWith('[data-')) return nodes.filter(node => node.attributes.has(selector.slice(1, -1)));
    return this.body.querySelectorAll(selector);
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] ?? null; }
}
function storage(initial = {}) {
  const values = new Map(Object.entries(initial)), writes = [];
  return { values, writes, getItem: key => values.get(key) ?? null, setItem(key, value) { writes.push([key, value]); values.set(key, value); } };
}
function clock() {
  let time = 0, id = 0; const pending = new Map();
  return {
    now: () => time,
    setTimeout(fn, ms) { pending.set(++id, { at: time + ms, fn }); return id; },
    clearTimeout: id => pending.delete(id),
    get pending() { return pending.size; },
    stall(ms) { time += ms; },
    advance(ms) {
      const target = time + ms;
      while (true) {
        const due = [...pending].filter(([, task]) => task.at <= target).sort((a, b) => a[1].at - b[1].at)[0];
        if (!due) break;
        pending.delete(due[0]); time = Math.max(time, due[1].at); due[1].fn();
      }
      time = target;
    },
  };
}
function fakeAudio() {
  const instances = [];
  class AudioContext extends Events {
    constructor() { super(); instances.push(this); this.state = 'suspended'; this.currentTime = 1; this.destination = {}; this.oscillators = []; this.gains = []; this.resumes = 0; }
    resume() { this.resumes++; this.state = 'running'; this.emit('statechange'); return Promise.resolve(); }
    suspend() { this.state = 'suspended'; this.emit('statechange'); return Promise.resolve(); }
    close() { this.state = 'closed'; this.emit('statechange'); return Promise.resolve(); }
    createOscillator() {
      const oscillator = { frequency: { values: [], setValueAtTime(value, at) { this.values.push([value, at]); } }, starts: [], stops: [], connect() {}, disconnect() { this.disconnected = true; }, start(at) { this.starts.push(at); }, stop(at) { this.stops.push(at); } };
      this.oscillators.push(oscillator); return oscillator;
    }
    createGain() {
      const gain = { gain: { values: [], setValueAtTime(value, at) { this.values.push([value, at]); }, exponentialRampToValueAtTime(value, at) { this.values.push([value, at]); } }, connect() {}, disconnect() { this.disconnected = true; } };
      this.gains.push(gain); return gain;
    }
  }
  return { AudioContext, instances };
}
function fixture(initial = {}) {
  const document = new Document(), store = storage(), timer = clock(), audio = fakeAudio();
  const preferences = createPreferences({ storage: store, document });
  preferences.set(initial);
  const feedback = createFeedback(preferences, { document, ...timer, AudioContext: audio.AudioContext });
  return { document, store, timer, audio, preferences, feedback, live: document.body.children.at(-1) };
}
const gesture = (type = 'click') => ({ type, isTrusted: true });
const event = (key, options = {}) => ({ key, defaultPrevented: false, stopped: false, preventDefault() { this.defaultPrevented = true; }, stopPropagation() { this.stopped = true; }, ...options });
const settle = async () => { for (let i = 0; i < 6; i++) await Promise.resolve(); };

test('defaults are silent and presentation persistence never reads or changes the game-save key', () => {
  const gameSave = '{"version":9,"life":"old imported life"}', store = storage({ 'the-long-hunger:v1': gameSave });
  const document = new Document(), preferences = createPreferences({ storage: store, document });
  assert.deepEqual(preferences.get(), DEFAULT_PREFERENCES);
  preferences.set({ largeText: true, sound: true, volume: 0.6 });
  assert.equal(store.values.get('the-long-hunger:v1'), gameSave);
  assert.deepEqual(store.writes.map(([key]) => key), [PREFERENCES_KEY]);
  const restored = createPreferences({ storage: store, document });
  assert.equal(restored.get().largeText, true); assert.equal(restored.get().sound, true);
  assert.equal(document.documentElement.getAttribute('data-text-size'), 'large');
  const detached = restored.get(); detached.sound = false; assert.equal(restored.get().sound, true);
});

test('malformed and future-version preferences safely default; invalid types cannot poison current settings', () => {
  for (const saved of ['{broken', 'null', '[]', '{"version":99,"sound":true}', '{"version":1,"sound":"true","volume":"loud"}']) {
    const preferences = createPreferences({ storage: storage({ [PREFERENCES_KEY]: saved }) });
    assert.deepEqual(preferences.get(), DEFAULT_PREFERENCES);
  }
  assert.equal(normalizePreferences({ volume: Infinity }).volume, 0.35);
  assert.equal(normalizePreferences({ volume: -10 }).volume, 0);
  assert.equal(normalizePreferences({ volume: 20 }).volume, 1);
  const p = createPreferences({ storage: storage() });
  p.set({ sound: true }); p.set({ sound: 'no', unknown: true, reducedMotion: 'sometimes' });
  assert.equal(p.get().sound, true); assert.equal(p.get().reducedMotion, 'system'); assert.equal('unknown' in p.get(), false);
});

test('blocked storage and quota failure keep preferences usable for this visit', () => {
  const throwingWindow = { get localStorage() { throw new Error('denied'); } };
  const p = createPreferences({ window: throwingWindow });
  assert.equal(p.storageAvailable, false); assert.doesNotThrow(() => p.set({ largeText: true })); assert.equal(p.get().largeText, true);
  const store = storage(); store.setItem = () => { throw new Error('quota'); };
  const q = createPreferences({ storage: store });
  q.set({ highContrast: true }); assert.equal(q.storageAvailable, false); assert.equal(q.get().highContrast, true);
});

test('motion follows changing OS preferences, supports both overrides, and cleans up listeners', () => {
  const media = new Events(); media.matches = true;
  const document = new Document();
  const p = createPreferences({ storage: storage(), document, window: { matchMedia: () => media } });
  assert.equal(p.reducedMotion, true); assert.equal(document.documentElement.getAttribute('data-motion'), 'reduce');
  p.set({ reducedMotion: 'off' }); assert.equal(p.reducedMotion, false);
  media.matches = false; media.emit('change'); p.set({ reducedMotion: 'on' }); assert.equal(p.reducedMotion, true);
  p.set({ reducedMotion: 'system' }); assert.equal(p.reducedMotion, false);
  media.matches = true; media.emit('change'); assert.equal(p.reducedMotion, true);
  p.destroy(); assert.equal(media.listeners.get('change').size, 0);
});

test('saved sound consent never constructs audio until a trusted, visible gesture', async () => {
  const f = fixture({ sound: true });
  assert.equal(f.audio.instances.length, 0); assert.equal(f.feedback.cue('completion'), false);
  for (const input of [undefined, { type: 'click', isTrusted: false }, gesture('load'), { ...gesture('keydown'), repeat: true }]) assert.equal(await f.feedback.unlock(input), false);
  f.document.hidden = true; assert.equal(await f.feedback.unlock(gesture()), false);
  assert.equal(f.audio.instances.length, 0);
  f.document.hidden = false; assert.equal(await f.feedback.unlock(gesture()), true);
  assert.equal(f.audio.instances.length, 1); assert.equal(f.feedback.audioState, 'ready');
  assert.equal(f.audio.instances[0].oscillators.length, 0, 'unlock does not autoplay a preview or ambience');
  f.feedback.destroy(); assert.equal(f.audio.instances[0].state, 'closed');
});

test('completion, warning and decision use distinct bounded synthetic cues, with wall-time throttling', async () => {
  const f = fixture({ sound: true }); await f.feedback.unlock(gesture());
  const audio = f.audio.instances[0];
  assert.equal(f.feedback.cue('completion', { id: 'build-1' }), true);
  assert.deepEqual(audio.oscillators.map(node => node.frequency.values[0][0]), [392, 587.33]);
  for (let i = 0; i < 100; i++) assert.equal(f.feedback.cue('completion', { id: `10x-${i}` }), false);
  f.timer.advance(600); assert.equal(f.feedback.cue('warning', { id: 'warning-1' }), true);
  assert.deepEqual(audio.oscillators.slice(2).map(node => node.frequency.values[0][0]), [220, 164.81]);
  assert.equal(audio.oscillators[2].type, 'triangle');
  f.timer.advance(600); assert.equal(f.feedback.cue('decision', { id: 'decision-1' }), true);
  assert.equal(audio.oscillators.length, 7);
  for (const node of audio.oscillators) assert.ok(node.stops[0] - node.starts[0] <= 0.14);
  f.timer.advance(1000); assert.equal(f.feedback.cue('completion', { id: 'build-1' }), false, 'a repeated event does not sound again');
  assert.equal(f.feedback.cue('completion', { id: 'build-2' }), true);
  assert.equal(f.feedback.cue('unknown'), false);
  f.feedback.destroy();
});

test('hidden tabs stop existing notes, drop new cues and announcements, and never replay on return', async () => {
  const f = fixture({ sound: true }); await f.feedback.unlock(gesture());
  f.feedback.cue('completion', { message: 'The feeder is complete.' });
  const audio = f.audio.instances[0];
  f.document.hidden = true; f.document.emit('visibilitychange');
  assert.equal(audio.state, 'suspended'); assert.ok(audio.oscillators.every(node => node.stops.includes(undefined)));
  assert.equal(f.feedback.cue('warning', { message: 'A hidden warning.' }), false);
  assert.equal(f.feedback.announce('Hidden update.'), false);
  f.timer.advance(10000); assert.equal(f.live.textContent, '');
  f.document.hidden = false; f.document.emit('visibilitychange');
  assert.equal(audio.state, 'suspended'); assert.equal(audio.resumes, 1);
  await f.feedback.unlock(gesture()); assert.equal(audio.resumes, 2);
  assert.equal(audio.oscillators.length, 2, 'there is no backlog of sound');
  f.preferences.set({ sound: false }); assert.equal(audio.state, 'suspended');
  assert.equal(f.feedback.cue('decision'), false); f.feedback.destroy();
});

test('muting while unlock is pending cannot restart audio; zero volume stays silent', async () => {
  const f = fixture({ sound: true }); await f.feedback.unlock(gesture());
  const audio = f.audio.instances[0]; f.preferences.set({ sound: false }); f.preferences.set({ sound: true });
  let resume;
  audio.resume = () => new Promise(resolve => { resume = () => { audio.state = 'running'; resolve(); }; });
  const unlocking = f.feedback.unlock(gesture());
  f.preferences.set({ sound: false }); resume();
  assert.equal(await unlocking, false); assert.equal(audio.state, 'suspended');
  f.preferences.set({ sound: true, volume: 0 });
  assert.equal(f.feedback.cue('completion'), false); f.feedback.destroy();
});

test('missing audio support and rejected resume remain optional, without unhandled rejection', async () => {
  const preferences = createPreferences({ storage: storage() }); preferences.set({ sound: true });
  const missing = createFeedback(preferences, { AudioContext: null });
  assert.equal(await missing.unlock(gesture()), false); assert.equal(missing.audioState, 'unavailable'); missing.destroy();
  class BrokenAudio { constructor() { this.state = 'suspended'; } resume() { return Promise.reject(new Error('autoplay blocked')); } }
  const broken = createFeedback(preferences, { AudioContext: BrokenAudio });
  assert.equal(await broken.unlock(gesture()), false); assert.equal(broken.cue('completion'), false); broken.destroy();
});

test('polite announcements coalesce bursts into the latest message and bound duplicate history', () => {
  const f = fixture();
  assert.equal(f.feedback.announce('One finished.', { id: 'one' }), true);
  f.timer.advance(30); assert.equal(f.live.textContent, 'One finished.');
  assert.equal(f.feedback.announce('One finished.', { id: 'one' }), false);
  for (let i = 0; i < 100; i++) f.feedback.announce(`Growth ${i} finished.`, { id: `growth-${i}` });
  f.timer.advance(1769); assert.equal(f.live.textContent, 'One finished.');
  f.timer.advance(31); assert.equal(f.live.textContent, '100 updates. Latest: Growth 99 finished.');
  assert.equal(f.timer.pending, 0);
  assert.equal(f.live.getAttribute('aria-live'), 'polite'); assert.equal(f.live.getAttribute('aria-atomic'), 'true');
  f.feedback.destroy(); assert.equal(f.live.isConnected, false);
});

test('disabling announcements cancels queued writes without muting audio preference', () => {
  const f = fixture({ sound: true });
  f.feedback.announce('First.'); f.feedback.announce('Second.');
  f.preferences.set({ announcements: false }); f.timer.advance(3000);
  assert.equal(f.live.textContent, ''); assert.equal(f.timer.pending, 0); assert.equal(f.preferences.get().sound, true);
  assert.equal(f.feedback.announce('Third.'), false); f.feedback.destroy();
});

test('settings markup uses labelled native controls, keyboard guidance and safe normalized values', () => {
  const markup = preferencesMarkup({ sound: true, reducedMotion: 'off', largeText: true, volume: 0.5 });
  for (const name of ['sound', 'volume', 'motion', 'text', 'contrast', 'announcements']) {
    assert.match(markup, new RegExp(`for="preference-${name}"`)); assert.match(markup, new RegExp(`id="preference-${name}"`));
  }
  assert.match(markup, /<fieldset/); assert.match(markup, /<legend>/); assert.match(markup, /Screen reader updates/);
  assert.match(markup, /value="off" selected/); assert.match(markup, /Keyboard: Tab/);
  assert.doesNotMatch(preferencesMarkup({ reducedMotion: '<script>bad()</script>', volume: '" oninput="bad()' }), /<script>|oninput=/);
});

function dialogFixture() {
  const document = new Document();
  const app = document.body.appendChild(document.createElement('main')); app.id = 'app';
  const opener = app.appendChild(document.createElement('button')); opener.id = 'open-settings'; opener.focus();
  const dialog = document.body.appendChild(document.createElement('section')); dialog.setAttribute('aria-modal', 'true');
  const first = dialog.appendChild(document.createElement('button')); first.id = 'first';
  const last = dialog.appendChild(document.createElement('input')); last.id = 'last';
  return { document, app, opener, dialog, first, last };
}

test('modal focus wraps in both directions, traps outside focus and restores the original opener', () => {
  const f = dialogFixture(); let closes = 0;
  const trap = createModalFocus({ document: f.document, background: f.app });
  trap.sync(f.dialog, { onClose: () => closes++ });
  assert.equal(f.document.activeElement, f.first); assert.equal(f.app.inert, true); assert.equal(f.app.getAttribute('aria-hidden'), 'true');
  const back = event('Tab', { shiftKey: true }); f.document.emit('keydown', back);
  assert.equal(back.defaultPrevented, true); assert.equal(f.document.activeElement, f.last);
  const forward = event('Tab'); f.document.emit('keydown', forward); assert.equal(f.document.activeElement, f.first);
  f.opener.focus(); f.document.emit('focusin', { target: f.opener }); assert.equal(f.document.activeElement, f.first);
  f.last.focus(); trap.sync(f.dialog, { onClose: () => closes++ }); assert.equal(f.document.activeElement, f.last, 'ordinary rerenders do not steal focus');
  const escape = event('Escape'); f.document.emit('keydown', escape); assert.equal(closes, 1); assert.equal(escape.stopped, true);
  trap.release(); assert.equal(f.document.activeElement, f.opener); assert.equal(f.app.inert, false); assert.equal(f.app.getAttribute('aria-hidden'), null);
  assert.equal(f.dialog.getAttribute('tabindex'), null); trap.destroy();
});

test('modal replacement keeps the opener; mandatory dialogs consume Escape without dismissing', () => {
  const f = dialogFixture();
  const trap = createModalFocus({ document: f.document, background: f.app }); trap.sync(f.dialog);
  f.last.focus();
  const replacement = f.document.body.appendChild(f.document.createElement('section'));
  const sameInput = replacement.appendChild(f.document.createElement('input')); sameInput.id = 'last';
  f.dialog.remove(); trap.sync(replacement); assert.equal(f.document.activeElement, sameInput);
  const escape = event('Escape'); f.document.emit('keydown', escape); assert.equal(escape.defaultPrevented, true); assert.equal(f.app.inert, true);
  trap.sync(null); assert.equal(f.document.activeElement, f.opener); trap.destroy();
});

test('the selected birthplace radio is the sole group Tab stop, including after arrow-key selection changes', () => {
  const f = dialogFixture(); f.first.remove(); f.last.remove();
  const radios = ['Hollow', 'Quarry', 'Marsh'].map(name => {
    const radio = f.dialog.appendChild(f.document.createElement('input'));
    radio.type = 'radio'; radio.name = 'origin'; radio.value = name; return radio;
  });
  radios[1].checked = true;
  const start = f.dialog.appendChild(f.document.createElement('button'));
  const trap = createModalFocus({ document: f.document, background: f.app }); trap.sync(f.dialog);
  assert.equal(f.document.activeElement, radios[1], 'opening a modal focuses the non-first checked radio');
  const back = event('Tab', { shiftKey: true }); f.document.emit('keydown', back);
  assert.equal(back.defaultPrevented, true); assert.equal(f.document.activeElement, start);
  f.document.emit('keydown', event('Tab')); assert.equal(f.document.activeElement, radios[1], 'wrapping returns to Quarry, not unchecked Hollow');
  radios[1].checked = false; radios[2].checked = true; radios[2].focus();
  f.document.emit('keydown', event('Tab', { shiftKey: true })); assert.equal(f.document.activeElement, start);
  f.document.emit('keydown', event('Tab')); assert.equal(f.document.activeElement, radios[2], 'arrow-key selection is not cached');
  trap.destroy();
});

test('same-name radio groups remain independent by form owner and fall back to their first enabled radio', () => {
  const f = dialogFixture(); f.first.remove(); f.last.remove();
  const formA = f.document.createElement('form'), formB = f.document.createElement('form');
  const radio = (form, checked = false, disabled = false) => {
    const input = f.dialog.appendChild(f.document.createElement('input'));
    input.type = 'radio'; input.name = 'same-name'; input.form = form; input.checked = checked; input.disabled = disabled;
    return input;
  };
  const a1 = radio(formA), a2 = radio(formA, true);
  const b1 = radio(formB), b2 = radio(formB, true);
  const trap = createModalFocus({ document: f.document, background: f.app }); trap.sync(f.dialog);
  assert.equal(f.document.activeElement, a2);
  f.document.emit('keydown', event('Tab', { shiftKey: true })); assert.equal(f.document.activeElement, b2, 'the second form contributes its own checked Tab stop');
  f.document.emit('keydown', event('Tab')); assert.equal(f.document.activeElement, a2);
  a2.disabled = true; a1.focus(); b2.checked = false;
  f.document.emit('keydown', event('Tab', { shiftKey: true })); assert.equal(f.document.activeElement, b1, 'an unchecked group uses its first enabled radio');
  f.document.emit('keydown', event('Tab')); assert.equal(f.document.activeElement, a1, 'a disabled checked radio cannot hide its enabled peers');
  trap.destroy();
});

test('focus skips hidden, disabled and negative-tabindex controls; empty dialogs remain keyboard-contained', () => {
  const f = dialogFixture(); f.first.disabled = true; f.last.setAttribute('tabindex', '-1');
  const invisible = f.dialog.appendChild(f.document.createElement('button')); invisible.visible = false;
  const trap = createModalFocus({ document: f.document, background: f.app }); trap.sync(f.dialog);
  assert.equal(f.document.activeElement, f.dialog);
  const tab = event('Tab'); f.document.emit('keydown', tab); assert.equal(tab.defaultPrevented, true); assert.equal(f.document.activeElement, f.dialog);
  trap.destroy(); assert.equal(f.document.activeElement, f.opener);
});

test('focus restoration preserves existing background restrictions and uses a replacement opener fallback', () => {
  const f = dialogFixture(); f.app.inert = true; f.app.setAttribute('aria-hidden', 'already-hidden');
  const fallback = f.document.body.appendChild(f.document.createElement('button'));
  const trap = createModalFocus({ document: f.document, background: f.app, returnFocus: () => fallback }); trap.sync(f.dialog);
  f.opener.isConnected = false; trap.release();
  assert.equal(f.document.activeElement, fallback); assert.equal(f.app.inert, true); assert.equal(f.app.getAttribute('aria-hidden'), 'already-hidden');
  trap.destroy();
});

test('keyboard-opened settings return to a usable fallback rather than the unfocusable page body', () => {
  const f = dialogFixture(); f.document.activeElement = f.document.body;
  const trap = createModalFocus({ document: f.document, background: [f.app, f.app], returnFocus: () => f.opener });
  trap.sync(f.dialog); trap.release();
  assert.equal(f.document.activeElement, f.opener); assert.equal(f.app.inert, false);
  trap.destroy();
});

test('delegated controls survive replacements, apply native values and keep keyboard shortcut out of editing', async () => {
  const f = fixture();
  function control(key, type, value) {
    const node = f.document.body.appendChild(f.document.createElement(type === 'select' ? 'select' : 'input'));
    node.dataset.preference = key; node.type = type; node.value = value; return node;
  }
  const sound = control('sound', 'checkbox'); const volume = control('volume', 'range', '35'); const motion = control('reducedMotion', 'select', 'system');
  const audioStatus = f.document.body.appendChild(f.document.createElement('p')); audioStatus.setAttribute('data-preference-audio', '');
  const storageStatus = f.document.body.appendChild(f.document.createElement('p')); storageStatus.setAttribute('data-preference-storage', '');
  const preview = f.document.body.appendChild(f.document.createElement('button')); preview.setAttribute('data-feedback-test', '');
  let changes = 0, opens = 0;
  const cleanup = bindPreferenceControls({ preferences: f.preferences, feedback: f.feedback, document: f.document, onChange: () => changes++, onOpenSettings: () => opens++ });
  assert.equal(preview.disabled, true);
  sound.checked = true; f.document.emit('change', { ...gesture('change'), target: sound }); await settle();
  assert.equal(f.preferences.get().sound, true); assert.equal(f.audio.instances.length, 1); assert.equal(preview.disabled, false); assert.match(audioStatus.textContent, /ready/);
  volume.value = '55'; f.document.emit('change', { ...gesture('change'), target: volume }); await settle(); assert.equal(f.preferences.get().volume, 0.55);
  motion.value = 'on'; f.document.emit('change', { ...gesture('change'), target: motion }); await settle(); assert.equal(f.preferences.reducedMotion, true);
  assert.equal(changes, 3);
  const shortcut = event(',', { target: f.document.body }); f.document.emit('keydown', shortcut); assert.equal(opens, 1); assert.equal(shortcut.defaultPrevented, true);
  f.document.emit('keydown', event(',', { target: volume })); assert.equal(opens, 1);
  const modal = f.document.body.appendChild(f.document.createElement('section')); modal.setAttribute('aria-modal', 'true');
  f.document.emit('keydown', event(',', { target: f.document.body })); assert.equal(opens, 1); modal.remove();
  f.store.setItem = () => { throw new Error('quota'); }; f.preferences.set({ highContrast: true }); assert.match(storageStatus.textContent, /last for this visit/);
  cleanup(); f.document.emit('keydown', event(',', { target: f.document.body })); assert.equal(opens, 1); f.feedback.destroy();
});

const livingWorld = (overrides = {}) => ({
  paused: false, cores: 1, hearts: 0, transferRate: 0, industrialRate: 0,
  daughters: [], stellarHearts: 0, offworldHomes: 0, arkInTransit: false, ...overrides,
});
const frequencies = nodes => nodes.map(node => node.frequency.values[0][0]);
const activeVoices = audio => audio.oscillators.filter(node => !node.disconnected);

test('v1 cue consent migrates without enabling ambience; v2 persists its independent choice', () => {
  const store = storage({ [PREFERENCES_KEY]: JSON.stringify({ version: 1, sound: true, ambience: true, volume: 0.6, highContrast: true }) });
  const p = createPreferences({ storage: store });
  assert.equal(p.get().sound, true); assert.equal(p.get().ambience, false);
  assert.equal(p.get().volume, 0.6); assert.equal(p.get().highContrast, true);
  assert.equal(store.writes.length, 0, 'migration never writes on load');
  p.set({ ambience: true, sound: false });
  assert.equal(JSON.parse(store.values.get(PREFERENCES_KEY)).version, 2);
  const restored = createPreferences({ storage: store });
  assert.equal(restored.get().ambience, true); assert.equal(restored.get().sound, false);
  restored.set({ ambience: 'yes' }); assert.equal(restored.get().ambience, true);
  assert.equal(normalizePreferences({ ambience: 1 }).ambience, false);
});

test('soundscape has its own silent default and saved opt-in still requires a trusted gesture', async () => {
  const f = fixture({ sound: true }); f.feedback.setWorld(livingWorld());
  await f.feedback.unlock(gesture()); f.timer.advance(30000);
  assert.equal(f.audio.instances[0].oscillators.length, 0, 'cue consent never starts an accompaniment');
  assert.equal(f.timer.pending, 0); f.feedback.destroy();
  const g = fixture({ ambience: true }); g.feedback.setWorld(livingWorld());
  g.timer.advance(30000); assert.equal(g.audio.instances.length, 0);
  assert.equal(await g.feedback.unlock({ ...gesture(), isTrusted: false }), false);
  assert.equal(await g.feedback.unlock(gesture('load')), false);
  assert.equal(g.timer.pending, 0);
  assert.equal(await g.feedback.unlock(gesture()), true);
  assert.equal(g.feedback.cue('decision'), false, 'ambience consent does not enable cues');
  assert.equal(g.audio.instances[0].oscillators.length, 0, 'a trusted gesture schedules, rather than bursts into a phrase');
  g.timer.advance(4799); assert.equal(g.audio.instances[0].oscillators.length, 0);
  g.timer.advance(1); assert.deepEqual(frequencies(g.audio.instances[0].oscillators), [55, 55 * 0.89]);
  assert.equal(g.feedback.soundscapeState, 'playing'); g.feedback.destroy();
});

test('world snapshots are copied and sound only actual supplied systems, never a phase or simulation speed', async () => {
  const f = fixture({ ambience: true });
  await f.feedback.unlock(gesture());
  for (const snapshot of [null, [], { paused: false, phase: 5, speed: 10 }, livingWorld({ cores: Infinity, hearts: '12', transferRate: -1 })]) {
    f.feedback.setWorld(snapshot); f.timer.advance(20000);
    assert.equal(f.audio.instances[0].oscillators.length, 0); assert.equal(f.timer.pending, 0);
  }
  const snapshot = livingWorld(); f.feedback.setWorld(snapshot);
  snapshot.paused = true; snapshot.cores = 0; snapshot.hearts = 20;
  f.timer.advance(4800); assert.deepEqual(frequencies(f.audio.instances[0].oscillators), [55, 55 * 0.89]);
  f.feedback.setWorld({ cores: 1 }); assert.equal(f.feedback.soundscapeState, 'paused');
  assert.equal(f.timer.pending, 0, 'missing pause state fails safely'); f.feedback.destroy();
});

test('conduit flow, productive refineries, daughter authority and stellar systems have distinct grounded layers', async () => {
  const f = fixture({ ambience: true, volume: 1 });
  const daughter = { id: 'daughter-one', mandate: 'shelter', status: 'independent' };
  f.feedback.setWorld(livingWorld({ hearts: 2, transferRate: 5, industrialRate: 7, daughters: [daughter], stellarHearts: 1, offworldHomes: 1, arkInTransit: true }));
  daughter.mandate = 'expand';
  await f.feedback.unlock(gesture()); const audio = f.audio.instances[0];
  f.timer.advance(3600);
  assert.equal(audio.oscillators.length, 4, 'body plus actual material transfer');
  assert.deepEqual(frequencies(audio.oscillators).slice(0, 2), [59.5, 59.5 * 0.89]);
  assert.deepEqual(frequencies(audio.oscillators).slice(2), [146.83 * 1.125, 196]);
  let before = audio.oscillators.length; f.timer.advance(3600);
  const second = audio.oscillators.slice(before);
  assert.equal(second.length, 7, 'body, refinery taps and one daughter phrase');
  assert.deepEqual(frequencies(second).slice(2, 4), [73.42, 105]);
  assert.ok(second.slice(2).every(node => node.type === 'triangle'));
  const motif = frequencies(second).slice(4);
  assert.ok(motif[0] > motif[1] && motif[1] > motif[2], 'copied shelter mandate gives a descending motif');
  f.timer.advance(3600); before = audio.oscillators.length; f.timer.advance(3600);
  const fourth = frequencies(audio.oscillators.slice(before));
  const shift = 2 ** (1 / 12);
  assert.deepEqual(fourth.slice(-3), [196 * shift, 293.66 * shift, 440 * shift]);
  assert.ok(audio.gains.every(gain => gain.gain.values.every(([value]) => value <= 0.018)), 'ambient peaks are gentle even at full volume');
  f.feedback.setWorld(livingWorld()); before = audio.oscillators.length;
  f.timer.advance(14400);
  assert.ok(frequencies(audio.oscillators.slice(before)).every(frequency => [55, 55 * 0.89].includes(frequency)), 'removed systems leave no ongoing layer');
  f.feedback.destroy();
});

test('daughter identity and mandate vary motifs; inactive and duplicate identities cannot add voices', async () => {
  async function motif(daughters) {
    const f = fixture({ ambience: true });
    f.feedback.setWorld(livingWorld({ cores: 0, daughters })); await f.feedback.unlock(gesture());
    f.timer.advance(7200); const notes = frequencies(f.audio.instances[0].oscillators);
    f.feedback.destroy(); return notes;
  }
  const first = { id: 'daughter-1', mandate: 'cultivate', status: 'entrusted' };
  const second = { ...first, id: 'daughter-2' };
  assert.notDeepEqual(await motif([first]), await motif([second]), 'different identities have different phrases');
  assert.notDeepEqual(await motif([first]), await motif([{ ...first, mandate: 'expand' }]), 'a real mandate changes melodic direction');
  assert.deepEqual(await motif([first, first, { ...second, status: 'integrated' }, null]), await motif([first]));
  assert.deepEqual(await motif([{ ...first, status: 'lost' }]), []);
});

test('frequent renders, accelerated simulation and timer stalls cannot create a soundscape backlog', async () => {
  const f = fixture({ ambience: true }); f.feedback.setWorld(livingWorld()); await f.feedback.unlock(gesture());
  for (let i = 0; i < 1000; i++) f.feedback.setWorld(livingWorld({ elapsed: i * 1000, speed: 10 }));
  assert.equal(f.timer.pending, 1); assert.equal(f.audio.instances[0].oscillators.length, 0);
  f.timer.advance(4800); assert.equal(f.audio.instances[0].oscillators.length, 2);
  f.timer.stall(600000); f.timer.advance(0);
  assert.equal(f.audio.instances[0].oscillators.length, 4, 'a delayed callback emits at most one current phrase');
  assert.ok(f.timer.pending <= 3); f.feedback.destroy(); assert.equal(f.timer.pending, 0);
});

test('pausing and clearing a world release the soundscape and timers without changing cue consent', async () => {
  const f = fixture({ ambience: true, sound: true }); f.feedback.setWorld(livingWorld()); await f.feedback.unlock(gesture());
  f.timer.advance(4800); const audio = f.audio.instances[0]; assert.equal(activeVoices(audio).length, 2);
  f.feedback.setWorld(livingWorld({ paused: true }));
  assert.equal(f.feedback.soundscapeState, 'paused'); assert.equal(activeVoices(audio).length, 0); assert.equal(f.timer.pending, 0);
  f.timer.advance(30000); assert.equal(audio.oscillators.length, 2);
  assert.equal(f.feedback.cue('decision'), true, 'a deliberate interface cue remains available while paused');
  f.timer.advance(1000); assert.equal(activeVoices(audio).length, 0);
  f.feedback.setWorld(livingWorld()); assert.equal(f.timer.pending, 1); assert.equal(audio.oscillators.length, 5);
  f.feedback.setWorld(null); assert.equal(f.timer.pending, 0);
  assert.equal(f.preferences.get().sound, true); f.feedback.destroy();
});

test('cue and ambience muting are independent, while zero volume stops every node and timer', async () => {
  const f = fixture({ ambience: true, sound: true }); f.feedback.setWorld(livingWorld()); await f.feedback.unlock(gesture());
  f.timer.advance(4800); const audio = f.audio.instances[0];
  f.preferences.set({ sound: false }); assert.equal(audio.state, 'running'); assert.equal(activeVoices(audio).length, 2);
  assert.equal(f.feedback.cue('decision'), false);
  f.preferences.set({ ambience: false }); assert.equal(audio.state, 'suspended'); assert.equal(f.timer.pending, 0); assert.equal(activeVoices(audio).length, 0);
  f.preferences.set({ ambience: true }); f.timer.advance(5000); assert.equal(f.timer.pending, 0);
  await f.feedback.unlock(gesture()); f.timer.advance(4800); assert.equal(activeVoices(audio).length, 2);
  f.preferences.set({ volume: 0 }); assert.equal(f.feedback.audioState, 'muted'); assert.equal(f.feedback.soundscapeState, 'muted');
  assert.equal(f.timer.pending, 0); assert.equal(activeVoices(audio).length, 0);
  assert.equal(await f.feedback.unlock(gesture()), false, 'zero volume cannot resume an idle audio context');
  f.preferences.set({ volume: 0.35 }); f.feedback.setWorld(livingWorld()); f.timer.advance(10000);
  assert.equal(f.timer.pending, 0, 'unmuting still needs a gesture'); f.feedback.destroy();
});

test('hidden tabs stop ambience and never resume or replay it merely by becoming visible', async () => {
  const f = fixture({ ambience: true }); f.feedback.setWorld(livingWorld()); await f.feedback.unlock(gesture());
  f.timer.advance(4800); const audio = f.audio.instances[0];
  f.document.hidden = true; f.document.emit('visibilitychange');
  assert.equal(f.feedback.soundscapeState, 'hidden'); assert.equal(f.timer.pending, 0); assert.equal(activeVoices(audio).length, 0);
  f.timer.advance(60000); f.document.hidden = false; f.document.emit('visibilitychange');
  f.feedback.setWorld(livingWorld()); f.timer.advance(60000);
  assert.equal(audio.state, 'suspended'); assert.equal(audio.oscillators.length, 2); assert.equal(f.timer.pending, 0);
  await f.feedback.unlock(gesture()); assert.equal(audio.oscillators.length, 2); f.timer.advance(4800);
  assert.equal(audio.oscillators.length, 4); f.feedback.destroy();
});

test('interrupted pending unlock cannot resurrect ambience after hiding or a mute/unmute race', async () => {
  for (const interrupt of ['hidden', 'muted']) {
    const f = fixture({ ambience: true }); f.feedback.setWorld(livingWorld()); await f.feedback.unlock(gesture());
    const audio = f.audio.instances[0]; audio.state = 'suspended'; audio.emit('statechange');
    let resolve;
    audio.resume = () => new Promise(done => { resolve = () => { audio.state = 'running'; done(); }; });
    const unlocking = f.feedback.unlock(gesture());
    if (interrupt === 'hidden') {
      f.document.hidden = true; f.document.emit('visibilitychange'); f.document.hidden = false; f.document.emit('visibilitychange');
    } else { f.preferences.set({ ambience: false }); f.preferences.set({ ambience: true }); }
    resolve(); assert.equal(await unlocking, false);
    assert.equal(audio.state, 'suspended'); assert.equal(f.timer.pending, 0);
    f.timer.advance(30000); assert.equal(audio.oscillators.length, 0); f.feedback.destroy();
  }
});

test('unavailable synthesis and browser context interruptions release all nodes and timer resources', async () => {
  const f = fixture({ ambience: true }); f.feedback.setWorld(livingWorld()); await f.feedback.unlock(gesture());
  const audio = f.audio.instances[0]; audio.createGain = () => { throw new Error('audio device lost'); };
  f.timer.advance(4800);
  assert.equal(f.feedback.audioState, 'unavailable'); assert.equal(f.feedback.soundscapeState, 'unavailable');
  assert.equal(f.timer.pending, 0); assert.equal(activeVoices(audio).length, 0);
  f.feedback.setWorld(livingWorld()); f.timer.advance(30000); assert.equal(audio.oscillators.length, 1); f.feedback.destroy();
  const g = fixture({ ambience: true }); g.feedback.setWorld(livingWorld()); await g.feedback.unlock(gesture()); g.timer.advance(4800);
  const context = g.audio.instances[0]; context.state = 'suspended'; context.emit('statechange');
  assert.equal(g.timer.pending, 0); assert.equal(activeVoices(context).length, 0);
  context.state = 'running'; context.emit('statechange'); g.feedback.setWorld(livingWorld()); g.timer.advance(10000);
  assert.equal(context.oscillators.length, 2, 'browser recovery alone does not authorize restarting');
  context.state = 'closed'; context.emit('statechange'); assert.equal(g.feedback.audioState, 'unavailable'); g.feedback.destroy();
});

test('long-running layered sound plus cues has bounded voices and leaves no timers or listeners on destruction', async () => {
  const f = fixture({ ambience: true, sound: true });
  f.feedback.setWorld(livingWorld({ hearts: 3, transferRate: 40, industrialRate: 80, stellarHearts: 2, offworldHomes: 4,
    daughters: Array.from({ length: 120 }, (_, i) => ({ id: `daughter-${i}`, mandate: 'cultivate', status: 'independent' })) }));
  await f.feedback.unlock(gesture()); const audio = f.audio.instances[0];
  for (let i = 0; i < 400; i++) {
    f.timer.advance(250); f.feedback.cue(['completion', 'warning', 'decision'][i % 3], { id: `event-${i}` });
    assert.ok(activeVoices(audio).length <= 12); assert.ok(f.timer.pending <= 13);
  }
  assert.ok(audio.oscillators.length > 100, 'the check covers ongoing sound rather than a silent fixture');
  assert.ok(audio.oscillators.filter(node => node.disconnected).length > 100, 'old nodes release without relying on onended');
  f.feedback.destroy(); assert.equal(audio.state, 'closed'); assert.equal(activeVoices(audio).length, 0); assert.equal(f.timer.pending, 0);
  assert.equal(audio.listeners.get('statechange').size, 0);
  assert.equal(f.document.listeners.get('visibilitychange').size, 0);
  f.feedback.setWorld(livingWorld()); f.timer.advance(30000); assert.equal(f.timer.pending, 0);
});

test('Settings explains real audible systems and provides a separately labelled ambience choice', async () => {
  const markup = preferencesMarkup();
  assert.match(markup, /id="preference-ambience" type="checkbox" data-preference="ambience"[^>]*>/);
  assert.doesNotMatch(markup.match(/<input id="preference-ambience"[^>]*>/)[0], / checked/);
  for (const text of ['working refineries', 'conduits', 'daughter', 'Stellar hearts', 'offworld homes', 'your own music', 'Audio volume']) assert.ok(markup.includes(text));
  const f = fixture(); f.feedback.setWorld(livingWorld({ paused: true }));
  const toggle = f.document.body.appendChild(f.document.createElement('input')); toggle.type = 'checkbox'; toggle.dataset.preference = 'ambience';
  const status = f.document.body.appendChild(f.document.createElement('p')); status.setAttribute('data-preference-soundscape', '');
  const preview = f.document.body.appendChild(f.document.createElement('button')); preview.setAttribute('data-feedback-test', '');
  const cleanup = bindPreferenceControls({ preferences: f.preferences, feedback: f.feedback, document: f.document });
  toggle.checked = true; f.document.emit('change', { ...gesture('change'), target: toggle }); await settle();
  assert.equal(f.preferences.get().ambience, true); assert.equal(f.preferences.get().sound, false);
  assert.equal(f.audio.instances.length, 1); assert.equal(f.timer.pending, 0);
  assert.equal(preview.disabled, true); assert.match(status.textContent, /pauses.*Settings/);
  f.feedback.setWorld(livingWorld()); cleanup.refresh(); assert.match(status.textContent, /active/);
  toggle.checked = false; f.document.emit('change', { ...gesture('change'), target: toggle }); await settle();
  assert.equal(f.timer.pending, 0); assert.match(status.textContent, /off/);
  cleanup(); f.feedback.destroy();
});

test('selected-place v057 motifs replace global bed and stop on pause/exhaustion',async()=>{
 const f=fixture({ambience:true});
 f.feedback.setWorld(livingWorld({environment:{known:true,biome:'forest',stage:'digesting',processing:true}}));
 await f.feedback.unlock(gesture());const a=f.audio.instances[0];f.timer.advance(4800);
 assert.deepEqual(frequencies(a.oscillators),[740,990,830]);
 f.timer.advance(4800);assert.deepEqual(frequencies(a.oscillators).slice(-3),[74,53,89]);
 const before=a.oscillators.length;
 f.feedback.setWorld(livingWorld({environment:{known:true,biome:'forest',stage:'exhausted'}}));f.timer.advance(15000);assert.equal(a.oscillators.length,before);
 f.feedback.setWorld(livingWorld({paused:true,environment:{known:true,biome:'forest',stage:'digesting',processing:true}}));assert.equal(f.timer.pending,0);f.feedback.destroy();
});
test('v057 ambience and biology channels are separate and six cues honor alert mute',async()=>{
 const f=fixture({ambience:true,sound:true,ambienceVolume:0,biologyVolume:.5,alertVolume:0});
 f.feedback.setWorld(livingWorld({environment:{known:true,biome:'marine',stage:'digesting',processing:true}}));await f.feedback.unlock(gesture());const a=f.audio.instances[0];
 f.timer.advance(4800);assert.equal(a.oscillators.length,0);
 f.timer.advance(4800);assert.deepEqual(frequencies(a.oscillators),[74,53,89]);
 for(const kind of ['intake','depletion','rupture','molt','supplyLost','restored'])assert.equal(f.feedback.cue(kind),false);
 f.preferences.set({alertVolume:.5});
 for(const kind of ['intake','depletion','rupture','molt','supplyLost','restored']){f.timer.advance(16000);assert.equal(f.feedback.cue(kind,{id:kind}),true);}
 f.feedback.destroy();assert.equal(f.timer.pending,0);
});
test('v057 selected sound environment is copied, and 10x adds no sound backlog',async()=>{
 const f=fixture({ambience:true}),environment={known:true,biome:'arid',stage:'intact'};
 f.feedback.setWorld(livingWorld({speed:10,environment}));environment.biome='forest';await f.feedback.unlock(gesture());
 for(let i=0;i<100;i++)f.feedback.setWorld(livingWorld({speed:10,environment:{known:true,biome:'arid',stage:'intact'}}));
 f.timer.advance(4800);assert.deepEqual(frequencies(f.audio.instances[0].oscillators),[242,238]);f.feedback.destroy();
});
