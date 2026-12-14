/** Connected commitments over native owners. No treasury, population or work is
 * stored here: receipts identify the actual paid construction and inspections. */
import { institutionsAction, institutionsActionQuote, institutionResidentProject, institutionResidentProjectQuote, institutionsEffects, institutionRefugeCapacity, civicPopulationRouteReason } from './institutions.js';
import { regionalDevelopmentAction, regionalDevelopmentActionQuote, regionalDevelopmentEffects, regionalProjectReason } from './regional-development.js';
import { humanAgendasAction, humanAgendasActionReason, humanAgendaAccess } from './human-agendas.js';
import { humanCoalitionDispatchQuote, dispatchHumanCoalition, humanCoalitionReceipt } from './human-coalition-logistics.js';
import { daughterAt } from './governance.js';
const rows = x => Array.isArray(x) ? x : [];
const at = (s,id) => rows(s.sites).find(t=>t.id===id);
const fail = reason => ({ok:false,reason,message:reason});
const now = s => s.elapsed || 0;
const live = p => p && ['building','active','suspended','probation','cooperating','moving','holding','fighting'].includes(p.status);
export const COOPERATION_TERMS = Object.freeze({continuity:120,notice:60,maxProgrammes:8});
export const COOPERATION_DUTIES = Object.freeze({
  water:{label:'Keep the Saltfront waterworks serving Leth',system:'regional-development',kind:'saltfront_refit',siteId:'saltfront',actorId:'combine'},
  grid:{label:'Keep Leth’s council-owned grid operating',system:'institutions',kind:'civic_utilities',siteId:'metropolis',actorId:'cities'},
  industry:{label:'Fund Saltfront’s independent industrial alternative',system:'institutions',kind:'alternative_factory',siteId:'saltfront',actorId:'combine'},
  concession:{label:'Accept the exclusive Saltfront production concession',system:'institutions',kind:'production_concession',siteId:'saltfront',actorId:'combine'},
  catchments:{label:'Fund Leth’s independent water catchments',system:'regional-development',kind:'civic_catchments',siteId:'metropolis',actorId:'cities'},
  refuge:{label:'Fund a council-operated refuge at the Granary',system:'institutions',kind:'civic_utilities',siteId:'granary',actorId:'cities'},
  ecology:{label:'Restore the Granary’s source watershed',system:'regional-development',kind:'granary_commons',siteId:'granary',actorId:'cities'},
  cityInspection:{label:'Bind Leth’s paid independent inspection',system:'human-agendas',kind:'safeguard',siteId:'metropolis',actorId:'cities'},
  industryInspection:{label:'Bind Saltfront’s paid independent inspection',system:'human-agendas',kind:'safeguard',siteId:'saltfront',actorId:'combine'},
});
export const createCooperationProgrammes = () => ({version:1,serial:0,programmes:[]});
const model = s => s.cooperationProgrammes || (s.cooperationProgrammes=createCooperationProgrammes());
const find = (s,id) => rows(s.cooperationProgrammes?.programmes).find(p=>p.id===id);
function native(s,d) {
  if(d.nativeSystem==='institutions')return rows(s.institutions?.projects).find(p=>p.id===d.nativeId);
  if(d.nativeSystem==='regional-development')return rows(s.regionalDevelopment?.projects).find(p=>p.id===d.nativeId);
  if(d.nativeSystem==='human-agendas')return rows(s.humanAgendas?.contracts).find(p=>p.id===d.nativeId);
  return humanCoalitionReceipt(s,d.nativeSystem,d.nativeId);
}
function receiptClock(s,d) {const p=native(s,d);return Math.max(0,p?.uptime ?? p?.serviceSeconds ?? (p?.inspectionPaid === undefined ? 0 : p.inspectionPaid / .04));}
function dutyReason(s,d,api={}) {
  const p=native(s,d),t=at(s,d.siteId);
  if(!p)return 'The named native receipt is missing; no service can be certified.';
  if(!t || t.owner!==d.actorId || t.administration==='rule' || daughterAt(s,t))return 'Independent local authority or the agreed control of anatomy has changed.';
  if(d.nativeSystem==='human-agendas')return humanAgendaAccess(s,d.actorId,d.siteId)?'':p.reason||'Paid inspection and explicitly accepted local cooperation are still required.';
  if(d.nativeSystem==='regional-development')return regionalProjectReason(s,p)|| (p.status==='active'&&p.arrears===0&&p.serviceSeconds>0?'':p.reason||'The paid utility is not yet operating.');
  if(d.nativeSystem==='institutions') {
    const effects=institutionsEffects(s,d.siteId),effective=d.key==='concession'?effects.industryMultiplier>1:effects.supply>0;
    return p.status==='active'&&p.arrears===0&&p.upkeepPaid>0&&p.uptime>0&&effective?'':p.reason||'The paid independent asset needs completed work and funded upkeep.';
  }
  return ['holding','fighting'].includes(p.status)?'':'The named paid formation is not currently protecting this footprint.';
}
function matching(s,key) {
  const def=COOPERATION_DUTIES[key];if(!def)return null;
  const source=def.system==='institutions'?s.institutions?.projects:def.system==='regional-development'?s.regionalDevelopment?.projects:s.humanAgendas?.contracts;
  return rows(source).find(p=>p.siteId===def.siteId&&(p.actorId||p.partnerId)===def.actorId&&(def.kind==='safeguard'||p.kind===def.kind)&&live(p));
}
function bound(s,key) {return rows(s.cooperationProgrammes?.programmes).flatMap(p=>p.duties).find(d=>d.key===key&&d.releasedAt===null);}
function nativeQuote(s,key,api={}) {
  const d=COOPERATION_DUTIES[key],existing=matching(s,key);
  if(!d)return fail('Choose a named two-shore duty.');
  if(existing)return {ok:true,existing,costLabel:'Adopt the existing paid asset; its present operating costs continue.'};
  if(d.system==='institutions') {
    const q=key==='concession'?institutionsActionQuote(s,'institution-sponsor',{id:d.kind,siteId:d.siteId},api):institutionResidentProjectQuote(s,d.actorId,d.kind,d.siteId,api);
    return {...q,costLabel:`${q.playerCost||0} local material + ${q.institutionCost||0} from the independent civic treasury; continuing upkeep remains due.`};
  }
  if(d.system==='regional-development') {
    // The native projection is read-only; selecting a quote must not change the player's selection.
    const q=regionalDevelopmentActionQuote(s,{id:d.kind,siteId:d.siteId},api);
    return q?{...q,costLabel:`${q.playerCost} local material + ${q.partnerCost} civic material; ${q.duration} seconds of supplied work.`}:fail('This native utility is unavailable.');
  }
  const asset=matching(s,key==='cityInspection'?'grid':'industry');
  const payload={actorId:d.actorId,siteId:d.siteId,sourceId:d.siteId,institutionId:asset?.id};
  const reason=humanAgendasActionReason(s,'life-human-contract-open',payload,api);
  return {ok:!reason,reason,payload,costLabel:'45 local material for the interface + 18 civic material for inspection; continuing paid inspections and observed restraint.'};
}
function independentExit(s,api={}) {
  const p=matching(s,'refuge'),source=at(s,'metropolis'),target=at(s,'granary');
  const reason=civicPopulationRouteReason(s,source,target,api);
  const reserved=rows(s.humanCoalitions?.admissions).filter(a=>a.targetId==='granary').reduce((n,a)=>n+(a.status==='active'?a.quota:a.moved),0);
  const capacity=Math.max(0,(p?institutionRefugeCapacity(s,p):0)-reserved);
  const unarrived=rows(s.humanCoalitions?.admissions).filter(a=>a.targetId==='granary'&&a.status==='active').reduce((n,a)=>n+Math.max(0,a.quota-a.moved),0);
  const room=Math.max(0,(target?regionalDevelopmentEffects(s,target).habitableSpace:0)-(target?.population||0)-unarrived);
  const transport=institutionsActionQuote(s,'institution-sponsor',{id:'evacuation',siteId:'metropolis',targetId:'granary'},api);
  return {ok:!reason&&capacity>0&&room>0&&!!transport?.ok,capacity:Math.min(capacity,room),reason:reason||(!capacity?'A funded, functioning council refuge is required at the Granary.':!room?'The receiving community has no spare actual housing.':!transport?.ok?transport?.reason||'The native exit convoy cannot currently be funded or operated.':'')};
}
export function cooperationProgrammesActionQuote(s,action,p={},api={}) {
  if(!action.startsWith('cooperation-'))return null;
  if(s.ending)return fail('This life has ended.');
  if((s.campaign?.act||1)<3)return fail('Meet the independent civic partners in the wider world first.');
  if(action==='cooperation-propose') {
    const reason=!['water-first','grid-first'].includes(p.order)?'Choose waterworks first or the independent grid first.':!at(s,'metropolis')?.discovered||!at(s,'saltfront')?.discovered?'Discover both Leth and Saltfront before proposing their bargain.':rows(s.cooperationProgrammes?.programmes).some(x=>x.status!=='closed')?'The existing bargain and all its duties remain open.':rows(s.cooperationProgrammes?.programmes).length>=COOPERATION_TERMS.maxProgrammes?'The agreement record is full.':'';
    return reason?fail(reason):{ok:true,costLabel:'Exploratory only. No treasury or asset is committed until you accept a named duty.'};
  }
  const programme=find(s,p.id);if(!programme||programme.status==='closed')return fail('Choose the continuing two-shore bargain.');
  if(action==='cooperation-commit') {
    if(programme.duties.length>=128)return fail('The bounded accepted-duty record is full.');
    const def=COOPERATION_DUTIES[p.key];if(!def)return fail('Choose a named service duty.');
    if(typeof api.nativeTargetVisible==='function'&&!api.nativeTargetVisible(s,def.siteId))return fail('Obtain a current report of the proposed service site first.');
    if(bound(s,p.key))return fail('This duty is already accepted; its costs and receipt remain binding.');
    if((p.key==='industry'&&bound(s,'concession'))||(p.key==='concession'&&bound(s,'industry')))return fail('The exclusive concession and independent factory promise the same plant to incompatible terms. Give notice and explicitly settle the earlier duty first.');
    if(!programme.duties.length&&p.key!==(programme.order==='water-first'?'water':'grid'))return fail('Fund the chosen first shore, or change the exploratory sequence before accepting a duty.');
    if(p.key==='concession'&&bound(s,'ecology')||p.key==='ecology'&&bound(s,'concession'))return fail('The accepted source-watershed priority refuses an exclusive expansion concession. Retain the independent plant or explicitly renegotiate that duty.');
    return nativeQuote(s,p.key,api);
  }
  if(action==='cooperation-sequence')return programme.duties.length?fail('Accepted duties cannot be erased by changing the drawing.'):['water-first','grid-first'].includes(p.order)?{ok:true}:fail('Choose a supported sequence.');
  if(action==='cooperation-cooperate') {
    const d=programme.duties.find(d=>d.key===p.key&&d.releasedAt===null&&d.nativeSystem==='human-agendas');if(!d)return fail('Choose a bound public inspection.');
    const reason=humanAgendasActionReason(s,'life-human-contract-cooperate',{id:d.nativeId},api);return reason?fail(reason):{ok:true,duty:d};
  }
  if(action==='cooperation-notice'||action==='cooperation-release'||action==='cooperation-abandon') {
    const d=programme.duties.find(d=>d.id===p.dutyId&&d.releasedAt===null);if(!d)return fail('Choose an outstanding accepted duty.');
    if(d.nativeSystem!=='regional-development'&&!(d.nativeSystem==='institutions'&&native(s,d)?.joint)&&d.nativeSystem!=='human-agendas')return fail('This is an independently owned civic asset or formation. Sponsorship gives you no right to close it.');
    if(action==='cooperation-release') {
      if(d.noticeAt===null||now(s)-d.noticeAt<COOPERATION_TERMS.notice)return fail('Honor the 60-second public withdrawal notice before ending this duty.');
      if(d.key==='water'&&(!matching(s,'catchments')||dutyReason(s,{...d,...COOPERATION_DUTIES.catchments,key:'catchments',nativeSystem:'regional-development',nativeId:matching(s,'catchments').id},api)))return fail('The independent catchments must actually operate before a safe withdrawal of shared water.');
      if(d.key==='water') {
        const candidate={...s,regionalDevelopment:{...s.regionalDevelopment,projects:s.regionalDevelopment.projects.map(p=>p.id===d.nativeId?{...p,status:'cancelled'}:p)}};
        if(regionalDevelopmentEffects(candidate,'metropolis').water<.999)return fail('The independent replacement still leaves Leth short of water after this withdrawal. Repair or expand the surviving supply first.');
      }
      if(!independentExit(s,api).ok)return fail(independentExit(s,api).reason);
    }
    return {ok:true,duty:d};
  }
  if(action==='cooperation-defend') {
    if(programme.defense.length>=128)return fail('The bounded defense receipt record is full.');
    if(typeof api.nativeTargetVisible==='function'&&(!api.nativeTargetVisible(s,p.sourceId)||!api.nativeTargetVisible(s,p.targetId)))return fail('Obtain current reports of both ends of this defensive commitment.');
    if(!['defend','escort'].includes(p.kind))return fail('This compact can protect or escort, not annex or conquer.');
    if(!['metropolis','saltfront','granary','floodplain'].includes(p.targetId))return fail('The defensive footprint is limited to this bargain’s actual service route.');
    const q=humanCoalitionDispatchQuote(s,p,api);return {...q,costLabel:q.ok?`${q.cost} from the contributing owner, existing formations only; command stays with that owner.`:q.reason};
  }
  return fail('Choose a supported bargain decision.');
}
function appendDuty(s,p,key,nativeId) {
  const def=COOPERATION_DUTIES[key],d={id:`${p.id}-duty-${p.duties.length+1}`,key,actorId:def.actorId,siteId:def.siteId,nativeSystem:def.system,nativeId,acceptedAt:now(s),noticeAt:null,releasedAt:null,releaseKind:null,lastClock:0};
  d.lastClock=receiptClock(s,d);p.duties.push(d);p.simultaneousSeconds=0;return d;
}
export function cooperationProgrammesAction(s,action,p={},api={}) {
  const q=cooperationProgrammesActionQuote(s,action,p,api);if(!q||!q.ok)return q;
  const m=model(s);
  if(action==='cooperation-propose') {const id=`cooperation-${++m.serial}`;m.programmes.push({id,order:p.order,openedAt:now(s),status:'proposed',stage:'first-shore',simultaneousSeconds:0,lastTickAt:now(s),settledAt:null,duties:[],defense:[],breaches:[]});return {ok:true,id,message:'Both councils retain their own authority. The proposal spends nothing until a named duty is funded.'};}
  const programme=find(s,p.id);
  if(action==='cooperation-sequence'){programme.order=p.order;return {ok:true};}
  if(action==='cooperation-commit') {
    const def=COOPERATION_DUTIES[p.key];let receipt=q.existing,r={ok:true};
    if(!receipt) {
      if(def.system==='institutions')r=p.key==='concession'?institutionsAction(s,'institution-sponsor',{id:def.kind,siteId:def.siteId},api):institutionResidentProject(s,def.actorId,def.kind,def.siteId,api);
      else if(def.system==='regional-development')r=regionalDevelopmentAction(s,'regional-development-start',{id:def.kind,siteId:def.siteId},api);
      else r=humanAgendasAction(s,'life-human-contract-open',q.payload,api);
      if(!r?.ok)return r||fail('This commitment could not begin.');receipt=matching(s,p.key);
    }
    if(!receipt)throw new Error('A successful native cooperation action must produce its named receipt.');
    appendDuty(s,programme,p.key,receipt.id);programme.status='building';return {ok:true,nativeId:receipt.id,message:'The paid native duty is binding. Earlier commitments remain in force.'};
  }
  if(action==='cooperation-cooperate')return humanAgendasAction(s,'life-human-contract-cooperate',{id:q.duty.nativeId},api);
  if(action==='cooperation-notice'){q.duty.noticeAt??=now(s);return {ok:true,message:'Public notice is recorded. Services, inspections and costs continue until explicit withdrawal.'};}
  if(action==='cooperation-release'||action==='cooperation-abandon') {
    const d=q.duty,r=d.nativeSystem==='institutions'?institutionsAction(s,'institution-withdraw',{id:d.nativeId},api):d.nativeSystem==='regional-development'?regionalDevelopmentAction(s,'regional-development-cancel',{id:d.nativeId},api):humanAgendasAction(s,'life-human-contract-close',{id:d.nativeId},api);
    if(!r?.ok)return r;d.releasedAt=now(s);d.releaseKind=action==='cooperation-abandon'?'abandoned':'negotiated';programme.simultaneousSeconds=0;
    if(d.releaseKind==='abandoned')programme.breaches.push({dutyId:d.id,at:now(s),reason:'Explicit withdrawal without a verified survivable handover.'});return r;
  }
  if(action==='cooperation-defend'){const r=dispatchHumanCoalition(s,p,api);if(r.ok)programme.defense.push({nativeSystem:r.nativeSystem,nativeId:r.id,actorId:p.actorId,siteId:p.targetId,acceptedAt:now(s)});return r;}
  return fail('Unsupported decision.');
}
export function cooperationNativeActionReason(s,action,p={}) {
  const ecology=bound(s,'ecology');
  if(ecology&&['granary','floodplain'].includes(p.siteId||p.targetId||s.selectedSite)&&(['mobility-strip','dominion-consume','life-hunger-swarm-convert','life-hunger-swarm-harvest','life-hunger-swarm-breach'].includes(action)||['life-planet-policy','life-planet-domain-policy'].includes(action)&&p.policy==='strip'))return 'The accepted source-watershed restoration forbids destructive extraction on this corridor. Explicitly renegotiate or abandon that duty before changing its purpose.';
  const system={'institution-withdraw':'institutions','regional-development-cancel':'regional-development','life-human-contract-close':'human-agendas'}[action];if(!system)return '';
  const d=rows(s.cooperationProgrammes?.programmes).flatMap(p=>p.duties).find(d=>d.releasedAt===null&&d.nativeSystem===system&&d.nativeId===p.id);
  return d?'This asset has an accepted two-shore duty. Give notice and settle it in the bargain, or explicitly abandon that duty there.':'';
}
function assessment(s,p,api={}) {
  const duties=p.duties.filter(d=>d.releasedAt===null),has=key=>duties.some(d=>d.key===key),problems=duties.map(d=>({d,reason:dutyReason(s,d,api)}));
  const network=has('grid')&&(has('water')||has('catchments'))&&(has('industry')||has('concession'));
  const reason=problems.find(x=>x.reason)?.reason||(!network?'Fund the other shore and explicitly choose independent industry or the exclusive concession.':'');
  const independent=!reason&&has('catchments')&&has('industry')&&has('refuge')&&has('cityInspection')&&has('industryInspection')&&independentExit(s,api).ok;
  return {duties,problems,network,independent,reason,ready:network&&!reason};
}
export function cooperationProgrammesTick(s,_f={},dt=0,api={}) {
  if(!s.cooperationProgrammes||s.ending||!Number.isFinite(dt)||dt<=0)return;
  for(const p of s.cooperationProgrammes.programmes) {
    const elapsed=Math.max(0,Math.min(dt,now(s)-p.lastTickAt));p.lastTickAt=now(s);if(!elapsed)continue;
    const a=assessment(s,p,api);let witnessed=elapsed;
    for(const d of a.duties){const clock=receiptClock(s,d);witnessed=Math.min(witnessed,Math.max(0,clock-d.lastClock));d.lastClock=clock;
      const receipt=native(s,d);if(receipt&&!live(receipt)&&!p.breaches.some(b=>b.dutyId===d.id))p.breaches.push({dutyId:d.id,at:now(s),reason:'An accepted native duty ended before an agreed handover.'});}
    p.simultaneousSeconds=a.ready?Math.min(COOPERATION_TERMS.continuity,p.simultaneousSeconds+witnessed):0;
    p.stage=!a.network?'linked-services':!a.independent?'negotiable-dependence':'independent-continuity';
    p.status=!p.duties.length?'proposed':a.reason?'interrupted':p.simultaneousSeconds>=COOPERATION_TERMS.continuity?(a.independent?'independent-settlement':'contract-network'):'demonstrating';
    if(p.simultaneousSeconds>=COOPERATION_TERMS.continuity)p.settledAt??=now(s);
  }
}
function actionRow(s,action,payload,label,api){const q=cooperationProgrammesActionQuote(s,action,payload,api);return {action,payload,label,ok:!!q?.ok,reason:q?.reason||q?.message||'',costLabel:q?.costLabel||''};}
export function cooperationProgrammesView(s,api={}) {
  const visible=(s.campaign?.act||1)>=3&&at(s,'metropolis')?.discovered&&at(s,'saltfront')?.discovered;
  const current=id=>at(s,id)?.discovered&&(typeof api.nativeTargetVisible!=='function'||api.nativeTargetVisible(s,id));
  if(!visible||!current('metropolis')||!current('saltfront'))return {visible:!!visible,summary:'Obtain current reports from both shores before reviewing their present services.',programmes:[],actions:[]};
  const programmes=rows(s.cooperationProgrammes?.programmes).map(p=>{const a=assessment(s,p,api);const actions=[];
    const observed=p.duties.every(d=>d.releasedAt!==null||current(d.siteId));
    for(const [key,def] of Object.entries(COOPERATION_DUTIES))if(!bound(s,key)&&current(def.siteId))actions.push(actionRow(s,'cooperation-commit',{id:p.id,key},def.label,api));
    for(const d of a.duties.filter(d=>current(d.siteId))){if(d.nativeSystem==='human-agendas'&&native(s,d)?.status!=='cooperating')actions.push(actionRow(s,'cooperation-cooperate',{id:p.id,key:d.key},'Accept the inspected local cooperation',api));
      if(d.nativeSystem==='regional-development'||d.nativeSystem==='human-agendas'||native(s,d)?.joint){actions.push(actionRow(s,d.noticeAt===null?'cooperation-notice':'cooperation-release',{id:p.id,dutyId:d.id},d.noticeAt===null?'Give withdrawal notice':'Withdraw after a survivable handover',api));actions.push(actionRow(s,'cooperation-abandon',{id:p.id,dutyId:d.id},'Abandon this promise without a safe handover',api));}}
    for(const c of rows(s.humanCoalitions?.coalitions).filter(c=>c.status==='active'&&current(c.siteId)&&c.scopeSiteIds.every(current)))for(const targetId of ['metropolis','saltfront','granary','floodplain'].filter(current))for(const actorId of c.members) {
      const source=rows(s.sites).find(t=>t.owner===actorId&&!t.owned&&c.scopeSiteIds.includes(t.id)&&current(t.id));
      if(!source||!c.scopeSiteIds.includes(targetId))continue;
      const payload={id:p.id,coalitionId:c.id,actorId,receivingActorId:at(s,targetId).owner,sourceId:source.id,targetId,kind:'defend',amount:40};
      actions.push(actionRow(s,'cooperation-defend',payload,`Offer a narrow paid defense of ${at(s,targetId).name}`,api));
    }
    return {id:p.id,name:'Leth and Saltfront: the two-shore bargain',status:observed?p.status:'report-needed',stage:observed?p.stage:'report-needed',reason:observed?a.reason:'Some accepted service duties need a current report.',simultaneousSeconds:observed?p.simultaneousSeconds:0,requiredSeconds:COOPERATION_TERMS.continuity,settledAt:observed?p.settledAt:null,independentExit:current('granary')?independentExit(s,api):{ok:false,capacity:0,reason:'Obtain a current report of the receiving Granary before claiming usable exit capacity.'},authority:'Civic owners keep their governments, residents, infrastructure and military command. Trading dependence is not annexation.',outcome:!observed?'The current network outcome is not confirmed.':a.independent?'Independent alternatives, inspection and a real neighboring refuge are maintained.':'A solvent contract network can remain independent while trading. Exclusive production is not a promise of a surviving alternative.',duties:p.duties.map(d=>({id:d.id,key:d.key,nativeSystem:d.nativeSystem,nativeId:d.nativeId,acceptedAt:d.acceptedAt,noticeAt:d.noticeAt,releasedAt:d.releasedAt,releaseKind:d.releaseKind,label:COOPERATION_DUTIES[d.key].label,status:d.releasedAt!==null?d.releaseKind:current(d.siteId)?native(s,d)?.status||'missing':'unknown',reason:d.releasedAt!==null?'The historical obligation remains recorded.':current(d.siteId)?dutyReason(s,d,api):'Current operation is unconfirmed.'})),defense:p.defense.map(d=>({...d,status:current(d.siteId)?native(s,d)?.status||'missing':'unknown',scope:at(s,d.siteId)?.name||d.siteId})),breaches:structuredClone(p.breaches),actions};});
  const actions=programmes.length?[]:['water-first','grid-first'].map(order=>actionRow(s,'cooperation-propose',{order},order==='water-first'?'Propose waterworks first':'Propose independent grid first',api));
  return {visible:!!visible,summary:'Separate owners, finite paid work, and services that must operate together. Accepted duties survive new deals.',programmes,actions};
}
export function restoreCooperationProgrammes(raw,s) {
  if(raw===undefined)return createCooperationProgrammes();
  const bad=()=>{throw new Error('Invalid two-shore cooperation commitments.');};
  if(!raw||typeof raw!=='object'||raw.version!==1||!Number.isSafeInteger(raw.serial)||raw.serial<0||!Array.isArray(raw.programmes)||raw.programmes.length>COOPERATION_TERMS.maxProgrammes)bad();
  const ids=new Set(),nativeIds=new Set();
  const shape=(o,keys)=>{if(!o||typeof o!=='object'||Array.isArray(o)||Object.keys(o).some(k=>!keys.includes(k))||keys.some(k=>!Object.hasOwn(o,k)))bad();};
  shape(raw,['version','serial','programmes']);
  for(const p of raw.programmes){shape(p,['id','order','openedAt','status','stage','simultaneousSeconds','lastTickAt','settledAt','duties','defense','breaches']);if(!['proposed','building','interrupted','demonstrating','independent-settlement','contract-network','closed'].includes(p.status)||!['first-shore','linked-services','negotiable-dependence','independent-continuity'].includes(p.stage)||!Number.isFinite(p.openedAt)||p.openedAt<0||p.openedAt>now(s)||p.settledAt!==null&&(!Number.isFinite(p.settledAt)||p.settledAt<p.openedAt||p.settledAt>now(s)))bad();if(!/^cooperation-[1-9]\d*$/.test(p.id)||+p.id.slice(12)>raw.serial||ids.has(p.id)||!['water-first','grid-first'].includes(p.order)||!Array.isArray(p.duties)||p.duties.length>128||!Array.isArray(p.defense)||p.defense.length>128||!Array.isArray(p.breaches)||p.breaches.length>128||!Number.isFinite(p.simultaneousSeconds)||p.simultaneousSeconds<0||p.simultaneousSeconds>120||!Number.isFinite(p.lastTickAt)||p.lastTickAt>now(s))bad();ids.add(p.id);
    for(const [i,d] of p.duties.entries()){shape(d,['id','key','actorId','siteId','nativeSystem','nativeId','acceptedAt','noticeAt','releasedAt','releaseKind','lastClock']);if((d.releasedAt===null)!==(d.releaseKind===null))bad();const def=COOPERATION_DUTIES[d.key];if(!def||d.id!==`${p.id}-duty-${i+1}`||d.siteId!==def.siteId||d.actorId!==def.actorId||d.nativeSystem!==def.system||typeof d.nativeId!=='string'||!Number.isFinite(d.acceptedAt)||d.acceptedAt>now(s)||!Number.isFinite(d.lastClock)||d.lastClock<0||!['negotiated','abandoned',null].includes(d.releaseKind))bad();
      for(const time of [d.noticeAt,d.releasedAt])if(time!==null&&(!Number.isFinite(time)||time<d.acceptedAt||time>now(s)))bad();
      const n=native(s,d);if(!n||n.siteId!==def.siteId||(n.actorId||n.partnerId)!==def.actorId||def.kind!=='safeguard'&&n.kind!==def.kind)bad();
      const id=`${d.nativeSystem}:${d.nativeId}`;if(nativeIds.has(id))bad();nativeIds.add(id);
    }
    for(const b of p.breaches){shape(b,['dutyId','at','reason']);if(!p.duties.some(d=>d.id===b.dutyId)||!Number.isFinite(b.at)||b.at>now(s)||typeof b.reason!=='string'||b.reason.length>1000)bad();}
    for(const d of p.defense){shape(d,['nativeSystem','nativeId','actorId','siteId','acceptedAt']);if(!Number.isFinite(d.acceptedAt)||d.acceptedAt>now(s))bad();const n=native(s,d);if(!n||n.actorId!==d.actorId||n.targetId!==d.siteId||!['defend','escort'].includes(n.kind))bad();}
  }
  return structuredClone(raw);
}

export function cooperationProgrammesEndingText(s,api={}) {
 return rows(s.cooperationProgrammes?.programmes).map(p=>{const a=assessment(s,p,api);return `The two-shore bargain has ${a.duties.length} continuing named duties. ${a.ready&&p.simultaneousSeconds>=120?(a.independent?'Both services operate alongside maintained independent alternatives, paid inspection and a usable refuge route.':'The services operate as a contract network; independent refusal safeguards remain incomplete.'):'Simultaneous continuing service has not been demonstrated or has been interrupted.'} ${p.breaches.length} broken promises remain recorded; no government or formation changes owner.`;}).join(' ');
}
