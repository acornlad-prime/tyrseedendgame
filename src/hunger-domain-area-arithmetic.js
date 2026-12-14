/** Area mirrors use the same paid receipts, not new land. Freeze bounded old
 * summation error, then compensate every writer; never reconstruct a balance. */
const U=Number.EPSILON/2,EPS=1e-7;
const keys=['consumedArea','convertedArea'];
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const rows=(s,id)=>Object.values(s.planetaryTheaters?.theaters||{}).filter(r=>r.domainId===id);
const native=(s,id)=>s.planetaryTheaters?.nativeRemainders?.[id];
const jobs=(s,id)=>(s.hungerDomains?.jobs||[]).filter(j=>j.domainId===id);
const count=(s,id)=>sum(rows(s,id).map(r=>r.materialEvents))+(native(s,id)?.materialEvents||0);
const basis=(s,id)=>s.hungerBiosphere?.domains?.[id]?.areaKm2||sum(rows(s,id).map(r=>r.initialAreaKm2));
const tight=a=>Math.max(EPS,128*Number.EPSILON*Math.abs(a));
function expected(s,id,k){return sum(rows(s,id).map(r=>r[k+'Km2']))+(k==='consumedArea'?(native(s,id)?.consumedAreaKm2||0):0)+sum(jobs(s,id).filter(j=>j.mode===(k==='consumedArea'?'harvest':'convert')).map(j=>j.affectedArea));}
function scale(s,id){const r=s.hungerDomains.domains[id];return Math.max(basis(s,id),r.consumedArea+r.convertedArea,1);}
function bound(s,id,n){const limit=Math.max(1,rows(s,id).length+1)*65536;if(!Number.isSafeInteger(n)||n<0||n>limit)return tight(scale(s,id));const ops=2*n+64,gamma=ops*U/(1-ops*U);return Math.max(tight(scale(s,id)),2*gamma*scale(s,id));}
function field(s,id,key){if(key.startsWith('bio:'))return [s.hungerBiosphere.domains[id],key.slice(4)];if(key==='native:consumedAreaKm2')return [native(s,id),'consumedAreaKm2'];return [s.hungerDomains.domains[id],key];}
const correctionKeys=['consumedArea','convertedArea','bio:consumedArea','bio:convertedArea','native:consumedAreaKm2'];
export function hungerDomainAreaArithmeticValid(s,id){const r=s.hungerDomains.domains[id],b=s.hungerBiosphere.domains[id],a=r.areaArithmetic,n=count(s,id);if(!a)return keys.every(k=>Math.abs(r[k]-expected(s,id,k))<=bound(s,id,n)&&Math.abs(b[k]-r[k])<=tight(scale(s,id)));
 if(Object.keys(a).sort().join()!=='corrections,offsets,startEvent'||!Number.isSafeInteger(a.startEvent)||a.startEvent<0||a.startEvent>n||!a.offsets||Object.keys(a.offsets).sort().join()!=='consumedArea,convertedArea'||!a.corrections||Object.keys(a.corrections).sort().join()!==[...correctionKeys].sort().join())return false;
 for(const k of keys)if(!Number.isFinite(a.offsets[k])||Math.abs(a.offsets[k])>bound(s,id,a.startEvent)||Math.abs(r[k]-expected(s,id,k)-a.offsets[k])>tight(scale(s,id))||Math.abs(b[k]-r[k])>tight(scale(s,id)))return false;
 return correctionKeys.every(k=>Number.isFinite(a.corrections[k])&&Math.abs(a.corrections[k])<=tight(scale(s,id)));}
export function beginHungerDomainAreaArithmetic(s,id){const r=s.hungerDomains.domains[id];if(r.areaArithmetic)return;if(!hungerDomainAreaArithmeticValid(s,id))throw Error('Cannot initialize compensated area from an unbalanced owner.');r.areaArithmetic={startEvent:count(s,id),offsets:Object.fromEntries(keys.map(k=>[k,r[k]-expected(s,id,k)])),corrections:Object.fromEntries(correctionKeys.map(k=>[k,0]))};}
export function addHungerDomainArea(s,id,key,delta){if(!delta)return;beginHungerDomainAreaArithmetic(s,id);if(!correctionKeys.includes(key)||!Number.isFinite(delta))throw Error('Unknown compensated domain area.');const [r,k]=field(s,id,key),a=s.hungerDomains.domains[id].areaArithmetic,y=delta-a.corrections[key],total=r[k]+y;if(total<0)throw Error('Area debit exceeds held surface.');a.corrections[key]=(total-r[k])-y;r[k]=total;}
