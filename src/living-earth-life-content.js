/** Second Living Earth authoring wave. Data only: no commands, rewards, new
 * residents, ending resets or simulated time. Exact adapters must prove scope. */
import { HUNGER_PAIRINGS } from './hunger-sovereignty-content.js';
import { PATH_JOURNEYS } from './hunger-paths-content.js';
import { EARTH_SITES } from './earth-setting.js';
import { LIVING_EARTH_ACTION_SEMANTICS, LIVING_EARTH_CHARACTERS } from './living-earth-story-content.js';
const freeze = v => { if (v && typeof v === 'object' && !Object.isFrozen(v)) { Object.values(v).forEach(freeze); Object.freeze(v); } return v; };
export const LIVING_EARTH_LIFE_SCHEMA_VERSION = 1;
export const LIVING_EARTH_LIFE_ACTION_SEMANTICS = freeze({
  ...LIVING_EARTH_ACTION_SEMANTICS,
  'path-release': { intent: 'Explicitly withdraw the exact existing Paths promise.', source: 'hungerPaths.journeys', proof: 'The bound journey changes to released through life-path-release; paid projects, contracts, people and earlier consequences stay real.' },
  'path-renew': { intent: 'Renew an interrupted Paths promise only after its exact native result is genuinely restored.', source: 'hungerPaths.journeys / native receipt', proof: 'The bound interrupted journey passes native observeReceipt and life-path-renew; no missing output or support is manufactured.' },
  'pairing-mode': { intent: 'Pay for one of the two actual modes of the current feeding/governance pairing.', source: 'hungerSovereignty.pairing', proof: 'The exact real pairing and permitted mode are quoted and paid through the ordinary command, preserving every existing undertaking and owner.' },
  'end-quota': { intent: 'End future collection of the bound actual tribute quota.', source: 'hungerSovereignty.tributes', proof: 'The native end-quota action ends future collection while prior receipts, arrears and occupation remain recorded.' },
  'end-compact': { intent: 'End the exact current contribution/transit compact with an independent daughter.', source: 'governance.agreements', proof: 'The identified active compact is terminated through its native action; actual contribution and transit rights end, with no refund or daughter property transfer.' },
  'gift-independent-daughter': { intent: 'Transfer a paid gift into the bound independent daughter’s own reserve.', source: 'campaign.daughters / daughter-gift', proof: 'The real parent reserve pays, the exact independent recipient receives, and her subsequent use remains outside parent command.' },
  'negotiate-host-terms': { intent: 'Propose new ordinary extraction/service terms to the bound living productive host.', source: 'dominion.offers / jobs / regions', proof: 'A real offer or paid accepted counteroffer names the exact host and terms; a proposal itself creates no accepted share or output.' },
  'fund-mind-contact': { intent: 'Fund a consenting living preserved person’s ordinary family contact.', source: 'hungerMinds people/contact jobs', proof: 'The exact supported living individual, actual consenting contact and ordinary cost are validated; neither archive playback nor forced work substitutes for contact.' },
  'stop-mind-operation': { intent: 'Stop the exact living person/cohort’s currently agreed institutional allocation.', source: 'hungerMinds or hungerIncorporation operating record', proof: 'The real active operation is ended through its correct native action, restoring that institution’s actual trade-off without ending the person’s life.' },
  'aftermath-pay': { intent: 'Use the existing aftermath’s single obligation response to pay one captured eligible debt.', source: 'evolutionAftermath.obligations / response', proof: 'The already active frozen-clock aftermath has one unused response; its exact advance, settlement or provision payment is currently legal, quoted and debited once.' },
  'aftermath-retain': { intent: 'Use the existing aftermath’s single response to retain one exact captured obligation as unfinished.', source: 'evolutionAftermath.obligations / response', proof: 'The exact captured obligation is selected through life-aftermath-obligation choice retain; no repair, arrival, inheritance or payment is invented.' },
  'aftermath-leave': { intent: 'Leave the existing bounded aftermath without answering its remaining obligation.', source: 'evolutionAftermath.status', proof: 'The existing active aftermath changes to left through its native action; ending, frozen clock, earlier decisions and paid costs remain untouched.' },
});
const policyKinds = { 'accept-bounded-observation':'bounded-observation', 'preserve-exit-route':'protect-residents', 'grant-stop-work':'stop-work', 'honor-refusal':'protect-residents' };
const C = (id, label, actionSemantic, outcomeIntent, extra = {}) => ({
  id, label, actionSemantic, outcomeIntent,
  requiredProof: [LIVING_EARTH_LIFE_ACTION_SEMANTICS[actionSemantic].proof, ...(extra.requiredProof || [])],
  hookStatus: 'requires-native-hook',
  ...(['fund-civic-backup', 'publish-inspection', 'restrict-inspection', 'close-arrangement', 'relieve-quota', 'enforce-quota', 'limit-frontier', 'reserve-material'].includes(actionSemantic) ? { nativeBinding: {} } : {}),
  ...(policyKinds[actionSemantic] ? { nativeBinding: { kind: policyKinds[actionSemantic] } } : {}),
  ...extra,
});
const pathChoice = (id, label, mode, outcome) => C(id, label, 'pairing-mode', outcome, { nativeBinding: { kind: 'pairing-mode', mode } });
const ACTUAL_EARTH_IDS = Object.keys(EARTH_SITES);
const presence = 'Bind the existing adult speaker’s individual continuity. Remote correspondence is the default outside their primary locale; use a dated record after death, never a new living reply.';
const conversionVariants = pairId => ({
  groundOnly: { requiredProof: ['The bound native path receipt is a completed swarm ground-conversion job with positive processed stock; it establishes no human outcome.'], text: "Sensation reaches you through newly converted ground. You search it without finding evidence that a person entered the body. The operation changed a finite native surface; the human account has to remain separate from what your tissue now feels." },
  voluntaryLiving: { requiredProof: ['The exact bound incorporation job completed with a currently supported non-coercive cohort and its applicable affirmative civic decision; do not replace it with an unrelated local batch.'], text: "A supported resident interrupts the account with a correction. You revise the passage while the speaker waits. Their continuing life has supplied this objection, not an agreement to answer for every part of the transformation around them." },
  ...(['conversion-unified', 'conversion-dominion'].includes(pairId) ? {
    coerciveLiving: { requiredProof: ['The exact bound incorporation receipt created a real surviving cohort still held coercively. A released original batch is not current captivity or retroactive voluntary enrollment.'], text: "Before the next question can be asked, the living resident asks about release. Support must continue for either conversation to continue. They are still held by force, and they keep bringing the discussion back to that fact." },
    fatalConsumption: { requiredProof: ['The exact bound native receipt is completed fatal feed processing with actual victims and loss identifiers. Ground conversion, generic population loss and archives cannot satisfy this variant.'], text: "Surviving witnesses carry the discussion into another room. The consumed residents are dead and will not join them there. You can trace what their material made possible in your body; you cannot ask the absent people to decide what comes next." },
  } : {}),
});
const P = (pairId, order, title, characterIds, body, choices, revisitCondition, extraProof = []) => ({
  id: `le-path-${pairId}-${order}`, campaignId: `le-path-${pairId}`, order, title,
  sequence: 'bound-pair-sequence', pairingId: pairId, pairingName: HUNGER_PAIRINGS[pairId].name, undertakingSignature: PATH_JOURNEYS[pairId].signature,
  siteIds: [...ACTUAL_EARTH_IDS], characterIds, bindingScope: 'exact-path-record',
  triggerIntent: `Follow the existing ${HUNGER_PAIRINGS[pairId].name} undertaking and the consequences of its exact paid receipt.`,
  requiredProof: ['An actual hungerPaths journey for this exact pairing has a paid native receipt and a verified completed outcome in its own history; current policy alone is insufficient. A later interruption or explicit release retains that earlier history without inventing a success.', 'Bind the exact journey ID, source site, original civic/member authority, receipt and prior local outcome. Do not borrow another journey’s success.', ...extraProof],
  nativeTrigger: { minAct: 3, siteId: null, knownSiteIds: [], all: ['path-outcome'], any: [], path: { pairId, phase: 'outcome', receiptRequired: true, priorFulfillmentRequired: true, bindSiteFrom: 'journey.siteId', sameJourneyAsPredecessor: order > 1 } },
  body, choices, revisitCondition, optionalDetail: '', variants: pairId.startsWith('conversion-') ? conversionVariants(pairId) : {},
  presentation: { type: 'path-follow-on', hookStatus: 'requires-native-hook', requiresNativeHook: true, noAutomaticRewards: true, immutablePriorTestimony: true, namedPresence: presence, fixedYearsElapsed: false },
});
const paths = [];
paths.push(
  P('cultivation-unified', 1, 'The part of the garden you cannot taste', ['anika-rao'],
    `Rao has labeled the containers alike except for their sample numbers. You attend first to the richer chemistry. In the other container, her notes describe a small native community; you return to it and find little that would nourish you.

Both came from the protected garden. Keeping it has brought these lives within your attention without making their requirements resemble yours.

Slower roots would change your cultivation. A binding local stop would hold the remaining ground for assessment. You could instead withdraw the original promise and leave its purpose behind. Beneath the field notes Rao has added a request for both containers back.`,
    [pathChoice('roots', 'Pay to shift this pairing toward deep roots', 'deep-roots', "You pay to change Root Garden mode and its tending trade-off. The earlier protected service remains a separate duty."), C('stop', 'Accept a binding local destructive-work stop', 'grant-stop-work', "Harvesting and covered destructive orders stop at the site bound to this path. Assessment adds no resources."), C('release', 'Withdraw the exact original garden promise', 'path-release', "You withdraw this path promise explicitly. Paid services and separate rights keep their existing obligations.")],
    'Return after measured work under the chosen mode or stop, or an actual consequence of explicit promise withdrawal.'),
  P('cultivation-unified', 2, 'The weed in your perfect map', ['anika-rao', 'mateo-vera'],
    `Mateo has used the irregular patch as a landmark. Rao’s survey of the same patch concerns what lives there. On your first plan it was an interruption to be smoothed out; now two sets of notes cluster around its uneven edge.

Your reserves make it possible to consider leaving it. You notice how much harder that consideration becomes when you attend to the work waiting for food.

Rapid crops would supply more immediate work. An interrupted undertaking could be renewed only with its original asset working again. A local stop would prevent your next destructive simplification. You keep both surveys beside the plan, though neither fits neatly into it.`,
    [pathChoice('rapid', 'Pay for the actual rapid-crop trade-off', 'rapid-crops', "Gathering increases and regeneration falls, with the mode’s energy cost. Existing protections remain in force."), C('renew', 'Renew only the restored original undertaking', 'path-renew', "The interrupted path can renew only when its original work record confirms recovery."), C('stop', 'Make the local destructive-work limit binding', 'grant-stop-work', "The local stop limits what your body may do. Native ground already lost is not restored.")],
    'Revisit after the mode, restored undertaking or constrained harvest produces a new local result.'),
  P('cultivation-dominion', 1, 'The seeds under the governor’s desk', ['ruth-mensah'],
    `The harvest figure fills the governor’s display. Below it, the delegation sets down a container of seed and asks what the collector will leave in it.

Ruth’s question follows theirs: who must obey the reserve figure? If the collector can take it anyway, the delegation will have to ask again at the door. Your cultivation has made production possible here; your occupation determines who can make that request without fear.

You could pay for seed-reserve mode, forgive the unpaid arrears, or enforce collection. The seed must serve whatever comes after the meeting. The delegation waits with the container between its hands.`,
    [pathChoice('seed', 'Pay for the actual seed-reserve mode', 'seed-reserve', "Living Granary changes its civic reserve floor and metabolic trade-offs. The occupation continues."), C('relief', 'Forgive the bound community’s actual arrears', 'relieve-quota', "You forgive unpaid tribute only. This adds no grain or money and obtains no electoral consent."), C('collect', 'Enforce the actual investigated arrears', 'enforce-quota', "You pay to collect from the civic account. The consequences for industry and resistance remain yours to face.")],
    'Return after a real collection or production cycle reveals what remained in the subject treasury.'),
  P('cultivation-dominion', 2, 'A better harvest and the same locked office', ['ruth-mensah', 'noor-van-dijk'],
    `The delegation acknowledges the improvements wherever the work supports them: shifts with fewer interruptions, a dependable service, material for the next task. Then it asks for its allocation schedule. Your administrator still controls the office where the schedule is kept.

Noor’s correspondence describes emergency offices that kept finding reasons to remain open. Ruth asks how much obedience is still being demanded alongside the completed work.

Ending future quota collection would change the demand. Binding refusal would protect residents against forced treatment. Intensive cultivation would change production. None would turn the occupation into a voluntary arrangement. Outside the office, the next petition waits behind this one.`,
    [C('end', 'End future collection of this actual quota', 'end-quota', "Future collection ends. The occupation, arrears and payments already received remain recorded."), C('refusal', 'Make refusal of forced treatment binding here', 'honor-refusal', "Local protection blocks forced custody and fatal processing. The community has not thereby gained political independence."), pathChoice('intensive', 'Pay for the intensive quota-field mode', 'quota-fields', "The mode gathers faster and regenerates less. Its energy demand and continuing consequences apply.")],
    'Return after another actual quota, production or protected-resident decision changes this occupied place.'),
  P('cultivation-partnership', 1, 'The council votes for the inconvenient garden', ['ruth-mensah', 'anika-rao'],
    `The maintenance crew will have farther to walk under the council’s chosen layout. A path stays open, a difficult patch remains untouched, and the useful edge you wanted runs unused beside them. Rao explains the ecology. Ruth sends the other reasons people gave for their votes.

You read them twice. They had understood your proposal before choosing this one.

Habitat-first mode would change the garden’s priorities. A public inspection could give both parties evidence to argue from. Withdrawing the original pledge would end your commitment, leaving the partner’s title where it is. All three possibilities are on the council agenda. The longer walk is already drawn on the map.`,
    [pathChoice('habitat', 'Pay to make the shared habitat the priority', 'habitat-first', "Civic Garden changes gathering, regeneration and energy demands. Civic ownership remains intact."), C('inspect', 'Open the eligible working arrangement to inspection', 'publish-inspection', "You pay for the current inspection so the council can obtain independent evidence within its scope."), C('withdraw', 'Withdraw the bound cultivation promise explicitly', 'path-release', "You release this Paths pledge only. Local ownership, paid works and separate access terms continue.")],
    'Revisit when actual work or explicit withdrawal changes the council’s chosen arrangement.'),
  P('cultivation-partnership', 2, 'The key returned with thanks', ['ruth-mensah'],
    `The thanks occupy the first part of the message. Farther down, the partner asks to narrow your access: it needs part of the arrangement for another use.

You begin assembling the maintenance record, then leave it beside the request. All that work happened. The new use still needs room. Ruth asks how you intend to return the key and waits rather than completing the answer for you.

You could close this livelihood arrangement through notice, fund an eligible independent fallback, or alter your harvest within the access still granted. The partner has thanked you for what you did and asked you to do something inconvenient now.`,
    [C('notice', 'Close the affected livelihood arrangement with notice', 'close-arrangement', "You close this arrangement under its paid notice terms. Separate services and earlier contributions remain."), C('backup', 'Fund the partner’s eligible independent fallback', 'fund-civic-backup', "You pay for a civic alternative within current access. Future permission remains the owner’s decision."), pathChoice('harvest', 'Pay for the actual shared-harvest mode', 'shared-harvest', "The mode affects eligible ground within current access only. Its name cannot restore access already withdrawn.")],
    'Return after actual closure, independent operation or lawful harvest under the revised access.'),
  P('cultivation-commonwealth', 1, 'The orchard stops at her side', ['anika-rao', 'mateo-vera'],
    `At the center of your daughter’s map is a place you had put at the edge of yours. You called the approach a shared orchard. She has marked it beside another possible use.

Mateo retains both labels in his remote survey. Rao asks what the difference means for your maintenance plan. You follow the boundary inward, remembering tissue that once answered to you, and have to follow it outward again to find where her authority begins.

A gift would go into her reserve for her use. Seed-network mode would affect linked parent ground only. Ending the compact would end its contribution and transit rights. Her map remains open beside yours.`,
    [C('gift', 'Give the bound independent daughter real resources', 'gift-independent-daughter', "Your paid transfer enters the daughter’s reserve as her property. You specify neither a crop nor a response."), pathChoice('network', 'Pay for the parent-side seed-network mode', 'seed-network', "The regeneration and energy trade-off affects eligible linked parent tissue. Your daughter’s anatomy remains hers."), C('compact', 'End the exact contribution and transit compact', 'end-compact', "The agreement ends, taking its passage and contribution rights with it. Gifts and independent ground remain with their owners.")],
    'Return after the daughter actually spends her gift, the parent-side mode operates, or compact termination changes a real route.', ['If the current voice is the independent daughter, bind her actual continuing identity and compact. No other member may inherit the source receipt.']),
  P('cultivation-commonwealth', 2, 'A family recipe nobody owns', ['anika-rao'],
    `Your daughter’s message dwells on a feature you would have arranged differently. She is pleased with the use she found for the supported boundary. You recognize that pleasure before you can put aside your disappointment.

Rao compares the arrangements without naming either gardener the original. Keeping both will take explanation, separate support and room; their differences are beginning to interest you.

A larger parent reserve mode would cost you material. Another gift would belong to her, as any earlier gift still does. You could release your original cultivation pledge. Before answering, you study the feature she described for a little longer.`,
    [pathChoice('reserve', 'Pay for the locally owned family-reserve mode', 'family-reserve', "Gathering and regeneration change on linked parent tissue. This creates neither a shared treasury nor a claim on your daughter."), C('gift', 'Make another actual gift without directing its use', 'gift-independent-daughter', "You pay the identified independent daughter. She decides how the transferred material will be spent."), C('release', 'Release the parent’s original path pledge', 'path-release', "You withdraw your promise explicitly. Its funded assets remain, and your daughter keeps her property.")],
    'Return after independent spending or the parent’s actual changed work gives the disagreement a new consequence.')
);
paths.push(
  P('parasitism-unified', 1, 'The host closes for a shift change', ['lukas-adler'],
    `Output falls during the handover. Through the host you feel machinery waiting while people check what the previous shift has left them. Nothing has failed.

Lukas’s timetable shows the gap plainly. You keep looking for work to fit inside it. The people doing the checks are already working, though the interval yields less for you. You can feel how long the pause lasts without knowing every check that fills it.

Host-repair mode would take a smaller additional share. You could propose new terms or deepen the tap within your authority. Afterward the host would still have its machinery, its people and these pauses. Your body waits for the shift to begin.`,
    [pathChoice('nurse', 'Pay for the actual host-repair mode', 'host-repair', "Veins of One takes a smaller additional share from occupied hosts, with its stated metabolic trade-offs."), C('terms', 'Offer revised terms to this exact productive host', 'negotiate-host-terms', "The institution can accept, counter or refuse. Until it answers, the proposal supplies no additional output."), pathChoice('tap', 'Pay to deepen the actual tap', 'deep-tap', "Where applicable, the mode takes more of the occupied civic remainder and requires more maintenance and supervision.")],
    'Return after the next real productive interval shows the actual host receipts and interrupted or retained work.'),
  P('parasitism-unified', 2, 'The operator’s joke has a second audience', ['lukas-adler', 'anika-rao'],
    `Lukas forwards an operator’s joke: you are the only customer who complains through the floor. He does not tell you how to read the laughter. People joke near danger as well as near friends.

You have learned the host’s rhythms through the output agreement. The host has learned where you need them. Rao asks what you intend to do with that mutual knowledge.

A destructive-work stop would give the host a binding assurance. Inspection would open the exchange to scrutiny. New terms could put your request into words before anything changed at the tap. A vibration comes through the floor while you consider the reply.`,
    [C('stop', 'Bind local destructive work to a stop', 'grant-stop-work', "The local stop constrains parent harvesting and covered orders. It cannot protect the host from every outside actor."), C('inspection', 'Accept the current independent inspection', 'publish-inspection', "You pay for the specified inspection access. Anything left uninspected remains outside its findings."), C('terms', 'Negotiate a different real host bargain', 'negotiate-host-terms', "The institution must answer the new proposal before its terms can change the output agreement.")],
    'Return after an actual inspected exchange, constrained order or negotiated counteroffer changes the working relationship.'),
  P('parasitism-dominion', 1, 'The collector who brought a second receipt', ['ruth-mensah'],
    `Two sheets accompany the remittance. One gives the amount paid. The other lists the work postponed to find it. Your administrator would remove the second; Ruth asks for the incorrect entry to be pointed out.

Your court needs food. You read the postponed work with that need still moving through you, calculating how much the host can surrender before the next collection becomes harder to meet.

Protected-larder mode could be paid for, or an existing payment acknowledged. Unpaid arrears could be forgiven; the demand could be enforced. The collector has put the sheets together. You have not yet separated them.`,
    [pathChoice('larder', 'Pay for the actual protected-larder mode', 'protected-larder', "Tithe Dominion changes its reserve floor and metabolism. Current occupation remains in place."), C('relief', 'Forgive actual arrears at this bound host', 'relieve-quota', "You change the unpaid amount only. Payments already made and local work postponed remain in the account."), C('enforce', 'Enforce the current investigated demand', 'enforce-quota', "Paid enforcement draws from the civic account. Its consequences remain recorded.")],
    'Return after another actual tribute cycle or native enforcement result changes the two sheets.'),
  P('parasitism-dominion', 2, 'The office learns how to say no', ['ruth-mensah', 'leila-haddad'],
    `The subject office has calculated which service will fail first after the next collection. It has included the connection to your own body. Leila reads the figures as bargaining from a supplier that has discovered where it is needed.

You could choose the hungrier court and accept its consequences. You could end future quota collection, leaving past debt recorded. Binding protection here would remove forced or fatal treatment from the responses residents must fear.

Ruth points to the address at the top. The office sent its calculation directly to you, without asking the administrator to soften it. The town remains occupied. Its arithmetic is now in your attention.`,
    [pathChoice('court', 'Pay for the actual hungry-court mode', 'hungry-court', "Subject treasuries have a lower reserve floor, and supervision requires more support. Overcollection still has consequences."), C('end', 'End future collection at this bound quota', 'end-quota', "The quota takes no further collections. Existing arrears and occupation remain."), C('protect', 'Make protection from forced treatment binding here', 'honor-refusal', "Forced custody and fatal processing are blocked at this site until you withdraw the protection explicitly.")],
    'Return after actual collection stops, an intensified cycle operates, or the guard constrains a feared response.'),
  P('parasitism-partnership', 1, 'The valve closes during a useful conversation', ['leila-haddad', 'lukas-adler'],
    `The valve closes for the permitted review. A moment before, the conversation had been easy. Now your planning registers the missing flow and keeps returning to it.

Leila asks you to let the review run without making it a quarrel. Lukas wants to know what you could draw on if the host were unavailable. Your dependence has become perceptible at the very place where the agreement gives the partner a choice.

Backup gardens would shift more feeding onto your eligible ground. Efficient service would reduce your needs another way. You could propose different terms, including reliability at a price the partner could refuse. The channel stays open while the valve is closed.`,
    [pathChoice('gardens', 'Pay to grow the parent’s actual backup gardens', 'backup-gardens', "Licensed Dependence changes gathering, regeneration and energy demands. It does not raise the agreed host share."), pathChoice('efficient', 'Pay for the actual efficient-service mode', 'efficient-service', "The maintenance and gathering trade-off lowers your demand. The contract remains unchanged."), C('terms', 'Ask the partner for new explicit terms', 'negotiate-host-terms', "Your partner receives the proposal, free to counter its terms or refuse them.")],
    'Return after the next real host review, independent harvest interval or accepted terms result.'),
  P('parasitism-partnership', 2, 'The cheaper supplier keeps a longer route', ['leila-haddad', 'ruth-mensah'],
    `The partner keeps the competing offer on the page after correcting its figures. It would cost more, or do less, than your service in some respects. It would also keep running through a disagreement with you. Leila recognizes why the partner wants it and still winces at the bill.

Ruth proposes inspection so that neither offer has to be judged solely by its own account. You compare the corrected figures against the cost of keeping that second route available.

You could fund the eligible independent fallback, open the current inspection, or close this livelihood arrangement with notice. Your service might win the comparison again. The partner has not offered to stop making comparisons.`,
    [C('fallback', 'Fund the partner’s eligible independent fallback', 'fund-civic-backup', "You pay for an independent civic alternative. It stays outside your command and buys no lasting preference for your service."), C('inspect', 'Open the current working arrangement to inspection', 'publish-inspection', "You pay for independent findings within the inspection’s scope to inform the comparison."), C('notice', 'Close this arrangement through its actual notice process', 'close-arrangement', "This livelihood arrangement closes. Its assets are not seized and unrelated agreements continue.")],
    'Return after an actual independent delivery, inspection result or completed notice changes the partner’s options.'),
  P('parasitism-commonwealth', 1, 'She spent the gift on something else', ['anika-rao'],
    `The report from your daughter describes what her project bought. It is alive and useful. You look for the shape you had imagined when the material left your reserve and do not find it.

She understood the gift. What she did not receive was the instruction you never spoke. Rao’s correspondence asks what you think of the expenditure, and you find the answer taking longer than the transfer did.

Another gift would again leave its use to her. You could provision yourself more heavily from eligible parent ground, or end the compact and lose contribution and transit together. The earlier material remains hers. She is waiting for your reply about what she made.`,
    [C('gift', 'Make another real gift to the independent daughter', 'gift-independent-daughter', "The recipient owns the transfer and chooses its use. Praise or a reciprocal payment is not part of the gift."), pathChoice('self', 'Pay for the parent’s self-provision mode', 'self-provision', "Dependent Brood changes parent gathering, regeneration and energy demands. Daughter contributions do not increase."), C('end', 'End the exact contribution and transit compact', 'end-compact', "Rights under the compact end. The daughter keeps the gift and the project she made with it.")],
    'Return after actual independent spending, changed parent provision or the concrete effects of compact termination.', ['The exact original daughter-gift receipt must identify a completed, surviving independently chosen paid project before this scene can report what her gift bought.']),
  P('parasitism-commonwealth', 2, 'The request addressed to someone who can refuse', ['ruth-mensah', 'anika-rao'],
    `Your daughter’s reply names another use for her resources. It says no to the request and continues the conversation. You search between the two for a qualification she has not written.

Ruth asks what words would be sufficient to end the request. Rao asks what your body will do about the shortage. Both questions remain after you read the reply again.

A leaner parent mode would lower gathering along with maintenance. A gift could help her without buying a different answer. Ending the compact would remove rights on both sides. Her proposed use is still there in the message, waiting to be understood on its own terms.`,
    [pathChoice('lean', 'Pay for the actual lean-parent trade-off', 'lean-parent', "Linked parent tissue gathers less and needs less maintenance. The existing limits on contributions remain."), C('gift', 'Support her own work with an actual gift', 'gift-independent-daughter', "The resources become hers. Her refusal stands, with no return owed for the gift."), C('end', 'Terminate the exact compact and its rights', 'end-compact', "Contribution and transit rights end with the agreement. Previous gifts and daughter holdings remain hers.")],
    'Return after changed parent demand, independent spending or actual lost transit makes the refusal materially legible.')
);
paths.push(
  P('migratory-unified', 1, 'The ache where the shore used to be', ['ines-alarcon', 'anika-rao'],
    `Attention travels along an old route and returns without the sensation you expect. The moving body has left that place. Rao asks what support remains there; Inés asks you to keep the source address distinct from the vessel’s position.

A return root would still need maintenance at that address. Distance makes it harder to attend to, even while the old sensory habit keeps sending you back.

You could pay for a lighter footprint, release the return promise, or renew it after its actual support has recovered from interruption. The crossing remains in your history. The shore’s inhabitants cannot be counted by the absence you feel in yourself.`,
    [pathChoice('light', 'Pay for the actual light-footprint mode', 'light-footprint', "Wandering Hive changes maintenance, gathering and regeneration. Ships still require their usual fuel and permissions."), C('release', 'Release this exact return-body promise', 'path-release', "You end this Paths protection explicitly. Paid works and their separate duties remain."), C('renew', 'Renew only after the interrupted return work recovers', 'path-renew', "The original work record must confirm restored operation before the path can be fulfilled again.")],
    'Return after a real voyage, maintained source interval or explicit release changes the relation between body and address.'),
  P('migratory-unified', 2, 'One mind, two useful directions', ['ines-alarcon'],
    `Inés marks the supplies beside the next route. The chart already lets your attention travel all the way to the destination. The vessel cannot yet follow.

At the source, another commitment draws on the same reserve. You hold both requirements in mind and still come up short when you put the material against them.

Departure-feast mode would gather faster and leave poorer regeneration. A paid legal passage would move real cargo or passengers. A binding local stop would keep destructive harvest out of the new plan. Inés has left the timetable unfinished until you choose a destination. The source’s requirement remains beside it.`,
    [pathChoice('feast', 'Pay for the real departure-feast mode', 'departure-feast', "Gathering rises and regeneration falls. All existing protections continue to bind the body."), C('voyage', 'Fund a legal passage of actually available cargo', 'fund-transport', "You pay for an authorized vessel or route and owned cargo. The destination must await arrival to receive it."), C('stop', 'Bind the source to a local destructive-work stop', 'grant-stop-work', "Source harvesting and destructive orders are constrained. You must still obtain replacement provisions.")],
    'Return after actual loading, passage or source provision reveals the cost of the chosen direction.'),
  P('migratory-dominion', 1, 'The garrison does not fit in the farewell', ['ruth-mensah', 'ines-alarcon'],
    `A draft farewell and a garrison supply request arrive together. The farewell concerns the ruler’s departure. The request concerns bodies that may still be in town afterward.

Inés asks which bodies are traveling. Ruth asks what the subjects should expect from officers supplied under a more distant authority. Several plans already lay claim to the material at their source.

You could pay for garrison stores, end future collection of the quota, or fund a legal civilian departure to a verified receiver. None would load the occupation itself aboard a ship. The garrison request still names the town as its destination.`,
    [pathChoice('stores', 'Pay for the actual garrison-stores mode', 'garrison-stores', "Caravan Dominion changes subject reserves and local metabolism. No force group moves as a result."), C('quota', 'End the town’s future quota collection', 'end-quota', "You end future quota collection. The occupation and its outstanding arrears continue."), C('people', 'Fund a separately received civilian departure', 'fund-evacuation', "Eligible residents take a lawful, supported route. The garrison stays at its present location.")],
    'Return after actual local supply, ended collection or a completed civilian journey changes who remains.'),
  P('migratory-dominion', 2, 'An order takes longer than a rumor', ['ruth-mensah', 'leila-haddad'],
    `News of your intended return has reached the town ahead of a supported plan. Your administrator finds the news helpful. Leila asks what it supplies to the waterworks.

Instructions take longer to arrive now. Under the continuing occupation, local people have used the interval to organize. Ruth forwards their calculation: what they could provide, and what they would have to stop providing elsewhere.

Caravan provisioning, relief of actual arrears, or binding protection against forced treatment at the source would each change that calculation. None makes the rumor a voyage. A vessel would still need provisions, a legal route and somewhere to arrive.`,
    [pathChoice('caravan', 'Pay for the actual caravan-provisioning mode', 'provision-caravan', "Gathering, regeneration and energy demands change at occupied sites. This mode loads no cargo."), C('arrears', 'Forgive the bound town’s real arrears', 'relieve-quota', "You reduce the specified unpaid account. No delivery occurs and the occupation remains."), C('protection', 'Make protection from forced treatment binding here', 'honor-refusal', "The source-site promise blocks forced custody and fatal processing until explicitly withdrawn.")],
    'Return after actual collection, provision or a protected decision contradicts or substantiates the rumor.'),
  P('migratory-partnership', 1, 'The return invitation has an expiry', ['ines-alarcon', 'ruth-mensah'],
    `The harbor’s message welcomes a return subject to terms that must be checked when you come back. Inés finds nothing unusual in it. You keep recalling the earlier welcome as if its sound could fix a place permanently within your reach.

Ruth asks about support at the source during your absence. The return service has a maintenance requirement, regardless of how useful your departure was.

Return-gardens mode would put material behind the relationship. An independent fallback could give the partner less need of you. Explicit withdrawal would end the original pledge before a missed delivery announced the change. The harbor’s terms remain attached to its welcome.`,
    [pathChoice('gardens', 'Pay for the real return-gardens mode', 'return-gardens', "Pilgrim Compact changes regeneration, gathering and service demands. Civic access does not expand."), C('alternative', 'Fund the partner’s eligible independent fallback', 'fund-civic-backup', "You support the local alternative. Whether another invitation follows remains the partner’s choice."), C('withdraw', 'Withdraw the original return-body pledge', 'path-release', "You explicitly release this path protection. Paid works and other contractual obligations continue.")],
    'Return after maintained service, independent operation or an actual changed access term gives the invitation substance.'),
  P('migratory-partnership', 2, 'The port says yes to a smaller visit', ['ines-alarcon', 'ayu-pranoto'],
    `Ayu’s correspondence explains the smaller invitation. Another route already uses the berth; its passengers made their plans before you. Inés reads the available opening without calling it an insult.

You could fund a passage that fits, pay for passage-stores mode and gather a different reserve, or close an affected livelihood arrangement through notice. The shore could not easily withstand all the power you might bring against an ordinary scheduling refusal. The berth is the same size in both the larger plan and the smaller invitation.

Inés returns to the berth times. Ports have inadequate room for bodies going somewhere. She is waiting to learn which of the available times you can use.`,
    [C('passage', 'Fund only the newly authorized smaller passage', 'fund-transport', "You pay for a journey within current capacity, cargo and access. An earlier invitation cannot replace current permission."), pathChoice('stores', 'Pay for the actual passage-stores mode', 'passage-stores', "Local harvesting and service demands change. The mode creates no cargo and leaves the accepted berth unchanged."), C('notice', 'Close the affected arrangement with actual notice', 'close-arrangement', "You pay to end the livelihood arrangement through its lawful process. The port keeps its authority.")],
    'Return after the constrained passage arrives, provision changes or notice closes the actual arrangement.'),
  P('migratory-commonwealth', 1, 'Her destination stays on her chart', ['ayu-pranoto', 'anika-rao'],
    `Your daughter sends a chart so the two journeys can be coordinated. Her destination lies away from yours. The line is already there when you receive it.

Ayu asks which vessel belongs to each proposal. Rao asks whose staging ground the plan uses. You look again at the orchard you had called shared support, checking where that description starts to imply a reason for your daughter to stay.

Parent-side staging orchards would change your provision. A gift would enter her independent reserve. Ending the compact would end the passage rights connecting the plans. None of these choices moves the destination she has marked.`,
    [pathChoice('orchards', 'Pay for the actual parent-side staging orchards', 'staging-orchards', "Daughter Diaspora changes linked parent ground and council energy demands. Your daughter’s ships and stores are unaffected."), C('gift', 'Give the independent daughter resources for her own use', 'gift-independent-daughter', "The transfer belongs to your daughter. It directs no voyage and creates no shared ownership."), C('compact', 'End the exact transit and contribution compact', 'end-compact', "The agreement’s rights end. Separately owned vessels, gifts and plans stay with their owners.")],
    'Return after her actual independent spending or a changed real passage right affects the two plans.'),
  P('migratory-commonwealth', 2, 'A departure council cannot pack the hull', ['ayu-pranoto', 'ines-alarcon'],
    `Ayu reads the council’s agreed sentence about mutual support, then asks where it goes on the manifest. Inés laughs before helping list the missing supplies.

The reserves still belong to separate minds. One member might travel later; another might choose different passengers or a different route. Agreement on a direction has not given the dispatcher any of their stores.

You could fund departure-council mode, pay for an authorized passage of your own, or give material to a recipient free to use it elsewhere. The agreed sentence stays in the record. Below it the manifest has space for provisions, assent and loading that have yet to be supplied.`,
    [pathChoice('council', 'Pay for the real departure-council mode', 'departure-council', "Parent gathering, maintenance and council energy demands change. Ownership and consent for each voyage remain separate."), C('sail', 'Fund the passage the parent actually commands', 'fund-transport', "You pay for travel with existing cargo and a lawful vessel you own or its controller authorizes."), C('gift', 'Send a paid gift without directing the recipient’s route', 'gift-independent-daughter', "The named independent daughter receives the material. Her destination and spending remain her decisions.")],
    'Return after actual loading, arrival or independent expenditure shows which part of the council sentence became physical.')
);
paths.push(
  P('conversion-unified', 1, 'The new surface has an old edge', ['anika-rao'],
    `Sensation comes from an edge that was not yours before. You can attend to it more easily than to the operation that made it possible. The map shows a larger body and leaves the rest to the account.

Rao asks for that account to distinguish ground turned into tissue, people continuing in supported life, and people killed for food. Each leaves different voices available afterward. Your awareness can retain the distinctions even when enlargement feels continuous.

Faster digestion or efficient digestion would change your next work. Binding protection would prohibit forced and fatal treatment at the source. The old loss, if one occurred, would remain while the new edge continued to feel.`,
    [pathChoice('fast', 'Pay for the actual fast-digestion mode', 'fast-digestion', "Devouring Hive changes gathering, maintenance and energy demands within the scope currently permitted."), pathChoice('efficient', 'Pay for the actual efficient-digestion mode', 'efficient-digestion', "The mode gathers more slowly and needs less maintenance. It converts no additional ground on its own."), C('refusal', 'Bind future treatment of residents against force', 'honor-refusal', "Protection blocks forced custody and fatal processing at the source. Earlier deaths remain irreversible.")],
    'Return after a new actual metabolic interval or protected resident decision changes the larger body’s next need.'),
  P('conversion-unified', 2, 'The answer the archive cannot give', ['anika-rao', 'ruth-mensah'],
    `You consult the saved statement again. The answer is clear, unchanged by everything that has happened since it was made. It fits the account you are preparing almost too well.

Ruth asks for the source. Rao asks whether a supported person can still answer, whether this is a dated recording, or whether you remember only an outcome. The public account will need to say which.

Survivors in forced custody could be released. Eligible adults could consider a voluntary petition. A binding stop could protect remaining ground from destructive work. These are choices among what remains. The saved statement will not hear them and revise itself.`,
    [C('release', 'Release an actual surviving cohort from forced custody', 'release-living-custody', "The identified living cohort is released from forced custody. Nobody killed can be included in the release."), C('petition', 'Fund a real bounded voluntary petition', 'petition-living-incorporation', "The independent civic process asks eligible living adults now. An archived agreement is not their present consent."), C('stop', 'Accept a binding local destructive-work stop', 'grant-stop-work', "Local harvesting and covered destructive orders are constrained. Earlier losses of life and habitat remain.")],
    'Return after the exact living release, civic decision or constrained action establishes a new answer.'),
  P('conversion-dominion', 1, 'The enclave has learned your appetite', ['ruth-mensah', 'noor-van-dijk'],
    `On the subject community’s plan, the feeding boundary is drawn more carefully than the administrative line. Noor follows it around the inhabited enclave. The inhabitants have noted when supplies leave and where a movement of your tissue makes departure difficult.

That knowledge could help them coordinate with you. It could also help them escape. Ruth asks your administrator to identify the promises still binding before the next collection is discussed.

Kept-subjects mode could be paid for. Refusal could receive enforceable protection. The throne’s appetite could grow within the permissions that remain. Whatever you choose, people have been studying the body around their homes.`,
    [pathChoice('subjects', 'Pay for the actual kept-subjects mode', 'kept-subjects', "Devouring Dominion changes civic reserves and regeneration. The community remains a subject."), C('protect', 'Make protection from forced treatment binding here', 'honor-refusal', "Forced custody and fatal processing are blocked at this source until you explicitly withdraw the protection."), pathChoice('throne', 'Pay for the actual hungry-throne mode', 'hungry-throne', "Gathering, regeneration and reserve trade-offs apply only where current protective terms permit them.")],
    'Return after an actual collection, protected refusal or supplied local response changes the enclave’s plan.'),
  P('conversion-dominion', 2, 'The boundary survives a useful refusal', ['ruth-mensah'],
    `The council returns the relocation order with another plan. It would keep the workshop near its workers and send your body along a less convenient route.

Your administrator dwells on the plan’s usefulness. You can sense the relief: here is a reason to accept the refusal without discussing whether the council may refuse an inconvenient order at all.

You could end future quota collection, forgive arrears, or impose further coercive living incorporation where authority and protections permit. None would turn the council’s answer into consent to your rule. Its plan still shows people living outside your body, with a workshop they know how to use.`,
    [C('quota', 'End the enclave’s actual future quota collection', 'end-quota', "Future quota collection ends. The occupation continues, and earlier payments remain recorded."), C('arrears', 'Forgive the enclave’s real unpaid arrears', 'relieve-quota', "You forgive the existing debt only. Political authority and past payments stay unchanged."), C('custody', 'Impose only a legally eligible living custody', 'force-living-incorporation', "Existing protections still block conflicting orders. Any permitted cohort remains alive, supported and held by force.")],
    'Return after a real quota change, permitted custody result or rejected conflicting command alters the council’s position.'),
  P('conversion-partnership', 1, 'The consent form has two different maps', ['anika-rao', 'ruth-mensah'],
    `Ruth lays out the two maps separately. One marks the permitted alien footprint. The other names the living community whose authority permitted it. When laid together their edges seem to promise a single answer.

Rao asks what the original operation completed. Permission for a footprint did not enroll its inhabitants. Living incorporation, where it occurred, did not enroll the rest of the municipality.

Living-refuges mode, an eligible inspection and a new voluntary petition each address a different part of that agreement. You consider them with the maps still apart. Your next growth could make the distance between those edges matter.`,
    [pathChoice('refuge', 'Pay for the actual living-refuges mode', 'living-refuges', "Consented Transformation changes regeneration, gathering and protection demands. Civic members are not absorbed."), C('inspect', 'Open the current working boundary to inspection', 'publish-inspection', "You pay for independent access to the eligible current arrangement, with no broader inspection granted."), C('petition', 'Ask a real new bounded cohort through its civic process', 'petition-living-incorporation', "You pay for a new petition under current adult eligibility and institutional authority. Earlier access grants no consent over a person’s body.")],
    'Return after actual inspected work, a fresh civic decision or the mode’s material effect tests the two boundaries.'),
  P('conversion-partnership', 2, 'The resident who declines to recommend it', ['ruth-mensah', 'anika-rao'],
    `A resident could find continued life in supported tissue worth choosing and still hesitate when a neighbor asks for a recommendation. Rao asks you to leave room for such an answer. Ruth wants to know whether support would continue after it.

The question takes its place beside the maintenance schedule. You cannot expect the voices living with an arrangement to describe it in one way forever.

Binding refusal would protect against future forced treatment. Reciprocal-provision mode would change support. Releasing the original pledge would end that particular undertaking where permitted. None supplies a warmer answer from a resident or permission for the next transformation.`,
    [C('refusal', 'Make refusal of forced treatment binding at this source', 'honor-refusal', "Protection limits future forced or fatal action. Supported residents need not endorse you to receive it."), pathChoice('stores', 'Pay for the actual reciprocal-provision mode', 'reciprocal-provision', "Gathering, maintenance and service-energy trade-offs apply. Civic members remain separate."), C('release', 'Release the exact original path pledge explicitly', 'path-release', "Only the original pledge ends. Supported people, paid work and separate civic rights retain their own obligations.")],
    'Return after an actual protected refusal, provision interval or explicit path withdrawal changes the relationship.',
    ['This scene’s living-resident discussion requires the exact original path to have completed consenting living incorporation with a still-supported cohort; a ground-only result cannot unlock it.']),
  P('conversion-commonwealth', 1, 'Two appetites meet at a boundary', ['anika-rao', 'mateo-vera'],
    `Your daughter has shaped her frontier around purposes of her own. Between the two plans lies ground you both noticed. As the plans are compared, each mind begins asking the other to leave part of it alone.

Mateo marks ownership before routes. Rao adds the ecological account: even two independent minds in agreement can do great damage to lives outside the family. The routes must be considered with those limits still marked beside them.

Council-boundaries mode would affect linked parent tissue. Frontier-appetite mode would strengthen your own growth. A local stop would restrain your destructive work. Her next order remains hers, and neither of your maps can supply the ground’s consent.`,
    [pathChoice('boundary', 'Pay for the actual council-boundaries mode', 'council-boundaries', "Many-Minded Hunger changes linked parent maintenance, gathering and council energy. Your daughter’s command is untouched."), pathChoice('frontier', 'Pay for the actual parent frontier-appetite mode', 'frontier-appetite', "Gathering and maintenance change on eligible linked parent tissue only. Daughter land and wider ecological consent remain separate."), C('stop', 'Bind the parent source to a destructive-work stop', 'grant-stop-work', "The parent-site stop constrains your actions. It issues no orders to an independent member.")],
    'Return after actual parent work, an independent daughter decision or the bound stop changes the shared boundary.'),
  P('conversion-commonwealth', 2, 'The council cannot vote a body into yours', ['anika-rao', 'ruth-mensah'],
    `The proposal says together until it reaches the change to a particular body. There your daughter has put her own name in place of the pronoun.

Ruth asks what decision is being requested. Rao follows the cost through tissue, people and continuing support, checking whose each would be. With such similar hungers it is easy to finish another mind’s answer before hearing it.

You could give your daughter material without instructions, seek a voluntary human petition within your own authority, or end the compact and its rights. A council vote cannot make her an organ. The revised proposal takes longer to read because the names are now written out.`,
    [C('gift', 'Transfer a genuine gift to the independent member', 'gift-independent-daughter', "The recipient owns and controls the paid material. The transfer purchases no change to their body."), C('petition', 'Seek only a locally valid voluntary human petition', 'petition-living-incorporation', "An eligible civic cohort may consider living incorporation. A daughter cannot give consent for anyone else."), C('compact', 'End the exact contribution and transit compact', 'end-compact', "The compact’s rights end. Independent minds and bodies remain, along with gifts and the record of earlier consequences.")],
    'Return after actual independent spending, a bounded civic decision or changed passage rights gives the restored names practical force.')
);
const O = (order, title, siteId, characterIds, proof, body, choices = [], revisitCondition = 'Read again as the same dated observation; only fresh attributable evidence can produce a new entry.') => ({
  id: `le-ordinary-${String(order).padStart(2, '0')}`, campaignId: 'le-ordinary-life', order, title,
  sequence: 'independent', siteIds: [siteId], characterIds, bindingScope: 'exact-site-and-subject',
  triggerIntent: choices.length ? 'A real ordinary local situation offers a bounded practical decision.' : 'A real local condition offers an optional quiet observation, without demanding a response.',
  requiredProof: ['The named site is known and its actual living people, service, body or loss matches this scene; a character profile is not proof of personal presence.', ...proof.requiredProof],
  nativeTrigger: { minAct: proof.minAct || 3, siteId, knownSiteIds: [siteId], all: ['contact', ...proof.all], any: proof.any || [] },
  body, choices, revisitCondition, optionalDetail: '', variants: {},
  presentation: { type: choices.length ? 'ordinary-life-decision' : 'observation', hookStatus: 'requires-native-hook', noAutomaticRewards: true, immutablePriorTestimony: true, namedPresence: presence, fixedYearsElapsed: false, readOnly: !choices.length },
});
const ordinary = [];
ordinary.push(
  O(1, 'The glove nobody accused you of eating', 'city', ['anika-rao'], { minAct:2, all:['inhabited','anatomy'], requiredProof:['A living station contact exists; this is an ordinary observation with no item, population or material transfer.'] },
    `Someone asks whether you have eaten the missing glove, and then looks toward your tissue. The question hangs there while Rao searches behind a storage box.

She lifts out the glove. Its owner takes it back, a little disappointed by the ordinary explanation. No alarm has sounded. You keep attending to the glance that followed the joke, trying to understand how fear could briefly share a room with amusement. You follow the chair question carefully, relieved to have an ordinary distance to consider.

The owner puts the glove on. Someone asks where the chair should go. The contact continues without any alteration to its terms.`),
  O(2, 'A conversation facing the wall', 'city', ['anika-rao'], { all:['living-person'], requiredProof:['An exact supported consenting person in hungerMinds has a legal family contact or current agreed operation; a general cohort cannot impersonate that person.'] },
    `The visitor turns the chair toward the wall at the supported resident’s request. It will not stop you perceiving the conversation; both people know that. It gives their attention somewhere to rest besides your response.

Rao asks you to wait before supplying the helpful detail you already possess. You hold it, feeling the impulse to interrupt recur.

Paid family contact could provide the channel this living person is allowed. Ending their agreed operating allocation would free them from that work. Neither would add a privacy capability your body lacks. The turned chair remains a request even where it cannot be a barrier.`,
    [C('contact', 'Fund this living person’s actual family contact', 'fund-mind-contact', "You pay for contact with this supported person, within the consent and limits of their existing arrangement."), C('stop', 'End this person’s current agreed operating allocation', 'stop-mind-operation', "The work allocation ends while the person stays alive with support. This adds no new privacy control.")],
    'Return only after the exact contact or operation change produces a real personal event.'),
  O(3, 'Lunch beside the impossible machine', 'foundry', ['lukas-adler'], { all:['inhabited','service'], requiredProof:['An actual maintained industrial service and surviving workers are present; no new worker cohort is spawned.'] },
    `Lukas reports a new use for the installation. A particular spot beside it keeps a lunch container warm without overheating it. The workers have found it without a proposal.

The contact channel picks up an argument about the smell. One worker says the food tastes of the impossible machine; another says it did that before you came. They notice the open channel and continue.

You know the plant’s measurements of the service. You have no measure for this use, or for whether mentioning it would make the containers disappear. Lukas does not answer your question. He is finishing his lunch break.`),
  O(4, 'The market’s inconvenient closing time', 'metropolis', ['ruth-mensah'], { all:['inhabited','service'], requiredProof:['Actual civic services and a living municipal authority exist; describe a local market, not ownership of Delhi.'] },
    `The stalls close while your best-supported work interval still has time to run. Ruth sends the market schedule, with the traders’ other obligations and the transport hours that constrain it.

Reliable service has helped them. Now they want to know whether keeping it will require them to stay open to suit you. The request appears again in the correspondence after the first account of your benefits.

An eligible fallback could give them another source. Inspection could open the service to scrutiny. Binding refusal could protect against forced treatment here. The market hours would still have to fit lives that continue after the stalls close.`,
    [C('backup', 'Fund the eligible municipal fallback', 'fund-civic-backup', "You pay for an independent local service alternative. Market income and attendance remain unaffected by the payment itself."), C('inspect', 'Open the current service to public inspection', 'publish-inspection', "You pay for inspection so someone independent can check the arrangement’s limits."), C('refuse', 'Protect residents here against forced treatment', 'honor-refusal', "Protection blocks forced custody and fatal processing here. Traders keep control of their working hours.")]),
  O(5, 'Rain in the old pilot’s recording', 'archipelago', ['ayu-pranoto'], { all:['passage'], requiredProof:['A real paid passage and current living correspondence or an explicitly dated pilot record exist; the recording causes no weather or route event.'] },
    `Among Ayu’s route notes is an old recording. Impacts repeat overhead. Gradually you understand the roof and the small dry space beneath it: rain heard from inside a boat.

Water has crossed far larger surfaces of your body. Here the thin roof makes an outside, and listening from that small inside changes the sound for you. The old recording ends, and the present route notes wait beside it.

Ayu points out what a passenger can hear of the boat’s steady course. You listen for it. When the rain grows louder you return to the brief pause just before, where the shelter is still audible without a word being said about it.`),
  O(6, 'The ceremony has no useful output', 'floodplain', ['ruth-mensah'], { all:['consumed-loss'], requiredProof:['Exact completed fatal consumption with real victims at this site; retain the actual identifiers and counts. No ecological loss, departure or generic damage may trigger a funeral for people.'] },
    `Through the channel the organizers permit, Ruth gives the location of a ceremony for people killed in the consumption. Surviving neighbors are arranging it. They may not want you there.

You attend to the names without finding any task they can perform for you. Later help might be accepted from your body; that would not alter these deaths or settle whether you were forgiven.

The report ends after the gathering has dispersed. Someone remained to return the borrowed chairs. You follow that small piece of work to its end, among the people who are still able to carry things home.`),
  O(7, 'Two memories of the blue cup', 'city', ['anika-rao'], { all:['living-person'], requiredProof:['A supported existing preserved individual has a recorded personal memory/contact; no new person or family tie is inferred.'] },
    `“Blue,” the living speaker says. The visitor remembers a white cup with a blue mark. You begin comparing the accounts with what you can recover.

Rao asks you to wait. The disagreement continues quite happily without a measurement from you. Each person objects to a different part of the other’s memory, and neither seems eager to finish. Both versions have left you with a cup, but only these two people can continue this particular argument about it.

At last the supported person asks what became of the cup afterward. You leave the question on its way to the visitor. Your exact records have not yet been requested.`),
  O(8, 'The end of the borrowed shift', 'foundry', ['lukas-adler'], { all:['living-person'], requiredProof:['An actual supported preserved person has an active consenting institutional operation; exact operation identity and person consent remain available.'] },
    `The useful shift is over. The person who helped run it asks to stop, and Lukas notices the hesitation in the thanks that follow.

The configuration is working; another demand is ready. You feel the convenience of continuing it. The agreed end has arrived at just the moment when ending would cost something. Their next answer does not belong to the waiting demand.

Stopping the actual allocation would change the institution’s trade-off. A lawful family contact would offer the supported person another use of time, without another work obligation. They wait while the demand remains in your attention. They have asked to finish the shift.`,
    [C('end', 'End the exact agreed institutional allocation', 'stop-mind-operation', "The operating commitment ends and the institution’s usual trade-off returns. Support for the person continues."), C('contact', 'Fund the person’s separately consenting family contact', 'fund-mind-contact', "Paid contact becomes available within existing consent. The work allocation continues unless ended separately.")]),
  O(9, 'The complaint that is about the noise', 'saltfront', ['leila-haddad'], { all:['inhabited','service'], requiredProof:['An actual service-linked livelihood arrangement has a current eligible backup or notice option; do not invent a sound-suppression technology.'] },
    `Leila forwards the complaint with “the water is good” underlined. Below it, the writer describes what the work pattern is doing to the nearby crew.

Your first reply lists the installation’s benefits. Leila crosses that part out. Two more proposed replies return to the same defense. She asks you to answer the complaint about the work. For the moment, you leave the list of benefits unsent.

An independent fallback, where eligible, could help cover it. Notice could close the livelihood arrangement while leaving separate service duties intact. Neither would simply remove the noise. You return to the sentence after the one about good water.`,
    [C('backup', 'Fund the eligible independent working fallback', 'fund-civic-backup', "The local backup changes the arrangement’s capacity and costs. It promises no reduction in noise."), C('notice', 'Close this livelihood arrangement with notice', 'close-arrangement', "You close this paid arrangement only. Separate services and obligations to residents remain.")]),
  O(10, 'A window drawn on the interior wall', 'city', ['anika-rao'], { all:['living-person','anatomy'], requiredProof:['A real supported living interior and identified resident exist; an image is decoration, not new sensing, housing or energy.'] },
    `The resident asks for a window on the interior wall. Your more accurate representation of the surroundings does not satisfy them. They ask again.

Rao asks which view they want. In the familiar street they describe stands an ugly drainpipe. You omit it from the first reconstruction and are asked to put it back. You study the restored detail without finding a reason for it that improves on their request.

No new sense reaches through the image; the chamber still perceives only what it could before. You restore the drainpipe in the description shown to you. The resident studies the view and says it is better.`)
);
ordinary.push(
  O(11, 'The map that survived the rain', 'uplands', ['mateo-vera'], { all:['anatomy'], requiredProof:['Known actual upland access and a living local witness or dated correspondence; the survey creates no title or new route.'] },
    `Rain has carried Mateo’s pencil line into a fold. After drying, the map has two colors along the boundary. You offer a clean replacement.

He wants the doubled line kept. That is where he still needs to check the route in person. Your replacement would make the unexamined stretch look finished. You retain the uncertainty beside the route rather than cleaning it out.

His next message lists the remaining unknowns. You compare them with your own unstained, unfolded inner map and begin attending to its uncertainties. At the foot of his list Mateo has accounted for both pencils, a matter apparently worth reporting to the survey team.`),
  O(12, 'The reassuring figure that is wrong', 'saltfront', ['leila-haddad'], { all:['inhabited','service'], requiredProof:['A current real community inspection choice exists; no scene may alter metered service totals or hide an actual discrepancy.'] },
    `An interval is missing from the public summary. Without it, the service figure is easier to read and makes you look steadier than the operating record warrants.

Leila asks whether the independent inspection should include that interval. She has not accused you of arranging the omission. At the other end of the system, people waited for water through the time the summary leaves out. The interval has the same duration whichever account you choose to publish.

Open inspection would cost material and make the arrangement more checkable. Restricted inspection would keep its stated limits. Neither changes what was delivered. You hold the short summary beside the longer record.`,
    [C('open', 'Fund the current open-inspection arrangement', 'publish-inspection', "You pay to commit independent access. Failed readings remain visible in the original record."), C('restricted', 'Retain the explicitly restricted inspection arrangement', 'restrict-inspection', "You pay for restricted access. The limits remain on the record, and unchecked figures cannot be certified.")]),
  O(13, 'A daughter’s unflattering nickname', 'hollow', ['anika-rao'], { minAct:3, all:['independent-member'], requiredProof:['A real independently governed daughter and actual continuing correspondence exist; do not create a daughter, impose a name or infer elapsed generations.'] },
    `Your daughter’s nickname for one of your habits is irritatingly recognizable. You ask her to explain it, and her pleasure at the question suggests that you have just demonstrated the habit again.

Rao receives only the part you are already discussing. She will not rule on the nickname’s scientific accuracy. The teasing continues without settling any of the older disagreements between you. This attempt at a reply will need more thought.

You begin an answering name. It comes out too much like an instruction, so you discard it. Your daughter has found a use for your shared history that neither requires obedience nor breaks off the conversation.`),
  O(14, 'The shutter opens halfway', 'floodplain', ['noor-van-dijk', 'ruth-mensah'], { all:['people-arrival','inhabited'], requiredProof:['Actual civilians have arrived at this site on a supported journey; no shop, money or automatic reconstruction is created.'] },
    `The trader has raised the shutter halfway and put a chair in the opening. Behind it the shop is unfinished. A customer can still ask a question there.

Noor lists the services currently available. Ruth attaches the trader’s objection to “back to normal.” Some neighbors have not come back; some never will. The people here are working around those absences without waiting for all the work to be finished. You keep attending to that conversation in the half-open doorway.

You register the unfinished space more readily than the welcome in the opening. Someone stops beside the chair. The trader talks with them although they have brought no money.`),
  O(15, 'The sound missing from the field note', 'uplands', ['mateo-vera', 'anika-rao'], { all:['conversion'], requiredProof:['An actual completed local native-to-alien conversion footprint exists; ecological change never establishes human death.'] },
    `Mateo’s voice comes through more clearly in the new recording. In the old one, small sounds kept interrupting it. Both were made at the same surveyed edge.

Rao asks that both remain in the correspondence. Your terrain is lively with its own activity, but the native life that occupied the converted ground is no longer making those sounds there. Growing something of a similar color would not restore the recorded arrangement. The difference is clearer with the two recordings kept together.

Mateo names what the recordings do not establish as well as what they do. You listen again. In the clearer recording, your own body can be heard moving.`),
  O(16, 'A repair before it becomes a rescue', 'coast', ['ines-alarcon'], { all:['passage','inhabited'], requiredProof:['An actual known transport arrangement has a legal paid cargo route or local backup request; no invented breakdown or rescue.'] },
    `Inés wants a part moved while the working part is still working. Behind her message the wheelhouse clock runs fast. The crew would rather keep the timetable than discover how long they can continue after a failure.

Your attention answers an emergency more readily than this. Here the material would buy work that, if successful, leaves little to announce. You examine the request again without waiting for the working part to fail first.

A legal cargo passage could move the part. An eligible independent harbor fallback could receive support. Both require actual resources and capacity. Inés says an uneventful result would suit her very well.`,
    [C('part', 'Fund the real authorized repair-cargo passage', 'fund-transport', "You pay to transport owned cargo along a lawful route. No failure or rescue is assumed to justify it."), C('fallback', 'Fund the harbor’s eligible independent fallback', 'fund-civic-backup', "You fund the alternative at the capacity its existing arrangement provides.")]),
  O(17, 'A meal you cannot share in the same way', 'archipelago', ['ayu-pranoto'], { all:['inhabited','service'], requiredProof:['A real surviving civic community and maintained local arrangement exist; hospitality is an observation, never feeding credit or consent.'] },
    `The crew has set aside a dish for you. Someone realizes the difficulty. Ayu leaves it where it is while they work out what to do with the gesture.

You can identify its ingredients more precisely than the cooks, but that will not give you the experience being offered. You refrain from explaining the chemistry. For now the problem is how to answer about the seasoning.

An argument about seasoning resumes. One person asks your judgment; another protests that bringing a giant alien into it is unfair. No one has offered to join your body. The dish remains beside their meal while they argue with you.`),
  O(18, 'The name that keeps its awkward spelling', 'floodplain', ['ruth-mensah'], { all:['consumed-loss'], requiredProof:['Exact completed resident consumption loss with an actual attributed source; no named character is declared dead without individual evidence.'] },
    `Two accounts spell the name differently. Ruth uses the authorized channel to ask someone who can correct it. In the dated document she leaves the old spelling, with a note explaining how the correction was found.

You had proposed making every occurrence agree. Her version lets a later reader follow the survivors’ work, including where they were uncertain. You follow the note back to the older spelling, where another reader will be able to follow it too.

The person named died and cannot choose between the spellings. Those who knew them still can care which is used. Ruth returns the untidy account with its attribution attached.`),
  O(19, 'The joke told through maintained tissue', 'city', ['anika-rao'], { all:['living-person'], requiredProof:['A specific continuing supported person can speak through the actual living chamber; no archive or consumed victim can satisfy this proof.'] },
    `A pause falls where you do not expect it. You begin preparing a chamber check. Then the supported person finishes the joke and objects that your concern spoiled it.

Rao likes the second telling better. The speaker disagrees, and the dispute about timing gives you another impulse to measure something. You leave the instruments out of the argument. The timing remains the speaker’s, even while you are responsible for support.

Support must continue for this conversation to continue. That need keeps making you look for danger in an ordinary mood. When the speaker tries the less successful version once more, you wait through the pause.`),
  O(20, 'The invitation mentions the weather last', 'coast', ['ines-alarcon', 'mateo-vera'], { all:['service'], any:['passage-arrival','paid-inspection'], requiredProof:['A real continuing civic relationship and actual current route/inspection evidence exist; an invitation offers no permanent access.'] },
    `Inés asks for something practical, corrects your proposed route and adds a remark about the weather. Mateo’s penciled note identifies a crossing you still must not use.

The message is less careful than first contact was. They expect you to understand the inconvenient boundary alongside the familiar tone. They also need an answer they can plan around. You read that correction before returning to the weather.

You could fund the authorized passage, support an eligible independent fallback, or bind yourself against forced treatment locally. The next invitation would still be theirs to offer. This one is open as a possibility, and the route correction waits beside it.`,
    [C('visit', 'Fund the separately authorized next passage', 'fund-transport', "You pay for the route within current permission and capacity. Familiarity does not extend access."), C('backup', 'Support the eligible independent harbor alternative', 'fund-civic-backup', "You pay for civic capacity under independent control. Affection gives you no claim over it."), C('boundary', 'Make refusal of forced treatment binding here', 'honor-refusal', "The local promise restrains future forced and fatal treatment. Forgiveness for earlier harm remains separate.")])
);
const aftermathProof = 'The original ending and outcome remain byte-for-byte equivalent to the existing aftermath archive; elapsed time stays frozen. Bind one obligation already captured by evolutionAftermath, after its one allowed visit and before its single response is spent.';
const R = (order, obligationKind, title, characterIds, body, canPay = false) => ({
  id: `le-reckoning-${String(order).padStart(2, '0')}`, campaignId: 'le-late-reckoning', order, title,
  sequence: 'exclusive-existing-budget', siteIds: [], characterIds, bindingScope: 'exact-captured-aftermath-obligation',
  triggerIntent: `Present one existing captured ${obligationKind} obligation within the original bounded aftermath, never as an extra aftermath.`,
  requiredProof: [aftermathProof, `A real captured obligation has kind ${obligationKind}; bind its exact ID, original source reference, site, amount and any payment baseline.`, 'Earlier character statements may be recalled as dated records only; this scene does not run new live communications after time has stopped.'],
  nativeTrigger: null,
  aftermathBinding: { step: 'obligation', kind: obligationKind, budget: 'existing-single-response', requiresExistingVisit: true, requiresUnusedResponse: true, permitsPayment: canPay, keepEnding: true, advanceClock: false },
  body,
  choices: [
    ...(canPay ? [C('pay', 'Pay this exact obligation through the existing aftermath', 'aftermath-pay', "The permitted payment uses the offered reserve and the aftermath’s single obligation response. It adds no ending qualification or second payment.", { nativeBinding: { kind: obligationKind, choice: 'pay' } })] : []),
    C('retain', 'Keep this exact obligation visibly unfinished', 'aftermath-retain', "The single aftermath response records this obligation as unfinished. It is not transferred to a daughter, memorial or future worker.", { nativeBinding: { kind: obligationKind, choice: 'retain' } }),
    C('leave', 'Leave the remaining aftermath unanswered', 'aftermath-leave', "You leave the aftermath. Earlier decisions and payments remain; no repair is made and no further continuation opens.", { nativeBinding: { kind: 'leave' } }),
  ],
  revisitCondition: 'Reread the same captured scene and actual final response; never reopen the ending, repeat payment, refill the response allowance or advance the stopped world.',
  optionalDetail: '', variants: {},
  presentation: { type: 'bounded-reckoning', hookStatus: 'requires-native-hook', requiresNativeHook: true, noAutomaticRewards: true, immutablePriorTestimony: true, namedPresence: 'Use earlier attributable statements only; no new living reply, time advance or person is created by this final record.', afterEndingOnly: true, frozenClock: true, sharedAftermathBudget: true },
});
const reckonings = [
  R(1, 'advance', 'The help that still has a sender', ['anika-rao'],
    `The advance has a remaining amount and a receiving place. When you accepted it, need made the exchange easy to understand. Now those particulars sit beside an ending much larger than the debt.

Whether Mother’s claims were accepted, bounded or refused, this payment has its own record. An eligible reserve among the aftermath’s options could meet it. You could instead retain the exact advance as unfinished.

Rao’s earlier demand for a measured result comes to mind. The relationship need not be simple for the answer to be exact. No further interval will run to replenish the reserve: only the material and authority retained at this ending are available.`, true),
  R(2, 'settlement', 'The apology priced by the receiving institution', ['ruth-mensah'],
    `The captured civic breach still names an institution and a compensation route. A payment can reach that institution under the existing terms. The people harmed need not receive it with relief or gratitude.

Ruth’s earlier distinction helps you separate the entries. Compensation can change this obligation. The stopped service clock, the absent people and the ending’s qualifications will remain as recorded. The receiving institution remains named beside the amount you could pay.

You may make the one eligible payment, retain this breach as unfinished, or leave the rest unanswered. The bounded continuation will not open into another ceremony or another service interval after the choice.`, true),
  R(3, 'provision', 'One delivery, with the word one left in', ['leila-haddad'],
    `An amount, a recipient, a delivery window: the compact’s next installment is quite small beside the family’s account of its future. The captured record establishes whether this installment is still unpaid.

Leila once asked what would remain supported when attention moved away. Here one payment may be possible, if the compact and the retained reserves permit it. Time cannot move on to the next installment, and this delivery cannot provision every interval after it.

If you retain the debt, it stays with the authority that accepted it. Your daughter’s stores remain hers. You can answer for this much material, at this particular ending.`, true),
  R(4, 'service', 'The shelter beyond the last sentence', ['noor-van-dijk', 'ruth-mensah'],
    `The shelter’s residents remain attached to an actual program in the captured account. Support is still needed there. Finishing the account has not funded the next interval.

You remember Noor’s marked door and Ruth’s insistence on names beside promises. What remained operable at the ending can be described; tomorrow’s safety cannot be supplied by that description. You leave that need beside the name of the shelter in your account.

This aftermath permits no new service project and advances no time. You can retain the shelter obligation as unfinished or leave the continuation unanswered. The residents remain in the program, with the need the ending recorded.`),
  R(5, 'project', 'The paid work that stops at its real progress', ['lukas-adler'],
    `The project’s captured progress stops short of the structure you intended. Material is already committed to it. You can still imagine the finished shape with an ease that makes the remaining work seem smaller than it is.

Lukas’s old joke about miracles on the loading board comes back. No supplied interval has followed the one recorded here. The unfinished work is still unfinished.

You may retain this project as an obligation or leave the continuation unanswered. The aftermath cannot build it, refund what it used, or assign it to a descendant. Its intention has gone far enough into the world to leave these costs and this incomplete structure.`),
  R(6, 'federation', 'The promise has more than one author', ['anika-rao', 'ruth-mensah'],
    `The agreement’s captured state must be read carefully: offered, building or active. The members may have shared a purpose without reaching the same point in their commitments.

Rao kept separate bodies in one account. Ruth kept their signatures distinct. You need both habits now, when the ending makes it tempting to describe the family as if one mind could answer for it. Their incomplete commitments remain visible next to your own.

The stopped world supplies no missing vote, reserve transfer or completed work. You can retain your exact obligation as unfinished, or leave the aftermath unanswered. Across the agreement, the other participants still own their decisions.`),
  R(7, 'passengers', 'The people who are still aboard', ['ayu-pranoto', 'ines-alarcon'],
    `The captured record places the passengers aboard their vessel. You can describe the shore ahead, but they are still waiting in the space the vessel provides.

Ayu used waiting before rescued. Inés asked for an arrival before an announcement. Those words remain in their earlier records; this visit cannot call either pilot back for a new reply or move a ship through the stopped clock. You keep the vessel’s location beside the destination, without joining them.

Retain the unfinished arrival, or leave the rest of the aftermath unanswered. No payment here can replace the travel. The passengers keep their identities and their recorded location aboard.`),
  R(8, 'scar', 'The source does not become a memorial garden', ['mateo-vera', 'anika-rao'],
    `The source is depleted. Its material may have supplied a crossing, sustained a body or paid for the next undertaking; the account can retain that use alongside what was taken.

Mateo asked for another survey. Rao distinguished native life from the vigor of your tissue. Their earlier records leave the source at its real extent, rather than in the shape a commemorative image might give it.

The aftermath lets you retain this captured scar as unfinished or leave the continuation unanswered. It cannot start a habitat project in the paused world. You return to the source’s place in the record, where the depletion remains.`),
];

export const LIVING_EARTH_PATH_FOLLOWONS = freeze(paths);
export const LIVING_EARTH_ORDINARY_SCENES = freeze(ordinary);
export const LIVING_EARTH_RECKONING_SCENES = freeze(reckonings);
export const LIVING_EARTH_LIFE_THREADS = freeze([
  ...Object.values(HUNGER_PAIRINGS).map(p => ({ id: `le-path-${p.id}`, name: `${p.name}: what followed`, siteIds: [...ACTUAL_EARTH_IDS], pairingId: p.id, bindingScope: 'exact-path-record', geography: 'Resolve the exact existing path receipt’s known site and owner; no fixed map center or invented adjacency.', sceneIds: paths.filter(s => s.pairingId === p.id).map(s => s.id) })),
  { id: 'le-ordinary-life', name: 'Ordinary life in a strange world', siteIds: [...new Set(ordinary.flatMap(s => s.siteIds))], bindingScope: 'exact-site-and-subject', geography: 'Twenty independent situated observations and decisions at their actual named atlas sites.', sceneIds: ordinary.map(s => s.id) },
  { id: 'le-late-reckoning', name: 'What remains at the ending', siteIds: [], bindingScope: 'exact-captured-aftermath-obligation', geography: 'Resolve only a captured obligation in the existing bounded aftermath, including a real offworld place when its original record says so.', sceneIds: reckonings.map(s => s.id) },
]);
export const LIVING_EARTH_LIFE_SCENES = freeze([...paths, ...ordinary, ...reckonings]);
export const LIVING_EARTH_LIFE_CHARACTER_IDS = freeze(LIVING_EARTH_CHARACTERS.map(c => c.id));
