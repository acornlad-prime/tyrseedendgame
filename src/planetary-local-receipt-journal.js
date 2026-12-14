import {PLANETARY_SWARM_ROLES as ROLES,PLANETARY_SWARM_PROFILES as PROFILES,PLANETARY_METABOLISM as C} from './planetary-metabolism-content.js';

// Diagnostic outcomes only. This journal never owns material, spends fuel,
// restores roles, or changes the simulation's receipt/operation serial.
export const LOCAL_RECEIPT_LIMIT=96;
const finite=x=>Number.isFinite(x)&&x>=0&&x<=1e18;
const total=roles=>ROLES.reduce((n,k)=>n+roles[k],0);
const near=(a,b)=>Math.abs(a-b)<=Math.max(1e-8,Math.max(a,b)*1e-10);
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(' ')===[...keys].sort().join(' ');
const validRoles=x=>exact(x,ROLES)&&ROLES.every(k=>finite(x[k]));
const roleCopy=roles=>Object.fromEntries(ROLES.map(k=>[k,roles[k]]));
const baseKeys=['id','sequence','theaterId','kind','sourceId','firstAt','lastAt','samples'];
const lossKeys=['roles','lostKg','immatureKg','reclaimKg','fixedLostKg'];
const refitKeys=['beforeRoles','afterRoles','movedKg','fuelKg','profile'];

function append(s,theaterId,kind,sourceId,data){
 const m=s.planetaryMetabolism;if(!m?.nodes?.[theaterId]||!finite(s.elapsed))return null;
 const j=m.localReceipts??={version:1,serial:0,startedAt:s.elapsed,entries:[]};
 const previous=j.entries.findLast(e=>e.theaterId===theaterId);
 // Adjacent native injury samples share an exact source and a bounded time
 // span. Keep different causes and paid refits separate, even at the same time.
 if(kind==='loss'&&previous?.kind===kind&&previous.sourceId===sourceId&&s.elapsed>=previous.lastAt&&s.elapsed-previous.lastAt<=1&&s.elapsed-previous.firstAt<=60){
  previous.lastAt=s.elapsed;previous.samples++;
  for(const k of ['lostKg','immatureKg','reclaimKg','fixedLostKg'])previous[k]+=data[k];
  for(const k of ROLES)previous.roles[k]+=data.roles[k];
  return previous;
 }
 const sequence=++j.serial,entry={id:`local-change-${sequence}`,sequence,theaterId,kind,sourceId,firstAt:s.elapsed,lastAt:s.elapsed,samples:1,...data};
 j.entries.push(entry);if(j.entries.length>LOCAL_RECEIPT_LIMIT)j.entries.splice(0,j.entries.length-LOCAL_RECEIPT_LIMIT);
 return entry;
}

/** Call only after the native owner applied and counted these actual losses. */
export function recordPlanetaryLocalLoss(s,theaterId,sourceId,result){
 if(!(result?.lostKg>0)||!validRoles(result.roles)||!['lostKg','immatureKg','reclaimKg','fixedLostKg'].every(k=>finite(result[k]))||typeof sourceId!=='string'||!sourceId||sourceId.length>256)return null;
 if(!near(result.lostKg,total(result.roles)+result.immatureKg+result.reclaimKg+result.fixedLostKg))return null;
 return append(s,theaterId,'loss',sourceId,{roles:roleCopy(result.roles),lostKg:result.lostKg,immatureKg:result.immatureKg,reclaimKg:result.reclaimKg,fixedLostKg:result.fixedLostKg});
}

/** A completed role reshaping is not destroyed or newly grown tissue. */
export function recordPlanetaryLocalRefit(s,theaterId,beforeRoles,afterRoles,quote,paidFuelKg){
 if(!(quote?.movedKg>0)||!validRoles(beforeRoles)||!validRoles(afterRoles)||!finite(paidFuelKg))return null;
 return append(s,theaterId,'refit','planetary-metabolism-allocate',{beforeRoles:roleCopy(beforeRoles),afterRoles:roleCopy(afterRoles),movedKg:quote.movedKg,fuelKg:paidFuelKg,profile:quote.profile});
}

/** Optional additive metadata: absence remains absence on old exact restores.
 * Reject invented amounts, duplicate IDs, malformed roles and future times;
 * bounded retained subtotals cannot exceed the authoritative material ledgers. */
export function validPlanetaryLocalReceipts(m,elapsed){
 if(!Object.hasOwn(m,'localReceipts'))return true;
 const j=m.localReceipts;
 if(!exact(j,['version','serial','startedAt','entries'])||j.version!==1||!Number.isSafeInteger(j.serial)||j.serial<1||!finite(j.startedAt)||j.startedAt>elapsed||!Array.isArray(j.entries)||!j.entries.length||j.entries.length>LOCAL_RECEIPT_LIMIT)return false;
 let previousSequence=0,previousAt=j.startedAt,lossTotal=0,refitFuel=0;
 for(const e of j.entries){
  if(!exact(e,[...baseKeys,...(e?.kind==='loss'?lossKeys:refitKeys)])||!['loss','refit'].includes(e.kind)||!Number.isSafeInteger(e.sequence)||e.sequence<=previousSequence||e.sequence>j.serial||e.id!==`local-change-${e.sequence}`||!m.nodes?.[e.theaterId]||typeof e.sourceId!=='string'||!e.sourceId||e.sourceId.length>256||!finite(e.firstAt)||!finite(e.lastAt)||e.firstAt<previousAt||e.lastAt<e.firstAt||e.lastAt>elapsed||!Number.isSafeInteger(e.samples)||e.samples<1)return false;
  previousSequence=e.sequence;previousAt=e.firstAt;
  if(e.kind==='loss'){
   if(!validRoles(e.roles)||!['lostKg','immatureKg','reclaimKg','fixedLostKg'].every(k=>finite(e[k]))||!(e.lostKg>0)||e.lastAt-e.firstAt>60||!near(e.lostKg,total(e.roles)+e.immatureKg+e.reclaimKg+e.fixedLostKg))return false;
   lossTotal+=e.lostKg;
  }else{
   const profile=PROFILES.find(p=>p.id===e.profile);
   if(e.sourceId!=='planetary-metabolism-allocate'||e.samples!==1||e.lastAt!==e.firstAt||!profile||!validRoles(e.beforeRoles)||!validRoles(e.afterRoles)||!finite(e.movedKg)||!(e.movedKg>0)||!finite(e.fuelKg)||!near(total(e.beforeRoles),total(e.afterRoles))||!near(e.movedKg,ROLES.reduce((n,k)=>n+Math.abs(e.beforeRoles[k]-e.afterRoles[k]),0)*.5)||Math.abs(e.fuelKg-e.movedKg*C.refitFuelPerMovedKg)>Math.max(1e-7,e.fuelKg*1e-10)||!ROLES.every(k=>near(e.afterRoles[k],total(e.afterRoles)*profile.roles[k])))return false;
   refitFuel+=e.fuelKg;
  }
 }
 return lossTotal<=m.totals.tissueLostKg+Math.max(1e-8,m.totals.tissueLostKg*1e-10)&&refitFuel<=m.totals.fuelBurnedKg+Math.max(1e-8,m.totals.fuelBurnedKg*1e-10);
}
