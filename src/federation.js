import {distributedBodyOperatingCount} from './distributed-body.js';
import { expeditionMindBusy } from './evolution-reservations.js';
import { peerAidFreight, peerAidTick, proposePeerAid, peerAidLostSite, peerAidView, restorePeerAid } from './federation-peer-aid.js';
import { federationVoyagesAction, federationVoyagesTick, federationVoyagesView, federationFleetAmbition, restoreFederationVoyages } from './federation-voyages.js';
export { federationPortConsent } from './federation-voyages.js';
import { territorialAccess, activeDaughters, daughterAt, agreementAccess, canTransit } from './governance.js';
import { anatomyView } from './anatomy.js';

// Cooperation is a commitment between actors, never a second global bank.
// Every paid share remains at a named physical node until a shared connection
// carries it onward. A daughter can withdraw assent without forfeiting title.
export const FEDERATION_PLANS = Object.freeze({
  aid: { name: 'Mutual aid shipment', player: 80, daughter: 0, civic: 0, duration: 0, energy: 0, description: 'Deliver 80 biomass over the named living route. The recipient owns only material actually delivered.' },
  trade: { name: 'Reciprocal supply route', player: 80, daughter: 80, civic: 0, duration: 90, energy: 2, description: 'Each participant pays for a local exchange station. Each supplies 2 local power and 2 transport while maintained. Every minute, up to 20 surplus biomass may go to a partner below its reserve target; both retain an 80-biomass survival floor.' },
  security: { requires:['defense'], localOrgans:['nursery'], name: 'A shared border watch', player: 80, daughter: 80, civic: 0, duration: 45, energy: 2, description: 'Each participant grows one actual 70-biomass warden and 10 carried provision at its own nursery. Both keep command and pay the ongoing local maintenance.' },
  expedition: { daughterRequires:['propagation'], name: 'A jointly funded new root', player: 100, daughter: 100, civic: 0, duration: 100, energy: 2, description: 'Carry your share to her staging body. Together fund a neighboring heart (100), feeder (18), collector (28) and opening reserve (54). The new body belongs to her.' },
  hybrid: { name: 'A three-party civic service grid', player: 80, daughter: 80, civic: 80, duration: 120, energy: 2, description: 'A civic institution, daughter and parent each fund 80 biomass. The local grid supplies 6 power and restores 0.2 feedstock/s, needs 1.5 power and paid upkeep, and retains all three property shares.' },
});
const at = (s,id) => s.sites.find(x => x.id === id);
const mind = (s,id) => s.campaign.daughters.find(x => x.id === id);
const liveMind = d => d && ['entrusted','independent'].includes(d.status || 'entrusted');
const held = (s,id,actor) => !!at(s,id)?.owned && (daughterAt(s,id)?.id || 'player') === actor;
const live = r => ['offered','funding','building','active','returning'].includes(r.status);
const unfinished = r => ['funding','building','returning'].includes(r.status);
const records = s => s.federation?.records || [];
const sum = xs => xs.reduce((n,x) => n + x, 0);
const good = (message = '') => ({ ok:true, message });
const bad = message => ({ ok:false, message });
const epsilon = 1e-7;
const floor = site => Math.max(80, site?.reserve || 0);
const label = (s,id) => id === 'player' ? s.name : mind(s,id)?.name || id;
const note = (s,api,message,tone='story') => api.note?.(s,message,tone);
export const createFederation = () => ({ version:1, serial:0, clock:0, plans:{}, records:[], voyages:[], peerAid:[] });
export const federationMindBusy = (s,id) => records(s).some(r => r.daughterId === id && ['funding','building'].includes(r.status) && !(r.kind==='aid'&&r.direction==='out')) || (s.federation?.peerAid||[]).some(r=>r.donorId===id&&r.status==='moving') || (s.federation?.voyages||[]).some(r=>r.daughterId===id&&['sailing','landing','returning'].includes(r.status));
export const federationSiteBusy = (s,id) => records(s).some(r => unfinished(r) && [r.sourceId,r.siteId,r.targetId].includes(id));
const participants = r => ['player',r.daughterId];
function physicalNode(s,id,r) {
  const site=at(s,id), d=daughterAt(s,site);
  return !!site?.owned && site.health > 0 && site.act !== 5 && (participants(r).includes(d?.id || 'player') || canTransit(s,site))
    && (!site.owner || !s.campaign.factions[site.owner] || !!territorialAccess(s,site)) && site.administration !== 'rule';
}
export function federationRoute(s,from,to,r) {
  if (!physicalNode(s,from,r) || !physicalNode(s,to,r)) return null;
  const queue=[[from]], seen=new Set([from]);
  while(queue.length) {
    const path=queue.shift(), tail=at(s,path.at(-1)); if(tail.id===to)return path;
    for(const id of tail.neighbors) if(!seen.has(id)&&at(s,id)?.neighbors.includes(tail.id)&&physicalNode(s,id,r)) { seen.add(id); queue.push([...path,id]); }
  }
  return null;
}
function rightsReason(s,r) {
  const d=mind(s,r.daughterId), site=at(s,r.siteId);
  if(!liveMind(d) || !held(s,r.siteId,r.daughterId)) return 'Her participating body no longer has independent decision authority.';
  if(!held(s,r.sourceId,'player'))return 'The named parent reserve is no longer under your command.';
  if(d.loyalty<60 || d.grievance>35)return `${d.name} withholds assent until loyalty reaches 60 and grievance is at most 35.`;
  if(!(r.kind==='aid'&&r.direction==='out')&&d.holdings.some(id=>at(s,id)?.owned&&(at(s,id).health<.65||at(s,id).brownout>30)))return `${d.name} refuses another burden while one of her own bodies is below 65% health or in sustained power failure.`;
  if(r.kind==='hybrid') {
    const civic=s.campaign.factions[r.civicId];
    if(site.owner!==r.civicId || !civic || site.population<=0 || site.industry<=0 || site.administration==='rule')return 'The grid requires its actual inhabited civic owner and local industry; daughter assent cannot replace civic ownership.';
    if(!territorialAccess(s,site)||civic.relation<20)return 'The civic assembly withholds consent without active access terms and 20 relation.';
  }
  return '';
}
function expectedShares(r) {
  const def=FEDERATION_PLANS[r.kind];
  if(r.kind==='aid')return [{actorId:r.direction==='in'?r.daughterId:'player',sourceId:r.direction==='in'?r.siteId:r.sourceId,targetId:r.direction==='in'?r.sourceId:r.siteId,amount:r.parentId?20:80}];
  const together=['expedition','hybrid'].includes(r.kind);
  return [{actorId:'player',sourceId:r.sourceId,targetId:together?r.siteId:r.sourceId,amount:def.player},{actorId:r.daughterId,sourceId:r.siteId,targetId:r.siteId,amount:def.daughter},...(def.civic?[{actorId:r.civicId,sourceId:r.siteId,targetId:r.siteId,amount:def.civic}]:[])];
}
function bank(s,share) { return s.campaign.factions[share.actorId] || at(s,share.sourceId); }
/** The same owner-specific banks and reserve floors authorize payment and
 * explain it. No planner may substitute a body-wide aggregate balance. */
export function federationContributionQuote(s,r){return expectedShares(r).map(share=>{const reserve=s.campaign.factions[share.actorId]?40:floor(at(s,share.sourceId)),available=bank(s,share)?.biomass||0;return {...share,reserve,available,met:available+epsilon>=share.amount+reserve,sourceName:s.campaign.factions[share.actorId]?`${s.campaign.factions[share.actorId].name||share.actorId} treasury`:at(s,share.sourceId)?.name,bankKind:s.campaign.factions[share.actorId]?'treasury':'site'};});}
export function federationPlanningQuote(s,r){
  const def=FEDERATION_PLANS[r.kind],d=mind(s,r.daughterId),requirements=[],add=(id,category,label,met,extra={})=>requirements.push({id,category,label,met:!!met,...extra});
  if(!def)return {shares:[],requirements,acceptReason:'Choose a concrete federation undertaking.'};
  add('act','Access','The living world (Act 4)',s.campaign.act>=4);
  for(const [id,reason]of [['rights',rightsReason(s,r)],['target',targetReason(s,r)]])add(id,'Commitment',reason||(id==='rights'?'Each participant retains command and assents to these terms':'The named site and destination support this undertaking'),!reason);
  const route=federationRoute(s,r.sourceId,r.siteId,r);add('route','Access',route?`Located route: ${route.map(id=>at(s,id).name).join(' → ')}`:'A living reciprocal route between the named reserves with consent at every node',!!route,{siteId:r.siteId});
  for(const [actorId,siteId,knowledge,ids]of [['player',r.sourceId,s.discoveries,def.requires||[]],[r.daughterId,r.siteId,d?.discoveries||[],[...(def.requires||[]),...(def.daughterRequires||[])]]])for(const id of ids)add(`knowledge:${actorId}:${id}`,'Knowledge',`${label(s,actorId)} knows ${id}`,knowledge.includes(id),{actorId,siteId,dependencyId:id});
  for(const id of def.localOrgans||[])for(const [actorId,siteId]of [['player',r.sourceId],[r.daughterId,r.siteId]])add(`anatomy:${actorId}:${id}`,'Installed anatomy',`${label(s,actorId)} maintains ${id} at ${at(s,siteId)?.name}`,distributedBodyOperatingCount(s,siteId,id)>0,{actorId,siteId,dependencyId:id});
  const shares=federationContributionQuote(s,r);for(const share of shares)add(`material:${share.actorId}`,'Material',`${label(s,share.actorId)}: ${share.amount} biomass from ${share.sourceName}; keep ${share.reserve} protected (${Math.floor(share.available)} present)`,share.met,{actorId:share.actorId,siteId:share.sourceId});
  add('other-work','Work','The daughter can accept without abandoning another funded undertaking',!federationMindBusy(s,r.daughterId)||r.status!=='offered');
  return {shares,requirements,duration:def.duration,workEnergy:def.energy,energy:['trade','security'].includes(r.kind)?def.energy:0,attention:['trade','security'].includes(r.kind)?1:0,acceptReason:federationReason(s,r,{funding:true}),workSites:r.kind==='aid'?[]:['trade','security'].includes(r.kind)?[r.sourceId,r.siteId]:[r.siteId]};
}
function charged(s,actor,amount) {
  if(actor==='player')s.stats.spent+=amount;
  else if(mind(s,actor))mind(s,actor).spent+=amount;
  else s.campaign.factions[actor].spent+=amount;
}
function refunded(s,actor,amount) {
  if(actor==='player')s.stats.recovered+=amount;
  else if(mind(s,actor))mind(s,actor).spent=Math.max(0,mind(s,actor).spent-amount);
  else s.campaign.factions[actor].spent=Math.max(0,s.campaign.factions[actor].spent-amount);
}
function room(s,siteId,space=2,support=1) {
  const body=anatomyView(s,at(s,siteId));
  return body.space.used+space<=body.space.capacity && body.support.used+support<=body.support.capacity;
}
function targetReason(s,r) {
  const site=at(s,r.siteId),source=at(s,r.sourceId),d=mind(s,r.daughterId),def=FEDERATION_PLANS[r.kind];
  if(!def)return 'Choose a concrete federation undertaking.';
  if(!site?.discovered || !source?.discovered || site.act===5 || source.act===5)return 'Ground cooperation needs discovered terrestrial bodies; ships retain separate command.';
  if(r.kind==='security' && (def.localOrgans.some(id=>!distributedBodyOperatingCount(s,site,id)||!distributedBodyOperatingCount(s,source,id)) || def.requires.some(id=>!s.discoveries.includes(id)||!d.discoveries.includes(id))))return 'Both participants need their own paid nursery and defense knowledge for their own wardens.';
  if(r.kind==='expedition') {
    const target=at(s,r.targetId);
    if(def.daughterRequires.some(id=>!d.discoveries.includes(id)))return 'She must discover her own propagation pattern before proposing a new root.';
    if(!target?.discovered||target.act===5||(target.act||1)>s.campaign.act||target.owned||target.owner||target.population||target.industry||target.lineage||!site.neighbors.includes(target.id)||!target.neighbors.includes(site.id))return 'Choose known, neighboring, unclaimed ground without inhabitants, another owner or a lineage body.';
    if(s.projects.some(p=>p.target===target.id)||s.campaign.daughters.some(x=>x.project?.kind==='expand'&&x.project.target===target.id)||records(s).some(x=>x.id!==r.id&&x.kind==='expedition'&&unfinished(x)&&x.targetId===target.id))return 'Another funded commitment already reserves this destination.';
  }
  if(['trade','hybrid'].includes(r.kind)) {
    const sites=r.kind==='trade'?[r.sourceId,r.siteId]:[r.siteId];
    // The active record is already included in anatomy reservations.
    if(sites.some(id=>!room(s,id,unfinished(r)||r.status==='active'?0:2,unfinished(r)||r.status==='active'?0:1)))return 'Each exchange/grid footprint needs two free body spaces and one support.';
    if(records(s).some(x=>x.id!==r.id&&x.kind===r.kind&&live(x)&&x.sourceId===r.sourceId&&x.siteId===r.siteId))return 'These partners already have that exchange or grid commitment.';
  }
  return '';
}
export function federationReason(s,r,{funding=false}={}) {
  if(s.ending)return 'This life has ended.';
  if(s.campaign.act<4)return 'Federation undertakings open with the living world.';
  const reason=rightsReason(s,r)||targetReason(s,r); if(reason)return reason;
  if(!federationRoute(s,r.sourceId,r.siteId,r))return 'Maintain a living, reciprocal terrestrial route between the named reserves, with consent at every node.';
  if(funding) {
    if(expeditionMindBusy(s,r.daughterId))return 'She is witnessing an expedition. Let the visiting body return before asking for another commitment.';
    if(!(r.kind==='aid'&&r.direction==='out')&&mind(s,r.daughterId).holdings.some(id=>at(s,id)?.owned&&at(s,id).biomass<floor(at(s,id))))return 'She preserves her contribution while another of her own bodies lacks its survival reserve.';
    if(r.kind!=='aid'&&(mind(s,r.daughterId)?.project||(s.fleet?.jobs||[]).some(j=>j.actorId===r.daughterId)))return 'She will finish her own already-paid anatomy, research or fleet construction before funding another shared build.';
    if(!(r.kind==='aid'&&r.direction==='out')&&federationMindBusy(s,r.daughterId))return 'She asks to finish or return her already-funded federation undertaking first.';
    for(const share of expectedShares(r)) {
      const b=bank(s,share),reserve=s.campaign.factions[share.actorId]?40:floor(at(s,share.sourceId));
      if((b?.biomass||0)+epsilon<share.amount+reserve)return `${label(s,share.actorId)} needs ${share.amount} biomass at ${at(s,share.sourceId).name}, keeping ${reserve} for its own survival and other promises.`;
    }
  }
  return '';
}
function offer(s,p,api={},automatic=false) {
  const def=FEDERATION_PLANS[p.kind]; if(!def)return bad('Unknown federation proposal.');
  const draft={id:'preview',kind:p.kind,daughterId:p.daughterId,sourceId:p.sourceId,siteId:p.siteId,targetId:p.targetId||null,civicId:p.kind==='hybrid'?at(s,p.siteId)?.owner||null:null,direction:p.direction==='in'?'in':'out',parentId:p.parentId||null,status:'offered'};
  const reason=federationReason(s,draft); if(reason)return bad(reason);
  if(records(s).some(r=>r.status==='offered'&&r.daughterId===p.daughterId&&r.kind===p.kind&&r.direction===draft.direction&&r.parentId===draft.parentId))return bad('That named proposal is already awaiting your decision.');
  if(records(s).filter(live).length>=100)return bad('Settle existing proposals before adding another.');
  const r={...draft,id:`federation-${++s.federation.serial}`,createdAt:s.elapsed,acceptedAt:null,endedAt:null,consents:{player:false,daughter:true,civic:p.kind==='hybrid'},contributions:[],progress:0,duration:def.duration,capital:0,uptime:0,arrears:0,tradeClock:0,reason:'',groupIds:[],lostSiteIds:[]};
  s.federation.records.push(r);
  if(automatic)note(s,api,`${mind(s,r.daughterId).name} proposes ${def.name.toLowerCase()} at ${at(s,r.siteId).name}. Her reserves and decisions remain her own.`);
  return {...good('The exact contributions and local rights are ready for your decision.'),proposalId:r.id};
}
function accept(s,r,api={}) {
  if(!r||r.status!=='offered')return bad('Choose an offered undertaking. A paid commitment cannot be accepted twice.');
  const reason=federationReason(s,r,{funding:true}); if(reason)return bad(reason);
  const shares=expectedShares(r).map(c=>{const path=federationRoute(s,c.sourceId,c.targetId,r);return {...c,path,stock:path.map((_,i)=>i===0?c.amount:0),consumed:0,delivered:0,refunded:0,lost:0};});
  for(const c of shares){bank(s,c).biomass-=c.amount;charged(s,c.actorId,c.amount);}
  r.contributions=shares;r.status='funding';r.consents.player=true;r.acceptedAt=s.elapsed;r.reason='';
  note(s,api,`${FEDERATION_PLANS[r.kind].name}: each agreed share is paid into its own located commitment. Shared transport must deliver remote material before work begins.`);
  return good('Each participant paid its own share; none gave up command or property.');
}
function cancel(s,r,api={},withdrawal=false) {
  if(!r||!live(r))return bad('This undertaking has already ended.');
  if(r.status==='offered'){r.status='declined';r.endedAt=s.elapsed;r.reason='The proposal was declined without spending either participant’s reserves.';return good(r.reason);}
  if(r.status==='active'){r.status='ended';r.endedAt=s.elapsed;r.reason='Continuing service and exchange rights end. The paid local assets retain their ownership record.';for(const child of records(s).filter(x=>x.parentId===r.id&&unfinished(x)))cancel(s,child,api);return good(r.reason);}
  if(r.status==='returning')return bad('The unused contributions are already returning along their physical routes.');
  const fraction=r.duration?r.progress/r.duration:0;
  for(const c of r.contributions)for(let i=0;i<c.stock.length;i++){const spent=c.stock[i]*fraction;c.stock[i]-=spent;c.consumed+=spent;}
  r.status='returning';r.reason=withdrawal?'A participant withdrew assent. Unspent material returns only along surviving, consenting connections.':'Returning unspent material along the same real route. Already completed work remains spent.';
  note(s,api,r.reason,withdrawal?'warning':'normal');return good(r.reason);
}
export function federationAction(s,action,p={},api={}) {
  if(!action.startsWith('federation-'))return null;
  s.federation||=createFederation();
  const voyageResult=federationVoyagesAction(s,action,p,api);if(voyageResult)return voyageResult;
  if(p.actorId && p.actorId!=='player')return bad('You cannot impersonate a daughter or give orders to her ships.');
  if(action==='federation-propose')return offer(s,p,api);
  const r=records(s).find(r=>r.id===p.id);
  if(action==='federation-accept')return accept(s,r,api);
  if(action==='federation-decline'||action==='federation-cancel')return cancel(s,r,api);
  return bad('Unknown federation action.');
}
export function federationWork(s) {
  return records(s).filter(r=>r.status==='building').flatMap(r=>(['trade','security'].includes(r.kind)?[r.sourceId,r.siteId]:[r.siteId]).map(siteId=>({id:`${r.id}:${siteId}`,recordId:r.id,siteId,actorId:siteId===r.sourceId?'player':r.daughterId,energy:FEDERATION_PLANS[r.kind].energy,attention:siteId===r.sourceId?1:0,ownerAttention:1})));
}
export function federationWorkReason(s,j) {
  const r=records(s).find(x=>x.id===j.recordId);if(!r)return 'This commitment no longer exists.';
  if(j.actorId!=='player'){const d=mind(s,r.daughterId),available=1+(d?.holdings||[]).reduce((n,id)=>n+2*distributedBodyOperatingCount(s,id,'cortex')+4*distributedBodyOperatingCount(s,id,'deepcortex'),0)-(d?.project?2:0)-2*(s.fleet?.jobs||[]).filter(x=>x.actorId===r.daughterId).length;if(available<j.ownerAttention)return 'Her own attention is committed to an earlier paid undertaking.';}
  return federationReason(s,r);
}
/** Consume exactly the same edge budgets as ordinary transfers. Packets at
 * intermediate nodes cannot cross a second edge until a later simulation step. */
export function federationFreight(s,budgets,capacity,siteRates,dt=.25) {
  const moves=[];
  for(const r of records(s).filter(unfinished)) {
    if(r.status!=='returning'&&rightsReason(s,r))continue;
    for(const [shareIndex,c] of r.contributions.entries())for(let i=0;i<c.path.length;i++) {
      const next=r.status==='returning'?i-1:i+1;if(next<0||next>=c.path.length||c.stock[i]<=epsilon)continue;
      const from=at(s,c.path[i]),to=at(s,c.path[next]);
      if(!physicalNode(s,from.id,r)||!physicalNode(s,to.id,r)||!from.neighbors.includes(to.id)||!to.neighbors.includes(from.id))continue;
      if((siteRates[from.id]?.maintenanceFactor||0)<.75||(siteRates[to.id]?.maintenanceFactor||0)<.75)continue;
      const edge=[from.id,to.id].sort().join(':');if(!budgets.has(edge))budgets.set(edge,capacity(from,to));
      const amount=Math.min(c.stock[i],Math.max(0,budgets.get(edge))*dt,2*dt);
      if(amount>epsilon){budgets.set(edge,Math.max(0,budgets.get(edge)-amount/dt));moves.push({id:r.id,shareIndex,from:i,to:next,amount});}
    }
  }
  return [...moves,...peerAidFreight(s,budgets,capacity,siteRates,dt)];
}
function consumeShares(r) {for(const c of r.contributions){c.consumed+=sum(c.stock);c.stock.fill(0);}}
function complete(s,r,api) {
  if(r.kind==='aid') {
    const c=r.contributions[0],amount=sum(c.stock),recipient=at(s,c.targetId),owner=daughterAt(s,recipient);
    recipient.biomass+=amount;c.delivered+=amount;c.stock.fill(0);if(owner){owner.earned+=amount;}
    if(c.actorId!=='player')mind(s,c.actorId).contributed+=amount;
    r.status='completed';r.endedAt=s.elapsed;
    note(s,api,`${FEDERATION_PLANS[r.kind].name}: ${amount.toFixed(0)} biomass physically reaches ${recipient.name}.`,'normal');return;
  }
  if(r.kind==='security') {
    for(const c of r.contributions){const group=api.addGroup(s,{actorId:c.actorId,formId:'warden',capital:[70],biomass:10,siteId:c.sourceId});r.groupIds.push(group.id);}
  }
  if(r.kind==='expedition') {
    const target=at(s,r.targetId),d=mind(s,r.daughterId);target.owned=true;target.discovered=true;target.health=1;target.brownout=0;target.ruined=false;
    for(const [id,cost] of [['heart',100],['feeder',18],['collector',28]]){target.organs[id]++;target.organCosts[id].push(cost);}
    target.biomass+=54;d.earned+=54;d.holdings.push(target.id);d.decisions++;
    const compact=s.governance.agreements.find(a=>a.kind==='daughter-compact'&&a.status==='active'&&a.participants.includes(d.id));if(compact&&!compact.siteIds.includes(target.id))compact.siteIds.push(target.id);
    d.history.push({time:s.elapsed,text:`Our jointly paid expedition grows ${target.name}. I retain its body, reserve and decisions.`});if(d.history.length>40)d.history.shift();
  }
    consumeShares(r);r.capital=sum(r.contributions.map(c=>c.amount));r.status=['trade','hybrid'].includes(r.kind)?'active':'completed';r.endedAt=r.status==='completed'?s.elapsed:null;
  note(s,api,`${FEDERATION_PLANS[r.kind].name} completes. ${r.kind==='expedition'?`${mind(s,r.daughterId).name} now holds the paid body at ${at(s,r.targetId).name}.`:'The participants retain their own anatomy, paid property shares and command.'}`);
}
export function federationEffects(s,site) {
  const id=typeof site==='string'?site:site.id,e={supply:0,energy:0,regen:0,transport:0};
  for(const r of records(s))if(r.status==='active'&&r.arrears<30&&!rightsReason(s,r)) {
    if(r.kind==='hybrid'&&r.siteId===id){e.supply+=6;e.energy+=1.5;e.regen+=.2;}
    if(r.kind==='trade'&&[r.sourceId,r.siteId].includes(id)){e.supply+=2;e.energy+=.5;e.transport+=2;}
  }
  return e;
}
function returnMaterial(s,r) {
  for(const c of r.contributions) {
    const successor=mind(s,c.actorId)?.status==='integrated'&&mind(s,c.actorId).holdings.includes(c.sourceId)&&held(s,c.sourceId,'player');
    if(c.stock[0]>epsilon&&(s.campaign.factions[c.actorId]?at(s,c.sourceId)?.owner===c.actorId:held(s,c.sourceId,c.actorId)||successor)) {
      const n=c.stock[0];bank(s,c).biomass+=n;c.refunded+=n;c.stock[0]=0;refunded(s,c.actorId,n);
    }
  }
  if(r.contributions.every(c=>sum(c.stock)<epsilon)){r.status=r.contributions.some(c=>c.lost>epsilon)?'lost':'cancelled';r.endedAt=s.elapsed;}
}
export function federationLostSite(s,siteId,api={}) {
  peerAidLostSite(s,siteId);
  for(const r of records(s).filter(r=>live(r)||r.status==='ended'||r.status==='lost')) {
    if(r.status==='offered'){if([r.sourceId,r.siteId,r.targetId].includes(siteId)){r.status='declined';r.endedAt=s.elapsed;}continue;}
    if(['active','ended','lost'].includes(r.status)&&[r.sourceId,r.siteId].includes(siteId)&&!r.lostSiteIds.includes(siteId)){
      const contributions=r.contributions.filter(c=>c.targetId===siteId),capital=sum(contributions.map(c=>c.consumed));
      if(capital){s.stats.lost+=capital;for(const c of contributions){if(mind(s,c.actorId))mind(s,c.actorId).lost+=c.consumed;else if(s.campaign.factions[c.actorId])s.campaign.factions[c.actorId].lost+=c.consumed;}r.lostSiteIds.push(siteId);}
      r.status='lost';r.endedAt=s.elapsed;r.reason='A paid local asset was destroyed with its supporting body. Surviving property stays at its recorded location.';continue;
    }
    for(const c of r.contributions) {const index=c.path.indexOf(siteId);if(index>=0){const n=c.stock[index];c.stock[index]=0;c.lost+=n;s.stats.lost+=n;if(mind(s,c.actorId))mind(s,c.actorId).lost+=n;}}
    if(unfinished(r)&&[r.sourceId,r.siteId,r.targetId].includes(siteId)&&r.status!=='returning')cancel(s,r,api,true);
  }
}
function activeUpkeep(s,r,f,dt) {
  const nodes=r.kind==='trade'?[r.sourceId,r.siteId]:[r.siteId],due=r.kind==='trade'?.02:.04,civic=r.kind==='hybrid'?s.campaign.factions[r.civicId]:null;
  const supplied=!rightsReason(s,r)&&nodes.every(id=>held(s,id,id===r.sourceId?'player':r.daughterId)&&(f.siteRates?.[id]?.service||0)>=.999&&at(s,id).biomass>=due*dt)&&(!civic||civic.biomass>=.02*dt);
  if(supplied){for(const id of nodes){at(s,id).biomass-=due*dt;charged(s,id===r.sourceId?'player':r.daughterId,due*dt);}if(civic){civic.biomass-=.02*dt;civic.spent+=.02*dt;}r.uptime+=dt;r.arrears=Math.max(0,r.arrears-dt);r.reason='';}
  else {r.arrears+=dt;r.reason=rightsReason(s,r)||'Local service or continuing upkeep is unfunded. Paid assets stay here; output pauses after 30 seconds.';}
  if(r.kind!=='trade'||!supplied)return;
  r.tradeClock+=dt;if(r.tradeClock<60)return;r.tradeClock=0;
  if(records(s).some(x=>x.parentId===r.id&&unfinished(x)))return;
  const player=at(s,r.sourceId),daughter=at(s,r.siteId);
  const direction=player.biomass<floor(player)+80&&daughter.biomass>floor(daughter)+120?'in':daughter.biomass<floor(daughter)+80&&player.biomass>floor(player)+120?'out':null;
  if(direction){const result=offer(s,{...r,parentId:r.id,kind:'aid',direction}, {},false);if(result.ok)accept(s,records(s).find(x=>x.id===result.proposalId),{});}
}
function planFor(s,d,f) {
  const sites=d.holdings.map(id=>at(s,id)).filter(x=>x?.owned),site=sites.slice().sort((a,b)=>b.biomass-a.biomass)[0];if(!site)return null;
  const source=s.sites.filter(x=>held(s,x.id,'player')&&federationRoute(s,x.id,site.id,{daughterId:d.id})).sort((a,b)=>b.biomass-a.biomass)[0];
  if(!source)return {goal:'connection',reason:'I need a consenting physical route before committing material with you.',siteId:site.id,sourceId:null,targetId:null};
  const target=sites.flatMap(x=>x.neighbors.map(id=>({from:x,to:at(s,id)}))).find(x=>x.to?.discovered&&x.to.act!==5&&(x.to.act||1)<=s.campaign.act&&!x.to.owned&&!x.to.owner&&!x.to.population&&!x.to.industry&&!x.to.lineage&&!s.projects.some(p=>p.target===x.to.id));
  const threatened=sites.some(x=>(s.forces?.operations||[]).some(o=>o.targetId===x.id&&!['player',d.id].includes(o.actorId)&&o.kind!=='defend'&&['moving','fighting','holding'].includes(o.status)));
  const weak=sites.some(x=>x.biomass<floor(x)+40||(f.siteRates?.[x.id]?.maintenanceFactor??1)<.75);
  if(weak){const needy=sites.slice().sort((a,b)=>(a.biomass-floor(a))-(b.biomass-floor(b)))[0];return {goal:'aid',direction:'out',reason:'My reserves or life support need a real supply delivery before I take on another burden.',siteId:needy.id,sourceId:source.id,targetId:null};}
  if(threatened||d.mandate==='shelter'&&!s.forces.groups.some(g=>g.actorId===d.id&&g.formId==='warden'))return {goal:'security',reason:'I want paid defenders at our own nurseries, without surrendering either command.',siteId:site.id,sourceId:source.id,targetId:null};
  if(d.discoveries.includes('propagation')&&target&&(d.mandate==='expand'||s.federation.plans[d.id]?.lastKind==='trade'))return {goal:'expedition',reason:'I want another viable neighboring body, with both shares transported to my staging root.',siteId:target.from.id,sourceId:source.id,targetId:target.to.id};
  if(site.biomass>floor(site)+160&&source.biomass<floor(source)+80)return {goal:'aid',direction:'in',reason:'I can spare a bounded shipment while protecting my own reserves.',siteId:site.id,sourceId:source.id,targetId:null};
  return {goal:'trade',reason:'I want a maintained reciprocal supply route, with local stations and a bounded surplus-sharing agreement.',siteId:site.id,sourceId:source.id,targetId:null};
}
export function federationTick(s,f,dt,api={}) {
  s.federation||=createFederation();if(s.ending)return;
  federationVoyagesTick(s,f,dt,api);peerAidTick(s,f,api);
  for(const m of f.federationFreight||[]) {
    const r=records(s).find(x=>x.id===m.id),c=r?.contributions[m.shareIndex];if(!c||!unfinished(r))continue;
    const n=Math.min(c.stock[m.from],m.amount);c.stock[m.from]-=n;c.stock[m.to]+=n;
  }
  for(const r of records(s)) {
    if(r.status==='active'){activeUpkeep(s,r,f,dt);continue;}
    if(r.status==='returning'){returnMaterial(s,r);continue;}
    if(!['funding','building'].includes(r.status))continue;
    const rights=rightsReason(s,r);if(rights){cancel(s,r,api,true);continue;}
    const reason=federationReason(s,r);r.reason=reason;if(reason)continue;
    if(r.status==='funding') {
      if(!r.contributions.every(c=>c.stock.at(-1)+epsilon>=c.amount)){r.reason='Paid contributions are moving hop by hop; waiting for the last shipment.';continue;}
      if(r.kind==='aid'){complete(s,r,api);continue;}r.status='building';
    }
    const jobs=federationWork(s).filter(j=>j.recordId===r.id),rate=Math.min(...jobs.map(j=>f.federationRates?.[j.id]?.rate||0));
    r.progress=Math.min(r.duration,r.progress+rate*dt);r.reason=jobs.map(j=>f.federationRates?.[j.id]?.reason).find(Boolean)||'';
    if(r.progress+epsilon>=r.duration)complete(s,r,api);
  }
  if(s.campaign.act<4)return;
  s.federation.clock+=dt;if(s.federation.clock<30)return;s.federation.clock=0;proposePeerAid(s,f,api);
  for(const d of activeDaughters(s).filter(x=>x.status==='independent')) {
    if(expeditionMindBusy(s,d.id))continue;
    const chosen=planFor(s,d,f);if(!chosen)continue;
    const plan=s.federation.plans[d.id]||{clock:0,goal:'',reason:'',lastKind:null,completed:0};
    plan.clock=Math.min(120,plan.clock+30);plan.goal=chosen.goal;plan.reason=chosen.reason;plan.completed=records(s).filter(r=>r.daughterId===d.id&&['completed','active'].includes(r.status)).length;s.federation.plans[d.id]=plan;
    const fleetOption=federationVoyagesView(s,api).options.find(x=>x.daughterId===d.id&&!x.reason);
    if(plan.clock>=90&&!federationMindBusy(s,d.id)&&fleetOption&&!s.federation.voyages.some(x=>x.daughterId===d.id&&['offered','sailing','landing','returning'].includes(x.status))){const result=federationVoyagesAction(s,'federation-voyage-propose',fleetOption,api);if(result.ok){plan.clock=0;plan.goal='fleet-expedition';plan.reason='I propose our two named vessels and paid landing. My ship, passengers and destination choice remain mine.';note(s,api,`${d.name} proposes a jointly supplied expedition to ${fleetOption.targetName}; her own ship will found the new body.`);continue;}}
    if(plan.clock>=90&&!federationMindBusy(s,d.id)){const ambition=federationFleetAmbition(s,d,f,api);if(ambition){plan.reason=ambition;plan.goal='fleet';}}
    if(plan.clock<90||!chosen.sourceId||records(s).some(r=>r.daughterId===d.id&&['offered','funding','building','returning'].includes(r.status)))continue;
    const result=offer(s,{...chosen,kind:chosen.goal,daughterId:d.id},api,true);
    if(result.ok){plan.clock=0;plan.lastKind=chosen.goal;}else plan.reason=`${chosen.reason} ${result.message}`;
  }
}
export function federationView(s,api={}) {
  const options=[];
  for(const d of activeDaughters(s)) {
    const site=at(s,d.holdings.includes(s.selectedSite)?s.selectedSite:d.siteId);
    if(!site)continue;
    const source=held(s,s.selectedSite,'player')?at(s,s.selectedSite):s.sites.filter(x=>held(s,x.id,'player')).sort((a,b)=>b.biomass-a.biomass)[0];if(!source)continue;
    for(const kind of Object.keys(FEDERATION_PLANS))for(const direction of kind==='aid'?['out','in']:['out']) {
      const targets=kind==='expedition'?site.neighbors.map(id=>at(s,id)).filter(x=>x?.discovered&&!x.owned&&!x.owner&&!x.population&&!x.industry&&x.act!==5):[null];
      for(const target of targets) {const r={id:'preview',kind,daughterId:d.id,sourceId:source.id,siteId:site.id,targetId:target?.id||null,civicId:kind==='hybrid'?site.owner:null,direction,status:'offered',parentId:null};options.push({...r,...FEDERATION_PLANS[kind],daughterName:d.name,sourceName:source.name,siteName:site.name,targetName:target?.name||null,disabledReason:federationReason(s,r),quote:federationPlanningQuote(s,r)});}
    }
  }
  return {peerAid:peerAidView(s),voyages:federationVoyagesView(s,api),plans:Object.entries(s.federation?.plans||{}).map(([daughterId,p])=>({...p,daughterId,name:mind(s,daughterId)?.name||daughterId})),options,records:records(s).map(r=>({...structuredClone(r),name:FEDERATION_PLANS[r.kind].name,daughterName:mind(s,r.daughterId)?.name,sourceName:at(s,r.sourceId)?.name,siteName:at(s,r.siteId)?.name,targetName:at(s,r.targetId)?.name,acceptReason:r.status==='offered'?federationReason(s,r,{funding:true}):'',quote:r.status==='offered'?federationPlanningQuote(s,r):null,shares:expectedShares(r),routes:r.contributions.map(c=>({...structuredClone(c),locations:c.path.map((id,i)=>({id,name:at(s,id).name,amount:c.stock[i]}))}))}))};
}

export function restoreFederation(raw,s,legacy=s.version<17) {
  if(raw===undefined){if(!legacy)throw new Error('Missing federation commitments.');return createFederation();}
  const fail=()=>{throw new Error('Invalid federation commitments.');};
  const shape=(x,keys)=>{if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).length!==keys.length||keys.some(k=>!Object.hasOwn(x,k)))fail();};
  const num=(x,max=1e12)=>{if(!Number.isFinite(x)||x<0||x>max)fail();};
  const text=x=>{if(typeof x!=='string'||x.length>2000)fail();};
  shape(raw,['version','serial','clock','plans','records','voyages','peerAid']);restorePeerAid(raw.peerAid,s,raw.serial);restoreFederationVoyages(raw.voyages,s,raw.serial,legacy);if(raw.version!==1||!Number.isSafeInteger(raw.serial)||raw.serial<0||raw.serial>1e9||!Array.isArray(raw.records)||raw.records.length>5000)fail();num(raw.clock,30);
  if(!raw.plans||typeof raw.plans!=='object'||Array.isArray(raw.plans))fail();
  for(const [id,p]of Object.entries(raw.plans)){if(!mind(s,id))fail();shape(p,['clock','goal','reason','lastKind','completed']);num(p.clock,120);num(p.completed,5000);text(p.goal);text(p.reason);if(p.lastKind!==null&&!FEDERATION_PLANS[p.lastKind])fail();}
  const ids=new Set();
  for(const r of raw.records) {
    shape(r,'id kind daughterId sourceId siteId targetId civicId direction parentId status createdAt acceptedAt endedAt consents contributions progress duration capital uptime arrears tradeClock reason groupIds lostSiteIds'.split(' '));
    if(!/^federation-[1-9]\d*$/.test(r.id)||Number(r.id.slice(11))>raw.serial||ids.has(r.id)||!FEDERATION_PLANS[r.kind]||!mind(s,r.daughterId)||!at(s,r.sourceId)||!at(s,r.siteId)||r.targetId!==null&&!at(s,r.targetId)||r.civicId!==null&&!s.campaign.factions[r.civicId]||!['in','out'].includes(r.direction)||!['offered','funding','building','active','returning','completed','cancelled','lost','declined','ended'].includes(r.status))fail();ids.add(r.id);
    if(r.kind==='expedition'?!r.targetId:r.targetId!==null)fail();if(r.kind==='hybrid'?!r.civicId:r.civicId!==null)fail();
    shape(r.consents,['player','daughter','civic']);for(const v of Object.values(r.consents))if(typeof v!=='boolean')fail();if(!r.consents.daughter||r.consents.civic!==(r.kind==='hybrid'))fail();
    for(const k of ['createdAt','progress','duration','capital','uptime','arrears','tradeClock'])num(r[k]);if(r.createdAt>s.elapsed||r.duration!==FEDERATION_PLANS[r.kind].duration||r.progress>r.duration||r.tradeClock>60)fail();
    for(const k of ['acceptedAt','endedAt'])if(r[k]!==null){num(r[k],s.elapsed);if(r[k]<r.createdAt)fail();}text(r.reason);
    if(!Array.isArray(r.lostSiteIds)||new Set(r.lostSiteIds).size!==r.lostSiteIds.length||r.lostSiteIds.some(id=>![r.sourceId,r.siteId].includes(id))||!['trade','hybrid'].includes(r.kind)&&r.lostSiteIds.length)fail();
    if(!Array.isArray(r.contributions)||!Array.isArray(r.groupIds)||r.groupIds.length>2||new Set(r.groupIds).size!==r.groupIds.length||r.groupIds.some(id=>typeof id!=='string'))fail();
    const paid=r.acceptedAt!==null;if(paid!==r.consents.player||paid&&['offered','declined'].includes(r.status)||!paid&&!['offered','declined'].includes(r.status))fail();
    if(live(r)&&r.endedAt!==null||!live(r)&&r.endedAt===null)fail();
    const expected=expectedShares(r);if(r.contributions.length!==(paid?expected.length:0))fail();
    for(const [i,c]of r.contributions.entries()) {
      shape(c,'actorId sourceId targetId amount path stock consumed delivered refunded lost'.split(' '));const e=expected[i];for(const k of Object.keys(e))if(c[k]!==e[k])fail();
      if(!Array.isArray(c.path)||!Array.isArray(c.stock)||c.path.length!==c.stock.length||!c.path.length||c.path.length>s.sites.length||new Set(c.path).size!==c.path.length||c.path[0]!==c.sourceId||c.path.at(-1)!==c.targetId)fail();
      for(const [j,id]of c.path.entries())if(!at(s,id)||at(s,id).act===5||j>0&&(!at(s,id).neighbors.includes(c.path[j-1])||!at(s,c.path[j-1]).neighbors.includes(id)))fail();
      for(const v of [...c.stock,c.amount,c.consumed,c.delivered,c.refunded,c.lost])num(v,c.amount);
      if(Math.abs(sum(c.stock)+c.consumed+c.delivered+c.refunded+c.lost-c.amount)>epsilon)fail();
      if(r.kind!=='aid'&&c.delivered>0||r.kind==='aid'&&c.consumed>0||['offered','funding','building'].includes(r.status)&&(c.consumed||c.delivered||c.refunded||c.lost))fail();
      if(['completed','active','ended'].includes(r.status)&&(sum(c.stock)>epsilon||c.refunded||c.lost||Math.abs((r.kind==='aid'?c.delivered:c.consumed)-c.amount)>epsilon))fail();
      if(['cancelled','lost'].includes(r.status)&&sum(c.stock)>epsilon)fail();
    }
    const capital=sum(expected.map(c=>c.amount));if(r.capital!==0&&r.capital!==capital||['active','ended'].includes(r.status)&&!['trade','hybrid'].includes(r.kind)||r.status==='completed'&&['trade','hybrid'].includes(r.kind)||['active','completed','ended'].includes(r.status)&&r.kind!=='aid'&&(r.capital!==capital||r.progress!==r.duration))fail();
    if(r.progress>0&&r.acceptedAt===null||r.acceptedAt!==null&&r.progress>s.elapsed-r.acceptedAt+epsilon)fail();
    if(r.parentId!==null){const parent=raw.records.find(x=>x.id===r.parentId);if(!parent||parent.kind!=='trade'||r.kind!=='aid'||parent.daughterId!==r.daughterId||parent.sourceId!==r.sourceId||parent.siteId!==r.siteId||parent.acceptedAt===null)fail();}
  }
  return structuredClone(raw);
}
