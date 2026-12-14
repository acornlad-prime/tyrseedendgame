# Queued neural pair planning, v0.66

## Implemented boundary

The selected-body planner reads the existing invasion view. It does not issue actions, re-run native world quotes, advance time, reserve materials, alter saves or replace entered form values. Both support and cortex still use their separate native quote, review and payment actions.

The planner shows the full remaining workload target and a jointly affordable starter. The two starter amounts together fit 10% of the selected body's spendable reserve, rather than independently using that same budget twice. It uses mature, already-paid developing, human-derived and grown tissue first. A starter must yield at least one whole additional useful equivalent once all necessary tissue matures. Reserved captive cohorts remain explicit alternatives and are not added to the grown pair.

A known interrupted command route with sufficient aggregate current capacity produces restoration-first guidance, not another recommended pair. Remote capacity is never credited to the local component. When overall capacity really is insufficient, the current local workload can still justify local development. Mature but unavailable local capacity is separately identified as a supply/activity restoration requirement.

Material, progressive construction fuel, shared work, ongoing upkeep and the support/cortex biological minimums stay distinct. Existing developing broods expose their real remaining work, progressive fuel and remaining biological gates through read-only view metadata. Neither age readiness nor completed work alone is called useful capacity.

Current native attention rows already include active and developing commitments. They are shown once, scoped to the local component or a valid same-component selected quote. The planner deliberately does not claim a future demand peak, an automatically restored preserved organ or an ETA. Reported local body, support/cortex, artery and fixed-body queues are a scoped subset, explicitly not an exhaustive serial queue. Current unspent shared work is not mislabeled as dedicated neural throughput.

## Integration hooks

In `src/planetary-invasion-ui.js`:

1. Import and re-export `planetaryNeuralConstructionPresets` from `./planetary-neural-planning.js`, removing the prior implementation with the same name.
2. Import `renderPlanetaryNeuralPairPlan` from `./planetary-neural-planning-ui.js`.
3. In `neuralSupportPanel(v,t,preview)`, retain the existing model result or destructure `pair` alongside its existing keys. Render `renderPlanetaryNeuralPairPlan(pair)` before the ordinary support/cortex forms.
4. Keep ordinary form IDs, exact overrides, preview/commit handling and draft restoration unchanged. Do not create a paired buy action.
5. Replace the old prose saying “10% ... per order” with “both workload starter orders together fit 10% of the spendable local reserve.”
6. Existing equivalent-number formatting should display negligible numerical residues as zero without changing quantities passed to native quotes. The new renderer's `formatNeuralPlanAmount` already does this for its own copy.

No engine or invasion-view hook is needed. `planetaryNeuralSupportView` adds bounded read-only details to existing holder rows. Pair calculations run only when the selected-body panel asks for the model.

## Content-to-test mapping

Scenario ID: `planetary-neural-pairs-v066-authored`.

Reusable entry point: `timeout 90s node --test tests/planetary-neural-pairs-v066.test.js`.

Classification: authored pure-view projections plus authored native module states. No earned checkpoint or pacing claim.

- Pair economics: total reserve, progressive fuel, work, continuing upkeep, separate minimum ages and conditional local/component capacity.
- Shared affordability: one joint starter budget, partial/full targets, and no unfunded half-pair starter.
- Paid inventory: unsupported tissue, spare support, paid developing counterparts, retained cohorts and same-component development.
- Capacity diagnosis: unavailable mature service, interrupted command connection and actual remaining capacity shortage.
- Demand/queue scope: current native rows, selected same-component quote, remote exclusion, artery payer scope, incomplete queue and no future peak/ETA.
- Native gates: real separate material debits; work completed before biological readiness; biological readiness before work; exact native support restore identity after maturation.
- Presentation: HTML escaping, no new purchase/field controls, exact input-model preservation and display-only residue rounding.

Directly affected pre-existing checks: `timeout 90s node --test --test-name-pattern='growth quote|growth forecast|support and cortex|one billion|rest downclocks' tests/planetary-neural-support-v045.test.js`.

Integration should also run `tests/planetary-neural-presets-v046.test.js` once the public export is connected. Its existing authored projection fixture remains applicable; the expected normal-budget amounts remain unchanged.

## Coverage limits

This change has no new gameplay or save schema. No fresh campaign, earned continuation, browser interaction, cache refresh, full historical suite, per-worker build, pacing measurement, active-project future-peak proof or deployment was performed. Full panel draft-preservation and selected-display behavior remain the integration owner's focused checks. Other construction owners may share machinery but are not silently included in an invented total queue.

## Rendered-form regression mapping

Additional scenario ID: `planetary-neural-form-drafts-v066-authored`.

Entry point: `timeout 90s node --test tests/planetary-neural-form-drafts-v066.test.js`.

The tests extract actual rendered support, cortex and finite seed-harvest form attributes and numeric inputs, then use the existing draft store and native payload parser through a minimal selector adapter. Both neural forms retain edited decimal amounts when suggestions change, when they move into optional custom controls and when recommendations return. The native neural quote receives the exact override without mutating state. Holder identity and the seed action's commitment context remain distinct. The seed cap likewise survives a changed suggestion and temporary disappearance while a paid harvest is active. A display-only residue assertion uses the actual invasion panel while preserving the exact nonzero planner marginal.

Regression history: before the scoped fixes, four of five cases failed (support draft, cortex draft, seed cap and negligible display residue). The source fixes remove editable amount/cap defaults from stable form-base identity, leaving their actual inputs authoritative; form IDs, actions, holder and commitment context stay unchanged. No general draft-key relaxation is needed.

This is authored rendered-string and native quote coverage, not browser DOM interaction, live campaign progress, a full build or a new pacing claim.
