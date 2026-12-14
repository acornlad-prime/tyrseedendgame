/** Browser-local presentation preferences. Deliberately independent of game saves. */
export const PREFERENCES_KEY = 'the-long-hunger:preferences:v1';
export const DEFAULT_PREFERENCES = Object.freeze({
  sound: false,
  ambience: false,
  volume: 0.35,
  ambienceVolume: 0.65,
  biologyVolume: 0.8,
  alertVolume: 0.8,
  reducedMotion: 'system',
  largeText: false,
  highContrast: false,
  announcements: true,
});

export function normalizePreferences(value, fallback = DEFAULT_PREFERENCES) {
  const result = { ...fallback };
  if (!value || typeof value !== 'object' || Array.isArray(value)) return result;
  for (const key of ['sound', 'ambience', 'largeText', 'highContrast', 'announcements']) {
    if (typeof value[key] === 'boolean') result[key] = value[key];
  }
  for (const key of ['volume','ambienceVolume','biologyVolume','alertVolume']) {
    if (typeof value[key] === 'number' && Number.isFinite(value[key])) result[key] = Math.max(0, Math.min(1, value[key]));
  }
  if (['system', 'on', 'off'].includes(value.reducedMotion)) result.reducedMotion = value.reducedMotion;
  return result;
}

export function createPreferences(options = {}) {
  const win = options.window ?? globalThis.window;
  const doc = options.document ?? win?.document ?? globalThis.document;
  let storage, storageAvailable = true, preferences = { ...DEFAULT_PREFERENCES };
  try {
    storage = Object.hasOwn(options, 'storage') ? options.storage : win?.localStorage;
    storageAvailable = !!storage;
    const saved = storage?.getItem(PREFERENCES_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      // Keep the existing browser key. A cue-only v1 choice never opts into music.
      if (parsed?.version === 1) preferences = normalizePreferences({ ...parsed, ambience: false });
      else if (parsed?.version === 2) preferences = normalizePreferences(parsed);
    }
  } catch { storageAvailable = false; }
  let media;
  try { media = win?.matchMedia?.('(prefers-reduced-motion: reduce)'); } catch { /* Optional browser API. */ }
  const listeners = new Set();
  let disposed = false;
  const reducedMotion = () => preferences.reducedMotion === 'on' ||
    (preferences.reducedMotion === 'system' && !!media?.matches);
  function apply() {
    const root = doc?.documentElement;
    root?.setAttribute('data-motion', reducedMotion() ? 'reduce' : 'full');
    root?.setAttribute('data-text-size', preferences.largeText ? 'large' : 'default');
    root?.setAttribute('data-contrast', preferences.highContrast ? 'high' : 'default');
  }
  function notify() {
    apply();
    for (const listener of listeners) listener({ ...preferences });
  }
  function set(patch) {
    if (disposed) return { ...preferences };
    const next = normalizePreferences(patch, preferences);
    if (Object.keys(next).every(key => next[key] === preferences[key])) return { ...preferences };
    preferences = next;
    try {
      if (!storage) throw new Error('Storage unavailable');
      storage.setItem(PREFERENCES_KEY, JSON.stringify({ version: 2, ...preferences }));
      storageAvailable = true;
    } catch { storageAvailable = false; }
    notify();
    return { ...preferences };
  }
  const onMedia = () => { if (!disposed && preferences.reducedMotion === 'system') notify(); };
  if (media?.addEventListener) media.addEventListener('change', onMedia);
  else media?.addListener?.(onMedia);
  apply();
  return {
    get: () => ({ ...preferences }),
    set,
    apply,
    get reducedMotion() { return reducedMotion(); },
    get storageAvailable() { return storageAvailable; },
    subscribe(listener) {
      if (disposed || typeof listener !== 'function') return () => {};
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    destroy() {
      disposed = true;
      listeners.clear();
      if (media?.removeEventListener) media.removeEventListener('change', onMedia);
      else media?.removeListener?.(onMedia);
    },
  };
}

const CUES = Object.freeze({
  intake: { notes: [92, 66], type: 'sine', gap: .18, duration: .23, cooldown: 10000 },
  depletion: { notes: [130, 81, 48], type: 'triangle', gap: .32, duration: .21, cooldown: 15000 },
  rupture: { notes: [57, 114, 76], type: 'triangle', gap: .09, duration: .12, cooldown: 12000 },
  molt: { notes: [190, 122, 71], type: 'triangle', gap: .2, duration: .16, cooldown: 12000 },
  supplyLost: { notes: [110, 104, 73], type: 'sine', gap: .27, duration: .18, cooldown: 12000 },
  restored: { notes: [62, 93, 124], type: 'sine', gap: .2, duration: .2, cooldown: 12000 },
  completion: { notes: [392, 587.33], type: 'sine', gap: 0.105, duration: 0.115, cooldown: 1200 },
  warning: { notes: [220, 164.81], type: 'triangle', gap: 0.12, duration: 0.12, cooldown: 3500 },
  transition: { notes: [164.81, 246.94, 329.63], type: 'sine', gap: 0.28, duration: 0.22, cooldown: 12000 },
  decision: { notes: [349.23, 440, 523.25], type: 'sine', gap: 0.075, duration: 0.09, cooldown: 1000 },
});
/** Twelve authored procedural motifs, not recorded environmental samples. */
export const SOUNDSCAPE_MOTIFS = Object.freeze({
 polar:{channel:'ambience',notes:[181,183],type:'sine',noise:620,gap:.8,duration:1.1},
 forest:{channel:'ambience',notes:[740,990,830],type:'sine',noise:1400,gap:.26,duration:.14},
 wetlandcoast:{channel:'ambience',notes:[124,167,139],type:'sine',noise:470,gap:.48,duration:.5},
 grassagri:{channel:'ambience',notes:[1240,1210],type:'sine',noise:2100,gap:.65,duration:.22},
 arid:{channel:'ambience',notes:[242,238],type:'triangle',noise:950,gap:1.1,duration:.65},
 urbanindustrial:{channel:'ambience',notes:[82,123],type:'triangle',noise:280,gap:.7,duration:.3},
 mountain:{channel:'ambience',notes:[392,294],type:'sine',noise:730,gap:1.2,duration:.7},
 marine:{channel:'ambience',notes:[49,58,44],type:'sine',noise:190,gap:.65,duration:.8},
 perfusion:{channel:'biology',notes:[51,47,68],type:'sine',gap:.22,duration:.19},
 digestion:{channel:'biology',notes:[74,53,89],type:'triangle',noise:330,gap:.31,duration:.24},
 growth:{channel:'biology',notes:[137,109,163],type:'sine',gap:.43,duration:.32},
 strain:{channel:'biology',notes:[42,44,37],type:'triangle',gap:.57,duration:.26},
});
export const BIOLOGICAL_CUES=Object.freeze(['intake','depletion','rupture','molt','supplyLost','restored']);
export function selectSoundscapeMotifs(environment){
 if(!environment||environment.known!==true||!['polar','forest','wetlandcoast','grassagri','arid','urbanindustrial','mountain','marine'].includes(environment.biome))return [];
 if(!['intact','infiltrated','overgrown','digesting','exhausted'].includes(environment.stage))return [];
 const motifs=[];
 if(environment.stage!=='exhausted')motifs.push(environment.biome);
 if(environment.strain>0)motifs.push('strain');
 else if(environment.processing===true)motifs.push('digestion');
 else if(environment.growing===true)motifs.push('growth');
 else if(environment.circulating===true||environment.stage==='overgrown')motifs.push('perfusion');
 return motifs;
}
const trustedGesture = event => event?.isTrusted === true &&
  ['pointerdown', 'pointerup', 'click', 'touchend', 'keydown', 'change'].includes(event.type) &&
  !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey &&
  !['Shift', 'Control', 'Alt', 'Meta', 'Escape'].includes(event.key);

const MAX_VOICES = 12, AMBIENT_VOICES = 9;
const amount = value => typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.min(1e9, value)) : 0;
function soundWorld(snapshot) {
  if (!snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot)) return null;
  const daughters = [], ids = new Set();
  for (const daughter of Array.isArray(snapshot.daughters) ? snapshot.daughters.slice(0, 64) : []) {
    if (!daughter || typeof daughter.id !== 'string' || !daughter.id ||
      !['entrusted', 'independent'].includes(daughter.status)) continue;
    const id = daughter.id.slice(0, 80);
    if (ids.has(id)) continue;
    ids.add(id);
    daughters.push({ id, status: daughter.status, mandate: ['cultivate', 'expand', 'shelter'].includes(daughter.mandate) ? daughter.mandate : 'cultivate' });
  }
  return {
    environment: snapshot.environment?.known===true ? {known:true,biome:snapshot.environment.biome,stage:snapshot.environment.stage,processing:snapshot.environment.processing===true,growing:snapshot.environment.growing===true,circulating:snapshot.environment.circulating===true,strain:Math.min(1,amount(snapshot.environment.strain))} : null,
    paused: snapshot.paused !== false,
    act: Number.isInteger(snapshot.act) && snapshot.act >= 1 && snapshot.act <= 5 ? snapshot.act : 1,
    maintenanceStrain: Math.min(1, amount(snapshot.maintenanceStrain)),
    ...Object.fromEntries(['cores', 'hearts', 'transferRate', 'industrialRate', 'stellarHearts', 'offworldHomes'].map(key => [key, amount(snapshot[key])])),
    arkInTransit: snapshot.arkInTransit === true,
    daughters: daughters.sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  };
}
const hasBody = world => world && world.cores + world.hearts + world.stellarHearts + world.offworldHomes > 0;
const hasStellar = world => world && (world.stellarHearts + world.offworldHomes > 0 || world.arkInTransit);
const hasLayers = world => world && (world.environment ? selectSoundscapeMotifs(world.environment).length>0 : (hasBody(world) || world.transferRate > 0 || world.industrialRate > 0 || world.daughters.length || hasStellar(world)));
const motifHash = id => [...id].reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) >>> 0, 0);

/**
 * No AudioContext is constructed until unlock receives a trusted user gesture.
 * Saved audio consent can resume on the next click/key gesture, never on load.
 * All limits use wall time, independently of simulation speed and skipped time.
 *
 * setWorld accepts a copied, plain-data snapshot after rendering:
 * { paused: boolean, cores: number, hearts: number, transferRate: number,
 *   industrialRate: number, daughters: [{ id: string, mandate: 'cultivate' |
 *   'expand' | 'shelter', status: 'entrusted' | 'independent' }],
 *   stellarHearts: number, offworldHomes: number, arkInTransit: boolean }.
 * Optional act (1–5) gently widens the wall-clock phrase; maintenanceStrain
 * (0–1) softens the existing body pulse. Neither starts another audio layer.
 * Counts describe present living anatomy/homes; rates describe actual current
 * material transfer and refinery production, not advertised capacity or unlocks.
 * Supply only observed systems. Absent/invalid numbers are zero; absent paused
 * is safely paused. null clears the world. This never reads or changes a save.
 * The core/heart pulse, flowing conduits, working refineries, active daughters,
 * and established stellar anatomy/voyage each contribute their own sound.
 * Pausing stops the soundscape; explicit interface cues remain independent.
 */
export function createFeedback(preferences, options = {}) {
  const win = options.window ?? globalThis.window;
  const doc = options.document ?? win?.document ?? globalThis.document;
  const now = options.now ?? (() => globalThis.performance?.now?.() ?? Date.now());
  const delay = options.setTimeout ?? globalThis.setTimeout;
  const cancel = options.clearTimeout ?? globalThis.clearTimeout;
  const Audio = Object.hasOwn(options, 'AudioContext') ? options.AudioContext : (win?.AudioContext ?? win?.webkitAudioContext);
  const hidden = () => !!doc?.hidden;
  let audio = null, audioUnavailable = false, pendingUnlock = null, disposed = false;
  let audioAuthorized = false, unlockEpoch = 0;
  let world = null, ambienceTimer = null, ambienceBeat = 0, daughterBeat = 0;
  const activeNodes = new Set(), lastKind = new Map(), soundIds = new Map(), announcementIds = new Map();
  let lastSound = -Infinity, lastAnnouncement = -Infinity, pendingAnnouncement = null;
  let announcementTimer = null, writeTimer = null;
  let live = options.liveRegion ?? null, ownsLive = false;
  if (!live && doc?.createElement && doc.body) {
    live = doc.createElement('div');
    live.className = 'feedback-live';
    live.setAttribute('role', 'status');
    live.setAttribute('aria-live', 'polite');
    live.setAttribute('aria-atomic', 'true');
    doc.body.appendChild(live);
    ownsLive = true;
  }
  function duplicate(map, id, time) {
    if (id === undefined || id === null || id === '') return false;
    const key = String(id);
    for (const [entry, timestamp] of map) if (time - timestamp > 30000) map.delete(entry);
    if (map.has(key)) return true;
    map.set(key, time);
    if (map.size > 64) map.delete(map.keys().next().value);
    return false;
  }
  function release(node, stop = false) {
    if (node.timer !== null) cancel(node.timer);
    node.timer = null;
    node.oscillator.onended = null;
    if (stop) try { node.oscillator.stop(); } catch { /* It may already have ended. */ }
    try { node.oscillator.disconnect(); } catch { /* Optional cleanup. */ }
    try { node.filter?.disconnect(); } catch { /* Optional cleanup. */ }
    try { node.gain?.disconnect(); } catch { /* Optional cleanup. */ }
    activeNodes.delete(node);
  }
  function stopNodes(kind) {
    for (const node of [...activeNodes]) if (!kind || node.kind === kind) release(node, true);
  }
  function stopAmbience() {
    if (ambienceTimer !== null) cancel(ambienceTimer);
    ambienceTimer = null;
    stopNodes('ambience');
  }
  function suspend() {
    audioAuthorized = false;
    unlockEpoch++;
    stopAmbience();
    stopNodes();
    try { Promise.resolve(audio?.suspend?.()).catch(() => {}); } catch { /* Audio is optional. */ }
  }
  const audioEnabled = () => {
    const setting = preferences.get();
    return setting.volume > 0 && (setting.sound&&setting.alertVolume>0 || setting.ambience&&(setting.ambienceVolume>0||setting.biologyVolume>0));
  };
  const audioReady = () => !disposed && !hidden() && audioAuthorized && !audioUnavailable && audio?.state === 'running';
  const ambienceReady = () => audioReady() && preferences.get().ambience && preferences.get().volume > 0 && (preferences.get().ambienceVolume>0||preferences.get().biologyVolume>0) && world && !world.paused && hasLayers(world);
  function audioFailed() {
    audioUnavailable = true;
    suspend();
  }
  function tone(kind, frequency, type, offset, duration, level, channel = kind==='cue'?'alert':'biology') {
    const setting=preferences.get(), channelLevel=setting[channel+'Volume'];
    if(!(channelLevel>0))return false;
    if (activeNodes.size >= (kind === 'ambience' ? AMBIENT_VOICES : MAX_VOICES)) return false;
    const start = audio.currentTime + offset;
    const oscillator = audio.createOscillator(), node = { oscillator, gain: null, kind, timer: null };
    activeNodes.add(node);
    const gain = node.gain = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, preferences.get().volume * channelLevel * level), start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(audio.destination);
    oscillator.onended = () => release(node);
    // The fallback bounds retained nodes even if a browser omits onended.
    node.timer = delay(() => release(node), (offset + duration + 0.08) * 1000);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.015);
    return true;
  }
  let textureBuffer=null;
  function texture(spec,offset=0){
    const setting=preferences.get(),channelLevel=setting[spec.channel+'Volume'];
    if(!spec.noise||!channelLevel||activeNodes.size>=AMBIENT_VOICES||!audio.createBuffer||!audio.createBufferSource||!audio.createBiquadFilter)return;
    if(!textureBuffer){
      textureBuffer=audio.createBuffer(1,Math.floor(audio.sampleRate*2),audio.sampleRate);
      const data=textureBuffer.getChannelData(0);let seed=9371;
      for(let i=0;i<data.length;i++){seed=(seed*1664525+1013904223)>>>0;data[i]=((seed/4294967296)*2-1)*.3;}
    }
    const source=audio.createBufferSource(),gain=audio.createGain(),filter=audio.createBiquadFilter();
    const start=audio.currentTime+offset,duration=2.1,node={oscillator:source,gain,filter,kind:'ambience',timer:null};
    activeNodes.add(node);source.buffer=textureBuffer;source.loop=true;filter.type='bandpass';filter.frequency.setValueAtTime(spec.noise,start);filter.Q.setValueAtTime(.55,start);
    gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(Math.max(.0002,setting.volume*channelLevel*.012),start+.45);gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
    source.connect(filter);filter.connect(gain);gain.connect(audio.destination);source.onended=()=>release(node);node.timer=delay(()=>release(node),(offset+duration+.08)*1000);source.start(start);source.stop(start+duration+.015);
  }
  function playMotif(id){
    const spec=SOUNDSCAPE_MOTIFS[id];if(!spec)return;
    texture(spec);
    for(const [i,note]of spec.notes.entries())tone('ambience',note,spec.type,i*spec.gap,spec.duration,spec.channel==='biology'?.01:.004,spec.channel);
  }
  function ambientFrame() {
    ambienceTimer = null;
    if (!ambienceReady()) { stopAmbience(); return; }
    const beat = ambienceBeat++;
    try {
      const selected=selectSoundscapeMotifs(world.environment);
      if(selected.length){
        // One selected-place phrase, alternating surroundings and current work.
        // This replaces, rather than stacks over, the older global body bed.
        playMotif(selected[beat%selected.length]);
        scheduleAmbience();return;
      }
      // Known exhausted scenery stays quiet unless an actual living process remains.
      if(world.environment?.stage==='exhausted'){scheduleAmbience();return;}
      if (hasBody(world)) {
        const heart = (55 + Math.min(5, world.hearts + world.stellarHearts) * 1.5) * 2 ** ((world.act - 1) / 24);
        // A strained body keeps a softer low pulse, without repeated alarms.
        const bodyLevel = 1 - world.maintenanceStrain * .35;
        tone('ambience', heart, 'sine', 0, 0.16, 0.018 * bodyLevel);
        tone('ambience', heart * 0.89, 'sine', 0.24, 0.12, 0.011 * bodyLevel);
      }
      if (world.transferRate > 0 && beat % 2 === 0) {
        const flow = Math.min(4, Math.floor(Math.log2(1 + world.transferRate)));
        tone('ambience', 146.83 * (1 + flow / 16), 'sine', 0.8, 0.11, 0.008);
        tone('ambience', 196, 'sine', 1.08, 0.1, 0.006);
      }
      if (world.industrialRate > 0 && beat % 2 === 1) {
        tone('ambience', 73.42, 'triangle', 0.8, 0.055, 0.009);
        tone('ambience', 98 + Math.min(8, world.industrialRate), 'triangle', 1.01, 0.065, 0.007);
      }
      if (world.daughters.length && beat % 4 === 1) {
        const daughter = world.daughters[daughterBeat++ % world.daughters.length];
        const hash = motifHash(daughter.id), base = [220, 246.94, 261.63, 293.66, 329.63, 392, 440][hash % 7];
        const intervals = { cultivate: [0, 4, 7], expand: [0, 7, 12], shelter: [7, 4, 0] }[daughter.mandate];
        for (const [index, interval] of intervals.entries()) tone('ambience', base * 2 ** (interval / 12),
          daughter.status === 'independent' ? 'triangle' : 'sine', 1.45 + index * (0.18 + (hash % 3) * 0.035), 0.15, 0.006);
      }
      if (hasStellar(world) && beat % 4 === 3) {
        const notes = world.arkInTransit ? [196, 293.66, 440] : [440, 329.63, 220];
        const shift = 2 ** (Math.min(3, world.offworldHomes) / 12);
        for (const [index, frequency] of notes.entries()) tone('ambience', frequency * shift, 'sine', 1.4 + index * 0.32, 0.38, 0.005);
      }
    } catch { audioFailed(); return; }
    scheduleAmbience();
  }
  function scheduleAmbience() {
    if (!ambienceReady()) { stopAmbience(); return; }
    if (ambienceTimer !== null) return;
    // One phrase per wall-clock interval. No render/simulation-time backlog.
    const layered = world.transferRate > 0 || world.industrialRate > 0 || world.daughters.length || hasStellar(world);
    ambienceTimer = delay(ambientFrame, (layered ? 3600 : 4800) + (world.act - 1) * 150);
  }
  function setWorld(snapshot) {
    if (disposed) return;
    world = soundWorld(snapshot);
    scheduleAmbience();
  }
  const onAudioState = () => {
    if (audio?.state !== 'running') {
      audioAuthorized = false;
      unlockEpoch++;
      stopAmbience();
      stopNodes();
      if (audio?.state === 'closed') audioUnavailable = true;
    }
  };
  function clearAnnouncements() {
    if (announcementTimer !== null) cancel(announcementTimer);
    if (writeTimer !== null) cancel(writeTimer);
    announcementTimer = writeTimer = null;
    pendingAnnouncement = null;
    if (live) live.textContent = '';
  }
  function publish(message) {
    if (disposed || hidden() || !preferences.get().announcements || !live) return;
    lastAnnouncement = now();
    live.textContent = '';
    if (writeTimer !== null) cancel(writeTimer);
    writeTimer = delay(() => {
      writeTimer = null;
      if (!disposed && !hidden() && preferences.get().announcements) live.textContent = message;
    }, 30);
  }
  function announce(message, { id } = {}) {
    if (disposed || hidden() || !live || !preferences.get().announcements) return false;
    const text = String(message ?? '').replace(/\s+/g, ' ').trim().slice(0, 600);
    if (!text) return false;
    const time = now();
    if (duplicate(announcementIds, id ?? text, time)) return false;
    if (time - lastAnnouncement >= 1800) {
      // A throttled browser may run this event before an already-due timer.
      // Keep the newest update rather than later overwriting it with old work.
      if (announcementTimer !== null) cancel(announcementTimer);
      announcementTimer = null;
      pendingAnnouncement = null;
      publish(text);
    } else {
      pendingAnnouncement = { text, count: (pendingAnnouncement?.count ?? 0) + 1 };
      if (announcementTimer === null) {
        announcementTimer = delay(() => {
          announcementTimer = null;
          const pending = pendingAnnouncement;
          pendingAnnouncement = null;
          if (pending) publish(pending.count > 1 ? `${pending.count} updates. Latest: ${pending.text}` : pending.text);
        }, Math.max(0, 1800 - (time - lastAnnouncement)));
      }
    }
    return true;
  }
  async function unlock(event) {
    if (disposed || hidden() || !audioEnabled() || !trustedGesture(event)) return false;
    if (pendingUnlock) return pendingUnlock;
    const epoch = unlockEpoch;
    try {
      if (!Audio) { audioUnavailable = true; return false; }
      if (!audio) {
        audio = new Audio();
        audio.addEventListener?.('statechange', onAudioState);
      }
      // Resume is invoked synchronously inside the gesture, before any await.
      const resuming = audio.state === 'running' ? undefined : audio.resume();
      pendingUnlock = Promise.resolve(resuming).then(() => {
        if (disposed || hidden() || !audioEnabled() || epoch !== unlockEpoch) { suspend(); return false; }
        audioUnavailable = audio.state !== 'running';
        audioAuthorized = !audioUnavailable;
        scheduleAmbience();
        return !audioUnavailable;
      }).catch(() => { audioFailed(); return false; });
      return await pendingUnlock;
    } catch { audioFailed(); return false; }
    finally { pendingUnlock = null; }
  }
  function cue(kind, { id, message } = {}) {
    if (disposed || !Object.hasOwn(CUES, kind)) return false;
    if (message) announce(message, { id });
    const setting = preferences.get(), spec = CUES[kind];
    if (!setting.sound || setting.volume <= 0 || setting.alertVolume<=0 || !audioReady()) return false;
    const time = now();
    if (time - lastSound < 500 || time - (lastKind.get(kind) ?? -Infinity) < spec.cooldown) return false;
    if (duplicate(soundIds, id === undefined ? undefined : `${kind}:${id}`, time)) return false;
    lastSound = time;
    lastKind.set(kind, time);
    try {
      let played = false;
      for (const [index, frequency] of spec.notes.entries()) {
        played = tone('cue', frequency, spec.type, index * spec.gap, spec.duration, 0.075) || played;
      }
      return played;
    } catch { audioFailed(); return false; }
  }
  const onGesture = event => { void unlock(event); };
  const onVisibility = () => {
    if (hidden()) { suspend(); clearAnnouncements(); }
    // Do not replay missed cues or resume a suspended context without a gesture.
  };
  let previousMix=preferences.get();
  const unsubscribe = preferences.subscribe(value => {
    const changedMix=['volume','ambienceVolume','biologyVolume'].some(key=>value[key]!==previousMix[key]);
    previousMix=value;
    // The controls are independent: switching off cues must not opt out of an
    // explicitly chosen soundscape, and switching off ambience leaves cues.
    if (!audioEnabled()) suspend();
    else {
      if (!value.sound||value.alertVolume===0) stopNodes('cue');
      if(changedMix)stopAmbience();
      scheduleAmbience();
    }
    if (!value.announcements) clearAnnouncements();
  });
  doc?.addEventListener?.('pointerdown', onGesture, true);
  doc?.addEventListener?.('keydown', onGesture, true);
  doc?.addEventListener?.('visibilitychange', onVisibility);
  return {
    unlock, cue, announce, setWorld,
    get audioState() {
      const setting = preferences.get();
      if (!setting.sound && !setting.ambience) return 'off';
      if (!audioEnabled()) return 'muted';
      if (audioUnavailable) return 'unavailable';
      return audioReady() ? 'ready' : 'waiting';
    },
    get soundscapeState() {
      if (!preferences.get().ambience) return 'off';
      if (preferences.get().volume === 0 || preferences.get().ambienceVolume===0&&preferences.get().biologyVolume===0) return 'muted';
      if (audioUnavailable) return 'unavailable';
      if (hidden()) return 'hidden';
      if (!world || world.paused) return 'paused';
      if (!hasLayers(world)) return 'quiet';
      return audioReady() ? 'playing' : 'waiting';
    },
    destroy() {
      disposed = true;
      audioAuthorized = false;
      unlockEpoch++;
      unsubscribe();
      doc?.removeEventListener?.('pointerdown', onGesture, true);
      doc?.removeEventListener?.('keydown', onGesture, true);
      doc?.removeEventListener?.('visibilitychange', onVisibility);
      audio?.removeEventListener?.('statechange', onAudioState);
      clearAnnouncements();
      stopAmbience();
      stopNodes();
      try { Promise.resolve(audio?.close?.()).catch(() => {}); } catch { /* Optional cleanup. */ }
      if (ownsLive) live?.remove();
    },
  };
}
