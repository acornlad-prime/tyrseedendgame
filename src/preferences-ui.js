import { normalizePreferences } from './preferences.js';

/** Append inside Settings. Never renders or mutates a game save. */
export function preferencesMarkup(value) {
  const p = normalizePreferences(value);
  const checked = value => value ? ' checked' : '';
  const selected = value => p.reducedMotion === value ? ' selected' : '';
  return `<fieldset class="settings-group preferences-group"><legend>Sound & accessibility</legend>
    <label class="preference-toggle" for="preference-sound"><input id="preference-sound" type="checkbox" data-preference="sound"${checked(p.sound)}><span>Sound cues<small>Short, distinct notes for completion, warnings and decisions. Off by default.</small></span></label>
    <label class="preference-toggle" for="preference-ambience"><input id="preference-ambience" type="checkbox" data-preference="ambience" aria-describedby="preference-soundscape-guide preference-soundscape-status"${checked(p.ambience)}><span>Living soundscape<small>A quiet, evolving accompaniment to your actual body. Separately optional and off by default; leave it off for your own music.</small></span></label>
    <p class="preference-soundscape-guide" id="preference-soundscape-guide">Listen for the low core-and-heart pulse; paired notes for material flowing through conduits; soft, dry taps for working refineries; and a distinct short motif for each active daughter. Her mandate shapes its direction, and independence changes its tone. Stellar hearts, living offworld homes and an ark in passage bring a slower three-note pattern. These are synthesized musical signals, without spoken voices. Later acts let these same phrases breathe a little longer; a strained body has a softer pulse. Silence follows absent systems. The soundscape pauses with the game and in hidden tabs, and never speeds up with simulation time.</p>
    <p id="preference-soundscape-status" data-preference-soundscape>${p.ambience ? 'The soundscape waits for interaction and a running world.' : 'Living soundscape is off. Sound cues can be used on their own.'}</p>
    <div class="preference-volume"><label for="preference-volume">Audio volume</label><input id="preference-volume" type="range" data-preference="volume" min="0" max="100" step="5" value="${Math.round(p.volume * 100)}" aria-describedby="preference-audio-status"><output for="preference-volume" data-preference-volume>${Math.round(p.volume * 100)}%</output><button type="button" class="small-button secondary" data-feedback-test${p.sound ? '' : ' disabled'}>Test cue</button></div>
    ${[['ambienceVolume','Surroundings'],['biologyVolume','Biological activity'],['alertVolume','Alerts and action cues']].map(([key,label])=>`<div class="preference-volume"><label for="preference-${key}">${label}</label><input id="preference-${key}" type="range" data-preference="${key}" min="0" max="100" step="5" value="${Math.round(p[key]*100)}"><output data-channel-volume="${key}">${Math.round(p[key]*100)}%</output></div>`).join('')}
    <p>Selected places add eight restrained environmental textures and four biological work motifs. Digestion, perfusion, growing tissue and strain follow reported activity; exhausted surroundings fall quiet. Six sparse cues mark intake, depletion, rupture, molting, supply loss and restoration when those actual events are reported. These are synthesized sound designs, not recordings or extra warnings from unseen places. Every important condition remains visible without sound.</p>
    <p id="preference-audio-status" data-preference-audio>${p.sound || p.ambience ? 'Sound starts after you interact with the game.' : 'Sound is off.'}</p>
    <label class="preference-select" for="preference-motion"><span>Interface motion</span><select id="preference-motion" data-preference="reducedMotion" aria-describedby="preference-motion-note"><option value="system"${selected('system')}>Follow device preference</option><option value="on"${selected('on')}>Reduce motion</option><option value="off"${selected('off')}>Allow gentle interface motion</option></select></label>
    <p id="preference-motion-note">Organism animation still respects your device’s reduced-motion preference.</p>
    <label class="preference-toggle" for="preference-text"><input id="preference-text" type="checkbox" data-preference="largeText"${checked(p.largeText)}><span>Larger text<small>Increase text and control sizes throughout the game.</small></span></label>
    <label class="preference-toggle" for="preference-contrast"><input id="preference-contrast" type="checkbox" data-preference="highContrast"${checked(p.highContrast)}><span>Higher contrast<small>Brighter text, clearer borders and visible keyboard focus.</small></span></label>
    <label class="preference-toggle" for="preference-announcements"><input id="preference-announcements" type="checkbox" data-preference="announcements"${checked(p.announcements)}><span>Screen reader updates<small>Polite, grouped announcements for important changes. No running resource totals.</small></span></label>
    <p class="preference-storage" data-preference-storage>Preferences stay in this browser, separately from your saved life.</p>
    <p class="preference-keyboard">Keyboard: Tab moves between controls; Space toggles checkboxes; arrow keys adjust lists and volume. Escape closes Settings and How to play. Story decisions stay open until you choose.</p>
  </fieldset>`;
}

/** Delegation survives Settings markup replacements. onChange may re-render the toolbar. */
export function bindPreferenceControls({ preferences, feedback, document: doc = globalThis.document, onChange, onOpenSettings } = {}) {
  if (!doc?.addEventListener) return () => {};
  const refresh = () => {
    const p = preferences.get();
    for (const control of doc.querySelectorAll('[data-preference]')) {
      const key = control.dataset.preference;
      if (!Object.hasOwn(p, key)) continue;
      if (control.type === 'checkbox') control.checked = p[key];
      else control.value = String(['volume','ambienceVolume','biologyVolume','alertVolume'].includes(key) ? Math.round(p[key] * 100) : p[key]);
    }
    for (const output of doc.querySelectorAll('[data-preference-volume]')) output.textContent = `${Math.round(p.volume * 100)}%`;
    for(const output of doc.querySelectorAll('[data-channel-volume]'))output.textContent=`${Math.round(p[output.dataset.channelVolume]*100)}%`;
    for (const button of doc.querySelectorAll('[data-feedback-test]')) button.disabled = !p.sound;
    for (const status of doc.querySelectorAll('[data-preference-storage]')) status.textContent = preferences.storageAvailable
      ? 'Preferences stay in this browser, separately from your saved life.'
      : 'Browser storage is unavailable. These preferences will last for this visit.';
    for (const status of doc.querySelectorAll('[data-preference-audio]')) status.textContent = {
      off: 'Sound is off.', ready: 'Sound is ready. Cues are limited to avoid overlapping noise.',
      muted: 'The enabled audio channels are muted. All game audio is silent.',
      waiting: 'Sound starts after you interact with the game.', unavailable: 'Audio is unavailable in this browser. Visual feedback still works.',
    }[feedback?.audioState ?? 'off'];
    for (const status of doc.querySelectorAll('[data-preference-soundscape]')) status.textContent = {
      off: 'Living soundscape is off. Sound cues can be used on their own.',
      muted: 'Living soundscape is silent while its volume channels are muted.',
      paused: 'Living soundscape pauses while the world is paused, including in Settings.',
      hidden: 'Living soundscape is stopped in this hidden tab. Interact when you return to resume it.',
      quiet: 'No supplied living systems are sounding yet.',
      waiting: 'Living soundscape starts after you interact with the running game.',
      playing: 'Living soundscape is active. Sparse phrases follow real systems at a steady listening pace.',
      unavailable: 'Living soundscape is unavailable in this browser. The game remains fully playable.',
    }[feedback?.soundscapeState ?? 'off'];
  };
  const onPreferenceChange = async event => {
    const control = event.target?.closest?.('[data-preference]');
    if (!control) return;
    const key = control.dataset.preference;
    if (!Object.hasOwn(preferences.get(), key)) return;
    const value = control.type === 'checkbox' ? control.checked : ['volume','ambienceVolume','biologyVolume','alertVolume'].includes(key) ? Number(control.value) / 100 : control.value;
    preferences.set({ [key]: value });
    const audioEnabled = preferences.get().sound || preferences.get().ambience;
    if ((['sound', 'ambience'].includes(key) && value) || (['volume','ambienceVolume','biologyVolume','alertVolume'].includes(key) && value > 0 && audioEnabled)) await feedback?.unlock(event);
    refresh();
    onChange?.(preferences.get(), { key, storageAvailable: preferences.storageAvailable });
  };
  const onClick = async event => {
    if (!event.target?.closest?.('[data-feedback-test]')) return;
    if (await feedback?.unlock(event)) feedback.cue('decision');
    refresh();
  };
  const onKey = event => {
    if (event.defaultPrevented || event.key !== ',' || event.repeat || event.ctrlKey || event.metaKey || event.altKey || !onOpenSettings) return;
    if (event.target?.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"])') || doc.querySelector('[aria-modal="true"]')) return;
    event.preventDefault();
    onOpenSettings();
  };
  const unsubscribe = preferences.subscribe(refresh);
  doc.addEventListener('change', onPreferenceChange);
  doc.addEventListener('click', onClick);
  doc.addEventListener('keydown', onKey);
  refresh();
  const cleanup = () => {
    unsubscribe();
    doc.removeEventListener('change', onPreferenceChange);
    doc.removeEventListener('click', onClick);
    doc.removeEventListener('keydown', onKey);
  };
  // Call after replacing modal HTML if its preference values/status need syncing.
  cleanup.refresh = refresh;
  return cleanup;
}

const FOCUSABLE = 'button:not([disabled]),a[href],input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex],[contenteditable="true"]';
function focusable(dialog) {
  const controls = [...dialog.querySelectorAll(FOCUSABLE)].filter(element => {
    if (element.disabled || element.matches?.(':disabled') || element.getAttribute('aria-disabled') === 'true') return false;
    const tabIndex = element.getAttribute('tabindex');
    if (tabIndex !== null && Number(tabIndex) < 0) return false;
    if (element.closest?.('[hidden],[inert],[aria-hidden="true"]')) return false;
    return !element.getClientRects || element.getClientRects().length > 0;
  });
  // Native Tab navigation enters a named radio group at its checked member.
  // Arrow keys can change that member without changing the modal's DOM, so
  // calculate it on every key event. Equal names in different form owners (or
  // different DOM roots) are independent groups; unnamed radios stand alone.
  const isNamedRadio = element => element.tagName === 'INPUT' && element.type === 'radio' && element.name;
  const treeRoot = element => element.getRootNode?.() ?? element.ownerDocument;
  return controls.filter(element => {
    if (!isNamedRadio(element)) return true;
    const group = controls.filter(other => isNamedRadio(other) && other.name === element.name &&
      other.form === element.form && treeRoot(other) === treeRoot(element));
    return element === (group.find(other => other.checked) ?? group[0]);
  });
}

/**
 * sync after modal DOM replacement; sync(null) when closed. Preserves the original
 * opener across Settings -> Help or confirmation transitions. Only onClose grants
 * Escape dismissal; mandatory story/recovery dialogs remain open.
 */
export function createModalFocus({ document: doc = globalThis.document, background, returnFocus } = {}) {
  let current = null, opener = null, onClose = null, initialFocus = null, backgrounds = [];
  let originalTabIndex = null;
  function focusFirst() {
    if (!current) return;
    const preferred = typeof initialFocus === 'string' ? current.querySelector(initialFocus) : initialFocus;
    const candidate = preferred && current.contains(preferred) && !preferred.disabled ? preferred : focusable(current)[0];
    (candidate ?? current).focus?.({ preventScroll: true });
  }
  function restoreDialogAttribute() {
    if (!current) return;
    if (originalTabIndex === null) current.removeAttribute('tabindex');
    else current.setAttribute('tabindex', originalTabIndex);
  }
  function onKey(event) {
    if (!current) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      onClose?.();
      return;
    }
    if (event.key !== 'Tab') return;
    const controls = focusable(current), first = controls[0], last = controls.at(-1);
    if (!first) { event.preventDefault(); current.focus?.({ preventScroll: true }); return; }
    const outside = !current.contains(doc.activeElement);
    if (event.shiftKey && (doc.activeElement === first || doc.activeElement === current || outside)) {
      event.preventDefault(); last.focus();
    } else if (!event.shiftKey && (doc.activeElement === last || doc.activeElement === current || outside)) {
      event.preventDefault(); first.focus();
    }
    // Avoid a legacy app-level trap handling this same event a second time.
    event.stopPropagation();
  }
  function onFocus(event) { if (current && !current.contains(event.target)) focusFirst(); }
  function release({ restoreFocus = true } = {}) {
    if (!current) return;
    restoreDialogAttribute();
    current = null;
    onClose = initialFocus = null;
    for (const { element, inert, ariaHidden } of backgrounds) {
      element.inert = inert;
      if (ariaHidden === null) element.removeAttribute('aria-hidden');
      else element.setAttribute('aria-hidden', ariaHidden);
    }
    backgrounds = [];
    const fallback = typeof returnFocus === 'function' ? returnFocus() : returnFocus;
    const canRestore = opener?.isConnected && !opener.disabled && opener !== doc.body &&
      opener !== doc.documentElement && !opener.closest?.('[hidden],[inert],[aria-hidden="true"]');
    const target = canRestore ? opener : fallback;
    opener = null;
    if (restoreFocus && target?.isConnected !== false) target?.focus?.({ preventScroll: true });
  }
  function sync(dialog, options = {}) {
    if (!dialog) { release(options); return; }
    onClose = typeof options.onClose === 'function' ? options.onClose : null;
    initialFocus = options.initialFocus ?? null;
    if (current === dialog) return;
    const previousId = current?.contains(doc.activeElement) ? doc.activeElement.id : null;
    if (!current) {
      opener = doc.activeElement;
      const elements = background === undefined ? [doc.getElementById?.('app')] : Array.isArray(background) ? background : [background];
      backgrounds = [...new Set(elements)].filter(element => element && element !== dialog && !element.contains(dialog)).map(element => {
        const previous = { element, inert: !!element.inert, ariaHidden: element.getAttribute('aria-hidden') };
        element.inert = true;
        element.setAttribute('aria-hidden', 'true');
        return previous;
      });
    } else restoreDialogAttribute();
    current = dialog;
    originalTabIndex = dialog.getAttribute('tabindex');
    if (originalTabIndex === null) dialog.setAttribute('tabindex', '-1');
    const replacement = previousId && doc.getElementById?.(previousId);
    if (replacement && current.contains(replacement) && !replacement.disabled) replacement.focus({ preventScroll: true });
    else focusFirst();
  }
  doc?.addEventListener?.('keydown', onKey, true);
  doc?.addEventListener?.('focusin', onFocus, true);
  return {
    sync, release,
    destroy() {
      release();
      doc?.removeEventListener?.('keydown', onKey, true);
      doc?.removeEventListener?.('focusin', onFocus, true);
    },
  };
}
