import { humanFrontBudget } from './sustainable-human-front.js';
import {humanCoalitionStandingGuardQuote,releaseHumanCoalitionStandingGuard} from './forces.js';
import {institutionProjectTerms} from './institutions.js';
import { regionalCampaignScale } from './region-scale.js';
import { EARTH_SITES, EARTH_DOMAINS, earthDomainsForState, earthRoute, earthSiteName, earthSiteForState } from './earth-setting.js';
import { HUMAN_AGENDA_ACTORS as ACTORS } from './human-agendas-content.js';
import { marineRequiresPassage } from './hunger-marine.js';
import { HUMAN_COALITION_RULES as R, HUMAN_COALITION_STAGES as STAGES, HUMAN_COALITION_REFUGES as REFUGES } from './human-coalitions-content.js';
export { HUMAN_COALITION_RULES, HUMAN_COALITION_STAGES } from './human-coalitions-content.js';
const rows = x => Array.isArray(x) ? x : [];
const now = s => s.elapsed || 0;
const at = (s, id) => rows(s.sites).find(t => t.id === id);
const bank = (s, id) => s.campaign?.factions?.[id];
const active = c => c?.status === 'active';
const liveOperation = o => ['moving', 'holding', 'fighting'].includes(o?.status);
const harmful = e => ['death', 'devouring', 'custody', 'ecological', 'military-threat'].includes(e?.kind);
const observedAt = e => e.series?.lastObservedAt ?? e.observedAt;
const observation = e => e.series?.observations ?? 1;
const finite = (n, max = 1e12) => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= max;
const good = (message = '', extra = {}) => ({ ok: true, message, ...extra });
const bad = message => ({ ok: false, message });
const siteName = (s, id) => earthSiteName(id,s) || at(s, id)?.name || id;
const coalition = (s, id) => rows(s.humanCoalitions?.coalitions).find(c => c.id === id);
const nativeEvidence = (s, id) => rows(s.humanAgendas?.evidence).find(e => e.id === id);
const civic = (s, id, t) => !!t && t.owner === id && bank(s, id) && t.population > 0 && t.industry > 0 && t.administration !== 'rule' && t.act !== 5 && (t.act || 1) <= (s.campaign?.act || 1) && !rows(s.forces?.occupations).some(o => o.siteId === t.id) && !rows(s.campaign?.daughters).some(d => ['entrusted','independent'].includes(d.status) && rows(d.holdings || [d.siteId]).includes(t.id));
const sources = (s, c, id) => rows(s.sites).filter(t => c.scopeSiteIds.includes(t.id) && civic(s, id, t));
const scaleAt=(s,siteId)=>Math.min(32,regionalCampaignScale(s,siteId).multiplier||1);
const recordId = s => `human-coalition-${++s.humanCoalitions.serial}`;
function log(s, kind, c, text, api = {}) {
  s.humanCoalitions.history.push({ at: now(s), kind, coalitionId: c.id, siteId: c.siteId, text });
  s.humanCoalitions.history = s.humanCoalitions.history.slice(-R.historyLimit);
  if (at(s, c.siteId)?.discovered) api.note?.(s, text, kind === 'fractured' ? 'warning' : 'story');
}
/** A missing old-save owner starts today, with exact existing witness totals as
 * its baseline. Historical deaths never become retroactive paid conferences. */
export function createHumanCoalitions(s = {}) {
  return { version: R.version, createdAt: now(s), lastTickAt: now(s), nextDecisionAt: now(s) + R.decisionInterval, serial: 0,
    seen: Object.fromEntries(rows(s.humanAgendas?.evidence).map(e => [e.id, { observation: observation(e), people: e.people || 0 }])),
    evidence: [], coalitions: [], admissions: [], contributions: [], history: [] };
}
function observe(s) {
  const m = s.humanCoalitions;
  for (const e of rows(s.humanAgendas?.evidence)) {
    const old = m.seen[e.id];
    if (old && old.observation >= observation(e)) continue;
    if (!old && Object.keys(m.seen).length >= R.evidenceLimit) continue;
    m.seen[e.id] = { observation: observation(e), people: e.people || 0 };
    if (!harmful(e) || observedAt(e) < m.createdAt || !ACTORS[e.actorId] || !at(s, e.siteId)) continue;
    let r = m.evidence.find(x => x.evidenceId === e.id);
    if (!r) {
      if (m.evidence.length >= R.evidenceLimit) continue;
      r = { evidenceId: e.id, actorId: e.actorId, siteId: e.siteId, witnessId: e.series?.lastWitnessId || e.witnessId, kind: e.kind, baselinePeople: old?.people || 0, people: 0, amount: 0, observedAt: observedAt(e), observation: observation(e) };
      m.evidence.push(r);
    }
    r.people = Math.max(0, (e.people || 0) - r.baselinePeople); r.amount = e.amount || 0;
    r.observedAt = observedAt(e); r.observation = observation(e); r.witnessId = e.series?.lastWitnessId || e.witnessId;
  }
}
// Distinct institutions can witness the same receipt. Count its people once.
function threatEvidence(s, siteId, after = -1, evidenceIds = null) {
  const all = rows(s.humanCoalitions?.evidence).filter(e => e.siteId === siteId && e.observedAt > after && (!evidenceIds || evidenceIds.includes(e.evidenceId)));
  const unique = new Map();
  for (const e of all) { const n = nativeEvidence(s, e.evidenceId); if (!n) continue; const key = JSON.stringify(n.source); const old = unique.get(key); if (!old || e.people > old.people || e.observedAt > old.observedAt) unique.set(key, e); }
  const events = [...unique.values()], deaths = events.filter(e => ['death','devouring'].includes(e.kind)).reduce((n,e) => n + e.people, 0);
  const custody = events.filter(e => e.kind === 'custody').reduce((n,e) => n + e.people, 0), ecology = Math.max(0, ...events.filter(e => e.kind === 'ecological').map(e => e.amount));
  return { all, deaths, custody, ecology, military: events.some(e => e.kind === 'military-threat'), latest: Math.max(0, ...all.map(e => e.observedAt)), severe: deaths >= Math.min(1000000,100000*scaleAt(s,siteId)) || custody >= Math.min(1000000,100000*scaleAt(s,siteId)) || deaths > 0 && ecology >= .65 };
}
// A later agreement may cite only events witnessed after the previous mandate
// ended. Historical evidence remains intact for its original coalition.
function previousMandateEnd(s,c){return Math.max(-1,...rows(s.humanCoalitions?.coalitions).filter(p=>p.id!==c.id&&p.siteId===c.siteId&&p.endedAt!==null&&p.formedAt<c.formedAt).map(p=>p.endedAt));}
function commitmentLimit(stage) { return R[stage === 'mutual-aid' ? 'mutualCommitment' : `${stage}Commitment`]; }
function pledge(s, c, stage) {
  for (const id of c.members) {
    const p = c.commitments.find(p => p.actorId === id);
    const committed = contributionCost(s, c.id, id);
    p.limit = Math.max(p.limit, Math.min(commitmentLimit(stage)*scaleAt(s,c.siteId), committed + Math.max(0, bank(s,id).biomass - R.treasuryFloor)));
  }
}
function contributionCost(s, coalitionId, actorId) { return rows(s.humanCoalitions?.contributions).filter(r => r.coalitionId === coalitionId && r.actorId === actorId && !r.fundingDomainId).reduce((n,r) => n + r.cost,0) + rows(s.humanCoalitions?.admissions).filter(a=>a.coalitionId===coalitionId&&a.actorId===actorId).reduce((n,a)=>n+a.paid,0); }
function reservedAdmissionFees(s,coalitionId,actorId,exceptId=null){return rows(s.humanCoalitions?.admissions).filter(a=>a.coalitionId===coalitionId&&a.actorId===actorId&&a.id!==exceptId&&a.status==='active'&&a.nativeId).reduce((n,a)=>{const p=admissionNative(s,a.nativeSystem,a.nativeId);return n+(['preparing','building'].includes(p?.status)?Math.max(0,Math.min(a.quota,p.plannedPopulation)-a.moved)*a.feePerPerson:0);},0);}
function available(s, c, actorId, exceptAdmissionId=null) { const reserved=reservedAdmissionFees(s,c.id,actorId,exceptAdmissionId),budget=humanFrontBudget(s,actorId,{exceptAdmissionId});return Math.max(0, Math.min((bank(s,actorId)?.biomass || 0)-budget.reserve-budget.promised, (c.commitments.find(p => p.actorId === actorId)?.limit || 0) - contributionCost(s,c.id,actorId)-reserved)); }
function receipt(s, c, p) {
  const r = { id: recordId(s), coalitionId:c.id, actorId:p.actorId, receivingActorId:p.receivingActorId || p.actorId, kind:p.kind, sourceId:p.sourceId, targetId:p.targetId, nativeSystem:p.nativeSystem, nativeId:p.nativeId || null, cost:p.cost, amount:p.amount || 0, fundingDomainId:p.fundingDomainId || null, createdAt:now(s) };
  if (r.nativeSystem === 'human-coalitions') r.nativeId = r.id;
  s.humanCoalitions.contributions.push(r); return r;
}
function formCoalition(s, siteId, api) {
  const m=s.humanCoalitions, prior=m.coalitions.filter(c=>c.siteId===siteId).at(-1), evidence=threatEvidence(s,siteId,prior?.endedAt ?? -1);
  if (!evidence.all.length || now(s)-evidence.latest>=R.quietSeconds || prior && active(prior) || m.coalitions.length >= R.coalitionLimit) return;
  const t=at(s,siteId), scope=[siteId,...rows(t?.neighbors)].filter(id=>at(s,id)?.act!==5 && (at(s,id)?.act||1)<=s.campaign.act);
  // A paid communications meeting shares only this exact witnessed theater.
  const members=Object.keys(ACTORS).filter(id=>evidence.all.some(e=>e.actorId===id) || scope.some(siteId=>civic(s,id,at(s,siteId)))).filter(id=>scope.some(siteId=>civic(s,id,at(s,siteId))));
  if(members.length<2 || m.contributions.length+members.length>R.contributionLimit)return;
  const c={id:recordId(s),regionId:EARTH_SITES[siteId]?.continent || 'Earth',siteId,scopeSiteIds:[...new Set(scope)],members,stage:'alarm',status:'active',formedAt:now(s),endedAt:null,evidenceIds:evidence.all.map(e=>e.evidenceId),objective:{kind:'protect',siteId},why:'Independent witnesses shared a paid warning about this exact place.',lastObservedAt:evidence.latest,lastAttemptAt:now(s)-R.decisionInterval,commitments:members.map(actorId=>({actorId,limit:bank(s,actorId).biomass>=R.informationCost+R.treasuryFloor?R.informationCost:0})),reason:''};
  m.coalitions.push(c);
  for(const id of members){const f=bank(s,id),cost=c.commitments.find(p=>p.actorId===id).limit;f.biomass-=cost;f.spent+=cost;const source=sources(s,c,id)[0];receipt(s,c,{actorId:id,kind:'information',sourceId:source.id,targetId:siteId,nativeSystem:'human-coalitions',cost});for(const knownId of [...evidence.all.map(e=>e.siteId),...scope.filter(siteId=>members.some(actorId=>civic(s,actorId,at(s,siteId))))])if(!rows(f.knownSites).includes(knownId))f.knownSites.push(knownId);}
  log(s,'formed',c,`${members.map(id=>ACTORS[id].name).join(' and ')} share the witnessed warning at ${siteName(s,siteId)}. Their governments, assets and commands remain separate.`,api);
}
export function humanCoalitionAllies(s, actorA, actorB, {coalitionId,siteId,provinceId,purpose}={}) {
  const c=coalition(s,coalitionId), targetId=siteId || provinceId;
  if(!active(c)||!c.members.includes(actorA)||!c.members.includes(actorB)||!c.scopeSiteIds.includes(targetId)||!['aid','defend','escort','contain','refuge'].includes(purpose))return false;
  if(purpose==='refuge')return c.stage!=='alarm';
  if(purpose==='aid')return c.stage!=='alarm';
  if(!['mutual-aid','existential'].includes(c.stage))return false;
  if(purpose==='contain')return c.objective.kind==='contain'&&c.objective.siteId===targetId;
  return at(s,targetId)?.owner===actorB && civic(s,actorB,at(s,targetId));
}
export const areCoalitionAllies=humanCoalitionAllies;
export function humanCoalitionAllows(s,coalitionId,actorId,hostActorId,siteId,purpose){return humanCoalitionAllies(s,actorId,hostActorId,{coalitionId,siteId,purpose});}
function refugeAsset(s,siteId){return rows(s.institutions?.projects).filter(p=>p.siteId===siteId&&REFUGES[p.kind]&&p.status==='active'&&p.arrears===0&&p.paid?.institution>0);}
function paidRefugeCapacity(p){return (REFUGES[p.kind]||0)*(p.regionalTier||1);}
function refugeCapacity(s,siteId){return refugeAsset(s,siteId).reduce((n,p)=>n+paidRefugeCapacity(p),0);}
function occupancy(s,siteId,exceptId=null){return rows(s.humanCoalitions?.admissions).filter(a=>a.targetId===siteId&&a.id!==exceptId).reduce((n,a)=>n+(a.status==='active'?a.quota:a.moved),0);}
function unsafe(s,siteId){return rows(s.forces?.operations).some(o=>liveOperation(o)&&o.actorId==='player'&&o.kind!=='defend'&&o.targetId===siteId)||rows(s.humanCoalitions?.evidence).some(e=>e.siteId===siteId&&now(s)-e.observedAt<180&&(['death','devouring','custody','military-threat'].includes(e.kind)||e.kind==='ecological'&&e.amount>=.25));}
/** Read-only signed capacity quote. It cannot move people or charge a fee. */
export function humanCoalitionAdmission(s,actorId,sourceId,targetId,{admissionId=null,nativeSystem=null,nativeId=null,transportId=null}={},api={}) {
  const a=rows(s.humanCoalitions?.admissions).find(a=>(!admissionId||a.id===admissionId)&&a.actorId===actorId&&a.sourceId===sourceId&&a.targetId===targetId&&a.status==='active');
  if(!a||!humanCoalitionAllies(s,actorId,a.receivingActorId,{coalitionId:a.coalitionId,siteId:targetId,purpose:'refuge'}))return null;
  const source=at(s,sourceId),target=at(s,targetId);
  if(!civic(s,actorId,source)||!civic(s,a.receivingActorId,target)||!rows(source.neighbors).includes(targetId)||!rows(target.neighbors).includes(sourceId)||unsafe(s,targetId))return null;
  if(a.nativeId&&(a.nativeSystem!==nativeSystem||a.nativeId!==nativeId))return null;
  if(nativeSystem&&!['human-agendas','institutions','institutions-passengers'].includes(nativeSystem))return null;
  if(marineRequiresPassage(source,target)&&nativeSystem&&nativeSystem!=='institutions-passengers')return null;
  if(transportId){const transport=api.humanPassengerTransport?.(s,transportId);if(!transport||transport.actorId!==actorId||transport.sourceId!==sourceId||transport.targetId!==targetId||!transport.paid)return null;}
  const room=Math.max(0,Math.min(a.quota-a.moved,refugeCapacity(s,targetId)-occupancy(s,targetId,a.id)-a.moved,1e10-target.population));
  if(room<1)return null;
  return {id:a.id,actorId,receivingActorId:a.receivingActorId,sourceId,targetId,route:[sourceId,targetId],remainingPopulation:Math.floor(room),feePerPerson:a.feePerPerson};
}
function admissionNative(s,system,id){return rows(system==='human-agendas'?s.humanAgendas?.plans:system==='institutions-passengers'?s.institutions?.passengerManifests:s.institutions?.projects).find(p=>p.id===id);}
// Earlier refuge preparation commissioned the Combine's ordinary alternative
// factory and mislabeled its paid receipt. Preserve that real native project,
// never reinterpret its production service as capacity for receiving people.
function legacyIndependentService(s,r,p=admissionNative(s,r.nativeSystem,r.nativeId)){
  return r.nativeSystem==='institutions'&&r.kind==='refuge'&&r.actorId==='combine'&&r.receivingActorId===r.actorId&&r.amount===0&&r.fundingDomainId===null&&
    p?.kind==='alternative_factory'&&p.actorId===r.actorId&&p.siteId===r.sourceId&&p.siteId===r.targetId&&p.startedAt===r.createdAt&&p.targetId===null&&!p.joint&&
    p.paid?.institution===r.cost&&r.cost===institutionProjectTerms(p)?.cost&&p.paid.player===0&&p.plannedPopulation===0&&p.movedPopulation===0&&
    !rows(s.humanCoalitions?.admissions).some(a=>rows(a.refugeIds).includes(p.id)||a.nativeSystem==='institutions'&&a.nativeId===p.id);
}
export function commitHumanCoalitionAdmission(s,permit,actualCount,{nativeSystem,nativeId,transportId=null}={},api={}) {
  if(!permit||!Number.isSafeInteger(actualCount)||actualCount<1)return false;
  const a=rows(s.humanCoalitions?.admissions).find(a=>a.id===permit.id),p=admissionNative(s,nativeSystem,nativeId);
  if(!a||!p||!['human-agendas','institutions','institutions-passengers'].includes(nativeSystem))return false;
  if(nativeSystem==='institutions-passengers'){
    const q=humanCoalitionAdmission(s,a.actorId,a.sourceId,a.targetId,{admissionId:a.id,nativeSystem,nativeId,transportId},api),t=api.humanPassengerTransport?.(s,transportId);
    if(!q||!t||t.status!=='preparing'||!t.paid||t.capacity<actualCount||p.status!=='preparing'||p.count!==actualCount||p.transportId!==transportId||p.actorId!==a.actorId||p.receivingActorId!==a.receivingActorId||p.sourceId!==a.sourceId||p.targetId!==a.targetId||p.admissionId!==a.id||actualCount>q.remainingPopulation||a.moved>0)return false;
    const cost=actualCount*a.feePerPerson,f=bank(s,a.actorId),receiver=bank(s,a.receivingActorId);if(f.biomass+1e-8<cost||available(s,coalition(s,a.coalitionId),a.actorId,a.id)+1e-8<cost)return false;
    f.biomass-=cost;f.spent+=cost;receiver.biomass+=cost;receiver.earned+=cost;a.moved=actualCount;a.paid=cost;a.nativeSystem=nativeSystem;a.nativeId=nativeId;a.status='exhausted';a.endedAt=now(s);return true;
  }
  const q=humanCoalitionAdmission(s,a.actorId,a.sourceId,a.targetId,{admissionId:a.id,nativeSystem,nativeId});
  const sourceId=nativeSystem==='human-agendas'?p.sourceId:p.siteId,duration=nativeSystem==='human-agendas'?p.duration:(api.institutionProjectTerms?.(p)?.duration||120+30*Math.ceil(Math.log2(p.regionalTier||1)));
  if(!q||p.actorId!==a.actorId||sourceId!==a.sourceId||p.targetId!==a.targetId||p.admissionId!==a.id||!['preparing','building'].includes(p.status)||!['evacuate','evacuation','shelter_evacuation'].includes(p.kind)||actualCount>q.remainingPopulation||actualCount>Math.floor(p.plannedPopulation*p.progress/duration)-p.movedPopulation)return false;
  const cost=actualCount*a.feePerPerson,f=bank(s,a.actorId),recipient=bank(s,a.receivingActorId);if(f.biomass+1e-8<cost||available(s,coalition(s,a.coalitionId),a.actorId,a.id)+1e-8<cost)return false;
  f.biomass-=cost;f.spent+=cost;recipient.biomass+=cost;recipient.earned+=cost;a.moved+=actualCount;a.paid+=cost;a.nativeSystem=nativeSystem;a.nativeId=nativeId;
  if(a.moved===a.quota){a.status='exhausted';a.endedAt=now(s);}return true;
}
export function humanCoalitionPassengerArrivalReason(s,admissionId,manifestId,api={}){
  const a=rows(s.humanCoalitions?.admissions).find(a=>a.id===admissionId),p=admissionNative(s,'institutions-passengers',manifestId);
  if(!a||!p||a.nativeSystem!=='institutions-passengers'||a.nativeId!==manifestId||a.status==='closed'||!active(coalition(s,a.coalitionId)))return 'The named receiving agreement is no longer in force.';
  if(!civic(s,a.receivingActorId,at(s,a.targetId))||unsafe(s,a.targetId))return 'The receiving authority or safe destination no longer survives.';
  if(refugeCapacity(s,a.targetId)-occupancy(s,a.targetId,a.id)<a.moved)return 'The paid receiving refuge no longer has its promised maintained capacity.';
  return '';
}
function prepareRefuges(s,c,api){
  if(c.stage==='alarm')return;
  const evidence=threatEvidence(s,c.siteId,-1,c.evidenceIds),sourceOptions=c.members.flatMap(id=>sources(s,c,id)).filter(t=>t.id===c.siteId||evidence.all.some(e=>e.witnessId===t.id));
  for(const source of sourceOptions){
    for(const target of rows(s.sites).filter(t=>c.scopeSiteIds.includes(t.id)&&t.owner!==source.owner&&c.members.includes(t.owner)&&civic(s,t.owner,t)&&rows(source.neighbors).includes(t.id)&&rows(t.neighbors).includes(source.id)&&!unsafe(s,t.id))){
      if(!refugeAsset(s,target.id).length){
        const kind=ACTORS[target.owner].alternative;
        // An industrial alternative can be a legitimate native civic asset,
        // but it cannot satisfy this refuge request or sign receiving places.
        if(!REFUGES[kind])continue;
        const q=api.institutionResidentProjectQuote?.(s,target.owner,kind,target.id),cost=(q?.institutionCost??q?.institutionalCost)||({protected_refuge:160,civic_utilities:120,independent_habitat:160}[kind]||0)*(s.earthCensusProfile==='earth-2040-v030'?scaleAt(s,target.id):1);
        if(cost&&available(s,c,target.owner)>=cost&&s.humanCoalitions.contributions.length<R.contributionLimit&&!rows(s.institutions?.projects).some(p=>p.siteId===target.id&&p.kind===kind&&['building','active','suspended'].includes(p.status))){const r=api.institutionResidentProject?.(s,target.owner,kind,target.id);if(r?.ok)receipt(s,c,{actorId:target.owner,kind:'refuge',sourceId:target.id,targetId:target.id,nativeSystem:'institutions',nativeId:r.projectId,cost:rows(s.institutions?.projects).find(p=>p.id===r.projectId)?.paid?.institution||cost});}
        continue;
      }
      if(s.humanCoalitions.admissions.length>=R.admissionLimit||s.humanCoalitions.admissions.some(a=>a.coalitionId===c.id&&a.sourceId===source.id&&a.targetId===target.id))continue;
      const quota=Math.floor(Math.min(R.admissionQuota,100000*scaleAt(s,source.id),source.population,refugeCapacity(s,target.id)-occupancy(s,target.id)));if(quota<=0)continue;
      const a={id:recordId(s),coalitionId:c.id,actorId:source.owner,receivingActorId:target.owner,sourceId:source.id,targetId:target.id,route:[source.id,target.id],quota,moved:0,feePerPerson:R.admissionFee,paid:0,refugeIds:refugeAsset(s,target.id).map(p=>p.id),status:'active',nativeSystem:null,nativeId:null,createdAt:now(s),endedAt:null};s.humanCoalitions.admissions.push(a);
      log(s,'refuge',c,`${ACTORS[target.owner].name} admits up to ${quota.toLocaleString('en-US')} residents from ${siteName(s,source.id)} into its already paid refuge at ${siteName(s,target.id)}. Their original civic identity remains; transport and reception must still be paid.`,api);
    }
  }
}
function launchConvoys(s,c,api){
  for(const a of s.humanCoalitions.admissions.filter(a=>a.coalitionId===c.id&&a.status==='active'&&!a.nativeId)){
    if(marineRequiresPassage(at(s,a.sourceId),at(s,a.targetId))){
      const p={coalitionId:c.id,actorId:a.actorId,receivingActorId:a.receivingActorId,sourceId:a.sourceId,targetId:a.targetId,kind:'passengers',transportTier:s.earthCensusProfile==='earth-2040-v030'?'regional':'district',count:Math.min(a.quota-a.moved,10000*Math.min(scaleAt(s,a.sourceId),scaleAt(s,a.targetId))),admissionId:a.id},q=api.humanCoalitionDispatchQuote?.(s,p);
      if(q?.ok&&q.cost+p.count*a.feePerPerson<=available(s,c,a.actorId)&&s.humanCoalitions.contributions.length<R.contributionLimit){const r=api.dispatchHumanCoalition?.(s,p);if(r?.ok)receipt(s,c,{...p,nativeSystem:r.nativeSystem,nativeId:r.id,cost:r.cost,amount:r.amount});}
      continue;
    }
    const e=rows(s.humanAgendas?.evidence).find(e=>e.actorId===a.actorId&&harmful(e)&&(e.siteId===a.sourceId||rows(at(s,a.sourceId)?.neighbors).includes(e.siteId)));
    if(!e||s.humanCoalitions.contributions.length>=R.contributionLimit)continue;
    const p={actorId:a.actorId,kind:'evacuate',siteId:e.siteId,sourceId:a.sourceId,targetId:a.targetId,evidenceId:e.id,admissionId:a.id},q=api.humanAgendaPlanQuote?.(s,p),cost=q?.cost||90*scaleAt(s,a.sourceId),reception=(q?.plannedPopulation??a.quota)*a.feePerPerson;
    if(q&&!q.ok||available(s,c,a.actorId)<cost+reception){c.reason=q?.reason||q?.message||'The departing institution cannot yet pay its promised native civilian transport.';continue;}
    const r=api.humanAgendasAction?.(s,'life-human-plan-start',p);
    if(r?.ok){a.nativeSystem='human-agendas';a.nativeId=r.planId;receipt(s,c,{actorId:a.actorId,receivingActorId:a.receivingActorId,kind:'evacuation',sourceId:a.sourceId,targetId:a.targetId,nativeSystem:'human-agendas',nativeId:r.planId,cost:admissionNative(s,'human-agendas',r.planId)?.cost||cost});}
  }
}
function dispatchHinterland(s,c,api){
  if(c.stage==='alarm'||!api.humanCoalitionDispatchQuote||!api.dispatchHumanCoalition)return;
  for(const id of c.members){
    const prior=s.humanCoalitions.contributions.filter(r=>r.coalitionId===c.id&&r.actorId===id&&r.fundingDomainId);
    if(bank(s,id).biomass>=120*scaleAt(s,c.siteId)||prior.length>=2||prior.some(r=>nativeStatus(s,r)==='active')||prior.length&&now(s)-prior.at(-1).createdAt<180)continue;
    let sent=false;hinterlandRoute:for(const source of sources(s,c,id))for(const domain of earthDomainsForState(s).filter(d=>d.gatewaySiteIds.includes(source.id)&&d.continent===EARTH_SITES[source.id]?.continent)){
      const p={coalitionId:c.id,actorId:id,receivingActorId:id,sourceId:source.id,targetId:source.id,kind:'aid',transportTier:s.earthCensusProfile==='earth-2040-v030'?'regional':'district',amount:180*scaleAt(s,source.id),fundingDomainId:domain.id},q=api.humanCoalitionDispatchQuote(s,p);
      if(!q?.ok||!finite(q.cost)||s.humanCoalitions.contributions.length>=R.contributionLimit){c.reason=q?.reason||q?.message||'The existing hinterland reserve cannot fund this bounded route.';continue;}
      const r=api.dispatchHumanCoalition(s,p);if(r?.ok){receipt(s,c,{...p,nativeSystem:r.nativeSystem,nativeId:r.id,cost:r.cost,amount:r.amount});sent=true;break hinterlandRoute;}
    }if(sent)c.reason='A bounded national relief package is travelling from its existing finite hinterland reserve. No material reaches the civic treasury before arrival.';
  }
}
function dispatchAid(s,c,api){
  if(!api.humanCoalitionDispatchQuote||!api.dispatchHumanCoalition||c.stage==='alarm')return;
  for(const donor of c.members){
    if(s.humanCoalitions.contributions.some(r=>r.coalitionId===c.id&&r.actorId===donor&&r.kind==='aid'))continue;
    const recipients=c.members.filter(id=>id!==donor&&bank(s,id).biomass+40<bank(s,donor).biomass).sort((a,b)=>bank(s,a).biomass-bank(s,b).biomass);
    for(const receiver of recipients){let done=false;aidRoute:for(const from of sources(s,c,donor))for(const to of sources(s,c,receiver)){
      const p={coalitionId:c.id,actorId:donor,receivingActorId:receiver,sourceId:from.id,targetId:to.id,kind:'aid',transportTier:s.earthCensusProfile==='earth-2040-v030'?'regional':'district',amount:60*scaleAt(s,c.siteId)},q=api.humanCoalitionDispatchQuote(s,p);if(!q?.ok||!finite(q.cost)||q.cost>available(s,c,donor)||s.humanCoalitions.contributions.length>=R.contributionLimit)continue;
      const r=api.dispatchHumanCoalition(s,p);if(!r?.ok){c.reason=r?.message||'The named native dispatch could not begin.';continue;}receipt(s,c,{...p,nativeSystem:r.nativeSystem,nativeId:r.id,cost:r.cost,amount:r.amount});done=true;break aidRoute;
    }if(done)break;}
  }
}
function dispatchProtection(s,c,api){
  if(!['mutual-aid','existential'].includes(c.stage)||!api.humanCoalitionDispatchQuote||!api.dispatchHumanCoalition)return;
  const host=at(s,c.objective.siteId)?.owner,receiver=c.members.includes(host)?host:c.members[0];
  for(const id of c.members){
    if(s.humanCoalitions.contributions.some(r=>r.coalitionId===c.id&&r.actorId===id&&['defend','contain','escort'].includes(r.kind)))continue;
    for(const source of sources(s,c,id)){
      const kind=c.objective.kind==='contain'?'contain':'defend',targetId=kind==='contain'?c.siteId:(sources(s,c,receiver).find(t=>t.id===c.siteId)||sources(s,c,receiver)[0])?.id;if(!targetId)continue;
      const p={coalitionId:c.id,actorId:id,receivingActorId:receiver,sourceId:source.id,targetId,kind,transportTier:s.earthCensusProfile==='earth-2040-v030'?'regional':'district',amount:Math.min(2000,ACTORS[id].support*scaleAt(s,c.siteId)),objective:c.objective};
      let q=api.humanCoalitionDispatchQuote(s,p),standing=null;
      if(!q?.ok){standing=humanCoalitionStandingGuardQuote(s,p,api);if(standing.ok)q=standing.quote;}
      if(!q?.ok||!finite(q.cost)||q.cost>available(s,c,id)||s.humanCoalitions.contributions.length>=R.contributionLimit){c.reason=q?.reason||q?.message||'The pledged finite material cannot pay for this route and its independent formations.';continue;}
      if(standing?.ok&&!releaseHumanCoalitionStandingGuard(s,p,standing.operationId,api).ok)continue;
      const r=api.dispatchHumanCoalition(s,p);if(r?.ok){receipt(s,c,{...p,nativeSystem:r.nativeSystem,nativeId:r.id,cost:r.cost,amount:r.amount});break;}
    }
  }
}
function delivery(s,r){
  if(r.nativeSystem==='human-coalition-logistics'){const p=rows(s.humanCoalitionLogistics?.shipments).find(p=>p.id===r.nativeId);return ['delivered','arrived'].includes(p?.status);}
  if(r.nativeSystem==='human-agendas')return (admissionNative(s,'human-agendas',r.nativeId)?.movedPopulation||0)>0;
  return false;
}
function close(s,c,status,reason,api){c.status=status;c.endedAt=now(s);c.reason=reason;for(const a of s.humanCoalitions.admissions.filter(a=>a.coalitionId===c.id&&a.status==='active')){a.status='closed';a.endedAt=now(s);}log(s,status,c,reason,api);}
export function humanCoalitionsTick(s,_forecast={},dt=0,api={}){
  const m=s.humanCoalitions;if(!m||s.ending||s.campaign?.act<3||!finite(dt)||dt<=0)return;
  m.lastTickAt=now(s);observe(s);if(now(s)<m.nextDecisionAt)return;m.nextDecisionAt=now(s)+R.decisionInterval;
  for(const siteId of [...new Set(m.evidence.map(e=>e.siteId))])formCoalition(s,siteId,api);
  for(const c of m.coalitions.filter(active)){
    const e=threatEvidence(s,c.siteId,previousMandateEnd(s,c));c.evidenceIds=[...new Set([...c.evidenceIds,...e.all.map(e=>e.evidenceId)])];c.lastObservedAt=e.latest;
    if(c.members.filter(id=>sources(s,c,id).length).length<2){close(s,c,'fractured','The coalition loses independent functioning support from at least two members. Surviving people, paid assets and military losses remain where they are.',api);continue;}
    if(now(s)-c.lastObservedAt>=R.quietSeconds&&!m.contributions.some(r=>r.coalitionId===c.id&&pendingCommitment(s,r))&&!pendingAdmissionWork(s,c,api)){close(s,c,'stood-down','No fresh witnessed threat renewed this limited mandate. Shared mobilization stands down; past losses, admissions and paid commitments remain.',api);continue;}
    const delivered=m.contributions.some(r=>r.coalitionId===c.id&&delivery(s,r));
    if(delivered)pledge(s,c,c.stage);
    const stage=e.severe?'existential':delivered?'mutual-aid':e.deaths+e.custody>0||e.ecology>=.2||e.military?'refuge':'alarm';
    if(Object.keys(STAGES).indexOf(stage)>Object.keys(STAGES).indexOf(c.stage)){c.stage=stage;pledge(s,c,stage);c.why=e.severe?'Witnessed mass loss or lethal encroachment has made a joint survival campaign necessary.':delivered?'Paid aid or actual refugees have arrived; members now coordinate the next protective task.':'The witnessed threat puts residents or their independent homes at risk.';c.objective={kind:e.severe&&at(s,c.siteId)?.owned?'contain':'protect',siteId:c.siteId};log(s,'stage',c,`${STAGES[stage]} at ${siteName(s,c.siteId)}: ${c.why} Each member has a bounded commitment against its own remaining resources.`,api);}
    if(now(s)-c.lastAttemptAt<R.decisionInterval)continue;c.lastAttemptAt=now(s);dispatchHinterland(s,c,api);prepareRefuges(s,c,api);launchConvoys(s,c,api);dispatchAid(s,c,api);dispatchProtection(s,c,api);
    const work=m.contributions.filter(r=>r.coalitionId===c.id&&r.kind!=='information');
    if(work.length&&c.members.every(id=>available(s,c,id)<20)&&!work.some(r=>pendingCommitment(s,r)))close(s,c,'fractured','The promised contributions are exhausted. There is no replacement war budget; renewed joint work requires a newly witnessed event and surviving independent resources.',api);
  }
}
// A signed departure can wait for already-paid, progressing native work to
// release its actor's single planning slot. An unfunded or permanently blocked
// promise does not keep an otherwise quiet mandate alive.
function pendingAdmissionWork(s,c,api){
  return s.humanCoalitions.admissions.some(a=>{
    if(a.coalitionId!==c.id||a.status!=='active'||a.nativeId||marineRequiresPassage(at(s,a.sourceId),at(s,a.targetId)))return false;
    if(!humanCoalitionAdmission(s,a.actorId,a.sourceId,a.targetId,{admissionId:a.id},api))return false;
    const e=rows(s.humanAgendas?.evidence).find(e=>e.actorId===a.actorId&&harmful(e)&&(e.siteId===a.sourceId||rows(at(s,a.sourceId)?.neighbors).includes(e.siteId)));
    if(!e)return false;
    const q=api.humanAgendaPlanQuote?.(s,{actorId:a.actorId,kind:'evacuate',siteId:e.siteId,sourceId:a.sourceId,targetId:a.targetId,evidenceId:e.id,admissionId:a.id});
    if(!q||available(s,c,a.actorId)<q.cost+q.plannedPopulation*a.feePerPerson)return false;
    if(q.ok)return true;
    return rows(s.humanAgendas?.plans).some(p=>p.actorId===a.actorId&&p.cost>0&&(p.status==='preparing'&&p.progress<p.duration||p.status==='committed'&&p.kind==='alternative'&&rows(s.institutions?.projects).some(j=>j.id===p.resultId&&j.status==='building'&&j.progress<(api.institutionProjectTerms?.(j)?.duration||Infinity))));
  });
}
function pendingCommitment(s,r){const status=nativeStatus(s,r);if(r.nativeSystem==='institutions'&&r.kind==='refuge'){const p=admissionNative(s,r.nativeSystem,r.nativeId);return p?.status==='building';}return status==='active';}
function nativeStatus(s,r){
  if(r.nativeSystem==='human-coalitions')return 'completed';
  const p=r.nativeSystem==='forces'?rows(s.forces?.operations).find(p=>p.id===r.nativeId):r.nativeSystem==='human-coalition-logistics'?rows(s.humanCoalitionLogistics?.shipments).find(p=>p.id===r.nativeId):admissionNative(s,r.nativeSystem,r.nativeId);
  if(!p)return 'unavailable';return ['moving','travelling','returning','stranded','holding','fighting','building','preparing','ready','committed','active','suspended'].includes(p.status)?'active':p.status;
}
/** This opens the existing paid local safeguard, with its normal refusal,
 * restitution and independent-inspection requirements. It cannot buy amnesty. */
export function humanCoalitionsAction(s,action,p={},api={}){
  if(!['life-coalition-safeguard','human-coalition-safeguard'].includes(action))return null;const c=coalition(s,p.coalitionId);
  if(!active(c)||!c.members.includes(p.actorId)||!c.scopeSiteIds.includes(p.siteId)||!at(s,p.siteId)?.discovered)return bad('Choose a known member and place in the active agreement.');
  return api.humanAgendasAction?.(s,'life-human-contract-open',{actorId:p.actorId,siteId:p.siteId,sourceId:p.sourceId||p.siteId,institutionId:p.institutionId})||bad('The independent local safeguard service is unavailable.');
}
export function humanCoalitionsView(s,api={}){
  const m=s.humanCoalitions;if(!m)return null;const visible=id=>!!at(s,id)?.discovered&&(typeof api.nativeTargetVisible!=='function'||api.nativeTargetVisible(s,id)===true);
  const cs=m.coalitions.filter(c=>visible(c.siteId));const view={available:s.campaign?.act>=3&&cs.length>0,coalitions:cs.map(c=>({id:c.id,name:`${siteName(s,c.siteId)} survival agreement`,siteId:c.siteId,siteName:siteName(s,c.siteId),stage:c.stage,stageName:STAGES[c.stage],status:c.status,why:c.why,reason:c.reason,objective:{...c.objective,siteName:siteName(s,c.objective.siteId)},members:c.members.map(id=>({id,name:ACTORS[id].name,commitment:c.commitments.find(p=>p.actorId===id).limit,committed:contributionCost(s,c.id,id)})),authorities:c.scopeSiteIds.filter(visible).map(id=>({siteId:id,siteName:siteName(s,id),jurisdiction:earthSiteForState(s,id)?.jurisdiction||'Continuing local authority',authority:earthSiteForState(s,id)?.localAuthority||'Independent civic owners'})),routes:m.admissions.filter(a=>a.coalitionId===c.id&&visible(a.sourceId)&&visible(a.targetId)).map(a=>({...structuredClone(a),sourceName:siteName(s,a.sourceId),targetName:siteName(s,a.targetId),cost:a.quota*a.feePerPerson,routeName:earthRoute(a.sourceId,a.targetId,s).label})),contributions:m.contributions.filter(r=>r.coalitionId===c.id&&visible(r.sourceId)&&visible(r.targetId)).map(r=>({...structuredClone(r),...(legacyIndependentService(s,r)?{name:'Independent civic services',why:'This paid independent factory supports local production. It provides no refuge places or admission rights.'}:{}),actorName:ACTORS[r.actorId].name,receivingActorName:ACTORS[r.receivingActorId].name,sourceName:siteName(s,r.sourceId),targetName:siteName(s,r.targetId),status:api.humanCoalitionReceipt?.(s,r.nativeSystem,r.nativeId)?.status||nativeStatus(s,r)})),negotiations:c.status==='active'?c.members.flatMap(actorId=>c.scopeSiteIds.filter(id=>visible(id)&&at(s,id)?.owned&&at(s,id)?.owner===actorId).map(siteId=>({action:'life-coalition-safeguard',coalitionId:c.id,actorId,siteId,label:`Offer an inspected safeguard at ${siteName(s,siteId)}`,cost:45,reason:typeof api.humanAgendasActionReason==='function'?api.humanAgendasActionReason(s,'life-human-contract-open',{actorId,siteId,sourceId:siteId})||'':'The independent safeguard quote is unavailable.'}))):[]})),history:structuredClone(m.history.filter(r=>visible(r.siteId)).slice(-16))};
  view.visible=view.available;view.summary=`${cs.filter(active).length} active survival agreements. Independent members share warnings, fund actual routes and retain their own authority.`;
  view.agreements=view.coalitions.flatMap(c=>c.routes.map(a=>({...a,departedPopulation:a.moved,arrivedPopulation:a.nativeSystem==='institutions-passengers'?(rows(s.institutions?.passengerManifests).find(p=>p.id===a.nativeId)?.status==='arrived'?a.moved:0):a.moved,payer:ACTORS[a.actorId].name,receivingActorName:ACTORS[a.receivingActorId].name,why:'Existing paid refuge services reserve a finite receiving place for the named source community.',reason:humanCoalitionAdmission(s,a.actorId,a.sourceId,a.targetId,{admissionId:a.id,nativeSystem:a.nativeSystem,nativeId:a.nativeId})?'':a.status==='active'?'The route, services or independent consent are no longer available.':'This admission is closed to further departures.',authority:'People keep their original civic identity; the receiving authority keeps its own refuge.'})));
  view.aid=view.coalitions.flatMap(c=>c.contributions.filter(r=>r.kind!=='information').map(r=>({...r,payer:r.fundingDomainId?'Finite independent hinterland reserve':r.actorName,route:[r.sourceId,r.targetId],routeName:earthRoute(r.sourceId,r.targetId,s).label,why:r.why||(r.kind==='aid'?'A finite paid consignment supports the receiving institution’s own commitments.':'This contribution funds its named native task; it conveys no ownership or military command.')})));
  view.objectives=view.coalitions.map(c=>({coalitionId:c.id,...c.objective,why:c.why,status:c.status}));
  view.actions=view.coalitions.flatMap(c=>c.negotiations.map(a=>({...a,id:`${a.coalitionId}:${a.actorId}:${a.siteId}`,payload:{coalitionId:a.coalitionId,actorId:a.actorId,siteId:a.siteId,sourceId:a.siteId},playerCost:45,civicCost:18,costLabel:'45 kg from your local reserve + 18 kg from the inspecting institution',payer:'Your named local reserve and the inspecting institution',upkeep:.04,duration:ACTORS[a.actorId].restraintSeconds,ok:!a.reason,consequence:'Binding local restraint and paid inspection; earlier deaths or coercion remain recorded.'})));
  return view;
}

/** Parse first, then validate source-owner receipts once all native owners have
 * restored. Terminal agreements are historical facts, not renewed permission. */
export function restoreHumanCoalitions(raw,s,api={}){
  if(raw===undefined)return createHumanCoalitions(s);
  const fail=()=>{throw new Error('The human survival coalition record is malformed.');};
  const shape=(v,keys)=>{const ks=keys.split(' ');if(!v||typeof v!=='object'||Array.isArray(v)||![Object.prototype,null].includes(Object.getPrototypeOf(v))||Object.keys(v).length!==ks.length||ks.some(k=>!Object.hasOwn(v,k)))fail();};
  const num=(v,max=1e12)=>{if(!finite(v,max))fail();};const int=(v,max=1e12)=>{num(v,max);if(!Number.isSafeInteger(v))fail();};
  const time=v=>num(v,now(s));const text=(v,max=1600)=>{if(typeof v!=='string'||v.length>max)fail();};
  const list=(v,max)=>{if(!Array.isArray(v)||v.length>max)fail();};const actor=v=>{if(!ACTORS[v]||!bank(s,v))fail();};const site=v=>{if(!at(s,v)||at(s,v).act===5)fail();};
  const id=v=>{if(typeof v!=='string'||!/^human-coalition-[1-9]\d*$/.test(v)||Number(v.slice(16))>raw.serial)fail();};
  shape(raw,'version createdAt lastTickAt nextDecisionAt serial seen evidence coalitions admissions contributions history');if(raw.version!==R.version)fail();time(raw.createdAt);time(raw.lastTickAt);if(raw.lastTickAt<raw.createdAt)fail();num(raw.nextDecisionAt,now(s)+R.decisionInterval);int(raw.serial,1e9);
  if(!raw.seen||typeof raw.seen!=='object'||Array.isArray(raw.seen)||Object.keys(raw.seen).length>R.evidenceLimit)fail();
  for(const [key,r]of Object.entries(raw.seen)){if(!/^human-[1-9]\d*$/.test(key))fail();shape(r,'observation people');int(r.observation,1e12);if(r.observation<1)fail();int(r.people,1e12);}
  list(raw.evidence,R.evidenceLimit);list(raw.coalitions,R.coalitionLimit);list(raw.admissions,R.admissionLimit);list(raw.contributions,R.contributionLimit);list(raw.history,R.historyLimit);
  const evidenceIds=new Set(),allIds=new Set(),liveTargets=new Set();
  for(const e of raw.evidence){shape(e,'evidenceId actorId siteId witnessId kind baselinePeople people amount observedAt observation');text(e.evidenceId,80);actor(e.actorId);site(e.siteId);site(e.witnessId);if(!harmful(e)||evidenceIds.has(e.evidenceId)||!raw.seen[e.evidenceId])fail();evidenceIds.add(e.evidenceId);int(e.baselinePeople);int(e.people);num(e.amount);time(e.observedAt);int(e.observation);if(e.observation<1||e.observedAt<raw.createdAt||e.people+e.baselinePeople>raw.seen[e.evidenceId].people||e.observation>raw.seen[e.evidenceId].observation)fail();}
  const unique=v=>{id(v);if(allIds.has(v))fail();allIds.add(v);};
  for(const c of raw.coalitions){shape(c,'id regionId siteId scopeSiteIds members stage status formedAt endedAt evidenceIds objective why lastObservedAt lastAttemptAt commitments reason');unique(c.id);site(c.siteId);text(c.regionId,100);if(c.regionId!==(EARTH_SITES[c.siteId]?.continent||'Earth'))fail();list(c.scopeSiteIds,64);if(new Set(c.scopeSiteIds).size!==c.scopeSiteIds.length||!c.scopeSiteIds.includes(c.siteId))fail();for(const x of c.scopeSiteIds){site(x);if(x!==c.siteId&&!rows(at(s,c.siteId)?.neighbors).includes(x))fail();}list(c.members,4);if(c.members.length<2||new Set(c.members).size!==c.members.length)fail();c.members.forEach(actor);if(!STAGES[c.stage]||!['active','stood-down','fractured'].includes(c.status))fail();time(c.formedAt);time(c.lastObservedAt);time(c.lastAttemptAt);if(c.formedAt<raw.createdAt||c.lastObservedAt<raw.createdAt||c.lastAttemptAt<c.formedAt-R.decisionInterval)fail();if(c.status==='active'){if(c.endedAt!==null||liveTargets.has(c.siteId))fail();liveTargets.add(c.siteId);}else{time(c.endedAt);if(c.endedAt<c.formedAt)fail();}list(c.evidenceIds,R.evidenceLimit);if(!c.evidenceIds.length||new Set(c.evidenceIds).size!==c.evidenceIds.length||c.evidenceIds.some(x=>!evidenceIds.has(x)||raw.evidence.find(e=>e.evidenceId===x).siteId!==c.siteId))fail();shape(c.objective,'kind siteId');if(!['protect','contain','rescue'].includes(c.objective.kind)||c.objective.siteId!==c.siteId||c.objective.kind==='contain'&&c.stage!=='existential')fail();text(c.why);text(c.reason);list(c.commitments,4);if(c.commitments.length!==c.members.length||new Set(c.commitments.map(p=>p.actorId)).size!==c.members.length)fail();for(const p of c.commitments){shape(p,'actorId limit');if(!c.members.includes(p.actorId))fail();num(p.limit,commitmentLimit(c.stage)*32);}}
  for(const a of raw.admissions){shape(a,'id coalitionId actorId receivingActorId sourceId targetId route quota moved feePerPerson paid refugeIds status nativeSystem nativeId createdAt endedAt');unique(a.id);const c=raw.coalitions.find(c=>c.id===a.coalitionId);if(!c||!c.members.includes(a.actorId)||!c.members.includes(a.receivingActorId)||a.actorId===a.receivingActorId)fail();site(a.sourceId);site(a.targetId);if(a.sourceId===a.targetId||!c.scopeSiteIds.includes(a.sourceId)||!c.scopeSiteIds.includes(a.targetId)||!rows(at(s,a.sourceId).neighbors).includes(a.targetId)||!rows(at(s,a.targetId).neighbors).includes(a.sourceId))fail();list(a.route,2);if(a.route.length!==2||a.route[0]!==a.sourceId||a.route[1]!==a.targetId)fail();int(a.quota,R.admissionQuota);int(a.moved,a.quota);if(a.quota<1||a.feePerPerson!==R.admissionFee)fail();num(a.paid);if(Math.abs(a.paid-a.moved*a.feePerPerson)>1e-6)fail();list(a.refugeIds,256);if(!a.refugeIds.length||new Set(a.refugeIds).size!==a.refugeIds.length||a.refugeIds.some(id=>typeof id!=='string'||!/^institution-[1-9]\d*$/.test(id)))fail();if(!['active','exhausted','closed'].includes(a.status))fail();time(a.createdAt);if(a.createdAt<c.formedAt)fail();if(a.status==='active'){if(a.endedAt!==null||a.moved>=a.quota||!active(c))fail();}else{time(a.endedAt);if(a.endedAt<a.createdAt||a.status==='exhausted'&&a.moved!==a.quota&&a.nativeSystem!=='institutions-passengers')fail();}if(a.nativeId===null){if(a.nativeSystem!==null||a.moved!==0)fail();}else{if(!['human-agendas','institutions','institutions-passengers'].includes(a.nativeSystem))fail();text(a.nativeId,100);}}
  for(const r of raw.contributions){shape(r,'id coalitionId actorId receivingActorId kind sourceId targetId nativeSystem nativeId cost amount fundingDomainId createdAt');unique(r.id);const c=raw.coalitions.find(c=>c.id===r.coalitionId);if(!c||!c.members.includes(r.actorId)||!c.members.includes(r.receivingActorId)||!c.scopeSiteIds.includes(r.sourceId)||!c.scopeSiteIds.includes(r.targetId))fail();site(r.sourceId);site(r.targetId);if(!['information','refuge','evacuation','aid','defend','contain','escort','passengers'].includes(r.kind)||!['human-coalitions','institutions','human-agendas','human-coalition-logistics','forces'].includes(r.nativeSystem))fail();text(r.nativeId,100);num(r.cost);num(r.amount);if(r.fundingDomainId!==null&&(!EARTH_DOMAINS.some(d=>d.id===r.fundingDomainId)||r.kind!=='aid'||r.nativeSystem!=='human-coalition-logistics'))fail();time(r.createdAt);if(r.createdAt<c.formedAt||c.endedAt!==null&&r.createdAt>c.endedAt)fail();if((r.kind==='information'||r.nativeSystem==='human-coalitions')&&(r.kind!=='information'||r.nativeSystem!=='human-coalitions'||r.nativeId!==r.id||![0,R.informationCost].includes(r.cost)||r.amount!==0||r.actorId!==r.receivingActorId))fail();}
  for(const h of raw.history){shape(h,'at kind coalitionId siteId text');time(h.at);text(h.kind,40);text(h.text);if(!raw.coalitions.some(c=>c.id===h.coalitionId&&c.siteId===h.siteId))fail();}
  const result=structuredClone(raw);if(!api.deferNative)validateHumanCoalitionReceipts({...s,humanCoalitions:result},api);return result;
}
export function validateHumanCoalitionReceipts(s,api={}){
  const m=s.humanCoalitions;if(!m)throw new Error('The human survival coalition owner is missing.');const fail=()=>{throw new Error('A human coalition receipt does not match its independent native owner.');};
  const expense=Object.fromEntries(Object.keys(ACTORS).map(id=>[id,0])),income={...expense};
  for(const [id,r]of Object.entries(m.seen)){const e=nativeEvidence(s,id);if(!e||r.observation>observation(e)||r.people>e.people)fail();}
  for(const e of m.evidence){const n=nativeEvidence(s,e.evidenceId);if(!n||n.actorId!==e.actorId||n.siteId!==e.siteId||n.kind!==e.kind||e.observedAt>observedAt(n)||e.people+e.baselinePeople>n.people||e.observation>observation(n)||e.amount>n.amount+1e-7||!at(s,e.witnessId))fail();}
  for(const o of rows(s.forces?.operations).filter(o=>o.coalitionId)){if(m.contributions.filter(r=>r.nativeSystem==='forces'&&r.nativeId===o.id&&r.coalitionId===o.coalitionId).length!==1)fail();}
  for(const j of rows(s.humanCoalitionLogistics?.shipments)){
    const c=coalition(s,j.coalitionId),references=m.contributions.filter(r=>r.nativeSystem==='human-coalition-logistics'&&r.nativeId===j.id&&r.coalitionId===j.coalitionId);
    if(!c||!c.members.includes(j.actorId)||!c.members.includes(j.receivingActorId)||!c.scopeSiteIds.includes(j.sourceId)||!c.scopeSiteIds.includes(j.targetId))fail();
    if(j.status==='cancelled'){
      // Only a rejected synchronous passenger departure can have no published
      // contribution: its entire debit was returned before anyone embarked.
      if(references.length||j.kind!=='passengers'||j.fundingKind!=='faction'||j.manifestId!==null||j.departedAt!==null||j.arrivalAt!==null||j.endedAt!==j.startedAt||j.charterSpent!==0||j.delivered!==0||j.lost!==0||j.cargo!==0||Math.abs(j.refund-j.cost)>1e-6||rows(s.institutions?.passengerManifests).some(p=>p.transportId===j.id))fail();
    }else if(references.length!==1)fail();
  }
  const nativeKeys=new Set();
  for(const c of m.coalitions){for(const id of c.members){const costs=contributionCost(s,c.id,id),p=c.commitments.find(p=>p.actorId===id),info=m.contributions.filter(r=>r.coalitionId===c.id&&r.actorId===id&&r.kind==='information');if(costs>p.limit+1e-7||info.length!==1)fail();}if(c.stage==='existential'&&!threatEvidence(s,c.siteId,-1,c.evidenceIds).severe)fail();if(c.stage==='mutual-aid'&&!m.contributions.some(r=>r.coalitionId===c.id&&delivery(s,r)))fail();}
  for(const r of m.contributions){
    const key=`${r.nativeSystem}:${r.nativeId}`;if(nativeKeys.has(key))fail();nativeKeys.add(key);
    if(r.nativeSystem==='human-coalitions'){expense[r.actorId]+=r.cost;continue;}
    if(['forces','human-coalition-logistics'].includes(r.nativeSystem)){
      const n=api.humanCoalitionReceipt?.(s,r.nativeSystem,r.nativeId);
      if(!n)fail();if(r.nativeSystem==='human-coalition-logistics'&&(rows(s.humanCoalitionLogistics?.shipments).find(j=>j.id===r.nativeId)?.fundingDomainId||null)!==r.fundingDomainId)fail();for(const k of ['coalitionId','actorId','receivingActorId','kind','sourceId','targetId','cost','amount','createdAt'])if(typeof r[k]==='number'?Math.abs(r[k]-n[k])>1e-6:r[k]!==n[k])fail();continue;
    }
    const p=admissionNative(s,r.nativeSystem,r.nativeId);if(!p||p.actorId!==r.actorId||p.startedAt!==r.createdAt)fail();
    if(r.nativeSystem==='institutions'){if(r.kind!=='refuge'||p.siteId!==r.targetId||p.siteId!==r.sourceId||(!REFUGES[p.kind]&&!legacyIndependentService(s,r,p))||p.joint||p.paid?.institution!==r.cost)fail();}
    else if(r.kind!=='evacuation'||p.sourceId!==r.sourceId||p.targetId!==r.targetId||p.kind!=='evacuate'||p.cost!==r.cost)fail();
  }
  for(const siteId of [...new Set(m.admissions.map(a=>a.targetId))]){const committed=m.admissions.filter(a=>a.targetId===siteId).reduce((n,a)=>n+(a.status==='active'?a.quota:a.moved),0),paidCapacity=rows(s.institutions?.projects).filter(p=>p.siteId===siteId&&REFUGES[p.kind]&&p.paid?.institution>0).reduce((n,p)=>n+paidRefugeCapacity(p),0);if(committed>paidCapacity)fail();}
  for(const a of m.admissions){
    expense[a.actorId]+=a.paid;income[a.receivingActorId]+=a.paid;const backing=a.refugeIds.map(id=>rows(s.institutions?.projects).find(p=>p.id===id));if(backing.some(p=>!p||p.actorId!==a.receivingActorId||p.siteId!==a.targetId||!REFUGES[p.kind]||!(p.paid?.institution>0)||p.startedAt>a.createdAt)||a.quota>backing.reduce((n,p)=>n+paidRefugeCapacity(p),0))fail();
    if(!a.nativeId)continue;const p=admissionNative(s,a.nativeSystem,a.nativeId);
    if(a.nativeSystem==='institutions-passengers'){if(!p||p.actorId!==a.actorId||p.receivingActorId!==a.receivingActorId||p.sourceId!==a.sourceId||p.targetId!==a.targetId||p.admissionId!==a.id||p.count!==a.moved||p.departedAt<a.createdAt)fail();}
    else if(!p||p.actorId!==a.actorId||p.targetId!==a.targetId||p.admissionId!==a.id||(a.nativeSystem==='human-agendas'?p.sourceId:p.siteId)!==a.sourceId||p.movedPopulation!==a.moved||p.startedAt<a.createdAt)fail();
  }
  for(const id of Object.keys(ACTORS))if(expense[id]>(bank(s,id)?.spent||0)+1e-6||income[id]>(bank(s,id)?.earned||0)+1e-6)fail();return true;
}
export function validateHumanCoalitions(raw,s,api={}){restoreHumanCoalitions(raw,s,api);return true;}
