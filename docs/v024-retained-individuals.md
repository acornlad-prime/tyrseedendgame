# v0.24 retained-individual pilot

Four existing adult household elders, one prospective record each: Rhea Sen, Oren Pell, Nara Vale and Em Ro. A record can only start from an encountered, living, located household. Existing archives and death receipts are never source identities.

300 kg of local biomass becomes physical neural-support substrate within the organism. It reserves six local space; ongoing expression takes three service power and .08 kg/s. The person remains one member of the existing local population. There is no copied person, material/research dividend, or free reserve. Construction and movement use the central `hungerRates` allocator. No subsystem allocator spends work energy independently.

A shortage suspends expression and clears operating scope. Ninety continuously unsupported seconds destroy continuity permanently. Renewed real support before that threshold restores expression, with an authored interruption/recovery memory; it does not clear history. Owner replacement alone is not physical death. Under actual physical loss or continuity failure, at most the one supported person is subtracted from a still-located census; existing destruction casualties are never subtracted again. A surviving companion is explicitly retained as a historical fact, never automatically declared dead or eternally alive.

Compulsion needs actual occupation, produces a 15-point relation loss and local issue stress, and remains a viable custody lane. It does not become operating consent. Released custody keeps the original rights violation. Each voluntary consultation is narrowly named and bounded, and can be refused. Private family contact costs another 12 kg and eight shared-work seconds. Memories may disagree without becoming factual research or material output. Actual institution, household handover, occupation and daughter evidence trigger authored callbacks. Four arcs contain distinct prospective, memory, use/refusal, family-contact, shortage, recovery, institutional and daughter beats.

Physical relocation costs 120 kg and forty shared-work seconds. It moves the supported elder, companion and the same chamber along a real adjacent terrestrial connection: exactly two population places leave and arrive. It does not create a second chamber. Marine routes are rejected with `marineRequiresPassage`. Existing cohort/journey commitments are rejected. Cooperative departure records both adults' permission; compulsory departure records both refusals and requires source and receiving occupations. Destination space is reserved during work. Loss or access changes interrupt movement. The bounded pilot permits one completed relocation per household.

## Root integration checklist

- Add registry tuple `['hungerMinds','Minds','life-world-mind-',minds]`; standard create/restore/action/tick/view/work/demand exports are provided. Schema 23 migration passes `legacy=true` for pre-v23 saves and starts empty, never inferred from old losses.
- Tick reads `f.hungerRates` and paid `f.siteRates[id].hungerMindsUpkeep`. Root must debit this upkeep once via existing aggregate demand, as it does other systems. No rate alias is needed.
- `hungerMindsCapital(s, optionalSite)` counts existing paid chamber capital once, including unfinished chambers and suspended expression. Add it to physicalScale; contact/transport are consumed expense, not additional permanent capital.
- `hungerMindsPanel(s, view, helpers)` renders the panel. Whole-household transport, compulsion, finite reserve and irreversible loss are explicit.
- Call `hungerMindsDestructionReason(s,site)` before starting destructive consumption/strip/assimilation/body destruction. It requires relocation or explicit continuity termination, never lets a local destruction silently eat a supported person. The death fallback remains defensive if external combat destroys the host.
- Call `hungerMindsMovementReason(s,source)` before new ordinary civic or fleet passenger departures from an occupied support location. This conservative pilot routes its household through its dedicated, paid transfer, avoiding a census journey leaving neural substrate behind.
- Add `hungerMindsHouseholdLocation(s,h)` early in evolution-society actualLocation. It returns explicit survivor/split-household context after supported-person loss, otherwise null.
- Society native validator currently forbids location changes without cohort/journey. Permit a no-cohort/no-journey household's changed site only with the exact complete Minds transfer receipt (same household, origin, target, endedAt). The Minds validator validates that receipt and keeps current person site equal to target. Since Society currently restores before Minds, consult the raw candidate receipt during Society restore and validate Minds immediately afterward, or arrange mutual validation without skipping either.
- No new household schema fields or foreign household entry IDs are written. `siteId`, `status`, and an existing `last` location/status snapshot are synchronized. All individual stories live under `hungerMinds`.

## Focused checks

`node --test tests/hunger-minds.test.js`: thirteen focused tests cover prospective identity, no resurrection, capital/upkeep, allocator denial, refusals and compulsion, paid contact, four evidence-bound arcs, shortage/recovery/permanent loss, survivor conservation, physical transfers, custody restrictions, native roundtrips and malformed receipts. Full campaign/browser/integration suites are intentionally left to root after wiring.

## Scoped operating choices

A volunteered scope now unlocks one matching, already built and fully maintained **joint** institutional installation. The person and civic owner agree to a specific allocation. Setup costs 24 local biomass and 12 seconds through the shared work allocator. It consumes the pending permission and binds an exact project ID; it cannot be replayed for another project. Finishing the task restores ordinary allocation.

- Rhea: council grid industry multiplier 1.08 → 1, power +1.
- Oren: alternative factory industry multiplier 1.18 → 1, power +1.
- Em: refuge power 1 → 0, defense 4 → 6.
- Nara: restoration regen 1 → 1.5, with 2 extra actual service-power demand and the existing ecological limit.

Apply `hungerMindsInstitutionEffects(s, project, definition)` **once**, to each otherwise-live project inside `institutionsEffects`. It returns the same definition unchanged when no valid operator exists, otherwise a modified clone. The actual project’s upkeep/capital/title remain unchanged. `hungerMindsScopeReason(s, personId, projectId, api)` exposes exact commissioning restrictions. `hungerMindsInstitutionOperating(s, project)` exposes whether the allocation currently applies. Extra Nara power is already charged through `hungerMindsServiceDemand`; do not charge it twice. Support loss, compulsion, occupation, access loss, hostility, project suspension/destruction or physical relocation away all remove the effect. Existing ordinary destructive choices remain available under their own permissions.

Native records now include `operatingId`, and at most four operations (sixteen total jobs). Receipts bind operation target to matching institutional type/site/owner and paid setup; retained project IDs follow the existing institution-archive overflow validation convention. Household current site/origin and absence of competing cohort/journey are checked on native restore; completed contact and transfer entry times equal their job completion time.

The main UI now uses ordinary language, explains each operating tradeoff beside its action, and tucks support-accounting and technical evidence IDs into disclosures.
