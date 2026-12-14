# v061 performance architecture — approved implementation

Status: implementation approved October 31, 2026, together with an opening usability review and fixes. Publication remains held until measured performance and desktop acceptance. The original proposal and failed baseline evidence below are retained as history. Runtime checkpoint `5dd6a3b1b0ceca5e4bd1137dea43d0bfae2ba7c2` contains only the already reviewed narrow corrections. No simulation rates, reporting cadence or native batch limits are proposed to change.

## Why this is a different-sized change

The actual late-sector browser trace separates the remaining costs: native forecast/cognition work, a roughly 8.91 MB serialized view and 2.10 MB serialized authority snapshot, then worker round trips. These are JSON sizes, not measured wire bytes. After lazy closed-map rendering, paint averaged about 18 ms; another cosmetic rendering optimization would not explain the remaining throughput deficit. The first two corrections improved the paired late 10× result from 7.52× to 8.27×, not to 10×. Original misses remain recorded.

The final forecast-only comparison (`forecast-scope-final-native.json`) measured late 65-game-second median 5224.43→5018.23 ms and p95 5777.13→5298.93 ms, but early median 480.37→499.83 ms and p95 553.60→565.36 ms. Exact states and current saves match. This is a scoped late native improvement, not a browser target pass or universal speedup.

## Bounded first architecture stage

Keep the existing native authority transfer, action execution and save format. Change only how an isolated display snapshot is projected and returned, starting with the measured Operations/planetary report path. Do not introduce native state deltas at the same time.

| Owner | Proposed responsibility |
| --- | --- |
| `app.js` projection coordinator | Build an explicit display request: selected workspace/tab, named site, selected theater, open expensive disclosures and current action drafts. Preserve the existing authority/epoch/boundary identity. Navigation changes invalidate the request, not the simulation. |
| `view-worker.js` | Accept a versioned display request and immutable snapshot; return a compact display envelope with snapshot revision, request signature, elapsed/report times and only requested expensive sections. Never return a state for authority adoption. |
| `engine.js` and relevant view owners | Preserve default complete `getView` for native diagnostics and callers. Add explicit display-only projection scope. Global safety summary always computed; selected cognition offers and expensive detailed panels computed only when requested. Existing knowledge filters remain in their actual owner. |
| Planetary/Operations renderers | Consume explicit display sections, not a fabricated full state. Distinguish `deferred`, `loading`, `current`, `stale` and `unavailable` from legitimate empty/zero values. Remove raw snapshot reads only after each consumer is mapped. |
| Existing native worker / command layer | Unchanged authoritative simulation, full snapshots and ordinary fresh admission. No predictive display value becomes payment authority. |

### Revision and command contract

1. Every projection is identified by authority identity/epoch, snapshot revision and a stable complete request signature. Selected theater, tab and open-panel state must join the existing site/draft signature; they are currently absent.
2. A response for an old selection, replaced save, cancelled run, hidden page or obsolete decision boundary cannot replace a newer report. Opening a panel requests that panel's current knowledge-filtered data. Closing/reopening cannot reuse stale hidden facts.
3. Keep the latest complete visible report while an equivalent request updates, with its original date and an explicit stale label. Do not paint an old theater under the new theater heading. Missing detailed sections are not zeros and cannot enable actions.
4. All commits fresh-quote against current native authority. A comparison or stale display is not a reservation. Preserve current modal/hidden-page cancellation, explicit resume, paused decisions and rejected obsolete native replies.
5. The display envelope must not retain a second full native state merely to support legacy raw reads. Migrate those reads to explicit fields, surface by surface; until a surface is migrated, retain its safe full-view fallback rather than silently omitting data.

### Always present, independent of selected panel

Actual pending decisions, endings, current action/result status, observed urgent threats, nuclear/public warnings, command blockers, save/recovery status and report freshness remain in a small global envelope. No hidden-human information is added. News remains reader-facing published content and does not grant organism intelligence. Global alert generation must not depend on which disclosure is open.

### Explicit exclusions

No reduced report cadence, skipped native owners, rate changes, altered material accounting, cross-tick mutable caches, fake front geometry or removed controls. No native worker state-delta protocol in this first stage. Such a protocol would need separate exact base-revision/ack/resynchronization and alias-safety design. No promise that selective reports alone will achieve 10×: the measured native slice cost remains independently significant.

## Acceptance before release

- Compare each scoped section against the complete reference projection on the same immutable state, including active cognition plans, changed knowledge, isolated components, food reports and sector posts. Full default projection must remain identical.
- Check every consumer of omitted fields; deferred versus empty must be explicit. Observe hidden-information invariants across selected and unselected theaters.
- Test quick tab/theater/site changes, draft edits, disclosure open/close/reopen, out-of-order worker replies, pause/resume, real decisions, modal reading, page hiding, save/import and recovery. Verify fresh legal commands and preserved failures, not DOM presence alone.
- Retain exact native continuation and strict-save comparisons. Presentation-only work must not alter outcomes; any new native optimization requires its own immutable-boundary/equivalence review.
- Same-input, same-runner before/after sustained late 1× and 10×: achieved game rate, report p50/p95, command-to-visible response, report age, event-loop lag, worker phase times and payload sizes. Include early responsiveness and active recovery so a late gain cannot conceal a new early regression.
- Preserve all prior failed targets and source attribution. Use the existing <=5% native incremental and <=10 ms report-p95 budgets as comparisons, and explicitly report whether practical sustained 10× and the original 200 ms report goal are reached. Do not resample without a code change to manufacture a pass.
- Root reviews affected actual desktop screenshots and transitions. Reuse the seven accepted mechanical outcomes only where their native owners are unchanged, with explicit attribution.

## Recovery checkpoint

Last external run `40777875339` is terminal: the map checks and phase trace completed, with a final cosmetic screenshot selector failure retained. There is no active external CI, browser or deployment. Local browser launch was unavailable through the supported sandbox; no workaround is planned. Final forecast measurement has completed; no native measurement process remains. Broader implementation and publication are held.

### Dependency-driven Operations construction (31 October, unpublished)

The worker now has a distinct `getDisplayView` entry point; full `getView` and
native saves retain their complete contracts. The focused path requires an adult,
active planetary campaign in Act IV or later, a current non-partial knowledge
account with observed sensing capability, completed primary research spine, no
pending native decision, and no selected legacy plan, overview, food preview or
local-controls disclosure. Every failed guard builds the full view instead.

This path builds the same native forecast, knowledge account, invasion controls,
food conditions, governance eligibility, engagement/continuity/global warnings
and current planetary objective. An explicit goal-only planner and navigation
summary replace unrelated legacy offers; their bodies are deferred, not empty.
Opening overview/local controls or navigating elsewhere rejects the old request
signature and builds complete dependencies. No simulation owner or native
microstep is omitted. Focused equivalence and browser acceptance remain required;
this implementation note is not a performance-pass claim.

### Current acceptance checkpoint (31 October)

The architecture above is implemented, not merely proposed. Opening usability,
selected navigation, current saves, exact native replay, duplicate-command guards
and modal isolation have passed their bounded checks. Normal run `41194719913`
retains the latest strict misses: late 10× achieved 9.797814× (target ≥9.8×),
report p95 206.1 ms (target ≤200 ms), and paused/live full report convergence
210.2/214.2 ms (target ≤200 ms). Actual receipt paint passes at 122.6/129.9 ms;
it is not substituted for full report convergence. Publication remains held.

Candidate `6c73782f` removes additional closed/unselected worker detail, with
exact retained intake-preview metadata and canonical open-section signatures.
Global findings, commitments, knowledge-filtered warnings and native proofs stay
complete. Four actual early/recovery input and terminal projections match the
previous measured source exactly. Paired worker evidence shows smaller replies
and improved warm roundtrips, not guaranteed cold or browser performance.
Current affected navigation, paid probes and sustained late windows are pending.

### Final bounded desktop acceptance

Run `41197593918` on `5ce4e9a983b76f078181a23bfdb1b0871fa05aca`, build
`assets/ebe8e903638bffc4`, passes: late 10× achieves 9.975095× over 45.21 active
wall seconds with report p95 149.5 ms; late 1× report p95 is 89.4 ms. Fixed paid
paused/live probes show authoritative receipt paint 119.1/128.3 ms and full report
convergence 170.3/187.9 ms, separately measured and both below 200 ms. Native replay,
current saves, eligible quote retention, disclosure drafts, global navigation,
modal isolation and stale duplicate-order rejection pass. Root accepted current
receipt/navigation pixels and the unchanged earlier opening improvements.

Early/recovery acceptance is retained directly from the eleventh run with exact
source/input/terminal equivalence proofs. Recovery is decision-bounded, not a full
45-second window. All older failed targets above remain historical evidence;
no cross-runner percentage speedup or whole-campaign performance claim is made.
Publication/live-byte verification follows without further runtime changes.

### Delivery verified

Main `4fe1498128dfc50d2b3024448973636a6dd57502` deployed successfully in
`41218829389`. All 692 live files (49,475,913 bytes) exactly match the accepted
build. Publication-only verification now reuses sealed sustained-journal proofs,
checks complete current runtime/assets/recipes, and keeps focused paid/native
checks; the unchanged 45-second workflow limit passes. See the immutable original
acceptance, explicit verification bridge, prior timeout and final live-byte report
under `docs/qa/rewrite-v061-publication/`. No new browser performance run, runtime
change, or relaxed gate was introduced for publication.
