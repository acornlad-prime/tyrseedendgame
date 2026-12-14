# Bounded checkpoint regressions

## v0.65 carried operation reserves

`tests/forces-reserve-restore-v065.test.js` verifies the immutable earned UI export `artifacts/playthrough-v064-recovery/recovered_27_v065_565m52_export.json` (SHA-256 `462a0ac282ce613c343a9ce669e70cbfb81c55c01da168cf8915969861a84a49`). Restore and JSON round-trip preserve every formation reserve, including the 12,368.837949996529 kg accumulated reserve that exceeded the former 10,000 kg import ceiling. A separate authored unit fixture pays for a group and operation, then uses native withdrawal to cross that ceiling while conserving material. Negative, nonfinite and above-1e12 reserves remain rejected. This changes import validation only; it is not a campaign replay, resource grant, planetary rescaling or altered provisioning limit.

The version-1 catalog in `tests/fixtures/campaign-checkpoints/catalog.json` references selected immutable states already committed in the 52-state UI bundle. It does not construct that bundle, replay its prerequisites, resume the cancelled Migration campaign, or upload any journals. One additional small proposal checkpoint was explicitly authored using the existing engagement fixture and one public start command, with zero native ticks.

## Evidence and compatibility

Every entry records its classification, original source hash, original state hash, current state hash and migration history. The adopted entries are authored/prepared, even where their later receipts were earned through native commands. They are not fresh earned playthroughs, full campaign evidence, or pacing benchmarks. The schema permits `earned`, `earned-derived`, `assisted` and `authored` for future genuinely evidenced inputs; never infer earned provenance from a filename or a successful restore.

Loading verifies archive and bundle hashes, selected state hash, current save schema and exact native restore. It returns an independent state and copied metadata. It never rewrites a source, grants resources, migrates silently or checks an all-code fingerprint. A content-only change therefore selects relevant scenarios rather than requiring unrelated campaign regeneration. If restore changes a state, preserve the original bytes and hash, create an explicit reviewed migration record, and validate that branch before adopting it.

## Available boundaries and limits

- Proposal decline: prepared terms decision, public decline, no broken promise.
- Stellar consent extension: inspected named-site consent, actual 100-unit debit. This is not timed consent renewal.
- Support window: premature cooperation rejected at probation; cooperation accepted from the already paid/inspected boundary. The full 360-second interval is not replayed.
- Mass arrival: existing million-person arrival and zero-loss receipts. This is a checkpoint invariant, not a new voyage or Migration run.
- Additional reusable support checkpoints are catalogued but not falsely counted as scenario coverage.

`coverageGaps` explicitly tracks timed consent renewal, full paid-window continuity and current-schema earned ending eligibility. Adding a scenario does not demonstrate every branch of its module.

## New-content obligation

Run `node scripts/check-campaign-content.mjs src/changed-module.js` (or `--base <commit>` for committed branch changes). It prints only mapped scenarios and exits nonzero for any changed/new `src/` file without an exact manifest entry. `--base` compares the base merge point with HEAD; pass explicit paths for uncommitted edits. No test or campaign is run by this check.

Update `maintenance.json` for every new behavior: map the module to an actual checkpoint-backed segment that reaches it, or document a specific exemption with its reason and focused test/review. An empty mapping, missing scenario or vague exemption fails. Do not add a generic mapping merely to silence the check. Existing mappings are incremental, not blanket coverage of the entire source tree; unrelated unmapped edits need their own entry.

Then run the selected scenarios through the bounded runner, inspect whether each reached its intended milestone (a budget or decision stop is not a pass), and run only directly affected focused tests. Preserve provenance and document gaps. Earned pacing and full-route acceptance remain separate release-level work requiring their own purpose and authorization.

Focused catalog validation: `timeout 40s node --test tests/campaign-checkpoint-catalog.test.js`. No browser or full campaign is needed.

## Named household Conversion identity boundary (authored module segment)

- Content-to-test mapping: named member source selection, exact identity consent receipt, chamber capital transfer, divided household, unified archive, historical-only scenes and neutral older state → `tests/named-household-unification.test.js`.
- Reusable boundary: its `fixture` prepares a met native household with optional paid completed continuing-life chamber; `receipt` authors the Conversion owner's exact named job, decision and account outcome. These are deliberately authored module inputs, not earned public-command consent or a campaign checkpoint.
- Branches exercise elder-only, younger-only, both, missing consent/receipt, overlapping source claim, post-unification ticking, and strict archive restoration. The source hook does not debit census or credit tissue: the Conversion owner performs that once in its detached atomic completion.
- Coverage gap: full earned Conversion → named petition → unified tissue → save/restore integration and pacing remain the shared Conversion segment's responsibility. No fresh campaign, canceled migration continuation, browser run or publication was performed for this module.

### Passenger portrait identity slices

`tests/passenger-portrait-unification.test.js` maps landed cohort prefix selection to exact household elder/younger seats and named observer seats. Its small authored boundary uses a paid native arrival, then explicitly authored identity decisions/receipts; this is not an earned Conversion campaign. It covers sequential slices, retained independent observer location, historical testimony, missing consent/source pin, receipt tampering, immutable identity seats, and strict forward/reverse archive links. Active collective settlement and evacuation commitments remain settlement-owner blockers, not identity permissions. Integration still must demonstrate the full public petition/completion/save path.

## Planetary response network (authored immutable module checkpoint)

`tests/fixtures/planetary-response/authored-v1.json` and its SHA-256 provenance file are loaded by `tests/helpers/planetary-response-checkpoint.js`. The focused `tests/planetary-response-network.test.js` segments use .25 native steps to exercise paid investigations, actual report transit, native utility work versus a delayed named refuge, exact evacuation census/demand, and supplied native formations. A destructive source branch executes actual feeding and production life-account recording from an explicitly authored pre-front input. See `docs/PLANETARY-RESPONSE-NETWORK.md` for exact source contracts, costs, evidence and remaining cross-authority admission/prior-cooperation coverage limits. No full campaign, desktop/browser or deployment was run.

## Cellular opening (earned bounded catalog)

`tests/fixtures/cellular-opening/catalog.json` is a separate small catalog for the native public-action opening runner. It pins a genuinely earned old-v2 cell, a new-v3 cell, and a three-patch exploratory first feeder, with exact source/byte hashes and no assistance. `tests/cellular-opening-depth.test.js` verifies complete save roundtrips and focused ecology segments; `scripts/cellular-opening-playthrough.mjs` records quarter-second native policy comparisons through first organs and encounter. See `docs/CELLULAR-OPENING-VALIDATION.md` and `docs/qa/cellular-pacing-20261022.json` for exact decision timelines, observed idle gaps, CPU/native separation, and coverage limits. This dedicated catalog is not silently added to the unrelated full-campaign runner.

## Reactive cellular opening v4 (earned, separate bounded catalog)

`tests/fixtures/cellular-opening/reactive-catalog.json` preserves 23 final-runtime earned boundaries (including the separately preserved adaptive diagnostic iteration), including every living stage, a paid mid-remodel, first feeder and pending human encounter, oxygen/waste/flow counterplay, exact predator loss and retreat, depleted-reserve Rest recovery, and same-age neighbor branches. It does not replace or mutate the original earned v3 catalog. `scripts/reactive-opening-playthrough.mjs` and `tests/reactive-opening-choices.test.js` use public commands and .25-second native ticks with no grants. Exact source hashes, milestone times, idle gaps, observed costs and limitations are in `docs/REACTIVE-CELLULAR-VALIDATION.md` and `docs/qa/reactive-cellular-pacing-20261022.json`. This is not a full campaign, UI browser pass, or deployment claim.

## First human contact v0.37 (earned-derived, bounded continuation)

`tests/fixtures/first-contact-v037/catalog.json` is a dedicated continuation catalog. Its parent is the immutable genuinely earned v0.36 early first-feeder save at464s, with original save, earning proof, runner and source hashes preserved. New branch provenance names that parent and the separately hashed v0.37 runtime. It does not claim the opening was freshly earned on v0.37. `scripts/first-contact-playthrough.mjs` uses only public commands, quarter-second native ticks, fixed native/wall budgets, no grants, and stops at chosen decisions or verified outcomes.

Branches cover an exposed feeding trail, paid listening tissue and longer warning, real38% organ-intake sacrifice to avoid contact, one victim/45kg/no unrelated resident or ground-source debit, an actual40-supply search and unlocated-trail evasion, persistent witnessed location, and both lethal/nonlethal preparation routes surviving an actual assault with completed paid shells. Full native restore is checked at the approach, encounter, report, paid search, search midpoint, location/assault warning, and outcome. Explicit repeated attack attempts cannot duplicate food or victim receipts. `tests/first-contact-continuation.test.js` exercises these bounded paths; `tests/first-contact-checkpoints.test.js` verifies the saved adoption/provenance contract and bounded one-shot continuation. Content mappings are exact in `maintenance.json`. Browser acceptance and passive waiting windows are reported separately, not inferred from unit or native integration passes.

## Early organism connected feeding (earned v0.38 development segment)

`scripts/early-organism-check.mjs` starts a fresh deterministic life, takes explicit public actions and advances only native quarter-second steps. It receives no resource grants, completed work or population edits. It stops on an unknown decision, failure, 1,200 native seconds or 90 compute seconds by default. Existing life-story prompts are explicitly deferred and logged; the first visitor is explicitly allowed to leave using withdrawal. No strategic kill is claimed.

On source fingerprint `1a197230775bce86bb144353af503e8443a133566cfab90044fdb8d1bc362ed2`, the successful bounded run reached emergence at 346 seconds, the first feeder at 464, a paid meltwater connection at 509, the visitor decision at 545.25 and completed paid mixed metabolism at 547. Compute time was 6.23 seconds. Fifteen successful commands were recorded; the longest interval between chosen actions was 154 seconds. This is one simple growth policy, not a full campaign or proof of continuously engaging pacing. Remaining long waits need comparison with active specialization policies and UI playtesting, not a claim that the opening now takes 60–90 minutes.

Reusable source-pinned checkpoint catalog: `tests/fixtures/early-organism/earned-v1/catalog.json`. Three immutable boundaries are retained: first feeder, unresolved first visitor, connected mixed-metabolism body. Provenance includes the exact archived runner, all runtime JS source hashes, seed, native step, empty assistance list and per-checkpoint hashes. The runtime source fingerprint was checked unchanged before and after the run. The diagnostic first attempt is not adopted.

Run `timeout 40s node scripts/early-organism-checkpoint-check.mjs` to verify those hashes, exact save imports and terminal expectations, then continue the final boundary for five native seconds of actual digestion without rebuilding the opening. The check passed in approximately 0.6 seconds in the cloud. Expected terminal: emerged, one feeder, selected connected meltwater source, mixed metabolism. Restored source/gut/assimilation/waste ledgers remain valid after continuation.

Content mapping: cellular opening ecology/habitat/physiology and origin progression → fresh opening runner plus focused metabolic tests; `src/local-habitat.js` → connected-source and paid metabolism milestones plus `tests/local-habitat.test.js`; first-contact decision handling → unresolved visitor checkpoint and explicit withdrawal, not completed first-hunt coverage. Desktop/mobile presentation requires separate browser checks. New content must preserve these archived bytes, add a new versioned boundary if compatibility changes, and rerun the bounded continuation rather than silently rebuilding a campaign.

### Earned direct first hunt and search aftermath

`node scripts/early-organism-check.mjs --hunt --output=<new-directory>` resumes the hash-verified earned connected-body boundary, not a freshly reconstructed campaign. `scripts/early-organism-hunt-check.mjs` buys the second feeder and direct preparation using actual accumulated reserve. It records every successful public command, uses quarter-second native steps, explicitly handles visitors and stops unknown decisions. Limits are 1,200 additional native seconds / 90 compute seconds by default. There are no grants.

Observed sequence: second feeder committed at 582 life seconds; direct preparation funded at 613 and completed at 643; visitor attacked at 717.5; funded search begins at 747.5; the local trail is evaded at 987.25. The continuation takes 440.25 native seconds and 5.16 compute seconds. The attack adds exactly 45 kg to held gut material, with no immediate usable-biomass credit, no ground-food debit, no invented local resident debit, and exactly one authoritative consumed-person/death receipt. The checkpoint at consumption and the later funded search both import exactly. Concealment, selecting sheltered sediment and two paid residue purges reduce local feeding/residue to zero; the missing-person evidence stays at one and the search's 40-supply commitment remains.

This successful defensive aftermath still has a **268.25-second gap between the last chosen cleanup action and search resolution**. It is real simulation time, not a compute stall. This policy demonstrates a workable escape, not sufficiently busy pacing or an optimized use of every optional system.

`tests/fixtures/early-organism/earned-hunt-v1/catalog.json` preserves consumed, funded-search and aftermath boundaries with earned-parent hash, runtime source hashes, archived runner, empty assistance list and strict state hashes. `timeout 40s node scripts/early-hunt-checkpoint-check.mjs` verifies the three exact imports and cross-links among human receipt, first-contact evidence and held-food ledger. It passed in approximately 0.59 seconds. This provides actual engine-level first-contact/first-hunt/consumption/local-feeding integration beyond authored unit fixtures. The alternative branch where investigators locate and seal anatomy, the ambush strategy and browser interaction are not covered by this run.

### Are the recorded gaps forced waiting?

The follow-up `scripts/early-organism-pacing-audit.mjs` and `docs/qa/early-organism-pacing.json` inspect eight earned-boundary/short native-continuation states without grants. Every listed alternative was also submitted through its real public action handler on an independent clone: all 78 sampled offers were accepted. Repeated offers across timestamps are not 78 distinct activities.

At the 296-second committed-body boundary, the actual 0.063 kg reserve affords metabolic refits, relocation and tissue specialization. At 346 seconds the body has just emerged and the local map initializes on the next native quarter-second; at 346.25, two free 20-second surveys and a 6 kg fermentation change are available. By 400 seconds, 13.421 kg funds mixed/thermal refits or digestive/circulatory/protective tissue. Spending here competes with the first feeder rather than being a free optimal action.

After the last cleanup at 719 seconds, 23.58 kg funds three tissue types and three metabolic changes; three free surveys and sever/reclaim/flush actions are also genuinely available. At search start, decoy, another feeder and a collector are affordable; by 850 seconds listening tissue is affordable too. Some choices, especially exposed routes or flushing, can undermine the successful concealment policy. The recorded 154/268.25-second chosen-action gaps therefore are **not evidence of forced pure waiting**. They do demonstrate that the simple test policy ignored available options; whether the interface presents their purpose and consequences well still needs browser playtesting.

### Living visitor custody and explicit processing

`tests/visitor-custody.test.js` branches the earned first-visitor boundary with explicitly authored paid ambush preparation. This is an authored integration fixture, not an earned ambush playthrough. Public encounter attack with a prepared ambush now creates one held external visitor. The visitor is not invented as a resident or inserted into a fabricated raid cohort. The life-account living-captive selector includes that unique held identity; death/consumption totals remain zero.

The tests advance ten native seconds while held and exact-import that state, then test explicit processing: one existing authoritative death receipt, 45 kg into the existing gut ledger, no instantaneous usable biomass or local-resident change. A separate release branch records no death or food and reveals the body to the living witness. A 32-second held branch reaches the funded missing-person search while the visitor remains alive; release preserves its remaining investigation clock. Failed receipt creation leaves custody and food unchanged. Repeated processing, recapture and consuming a released person are rejected.

Mappings: `src/visitor-custody.js`, `src/encounter-consumption.js`, the living-captive selector in `src/life-account.js`, engine custody routing and first-contact custody reactions → `tests/visitor-custody.test.js` plus existing consumption regressions. Focused result: 15/15 passing, including the automatic paused custody dialog, exact import while held, explicit hold/resume, and dialog processing/release that closes the decision, and the 6 kg restraint counting as living anatomy only while retained/held, not after release or processing. Existing archived direct-kill checkpoints remain legacy-compatible. Genuine earned ambush preparation, UI choice presentation and captive outcomes after total destruction of the holding body remain separate coverage gaps.

### Outlet-specific cleanup counterplay (matched runtime)

The current per-outlet evidence system changes the old selected-core cleanup policy's outcome. Both comparison branches resume the same immutable earned connected-body parent on source fingerprint `49ab5c0dbbb84aecaf3545af7d760b0976ff20ad833a8302ad0e945d025cdc93`, with no grants. The original `release-hunt` run follows the old policy: after attacking at meltwater it selects sheltered sediment and attempts cleanup there, so no purge is eligible. Investigators find the body at 956 life seconds with 12.9101 residue still at meltwater. That is intended local evidence, not a failed simulation.

`scripts/early-organism-check.mjs --hunt --targeted-cleanup=true` instead reads each actual outlet's evidence and publicly purges the dirty meltwater outlet at 687 and 688 seconds. Each purge costs 3 kg. The same 40-supply search loses the trail at 956 seconds; meltwater residue is zero, the missing-person count remains one, and the death/45 kg digestive receipt is unchanged. The targeted branch uses 409 additional native seconds and 5.16 compute seconds. This is a matched-runtime demonstration of meaningful counterplay, not arbitrary global exposure reduction.

Immutable comparison bundles are `tests/fixtures/early-organism/earned-hunt-v2-naive` and `earned-hunt-v2-targeted`. Original v1 checkpoints are unchanged. Both preserve their exact source catalog, source-pinned archived runner, outcome summaries and consumption/search/aftermath saves. The adopted catalog records the actual located/evaded terminal result rather than retaining the old runner's outdated blanket evaded label. `timeout 40s node scripts/early-hunt-counterplay-check.mjs` verifies both strict imports, identical parent/runtime hashes, actual targeted purge commands and opposite response outcomes; it passed in approximately 1.22 seconds. The 268-second chosen-action interval after cleanup is still not evidence that no other affordable work was available.

## Sustainable human front (authored v1, October 24)

`tests/fixtures/human-front/authored-v1/catalog.json` maps the new human front, human agendas, regional strategy, conflict, public response network, coalition reserve and ecological investigation guards to one immutable authored controller checkpoint and focused tests. The setup is explicitly not earned: it uses the native initial state at authored Act IV/time 30 and debits 10,000 existing foundry residents with an exact prospective life-account receipt, which the real human observer consumes. It grants no forces, construction, treaties, consent, technology or recurring income.

Run `timeout 30s node scripts/human-front-checkpoint.mjs`. It verifies the immutable input hash, full native restore, then advances only the human-front owner for 80 native seconds in quarter-second steps. It checks the paid warning's delayed arrival, no copied anatomy/no new population or formations, a defensive-only remote preparation and a full terminal save roundtrip. This is a controller segment, not a whole-engine pacing result. The catalog preserves the original source hashes; later source differences are reported rather than rewriting the fixture. Creation is an explicit one-time `generate` operation.

Content-to-test mapping: `sustainable-human-front.js` and `human-agendas.js` → `tests/sustainable-human-front.test.js` plus the authored segment; `campaign-strategy.js` → those tests plus `tests/campaign-strategy.test.js`; `living-conflict.js` → `tests/living-conflict.test.js` (native paid rescue, clearance, transport, exact organs and links, reports and finale preparation); `human-coalitions.js`/`hunger-response.js`/`planetary-response-network.js` → shared budget guard tests, with full coalition scenario coverage explicitly not claimed by the front segment. `tests/human-coalition-logistics.test.js` covers unchanged conventional cargo/passenger/foreign-force transactions. `human-agendas-ui.js` → pure local projection tests, with browser presentation acceptance pending the combined release checkpoint. Campaign/forces/institutions hooks require a separate integrated native continuation after merge; see `docs/SUSTAINABLE-HUMAN-FRONT-INTEGRATION.md`.

## v0.42 spreading-hive integration

Seven campaign concerns map to native owners rather than seven disconnected mini-games:
1. Competitive roles: hive mutations/predatory growth/native creatures and adaptations; source and role engine scenarios.
2. Long commitments: hive command body allocation, construction priority and campaign spending limits; desk tests and focused desktop controls.
3. Raid/occupation/feeding value: existing raid and occupation owners retained; finite paid domain fronts, refuel/retraction and support estimates distinguish ongoing field work; domain economy scenarios.
4. Continental problems: source-specific later genetics, geographic route/upkeep constraints and human doctrine; mutation/domain/human-front scenarios.
5. Sustainable humans: productive independent workforce, reserves, paid formations and reported alarm; human-front controller segment.
6. Proportional economy: domain matter/capacity/fuel/support formulas, crowded anatomy upkeep and global physical ownership; domain economy and hive-scale integration cases.
7. Final commitment: shared current-authority physical coverage, paid large colony/rooted body and interrupted maturation; predatory-finale cases.

The new browser recipe selects only the earned connected-body checkpoint and one authored multi-body interface boundary. It does not rebuild a campaign, sweep all cached saves or run mobile variants. Relevant new content must update this mapping and its narrowly selected checkpoint recipe. The domain and genetic catalogs preserve their own authored-versus-earned distinctions.
### Sustainable human front extension: strategic memory and actual route interdiction

- Existing immutable input: `tests/fixtures/human-front/authored-v1/checkpoint.json`; do not regenerate it. `scripts/human-front-native-controllers.mjs` records checkpoint/source hashes, uses 0.25-second native controller steps for 900 seconds, and branches into a paid force replacement and zero-workforce production counterfactual. Explicit authored city-decision deferral is reported, not silently skipped. No resource or population assistance occurs during the segment.
- Reusable authored functional segment: `scripts/human-front-interdiction-scenario.mjs` and `tests/human-front-interdiction.test.js`, two-versus-eight-defender branches. Native recruitment, combat, support and artery severing must actually isolate the supplied front while preserving unaffected routes and all surviving mass. This reconstructs a small documented unit fixture, not a historical earned campaign.
- Mapping: humanFrontAlarm / restoreHumanFront / response compaction → `tests/sustainable-human-front.test.js` persistent actual-harm, expired-threat, authentic receipt, compaction and hidden-state cases. Exterior observed strength / paid overmatch / safe guard reassignment / reinforcement cancellation → `tests/living-conflict.test.js` and the interdiction segment. Replenishment and source defeat → native controller segment. A19/A20 theater reinforcement → authored 400-person staffing fixture, real source and reserve guards unchanged.
- Limits: no full-engine offensive pacing claim, no new ending grant, no invented civilian outcome, and no automatic full-campaign continuation. The parent release's focused browser scenario is separate.
- Sabotage return extension: add `--verify-return` to the interdiction runner after the parent native force hook is integrated. It asserts physical travel, surviving native IDs/capital, carried-supply consumption and returning-force capacity, rather than assuming successful sabotage teleports survivors home.
- Autonomous evacuation preparation also preflights the existing native departure quote before spending or occupying the adaptation slot. `tests/living-conflict.test.js` verifies an impossible destination spends nothing and leaves the next valid local response available.

## v0.43 connected pacing

`scripts/connected-pacing-probe.mjs` starts from current createGame or an exact hashed continuation of that fresh origin, never substitutes the legacy compressed-domain stock fixture. It preserves command receipts, source fingerprints, state hashes, quarter-second native costs, population outcomes and human response across milestone checkpoints. Resource-only windows distinguish a selected policy from proven unavoidable idle. Maintenance commands are not counted as engaging decisions.

Owner checks: `tests/local-habitat-maintenance.test.js` verifies paid opt-in disposal, preserved evidence, protected reserves, power and current restore; `tests/hunger-domain-recovery-pacing.test.js` verifies stranded carried-pack withdrawal and actual in-flight resupply; `tests/predatory-finale-pacing.test.js` verifies current front support at commitment and throughout maturation, including paid replacement fronts. `tests/connected-pacing-guidance.test.js` verifies actual selected-source sampling, predatory transition guidance, operations navigation and founding-colony prerequisite discovery. These small authored checks isolate the changed contracts; connected earned progression is reported separately.

Marine continuation: `tests/hunger-marine-coordinated-landing.test.js` covers explicitly combined real arrived packets, paid supply, native observed pre-click strength, single-packet compatibility, mixed disembarked/reserved bodies, actual casualties and survivor reassignment. The fresh connected life retains its prior failed singleton landings; the repair does not rewind them. The scoped desktop recipe uses an earned pre-landing state and clicks the same explicit combined control.

## v0.44 planetary devouring campaign

The primary devouring conclusion is now planetary consumption and a paid next-invasion fleet, not the old regional colony departure. `scripts/planetary-invasion-probe.mjs` advances only ordinary commands and quarter-second native simulation. Immutable `tests/fixtures/planetary-invasion-v044/earned-pre-promotion-v1.json.gz.b64` continues the v0.43 current-origin life before any ending. The marine-entry checkpoint retains its actual paid survey, study, local expression and two limited fronts. It predates the naval-response repair and is a branching origin, not proof of revised ocean balance. Neither state grants resources, bodies, authority or an ending.

Owner mapping: `planetary-theaters.test.js` covers disjoint current-world partitions, named/native remainders, exact capture, landed cohort provenance and living owner accounting. `planetary-metabolism.test.js` covers actual role mass, finite extraction, shared throughput, paid pressure samples, freight, fuel, garrisons and loading-capacity investments. `planetary-war.test.js` covers conventional industrial supply, observed mobilization, national operations, real transit, casualties, territorial custody, named garrisons and Earth-only opposition. `planetary-invasion.test.js` covers campaign promotion, source-priced vessels, current restoration and living-versus-consumed population. `planetary-invasion-ui.test.js` covers selected-theater rendering, source-specific orders, truthful area diagrams, reconnaissance and artery loading controls.

Connected progression and bounded desktop evidence remain separate from these authored functional cases. The early ocean-farming branch is retained as a failed design diagnostic. The later connected nuclear-era lineage completes the actual planetary ending, with its source-stable final segment and exact terminal save preserved below. No full historical suite, mobile redesign or old-save import sweep is required.

Planetary maturation and final-act integration: new tissue remains in a conserved immature brood ledger until biological readiness plus shared paid freight/synaptic work and fuel complete. `planetary-metabolism.test.js` covers readiness versus completed work, recycling, loss, strict restoration, first-founder restrictions and exact-route blockade clearance. `planetary-stage-guidance.test.js` covers the global/local detection distinction, unfinished mass presentation and real supplied domain-policy authority. Promotion must leave stock and people untouched when no mature front can actually transfer. `planetary-harvest-command.test.js` covers the explicitly authorized post-resistance standing harvest, ten-second native cadence, protected combat allocation, native capture/processing, exact source separation, immediate stop and bounded current-save restoration. Its fixtures are authored mature-body boundaries, not evidence that raw reserves can instantly become functional tissue.

Planetary global-front continuation: `tests/fixtures/planetary-invasion-v044/earned-global-front-v1.json.gz.b64` and its manifest preserve the exact unassisted lineage through all 28 theaters, including the unsuccessful oversized Australian freight queue. This is an intermediate recovery checkpoint, not global completion. The manifest records each parent input and final hash, native interval and runtime fingerprint. `scripts/planetary-world-harvest-probe.mjs` requires actual organized-resistance defeat before its paid standing-harvest/fleet continuation. `scripts/planetary-household-aftermath-probe.mjs` separately requires an explicit hostile capture-and-processing policy and exact selected-household outcomes within the unchanged conquered Earth census. Captured named members retain exact custody positions until actual processing, death or evacuation receipts resolve them; capture itself gives no food.

Terminal precision and history: `planetary-theaters.test.js` covers source-profile area and accumulated original-operand error bounds without rewriting saved stock, explicit final fraction withdrawal and no unrepresentable micro-withdrawal credit. `planetary-native-history.test.js` validates an actual fully destroyed funded native operation whose group array is empty, without accepting an empty live or partially lost operation. Browser snapshots are selected from genuine intermediate state, separately from authored boundary checks.

Paid artery development: `scripts/planetary-artery-continuation-probe.mjs` preserves one real earned upgrade and delivered crossing. New artery capital remains unfinished until biological readiness and shared paid work; `planetary-stage-guidance.test.js` keeps unfinished routes and vessels in construction rather than functional mass. `planetary-native-history.test.js` preserves legitimate historical sibling occupations without inventing a faction.

### Native brood scale and partial deployment

`tests/fixtures/native-brood-scale-v1/catalog.json` maps the bounded authored scenarios in `tests/native-brood-scale.test.js`. The native paid thirteenth-body segment uses quarter-second simulation with a 100-second native budget, stops at decisions, and preserves its source hash and explicit authored opening stock/anatomy. It is functional evidence, not an earned or pacing checkpoint.

- `forces.js` → exact compatible paid-capital aggregation, assignment isolation, structural storage quotes including pending bodies, separate-formation attention and actual per-body upkeep.
- `engine.js` → admission beyond twelve, a real paid nursery completion, larger exact current-save counters and retained physical nursery requirements.
- `forces-ui.js` / the narrow `app.js` dispatch → arbitrary integer separation quantity and actual selected-body count. Public `group-split` followed by a public defense operation proves a four-body adapted brood can deploy two while leaving two guards, without duplicating material, readiness, supplies or adaptation investment.
- Native local bodies keep the existing 1000-entry chunks and 2000-record serialization safeguards. Those are labeled technical bounds, not progression caps. Continental army mass retains its separate existing planetary-anatomy owner.

Focused validation: `timeout 55s node --test tests/native-brood-scale.test.js tests/hive-mutations-engine.test.js tests/campaign-outcome-ui.test.js`. Browser interaction and release publication are separate acceptance; no broad historical suite or campaign reconstruction is required by this segment.

### Nuclear escalation and shared neural attention

`earned-nuclear-attention-v1` preserves an unassisted intermediate nuclear/brain-meld state. `earned-nuclear-global-v1` preserves the later earned defeat of organized planetary fronts, with residual native people, ecology and fleet work explicitly unfinished. Their manifests retain source stability and ancestor hashes; neither is a final-build full replay or an invented victory. The bounded desktop recipe pins actual warning and neural snapshots, uses earned supplied combat/development states, and requires a genuine ready pre-launch input.

`planetary-nuclear.test.js` and the affected war cases own finite arsenals, observed targets, real strike costs, focused neural/artery damage, fallout, actual response and pending-strike opposition. `planetary-neural-harvest.test.js` owns explicit living-source retention, food forgone, maturation, supply, connection and identity disposition. `planetary-cognition.test.js` owns the same shared attention pool, paid source-backed plans, soft priority-based strain, conditional idle, continued bounded covert screening and current marginal attention forecasts. These focused checks are not a replacement for the connected affected route.

Final integration cases in `planetary-metabolism.test.js` preserve surviving supplied coverage and unspent work under partial injury, without refunding consumed work. `planetary-invasion.test.js` distinguishes paid vessel work from the minimum biological development period and rejects edited creation history. `planetary-harvest-command.test.js` exercises a paid guard margin through actual fallout and capture rather than changing custody minimums. Household continuation audits durable native identity/custody/consumption and settled return receipts even after bounded transient battle archives compact.

### Completed earned planetary ending

`earned-planetary-ending-v1.json.gz.b64` and its manifest preserve the actual nuclear-era global conclusion at 33,202.5 native seconds, without resource, authority or body grants or an ending reset. The unique person outcomes reconcile to 9.2 billion; retained neural tissue is a separate physical account. The final segment is source-stable and its exported terminal state restores exactly. The full lineage includes documented development fixes and diagnostic policy detours, not an untouched final-build full replay.

`planetary-terminal.test.js` validates canonical terminal outcome restoration, rejects edited snapshots and preserves ordinary endings. `planetary-invasion-ui.test.js` checks the planetary ending metrics instead of misleading local-only totals. The bounded desktop recipe separately exercises ordinary launch and reload from the genuine ready pre-launch input. No additional campaign reconstruction is required for that display check.

Paused command/save boundary: `planetary-war.test.js` reuses the genuine contested desktop snapshot at its 56-record closed-history limit, commits the exact paid pursuit and immediately restores without a simulation tick. Command-time compaction archives only old closed operations, preserves every live reservation and lifetime loss counter, and keeps the unchanged serialized bound. A forged oversized archive remains invalid.

Desktop acceptance: original run 40083997856 produced three reviewed captures and two successful command/reload checks before exposing the paused history defect. Run 40102594765 resumes only repaired pursuit/reload, previously unreached defense, nuclear warning, actual terminal launch/reload and one 10-second requested-10× observation (7.59× measured). `docs/qa/planetary-invasion-browser.json` retains both provenances and the exact runtime-only archive-compaction delta. No completed screen or campaign was rerun.


### v0.45 supported planetary mind and awakening (in development)

The immutable earned parent is `planetary-invasion-v044/earned-nuclear-attention-v1.json.gz.b64`, with living population and actual nuclear/capture history. New continuation must retain its original hash and ordinary command journal. Neither the old terminal save nor an authored completion fixture is an earned starting point. No new v0.45 ending is yet claimed.

- `planetary-neural-support.js`, `planetary-cognition.js` and the existing retention owner: `planetary-neural-support-v045.test.js` covers paid dedicated support, grown capacity without human identities, component-local attention/knowledge, physical transfers and strict current-save material accounts. The first native mind remains tied to maintained native cortex rather than a planetary support price.
- `planetary-custody-policy.js`: `planetary-custody-policy.test.js` covers future food/retention allocation and preserved living custody when support is unavailable. Existing paid outcomes are not rewritten.
- Shared construction: `planetary-shared-construction.test.js` covers finite same-step allowances and no duplicate use of freight/synaptic work. Engine integration and earned rates are separate acceptance.
- Supported neural targeting: `planetary-neural-nuclear-v045.test.js` is an authored observed-strike scenario, not an earned campaign. It verifies bounded local/coastal sightings, actual retained/grown/support/pending mass, moved-away exclusion, finite weapons and exact loss-driven attention reduction.
- Finite geology and optional Luna: `planetary-substrate.test.js`, `planetary-substrate-ui.test.js`, `planetary-lunar.test.js` and `planetary-lunar-ui.test.js` cover distinct mineral/water/organic owners, paid shared-work construction, genuine cradle/brain exports, transit recovery and surviving local support. Optional Luna is not an Earth-ending prerequisite.
- Earth organs and first hunt: `planetary-awakening.test.js` and `fixtures/planetary-awakening-v045-coverage.json` explicitly label authored anatomy scenarios. They cover real organ costs, geographic supply, same-continent sensory/ridge routes, finite target cargo, hunt interruption and maturity. They do not substantiate whole-route affordability. The existing located-commitment case also checks the exact per-source freight, synaptic tissue and fuel requirements exposed by the quote; the presentation explains the mantle as fixed-ground anatomy while preserving offshore neural/circulation roles.
- First Earth milestone narration: `planetary-milestone-news-v045.test.js` uses the existing authored anatomy fixture for paid first cortex/senses/predation maturity, bounded historical receipts and legacy suppression. A synthetic completed geological order isolates the existing anchor completion timestamp and fixed physical scale. Human context requires contemporaneous known invasion, active production and supplied living command; later collapse does not rewrite history. Repeated views/ticks and strict restore are covered. No earned campaign, human omniscience or new simulation is claimed.
- Located organ damage: `planetary-awakening-damage-v045.test.js` adds one authored owner boundary using the same reusable anatomy fixture. It covers the existing witnessed neural observer recognizing actual cortical mass, focused/shared finite strike budgets with real support tissue, bounded local collateral, fixed-versus-mobile dispersal, radiation-versus-blast protection, deployed-hunt exclusion, exact organic/work accounts, mineral scaffold fracture without destroyed elements, paid source-local repair, and strict owner restoration. Senses/ridges are collateral only; direct conventional organ targeting and new named anatomical intelligence are not claimed. No campaign is advanced by this regression.
- `planetary-mind-ui-v045.test.js` covers reviewed neural/mass choices and stage guidance. Actual bounded desktop rendering, speed and canonical terminal reload remain pending.

Current acceptance gaps: the living-population earned continuation through supported cognition, real continental logistics and the first Earth hunt; complete engine-level terminal current-save restoration; actual desktop body transformation and player-readable resource/attention consequences. The read-only comparative budget is conditional algebra, not a completed-play claim. No full historical or mobile suite is required.

Actual engine boundaries: `planetary-mind-engine-v045.test.js` uses the hash-verified living nuclear checkpoint and public paid support/cortex/custody/geology/lunar commands. It checks ordinary microstep work, maturation and exact current-save restoration; missing paid optional owners and fabricated terminal outcomes are rejected. It does not reset an old ending or claim a completed v0.45 world. `planetary-physical-material-v045.test.js` separately checks current organic holdings, transferred vessel/brain accounting, project aliases and distinct nonfood mineral/water/carbon quantities.

#### Supported bootstrap and prospective workload (24 October 2026)

`planetary-mind-v045/earned-supported-bootstrap-v1.json.gz.b64` is the unassisted 300-native-second continuation of the living v0.44 nuclear checkpoint. Its immutable report, command journal and manifest preserve 49 public commands, all paid support construction, ongoing war and fallout, and exact current-save restoration. The inherited enormous body with almost no newly required support is a cross-version architecture mismatch, not fresh-campaign pacing evidence. The segment is not an Earth awakening or a completed neural route.

The stopped snapshot retains the actual losses and the then-observed partial-fallout service-reset defect. The corrected damage owner preserves previously paid service on surviving support, never increases unpaid service, and still removes actual damaged tissue. `planetary-neural-nuclear-v045.test.js` plus the partial-fallout one-step evidence exercise that correction without rewriting the immutable ancestor.

`planetary-cognition-projection-v045.test.js` owns pure prospective component allocation, native home-base separation, disconnected holders, scaled plan work/demand, and the committed-material bound on developing machinery. `planetary-attention-preview-ui-v045.test.js` owns clear pre-commit strain, isolated-capacity wording and actionable smaller-body/support alternatives. These are authored focused cases, not earned planetary affordability evidence. The engine supplies raw central legacy inputs to the shared allocation owner; UI forecasts must not substitute global capacity for a disconnected component.

Read-only fresh-origin algebra distinguishes a small supported import from activating a huge field front: the genuine earlier checkpoint has 15 attention and 9.5 native demand; a 70,580 kg small import adds about 0.735 demand, while importing roughly 204 million kg can add about 1,840. These figures motivate visible commitment previews, not a claimed connected fresh playthrough or new income grants.

`planetary-neural-custody-v045.test.js` separates secured captivity from ecological harvesting access. Exhausted but actually controlled ground can still house retained captives; a clandestine feeding patch grants no territorial custody. Named arrived/supplied garrisons, exact native-remainder commitments, physical freight/synapse/fuel and paid neural support remain required. The authored branch uses the immutable earned Andes boundary, not newly awarded people or territory.

`planetary-cognition-preview-v045.test.js` compares immutable projected metabolism imports, refits, feeding/hold and developing/mature neural phases with actual owner rules. `planetary-neural-entry-preview-v045.test.js` uses the hash-verified earlier earned pre-promotion state and ordinary public promotion/import: small import fits native spare attention, large activation visibly strains it, quotes leave state unchanged, no brains are created, and the immediate command boundary restores exactly. This also requires promotion to initialize its finite nuclear account rather than manufacture that account only on reload. No early campaign replay or new material was supplied.

`earned-retention-eleven-million-v1` preserves the unchanged state at 20,903 native seconds: 11.069 million historical retained identities, about 11.056 million useful current equivalents, real active fronts and all losses. Its original report retains the failed fixed-tolerance restore check. The manifest separately records exact unchanged-state revalidation under `planetary-source-arithmetic.js`. Future theater updates use compensated accumulation with a frozen historical numerical offset; that metadata is never spendable matter. `planetary-source-arithmetic-v045.test.js` covers this actual boundary, 100,000 pure arithmetic updates without an expanding error budget, meaningful forged-stock/event rejection and one ordinary earned microstep/current-save roundtrip. No campaign replay or ledger reset is involved.

`planetary-cognition-idle-v045.test.js` owns exhausted standing-body workload release without forgiving active deployed operations, meaningful tactical plans, witnessed supplied counterattacks or paid observed blockades. The unchanged eleven-million snapshot releases eight obsolete expansion scopes, not their living maintenance costs. Selected-body controls state why a body workload is resting or active.

`earned-retention-hundred-million-developing-v1` preserves elapsed 21,443 with 101.059 million historical retained identities, 31.056 million useful equivalents and the actual African cohort still developing. Its original report records the older continental stock mirror’s failed restore predicate. The unchanged raw state later passes `continental-source-arithmetic-v045.test.js`, which covers native/promoted/remainder/front/renewal receipt consistency, fixed historical offsets, malformed bookkeeping and meaningful stock forgery rejection. No casualty or paid balance is rewritten. The native domain and theater source arithmetic now use compensated future updates; their offsets are numerical metadata, not spendable material.

`earned-supported-hundred-million-v1` is the exact next 70 seconds of that same life, not a new authored stage fixture: elapsed 21,513, SHA256 50dc80b223246acef4c6b200ae4aadfff5415bdbe143ecc30296f6535d20199c. Paid biological maturation completes with 101.046 million useful equivalents from 101.059 million historical retained identities. The native campaign still has organized resistance, substantial unconsumed ecology and no ending. Its journal and manifest preserve the preceding stopped diagnostic and continuous no-grant ancestry.

`planetary-cognition-read-cache-v045.test.js` covers operation-local source/knowledge/proof reuse and invalidation across changed source ranges, disconnected/destroyed holders and physical-owner overlays. A bounded paired diagnostic from `earned-supported-hundred-million-v1` advances two throwaway copies by 20 native seconds with exact state/view/restore equality. It is performance evidence, not a replacement earned continuation. The actual desktop computes projections in a separate view worker and throttles elapsed-only refreshes; final browser evidence must still distinguish input/paint latency from simulation throughput.

`planetary-mind-ui-v045.test.js` also covers support offers derived from actual reserved captive cohorts, subtracting already-paid support and development, without treating independent people or previously digested identities as available. Full cohort offers remain review-only, disclose the larger spendable-reserve cap and do not fund future upkeep or commit retention. The actual elapsed-21,023 read shows its 69.99 million reserved African captives but correctly offers no duplicate cohort support because that structure is already funded.

`planetary-neural-arithmetic-v045.test.js` owns the exact paid retained-brood work boundary after proportional damage. The immutable `planetary-mind-v045/earned-retained-half-billion-developing-v1` keeps elapsed 23,673, 499.547 million historical retained identities, the developing surviving cohort and original failed report. Its unchanged full restore now passes two machine-precision-scaled work upper comparisons; no custody, tissue, fuel or loss balance is normalized. The focused case rejects materially forged work, invented custody and erased loss and checks one ordinary native microstep. This is a precise current-save boundary, not a historical import sweep.

### v0.45 named household blocker labels

- Owner: `planetary-harvest-command.js` world-harvest outstanding reasons.
- Targeted check: `node --test tests/planetary-household-labels-v045.test.js`.
- Uses the immutable earned continental-cortex-complete checkpoint for read-only projection. Distinct known two-person households retain distinct named reasons; an undiscovered source name is not exposed. The projection leaves original population and every state field unchanged. This is presentation acceptance, not an extra campaign or a new custody outcome.

### v0.45 independent coalition receipt classification

- Owner: `human-coalitions.js` native institutional refuge preparation and restore validation.
- Targeted check: `node --test tests/human-coalition-native-receipt-v045.test.js`.
- Exact immutable `earned-geological-anchors-interrupted-v1` restores unchanged after the narrowly verified historical alternative-factory receipt is recognized as independent civic services, never refuge capacity. Counterfeit receipt fields remain rejected. Isolated writer boundaries are authored; one ordinary native construction step checks the real factory lifecycle. This does not replay or complete the geological campaign, and the original archived failure remains recorded.

### v0.45 political trial and replacement lifecycle

- Owners: `contested-politics.js` and `earth-pressure-retention.js`.
- Targeted check: `node --test tests/contested-politics-native-lifecycle-v045.test.js`.
- Uses immutable `earned-geological-anchors-interrupted-v2` for exact unchanged restoration. Original inspected institution and later independently paid replacement retain separate chronology and proof; a retired asset cannot start a new trial, and its historic uptime does not transfer. Bounded native trimming preserves both referenced owners. Counterfeit chronology and ownership cases are rejected; one ordinary microstep is not a replay of the stopped campaign.

### v0.45 political review argument boundary

- Owner: `contested-politics.js` review admission at its bounded revision limit.
- Targeted check: `node --test tests/contested-politics-review-limit-v045.test.js`.
- Explicitly authored gate cases distinguish same-doctrine review from a real doctrine revision, including cooperative elections. Allowed paid reviews preserve evidence and restore; the actual completed geological checkpoint also restores unchanged after the one-line argument correction. No earned outcome or campaign time is added by these tests.

### v0.45 parallel construction choices

- Owner: `planetary-opportunities.js`, bounded read-only invasion-view pointers and existing-form navigation.
- Targeted check: `node --test tests/planetary-opportunities.test.js`.
- Immutable geological-progress and completed-anchor checkpoints distinguish actual affordable parallel fronts/refits from completed work. Native quotes preserve maintenance, guards and attention costs, and reads do not change earned state. A refit alone cannot claim a power-limited construction speedup; its additional paid plants and installation are included. Buttons prefill existing controls and focus their separate Review action, without automatically committing or discovering hidden targets. These are counterfactual choice projections, not additional earned actions.

### v0.45 integration-mode recovery

- Targeted owner boundary: `tests/planetary-awakening-integration-recovery-v045.test.js`.
- An explicit coordination-mode change resets sustained coherence and its completion flag, not historical paid anatomy, spent fuel, cumulative work or the original integration start. Same-mode/implicit changes reject; active hunting anatomy must return before changing its surrounding coordination. The initial form defaults to deliberate waves while retaining the larger simultaneous option. These authored checks do not claim a completed earned hunt.

### v0.45 continental area mirror arithmetic

- Owner: `hunger-domain-area-arithmetic.js`, with the continental, biosphere and planetary withdrawal writers.
- Targeted check: `node --test tests/continental-area-arithmetic-v045.test.js`.
- Immutable earned harvest at 45,372.5 seconds reproduces the original 1.32993 m² Asia mirror discrepancy after 28,436 paid material events. Reload preserves every recorded balance. The bounded historical gamma-n error is frozen on the first compensated write; future domain, biosphere and native-remainder updates share Kahan bookkeeping instead of an ever-growing tolerance. Absolute habitat caps remain unchanged.
- The same targeted check rejects a false 1 km² mirrored claim and exercises 10,000 isolated arithmetic updates with an unchanged offset. The synthetic arithmetic clone is not earned campaign progress. The real next 60-second continuation separately restored exactly at 45,432.5.

### v0.45 household census versus ruined anatomy

- Owners: `named-household-identity.js` and `evolution-society.js`.
- Targeted check: `node --test tests/household-body-loss-census-v045.test.js`.
- The immutable 45,612.5 earned checkpoint contains three unchanged resident censuses mislabeled lost after the separately owned organism failed. The read-only correction preserves six protected census seats, creates no residents, restores no tissue or military control, and still rejects capture without actual control and an arrived paid garrison. Delhi's materially depleted census is not reclassified. Existing passenger loss, withdrawals or explicit person outcomes disqualify the narrow historical correction.
- Adjacent occupation boundary: `forces.js`, `region-scale.js` and the metabolic loss caller in `engine.js` keep independently arrived, supplied planetary garrison capital separate from a failed tiny local organism. Authored paid-escrow setup verifies metabolic survival and real hostile-defeat destruction. It does not claim earned travel or restore any previously lost garrison; current campaign pays reconquest and new deployment separately.

### v0.45 populated contact recovery
- `tests/standing-populated-contact-recovery-v045.test.js` uses immutable `earned-world-harvest-replacement-guard-v1` to exercise the next ordinary standing-order review. It verifies actual paid conquest and a separate travelling garrison for a known populated unheld contact, unchanged census/control before arrival, and exact reload. No territory, casualties or arrival are granted. Current ecology/processing completes before this recovery is selected.


### v0.45 command-route diagnosis and existing repair controls

- Owners: the read-only `planetary-invasion.js` view composition and `planetary-invasion-ui.js` selected-body attention readout. No connectivity, allocation, tissue cost or action rules change.
- Targeted check: `timeout 60s node --test tests/planetary-opportunities.test.js`.
- Immutable `earned-world-harvest-renewal-paid-v1` at 46,352.5 native seconds verifies the destroyed Mexico and Northern America command routes, component-local shortage despite enough combined capacity, and exact native repair amounts at a currently eligible endpoint. The untouched `earned-world-harvest-restored-neural-routes-v1` at 46,652.5 verifies that repaired connectivity removes the diagnosis and quotes. These are read-only checkpoint comparisons, not a replay or new earned repair.
- Authored focused boundaries cover already-paid developing repair, intact fuel-starved or blockaded routes, denied exposed repair, unavailable/directly unproven home paths, connected total overload, and a constant four-candidate/eight-quote ceiling per view. Actual canonical component and operational-edge owners remain authoritative. Pointers only prefill the existing repair form and focus its separate fresh Review action; they neither enlarge the quoted repair nor execute it. No browser acceptance is claimed.


### v0.45 supplied harvest-ground reinforcement pointer

- Owners: the existing bounded `planetary-opportunities.js` shortlist and `planetary-invasion-ui.js` card, not a new controller or task system.
- Targeted check: `timeout 60s node --test tests/planetary-opportunities.test.js`.
- Immutable `earned-world-harvest-organ-supply-restored-v1` at 47,382.5 verifies an affordable West Africa → North Africa territorial proposal after paid foundations are complete. The native warfare quote selects only frontage not already reserved by the continuing small local order; the existing form receives that exact area, anatomy and fuel. Source freight, synapses, guards and maintenance remain accounted for, and reading does not change the earned state.
- Authored read-only gate cases suppress recommendations after control/source completion, loss of supply, named-source selection or stopping the world harvest. Outside suggestions wait while a paid front is deploying, because native frontage quotes account for fighting rather than deploying fronts. Once fighting, the native quote suppresses fully reserved targets and permits genuinely unreserved ground. Neither arrival nor land is granted by the view. Existing four-candidate/three-pointer/fourteen-quote/three-projection limits are unchanged. No new campaign run or browser result is claimed.

### v0.45 bounded paid hunting guidance

`tests/fixtures/planetary-hunt-guidance-v045-coverage.json` maps `planetary-awakening-hunt.js`, its interception-only work reservation, and the hunt review to the reusable authored mature-anatomy boundary in `tests/planetary-awakening-hunt-guidance-v045.test.js`. The segment proves physical 600-second carried-fuel legs, bounded 240/720-second interception, actual paid guidance quality, exact quality-dependent source/casualty partition, zero-contact paid recovery, native work/fuel debit once, physical recall, current-sortie restoration and conditional review/progress text. A quarter-second Q.772 branch is also conserved and restorable. No historical sortie migration, full campaign or browser acceptance is implied; 180/720 integration timing remains unchanged.

### v0.45 canonical upkeep projection
- `tests/canonical-field-upkeep-v045.test.js` uses immutable earned `earned-world-harvest-canonical-upkeep-boundary-v1` at48,472.5. It verifies exact restore, canonical field-only upkeep equality across actual body projections, and unchanged accounts. Arteries, substrate and neural bills remain separate in the full-holder driver calculation.
- This closes the controller raw-mass fallback mismatch for dormant/protected/developing/reclaiming anatomy. It changes no simulation rate or saved balance and does not refund earlier conservative payments.

### Full local fuel-holder standing maintenance v0.45

`tests/fixtures/planetary-local-fuel-maintenance-v045-coverage.json` maps the canonical full shared-local-fuel-holder bill, standing refuel and retained-work guards, theater readout and continuation diagnostic to `tests/planetary-local-fuel-maintenance-v045.test.js`. It hash-verifies and exactly restores the immutable earned 48,472.5-second boundary, matches all 28 full-holder totals, and exercises one genuine native review plus restore. Explicitly authored counterexample branches test real one-for-one reserve conversion, insufficient reserve, rest/moved retained minds, disabled arteries, paused refining, separate escrow and the actual ten-second owner-debit sequence. These authored branches are not earned pacing. Existing field-only, UI and populated-contact recovery tests are the small regression set. Native debit math, save schema and ongoing earned-campaign state are unchanged. Conditional incoming-artery fallback and work can shorten the displayed maintenance-only runway; the same primary artery is not billed twice. See `docs/LOCAL-FUEL-MAINTENANCE-V045.md` for the exact ownership boundary and remaining coverage gaps.

### v0.45 terminal source access and unavailable mirror trace

- Owners: `planetary-theaters.js` (one terminal residue admission/withdrawal predicate and read-only exhaustion proof), `planetary-war.js` (actual terminal kg access), and `planetary-metabolism.js` (shared-work projection). Existing standing orders, paid processing rates, fuel/yield/waste partitions, saved amounts, schemas and numerical tolerances are unchanged.
- Focused reusable segment: `timeout 60s node --test tests/planetary-terminal-residue-v045.test.js`. Its tracked immutable earned input is `tests/fixtures/planetary-mind-v045/earned-final-support-recycling-v1.json.gz.b64`, decoded from the original `artifacts/planetary-mind-v045/world-harvest-33/final.json`, native elapsed 49,582.5 seconds, SHA-256 `a99c38ae49db7270c21afd6d4264dd6c3c33048aec4bbaee7af1b2fa3216e569`, with original provenance in that segment's `provenance.json` and `final-manifest.json`. The test gunzips the tracked base64 archive and verifies the exact decoded source hash; no untracked artifact, fresh campaign or fixture reconstruction is needed. Read-only admission preserves an exact restore. The next ordinary standing review pays setup, and the following quarter-second step debits North Pacific's actual 2.403106689453125 kg from both child and available native owner. Surface damage is not repeated, and the resulting state restores exactly.
- Paid terminal residue retains the original secured/exhausted-area rule. The additional narrow route requires a positive frozen child stock offset covering every residual kg, canonical parent/child conservation validity, an exact current stock/withdrawal/initial identity matching that frozen offset, the unchanged exhausted-area tolerance, fully controlled ground and actual unprotected native stock. It grants neither area nor material. Small-body authored branches prove finite throughput, fuel consumption, 60% reserve/25% fuel/15% waste, exhaustion and no second credit; they are not earned pacing.
- Asia's native owner is already exactly empty. Its remaining child mirrors are not available stock and cannot be harvested. Read-only reconciliation requires the complete original domain partition, no retained/excluded/front/regional/renewal claim, valid frozen arithmetic in the parent and every child, exact current stock identities matching the frozen offsets, and fully controlled surfaces whose unconsumed area minus residual/density is within the unchanged area tolerance. The exact domain budget is `max(0, sum(child.arithmetic.offsets.stockKg) - parent.stockArithmetic.offset)`, with no extra epsilon. At the earned boundary this is 1.40771484375 kg, covering the 1.4065469950437546 kg visible Asia trace. `unavailableMirrorResidualKg` and per-domain budget details report it explicitly. No value is deleted, zeroed, credited or called newly harvested; the existing aggregate resolution remains unchanged.
- Adversarial branches reject positive native stock, missing or changed offsets, unsecured or materially unharvested ground, preservation floors, outside scopes, missing fuel/roles/marine circulation and forged excess residue. A 0.0014 kg addition split across two children still passes canonical conservation and exact rounded offset identities but fails the exact aggregate budget, proving that this is not a widened generic tolerance. The projection test reserves actual terminal work rather than also advertising that freight. Only this bounded native segment is exercised; no full campaign, broad migration, browser acceptance or publication is implied.

### v0.45 opt-in installed Earth-organ maintenance

`tests/fixtures/planetary-organ-maintenance-v045-coverage.json` maps the existing awakening quote/action/tick owner and Earth panel to the reusable authored installed-anatomy segment in `tests/planetary-organ-maintenance-v045.test.js`. Default-off ten-second reviews use actual current-mode rates, quote only low pools, preserve the canonical shared-holder/native reserve floor, and allow independently paid partial top-ups. Exact native receipts, empty/partial payers, account-capacity denial, local/reclaim mode changes, reversible disable, always-visible low-fuel warnings, the existing 1,800-second manual alternative and strict optional save-state validation are exercised. The immutable earned 48,472.5-second boundary also passes unchanged restore and one explicit opt-in native microstep with exact restore and preserved prior losses. No live campaign mutation, broad migration, new anatomy, browser acceptance or full earned continuation is implied. See `docs/INSTALLED-ORGAN-MAINTENANCE-V045.md` for scope and remaining gaps.

### v0.45 damaged but functional Earth

- Owners: `planetary-awakening.js` separates surviving, supplied, connected anatomical capacity from resident attention; `planetary-awakening-hunt.js` requires a real mature loan and applies live capacity to separately paid interception guidance. Damaged mature organs no longer need 99.9% target mass to launch. Integrated readiness still requires actual exercise and 180 earned coherence units with current support above one half; the existing `2 * factor - 1` coherence rate is unchanged.
- Focused reusable boundary: `timeout 60s node --test tests/planetary-awakening-damaged-function-v045.test.js`. The shared authored `fixtures/planetary-awakening-authored-v045.js` supplies native construction, fuel, loans, work and return. It covers reduced cortical/scaffold capacity, separate resident versus hunt attention, exact once-only guidance work/fuel debit, severed live guidance, denied immature/insufficient loans and absent supply, paid 75%-capacity completion after 360 actual parallel seconds, zero-work waiting, half-capacity stagnation and loss of readiness. Authored damage and abundance isolate owner behavior, not whole-route pacing.
- Earned boundary: tracked `fixtures/planetary-mind-v045/earned-earth-world-complete-pre-hunt-v1.json.gz.b64`, 49,952.5 native seconds, decoded SHA-256 `5ef6ead48f96b8003d794f8e80c737ef704ad6a783486a17de8ee68afee7ef6c`. The test verifies the immutable hash and exact restore, then uses public activation, source-local 1,800-second funding, sequential coordination and a valid fragment launch. Each actual source pays its quoted reserve/fuel and mature-tissue debit; every historical loss balance remains unchanged (aggregate 621,487,653,260.6401 kg), and no guidance, coherence, material, population or ending is awarded by these commands. It restores the launched state exactly. This is only a bounded preparation/launch check, not a replay of the campaign, a new earned capture/ending, or browser acceptance.

### v0.46 actionable planetary Operations and bounded projection cost

- Neural quantities: `tests/planetary-neural-presets-v046.test.js` uses `tests/fixtures/planetary-neural-presets-v046/component-cases.json` for enough, real shortfall, tiny leftover, reserved cohort, paid development, unavailable mature support and selected native component projections. Existing earned support remains immutable; optional custom actions preserve agency without recommending dust.
- Local resource hierarchy: `tests/fixtures/planetary-operation-status-v046-coverage.json` maps selected-local resources, disconnected components, maintenance-only runway, formatted values and action-before-accounting to focused UI tests and the unchanged earned support checkpoint. Browser geometry is separate release evidence.
- Construction/dependencies/hunt: `tests/planetary-critical-path-v046.test.js` reads earned geological progress/completion and standing-clearance cuts without advancing them. Authored observed/unobserved branches cover disclosure boundaries, while the existing opportunities suite checks route failure/action pointers. First-hunt receipts distinguish planned versus earned proof, returned materials, paid fuel and real losses; no post-ending gameplay is invented.
- Performance: `tests/planetary-cognition-read-cache-v045.test.js` and `tests/planetary-cognition-projection-v045.test.js` cover read-local plan graph reuse versus fresh physical overlays, route repair/disconnection and support movement. `docs/qa/v046-performance/` preserves separate simulation, projection and transfer measurements and paired output/state equality. Throwaway native tick copies are diagnostics, never adopted earned continuation. Improvement is mixed; full-speed play is not certified.
- Combined final release uses the same immutable earned support/pre-hunt/terminal bundle with a new source-locked four-view browser record. Old v0.45 evidence is archived, not relabeled. See `docs/PLANETARY-OPERATIONS-v046.md` for actual completion status.

### v0.47 campaign-depth batch (all sixteen approved scope items)

The complete implementation/acceptance ledger is `PLANETARY-CAMPAIGN-v047-SCOPE.md`; it distinguishes native proof from final browser/publication status. New systems extend the current war, metabolism, awakening, cognition and mutation owners, with optional validated state absent from unchanged older earned saves.

- `tests/fixtures/planetary-war-v047/coverage.json`: local witnessed adaptation, paid mixed-role reservations, actual breach/escort/raid/rescue/corridor/route-cut/feint/evacuation stopping rules. Existing war fixtures retain their recorded bounds; four failures reproduced identically on v0.46 are disclosed, not asserted to pass or used to trigger a migration sweep.
- `tests/fixtures/planetary-physiology-v047-coverage.json`: real scarcity loss allocation, paid limited surges and irreversible damage/recovery, exposed versus paid protected artery development, surviving-material reclamation and rescue fuel conservation.
- `tests/fixtures/planetary-geography-v047/coverage.json`: selected existing artery chains, workforce/industry/guard/fuel dependencies, paid mature replacement, protected major growth, exact original-body native actions, near-completion time bounds and reverse receipt-account validation.
- `tests/fixtures/planetary-knowledge-v047/scenarios.json`: local sensory prerequisites/uncertainty, paid purpose/depth sorties, source specimen waste and actual returned evidence for existing paid mutations. Returning/lost specimens cannot masquerade as ordinary harvested-source evidence. Impossible survey/return chronology is rejected.
- `tests/fixtures/planetary-outcomes-v047-coverage.json`: finite inspectable secure→supply→feed template, actual native first dispatch, authored full-chain/interruption/cap/failure boundaries, persistent partial decision work, and receipt-specific ending passages. No authored adapter is claimed as a whole earned campaign completion.
- `tests/planetary-original-body-v047.test.js`: immutable original-site identity and exact native sleep/build/reabsorb quote guards without invented planetary mass conversion.
- `tests/planetary-depth-browser-contract-v047.test.js` and `scripts/helpers/planetary-depth-browser-checkpoint.mjs`: unchanged earned geological checkpoint (38432.5 seconds, SHA256 `a6034d5255ec599160d29fadfde1876e17768182ae3d422f7068790b50497ed7`), four independently restored paused public controls, reachable actual UI forms, exact save restoration and pinned supplementary screenshot contract. No native advancement or campaign progress is claimed by those browser controls.

## v0.48 connected audit repairs

See `PLANETARY-CAMPAIGN-v048-SCOPE.md` for the acceptance matrix. Changed behavior uses bounded native paid recon→raid return, whole-engine supply→feed and repair→delivery receipts, already-satisfied stages, budget/loss stops, >32repeated terminal histories with durable source provenance, and immutable-read equality/invalidation. Authored route alternatives remain explicitly labeled; no source grant is presented as earned. Final browser supplements review returned local intelligence and an applicable recipe; paired baseline/candidate running measurements use a versioned identical workload on both runtimes with supported recon source. This does not imply a fresh full campaign or all-feature maximum-concurrency stress.

## Biological coherence v0.50 (bounded connected segments)

`docs/BIOLOGICAL-COHERENCE-v050.md` defines the six interacting directions and six connected acceptance scenarios. New focused segments: `planetary-frontier-v050.test.js` (authored finite assimilation/maturity/continuous perfusion/held custody), `planetary-biological-routes-v050.test.js` (paid bypass and native raid/fixed anatomy outcomes), `planetary-biological-recon-v050.test.js` (earned-derived expressly authored capability/quiet-response branch, paid passage and returned finding), `planetary-prepared-material-v050.test.js` (source partition, maturation/intake, exhaustion, physical ruin and current-engine roundtrip), `planetary-biological-payoff-v050.test.js` (explicitly authored same-target alternatives), and `planetary-biological-ui-v050.test.js` (accessible exact native payloads).

`scripts/helpers/v050-biological-scenario.mjs` separately pins earned-supported-half-billion-v1 hash and applies four actually paid public orders with no grants. It feeds bounded actual browser interaction and representative active performance checks. Native scenario success, actual UI screenshots, and performance are separate gates. Test/catalog presence does not claim all passed; final evidence records outcomes and remaining limits. No whole-campaign replay, restored completion grant or broad saved-game sweep is authorized by this mapping.

## v0.54 continuous-life ordering recovery

`tests/formation-parking-v054.test.js` covers authored scout-first attention recovery through paid cortex construction, normal cortex-first order, reservation/route/authority exclusions, unchanged maintenance and destruction vulnerability, exact parked/resumed saves, and late-restored custody cross-proof. `tests/body-workspace-ui.test.js` checks the native-authorized nearby recovery control and its tradeoff. The actual no-grant continuous prefix at 1,159.75 seconds separately verifies this same path; its failed later branch remains recorded rather than being overwritten. See `HIDDEN-BODIES-v054.md` for the larger paid lifecycle and continuous-campaign acceptance boundaries.

`tests/hidden-composite-report-v054.test.js` covers the phase-transfer of physically carried recon using `docs/qa/v054-composite-receipt-input`: actual continuous-life source, paid native route, supplied receiver, original observation/expiry, full-engine save, and destroyed-carrier non-disclosure. `tests/hidden-bodies-v054.test.js` also covers unsupported/travelling carriers and historical preservation after later destruction.

## v0.54 Antarctic paid specimen bootstrap

`tests/planetary-knowledge-bootstrap-v054.test.js` maps the Southern Ocean source, knowledge-only protected crossing, existing exclusive infiltration escrow, disposable pressure shell, finite source analysis/waste, return-only genetics, archive provenance and player-facing discovery controls. Its frozen input is the actual same-life `artifacts/v054-continuous/047-reviewed-final-source-bridge/checkpoint.json`; material allocation is paid through the native owner. These are **isolated functional owner diagnostics**, with an explicitly declared attention collaborator test double, not an earned continuation or a replacement campaign. Cases cover exact 1,012 kg admission, remote/oversized/recon/ordinary freight exclusion, zero-infiltration discoverability, real native attention rejection, full-engine saves at departure/collection/return, immediate recall, destruction after collection, and lazy archive compaction preserving old save keys and the new finite receipt. The affected integration set is `tests/planetary-knowledge-v048.test.js`.

The independent continuous-life owner must replay from the first affected source/command boundary, preserve the same paid command prefix, and establish actual local cognition and infiltration allocation → paid specimen return → separately paid armor/pressure-braced/oceanic mutation studies → paid local marine expression → real crossing. Until that evidence is recorded, module test success does not claim the earned route or crossing has completed. No new population, mature tissue, free anatomy, source grants, broad campaign run or historical-save sweep is part of this segment.

### v054 coalition sighting provenance

The four `planetary-war.test.js` cases beginning `fresh coalition sighting`, `coalition sighting keeps`, `a former witness`, and `legacy fear` are authored owner diagnostics. They distinguish a sender's latest actual sighting (mass, theater and time together) from historical threat memory; cover shrinking/newly large bodies, different theaters, lost witnesses and cumulative observation membership, legacy records without a snapshot, and strict current-save rejection of malformed snapshots. They do not advance or grant resources to the continuous campaign. Four directly affected existing witness/coastal-report tests and `planetary-nuclear.test.js`'s delayed distant-report test also pass. Historical fear, paid report delay/cost, strategic thresholds and previously recorded losses remain; the native-version boundary and actual continuous continuation are separate evidence, not inferred from these authored cases.

`tests/planetary-burn-access-ui-v054.test.js` renders the actual same-life098 continental report without advancing or mutating it. It exposes the existing regional depleted-versus-controlled access threshold, distinguishes remaining ecological stock from body reserve, and offers real imports/another supplied front rather than a refund. Absence cases cover accessible, unscorched, exhausted and unknown source reports. This is a display clarification of the conservative aggregate rule, not evidence of exact burned borders or a changed source-access model.

### v054 bounded external-transfer history

`tests/planetary-export-history-v054.test.js` uses actual same-life175 (full256-row donor account, insufficient Indian reserve) and hash-pinned186 (same account, legitimately funded three-source circulation). These are cloned paid-action diagnostics, not an adopted campaign branch: quote/rejected action is state-identical; one real three-donor anatomical commitment compacts eligible neural payment history with exact full restore. A separate actual175 paid1000kg neural purchase compacts242 old payments while preserving all64 existing unfinished broods byte-for-byte, with no matured/work/loss change. Neural payment compaction requires a canonical contiguous serial prefix whose original minimum biological ages elapsed; this does **not** declare unfinished construction mature. Bounded theater/kind inputs preserve recipient total/age proof and reject serial reuse. Other exact-ID consumers remain pinned.

Four hundred further native organ-fuel payments exercise matching donor/pool summaries, bounded recent receipts, exact anatomical receipts and full saves. A separate labeled authored maintenance case retains an old automatic-review receipt across compaction and its next review reset. Forged/missing recipients, scalar or altered summaries, source/age/time changes and reused archived IDs are rejected. Native-body delivery records and pending arrival slots remain exact and reserved. Compaction occurs only after successful action admission, never during quote/view/restore, and transfers no material or time. Older saves are unchanged until that paid action.

The affected integration set is the neural-support and installed-organ-maintenance owner tests (36 checks including the six new cases). The limited four-pair local projection diagnostic is `docs/qa/v054-export-history-projection-delta.json`; unchanged physical state/native quarterstep is distinct from the intentional newly available quotes. It is not renewed browser performance acceptance. Adoption of the explicitly reviewed native version at the preserved actual186 boundary and the real desktop first-organ commitment remain separate lead-owned evidence.

### v054 corridor reload and geological-order recovery

`tests/planetary-hold-stage-restore-v054.test.js` starts from the actual213 same-life checkpoint and replays the two recorded paid214 commands. The resulting state exactly equals the retained failed214 diagnostic, now reloadable after strict awakening-owner validation and the identical corridor cross-proof. Missing, wrong-endpoint and unpaid/malformed owners still reject. Actual216/217 separately adopt the explicit native version and replay these commands without changing prior state, costs or elapsed time.

`tests/planetary-substrate-stop-v054.test.js` distinguishes two labeled authored partial extraction/reconfiguration cases from the actual249 cloned public-command diagnostic. Stop preserves all material, work, energy, scars and fixed footprint, releases only unpaid remaining deposit/work commitments, and records a dated terminal order. Source Resume never restarts it; later work can proceed. A stopped partial anchor remains ineligible for the completed-scaffold predatory export. Missing/future stop times, forged progress and false completion reject. The actual249 recovery keeps the mistakenly produced loose ore and spent work; it does not convert them into fixed crust or refund the driver error. The continuing-life adoption remains separately journaled.

`tests/planetary-substrate-stop-ui-v054.test.js` covers the exact reviewed order payload, retained stopped progress and the actual249 full native view→generated form→native quote→confirmation rendering. Viewing and quoting leave the state unchanged. These focused checks use the existing confirmation route; they are not a new full browser playthrough.

The focused roundup minimum-fuel cases in `tests/planetary-war.test.js` check plain and armored guards at800 seconds, the actual368.928-second capture estimate and a fractional4.8-second capture. Quote and tick share the same guard-maintenance calculation; the budget rounds capture to the existing quarter-step billing boundary and covers the advertised120 seconds of custody under unchanged support. Existing movement costs remain separate. Actual318 and323 quote reads do not alter either the failed long-wait custody history or the later1B-funded successful recapture/retention. This corrects an underestimated admission budget; it does not change charged rates, refund spent fuel or retrospectively grant captivity.

## v057 biological choices (authored module / desktop diagnostics)

- Reusable constructors: `tests/helpers/biological-choices-v057.mjs`. Explicitly authored nursery, source bank, genetic setup and existing planetary anatomy; **not earned campaigns or pacing**. The mobile constructor then executes the native paid armor refit; no molt is pre-completed.
- Content-to-test mapping: Protected/Exposed/Concealed paid surfaces, actual shared work and fuel, feeding-only raid damage, lapsed concealment, stop/repeat rejection, strict current restore → `tests/biological-choices-v057.test.js`.
- Molting mapping: exact paid armor donor/shell partition, live supplied human inspection, split ownership, timed combat withdrawal/cut-route refusal, physical remnant compaction beyond 64 recent shells, forged inspection/work rejection → the same focused test file.
- Prepared immutable browser inputs: `docs/qa/v057-feedback-inputs/molt.json`, `posture.json`, `mechanics-provenance.json`; generated by `scripts/prepare-biological-choices-v057.mjs`. UI acceptance must issue the real command and advance actual native work. A minimum 30-second posture transition is not a completion promise: the authored shared-attention example takes roughly 267 game seconds.
- Inputs intentionally disclose authored assistance. No legacy save reconstruction, full campaign replay, food rewards from cast shells, synthetic past map history or claimed earned ending is part of this slice.

## v059 command coherence (current-version, bounded segments)

- Scope/acceptance matrix: `docs/V059-COMMAND-COHERENCE.md`. All seven additions share the same native owners; no full campaign completion is claimed for this pass.
- Doctrines: `tests/colony-doctrines-v059.test.js`, `colony-doctrines-engine-v059.test.js` and `colony-doctrines-ui-v059.test.js` cover finite separate caps, exact bank floor, low-water hysteresis, fair patch rotation, native paid orders, real loss/review/resume/repair and strict saves. Owner setups are authored; earned pacing is separate.
- Plan/inbox: `tests/colony-command-v059.test.js`, `colony-command-app-v059.test.js`, `colony-plan-projection-v059.test.js` cover cause grouping, eligible alternative sequences, joint affordability, stale-context refusal, read-only clone forecasts and public ordered commitment. Generic disappeared work is not labeled completed.
- Advance/scenarios: `tests/advance-until-v059.test.js`, `colony-automation-engine-v059.test.js`, `starting-scenarios-v059.test.js` cover ordinary quartersteps at 10×, current observed threats, delivered versus returned cargo, exact regional mass, explicit paused resume and authored initial partitions. Original four microscopic birthplace choices remain available.
- Network: `tests/colony-network-activity-v059.test.js` covers native activity freshness, actual dependency paths, conditional reserve runway and reduced motion without invented edge flow.
- Earned early reusable segments: `scripts/colony-pacing-v059.mjs` and `colony-pacing-renewals-v059.mjs`, starting from the actual v058 fresh path at 807 seconds. Evidence under `docs/qa/v059-pacing` retains the initial visitor stop, subsequent ordinary choices and four meal rounds per patch through 1,295 seconds. No grants; no natural injury/refill benefit claimed where none occurred.
- Earned late segment: actual v054 checkpoint 440, restored under current native owners. Disconnected cargo admission is retained as a rejection; the connected Amazon reserve target uses actual existing standing harvest. This does not exercise local patch doctrines on nonexistent regional patches or claim new regional automation savings.
- Immutable browser inputs: `docs/qa/v059-command-inputs/manifest.json`; fresh authored starts, an earned colony copy and a disclosed authored supplied-human witness case. `scripts/colony-command-browser-v059.mjs` exercises the seven grouped player flows and `scripts/verify-colony-command-v059.mjs` pins source/build/input/artifact bytes and native command replay. Browser acceptance passed: two cases from40647984824, four from40652140763, final earned decision from40652915683, with exact source attribution and all-seven native replay in `docs/qa/colony-command-v059/result.json`.
- Performance: `scripts/profile-command-v059.mjs` and `docs/qa/command-v059/performance.json`; sealed v058 paired native/report comparison plus separately disclosed current-only active inputs. This is neither FPS nor a repeated full campaign benchmark.
- Additional exact cargo path: `tests/advance-arrival-engine-v059.test.js` authors only initial banks/anatomy, then pays a real artery and10kg cargo through public actions. Construction/travel and a newly observed-operation stop are real; cargo remains held/travelling and full restore is exact. This is deliberately **not** a successful delivered-arrival demonstration. Delivered/returned condition discrimination is covered by the bounded owner case; do not inflate it into a whole native delivered journey.

## v061 split-brood reunion / local battlefield recovery

- Reusable constructor: `scripts/helpers/forces-recovery-inputs-v061.mjs`; explicit authored banks/anatomy/forces, then public split and actual local operation→casualties→collector travel. No fabricated remains or recovered yield. The only allowed narrative interruption is the recorded `echo/listen` choice; unexpected decisions stop the constructor.
- Public completion helper exercises shared collection work/carried fuel, actual adjacent return and powered nursery digestion. Initial, after-battle, admission, mid-work and completed saves remain distinct; this is not an earned glacier campaign.
- Content/invariants: `tests/forces-recovery-v061.test.js` and `docs/qa/forces-recovery-v061.md` map sibling capital/adaptation/food, minimum readiness, command demand, gross operational losses versus held raw, cancellation, two-group passage affordability, capacity loss, strict ratios and public current-save replay. The existing selected-screen casualty assertion now explicitly accounts for56kg physically held from a70kg killed body, rather than declaring that same material irreversibly destroyed too.

## Opening command-view usability (v0.61 presentation revision)

`tests/opening-usability-v061.test.js` reuses unchanged `earned-v4-early-colony-20261022.json`, `earned-v4-specialist-mid-remodel-20261022.json`, and `earned-v4-recovery-reserve-exhausted-20261022.json` from the reactive cellular catalog. It checks current work before advice, exact native next-growth blockers, four actual tissue shares and their purposes, food → upkeep/tissue/reserve explanation, direct survival action, and no native state mutation. A fresh public thaw checks that frozen work does not promise feeding. No campaign is replayed or resource assistance used.

Mapping: `src/microbial-origin-ui.js` and `src/microbial-origin.css` → these checkpoint-render assertions plus `tests/microbial-origin-ui.test.js` and the updated compact-control contract in `tests/mobile-opening-ui.test.js`. Separate cloud browser acceptance must establish actual 1366×768 visibility, scroll reduction, comparison-link navigation and live progress. Render assertions are not browser or pacing evidence.

## Selective Operations / bounded native reads (v0.61)

`tests/operations-builder-v061.test.js` compares the complete diagnostic view with
the worker-only Operations builder on the unchanged late paid-sector and trace
inputs. It checks selected/open controls, global warnings, food, knowledge,
planner HTML, navigation/feedback, current-save/native invariance and explicit
full-view fallbacks. `tests/native-pure-reads-v061.test.js` checks the frozen
paid-sector native continuation, current restore, visibility and fresh/forged
memory records. These are bounded regression scenarios, not full-campaign or
browser performance claims. Opening/body/recovery guards retain full projections.
`tests/hunger-biosphere.test.js` additionally preserves exact history formatting.

The scoped sector-order response adds `tests/command-receipt-v061.test.js` and
`tests/command-report-priority-v061.test.js`: actual newly admitted post and
reservation amounts, origin versus destination, no optimistic/failed/repeated
receipt, no state mutation, synchronous full save and retained native elapsed
debt. The browser measures receipt paint separately from full-report convergence,
checks a repeated old commit cannot pay twice, and checks dismissal/new review.
A fast receipt does not substitute for the original report convergence target.

Selected-theater report projection (v0.61): `tests/selected-theater-report-v061.test.js`
compares selected local controls and rendered maps/manual forms with the complete
native diagnostic, including selection fallback, opposite-direction artery capacity,
global threats/commitments, cache isolation and cross-theater public sector names.
`tests/selective-display-v061.test.js` additionally proves all non-deferred owner
outputs remain exact in Lesser paths and expanded overview/local-control fallbacks.
The fixture is the existing genuine sector-post checkpoint; the refused cross-theater
preview is explicitly authored UI-only data and grants no gameplay outcome. Full
native `getView`, actual shipment queue quotes, material totals and global warnings
remain complete; deferred nonselected controls must be rebuilt on selection changes.

### v0.61 receipt paint priority and geometry

`receipt-paint-barrier-v061` verifies two visible frame opportunities followed by
an event-loop task, cancellation on every boundary, and retained projection
occupancy/context rejection. Ticker border-box height is observed independently;
receipt insertion never forces a whole-page layout. Native admission and the full
synchronous save are unchanged. Real paused/running paid-order probes separately
measure receipt paint and full report convergence; neither 200 ms gate is waived.

Ephemeral `invasion-drafts-v061` coverage preserves explicitly edited values and
nested disclosure openness when closed lazy panels unmount. Keys include form,
native action and native source/base payload, preventing opposite artery ends
from sharing drafts. Invalid current select choices are not restored; imported
native roots discard old draft storage. No draft becomes a native order or save.

### v0.61 full JSON storage serialization

`save-serialization-v061` verifies complete current native restore, Unicode and
non-BMP/literal escape equality, ordinary export text, synchronous storage and
atomic quota fallback. Source and measured Node costs are recorded in
`docs/qa/save-serialization-v061/`; browser IPC measurements are deliberately
separate from the actual command/report gates.

### v0.62 UI comprehension — affected checkpoint mapping

This is presentation/projection scope, not a new gameplay campaign. The exact
90-point implementation trace and pending independent-review boundaries are in
`docs/qa/ui-comprehension-v062/`. No screenshot or browser outcome is implied by
this catalog entry.

| Changed scope | Reused checkpoints / scenario | Focused guards |
| --- | --- | --- |
| Body reserve/ground terminology, local active work and Human front remedy | Earned v4 emerged; current colony-guidance; direct received Territory and body views | `body-comprehension-ui`, `body-workspace-ui`, `body-cutaway`, `campaign-body-history`, `opening-guidance-overhaul` |
| Screen hierarchy, local versus theater owner, Help access and route repair visibility | Fresh opening, colony-guidance, battlefield-recovery, sector-post at 1366 × 768 | `ui-comprehension-sweep-v062.mjs`; revised first-viewport pixels and normal navigation required |
| Patterns purpose, scope, local payer, unlock-use links and actual requirement progress | Known visible patterns in current colony and sector-post; authored read-only prerequisite threshold cases | `patterns-workspace-ui`; hidden knowledge/no-mutation checks and narrow `planetary-development.js` requirement projection equality |
| Cargo, conditional ETA, current stock target versus lifetime delivery and route remedy | Existing current fleet/sector checkpoint and authored UI-only unavailable/blocked route cases | `fleet-comprehension-ui`; supported real arrival/stop/retreat outcomes remain pending browser evidence |
| Searchable bounded received history and genuine future vessel identity | Existing retained sector history; prospective actual acting vessel departure/arrival/loss | `chronicle-workspace-ui`, `fleet-log-identity`; no log deletion/growth from UI navigation, no historic identity inference; `late.js` change is log text only with unchanged voyage/native quantities |

The bounded capture recipe reuses the existing fixture loader and records each
input's provenance, source/build and output artifacts. Do not grant population,
construction, transport arrivals or unlocks to obtain a green screenshot. Native
accepted performance histories remain immutable; a changed-runtime acceptance must
use genuine source-locked changed-scope evidence, not relabel a prior pass. Keep
the existing publication verifier and 45-second gate unchanged; broad historical
suites and full fresh campaigns are not routine gates for these UI fixes.

## Blind-play repair boundaries (v0.64)

The immutable player export and report are in `docs/qa/blind-play-v064/inputs/`, with exact hashes and Space provenance. Original bytes are not modified. Browser inspection branches use normal controls; independently prepared native continuations record every paid command and elapsed interval. They are not fresh full-campaign or browser-earned evidence.

- Policy-dependent regional regeneration: `food-regeneration-status.js`, `engine.js` and reef description map to `food-regeneration-status.test.js` and `integrated-regeneration-engine.test.js`. The latter performs the real 120 kg / 40 supplied-second integration, verifies pre-integration finite pockets, post-integration quarter-step mass conservation and cap, Consume suppression and exact restore. Original-save paid Cultivation and Frei recovery journals are retained separately in `inputs/resources/`.
- Supported goal lifecycle, current discovery quotes and continental gateway prerequisites: planning, campaign-command and hunger-domains modules map to `planning-blind-play.test.js`, `hunger-domain-prerequisites.test.js` and directly affected form tests. Authored unit boundaries do not imply earned campaign pacing. Current original-save UI evidence comes from `blind-planning-v064.mjs`.
- Own commanded travel projection and provisioning: mind-continuity, contextual movement, forces, marine/fleet and knowledge presentation map to `blind-travel-clarity.test.js`. Native cost/loading mechanics are unchanged. `blind-travel-v064.mjs` captures actual walking departure and one paid marine preparation→journey, with return-food warning. It does not claim arrival from preparation completion.
- Bounded waiting and clock intent: clock-controls, app wait/modal controls, advance-until and project-wait map to `bounded-wait-clock-clarity.test.js` and affected advance-until tests. Original-copy quarter-step evidence is `docs/qa/blind-wait-clock-native.json`. `blind-wait-v064.mjs` covers current versus historical targets and an explicitly authored native echo interruption. Its marine preparation verifier is shared with travel to avoid replaying the passage.
- Encounter prerequisite and raw-capacity previews plus limited-entry agreements: community hunting, first hunt, local habitat, retention and diplomacy previews map to `blind-diplomacy-preview.test.js` and directly affected community/retention tests. Destructive choices need not be committed to verify their precommit warnings. Prepared living-captive states retain native command provenance.
- General comprehension: root/reclaim review, body selection, supporting tissue guidance, late Help and local power remedy map to `blind-guidance-clarity.test.js` and `blind-general-v064.mjs`. The root test proves quote read-only behavior and exact payer/cost/work match; browser cancellation proves no commitment.

One coherent affected-screen browser checkpoint and one current late 10× sustained performance window are the v0.64 acceptance scope. Historical campaigns, old failures and prior ending evidence remain intact and historical. Current fresh game-only completion is a separate review, not implied by these scenarios.

The report chronology also maps paid strategy visibility to `policy-project-wait.test.js`: the actual sovereignty pending job and native completion receipt enter existing work/wait projections, with no new demand or altered payment. `blind-raid-stock-preflight.test.js` covers existing native opposition, readiness, supply and withdrawal estimates plus the finite-stock nursery threshold. The original save has no suitable observed hostile settlement, so browser raid comparison is not inferred from unrelated captures.

### Planetary entry and work-unit clarity (v0.65)

- `tests/planetary-entry-guidance.test.js`: immutable independent blind checkpoint 07, original-owner transfer eligibility, shared learned genetic role gates, read-only projection, named research and study navigation targets. Authored knowledge-only variants are explicitly not earned progression.
- `tests/common-work-units-v064.test.js`: explicitly authored native domain phases through received-work renderer, kg processing versus departure seconds/freight kg, no simulation-counter changes or hidden remote phase disclosure.
- `tests/patterns-workspace-ui.test.js` and `tests/planning-blind-play.test.js`: learned planetary research routes to primary native Operations review; no free anatomy/genetics; recursive native prerequisite chain remains authoritative.
- `docs/qa/planetary-entry-v065/`: exact checkpoint provenance and bounded 106-second paid native study→entry→transfer proof. No new whole-campaign claim.

## v0.65 planetary fixed-work precision

`tests/planetary-frontier-work-precision-v065.test.js` maps fixed-anatomy cumulative work validation to the immutable earned 899:03 and 912:34 browser exports. Their independent cumulative sums differ by milligrams at hundreds of billions of work-kg. A scale-aware 1e-10 relative tolerance matches neighboring conservation checks without changing source, tissue, fuel or progress. Tests preserve exact checkpoint hashes and full restore roundtrips, reject meaningful work deficits and nonfinite/negative work, and retain the small-scale absolute tolerance. This is validation only, not assisted progress or a campaign replay.

## v0.65 sector asset cancellation precision

`tests/planetary-sector-asset-precision-v065.test.js` uses immutable earned 991:55 and 1005:28 browser exports. Sector baseline plus inflow minus outflow can lose a few millionths of a unit after millions of units of throughput, particularly near zero balances. Only the asset movement and asset-to-owner comparisons use cumulative-operand scale for their existing 1e-10 relative tolerance; geographic and population proofs remain unchanged. Full native restore and JSON roundtrip preserve every saved ledger. Negative regressions reject real sector creation, owner mismatches, and invalid numbers. No campaign state is rewritten or progressed.

## v0.65 exact amount review (UI-only exception)

`tests/invasion-amount-review-v065.test.js` uses authored in-memory module boundaries, never exported saves or a live campaign. It covers the explicit current-maximum control, retained edited drafts, fractional source, sub-rounding frontage, other fronts’ reservations, target/sector selection, exact confirmation payloads, changed post-review limits, native fuel/access rejection and read-only repeat review. The native amount quotes and validators are unchanged. The new UI helper and affected app/panel paths are mapped in `maintenance.json`; this is a presentation/control exception, not a new earned campaign segment. See `docs/EXACT-AMOUNT-UI-v065.md`. Browser interaction and live integration remain separate checks.

## Connected-sector capture regression (6 November 2026)

The six focused `roundup connected-sector`, `roundup zero-person`, `roundup rejected`, `roundup clamped`, and `roundup connected-fix` tests in `tests/planetary-war.test.js` are authored module scenarios. They cover the same connected held source in preview and debit, local military claim protection, severed-junction exclusion, actual-transfer-only fuel, preserved plain/armored minimum-fuel custody, and visible withdrawal reasons. See `docs/CAPTURE-SCOPE-FIX-2026-11-06.md` for commands, exact immutable export diagnostic provenance and baseline failures. They do not claim earned full-campaign capture completion or browser acceptance. No campaign was reconstructed or imported.

## Sector stock depletion and area-slice precision (6 November 2026)

`tests/planetary-sector-stock-precision-v065.test.js` maps sector material allocation and restore to authored native depletion, numeric cancellation and zero-take-area scenarios. Its optional hash-locked 1392:44 and 1406:41 earned export inputs perform read-only full restore, whole-state equality, JSON roundtrip and native metabolism conservation checks. These inputs must be explicitly supplied with `SECTOR_STOCK_1392` and `SECTOR_STOCK_1406`; omission is reported as skipped acceptance, not earned coverage. The source fixture is authored and does not reconstruct a campaign. See `docs/SECTOR-STOCK-PRECISION-2026-11-06.md` for exact provenance, commands and outcomes. Stock proof scales only by cumulative stock operands. Legacy negative area support requires equal affected holding/receipt pairs, zero baseline and no more than one area-scale floating-point epsilon. Native slicing caps the area portion before subtraction to prevent new negative writes; census, asset and geography proof rules remain otherwise unchanged.

## Near-depleted sector/theater stock reconciliation (6 November 2026)

`tests/planetary-sector-stock-owner-precision-v065.test.js` maps the stock-only aggregate owner proof to an authored native repeated-withdrawal scenario. Independently maintained ordinary sector subtraction and compensated theater subtraction retain a small discrepancy as both deplete; existing result-scale tolerance must not collapse at zero. The proof uses canonical finite initial/withdrawn theater stock as its historical scale, without changing saved quantities or other owner checks. Regressions reject just beyond the computed tolerance and material mismatches, retain strict census/area reconciliation, and optionally restore hash-locked 1492:36 and 1504:10 exports with complete state equality, JSON roundtrip and metabolism conservation. Set `SECTOR_OWNER_1492` and `SECTOR_OWNER_1504`; absent inputs are explicitly skipped, not earned coverage. See `docs/SECTOR-STOCK-OWNER-PRECISION-2026-11-06.md`.

### Terminal sector source rounding (6 November 2026)

`tests/planetary-sector-terminal-source-v065.test.js` covers the fully secured source whose residual kg and residual area occupy different rounded sectors. Authored unit boundaries verify selected source scope and denials. Optional exact 1869:38 / 1874:20 exports verify unchanged native restore and conservation, paid finite processing, and continuation of the existing order without a second setup charge. These are disposable test copies, not live campaign advancement. See `docs/TERMINAL-SECTOR-SOURCE-FIX-2026-11-06.md` for input hashes, commands, baseline reproduction, and the unrelated historical awakening-fixture blocker. Browser acceptance is separate.

The 1878:33 follow-up is mapped to `tests/planetary-terminal-order-outcome-v065.test.js`: five exact unavailable-source traces reject repeated paid setup and stop existing orders without changing processed amounts or material ledgers. The unchanged 1874 input still verifies real executable-source processing. See the same terminal-sector fix report for hashes and commands. These scoped disposable tests are not live browser acceptance.

## v0.66 playtest reliability and planning checkpoint

This batch does not reconstruct or advance the completed earned campaign. New presentation modules and bounded worker scheduling use explicit focused-test mappings in `maintenance.json`:

- `planetary-preflight-v066.test.js` covers separate local budgets, exact selected costs, work/queue/biological gates, combined assault approach/work, terminal setup disclosure and native organ purchase/repair/mode projection equivalence. It reuses `planetary-awakening-authored-v045.js`, an authored owner scenario, and does not claim earned progression.
- `planetary-operations-ui.test.js` covers coarse, known named and regional source scope; paid/developing/mature/operating stages; lazy workflow visibility and links to existing reviews. Its immutable earned pre-promotion input is read only.
- `report-recovery-v066.test.js`, `invasion-review-binding-v066.test.js`, `dom-patch.test.js` and `invasion-drafts-v061.test.js` cover same-world report recovery, exact source/amount binding and retained interactive controls. The existing sector command-receipt scenario remains separately mapped.
- `planetary-finale-clarity-v066.test.js` and affected organization/late-process tests cover phase-first hunt/integration, separate guidance/loss/return/credit and display-only percentage rounding.
- `bounded-advance-worker.test.js` covers no more than eight original quarter-step actions per response, a 160 ms work deadline, checks/yields between native steps, stop results and discarded cancellation. `safe-playtest-benchmark.test.js` validates the new diagnostic runner. Immutable early/late inputs are documented in `SAFE-PLAYTEST-PERFORMANCE.md`; identical outcomes and strict restore are measured separately from wall time. They are disposable diagnostics, not adopted campaign progress or browser throughput claims.

Focused tests and build are not browser acceptance or publication. Current bounded cloud-browser validation is recorded in the batch integration report. Broad historical fixture failures that do not reach the changed behavior remain documented rather than causing a full campaign replay.

### Growth limits follow-up

`planetary-frontier-limits-v066.test.js` supplies pure simultaneous-cap,
source/reserve, biological-age, connection passage-work and transit diagnoses.
The existing authored `planetary-frontier-v050.test.js` now also reaches a real
exhausted native fuel cap, reviews Hold, proves no refund/new extension and
checks conservation and exact restore. The initial 26 focused checks pass; a later maintenance-refill boundary brings this to 27. These map
the new pure helper and the explanatory owner/view/UI additions; no cost,
authorization or auto-hold rule changes. See `GROWTH-LIMITS-v066.md`. This does
not replace browser acceptance or establish earned campaign pacing.

### Refused organ budget follow-up

The focused preflight test now proves that an unaffordable organ purchase keeps
its exact native bill and donor shortfall without spending or changing the
failed-action gate. Selected existing awakening/metabolism owner checks cover
atomic source debits, real work, the protected buffer and replay rejection.
These are authored owner scenarios. See `UNAFFORDABLE-ORGAN-BUDGETS-v066.md` for
exact scope and the distinction between reached donor quotes and unvalidated
later components.

### Regional cleanup and native setup fee

`planetary-regional-cleanup.test.js` covers the explicit source-sized fee,
unchanged bulk rates, no requested-cap splitting discount, finite regional
authorization, native per-step payments/travel/custody, cancellation and strict
scoped restore. `planetary-cleanup-checkpoints.test.js` forks two immutable
SHA-256 verified current browser exports for bounded paid residue microsteps,
named garrison scope and full native roundtrip. No fixture is replaced, no live
campaign is resumed, and no browser or full-campaign pacing is inferred. See
`REGIONAL-CLEANUP-AND-SETUP-2026-11-06.md` for input hashes and actual fee changes.
The regional planner is visible before global defeat, while automatic execution
retains the existing organized-resistance gate.

### Route fuel and arrival follow-up

`planetary-route-preflight-v066.test.js` separates departure burn, carried fuel,
current destination stock and canonical primary/fallback maintenance. The
selected native route test in `planetary-metabolism.test.js` constructs paid
travel, compares the quote to real fuel debits, rejects pre-arrival credit and
checks conservation/restore. Unknown arrival/bill information makes no safe
runway claim. See `ROUTE-SUPPLY-PREFLIGHT-v066.md`. Authored module evidence does
not certify browser layout or earned full-campaign logistics.

### Strict regional progress follow-up

The regional cleanup focused test adds seven actual-state boundaries for local
source emptiness, positive sub-kilogram balances, protected custody, active
capture, exact return times, cargo/loading and garrison departure/return. The
`regional status headline` test in `planetary-invasion-ui.test.js` separately
checks that local emptiness does not become world completion or stop the order.
No auto-stop or new source-authority behavior is introduced.

### Combined checkpoint tooling

`scripts/validate-and-backup-browser-checkpoint.py` and its read-only native
validator map to `tests/validate-and-backup-browser-checkpoint.test.py` (23
offline cases), plus the unchanged `tests/backup-browser-checkpoint.test.py`
(15 cases). Tests use an authored zero-tick constructor snapshot, disposable
local bare remotes and mocked failure boundaries. This covers exact input/native
identity, runtime attribution, one-shot backup, byte verification, separate
cache failure and explicit forensic status. It is tooling coverage, not new
gameplay, earned checkpoint acceptance, a live backup or browser validation.
See `VALIDATED-BROWSER-CHECKPOINTS.md`.


### v0.67 planning, local receipts and bounded waits

The explicit maintenance mappings add the following reusable segments. They
are bounded authored/native-owner tests, not an unplayed earned campaign.

- Artery endpoint preflight: `planetary-artery-preflight.test.js` and the named
  native artery-upgrade test in `planetary-metabolism.test.js` verify costs only
  after real work and biological maturation, both endpoint bills, and strict
  restore/conservation. See `ARTERY-ENDPOINT-PREFLIGHT-v067.md`.
- Neural pairs: `planetary-neural-pairs-v066.test.js`, existing preset tests,
  and `planetary-neural-form-drafts-v066.test.js` cover paid queue inventory,
  one joint budget, biological/work gates and actual rendered editable forms.
  They do not predict unreported active-project future peak demand.
- Starter/force budgets: the authored helper and `evaluate-starter-budgets.mjs`
  preserve actual quote gates and unchanged defaults. No battle outcome or
  whole-chain startup total is inferred. See the starter evaluation report.
- Causal receipts: `planetary-local-receipts.test.js` tests optional bounded
  native outcomes, strict restore, filtering and attribution. The `integrated
  causal`/`integrated starter` cases in `planetary-invasion-ui.test.js` check
  exact selected panels, lazy navigation and native review controls. Selected
  display tests explicitly retain null deferred fields and scoped cleanup.
- Late waits: `late-wait-v066.test.js` and `late-wait-checkpoint-v066.test.js`
  cover paid organ work/age, neural preparation and exact territorial/custody
  operations. The immutable 095c90...fbd3 save is hash checked; a disposable
  branch completes a newly paid native 30-second feint with no territory grant.
  See `LATE-WAIT-TARGETS-v066.md` and its coverage JSON for excluded owners.

Existing shared UI tests contain earlier wording expectations. Eleven unrelated
assertions from the broad invasion UI file reproduce on the previous source
checkpoint 27406ae; those are not claimed passing. New/affected named tests are
run separately. Browser interaction and publication remain separate gates.


### v0.67.1 local decisions and finale waits

- `late-wait-finale-v066.test.js` and its exact-checkpoint companion cover live
  coherence, explicit hunt phases and paid cradle work plus biology. Updated
  owner tests cover recovery after actual support changes without quote/start
  ticks or stale telemetry blockers. The cognition helper remains read-only.
- `planetary-named-preparation-v067.test.js` covers native-site preparation and
  separately priced optional decisions, exact-source capture occupancy and
  ownership/contact/supply privacy. Selected-display comparisons keep deferred
  named-site data null.
- `planetary-operations-navigation-v067.test.js`, clearance-context and knowledge
  navigation tests cover exact custody/returning cargo and returned supply
  evidence. No hidden production inventory or unconditional conquest shortcut.
- `planetary-land-preview-v067.test.js` plus the existing amount-review and
  frontier-limit tests cover exact native access and conditional remaining
  frontage, successful/rejected payments and strict owner restoration. These
  fields are not persisted. Ordinary preflight also tests refused local fuel
  deficits and retained maintenance separately from immediate payment.

Every changed path is explicitly mapped in maintenance.json. These are authored
or explicitly identified immutable-input regressions, not new live campaign
progress. `PLAYTEST-FOLLOWUP-v0671.md` records final aggregate checks, build and
browser limits; slice documents preserve baseline diagnostic failures separately.

### v0.67.1 active-wait Pause presentation

`tests/bounded-wait-pause-paint-v0671.test.js` maps `src/app.js` active-wait Pause
and deferred workspace painting. Its authored control/report fixture executes
the actual app functions and preserves the exact paused condition and native
state. It covers unchanged-report repaint, deferred/coalesced feedback, hidden
page recovery and navigation timing, not native simulation or earned progress.
See `BOUNDED-WAIT-PAUSE-PAINT-v0671.md` for the actual browser failure and the
separate failed/unreached-only acceptance continuation.

## v0.70 exact-source cleanup and paid biological surge

The new cleanup segment is `scripts/cleanup-progression-v070.mjs` with immutable earned `bf66…` Southern Cone and `095c…` Qatar inputs pinned in `docs/qa/cleanup-progression-v070/inputs.json`. It checks source/living-account exhaustion separately from paid capture, processing, garrison and return duties. It records native elapsed separately from compute time and rejects assistance. The original stationary garrison is disclosed rather than erased. Baseline and candidate evidence preserve the exact executed instrument and source manifests; measured completion is not inferred from commands issued.

`tests/planetary-cleanup-v070.test.js` maps named-source access after coarse depletion, paid capture sizing, independent bounded garrison overlap, cancellation ownership and exact save restoration. Earned admission/payment and authored edge cases are labeled separately. `tests/planetary-brood-surge-v070.test.js` maps paid, supplied field-brood age credit, immutable original deadlines, bounded receipt validation, projected age and exact restoration. Existing fuel and strain remain costs. Artery maturation, major organs and travel are outside this new acceleration.

The only new browser cases are `named-source-stage-cancel-save` and `paid-surge-review-result-save` in `scripts/helpers/pacing-browser-cases-v070.mjs`. They use current-native restoration of the exact immutable earned inputs, no resource/time grants, native UI commands, and full saved-state comparisons. The surge case observes a brief real 1× slice and positive earned-age receipts; paired pacing remains the separate native benchmark. Browser acceptance and independent source/screenshot review must be recorded before publication. Old v0.69 cases remain historical and are not repeated.

### Remaining-world to actual first-wave readiness

`scripts/world-tail-v070.mjs` is the earned broader segment, starting from the same immutable 1874:20.75 boundary with identical 34 player commands and 40 controller subactions. The final-source `e38e7dee…` run reaches the same actual native first-wave-ready quote in 518.5 seconds versus 1,178.5 seconds on v0.69. It preserves all 22,030,179 consumed people, zero other deaths, the same tiny native source residues and 20 stationed garrisons. Three native-body supply deliveries remain in transit on the faster branch, which the endpoint explicitly permits. Readiness is not a launch, empty source accounts everywhere, or completed travel.

Source manifests, exact executed policy/instrument, before/after checkpoints and independently reviewed accounting are in `docs/qa/world-tail-v070/`; see `docs/WORLD-TAIL-v070.md`. `tests/world-tail-v070.test.js` and the report verifier read these artifacts without another native simulation. This is distinct from the two-site duties-and-return endpoint and the paid Australian surge comparison. No broad historical 140-minute completion claim is made.

## v0.71 earned departure and plain reviews

`tests/fixtures/departure-earned-v071/scenario.js` defines the reusable `earned-preparation-to-ending-v071` segment on immutable source `095c90b11b28bb51091a09881e7585dc4d33eaf0ef352b255123e3a37d13fbd3`. `scripts/earned-departure-v071.mjs` preserves bounded resumable native quarterstep phases: paid preparation, outward travel/contact, explicit finite capture, physical return, remaining Earth requirements, supported integration and final commitment. The runner refuses resource assistance and retains original executed-source/provenance and exact whole-save restoration. `docs/qa/departure-earned-v071/` contains phase artifacts; a stopped budget is not an endpoint pass.

`tests/voice-reviews-v071.test.js` maps the changed default prose, visible bills/shortfalls, closed calculations, staged foothold status and irreversible capture warning. `tests/transport-disclosure-v071.test.js` maps the closed transport accounting markup, plain body/source labels and accurate final awakening preview. These authored source/native checks do not claim campaign execution.

`scripts/departure-browser-v071.mjs` consumes four immutable earned boundaries, prepared without progress or grants. It checks review/cancel/pay/hold/reload, equipped launch and explicit provision choice, final contact consequence/cancel, and final awakening review/commit/ending/reload. Original screenshots include the returned paid fold's ending history. Trusted automated UI clicks and changes, reviews, cancel and commitment clicks, and disclosure/navigation clicks remain distinct from programmatic saves and native controller command proxies. This is bounded automated acceptance, not a human engagement study. The exact recipe/input/source/build/artifacts and independent pixel review are required by its release verifier; successful prior releases are not repeated.

The final independent pixel review found three narrow review-copy leftovers. `scripts/departure-visual-amendment-v071.mjs` captures only the corrected unpaid nursery review, paid guard-release review and an explicitly authored read-only original-body cost-label rendering. No payment, hunt, ending or native step is repeated. The original four functional cases and 26 images retain source `c320a094…`; `amendment-plan.json`, frozen baseline recipe/source bytes and independent delta review bind the one-file renderer change to the final build. The release composition verifier checks both evidence sets instead of silently relabeling historical images. The original-body local biomass units are kept distinct from planetary kilograms. The current cloud's EPERM Unix-socket capability prevented local Chromium startup; the supported no-deploy Pages manual check is used for the visual-only supplement without modifying either workflow.

### v0.72 completed paid organ-build wait status

`tests/advance-project-completion-v072.test.js` is the reusable focused boundary for `src/advance-until.js`: exact native build identity, paid duration and original-site anatomy/cost ledgers distinguish successful removal from unknown, cancelled, replaced or failed work. Authored negative cases retain decision/warning/loss precedence, bounded time, pause and inert restore. Concurrent matching builds and cross-site same-name completion are covered. Other work families remain conservative rather than inferring completion from disappearance.

The optional paid p10 diagnostic uses the unchanged 449.75 input from paired run 42360488982. Its separate 14-second result has every field outside `advanceUntil` identical to the original 463.75 terminal, which remains an unmodified false-blocked historical result. An exact diagnostic-derived 463.5 penultimate save permits only the changed final quarter-step in browser acceptance. This is not a new campaign or replacement of either original 117.75-second paired interval. Source/input/output hashes, focused checks and the completed quarter-step browser proof are in `docs/ADVANCE-PROJECT-COMPLETION-v072.md`; the changed module's content-to-test mapping is in `maintenance.json`.

## v0.73 author-referenced prose rewrite

This is a narrative/rendering segment, not a new gameplay system or earned campaign. `scripts/prose-inventory-v073.mjs` compares authored text entries with immutable v0.72 source. `scripts/verify-prose-release-v073.mjs` compares every runtime file, accepting only reviewed string/template prose changes while retaining executable AST structure, action identifiers, effects, expressions, placeholders and workflow bytes. `tests/prose-release-v073.test.js` covers accepted copy changes and rejected mechanical, comparison, identifier, placeholder and interpolation changes.

`src/origins.js`, `content.js`, `microbial-origin.js` and `planetary-awakening-content.js` map to opening/anatomy display checks and unchanged native opening costs/restoration. Historical microscopic milestone strings stay immutable because their restore contract checks exact text. `story-content.js` and `narrative-cohesion.js` map to story/UI/contact-custody and character continuity tests. `life-story-content.js`, `living-earth-story-content.js` and `earth-pressure-story-content.js` map to their focused scene/content tests. `causal-body-narrative.js`, `neural-trace-narrative.js` and `epilogue.js` map to the causal-body, neural custody/scope and ending/archive tests. Existing unrelated fixture failures are compared against pinned baseline prose and recorded separately, never called passing coverage.

The reusable `scripts/prose-browser-v073.mjs` segment renders authored early/late character, world, pressure, relationship and ending samples at desktop and mobile widths. It uses production prose resolvers/renderers, zero native elapsed time, no payments, no simulation advances and no claims of earned eligibility or attained endings. Its exact source, build, recipe, input, text and screenshot hashes accompany the release evidence. Prior campaign acceptance is not replayed or relabeled as v0.73 playthrough evidence.

## v0.77 narrative replacement and archival migration

`tests/news-revamp-v077.test.js` uses reusable authored boundaries in `tests/helpers/news-v077-projections.js`. Each new chain is projected through both endings with distinct dated receipts; counterexamples remove or corrupt outcome, anatomy, exact site/operation or food-receipt links. Related checks cover a shared two-publication source budget, one standalone and one opening per receipt, opening priority, recurring-background system spacing and no fresh legacy articles. These are bounded presentation-owner projections, not an earned campaign or native pacing run.

`tests/fixtures/news-v077/legacy-history.json` (SHA-256 `4afad668ea9f92fe6927059a32efbe93660d32e86390c9c45c16ca1bca9578e5`) freezes three accepted v0.76 browser-input histories (one standalone and both chain branches). They were validated with the pre-revamp restore implementation at source `f5869f07`, including legacy maximum standalone cursors, topic cursor 1400 and arc cursor 83. New selection must retain these exact dated texts, evidence and read state while using only replacement content. Fixture provenance is authored, not earned. Existing archive and source catalogs remain immutable; browser rendering and full-native adapter coverage are separate checks, not inferred from these projections.

Focused command: `timeout 45s node --test tests/news-revamp-v077.test.js`. No full historical suite or fresh campaign is needed.

The same v0.77 focused module test also checks native reporting adapters: planetary report recipients share one report ID; response-network copies share the original observation with direct reports (legacy source-less records fall back to their own ID); and cumulative verified reviews keep one actor/site identity despite refreshed observation dates. Bounded repeated publications prove these aliases cannot mint extra standalone stories or thread openings/continuations. Native owner snapshots remain unchanged. Distinct actors/sites remain separate, and exact legacy archive migration is rerun alongside these checks.

The final worldline replacement has 12 world baselines and 12 event-gated reactions. Each reaction is reached through its real news adapter from an explicitly authored owner boundary, not by manually constructing publication evidence. Food deployment uses witnessed digestion receipts and the native preparation/completion functions with authored access/payment callbacks; war reactions use the native event recorder. This verifies integration contracts, not earned gameplay or resource costs. Negative cases cover invalid/missing events, wrong anatomy, dead publishers, ocean-event versus land-publisher geography, exact granary versus same-theater metropolis, and strict saved-proof restoration. Related-worldline UI checks exclude unpublished accounts and unrelated generic topics. Third-command food reports reject both earlier institutions in selection and restore.

The additional 31-entry geopolitical catalog is mapped to the same bounded runtime suite. Its current 12 event reactions each reach publication through native adapters, including independently witnessed processing for consumption and secured-area/custody war-event boundaries. Wrong publisher/event regions, capabilities, outcomes and dead reporters are rejected. A capture cannot produce a consumption report or a false chain resolution; consumption carries its own processing receipt. The no-evidence sweep publishes exactly all eligible world baselines across both catalogs, with recurring-system spacing, and no event reactions. The adapter boundaries are authored and remain separate from content review and earned gameplay evidence.

## v0.78 prose revision boundaries

No campaign mechanic changes. `tests/prose-v078.test.js` maps the 18 revised creature passages and 12 revised geopolitical articles to stable identities and unchanged gate metadata. The current-catalog `tests/creature-horror-v077.test.js` exercises all 60 creature variants through finite authored native-owner projections. `tests/news-revamp-v077.test.js` exercises native geopolitical adapters, wrong/missing evidence, shared source budgets and exact restore of all twelve replaced v0.77 articles, including rejection of altered archived text and suppression of editorial reprints.

`scripts/prose-browser-v078.mjs` is a bounded cloud-only authored renderer smoke: six creature condition samples and a three-article current/retired journal at 1440px and 390px. It checks exact text, source disclosure, no horizontal overflow, read-state restoration, close/reopen, Escape and focus return. It uses built modules and styles in an isolated shell. It is not whole-app acceptance, an earned checkpoint, elapsed gameplay, or the source-locked production release gate.
