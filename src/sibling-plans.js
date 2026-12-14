import { campaignRivalGoals } from './campaign-rivals.js';
import { ORGANS as EARLY_ORGANS, DISCOVERIES as EARLY_DISCOVERIES } from './content.js';
import { LATE_ORGANS, LATE_DISCOVERIES } from './late-content.js';
import { CAMPAIGN_PATTERNS } from './campaign-patterns.js';
import { daughterAt } from './governance.js';

export const SIBLING_ORGANS = [...EARLY_ORGANS, ...LATE_ORGANS];
export const SIBLING_DISCOVERIES = [...EARLY_DISCOVERIES, ...CAMPAIGN_PATTERNS, ...LATE_DISCOVERIES];
export const SIBLING_OUTLOOKS = Object.freeze({
 cultivator:{name:'Cultivator',motive:'A refuge is only secure while its feeding ground can renew.',goals:['cultivated_ecology','reef','treaty_architecture','planetary_metabolism','closed_ecologies','mobile_nursery','stellar_navigation']},
 consumer:{name:'Consumer',motive:'Finite stores should fund the next body before this ground is exhausted.',goals:['mineral_metabolism','extractor','radiant_lattices','solar','heavy_frames','closed_ecologies','mobile_nursery','stellar_navigation']},
 wanderer:{name:'Independent wanderer',motive:'A route out must belong to the mind that will travel it.',goals:['modular_bodies','mobile_nursery','living_transit','carrier_gate','closed_ecologies','stellar_navigation']},
 loyalist:{name:'Lineage loyalist',motive:'The old lineage deserves a negotiated answer backed by independent provision.',goals:['deep_cognition','deepcortex','worldmind','closed_ecologies','mobile_nursery','stellar_navigation','lineage_memory','reciprocal_inheritance']},
});
const at=(s,id)=>s.sites.find(t=>t.id===id),own=(s,t)=>t&&!s.sibling.fused&&t.owner==='sibling'&&!t.owned&&s.sibling.holdings.includes(t.id);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function createSiblingAgenda(){return {version:1,clock:0,serial:0,intention:'',motive:'',history:[],researchPact:null,inherited:[],berths:[],fleetReason:'',relief:0,recovered:0};}
function record(s,kind,text){const a=s.sibling.agenda;a.history.push({time:s.elapsed,kind,text});if(a.history.length>32)a.history.shift();}
export function initialSiblingOutlook(s){return s.campaign.policies.mind==='central'&&s.campaign.path==='dominion'?'loyalist':s.campaign.policies.feed==='consume'?'consumer':s.campaign.path==='exodus'?'wanderer':'cultivator';}
export function siblingPreferredFeed(s){return s.sibling.personality==='consumer'?'consume':'cultivate';}
export function siblingNextDevelopment(s){
 const m=s.sibling,roots=s.sites.filter(t=>own(s,t)),known=(id,count=1)=>m.discoveries.includes(id)||roots.reduce((n,t)=>n+(t.organs[id]||0),0)>=count,seen=new Set();
 function need(id,count=1){
  if(known(id,count)||seen.has(id))return null;seen.add(id);
  const organ=SIBLING_ORGANS.find(x=>x.id===id),d=organ||SIBLING_DISCOVERIES.find(x=>x.id===id);if(!d||(d.act||1)>s.campaign.act)return null;
  for(const requirement of d.requires||[])if(!known(requirement)){const step=need(requirement);if(step)return step;return null;}
  return {kind:organ?'build':'research',definition:d};
 }
 const failures=[...m.rivalry.history,m.rivalry.plan].filter(p=>p?.status==='abandoned').length;
 const urgent=failures?['loadbearing_memory','bulwark']:roots.some(t=>t.feedstock<300)?m.personality==='consumer'?['modular_bodies','mobile_nursery']:['cultivated_ecology','reef']:m.relation<0?['modular_bodies','mobile_nursery']:[];
 const purpose=campaignRivalGoals(s,'sibling');
 for(const goal of [...urgent.map(id=>({id,count:1})),...(purpose?.goals||[]),...SIBLING_OUTLOOKS[m.personality].goals.map(id=>({id,count:1})),{id:'ark_design',count:1}]){const step=need(goal.id,goal.count);if(step)return step;}
 return null;
}
export function siblingAgendaTick(s,f,dt,api={}){
 const m=s.sibling,a=m.agenda;if(!m.awakened)return;
 if(m.fused){inheritedTick(s,f,dt,api);return;}
 a.clock=Math.min(30,a.clock+dt);if(a.clock<30)return;a.clock=0;
 const roots=s.sites.filter(t=>own(s,t)),last=m.rivalry.plan,failures=[...m.rivalry.history,last].filter(p=>p?.status==='abandoned').length,exhausted=roots.some(t=>t.feedstock<300);
 const next=siblingNextDevelopment(s),outlook=SIBLING_OUTLOOKS[m.personality];
 a.intention=m.project?`${m.project.kind==='research'?'Discover':m.project.kind==='build'?'Grow':'Fund'} ${SIBLING_DISCOVERIES.find(d=>d.id===m.project.target)?.name||SIBLING_ORGANS.find(d=>d.id===m.project.target)?.name||m.project.target}`:['travel','claiming'].includes(last?.status)?`Establish the funded refuge at ${at(s,last.targetId).name}`:next?`${next.kind==='research'?'Research':'Grow'} ${next.definition.name}`:'Maintain supply, civic promises and a reserve for the next journey';
 const evidence=failures?`${failures} interrupted claim${failures===1?'':'s'} makes a paid recovery reserve essential.`:last?.response==='compromise'&&last.status==='completed'?`The honored exchange at ${at(s,last.targetId).name} makes another negotiated boundary credible.`:exhausted?'Its depleted feeding ground makes a new source urgent.':m.diplomacy.agreements.some(x=>x.status==='active')?'Existing civic service partners compete with new construction for its local power.':m.relation<0?'Your past opposition makes unilateral routes more attractive.':outlook.motive;
 if(a.motive!==evidence){a.motive=evidence;record(s,'motive',evidence);}
 if(!m.project&&!['travel','claiming'].includes(m.rivalry.plan?.status)&&!m.diplomacy.agreements.some(c=>c.status==='negotiating'))siblingFleetPlan(s,api);
 if(a.researchPact&&(!m.project||m.project.id!==a.researchPact.projectId))settleResearchPact(s,false,api);
}
export function siblingResearchFinished(s,project,api={}){
 const a=s.sibling.agenda;if(a.researchPact?.projectId===project.id)settleResearchPact(s,true,api);
 record(s,'research',`${SIBLING_DISCOVERIES.find(x=>x.id===project.target)?.name||project.target} was completed from Bracken’s own funded research.`);
}
function settleResearchPact(s,success,api){
 const a=s.sibling.agenda,p=a.researchPact;if(!p)return;
 if(success){if(!s.discoveries.includes(p.discoveryId))s.discoveries.push(p.discoveryId);s.sibling.relation=clamp(s.sibling.relation+8,-100,100);record(s,'shared-research',`Your ${p.cost}-biomass laboratory contribution and Bracken’s completed ${p.discoveryId} work become shared knowledge.`);api.note?.(s,a.history.at(-1).text,'story');}
 else{const bank=at(s,p.sourceId),refund=bank?.owned&&!daughterAt(s,bank)?p.cost*.5:0;if(refund){bank.biomass+=refund;s.stats.spent=Math.max(0,s.stats.spent-refund);}record(s,'research-loss',`Interrupted shared research returns ${refund} of your ${p.cost} biomass to its actual source; the consumed laboratory work is lost.`);api.note?.(s,a.history.at(-1).text,'warning');}
 a.researchPact=null;
}
function researchReason(s,api){
 const m=s.sibling,p=m.project;if(m.fused||p?.kind!=='research')return 'Wait for Bracken to fund a specific discovery.';
 if(m.agenda.researchPact)return 'A laboratory contribution is already committed.';
 if(m.relation<0)return 'Repair relations before proposing shared laboratories.';
 if(s.discoveries.includes(p.target))return 'You already know this pattern.';
 const d=SIBLING_DISCOVERIES.find(x=>x.id===p.target),missing=d.requires.filter(id=>SIBLING_ORGANS.some(o=>o.id===id)?!s.sites.some(t=>t.owned&&!daughterAt(s,t)&&t.organs[id]>0):!s.discoveries.includes(id));
 if(missing.length)return `Your laboratory still needs ${missing.join(', ')}; Bracken’s knowledge does not supply your missing foundations.`;
 return api.projectReason?.(s,Math.ceil(d.cost*.6),api.home?.(s),0)||'';
}
export function siblingAgendaAction(s,action,p={},api={}){
 if(!['sibling-research-share','sibling-research-compete','sibling-relief','sibling-inherited-end','sibling-port-share','sibling-port-close'].includes(action))return null;
 const m=s.sibling;if(!m?.awakened)return {ok:false,message:'No other mind is known.'};
 if(action==='sibling-inherited-end'){
  const c=m.agenda.inherited.find(c=>c.id===p.id);if(!m.fused||!c||c.status==='ended')return {ok:false,message:'No retained commitment awaits a decision.'};
  c.status='ended';c.effective=false;c.reason='You explicitly withdrew the joined body from this civic promise.';m.perspective.loyalty=clamp(m.perspective.loyalty-12,0,100);record(s,'broken-promise',c.reason);api.note?.(s,`${c.reason} Bracken remembers the disagreement; the civic benefit stops.`,'warning');return {ok:true};
 }
 if(m.fused)return {ok:false,message:'The joined body already holds these resources.'};
 if(action==='sibling-port-share'||action==='sibling-port-close'){
  const t=at(s,'orbital');
  if(action==='sibling-port-close'){const i=m.agenda.berths.findIndex(b=>b.siteId===t.id&&b.actorId==='player');if(i<0)return {ok:false,message:'You have granted no launch berth to withdraw.'};m.agenda.berths.splice(i,1);m.relation=clamp(m.relation-10,-100,100);record(s,'corridor','You withdraw Bracken’s paid launch berth; its next voyage must find another lawful route.');return {ok:true};}
  const reason=siblingPortReason(s);if(reason)return {ok:false,message:reason};const source=s.sites.filter(x=>own(s,x)&&x.neighbors.includes(t.id)&&x.biomass>=280).sort((a,b)=>b.biomass-a.biomass)[0];source.biomass-=100;m.spent+=100;t.biomass+=100;s.stats.gathered+=100;s.totalGathered+=100;m.agenda.berths.push({siteId:t.id,sourceId:source.id,actorId:'player',cost:100,at:s.elapsed});record(s,'corridor',`Bracken pays 100 biomass from ${source.name} to your launch port. You consent to its separate vessel using the existing orbital nursery; your body and its vessel retain their owners.`);api.note?.(s,m.agenda.history.at(-1).text,'story');return {ok:true};
 }
 if(action==='sibling-research-share'){
  const reason=researchReason(s,api);if(reason)return {ok:false,message:reason};const source=api.home(s),d=SIBLING_DISCOVERIES.find(x=>x.id===m.project.target),cost=Math.ceil(d.cost*.6);source.biomass-=cost;s.stats.spent+=cost;
  m.agenda.researchPact={projectId:m.project.id,discoveryId:d.id,sourceId:source.id,cost,startedAt:s.elapsed};record(s,'shared-research',`You fund ${cost} biomass of complementary laboratory work from ${source.name}; knowledge arrives only if Bracken completes its existing discovery.`);api.note?.(s,m.agenda.history.at(-1).text,'story');return {ok:true};
 }
 if(action==='sibling-research-compete'){
  if(m.project?.kind!=='research')return {ok:false,message:'Bracken has no funded research to compete with.'};
  if(m.agenda.history.some(h=>h.kind==='competition'&&h.text.includes(m.project.id)))return {ok:false,message:'This scientific competition is already declared.'};
  if(!api.researchPlayer)return {ok:false,message:'Use the Patterns laboratory to fund the independent discovery.'};
  const funded=api.researchPlayer(s,m.project.target);if(!funded.ok)return funded;
  record(s,'competition',`You will independently fund your answer to ${m.project.target} (${m.project.id}); neither laboratory receives the other’s result.`);api.note?.(s,m.agenda.history.at(-1).text);return {ok:true};
 }
 const source=api.home?.(s),target=s.sites.filter(t=>own(s,t)).sort((a,b)=>a.biomass-b.biomass)[0];if(!target)return {ok:false,message:'No surviving Bracken root can receive recovery provision.'};
 if(m.giftCooldown)return {ok:false,message:'Wait for the current provision transfer to settle.'};const reason=api.projectReason?.(s,120,source,0);if(reason)return {ok:false,message:reason};if(!source||source.biomass<120)return {ok:false,message:'Keep 120 biomass in the funding heart.'};
 source.biomass-=120;s.stats.spent+=120;target.biomass+=120;m.earned+=120;m.agenda.relief+=120;m.relation=clamp(m.relation+10,-100,100);m.giftCooldown=30;record(s,'recovery',`120 biomass moves from ${source.name} to ${target.name}; recovery remains Bracken’s own choice.`);api.note?.(s,m.agenda.history.at(-1).text);return {ok:true};
}
export function preserveSiblingCommitments(s){
 const a=s.sibling.agenda;for(const c of s.sibling.diplomacy.agreements.filter(c=>['active','suspended'].includes(c.status)))a.inherited.push({id:c.id,sourceId:c.sourceId,targetId:c.targetId,actorId:c.actorId,envoyId:c.envoyId,status:'active',effective:false,uptime:c.uptime,arrears:0,paid:0,received:0,reason:'The joined body must keep the existing named civic service.'});
 if(a.inherited.length)record(s,'fusion',`${a.inherited.length} civic commitments survive fusion with their exact source, partner and envoy. Consent joins bodies, not an erasure of promises.`);
 if(a.researchPact)settleResearchPact(s,false,{});
}
function inheritedTick(s,f,dt,api){
 for(const c of s.sibling.agenda.inherited.filter(x=>x.status!=='ended')){
  const source=at(s,c.sourceId),target=at(s,c.targetId),bank=s.campaign.factions[c.actorId],g=s.forces.groups.find(g=>g.id===c.envoyId),rate=f?.siteRates?.[source?.id];
  const ready=source?.owned&&!daughterAt(s,source)&&target?.owner===c.actorId&&!target.owned&&target.industry>0&&g?.actorId==='player'&&g.location.kind==='site'&&g.location.siteId===target.id&&!g.operationId&&g.readiness>=.35&&(rate?.maintenanceFactor??0)>=.999&&(rate?.service??0)>=.999;
  const demand=.025*dt,payment=.01*dt;c.effective=!!ready&&source.biomass>=demand&&bank.biomass>=payment;
  if(c.effective){source.biomass-=demand;bank.biomass-=payment;source.biomass+=payment;s.stats.spent+=demand;s.stats.gathered+=payment;s.totalGathered+=payment;bank.spent+=payment;c.paid+=demand;c.received+=payment;c.uptime+=dt;c.arrears=0;c.status='active';c.reason='';}
  else{c.arrears+=dt;c.status='suspended';c.reason='Restore the named source, paid service, civic partner and original local envoy.';s.sibling.perspective.loyalty=Math.max(0,s.sibling.perspective.loyalty-.008*dt);}
 }
}
export function siblingInheritedServiceDemand(s,siteId){return s.sibling?.fused?(s.sibling.agenda?.inherited||[]).filter(c=>c.sourceId===siteId&&c.status!=='ended').length:0;}
export function inheritedSiblingEffects(s,siteId){return s.sibling?.fused?(s.sibling.agenda?.inherited||[]).filter(c=>c.targetId===siteId&&c.status==='active'&&c.effective).length*.12:0;}
export function siblingAgendaView(s,api={}){const a=s.sibling.agenda,d=s.sibling.project?.kind==='research'?SIBLING_DISCOVERIES.find(x=>x.id===s.sibling.project.target):null;return {...structuredClone(a),outlook:SIBLING_OUTLOOKS[s.sibling.personality].name,portRelevant:s.sibling.discoveries.includes('stellar_navigation'),portReason:siblingPortReason(s),portShared:a.berths.some(b=>b.siteId==='orbital'&&b.actorId==='player'),research:d?{name:d.name,cost:Math.ceil(d.cost*.6),reason:researchReason(s,api),competeReason:api.researchPlayerReason?.(s,d.id)||''}:null,inherited:a.inherited.map(c=>({...c,sourceName:at(s,c.sourceId)?.name,targetName:at(s,c.targetId)?.name}))};}
export function restoreSiblingAgenda(raw,s,legacy=false){
 if(legacy)return createSiblingAgenda();const fail=()=>{throw new Error('Bracken’s continuing agenda is malformed.');},shape=(x,ks)=>{if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).length!==ks.length||ks.some(k=>!Object.hasOwn(x,k)))fail();},num=(x,max=1e12)=>{if(!Number.isFinite(x)||x<0||x>max)fail();},text=x=>{if(typeof x!=='string'||x.length>1000)fail();};
 shape(raw,Object.keys(createSiblingAgenda()));if(raw.version!==1||!Number.isSafeInteger(raw.serial))fail();num(raw.serial);num(raw.clock,30);num(raw.relief);num(raw.recovered);text(raw.intention);text(raw.motive);text(raw.fleetReason);
 if(!Array.isArray(raw.berths)||raw.berths.length>32||new Set(raw.berths.map(b=>b.siteId)).size!==raw.berths.length)fail();for(const b of raw.berths){shape(b,['siteId','sourceId','actorId','cost','at']);if(!at(s,b.sourceId)?.neighbors.includes(b.siteId)||b.actorId!=='player'&&!s.campaign.factions[b.actorId]||b.cost!==100)fail();num(b.at,s.elapsed);}
 if(!Array.isArray(raw.history)||raw.history.length>32||!Array.isArray(raw.inherited)||raw.inherited.length>32)fail();for(const h of raw.history){shape(h,['time','kind','text']);num(h.time,s.elapsed);text(h.kind);text(h.text);}
 if(raw.researchPact){const p=raw.researchPact;shape(p,['projectId','discoveryId','sourceId','cost','startedAt']);text(p.projectId);const d=SIBLING_DISCOVERIES.find(x=>x.id===p.discoveryId);if(!d||p.cost!==Math.ceil(d.cost*.6)||!at(s,p.sourceId))fail();num(p.startedAt,s.elapsed);}
 const ids=new Set();for(const c of raw.inherited){shape(c,['id','sourceId','targetId','actorId','envoyId','status','effective','uptime','arrears','paid','received','reason']);if(ids.has(c.id)||!at(s,c.sourceId)?.neighbors.includes(c.targetId)||!s.campaign.factions[c.actorId]||!/^g[1-9]\d*$/.test(c.envoyId)||!['active','suspended','ended'].includes(c.status)||typeof c.effective!=='boolean'||c.effective&&c.status!=='active')fail();ids.add(c.id);for(const k of ['uptime','arrears','paid','received'])num(c[k]);text(c.reason);}
 return structuredClone(raw);
}
export function validateSiblingAgendaLinks(s){
 const m=s.sibling;if(!m?.agenda)return;
 for(const c of m.agenda.inherited){const origin=m.diplomacy.agreements.find(a=>a.id===c.id);if(!m.fused||!origin||origin.status!=='ended'||['sourceId','targetId','actorId','envoyId'].some(k=>origin[k]!==c[k])||c.uptime+1e-8<origin.uptime||Math.abs(c.received-c.paid*.4)>1e-6)throw new Error('A retained sibling promise has no matching funded civic history.');}
}

/** Public institutional corridors are bought by Bracken, never borrowed from the player. */
export function siblingFleetAccess(s,siteId){
 const t=at(s,siteId);return !!t&&(s.sibling?.agenda?.berths||[]).some(b=>b.siteId===siteId&&(b.actorId==='player'?t.owned&&!daughterAt(s,t):b.actorId===t.owner&&!t.owned&&s.sibling.diplomacy.agreements.some(a=>a.actorId===b.actorId&&a.status==='active'&&a.effective)));
}
function buyFleetCorridor(s,api){
 const m=s.sibling,a=m.agenda,target=at(s,'orbital'),bank=s.campaign.factions[target.owner];
 if(!bank||a.berths.some(b=>b.siteId===target.id)||target.owned||daughterAt(s,target)||!m.knownSites.includes(target.id))return false;
 const accord=m.diplomacy.agreements.some(c=>c.actorId===target.owner&&c.status==='active'&&c.effective);if(!accord)return false;
 const source=s.sites.filter(t=>own(s,t)&&t.neighbors.includes(target.id)&&t.biomass>=280).sort((a,b)=>b.biomass-a.biomass)[0];if(!source)return false;
 source.biomass-=100;m.spent+=100;bank.biomass+=100;bank.earned+=100;a.berths.push({siteId:target.id,sourceId:source.id,actorId:target.owner,cost:100,at:s.elapsed});
 record(s,'corridor',`Bracken pays 100 biomass from ${source.name} for its own civic transit berth at ${target.name}. The named institution keeps its territory; passage depends on its continuing independent service accord.`);api.note?.(s,a.history.at(-1).text,'story');return true;
}
export function siblingFleetPlan(s,api={}){
 const m=s.sibling;if(m.fused||!api.fleetVessels||!api.fleetAction||!api.fleetQuote||!m.discoveries.includes('ark_design')||!m.discoveries.includes('void_adaptation'))return false;
 const a=m.agenda;if(buyFleetCorridor(s,api))return true;
 const vessels=api.fleetVessels(s,'sibling').filter(v=>v.lostAt===null);
 const issue=(action,p)=>{const quote=api.fleetQuote(s,action,{actorId:'sibling',...p},api);if(quote.reason){a.fleetReason=quote.reason;return false;}const result=api.fleetAction(s,action,{actorId:'sibling',...p},api);if(result.ok){a.fleetReason='';record(s,'fleet',`${action.replace('fleet-','')} ${result.vesselId||p.vesselId||''}${p.targetId?` toward ${at(s,p.targetId)?.name||p.targetId}`:''} uses Bracken’s own vessel and paid provision.`);}else a.fleetReason=result.message;return result.ok;};
 if(!vessels.length){
  const role='ark';
  for(const source of s.sites.filter(t=>own(s,t)&&t.organs.mobile_nursery).sort((a,b)=>b.biomass-a.biomass))if(issue('fleet-build',{siteId:source.id,role,reserve:180}))return true;
  return false;
 }
 const preferred=s.sites.filter(t=>t.act===5&&!t.lineage&&!t.owner&&!t.owned&&!t.population&&!t.industry&&m.knownSites.includes(t.id)).sort((x,y)=>m.personality==='cultivator'?y.regen-x.regen:y.feedstock-x.feedstock)[0];
 for(const vessel of vessels){
  const b=vessel.body;if(!b.built||b.voyage)continue;const current=at(s,b.location);if(!current)continue;
  if(current.act===5&&(current.id===preferred?.id||b.biomass<400)&&!current.owner&&!current.owned&&!current.lineage&&!current.population&&!current.industry){if(issue('fleet-found',{vesselId:vessel.id}))return true;}
  if(current.act===5&&own(s,current)){
   if(b.biomass>400&&issue('fleet-unload',{vesselId:vessel.id,amount:Math.floor(b.biomass-250),reserve:250}))return true;
   a.fleetReason='Its paid offworld heart is operating; the vessel retains an emergency reserve.';continue;
  }
  if(own(s,current)&&b.biomass<900&&current.biomass>300){const amount=Math.floor(Math.min(900-b.biomass,current.biomass-180));if(amount>0&&issue('fleet-load',{vesselId:vessel.id,amount,reserve:180}))return true;}
  const destination=s.campaign.act<5?at(s,'orbital'):preferred;
  if(!destination||!m.knownSites.includes(destination.id)){a.fleetReason='The paid vessel is waiting for an unclaimed surveyed destination or a negotiated civic berth.';continue;}
  if(destination.id===current.id){a.fleetReason='Its supplied launch berth is ready for a stellar journey.';continue;}
  const queue=[[current.id]],seen=new Set([current.id]);let path=null;
  while(queue.length){const trail=queue.shift(),node=at(s,trail.at(-1));if(node.id===destination.id){path=trail;break;}for(const id of node.neighbors){const t=at(s,id);if(!t||seen.has(id)||!m.knownSites.includes(id)||t.act>s.campaign.act||(t.owned||daughterAt(s,t)||t.lineage||t.owner&&t.owner!=='sibling')&&!siblingFleetAccess(s,id))continue;seen.add(id);queue.push([...trail,id]);}}
  if(path?.length>1&&b.biomass>=300){if(issue('fleet-voyage',{vesselId:vessel.id,targetId:path[1]}))return true;}
  else a.fleetReason=path?'Load actual provision before the next leg.':'Its independent route needs an honored civic transit berth or another surveyed destination.';
 }
 return false;
}

function siblingPortReason(s){const m=s.sibling,t=at(s,'orbital');if(!m?.awakened||m.fused||!m.discoveries.includes('stellar_navigation'))return 'Bracken must fund its own stellar navigation first.';if(!t.owned||daughterAt(s,t)||!t.structures.some(x=>x.id==='orbital_nursery'))return 'Operate an orbital nursery at a launch port under your own command.';if(m.agenda.berths.some(b=>b.siteId===t.id&&b.actorId==='player'))return 'Your paid launch berth is already shared.';if(!m.pact||m.relation<20)return 'Establish a trusted sibling pact before sharing a launch berth.';if(!s.sites.some(x=>own(s,x)&&x.neighbors.includes(t.id)&&x.biomass>=280))return 'Bracken needs an adjacent 100-biomass payment and its protected 180 reserve.';return '';}
