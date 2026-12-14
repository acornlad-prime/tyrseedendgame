/** Read-only callbacks from this life's existing records. These are an account,
 * not recovered neural memories, current eyewitnesses, policy changes or buffs.
 * Dated milestones may only use choices already made at that milestone. */
import {predatoryLineage} from './predatory-lineage.js';
const rows = value => Array.isArray(value) ? value : [];
const dated = (value, at) => Number.isFinite(value) && value >= 0 && value <= at;
const origins = {
  hollow: ['The fissure beneath the world', "The first living surface was a film of water in an Antarctic ice-core fissure. Between that film and the later continental body lay every meal and every interval of growth needed to build it."],
  marsh: ['The first occupied water', "The coastal brine film was inhabited before this life began. Native microbes occupied the surfaces where it first fed. Growth later carried the appetite far beyond that small, shared beginning."],
  quarry: ['Before the mineral anchor', "Moisture between moraine grains supported the first life. Rock gave it a surface to occupy, not a meal. The vast scaffold supporting its later anatomy serves the same distinction."],
  reservoir: ['The pressure before the map', "In the station meltwater sample, a retreating wet edge could threaten the whole body. Larger tissue eventually reached beyond it, still dependent on water, food and a supply that could fail."],
};

// Every active authored decision has a distinct historical callback. Amounts
// below describe the choice at the time, never a present reserve or repair.
export const PREDATORY_STORY_CALLBACKS = Object.freeze({
  story_mortar_seam: { theme: 'exposure', title: 'The first exposed edge', choices: {
    seal: "You covered the mortar opening with paid tissue and kept the feeding surface concealed behind it.",
    taste: "You let the feeding tendrils pass through the mortar opening into wet sediment, exposing more of the body.",
    wait: "You left the mortar opening as it was and kept the feeding priority already in force.",
  } },
  story_crown_shadow: { theme: 'exposure', title: 'The outline you chose', choices: {
    camouflage: "You paid to break up the visible collector's outline, then drew the exposed feeding tissue inward.",
    unfold: "You kept the feeding surfaces extended after the collector's outline became detectable.",
    ignore: "You left the visible collector in its existing arrangement, without paying for a refit.",
  } },
  story_rain_count: { theme: 'senses', title: 'The signal under the sleet', choices: {
    broadcast: "Against the sampling frame, you tapped a repeating pattern. The encounter record preserves the technician's answering taps: someone had located your small body, before its later form was known.",
    private: "You listened until footsteps separated from the sleet, then kept still. No signal went back to the technician.",
  } },
  story_quarry_echo: { theme: 'senses', title: 'The boundary you could read', choices: {
    announce: "You read the moraine marker and wrote to the survey office. Its reply remains in the account of that meeting, a record from then rather than a witness present now.",
    private: "You left the moraine marker standing without announcing yourself. The survey boundary remained where you had found it.",
  } },
  story_first_scar: { theme: 'body', title: 'The first wound kept in the account', choices: {
    repair: "You spent 15 kg closing part of the first recorded wound. The scar's record retains both the injury and that paid repair; the branch's later survival must be found in its own history.",
    retain: "You retained the material and left the first scar unrepaired by this choice. Whatever followed for the wound is recorded with the body itself.",
  } },
  story_two_mornings: { theme: 'circulation', title: 'When one morning became two', choices: {
    reserve: "The two commanded hearts reported different mornings. You answered by setting the primary reserve target to 180 kg.",
    flow: "With different mornings arriving from the two hearts, you set the primary reserve target to 40 kg and released more surplus for travel.",
    observe: "You listened to the two hearts' different mornings and left their allocation unchanged.",
  } },
  story_night_timetable: { theme: 'circulation', title: 'The delay inside the body', choices: {
    center: "After considering the early transport timetable, you chose a 240 kg primary reserve target, holding more material near the center.",
    circulate: "You set the primary reserve target to 80 kg after reading the transport timetable, leaving more surplus for distant branches.",
    keep: "You heard the early transport delays and kept the allocation already in force.",
  } },
  story_mara_absence: { theme: 'consequence', title: 'The answer after Leth', choices: {
    city: "In the account of Leth's consumption, you named the city and accepted responsibility. The record kept the loss alongside your answer.",
    harvest: "After consuming Leth, you defended the harvest as your purpose. The account still records consumption, however much the body later grew.",
    retain: "You kept Leth's last recording and offered no public answer. Its voice survives only in the record.",
  } },
  story_hollow_chamber: { theme: 'circulation', title: 'The oldest room in a larger body', choices: {
    keep: "You gave the first hollow a deeper margin by choosing a 500 kg reserve target there.",
    working: "You set the first hollow's reserve target to 80 kg, leaving it an ordinary working branch.",
    visit: "You visited the first hollow and kept its allocation unchanged. It continued to depend on supply and remained vulnerable to loss.",
  } },
  story_mara_missing_weather: { theme: 'consequence', title: 'The gap that remained', choices: {
    gap: "You kept the gap in Leth's weather record, with the explanation of why the station had stopped.",
    smooth: "You asked the archivist to make the progress record continuous after Leth's weather station stopped. The refusal remains beside the request; no observations were added to fill the gap.",
    no_comment: "You left the account of Leth's stopped station to the archive keepers. They preserved the gap without receiving further comment from you.",
  } },
  story_hollow_pocket_map: { theme: 'origin', title: 'The small room in the final map', choices: {
    beginning: "You began the public account with the microscopic life in the ice film, instead of introducing yourself at planetary scale.",
    private: "You kept the first hollow out of the public account. Remembering that choice here preserves its privacy.",
  } },
  story_stone_birth: { theme: 'exposure', title: 'The shelter was not built for you', choices: {
    shade: "You spent tissue to keep the shade under the old sampling equipment. The shelter's makers had not placed it there for the life now growing beneath it.",
    edge: "You extended beyond the sampling equipment's outline, where its shelter no longer covered the edge.",
    remain: "You remained among the cool surfaces beneath the sampling equipment and left the shelter unchanged.",
  } },
  story_water_birth: { theme: 'senses', title: 'What the water carried past', choices: {
    conceal: "At the wet boundary, you paid to grow tissue that made your outline less distinct in the water.",
    surface: "You brought a membrane to the open water. The visible disturbance spread farther than before.",
    listen: "You stayed still at the wet boundary, attending to pressure without reaching beyond it.",
  } },
  story_quarry_remembered_shelter: { theme: 'exposure', title: 'An old shape, newly paid for', choices: {
    shade: "At the heart you held then, you spent 36 kg growing opaque folds from the remembered shelter's pattern. The new tissue was paid for there; the old shelter's material stayed behind.",
    tell: "You included the grain beneath the sampling frame in your public history. Readers could now see that beginning alongside the harm done by the later appetite.",
    private: "You kept the shelter in private memory, without trying to make its present ground take the remembered shape.",
  } },
  story_reservoir_remembered_pressure: { theme: 'circulation', title: 'The reserve chosen after the retreating water', choices: {
    margin: "The memory of retreating water led you to set a 750 kg reserve target at the heart you held then.",
    circulate: "Remembering the retreating water, you chose a 90 kg reserve target and left more surplus available to circulate.",
    remember: "You recalled the retreating water and kept the reserve target already in force.",
  } },
});
const continuation = {
  exposure: "That decision belongs to the earlier body. At later feeding fronts, reach still exposes tissue that needs its own paid protection.",
  senses: "Continental senses reach farther, while another being's private life remains beyond what detection alone can tell you.",
  body: "Repair in the larger body still draws its material from sources that survive and can supply it.",
  circulation: "The record gives the allocation chosen then, not material created or the reserve setting in force today. Across planetary distances, holding a local margin still leaves less for a distant need.",
  consequence: "The body may retain useful tissue and grow far larger. None of it can answer for the independent people whose lives ended.",
  origin: "The chosen account of the beginning remains beside the later anatomy, rather than being replaced by it.",
};
const entry = (id, title, text, at, receipts, theme) => ({ id: `lineage-${id}`, title, text, at, receipts, theme });

function firstContact(s, at, current) {
  const c = s.visitorCustody, consumed = s.encounterConsumption;
  if (c && dated(c.capturedAt, at)) {
    const resolved = dated(c.resolvedAt, at), outcome = resolved ? c.state : 'held';
    const text = {
      held: "You took the first visitor alive into custody. At capture they retained their life and identity; this dated entry establishes neither their location now nor any later outcome.",
      consumed: "The visitor was alive when captured. You later processed them, ending the life that had continued in custody.",
      incorporated: "After holding the visitor alive, you incorporated living neural tissue. Their independent identity ended then. Signals later used by the body do not restore that person as someone who can answer.",
      released: "The first visitor was alive on release. The record retains the earlier capture and makes no claim about their survival afterward.",
    }[outcome];
    if (text) return entry('first-contact', 'The first person within reach', text, resolved ? c.resolvedAt : c.capturedAt, [{ owner: 'visitorCustody', sourceId: c.sourceId, at: resolved ? c.resolvedAt : c.capturedAt }], 'consequence');
  }
  if (consumed && (dated(consumed.at, at) || current && consumed.legacy)) return entry('first-contact', 'The first person within reach', "The encounter account records consumption of the first visitor. Their body became material for yours, an outcome unchanged by the scale you later reached.", consumed.at, [{ owner: 'encounterConsumption', sourceId: consumed.sourceId, at: consumed.at }], 'consequence');
  const contact = s.firstContact;
  if (dated(contact?.resolvedAt, at) && ['display', 'observe', 'withdraw'].includes(contact.choice)) return entry('first-contact', 'The first person outside the body', contact.choice === 'display' ? "The first visitor saw where the early body lived. Concealing later growth could not remove that witnessed knowledge. This entry records the encounter, without claiming the witness is still alive." : "In the early encounter, you observed or withdrew without attacking. That departure records neither a promise governing later feeding nor the visitor's eventual fate.", contact.resolvedAt, [{ owner: 'firstContact', choice: contact.choice, at: contact.resolvedAt }], 'consequence');
  if (current && s.flags?.visitorLost) return entry('first-contact', 'The first absence', "The surviving legacy account ends with the first visitor's failure to return. It retains the loss without assigning a new date, outcome or later speaker.", null, [{ owner: 'flags', field: 'visitorLost' }], 'consequence');
  return null;
}

export function predatoryLineageHistory(s, { at = s.elapsed, current = true } = {}) {
  const cutoff = Number.isFinite(at) ? at : 0, out = [], origin = origins[s.origins?.id];
  if (origin) out.push(entry('origin', origin[0], `${origin[1]} This is the recorded beginning, not a report of that place’s present condition or proof that its original memory tissue survives.`, 0, [{ owner: 'origins', id: s.origins.id }], 'origin'));
  const contact = firstContact(s, cutoff, current); if (contact) out.push(contact);
  const lineage = predatoryLineage(s), source = lineage.source;
  if (source && dated(source.completedAt, cutoff)) {
    const hunt = s.microbialOrigin?.cellular?.predation;
    const capture = lineage.capturedKg > 0 && dated(hunt?.lastOutcome?.at, cutoff)
      ? "The early hunt record includes predator tissue actually captured and losses sustained in its use. The design was put to work."
      : "The design was completed; the record alone cannot establish that a hunt succeeded.";
    out.push(entry('predatory-mesh', 'The hunter once surrounded by hunters', `You paid to grow gripping and sensing tissue in the original microscopic body. ${capture} The design can be expressed again, but the larger body must supply its own tissue, development and fuel. No old prey or surviving anatomy is multiplied by inheritance.`, source.completedAt, [{owner:'microbialOrigin.physiology',siteId:source.siteId,completedAt:source.completedAt,paidKg:source.paidKg}], 'predation'));
  }
  for (const record of rows(s.story?.records)) {
    const definition = PREDATORY_STORY_CALLBACKS[record.eventId];
    if (!definition || !dated(record.time, cutoff)) continue;
    const prefix = `${record.eventId}_`, choice = record.choiceId?.startsWith(prefix) ? record.choiceId.slice(prefix.length) : null, text = definition.choices[choice];
    if (!text) continue;
    out.push(entry(record.eventId, definition.title, `${text} ${continuation[definition.theme]}`, record.time, [{ owner: 'story.records', eventId: record.eventId, choiceId: record.choiceId, at: record.time, sourceSiteId: record.sourceSiteId, focusSiteId: record.focusSiteId }], definition.theme));
  }
  return out;
}

/** At most three compact callbacks; all other decisions remain in Chronicle.
 * Milestone selection is theme-specific, ending selection retains the origin,
 * first contact, learned design and actual primary decision rather than every ledger. */
export function predatoryLineagePassages(s, { at = s.elapsed, context = 'ending', limit = context === 'ending' ? 3 : 1 } = {}) {
  const history = predatoryLineageHistory(s, { at, current: context === 'ending' });
  const latest = history.filter(r => r.id.startsWith('lineage-story_')).sort((a,b) => b.at-a.at || a.id.localeCompare(b.id));
  const origin = history.find(r => r.id === 'lineage-origin'), contact = history.find(r => r.id === 'lineage-first-contact'), mesh = history.find(r => r.id === 'lineage-predatory-mesh');
  // Join the beginning and its first irreversible encounter into one compact
  // passage, leaving room for an actual later decision and inherited hunting.
  const beginning = origin && contact ? {...origin,text:`${origin.text} ${contact.text}`,receipts:[...origin.receipts,...contact.receipts]} : origin || contact;
  const themes = { anchor: ['origin','body','exposure'], cortex: ['circulation','body'], senses: ['senses'], predation: ['consequence','exposure'] }[context] || [];
  const chosen = context === 'ending' ? [beginning, latest[0], mesh, ...latest.slice(1)] : [...(context === 'predation' ? [mesh] : []), ...latest.filter(r => themes.includes(r.theme)), ...(context === 'predation' ? [contact] : []), origin];
  return chosen.filter(Boolean).slice(0, Math.max(0, Math.min(3, Math.floor(limit))));
}
