import { withdrawFoodCondition, holdFoodCondition, resolveFoodCondition, foodTreatmentWorkFactor, loseFoodCondition, returnFoodCondition, foodSourceIsolated, foodHolderAdmission } from './food-vulnerability.js';
import { civicWorkforceFraction } from './campaign-strategy.js';
import { regionalScaleApplies, regionalOccupationSupport, regionalDestructionQuote, regionalDestructionReason, regionalDestructionSupport, regionalDestructionSnapshotValid, regionalDestructionTerms } from './region-scale.js';
import { recordLifeAccountOutcome } from './life-account.js';
import { hungerIncorporationDestructionReason, reconcileHungerIncorporationExternalLoss } from './hunger-incorporation.js';
import { hungerMindsDestructionReason } from './hunger-minds.js';
import { campaignFrontiersLandUseReason } from './campaign-frontiers.js';
import { regionalDevelopmentEffects } from './regional-development.js';
import { daughterAt, agreementAccess, territorialAccess, landUseReason } from './governance.js';
import { groupEffects } from './forces.js';
import { institutionsEffects } from './institutions.js';

// Reconstructed government ledger, version 1. Ground escrow is removed at
// reservation, processed once, and permanently recorded in regions[].consumed.
export const DOMINION_TERMS = Object.freeze({
  services: [{ id: 'basic', name: 'Basic protection', energy: 1, biomass: .025 }, { id: 'steady', name: 'Steady services', energy: 2, biomass: .05 }, { id: 'generous', name: 'Generous services', energy: 3, biomass: .1 }],
  extraction: [0, 15, 35, 65],
  autonomy: [{ id: 'command', name: 'Central command', multiplier: .7 }, { id: 'local', name: 'Local administration', multiplier: 1 }, { id: 'independent', name: 'Independent civic authority', multiplier: 1.15 }],
  terms: { cost: 30, duration: 45, energy: 1, attention: 1 },
  appropriate: { cost: 180, duration: 120, energy: 3, attention: 2 },
  repair: { cost: 180, duration: 150, energy: 2, attention: 2 },
  reconcile: { cost: 160, duration: 120, energy: 2, attention: 2, compensation: 100 },
  consume: { cost: 80, duration: 180, energy: 5, attention: 2, maximum: 1200, yield: .8 },
});
const at = (s, id) => s.sites.find(x => x.id === (typeof id === 'string' ? id : id?.id));
const clamp = n => Math.max(0, Math.min(1, n));
const good = () => ({ ok: true });
const bad = message => ({ ok: false, message });
const commanded = (s, t) => t?.owned && !daughterAt(s, t) && t.owner !== 'sibling';
const state = s => s.dominion ||= createDominion();
const blank = () => ({ service: 'steady', extraction: 35, autonomy: 'local', termsAt: null, previousOwner: null, epoch: null, sustained: 0, challenge: 0, challenged: false, consumed: 0, destroyed: false, serviceArrears: 0, serviceBreached: false, repairSeconds: 0, breaches: 0, compensated: 0 });
const region = (s, id) => state(s).regions[id] ||= blank();
const service = r => DOMINION_TERMS.services.find(x => x.id === r?.service) || DOMINION_TERMS.services[1];
export function createDominion() { return { version: 2, serial: 0, jobs: [], regions: {}, offers: [] }; }
export function dominionWork(s) { return s.dominion?.jobs || []; }
export function dominionAttention(s) { return dominionWork(s).reduce((n, j) => n + j.attention, 0); }
export function dominionSiteBusy(s, site) { return dominionWork(s).some(j => j.siteId === (typeof site === 'string' ? site : site?.id)); }
export function dominionLandBusy(s, site) { return dominionWork(s).some(j => j.siteId === (typeof site === 'string' ? site : site?.id) && j.kind === 'consume'); }
export function dominionReservedFeedstock(s, site) { return dominionWork(s).filter(j => j.siteId === (typeof site === 'string' ? site : site?.id) && j.kind === 'consume').reduce((n, j) => n + j.stock - j.processed, 0); }
export function dominionOccupation(s, site) { return (s.forces?.occupations || []).find(o => o.siteId === (typeof site === 'string' ? site : site?.id) && o.actorId === 'player') || null; }
export function dominionServiceDemand(s, site) { const t = at(s, site); return commanded(s, t) && (dominionOccupation(s,t) || s.dominion?.regions[t.id]?.termsAt != null) && t.population > 0 ? service(s.dominion?.regions[t.id]).energy : 0; }
export function dominionBiomassDemand(s, site) { const t = at(s, site); return dominionServiceDemand(s,t) ? service(s.dominion?.regions[t.id]).biomass : 0; }
const civicOwner = (site, region, occupation) => occupation?.previousOwner || region?.previousOwner || site?.owner || null;
// Read only the authoritative civic recipient, before any costly output quote.
export function dominionCivicId(s, site) {
  const t = at(s, site);
  return civicOwner(t, s.dominion?.regions[t?.id], dominionOccupation(s,t));
}
export function dominionIndustry(s, site, api = {}) {
  const t = at(s, site), r = s.dominion?.regions[t?.id], o = dominionOccupation(s,t);
  const civicId = civicOwner(t,r,o);
  const effective = commanded(s,t) && (o || r?.termsAt != null && !r.serviceBreached && territorialAccess(s,t));
  // A historical independence label cannot confer civic consent under occupation.
  const operatingAutonomy = o && r?.autonomy === 'independent' ? 'local' : r?.autonomy;
  const multiplier = effective ? DOMINION_TERMS.autonomy.find(a => a.id === operatingAutonomy)?.multiplier || 1 : 1;
  const total = t && t.population > 0 ? t.industry * .006 * civicWorkforceFraction(s,t.id) * multiplier * (api.regionalDevelopmentEffects||regionalDevelopmentEffects)(s,t).industryMultiplier * (api.institutionsEffects?.(s,t) || institutionsEffects(s,t)).industryMultiplier : 0;
  const share = effective ? (r?.extraction ?? 35) / 100 : 0;
  return { total, player: total * share, civic: total * (1-share), civicId };
}
// One physical deployment gate for legacy districts and current census regions.
function garrison(s,t) { return regionalOccupationSupport(s,t); }

/** Existing passage promises cannot be erased by a shared-treaty side effect.
 * No seizure operation is implemented here; native withdrawal/renegotiation
 * remains the only route to resolve these commitments. */
export function dominionProtectedPassageReason(s,siteId) {
 const t=at(s,siteId),owner=t?.owner||dominionOccupation(s,t)?.previousOwner;
 const protectedAt=id=>{const region=`site:${id}`;return (s.regionalTransport?.orders||[]).some(o=>o.kind==='evacuate'&&(o.fromId===region||o.toId===region)&&!['cancelled','complete','completed'].includes(o.status))||(s.regionalTransport?.voyages||[]).some(v=>(v.fromId===region||v.toId===region)&&v.people>0)||(s.settlements?.programs||[]).some(p=>p.siteId===id&&['building','active','breached'].includes(p.status));};
 const shared=(s.sites||[]).some(other=>protectedAt(other.id)&&(other.id===t?.id||owner&&(other.owner===owner||(s.governance?.agreements||[]).some(a=>a.status==='active'&&a.participants?.includes(owner)&&a.siteIds?.includes(other.id)))));
 return shared?'Existing committed civilian passage or settlement rights are protected. Resolve their native withdrawal or complete the commitment; conquest cannot bypass them by revoking shared access.':'';
}
function reason(s,kind,t,api={}) {
  if(kind==='consume'&&!foodHolderAdmission(s,`dominion:dominion-${(s.dominion?.serial||0)+1}`))return 'Resolve an existing held-food batch before reserving more food.';
  if(kind==='consume'&&t&&foodSourceIsolated(s,`site:${t.id}:ecology`))return 'This food source is isolated. Reopen it before committing consumption.';
  const coexistence=api.coexistenceGuard?.(s,`dominion-${kind}`,{siteId:t?.id,confirm:true});if(coexistence)return coexistence;
  if (!t?.discovered || !commanded(s,t)) return 'Choose a discovered rooted region under your own command.';
  const authority = api.authorityReason?.(s,t); if (authority) return authority;
  if (s.ending) return 'This life has ended.';
  if (kind === 'appropriate') {
    const passage=dominionProtectedPassageReason(s,t?.id);if(passage)return passage;
    if (dominionOccupation(s,t)) return 'This region is already occupied.';
    if ((s.forces?.groups||[]).some(g=>g.actorId!=='player'&&g.location?.kind==='site'&&g.location.siteId===t.id&&g.capital?.length>0&&g.readiness>=.35&&groupEffects(s,t,g.actorId).defense>0)) return 'Actual defending formations remain here. Resolve them through supplied native operations before claiming coerced submission.';
    if (!t.owner || !s.campaign.factions[t.owner] || t.population <= 0 || t.industry <= 0) return 'Appropriation needs actual inhabited civic industry.';
    if (!garrison(s,t).supplied) return garrison(s,t).reason || 'Station a supplied local garrison strong enough to hold this region.';
  }
  if (kind === 'repair' && (!dominionOccupation(s,t) || !(s.regionalDevelopment?.regions?.[t.id]?.infrastructure < .95))) return 'Repair requires an actual occupied region with damaged infrastructure.';
  if (kind === 'repair' && !garrison(s,t).supplied) return 'Maintain a supplied local garrison during occupied repairs.';
  if (kind === 'reconcile' && (!dominionOccupation(s,t) || !s.campaign.factions[dominionOccupation(s,t).previousOwner])) return 'There is no prior civic owner to restore here.';
  if (kind === 'terms' && dominionOccupation(s,t) && !garrison(s,t).supplied) return garrison(s,t).reason || 'Keep an actual supplied local garrison while imposing occupied terms.';
  if (kind === 'terms' && !(dominionOccupation(s,t) || territorialAccess(s,t))) return 'Negotiate civic access or establish actual local control first.';
  if (kind === 'consume') {
    const scale = regionalDestructionReason(s,t); if(scale)return scale;
    const inhabited = (api.hungerMindsDestructionReason || hungerMindsDestructionReason)(s, t) || (api.hungerIncorporationDestructionReason || hungerIncorporationDestructionReason)(s, t);
    if (inhabited) return inhabited;
    const habitat=campaignFrontiersLandUseReason(s,t,'consume');if(habitat)return habitat;
    if (!dominionOccupation(s,t)) { const rights = landUseReason(s,t,'consume'); if (rights) return rights; }
    if (t.lineage && !s.late?.mother?.parley) return 'Mother has not granted rights to consume this lineage holding.';
    if ((s.settlements?.programs || []).some(p => p.siteId === t.id && ['building','active','breached'].includes(p.status))) return 'Resolve the local collective settlement commitment first.';
  }
  return '';
}
export function dominionProjectReason(s,j,api={}) { const t=at(s,j.siteId); if(t?.owner!==j.originOwner || (dominionOccupation(s,t)?.establishedAt ?? null)!==j.occupationAt)return 'Local authority changed after this commitment was funded.'; if(j.kind==='terms'&&dominionOccupation(s,t)&&j.terms.autonomy==='independent')return 'Independent civic authority requires paid reconciliation first. Cancel this unfinished commitment to recover its unused work, then reconcile and negotiate civic terms.'; const scale=['consume','appropriate','repair'].includes(j.kind)&&j.regionalScale&&t.population>j.regionalScale.population?'New residents arrived after this regional work was funded. Cancel and review the changed scope.':j.kind==='consume'?regionalDestructionReason(s,t,j):'';if(scale)return scale;const basic=reason(s,j.kind,t,api);return basic || (j.kind==='terms'&&j.offerId?consentReason(s,j):''); }
// Civic institutions retain decision authority over their industrial share.
export const CIVIC_TERM_PROFILES = Object.freeze({
  cities: { service: 'steady', extraction: 15, autonomy: 'independent', name: 'The elected councils protect local leadership and dependable utilities.' },
  combine: { service: 'basic', extraction: 35, autonomy: 'local', name: 'The manufacturers trade a larger production share for compensated local administration.' },
  directorate: { service: 'steady', extraction: 35, autonomy: 'local', name: 'The Directorate requires maintained civic administration and survival services.' },
  renewal: { service: 'generous', extraction: 15, autonomy: 'independent', name: 'Renewal requires generous ecological services and independent community decisions.' },
});
const serviceRank=id=>DOMINION_TERMS.services.findIndex(x=>x.id===id);
const sameTerms=(a,b)=>a.service===b.service&&a.extraction===b.extraction&&a.autonomy===b.autonomy;
const validTerms=t=>t&&DOMINION_TERMS.services.some(x=>x.id===t.service)&&DOMINION_TERMS.extraction.includes(t.extraction)&&DOMINION_TERMS.autonomy.some(x=>x.id===t.autonomy);
function burdenHistory(s,t){
 const witnessed=(s.governance?.agreements||[]).filter(a=>a.participants?.includes(t.owner)).reduce((n,a)=>n+(a.status==='breached'?1:0)+(a.history||[]).filter(h=>h.text==='The agreed compensation is paid; the participants resume their terms.').length,0);
 // Governance bounds old narrative history. A recorded negotiation retains the already witnessed count.
 const remembered=Math.max(0,...(s.dominion?.offers||[]).filter(o=>o.civicId===t.owner).map(o=>o.agreementBreaches));
 return {serviceBreaches:s.dominion?.regions[t.id]?.breaches||0,agreementBreaches:Math.max(witnessed,remembered)};
}
export function civicTermsResponse(s,site,requested,rulesVersion=2){
 const t=at(s,site),profile=CIVIC_TERM_PROFILES[t?.owner],r=s.dominion?.regions[t?.id],history=t?burdenHistory(s,t):{serviceBreaches:0,agreementBreaches:0},breaches=history.serviceBreaches+history.agreementBreaches;
 const result={response:'refuse',terms:requested?{...requested}:null,compensation:0,duration:45,...history,reason:''};
 if(!profile||!validTerms(requested)){result.reason='No civic institution can accept this proposal.';return result;}
 if(!territorialAccess(s,t)){result.reason='Restore a genuine civic access agreement before asking for a change.';return result;}
 if((s.campaign.factions[t.owner]?.relation||0)<0){result.reason='The institution refuses new concessions while relations are hostile. Repair the relationship first.';return result;}
 if(r?.serviceBreached){result.reason='Restore the currently promised services for 60 continuous seconds before requesting new concessions.';return result;}
 if(t.owner==='renewal'&&requested.autonomy==='command'&&requested.extraction===65){result.reason='Renewal refuses centralized extraction of most community production. Offer independent authority or a smaller claim before negotiations can begin.';return result;}
 if(t.owner==='directorate'&&requested.autonomy==='command'&&breaches){result.reason='The Directorate refuses central command after broken obligations endangered civic continuity. Propose local or independent administration.';return result;}
 const maxExtraction=breaches?15:profile.extraction,minService=breaches?'generous':profile.service,autonomy=breaches?'independent':profile.autonomy;
 result.terms={service:serviceRank(requested.service)<serviceRank(minService)?minService:requested.service,extraction:Math.min(requested.extraction,maxExtraction),autonomy:requested.autonomy==='command'||autonomy==='independent'?'independent':requested.autonomy};
 if(rulesVersion>=2&&result.terms.autonomy==='independent')result.terms.extraction=Math.min(15,result.terms.extraction);
 result.response=sameTerms(requested,result.terms)?'accept':'counter';result.compensation=result.terms.extraction*2+(result.terms.autonomy==='local'?20:0)+Math.min(20,breaches)*30;result.duration=45+Math.min(20,breaches)*15;
 result.reason=profile.name+(rulesVersion>=2&&result.terms.autonomy==='independent'?' Independent civic authority retains at least 85% of its production; new independent terms permit at most 15% extraction.':'')+(breaches?` ${breaches} remembered breach${breaches===1?'':'s'} require stronger services, independent authority and additional compensation.`:'')+(result.response==='counter'?' It offers these specific alternative terms; your proposal has not changed local policy.':' It accepts these terms, subject to funded work and continuing access.');return result;
}
function consentReason(s,j){
 const offer=s.dominion.offers.find(o=>o.id===j.offerId),t=at(s,j.siteId);
 if(!offer||offer.status!=='funded'||offer.jobId!==j.id||offer.civicId!==t.owner||!sameTerms(offer.terms,j.terms))return 'Restore the exact civic agreement bound to this paid project.';
 const current=civicTermsResponse(s,t,offer.terms,offer.rulesVersion??1);
 return current.response!=='accept'||current.compensation!==offer.compensation||current.duration!==offer.duration?current.reason||'Civic conditions changed; cancel or repair the original commitment.':'';
}
function fundTermsOffer(s,offer,api){
 const t=at(s,offer.siteId),problem=reason(s,'terms',t,api);if(problem)return bad(problem);
 if(offer.status!=='offered'||offer.response==='refuse'||offer.civicId!==t.owner||dominionOccupation(s,t))return bad('This exact civic offer is no longer available.');
 if(dominionSiteBusy(s,t))return bad('Finish or cancel existing local work first.');
 const review=civicTermsResponse(s,t,offer.terms,offer.rulesVersion??1);if(review.response!=='accept'||review.compensation!==offer.compensation||review.duration!==offer.duration)return bad('Conditions changed. Request a fresh civic proposal before committing material.');
 if((s.projects||[]).some(j=>j.siteId===t.id&&['delegate','city'].includes(j.kind))||api.descendantsSiteBusy?.(s,t.id)||api.mobilitySiteBusy?.(s,t.id))return bad('Resolve the existing local transition first.');
 const cost=30+offer.compensation;if(t.biomass<cost)return bad(`Keep ${cost} biomass here: 30 work fee plus ${offer.compensation} civic compensation.`);
 if(api.attention&&api.usedAttention&&api.usedAttention(s)+1>api.attention(s))return bad('Free one attention for this negotiation.');
 const j={id:`dominion-${++s.dominion.serial}`,kind:'terms',siteId:t.id,progress:0,duration:offer.duration,energy:1,attention:1,cost,compensation:offer.compensation,stock:0,processed:0,startedAt:s.elapsed,originOwner:t.owner,occupationAt:null,terms:{...offer.terms},offerId:offer.id,legacyTerms:false};
 t.biomass-=cost;s.stats.spent+=cost;s.dominion.jobs.push(j);offer.status='funded';offer.jobId=j.id;return {ok:true,message:'The institution accepts the exact proposal. Work and compensation are now funded locally; old terms remain until supplied completion.'};
}
function breakAgreements(s,t) {
  for (const a of s.governance?.agreements || []) if (a.status === 'active' && (a.siteIds?.includes(t.id) || a.participants?.includes(t.owner))) {
    a.status = 'breached'; a.breach = `Forced appropriation of ${t.name}.`;
    if (a.kind === 'access' && s.campaign.factions[a.participants[1]]) s.campaign.factions[a.participants[1]].treaty = false;
    a.history?.push({ time:s.elapsed,text:a.breach });
  }
}
/** Shared pure exact proposal/acceptance quote; no offer, region or job is created. */
export function dominionTermsActionQuote(s,action,p={},api={}) {
 if(['dominion-reconcile','dominion-consume','dominion-appropriate','dominion-repair'].includes(action)){
  const kind=action.slice('dominion-'.length),t=at(s,p.siteId||s.selectedSite),d=['consume','appropriate','repair'].includes(kind)?regionalDestructionQuote(s,t,DOMINION_TERMS[kind]):DOMINION_TERMS[kind],selected=p.terms||p,terms={service:selected.service??'steady',extraction:selected.extraction??35,autonomy:selected.autonomy??'local'};
  let problem=!s.dominion?'The native government ledger is unavailable.':reason(s,kind,t,api);
  if(!problem&&dominionSiteBusy(s,t))problem='Finish or cancel this region’s existing government work first.';
  if(!problem&&((s.projects||[]).some(j=>j.siteId===t.id&&['delegate','city'].includes(j.kind))||api.descendantsSiteBusy?.(s,t.id)||api.mobilitySiteBusy?.(s,t.id)))problem='Resolve the existing local body or civic transition first.';
  if(!problem&&['consume','appropriate'].includes(kind)&&p.confirm!==true)problem='Confirm the local seizure or irreversible destruction explicitly.';
  if(!problem&&(!DOMINION_TERMS.services.some(x=>x.id===terms.service)||!DOMINION_TERMS.extraction.includes(terms.extraction)||!DOMINION_TERMS.autonomy.some(x=>x.id===terms.autonomy)))problem='Choose valid local service, extraction, and autonomy terms.';
  if(!problem&&t.biomass<d.cost)problem=`Keep ${d.cost} biomass in this exact region.`;
  if(!problem&&api.attention&&api.usedAttention&&api.usedAttention(s)+d.attention>api.attention(s))problem='Free the attention needed for this local project.';
  if(!problem&&kind==='consume'&&t.feedstock<=0)problem='No finite ground stock remains to consume.';
  return {ok:!problem,reason:problem,message:problem,siteId:t?.id||null,cost:d.cost,duration:d.duration,terms,operation:kind,...(kind==='consume'?{capacity:regionalDestructionSupport(s,t)}:{})};
 }
 if(!['dominion-terms','dominion-accept'].includes(action))return null;
 const offer=action==='dominion-accept'?(s.dominion?.offers||[]).find(o=>o.id===p.id):null,t=at(s,offer?.siteId||p.siteId||s.selectedSite),selected=p.terms||p,terms=offer?{...offer.terms}:{service:selected.service??'steady',extraction:selected.extraction??35,autonomy:selected.autonomy??'local'};
 const imposed=!!dominionOccupation(s,t),cost=action==='dominion-accept'?30+(offer?.compensation||0):imposed?30:0;
 let problem=!s.dominion?'The native government ledger is unavailable.':action==='dominion-accept'&&!offer?'Choose an actual civic offer.':reason(s,'terms',t,api);
 if(!problem&&dominionSiteBusy(s,t))problem='Finish or cancel this region’s existing government work first.';
 if(!problem&&((s.projects||[]).some(j=>j.siteId===t.id&&['delegate','city'].includes(j.kind))||api.descendantsSiteBusy?.(s,t.id)||api.mobilitySiteBusy?.(s,t.id)))problem='Resolve the existing local body or civic transition first.';
 if(!problem&&(!DOMINION_TERMS.services.some(x=>x.id===terms.service)||!DOMINION_TERMS.extraction.includes(terms.extraction)||!DOMINION_TERMS.autonomy.some(x=>x.id===terms.autonomy)))problem='Choose valid local service, extraction, and autonomy terms.';
 if(!problem&&imposed&&terms.autonomy==='independent')problem='Independent civic authority requires paid reconciliation first. Reconcile this occupation, restore civic access, then propose negotiated terms.';
 if(!problem&&offer&&(offer.status!=='offered'||offer.response==='refuse'||offer.civicId!==t.owner||imposed))problem='This exact civic offer is no longer available.';
 if(!problem&&offer){const review=civicTermsResponse(s,t,offer.terms,offer.rulesVersion??1);if(review.response!=='accept'||review.compensation!==offer.compensation||review.duration!==offer.duration)problem='Conditions changed. Request a fresh civic proposal before committing material.';}
 if(!problem&&cost>0&&t.biomass<cost)problem=`Keep ${cost} biomass in this exact region for the work and any civic compensation.`;
 if(!problem&&cost>0&&api.attention&&api.usedAttention&&api.usedAttention(s)+1>api.attention(s))problem='Free one attention for this negotiation.';
 return {ok:!problem,reason:problem,message:problem,siteId:t?.id||null,cost,terms,offerId:offer?.id||null,operation:offer?'accept':imposed?'impose':'propose',duration:offer?.duration||45};
}
export function dominionAction(s, action, p={}, api={}) {
  if(typeof action!=='string'||!action.startsWith('dominion-'))return null;
  state(s);const quote=dominionTermsActionQuote(s,action,p,api);if(quote&&!quote.ok)return bad(quote.reason);
  state(s); const kind = action.replace(/^dominion-/, '');
  if(['accept','decline'].includes(kind)){const offer=s.dominion.offers.find(o=>o.id===p.id);if(!offer)return bad('Choose an actual civic offer.');if(kind==='accept')return fundTermsOffer(s,offer,api);if(!['offered','refused'].includes(offer.status))return bad('Cancel paid work through its project instead.');offer.status='declined';return good();}
  if (kind === 'cancel') {
    const j = s.dominion.jobs.find(x => x.id === (p.id || p.jobId)); if (!j) return bad('Choose an active local government project.');
    const t = at(s,j.siteId); if (!commanded(s,t)) return bad('Lost reserves cannot be recovered remotely.');
    const refund = (j.cost-j.compensation)*(1-j.progress/j.duration)+j.compensation;
    t.biomass += refund; s.stats.recovered += refund;
    if (j.kind === 'consume') {returnFoodCondition(s,`dominion:${j.id}`,`site:${t.id}:ecology`,j.stock-j.processed,j.stock-j.processed);t.feedstock += j.stock-j.processed;}
    const offer=s.dominion.offers.find(o=>o.id===j.offerId);if(offer)offer.status='cancelled';
    s.dominion.jobs = s.dominion.jobs.filter(x=>x!==j); return good();
  }
  if (!Object.hasOwn(DOMINION_TERMS,kind) || !['terms','appropriate','reconcile','consume','repair'].includes(kind)) return bad('Unknown government instruction.');
  const t=at(s,p.siteId || s.selectedSite), d=['consume','appropriate','repair'].includes(kind)?regionalDestructionQuote(s,t,DOMINION_TERMS[kind]):DOMINION_TERMS[kind], problem=reason(s,kind,t,api);
  if(problem)return bad(problem);
  if(dominionSiteBusy(s,t))return bad('Finish or cancel this region’s existing government work first.');
  if ((s.projects || []).some(j=>j.siteId===t.id && ['delegate','city'].includes(j.kind)) || api.descendantsSiteBusy?.(s,t.id) || api.mobilitySiteBusy?.(s,t.id)) return bad('Resolve the existing local body or civic transition first.');
  if(['appropriate','consume'].includes(kind)&&p.confirm!==true)return bad('Confirm the local seizure or irreversible destruction explicitly.');
  const selected=p.terms || p;const terms={service:selected.service ?? 'steady',extraction:selected.extraction ?? 35,autonomy:selected.autonomy ?? 'local'};
  if(!DOMINION_TERMS.services.some(x=>x.id===terms.service)||!DOMINION_TERMS.extraction.includes(terms.extraction)||!DOMINION_TERMS.autonomy.some(x=>x.id===terms.autonomy))return bad('Choose valid local service, extraction, and autonomy terms.');
  if(kind==='terms'&&dominionOccupation(s,t)&&terms.autonomy==='independent')return bad('Independent civic authority requires paid reconciliation first. Reconcile this occupation, restore civic access, then propose negotiated terms.');
  if(kind==='terms'&&!dominionOccupation(s,t)){
    const reply=civicTermsResponse(s,t,terms),offer={rulesVersion:2,id:`civic-offer-${++s.dominion.serial}`,siteId:t.id,civicId:t.owner,requested:{...terms},terms:reply.terms,response:reply.response,status:reply.response==='refuse'?'refused':'offered',compensation:reply.compensation,duration:reply.duration,serviceBreaches:reply.serviceBreaches,agreementBreaches:reply.agreementBreaches,createdAt:s.elapsed,jobId:null,reason:reply.reason};
    s.dominion.offers=s.dominion.offers.filter(o=>o.siteId!==t.id);s.dominion.offers.push(offer);region(s,t.id);return {ok:true,message:reply.reason,offerId:offer.id,response:reply.response};
  }
  if(t.biomass<d.cost)return bad(`Keep ${d.cost} biomass in this exact region.`);
  if(api.attention&&api.usedAttention&&api.usedAttention(s)+d.attention>api.attention(s))return bad('Free the attention needed for this local project.');
  const stock=kind==='consume'?Math.min(d.maximum,t.feedstock):0;
  if(kind==='consume'&&stock<=0)return bad('No finite ground stock remains to consume.');
  t.biomass-=d.cost;s.stats.spent+=d.cost;t.feedstock-=stock;
  const j={id:`dominion-${++s.dominion.serial}`,kind,siteId:t.id,progress:0,duration:d.duration,energy:d.energy,attention:d.attention,cost:d.cost,compensation:d.compensation||0,stock,processed:0,startedAt:s.elapsed,originOwner:t.owner ?? null,occupationAt:dominionOccupation(s,t)?.establishedAt ?? null,terms,offerId:null,legacyTerms:false,...(d.regionalScale?{regionalScale:d.regionalScale}:{})};
  if(stock)holdFoodCondition(s,`dominion:${j.id}`,withdrawFoodCondition(s,`site:${t.id}:ecology`,stock,t.feedstock+stock));s.dominion.jobs.push(j);region(s,t.id);return good();
}
function complete(s,j,api) {
  const t=at(s,j.siteId),r=region(s,t.id);
  if(j.kind==='terms'){Object.assign(r,j.terms,{termsAt:s.elapsed});if(j.offerId){const offer=s.dominion.offers.find(o=>o.id===j.offerId);offer.status='completed';s.campaign.factions[offer.civicId].biomass+=j.compensation;s.campaign.factions[offer.civicId].earned=(s.campaign.factions[offer.civicId].earned||0)+j.compensation;r.compensated+=j.compensation;}}
  if(j.kind==='repair') {
    const infrastructure=s.regionalDevelopment?.regions?.[t.id];
    if(infrastructure)infrastructure.infrastructure=Math.min(1,infrastructure.infrastructure+.35);
    api.note?.(s,`${t.name}'s paid crews restore damaged infrastructure. Lost residents, destroyed industry and ecological damage are not recreated.`);
  }
  if(j.kind==='appropriate') {
    const previousOwner=t.owner;breakAgreements(s,t);t.administration='rule';
    s.forces.occupations.push({siteId:t.id,actorId:'player',previousOwner,resistance:35,establishedAt:s.elapsed});
    Object.assign(r,{previousOwner,epoch:s.elapsed,sustained:0,challenge:0,challenged:false,autonomy:'command'});
    s.campaign.factions[previousOwner].relation=Math.max(-100,s.campaign.factions[previousOwner].relation-40);
  }
  if(j.kind==='reconcile') {
    const o=dominionOccupation(s,t);t.owner=o.previousOwner;delete t.administration;
    s.campaign.factions[t.owner].biomass+=j.compensation;
    s.forces.occupations=s.forces.occupations.filter(x=>x!==o);
    Object.assign(r,{previousOwner:t.owner,epoch:null,sustained:0,challenge:0,challenged:false,autonomy:'independent',extraction:0});
    api.conflictWorkCompleted?.(s, 'reconcile', j);
  }
  if(j.kind==='consume') {
    const population=t.population;t.population=0;t.industry=0;t.owner=null;r.destroyed=true;
    s.forces.occupations=s.forces.occupations.filter(o=>o.siteId!==t.id);delete t.administration;
    for(const c of s.settlements?.cohorts || [])if(c.location==='site'&&c.siteId===t.id)c.location='lost';
    if(t.id==='metropolis'&&s.campaign.city)s.campaign.city.population=0;
    if (population > 0) {
      const ref = { sourceSystem: 'dominion', sourceId: j.id, eventId: 'destruction' };
      const recorded = (api.recordLifeAccountOutcome || recordLifeAccountOutcome)(s, { ...ref, at: s.elapsed, siteId: t.id, domainId: null, outcome: 'destroyed', people: population, coercive: true, legacyLossRef: null });
      if (!recorded?.ok) return recorded || bad('The destructive outcome could not be recorded.');
      const reconciled = (api.reconcileHungerIncorporationExternalLoss || reconcileHungerIncorporationExternalLoss)(s, ref, null, api);
      if (!reconciled?.ok) return reconciled || bad('The actual civilian loss could not be reconciled.');
    }
    api.note?.(s,`${t.name} is consumed. ${population.toLocaleString('en-US')} remaining lives and its industry are destroyed; people never become bonus biomass.`,'warning');
  }
  api.dominionCampaignsNativeCompleted?.(s,j);
  if(['terms','reconcile'].includes(j.kind))api.coexistenceOccupationNativeCompleted?.(s,j);
  if(j.kind==='terms')api.contestedStrategyNativeCompleted?.(s,'terms',j);
  return good();
}
function finishConsumption(s, j, api) {
  const scale = regionalDestructionReason(s,at(s,j.siteId),j); if(scale)return bad(scale);
  const c = structuredClone(s), cj = c.dominion.jobs.find(x => x.id === j.id), t = at(c, j.siteId), messages = [];
  cj.progress = cj.duration;
  const amount = cj.stock - cj.processed; cj.processed = cj.stock; region(c, t.id).consumed += amount;
  const food=resolveFoodCondition(c,{holderKey:`dominion:${cj.id}`,rawKg:amount,massBefore:amount,baseUsableKg:amount*.8,digestorId:`site:${t.id}`,siteId:t.id},api.foodVulnerabilityApi||api),output=food.usableKg;api.recordHarvestOutput?.(c,t,output);t.biomass+=output;c.stats.gathered+=output;c.totalGathered+=output;
  const result = complete(c, cj, { ...api, note: (_s, ...args) => messages.push(args) });
  if (!result.ok) return result;
  const original = at(s, j.siteId); Object.assign(original, t); delete original.administration;
  Object.assign(j, cj); Object.assign(region(s, t.id), region(c, t.id));
  Object.assign(s.stats, c.stats); s.totalGathered = c.totalGathered;
  if (t.id === 'metropolis' && s.campaign.city) s.campaign.city.population = c.campaign.city.population;
  s.forces.occupations = s.forces.occupations.filter(o => o.siteId !== t.id);
  for (const cohort of s.settlements?.cohorts || []) if (cohort.location === 'site' && cohort.siteId === t.id) cohort.location = 'lost';
  if (s.fleet) s.fleet.harvestReserves = c.fleet.harvestReserves;
  s.lifeAccount = c.lifeAccount; if(c.foodVulnerability)s.foodVulnerability=c.foodVulnerability; if (c.hungerIncorporation) s.hungerIncorporation = c.hungerIncorporation;
  for (const args of messages) api.note?.(s, ...args);
  return good();
}
export function dominionTick(s,f,dt,api={}) {
  if(!s.dominion||s.ending)return;
  const openingOccupations=new Set(s.forces?.occupations || []),openingTerms=new Set(Object.entries(s.dominion.regions).filter(([,r])=>r.termsAt!==null).map(([id])=>id));
  for(const j of [...s.dominion.jobs]) {
    const t=at(s,j.siteId);if(!commanded(s,t)){dominionLostSite(s,t,api);continue;}
    if(dominionProjectReason(s,j,api))continue;
    const delta=Math.min(j.duration-j.progress,dt*clamp(f?.dominionRates?.[j.id]?.rate||0)*(j.kind==='consume'?foodTreatmentWorkFactor(s,`site:${t.id}`):1));
    if (j.kind === 'consume' && j.progress + delta >= j.duration) {
      const result = finishConsumption(s, j, api);
      if (!result.ok) { j.blockedReason = result.message || 'The destructive outcome could not be recorded.'; continue; }
      s.dominion.jobs = s.dominion.jobs.filter(x => x !== j); continue;
    }
    delete j.blockedReason; j.progress+=delta;
    if(j.kind==='consume') {
      const processed=j.stock*j.progress/j.duration,amount=processed-j.processed;j.processed=processed;region(s,t.id).consumed+=amount;
      const food=resolveFoodCondition(s,{holderKey:`dominion:${j.id}`,rawKg:amount,massBefore:j.stock-j.processed+amount,baseUsableKg:amount*.8,digestorId:`site:${t.id}`,siteId:t.id},api.foodVulnerabilityApi||api),output=food.usableKg;api.recordHarvestOutput?.(s,t,output);t.biomass+=output;s.stats.gathered+=output;s.totalGathered+=output;
    }
    if(j.progress>=j.duration){complete(s,j,api);s.dominion.jobs=s.dominion.jobs.filter(x=>x!==j);}
  }
  for(const t of s.sites) {
    const r=s.dominion.regions[t.id],o=dominionOccupation(s,t);if(!r&&!o)continue;
    const record=r||region(s,t.id);
    if(!o&&openingTerms.has(t.id)&&record.termsAt!==null&&commanded(s,t)&&t.owner&&t.population>0){
      const supplied=f?.siteRates?.[t.id],fulfilled=supplied?.service>=.999&&(supplied.dominionUpkeep??supplied.dominionSupport??0)+1e-9>=dominionBiomassDemand(s,t);
      if(fulfilled){record.serviceArrears=Math.max(0,record.serviceArrears-dt);record.repairSeconds=Math.min(60,record.repairSeconds+dt);if(record.repairSeconds>=60)record.serviceBreached=false;}
      else{record.serviceArrears=Math.min(120,record.serviceArrears+dt);record.repairSeconds=0;if(record.serviceArrears>=120&&!record.serviceBreached){record.serviceBreached=true;record.breaches++;api.note?.(s,`${t.name}'s civic institution suspends extraction after sustained service failure. Restore the promised service to renew the production split.`,'warning');}}
    }

    if(!o||!commanded(s,t)||t.administration!=='rule'){record.epoch=null;record.sustained=0;record.challenge=0;record.challenged=false;continue;}
    if(record.epoch!==o.establishedAt){record.epoch=o.establishedAt;record.sustained=0;record.challenge=0;record.challenged=false;record.previousOwner=o.previousOwner;}
    if(!openingOccupations.has(o))continue;
    const supplied=supportedOccupation(s,t,f);
    if(!supplied){
      record.sustained=0;
      // Supply lapses interrupt unfinished proof, but cannot erase a challenge
      // already contained in this occupation. Losing its authority/epoch above
      // clears that history; live qualification still needs 180 supplied seconds.
      if(!record.challenged)record.challenge=0;
      continue;
    }
    // A live challenge raises resistance itself. Keep that one attempt while
    // physical support holds, but earn live qualification only under control.
    record.sustained=o.resistance<=60?Math.min(180,record.sustained+dt):0;
    if(!record.challenged&&(record.challenge>0||record.sustained>=60)){
      if(!record.challenge){o.resistance=Math.min(100,o.resistance+20);api.note?.(s,`Residents at ${t.name} organize a challenge to your rule. Only continuing supplied control can contain it.`,'warning');}
      record.challenge=Math.min(120,record.challenge+dt);
      if(record.challenge>=120&&o.resistance<=60)record.challenged=true;
    }
  }
}
function supportedOccupation(s,t,f) {
  const o=dominionOccupation(s,t),r=f?.siteRates?.[t.id];
  return !!o&&commanded(s,t)&&t.administration==='rule'&&t.population>0&&t.industry>0&&garrison(s,t).supplied&&t.health>=.8&&!!r&&r.service>=.999&&r.maintenanceFactor>=.999&&(r.dominionUpkeep??r.dominionSupport??0)+1e-9>=dominionBiomassDemand(s,t);
}
export function dominionQualification(s,f={}) {
  const regions=s.sites.filter(t=>supportedOccupation(s,t,f)&&dominionOccupation(s,t).resistance<=60&&s.dominion?.regions[t.id]?.epoch===dominionOccupation(s,t).establishedAt&&s.dominion.regions[t.id].sustained>=180);
  const challenged=regions.some(t=>s.dominion.regions[t.id].challenged),qualified=regions.length>=3&&challenged;
  return {qualified,qualifiedCount:regions.length,requiredCount:3,evidence:{sites:regions.map(t=>t.id),challenged},reason:qualified?'':'Sustain three supplied, inhabited productive occupations with controlled resistance, and contain a real local challenge.'};
}
export function dominionLostSite(s,site) {
  const id=typeof site==='string'?site:site?.id;
  for(const offer of s.dominion?.offers||[])if(offer.siteId===id&&['offered','funded'].includes(offer.status))offer.status='lost';
  for(const j of dominionWork(s).filter(j=>j.siteId===id)){loseFoodCondition(s,`dominion:${j.id}`,j.stock-j.processed,j.stock-j.processed);s.stats.lost+=(j.cost-j.compensation)*(1-j.progress/j.duration)+j.compensation+j.stock-j.processed;region(s,id).consumed+=j.stock-j.processed;}
  if(s.dominion){s.dominion.jobs=s.dominion.jobs.filter(j=>j.siteId!==id);const r=s.dominion.regions[id];if(r)Object.assign(r,{epoch:null,sustained:0,challenge:0,challenged:false});}
}
export function dominionView(s,api={},f={}) {
  return {terms:DOMINION_TERMS,offers:structuredClone(s.dominion?.offers||[]),qualification:dominionQualification(s,f),jobs:dominionWork(s).map(j=>({...structuredClone(j),siteName:at(s,j.siteId)?.name,workRate:f.dominionRates?.[j.id]?.rate||0,reason:dominionProjectReason(s,j,api)||j.blockedReason||''})),regions:s.sites.filter(t=>t.discovered&&(t.population>0||s.dominion?.regions[t.id])).map(t=>({siteId:t.id,name:t.name,...(s.dominion?.regions[t.id]||blank()),occupation:dominionOccupation(s,t),civicProfile:CIVIC_TERM_PROFILES[t.owner]||null,authorityNote:dominionOccupation(s,t)&&s.dominion?.regions[t.id]?.autonomy==='independent'?'Historical independent terms remain recorded, but this region is occupied: effective local administration has no independent productivity premium. Paid reconciliation must restore civic authority before new independent terms can be negotiated.':'',industry:dominionIndustry(s,t,api),garrison:garrison(s,t),consumeQuote:{...regionalDestructionQuote(s,t,DOMINION_TERMS.consume),capacity:regionalDestructionSupport(s,t)},actions:Object.fromEntries(['terms','appropriate','reconcile','consume'].map(kind=>[kind,reason(s,kind,t,api)||(dominionSiteBusy(s,t)?'Finish existing local government work.':'')]))}))};
}
export function restoreDominion(raw,s,legacy=false,upgradeV1=false) {
  if(legacy)return createDominion();
  const fail=()=>{throw new Error('Invalid government ledger.');};
  const shape=(o,keys)=>{if(!o||typeof o!=='object'||Array.isArray(o)||Object.keys(o).length!==keys.length||keys.some(k=>!Object.hasOwn(o,k)))fail();};
  const number=(n,max=1e12)=>{if(typeof n!=='number'||!Number.isFinite(n)||n<0||n>max)fail();return n;};
  if(upgradeV1&&raw?.version===1){
    shape(raw,['version','serial','jobs','regions']);if(!Array.isArray(raw.jobs)||!raw.regions||Array.isArray(raw.regions))fail();
    const oldRegionKeys=['service','extraction','autonomy','termsAt','previousOwner','epoch','sustained','challenge','challenged','consumed','destroyed'];
    const oldJobKeys=['id','kind','siteId','progress','duration','energy','attention','cost','compensation','stock','processed','startedAt','originOwner','occupationAt','terms'];
    for(const r of Object.values(raw.regions))shape(r,oldRegionKeys);for(const j of raw.jobs)shape(j,oldJobKeys);
    const migrated={version:2,serial:raw.serial,regions:Object.fromEntries(Object.entries(raw.regions).map(([id,r])=>[id,{...blank(),...structuredClone(r)}])),jobs:raw.jobs.map(j=>({...structuredClone(j),offerId:null,legacyTerms:j.kind==='terms'&&j.occupationAt===null})),offers:[]};
    return restoreDominion(migrated,s,false,false);
  }
  shape(raw,['version','serial','jobs','regions','offers']);if(raw.version!==2||!Number.isSafeInteger(raw.serial)||raw.serial<0||!Array.isArray(raw.jobs)||raw.jobs.length>s.sites.length||!raw.regions||Array.isArray(raw.regions)||!Array.isArray(raw.offers)||raw.offers.length>s.sites.length)fail();
  const out=createDominion();out.serial=raw.serial;
  for(const [id,r] of Object.entries(raw.regions)) {
    if(!at(s,id))fail();shape(r,Object.keys(blank()));
    if(!DOMINION_TERMS.services.some(x=>x.id===r.service)||!DOMINION_TERMS.extraction.includes(r.extraction)||!DOMINION_TERMS.autonomy.some(x=>x.id===r.autonomy)||r.previousOwner!==null&&r.previousOwner!=='sibling'&&!s.campaign.factions[r.previousOwner]||typeof r.challenged!=='boolean'||typeof r.destroyed!=='boolean')fail();
    if(r.termsAt!==null)number(r.termsAt,s.elapsed);number(r.sustained,Math.min(180,s.elapsed));number(r.challenge,Math.min(120,s.elapsed));number(r.consumed);if(r.epoch!==null)number(r.epoch,s.elapsed);
    number(r.serviceArrears,120);number(r.repairSeconds,60);number(r.compensated);if(!Number.isSafeInteger(r.breaches)||r.breaches<0||r.breaches>Math.floor((s.elapsed+60)/180)||typeof r.serviceBreached!=='boolean'||r.serviceBreached&&(!r.breaches||r.repairSeconds>=60))fail();
    if(r.challenged&&r.challenge!==120||r.epoch===null&&(r.sustained||r.challenge||r.challenged))fail();out.regions[id]=structuredClone(r);
  }
  const offerIds=new Set(),offerSites=new Set();
  for(const o of raw.offers){
    // Missing per-offer version is the exact historical formula; do not rewrite signed or funded terms.
    shape(o,['id','siteId','civicId','requested','terms','response','status','compensation','duration','serviceBreaches','agreementBreaches','createdAt','jobId','reason',...(Object.hasOwn(o,'rulesVersion')?['rulesVersion']:[])]);
    if(Object.hasOwn(o,'rulesVersion')&&o.rulesVersion!==2)fail();
    if(!/^civic-offer-[1-9][0-9]*$/.test(o.id)||+o.id.slice(12)>raw.serial||offerIds.has(o.id)||offerSites.has(o.siteId)||!at(s,o.siteId)||!out.regions[o.siteId]||!CIVIC_TERM_PROFILES[o.civicId]||!s.campaign.factions[o.civicId])fail();offerIds.add(o.id);offerSites.add(o.siteId);
    shape(o.requested,['service','extraction','autonomy']);shape(o.terms,['service','extraction','autonomy']);if(!validTerms(o.requested)||!validTerms(o.terms)||!['accept','counter','refuse'].includes(o.response)||!['offered','refused','funded','completed','declined','cancelled','lost'].includes(o.status)||typeof o.reason!=='string'||o.reason.length>2000)fail();
    number(o.createdAt,s.elapsed);number(o.compensation);number(o.duration);for(const key of ['serviceBreaches','agreementBreaches'])if(!Number.isSafeInteger(o[key])||o[key]<0)fail();if(o.serviceBreaches>out.regions[o.siteId].breaches)fail();
    if(o.jobId!==null&&(typeof o.jobId!=='string'||!/^dominion-[1-9][0-9]*$/.test(o.jobId)||+o.jobId.slice(9)>raw.serial))fail();
    if(['funded','completed','cancelled'].includes(o.status)!==(o.jobId!==null)&&o.status!=='lost')fail();
    if(o.response==='refuse'){if(o.compensation||o.duration!==45||!sameTerms(o.requested,o.terms)||!['refused','declined','lost'].includes(o.status))fail();}
    else{
      const profile=CIVIC_TERM_PROFILES[o.civicId],breaches=o.serviceBreaches+o.agreementBreaches;
      const expected={service:serviceRank(o.requested.service)<serviceRank(breaches?'generous':profile.service)?(breaches?'generous':profile.service):o.requested.service,extraction:Math.min(o.requested.extraction,breaches?15:profile.extraction),autonomy:o.requested.autonomy==='command'||(breaches?'independent':profile.autonomy)==='independent'?'independent':o.requested.autonomy};
      if(o.rulesVersion===2&&expected.autonomy==='independent')expected.extraction=Math.min(15,expected.extraction);
      if(!sameTerms(expected,o.terms)||o.response!==(sameTerms(o.requested,expected)?'accept':'counter')||o.compensation!==o.terms.extraction*2+(o.terms.autonomy==='local'?20:0)+Math.min(20,breaches)*30||o.duration!==45+Math.min(20,breaches)*15||o.status==='refused')fail();
    }
    if(o.status==='completed'&&out.regions[o.siteId].compensated<o.compensation)fail();out.offers.push(structuredClone(o));
  }
  const ids=new Set(),sites=new Set();
  for(const j of raw.jobs) {
    shape(j,[...(j.regionalScale!==undefined?['regionalScale']:[]),...(j.blockedReason!==undefined?['blockedReason']:[]),'id','kind','siteId','progress','duration','energy','attention','cost','compensation','stock','processed','startedAt','originOwner','occupationAt','terms','offerId','legacyTerms']);
    if (j.blockedReason !== undefined && (typeof j.blockedReason !== 'string' || j.blockedReason.length > 2000)) fail();
    const d=DOMINION_TERMS[j.kind];if(!['terms','appropriate','reconcile','consume','repair'].includes(j.kind)||!d||!at(s,j.siteId)||!out.regions[j.siteId]||sites.has(j.siteId)||typeof j.id!=='string'||!/^dominion-[1-9][0-9]*$/.test(j.id)||+j.id.slice(9)>raw.serial||ids.has(j.id))fail();
    sites.add(j.siteId);ids.add(j.id);if(typeof j.legacyTerms!=='boolean'||j.legacyTerms&&(j.kind!=='terms'||j.occupationAt!==null||j.offerId!==null))fail();
    const offer=j.offerId===null?null:out.offers.find(o=>o.id===j.offerId);
    if(j.offerId!==null&&(!offer||j.kind!=='terms'||j.legacyTerms||j.occupationAt!==null||offer.status!=='funded'||offer.jobId!==j.id||offer.siteId!==j.siteId||offer.civicId!==j.originOwner||!sameTerms(offer.terms,j.terms)||offer.createdAt>j.startedAt))fail();
    if(j.kind==='terms'&&j.occupationAt===null&&!offer&&!j.legacyTerms)fail();
    if(j.regionalScale!==undefined&&(!['consume','appropriate','repair'].includes(j.kind)||!regionalScaleApplies(s,at(s,j.siteId))||!regionalDestructionSnapshotValid(j.regionalScale)))fail();
    const expected=offer?{...d,cost:30+offer.compensation,duration:offer.duration,compensation:offer.compensation}:regionalDestructionTerms(d,j.regionalScale);
    for(const key of ['duration','energy','attention','cost'])if(j[key]!==expected[key])fail();if(j.compensation!==(expected.compensation||0))fail();
    if(j.originOwner!==null&&!s.campaign.factions[j.originOwner])fail();if(j.occupationAt!==null)number(j.occupationAt,s.elapsed);number(j.progress,j.duration);number(j.startedAt,s.elapsed);if(j.progress>s.elapsed-j.startedAt+1e-6||j.progress>=j.duration)fail();number(j.stock,1200);number(j.processed,j.stock);if(j.kind!=='consume'&&(j.stock||j.processed)||j.kind==='consume'&&(j.stock<=0||Math.abs(j.processed-j.stock*j.progress/j.duration)>1e-6||out.regions[j.siteId].consumed+1e-6<j.processed))fail();
    shape(j.terms,['service','extraction','autonomy']);if(!DOMINION_TERMS.services.some(x=>x.id===j.terms.service)||!DOMINION_TERMS.extraction.includes(j.terms.extraction)||!DOMINION_TERMS.autonomy.some(x=>x.id===j.terms.autonomy))fail();out.jobs.push(structuredClone(j));
  }
  for(const o of out.offers)if(o.status==='funded'&&!out.jobs.some(j=>j.offerId===o.id))fail();
  return out;
}
