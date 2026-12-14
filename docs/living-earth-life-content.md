# Living Earth: paths, ordinary life and late reckonings

## Authored scope

This second authoring wave adds **60 scenes** in a new module, leaving the original 48 regional scenes and eight character profiles unchanged:

- 32 path follow-ons: two for each actual feeding/governance pairing.
- 20 independently situated ordinary-life/discovery scenes, including 13 optional observations with no required decision.
- 8 late-reckoning treatments for actual captured aftermath obligations. These are alternatives within the existing budget, not eight additional post-ending actions.

Every main scene is 122–144 words before choices, evidence metadata and optional variants. The collection contains over 7,799 words of main prose. It remains declarative authoring data. This change does not implement an engine/UI adapter, grant anything, reopen an ending, or claim that every new scene is already playable.

Additional alien arrivals and playable inheritance remain deferred. No artificial decades, newly adult children or invented generations are used to advance the cast.

## Exports and compatibility

The new file is `src/living-earth-life-content.js`. It imports immutable names and evidence vocabulary from existing content rather than copying or replacing the original region definitions.

Exports:

- `LIVING_EARTH_LIFE_SCHEMA_VERSION`
- `LIVING_EARTH_LIFE_ACTION_SEMANTICS`
- `LIVING_EARTH_PATH_FOLLOWONS`
- `LIVING_EARTH_ORDINARY_SCENES`
- `LIVING_EARTH_RECKONING_SCENES`
- `LIVING_EARTH_LIFE_THREADS`
- `LIVING_EARTH_LIFE_SCENES`
- `LIVING_EARTH_LIFE_CHARACTER_IDS`

The basic scene and choice fields match the regional authoring contract. All exports are deeply frozen, JSON-serializable data with no executable simulation callbacks. `nativeBinding` is still a narrow descriptor, not permission or a command. Missing adapters must fail closed and explain the missing real operation rather than pretend a choice happened.

## Sixteen distinct path problems

The exact names come from `HUNGER_PAIRINGS`; original undertaking signatures come from `PATH_JOURNEYS`.

| Pairing | Follow-on concerns |
| --- | --- |
| The Root Garden | Useful native life the organism cannot value through appetite alone; an irregular patch that defeats a perfect map |
| The Living Granary | Seed reserves under occupation; a better harvest that has not unlocked the administrative office |
| The Civic Garden | A well-informed council choosing an inconvenient plan; an access key returned with sincere thanks |
| The Brood Orchards | Parent-side cultivation versus a daughter’s own border; a shared subject without a shared owner |
| The Veins of One | Human shift changes inside a continuous alien appetite; a joke revealing the host’s leverage |
| The Tithe Dominion | Receipts versus the work postponed to pay them; a subject office learning to calculate a refusal |
| The Licensed Dependence | A partner exercising the right to close its valve; a more costly alternative valued for independence |
| The Dependent Brood | A daughter spending a gift differently; a refusal that ends a request without ending the family |
| The Wandering Hive | A moving body’s attachment to a continuing source obligation; one reserve and two useful directions |
| The Caravan Dominion | Garrisons and subject needs left behind by a ruler; a return rumor that cannot run waterworks |
| The Pilgrim Compact | A return invitation with current limits; an ordinary port allowing a smaller visit |
| The Daughter Diaspora | A daughter’s destination on her own chart; a council sentence that cannot load a hull |
| The Devouring Hive | A new bodily surface and its distinct sources; an archive unable to supply new living assent |
| The Devouring Dominion | An inhabited enclave learning the ruler’s appetite; a useful refusal that does not make occupation voluntary |
| The Consented Transformation | Separate maps for land access and bodily consent; a living resident declining to become a testimonial |
| The Many-Minded Hunger | Independent appetites meeting without ecological permission; a council unable to vote another body into the parent |

Choices include actual pairing modes, host terms, ending quotas or exact compacts, independent daughter gifts, guarded refusal and stop-work terms, specific native living-custody actions, and paid ordinary work where relevant. The two chapters are not reskins of one service purchase.

### Exact Paths binding

Path scenes deliberately do not choose an arbitrary fixed Earth site. Their `bindingScope` is `exact-path-record`, `sequence` is `bound-pair-sequence`, and `nativeTrigger.siteId` is null. The new trigger contract is:

- `path.pairId`: exact existing pairing.
- `path.phase: 'outcome'`: follow the paid undertaking rather than a policy selection.
- `path.receiptRequired: true`: bind the real native source.
- `path.priorFulfillmentRequired: true`: a completed outcome must genuinely exist in that same journey’s history; a later interruption or release does not manufacture an earlier success.
- `path.bindSiteFrom: 'journey.siteId'`: use the journey’s known actual Earth site and original authority.
- `path.sameJourneyAsPredecessor`: the second follow-on must retain the first chapter’s exact journey identity.

The trusted resolver must retain journey ID, bound site, original authority/member and native receipt in the arrival/decision record. It must never fall back to `siteIds[0]`, select an unrelated successful path, or treat current strategy/government as proof. Re-check actual owner, access, living subjects, independent member and source action at commitment time.

The existing base runtime does not understand dynamic null-site path triggers by itself. These records explicitly require a new adapter before entering its normal queue.

Some scenes have additional strong evidence requirements, such as a daughter’s actual completed independent project or a still-supported consenting incorporation. Those requirements are not satisfied merely because a broad path predicate succeeds. Keep that scene unavailable unless the exact source is proved.

### Exact pairing changes

Every `pairing-mode` choice uses a mode ID actually present in its own `HUNGER_PAIRINGS` entry. The native quote must pay the ordinary cost, check current pairing and scope, and preserve existing protections. A metabolism change grants no new territory, daughter property, civic title, cargo or completed work.

## Ordinary lives

Ordinary scenes use `sequence: 'independent'`: the twentieth observation does not require visiting the nineteen other locations first. Their known site and subject evidence still must exist.

Topics include a misplaced glove, lunch beside an alien installation, a market’s closing time, a remembered boat roof, supported family conversations, a disputed cup, a shift ending, an ordinary service complaint, an interior window image, a weathered map, daughters’ teasing, a half-open shop after real arrivals, changed native sounds, preventive maintenance, a shared meal, a victim’s awkwardly spelled name, a joke through supported tissue and another bounded invitation.

Thirteen scenes have `presentation.type: 'observation'`, `readOnly: true` and `choices: []`. They need a pure read/acknowledgment path, not a synthetic decision, reward, modal pause, or automatically granted policy. Reopening the same observation should retain its original evidence rather than create a fresh event or duplicate reward.

New narrow proof IDs:

- `living-person`: a specific current supported preserved individual, with the actual identity needed by any personal contact/operation action. General living population cannot impersonate that individual.
- `independent-member`: an actual independent daughter with her own continuing identity and relevant relationship.
- `consumed-loss`: explicit completed fatal consumption with actual victims and authoritative source identifiers. Ecological damage, departure, generic destruction or a low census cannot stand in for it.

Other ordinary gates reuse real service, inspection, passage, arrival and conversion evidence. Fictional incidental details have no ledger effects: a lunch dish is not biomass credit, a painted window is not a new sensory organ, and a joke is not a trust award.

The eight established adults recur under the original presence rules. Off-locale appearances default to attributed correspondence. Neither the new module nor a regional population result can spawn, move, incorporate, kill or resurrect a named character.

## Three life outcomes remain distinct

Conversion follow-ons have receipt-scoped variants for ground-only conversion and voluntary supported living incorporation. Unified/Dominion variants additionally admit explicitly coerced continuing life and actual fatal consumption where the native source permits them.

Partnership/Commonwealth path variants do not invent a forced/fatal source operation that their actual original path did not support. An unrelated local batch cannot change the story of the bound receipt. Released coercion remains a coercive history without being mislabeled as current captivity or retroactive voluntary enrollment. Archives never speak as restored people.

## Eight reckonings, one existing aftermath

The late collection provides authored treatments for these actual `evolutionAftermath` captured kinds:

1. `advance`: the exact personal advance still owed.
2. `settlement`: compensation for one real breached civic program.
3. `provision`: one eligible captured installment under the actual compact.
4. `service`: a real shelter/program whose continuing support is unfinished.
5. `project`: already paid work at its exact unfinished progress.
6. `federation`: an actual independent agreement with its existing assent and work state.
7. `passengers`: real people still aboard, without an invented arrival.
8. `scar`: actual finite source depletion, without imaginary restoration.

All eight use `nativeTrigger: null`, `presentation.requiresNativeHook: true`, `afterEndingOnly: true`, `frozenClock: true` and `sequence: 'exclusive-existing-budget'`. `aftermathBinding` resolves only the obligation already captured by the existing aftermath. The collection must not enter the live regional queue or create another visit, response or legacy allowance.

The existing budget remains **one visit, one obligation response, one legacy choice**. These scenes dress the existing obligation step after its one visit. They neither consume nor create an extra visit. They do not add eight decisions in sequence.

Only `advance`, `settlement` and `provision` expose `aftermath-pay`, and only the existing native payment options can authorize the actual reserve, amount, recipient and baseline. Extinction or an unavailable native payment remains blocked. Retaining an obligation uses the existing single response; leaving uses the existing aftermath close action. No new construction, repair, voyage, habitat work, mind, debt inheritance, or advance of simulated time is permitted.

The original ending, late outcome and captured elapsed time must remain unchanged. Earlier character statements can be recalled as dated records; no new live conversation is invented while the world clock is stopped. After the bounded response is spent, a different authored reckoning cannot refill it.

## Validation and integration limits

The dedicated content suite checks exact 32/20/8 counts, unchanged original 48, substantial unique prose, all 16 real pairing names and mode IDs, exact-path scope, independent observations, existing eight adults, distinct receipt-based life/fate variants, declarative choices, deep immutability and the frozen ending’s shared budget.

Passing content checks establishes authored consistency. It is not native integration or a browser/playthrough claim. The receiving runtime needs focused tests for dynamic path identity, no-fallback null sites, exact restored receipts, optional zero-choice observations, named-person continuity, native quote/receipt binding, and one-budget aftermath delegation before those records are considered playable.
