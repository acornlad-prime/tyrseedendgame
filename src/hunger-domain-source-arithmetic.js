/** Floating-point bookkeeping for the original continental stock owner.
 * Stock and its receipts remain real saved balances. An old ordinary-sum error
 * is checked once and frozen, never credited back or allowed to grow with time.
 * Receipt corrections live here so the native, regional and front writers all
 * use the same arithmetic without rewriting their historical receipt shapes.
 */
const EPS=1e-6,U=Number.EPSILON/2,MAX_LEGACY_EVENTS=65536;
const sum=xs=>xs.reduce((a,b)=>a+b,0),finite=Number.isFinite;
const rows=(s,id)=>Object.values(s.planetaryTheaters?.theaters||{}).filter(r=>r.domainId===id);
const native=(s,id)=>s.planetaryTheaters?.nativeRemainders?.[id];
const scale=(s,id)=>s.planetaryScale?.domains?.[id];
const fronts=(s,id)=>(s.hungerDomains?.jobs||[]).filter(j=>j.domainId===id);
const events=(s,id)=>sum(rows(s,id).map(r=>r.materialEvents))+(native(s,id)?.materialEvents||0);
const tight=(a,b=0)=>Math.max(EPS,64*Number.EPSILON*Math.max(Math.abs(a),Math.abs(b)));
function account(s,id){
 const r=s.hungerDomains.domains[id],p=scale(s,id),withdrawn=sum(rows(s,id).map(t=>t.withdrawnKg))+(native(s,id)?.withdrawnKg||0),spent=sum(fronts(s,id).map(j=>j.materialConsumed));
 const expected=r.initialStock+(p?.renewedKg||0)-(p?.withdrawnKg||0)-spent-withdrawn;
 return {r,expected,basis:r.initialStock+(p?.renewedKg||0)+(p?.withdrawnKg||0)+spent+withdrawn};
}
function legacyBound(r,count){
 const n=Number.isSafeInteger(count)&&count>=0&&count<=MAX_LEGACY_EVENTS?2*count+16:64,gamma=n*U/(1-n*U);
 return Math.max(EPS,2*gamma*Math.max(1,r.initialStock),tight(r.initialStock));
}
function field(s,id,key){
 if(key==='stock')return [s.hungerDomains.domains[id],'stock'];
 if(key==='scaleRenewedKg')return [scale(s,id),'renewedKg'];
 if(key==='scaleWithdrawnKg')return [scale(s,id),'withdrawnKg'];
 if(key==='nativeWithdrawnKg')return [native(s,id),'withdrawnKg'];
 // Continental jobs are permanent receipts: serial equals jobs.length, IDs
 // match their array index, and the owner never compacts completed jobs.
 const match=/^front:(hunger-domain-[1-9]\d*):materialConsumed$/.exec(key);
 return match?[fronts(s,id).find(j=>j.id===match[1]),'materialConsumed']:[];
}
export function hungerDomainSourceArithmeticValid(s,id){
 const {r,expected,basis}=account(s,id),a=r.stockArithmetic,count=events(s,id);
 if(!finite(expected)||!Number.isSafeInteger(count)||count<0)return false;
 if(a===undefined)return Math.abs(r.stock-expected)<=Math.max(tight(basis),legacyBound(r,count));
 if(!a||Object.keys(a).sort().join()!=='corrections,offset,startBasisKg,startEvent'||!Number.isSafeInteger(a.startEvent)||a.startEvent<0||a.startEvent>count||!finite(a.startBasisKg)||a.startBasisKg<r.initialStock||a.startBasisKg>basis+tight(basis)||!finite(a.offset)||Math.abs(a.offset)>Math.max(tight(a.startBasisKg),legacyBound(r,a.startEvent)))return false;
 if(!a.corrections||typeof a.corrections!=='object'||Array.isArray(a.corrections)||!Object.hasOwn(a.corrections,'stock'))return false;
 for(const [key,value]of Object.entries(a.corrections)){const [target,k]=field(s,id,key);if(!target||!finite(target[k])||!finite(value)||Math.abs(value)>tight(key==='stock'?r.initialStock:target[k]))return false;}
 return Math.abs((r.stock-expected)-a.offset)<=tight(basis);
}
export function beginHungerDomainSourceArithmetic(s,id){
 const r=s.hungerDomains.domains[id];if(r.stockArithmetic)return;const {expected,basis}=account(s,id);
 if(!hungerDomainSourceArithmeticValid(s,id))throw Error('Cannot initialize compensated continental arithmetic from an unbalanced owner.');
 r.stockArithmetic={startEvent:events(s,id),startBasisKg:basis,offset:r.stock-expected,corrections:{stock:0}};
}
/** Call before changing the corresponding receipt. No sums are reconstructed,
 * and consuming exactly the held stock drains it rather than fabricating dust. */
export function addHungerDomainSourceAmount(s,id,key,delta){
 if(delta===0)return;
 beginHungerDomainSourceArithmetic(s,id);
 const [target,k]=field(s,id,key),a=s.hungerDomains.domains[id].stockArithmetic;
 if(!target||!finite(delta))throw Error('Unknown compensated continental source field.');
 if(key==='stock'&&delta===-target[k]){target[k]=0;a.corrections[key]=0;return;}
 const correction=a.corrections[key]||0,y=delta-correction,total=target[k]+y;
 if(total<0)throw Error('Compensated continental debit exceeds actual held stock.');
 a.corrections[key]=(total-target[k])-y;target[k]=total;
}
