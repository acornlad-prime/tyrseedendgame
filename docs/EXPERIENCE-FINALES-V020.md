# Playable undertakings and Mother aftermath (v0.20)

## Four independent pressures

No class selection is required. Any supported undertakings may run together, and every one retains its own material requirements.

- **Host:** a personally owned inhabited ark or brood vessel with at least 2,200 embodied biomass; a real source with 1–6,000 finite feedstock; 600 freshly loaded source biomass physically delivered elsewhere; an actual 70-capital escort carried and landed; a viable supplied stellar refuge. Exhaustion is the source's existing simulation, not an invented scene timer.
- **Dominion:** three actually occupied, connected terrestrial regions. Pay three new ordinary settlements with different services, extraction and authority. Maintain all three while satisfying the same real network and supply constraints.
- **Partnership:** two inhabited consenting civic places; new jointly funded waterworks (150 player + 100 partner) and grid (200 + 120). Actual agreement withdrawal, lost assets, population loss and lack of services interrupt the attempt.
- **Commonwealth:** two materially founded independent descendants, each retaining her own site and authority. Each accepts and pays half of a new security agreement. The four resulting wardens remain separately owned, physically present, and supplied.

Every challenge requires 60 continuously supplied simulation seconds after its last necessary real work completes. Supply failure resets this observation; ticking without the prerequisite work cannot fulfill an undertaking. Completion grants no invented currency or power. Its delivered reserves, installed paid organs, completed civic assets and real defenders are the continuing gameplay value.

## Five additional Mother resolutions

The ordinary finale remains the authority for earning the ending. On successful completion, the integration passes its actual project to `experienceFinalesHandoff(s, project)`. If this is a fresh supported result, its exact ending is retained in `resolution.pendingEnding`, and an optional new sequence becomes playable:

| Earned result | Additional work |
| --- | --- |
| Separate | Newly load, escort, voyage, unload and sustain a different viable refuge |
| Resist | Build new defensive anatomy, fund and complete a 160-biomass ordinary defense operation, sustain two homes |
| Join | Load fresh provision, voyage to the actual consenting lineage port, physically hand over 300, retain 300 aboard and sustain home and compact |
| Bargain | Complete new jointly funded civic waterworks, pay a new provision installment or maintain the accepted stewardship clause, sustain society and compact |
| Replace | After actual Mother defeat, build new collector, feeder and nursery tissue at the captured First Appetite, maintain viable net production |

The new handover obeys Mother and fleet ledgers and uses canonical fleet source-lot history. Original stock carried before the undertaking cannot impersonate newly assembled provision.

`life-finale-keep-ending` always retains the exact previously earned result. It records incomplete additional work honestly and restores no lost assets or lives. This remains available after optional extinction. `life-finale-cancel` only abandons the authored undertaking; ordinary paid projects, agreements and journeys require their own cancellation or recall controls.

Completed legacy games receive nonmaterial visits only. Legacy already-funded finale projects finish under their existing semantics. Their migration path grants no v0.20 material completion records.

## Final visits

Completion pauses at up to four actual places drawn from the resulting resolution, source, destination, origin and independently owned descendants. The player visits two available places, sees their real population, reserves, health and ownership, and chooses to listen, leave a personal name or leave quiet space. These are attention visits, not invented transport. The last action restores the preserved ending and enters the existing coda.

## Integration contract

- Initialize/restore `s.experienceFinales` with `createExperienceFinales(s)` / `restoreExperienceFinales(raw, s, legacy)`, after ordinary fleet, forces, governance, federation, descendants and Mother restoration.
- `experienceFinalesAction(s, action, payload, api)` returns `null` for other namespaces. `api.command(s, action, payload)` must call the ordinary public command gateway; `api.route(s, sourceId, targetId)` returns a currently permitted route; `api.note` uses ordinary notes.
- Call `experienceFinalesProjectCompleted(s, project)` immediately after successful **build side effects**, never because a project disappeared from its queue. Canceled projects cannot be fulfilled by unrelated later construction.
- Call `experienceFinalesTick(s, preTickForecast, dt, api)` after ordinary project/governance/fleet/force effects. Preserve `preTickForecast.dominionRates`: the exact government job's completion must be observed, not inferred from a later unrelated settlement.
- Call `experienceFinalesHandoff(s, project)` after `lateComplete` has produced the exact ordinary ending. While `resolution.pendingEnding` exists, block starting another ordinary finale.
- Route `life-finale-keep-ending` early whenever a prior earned ending is pending, including after extinction or when an unrelated decision would otherwise block the UI.
- Freeze stepping and reject material commands during `experienceFinalesInAftermath(s)` as well as in ordinarily ended worlds. Use `experienceFinalesAllowsEndedAction(action)` for the exact finale allowlist: keep-ending, aftermath, visit, personal, end and inspect. Existing inspect/scale and coda exceptions remain the engine's responsibility.
- Expose `view.experienceFinales = experienceFinalesView(s, api, forecast)`; render `experienceFinalesPanel(s, view, helpers)` and import `experience-finales.css`.
- Append `experienceFinalesHistory(s)` to the existing epilogue. Only completed material records claim fulfillment. Historical completion survives later ordinary loss without requalifying its former owners as current owners.

## Evidence and limits

`node --test tests/experience-finales.test.js tests/experience-finales-flow.test.js` covers 21 cases: all four distinct challenges, all five staged outcomes and final visits, exact bypass, interrupted extinction and unanswered optional prompts without fabricated choices, old completed saves, source exhaustion, cargo provenance, genuine consent and separate ownership, canonical net upkeep, canceled-project identity, bounded native state, forged completion rejection, and preservation of valid history after later loss. The five full staged flows deliberately use explicitly prepared late states; they do not claim to earn their older base-game endings from a fresh opening. The integration campaign suite separately exercises earned public-engine checkpoints and whole-save round trips.
