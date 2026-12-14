# Planetary development UI continuation

This is a read-only presentation layer for the native-funded A7/A8 owner. It does not import the engine, change simulation state, forecast during render, dispatch work, spend material, or create a research queue. Fictional game anatomy only.

## App integration

Import these string/parse exports from `src/planetary-development-ui.js`:

- `planetaryDevelopmentPanel(state, view, helpers = {})`: Body arrangements, after ordinary anatomy. Shows reached development axes and current local paid adaptations.
- `planetaryUndertakingPanel(state, view, helpers = {})`: compact Territory section. Reached undertakings use closed `<details name="planetary-undertakings">` elements, with stable keys. Browser-native exclusive details permit one open undertaking at a time; older browsers still start with all summaries collapsed.
- `parsePlanetaryPreview(button)`: returns `{ action, payload }` or `null`; no engine calls. It accepts only the three authored development actions. Adaptation and retirement carry exact JSON in `data-planetary-payload`. Undertaking review collects the checked `input[data-planetary-contributor]` fields inside the matching `data-planetary-undertaking` section, including disabled checked original contributions. Unknown families, duplicate references, more than 24 contributors, malformed IDs, extra fields and mismatched sections are rejected.

On an explicit `[data-planetary-preview]` click, parse, call the engine export `quotePlanetaryDevelopment(state, action, payload)`, and retain the ephemeral `{ action, payload, result, time }` preview. Supply it through a copied `view.planetaryDevelopment.preview`; never add it to the save model. Clear it on native commands, selected-place navigation and `[data-planetary-preview-dismiss]`. Dismissal changes no simulation state. Rendering needs no additional listener, timer or forecast.

The confirmation button uses existing `data-action` plus `data-life-payload` dispatch. A complete fresh native preview must have:

- `ok === true`, `previewRequired === false`, the exact matching `action` and `payload`;
- finite nonnegative `cost` and positive native `duration`, or finite retirement `loss` plus all `affectedIds`;
- `impact.before` and `impact.after`, each with finite `maintenanceFactor` and `service` in `[0,1]`;
- currently reportable locations for the payer and every contributor/affected paid arrangement.

The runtime validates impact but does not retain its numerical forecast. The engine's explicit quote wrapper must attach that same forecast as `result.impact`. Without it the UI displays a blocked read-only preview, never a confirmation. The command still repeats authority, reserve and support checks; UI eligibility is not authority.

## Information boundary

Both panels require `view.presentation.selectedDetail === 'current'` and matching `presentation.selectedSite.id`. Adaptation and command controls additionally require the selected projected site to be owned, with `view.distributedBody.controlled !== false`. The only raw state field read is `state.selectedSite`.

Connected contributor choices come from `presentation.mapSites` entries whose `information.current === true` and `information.status === 'direct'`, plus the native current selected-place projection. Every location of a multi-place contribution must be currently direct. The selected place name and all displayed geography come from that projection. The renderer never reads `state.sites`, global population, stores, ledgers or raw ownership.

When `presentation.partial` is true, global held material, global undertaking levels and whole-project geographic totals are never used. Locally paid commitments remain visible. Unreported contributors are omitted without disclosing their identities, current quantities or counts. Later stages need all inherited contributors reconnected. A withdrawal quote involving an unreported dependent stage is not exposed or confirmable. The native owner remains responsible for accurate projection and final action authorization.

## Content and ordinary language

- Only earned patterns, actually reached observation directions, or current paid commitments reveal development axes. Reached but unlearned directions link to the existing Patterns tab (`discoveries`), which retains all research payment and work.
- Native costs and allocated work duration are shown with physical upkeep and explicit tradeoffs. Existing work links conceptually to the native work queue; no cancellation/refund calculation is duplicated.
- Each current undertaking stage shows its useful maintained capability. New stages select actual existing contributors; required earlier membership cannot silently change.
- Primary text uses native `source.name`/`ownerNames` when available, otherwise a descriptive asset family and projected place name. Exact keys remain in payload attributes, not primary prose.
- Capital already paid to an independent native asset is shown as committed, not as a new charge or a player-owned reserve. Actual voluntary departure contributions show the recorded people and both real endpoints.
- Geographic scope explicitly describes named management footprints and separately accounted native tracts. No worldwide or continent-wide completion is claimed. Partial projections omit numeric whole-project scope.
- Contributor withdrawal or changed support suspends dependent benefits. Physical upkeep and protective gathering limits remain until explicit withdrawal. Ending an undertaking removes all dependent paid stages and refunds no spent coordination tissue; native assets, people, independent rights and continuing human obligations remain.

## Focused verification

`node --test tests/planetary-development-ui.test.js` covers reached gating, paid commitments, read-only behavior, exact quotes, missing/invalid impact, stale navigation, exclusive summaries, contribution identity/ownership, actual people/destinations, hidden-source nonleakage, original-member retention, total withdrawal loss, HTML escaping and bounded parsing. These are deterministic string/contract tests, not browser acceptance or evidence of an earned campaign.
