import { distributedBodyOperatingCount } from './distributed-body.js';
import { civicPowersProvisionalSite as provisionalSite, civicPowersProvisionalAccess, civicPowersBoundaryReason } from './civic-powers-access.js';
export { civicPowersProvisionalAccess } from './civic-powers-access.js';
import { CIVIC_POWER_LIMITS as L, CIVIC_EMERGENCY as E, CIVIC_ZONE_MODES, CIVIC_ZONE_TYPES as Z, CIVIC_INSTITUTIONS as I, CIVIC_BARGAINS as B } from './civic-powers-content.js';
import { daughterAt, agreementAccess, territorialAccess, JOINT_PROJECTS } from './governance.js';
import { INSTITUTION_PROJECTS, institutionsActionQuote, institutionResidentProjectQuote } from './institutions.js';
import { REGIONAL_PROJECTS, regionalProjectReason } from './regional-development.js';
import { humanAgendaAccess, humanAgendaDecisionReason, humanAgendasActionReason } from './human-agendas.js';
import { HUMAN_AGENDA_RULES } from './human-agendas-content.js';
import { livingEarthStoryGuard } from './living-earth-story.js';
export { CIVIC_POWER_LIMITS, CIVIC_ZONE_MODES, CIVIC_ZONE_TYPES, CIVIC_INSTITUTIONS, CIVIC_BARGAINS } from './civic-powers-content.js';

const EPS = 1e-7;
const rows = x => Array.isArray(x) ? x : [];
const at = (s, id) => rows(s.sites).find(t => t.id === (id?.id || id));
const daughter = (s, id) => rows(s.campaign?.daughters).find(d => d.id === id);
const bank = (s, id) => s.campaign?.factions?.[id];
const now = s => s.elapsed || 0;
const finite = (x, max = 1e12) => typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= max;
const clamp = (x, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, x));
const live = c => c.status !== 'withdrawn';
const state = s => s.civicPowers;
const charter = (s, id) => rows(state(s)?.charters).find(c => c.id === id);
const localCharter = (s, id) => rows(state(s)?.charters).find(c => c.siteId === (id?.id || id) && live(c));
const occupation = (s, id) => rows(s.forces?.occupations).find(o => o.siteId === id);
const civicOwner = (s, t) => occupation(s, t?.id)?.previousOwner || (bank(s, t?.owner) ? t.owner : null);
const floor = t => Math.max(80, t?.reserve || 0);
const bargain = c => B[`${c.feeding}-${c.government}`];
const good = (message = '', extra = {}) => ({ ok: true, message, ...extra });
const bad = message => ({ ok: false, message });
const nextId = s => `civic-${++state(s).serial}`;
const compact = (s, id) => rows(s.governance?.agreements).find(a => a.kind === 'daughter-compact' && a.status === 'active' && a.participants.includes(id) && a.rights.transit);
const supplied = (f, id) => (f.siteRates?.[id]?.service || 0) >= .999 && (f.siteRates?.[id]?.maintenanceFactor ?? 1) >= .999;
const localGroups = (s, id) => rows(s.forces?.groups).filter(g => g.actorId === 'player' && g.location?.kind === 'site' && g.location.siteId === id && rows(g.capital).length && g.biomass > 0 && g.readiness >= .75);
const hostile = (s, id, actor) => rows(s.forces?.operations).some(o => ['moving','fighting','holding'].includes(o.status) && o.targetId === id && o.kind !== 'defend' && o.actorId !== actor);
function log(s, kind, id, text, api = {}) { state(s).history.push({ at: now(s), kind, id, text }); state(s).history = state(s).history.slice(-L.history); api.note?.(s, text, kind === 'withdrawal' ? 'warning' : 'story'); }
export function createCivicPowers(s = {}) { return { version: 2, createdAt: now(s), lastTickAt: now(s), serial: 0, charters: [], institutions: [], decisions: [], joints: [], accesses: [], emergencies: [], history: [] }; }
function ownReason(s, t, api = {}) {
  if (!t?.discovered || !t.owned || t.health <= 0 || t.ruined || t.owner === 'sibling') return 'Choose a discovered living body under your actual command.';
  return daughterAt(s, t) ? 'Another mind controls this body; a charter cannot assume her authority.' : api.authorityReason?.(s, t) || '';
}
function authorityStamp(s, t) { return { owner: t.owner || null, civicId: civicOwner(s,t), occupationAt: occupation(s,t.id)?.establishedAt ?? null }; }
function sameAuthority(s, c) { const a = authorityStamp(s, at(s,c.siteId)); return Object.keys(a).every(k => a[k] === c.authority[k]); }
function memberReason(s, c, id) {
  const d = daughter(s,id), t = at(s,c.memberSites[id]);
  if (!d || d.status !== 'independent' || daughterAt(s,t)?.id !== id || !t?.owned || t.health <= 0) return 'An assembly member no longer independently governs the named body.';
  if (!compact(s,id)) return 'The independent member has withdrawn the native transit compact.';
  if (!rows(at(s,c.siteId)?.neighbors).includes(t.id) || !rows(t.neighbors).includes(c.siteId)) return 'Keep the actual reciprocal border between these independently owned bodies.';
  return '';
}
function exitReason(s, c) {
  const t = at(s,c.siteId), out = at(s,c.exitId);
  if (!out || !out.discovered || out.act === 5 || t.act === 5 || !rows(t.neighbors).includes(out.id) || !rows(out.neighbors).includes(t.id)) return 'Keep a discovered, reciprocal neighboring Earth exit.';
  if (out.ruined || out.owned && out.health < .75 || hostile(s,out.id,c.authority.civicId || 'player')) return 'The named exit is damaged or under direct attack.';
  if (t.population > 0 && (!c.authority.civicId || out.owner !== c.authority.civicId || out.administration === 'rule' || occupation(s,out.id) || daughterAt(s,out))) return 'The receiving district must retain the residents’ actual independent civic authority.';
  if (!t.population && c.government === 'commonwealth' && !Object.values(c.memberSites).includes(out.id)) return 'The assembly exit must be one of the named consenting member bodies.';
  return '';
}
function conditionReason(s, c, api = {}) {
  if (!live(c)) return 'This charter has been withdrawn; earlier contributions remain recorded.';
  const t = at(s,c.siteId), own = ownReason(s,t,api); if (own) return own;
  if (s.hungerSovereignty?.government !== c.government || s.hungerSovereignty?.strategy !== c.feeding) return 'The current government or hunger changed. Old restrictions persist until openly withdrawn; extra delegation is suspended.';
  if (!sameAuthority(s,c)) return 'Local authority changed. The old charter cannot silently bind its successor.';
  if (c.government === 'dominion') {
    if (occupation(s,t.id)?.actorId !== 'player' || !t.population) return 'The occupied protection charter needs its actual surviving subject community.';
    if (!localGroups(s,t.id).length) return 'The protection promise lacks a real locally supplied garrison.';
  } else if (c.authority.civicId && (!territorialAccess(s,t) && !humanAgendaAccess(s,c.authority.civicId,t.id,'local-works') || t.administration === 'rule' || occupation(s,t.id))) return 'The civic party has withdrawn its current access agreement or independent authority.';
  if (c.government === 'commonwealth') for (const id of c.members.slice(1)) { const why = memberReason(s,c,id); if (why) return why; }
  return exitReason(s,c);
}
function charterQuote(s, p, api) {
  const t = at(s,p.siteId || s.selectedSite), government = p.government || s.hungerSovereignty?.government, feeding = p.feeding || s.hungerSovereignty?.strategy, def = B[`${feeding}-${government}`];
  const c = { siteId: t?.id, government, feeding, members: ['player'], memberSites: {}, exitId: p.exitId, authority: t ? authorityStamp(s,t) : null, status: 'active' };
  let reason = ownReason(s,t,api);
  if (!reason && !def) reason = 'Choose an established feeding strategy and government.';
  if (!reason && (s.hungerSovereignty?.strategy !== feeding || s.hungerSovereignty?.government !== government)) reason = 'Complete the native feeding and government transition before chartering its local powers.';
  if (!reason && localCharter(s,t.id)) reason = 'This place already has a continuing charter. Withdraw it explicitly before replacing its powers.';
  if (!reason && rows(state(s)?.charters).length >= L.charters) reason = 'The bounded charter record is full.';
  if (!reason && government === 'partnership' && (!c.authority.civicId || !t.population)) reason = 'A bilateral charter needs an actual living civic partner at this place.';
  if (government === 'commonwealth') {
    const ids = rows(p.memberIds);
    if (!ids.length || ids.length > L.members-1 || new Set(ids).size !== ids.length) reason ||= 'Name one to three existing independent daughter members.';
    for (const id of ids) { const d = daughter(s,id), holding = rows(d?.holdings).map(id=>at(s,id)).find(x=>x?.owned && rows(t?.neighbors).includes(x.id) && rows(x.neighbors).includes(t?.id)); c.members.push(id); c.memberSites[id] = holding?.id || null; }
  } else if (c.authority?.civicId) c.members.push(c.authority.civicId);
  if (!reason) reason = conditionReason(s,c,api);
  if (!reason && t.biomass + EPS < floor(t)+def.setupCost) reason = `Keep ${def.setupCost} biomass above the ${floor(t)} protected local reserve.`;
  if (!reason && api.civicPowersGuards !== true) reason = 'Connect the charter’s native command guard before accepting enforceable rights.';
  // No promise may be made over work already committed to the opposite outcome.
  if (!reason && outstandingHarm(s,t.id)) reason = 'Finish or cancel the already-funded destructive or coercive work before making this local protection promise.';
  return { ...c, def, reason };
}
function outstandingHarm(s,id) {
  return rows(s.dominion?.jobs).some(j=>j.siteId===id && ['consume','appropriate'].includes(j.kind)) || rows(s.hungerIncorporation?.jobs).some(j=>j.siteId===id && !['complete','cancelled','lost'].includes(j.status) && (j.kind==='feed'||j.coercive)) || rows(s.hungerDomains?.jobs).some(j=>j.siteId===id && ['survey','foothold','working','returning'].includes(j.status) && ['harvest','convert'].includes(j.mode)) || rows(s.projects).some(j=>j.siteId===id && (j.kind==='city' && ['consumed','claimed'].includes(j.target)||j.kind==='delegate'));
}
function makeZones(t) {
  return Object.entries(Z).filter(([id])=>id!=='homes'||t.population>0).map(([kind,d])=>({kind,name:`${t.name}: ${d.name}`,mode:d.mode}));
}
function institutionAnatomyReason(s,c,kind) {
  const t=at(s,c.siteId);
  if(kind==='science'&&(!distributedBodyOperatingCount(s,t,'senses')||!distributedBodyOperatingCount(s,t,'cortex')||!c.authority.civicId))return 'The scientific institute needs awake listening tissue, a nerve chamber and a real local civic observer.';
  if(kind==='transport'&&!distributedBodyOperatingCount(s,t,'conduit')&&!rows(t.structures).some(x=>x.id==='living_transit'))return 'The transport cooperative needs awake local conduit or transit anatomy.';
  return '';
}
function institutionReason(s,c,kind,api={}) {
  const d=Object.hasOwn(I,kind)?I[kind]:null,t=at(s,c?.siteId); if(!d||!c)return 'Choose a known institution within an existing charter.';
  const why=conditionReason(s,c,api);if(why)return why;
  if(rows(state(s)?.institutions).some(i=>i.charterId===c.id&&i.kind===kind))return 'This charter already records that delegated institution.';
  if(rows(state(s)?.institutions).length>=L.institutions)return 'The bounded institution record is full.';
  if(kind==='council'&&(!t.population||!c.authority.civicId))return 'A residents’ council requires actual represented civic residents.';
  const anatomy= institutionAnatomyReason(s,c,kind);if(anatomy)return anatomy;
  if(kind==='military'&&!localGroups(s,t.id).length)return 'Military command requires existing locally supplied formations.';
  if(kind==='daughters'&&c.government!=='commonwealth')return 'The daughter assembly needs an independent-member commonwealth charter.';
  if(kind==='coordination'&&c.government!=='unified')return 'Central coordination belongs to directly commanded unified anatomy.';
  if(t.biomass+EPS<floor(t)+d.cost)return `Keep ${d.cost} spare local biomass for the institution’s interface.`;
  return '';
}
function nativeRows(s,family){return family==='governance'?rows(s.governance?.agreements):family==='institution'?rows(s.institutions?.projects):family==='regional'?rows(s.regionalDevelopment?.projects):[];}
function nativeRef(s,r){return nativeRows(s,r.family).find(x=>x.id===r.nativeId);}
function prunedNative(s,r){const n=Number(r.nativeId?.match(/^institution-([1-9]\d*)$/)?.[1]);return r.family==='institution'&&nativeRows(s,'institution').length>=320&&n>0&&n<=s.institutions.serial&&!nativeRef(s,r);}
function nativeJointQuote(s,c,p,api={}) {
  const family=p.family||'institution',kind=p.kind||p.projectKind,siteId=p.targetId||c.siteId,t=at(s,siteId),partnerId=family==='governance'?(daughterAt(s,t)?.id||t?.owner):t?.owner;
  const def=(family==='governance'?JOINT_PROJECTS:family==='regional'?REGIONAL_PROJECTS:INSTITUTION_PROJECTS).find(x=>x.id===kind);
  let reason=!def?'Choose a supported native shared project.':'';
  const source=family==='governance'?api.home?.(s):t;
  const costs=def?{player:family==='institution'?Math.ceil(def.cost*.4):def.playerCost,partner:family==='institution'?def.cost-Math.ceil(def.cost*.4):def.partnerCost}:{};
  if(!['governance','institution','regional'].includes(family))reason='Choose a governance, institutional or regional project.';
  if(!reason&&(!c.members.includes(partnerId)||!t||!source||source.id!==c.siteId))reason='Both the exact paying source and the actual local project partner must belong to this charter.';
  if(!reason&&family==='institution'&&(!def.actorId||def.actorId!==partnerId||['evacuation','shelter_evacuation'].includes(kind)))reason='Choose this local owner’s durable civic project.';
  if(!reason&&family==='regional'&&kind==='new_settlement')reason='A new settlement has its own population charter; choose an existing regional shared asset here.';
  if(!reason&&rows(state(s)?.joints).length>=L.joints)reason='The bounded shared-ownership record is full.';
  if(!reason&&nativeRows(s,family).some(x=>(family==='governance'?x.project?.kind:x.kind)===kind&&(family==='governance'?x.project?.siteId:x.siteId)===siteId&&!['terminated','completed','abandoned','cancelled','destroyed'].includes(x.status)))reason='This native commitment already exists; it cannot be funded a second time.';
  const d=daughter(s,partnerId),partnerSite=d?rows(d.holdings).map(id=>at(s,id)).find(x=>x?.owned):null,partnerBank=d?partnerSite:bank(s,partnerId);
  if(!reason&&source.biomass+EPS<floor(source)+costs.player)reason=`The named player source needs ${costs.player} biomass above its protected reserve.`;
  if(!reason&&(!partnerBank||partnerBank.biomass+EPS<costs.partner+(d?floor(partnerSite):0)))reason=`The partner must retain its own reserve and fund its ${costs.partner} contribution.`;
  const action=family==='governance'?'joint-project':family==='institution'?'institution-sponsor':'regional-development-start';
  const payload={id:kind,siteId,partnerId};
  if(family==='institution')reason ||= institutionsActionQuote(s,action,payload,api).reason;
  reason ||= humanAgendaDecisionReason(s,action,payload)||livingEarthStoryGuard(s,action,payload,api)||civicPowersDecisionReason(s,action,payload,api);
  return {family,kind,siteId,partnerId,partnerSourceId:partnerSite?.id||null,sourceId:source?.id,costs,action,payload,reason};
}
function votes(s,c,q) {
  return c.members.map(id=>{
    let reason='';
    if(id!=='player'){
      const d=daughter(s,id);
      if(d){reason=memberReason(s,c,id);if(!reason&&(d.loyalty<60||d.grievance>35))reason='Unresolved grievance prevents assent; a vote is not forgiveness.';if(!reason&&d.project)reason='This member must finish its already-paid commitment first.';if(!reason&&q.kind==='joint-grid'&&d.mandate==='cultivate')reason='This member prioritizes watershed repair over the proposed energy grid.';}
      else if(!territorialAccess(s,at(s,c.siteId))&&!humanAgendaAccess(s,id,c.siteId,'local-works'))reason='The civic party has not granted current local operating rights.';
    }
    return {actorId:id,choice:reason?'no':'yes',reason};
  });
}
function votingReason(c,q,ballots) {
  if(ballots.filter(v=>v.choice==='yes').length<=ballots.length/2)return 'The collective proposal does not have a majority of its real participants.';
  if(ballots.some(v=>v.actorId===q.partnerId&&v.choice==='no'))return 'The paying partner withholds assent. A majority cannot spend its reserves.';
  return '';
}
function sharesFor(s,q,n) {
  if(q.family==='governance')return rows(n.contributions).map(x=>({actorId:x.actorId,siteId:x.siteId,paid:x.amount,share:x.amount/n.project.cost}));
  return [{actorId:'player',siteId:q.sourceId,paid:n.paid.player,share:n.paid.player/(n.paid.player+n.paid.institution)},{actorId:q.partnerId,siteId:null,paid:n.paid.institution,share:n.paid.institution/(n.paid.player+n.paid.institution)}];
}
function commitJoint(s,c,q,api) {
  const before=new Set(nativeRows(s,q.family).map(n=>n.id)),r=api.command(s,q.action,q.payload);if(!r?.ok)return r||bad('The native project did not return a result.');
  const n=nativeRows(s,q.family).find(n=>!before.has(n.id)&&(q.family==='governance'?n.project?.siteId:n.siteId)===q.siteId);
  if(!n)throw new Error('Civic shared ownership requires the exact newly paid native project receipt.');
  const shares=sharesFor(s,q,n);
  if(shares.length!==2||shares.some(x=>!finite(x.paid)||x.paid<=0)||shares[0].paid!==q.costs.player||shares[1].paid!==q.costs.partner)throw new Error('Civic shares must match both actual native contributions.');
  const row={id:nextId(s),charterId:c.id,family:q.family,nativeId:n.id,kind:q.kind,siteId:q.siteId,sourceId:q.sourceId,partnerId:q.partnerId,startedAt:now(s),endedAt:null,status:'continuing',shares,rights:{operating:['player',q.partnerId],inspection:['player',q.partnerId],withdrawal:['player',q.partnerId]}};
  state(s).joints.push(row);log(s,'joint',row.id,`The shared ${q.kind} records both native payments and proportional capital shares. Either owner may end operating cooperation; no share grants command over its people or body.`,api);return good('Both actual owners funded the native project.',{jointId:row.id,nativeId:n.id});
}
export function civicPowersJointOperatingReason(s,r) {
  const n=nativeRef(s,r),t=at(s,r.siteId);if(!n)return 'The original native project is no longer retained; no operating benefit can be claimed.';
  if(r.status!=='continuing'||['abandoned','cancelled','destroyed','terminated','completed'].includes(n.status))return 'The native shared commitment ended; historical contributions and title remain in its owner ledger.';
  if(r.family==='regional')return regionalProjectReason(s,n)|| (n.status!=='active'||n.arrears>0?'The regional asset is not currently supplied and operating.':'');
  const access=territorialAccess(s,t),exactAccess=!!access?.siteIds.includes(r.siteId);
  if(r.family==='institution'){
    if(n.status!=='active'||n.arrears>0)return 'The native civic asset has not reached maintained operation.';
    const localWorks=exactAccess||civicPowersProvisionalAccess(s,r.partnerId,r.siteId,'local-works');
    return t?.owner!==r.partnerId||!localWorks||!t.owned||daughterAt(s,t)?'The native civic owner or exact local operating agreement changed.':'';
  }
  const d=daughter(s,r.partnerId);return n.status!=='active'||!n.asset||n.asset.lost||n.arrears>=30?'The native shared asset has not reached maintained operation.':d?daughterAt(s,t)?.id!==d.id||!['entrusted','independent'].includes(d.status||'entrusted')?'The original independent owner no longer governs the shared asset.':'':!exactAccess?'The civic partner has no current full access agreement at this exact shared asset.':'';
}

/** Local access is an additional gate, never a replacement for native travel,
 * owner, observation or population-consent validation. */
export function civicPowersAccessReason(s, request = {}, api = {}) {
  const {siteId, actorId='player', purpose='visit'}=request,c=localCharter(s,siteId);if(!c)return '';
  const t=at(s,siteId),kind=request.zoneId||({inspection:'gallery',service:'gallery',care:'homes',residence:'homes',exit:'passage',transit:'passage',maintenance:'core',trade:'threshold',visit:'threshold'}[purpose]);
  const z=c.zones.find(z=>z.kind===kind);if(!z||!Z[z.kind].purposes.includes(purpose))return 'The named zone does not admit this purpose.';
  if(purpose==='exit')return exitReason(s,c); // A closure cannot turn a named home into a prison.
  if(conditionReason(s,c,api))return 'The charter’s current authority or physical access is interrupted.';
  const represented=actorId===c.authority.civicId&&t.population>0,member=c.members.includes(actorId),native=actorId==='player'||member&&(daughter(s,actorId)?!!compact(s,actorId):!!territorialAccess(s,t)||!!humanAgendaAccess(s,actorId,t.id,'local-works'));
  const occupiedInspector=c.government==='dominion'&&represented&&purpose==='inspection';
  if(!native&&!occupiedInspector)return 'This actor has no current agreement for this exact place and purpose.';
  if(z.mode==='escorted'&&actorId!=='player'){const i=rows(state(s)?.institutions).find(i=>i.id===request.escortInstitutionId&&i.charterId===c.id&&['science','transport'].includes(i.kind));if(i){const reason=institutionAnatomyReason(s,c,i.kind);if(reason)return reason;}}
  return civicPowersBoundaryReason(s,{...request,actorId,purpose,zoneId:kind,autoEscort:false});
}
/** Permission only: the population owner must still require paid voluntary
 * transport, unreserved people, destination capacity and exact census transfer. */
export function civicPowersProtectedExit(s,actorId,fromId,toId) {
  const c=localCharter(s,fromId),source=at(s,fromId),out=at(s,toId),o=occupation(s,fromId);
  if(!c||c.status!=='active'||!c.funded||!(c.upkeepPaid>0)||c.government!=='dominion'||c.exitId!==toId||c.authority.civicId!==actorId||!bank(s,actorId)||!source?.population||!out)return false;
  if(o?.actorId!=='player'||o.previousOwner!==actorId||o.establishedAt!==c.authority.occupationAt||source.owner!==c.authority.owner||daughterAt(s,source))return false;
  return !conditionReason(s,c)&&!exitReason(s,c)&&out.owner===actorId&&!occupation(s,out.id)&&out.administration!=='rule'&&!daughterAt(s,out);
}
const DESTRUCTIVE=new Set(['dominion-appropriate','dominion-consume','mobility-strip','molt','ark-mobilize','fleet-mobilize','strategic-withdrawal','life-hunger-swarm-convert','life-hunger-swarm-harvest','life-hunger-swarm-assimilate','life-hunger-swarm-breach','life-hunger-marine-harvest','life-hunger-marine-convert','life-incorporation-feed','life-world-mind-end']);
function commandSite(s,action,p){
  if((action==='choice'&&s.event?.id==='city_crisis')||(action==='event'&&p.id==='city_crisis'))return 'metropolis';
  if(action==='life-world-mind-preserve')return rows(s.evolutionSociety?.households).find(h=>h.id===p.householdId)?.siteId;
  if(action.startsWith('life-world-mind-'))return rows(s.hungerMinds?.people).find(x=>x.id===p.id)?.siteId||p.siteId||s.selectedSite;
  if(action==='institution-withdraw')return rows(s.institutions?.projects).find(x=>x.id===p.id)?.siteId;
  if(action==='regional-development-cancel')return rows(s.regionalDevelopment?.projects).find(x=>x.id===p.id)?.siteId;
  if(action==='agreement-terminate')return rows(s.governance?.agreements).find(x=>x.id===p.id)?.project?.siteId||p.siteId||s.selectedSite;
  return p.siteId||p.sourceId||s.selectedSite;
}
export function civicPowersDecisionReason(s, action, p = {}, api = {}) {
  if(typeof action!=='string'||action.startsWith('civic-powers-'))return '';
  const id=commandSite(s,action,p),touched=at(s,id),provisional=!!touched&&civicPowersProvisionalAccess(s,touched.owner,id,'local-works')&&!territorialAccess(s,touched);
  if(provisional){
    const release=/(?:cancel|abort|return|withdraw|release|retreat|inspect|view)$/.test(action);
    const supportOrgans=['heart','collector','solar','senses','cortex','conduit','shell','reef','relay'];
    const dangerous=DESTRUCTIVE.has(action)||['feed','creature','delegate','descendant-create','land-permission','joint-project','group-move','group-embark','defend'].includes(action)||
      action==='build'&&!supportOrgans.includes(p.id)||action==='operation'&&(p.kind||p.id)!=='defend'||
      action.startsWith('dominion-')||action.startsWith('fleet-')&&!['fleet-unload','fleet-voyage','fleet-select','fleet-retreat'].includes(action)||action.startsWith('production-')&&action!=='production-remove'||
      action.startsWith('life-incorporation-')||action.startsWith('life-world-mind-')||action.startsWith('life-world-body-plan-')||
      action.startsWith('life-hunger-swarm-')||action.startsWith('life-hunger-marine-')||action==='life-hunger-domain-start'||
      action==='life-planet-policy'&&p.policy==='strip'||action==='regional-development-start'&&p.id==='new_settlement';
    if(dangerous&&!release)return 'This provisional service foothold permits only bounded service anatomy, local works and independent inspection. It grants no extraction, custody, offensive force, fleet or sovereign command.';
  }
  const c=localCharter(s,id);if(!c)return '';
  const d=bargain(c),t=at(s,id);
  const coercive=action==='life-incorporation-incorporate'&&p.mode==='forced'||action==='life-world-mind-preserve'&&p.mode==='compelled'||action==='life-world-mind-transfer'&&rows(s.hungerMinds?.people).find(x=>x.id===p.id)?.mode==='compelled';
  const harvest=action==='feed'||action==='life-planet-policy'&&p.policy==='strip'||action==='life-hunger-domain-start'&&['harvest','convert'].includes(p.mode);
  const city=(action==='choice'||action==='event')&&['consume','claim'].includes(action==='choice'?p.id:p.choice)&&id==='metropolis';
  if(DESTRUCTIVE.has(action)||coercive||city||harvest)return `The ${d.name} binds this named footprint against destructive extraction, forced custody and abandonment. Withdraw it openly before changing that boundary; prior rights and harms remain recorded.`;
  if(action==='dominion-terms'&&Number(p.terms?.extraction??p.extraction)>d.extractionCeiling)return `This charter limits the existing production share to ${d.extractionCeiling}%. It cannot be raised by an administrative order.`;
  if(action==='life-hunger-policy-quota'&&p.amount>d.quotaCeiling)return `This feeding bargain limits the native quota to ${d.quotaCeiling} biomass per cycle.`;
  if(action==='life-hunger-policy-enforce'&&(!c.funded||!localGroups(s,id).length))return 'Quota enforcement requires maintained charter protection and an actual supplied local garrison.';
  if(action==='dominion-terms'&&(p.terms?.autonomy||p.autonomy)==='command'&&c.government!=='dominion')return 'The bilateral or independent charter preserves the civic party’s local decision rights.';
  if(['institution-sponsor','regional-development-start','life-human-contract-open','life-human-plan-start'].includes(action)){
    const actorId=p.actorId||t.owner,escort=rows(state(s)?.institutions).find(i=>i.charterId===c.id&&['science','transport'].includes(i.kind));
    return (!action.startsWith('life-human-')?civicPowersBoundaryReason(s,{siteId:id,actorId,purpose:'service'}):'')||civicPowersAccessReason(s,{siteId:id,actorId,purpose:action.startsWith('life-human-')?'inspection':'service',escortInstitutionId:escort?.id},api);
  }
  if(action==='group-move')return civicPowersAccessReason(s,{siteId:id,actorId:'player',purpose:'transit'},api);
  return '';
}
function emergencyNeed(s,c,memberId) {
  return [at(s,c.siteId),at(s,c.memberSites[memberId])].some(t=>t&&(t.health<.9||hostile(s,t.id,daughterAt(s,t)?.id||'player')));
}
function emergencyReason(s,r,api={}) {
  if(!r||r.status!=='active')return 'This emergency session no longer has an unused decision.';
  if(now(s)>=r.expiresAt)return 'The emergency session has expired; ordinary assembly rules apply.';
  const c=charter(s,r.charterId),i=rows(state(s)?.institutions).find(i=>i.id===r.institutionId);
  if(!c||!i||i.kind!=='daughters'||c.government!=='commonwealth')return 'A continuing independent assembly is required.';
  const why=conditionReason(s,c,api);if(why)return why;
  if(!c.funded)return 'The assembly’s actual charter upkeep is no longer supplied.';
  if(!emergencyNeed(s,c,r.memberId))return 'The named bodies no longer face the recorded damage or attack; ordinary assembly rules apply.';
  const ballots=votes(s,c,{kind:r.priority==='shared-grid'?'joint-grid':'watershed',partnerId:r.memberId});
  return votingReason(c,{partnerId:r.memberId},ballots);
}
function emergencyQuote(s,p,api={}) {
  const i=rows(state(s)?.institutions).find(i=>i.id===p.id),c=charter(s,i?.charterId),memberId=p.memberId,priority=p.priority;
  let reason=!i||i.kind!=='daughters'||c?.government!=='commonwealth'?'Choose an existing independent daughter assembly.':conditionReason(s,c,api);
  if(!reason&&(!c.members.slice(1).includes(memberId)||!['shared-grid','watershed'].includes(priority)))reason='Name one existing independent member and one shared grid or watershed project.';
  if(!reason&&!c.funded)reason='Maintain the paid assembly charter before opening its emergency session.';
  if(!reason&&!emergencyNeed(s,c,memberId))reason='A named participant’s actual body must be damaged or under attack before an emergency session.';
  if(!reason&&(now(s)-i.cycleStartedAt>=L.cycle||i.used<I[i.kind].capacity))reason='The ordinary assembly still has a decision available; use it without an emergency fee.';
  if(!reason&&rows(state(s)?.emergencies).some(r=>r.institutionId===i.id&&(r.status==='active'||r.cycleStartedAt===i.cycleStartedAt)))reason='Only one emergency session can be funded during an assembly cycle.';
  if(!reason&&typeof api.command!=='function')reason='The authoritative command gateway is unavailable.';
  if(!reason&&rows(state(s)?.emergencies).length>=L.emergencies)reason='The bounded emergency-session record is full.';
  const q=c&&c.members.slice(1).includes(memberId)&&['shared-grid','watershed'].includes(priority)?nativeJointQuote(s,c,{family:'governance',kind:priority==='shared-grid'?'joint-grid':'watershed',targetId:c.memberSites[memberId]},api):null;
  const ballots=c?votes(s,c,{kind:q?.kind,partnerId:memberId}):[];
  if(!reason)reason=q?.reason||votingReason(c,{partnerId:memberId},ballots);
  if(!reason&&(q.costs.player>E.budget||at(s,c.siteId).biomass+EPS<floor(at(s,c.siteId))+E.cost+q.costs.player))reason='Keep the meeting fee, the exact native project contribution and the protected reserve at your named body.';
  return {i,c,memberId,priority,reason,ballots,joint:q};
}
function endEmergency(s,r,status,reason,api={}) {
  r.status=status;r.endedAt=now(s);r.reason=reason;
  log(s,'emergency-ended',r.id,reason+' The meeting fee remains spent. Existing shared projects keep their own funding, title and separate withdrawal rights.',api);
}
function priorityQuote(s,i,p,api={}) {
  const c=charter(s,i?.charterId),t=at(s,c?.siteId),kind=p.priority,emergency=p.emergencyId?rows(state(s)?.emergencies).find(r=>r.id===p.emergencyId):null;
  let reason=!i||!c?'Choose an existing delegated institution.':!I[i.kind].priorities.includes(kind)?'This proposal is outside the institution’s bounded remit.':conditionReason(s,c,api);
  if(!reason)reason=institutionAnatomyReason(s,c,i.kind);
  if(!reason&&!c.funded)reason='Maintain the paid charter before delegating another priority.';
  const used=now(s)-i?.cycleStartedAt>=L.cycle?0:i?.used||0,spent=now(s)-i?.cycleStartedAt>=L.cycle?0:i?.spentInCycle||0;
  if(!reason&&p.emergencyId)reason=emergencyReason(s,emergency,api)||(emergency.institutionId!==i.id||emergency.memberId!==p.memberId||emergency.priority!==kind?'This emergency session covers only its named member and shared project.':'');
  if(!reason&&!emergency&&used>=I[i.kind].capacity)reason='This institution has used its bounded decision capacity for the current cycle.';
  let action=null,payload={},cost=0,joint=null;
  if(['repair','reserve','construction'].includes(kind)){action='supply-purpose';payload={siteId:c?.siteId,purpose:kind};}
  if(['utilities','corridor','shared-grid','watershed'].includes(kind)&&c){
    const kinds={cities:'civic_utilities',directorate:'protected_refuge',combine:'alternative_factory',renewal:'independent_habitat'};
    joint=nativeJointQuote(s,c,{family:kind==='utilities'?'institution':kind==='corridor'?'regional':'governance',kind:kind==='utilities'?kinds[c.authority.civicId]:kind==='corridor'?p.projectKind:kind==='shared-grid'?'joint-grid':'watershed',targetId:kind==='shared-grid'||kind==='watershed'?c.memberSites[p.memberId||c.members[1]]:c.siteId},api);action=joint.action;payload=joint.payload;cost=joint.costs.player||0;reason ||= joint.reason;
  }
  if(kind==='independent-works'){
    const defs={cities:'civic_utilities',directorate:'protected_refuge',combine:'alternative_factory',renewal:'independent_habitat'};action='resident-independent';payload={actorId:c?.authority.civicId,kind:defs[c?.authority.civicId],siteId:c?.siteId};cost=0;
    if(!api.institutionResidentProject)reason||='The authoritative independently funded civic project callback is unavailable.';
    reason ||= institutionResidentProjectQuote(s,payload.actorId,payload.kind,payload.siteId,api).reason;
  }
  if(kind==='safeguard'){action='life-human-contract-open';payload={siteId:c?.siteId,sourceId:c?.siteId,actorId:c?.authority.civicId,institutionId:p.institutionId};cost=HUMAN_AGENDA_RULES.contractCost;reason ||= humanAgendasActionReason(s,action,payload,api);}
  if(kind==='departure'){const o=rows(s.campaignResidents?.organizations).find(o=>o.id===p.organizationId&&o.siteId===c?.siteId&&o.civicId===c?.authority.civicId);action='life-resident-depart';payload={id:o?.id,targetId:c?.exitId};cost=36;if(!o)reason||='Name an existing represented resident organization at this exact home.';}
  if(kind==='protect'){action='operation';payload={kind:'defend',sourceId:c?.siteId,siteId:c?.siteId,groupIds:rows(p.groupIds),support:p.support??40};cost=payload.support;if(!finite(cost,500)||cost<20)reason||='Delegate between 20 and 500 biomass of real local military support.';if(!payload.groupIds.length||payload.groupIds.some(id=>!localGroups(s,c?.siteId).some(g=>g.id===id&&!g.operationId)))reason||='Assign only existing free, locally supplied player formations.';}
  if(!reason&&(emergency?cost>E.budget:cost+spent>i.budget))reason='This priority exceeds the institution’s remaining delegated cycle budget.';
  if(!reason&&t.biomass+EPS<floor(t)+cost)reason='The native priority would use the protected local reserve.';
  if(!reason&&typeof api.command!=='function'&&action!=='resident-independent')reason='The authoritative command gateway is unavailable.';
  if(!reason&&rows(state(s)?.decisions).length>=L.decisions)reason='The bounded decision record is full.';
  const ballots=c?votes(s,c,joint||{kind,partnerId:c.authority.civicId}):[];
  if(!reason&&c.government!=='dominion')reason=votingReason(c,joint||{},ballots);
  reason ||= action&&action!=='resident-independent'?(humanAgendaDecisionReason(s,action,payload)||livingEarthStoryGuard(s,action,payload,api)||civicPowersDecisionReason(s,action,payload,api)):'';
  const partnerCost=joint?.costs.partner||(kind==='safeguard'?HUMAN_AGENDA_RULES.firstInspectionCost:kind==='departure'?54:kind==='independent-works'?INSTITUTION_PROJECTS.find(d=>d.id===payload.kind)?.cost||0:0);
  return {c,emergency,action,payload,cost,partnerCost,sourceId:joint?.sourceId||c?.siteId||null,partnerId:joint?.partnerId||(partnerCost?c?.authority.civicId:null),partnerSourceId:joint?.partnerSourceId||null,joint,ballots,reason};
}
/** Read-only final feasibility quote; it never clone-runs a command. Native
 * owners still revalidate at dispatch and own all actual project costs. */
export function civicPowersActionQuote(s,action,p={},api={}) {
  let reason=s.ending?'This life has ended.':!state(s)?'Initialize the prospective civic powers ledger first.':state(s).serial>=1e9?'The bounded civic identity record is full.':'';
  let cost=0,nativeAction=null,nativePayload=null,ballots=[],partnerCost=0,sourceId=null,partnerId=null,partnerSourceId=null,scope=null,duration=null,withdrawalEffects=null,projectCost=null,projectPartnerCost=null;
  const c=charter(s,p.id);
  if(action==='civic-powers-charter'){const q=charterQuote(s,p,api);reason||=q.reason;cost=q.def?.setupCost||0;sourceId=q.siteId||null;}
  else if(action==='civic-powers-institution'){reason||=institutionReason(s,c,p.kind,api);cost=I[p.kind]?.cost||0;sourceId=c?.siteId||null;const b=p.budget??250;if(!Number.isSafeInteger(b)||b<40||b>500)reason||='Delegate a bounded budget of 40–500 biomass per cycle.';}
  else if(action==='civic-powers-priority'){const i=rows(state(s)?.institutions).find(i=>i.id===p.id),q=priorityQuote(s,i,p,api);reason||=q.reason;cost=q.cost;nativeAction=q.action;nativePayload=q.payload;ballots=q.ballots;partnerCost=q.partnerCost;sourceId=q.sourceId;partnerId=q.partnerId;partnerSourceId=q.partnerSourceId;if(q.emergency){duration=Math.max(0,q.emergency.expiresAt-now(s));scope='One separately paid shared project with the named independent owner. Its current vote and protected reserve remain binding.';withdrawalEffects='The exceptional decision ends after use. This project keeps its ordinary construction time, funding and separate withdrawal terms.';}}
  else if(action==='civic-powers-emergency-open'){
    const q=emergencyQuote(s,p,api);reason||=q.reason;cost=E.cost;sourceId=q.c?.siteId||null;partnerId=q.memberId||null;ballots=q.ballots;duration=E.duration;
    scope=`One extra ${p.priority==='watershed'?'watershed repair':'shared energy grid'} decision with ${daughter(s,p.memberId)?.name||'the named independent member'} at ${at(s,q.c?.memberSites[p.memberId])?.name||'its named body'}. At most ${E.budget} kg from your body, plus that owner’s separately agreed contribution.`;
    projectCost=q.joint?.costs.player??null;projectPartnerCost=q.joint?.costs.partner??null;
    withdrawalEffects='Either participant can end the unused session. The meeting fee stays spent; existing projects and ordinary treaties keep their own terms.';
  }
  else if(action==='civic-powers-emergency-revoke'){
    const r=rows(state(s)?.emergencies).find(r=>r.id===p.id);if(!r||r.status!=='active')reason||='Choose an unused emergency session.';
    scope='End the unused exceptional decision now.';withdrawalEffects='The meeting fee is not refunded. No existing project, body ownership or agreement changes.';
  }
  else if(action==='civic-powers-joint'){if(!c)reason||='Choose a continuing founding charter.';else{const q=nativeJointQuote(s,c,p,api);ballots=votes(s,c,q);reason||=conditionReason(s,c,api)||q.reason||votingReason(c,q,ballots);cost=q.costs.player||0;partnerCost=q.costs.partner||0;sourceId=q.sourceId||null;partnerId=q.partnerId||null;partnerSourceId=q.partnerSourceId;nativeAction=q.action;nativePayload=q.payload;if(typeof api.command!=='function')reason||='The authoritative command gateway is unavailable.';}}
  else if(action==='civic-powers-withdraw'){if(!c||!live(c))reason||='Choose a continuing charter.';}
  else if(action==='civic-powers-zone'){const z=c?.zones.find(z=>z.kind===p.zoneId);if(!c||!live(c)||!z||!CIVIC_ZONE_MODES.includes(p.mode))reason||='Choose an existing named zone and a supported access rule.';else reason||=conditionReason(s,c,api)||(z.kind==='passage'&&p.mode!=='public'?'The protected way out must remain public.':z.kind==='homes'&&p.mode!=='resident'?'Resident privacy must remain binding.':z.kind==='gallery'&&!['public','escorted'].includes(p.mode)?'The promised inspection route must remain available.':'');}
  else if(action==='civic-powers-joint-withdraw'){const r=rows(state(s)?.joints).find(r=>r.id===p.id),n=r&&nativeRef(s,r);if(!r||!n||r.status!=='continuing')reason||='Choose an ongoing shared project.';else{nativeAction=r.family==='governance'?'agreement-terminate':r.family==='institution'?'institution-withdraw':'regional-development-cancel';nativePayload={id:r.nativeId,siteId:r.siteId};reason||=humanAgendaDecisionReason(s,nativeAction,nativePayload)||livingEarthStoryGuard(s,nativeAction,nativePayload,api);if(r.family==='institution')reason||=institutionsActionQuote(s,nativeAction,nativePayload,api).reason;if(typeof api.command!=='function')reason||='The authoritative command gateway is unavailable.';}}
  else reason||='Choose a supported civic power.';
  return {ok:!reason,reason,message:reason,cost,playerCost:cost,partnerCost,totalCost:cost+partnerCost,sourceId,partnerId,partnerSourceId,action,payload:structuredClone(p),nativeAction,nativePayload:structuredClone(nativePayload),votes:structuredClone(ballots),scope,duration,withdrawalEffects,projectCost,projectPartnerCost};
}
export function civicPowersAction(s, action, p = {}, api = {}) {
  if(typeof action!=='string'||!action.startsWith('civic-powers-'))return null;
  if(s.ending)return bad('This life has ended.');
  if(!state(s))return bad('Initialize the prospective civic powers ledger first.');
  if(state(s).serial>=1e9)return bad('The bounded civic identity record is full.');
  if(action==='civic-powers-charter'){
    const q=charterQuote(s,p,api);if(q.reason)return bad(q.reason);const t=at(s,q.siteId);t.biomass-=q.def.setupCost;s.stats.spent+=q.def.setupCost;
    const c={id:nextId(s),siteId:q.siteId,government:q.government,feeding:q.feeding,members:q.members,memberSites:q.memberSites,exitId:q.exitId,authority:q.authority,status:'active',startedAt:now(s),endedAt:null,setupPaid:q.def.setupCost,upkeepPaid:0,funded:false,arrears:0,reason:'Awaiting allocated local service.',zones:makeZones(t)};state(s).charters.push(c);log(s,'charter',c.id,q.def.promise,api);return good('The local restrictions now bind. A paid charter grants no trust or consent.',{charterId:c.id});
  }
  if(action==='civic-powers-withdraw'){
    const c=charter(s,p.id);if(!c||!live(c))return bad('Choose a continuing charter.');c.status='withdrawn';c.endedAt=now(s);c.funded=false;c.reason='The founding authority openly withdrew this charter.';for(const r of rows(state(s).emergencies).filter(r=>r.charterId===c.id&&r.status==='active'))endEmergency(s,r,'revoked','The founding charter withdrew its unused emergency remit.',api);log(s,'withdrawal',c.id,'The charter ends. Native projects, existing agreements, original contributions, and earlier witnessed harm retain their own records and duties.',api);return good(c.reason);
  }
  if(action==='civic-powers-zone'){
    const c=charter(s,p.id),z=c?.zones.find(z=>z.kind===p.zoneId);if(!c||!live(c)||!z||!CIVIC_ZONE_MODES.includes(p.mode))return bad('Choose an existing named zone and a supported access rule.');const why=conditionReason(s,c,api);if(why)return bad(why);
    if(z.kind==='passage'&&p.mode!=='public')return bad('The named protected way out cannot be closed or made conditional on escort.');
    if(z.kind==='homes'&&p.mode!=='resident')return bad('Resident privacy remains binding while this charter continues.');
    if(z.kind==='gallery'&&['closed','restricted','resident'].includes(p.mode))return bad('The promised inspection route cannot be revoked while the charter remains in force.');
    z.mode=p.mode;log(s,'access',c.id,`${z.name} now uses ${p.mode} entry. Actor, purpose and current native agreement still limit access.`,api);return good();
  }
  if(action==='civic-powers-institution'){
    const c=charter(s,p.id),why=institutionReason(s,c,p.kind,api);if(why)return bad(why);const budget=p.budget??250;if(!Number.isSafeInteger(budget)||budget<40||budget>500)return bad('Delegate a bounded budget of 40–500 biomass per cycle.');const t=at(s,c.siteId),d=I[p.kind];t.biomass-=d.cost;s.stats.spent+=d.cost;
    const row={id:nextId(s),charterId:c.id,kind:p.kind,createdAt:now(s),setupPaid:d.cost,budget,cycleStartedAt:now(s),used:0,spentInCycle:0};state(s).institutions.push(row);log(s,'institution',row.id,d.remit,api);return good('The remit is delegated. Each decision still needs funding and the means to carry it out.',{institutionId:row.id});
  }
  if(action==='civic-powers-emergency-open'){
    const q=emergencyQuote(s,p,api);if(q.reason)return bad(q.reason);const t=at(s,q.c.siteId);t.biomass-=E.cost;s.stats.spent+=E.cost;
    const row={id:nextId(s),institutionId:q.i.id,charterId:q.c.id,memberId:q.memberId,priority:q.priority,cycleStartedAt:q.i.cycleStartedAt,startedAt:now(s),expiresAt:now(s)+E.duration,endedAt:null,paid:E.cost,budget:E.budget,status:'active',votes:q.ballots,decisionId:null,reason:''};
    state(s).emergencies.push(row);log(s,'emergency-opened',row.id,'The assembly funds one urgent shared-project decision for 120 seconds. The named owner keeps its veto; no body, reserve or treaty changes hands.',api);return good('The paid emergency session is open.',{emergencyId:row.id});
  }
  if(action==='civic-powers-emergency-revoke'){
    const r=rows(state(s)?.emergencies).find(r=>r.id===p.id);if(!r||r.status!=='active')return bad('Choose an unused emergency session.');
    endEmergency(s,r,'revoked','The convening body withdrew the unused emergency remit.',api);return good(r.reason);
  }
  if(action==='civic-powers-priority'){
    const i=state(s).institutions.find(i=>i.id===p.id),q=priorityQuote(s,i,p,api);if(q.reason)return bad(q.reason);
    const r=q.joint?commitJoint(s,q.c,q.joint,api):q.action==='resident-independent'?api.institutionResidentProject(s,q.payload.actorId,q.payload.kind,q.payload.siteId):api.command(s,q.action,q.payload);if(!r?.ok)return r||bad('The chosen work could not begin.');
    if(!q.emergency){if(now(s)-i.cycleStartedAt>=L.cycle){i.cycleStartedAt=now(s);i.used=0;i.spentInCycle=0;}i.used++;i.spentInCycle+=q.cost;}
    const row={id:nextId(s),institutionId:i.id,charterId:q.c.id,priority:p.priority,emergencyId:q.emergency?.id||null,at:now(s),action:q.action,cost:q.cost,votes:q.ballots,resultId:r.nativeId||r.projectId||r.contractId||r.journeyId||r.operationId||null};state(s).decisions.push(row);if(q.emergency){q.emergency.decisionId=row.id;endEmergency(s,q.emergency,'used','The one emergency decision commissioned its separately paid native shared project.',api);}log(s,'decision',row.id,'The chosen work has begun. Its outcome and continuing costs belong to that project.',api);return good('',{decisionId:row.id,...r});
  }
  if(action==='civic-powers-joint'){
    const c=charter(s,p.id);if(!c)return bad('Choose a continuing founding charter.');const why=conditionReason(s,c,api);if(why)return bad(why);const q=nativeJointQuote(s,c,p,api),ballots=votes(s,c,q),problem=q.reason||votingReason(c,q,ballots);if(problem)return bad(problem);if(typeof api.command!=='function')return bad('The authoritative command gateway is unavailable.');return commitJoint(s,c,q,api);
  }
  if(action==='civic-powers-joint-withdraw'){
    const r=state(s).joints.find(r=>r.id===p.id),n=r&&nativeRef(s,r);if(!r||!n||r.status!=='continuing')return bad('Choose an ongoing shared project.');
    if(typeof api.command!=='function')return bad('The authoritative command gateway is unavailable.');
    const command=r.family==='governance'?'agreement-terminate':r.family==='institution'?'institution-withdraw':'regional-development-cancel';
    const why=humanAgendaDecisionReason(s,command,{id:r.nativeId,siteId:r.siteId})||livingEarthStoryGuard(s,command,{id:r.nativeId,siteId:r.siteId},api);if(why)return bad(why);
    const result=api.command(s,command,{id:r.nativeId,siteId:r.siteId});if(!result?.ok)return result||bad('This project could not be ended.');r.status='withdrawn';r.endedAt=now(s);log(s,'withdrawal',r.id,'The shared project has ended. Its terms settle unused construction funds. Spent material, journeys and earlier shares remain recorded.',api);return good();
  }
  return bad('Choose a supported civic power.');
}
const upkeep = (s,c) => bargain(c).upkeep + rows(state(s)?.institutions).filter(i=>i.charterId===c.id).length*.01;
export function civicPowersServiceDemand(s, site) {const c=localCharter(s,site);return c&&!conditionReason(s,c)?bargain(c).energy+rows(state(s)?.institutions).filter(i=>i.charterId===c.id).length*.15:0;}
/** Pure quote. availableRate is the native opening-reserve allocator’s remaining
 * biomass per second, after all earlier priorities; it is never credited here. */
export function civicPowersFunding(s,site,f={},api={},availableRate=0,dt=.25) {
  const c=localCharter(s,site),t=at(s,site);if(!c||!finite(dt,1e6)||dt<=0||!finite(availableRate)||conditionReason(s,c,api)||!supplied(f,t.id))return [];
  const rate=upkeep(s,c);return availableRate+EPS>=rate&&t.biomass+EPS>=floor(t)+rate*dt?[{id:c.id,siteId:t.id,rate}]:[];
}
export function civicPowersTick(s,f={},dt=0,api={}) {
  if(!state(s)||!finite(dt,1e6)||dt<=0||s.ending)return;
  // A repeated tick at an already consumed simulation time cannot replay funds.
  const elapsed=Math.min(dt,Math.max(0,now(s)-state(s).lastTickAt));if(elapsed<=0)return;state(s).lastTickAt=now(s);
  for(const c of state(s).charters.filter(live)){
    const t=at(s,c.siteId);let why=conditionReason(s,c,api),rate=upkeep(s,c),paid=false;
    if(!why&&supplied(f,t.id)){
      if(Object.hasOwn(f,'civicPowersFunding')){const entries=rows(f.civicPowersFunding).filter(x=>x.id===c.id&&x.siteId===t.id);paid=entries.length===1&&entries[0].rate===rate;}
      else if(api.civicPowersStandaloneFunding===true&&t.biomass+EPS>=floor(t)+rate*elapsed){t.biomass-=rate*elapsed;s.stats.spent+=rate*elapsed;paid=true;}
    }
    if(s.hungerSovereignty?.government!==c.government||s.hungerSovereignty?.strategy!==c.feeding)why||='The current government or hunger changed. Old restrictions persist until openly withdrawn; its extra delegation is suspended.';
    c.funded=paid&&!why;if(c.funded){c.status='active';c.arrears=0;c.upkeepPaid+=rate*elapsed;c.reason='';}else{c.status='suspended';c.arrears+=elapsed;c.reason=why||'Promised local power or allocated charter upkeep is unavailable.';}
    const o=occupation(s,c.siteId);if(c.government==='dominion'&&o?.actorId==='player'&&sameAuthority(s,c)){
      const defended=rows(s.forces?.operations).some(x=>x.actorId==='player'&&x.kind==='defend'&&x.targetId===c.siteId&&['holding','fighting'].includes(x.status)&&x.support>0);
      // A functioning command still needs an actual separately supplied defense.
      o.resistance=clamp(o.resistance+(!c.funded ? .02 : defended ? -.01 : 0)*elapsed);
    }
  }
  for(const r of rows(state(s).emergencies).filter(r=>r.status==='active')){const reason=emergencyReason(s,r,api);if(reason)endEmergency(s,r,now(s)>=r.expiresAt?'expired':'revoked',reason,api);}
  for(const r of state(s).joints.filter(r=>r.status==='continuing')){
    const n=nativeRef(s,r);
    if(n&&['abandoned','cancelled','destroyed','terminated','completed'].includes(n.status)||!n&&prunedNative(s,r)){r.status='ended';r.endedAt=now(s);log(s,'joint-ended',r.id,'The shared project has ended. Earlier contributions remain recorded; this notice grants no refund.',api);}
  }
}
export function civicPowersEffects(s,site) {
  const c=localCharter(s,site),e={gatherMultiplier:1,serviceDemand:civicPowersServiceDemand(s,site)};
  if(!c||!c.funded||conditionReason(s,c))return e;
  const maintained=rows(state(s)?.institutions).some(i=>i.charterId===c.id&&['council','science'].includes(i.kind))&&rows(state(s)?.joints).some(r=>r.charterId===c.id&&!civicPowersJointOperatingReason(s,r));
  if(maintained)e.gatherMultiplier=bargain(c).gatherMultiplier; // A productive capital reserve, never another income stream.
  return e;
}
function priorityOptions(s,i,api){
  const c=charter(s,i.charterId),options=[];
  for(const priority of I[i.kind].priorities){
    const base={id:i.id,priority};
    const variants=priority==='corridor'?REGIONAL_PROJECTS.filter(d=>d.id!=='new_settlement'&&(!d.siteIds||d.siteIds.includes(c.siteId))).map(d=>({payload:{...base,projectKind:d.id},label:d.name})):
      ['shared-grid','watershed'].includes(priority)?c.members.slice(1).map(id=>({payload:{...base,memberId:id},label:`${priority}: ${daughter(s,id)?.name||id}`})):
      priority==='departure'?rows(s.campaignResidents?.organizations).filter(o=>o.siteId===c.siteId&&o.civicId===c.authority.civicId).map(o=>({payload:{...base,organizationId:o.id},label:`Departure: ${o.id}`})):
      priority==='safeguard'?nativeRows(s,'institution').filter(p=>p.siteId===c.siteId&&p.actorId===c.authority.civicId&&p.status==='active').map(p=>({payload:{...base,institutionId:p.id},label:`Inspect through ${p.kind}`})):
      [{payload:priority==='protect'?{...base,groupIds:localGroups(s,c.siteId).filter(g=>!g.operationId).map(g=>g.id),support:40}:base,label:priority}];
    for(const v of variants.length?variants:[{payload:base,label:priority}])options.push({...v,id:priority,...civicPowersActionQuote(s,'civic-powers-priority',v.payload,api)});
  }return options;
}
export function civicPowersView(s,api={},f={}) {
  const m=state(s)||createCivicPowers(s),site=at(s,s.selectedSite),current=site&&localCharter(s,site.id);
  const memberIds=rows(s.campaign?.daughters).filter(d=>d.status==='independent'&&rows(d.holdings).some(id=>rows(site?.neighbors).includes(id))).slice(0,L.members-1).map(d=>d.id);
  const exits=site?rows(site.neighbors).map(id=>at(s,id)).filter(t=>t?.discovered).map(t=>{const payload={siteId:site.id,exitId:t.id,...(s.hungerSovereignty?.government==='commonwealth'?{memberIds}:{} )};return {id:t.id,name:t.name,...civicPowersActionQuote(s,'civic-powers-charter',payload,api)};}):[];
  const view={charters:m.charters.map(c=>({...structuredClone(c),name:bargain(c).name,promise:bargain(c).promise,conditionReason:conditionReason(s,c,api),upkeep:upkeep(s,c),serviceEnergy:civicPowersServiceDemand(s,c.siteId),exitReason:exitReason(s,c),withdraw:civicPowersActionQuote(s,'civic-powers-withdraw',{id:c.id},api),zones:c.zones.map(z=>({...z,purposes:[...Z[z.kind].purposes],choices:CIVIC_ZONE_MODES.map(mode=>({mode,...civicPowersActionQuote(s,'civic-powers-zone',{id:c.id,zoneId:z.kind,mode},api)}))}))})),institutions:m.institutions.map(i=>({...structuredClone(i),name:I[i.kind].name,remit:I[i.kind].remit,capacity:I[i.kind].capacity,priorities:priorityOptions(s,i,api)})),joints:m.joints.map(r=>({...structuredClone(r),operatingReason:civicPowersJointOperatingReason(s,r),nativeStatus:nativeRef(s,r)?.status||'unavailable',withdraw:civicPowersActionQuote(s,'civic-powers-joint-withdraw',{id:r.id},api)})),emergencies:rows(m.emergencies).map(r=>({...structuredClone(r),remaining:Math.max(0,r.expiresAt-now(s)),currentReason:r.status==='active'?emergencyReason(s,r,api):r.reason})),decisions:structuredClone(m.decisions),history:structuredClone(m.history),accesses:structuredClone(m.accesses),selected:site?{siteId:site.id,charterId:current?.id||null,exits,institutionOptions:current?Object.entries(I).map(([kind,d])=>({kind,name:d.name,remit:d.remit,capacity:d.capacity,...civicPowersActionQuote(s,'civic-powers-institution',{id:current.id,kind,budget:250},api)})):[]}:null};
  if(view.selected){
    const controls=[],add=(label,q)=>{const {ok,reason,message,cost,playerCost,partnerCost,totalCost,sourceId,partnerId,partnerSourceId,action,payload,nativeAction,nativePayload,votes,scope,duration,withdrawalEffects,projectCost,projectPartnerCost}=q;const quote={ok,reason,message,cost,playerCost,partnerCost,totalCost,sourceId,partnerId,partnerSourceId,action,payload,nativeAction,nativePayload,votes,scope,duration,withdrawalEffects,projectCost,projectPartnerCost};controls.push({action,payload:structuredClone(payload),label,quote:structuredClone(quote)});};
    if(!current)for(const option of view.selected.exits)add(`Establish charter; protect the way to ${option.name}`,option);
    else{
      const local=view.charters.find(c=>c.id===current.id);add('Withdraw this charter openly',local.withdraw);
      for(const z of local.zones)for(const q of z.choices)if(q.mode!==z.mode)add(`${z.name}: ${q.mode} access`,q);
      for(const q of view.selected.institutionOptions)add(`Delegate ${q.name}`,q);
      for(const i of view.institutions.filter(i=>i.charterId===current.id))for(const q of i.priorities)add(`${i.name}: ${q.label}`,q);
      for(const i of view.institutions.filter(i=>i.charterId===current.id&&i.kind==='daughters')){
        for(const memberId of current.members.slice(1))for(const priority of ['watershed','shared-grid'])add(`Urgent ${priority==='watershed'?'watershed repair':'energy grid'} session with ${daughter(s,memberId)?.name||'the independent member'}`,civicPowersActionQuote(s,'civic-powers-emergency-open',{id:i.id,memberId,priority},api));
        for(const r of rows(m.emergencies).filter(r=>r.institutionId===i.id&&r.status==='active')){
          add('Use the one urgent shared-project decision',civicPowersActionQuote(s,'civic-powers-priority',{id:i.id,priority:r.priority,memberId:r.memberId,emergencyId:r.id},api));
          add('Withdraw the unused emergency session',civicPowersActionQuote(s,'civic-powers-emergency-revoke',{id:r.id},api));
        }
      }

    }
    for(const joint of view.joints.filter(r=>r.siteId===site.id||r.sourceId===site.id))add(`End shared operation: ${joint.kind}`,joint.withdraw);
    const access=agreementAccess(s,site.owner);
    if(access&&!access.siteIds.includes(site.id)&&typeof api.governanceAccessExtensionQuote==='function'){
      const source=site.owned&&!daughterAt(s,site)?site:api.home?.(s);
      for(const requestOnly of [true,false]){
        const action=requestOnly?'agreement-request-entry':'agreement-extend',payload={id:access.id,siteId:site.id,...(requestOnly?{}:{sourceId:source?.id||null})};
        const native=api.governanceAccessExtensionQuote(s,{...payload,requestOnly}),reason=native.reason||native.message||'',cost=native.cost||0;
        add(`${requestOnly?(site.act===5?'Request service landing (200 biomass aboard) at':'Request a scoped service foothold at'):'Extend the existing agreement to'} ${site.name}`,{ok:!!native.ok,reason,message:reason,cost,playerCost:cost,partnerCost:0,totalCost:cost,sourceId:requestOnly?null:source?.id||null,partnerId:site.owner,partnerSourceId:null,scope:requestOnly&&site.act===5?'Passage and the 200 kg living root are paid separately from actual vessel cargo.':'',action,payload,nativeAction:action,nativePayload:payload,votes:[]});
      }
    }
    view.selected.controls=controls;
  }
  return view;
}

/** Exact additional-site gate; the native agreement owner alone charges
 * administration and appends this site without changing earlier terms. */
export function civicPowersAccessExtensionReason(s,actorId,siteId) {
  if(!provisionalSite(s,actorId,at(s,siteId)))return 'The additional site must retain its actual discovered independent civic owner and functioning residents and industry.';
  const c=rows(s.humanAgendas?.contracts).find(c=>c.actorId===actorId&&c.siteId===siteId&&c.status==='cooperating'&&c.playerPaid>=HUMAN_AGENDA_RULES.contractCost&&c.inspectionPaid>=HUMAN_AGENDA_RULES.firstInspectionCost&&c.verifiedSeconds+EPS>=c.requiredSeconds);
  if(!c||!humanAgendaAccess(s,actorId,siteId,'local-works'))return 'Earn and maintain the paid, independently inspected Human agreement at this exact additional site first. Another region’s treaty cannot substitute for its consent.';
  return '';
}
/** A prospective request never changes a treaty or relation score. The native
 * access-agreement owner decides whether to consume this earned permission. */
export function civicPowersRequestAccess(s,actorId,api={}) {
  const existing=agreementAccess(s,actorId);
  if(existing&&(!api.siteId||existing.siteIds.includes(api.siteId)))return {status:'existing',broad:true,siteIds:[...existing.siteIds],reason:''};
  if(!state(s)||!bank(s,actorId)||s.ending)return {status:'blocked',broad:false,siteIds:[],reason:'A current prospective civic record and existing institution are required.'};
  const sites=rows(s.sites).filter(t=>(!api.siteId||t.id===api.siteId)&&provisionalSite(s,actorId,t));
  if(!sites.length)return {status:'blocked',broad:false,siteIds:[],reason:'No discovered current civic site can grant this narrowly scoped service entry.'};
  const earned=rows(s.humanAgendas?.contracts).find(c=>c.actorId===actorId&&sites.some(t=>t.id===c.siteId)&&c.status==='cooperating'&&c.playerPaid>=HUMAN_AGENDA_RULES.contractCost&&c.inspectionPaid>=HUMAN_AGENDA_RULES.firstInspectionCost&&c.verifiedSeconds+EPS>=c.requiredSeconds&&humanAgendaAccess(s,actorId,c.siteId,'local-works'));
  const admitted=[];
  for(const t of sites){
    let row=state(s).accesses.find(r=>r.actorId===actorId&&r.siteId===t.id);
    if(!row){if(state(s).accesses.length>=256||state(s).serial>=1e9)continue;row={id:nextId(s),actorId,siteId:t.id,requestedAt:now(s),status:'provisional',earnedAt:null,contractId:null};state(s).accesses.push(row);}
    if(earned?.siteId===t.id&&row.status!=='earned'){row.status='earned';row.earnedAt=now(s);row.contractId=earned.id;}
    admitted.push(t.id);
  }
  const certified=earned&&admitted.includes(earned.siteId);
  return {status:certified?'earned':admitted.length?'provisional':'blocked',broad:!!certified,siteIds:certified?[earned.siteId]:admitted,reason:certified?'':admitted.length?'Only named service footholds, local works and independent inspection are permitted. Broader civic rights require actual paid care and verified restraint.':'The bounded provisional-access record is full.'};
}

export function restoreCivicPowers(raw,s) {
  if(raw===undefined)return createCivicPowers(s);
  const fail=()=>{throw new Error('The civic powers, access and shared-ownership memory is malformed.');};
  const shape=(x,keys)=>{if(!x||typeof x!=='object'||Array.isArray(x)||![Object.prototype,null].includes(Object.getPrototypeOf(x))||Object.keys(x).sort().join(' ')!==keys.split(' ').sort().join(' '))fail();};
  const num=(x,max=1e12)=>{if(!finite(x,max))fail();};
  const int=(x,max=1e12)=>{num(x,max);if(!Number.isSafeInteger(x))fail();};
  const time=x=>num(x,now(s));
  const str=(x,max=600)=>{if(typeof x!=='string'||x.length>max)fail();};
  const list=(x,max)=>{if(!Array.isArray(x)||x.length>max)fail();};
  const site=id=>{if(!at(s,id))fail();};
  const actor=id=>{if(id!=='player'&&!bank(s,id)&&!daughter(s,id))fail();};
  if(raw?.version===1){
    shape(raw,'version createdAt lastTickAt serial charters institutions decisions joints accesses history');list(raw.decisions,L.decisions);
    for(const d of raw.decisions)shape(d,'id institutionId charterId priority at action cost votes resultId');
    raw={...raw,version:2,emergencies:[],decisions:raw.decisions.map(d=>({...d,emergencyId:null}))};
  }
  shape(raw,'version createdAt lastTickAt serial charters institutions decisions joints accesses emergencies history');
  if(raw.version!==2)fail();time(raw.createdAt);time(raw.lastTickAt);if(raw.lastTickAt<raw.createdAt)fail();int(raw.serial,1e9);
  for(const [key,max]of [['charters',L.charters],['institutions',L.institutions],['decisions',L.decisions],['joints',L.joints],['accesses',256],['emergencies',L.emergencies],['history',L.history]])list(raw[key],max);
  const ids=new Set(),sites=new Set(),model={...s,civicPowers:raw};
  const identity=id=>{const n=Number(id?.match(/^civic-([1-9]\d*)$/)?.[1]);if(!n||n>raw.serial||ids.has(id))fail();ids.add(id);};
  const after=(x,start)=>{time(x);if(x<start)fail();};
  for(const c of raw.charters){
    shape(c,'id siteId government feeding members memberSites exitId authority status startedAt endedAt setupPaid upkeepPaid funded arrears reason zones');identity(c.id);site(c.siteId);site(c.exitId);if(c.siteId===c.exitId||!bargain(c))fail();
    after(c.startedAt,raw.createdAt);if(c.endedAt!==null)after(c.endedAt,c.startedAt);if(!['active','suspended','withdrawn'].includes(c.status)||(c.status==='withdrawn')!==(c.endedAt!==null))fail();
    if(c.setupPaid!==bargain(c).setupCost||typeof c.funded!=='boolean'||c.funded&&(c.status!=='active'||c.upkeepPaid<=0))fail();num(c.upkeepPaid);num(c.arrears,now(s)-c.startedAt+EPS);str(c.reason);
    if(live(c)){if(sites.has(c.siteId))fail();sites.add(c.siteId);}
    list(c.members,L.members);if(c.members.length<1||c.members[0]!=='player'||new Set(c.members).size!==c.members.length)fail();c.members.forEach(actor);
    shape(c.authority,'owner civicId occupationAt');if(c.authority.owner!==null)str(c.authority.owner,80);if(c.authority.civicId!==null&&!bank(s,c.authority.civicId))fail();if(c.authority.occupationAt!==null)time(c.authority.occupationAt);
    if(!c.memberSites||typeof c.memberSites!=='object'||Array.isArray(c.memberSites)||![Object.prototype,null].includes(Object.getPrototypeOf(c.memberSites)))fail();
    if(c.government==='commonwealth'){if(c.members.length<2||Object.keys(c.memberSites).sort().join(' ')!==c.members.slice(1).sort().join(' '))fail();for(const id of c.members.slice(1)){if(!daughter(s,id))fail();site(c.memberSites[id]);if(c.memberSites[id]===c.siteId)fail();}}
    else if(Object.keys(c.memberSites).length||c.members.join(' ')!==['player',c.authority.civicId].filter(Boolean).join(' '))fail();
    list(c.zones,L.zonesPerCharter);const kinds=new Set();for(const z of c.zones){shape(z,'kind name mode');if(!Object.hasOwn(Z,z.kind)||kinds.has(z.kind)||!CIVIC_ZONE_MODES.includes(z.mode))fail();kinds.add(z.kind);str(z.name,200);if(z.kind==='passage'&&z.mode!=='public'||z.kind==='homes'&&z.mode!=='resident'||z.kind==='gallery'&&!['public','escorted'].includes(z.mode))fail();}
    if(!['threshold','gallery','core','passage'].every(id=>kinds.has(id)))fail();
  }
  const institutions=new Set();
  for(const i of raw.institutions){shape(i,'id charterId kind createdAt setupPaid budget cycleStartedAt used spentInCycle');identity(i.id);const c=charter(model,i.charterId);if(!c||!Object.hasOwn(I,i.kind)||institutions.has(`${i.charterId}:${i.kind}`)||i.setupPaid!==I[i.kind].cost)fail();institutions.add(`${i.charterId}:${i.kind}`);after(i.createdAt,c.startedAt);after(i.cycleStartedAt,i.createdAt);int(i.budget,500);if(i.budget<40)fail();int(i.used,I[i.kind].capacity);num(i.spentInCycle,i.budget);}
  for(const d of raw.decisions){
    shape(d,'id institutionId charterId priority emergencyId at action cost votes resultId');identity(d.id);const i=raw.institutions.find(i=>i.id===d.institutionId),c=charter(model,d.charterId);if(!i||!c||i.charterId!==c.id||!I[i.kind].priorities.includes(d.priority))fail();after(d.at,i.createdAt);num(d.cost,500);str(d.action,80);if(!['supply-purpose','institution-sponsor','regional-development-start','joint-project','resident-independent','life-human-contract-open','life-resident-depart','operation'].includes(d.action))fail();if(d.resultId!==null)str(d.resultId,100);if(d.emergencyId!==null&&!raw.emergencies.some(r=>r.id===d.emergencyId&&r.institutionId===i.id&&r.charterId===c.id&&r.priority===d.priority&&r.decisionId===d.id&&r.status==='used'))fail();
    list(d.votes,L.members);if(d.votes.map(v=>v.actorId).join(' ')!==c.members.join(' '))fail();for(const v of d.votes){shape(v,'actorId choice reason');if(!['yes','no'].includes(v.choice))fail();str(v.reason);if((v.choice==='no')!==!!v.reason)fail();}
  }
  for(const i of raw.institutions){const ds=raw.decisions.filter(d=>d.institutionId===i.id&&d.at>=i.cycleStartedAt&&d.emergencyId===null);if(ds.length!==i.used||Math.abs(ds.reduce((n,d)=>n+d.cost,0)-i.spentInCycle)>EPS)fail();}
  const sessions=new Set(),sessionCycles=new Set();
  for(const r of raw.emergencies){
    shape(r,'id institutionId charterId memberId priority cycleStartedAt startedAt expiresAt endedAt paid budget status votes decisionId reason');identity(r.id);
    const i=raw.institutions.find(i=>i.id===r.institutionId),c=charter(model,r.charterId);if(!i||!c||i.charterId!==c.id||i.kind!=='daughters'||c.government!=='commonwealth'||!c.members.slice(1).includes(r.memberId)||!['shared-grid','watershed'].includes(r.priority))fail();
    after(r.startedAt,i.createdAt);after(r.cycleStartedAt,i.createdAt);if(r.cycleStartedAt>r.startedAt||r.startedAt-r.cycleStartedAt>=L.cycle||!raw.decisions.some(d=>d.institutionId===i.id&&d.emergencyId===null&&d.at>=r.cycleStartedAt&&d.at<=r.startedAt))fail();const cycleKey=`${i.id}:${r.cycleStartedAt}`;if(sessionCycles.has(cycleKey))fail();sessionCycles.add(cycleKey);num(r.expiresAt,now(s)+E.duration);if(r.expiresAt!==r.startedAt+E.duration||r.paid!==E.cost||r.budget!==E.budget||!['active','used','revoked','expired'].includes(r.status))fail();str(r.reason);
    if(r.status==='active'){if(r.endedAt!==null||r.decisionId!==null||r.reason||sessions.has(i.id))fail();sessions.add(i.id);}else{after(r.endedAt,r.startedAt);if(!r.reason||r.status==='expired'&&r.endedAt<r.expiresAt)fail();}
    list(r.votes,L.members);if(r.votes.map(v=>v.actorId).join(' ')!==c.members.join(' '))fail();for(const v of r.votes){shape(v,'actorId choice reason');if(!['yes','no'].includes(v.choice))fail();str(v.reason);if((v.choice==='no')!==!!v.reason)fail();}if(votingReason(c,{partnerId:r.memberId},r.votes))fail();
    const ds=raw.decisions.filter(d=>d.emergencyId===r.id);
    if(r.status==='used'){
      if(ds.length!==1||ds[0].id!==r.decisionId||ds[0].at<r.startedAt||ds[0].at>=r.expiresAt||ds[0].at!==r.endedAt||ds[0].action!=='joint-project'||ds[0].cost>E.budget)fail();
      const project=raw.joints.find(j=>j.nativeId===ds[0].resultId&&j.charterId===c.id&&j.partnerId===r.memberId&&j.kind===(r.priority==='shared-grid'?'joint-grid':'watershed'));if(!project)fail();
    }else if(r.decisionId!==null||ds.length)fail();
  }
  const nativeIds=new Set();
  for(const r of raw.joints){
    shape(r,'id charterId family nativeId kind siteId sourceId partnerId startedAt endedAt status shares rights');identity(r.id);const c=charter(model,r.charterId);if(!c||!['governance','institution','regional'].includes(r.family)||!c.members.includes(r.partnerId)||r.sourceId!==c.siteId)fail();site(r.siteId);site(r.sourceId);actor(r.partnerId);after(r.startedAt,c.startedAt);if(r.endedAt!==null)after(r.endedAt,r.startedAt);if(!['continuing','withdrawn','ended'].includes(r.status)||(r.status!=='continuing')!==(r.endedAt!==null))fail();str(r.nativeId,100);str(r.kind,100);const key=`${r.family}:${r.nativeId}`;if(nativeIds.has(key))fail();nativeIds.add(key);
    const n=nativeRef(s,r);if(!n&&(!prunedNative(s,r)||r.status==='continuing'))fail();if(n&&((r.family==='governance'?n.project?.kind:n.kind)!==r.kind||(r.family==='governance'?n.project?.siteId:n.siteId)!==r.siteId))fail();
    const def=INSTITUTION_PROJECTS.find(d=>d.id===r.kind&&d.actorId===r.partnerId);if(!n&&!def)fail();
    const native=n||{paid:{player:Math.ceil(def.cost*.4),institution:def.cost-Math.ceil(def.cost*.4)}};
    list(r.shares,2);if(r.shares.length!==2)fail();const expected=sharesFor(s,{family:r.family,partnerId:r.partnerId,sourceId:r.sourceId},native);
    for(let k=0;k<2;k++){const share=r.shares[k];shape(share,'actorId siteId paid share');actor(share.actorId);if(share.siteId!==null)site(share.siteId);num(share.paid);num(share.share,1);if(share.paid<=0||['actorId','siteId','paid'].some(key=>share[key]!==expected[k]?.[key])||Math.abs(share.share-expected[k]?.share)>EPS)fail();}
    if(Math.abs(r.shares.reduce((n,x)=>n+x.share,0)-1)>EPS)fail();shape(r.rights,'operating inspection withdrawal');for(const key of ['operating','inspection','withdrawal'])if(!Array.isArray(r.rights[key])||r.rights[key].join(' ')!==['player',r.partnerId].join(' '))fail();
  }
  const accessKeys=new Set();for(const r of raw.accesses){
    shape(r,'id actorId siteId requestedAt status earnedAt contractId');identity(r.id);if(!bank(s,r.actorId))fail();site(r.siteId);after(r.requestedAt,raw.createdAt);const key=`${r.actorId}:${r.siteId}`;if(accessKeys.has(key))fail();accessKeys.add(key);if(!['provisional','earned'].includes(r.status))fail();
    if(r.status==='provisional'){if(r.earnedAt!==null||r.contractId!==null)fail();}else{after(r.earnedAt,r.requestedAt);const c=rows(s.humanAgendas?.contracts).find(c=>c.id===r.contractId);if(!c||c.actorId!==r.actorId||c.siteId!==r.siteId||c.cooperationAt===null||c.cooperationAt>r.earnedAt||c.verifiedSeconds+EPS<c.requiredSeconds||c.inspectionPaid<HUMAN_AGENDA_RULES.firstInspectionCost)fail();}
  }
  for(const h of raw.history){shape(h,'at kind id text');after(h.at,raw.createdAt);str(h.kind,40);str(h.text,1000);if(!ids.has(h.id))fail();}
  return structuredClone(raw);
}
