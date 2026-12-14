/** Presets are editable authorizations, never automatic grants. */
export const COLONY_DOCTRINE_PRESETS = Object.freeze([
 {id:'maintenance',name:'Keep supplied',allowed:['supply'],description:"Permit limited top-ups to selected patch reserves when supply is available. This grants no feeding or expansion orders."},
 {id:'selective',name:'Finite selective meals',allowed:['supply','harvest'],description:"Repeat completed meals within your limits, using only finite nonhuman sources to which ecological access remains open."},
 {id:'repair',name:'Repair and maintain',allowed:['supply','repair'],description:"Pause on new damage by default. After you resume, replace losses up to the original anatomy target, without enlarging it."}
]);
export const COLONY_DOCTRINE_DEFAULTS=Object.freeze({maxBankSpendKg:10,maxRawHarvestKg:10,maxTissueCommitKg:4,perOrderCapKg:1,localBankFloorKg:5,patchReserveTargetKg:2,patchReserveLowWaterKg:1,mealKg:1,harvestMode:'selective',exposureCeiling:1,stopOnThreat:true,stopOnLoss:true,stopOnWithdrawal:true});
