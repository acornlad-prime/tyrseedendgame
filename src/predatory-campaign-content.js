/** Fictional strategic and interior-life choices. Population stays in native owners. */
export const PREDATORY_CAMPAIGN_RULES = Object.freeze({ campaignLimit: 64, communityLimit: 256, bindingLimit: 64, historyLimit: 24, reviewSeconds: 30, escapeWait: 120, escapeAttempts: 3 });
export const PREDATORY_CAMPAIGN_STAGES = Object.freeze({
  unreceived: { name: 'Current stage not received', text: "Your earlier commitments remain on record. Observe this place again before making plans from its present conditions." },
  isolation: { name: 'Cut an approach', text: "Send the paid formations to the junction itself. A successful cut closes that connection while leaving the other roads usable." },
  defenses: { name: 'Overcome local defenses', text: "The approach is cut. Whether the community falls now depends on the defenders who survive, the supplies paid for and an occupation that reaches the ground." },
  assault: { name: 'Fight for control', text: "The bodies you committed still have to fight and survive. Capture is recorded only after the actual battle." },
  decision: { name: 'Choose what survives', text: "Choose what happens to the subject community: maintain its services and production, feed on an explicitly reviewed number of people, or support a limited living population inside your body." },
  administering: { name: 'Fund a lasting subject', text: "First complete the local service terms and put a supplied tribute administration in place. Until then, no tribute is due." },
  tributary: { name: 'A living tributary', text: "The surviving community owes a limited quota from its own treasury. Income can fall if services fail, resistance grows or industry is ruined." },
  processing: { name: 'Keep the commitment supplied', text: "Complete the paid anatomy and local work. Until that recorded outcome finishes, reserved residents are still alive." },
  interior: { name: 'Life within the conqueror', text: "Residents inside the body retain their origins and needs. You must continue supporting them and honor obligations for release and physical departure." },
  aftermath: { name: 'The cost remains', text: "The original accounts retain the consumption and the productive work lost with it. Those who died can pay no later tribute." },
  interrupted: { name: 'The campaign is interrupted', text: "The supporting cut, occupation or supplied operation has lapsed. The campaign cannot proceed, but its earlier spending and the people still present remain accounted for." },
});
export const PREDATORY_INTERIOR_VOICES = Object.freeze({
  cities: { identity: "Residents continue to belong to their council and carry its public-service traditions with them.", demand: "End compulsory custody and keep a usable route back to a civic home." },
  combine: { identity: "Residents still identify with their former civic institution, work crews and knowledge of maintenance.", demand: "Let the community choose where to live and what work to undertake. Supplying support gives no right to impose a labor contract." },
  renewal: { identity: "Stewardship traditions and allegiance to the former community remain part of the residents' lives.", demand: "Keep support reliable and allow the community to leave physically for independent ground." },
  directorate: { identity: "Residents preserve their refuge community and its authority over its own records.", demand: "Release compulsory custody, allow private contact and provide refuge under independent government." },
  unknown: { identity: "These residents are the people already named in the records. Incorporation alone establishes no change in their prior identities.", demand: "Maintain life support, leave work voluntary and provide a route by which people can actually leave." },
});
