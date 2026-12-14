# Diverse-origin, bounded-input route evidence

## Scope and reproducibility

Run `node scripts/report-diverse-routes.mjs` (or pass `marsh`, `quarry`, or `reservoir` to run one row). The driver starts each life with `createGame(origin)` and uses public actions and elapsed time only. It grants no anatomy, resources, discoveries, victory proofs, or actor exemptions. All actors remain enabled. The three routes share a cooperative regional opening, then target cooperative, coercive, and Commonwealth inheritance configurations respectively. They do **not** demonstrate three different regional resolutions, all inheritance branches, or human playtime.

| Birthplace | Lifetime feed cap | Intended strategy / ending | Verified result |
|---|---:|---|---|
| Marsh | 2 | Cooperative / separate | Complete at 12,865s (3h34m25s); Host + Partnership |
| Quarry | 4 | Coercive Dominion / separate | Complete at 13,695s (3h48m15s); Host + Dominion |
| Reservoir | 3 | Brood Commonwealth / separate | Complete at 14,056s (3h54m16s); Host + Partnership + Commonwealth |

Bounds are unchanged from the underlying probes: 4,000 simulated seconds for the regional transition, 20,000 total for the stellar opening, and 18,000 additional for inheritance. A 1,200-second state-progress plateau with no central project, voyage, or cargo job stops early. It is a diagnostic stopping condition, not proof that no later world event could help. Timers are not lengthened and failed runs are not rescued with extra feeds.

## Driver assumptions and measurement limits

This is an explicit strategy probe with complete knowledge of authored geography and prerequisites, instantaneous reading, safe story exits, one-second decision passes (quarter-second regional integration), and potentially several commands at one timestamp. It is not a novice test or a measurement of enjoyable attention. `scripts/report-diverse-routes.mjs` is an isolated snapshot/adaptation of the campaign, inheritance, and regional pacing drivers so it does not silently alter the acceptance drivers used elsewhere.

Each JSON result records successful commands separately from rejected prerequisite probes. The large rejection counts reflect a polling implementation; they are **not** player actions required to win. Successful repeated reserve, supply, travel, payment, and construction commands remain visible in `mostRepeated`. `maxDecisionGap` measures simulated time between successful non-feed commands excluding story choices and reserve/supply bookkeeping; it does not mean nothing happened or that a human was bored. The progress signature includes discoveries, anatomy, territory, campaign phase, ark location, commissioning records, and descendant activity. `maxStructuralGap` is this signature's longest unchanged span, not a universal measure of all world progress.

`expenditures` is the sum of positive decreases in the centrally controlled biomass pool immediately across successful commands. It includes transfers/cargo loading and is **not** a complete economy-wide cost ledger or net lifetime consumption. Automatic and manual income use actual changes in `totalGathered`. The final JSONs include actual stores, feedstock, anatomy and production rates, unfinished projects, failed prerequisites, and configuration/finale availability.

## Concrete strategic decisions already established

- Nondefault birthplaces require connected exploration **and** intermediate roots. The original hollow-specific helper's plan failed from marsh despite abundant stored biomass: a scout first needed to discover the intervening hollow, then the body needed to root there before reaching quarry. The new driver pays for those real exploration and colonization projects. This was a driver assumption, not a production bug.
- Colony bootstrap order matters at low input: buy feeding tissue before new branches spend their initial material on collectors and support. No feed is used to rescue colonies later.
- All runs develop paid automatic production and cognition before pursuing the expensive planetary/ark chain. This is a deliberate opportunity cost, not free passive income.
- As in the earlier low-input stellar probe, reaching twelve conduits is a layout limit rather than a shortage of money. The driver can buy a researched relay to make room; it does not bypass the body-space rule.
- Commonwealth targets three independently endowed daughter bodies rather than simply changing a policy flag. Dominion targets physically supplied garrisons and actual appropriations rather than assuming the regional label is enough. The completed rows prove these outcomes from their own paid histories.

## Evidence boundary

Measured results and unresolved bottlenecks are recorded below. Incomplete rows must remain explicitly incomplete; no default-hollow acceptance result can substitute for a missing diverse-origin low-input ending.

## Quarry control: a real missing observation, not a timer problem

The unadapted quarry plan stopped at **5,459s**, after the regional accord but before the continental transition. The home had **3,749.577 biomass**, **zero feedstock**, and no central project. Cultivated ecology was rejected because the controlled wetland/forest needed **local listening tissue**; home cognition and a map discovery were not enough. There were 1,678 rejected ecology probes. Those are a driver polling defect, not 1,678 necessary clicks.

The control is preserved in `diverse-route-quarry-field-control.json`. Reproduce with `node scripts/report-diverse-routes.mjs quarry --rigid-field-source`. The adapted quarry plan buys an actual listening organ in its earned marsh root before trying cultivated ecology. The same four-feed, simulation, and stall budgets apply. This is a concrete tradeoff between a larger mineral opening reserve and the cost of acquiring another environment's observations. The driver does not grant the research or increase the timer. A useful interface/playtest question is whether the failed research makes this local-evidence distinction discoverable before a player accumulates idle money.

The Patterns UI already displays this requirement: `discoveryProvenance` in `src/origins-ui.js` renders each route's price, duration, attention, sources and blocked reason; `src/origins.js` explicitly names a commanded relevant habitat with local listening tissue. The quarry control therefore establishes an **authored strategic adaptation**, not a demonstrated missing-UI defect.

## Weak alternatives and repeated inputs

- There is conditional dominance among research routes. Once the relevant field source exists, `innovate-field` costs 0.9× base material and 1.0× base duration versus laboratory's 1.2×/1.2×, with the same extra attention. In that state, laboratory adds no resource/time advantage. It remains a useful fallback before investing in the field site. Network research instead costs 1.0× material, takes 0.85× duration, and uses one more attention than field research: that is a real speed-versus-attention/material choice. This is a code-supported conditional comparison, not evidence that an entire origin or strategy is globally dominated.
- Both completed initial runs issued **13 successful biomass cargo loads**, using the legacy default `ark-load` transfer of at most 200 biomass per command (`src/late.js`). The reserve target is selected once; these repeated loads mostly implement it. This motivated the separately implemented bounded-amount/fill control, unlike failed polling probes. These measured runs loaded the engine before that optional control was added and still used the default 200-biomass action. This driver itself makes no production changes.
- The first Commonwealth run issued **184 successful supply toggles at quarry**: the inherited helper enabled imports while under 800 biomass, then disabled them just before an unaffordable descendant attempt. This was contradictory driver bookkeeping, not required player tedium. Its result is retained as `diverse-route-reservoir-import-control.json`; reproduce using `--churn-imports`. The corrected driver leaves the existing import instruction alone until the actual birth process ends central control. No resources, proofs, or actors are changed.
- The longest successful-decision gap in both initial completed runs was **432 simulated seconds**. That suggests an approximately seven-minute interval worth inspecting in a real playtest, not a proven seven-minute boredom interval: projects and the world were still running. The next useful measurement is what a player understands and chooses during it, not increasing all timers to manufacture a duration target.

Cross-row timing and cost differences are not clean causal estimates of birthplace or configuration cost: these representative routes deliberately change origin, input budget, and late strategy together.

## Completed-route interpretation

All three representative paths reached an actual `inheritance` ending through the Separate resolution. The cooperation route retained a qualified funded human settlement; the coercive route retained three challenged, supplied appropriations; the Commonwealth route retained three genuinely born and qualified descendant minds. They are different live end configurations, and hybrid qualifications are reported rather than relabeled as exclusive wins.

The marsh run issued **270 successful non-feed commands**; quarry issued **297**; corrected reservoir issued **318**. These totals include story choices and necessary operational setup, not only strategic decisions. All three continuations remained within the existing 18,000-second cap after commissioning; no time limit was extended to obtain success.

These roughly 3.5–4-hour perfect-knowledge simulated routes do not validate the 10–15-hour first-campaign ambition, all seven inheritance outcomes, or first-time comprehension. They do strengthen the low-manual-input evidence from one default birthplace/stellar settlement to three distinct nondefault birthplaces and actual inheritance endings. Human testing remains necessary; no timer inflation follows from these results.


## Final measured totals

| Route | Successful feeds | Other successful commands | Manual income | Automatic income | Central-pool debits | Max decision gap |
|---|---:|---:|---:|---:|---:|---:|
| Marsh cooperative | 2 | 270 | 6 | 133,809.078 | 47,976.980 | 432s |
| Quarry coercive, field-adapted | 4 | 297 | 12 | 142,416.380 | 55,149.015 | 432s |
| Reservoir Commonwealth, import-corrected | 3 | 318 | 9 | 165,891.353 | 56,204.163 | 432s |

The corrected Commonwealth run finished at exactly the same **14,056s** with the same income and qualification as its initial control. It reduced successful supply commands from **189 to 4**, and total successful non-feed commands from **503 to 318**. This cleanly isolates **185 unnecessary driver toggles** without confusing them with required gameplay or changing the material outcome. The three live descendant births remain real.

All final rows passed the driver’s recurring resource/capital invariants and exact native save/restore equality checks at the committed and completed inheritance. The script passes `node --check`. No production or shared-helper file was edited for this report. The optional bulk cargo control added concurrently elsewhere was not used by these runs; the unchanged default 200-unit action keeps that historical input measurement interpretable.

The saved quarry control remains deliberately incomplete. Its failure must not be replaced by the adapted success when discussing the cost of ignoring local ecological evidence. Both control files are named separately and their CLI switches write to those separate filenames.
