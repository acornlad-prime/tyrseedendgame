import { ORGANS } from './content.js';
import { anatomyBuildReason } from './anatomy.js';
import { territorialAccess, daughterAt, agreementAccess, centralAuthorityReason } from './governance.js';
import { federationReason, FEDERATION_PLANS } from './federation.js';
import { INSTITUTION_PROJECTS } from './institutions.js';
import { CAMPAIGN_CRISES, crisisDefinition, crisisSite as at, crisisMind as mind, crisisActorName, crisisPlace } from './campaign-crises-content.js';

export { CAMPAIGN_CRISES } from './campaign-crises-content.js';
export const CAMPAIGN_CRISIS_INTERVAL=5;
const ok=(message='')=>({ok:true,message}),bad=message=>({ok:false,message});
const now=s=>s.elapsed||0;
const home=(s,api={})=>api.home?.(s)||s.sites.find(x=>x.owned&&x.core&&!daughterAt(s,x));
const branch=(s,t)=>crisisDefinition(t.id)?.branches(s,t).find(b=>b.id===t.branch)||null;
const agreement=(s,t)=>s.governance?.agreements.find(a=>a.id===t.evidenceId);
const note=(s,api,text)=>api.note?.(s,text,'story');
const partnerSpent=s=>Object.values(s.campaign.factions||{}).reduce((n,b)=>n+(b.spent||0),0)+(s.campaign.daughters||[]).reduce((n,d)=>n+(d.spent||0),0);
const family=a=>['build','reabsorb'].includes(a)?'core':a==='institution-sponsor'?'institution':a.startsWith('federation-')?'federation':'instant';
const rows=(s,type)=>type==='core'?s.projects:type==='institution'?s.institutions?.projects||[]:type==='federation'?s.federation?.records||[]:[];
const activeMind=d=>d&&['entrusted','independent'].includes(d.status);
const owned=(s,x)=>x?.owned&&!x.ruined&&x.health>0&&x.owner!=='sibling'&&!daughterAt(s,x);
const viable=x=>x?.owned&&!x.ruined&&x.health>0&&(x.core||x.organs.heart||x.organs.stellar_heart);
export function createCampaignCrises(){return {version:1,clock:0,selectedId:null,arcs:[]};}
function createArc(s,d,b){return {id:d.id,...b,stage:0,status:'open',branch:null,step:0,receipts:[],seenAt:now(s),deferUntil:0,settledAt:null,resolution:null,serviceSeconds:0,lastError:'',callbackAt:null,callbackText:null};}
function eligible(s,d){return s.campaign.act>=d.act?d.bind(s):null;}
function contextReason(s,t){
 const site=at(s,t.siteId),d=mind(s,t.actorId);
 if(!site||site.ruined||site.health<=0||!site.owned)return 'The original living place was lost. Its people, paid work and unfinished promise cannot be replaced by this conversation.';
 if(['water-source','shelter-exit','rainwood-appetite','grid-liability'].includes(t.id)&&daughterAt(s,site))return 'The originally commanded body now belongs to another mind. This old correspondence grants no permission to use her reserves or anatomy.';
 if(d&&(!activeMind(d)||!d.holdings.includes(site.id)))return 'The named daughter no longer governs this holding. Her previous consent cannot authorize a different body or successor.';
 if(['shelter-exit','rainwood-appetite','three-signatures'].includes(t.id)&&(!site.owner||!site.population))return 'The original civic community no longer governs an inhabited place here. Its earlier invitation grants no substitute consent.';
 if(t.id==='shelter-exit'&&(site.owner!=='cities'||s.campaign.city.status==='consumed'))return 'The original Leth assembly cannot answer for a lost or differently governed city.';
 if(t.id==='rainwood-appetite'&&site.owner!=='renewal')return 'Rainwood’s custodians no longer hold the named civic authority.';
 return '';
}
function commandReason(s,t,c,api={}){
 if(!c)return '';
 const x=at(s,c.payload.siteId),h=home(s,api),a=s.governance?.agreements.find(a=>a.id===c.payload.id);
 if(Object.hasOwn(c.payload,'siteId')&&!x)return 'The named alternative needs an existing commanded site. Establish one through ordinary growth first; this choice cannot invent a destination.';
 if(['build','reabsorb'].includes(c.action)){
  if(!owned(s,x))return centralAuthorityReason(s,x)||'The exact construction body must remain under your command.';
  const d=ORGANS.find(o=>o.id===c.payload.id);if(!d)return 'Unknown anatomy.';
  if(c.action==='reabsorb')return x.organs[d.id]<1?'The recorded organ is no longer present.':'';
  const unmet=(d.requires||[]).find(id=>ORGANS.some(o=>o.id===id)?!(s.organs[id]>0):!s.discoveries.includes(id));
  if(unmet)return `First recover ${unmet}.`;
  const price=Math.ceil(d.cost*1.25**((x.organs[d.id]||0)+s.projects.filter(p=>p.kind==='build'&&p.target===d.id&&p.siteId===x.id).length));
  return x.biomass<price?`Keep ${price} biomass at ${x.name} for this exact local construction.`:anatomyBuildReason(s,x,d.id)||'';
 }
 if(c.action==='water-service-relocate'&&agreement(s,t)?.siteIds[0]!==t.siteId)return 'The contract has already moved from the source discussed here. Review its actual new address through the ordinary agreement controls.';
 if(c.action==='water-service-relocate')return !owned(s,x)||x.health<.8?'The exact replacement source must be healthy and commanded.':x.biomass<100?'The replacement source must pay its actual 100 biomass.':'';
 if(c.action==='agreement-compensate')return !a||a.status!=='breached'?'This exact agreement must have an outstanding breach.':(h?.biomass||0)<a.terms.compensation?`Keep ${a.terms.compensation} biomass at the actual funding heart.`:'';
 if(c.action==='agreement-terminate')return !a||['terminated','completed'].includes(a.status)?'The exact agreement has already ended.':'';
 if(c.action==='daughter-independence'){const d=mind(s,c.payload.id);return !activeMind(d)?'The named daughter no longer has independent decision authority.':d.status==='independent'?'She is already independent.':d.project?'She asks to finish her funded commitment first.':'';}
 if(c.action==='institution-sponsor'){
  const actor=t.id==='rainwood-appetite'?'renewal':'cities',cost=actor==='renewal'?48:36,bank=s.campaign.factions[actor];
  if(!owned(s,x)||x.owner!==actor||x.industry<=0||!territorialAccess(s,x)||bank.relation<20)return 'The actual local civic owner must retain industry, consent and at least twenty relation; you need command of your own local share.';
  if(actor==='renewal'&&s.campaign.policies.feed==='consume')return 'Renewal refuses this work under destructive feeding.';
  if(x.biomass<cost||bank.biomass<cost*1.5)return `The exact local reserve needs ${cost} biomass and the civic treasury needs ${cost*1.5}.`;
  if((s.institutions?.projects||[]).some(p=>p.actorId===actor&&p.status==='building')||bank.project)return 'The institution is finishing an already-funded commitment first.';
 }
 if(c.action==='federation-propose')return federationReason(s,{...c.payload,id:'preview',civicId:c.payload.kind==='hybrid'?x?.owner:null,direction:'out',status:'offered',targetId:null,parentId:null});
 if(c.action==='federation-accept'){const p=rows(s,'federation').find(p=>p.id===c.payload.id);return !p||p.status!=='offered'?'The exact proposal must still await funding.':federationReason(s,p,{funding:true});}
 return '';
}
function commandQuote(s,t,c,api={}){
 const site=at(s,c.payload.siteId),organ=ORGANS.find(o=>o.id===c.payload.id),a=s.governance?.agreements.find(a=>a.id===c.payload.id);
 if(c.action==='build'){const count=(site?.organs?.[organ.id]||0)+s.projects.filter(p=>p.kind==='build'&&p.target===organ.id&&p.siteId===site?.id).length;return `${Math.ceil(organ.cost*1.25**count)} biomass at ${site?.name||'the required shore'} · ${organ.duration}s ordinary construction · 1 attention and local growth power.`;}
 if(c.action==='reabsorb')return `15s ordinary work · 1 attention · recover 60% of this organ’s ${site?.organCosts?.[organ.id]?.at(-1)||0} paid capital at its actual site.`;
 if(c.action==='water-service-relocate')return `100 biomass from ${site?.name||'the exact replacement source'} to the Cities treasury · 2 continuing service energy at the new source.`;
 if(c.action==='agreement-compensate')return `${a?.terms.compensation||0} biomass from ${home(s,api)?.name||'the primary heart'} to the original co-owner · continuing service remains required.`;
 if(c.action==='institution-sponsor'){const d=INSTITUTION_PROJECTS.find(d=>d.id===c.payload.id);return `${Math.ceil(d.cost*.4)} local player biomass + ${d.cost-Math.ceil(d.cost*.4)} civic biomass · ${d.duration}s ordinary work${d.upkeep?` · ${d.upkeep} civic biomass/s upkeep`:''}.`;}
 if(c.action==='federation-accept'){const p=rows(s,'federation').find(p=>p.id===c.payload.id),d=FEDERATION_PLANS[p?.kind];return d?`${d.player} player + ${d.daughter} daughter${d.civic?` + ${d.civic} civic`:''} biomass · actual freight, then ${d.duration}s construction · each owner retains its survival floor.`:'The exact original proposal must still be available.';}
 return c.action==='federation-propose'?'A proposal only: no owner is charged until the separately reviewed acceptance.':'No construction purchase. The ordinary rights or policy change takes effect immediately.';
}
function recordCommand(s,t,c,api){
 const type=family(c.action),before={spent:s.stats.spent,partner:partnerSpent(s),ids:new Set(rows(s,type).map(p=>p.id))};
 const result=api.command?.(s,c.action,c.payload)||bad('The ordinary command gateway is unavailable.');if(!result.ok)return result;
 const native=c.action==='federation-accept'?rows(s,type).find(p=>p.id===c.payload.id):rows(s,type).find(p=>!before.ids.has(p.id));
 const instant=type==='instant'||c.action==='federation-propose';
 t.receipts.push({action:c.action,family:type,id:native?.id||null,target:c.payload.id||c.payload.kind||null,siteId:c.payload.siteId||native?.siteId||t.siteId,paid:Math.max(0,s.stats.spent-before.spent),partnerPaid:Math.max(0,partnerSpent(s)-before.partner),startedAt:now(s),finishedAt:instant?now(s):null,status:instant?'complete':'working',detail:instant?'The ordinary command took effect.':'Paid work has not yet completed.',completion:null});
 t.step++;t.lastError='';t.serviceSeconds=0;
 if(t.step>=branch(s,t).steps.length){t.stage=2;t.status='working';}
 note(s,api,`${crisisDefinition(t.id).title}: ${c.label}. ${instant?'The recorded command took effect.':'The actual funded work is still outstanding.'}`);
 return ok(result.message||'The ordinary command is recorded; no unfinished work is called complete.');
}
/** The engine calls this only after successful real effects. A disappearing job
 * is never enough: cancellation plus unrelated anatomy cannot fulfill a promise. */
export function campaignCrisesProjectCompleted(s,p){
 if(!p||!['build','reabsorb'].includes(p.kind)||p.progress+1e-7<p.duration)return;
 for(const t of s.campaignCrises?.arcs||[])for(const r of t.receipts){
  if(r.family!=='core'||r.status!=='working'||r.id!==p.id||r.action!==p.kind||r.target!==p.target||r.siteId!==p.siteId)continue;
  r.status='complete';r.finishedAt=now(s);r.completion={id:p.id,kind:p.kind,target:p.target,siteId:p.siteId,cost:p.cost,duration:p.duration};r.detail='This exact ordinary project completed and applied its real anatomy change.';
 }
}
function refresh(s,r){
 if(r.status!=='working')return;
 const p=rows(s,r.family).find(p=>p.id===r.id);
 if(!p){r.status='interrupted';r.finishedAt=now(s);r.detail='The exact funded work disappeared without a completion receipt. Cancellation or loss is retained; replacement anatomy cannot stand in for it.';return;}
 if(r.family==='core'){r.detail=p.blockedReason||'This exact anatomy project is still in progress.';return;}
 if(['abandoned','disrupted','cancelled','destroyed','declined','ended','returning'].includes(p.status)){r.status='interrupted';r.finishedAt=now(s);r.detail=p.reason||'The actual commitment ended before the promised result was established.';return;}
 if(r.family==='institution'&&p.kind==='evacuation'&&p.status==='completed'&&p.movedPopulation<=0){r.status='interrupted';r.finishedAt=now(s);r.detail='This exact paid convoy ended without a recorded arrival. No resident is counted as saved by this response; other movements retain their own records.';return;}
 if(r.family==='institution'&&['active','completed','suspended'].includes(p.status)&&p.progress>=INSTITUTION_PROJECTS.find(d=>d.id===p.kind)?.duration||r.family==='federation'&&p.status==='active'&&p.progress>=p.duration){r.status='complete';r.finishedAt=now(s);r.detail=r.family==='institution'&&p.kind==='evacuation'?`${p.movedPopulation} actual residents reached ${at(s,p.targetId)?.name||p.targetId}; everyone else remains at the source.`:'The exact paid asset completed. Its operating service is checked separately.';return;}
 r.detail=p.reason||'The named owners’ real funding, transport or construction is still in progress.';
}
function effect(s,t,f={}){
 const a=agreement(s,t),site=at(s,t.siteId),d=mind(s,t.actorId),service=id=>!!at(s,id)?.owned&&!at(s,id)?.ruined&&(f.siteRates?.[id]?.service??0)>=.999&&(f.siteRates?.[id]?.maintenanceFactor??0)>=.999;
 const noService={ok:true,seconds:0,reason:''};
 if(t.id==='water-source'){
  if(t.branch==='release')return {ok:a?.status==='terminated',seconds:0,reason:'The recorded water contract must actually be terminated.'};
  const id=t.branch==='relocate'?t.otherId:t.siteId;
  return {ok:a?.status==='active'&&a.siteIds[0]===id&&service(id),seconds:30,reason:'Keep the exact named water source and its agreement active, with full local maintenance and service for thirty seconds.'};
 }
 if(t.id==='shelter-exit'){
  if(t.branch==='assembly')return noService;
  if(t.branch==='sustain')return {ok:s.campaign.city.status==='sheltered'&&s.campaign.city.arrears===0&&service(t.siteId),seconds:30,reason:'The new crown must be installed, Leth’s real shelter arrears cleared, and full shelter service sustained for thirty seconds.'};
  const p=rows(s,'institution').find(p=>p.id===t.receipts.at(-1)?.id);return {ok:p?.status==='completed'&&p.movedPopulation>0,seconds:0,reason:'Wait for this exact convoy’s actual arrivals. Funding a route does not evacuate its residents.'};
 }
 if(t.id==='rainwood-appetite'){
  if(t.branch==='consume')return {ok:s.campaign.policies.feed==='consume',seconds:0,reason:'Your actual body-wide feeding policy changed again before this response was recorded.'};
  if(t.branch==='less')return noService;
  const p=rows(s,'institution').find(p=>p.id===t.receipts.at(-1)?.id);return {ok:s.campaign.policies.feed==='cultivate'&&p?.status==='active'&&p.arrears<1&&service(t.siteId),seconds:30,reason:'Keep cultivated feeding and this exact Renewal restoration operating, with actual local service and civic upkeep, for thirty seconds.'};
 }
 if(t.id==='grid-liability')return t.branch==='liable'?{ok:a?.status==='active'&&!a.asset?.lost&&a.arrears<30&&service(t.siteId),seconds:30,reason:'The compensation and collector do not substitute for thirty seconds of actual shared-grid service and consent.'}:{ok:a?.status==='terminated',seconds:0,reason:'The original joint charter must actually end; the old grid cannot remain secretly active.'};
 if(t.id==='daughter-continuity'){
  if(t.branch==='own-refuge')return {ok:owned(s,at(s,t.otherId))&&viable(at(s,t.otherId)),seconds:0,reason:'The separate refuge must remain a living, independently commanded heart.'};
  if(t.branch==='release')return {ok:d?.status==='independent'&&a?.status==='terminated',seconds:0,reason:'The daughter must actually gain independence and end the inherited compact.'};
  return {ok:activeMind(d)&&a?.status==='active'&&a.rights.continuity&&d.loyalty>=65&&d.grievance<40&&d.holdings.some(id=>viable(at(s,id))),seconds:0,reason:'The real continuity clause no longer offers a viable, consenting refuge. Its failure must remain visible.'};
 }
 if(t.id==='three-signatures'&&t.branch!=='separate'){
  const p=rows(s,'federation').find(p=>p.id===t.receipts.at(-1)?.id);return {ok:p?.status==='active'&&p.arrears<1&&service(t.siteId)&&service(t.otherId),seconds:30,reason:'Actual contributions must arrive and construction must finish, followed by thirty seconds of operating service at both named bodies.'};
 }
 return noService;
}
function currentResult(s,t,f={}){
 const interrupted=t.receipts.find(r=>r.status==='interrupted');if(interrupted)return {failed:true,ready:true,text:interrupted.detail};
 const lost=contextReason(s,t);if(lost)return {failed:true,ready:true,text:lost};
 const working=t.receipts.find(r=>r.status==='working');if(working)return {failed:false,ready:false,text:working.detail};
 const e=effect(s,t,f);return {failed:false,ready:e.ok&&t.serviceSeconds+1e-7>=e.seconds,text:e.ok?(e.seconds?`${Math.floor(t.serviceSeconds)} / ${e.seconds} seconds of verified service.`:'The recorded material or rights change is established.'):e.reason};
}
function settle(s,t,result,api){t.status='ready';t.resolution=result.failed?'interrupted':'fulfilled';t.lastError=result.text;note(s,api,`${crisisDefinition(t.id).title}: ${result.failed?'the original undertaking was interrupted.':'its actual outcome is ready to review.'}`);}
export function campaignCrisesTick(s,f={},dt,api={}){
 const x=s.campaignCrises;if(!x||!Number.isFinite(dt)||dt<=0||s.paused||s.ending)return;
 const delta=Math.min(dt,CAMPAIGN_CRISIS_INTERVAL);x.clock+=delta;
 if(x.clock>=CAMPAIGN_CRISIS_INTERVAL){x.clock=0;for(const d of CAMPAIGN_CRISES)if(!x.arcs.some(t=>t.id===d.id)){const b=eligible(s,d);if(b)x.arcs.push(createArc(s,d,b));}}
 for(const t of x.arcs){
  if(!['open','working'].includes(t.status)||!t.branch)continue;
  for(const r of t.receipts)refresh(s,r);
  const interrupted=t.receipts.some(r=>r.status==='interrupted')||contextReason(s,t);if(interrupted){t.stage=2;settle(s,t,{failed:true,text:typeof interrupted==='string'?interrupted:t.receipts.find(r=>r.status==='interrupted').detail},api);continue;}
  if(t.stage!==2)continue;
  if(t.receipts.some(r=>r.status==='working')){t.serviceSeconds=0;continue;}
  const e=effect(s,t,f);t.serviceSeconds=e.ok?Math.min(e.seconds,t.serviceSeconds+delta):0;
  const result=currentResult(s,t,f);if(result.ready)settle(s,t,result,api);
 }
}
function callback(s,t){
 const d=crisisDefinition(t.id),b=branch(s,t),lost=contextReason(s,t),receipt=t.receipts.find(r=>r.family==='institution'&&r.action==='institution-sponsor');
 let update=lost||'';
 if(!update&&t.id==='water-source'){const a=agreement(s,t);update=`The original agreement is now ${a?.status||'absent'}${a?.status==='active'?` at ${at(s,a.siteIds[0])?.name||a.siteIds[0]}`:''}. Its later arrears are ${Math.floor(a?.arrears||0)} seconds.`;}
 if(!update&&t.id==='shelter-exit'){const p=receipt&&rows(s,'institution').find(p=>p.id===receipt.id);update=p?.kind==='evacuation'?`${p.movedPopulation} recorded arrivals remain associated with ${at(s,p.targetId)?.name||p.targetId}. Leth currently has ${Math.floor(at(s,t.siteId).population).toLocaleString('en-US')} residents; those totals are not interchangeable.`:`Leth currently has ${Math.floor(at(s,t.siteId).population).toLocaleString('en-US')} residents and ${Math.floor(s.campaign.city.arrears)} seconds of shelter arrears.`;}
 if(!update&&t.id==='rainwood-appetite')update=`Rainwood now holds ${Math.floor(at(s,t.siteId).feedstock).toLocaleString('en-US')} finite feedstock. Your actual feeding policy is ${s.campaign.policies.feed}. The earlier bite is still in the ecological record.`;
 if(!update&&t.id==='grid-liability')update=`The original shared grid agreement is ${agreement(s,t)?.status||'absent'}. ${t.branch==='liable'?'Paying once did not exempt it from later service or consent.':'The separately owned replacement, if completed and retained, did not erase the failed joint promise.'}`;
 if(!update&&t.id==='daughter-continuity')update=`${crisisActorName(s,t)} is now ${mind(s,t.actorId)?.status||'absent'}; ${s.sites.filter(x=>owned(s,x)&&viable(x)).length} viable hearts remain under your own command. The old emergency right is ${agreement(s,t)?.status||'absent'}.`;
 if(!update&&t.id==='three-signatures'){const p=rows(s,'federation').find(p=>p.id===t.receipts.find(r=>r.action==='federation-propose')?.id);update=p?`The actual ${p.kind==='hybrid'?'three-party grid':'reciprocal route'} is ${p.status}, with ${Math.floor(p.uptime)} supplied seconds and ${Math.floor(p.arrears)} seconds of arrears. Its participants’ separate contribution records remain.`:'No new shared asset was funded by this response.';}
 return `${t.resolution==='fulfilled'?b?.outcome||'The choice was recorded.':t.resolution==='declined'?'You left this undertaking unresolved.':'The paid or promised response was interrupted; the missing result was not supplied by the telling.'} ${update} ${d.aftermath}`;
}
export function campaignCrisesAction(s,action,p={},api={}){
 if(!action.startsWith('life-crisis-'))return null;
 s.campaignCrises||=createCampaignCrises();const x=s.campaignCrises;
 if(action==='life-crisis-close'){x.selectedId=null;return ok('The correspondence stays here; it never pauses time.');}
 if(s.ending||s.event||s.lifeStory?.pending)return bad('Finish or defer the current campaign decision first.');
 let t=x.arcs.find(t=>t.id===p.id);
 if(action==='life-crisis-open'){
  const d=crisisDefinition(p.id);if(!d)return bad('Choose an authored crisis.');if(!t){const b=eligible(s,d);if(!b)return bad('This dispute needs its actual people, place and material circumstances.');t=createArc(s,d,b);x.arcs.push(t);}
  x.selectedId=t.id;t.deferUntil=0;return ok();
 }
 if(!t)return bad('Choose an existing situated dispute.');
 if(action==='life-crisis-defer'){t.deferUntil=now(s)+90;x.selectedId=null;return ok(crisisDefinition(t.id).defer);}
 if(action==='life-crisis-callback'){
  if(!['resolved','declined'].includes(t.status)||t.callbackAt!==null||now(s)<t.settledAt+180)return bad('This later return needs a recorded outcome and 180 simulated seconds.');
  t.callbackText=callback(s,t);t.callbackAt=now(s);return ok(t.callbackText);
 }
 if(action==='life-crisis-decline'){
  if(['resolved','declined'].includes(t.status))return bad('This account already has its recorded outcome.');
  // Declining the story does not cancel funded ordinary work or a live proposal.
  t.status='declined';t.resolution='declined';t.settledAt=now(s);t.lastError='You stopped making new commitments here. Existing paid work and physical consequences continue under their ordinary controls.';x.selectedId=null;return ok(t.lastError);
 }
 if(action==='life-crisis-reconsider'){
  if(t.status!=='open'||t.stage!==1||t.receipts.length)return bad('Only a response with no executed commitments can be reconsidered here.');
  t.stage=0;t.branch=null;t.step=0;t.lastError='';return ok('Choose another response before committing any ordinary command.');
 }
 if(action==='life-crisis-branch'){
  if(t.stage!==0||t.status!=='open')return bad('This dispute already has a chosen response.');
  const b=crisisDefinition(t.id).branches(s,t).find(b=>b.id===p.branch);if(!b)return bad('Choose an authored response.');const stale=contextReason(s,t);if(stale)return bad(stale);
  t.branch=b.id;t.stage=b.steps.length?1:2;t.status=b.steps.length?'open':'working';t.lastError='';return ok(b.steps.length?'The approach is chosen. Each real commitment still needs its own explicit funding.':'No new material commitment was made; its existing consequences remain.');
 }
 if(action==='life-crisis-commit'){
  if(t.stage!==1||t.status!=='open'||!t.branch)return bad('There is no new command awaiting commitment.');
  for(const r of t.receipts)refresh(s,r);
  if(t.receipts.some(r=>r.status!=='complete'))return bad('Let the exact earlier commitment finish, or retain its interruption, before making the next promise.');
  const stale=contextReason(s,t);if(stale)return bad(stale);const c=branch(s,t).steps[t.step],reason=commandReason(s,t,c,api);if(reason){t.lastError=reason;return bad(reason);}
  const result=recordCommand(s,t,c,api);if(!result.ok)t.lastError=String(result.message||'The native command declined.').slice(0,1000);return result;
 }
 if(action==='life-crisis-record'){
  if(t.status!=='ready')return bad('Wait for the actual result or interruption; an intention is not a completed response.');
  t.status='resolved';t.settledAt=now(s);t.lastError=t.resolution==='fulfilled'?branch(s,t).outcome:t.lastError;x.selectedId=null;return ok('The outcome and its actual cost remain in the account.');
 }
 return bad('Unknown situated-crisis action.');
}
export function campaignCrisesView(s,api={},f={}){
 const x=s.campaignCrises||createCampaignCrises();
 const available=CAMPAIGN_CRISES.flatMap(d=>{const t=x.arcs.find(t=>t.id===d.id),b=t||eligible(s,d);return b?[{id:d.id,title:d.title,act:d.act,siteId:b.siteId,siteName:crisisPlace(s,b),actorName:crisisActorName(s,{...b,id:d.id}),status:t?.status||'available',stage:t?.stage||0,deferred:!!t&&t.deferUntil>now(s),callbackReady:!!t&&['resolved','declined'].includes(t.status)&&t.callbackAt===null&&now(s)>=t.settledAt+180}]:[];});
 const t=x.arcs.find(t=>t.id===x.selectedId);let selected=null;
 if(t){const d=crisisDefinition(t.id),b=branch(s,t),c=t.stage===1?b?.steps[t.step]:null,stale=!['resolved','declined'].includes(t.status)?contextReason(s,t):'';
  selected={id:t.id,title:d.title,stage:t.stage,stageTitle:d.stages[t.stage],status:t.status,siteName:crisisPlace(s,t),actorName:crisisActorName(s,t),body:stale|| (t.stage===0?d.signal(s,t):t.stage===1?d.dilemma(s,t):`${t.resolution==='fulfilled'?b?.outcome||'':t.lastError||currentResult(s,t,f).text} ${d.aftermath}`),defer:d.defer,branches:t.stage===0&&!stale?d.branches(s,t).map(b=>({id:b.id,label:b.label,description:b.description,steps:b.steps.length})):[],next:c?{label:c.label,description:c.description,action:c.action,reason:''}:null,receipts:t.receipts.map(r=>({...r,completion:r.completion?{...r.completion}:null})),serviceSeconds:t.serviceSeconds,reason:t.lastError,callbackReady:['resolved','declined'].includes(t.status)&&t.callbackAt===null&&now(s)>=t.settledAt+180,callbackText:t.callbackText||null};
  if(c)selected.next.quote=commandQuote(s,t,c,api);
  if(c)selected.next.reason=contextReason(s,t)||(t.receipts.some(r=>r.status!=='complete')?'Wait for the exact previous command’s completion.':commandReason(s,t,c,api));
 }
 return {available,selected,history:campaignCrisesHistory(s),resolved:x.arcs.filter(t=>t.status==='resolved').length};
}
export function campaignCrisesHistory(s){return (s.campaignCrises?.arcs||[]).filter(t=>t.branch||t.status==='declined').map(t=>{const d=crisisDefinition(t.id),paid=t.receipts.reduce((n,r)=>n+r.paid,0),others=t.receipts.reduce((n,r)=>n+r.partnerPaid,0),b=branch(s,t);return `${d.title} at ${crisisPlace(s,t)}: ${t.status==='resolved'&&t.resolution==='fulfilled'?b?.outcome:t.resolution==='interrupted'?'The promised response was interrupted.':t.status==='declined'?'You left the dispute unresolved; any already-funded work retained its actual fate.':'The response remained unfinished; no successful outcome is claimed.'} Recorded commitments: ${Math.floor(paid)} player biomass and ${Math.floor(others)} from other actual owners.${t.receipts.some(r=>r.family==='institution'&&r.detail.includes('actual residents'))?' '+t.receipts.find(r=>r.family==='institution'&&r.detail.includes('actual residents')).detail:''}${t.callbackText?' '+t.callbackText:''}`;});}

/** Strict native validation. Old lives receive an empty ledger, never earned
 * resolutions inferred from anatomy or agreements they happen to possess. */
export function restoreCampaignCrises(raw,s,legacy=false){
 if(legacy)return createCampaignCrises();
 const fail=()=>{throw new Error('Invalid situated campaign crises.');};
 const shape=(v,keys)=>{if(!v||typeof v!=='object'||Array.isArray(v)||![Object.prototype,null].includes(Object.getPrototypeOf(v))||Object.keys(v).length!==keys.length||keys.some(k=>!Object.hasOwn(v,k)))fail();};
 const n=(v,max=1e12)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<0||v>max)fail();return v;};
 const text=(v,max=1000)=>{if(typeof v!=='string'||v.length>max)fail();return v;};
 const time=v=>v===null?null:n(v,now(s));
 const choose=(v,choices)=>{if(!choices.includes(v))fail();return v;};
 shape(raw,['version','clock','selectedId','arcs']);if(raw.version!==1||n(raw.clock)>=CAMPAIGN_CRISIS_INTERVAL||!Array.isArray(raw.arcs)||raw.arcs.length>CAMPAIGN_CRISES.length)fail();
 const result=createCampaignCrises();result.clock=raw.clock;const ids=new Set();
 for(const saved of raw.arcs){
  shape(saved,['id','siteId','actorId','otherId','evidenceId','stage','status','branch','step','receipts','seenAt','deferUntil','settledAt','resolution','serviceSeconds','lastError','callbackAt','callbackText']);
  const d=crisisDefinition(saved.id);if(!d||s.campaign.act<d.act||ids.has(d.id)||!at(s,saved.siteId)||saved.otherId!==null&&!at(s,saved.otherId)||!['cities','renewal','combine','directorate'].includes(saved.actorId)&&!mind(s,saved.actorId))fail();ids.add(d.id);
  if(saved.evidenceId!==null&&!s.governance?.agreements.some(a=>a.id===saved.evidenceId))fail();
  const evidence=s.governance?.agreements.find(a=>a.id===saved.evidenceId);
  if(['water-source','shelter-exit'].includes(saved.id)&&saved.actorId!=='cities'||saved.id==='rainwood-appetite'&&(saved.actorId!=='renewal'||saved.siteId!=='forest')||saved.id==='shelter-exit'&&saved.siteId!=='metropolis')fail();
  if(saved.id==='water-source'&&(!evidence||evidence.kind!=='water-service'||saved.otherId===null||saved.otherId===saved.siteId))fail();
  if(saved.id==='grid-liability'&&(!evidence||evidence.kind!=='joint-project'||evidence.asset?.kind!=='joint-grid'||evidence.asset.siteId!==saved.siteId||evidence.participants[1]!==saved.actorId||saved.otherId!==null))fail();
  if(saved.id==='daughter-continuity'&&(!mind(s,saved.actorId)||!evidence||evidence.kind!=='daughter-compact'||!evidence.participants.includes(saved.actorId)))fail();
  if(saved.id==='three-signatures'&&(!mind(s,saved.actorId)||saved.otherId===null||saved.otherId===saved.siteId||saved.evidenceId!==null))fail();
  if(['shelter-exit','rainwood-appetite'].includes(saved.id)&&(saved.otherId!==null||saved.evidenceId!==null))fail();
  const t={...saved,receipts:[]};choose(t.stage,[0,1,2]);choose(t.status,['open','working','ready','resolved','declined']);choose(t.resolution,[null,'fulfilled','interrupted','declined']);n(t.seenAt,now(s));n(t.deferUntil,now(s)+90);time(t.settledAt);time(t.callbackAt);n(t.serviceSeconds,30);text(t.lastError);if(t.callbackText!==null)text(t.callbackText,5000);
  if((t.callbackAt===null)!==(t.callbackText===null))fail();
  if(t.settledAt!==null&&t.settledAt<t.seenAt)fail();
  if(t.callbackAt!==null&&(!['resolved','declined'].includes(t.status)||t.settledAt===null||t.callbackAt<t.settledAt+180))fail();
  if(['resolved','declined'].includes(t.status)?t.settledAt===null:t.settledAt!==null)fail();
  if(t.status==='declined'?t.resolution!=='declined':t.status==='ready'||t.status==='resolved'?!['fulfilled','interrupted'].includes(t.resolution):t.resolution!==null)fail();
  if(t.stage===0?(t.branch!==null||t.step!==0):typeof t.branch!=='string')fail();
  if(!Array.isArray(saved.receipts)||saved.receipts.length>2||!Number.isSafeInteger(t.step)||t.step!==saved.receipts.length)fail();
  if(t.branch!==null&&!d.branches(s,t).some(b=>b.id===t.branch))fail();
  for(const r of saved.receipts){
   shape(r,['action','family','id','target','siteId','paid','partnerPaid','startedAt','finishedAt','status','detail','completion']);
   const c=branch(s,t)?.steps[t.receipts.length];if(!c||r.action!==c.action||r.family!==family(c.action)||r.target!==(c.payload.id||c.payload.kind||null)||!at(s,r.siteId)||r.siteId!==(c.payload.siteId||t.siteId))fail();
   n(r.paid);n(r.partnerPaid);
   if(r.family==='instant'&&r.partnerPaid!==0||['policy-feed','daughter-independence','agreement-terminate','federation-propose','reabsorb'].includes(r.action)&&r.paid!==0||r.action==='water-service-relocate'&&r.paid!==100||r.action==='agreement-compensate'&&r.paid!==s.governance.agreements.find(a=>a.id===r.target)?.terms.compensation)fail();
   if(r.action==='institution-sponsor'){const d=INSTITUTION_PROJECTS.find(d=>d.id===r.target);if(!d||r.paid!==Math.ceil(d.cost*.4)||r.partnerPaid!==d.cost-r.paid)fail();}
   if(r.action==='federation-propose'&&r.partnerPaid!==0||r.action==='federation-accept'&&(r.paid!==80||r.partnerPaid!==(t.branch==='civic-grid'?160:80)))fail();
   if(r.action==='build'&&r.partnerPaid!==0)fail();
   n(r.startedAt,now(s));time(r.finishedAt);text(r.detail);choose(r.status,['working','complete','interrupted']);if(r.startedAt<t.seenAt||r.finishedAt!==null&&r.finishedAt<r.startedAt||r.status==='working'&&r.finishedAt!==null||r.status!=='working'&&r.finishedAt===null)fail();
   if(r.family==='instant'?r.id!==null:typeof r.id!=='string'||r.id.length>160)fail();
   if(r.completion!==null){shape(r.completion,['id','kind','target','siteId','cost','duration']);if(r.family!=='core'||r.status!=='complete'||r.completion.id!==r.id||r.completion.kind!==r.action||r.completion.target!==r.target||r.completion.siteId!==r.siteId||n(r.completion.cost)!==r.paid||n(r.completion.duration)<1)fail();}
   if(r.family==='core'&&r.status==='complete'&&r.completion===null)fail();
   const native=rows(s,r.family).find(p=>p.id===r.id);if(native&&r.family==='core'&&(native.kind!==r.action||native.target!==r.target||native.siteId!==r.siteId||r.status==='complete'))fail();
   if(native&&r.family==='institution'&&(native.kind!==r.target||native.siteId!==r.siteId||Math.abs(native.paid.player-r.paid)>1e-7||Math.abs(native.paid.institution-r.partnerPaid)>1e-7))fail();
   if(r.action==='federation-accept'&&r.id!==r.target)fail();
   if(native&&r.action==='federation-propose'&&(native.kind!==r.target||native.daughterId!==t.actorId||native.sourceId!==t.otherId||native.siteId!==t.siteId))fail();
   t.receipts.push({...r,completion:r.completion?{...r.completion}:null});
  }
  if(t.branch){const b=branch(s,t);if(t.step>b.steps.length||t.stage===1&&t.step>=b.steps.length||t.stage===2&&t.resolution!=='interrupted'&&t.status!=='declined'&&t.step!==b.steps.length)fail();}
  const requiredService=(t.id==='water-source'&&t.branch!=='release'||t.id==='shelter-exit'&&t.branch==='sustain'||t.id==='rainwood-appetite'&&t.branch==='restore'||t.id==='grid-liability'&&t.branch==='liable'||t.id==='three-signatures'&&t.branch!=='separate')?30:0;
  if(t.resolution==='fulfilled'&&t.serviceSeconds!==requiredService||t.stage!==2&&t.serviceSeconds!==0||t.status==='open'&&t.stage===2)fail();
  if(t.status==='working'&&t.stage!==2||['ready','resolved'].includes(t.status)&&t.stage!==2||t.resolution==='fulfilled'&&t.receipts.some(r=>r.status!=='complete'))fail();
  result.arcs.push(t);
 }
 result.selectedId=raw.selectedId;if(result.selectedId!==null&&!ids.has(result.selectedId))fail();return result;
}
