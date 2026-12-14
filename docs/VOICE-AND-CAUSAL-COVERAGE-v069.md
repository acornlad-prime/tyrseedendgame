# Voice and causal consequences, v0.69

Status: implemented and exercised by narrow source/unit/native scenarios. This is an across-phase default-surface rewrite, not a claim that every sentence in the game has been rewritten or every phase has been played through. Browser acceptance and earned-campaign pacing belong to the coordinated release checkpoint.

## Voice

An original voice: short instructions, physical facts, appetite without a lecture. Keep named people and places at their own scale. Let a concrete consequence carry the horror. Do not imitate a living author. Exact prices, irreversible deaths, permanent identity loss, missing intelligence, supply requirements and conditional forecasts remain explicit.

The pass makes 105 explicit string replacements in 24 existing surface files, plus direct rewrites in six observer/neural/news files and one new causal helper. `docs/qa/voice-causality-v069/coverage.json` is the exact file inventory. These are targeted edits to display text, not global replacement of identifiers or action payloads.

### Default surfaces reviewed and changed

| Phase/surface | Files | Actual change |
| --- | --- | --- |
| Choosing a birthplace | origins-ui.js | Physical opening rather than a feature description. |
| Cell, colony and opening lessons | microbial-origin-ui.js; opening-guidance.js; opening-guidance-ui.js | Plain current-condition labels, food/body distinction, practical guidance. Capture and lethal processing remain separate. |
| Local anatomy, feeding and body summary | local-organism-ui.js; body-workspace-ui.js; biological-process-ui.js; physical-scale-ui.js | Mouth/gut/circulation language, paid-growth timing, supply failures, out-of-touch body notice. Numerical rates and work remain. |
| Regional orders and interruptions | campaign-command-ui.js; campaign-command-overview-ui.js | Standing orders, source reserve, supply route and response labels; removed implementation vocabulary from default instructions. |
| Regional infrastructure and travel | regional-development-ui.js; regional-mobility-ui.js | Residents' needs, who pays, what travels, what cancellation returns. |
| Feeding policy and continental expeditions | hunger-swarm-ui.js; hunger-sovereignty-ui.js; hunger-domains-ui.js | Direct sequences and concrete consequences. Destructive tract orders still explicitly kill inhabitants and destroy habitat. |
| Knowledge and history | knowledge-presentation-ui.js; chronicle-workspace-ui.js | Short missing-report and history guidance. Current observations remain separate from old records. |
| Planetary thought and construction | planetary-cognition-content.js; neural-retention-ui.js; planetary-development-ui.js | Plain tactic descriptions; attention now / already paid / proposed. Long assumptions moved into an existing-style disclosure. |
| Body consequences and human accounts | earth-observers.js; earth-observers-ui.js; neural-trace-narrative.js; planetary-news.js; planetary-milestone-news.js | Source-linked consequences, contextual intrusions, short body-record labels. Source/knowledge qualifications live under Source and limits. |
| Sea/stellar transport, Mother, endings | fleet-ui.js; late-ui.js; mother-ui.js; experience-finales-ui.js | Straight language for stopped trips, hostile landings, upkeep after fusion, Mother's costs, promises that survive a changed policy. |
| Unrelated human life | world-news-ui.js | Short archive framing. News eligibility, schedule and article catalogue remain untouched. |

### Reviewed and intentionally retained

The main prose in body-plans-ui.js, life-body-ui.js, hunger-ocean-ui.js, predatory-growth-ui.js, predatory-finale-ui.js, campaign-ui.js, hunger-paths-ui.js, evolution-body-ui.js, coexistence-ui.js, contested-ui.js, living-earth-story-ui.js and narrative-cohesion.js was reviewed. Most already names concrete costs, people or actions. Existing Ilya/Sora/Bracken/Mother scenes already have distinct voices and were not flattened into one narrator. This review does not certify every nested offer supplied dynamically by their model modules.

### Shared-owner handoff

app.js, planetary-invasion-ui.js and planetary-operations-ui.js are owned by the regional-work pass. Exact replacement suggestions were sent and that owner is integrating them with its logic. They include "Current connected component" → "Attention within reach", "Selected native review" → "This order", "Conditional capacity" → "After development", the opening staged-order prompt and the already-paid organ notice. The forecast and departure workers own planetary-neural-planning-ui.js and planetary-awakening-ui.js. Do not infer that a handoff itself proves those edits or their tests; verify their commits separately.

## Systemic horror: causal chains actually implemented

1. **Consumption or incorporation → source memory → paid useful tactic.** `cognitionConsequenceRecords` joins exact life receipts/ranges to the source references in a currently paid native cognition plan. It checks native effect eligibility and command connectivity. Warning dispersal, urgent supply, misleading trails and concealed feeding have distinct consequences. Names come from known source places. Actual work and fuel are retained in details; concealed feeding also reports the native screened tissue mass. A quote, unpaid preparation, expired effect, unavailable source or disconnected component cannot earn this text.
2. **Actual retained people → supported surviving tissue → use-linked intrusive impression.** The existing neural custody, physical holder, source-memory, support and connection checks still run. When the same source is actively used, the impression follows that tactic. The voice is explicitly an internal impression, not a recovered biography, profession, new intelligence or restored speaker. Digestion alone cannot yield a present neural fragment. Generic fragments remain only as a fallback for genuinely supported retained tissue not used in an active tactic.
3. **Named industrial/port stock → paid grown intake → finite stock taken into material stores.** Mature gateway anatomy must have actually collected material, spent pumping fuel and have the exact original paid claim receipt. The current account names the place, intake mass, collected amount and remainder. A stopped budget says stopped. Residents and site feedstock are unchanged by this mineral/water work. We do not claim pooled material later became a specific organ: that origin-to-destination link is not retained by the owner.
4. **Named feeding source → native processing → mature local membrane.** The existing frontier record now joins the actual anatomy ID to mature feeding and boundary mass at the named position. Developing tissue is distinguished from mature tissue and working supply. Native source depletion is required; ordinary reserve-funded construction alone cannot fabricate a consumed-source account. No resident death or silent shipping route is inferred from ecological stock.

5. **Assigned corridor guard → real incoming strike → tissue lost, artery protected.** The new departure owner’s `corridor-strike-held` event is rendered as a body record. It names exact destroyed guard tissue and distinguishes a fully stopped strike from damage passing through. Its native event date is retained; no human testimony or casualties are added.

These records are read-only views of existing owners. IDs bind to the actual plan, source claim or frontier. They do not append notifications, create a second fate ledger, invent first-use dates, or fabricate events during restore. Current cumulative accounts are labeled current. Existing dated milestones retain their native timestamps and legacy missing dates stay missing. Causal current records receive display priority within the existing observer section; no new dashboard is added.

### Deliberate limits

- No invented engineer, profession, named casualty, city road conversion or vanished shipping route. The current owners cannot prove those literal examples. The supported counterparts above use real named ports, industrial stocks, local membranes and consumed/retained knowledge.
- No new mechanical expansion of coexistence or other non-devouring paths. Shared copy improves their presentation without changing rules.
- Human news rules and ordinary-life stories continue unchanged. Internal body records never become omniscient human broadcasts.
- The full optional scene/article catalogue and every dynamic blocker were not sentence-edited. Long optional technical help outside the named files remains. This is not a full text-catalogue completion claim.
- Full rendered phase-by-phase review is not part of this worker's checks. The release owner must combine these edits with other workers' default UI changes and browser acceptance.

## Focused verification and catalog mapping

Run only the listed files under an external timeout; do not run the historical full suite.

- `tests/voice-defaults-v069.test.js`: four default-copy/disclosure checks across the phase entrypoints. Preserves exact current/queued/proposed values, critical capture/death language, source limits and pure rendering.
- `tests/causal-body-narrative-v069.test.js`: four narrow authored native scenarios. Existing population is debited through the native source owner; real plan commands pay work/fuel; real support grows and matures before retention; real gateway intake consumes finite stock; real frontier work turns a named ecological source into mature membrane. Population/material conservation, strict owner restores, stable identity, missing/future/expired/isolated source cases and pure repeated reads are checked where relevant. No claim of earned setup, whole campaign pacing, or browser play.
- Direct regression set: neural-trace-narrative-v051, neural-trace-scope-v052, narrative-news-v051, planetary-milestone-news-v045, opening-help-v052, biological-process-ui-v054, campaign-command-ui, campaign-command-overview-v060. Exact wording assertions were updated without weakening the underlying state/knowledge assertions.
- Catalog hook for the lead: add `causal-body-narrative-v069.test.js` and `voice-defaults-v069.test.js` to the point 3/9 coverage entry. Reuse earned regional/planetary checkpoints in the release's observer/news/attention browser segment; this worker does not create or migrate those campaign fixtures.

Known unrelated older-fixture failures encountered and left alone: opening-guidance.test.js expects the pre-cell startup reserve (18 rather than current 5) and sends adult commands during the microscopic phase. body-workspace-ui.test.js has two earlier static assertions for the old app navigation form and local tutorial ground tab; the source already used the newer form/growth target before this pass. Only the two renamed outlet labels in that file were updated. These are not counted as passed checks.

Verified checkpoint: 83/83 tests passed in the ten-file focused set above (about 1.2 seconds). Syntax checks passed for all 31 owned source modules. `git diff --check` passed. No full suite, browser, fresh campaign, external upload or deployment was run by this worker.

Audit correction: intake prose now describes historical collection, never the current destination of pooled minerals or water. The focused native foundry scenario exports all collected mineral through `exportPlanetarySubstrate`, verifies current mineral stores reach zero while cumulative collection is unchanged, and checks that the historical account remains unchanged and pure.
