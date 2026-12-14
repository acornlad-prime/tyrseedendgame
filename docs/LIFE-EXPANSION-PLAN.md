# v0.19 — A life across scales

Approved by Kyle on 18 October 2026, 20:35 UTC: implement all nine proposed improvements, with five parallel workstreams and a combined release. Released as v0.19 on 18 October 2026 after combined campaign, browser and deployment acceptance.

## Scope and completion

Every counted item needs a unique identifier, prerequisites, consequential world writes, UI/save support, callback, owner and acceptance evidence. A scene used in an arc and situation is one authored scene. Content definitions or isolated buttons do not complete an item.

### A — Body and anatomy (build_living_anatomy)
- [x] Local, planetary and stellar anatomy views reflect actual cores, organs, civic residents, routes, vessels and losses.
- [x] Persistent birthplace, landmarks, scars and dependency details.
- [x] Rooted collector, distributed symbiont, armored stronghold and migratory brood tendencies, each with two substantial specializations.
- [x] Paid restructuring with operating tradeoffs and affected residents; mixable anatomy rather than permanent classes.

### B — Relationships and situations (build_relationship_situations)
- [x] Six arcs: first human contact, civic leader, first daughter, second competing daughter, Bracken and Mother; at least four meaningful encounters each.
- [x] Twelve multi-stage situations: three infrastructure/ecological crises, three political disputes, three cooperative opportunities, three recovery chains.
- [x] Situated triggers, preparations, consequential alternatives and material aftermath.
- [x] Recovery preserves a playable continuation through at least two approaches and leaves history/scars.
- [x] Actual actor continuity, paid world actions and later callbacks.

### C — Political lives (build_political_lives)
- [x] Host: preservation/harvesting policies and a Great Departure.
- [x] Dominion: regional authority/tribute policies and planetary coordination.
- [x] Partnership: shared ownership/emergency obligations and a negotiated continental network.
- [x] Commonwealth: sponsorship/mutual defense and independently owned joint diaspora.
- [x] Every path has two ongoing revisable decisions, a bespoke dilemma and a materially distinct multi-stage signature undertaking.
- [x] Transitions and hybrids retain affected people's claims, ownership and obligations.

### D — Wider world (build_world_discoveries)
- [x] Eight paid, independent human ambitions, two per faction, with three stages each.
- [x] Three differentiated marine, industrial and inhabited-rural openings, reusing existing origins where suitable; retain old origin compatibility.
- [x] Nine consequential discoveries across inherited knowledge, encounters and invention.
- [x] New-life differences carry later callbacks; younger intelligence encounter makes the player face Mother's position.

### E — Rhythm and presentation (build_campaign_rhythm)
- [x] Five editable presets: reserves, maintenance, reconstruction, evacuation and transport.
- [x] Ordinary lawful commands, named participants, reserve/budget bounds, pause reasons and execution history.
- [x] Unified commitments/opportunities/situations view and review of each act's repeated actions/unlocks.
- [x] State-specific act presentation, enhanced optional soundscape and existing accessibility support.
- [x] Personal closing encounter and factual new-content epilogue.

## Integration contract (root)

Existing engine and ownership/economy rules remain authoritative. Workstreams own separate `life-*.js` modules. The root owns engine/app wiring, schema 18 migration, forecast allocation, project waits, navigation and cross-module integration.

State slices: `lifeBody`, `lifeStory`, `lifePolitics`, `lifeWorld`, `lifeRhythm`. Create/tick/action/view/restore functions take the actual game; restore receives a raw slice, fully reconstructed game and legacy flag. Native memories validate strictly; legacy saves gain available opportunities without invented earned history or fresh-start bonuses.

`api.command(s, action, payload)` invokes existing legal actions; `api.forecast(s)` provides the canonical forecast. New paid work shares attention/energy allocation. UI actions use `data-action` plus escaped `data-life-payload`; forms use `data-life-form` and named fields. No second material ledger, free actor budget, silent political decision or separate map simulation.

## Execution
1. Lock inventory/contracts; one integrated representative story→project→anatomy→save→callback chain.
2. Fill the entire inventory in parallel; the representative chain does not replace the approved breadth.
3. Integrate histories, claims, solutions, endings, saves and player navigation.
4. Combined campaign/presentation acceptance, fixes, publication and live verification.

## Acceptance
- [x] Focused boundaries and strict native/legacy save checks.
- [x] Unique authored inventory, branch prerequisites and command consequences audited; earned and prepared choice coverage recorded.
- [x] Four complete configuration campaigns across three starts; targeted hybrids/transitions.
- [x] Three recovery chains; all five Mother resolutions using suitable earned checkpoints.
- [x] Desktop/mobile interactions, repeated/interrupted actions, controls/audio/accessibility.
- [x] Measured state-view generation, checked responsive browser commands/waits, and visually reviewed desktop/mobile rendering; no full campaign replay for each small edit.
- [x] Checkpoints backed up throughout; final main/Pages commit and assets verified.

Progress evidence and exact content IDs are appended as implementations land. No implementation item is marked complete at plan creation.

### 20:41 UTC integration groundwork
- Preserved an actual v0.18 paid-growth save before changing the schema.
- Added schema 18 integration and shared command/view/tick boundaries for five independent slices.
- Body/world jobs share existing attention and local energy allocation. Specialization effects are applied through the canonical forecast and defense calculation.
- Story moments interrupt normal time, selected waiting and next-event advancement. Autonomous orders remain ordinary commands.
- Groundwork is not feature completion; subsystem implementations and acceptance remain open.

### 21:02 UTC combined implementation checkpoint

All five workstreams are merged into the development branch. Their canonical inventories and detailed contracts are recorded in:
- `LIVING-ANATOMY.md`: four tendencies, eight specializations, three scales and real paid maneuvers.
- `LIFE-STORY-V019.md`: sixty unique scenes, six recurring arcs and twelve situated sequences.
- `life-politics-v019.md`: eight ongoing policy decisions, four dilemmas and four physical signature undertakings.
- `LIFE-WORLD.md`: eight three-stage civic ambitions, nine discoveries, differentiated openings and the younger mind.
- `LIFE-RHYTHM.md`: five bounded orders, unified commitments, chapter presentation, existing audio enhancements and personal coda.

Root integration reserves recurring world/policy upkeep in the same forecast used for actual spending and freight. Body/world jobs share ordinary attention and power, can be waited for, and retain actual cancellation/loss outcomes. Personal moments suspend time and unrelated commands; authorized scene choices use the ordinary command gateway. New earned history enters both the full epilogue and the personal closing encounter.

Combined short gate: 123 passed. Additional whole-engine integration: 9 passed (all origins, actual v0.18 paid-growth migration, strict slices, real work/waits, exact recurring upkeep, pending mutation gate, unique commitments and factual endings). Static build passed. Under concurrent development load, 30 full-view samples measured median/p95 5.51/11.61 ms for a fresh life and 24.35/46.65 ms for an earned late-game save. These are view-generation samples, not a claim about browser rendering or human pacing.

Full campaign and browser acceptance are still in progress. No release completion is claimed at this checkpoint.


### 21:16 UTC release candidate acceptance

- Four configurations completed across three fresh v0.19 origins: marine Partnership at 13,854.5s; marine Host/Partnership at 14,094.5s; industrial Dominion at 17,086.25s; rural Partnership/Commonwealth at 15,585.25s. Real earned checkpoints preserved progress through fixes; no resources, discoveries, bodies or proof were injected.
- All five Mother outcomes completed across eight audited routes. The four additional Mother branches continue a verified genuinely earned schema-17 checkpoint; they are not labeled fresh v0.19 campaigns.
- Across those routes: all nine discoveries, all four body tendencies, all six four-encounter relationship arcs and 29 distinct scenes were actually exercised. Whole-game restoration of all eight terminal saves was independently repeated against the integrated parent build.
- Fourteen explicitly prepared public-engine scenarios passed all three recovery chains, their alternatives/cancellations, all four signature undertakings, actual paid anatomy assistance and native saves. These are separate from earned campaign evidence.
- The initial aggregate exposed 19 failures. They included the new personal pause semantics and real environmental/treasury changes in older test assumptions, plus an offered-voyage overview bug. Public deferrals and actual elapsed/funded progression preserve the original assertions; the focused 54-test combined regression gate passes.
- Earned play exposed a real autonomous fleet first-quantum timing bug, now fixed at the work clock without weakening save validation. Integrated scenarios exposed competing paid landing promises; shared reservations now prevent double commitments while allowing unrelated local research/building. Deferred correspondence now rotates fairly among eligible threads.
- All implementation items above are integrated. Final CI aggregate, actual desktop/mobile browser execution, deployment and live verification remain the release gate.


## Final release — verified 18 October 2026, 21:37 UTC

Released source [9176861](https://github.com/acornlad-prime/tyrseedendgame/commit/9176861a3d1a79a11cb826cfb113cd3c40407eae) passed [run 39168115073](https://github.com/acornlad-prime/tyrseedendgame/actions/runs/39168115073): 906 checks total, 900 passed, 0 failed, 6 opt-in checks skipped. The separately audited eight earned campaigns and fourteen prepared integrated scenarios are recorded above and in their dedicated reports.

The actual browser gate passed at 1440px and 390px, preserving all prior checks and adding anatomy scales/keyboard selection, standing-order editing/persistence, personal modal choices/defer/repeated clicks, paid discovery/cancellation, political controls, personal coda and authentic v0.18 migration. CI screenshots of desktop and mobile anatomy were inspected visually. Deployment succeeded.

The public page reports v0.19 and loads `assets/41ade43a5250afc0/app.js`, matching the checked build. The existing Undertow save survived two reloads with its same ending, 191:58 lived, 13 roots, 137,178 gathered biomass, named people, actual Bracken exchange, 100,000 voluntary passengers settled at the Far-Side Refuge, and no invented Mother compact. Its new closing encounter is available without retroactively granting any expansion achievement.

Two browser-gate issues were resolved before release: invalidating a personal modal with an empty key left the old dialog visible after defer (fixed with a distinct invalidation sentinel and regression); a test expected mixed case for a deliberately uppercase CSS label (case-insensitive text assertion, with all zero-history/state assertions preserved). The final source passed the complete required gate; earlier failing/cancelled runs are not counted as passes.

All nine approved implementation additions are complete and published. No implementation work remains open under this expansion plan.
