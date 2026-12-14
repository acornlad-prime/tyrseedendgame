// Import-free native permission query: no prospective mutation, treaty creation,
// module initialization or dependency back into governance/institutions.
const rows=x=>Array.isArray(x)?x:[];
// A stellar service request is backed by a real inhabited ship, not remote
// diplomatic reach. Transit keeps the already accepted destination available.
export function stellarCivicPresence(s,actorId,t){
 if(t?.act!==5||t.lineage||rows(s.lineage?.strategy?.holdings).includes(t.id))return false;
 const treaty=rows(s.governance?.agreements).find(a=>a.kind==='access'&&a.status==='active'&&rows(a.participants).includes(actorId));
 if(!treaty||!s.campaign?.factions?.[actorId]?.treaty||s.campaign.factions[actorId].relation<30)return false;
 if(t.owned&&t.health>0&&(t.organs?.heart>0||t.organs?.stellar_heart>0))return true;
 return rows(s.fleet?.vessels).some(v=>{
  const b=v.body,from=rows(s.sites).find(x=>x.id===(b?.voyage?.from||b?.location));
  if(v.ownerId!=='player'||v.controllerId!=='player'||!['ark','brood'].includes(v.role)||!b?.built||!(b.capital>0)||v.lostAt!==null)return false;
  if(!b.voyage&&b.location===t.id)return true;
  if(b.voyage&&b.voyage.to!==t.id)return false;
  if(!from?.owned||!from.discovered||from.ruined||from.health<=0||from.owner==='sibling'||rows(s.campaign?.daughters).some(d=>['entrusted','independent'].includes(d.status||'entrusted')&&rows(d.holdings||[d.siteId]).includes(from.id)))return false;
  if(from.owner&&(!s.campaign?.factions?.[from.owner]?.treaty||!rows(s.governance?.agreements).some(a=>a.kind==='access'&&a.status==='active'&&rows(a.participants).includes(from.owner)&&rows(a.siteIds).includes(from.id))))return false;
  return rows(from.neighbors).includes(t.id)&&rows(t.neighbors).includes(from.id)&&(from.act===5||from.id==='orbital'&&rows(from.structures).some(x=>x.id==='orbital_nursery')&&rows(s.discoveries).includes('stellar_navigation'));
 });
}
// Stellar destinations are already named along the ship's actual route. Their
// civic partner may grant contact before a survey, but discovery remains arrival-owned.
export function civicPowersProvisionalSite(s,actorId,t){
 return !!s.campaign?.factions?.[actorId]&&!!t&&(t.discovered||t.act===5)&&(t.act===5?(s.campaign?.act||1)>=4&&stellarCivicPresence(s,actorId,t):(t.act||1)<=(s.campaign?.act||1))&&t.owner===actorId&&t.population>0&&t.industry>0&&t.administration!=='rule'&&!t.ruined&&
  !rows(s.forces?.occupations).some(o=>o.siteId===t.id)&&
  !rows(s.campaign?.daughters).some(d=>['entrusted','independent'].includes(d.status||'entrusted')&&rows(d.holdings||[d.siteId]).includes(t.id));
}
export function civicPowersProvisionalAccess(s,actorId,siteId,purpose='local-works'){
 // Contact of a named neighboring port is not a survey of its interior. Only
 // the physical service landing may use this permission before actual arrival.
 if(purpose!=='service-foothold'&&!rows(s.sites).find(t=>t.id===siteId)?.discovered)return false;
 if(!['service-foothold','local-works','inspection'].includes(purpose)||!civicPowersProvisionalSite(s,actorId,rows(s.sites).find(t=>t.id===siteId)))return false;
 return rows(s.civicPowers?.accesses).some(r=>r.actorId===actorId&&r.siteId===siteId&&['provisional','earned'].includes(r.status));
}

// A pure narrowing gate for real native consumers. An empty reason never grants
// a berth, a treaty, personal consent, material or control over another body.
const boundaryPurposes={threshold:['visit','trade','service'],homes:['residence','care','exit'],gallery:['inspection','service'],core:['maintenance'],passage:['exit','transit']};
const boundaryKinds={visit:'threshold',trade:'threshold',service:'threshold',inspection:'gallery',maintenance:'core',residence:'homes',care:'homes',exit:'passage',transit:'passage'};
const awake=(s,t,id)=>Math.max(0,(t.organs?.[id]||0)-(rows(s.distributedBody?.sleepers).find(r=>r.siteId===t.id&&r.organId===id)?.amount||0));
export function civicPowersBoundaryReason(s,request={}){
 const {siteId,actorId,purpose='visit'}=request,t=rows(s.sites).find(t=>t.id===siteId),c=rows(s.civicPowers?.charters).find(c=>c.siteId===siteId&&c.status!=='withdrawn');
 if(!c||!t||!t.owned||t.ruined||t.health<=0)return '';
 // Native movement still checks a real receiving place. Zone rules never trap
 // residents, and never turn human entry permissions into metabolic controls.
 if(['exit','transit'].includes(purpose))return '';
 const otherMind=t.owner==='sibling'||rows(s.campaign?.daughters).some(d=>['entrusted','independent'].includes(d.status||'entrusted')&&rows(d.holdings||[d.siteId]).includes(siteId));
 if(actorId==='player'&&t.owned&&!otherMind&&!['residence','care'].includes(purpose))return '';
 const occupation=rows(s.forces?.occupations).find(o=>o.siteId===siteId),civicId=occupation?.previousOwner||(s.campaign?.factions?.[t.owner]?t.owner:null);
 // A historic charter cannot acquire authority over a successor body owner.
 if(otherMind||(t.owner||null)!==c.authority.owner||civicId!==c.authority.civicId||(occupation?.establishedAt??null)!==c.authority.occupationAt)return '';
 const kind=request.zoneId||boundaryKinds[purpose],z=rows(c.zones).find(z=>z.kind===kind);
 if(!z||!boundaryPurposes[kind]?.includes(purpose))return 'The named zone does not admit this purpose.';
 if(z.mode==='closed')return 'This named space is closed to entry; its protected exit remains available.';
 if(z.mode==='restricted')return 'This vital tissue remains outside the visitor’s granted remit.';
 if(z.mode==='resident'&&!(actorId===c.authority.civicId&&t.population>0))return 'Resident privacy excludes this actor; a host body is not consent to enter a home.';
 if(z.mode==='escorted'){
  if(c.status!=='active'||c.government&&(s.hungerSovereignty?.government!==c.government||s.hungerSovereignty?.strategy!==c.feeding))return 'The charter’s current escort authority is interrupted.';
  const escorts=rows(s.civicPowers?.institutions).filter(i=>i.charterId===c.id&&['science','transport'].includes(i.kind)&&(!request.escortInstitutionId||i.id===request.escortInstitutionId));
  const available=escorts.some(i=>i.kind==='science'?awake(s,t,'senses')&&awake(s,t,'cortex')&&c.authority.civicId:awake(s,t,'conduit')||rows(t.structures).some(x=>x.id==='living_transit'));
  if(!c.funded||!available||request.autoEscort===false&&!request.escortInstitutionId)return 'An escorted entry needs this charter’s maintained, awake scientific or transport institution.';
 }
 return '';
}
