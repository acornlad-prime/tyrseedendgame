# Player-approved construction plans (v0.20)

Construction plans are bounded instructions for the existing economy. They do not
own a second organ inventory, research ledger, biomass bank, or permission system.

## Three goals, six explicit layouts

- **Self-sufficient shore:** a compact feeder, crown, and reserve heart, or a larger
  connected shore with two feeders, two crowns, a heart, and a conduit.
- **Working nursery:** one powered brood chamber with local support, or two brood
  chambers with extra power, thought, feeding tissue, and a conduit.
- **Named-vessel migration preparation:** a light or supported departure shore,
  the ordinary mobility discovery, and real provision loaded aboard an explicitly
  selected, existing, player-owned and player-commanded vessel.

Missing sensory/cognitive prerequisites and the rooting pattern become visible
steps. The two research patterns use the explicit `remember-tissue` route and its
ordinary prices, duration, attention, energy, source evidence, and funding heart.
They are never granted. A fresh compact shore without prerequisites costs 292
biomass: 18 feeder, 28 crown, 35 senses, 55 nerve chamber, 56 rooting, 100 heart.
Existing anatomy or discoveries satisfy goals without being purchased again.

A shore is complete only after all selected anatomy is physically installed and a
live engine forecast shows local harvest above local biomass upkeep and enough
maintenance power. This is a current operating check. Finite feedstock, ecological
renewal, civic services, repairs, and future obligations remain visible; the plan
does not assert an inexhaustible ecology or change harvesting policy.

Migration preparation stops after loading the approved provision. It does not
choose a destination, launch, pack or remove anatomy, embark residents, form an
alliance, change a charter, or negotiate access. Actual vessel upkeep continues.
The completion record means the approved provision was physically loaded, not
that the vessel is exempt from later consumption or manual unloading.

## Review, approval, and editing

Creating a plan creates a disabled draft. The player explicitly selects the site,
physical layout, ordinary research funding heart, lifetime debit budget, and
protected site/research reserves. Migration also requires an exact vessel and
provision target. The full sequence exposes prerequisites, local prices and
funding, attention, energy, duration, physical space/support, and research route.

Approval binds current site/funding consent, administrative authority, campaign
path and policies, and vessel role. Each remaining step receives a price ceiling.
More expensive ordinary quotes, changed civic terms or authority, a changed
research funding heart, loss, an existing withdrawal/authority transfer, an
unavailable vessel, a cancelled paid job, insufficient resources, and ordinary
command rejection pause the plan. Replenishment does not silently restart it.
The player must review and approve again; a lost completed asset requires editing
the remaining plan before purchasing a replacement.

The lifetime budget is gross debits attributable to plan commands: paid research,
paid construction, and shore biomass actually loaded aboard. Loading moves matter,
so it does not increase the engine's consumption statistic, but still consumes
this authorization budget. Ordinary upkeep and outside/manual spending remain
outside that command budget. Both applicable reserve floors are respected when
the construction site and research heart are the same body.

Editing changes the layout, funding, reserves, budget, vessel, or provision and
returns to draft status. Unfunded steps can be reordered; ordinary prerequisites
still apply. Editing cannot move an in-flight paid project to a different body or
vessel. Existing receipts and lifetime spending survive edits. Pause and cancel
stop future instructions, preserving installed organs, discoveries, loaded material,
and existing paid ordinary work. Cancellation does not refund or erase them;
ordinary project controls retain their own cancellation rules.

## Integration contract

State lives in `s.experiencePlans`:

- `createExperiencePlans(s)` returns the initial version-1 instruction state.
- `restoreExperiencePlans(raw, s, legacy)` strictly validates native state. Legacy
  saves return an empty disabled state, with no approvals or earned history.
- `experiencePlansAction(s, action, payload, api)` handles `life-plan-*` actions.
- `experiencePlansTick(s, forecast, dt, api)` observes actual ordinary work and can
  issue **at most one new ordinary command globally every five simulation seconds**.
- `experiencePlansView(s, api, forecast)` returns a pure projection without asking
  the engine for another forecast.
- `experiencePlansPanel(s, view, helpers)` reads `view.experiencePlans` and emits
  standard `data-action`, `data-life-payload`, and `data-life-form` controls.

Required API: `command(state, action, payload)` invokes ordinary `act`. The existing
`home`, `authorityReason`, and fleet quote/access helpers are used when available.
Pass the already computed engine forecast to tick/view. No full view, forecast,
whole-state clone, or unbounded catch-up loop is invoked by tick.

Root integration owns game initialization, restore/save version 19, the action and
tick hooks, view field, panel placement, and stylesheet inclusion. This module only
changes instruction state; every material/anatomy action goes through ordinary
validators and payment. The native state is capped at 64 plans, 48 steps per plan,
and 128 receipts per plan. Imported state cannot inject arbitrary commands,
research routes, targets outside the selected authored layout/prerequisites, or
unbounded counters. Receipt totals must match lifetime spending.

## Focused verification

`node --test tests/experience-plans.test.js`

Covers paid end-to-end shore and expanded nursery work, research provenance and
exact funding sites, named-vessel loading, resource/budget floors, changed consent
and authority, loss/cancellation, interrupted/repeated controls, duplicate manual
construction, physically crowded sites, bounded execution, truthful economy
completion checks, strict restore, pure views, and escaped functional UI markup.
Aggregate and browser verification belong to the root integration pass.
