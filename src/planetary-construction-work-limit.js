import {PLANETARY_METABOLISM as M} from './planetary-metabolism-content.js';
/** Exact shared construction authorization, used by the native maturation
 * owners and disposable forecasts. This caps NEW work only. Already-worked
 * tissue still has its separate native maturity and access checks. Callers
 * supply their existing nonnegative phase-adjusted work budget. */
export function planetaryConstructionWorkLimit(elapsed,frontier,heldGoal=false,availableWorkKg=Infinity){
 return Math.min(heldGoal?0:availableWorkKg,frontier?elapsed>=frontier.deadlineAt?0:Math.max(0,frontier.fuelKgCap-frontier.fuelSpentKg)/M.processingFuelKgPerRawKg:Infinity);
}
