# Civic autonomy: bounded weak-choice correction

Development candidate; values are provisional. This corrects a concrete domination/authority contradiction, not a claim that the full campaign is balanced.

## What the comparison found

Before this correction, an occupied region could buy “independent” terms for the same 30 biomass and 45 supplied seconds as local or command terms, keep 65% forced extraction and its occupation/Dominion evidence, and obtain a 1.15× industry multiplier. Local administration provided 1.0× and command 0.7×, without compensating autonomy-specific resistance or garrison benefits. A synthetic industry-10 fixture produced player income of .04485, .039 and .0273 biomass/s respectively. This was a deterministic mechanics reproduction, not an earned campaign measurement.

Peaceful Combine/Directorate terms also made independent35 strictly more efficient than local35: greater production, 20 less upfront compensation, and identical service obligations. The initial institutional profile preferences did not impose a material limit on independent concessions.

## Small corrected rules

- Independent civic authority cannot be imposed while an occupation remains. The action explains that paid reconciliation, restored civic access and negotiated terms must come first. It takes no payment on rejection.
- Historical completed occupied-independent labels remain in the ledger, with original costs and extraction. Their effective operating administration is local while occupied, so they cannot collect the independent productivity premium. The government UI explains the distinction. No occupation, history, population or money is silently removed.
- Historical unfinished occupied-independent jobs pause. The existing cancellation returns the unused work fee; already performed work stays spent. Their explanation directs the player to cancel and reconcile rather than leaving an unexplained blocker.
- Newly proposed peaceful independent terms permit at most 15% player extraction. Independent production remains 1.15× and the independent institution retains at least 85%. Local Combine/Directorate terms may still negotiate 35% extraction at 1.0×, subject to the existing service, access and breach conditions. Existing civic profiles and breach demands are otherwise unchanged.

For industry 10 and equal steady services, independent15 costs 60 biomass and yields .01035 player / .05865 civic biomass per second. Local35 costs 120 and yields .021 player / .039 civic. Both require 45 supplied work seconds and identical work energy/attention. Local buys a larger continuing player share; independence is cheaper and supports greater civic output and the existing stewardship opportunity. These are gross industrial proceeds, not complete net site income, and do not erase ordinary energy, service or treaty costs.

The service cost itself is not altered. Occupation still has its paid garrison, resistance, relation damage and agreement breaches; reconciliation still costs 160 including 100 civic compensation and does not automatically repair every agreement.

## Explicit save and commitment compatibility

New civic offers alone record `rulesVersion: 2`. A missing marker identifies the historical offer formula. Restoration validates each offer against its own formula and preserves the exact object shape of old records; it does not add a marker or reprice them. Unknown versions and invalid new above-cap offers are rejected.

Already offered historical peaceful terms may still be funded at their exact old price. Historical funded independent35 jobs complete at their exact accepted cost and terms, provided the existing consent/service checks still pass. Completed peaceful independent35 terms retain their output and extraction. A subsequent new proposal uses the new cap but does not alter the currently signed terms until funded work completes. Dynamic refusals and remembered breaches continue to apply; compatibility does not invent perpetual access or consent.

The existing dominion ledger version and top-level game version are unchanged. No engine migration is required. Historical occupied-independent commitments are the explicitly disclosed exception in operational effect: occupation prevents independent productivity, and unfinished attempts cannot complete without cancelling and using the existing lawful reconciliation route.

## Verification and evidence limits

`node --test tests/civic-tradeoffs.test.js tests/civic-terms.test.js tests/dominion-reconstruction.test.js`

Focused assertions cover the player/civic proceeds and conservation of one production pool for both choices; no-charge occupied rejection; visible historical effective administration; paused historical jobs and exact partial refunds; historical offered/funded/signed peaceful35 preservation; strict new-rule restoration; native full-game offer round-trip; and restoration of the actual independence path after paid reconciliation. Existing consent and Dominion tests are included.

The earned political continuation uses appropriation and reconciliation, not occupied `dominion-terms`, so its chosen actions are unaffected. Its earlier earned timestamps are reachability evidence, not a controlled balance comparison for these new terms. No new earned campaign or human playtest is claimed here.

## Adjacent choices deliberately not retuned

Stewardship is cheaper incrementally when a stable qualifying Earth accord is already maintained, while routed Mother provision retains value when that pledge is unavailable, vulnerable or unwanted. Paid descendants exchange actual central property/command for independent lives and Commonwealth qualification. Their ethical objectives are not interchangeable with maximal central output. This audit does not justify an artificial stewardship penalty or cheaper independent minds merely to equalize every route.
