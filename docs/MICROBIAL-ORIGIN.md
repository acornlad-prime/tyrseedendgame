# Frozen microscopic opening

New games begin with a dormant, approximately 10 pg alien cell in an Antarctic ice sample in 2040. Four existing birthplace IDs retain the same map and ownership. The opening is fictional accelerated biology, not a scientific growth forecast.

## Consistent material account

Every numeric material amount is kilograms. A new game's authored starting reserve is multiplied by 1e-12 exactly once: 12 becomes 12 ng, not 12 kg or tonnes. The living seed is separately recorded as 1e-14 kg. Food is not body mass.

Finite site feedstock supplies intake bounded by actual living mass, local energy, and the selected adaptation. Half of intake can be committed to living growth until the current stage cap. Both the incoming food and the consumed food are recorded in the existing gathered/spent statistics. `automaticGrowthKg` is an audit total, not another spendable balance. Completed milestone costs become actual living tissue; active paid work remains construction escrow. No organs, hearts, claims, people, or extra sites are awarded.

`investedLivingMassKg = automaticGrowthKg + sum(completed jobs' cost)`.

The initial choices are shelter in thawed ice, follow a brine film, or cling to the disturbed sample. They trade adaptation duration, energy demand, and intake. A nearby chemical-gradient observation locates the richer local film. Paid stages lead from frozen cell through colony and film to visible tissue and a compact organism. Typical tested completion is three to six accelerated campaign minutes without repeated feeding clicks.

Basal intake continues after emergence until an actual feeding organ is installed. It is capped at 0.55 kg/s and remains bounded by paid living mass, finite source material, and local power. The first organ is therefore reachable without a free resource grant.

## Integration contract

- After all new-game opening initialization, assign `s.microbialOrigin = createMicrobialOrigin(s)` once.
- Restore with `restoreMicrobialOrigin(raw.microbialOrigin, s, legacy)` after sites and origins are restored. The root owns the native-save version threshold.
- `microbialOriginAdult(s)` controls early UI and ordinary action gating.
- Intercept ordinary `feed` with `microbialOriginGather(s, api)` before ordinary feeding can grant its much larger pulse.
- Dispatch `life-microbe-*` actions through `microbialOriginAction(s, action, payload, api)`.
- Call `microbialOriginTick(s, forecast, dt, api)` on each running simulation step, including after emergence for transitional basal intake.
- The tick must receive the original local energy forecast. Its intake and adaptation work share the actual remaining energy; do not add that same microscopic demand to the forecast before passing it back.
- Suppress ordinary world encounters and advanced modules while the opening is active. Include microbial stage/job changes in the next-event control.
- Add `microbialOriginView(s, forecast, api)` at `view.microbialOrigin`. Render `microbialOriginPanel(state, view)` with `microbial-origin.css`. The UI imports mass-format helpers from `physical-scale.js`.
- `microbialOriginMemory` and `microbialOriginHistory` preserve only actual completed deeds.

Legacy saves become `emerged`, `legacy: true`, with empty microscopic history and zero new seed/investment. Migration changes no old resources, anatomy, ownership, or history.

## Focused verification

Run `node --test tests/microbial-origin.test.js`. Tests cover all three strategies, paid growth, local energy, zero-food recovery, source exhaustion, no free organs, pure views, strict restoration, and preservation of legacy lives. Browser and broader engine integration are verified by the release owner.
