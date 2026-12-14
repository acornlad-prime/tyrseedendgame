# The Long Hunger v0.17: what was built versus the original design

## Bottom line

The game now contains the full five-act journey, from a hidden seed to a living regional network, planetary power and offworld lineage. The original central idea is substantially present: your anatomy supplies your economy, your military and your ability to govern, while later civic institutions and autonomous minds can own things you cannot simply take. The opening human settlement and water pact use a simpler, separate model, so that ownership claim is not universal.

It is a playable, systems-heavy interpretation of the original design, with bounded versions of its politics and adversaries. It is not yet evidence that the intended 10–15-hour campaign, equally satisfying strategic paths, emotional progression or replay value have been achieved. Those require actual players. Some of the original imagined breadth is also narrower in the implementation, particularly the sibling rival and migrating organism.

This comparison reads the entire original [design](DESIGN.md) against the local v0.17 source at `48d08ab`, and checks supporting campaign reports. Its original basis is a source/content audit. A separate continuous live UI playthrough has since completed the Separate ending; that narrower hands-on evidence is summarized in [PLAYTHROUGH-IMPRESSIONS-V017.md](PLAYTHROUGH-IMPRESSIONS-V017.md), rather than being treated as verification of every source-described branch. Separately, the release review verified the published v0.17 footer and asset fingerprint `ef93d3a2c04e02b0`, matching the local build, after deployment of main `37555dd943d5528267ecc773c09a3ec2935b0e31`. That deployment check is reported evidence, not an independent checkout comparison performed for this audit. No source code or balance was changed for this report. Subsequent hands-on findings were checked against source and incorporated into the qualifications below. The live route earned Host and Partnership, but did not test Dominion, Commonwealth, a Mother compact or stellar combat.

## What you actually do

1. **Make a self-supporting body.** Feed for starting biomass, buy automatic feeding tissue, then choose between more collection, power, senses, cognition and protection. Resources spent on organs are tied up in living anatomy.
2. **Build a network that works locally.** Explore adjacent sites, establish roots, give them enough local biomass and power, and connect their supply. A large reserve elsewhere does not automatically fund a starving new branch. Grow a second heart so losing your birthplace is survivable.
3. **Choose obligations as well as expansion.** Bargain for human access, supply a settlement, deploy forces, or entrust a region to a daughter. Those choices change ownership and who receives production, rather than merely changing a relationship label.
4. **Build a planetary body.** Research larger patterns, solve space and support limits, develop continental infrastructure, and negotiate where immense organs may go. A daughter or civic institution can refuse a proposed use of its ground.
5. **Prepare a viable departure and future.** Build and provision an ark, decide what anatomy and people to carry, reach an offworld shore, and make it work. Then confront Mother through belonging, resistance, bargaining, replacement or separation, and choose your descendants' inherited priorities.

The central repeated decision is where to put your next investment: productive tissue, local power, reserve material, cognition, military support, or an agreement that grants useful access but creates obligations.

## The five acts

### I. Germination: strongly represented

**Original:** one vulnerable body, several possible starts, quick feeding automation, visibly different anatomical choices, the first human encounter, language and a second viable core.

**Built:** four authored starting places: foundation, marsh, quarry and reservoir. Their starting reserves, local power, feedstock, regeneration, exposure and access differ. Automatic feeders, collector crowns, listening tissue, nerve chambers, armor and mobile scouts all exist. The first visitor supports all four proposed responses: withdraw, observe, display or attack. Understanding the visitors and growing another heart are real research/construction milestones. Anatomy changes the procedural creature drawing.

**Difference:** this is a prerequisite-based opening, rather than five equally available first specializations. Armor needs defensive research; cognition and senses lead into the broader choices. The original's illustrative “mobile hunting organism” is represented more generally by mobile roles and later military bodies, not a distinct opening hunter branch.

**Unverified:** whether different starts feel sufficiently different to a new player, and how quickly a person discovers automation. Existing scripted low-input openings install the first feeder at 15 simulated seconds; that is not a timed novice result.

### II. Rooting: geography and resilience are real

**Original:** specialize sites, move supplies over limited connections, bargain with nearby humans, survive branch loss, and create a daughter who chooses a name.

**Built:** six opening sites have distinct resources and connections. Local reserves, local energy, capped transport, import requests and supply priorities make placement matter. Organs can be reabsorbed or relocated for a cost; emergency withdrawal can move actual anatomy while rear guards buy time. Reserve hearts preserve continuity. The early Free Cities water-service agreement consumes energy in return for continuing income, but is not represented in the later binding-agreements ledger. Saint Orison has 18,000 residents but no modeled civic owner or industry: learning the language and meeting ordinary expansion requirements permits an 80-biomass root without a civic treaty. This is a real simplification of the original local-government/access idea, not just a missing label. Delegation gives a named daughter real holdings, reserves, anatomy and stationed groups; she can pursue her own work.

**Difference:** no detailed transport-routing editor or tactical creature control is required. You work through site priorities, aggregate groups and defined operations, consistent with the original's manageable-strategy intent.

### III. Revelation: the principal set pieces exist

**Original:** public discovery changes politics without revealing every organ; four human blocs act independently; a city becomes part of your body; another seed becomes a competitor.

**Built:** deliberate recognition, conflict and investigation/disclosure can produce revelation, with distinct political consequences. Awareness, identified sites and dated capability observations are separate. Hidden reserve hearts are not automatically exposed. The Continuity Directorate, Free Cities, Industrial Combine and Renewal Movement have different interests, funded projects and military behavior tied to surviving support assets.

The City Under Your Skin is the City of Leth. You can shelter it, coordinate evacuation, offer smaller aid, claim the ground after actual departures, consume it, or defer. Sheltering leaves residents and their civic authority in place and creates continuing local service demand. Evacuation moves real residents along funded neighboring routes. Claiming does not instantly erase the population or grant you the inhabited city.

**Observed decision-copy gap:** Leth's consumption choice states its 80-biomass fee and destruction, but does not explicitly state the material payout. Completion transfers `min(1,200, remaining Leth feedstock)` biomass into the site funding the project, normally the primary heart. With enough remaining feedstock, that is 1,200 gross or 1,120 after the upfront fee, before operating and opportunity costs. Work takes 120 supplied seconds, two attention and three energy. It destroys Leth's population and industry, removes civic ownership, sets Free Cities relations to −100, and ends their treaty and the early water pact. There is a real predatory reward; its advance explanation is incomplete. This is a source-checked interpretation of the live option, not a consumption choice exercised by the reviewer.

Bracken, the other seed, grows paid anatomy, researches, expands, recruits bodies, negotiates civic accords and can fuse with you. Fusion retains a second perspective. Its late territorial offer can exchange an old holding for permission to establish a new one.

**Narrower:** Bracken has two implemented personalities, cultivator and consumer. It uses the early pattern/body economy plus a bounded continental rivalry agenda, rather than the player's entire late research/stellar progression. There is no third lineage-devoted sibling personality. The original describes that personality as an example, so its absence is a breadth difference, not proof the whole sibling requirement is missing. Rival competition is most tangible over territory, support and relationships; there is no general exclusive-discovery race.

### IV. The Living World: scale adds commitments

**Original:** continental thinking organs, collecting crowns, living transport, a mobile ark and planetary nursery; retained earlier places; meaningful daughter refusal over land use.

**Built:** all those major forms exist. Continental mind, crown array, living transit and orbital nursery are maintained projects; worldroots, arks and advanced organs also occupy real space and support. Earlier regions remain in the world and Earth overview, with their residents, industry, anatomy and authority.

Daughter refusal has concrete responses: use another site, fund a shelter-preserving redesign, compensate and transfer holdings, grant independence through governance, or use actual forces for coercive reintegration. Her permission does not substitute for the civic institution's permission. These options change assets and ongoing services.

**Narrower:** planetary growth is represented by map locations, illustrations, project panels and numerical obligations. There is no freely sculpted continent or continuous territorial mesh. That is a presentation/simulation choice; the original already proposed sites and aggregate structures.

### V. Inheritance: spaceflight is a beginning, not the victory button

**Original:** Earth becomes part of a small stellar arena; Mother progresses through contact, demands and intervention; actual post-launch play ends with a chosen future and seed inheritance.

**Built:** six offworld destinations cover refuge, uninhabited resource ground, settlement/contested space and lineage holdings. Earth remains a drill-down aggregate. Voyages follow connections, consume carried resources and require lawful or militarily secured arrivals. A hostile arrival does not hand over the shore for free.

You can transport installed organs, found a functioning local body, settle willing human passengers, and endow descendants. Independent-home qualification requires sustained local production and supplied anatomy without imported material. Mother owns productive and support assets; interventions need actual forces and support. Her agreements include routed provision or civic stewardship, enforceable obligations, counteroffers and breaches. New provision terms respond to earned independence, treatment of daughters and supplied stellar military strength.

Five final resolutions are present: join, resist, bargain, replace or separate. They have material conditions, followed by a paid inheritance project. Inheritance chooses appetite priority, treatment of native civilizations and autonomy. Materially creating descendants is separate from writing instructions.

**Narrower:** one mobile ark is modeled. The original explicitly allowed a “migrating organism or brood fleet,” so the implemented organism/ark is a valid choice within that scope; the alternative fleet image is not a separate fleet-building system. Small carriers improve transport; the settlement-carrying ark is a separate form, rather than the same carrier evolving through every scale. Final resolution pauses the campaign with an ending. An endless subsequent-generation simulation was not a requirement of the original design.

**Observed pre-launch cargo limitation:** in the completed live run, the ark reached the Equatorial Ascension with roughly 3,512 carried biomass while the rooted port held about 50. The 1,400-biomass orbital nursery requires local ashore funding, infrastructure permission and its prerequisite installed mobile nursery. Source and controls provide loading from port to ark, but no general transfer back from ark biomass to the Earth port. Passenger settlement and founding are separate stellar actions, not an unloading substitute. Ordinary local production, connected imports or other legitimate local recovery must fund construction ashore. This is a confirmed one-way cargo/funding limitation and a potential planning trap, not an impossible campaign state or an explicit unloading feature promised by the original design.

**Unverified:** the original explicitly wanted several hours of worthwhile play after launch. Offworld mechanics exist, but no human-duration evidence establishes that promise.

## Core systems: what the design means in practice

### Economy and anatomy

- **Biomass, energy and attention all matter.** Biomass is spent locally and reserved for projects; installed tissue is recorded; reabsorption takes time and returns only part of the investment.
- **Energy constrains actual output.** Maintenance and obligations compete with discretionary work and gathering. Forecasts distinguish productive capacity from actual output and explain energy, feedstock, fuel and other blockers.
- **Geography cannot be ignored.** Remote roots need local operating capacity. Transport has throughput limits. Spending everything on power at a new colony can leave it unable to afford its first feeder.
- **Attention limits simultaneous commitments.** Work and project priorities decide what proceeds when coordination is scarce. Nursery standing orders automate creature production while keeping a chosen reserve.
- **Physical layout constrains expansion.** Organs use space and support. Advanced support anatomy, paid molting, reabsorption and relocation offer different remedies.
- **Discovery has three real sources.** Remembering uses inherited tissue/signals; studying needs encounters, field observations or working experiments; inventing needs sufficient cognition. Routes can differ in cost, duration and attention. Learning a pattern does not install the organ.

The prototype's numerical nursery example was illustrative, not copied literally. The implementation uses continuous rates and ordered work priorities rather than the exact three allocations in the document.

**Observed research-guidance gap:** the live review established an owned Northwater reservoir with completed listening tissue, yet the field route for *A roof that breathes* remained blocked behind the generic instruction to observe a relevant “water, mineral, civic or energy site.” Source confirms that this particular pattern accepts only Saint Orison, the City of Leth or the Southern Canopy. The selected site must be discovered, commanded, nonruined and living, with local listening tissue; the route also needs at least three commanded cognitive capacity and the ordinary pattern prerequisites. Reservoir observations are valid for other discoveries, but not this one. This is a genuine site-specific research choice with an insufficiently specific explanation, not evidence that the reservoir's sensor failed to register. The available laboratory route costs 288 biomass and 180 seconds; the eligible field route costs 216 and 150, with both using two attention and three energy. The live reviewer proceeded through the laboratory route. No state or code was changed for this check.


### Forces, intelligence and recovery

Six roles exist: scout, defender, envoy, gatherer, carrier and heavy combat body. Groups have actual locations, readiness, supply, paid bodies and adaptations. Armor, fast limbs and efficient metabolism trade strength, speed, work and upkeep. Operations include taking or defending sites, contesting projects, defending connections and organized withdrawal, with loss/withdrawal conditions.

Opponents' forces and plans depend on material and support. Capability reports can be stale or incomplete. Losing a branch can leave reserve hearts, transported tissue or an ark from which to continue. Power failure shuts down discretionary activity and exposes a survival window before deterioration. These are implemented recovery mechanisms, not just defeat narration.

### Politics and ownership

The later political systems are one of the strongest matches to the original. Modeled civic industry, daughter reserves and another seed's anatomy are not automatically yours. Agreements specify access, production shares, land uses and service commitments. Institutions can refuse terms or counteroffer; a change of policy does not dissolve existing rights. Occupation requires supplied force; reconciliation costs material and restores authority. v0.17 also prevents occupation from receiving the productivity benefit of genuinely independent civic government.

There is an important opening-game exception. All six basin sites are initialized with no civic owner and zero industry, including inhabited Saint Orison. The early water pact is a separate regional state: it costs two energy at your primary heart, pays 0.35 biomass per second while supplied, affects trust and can provide political protection. It does not create a binding-ledger record, assign civic ownership, or make Saint Orison access depend on consent. Its income is an abstract service reward rather than a payment deducted from the later Free Cities treasury. A later Partnership regional transition or negotiated treaty can create an actual access agreement for faction-owned territories, but does not itself give Saint Orison a civic owner.

The hands-on UI finding of “No external claim,” zero industry, an enabled root action and no binding agreement therefore reflects the underlying model, not merely a presentation omission. The ledger wording also fails to acknowledge an existing meaningful water promise. This is a concrete limitation relative to the original ambition that the first towns have their own government and economically grounded bargains. The code establishes the separate structures, not whether their final-design simplification was deliberate.

**Observed price-copy gap:** the policy explanation says “Negotiated corridors cost 80 biomass,” but the separate *Negotiate a treaty* action costs 100 biomass from the primary heart, 60 supplied seconds, one attention and two energy. It also needs an available envoy on the institution's territory. After obtaining access, establishing each negotiated root costs another 80 biomass, 45 supplied seconds, one attention and two energy, and adds one local service energy obligation. The first treaty plus one root therefore costs 180 biomass before envoy and subsequent anatomy costs. Tribute roots instead cost 180 each; ownerless roots cost 80. The live reviewer saw the 100-biomass treaty project start while the enabled button showed no price. The 80 figure describes rooting, not negotiation, so this is incomplete/ambiguous advance pricing rather than evidence that the game charged the wrong amount.

The boundaries are authored and numerical: a finite menu of treaties, service levels, production shares, mandates and responses. There is no unrestricted diplomatic text negotiation, which the original did not require.

## Four ways to succeed: real conditions, overlapping identities

The four original strategic configurations exist as live conditions, and can coexist:

- **Devouring Host:** an actual launched ark and a proven self-supporting offworld home. Permanent stripping and finite cargo create the intended consumption/departure decisions. Important qualification: the Host condition does not require predation or Earth-wide consumption, so a cooperative emigrant can qualify too. The name is more specific than the actual condition.
- **Living Dominion:** maintain three supplied, inhabited, productive occupations and contain a real challenge. Control brings extraction, services, resistance and garrison costs.
- **Planetary Partnership:** sustain a jointly funded, consenting settlement of at least 100,000 residents with continuing local services. This is a concrete implementation of the original collective-settlement victory; joint defense or other alliance projects alone do not provide an alternative Partnership qualification.
- **Brood Commonwealth:** establish three materially born, independently viable descendants. Giving a daughter a name or changing the mind-policy label is insufficient; viable bodies, endowments and local production matter.

The separate Mother resolution provides the second layer the original requested. Hybrids and costly reversals are possible. This should not be advertised as four isolated campaigns or every conceivable pairing of configuration and Mother response: some pairings have additional or conflicting requirements.

**Still unproven:** equal depth and enjoyment across predation, domination, cooperation and autonomy. A reachable ending is not proof that the predatory route has as much personality, culture or satisfying decision-making as the others.

## Content and presentation

Directly counted from current exported definitions:

| Original approximate target | Present content | Interpretation |
|---|---|---|
| Five acts | Five acts | Full progression represented |
| About 24 Earth regions | 24: six basin plus eighteen world regions | Matches the scale target |
| About six final locations | Six offworld destinations, with Earth shown additionally | Comparable compact final arena |
| About 30 organs/forms | 24 organs and six creature roles | Matches the combined target |
| About 45–60 major discoveries/projects | 35 discoveries, four megaprojects, nine civic project definitions | 48 across these categories; not 48 research nodes |
| About 80–120 authored events | 78 supplemental scenes plus core encounter, identity, city, revelation and Mother events | Broadly near the lower end; mutually conditional scenes are not all seen in one run |
| Four human blocs, sibling, Mother | All present | Rival and faction behavior remains bounded |

Narrative includes the first contact Ilya (or Sora after her loss), Speaker Mara Venn, named daughters, Bracken and Mother. The player can earn a chosen name; Mother addresses the seed's inherited designation, Provisioner-Seven. Conditional scenes refer to actual places, conduct and relationships. Wonder, physical imagery and dry humor are in the text.

Presentation uses a growing procedural organism illustration, regional/world/stellar maps, preserved Earth detail, changing interface sections and explicit blocked reasons. Optional synthesized sound layers react to organs, logistics, industry, daughters and stellar activity. Daughters have distinct musical motifs, not recorded spoken performances. Save/export/import, pause, 1×/3×/10× and next-event controls are present; hidden/closed time does not progress through an offline catch-up system.

Visual spectacle, narrative attachment, interface clarity and accessibility in extended use remain player-experience questions. Their presence in source does not certify the experience.

## What is genuinely missing, narrower or not established

**No entire act or principal named system was found absent in this audit.** That is narrower than saying the original design is fully fulfilled.

**Optional images not separately implemented:** a brood-fleet alternative to the single ark; a lineage-devoted sibling variant; a carrier that itself grows into the settlement-scale vessel. These were examples or alternatives in the original vision. In particular, the single migrating organism satisfies the original organism-or-fleet choice, so absence of a fleet is not a missing core requirement.

**Concrete guidance gaps:** some innovation field-route blockers omit their eligible locations; the corridor policy quotes a root price without clearly separating the treaty fee; and the Leth consumption choice omits its explicit biomass payout. These were identified from live UI and checked against the actual source conditions and effects. They do not establish that the underlying research, charging or consumption calculations are broken.

**Materially narrower:** early Saint Orison has no modeled civic ownership/industry and its water pact sits outside the binding-agreement system; Bracken's late capabilities and rivalry; the Host's permissive qualification; the Partnership's particular settlement-based qualification; authored menus for politics; abstract planetary anatomy.

**Not established:** 10–15 hours for a first campaign, several human post-launch hours, equally compelling strategic routes, sustained replayability, the intended emotional arc, and full human usability/accessibility acceptance.

Existing reports strengthen the implementation evidence. Three bounded-input campaigns from different origins reach Separate endings with cooperative, Dominion and Commonwealth configurations, using only two to four lifetime manual feeds. They take roughly 3.5–4 hours of simulated time with perfect knowledge and immediate decisions. Those reports do not measure human playtime. One diagnosed seven-minute simulated gap between selected successful decisions is a useful playtest target, not proof of either boredom or richness.

A separate assisted UI route now demonstrates a continuous fresh game through Separate, with an actual passenger settlement and independently functioning offworld home. Mother’s new provision offer fell from 100 to 75 after independence qualified. The ending was mechanically earned but did not specifically acknowledge the run’s named people, sheltered city, territorial exchange or passenger cohort. This strengthens hands-on reachability evidence while exposing a personal-narrative limitation; it does not establish human enjoyment or the original duration targets.

The most useful next evaluation remains a first-time human campaign, followed by a contrasting route: observe what people understand, where they wait, what decisions change their plan, whether loss invites recovery, and whether becoming a parent feels earned.

## Evidence guide

- Original contract: [DESIGN.md](DESIGN.md), all sections.
- Opening, economy, local geography and time: `src/content.js`, `src/origins.js`, `src/engine.js`, `src/coordination.js`, `src/production.js`, `src/app.js`.
- Campaign, revelation, institutions and city: `src/campaign.js`, `src/revelation.js`, `src/institutions.js`, `src/world-content.js`.
- Sibling, daughters, governance and civic choices: `src/sibling.js`, `src/sibling-diplomacy.js`, `src/sibling-rival.js`, `src/governance.js`, `src/daughter-plans.js`, `src/dominion.js`.
- Anatomy, forces and survival: `src/anatomy.js`, `src/adaptations.js`, `src/forces.js`, `src/regional-mobility.js`, `src/strategic-operations.js`.
- Planetary/stellar progression and actual victory conditions: `src/late-content.js`, `src/late.js`, `src/mobility.js`, `src/mother.js`, `src/settlement.js`, `src/continuation.js`, `src/descendants.js`, `src/configurations.js`.
- Story/presentation: `src/story-content.js`, `src/story.js`, `src/identity.js`, `src/visuals.js`, `src/earth-view.js`, `src/preferences.js`.
- Previously recorded play-through-system evidence, not rerun for this document: [DIVERSE-ROUTES.md](DIVERSE-ROUTES.md), [PACING-REPORT.md](PACING-REPORT.md), [POLITICAL-TRANSITIONS.md](POLITICAL-TRANSITIONS.md), [RECOVERY-CAMPAIGN.md](RECOVERY-CAMPAIGN.md), [EARNED-EMERGENCY-FEASIBILITY.md](EARNED-EMERGENCY-FEASIBILITY.md), [EARNED-RIVAL.md](EARNED-RIVAL.md).

Some older evidence documents retain development-candidate or unpublished headings. Those labels are historical and cannot establish the current public deployment. This report deliberately separates observed source features, recorded automated journeys, and human acceptance.
