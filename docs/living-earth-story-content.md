# Living Earth: regional story content

## Delivered scope

This authoring wave contains six eight-scene regional campaigns, eight recurring adult character profiles, 48 substantial scenes, and 18 region-specific continuity passages. The main scenes total 6,542 words, each 128–148 words before choices, optional detail and continuity variants.

This is **declarative authored content**, not a claim that every response is already playable. Its module does not import the engine, execute commands, award resources or trust, create residents, transfer ownership, establish consent, or modify a save. A `nativeBinding` describes the intended ordinary action; only the runtime adapter can verify that the action, quote, guard and durable receipt actually exist.

Additional alien arrivals, playable inheritance, the separate path-story wave, ordinary-life wave and reckoning wave are outside these three files.

## The six campaigns

1. **Antarctic first witness:** a labeled specimen becomes an observed neighbor; water, inspection, an alarming invitation into living tissue, a real service interruption, and a return to the first place test the relationship. First contact concerns bounded observation, specific capability disclosure or honest deferral, rather than disguising an organ purchase as a social decision.
2. **The Patagonian bay:** a paid Magellan arrival leads to a cleanup bargain, an upland corridor, dependence, protected departures and a repeat passage. Inés and Mateo disagree constructively about a harbor and its neighboring working landscape.
3. **The Atlantic-linked industrial port:** inland Rhine–Ruhr works connect to Dutch river and North Sea freight. Workers bargain over repairs, a binding stop, living incorporation, cleanup closure, imposed quotas and the next ordinary shift.
4. **The delta evacuation:** the Dutch water board needs a real receiving authority, departure, arrival, support and another decision about return. Emergency aid does not enroll residents. Forced living custody has a distinct release scene.
5. **The dryland correspondence:** Gulf waterworks, East African Rift districts and Australian interior stations retain separate authority, access and supply requirements. The same alien can be useful in all three places without creating an imaginary continuous corridor.
6. **The Pacific approaches:** Indonesian island pilotage, independent boats, finite fisheries, supported rescue, living intimacy, changed shores and organized resistance lead to a fresh invitation or an avoidance route.

## Cast and continuity

- **Dr Anika Rao**, 46: existing field/ecology observer; primary base at the Antarctic station. Her prior logs are preserved.
- **Ruth Mensah**, 52: existing municipal and arrival witness; primary base in the Dutch delta. Testimony about another region never implies automatic physical travel.
- **Inés Alarcón**, 41: Magellan tug captain and cooperative pilot.
- **Mateo Vera**, 36: Patagonian cooperative surveyor and access negotiator.
- **Lukas Adler**, 49: Rhine–Ruhr maintenance fitter and elected works-council delegate.
- **Noor van Dijk**, 38: Dutch water-board engineer and emergency routing officer.
- **Leila Haddad**, 44: Gulf desalination reliability engineer and interregional liaison, without authority over the receiving districts.
- **Ayu Pranoto**, 33: Indonesian inter-island pilot and cooperative dispatcher.

All are fictional adults. New profiles supplement rather than replace the existing named households, officials, first-contact characters, minds or observer system. Profiles are not census entries. The eventual character adapter must locate and bind each living speaker before presenting an in-person scene. Where physical presence cannot be established, use explicitly attributed live correspondence or a dated record; do not silently teleport a speaker. A recording is never proof of a living person.

## Data contract

Exports:

- `LIVING_EARTH_STORY_SCHEMA_VERSION`
- `LIVING_EARTH_ACTION_SEMANTICS`
- `LIVING_EARTH_CHARACTERS`
- `LIVING_EARTH_CAMPAIGNS`
- `LIVING_EARTH_STORY_SCENES`

Every exported nested value is frozen and JSON-serializable. The module has no executable simulation callbacks.

A scene supplies a stable `id`, `campaignId`, `order`, `title`, `siteIds`, `characterIds`, main `body`, `triggerIntent`, `requiredProof`, `choices`, `revisitCondition`, optional detail, continuity variants and presentation constraints. An ordered successor requires an actual prior decision and native outcome. A timer or chapter number alone cannot resolve a promise or complete a job.

`nativeTrigger` supplies the minimum act, exact action/proof site, required and alternative proof IDs, and all `knownSiteIds`. These are instructions to a trusted proof registry, not arbitrary saved predicates. Human-readable `requiredProof` can be stricter than a broad proof ID. Where the adapter cannot establish the stronger condition, the scene or affected response must remain unavailable.

A choice supplies its stable ID, player-facing label, `actionSemantic`, intended outcome, required evidence, and hook status. Its `nativeBinding`, if present, is a narrow descriptor such as `{ kind: 'water' }` or `{ kind: 'stop-work' }`. It is not a command, payload or permission. There are at most three choices per scene. Deferring first contact changes the pending encounter but cannot count as a completed relationship milestone.

## Native proof details

The ordinary proof vocabulary includes contact, installed anatomy, inhabited population, paid operating services, actual regional work, evacuation, passages, measured conversion, quota receipts, supported incorporation, paid inspection, dependence, shortage, region cycles and maintained habitat.

The stricter proofs are important:

- `service-interruption`: a real previously operating installation has actually stopped or lost support; a general food shortage is insufficient.
- `passage-arrival`: a completed paid passage reached the bound destination. Having departed from that site is insufficient for an arrival scene.
- `people-arrival`: actual residents reached the bound reception site through a completed supported journey. Cargo or a proposed timetable cannot satisfy it.
- `coercive-incorporation`: a real surviving cohort is currently held coercively. A past forced action followed by release must not produce present-tense captivity.
- `remediation-complete`: net containment meets the finite burden while the actual containment remains maintained. A timer, gross processing total or released material cannot count as completed cleanup.
- `resistance`: actual organized hostile activity or paid local resistance exists. Prose never spawns an enemy fleet or awards combat outcomes.

The Antarctic water scene binds the inhabited `city` root, with `reservoir` as known nearby context. It does not ask the water adapter to serve an uninhabited basin. All dryland stages name their own bound site. The Atlantic foundry is inland; the Dutch delta is not the Indian granary. Cross-border and maritime links retain actual transport requirements.

## Meaningful choices and enforceable terms

Some choices use ordinary projects, inspections, quotas, finite harvests, conversion or transport. Others change what the organism is allowed to do:

- Bounded observation requires an actual site-scoped guarded agreement.
- Honoring refusal and protecting residents require enforced local prohibitions on forced custody and fatal treatment.
- A stop-work undertaking must change the real harvest forecast and block covered new destructive commands.
- An accepted frontier limit needs the existing actor/site demand, actual compensation and later observed compliance or breach.

A resident-protection promise does **not** create a physical route, transport capacity, receiving consent or a guaranteed arrival. A local promise does not control an independent daughter, foreign authority or other unrepresented place. Withdrawal must be explicit and preserve the earlier commitment and any breach.

Useful paid work does not confer ownership, consent, forgiveness or a reputation reward. Its social payoff appears in later specific willingness, ordinary conversation and practical cooperation, subject to real evidence. Destruction remains a materially compelling choice with actual gains, constraints, depletion, witnesses, flight and capable organized resistance; it does not trigger an abstract scolding meter.

## Living incorporation, forced custody and fatal consumption

Each campaign has three distinct witness passages. These are reused by that campaign’s scenes only when exact evidence applies:

1. `voluntaryLiving`: a continuing supported person/cohort, an applicable affirmative decision and non-coercive status.
2. `coerciveLiving`: a continuing supported person/cohort under unresolved forced custody. Support is life, not consent or permanent labor authority.
3. `fatalConsumption`: actual completed fatal processing or explicitly attributable consumption death. Its victims cannot speak as continuing people. Stored recordings remain recordings.

Never infer that a named observer belongs to a general local cohort. Never infer death from low population, native habitat loss, departure or a policy flag. Multiple fates can coexist at a site: select or combine testimony by its bound subject and source identifier, not by a blanket regional moral category. Preserve the variant and evidence attributed to an earlier testimony rather than rewriting it after an unrelated later action.

## Remaining adapter work and fail-closed rules

The content deliberately describes more actions than this isolated authoring change implements. The receiving runtime owns legal quote, preflight, execution, guard, outcome, save and reload tests. Unbound responses must be visibly unavailable or omitted with an honest reason; they cannot become buttons that merely record a fictional success.

Especially important remaining contracts:

- Capability disclosure must identify a real installed capability and recipient, then change actual awareness.
- Living petitions, forced incorporation, fatal processing and release must bind the exact native civic/cohort/job records and respect protected named households.
- Living-custody upkeep in `le-delta-06` must support that exact living cohort. A commercial water installation is not a substitute.
- A marine rescue in `le-pacific-04` or `le-pacific-07` needs real passengers, legal loading, paid sea travel and an actual received arrival. A terrestrial-only evacuation command cannot satisfy it.
- Native habitat, freight, maintenance and defense need their own quoted actions and source receipts. A set reserve target is not new biomass or proof the target caused an allocation.
- Direct physical character scenes require individual continuity and location or an explicit correspondence/record presentation. The content itself cannot create or resurrect the cast.

## Validation

`node --test tests/living-earth-story-content.test.js` passes ten checks covering the exact campaign/cast count, sequence, substantial unique prose, geography, callback constraints, bounded meaningful choices, immutable declarative data, native descriptors, strict trigger vocabulary, and all three distinct life/fate variants.

This test does not claim native runtime integration, gameplay balance, browser presentation, full campaign acceptance or publication. Those belong to the receiving integration and release checks.
