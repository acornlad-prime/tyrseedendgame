# Independent lives: implementation contract

The new record contains purposes, observations and receipts. It owns no body, bank, force group, discovery, build rate or source of income. It only recognizes Bracken and actual daughters with `status: independent` and a living physical heart. Entrusted, integrated and lost daughters never gain another independent economy through this feature.

Three continuing purposes change existing paid work:

- Living refuge: independent ecological research, then one more real feeding organ (Bracken's cultivation reef, a daughter's feeder).
- Second horizon: independent propagation / sovereignty research, then a genuinely new held heart beyond the purpose's original holdings. An attempted claim is not completion.
- Room for another mind: independent coordination / deep-cognition research, then additional paid thinking tissue.

Success rotates priorities; interrupted work redirects attention to a renewable refuge after already-funded work settles. Anatomy totals refer only to that mind's real holdings. Existing actor planners own every construction payment, dependency, work rate, territorial validation and refund. Daughter-specific priorities attempt at most once every 30 simulated seconds. Existing self-preservation remains first.

## Material relationships

Only adjacent independently controlled living roots can become neighbors. Repeated shared purpose or peaceful contact can establish an alliance. Competing funded claims to the same territory, or a consumer's incompatible appetite beside a refuge-builder, produce an explicit disagreement. Disagreement halts new voluntary assistance.

An ally with a protected surplus may send 40 actual biomass directly across that adjacent boundary into the reserve supporting a neighbor's already-paid project. This occurs at most once per 30-second global review, once per recipient project and no more often than once per pair per 120 seconds. There are at most 128 such retained transfers in a life. Own reserves, maintenance, continuing independent authority, adjacent geography and civic ownership are rechecked. The donation does not speed work, refund a construction charge, duplicate a treasury, grant central transit or grant the player rights. Its recipient's success or interruption changes mutual confidence. Integration or loss ends the independent relationship without erasing its material history.

## Integration

- Initialize `s.campaignRivals = createCampaignRivals(s)`.
- Restore with `restoreCampaignRivals(raw.campaignRivals,s,raw.version<20)` after sibling, daughter, forces and fleet state. Legacy imports start an empty observation account at the current elapsed time. Native v20 requires a valid record.
- Call `campaignRivalsTick(s,f,dt,campaignApi)` after elapsed time advances and before existing sibling/governance ticks. Do not call during a paused/modal/ended simulation. The new tick performs one bounded review without elapsed-time catch-up.
- Route `life-rivals-` actions to `campaignRivalsAction`.
- Add `campaignRivals: campaignRivalsView(s,campaignApi,f)` to the view and render `campaignRivalsPanel(s,view,helpers)`, importing `campaign-rivals.css`.
- Add the strings from `campaignRivalsHistory(s)` to the ending's existing history section. They report only observed purposes, work and real donor transfers.
- Existing planner hooks import the pure `campaignRivalGoals` and bounded `campaignRivalCanPlan` directly. No new campaign API callback is required. No common engine or save files are changed by this branch.

The panel is nonmodal. Ordinary player responses still use `api.command`: real recovery gifts, paid scientific competition/sharing, existing compact negotiation, or a specific territorial compromise/refusal. A stale undertaking token is rejected; a response never silently applies to the next project. Refusals cannot erase another actor's existing assets or consent.

## Verification

Focused coverage includes ordinary paid daughter research and prerequisite anatomy, three distinct purpose selectors, a 10,000-sim-second Bracken development run with periodic native restores, actual adjacent conservation and failed-aid settlement, stale-response rejection, strict malformed-save rejection, integration/loss boundaries, and pure escaped nonmodal rendering. The long run leaves the player's central reserve unchanged while Bracken builds paid reefs, thinking tissue and separate rooted holdings. Ordinary governance and sibling-planning regressions are also covered. Full aggregate and browser integration are the parent task's checks.

A passage with no lawful known neighboring ground changes to improving its own refuge after 180 seconds. Occupied territory is never cleared to make that agenda succeed. A last-heart loss stops peer funding immediately, even before the ordinary governance tick updates the actor's status.
