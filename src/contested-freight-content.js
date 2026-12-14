/** Coarse fictional cargo and industrial work. All material stays in native ledgers. */
export const CONTESTED_FREIGHT_RULES = Object.freeze({version:2,grantLimit:128,limit:24,history:80,setup:12,reroute:4,resume:6,defaultSeconds:90,sourceBuffer:10,civicFloor:160,localFloor:80,maxBuffer:120,inspectionCapacity:.85,toll:.08});
export const CONTESTED_FREIGHT_PASSAGES = Object.freeze([
 {id:'inspected',name:'Open inspection',description:'Reserve 15% of the connection for independent load inspection. Inspected passage charges no toll.'},
 {id:'levy',name:'Paid passage',description:'Use the full connection rate. For every kilogram delivered, pay the destination authority 0.08 kg from your source body. Your existing tribute or civic access must allow this passage.'},
 {id:'closed',name:'Close commercial passage',description:'Stop these commercial loads. Residents keep their protected exits; evacuation convoys retain their passage.'},
]);
export const CONTESTED_FREIGHT_PRODUCTS = Object.freeze([
 {id:'water',name:'Water-service workshop',description:'Local utility crews buy filtering and pumping support for their community.',energy:1,upkeep:.025,fee:.055,compatibleGain:.09,dependentGain:.19},
 {id:'materials',name:'Compatible materials workshop',description:'Industrial crews buy shaping and repair work to keep their workshops running.',energy:1.5,upkeep:.04,fee:.075,compatibleGain:.12,dependentGain:.24},
]);
export const CONTESTED_FREIGHT_STANDARDS = Object.freeze([
 {id:'compatible',name:'Human-compatible tools',cost:48,duration:40,displacement:.025,description:'Equip crews with interchangeable human tools, so they can leave the contract without needing replacement alien equipment.'},
 {id:'dependent',name:'Alien-dependent production',cost:30,duration:30,displacement:.09,description:'Produce more by replacing a larger share of existing work. If service fails, that dependent share stops until you pay for conversion or maintain an independent replacement.'},
]);
export const CONTESTED_FREIGHT_ALTERNATIVES = Object.freeze({cities:'civic_utilities',combine:'alternative_factory',renewal:'independent_habitat',directorate:'protected_refuge'});
export const CONTESTED_FREIGHT_SCENES = Object.freeze({
 first:'The receiving crew asks what you can deliver when your own body is short of food. Before a price is settled, they check the destination and the connections you would reserve. Other traffic already uses those narrow routes.',
 working:'The clerk weighs the arrived cargo and enters it in the store account. For the next load, the source must still provide material, the route must remain open and the receiving store must have room.',
 shortage:'Two communities have entered their shortages beside one connection on the dispatch board. Need-first sends capacity toward the deeper shortage; oldest-first honors the earlier undertaking. Both orders work with the same vehicles.',
 held:'Behind lowered shutters, the receiving store draws on its previous deliveries. The held route brings nothing in. Repair the fault, find another physical path or let the default enter the account.',
 defaulted:'A line crosses out the arrival time at the receiving store. Dispatch needs payment to reopen the route. The missed loads stay recorded beneath the old promise.',
 recovery:'The crew finds material in your empty body and counts what can be recovered. No answer comes from the loading doors. Removing stock will reduce the source reserve and occupy the same narrow route used to bring it out.',
 compatible:'The works delegate sets two couplings side by side, one ordinary and one alien. The crews must be able to keep making things after you leave. Human-compatible tools yield less now, but leave that possibility in their hands.',
 dependent:'The faster alien line has replaced tasks the old shift could perform alone. When service stops, that work stops too. You can fund conversion, leave the council to build an alternative, or maintain the service on which the workshop now depends.',
 alternative:'The council funds its replacement plant. Crews must complete it and keep it operating before your service can be replaced. They are building the means to end the contract.',
});

export const CONTESTED_FREIGHT_RATES=Object.freeze([.005,.01,.025,.05,.1,.25,.5,1]);
