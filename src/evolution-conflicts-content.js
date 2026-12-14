/** These are limited claims on existing people, places and commitments. */
export const CONFLICT_OBJECTIVES = Object.freeze({
  water: {
    name: 'The right to working water',
    demand: 'Restore the paid water service Saint Orison contracted for. The city retains its residents and its government.',
    warning: 'Paying compensation is only part of the remedy. The named source must also supply thirty uninterrupted seconds of working service.',
    success: 'The council records restored water service and the agreed payment, retaining its civic authority.',
  },
  evacuation: {
    name: 'A door people can leave through',
    demand: 'The Free Cities requests a funded convoy to a neighboring home for willing residents endangered by fighting or failed shelter.',
    warning: 'Count only arrivals through the named, consenting route. People disappearing from the source population do not establish a rescue.',
    success: 'Recorded convoy arrivals satisfy this particular claim. People who remained, their government and unresolved dangers are still here.',
  },
  nursery: {
    name: 'Keep this nursery alive',
    demand: 'Defend the funded nursery in this particular body. You need not defeat every rival elsewhere to meet this objective.',
    warning: 'The force is still approaching. Supply defenders or pay for a local pause agreed with its commander.',
    success: 'The named attack is over and the nursery survives. Military and body records retain the losses suffered before it ended.',
  },
  passage: {
    name: 'A passage without annexation',
    demand: 'Ask the autonomous daughter for a paid transit compact covering the waiting body. She can refuse.',
    warning: 'A compact requires enough trust for her agreement. Payment leaves her stores, residents, anatomy and decisions in her hands.',
    success: 'The named body has arrived under the agreed compact. The daughter still commands the route independently.',
  },
  restitution: {
    name: 'The occupied community’s claim',
    demand: 'Restore the displaced civic government and pay the standard 100 biomass for reconciliation.',
    warning: 'Restore government separately from repairing its works. Recorded damage requires paid reconstruction as well as an end to occupation.',
    success: 'Paid reconciliation restored the original civic authority, with reconstruction completed wherever recorded damage required it. Earlier losses remain on record.',
  },
});
export const CONFLICT_PROOF_SECONDS = 30;
export const CONFLICT_TRUCE_SECONDS = 180;
