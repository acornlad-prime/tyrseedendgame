# v0.28 recurring human lives

Owner: `src/coexistence-lives.js`, `src/coexistence-lives-content.js`.

## Engine contract

Exports: `createCoexistenceLives(s)`, `restoreCoexistenceLives(raw, s)`, `coexistenceLivesAction(s, action, payload, api)`, `coexistenceLivesTick(s, forecast, dt, api)`, `coexistenceLivesView(s, api)`.

State owner: `s.coexistenceLives`, version 1. Undefined migration creates a neutral empty book at the current elapsed time. No retroactive scenes or payments. Present malformed state throws. Endings freeze actions and observations. Tick after native projects, observers, households, and coexistence owners. No pending modal, event, or world pause is added.

API: existing campaign API, particularly `command`, `nativeTargetVisible`, `authorityReason`, and native project quoting helpers. This owner spends no currency or population directly. Ordinary funded actions remain with their native owners. Support reviews observe additional actual upkeep/output from an exact existing native source; elapsed time alone never supplies completion.

Action: `life-coexistence-lives-choose`, payload `{sceneId, choiceId, optionId}`. Quotes are regenerated when clicked. No caller-supplied cost, target, consequence, consent, or receipt is accepted.

## UI projection

`{visible, sites, history}`. Each site: `{id, siteId, siteName, current, description, scenes, actions:[]}`. Each scene: `{id, role, title, body, speaker, identityStatus, ready, reason, memories, consequences, actions}`. Each action: `{action, payload, label, ok, reason, cost, duration, confirmation}` plus optional `partnerCost` and `upkeep`.

Only the next earned scene per role is projected; future chapters are not previewed. `current === false` has no live scenes or actions. History is dated, read-only and does not resurrect a missing speaker. All live targets, including native destinations, are filtered with `api.nativeTargetVisible`.

## Four continuity roles

- The first scientist remains Dr Anika Rao, owned by `earthObservers` and checked through `earthObserverWhereabouts`. When no identified live channel exists, use the inhabited station's institutional contact desk, explicitly without inventing Rao's presence.
- Harbor dockworkers speak collectively through the working harbor channel. Inés Alarcón may relay their record only while her real correspondent channel is located. She remains a tug captain; the dockworkers are never presented as a newly named individual.
- A surviving community's loss register refuses forgiveness. An actual consumed-loss receipt is required; a continuing institution does not certify the fate of any individual. Actual evacuated/arrived groups may ground a surviving collective, while Ruth Mensah is a coordinator, never automatically a survivor of the recorded harm.
- Miri Sen remains the already-adult daughter in the existing `water-house` portrait. Her arc is learning to live around the organism through real work and a native household handover. This adapts the pitch's growing-up role without fabricating childhood or decades from simulation seconds.

Historical harm is never deleted or offset by aid, cooperation, testimony, or changed allegiance. Human decisions select actual future opportunities and independently owned funded commitments. Repeated scenes require new native operating evidence or changed outcomes, not a click carousel.

## Implemented consequences and checks

The 28 scenes are four seven-stage exchanges. Choices include ordinary water services, separately owned civic utilities/refuges/workplaces/ecology, current community backup and publication decisions, release of surviving custody, real arrears relief, paid home/habitat/exit promises, witnessed city repair, and occupation protection/reconciliation/quota termination. `coexistenceCitiesView` and `coexistenceOccupationView` API projections supply exact current cross-owner actions; the Lives wrapper rechecks them on click. Confirmation text is preserved, and confirmation must reach the wrapper before the owner executes.

Refusal closes that correspondent's cooperative offers, while independent alternatives and ordinary native controls remain available. Late-stage practical cooperation may reopen only against newly earned paid evidence. Subsequent harm withdraws the opening; old loss receipts remain in later survivor chapters. A 60-second review uses an exact existing service's additional upkeep, service time, and output, never a parallel payment account. Completed reviews remain dated outcomes after later shutdown. A new service operating below its 20-second proof threshold is `waiting`, not `interrupted`.

Scientific habitation needs a completed body or maintained city; harbor-manifest correspondence needs a paid arrival/passage; the restoration chapters need paid regional/habitat work; Miri's later chapters require the original household's handover. There is no universal service-only route through every scene.

History is chronological. Action `upkeep` is a per-second rate; `requiredUpkeep` is the review's total operating requirement. Hidden addresses retain only last-recorded status rather than inspecting current outcomes. Native institutional projects referenced by receipts must be retained through the existing institutional pin set (`coexistenceLivesReceiptIds(s,'institution')`). Other source families used here are durable owner records, not bounded event journals.

Focused validation: `timeout 45s node --test tests/coexistence-lives.test.js tests/hunger-services.test.js tests/earth-observer-cohorts.test.js`. The 23 Lives tests include all 28 authored stages using explicitly prepared native body/route/repair prerequisites, native service payments, real named disclosure and household handover, branch changes, broken support, hidden/ended worlds, malformed saves, replay rejection, and exact city/occupation adapter receipts. Adapter unit tests use mocked owning gateways to isolate receipt binding; engine/browser integration is a separate release gate. This is not an earned full-campaign or pacing claim.
