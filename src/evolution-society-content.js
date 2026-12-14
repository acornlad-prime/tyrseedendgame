/** Named households are portraits of people already in a located census.
 * Both generations are adults at first contact. Game seconds never age them. */
export const SOCIETY_REVIEW_SECONDS = 30;
export const SOCIETY_FAMILIES = Object.freeze([
  { id: 'water-house', organizationId: 'assembly', civicId: 'cities', elder: 'Rhea Sen', younger: 'Miri Sen', relation: 'mother and adult daughter', work: 'water maintenance', keepsake: 'a blue cup with a repaired handle', project: 'civic_utilities',
    opening: 'Rhea checks the night valves. Miri brings supper in a blue cup whose handle has been repaired twice. They disagree about which repair was better. They have shared this home for years.',
    past: 'Rhea recalls teaching Miri to hear a failing valve years ago, when Miri was young. Her hands were steadier in those days. Miri now knows the sound better than she does.',
    trouble: 'Miri arrives at the water room with another tool bag and no supper. Rhea says the extra shift is temporary. Her daughter sets the bag down and asks when it will end.',
    recovery: 'With the service supplied, both women finish their shifts. The blue cup stays in the kitchen. Miri has brought home the old leak list too, including the faults people had asked her to stop mentioning.',
    handover: 'Rhea gives Miri the night-valve book and keeps a daytime inspection round. She calls it retirement from the hardest shift. Miri changes the first page. Rhea makes herself leave it changed.' },
  { id: 'shift-house', organizationId: 'shifts', civicId: 'combine', elder: 'Oren Pell', younger: 'Dara Pell', relation: 'father and adult son', work: 'factory maintenance', keepsake: 'a dented lunch tin', project: 'alternative_factory',
    opening: 'Oren and Dara arrive between shifts, sharing a dented lunch tin. Oren maintained these lines before his son joined the trade. Dara would like the tin washed; Oren says a tool needs a little history.',
    past: 'Oren describes the first line he worked on, long before you had roots here. Dara knows most of the story, but waits for the part his father always leaves out.',
    trouble: 'Dara has worked the unsafe shift as well as his own. The lunch tin returns unopened. Oren wants to stay with the crew; his son asks him to consider stopping the line so they can all leave.',
    recovery: 'Dara lays the production report and the power report beside the roster. Oren studies them in turn. Then he agrees that the crew can go home.',
    handover: 'Oren steps off the rotating night crew. Dara takes the maintenance roster, with a right to stop the line that a family name cannot replace. Oren keeps teaching apprentices who were already on the payroll.' },
  { id: 'garden-house', organizationId: 'commons', civicId: 'renewal', elder: 'Nara Vale', younger: 'Kes Vale', relation: 'aunt and adult niece', work: 'channel and seed care', keepsake: 'a seed ledger with muddy corners', project: 'ecology_restoration',
    opening: 'Nara and Kes argue over the muddy corners of a seed ledger. Nara calls them evidence of work. Kes calls them evidence that somebody needs a table. Their garden beds follow the channels beyond the house.',
    past: 'Nara remembers tending these channels before Kes was grown. Kes remembers a different garden from those same years.',
    trouble: 'Where the ground has failed, Kes leaves an empty square in the ledger. Nara asks for room to enter a recovery. Her niece leaves the space blank until there is a harvest to record.',
    recovery: 'Nara and Kes can tend living ground here again. Beside it they open the ledger to the empty square and decide to retain the entry for the next steward.',
    handover: 'Nara gives Kes the channel keys and keeps the seed-room bench. Kes takes over work she has already learned. Nara still knows where every spare key is kept, and makes Kes ask.' },
  { id: 'refuge-house', organizationId: 'custodians', civicId: 'directorate', elder: 'Em Ro', younger: 'Jori Ro', relation: 'parent and adult child', work: 'refuge doors and archives', keepsake: 'a brass key with a paper tag', project: 'protected_refuge',
    opening: 'Em labels every key twice. Jori checks every door before trusting the label. Their household has lived in this refuge for years. Their disagreement has kept more than one door useful.',
    past: 'Em tells Jori about an earlier refuge alarm, years before this meeting. Jori remembers being small enough to hide beneath the archive desk.',
    trouble: 'The door will not close reliably, so Jori sleeps beside it. Em brings the archive box out to join them. Jori points from the refuge label to the faulty door. Em writes a new tag for the box: work still needed.',
    recovery: 'Jori checks the repaired door, then the power and shelter readings. Em takes the archive box inside again. They leave its warning tag with the old account of the failure.',
    handover: 'Em gives Jori the archive keys and takes a shorter inspection round. Jori keeps the warning tag. With the shelter repaired, Em can finally trust someone else with the last round.' },
]);
export const SOCIETY_PROJECTS = Object.freeze([
  { id: 'shelters', name: 'Two doors that can close', organId: 'shell', description: 'Each neighbor funds an armored mantle at her own home. She retains that shelter, pays its upkeep and can refuse the project.' },
  { id: 'gardens', name: 'A garden on each side', organId: 'feeder', description: 'Each neighbor funds feeding tendrils on her own ground. Cultivating owners can plan renewable feeding together while retaining separate reserves and holdings.' },
  { id: 'archives', name: 'Two copies of the story', organId: 'cortex', description: 'Each neighbor funds a nerve chamber within her own body. Their archives stay separate, including where their memories disagree.' },
]);
export const SOCIETY_TIME_NOTE = 'Both generations are adults when you meet them. Their stories recall earlier years; a handover follows changes in their work, rather than the passage of decades.';
