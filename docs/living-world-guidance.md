# Living-world guidance integration

Read-only projection; no save field, tick, progression gate or authored dialogue changes.

1. Build the existing views, then set `view.livingWorldGuidance = livingWorldGuidance(state, view)` from `src/living-world-guidance.js`. Or let the UI compute it on demand. Empty microbial starts return no content.
2. Render `livingWorldGuidancePanel(state,view)` near the current objective, with the existing crisis/event controls still visible. It lists at most three pressures and three recorded local consequences.
3. Pass `encounteredLivingWorldView(state, view)` to `hungerMindsPanel`. The current source view includes named offers for unencountered households; this helper removes those offers. It does not change character text.
4. Wrap the four new Life panels with `progressiveLivingWorldSection(state,view,'communities'|'minds'|'ambitions'|'ocean',panelHTML)`. Keep the existing enclosing IDs (`life-world-communities`, etc.). The wrapper adds a closed native details element and leaves selected urgent/action-ready notices outside it. Existing DOM morphing should preserve keyed details openness.
5. Body plans can use the same wrapper with system `body` and an enclosing `id="living-world-body-plans"`. Body guidance is for installed/pending or ready-to-fund plans, not the full catalog.
6. Import the scoped CSS in the main stylesheet (or index). All modules are copied by the normal static build.
7. Guidance buttons use existing `data-tab`, `data-section`, and `data-inspect-site` navigation, never dispatch simulation actions. Immediately after rendering that navigation, call `openLivingWorldSection(document,navigation.section)` before `revealPlanningTarget`. Also call it from the existing `data-scroll-target` handler: the wrapper is one level deeper than the old `:scope > details` lookup. Keyboard activation uses native buttons/details; summaries contain text only.

Pressure order: threatened continuing lives; interrupted paid work; current human decisions; other funded work or evidence still needed. Pausing marks supplied work as paused but does not disable decisions. Blocked reasons are preserved, even while paused. Receipts are scoped to the selected discovered place and bounded to the three newest qualifying records. No elapsed-time milestones or invented prior-state comparisons are used. Ocean guidance names only already-paid or surveyed habitats, and never uses encounter hooks. No arrival content is introduced.

Limits: Guidance is a triage list, not a replacement for the existing campaign objective or all crises. It does not independently requote actions; reviewed panel controls remain authoritative. The unknown-offer safeguard applies to the new mind panel when the root applies the helper. Existing legacy panels retain their own unfolding rules. Ocean additions should preserve the current jobs/habitats/offers view contract or update this projection alongside it.
