# Continuing political lives (v0.19)

This addition leaves the existing material configuration qualifications intact. A configuration is still earned through its ordinary infrastructure, survival, consent and supplied-operation proofs. Its continuing political life can be developed alongside any other path.

## Decisions that keep operating

Each of the eight policies has two alternatives and a pause option. Each names a real paying body and affected region or daughter. Choices can be revised without transferring civic industry, a daughter’s reserve, a ship, passengers or existing contribution shares.

| Life | Continuing decision | Alternatives and material consequences |
| --- | --- | --- |
| Host | Preservation | Pay for living ecology restoration or installed body repair |
| Host | Harvest | Paid 80% measured capacity with ecological repair, or paid 120% pulse capacity with ecological damage; both still consume finite feedstock and actual power |
| Dominion | Regional authority | Pay for councils that reduce occupied resistance, or inspectors that repair the local body |
| Dominion | Tribute | Transfer a real dividend to the original civic treasury, or pay to restore existing local formation readiness |
| Partnership | Infrastructure ownership | Fund maintained shared infrastructure restoration, or transfer a real dividend to the consenting civic owner |
| Partnership | Shared emergencies | Pay for local shelter repair, or readiness work on existing corridor formations |
| Commonwealth | Sponsorship | Fund an 80-biomass aid shipment every 120 seconds through actual federation freight, or a supplied reciprocal council that repairs grievances |
| Commonwealth | Mutual defense | Fund existing player-owned shared-watch formations, or a mutual-assurance council that protects a larger emergency reserve |

Ordinary continuous costs run from 0.025 to 0.08 biomass/second. They preserve at least the region’s actual reserve or 80 biomass, whichever is greater. Mutual assurance protects at least 160. The source must still be commanded lawfully. Power, maintenance, rights and applicable recipients must remain valid. No payment means no extra benefit. Civic dividends are transfers to actual treasuries; aid remains physically in transit until the federation freight system delivers it.

The four bespoke dilemmas concern the last preservation window, a governor’s requested remittance, authority during shared infrastructure failure, and a daughter’s competing sponsorship/defense needs. Each charges a named source once, records affected parties and a retained claim, and activates a revisable continuing policy. Neither option invents assets or changes another owner’s title.

## Four signature projects

Every signature project consumes 40 local biomass for its planning assembly. Subsequent steps use the ordinary paid operations and their original constraints. A checkpoint only verifies evidence; it grants no free capital, people, consent, power or qualification.

### The Great Departure

1. Bring together a paid harvest carrier and an inhabited ark or brood vessel under actual player ownership and command.
2. Pack paid installed anatomy from the named old shore into this fleet. The organ’s shore effect disappears and its carried capital occupies a real hold.
3. Form a real convoy and load each named vessel with 300 biomass plus 240 seconds of its own upkeep.
4. Physically sail the fleet to a different viable paid shore. Original manifests, cargo, passengers, controllers and passage costs remain intact.

The carrier and inhabited vessel have genuinely different capacities, costs and founding capabilities. The final stage requires actual passage spending above the recorded opening baseline and arrival. The named packed anatomy must remain aboard until arrival; it can subsequently be installed through the normal paid unpack operation and civic construction permission.

### Planetary Coordination

1. Fund and finish explicit administration terms in three named inhabited occupations.
2. Maintain actual provisioned garrisons, services and contained resistance in those regions.
3. Launch a real two-end connection defense with separate located forces and paid support.
4. Sustain the named connected, supplied and garrisoned administrations for 120 seconds; an interruption resets this final service proof.

### The Continental Joint Network

1. Complete and operate the Granary’s canals or food commons.
2. Complete and operate Saltfront waterworks or the independent Leth catchments.
3. Complete and operate Meridian freight infrastructure or the civic living-road alternative.
4. Keep all three named services active with their paid player and civic shares, corridor consents, at least three actual regions and 120 seconds of supplied service each.

Food, water and freight retain their existing distinct effects on real regional dependencies. Neither the integration label nor its historical completion takes the co-owners’ shares.

### The Daughter Diaspora

1. Complete reciprocal exchange at the parent and independent daughter’s named bodies.
2. Complete a jointly paid border watch with two actual surviving formations, each under its own owner.
3. Agree and pay for a real joint voyage using two independently owned vessels and their separate passages.
4. Complete the daughter’s actual 200-biomass founding and the parent’s delivered 80-biomass gift. She retains the new shore and her vessel.

## Transitions, restoration and UI

- Policies remain separately selected if another path becomes qualified or a previously qualified path lapses. Changed authority, missing support or withdrawn consent suspends benefits rather than confiscating another owner’s reserves.
- The transition ledger retains planning costs, assembly decisions, revised policies, physical milestones and aid commitments. Historical completion persists through later reversals; the original live asset and agreement systems still determine present benefits and obligations.
- Native restoration validates the exact slice shape, choices, numeric ranges, source/destination/actor links, milestone order and final Host/Commonwealth destination links. Canonical site IDs such as `lunar_refuge` are supported.
- Legacy restoration returns an empty political-life slice. No policy, dilemma, project or completion is invented.
- The panel uses `data-life-form` for ordinary forms and escaped `data-life-payload` JSON for buttons. Host unpack selects an actual carried `cargoId` and forwards it to the canonical operation.

## Integration contract

State: `s.lifePolitics`.

Exports from `src/life-politics.js`:

- `createLifePolitics(s)` (the optional state argument is unused)
- `lifePoliticsAction(s, action, payload, api)` handles only `life-politics-` actions
- `lifePoliticsFunding(s, site, forecast, api, available, dt = 0.25)`
- `lifePoliticsTick(s, forecast, dt, api)`
- `lifePoliticsHarvestFactor(s, site)`
- `lifePoliticsView(s, api, forecast)`
- `restoreLifePolitics(raw, s, legacy)`

Renderer: `lifePoliticsPanel(s, view)` from `src/life-politics-ui.js`, reading `view.lifePolitics`.

The API extends the existing campaign API with `command(s, action, payload)` and `forecast(s)`. `home`, `route`, and `authorityReason` use their existing meanings. User-facing operations always run as the player; independent daughter actions continue through ordinary consent-based federation commands.

### Canonical continuous funding

Call `lifePoliticsFunding` after source and beneficiary service rates are known. `available` is biomass/second still available at this source after fuel, vessel support, healing, settlement, Dominion and other preceding scheduled costs. The helper returns pure rows `{id, sourceId, choice, rate}` after protecting the real local reserve and earlier policy allocations.

The engine:

1. Records the sum in `siteRates[siteId].lifePoliticsUpkeep` and ordinary net-rate/deficit UI.
2. Reserves that sum from the opening freight/export budget.
3. Debits `sum(rate) * dt` from the actual source and increments `s.stats.spent` once in the canonical site step.
4. Includes all allocated rows in `forecast.lifePoliticsFunding`, including an empty array when no policy was funded.

With that property present, `lifePoliticsTick` never debits the source again. It acknowledges the exact matching row, credits any actual civic recipient, and applies the effect only while the current local rights and service conditions still hold. Missing, duplicate or mismatched rows cannot fund an effect. Discrete seed grants continue through canonical federation proposal/acceptance and real freight, outside the continuous upkeep ledger.

For focused standalone callers that omit the `lifePoliticsFunding` property entirely, tick retains the local self-payment path. This fallback is not used by the integrated engine.

Multiply ordinary local harvest capacity by `lifePoliticsHarvestFactor`; it defaults to 1 before initialization, when paused, unfunded or without a sufficient local reserve. Do not multiply regeneration by this factor.

Tick political life after fleet, governance and federation updates so milestones and rights use current physical evidence. Restore the slice after the base fleet, governance, regional, strategic and federation ledgers. Existing configuration qualification functions do not change.

## Focused verification

`node --test tests/life-politics.test.js`

Coverage includes all eight revisable policies; local payment and civic conservation; no unfunded/powerless/foreign-authority benefits; real recurring aid and refusal; one-shot dilemmas with continuing obligations; all four signature projects; actual cargo selection and unpack; canonical underscore destination restoration; pure view/UI rendering; strict malformed-save rejection; ended-life guards; and pure forecast allocation with no double debit.
