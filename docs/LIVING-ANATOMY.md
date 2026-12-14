# Living anatomy: v0.19 workstream A

## What is implemented

`src/life-body.js`, `src/life-body-ui.js`, and `src/life-body.css` add a state-driven anatomical atlas and paid arrangements of the game's existing organs. This module owns only its new `lifeBody` state; it does not create another resource, organ inventory, owner or source of continuity.

The atlas has three scales:

- **Local:** the selected real body's primary/reserve core, installed organ types and exact counts, neighboring routes, actual residents and co-located vessels. Selecting tissue traces local power, feedstock, space, authority and continuing service dependencies.
- **Planetary:** discovered Earth regions, with the original basin still identifiable. Real cores, organ glyphs, cities, installed arrangements and located scars remain visible. Unknown geography is not populated with invented assets.
- **Stellar:** Earth contains its actual observed regions, with discovered offworld bodies and independently owned built vessels. Voyage positions use actual route endpoints and progress. Packed organs remain dormant cargo in vessel details.

The origin is recorded after birthplace initialization and never follows the current primary heart. The first rooted city, daughter and vessel become persistent landmarks as they actually occur. Wounds, branch loss and paid restructuring leave located scars that remain after healing or recolonization. The model and renderer are pure reads.

## Four mixable tendencies, eight working specializations

Tendencies are derived from installed anatomy, rather than an exclusive global class. Each site can contain one paid specialization from each tendency, provided all of its actual tissue dependencies are installed. Across sites, either specialization can coexist. Missing organs, withdrawn rights or lost peer connections suspend benefits; dormant arrangements retain their energy upkeep until paid dismantling.

| Tendency | Specialization | Material advantages | Material constraints | Paid intervention |
|---|---|---|---|---|
| Rooted collector | The opened fan (`sun-fan`) | +4 local energy; +15% gathering capacity | 1 energy upkeep; −1 defense; relocation ×0.7 | Daylight membranes: +6 energy and −3 defense for 75s |
| Rooted collector | The patient rhizome (`deep-roots`) | +0.35 feedstock regeneration/s | 1.2 energy upkeep; gathering ×0.85; relocation ×0.6 | Fallow roots: +0.9 regeneration/s, gathering ×0.2 for 100s |
| Distributed symbiont | The reciprocal mesh (`exchange-mesh`) | +3 actual shared-route freight capacity | 1.4 energy upkeep; gathering ×0.85; needs a healthy neighboring heart and transit rights | Artery priority: +6 freight capacity, gathering ×0.25, growth ×0.65 for 90s |
| Distributed symbiont | The inhabited chamber (`living-sanctuary`) | +4 recovered heat-exchange energy; +0.2 regeneration/s | 1.5 energy upkeep; growth ×0.85; actual residents and civic consent | Inhabited priority: +5 energy, growth ×0.35, gathering ×0.5 for 100s |
| Armored stronghold | The enclosing citadel (`fortress-ring`) | +8 local defense | 1.8 energy upkeep; gathering ×0.8; relocation ×0.65 | Seal gates: +12 defense, no gathering, growth ×0.5 for 90s |
| Armored stronghold | The remembered vault (`reserve-vault`) | +4 defense; +2 energy; actual existing reserve heart | 0.8 energy upkeep; growth ×0.8 | Mend: repair 0.15 tissue health, then +2 upkeep and growth ×0.5 for 75s |
| Migratory brood | The quickening chambers (`brood-foundry`) | Organ/creature work ×1.35 | 2 energy upkeep; gathering ×0.85; −2 defense | Quickening: growth ×1.5, −3 energy, gathering ×0.5 for 80s |
| Migratory brood | The folded caravan (`folded-caravan`) | Paid regional packing/installation ×1.6; +2 freight capacity | 2 energy upkeep; −2 defense; growth ×0.85 | Departure: relocation ×1.75, +3 freight, −4 defense, growth ×0.5 for 120s |

These give each specialization leverage in multiple existing situations: power shortages versus construction and defense; exhausted ground versus immediate harvest; supply and relocation congestion versus local growth; resident service versus growth; threatened hearts versus withdrawal; damaged reserve bodies versus continued construction; replacement bodies versus static defenses; and regional retreat versus permanent development.

All action material comes from the specific commanded site's existing biomass. No maneuver creates organs, ships, residents, knowledge or reserve-heart viability. Harvest still consumes finite feedstock; restoration still obeys existing ground limits. Freight gains still share the actual connections with ordinary supply and cargo. Construction gains change work rate only, not the paid capital or energy budget.

## Paid restructuring and residents

Installation, replacement and dismantling are timed jobs. Each reserves its full local price up front and requires one attention plus local energy. A site's previous arrangement remains physically installed but loses its benefits while that tendency is being restructured. Other tendencies continue normally. Replacement loses the old arrangement's capital only on completion. Cancellation preserves it and returns only the exact unspent fraction of the new fee, to the original reserve.

The displayed quote is:

- authored restructuring cost (or 35% of it for dismantling);
- resident protection: `ceil(sqrt(population / 10000) × 8)` biomass;
- 12 biomass per actual continuing agreement, settlement, regional service or docked vessel dependency.

Residents also add local construction energy and work duration; continuing dependencies add duration. An inhabited/dependent restructuring uses one additional maintenance energy for temporary service bypass. These costs support keeping the existing residents and services in place. They do not pay a civic treasury, move residents, seize industry, or replace an institution's separately required compensation.

Occupied or civic ground needs existing infrastructure permission. Its exact agreement identity is bound to the paid job and arrangement; ordinary calendar expiry does not revoke already approved work. A breach or withdrawal suspends it. After negotiating current permission through the existing governance system, `life-body-renew` binds that new permission to the existing work without granting it for free. Daughter-controlled or sibling anatomy cannot be appropriated.

## Engine and UI integration contract

Initialize `createLifeBody(s)` **after** `initializeOrigin`. Restore with `restoreLifeBody(raw.lifeBody, s, raw.version < 18)` after the existing full state and governance restoration. Native memories have an exact schema and validate source jobs, paid prices, resident/dependency quotes, timestamps, one layout per site/tendency, one ongoing restructuring per site, permissions and maneuver expenditure. Legacy initialization adds no paid bonuses or retroactive achievements.

Exports:

- `createLifeBody(s)`
- `lifeBodyAction(s, action, payload, api)`; returns `null` for other prefixes
- `lifeBodyTick(s, forecast, dt, api)`
- `lifeBodyView(s, api, forecast)`
- `restoreLifeBody(raw, s, legacy)`
- `lifeBodyWork(s)` / `lifeBodyWorkReason(s, job, api)`
- `lifeBodyEffects(s, site)`
- `lifeBodyQuote(s, specializationId, site, remove)`
- `lifeBodyPanel(s, view, helpers)` from `life-body-ui.js`

Allocate `lifeBodyWork` within the existing adaptations attention/work priority. Its jobs expose `id`, `siteId`, `energy`, `attention`; use the existing `runJobs` allocation and return `forecast.lifeBodyRates`. Include that work in total used attention. Positive partial allocation advances proportionally even when its forecast diagnostic says energy-limited. Tick does not allocate energy a second time.

Effects are additive `supply`, `maintenance`, `regeneration`, `defense`, `transport`, and multiplicative `gatherMultiplier`, `projectMultiplier`, `relocationMultiplier`. Neutral values are respectively zero and one.

- Add supply/maintenance to the one local forecast and the defense maintenance calculation; clamp final supply and defense nonnegative.
- Multiply gather capacity before the existing energy/feedstock limits.
- Add regeneration multiplied by local maintenance factor before existing feeding-policy/ecology/ground limits.
- Add transport per physical edge endpoint; shared route budgets still apply.
- Multiply only ordinary organ/creature project *progress*, not energy spending.
- Multiply only regional packing/installation progress, not transit rates. Transit uses actual shared freight capacity.
- The optional `api.command(s, 'build', payload)` delegates dependency growth to the existing purchase action. `api.forecast(s)` validates maintained tissue for the reserve-vault repair maneuver. Ordinary `note`, `authorityReason`, `projectReason`, `attention`, `usedAttention` are supported.

The renderer receives `view.lifeBody`. Actions use `data-action` and HTML-escaped `data-life-payload` JSON. SVG nodes are focusable buttons; the part index provides equivalent native button controls. Enter/Space on `[data-life-payload][role="button"]` must dispatch the same action. Styles respect existing reduced-motion, contrast and text-size attributes. No sound setting is changed.

`view.lifeBody.activeSpecializations` gives narrative consumers stable `{ id, layoutId, tendency, name, siteId, siteName, maneuverActive }` records. Selection is inspection-only and remains available after an ending; gameplay actions reject endings and unresolved moments.

## Verification

`node --test tests/life-body.test.js` covers all eight complete paid installations and maneuvers, fractional work, exact cancellation, hybrid layouts and replacement, paid dismantling, missing organ/route/transit dependencies, resident and civic costs, named consent expiry/withdrawal/renewal, owner boundaries, simultaneous sites, branch loss and scars, persistent origin/landmarks, all three maps, actual vessel progress, selected dependency details, escape/hidden-geography purity, legacy no-gift migration, and strict forged-memory rejection.

Parent integration tests must additionally execute these hooks through the combined single forecast, normal `act`/`advance`, save export/restore, desktop/mobile event dispatch and the completed expansion campaign. Focused subsystem checks do not claim measured campaign balance or final browser acceptance.
