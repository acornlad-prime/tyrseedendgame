import { hungerUnificationBiomassDemand } from './hunger-unification.js';
import { planetaryDevelopmentOperatingReceipt } from './planetary-development.js';
/** Installed canonical native receipt plus actual paid native tissue support.
 * An optional current forecast removes benefits immediately on current energy
 * failure; absent it, the native identity owner's last paid support is used. */
export function unifiedArchitectureActive(s,siteId,id,f=null) {
 const site=siteId?.id||siteId,r=s.planetaryDevelopment?.receipts?.find(r=>r.siteId===site&&r.targetId===id&&r.status==='active');
 if(!r||!planetaryDevelopmentOperatingReceipt(s,r.id))return false;
 if(f){
  const rate=f.siteRates?.[site],due=hungerUnificationBiomassDemand(s,site);
  // Same current allocation as the native tissue upkeep owner: prior paid
  // support cannot subsidize even one enhanced work quantum after starvation.
  if(!(rate?.maintenanceFactor>=.999&&rate?.service>=.999&&Number.isFinite(rate?.hungerUnificationUpkeep)&&rate.hungerUnificationUpkeep+1e-8>=due))return false;
 }
 return (s.hungerUnification?.tissues||[]).some(b=>b.siteId===site&&b.status==='supported'&&b.count>0&&b.paidUpkeep>0&&b.sustained>0);
}
export const unifiedInwardFactor=(s,t)=>unifiedArchitectureActive(s,t,'inward_support')?.5:1;
