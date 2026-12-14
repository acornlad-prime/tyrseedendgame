# Paid body plans integration

Exports:
- `bodyPlansView(s, view, api)` from `src/body-plans.js`, returns the selected body's four plans; attach as `view.bodyPlans`.
- `bodyPlansAction(s, action, payload, api)`, returns `null` for unrelated actions. Route `life-world-body-plan-*` actions here.
- `bodyPlansPanel(s, view)` from `src/body-plans-ui.js`, render inside the body tab. Buttons use the existing `data-life-payload` JSON convention.

Required API:
- `command(s, action, payload)`: existing state-local native `act`. Explicit construction actions invoke it on an isolated clone to preflight complete packages. Rendering never invokes it. Do not wrap this in external logging, network writes or UI side effects.
- `bodyPlanOrganQuote(s, id, siteId)`: `{ cost, disabledReason, sourceId? }` using actual `costFor` and `buildReason` at exactly `siteId`. Unknown organs/sites must return a blocker. Default funding source is the target site. Every sequential build requotes after the prior native build has reserved space/attention and escalated price.
- Pass the already-computed `view.lifeBody` for the same target site: its options supply specialization quotes and blockers. No specialization quote hook is required. Without that view the module computes `lifeBodyView` once for all four plans; never invoke the aggregate view recursively.
- Existing `authorityReason`, attention and other life-body API fields should remain available.
- Optional `bodyPlanTerrainReason(s, planId, siteId)`: additional authoritative profile blocker. Existing `hungerMarineHabitat(...).sunlight === false` already blocks the Fan.

Actions:
- `life-world-body-plan-build`, `{ id: 'fan'|'citadel'|'caravan'|'mesh', siteId, maxCost }`. `maxCost` must be a finite nonnegative number from the displayed construction quote. A higher current cost refuses the whole package without spending.`
- `life-world-body-plan-specialize`, `{ id, siteId }`; delegates to existing `life-body-start` using its specialization ID and exact target site.

No state initializer, tick hook, restore hook, version bump or effect hook is needed. This is an interaction layer over actual ORGANS and BODY_SPECIALIZATIONS. Fan = sun-fan; Citadel = fortress-ring; Caravan = folded-caravan; Mesh = exchange-mesh.

## Transaction and limits

Preview first checks authority, research and actual missing organs. Blocked or complete packages do not allocate a candidate state. Eligible previews use disposable shallow site records and a project list with synthetic pending reservations solely for read-only native quotes; they never execute commands, clone the full save or persist these reservations. Sequential quotes therefore see prior preview spending, escalating organ counts, attention and anatomy commitments. The final native preflight remains authoritative and may reject additional action-level blockers.

Construction executes existing commands on a structured clone. If any command fails, the original state is untouched, including reserves, stats, logs and pending work. On complete success, the exact candidate native state replaces the root state's fields. There is no replay and no persistent spending mandate. Native state aliasing (including fleet body references) is preserved by structured cloning. Callers should not retain child-object references across an action, consistent with ordinary action/view refresh flow.

Installed alternatives and actual pending build projects satisfy the construction checklist, but pending work does not qualify for specialization. Choices follow each authored need's organ order, selecting the first currently allowed native quote. This is not an optimizer or an automatic support-tree builder. Missing research, additional installed supporting anatomy, local space/support, attention, territory, peer transit and funds may block the package with the authoritative reason. Install support or finish existing work, then review again. A blocked package may show a partial proposed list; it explicitly spends nothing.

Specialization is a separate action after prerequisite installation. Its current native quote includes actual resident protection and continuing dependencies; its own native checks and paid jobs remain authoritative. No temporary class, duplicate multiplier, free installed organ, automatic specialization or auto-spending is introduced. The existing specialization description exposes its actual compromises. The lightless deep does not advertise or allow Fan sunlight benefits.

## Focused verification

`node --test tests/body-plans.test.js` (12 tests). Covers native reserve debit and price escalation, no effects before real work, native restoration, pending deduplication and pure views, failure rollback, foreign authority, explicit-site isolation, exact existing specialization dispatch and resident costs, all four real organ packages, alternatives, peer and marine blockers, unknown actions, and unmet research. Full suite deliberately not run in this isolated worker.

## Measured render cost

On `/workspace/shared/v023-earned/stellar-opening.json`, restored at cinderbelt (226,114 serialized bytes), paired batches of ten body-plan views using actual engine buildReason/costFor quote hooks measured approximately 59.7 ms/view before this optimization and 1.85 ms/view after. Native commands executed per render fell from four to zero. These are local microbenchmark observations, not a universal performance guarantee. Tests additionally prove view reuse, zero clone/command rendering, exact preview/native package prices and rejection of an increased quote beyond the reviewed ceiling.
