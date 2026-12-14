# v0.23 local human response

This is a simulation-facing module, not a second diplomacy screen. Embed `hungerResponsePanel(s, view)` beside the ecology/feeding frontier panel once. It stays hidden until a reachable local anomaly is noticed.

## Integration

- Add `s.hungerResponse = createHungerResponse()` on new games. Serialize the native state unchanged. `restoreHungerResponse(raw, s, legacy)` must run after factions, sites, forces and ordinary statistics are restored; `legacy=true` is only for pre-v0.23 saves. Native missing or malformed records throw.
- Call `hungerResponseTick(s, forecast, dt, api)` after biosphere/swarm material updates and elapsed-time advancement. Expose `api.hungerBiosphereEvidence(s, siteId, {observerId})` using the biosphere worker's canonical evidence function. Observer scope is checked before calls: civic functioning local industry or an unveiled immediate neighbor, within the actual campaign theater.
- Route `life-hunger-response-*` to `hungerResponseAction`. Supported actions: `accept`, `reject`, `renegotiate`, with `{id, sourceId}`. Standard `data-life-payload` controls are already used.
- Add `hungerResponseView(s, api)` to the root view and `hungerResponseHistory(s)` to final life history. Pass `authorityReason` for paying-body authority.
- Force strategy wrapper: `hungerResponseStrategy(s, actorId) || militaryStrategy(s, actorId, api)`. Merge `hungerResponseOperationReason(s, options)` into the existing `conflictOperationReason` guard. This prevents fallback institutional plans from starting a new assault during their exact local warning/accepted limit. It does not recall existing armies.
- Pass `hungerResponseActionReason` to swarm work. It only blocks construction of a new foothold during a supplied assault physically fighting at that exact site. A neighboring defense cordon never switches off local digestion, conversion, ordinary feed or upkeep.
- `hungerResponseEffects(s, siteId)` describes actual supplied neighboring defense cordons and their operation IDs. It is informational and may support route presentation. No phantom damage/harvest modifier is applied.
- `hungerResponseThreat(s, actorId, siteId)` provides fresh cached local threat for other civic planning. It reads only that actor's report, not planetary alignment.

## Actual consequences

Each investigation consumes 18 from the existing faction bank and takes 30 seconds. New measurements require another paid inquiry after 90 seconds. The municipal network prioritizes resident safety; conservation custodians have the lowest ecological tolerance; the strategic directorate values independent approaches; industrial institutions tolerate more limited conversion where an actual paid production concession benefits them.

Warnings give 120 seconds to accept explicit local compensation and 240-second limits. Compensation is transferred from the named local/neighboring player body above its reserve into that faction's existing treasury. Limits freeze cumulative converted biomass and further assimilation deaths, cap destructive biomass, and name a maximum irreversible habitat-loss fraction. Breaches and successful compliance require subsequent located investigations. Payments cannot repair ecology or erase history. New offers are allowed after 60 seconds and a fresh report, but not while that institution's actual assault is in progress. A superseded agreement ID cannot be replayed.

Emergency convoys spend 90 from their existing institutional bank. They move at most 100,000 existing uncommitted native residents over 120 seconds to a reciprocal same-authority neighboring destination using `transferCivicPopulation`. Cohorts and collective commitments remain protected. Route loss/fighting interrupts future movement; arrivals are never teleported back or refunded as biomass.

Containment/war plans go through existing formation recruitment and `launchOperation`, so every body and supply cost, location, travel time, supported source, maintenance, battle and withdrawal remains authoritative. Severe locally confirmed threats can produce a common target among independently observing institutions. Coalition labels grant neither knowledge nor armies.

The narrow `forces.js` change only lets an explicitly tagged response strategy redeploy a standing, co-located paid defense into a local/adjacent assault; normal operation validation still applies. Generic strategies and distant targets cannot release that garrison.

## Validation

Focused coverage exercises paid delayed inquiry, player-fog-independent local knowledge, veils and distant ignorance, empty treasuries, divergent interests, paid concessions, atomic local compensation, repeat-click rejection, measured breaches/compliance, real conservative evacuation, interrupted routes, shared targets without free troops, real operational blockades, no remote local-work inhibition, escaped progressive UI, strict native restore, and replay-safe successor negotiations. Separate force-AI coverage validates paid redeployment and rejects unreachable/generic requests.

## Linked continental/ocean fronts

A paid report now contains `evidence.fronts`, separate from the named site's native-integrity and local-population figures. `hungerResponseFrontEvidence(s, actorId, gatewaySiteId)` first applies the same legitimate functioning-local-industry / unveiled connected-observation guard, then reads only destructive `hungerDomains.jobs` whose actual `siteId` is that gateway. A known continent, another gateway's receipts, and cooperative/tribute tracts do not disclose destructive evidence here.

Each row names its domain and contains affected square kilometres, the domain's explicit remainder-area denominator and fraction, actually processed kilograms, and actual residents lost. It does not copy the entire domain's global totals. Large or lethal linked-front losses can therefore trigger a warning, evacuation planning and a coordinated campaign against the reachable gateway even when its own native habitat is intact. Ordinary treasury, resident-route and force validators are unchanged.

New accepted gateway terms snapshot `frontLimits` and prohibit additional destructive area, processed material or casualties through that gateway, including a newly opened destructive domain front. Only the next paid, reachable observation can verify that breach. The UI and retained history distinguish these limits from local habitat damage.

The response schema is version 2. Exact version-1 records migrate with empty observed-front histories and `frontLimits:null`; old promises retain their original local-only scope rather than acquiring retroactive remote terms. Domains must be restored before responses so new cached measurements can be checked against their cumulative canonical receipts. The current `hunger.js` order already does this. No additional engine hook is needed.

Five focused linked-front tests cover paid delayed evidence, unrelated/veiled gateway ignorance, distinct healthy local ecology, exact caps and delayed breaches, actual paid conservative civilian movement, real gateway coalition targets without free troops, forged receipt rejection and non-retroactive old-promise migration.
