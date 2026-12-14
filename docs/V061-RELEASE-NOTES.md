# v0.61 — Feeding weakness, surviving broods and divided territory

**Published and live-verified on 31 October 2026.**

## Accepted rewrite and usability (31 October)

Run **41197593918**, exact source commit
`5ce4e9a983b76f078181a23bfdb1b0871fa05aca`, passes the bounded desktop release
gates with build `assets/ebe8e903638bffc4`. Root visually accepted its paid receipt
and navigation screen; unchanged opening screenshots were accepted earlier.

| Workload | Active wall time | Achieved game seconds / wall second | Report p95 |
| --- | ---: | ---: | ---: |
| Early, requested 10× (retained eleventh run) | 45.20 s | 9.978× | 72.0 ms |
| Recovery, requested 10× (retained eleventh run) | 26.88 s | 9.988× | 91.1 ms |
| Late Operations, requested 1× | 45.16 s | 0.9965× | 89.4 ms |
| Late Operations, requested 10× | 45.21 s | 9.9751× | 149.5 ms |

Recovery stopped at its real decision, not an invented full 45-second window.
Early/recovery reuse is bound to direct exact input/terminal projection comparisons
and source hashes. Fixed actual paid-command probes separately measured receipt
paint and full authoritative report convergence: **119.1 / 170.3 ms paused** and
**128.3 / 187.9 ms while running at 10×**. Both endpoints meet 200 ms. Each is one
specified paid probe, not a latency percentile or a guarantee for every order.
The requested-10× gate is ≥9.8× (explicit 2% boundary tolerance); report p95 is
≤200 ms. No historical miss is rounded away or replaced.

Opening screenshots at 1366×768 now put current work, the next useful action,
exact blockers, four tissue roles and the food-to-output chain together. Document
heights fell from 1372 to 1039 pixels (fresh), 3205 to 2088 (colony), and 3910 to
2881 (active refit). Rest clearly explains its safety versus refit-speed tradeoff.
These measurements do not promise that every late-game screen fits one page.

Reports build selected/open detail and reuse proofs only inside an immutable read;
global alerts and knowledge boundaries remain intact. Old selection/revision replies
are rejected. Full native snapshots and saves remain authoritative. Closed controls
preserve edited draft values, and reviewed intake/reconnaissance quotes survive
closing and reopening their detail panels. Exact replay, current save/load, modal
isolation, rapid navigation and duplicate stale-click rejection pass.

Paid receipts describe actual committed cost and physical travel, not optimistic
completion. Synchronous storage preserves complete ordinary JSON values using
standard Unicode escapes; exported JSON is unchanged. Simulation microsteps, rates,
material accounting and essential native work are not reduced.

Final evidence: `docs/qa/rewrite-v061/result.json`. All failed checkpoints and
instrumentation limitations remain under `docs/qa/rewrite-v061-*`. Historical
baselines measured on different runners are not used to claim a percentage speedup.
This is bounded desktop acceptance, not a new full campaign or an all-panels,
all-hardware performance guarantee. The original tables below are historical.

## Additions

- **Food condition and digestive failure:** a finite affected portion of an existing food source follows its actual raw custody through harvesting, local queues, transport and digestion. Industrial organic residue can interfere with the organism's digestion: less usable reserve and more rejected waste, not invented tissue injury. A paid examination reveals a dated sample. Isolate intake, accept the lower yield, or pay extra fuel and doubled processing work to treat food. Refined reserve/fuel cargo is not silently reclassified as raw food.
- **Humans can learn and exploit that weakness:** eligible surviving local witnesses must see actual harmful digestion. Distinct incidents establish local institutional knowledge; funded preparation affects only reachable finite source material. A paid delivered report can carry that discovery to another command. There is no instant global awareness. Three new substantial institutional news pieces react to genuine discovery, deployment and report delivery; the existing 400 standalone pieces and 48 branching arc alternatives remain.
- **Paid brood reunion:** compatible idle split mobile broods can rejoin at a supplied nursery. Tissue, carried food and adaptation investment remain accounted for. Reunion trades independent orders for reduced command burden; it does not heal readiness, return spent material or bypass reservations.
- **Battlefield recovery:** some actual killed mobile biological tissue remains at its local battlefield. Commit a collector and escort, pay for collection and travel, then digest the returned material at a nursery—or leave it behind. Gross combat casualties still count as casualties. Lost capacity, cancellation and interrupted travel preserve actual custody. This does not resurrect units or turn shed armor into food.
- **Connected territory in two pilot theaters:** China and Australia each have three linked sectors partitioning their existing area, food and represented human assets. Human positions use real connected stores and local population; a cutoff changes actual resupply and access. The main organism body remains at its landing. Paid sector posts carry reserved defense/infiltration tissue, fuel and reserve packs, with physical outward/return travel, upkeep and real isolation. These are not separately simulated every-organ enclaves or whole-country national accounts.
- **Optional colony guidance:** post-opening hints open the existing raw-food-chain and staged-order controls directly. Acknowledgment/dismissal survives reload and grants no resources.

## Acceptance and limits

Native source is frozen at `6a4ee96a55d144169cde30dd26c688a8ece6d879`; desktop input checkpoint is `901711d0ea7e4554cc72510878f47a5370a6b476`. Targeted native accounting and strict-save checks cover these additions. Seven independent desktop flows have passing native outcomes, and all five corrected presentation checks have root pixel approval. Seven sustained browser windows completed and strict-replayed in run40771923257; performance limits below are not waived by the functional pass. Final paired native performance is reported below.

High-stage diagnostic fixtures use disclosed authored starting capacities and actual subsequent public actions. They are not evidence of a fresh full campaign. The separate ordinary campaign reached a functioning first Antarctic continental front from the original glacier at 9,056.5 game seconds. It used 97 public player orders (five exact repeats), with no granted material or imported late-stage state. Home food genuinely ran out; paid feeders, a cortex and a finite harvest at another existing source recovered the funding path. The first 0.1 km² conversion target has actually converted 0.0330657 km² and holds 2,164.141 kg of living front after 917.5 paid maintenance seconds. Remaining conversion is still unfinished. This is not earned China/Australia sector warfare, every new feature in one life, or another ending run. The complete strict-restorable journal is retained in `qa/v061-campaign/earned-glacier-to-first-front.json.gz`, with pacing and limits in `earned-campaign-summary.json`. Character-specific storylines remain paused; the anchored glacier opening is unchanged.

## Historical pre-rewrite performance

The previous v060 early native p95 miss remains part of the record: +10.18%, or 64.10 ms over a complete 65-game-second continuation. Initial v061 phase profiling did not establish its cause, so no speculative optimization or passing resample is claimed. Final same-host native comparison uses v060 main `dba032c5` versus the frozen v061 source, eight alternating warmed samples of 65 game seconds / 260 quartersteps, plus 20 report samples.

| Input | v060 native median / p95 | v061 native median / p95 | Report p95, before → after |
|---|---:|---:|---:|
| Early rooted body | 542.46 / 608.18 ms | 568.97 / 663.20 ms | 36.54 → 31.35 ms |
| Late completed-anatomy life | 4644.50 / 5127.31 ms | 4901.21 / 5171.15 ms | 137.62 → 135.12 ms |

**The early native p95 (+9.05%) and late native median (+5.53%) miss the incremental 5% target.** Early median rises 4.89%; late p95 rises 0.86%. These are complete continuation timings, not per-tick latency or FPS. Full-report paired targets pass. Current-only active inputs have native medians 837.58 ms (food), 5923.61 ms (sector), and 697.56 ms (recovery). The active-sector report p95 is 202.31 ms; it is a different state, not a controlled old/new regression.

The additional phase profile does not establish a localized cause for the early tail miss. Late instrumented cost increases appear in awakening, forecast and warning processing; those single-profile differences are not claimed to explain every uninstrumented sample. No passing resample or speculative skip has been used. Exact report: `qa/v061-campaign/native-performance.json`. Sustained desktop results (same-runner Chromium, requested 45 wall seconds per window) are now retained in `qa/gameplay-v061/result.json`:

| Workload | Requested speed | Achieved game seconds / wall second | Report busy→current p95 | Paid command→visible |
|---|---:|---:|---:|---:|
| v060 early baseline | 1× / 10× | 1.001 / 10.049 | 54.5 / 56.2 ms | Not measured |
| v061 same early input | 1× / 10× | 1.000 / 10.051 | 65.5 / 95.4 ms | Not measured |
| v061 active casualty recovery | 10× | 9.973 | 85.7 ms | 239.6 ms |
| v061 active late sector post | 1× / 10× | 1.037 / 7.568 | 478.2 / 567.5 ms | 559.3 / 574.2 ms |

**Late-sector 10× does not sustain its requested speed, and its report latency exceeds the 200 ms target.** This is a current-only late-world workload, not proof of a v060→v061 regression. Early paired report p95 also rises by11.0 ms at1× and39.2 ms at10×; no optimization claim is made. Recovery stopped naturally after26.92 wall seconds /268.5 game seconds; the other windows completed. The rates use saved native elapsed against the active measurement interval, including small boundary effects (hence values slightly above the speed setting). They are not FPS. Exposed report-age p95 is2 game seconds at1×,15 at early/recovery10×, and17 at sector10×, sampled at one-second UI resolution; updating/unavailable labels are excluded, not fabricated as zero. Sector event-loop lag p95 is69.7/73.0 ms. Pause-to-current-report readiness is approximately1.56–1.99 seconds, including the existing UI/report readiness path, not a direct input-handler measurement.

Native performance uses frozen6a4ee96a. Final browser uses the same native owners plus five disclosed presentation-only changes (guidance routing, spacing, food explanation, post time wording, sector selector/labels). Prior failed browser/harness runs remain in `qa/v061-browser-prior`, `qa/v061-browser-second` and `qa/v061-browser-third`; no favorable sample selection or erased failure.

## Publication

Published at https://acornlad-prime.github.io/tyrseedendgame/ from main
`4fe1498128dfc50d2b3024448973636a6dd57502`, successful deployment `41218829389`.
Exhaustive live verification matched **692 files / 49,475,913 bytes**, with zero
failures, against accepted `assets/ebe8e903638bffc4`. Evidence is in
`docs/qa/rewrite-v061-publication/live-verification.json` and `deployment.json`.

Publication verification reuses the exact already-replayed sustained acceptance
records, while preserving complete source/build/recipe/artifact and strict metric
checks plus focused paid-command/current-save native verification. It completed
locally in 7.093 seconds and passed the unchanged 45-second limit in deployment.
The earlier publication failure is retained: its gate had reached old-history
fetch completion 24.385 seconds after starting, then timed out. That was additional
release-stage provenance/replay work, not evidence of a sudden game-speed regression.
No timeout, simulation rate or browser acceptance target was relaxed. The final
post-deployment receipt is backed up on the permanent development branch without
another runtime change or redundant deployment.

## Targeted performance correction (publication still held)

The pre-correction late desktop result prompted two measured, behavior-preserving changes: the already-collapsed Operations world map now builds its SVG only when opened, through the existing live disclosure path; repeated operating/support quotes for the same exact site are shared only inside one immutable report/forecast read phase. The cache never survives a native action, quarterstep or separate report. No simulation rate, cost, visibility gate or report cadence changes.

A single formal same-host comparison of pre-correction v061 `7c7c2816` against the corrected source retains all samples in `qa/v061-campaign/performance-optimization-native.json`. On the exact paid late-sector input, report median/p95 fell147.42/162.00→134.96/152.05ms; native65-second median fell1.08% while p95 rose1.40%. Early native median/p95 rose3.21%/3.51%; early reportp95 fell0.45ms. Complete paired views and native outcomes remain exactly equal with strict current saves. These results do not erase the v060 comparison misses or prove the pending browser improvement. The four same-runner pre/post late1×/10× windows and fresh map-opening check remain the final performance disposition gate.
