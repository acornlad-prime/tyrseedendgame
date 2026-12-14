/** Living Earth: authored contracts, not simulation commands.
 * Nothing here mutates a game, grants resources, creates residents, or establishes
 * consent. Every choice remains unbound until an adapter supplies a legal real
 * action, its quote, and durable source-ledger evidence. See the companion doc.
 */
const freeze = value => {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
};
export const LIVING_EARTH_STORY_SCHEMA_VERSION = 1;
export const LIVING_EARTH_ACTION_SEMANTICS = freeze({
  'accept-bounded-observation': { intent: 'Accept a site-scoped observation boundary with enforceable limits on coercive or fatal contact and disclosure.', source: 'livingEarthStory promises plus native command guards', proof: 'A bounded-observation promise is recorded for the named site and enforced by all affected native commands; observation does not grant land title or clinical access.' },
  'disclose-capability': { intent: 'Reveal a specifically selected, actually installed capability to an identified current observer.', source: 'existing actor awareness/reveal record', proof: 'The real capability and recipient are identified and their awareness changes; no unknown capability or global disclosure is invented.' },
  'refuse-contact': { intent: 'Defer this contact without falsely completing the chapter or manufacturing an agreement.', source: 'explicit pending-scene deferral', proof: 'The pending contact is actually deferred; its unresolved state remains revisitable. This action cannot count as a resolved chapter outcome.' },
  'preserve-exit-route': { intent: 'Protect actual residents at the named site from destructive or forced treatment while a separately paid exit is arranged.', source: 'livingEarthStory protect-residents promise plus native command guards', proof: 'A site-scoped resident-protection promise is recorded and enforced; it creates no route, vessel, capacity or consent at a destination.' },
  'grant-stop-work': { intent: 'Accept a site-scoped binding stop on harvesting and new destructive work.', source: 'livingEarthStory stop-work promise plus forecast/command guards', proof: 'The stop-work promise changes the real forecast and blocks covered native actions until explicit withdrawal; it is not universal ownership or remote authority.' },
  'honor-refusal': { intent: 'Accept a site-scoped binding prohibition on forced custody and fatal resident processing.', source: 'livingEarthStory protect-residents promise plus native command guards', proof: 'An enforced resident-protection promise exists at the named site; prior custody must be released separately and past losses remain losses.' },
  'build-anatomy': { intent: 'Fund ordinary local anatomy needed for the stated physical task.', source: 'construction / installed organs', proof: 'A paid, site-scoped construction record; completion must be proved separately.' },
  'reserve-material': { intent: 'Change an actual local reserve target, retaining all owners and existing reservations.', source: 'site reserve target', proof: 'The requested target differs from the prior value and the actual command accepted it; a target is not new stored material.' },
  'fund-service': { intent: 'Fund a quoted water, carbon or remediation installation under its existing access rules.', source: 'hungerServices.jobs', proof: 'A paid job at the named site; benefit requires completed work, actual processed output and paid upkeep.' },
  'maintain-service': { intent: 'Fund or restore the actual support of an existing installation.', source: 'service job / local maintenance ledger', proof: 'An accepted paid maintenance action or real allocation change; existing service, power and upkeep must subsequently operate.' },
  'fund-habitat': { intent: 'Fund the existing native-habitat or restoration work without recreating lost habitat.', source: 'lifeWorld jobs/assets or institutions.projects', proof: 'A paid project on surviving eligible ground, within its finite restoration limit.' },
  'fund-civic-backup': { intent: 'Pay for an existing independently owned backup arrangement.', source: 'hungerCommunities.arcs / institutions.projects', proof: 'An authorized local arrangement, actual player payment and any required civic contribution.' },
  'publish-inspection': { intent: 'Choose a real funded open-inspection arrangement at a current request.', source: 'hungerCommunities.arcs', proof: 'The publish choice is currently legal and its paid inspection/access record was committed.' },
  'restrict-inspection': { intent: 'Choose the existing restricted-access arrangement, preserving its recorded limitations.', source: 'hungerCommunities.arcs', proof: 'The restricted choice is currently legal and its cost and limits were committed.' },
  'close-arrangement': { intent: 'Close a named existing livelihood arrangement through its paid notice action.', source: 'hungerCommunities.arcs', proof: 'A real open arrangement entered withdrawn status; no separate service or historical claim was silently removed.' },
  'fund-evacuation': { intent: 'Fund a legal journey of actual residents to a verified receiving authority.', source: 'hungerResponse.convoys / campaignResidents.journeys', proof: 'Named source, destination, receiving consent, resident count and paid route exist; only an arrival record proves delivery.' },
  'fund-transport': { intent: 'Pay for an existing legal freight or marine passage with real cargo and capacity.', source: 'regionalMobility / fleet / hungerMarine.passages', proof: 'Actual origin, destination, vessel or route, cargo ownership, cost and travel work are recorded.' },
  'fund-regional-work': { intent: 'Start a specific existing regional project with the required owners and shares.', source: 'regionalDevelopment.projects', proof: 'The named project exists, all affected sites are eligible, and both required contributions are paid.' },
  'harvest-finite-stock': { intent: 'Start an existing finite harvest of unprotected eligible local stock.', source: 'mobility.stripped / hungerSwarm jobs', proof: 'Finite source, paid processing and output provenance are recorded; no population fate is inferred.' },
  'convert-footprint': { intent: 'Commit paid conversion of a bounded real native footprint under existing rules.', source: 'hungerSwarm.jobs / hungerBiosphere domains', proof: 'The accepted command records the exact footprint, available source and completed conversion separately.' },
  'limit-frontier': { intent: 'Accept an existing actor/site-scoped frontier limit with its actual terms.', source: 'hungerResponse agreements', proof: 'A current demand and accepted bounded terms exist; later compliance needs observed footprint evidence.' },
  'relieve-quota': { intent: 'Forgive only actual current arrears through the existing quota action.', source: 'hungerSovereignty.tributes', proof: 'Positive recorded arrears decreased by the accepted amount; earlier payments and occupation remain recorded.' },
  'enforce-quota': { intent: 'Pay for existing quota enforcement against the current civic account.', source: 'hungerSovereignty.tributes / hungerCommunities history', proof: 'A legal paid enforcement action and its real civic receipts or consequences exist.' },
  'petition-living-incorporation': { intent: 'Fund a bounded civic petition for continuing living support.', source: 'hungerIncorporation.jobs / decisions', proof: 'Real adults, independent civic authority and a maintained hosting institution are eligible; a petition is not acceptance.' },
  'force-living-incorporation': { intent: 'Fund explicitly coercive living custody where the actual rules permit it.', source: 'hungerIncorporation.jobs / batches', proof: 'Actual coercive authority, bounded real census and paid support exist; never produce consent or labor rights.' },
  'release-living-custody': { intent: 'Release a real surviving cohort from coercive custody.', source: 'hungerIncorporation.batches', proof: 'A coercive surviving batch changed to released; its earlier coercion, support needs and physical location remain recorded.' },
  'consume-residents': { intent: 'Commit explicit fatal processing of a bounded real civilian population.', source: 'hungerIncorporation.jobs', proof: 'Legal destructive strategy, coercive authority, real unreserved census, anatomy, cost and completed fatal processing; no living-person or memory substitution.' },
  'fund-defense': { intent: 'Fund an ordinary site-scoped defensive operation or supported force.', source: 'forces / institutions.projects', proof: 'Actual bodies or institutional works, local access, costs, supply and deployment; no defense appears from prose.' },
});
const choice = (id, label, actionSemantic, outcomeIntent, requiredProof = []) => ({
  id, label, actionSemantic, outcomeIntent, requiredProof: [LIVING_EARTH_ACTION_SEMANTICS[actionSemantic].proof, ...requiredProof], hookStatus: ['accept-bounded-observation', 'disclose-capability', 'refuse-contact', 'preserve-exit-route', 'grant-stop-work', 'honor-refusal'].includes(actionSemantic) ? 'requires-native-hook' : 'unbound',
});
const C = choice;
export const LIVING_EARTH_CHARACTERS = freeze([
  { id: 'anika-rao', name: 'Dr Anika Rao', age: 46, adult: true, role: 'Field ecologist and Antarctic contact researcher', primarySiteId: 'city', continuity: 'Existing Earth observer. Her established field, ecology and invasion logs remain authoritative; this expands her presence without replacing them.', voice: 'Exact about uncertainty; dry humor appears only after the instruments have been checked.', desire: 'Learn what the organism is becoming without letting the study become permission for unlimited growth.', boundary: 'A useful result does not let her authorize another community’s land or bodies.', personalDetail: 'Repairs the fraying wrist loop on her oldest field recorder rather than replacing it.', arc: 'From cautious specimen work to accountable witness; reliable restraint earns candid questions, while destruction turns her methods toward documenting limits and losses.', presenceRule: 'Physical appearances require a verified living presence at this site. Otherwise use attributed live correspondence, a clearly dated recording, or an independent witness; never revive her from an archive.' },
  { id: 'ruth-mensah', name: 'Ruth Mensah', age: 52, adult: true, role: 'Municipal hearings clerk and evacuation-accounting coordinator', primarySiteId: 'floodplain', continuity: 'Existing Earth observer and author of municipal, works and arrival testimony. Her prior testimony remains intact.', voice: 'Patient, concrete and quietly funny; asks who signed, who arrived, and who is still waiting.', desire: 'Make public promises answerable to the people whose days they reorganize.', boundary: 'Neither a relief delivery nor a hearing gives her authority to surrender a municipality.', personalDetail: 'Keeps a square of blue carbon paper for forms that must survive a dead terminal.', arc: 'From recording the alien’s effects to negotiating practical coexistence, conducting a contested hearing, or keeping the departure register outside its reach.', presenceRule: 'She is based in the Dutch delta, not automatically present wherever earlier testimony names. Remote statements need a functioning channel; fatality requires person-specific evidence.' },
  { id: 'ines-alarcon', name: 'Inés Alarcón', age: 41, adult: true, role: 'Magellan harbor tug captain and cooperative pilot', primarySiteId: 'coast', continuity: 'New fictional 2040 character; does not replace existing port or resident representatives.', voice: 'Short navigational sentences; affection usually takes the form of a corrected estimate.', desire: 'Keep a harbor that can accept strange traffic without making every vessel dependent on it.', boundary: 'She can consent to her own voyage, not commit every port, crew or shore.', personalDetail: 'Her wheelhouse clock is four minutes fast, and everyone aboard knows it.', arc: 'Tests the newcomer with a limited paid passage; may become a trusted pilot, a wary contractor, or an evacuation captain who teaches others how to avoid its wake.', presenceRule: 'Voyages need her actual adult consent and location; ordinary transport of cargo never moves her by implication.' },
  { id: 'mateo-vera', name: 'Mateo Vera', age: 36, adult: true, role: 'Patagonian cooperative surveyor and access negotiator', primarySiteId: 'coast', continuity: 'New fictional 2040 character, corresponding from the inhabited Magellan harbor office about his upland surveying remit; local landholders and separate Chilean and Argentine authorities keep their own mandates.', voice: 'Describes distances in work and weather, and corrects maps before arguments.', desire: 'Keep a usable corridor without turning the surrounding steppe into an unasked-for extension of the organism.', boundary: 'His survey is evidence, not a land deed or permission from every custodian.', personalDetail: 'Carries two pencils because rain ruins the first map and lending ruins the second.', arc: 'Learns to distinguish a maintained crossing from a spreading body; later returns to the same stakes to test what the promises became.', presenceRule: 'Do not infer his survival from a living region or his death from regional depletion; require an identified journey or personal continuity record.' },
  { id: 'lukas-adler', name: 'Lukas Adler', age: 49, adult: true, role: 'Rhine–Ruhr maintenance fitter and elected works-council delegate', primarySiteId: 'foundry', continuity: 'New fictional 2040 character; existing industrial households and organizations keep their identities.', voice: 'Mechanical comparisons, precise grievances, reluctant delight when something actually works.', desire: 'Recover safe working time without making the workforce a disposable interface for alien machinery.', boundary: 'A shop-floor vote can authorize specific plant work, never custody of workers or ownership of Germany.', personalDetail: 'Saves the broken handle from a wrench that outlasted three employers.', arc: 'First bargains for a difficult repair, then disputes dependence and inspection; a genuine shared plant can earn cooperation, while seizure makes him an organizer rather than a grateful subject.', presenceRule: 'Current dialogue requires a living identified speaker. Colleagues may quote a dated record without implying the man survived it.' },
  { id: 'noor-van-dijk', name: 'Noor van Dijk', age: 38, adult: true, role: 'Dutch water-board engineer and emergency routing officer', primarySiteId: 'floodplain', continuity: 'New fictional 2040 character; municipal councils and Dutch water boards retain distinct authority.', voice: 'Talks through failure paths first, then allows herself a joke about dry socks.', desire: 'Keep both an operable flood defense and a way to leave if that defense fails.', boundary: 'An emergency order has a destination, duration and review; it cannot become permanent alien rule by inertia.', personalDetail: 'Marks obsolete water levels on her office door instead of painting over them.', arc: 'Moves from controlled technical trial to an evacuation whose arrivals can be counted, then tests whether the repaired delta still has alternatives.', presenceRule: 'Her evacuation work is professional expertise, not authority to conscript residents. No offscreen transport, incorporation or death without evidence.' },
  { id: 'leila-haddad', name: 'Leila Haddad', age: 44, adult: true, role: 'Gulf desalination reliability engineer and interregional utility liaison', primarySiteId: 'saltfront', continuity: 'New fictional 2040 character. She speaks for an assigned waterworks contract, not all Gulf states, Kenya, Tanzania or Australian Traditional Owners.', voice: 'Compares promises by the hours they keep working after attention moves elsewhere.', desire: 'Maintain independent water and an honest supply chain across very unequal distances.', boundary: 'A foreign technical briefing is not local access consent; each receiving authority decides separately.', personalDetail: 'Keeps an analog pressure gauge on the meeting table, even in remote calls.', arc: 'Begins with a membrane failure, then follows the costs into a long-distance energy and freight chain; can become a frank collaborator or the architect of supplies that bypass the organism.', presenceRule: 'Use live correspondence for East African and Australian stages unless a real journey is evidenced; she cannot sign away land at either end.' },
  { id: 'ayu-pranoto', name: 'Ayu Pranoto', age: 33, adult: true, role: 'Indonesian inter-island pilot and passenger-cooperative dispatcher', primarySiteId: 'archipelago', continuity: 'New fictional 2040 character; island communities and provincial governments retain their own authority.', voice: 'Checks the manifest before the metaphor; gentle with frightened passengers, unsentimental about fuel.', desire: 'Make the new sea body useful without losing ordinary boats or the choice of another island.', boundary: 'One island’s welcome does not open the next harbor, and a ticket is not consent to living incorporation.', personalDetail: 'Names routes after the first person who taught her their hazards, but files the official port names too.', arc: 'Tests a paid crossing, argues over rescue and dependency, and eventually chooses a repeat passage or organizes a route beyond the alien’s control.', presenceRule: 'A crew member, passenger, cohort and memory archive are different records; none may stand in for her actual continuing life.' },
]);
const REGION_VARIANT_TEXT = {
  'antarctic-first-witness': [
    "The technician who chose incorporation asks Rao to turn the lamp. Wet tissue moves at the edge of their sight, and they would rather not watch it. Support continues through the chamber while the station waits for the next answer. The technician takes their time.",
    "A station resident held in a living chamber asks whether the contact boundary has a way out. They did not choose this support. A colleague outside has brought the familiar thermos and stands with the second cup, unable to find a place for it.",
    "The equipment is needed, so the station reassigns the workstation used by the consumed residents. First a colleague moves a familiar cup. No saved voice is consulted about the change. Those who died will not answer from it."
  ],
  'patagonian-bay': [
    "From their supported chambers, residents who chose incorporation describe a current and disagree over its name. Inés waits. One finds the support better than expected and asks what leaving would require. Inés writes the question beside the sailing time. The next crew has made no such choice.",
    "The wake reaches a resident held alive inside you, but the departure is not theirs to choose. On the passenger channel the harbor requests their release. Inés reads the original wording, leaving out the softened version added to the office copy.",
    "The surviving crew leaves spaces unsold for passengers who were consumed. They are dead, and the familiar morning exchange falters without them. Inés repeats the route instruction. The person who used to answer the first call is no longer there."
  ],
  'atlantic-industrial-port': [
    "A worker who chose incorporation recognizes the line’s vibration through their supported chamber. After the agreed shift they want to hear something else. Lukas laughs, then repeats the request so it is heard. “Getting used to it,” the worker begins, and changes that to “getting through the day.” The support continues; the work agreement has an end.",
    "A resident in forced living custody identifies a fault, then refuses further help until release is discussed. The works council leaves the refusal out of the production target. The chamber holds a person alive against their will, not a worker whose time has been agreed.",
    "At the next safety inspection, a colleague takes the consumed worker’s spare hearing protectors from their hook. Nobody asks where they are going. The short-handed shift continues. Recordings retain instructions, but cannot bring the dead worker back to question how they are used."
  ],
  'delta-evacuation': [
    "Residents who chose living support during the emergency ask first about the receiving district. One has the council agenda read aloud and interrupts with an objection. Another asks where they could live if they declined the next offer. The maintained chambers carry these questions as well as their expressions of relief.",
    "Ruth is asked to put release beside evacuation on the list. The speaker is alive in forced custody. Noor can describe the available transport, but that route does not release the person asking to use it. Both questions remain on Ruth’s list.",
    "Ruth begins folding a form. A surviving neighbor stops her: there is an address on the back. It belongs to an account of residents who were consumed, for whom no arrival can follow. She leaves it unfolded. Somebody still needs to read that address."
  ],
  'dryland-corridor': [
    "The operator who chose incorporation feels a pressure change through supported tissue and asks Leila for the analog reading. The two differ slightly. While they work out why, the operator admits the surrounding flesh still turns their stomach. They keep the independent gauge in the discussion.",
    "A living operator in forced custody answers the waterworks question and asks for release before the next question begins. Leila keeps the request in the call beside the technical answer. The works need that knowledge; the operator is still asking to leave.",
    "Diagnosis takes longer with the replacement crew. Leila waits, leaving the dead expert’s chair empty during the call. The consumed residents had known these sounds. Their recorded instructions can help the crew learning them now, but cannot object to a mistaken reading."
  ],
  'pacific-crossing': [
    "Residents who chose incorporation compare the wake outside with the current felt through their supported chambers. One asks for quiet and later offers a clearer description. Ayu waits for the reply. Another discussion follows: one would choose this support again, another wants to talk about living outside it. No departure has yet been arranged.",
    "A resident held alive by force hears the next harbor call and asks whether the island could receive them. Ayu passes it on as a request for release. The traveling body carries the speaker toward another shore without giving them a journey they can choose.",
    "At the familiar point in the crossing, someone begins asking about the island lights and stops. The passenger who used to answer was consumed. A surviving pilot gives the bearing. The old recording retains the answer too, but the passenger’s place remains empty."
  ],
};
const variants = id => ({
  voluntaryLiving: { requiredProof: ['A specific surviving, supported, non-coercive local cohort with an applicable affirmative decision; do not infer the named speaker belongs to it.'], text: REGION_VARIANT_TEXT[id][0] },
  coerciveLiving: { requiredProof: ['A specific surviving local cohort with recorded unresolved forced custody; do not infer any named speaker belongs to it.'], text: REGION_VARIANT_TEXT[id][1] },
  fatalConsumption: { requiredProof: ['Completed fatal processing or explicit person/cohort consumption loss at this site, with an authoritative identifier and actual victims; ecological damage, policy choice and departure are insufficient.'], text: REGION_VARIANT_TEXT[id][2] },
});
const campaign = (id, name, siteIds, characterIds, geography, stakes) => ({ id, name, siteIds, characterIds, geography, stakes, variants: variants(id) });
export const LIVING_EARTH_CAMPAIGNS = freeze([
  campaign('antarctic-first-witness', 'Antarctic first witness', ['hollow', 'city', 'reservoir', 'marsh', 'ridge'], ['anika-rao', 'ruth-mensah'], 'Nearby King George Island microhabitats and the Frei–Escudero research hub. The hub is a station community, not a city-state. Ruth participates by correspondence unless an actual journey is recorded.', 'An alarming specimen becomes a neighbor large enough to alter the place that first sheltered it.', 'The station keeps its original specimen number beside the living-support or loss record.'),
  campaign('patagonian-bay', 'The Patagonian bay', ['coast', 'uplands'], ['ines-alarcon', 'mateo-vera', 'anika-rao'], 'The Magellan port network and Patagonian upland corridors lie in Chile and Argentina under separate authorities. A sea arrival from Antarctica is a paid passage, not contiguous roots.', 'A working harbor and an upland access line test whether useful alien infrastructure can stay within its welcome.', 'The harbor office retains the manifest with its original departure date.'),
  campaign('atlantic-industrial-port', 'The Atlantic-linked industrial port', ['foundry', 'floodplain'], ['lukas-adler', 'ruth-mensah', 'anika-rao'], 'Rhine–Ruhr works in Germany connect by real river and freight routes to the Dutch Rhine–Meuse delta and North Sea. The foundry site is inland; it is not an invented Atlantic beach.', 'Repair, contamination and labor lead from an irresistible industrial bargain to a contested account of who controls a working port economy.', 'The works council leaves the original shift sheet beside its amendments.'),
  campaign('delta-evacuation', 'The delta evacuation', ['floodplain', 'plateau'], ['noor-van-dijk', 'ruth-mensah', 'lukas-adler'], 'The Dutch Rhine–Meuse delta is the emergency source. Any Ardennes reception is a separately authorized cross-border route, never an assumed empty neighbor. The Indian granary is not downstream.', 'An emergency route must move actual people, then survive the more difficult question of return and continuing independence.', 'The arrival office keeps departure and arrival totals on separate lines.'),
  campaign('dryland-corridor', 'The dryland correspondence', ['saltfront', 'caldera', 'desert'], ['leila-haddad', 'anika-rao', 'ruth-mensah'], 'The Gulf desalination corridor, East African Rift energy districts and Australian interior stations are separate long-distance stages. Communications, cargo passage and each local authority must be proved independently; no overland adjacency is implied.', 'Water, energy and finite cargo expose the difference between a network that supports several places and one that consumes a place to reach the next.', 'Every end of the supply chain retains its own local register.'),
  campaign('pacific-crossing', 'The Pacific approaches', ['archipelago'], ['ayu-pranoto', 'ines-alarcon', 'anika-rao'], 'Indonesian island corridors and their approaches toward the western Pacific. Named inter-island passages require actual vessel routes; this represented site is not every Pacific nation or an automatic ocean-wide crossing.', 'A moving alien shore offers safety, appetite and dependence to people who already know the sea.', 'The passenger cooperative keeps the unamended manifest with the later corrections.'),
]);
const NATIVE_TRIGGERS = {
  'le-antarctic-01': {"minAct": 1, "siteId": "hollow", "all": ["contact", "anatomy"], "any": []},
  'le-antarctic-02': {"minAct": 2, "siteId": "city", "all": ["contact", "anatomy", "inhabited"], "any": []},
  'le-antarctic-03': {"minAct": 2, "siteId": "marsh", "all": ["contact"], "any": ["anatomy", "conversion", "habitat"]},
  'le-antarctic-04': {"minAct": 3, "siteId": "city", "all": ["contact", "inhabited", "service"], "any": []},
  'le-antarctic-05': {"minAct": 3, "siteId": "city", "all": ["contact", "inhabited"], "any": ["service", "incorporation"]},
  'le-antarctic-06': {"minAct": 3, "siteId": "city", "all": ["contact", "service-interruption"], "any": []},
  'le-antarctic-07': {"minAct": 3, "siteId": "marsh", "all": ["contact"], "any": ["conversion", "habitat"]},
  'le-antarctic-08': {"minAct": 3, "siteId": "city", "all": ["contact"], "any": ["service", "incorporation", "region-cycle"]},
  'le-patagonia-01': {"minAct": 2, "siteId": "coast", "all": ["contact", "passage-arrival"], "any": []},
  'le-patagonia-02': {"minAct": 3, "siteId": "coast", "all": ["contact", "inhabited", "anatomy"], "any": []},
  'le-patagonia-03': {"minAct": 3, "siteId": "uplands", "all": ["contact"], "any": ["anatomy", "habitat", "conversion"]},
  'le-patagonia-04': {"minAct": 3, "siteId": "coast", "all": ["contact", "service"], "any": ["dependence", "paid-inspection", "region-cycle"]},
  'le-patagonia-05': {"minAct": 3, "siteId": "coast", "all": ["contact", "inhabited"], "any": ["conversion", "service-interruption", "shortage"]},
  'le-patagonia-06': {"minAct": 3, "siteId": "coast", "all": ["contact", "inhabited"], "any": ["service", "incorporation"]},
  'le-patagonia-07': {"minAct": 3, "siteId": "coast", "all": ["contact", "service-interruption"], "any": []},
  'le-patagonia-08': {"minAct": 3, "siteId": "coast", "all": ["contact"], "any": ["passage-arrival", "service", "conversion"]},
  'le-atlantic-01': {"minAct": 3, "siteId": "foundry", "all": ["contact", "inhabited", "anatomy"], "any": []},
  'le-atlantic-02': {"minAct": 3, "siteId": "foundry", "all": ["contact", "inhabited"], "any": ["service", "regional-work"]},
  'le-atlantic-03': {"minAct": 3, "siteId": "foundry", "all": ["contact", "inhabited"], "any": ["service", "incorporation"]},
  'le-atlantic-04': {"minAct": 3, "siteId": "foundry", "all": ["contact", "remediation-complete"], "any": []},
  'le-atlantic-05': {"minAct": 3, "siteId": "foundry", "all": ["contact", "quota", "inhabited"], "any": []},
  'le-atlantic-06': {"minAct": 3, "siteId": "foundry", "all": ["contact", "service-interruption"], "any": []},
  'le-atlantic-07': {"minAct": 3, "siteId": "foundry", "all": ["contact", "inhabited"], "any": ["service", "regional-work", "dependence"]},
  'le-atlantic-08': {"minAct": 3, "siteId": "foundry", "all": ["contact"], "any": ["service", "conversion", "region-cycle"]},
  'le-delta-01': {"minAct": 3, "siteId": "floodplain", "all": ["contact", "inhabited"], "any": ["service-interruption", "shortage", "conversion"]},
  'le-delta-02': {"minAct": 3, "siteId": "floodplain", "all": ["contact", "inhabited"], "any": ["shortage", "service-interruption", "evacuation"]},
  'le-delta-03': {"minAct": 3, "siteId": "floodplain", "all": ["contact", "inhabited"], "any": ["shortage", "service-interruption", "conversion"]},
  'le-delta-04': {"minAct": 3, "siteId": "plateau", "all": ["contact", "people-arrival", "inhabited"], "any": []},
  'le-delta-05': {"minAct": 3, "siteId": "floodplain", "all": ["contact", "inhabited"], "any": ["service", "incorporation"]},
  'le-delta-06': {"minAct": 3, "siteId": "floodplain", "all": ["contact", "coercive-incorporation"], "any": []},
  'le-delta-07': {"minAct": 3, "siteId": "plateau", "all": ["contact", "people-arrival", "inhabited"], "any": []},
  'le-delta-08': {"minAct": 3, "siteId": "floodplain", "all": ["contact"], "any": ["evacuation", "service", "conversion", "incorporation"]},
  'le-dryland-01': {"minAct": 4, "siteId": "saltfront", "all": ["contact", "inhabited", "anatomy"], "any": []},
  'le-dryland-02': {"minAct": 4, "siteId": "saltfront", "all": ["contact", "service"], "any": ["dependence", "quota", "region-cycle"]},
  'le-dryland-03': {"minAct": 4, "siteId": "caldera", "all": ["contact", "inhabited", "anatomy"], "any": []},
  'le-dryland-04': {"minAct": 4, "siteId": "desert", "all": ["contact", "inhabited", "anatomy"], "any": []},
  'le-dryland-05': {"minAct": 4, "siteId": "desert", "all": ["contact", "shortage"], "any": ["anatomy", "conversion"]},
  'le-dryland-06': {"minAct": 4, "siteId": "saltfront", "all": ["contact", "inhabited"], "any": ["service", "incorporation"]},
  'le-dryland-07': {"minAct": 4, "siteId": "saltfront", "all": ["contact"], "any": ["service", "paid-inspection", "dependence"]},
  'le-dryland-08': {"minAct": 4, "siteId": "saltfront", "all": ["contact"], "any": ["service", "service-interruption", "conversion"]},
  'le-pacific-01': {"minAct": 4, "siteId": "archipelago", "all": ["contact", "passage-arrival", "people-arrival", "inhabited"], "any": []},
  'le-pacific-02': {"minAct": 4, "siteId": "archipelago", "all": ["contact", "passage"], "any": ["dependence", "service"]},
  'le-pacific-03': {"minAct": 4, "siteId": "archipelago", "all": ["contact"], "any": ["anatomy", "habitat", "conversion"]},
  'le-pacific-04': {"minAct": 4, "siteId": "archipelago", "all": ["contact", "inhabited"], "any": ["shortage", "service-interruption"]},
  'le-pacific-05': {"minAct": 4, "siteId": "archipelago", "all": ["contact", "inhabited"], "any": ["service", "incorporation"]},
  'le-pacific-06': {"minAct": 4, "siteId": "archipelago", "all": ["contact"], "any": ["passage", "conversion", "habitat"]},
  'le-pacific-07': {"minAct": 4, "siteId": "archipelago", "all": ["contact", "resistance"], "any": []},
  'le-pacific-08': {"minAct": 4, "siteId": "archipelago", "all": ["contact"], "any": ["passage", "service", "conversion"]},
};
const NATIVE_POLICY_KINDS = { 'accept-bounded-observation': 'bounded-observation', 'preserve-exit-route': 'protect-residents', 'grant-stop-work': 'stop-work', 'honor-refusal': 'protect-residents' };
const bindChoice = (c, campaignId) => {
  if (NATIVE_POLICY_KINDS[c.actionSemantic]) return { ...c, nativeBinding: { kind: NATIVE_POLICY_KINDS[c.actionSemantic] } };
  if (c.actionSemantic === 'fund-service') return { ...c, nativeBinding: { kind: c.id === 'carbon' ? 'carbon' : ['atlantic-industrial-port', 'patagonian-bay'].includes(campaignId) ? 'remediation' : 'water' } };
  if (c.actionSemantic === 'limit-frontier') return { ...c, nativeBinding: {} };
  if (['convert-footprint', 'harvest-finite-stock'].includes(c.actionSemantic)) return { ...c, nativeBinding: { kind: c.actionSemantic === 'convert-footprint' ? 'convert' : 'harvest' } };
  if (['fund-civic-backup', 'publish-inspection', 'restrict-inspection', 'close-arrangement', 'relieve-quota', 'enforce-quota'].includes(c.actionSemantic)) return { ...c, nativeBinding: {} };
  if (c.actionSemantic === 'reserve-material') return { ...c, nativeBinding: {} };
  return c;
};
const S = (campaignId, order, id, title, siteIds, characterIds, triggerIntent, requiredProof, body, choices, revisitCondition, optionalDetail = '') => ({
  id, campaignId, order, title, siteIds, characterIds, triggerIntent, requiredProof, body, choices: choices.map(c => bindChoice(c, campaignId)), revisitCondition, optionalDetail,
  nativeTrigger: NATIVE_TRIGGERS[id] ? { ...NATIVE_TRIGGERS[id], knownSiteIds: [...siteIds] } : null,
  variants: LIVING_EARTH_CAMPAIGNS.find(c => c.id === campaignId).variants,
  presentation: { type: 'evidence-gated-regional-scene', hookStatus: 'unbound', namedPresence: 'Verify each speaker’s individual continuity and location or present explicitly attributed correspondence.', noAutomaticRewards: true, immutablePriorTestimony: true },
});
const scenes = [];
scenes.push(
  S('antarctic-first-witness', 1, 'le-antarctic-01', 'The warmth below the label', ['hollow', 'city'], ['anika-rao'],
    'After communication becomes possible, revisit the specimen that has become installed living anatomy.',
    ['Known Collins Glacier core; actual language/contact evidence; installed local organs; at least one legal quoted choice.'],
    `The generator settles into its evening load. You feel it through the wall of the container, then through tissues that have grown well beyond what the label describes. The label gives a collection time and a drawer number. The disposal square is blank.

Rao puts down her recorder. The sampling team stays behind the marked line; one person stands another pace back. Her wrist loop has been mended in a different thread. “Can you hear me?” she asks, and waits long enough for your heat to gather against the wall.

Observation would require a boundary you could keep. You could show her one of the abilities already formed within you, or withdraw before she learns more. Her hand rests near the recorder, without reaching across the line.`,
    [C('observation', 'Accept observation within a protected contact boundary', 'accept-bounded-observation', "Residents at the hollow gain binding protection against forced or fatal treatment. Examinations and wider disclosure require separate permission."), C('reveal', 'Show the observer one installed capability', 'disclose-capability', "The chosen observer learns about this existing organ only. The disclosure grants neither broader inspection nor a new ability."), C('refuse', 'Withdraw from this contact for now', 'refuse-contact', "Contact is deferred. The chapter stays unresolved, with no agreement made and no relationship milestone completed.")],
    'Return after the accepted observation boundary survives actual contact work or a disclosed capability produces an attributable response; refusal leaves this contact pending.',
    "Different-colored thread holds Rao’s recorder loop together. In the public specimen history, the drawer label is still kept beside the later records.")
);
scenes.push(
  S('antarctic-first-witness', 2, 'le-antarctic-02', 'Water with a new taste', ['city', 'reservoir'], ['anika-rao'],
    'A real water or habitat opportunity follows first contact at the station basin.',
    ['Known basin; surviving station population and local water authority; previous contact scene resolved; proposed project actually eligible.'],
    `The cook notices the taste first. Cold metal from one tap, almost nothing from the other. By the time the instruments are brought out, the utility crew has closed both and is carrying marked containers through the corridor.

In the basin, your membranes find gradients as readily as a hand finds steps in the dark. You could lay new surfaces along them. Rao watches the beginning of your attention and asks you to describe the repair before growing into it.

There is material to commit and work to keep supplied: filtration at the station, or care for the basin while the station maintains its separate water supply. Outside, containers knock together on the trolley. You hold your growing edge still while she listens.`,
    [C('water', 'Fund filtration serving the station from its local body', 'fund-service', "Payment funds a water installation at the city root. The nearby basin remains its source context; delivery must still be measured during operation."), C('habitat', 'Fund care of the surviving basin habitat', 'fund-habitat', "Paid care begins on eligible native ground. The station continues to need its own water supply.")],
    'Return only after actual delivered water or maintained habitat service is recorded, or a funded job is interrupted.'),
  S('antarctic-first-witness', 3, 'le-antarctic-03', 'The line that crosses your shadow', ['marsh', 'hollow'], ['anika-rao'],
    'A surveyed alien footprint reaches the protected coastal brine environment.',
    ['Known marsh; measured native and alien footprint; a real frontier demand or eligible paid conversion opportunity.'],
    `Orange stakes go into the ground ahead of you. The line bends around a nesting patch and a microbial mat, then crosses the direct way to a pool. You can sense the cold matter beyond it through the thin reach of your tissue.

Following that bend would leave a kink in the limb you have not yet finished. You draw attention along the straight route again. Rao kneels at a stake to photograph your visible edge and the distance between them.

The team has begun storing its equipment farther uphill. They can measure an advance more easily than stop it. You can accept the present limit or commit the eligible ground to conversion. Rao takes one more photograph before rising.`,
    [C('limit', 'Accept the current measured frontier limit', 'limit-frontier', "You accept the demand within its stated limits. Later observation must establish whether you keep it."), C('advance', 'Commit the eligible footprint to conversion', 'convert-footprint', "You fund conversion of the quoted finite area. The survey stakes will mark how far the frontier changes.")],
    'Revisit after a new footprint measurement proves compliance, breach or completed conversion.'),
  S('antarctic-first-witness', 4, 'le-antarctic-04', 'The night they stopped watching', ['city', 'reservoir'], ['anika-rao', 'ruth-mensah'],
    'The station has an actual service history long enough for an inspection decision.',
    ['Measured paid local service; current community inspection request; a functioning channel for Ruth’s correspondence.'],
    `The chair beside the meter is empty when you next look. Since deliveries began, someone has sat there copying readings onto paper in case your signal interferes. This time the watcher has gone to make tea.

You attend to the empty chair longer than to the pipe. Rao asks for the failed readings with the good ones. Ruth Mensah's message comes through the municipal hearing network: she wants an independent inspector to reach the parts that produce the number.

Opening that boundary will take space and material. Restricting access would leave your body simpler to maintain, and part of the public claim unexamined. The watcher returns with tea and adds the next reading to the sheet.`,
    [C('publish', 'Fund the current open-inspection request', 'publish-inspection', "You pay for independent access under this arrangement. Later reports can identify the parts inspected."), C('restricted', 'Fund the restricted-access arrangement', 'restrict-inspection', "Service continues within the access granted. Claims about uninspected parts remain unchecked.")],
    'Return when a further measured delivery interval produces the actual inspected or restricted report.'),
  S('antarctic-first-witness', 5, 'le-antarctic-05', 'A place inside the question', ['city'], ['anika-rao'],
    'A real supported institution and eligible adult cohort make living incorporation discussable.',
    ['Actual local civic or coercive authority; real eligible adults; supported anatomy; do not mark Rao as a cohort member.'],
    `One of the researchers removes a glove in the warm room, holds it a moment, then puts it back on. Your interior is drawn across the wall. Beside the feeding organ, a chamber has been marked out large enough to support a living person.

A utility technician asks whether sleep inside it would be private. Another asks how to end a conversation. Rao writes down both questions. You find yourself attending to the space on the diagram, imagining a voice so close that no room intervenes.

A petition would let eligible adults consider the arrangement. Forced custody would keep people living inside you without their choice; fatal processing would kill them. The technician is still waiting for an answer about sleep.`,
    [C('petition', 'Fund a bounded living-incorporation petition', 'petition-living-incorporation', "Eligible adults gain a civic process in which to consider the offer. The petition incorporates nobody."), C('custody', 'Fund explicitly forced living custody', 'force-living-incorporation', "Payment begins coercive work involving the named living cohort. Support remains owed; their consent has not been given."), C('consume', 'Commit the quoted residents to fatal processing', 'consume-residents', "You commit fatal processing under the existing destructive rules. Those killed will not return as living speakers.")],
    'Revisit only after the exact petition, supported cohort or fatal processing record reaches a real outcome.'),
  S('antarctic-first-witness', 6, 'le-antarctic-06', 'The generator falls quiet', ['city', 'reservoir'], ['anika-rao'],
    'An actual supporting-service interruption tests the earlier arrangement.',
    ['Recorded local power, maintenance or upkeep interruption; an existing service or support obligation; no invented storm damage.'],
    `The generator's familiar sound stops. A relay clicks twice. Down the corridor, somebody reaches for a torch without needing to see where it hangs.

The interruption enters your own rhythm through the shared installations. Loads wait for support. Rao sends the numbers, then her name, with none of the introduction she usually gives them.

You could make the demand simpler by imagining every circuit and person directed from one place. Instead, the repair quote concerns a particular service. An independent fallback would require more tissue now and leave the station able to act outside you. The crew waits to learn what support you will fund.`,
    [C('restore', 'Pay for the actual interrupted service support', 'maintain-service', "You fund or reallocate existing support. Recovery still requires the necessary power and upkeep."), C('backup', 'Fund the eligible independent civic fallback', 'fund-civic-backup', "You fund the station’s backup within its present authority and resources. Its capacity is limited to that arrangement."), C('reserve', 'Raise the local support reserve target', 'reserve-material', "You raise the amount future allocation will protect. The current shortage still has to be met.")],
    'Return after measured support resumes or the recorded interruption creates an actual service consequence.'),
  S('antarctic-first-witness', 7, 'le-antarctic-07', 'The second photograph', ['marsh', 'ridge'], ['anika-rao'],
    'A changed frontier measurement answers the stake-line decision.',
    ['Earlier frontier scene; new measured footprint evidence; current observers or a dated attributed survey.'],
    `A boot fills the corner of the second photograph. Beside it are a broken stake and part of the plastic case, all retained so somebody else can find the same position. Rao has taken it at the height of the first.

Your altered ground holds the light wetly. Where native ground survives, small uneven shapes interrupt it. You follow the edge across the picture and lose it among irregularities your inner map had smoothed away.

The station programs have revised their field routes around the measured frontier. Some routes may approach; others may keep people farther back. The two pictures remain together while you consider care for the surviving habitat, a binding limit, or further eligible conversion.`,
    [C('habitat', 'Fund care within the remaining native ground', 'fund-habitat', "Paid work tends surviving habitat. Ground already lost to conversion stays in the loss account."), C('limit', 'Accept the current site-scoped limit', 'limit-frontier', "You restrict future work with a lawful commitment. The earlier photographs remain unchanged."), C('convert', 'Pay to extend the eligible conversion front', 'convert-footprint', "Work begins on the quoted finite extension. Observers and resistance can respond to the resulting changes.")],
    'Revisit after the new habitat, limit or conversion choice produces fresh source-ledger evidence.'),
  S('antarctic-first-witness', 8, 'le-antarctic-08', 'What the first witness returns to', ['hollow', 'city'], ['anika-rao', 'ruth-mensah'],
    'After multiple real local outcomes, return to the first contact at a larger scale.',
    ['Earlier station scenes resolved; at least two distinct verified service, footprint, custody or loss outcomes; actual surviving speaker or archive treatment.'],
    `Before anyone speaks in the first recording, a chair scrapes away from your container. The old microphone makes the sound thin. Rao has kept the original file, and still uses the recorder with its repaired loop.

Now the station account takes many pages: working hours, changed ground, permissions kept or broken, departures, names that no longer answer. Ruth has asked for the dates to remain visible. Maintenance requests are filed separately from warnings and withdrawals.

A surviving service may still need you. A backup could give its users another supply. Eligible unprotected stock may still be harvested. Whoever reads this packet will need to know which places can be approached and where refusal is safe. You listen again to the chair moving, when there was so little of you to move away from.`,
    [C('backup', 'Pay for the station’s eligible independent backup', 'fund-civic-backup', "You fund a local alternative under station control, giving its people another basis for continued cooperation."), C('maintain', 'Fund the actual service that still depends on you', 'maintain-service', "You support the surviving installation. Its earlier history and continuing obligations remain attached to it."), C('harvest', 'Commit eligible unprotected stock to a final harvest', 'harvest-finite-stock', "Paid work harvests the identified finite source. Existing protections for people and earlier commitments remain binding.")],
    'Return only when this new commitment completes, is interrupted or leaves a new recorded consequence.')
);
scenes.push(
  S('patagonian-bay', 1, 'le-patagonia-01', 'A pilot outside your skin', ['coast'], ['ines-alarcon'],
    'A real paid passage reaches the known Magellan ports and local entry terms can be negotiated.',
    ['Known coast; completed marine or fleet arrival with real cargo; surviving port authority; no automatic movement of Inés.'],
    `Fish move below the harbor mouth. Above them, fuel, warm machinery, cargo: your arrival brings so many possible meals within reach that it takes an effort to attend to the voice on the port channel.

Inés Alarcón sends a chart from her own address. She was not aboard for your crossing. Behind her, other people are talking over the approach. She marks the berth. “Here,” she says. “Keep to this.”

The passage is already paid for. Now she wants to know how you will treat the people beside your shore body. You could bind yourself against forced custody and fatal treatment. A further freight trip would need a vessel and its own terms; growth beyond the berth would need separately lawful ground. You follow the narrow channel on her chart while the fish move underneath it.`,
    [C('protect', 'Protect harbor residents from forced and fatal treatment', 'honor-refusal', "You bind your shore body to local protection within its present authority. This grants no territory, charges no second arrival fee and boards no passengers."), C('pilot', 'Fund a separate eligible freight passage', 'fund-transport', "A ready vessel takes a paid passage under its own entry and cargo terms. Permission extends only to the stated destination."), C('outside', 'Establish an eligible landing beyond the berth', 'convert-footprint', "You pay for a separately permitted footprint beyond the berth. The port’s invitation remains limited to the berth itself.")],
    'Return after the local protective commitment is recorded, or the separately funded passage or landing produces its actual outcome.'),
  S('patagonian-bay', 2, 'le-patagonia-02', 'The smell the gulls avoid', ['coast'], ['ines-alarcon', 'anika-rao'],
    'The harbor’s finite contamination or native habitat presents a real repair decision.',
    ['Known inhabited coast; measured contamination or surviving eligible habitat; paid project is legal.'],
    `Inés gives two bearings for the place where the gulls turn, then the shorter name crews use over the radio. The official survey describes the same corner of the bay without its smell.

Your membranes could process the affected water. You attend to its difficult chemistry, following what would be left concentrated afterward. Rao’s message asks where that material would stay.

The pilot cooperative wants the sheltered water usable. The shore workers want their workshop kept running during the attempt. You could save material by making your installation the only useful one. Inés checks the tide clock while the next shift waits to arrange its boats.`,
    [C('clean', 'Take the bounded cleanup contract', 'fund-service', "The remediation job treats the quoted finite burden. Containment remains an ongoing duty."), C('backup', 'Keep the cooperative’s independent fallback working', 'fund-civic-backup', "You pay for the eligible civic backup so the community retains a useful alternative outside your installation."), C('native', 'Protect the surviving bay habitat through paid care', 'fund-habitat', "Restoration covers existing eligible habitat only. The contaminated material keeps its separate account.")],
    'Return after net containment, working civic backup or maintained habitat has a new measured result.'),
  S('patagonian-bay', 3, 'le-patagonia-03', 'Two pencils for the same boundary', ['uplands', 'coast'], ['mateo-vera', 'ines-alarcon'],
    'A real upland route or growth opportunity follows arrival at the ports.',
    ['Known uplands and coast; actual eligible route/access; separate local authorities; no implied land bridge from Antarctica.'],
    `Mateo sends two drawings from the Magellan harbor office. On one, a vehicle can follow the corridor. On the other, grazing, access to water and seasonal work cross its path. Your shortest route cuts through both drawings.

He lays a pencil on each. At the country boundary the paper has softened in the rain, and he has retraced the line across the fold. You study where it interrupts the easy continuity of your imagined body.

Reliable freight would serve the ports and you. A supplied passage could move your cargo over ground that remained outside you. Conversion would take a finite footprint into your growing edge instead. Mateo asks which proposal he is to carry back to the people who use the corridor. His pencil stays on the water crossing.`,
    [C('freight', 'Use the separately authorized freight passage', 'fund-transport', "Cargo takes a paid route with every required access permission. Ownership of the land does not change."), C('front', 'Commit an eligible upland conversion footprint', 'convert-footprint', "You fund work along the quoted finite frontier. Communities may respond as the ground changes."), C('habitat', 'Back the surviving steppe’s restoration work', 'fund-habitat', "You fund care for native ground still here. This grants no permission to use it for transport.")],
    'Revisit the same mapped corridor after actual cargo delivery, footprint change or maintained restoration.'),
  S('patagonian-bay', 4, 'le-patagonia-04', 'A berth nobody can inherit for you', ['coast'], ['ines-alarcon', 'mateo-vera'],
    'An established working harbor arrangement reaches its dependency or inspection dispute.',
    ['Actual local livelihood arrangement at a request/dispute stage; earlier delivery or service proof.'],
    `Someone corrects the clock before the meeting begins. Inés lent it to the harbor office while the wall clock was being repaired; now everyone is learning to subtract four minutes.

The crews have learned your deliveries just as thoroughly. Shifts begin around them. The ordinary supplier has cut its hours, leaving less to fall back on during an interruption. Inés asks the operators to work through a day when you fail to answer.

Mateo brings the upland cooperative's request to keep an alternative ready before the next freight season. The operators would spend that material on output now. You can feel how much more efficiently you could serve them with it. On the table, the proposed fallback has its own bill, beside the request for inspection and the terms for closing the arrangement.`,
    [C('backup', 'Pay to retain an independent harbor fallback', 'fund-civic-backup', "You add a paid backup to the eligible arrangement, with the operating limits that backup requires."), C('inspect', 'Open the current service to independent inspection', 'publish-inspection', "You fund the current inspection. Its public findings can show the terms on which people depend on you."), C('close', 'Close this livelihood arrangement with notice', 'close-arrangement', "You close this arrangement through paid notice. Separate services and their obligations continue.")],
    'Return after the changed arrangement supports real deliveries, records an interruption or closes.'),
  S('patagonian-bay', 5, 'le-patagonia-05', 'The route left open', ['coast', 'uplands'], ['ines-alarcon', 'mateo-vera'],
    'A measured frontier change or service failure makes a real departure request urgent.',
    ['Actual local pressure or interrupted support; real residents requesting a legal journey; verified receiver and route.'],
    `The desk has been packed, so the passenger list is clipped to a cargo board. People who have worked beside you are leaving with people who have never accepted an invitation. The launch crew needs them at the same pier.

Inés has drawn a route for ordinary boats around your thickest tissue. Mateo asks to keep the upland crossing open until the final contracted vehicle is through. You attend to that stretch of ground. It is useful ground, and waiting will cost you.

Protection here would restrain forced and destructive treatment while the exit is arranged. Funding the verified journey would carry a separate cost. Beyond the protections already binding you, eligible expansion remains possible. The launch engine starts before your answer has finished passing down the channel.`,
    [C('exit', 'Protect residents here while their exit is arranged', 'preserve-exit-route', "Local protection blocks destructive and forced treatment here. A route, accepting authority and paid passage must still be arranged.", ['Does not guarantee a route or protect sites outside this scene’s bound source.']), C('evacuate', 'Pay for the verified civilian departure', 'fund-evacuation', "Eligible residents begin a paid journey to a consenting destination. They have not yet arrived."), C('advance', 'Continue eligible expansion outside existing protections', 'convert-footprint', "You fund only the permitted, unprotected footprint. Departure guarantees already in force still bind you.")],
    'Revisit when the identified journey arrives, is interrupted, or conflicts with a measured expansion order.'),
  S('patagonian-bay', 6, 'le-patagonia-06', 'A passenger is not a cargo category', ['coast'], ['ines-alarcon'],
    'Adults considering life inside the organism are present under a supported local institution.',
    ['Real eligible local adults and a living-support opportunity; identify separate voluntary, forced and fatal records.'],
    `The retired deck engineer asks for the drawing a second time. This time she follows the route out of the chamber with a finger. She has spent years entering machinery on somebody else's assurance that it will stay still.

She asked Inés to attend because Inés knows departures. Now the pilot sits beside the terminal without answering for her. You imagine the engineer's voice within your surfaces, hearing the sea as you hear it. You want her to understand the attraction. Her finger stays on the way out.

A supported petition would give eligible adults a decision to make. Under coercive authority, custody would keep them living inside you by force. Completed fatal processing would kill them. The engineer asks you to enlarge the drawing around the exit.`,
    [C('petition', 'Offer the bounded voluntary decision process', 'petition-living-incorporation', "The paid petition invites eligible adults to decide. It grants no agreement and moves no named person."), C('custody', 'Impose paid living custody on an eligible cohort', 'force-living-incorporation', "The coerced residents stay alive with support. Their refusal remains part of the record."), C('consume', 'Commit eligible residents to fatal processing', 'consume-residents', "The identified victims enter destructive processing. Their deaths become irreversible when that processing completes.")],
    'Return when the selected real decision, living support or fatal job has an attributable outcome.'),
  S('patagonian-bay', 7, 'le-patagonia-07', 'What the storm did not decide', ['coast'], ['ines-alarcon', 'anika-rao'],
    'A real interrupted passage or working service tests harbor commitments.',
    ['An actual passage/service interruption; do not invent a storm, shipwreck or casualty when none is recorded.'],
    `Inés keeps the dispatcher’s blanks on the board. A vessel is late; that is all the office knows of it. Elsewhere a delivery is confirmed, a route still working. The radio falls silent while crews check which report belongs where. You listen through the pause.

You cannot reach every uncertainty. You can restore the installation the waiting crews depend on, pay for a lawful replacement passage, or support the independent fallback. The same material cannot do all three.

Inés reads the choices aloud and asks that the original departure times remain visible. Someone will need them when the next call comes in.`,
    [C('support', 'Restore the harbor service people are waiting on', 'maintain-service', "You pay to support the interrupted installation. This records no passenger or cargo arrival."), C('passage', 'Fund the legal replacement freight passage', 'fund-transport', "You pay for a route and the available cargo. Travel and arrival still lie ahead."), C('backup', 'Put resources into the independent harbor fallback', 'fund-civic-backup', "You fund the eligible local fallback. Whether anyone is rescued remains to be established separately.")],
    'Return after actual operation resumes or the identified passage completes or fails.'),
  S('patagonian-bay', 8, 'le-patagonia-08', 'The clock is still four minutes fast', ['coast', 'uplands'], ['ines-alarcon', 'mateo-vera'],
    'A later paid return or corridor result brings the harbor and uplands together again.',
    ['At least two earlier Patagonian outcomes; a new verified arrival, active corridor or current local consequence.'],
    `The office wall clock has been repaired. Inés takes hers back to the tug, still four minutes fast. Too many people know the adjustment, she says, to change it now.

Mateo unfolds the later survey. Built work has solid lines; changed ground has new edges. Crossings remain on the map where people use them, with marks at the places they now avoid. He checks the old promises before drawing anything else in.

The pilots may offer another bounded passage, or arrange their boats around the blind spots they have learned in you. You are hungry on this visit too. The bay contains only the stock that remains. You can pay for another voyage, help keep their alternative working, or take an eligible finite harvest before leaving. Mateo leaves room for the next survey beside the first.`,
    [C('return', 'Accept another separately authorized paid passage', 'fund-transport', "You fund a new voyage under the port’s current terms. Earlier permission cannot cover it."), C('backup', 'Keep the independent harbor alternative viable', 'fund-civic-backup', "You fund the backup currently available, giving the relationship something people can use."), C('harvest', 'Take the eligible finite harvest before departure', 'harvest-finite-stock', "Paid processing draws on the quoted finite source, leaving its depletion recorded at the source.")],
    'Revisit only after this fresh voyage, backup or finite harvest reaches an observed result.')
);
scenes.push(
  S('atlantic-industrial-port', 1, 'le-atlantic-01', 'The inland tide', ['foundry', 'floodplain'], ['lukas-adler', 'ruth-mensah'],
    'A verified approach to the Rhine–Ruhr works connects to a known Dutch freight partner.',
    ['Known foundry; legal local industrial access; floodplain connection is freight, not ownership or an ocean shoreline.'],
    `Lukas reads out the revised barge time. The tide has reached the inland works as a delay on a schedule, but the cooling loop needs attention now. Across the yard, workers changing shifts keep your tissue in sight.

Warm flows and useful waste make the factory tempting. Kept working, it could feed you through a long relationship. You begin sorting the flows and find the workers’ interruptions threaded through them.

Ruth’s note names the Dutch and German terminals separately. Cargo may pass between them; authority does not travel with it. Lukas waits for you to name the part of the work you will undertake.`,
    [C('repair', 'Take the bounded industrial cleanup contract', 'fund-service', "You fund remediation for the foundry’s measured burden. The industrial works remain independently owned."), C('backup', 'Back a separately controlled industrial alternative', 'fund-civic-backup', "You fund the local institution’s eligible backup, giving it an alternative to dependence on your body."), C('front', 'Commit an eligible industrial-edge conversion', 'convert-footprint', "Conversion begins on the permitted quoted footprint. It does not include the working plant or its people.")],
    'Revisit after the paid cleanup, independent alternative or measured conversion produces a result.'),
  S('atlantic-industrial-port', 2, 'le-atlantic-02', 'The hand on the stop switch', ['foundry'], ['lukas-adler'],
    'A working relationship reaches a dispute about who may stop dangerous work.',
    ['Real industrial service or installed work; surviving local works council; current action or promise can be enforced.'],
    `Yellow plastic has cracked around the stop switch. Lukas touches the surround and lists the management teams that promised a replacement. Then he asks what the switch will mean when the working surface is alive.

You might feel a fault before a hand could reach it. The crew would still be waiting beside machinery they could not stop, trusting a report from inside you.

They are willing to stay if refusal can change what happens at the line. A binding stop on harvesting and new destructive work would cost you opportunities; an independent fallback would give them another way to work. Lukas places his broken wrench handle beside the switch.`,
    [C('stop', 'Accept a binding local stop on destructive work', 'grant-stop-work', "The local stop changes the harvest forecast and blocks new destructive orders. It lasts until you explicitly withdraw it."), C('backup', 'Give the crew a paid independent fallback', 'fund-civic-backup', "You fund the eligible backup. This does not give its users power to stop unrelated work by your body."), C('inspection', 'Open the current installation to paid inspection', 'publish-inspection', "You pay for public inspection of the working arrangement within the specified access limits.")],
    'Return after the stop has constrained real eligible work or the alternative/inspection yields observed service evidence.'),
  S('atlantic-industrial-port', 3, 'le-atlantic-03', 'A voice that knows the machinery', ['foundry'], ['lukas-adler', 'anika-rao'],
    'A supported adult cohort considers living incorporation near the works.',
    ['Eligible actual adults and hosting institution; living-support prerequisites; named recurring people remain separate unless individually bound.'],
    `The crane operator wants to know how much of the factory she could hear inside you. You begin with the movements your surfaces can distinguish, the vibrations carried through the line. Then she asks how to stop hearing them when her shift ends.

Lukas brings a question from the works council. Could the company claim her skill indefinitely if she kept living in your body? Rao asks them to separate the person speaking, the work she agrees to do, and the recording someone might retain afterward. Lukas writes the three down.

A voluntary petition could open the decision. You could make local refusal binding against forced and fatal treatment, or pursue living custody under the authority you actually hold. The operator has not yet answered. She asks to return to the question about the end of her shift.`,
    [C('petition', 'Fund the operator cohort’s voluntary petition', 'petition-living-incorporation', "Eligible adults begin the bounded civic decision process. Agreement to work and placement in custody remain separate matters."), C('refusal', 'Make refusal binding against forced treatment here', 'honor-refusal', "Local protection blocks forced custody and fatal processing until withdrawn explicitly. Earlier coercion remains in the record."), C('custody', 'Impose the eligible cohort’s living custody', 'force-living-incorporation', "You fund coercive living incorporation and its continuing support. This obtains no agreement to labor.")],
    'Revisit after an actual civic decision, enforced protection test or living-custody outcome.'),
  S('atlantic-industrial-port', 4, 'le-atlantic-04', 'The last dirty drum', ['foundry'], ['lukas-adler', 'ruth-mensah'],
    'Finite remediation reaches an actual containment milestone or credible closure request.',
    ['Net contained burden from the real service ledger; current completion/inspection choice; no elapsed-time cleanup claim.'],
    `Layers of paint have thickened the warning on the last drum. Lukas wants the drum left in view after treatment. Management wants a clean photograph.

You follow the treated material to where it is held. It has stopped moving through the dirty line, but has not ceased to exist. Ruth asks who will inspect its storage after the contract loses public attention.

The crew’s paid hours may end with the dangerous work. An independent institution might offer other work; monitoring might continue; the livelihood contract could close with notice. Lukas keeps the marked drum in the photograph while those possibilities are discussed.`,
    [C('monitor', 'Keep a paid public inspection arrangement', 'publish-inspection', "The currently permitted inspection or monitoring is the full extent of this choice. Containment still depends on upkeep and remains subject to release."), C('alternative', 'Fund the eligible independent next workplace', 'fund-civic-backup', "You fund a local backup or institution. Jobs and output must await completion."), C('notice', 'Close this completed livelihood arrangement with notice', 'close-arrangement', "You pay to close this arrangement under its terms. The separate containment installation remains responsible for its burden.")],
    'Return after continued containment, actual new institutional output or completed notice changes the workday.'),
  S('atlantic-industrial-port', 5, 'le-atlantic-05', 'The night-shift invoice', ['foundry'], ['lukas-adler', 'ruth-mensah'],
    'Actual occupation and quota arrears bring the shop-floor bargain into an imposed relationship.',
    ['Real occupied productive host; current quota account and positive arrears; investigation required by native action.'],
    `The administrator reads the production figure. Lukas points to the missed water delivery directly below it. The night shift’s report contains both.

For your occupied works, dependable output supplies forces and a growing body. For the workers, more of that output kept here could meet needs the shift has left unmet. You run the totals again without finding another reserve hidden in them.

Ruth asks which arrears are in question. Lukas requests relief. Another delegate asks about departure to the municipality still willing to receive them. You could forgive the debt, enforce it, or pay for that legal journey. The line remains lit while the answer travels through the works.`,
    [C('relief', 'Forgive the investigated arrears', 'relieve-quota', "You forgive the outstanding amount only. Occupation, payments already received and current supply costs remain."), C('enforce', 'Enforce the investigated quota', 'enforce-quota', "You pay to enforce collection against the civic account, accepting the further material consequences it can cause."), C('depart', 'Fund the eligible workers’ civilian departure', 'fund-evacuation', "Residents take a paid, permitted journey to an accepting authority. Their departure transfers neither the treasury nor factory ownership.")],
    'Revisit after another actual production/quota cycle or the specified journey changes receipts and people present.'),
  S('atlantic-industrial-port', 6, 'le-atlantic-06', 'No miracle on the loading board', ['foundry'], ['lukas-adler', 'anika-rao'],
    'A service interruption or limited successful recovery is observed by the workers.',
    ['Actual interrupted or restored industrial service; preserved earlier inspection and stop-work terms.'],
    `MIRACLE is crossed out on the loading board. A maintenance time and the responsible crew are written below. Lukas says the forecast is better now.

Some people may have learned to wait beside idle machinery because you have helped before. Others may have learned to remove essential equipment from your reach. You look at what they are willing to leave near the body.

Rao sends the failed reading and the first stable one with the gap between them intact. Restoring support, funding the fallback or opening a current inspection could each help with the next fault. The maintenance time stays on the board as you consider the cost.`,
    [C('restore', 'Restore the support behind the waiting shift', 'maintain-service', "You pay to support this service. Recovery depends on its resuming operation."), C('fallback', 'Fund the workers’ independent fallback', 'fund-civic-backup', "You fund the crew’s eligible backup. They receive the capacity specified by that arrangement."), C('open', 'Accept the current open inspection', 'publish-inspection', "You pay for inspection access. Earlier failed readings and restrictions remain in the history.")],
    'Return when resumed operation or the funded alternative has a measured service interval.'),
  S('atlantic-industrial-port', 7, 'le-atlantic-07', 'What travels downriver', ['foundry', 'floodplain'], ['lukas-adler', 'ruth-mensah', 'noor-van-dijk'],
    'A real freight or service dependency connects German works to Dutch delta partners.',
    ['Known foundry and floodplain; actual legal freight endpoints or eligible shared emergency; no automatic downstream effect.'],
    `The manifest lists replacement assemblies, marked containers and one part that cannot be substituted at the destination. Noor has a crew waiting at the Dutch end. At the German end, Lukas needs some of the same material.

Ruth keeps both requests in the discussion. Each would keep work going. Neither makes the cargo available twice.

You could pay for the lawful shipment, allocate support to keep capacity at the source, or protect the inhabited source from destructive work while another arrangement is found. The river route remains under its own authorities. Before anything departs, the destination must be written on the manifest.`,
    [C('ship', 'Fund the named shipment to the verified receiver', 'fund-transport', "You commit cargo to a paid, permitted route. Nothing reaches the destination before arrival."), C('source', 'Restore the source installation’s support first', 'maintain-service', "You fund service support here. The freight request still needs an answer."), C('protect', 'Protect the source residents from forced or fatal treatment', 'honor-refusal', "Protection binds you at the foundry only. It supplies no equipment to the Dutch destination and grants no control of the river.")],
    'Revisit after the actual delivery or source-service result changes the two requests.'),
  S('atlantic-industrial-port', 8, 'le-atlantic-08', 'An ordinary argument at the gate', ['foundry'], ['lukas-adler', 'ruth-mensah'],
    'After several industrial outcomes, a later visit tests whether ordinary work survives.',
    ['Earlier industrial work and at least two verified consequences; living workers or a clearly attributed surviving witness.'],
    `An old bicycle-rack drawing opens the council’s packet. Rejected positions remain crossed out beside the gate. People argued about this place before your arrival, expecting to come back to work there.

The present inventory follows. It alone can establish what remains behind the drawn gate. The council asks for an enforceable boundary and a supply route independent of your appetite, keeping its authority over those requests.

You have heard these shifts and know something of the work. A way to stop your body, a way to work beside it, another finite meal: the next order could give the place very different prospects. You return to the current inventory.`,
    [C('stop', 'Keep a binding local stop on destructive work', 'grant-stop-work', "The stop constrains local harvesting and new destructive orders. People remain free to withhold their gratitude."), C('support', 'Fund the surviving industrial service', 'maintain-service', "You support the existing installation under the terms its present owners retain."), C('consume', 'Commit eligible unprotected stock to finite harvest', 'harvest-finite-stock', "Paid harvest draws from the identified eligible source. Its depletion and effects on industry remain recorded.")],
    'Return after this new order produces real constrained work, service or depletion.')
);
scenes.push(
  S('delta-evacuation', 1, 'le-delta-01', 'The level on the door', ['floodplain'], ['noor-van-dijk', 'ruth-mensah'],
    'A real delta service or frontier emergency reaches the water board’s current authority.',
    ['Known inhabited floodplain; recorded support pressure or frontier consequence; surviving municipal authority.'],
    `An old water mark runs across Noor’s office door. Beneath it, a ferry-shaped magnet holds the emergency map. You understand the map’s instruments more readily than the reason these ordinary things are kept together.

Routes remain usable, but households need more than another night of assurances. Your surfaces could support and transport them. Those same surfaces occupy space the water board must plan around, and the planners cannot know where you intend to grow next.

Ruth asks you to choose one commitment: protect people while they decide, restore the failed service, or begin a departure with a receiver ready. Noor keeps the map below the old mark while she waits.`,
    [C('protect', 'Bind yourself against forced or fatal treatment here', 'preserve-exit-route', "Protection for residents becomes enforceable here. Routes, transport and receiving consent still need separate work."), C('service', 'Restore the failing delta service', 'maintain-service', "You support this existing service. Other sources of flood danger remain to be addressed."), C('leave', 'Fund the verified evacuation route', 'fund-evacuation', "Residents begin a paid journey after receiving authority and capacity are confirmed. The route must remain lawful.")],
    'Return after actual protected work, resumed support or a convoy departure changes the emergency.'),
  S('delta-evacuation', 2, 'le-delta-02', 'A reception is a place', ['floodplain', 'plateau'], ['noor-van-dijk', 'ruth-mensah'],
    'The real evacuation has a candidate receiving district that must remain independently governed.',
    ['Known source and receiver; actual authority and route checks; no assumed open Ardennes refuge.'],
    `Ruth reads the receiving district’s offer through to the end: the bed count, then all three conditions. Noor changes the timetable to fit what the receiver can support.

At the Ardennes end of the route are occupied places, services already in use and another government. Their limits belong beside the delta’s need on the plan.

You could fund the bounded movement, or put the material into an independent local fallback to reduce the immediate need to leave. Neither the map nor the offer records an arrival. People packing their bags are waiting to hear which work will be paid for.`,
    [C('journey', 'Fund the route the receiver has actually accepted', 'fund-evacuation', "The bounded journey commits residents and reception capacity. The receiving district keeps control at its end."), C('local', 'Fund the eligible independent delta fallback', 'fund-civic-backup', "You fund an alternative at the source, within its service limits. No destination is opened and no arrival occurs.")],
    'Revisit when the actual journey departs or the independent fallback begins operating.'),
  S('delta-evacuation', 3, 'le-delta-03', 'The last place in the queue', ['floodplain'], ['noor-van-dijk', 'ruth-mensah'],
    'A real civilian journey is pending while growth or forced custody would endanger the source population.',
    ['Actual pending or interrupted civilian movement; source population remains real; current frontier or custody choice legal.'],
    `A gap opens in the queue where someone has gone for medicine. The marshal leaves it alone. Another gap is held for a neighbor collecting a bag. To your distant senses these spaces look available.

Noor asks for new destructive work to stop here while departure is arranged. She needs the source to remain stable under the plan, not command of your whole body.

You could bind the local stop, fund the actual journey, or expand on eligible ground outside existing protections. Expansion might feed you better. The marshal would then have another change to account for among people who are still waiting to leave.`,
    [C('halt', 'Accept a local stop on new destructive work', 'grant-stop-work', "The stop constrains local harvest and destructive commands until explicitly withdrawn. Activity elsewhere continues."), C('depart', 'Pay for the legal departure now', 'fund-evacuation', "The eligible cohort enters a journey with reception arranged. The supplied travel and arrival are still ahead."), C('expand', 'Extend only a legally unprotected footprint', 'convert-footprint', "You pay for conversion of eligible ground. Orders conflicting with existing resident or stop-work protections remain blocked.")],
    'Return when the real queue moves, the native stop constrains an order, or measured expansion changes its surroundings.'),
  S('delta-evacuation', 4, 'le-delta-04', 'Dry socks at the other end', ['plateau', 'floodplain'], ['ruth-mensah', 'noor-van-dijk'],
    'An actual convoy reaches a separately authorized reception district.',
    ['Completed real evacuation with moved residents; verified source and target; transport arrival, not a promise or disappearance.'],
    `Wet socks have reached the receiving desk in the bag with the forms. Ruth’s annoyance makes Noor laugh. People have arrived, carrying practical trouble with them.

The staff must now find room in ordinary days for the arrivals, using finite water, space and working hours. Whatever welcome your intervention earned, the district has not become part of your body. The people received here remain outside your authority.

You could fund an eligible independent service, pay for a lawful supply passage or bind protection against forced treatment at this site. The receiving desk continues sorting the forms while the next request is put to you.`,
    [C('backup', 'Support the receiver’s independent local fallback', 'fund-civic-backup', "You fund the eligible receiving institution’s arrangement under its local authority."), C('supply', 'Pay for a verified supply delivery to reception', 'fund-transport', "Owned cargo takes a paid, lawful route. Arrival remains to be confirmed."), C('protect', 'Protect residents at this reception site', 'honor-refusal', "The promise protects the plateau site only. Other places along the evacuation route need their own protections.")],
    'Return after receiver-side service, actual cargo arrival or a protected resident decision creates fresh evidence.'),
  S('delta-evacuation', 5, 'le-delta-05', 'The offer made in a temporary room', ['floodplain'], ['noor-van-dijk', 'ruth-mensah'],
    'Real adults remaining at the delta consider supported living incorporation amid changed circumstances.',
    ['Actual eligible adult cohort and civic institution; emergency aid is not consent; supported anatomy available.'],
    `Under the holiday poster in the temporary meeting room, an adult maintenance worker asks whether a living chamber would mean never having to move again. Ruth asks for an answer without forever in it.

You imagine the maintained space inside you, so far from the cold fragment that began this body. The people considering it have fewer alternatives now. You may have helped narrow them.

Noor keeps food, transport and housing aid separate from this decision. Some want to hear a petition; others want their refusal protected after the meeting. You could fund that petition, bind protection, or impose living custody where permitted. The worker waits for an answer to the original question.`,
    [C('petition', 'Fund a voluntary process separate from emergency aid', 'petition-living-incorporation', "The civic petition begins within its stated scope. Relief received and hardship endured do not count as agreement."), C('refusal', 'Make residents’ refusal binding here', 'honor-refusal', "The site’s protection now blocks forced custody and fatal processing there."), C('force', 'Impose the eligible cohort’s living custody', 'force-living-incorporation', "Adults enter coercive living work with support provided. Their emergency and refusal remain recorded, not recast as consent.")],
    'Revisit only when the specific civic process, support outcome or protected refusal changes actual state.'),
  S('delta-evacuation', 6, 'le-delta-06', 'The door that opens from one side', ['floodplain'], ['ruth-mensah', 'noor-van-dijk'],
    'An actual coercively held living cohort produces a release question.',
    ['Surviving real coercive incorporation batch; identified original custody history; no fatal victims substituted.'],
    `The channel opens, and several voices begin at once. Ruth asks for one at a time. A name needs correcting. Someone wants to speak to family. Someone else wants release from custody, and repeats the request when the first two have been written down.

They have learned when the channel is most likely to be available. Noor asks whether being allowed to speak depends on being polite. One of the people held inside you laughs, briefly.

You feel the continuous work of supporting them as part of your body. You could release the surviving cohort from forced custody while their physical location and support needs remained. Protection against future forced treatment would not itself release them. More support without release would leave the request where it is now, waiting on the open channel.`,
    [C('release', 'Release the actual living cohort from forced custody', 'release-living-custody', "The surviving cohort is released from coercive status. Its location and support needs remain, along with the history of custody."), C('protect', 'Bind future treatment against coercion here', 'honor-refusal', "The promise blocks new forced or fatal orders. Residents already held must still be released separately."), C('support', 'Maintain this living cohort while custody continues', 'maintain-service', "This choice must supply support to the surviving cohort. Supporting them neither releases them nor obtains consent.", ['If native maintenance cannot identify the living-support demand, this choice needs a new hook and must not render.'])],
    'Return after the exact release or real support result, preserving the unresolved history of force.'),
  S('delta-evacuation', 7, 'le-delta-07', 'A return is another journey', ['plateau', 'floodplain'], ['ruth-mensah', 'noor-van-dijk'],
    'Evacuated residents have an actual option to return or remain under changed local conditions.',
    ['Real delivered residents at the receiver; a verified legal return route if offered; current source services checked anew.'],
    `At the word home, the discussion divides. Some arrivals mean the place they left. Others mean this place, where they have slept without listening for another warning. Ruth writes down both descriptions.

Noor reports what is working again in the delta. She cannot tell who will want to return. The receiving authority sets out the limits of its support; people ask what those limits will mean for their households.

A return needs another paid journey, willing travelers, a destination ready to receive them. Staying needs services here. The efficient arrangement is clear to you for a moment, until someone asks about a person who wants the opposite. Ruth leaves the destination field blank while they speak.`,
    [C('return', 'Fund only the return the residents and receiver accept', 'fund-evacuation', "A new, lawful journey moves the eligible consenting cohort. It does not undo the earlier voyage."), C('remain', 'Back independent services where the arrivals now live', 'fund-civic-backup', "You fund the eligible plateau arrangement. Residents have not chosen a permanent home by accepting it."), C('protected', 'Keep this reception population protected from force', 'honor-refusal', "The local promise protects refusal while residents continue considering where they want to live.")],
    'Return after a real accepted journey completes or receiver-side services begin operating.'),
  S('delta-evacuation', 8, 'le-delta-08', 'The marked door stays', ['floodplain'], ['noor-van-dijk', 'ruth-mensah'],
    'The delta revisits the emergency after actual arrival, recovery, coercion or loss outcomes.',
    ['At least two verified delta outcomes; current receiving and source populations remain separately counted; survivor or archive continuity checked.'],
    `Someone offers to repaint Noor’s door. These meetings are less urgent now, and the old water marks look out of place. She asks for the hinge to be repaired first.

What people do around your body depends on what they have learned. A crew helped reliably may call before improvising. A coerced crew may practice leaving unnoticed. Where people have died, a room may need another use.

Ruth’s next plan asks for an operable service and a defense people can understand. Continued support could give you an ordinary part in it. Further conversion could put you at the center of its dangers. The municipalities will have work after this meeting, whichever answer you give.`,
    [C('independent', 'Fund the delta’s eligible independent fallback', 'fund-civic-backup', "You support the local alternative. Its owners keep authority over it."), C('defend', 'Fund a legal, supplied defensive undertaking', 'fund-defense', "You pay for forces or defensive institutions under the current access terms. Deployment uses those existing arrangements."), C('frontier', 'Commit another eligible conversion footprint', 'convert-footprint', "You fund a finite advance where protections permit it. Organized responses follow its actual consequences.")],
    'Return after the next independently operated service, real deployment or measured advance changes the delta’s plan.')
);

scenes.push(
  S('dryland-corridor', 1, 'le-dryland-01', 'The pressure at the far end', ['saltfront'], ['leila-haddad'],
    'The Gulf waterworks expose a real eligible service problem or recorded interruption.',
    ['Known saltfront; current local authority and measured water-service opportunity; separate Gulf operators retain their mandates.'],
    `Leila puts an analog pressure gauge in the camera’s view. The digital figures are better, she says, but she wants to be able to explain a reading after another screen has failed.

Close to your membranes, a pressure difference offers room for a better interface. Far along the network, it may shorten a shift or postpone a wash. Leila asks you to hold both places in mind.

Her authority covers this works contract. Other operators and countries need agreements of their own. You could fund a bounded water installation, support an eligible independent fallback or stop local destructive work during assessment. The needle keeps moving while you consider it.`,
    [C('water', 'Take the bounded water-service contract', 'fund-service', "You pay to begin the water installation under local authority, with its support requirements still to meet."), C('backup', 'Keep the operator’s independent fallback viable', 'fund-civic-backup', "You commit funding to the eligible arrangement under its independent control."), C('stop', 'Accept a local stop while the works assess you', 'grant-stop-work', "The local stop alters the harvest forecast and blocks new destructive commands until explicitly withdrawn.")],
    'Return after metered water delivery, working backup or a real constrained order changes the operator’s assessment.'),
  S('dryland-corridor', 2, 'le-dryland-02', 'The clause called emergency', ['saltfront'], ['leila-haddad', 'ruth-mensah'],
    'The operating water arrangement reaches a real dependence or quota dispute.',
    ['Measured local service/dependence; current community request or investigated actual quota arrears.'],
    `Leila has circled emergency six times in the draft. One use lasts until a pump is repaired. Another has no stated end. She leaves both circles for the next reader.

Ruth’s correspondence asks where water would come from if the central channel fell silent. Your usefulness has made the question more pressing, not less.

An independent fallback could be funded. The current inspection could examine the working arrangement. Under an existing occupation, the investigated arrears could be forgiven. Each would cost or relinquish something specific; the works would still make later demands on the body woven into its schedule. Leila returns the marked draft.`,
    [C('fallback', 'Fund the independent water fallback', 'fund-civic-backup', "You pay for the available backup. Its existing owner retains control."), C('inspection', 'Accept the current public inspection', 'publish-inspection', "You pay for inspection access to this service, limited to the agreed scope."), C('relief', 'Forgive the investigated waterworks arrears', 'relieve-quota', "You forgive only the positive outstanding debt. Occupation and earlier payments remain on record.")],
    'Return after another measured service interval or actual quota cycle tests the revised dependence.'),
  S('dryland-corridor', 3, 'le-dryland-03', 'A separate place on the call', ['caldera', 'saltfront'], ['leila-haddad', 'anika-rao'],
    'A separately known East African Rift district enters the utility correspondence.',
    ['Known caldera and saltfront; remote communication or actual paid travel; Rift authorities independently authorize local work.'],
    `Before discussing machinery, the Rift operator corrects the title on the shared slide. Leila changes it. The Gulf delegation has finished its part of the call.

Kenya and Tanzania’s energy districts have their own authorities. Technical knowledge can pass between them and the Gulf; cargo must make the long journey. Your map must leave distance where your growing body would prefer continuity.

Rao asks what carbon a local installation could retain with the power and storage here. The operator also wants independent equipment maintained. Either bounded undertaking could receive support; a local stop could hold destructive work during the access discussion. The Gulf delegation cannot answer for this place.`,
    [C('carbon', 'Fund a locally authorized carbon-service installation', 'fund-service', "You pay for the quoted Rift carbon installation. Lasting benefit depends on carbon being processed and retained."), C('backup', 'Back the district’s eligible independent fallback', 'fund-civic-backup', "You pay for the locally authorized arrangement. The receiving authority remains in charge."), C('stop', 'Accept a local stop on destructive Rift work', 'grant-stop-work', "The stop binds you at caldera only. It grants no corridor across the countries between sites.")],
    'Return after actual local operation or a constrained order, with the Gulf relationship still separately governed.'),
  S('dryland-corridor', 4, 'le-dryland-04', 'Country between the stations', ['desert'], ['leila-haddad', 'anika-rao'],
    'A separately surveyed Australian interior station considers limited access.',
    ['Known desert; actual local access including relevant Traditional Owner authority; long-distance reach proved independently.'],
    `The Australian briefing fills apparently blank parts of the engineering map with routes, obligations and boundaries. Leila asks that those layers remain visible.

You had been following the dry distances as possible body, joining scattered material in thought. Connections already run through the country. Some have no road for you to follow, and the station plan cannot authorize work across them.

A bounded water trial could serve the station. Paid care could tend eligible surviving habitat. A binding stop could pause destructive work while local decisions proceed. Your Gulf installations remain far away. Here the briefing returns to the boundaries on the map.`,
    [C('water', 'Take only the locally authorized water trial', 'fund-service', "You fund the water installation at this Australian site, within its existing access terms."), C('habitat', 'Support eligible surviving native ground', 'fund-habitat', "You fund restoration within surviving native habitat and the existing local authority."), C('stop', 'Pause destructive work at this site under a binding term', 'grant-stop-work', "The stop constrains your body at this desert site. It asserts no authority over country not represented in the agreement.")],
    'Revisit after local service or habitat work is measured, or a covered order is actually constrained.'),
  S('dryland-corridor', 5, 'le-dryland-05', 'The cheaper next meal', ['desert'], ['anika-rao', 'leila-haddad'],
    'A real local shortage and eligible finite stock create pressure to abandon the slower support plan.',
    ['Actual desert shortage or finite harvest opportunity; local protections and remaining native ground checked.'],
    `When the actual route is put into the estimate, the delivery shrinks. Transit takes more work than the earlier calculation allowed. Upkeep must be paid at another stop before anything useful reaches its destination.

Nearby stock lies within reach of your feeding surfaces. Compared with the long route, it is almost painfully easy to understand. Rao reads the revised figures and does not ask you to pretend the shortage is small. She asks for the next photograph to be taken from the same place as the first.

Leila still needs an answer about reliability far away. Here, local authority and existing protections govern what you may take. You could harvest eligible stock, convert the quoted ground, or accept a stop and find supplies elsewhere. You go back over the transit figures while the nearby matter presses on your attention.`,
    [C('harvest', 'Use the eligible finite local stock', 'harvest-finite-stock', "Paid processing takes material from the specified unprotected source. Depletion and transport stay on the account."), C('convert', 'Commit the eligible native footprint to alien growth', 'convert-footprint', "The bounded conversion replaces the quoted native area. Its consequences stay in the account."), C('stop', 'Accept a binding stop on taking this local ground', 'grant-stop-work', "The stop restrains harvesting and destructive orders. Replacement supplies still have to be found.")],
    'Return after actual depletion, conversion or a supply plan that operates under the binding stop.'),
  S('dryland-corridor', 6, 'le-dryland-06', 'Who stays inside the waterworks', ['saltfront'], ['leila-haddad', 'ruth-mensah'],
    'A real adult works cohort reaches a supported-incorporation or coercive-processing decision.',
    ['Actual eligible saltfront adults; appropriate civic or coercive authority; paid living support or fatal-processing prerequisites.'],
    `A recording plays a valve fault. One of the maintenance crew names it almost at once. You want that discrimination close to your senses. Around the meeting, the crew talks of shorter callouts and a body that could endure the heat.

Leila has left the agreement column empty. Ruth asks what happens to the rota when someone living inside you declines a shift. In the silence, the analog gauge clicks. The worker who recognized the fault looks toward the sound.

A voluntary petition could lead to a bounded living arrangement. Forced custody would retain living people and their support needs while denying their choice; it would not assign their skills to you. Fatal processing would kill them when completed. Leila waits for the crew to answer before putting any name in the column.`,
    [C('voluntary', 'Fund the adults’ bounded voluntary petition', 'petition-living-incorporation', "Eligible adults begin a civic decision. Neither incorporation nor a labor agreement is assumed."), C('forced', 'Impose eligible paid living custody', 'force-living-incorporation', "Residents stay alive under coercion, with paid support. Their skills are not assigned to work without an agreement."), C('fatal', 'Commit the quoted residents to fatal processing', 'consume-residents', "You fund destructive processing of the exact eligible count. Those killed on completion cannot continue as operators.")],
    'Return after the specific decision, supported custody or fatal job changes the actual local census and work.'),
  S('dryland-corridor', 7, 'le-dryland-07', 'Three screens, three refusals', ['saltfront', 'caldera', 'desert'], ['leila-haddad', 'anika-rao'],
    'Separately real regional outcomes make the interregional supply debate more demanding.',
    ['All three sites known; each cited service or passage has its own evidence; no invented connected overland network.'],
    `Leila keeps three screens open, though no hour suits everyone. A promised delivery is wanted on one. On another, people want an inspection before they receive more. The third district has refused expansion and wants the refusal recorded as such.

You imagine a uniform plan, then look at the decisions it would leave out. Leila places the analog gauge between the screens and asks for one reading at a time.

You could fund a lawful shipment from the present source, open an eligible Gulf inspection, or protect Gulf residents against forced and fatal treatment. The choice would answer one place. The other screens remain open.`,
    [C('ship', 'Fund the separately authorized shipment from this source', 'fund-transport', "Payment covers this cargo, route and receiver. Other journeys in the supply chain require separate arrangements."), C('inspect', 'Open the current Gulf inspection request', 'publish-inspection', "You pay for access at saltfront only. Consent from the Rift or Australia cannot be used for it."), C('refusal', 'Make refusal binding for residents at the Gulf site', 'honor-refusal', "The promise protects residents at saltfront. Other authorities retain their own decisions.")],
    'Return after the exact shipment, local inspection or protected decision produces an attributable result.'),
  S('dryland-corridor', 8, 'le-dryland-08', 'The gauge kept for company', ['saltfront'], ['leila-haddad', 'ruth-mensah'],
    'A later reliability review follows multiple real local and long-distance outcomes.',
    ['At least two earlier dryland outcomes; current water service or its real loss; no inferred decades of elapsed history.'],
    `The screens work, but Leila keeps the analog gauge on the table. Asked why, she says it does not arrange meetings for her.

Reliability can change the opening of a call. She might begin with a fault you could help repair, then tell you which offer she does not want. When trust breaks, operators instead compare replacement routes beside your last known reach.

Ruth asks what can still operate independently after the review. You could support that alternative, maintain the service already entrusted to you, or harvest eligible finite stock and accept the consequences for dependence. Leila leaves room beside the gauge for the next set of readings.`,
    [C('alternative', 'Fund the works’ eligible independent fallback', 'fund-civic-backup', "You pay the usual cost to support an alternative under local control."), C('support', 'Keep the current water service supported', 'maintain-service', "Maintenance or allocation supplies this installation. Continued reliability will still require support."), C('harvest', 'Take an eligible finite source before moving on', 'harvest-finite-stock', "Paid harvest depletes the eligible source only. All existing protective terms remain binding.")],
    'Return after the next actual fallback operation, supported delivery or finite harvest result.')
);
scenes.push(
  S('pacific-crossing', 1, 'le-pacific-01', 'The island is not a landing stage', ['archipelago'], ['ayu-pranoto'],
    'An actual paid passenger landing adds recorded arrivals to an Indonesian shore without redefining the surrounding communities.',
    ['Known archipelago; real completed paid passage and physically landed surviving human cohort; actual local authority; an uncrewed arrival cannot identify Ayu or establish an inhabited shore.'],
    `Ayu reads the landed count at the new dispatch office. The register describes this landing only, among communities already living along the coast. Beneath it she leaves a blank line for the next movement.

Speaking from shore, she gives the official approach coordinates and describes the current that complicates them. The people whose journey brought them here keep their own record and have not become parts of your body.

The shallow water offers food. The arrival also needs work if it is to remain useful. You could fund separately authorized freight with a ready vessel, or stop destructive work by your shore body. Neither opens another island’s harbor. Ayu keeps the blank line empty.`,
    [C('passage', 'Accept the separately authorized island passage', 'fund-transport', "The paid route carries authorized cargo or passengers within current port access. It creates no extra passengers or cargo."), C('pause', 'Accept a local pause on destructive work', 'grant-stop-work', "The stop binds you at the represented archipelago site. It gives no authority over neighboring nations.")],
    'Return after the legal passage completes or the local stop constrains actual eligible work.'),
  S('pacific-crossing', 2, 'le-pacific-02', 'The boat that is still wanted', ['archipelago'], ['ayu-pranoto', 'ines-alarcon'],
    'A useful alien passage has begun changing the passenger cooperative’s dependence.',
    ['Actual paid passage and local dependence/service evidence; Inés speaks by verified correspondence, not unexplained relocation.'],
    `The dispatcher can hear when the old boat must miss a trip for repair. Regular passengers know the dry bench. Its engine is noisy and its operation inefficient; Ayu is prepared to argue for it all the same.

You might provide a better crossing. If every useful crossing became yours, a port refusing you could lose its transport as well.

Inés sends advice from Magellan about keeping another boat available even when the first works. A paid fallback could run beside your service. Inspection could examine the dependence. Closing the livelihood arrangement would bring other costs. The old engine starts before the discussion has ended.`,
    [C('backup', 'Keep a paid independent transport fallback', 'fund-civic-backup', "The choice funds an eligible local backup within its limits. A boat, crew and capacity must come from that arrangement."), C('inspection', 'Open the supporting service to current inspection', 'publish-inspection', "You pay for independent inspection. Only claims within its scope can be checked."), C('notice', 'Close the existing arrangement with proper notice', 'close-arrangement', "The local livelihood arrangement closes under its terms. Separate vessels and services keep their present state.")],
    'Revisit after further real passages or local service show whether an alternative can still operate.'),
  S('pacific-crossing', 3, 'le-pacific-03', 'The water under the harvest', ['archipelago'], ['ayu-pranoto', 'anika-rao'],
    'A real productive marine edge offers finite harvest against a native-habitat limit.',
    ['Known local marine/native stock; exact eligible footprint and existing protections; no ocean-wide abundance assumption.'],
    `Small motions crowd the water beneath the route. Your feeding surfaces distinguish them, then gather them into a single prospect of food. More of it would pay for the crossing and strengthen the body that must travel between shores.

Ayu brings observations from the fishers: where the catch changed, where a nursery edge is missing, which channel they no longer advise using at that hour. Rao asks for the observations to remain separate. You follow them across the same water you have been reading as a meal.

A finite harvest is available within the existing rules. Care could be paid for on the habitat that survives, or a local stop could hold destructive work while the crossing is planned again. Ayu waits with the route description open. The next voyage will need supplies whichever answer you give.`,
    [C('meal', 'Take the eligible finite marine harvest', 'harvest-finite-stock', "Supported harvest processes the bounded source. Depletion and fuel remain costs of the work."), C('habitat', 'Fund care of the surviving eligible habitat', 'fund-habitat', "You pay to care for the habitat still here, within its capacity. This cannot replace an emptied sea."), C('stop', 'Accept a binding local stop on destructive harvest', 'grant-stop-work', "Harvesting and new destructive orders are constrained here. The next voyage still needs lawful supplies.")],
    'Return after measured harvest, maintained habitat or a paid voyage that respects the stop.'),
  S('pacific-crossing', 4, 'le-pacific-04', 'A place on the rescue manifest', ['archipelago'], ['ayu-pranoto'],
    'A real interrupted passenger movement creates a bounded assistance request.',
    ['Actual residents or consenting passengers and recorded interrupted movement; real marine-capable journey adapter required.'],
    `Ayu repeats the location, then the number of people. The last word in the call is waiting. She leaves the arrival column blank.

Your body has sheltered space and the strength to pass through water that troubles a smaller vessel. Some of the people asking for help are afraid to enter it. Through the passenger cooperative they ask for protection against forced living custody and consumption if they accept transport.

You could bind that protection at the source. A paid journey would also need real passengers, a suitable vessel and a consenting receiver, with arrival still ahead of it. The independent fallback has its own request for support. Ayu checks the location again while the people on the other end wait.`,
    [C('protect', 'Protect source residents from forced and fatal treatment', 'preserve-exit-route', "The local promise protects residents. It does not provide a vessel, sea route or receiving berth."), C('rescue', 'Fund the verified marine-capable civilian journey', 'fund-evacuation', "This choice requires consenting transport with marine capacity and support. The route must be available before it can be funded.", ['A terrestrial convoy adapter is insufficient; require actual passenger loading, paid sea travel and arrival.']), C('fallback', 'Fund the eligible independent local fallback', 'fund-civic-backup', "You fund an alternative arrangement. Any rescue still requires its own completed work.")],
    'Return after actual passenger arrival, an interrupted real voyage, or an operating fallback changes who is still waiting.'),
  S('pacific-crossing', 5, 'le-pacific-05', 'The pilot who asks for quiet', ['archipelago'], ['ayu-pranoto', 'anika-rao'],
    'An actual adult maritime cohort considers supported life within the body.',
    ['Eligible real adults; independent supported institution for petition or actual coercive authority; named Ayu remains separate.'],
    `The cooperative pilot asks how the current would feel along your whole flank. You describe what you can, attending to the water as you speak. He listens closely. Then he asks whether he could make it quiet.

Ayu is there at his request. She waits for his own answer rather than interpreting his interest. Rao has sent questions too; the last asks whether refusing would change his ordinary place in the harbor.

You had begun imagining his voice near yours. A petition would let the eligible group consider living support. A binding refusal would limit forced and fatal treatment here. Custody would keep living people close against their will, with continuing support to provide. Before anyone can begin valuing his knowledge, the pilot repeats his question about quiet.`,
    [C('petition', 'Fund the adults’ voluntary living petition', 'petition-living-incorporation', "The bounded civic decision begins. Neither a ticket nor this conversation incorporates a pilot or passenger."), C('refusal', 'Make refusal binding at this island site', 'honor-refusal', "Protection blocks forced custody and fatal processing here until you withdraw the promise explicitly."), C('force', 'Impose eligible paid living custody', 'force-living-incorporation', "The living cohort remains supported under coercion. Its knowledge gives you no automatic agreement to operate anything.")],
    'Return after the identified civic decision, protected refusal or actual living-custody outcome.'),
  S('pacific-crossing', 6, 'le-pacific-06', 'The shore you carry past', ['archipelago'], ['ayu-pranoto', 'anika-rao'],
    'A later real passage revisits a measured transformed or preserved island edge.',
    ['Earlier island encounter; actual new passage or measured local footprint change; distinguish native from alien growth.'],
    `Your tissue looks vigorous from the passage. Closer in, the fishers ask what lives beneath its gleam and what has lost a place there.

Ayu has kept the old hazard in the route notes. It may be gone, but she needs a survey before removing it: a pilot who knows the old water must be told how it changed.

Conversion could strengthen your foothold. Native care could preserve living productivity outside your command. A local stop could hold the frontier for study. These Indonesian approaches remain particular shores, not the whole Pacific. Ayu works on the route description before considering the next harbor.`,
    [C('convert', 'Commit the eligible foothold to further conversion', 'convert-footprint', "You fund a bounded extension of alien terrain. Native ground lost to it keeps a separate record."), C('care', 'Fund surviving native habitat at the crossing', 'fund-habitat', "Maintained care tends eligible native ground. Growth of alien tissue does not count as its recovery."), C('hold', 'Bind this frontier to a local destructive-work stop', 'grant-stop-work', "The local frontier is constrained until explicit withdrawal. No authority beyond this site is claimed.")],
    'Return after a measured footprint, maintained habitat or a future route made under the stop changes the chart.'),
  S('pacific-crossing', 7, 'le-pacific-07', 'Boats beyond the lights', ['archipelago'], ['ayu-pranoto', 'ines-alarcon'],
    'Actual organized resistance or defensive preparation responds to measured local alien actions.',
    ['Real hostile response, supplied defensive operation or documented evacuation pressure; no spawned enemy fleet from prose.'],
    `Beyond the harbor lights, the vessels leave wider intervals than fishing traffic usually needs. Ayu recognizes their spacing before she can identify the hulls. They are keeping you from finding them in one close group.

You attend to the gaps. Their formation is visible, their orders uncertain. Ayu reads what the warnings and losses actually establish, declining to supply the rest. Agreements still in force continue to bind the reach of your body.

Defense would need real forces and supplies under your authority. A stop would restrain local destructive work. A civilian departure would need a supported sea route and a willing receiver. From Magellan, Inés sends advice about leaving the chart open for what the boats do next. The lights remain separated on the water.`,
    [C('defense', 'Fund a legal supported defensive undertaking', 'fund-defense', "Forces or institutions enter paid, supplied work. A battle, victory or civilian loss is not assumed."), C('stop', 'Halt local destructive work under a binding term', 'grant-stop-work', "The stop constrains the relevant harvest and orders. Opposing actors remain free to make their own choices."), C('departure', 'Fund an actually supported civilian departure', 'fund-evacuation', "This choice needs a lawful sea-capable route, actual passengers and a consenting receiver.", ['Do not use terrestrial-only evacuation across island water.'])],
    'Return after real deployment, enforced restraint or actual passenger movement alters the confrontation.'),
  S('pacific-crossing', 8, 'le-pacific-08', 'The next ticket', ['archipelago'], ['ayu-pranoto', 'ines-alarcon', 'anika-rao'],
    'Several real crossing outcomes lead to another local invitation, avoidance plan or departure.',
    ['At least two earlier Pacific-approach outcomes; a current real route or arrangement; preserve irreversible people and habitat losses.'],
    `Ayu sends the next timetable with a correction in pencil. Beside the proposed passage, there is space for an independent boat. No passengers have been added merely because the timetable is ready.

The cooperative is still arranging repairs, learning tides, finding ways to bring people home when a port refuses. Your hunger must be allowed for even where you have helped before. Rao asks what the returning observer should measure against the first crossing.

The account asks which boats still work, what habitat survives, who is free to refuse, whether anyone remains held by force, and which deaths have been confirmed. You read it with the water moving against your feeding surfaces. There is another voyage to fund, an alternative to support, or an eligible finite meal to take before departure. Ayu waits to put your answer into the schedule.`,
    [C('ticket', 'Accept the next independently authorized paid crossing', 'fund-transport', "You commit resources to a new lawful voyage. Current access must be checked despite earlier welcomes."), C('alternative', 'Keep the cooperative’s eligible independent fallback', 'fund-civic-backup', "The paid capacity stays independently controlled. Reconciliation or forgiveness remains for others to decide."), C('meal', 'Take the eligible finite harvest before departure', 'harvest-finite-stock', "Paid harvest draws on the lawful finite source. Its depletion remains after your departure.")],
    'Return only after this fresh voyage, independent operation or finite harvest produces a new actual outcome.')
);
export const LIVING_EARTH_STORY_SCENES = freeze(scenes);
