// Receiving title is not a transit berth. This module owns only bounded legal
// commitments; anatomy, people, work and money stay with their native owners.
import {daughterAt, territorialAccess} from './governance.js';
const rows=x=>Array.isArray(x)?x:[];
const site=(s,id)=>s.sites.find(t=>t.id===id);
export const residencePopulation=(s,id)=>rows(s.settlements?.cohorts).filter(c=>c.location==='site'&&c.siteId===id).reduce((n,c)=>n+c.count,0);
export function residenceOwner(s,id){
 const t=site(s,id);if(!t||t.ruined)return null;
 const d=daughterAt(s,t);if(d)return d.id;
 if(!t.owned&&!t.owner&&(t.lineage||s.lineage?.strategy?.holdings?.includes(id)))return 'mother';
 return t.owned&&t.owner!=='sibling'?'player':null;
}
export function residenceOwnerKey(s,id){const t=site(s,id);return JSON.stringify([residenceOwner(s,id),t?.owner||null]);}
export function motherResidenceCapacity(s,id){
 if(residenceOwner(s,id)!=='mother')return 0;
 return rows(s.lineage?.sites).find(r=>r.siteId===id)?.assets.filter(a=>a.kind==='habitat'&&a.status==='held'&&a.health>=.8).reduce((n,a)=>n+100000,0)||0;
}
export function residenceHostReason(s,id){
 const t=site(s,id),owner=residenceOwner(s,id);
 if(!t?.discovered||t.act!==5||!owner)return 'Choose a known living stellar host with an identifiable owner.';
 if(owner==='mother')return s.late?.mother?.opposed?'Mother refuses residence while explicitly opposed. Restore peaceful terms or choose another real home.':s.late?.mother?.stage==='distant'?'Make actual contact with Mother first.':'';
 const d=daughterAt(s,t);
 if(d){const compact=rows(s.governance?.agreements).some(a=>a.kind==='daughter-compact'&&a.status==='active'&&a.participants.includes(d.id));return !compact||d.grievance>=50?'This daughter declines residence without a functioning compact and tolerable grievances. Her homes remain hers.':d.mandate!=='shelter'?'This daughter is not offering a shelter commitment. Choose another home; her compact does not convey command.':'';}
 if(t.administration==='rule'||s.campaign?.policies?.authority==='rule')return 'Independent residents refuse imposed rule at their receiving home.';
 if(t.owner&&(!territorialAccess(s,t)||(s.campaign?.factions?.[t.owner]?.relation??0)<20))return 'The territorial civic owner must retain an active local agreement and at least 20 relation.';
 return '';
}
export function residenceWavesForCohorts(s,cohorts){
 const orders=new Set(cohorts.map(c=>rows(s.regionalTransport?.passengerReceipts).find(r=>r.id===c.regionalArrivalId)?.orderId).filter(Boolean));
 return rows(s.migrationCampaign?.waves).filter(w=>w.orderId&&orders.has(w.orderId));
}
export function residenceAgreementReason(s,w){
 const a=w.residence;
 if(!a)return 'Agree permanent residence separately from passage and the transit berth.';
 if(a.siteId!==w.destinationId||a.ownerKey!==residenceOwnerKey(s,a.siteId))return 'The destination has changed ownership. Renegotiate with its actual owner or select another eligible home; prior arrivals remain recorded.';
 return residenceHostReason(s,a.siteId);
}
export function migrationResidenceLandingReason(s,id,cohorts,capacity){
 const waves=residenceWavesForCohorts(s,cohorts);if(!waves.length)return '';
 for(const w of waves){const reason=residenceAgreementReason(s,w);if(reason)return reason;if(w.destinationId!==id)return 'These residents agreed to a different home. Renegotiate their receiving destination before landing.';
 const order=rows(s.regionalTransport?.orders).find(o=>o.id===w.orderId),arrived=rows(s.regionalTransport?.passengerReceipts).filter(r=>r.orderId===order?.id),ids=new Set(arrived.map(r=>r.id));
 const linked=rows(s.settlements?.cohorts).filter(c=>ids.has(c.regionalArrivalId)&&c.location!=='lost').reduce((n,c)=>n+c.count,0);
 if(linked>w.people)return 'The linked manifest exceeds this bounded residence agreement.';}
 const incoming=cohorts.reduce((n,c)=>n+c.count,0);
 return residencePopulation(s,id)+incoming>capacity?'The receiving homes no longer fit this manifest. Repair housing, reduce the next wave, or choose another funded home.':'';
}
export function migrationHostedLanding(s,id,cohorts,capacity){
 const owner=residenceOwner(s,id);
 return !!owner&&owner!=='player'&&cohorts.length>0&&residenceWavesForCohorts(s,cohorts).length>0&&cohorts.every(c=>residenceWavesForCohorts(s,[c]).length===1)&&!migrationResidenceLandingReason(s,id,cohorts,capacity);
}
export function motherResidenceRates(s,id){
 const paid=s.migrationCampaign?.hostService?.[id];
 if(!paid||paid.at!==s.elapsed||residenceOwner(s,id)!=='mother')return {service:0,maintenanceFactor:0,settlementUpkeep:0};
 return {service:paid.factor,maintenanceFactor:paid.factor,settlementUpkeep:paid.paidBiomassPerSecond};
}

/** Free exit applies only to the located residents admitted by these terms. */
export function migrationHostedExitPopulation(s,id){
 if(residenceOwner(s,id)==='player')return 0;
 return rows(s.settlements?.cohorts).filter(c=>c.location==='site'&&c.siteId===id&&c.consent==='voluntary'&&residenceWavesForCohorts(s,[c]).some(w=>w.residence?.freeExit&&w.residence.siteId===id)).reduce((n,c)=>n+c.count,0);
}

export function migrationHostedExitCohort(s,c,id){return c.location==='site'&&c.siteId===id&&c.consent==='voluntary'&&residenceWavesForCohorts(s,[c]).some(w=>w.residence?.freeExit&&w.residence.siteId===id);}
