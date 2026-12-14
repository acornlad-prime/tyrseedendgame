# The Long Hunger 0.39: cohesive campaign report

## What changed

The campaign now connects recurring local predation to the existing settlement, regional, continental and planetary systems. Settlement attacks are the end of the early game, not the end of the campaign. Other approaches remain available; this expansion concentrates on the devouring organism.

- **Communities remember.** Hunts draw on real local populations and routines. Missing people, witnesses, cold cases and physical evidence persist. Communities change routines, arrange escorts and fund searches or armed responses from actual resources. Leaving a location does not erase its history or instantly give humans perfect knowledge.
- **People and food are different accounts.** Capture removes people from their original census into living custody. Return, rescue, death, raw material, transport and digestion have separate transitions. Processing does not instantly create spendable food, and losses do not automatically count as feeding.
- **Campaigns coordinate existing forces.** Named fronts share real supply dependencies and native operations. Orders have authority, reserve, budget, loss, duration and repetition limits. Pausing or cancelling instructions does not erase troops, cargo or voyages already underway. Human reinforcements also require knowledge, forces and funding.
- **The map and command panel agree.** Selecting a map front opens that same persistent context. Supply routes, isolation, maintained tract area, actual capital and known opposition are visible. Harvesting, conversion, occupation and abandonment are not presented as the same territorial state. Dense front lists collapse around one selected inspector.
- **Overextension has physical consequences.** Unsupported occupation loses authority. Remote service can starve while an independent receiver remains healthy. Gateway loss invalidates maintained fronts. Stranded captives can be rescued; ships already at sea retain their people and cargo when a home port is destroyed. Recovery spends real material and cannot repeatedly refund losses.
- **Devouring has its own progression and ending.** Destructive harvest is not satisfied by a living-unification counter. The ending distinguishes remaining living people, deaths, consumed material and altered ecology. A local or regional success is not labelled planetary victory.
- **Long histories and saves are safer.** Resolved, unclaimed hunt history compacts into conserved summaries while active/cold cases, unread evidence and story commitments remain protected. Old saves migrate explicitly; the old reader rejects the new schema rather than silently corrupting custody. The file importer accepts up to 64 MiB, with a separate visible warning if browser autosave storage is unavailable.

## What testing found and fixed

The final checks found three consequential defects beyond the planned implementation:

1. A rescue could have money available but never depart because recruitment counted troops already reserved as guards. Recruitment and launch now use the same eligible force set. The native rescue bought another escort and returned all 60 captives alive.
2. Destruction of a continental gateway left a stale occupation until the following tick, making an immediate save invalid. Loss now clears that occupation atomically and preserves unrelated holdings.
3. Floating-point rounding could process a tiny amount more than a feeding front's reserved stock, causing strict save rejection. Native processing is now bounded by the reservation; the importer remains strict.

The affected aggregate ran 603 checks: 571 passed initially and 32 failed. All 32 failures were individually classified and resolved through focused reruns, without skipping tests or rerunning the whole aggregate. They were historical schema/presentation assumptions, two invalid authored setups and one missing byte-verified fixture. Original failures and exact repair rationales remain in the validation record. Older browser evidence is not reused to certify this new runtime.

Additional acceptance includes all 52 immutable cached UI saves; actual old-reader rejection for living, processed and returned custody; paid rescue, occupation loss, aid interception and refund, competing reservations/cancellation, power sharing, report isolation/reconnection, maintained-front interruption, and positive planetary completion from explicitly authored prerequisites.

## Browser and performance

The focused cloud browser run passed 30 desktop/mobile checks at 1440 and 390 pixel widths. It exercised actual controls, decisions, custody choices, paid orders, save reopening, cancellation, map selection and a 48-front interface. This is bounded interface acceptance, not a full campaign playthrough.

Measured browser response:

- Paid campaign order confirmation through visible saved receipt: 154–160 ms.
- Selecting a front from the panel or map with 48 fronts: 42–51 ms.
- Hunting observation and custody actions: 59–212 ms.

The native dense-active benchmark had 48 fronts, five concurrent player orders and four human operations. Across 60 simulated seconds, tick p95 was 9.63 ms; full-view p95 was 95.73 ms. These are simulation/projection measurements, not a claimed browser framerate.

Browser evidence: https://github.com/acornlad-prime/tyrseedendgame/actions/runs/39952686715

## Playthrough findings and next tuning priorities

The earned-derived opening continuation made 64 accepted choices and reached a real raid, captive return, Act III, finite extraction, actual freight and paid remote growth without resource grants. The initial final save exposed the rounding defect above. The repaired 216-second regional segment was replayed from the last valid checkpoint and restored exactly; it is not misrepresented as an unchanged-source full run.

The scripted policy still encountered a longest biomass-blocked interval of 186 simulated seconds and a longest gap between selected actions of 236 seconds. That is not proof the human player had no alternatives, but it is a useful balance warning. The next pacing pass should prioritize meaningful choices during those intervals, clearer opportunity prompts and resource costs that reward decisions rather than waiting. It should not add padded timers to hit a promised playtime.

The positive planetary ending and alternative ending checks used clearly labelled prepared/authored or historical near-ending states. They establish functional boundaries and accounting, not an earned seed-to-Earth campaign. A sustained human-paced campaign, a 60–90-minute opening target, and long-term strategic balance remain observational work, not claims made by this release.

## Reusable evidence

- `docs/qa/campaign-final-validation/`: original aggregate, per-failure repair reports, independent review, production build identity and native performance.
- `docs/qa/campaign-compatibility-native/`: reader/importer and alternative-path evidence.
- `docs/qa/campaign-recovery-native/` and `campaign-reservation-port-native/`: paid failure/recovery and transport boundaries.
- `tests/fixtures/campaign-cohesion-v1/`: compact immutable earned-derived handoff checkpoints, hashes and the explicit repaired-segment provenance.
- `docs/qa/campaign-browser.json`: combined exact-source browser reports and screenshot review, added after visual acceptance.

Visual review found no blocking clipping or dense-front overlap in the captured campaign layouts. On a phone, map labels remain small; the selected-front text inspector is the readable control surface. Improving the mobile map’s label scale is a follow-up UI priority. Expanded picker and confirmation-modal layout are not claimed from the campaign screenshots where those controls are closed.
