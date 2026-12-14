# Selected living-area scene (v0.24)

## Hooks

- Import `livingAreaView` from `src/living-area.js` into the view assembly. After the existing selected-site anatomy/services/marine view models are present, set `view.livingArea = livingAreaView(state, view)`. An explicit third `siteId` argument is supported. This function does not mutate state or require a save migration.
- Import `livingAreaPanel` from `src/living-area-ui.js`. Render `livingAreaPanel(state, view, {escape})` alongside the selected-place details, preserving the existing body-shape display. The panel can also derive its own model if no `view.livingArea` is present.
- Include `src/living-area.css` after the existing global stylesheet. CSS is scoped to the panel. Simulation pause is read from `state.paused`; caller may override the derived model's `paused` for modal/event pauses. Existing root `data-motion="reduce"` and system reduced-motion both suppress animation. No new event handler is needed.
- Existing `patchDOM` can patch the stable scene and terrain keys. No wall-clock/random values, animation loop, external assets, or dependencies are introduced.

## Evidence and limits

The ecology model calls `hungerBiosphereEvidence`, retaining ordinary discovery and act gates. The SVG's four equal-area masks use a fixed permutation of forty cells and fractional final cells. They represent the actual native, alien, newly depleted, and baseline-bare fractions; the mask does not use a rounded icon count. Destructive harvest and conversion use existing located material receipts, not ownership. Baseline ice/rock is separated from newly depleted habitat. Area values refer only to the existing represented catchment, never a whole nation or continent.

Offworld sites lack an ecological area ledger. They explicitly show unmeasured area coverage and actual material receipts, installed organs and structures. They do not invent a terrain percentage. Marine/deep themes use their site biome; the deep scene contains no sunlight. Native/alien textures and depleted cracks are distinguishable without relying on color alone.

Installed organs, project structures, marine structures and local paid growth influence the scene. Active environmental services pulse; suspended/lost/ended services are dimmed. Actual residents/industry support settlement silhouettes; `ruined` switches to broken walls. Physically located groups get creature markers; travel destinations do not. Occupation flags and daughter markers are separate from the tissue masks. Counts, controller and ecological extent are also readable in text. Decorative feature counts are bounded/symbolic, never additional game objects.

`node --test tests/living-area.test.js` is the focused gate (10 cases). It checks purity, Antarctic baseline, eating, conversion, inhabited cooperation, occupation/daughters, deep habitats, paused/reduced-motion budget, offworld fog, mask areas/escaping and ruins. No full campaign run or live save changes are required.
