# Player-facing knowledge contract

This is the shared-engine/UI boundary for Mind Continuity integration. Native
state is authoritative for commands and saves; it is not a player report.

`view.presentation` will provide:

- `mapSites`: static map geometry plus projected site facts. Unknown quantities
  are null, never zero. Unexplored places retain only the existing authored map
  geometry/identity needed for navigation, with no current simulation facts.
- `selectedSite`: the selected projected place, with `information` containing
  status, label, current, observedAt, receivedAt, age and source.
- `selectedDetail`: `current`, `report` or `unknown`. Only a currently coordinated,
  commanded own body receives `current`; foreign public observations still use
  the report surface. Do not pass report/null fields to old full-detail renderers.
- `actors`, `forces`: received/observed actor and force facts. A located force does
  not reveal its owner's private treasury, hidden plan or intended destination.
- `known`: current coordinated-body aggregates, including biomass, biomassRate,
  energySupply, energyUsed, attentionCapacity and attentionUsed. These are not
  authoritative totals over isolated/unreceived holdings. Dated quantities stay
  in their dated site reports rather than being added into a current total.
- `partial`: whether relevant holdings lack current shared information. Global
  physical/capital summaries must not reveal their fresh private changes.

Public Human agenda views preserve real actionable controls and player-paid
receipts at currently observed source and destination. Isolated contract rows use
last-received public state and disabled controls. No private actor plan or bank is
implied by the player's knowledge of an agreement.

## Existing raw-state display entry points requiring UI replacement

Line numbers identify the schema26 base `0e77bdb` and will move during edits.

- `app.js:118` sitesOnMap and `:119` map-selection fallback read raw site flags.
- `:164` build-location picker and `:166` selectedSite return raw site objects.
- `:202` project list reads raw native progress and reasons; disconnected supported
  local work must instead show its received report or a reconnect notice.
- `:220` anatomy count and `:238` Body/Landscape/Interior/physical-scale renderers
  receive raw selected and aggregate anatomy. Report mode needs its own surface.
- `:292` map memoization reads raw organs, owners, structures, vessels and forces;
  use projected map inputs so hidden mutations do not leak via markers or labels.
- `:299` local accounting reads population, industry, biomass, feedstock, organs,
  health, current rates, routes and reserves. Replace it in report/unknown mode.
- `:313` research hint uses global cortex inventory; use known connected cognition.
- `:316` relation sidebar reads raw actors; private investigation/assault timing
  and hidden actor facts require projected visible data.
- `:374` top resources read `state.biomass`, raw rate/energy totals and body counts;
  use `presentation.known` and label a partial network rather than summing secrets.
- `:390` operation draft filtering reads raw groups. Draft selection must use
  visible groups; final native operation validation still uses true state.
- `:204`, `:213`, `:461` logs and completion cues read state.log. Native isolated
  local actions must suppress immediate central notes; received experiences are
  presented only after actual contact/reunion. Existing known history remains.
- Modules called from the old selected-place panels may read raw state themselves.
  The report-mode boundary must prevent those panels from rendering at all.

This list is an integration audit, not a claim that the UI replacement is already
implemented. Engine projections must replace public facts, not decorate them.
