/** These are ways of living in existing places, not additional geography.
 * No row creates population, feedstock, anatomy, an agreement, or a discovery.
 * Numeric terms are deliberately outside the characters' words. */
const option = (id, name, description, terms, reaction) => ({ id, name, description, cost: 60, duration: 60, energy: 1.5, attention: 1, upkeep: .04, service: 1, space: 4, floor: 0, effect: {}, ...terms, reaction });
const development = (id, name, description, terms, response) => ({ id, name, description, cost: 100, duration: 80, energy: 2, attention: 1, upkeep: .02, service: .5, space: 2, effect: {}, ...terms, response });
export const CAMPAIGN_FRONTIERS = Object.freeze([
  {
    id: 'first_rooms', siteId: 'hollow', act: 1, title: 'A beginning you can still fit inside',
    identity: 'Your first pulse still fits inside the old ice crevice. Tissue grown since then surrounds it, close enough for the neighboring chambers to answer. Traffic through the larger body now reaches this small, fragile place.',
    dilemma: 'Leave space around your oldest tissue, or open its chamber to the larger body’s traffic.',
    geology: 'Shelter is limited to the space inside this ice crevice.',
    options: [
      option('quiet_core', 'Keep an undivided inner room', 'Leave the first pulse an inner chamber of its own. New growth must go around it, even when the larger body could use the room.', { cost: 24, duration: 30, energy: .6, upkeep: .012, service: .3, space: 6, effect: { defense: 2, gatherMultiplier: .85 } }, 'Freight passes outside the chamber. In the pause between arrivals, the old pulse completes its thought.'),
      option('working_threshold', 'Make the hollow a working threshold', 'Run new roots through the hollow. As traffic increases, the chamber where you began becomes a junction.', { cost: 30, duration: 35, energy: .8, upkeep: .025, service: .6, space: 2, effect: { supply: 1, gatherMultiplier: 1.12 } }, 'Between loads you can still feel the hollow’s old shape. The oldest tissue asks for an interval with nothing passing through.'),
    ],
    developments: [
      development('night_hours', 'Give the first chamber quiet hours', 'Set aside quiet hours for the oldest tissue within the body’s working schedule.', { cost: 55, duration: 55, space: 2, upkeep: .015, service: .4, effect: { defense: 2, gatherMultiplier: .9 } }, 'The demands stop for part of each cycle. In the cleared chamber you feel how little space your first life needed.'),
      development('second_door', 'Grow a second door', 'Grow a separate passage within the same sheltered pocket. It costs room around the old chamber, which stays where it is.', { cost: 80, duration: 75, space: 5, upkeep: .035, service: .8, effect: { supply: 1.5, gatherMultiplier: 1.1 } }, 'Traffic takes the new passage. The old chamber is quiet, and elsewhere in the pocket your tissue has less room.'),
    ],
  },
  {
    id: 'glasswater_tides', siteId: 'marsh', act: 1, title: 'A body with a tide inside it',
    identity: 'Cold seawater moves through the pools at Fildes, over sediment and microbial films. These margins were alive before your first collecting tissue spread into view.',
    dilemma: 'Follow the open channels, or enclose a smaller working basin whose seals you must maintain.',
    geology: 'Soft ground remains soft. Preserved sediment cannot also be gathered.',
    options: [
      option('reed_lanes', 'Grow along the microbial margins', 'Lay membranes along the channels and keep water flowing through them. Closing that route would end your commitment.', { cost: 28, duration: 36, energy: .7, upkeep: .018, service: .5, space: 8, floor: 900, preserve: true, tide: .8, effect: { regen: .3, gatherMultiplier: .8 } }, 'The native films spread again along your edge. Each return follows the margin you have left them.'),
      option('working_basin', 'Enclose a working salt basin', 'Build a controlled intake with a smaller living margin. Maintained seals let the basin supply steady pressure.', { cost: 42, duration: 45, energy: 1, upkeep: .045, service: 1, space: 4, floor: 250, preserve: true, effect: { supply: 2, gatherMultiplier: 1.1 } }, 'Salt builds up on the seals. Water presses steadily against them, and each boundary needs another day’s care.'),
    ],
    developments: [
      development('seasonal_opening', 'Leave the tidal exchange open', 'Leave new growth in the habitat and widen its living margin. Keep a route through the body you are becoming.', { cost: 65, duration: 65, space: 5, floor: 1400, upkeep: .02, service: .5, effect: { regen: .35, gatherMultiplier: .85 } }, 'Water passes through the opening while your working tissue waits beside it. The tide continues beyond you.'),
      development('salt_labyrinth', 'Grow a salt-return labyrinth', 'Grow chambers that release brine gradually beside the coastal pools. They take up space and need maintenance.', { cost: 95, duration: 85, space: 9, upkeep: .065, service: 1, effect: { supply: 3 } }, 'At low tide the labyrinth hisses as brine returns through its chambers. Your working body steadies; the chambers still need tending.'),
    ],
  },
  {
    id: 'white_seam', siteId: 'quarry', act: 1, title: 'The seam that will not grow back',
    identity: 'Beside the Fildes moraine, retired sampling equipment remains connected to cooling on the station’s schedule. The accessible sediment holds a finite mineral parcel. No mine is operating here.',
    dilemma: 'Work sheltered sediment slowly, or build a deeper intake that spends the same finite deposit faster.',
    geology: 'This mineral parcel cannot regrow. Faster extraction exhausts the same stone sooner.',
    finite: true,
    options: [
      option('terrace_body', 'Inhabit the sheltered sediment', 'Fit a small body into the sampled sediment. Work slowly under the equipment’s shelter, leaving the deeper material for later.', { cost: 30, duration: 40, energy: 1, upkeep: .02, service: .5, space: 4, effect: { defense: 2, gatherMultiplier: .8, supply: 1 } }, 'As the exposed material thins, the gathering rhythm grows quieter. Tissue remains sheltered beneath the equipment.'),
      option('deep_shift', 'Run a deep extraction shift', 'Maintain a deep intake for your existing gathering anatomy. Faster feeding draws down the material still left here.', { cost: 48, duration: 50, energy: 1.5, upkeep: .055, service: 1.5, space: 8, effect: { gatherMultiplier: 1.5, supply: -1 } }, 'The intake works farther down. Each returning load leaves less reserve beneath the equipment.'),
    ],
    developments: [
      development('empty_chambers', 'Prepare the worked seam as a refuge', 'Keep the sheltered cuts open after extraction. When the intake stops, your surviving tissue can remain in those chambers.', { cost: 75, duration: 70, space: 6, upkeep: .035, service: .5, effect: { defense: 5, gatherMultiplier: .65, supply: 1 } }, 'The chambers stand empty of mineral. You begin to measure the shelter they offer your surviving tissue.'),
      development('last_shift', 'Concentrate the remaining shift', 'Use more power to extract the remaining mineral. The intake stops yielding material when that reserve is exhausted.', { cost: 90, duration: 75, space: 4, upkeep: .07, service: 2, effect: { gatherMultiplier: 1.3, supply: -1 } }, 'The remaining seam passes through the intake quickly. Beneath it, the machinery reaches ground already emptied.'),
    ],
  },
  {
    id: 'northwater_rights', siteId: 'reservoir', act: 2, title: 'The water already had a destination',
    identity: 'Fildes station staff already allocate meltwater to the research hub. Their pumps work to those obligations. To draw water here, you must find a place in that existing routine.',
    dilemma: 'Keep your growth at the bank, or ask the station utility representatives to share a working intake.',
    geology: 'The station retains its pumps and governing authority, including when it shares an intake with you.',
    options: [
      option('bank_refuge', 'Remain beside the meltwater banks', 'Grow around the operating pumps, leaving the watershed’s work undisturbed. Fitting your body to the bank costs pressure and usable room.', { cost: 45, duration: 55, space: 8, floor: 350, preserve: true, upkeep: .035, service: 1, effect: { supply: -1, regen: .4, defense: 2 } }, 'Your tissue spreads along the bank while the station draws water. At the pumps, the crew can still work within the boundary you left.'),
      option('shared_headrace', 'Share a working headrace', 'Use the station’s existing water agreement to share the intake. Maintain service to its pumps as well as your pressure chambers.', { cost: 75, duration: 70, actorId: 'cities', civicSiteId: 'city', waterAccess: true, space: 4, floor: 180, preserve: true, upkeep: .065, service: 2, effect: { supply: 3, gatherMultiplier: 1.05 } }, 'The operators hear your fatigue in the pumps. They ask to inspect the channel carrying water back from your body.'),
    ],
    developments: [
      development('public_return', 'Keep an inspectable return channel', 'Keep a return channel accessible to station inspectors under the current water agreement. The station retains its pumps and the right to judge their condition.', { cost: 100, duration: 90, actorId: 'cities', civicSiteId: 'city', waterAccess: true, space: 7, floor: 500, upkeep: .045, service: 1, effect: { regen: .35, defense: 2 } }, 'The crew follows the return channel and checks the flow. Their inspection can now reach the place your promise concerned.'),
      development('separate_intake', 'Separate your intake from the pumps', 'Build a separate, quieter pressure route, moving your demands away from the civic pumps.', { cost: 125, duration: 95, space: 9, upkeep: .07, service: 1, effect: { supply: 3.5, gatherMultiplier: .9 } }, 'More of your anatomy goes into the separate intake. Your pulse changes, and the station pumps continue their own rhythm.'),
    ],
  },
  {
    id: 'nine_river_seasons', siteId: 'granary', act: 3, title: 'A meal that other people are waiting for',
    identity: 'The represented Indo-Gangetic districts grow food for inhabited cities. Their councils own the agricultural works. Access to crop residues does not give you the fields that produce them.',
    dilemma: 'Live on a protected residue cycle, or devote more of your body to the working irrigation districts.',
    geology: 'Leave the protected living stock in the fields. These arrangements require civic permission and a local population.',
    options: [
      option('residue_tenure', 'Accept residue tenure', 'Gather only above a large protected living reserve. The councils retain the fields, and your body waits for material to replenish.', { cost: 120, duration: 100, actorId: 'cities', civicSiteId: 'granary', space: 16, floor: 6500, preserve: true, upkeep: .08, service: 2, effect: { regen: .65, gatherMultiplier: .7, industryMultiplier: 1.12 } }, 'The districts bring in another harvest. Their next question concerns your daughters: will the same boundary hold when they arrive?'),
      option('district_heat', 'Become part of the irrigation routine', 'Give more room to service tissue and less to collecting. The districts gain industrial output only while that local service works.', { cost: 175, duration: 125, energy: 2.5, actorId: 'cities', civicSiteId: 'granary', space: 26, floor: 4500, preserve: true, upkeep: .13, service: 3, effect: { supply: 4, gatherMultiplier: .55, industryMultiplier: 1.25 } }, 'Crews arrange their shifts around your cooling cycle. They know its timing now and still depend on you to keep it.'),
    ],
    developments: [
      development('next_harvest', 'Reserve the next harvest’s ground', 'Raise the amount of living ground protected from your gathering. Leave future growth in the fields before drawing on it for your body.', { cost: 190, duration: 130, actorId: 'cities', civicSiteId: 'granary', space: 8, floor: 9000, upkeep: .06, service: 1, effect: { regen: .6, gatherMultiplier: .85 } }, 'The council records the newly protected ground. Nobody yet knows how much the next season will yield.'),
      development('district_autonomy', 'Separate the district service loops', 'Allocate more local space to service loops that keep civic industry working through smaller interruptions elsewhere in your body.', { cost: 240, duration: 150, energy: 3, actorId: 'cities', civicSiteId: 'granary', space: 12, upkeep: .12, service: 2, effect: { supply: 3, industryMultiplier: 1.15 } }, 'The district loop keeps running beside the fields. Its crews still rely on your service and retain the ground beneath their work.'),
    ],
  },
  {
    id: 'rainwood_paths', siteId: 'forest', act: 3, title: 'A forest is not a stored meal',
    identity: 'Villages lie under the represented Congolese old-growth canopy. Local custodians have permitted narrow corridors for your roots; those strips are already part of a lived-in forest.',
    dilemma: 'Fit into the oldest corridors, or maintain negotiated coppice plots beside the protected core.',
    geology: 'Protected old growth is not recreated by ordinary regeneration after stripping.',
    options: [
      option('canopy_corridors', 'Keep the old canopy continuous', 'Confine your growth to narrow corridors. Leave a larger part of the forest beyond the reach of your collecting organs.', { cost: 140, duration: 115, actorId: 'renewal', civicSiteId: 'forest', space: 22, floor: 12000, preserve: true, upkeep: .065, service: 1.5, effect: { defense: 5, regen: .55, gatherMultiplier: .65 } }, 'Older roots cross the corridors you use. The custodians ask where your daughters will grow when they need room of their own.'),
      option('coppice_edges', 'Work negotiated coppice edges', 'Feed an active body from managed new growth at the edge. Keep the old-growth core protected and maintain the boundary between them.', { cost: 180, duration: 130, actorId: 'renewal', civicSiteId: 'forest', space: 12, floor: 7500, preserve: true, upkeep: .12, service: 2.5, effect: { regen: .9, gatherMultiplier: 1.05 } }, 'New growth crowds the working edge. While you tend it, Renewal asks you to mark the line beyond which the old forest must remain.'),
    ],
    developments: [
      development('uncrossed_core', 'Leave an uncrossed inner forest', 'Widen the protection around old growth, keeping your working edge where it is.', { cost: 200, duration: 140, actorId: 'renewal', civicSiteId: 'forest', space: 10, floor: 16000, upkeep: .04, service: 1, effect: { defense: 3, gatherMultiplier: .8 } }, 'You know the inner forest by its boundary. The route through it remains in Renewal’s keeping.'),
      development('public_coppice', 'Make the working edge accountable', 'Keep the productive edge open to its custodians and maintain the boundary on their negotiated terms.', { cost: 245, duration: 155, energy: 3, actorId: 'renewal', civicSiteId: 'forest', space: 8, upkeep: .1, service: 2, effect: { regen: .45, industryMultiplier: 1.2 } }, 'The custodians can inspect the edge as it yields a larger harvest. Their continuing permission governs where your collecting tissue stops.'),
    ],
  },
  {
    id: 'far_side_air', siteId: 'lunar_refuge', act: 5, title: 'Every breath has an inside',
    identity: 'Beneath far-side regolith, human residents share the air of a sealed refuge. The Directorate keeps pumps, doors and spare chambers independent so a failure need not reach every room.',
    dilemma: 'Spend scarce chamber space protecting the existing refuge, or keep a more demanding work body outside its sealed habitat.',
    geology: 'Regolith does not regenerate. Neither option manufactures food, air, residents, or extra load-bearing ground.',
    finite: true,
    options: [
      option('sealed_commons', 'Fit around the sealed commons', 'Leave the largest internal margin to the refuge’s civic life. The Directorate retains the refuge while your body fits around it.', { cost: 250, duration: 160, energy: 3, attention: 2, actorId: 'directorate', civicSiteId: 'lunar_refuge', space: 20, upkeep: .14, service: 3, effect: { defense: 6, gatherMultiplier: .7, supply: -2, industryMultiplier: 1.15 } }, 'The inner doors stay closed as your body grows outside them. Residents ask how much shelter would remain if your strongest wall gave way.'),
      option('exterior_shift', 'Keep the work body outside', 'Keep the sealed chambers for their residents. Maintain an exterior loop for material work, separate from the refuge itself.', { cost: 290, duration: 180, energy: 3, attention: 2, actorId: 'directorate', civicSiteId: 'lunar_refuge', space: 10, upkeep: .22, service: 4, effect: { supply: 4, gatherMultiplier: 1.15 } }, 'Work proceeds outside the sealed habitat. When the exterior loop falters, the door still separates your working tissue from the residents’ air.'),
    ],
    developments: [
      development('redundant_wall', 'Grow a redundant outer wall', 'Use more of the available chamber space for a second defensive and service boundary.', { cost: 330, duration: 190, energy: 4, attention: 2, actorId: 'directorate', civicSiteId: 'lunar_refuge', space: 12, upkeep: .12, service: 2, effect: { defense: 7, gatherMultiplier: .9 } }, 'The new wall gives the refuge another boundary beyond the first. Its residents can plan for either wall failing separately.'),
      development('working_orbit', 'Endow a continuing exterior routine', 'Support local energy and industrial exchange with maintained anatomy. Supply material from the regolith or reserves transported here.', { cost: 370, duration: 210, energy: 4, attention: 2, actorId: 'directorate', civicSiteId: 'lunar_refuge', space: 8, upkeep: .2, service: 3, effect: { supply: 6, industryMultiplier: 1.15 } }, 'Work continues beyond the first arrival. The local account carries both the service it provides and the cost of keeping it running.'),
    ],
  },
  {
    id: 'cinder_distances', siteId: 'cinderbelt', act: 5, title: 'Richness scattered across darkness',
    identity: 'Long dark intervals separate the Cinder Belt’s carbon-rich rocks. It is uninhabited. Any light of settlement here will have to arrive aboard someone’s vessel.',
    dilemma: 'Run dispersed material shifts, or keep a cold defensive anchorage that consumes the rocks more slowly.',
    geology: 'These carbon-rich rocks are finite. Extraction still requires local power, transported freight and a voyage to reach them.',
    finite: true,
    options: [
      option('dispersed_shift', 'Maintain a dispersed extraction shift', 'Extend gathering between scattered rocks. Faster harvesting depends on continuing payment for local service.', { cost: 280, duration: 175, energy: 4, attention: 2, space: 12, upkeep: .16, service: 3, effect: { gatherMultiplier: 1.4, supply: -3 } }, 'The nearby rocks grow thin. Farther out, rich material remains across distances your present body has yet to reach.'),
      option('cold_anchorage', 'Keep a cold anchorage', 'Give protected tissue more ground and gather slowly. Hulls, provisions and passages for a future fleet must still be supplied separately.', { cost: 310, duration: 190, energy: 3, attention: 2, space: 26, upkeep: .13, service: 2, effect: { defense: 8, gatherMultiplier: .6, supply: 2 } }, 'Your tissue settles into the anchorage. Beyond it there are empty berths, waiting for an actual arrival.'),
    ],
    developments: [
      development('inner_reserve', 'Leave an inner material reserve', 'Set aside a protected material reserve for later local use. Ordinary gathering stops above it, leaving those rocks unavailable to pay for expansion now.', { cost: 360, duration: 210, energy: 4, attention: 2, space: 10, floor: 30000, upkeep: .09, service: 1.5, effect: { defense: 4, gatherMultiplier: .8 } }, 'The gathering shift passes the reserved rocks without taking them. They remain here for a later body’s use.'),
      development('intensive_cycle', 'Concentrate the remaining intake', 'Power a faster harvest and pay its higher upkeep. The deposit is finite; even after exhaustion, the intake requires maintenance.', { cost: 400, duration: 220, energy: 5, attention: 2, space: 8, upkeep: .22, service: 4, effect: { gatherMultiplier: 1.3, supply: -2 } }, 'More material arrives with each working interval. The account of rock remaining in the belt falls with it.'),
    ],
  },
  {
    id: 'pelagos_first_shore', siteId: 'pelagos', act: 5, title: 'The first shore is a responsibility',
    identity: 'Pelagos offers warm ocean chemistry and no native civilization. You can cultivate a seed ecology here without finding a people to command. At the nursery, Mother’s instructions are available for you to reconsider.',
    dilemma: 'Leave broad channels for an independent seed ecology, or maintain a productive enclosed bloom beside the open ocean.',
    geology: 'Broad water surface offers limited solid support. Neither approach creates a settlement population.',
    options: [
      option('open_seed_channels', 'Leave the seed channels open', 'Leave a large living reserve and channels free of collecting tissue. Grow your body around this new ecology.', { cost: 320, duration: 200, energy: 3, attention: 2, space: 34, floor: 18000, preserve: true, upkeep: .16, service: 2, effect: { regen: 1.1, gatherMultiplier: .6 } }, 'Growth branches through the seeded channels along paths you did not specify. You follow the new pattern as it spreads.'),
      option('enclosed_bloom', 'Maintain an enclosed working bloom', 'Maintain a productive enclosed culture beside a smaller open-water margin. Continued abundance costs care; the ocean remains outside your ownership.', { cost: 400, duration: 230, energy: 4, attention: 2, space: 20, floor: 6500, preserve: true, upkeep: .28, service: 4, effect: { supply: 5, gatherMultiplier: 1.2, regen: .35 } }, 'The bloom supplies a larger body. Its maintained seals mark how much of this new shore you have put to work.'),
    ],
    developments: [
      development('unassigned_shore', 'Keep a shore without an assigned purpose', 'Extend the protected seed ecology, leaving room for lives outside the working bloom.', { cost: 420, duration: 235, energy: 4, attention: 2, space: 16, floor: 26000, upkeep: .1, service: 2, effect: { regen: .7, gatherMultiplier: .85 } }, 'Along the protected shore, room remains beyond the bloom. You wait to see what will grow there.'),
      development('separate_cultures', 'Separate the working cultures', 'Build separate maintained boundaries rather than one ocean-wide bloom. Each new loop takes local space and continuing service.', { cost: 500, duration: 260, energy: 5, attention: 2, space: 20, upkeep: .24, service: 3, effect: { supply: 7, regen: .35 } }, 'The cultures occupy separate loops. A failure can stop within one boundary, whose tissue and upkeep you have paid for.'),
    ],
  },
  {
    id: 'vesper_two_arrivals', siteId: 'vesper', act: 5, title: 'Someone had already arrived',
    identity: 'Vesper has no human residents at discovery. If a carried settlement later arrives, its people may establish a council above the older alien roots. These civic projects need those people and their institution in place.',
    dilemma: 'Protect the existing settlement’s narrow perimeter, or maintain a more productive landing corridor under its council’s continuing permission.',
    geology: 'Actual territorial control and civic access decide whether either arrangement can work. A local commitment does not settle the rival’s claim.',
    options: [
      option('civic_perimeter', 'Grow around the settlement perimeter', 'Maintain a broad living buffer and defensive tissue around the settlement. Its residents keep their own council as civic authority.', { cost: 360, duration: 210, energy: 4, attention: 2, actorId: 'cities', civicSiteId: 'vesper', space: 28, floor: 18000, preserve: true, upkeep: .21, service: 3, effect: { defense: 8, gatherMultiplier: .65 } }, 'The council knows where your perimeter runs. Its members ask how you will hold that line when older roots press against it.'),
      option('landing_corridor', 'Maintain a working landing corridor', 'Maintain civic industry along a narrower buffer. Visiting vessels remain guests; beyond the landing field, the older roots retain their claim.', { cost: 430, duration: 240, energy: 4, attention: 2, actorId: 'cities', civicSiteId: 'vesper', space: 18, floor: 8500, preserve: true, upkeep: .29, service: 4, effect: { supply: 4, gatherMultiplier: 1.1, industryMultiplier: 1.15 } }, 'Arrivals bring conflicting requests for the useful corridor. The council insists that its residents decide the terms for their own ground.'),
    ],
    developments: [
      development('council_boundary', 'Keep the council’s separate boundary', 'Widen and defend the settlement’s living buffer. Protect its residents without annexing the older seed.', { cost: 460, duration: 250, energy: 5, attention: 2, actorId: 'cities', civicSiteId: 'vesper', space: 14, floor: 25000, upkeep: .14, service: 2, effect: { defense: 6, gatherMultiplier: .85 } }, 'The council can point to its protected perimeter. Beyond that line, your body and the rival still dispute the territory.'),
      development('parallel_arrivals', 'Separate the civic arrival lanes', 'Keep separate working spaces within the existing civic permission. Arrivals can approach along different channels.', { cost: 520, duration: 270, energy: 5, attention: 2, actorId: 'cities', civicSiteId: 'vesper', space: 12, upkeep: .24, service: 3, effect: { supply: 5, industryMultiplier: 1.2 } }, 'An arriving body has room to approach as a guest. Before it uses the ground, the council must still agree.'),
    ],
  },
]);
export const FRONTIER_MATURITY_SECONDS = 180;
