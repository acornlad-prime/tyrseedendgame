# Layered ocean situations

Register `['hungerOcean','Ocean','life-world-ocean-',ocean]` in hunger.js after Marine/Biosphere. Its work, biomass demand, service demand and space reservation implement the existing generic allocator contract. Export/import hungerOceanPanel from hunger-ocean-ui.js and render with the standard full view. Native schema 23 restores strictly; root migration from schema 22 must pass legacy=true for Ocean only. Do not recreate old paid Marine state.

Six habitats belong to existing gateways:
- coast/saltfront: shelf + exposed surface
- archipelago: surface + twilight
- abyss: plain + vent + optional trench

Shares are normalized per existing gateway and dynamically read the one authoritative site.feedstock. They never add sites, area, population, regional production or a second food inventory. Ordinary feeders and destructive harvest reduce the same stock. The feeding button deliberately dispatches existing marine harvesting and openly describes its gateway-wide scope; independently targeted layer harvesting is not claimed.

First sounding, optional physical crossing preparation, and a second sounding each pay local capital, source energy, attention, one space, 0.02 kg/s upkeep and one service demand. A live job occupies this local body, not a new world location. The three crossings have authored advance warning, paid avoidance, a real halfway block, 12 kg recovery, and partial capital recovery on withdrawal. Missing maintained marine anatomy, reserves, service, original body or access prevents work. Lost ownership terminates it without a remote refund. Existing funded marine passages alone connect gateways.

Deep situation sunlight is zero. This module supplies no solar/chemical power bonus to a geographic gateway. The source body’s ordinary energy allocation powers the deployed tissue. Vent soundings additionally consume a finite 240-unit accessible chemical-work budget, proportional to actual progress and irreversibly across cancellation. It is support chemistry, not food or a player spendable energy bank. At most one successful second study is recorded per habitat; no repeat-farming loop exists.

Ocean resolution is an optional chapter memory, not a global ending gate. Two habitat studies can close coexistence (both can be coastal); one deep study with maintained pressure access and 80 actual local reserve can record continuity; one study can close withdrawal. No mandatory trench or exhaustive checklist. Encounter hooks remain explicit provisional content only; no arrival or other mind is installed.

Ecological callbacks read the existing Biosphere integrity and finite shared stock; surveying does not repair native loss or grant fishery authority. History records paid operations and the resolution. Targeted tests cover partition accounting, paid constraints, all three recovery paths, cancellation, deep darkness/chemical separation, alternative closure, loss/pause/idempotence, original feeding dispatch, strict restore and escaped UI.

This slice adds bounded decisions and consequences; it makes no 8–12-hour duration claim. Larger campaign richness/pacing and actual Fan/Citadel/Caravan/Mesh dispatch are root-owned work.

## Maintained habitat commitments (follow-up)

The sounding layer now leads to twelve distinct equipment choices, two per habitat. Equipment is stored in `hungerOcean.structures`, uses the ordinary hunger allocator, and is mutually exclusive within a habitat. The previous arrangement remains active while its paid replacement grows; completion retires the previous arrangement. All running equipment demands real biomass, service and shared space. Loss, consent, senses and marine access gate actual effects.

NEW required root hooks:
- `hungerOceanEffects(s, site)` returns `{gatherMultiplier, maintenance, transport}`. Multiply the gather factor once, add maintenance once and add transport once. Clamp final maintenance/capacity as the existing allocator requires. This is source-site equipment, not a global class or ocean-depth bonus.
- `hungerOceanHeldMaterial(s)` is the sealed material total. Include alongside other material escrow owners in accounting/readmodels. Sealing subtracts actual local biomass; recovery returns exactly that held amount; loss records it once.
- Build/package `hunger-ocean-choices.js` as a new static module.

Specific choices:
- Shelf: restrained fishery edge (.65 gathering, +1 freight) or intensive finite-stock intake (1.25 gathering, -1 freight, +2 maintenance).
- Surface: open fan (1.3 gathering, one paid reinforcement decision after the first 90 supported seconds) or folded shelter (.65 gathering, +1 freight, no open-fan storm exposure).
- Twilight: pursue the moving band (1.15 gathering, -3 freight, becomes stale when actual stock falls below 25% of its prior sounding) or tethered support (.7 gathering, +3 freight).
- Plain: seal 80 actual kg into continuity equipment or fund controlled recovery and leave no ongoing equipment obligation.
- Vent: spend .5 finite chemical-work units/s for -2 maintenance with .85 gathering, or keep a small throttled valve that consumes no gradient. The same 240-unit limit covers soundings and support together; exhausted support stops.
- Trench: isolate 120 kg with half gathering and -4 freight, or keep an expensive outward relay with .75 gathering and +4 freight.

Repair/resurvey actions pay 18/22 kg and queue 30 seconds of source-power/attention work; the benefit remains suspended until powered recovery finishes. Recovery work shares the existing record ID but exposes a 30-second work quote through hungerOceanWork. No separate repair bodies, stock or service pool is created.

Ocean state version 2 conservatively reads version 1 by adding an empty structures array, preserving paid sounding records and historical resolutions. Root schema need not change again. Fresh chapter closure now requires maintained restrained/connected equipment in two studied habitats for coexistence, or an actually sealed and supported deep reserve for continuity. The coastal pair remains sufficient; a first study plus recovered equipment still permits withdrawal.

The player-facing panel now leads from first sounding to real habitat choices, shows current upkeep/escrow and recovery work, and avoids development/invariant terminology. Provisional encounter hooks stay in authored content only.
