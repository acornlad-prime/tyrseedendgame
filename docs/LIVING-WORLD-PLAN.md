# v0.24 — A world around you

Approved to develop 19 October 2026. This expands the current protagonist's campaign. Playable inheritance is deferred. Work remains cloud-only.

## User refinements

- More content and a longer campaign than the initial 8–12-hour proposal. That range is a first-pass planning target, not a maximum or a measured claim. Extend consequential situations, relationships and recovery choices rather than idle timers.
- Basic animation is sufficient. The priority is visible impact: eating leaves barren ground; conversion creates unsettling alien terrain; surviving inhabited places remain legible.
- Additional alien creatures and encounters are ON HOLD at the user’s request (Sentinel_14157a9662e081918c4b1d5194b82c2b). Preserve the story proposal for later; do not implement actors, encounters, foreshadowing or arrival hooks until the user decides where they belong. Continue every other approved item.
- Preserve all earlier systems, physical material accounting, ownership, actual costs and existing saves. Do not narrow this to presentation alone.

Latest authorization: user messages Sentinel_311ae5c40fb48191b843f44eb7ef28b0, Sentinel_7702ca2b279881918b9736bbc6aeb105 (plan first), and Sentinel_0a7fa85ff6f881918d5f46b737e94a1d (proceed with the refinements above).

## Complete scope and deliverables

1. **Living landscapes.** Selected-place SVG illustration alongside the existing body shape. Native, depleted and converted ground; actual anatomy, habitation, services, damage and authority; Antarctic, coastal/deep, urban and offworld variants. Stable geometry, restrained movement, pause/reduced-motion and readable exact extent.
2. **Human livelihoods and dependence.** Water, industry and transport chains develop through evidenced operation, investment, dependence and renegotiation. Civic backup, notice/withdrawal, affected households and consequences use the existing banks, residents and industry.
3. **Retained individuals.** Prospective paid preservation of identifiable living people; destructive consumption, records and continuing individuals remain distinct. Four personal arcs, support, consent/coercion, refusal, communication and physical continuity. No retroactive resurrection or duplicated census.
4. **Durable daughter ambitions.** Refuge-builder, horizon-seeker, witness and willing unifier have continuing goals, incompatible commitments, fallback choices and outcome-dependent next projects. Real reserve/route conflicts and independent rights persist.
5. **Public interpretations and Dominion intermediaries.** Situated scientific, labor, civic and religious requests; actual access/space/accountability. Named administrators, inspectors or councils handle forecasts, shortfalls, investigation and relief without erasing old debts or civic memory.
6. **Layered ocean situations.** Shelf, surface, twilight, deep plain, vent and trench situations; three crossing complications, recovery alternatives and ecological callbacks. Existing marine stock/area is shared, never duplicated. Travel and support remain physical and paid.
7. **Consequential body plans.** Fan, Citadel, Caravan and Mesh explain and execute quoted existing anatomy/specialization choices. No separate blanket class bonus. Situations expose supply, mobility, defense and productive compromises; restructuring pays its real costs.
8. **Deferred: additional alien creatures.** Motive, origin, voice, material objective, foreshadowing, player alternatives and late payoff. Fit Mother, Bracken, the ancient Antarctic arrival and Earth 2040. The proposal is parked pending the user’s direction. It is excluded from this release’s completion requirements.
9. **Campaign spine, guidance and pacing.** Major situations unfold from actual history across the existing five acts and continue into the protagonist's late campaign. Surface a manageable set of current pressures; don't dump every expansion panel on a new life. Aim for at least twenty substantial encountered situations on a rich route, plus optional branches and callbacks. Exact first-time length needs human pacing evidence.

## Shared integration contract

New state modules use the established central allocator, not parallel loops:

- `hungerCommunities`, label `Communities`, actions `life-world-community-*`.
- `hungerMinds`, label `Minds`, actions `life-world-mind-*`.
- `hungerAmbitions`, label `Ambitions`, actions `life-world-ambition-*`.
- `hungerOcean`, label `Ocean`, actions `life-world-ocean-*`.

Each supplies create/restore/action/tick/view/history and only the work, demand, space or effect hooks it needs. Generic jobs use `hungerRates`. Existing reserve and population owners remain authoritative. The outer save schema is 23; old v0.23/schema-22 lives gain no invented prior decisions, preserved people or receipts. New physical capital must be counted exactly once.

Root owns central engine, registry, app, navigation, body-plan dispatch, pacing guidance, save integration and build/release wiring. Independent implementation worktrees own their new modules and focused tests.

## Build sequence

1. Record complete scope/contracts and establish isolated worktrees.
2. Develop landscape, communities, minds, ambitions and ocean modules in parallel; develop arrival fiction separately for review.
3. Integrate first coherent human-region situation, then the remaining branches and shared consequences. Expose real body-plan actions and the campaign guidance spine.
4. Keep the extra-creature proposal parked; complete the other content, integration and presentation without adding arrival hooks.
5. Focused checks during editing; one representative earned cooperative, tributary and invasive route at the combined acceptance stage; actual desktop/narrow browser review and genuine published-save migration.
6. Publish verified checkpoints with normal GitHub permissions, then main/Pages after acceptance. Keep generated artifacts modest and preserve the live life.

## Status

Living landscapes, human communities, retained individuals, daughter ambitions and paid body plans are connected in development. Ocean choices and progressive campaign guidance are integrated. Finite-cleanup closure, paid civic outage fallback, and a late daughter/care commitment now connect the systems. Focused component checks and genuine v0.23 save migration pass. An earned saved campaign continued through Rhea’s paid chamber, family contact, consent and institutional power/industry trade-off using public actions and 180 simulated seconds. Combined campaign and browser acceptance remain. No v0.24 release is claimed. The v0.23 page remains live.
