# v0.48 connected operations and progressive controls

## Changed behavior

- One collapsed form per physical goal replaces the universal thirteen-field form. Only rescue has a delivery pack, only corridor hold has artery/growth choices, only route-cut has witnessed departure, only feint has a response stop condition. Exact role/fuel/frontage control remains expandable.
- Suggestions are bounded portions of the selected body's already unreserved role/fuel inventory, rounded down, never inflated to a minimum. They are labeled **budgets, not quotes or success estimates**. Review remains the actual native quote gate and no quote is executed in the view hot path. Missing prerequisites are still native failures, not invented purchases.
- Fresh, available, actually returned reconnaissance can be explicitly attached to a matching target operation. Supply observations are offered with industrial raids; approach observations with breach/feint. Report age and target stay visible. Wrong-target, unreturned and stale reports are rejected on Review/commit. No combat, supply, information or cost bonus is granted.
- Operation receipts preserve report identity, target, purpose, observation/return times and qualitative signal. This historical provenance remains on the actual returning operation even if the finding later expires. Success is still native damage/goal resolution, survival and physical return, not clicking a report.
- Quote helper explains exclusive tissue/fuel reservation, lost alternatives, real losses, goal stop and withdrawal. Parent integrates `planetaryOperationalQuotePanel(q)` into the existing shared quote preview.

## Focused scenario mapping

`tests/planetary-operations-v048.test.js`:
1. Immutable earned `earned-supported-half-billion-v1` (SHA-256 `360c869d82a56b5c9330f17a2e3bbd58d49547179e49972e7637bfd50841fdb5`) → local paid supply reconnaissance → returned useful finding → explicit industrial raid → damage and physical return, same finding receipt, zero occupation and conserved mass. This is a bounded owner segment, not campaign replay. No territory, completion or support granted.
2. Separate branches reject nonexistent, wrong-target and stale observations.
3. Cheap rendered-form boundary verifies goal-specific fields, expandable exact controls, and zero-resource/no-inflation suggestions.

Existing twelve v0.47 operation scenarios remain the focused regression set for the unchanged lifecycle. Historical v0.46 broad-war failures are recorded separately in `PLANETARY-WAR-v047.md`; this change does not recast them as passed.

Verification on the final focused implementation: v0.48 connected operations **3/3 pass**; v0.47 lifecycle regression **12/12 pass**. Recon/raid test uses genuine existing source attention after native knowledge-demand wiring, no mocked row factor or supply assistance. Browser layout/interaction acceptance is owned by the release lead and is not claimed by these module tests.

## Fully controlled industrial frontage correction

The connected geological browser preflight exposed a real native contradiction: the local supply observation correctly showed surviving industry at a fully controlled theater, but extraction raids inherited conquest's remaining-hostile-area gate. Extraction raids now require surviving actual industry and physically supportable frontage, independently of controlled territory. Standard conquest retains its original area gate. A focused authored boundary exercises paid raid → native return with unchanged controlled area, preserved mass, and no-industry denial. Final v0.48 operation tests: **4/4 pass**.

## Connected browser supplement

`scripts/planetary-connected-browser-v048.mjs` and `scripts/helpers/planetary-connected-v048.mjs` use immutable geological input `a6034d5255ec599160d29fadfde1876e17768182ae3d422f7068790b50497ed7`. One paid local as_south quick supply reconnaissance returns after **30.25 native seconds / 121 full-engine 0.25-second steps**, with original background work retained and no grants. The script preflight passed with exact restore, two valid quotes and command roundtrips. Separate paused UI branches review/commit/reload the finding-linked extraction raid and native supply→feed recipe; the latter omits already-unneeded conquest entirely. CI alone captures the two actual 1440px screenshots. No browser execution is claimed by the native preflight; neither browser branch claims full operation completion.
