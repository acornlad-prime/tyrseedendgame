import {cohortPortraitUnificationQuote,cohortPortraitUnificationCommit} from './passenger-portrait-identity.js';
const rows=x=>Array.isArray(x)?x:[];
const key=r=>JSON.stringify([r?.sourceSystem,r?.sourceId,r?.eventId]);
const bad=reason=>({ok:false,reason,message:reason});
export function settlementCohortAccounted(c){return c.count+rows(c.unificationDispositions).reduce((n,r)=>n+r.count,0);}
/** Historical boarded passengers now held by the geographic custody owner.
 * The archive is not another living pool and never changes boarding totals. */
export function settlementRegionalCapturedPeople(s,{regionalPortId,regionalArrivalId}={}){return rows(s.settlements?.planetaryCaptures).filter(d=>(regionalPortId===undefined||d.regionalPortId===regionalPortId)&&(regionalArrivalId===undefined||d.regionalArrivalId===regionalArrivalId)).reduce((n,d)=>n+d.count,0);}
export function settlementUnificationQuote(s,p={}){
 const {cohortId,siteId,count}=p;
 const c=rows(s.settlements?.cohorts).find(c=>c.id===cohortId);
 if(!c||c.location!=='site'||c.siteId!==siteId||!Number.isSafeInteger(count)||count<1||count>c.count)return bad('Choose an exact presently landed independent passenger cohort and a bounded living count.');
 if(rows(s.settlements?.programs).some(p=>['building','active','breached'].includes(p.status)&&p.cohortIds.includes(c.id)))return bad('Resolve the cohort’s collective settlement commitment before proposing identity change.');
 const portraits=cohortPortraitUnificationQuote(s,p);if(!portraits.ok)return portraits;
 if(rows(s.lifeRhythm?.orders).some(o=>o.enabled&&o.kind==='evacuation'&&(o.cohortIds?.includes(c.id)||o.siteId===siteId&&!o.cohortIds?.length)))return bad('Stop the existing passenger evacuation instruction before reserving these residents for identity change.');
 if(rows(c.unificationDispositions).length>=3000)return bad('This cohort’s bounded identity disposition register is full.');
 return {ok:true,reason:'',message:'',cohortId:c.id,siteId,count};
}
function matchingReceipt(s,ref){return rows(s.lifeAccount?.receipts).filter(r=>key(r)===key(ref));}
/** Identity owner records exact outcome first, calls this on its atomic candidate,
 * and subtracts the site census itself. Travel consent never authorizes identity. */
export function settlementUnificationCommit(s,p={}){
 const q=settlementUnificationQuote(s,p);if(!q.ok)return q;
 const ref=p.receiptRef,matches=matchingReceipt(s,ref),r=matches[0];
 if(!ref||ref.sourceSystem!=='unification'||typeof ref.sourceId!=='string'||typeof ref.eventId!=='string'||matches.length!==1||r.outcome!=='unified-living'||r.siteId!==p.siteId||r.people!==p.count||r.at!==s.elapsed)return bad('Record the exact current unification identity receipt before consuming this landed cohort.');
 if(rows(s.settlements?.cohorts).some(c=>rows(c.unificationDispositions).some(d=>key(d.receiptRef)===key(ref))))return bad('This identity outcome was already applied to a passenger cohort.');
 const portraits=cohortPortraitUnificationCommit(s,p);if(!portraits.ok)return portraits;
 const c=s.settlements.cohorts.find(c=>c.id===p.cohortId);
 (c.unificationDispositions??=[]).push({receiptRef:{sourceSystem:ref.sourceSystem,sourceId:ref.sourceId,eventId:ref.eventId},count:p.count,siteId:p.siteId,at:s.elapsed});
 c.count-=p.count;if(!c.count)c.location='unified';
 if(s.settlements.migrationSupport)delete s.settlements.migrationSupport[c.id];
 return {ok:true,cohortId:c.id,count:p.count,remainingIndependentPeople:c.count};
}
/** Call after life-account restoration; settlement restore validates only shape. */
export function validateSettlementUnification(s){
 validateSettlementPlanetaryCaptures(s);
 const seen=new Set();for(const c of rows(s.settlements?.cohorts))for(const d of rows(c.unificationDispositions)){
  const id=key(d.receiptRef),matches=matchingReceipt(s,d.receiptRef),r=matches[0];
  if(seen.has(id)||matches.length!==1||r.sourceSystem!=='unification'||r.outcome!=='unified-living'||r.people!==d.count||r.siteId!==d.siteId||r.at!==d.at)throw new Error('Passenger identity disposition lacks its exact native unification receipt.');seen.add(id);
 }
 return true;
}

/** Landed passage is not immunity from a later hostile occupation. The native
 * cohort owner releases only uncommitted independent residents, never a portrait,
 * active transit claim or living unified tissue. Historical regional boarding
 * provenance remains with the native archive after capture. */
export function settlementPlanetaryCaptureQuote(s,{cohortId,siteId,count}={}){
 const c=rows(s.settlements?.cohorts).find(c=>c.id===cohortId);
 if(!c||c.location!=='site'||c.siteId!==siteId||!Number.isSafeInteger(count)||count<1||count>c.count)return bad('Choose actual landed independent residents at this occupied site.');
 if(c.regionalPortId!==undefined){const t=s.regionalTransport,r=t?.passengerReceipts?.find(r=>r.id===c.regionalArrivalId);if(!Number.isSafeInteger(t?.arkDepartures?.[`site:${c.regionalPortId}`])||c.regionalArrivalId!==undefined&&(!r||r.toId!==`site:${c.regionalPortId}`))return bad('Restore this landed cohort’s exact original regional boarding provenance before capture.');}
 if(rows(s.evolutionSociety?.households).some(h=>h.cohortId===c.id)||rows(s.earthObservers?.people).some(r=>r.cohort?.id===c.id))return bad('Resolve named passenger identities explicitly through their native identity owner; their portrait is not an anonymous capture source.');
 if(rows(s.settlements?.programs).some(p=>['building','active','breached'].includes(p.status)&&p.cohortIds.includes(c.id))||rows(s.hungerUnification?.jobs).some(j=>j.sourceCohortId===c.id&&j.status==='building'))return bad('Resolve this cohort’s existing collective or identity commitment before capture.');
 if(rows(s.lifeRhythm?.orders).some(o=>o.enabled&&o.kind==='evacuation'&&(o.cohortIds?.includes(c.id)||o.siteId===siteId&&!o.cohortIds?.length))||rows(s.regionalTransport?.orders).some(o=>o.fromId===`site:${siteId}`&&o.loading))return bad('Resolve the current passenger departure reservation before capturing landed residents.');
 const archive=rows(s.settlements?.planetaryCaptures);
 if(archive.length>=10000&&!archive.some(r=>r.cohortId===cohortId&&r.siteId===siteId))return bad('The bounded passenger capture disposition archive is full.');
 return {ok:true,message:'',cohortId,siteId,count};
}
/** The geographic owner debits the census once and owns living custody. This
 * archive keeps original passenger provenance, not another population pool. */
export function settlementPlanetaryCaptureCommit(s,p={}){
 const q=settlementPlanetaryCaptureQuote(s,p);if(!q.ok)return q;
 const range=rows(s.lifeAccount?.sourceRanges).find(r=>r.sourceSystem==='planetary-named'&&r.sourceId===`${p.siteId}.capture`),owner=s.planetaryTheaters?.namedSites?.[p.siteId];
 const already=rows(s.settlements?.planetaryCaptures).filter(r=>r.siteId===p.siteId).reduce((n,r)=>n+r.count,0)+(s.regionalTransport?.planetaryCaptures?.[`site:${p.siteId}`]?.count||0);
 if(!range||range.outcome!=='captured-living'||range.people!==p.captureTotal||range.lastAt!==s.elapsed||!owner||owner.outcomes.capture!==p.captureTotal||owner.flows.population.capture<already+p.count)return bad('Record this exact living geographic capture before transferring the passenger disposition.');
 const c=s.settlements.cohorts.find(c=>c.id===p.cohortId),archive=s.settlements.planetaryCaptures??=[];
 let d=archive.find(r=>r.cohortId===c.id&&r.siteId===p.siteId);
 if(!d){d={cohortId:c.id,siteId:p.siteId,count:0,originId:c.originId,civicId:c.civicId,consent:c.consent,embarkedAt:c.embarkedAt,settledAt:c.settledAt,firstAt:s.elapsed,lastAt:s.elapsed,...(c.regionalPortId===undefined?{}:{regionalPortId:c.regionalPortId}),...(c.regionalArrivalId===undefined?{}:{regionalArrivalId:c.regionalArrivalId})};archive.push(d);}
 d.count+=p.count;d.lastAt=s.elapsed;c.count-=p.count;if(!c.count)c.location='captured';
 if(s.settlements.migrationSupport)delete s.settlements.migrationSupport[c.id];
 return {ok:true,count:p.count,remainingIndependentPeople:c.count};
}
export function validateSettlementPlanetaryCaptures(s){
 const totals=new Map();for(const d of rows(s.settlements?.planetaryCaptures))totals.set(d.siteId,(totals.get(d.siteId)||0)+d.count);
 for(const [siteId,count]of totals){const range=rows(s.lifeAccount?.sourceRanges).find(r=>r.sourceSystem==='planetary-named'&&r.sourceId===`${siteId}.capture`),owner=s.planetaryTheaters?.namedSites?.[siteId];
  if(!range||range.outcome!=='captured-living'||!owner||count+(s.regionalTransport?.planetaryCaptures?.[`site:${siteId}`]?.count||0)>owner.flows.population.capture||count>range.people||rows(s.settlements.planetaryCaptures).filter(d=>d.siteId===siteId).some(d=>d.firstAt<range.firstAt||d.lastAt>range.lastAt))throw new Error('Passenger capture dispositions lack their exact living geographic source range.');
 }
 for(const c of rows(s.settlements?.cohorts))if(c.location==='captured'&&!rows(s.settlements?.planetaryCaptures).some(d=>d.cohortId===c.id))throw new Error('A captured passenger cohort has no retained native disposition.');
 return true;
}
