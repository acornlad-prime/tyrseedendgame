/** Numerical bookkeeping, never a stock, reward or editable correction to matter.
 * A historical owner used ordinary sums. Its existing discrepancies stay in the
 * balances and are frozen at the first compensated debit. New owners begin at
 * zero. Subsequent Kahan updates avoid a tolerance that grows forever.
 */
const EPS=1e-7,U=Number.EPSILON/2,MAX_LEGACY_EVENTS=65536;
const fields=['stockKg','withdrawnKg','harvestedKg','convertedKg','scorchedKg','consumedAreaKm2','convertedAreaKm2'];
const checks=['stockKg','withdrawnKg','consumedAreaKm2','convertedAreaKm2'];
const finite=x=>Number.isFinite(x),tight=(a,b)=>Math.max(EPS,64*Number.EPSILON*Math.max(Math.abs(a),Math.abs(b)));
const scale=(r,k)=>k.endsWith('AreaKm2')?r.initialAreaKm2:r.initialStockKg;
function difference(r,k){const density=r.initialAreaKm2?r.initialStockKg/r.initialAreaKm2:0;return k==='stockKg'?r.stockKg+r.withdrawnKg-r.initialStockKg:k==='withdrawnKg'?r.withdrawnKg-r.harvestedKg-r.convertedKg-r.scorchedKg:k==='consumedAreaKm2'?r.consumedAreaKm2-(density?(r.harvestedKg+r.scorchedKg)/density:0):r.convertedAreaKm2-(density?r.convertedKg/density:0);}
/** Standard gamma_n forward bound for two accumulated paths plus conversion.
 * Only a bounded historic window is admitted. This is not permission to set an
 * arbitrarily large event count and thereby weaken a source proof. Owners beyond
 * this legacy window need an already-valid tight balance or an explicit review.
 */
function legacyBound(r,k,count=r.materialEvents){const n=Number.isSafeInteger(count)&&count>=0&&count<=MAX_LEGACY_EVENTS?2*count+16:64,gamma=n*U/(1-n*U);return Math.max(EPS,2*gamma*Math.max(1,Math.abs(scale(r,k))),tight(scale(r,k),0));}
export function planetarySourceArithmeticValid(r){
 const a=r.arithmetic;if(a===undefined)return checks.every(k=>Math.abs(difference(r,k))<=legacyBound(r,k));
 if(!a||Object.keys(a).sort().join()!=='corrections,offsets,startEvent'||!Number.isSafeInteger(a.startEvent)||a.startEvent<0||a.startEvent>r.materialEvents)return false;
 if(!a.offsets||Object.keys(a.offsets).sort().join()!==[...checks].sort().join()||!a.corrections||Object.keys(a.corrections).sort().join()!==[...fields].sort().join())return false;
 for(const k of checks)if(!finite(a.offsets[k])||Math.abs(a.offsets[k])>legacyBound(r,k,a.startEvent))return false;
 for(const k of fields)if(!finite(a.corrections[k])||Math.abs(a.corrections[k])>tight(scale(r,k),r[k]))return false;
 return checks.every(k=>Math.abs(difference(r,k)-a.offsets[k])<=tight(scale(r,k),r[k]));
}
export function beginPlanetarySourceArithmetic(r){
 if(r.arithmetic)return;
 if(!planetarySourceArithmeticValid(r))throw Error('Cannot initialize compensated source arithmetic from an unbalanced owner.');
 r.arithmetic={startEvent:r.materialEvents,offsets:Object.fromEntries(checks.map(k=>[k,difference(r,k)])),corrections:Object.fromEntries(fields.map(k=>[k,0]))};
}
export function addPlanetarySourceAmount(r,key,delta){
 beginPlanetarySourceArithmetic(r);
 const correction=r.arithmetic.corrections[key];if(!fields.includes(key)||!finite(delta))throw Error('Unknown compensated planetary source field.');
 // Consuming exactly the currently held source is an exact drain, not a
 // small-value threshold. Compensation is arithmetic only, never extra stock.
 if(key==='stockKg'&&delta===-r[key]){r[key]=0;r.arithmetic.corrections[key]=0;return;}
 const y=delta-correction,total=r[key]+y;if(key==='stockKg'&&total<0)throw Error('Compensated source debit exceeds actual held stock.');r.arithmetic.corrections[key]=(total-r[key])-y;r[key]=total;
}
