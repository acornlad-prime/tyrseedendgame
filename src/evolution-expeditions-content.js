/** A route is a bounded interior of its real site. None owns a second deposit,
 * generated population, dormant mind, or free organ. Outcomes are receipts. */
export const EXPEDITION_KITS = Object.freeze([
  { id: 'light', name: 'Light survey kit', cost: 26, duration: 30, description: 'Light, inexpensive instruments let your Farwalker take narrow routes. Dangerous shortcuts can still kill the body carrying them.' },
  { id: 'shelter', name: 'Sealed shelter and hauling kit', cost: 62, duration: 50, description: 'Buy seals, braces and return lines for protected passage. This equipment offers no help with translating another mind.' },
  { id: 'listening', name: 'Listening and memory kit', cost: 54, duration: 45, description: 'Buy signal filters and separate recordings to compare what you hear. You will need other equipment to brace unstable ceilings.' },
]);
const choice = (id, name, supplies, duration, text, extra = {}) => ({ id, name, supplies, duration, energy: 2, attention: 1, text, ...extra });
export const EVOLUTION_EXPEDITIONS = Object.freeze([
  { id: 'sealed_archive', name: 'The sealed archive', siteId: 'icevault', act: 4, knowledge: 'civic_memory', entry: 44, provision: 100, lead: 'reciprocal_senses',
    opening: 'Beneath the Last Ice Vault, a service corridor reaches locks that register each visitor. An entry made a century ago is still open. Send a body to read what happened beyond those locks and choose what to carry back.',
    stages: [
      { name: 'The door that counts', scene: 'Your shape passes through the outer lock. The opening contracts behind it. Under glass beside the door, a strip of paper directs every visitor to return this way.', choices: [
        choice('brace', 'Brace the contracting door', 12, 30, 'Shelter lines hold the contracting doorway open for your body’s return.', { kit: 'shelter', flag: 'return_line' }),
        choice('thread', 'Thread a Farwalker through the service slit', 8, 45, 'From inside the service slit, your Farwalker reaches the latch. It will have the same narrow gap on the way back.', { form: 'scout', flag: 'service_path' }),
        choice('force', 'Force a passage through the lock', 6, 20, 'Your tissue forces the lock apart, at a cost of fifteen readiness points.', { injury: .15 }),
      ] },
      { name: 'Two contradictory winters', scene: 'The first room describes an orderly departure. In the next, a list preserves the names of people never called to leave. Someone deliberately set the clocks one day apart.', choices: [
        choice('compare', 'Compare both clocks through the listening kit', 15, 45, 'You recover the missing day. The evacuation and the people left out of it now appear together in the archive.', { kit: 'listening', flag: 'counter_record' }),
        choice('witness', 'Ask your consenting remote witness to hold the second account', 12, 40, 'Your daughter records her own reading alongside yours, including the points on which she disagrees.', { witness: true, flag: 'counter_record' }),
        choice('copy', 'Copy both rooms without settling the contradiction', 18, 65, 'You copy both accounts with their separate dates. The contradiction returns with you, unresolved.', { flag: 'paired_record' }),
      ] },
      { name: 'The open entry', scene: 'A caretaker remained at the desk; the open entry is hers. You receive no living answer from the chair. Her last instruction asks that later readers be allowed to dispute the register.', choices: [
        choice('preserve', 'Bring back the contested register', 18, 50, 'You preserve the verified register in the expedition account. It suggests an eye that asks permission, opening a research lead; the invention must still be paid for and completed.', { needs: ['counter_record'], lead: true }),
        choice('return_copy', 'Return with both unfinished accounts', 10, 35, 'You carry both incomplete accounts out and leave the archive closed behind you.', { lead: true }),
        choice('recover', 'Recover loose material from the empty vault', 20, 55, 'Recover 80 biomass from 100 local feedstock. This work uses the visit that could have preserved the physical archive reading.', { harvest: 100 }),
      ] },
    ] },
  { id: 'dormant_remnant', name: 'The remnant beneath the carrier', siteId: 'ridge', act: 3, knowledge: 'scar_memory', mystery: 'under_carrier', entry: 35, provision: 100, lead: 'reciprocal_senses',
    opening: 'The survey you funded detected a pulse beneath the listening ridge. Its long interval brings a sibling’s breath to mind. Following it requires a body in the passages below, close enough to test whether it can answer.',
    stages: [
      { name: 'A pulse that borrows your heart', scene: 'Each beat reaches you through the corridor just before you expect it. Your body stops. Three more beats sound deeper in the stone.', choices: [
        choice('filter', 'Separate the borrowed pulse', 10, 40, 'The filter separates the recorded echo from the heartbeat you are making now.', { kit: 'listening', flag: 'echo_map' }),
        choice('scout', 'Have the Farwalker triangulate the passage', 12, 45, 'Listening at three places locates the echo beneath a fallen chamber.', { form: 'scout', flag: 'echo_map' }),
        choice('follow', 'Follow each beat by touch', 20, 65, 'You map the slow passage by touch. The moving walls injure your body, costing ten readiness points.', { injury: .1, flag: 'echo_map' }),
      ] },
      { name: 'The shape of someone absent', scene: 'Neural seams line a hollow once enclosed by a large body. You follow them without finding sustained circulation. There is a shape here where someone lived.', choices: [
        choice('independent_read', 'Let the remote witness test a different greeting', 14, 50, 'Your daughter hears the same finite echo. Neither of you finds a third mind answering.', { witness: true, flag: 'unanswered' }),
        choice('listen', 'Wait through the full memory cycle', 18, 75, 'Even the break in the signal repeats precisely. You record a remnant; there is no living sibling to recruit.', { needs: ['echo_map'], flag: 'unanswered' }),
        choice('cut', 'Cut through the collapsing neural seam', 5, 20, 'One body in your group dies taking the shortcut. The trace can continue only with the survivors.', { casualty: 1, flag: 'damaged_trace' }),
      ] },
      { name: 'An answer you must choose', scene: 'You can preserve the remnant behind a boundary, copy its signal as a warning, or consume its material. The mind that once lived here cannot be brought back.', choices: [
        choice('boundary', 'Mark the unanswered signal and leave it intact', 16, 45, 'The distinction between an answering mind and an echo becomes a research lead. Reciprocal senses can now be invented through the usual paid work.', { needs: ['unanswered'], lead: true }),
        choice('warning', 'Bring back a bounded warning', 12, 40, 'You return with a recording labeled as a trace. It adds no mind, body or organ.', { lead: true }),
        choice('recover', 'Process the abandoned remains', 20, 60, 'Consume 120 local feedstock and return with 96 biomass. The account records that you ate the remnant.', { harvest: 120 }),
      ] },
    ] },
  { id: 'abandoned_nursery', name: 'The nursery that outlived its keeper', siteId: 'marsh', act: 2, knowledge: 'tidal_ecology', mystery: 'double_breath', entry: 24, provision: 90, lead: 'osmotic_memory',
    opening: 'Past the reeds you surveyed, the tide covers empty growing chambers. Valves open in turn, sending breath through rooms whose children have gone.',
    stages: [
      { name: 'The tide at shoulder height', scene: 'Every second tide fills the passage. You watch the valves close around empty chambers while others hold a way back toward the reeds.', choices: [
        choice('seal', 'Use the sealed shelter line', 10, 30, 'The seals you paid for keep the body dry along a marked return route.', { kit: 'shelter', flag: 'dry_route' }),
        choice('wait', 'Learn the two-tide passage', 18, 65, 'You learn when the passage drains and use that interval. The tide continues its cycle around you.', { flag: 'dry_route' }),
        choice('rush', 'Cross in the narrowing interval', 6, 25, 'Pressure injures the crossing body. It reaches the chambers fifteen readiness points weaker.', { injury: .15 }),
      ] },
      { name: 'Small beds, no sleepers', scene: 'Growth marks climb the chamber walls above discarded membranes. Their keeper enlarged these rooms for bodies that eventually left. You examine one warm patch and find bacteria exchanging material.', choices: [
        choice('listen', 'Read the empty growth cycles', 12, 40, 'The listening kit records the nursery’s old cycles. It finds no children to bring home.', { kit: 'listening', flag: 'growth_map' }),
        choice('witness', 'Ask your daughter which boundary she would keep', 12, 40, 'Your willing witness chooses to keep an exit open. She speaks for herself, leaving absent descendants uncommitted.', { witness: true, flag: 'growth_map' }),
        choice('trace', 'Trace each chamber physically', 16, 70, 'Your body measures the empty rooms and the outlets through which their occupants once departed.', { flag: 'growth_map' }),
      ] },
      { name: 'The last keeper’s work', scene: 'You can measure the pressure membrane where it lies. Taking it out would interrupt the old circulation. Your body has carrying room for its pattern, or for material to eat.', choices: [
        choice('copy', 'Carry the pressure map home', 14, 45, 'Bring the pressure-balanced pattern home as a research lead. A working lung still needs the existing discovery and paid construction.', { needs: ['growth_map'], lead: true }),
        choice('repair', 'Spend the remaining visit nursing your actual body', 24, 55, 'Use expedition supplies to restore up to twenty readiness points to your group. The nursery beds remain empty.', { heal: .2, lead: true }),
        choice('recover', 'Eat the abandoned membrane', 18, 50, 'Convert 80 local feedstock into 64 biomass, consuming that portion of the membrane permanently.', { harvest: 80 }),
      ] },
    ] },
  { id: 'ruined_habitat', name: 'The room that rehearsed a voyage', siteId: 'orbital', act: 4, knowledge: 'factory_rhythm', discovery: 'stellar_navigation', entry: 70, provision: 120, lead: 'reciprocal_senses',
    opening: 'On the Guiana launch coast, a ground-level rail leads to an abandoned test habitat. Crews once rehearsed long missions in its pressure chambers. You have found that terrestrial facility, without building a space elevator or an offworld colony.',
    stages: [
      { name: 'The test chamber’s missing floor', scene: 'The carriage halts at a damaged vacuum-test chamber. Its return cable holds, but a dangerous pressure difference remains across the exposed space.', choices: [
        choice('shelter', 'Cross on the sealed hauling line', 16, 40, 'Use the shelter kit to seal the crossing while leaving the return cable intact.', { kit: 'shelter', flag: 'return_line' }),
        choice('crawl', 'Send the Farwalker along the inspection rail', 20, 60, 'The Farwalker follows the inspection rail through the exposed stretch, losing ten readiness points.', { form: 'scout', injury: .1, flag: 'rail_route' }),
        choice('sacrifice', 'Anchor the gap with one body', 8, 25, 'Sacrifice one body to anchor the gap. If none survive, the group cannot proceed or return.', { casualty: 1, flag: 'return_line' }),
      ] },
      { name: 'The garden behind the door', scene: 'No one is tending the habitat garden. Its log records the residents’ orderly departure. After that entry, automatic messages continue calling them to breakfast.', choices: [
        choice('decode', 'Separate the automatic call from the departure log', 16, 45, 'The listening kit identifies a recorded invitation. Nobody living has consented to accompany you.', { kit: 'listening', flag: 'departure_log' }),
        choice('witness', 'Compare the call with your daughter’s independent answer', 16, 45, 'Your daughter varies her answer; the empty habitat repeats its call. The departed residents do not return.', { witness: true, flag: 'departure_log' }),
        choice('inventory', 'Inspect every room before believing the log', 24, 85, 'You inspect every room. Its former capacity provides no passengers for the return journey.', { flag: 'departure_log' }),
      ] },
      { name: 'A window that still faces home', scene: 'The return carriage waits on its ground-level rail. You can use it to carry a record, tend your visiting body or haul a limited load. Workers at the launch facility still govern their own work.', choices: [
        choice('record', 'Return with the departure record', 20, 55, 'Bring home evidence that an invitation can persist without anyone consenting. Research and payment for reciprocal senses remain separate work.', { needs: ['departure_log'], lead: true }),
        choice('repair', 'Use the service cradle to repair your visiting body', 30, 65, 'Spend thirty supplies to restore up to twenty-five readiness points to this group. Carry the departure record home with it.', { heal: .25, lead: true }),
        choice('recover', 'Recover material only after lawful evacuation', 26, 75, 'Only if this exact region is uninhabited and legally consumable, convert 160 local feedstock into 128 biomass. Finding an empty room does not permit consuming a gateway where people still live.', { harvest: 160 }),
      ] },
    ] },
]);
