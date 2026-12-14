# Durable daughter ambitions (v0.24)

## Integration contract

State: `s.hungerAmbitions`, version 1. The engine outer save schema remains the parent integration's responsibility. Native restore calls `restoreHungerAmbitions(raw,s,false)` after daughters, governance, and actual projects have been restored. Old outer schemas call it with `legacy=true`; this starts an empty observer at the current elapsed time, without invented past assets, gifts, or relationships.

Register `createHungerAmbitions`, `hungerAmbitionsAction`, `hungerAmbitionsTick`, `hungerAmbitionsView`, and `hungerAmbitionsHistory`. Label: **Ambitions**. Action prefix: `life-world-ambition-`. Render using `hungerAmbitionsPanel(s,view,helpers)`.

The tick must observe after ordinary daughter work has advanced. It should also run while no daughter currently has a project, to observe completed/interrupted work. The view and history functions are pure. There is no job, demand, space, resource account, timer, passive reward, or additional work allocator.

### Required existing-planner hook

In the ordinary daughter AI, after urgent self-maintenance, use:

```
const ambition = hungerAmbitionGoals(s, d.id);
const purpose = ambition || campaignRivalGoals(s, d.id);
if (purpose && (ambition || campaignRivalCanPlan(s, d.id))) {
  // Existing ordinary paid goals loop, unchanged.
}
```

The existing expansion branch continues reading `purpose.expand`. This includes entrusted and independent living daughters. A negotiated delay returns a non-null empty goal list, so the rotating purpose cannot replace the agreed delay. Ordinary survival, unrelated paid projects, and existing mandates continue. The module imports the authoritative research definitions from governance; those definitions are read only inside functions, so this hook's ESM cycle has no top-level initialization dependency.

The ordinary command gateway is `api.command(s,action,payload)`. Requests call only `daughter-gift` (120 biomass) and `daughter-compact` (60 biomass). Passing `api.home` gives the view the actual funding source's name. Failure remains failure; no response is recorded and no replacement money is created.

## Implemented behavior

- Four persistent orientations with opening, funded undertaking, success/setback, changed objective, and late callback: refuge-builder, horizon-seeker, witness, willing unifier.
- Two concrete objectives each, requiring a newly observed and paid asset owned by the daughter. Research prerequisites are ordinary knowledge. A failed observed project moves to a smaller paid feeding fallback. Orientations never rotate because a timer elapsed.
- Evidence includes the actual Mother compact state, observed municipal agreements and their states, and recorded damage on her own ground. Evidence is a dated formation snapshot, not a claim that the current agreement still holds.
- One shared-reserve conflict per daughter pair. Two 120-biomass gifts cost 240 in real transfers; a short central reserve cannot pay both. Declining one phase's gift does not revoke transit, compact, civic, vessel, or holding rights.
- A separate route conflict when two horizon-seekers have a real common lawful neighboring destination. Only the ordinary first completed heart can own it. The alternatives remain other lawful ordinary routes or a negotiated ordering of requests; a label does not conjure a second destination.
- A negotiated delay ends only when the named other objective changes or its actual observed project settles, including failure or loss. No timer padding or replay after a large offline tick.
- Completed goals stop making requests. Their present promise suspends if the actual completed assets lose ownership or maintenance; history remains. Identity loss retains the personal history and gives nobody successor command. Histories and receipts are bounded.
- Native restore checks exact shapes, actors, sites, project source links, authoritative costs/durations, cumulative daughter spending/receipts, objective proof references, compact references, and conflict/delay references. A paid project cancelled immediately before saving is allowed to await its next observer reconciliation.

## Explicit limits

This observer does not install paid alternative transport capacity itself. Fleet construction, transport, daughter shelter redesign, and voluntary integration must still be undertaken through their existing interfaces and costs. No optional transport hook is required for this version, and a gift is never described as completing or reserving transport. Route negotiation changes the order of ambition requests; it does not cancel a previously funded daughter project or override her independent expansion mandate.

These are current-life arcs, not playable successor lives. Finite four-arc content complements existing correspondence instead of adding another repeating dialogue clock.

## Verification

`node --test tests/hunger-ambitions.test.js`: 12/12 pass. Tests cover all orientations, paid asset progression, fallback without refunds, conservation across competing gifts, rights separation, actual-outcome delays, route contention, ownership loss, pure escaped UI, native crossreferences, conservative migration, same-key interrupted projects, real compact receipts, and suspension when completed assets lose ownership or maintenance.

Additional pre-integration regression run: 40/44 across ambitions, campaign-rivals, and daughter-plans passed. The four unchanged existing tests fail on the base branch behavior: old Uplands display-name expectation, Bracken's long-run purpose-count threshold, and two daughter-plans fixtures that do not finish the microscopic opening. These files were not edited by this branch; the ambitions module is not registered in the engine on this branch.
