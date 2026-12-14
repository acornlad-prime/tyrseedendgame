# v0.52 — evolving local predator relationships

## Native design

This extends the existing microscopic physiology/refit choices; it is not a parallel currency or technology tree. **Protective membrane** spends food/time to reduce exposure but sacrifices digestive tissue. **Sensory network** increases active sensing/trail-clearance capability but sacrifices armor (its passive exposure is slightly higher than balanced); it is not universal defense. **Predatory mesh** spends the existing 20-second refit and food replacement cost to establish a learned hunting design. Its digestion/transport/protection/sensing shares are 32/22/24/22. Later custom or other allocations can use the learned design, but current physical roles and support decide their actual effectiveness.

One explicit hunt commits 1% of current body mass as stored food, consumed to accounted waste, and 12 supported native seconds. It targets at most the existing local predator stock or 15% of the body, whichever is smaller. Vulnerable commitment is limited to actual automatic-growth tissue (at most 10% of body); capability is capped by three times that actually vulnerable tissue. A seed or fixed paid body with no expendable growth cannot hunt risk-free. Current digestion, sensing, transport, oxygen, predator pressure and waste determine relative capability. A weak attack can be repelled with tissue loss. The quote is a current-condition estimate, never a guaranteed future outcome.

Only one hunt may use the body. Starting requires no other growth/refit; during it, growth, refits, relocation, shape and metabolism changes cannot recommit the same tissue. Ordinary feeding, maintenance and feeding priority continue. Low support slows the hunt. The target is not an invented reserved animal: completion checks actual remaining stock and surviving tissue. Explicit abort loses spent food and grants no capture/refund. This deliberate attack risks tissue even inside shelter; existing passive shelter/compact-body immunity is unchanged.

## Material and source ownership

Captured predator mass moves into the existing habitat `digestedKg` and organism gathered/consumed ledgers. The current metabolism partitions it into reserve and metabolic waste. Lost grown tissue is removed from the same actual body; 80% becomes predator mass and 20% ecological waste, exactly like existing passive predation. Existing native habitat conservation equations verify all pools. No habitat stock is charged twice, no new biomass is manufactured, and repeated attacks depend on remaining populations and finite source-supported reproduction.

The optional hunting owner is created only on first paid hunt. It stores one current job, one last outcome and cumulative paid/captured/lost totals; no lifetime hunt-count admission limit. Its restore validates shape, dates, costs, target/risk bounds, actual paid learned design and cross-ledger totals. Old lives without this owner are preserved unchanged. Learned design is derived from existing completed paid physiology receipts, which are not compacted by the current owner.

## Ecological identity and knowledge

Existing patches now have stable authored ecological forms: suspended microbial grazers / contractile engulfing colonies in shelter; salt-tolerant grazing mats / gripping filament colonies in brine; light-fed grazing films / mobile engulfing sheets on the surface, with corresponding scavenger competitors. These are descriptive ecological archetypes, not invented precise species, individual animals or a new biome. Predator/prey labels describe the present relationship, not immutable identities: paid hunting can reverse it.

Population amounts, forms and target-dependent hunt estimates require the existing sensed-gradient state. Unsensed populations are unknown, not zero. Physical current-location conditions remain readable. Native owners continue simulating unseen populations without exposing them.

## Focused acceptance

- `tests/cellular-predator-evolution-v052.test.js`: seven focused cases cover earned paid refit/hunt with actual capture/loss, active and completed exact restoration, duplicate/parallel rejection, cancellation without refund, explicitly authored damaged-body failure/conservation, zero vulnerable tissue/exhausted target rejection, low-support stall, known-only forms, malformed restore and paid sensory/protective tradeoffs.
- Eleven existing `cellular-reactive-habitat` cases retain real predator feeding, passive player damage, shelter/cluster protection, actual avoidance/defense, finite sources and conservation. Combined 18/18 passed after the knowledge fix.
- `scripts/predator-evolution-v052.mjs` continues immutable earned early-colony input with **no assistance**: two public actions, 33 native seconds / 132 quartersteps, actual paid Predatory mesh then one hunt, full exact state restore both mid-hunt and after completion. Receipt: `docs/qa/v052-predator-evolution-continuation.json`.
- Authored failure stress is explicitly not an earned campaign achievement. Browser controls and screen comprehension are separate release-lead acceptance gates. No full campaign or new performance benchmark is claimed.
