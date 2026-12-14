import { territorialAccess, activeDaughters, daughterAt, centralAuthorityReason, agreementAccess, landUseReason } from './governance.js';

import { HUNGER_STRATEGIES, HUNGER_GOVERNMENTS, HUNGER_FEEDING_CYCLE, HUNGER_PAIRINGS } from './hunger-sovereignty-content.js';
export { HUNGER_STRATEGIES, HUNGER_GOVERNMENTS, HUNGER_FEEDING_CYCLE, HUNGER_PAIRINGS } from './hunger-sovereignty-content.js';

const currentPairing=s=>state(s)?.strategy&&state(s)?.government?HUNGER_PAIRINGS[`${state(s).strategy}-${state(s).government}`]:null;
const pairingMode=s=>{const p=currentPairing(s),c=state(s)?.pairing;return p&&c?.id===p.id?p.choices.find(x=>x.id===c.choice):null;};
function pairingScope(s,p,t){
  return p.scope==='parent'||p.scope==='subjects'&&subjects(s).some(x=>x.id===t.id)||p.scope==='partners'&&partners(s).some(x=>x.id===t.id)||p.scope==='hosts'&&hosts(s).some(x=>x.id===t.id)||p.scope==='licensed-hosts'&&hosts(s).some(x=>x.id===t.id)&&partners(s).some(x=>x.id===t.id)||p.scope==='members'&&linkedToMember(s,t)||p.scope==='conversion'&&!landUseReason(s,t,'consume');
}

const MAX_HISTORY=80, MAX_SERIAL=1e9, EPS=1e-8;
const at=(s,id)=>s.sites.find(t=>t.id===(typeof id==='string'?id:id?.id));
const state=s=>s.hungerSovereignty;
const finite=(n,max=1e12)=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=max;
const occupation=(s,id)=>(s.forces?.occupations||[]).find(o=>o.actorId==='player'&&o.siteId===id);
const own=(s,t)=>!!t?.owned&&t.health>0&&t.owner!=='sibling'&&!centralAuthorityReason(s,t)&&(!s.campaign.factions[t.owner]||!!territorialAccess(s,t)||!!occupation(s,t.id)||t.administration==='rule');
const reserve=t=>Math.max(80,t?.reserve||0);
const table=kind=>kind==='strategy'?HUNGER_STRATEGIES:kind==='government'?HUNGER_GOVERNMENTS:null;
const selected=(st,kind)=>kind==='strategy'?st?.strategy:st?.government;
const activeAgreement=a=>a.status==='active';
const memberAgreements=(s,d)=>(s.governance?.agreements||[]).filter(a=>activeAgreement(a)&&a.kind==='daughter-compact'&&a.participants.includes(d.id));
const memberRecords=(s,d)=>(s.federation?.records||[]).filter(r=>r.daughterId===d.id&&['trade','security','hybrid'].includes(r.kind)&&['active','completed'].includes(r.status)&&r.consents?.player&&r.consents?.daughter&&r.arrears===0);
const members=s=>activeDaughters(s).filter(d=>d.status==='independent'&&(memberAgreements(s,d).length||memberRecords(s,d).length));
const subjects=s=>s.sites.filter(t=>own(s,t)&&t.population>0&&!!occupation(s,t.id));
const partners=s=>s.sites.filter(t=>t.owned&&t.population>0&&t.health>0&&s.campaign.factions[t.owner]&&territorialAccess(s,t)&&!occupation(s,t.id)&&t.administration!=='rule');
const hosts=s=>s.sites.filter(t=>own(s,t)&&t.population>0&&t.industry>0&&(occupation(s,t.id)||territorialAccess(s,t)&&(s.dominion?.regions[t.id]?.extraction||0)>0&&!s.dominion.regions[t.id].serviceBreached));
const ships=s=>(s.fleet?.vessels||[]).filter(v=>v.ownerId==='player'&&v.controllerId==='player'&&v.body?.built&&v.body.capital>0);
const memberAt=(s,t)=>members(s).find(d=>daughterAt(s,t)?.id===d.id);
function linkedToMember(s,t){
  return members(s).some(d=>memberAgreements(s,d).some(a=>(t.neighbors||[]).some(id=>d.holdings.includes(id))&&a.rights?.transit)||memberRecords(s,d).some(r=>r.sourceId===t.id));
}

export function createHungerSovereignty(){
  return {version:1,strategy:null,government:null,strategyOrigin:null,governmentOrigin:null,strategyAt:null,governmentAt:null,serial:0,pending:null,committed:0,refunded:0,pairing:null,pairingPaid:0,tributes:{},tributeSpent:0,tributeRecovered:0,parasiticTaken:{},history:[]};
}
function choiceReason(s,kind,id){
  if(kind==='strategy'){
    if(id==='parasitism'&&!hosts(s).length)return 'Establish a surviving productive host: actual occupation, or accepted civic extraction terms with continuing access.';
    if(id==='migratory'&&!ships(s).length)return 'Build or mobilize a real paid vessel under your own ownership and control before adopting a migratory metabolism.';
  }else{
    if(id==='unified'&&members(s).length)return 'Your Commonwealth members retain separate minds. Negotiate their actual integration or end their membership compacts before choosing Unified Mind.';
    if(id==='dominion'&&!subjects(s).length)return 'A Living Dominion needs a surviving inhabited region actually under your occupation; ruins are not subjects.';
    if(id==='partnership'&&!partners(s).length)return 'Negotiate an actual access agreement with a surviving inhabited civic institution first.';
    if(id==='commonwealth'&&!members(s).length)return 'An independent daughter must first accept a real compact or reciprocal undertaking. A government label cannot supply her consent.';
  }
  return '';
}
function commandReason(s,t,api={}){
  if(!t?.discovered||!own(s,t))return 'Choose a living, discovered paying body under your own lawful command.';
  return api.authorityReason?.(s,t)||'';
}
function pendingReason(s,p,api={}){
  return commandReason(s,at(s,p.sourceId),api)||choiceReason(s,p.kind,p.to);
}
// Selected waiting reads the same live owner gate; no second work allocation
// or energy demand is introduced for this service-funded transition.
export function hungerSovereigntyWorkReason(s,p,api={}){return pendingReason(s,p,api);}
function paidChoice(s,kind,id,p,api){
  const st=state(s)||createHungerSovereignty(),def=Object.hasOwn(table(kind)||{},id)?table(kind)[id]:null;
  if(!def)return 'Choose one of the known feeding strategies or governments.';
  if(s.ending)return 'This life has ended.';
  if(s.campaign.act<2)return 'Establish a second heart before choosing a continuing way of feeding or government.';
  if(st.pending)return 'Finish, cancel or abandon the funded transition before starting another.';
  if(selected(st,kind)===id)return 'This is already your current policy.';
  if(st.serial>=MAX_SERIAL)return 'The transition ledger has reached its supported capacity.';
  const source=at(s,p.sourceId||p.siteId||s.selectedSite),reason=commandReason(s,source,api)||choiceReason(s,kind,id);
  if(reason)return reason;
  if(source.biomass+EPS<reserve(source)+def.cost)return `Keep ${def.cost} biomass above this body’s protected reserve of ${reserve(source)} for the transition.`;
  return '';
}
const destructsLand=(action,p)=>((action==='planetary-scale-seed'||action==='planetary-scale-grow')&&p.destructiveExtraction===true)||['dominion-consume','mobility-strip'].includes(action)||(action==='event'&&p.id==='city_crisis'&&p.choice==='consume');
const assimilation=(action,p={})=>action==='civilization-occupy'||(action==='civilization-integrate'&&['forced','fatal'].includes(p.mode))||['life-hunger-swarm-assimilate','life-sovereignty-assimilate','life-sovereignty-convert','sovereignty-assimilate','life-hunger-assimilate'].includes(action);

/** Pure preflight for this module AND ordinary engine actions. Empty string
 * means this policy adds no objection; ordinary action guards still apply. */
export function hungerSovereigntyReason(s,action,p={},api={}){
  if(typeof action!=='string')return '';
  const protectedSite=p.targetId||p.siteId||s.selectedSite;
  if(destructsLand(action,p)||assimilation(action,p)||['molt','ark-mobilize','fleet-mobilize','strategic-withdrawal'].includes(action)){const protectedReason=api.hungerMindsDestructionReason?.(s,protectedSite)||api.hungerIncorporationDestructionReason?.(s,protectedSite);if(protectedReason)return protectedReason;}
  if(['regional-mobility-start','mobility-pack'].includes(action)||(action==='reabsorb'&&['cortex','deepcortex','heart','stellar_heart'].includes(p.id))){const reason=api.hungerIncorporationDestructionReason?.(s,protectedSite);if(reason)return reason;}
  const st=state(s),kind=action==='life-hunger-policy-strategy'?'strategy':action==='life-hunger-policy-government'?'government':null;
  if(kind)return paidChoice(s,kind,p.id||p.choice,p,api);
  if(['life-hunger-policy-pairing','life-hunger-policy-quota','life-hunger-policy-relief','life-hunger-policy-enforce','life-hunger-policy-end-quota','life-hunger-policy-breach-quota'].includes(action))return auxiliaryReason(s,action,p,api);
  if(action.startsWith('life-hunger-policy-')){
    if(s.ending)return 'This life has ended.';
    if(!['life-hunger-policy-cancel','life-hunger-policy-abandon'].includes(action))return 'Unknown hunger or government instruction.';
    if(!st?.pending)return 'There is no funded transition to end.';
    if(action==='life-hunger-policy-cancel')return commandReason(s,at(s,st.pending.sourceId),api);
    return '';
  }
  // Once the paid ledger owns a policy, old instantaneous dropdowns cannot
  // overwrite it. Native uncommitted and migrated mixed policies keep working.
  if(action==='policy-feed'&&(st?.strategy||st?.pending?.kind==='strategy'))return 'Change feeding through its paid strategy transition. The current metabolism remains in force until that work finishes.';
  if(['policy-authority','policy-mind'].includes(action)&&(st?.government||st?.pending?.kind==='government'))return 'Change government through its paid transition. Existing ownership and consent remain binding.';
  const t=at(s,p.targetId||p.siteId||s.selectedSite);
  if(!t)return '';
  if(destructsLand(action,p)||assimilation(action,p)){
    const q=st?.tributes[t.id];
    if(q&&(q.active&&q.arrears<=EPS||q.protectionUntil>s.elapsed))return 'This subject community has a current promise to live while it pays. Honor the remaining feeding cycle or explicitly fund a breach of that quota promise before assimilation.';
    if(st?.government==='partnership'&&partners(s).some(x=>x.id===t.id))return 'This institution is a current Partnership member. End or renegotiate the actual membership agreement before forcing its people or territory into your body.';
    if(st?.government==='commonwealth'&&memberAt(s,t))return 'This daughter is a current Commonwealth member with independent decision rights. End membership or negotiate her consent; the current government cannot force her assimilation.';
    if(st?.government==='dominion'&&subjects(s).length===1&&subjects(s)[0].id===t.id)return 'This is your last surviving subject region. Change from Living Dominion before consuming or assimilating its population.';
  }
  return '';
}

function append(s,p,outcome,refunded=0){
  state(s).history.push({...p,finishedAt:s.elapsed,outcome,refunded});
  state(s).history=state(s).history.slice(-MAX_HISTORY);
}
export function hungerSovereigntyAction(s,action,p={},api={}){
  if(typeof action!=='string'||!action.startsWith('life-hunger-policy-'))return null;
  const reason=hungerSovereigntyReason(s,action,p,api);if(reason)return {ok:false,message:reason};
  s.hungerSovereignty||=createHungerSovereignty();const st=state(s);
  if(['life-hunger-policy-pairing','life-hunger-policy-quota','life-hunger-policy-relief','life-hunger-policy-enforce','life-hunger-policy-end-quota','life-hunger-policy-breach-quota'].includes(action))return auxiliaryAction(s,action,p,api);
  if(['life-hunger-policy-cancel','life-hunger-policy-abandon'].includes(action)){
    const j=st.pending,refund=action.endsWith('-cancel')?j.cost*(1-j.progress/j.duration):0;
    if(refund>0){at(s,j.sourceId).biomass+=refund;s.stats.recovered+=refund;st.refunded+=refund;}
    append(s,j,action.endsWith('-cancel')?'cancelled':'abandoned',refund);st.pending=null;
    api.note?.(s,`The ${table(j.kind)[j.to].name} transition ends. ${Math.floor(refund)} unused biomass returns to its original paying body; the current policy is unchanged.`,'story');
    return {ok:true,message:refund?`Transition cancelled; ${Math.floor(refund)} unused biomass returned locally.`:'Transition abandoned. Earlier policy and all actual rights remain.'};
  }
  const kind=action.endsWith('-strategy')?'strategy':'government',id=p.id||p.choice,def=table(kind)[id],t=at(s,p.sourceId||p.siteId||s.selectedSite);
  t.biomass-=def.cost;s.stats.spent+=def.cost;st.committed+=def.cost;
  st.pending={id:++st.serial,kind,from:selected(st,kind),to:id,sourceId:t.id,cost:def.cost,duration:def.duration,progress:0,startedAt:s.elapsed};
  api.note?.(s,`${def.name}: ${def.cost} biomass funds ${def.duration} seconds of supplied transition at ${t.name}. The previous policy remains active until completion.`,'story');
  return {ok:true,message:`${def.name} is funded at ${t.name}. Supply its 1 energy of transition work; the current policy remains until completion.`};
}

/** These are modifiers for the SINGLE central forecast. Tick never adds income
 * or charges recurrent resources. industryTransferShare is a fraction of the
 * civic remainder of EXISTING output, only under actual player occupation.
 * Apply it to both civic and player shares of the same dominionIndustry quote.
 */
export function hungerSovereigntyEffects(s,site){
  const t=at(s,site),st=state(s),e={feedPolicy:null,gatherMultiplier:1,regenMultiplier:1,maintenanceMultiplier:1,serviceDemand:0,industryTransferShare:0,reason:''};
  if(!st||!own(s,t)||s.ending)return e;
  if(st.pending?.sourceId===t.id)e.serviceDemand+=1;
  const strategy=st.strategy;
  if(strategy==='cultivation'){e.feedPolicy='cultivate';e.serviceDemand+=.35;}
  if(strategy==='parasitism'){
    e.feedPolicy='mixed';e.gatherMultiplier=.55;e.regenMultiplier=1.5;e.maintenanceMultiplier=.9;
    if(hosts(s).some(h=>h.id===t.id)){e.serviceDemand+=.6;if(occupation(s,t.id))e.industryTransferShare=.15;}
    else e.reason='This body has no productive host; parasitism can draw no local industrial income.';
  }
  if(strategy==='migratory'){e.feedPolicy='mixed';e.gatherMultiplier=1.15;e.regenMultiplier=.6;e.maintenanceMultiplier=1.05;}
  if(strategy==='conversion'){
    const reason=landUseReason(s,t,'consume');e.feedPolicy=reason?'mixed':'consume';
    if(!reason)e.maintenanceMultiplier=1.1;else e.reason=`Conversion withheld: ${reason}`;
  }
  if(strategy==='conversion'&&st.government==='dominion'&&subjects(s).some(x=>x.id===t.id)){e.feedPolicy='mixed';e.maintenanceMultiplier=1;e.reason='Living subject regions keep a productive mixed metabolism; conversion remains available on other permitted ground.';}
  if(st.government==='unified'&&!choiceReason(s,'government','unified')){e.maintenanceMultiplier*=.9;e.serviceDemand+=.2;}
  if(st.government==='dominion'&&t.population>0&&occupation(s,t.id)){e.maintenanceMultiplier*=.85;e.serviceDemand+=.75;}
  if(st.government==='partnership'&&partners(s).some(p=>p.id===t.id)){e.regenMultiplier*=1.25;e.gatherMultiplier*=.95;e.serviceDemand+=.5;}
  if(st.government==='commonwealth'&&linkedToMember(s,t)){e.regenMultiplier*=1.15;e.maintenanceMultiplier*=.95;e.serviceDemand+=.5;}
  const pairing=currentPairing(s),choice=pairingMode(s);
  if(pairing&&choice&&pairingScope(s,pairing,t)){const c=choice.effects;e.gatherMultiplier*=c.gather??1;e.regenMultiplier*=c.regen??1;e.maintenanceMultiplier*=c.maintenance??1;e.serviceDemand+=c.energy??0;if(c.share!==undefined&&occupation(s,t.id))e.industryTransferShare=c.share;}
  if(st.tributes[t.id]?.pending)e.serviceDemand+=1;
  return e;
}

export function hungerSovereigntyTick(s,f={},dt=0,api={}){
  const st=state(s),j=st?.pending;
  if(!st||s.ending||!finite(dt,3600)||dt<=0)return;
  if(st.strategy==='parasitism')for(const t of hosts(s)){const rate=f.controlledIncome?.[t.id];if(finite(rate)&&rate>0)st.parasiticTaken[t.id]=(st.parasiticTaken[t.id]||0)+rate*dt;}
  tributeTick(s,f,dt,api);
  if(!j||pendingReason(s,j,api))return;
  const rate=f.siteRates?.[j.sourceId],factor=Math.max(0,Math.min(1,rate?.service||0,rate?.maintenanceFactor??0));
  j.progress=Math.min(j.duration,j.progress+dt*factor);
  if(j.progress+EPS<j.duration)return;
  st[j.kind]=j.to;st[`${j.kind}Origin`]='paid';st[`${j.kind}At`]=s.elapsed;
  // Keep legacy readers aligned, but never alter ownership or existing terms.
  if(j.kind==='strategy')s.campaign.policies.feed={cultivation:'cultivate',parasitism:'mixed',migratory:'mixed',conversion:'consume'}[j.to];
  else {s.campaign.policies.mind=j.to==='commonwealth'?'commonwealth':'central';s.campaign.policies.authority=j.to==='dominion'?'rule':'negotiated';}
  append(s,j,'completed');st.pending=null;
  api.note?.(s,`${table(j.kind)[j.to].name} now governs your current ${j.kind==='strategy'?'feeding':'political arrangement'}. Existing people, minds, ships and promises keep their actual rights.`,'story');
}

export function hungerSovereigntyEvidence(s){
  return {hosts:hosts(s).map(t=>({id:t.id,name:t.name,population:t.population,industry:t.industry,received:state(s)?.parasiticTaken[t.id]||0})),subjects:subjects(s).map(t=>({id:t.id,name:t.name,population:t.population})),partners:partners(s).map(t=>({id:t.id,name:t.name,owner:t.owner,population:t.population})),members:members(s).map(d=>({id:d.id,name:d.name,holdings:[...d.holdings]})),vessels:ships(s).map(v=>({id:v.id,role:v.role}))};
}
export function hungerSovereigntyHistory(s){return structuredClone(state(s)?.history||[]);}
export function hungerSovereigntyView(s,api={},f={}){
  const st=state(s)||createHungerSovereignty(),sourceId=s.selectedSite||s.sites.find(t=>own(s,t))?.id,p=st.pending;
  const choices=(kind,defs)=>Object.values(defs).map(d=>({...d,current:selected(st,kind)===d.id,revealed:kind==='strategy'||d.id==='unified'||s.campaign.act>=3||d.id==='commonwealth'&&activeDaughters(s).length>0,reason:hungerSovereigntyReason(s,`life-hunger-policy-${kind}`,{id:d.id,sourceId},api)}));
  const runtime=kind=>{const id=selected(st,kind);return {id,name:table(kind)?.[id]?.name||'Uncommitted',origin:st[`${kind}Origin`],since:st[`${kind}At`],reason:id?choiceReason(s,kind,id):'',description:id?table(kind)[id].description:'No new strategy or government has been adopted.'};};
  const source=at(s,sourceId),rate=p?f.siteRates?.[p.sourceId]:null;
  return {available:s.campaign.act>=2,pairing:pairingView(s,sourceId,api),tributes:tributeView(s,f,api),feedingCycle:HUNGER_FEEDING_CYCLE,strategy:runtime('strategy'),government:runtime('government'),strategies:choices('strategy',HUNGER_STRATEGIES),governments:choices('government',HUNGER_GOVERNMENTS),sourceId,sourceName:source?.name||'',sourceReason:commandReason(s,source,api),pending:p?{...structuredClone(p),name:table(p.kind)[p.to].name,sourceName:at(s,p.sourceId)?.name,reason:pendingReason(s,p,api)||(!rate||rate.service<.999||rate.maintenanceFactor<.999?'Supply the paying body’s maintenance and service energy to finish the transition.':''),cancelReason:hungerSovereigntyReason(s,'life-hunger-policy-cancel',{},api)}:null,evidence:hungerSovereigntyEvidence(s),effects:source?hungerSovereigntyEffects(s,source):null,history:hungerSovereigntyHistory(s),committed:st.committed,refunded:st.refunded,commitments:'Only one feeding strategy and one government are current. Earned achievements remain historical. A transition changes neither ownership nor any existing treaty, contribution or promise.'};
}

/** Missing legacy ledgers conservatively describe only observed policy, with
 * unknown adoption dates and no fabricated payments, history or achievements. */
export function restoreHungerSovereignty(raw,s,legacy=false){
  if(legacy){
    const st=createHungerSovereignty(),feed=s.campaign.policies.feed;
    st.strategy=feed==='cultivate'?'cultivation':feed==='consume'?'conversion':null;
    if(st.strategy)st.strategyOrigin='legacy';
    if(s.campaign.policies.mind==='commonwealth'&&members(s).length)st.government='commonwealth';
    else if(s.campaign.policies.authority==='rule'&&subjects(s).length)st.government='dominion';
    else if(s.campaign.policies.authority==='negotiated'&&partners(s).length)st.government='partnership';
    if(st.government)st.governmentOrigin='legacy';
    return st;
  }
  const fail=()=>{throw new Error('Invalid hunger and sovereignty policy ledger.');};
  const shape=(v,keys)=>{if(!v||typeof v!=='object'||Array.isArray(v)||![Object.prototype,null].includes(Object.getPrototypeOf(v))||Object.keys(v).length!==keys.length||keys.some(k=>!Object.hasOwn(v,k)))fail();};
  const number=(n,max=1e12)=>{if(!finite(n,max))fail();};
  const time=n=>number(n,s.elapsed);
  const validChoice=(kind,id,nullable=false)=>{if(id===null&&nullable)return;if(!Object.hasOwn(table(kind)||{},id))fail();};
  shape(raw,Object.keys(createHungerSovereignty()));if(raw.version!==1||!Number.isSafeInteger(raw.serial)||raw.serial<0||raw.serial>MAX_SERIAL)fail();
  for(const kind of ['strategy','government']){
    validChoice(kind,raw[kind],true);const origin=raw[`${kind}Origin`],since=raw[`${kind}At`];
    if(raw[kind]===null){if(origin!==null||since!==null)fail();}
    else if(origin==='paid'){time(since);}else if(origin!=='legacy'||since!==null)fail();
  }
  number(raw.committed,s.stats.spent+EPS);number(raw.refunded,Math.min(raw.committed,s.stats.recovered+EPS));
  if(!Array.isArray(raw.history)||raw.history.length>MAX_HISTORY)fail();
  const validateJob=(p,history=false)=>{
    shape(p,['id','kind','from','to','sourceId','cost','duration','progress','startedAt',...(history?['finishedAt','outcome','refunded']:[])]);
    if(!Number.isSafeInteger(p.id)||p.id<1||p.id>raw.serial||!['strategy','government'].includes(p.kind)||!at(s,p.sourceId))fail();
    validChoice(p.kind,p.from,true);validChoice(p.kind,p.to);if(p.from===p.to)fail();
    const def=table(p.kind)[p.to];if(p.cost!==def.cost||p.duration!==def.duration)fail();time(p.startedAt);number(p.progress,p.duration);
    if(history){time(p.finishedAt);if(p.progress>p.finishedAt-p.startedAt+EPS||p.finishedAt<p.startedAt||!['completed','cancelled','abandoned'].includes(p.outcome))fail();number(p.refunded,p.cost);if(p.outcome==='completed'&&p.progress!==p.duration||p.outcome==='cancelled'&&Math.abs(p.refunded-p.cost*(1-p.progress/p.duration))>EPS||p.outcome!=='cancelled'&&p.refunded!==0)fail();}
    else if(p.progress>=p.duration||p.progress>s.elapsed-p.startedAt+EPS||p.from!==selected(raw,p.kind))fail();
  };
  let last=0,lastTime=0;for(const h of raw.history){validateJob(h,true);if(h.id<=last||h.startedAt<lastTime)fail();last=h.id;lastTime=h.finishedAt;}
  if(raw.pending){validateJob(raw.pending);if(raw.pending.id!==raw.serial||raw.pending.id<=last||raw.pending.startedAt<lastTime)fail();}
  else if(raw.history.length&&raw.history.at(-1).id!==raw.serial)fail();
  const rows=[...raw.history,...(raw.pending?[raw.pending]:[])],committed=rows.reduce((n,j)=>n+j.cost,0),refunded=raw.history.reduce((n,j)=>n+j.refunded,0);
  if(committed>raw.committed+EPS||refunded>raw.refunded+EPS)fail();
  if(raw.serial<=MAX_HISTORY&&(rows.length!==raw.serial||Math.abs(raw.committed-committed)>EPS||Math.abs(raw.refunded-refunded)>EPS))fail();
  for(const kind of ['strategy','government']){
    const completed=raw.history.filter(j=>j.kind===kind&&j.outcome==='completed').at(-1);
    if(completed&&(selected(raw,kind)!==completed.to||raw[`${kind}Origin`]!=='paid'||raw[`${kind}At`]!==completed.finishedAt))fail();
    if(raw[`${kind}Origin`]==='paid'&&!completed&&raw.serial<=MAX_HISTORY)fail();
  }
  restoreAuxiliary(raw,s,fail,shape,number,time);
  return structuredClone(raw);
}

const suppliedGarrison=(s,t)=>(s.forces?.groups||[]).some(g=>g.actorId==='player'&&g.location?.kind==='site'&&g.location.siteId===t.id&&g.biomass>0&&g.readiness>=.5&&g.capital?.length>0);
function quotaReason(s,q,f=null){
  const t=at(s,q.siteId),o=occupation(s,q.siteId);
  if(state(s)?.government!=='dominion')return 'The quota is retained but collection is suspended outside Living Dominion.';
  if(!own(s,t)||t.population<=0||t.industry<=0||!o||o.establishedAt!==q.occupationAt||(o.previousOwner||t.owner)!==q.civicId)return 'Restore the original living productive subject and its actual occupation; no claim moves to another owner.';
  if(!s.campaign.factions[q.civicId])return 'The named civic treasury no longer exists.';
  if(!suppliedGarrison(s,t))return 'Keep a real paid, provisioned local garrison to govern and collect this quota.';
  if(f&&((f.siteRates?.[t.id]?.service||0)<.999||(f.siteRates?.[t.id]?.maintenanceFactor||0)<.999))return 'Restore local maintenance and promised services before tribute collection continues.';
  return '';
}
function auxiliaryReason(s,action,p,api){
  const st=state(s),t=at(s,p.siteId||p.sourceId||s.selectedSite);
  if(s.ending)return 'This life has ended.';
  if(!st||s.campaign.act<2)return 'Choose a continuing feeding strategy and government first.';
  const commanded=commandReason(s,t,api);if(commanded)return commanded;
  if(action==='life-hunger-policy-pairing'){
    const pairing=currentPairing(s),choice=pairing?.choices.find(c=>c.id===p.choice);
    if(!pairing||p.id&&p.id!==pairing.id||!choice)return 'Choose an operating mode for your current feeding and government combination.';
    if(!pairingScope(s,pairing,t))return 'Fund this mode at a real participating body: its host, subject, civic partner, daughter-linked parent body or permitted conversion ground.';
    if(st.pairing?.id===pairing.id&&st.pairing.choice===p.choice)return 'This combination is already using that operating mode.';
    if(t.biomass+EPS<reserve(t)+pairing.cost)return `Keep ${pairing.cost} biomass above the protected local reserve to reorganize this operating mode.`;
    return '';
  }
  const q=st.tributes[t.id];
  if(action==='life-hunger-policy-quota'){
    if(st.government!=='dominion')return 'Weekly subject quotas require a current Living Dominion.';
    const o=occupation(s,t.id),civicId=o?.previousOwner||t.owner;
    if(!o||t.population<=0||t.industry<=0||!s.campaign.factions[civicId])return 'Choose an actually occupied, surviving productive community with its existing civic treasury.';
    if(!suppliedGarrison(s,t))return 'Station a real paid and provisioned local garrison before imposing a quota.';
    if(!Number.isSafeInteger(p.amount)||p.amount<1||p.amount>500)return 'Choose a whole quota from 1 to 500 biomass per feeding cycle.';
    if(q?.pending)return 'Complete or end the already funded local quota revision first.';
    if(q&&q.civicId!==civicId)return 'This site retains a claim against a different civic owner. Its old title cannot fund a new quota.';
    if(q?.active&&q.amount===p.amount&&q.occupationAt===o.establishedAt)return 'That exact quota is already in force.';
    if(t.biomass+EPS<reserve(t)+30)return 'Keep 30 biomass above the protected local reserve for 45 seconds of quota administration.';
    return '';
  }
  if(!q)return 'This body has no recorded weekly quota.';
  if(action==='life-hunger-policy-breach-quota'){
    if(!q.active&&q.protectionUntil<=s.elapsed)return 'There is no current quota survival promise to breach.';
    if(!occupation(s,t.id)||!suppliedGarrison(s,t))return 'A paid and provisioned local garrison must carry out this explicit breach.';
    if(t.biomass+EPS<reserve(t)+60)return 'Keep 60 local biomass above the protected reserve to break the quota survival promise.';
    return '';
  }
  if(action==='life-hunger-policy-end-quota')return !q.active&&!q.pending?'This quota is already ended; its old arrears remain recorded.':'';
  if(action==='life-hunger-policy-relief'){
    if(!finite(p.amount,q.arrears)||p.amount<=0)return 'Choose a positive amount no larger than the actual unpaid arrears to forgive.';
    return '';
  }
  if(action==='life-hunger-policy-enforce'){
    if(!q.active||q.arrears<=0)return 'Enforcement requires a current unpaid quota. There is no invented debt to collect.';
    const reason=quotaReason(s,q);if(reason)return reason;
    if(t.biomass+EPS<reserve(t)+40)return 'Keep 40 local biomass above the protected reserve to supply enforcement.';
    if((s.campaign.factions[q.civicId]?.biomass||0)<=0)return 'The civic treasury is empty; enforcement cannot manufacture payment.';
    return '';
  }
  return 'Unknown local quota action.';
}
function quotaNote(s,q,kind,amount=0,paid=0){
  q.history.push({time:s.elapsed,kind,amount,paid,arrears:q.arrears});q.history=q.history.slice(-24);
}
function payWork(s,t,amount){t.biomass-=amount;s.stats.spent+=amount;state(s).tributeSpent+=amount;}
function remit(s,q,due,protectedTreasury){
  const bank=s.campaign.factions[q.civicId],t=at(s,q.siteId),paid=Math.min(due,Math.max(0,bank.biomass-protectedTreasury));
  if(paid<=0)return 0;
  bank.biomass-=paid;bank.spent=(bank.spent||0)+paid;t.biomass+=paid;q.paid+=paid;s.stats.gathered+=paid;s.totalGathered+=paid;
  return paid;
}
function fiscalDamage(s,q,paid,forced=false){
  const t=at(s,q.siteId),o=occupation(s,t.id),bank=s.campaign.factions[q.civicId];
  const sustainable=t.industry*.006*HUNGER_FEEDING_CYCLE*.35,excess=Math.max(0,paid-sustainable);
  if(forced||excess>EPS){
    const strain=forced?.03:Math.min(.1,excess/Math.max(1,sustainable)*.02);
    t.industry=Math.max(0,t.industry*(1-strain));
    if(o)o.resistance=Math.min(100,o.resistance+(forced?10:Math.min(8,strain*100)));
    bank.relation=Math.max(-100,bank.relation-(forced?8:Math.min(6,strain*80)));
  }
}
function auxiliaryAction(s,action,p,api){
  const st=state(s),t=at(s,p.siteId||p.sourceId||s.selectedSite);
  if(action==='life-hunger-policy-pairing'){
    const pair=currentPairing(s);t.biomass-=pair.cost;s.stats.spent+=pair.cost;st.pairingPaid+=pair.cost;
    st.pairing={id:pair.id,choice:p.choice,sourceId:t.id,paid:pair.cost,changedAt:s.elapsed};
    const name=pair.choices.find(c=>c.id===p.choice).name;
    api.note?.(s,`${pair.name}: ${name}. The 25-biomass reorganization is paid at ${t.name}; its continuing local costs and rights apply.`,'story');
    return {ok:true,message:`${name} is now the ${pair.name} operating mode.`};
  }
  if(action==='life-hunger-policy-quota'){
    const o=occupation(s,t.id),civicId=o.previousOwner||t.owner;
    const q=st.tributes[t.id]||={siteId:t.id,civicId,occupationAt:o.establishedAt,amount:0,active:false,protectionUntil:0,createdAt:s.elapsed,changedAt:s.elapsed,clock:0,pending:null,invoiced:0,paid:0,arrears:0,forgiven:0,cycles:0,missed:0,workPaid:0,workRecovered:0,history:[]};
    payWork(s,t,30);q.workPaid+=30;q.occupationAt=o.establishedAt;q.changedAt=s.elapsed;q.pending={amount:p.amount,cost:30,duration:45,progress:0,startedAt:s.elapsed};
    quotaNote(s,q,'funded',p.amount);
    api.note?.(s,`${t.name}: 30 biomass funds a ${p.amount}-biomass tribute quota per seven-day feeding cycle. Existing terms remain until 45 supplied seconds of administration finish.`,'story');
    return {ok:true,message:'Quota administration funded. Its first payment is due one feeding cycle after completion.'};
  }
  const q=st.tributes[t.id],o=occupation(s,t.id),bank=s.campaign.factions[q.civicId];
  if(action==='life-hunger-policy-relief'){
    q.arrears-=p.amount;q.forgiven+=p.amount;q.changedAt=s.elapsed;
    if(o)o.resistance=Math.max(0,o.resistance-Math.min(8,p.amount/20));
    quotaNote(s,q,'relief',p.amount);return {ok:true,message:`${p.amount} biomass of actual arrears is forgiven. No material is created or moved.`};
  }
  if(['life-hunger-policy-end-quota','life-hunger-policy-breach-quota'].includes(action)){
    const breach=action==='life-hunger-policy-breach-quota';
    if(breach){payWork(s,t,60);q.workPaid+=60;q.protectionUntil=0;if(o)o.resistance=Math.min(100,o.resistance+20);bank.relation=Math.max(-100,bank.relation-25);}
    if(q.pending){const refund=q.pending.cost*(1-q.pending.progress/q.pending.duration);t.biomass+=refund;s.stats.recovered+=refund;st.tributeRecovered+=refund;q.workRecovered+=refund;q.pending=null;}
    q.active=false;q.changedAt=s.elapsed;quotaNote(s,q,breach?'breached':'ended',breach?60:0);
    if(breach)return {ok:true,message:'The survival promise is explicitly broken: 60 biomass consumed, resistance +20 and civic relations -25. Other existing rights still apply.'};
    return {ok:true,message:'Future quotas ended. Unused administration returns locally; prior payments, arrears and the surviving community remain.'};
  }
  payWork(s,t,40);q.workPaid+=40;const paid=remit(s,q,q.arrears,0);q.arrears-=paid;q.changedAt=s.elapsed;fiscalDamage(s,q,paid,true);quotaNote(s,q,'enforced',40,paid);
  api.note?.(s,`${t.name}: enforcement costs 40 biomass and seizes ${Math.floor(paid)} from the actual civic treasury. Industry loses 3%; resistance rises by 10 and relations fall by 8.`,'warning');
  return {ok:true,message:`${Math.floor(paid)} unpaid biomass collected. The host’s industry and political stability were damaged.`};
}
function tributeTick(s,f,dt,api){
  for(const q of Object.values(state(s).tributes)){
    if(quotaReason(s,q,f))continue;
    if(q.pending){
      q.pending.progress=Math.min(q.pending.duration,q.pending.progress+dt);
      if(q.pending.progress+EPS>=q.pending.duration){q.amount=q.pending.amount;q.active=true;q.pending=null;q.clock=0;q.protectionUntil=s.elapsed+HUNGER_FEEDING_CYCLE;q.changedAt=s.elapsed;quotaNote(s,q,'terms',q.amount);api.note?.(s,`${at(s,q.siteId).name} now owes ${q.amount} biomass every feeding cycle. Its people and industrial base remain alive.`,'story');continue;}
    }
    if(!q.active||q.amount<=0||q.cycles>=MAX_SERIAL||q.arrears>=1e9)continue;
    q.clock+=dt;
    while(q.clock+EPS>=HUNGER_FEEDING_CYCLE){
      q.clock=Math.max(0,q.clock-HUNGER_FEEDING_CYCLE);q.cycles++;q.invoiced+=q.amount;
      const pair=currentPairing(s),mode=pairingMode(s),floor=mode&&pairingScope(s,pair,at(s,q.siteId))?mode.effects.treasuryReserve??80:80;
      const due=q.arrears+q.amount,paid=remit(s,q,due,Math.max(floor,api.hungerPathsTreasuryFloor?.(s,q.siteId)||0));q.arrears=due-paid;if(q.arrears<=EPS)q.protectionUntil=s.elapsed+HUNGER_FEEDING_CYCLE;fiscalDamage(s,q,paid);
      if(paid+EPS<due){q.missed++;const o=occupation(s,q.siteId);o.resistance=Math.min(100,o.resistance+3);const b=s.campaign.factions[q.civicId];b.relation=Math.max(-100,b.relation-2);}
      quotaNote(s,q,'cycle',q.amount,paid);
      api.note?.(s,`${at(s,q.siteId).name}: ${Math.floor(paid)} biomass paid from its civic treasury; ${Math.ceil(q.arrears)} remains in arrears. The community survives this feeding cycle.`,q.arrears?'warning':'normal');
    }
  }
}
function pairingView(s,sourceId,api){
  const def=currentPairing(s);if(!def)return null;
  const selected=state(s).pairing?.id===def.id?state(s).pairing:null;
  return {...structuredClone(def),current:selected?.choice||null,sourceId:selected?.sourceId||null,choices:def.choices.map(c=>({...structuredClone(c),current:selected?.choice===c.id,reason:hungerSovereigntyReason(s,'life-hunger-policy-pairing',{id:def.id,choice:c.id,sourceId},api)}))};
}
function tributeView(s,f,api){
  const st=state(s)||createHungerSovereignty();
  return {available:st.government==='dominion'||Object.keys(st.tributes).length>0,subjects:subjects(s).map(t=>({id:t.id,name:t.name,industry:t.industry,population:t.population,quotaReason:hungerSovereigntyReason(s,'life-hunger-policy-quota',{siteId:t.id,amount:100},api)})),records:Object.values(st.tributes).map(q=>({...structuredClone(q),siteName:at(s,q.siteId)?.name,civicName:s.campaign.factions[q.civicId]?.name||q.civicId,treasury:s.campaign.factions[q.civicId]?.biomass||0,productiveWeek:(at(s,q.siteId)?.industry||0)*.006*HUNGER_FEEDING_CYCLE,nextDue:HUNGER_FEEDING_CYCLE-q.clock,reason:quotaReason(s,q,f),enforceReason:hungerSovereigntyReason(s,'life-hunger-policy-enforce',{siteId:q.siteId},api)}))};
}
function restoreAuxiliary(raw,s,fail,shape,number,time){
  number(raw.pairingPaid,s.stats.spent+EPS);number(raw.tributeSpent,s.stats.spent+EPS);number(raw.tributeRecovered,Math.min(raw.tributeSpent,s.stats.recovered+EPS));
  if(raw.committed+raw.pairingPaid+raw.tributeSpent>s.stats.spent+EPS||raw.refunded+raw.tributeRecovered>s.stats.recovered+EPS)fail();
  if(raw.pairingPaid%25!==0)fail();
  if(raw.pairing!==null){
    const p=raw.pairing;shape(p,['id','choice','sourceId','paid','changedAt']);const d=HUNGER_PAIRINGS[p.id];
    if(!d||!d.choices.some(c=>c.id===p.choice)||!at(s,p.sourceId)||p.paid!==25||raw.pairingPaid<25)fail();time(p.changedAt);
  }else if(raw.pairingPaid!==0)fail();
  if(!raw.tributes||typeof raw.tributes!=='object'||Array.isArray(raw.tributes)||![Object.prototype,null].includes(Object.getPrototypeOf(raw.tributes))||Object.keys(raw.tributes).length>s.sites.length)fail();
  if(!raw.parasiticTaken||typeof raw.parasiticTaken!=='object'||Array.isArray(raw.parasiticTaken)||Object.keys(raw.parasiticTaken).length>s.sites.length)fail();
  for(const [id,amount]of Object.entries(raw.parasiticTaken)){if(!at(s,id))fail();number(amount,s.stats.gathered+EPS);}
  if(Object.values(raw.parasiticTaken).reduce((a,b)=>a+b,0)>s.stats.gathered+EPS)fail();
  let work=0,recovered=0;
  for(const [id,q]of Object.entries(raw.tributes)){
    shape(q,['siteId','civicId','occupationAt','amount','active','protectionUntil','createdAt','changedAt','clock','pending','invoiced','paid','arrears','forgiven','cycles','missed','workPaid','workRecovered','history']);
    if(q.siteId!==id||!at(s,id)||!s.campaign.factions[q.civicId]||typeof q.active!=='boolean'||!Number.isSafeInteger(q.amount)||q.amount<0||q.amount>500)fail();
    number(q.protectionUntil,s.elapsed+HUNGER_FEEDING_CYCLE);
    for(const n of ['occupationAt','createdAt','changedAt'])time(q[n]);if(q.changedAt<q.createdAt)fail();number(q.clock,HUNGER_FEEDING_CYCLE);if(q.clock>=HUNGER_FEEDING_CYCLE)fail();
    for(const n of ['invoiced','paid','arrears','forgiven','workPaid','workRecovered'])number(q[n]);
    if(Math.abs(q.invoiced-q.paid-q.arrears-q.forgiven)>1e-5||q.workRecovered>q.workPaid+EPS||q.workPaid<30||q.workPaid>raw.tributeSpent+EPS)fail();
    for(const n of ['cycles','missed'])if(!Number.isSafeInteger(q[n])||q[n]<0||q[n]>MAX_SERIAL)fail();if(q.cycles*HUNGER_FEEDING_CYCLE+q.clock>s.elapsed-q.createdAt+EPS||q.missed>q.cycles||q.invoiced>q.cycles*500||q.invoiced<q.cycles||q.amount===0&&q.active)fail();
    if(q.pending){const p=q.pending;shape(p,['amount','cost','duration','progress','startedAt']);if(!Number.isSafeInteger(p.amount)||p.amount<1||p.amount>500||p.cost!==30||p.duration!==45)fail();number(p.progress,45);if(p.progress>=45)fail();time(p.startedAt);if(p.progress>s.elapsed-p.startedAt+EPS||p.startedAt<q.createdAt)fail();}
    if(!Array.isArray(q.history)||!q.history.length||q.history.length>24)fail();let previous=q.createdAt;
    for(const h of q.history){shape(h,['time','kind','amount','paid','arrears']);time(h.time);if(h.time<previous||!['funded','terms','relief','ended','breached','enforced','cycle'].includes(h.kind))fail();previous=h.time;for(const key of ['amount','paid','arrears'])number(h[key]);}
    work+=q.workPaid;recovered+=q.workRecovered;
  }
  if(Object.values(raw.tributes).reduce((n,q)=>n+q.paid,0)>s.stats.gathered+EPS)fail();
  if(Math.abs(work-raw.tributeSpent)>EPS||Math.abs(recovered-raw.tributeRecovered)>EPS)fail();
}
