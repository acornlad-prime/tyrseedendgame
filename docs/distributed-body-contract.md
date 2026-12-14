# Distributed body integration contract

Scope: A3/B1/B2/B3. Module owns processing-arrangement capital, bounded local standing instructions and sleep/wake status. Installed organs, paid organ capital, terrain space/support, native source stocks, resident census, human reserves, political rights and existing lifeBody arrangements retain their original owners. There is no extra food bank, organ inventory or resident population.

## Native operating reads

- `distributedBodyOperatingCount(state, siteOrId, organId)` returns installed minus sleeping count. Waking organs remain sleeping until their funded work completes.
- `distributedBodyMaintenanceCount(...)` returns awake plus 15% sleeping count. Multiply by authored organ energy in the native maintenance calculation. Ordinary core, mobile-body, structure, arrangement and resident maintenance remain.
- `distributedBodyOperationalSite(state, siteOrId)` returns a shallow site view with operational organ counts. It is not a physical inventory, and must never replace the saved site or be used for capital, space, costs, salving or removal.
- `distributedBodyEffects(state, siteOrId)` returns `{ gatherMultiplier, maintenance }`. Multiply ONLY rooted organic feeding capacity by this multiplier, before adding mobile capacity. Its weighted appetite factor already accounts for matching installed organs. Add its maintenance exactly once before allocating services. Continue to bound output by original finite feedstock and power; debit and provenance remain native.
- `distributedBodyWorkOrder(state, siteOrId, nativeOrder)` returns an independent local priority list. The opt-in care instinct puts existing agreements and gathering ahead of new work. Mandatory resident services must retain their existing earlier allocation.
- Native fuel demand/supply, harvest, regeneration, attention, transport, armor, operational prerequisites and specialist effects must use operating counts. Physical space/support/costs/capital and learned discoveries must continue to use installed counts. A sleeping cortex does not erase learned knowledge but cannot operate a new research or support task.

## Explicit audited sleep support

`api.distributedBodySleepReason(state, site, organId, amount)` is REQUIRED before sleeping. Return a reason for an organ whose operational consumers have not been audited. An initially narrow explicit allowlist is preferable to silently dormant tissue still functioning in a subsystem. Hearts, stellar hearts and ark anatomy are rejected by the module regardless, keeping continuity/fleet ownership intact.

`api.distributedBodyImpact(state, {siteId, organId, amount})` is REQUIRED and returns `{before, after, reason?}`. `before` and `after` are native site-rate snapshots with finite `maintenanceFactor` and `service`. Use `distributedBodySleepCandidate` for a shallow, non-mutating hypothetical status and run the ordinary forecast only for this explicit command preview. Never call the forecast from an effect helper, and do not eagerly preview every organ during ordinary rendering. A worsening maintenance or service fraction blocks shutdown. Additional support checks can use `api.distributedBodySupportReason(state, site, proposal, impact)`.

The impact may also return explicit `serviceRequired:false` only when the real native obligation demand is zero. This avoids treating the native spare-energy service fraction as an unmade promise. Omission remains conservative; `true` enforces the service comparison. Existing explicit resident/cognition/connection guards still apply either way.

The module separately protects last cognition needed by living/incoming Incorporated residents and Minds, last inhabited nursery/canopy, and last promised service connections. The message gives real alternatives: physically evacuate/transfer residents, cancel their prospective arrival, provide support, finish the named service or explicitly withdraw the applicable promise through its original owner. Sleeping does not confer immortality or silently abandon anyone.

`distributedBodyOrganBusy(state, siteId, organId)` guards conflicting removal, reabsorption, packing and molting. Wake first before removing dormant units, so no count-only sleep marker can attach itself to newly built replacement tissue. Native whole-body loss is still lawful; module tick removes lost status and loses its own committed capital once. Explicit native audits must also stop active work from using newly dormant prerequisites.

## Actions and native work allocation

Recognized `distributedBodyAction` and pure `distributedBodyPreflight` actions:

- `body-sleep`: `{siteId, organId, amount=1}`. Pays immediate shutdown work, 4% of authored organ cost rounded up, minimum one, per unit. Installed organs/capital are untouched. Shutdown expense is immediately recorded as consumed (`stats.spent` and `stats.lost`).
- `body-wake`: same payload. Reserves 18% authored cost rounded up, minimum two, per unit. Duration is 75% authored construction duration rounded up, plus three seconds per unit. Requires one attention and local energy. Supplies no readiness early.
- `body-appetite`: `{siteId, profileId}`. Paid, timed processing reconfiguration over actual awake organs. Four authored profiles include the neutral generalist. Old profile benefits stop while changing; old profile capital retires once a replacement completes. No physical feeding organs are added.
- `body-appetite-renew`: `{siteId}` binds an existing paid arrangement to the current explicit local permission after review.
- `body-work-cancel`: `{id}` returns only unspent work to its original still-commanded local reserve. Sleep persists after cancelled waking.
- `body-instinct`: `{siteId, kind, organId, enabled, reserve, sleepBelow, wakeAbove, budget, maxRuns, allowanceMode?, windowSeconds?}`. Care uses `organId:null`; seasonal names a feeding organ; vigilance names armor. Wake threshold must exceed sleep threshold. Explicit reconfiguration starts the displayed fresh allowance while retaining cumulative spending/actions.
- `body-instinct-disable`: `{siteId}`. Stops future automatic choices; already funded work retains its separate cancellation control.

`distributedBodyWork(state)` exposes building jobs with `{id,siteId,energy,attention,duration,progress}`. Allocate these in native attention/work buckets, checking `distributedBodyWorkReason`. Return `forecast.distributedBodyRates[id]={rate,reason}`. Invoke `distributedBodyTick(state, forecast, dt, api)` exactly once per native step. Rate is bounded 0–1. Missing allocation never progresses work.

Tick consumes no additional biomass: start owns the exact material debit; native forecast owns ongoing energy/fuel/service payment. Completed wake work becomes consumed expense. Completed tuning is module-held capital. Cancellation distinguishes returned unspent material from consumed work. `distributedBodyHeldMaterial` includes installed profiles and building jobs for the existing physical accounting owner.

`distributedBodyMaterial(state)` splits that sum into `{capital,work}`. Capital is completed processing construction. Work is the full reserved escrow of unfinished waking/tuning, held until completion or cancellation; progress determines cancellation consumption but does not create additional mass. Native physical accounting should place these in its separate construction and work categories.

Call `distributedBodyLoseSite(state, siteId)` from the exact native destruction/branch-loss owner, even when the loss ends the game and stops ticking. It atomically and idempotently loses this module's paid profiles/jobs, removes its sleep status and disables old local instincts. It never touches original organ capital or counts, people, services or foreign resources. Tick also performs this cleanup as a fallback for destroyed supporting bodies. It returns the module-held material lost, allowing existing outcome reporting without double-debiting it.

## Instinct authority and observation

`distributedBodyInstinctPlan(state, site, api, forecast)` is pure and returns a previewed action/cost/reason or a precise block. Tick makes at most one choice per body per five simulated seconds, never a catch-up burst. Actions are revalidated. The higher of current local reserve and configured floor is protected. Budget and count are hard limits; a daughter transfer, civic permission withdrawal, absent awake local cognition or pending direct decision stops delegation. No policy creates an army, spends civic money, moves humans or changes political terms.

### One-off and explicitly recurring allowances

- Omitted `allowanceMode` means `once`. Omitted `windowSeconds` means `0`. A one-off allowance never renews automatically. Existing payloads and version-one saved instructions retain this behavior and their exact remaining allowance.
- `allowanceMode:'recurring'` requires an explicit integer `windowSeconds` from 60 to 86,400 simulated seconds. UI should say ordinary simulation minutes/hours or seconds, never imply wall-clock work while the game is closed. The suggested initial interval is 300 seconds, but selecting it does not itself authorize recurrence.
- `budget` and `maxRuns` apply to each window. `windowSpent`/`windowRuns` enforce them. `runs`/`spent` retain cumulative local totals across automatic renewal and explicit changes to the instruction. `renewals` retains the cumulative number of elapsed authorized windows; `windowStartedAt` anchors the current one.
- An expired window discards unused permission and opens only one current allowance. Skipped windows do not accumulate budgets or replay commands. One bounded history entry summarizes multiple elapsed windows. Existing paid work continues under its original ownership and cannot be duplicated by renewal.
- Renewal changes no site stock, organ, force, civic treasury, work cost or income statistic. Every resulting native action still pays real local material, obeys the higher current reserve floor, rechecks authority and passes support guards. A blocked/disabled instruction does no automatic work. After restoration or resumption, a pure preview can show the current window without mutating state.
- `distributedBodyAllowance(state, siteOrInstinct)` returns a pure view: `{mode,windowSeconds,windowStartedAt,windowRuns,windowSpent,renewals,nextRenewalAt,remainingRuns,remainingBudget,cumulativeRuns,cumulativeSpent}`. `nextRenewalAt` is null for one-off instructions.
- `distributedBodyView().instinct.allowance` contains that same view. Display current-window spending/actions separately from lifetime totals. The view also provides `allowanceModes` with readable labels/descriptions and `windowLimits:{minimum:60,maximum:86400,default:300}`.
- When adding UI form parsing, treat `allowanceMode` as a string alongside `kind` and `organId`; `windowSeconds` is numeric. A recurring confirmation must explicitly describe the recurring amount/action limits and interval, not reuse the one-off wording.

Vigilance needs `api.distributedBodyThreat(state, site, forecast) === true`, based solely on actually observed local threats. Missing evidence means no automatic waking; hidden actor plans must not be exposed. Even a known threat triggers only paid timed waking, never instant armor. Care has 0.25 energy/s continuing overhead when its local awake nerve chamber can run it; the same overhead applies to enabled functioning seasonal/vigilance instincts.

## Save and display

Add `createDistributedBody()` to new native games. Native restore calls `restoreDistributedBody(raw,state)` after original anatomy/owners exist. Missing legacy state creates empty neutral records; it grants no completed new work. New schema should require this property, instead of treating its omission as legacy forever. Restore strictly validates bounded collections, authored cost/time/energy, actual sleep counts, statuses, timestamps and standing limits.

Module schema two adds explicit allowance windows. Restoring schema one preserves every old instruction field and all old history, sets `allowanceMode:'once'`, `windowSeconds:0`, `windowStartedAt:0`, `windowRuns:runs`, `windowSpent:spent`, and `renewals:0`. It never opts an old instruction into recurring spending, refunds a prior action, or starts a new budget window. Native engine schema does not need to change solely for this nested migration.

Native restore may pass a third `api` argument with `distributedBodyRestoreReason(state,site,organId)` to reject sleep records outside its explicitly audited operational allowlist. This hook should check supported implementation scope, not current player authority; a legitimate command transfer can leave sleeping tissue under another owner.

`distributedBodyView(state, api, forecast)` provides roles, installed/awake/sleeping organ rows, costs, appetites, selected instinct, jobs, history and rules. Sleep rows intentionally say `previewRequired:true`: explicit selection should request the pure preflight and show its result. `api.previewInstinct:true` opts into an explicit current instinct preview; ordinary renders must not recursively forecast decisions. Roles are descriptive derivations from actual installed anatomy and existing paid lifeBody layouts, not selectable free classes.

Follow-up validation: thirty-three focused module tests passed, including recurring spending/action bounds, real waking costs, pure previews, no skipped-window accumulation, reserve/authority protection, exact one-off migration and retained cumulative history. The follow-up changes only this module, its authored labels, its focused tests and this contract. Recurring UI controls are a separate handoff; no full test suite or browser run is claimed.
