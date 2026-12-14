/** Occupation is a continuing cost of control, never another treasury or census. */
export const COEXISTENCE_OCCUPATION_RULES = Object.freeze({
  siteLimit: 96, bindingLimit: 80, historyLimit: 64, inspectionLimit: 16,
  administrationBiomass: .04, administrationEnergy: .5,
  neglectThreshold: 60, neglectLimit: 120, stableSeconds: 90,
  unprotectedIndustry: .78, administeredIndustry: .9, protectedIndustry: 1,
  neglectedIndustry: .6, feedingFraction: .1, feedingCycle: 420,
});
export const COEXISTENCE_OCCUPATION_TERMS = Object.freeze({
  protect: {service:'generous',extraction:15,autonomy:'local'},
  administer: {service:'steady',extraction:65,autonomy:'command'},
  negotiate: {service:'generous',extraction:15,autonomy:'independent'},
});
export const COEXISTENCE_OCCUPATION_SCENES = Object.freeze({
  registers: {title:'The second conquest',text:"You hold the streets, but the water roster and the mill keys have yet to pass through your office. Human clerks know the households behind the ration lists. Before carrying your orders, they ask what protection and supplies you will provide."},
  concealed: {title:'Two sets of books',text:"The return contains no disputed totals. Cancelled shifts and unpaid deliveries lie behind those figures, along with services the occupation may have failed to supply. A funded administrative inspection can establish what the quiet office has left out."},
  shortage: {title:'The empty-bin inspection',text:"The inspection sets the quota beside working industrial capacity and the services you have supplied. Inspectors list the households and shelves left short. You can forgive the recorded arrears, lower the demand, or pay to enforce collection from what is left. None of those entries adds food to the shelves."},
  sound: {title:'A return that can be checked',text:"The inspection is complete. For this date, its accounts show services supplied and the quota met. The office will still need to check both against conditions in the next feeding cycle."},
  collaborators: {title:'The clerk at the guarded door',text:"Clerks will carry your orders while services and a supplied local garrison protect them. Keeping that arrangement requires daily spending. They have agreed to help their neighbors survive under occupation, without consenting to your rule."},
  protectionLost: {title:'No one opens the office',text:"The clerks no longer have the protection promised to them. They stop carrying orders through the district. Industry loses work while the missing services, local provision or supplied garrison remain unrestored."},
  stable: {title:'The timetable still runs',text:"Pumps keep running and shifts arrive under the maintained command administration. Most of their production goes to you. The continuing payments have made occupation more reliable for those subject to it, without giving them a choice about that rule."},
  sparing: {title:'A quota written in people',text:"The separately reviewed feeding batch is small enough to leave most producers alive. Even so, the next return has fewer contributors, and those taken will not return. Another feeding requires another explicit decision and restraint if production is to continue."},
  ruin: {title:'The mill without a shift',text:"The larger batch delivers food now. Its victims include people who worked the surviving industry; their places in its future production are lost. The district cannot supply that meal a second time."},
  pressure: {title:'Selling the next harvest',text:"The quota asks for more than the district can sustainably produce. To show it paid, administrators can empty civic reserves and consume industrial capacity. Leaving arrears records the shortage; enforcing them takes still more from the damaged productive base."},
  incorporation: {title:'The office moves inside',text:"The processed residents are alive in supported chambers and still require upkeep. Records retain the civic identities they brought with them. Holding them gives you neither consent nor an assignment of their labor."},
  reconcile: {title:'Returning the keys',text:"Paid reconciliation has restored civic authority. The independent institution can consider a production share, refuse it or put forward other terms. Work still depends on its signature, compensation and the supplies needed to carry it out."},
  negotiated: {title:'A smaller claim, an civic signature',text:"The institution signed these particular terms, and the paid work has finished. It keeps the agreed production and its right to refuse. Your negotiated share carries no occupying quota and no right to feed on the people who produced it."},
  consumed: {title:'There is no next return',text:"The finite ground has been consumed. The final accounts list the material processed and the deaths among the residents who remained. With the industry gone, no further living tribute can come from this place."},
});
export const COEXISTENCE_OCCUPATION_LABELS = Object.freeze({
 inspect:'Inspect the occupied administration',protect:'Protect the collaborating administration',administer:'Impose a stable high-extraction administration',quota:'Set a restrained tribute quota',relief:'Forgive the recorded arrears',enforce:'Collect the actual arrears by force','end-quota':'End future occupied quotas','breach-quota':'Break the quota survival promise',
 'feed-sparing':'Feed on a limited batch; leave most industry alive','feed-ruin':'Take a larger feeding batch',incorporate:'Support a living community in compulsory custody',consume:'Consume the finite district',reconcile:'Pay to restore independent civic authority',negotiate:'Propose a negotiated production share',accept:'Accept the exact civic counteroffer',
});
