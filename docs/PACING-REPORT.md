# Regional pacing and low-input evidence

Measured 18 October 2026 against `1653d971f5e03cb550c7125998f4a901eb0a40df`. Scope: a fresh game through its regional resolution/Revelation transition, for Partnership, Dominion, and Exodus. No production code, timers, default test settings, or balance constants changed.

## Reproduce

```sh
node scripts/report-pacing.mjs > pacing-results.json
# Or use its executable bit:
./scripts/report-pacing.mjs > pacing-results.json
```

The script writes compact progress to stderr and detailed JSON to stdout. It is opt-in, outside `npm test` and the campaign test runner. It starts every scenario with `createGame()`, uses public actions and normal 0.25-second engine steps at 1×, and checks the existing resource invariants. There are no fixture grants, free discoveries, disabled adversaries, or suppressed story triggers. Supplemental stories take their ordinary legal exit; core stories use the campaign driver's normal preferred choices. Story reading and decisions take no simulated time.

Every scenario ends at regional resolution, an ending, or 16,000 quarter-second iterations (at most 4,000 simulated seconds, 66m40s). A bounded stop is a diagnostic result, not a claim that the route is impossible. Bounds were not extended to conceal a stall. JSON retains the final projects, resolution blockers, anatomical/stock/income state, last actions, frequent rejected probes, and 300-second checkpoints.

## Policies

All policies probe the same strategic goals once per simulated second. Multiple successful commands can occur at the same timestamp; this is not a limit on a person's clicks per second.

- **active**: the unchanged campaign driver's strategic order; one manual feed at every owned site every second. The measured transition times exactly match direct calls to the existing `playCampaign` helper: 685, 765, and 526 seconds.
- **low-fixed**: exactly two successful feeds in the entire run, enough to buy the first feeder; otherwise retain the active driver's build order. No manual feeding after that initial purchase.
- **low-growth**: the same two-feed budget, plus paid home development: two feeders/two collectors early, then six feeders/five collectors after cognition, and two conduits after Rooting. Colony build order is unchanged. This tests whether simply increasing home output repairs the fixed policy.
- **low-colony**: the two-feed budget and baseline home development, but buy a colony's first feeder before its first collector.
- **low-adapt**: feeder-first colonies plus paid home development: two feeders/two collectors early, then four feeders/four collectors after cognition, and two conduits after Rooting. All other route prerequisites and strategy remain enabled. These are target counts, not granted anatomy; every purchase must pass ordinary affordability, capacity, and attention rules.

This is a comparison of specific deterministic strategies, not a search for optimal play. The paired colony-only policy separates the colony bootstrap fix from extra home investment.

## Results

| Route | Policy | Result | Simulated time | Successful feeds | Other successful actions | Automatic biomass | Project-progress seconds | No-project-progress seconds |
|---|---|---|---:|---:|---:|---:|---:|---:|
| partnership | active | Reached | 11m25s | 1815 | 63 | 1209.620 | 595 | 90 |
| partnership | low-fixed | Bounded stop | 66m40s | 2 | 51 | 3252.520 | 988 | 3012 |
| partnership | low-growth | Bounded stop | 66m40s | 2 | 56 | 3589.920 | 937 | 3063 |
| partnership | low-colony | Reached | 38m45s | 2 | 71 | 3457.010 | 1237 | 1088 |
| partnership | low-adapt | Reached | 31m12s | 2 | 73 | 3508.501 | 1196.75 | 675.25 |
| dominion | active | Reached | 12m45s | 1684 | 50 | 1694.710 | 613 | 152 |
| dominion | low-fixed | Bounded stop | 66m40s | 2 | 41 | 2673.970 | 971 | 3029 |
| dominion | low-growth | Bounded stop | 66m40s | 2 | 41 | 2673.970 | 820 | 3180 |
| dominion | low-colony | Reached | 35m56s | 2 | 59 | 3648.777 | 1167.25 | 988.75 |
| dominion | low-adapt | Reached | 28m50s | 2 | 59 | 3895.656 | 1107 | 623 |
| exodus | active | Reached | 8m46s | 1145 | 51 | 658.556 | 525 | 1 |
| exodus | low-fixed | Bounded stop | 66m40s | 2 | 41 | 2673.970 | 917 | 3083 |
| exodus | low-growth | Bounded stop | 66m40s | 2 | 47 | 2673.970 | 853 | 3147 |
| exodus | low-colony | Reached | 35m45s | 2 | 62 | 3086.391 | 1165 | 980 |
| exodus | low-adapt | Reached | 30m18s | 2 | 63 | 3331.911 | 1104 | 714 |

“Other successful actions” includes paid builds, research, units, exploration, colonization, supply/movement, diplomacy, stance, story choices, and resolution. It excludes rejected machine probes; those are diagnostics, not useful human actions. Every low-input row has just six biomass from manual feeding. Active manual biomass is 5,280.709 / 4,520.271 / 3,435 for Partnership / Dominion / Exodus; some successful feeds collect less than three from depleted ground.

“Automatic biomass” is the actual change in `totalGathered` during engine steps, not nominal organ rates multiplied by time. It includes automatic income the engine books, such as the city pact, and is gross income before purchases and operating expenses. Manual action income is measured separately. Initial biomass is not counted as earned income. Final per-site gathering/net operating rates appear in JSON; those rates exclude local transfer accounting and are not cumulative income.

“Project-progress seconds” means elapsed intervals in which at least one central project advanced or completed. “No-project-progress seconds” is its complement, not a measurement of human idleness: gathering, travel, actors, and decisions can continue without a central project. Project time overlaps other activity and is counted once per interval. All policies install the first feeder at 15 simulated seconds.

### Successful adapted policy: deliberate action breakdown

| Action | Partnership | Dominion | Exodus |
|---|---:|---:|---:|
| build | 33 | 28 | 33 |
| research | 4 | 4 | 4 |
| creature | 4 | 4 | 3 |
| explore | 3 | 2 | 3 |
| colonize | 3 | 2 | 3 |
| group-supply | 2 | 0 | 1 |
| group-move | 3 | 0 | 1 |
| trade | 5 | 0 | 0 |
| stance | 1 | 2 | 1 |
| reveal | 0 | 1 | 0 |
| choice | 14 | 15 | 13 |
| resolve | 1 | 1 | 1 |

## Diagnosed bottlenecks and interpretation

1. **New roots need a bootstrap strategy.** Every fixed-order colony buys a 28-biomass collector from its 30-biomass starting store, leaving two biomass, zero feeders, and zero automatic gathering. The required reserve heart never becomes affordable locally. At the bound there are no remaining central projects, and all regional resolution panels say to grow a reserve heart at another site. Home biomass continues accumulating (over 1,100 in each stopped run) while the colonies remain stranded. More home feeders alone does not repair this local ordering error. The feeder-first policy resolves all three routes without any additional manual feeding, even with the original home build targets.
2. **Home throughput matters after the local bootstrap is repaired.** Colony-only runs finish in 35m45s–38m45s. The paid four-feeder/four-collector home policy finishes in 28m50s–31m12s, roughly 5–8 simulated minutes faster. This demonstrates a legitimate strategic alternative, not a need to grant resources or increase global rates.
3. **More growth is not unconditionally better.** The six-feeder/five-collector policy pays more capital and uses more body capacity, yet still fails to bootstrap colonies. At the 4,000-second bound the home feedstock is about 0.03 and actual gathering is 0.12 biomass/second despite additional anatomy. At measurement time the UI rate limitation said “Gathering limited by local energy”; the later diagnostics fix instead identifies the binding feedstock/energy constraint and notes regeneration when present. Extra power alone should not be promised as the remedy. These runs are strategy diagnostics, not evidence of an impossible economy.
4. **There is still waiting.** Adapted successful runs contain 623–714 seconds without central project progress. This includes resource accumulation and non-project activity, not solely idle waiting. Determining whether the gaps feel thoughtful or empty requires observing a person, including how often they inspect institutions, threats, local stores, and project progress.

A targeted onboarding improvement is better supported than an economy patch: when a new colony has no gathering anatomy, explain its local starting store and recommend a feeder before optional spending. If a player already spent the store on a collector, explain a legitimate local recovery option rather than implying that a large global biomass balance can fund every body. The current second-root objective now explains feeding tendrils or a real incoming supply route and that collectors provide power, not biomass. The later guidance pass also distinguishes feedstock-limited gathering from energy shortage and surfaces paid capacity remedies at crowded bodies. These hints still need human comprehension checks; the report does not establish which recovery UI is best.

## What this does and does not establish

At 1×, a two-feed regional strategy reaches all three transitions **before** the original 45–75-minute regional target, not inside that interval: 35m45s–38m45s with only the colony order changed, or 28m50s–31m12s with additional paid home development. Perfect knowledge, instantaneous reading, frequent checks, and multiple actions per timestamp make this a simulated cadence result. It does not establish that a first-time player finishes early, or that the original target has been achieved. The active feeder-heavy results (8m46s–12m45s) are materially different and must not be used as low-input evidence.

**Simulated cadence is not measured human enjoyment or playtime.** The full 10–15-hour first-campaign ambition remains unvalidated. Nothing here supports stretching timers to reach it. Regional success does not establish low-input viability through continental institutions, the ark, a commissioned offworld home, or any inheritance ending. The continuation below adds a bounded low-input extension. Actual first-time sessions remain necessary to record comprehension, decision opportunities, repetitive input, recovery, reading, and idle spans.

## Bounded continuation: a commissioned offworld home

The regional checkpoint above was followed by one Partnership extension with the same **two lifetime feeds**. It reached a commissioned Cinderbelt home at **9,643 simulated seconds (2h40m43s)** from a fresh game.

```sh
node scripts/report-pacing-stellar.mjs > pacing-stellar.json
# Reproduce the diagnosed rigid-capacity control:
node scripts/report-pacing-stellar.mjs --rigid-capacity > pacing-stellar-rigid.json
```

The total cap is **20,000 simulated seconds (5h33m20s)**, including the 1,872-second regional opening. There is also an earlier diagnostic stop after 1,200 seconds with no successful command and no central project, ark voyage, or mobility job. That stop labels a strategy plateau; it is not proof that the world could never change later. There are no retries with a longer time limit. The default tests and original campaign helper remain unchanged.

### Explicit paid strategy and corrected blocker

The continuation keeps the original stellar driver's progression: two solar organs, three reefs, and two deep nerve chambers at home; then the continental/planetary/transit/ark research chain, treaties, and the mapped city-to-orbital route. Each newly owned region buys **one feeder before its two collectors, conduit, heart, and reef**. New branches retain a high development reserve until their foundations are installed. The orbital staging body keeps its 6,000-biomass reserve and import request. Four real organs (reef, solar, mobile nursery, cortex) are paid for, packed, shipped, and unpacked. No passengers are loaded in this particular run. The original save/restore equality checks remain at all six milestones.

The first rigid continuation reached Act IV but stopped making progress on heavy frames: its regional investment left the hollow with 104 occupied body-space units against 108 capacity after twelve paid conduits. The extractor needs five more space units. The inherited helper kept attempting a thirteenth conduit, which the engine correctly disallows. Extra biomass cannot fix that local capacity limit. An exploratory run first exposed this at the unchanged 20,000-second cap; the reproducible rigid control now stops diagnostically at 7,395 seconds instead of spending the rest of that cap waiting.

The successful policy adds one legitimate adaptation: when an organ is space/support-blocked at the twelve-conduit limit, and Living Transit is known, grow a paid **continental nerve relay** before retrying. A relay occupies three space units and supplies ten additional space units; it fits where the extractor did not. The successful run buys one at the hollow. This solves a body-layout decision without deleting anatomy, granting material, or changing constants. On less favorable layouts even a relay might not fit; the script then reports a blocker rather than silently modifying state.

### Observed progression and input

| Milestone | Total simulated time |
|---|---:|
| Regional transition | 1,872s / 31m12s |
| Continental transition | 4,811s / 1h20m11s |
| Paid cargo packing begins | 8,953s / 2h29m13s |
| Depart for Cinderbelt | 9,003s / 2h30m03s |
| Stellar arrival | 9,243s / 2h34m03s |
| All four organs transplanted | 9,366s / 2h36m06s |
| Commissioned independent home | 9,643s / 2h40m43s |

The complete run performs **245 successful non-feed actions plus two feeds**. These include 96 paid organ builds, 26 research starts, 46 story choices, 9 colonizations, 3 treaties, 2 land permissions, a megaproject, ark mobilization, 4 packs, 5 cargo loads, a voyage, and 4 unpacks. Other counted commands include creature creation, exploration, supply/movement, trade, reserve settings, stance, and resolution. These are machine-issued successful commands, not measured human UI clicks.

Actual automatic income is **96,332.653 biomass** across the full run; manual feeds contribute **six**. At commissioning, Cinderbelt holds 450.600 biomass and gathers 1.39748/s, with positive net operating income of 1.37748/s. These are actual final rates under its current conditions, not a perpetual guarantee.

The 7,771-second post-regional extension contains 6,638 seconds with some central project progress and 1,133 seconds without it. Including the opening, the run contains 7,834.75 project-progress seconds and 1,808.25 no-project-progress seconds. Travel, actor activity, resource accumulation, and commissioning can happen in the latter category. Additional deliberate choices include colony bootstrap order, local reserves/import priority, legal treaties and land rights, replacing a conduit-only capacity strategy with a relay, cargo selection, and waiting for real transport, unpacking, and independent operation. The script makes those choices immediately and cannot judge their clarity or enjoyment.

**Updated evidence boundary:** low-input viability now extends through one Partnership route to a commissioned offworld home. It still does not extend to all seven inheritance routes, first-time human completion, or the 10–15-hour full-campaign goal. The result does not justify inflating timers. It instead identifies concrete local-material and body-layout decisions worth exposing clearly in onboarding and observing in human playtests.
