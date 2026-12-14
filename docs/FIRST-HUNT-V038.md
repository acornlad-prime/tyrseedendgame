# First hunt and local evidence

This extends the existing first-contact owner. It does not introduce another population, food or human-response ledger. Fresh lives with `localHabitat` produce version-2 contact records; historical contact version 1 remains unchanged.

## Playable preparation

- Listening tissue can observe a route over 20 native seconds.
- An observed route and one operating feeder permit a 6 kg, 25-second concealed restraint.
- Two operating feeders permit a 10 kg, 30-second direct strike without prior observation.
- Costs debit the original body's reserve and global spent account. Sleeping or losing required organs pauses preparation. An attack rechecks currently operating anatomy.
- If contact arrives before preparation, the player can observe or withdraw. The same living visitor leaves for 60 or 90 seconds, after which exposed feeding can bring them back. No person is killed and no food is awarded by preparation or observation.

## Evidence and response

Exposed feeding accumulates a disturbed trail and residue at the original body. Concealment slowly reduces the trail; burying residue costs 3 kg and removes 8 residue plus 4 trail strength. A direct strike leaves more residue than an ambush. The missing-person record never disappears when residue is buried.

A funded search still uses the Directorate's existing investigation timer and 40 supplies. A 5 kg decoy extends that timer once by 60 seconds; it neither refunds supplies nor erases evidence. A missing-person search loses an unlocated body only when trail and residue are each at most 2 and current traces are nonpositive. A witnessed location cannot be evaded with these actions.

## Integration

`firstContactAction(s, action, payload, {note})` handles `life-contact-action` IDs from `firstContactView(s).actions`. The engine must call `firstContactAttackReason(s)` before its authoritative visitor-consumption function. The first-hunt module never directly awards food or alters population; the consumption owner performs those changes once.

The engine's import timer allowance must admit version 2 with a recorded decoy (maximum 300 seconds instead of 240). Restore first contact after local habitat has been restored. The view contains evidence, preparation, action prices/reasons and explicit counterplay; avoid v1 hardcoded global-exposure or instant-food strings in v2 presentation.

## Focused verification

`node --test tests/first-hunt.test.js` exercises paid preparation, paused anatomy, alternate hunt methods, recoverable unprepared contact, local evidence versus global exposure, persistent deaths/witnesses, decoy uniqueness, and strict restoration.

The focused v1 tests in `tests/first-contact.test.js` remain unchanged and passed for approach, concealment, check-in funding, witnessed knowledge, nonviolent outcomes, strict restoration and presentation. These module tests are authored boundaries, not fresh campaign or pacing claims. Native engine and browser acceptance belong to the integrated release checkpoint.

## Physical search aftermath
A scheduled first search that locates the body now seals the most exposed living, connected outer feeding route. The search panel and initial warning explain this consequence and name its current target. The route remains connected but has zero health, so its downstream intake stops and the existing repair action can restore it. A concealed body that sheds the local trail avoids this damage. Detached branches and routes already cut off by an upstream break cannot be targeted. The core is not cut. Damage changes no population, stored food, gut, investment or biomass ledger; the existing armed response remains separate.

`firstHuntLocalEvidence(s, {kind, nodeId, kg}, api)` records local evidence for flush, sever and reclaim actions. Call before disposal zeroes the corresponding waste or investment quantity. It adds bounded residue and a note naming the source and chemical/tissue evidence, but does not perform disposal or alter global exposure. A missing-person record is never removed by disposal or burial.

Additional focused coverage: threatened branch warning, downstream extraction interruption, preserved material/population records, idempotent resolution, evasion preventing damage, already-disconnected branches excluded, and flush/sever evidence independent of global exposure. The first-hunt test file now has 12 passing tests.

## Persistent outlet evidence and custody follow-through
New hunt records keep optional `locationEvidence` keyed by actual glacier outlet. Each `{feeding,residue}` row persists when intake moves elsewhere; aggregate UI evidence is the capped sum, validated on restore. Historical records without the field remain valid, and first physical activity migrates their aggregate to their current outlet. Multi-source extraction passes `api.sources` into response ticking. Negative or zero aggregate physical trace suppresses accumulation while concealment is effective. Local residue burial targets one explicit `nodeId` or the selected source, never every outlet. Search seals the strongest evidenced reachable outer branch, including real bypass connectivity, not the most exposed unused route.

A prepared ambush may capture alive through the separate visitor-custody authority. First contact records a missing person and schedules a check-in without inventing death or food. Later processing updates human evidence after the custody module records the actual death/material transition. Release records witnessed location and clears missing status without killing the visitor. Neither operation resets an already funded search. `firstContactCustodyOutcome` is the engine callback for these transitions.

21 focused hunt/engine tests pass after this increment, including multi-outlet attribution, selective burial, strict aggregate restore, old optional-field compatibility, alive capture, processing and release preserving the response clock. No normal-speed campaign completion is inferred.
