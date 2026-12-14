# Regional consequences, v0.22

## What is playable

Four bounded chains carry consequences through **actual reciprocal neighbors**:

1. Glasswater marsh → Northwater reservoir → Saint Orison. Removed reeds or ecological damage reduce downstream water pressure, regeneration and existing industry.
2. White quarry → Saint Orison → Orison Coast. Lost cooling machinery reduces existing workshop and cold-chain capacity. Mineral stock never regrows.
3. Old Rainwood → Nine-River Granary → Lowwater Commons. Lost canopy or damaged ecology sends runoff through irrigation into flood gardens.
4. Unlit Archipelago → Orison Coast → Lowwater Commons. Damaged tidal margins expose seawalls and then inland gardens to surge/backflow. The evacuated islands remain uninhabited.

Each chain offers two paid responses. An interception at the first receiver contains 70–75% of that particular disturbance locally and sends a smaller disturbance onward. A terminal response contains 90% locally while leaving the upstream place’s problem unresolved. These are practical responses to a changed neighboring place, not alternative local-frontier lifestyles.

The first water/cooling/runoff/surge cycle has a real authored delay. One pending cycle per hop coalesces later changes without an unbounded event queue or indefinitely postponing the first arrival. The second receiver waits for the first receiver’s changed outflow. Recovery follows the same delay. This is a bounded cycle model, not individual parcel tracking.

Source pressure comes only from ordinary actual stripping receipts, source ruin, and existing regional ecological/infrastructure condition. Existing *maintained* source assets in life-world, experience-world, campaign-frontiers, and institutions can contain part of the outgoing problem. Their own authoritative effect hooks decide whether they are functioning. No additional output or payment is simulated for these assets.

Stripping leaves a minimum scar: new care can contain runoff or cooling loss but never recreates the old habitat, digested machinery, or mineral stock. Repairing ordinary regional ecological/infrastructure damage genuinely lowers the source pressure. No population, feedstock, ownership, faction treasury, or invented production pool is written by this subsystem.

## State and safety

- State: `s.evolutionRegions`.
- Four fixed records, two fixed receiver states per record, at most 64 paid response receipts, at most 120 history rows.
- `jobs` includes all paid receipts. Statuses: `building`, `active`, `suspended`, `cancelled`, `withdrawn`, `lost`.
- Only `building` is shared construction work. `active` and `suspended` are completed, maintained projects with `progress === duration` and non-null `completedAt`.
- Capital is paid once from the exact response site. Construction reserves shared terrain room and needs ordinary energy and attention.
- Completed work initially suspends until the first full local upkeep/service allocation. Tick credits the already-debited upkeep; it never debits a second time.
- Shared allocation may be fractional. Positive fractional rates advance the matching fraction of work even when an explanatory limitation is present.
- Missing upkeep, energy, or civic consent suspends interception immediately. Authority changes or root loss permanently lose paid work; it cannot silently pass to another mind.
- Canceling construction refunds only its unfinished fraction to the original commanded reserve. Ending a completed response has no construction refund.
- Fresh/legacy records grant no effect, body, stock, people, research, footprint, or history. A later genuine tick can observe preexisting world damage and start its first traveling cycle.
- Native restore rejects unknown fields, authored-cost substitutions, cross-place response IDs, forged topology, invalid/future times, unsupported completion/upkeep, duplicate live assets, and malformed history receipts. It reconstructs no definitions from the save.

## Root integration contract

`src/evolution-regions.js` exports:

- `createEvolutionRegions(s)`
- `restoreEvolutionRegions(raw, s, legacy = false)`
- `evolutionRegionsAction(s, action, payload, api)`
- `evolutionRegionsTick(s, forecast, dt, api)`
- `evolutionRegionsView(s, api, forecast)`
- `evolutionRegionsHistory(s)`
- `evolutionRegionsWork(s)`
- `evolutionRegionsProjectReason(s, job, api)`
- `evolutionRegionsBiomassDemand(s, siteOrId)`
- `evolutionRegionsServiceDemand(s, siteOrId)`
- `evolutionRegionsSpaceReserved(s, siteOrId)`
- `evolutionRegionsEffects(s, siteOrId)`
- `evolutionRegionsSiteDescription(s, siteOrId)`

`src/evolution-regions-ui.js` exports `evolutionRegionsPanel(s, view, helpers)`.

### Exact allocation and simulation hooks

1. Initialize after the ordinary world exists. Restore after ordinary life/experience/frontier/region/actor state, using `legacy = raw.version < 21`. Register `evolutionRegions` in schema21. Do not pass `legacy=true` for native missing/invalid records.
2. Add `evolutionRegionsWork(s)` to shared attention and local construction queues. Every job contains `id`, `siteId`, `energy`, `attention`, `duration`, `progress` and `startedAt`. Use `evolutionRegionsProjectReason(s,j,campaignApi)` for work gating. Publish allocation as `forecast.evolutionRegionsRates[j.id] = {rate,reason}`. A `rate` is a 0–1 fraction of elapsed work.
3. Add `evolutionRegionsServiceDemand(s,site)` to ordinary local service energy demand.
4. Add `evolutionRegionsBiomassDemand(s,site)` to the same opening-reserve allocation sequence as other maintained assets. Publish the **rate actually allocated** in `forecast.siteRates[site.id].evolutionRegionsUpkeep`. Include it in every aggregate biomass rate, upkeep debit, post-upkeep availability calculation, political funding reservation, and freight spendable balance. Debit it exactly once in the main step.
5. Invoke `evolutionRegionsTick` after the central debit and after existing source-assets’ ticks so this tick sees their actual maintained status. Pass the same `dt` used for those debits. Tick clamps time against `lastTickAt`, so duplicate/no-elapsed calls cannot manufacture work or service.
6. Add `evolutionRegionsSpaceReserved(s,site)` to `anatomyView`’s shared reserved terrain footprint. Supply `campaignApi.evolutionRegionsSpaceReason(s,site,extra)` returning a blocking string or `''`. Existing `frontierSpaceReason` is accepted as a fallback; both must use the integrated shared terrain view.
7. `evolutionRegionsEffects` defaults to `{supply:0,defense:0,industryMultiplier:1,regenMultiplier:1}` even before initialization. Add its supply and defense terms to the existing combined local-world hooks. Multiply the existing central regeneration expression by `regenMultiplier`; never add regeneration. Multiply existing shared civic industrial output by `industryMultiplier` exactly once, through the root’s combined institution effect hook. Add no parallel output or stock bank.
8. Route the `life-evolve-region-` prefix through the normal life action dispatcher. Actions are:
   - `life-evolve-region-respond`, `{id: networkId, responseId}`
   - `life-evolve-region-cancel`, `{id: jobId}`
   - `life-evolve-region-withdraw`, `{id: jobId}`
9. For selected-work waiting, `evolutionRegionsWork(s)` is the active construction collection; absence means completed/cancelled/lost. Retained jobs expose terminal status and `completedAt` for distinguishing outcomes.

### UI hooks

- Put the panel in the existing Life/World area. It returns `''` until a discovered source has a real changed-condition record.
- Include `src/evolution-regions.css` with the existing life styles.
- The view accepts either `view.evolutionRegions` or its own direct object. Buttons use ordinary `data-life-payload` JSON, not another UI action format.
- Append `evolutionRegionsSiteDescription(s,selectedSite)` to the selected place’s existing description, escaped as ordinary prose. The helper returns `''` for undiscovered/unaffected places and documents both changed and recovered conditions.
- History rows have `{id,at,siteId,text,kind:'regional-consequence'}` for the existing life-history view.
- Undiscovered intervening names stay hidden in prose, offers and history. Construction stays unavailable until that actual route has been discovered.
- No top-level navigation item is required. Costs, source, shared work, upkeep, footprint, recovery delays and next steps appear in ordinary words. Historical responses remain reviewable after loss.

## Prepared native UI scenario

`tests/helpers/evolution-regions-fixture.js` exports `preparedRegionalConsequences({all,respond,active})`.

This is explicitly a **prepared scenario, not earned gameplay**. It seeds legal starting anatomy, reserves, civic consent and recorded environmental damage, then pays real response capital and exact upkeep while advancing isolated regional work. It is not evidence that the whole engine has run an earned campaign. The ordinary native engine importer and the strict new subsystem importer both accept the result on the worker branch. Once root registers schema21, ordinary `restoreGame` should validate the new state itself.

To create a visible four-chain save with an active paid Northwater response:

```js
import { writeFileSync } from 'node:fs';
import { preparedRegionalConsequences } from './tests/helpers/evolution-regions-fixture.js';
import { restoreGame } from './src/engine.js';
import { restoreEvolutionRegions } from './src/evolution-regions.js';
const prepared = preparedRegionalConsequences({ all: true, respond: true, active: true });
const checked = restoreGame(structuredClone(prepared));
// Worker schema20 does not know this new state; this assignment is also safe
// after root registers schema21 because it validates the exact same record.
checked.evolutionRegions = restoreEvolutionRegions(prepared.evolutionRegions, checked);
writeFileSync('/tmp/long-hunger-v022-prepared-regions.json', JSON.stringify(checked));
```

For a paid, still-building response use `active:false`. For untreated incoming consequences use `respond:false`. The selected place is Northwater and the game is paused so the visible state can be inspected without silently advancing.

## Verification

Run only the focused scope:

```sh
node --test tests/evolution-regions.test.js tests/campaign-frontiers.test.js tests/experience-world.test.js tests/regional-development.test.js
```

Coverage includes the four actual geographic chains, all eight paid responses, two-hop timing and recovery, existing maintained source restoration, source scars, partial allocation, upstream-versus-terminal interception, upkeep/service interruption, consent and controller changes, cancellation/loss, terrain and material gates, strict native round trips/tampering, bounded histories, progressive escaped pure UI, unchanged population/feedstock, and a prepared native import.

Root still owns integrated central allocator/production/terrain tests, browser inspection and actual player-save migration. No full-suite or browser pass is claimed by this worker.
