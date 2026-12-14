# Finite, mass-scaled domain fronts (v042)

## Units and ownership

One material unit remains one kilogram. A domain's affected tract is geographic reach, not a second tissue-area ledger. Its actual field capital is physical retained living material. `frontCapital / 500000` is a thin continuous-equivalent area. New mass-front anatomy is placed inside the actually affected tract: its dense physical footprint is min(affected area, frontCapital/500000). Excess tissue is thickness, not additional land. This projection neither reserves land twice nor credits new matter; explicit planetary districts retain their distinct paid footprint owner. Older sparse profiles gain no dense coverage. The supplied physical-coverage helper rechecks actual command/access, fuel, maintenance and120 seconds of continuous effective support before a finale may use it.

New lives use the authored `wet-organic-v042` finite budget: 2,000,000 kg of recoverable wet vegetation, fauna and organic-soil material per native km². This is fictional scenario-accessible matter, not an assertion about real geographic biomass. Human residents are excluded. Civic organic goods remain the separate finite 0.1 kg per initial resident reserve.

Existing domain memory versions 1–4 become version 5 with `compressed-v040`, retaining the original 1,000 kg/native km² stock, withdrawals, ecology, people and paid job terms. They receive no stock, fuel or refund from migration. Legacy jobs add only zero `seedRefunded` and `fuelRefunded`; the transport receipt list begins empty. New operations in an old life use that life's unchanged source density.

## Processing and operational costs

New destructive work measures kilograms processed, not a fixed fractional 240-second completion. With currently maintained supporting mass S, own established mass M, and allocated coordination factor a:

- Capacity Q = 0.04 × (M + S) kg/s.
- Actual intake is bounded by Q, actual work allocation, terrain, resistance, remaining committed tract and unprotected finite source stock.
- Retention is 40% for harvest or 60% for conversion; 20% becomes finite field fuel and 20% waste. Harvest also produces 20% cargo. These sum to exactly the same withdrawn source kg.
- Field fuel is spent at 0.00003 × M kg/s. At 100 scenario energy per consumed fuel kg, it supports proportional field operating power of 0.002 × (M + S). No paid field fuel means no processing.
- Gateway command power remains 8 for harvest or 10 for conversion. It coordinates, rather than supplying every remote joule. A physical shipment uses 2 command power; its freight fuel is paid separately.
- Gateway support consumes 0.03 + 0.00002 × current own field mass kg/s, with the existing geographic upkeep multiplier. Historical quoted upkeep cannot stand in for the current bill. Launch quotes and suggested tract sizes also reserve an explicit proportional estimate for gateway support until actual cargo returns, above the survival reserve. The estimate includes growth, return and existing fronts; delays or damage can cost more. The reserve is existing local biomass, not a credit or free refill.
- Maintained sparse field support limits the next destructive tract to S / 50,000 km², apart from the initial 0.1 km² bootstrap. This support density is not the density of continuous tissue.
- Absolute frontier resistance adds 0.2 × sqrt(target km²). A paid, maintained network supplies at most that perimeter contribution, limited by 0.2 × sqrt((M + S)/50,000). Actual reserved bodies still face native regional resistance, injury, supply and return obligations. There is no free continental army or permanent unreserved expedition.

Even ideal processing cannot outrun dC/dt = 0.04 × (seed + initial support + retained fraction × C). Restore validates this logarithmic lower bound on elapsed field-work time as well as material and source receipts.

For a tract with native fraction 0.5:

| Affected tract | Finite source | Harvest retained | Harvest cargo | Equivalent thin tissue |
| --- | ---: | ---: | ---: | ---: |
| 0.1 km² | 100,000 kg | 40,000 kg | 20,000 kg | 0.08 km² |
| 1 km² | 1,000,000 kg | 400,000 kg | 200,000 kg | 0.8 km² |
| 1,000 km² | 1,000,000,000 kg | 400,000,000 kg | 200,000,000 kg | 800 km² |
| 1,000,000 km² | 1,000,000,000,000 kg | 400,000,000,000 kg | 200,000,000,000 kg | 800,000 km² |

These exclude separately paid seed tissue. At the 1 km² example, retained tissue alone has 16,000 kg/s processing capacity, 800 field operating power, 12 kg/s field-fuel metabolism and 8 kg/s gateway material support. These scale by the same mass factor; the gateway still coordinates with 8 command power. This is formula evidence, not an earned whole-campaign pacing result.

## Supply, withdrawal and exposure

`life-hunger-domain-refuel` pays actual local fuel cargo plus 2 + 0.005 × cargo kg freight, preserving at least the gateway survival reserve. The missing fuel capacity is bounded to one hour of the current field body. No remote stock changes before actual delivery. Journey duration is 90 + cargo/paid transport capacity, with the existing geographic route factor; work needs real command allocation, operating gateway, original authority and actual sea passage/vessel where applicable. One active shipment per front prevents duplicate claims.

`life-hunger-domain-retract` dismantles a completed/returned field body and loads 60% of actual front mass plus surviving fuel, less freight. The other 40% and freight are recorded loss. The load remains in transit until delivery; a lost gateway destroys it instead of teleporting a refund. Prior area, habitat loss, human loss and source withdrawal never reverse. A pre-plant expedition withdrawal separately returns its real unestablished seed and initial fuel after its normal journey.

Completed tracts do not harvest again. No regeneration is added here. Routes, gateways and reserved expedition bodies remain exposed to native loss and interruption; depleted field fuel suspends effective reach. An inactive front is not a new source of matter.

## Focused verification and integration

- `tests/hunger-domains.test.js`: existing domain receipts, resistance, bounded growth, return, stewardship/tribute, marine requirements and legacy terms.
- `tests/hunger-domain-economy.test.js`: fresh current full-save restore, unchanged legacy stock, mass-proportional capacity/power/upkeep, source conservation, no processing when unsupported, delayed paid resupply, duplicate suppression, lossy retraction, lost transit, forged receipts and pre-plant return conservation.
- `tests/campaign-outcome-ui.test.js`: existing aftermath distinctions remain visible.
- `tests/campaign-theaters.test.js`: current maintenance rather than historical quote must fund continuous proof.

Physical presentation counts `hungerDomainsTransportHeldMaterial` once as in-transit food/material. Maintained-front proof uses `hungerDomainsCurrentUpkeep`, not the historical quote. Native work allocation automatically receives shipment jobs through `hungerDomainsWork` and `hungerDomainsWorkReason`.

Coverage limit: this focused authored module/integration set does not claim an unassisted full campaign, whole-world pacing, or browser acceptance. The earlier whole-threshold scaling diagnostic assumes constant upkeep between cached forecasts and a fixed whole-domain loop; it must not be cited as v042 evidence without an explicitly updated bounded scenario. No full historical replay was performed. Physical-coverage and pre-return support-budget tests additionally cover new dense fronts, strict old-life mass limits, current authority loss, forged tissue rejection and retraction removing final-body eligibility.
