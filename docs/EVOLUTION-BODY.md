# v0.22 embodied adaptations

This stream owns `evolution-body.js`, `evolution-body-ui.js`, the focused test and prepared fixture helper. It does not change the engine, existing organ inventory, ownership, anatomy space, people, audio or global UI. These are paid transformations of the existing sensory surfaces, with one exclusive adaptation per real site; existing `lifeBody` arrangements continue to coexist.

## Playable choices

All three paths have two reversible, paid stances. Starting, replacing, changing stance and dismantling are local jobs paid in full up front, with local energy and one attention allocated by the central forecast. Cancellation refunds only the unused fraction to that same body. Replacement preserves the old adaptation until completion, then retires its paid capital. A loss destroys both committed work and installed capital once, retaining receipts. Stance costs become part of that body's paid capital; dismantling costs are expended, without salvage.

- **A skin that tastes the watershed:** requires real wet ground, a sense cluster and two installed feeders/reefs. Open pores add 2 energy and 0.55 local regeneration/s, but cost 1.6 upkeep, 35% gathering, 3 defense and 45% relocation speed. Closed pores have 3 defense and 0.8 upkeep, but lose exchange/renewal and cost 40% gathering, 15% construction and 25% relocation speed. It can distinguish actual local depletion only when open. Feeding-policy, ecological and ground limits still govern renewal.
- **A skeleton that hears pressure:** requires a sense cluster, two armored organs and a nerve chamber. Interlocked plates give 10 defense for 2 upkeep, 30% gathering, 20% construction and 50% relocation speed. Vented plates give 3 energy, 2 defense and 15% faster construction for 1.2 upkeep, 10% gathering and 25% relocation speed. The actual damaged body's pressure sensation changes; venting restores surface contact while sacrificing eight defense.
- **A thought held between hearts:** requires two sense clusters, a nerve chamber, route organ and actual local heart; binds one explicit neighboring healthy heart with a sense cluster and an authorized two-way route. Shared mode gives 5 freight capacity and 25% faster construction for 2.4 upkeep, 25% gathering, 3 defense and 15% relocation speed. Folding inward gives 1 defense and 10% faster construction for 1.1 upkeep and 10% gathering. Folded mode works without the remote endpoint. Rebinding to another heart is full paid replacement. Only route pulse/load is sensed; no other mind's thoughts, residents or reserves become accessible.

Prices are 92/112/140 biomass and 75/90/105 seconds respectively. Stance changes cost 18/20/22 biomass and 20/24/25 seconds. Actual residents and continuing agreements/settlements/services/docked vessels add protective material, duration and energy costs. Civic ground requires a named infrastructure permission; ordinary completion/expiry retains that consent, while withdrawal suspends benefits. Existing current permission can be rebound through the renewal button. Another mind's anatomy cannot be appropriated.

All dormant tissue retains **every drawback**, including upkeep, negative defense and below-one multipliers. Starting and cancelling a replacement cannot hide those costs. Missing organs, damage below half health, withdrawn consent or a broken named route suppress positive effects. Lost and separately controlled bodies grant no effects. No cargo, pending growth, inferred neighbor or off-map asset counts as installed anatomy.

## Exact integration contract

Lifecycle and presentation:

- `s.evolutionBody = createEvolutionBody(s)` after normal creation.
- `s.evolutionBody = restoreEvolutionBody(raw.evolutionBody, s, raw.version < 21)` after sites/governance/ordinary body restoration. Native missing or malformed state throws; legacy creates an empty receipt history without gifts.
- Dispatch prefix `life-evolve-body-` to `evolutionBodyAction(s, action, payload, campaignApi)`.
- Tick `evolutionBodyTick(s, forecast, dt, campaignApi)` after the central allocation; tick never spends energy or advances unallocated work.
- Add `evolutionBody: evolutionBodyView(s, campaignApi, forecast)` to the view.
- Render `evolutionBodyPanel(s, view, helpers)` within Organism/Life. It returns empty until local anatomy or paid history makes it relevant. It uses existing panel classes and native `data-life-payload` buttons, so needs no stylesheet or event subsystem.
- `evolutionBodyHistory(s)` returns cloned primitive receipt summaries for existing history/ending consumers; do not silently incorporate them into a pre-existing original ending ledger after it is sealed.
- `evolutionBodySenses(s, siteOrId, forecast)` is a pure situated narrative for any existing body narrator. It changes for actual health, maintenance brownout, installed anatomy, current stance, exhausted feedstock, route loss, paid work and separate authority. Hidden sites return null.

Central work:

- `evolutionBodyWork(s)` returns only `s.evolutionBody.jobs` with `status === 'building'`. Jobs expose `id`, `siteId`, `adaptationId`, `kind`, `progress`, `duration`, `energy`, `attention`.
- Allocate these jobs under the existing `adaptations` attention/work priority and add their attention to used attention.
- Pass `evolutionBodyWorkReason(s, job, campaignApi)` to ordinary `runJobs`; write `{rate, reason}` into `forecast.evolutionBodyRates[job.id]`.
- Terminal job statuses are `completed`, `cancelled`, `lost`. Selected-work waiting should identify the actual job and stop at one of these statuses. Fractional allocation progresses even when its diagnostic mentions limited energy.
- `evolutionBodyBusy(s, siteId)` guards starting other anatomical reshaping. The new action already blocks existing life-body work, ordinary delegate/reabsorb/molt, regional movement, strategic withdrawal and descendant change. Root must add the reverse guard to those existing start paths so their later commands cannot occupy the same changing sensory tissue.

Central effects:

`evolutionBodyEffects(s, siteOrId)` has exactly the same neutral values and field semantics as `lifeBodyEffects`: additive `supply`, `maintenance`, `regeneration`, `defense`, `transport`; multiplicative `gatherMultiplier`, `projectMultiplier`, `relocationMultiplier`. It safely returns neutral values without new state. Merge these two effect objects once in the shared body-effect helper:

1. Add supply and maintenance to local energy and to the separate `defenseAt` maintenance calculation; clamp final supply/defense nonnegative as usual.
2. Multiply gather capacity before ordinary feedstock/energy bounds. Add regeneration multiplied by maintenance factor before existing policy/ecology/ground bounds.
3. Multiply only ordinary paid organ/creature project progress. Do not multiply allocation or capital costs.
4. Add transport in the existing actual edge-capacity calculation; both directions share the real budget.
5. Multiply regional packing/installation progress, not transit rates. Transit still consumes actual shared freight.

Actions use ordinary `authorityReason`, `projectReason`, `attention`, `usedAttention` and `note` hooks. No new campaign API economy is needed.

## Prepared native-save browser scenario

`scripts/helpers/evolution-body-fixture.mjs` exports `preparedEvolutionBodyFixture(stage)`, where stage is `choice`, `installed` or `withdrawn`.

These are explicitly **prepared** test states with seeded real organ costs, reserves and knowledge, not earned playthroughs. The helper never touches storage, starts a browser or changes a live save. It uses the actual paid action and allocated-work tick for completed/withdrawn stages, retaining native receipts. It passes the existing schema20 restore plus this stream's strict restore; after root's schema21 integration, ordinary `restoreGame` must validate the combined state before browser import.

Example after merge:

```js
import { writeFile } from 'node:fs/promises';
import { restoreGame } from './src/engine.js';
import { preparedEvolutionBodyFixture } from './scripts/helpers/evolution-body-fixture.mjs';
const state = preparedEvolutionBodyFixture('choice');
const checked = restoreGame(structuredClone(state));
await writeFile('.qa/prepared-embodied-choice.json', JSON.stringify(checked, null, 2));
```

Native UI flow: import choice, open Organism/Life at Glasswater marsh, choose one of the three adaptations, check the local debit and work rate, wait for completion through normal controls, change stance, cancel a partially paid change, then dismantle. The installed/withdrawn fixtures are useful for inspecting final views and history without claiming the UI earned them. Test a narrow/mobile viewport and keyboard access through the same controls. A bound nerve route can be inspected by the real marsh/hollow endpoints; modifying it for a broken-route test must remain explicitly prepared.

## Verification boundaries

Focused command:

```sh
node --test tests/evolution-body.test.js tests/life-body.test.js tests/experience-body.test.js
```

Coverage includes all paths and stances, exclusive replacement, exact refunds and irrecoverable dismantling, full retained dormant drawbacks, consent expiry/withdrawal/renewal, no alternate-route substitution, paid rebinding, folded recovery from route loss, real inhabitants/services, damage/brownout/exhaustion, hidden geography/private-data boundaries, pure escaped progressive UI, separate sites and completion order, loss/recolonization, valid prepared native fixtures and forged receipt rejection. These checks are prepared subsystem evidence. Parent integration owns central energy/effect wiring, native schema21 import, normal action/wait dispatch, browser review and campaign balance.
