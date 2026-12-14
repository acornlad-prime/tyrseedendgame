import { humanRegionalAlternativeCapacity, humanRegionalSubstitutionQuote, humanRegionalSubstitutionCommit, humanRegionalObligationPopulation, humanRegionalSubstitutionView } from './human-regional-services.js';
import { civicOperatingBudget } from './civic-finance.js';
import { CIVILIZATION_RULES as R, CIVILIZATION_AGREEMENTS as KINDS, CIVILIZATION_BLOCS as BLOCS } from './civilization-scale-content.js';
import { regionalDevelopmentProjectTerms } from './regional-development.js';
const rows=x=>Array.isArray(x)?x:[], finite=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0;
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const at=(s,id)=>rows(s.sites).find(x=>x.id===id), now=s=>s.elapsed||0;
const good=(extra={})=>({ok:true,...extra}), bad=message=>({ok:false,message,reason:message});
const regions=(s,api)=>typeof api.planetaryScaleRegions==='function'?api.planetaryScaleRegions(s):[];
const get=(s,id,api)=>regions(s,api).find(r=>r.id===id);
// Scope this memo to a single pure access/rights read. Never retain a snapshot
// across a native command, population change, or simulation phase.
function jurisdictionReadApi(s,api){
 if(typeof api.planetaryScaleJurisdictions!=='function')return api;
 // This private adapter is consumed only by get/authority/regionalBanks in
 // the access and operating-rights reads below. Those reads need no other API
 // callbacks. Avoid copying hundreds of unrelated campaign functions per call.
 let snapshot;return {planetaryScaleRegions:()=>snapshot??=(api.planetaryScaleJurisdictions(s))};
}
const state=s=>s.planetaryCivilization;
const active=a=>a.status==='active';
const bank=(s,r)=>s.campaign?.factions?.[at(s,r?.siteId)?.owner];
const authority=(s,r,api={})=>JSON.stringify({authorities:[...(r?.authorityIds||[])].sort(),representedTreasuries:regionalBanks(s,r,api).map(b=>b.id).sort()});
/** Current native counterpart fingerprint; identity petitions cannot invent regional sovereignty. */
export function planetaryCivilizationAuthorityKey(s,regionId,api={}){const r=get(s,regionId,api);return r?authority(s,r,api):null;}
const recognized=(s,r,api)=>!!r&&(rows(state(s)?.contacts).includes(r.id)||r.discovered||r.physicalAreaKm2>0||rows(r.neighborIds).some(id=>{const n=get(s,id,api);return n?.physicalAreaKm2>0&&n.networkHealth>.5;}));
function event(s,kind,r,text,api,causeRegionId=null){const m=state(s);m.events.push({at:now(s),kind,regionId:r.id,causeRegionId,text});m.events=m.events.slice(-R.historyLimit);if(recognized(s,r,api))api.note?.(s,text,kind==='crisis'?'warning':'story');}
export function createPlanetaryCivilization(s={}){return {version:R.version,createdAt:now(s),lastTickAt:now(s),serial:0,agreements:[],occupations:[],supportOrders:[],responses:[],observations:{},migrationReceipts:[],transitions:[],substitutions:[],contacts:[],events:[]};}
function record(s,r){return state(s).observations[r.id]||{at:now(s),served:0,obligationPopulation:0,population:r.population,dependence:0,essentialCoverage:0,civilianServedPopulation:0,resistance:0,trust:50,fear:0,shortage:0,bloc:'coexistence',responseUntil:0};}
/** Essential dependence is explicitly commissioned native food capacity, never supplementary aid. */
function obligation(s,r,api={}){return Math.min(r.population,Math.max(0,(api.humanRegionalObligationPopulation||humanRegionalObligationPopulation)(s,r.id)||0));}
function substitutionQuote(s,r,people,api={}){return (api.humanRegionalSubstitutionQuote||humanRegionalSubstitutionQuote)(s,r.id,people);}
function pendingSubstitution(s,id){return rows(state(s)?.substitutions).filter(x=>x.regionId===id&&x.status==='commissioning').reduce((n,x)=>n+x.people,0);}
function severeEvidence(s,r){return rows(s.humanAgendas?.evidence).filter(e=>e.siteId===r.siteId&&['death','devouring','custody'].includes(e.kind)).length+rows(s.planetaryScale?.transfers).filter(t=>t.regionId===r.id&&['forced','fatal'].includes(t.outcome)).length;}
function agreement(s,r,kind,api={}){return rows(state(s)?.agreements).findLast(a=>a.regionId===r.id&&a.kind===kind&&active(a)&&a.authorityKey===authority(s,r,api));}
// A spent charter stays in the historical rights/receipt ledger. It cannot
// supply another cohort; renewals negotiate actual remaining residents anew.
export function planetaryCivilizationCohortRemaining(s,a){
 if(!a||a.kind==='service')return 0;
 const used=a.kind==='evacuation'?(a.departed||0):rows(s.planetaryScale?.transfers).filter(t=>t.agreementId===a.id&&t.outcome==='voluntary').reduce((n,t)=>n+Math.abs(t.delta||t.people||0),0);
 return Math.max(0,a.people-used);
}
function treaty(s,r,api={}){return agreement(s,r,'service',api)||agreement(s,r,'conversion',api)||agreement(s,r,'evacuation',api);}
function sourceReason(s,p){const t=at(s,p.sourceSiteId||s.selectedSite);return !t||!t.owned||!t.discovered||t.ruined||t.health<.9?'Choose a healthy discovered body under your command.':t.owner==='sibling'||rows(s.campaign?.daughters).some(d=>['independent','entrusted'].includes(d.status)&&rows(d.holdings).includes(t.id))?'Another mind must consent to spending its own reserve.':'';}
function debit(s,source,cost){source.biomass-=cost;if(source.regionId)source.exportedKg=(source.exportedKg||0)+cost;if(s.stats)s.stats.spent+=cost;}
function payingBank(s,r,source,api){const regional=api.planetaryScaleBank?.(s,r.id);if(regional&&regional.sourceSiteId===source?.id)return regional;const origin=regions(s,api).find(n=>rows(r.neighborIds).includes(n.id)&&n.sourceSiteId===source?.id&&n.defenseCapacity>0&&n.coordinationCapacity>0);return origin?api.planetaryScaleBank?.(s,origin.id)||source:source;}
export function planetaryCivilizationQuote(s,action,p={},api={}){
  const policyReason=api.planetaryCommandPolicyReason?.(s,action,p);if(policyReason)return bad(policyReason);
  const m=state(s);if(!m)return bad('The regional political model is not initialized.');
  if(action==='civilization-support-stop'){const o=m.supportOrders.find(o=>o.id===p.id);return o&&o.enabled?good({order:o}):bad('No active support order.');}
  if(action==='civilization-withdraw'){const a=m.agreements.find(a=>a.id===p.id);return a&&['negotiating','active'].includes(a.status)?good({agreement:a}):bad('No current agreement to withdraw.');}
  const r=get(s,p.regionId,api),source=at(s,p.sourceSiteId||s.selectedSite),why=sourceReason(s,p);
  if(why)return bad(why);if((s.campaign?.act||1)<4)return bad('Reach the Living World before making regional commitments.');
  if(!r||!recognized(s,r,api))return bad('Establish contact through a known region or operating neighboring network.');
  if(api.authorityReason?.(s,source))return bad(api.authorityReason(s,source));
  const payer=payingBank(s,r,source,api);
  if(action==='civilization-continuity'||action==='civilization-abandon'){
    const people=Math.min(r.population,obligation(s,r,api));
    if(!(people>0))return bad('No recorded population service obligation exists here.');
    if(m.transitions.some(t=>t.regionId===r.id&&t.kind==='abandonment'))return bad('Abandonment is already recorded; its consequences are not erased.');
    if(m.transitions.length>=256)return bad('The transition register is full.');
    const cost=action==='civilization-continuity'?people*.001*360:0;
    if(payer.biomass<cost)return bad(`Fund ${Math.ceil(cost).toLocaleString('en-US')} kg for six minutes of real continuity supplies.`);
    return good({region:r,source,payer,cost,people});
  }
  if(action==='civilization-substitute-services'){
    const a=agreement(s,r,'service',api);
    if(!a||!a.inspection||!a.withdrawal)return bad('An active independently inspected service compact must authorize replacement of domestic food provision.');
    if(m.occupations.some(o=>o.regionId===r.id&&o.status==='active'))return bad('Occupied residents cannot consent to mothballing independent food provision.');
    if(rows(m.substitutions).length>=256)return bad('The service replacement register is full.');
    const available=Math.floor(Math.max(0,(r.servedPopulation||0)-obligation(s,r,api)-pendingSubstitution(s,r.id)));
    if(!Number.isSafeInteger(p.people)||p.people<=0||p.people>available)return bad(`Only ${available.toLocaleString('en-US')} additionally supplied residents can entrust essential food provision.`);
    const material=substitutionQuote(s,r,p.people+pendingSubstitution(s,r.id),api);if(!material?.ok)return bad(material?.reason||material?.message||'Native domestic provision cannot currently be replaced.');
    const cost=p.people*.02;if(payer.biomass-(payer.reserve||0)<cost)return bad(`Reserve ${Math.ceil(cost).toLocaleString('en-US')} kg for the inspected food-service changeover.`);
    return good({region:r,source,payer,agreement:a,cost,people:p.people,duration:120});
  }
  if(action==='civilization-negotiate'){
    if(r.population>0&&!regionalBanks(s,r,api).length&&!rows(r.authorityIds).length)return bad('Identify the existing regional civic counterpart before negotiating its rights.');
    const kind=KINDS[p.kind];if(!kind)return bad('Choose a service, integration or departure agreement.');
    if(m.agreements.length>=R.agreementLimit)return bad('The current agreement register is full.');
    if(m.agreements.some(a=>a.regionId===r.id&&a.kind===p.kind&&(a.status==='negotiating'||a.status==='active'&&(p.kind==='service'||planetaryCivilizationCohortRemaining(s,a)>0))))return bad('This region still has an unfinished negotiation or unspent consenting cohort. Complete that programme before requesting fresh consent.');
    if(p.inspection!==true||p.withdrawal!==true)return bad('Independent inspection and the right to withdraw are required for this voluntary agreement.');
    if(p.kind!=='service'&&m.occupations.some(o=>o.regionId===r.id&&o.status==='active'))return bad('Release occupation before asking civilians to consent to incorporation or departure.');
    const o=record(s,r),harm=severeEvidence(s,r);
    if(o.resistance>.65||o.fear>70||harm>0)return bad('The regional assembly refuses voluntary integration while coercion or witnessed harm remains unresolved.');
    const maxPeople=Math.floor(Math.max(0,r.population)* (p.kind==='evacuation'?.2:.1));
    const people=p.kind==='service'?0:(p.people??Math.min(maxPeople,1000000));
    if(!Number.isSafeInteger(people)||people<0||people>maxPeople||(p.kind!=='service'&&people===0))return bad(`The assembly can authorize at most ${maxPeople.toLocaleString('en-US')} consenting people in this programme.`);
    if(payer.biomass<kind.cost)return bad(`Reserve ${kind.cost} biomass for the actual negotiation.`);
    return good({region:r,source,payer,cost:kind.cost,duration:kind.duration,people,kind:p.kind});
  }
  if(action==='civilization-integrate'){
    const mode=p.mode, a=agreement(s,r,'conversion',api), occupation=m.occupations.find(o=>o.regionId===r.id&&o.status==='active');
    if(!['voluntary','forced','fatal'].includes(mode)||!Number.isSafeInteger(p.people)||p.people<=0||p.people>r.population)return bad('Choose an exact population and transformation outcome.');
    const used=rows(s.planetaryScale?.transfers).filter(t=>t.agreementId===a?.id&&t.outcome==='voluntary').reduce((n,t)=>n+Math.abs(t.delta||t.people||0),0);
    if(mode==='voluntary'&&(!a||p.people>a.people-used))return bad('Only the remaining explicitly consenting charter participants can join.');
    if(mode!=='voluntary'&&(!occupation||p.people>Math.floor(occupation.control*r.population)))return bad('Forced transformation requires actual supplied occupation control, not a claim.');
    const cost=p.people*.01;if(payer.biomass<cost)return bad('The transformation requires paid material and care.');
    if(typeof api.planetaryScaleIncorporatePeople!=='function')return bad('Authoritative population transfer is unavailable.');
    return good({region:r,source,payer,cost,mode,people:p.people,agreement:a});
  }
  if(action==='civilization-support'){
    const a=treaty(s,r,api),recipient=regionalBanks(s,r,api).find(b=>!p.actorId||b.id===p.actorId),b=recipient?.bank;if(!a||!b)return bad('A current local agreement and an existing civic treasury are required.');
    if(m.supportOrders.length>=R.supportLimit)return bad('The support register is full.');
    if(!finite(p.totalBudget)||p.totalBudget<60||p.totalBudget>6000000||!finite(p.rate)||p.rate<=0||p.rate>10000)return bad('Choose a finite total budget and positive contribution rate.');
    if(source.id!==r.siteId&&api.planetaryScaleBank?.(s,r.id)?.sourceSiteId!==source.id)return bad('Standing civic support must use the actual body or commanded regional bank in the receiving jurisdiction; use transport for distant supplies.');
    if(m.supportOrders.some(o=>o.enabled&&o.agreementId===a.id))return bad('This agreement already has a standing support limit.');
    return good({region:r,source,agreement:a,actorId:recipient.id,cost:0,totalBudget:p.totalBudget,rate:p.rate});
  }
  if(action==='civilization-occupy'){
    if(m.occupations.some(o=>o.regionId===r.id&&o.status==='active'))return bad('There is already an occupation administration here.');
    const t=at(s,r.siteId),hasNativeOccupation=!!t&&(t.administration==='rule'||rows(s.forces?.occupations).some(o=>o.siteId===t.id));
    const foothold=source.id===r.siteId||api.planetaryScaleBank?.(s,r.id)?.sourceSiteId===source.id||regions(s,api).some(n=>rows(r.neighborIds).includes(n.id)&&n.sourceSiteId===source.id&&n.defenseCapacity>0&&n.coordinationCapacity>0);
    if(!hasNativeOccupation&&!foothold&&!(r.defenseCapacity>0&&r.coordinationCapacity>0))return bad('Bring an actual commanded foothold into this region before establishing hostile administration.');
    if(payer.biomass<600)return bad('Reserve 600 biomass for occupation administration.');
    return good({region:r,source,payer,cost:600});
  }
  if(action==='civilization-release'){const o=m.occupations.find(o=>o.regionId===r.id&&o.status==='active');return o?good({region:r,source,occupation:o,cost:0}):bad('No active occupation administration.');}
  return bad('Unknown regional political instruction.');
}
export function planetaryCivilizationAction(s,action,p={},api={}){
  const q=planetaryCivilizationQuote(s,action,p,api);if(!q.ok)return q;const m=state(s);
  if(action==='civilization-support-stop'){q.order.enabled=false;q.order.reason='Stopped by the contributor.';return good();}
  if(action==='civilization-withdraw'){q.agreement.status='withdrawn';q.agreement.endedAt=now(s);const r=get(s,q.agreement.regionId,api);if(r)event(s,'withdrawal',r,`${r.name} withdraws its ${KINDS[q.agreement.kind].name.toLowerCase()}. Unauthorized growth, extraction, arrivals and public services stop; existing residents retain paid life support and their recorded needs during orderly wind-down.`,api);return good();}
  if(action==='civilization-continuity'||action==='civilization-abandon'){debit(s,q.payer,q.cost);const kind=action==='civilization-continuity'?'continuity':'abandonment';m.transitions.push({id:`civilization-transition-${++m.serial}`,regionId:q.region.id,sourceSiteId:q.source.id,kind,population:q.people,paid:q.cost,remaining:q.cost,at:now(s)});event(s,kind,q.region,kind==='continuity'?`${q.region.name} receives a funded ${Math.ceil(q.cost).toLocaleString('en-US')} kg continuity reserve for ${Math.floor(q.people).toLocaleString('en-US')} actual dependents.`:`You explicitly abandon network service to ${Math.floor(q.people).toLocaleString('en-US')} residents of ${q.region.name}. Material dependence and the government response remain recorded.`,api);return good();}
  if(action==='civilization-integrate'){const receiptId=`civilization-integration-${m.serial+1}`,result=api.planetaryScaleIncorporatePeople(s,q.region.id,q.people,{mode:q.mode,receiptId,sourceSiteId:q.source.id});if(!result.ok)return result;m.serial++;const receipt=s.planetaryScale.transfers.at(-1);receipt.agreementId=q.mode==='voluntary'?q.agreement.id:null;debit(s,q.payer||q.source,q.cost);event(s,'transformation',q.region,`${q.people.toLocaleString('en-US')} residents of ${q.region.name} ${q.mode==='voluntary'?'join voluntarily and remain living':q.mode==='forced'?'are forcibly incorporated alive':'die during destructive assimilation'}. Receiving food was not counted as consent.`,api);return good();}
  debit(s,q.payer||q.source,q.cost||0);
  if(action==='civilization-substitute-services'){
    const t={id:`civilization-substitution-${++m.serial}`,regionId:q.region.id,sourceSiteId:q.source.id,agreementId:q.agreement.id,people:q.people,paid:q.cost,startedAt:now(s),progress:0,duration:q.duration,status:'commissioning'};
    (m.substitutions ||= []).push(t);event(s,'substitution',q.region,`${q.region.name} authorizes a paid, inspected changeover for ${q.people.toLocaleString('en-US')} residents' essential food. Domestic capacity remains available until 120 continuous seconds of replacement supply; restarting mothballed production later requires real paid work.`,api);return good({id:t.id});
  }
  if(action==='civilization-negotiate'){const a={id:`civilization-${++m.serial}`,regionId:q.region.id,sourceSiteId:q.source.id,kind:q.kind,authorityKey:authority(s,q.region,api),status:'negotiating',startedAt:now(s),duration:q.duration,progress:0,paid:q.cost,inspection:true,withdrawal:true,people:q.people,departed:0,endedAt:null};m.agreements.push(a);event(s,'agreement',q.region,`${q.region.name} begins an independent ${KINDS[q.kind].name.toLowerCase()}. The paid negotiation does not yet grant access.`,api);return good({id:a.id});}
  if(action==='civilization-support'){const o={id:`civilization-support-${++m.serial}`,agreementId:q.agreement.id,actorId:q.actorId,regionId:q.region.id,sourceSiteId:q.source.id,totalBudget:q.totalBudget,rate:q.rate,paid:0,enabled:true,reason:''};m.supportOrders.push(o);return good({id:o.id});}
  if(action==='civilization-occupy'){const o={id:`civilization-occupation-${++m.serial}`,regionId:q.region.id,sourceSiteId:q.source.id,status:'active',startedAt:now(s),paid:600,control:0,resistance:0,service:0};m.occupations.push(o);event(s,'occupation',q.region,`Occupation administration begins in ${q.region.name}. Control must be maintained with actual supplies and coordination; it is not consent.`,api);return good({id:o.id});}
  q.occupation.status='released';q.occupation.control=0;event(s,'withdrawal',q.region,`The regional occupation of ${q.region.name} is released. Local government is not erased.`,api);return good();
}
export function planetaryCivilizationAccess(s,regionId,mode='service',api={}){
  api=jurisdictionReadApi(s,api);
  const r=get(s,regionId,api);if(!r)return 'Unknown regional jurisdiction.';
  if(!(r.population>0)&&!rows(r.authorityIds).length)return '';
  const o=rows(state(s)?.occupations).find(o=>o.regionId===regionId&&o.status==='active');
  if(mode==='occupation')return o?'':'Establish and supply an actual occupation administration.';
  if(mode==='migration')return agreement(s,r,'evacuation',api)?'':'Negotiate a consenting departure programme first.';
  if(mode==='conversion')return agreement(s,r,'conversion',api)?'':'Voluntary transformation requires its own inspected integration charter.';
  return treaty(s,r,api)||o?'':'Negotiate regional access; owning a local foothold does not grant an entire region.';
}
/** Current rights, not the original construction permission, govern operations.
 * Resident care is never conditional on accepting new growth or conversion. */
export function planetaryCivilizationOperatingRights(s,regionId,mode='service',api={}){
 api=jurisdictionReadApi(s,api);
 const r=get(s,regionId,api),m=state(s),reason=planetaryCivilizationAccess(s,regionId,mode,api);
 const abandoned=rows(m?.transitions).some(t=>t.regionId===regionId&&t.kind==='abandonment');
 const allowed=!reason&&!abandoned;
 const ended=rows(m?.agreements).filter(a=>a.regionId===regionId&&a.status==='withdrawn').sort((a,b)=>(b.endedAt||0)-(a.endedAt||0))[0];
 const occupation=rows(m?.occupations).some(o=>o.regionId===regionId&&o.status==='active');
 const service=r&&agreement(s,r,'service',api),cohortLimit=r?['conversion','evacuation'].reduce((n,kind)=>n+(agreement(s,r,kind,api)?.people||0),0):0;
 return {allowed,reason:abandoned?'Regional service abandonment remains in force.':reason,revokedAt:ended?.endedAt??null,canGrow:allowed,canExtract:allowed,canReceive:allowed,canServe:allowed,lifeSupportAllowed:true,windDownAllowed:true,servicePopulationLimit:allowed?Math.min(r?.population||0,service||occupation?r?.population||0:cohortLimit):0,inspectionActive:!!r&&!!treaty(s,r,api),authorityIds:[...(r?.authorityIds||[])]};
}
export function planetaryCivilizationModifiers(s,regionId,api={}){
  const o=state(s)?.observations[regionId],occupation=rows(state(s)?.occupations).find(x=>x.regionId===regionId&&x.status==='active');
  const relief=(api.humanRegionalAlternativeCapacity||humanRegionalAlternativeCapacity)(s,regionId)+rows(state(s)?.responses).filter(r=>r.regionId===regionId&&r.kind==='alternative-services'&&r.until>now(s)).reduce((n,r)=>n+r.paid/(180*.001),0);
  const abandoned=rows(state(s)?.transitions).some(t=>t.regionId===regionId&&t.kind==='abandonment');
  return {civilianAlternativeCapacity:relief,workFactor:clamp(1-(o?.resistance||0)*.6-(rows(state(s)?.responses).some(r=>r.regionId===regionId&&r.kind==='containment'&&r.until>now(s))?.2:0),.1,1),serviceFactor:abandoned?0:occupation?clamp(.5+occupation.service*.5):1,occupationShare:occupation?.control||0,resistance:o?.resistance||0};
}
export function planetaryCivilizationMigrationConsent(s,fromId,toId,api={}){
  const from=get(s,fromId,api),to=get(s,toId,api),a=from&&agreement(s,from,'evacuation',api);
  if(state(s)?.migrationReceipts.length>=R.migrationReceiptLimit)return {allowed:false,reason:'The consent receipt register is full.',remainingPeople:0,agreementId:null};
  if(!a)return {allowed:false,reason:'No current consenting departure programme.',remainingPeople:0,agreementId:null};
  const receiver=planetaryCivilizationAccess(s,toId,'service',api)||(to?.population>0&&!agreement(s,to,'service',api)?'The inhabited receiving region must approve its own service and settlement compact; occupation or an outgoing departure charter is not receiving consent.':'');if(receiver)return {allowed:false,reason:receiver,remainingPeople:0,agreementId:a.id};
  return {allowed:true,reason:'',remainingPeople:Math.max(0,Math.min(from.population,a.people-a.departed)),agreementId:a.id};
}
export function planetaryCivilizationRecordMigration(s,agreementId,count,receiptId){
  const m=state(s),a=m?.agreements.find(a=>a.id===agreementId&&a.kind==='evacuation'&&active(a));
  if(!a||!Number.isSafeInteger(count)||count<=0||typeof receiptId!=='string'||!receiptId||count>a.people-a.departed)return bad('The actual departure exceeds current consent.');
  if(m.migrationReceipts.some(r=>r.receiptId===receiptId))return bad('This departure receipt has already consumed its consent.');
  if(m.migrationReceipts.length>=R.migrationReceiptLimit)return bad('The consent receipt register is full.');
  a.departed+=count;m.migrationReceipts.push({receiptId,agreementId,count});return good();
}
export function planetaryCivilizationBudget(s,actorId,api={}){
 const b=civicOperatingBudget(s,actorId,api);if(!b)return null;
 return {...b,industryIncomeRate:b.incomeRate,knownEssentialRate:b.essentialRate,protectedReserve:b.reserve,affordableSupport:b.discretionary,solvent:b.operatingSurplus>=-1e-8,earned:s.campaign.factions[actorId].earned||0,spent:s.campaign.factions[actorId].spent||0};
}
function regionalBanks(s,r,api){
 const direct=at(s,r.siteId)?.owner;
 const represented=regions(s,api).filter(n=>n.siteId&&(rows(n.authorityIds).some(id=>rows(r.authorityIds).includes(id))||(!r.siteId&&rows(r.neighborIds).includes(n.id))));
 const ids=[...new Set([direct,...represented.map(n=>at(s,n.siteId)?.owner)].filter(id=>s.campaign?.factions?.[id]))];
 return ids.map(id=>({id,bank:s.campaign.factions[id],representedRegionIds:represented.filter(n=>at(s,n.siteId)?.owner===id).map(n=>n.id)}));
}
function regionalBank(s,r,api){return regionalBanks(s,r,api).sort((a,b)=>b.bank.biomass-a.bank.biomass||a.id.localeCompare(b.id))[0]||null;}
export function planetaryCivilizationTick(s,dt,api={}){
  const m=state(s);if(!m||!(dt>0))return;
  for(const t of rows(m.transitions).filter(t=>t.kind==='continuity'&&t.remaining>0)){const r=get(s,t.regionId,api),bank=r&&api.planetaryScaleBank?.(s,r.id);if(bank&&bank.sourceSiteId===t.sourceSiteId){const paid=Math.min(t.remaining,t.population*.001*dt);t.remaining-=paid;bank.biomass+=paid;bank.importedKg=(bank.importedKg||0)+paid;}}
  for(const a of m.agreements.filter(a=>a.status==='negotiating')){
    const r=get(s,a.regionId,api),source=at(s,a.sourceSiteId);if(!r||authority(s,r,api)!==a.authorityKey||!source?.owned||source.health<.9){a.status='suspended';continue;}
    if(a.kind!=='service'){
      const observed=record(s,r);
      if(a.people>r.population||m.occupations.some(o=>o.regionId===r.id&&o.status==='active')||observed.resistance>.65||observed.fear>70||severeEvidence(s,r)>0){a.status='suspended';event(s,'agreement',r,'The proposed cohort was not ratified: the remaining population or freedom to consent changed. No new consent was granted.',api);continue;}
    }
    a.progress=Math.min(a.duration,a.progress+dt);
    if(a.progress>=a.duration){a.status='active';event(s,'agreement',r,`${r.name} ratifies ${KINDS[a.kind].name.toLowerCase()}: inspection and withdrawal remain independent${a.people?`; ${a.people.toLocaleString('en-US')} consenting participants are authorized, not yet moved or incorporated`:''}.`,api);}
  }
  for(const t of rows(m.substitutions).filter(t=>t.status==='commissioning')){
    const r=get(s,t.regionId,api),a=r&&agreement(s,r,'service',api),source=at(s,t.sourceSiteId);
    if(!r||!a||a.id!==t.agreementId||!source?.owned||m.occupations.some(o=>o.regionId===t.regionId&&o.status==='active')){t.status='suspended';continue;}
    if((r.servedPopulation||0)+1<obligation(s,r,api)+pendingSubstitution(s,r.id)){t.progress=0;continue;}
    t.progress=Math.min(t.duration,t.progress+dt);
    if(t.progress>=t.duration){const q=(api.humanRegionalSubstitutionCommit||humanRegionalSubstitutionCommit)(s,r.id,t.people,{receiptId:t.id});if(!q?.ok){t.status='suspended';t.progress=0;continue;}t.status='active';event(s,'substitution',r,`${r.name} now entrusts essential food for ${t.people.toLocaleString('en-US')} residents to the functioning network. Its independent production capacity is mothballed, not destroyed or converted into alien biomass.`,api);}
  }
  for(const o of m.supportOrders.filter(o=>o.enabled)){
    const r=get(s,o.regionId,api),a=m.agreements.find(a=>a.id===o.agreementId),source=at(s,o.sourceSiteId),b=s.campaign?.factions?.[o.actorId];
    if(!r||!a||!active(a)||a.authorityKey!==authority(s,r,api)||!source?.owned||!b){o.enabled=false;o.reason='The original agreement, source or treasury is no longer available.';continue;}
    const payer=payingBank(s,r,source,api),amount=Math.min(o.rate*dt,o.totalBudget-o.paid,Math.max(0,payer.biomass-(payer.reserve||0)));
    // supportOrders.paid is the donation ledger; civic factions have no gifted field.
    if(amount>0){debit(s,payer,amount);b.biomass+=amount;if(b.regionId)b.importedKg=(b.importedKg||0)+amount;o.paid+=amount;o.reason='';}else o.reason='Waiting for unreserved local supplies.';
    if(o.paid>=o.totalBudget-1e-8){o.enabled=false;o.reason='The authorized total contribution has been paid.';}
  }
  for(const o of m.occupations.filter(o=>o.status==='active')){
    const r=get(s,o.regionId,api),source=at(s,o.sourceSiteId);if(!r||!source?.owned||source.ruined){o.control=0;o.service=0;continue;}
    const payer=payingBank(s,r,source,api);
    const needed=(2+o.control*Math.max(0,r.population)/1000000)*dt,paid=Math.min(needed,Math.max(0,payer.biomass-(payer.reserve||0)));debit(s,payer,paid);o.paid+=paid;o.service=needed?paid/needed:1;
    const capacity=Math.min(Math.max(0,r.defenseCapacity||0),Math.max(0,r.coordinationCapacity||0)),ceiling=r.population>0?clamp(capacity/r.population):1;
    const food=r.population>0?clamp((r.servedPopulation||0)/r.population):1;
    const target=ceiling*o.service*(.25+.75*food)*(1-o.resistance*.6);
    o.control=clamp(o.control+(target-o.control)*Math.min(1,dt/120));
    o.resistance=clamp(o.resistance+dt*((1-food)*.0005+(1-o.service)*.001-o.service*food*.0003));
  }
  if(now(s)-m.lastTickAt+1e-8<R.cycleSeconds)return;
  const elapsed=now(s)-m.lastTickAt;m.lastTickAt=now(s);const all=regions(s,api);
  // Snapshot first: iteration order cannot make neighbors react to a half-cycle.
  m.contacts ||= [];for(const r of all)if(recognized(s,r,api)&&!m.contacts.includes(r.id))m.contacts.push(r.id);
  const prior=structuredClone(m.observations);
  const shocks=Object.fromEntries(all.map(r=>[r.id,{fraction:r.population>0?Math.max(0,obligation(s,r,api)-(r.servedPopulation||0)-(r.civilianServedPopulation||0))/r.population:0,population:r.population}]));
  const responsePayers=Object.fromEntries(all.map(r=>[r.id,regionalBank(s,r,api)])),participants={};
  for(const r of all){const neighbors=rows(r.neighborIds),old=prior[r.id]||record(s,r);const local=shocks[r.id];const needs=local.fraction>.15||local.fraction*r.population>=1000000||neighbors.some(id=>Math.max(shocks[id]?.fraction||0,prior[id]?.shortage||0)>.2||Math.max(shocks[id]?.fraction||0,prior[id]?.shortage||0)*(shocks[id]?.population||0)>=1000000)||m.occupations.some(o=>o.regionId===r.id&&o.status==='active')||severeEvidence(s,r)||old.fear>60||old.resistance>.5;if(needs&&old.responseUntil<=now(s)&&responsePayers[r.id])participants[responsePayers[r.id].id]=(participants[responsePayers[r.id].id]||0)+1;}
  const responseShares=Object.fromEntries(Object.keys(participants).map(id=>[id,planetaryCivilizationBudget(s,id,api).affordableSupport/participants[id]]));
  for(const r of all){const old=prior[r.id]||record(s,r),a=treaty(s,r,api),o=m.occupations.find(o=>o.regionId===r.id&&o.status==='active');
    const obligationPopulation=obligation(s,r,api),dependence=r.population>0?clamp(Math.min(obligationPopulation,r.servedPopulation||0)/r.population):0;
    const essentialCoverage=r.population>0?clamp(((r.servedPopulation||0)+(r.civilianServedPopulation||0))/r.population):0;
    const shortage=shocks[r.id].fraction,neighborShock=rows(r.neighborIds).reduce((v,id)=>Math.max(v,shocks[id]?.fraction||0,prior[id]?.shortage||0),0);
    const affectedPeople=shortage*r.population,neighborAffected=rows(r.neighborIds).reduce((v,id)=>Math.max(v,Math.max(shocks[id]?.fraction||0,prior[id]?.shortage||0)*(shocks[id]?.population||prior[id]?.population||0)),0);
    const harm=severeEvidence(s,r),fear=clamp(old.fear+(o?elapsed*.04:0)+harm*2-elapsed*.005,0,100);
    const trust=clamp(old.trust+(a&&r.networkHealth>.8?elapsed*.015:0)-shortage*35-neighborShock*5,0,100);
    const resistance=clamp(Math.max(o?.resistance||0,old.resistance+shortage*.2+neighborShock*.03+(harm?elapsed*.0003:0)-(a?elapsed*.0002:0)));
    const bloc=o||harm||fear>60||resistance>.5?'containment':agreement(s,r,'evacuation',api)?'evacuation':dependence>.35?'dependence':'coexistence';
    let responseUntil=old.responseUntil||0;
    if((shortage>.15||affectedPeople>=1000000||neighborShock>.2||neighborAffected>=1000000||bloc==='containment')&&responseUntil<=now(s)){
      const payer=responsePayers[r.id],budget=payer&&planetaryCivilizationBudget(s,payer.id,api),crisisPeople=Math.max(affectedPeople,neighborAffected),cost=Math.min(responseShares[payer?.id]||0,crisisPeople>=1000000?crisisPeople*.001*180:60);
      if(payer&&cost>=1&&budget.affordableSupport+1e-8>=cost&&m.responses.length<R.responseLimit){payer.bank.biomass-=cost;if(payer.bank.regionId)payer.bank.exportedKg=(payer.bank.exportedKg||0)+cost;payer.bank.spent=(payer.bank.spent||0)+cost;responseUntil=now(s)+180;const cause=rows(r.neighborIds).find(id=>Math.max(shocks[id]?.fraction||0,prior[id]?.shortage||0)>.2||Math.max(shocks[id]?.fraction||0,prior[id]?.shortage||0)*(shocks[id]?.population||prior[id]?.population||0)>=1000000)||r.id;m.responses.push({id:`civilization-response-${++m.serial}`,regionId:r.id,actorId:payer.id,kind:bloc==='containment'?'containment':'alternative-services',paid:cost,startedAt:now(s),until:responseUntil,causeRegionId:cause});event(s,'response',r,`${r.name}: the existing ${payer.id} treasury funds ${bloc==='containment'?'a supplied containment effort':'independent backup services'} after ${cause===r.id?'a local crisis':'a neighboring supply failure'}. ${cost} biomass leaves its existing civic treasury.`,api,cause);}
    }
    if(old.bloc!==bloc)event(s,'bloc',r,`${r.name} now aligns with the ${BLOCS[bloc].name.toLowerCase()} because ${bloc==='dependence'?'its population relies on actual network services':bloc==='containment'?'coercion and resistance shape its choices':bloc==='evacuation'?'a consenting departure programme is active':'independent negotiations remain possible'}.`,api);
    if((shortage>.15||affectedPeople>=1000000)&&shortage>(old.shortage||0)+1e-6)event(s,'crisis',r,`${r.name} lost network service for approximately ${Math.floor(shortage*r.population).toLocaleString('en-US')} residents. Neighboring governments now face the consequences.`,api);
    m.observations[r.id]={at:now(s),served:r.servedPopulation||0,obligationPopulation,population:r.population,dependence,essentialCoverage,civilianServedPopulation:r.civilianServedPopulation||0,resistance,trust,fear,shortage,bloc,responseUntil};
    // Refusal is real: inspection/exit terms are not permanent alien ownership.
    if(a&&(resistance>.8||harm>0)){a.status='withdrawn';a.endedAt=now(s);event(s,'withdrawal',r,`${r.name} withdraws its voluntary charter after coercion or unresolved harm. Its residents and government remain.`,api);}
  }
}
export function planetaryCivilizationEndingAccount(s,api={}){
  const all=regions(s,api),m=state(s);return {supportedPopulation:all.reduce((n,r)=>n+(r.servedPopulation||0),0),physicalAreaKm2:all.reduce((n,r)=>n+(r.physicalAreaKm2||0),0),ecologicalAlteredKm2:all.reduce((n,r)=>n+(r.ecologicalAlteredKm2||0),0),occupiedPopulation:all.reduce((n,r)=>n+r.population*(m?.occupations.find(o=>o.regionId===r.id&&o.status==='active')?.control||0),0),departedWithConsent:rows(m?.migrationReceipts).reduce((n,r)=>n+r.count,0),independentServiceRegions:all.filter(r=>treaty(s,r,api)&&!m?.occupations.some(o=>o.regionId===r.id&&o.status==='active')).length,unresolvedDependence:all.filter(r=>(m?.observations[r.id]?.dependence||0)>.35).map(r=>({regionId:r.id,name:r.name,people:r.servedPopulation||0}))};
}
export function planetaryCivilizationView(s,api={}){
 const m=state(s);if(!m)return null;const visible=regions(s,api).filter(r=>recognized(s,r,api));
 const control=(action,payload,label)=>{const q=planetaryCivilizationQuote(s,action,payload,api);return {action,payload,label,description:label,quote:{ok:q.ok,reason:q.message||'',costKg:q.cost||0},disabledReason:q.ok?'':q.message,cost:q.cost||0};};
 return {regions:visible.map(r=>{const o=record(s,r),a=treaty(s,r,api),payer=regionalBank(s,r,api),occupation=m.occupations.find(o=>o.regionId===r.id&&o.status==='active'),p={regionId:r.id,sourceSiteId:s.selectedSite};const controls=Object.keys(KINDS).map(kind=>control('civilization-negotiate',{...p,kind,inspection:true,withdrawal:true},kind!=='service'&&m.agreements.some(a=>a.regionId===r.id&&a.kind===kind&&a.status==='active'&&planetaryCivilizationCohortRemaining(s,a)===0)?`Negotiate a fresh ${kind==='evacuation'?'departure':'incorporation'} cohort`:KINDS[kind].name));
 const entrustPeople=Math.floor(Math.max(0,(r.servedPopulation||0)-obligation(s,r,api)-pendingSubstitution(s,r.id)));controls.push(control('civilization-substitute-services',{...p,people:entrustPeople},`Entrust essential food for ${entrustPeople.toLocaleString('en-US')} residents; mothball domestic capacity`));
 controls.push(control('civilization-continuity',p,'Fund six minutes of civilian continuity'),control('civilization-abandon',p,'Abandon regional services and retain consequences'));
 controls.push(control(occupation?'civilization-release':'civilization-occupy',p,occupation?'Release occupation':'Establish supplied occupation'));
 if(a){controls.push(control('civilization-withdraw',{id:a.id},'Withdraw regional agreement'));controls.push(control('civilization-support',{...p,totalBudget:600,rate:1},'Contribute up to 600 kg at 1 kg/s'));}
 for(const order of m.supportOrders.filter(o=>o.regionId===r.id&&o.enabled))controls.push(control('civilization-support-stop',{id:order.id},'Stop standing civic contribution'));
 for(const mode of ['voluntary','forced','fatal'])controls.push(control('civilization-integrate',{...p,mode,people:Math.min(10000,Math.floor(r.population))},mode==='voluntary'?'Incorporate consenting residents':mode==='forced'?'Forcibly incorporate residents alive':'Destructive assimilation: kill residents'));
 return {regionId:r.id,name:r.name,authorityIds:[...(r.authorityIds||[])],representedCivicActors:regionalBanks(s,r,api).map(b=>({actorId:b.id,representedRegionIds:b.representedRegionIds})),...o,serviceReliance:{remainingPeople:obligation(s,r,api),historicalCommissionedPeople:rows(m.substitutions).filter(t=>t.regionId===r.id&&t.status==='active').reduce((n,t)=>n+t.people,0),pendingPeople:pendingSubstitution(s,r.id)},substitutions:structuredClone(rows(m.substitutions).filter(t=>t.regionId===r.id)),independent:!occupation,controlledPopulation:Math.floor((occupation?.control||0)*r.population),operatingRights:planetaryCivilizationOperatingRights(s,r.id,occupation?'occupation':'service',api),occupation:occupation?structuredClone(occupation):null,agreement:a?structuredClone(a):null,budget:payer?planetaryCivilizationBudget(s,payer.id,api):null,controls};}),blocs:Object.entries(BLOCS).map(([id,b])=>({id,...b,members:visible.filter(r=>record(s,r).bloc===id).map(r=>r.id)})),agreements:structuredClone(m.agreements.filter(a=>visible.some(r=>r.id===a.regionId))),supportOrders:structuredClone(m.supportOrders.filter(a=>visible.some(r=>r.id===a.regionId))),events:structuredClone(m.events.filter(e=>visible.some(r=>r.id===e.regionId))),ending:{...planetaryCivilizationEndingAccount(s,api),departure:planetaryCivilizationDepartureObligation(s,api),transitions:structuredClone(m.transitions)}};
}
export function restorePlanetaryCivilization(raw,s,api={}){
 if(raw===undefined||raw===null)return createPlanetaryCivilization(s);
 if(!Object.hasOwn(raw,'contacts'))raw={...raw,contacts:Object.keys(raw.observations||{})}; // Earlier development saves only simulated already-contacted regions.
 if(!Object.hasOwn(raw,'substitutions'))raw={...raw,substitutions:[]}; // Earlier aid-only saves never imply consent to retire domestic provision.
 const fail=()=>{throw new Error('Invalid planetary civilization record.');};
 const shape=(o,keys)=>{if(!o||typeof o!=='object'||Array.isArray(o)||Object.keys(o).length!==keys.length||keys.some(k=>!Object.hasOwn(o,k)))fail();};
 shape(raw,['version','createdAt','lastTickAt','serial','agreements','occupations','supportOrders','responses','observations','migrationReceipts','transitions','substitutions','contacts','events']);
 if(raw.version!==R.version||!finite(raw.createdAt)||raw.createdAt>now(s)||!finite(raw.lastTickAt)||raw.lastTickAt>now(s)||!Number.isSafeInteger(raw.serial)||raw.serial<0)fail();
 const known=new Set(regions(s,api).map(r=>r.id)),checkRegion=id=>{if(typeof id!=='string'||(known.size&&!known.has(id)))fail();};
 const checkList=(list,max)=>{if(!Array.isArray(list)||list.length>max)fail();};
 checkList(raw.contacts,512);if(new Set(raw.contacts).size!==raw.contacts.length)fail();for(const id of raw.contacts)checkRegion(id);
 checkList(raw.transitions,256);checkList(raw.substitutions,256);
 checkList(raw.agreements,R.agreementLimit);checkList(raw.occupations,R.agreementLimit);checkList(raw.supportOrders,R.supportLimit);checkList(raw.responses,R.responseLimit);checkList(raw.events,R.historyLimit);checkList(raw.migrationReceipts,R.migrationReceiptLimit);
 const ids=new Set();for(const a of raw.agreements){shape(a,['id','regionId','sourceSiteId','kind','authorityKey','status','startedAt','duration','progress','paid','inspection','withdrawal','people','departed','endedAt']);checkRegion(a.regionId);if((a.status==='active'&&a.progress!==a.duration)||(a.kind==='service'&&(a.people!==0||a.departed!==0))||(a.kind!=='evacuation'&&a.departed!==0)||ids.has(a.id)||!/^civilization-\d+$/.test(a.id)||!at(s,a.sourceSiteId)||!KINDS[a.kind]||!['negotiating','active','withdrawn','suspended'].includes(a.status)||typeof a.authorityKey!=='string'||!finite(a.startedAt)||a.startedAt>now(s)||a.duration!==KINDS[a.kind].duration||!finite(a.progress)||a.progress>a.duration||a.paid!==KINDS[a.kind].cost||a.inspection!==true||a.withdrawal!==true||!Number.isSafeInteger(a.people)||a.people<0||!Number.isSafeInteger(a.departed)||a.departed<0||a.departed>a.people||(a.endedAt!==null&&(!finite(a.endedAt)||a.endedAt>now(s))))fail();ids.add(a.id);}
 for(const t of raw.substitutions){shape(t,['id','regionId','sourceSiteId','agreementId','people','paid','startedAt','progress','duration','status']);checkRegion(t.regionId);if(ids.has(t.id)||!/^civilization-substitution-\d+$/.test(t.id)||!at(s,t.sourceSiteId)||!raw.agreements.some(a=>a.id===t.agreementId&&a.regionId===t.regionId&&a.kind==='service')||!Number.isSafeInteger(t.people)||t.people<=0||t.paid!==t.people*.02||!finite(t.startedAt)||t.startedAt>now(s)||t.duration!==120||!finite(t.progress)||t.progress>120||!['commissioning','active','suspended'].includes(t.status)||(t.status==='active'&&t.progress!==120))fail();ids.add(t.id);}
 for(const o of raw.occupations){shape(o,['id','regionId','sourceSiteId','status','startedAt','paid','control','resistance','service']);checkRegion(o.regionId);if(typeof o.id!=='string'||ids.has(o.id)||!/^civilization-occupation-\d+$/.test(o.id)||!at(s,o.sourceSiteId)||!['active','released'].includes(o.status)||!finite(o.paid)||o.paid<600||!finite(o.startedAt)||o.startedAt>now(s)||['control','resistance','service'].some(k=>!finite(o[k])||o[k]>1))fail();ids.add(o.id);}
 const occupationRegions=new Set();for(const o of raw.occupations.filter(o=>o.status==='active')){if(occupationRegions.has(o.regionId))fail();occupationRegions.add(o.regionId);}
 for(const o of raw.supportOrders){shape(o,['id','agreementId','actorId','regionId','sourceSiteId','totalBudget','rate','paid','enabled','reason']);checkRegion(o.regionId);if(!s.campaign?.factions?.[o.actorId]||typeof o.id!=='string'||ids.has(o.id)||!/^civilization-support-\d+$/.test(o.id)||!raw.agreements.some(a=>a.id===o.agreementId&&a.regionId===o.regionId)||!at(s,o.sourceSiteId)||!finite(o.totalBudget)||o.totalBudget<60||o.totalBudget>6000000||!finite(o.rate)||o.rate<=0||o.rate>10000||!finite(o.paid)||o.paid>o.totalBudget||typeof o.enabled!=='boolean'||typeof o.reason!=='string')fail();ids.add(o.id);}
 if(!raw.observations||typeof raw.observations!=='object'||Array.isArray(raw.observations))fail();for(const [id,o]of Object.entries(raw.observations)){checkRegion(id);shape(o,['at','served','obligationPopulation','population','dependence','essentialCoverage','civilianServedPopulation','resistance','trust','fear','shortage','bloc','responseUntil']);if(['at','served','obligationPopulation','population','civilianServedPopulation','responseUntil'].some(k=>!finite(o[k]))||o.at>now(s)||['dependence','essentialCoverage','resistance','shortage'].some(k=>!finite(o[k])||o[k]>1)||['trust','fear'].some(k=>!finite(o[k])||o[k]>100)||!BLOCS[o.bloc])fail();}
 const receipts=new Set(),totals={};for(const r of raw.migrationReceipts){shape(r,['receiptId','agreementId','count']);if(typeof r.receiptId!=='string'||!r.receiptId||receipts.has(r.receiptId)||!ids.has(r.agreementId)||!Number.isSafeInteger(r.count)||r.count<=0)fail();receipts.add(r.receiptId);totals[r.agreementId]=(totals[r.agreementId]||0)+r.count;}for(const a of raw.agreements)if((totals[a.id]||0)!==a.departed)fail();
 for(const r of raw.responses){shape(r,['id','regionId','actorId','kind','paid','startedAt','until','causeRegionId']);checkRegion(r.regionId);checkRegion(r.causeRegionId);if(typeof r.id!=='string'||ids.has(r.id)||!/^civilization-response-\d+$/.test(r.id)||!s.campaign?.factions?.[r.actorId]||!['containment','alternative-services'].includes(r.kind)||!finite(r.paid)||r.paid<1||!finite(r.startedAt)||r.startedAt>now(s)||r.until!==r.startedAt+180)fail();ids.add(r.id);}
 for(const e of raw.events){shape(e,['at','kind','regionId','causeRegionId','text']);checkRegion(e.regionId);if(e.causeRegionId!==null)checkRegion(e.causeRegionId);if(!finite(e.at)||e.at>now(s)||typeof e.kind!=='string'||typeof e.text!=='string'||e.text.length>2000)fail();}
 for(const t of raw.transitions){shape(t,['id','regionId','sourceSiteId','kind','population','paid','remaining','at']);checkRegion(t.regionId);if(ids.has(t.id)||!/^civilization-transition-\d+$/.test(t.id)||!at(s,t.sourceSiteId)||!['continuity','abandonment'].includes(t.kind)||!finite(t.population)||t.population<=0||!finite(t.paid)||!finite(t.remaining)||t.remaining>t.paid||!finite(t.at)||t.at>now(s)||Math.abs(t.paid-(t.kind==='continuity'?t.population*.001*360:0))>1e-5)fail();ids.add(t.id);}
 // Material retirement and inspected commissioning must authorize each other.
 const materialSubstitutions=rows(s.livingPlanet?.humanServices?.substitutions);
 for(const receipt of materialSubstitutions){const contracts=raw.substitutions.filter(t=>t.id===receipt.receiptId&&['active','suspended'].includes(t.status)&&t.progress===120&&t.regionId===receipt.regionId&&t.people===receipt.people&&t.paid===receipt.people*.02&&receipt.committedAt>=t.startedAt+t.duration);if(contracts.length!==1)fail();}
 for(const t of raw.substitutions.filter(t=>t.progress===120)){if(materialSubstitutions.filter(receipt=>receipt.receiptId===t.id&&receipt.regionId===t.regionId&&receipt.people===t.people).length!==1)fail();}
 for(const id of ids)if(Number(id.split('-').at(-1))>raw.serial)fail();
 return structuredClone(raw);
}
/** Only actually treasury-funded, unexpired containment orders create interdiction. */
export function planetaryCivilizationTransportDanger(s,fromId,toId){
 const threatened=rows(state(s)?.responses).filter(r=>[fromId,toId].includes(r.regionId)&&r.kind==='containment'&&r.until>now(s));
 return clamp(threatened.reduce((n,r)=>n+r.paid/600,0),0,.5);
}

export function planetaryCivilizationDepartureObligation(s,api={},resolution='separate'){
 const m=state(s);if(!m)return {people:0,requiredReserveKg:0,unfundedKg:0,regions:[],reason:''};
 const obligations=regions(s,api).map(r=>{const observation=m.observations[r.id],history=rows(m.transitions).filter(t=>t.regionId===r.id);const people=obligation(s,r,api);const abandoned=history.some(t=>t.kind==='abandonment');const requiredReserveKg=people*.001*180,escrow=history.reduce((n,t)=>n+t.remaining,0),availableKg=(r.stockKg||0)+escrow;return {regionId:r.id,name:r.name,people,abandoned,requiredReserveKg,availableKg,unfundedKg:Math.max(0,requiredReserveKg-availableKg),servedPopulation:r.servedPopulation||0,civilianServedPopulation:r.civilianServedPopulation||0,sustainableSupplyKgPerSecond:r.sustainableSupplyKgPerSecond??null,essentialDemandKgPerSecond:r.essentialDemandKgPerSecond??null,ongoingViable:planetaryCivilizationOperatingRights(s,r.id,m.occupations.some(o=>o.regionId===r.id&&o.status==='active')?'occupation':'service',api).allowed&&r.operationIndependent===true&&finite(r.sustainableSupplyKgPerSecond)&&finite(r.essentialDemandKgPerSecond)&&r.sustainableSupplyKgPerSecond>=r.essentialDemandKgPerSecond&&r.networkHealth>=.8,rights:m.occupations.some(o=>o.regionId===r.id&&o.status==='active')?'occupied, not consenting':treaty(s,r,api)?'independent inspection and withdrawal':'independent government',authorityIds:[...(r.authorityIds||[])]};}).filter(r=>r.people>0);
 const blocked=obligations.find(r=>!r.abandoned&&(!r.ongoingViable||r.unfundedKg>1e-6||r.servedPopulation+r.civilianServedPopulation+1<r.people*.9));
 const deniedAutonomy=resolution==='bargain'&&obligations.find(r=>r.rights==='occupied, not consenting');
 return {people:obligations.reduce((n,r)=>n+r.people,0),requiredReserveKg:obligations.reduce((n,r)=>n+(r.abandoned?0:r.requiredReserveKg),0),unfundedKg:obligations.reduce((n,r)=>n+(r.abandoned?0:r.unfundedKg),0),regions:obligations,reason:deniedAutonomy?`A negotiated inheritance cannot call occupied ${deniedAutonomy.name} independent. Release its occupation or choose a different inheritance.`:blocked?`Earth still depends on you: restore ${blocked.name}'s actual services, sustainable ongoing supply, and three-minute reserve, fund continuity, or explicitly record abandonment. Withdrawing a charter does not erase its residents.`:''};
}
export function planetaryCivilizationEndingText(s,resolution,api={}){const q=planetaryCivilizationDepartureObligation(s,api,resolution);const restored=regions(s,api).reduce((n,r)=>n+(humanRegionalSubstitutionView(s,r.id).restoredFoodCapacity||0),0);if(!q.people)return restored>0?`Independent human food provision for ${Math.floor(restored).toLocaleString('en-US')} residents was restored by funded deliveries and public works before departure. Their earlier service contracts remain part of Earth's history, not a permanent claim on its people.`:'';const abandoned=q.regions.filter(r=>r.abandoned).reduce((n,r)=>n+r.people,0);return `Earth's actual commitments: ${Math.floor(restored).toLocaleString('en-US')} residents regained independent food provision through funded restoration. ${Math.floor(q.people).toLocaleString('en-US')} residents depended on these regional services. ${Math.floor(q.people-abandoned).toLocaleString('en-US')} retain sustainably supplied operating networks; ${Math.floor(abandoned).toLocaleString('en-US')} face explicitly recorded service abandonment. ${resolution==='join'?'These existing populations, support duties and separate governmental rights accompany the lineage arrangement.':resolution==='bargain'?'The bargain preserves negotiated inspection, withdrawal and the operating obligations, not ownership of its partners.':'The affected governments, ecology and service obligations remain part of the Earth left behind.'}`;}
