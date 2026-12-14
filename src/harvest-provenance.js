import { daughterAt } from './governance.js';
/** Certified stripping output is carried matter, not credit inferred from a scar.
 * Unobserved shore spending consumes certified stock first (a conservative rule).
 * Ordinary income never creates or restores certification. */
const EPS=1e-8;
const port=(s,id)=>s.sites.find(p=>p.id===id);
export function reconcileHarvestReserve(s,siteId){
  const r=s.fleet?.harvestReserves?.[siteId],site=port(s,siteId);if(!r||!site)return;
  let debit=Math.max(0,r.balance-site.biomass);
  for(const l of r.lots){const used=Math.min(l.amount,debit);l.amount-=used;debit-=used;}
  r.lots=r.lots.filter(l=>l.amount>EPS);r.balance=site.biomass;
}
export function reconcileHarvestReserves(s){for(const id of Object.keys(s.fleet?.harvestReserves||{}))reconcileHarvestReserve(s,id);}
function reserve(s,site){s.fleet.harvestReserves||={};return s.fleet.harvestReserves[site.id]||={balance:site.biomass,lots:[]};}
function add(r,sourceId,amount){if(amount<=EPS)return;const last=r.lots.at(-1);if(last?.sourceId===sourceId)last.amount+=amount;else r.lots.push({sourceId,amount});}
/** Called immediately before the actual strip output is added to this bank. */
export function recordHarvestOutput(s,site,amount){if(!s.fleet||amount<=0)return;reconcileHarvestReserve(s,site.id);const r=reserve(s,site);add(r,site.id,amount);r.balance=site.biomass+amount;}
/** Called before the exact corresponding cargo debit, never for a quote. */
export function takeShoreHarvest(s,site,amount){
  reconcileHarvestReserve(s,site.id);const r=s.fleet?.harvestReserves?.[site.id];if(!r)return [];
  let remaining=Math.min(amount,site.biomass);const lots=[];
  for(const l of r.lots){const part=Math.min(remaining,l.amount);if(part>EPS)lots.push({sourceId:l.sourceId,amount:part});l.amount-=part;remaining-=part;}
  r.lots=r.lots.filter(l=>l.amount>EPS);r.balance=site.biomass-amount;return lots;
}
/** A lawful unload keeps the original harvested source across intermediate ports. */
export function depositShoreHarvest(s,site,lots,amount){
  reconcileHarvestReserve(s,site.id);const tagged=lots.filter(l=>(l.harvestedAmount||0)-(l.hostCreditAmount||0)>EPS);
  if(!tagged.length&&!s.fleet?.harvestReserves?.[site.id])return;
  const r=reserve(s,site);for(const l of tagged)add(r,l.harvestSourceId,l.harvestedAmount-(l.hostCreditAmount||0));r.balance=site.biomass+amount;
}
export function certifyHostUnload(s,v,site,lots){
  const owned=v?.ownerId==='player'&&v.controllerId==='player'&&site.owned&&!daughterAt(s,site)&&site.owner!=='sibling';
  const viable=site.act===5&&site.health>0&&!site.ruined&&(site.core||site.organs.heart||site.organs.stellar_heart);
  return lots.map(l=>{if(!owned||!viable||!(l.harvestedAmount>EPS)||l.harvestSourceId===site.id)return l;s.fleet.harvestCredits||={};s.fleet.harvestCredits[l.harvestSourceId]=(s.fleet.harvestCredits[l.harvestSourceId]||0)+l.harvestedAmount;return {...l,hostCreditAmount:l.harvestedAmount};});
}
export function sourceLotDetail(l){return {siteId:l.sourceId,amount:l.amount,loadedAt:l.loadedAt,...(l.harvestedAmount>EPS?{harvestSourceId:l.harvestSourceId,harvestedAmount:l.harvestedAmount,...(l.hostCreditAmount>EPS?{hostCreditAmount:l.hostCreditAmount}:{})}:{})};}
/** Every destructive path certifies the same finite material stream. */
export function harvestSourceTotals(s,id){
 const strip=s.mobility?.stripped?.[id],swarm=s.hungerSwarm?.territories?.find(t=>t.siteId===id),dominion=s.dominion?.regions?.[id];
 // Feed jobs are the authoritative once-only output record; never count quotes,
 // people as biomass, life-account witnesses, or building/failed work.
 const feeding=(s.hungerIncorporation?.jobs||[]).filter(j=>j.siteId===id&&j.kind==='feed'&&j.status==='complete');
 const feedYield=feeding.reduce((n,j)=>n+j.yielded,0),feedInput=feeding.reduce((n,j)=>n+(j.material?.grossInput||0),0);
 return {consumed:feedInput+(strip?.consumed||0)+(swarm?.consumedStock||0)+(dominion?.consumed||0),yielded:feedYield+(strip?.yielded||0)+(swarm?.yielded||0)+(dominion?.consumed||0)*.8};
}
