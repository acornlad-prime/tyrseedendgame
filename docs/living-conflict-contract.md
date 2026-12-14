# Objective conflict, witnessed adaptation, and finite ruins

Status: contract for the isolated A5/B6/B10 module; shared-owner integration is not yet claimed.

## Authority and conservation

- `livingConflict` owns objective bindings, dated capability observations, funded adaptation preparation, severed connection records, and prospective retained material lots. It owns no soldiers, civilian population, organ inventory, damage routine, or competing field-supply account.
- Forces reserve and move real groups, debit native support, apply each casualty once, and return actual survivors with unused supplies. An objective cannot complete merely because its label was selected.
- A ruin lot is a new *location* of already paid material removed in one authoritative transaction. At the transaction: `removed = retained + irreversible`; the caller adds **only irreversible** to its loss sink. The retained lot is included in material holdings. A later recovery transfers from that lot to a permitted local reserve, never credits gathered or creates a historical refund. Reconstruction consumes retained capital plus a new repair cost through the native construction owner. Civilian records never become salvage.
- Old saves initialize with no ruin lots, observations or invented lost holdings. Cumulative `stats.lost`, historical casualty totals, default organ prices, and unknown past events never seed salvage.
- Claims survive loss. Access requires the actual local controller and civic/infrastructure permissions; military occupation does not erase third-party claims. Recovery never changes consent, trust, civic powers, past atrocities or promises.
- Failed objectives end their exact commitment and release survivors using the native owner. Their real partial departures and losses persist; a new funded attempt may use surviving formations.

## Exact native hooks required

### Operation ownership

The module exports `livingConflictOperationReason(s, spec, api)` and `livingConflictResolveOperation(s, op, api)`.

1. Add native operation kinds `sever` and `organ` to launch/restore validation. Both follow ordinary supplied travel, combat and loss rules, including knowledge, support source, attention, opposition, retreat and sovereign authority. Never map either to generic capture.
2. The launch spec carries `livingObjectiveId`. The module inserts its prospective objective record before native preflight/launch. Save that exact ID on the native operation, or resolve it from the module's unique `operationId` binding after launch; module restore verifies the binding. At launch invoke the objective guard before accepting these two kinds.
3. Before native `capture`, ask `livingConflictResolveOperation`. For a recognized sever/organ objective it returns `{handled:true, ok, message}`; native `conclude` uses `won` only when `ok`, otherwise ordinary `withdrawn`. It must not run capture or deal another combat pulse. Revalidate the exact target immediately before resolution. Native operation outcomes remain the only owner of force returns and supply.
4. Before each active objective's travel/combat step, use `livingConflictOperationReason` to stop invalidated exact targets, revoked access, changed anatomy and vanished native departure jobs. Completed underlying evacuations/withdrawals count as completion, not target disappearance.
5. Corridor and evacuation protection use ordinary `defend`; settlement reclamation uses ordinary `secure` with an actual prior claim and all existing occupation/authority restrictions. The wrapper observes native completion. Covered withdrawal launches the existing `strategic-withdrawal` command and owns no parallel force reservation or movement.
6. For exact-organ objectives inject `livingConflictOrganReason(s, targetSpec)` and `livingConflictRemoveOrgan(s, targetSpec)`. The target is one operating non-core paid organ with the exact opening count/capital array. The native owner checks supporting residents, incorporated lives, shared claims, pending work and source-casualty capacity before any mutation. At success it removes once, settles dependent work, partitions its exact capital once and returns `{ok:true, removedCapital}`. No wrapper changes a census, cohort or loss ledger.

### Actual severed connections

`livingConflictConnectionReason(s, fromId, toId)` reports a live severance of a reciprocal, nonmarine neighbor link; it never edits atlas geography. Integrate it into the native route traversal, edge capacity, group and anatomy departure validators, settlement/convoy transfer validators, regional-development path validity, and freight shipment preflight/throughput. An alternate uncut route remains usable. In-flight people retain their native owner's position and outcome.

A paid `life-conflict-repair` job restores only its named cut after actual local work time, surviving command and civic permissions. It does not restore anatomy, population or a treaty. The cut keeps its attack and repair record.

### Prospective material loss

`partitionLivingConflictLoss(s, {siteId, ownerId, sourceKind, sourceId, amount, recoverableFraction, organId?, organCosts?})` returns `{retained, irreversible, ruinId}`. Native callers remove the source in the same synchronous transaction and add only `irreversible` to their existing loss sink. The module assigns unique monotonic loss IDs; duplicate native source IDs are rejected. A source ID must identify one removal, not just a site or reusable group.

Initial integration: `engine.loseBranch` partitions **only** its own removed loose stock, exact paid organ capital, and paid infrastructure after any authorized refund. Never include separately owned projects, groups, profiles, escrows or departed cargo in that envelope. Partition them separately only when their actual owner is audited. Group casualties may remain irrecoverable initially. For deliberate organ removal use the exact organ-owner hook above. Do not wrap the aggregate historical loss counter or call after cleanup has erased the source.

`livingConflictHeld(s)` is current retained material, not income. A local salvage job moves a finite lot into an authorized local reserve in installments, spends fresh processing cost and marks the lot depleted at zero. Restoration uses the same finite lot, so salvage and restoration cannot spend it twice. Unsalvaged remainder persists through captures and save/reload.

### Lifecycle

Initialize with `createLivingConflict(s)`. Run `livingConflictTick` after native force, departure, human-agenda and strategic resolution. Route `life-conflict-*` through `livingConflictAction`. Add `livingConflictView` to the compact Operations/places presentation. Restore via `restoreLivingConflict(raw,s,api)` after native forces/departures/anatomy and validate exact cross-links.

Adaptive human work only consumes dated actor-local observations created when `humanAgendaObserver` confirms an actual current witnessing route. Operating counts respect dormancy. No known-site list by itself reveals hidden organs. Preparing plans debit that institution's existing treasury, and any subsequent native institution asset or force operation pays its normal separate cost. Capacity and military strategy are derived from these paid plans and witnessed capabilities, never from hidden player inventories.

## Verification required before integrated completion

- Launch/abort/retreat retain one real group/supply owner; low supply cannot complete an objective.
- Organ and connection objectives have distinct native consequences and never silently capture territory.
- Repeated/reloaded loss cannot seed a second lot; migration seeds none; retained + spent/recovered + irreversible equals opening removed capital.
- Ownership change, protected residents, revoked civic rights and stale targets fail before mutation.
- Surviving civilians, departed cargo and actual withdrawal arrivals persist after failure.
- Human plans cannot observe an unknown or veiled capability, create groups, reuse an observation as unlimited free preparation, or spend unaffordable treasury.

## Implemented interface details (first module checkpoint)

The isolated module now supplies all functions described above plus:

- `livingConflictLossQuote(s, p)` is the **pure** mandatory loss preflight. Check its `ok` before mutating a source. A valid synchronous `partitionLivingConflictLoss` commits one lot; duplicate source IDs throw before mutation. Table capacity or missing legacy initialization safely yields zero retention, never material creation. Do not mutate source or dependent population between quoting and committing except as part of the same already validated owner transaction.
- Objective shape includes `id, kind, actorId, sourceId, targetId, connectionId, organId, organCosts, departure, groupIds, targetGroupIds, support, targetSupport, withdrawAt, operationIds, nativeJobId`. IDs in this module and its lot/work/observation/plan records share a monotonically increasing serial.
- `sourceId` is the actual support location. `targetId` is the hostile target for `organ`, `sever` and `reclaim`. For `corridor` and `evacuation`, these are the two endpoints; evacuation defends its native departure source. `connectionId` names the **other endpoint of the target's connection**, never an inferred remote location. `departure` is exactly `{system:'human'|'institution'|'incorporation', id}` and resolves the real native job.
- `livingConflictObjectiveReason(s, objective)` is **mandatory** for sever/organ at quote, launch, active validation and resolution. Wire existing Human/Story/Civic/Planetary safeguards here with destructive intent normalized to an exact-site `contest` check where required. Do not recursively call the module through this guard.
- The exact organ-removal proposal passes `targetId, organId, organCosts` (the complete opening paid-capital array), with `organCapital = organCosts.at(-1)`. Native code must validate the full array and operating count again, refuse supported resident tissue, then remove that single last installed paid organ. Return `{ok:true, removedCapital, ruinId?}`. The module does not invent a population receipt or perform another casualty operation.
- Restoration callbacks are `livingConflictRestoreReason(s, spec)` and `livingConflictRestoreOrgan(s, spec)`. Spec is the original ruin record plus `amount` (its assigned retained capital), `makeup` (original paid capital minus retained amount), and, at completion, `workId`. The callback atomically debits exactly `makeup` from the actual local reserve and installs exactly one native organ with `organCapital`; return `{ok:true, restoredCapital:organCapital}`. The separate processing fee is already paid by the module. On callback refusal, no source amount is consumed. Restoration is unavailable without these native callbacks.
- `livingConflictHumanStrategy(s, actorId, baseStrategy)` augments a qualifying future native force budget using completed paid local observation-based preparation. Apply it to the existing combined strategy, not as a replacement for its prior target/evidence/authority checks. It does not recruit, release a standing guard, or launch a strike itself.
- `livingConflictRepairHuman(s, actorId, cutId)` spends the existing civic treasury and independent local industrial capacity to repair a road whose **both actual endpoints** retain that civic owner. The tick can choose this locally; it never creates troops or player authority.
- The action/view keys are `life-conflict-{corridor,evacuation,sever,reclaim,organ,withdrawal,salvage,restore,repair,cancel}`. Salvage/restore/repair take the exact lot/cut `id`; cancellation takes an active objective/work `id`. Salvage optionally takes a finite `amount`. Withdrawal keeps all original native payload and explicit confirmation requirements.
- A legacy26 save should advance to27 with `restoreLivingConflict(undefined,s,api,true)`, recording only the current initialization time. A27 save must contain this record. The current shared native26 includes the earlier25 migration and must remain accepted.

### Exercised, integrated, and open

25 focused module/native-boundary checks pass with an external120-second limit. Actual native defend/corridor, existing strategic withdrawal and independently funded civic asset owners are exercised. New sever/organ kinds, engine route readers, native branch/organ loss wiring, global held-material display, save27 integration and UI are **not integrated or publicly exercised in this isolated checkpoint**. Exact new-kind adapters in tests are deliberately identified as boundary fixtures.

Human organ strikes and redirection of an already standing human guard remain outside this initial module adapter. Existing adaptation preparation does fund real services/departures, changes future native force budgets, and enables paid human road repair. Do not describe those narrower results as completed human offensive adaptation.

## Follow-on: constrained human strikes and information-safe view

The human offensive launch adapter is now implemented. It does **not** redirect a standing guard.

1. `observeLivingConflict` records `targets` only for an actually witnessed operating exterior feeder, collector, shell, conduit, or mobile nursery. Cortex, heart and other internal anatomy are not attack targets. `targets[].organCosts` is an opaque source-identity signature for native transaction validation, not knowledge exposed in the faction/user UI. A connection observation includes `{toId,witnessId}` only when actual civic witnesses can observe **both** endpoints; the same atlas alone is insufficient.
2. Paid `strike`/`interdict` preparation requires the institution's real harmful-event evidence, a currently hostile relationship, an observed alien-held target, and independent local industry. Preparation costs35/40 and takes90 operating seconds. This does not buy a soldier or field supply.
3. `livingConflictHumanLaunchQuote(s, planId, api)` is pure. It uses `groupsAvailable` and requires actual ready combat formations at the real support source. `livingConflictLaunchHuman(s, planId, api)` calls the ordinary native `validateOperation`/`launchOperation`. Actual support is separately paid by the native force owner. Player actions cannot invoke it for another actor.
4. `objective.adaptationId` binds the exact paid human plan, `plan.resultId` binds the objective, and `objective.operationIds` bind native forces. Restore validates all three links and the immutable observation signature. Each paid plan may launch only one native objective. Failed operations retain their real survivors and unused carried supply.
5. If all relevant groups belong to a standing guard, the plan stays `ready` with an explicit waiting reason. No group assignment, location or support is changed. A separately authorized native standing-guard redirection hook remains open; this module does not invent one.
6. Required narrow termination callback: `livingConflictWithdrawOperation(s, operationId, objectiveId, reason)`. This is a native **mutating** termination operation with pure validation first. Verify that the active non-player native operation is listed in that active objective, has the same actor/support/target and retains that binding; then use native `conclude(...,'withdrawn',...)` exactly once. Return `{ok:true}` only once the operation is no longer active. Rejection must leave state unchanged. It cannot release any unrelated standing guard. Quotes only check that this callback exists and never invoke it. This preserves one return/supply/casualty owner when a human target becomes invalid after launch.

### UI projection contract

Consume `livingConflictView(s, api, draft)`; do not build UI directly from private `s.livingConflict.plans` or `observations`.

- `options`: six objective definitions and their current native quote (`ok`, `message/reason`, exact support and attention for force-backed orders). Use normal selected native groups; corridor needs separate actual groups at both endpoints. Native withdrawal keeps its current manifest and explicit confirmation flow.
- `objectives`: player-issued orders include native progress, support remaining, actual surviving group count, goal and cancellation reason. A hostile objective appears only when the native operation is physically witnessed or explicitly projected by `livingConflictOperationVisible(s, nativeOperation) === true`. Even then its source, support, private anatomical signature and group identities are redacted; progress and survivor counts may be `null`.
- `ruins`: player's located finite claims have remaining/recovered/restored material and `salvage`/`restore` quotes. Foreign material is omitted unless explicitly disclosed. `livingConflictHeld(s, ownerId='player')` counts that claimant only; passing `null` is reserved for all-actor conservation checks, not the player's budget.
- `work`: player's processing fee, remaining material, replacement requirement, actual progress and cancellation state are safe to show. Human work needs explicit disclosure and reveals only a public summary.
- `cuts`: current condition requires present observation of both endpoints or exact disclosure. A player's old cut outside that observation remains `status:'unconfirmed', reportedStatus:'severed', current:false` without leaking an unseen repair. Keep that uncertainty in copy; do not render it as a current blockage.
- `plans` and `observations` are empty by default, even if every site is discovered. An optional `livingConflictHumanDisclosure(s,{family,id,actorId,siteId}) === true` may expose an exact public summary for `plan`, `observation`, `work`, `cut` or `ruin`. Public plan summaries still omit treasury values, paid amounts, private reports and target signatures. Never grant this callback merely because a location was once mapped.
- `retainedMaterial` is current player-claimed ruin stock, separate from spendable local reserves. Recovering it is a transfer, not gathered income or a retrospective loss refund.

The focused module set now includes31 checks, including paid human launch with real recruited native bodies, standing-guard blocking, unknown internal-target rejection, two-endpoint connection observation, source-authoritative withdrawal and view privacy. New-kind engine integration and release/browser acceptance remain the native integrator's subsequent gates.

## Compact UI and target-observation follow-on

`src/living-conflict-ui.js` exports pure `conflictRecoveryPanel(state, view, helpers={})` (Operations) and `conflictRuinsPanel(state, view, helpers={})` (selected Territory). They consume `view.livingConflict` only, plus the existing projected `view.strategicOperations.withdrawals` for exact native withdrawal manifests/costs; the only state field read is `selectedSite`. `helpers.siteId` / `allSites` can scope the ruins panel. They never call an action or quote during rendering. Existing native withdrawal selection remains its owner; the new panel commits that same reviewed manifest with the covered-withdrawal action.

The native conflict view now includes `picker.sources/targets/groups/organs/connections/departures`: names and exact payload identifiers, direct available player groups, currently witnessed anatomy/links, and known funded departures. `livingConflictTargetVisible(s,target)` may affirm current Mind observation; without it, current physical player presence is required before revealing or quoting hostile anatomy. Discovery alone is insufficient. `livingConflictDepartureVisible(s,{system,id})` may disclose one exact real departure; private human departure planning stays hidden by default. Institution/incorporation projects at directly controlled player sources are known. There is no human budget or hidden anatomy signature in picker rows. An absent eligible player organ target hides that form; it does not bypass sibling peace or invent paid civic organs. Actual paid human exterior-organ attacks remain executable.

App click contract:
1. On `[data-conflict-preview]`, call exported `parseConflictPreview(button)` once; it returns `{kind,payload}` or `null` for malformed input. Call native `livingConflictNativeQuote(state,kind,payload)` on this deliberate click only.
2. Store `{kind,payload,result,time:state.elapsed}` as ephemeral `helpers.conflictPreview`; optionally retain `helpers.conflictDraft[kind]=payload`. Do not serialize UI draft into game state.
3. Render. A successful exact quote alone creates its confirmation button. That button carries `data-action="life-conflict-KIND"` and `data-life-payload` containing precisely the reviewed payload. Changed drafts do not silently change an existing quoted confirmation. Normal `act` revalidates authority/resources on confirmation. `[data-conflict-preview-dismiss]` clears preview.
4. Recovery and cancellation use current native view quotes and the same normal `data-action`/`data-life-payload` dispatch. Disabled buttons display native reasons; a stale/unconfirmed connection has no repair button. Foreign observed operations have no player cancellation control.

Existing narrative `life-conflict-hear/parley/...` actions are left to their existing evolution-conflict owner: the new action handler now accepts only its explicit six objectives plus salvage/restore/repair/cancel and returns `null` for all other names.

Validation: 38/38 bounded module/UI checks passed with `timeout 120s node --test tests/living-conflict.test.js tests/living-conflict-ui.test.js`. UI checks verify no private state reads/render probes, exact quoted confirmation payloads, escaped names, foreign operation redaction, finite recovery costs/reasons, and safe deliberate-preview parsing. No browser or full historical suite was run.

## Native-authorized standing-guard reassignment

This follow-on closes the earlier standing-guard adapter gap without granting blanket release authority. The normal launch path first uses existing available formations. Only when none are available may the internal human adapter consider its exact actor's own local `defend/holding` operation at `sourceId === targetId === plan.sourceId`. A bound conflict objective is never eligible. Player payloads cannot select or invoke this release.

Required native callbacks:
- `livingConflictStandingGuardReason(s, proposal)` is pure. `proposal` is exactly `{planId, actorId, sourceId, targetId, operationId, groupIds}`. Check the saved paid `strike`/`interdict` plan is `ready`, `progress === duration`, `resultId === null`, `endedAt === null`, and its actor/source/site match. Its observation/evidence IDs already identify actual knowledge. Check the exact operation and all surviving local group bindings, reservations, existing named protection/escort commitments, source threats and any ongoing civilian departure that still needs that guard. Return an actionable reason or empty string.
- `livingConflictReleaseStandingGuard(s, proposal)` repeats those guards then uses the force owner's existing `conclude(...,'withdrawn',...)` with its no-victory-credit/negotiated mode. It must not increment assaults-survived, defeat or conquest records. Existing support returns only to the actual surviving groups by ordinary rules. No new groups, treasury refund, population transaction or movement is permitted. Rejection is mutation-free. A valid preflight must commit synchronously without changing its acceptance.

`livingConflictHumanLaunchQuote` simulates the exact release plus complete next objective launch on a private copy before returning `{...quote, redeployment:proposal}`. If the future attack lacks supply, permission, a surviving target or an actual route, the original guard remains untouched. The real launcher repeats the pure guard and releases/launches synchronously only after that complete successful trial. The same formations pay separately for their new operation's support. If the callbacks are absent, the earlier explicit blocked/preparing behavior remains, rather than silently moving a guard.

No persistent schema is added: the old guard ends in its existing force record; the new objective and paid plan retain their existing links. 40/40 bounded module/UI tests pass, including pure guard-reassignment previews, unchanged guards when the next attack is unaffordable/protected, unchanged body capital, conserved carried unused supply and one separate new support debit. Those callback tests are clearly labeled boundary fixtures; real native conclude/reservation/threat integration remains the shared force owner's proof.
