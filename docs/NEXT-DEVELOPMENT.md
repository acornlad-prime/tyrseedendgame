# Post-v0.14 development priorities

Source review of the rebuilt campaign, 18 October 2026. Update: all five tasks below are implemented and covered by the v0.15/v0.16 checks. Their original rationale and completion criteria remain below; see IMPLEMENTATION.md for current evidence. These are gaps against [the original design](DESIGN.md), not a new scope or a claim about completed playtesting. The existing game already has paid post-launch construction, settlement, independent-home proofs, Mother’s located economy, autonomous civic projects, reserve-heart recovery, and costly changes of control. Preserve those systems.

## 1. Implemented: keep a failing city’s evacuation on the actual map

**Player-facing gap:** When Leth’s shelter loses service, its entire remaining population instantly appears at the Orison Coast. The player cannot protect a route, stage the retreat, or restore service while people travel.

**Evidence:** [campaign.js:265–274](../src/campaign.js#L265) directly transfers the population after 120 seconds of arrears. The coast is not among [Leth’s neighbors](../src/world-content.js#L64). This bypasses the paid, incremental evacuation already implemented in [institutions.js:181–207](../src/institutions.js#L181). The design’s city crisis and geography sections require lasting, located consequences.

**Smallest substantive task:** Replace this remaining shortcut with an emergency evacuation commitment using the existing Cities treasury and legal neighboring destinations. Move actual available residents over time; preserve any cohort identities and stop when a route loses support. Let restored shelter service stop further departures without returning people who already left. This is a source-confirmed rules mismatch; no new runtime reproduction was performed for this review.

**Done when:** A failing shelter moves only real residents along supported neighboring hops; interruption, restored service, and save/resume preserve exact populations, locations, and paid capital.

## 2. Implemented: make Mother bargain with the civilization the player built

**Player-facing gap:** Peaceful negotiations mainly ask which fixed biomass threshold to pay. Earth’s treatment and the proposed inheritance do not change the compact’s substantive terms.

**Evidence:** [mother.js:71–98](../src/mother.js#L71) gates belonging/autonomy on 1,000/500 delivered biomass and a compact; [ratification](../src/mother.js#L218) follows supplied negotiation time. Finales do require live strategic qualifications, but the negotiation itself does not inspect their substance. DESIGN, Act V, calls for concrete demands concerning Earth and descendants, with Mother responding to the world actually made.

**Smallest substantive task:** Add one conditional, enforceable compact clause drawn from existing Earth production or voluntarily offered future-seed instructions. Give a materially different counteroffer, refusal, and breach consequence using the existing payment routes and intervention system. Existing independent minds must retain their rights.

**Done when:** Two contrasting world states produce different obligations and viable responses; honoring or breaching a clause changes actual supplies, access, or intervention, not merely dialogue.

## 3. Implemented: give Bracken an objective beyond its opening development loop

**Player-facing gap:** Bracken can grow and make real civic accords, but it does not become a competing late-game strategic agenda. Its forces only defend, and its research stops at the same four early discoveries.

**Evidence:** [sibling.js:104–124](../src/sibling.js#L104) uses the fixed research order; [157–167](../src/sibling.js#L157) only launches defensive operations. Expansion is restricted to unclaimed Earth locations by [48–53](../src/sibling.js#L48). The existing [civic accords](../src/sibling-diplomacy.js#L37) are materially funded and should remain. DESIGN’s sibling and independent-actor sections promise competition for maturity, discoveries, territory, and agreements.

**Smallest substantive task:** Add one personality-dependent rival objective over an existing valuable location or discovery opportunity. Bracken should commit its own reserve and existing groups or envoy, communicate its claim, and accept a territorial compromise or contest a conflicting player commitment. Loss of its actual source must interrupt the plan. Reuse the current board and operation rules before adding more technologies or places.

**Done when:** The player encounters a funded rival plan, can compromise or oppose it, and sees the result change an existing asset or opportunity; destroying its support prevents completion.

## 4. Implemented: allow an organized withdrawal while danger is present

**Player-facing gap:** The paid branch-withdrawal system is useful for peacetime reorganization, but cannot start when an operation involves either endpoint, including an enemy attack. That removes the retreat decision precisely when a branch is threatened.

**Evidence:** [strategic-operations.js:62–80](../src/strategic-operations.js#L62) rejects every active operation at those sites. Its existing manifest, transport budget, and real group journeys provide a strong foundation. DESIGN’s warfare/recovery sections explicitly describe preserving valuable anatomy while conceding territory.

**Smallest substantive task:** Permit a bounded emergency withdrawal under hostile pressure. Reserve a rear guard separately from departing bodies, retain packing and travel delays, and let capture destroy only assets still present. Keep the destination’s actual capacity and supply constraints.

**Done when:** A player can begin retreat during an attack, save selected paid assets through real travel, and lose what remains when the branch falls; no asset exists at both endpoints.

## 5. Implemented: let civic partners refuse a proposed change of terms

**Player-facing gap:** An access agreement currently lets the player select any supported service, extraction, and autonomy combination, including 65% extraction and central command, for the same small terms project. The institution does not negotiate that particular change.

**Evidence:** [dominion.js:49–65](../src/dominion.js#L49) checks access/occupation, [92–104](../src/dominion.js#L92) accepts and applies the selected terms, and [34–41](../src/dominion.js#L34) changes the real production split. Paid appropriation and reconciliation already exist; the missing piece is consent to negotiated terms. DESIGN’s Partnership and reversals sections require counterparties able to demand compensation, propose alternatives, or refuse.

**Smallest substantive task:** Add institution-specific acceptance and one concrete counteroffer for non-occupied regions, based on requested extraction, services, autonomy, and prior breaches. Apply new terms only after acceptance and supplied paid work; cancellation preserves the old agreement. Keep coercive changes behind the existing garrison-backed appropriation path.

**Done when:** An adverse proposal can be refused or countered, an accepted proposal changes the single real production split, and coercion/reconciliation have different costs, delays, and continuing agreements.

These priorities should be evaluated through decisions and consequences in playable scenarios. Definition counts, passing tests, and simulated elapsed time do not establish strategic depth or the intended first-campaign pacing.
