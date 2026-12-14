# Limited conflicts — v0.22 integration

This is an objective-and-settlement layer, not another war simulator. It reuses ordinary government, military, transit, water, institution and regional-development commands. There are no new treasuries, residents, force groups, income or construction rates.

## Files and exact root hooks

- `src/evolution-conflicts.js`: exports `createEvolutionConflicts(s)`, `restoreEvolutionConflicts(raw,s,legacy)`, `evolutionConflictsAction(s,action,payload,api)`, `evolutionConflictsTick(s,forecast,dt,api)`, `evolutionConflictsView(s,api,forecast)`, `evolutionConflictsHistory(s)`.
- `src/evolution-conflicts-ui.js`: exports `evolutionConflictsPanel(s,view,helpers)`. Receives `view.evolutionConflicts`; uses existing `data-life-payload` buttons. No new app listener, CSS import or top-level tab is needed. Display inside existing Relations/Life content. It returns empty HTML until a relevant real claim is encountered.
- State: `s.evolutionConflicts = createEvolutionConflicts(s)`.
- Save: restore after governance, forces, institutions, dominion and regional development. For pre-schema21 saves pass `legacy=true`, yielding empty histories. Native schema21 must include the exact validated record.
- Tick after the existing forces, institutions, governance, dominion and regional development updates, ideally in the final connected-world hub. The layer observes actual results and does not need attention, work allocation, service demand or resource-allocation hooks.
- Route the `life-conflict-` prefix before generic `life-` fallthrough, using the existing `campaignApi.command` ordinary-command bridge.
- Add `conflictOperationReason: evolutionConflictsOperationReason` to `campaignApi`. The modified `forces.js` calls this pure hook from canonical operation validation, including AI plans before their ordinary recruitment/launch. It blocks only the named actor’s non-defensive attack on the exact protected nursery, and the player’s non-defensive attacks from that nursery into that actor’s territory, while the real paid 180-second pause survives.
- Add `conflictWorkCompleted: evolutionConflictsWorkCompleted` to `campaignApi`. The one-line change in `dominion.js` calls it immediately after a reconciliation actually transfers 100 compensation and restores civic authority. Exact job identity is checked; canceled or replaced jobs cannot satisfy the objective.
- Include `evolutionConflictsHistory(s)` in the life history/ending history aggregation. It is a plain string array, and never changes the original ending.

`api.command`, `api.home`, `api.forecast`, `api.authorityReason` and `api.note` are the existing campaign API. No new generic command receipt system is required. Newly funded ordinary projects/operations/agreements are identified through before/after identity sets; synchronous payments are tied to the exact agreement or named attacker. Dominion completion is the one necessary durable callback.

`forces.js` also exports `withdrawNegotiatedOperation(s,operationId,conflictId,api)`. The conflict module calls it directly only after an accepted real 60-biomass diplomatic transfer. The helper checks the exact paid conflict, actor, target and deadline, then calls the existing canonical conclusion logic. Unused support travels with surviving groups, real casualties and damage remain, returning groups follow ordinary journeys, and neither Mother-repulsion nor Directorate assault-victory credit is awarded for negotiation.

## Five materially different claims

1. **Water access:** a real breached Saint Orison water-service agreement. Pay its exact compensation to the Cities through `agreement-compensate`, optionally grow an ordinary paid collector at the contracted source, then prove thirty seconds of actual filtration service. Civic population and government are untouched.
2. **Voluntary evacuation:** actual fighting or Leth’s recorded shelter failure at an inhabited Free Cities site. `institution-sponsor` creates an ordinary 36-local + 54-civic convoy. Only the exact project’s actual arrivals count; disappearing residents, protected cohorts, forced rule and nonconsenting destinations do not.
3. **Nursery protection:** an actual hostile operation against an installed paid nursery. Either `operation` commits real local defenders, 60 support by default, two attention and a 50% withdrawal threshold, or a willing civic commander accepts one ordinary 60-biomass diplomatic delivery and a 180-second, actor/site-scoped pause. Relations below −45 or continuing player attacks cause refusal. No army strength threshold is needed for the paid settlement, so a weaker defender can preserve one nursery without conquest. A defense interval is not victory while an attack remains. Loss of the original nursery fails the claim permanently.
4. **Passage:** a real independent/entrusted daughter withholding transit, with a real waiting player group in an adjacent body. `daughter-compact` transfers 60 under the ordinary trust/grievance consent rules, then `group-move` undertakes the actual paid journey. The exact group must arrive; her holdings and authority remain hers.
5. **Restitution:** a real inhabited player occupation with a recorded prior civic owner. `dominion-reconcile` costs 160, returns 100 to that owner only when its actual work completes, and restores government. The original access agreement must work again. Existing infrastructure/ecology damage requires a separate `regional-development-start` reconstruction, with the normal 180-player + 80-civic contribution, shared work, consent and upkeep. The damage ledger is retained.

Every claim progresses through a plain-language demand, an explicit warning, actual funded actions and thirty uninterrupted seconds of verified outcomes. The player explicitly confirms the final limited settlement. Refusal/withdrawal grants no victory or refund; paid underlying projects and their people keep their real locations. A paid truce cannot be canceled or renewed through repeated clicks. Adding a defensive watch does not erase its terms. One retained record per kind/place/actor (maximum 48) prevents repeating authored claims to farm benefits; retained receipts and losses survive conclusion.

## Prepared browser scenario (not earned gameplay)

`tests/helpers/evolution-conflicts-fixtures.js` exports `prepareNurseryConflict({refuse:false})`. It sets up existing actors/places and funds real initial anatomy/groups from prepared reserves. It then launches a legal Directorate operation and discovers the resulting objective. The returned save passes baseline schema20 native restoration. After integration it automatically uses `createGame()`'s schema21 and other subsystem initialization; do not manually set the version.

From the integrated checkout:

```js
import { writeFileSync } from 'node:fs';
import { prepareNurseryConflict } from './tests/helpers/evolution-conflicts-fixtures.js';
import { restoreGame } from './src/engine.js';
for (const [name, refuse] of [['prepared-limited-pause', false], ['prepared-refused-pause', true]]) {
  const { state } = prepareNurseryConflict({ refuse });
  restoreGame(structuredClone(state)); // Required: validate final integrated schema first.
  writeFileSync(`/tmp/${name}.json`, JSON.stringify(state));
}
```

Import through the normal save-import UI. In Relations/Life, open Limited aims → Keep this nursery alive → Hear the exact terms → Ask the commander for a local pause → Pay 60 and agree the local pause. Check the actual 60 debit/credit, withdrawn operation, surviving paid groups returning with unused support, unchanged ownership/population, and 180-second local deadline. Let normal game time supply thirty safe seconds, then confirm the limited settlement. An approaching operation at another front remains unaffected.

For the refusal save, Directorate relation is −70. The local-pause button is disabled with the refusal condition. No reserve, force, authority or status changes merely from hearing it. Ordinary diplomacy or actual defense remains available. This is deliberately labeled prepared scenario coverage, not campaign progression earned through play.

## Focused verification

- `node --test tests/evolution-conflicts.test.js`: 13 focused checks, including all five claims, actor consent, paid arrivals, continuous-service proof, actual combat casualties/tissue damage surviving a later settlement, atomic refusal/repeated clicks, exact cancellation-resistant reconciliation receipts, site-scoped launch rejection, truce expiry, defensive-watch continuity, native-save validation and pure progressive UI.
- `node --test tests/forces.test.js tests/dominion.test.js tests/strategic-operations.test.js`: existing focused force and strategic checks.
- Root must additionally verify the final schema21 integration, API callback wiring and browser scenario. No browser pass or full campaign run is claimed by this isolated stream.
