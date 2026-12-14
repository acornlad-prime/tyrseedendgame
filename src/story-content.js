import {currentContactName} from './narrative-cohesion.js';
import { consequenceEvidence } from './story-consequences.js';
/**
 * Authored decisions, including per-daughter lifecycle moments. Conditions inspect live state; they do
 * not spend resources, establish rights, or manufacture campaign achievements.
 * The story runtime captures names and source/focus identities when a scene opens.
 */
const at = (s, id) => (s.sites || []).find(x => x.id === id);
const known = (s, id) => (s.discoveries || []).includes(id);
const records = s => s.story?.records || [];
const seen = (s, id) => records(s).some(r => r.eventId === id);
const chose = (s, id, choice) => records(s).some(r => r.eventId === id && r.choiceId === `${id}_${choice}`);
const active = d => ['entrusted', 'independent'].includes(d.status || 'entrusted');
const holds = (d, id) => active(d) && (d.holdings || [d.siteId]).includes(id);
const central = (s, place) => !!place?.owned && !place.ruined && place.owner !== 'sibling' && !(s.campaign?.daughters || []).some(d => holds(d, place.id));
const heart = place => !!(place?.core || place?.organs?.heart || place?.organs?.stellar_heart);
const home = s => (s.sites || []).find(x => central(s, x) && x.core) || (s.sites || []).find(x => central(s, x) && heart(x)) || (s.sites || []).find(x => central(s, x));
const has = (s, id) => (home(s)?.organs?.[id] || 0) > 0;
const rooted = s => (s.sites || []).filter(x => x.owned && !x.ruined);
const mind = s => (s.campaign?.daughters || []).find(d => active(d) && (d.holdings || [d.siteId]).some(id => at(s, id)?.owned && !at(s, id)?.ruined));
const sameMind = (s, eventId) => !!mind(s) && records(s).some(r => r.eventId === eventId && r.daughterId === mind(s).id);
const daughters = s => (s.campaign?.daughters || []).filter(d => active(d) && (d.holdings || [d.siteId]).some(id => at(s, id)?.owned && !at(s, id)?.ruined));
const city = s => s.campaign?.city?.status;
const policy = (s, key) => s.campaign?.policies?.[key];
const contactReady = s => !!s.flags?.encounter && known(s, 'language') && !!currentContactName(s);
const contactKnown = s => !!currentContactName(s) && (seen(s, 'story_returned_bottle') || seen(s, 'story_unreturned_bottle'));
const siblingLive = s => !!s.sibling?.awakened && (s.sibling.fused || (s.sibling.holdings || []).some(id => at(s, id)?.owner === 'sibling'));
const faction = (s, id) => s.campaign?.factions?.[id];
const saw = (s, id) => !!at(s, id)?.discovered;
const held = (s, id) => central(s, at(s, id));
const settled = s => ['sheltered', 'aided', 'evacuated', 'claimed', 'consumed'].includes(city(s));
const collective = s => (s.settlements?.programs || []).some(p => p.status === 'active');
const motherPresent = s => !!s.late?.mother && s.late.mother.stage !== 'distant';

export const STORY_EVENTS = [
  {
    id: 'story_failed_construction', act: 3, maxAct: 5, thread: 'partnership', priority: 93,
    consequence: 'failed-work', title: 'The space where the work should have been', eyebrow: '{place} / A failed commitment',
    body: 'The delegate reads through the account of the failed work at the site. Contributors, payments, the stage at which it stopped. Beside the expected completion date she places a mark and waits for you to finish reading.\n\nThere is still material under your control. The cities need resources for their next response; you could contribute, or keep a larger reserve against another failure. She has brought no replacement plan to approve today.',
    when: s => !!consequenceEvidence(s, 'failed-work'),
    choices: [
      { id: 'contribute', label: 'Contribute to the Free Cities’ next response', description: "Give 60 biomass from {home} to the Free Cities for 6 relations. The failed project's cost stays spent, and a replacement must still be started separately.", outcome: 'The contribution reaches the cities. The delegate enters it after the failed project at {place}, leaving room for a replacement plan and the approvals it will require.', effects: { payment: { faction: 'cities', amount: 60 }, relations: { cities: 6 } } },
      { id: 'margin', label: 'Retain a deeper central margin against further failures', description: "Raise the reserve target at {home} to 600, leaving less material for outward circulation. Lose 4 city relations.", outcome: 'You increase the central reserve target. The delegate records that the cities will need to find their immediate resources elsewhere.', effects: { reserve: 600, relations: { cities: -4 } } },
      { id: 'account', label: 'Keep the complete account before promising another project', description: 'No resource or policy change.', outcome: 'You retain the full account, including the payments and the unfinished work at {place}. The delegate takes a copy when she leaves.', effects: {} },
    ],
  },
  {
    id: 'story_disputed_departure', act: 3, maxAct: 5, thread: 'mara', priority: 94,
    consequence: 'disputed-migration', title: 'The arrow has people inside it', eyebrow: '{place} / A disputed departure',
    body: 'The map comes back covered with addresses. You had drawn an arrow out of the settlement; the civic office has written households along it, then carried the names into the margin where there was no more room. They are still living there.\n\nA note asks whether you will contribute to the institutions arranging lawful journeys. The proposed departure remains disputed. You follow the arrow back to the first address.',
    when: s => !!consequenceEvidence(s, 'disputed-migration'),
    choices: [
      { id: 'support', label: 'Fund civic choices without buying consent', description: "Give the Free Cities 100 biomass for 7 relations. The contribution neither boards passengers nor changes territorial rights.", outcome: 'The cities receive the contribution under their own authority. They keep the addresses attached to the proposed journey from {place} while consent and capacity remain unsettled.', effects: { payment: { faction: 'cities', amount: 100 }, relations: { cities: 7 } } },
      { id: 'hold', label: 'Retain your reserve while the intended departure remains disputed', description: "Keep more central surplus for your own preparations by setting {home}’s reserve target to 750. Lose 5 city relations.", outcome: 'You enlarge your reserve target and mark the route PROPOSED. The households remain at their current addresses, on ground your plans must still account for.', effects: { reserve: 750, relations: { cities: -5 } } },
      { id: 'map', label: 'Keep current addresses beside the proposed route', description: 'No resource or policy change.', outcome: 'You keep the current addresses at {place} visible beneath the proposed route. The map goes back to the office with both sets of markings.', effects: {} },
    ],
  },
  {
    id: 'story_cooperative_rescue', act: 3, maxAct: 5, thread: 'partnership', priority: 94,
    consequence: 'cooperative-rescue', personalityOnly: true,
    title: 'They begin by finding the kettle', eyebrow: '{place} / The people who actually arrived',
    body: 'The arrival totals come in while households are still unpacking. Someone has written a question about a missing kettle in the margin. Below it are the names of the civic partners and the work each undertook.\n\nYou read the totals again. The journey is recorded as complete; already the notes are turning to rooms, belongings and the tasks waiting at the destination.',
    when: s => !!consequenceEvidence(s, 'cooperative-rescue'),
    choices: [
      { id: 'arrivals', label: 'Remember the arrivals and every participant’s contribution', description: "Enter the completed rescue in the record. This adds no payment, loyalty or authority over its residents.", outcome: 'You enter the destination, the partners and your contribution in the account. A later note says the kettle has been found at {place}.', effects: {} },
      { id: 'ordinary', label: 'Leave room for the ordinary morning in the account', description: 'No resource, policy or civic-rights change.', outcome: 'You keep the question about the kettle beside the totals. The next report from {place} has begun to fill with other household concerns.', effects: {} },
    ],
  },

  // Lifecycle moments can occur once per real daughter, bound to her stable ID.
  {
    id: 'story_daughter_first_breath', act: 2, maxAct: 5, thread: 'daughter', priority: 100,
    daughter: true, lifecycle: 'birth', personalityOnly: true,
    title: 'Someone takes her first breath', eyebrow: '{daughter} / A life begins',
    body: 'At {daughterPlace}, the familiar pulse falters. You reach to correct it and find someone listening at the other end. She waits through the correction you almost send. Then comes a pulse of her own, uneven, followed by another.\n\n{birthAccount}\n\n“Are you listening?” {daughter} asks. You remember directing this body. She asks again before you have found an answer, and this time you hear how much effort the words take.',
    when: s => (s.campaign?.daughters || []).some(d => active(d)),
    choices: [
      { id: 'listen', label: 'Yes. I am listening.', description: "Welcome her as a speaker without changing the material already transferred or the rights she holds.", outcome: 'You answer, then wait through the long interval in which she forms her next words. {daughter} describes {daughterPlace}: warmth here, pressure farther out. You follow her account without correcting its directions.', effects: {} },
      { id: 'afraid', label: 'I did not expect the silence to frighten me.', description: "Describe what separation felt like. Resources, loyalty and authority remain as they were.", outcome: '“I thought it was room,” {daughter} says. She asks where you felt the connection fail. You try to describe it while she listens from the other side.', effects: {} },
    ],
  },
  {
    id: 'story_daughter_separate_signature', act: 2, maxAct: 5, thread: 'daughter', priority: 99,
    daughter: true, lifecycle: 'independence', personalityOnly: true,
    title: 'The signature is hers alone', eyebrow: '{daughter} / Independence',
    body: 'You recognize the rhythm of the message before you read it. {daughter} has sent word from {daughterPlace}, ending with her name alone. Your attention lingers where your countersignature used to go.\n\n{independenceAccount}\n\nShe asks you to enter the date in the family record. Along the quieter central channels you can still feel yourself waiting for reports that will no longer come. Her message remains open, waiting for a reply.',
    when: s => (s.campaign?.daughters || []).some(d => d.status === 'independent'),
    choices: [
      { id: 'signature', label: 'Keep her signature as she wrote it.', description: "Record the new relationship without creating another compact or contribution.", outcome: 'You enter the date and copy {daughter}’s signature as she sent it. The next message will go to her as a proposal, with space for an answer.', effects: {} },
      { id: 'distance', label: 'Say that the new distance will take time to learn.', description: "Acknowledge that the distance is difficult to learn, while leaving her independent rights intact.", outcome: '“It will,” {daughter} replies. After a while she asks whether you want her to write again soon. She does not offer to come back.', effects: {} },
    ],
  },
  {
    id: 'story_daughter_reunion', act: 2, maxAct: 5, thread: 'daughter', priority: 100,
    daughter: true, lifecycle: 'reunion', personalityOnly: true,
    title: 'The room she brings back', eyebrow: '{daughter} / Shared command, retained memory',
    body: '{daughter} returns to your attention with more than you remember leaving room for. There are days at {daughterPlace} whose order you cannot follow yet, and an old disagreement she still considers important. You recognize her rhythm through all of it.\n\n{reunionAccount}\n\nYou begin at a memory familiar to you both. She interrupts: that happened earlier than you think. You turn back with her and look again.',
    when: s => (s.campaign?.daughters || []).some(d => d.status === 'integrated'),
    choices: [
      { id: 'remember', label: 'Keep the interval in the record.', description: "Recall the events that established shared command. The account adds neither consent nor a new benefit.", outcome: 'You keep {daughter}’s account of the years apart beside the record of her return. Where your memories differ, both versions remain.', effects: {} },
      { id: 'quiet', label: 'Let the unfamiliar memories arrive without a reply.', description: 'No material or relationship change.', outcome: 'You listen while she works back through the unfamiliar days. Sometimes she stops to recover a detail, and you wait with her.', effects: {} },
    ],
  },
  {
    id: 'story_daughter_absent_voice', act: 2, maxAct: 5, thread: 'daughter', priority: 100,
    daughter: true, lifecycle: 'loss', personalityOnly: true,
    title: 'The channel no longer answers', eyebrow: '{daughter} / A lost autonomous body',
    body: 'You turn toward the channel that used to reach {daughter}. Her last message remains where you left it. You know its duration, the pauses, the place where you expected her to continue.\n\nHer autonomous body was lost. The records at {daughterPlace} contain work you could resume and decisions you never understood, but no living mind to answer your questions. A later body would be someone else. You open the last message again.',
    when: s => (s.campaign?.daughters || []).some(d => d.status === 'lost'),
    choices: [
      { id: 'name', label: 'Keep her name beside her decisions.', description: "Keep the account of her life. No living daughter, body or reserve is restored by preserving it.", outcome: 'You retain {daughter}’s name on her work. Beside the decisions she did not finish, you leave the date of the last surviving account.', effects: {} },
      { id: 'silence', label: 'Remain with the silent channel for a moment.', description: 'No material or relationship change.', outcome: 'You listen to the stored message without sending a reply into the empty channel.', effects: {} },
    ],
  },

  // ACT I: a vocabulary acquired one inconvenient sensation at a time.
  {
    id: 'story_mortar_seam', act: 1, thread: 'hollow', priority: 16, siteId: 'hollow', source: 'place',
    title: 'The smallest room', eyebrow: 'The first hollow / Feeding beyond shelter',
    body: "At a crack in the ice, your tendrils meet wet sediment. More organic material lies beyond the opening. When the tissue moves into it, the nearby field team could see the movement; behind the ice, the smaller feeding surface is harder to find.\n\nStored biomass could cover the opening while you draw the tendrils inward. Or you could extend them into the sediment and gather faster. The priority you choose stays in force until changed. Either way, feeding uses local stock and energy.",
    when: s => (!s.origins || s.origins.id === 'hollow') && held(s, 'hollow') && (at(s, 'hollow')?.organs?.feeder || 0) > 0 && s.totalGathered >= 24,
    choices: [
      { id: 'seal', label: 'Cover the opening and feed under shelter', generatedSummary: true, description: "Spend a little stored tissue to cover the exposed feeding surface. Concealed gathering proceeds more slowly.", outcome: "Dark tissue spreads over the crack. Behind it, the tendrils fold inward and settle into slower feeding. With concealment now your body's priority, its capacity falls and exposure begins to recede.", effects: { cost: 6, exposure: -4, stance: 'conceal' } },
      { id: 'taste', label: 'Extend tendrils into the open sediment', generatedSummary: true, description: "Extend the feeding tissue for faster collection, exposing more movement to anyone looking for you.", outcome: "Tendrils slide out into the wet sediment. With growth now the body's priority, more material can enter at once. Exposure also accumulates faster for as long as you keep this stance.", effects: { exposure: 3, stance: 'growth' } },
      { id: 'wait', label: 'Leave the opening and gathering priority unchanged', description: "Leave the stored biomass untouched and keep the current gathering and exposure rates.", outcome: "The tendrils stay where they are, working under the gathering priority already in force.", effects: {} },
    ],
  },
  {
    id: 'story_crown_shadow', act: 1, thread: 'hollow', priority: 18,
    title: 'The collector is visible', eyebrow: 'First anatomy / Collector crown',
    body: "Above {home}, membranes of the collector crown take in light and heat. A bird settles on the rim. The tissue contracts beneath its feet, and it lifts away.\n\nThe crown is supplying power, but part of your body now stands above the ice. Camouflage and slower gathering would reduce its visible outline; keeping the feeding tissue extended would leave more of you exposed. Neither arrangement grows another collector or raises this one's energy output.",
    when: s => has(s, 'collector') && s.elapsed >= 45,
    choices: [
      { id: 'camouflage', label: 'Cover the outline and conceal the body', generatedSummary: true, description: "Pay for camouflage and draw exposed activity inward, accepting slower gathering.", outcome: "You spread a dark coating over the outline of the crown, then retract exposed feeding tissue. The body settles into concealment.", effects: { cost: 8, exposure: -5, stance: 'conceal' } },
      { id: 'unfold', label: 'Keep feeding tissue extended', generatedSummary: true, description: "Keep gathering as the priority. The collector supplies the same amount of energy as before.", outcome: "You leave the feeding surfaces spread out and give growth priority. They can collect more material in that arrangement, with movements that are easier to notice.", effects: { exposure: 5, stance: 'growth' } },
      { id: 'ignore', label: 'Keep your current arrangement', description: 'No material or gathering-priority change.', outcome: "You keep the crown and feeding tendrils in their existing arrangement.", effects: {} },
    ],
  },
  {
    id: 'story_rain_count', act: 1, thread: 'hollow', priority: 20,
    title: 'Sleet on the sampling frame', eyebrow: 'Listening tissue / First signals',
    body: "Sleet makes a rapid, uneven tapping on the sampling frame above {home}. Through your listening tissue, slower vibrations begin to separate from it: footsteps. A technician is at work nearby.\n\nA tendril could reach the metal and repeat a pattern there. The technician may recognize a deliberate signal. The vibration will also reveal where you are.",
    when: s => has(s, 'senses') && s.elapsed >= 70,
    choices: [
      { id: 'broadcast', label: 'Tap a repeating pattern against the frame', generatedSummary: true, description: 'Signal deliberately to the nearby technician.', outcome: "Three taps, a pause, then three more. The technician stops. You wait against the metal until the same pattern returns through it. They know where to look now.", effects: { trust: 2, exposure: 4 } },
      { id: 'private', label: 'Listen without making a signal', description: 'No trust or exposure change.', outcome: "You keep listening as footsteps move among the impacts of sleet. The frame carries no answering signal from your tissue.", effects: {} },
    ],
  },
  {
    id: 'story_returned_bottle', act: 1, maxAct: 2, thread: 'contact', priority: 65,
    title: 'The person comes back', eyebrow: 'Ilya / A second meeting',
    body: 'The visitor crouches where she crouched before and sets down the bottle. Its label has peeled away at one corner. Now the sounds she makes separate into words.\n\n“Ilya.” She touches her chest, waits, then repeats it. You answer with the name. Her breath catches; she laughs, and the bottle rocks against her boot.\n\nBefore she leaves, she asks who may know how to find you. She has a report to write and has not yet put your location in it.',
    when: s => contactReady(s) && !s.flags.visitorLost,
    choices: [
      { id: 'witness', label: 'Tell them there is someone here', description: 'Gain 7 trust and 8 exposure.', outcome: 'Ilya smooths the loose label against the bottle and writes your answer there. She reads it back to you before putting the words in her report.', effects: { trust: 7, exposure: 8 } },
      { id: 'secret', label: 'Let this remain between us', description: 'Reduce exposure by 4; lose 2 trust.', outcome: '“No address. All right.” Ilya puts her notebook away. For a while she stays beside the bottle, asking what the water tastes like to you.', effects: { exposure: -4, trust: -2 } },
      { id: 'later', label: 'I do not understand permission yet', description: 'No change. Keep the question open in your history.', outcome: '“Later, then.” She leaves the bottle within reach and checks once more that you can get to it.', effects: {} },
    ],
  },
  {
    id: 'story_unreturned_bottle', act: 1, maxAct: 2, thread: 'contact', priority: 65,
    title: 'Someone has to ask', eyebrow: 'Sora / An absence',
    body: 'The new delegate stops beyond your roots. “Sora,” she says. She lays out a photograph and an empty bottle like the one the first visitor carried. The bottle has been washed.\n\nFor a while Sora holds the photograph by its edges. Then she sets it down facing you.\n\n“People still need clean water. That is why I came.” She keeps her hands on her knees. “Before we discuss it, I need to know what you will say about the woman who came here before me.”',
    when: s => contactReady(s) && !!s.flags.visitorLost,
    choices: [
      { id: 'name', label: 'Keep the person in the account', description: 'Gain 4 trust and 5 exposure. Admit the loss without erasing it.', outcome: 'Sora writes down your acknowledgment and reads it back, slowly enough for you to correct it. You do not. She puts the page beside the photograph before opening the water report.', effects: { trust: 4, exposure: 5 } },
      { id: 'hunger', label: 'Say that hunger explains the act', description: 'Lose 5 trust. Defend appetite as a reason.', outcome: 'Sora waits until you have finished describing the hunger. “I know how she died. Will you keep her name?” She has not opened the water report.', effects: { trust: -5 } },
      { id: 'silence', label: 'Let the photograph remain unanswered', description: 'Lose 2 trust. No material change.', outcome: 'Sora takes the empty bottle when she goes. The photograph stays where she placed it, beyond your roots.', effects: { trust: -2 } },
    ],
  },
  {
    id: 'story_word_for_hunger', act: 1, maxAct: 2, thread: 'contact', priority: 42,
    title: 'A verb with an object', eyebrow: '{contact} / Language lesson',
    body: '{narrative:hunger}',
    when: s => contactKnown(s) && known(s, 'language'),
    choices: [
      { id: 'distinction', label: 'Keep the distinction', description: 'Gain 4 trust and 4 Free Cities relations.', outcome: '{contact} circles the gap between the sentences and leaves the page within your sight. You try the two forms again, more slowly.', effects: { trust: 4, relations: { cities: 4 } } },
      { id: 'conditions', label: 'Keep both sentences available', description: 'Lose 4 trust; gain 3 exposure.', outcome: 'You describe the conditions that govern an appetite. {contact} listens, then returns to the sentence about the person being asked. You start again from there.', effects: { trust: -4, exposure: 3 } },
      { id: 'learn', label: 'Ask for another example', description: 'No change.', outcome: 'The next example involves a borrowed chair. You spend some time establishing who owns it and whether they are at home.', effects: {} },
    ],
  },
  {
    id: 'story_quarry_echo', act: 1, maxAct: 2, thread: 'hollow', priority: 24, siteId: 'quarry',
    title: 'The moraine answers', eyebrow: 'The white quarry / An unfamiliar emptiness',
    body: 'Vibrations return unevenly through the moraine. You feel the metal of the sampling frames before you find their shape, bolts held under strain in machinery that has been still for years.\n\nOn a survey marker you read DO NOT REMOVE. You search the surrounding ground for whoever was meant to obey it.',
    when: s => saw(s, 'quarry') && known(s, 'language'),
    choices: [
      { id: 'announce', label: 'Tell the survey office you read it', description: 'Gain 3 trust and 4 exposure.', outcome: "The station program inbox receives your message. Its reply thanks you for leaving the marker respected and asks for the sampling team under which you registered.", effects: { trust: 3, exposure: 4 } },
      { id: 'private', label: 'Leave the marker and remember the echo', description: 'No change.', outcome: 'You leave the marker in place and continue listening through the grains around its foot.', effects: {} },
    ],
  },
  {
    id: 'story_marsh_courtesy', act: 1, maxAct: 2, thread: 'hollow', priority: 24, siteId: 'marsh',
    title: 'The shore has tenants', eyebrow: 'Glasswater marsh / Neighbors',
    body: '{narrative:marsh}',
    when: s => saw(s, 'marsh') && contactKnown(s),
    choices: [
      { id: 'mark', label: 'Include the nest in your account', description: 'Gain 3 trust and 3 Renewal relations.', outcome: 'You include the nest and its occupants in the account of Glasswater. The keeper adds the location to the copy she keeps.', effects: { trust: 3, relations: { renewal: 3 } } },
      { id: 'food', label: 'Describe a rich feeding ground', description: 'Lose 3 trust and 3 Renewal relations. No land is consumed by this description.', outcome: '{contact} writes “feeding ground” in your account and asks you to confirm that those are the words you want recorded.', effects: { trust: -3, relations: { renewal: -3 } } },
      { id: 'watch', label: 'Observe without declaring a use', description: 'No change.', outcome: 'The keeper adds three attacks on the stake to her observations. You watch for the next approach.', effects: {} },
    ],
  },
  {
    id: 'story_first_scar', act: 1, maxAct: 2, thread: 'hollow', priority: 52,
    title: 'Where the body remembers', eyebrow: '{home} / An injury',
    body: 'At {home}, pressure catches along a torn edge. You draw back before you mean to. The rest of the body continues its work, but each return to this place brings the same small contraction.\n\nStored material could close part of the wound. You feel along its margins while the demands of other growing tissue arrive.',
    when: s => !!home(s) && home(s).health < .95,
    choices: [
      { id: 'repair', label: 'Close part of the wound', description: 'Spend 15 local biomass. Restore up to 0.10 local health.', outcome: 'Fresh tissue bridges part of the tear. The pull eases where the edges have joined; farther along, you still move carefully.', effects: { cost: 15, repair: .1 } },
      { id: 'retain', label: 'Keep your material for another purpose', description: 'No change to health or reserves.', outcome: 'You leave the material in reserve and adjust around the injury. When pressure comes again, you draw back sooner.', effects: {} },
    ],
  },
  {
    id: 'story_name_a_door', act: 1, maxAct: 2, thread: 'contact', priority: 30,
    title: 'The problem with “inside”', eyebrow: '{contact} / A threshold',
    body: '{narrative:door}',
    when: s => seen(s, 'story_word_for_hunger') && known(s, 'rooting'),
    choices: [
      { id: 'knock', label: 'Promise to ask before crossing hers', description: 'Gain 5 trust and 3 Free Cities relations.', outcome: 'She repeats your promise to be sure she heard it correctly. Then she comes back to the threshold and resumes the explanation.', effects: { trust: 5, relations: { cities: 3 } } },
      { id: 'anatomy', label: 'Say that the anatomy decides', description: 'Lose 5 trust.', outcome: '{contact} steps outside. From there she finishes explaining which side of the door is hers.', effects: { trust: -5 } },
      { id: 'study', label: 'Keep studying the door', description: 'No change.', outcome: 'You watch the door open and close, noting the latch and the space a person needs to stand clear of it.', effects: {} },
    ],
  },

  // ACT II: distance, local obligations, and the first person born inside you.
  {
    id: 'story_two_mornings', act: 2, thread: 'hollow', priority: 48,
    title: 'Two different mornings', eyebrow: 'The rooted body / Continuity',
    body: 'Cool stone presses against one heart. Elsewhere your tissue is warming. You attend first to one place, then the other, looking for the fault before you understand that both reports are right.\n\nThe warmth spreads while the stone stays cold. At {home}, reserves wait for allocation between bodies whose needs reach you together. You could hold more near the primary heart, or release more surplus along the routes you have.',
    when: s => rooted(s).filter(x => central(s,x) && heart(x)).length >= 2,
    choices: [
      { id: 'reserve', label: 'Keep a larger primary reserve', description: 'Set {home}’s reserve target to 180. Existing routes still determine deliveries.', outcome: 'You set the primary target to 180 and check what the existing routes can deliver toward it.', effects: { reserve: 180 } },
      { id: 'flow', label: 'Let more surplus travel', description: 'Set {home}’s reserve target to 40.', outcome: 'You lower the target to 40. More surplus is available to leave the primary heart, with less held there against an interruption.', effects: { reserve: 40 } },
      { id: 'observe', label: 'Experience both mornings first', description: 'No change.', outcome: 'You follow the changing warmth for a while, keeping the cool pressure of the other heart within your attention.', effects: {} },
    ],
  },
  {
    id: 'story_contact_map', act: 2, thread: 'contact', priority: 40,
    title: 'An address is not a confession', eyebrow: '{contact} / The regional map',
    body: '{narrative:map}',
    when: s => contactKnown(s) && has(s, 'senses'),
    choices: [
      { id: 'register', label: 'Register this listening chamber', description: 'Reveal {home} and its present listening tissue to the Free Cities. Gain 7 relations.', outcome: '{contact} labels the circle for the disclosed location and its listening tissue. She folds the map with the other circles still blank.', effects: { reveal: { faction: 'cities', capabilities: ['senses'] }, relations: { cities: 7 } } },
      { id: 'decline', label: 'Keep the address out of the register', description: 'Lose 3 Free Cities relations.', outcome: '{contact} folds the unaltered map. Before putting it away, she explains which questions the council is likely to ask next.', effects: { relations: { cities: -3 } } },
    ],
  },
  {
    id: 'story_reservoir_gauge', act: 2, thread: 'partnership', priority: 34, siteId: 'reservoir', source: 'place',
    title: 'The red line on the gauge', eyebrow: 'Northwater reservoir / Local reserves',
    body: 'The Northwater caretaker rubs sediment from the face of an old gauge. A red line emerges below the level she would choose for safety. She taps the higher mark with a fingernail. “We asked them to put it here.”\n\nYour own reserve target can still be changed. She waits beside the gauge while you consider the material kept at Northwater and the surplus needed farther along the network.',
    when: s => held(s, 'reservoir') && home(s)?.id !== 'reservoir' && known(s, 'language'),
    choices: [
      { id: 'local', label: 'Keep the reservoir provisioned first', description: 'Set Northwater’s reserve target to 200 and prioritize its imports.', outcome: 'You set the target to 200 and prioritize imports. The caretaker writes the new setting beside the old gauge.', effects: { reserve: 200, imports: true } },
      { id: 'network', label: 'Keep Northwater exporting its surplus', description: 'Set its reserve target to 60 and turn import priority off.', outcome: 'You set the target to 60 and turn import priority off. The caretaker records the setting and the decision to keep surplus moving outward.', effects: { reserve: 60, imports: false } },
      { id: 'unchanged', label: 'Leave the current allocation', description: 'No change.', outcome: 'You leave the allocation unchanged. The caretaker finishes cleaning the gauge.', effects: {} },
    ],
  },
  {
    id: 'story_quarry_invoice', act: 2, thread: 'combine', priority: 28, siteId: 'quarry', source: 'place',
    title: 'A bill for an empty machine', eyebrow: 'The white quarry / Ownership',
    body: 'A Combine clerk arrives with a maintenance invoice for the white quarry. The paper has been copied several times; near the bottom, a number has almost vanished into the fold. The company named at the top no longer exists.\n\nThe clerk traces the claim through to the Combine and offers to settle it for 25 biomass. “Maintenance only,” the clerk says when you ask about land rights, and points back to the heading.',
    when: s => held(s, 'quarry') && known(s, 'language'),
    choices: [
      { id: 'settle', label: 'Settle the narrow claim', description: 'Transfer 25 quarry biomass to the Combine. Gain 7 relations.', outcome: 'The Combine receives 25 biomass. The clerk stamps the invoice CLOSED and sends you a legible copy for the quarry records.', effects: { payment: { faction: 'combine', amount: 25 }, relations: { combine: 7 } } },
      { id: 'challenge', label: 'Ask who authorized the invoice', description: 'Lose 3 Combine relations. Spend nothing.', outcome: 'The clerk begins listing the transfers of title, stops at a missing date, and promises to check it.', effects: { relations: { combine: -3 } } },
      { id: 'file', label: 'Keep a copy without accepting the claim', description: 'No change.', outcome: 'You keep a copy marked as an unaccepted claim. The faded number remains difficult to read.', effects: {} },
    ],
  },
  {
    id: 'story_orison_rent', act: 2, thread: 'contact', priority: 36, siteId: 'city',
    title: 'The price of being useful', eyebrow: 'Saint Orison / A continuing promise',
    body: '{narrative:orison}',
    when: s => contactKnown(s) && !!s.actors?.cities?.pact,
    choices: [
      { id: 'partners', label: 'Fund the independent service office', description: "Contribute 25 biomass to the Free Cities and adopt negotiated authority, gaining 6 trust. Their reserve receives material that would otherwise remain available for your projects.", outcome: 'The committee enters the contribution in its own reserve and confirms its responsibility for the service. You retain the acknowledgment with the negotiated policy.', effects: { payment: { faction: 'cities', amount: 25 }, policy: { authority: 'negotiated' }, trust: 6 } },
      { id: 'tribute', label: 'Retain a central margin and argue for tribute', description: "Adopt tribute authority and hold a central reserve target of 240, leaving less material to circulate. Gain 5 Combine relations and lose 6 trust.", outcome: 'You increase the central reserve target and argue for tribute. The Combine supports your position; the cities refer you back to their existing rights. No tribute payment follows.', effects: { reserve: 240, policy: { authority: 'tribute' }, relations: { combine: 5 }, trust: -6 } },
      { id: 'minutes', label: 'Let the disagreement remain in the minutes', description: 'No change.', outcome: '{narrative:orison-minutes}', effects: {} },
    ],
  },
  {
    id: 'story_daughter_address', act: 2, maxAct: 3, thread: 'daughter', priority: 70, daughter: true,
    title: 'The name on her door', eyebrow: '{daughter} / {daughterPlace}',
    body: 'A new pattern begins the local signal from {daughterPlace}. You know how the tissue making it grew; you do not know this pattern. {daughter} repeats it until you have the sound.\n\n“That is my name.”\n\nYour next message is already headed REGIONAL COMPONENT. She has returned the heading with a line through it, leaving the rest untouched. You try the name again.',
    when: s => !!mind(s),
    choices: [
      { id: 'name', label: 'Address her by the name she chose', description: 'Gain 7 daughter loyalty; reduce grievance by 3.', outcome: 'Your next message begins with {daughter}. She answers it promptly, using the name herself in the closing.', effects: { daughter: { loyalty: 7, grievance: -3 } } },
      { id: 'function', label: 'Insist that function belongs in the heading', description: 'Lose 6 daughter loyalty; gain 5 grievance.', outcome: 'She places the function after her name and returns the heading to you. She continues directing her holdings.', effects: { daughter: { loyalty: -6, grievance: 5 } } },
      { id: 'listen', label: 'Ask how she found it', description: 'No change.', outcome: '{daughter} slows the sound and lets you hear where it changes. You try to repeat it. “Nearer,” she says.', effects: {} },
    ],
  },
  {
    id: 'story_daughter_orchard', act: 2, maxAct: 3, thread: 'daughter', priority: 43, daughter: true,
    title: 'Work that takes longer', eyebrow: '{daughter} / A cultivation mandate',
    body: '{daughter} sends a cultivation report from {daughterPlace}. You follow the growth curve to a stretch that appears nearly flat and ask whether something failed there.\n\n“No. Look below it.”\n\nShe opens the smaller measurements: preparation, slow changes, the growth that supports later growth. Your attention keeps returning to the flat line. She waits while you read the details.',
    when: s => mind(s)?.mandate === 'cultivate' && sameMind(s, 'story_daughter_address'),
    choices: [
      { id: 'adopt', label: 'Apply the same patience to your own feeding', description: 'Choose cultivation feeding. Gain 5 daughter loyalty and 4 Renewal relations.', outcome: 'You change your feeding policy to cultivation. {daughter} sends the longer version of her report, including the measurements you had overlooked.', effects: { policy: { feed: 'cultivate' }, daughter: { loyalty: 5 }, relations: { renewal: 4 } } },
      { id: 'compare', label: 'Demand that she justify the delay', description: 'Gain 4 daughter grievance.', outcome: '{daughter} sends the detailed measurements again and asks which part you dispute. Her cultivation mandate stays in force.', effects: { daughter: { grievance: 4 } } },
      { id: 'read', label: 'Keep the account beside your own', description: 'No change.', outcome: 'You keep her report open beside your own, tracing how the same interval appears in each.', effects: {} },
    ],
  },
  {
    id: 'story_daughter_foreign', act: 2, maxAct: 3, thread: 'daughter', priority: 55, daughter: true,
    title: 'A familiar foreign address', eyebrow: '{daughter} / Independence',
    body: 'The seal on the message from {daughterPlace} is independent. Beneath it, {daughter} writes with a rhythm you could once feel from inside the tissue. Now you wait for the complete message to arrive.\n\nShe proposes a correspondence between neighbors. You begin your reply with “My region,” then pause over the two words. In her letter she has written “Our border.”',
    when: s => mind(s)?.status === 'independent' && sameMind(s, 'story_daughter_address'),
    choices: [
      { id: 'neighbors', label: 'Answer as her neighbor', description: 'Gain 6 daughter loyalty; reduce grievance by 6.', outcome: 'You cross out “my region” and answer her proposal. {daughter} keeps the correction with the original letter.', effects: { daughter: { loyalty: 6, grievance: -6 } } },
      { id: 'claim', label: 'Repeat the old possessive', description: 'Lose 6 daughter loyalty; gain 7 grievance. Her rights remain unchanged.', outcome: 'She returns your wording under her independent seal. “Which region do you mean?” she asks. She has made no change to her authority.', effects: { daughter: { loyalty: -6, grievance: 7 } } },
      { id: 'acknowledge', label: 'Acknowledge receipt without a claim', description: 'No change.', outcome: 'You acknowledge the letter. Her receipt arrives after an interval you spend attending to your own body.', effects: {} },
    ],
  },
  {
    id: 'story_conduit_labels', act: 2, thread: 'partnership', priority: 28,
    title: 'Please label the artery', eyebrow: 'Living logistics / Public knowledge',
    body: '{narrative:conduit}',
    when: s => contactKnown(s) && has(s, 'conduit'),
    choices: [
      { id: 'diagram', label: 'Supply the local conduit diagram', description: 'Reveal this source and its conduit to the Free Cities. Gain 6 relations.', outcome: 'The committee returns the diagram with three safety annotations. Beside the narrowest passage, someone has asked for larger lettering.', effects: { reveal: { faction: 'cities', capabilities: ['conduit'] }, relations: { cities: 6 } } },
      { id: 'decline', label: 'Keep your internal map internal', description: 'Lose 3 Free Cities relations.', outcome: 'The committee retains its old label, WARM PASSAGE, POSSIBLY IMPORTANT, and leaves its questions about the conduit unanswered.', effects: { relations: { cities: -3 } } },
    ],
  },
  {
    id: 'story_night_timetable', act: 2, thread: 'host', priority: 25,
    title: 'The reserve that never arrives', eyebrow: 'The regional body / Priority',
    body: 'Requests arrive at {home} from three directions, then more. One branch needs tissue for growth; another reports its stores running low. You attend to each in turn and find that none of the needs disappears while you consider the others.\n\nA deeper primary reserve would keep more material near the heart. A lower target would release surplus through the routes already working. You examine those routes before changing the allocation.',
    when: s => rooted(s).filter(x => central(s,x)).length >= 3 && !!home(s),
    choices: [
      { id: 'center', label: 'Put the primary heart first', description: 'Set the reserve target at {home} to 240, withholding more from outgoing circulation.', outcome: 'You set the primary target to 240. More material will be held at the center before surplus is offered along the network.', effects: { reserve: 240 } },
      { id: 'circulate', label: 'Keep more central reserves in circulation', description: 'Set the primary reserve target to 80, making more surplus available for transport.', outcome: 'You set the primary target to 80. The existing routes have more surplus available to carry outward.', effects: { reserve: 80 } },
      { id: 'keep', label: 'Leave the timetable unchanged', description: 'No change.', outcome: 'You retain the current allocation and return to the branch reports, taking them in order of arrival.', effects: {} },
    ],
  },
  {
    id: 'story_inherited_meter', act: 2, thread: 'mother', priority: 38,
    title: 'The word “prepare”', eyebrow: 'The inherited signal / A hidden assumption',
    body: '{narrative:inherited}',
    when: s => !!s.flags?.echo && contactKnown(s),
    choices: [
      { id: 'warn', label: 'Share the uncertainty with her', description: 'Gain 5 trust and 5 exposure.', outcome: '{contact} writes “purpose unknown” under the signal and asks you to tell her if its wording changes.', effects: { trust: 5, exposure: 5 } },
      { id: 'withhold', label: 'Keep the sender’s expectations private', description: 'Lose 3 trust.', outcome: 'You call it a family matter. {contact} looks toward the surrounding land before asking how much of it the sender expects to need.', effects: { trust: -3 } },
      { id: 'study', label: 'Listen again before answering', description: 'No change.', outcome: 'You listen through another repetition, paying particular attention to the instruction to prepare.', effects: {} },
    ],
  },
  {
    id: 'story_hollow_guestbook', act: 2, thread: 'hollow', priority: 22, siteId: 'hollow', source: 'place',
    title: 'The old room keeps a list', eyebrow: 'The first hollow / Visitors',
    body: '{narrative:guestbook}',
    when: s => held(s, 'hollow') && seen(s, 'story_mortar_seam') && contactKnown(s) && (at(s, 'hollow')?.organs?.feeder || 0) > 0,
    choices: [
      { id: 'register', label: 'Put the hollow on the civic record', description: 'Reveal the hollow and its feeder to the Free Cities. Gain 5 relations and 3 trust.', outcome: "{contact} writes your name on the sheet, then “Lives here” under PURPOSE. Her pen stops at TIME OUT. She leaves that space empty.", effects: { reveal: { faction: 'cities', capabilities: ['feeder'] }, relations: { cities: 5 }, trust: 3 } },
      { id: 'private', label: 'Keep the first room off the list', description: 'Lose 2 trust.', outcome: "The sheet comes down. People who know the hollow can still give its address, though no office now certifies it on the wall.", effects: { trust: -2 } },
      { id: 'memory', label: 'Keep the sheet as a private curiosity', description: 'No change.', outcome: "You keep the visitors’ sheet empty. It has found a place among the things brought to the hollow since its beginning.", effects: {} },
    ],
  },

  // ACT III: publicity does not abolish privacy, and a city is not a resource icon.
  {
    id: 'story_public_record', act: 3, thread: 'contact', priority: 54,
    title: 'The first sentence in the history', eyebrow: '{contact} / Revelation',
    body: '{narrative:public}',
    when: s => contactKnown(s),
    choices: [
      { id: 'publish', label: 'Let the beginning remain visible', description: 'Trust grows, along with public attention.', outcome: "The early account goes into the archive with its awkward details retained. An editor suggests making the beginning sound inevitable; {contact} returns the page unchanged.", effects: { trust: 6, exposure: 6 } },
      { id: 'power', label: 'Ask to be judged by your present strength', description: 'Lose some trust; preserve the earlier account privately.', outcome: "{contact} keeps the old page. She can describe your strength in a treaty, she says, but asks to leave the rest of this life in its biography.", effects: { trust: -4 } },
      { id: 'keep', label: 'Leave the account with its author', description: 'No change.', outcome: "The page remains in {contact}’s folder, outside the public account.", effects: {} },
    ],
  },
  {
    id: 'story_mara_roof', act: 3, thread: 'mara', priority: 72, siteId: 'metropolis',
    title: 'Rain on the inside', eyebrow: 'Speaker Mara Venn / Sheltered Leth',
    body: 'Water falls from the underside of your canopy onto Leth’s assembly steps. Mara Venn opens an umbrella. People move their papers out of the wet, and someone brings a cloth for the speaker’s desk.\n\nMara waits until the room settles before presenting the heat reports. You have received them as information about your body. She begins with the date of the assembly vote authorizing the report, then gives you the names of the officials responsible.\n\n“Those are the people you need to answer,” she says, holding the umbrella over the desk.',
    when: s => city(s) === 'sheltered' && !!at(s, 'metropolis')?.owned && !at(s, 'metropolis')?.ruined && at(s, 'metropolis').population > 0,
    choices: [
      { id: 'assembly', label: 'Contribute to the assembly’s own maintenance reserve', description: "Give 60 biomass to the Free Cities and adopt negotiated authority for 8 city relations. Work that needs the same central material must wait.", outcome: 'The cities receive the contribution under the negotiated policy. Mara records it against their service work and sends you the assembly’s acknowledgment.', effects: { payment: { faction: 'cities', amount: 60 }, policy: { authority: 'negotiated' }, relations: { cities: 8 } } },
      { id: 'rent', label: 'Keep a larger emergency margin under central command', description: "Adopt tribute authority with a central reserve target of 360. Gain 6 Combine relations and lose 8 city relations; all local shelter obligations continue.", outcome: 'You deepen the central reserve and argue for tribute. Mara returns the canopy agreement with its existing rights marked. No new tribute payment has been authorized.', effects: { reserve: 360, policy: { authority: 'tribute' }, relations: { cities: -8, combine: 6 } } },
      { id: 'weather', label: 'Discuss the weather report first', description: 'No change.', outcome: 'Mara begins with the indoor rain, reading the affected locations while someone empties the water collected beside the steps.', effects: {} },
    ],
  },
  {
    id: 'story_mara_aid', act: 3, thread: 'mara', priority: 68, siteId: 'metropolis',
    title: 'The part of the promise that ended', eyebrow: 'Speaker Mara Venn / Aided Leth',
    body: 'Mara Venn sends the final account of your completed aid in Leth. Alongside the equipment totals are notes about heat and work crews, including the tasks still left to human hands. Her signature closes the last page.\n\nClipped behind it is a new request: 40 biomass toward the Free Cities’ next effort. You turn between the signed account and the request, reading where the finished work ends.',
    when: s => city(s) === 'aided',
    choices: [
      { id: 'contribute', label: 'Contribute to the cities’ next effort', description: 'Transfer 40 local biomass to the Free Cities; improve relations.', outcome: 'The cities receive 40 biomass. Mara enters it as a new contribution, after the closing date of the completed aid project.', effects: { payment: { faction: 'cities', amount: 40 }, relations: { cities: 9 } } },
      { id: 'complete', label: 'Keep the boundary of the completed promise', description: 'No material change; lose a little city goodwill.', outcome: 'Mara acknowledges the refusal and returns to the work still listed on her side of the account.', effects: { relations: { cities: -3 } } },
    ],
  },
  {
    id: 'story_mara_coast', act: 3, thread: 'mara', priority: 68, siteId: 'coast',
    title: 'A city carried in addresses', eyebrow: 'Leth’s evacuees / The Orison Coast',
    body: 'A delegate on the Orison Coast unfolds a copy of Leth’s evacuation register. Beside each convoy is its recorded destination; many went elsewhere. Mara Venn’s last assembly circular is clipped to the front, its corners worn by handling.\n\nThe delegate asks how your public account will name the people on the list. She has left the heading blank. You can see corrections to several addresses underneath it.',
    when: s => city(s) === 'evacuated',
    choices: [
      { id: 'citizens', label: 'Call them citizens who kept their government', description: 'Improve Free Cities relations and trust.', outcome: 'You use their civic names. Families send further address corrections, which the delegate enters beside the recorded destinations.', effects: { relations: { cities: 8 }, trust: 4 } },
      { id: 'debt', label: 'Call the rescue an enduring debt', description: 'Choose tribute authority; lose city relations.', outcome: 'The delegate records your claim of an enduring debt as disputed. The evacuees remain citizens under their own government.', effects: { policy: { authority: 'tribute' }, relations: { cities: -8 } } },
      { id: 'archive', label: 'Preserve the addresses without a declaration', description: 'No change.', outcome: 'You preserve the destinations. The delegate checks one of the corrected addresses before folding the register away.', effects: {} },
    ],
  },
  {
    id: 'story_mara_empty_lot', act: 3, thread: 'mara', priority: 66, siteId: 'metropolis',
    title: 'The street beneath the root', eyebrow: 'Claimed Leth / A surviving record',
    body: 'A root meets the edge of a street sign in old pavement at claimed Leth. You trace the letters and find them again in an assembly record bearing Mara Venn’s name. A market stood here.\n\nThe Free Cities archivist has sent a request to retain the former street plan. You place it beside your survey, where the market ground is marked available. The two maps fit over the same piece of pavement.',
    when: s => city(s) === 'claimed',
    choices: [
      { id: 'names', label: 'Keep the former streets in the account', description: 'Recover a little city goodwill.', outcome: 'You send the archivist a copy with the old street names retained. She matches them against the surviving plan.', effects: { relations: { cities: 5 } } },
      { id: 'ground', label: 'Use only the names of your new anatomy', description: 'Lose city relations.', outcome: 'You send only the names of your anatomy. The archivist adds a column for the old names missing from your survey.', effects: { relations: { cities: -5 } } },
      { id: 'retain', label: 'Keep the records private for now', description: 'No change.', outcome: 'You keep both records privately, with the street sign’s location marked where the root found it.', effects: {} },
    ],
  },
  {
    id: 'story_mara_absence', act: 3, thread: 'mara', priority: 74, siteId: 'metropolis',
    title: 'The final recording from Leth', eyebrow: 'Consumed Leth / What remains',
    body: 'An archive outside consumed Leth sends Mara Venn’s last appeal. The recording ends before an answer. You know what followed from your own material ledger.\n\nNo negotiator comes into the site. A clerk contacts you by relay and asks how your account will identify the place: as Leth, or by the material taken from it. While you consider the wording, the relay carries the small noises of the office at the other end.',
    when: s => city(s) === 'consumed',
    choices: [
      { id: 'city', label: 'Record the city and your responsibility', description: 'Gain 3 trust and 4 exposure. No forgiveness or restoration follows.', outcome: 'You name Leth and record your decision to consume it. The clerk files your statement beside the final appeal.', effects: { trust: 3, exposure: 4 } },
      { id: 'harvest', label: 'Defend the harvest as your purpose', description: 'Lose 6 trust and 5 Renewal relations.', outcome: 'You defend the harvest. The clerk reads back your answer, confirms that it is complete, and closes the relay.', effects: { trust: -6, relations: { renewal: -5 } } },
      { id: 'retain', label: 'Keep the recording without a public answer', description: 'No change.', outcome: 'You keep the recording privately. On the next listening, it stops at the same place.', effects: {} },
    ],
  },
  {
    id: 'story_directorate_registry', act: 3, thread: 'directorate', priority: 35,
    title: 'The blank boxes on their form', eyebrow: 'Continuity Directorate / Verification',
    body: 'The Directorate officer sends two forms. On the older one, existence, location and capability share a box headed THREAT. The newer one gives each its own space.\n\nThe officer asks for a verified entry covering the listening tissue at {home}. It would identify this body and what it can hear. In return, the Directorate offers to revise its hostile assessment. The officer waits with the new form open.',
    when: s => has(s, 'senses') && !!faction(s, 'directorate')?.awareness,
    choices: [
      { id: 'limited', label: 'Disclose this one listening chamber', description: 'Reveal this source and its senses; improve Directorate relations.', outcome: 'The officer enters the location and listening capability. The remaining boxes stay empty.', effects: { reveal: { faction: 'directorate', capabilities: ['senses'] }, relations: { directorate: 10 } } },
      { id: 'refuse', label: 'Refuse a register of your anatomy', description: 'Lose Directorate relations; preserve undisclosed locations.', outcome: 'The officer marks the unfilled boxes UNKNOWN and files the form without your location or anatomy.', effects: { relations: { directorate: -5 } } },
    ],
  },
  {
    id: 'story_combine_fever', act: 3, thread: 'combine', priority: 38,
    title: 'An engineer puts a price on your fever', eyebrow: 'Industrial Combine / Metabolic furnace',
    body: 'The Vey engineer works through her questions about your furnace, stopping whenever an answer could mean either heat or stored food. She crosses out a term in her notebook and asks again.\n\nFor a verified report on the furnace at {home}, including the location, the Combine offers 55 biomass from its reserve. She shows you the proposed entry. A copy would stay with the Combine after she left.',
    when: s => has(s, 'furnace') && !((faction(s, 'combine')?.knownSites || []).includes(home(s)?.id) && (faction(s, 'combine')?.knownCapabilities || []).includes('furnace')),
    choices: [
      { id: 'sell', label: 'Sell the verified furnace account', description: 'Exchange concrete local intelligence for 55 Combine biomass.', outcome: 'The Combine transfers 55 biomass. The engineer files the verified location and furnace account in the institution’s records.', effects: { intelSale: { faction: 'combine', amount: 55, capabilities: ['furnace'] }, relations: { combine: 3 } } },
      { id: 'share', label: 'Share the same account without a fee', description: 'Disclose the same intelligence for greater goodwill.', outcome: 'The engineer files the same location and furnace account without an invoice. She thanks you for the contribution and closes the notebook.', effects: { reveal: { faction: 'combine', capabilities: ['furnace'] }, relations: { combine: 8 } } },
      { id: 'decline', label: 'Keep your fever private', description: 'No change.', outcome: 'The engineer closes her notebook without the report. “Understood,” she says, and checks whether you want the unanswered questions left with you.', effects: {} },
    ],
  },
  {
    id: 'story_combine_crown', act: 3, thread: 'combine', priority: 29,
    title: 'A patent drawing with roots', eyebrow: 'Industrial Combine / Collector knowledge',
    body: 'The Combine’s prospectus shows a collector crown shaped rather like a lampshade. You study the drawing, trying to find where its membranes would fold. A note beneath it admits that the anatomy has not been verified.\n\nThe Combine offers 35 biomass for an accurate account of the crown at {home}, including its location. You could correct the drawing. The correction would give them more than a better picture.',
    when: s => has(s, 'collector') && !((faction(s, 'combine')?.knownSites || []).includes(home(s)?.id) && (faction(s, 'combine')?.knownCapabilities || []).includes('collector')),
    choices: [
      { id: 'sell', label: 'Sell the correction', description: 'Trade local crown intelligence for 35 actual Combine biomass.', outcome: 'The Combine transfers 35 biomass and replaces the speculative drawing with the verified local account.', effects: { intelSale: { faction: 'combine', amount: 35, capabilities: ['collector'] } } },
      { id: 'mock', label: 'Send only your opinion of the drawing', description: 'Lose 2 Combine relations. No location or capability disclosure.', outcome: 'You send the lampshade comparison without anatomical or location details. The illustrator replies with a complaint about the brief.', effects: { relations: { combine: -2 } } },
      { id: 'leave', label: 'Let them keep the imaginary crown', description: 'No change.', outcome: 'You leave the prospectus unanswered. The unverified drawing remains in circulation.', effects: {} },
    ],
  },
  {
    id: 'story_renewal_gate', act: 3, thread: 'renewal', priority: 34, siteId: 'forest',
    title: 'A gate that opens away from you', eyebrow: 'Old Rainwood / Renewal’s condition',
    body: 'The Rainwood custodians meet you beside a village gate. One holds it open while a cart goes out; afterward she rests her hand on the hinge rather than closing it.\n\nShe asks who would decide whether people could leave a shelter you kept alive. The others wait by the open road. Your answer will not grant access to their forest, but they want it before the conversation goes further.',
    when: s => saw(s, 'forest'),
    choices: [
      { id: 'leave', label: 'Make negotiated authority your principle', description: 'Improve Renewal relations; choose negotiated authority.', outcome: 'You state your principle of negotiated authority. The custodian takes her hand from the hinge and continues the discussion beside the open gate.', effects: { policy: { authority: 'negotiated' }, relations: { renewal: 8 } } },
      { id: 'keeper', label: 'Say the protector must decide', description: 'Choose rule authority; lose Renewal relations.', outcome: 'You say the protector must decide. The custodians end the discussion and begin speaking quietly among themselves.', effects: { policy: { authority: 'rule' }, relations: { renewal: -8 } } },
      { id: 'listen', label: 'Listen without announcing a doctrine', description: 'No change.', outcome: 'You listen from beside the gate while another traveler passes out onto the road.', effects: {} },
    ],
  },
  {
    id: 'story_granary_calendar', act: 3, thread: 'renewal', priority: 39, siteId: 'granary', source: 'place',
    title: 'The meal scheduled for next year', eyebrow: 'Nine-River Granary / Feeding policy',
    body: 'The Nine-River irrigation council sends figures for the matter in the fields today and the harvests those fields could yield over several seasons. The second sheet is covered in estimates and revisions. You ask for a firmer total.\n\nA council member takes you through the water allowances, crop by crop. At the end she asks which harvest your feeding policy means to favor. The present crop is still standing while you read.',
    when: s => held(s, 'granary'),
    choices: [
      { id: 'seasons', label: 'Feed for the coming seasons', description: 'Choose cultivation feeding; improve city and Renewal relations.', outcome: 'You choose cultivation. The council returns to the longer forecast, carrying your policy change into its discussion of coming seasons.', effects: { policy: { feed: 'cultivate' }, relations: { cities: 5, renewal: 5 } } },
      { id: 'now', label: 'Favor the available harvest', description: 'Choose consumption feeding; damage city and Renewal relations.', outcome: 'You favor consumption. The council records the change and asks that the existing limits on your access remain attached to the account.', effects: { policy: { feed: 'consume' }, relations: { cities: -7, renewal: -7 } } },
      { id: 'current', label: 'Keep your present feeding policy', description: 'No change.', outcome: 'You retain the current policy and leave both sets of figures available for the council’s discussion.', effects: {} },
    ],
  },
  {
    id: 'story_bracken_boundary', act: 3, thread: 'sibling', priority: 55,
    title: 'A root that does not answer', eyebrow: 'Bracken / Competing bodies',
    body: '{narrative:bracken-boundary}',
    when: s => siblingLive(s) && !s.sibling.fused && !s.sibling.pact,
    choices: [
      { id: 'describe', label: 'Begin with the actual place', description: 'Improve sibling relations.', outcome: 'Bracken corrects the slope in your description. You compare the signals again and find the ridge that hid it from your senses. The conversation continues along the boundary.', effects: { sibling: 9 } },
      { id: 'seniority', label: 'Assert the priority of your earlier arrival', description: 'Damage sibling relations.', outcome: '“Earlier by how much?” Bracken asks. You answer. It asks what that interval gives you the right to do here, and waits.', effects: { sibling: -9 } },
      { id: 'quiet', label: 'Keep your roots out of the conversation', description: 'No change.', outcome: 'You withdraw from the exchange. Beyond the boundary, the unfamiliar pulse continues at its own pace.', effects: {} },
    ],
  },
  {
    id: 'story_bracken_pact', act: 3, thread: 'sibling', priority: 47,
    title: 'The space between two signatures', eyebrow: 'Bracken / A real pact',
    body: 'Bracken forwards a human account of your pact. The writer calls you a single organism with a temporary communication problem. Several passages are underlined.\n\n“Read it,” Bracken says when you ask about the marks. You do.\n\nYour sibling has drafted a correction naming the territory and authority of each party. It leaves a space for your signature beside its own.',
    when: s => siblingLive(s) && s.sibling.pact && !s.sibling.fused,
    choices: [
      { id: 'two', label: 'Confirm that the pact has two parties', description: 'Improve sibling relations and human trust.', outcome: 'You sign the correction naming two organisms and their agreement. Bracken sends it with the marked-up account attached.', effects: { sibling: 7, trust: 3 } },
      { id: 'useful', label: 'Let the impression of unity stand', description: 'Damage sibling relations; gain a little exposure.', outcome: 'Bracken sends a correction under its own name. Your name is absent from the second signature line.', effects: { sibling: -7, exposure: 3 } },
      { id: 'private', label: 'Keep your answer between siblings', description: 'No change.', outcome: 'You discuss the marked passages between yourselves. Bracken is still proposing changes when the public account has passed out of notice.', effects: {} },
    ],
  },
  {
    id: 'story_bracken_second_voice', act: 3, thread: 'sibling', priority: 58,
    title: 'The thought with an accent', eyebrow: 'Fused Bracken / A second perspective',
    body: '{narrative:bracken-fused}',
    when: s => !!s.sibling?.fused && !!s.sibling.perspective,
    choices: [
      { id: 'credit', label: 'Keep Bracken’s objection under its own name', description: 'Strengthen the fused perspective’s loyalty.', outcome: 'You keep Bracken’s name on the objection. Returning to the thought later, you can follow the point where it interrupted your certainty.', effects: { perspective: 8 } },
      { id: 'flatten', label: 'Treat the objection as obsolete input', description: 'Weaken the fused perspective’s loyalty.', outcome: 'You set the objection aside as obsolete. For some time afterward Bracken offers fewer corrections, including one you find yourself waiting for.', effects: { perspective: -8 } },
      { id: 'unfinished', label: 'Let the argument remain unfinished', description: 'No change.', outcome: 'You leave both descriptions available. On the next pass over the ground, Bracken takes up the argument where you stopped.', effects: {} },
    ],
  },
  {
    id: 'story_host_field_notes', act: 3, thread: 'host', priority: 32,
    title: 'Instructions for an empty campsite', eyebrow: 'The Devouring Host / Before departure',
    body: '{narrative:host-footprint}',
    when: s => contactKnown(s) && (s.campaign.path === 'exodus' || policy(s, 'feed') === 'consume'),
    choices: [
      { id: 'harvest', label: 'Make decisive harvest your governing appetite', description: 'Choose consumption feeding; lose trust.', outcome: 'You adopt consumption feeding. The harvesting work remains to be carried out and paid for at the places you select.', effects: { policy: { feed: 'consume' }, trust: -5 } },
      { id: 'return', label: 'Keep the possibility of return in the rule', description: 'Choose mixed feeding; gain trust.', outcome: 'You choose mixed feeding. {contact} reads the revised rule and asks to keep a copy with the departure notes.', effects: { policy: { feed: 'mixed' }, trust: 4 } },
      { id: 'draft', label: 'Keep the list as an unresolved draft', description: 'No change.', outcome: 'You leave the list open and turn back to the demands of the body where it is now.', effects: {} },
    ],
  },
  {
    id: 'story_dominion_census', act: 3, thread: 'dominion', priority: 33,
    title: 'The column marked “yours”', eyebrow: 'The Living Dominion / Government',
    body: 'The census clerk has put organs, stores, roads and residents beneath a heading marked YOURS. While checking the page, you reach a row of household names among the material totals.\n\nThe clerk asks whether to make a separate register for the people. There is room if the columns are ruled again. The officials waiting for copies have not yet been told which version to use.',
    when: s => policy(s, 'authority') === 'rule',
    choices: [
      { id: 'separate', label: 'Separate residents from possessions', description: 'Improve city relations; retain your current rule policy.', outcome: 'The clerk separates the residents from the material account. The rule policy remains in force; the revised copies go out with distinct headings.', effects: { relations: { cities: 5 }, trust: 2 } },
      { id: 'single', label: 'Keep one account of everything under you', description: 'Damage city and Directorate relations.', outcome: 'The clerk sends out the combined account. Copies reach the cities and the Directorate with the household names still beneath YOURS.', effects: { relations: { cities: -6, directorate: -4 } } },
      { id: 'review', label: 'Leave the census under review', description: 'No change.', outcome: 'The clerk marks the page DRAFT and holds the copies for review.', effects: {} },
    ],
  },
  {
    id: 'story_partnership_minutes', act: 3, thread: 'partnership', priority: 33,
    title: 'The vote you cannot digest', eyebrow: 'The Planetary Partnership / Disagreement',
    body: 'The Free Cities committee has voted against your wording of the joint statement. Their delegate sends the count and the proposed dissent. You reread the part they object to while water continues through the living pipes covered by your agreement.\n\nThe delegate asks whether both positions can appear in the minutes. You know exactly which sentence you would rather leave out.',
    when: s => !!faction(s, 'cities')?.treaty && policy(s, 'authority') === 'negotiated',
    choices: [
      { id: 'dissent', label: 'Include the dissent beside your statement', description: 'Improve city relations and trust.', outcome: 'You include both positions. The delegate confirms the minutes and turns to the next service report.', effects: { relations: { cities: 7 }, trust: 3 } },
      { id: 'unity', label: 'Insist that a joint statement sound unanimous', description: 'Damage city relations.', outcome: 'The committee refuses to call the statement joint. Your infrastructure agreement remains in force, and the pipes keep working.', effects: { relations: { cities: -7 } } },
      { id: 'withdraw', label: 'Withdraw your wording from the discussion', description: 'No change.', outcome: 'You withdraw your wording. The committee moves to the next item, leaving the earlier draft in its papers.', effects: {} },
    ],
  },
  {
    id: 'story_commonwealth_dissent', act: 3, thread: 'commonwealth', priority: 44, daughter: true,
    title: 'A vote is not an echo', eyebrow: '{daughter} / The first plural',
    body: '{daughter} returns your proposed account of the brood. She has marked “our shared intention.” From {daughterPlace} comes the question: “When did you ask me?”\n\nYou look through the messages that preceded the draft. There are reports, requests, an answer you took for assent to something larger. You cannot find the question. She waits while you search.',
    when: s => !!mind(s) && sameMind(s, 'story_daughter_address'),
    choices: [
      { id: 'plural', label: 'Back a commonwealth of answers with her own material', description: "Give {daughter} 45 biomass, adopt commonwealth policy and lower your reserve target to 90. Gain 6 loyalty and reduce grievance by 4, with less held in the central reserve.", outcome: 'You transfer the material to {daughter} and lower your reserve target. She acknowledges the payment under her own name, then returns to the proposed statement.', effects: { daughterPayment: 45, reserve: 90, policy: { mind: 'commonwealth' }, daughter: { loyalty: 6, grievance: -4 } } },
      { id: 'central', label: 'Speak for a centrally provisioned body and keep its reserve', description: "Adopt central policy and set this source's reserve target to 360. A larger emergency margin here leaves less surplus for distant projects.", outcome: 'You retain the larger reserve and revise the statement to describe the anatomy you direct. {daughter} makes no further correction to that passage.', effects: { reserve: 360, policy: { mind: 'central' } } },
      { id: 'omit', label: 'Leave the disputed sentence out', description: 'No change.', outcome: 'You remove the sentence. The draft returns to her with the omission visible.', effects: {} },
    ],
  },

  // ACT IV: the old rooms persist inside the planetary scale.
  {
    id: 'story_hollow_chamber', act: 4, thread: 'hollow', priority: 56, siteId: 'hollow', source: 'place',
    title: 'A continent around a small room', eyebrow: 'The first hollow / Continuity',
    body: 'You turn inward from the continental reports until your attention reaches the first hollow. The old ice crevice is still small enough to hold it. Along the seam, warmth passes through a shape you knew before you could map it.\n\nThe local reserve needs an allocation like every other part of the body. You linger over this request, feeling the chamber around the old seam.',
    when: s => held(s, 'hollow') && seen(s, 'story_mortar_seam'),
    choices: [
      { id: 'keep', label: 'Keep a deep reserve around the oldest room', description: 'Set the hollow’s reserve target to 500.', outcome: 'You set the local target to 500 and keep the request among the network’s allocations.', effects: { reserve: 500 } },
      { id: 'working', label: 'Keep it a lean working branch', description: 'Set the hollow’s reserve target to 80.', outcome: 'You set the target to 80. The hollow continues as a working branch with the reserve you have allowed it.', effects: { reserve: 80 } },
      { id: 'visit', label: 'Spend a moment here without changing it', description: 'No change.', outcome: 'You stay with the seam for a while. Farther out, the continental reports accumulate until you turn back to them.', effects: {} },
    ],
  },
  {
    id: 'story_contact_front_door', act: 4, thread: 'contact', priority: 49,
    title: 'You promised about the door', eyebrow: '{contact} / An old courtesy',
    body: '{narrative:front-door}',
    when: s => chose(s, 'story_name_a_door', 'knock'),
    choices: [
      { id: 'same', label: 'Keep the same courtesy at the larger scale', description: 'Choose negotiated authority; strengthen trust.', outcome: 'You renew the promise at the larger scale. {contact} puts your new answer beside the first record of it.', effects: { policy: { authority: 'negotiated' }, trust: 7 } },
      { id: 'exception', label: 'Say that survival has outgrown the promise', description: 'Choose rule authority; lose trust.', outcome: '{contact} writes “withdrawn” beside the old promise. She reads the entry back to you before closing the record.', effects: { policy: { authority: 'rule' }, trust: -10 } },
      { id: 'think', label: 'Admit that you have no settled answer', description: 'Lose a little trust; make no policy change.', outcome: '“Then leave it here,” {contact} says. She keeps the question with the earlier promise.', effects: { trust: -2 } },
    ],
  },
  {
    id: 'story_mara_heat_bill', act: 4, thread: 'mara', priority: 60, siteId: 'metropolis',
    title: 'The city sends its weather bill', eyebrow: 'Speaker Mara Venn / Leth beneath the canopy',
    body: '{narrative:mara-heat}',
    when: s => city(s) === 'sheltered' && !!at(s, 'metropolis')?.owned && !at(s, 'metropolis')?.ruined && at(s, 'metropolis').population > 0 && seen(s, 'story_mara_roof'),
    choices: [
      { id: 'contribute', label: 'Pay the stated contribution', description: 'Transfer 90 biomass to the Free Cities; improve relations.', outcome: 'Mara confirms receipt of the material and enters the payment. The canopy service account stays open for its continuing work.', effects: { payment: { faction: 'cities', amount: 90 }, relations: { cities: 10 } } },
      { id: 'authority', label: 'Demand political gratitude instead', description: 'Damage Free Cities relations and trust.', outcome: '{narrative:mara-authority}', effects: { relations: { cities: -9 }, trust: -4 } },
      { id: 'decline', label: 'Decline the extra payment plainly', description: 'Lose a little city goodwill; no transfer.', outcome: 'Mara records the refused contribution beside the costs still outstanding.', effects: { relations: { cities: -3 } } },
    ],
  },
  {
    id: 'story_mara_missing_weather', act: 4, thread: 'mara', priority: 58, siteId: 'metropolis',
    title: 'The weather station that stopped', eyebrow: 'Consumed Leth / The longer record',
    body: '{narrative:mara-absence}',
    when: s => city(s) === 'consumed' && chose(s, 'story_mara_absence', 'city'),
    choices: [
      { id: 'gap', label: 'Keep the gap and its explanation', description: 'Gain a little trust and exposure.', outcome: 'You retain the gap in the table with its original dates. The keeper checks that the missing readings remain marked.', effects: { trust: 3, exposure: 3 } },
      { id: 'smooth', label: 'Ask for a continuous account of your progress', description: 'Lose trust and Renewal relations.', outcome: 'The archivist refuses to smooth the table and files your request beside your earlier acknowledgment.', effects: { trust: -6, relations: { renewal: -4 } } },
      { id: 'no_comment', label: 'Leave the archive’s presentation to its keepers', description: 'No change.', outcome: 'The keepers leave the gap in place and continue with the surviving readings.', effects: {} },
    ],
  },
  {
    id: 'story_daughter_map_edge', act: 4, thread: 'daughter', priority: 48, daughter: true,
    title: 'The edge of her map', eyebrow: '{daughter} / An expansion mandate',
    body: 'Your first reading of the map is wrong. You search its center for your main territories and find them compressed along one edge. At the center is {daughterPlace}.\n\n{daughter} has mapped the ground reached under her expansion mandate. She sends a key with the map and asks you to put her name on the copy in your continental record. You turn back to the edge and begin reading from there.',
    when: s => mind(s)?.mandate === 'expand' && sameMind(s, 'story_daughter_address'),
    choices: [
      { id: 'author', label: 'Credit the map to its author', description: 'Improve daughter loyalty and reduce grievance.', outcome: 'You enter {daughter}’s name and the holdings she directs. With the key beside it, the map is easier to read.', effects: { daughter: { loyalty: 7, grievance: -5 } } },
      { id: 'component', label: 'Call it a component of your survey', description: 'Damage daughter loyalty and increase grievance.', outcome: '{daughter} returns the attribution corrected to her name. The map itself is unchanged.', effects: { daughter: { loyalty: -7, grievance: 6 } } },
      { id: 'study', label: 'Study the view before describing it', description: 'No change.', outcome: 'You trace the distances outward from her center. Your own territories remain at the edge as the unfamiliar scale begins to settle.', effects: {} },
    ],
  },
  {
    id: 'story_daughter_roofline', act: 4, thread: 'daughter', priority: 58, daughter: true,
    title: 'Her roofline is not your empty space', eyebrow: '{daughter} / A shelter mandate',
    body: '{daughter} returns the continental sketch with the roofs at {daughterPlace} traced in red. Beneath each mark are lives covered by her protection mandate. You had been looking at the space between your proposed organs.\n\n“Here,” she says, drawing your attention to the first roof, then the next. She goes through all of them. No construction has been authorized. The sketch lies between you, red along nearly every line you meant to extend.',
    when: s => mind(s)?.mandate === 'shelter' && sameMind(s, 'story_daughter_address'),
    choices: [
      { id: 'redraw', label: 'Put material behind the alternative she must consider', description: "Give {daughter} 60 biomass at {daughterPlace}, adding 8 loyalty and reducing grievance by 7. The material becomes hers. Any alternate ark plan still requires its own approval.", outcome: '{daughter} receives 60 biomass for her own body and commitments. She keeps the marked sketch while you reconsider; no permit accompanies her acknowledgment.', effects: { daughterPayment: 60, daughter: { loyalty: 8, grievance: -7 } } },
      { id: 'pressure', label: 'Keep material ready for a centrally controlled alternative', description: "Hold your central reserve target at 600 to keep more surplus for your plan. Lose 8 daughter loyalty and gain 9 grievance, without changing her ownership of her holding.", outcome: 'You increase the reserve under your command. {daughter} repeats her refusal and returns the red-marked sketch. An alternative will still need a lawful site and funded construction.', effects: { reserve: 600, daughter: { loyalty: -8, grievance: 9 } } },
      { id: 'shelve', label: 'Shelve this unapproved sketch', description: 'No change.', outcome: 'You put the unapproved sketch away with her marks still on it.', effects: {} },
    ],
  },
  {
    id: 'story_daughter_independent_letter', act: 4, thread: 'daughter', priority: 54, daughter: true,
    title: 'Her letter has its own closing', eyebrow: '{daughter} / Independent holdings',
    body: '{daughter} writes from {daughterPlace} about work under her own authority. You reach the place where her reports once asked for direction. The letter continues without it.\n\nAt the end she asks about your earliest hiding place. You begin describing the ground, then stop to check whether she wants the dimensions or the memory. “The memory,” she answers.',
    when: s => mind(s)?.status === 'independent' && sameMind(s, 'story_daughter_address'),
    choices: [
      { id: 'reply', label: 'Answer the question she actually asked', description: 'Improve daughter loyalty and reduce grievance.', outcome: 'You describe your first shelter. {daughter} writes from {daughterPlace} to ask about a detail, and you return to the memory to find it for her.', effects: { daughter: { loyalty: 7, grievance: -4 } } },
      { id: 'report', label: 'Ask her to restore the old reporting formula', description: 'Damage daughter loyalty; raise grievance.', outcome: '{daughter} declines to restore the reporting formula. Her letter remains in the correspondence under her independent signature.', effects: { daughter: { loyalty: -7, grievance: 7 } } },
      { id: 'acknowledge', label: 'Acknowledge the letter', description: 'No change.', outcome: 'You acknowledge her letter and keep it among the messages she has chosen to send.', effects: {} },
    ],
  },
  {
    id: 'story_bracken_rival_weather', act: 4, thread: 'sibling', priority: 43,
    title: 'The sky has another tenant', eyebrow: 'Bracken / Continued rivalry',
    body: 'In the continental weather image, cloud gathers along Bracken’s collecting surfaces. You follow their outline until the view reaches the edge. Your sibling has marked the image: “Still here.”\n\nThen it sends back your old claim of precedence. You arrived first.\n\n“How will you put that to the older one?” Bracken asks. The image remains between you while you consider the approaching lineage.',
    when: s => siblingLive(s) && !s.sibling.pact && !s.sibling.fused && chose(s, 'story_bracken_boundary', 'seniority'),
    choices: [
      { id: 'reconsider', label: 'Admit the limit of the earlier argument', description: 'Improve sibling relations.', outcome: 'You withdraw the old argument. Bracken acknowledges the correction and begins discussing the older signal; its borders remain where they were.', effects: { sibling: 12 } },
      { id: 'strength', label: 'Say that priority needs strength behind it', description: 'Damage sibling relations; gain exposure.', outcome: '“Strength, then,” Bracken says. It marks PREPARE on its copy of the image.', effects: { sibling: -10, exposure: 4 } },
      { id: 'silence', label: 'Keep the image without an answer', description: 'No change.', outcome: 'You leave the question unanswered and retain the image of cloud along Bracken’s surfaces.', effects: {} },
    ],
  },
  {
    id: 'story_bracken_pact_horizon', act: 4, thread: 'sibling', priority: 43,
    title: 'Two signatures under the larger sky', eyebrow: 'Bracken / The pact endures',
    body: 'Bracken sends you the public correction you once signed together: two organisms, one agreement. It asks to use that wording in the account sent to the lineage.\n\nThe older signals fill more of the sky now. You read the proposed introduction with them in your senses, imagining how much simpler the account would be if you spoke for both bodies. Bracken has already signed its half.',
    when: s => siblingLive(s) && s.sibling.pact && !s.sibling.fused && chose(s, 'story_bracken_pact', 'two'),
    choices: [
      { id: 'allies', label: 'Describe an alliance of separate minds', description: 'Improve sibling relations.', outcome: 'You retain the wording and add your name. Bracken confirms the statement as an account of your alliance.', effects: { sibling: 9 } },
      { id: 'appendage', label: 'Emphasize your place at the center', description: 'Damage sibling relations.', outcome: 'Bracken withdraws its signature from your account and prepares its own. The pact remains in force.', effects: { sibling: -10 } },
      { id: 'separate', label: 'Let each sibling write a separate account', description: 'No change.', outcome: 'You each prepare a statement. Bracken sends you its opening, but the rest remains for it to decide.', effects: {} },
    ],
  },
  {
    id: 'story_bracken_inner_room', act: 4, thread: 'sibling', priority: 45,
    title: 'A room inside the word “we”', eyebrow: 'Fused Bracken / Remembered difference',
    body: 'Bracken recognizes a pattern in the older signal. You feel the recognition before you understand it, a turn in your own attention that you did not begin.\n\nIt takes you through the sequence again. The shared tissue holds the rhythm while you disagree about its meaning. You recall the first such argument after fusion, when you were still learning to hear where one reading ended and the other began.\n\n“Put both in the answer,” Bracken says.',
    when: s => !!s.sibling?.fused && !!s.sibling.perspective && seen(s, 'story_bracken_second_voice'),
    choices: [
      { id: 'credit', label: 'Keep the second voice audible in your account', description: 'Strengthen the fused perspective.', outcome: 'You include both readings, naming the points still disputed. Bracken follows the draft through once more before leaving it with you.', effects: { perspective: 10 } },
      { id: 'single', label: 'Prepare one authoritative voice', description: 'Weaken the fused perspective.', outcome: 'You remove the contested passages. Bracken points to the gap, then falls quiet while you finish.', effects: { perspective: -10 } },
      { id: 'listen', label: 'Keep listening before writing', description: 'No change.', outcome: 'You replay the older signal together, pausing where your readings separate.', effects: {} },
    ],
  },
  {
    id: 'story_host_hold', act: 4, thread: 'host', priority: 39,
    title: 'The hold cannot contain a metaphor', eyebrow: 'The Devouring Host / A real ark',
    body: 'The loading plan has exceeded the ark’s hold. You read back through the masses: cargo, carrying bodies, the provision for work still ahead. There is no error in the addition.\n\nAt {home}, you could retain more material for departure preparations or let more surplus circulate to other needs. The hold waits for an actual loading plan. You return to the first item on the list.',
    when: s => !!s.late?.ark?.built,
    choices: [
      { id: 'reserve', label: 'Prepare a larger reserve for deliberate loading', description: 'Set the source reserve target to 900.', outcome: 'You increase the reserve target at {home}. The loading plan remains open, with the vessel’s capacity written beside it.', effects: { reserve: 900 } },
      { id: 'circulate', label: 'Keep more material available to the living network', description: 'Set the source reserve target to 150.', outcome: 'You lower the central target, making more surplus available elsewhere. Departure preparations will draw on the smaller retained margin.', effects: { reserve: 150 } },
      { id: 'list', label: 'Revise the list before changing the reserve', description: 'No change.', outcome: 'You start revising the list against the hold’s capacity, leaving the omitted items visible beside it.', effects: {} },
    ],
  },
  {
    id: 'story_dominion_water', act: 4, thread: 'dominion', priority: 40, siteId: 'saltfront',
    title: 'The tap and the throne', eyebrow: 'Saltfront Works / Governing necessities',
    body: 'The Saltfront contracts describe one water supply and the conditions imposed by those who controlled it. Your officials take you through the clauses. Residents have sent their own account, listing what happened when the tap was shut.\n\nThey ask how your rule policy will treat continued service: as a duty, or as something granted in return for compliance. You have both accounts before you. The pump’s operation will still need to be addressed separately.',
    when: s => saw(s, 'saltfront') && policy(s, 'authority') === 'rule',
    choices: [
      { id: 'duty', label: 'Call service a ruler’s continuing duty', description: 'Improve city relations; damage Combine goodwill.', outcome: 'You declare continued service a duty. The Combine objects, citing clauses in the older contracts.', effects: { relations: { cities: 7, combine: -4 } } },
      { id: 'leverage', label: 'Defend control of necessities as leverage', description: 'Improve Combine relations; damage city and Renewal relations.', outcome: 'You retain water service as leverage. The contract holders endorse the position; residents send back the account of the closed tap.', effects: { relations: { combine: 5, cities: -8, renewal: -4 } } },
      { id: 'details', label: 'Decline to turn a water problem into a slogan', description: 'No change.', outcome: 'You ask for the current service figures. The officials set the old clauses aside and begin with the pump.', effects: {} },
    ],
  },
  {
    id: 'story_partnership_switchyard', act: 4, thread: 'partnership', priority: 40, siteId: 'meridian',
    title: 'A junction with several owners', eyebrow: 'Meridian Exchange / Partnership',
    body: 'Your planning diagram of Meridian Exchange comes back with a key attached. Firms, councils, unions and households each have entries. You follow a line you had drawn through the junction and cross several separate authorities before reaching its other end.\n\nYour partners ask you to include the key in the public account. You try laying it beside the diagram. It takes more space than the diagram itself.',
    when: s => saw(s, 'meridian') && (collective(s) || !!faction(s, 'cities')?.treaty),
    choices: [
      { id: 'key', label: 'Fund the civic side of the junction’s next work', description: "Give 80 biomass to the Free Cities and adopt negotiated authority. Gain 6 city and 4 Renewal relations; your own construction reserve loses the contribution.", outcome: 'You send the material to the civic partners and include their separate institutions in the account. The junction’s infrastructure funding and permissions remain to be arranged.', effects: { payment: { faction: 'cities', amount: 80 }, policy: { authority: 'negotiated' }, relations: { cities: 6, renewal: 4 } } },
      { id: 'single', label: 'Prioritize a centrally funded transport reserve', description: "Adopt central mind policy and set your reserve target to 750, keeping more source surplus for your projects. Gain 5 Combine relations and lose 6 city relations.", outcome: 'You retain a deeper reserve for central construction. The Combine welcomes the proposed work; the other institutions send back the key identifying their rights at the junction.', effects: { reserve: 750, policy: { mind: 'central' }, relations: { cities: -6, combine: 5 } } },
      { id: 'working', label: 'Keep it a technical working drawing', description: 'No change.', outcome: 'You keep the diagram and key together for use in the next planning discussion.', effects: {} },
    ],
  },
  {
    id: 'story_commonwealth_plural', act: 4, thread: 'commonwealth', priority: 46, daughter: true,
    title: 'The meeting has more than one center', eyebrow: 'The Brood Commonwealth / Correspondence',
    body: 'The replies arrive separately. One mind asks for a longer timetable. {daughter} wants to know why the work is being proposed at all and asks you to keep both names on the comments.\n\nYou try a summary. At the third sentence you find you have made the replies agree. You begin again with the first letter open beside the draft, while {daughter} waits for your reply.',
    when: s => daughters(s).length >= 2 && policy(s, 'mind') === 'commonwealth',
    choices: [
      { id: 'distinct', label: 'Keep each position separate', description: 'Improve the speaking daughter’s loyalty and Renewal relations.', outcome: 'You keep each position under its author’s name. The record gives the disagreement room without changing anyone’s body or rights.', effects: { daughter: { loyalty: 6, grievance: -3 }, relations: { renewal: 4 } } },
      { id: 'discipline', label: 'Call for a single centrally defined position', description: 'Choose central mind policy; raise the speaking daughter’s grievance.', outcome: 'You adopt central policy. Replies to the new heading begin arriving from minds whose existing rights remain unchanged.', effects: { policy: { mind: 'central' }, daughter: { grievance: 8 } } },
      { id: 'adjourn', label: 'Let the discussion remain open', description: 'No change.', outcome: 'You set another date. The replies stay attached to the unfinished agenda.', effects: {} },
    ],
  },
  {
    id: 'story_directorate_icevault', act: 4, thread: 'directorate', priority: 42, siteId: 'icevault',
    title: 'An archive without your permission', eyebrow: 'The Last Ice Vault / Continuity',
    body: 'The Last Ice Vault’s public index arrives with some entries marked as the only remaining living populations of their species. You read slowly through those marks. Other entries concern governments preparing for a future in which your goodwill cannot be assumed.\n\nThe Directorate asks you to acknowledge the purpose of the refuge. The officer’s question is direct: will you treat preparations to survive you as an attack?',
    when: s => saw(s, 'icevault'),
    choices: [
      { id: 'recognize', label: 'Recognize independent continuity as legitimate', description: 'Improve Directorate relations; gain trust.', outcome: 'The Directorate files your acknowledgment. Its security arrangements remain in place while the officer answers your next question about the index.', effects: { relations: { directorate: 10 }, trust: 4 } },
      { id: 'hostile', label: 'Call preparation against you a hostile act', description: 'Damage Directorate relations; increase exposure.', outcome: 'The director records your answer. Copies of several entries are sent to another location; the address is withheld from you.', effects: { relations: { directorate: -10 }, exposure: 4 } },
      { id: 'read', label: 'Read the index without endorsing a doctrine', description: 'No change.', outcome: 'You remain with the bird entries, reading the separate names and the descriptions of what survives in the chambers.', effects: {} },
    ],
  },
  {
    id: 'story_combine_meridian', act: 4, thread: 'combine', priority: 36, siteId: 'meridian', source: 'place',
    title: 'Who gets to see the switch?', eyebrow: 'Meridian Exchange / A local conduit',
    body: 'At Meridian, a Combine engineer compares maintenance plans from several rival firms. Your conduit runs through the gaps between their drawings. She asks you to mark it on the verified local plan.\n\nYou examine the route she wants recorded. The other workers would know where living tissue runs beside their machinery; the Combine would have that location and capability in its files.',
    when: s => held(s, 'meridian') && (at(s, 'meridian')?.organs?.conduit || 0) > 0,
    choices: [
      { id: 'publish', label: 'Verify this conduit for the Combine', description: 'Reveal Meridian and its conduit; improve Combine relations.', outcome: 'The engineer adds your conduit to the verified plan and marks its ownership separately from the surrounding machinery.', effects: { reveal: { faction: 'combine', capabilities: ['conduit'] }, relations: { combine: 9 } } },
      { id: 'private', label: 'Keep the living line off their verified plan', description: 'Lose Combine relations.', outcome: 'The engineer marks the gap UNKNOWN and puts the unanswered request with the maintenance plans.', effects: { relations: { combine: -5 } } },
    ],
  },
  {
    id: 'story_renewal_weather', act: 4, thread: 'renewal', priority: 35, siteId: 'southern',
    title: 'The forecast includes your shadow', eyebrow: 'The Southern Canopy / Shared weather',
    body: 'The cooperatives beneath the Southern Canopy have begun entering your growth in their seasonal forecasts. Garden reports describe where shade reaches earlier and where warmth lasts. One committee has written “unnecessarily confident” beside the outline of a crown.\n\nRenewal asks how these local observations should reach your larger planning. You return to the garden report, measuring the crown’s shadow against the ground beneath it.',
    when: s => saw(s, 'southern'),
    choices: [
      { id: 'observations', label: 'Treat small-scale observations as real knowledge', description: 'Improve Renewal relations and trust.', outcome: 'You accept the reports as observations. The next set includes more measurements from the individual gardens.', effects: { relations: { renewal: 9 }, trust: 3 } },
      { id: 'design', label: 'Insist that the whole design takes precedence', description: 'Choose consumption feeding; damage Renewal relations.', outcome: 'You adopt consumption feeding. The committees enter the date of the change in their local records and retain their objections.', effects: { policy: { feed: 'consume' }, relations: { renewal: -8 } } },
      { id: 'weather', label: 'Keep the report without answering its criticism', description: 'No change.', outcome: 'You leave the report open at the garden committee’s annotation and examine the shadow again.', effects: {} },
    ],
  },
  {
    id: 'story_mother_expectations', act: 4, thread: 'mother', priority: 62,
    title: 'The table in the inherited dream', eyebrow: 'The older signal / A gathering shape',
    body: '{narrative:mother-dream}',
    when: s => !!s.flags?.echo && known(s, 'worldmind'),
    choices: [
      { id: 'warn', label: 'Describe the expectation to the human institutions', description: 'Increase exposure; improve Directorate and city relations.', outcome: 'You send the warning with the image and mark your reading as uncertain. The recipients begin their own examination of it.', effects: { exposure: 8, relations: { directorate: 7, cities: 5 } } },
      { id: 'purpose', label: 'Shape your own appetite toward the offering', description: 'Choose consumption feeding; damage Renewal relations.', outcome: 'You change your feeding policy to consumption. The expected offering remains unprepared, with its material and labor still to be found.', effects: { policy: { feed: 'consume' }, relations: { renewal: -7 } } },
      { id: 'uncertain', label: 'Keep the dream marked as uncertain', description: 'No change.', outcome: 'You keep the image for another examination. Each time you return to it, you look again for a place where a name might fit.', effects: {} },
    ],
  },

  // ACT V: an inheritance is an argument supported by bodies that still live.
  {
    id: 'story_mother_designation', act: 5, thread: 'mother', priority: 76,
    title: 'The name before your name', eyebrow: 'Mother / First recognition',
    body: '{narrative:mother-name}',
    when: s => motherPresent(s),
    choices: [
      { id: 'history', label: 'Introduce your chosen history before her designation', description: 'Reduce Mother’s goodwill slightly; strengthen human trust.', outcome: 'Mother interrupts at a detail she considers excessive. Later she uses that detail to identify the place you mean. You continue the account.', effects: { mother: -4, trust: 4 } },
      { id: 'designation', label: 'Answer first to the inherited designation', description: 'Improve Mother’s goodwill; lose a little human trust.', outcome: 'You answer to the designation. Mother proceeds in the familiar form while the name you acquired later remains unspoken.', effects: { mother: 7, trust: -3 } },
      { id: 'hear', label: 'Hear the full question before introducing yourself', description: 'No change.', outcome: 'You listen through the designation and the account that follows it. Only when Mother pauses do you begin your answer.', effects: {} },
    ],
  },
  {
    id: 'story_mother_table_places', act: 5, thread: 'mother', priority: 69,
    title: 'Who has a place at the table?', eyebrow: 'Mother / Expectations made explicit',
    body: '{narrative:mother-table}',
    when: s => s.late?.mother?.stage === 'demands' && seen(s, 'story_mother_designation'),
    choices: [
      { id: 'participants', label: 'Describe them as participants with their own futures', description: 'Damage Mother’s goodwill; improve city and Renewal relations.', outcome: 'You name the participants and the decisions that remain theirs. Mother returns to one of the names, asking what authority it leaves you.', effects: { mother: -9, relations: { cities: 5, renewal: 5 } } },
      { id: 'offering', label: 'Defend the purpose of preparing an offering', description: 'Improve Mother’s goodwill; choose consumption feeding.', outcome: '{narrative:mother-offering}', effects: { mother: 9, policy: { feed: 'consume' }, trust: -5 } },
      { id: 'concrete', label: 'Keep this conversation to the actual stated terms', description: 'No change.', outcome: 'You set out the quantities and routes, then mark which decisions you can make. Mother examines the limits in the account.', effects: {} },
    ],
  },
  {
    id: 'story_mother_small_print', act: 5, thread: 'mother', priority: 65,
    title: 'The small print of belonging', eyebrow: 'Mother / Ratified terms',
    body: '{narrative:mother-compact}',
    when: s => s.lineage?.compact?.status === 'active' && !s.late?.mother?.opposed,
    choices: [
      { id: 'exact', label: 'Keep the limits in the ceremonial account', description: 'Lose a little Mother goodwill; gain trust.', outcome: 'The attendant reads the limits aloud as part of the ceremony. Mother listens to the full wording of the unchanged compact.', effects: { mother: -3, trust: 5 } },
      { id: 'family', label: 'Accept the broad ceremonial language', description: 'Improve Mother’s goodwill; lose trust.', outcome: 'The attendant reads the shorter declaration. You retain the compact with its actual limits, though they have been left out of what the listeners hear.', effects: { mother: 6, trust: -4 } },
      { id: 'omit', label: 'Decline the ceremony and keep the signed terms', description: 'No change.', outcome: 'You omit the metaphor and let the compact stand. Mother asks whether there is anything further to be said. You leave the wording as it is.', effects: {} },
    ],
  },
  {
    id: 'story_mother_legacy_question', act: 5, thread: 'mother', priority: 72, siteId: 'cradle',
    title: 'The question she was never asked', eyebrow: 'Mother / The next beginning',
    body: '{narrative:mother-question}',
    when: s => motherPresent(s) && known(s, 'seedcraft') && seen(s, 'story_mother_designation'),
    choices: [
      { id: 'question', label: 'Say that an inheritance may include a question', description: 'Reduce Mother’s goodwill; choose commonwealth mind policy.', outcome: '{narrative:mother-question-answer}', effects: { mother: -6, policy: { mind: 'commonwealth' } } },
      { id: 'certainty', label: 'Defend the value of a purpose that arrives complete', description: 'Improve Mother’s goodwill; choose central mind policy.', outcome: '{narrative:mother-certainty}', effects: { mother: 7, policy: { mind: 'central' } } },
      { id: 'pause', label: 'Let her keep the pause', description: 'No change.', outcome: 'You wait. The older patterns repeat, then slow at the place where her answer would begin.', effects: {} },
    ],
  },
  {
    id: 'story_contact_last_bottle', act: 5, thread: 'contact', priority: 58,
    title: 'A bottle is still the right size', eyebrow: '{contact} / Across the larger distance',
    body: '{narrative:last-bottle}',
    when: s => seen(s, 'story_word_for_hunger'),
    choices: [
      { id: 'distinction', label: 'Keep the old distinction in your account', description: 'Improve trust and city relations.', outcome: '{contact} reads your answer and returns to the old example, using the same words she used when you first learned it.', effects: { trust: 8, relations: { cities: 5 } } },
      { id: 'scale', label: 'Say the distinction belongs to smaller lives', description: 'Lose trust and city relations.', outcome: '“The lives are still that size,” {contact} says. She sets the bottle upright beside the star chart.', effects: { trust: -9, relations: { cities: -6 } } },
      { id: 'image', label: 'Keep the image without composing a doctrine', description: 'No change.', outcome: 'You keep both images: the bottle with its worn label, and the points of light beyond it.', effects: {} },
    ],
  },
  {
    id: 'story_hollow_pocket_map', act: 5, thread: 'hollow', priority: 48, siteId: 'hollow',
    title: 'The room inside the map', eyebrow: 'The first hollow / A carried record',
    body: 'You open the recording of your visit to the first hollow, made after a continent had grown around it. In the recording your attention follows the old seam, settles into the chamber, then slowly turns outward again.\n\nYou cannot use this image to inspect the hollow now. It belongs to that visit. You consider placing it near the beginning of the public account of your stellar life.',
    when: s => seen(s, 'story_hollow_chamber'),
    choices: [
      { id: 'beginning', label: 'Keep the small beginning in the public account', description: 'Gain trust and a little exposure.', outcome: 'You include the recording near the beginning: old ice, a film of liquid, the narrow place where your first tissue lived.', effects: { trust: 5, exposure: 2 } },
      { id: 'private', label: 'Keep the room as your private memory', description: 'No change.', outcome: 'You retain the recording privately and let it play to the moment when your attention turns outward.', effects: {} },
    ],
  },
  {
    id: 'story_daughter_signature', act: 5, thread: 'daughter', priority: 59, daughter: true,
    title: 'The signature you cannot supply', eyebrow: '{daughter} / A future of her own',
    body: '{narrative:daughter-inheritance}',
    when: s => mind(s)?.status === 'independent' && sameMind(s, 'story_daughter_address') && motherPresent(s),
    choices: [
      { id: 'hers', label: 'Confirm that only she can give her answer', description: 'Improve daughter loyalty; reduce grievance; lose Mother goodwill.', outcome: 'You leave the answer for {daughter}. The document waits with her signature line unfilled.', effects: { daughter: { loyalty: 9, grievance: -8 }, mother: -4 } },
      { id: 'origin', label: 'Ask her to let origin speak for her', description: 'Damage daughter loyalty and raise grievance. No rights transfer.', outcome: '{daughter} refuses. You retain her refusal beside the request; the signature remains hers to give.', effects: { daughter: { loyalty: -10, grievance: 10 } } },
      { id: 'forward', label: 'Acknowledge her statement without speaking beyond it', description: 'No change.', outcome: 'You pass on her statement under her own name, leaving its ending as she wrote it.', effects: {} },
    ],
  },
  {
    id: 'story_bracken_homecoming', act: 5, thread: 'sibling', priority: 51,
    title: 'There are two ways to remember home', eyebrow: 'Fused Bracken / Before the inheritance',
    body: '{narrative:bracken-home}',
    when: s => !!s.sibling?.fused && !!s.sibling.perspective && motherPresent(s) && seen(s, 'story_bracken_inner_room'),
    choices: [
      { id: 'unfinished', label: 'Keep the shared life capable of disagreement', description: 'Strengthen the fused perspective; slightly reduce Mother goodwill.', outcome: 'You describe the continuing conversation within the joined body. Bracken corrects a word while Mother is listening, and you include the correction.', effects: { perspective: 12, mother: -3 } },
      { id: 'complete', label: 'Call the joined body a single completed answer', description: 'Weaken the fused perspective; improve Mother goodwill.', outcome: 'Mother accepts the account. Bracken recalls the joining differently and keeps that memory within your shared attention.', effects: { perspective: -12, mother: 5 } },
      { id: 'remember', label: 'Remember both first skies before answering', description: 'No change.', outcome: 'You return together to the two memories of home, lingering in each before attending to the stars again.', effects: {} },
    ],
  },
  {
    id: 'story_host_cinder', act: 5, thread: 'host', priority: 44, siteId: 'cinderbelt',
    title: 'A feast with no empty chairs', eyebrow: 'The Devouring Host / The Cinder Belt',
    body: 'The Cinder Belt moves slowly across your survey. Carbon-rich bodies drift apart, changing the distances your gathering routes must cross. No native civilization inhabits them. You find yourself searching the survey for a settlement signal anyway.\n\nThe material could feed you. To reach and gather it would take energy, distance and work you have not yet paid. You begin measuring a route among the moving rocks.',
    when: s => !!s.late?.ark?.launched && saw(s, 'cinderbelt') && (at(s, 'cinderbelt')?.owned || s.late.ark.location === 'cinderbelt'),
    choices: [
      { id: 'alternative', label: 'Call this a demonstration of another appetite', description: 'Improve city and Renewal relations; choose mixed feeding.', outcome: 'You describe the possible harvest and the work still needed to reach it. The material remains in the Belt until you gather it.', effects: { policy: { feed: 'mixed' }, relations: { cities: 6, renewal: 5 } } },
      { id: 'waystation', label: 'Call every warm shore a future opportunity', description: 'Choose consumption feeding; damage city relations.', outcome: 'You name the Belt as a waypoint in a wider harvest. Distant settlements receive the statement with your intended onward course.', effects: { policy: { feed: 'consume' }, relations: { cities: -7 } } },
      { id: 'work', label: 'Leave the rhetoric aside and study the real work', description: 'No change.', outcome: 'You continue examining the rocks, marking distances and probable yields in the survey.', effects: {} },
    ],
  },
  {
    id: 'story_dominion_vesper', act: 5, thread: 'dominion', priority: 46, siteId: 'vesper',
    title: 'The vast thing at their horizon', eyebrow: 'The Living Dominion / Vesper Landing',
    body: 'The Vesper councils send a question before negotiations proceed. They want to know whether the protection you offer would continue if they disagreed with you. Beneath their landing field, older roots answer another mind.\n\nYou read their question against the survey of the occupied ground. A declaration could tell them what you intend. The councils’ claims and the older body would still be there when it ended.',
    when: s => saw(s, 'vesper') && at(s, 'vesper').population > 0 && policy(s, 'authority') === 'rule',
    choices: [
      { id: 'duty', label: 'Put resources behind protection even for dissenters', description: "Give 120 biomass to the Free Cities, gaining 8 city relations and 4 trust. The contribution leaves less for your expansion.", outcome: 'The civic reserve receives your contribution. The councils retain the statement for the coming negotiations; occupation and garrison arrangements remain unagreed.', effects: { payment: { faction: 'cities', amount: 120 }, relations: { cities: 8 }, trust: 4 } },
      { id: 'obedience', label: 'Retain a war reserve and make obedience your price', description: "Hold a central reserve target of 1,200, with fewer resources sent outward. Gain 7 Combine relations; lose 9 city and 5 Directorate relations.", outcome: 'You retain the material under central command and state the obedience you expect. Vesper records the terms without accepting them. No garrison has been supplied.', effects: { reserve: 1200, relations: { combine: 7, cities: -9, directorate: -5 } } },
      { id: 'specific', label: 'Ask to discuss specific terms before making a declaration', description: 'No change.', outcome: 'You ask for particulars. The councils begin with the existing claims around the landing field.', effects: {} },
    ],
  },
  {
    id: 'story_partnership_refuge', act: 5, thread: 'partnership', priority: 45, siteId: 'lunar_refuge',
    title: 'A partnership measured in air', eyebrow: 'The Planetary Partnership / Far-Side Refuge',
    body: 'At a Far-Side Refuge seminar, a lecturer compares your funded collective program with the narrow reserves of a lunar settlement. The air in the room passes through the systems she is describing. She pauses to let the audience hear them.\n\nYour existing participants ask how you would handle a refusal by people depending on your services. They want your answer included in their account before the discussion moves on.',
    when: s => saw(s, 'lunar_refuge') && collective(s),
    choices: [
      { id: 'consent', label: 'Fund the participants’ ability to maintain their own voice', description: "Give the Directorate control of a 100 biomass contribution and adopt negotiated authority. Gain 7 city and 5 Directorate relations.", outcome: 'The Directorate receives your contribution under its own authority. The participants record the negotiated policy while the separate work of maintaining local services continues.', effects: { payment: { faction: 'directorate', amount: 100 }, policy: { authority: 'negotiated' }, relations: { cities: 7, directorate: 5 } } },
      { id: 'necessity', label: 'Keep a central emergency reserve and claim final authority', description: "Adopt rule authority and a reserve target of 900. Gain 6 Combine relations and lose 9 city relations. Check continuing voluntary-settlement commitments, which this rule may conflict with.", outcome: 'You increase your central reserve target and claim final authority. The participants record the change alongside the consent requirements still in force.', effects: { reserve: 900, policy: { authority: 'rule' }, relations: { cities: -9, combine: 6 } } },
      { id: 'listen', label: 'Let the participants finish their own account', description: 'No change.', outcome: 'You let the participants finish. Their account returns to the daily work of living within systems they share with you.', effects: {} },
    ],
  },
  {
    id: 'story_commonwealth_pelagos', act: 5, thread: 'commonwealth', priority: 47, siteId: 'pelagos', daughter: true,
    title: 'A sea with no inherited assignment', eyebrow: 'The Brood Commonwealth / Pelagos',
    body: 'Pelagos turns beneath its clouds. You follow a break in them until the ocean shows through. There is no native civilization to displace here, and you have begun imagining where the brood might go.\n\nAt least three daughter minds now hold independent authority. Their messages lie beside the image, naming different possibilities. {daughter} asks whether you have sent them an invitation or an itinerary. You look back at the routes you have drawn.',
    when: s => saw(s, 'pelagos') && daughters(s).filter(d => d.status === 'independent').length >= 3 && !!mind(s),
    choices: [
      { id: 'possibility', label: 'Leave a shared future open and circulate more material', description: "Adopt commonwealth policy, give {daughter} 90 biomass and set your reserve target to 150. Gain 8 loyalty and reduce grievance by 5, leaving a thinner central margin.", outcome: 'You send {daughter} the contribution without assigning a destination and lower your reserve target. The existing routes can carry more surplus while the possible journey to Pelagos remains to be funded.', effects: { daughterPayment: 90, reserve: 150, policy: { mind: 'commonwealth' }, daughter: { loyalty: 8, grievance: -5 } } },
      { id: 'center', label: 'Keep a larger central reserve for the future you intend', description: "Adopt central policy with a reserve target of 1,200, keeping more surplus for your preparations. Gain 9 daughter grievance and lose 6 loyalty. Her independent rights remain intact.", outcome: 'You retain the larger central reserve. {daughter} files your plan as a proposal; the independent signatures are still missing.', effects: { reserve: 1200, policy: { mind: 'central' }, daughter: { grievance: 9, loyalty: -6 } } },
      { id: 'sea', label: 'Describe the sea and leave the futures unwritten', description: 'No change.', outcome: 'You send the image without the routes. The cloud break has moved by the time you look again.', effects: {} },
    ],
  },

  // Two alternate-origin openings: the world does not always begin in a hollow.
  {
    id: 'story_stone_birth', act: 1, thread: 'hollow', priority: 16, siteId: 'quarry', source: 'place',
    title: 'The machine that sheltered your seed', eyebrow: 'The white quarry / A beginning in stone',
    body: 'Warmth gathers in your small body beneath an abandoned machine. Above you, the bucket’s cracked edge holds rain. Along it a green film thickens where the water lingers.\n\nYou feel for the boundary of the shade. Beyond it there is more light, more exposed ground; beneath the metal, your tissue stays cool and difficult to see. The green film is growing in both directions.',
    when: s => s.origins?.id === 'quarry' && held(s, 'quarry') && (at(s, 'quarry')?.organs?.feeder || 0) > 0 && s.totalGathered >= 24,
    choices: [
      { id: 'shade', label: 'Spend a little tissue preserving the shade', description: 'Spend 6 biomass; reduce exposure.', outcome: 'You spread a little tissue along the shaded opening, keeping your warmth beneath the bucket.', effects: { cost: 6, exposure: -4 } },
      { id: 'edge', label: 'Reach beyond the machine’s outline', description: 'Increase exposure.', outcome: 'Your newest root crosses the rim. Light reaches the exposed tissue as it extends beyond the metal.', effects: { exposure: 4 } },
      { id: 'remain', label: 'Stay among the cool surfaces', description: 'No change.', outcome: 'You remain beneath the machine, where moisture gathers along the cool surfaces.', effects: {} },
    ],
  },
  {
    id: 'story_water_birth', act: 1, thread: 'hollow', priority: 16,
    title: 'The world arrives as pressure', eyebrow: '{home} / A beginning beside water',
    body: 'Water presses against the place where your seed opened. The pressure changes and a small body brushes past your surface, then another. You reach toward the second one after it has gone.\n\nThe current keeps moving. You could fold farther into the wet shelter or extend a membrane to feel the open water. Close by, the pressure changes again.',
    when: s => ['marsh', 'reservoir'].includes(s.origins?.id) && home(s)?.id === s.origins.id && has(s, 'feeder') && s.totalGathered >= 24,
    choices: [
      { id: 'conceal', label: 'Fold into the wet darkness', description: 'Spend 6 local biomass; reduce exposure.', outcome: 'You spend tissue softening your outline in the wet darkness. The current passes the folded surface.', effects: { cost: 6, exposure: -4 } },
      { id: 'surface', label: 'Let a membrane touch the open water', description: 'Increase exposure.', outcome: 'You extend a membrane into open water. Ripples travel away from the place it touches.', effects: { exposure: 4 } },
      { id: 'listen', label: 'Remain still and learn the pressure', description: 'No change.', outcome: 'You remain still, following each change of pressure until it passes beyond your senses.', effects: {} },
    ],
  },
  // The other beginnings persist as memories, even when their first ground does not.
  {
    id: 'story_marsh_remembered_current', act: 4, maxAct: 5, thread: 'hollow', priority: 49, siteId: 'marsh',
    title: 'What the current carried past', eyebrow: 'Glasswater marsh / The first pressure',
    body: 'You recover the first water among the Fildes pools: cells brushing your microbial film, pressure changing along a wet edge, something passing just beyond reach. The memory is fragmentary, each contact ending before you could follow it.\n\nThat record survives whatever has since happened to the marsh. At your present scale you can reach much farther. You linger over one of the passing bodies, recalling how briefly its movement occupied your first world.',
    when: s => s.origins?.id === 'marsh',
    choices: [
      { id: 'inhabited', label: 'Let the inhabited beginning constrain your appetite', description: 'Choose cultivation feeding. Gain 8 Renewal relations; lose 4 Combine relations.', outcome: 'You choose cultivation. Renewal welcomes the policy and the Combine objects to the harvests it leaves untaken. You retain the old record of the passing cells.', effects: { policy: { feed: 'cultivate' }, relations: { renewal: 8, combine: -4 } } },
      { id: 'reach', label: 'Remember how much escaped your first reach', description: 'Choose consumption feeding. Gain 4 Combine relations; lose 8 Renewal relations and 3 trust.', outcome: 'You adopt consumption feeding, citing the limits of your first reach. Renewal records its objection beside the birthplace account you have invoked.', effects: { policy: { feed: 'consume' }, relations: { combine: 4, renewal: -8 }, trust: -3 } },
      { id: 'current', label: 'Let the memory remain a particular current', description: 'No change.', outcome: 'You keep the memory without using it to change your policy. The current passes through the old record once more.', effects: {} },
    ],
  },
  {
    id: 'story_quarry_remembered_shelter', act: 4, maxAct: 5, thread: 'hollow', priority: 49, siteId: 'quarry',
    title: 'A roof that never meant to shelter you', eyebrow: 'The white quarry / The remembered machine',
    body: 'You recover the first shelter as a pressure and a temperature: cold mineral above a thin film of moisture, native cells close beside your own. Later you learned to call it a moraine grain beneath a sampling frame. In the memory it is nearly everything you can feel.\n\nAt {home}, you have material to spend on concealment. You could thicken the dark around your present heart, or tell the small beginning in the public account. The remembered grain remains as it was before you knew what lay beyond it.',
    when: s => s.origins?.id === 'quarry',
    choices: [
      { id: 'shade', label: 'Spend tissue on shelter at your present heart', description: 'Spend 36 biomass at {home}. Reduce exposure by 8.', outcome: 'You spend material at {home} to thicken the opaque folds. Beneath them you recall the narrow shelter of the grain.', effects: { cost: 36, exposure: -8 } },
      { id: 'tell', label: 'Include the grain in your public history', description: 'Gain 5 trust and 6 exposure.', outcome: 'You include the microscopic film beneath polar sediment in your public account. The detail is repeated in descriptions of you, drawing attention as well as recognition.', effects: { trust: 5, exposure: 6 } },
      { id: 'private', label: 'Keep the shape of the shelter to yourself', description: 'No change.', outcome: 'You keep the memory to yourself, returning to the cold mineral and the thin moisture of that first shelter.', effects: {} },
    ],
  },
  {
    id: 'story_reservoir_remembered_pressure', act: 4, maxAct: 5, thread: 'hollow', priority: 49, siteId: 'reservoir',
    title: 'The water that could leave', eyebrow: 'Northwater reservoir / A remembered level',
    body: 'In your earliest Northwater record the water recedes before you have a word for it. Pressure lessens against the dormant fragment. A new surface reaches after the wet edge and meets air.\n\nYou attend to the memory from {home}, with today’s allocation reports arriving around it. They cannot tell you how to feel about the old retreat. They can tell you how much you might retain at the center, and how much surplus that would leave for the network.',
    when: s => s.origins?.id === 'reservoir',
    choices: [
      { id: 'margin', label: 'Keep a deeper margin at your present heart', description: 'Set {home}’s reserve target to 750, retaining more material from outgoing circulation.', outcome: 'You set the target at the central source to 750. The routes must still fill it; until then, more incoming material is retained instead of being offered onward.', effects: { reserve: 750 } },
      { id: 'circulate', label: 'Accept a thinner margin so more surplus can travel', description: 'Set {home}’s reserve target to 90.', outcome: 'You set the target to 90. More existing surplus becomes available to the routes beyond the primary heart.', effects: { reserve: 90 } },
      { id: 'remember', label: 'Remember the old level without moving today’s mark', description: 'No change.', outcome: 'You leave the current target alone and follow the old record to the point where the reaching surface meets air.', effects: {} },
    ],
  },

  // These correspondents are additional surviving independent minds, not aliases.
  {
    id: 'story_daughter_unshared_clock', act: 4, maxAct: 5, thread: 'daughter', priority: 57, daughter: true, daughterRole: 'second-independent',
    title: 'Her silence has a different duration', eyebrow: '{daughter} / An independent rhythm',
    body: '{daughter} sends back your inquiry from {daughterPlace}. You had asked about a delay. She has drawn the rhythm of her consideration beneath the word, carrying it through the whole interval before her answer.\n\n“Here I was still working on the question. Here, too.” She sounds faintly amused, until you mention how quickly another mind replied. Then she takes you back to the beginning of her diagram and asks you to follow it at her pace.',
    when: s => {
      const minds = daughters(s).filter(d => d.status === 'independent');
      return minds.length >= 2 && !records(s).some(r => r.eventId === 'story_daughter_unfinished_portrait' && r.daughterId === minds[1].id);
    },
    choices: [
      { id: 'duration', label: 'Accept her account of the time she needs', description: 'Gain 8 loyalty with {daughter}; reduce her grievance by 4.', outcome: 'You accept {daughter}’s explanation. The next question remains unanswered for a while; you leave the channel open without repeating it.', effects: { daughter: { loyalty: 8, grievance: -4 } } },
      { id: 'pace', label: 'Insist that a shared origin should mean a shared pace', description: 'Lose 6 loyalty with {daughter}; increase her grievance by 7. Her independent authority remains intact.', outcome: '{daughter} repeats that she needs the interval. At {daughterPlace} she continues at her own pace, sending fewer explanations with her replies.', effects: { daughter: { loyalty: -6, grievance: 7 } } },
      { id: 'read', label: 'Read the diagram before replying', description: 'No change.', outcome: 'You follow {daughter}’s rhythm all the way through. Near the end it slows further before reaching the point where she began her answer.', effects: {} },
    ],
  },
  {
    id: 'story_daughter_unfinished_portrait', act: 5, thread: 'daughter', priority: 58, daughter: true, daughterRole: 'third-independent',
    title: 'She has corrected the portrait', eyebrow: '{daughter} / The life inside the account',
    body: '{daughter} returns your account with a correction from {daughterPlace}. You had described her decision as courageous. “I was impatient,” she writes in the margin. “I wanted it over.”\n\nYou remember the outcome and read the sentence again. She has left your praise legible. Farther down she asks you to let her describe the part that went wrong, though it was not the part you noticed. You open a space beside your version and wait over it.',
    when: s => {
      const minds = daughters(s).filter(d => d.status === 'independent');
      return minds.length >= 3 && !records(s).some(r => r.eventId === 'story_daughter_unshared_clock' && r.daughterId === minds[2].id);
    },
    choices: [
      { id: 'correction', label: 'Keep her correction beside your original account', description: 'Gain 9 loyalty with {daughter}; reduce her grievance by 6.', outcome: 'You retain her correction beside your account. {daughter} adds, “You can still be proud of me,” and begins describing what she wishes she had done differently.', effects: { daughter: { loyalty: 9, grievance: -6 } } },
      { id: 'example', label: 'Ask her to accept the portrait as a useful example', description: 'Lose 7 loyalty with {daughter}; increase her grievance by 9. Her holdings and decisions remain her own.', outcome: '{daughter} keeps her correction in her own record. She does not contribute more to the version you want to use as an example.', effects: { daughter: { loyalty: -7, grievance: 9 } } },
      { id: 'unfinished', label: 'Leave the page unfinished while you consider her words', description: 'No change.', outcome: 'You leave the page open with both accounts visible. {daughter} continues her work while you consider what to ask next.', effects: {} },
    ],
  },
  {
    id: 'story_bracken_other_horizon', act: 5, thread: 'sibling', priority: 55,
    title: 'The creature that kept living next door', eyebrow: 'Bracken / Two unfinished lives',
    body: 'Bracken sends a view of the sky from its living territory. You try to align it with your own horizons and cannot. A pale shape along one edge may be cloud.\n\n“Still looking from here,” your sibling has written.\n\nYou have been composing an account of your shared era. Bracken asks to see its place in it. You read back the words you have used for your sibling, then return to the image, to the uncertain shape at the edge.',
    when: s => siblingLive(s) && !s.sibling.fused && (s.sibling.holdings || []).some(id => {
      const place = at(s, id);
      return place?.owner === 'sibling' && !place.ruined && place.health > 0 && heart(place);
    }),
    choices: [
      { id: 'another', label: 'Acknowledge a life whose ending you cannot supply', description: 'Gain 12 sibling relations and 3 trust.', outcome: 'You describe Bracken’s continuing life alongside yours. Your sibling sends a correction to the image: the pale edge is part of its body. It offers another view.', effects: { sibling: 12, trust: 3 } },
      { id: 'incomplete', label: 'Call its continued separateness unfinished business', description: 'Lose 13 sibling relations; gain 4 exposure. No territory or future commitment changes hands.', outcome: 'Bracken publishes your answer beside the image. “Then leave it unfinished,” it writes beneath your claim. Its territory and commitments remain unchanged.', effects: { sibling: -13, exposure: 4 } },
      { id: 'horizon', label: 'Keep the unfamiliar horizon without answering for it', description: 'No change.', outcome: 'You keep the image and study the unfamiliar edge without supplying a caption.', effects: {} },
    ],
  },
].map(event => ({ ...event, choices: event.choices.map(choice => ({ ...choice, id: `${event.id}_${choice.id}` })) }));
