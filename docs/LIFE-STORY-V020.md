# v0.20 correspondence rhythm

## Delivery and urgency

The 60 continuing-life scenes remain the same authored situations and relationships, with the same ordinary commands, named payers, actor bindings and receipt checks.

- Ready ordinary scenes arrive in an attention queue. Arrival binds their actual person and place, but records no answer, payment or completed encounter. No arrival toast or automatic modal is emitted.
- Read opens an inline, nonmodal reader. Time retains its existing setting. Letters, observations and aftermath can be inspected at leisure.
- A substantive response requires the player to open the decision. This explicitly pauses the world and exposes the existing bounded live command previews. A single harmless acknowledgment can be made in the nonmodal reader.
- Defer never answers or transfers anything. The item remains immediately accessible by Read or Open decision; an automatic emergency reminder waits three simulated minutes. Deferring a modal leaves time paused until the player resumes.
- There is no invented reply deadline. Ordinary choices say that their actual resources, participants and consent will be rechecked when chosen.
- A body-recovery scene autoopens only when a living commanded body has an actual maintenance deficit and the ordinary forecast estimates at most 90 seconds of remaining survival. Its displayed countdown is explicitly a physical estimate, not an expiry of consent. Existing core campaign emergencies remain unchanged.

Lost actors retain their bound identity and receive the existing archive exit. Arrival alone is excluded from the personal epilogue, so unread queued correspondence does not become a claimed relationship.

## Breathing room and expedition signal

Actual paid descendant births and completed non-removal body arrangements establish a 75-second quiet window. Ordinary new correspondence waits; existing conversations and explicit Read/Open decision remain accessible. Genuine body emergencies bypass the presentation window.

The old authored `story.js` corpus now exposes its 85 optional personal scenes as earned, nonmodal offers as well. Explicit Open pauses for the original choices; Set aside records no answer. Real chapter limits and changes of participants are disclosed as availability conditions, never expiry of consent. Their v1 pending-event schema and paid outcomes remain unchanged, so an already open saved decision restores with its exact context. Main campaign revelation, emergencies and Mother progression gates are unchanged.

An actual outbound fleet voyage gets one nonmodal midway report, keyed to its ordinary departure receipt. The report names the vessel and route and shows current carried biomass, passengers, remaining upkeep and the distinction between a passage reserve and funding a landing. It does not claim arrival. Return trips, unstarted plans and already-completed voyages do not create a new report. Reports remain readable after arrival or loss and cannot repeatedly pause the simulation.

## Hook and persistence contract

Existing root hooks and `lifeStory.pending` guards remain valid. `pending` exists only for an explicit decision or a genuine emergency. It adds `mode: 'manual' | 'emergency'`.

New actions, still under the existing `life-story-` gateway:

- `life-story-read {id: threadId}`
- `life-story-close-reader {}`
- `life-story-read-passage {id: reportId}`
- `life-story-defer` accepts an arrived `threadId` through `id` as well as the currently opened selection

The old corpus adds `view.story.offers`, `story-open {id,eventKey}` and `story-defer`. Root routes `story-*` through `storyAction`; only `story-defer` may pass an existing matching authored event. `storyOffersPanel(view,helpers)` renders the nonmodal earned offers, and `storyDecisionControls(view,helpers)` supplies the modal defer control. The stable event key rejects a changed daughter or consequence binding before opening.

New continuing-life view fields: `attention`, `reader`, and `rhythm`. Thread-card Read now opens the inline reader; its decision button uses the unchanged manual `life-story-open` action. Root does not need a second modal or a second pause guard.

Story slice version 2 adds canonical arrival records, a nullable reader and bounded rhythm observations. Strict restoration checks exact field sets, canonical scene/stage identity, chronological arrival/read/answer relationships, selection identity, actual birth/body evidence, vessel/departure identities, adjacent routes and bounded halfway timestamps. No imported prose is used. Historical reports derive current material facts from the ordinary fleet rather than trusting persisted resource claims.

V1 story saves migrate without invented correspondence or material: existing actual records receive matching historical arrival/read entries, and an existing exact pending decision remains open and paused. Empty legacy expansion state starts empty as before. The overall game save version belongs to root integration.

## Focused verification

`node --test tests/life-story.test.js tests/story.test.js tests/story-ui.test.js tests/story-consequences.test.js tests/life-engine-integration.test.js`

70 focused tests pass at the workstream checkpoint; a separate existing concurrent-voyage/save test also passes. Coverage includes ordinary queue/no autopause, nonmodal reading, explicit decision/defer, actor loss, real emergency estimates, paid callbacks, v1 migration, forged v2 data, birth/body quiet windows, one-time actual passage reports old-corpus manual open/defer, earned offer privacy, and existing engine pause/save behavior. No aggregate or full campaign run was performed by this workstream.
