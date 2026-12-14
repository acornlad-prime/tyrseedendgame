# Bounded opening food and choices

New lives use microbial schema 2. The original site feedstock remains the sole material source. Pocket usage is an access counter, not additional food: every gathered kilogram is subtracted from site feedstock, credited to stored food and recorded by the original gathered counters. Paid automatic growth moves stored food into the original living-mass accounting. No food, organs, exposure or advancement are granted by a displayed choice.

## Tuning

- Stage base collection rates: awakened cell 2e-13 kg/s; colony 2e-9; film 0.00004; visible tissue 0.12; compact organism 0.20. Microscopic route multipliers remain 0.8/1.15/1.0 and their existing paid costs, duration and energy requirements are unchanged.
- Within each microscopic stage, paid living mass increases its bounded base intake by at most 50%. There is no unbounded living-mass exponential feedback. Stage changes expose a larger habitat rather than multiplying intake each tick.
- Cumulative sheltered access by stage is 1e-10, 0.000002, 0.05, 80 and 80 kg, always capped by remaining actual feedstock. Exposed runoff raises access by 75% (140 kg by visible tissue), with 60% faster microscopic intake and 75% faster compact-body intake.
- Store-food priority keeps 90% of intake for decisions. Growth invests 65% into living tissue and its bounded capacity. Sensing diverts 35% of feeding effort for eight seconds, actually discovering richer access. Concealment gives up 35% of intake and removes 0.025 exposure/second. Sheltered visible feeding adds 0.002 exposure/second; exposed visible feeding adds 0.035. These change existing exposure, not a cosmetic risk flag. Ordinary adult investigation remains owned by the engine.
- The original 12-second awakening permits the access decision after eight seconds of sensing: 20 seconds from a fresh start. No stage cost is changed. The compact body's 0.20 or 0.35 kg/s passive feeding is inferior to the original paid feeder's 0.55 kg/s, and installing a feeder opens the bulk source and ends pocket-based feeding.
- Both access choices fund a first feeder without assistance. Their 80/140 kg accessible source can also afford the 35 kg first senses, preserving a route back to feeding before exhaustion. Sources do not refill when switching. No artificial minimum grant rescues a poorly spent reserve.

## Quote and migration contracts

`microbialOriginRates(state, preMicrobialForecast)` returns the exact intake, retained-food rate, paid-growth rate, energy demand/use, power factor, exposure rate and named source. The engine includes the quote in its forecast; the module consumes that same quote during native .25-second ticks. A post-reservation forecast must not be fed back to the quote calculator. Feeder production is a separate, mutually exclusive source.

Version-1 nonlegacy saves preserve balances, progress, original source access, original intake and zero new exposure using a grandfathered economy. No re-scaling, food removal or stage-history rewrite occurs. Explicitly choosing a new allocation/access opts into the bounded model; already stored food remains unchanged. Adult legacy lives stay legacy and unaffected. Restoring new state validates economy shape, choice identifiers, sensing bounds, usage and original paid-stage history.

## Evidence and limits

`timeout 25s node --test tests/microbial-opening-economy.test.js` exercises seven focused cases: normal material-conserving progression, first decision timing, rich/concealed actual consequences, non-resetting limited access, meaningful paid-growth allocation, compatible migration/feeder advantage, and visible source/priority controls. Its starting state is an explicitly authored minimal module state with ordinary initial food, no assistance, and native .25-second progression. It is not an engine campaign checkpoint and does not claim investigation timing or browser coverage. Full engine normal-resource opening and first paid organs are a separate bounded acceptance responsibility. No broad suite or fresh full campaign is needed for these checks.
