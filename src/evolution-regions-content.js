/** Authored, bounded ecological and infrastructure dependencies. Every hop is
 * an existing transport link, not necessarily an adjoining watershed. Transoceanic
 * consequences travel through named trade/maintenance systems, never magic runoff.
 * These definitions contain no population, stock, or alternate bank. */
const response = (id, siteId, name, cost, duration, energy, upkeep, service, space, mitigation, description) => ({ id, siteId, name, cost, duration, energy, attention: 1, upkeep, service, space, mitigation, description });
export const EVOLUTION_REGIONS = Object.freeze([
  {
    id: 'glasswater_watershed', act: 2, name: 'The station water-maintenance burden', linkKind: 'utility mutual aid', sourceId: 'marsh', stripScale: 600, careKind: 'water',
    path: ['marsh', 'reservoir', 'city'], delays: [24, 36], attenuation: [1, .7],
    description: 'Coastal microbial damage at Fildes calls shared treatment equipment and maintenance crews away from station meltwater work. The research hub must then cover backup service. The burden travels through the utility’s allocations; coastal brine does not enter drinking water.',
    sourceRepair: 'Reduce shared maintenance demand by sustaining a native-water refuge on the Fildes coast or repairing recorded ecological damage there. This can free equipment for other work, but stripped microbial habitat remains lost.',
    damaged: ['equipment and power have been reassigned from the meltwater basin to the damaged coast, leaving less for the basin’s own pumps and restoration.', 'After the station allocation falls short, Frei–Escudero must cover backup water. Workshops wait for a dependable service shift.'],
    recovered: ['The coast needs less emergency maintenance. Equipment and operating power can serve the meltwater basin again.', 'With the meltwater basin recovering, the utility agreement can provide Frei–Escudero a steadier backup-service schedule.'],
    effects: [{ supply: -1.5, regenMultiplier: -.4, industryMultiplier: -.1 }, { supply: -1, regenMultiplier: -.2, industryMultiplier: -.25 }],
    responses: [
      response('northwater_silt_screens', 'reservoir', 'Protect the meltwater basin’s treatment reserve', 80, 65, 1.5, .035, 1, 5, .75, 'Set aside treatment capacity to absorb 75% of the shared-service burden here. After the next allocation cycle, Frei–Escudero gets a steadier backup schedule.'),
      response('orison_backup_filters', 'city', 'Give Frei–Escudero its own filters', 120, 85, 2, .045, 1.5, 6, .9, 'Independent filters absorb 90% of the utility-chain effect in Frei–Escudero. They leave the meltwater basin’s own shortfall unresolved.'),
    ],
  },
  {
    id: 'quarry_cooling_line', act: 2, name: 'The heat after the last meal', linkKind: 'cold-chain freight', sourceId: 'quarry', stripScale: 600, careKind: 'cooling',
    path: ['quarry', 'city', 'coast'], delays: [30, 45], attenuation: [1, .6],
    description: 'Station work shares a cooling loop with the retired Fildes sampling installation. Losing it disrupts the research hub, then the scientific cold-chain contracts serving Magellan ports. Cargo must cross the Drake Passage on supplied vessels; there is no pipe across it.',
    sourceRepair: 'Keep cooling anatomy maintained or preserve the quarry’s cooling gallery to reduce part of the loss. Regrowth cannot reconstruct digested machines or replenish the mineral deposit.',
    damaged: ['Return pipes are warm beneath silent workshop floors. Station work now bears the loss of scientific cooling.', 'Cooling interruptions follow freight to the coast. Port workshops lose shifts they could otherwise use.'],
    recovered: ['Return flow becomes steadier at the workshops. Their account still records the lost quarry machinery.', 'Through Frei–Escudero, the cold chain steadies enough for coastal crews to plan their work again.'],
    effects: [{ supply: -2, industryMultiplier: -.22 }, { supply: -.7, industryMultiplier: -.18 }],
    responses: [
      response('orison_cooling_bypass', 'city', 'Build a station-owned cooling bypass', 135, 95, 2, .055, 1.5, 7, .7, 'Reduce the cooling failure by 70% in Frei–Escudero, passing more reliable working cycles to the coast. The station retains its machines.'),
      response('coastal_cold_rooms', 'coast', 'Buffer the coastal cold rooms', 170, 110, 2.5, .065, 2, 8, .9, 'Reduce the coastal cooling failure by 90%. The bypass leaves Frei–Escudero’s workshop needs to be addressed separately.'),
    ],
  },
  {
    id: 'rainwood_runoff', act: 3, name: 'The forest loss enters the food trade', linkKind: 'agricultural trade and restoration supply', sourceId: 'forest', stripScale: 4000, careKind: 'water',
    path: ['forest', 'granary', 'floodplain'], delays: [40, 50], attenuation: [1, .65],
    description: 'Damage in the represented Congo Basin districts interrupts food and restoration supplies. Replacement contracts draw labor and inputs from Indian farms, leaving their Dutch distribution and restoration partners short in turn. These fictional links are trade agreements across separate regions, not a shared watershed.',
    sourceRepair: 'Repair ecological damage in the Congo districts or maintain restoration and protected canopy there. Lower emergency demand can release contracted capacity elsewhere. New growth still cannot replace stripped old-growth forest.',
    damaged: ['Indian cooperatives send labor and nursery supplies to emergency contracts. Their own agricultural and restoration work has fewer resources.', 'Delayed supplies and replacement costs reach Dutch crews. Gardens, restoration and maintained defenses receive a smaller share of resources.'],
    recovered: ['Fewer replacement orders arrive. Indian cooperatives can put labor and inputs back into local soil and farm work.', 'As replacement trade steadies, Dutch restoration and defense work regains resources. The forest damage in Congo remains recorded.'],
    effects: [{ regenMultiplier: -.45, industryMultiplier: -.28 }, { regenMultiplier: -.35, industryMultiplier: -.12, defense: -1.5 }],
    responses: [
      response('granary_settling_channels', 'granary', 'Fund an Indian farm-supply buffer', 185, 130, 2.5, .075, 2, 10, .75, 'Maintain a local reserve of inputs and nursery stock to absorb 75% of emergency-contract pressure before it reaches Dutch partners. The farms remain under their councils.'),
      response('lowwater_overflow_gardens', 'floodplain', 'Give Dutch restoration its own reserve', 210, 145, 2.5, .07, 2, 12, .9, 'Reserve local restoration capacity to contain 90% of the trade shock in Rhine–Meuse districts. Indian cooperatives do not recover their diverted resources through this measure.'),
    ],
  },
  {
    id: 'island_storm_shelter', act: 4, name: 'The island loss reaches the supply ledger', linkKind: 'flood-defense equipment supply', sourceId: 'archipelago', stripScale: 600, careKind: 'water',
    path: ['archipelago', 'coast', 'floodplain'], delays: [45, 55], attenuation: [1, .6],
    description: 'The evacuated Indonesian utility parcels serve a fictional coastal-equipment shipping and maintenance contract. Damage delays deliveries to Magellan ports, whose Dutch procurement partners must divert spares and crews. These shortages travel through contracts; the islands offer no physical shelter from storms in Patagonia or the North Sea.',
    sourceRepair: 'Keep the former pilots’ refuge or a native-water habitat operating on the Indonesian parcels. Shelter and healthy tidal margins support contracted shipping work without bringing departed residents back.',
    damaged: ['Equipment fails to arrive at Magellan ports on contract. Crews draw on reserve plant and staff to keep streets and working defenses protected.', 'After the port disruption, Rhine–Meuse crews wait for parts. Flood-defense maintenance and restoration have less capacity to work.'],
    recovered: ['Contracted deliveries reach Magellan ports again, freeing maintenance capacity. Local weather remains unchanged.', 'With the ports recovering, parts reach Dutch maintenance and restoration crews again.'],
    effects: [{ supply: -1, defense: -4, industryMultiplier: -.24, regenMultiplier: -.1 }, { defense: -2, industryMultiplier: -.1, regenMultiplier: -.15 }],
    responses: [
      response('coastal_surge_mesh', 'coast', 'Equip a Magellan spare-parts reserve', 225, 150, 3, .09, 2.5, 14, .7, 'Hold independent port spares to contain 70% of the equipment disruption. Dutch partners receive steadier maintenance deliveries after the next freight cycle.'),
      response('lowwater_salt_gates', 'floodplain', 'Give the delta independent repair stores', 240, 160, 3, .085, 2, 12, .9, 'Local stores contain 90% of the delayed-equipment effect in the Dutch districts. Maintenance shortages at Magellan ports persist.'),
    ],
  },
]);
export const EVOLUTION_REGION_JOB_LIMIT = 64;
export const EVOLUTION_REGION_HISTORY_LIMIT = 120;
