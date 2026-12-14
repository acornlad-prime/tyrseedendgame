# Living Earth regional-story runtime

Status: framework implemented and focused unit/contract checks exercised. Engine hooks and UI inclusion belong to the integration checkpoint. Authored content is a separate artifact. A scene count is never a completion claim.

## Ownership and integration

`living-earth-story.js` owns only bounded correspondence, dated responses, typed promises, and references to native outcomes. It owns no food, biomass, treasury, population, relationship score, travel progress, consent to incorporation, or constructed object. Existing story/life-story/history/Paths retain their records and authority.

Engine hooks:

1. Initialize `s.livingEarthStory = createLivingEarthStory(s)`.
2. Run `livingEarthStoryTick(s, forecast, dt, campaignApi)` after the native, Living Planet, and human evidence systems. Each source has already settled its own transactions.
3. Route `living-earth-story-*` to `livingEarthStoryAction` before generic pending-decision checks. Combine `s.livingEarthStory.pending` with existing event/life-story gating for pause, stepping, waiting, and ordinary native actions.
4. Check `livingEarthStoryGuard(s, action, payload, campaignApi)` at the main action boundary before any handler. In particular, do not place it after early-return life/hunger dispatch. Set `campaignApi.livingEarthStoryGuards = true` only with this hook present.
5. Multiply ordinary native gathering capacity exactly once by `livingEarthStoryHarvestFactor(s, site)`. Do not multiply habitat regeneration or invent a separate material drain. Set `campaignApi.livingEarthStoryHarvestGuards = true` only with this hook. Living Planet has no separate ecosystem extraction; it observes native draw.
6. Restore native owners first, then `restoreLivingEarthStory(raw, s, legacy)`. Old saves start prospective correspondence at the restored clock; no historical witness record is fabricated.
7. Expose `livingEarthStoryView(s, campaignApi)` and use `livingEarthStoryPanel`/`livingEarthStoryMoment`. Append `livingEarthStoryHistory(s)` to an existing ending/history presentation when appropriate; do not replace old history.

Required callbacks for integrated responses: `command(s, action, payload)`, `authorityReason(s, site)`, and both guard flags. `bodyPlanOrganQuote(s, kind, siteId)` is required only for anatomy choices. `home(s)` scopes a voluntary public reveal to the actual primary body. Optional `livingPlanetEvidence(s, siteId)` and `humanAgendaInformation(s, actorId, siteId)` enable additional truthful proof gates; absence fails closed.

`livingEarthStoryAction` temporarily clears only its own pending moment while dispatching the exact native command, restoring it if the native command fails. It never clone-runs `act`. All quotes are read-only native views or narrow explicit checks; final authority is always the native command. Unavailable adapters remain visibly unbound.

## Pacing and discovery

- A 30-s simulation scan discovers qualified authored encounters. It creates no event, toast, automatic choice, or pause.
- At most 12 arrivals are retained. Eligible excess candidates remain undiscovered and can enter later; priority and chapter order are deterministic.
- Exactly one regional decision can be manually open. Existing ordinary events and life-story decisions take precedence.
- Opening pauses. Deferring answers nothing and keeps the arrival. Choosing or deferring never silently resumes time.
- A later chapter requires its previous chapter's native receipt to resolve and its own current proof gates. A timer, governance label, selection, or prose choice is not service output.
- An accepted future restriction is a real immediate rights change, but supplies no trust. Later chapters still require their separate observed conditions.

## Authored machine contract

The authored module exports campaigns, characters, and scenes. Human-readable `requiredProof`, `triggerIntent`, and `revisitCondition` remain explanatory prose, never executable predicates.

A bound scene adds `nativeTrigger: {minAct, siteId, all, any, knownSiteIds?, priority?}`. `siteId` must be a declared scene site. `all` requires every native proof; `any`, when nonempty, requires at least one. `knownSiteIds` requires every separately named location to be discovered and declared in the scene. An unknown proof identifier fails closed.

Supported proof identifiers: contact, anatomy, inhabited, service, water, carbon, remediation, regional-work, evacuation, arrival, people-arrival, passage, passage-arrival, conversion, quota, incorporation, coercive-incorporation, paid-inspection, habitat, service-interruption, remediation-complete, resistance, shortage, dependence, region-cycle, human-evidence, paid-human-inspection, earned-cooperation.

Important distinctions:

- Water/carbon/remediation require actual processed output, paid upkeep, and at least 20 operating seconds from a native active installation.
- Arrival is target-bound, actual moved people from paid native journeys. Marine cargo never substitutes for arriving civilians. `passage-arrival` separately requires a completed paid marine passage at its actual target, or a retained fleet arrival matched to its preceding paid departure to that same target.
- Coercive incorporation requires a surviving, currently supported, still-coercive batch. Fatal consumption is never a living voice.
- Completed remediation requires actual net contained material meeting the finite original burden, with active maintained containment.
- Resistance requires an actual hostile operation with committed capital and support at this target; a policy or imagined army is insufficient.
- Human evidence is actor- and site-bound. Inspection/cooperation proof comes from maintained paid native contracts. Fear, dependence, compliance, and trust are never merged by this module.

A bound choice supplies `nativeBinding` with an explicit kind where relevant. Supported adapters: ordinary anatomy; actual reserve target; water/carbon/remediation service; specific regional project; exact current community fallback/inspection/closure; real quota relief/enforcement; current paid frontier limit; finite conversion/harvest; typed future restrictions. The framework does not silently substitute an organ or reserve action for an unbound political, evacuation, incorporation, defense, or habitat decision.

## Typed ongoing promises

- `bounded-observation`: blocks subsequent destructive/forced treatment through the named body and voluntary wider public reveal of that same primary body. It does not hide the organism from independent investigation, grant examinations, or confer land title.
- `protect-residents`: blocks destructive work, seizures, and new forced/fatal processing at the named site. It preserves the possibility of native departure; it creates no route, reception capacity, vessel, or destination consent. It does not release existing custody by implication.
- `protect-native-ground` / `stop-work`: the above command boundary plus zero ordinary native gathering capacity at the named body. Habitat regeneration continues; already stored reserves remain usable. New destructive domain work through that processing body is blocked.

Native named-person compelled preservation, forced transfer, and deliberate ending are resolved through their actual household/person IDs rather than the selected map site. Release remains allowed. Promises are rejected over already-funded compelled preservation/transfer, destructive local work or metropolitan crisis plans, rather than pretending a new line cancels paid work. Local preservation also checks existing destructive domain work. Promises do not reach other regions by implication.

A later native loss or loss of the supporting body records a breach. That adverse record does **not** remove future restrictions from survivors. Explicit withdrawal is required and recorded permanently. The receipt cursor distinguishes new consequences from older outcomes sharing the same simulation timestamp. Native loss provenance determines responsibility; the story does not automatically blame the player for every external death.

## Outcome and save integrity

Receipts name exact native job/arrangement IDs and actual player spending. Service and regional completion require operated output; construction requires surviving installed anatomy; community choices need additional native service; frontier limits require the native paid investigator's fulfillment/breach; finite stock requires actual completed processing. Changing a reserve target creates no material; its later observation reports only actual stock reaching that target, without claiming causation.

Records preserve their originally selected fate variant and dated native-status transitions. A policy switch never turns a prior consumed population into a voluntary one. Coercive living, voluntary supported incorporation, fatal loss, and evacuation use distinct source predicates. Missing receipt evidence produces an explicit unverified outcome and blocks further assumed completion.

Restore accepts bounded, exact shapes, known authored scene/choice IDs, chronological dates, original source references, actual paid costs, and legal promise owners. Saves cannot supply executable commands, dynamic effect functions, or arbitrary resource grants. Views are read-only and escape dynamic HTML.

## Explicit unfinished work

This checkpoint does not certify that every authored chapter is playable end-to-end. A chapter with a native trigger and a connected response is **bound**; only a completed route test proves it **exercised**, and only integrated published-tree verification proves it **published**. The view reports `authored` and `bound` separately.

**Historical status, superseded by the later completed binding sections:** Remaining unbound semantics at that checkpoint included some habitat/repair support, person transport/evacuation, civilian petition/custody/release/fatal-processing decisions, specific capability disclosure, and defense. They need their own exact native quotes, references, and route/authority checks. Existing native systems remain playable separately.

**Historical status, superseded by the Observer v3 section below:** Eight character profiles and authored arcs were not eight tracked individuals. This runtime presents attributed correspondence and never adds people or moves a named character because a scene opened. Current individual location/survival and replacement-speaker machinery remain to be integrated; a regional census or incorporation cohort must not stand in for any named person's fate. Archived dialogue is dated and no missing person is resurrected. Six distinct regional visual compositions, later ordinary-life/path scenes, and late reckonings remain in their separately tracked expansion work.

## Focused verification

`node --test tests/living-earth-story.test.js` covers native paid service proof, read-only views/quotes, unbound adapters, exact-site guards, automatic harvest limits, metropolitan command aliases, pending harmful work, continuing guards after breaches, same-timestamp historical losses, strict prospective restore, escaped UI, quiet first contact, refusal without completion, native failure/repeated-click behavior, exact paid receipt persistence, and native investigated frontier outcomes. This is a focused module pass, not the combined engine/browser/save release gate.


## Historical response adapter backlog at final 48-scene content checkpoint

This inventory is retained as implementation history. The later 108-scene runtime and Observer v3 sections supersede its counts and unresolved adapter list.

This inventory uses content commit `5ebd9ff`. There are 45 chapters with at least one connected response, 11 with every response connected, and three hard stops with no connected response: Antarctic 05, Patagonia 06 and Dryland 06. These counts describe bindings, not completed gameplay tests. Every authored alternative below remains part of the approved implementation scope.

- **disclose-capability**: Antarctic 01/reveal. Needs a scoped, enforceable disclosure to the named observer, identifying an actual installed capability. Broad native public reveal does not fulfill this narrow disclosure. The receiving person's knowledge and continuity need an authoritative owner.
- **fund-habitat**: Antarctic 02/habitat, 07/habitat; Patagonia 02/native, 03/habitat; Dryland 04/habitat; Pacific 03/habitat, 06/care. Bind an exact eligible life-world habitat capability/origin installation and its existing paid project quote. Observe that exact installed asset's actual upkeep and service, never an ecological policy alone.
- **petition-living-incorporation**: Antarctic 05/petition; Patagonia 06/petition; Atlantic 03/petition; Delta 05/petition; Dryland 06/voluntary; Pacific 05/petition. Extract a shared native incorporation action quote for actual census, institution and count. A paid petition's affirmative native decision permits a subsequent explicitly selected paid incorporation; the petition itself grants no consent or living cohort.
- **force-living-incorporation**: Antarctic 05/custody; Patagonia 06/custody; Atlantic 03/custody; Delta 05/force; Dryland 06/forced; Pacific 05/force. Use the exact native forced-incorporation quote and confirmed population count, with actual custody authority and all protective promises checked. Follow the exact surviving supported batch while retaining coercion permanently in the source history.
- **consume-residents**: Antarctic 05/consume; Patagonia 06/consume; Dryland 06/fatal. Use the native fatal-processing quote, actual unreserved census and explicit count. Distinguish completed fatal consumption from pending work and unrelated deaths; all proceeds belong exclusively to the native ledger.
- **maintain-service**: Antarctic 06/restore, 08/maintain; Patagonia 07/support; Atlantic 06/restore, 07/source, 08/support; Delta 01/service, 06/support; Dryland 08/support. Resolve the exact interrupted installation or supported cohort, and fund its real maintenance channel. Delta 06/support specifically requires the existing incorporated cohort's paid support; a generic commercial water plant cannot substitute. Continuing native output/support must exceed the captured baseline.
- **fund-transport**: Patagonia 01/pilot, 03/freight, 07/passage, 08/return; Atlantic 07/ship; Delta 04/supply; Dryland 07/ship; Pacific 01/passage, 08/ticket. Select an explicit legal vessel or marine group, actual source/destination and manifest. Use native fleet/marine quotes and match the same paid departure's arrival. Cargo never stands in for evacuated people or a named character.
- **fund-evacuation**: Patagonia 05/evacuate; Atlantic 05/depart; Delta 01/leave, 02/journey, 03/depart, 07/return; Pacific 04/rescue, 07/departure. Select a real departing organization or embarkable passenger cohort and consenting reachable destination, using resident/fleet route capacity and paid native departure. Autonomous human response convoys cannot be fabricated by a story button.
- **release-living-custody**: Delta 06/release. Select the exact extant coercive supported batch and use the native release action and history. Release does not retroactively make original incorporation voluntary and does not invent a return journey.
- **fund-defense**: Delta 08/defend; Pacific 07/defense. Select an actual supplied defensive group/institution and native target, use its operation/project quote and paid native work. A posture flag alone is not a defending force.

Implementation order: shared pure incorporation preflight and three blocked chapters; explicit target-selection UI and exact receipt validation; habitat and maintenance; transport/evacuation; defense and scoped disclosure. Multiple eligible native targets must be shown to the player for selection rather than choosing a hidden first target. Every adapter performs a fresh native action check when committed.


### Binding update: explicit civilian and habitat targets

The story now consumes the shared pure `hungerIncorporationActionQuote` callback. Petition, forced living incorporation, fatal consumption and release are connected to exact native institution/count/batch choices. The three former incorporation hard stops therefore have connected responses, although a lawful or coercively authorized local native target is still required. A petition receipt proves only the paid civic decision; it does not perform the separate incorporation. Surviving living incorporation requires the exact life-account outcome, cohort and actual paid support. Release retains the original forced history.

The UI shows separate explicit target/amount buttons. `living-earth-story-choice` accepts `{id: choiceId, option: currentNativeOptionKey}`; every option is regenerated and freshly quoted at dispatch. No arbitrary saved command/payload is accepted, and omitting a required selection cannot commit a hidden first option. Existing no-option choices remain compatible.

Life-world habitat choices use exact declared worksite/native installation quotes and source job/asset receipts. Maintained assets require native operating evidence; zero-upkeep opening habitat structures still require actual service time. Institutional restoration for dryland/steppe is the next extension, rather than relabeling water habitat as a desert project.

Receipt `siteId` is the exact paid native worksite, which may be a separately declared scene location, while the scene record retains the encounter's primary site. Both are strict known authored locations; ordinary earlier same-site records retain their original shape. Dynamic exact-path triggers fail closed until their trusted context resolver is integrated.


### Binding update: accountable maintenance and exact civic/logistics work

Maintenance offers now select an exact native cohort or existing service. The support undertaking changes the actual native reserve target where possible and records a 120-second review, its initial paid upkeep and required additional native upkeep. Acceptance spends and creates no biomass, does not release custody, and grants no trust. Actual maintenance remains wholly owned by the native module. The undertaking is accountable rather than a universal spending lock: shortfall, lost support or explicit early withdrawal becomes a permanent dated breach. Successful review requires paid upkeep and a currently operating exact target. A real vessel unload is an additional funding option, never a substitute for the selected target's later support.

`livingEarthStoryCommitmentSources(s)` exposes concluded support evidence only: stable commitment ID, scene/site, exact native family/ID, creation/review/outcome dates, baseline/required/observed paid upkeep, status and native casualty references. Human agendas may observe these through their own actor-local knowledge rules. Acceptance provides no source row or automatic reputation.

Institutional habitat restoration, protected-refuge defense and terrestrial evacuation use `institutionsActionQuote`, an exact source plus explicit receiving destination, and the actual jointly paid native project. Civic title, each treasury's share, real upkeep and census movements stay native. Story adapters exclude marine routes from terrestrial civic journeys. Actual defensive groups use the exported pure `operationReason` with an explicitly chosen group and supply commitment; unused supply remains owned material, not immediate spending.

Freight selects a real vessel, legal explicit destination and actual cargo beyond voyage fuel/upkeep plus the shown protected ship reserve. The receipt requires that exact paid departure, its arrival and subsequent actual unload before the vessel next departs. A later unrelated voyage cannot fulfill it. Bounded native fleet-journal expiry becomes unverified evidence rather than a fabricated outcome or invalid whole save. Maritime civilian landing is being added as a separate native manifest-preserving command; cargo never counts as people.

## Completed regional adapter checkpoint

All 26 response semantics used by the original 48 chapters now have registered adapters, including the previously missing disclosure and marine passenger responses. This is adapter coverage, not a claim that a full 48-chapter campaign has been played or that every response is legal in every world. Targets and permissions remain current native prerequisites.

`earth-observer-disclose` names `observerId`, native `siteId`, and installed `capabilityId`. The Earth-observer owner v2 retains the original 25 observation slots and adds up to 128 dated channel acknowledgements. It restores v1 prospectively. The quote is pure; the action rechecks language contact, own source authority, a real installed organ, and a known healthy inhabited channel address. Only the named address learns that installed capability. No physical presence, public faction awareness, trust or inspection access is invented. Engine dispatch must expose this owner and set `campaignApi.earthObserversActionConnected = true`.

Named-person continuity remains unfinished: primary-address correspondence is a bounded interim channel model, not a lasting replacement for actual whereabouts, consented journeys, departure, individual loss and dated archives. A ruined, unhealthy or depopulated address cannot acknowledge new messages. Regional survival never proves the named person survived.

Marine evacuation quotes a specific existing vessel, voluntarily embarked manifest, exact receiving shore, native voyage cost, future landing cost, voyage upkeep and protected ship reserve. The record snapshots cohort identities/counts/origins/civic affiliations and destination. Arrival alone is not evacuation completion. The recorded encounter offers `living-earth-story-native-followup` only for its exact actual arrived vessel; it delegates to `fleet-land-passengers`, whose native owner rechecks consent, capacity, census and custody and pays 150 real carried biomass. Only a matching native `landed-passengers` receipt fulfills the story. No passenger is created, liberated by implication, or counted twice.

The durable promise limit is 128 for the full 108-scene catalog. Queue size stays 12. Read-only Human accountability sources include concluded native-target support commitments; witness locality and reputation remain the Human owner's responsibility.

## Full 108-scene catalog checkpoint

The runtime now imports the second authored module. Its catalog has 48 regional decisions, 32 path follow-ons, 20 independent ordinary scenes (13 read-only observations), and 8 bounded reckonings. `authored` and `bound` report 108 registered adapters, not 108 exercised campaign outcomes. Normal history remains bounded at108 and future commitments at128. The live queue remains12 and never auto-pauses.

Path arrivals retain a strict `path` snapshot: `journeyId`, `pairId`, `siteId`, `receiptSystem`, `receiptId`, `receiptStartedAt`, `receiptCost`, `authorityId`, and `fulfilledAt`. Null authored sites never default to the first atlas place. A unique eligible native journey may be bound; if several real journeys qualify, the current selected place must identify one uniquely. The visible chapter names that actual place. The second chapter must retain the same identity. Restoring rejects changed IDs, sites, original receipt identity, authority, or predecessor bindings. Current policy alone is never a path outcome.

A follow-on requires an original paid receipt and native prior fulfillment. Its second chapter also needs additional native paid upkeep/output, actual movement/delivery, new local finite processing/loss, or a newly recorded interruption/renewal/release of that exact undertaking. Waiting alone cannot supply it. Conversion variants resolve the original receipt, not an unrelated nearby cohort. Released coercion is never retroactive voluntary enrollment. The narrow `hungerPathsJourneyView(s,id,api,f)` quote reads only one identified journey.

New native responses cover paid pairing modes, exact path withdrawal/renewal, ending the bound quota or compact, a real120-biomass gift to the already independent bound daughter, exact host terms, private living-person contact, and withdrawal of an agreed mind-operated allocation. Gifts use the native government transfer owner; the story awards no additional trust. `dominionTermsActionQuote` and `hungerMindsActionQuote` are pure shared native preflights called again by their native actions. A civic proposal costs zero and records only the actual institution's reply. Its separately quoted acceptance uses a native follow-up and real work/compensation. The donor, target, paid job and original government all retain their records.

Ordinary observations have no artificial decision. Opening one archives its native proof once, expands the dated record, creates no pending modal, and leaves pause state/resources/people unchanged. Independent observations do not require the previous ordinary scene. Living-person scenes resolve a real supported household individual; memory and active-operation scenes add their specific native memory/operation requirements. They cannot be supplied by a generic batch or archive.

`livingEarthStoryAftermathView(s,api)` and `livingEarthStoryAftermathPanel(s,view,helpers)` render exact obligations already captured by `evolutionAftermath`. The UI belongs beside the existing aftermath panel. Its buttons dispatch `life-aftermath-obligation` or `life-aftermath-leave` directly through the ordinary engine gateway. No story record, queue entry, new response allowance, payment owner, project, journey, person or tick is created. Only native currently quoted advance/settlement/provision payments appear. Existing visit, one-response, legacy and archive checks remain authoritative. After any response, all other reckoning responses are unavailable.

Remaining explicit requirement: a bounded personal continuity layer for the eight recurring observer characters, including sourced whereabouts, consented departure, individually evidenced loss, unavailable channels and dated statements. The correspondence adapter must not substitute permanently for that model. These focused tests also do not establish a full ordinary-play48/108-scene campaign or browser QA.

## Player text and support-loss follow-up
Choices use displayed names and kg costs. IDs stay in action payloads and save
references. A support commitment breaches upon any reduction in its promised
cohort, even if earlier upkeep covers the total. Parent promises do not confer
harvest authority over a separately owned daughter or sibling body.


## Eight named adults: Observer v3 continuity

The observer owner now keeps prospective personal correspondence for the eight
existing authored adults. No census, material, trust, access, or elapsed time is
created by this ledger. A new contact identifies one adult within the existing
unassigned home population, excluding located passenger/cohort/household pools.
It requires known language contact and a functioning known address; earlier local
loss receipts cannot manufacture a surviving named correspondent on migration.

State version 3 adds `continuitySince`, up to eight `people`, and up to 1024
immutable `statements`. Each person stores their origin, last verified address,
contact/check dates, census and loss cursor, one optional civic-journey reservation,
nullable retained-Mind ID, and at most four transitions (contact, departure,
arrival, unlocated). Statements bind source system/ID/place, named channel address
and date. Old v1/v2 observation/disclosure records remain, while migration creates
no retrospective personal identities or journeys.

A later loss/custody receipt, failed address, or unexplained census departure
makes the individual unlocated. Regional death or consumption is not enough to
name that person's death. Rebuilding the address never resets unlocated status.
Past statements remain readable and are not rewritten. A queued chapter retains
already received testimony; new chapters lacking an identified reply use a short
absence account instead of inventing a fresh live conversation. Personal
whereabouts are prominent in the story and recorded-account UI.

`earth-observer-follow {observerId,journeyId}` reserves one named position in an
already funded, active local civic journey. It neither moves a person nor charges
transport twice. Only that journey's actual moved count passing the position can
record arrival. It requires the verified source address, a known destination,
no imposed source occupation, a real local terrestrial route, and a free position.
A cancelled journey retains its assigned positions and does not count as arrival.

`residentPortraitReservations`, `residentPortraitReservationEnd`, and
`residentPortraitReservationReason` in evolution-society.js share exclusions
between two-person households and one-person correspondents. Both allocation
orders are tested. Observer restore runs after native civic journeys/households
and rejects overlap, forged arrival, or a different source identity. Final story
restore cross-validates statement sources against the full authored catalog.

The engine must route both `earth-observer-disclose` and `earth-observer-follow`
through earthObserversAction. No new engine tick or UI pause is required.
`livingEarthStoryHarvestFactor` now accepts an optional third `api` argument to
respect explicit command-authority checks as well as separate ownership.

### Personal transport and retained Minds

None of the 108 current response bindings enrolls or embarks one of these eight
named adults. Regional incorporation/consumption variants refer to separately
proved residents and explicitly do not identify a cast member among them. A real
civic follow reservation is now available in the people correspondence panel.
Personal ship embarkation or chamber entry remains unavailable without a native
identity-bearing bridge. Rhea Sen, Oren Pell, Nara Vale and Em Ro keep their own
retained-Mind IDs; a cast record cannot claim any of those IDs. The nullable Mind
link is currently required to be null by restore, rather than accepting an
unsupported personal-survival alias. No authored scene requires that unavailable
bridge to answer its current choices.

### Focused evidence

95 focused observer/story/Minds/Dominion/Paths tests pass, including pure views,
source-backed unknown status, no resurrection, dated chapter persistence,
reservation allocation in both orders, native paid civic movement, cancelled
journeys, overlap tampering and migration. The older evolution-society suite is
18/23 both before and after this patch: five prepared fixtures independently
fail the pre-existing microscopic-origin/native-save checks. This checkpoint does
not claim an integrated engine/browser or all-108 playthrough.
