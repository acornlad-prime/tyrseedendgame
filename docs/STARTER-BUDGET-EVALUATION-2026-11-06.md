# Starter preparation and force/fuel evaluation

## Scope and status

Implemented read-only starter preparation and force-cost presentation. The native gates, payment arithmetic, combat outcomes, timing, profile ratios and existing assault form defaults are unchanged. A native minimum is an admission threshold, not a safe fuel allowance or evidence that a particular army will win.

This follows the earned observations in `PLAYTHROUGH-UI-PACING-FINDINGS-2026-11-06.md`: approximately 20 kt carried against a 36.4 t minimum; Kourou's default approximately 2.255 Mt fuel requirement versus a reviewed 5 Mt assault / 500 kt infiltration / 2 Mt boundary force with a 1 Mt pack and approximately 169 kt minimum; and the arrived army → working refit → finite seed harvest → neural pair → membrane chain.

The measurements below are **new authored current-state quote evaluations**, not a replay of those observations. `tests/helpers/planetary-starter-authored.js` explicitly authors source biomass and a historical paid-body import ledger, uses the native restore owner, and checks mass conservation. It does not claim that the fixture is an earned campaign. No ticks, live battles, forecasts, construction or harvest are run. Each quote is checked for immutable state.

## Current measured values

Run `timeout 60s node scripts/evaluate-starter-budgets.mjs` for the full JSON with exact payloads and native breakdowns.

- **Local foothold:** authored 10,000,000 kg mobile body and 80,000,000 kg field fuel. Existing half-assault/quarter-boundary/quarter-fuel form defaults select 1,000,000 kg assault, 375,000 kg boundary and **20,000,000 kg (20 kt) carried fuel** for 68.75 km². The native minimum is **36,099.447513812156 kg (36.099 t)**; the pack is 554.025 times the minimum and leaves a 19,963,900.55248619 kg carried margin. The force floor is 30,937.5 kg, but the 36,099.4475 kg work allowance is larger. Native work is 175.02762430939225 seconds with no inter-theater approach. This demonstrates stock tied up in the pack, not a recommendation to use the minimum.
- **Kourou named target, authored same snapshot:** 300,000,000,000 kg mobile body with stated mature roles and 8,000,000,000 kg field fuel. Existing defaults select 80 Mt assault, 10 Mt infiltration and 10 Mt boundary with a 2 Mt pack. The **2,250,000,000 kg (2.25 Mt)** minimum exceeds that pack by **250,000,000 kg (250 kt)**. The refusal remains intact. This is not the historical 2.255 Mt snapshot.
- **Kourou deliberately reviewed alternative on that same snapshot:** 5,000,000,000 kg assault, 500,000,000 kg infiltration, 2,000,000,000 kg boundary and a 1,000,000,000 kg (1 Mt) pack. The native quote accepts 60 km² at **168,750,000 kg (168.75 kt)** minimum, leaving **831,250,000 kg (831.25 kt)** carried margin. The pack is 5.9259 times the minimum. The force floor sets this minimum. The native work-only estimate is 0.02475 seconds with no inter-theater approach in this authored setup; this is not a complete battle, arrival or victory estimate. Enemy outcomes were not exercised.
- **Combat-only arrived body:** authored 1,000,000 kg body with 900,000 kg assault, 100,000 kg boundary, 100 kg reserve and 1 kg field fuel. Feeding, freight and synaptic roles are all absent. The native balanced refit moves 700,000 kg and costs **14,000 kg fuel**, exposing a **13,999 kg shortfall**. The protected reserve floor is **3,600 kg**, with a **3,500 kg deficit just to reach that floor**. A 10,000 kg growth request therefore needs another **13,500 kg reserve in total**, not merely 10,000 kg. Harvest remains unquoted behind missing working roles; no imaginary refit, future output or distant reserve is credited.
- **Fuel-starved working body:** authored 1,000,000 kg balanced body with 1 kg fuel. Harvest's native deployment cost is **1,000 kg** plus **900 kg retained maintenance**, requiring **1,900 kg local fuel** and exposing a **1,899 kg shortfall**. The retained 900 kg is not a second immediate debit. Future processing fuel and continuing maintenance remain additional real operating costs.

## Player-facing behavior

`planetaryStarterBudget` asks for two current native quotes only: a balanced working-role refit and an editable finite seed cap. The example cap is one tenth of current mobile tissue bounded to remaining source; it is explicitly not a sufficient startup allowance. No order is placed and no existing draft is filled or replaced. An active seed harvest is shown as already paid instead of offering a replacement from this panel.

The preparation checklist shows actual reserve, its protected floor and any deficit, spendable reserve, separate field fuel, finite unprocessed source, missing mature working roles, current shared processing, paid incoming cargo and current attention-component demand/capacity. Existing neural and membrane controls remain separate. A paid membrane's status is not equated with its source-absorption or campaign gate completion. There is deliberately no speculative whole-chain price before later native quotes are available.

`planetaryForceBudgetPanel` explains the native force-size floor versus work allowance, outward/return travel and its included recurring-condition allowance, and optional breach/rescue fuel. It also shows how much current source fuel is committed and what remains, without confusing reserve with field fuel. Runway uses the source's **current pre-departure full-holder bill**, not a fabricated post-departure bill. The selected force and fuel are never automatically reduced.

Native refit, growth and harvest quotes preserve already-computed budget fields when insufficient funds cause refusal. Unlearned roles, missing access, unresolved decisions and other earlier gates still refuse without invented costs. Growth shortfall includes any existing deficit below the protected floor. Native assault quotes retain their current minimum and new breakdown even when the pack or exact local allocation is refused.

## Integration hooks

1. In `planetary-invasion.js`, import `planetaryStarterBudget` from `./planetary-starter-budget.js`. Add `starterBudget: detail(t.id) ? planetaryStarterBudget(s,t.id,api) : null` to each theater projection. It returns null where there is no body. Respect existing selected-theater detail scoping.
2. In `planetary-invasion-ui.js`, import `planetaryStarterBudgetPanel` from `./planetary-starter-budget-ui.js`. Render `planetaryStarterBudgetPanel(v,t)` once for the selected theater, before the current cognition/manual orders. The helper uses existing `data-invasion-form` / `data-invasion-review` controls, so review freezing, revalidation and explicit commitment remain owned by the existing pipeline. No app or engine action is added.
3. Optionally replace only `assaultFields`' existing default arithmetic with `planetaryAssaultStarter(t,{includeArea})`. It intentionally returns the same half assault/infiltration, quarter unassigned boundary and quarter fuel values, with the same frontage. This makes the fixture evaluate the exact shared form defaults rather than a duplicate formula. Do not overwrite retained drafts.
4. In `planetary-preflight-ui.js`, import `planetaryForceBudgetPanel` from `./planetary-starter-budget-ui.js` and render `planetaryForceBudgetPanel(preview,view)` in the current precommit panel. Keep the existing selected fuel/minimum/margin line. This helper adds cost basis, source share and reserve distinction, not another payment.

## Coverage mapping and remaining gaps

Content: starter logistics, current-local budget refusal, assault force-size/fuel quote disclosure. Reusable authored checkpoint: `tests/helpers/planetary-starter-authored.js`. Bounded read-only scenario: `scripts/evaluate-starter-budgets.mjs`. Focused tests: `tests/planetary-starter-budget-v066.test.js` (nine cases), plus four directly affected existing native metabolism checks.

The coordinator should add this mapping to the shared campaign catalog. No new gameplay system or balance rule is introduced. There is no earned combat/pacing result for these alternatives and no complete preparation-chain affordability prediction. Existing colony, neural and membrane owners retain their separate controls and costs.

Passed: nine focused starter/quote/UI tests, read-only evaluation, syntax checks; four existing native tests matching `allocation and paid genetic expressions|an existing paid mature checkpoint|finale material export|holding and cancelling native work`. Tests include exact legacy assault arithmetic for local/cross-theater/phased-breach cases, no mutation, refusal metadata, protected-floor deficits, active-harvest preservation, safe escaped rendering and unchanged form defaults.

Not run here: build, browser acceptance, full campaign, full historical suite or broad restore sweep. Parent integration must validate the actual form hooks, edited/repeated review flow, deferred theater projection and retained drafts at the coherent release checkpoint. Do not present this module's isolated tests as deployed browser acceptance.
