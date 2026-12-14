/** Policies operate on existing people, treasuries and regional networks. */
export const CIVILIZATION_RULES = Object.freeze({version:1,cycleSeconds:30,historyLimit:96,agreementLimit:256,responseLimit:256,supportLimit:64,migrationReceiptLimit:4096});
export const CIVILIZATION_AGREEMENTS = Object.freeze({
  service: Object.freeze({name:'Independent service compact',cost:80,duration:120,description:"Continue supplying the region under its own government, with inspection and withdrawal rights intact."}),
  conversion: Object.freeze({name:'Voluntary integration charter',cost:180,duration:180,description:"Offer consenting communities an inspected charter. Residents stay outside incorporation unless they separately enter it."}),
  evacuation: Object.freeze({name:'Voluntary departure programme',cost:120,duration:120,description:"Reserve a limited consenting cohort for transport to a destination that retains independent receiving rights."}),
});
export const CIVILIZATION_BLOCS = Object.freeze({
  containment:{name:'Containment coalition',purpose:"Defend independent services against coercive expansion."},
  coexistence:{name:'Conditional coexistence pact',purpose:'Preserve inspection, withdrawal and reciprocal services.'},
  dependence:{name:'Shared service network',purpose:"Keep essential alien services running under continuing local government."},
  evacuation:{name:'Departure alliance',purpose:"Support corridors for consenting travelers and keep their receiving settlements viable."},
});
