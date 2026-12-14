# v0.19 prepared integrated acceptance

## Scope and honesty

`tests/life-integrated-scenarios.test.js` drives the public engine (`act`, `step`,
`getView`, and `restoreGame`). It does not call feature-specific action, tick, or
restore functions to obtain the outcomes under test.

These are **prepared integration scenarios, not earned campaigns**. Initial
fixtures provide Act 4 knowledge, discovered terrestrial geography, 12,000
biomass per named body and civic treasury, installed anatomy with cost metadata,
and access agreements. Individual scenarios also explicitly provide pre-existing
tissue/infrastructure damage, a breached agreement, supplied occupations and
paid-capital garrisons, or an independent daughter. This suite does not prove the
player can earn those starting conditions from a new life.

After fixture preparation, no stocks, ownership, health, project progress,
permissions, elapsed time, or actor decisions are directly rewritten. Time passes
through the complete engine, including autonomous actors and civic ambitions.
Unrelated supplemental stories use ordinary defer/exit commands. The recovery
thread under test is protected from automatic deferral and must be answered
explicitly. Native checks serialize the entire game as JSON, restore it, compare
the complete state, and compare the restored public story, politics and body views. Several scenarios
continue playing the restored game rather than only inspecting a restored slice.

## Recovery evidence

- Agreement recovery uses all three actual encounters. Compensation deducts the
  agreement's exact amount from the home reserve and reactivates its actual
  rights; termination ends those rights. Both routes preserve the agreement ID,
  decision history and callback scar through native saves.
- Body recovery tests both collector and reserve-heart choices. The choice pays
  an actual core construction project without immediately changing health. Public
  simulation must install the organ and produce real health improvement before
  the callback completes. A cancelled construction returns the ordinary unspent
  share, installs no organ, and records an interrupted rather than successful
  recovery.
- Works recovery deducts 180 player biomass at the named Granary and 80 from the
  separate civic treasury. A successful project must become active through
  normal service allocation and record 35% reconstruction. Cancellation produces
  the cancelled-work callback and an interrupted scar, with no reconstruction.
- Both the sun-fan and reserve-vault arrangements are paid and built through the
  public engine. Their recovery support choices charge 18 and 40 respectively.
  The fan changes canonical forecast energy by +6; the vault repairs up to 15%
  of actual tissue. Neither maneuver advances the encounter stage or fabricates
  a project receipt. The later ordinary anatomy choice and callback remain
  necessary.

## Four signature projects

1. **Host / Great Departure:** two separately paid hulls (carrier and inhabited
   ark), a real organ removed from the shore into paid cargo, separately loaded
   holds, a physical convoy, passage expenditure, arrival at a different living
   shore, and all four checkpoints. Mid-construction and mid-voyage native saves
   retain the actual manifests. A premature arrival checkpoint is rejected.
2. **Dominion / Planetary Coordination:** paid regional terms at three inhabited
   occupied regions, supplied existing paid garrisons, a real strategic
   connection with two force operations, and 120 actual supplied seconds.
   The final checkpoint cannot substitute for that elapsed service. Original
   civic titles and living populations remain.
3. **Partnership / Continental Joint Network:** the actual Granary canals, civic
   catchments, and Meridian rail, with both material contributors paying each
   project. All three must become active and retain 120 supplied service seconds
   before completion. The civic institutions retain their titles. Autonomous
   changes elsewhere are allowed and are not confused with project ownership.
4. **Commonwealth / Daughter Diaspora:** separately paid reciprocal exchange and
   shared watch, with both owners' actual wardens; a player-funded carrier; an
   independent daughter's autonomously commissioned and provisioned ark; an
   accepted two-owner voyage; her 200-biomass foundation; and the player's actual
   80-biomass delivery. The daughter remains independent and retains the new
   shore and her vessel. The player retains only the player's vessel.

The successful Commonwealth fixture explicitly gives the daughter four existing
holdings (Reservoir, Archipelago, Caldera and Desert). Her ordinary ground-growth
policy has reached its limit, so it does not race the separately exercised joint
landing. Her ark is still earned by her autonomous public simulation, not seeded
or directly commanded by the test. A 6,000-biomass reserve is set through the
public reserve command at Quarry so routine exports cannot drain the planned
fleet's local funding source.

## Integrated regression found and fixed

The original one-holding Commonwealth scenario found a genuine conflict: the
same tick that exploration revealed Ridge, the daughter funded a ground root
there. A fleet proposal could then charge both passages toward that same shore.
The ground root completed first; its low initial reserve withdrew fleet consent.
The signature correctly remained incomplete, but the proposal should have
respected the existing paid commitment before taking passage money.

Root fix `116f8c0` makes proposal/acceptance respect existing local work, paid
shore expansions, and other paid joint landings; new autonomous ground expansion
also respects a paid joint destination. The regression in this suite retains the
one-holding setup, publicly builds/provisions both ships, publicly explores Ridge,
and observes the actual autonomous paid root. It then verifies the public
signature operation refuses the conflicting voyage without changing any state
or charging either passage. The original ground project is allowed to complete;
the signature stays active at its unearned stage, and native saves remain valid.

## Verification

Focused command:

```sh
node --test tests/life-integrated-scenarios.test.js
```

Final focused result: **14/14 passing**, no skipped or TODO cases, with root fixes
`116f8c0` (paid-work reservations) and `02fe18d` (story scheduling) applied.
`node --check tests/life-integrated-scenarios.test.js` and `git diff --check` also
passed.

This is prepared cross-module evidence only. Aggregate tests, browser/device
interaction checks, performance certification, and complete earned campaigns are
separate acceptance work and are not claimed here.
