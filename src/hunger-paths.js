import { HUNGER_PAIRINGS, hungerSovereigntyReason } from './hunger-sovereignty.js';
import { HUNGER_SERVICES, hungerServicesView } from './hunger-services.js';
import { hungerSwarmView } from './hunger-swarm.js';
import { daughterAt, territorialAccess } from './governance.js';
import { fleetQuote } from './fleet.js';
import { PATH_JOURNEYS } from './hunger-paths-content.js';

// Paths owns promises and references, never material, project progress, or rewards.
const LIMIT=64, HISTORY=24, at=(s,id)=>s.sites?.find(t=>t.id===id), rows=s=>s.hungerPaths?.journeys||[];
const pairId=s=>`${s.hungerSovereignty?.strategy}-${s.hungerSovereignty?.government}`;
const pair=r=>HUNGER_PAIRINGS[r.pairId], content=r=>PATH_JOURNEYS[r.pairId];
const bad=message=>({ok:false,message}), good=message=>({ok:true,message});
const occupation=(s,id)=>(s.forces?.occupations||[]).find(o=>o.actorId==='player'&&o.siteId===id);
const agreement=(s,id)=>(s.governance?.agreements||[]).find(a=>a.id===id);
const member=(s,id)=>(s.campaign?.daughters||[]).find(d=>d.id===id);
const live=t=>t?.owned&&t.discovered&&t.health>0&&!t.ruined;
const serviceRows=s=>s.hungerServices?.jobs||[];
const swarmRows=s=>s.hungerSwarm?.jobs||[];
const incRows=s=>s.hungerIncorporation?.jobs||[];
const active=r=>!['released','failed'].includes(r.status);
const n=x=>Number.isFinite(x)?x:0;
const displayAmount=x=>n(x).toLocaleString('en-US',{maximumFractionDigits:2});
export function createHungerPaths(){return {version:1,serial:0,journeys:[]};}
function remember(s,r,kind,text){r.history.push({time:s.elapsed,kind,text});if(r.history.length>HISTORY)r.history.shift();}
function anchor(s,t,p){
 const o=occupation(s,t?.id),access=t&&territorialAccess(s,t);
 const compacts=(s.governance?.agreements||[]).filter(a=>a.kind==='daughter-compact'&&a.status==='active');
 const a=compacts.find(a=>{const d=member(s,a.participants?.find(id=>id!=='player'));return d?.status==='independent'&&d.holdings?.some(id=>(t?.neighbors||[]).includes(id));});
 return {owner:t?.owner||null,occupationAt:o?.establishedAt??null,civicId:o?.previousOwner||t?.owner||null,agreementId:p?.government==='commonwealth'?a?.id||null:access?.id||null,memberId:a?.participants?.find(id=>id!=='player')||null};
}
function scopeReason(s,r,api={}){
 const t=at(s,r.siteId),p=pair(r),b=r.bound;
 if(!live(t)||t.owner==='sibling'||daughterAt(s,t))return 'The named supporting body must remain alive and under your own authority.';
 if((t.owner||null)!==b.owner)return 'The named body has changed owner; its old promise cannot bind a successor.';
 if(api.authorityReason?.(s,t))return api.authorityReason(s,t);
 if(p.government==='dominion'&&(!(t.population>0)||occupation(s,t.id)?.establishedAt!==b.occupationAt||b.occupationAt===null))return 'Keep the original living subject and actual occupation; a government label grants no claim.';
 if(p.government==='partnership'&&(!(t.population>0)||!b.agreementId||agreement(s,b.agreementId)?.status!=='active'||occupation(s,t.id)))return 'Restore this civic institution’s exact access agreement and surviving independent population.';
 if(p.government==='commonwealth'){
  const d=member(s,b.memberId),a=agreement(s,b.agreementId);
  if(!d||d.status!=='independent'||a?.status!=='active'||!a.rights?.transit||!d.holdings.some(id=>t.neighbors?.includes(id)))return 'An adjacent independent daughter must retain her actual transit compact. Her bodies and reserves remain hers.';
 }
 if(p.strategy==='parasitism'&&p.government!=='commonwealth'&&(!(t.population>0)||!(t.industry>0)||!occupation(s,t.id)&&!territorialAccess(s,t)))return 'Choose a surviving productive host with an actual occupation or civic access agreement.';
 return '';
}
function openReason(s,id,siteId,api){
 if(s.ending||s.event)return 'Resolve the current moment before opening a path.';
 if(id!==pairId(s)||!HUNGER_PAIRINGS[id])return 'Open a situation from your actual current feeding strategy and government.';
 if((s.campaign?.act||1)<2)return 'Establish a second heart first.';
 if(rows(s).length>=LIMIT)return 'The path record is full.';
 if(rows(s).some(r=>r.pairId===id&&r.siteId===siteId))return 'This place already remembers this path. Continue its existing situation.';
 const t=at(s,siteId),r={pairId:id,siteId,bound:anchor(s,t,HUNGER_PAIRINGS[id])};return scopeReason(s,r,api);
}
const option=(id,label,action,payload,cost,duration,detail,reason='')=>({id,label,action,payload,cost,duration,detail,reason});
function serviceOption(s,r,kind,choice,api){
 const view=hungerServicesView({...s,selectedSite:r.siteId},api),d=view.offers.find(x=>x.id===kind);
 let reason=d?.disabledReason||'';
 const floor=pair(r).government==='dominion'?160:0;
 if(floor&&n(s.campaign?.factions?.[r.bound.civicId]?.biomass)<floor)reason='Restore 160 biomass in this subject’s real civic treasury before promising its survival reserve.';
 return option(choice,kind==='carbon'?'Fund protected living ground':'Guarantee public water','life-hunger-service-build',{siteId:r.siteId,kind},d?.cost||0,d?.duration||0,`${d?.description||''} This named body stays protected against consumption and stripping until you explicitly withdraw the promise. ${floor?'Tribute actions covered by this promise must leave 160 civic biomass.':''}`,reason);
}
function nativeOptions(s,r,api={}){
 const p=pair(r),t=at(s,r.siteId),out=[];
 if(p.strategy==='cultivation')return [serviceOption(s,r,'carbon','protect',api),serviceOption(s,r,'water','guarantee',api)];
 if(p.strategy==='parasitism'){
  if(p.government==='commonwealth'){
   const d=member(s,r.bound.memberId),home=api.home?.(s),why=!d?'The compact’s independent daughter is unavailable.':!home?'The ordinary paying heart is unavailable.':home.biomass<120?'Keep 120 biomass at your paying heart.':'';
   return [option('support','Fund the contributing daughter’s own work','daughter-gift',{id:d?.id,amount:120},120,0,'120 biomass becomes her property. Keep the compact and wait for her actual independent project spending, or later end its contribution and passage rights.',why)];
  }
  if(p.government==='dominion')return [20,100].map(amount=>option(`quota-${amount}`,amount===20?'Limit tribute to 20 per cycle':'Require 100 per cycle','life-hunger-policy-quota',{siteId:t.id,amount},30,45,`Existing terms remain until supplied administration finishes. The first actual payment, arrears, and living civic treasury determine the consequence.`,hungerSovereigntyReason(s,'life-hunger-policy-quota',{siteId:t.id,amount},api)));
  return [15,35].map(extraction=>option(`terms-${extraction}`,extraction===15?'Propose a protected host share':'Propose a larger serviced share','dominion-terms',{siteId:t.id,terms:{extraction,service:extraction===15?'generous':'steady',autonomy:occupation(s,t.id)?'local':'independent'}},30,45,'Civic owners can counter or refuse. Exact accepted compensation is shown before payment; native service costs and extraction caps remain binding.'));
 }
 if(p.strategy==='migratory'){
  out.push(serviceOption(s,r,t.population>0?'water':'carbon','return-body',api));out[0].label='Fund a maintained return body';
  for(const v of s.fleet?.vessels||[]){
   if(v.ownerId!=='player'||v.controllerId!=='player'||v.body?.location!==t.id||!v.body?.built)continue;
   const cohorts=(s.settlements?.cohorts||[]).filter(c=>c.vesselId===v.id&&c.location==='ark'&&c.count>0);
   for(const targetId of t.neighbors||[]){if(!at(s,targetId)?.discovered)continue;const payload={vesselId:v.id,targetId},q=fleetQuote(s,'fleet-voyage',payload,api);
    out.push(option(`voyage:${v.id}:${targetId}`,`Carry the passengers to ${at(s,targetId).name}`,'fleet-voyage',payload,q.cost,q.duration,'Named passengers keep their census and identity. The actual vessel pays fuel and provisions; this voyage grants no destination title.',q.reason||((s.fleet?.convoys||[]).some(c=>c.vesselIds.includes(v.id))?'Detach this vessel from its convoy before making this individual passenger promise.':'')||(!cohorts.length?'Embark actual passenger cohorts first.':'')));
   }
  }return out;
 }
 if(p.strategy==='conversion'){
  const target=at(s,s.selectedSite),sw=hungerSwarmView(s,api)?.options.find(o=>o.kind==='convert');
  const rights=!live(target)||daughterAt(s,target)?'Select native ground in a living body under your own command.':target.population>0?'This finite-ground choice preserves inhabited communities: select another, uninhabited body.':'';
  out.push(option('ground','Convert finite native ground','life-hunger-swarm-convert',{siteId:target?.id},sw?.quote?.cost||60,sw?.quote?.duration||120,'Actual finite feedstock is consumed at the native yield. Existing civic and daughter rights are still binding; this is not civilian incorporation.',rights||sw?.disabledReason||(!sw?'The finite-ground action is unavailable.':'')));
  const iv=api.hungerIncorporationView?.(s,api),local=iv?.sites?.find(x=>x.id===r.siteId);
  if(iv){
   for(const institution of local?.institutions||[])out.push(option(`petition:${institution.id}`,'Request consent for one living incorporation','life-incorporation-petition',{siteId:r.siteId,institutionId:institution.id,count:1},20,30,'A paid petition asks the actual civic institution. A later decision and a separately paid, maintained living batch are required.',local.reason||institution.reason));
   const fq=api.hungerIncorporationFeedQuote?.(s,t)||local?.feedQuote;
   if(['unified','dominion'].includes(p.government)&&fq)out.push(option('feed',`Consume ${fq.count} actual residents`,'life-incorporation-feed',{siteId:r.siteId,count:fq.count,confirm:true},fq.cost,fq.duration,`Irreversible deaths of ${fq.count} actual residents, recorded by the native census and life account. Native processing would yield ${fq.yield} fictional game biomass; these residents cannot also remain in a living batch.`,local?.forceReason||fq.reason||(!local?'Choose a valid population pool.':'')));
   if(['unified','dominion'].includes(p.government))out.push(option('forced','Force one resident into maintained incorporation','life-incorporation-incorporate',{siteId:r.siteId,count:1,mode:'forced',confirm:true},100,90,'Irreversible coercion of one actual resident. Requires real occupation or the native unified-rule authority; damages the real relationship or resistance. Living support remains payable.',local?.forceReason||(!local?'Choose a valid population pool.':'')));
  }
  return out;
 }
 return out;
}
function latest(s,system,id){if(system==='service')return serviceRows(s).find(j=>j.id===id);if(system==='swarm')return swarmRows(s).find(j=>j.id===id);if(system==='incorporation')return incRows(s).find(j=>j.id===id);if(system==='quota')return s.hungerSovereignty?.tributes?.[id];if(system==='terms')return s.dominion?.jobs?.find(j=>j.id===id);return null;}
function observeReceipt(s,r,f={}){
 const e=r.receipt;if(!e)return {ready:false,broken:false,text:r.proposal?.system==='incorporation'?'The civic petition is paid. An actual decision and a separately funded living batch are still required.':r.proposal?.system==='terms'?'The civic proposal is not paid. Review its exact counterterms before accepting.':'No paid commitment yet.'};
 const scope=scopeReason(s,r);if(scope)return {ready:false,broken:true,text:scope};
 if(e.system==='service'){
  const j=latest(s,e.system,e.id),d=HUNGER_SERVICES.find(d=>d.id===e.kind),floor=r.floor;
  if(floor&&n(s.campaign?.factions?.[r.bound.civicId]?.biomass)<floor)return {ready:false,broken:true,text:`The named civic treasury fell below its promised ${floor} biomass. No money was invented to repair it.`};
  return {ready:j?.status==='active'&&j.processed-j.released>=e.goal,broken:!j||['lost','ended'].includes(j.status)||(r.fulfilledAt!==null&&j.status!=='active'),text:j?`${j.processed-j.released} ${d?.unit||'native service units'} remain; ${j.paidUpkeep} biomass upkeep paid. ${j.reason||''}`:'The original service receipt is missing.'};
 }
 if(e.system==='quota'){
  const q=latest(s,e.system,e.id),collecting=s.hungerSovereignty?.government==='dominion';return {ready:collecting&&!!q?.active&&!q.pending&&q.amount===e.amount&&q.cycles>e.before&&q.paid>e.baseline&&q.arrears===0,broken:!collecting||!q||!q.active&&!q.pending||q.arrears>0,text:!collecting?'The original paid quota is retained, but collection is suspended outside Living Dominion.':q?`${displayAmount(q.paid-e.baseline)} kg actually remitted since funding; ${displayAmount(q.arrears)} kg overdue; civic reserve ${displayAmount(s.campaign?.factions?.[q.civicId]?.biomass)} kg.`:'The original tribute record is unavailable.'};
 }
 if(e.system==='terms'){
  const region=s.dominion?.regions?.[r.siteId],job=latest(s,e.system,e.id),terms=e.terms,match=region&&['service','extraction','autonomy'].every(k=>region[k]===terms[k]);
  const ready=!job&&region?.termsAt>e.startedAt&&match&&!region.serviceBreached&&(region.sustained>0||region.repairSeconds>0);
  return {ready,broken:!job&&(!match||!(region?.termsAt>e.startedAt)||region?.serviceBreached),text:job?'The exact funded terms are still under supplied administration.':`Actual extraction ${region?.extraction??0}%; ${region?.service||'no'} services; ${region?.serviceArrears||0} service arrears.`};
 }
 if(e.system==='daughter'){
  const d=member(s,e.id),project=e.project,t=project&&at(s,project.kind==='expand'?project.target:project.siteId);
  const present=project&&d&&(project.kind==='research'?d.discoveries.includes(project.target):live(t)&&d.holdings.includes(t.id)&&(project.kind==='expand'||n(t.organs?.[project.target])>project.before));
  return {ready:!!present,broken:!d||d.status!=='independent'||r.fulfilledAt!==null&&!present,text:d?`${Math.max(0,d.spent-e.before)} biomass spent by ${d.name} since the 120-biomass transfer. ${present?'Her newly funded knowledge or living anatomy survives under her own authority.':project?'Her observed paid project has not yet produced its surviving result.':'Waiting to observe her own new paid project.'}`:'The original independent recipient is unavailable.'};
 }
 if(e.system==='voyage'){
  const v=s.fleet?.vessels?.find(v=>v.id===e.id),cohorts=e.cohorts.map(id=>(s.settlements?.cohorts||[]).find(c=>c.id===id));
  const alive=cohorts.every(c=>c&&c.location!=='lost'&&c.count>0),arrived=v?.body?.location===e.targetId&&!v.body.voyage&&alive;
  return {ready:!!arrived,broken:!v?.body?.built||!alive,text:arrived?'The original paid vessel reached the named shore and its recorded passenger cohorts survive.':!alive?'A recorded passenger cohort was lost. Arrival cannot erase that consequence.':'The original passengers are still committed to their actual passage.'};
 }
 if(e.system==='swarm'){
  const j=latest(s,e.system,e.id),territory=s.hungerSwarm?.territories?.find(t=>t.siteId===e.siteId);
  return {ready:j?.status==='complete'&&j.processed>0&&territory?.status==='active',broken:!j||['lost','cancelled'].includes(j.status)||territory?.status==='lost',text:j?`${j.processed} native feedstock actually processed; ${j.yielded} credited by the finite feeding ledger. Native living territory: ${territory?.status||'absent'}.`:'The original finite-ground receipt is missing.'};
 }
 if(e.system==='incorporation'){
  const j=latest(s,e.system,e.id),batch=s.hungerIncorporation?.batches?.find(b=>b.sourceJobId===e.id);
  if(e.kind==='feed')return {ready:j?.status==='complete',broken:!j||['lost','cancelled'].includes(j.status),text:j?.status==='complete'?`${j.count} actual resident(s) consumed. Their loss is permanent in the native census and life account.`:'The paid destructive feeding order has not completed.'};
  return {ready:j?.status==='complete'&&batch?.status==='supported'&&batch.count>0,broken:!j||['lost','cancelled'].includes(j.status)||!!batch&&batch.status!=='supported',text:batch?`${batch.count} actual incorporated resident(s); living support ${batch.status}. ${batch.coercive?'The coercion remains in their history.':''}`:'No supported living batch has yet been produced by this exact job.'};
 }
 return {ready:false,broken:true,text:'The paid native receipt type is unavailable.'};
}
function currentOptions(s,r,api={}){
 if(['released','failed'].includes(r.status))return [];
 if(r.proposal){
  if(r.proposal.system==='terms'){
   const o=s.dominion?.offers?.find(o=>o.id===r.proposal.id);
   if(!o)return [];
   return [option('accept','Fund these exact civic terms','dominion-accept',{id:o.id},30+o.compensation,o.duration,`${o.terms.extraction}% extraction, ${o.terms.service} services, ${o.terms.autonomy} administration; ${o.compensation} compensation goes to this civic owner on completion. ${o.reason}`,o.status!=='offered'||o.response==='refuse'?'The institution has not offered fundable terms.':'')];
  }
  const j=incRows(s).find(j=>j.id===r.proposal.id),decision=s.hungerIncorporation?.decisions?.find(d=>d.sourceJobId===r.proposal.id);
  if(!decision)return [];
  return [option('incorporate','Fund the specifically consented living incorporation','life-incorporation-incorporate',{siteId:r.siteId,count:decision.count,decisionId:decision.id},100,90,'The actual consenting resident stays alive in maintained tissue. The local civic decision expires and is rechecked by the native incorporation system.',s.elapsed>decision.expiresAt?'The exact decision expired; the old petition remains paid history.':j?.status!=='complete'?'The institution’s paid deliberation has not finished.':'')];
 }
 if(!r.receipt)return nativeOptions(s,r,api);
 if(r.receipt.system==='quota'){
  const q=latest(s,'quota',r.siteId),amount=Math.min(100,n(q?.arrears));return [option('relief','Forgive actual unpaid tribute','life-hunger-policy-relief',{siteId:r.siteId,amount},0,0,`${amount} actual arrears are forgiven; no material is created.`,amount<=0?'There are no real arrears to forgive.':hungerSovereigntyReason(s,'life-hunger-policy-relief',{siteId:r.siteId,amount},api)),option('end-quota','End future collection','life-hunger-policy-end-quota',{siteId:r.siteId},0,0,'Future collection ends. Prior paid receipts and real arrears remain.',hungerSovereigntyReason(s,'life-hunger-policy-end-quota',{siteId:r.siteId},api))];
 }
 if(r.receipt.system==='daughter')return [option('end-compact','End the contribution and passage compact','agreement-terminate',{id:r.bound.agreementId},0,0,'The real compact ends: voluntary contributions and its transit rights stop. Her gift and independently paid work remain hers.',agreement(s,r.bound.agreementId)?.status!=='active'?'This compact is no longer active.':'')];
 return [];
}
function snapshot(s,o){return {services:new Set(serviceRows(s).map(j=>j.id)),swarm:new Set(swarmRows(s).map(j=>j.id)),inc:new Set(incRows(s).map(j=>j.id)),terms:new Set((s.dominion?.jobs||[]).map(j=>j.id)),daughterSpent:member(s,o.payload.id)?.spent||0,quotaCycles:s.hungerSovereignty?.tributes?.[o.payload.siteId]?.cycles||0,quotaPaid:s.hungerSovereignty?.tributes?.[o.payload.siteId]?.paid||0,cohorts:(s.settlements?.cohorts||[]).filter(c=>c.vesselId===o.payload.vesselId&&c.location==='ark'&&c.count>0).map(c=>c.id)};}
function bindReceipt(s,r,o,b,result){
 const base={system:'',id:'',siteId:o.payload.siteId||r.siteId,kind:'',cost:o.cost,startedAt:s.elapsed};
 let j;
 if(o.action==='life-hunger-service-build'){
  j=serviceRows(s).find(j=>!b.services.has(j.id)&&j.siteId===r.siteId&&j.kind===o.payload.kind);if(!j)return false;
  r.receipt={...base,system:'service',id:j.id,kind:j.kind,goal:j.kind==='water'?300:30};r.protected=true;r.floor=pair(r).government==='dominion'?160:0;
 }else if(o.action==='dominion-terms'&&result.offerId){r.proposal={system:'terms',id:result.offerId};r.status='offered';remember(s,r,'proposal',result.message);return true;
 }else if(['dominion-accept','dominion-terms'].includes(o.action)){
  j=s.dominion?.jobs?.find(j=>!b.terms.has(j.id)&&j.siteId===r.siteId);if(!j)return false;
  r.receipt={...base,system:'terms',id:j.id,kind:'terms',cost:j.cost,terms:{...j.terms}};r.proposal=null;
 }else if(o.action==='life-hunger-policy-quota')r.receipt={...base,system:'quota',id:r.siteId,kind:'quota',amount:o.payload.amount,before:b.quotaCycles,baseline:b.quotaPaid};
 else if(o.action==='daughter-gift')r.receipt={...base,system:'daughter',id:o.payload.id,kind:'gift',before:b.daughterSpent,project:null};
 else if(o.action==='fleet-voyage')r.receipt={...base,system:'voyage',id:o.payload.vesselId,kind:'passage',targetId:o.payload.targetId,cohorts:b.cohorts};
 else if(o.action==='life-hunger-swarm-convert'){
  j=swarmRows(s).find(j=>!b.swarm.has(j.id)&&j.siteId===o.payload.siteId&&j.kind==='convert');if(!j)return false;r.receipt={...base,system:'swarm',id:j.id,kind:'convert'};
 }else if(o.action.startsWith('life-incorporation-')){
  j=incRows(s).find(j=>!b.inc.has(j.id)&&j.siteId===r.siteId);if(!j)return false;
  if(j.kind==='petition'){r.proposal={system:'incorporation',id:j.id};r.status='petitioning';r.stage=1;r.choice=o.id;remember(s,r,'petition','20 biomass funded a real civic deliberation; no resident is yet incorporated.');return true;}
  r.receipt={...base,system:'incorporation',id:j.id,kind:j.kind};r.proposal=null;
 }else return false;
 r.choice=o.id;r.stage=1;r.status='funded';remember(s,r,'funded',`${o.label}: ${r.receipt.cost} biomass paid through ${o.action}. ${content(r).perspective.funded}`);return true;
}
/** Pure guard: root must call for ordinary commands as well as Paths commands. */
export function hungerPathsReason(s,action,p={}){
 if(typeof action!=='string'||action.startsWith('life-path-'))return '';
 const id=p.siteId||p.sourceId||s.selectedSite;
 for(const r of rows(s).filter(r=>active(r)&&r.protected)){
  if(r.siteId!==id)continue;
  if(['dominion-consume','mobility-strip','molt','ark-mobilize','fleet-mobilize','strategic-withdrawal','life-hunger-swarm-convert','life-hunger-swarm-harvest','life-hunger-swarm-assimilate','life-hunger-swarm-breach','life-hunger-marine-harvest','life-hunger-marine-convert'].includes(action)||action==='event'&&p.id==='city_crisis'&&p.choice==='consume')return `${pair(r).name}: this named return or service body is promised to its beneficiaries. Explicitly withdraw that promise before consuming or stripping it; the broken promise remains recorded.`;
  if(r.floor&&['life-hunger-policy-quota','life-hunger-policy-enforce'].includes(action)){
   const q=s.hungerSovereignty?.tributes?.[id],amount=action.endsWith('enforce')?n(q?.arrears):n(p.amount),treasury=n(s.campaign?.factions?.[r.bound.civicId]?.biomass);
   if(treasury-amount<r.floor)return `This promise protects ${r.floor} biomass in the actual civic treasury; the proposed collection would cross that floor.`;
  }
 }
 return '';
}
export function hungerPathsAction(s,action,p={},api={}){
 if(typeof action!=='string'||!action.startsWith('life-path-'))return null;
 if(!s.hungerPaths)return bad('The Paths record is unavailable.');
 if(s.ending||s.event)return bad('Resolve the current moment first.');
 if(action==='life-path-open'){
  const id=p.pairId||pairId(s),siteId=p.siteId||s.selectedSite,why=openReason(s,id,siteId,api);if(why)return bad(why);
  const t=at(s,siteId),r={id:`path-${++s.hungerPaths.serial}`,pairId:id,siteId,bound:anchor(s,t,HUNGER_PAIRINGS[id]),openedAt:s.elapsed,stage:0,status:'open',choice:null,receipt:null,proposal:null,protected:false,floor:0,fulfilledAt:null,history:[]};rows(s).push(r);
  remember(s,r,'opening',`${content(r).opening} At ${t.name}: ${displayAmount(t.population)} residents, ${displayAmount(t.industry)} industry, ${displayAmount(t.feedstock)} kg of finite feedstock and ${displayAmount(t.biomass)} kg stored in your local body.`);return good('A local situation is open; no material was spent.');
 }
 const r=rows(s).find(r=>r.id===p.id);if(!r)return bad('Choose a remembered path.');
 if(action==='life-path-release'){
  if(!active(r))return bad('This promise is already closed.');
  r.status='released';r.protected=false;remember(s,r,'withdrawal','You explicitly withdraw this path promise. Paid projects and native contracts keep their own obligations; their costs, people and old consequences remain.');return good('The path promise is withdrawn and remembered.');
 }
 if(action==='life-path-renew'){
  if(r.status!=='interrupted')return bad('This promise is not awaiting a response to interruption.');
  const evidence=observeReceipt(s,r,api.hungerPathsFrame?.(s)||{});if(!evidence.ready)return bad(evidence.text);
  r.status='fulfilled';r.stage=2;r.fulfilledAt??=s.elapsed;remember(s,r,'renewed','You renew the interrupted promise against its restored, actually maintained native asset.');return good('The repaired promise is active again.');
 }
 if(action!=='life-path-choose')return bad('Choose an available path instruction.');
 const why=scopeReason(s,r,api);if(why)return bad(why);
 if(!r.receipt&&!r.proposal&&r.pairId!==pairId(s))return bad('This unfunded situation belongs to an earlier policy. Return to that pair before making a new commitment.');
 const o=currentOptions(s,r,api).find(o=>o.id===p.choice);if(!o)return bad('That path choice is no longer available.');if(o.reason)return bad(o.reason);
 if(o.payload.confirm&&p.confirm!==true)return bad('Explicitly confirm this irreversible civilian action; a real resident and civic relationship will be affected.');
 if(o.payload.confirm&&(p.count!==o.payload.count||p.maxCost!==o.cost))return bad('The exact civilian count or processing cost changed. Review the current irreversible choice before confirming.');
 if(p.maxCost!==undefined&&(!Number.isFinite(p.maxCost)||o.cost>p.maxCost))return bad('The current native cost exceeds the reviewed amount. Review the updated choice.');
 if(!api.command)return bad('The ordinary command gateway is unavailable.');
 const b=snapshot(s,o),result=api.command(s,o.action,o.payload);if(!result?.ok)return result||bad('The ordinary action did not complete.');
 if(['relief','end-quota','end-compact'].includes(o.id)){
  remember(s,r,o.id,o.detail);if(o.id!=='relief'){r.status='released';r.protected=false;}return result;
 }
 if(!bindReceipt(s,r,o,b,result)){r.status='failed';remember(s,r,'receipt-missing',`The native command ${o.action} succeeded, but did not expose its expected receipt. No path achievement was granted.`);return good('The ordinary action succeeded; its path evidence could not be verified.');}
 return good(result.message||o.detail);
}
export function hungerPathsTick(s,f={},dt=0,api={}){
 if(!s.hungerPaths||s.ending)return;
 for(const r of rows(s).filter(active)){
  if(!r.receipt)continue;
  if(r.receipt.system==='daughter'&&!r.receipt.project){const d=member(s,r.receipt.id),p=d?.project;if(p&&d.spent>r.receipt.before){r.receipt.project={kind:p.kind,target:p.target,siteId:p.siteId,cost:p.cost,before:p.kind==='research'?Number(d.discoveries.includes(p.target)):p.kind==='expand'?Number(d.holdings.includes(p.target)):n(at(s,p.siteId)?.organs?.[p.target])};remember(s,r,'daughter-funded',`${d.name} committed ${p.cost} from her own reserve to ${p.kind} ${p.target}.`);}}
  const e=observeReceipt(s,r,f);
  if(e.broken&&r.status!=='interrupted'){
   r.status='interrupted';remember(s,r,'interrupted',`${content(r).perspective.interrupted} ${e.text}`);api.note?.(s,`${pair(r).name}: ${e.text}`,'warning');
  }else if(e.ready&&r.status==='funded'){
   r.stage=2;r.status='fulfilled';r.fulfilledAt=s.elapsed;remember(s,r,'fulfilled',`${content(r).perspective.fulfilled} ${e.text}`);api.note?.(s,`${pair(r).name}: a real paid undertaking now supports its promise.`,'story');
  }
 }
}
export function hungerPathsView(s,api={},f={}){
 const id=pairId(s),p=HUNGER_PAIRINGS[id],selected=at(s,s.selectedSite);
 return {visible:!!p||rows(s).length>0,current:p?{id,name:p.name,siteId:selected?.id,siteName:selected?.name,reason:openReason(s,id,selected?.id,api)}:null,journeys:rows(s).map(r=>({id:r.id,pairId:r.pairId,name:pair(r).name,signature:content(r).signature,siteName:at(s,r.siteId)?.name,stage:r.stage,status:r.status,stageText:content(r).stages[r.stage],perspective:content(r).perspective,consequence:content(r).consequence,protected:r.protected,floor:r.floor,receipt:r.receipt?structuredClone(r.receipt):null,evidence:observeReceipt(s,r,f).text,scopeReason:scopeReason(s,r,api),history:structuredClone(r.history),choices:currentOptions(s,r,api).map(o=>({...o,reason:o.reason||scopeReason(s,r,api)||(!api.command?'The ordinary command gateway is unavailable.':'')})),renewReason:r.status==='interrupted'?(observeReceipt(s,r,f).ready?'':observeReceipt(s,r,f).text):null}))};
}
export function hungerPathsHistory(s){return rows(s).flatMap(r=>r.history.filter(h=>['fulfilled','interrupted','renewed','withdrawal','relief','end-quota','end-compact'].includes(h.kind)).map(h=>`${pair(r).name} at ${at(s,r.siteId)?.name}: ${h.text}`));}
export function restoreHungerPaths(raw,s,legacy=false){
 if(legacy)return createHungerPaths();
 const fail=()=>{throw new Error('Path promise memory is malformed.');};
 const shape=(o,keys)=>{if(!o||Object.getPrototypeOf(o)!==Object.prototype||Object.keys(o).sort().join()!==keys.slice().sort().join())fail();};
 const number=(x,max=1e12)=>{if(!Number.isFinite(x)||x<0||x>max)fail();};
 const text=(x,max=1600)=>{if(typeof x!=='string'||x.length>max)fail();};
 shape(raw,['version','serial','journeys']);if(raw.version!==1||!Number.isSafeInteger(raw.serial)||raw.serial<0||raw.serial>LIMIT||!Array.isArray(raw.journeys)||raw.journeys.length!==raw.serial)fail();
 const ids=new Set(),places=new Set(),proofs=new Set();
 for(const r of raw.journeys){
  shape(r,['id','pairId','siteId','bound','openedAt','stage','status','choice','receipt','proposal','protected','floor','fulfilledAt','history']);
  const serial=Number(r.id?.match(/^path-(\d+)$/)?.[1]);if(!serial||serial>raw.serial||ids.has(r.id)||!Object.hasOwn(HUNGER_PAIRINGS,r.pairId)||!at(s,r.siteId))fail();ids.add(r.id);
  const key=`${r.pairId}:${r.siteId}`;if(places.has(key))fail();places.add(key);
  number(r.openedAt,s.elapsed);if(![0,1,2].includes(r.stage)||!['open','offered','petitioning','funded','fulfilled','interrupted','released','failed'].includes(r.status)||typeof r.protected!=='boolean'||![0,160].includes(r.floor))fail();
  if(r.choice!==null)text(r.choice,160);
  shape(r.bound,['owner','occupationAt','civicId','agreementId','memberId']);for(const k of ['owner','civicId','agreementId','memberId'])if(r.bound[k]!==null)text(r.bound[k],160);if(r.bound.occupationAt!==null)number(r.bound.occupationAt,r.openedAt);
  if(r.fulfilledAt!==null){number(r.fulfilledAt,s.elapsed);if(r.fulfilledAt<r.openedAt||r.stage!==2)fail();}else if(r.stage===2||r.status==='fulfilled')fail();
  if(r.status==='open'&&(r.stage!==0||r.receipt||r.proposal)||['funded','fulfilled','interrupted'].includes(r.status)&&!r.receipt)fail();
  if(!Array.isArray(r.history)||r.history.length<1||r.history.length>HISTORY)fail();let prior=r.openedAt;
  for(const h of r.history){shape(h,['time','kind','text']);number(h.time,s.elapsed);if(h.time<prior)fail();prior=h.time;text(h.kind,40);text(h.text);}
  if(r.proposal){shape(r.proposal,['system','id']);text(r.proposal.id,160);if(!['terms','incorporation'].includes(r.proposal.system)||r.receipt)fail();const j=r.proposal.system==='terms'?s.dominion?.offers?.find(o=>o.id===r.proposal.id):incRows(s).find(j=>j.id===r.proposal.id);if(!j||j.siteId!==r.siteId)fail();}
  if(r.receipt){
   const e=r.receipt,extra={service:['goal'],quota:['amount','before','baseline'],terms:['terms'],daughter:['before','project'],voyage:['targetId','cohorts'],swarm:[],incorporation:[]};if(!Object.hasOwn(extra,e.system))fail();
   shape(e,['system','id','siteId','kind','cost','startedAt',...extra[e.system]]);text(e.id,160);text(e.kind,80);if(!at(s,e.siteId))fail();number(e.cost);number(e.startedAt,s.elapsed);if(e.startedAt<r.openedAt)fail();
   const ref=e.system+':'+e.id+':'+e.startedAt;if(proofs.has(ref))fail();proofs.add(ref);
   if(e.system==='service'||e.system==='swarm'||e.system==='incorporation'){
    const j=latest(s,e.system,e.id);if(!j||j.siteId!==e.siteId||j.kind!==e.kind||j.cost!==e.cost||j.startedAt!==e.startedAt)fail();
    if(e.system==='service'){if(!['carbon','water'].includes(e.kind)||e.goal!==(e.kind==='water'?300:30))fail();if(r.stage===2&&j.processed<e.goal)fail();}
    if(e.system==='swarm'&&(e.kind!=='convert'||r.stage===2&&j.processed<=0))fail();
    if(e.system==='incorporation'&&(!['incorporate','feed'].includes(e.kind)||r.stage===2&&(j.status!=='complete'||e.kind==='incorporate'&&!s.hungerIncorporation?.batches?.some(b=>b.sourceJobId===j.id))))fail();
   }
   if(e.system==='quota'){if(e.id!==r.siteId||e.cost!==30||![20,100].includes(e.amount))fail();for(const k of ['before','baseline'])number(e[k]);const q=latest(s,'quota',e.id);if(!q||e.before>q.cycles||e.baseline>q.paid||r.stage===2&&(q.cycles<=e.before||q.paid<=e.baseline))fail();}
   if(e.system==='terms'){shape(e.terms,['service','extraction','autonomy']);if(!['basic','steady','generous'].includes(e.terms.service)||![0,15,35,65].includes(e.terms.extraction)||!['command','local','independent'].includes(e.terms.autonomy)||e.cost<30)fail();}
   if(e.system==='daughter'){number(e.before);if(!member(s,e.id)||e.id!==r.bound.memberId||e.cost!==120||r.stage===2&&!e.project)fail();if(e.project){shape(e.project,['kind','target','siteId','cost','before']);if(!['build','expand','research'].includes(e.project.kind)||!at(s,e.project.siteId))fail();text(e.project.target,160);number(e.project.cost);number(e.project.before);}}
   if(e.system==='voyage'){if(!at(s,e.targetId)||!s.fleet?.vessels?.some(v=>v.id===e.id)||!Array.isArray(e.cohorts)||!e.cohorts.length||e.cohorts.length>1000||new Set(e.cohorts).size!==e.cohorts.length)fail();for(const id of e.cohorts)if(!s.settlements?.cohorts?.some(c=>c.id===id))fail();}
  }
  if(r.protected&&(!r.receipt||r.receipt.system!=='service'||['released','failed'].includes(r.status)))fail();
  if(r.floor&&(pair(r).government!=='dominion'||r.receipt?.system!=='service'))fail();
 }
 return structuredClone(raw);
}
/** Native tribute collection should max this with its existing treasury floor. */
export function hungerPathsTreasuryFloor(s,site){
 const id=typeof site==='string'?site:site?.id,t=at(s,id),o=occupation(s,id);
 return rows(s).filter(r=>r.siteId===id&&active(r)&&r.protected&&r.floor&&(t?.owner||null)===r.bound.owner&&o?.establishedAt===r.bound.occupationAt).reduce((floor,r)=>Math.max(floor,r.floor),0);
}

/** Narrow read-only adapter for an already identified journey. Does not scan or
 * choose another place, mutate state, or simulate any command. */
export function hungerPathsJourneyView(s,id,api={},f={}) {
 const r=rows(s).find(r=>r.id===id);if(!r)return null;
 const evidence=observeReceipt(s,r,f);
 return {id:r.id,pairId:r.pairId,siteId:r.siteId,status:r.status,receipt:r.receipt?structuredClone(r.receipt):null,scopeReason:scopeReason(s,r,api),evidence:{...evidence},releaseReason:active(r)?'':'This promise is already closed.',renewReason:r.status!=='interrupted'?'This promise is not awaiting a response to interruption.':evidence.ready?'':evidence.text,choices:currentOptions(s,r,api).map(o=>({...o,payload:structuredClone(o.payload),reason:o.reason||scopeReason(s,r,api)||(!api.command?'The ordinary command gateway is unavailable.':'')}))};
}
