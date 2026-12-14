/** Political mandates are local delegations in the fictional 2040 setting.
 * Their clocks describe work and meetings, never generations or election years. */
export const CONTESTED_POLITICS_RULES = Object.freeze({ version: 1, initiatives: 64, offices: 64, events: 128, revisions: 12, history: 160, decisionInterval: 30, demonstrationSeconds: 30, reviewCost: 12, appointmentCost: 24 });
export const CONTESTED_DOCTRINES = Object.freeze({
  evacuation: Object.freeze({ name: 'Evacuation and refuge', deployment: 'evacuate', description: 'Send inspectors to the threatened district, keep an independent refuge running, then pay for a neighboring civilian convoy.', consequence: 'Move available residents to a neighboring home that consents to receive them. The number who can leave depends on safe roads and the destination’s shelter and space.' }),
  dispersion: Object.freeze({ name: 'Dispersed public services', deployment: 'evacuate', description: 'Build and test independent public services in a separate neighboring district before moving households there.', consequence: 'Fund the receiving district’s own service asset before paying for a convoy. Available households can then move there, with two homes supplied independently.' }),
  containment: Object.freeze({ name: 'Accountable containment', deployment: 'protect', description: 'Investigate the local threat and keep an independent refuge working before committing supplied formations to defend it.', consequence: 'Give this refuge military priority over outward operations. Its troops and provisions still cost treasury funds, and the formations must travel to their posts.' }),
  independent: Object.freeze({ name: 'Independent infrastructure', deployment: null, description: 'Investigate dependence, build a council-owned asset, and keep it operating through an inspected trial.', consequence: 'Put pumps, power or shelter under council control. The council pays to build and maintain them; workers retain the right to refuse unsafe service.' }),
  'joint-rescue': Object.freeze({ name: 'Joint rescue', deployment: 'evacuate', description: 'Keep independent civic services running and earn an inspected local safeguard before funding rescue crews and safe refuge.', consequence: 'Threatened communities may fund departures to safety, while peaceful partners can supply rescue teams. Each keeps its own reserve and can refuse another commitment.' }),
});
export const CONTESTED_LEADERS = Object.freeze({
  cities: ['Leila Aran', 'Ravi Deren', 'Nora Imani', 'Marta Sol'],
  directorate: ['Irena Vale', 'Tomas Ahn', 'Sara Neri', 'Emil Ro'],
  combine: ['Mika Voss', 'Anika Rehn', 'Jonas Marin', 'Dara Lin'],
  renewal: ['Ada Mbele', 'Tala Rios', 'Noor Sane', 'Luis Okoro'],
});
export const CONTESTED_REVIEWS = Object.freeze({
  election: { name: 'A special local election', mandate: 'public-safety', text: 'The clerk opens the sealed votes beside the incident report. As the newly elected delegate sits down, the public contracts and the list of the dead remain within reach on the desk.' },
  confidence: { name: 'A confidence hearing', mandate: 'independent-services', text: 'After the council withdraws its confidence, the liaison passes the keys to a successor. The first question concerns the pumps: which will still work tomorrow?' },
  coalition: { name: 'A coalition mandate', mandate: 'shared-rescue', text: 'At one table, two delegations lay out separately funded rescue plans. They select a convenor but keep their own accounts, and either delegation may refuse a further undertaking.' },
  emergency: { name: 'An emergency delegation', mandate: 'immediate-protection', text: 'Crews wait at the doors while the emergency assembly chooses its crisis delegate. The outgoing representative puts the signed service commitments on top of the duty roster and hands both over.' },
  appointment: { name: 'A replacement under occupation', mandate: 'protection-before-tribute', text: 'Guards remain at the door as the garrison installs another official. Households that remember the last appointment stop answering summonses. The new official asks you to provide protection before collecting tribute.' },
});
