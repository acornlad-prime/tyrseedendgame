# Dated information and one continuing mind

Scope: B4/B12, with the existing B1 standing-instinct owner. This is a module
foundation. Native hooks, replacement UI projections, earned-route acceptance
and publication are separate gates. The player remains the original protagonist.

## Ownership

- `sites`, organ counts/capital, body health, native routes and upkeep remain the
  physical body owner. This module never changes or duplicates them.
- `distributedBody` owns actual policies, paid waking work, sleepers, budgets,
  run counters and native local choices. New local choices are limited to its
  existing sleep/wake instincts. Care retains its native allocation effect.
- `campaign`/`governance` retain daughter sovereignty, civic access, actual native
  reserves and agreements. Separation cannot create or commandeer a daughter.
- `livingEarthStory`, `lifeAccount`, native services and resident owners retain
  promises, actual outcomes and care. This module keeps references and dated
  experiences, never another person ledger or a way to erase a broken promise.
- `mindContinuity` owns prospective coordination modes, bounded observation
  snapshots, inherited known patterns/promise references and local experiences.
  No material bank, escrow, reward, population or research completion is added.

## Initialization and migration

Add `createMindContinuity(s)` after native bodies/discoveries/owners exist.
Restore those native systems, distributed body, life account, story and
agreements first; then call `restoreMindContinuity(raw, s, api)`.

Missing legacy state creates empty records at the real current elapsed time.
It does not reconstruct past reports, local decisions, separations or contact.
Existing discoveries, geography, logs, promises, personal history and outcomes
remain untouched. Require the property on the new native save schema; do not
accept its omission as a fresh legacy migration indefinitely.

Current state is exact-shape, bounded and timestamp-validated. Native journal
and promise references are verified. A genuinely pruned distributed-body event
may survive only with a matching bounded original source shape and date before
its full retained native history. Unobserved private facts cannot masquerade as
public contact facts. Historical snapshots are not compared against today's
changed census or reserve: they intentionally preserve the earlier observation.

## Actions

`mindContinuityActionQuote(s, action, {siteId}, api)` is pure.
`mindContinuityAction` rechecks it, records the transition and returns the usual
`{ok, message, reason}` result; unrecognized actions return null.

- `mind-autonomy`: local attention and direct orders separate; real connected
  observations continue to reach central thought.
- `mind-isolate`: the same local authority, plus a closed information boundary.
  Existing bounded care continues, with new experience retained locally.
- `mind-reunite`: requires a real lawful route, surviving original local
  ownership and operating cognition; shares dated experience once and returns
  the operating attention to central use.

These transitions cost no new material. Their consequence is actual lost or
restored central control/attention. They grant no organs, throughput or resources.
The source must be a surviving player body, have the known rooting pattern and
operating cortex/deep cortex/relay, and leave a surviving central heart. Pending
central/transport/construction work and supplied operations are conservatively
blocked. Native `api.mindContinuitySeparationReason(s,site)` must additionally
check any work owners added by the integrator. Reunion waits for already funded
local waking so it cannot move attention between pools mid-allocation.

Existing local services and promises remain binding. `api.mindContinuityNativeAuthorityReason`
may add native civic/consent restrictions; it must not call the new contact guard
recursively. Ordinary native action rules are still final.

## Central control and exact hook map

`mindContinuityCoordinates(s,site)` is false only for explicitly autonomous or
isolated surviving records. Untouched bodies retain the native connected-play
semantics. Broad automatic route-disruption of the old game is not enabled.

`mindContinuityControlReason(s,site)` is the additional central command guard.
Combine it with the existing daughter/civic/owner guard. Do not replace those
native guards with it. Apply it to selected/source/funding/target scopes and
recheck at delayed completion, not merely on the visible button.

`mindContinuityDecisionReason(s,action,payload,api)` is a broad command-entry
helper; it checks named site/source/funding/from/target/to IDs, with selected-site
fallback. `api.mindContinuityActionSite` can resolve actions whose true source is
an agreement/job/vessel ID. The engine must also resolve every special scope
through its native owner. The helper is not a substitute for those exact scopes.

Required native consumers:

1. Player availability/authority and build/research/reabsorb/delegate commands.
   Keep physical rooted-body maintenance, feeding, damage and resident care
   running. Do not remove the tissue from physical conservation totals.
2. Pooled attention and eligible central work. Remove separated bodies' capacity
   AND local paid jobs from the central pool before allocating it.
3. Centrally controlled reserves, discretionary import/export and construction
   funding. Keep already promised native services and rights with their owners;
   quote/block unsupported cross-body obligations before separation.
4. Fleet/force/governance/settlement/disclosure scopes and delayed completion.
   Never let an ID-only command reach isolated anatomy through selected-site
   fallback. Another mind's existing sovereign command stays separate.
5. Native local work/instinct ticks, using the exact local pool described below.
6. User-facing region/force/actor/agenda/forecast projections and notifications,
   replacing omniscient fields rather than adding a decorative fog panel.
7. Exact physical destruction calls `mindContinuityLoseSite(s,siteId)` even if
   the loss ends the life before another tick. It is idempotent. Unheard private
   memory cannot be delivered by replacement anatomy at the same location.
8. Once per native tick call `mindContinuityTick(s,forecast,dt,api)` after native
   outcomes. It samples at most once per five seconds, never catch-up bursts.

## Local attention, without a second pool of invented capacity

`mindContinuityLocalAttention(s,site)` returns only this body's actual operating
cortex attention, native attention-supply organs (including fuel fraction), and
installed structure attention. There is no extra global base slot. Sleeping
cognition supplies nothing. No functioning local cognition means no local work.

`mindContinuityLocalUsedAttention` sums only the body's actual paid distributed
work. `mindContinuityLocalAllocation(s,site,work=distributedBodyWork(s))` returns
`{jobId:boolean}` admissions in native order, spending the local slot allowance
once. The integrator combines these with CENTRAL admissions and then uses the
existing native local energy/work/service allocator. Admission is not energy
payment, rate, completed waking, or readiness.

For each separated body's existing native standing instinct, run its native
plan/dispatch using `mindContinuityWithLocalInstinct(s,site,api,callback)`.
The callback receives an API with local `attention`/`usedAttention`, scoped
`authorityReason` and a private-news-safe `note`. Native B1 still verifies its
original exact policy owner/permission, budget, reserve floor, run count,
observed threat, real costs, sleep coverage and paid wake duration. The native
runner alone increments its normal counters on success; do not run it twice.

The internal scope uses a private WeakMap and `try/finally`. No ordinary action
payload, `local:true` flag, saved value or inherited mode can mint it. The central
contact guard is the only bypass. The command guard allows only existing
`body-sleep`/`body-wake` orders, and only for the named local body; it never grants
foreign ownership, another place, consent, a policy change or a new research.

Native `projectReason` closes over native attention helpers. Those helpers must
first inspect `mindContinuityLocalSite(s)`: inside a trusted local callback they
use the exact local capacity/usage, otherwise the central pool. This preserves
all its other native material/authority/space requirements while avoiding an
accidental central attention charge.

`mindContinuityWithLocalWork(s,job,api,callback)` handles an ACTUAL existing native
wake job separately. It allows paid work to finish after the policy allowance is
exhausted or disabled, while preserving original ownership, civic rights and
operating local cognition. Its command guard grants no new purchase at all.
Use it for local per-job reason and completion. Never run an entire multi-body
tick inside one body's context: unrelated bodies would receive the wrong pool.

## Routes, observation and receipt adapters

`api.mindContinuityRoute(s,fromId,toId)` must be the audited native physical route,
not a geometric shortest path or the new guarded authority wrapper. The module
verifies actual neighboring site IDs, surviving original bodies/owners/civic
access and absence of isolated intermediaries. `api.mindContinuityLinkReason`
adds native operational edge constraints. Missing route coverage fails closed
for a new separation/reunion, while ordinary untouched connected play remains.

- Direct: current own-body facts when its information boundary is connected.
- Local: actually operating adjacent player senses, without hidden veil access,
  or a stationed paid scout/envoy with a certified real report route. No remote
  treasury, internal anatomy, intended destination or private plan is exposed.
- Contact: `mindContinuityReceiveReport(s,receipt,api)` accepts an immutable native
  dated receipt only when `api.mindContinuityReportSource(s,receipt) === true`.
  Receipt fields are `{id,siteId,observerSiteId,observedAt,facts}`. The observer
  must be connected, the observation prospective, and facts limited to public
  owner/ruin/health/population/industry/feedstock/visible stationed-force fields and the player’s public local contract receipts.
  The verifier must resolve the native receipt, exact snapshot and arrival path;
  never construct the snapshot from today's unobserved state. No player action
  accepts report facts. A disconnected receipt waits with its original owner.
- Dated: the latest received snapshot after observation/contact is lost.
- Unknown: remembered geography with no received prospective conditions.

`api.mindContinuityObservationReason` can restrict a local sense line further.
`api.mindContinuityScoutReportSite(s,group)` must return the exact connected
observer body after native route/communication checks. A scout standing far away
cannot telepathically disclose new information just because it belongs to you.

## Required replacement views

`mindContinuitySiteProjection(s,site,api)` is an explicit allowlist, never a spread
of the live site. It returns static known geography, allowed current or dated
facts, null unknown fields and source/date/age/current metadata. Use it in place
of raw foreign/current site data in public views. Keep physical forecasts on raw
state; display their remote numeric details only with corresponding observation.

`mindContinuityForcesProjection` returns observed or dated stationed formations,
with observation metadata, without reserve/mission/destination leakage.
`mindContinuityActorProjection` returns observed/remembered places and explicit
unknown treasury/private plans. `mindContinuityHumanAgendaProjection` replaces
omniscient actor/reputation/plan rows. At currently observed source and target
sites, the exact native public safeguard controls and player-paid receipt fields
remain actionable, preserving the earned cooperation path. At dated or isolated
places, the last received contract snapshot replaces live status/inspection and
all three contract controls carry an explicit disabled reason. This first
version deliberately withholds unsupported remote intent data. UI adapters must
handle null/empty fields rather than silently converting unknown to zero.

`mindContinuityView` exposes compact transitions, received experiences, inherited
promise references and safe site projections. It never exposes the count/content
of unheard experiences or current isolated attention. Quotes likewise hide the
private capacity until communication is available. Native local event notices
must be suppressed while isolated; heard experience is delivered by reunion.
Existing authentic history from before the feature is not erased.

## Bounded persistence and limits

There is one coordination record per site, at most128 latest reports per inbox,
48 experiences per local record,128 inherited promise references and96 central
transition records. Received experiences can be compacted; a full unheard memory
stops adding records and marks an explicit gap, never fabricating recovered
experience. Old global discoveries are retained; unsupported autonomous research,
new daughters, playable inheritance and unsupplied expeditions are not offered.

Module check: 32 focused tests pass, including an actual native paid sleep/wake
path, local attention/energy admission, source-proof restoration, destruction
and replacement, isolated knowledge, exact promise references and pure views. Fresh microscopic life and untouched old connected saves retain
immediate local perception and basic commands without a cortex or new route rule.
No full historical suite, browser run, engine integration or publication is
claimed by this checkpoint.
