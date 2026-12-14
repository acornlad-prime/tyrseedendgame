/** Public works join existing people and civic institutions; they never spawn a city. */
export const COEXISTENCE_CITY_RULES = Object.freeze({ version: 1, cities: 48, history: 192, promises: 3, obstructions: 16, reserve: 80, repairCost: 90, repairDuration: 120, breachCost: 30, withdrawalCost: 35, withdrawalDuration: 60 });
export const COEXISTENCE_CITY_LEVELS = Object.freeze({
  outside: Object.freeze({ name: 'A city beside the body', cost: 90, duration: 60, upkeep: .035, supply: 1.5,
    description: "Heat and water reach the existing streets through an exchange at your outer edge. Shared pipes need visiting maintenance crews, while each house keeps its own walls.",
    scene: "Workers rinse the pavement after the exchange closes. Warm water runs toward the drain; farther off, the last tram takes people to homes beyond your skin. The council inspector leaves with the meter book under one arm." }),
  embedded: Object.freeze({ name: 'Streets within living shelter', cost: 160, duration: 120, upkeep: .075, supply: 3,
    description: "Public galleries pass through your living shelter, carrying warmth, water and freight. Insulation separates them from the tissue. Homes and meters remain private, with a public route leading out.",
    scene: "Through the vault, rain is a soft, continuous sound. A baker puts trays beside the warm conduit. The maintenance crew waits at the painted line until it can enter; on the other side, residents are using their nursery." }),
  deep: Object.freeze({ name: 'A deeply joined civic district', cost: 260, duration: 180, upkeep: .13, supply: 5,
    description: "In the deep galleries, civic utilities work alongside your body's pressure, heat and transport systems. More can pass through them, but residents also depend more heavily on each payment arriving and each exit staying open.",
    scene: "Your pulse travels along the rail to the night shift. In their control room, workers adjust the public valves. They can hear the independent alarm from there and see the lit exit past the sealed door to their homes." }),
});
export const COEXISTENCE_CITY_PROMISES = Object.freeze({
  homes: Object.freeze({ name: 'Keep their homes their own', cost: 24,
    description: "Protect homes against forced entry, feeding and compulsory incorporation. The protection applies throughout this inhabited footprint, including after your plans change." }),
  habitat: Object.freeze({ name: 'Preserve the native ground', cost: 32,
    description: "Protect the habitat that remains and keep harvest within its bounds. Ordering stripping, conversion or destructive feeding will breach the promise, with witnesses to the breach." }),
  withdrawal: Object.freeze({ name: 'Leave a working way out', cost: 40,
    description: "Continue supplying the district and keeping its named exit open until the paid civic replacement is running independently. Ending your promise leaves residents in place, with their own commitments still to resolve." }),
});
export const COEXISTENCE_CITY_ALTERNATIVES = Object.freeze({ cities: 'civic_utilities', directorate: 'protected_refuge', combine: 'alternative_factory', renewal: 'independent_habitat' });
export const COEXISTENCE_CITY_SCENES = Object.freeze({
  proposal: Object.freeze({ title: 'A meter they can read', text: "The council spreads a street plan where you can read it. Members mark the threshold they want protected and the exit that must stay open. Beside the proposed works they write who will have authority to inspect them." }),
  building: Object.freeze({ title: 'Work behind the barrier', text: "Conduit sections arrive from the paid stores. Crews join them behind the barrier while the service meters remain still. The district must wait for the work to finish and for its continuing supply to be maintained." }),
  independence: Object.freeze({ title: 'The switch in their hands', text: "A council engineer holds the corners of a plan flat: a plant the residents could run themselves. You can contribute to it or let their treasury meet the cost. You could also send your own forces against the work, unless you have promised a safe withdrawal." }),
  autonomous: Object.freeze({ title: 'The first independent night', text: "Operators paid by the council test the district's own plant. Essential services can now continue while you dismantle your interface. The council keeps the earlier records too, including the period of dependence." }),
  interrupted: Object.freeze({ title: 'A dark public gallery', text: "The caretaker finds the meters stopped. She closes the service gate, then opens the passage to the outside. People still live along these streets, although the additional supply has ceased." }),
  breach: Object.freeze({ title: 'The public copy', text: "The council dates its copy of the broken undertaking and keeps it with the other records. Some crews no longer report for their factory shifts. Repair will need paid material and a sustained period of work; the dated account will remain afterward." }),
  repairing: Object.freeze({ title: 'An inspection every shift', text: "Your paid reserve supplies replacement valves. On every shift, residents test the boundary. Its restriction is already back in force, but the full supported repair period must pass before ordinary cooperation resumes." }),
  withdrawn: Object.freeze({ title: 'Lights after departure', text: "The interface is gone. Residents continue using their independent plant, with the same institutions responsible for their agreements. Passing the empty service gate no longer requires attending to your body." }),
});
