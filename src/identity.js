import {distributedBodyOperatingCount} from './distributed-body.js';
/** Identity is narrative history, never a source of capital or capacity.
 * Tick after core/late events, before optional story scenes. Restore after event,
 * sites, discoveries and governance; native saves must carry every field.
 */
export const INHERITED_DESIGNATION = 'Provisioner-Seven';
export const COMMUNICATION_REQUIRED = 60;
export const IDENTITY_EVENT_CHOICES = Object.freeze({ identity_name: Object.freeze(['claim', 'wait']) });
const UNNAMED = 'The unnamed';
const fail = () => { throw new Error('This is not a valid identity memory. Your current life is safe.'); };
const ok = message => ({ ok: true, message });
const no = message => ({ ok: false, message });
export function createIdentity() {
  return { version: 1, designation: INHERITED_DESIGNATION, communication: 0, unlockedAt: null, moment: 'locked', chosenAt: null };
}
function hasContact(s) {
  return !!(s.flags?.encounter && s.event?.id !== 'encounter' || s.actors?.cities?.pact || s.campaign?.act >= 3);
}
function communicating(s, f, api) {
  if (!s.discoveries?.includes('language') || !hasContact(s)) return false;
  return (s.sites || []).some(site => {
    const daughter = (s.campaign?.daughters || []).some(d => ['entrusted', 'independent'].includes(d.status) && d.holdings?.includes(site.id));
    return site.owned && !site.ruined && site.owner !== 'sibling' && !daughter && !api.authorityReason?.(s, site) &&
      (site.health ?? 1) > 0 && (distributedBodyOperatingCount(s,site,'cortex') || distributedBodyOperatingCount(s,site,'deepcortex')) && f?.siteRates?.[site.id]?.maintenanceFactor >= 1;
  });
}
export function identityEvent(s) {
  const opening = s.visitorCustody?.state==='incorporated'
    ? 'The first visitor’s independent identity ended in retained tissue. The language you learned does not make that person available to answer.'
    : s.visitorCustody?.state==='held'
    ? 'The first visitor is alive in your restraint. Captivity is not a conversation offered freely.'
    : s.flags?.visitorLost
    ? 'The first visitor died. Words learned afterward cannot give that person another reply.'
    : 'You have learned how human speakers distinguish one name from another.';
  return { id: 'identity_name', eyebrow: 'A name inside the appetite', title: 'What will you call yourself?',
    body: `${opening} Their language contains a question you can now turn inward: “What should I call you?”\n\nA designation tells the lineage what you were sent to do. A name can distinguish this appetite from another. It neither changes your purpose nor makes the lives within your reach safe.`,
    choices: [
      { id: 'claim', label: 'I will choose my own name.', description: 'Name yourself here, or use the name field in Settings when you are ready. This changes no resources or agreements.' },
      { id: 'wait', label: 'Let the name come later.', description: 'Remain unnamed for now. You can choose a name in Settings whenever it feels right.' },
    ] };
}
export function identityTick(s, f, dt, api = {}) {
  const identity = s.identity;
  if (!identity || s.ending || s.paused || s.event || !(dt > 0) || !Number.isFinite(dt)) return;
  if (identity.moment === 'locked' && communicating(s, f, api)) {
    identity.communication = Math.min(COMMUNICATION_REQUIRED, identity.communication + dt);
    if (identity.communication >= COMMUNICATION_REQUIRED) { identity.unlockedAt = s.elapsed; identity.moment = 'ready'; }
  }
  if (identity.moment !== 'ready') return;
  identity.moment = 'pending';
  const e = identityEvent(s);
  if (api.event) api.event(s, e.id, e.eyebrow, e.title, e.body, e.choices);
  else { s.event = e; s.paused = true; }
}
function finishMoment(s, result, api) {
  s.identity.moment = result;
  s.event = null; s.paused = false;
  api.note?.(s, result === 'deferred' ? 'You have learned to answer. Your name can wait until it belongs to you.' : 'You can choose what others call you. No inherited instruction gets to choose for you.', 'story');
}
export function identityAction(s, action, p = {}, api = {}) {
  if (action === 'choice' && s.event?.id === 'identity_name') {
    if (s.ending || s.identity?.moment !== 'pending') return no('This naming moment is no longer available.');
    if (!IDENTITY_EVENT_CHOICES.identity_name.includes(p.id)) return no('Choose one of the responses before you.');
    finishMoment(s, p.id === 'wait' ? 'deferred' : 'claimed', api);
    return ok('A name is yours to choose.');
  }
  if (action !== 'name') return null;
  if (!s.identity || ['locked', 'ready'].includes(s.identity.moment)) return no('Learn the visitors’ language and sustain communication before choosing your name.');
  if (s.event && s.event.id !== 'identity_name') return no('Answer the moment before you before choosing a name.');
  if (s.ending) return no('This life has ended.');
  if (typeof p.name !== 'string') return no('Enter a name of 1–30 characters.');
  const name = p.name.trim();
  if (!name || name.length > 30 || /[\u0000-\u001f\u007f]/.test(name)) return no('Enter a name of 1–30 characters, without control characters.');
  if (s.identity.moment === 'pending') finishMoment(s, 'claimed', api);
  s.name = name; s.identity.chosenAt = s.elapsed;
  api.note?.(s, `You ask to be called ${name}. The name is yours.`, 'story');
  return ok('Your name is remembered.');
}
export function identityView(s) {
  const i = s.identity || createIdentity();
  return { name: s.name, canName: !['locked', 'ready'].includes(i.moment), pending: i.moment === 'pending',
    communication: i.communication, required: COMMUNICATION_REQUIRED,
    designation: s.motherContact ? i.designation : null,
    reason: i.moment === 'locked' ? 'Understand the visitors’ language, then spend 60 active seconds in sustained contact with a maintained nerve chamber.' : i.moment === 'ready' ? 'Your naming conversation will arrive after the current moment.' : '' };
}
export function motherAddress(s) {
  const name = s.name && s.name !== UNNAMED ? ` You call yourself ${s.name}. She calls you by the purpose for which you were sent.` : ' Before you chose any name, she had already named your purpose.';
  return `“${s.identity?.designation || INHERITED_DESIGNATION}. Have you prepared the world?”${name}\n\nMother offers patterns, protection, and a place in the greater organism. Your own history makes the offer a question.`;
}
export function restoreIdentity(raw, s, legacy = false) {
  if (legacy) {
    if (s.event?.id === 'identity_name') fail();
    const i = createIdentity();
    // Never sanitize or replace names selected under the previous rules.
    if (s.name !== UNNAMED) { i.moment = 'legacy'; i.unlockedAt = 0; i.chosenAt = 0; }
    return i;
  }
  const keys = ['version', 'designation', 'communication', 'unlockedAt', 'moment', 'chosenAt'];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || Object.keys(raw).length !== keys.length || keys.some(k => !Object.hasOwn(raw, k))) fail();
  if (raw.version !== 1 || raw.designation !== INHERITED_DESIGNATION || typeof raw.communication !== 'number' || !Number.isFinite(raw.communication) || raw.communication < 0 || raw.communication > COMMUNICATION_REQUIRED || raw.communication > s.elapsed) fail();
  if (raw.communication > 0 && (!s.discoveries?.includes('language') || !hasContact(s))) fail();
  const timestamp = value => value === null || typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= s.elapsed;
  if (!timestamp(raw.unlockedAt) || !timestamp(raw.chosenAt) || !['locked', 'ready', 'pending', 'claimed', 'deferred', 'legacy'].includes(raw.moment)) fail();
  if (raw.moment === 'locked') {
    if (raw.communication >= COMMUNICATION_REQUIRED || raw.unlockedAt !== null || raw.chosenAt !== null || s.name !== UNNAMED) fail();
  } else if (raw.moment === 'legacy') {
    if (raw.unlockedAt !== 0 || raw.chosenAt === null || raw.communication !== 0) fail();
  } else {
    if (raw.communication !== COMMUNICATION_REQUIRED || raw.unlockedAt === null || raw.unlockedAt < COMMUNICATION_REQUIRED || !s.discoveries?.includes('language')) fail();
    if (raw.chosenAt !== null && raw.chosenAt < raw.unlockedAt) fail();
    if (['ready', 'pending', 'deferred'].includes(raw.moment) && raw.chosenAt !== null && raw.moment !== 'deferred') fail();
    if (raw.chosenAt === null && s.name !== UNNAMED) fail();
  }
  if ((s.event?.id === 'identity_name') !== (raw.moment === 'pending')) fail();
  if (raw.moment === 'pending') {
    if (!s.paused || s.ending || !Array.isArray(s.event.choices) || s.event.choices.length !== 2 || s.event.choices.some((c, n) => c.id !== IDENTITY_EVENT_CHOICES.identity_name[n])) fail();
    s.event = identityEvent(s); // Never trust imported authored prose.
  }
  return { ...raw };
}
