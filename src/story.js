import {deprecatedPathsEnabled} from './deprecated-paths.js';
import {hungerSovereigntyReason} from './hunger-sovereignty.js';
import { resolveNarrativeText, currentContactName, contactUnavailableReason } from './narrative-cohesion.js';
import { STORY_EVENTS } from './story-content.js';
import { storyQuietUntil } from './life-story-rhythm.js';
import { consequenceEvidence } from './story-consequences.js';
import { territorialAccess, daughterAt, agreementAccess } from './governance.js';
import { ORGANS } from './content.js';
import { LATE_ORGANS } from './late-content.js';

/**
 * Authored decisions are a layer over the executed economy, not another bank.
 * Integration contract:
 * - initialize s.story with createStory();
 * - call storyTick(s, forecast, dt, api) LAST, after core/campaign/late events;
 * - offer storyAction(s, 'choice', {id}, api) before other choice handlers;
 * - add STORY_EVENT_CHOICES to the ordinary event-ID/choice-ID save whitelist;
 * - restoreStory(raw.story, s, legacy, api) AFTER sites, campaign and governance.
 * Story events add no fields to s.event. Their bounded context lives in pending.
 * Required api: home(s), note(s,text,tone), event(s,id,eyebrow,title,body,choices).
 * Optional api: authorityReason(s,site). Pure fallbacks support isolated tests.
 * No hook awards patterns, organs, consent, ownership, or configuration proof.
 */
export const STORY_VERSION = 1;
export const STORY_THREAD_COOLDOWN = 300;
export const STORY_CADENCE = Object.freeze({ 1: 90, 2: 120, 3: 150, 4: 180, 5: 180 });
const MAX_TIME = 1e12;
const MAX_FUTURE = 1800;
const factions = ['cities', 'directorate', 'combine', 'renewal'];
const threads = ['contact', 'hollow', 'daughter', 'sibling', 'mara', 'directorate', 'combine', 'renewal', 'host', 'dominion', 'partnership', 'commonwealth', 'mother', 'stellar'];
const organIds = new Set([...ORGANS, ...LATE_ORGANS].map(o => o.id));
const effectsAllowed = ['stance', 'cost', 'trust', 'exposure', 'relations', 'sibling', 'perspective', 'daughter', 'mother', 'policy', 'reserve', 'imports', 'payment', 'intelSale', 'reveal', 'repair', 'daughterPayment'];
const policyValues = { feed: ['cultivate', 'mixed', 'consume'], authority: ['negotiated', 'tribute', 'rule'], mind: ['central', 'commonwealth'] };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const at = (s, id) => s.sites.find(site => site.id === id);
const active = d => ['entrusted', 'independent'].includes(d?.status);
const firstDaughter = s => s.campaign.daughters.find(d => active(d) && d.holdings.some(id => at(s, id)?.owned && !at(s, id).ruined));
const independentDaughters = s => s.campaign.daughters.filter(d => d.status === 'independent' && d.holdings.some(id => at(s, id)?.owned && !at(s, id).ruined));
const lifecycleMatch = (s, event, d) => {
  const birth = s.descendants?.records?.find(r => r.daughterId === d.id);
  return event.lifecycle === 'birth' ? active(d) : event.lifecycle === 'independence' ? d.status === 'independent' && birth?.inheritance.autonomy !== 'free' : event.lifecycle === 'reunion' ? d.status === 'integrated' : event.lifecycle === 'loss' ? d.status === 'lost' : false;
};
const recordKey = (event, context) => event.lifecycle ? `${event.id}:${context.daughterId}` : event.id;
const selectedDaughter = (s, event) => !event.daughter ? null : event.lifecycle
  ? s.campaign.daughters.find(d => lifecycleMatch(s, event, d) && !s.story.records.some(r => r.eventId === event.id && r.daughterId === d.id)) || null
  : event.daughterRole
  ? independentDaughters(s)[event.daughterRole === 'second-independent' ? 1 : 2] || null
  : firstDaughter(s);
const byId = id => STORY_EVENTS.find(e => e.id === id);
const good = (message = '') => ({ ok: true, message });
const bad = message => ({ ok: false, message });
const plain = x => !!x && typeof x === 'object' && !Array.isArray(x) && [Object.prototype, null].includes(Object.getPrototypeOf(x));
const number = (v, min, max) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
const shape = (x, keys) => plain(x) && Object.keys(x).every(k => keys.includes(k));
const unconditionalExit = choice => {
  const e = choice.effects || {};
  return !(e.stance || e.cost || e.payment || e.daughterPayment || e.intelSale || e.reveal || e.repair || e.reserve !== undefined || e.imports !== undefined || e.daughter || e.perspective || e.mother);
};

// Authoring errors fail loudly. Imported saves cannot define an effect or event.
for (const event of STORY_EVENTS) {
  const fail = detail => { throw new Error(`Invalid authored story ${event.id || '(missing ID)'}: ${detail}`); };
  if (!/^story_[a-z0-9_]+$/.test(event.id) || STORY_EVENTS.filter(e => e.id === event.id).length !== 1) fail('event ID');
  if (!Number.isInteger(event.act) || event.act < 1 || event.act > 5 || !threads.includes(event.thread)) fail('chapter');
  if (event.maxAct !== undefined && (!Number.isInteger(event.maxAct) || event.maxAct < event.act || event.maxAct > 5)) fail('last chapter');
  if (!number(event.priority, 0, 100) || typeof event.when !== 'function') fail('scheduling');
  if (event.source !== undefined && event.source !== 'place') fail('source');
  if (event.source === 'place' && !event.siteId) fail('placed source');
  if (event.consequence !== undefined && !['failed-work', 'disputed-migration', 'cooperative-rescue'].includes(event.consequence)) fail('consequence context');
  if (event.lifecycle !== undefined && (!event.daughter || !['birth', 'independence', 'reunion', 'loss'].includes(event.lifecycle))) fail('lifecycle');
  if (event.personalityOnly !== undefined && event.personalityOnly !== true) fail('personality-only scene');
  if (event.daughter !== undefined && event.daughter !== true) fail('daughter context');
  if (event.daughterRole !== undefined && (!event.daughter || !['second-independent', 'third-independent'].includes(event.daughterRole))) fail('additional daughter identity');
  if (['title', 'eyebrow', 'body'].some(k => typeof event[k] !== 'string' || !event[k].trim() || event[k].length > 5000)) fail('text');
  if (!Array.isArray(event.choices) || event.choices.length < 2 || event.choices.length > 4 || new Set(event.choices.map(c => c.id)).size !== event.choices.length) fail('choices');
  for (const choice of event.choices) {
    if (!/^[a-z0-9_]+$/.test(choice.id) || ['label', 'description', 'outcome'].some(k => typeof choice[k] !== 'string' || !choice[k].trim() || choice[k].length > 1000)) fail('choice text');
    const e = choice.effects || {};
    if (!shape(e, effectsAllowed)) fail('unknown effect');
    if (e.stance !== undefined && !['balanced', 'growth', 'conceal'].includes(e.stance)) fail('stance');
    if (choice.generatedSummary !== undefined && choice.generatedSummary !== true) fail('summary mode');
    for (const key of ['cost', 'reserve', 'daughterPayment']) if (e[key] !== undefined && !number(e[key], 0, 6000)) fail(key);
    for (const key of ['trust', 'exposure', 'sibling', 'perspective', 'mother']) if (e[key] !== undefined && !number(e[key], -100, 100)) fail(key);
    if (e.relations && (!shape(e.relations, factions) || Object.values(e.relations).some(v => !number(v, -100, 100)))) fail('relations');
    if (e.daughterPayment !== undefined && !event.daughter) fail('daughter payment context');
    if (e.daughter && (!event.daughter || !shape(e.daughter, ['loyalty', 'grievance']) || Object.values(e.daughter).some(v => !number(v, -100, 100)))) fail('daughter effect');
    if (e.policy && (!shape(e.policy, Object.keys(policyValues)) || Object.entries(e.policy).some(([k, v]) => !policyValues[k]?.includes(v)))) fail('policy');
    if (e.imports !== undefined && typeof e.imports !== 'boolean') fail('imports');
    if (e.repair !== undefined && (!number(e.repair, 0, .2) || (e.cost || 0) < e.repair * 100)) fail('unfunded repair');
    for (const key of ['payment', 'intelSale', 'reveal']) if (e[key]) {
      const value = e[key];
      if (!shape(value, key === 'payment' ? ['faction', 'amount'] : key === 'intelSale' ? ['faction', 'amount', 'capabilities'] : ['faction', 'capabilities']) || !factions.includes(value.faction)) fail(key);
      if (key !== 'reveal' && !number(value.amount, 1, 1000)) fail('transfer amount');
      if (key !== 'payment' && (!Array.isArray(value.capabilities) || value.capabilities.length > 8 || new Set(value.capabilities).size !== value.capabilities.length || value.capabilities.some(id => !organIds.has(id)))) fail('capability disclosure');
    }
  }
  if (!event.choices.some(unconditionalExit)) fail('no unconditional exit');
}

export const STORY_EVENT_CHOICES = Object.freeze(Object.fromEntries(STORY_EVENTS.map(e => [e.id, Object.freeze(e.choices.map(c => c.id))])));

export function createStory() {
  return { version: STORY_VERSION, nextAt: STORY_CADENCE[1], pending: null, records: [] };
}

function home(s, api = {}) {
  return api.home?.(s) || s.sites.find(site => site.owned && site.core && !daughterAt(s, site)) || s.sites.find(site => site.owned && (site.organs.heart || site.organs.stellar_heart) && !daughterAt(s, site));
}
function sourceReason(s, source, api = {}) {
  if (!source?.owned || source.ruined || source.owner === 'sibling') return 'The source body is no longer under your control.';
  const mind = daughterAt(s, source);
  if (mind) return `${mind.name} controls the material and anatomy at ${source.name}.`;
  if (api.authorityReason?.(s, source)) return api.authorityReason(s, source);
  if (source.owner && !territorialAccess(s,source) && source.administration !== 'rule') return 'The local institution has not granted access to this body.';
  return '';
}
function contextFor(s, event, api) {
  const evidence = event.consequence ? consequenceEvidence(s, event.consequence) : null;
  if (event.consequence && !evidence) return null;
  const focus = evidence ? at(s, evidence.siteId) : event.siteId ? at(s, event.siteId) : home(s, api);
  const source = event.source === 'place' ? focus : home(s, api);
  // Additional minds are deliberately selected here, then bound by stable ID.
  // Missing second/third participants never fall back to the original daughter.
  const daughter = selectedDaughter(s, event);
  if (!source || !focus || event.daughter && !daughter) return null;
  return {
    eventId: event.id, ...(evidence ? { evidenceId: evidence.id } : {}), openedAt: s.elapsed, sourceSiteId: source.id, focusSiteId: focus.id,
    daughterId: daughter?.id || null,
    daughterPlaceId: daughter?.holdings.find(id => at(s, id)?.owned && !at(s, id).ruined) || (event.lifecycle && daughter ? daughter.siteId : null),
    contact: s.flags.visitorLost ? 'Sora' : 'Ilya',
  };
}
function render(s, text, context) {
  const daughter = s.campaign.daughters.find(d => d.id === context.daughterId);
  const birth = s.descendants?.records?.find(r => r.daughterId === daughter?.id);
  const coercion = s.daughterPlans?.records?.some(r => r.daughterId === daughter?.id && r.kind === 'coerce' && r.status === 'completed');
  const labels = {
    consequenceAccount: byId(context.eventId)?.consequence ? consequenceEvidence(s, byId(context.eventId).consequence, context.evidenceId)?.account || 'The earlier event remains in your personal account; its detailed operational record is no longer retained.' : '',
    birthAccount: birth ? 'You helped found this body with instructions for a life that has only just begun. The first answer has come from someone who will have to live them.' : 'You entrusted a body you already knew to a mind who has never seen it before. The reserve you remember directing is part of her beginning now.',
    independenceAccount: daughter?.secession >= 180 ? 'She withdrew inherited consent after sustained grievances. Recognition did not arrive before the break.' : 'Your recognition ended inherited contributions and central transit rights. Her reserves, knowledge and commitments did not change owners again.',
    reunionAccount: coercion ? 'The return of command was forced. She has not called it agreement, and this conversation cannot retroactively supply her consent.' : 'She consented to shared command. Her remembered decisions remain her own, including the life she led while you could not direct it.',
    contact: context.contact, daughter: daughter?.name || 'the daughter',
    daughterPlace: at(s, context.daughterPlaceId)?.name || 'her remembered home',
    home: at(s, context.sourceSiteId)?.name || 'the remembered heart',
    place: at(s, context.focusSiteId)?.name || 'the remembered place', sibling: s.sibling?.name || 'Bracken',
  };
  return resolveNarrativeText(s,text,context).replace(/\{(contact|daughter|daughterPlace|home|place|sibling|birthAccount|independenceAccount|reunionAccount|consequenceAccount)\}/g, (_, key) => labels[key]);
}
const contactEvents = new Set(STORY_EVENTS.filter(event=>event.thread==='contact' || /\{contact\}|\{narrative:(conduit|guestbook|host-footprint|orison-minutes|hunger|marsh|door|map|orison|inherited|public|front-door|last-bottle)\}/.test(JSON.stringify(event))).map(event=>event.id));
const usesContact = event => contactEvents.has(event?.id);
function choiceReason(s, choice, context, api = {}) {
  if(usesContact(byId(context.eventId)) && (!currentContactName(s) || context.contact!==currentContactName(s)))return contactUnavailableReason(s);
  const e = choice.effects || {}, source = at(s, context.sourceSiteId);
  const local = !!(e.stance || e.cost || e.payment || e.daughterPayment || e.intelSale || e.reveal || e.repair || e.reserve !== undefined || e.imports !== undefined);
  if (local) {
    const reason = sourceReason(s, source, api); if (reason) return reason;
    // Credits from a sale never finance another cost in the same choice.
    const due = (e.cost || 0) + (e.payment?.amount || 0) + (e.daughterPayment || 0);
    if (source.biomass < due) return `Needs ${due} kg biomass already stored at ${source.name} (${Math.floor(source.biomass)} kg available).`;
    if (s.stats.spent + due > MAX_TIME || source.biomass - due + (e.intelSale?.amount || 0) > MAX_TIME) return 'This transfer exceeds the supported material ledger.';
  }
  if (e.payment && !s.campaign.factions[e.payment.faction]) return 'That institution no longer has an accessible reserve.';
  if (e.payment) {
    const bank = s.campaign.factions[e.payment.faction];
    if (bank.biomass + e.payment.amount > MAX_TIME || bank.earned + e.payment.amount > MAX_TIME) return 'The receiving institution cannot record more material in this ledger.';
  }
  if (e.intelSale) {
    const bank = s.campaign.factions[e.intelSale.faction];
    if (!bank || bank.biomass < e.intelSale.amount) return `The purchasing institution needs ${e.intelSale.amount} biomass in its own current reserve.`;
    if (bank.spent + e.intelSale.amount > MAX_TIME || s.stats.gathered + e.intelSale.amount > MAX_TIME || s.totalGathered + e.intelSale.amount > MAX_TIME) return 'This exchange exceeds the supported material ledger.';
    if (bank.knownSites.includes(source.id) && e.intelSale.capabilities.every(id => bank.knownCapabilities.includes(id))) return 'The institution already knows this location and the offered anatomy. It will not pay for the same information again.';
  }
  for (const disclosure of [e.reveal, e.intelSale].filter(Boolean)) {
    if (!s.campaign.factions[disclosure.faction]) return 'The recipient is unavailable.';
    if (disclosure.capabilities.some(id => !source?.organs[id])) return 'The anatomy named in this disclosure is no longer present at the source body.';
  }
  if (e.repair !== undefined && (source?.health >= 1 || source?.health <= 0)) return 'This body has no surviving damaged tissue to repair.';
  if (e.imports !== undefined && source?.id === home(s, api)?.id) return 'Priority imports apply to remote bodies; the primary heart already receives exported surplus.';
  if (e.daughter || e.daughterPayment) {
    const daughter = s.campaign.daughters.find(d => d.id === context.daughterId);
    if (!active(daughter) || !daughter.holdings.some(id => at(s, id)?.owned && !at(s, id).ruined)) return 'The daughter in this conversation no longer controls a surviving body.';
  }
  if (e.daughterPayment) {
    const target = at(s, context.daughterPlaceId);
    const daughter = s.campaign.daughters.find(d => d.id === context.daughterId);
    if (!target?.owned || target.ruined || daughterAt(s, target)?.id !== daughter?.id) return 'The named receiving body is no longer hers. No gift was transferred.';
    if (target.biomass + e.daughterPayment > MAX_TIME || daughter.earned + e.daughterPayment > MAX_TIME) return 'The receiving body cannot record more material.';
  }
  if (e.sibling !== undefined && !s.sibling?.awakened) return 'The other seed has not awakened.';
  if (e.perspective !== undefined && !s.sibling?.fused) return 'There is no joined sibling perspective to address.';
  if (e.mother !== undefined && (!s.late?.mother || s.late.mother.stage === 'distant')) return 'Mother has not opened direct contact.';
  if(e.policy)for(const [kind,id]of Object.entries(e.policy)){const why=hungerSovereigntyReason(s,`policy-${kind}`,{id},api);if(why&&s.campaign.policies[kind]!==id)return why;}
  if (e.policy && s.campaign.act < 2) return 'Establish a second heart before setting regional policy.';
  return '';
}

// RECOVERY: this function opening is reconstructed; its tail below is recovered verbatim.
function effectsSummary(s, choice, context) {
  const e = choice.effects || {}, source = at(s, context.sourceSiteId), parts = [];
  if (e.stance) parts.push(e.stance === 'growth' ? 'Growth priority: 135% gathering capacity; exposure rises faster' : e.stance === 'conceal' ? 'Concealment priority: 62% gathering capacity; exposure recedes' : 'Balanced gathering priority');
  if (e.cost) parts.push(`Spend ${e.cost} kg biomass at ${source?.name || 'the source body'}`);
  if (e.payment) parts.push(`Transfer ${e.payment.amount} kg local biomass to ${e.payment.faction}`);
  if (e.daughterPayment) parts.push(`Transfer ${e.daughterPayment} kg biomass from ${source?.name || 'the source body'} to ${at(s, context.daughterPlaceId)?.name || 'her named body'} as the daughter’s property`);
  if (e.intelSale) parts.push(`Receive ${e.intelSale.amount} kg biomass from ${e.intelSale.faction}'s current reserve; disclose this source and ${e.intelSale.capabilities.length ? e.intelSale.capabilities.join(', ') : 'no additional anatomy'}`);
  if (e.reveal) parts.push(`Disclose this source to ${e.reveal.faction}${e.reveal.capabilities.length ? ` with ${e.reveal.capabilities.join(', ')}` : ''}`);
  if (e.trust) parts.push(`Trust ${e.trust > 0 ? '+' : ''}${e.trust}`);
  if (e.exposure) parts.push(`Exposure ${e.exposure > 0 ? '+' : ''}${e.exposure}`);
  for (const [id, delta] of Object.entries(e.relations || {})) if (delta) parts.push(`${id} relations ${delta > 0 ? '+' : ''}${delta}`);
  // END RECOVERY RECONSTRUCTION: the remaining summary lines are exact recovered text.
  if (e.sibling) parts.push(`Sibling relations ${e.sibling > 0 ? '+' : ''}${e.sibling}`);
  if (e.perspective) parts.push(`Joined perspective loyalty ${e.perspective > 0 ? '+' : ''}${e.perspective}`);
  if (e.mother) parts.push(`Mother relations ${e.mother > 0 ? '+' : ''}${e.mother}`);
  for (const [key, delta] of Object.entries(e.daughter || {})) if (delta) parts.push(`Daughter ${key} ${delta > 0 ? '+' : ''}${delta}`);
  for (const [key, value] of Object.entries(e.policy || {})) parts.push(`${key} policy: ${value}`);
  if (e.reserve !== undefined) parts.push(`Local reserve target: ${e.reserve}`);
  if (e.imports !== undefined) parts.push(`Local priority imports ${e.imports ? 'on' : 'off'}`);
  if (e.repair) parts.push(`Repair up to ${Math.round(e.repair * 100)}% local health`);
  return parts.join('; ') + (parts.length ? '.' : '');
}

function storyEvidenceDetails(s,context) {
 const e=byId(context.eventId);
 if(e?.consequence)return consequenceEvidence(s,e.consequence,context.evidenceId)?.account || 'The detailed operational entry is no longer retained. The personal encounter remains recorded.';
 if(e?.lifecycle==='birth') {
  const birth=s.descendants?.records?.find(r=>r.daughterId===context.daughterId);
  return birth?`Founding instructions: ${birth.inheritance.priority}; ${birth.inheritance.natives} relations with native civilizations; ${birth.inheritance.autonomy} autonomy. Reserve at birth: ${Math.floor(birth.reserveAtBirth)} biomass. This records the birth, not a completed independent settlement.`:'An existing body and its reserves were entrusted to this mind. This was delegation, not a seedcraft birth or a newly founded settlement.';
 }
 return '';
}

function eventView(s, context) {
  const e = byId(context.eventId);
  return {
    id: e.id, eyebrow: render(s, e.eyebrow, context), title: render(s, e.title, context), body: context.openedAt!==undefined && usesContact(e) && (!currentContactName(s)||context.contact!==currentContactName(s)) ? contactUnavailableReason(s) : render(s, e.body, context),
    choices: e.choices.map(c => ({ id: c.id, label: render(s, c.label, context), description: `${render(s, c.description, context)}${c.generatedSummary && effectsSummary(s, c, context) ? `\n\n${effectsSummary(s, c, context)}` : ''}` })),
  };
}

const offerKey=(event,context)=>`${recordKey(event,context)}|${context.daughterId||''}|${context.evidenceId||''}`;
/** Current evidence creates an offer, never a forced decision or plot spoiler.
 * Context is captured only on explicit open, then retained by the original v1
 * pending shape and ordinary choice/payment checks. */
// Only own-body sensory history and recorded destructive consequences belong
// to the primary swarm route. Other authored paths remain explicitly available.
const primaryStoryIds = new Set(['story_mortar_seam','story_crown_shadow','story_rain_count','story_quarry_echo','story_first_scar','story_two_mornings','story_night_timetable','story_mara_absence','story_mara_missing_weather','story_hollow_chamber','story_hollow_pocket_map','story_stone_birth','story_water_birth','story_quarry_remembered_shelter','story_reservoir_remembered_pressure']);
export const isPrimaryStoryId = id => primaryStoryIds.has(id);
function availableOffers(s,api={}) {
 if(!s.story||s.ending)return [];
 const completed=new Set(s.story.records.map(r=>r.eventId)),lastByThread=new Map();
 for(const r of s.story.records)lastByThread.set(byId(r.eventId).thread,r);
 return STORY_EVENTS.filter(event=>{
  if(!deprecatedPathsEnabled(s)&&!isPrimaryStoryId(event.id))return false;
  if(event.act>s.campaign.act||(event.maxAct||event.act)<s.campaign.act||(!event.lifecycle&&completed.has(event.id)))return false;
  if(event.lifecycle&&!selectedDaughter(s,event))return false;
  if(usesContact(event)&&!currentContactName(s))return false;
  const previous=lastByThread.get(event.thread);
  if(!event.lifecycle&&previous&&s.elapsed-previous.time<STORY_THREAD_COOLDOWN)return false;
  return event.when(s);
 }).sort((a,b)=>b.priority-a.priority||STORY_EVENTS.indexOf(a)-STORY_EVENTS.indexOf(b)).flatMap(definition=>{
  const context=contextFor(s,definition,api);return context?[{definition,context,eventKey:offerKey(definition,context)}]:[];
 });
}
/** Passive scheduling never opens optional correspondence. Real campaign
 * events still own their ordinary event gateway and simulation pause. */
export function storyTick(s, forecast, dt, api = {}) {
 if(!s.story||s.ending)return;
 if(s.event&&!Object.hasOwn(STORY_EVENT_CHOICES,s.event.id))s.story.nextAt=Math.max(s.story.nextAt,s.elapsed+STORY_CADENCE[s.campaign.act]);
}
function disclose(s, disclosure, source) {
  const faction = s.campaign.factions[disclosure.faction];
  faction.awareness = true;
  if (!faction.knownSites.includes(source.id)) faction.knownSites.push(source.id);
  for (const id of disclosure.capabilities) if (!faction.knownCapabilities.includes(id)) faction.knownCapabilities.push(id);
  if (disclosure.faction === 'directorate' && s.actors?.directorate) {
    s.actors.directorate.awareness = true;
    if (!s.actors.directorate.knownSites.includes(source.id)) s.actors.directorate.knownSites.push(source.id);
  }
}

export function storyAction(s, action, p = {}, api = {}) {
  if(action==='story-defer') {
    if(s.ending||!s.story?.pending||s.story.pending.eventId!==s.event?.id||!Object.hasOwn(STORY_EVENT_CHOICES,s.event.id))return bad('No optional correspondence is open to set aside.');
    s.story.pending=null;s.event=null;s.paused=true;s._carry=0;s.story.nextAt=Math.min(MAX_TIME,s.elapsed+180);
    return good('No response, payment or permission was recorded. The correspondence remains available while its actual people and circumstances permit it. Resume time when ready.');
  }
  if(action==='story-open') {
    if(s.ending||s.event||s.story?.pending||s.lifeStory?.pending)return bad('Resolve or defer the currently open moment before opening another decision.');
    const offer=availableOffers(s,api).find(x=>x.definition.id===p.id);
    if(!offer)return bad('This correspondence is not currently supported by its actual people, places and history. No response was recorded.');
    if(p.eventKey!==offer.eventKey)return bad('The named correspondent or evidence has changed. Read the current offer before opening it.');
    s.story.pending=offer.context;const e=eventView(s,offer.context);
    if(api.event)api.event(s,e.id,e.eyebrow,e.title,e.body,e.choices);else{s.event=e;s.paused=true;}
    return good('The decision is open. Nothing has been answered or paid.');
  }
  if(action.startsWith('story-'))return bad('Unknown correspondence instruction.');
  if (action !== 'choice' || !s.event || !Object.hasOwn(STORY_EVENT_CHOICES, s.event.id)) return null;
  // RECOVERY: this single context declaration is reconstructed.
  const context = s.story?.pending;
  if (!context || context.eventId !== s.event.id || s.story.records.some(r => recordKey(byId(r.eventId), r) === recordKey(byId(context.eventId), context))) return bad('This moment has no valid unfinished story context.');
  const definition = byId(context.eventId), choice = definition.choices.find(c => c.id === p?.id);
  if (!choice) return bad('That choice is not available.');
  if (s.ending) return bad('This life has ended.');
  const reason = choiceReason(s, choice, context, api); if (reason) return bad(reason);
  const e = choice.effects || {}, source = at(s, context.sourceSiteId);
  const spent = (e.cost || 0) + (e.payment?.amount || 0) + (e.daughterPayment || 0);
  if (spent) { source.biomass -= spent; s.stats.spent += spent; }
  if (e.payment) { const bank = s.campaign.factions[e.payment.faction]; bank.biomass += e.payment.amount; bank.earned += e.payment.amount; }
  if (e.daughterPayment) { at(s, context.daughterPlaceId).biomass += e.daughterPayment; s.campaign.daughters.find(d => d.id === context.daughterId).earned += e.daughterPayment; }
  if (e.intelSale) {
    const bank = s.campaign.factions[e.intelSale.faction];
    bank.biomass -= e.intelSale.amount; bank.spent += e.intelSale.amount;
    source.biomass += e.intelSale.amount; s.totalGathered += e.intelSale.amount; s.stats.gathered += e.intelSale.amount;
    disclose(s, e.intelSale, source);
  }
  if (e.reveal) disclose(s, e.reveal, source);
  if (e.trust !== undefined) s.trust = clamp(s.trust + e.trust, -100, 100);
  if (e.exposure !== undefined) s.exposure = clamp(s.exposure + e.exposure, 0, 100);
  for (const [id, delta] of Object.entries(e.relations || {})) s.campaign.factions[id].relation = clamp(s.campaign.factions[id].relation + delta, -100, 100);
  if (e.sibling !== undefined) s.sibling.relation = clamp(s.sibling.relation + e.sibling, -100, 100);
  if (e.perspective !== undefined) s.sibling.perspective.loyalty = clamp(s.sibling.perspective.loyalty + e.perspective, 0, 100);
  if (e.mother !== undefined) s.late.mother.relation = clamp(s.late.mother.relation + e.mother, -100, 100);
  const outcome = render(s, choice.outcome, context);
  if (e.daughter) {
    const daughter = s.campaign.daughters.find(d => d.id === context.daughterId);
    for (const [key, delta] of Object.entries(e.daughter)) daughter[key] = clamp(daughter[key] + delta, 0, 100);
    daughter.history.push({ time: s.elapsed, text: outcome }); daughter.history = daughter.history.slice(-40);
  }
  if (e.stance) s.stance = e.stance;
  if (e.policy) Object.assign(s.campaign.policies, e.policy);
  if (e.reserve !== undefined) source.reserve = e.reserve;
  if (e.imports !== undefined) source.importPriority = e.imports;
  if (e.repair) source.health = Math.min(1, source.health + e.repair);
  s.story.records.push({ eventId: context.eventId, ...(context.evidenceId ? { evidenceId: context.evidenceId } : {}), choiceId: choice.id, time: s.elapsed, sourceSiteId: context.sourceSiteId, focusSiteId: context.focusSiteId, daughterId: context.daughterId, daughterPlaceId: context.daughterPlaceId, contact: context.contact });
  s.story.nextAt = Math.min(MAX_TIME, s.elapsed + STORY_CADENCE[s.campaign.act]); s.story.pending = null;
  s.event = null; s.paused = false; s._carry = 0;
  api.note?.(s, `${render(s, definition.title, context)} ${outcome}`, 'story');
  return good(outcome);
}

export function storyView(s, api = {}) {
  const state = s.story || createStory();
  const pendingDefinition = state.pending ? byId(state.pending.eventId) : null;
  const exitId = pendingDefinition ? [...pendingDefinition.choices].reverse().find(unconditionalExit)?.id : null;
  const quietUntil=storyQuietUntil(s);
  return {
    version: STORY_VERSION,
    quietUntil,quiet:Math.max(0,quietUntil-s.elapsed),
    offers:availableOffers(s,api).map(({definition,context,eventKey})=>({...eventView(s,context),evidence:storyEvidenceDetails(s,context),eventKey,act:definition.act,thread:definition.thread,sourceSiteId:context.sourceSiteId,focusSiteId:context.focusSiteId,daughterId:context.daughterId,available:!s.event&&!s.lifeStory?.pending,disabledReason:s.event||s.lifeStory?.pending?'Resolve or defer the currently open decision first.':'',deadlineAt:null,availableThroughAct:definition.maxAct||definition.act,deadlineText:`No simulated-time reply deadline. This opportunity remains within Act ${definition.maxAct||definition.act} while its actual conditions hold. Moving beyond that chapter or a change in participants can close it. Nothing is accepted or answered by waiting.`})),
    total: STORY_EVENTS.length + STORY_EVENTS.filter(e => e.lifecycle).length * Math.max(0, s.campaign.daughters.length - 1), experienced: state.records.length,
    chapters: [1, 2, 3, 4, 5].map(act => ({ act, total: STORY_EVENTS.filter(e => e.act === act).length, experienced: state.records.filter(r => byId(r.eventId).act === act).length })),
    // Display-only helpers. An exit always avoids material/authority requirements;
    // harmless additionally means literally no authored effect. A refusal may
    // still disappoint someone, so these two facts must not be conflated.
    pending: state.pending ? { ...eventView(s, state.pending), evidence:storyEvidenceDetails(s,state.pending), choices: pendingDefinition.choices.map(c => ({ ...eventView(s, state.pending).choices.find(v => v.id === c.id), disabledReason: choiceReason(s, c, state.pending, api), exit: c.id === exitId, harmless: Object.keys(c.effects || {}).length === 0 })) } : null,
    records: [...state.records].reverse().map(record => {
      const event = byId(record.eventId), choice = event.choices.find(c => c.id === record.choiceId);
      return { eventId: record.eventId, evidence:storyEvidenceDetails(s,record), time: record.time, act: event.act, thread: event.thread, title: render(s, event.title, record), choice: render(s, choice.label, record), outcome: render(s, choice.outcome, record), sourceSiteId: record.sourceSiteId, focusSiteId: record.focusSiteId, daughterId: record.daughterId };
    }),
  };
}

/**
 * Strict v1 story persistence. The only persisted words are whitelisted IDs and
 * the Ilya/Sora enum. Authored UI text is rebuilt from the installed catalogue.
 * A legacy import starts empty; it grants no retroactive relationships or lore.
 * Restoring a pending scene canonicalizes s.event after validating its identity.
 */
export function restoreStory(raw, s, legacy = false, api = {}) {
  const fail = () => { throw new Error('Invalid authored-story memory.'); };
  const exact = (value, keys) => { if (!shape(value, keys) || Object.keys(value).length !== keys.length || keys.some(k => !Object.hasOwn(value, k))) fail(); };
  const numeric = (v, lo, hi) => { if (!number(v, lo, hi)) fail(); return v; };
  const siteId = id => { if (typeof id !== 'string' || !at(s, id)) fail(); return id; };
  if (legacy && (raw === undefined || raw === null)) {
    if (s.event && Object.hasOwn(STORY_EVENT_CHOICES, s.event.id)) fail();
    return { ...createStory(), nextAt: Math.min(MAX_TIME, s.elapsed + STORY_CADENCE[s.campaign.act]) };
  }
  exact(raw, ['version', 'nextAt', 'pending', 'records']);
  if (raw.version !== STORY_VERSION) fail();
  const result = createStory();
  result.nextAt = numeric(raw.nextAt, 0, Math.min(MAX_TIME, s.elapsed + MAX_FUTURE));
  if (!Array.isArray(raw.records) || raw.records.length > STORY_EVENTS.length + 4 * 512) fail();
  const seen = new Set(); let previousTime = 0;
  function restoreContext(value, pending) {
    const event = byId(value?.eventId);
    const keys = pending ? ['eventId', 'openedAt', 'sourceSiteId', 'focusSiteId', 'daughterId', 'daughterPlaceId', 'contact'] : ['eventId', 'choiceId', 'time', 'sourceSiteId', 'focusSiteId', 'daughterId', 'daughterPlaceId', 'contact'];
    exact(value, [...keys, ...(event?.consequence ? ['evidenceId'] : [])]);
    if (!event || event.act > s.campaign.act || seen.has(recordKey(event, value))) fail();
    const sourceSiteId = siteId(value.sourceSiteId), focusSiteId = siteId(value.focusSiteId);
    if (event.consequence) {
      if (typeof value.evidenceId !== 'string' || value.evidenceId.length > 100 || !/^(institution|regional|strategic|settlement|city):[a-z0-9-]+$/.test(value.evidenceId)) fail();
      const evidence = consequenceEvidence(s, event.consequence, value.evidenceId);
      if (pending && !evidence || evidence && evidence.siteId !== focusSiteId) fail();
    } else if (event.siteId ? focusSiteId !== event.siteId : focusSiteId !== sourceSiteId) fail();
    if (event.source === 'place' && sourceSiteId !== focusSiteId) fail();
    // Sensory scenes can precede the first encounter. A later attack replaces
    // Ilya with Sora, but must not rewrite or invalidate that earlier snapshot.
    if (!['Ilya', 'Sora'].includes(value.contact) || pending && value.contact !== (s.flags.visitorLost ? 'Sora' : 'Ilya')) fail();
    const daughter = s.campaign.daughters.find(d => d.id === value.daughterId);
    if (event.daughter ? !daughter || value.daughterPlaceId === null : value.daughterId !== null || value.daughterPlaceId !== null) fail();
    if (value.daughterPlaceId !== null) siteId(value.daughterPlaceId);
    const time = numeric(pending ? value.openedAt : value.time, previousTime, s.elapsed);
    const context = { eventId: event.id, ...(event.consequence ? { evidenceId: value.evidenceId } : {}), ...(pending ? { openedAt: time } : { choiceId: value.choiceId, time }), sourceSiteId, focusSiteId, daughterId: value.daughterId, daughterPlaceId: value.daughterPlaceId, contact: value.contact };
    if (!pending && !event.choices.some(c => c.id === value.choiceId)) fail();
    return context;
  }
  result.records = raw.records.map(value => {
    const record = restoreContext(value, false); seen.add(recordKey(byId(record.eventId), record)); previousTime = record.time; return record;
  });
  if (result.records.length && result.nextAt < previousTime) fail();
  if (raw.pending !== null) {
    result.pending = restoreContext(raw.pending, true);
    const event = s.event;
    if (!event || event.id !== result.pending.eventId || !s.paused || s.ending || !Array.isArray(event.choices) || event.choices.length !== STORY_EVENT_CHOICES[event.id].length || event.choices.some((c, i) => c?.id !== STORY_EVENT_CHOICES[event.id][i])) fail();
    s.event = eventView(s, result.pending);
  } else if (s.event && Object.hasOwn(STORY_EVENT_CHOICES, s.event.id)) fail();
  return result;
}
