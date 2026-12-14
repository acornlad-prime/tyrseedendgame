# v0.23 earned campaign evidence

Recorded 2026-10-19. Three connected continuations reached the **separate inheritance** ending. Final resource invariants and exact native save/reload checks passed against engine checkpoint `f2cec30`, after normal response/domain schema migration.

## Method and coverage

The common history began with ordinary `createGame()`: a 10 pg cell and 12 ng of food. The drivers used public actions and elapsed time only. No material, anatomy, ownership, discoveries, qualifications, populations, or completed work were injected. Integration fixes were followed by resuming genuine exported states, not resetting their history.

One earned stellar opening was exported into three alternatives. Thus the predatory branches retain earlier cooperative history; their **current** government and feeding strategy were changed through paid transitions. Unified inheritance requires neither a cooperative settlement nor a currently qualified Partnership.

Common milestones, in simulated seconds from creation:

| Milestone | Time |
| --- | ---: |
| Five microscopic jobs completed; paid 2 kg adult, no granted organs | 254 |
| Regional Partnership milestone | 924 |
| First physical marine arrival / paid overseas founding | 1,526 / 1,571 |
| Paid cultivation + Partnership operating mode | 2,839 |
| Maintained public water observed | 7,264 |
| Stellar arrival / transplanted anatomy | 10,545 / 10,611 |
| Shared earned stellar opening | 10,850 |

Six overseas roots consumed actual transported founding cargo: coast, floodplain, granary, foundry, meridian, and orbital. Each receipt records a real group, paid local marine anatomy, preparation, travel, fuel/provisions, and 110 kg of founding cargo consumed once.

## Completed routes

| Route | Ending time | Qualified configurations | Additional earned evidence |
| --- | ---: | --- | --- |
| Cooperative cultivation | 14,570 s | Partnership only | Active public water: 7,426 service-seconds and 37,130 kg processed; an actual 100,000-person stellar civic settlement |
| Conversion + Living Dominion | 16,700 s | Host + Dominion | Three occupied, surviving productive communities; 5,400 kg of ground converted; three maintained nurseries; paid local evolution; collected civic arrears; completed 0.1 km² South American tribute expedition |
| Conversion + Unified Mind | 15,020 s | Host only | Same maintained swarm requirements; explicit assimilation of 380,000 coast residents; completed 0.1 km² domain conversion; **zero cooperative settlements** |

Both predatory branches chose `consume / rule / bound` future instructions through public inheritance actions. Each inaugural domain expedition committed a real 450 kg force. Tribute returned 0.1413 kg of cargo; conversion consumed 88 kg of domain material and recorded two domain residents lost, separately from the coast assimilation.

## Observed pacing and driver overhead

These are active-player acceptance runs, **not human play-time estimates**. The shared history includes a roughly 3,000-second carrier-routing detour during driver integration. Recorded CPU/wall measurements cover only the indicated segments:

| Measured segment | Simulated seconds | CPU seconds | Wall seconds |
| --- | ---: | ---: | ---: |
| Cooperative, complete late continuation | 3,720 | 480.6 | 481.5 |
| Dominion, final resumed segment | 1,020 | 193.7 | 181.1 |
| Unified, final resumed segment | 1,020 | 143.1 | 128.2 |

No complete fresh-run CPU total is claimed. Runs overlapped, and these terminal measurements precede the feeding-driver optimization.

Profiling identified **attempted**, not required, feed clicks as substantial overhead: a 60-second checkpoint made 720 attempts, spending 8.72 wall seconds in public actions versus 5.51 in stepping and 0.59 in one view. One sampled 12-attempt pulse succeeded eight times for 15.51 kg; four attempts found depleted ground.

The corrected late driver checks only every 15 seconds, requires available Earth feedstock, and only rescues a bank below `max(80, local reserve)`. It never manually feeds a stellar body. At the same checkpoint it made **zero actions over 60 simulated seconds**. An independent passive 60-second check gathered 1,019.24 kg, increased Cinderbelt's bank by 420.49 kg, and retained full health at all 13 bodies. This bounded check supports automated late feeding; it does not establish indefinite ecological sustainability. The helper now reports action attempts, successes, manual yield, and stage timings.

## Limits and reproduction

- Dominion collected **18.83 kg** through paid enforcement of genuine invoices, costing 210 kg in administration/enforcement across three subjects and reducing each subject's industry by 3%. At victory, **1,631.17 kg remained unpaid**. This proves actual collection, not sustainable fulfillment of the posted 50 kg-per-cycle quotas.
- Domain receipts were earned under historical **v1 quotes** and preserved by public v2 migration. The newer initial-fuel charge was not retroactively added. New v2 scaling is covered separately in [HUNGER_DOMAIN_SCALING.md](HUNGER_DOMAIN_SCALING.md).
- These were inaugural 0.1 km² expeditions, not an earned 80%-planet campaign.
- All final branch contracts were checked on the exported continuations. The complete opt-in wrapper was **not restarted from zero after integration**. The focused command passed one test and intentionally skipped the long test; no full-suite pass is claimed.
- Large native snapshots are deliberately excluded from Git. The release test can export its own milestones.

```sh
# Fast microscopic regression
node --test tests/hunger-campaign.test.js

# Fresh connected opening, then all three alternatives
LONG_HUNGER_V023=release \
LONG_HUNGER_V023_SNAPSHOTS=/tmp/long-hunger-v023 \
node --test tests/hunger-campaign.test.js
```

The route implementations live in `tests/helpers/hunger-campaign-player.js` and `tests/helpers/inheritance-player.js`; assertions live in `tests/hunger-campaign.test.js`.
