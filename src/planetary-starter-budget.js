import {planetaryMetabolismQuote,planetaryMetabolismReserveFloor} from './planetary-metabolism.js';
import {PLANETARY_WAR_RULES} from './planetary-war-content.js';
const rows=x=>Array.isArray(x)?x:[];
const n=x=>Number.isFinite(x)?Math.max(0,x):0;
const finite=x=>Number.isFinite(x)&&x>=0;

/** The existing form defaults, unchanged. Keeping them in one reader makes
 * bounded evaluations use the same numbers as the player's actual form. */
export function planetaryAssaultStarter(t,{includeArea=true}={}){
 const assaultKg=Math.floor(n(t?.roles?.assault)*.5),infiltrationKg=Math.floor(n(t?.roles?.infiltration)*.5),defenseKg=Math.floor(Math.max(0,n(t?.roles?.defense)-n(t?.arteryGuardKg))*.25);
 return {assaultKg,infiltrationKg,defenseKg,fuelKg:Math.floor(n(t?.fuelKg)*.25),...(includeArea?{areaKm2:(assaultKg+infiltrationKg+defenseKg)/PLANETARY_WAR_RULES.occupationKgPerKm2}:{})};
}

/** Two bounded CURRENT-state quotes, not a simulated sequence. This reader
 * never funds a missing prerequisite or changes an existing order or draft. */
export function planetaryStarterBudget(s,theaterId,api={},options={}){
 const node=s.planetaryMetabolism?.nodes?.[theaterId];if(!node)return null;
 const mobileTissueKg=Object.values(node.roles||{}).reduce((a,b)=>a+n(b),0),sourceKg=n(s.planetaryTheaters?.theaters?.[theaterId]?.stockKg),reserveFloorKg=planetaryMetabolismReserveFloor(s,theaterId);
 const profile=options.profile||'balanced',maxSourceKg=options.maxSourceKg??Math.min(sourceKg,mobileTissueKg*.1);
 const offer=(id,action,payload)=>({id,action,payload,quote:planetaryMetabolismQuote(s,action,payload,api)});
 return {theaterId,at:s.elapsed,mobileTissueKg,reserveKg:node.reserveKg,reserveFloorKg,availableReserveKg:Math.max(0,node.reserveKg-reserveFloorKg),reserveFloorShortfallKg:Math.max(0,reserveFloorKg-node.reserveKg),fuelKg:node.fuelKg,sourceKg,missingRoles:['feeding','freight','synapse'].filter(k=>!(node.roles?.[k]>0)),seedCapBasis:options.maxSourceKg===undefined?'One tenth of current mobile tissue, capped to remaining source. This is an editable example, not a sufficient startup allowance.':'Selected finite source cap.',offers:[offer('refit','planetary-metabolism-allocate',{theaterId,profile}),offer('seed','planetary-metabolism-harvest',{theaterId,commitment:'resupply',maxSourceKg,confirm:true})]};
}

/** All amounts are from the frozen review and the same displayed source.
 * Current maintenance is deliberately not predicted after tissue departure. */
export function planetaryForceBudget(preview,view={}){
 if(preview?.action!=='planetary-assault')return null;
 const q=preview.quote||{},p=preview.payload||{},sourceId=q.sourceTheaterId||p.sourceTheaterId||p.theaterId,t=rows(view.theaters).find(t=>t.id===sourceId);
 const values=Object.fromEntries(['assaultKg','infiltrationKg','defenseKg','fuelKg'].map(k=>[k,q[k]??p[k]]));
 const minimumFuel=finite(q.minimumFuel)?q.minimumFuel:null,selectedFuelKg=finite(values.fuelKg)?values.fuelKg:null;
 const remainingFuelKg=finite(t?.fuelKg)&&selectedFuelKg!==null?t.fuelKg-selectedFuelKg:null;
 const rate=t?.localFuelMaintenance?.fullHolderFuelKgPerSecond;
 return {sourceId,sourceName:t?.name||'Sending body',...values,breakdown:q.fuelBudget||null,minimumFuel,marginKg:minimumFuel!==null&&selectedFuelKg!==null?selectedFuelKg-minimumFuel:null,fuelShare:finite(t?.fuelKg)&&t.fuelKg>0&&selectedFuelKg!==null?selectedFuelKg/t.fuelKg:null,remainingFuelKg,currentBillRunwaySeconds:remainingFuelKg!==null&&rate>0?Math.max(0,remainingFuelKg)/rate:null,remainingWorkingRoles:['feeding','freight','synapse'].map(role=>({role,kg:finite(t?.roles?.[role])?t.roles[role]:null})),roleShortfalls:['assault','infiltration','defense'].filter(role=>finite(values[role+'Kg'])&&finite(t?.roles?.[role])&&values[role+'Kg']>t.roles[role]).map(role=>({role,kg:values[role+'Kg']-t.roles[role]})),reserveFloorKg:t?.reserveFloorKg,availableReserveKg:t?.availableReserveKg,allowed:q.ok===true};
}
