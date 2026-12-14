import {planetarySector} from './planetary-sectors.js';
import {regionalFoodConditionMass} from './regional-food-condition.js';
import {planetaryNativeRemainderView,planetaryTheaterNamedSites} from './planetary-theaters.js';
import {PLANETARY_METABOLISM} from './planetary-metabolism-content.js';
import {LOCAL_PATCHES} from './local-habitat.js';
/** Exact read-only holder quantities, not new resource balances. Unknown native
 * job families are resolved by their own owner through externalFoodMass. */
export function foodConditionMass(s,kind,key,api={}){
 const bits=String(key).split(':'),tag=bits[0],id=bits[1],tail=bits[2];
 if(kind==='sources'){
  if(tag==='habitat'){const h=s.localHabitat,n=h?.nodes?.find(x=>x.id===tail),d=LOCAL_PATCHES.find(x=>x.id===tail);return h?.siteId===id&&n&&d?Math.max(0,h.initialStockKg*d.share-n.consumedKg):0;}
  if(tag==='site'){const t=s.sites?.find(x=>x.id===id);if(tail==='ecology')return Math.max(0,t?.feedstock||0);if(tail==='people'){const named=planetaryTheaterNamedSites(s).find(x=>x.siteId===id);return (named?.captured||0)*PLANETARY_METABOLISM.personRawKg;}}
  if(tag==='theater'&&tail==='ecology'&&bits[3])return planetarySector(s,id,bits[3])?.stockKg||0;
  if(tag==='theater'){const t=s.planetaryTheaters?.theaters?.[id];if(tail==='ecology')return Math.max(0,t?.stockKg||0);if(tail==='people')return (t?.captured||0)*PLANETARY_METABOLISM.personRawKg;}
  if(tag==='domain'){const t=planetaryNativeRemainderView(s,id);if(tail==='ecology')return Math.max(0,t?.availableStockKg||0);if(tail==='people')return (t?.captured||0)*PLANETARY_METABOLISM.personRawKg;}
 }
 if(kind==='holders'){
  if(tag==='gut')return s.localHabitat?.siteId===id?s.localHabitat.gutKg:0;
  if(tag==='patch')return s.colonyFields?.patches?.find(x=>x.id===id)?.food?.[tail+'Kg']||0;
  if(tag==='packet')return s.colonyFields?.food?.packets?.find(x=>x.id===id)?.kg||0;
 }
 return (kind==='holders'?regionalFoodConditionMass(s,key):undefined)??api.externalFoodMass?.(s,kind,key);
}
