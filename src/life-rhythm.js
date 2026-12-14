import { territorialAccess, centralAuthorityReason, agreementAccess } from './governance.js';
import { fleetQuote } from './fleet.js';
import { vesselById, vesselHold, vesselUpkeep, VESSEL_ROLES } from './fleet-state.js';
import { groupTravelDuration, groupModifiers } from './adaptations.js';
import { waitableProjects, selectedWaitBlocker } from './project-wait.js';
import { personalClosingEncounter } from './epilogue.js';

export const LIFE_RHYTHM_INTERVAL = 5;
export const LIFE_RHYTHM_RESERVES = Object.freeze([40,60,80,120,180,200,240,500,1000,3000,6000]);
export const LIFE_RHYTHM_PRESETS = Object.freeze([
  {kind:'reserve',name:'Protect local reserves',description:'Keep the chosen local reserve and nursery purchase floors; request ordinary network supply at a remote body.'},
  {kind:'maintenance',name:'Maintain the living body',description:'Protect repair material and request ordinary local supply. Healing still needs actual local energy; this order cannot manufacture power.'},
  {kind:'reconstruction',name:'Reconstruct damaged ground',description:'Fund the ordinary 180-biomass reconstruction with the explicitly named civic partner. Their own 80-biomass share and continuing consent are required.'},
  {kind:'evacuation',name:'Evacuate a named manifest',description:'At the chosen health threshold, move selected mobile groups to a safe neighbor, or carry exactly the named willing passenger cohorts to a lawful stellar root. Embark civilians manually first.'},
  {kind:'transport',name:'Carry routine supplies',description:'Use the named empty-passenger vessel for bounded paid round trips. Real cargo, passage fuel, local reserves and the protected vessel reserve are retained.'},
]);
const at=(s,id)=>s.sites.find(x=>x.id===id), EPS=1e-7;
const finite=(n,max=1e9)=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=max;
const plain=v=>v&&typeof v==='object'&&!Array.isArray(v)&&[Object.prototype,null].includes(Object.getPrototypeOf(v));
const good=(message='')=>({ok:true,message}),bad=message=>({ok:false,message});
const definition=kind=>LIFE_RHYTHM_PRESETS.find(p=>p.kind===kind);
const controlled=(s,site,api={})=>!site?.owned||site.ruined||site.owner==='sibling'?'This body is not under your living command.':centralAuthorityReason(s,site)||api.authorityReason?.(s,site)||'';
const time=s=>Number.isFinite(s.elapsed)?s.elapsed:0;
const configKeys=['siteId','targetId','vesselId','partnerId','groupIds','cohortIds','reserve','vesselReserve','amount','threshold','maxRuns','budget'];
const phases=['idle','loaded','outbound','return','returning','evacuating'];
const statuses=['disabled','ready','waiting','blocked','limited','working','met'];
function freshOrder(kind,siteId){return {id:`life-rhythm-${kind}`,kind,enabled:false,siteId,targetId:null,vesselId:null,partnerId:null,groupIds:[],cohortIds:[],reserve:120,vesselReserve:200,amount:100,threshold:.6,maxRuns:kind==='evacuation'?1:5,budget:1000,runs:0,spent:0,phase:'idle',cargo:0,status:'disabled',reason:'Disabled. Configure and enable this order to authorize its listed ordinary commands.',lastAt:null};}
export function createLifeRhythm(s={}){const siteId=s.sites?.find(x=>x.id===s.selectedSite)?.id||s.sites?.find(x=>x.owned)?.id||'hollow';return {version:1,clock:0,serial:0,orders:LIFE_RHYTHM_PRESETS.map(p=>freshOrder(p.kind,siteId)),history:[],lastAct:s.campaign?.act||1,transition:null,coda:null};}
function record(s,o,kind,detail,action=null){const r=s.lifeRhythm;if(r.serial>=1e9)return;r.history.push({id:`life-rhythm-event-${++r.serial}`,time:time(s),orderId:o?.id||null,kind,action,detail:String(detail).slice(0,800)});if(r.history.length>120)r.history.shift();}
function status(s,o,kind,reason){if(o.status!==kind||o.reason!==reason){o.status=kind;o.reason=reason;record(s,o,kind,reason);}return null;}
const decision=(status,reason)=>({status,reason});
const command=(action,p,cost=0,after={})=>({action,p,cost,after,status:'ready',reason:`Ready: ${action.replaceAll('-',' ')}.`});
function limit(o,cost=0,starting=true){return starting&&o.runs>=o.maxRuns?'The chosen run limit is reached. Edit or reset the allowance to authorize more work.':o.spent+cost>o.budget+EPS?`The ${o.budget}-biomass command budget is exhausted or cannot cover the next ${cost.toFixed(1)}.`:'';}
function quoteCommand(s,o,action,p,api,after={},starting=true){const q=fleetQuote(s,action,p,api);if(q.reason)return decision('blocked',q.reason);const reason=limit(o,q.cost,starting);return reason?decision('limited',reason):command(action,p,q.cost,after);}
function vesselReason(s,o){const v=vesselById(s,o.vesselId);return !v?.body.built||v.controllerId!=='player'||v.ownerId!=='player'?'Choose a completed vessel that you own and command.':s.fleet.orders.some(r=>r.vesselId===v.id)?'Stop the vessel’s existing repeat route before enabling this order.':s.fleet.convoys.some(c=>c.vesselIds.includes(v.id))?'Detach the vessel from its convoy before enabling this order.':'';}
function consentReason(s,site){return site?.owner&&s.campaign.factions[site.owner]&&(!territorialAccess(s,site)||s.campaign.factions[site.owner].relation<20)?'The local civic institution has not retained its own access agreement and consent.':'';}
function passengerPlan(s,o,api){
  const reason=vesselReason(s,o);if(reason)return decision('blocked',reason);
  const v=vesselById(s,o.vesselId),a=v.body,target=at(s,o.targetId),source=at(s,o.siteId);
  const cohorts=o.cohortIds.map(id=>s.settlements?.cohorts.find(c=>c.id===id));
  if(!cohorts.length||cohorts.some(c=>!c))return decision('blocked','Embark the chosen willing civilian cohorts manually, then name their exact passenger IDs here. No embarkation consent is inferred.');
  if(cohorts.every(c=>c.location==='site'&&c.siteId===target?.id))return decision('met','Every named passenger cohort has actually arrived at the chosen destination.');
  if(cohorts.some(c=>c.location!=='ark'||c.vesselId!==v.id||c.consent!=='voluntary'))return decision('blocked','Every named cohort must already be aboard this exact vessel with recorded voluntary consent.');
  const actual=(s.settlements?.cohorts||[]).filter(c=>c.location==='ark'&&c.vesselId===v.id);
  if(actual.length!==cohorts.length||actual.some(c=>!o.cohortIds.includes(c.id))||actual.reduce((n,c)=>n+c.count,0)!==a.passengers||a.passengers>a.passengerCapacity)return decision('blocked','The named manifest must exactly match all actual passengers and fit this vessel’s passenger capacity.');
  if(cohorts.some(c=>c.civicId&&(!agreementAccess(s,c.civicId)||(s.campaign.factions[c.civicId]?.relation||0)<20)))return decision('blocked','A named cohort’s civic institution has withdrawn consent. Restore its agreement manually.');
  if(!target||target.act!==5||controlled(s,target,api)||target.health<.8||!(target.core||target.organs?.heart||target.organs?.stellar_heart)||target.administration==='rule'||consentReason(s,target))return decision('blocked','Choose a healthy, lawful stellar root with retained civic consent. Found or repair that destination manually first.');
  if(a.voyage)return decision('working',a.voyage.to===target.id?'The named passengers are in real passage.':'This vessel is travelling somewhere other than the authorized destination.');
  if(a.location===target.id){if(a.biomass-150<o.vesselReserve-EPS)return decision('blocked','Keep the protected vessel reserve plus the ordinary 150-biomass settlement cost aboard.');const l=limit(o,150,false);return l?decision('limited',l):command('settle-passengers',{vesselId:v.id},150,{phase:'idle',runs:o.runs+1});}
  if(a.location!==source?.id)return decision('blocked','Bring this vessel and the named passengers to the authorized departure port.');
  if(o.phase==='idle'&&source.health>o.threshold)return decision('waiting',`Watching ${source.name}; evacuation starts at ${Math.round(o.threshold*100)}% body health.`);
  const cost=VESSEL_ROLES[v.role].passageCost,duration=source.act===5||target.act===5?240:90,required=o.vesselReserve+cost+150+duration*vesselUpkeep(s,v.id);
  if(a.biomass+EPS<required)return decision('blocked',`Provision this vessel manually to at least ${Math.ceil(required)} biomass for passage, settlement and its protected reserve.`);
  const l=limit(o,cost+150);if(l)return decision('limited',l);
  return quoteCommand(s,o,'fleet-voyage',{vesselId:v.id,targetId:target.id},api,{phase:'evacuating'});
}
function evacuationPlan(s,o,api){
  if((o.cohortIds.length||o.vesselId)&&o.groupIds.length)return decision('blocked','Choose either the named mobile groups or the named passenger manifest for this preset.');
  if(o.cohortIds.length||o.vesselId)return passengerPlan(s,o,api);
  const source=at(s,o.siteId),target=at(s,o.targetId);
  if(!target||controlled(s,target,api)||target.health<.8||!source.neighbors.includes(target.id))return decision('blocked','Choose a healthy commanded neighboring destination for the selected mobile groups.');
  if(!o.groupIds.length)return decision('blocked','Choose the mobile group IDs, or name a vessel and its already embarked willing passenger cohorts.');
  const groups=o.groupIds.map(id=>s.forces?.groups.find(g=>g.id===id));
  if(groups.some(g=>!g||g.actorId!=='player'))return decision('blocked','A selected mobile body was lost or is no longer under your command.');
  const remaining=groups.filter(g=>!(g.location.kind==='site'&&g.location.siteId===target.id));
  if(!remaining.length)return decision('met','All selected mobile groups have actually reached the named refuge.');
  if(o.phase==='idle'&&source.health>o.threshold)return decision('waiting',`Watching ${source.name}; evacuation starts at ${Math.round(o.threshold*100)}% body health.`);
  const g=remaining.find(g=>g.location.kind==='site'&&g.location.siteId===source.id);
  if(!g)return decision('working','The selected mobile bodies are travelling, or need to return to the authorized departure body.');
  const cost=Math.max(0,g.capital.length*Math.max(3,.04*groupTravelDuration(g)*groupModifiers(g).field)-g.biomass),reason=limit(o,cost,false);
  if(o.phase==='idle'&&o.runs>=o.maxRuns)return decision('limited','The evacuation run allowance is exhausted.');
  if(reason)return decision('limited',reason);
  if(source.biomass-cost<o.reserve-EPS)return decision('blocked','The selected group’s ordinary passage provision would cross the protected local reserve.');
  return command('group-move',{groupId:g.id,siteId:target.id},cost,{phase:'evacuating',runs:o.phase==='idle'?o.runs+1:o.runs});
}
function transportPlan(s,o,api){
  const problem=vesselReason(s,o);if(problem)return decision('blocked',problem);
  const v=vesselById(s,o.vesselId),a=v.body,source=at(s,o.siteId),target=at(s,o.targetId);
  if(a.passengers>0)return decision('blocked','Routine supply transport does not authorize passenger journeys. Use a vessel without passengers.');
  if(controlled(s,source,api)||!target||controlled(s,target,api)||!source.neighbors.includes(target.id)||!target.neighbors.includes(source.id)||consentReason(s,source)||consentReason(s,target))return decision('blocked','Both named neighboring ports need your command and their retained civic access.');
  if(a.voyage)return decision('working','The named vessel is in passage; no cargo is teleported.');
  const fare=VESSEL_ROLES[v.role].passageCost,duration=source.act===5||target.act===5?240:90,upkeep=vesselUpkeep(s,v.id)*duration;
  if(o.phase==='returning'&&a.location===source.id)return {status:'ready',reason:'The bounded round trip has returned.',observe:{phase:'idle',cargo:0,runs:o.runs+1}};
  if(a.location===target.id&&o.phase==='outbound'){
    const protectedAmount=o.vesselReserve+fare+upkeep,amount=Math.min(o.cargo,Math.max(0,a.biomass-protectedAmount));
    if(amount<=EPS)return decision('blocked','No cargo remains above the protected vessel reserve and paid return provision.');
    return quoteCommand(s,o,'fleet-unload',{vesselId:v.id,amount,reserve:protectedAmount},api,{phase:'return',cargo:0},false);
  }
  if(a.location===target.id&&o.phase==='return')return quoteCommand(s,o,'fleet-voyage',{vesselId:v.id,targetId:source.id},api,{phase:'returning'},false);
  if(a.location!==source.id)return decision('blocked','The vessel is away from this authorized route. Return it manually or finish its recorded passage.');
  if(o.phase==='loaded'){
    if(a.biomass<o.vesselReserve+2*fare+2*upkeep+o.cargo-EPS)return decision('blocked','Restore the paid round-trip provision and configured cargo before departure.');
    return quoteCommand(s,o,'fleet-voyage',{vesselId:v.id,targetId:target.id},api,{phase:'outbound'});
  }
  if(o.phase!=='idle')return decision('blocked','The physical journey changed outside this order. Disable and reset its route phase after reviewing the vessel.');
  const needed=o.amount+o.vesselReserve+2*fare+2*upkeep,load=Math.max(0,needed-a.biomass),reason=limit(o,load+2*fare);
  if(reason)return decision('limited',reason);
  if(source.biomass-load<o.reserve-EPS||vesselHold(s,v.id).free+EPS<load)return decision('blocked','Wait for the complete configured cargo and both passages’ provision above the protected shore reserve, with actual hold space.');
  if(load<=EPS)return quoteCommand(s,o,'fleet-voyage',{vesselId:v.id,targetId:target.id},api,{phase:'outbound',cargo:o.amount});
  // The budget is gross authorized debits: loading plus passage/settlement fees.
  return command('fleet-load',{vesselId:v.id,amount:load,reserve:o.reserve},load,{phase:'loaded',cargo:o.amount});
}
function orderPlan(s,o,api,f={}){
  if(!o.enabled)return decision('disabled','Disabled. Already-paid work and physical journeys continue.');
  const site=at(s,o.siteId),reason=controlled(s,site,api);if(reason&&!(o.kind==='evacuation'&&o.phase!=='idle'))return decision('blocked',reason);
  if(o.kind==='evacuation')return evacuationPlan(s,o,api);
  if(o.kind==='transport')return transportPlan(s,o,api);
  const l=limit(o);if(l)return decision('limited',l);
  if(o.kind==='reconstruction'){
    if(!o.partnerId||site.owner!==o.partnerId||!s.campaign.factions[o.partnerId])return decision('blocked','Choose and retain this site’s exact civic reconstruction partner. A changed owner requires a new explicit order.');
    const region=s.regionalDevelopment?.regions?.[site.id];
    if(!region)return decision('blocked','Regional reconstruction is not available here.');
    if(region.infrastructure>=.95&&region.ecology>=.95)return decision('met','No material infrastructure or ecological damage remains to reconstruct.');
    if(s.regionalDevelopment.projects.some(p=>p.siteId===site.id&&p.status==='building'))return decision('working','Already-paid regional construction is still underway.');
    const cost=180,budget=limit(o,cost);if(budget)return decision('limited',budget);
    if(site.biomass-cost<o.reserve-EPS)return decision('blocked','Keep the protected local reserve after the ordinary 180-biomass reconstruction share.');
    return command('regional-development-start',{id:'reconstruct',siteId:site.id},cost,{runs:o.runs+1});
  }
  if(site.reserve<o.reserve)return command('reserve',{siteId:site.id,value:o.reserve},0,{runs:o.runs+1});
  const purpose=o.kind==='maintenance'?'repair':'reserve';
  if(o.kind==='maintenance'&&(s.coordination?.supplyPurposes?.[site.id]||'reserve')!==purpose)return command('supply-purpose',{siteId:site.id,purpose},0,{runs:o.runs+1});
  if(o.kind==='reserve'){
    const production=s.production?.orders.find(p=>p.siteId===site.id&&p.enabled&&p.reserve<o.reserve);
    if(production)return command('production-update',{id:production.id,reserve:o.reserve},0,{runs:o.runs+1});
  }
  const home=api.home?.(s)||s.sites.find(x=>x.owned&&x.core);
  if(site.id!==home?.id&&!site.importPriority)return command('supply',{siteId:site.id},0,{runs:o.runs+1});
  if(o.kind==='maintenance'&&(f.siteRates?.[site.id]?.maintenanceDeficit||0)>EPS)return decision('blocked','Local maintenance lacks energy. Grow legal power anatomy or change local work manually; imported biomass is not power.');
  if(site.id!==home?.id&&site.biomass<o.reserve&&!(f.siteRates?.[site.id]?.importRate>EPS))return decision('waiting',f.siteRates?.[site.id]?.supplyReason||'The ordinary supply request is active; restore its real route capacity and source surplus.');
  return decision('met',o.kind==='maintenance'?'Repair supply is configured. Existing healing consumes real local material and power.':'The local reserve and enabled nursery purchase floors are protected. Other manual spending and upkeep remain possible.');
}
function normalizePatch(p){const next={};for(const key of configKeys)if(Object.hasOwn(p,key)){let v=p[key];if(['groupIds','cohortIds'].includes(key)&&typeof v==='string')v=v.split(',').map(x=>x.trim()).filter(Boolean);else if(['targetId','vesselId','partnerId'].includes(key)&&v==='')v=null;else if(['reserve','vesselReserve','amount','threshold','maxRuns','budget'].includes(key)&&typeof v==='string'&&v.trim()!=='')v=Number(v);next[key]=v;}return next;}
function validConfig(o,s){return !!at(s,o.siteId)&&(o.targetId===null||!!at(s,o.targetId))&&(o.vesselId===null||typeof o.vesselId==='string'&&/^vessel-[1-9]\d*$/.test(o.vesselId))&&(o.partnerId===null||typeof o.partnerId==='string'&&Object.hasOwn(s.campaign.factions,o.partnerId))&&['groupIds','cohortIds'].every(key=>Array.isArray(o[key])&&o[key].length<=64&&new Set(o[key]).size===o[key].length&&o[key].every(id=>typeof id==='string'&&id.length>0&&id.length<=80))&&LIFE_RHYTHM_RESERVES.includes(o.reserve)&&finite(o.vesselReserve)&&finite(o.amount)&&o.amount>0&&finite(o.threshold,1)&&Number.isInteger(o.maxRuns)&&o.maxRuns>=1&&o.maxRuns<=1000&&finite(o.budget);}
export function lifeRhythmAction(s,action,p={},api={}){
  if(!action.startsWith('life-rhythm-'))return null;
  const r=s.lifeRhythm;if(!r)return bad('The life-rhythm orders are unavailable.');
  if(action==='life-rhythm-coda'){if(!s.ending)return bad('The personal closing encounter belongs after the outcome.');if(!['witness','remember','leave'].includes(p.id))return bad('Choose a closing response.');if(r.coda)return bad('This closing response has already been recorded.');r.coda={choice:p.id,at:time(s)};record(s,null,'coda',personalClosingEncounter(s).response);return good('Your response remains with this life’s actual history.');}
  if(action==='life-rhythm-transition-dismiss'){if(r.transition)r.transition.seen=true;return good();}
  if(s.ending)return bad('This life has ended. Only its closing encounter remains.');
  const o=r.orders.find(x=>x.id===p.id);if(!o)return bad('Choose one of the five standing-order presets.');
  if(action==='life-rhythm-configure'){
    const patch=normalizePatch(p),next={...o,...patch};if(!validConfig(next,s))return bad('Choose real locations, bounded named manifests, a supported reserve, a health threshold from 0 to 1, a positive amount, 1–1,000 runs and a finite nonnegative budget.');
    if(o.phase!=='idle'&&Object.keys(patch).some(k=>JSON.stringify(patch[k])!==JSON.stringify(o[k])))return bad('Disable and reset this order’s current route before changing its destinations, manifest or allowances. Physical passengers and voyages stay where they are.');
    if(r.orders.some(x=>x!==o&&x.enabled&&next.vesselId&&x.vesselId===next.vesselId))return bad('That vessel is already assigned to another enabled preset.');
    Object.assign(o,patch);status(s,o,o.enabled?'ready':'disabled','Configuration saved. Limits apply to future commands only.');record(s,o,'configured','The player edited this exact standing order.');return good('Standing order updated.');
  }
  if(action==='life-rhythm-toggle'){
    if(p.enabled!==undefined&&typeof p.enabled!=='boolean')return bad('Choose whether this standing order is enabled.');
    const enabled=p.enabled??!o.enabled;if(enabled&&r.orders.some(x=>x!==o&&x.enabled&&o.vesselId&&x.vesselId===o.vesselId))return bad('That vessel is already assigned to another enabled preset.');
    o.enabled=enabled;status(s,o,enabled?'ready':'disabled',enabled?'Enabled with the chosen named scope, reserve and limits.':'Disabled. Existing supply settings, paid projects and voyages remain.');return good(o.reason);
  }
  if(action==='life-rhythm-reset'){
    if(o.enabled)return bad('Disable the order before resetting its counters or route phase.');
    if(o.vesselId&&vesselById(s,o.vesselId)?.body.voyage)return bad('Wait for the existing physical voyage before resetting the route.');
    o.runs=0;o.spent=0;o.phase='idle';o.cargo=0;record(s,o,'reset','The player reset this order’s allowance and route phase. No physical material or people changed.');return good('Allowance reset; enable to authorize further work.');
  }
  if(action==='life-rhythm-move'){
    if(!['up','down'].includes(p.direction))return bad('Choose earlier or later priority.');const i=r.orders.indexOf(o),j=i+(p.direction==='up'?-1:1);if(j<0||j>=r.orders.length)return bad('That preset is already at the edge of the priority list.');[r.orders[i],r.orders[j]]=[r.orders[j],r.orders[i]];return good('The new order is used at the next bounded check.');
  }
  return bad('Unknown standing-order instruction.');
}
export function lifeRhythmTransition(s,act=s.campaign?.act||1){
  const hearts=s.sites.filter(x=>x.owned&&!x.ruined&&(x.core||x.organs?.heart||x.organs?.stellar_heart)).map(x=>x.name),daughters=s.campaign?.daughters.filter(x=>['entrusted','independent'].includes(x.status))||[];
  const site=at(s,s.late?.ark?.voyage?.to||s.late?.ark?.location),cause=s.campaign?.revelation?.cause;
  const rows={
    1:['The first hunger',`You wake at ${at(s,s.selectedSite)?.name||'your first root'}. A feeder can carry the repetitive work of gathering; thought still needs room and local power.`],
    2:['More than one place to wake',`${hearts.slice(0,3).join(' and ')||'Your surviving hearts'} now hold the same memory. Each body needs its own material and power. Reserve protection and maintenance orders can tend the routine; your first relationships remain yours to choose.`],
    3:['The world has an answer',`Your existence became public through ${cause?cause.replaceAll('_',' '):'your recorded regional history'}. ${s.campaign.path?`Your regional path was ${s.campaign.path}. `:''}Leth, the Granary and Saltfront already have owners, needs and histories. The next question is what you can sustain with them.`],
    4:['A living world',`Thought crosses a continent. ${daughters.length?`${daughters.map(d=>d.name).slice(0,3).join(' and ')} ${daughters.length===1?'has':'have'} decisions of ${daughters.length===1?'her':'their'} own. `:''}You can now plan the actual body, supply and consent that make a voyage possible. Earlier promises keep their claim on your attention.`],
    5:['What can leave with you',`${site?.name||'A named stellar shore'} is now part of your journey. ${s.late?.ark?.voyage?'Departure is still a real passage, not an established home.':'Arrival leaves the work of a viable home.'} Cargo, willing passengers and independent minds carry distinct futures. Earth has not stopped living behind you.`],
  };const [title,body]=rows[act]||rows[1];return {act,at:time(s),title,body,seen:false};
}
/** Five-second bounded command pass. No getView, full forecast, whole-state clone or catch-up loop. */
export function lifeRhythmTick(s,f={},dt,api={}){
  const r=s.lifeRhythm;if(!r||!Number.isFinite(dt)||dt<=0||s.paused||s.event||s.lifeStory?.pending||s.ending)return;
  if(s.campaign.act>r.lastAct){r.lastAct=s.campaign.act;r.transition=lifeRhythmTransition(s);record(s,null,'transition',r.transition.body);}
  r.clock+=dt;if(r.clock+EPS<LIFE_RHYTHM_INTERVAL)return;r.clock%=LIFE_RHYTHM_INTERVAL;if(r.clock+EPS>=LIFE_RHYTHM_INTERVAL)r.clock=0;
  if(typeof api.command!=='function')return;
  for(const o of r.orders){
    if(s.event||s.lifeStory?.pending||s.ending||s.paused)break;
    const plan=orderPlan(s,o,api,f);
    if(plan.observe){Object.assign(o,plan.observe);status(s,o,'ready',plan.reason);continue;}
    if(!plan.action){status(s,o,plan.status,plan.reason);continue;}
    const result=api.command(s,plan.action,plan.p);
    if(!result?.ok){status(s,o,'blocked',result?.message||'The ordinary command could not be completed.');continue;}
    o.spent+=plan.cost;Object.assign(o,plan.after);o.lastAt=time(s);status(s,o,'working',result.message||`Issued ${plan.action.replaceAll('-',' ')}.`);record(s,o,'command',result.message||plan.reason,plan.action);
  }
}
function overview(s,api,f){
  const commitments=[],opportunities=[],situations=[];
  const add=(list,id,title,detail,section='organism',extra={})=>{if(!list.some(x=>x.id===id))list.push({id,title,detail:String(detail||''),section,...extra});};
  for(const p of waitableProjects(s))add(commitments,p.ref,p.name,selectedWaitBlocker(s,p,f,api)||p.reason||'Paid work is underway.','organism',{waitRef:p.ref,progress:Math.min(1,p.progress/p.duration)});
  for(const a of s.governance?.agreements||[])if(['active','breached'].includes(a.status))add(commitments,`agreement:${a.id}`,`${a.kind.replaceAll('-',' ')} at ${(a.siteIds||[]).map(id=>at(s,id)?.name||id).join(', ')}`,a.breach||(a.arrears?'Service is owed.':'Continuing agreement and its actual obligations.'),'others');
  for(const p of s.settlements?.programs||[])if(['active','breached'].includes(p.status))add(commitments,`settlement:${p.id}`,`Civic home at ${at(s,p.siteId)?.name||p.siteId}`,p.breach||`${Math.floor(p.sustained||0)} seconds of sustained service.`,'others');
  for(const p of s.regionalDevelopment?.projects||[])if(['active','suspended'].includes(p.status))add(commitments,`regional-development:${p.id}`,`${p.kind.replaceAll('_',' ')} at ${at(s,p.siteId)?.name||p.siteId}`,p.reason||'Maintained regional service.','territory');
  for(const p of [...(s.federation?.records||[]),...(s.federation?.voyages||[])])if(p.status==='offered')add(opportunities,`federation:${p.id}`,`A daughter proposes ${(p.kind||'joint voyage').replaceAll('_',' ')}`,p.reason||'Review her named contribution and retain or decline the offered consent.','others');
  if(s.event)add(situations,`decision:${s.event.id}`,s.event.title||'An unanswered moment',s.event.subtitle||'This decision is waiting for your answer.','chronicle');
  for(const x of s.sites.filter(x=>x.owned&&!x.ruined)){
    const r=f.siteRates?.[x.id];if(x.health<.8||r?.maintenanceDeficit>EPS||x.brownout>=30)add(situations,`body:${x.id}`,`${x.name} needs care`,r?.maintenanceDeficit>EPS?`Maintenance lacks ${r.maintenanceDeficit.toFixed(1)} local energy.`:`Body health ${Math.round(x.health*100)}%.`,'territory');
    if(!x.organs?.feeder&&x.feedstock>0&&x.biomass<28)add(opportunities,`bootstrap:${x.id}`,`Give ${x.name} a source of food`,'A feeder costs 18 local biomass. A collector supplies power, not biomass; use manual feeding or a real incoming supply route if the starting store is already spent.','organism');
  }
  for(const a of s.governance?.agreements||[])if(['breached','expired'].includes(a.status))add(situations,`broken:${a.id}`,`${a.kind.replaceAll('-',' ')} is ${a.status}`,a.breach||'Review the original parties and terms; automation cannot renew their consent.','others');
  if(s.lineage?.compact)add(commitments,'mother:compact','Mother’s accepted compact',s.lineage.compact.breach||`${s.lineage.compact.status}; ${Math.floor(s.lineage.compact.arrears||0)} seconds of arrears.`,'horizons');
  for(const o of s.lifeRhythm.orders)if(o.enabled&&['blocked','limited'].includes(o.status))add(situations,o.id,definition(o.kind).name,o.reason,'organism');
  const readable=id=>String(id||'undertaking').replaceAll('-',' ').replaceAll('_',' ');
  for(const key of ['lifeBody','lifeWorld'])for(const j of s[key]?.jobs||[])if((!j.status||j.status==='building')&&!commitments.some(x=>x.id.endsWith(`:${j.id}`)))add(commitments,`${key}:${j.id}`,`${readable(j.name||j.specializationId||j.definitionId||j.target||j.kind||j.id)} at ${at(s,j.siteId)?.name||j.siteId}`,j.reason||f[`${key}Rates`]?.[j.id]?.reason||'Paid local work remains underway.',key==='lifeBody'?'organism':'world',{progress:j.duration?Math.min(1,(j.progress||0)/j.duration):0});
  for(const p of Object.values(s.lifePolitics?.policies||{}))if(p.choice!=='off'){add(commitments,`policy:${p.id}`,`${readable(p.id)}: ${readable(p.choice)}`,p.reason||`Continuing policy at ${at(s,p.targetId)?.name||p.targetId}; ${(p.paid||0).toFixed(1)} biomass paid so far.`,'politics');if(p.reason)add(situations,`policy-pause:${p.id}`,`${readable(p.id)} needs attention`,p.reason,'politics');}
  for(const p of Object.values(s.lifePolitics?.projects||{}))if(p.status!=='completed')add(commitments,`political-project:${p.path}`,`${readable(p.path)} signature undertaking`,`Stage ${p.stage+1}; the next milestone must be established through the named material evidence.`,'politics');
  if(s.lifeStory?.pending)add(situations,`personal:${s.lifeStory.pending.threadId}`,'An unanswered personal encounter','Open People and situations to answer the existing moment. All standing orders wait.','people');
  for(const t of s.lifeStory?.threads||[])if(!['unmet','complete','closed'].includes(t.status))add(t.receipt?.status==='waiting'?commitments:situations,`personal-thread:${t.id}`,`${readable(t.id)}${t.siteId?` at ${at(s,t.siteId)?.name||t.siteId}`:''}`,t.receipt?.summary||'This personal thread remains open; its next scene follows real time and the outcome of already funded work.','people');
  for(const a of Object.values(s.lifeWorld?.ambitions||{}))if(a.siteId&&at(s,a.siteId)?.discovered&&['building','active'].includes(a.status))add(commitments,`independent:${a.id}`,`${readable(a.id)} at ${at(s,a.siteId).name}`,a.reason||`An independent institution’s own undertaking; stage ${a.stage+1}. Its reserves remain separate.`,'world');
  if(['offered','questioning'].includes(s.lifeWorld?.young?.status))add(opportunities,'young:question','A young mind has a question','Review the existing contact at Pelagos. No guidance or independence decision is automated.','world');
  // Optional expansion modules may expose simple, bounded summary rows. No
  // implicit reading of hidden intentions, no recursive traversal or mutation.
  for(const key of ['lifeBody','lifeStory','lifePolitics','lifeWorld'])for(const [field,list] of [['commitments',commitments],['opportunities',opportunities],['situations',situations]])for(const row of Array.isArray(s[key]?.[field])?s[key][field].slice(0,40):[])if(row&&typeof row.id==='string'&&typeof (row.title||row.name)==='string')add(list,`${key}:${row.id}`,row.title||row.name,row.detail||row.reason||'',row.section||'chronicle');
  return {commitments:commitments.slice(0,100),opportunities:opportunities.slice(0,60),situations:situations.slice(0,100)};
}
export function lifeRhythmView(s,api={},f={}){
  const r=s.lifeRhythm||createLifeRhythm(s);return {interval:LIFE_RHYTHM_INTERVAL,presets:LIFE_RHYTHM_PRESETS,reserves:LIFE_RHYTHM_RESERVES,orders:r.orders.map((o,i)=>{const p=orderPlan(s,o,api,f);return {...o,groupIds:[...o.groupIds],cohortIds:[...o.cohortIds],name:definition(o.kind).name,description:definition(o.kind).description,preview:p.action&&o.status==='blocked'?`Last ordinary command check: ${o.reason} The next scheduled check will revalidate.`:p.reason,status:p.action&&o.status==='blocked'?'blocked':p.status,first:i===0,last:i===r.orders.length-1};}),sites:s.sites.filter(x=>x.discovered).map(x=>({id:x.id,name:x.name,owner:x.owner||null,commanded:!controlled(s,x,api)})),vessels:(s.fleet?.vessels||[]).filter(v=>v.controllerId==='player').map(v=>({id:v.id,name:`${VESSEL_ROLES[v.role]?.name||'Vessel'} ${v.id}`})),partners:Object.entries(s.campaign.factions).map(([id])=>({id,name:id})),groups:(s.forces?.groups||[]).filter(g=>g.actorId==='player').map(g=>({id:g.id,name:`${g.formId} ${g.id}`})),cohorts:(s.settlements?.cohorts||[]).map(c=>({id:c.id,name:`${c.id}: ${c.count} from ${at(s,c.originId)?.name||'unrecorded origin'} (${c.location})`})),history:r.history.slice(-30).map(x=>({...x})),transition:r.transition&&!r.transition.seen?{...r.transition}:null,coda:s.ending?personalClosingEncounter(s):null,...overview({...s,lifeRhythm:r},api,f)};
}
export function restoreLifeRhythm(raw,s,legacy=false){
  if(legacy)return createLifeRhythm(s);
  const fail=()=>{throw new Error('The life-rhythm standing orders or presentation history are malformed.');};
  const shape=(v,keys)=>{if(!plain(v)||Object.keys(v).length!==keys.length||keys.some(k=>!Object.hasOwn(v,k)))fail();};
  const r=createLifeRhythm(s);shape(raw,Object.keys(r));
  if(raw.version!==1||!finite(raw.clock,LIFE_RHYTHM_INTERVAL)||raw.clock>=LIFE_RHYTHM_INTERVAL||!Number.isInteger(raw.serial)||!finite(raw.serial)||!Array.isArray(raw.orders)||raw.orders.length!==5||!Array.isArray(raw.history)||raw.history.length>120||!Number.isInteger(raw.lastAct)||raw.lastAct<1||raw.lastAct>5||raw.lastAct>s.campaign.act)fail();
  const kinds=new Set(),vessels=new Set();r.clock=raw.clock;r.serial=raw.serial;r.lastAct=raw.lastAct;
  r.orders=raw.orders.map(o=>{shape(o,Object.keys(freshOrder('reserve','hollow')));if(!definition(o.kind)||kinds.has(o.kind)||o.id!==`life-rhythm-${o.kind}`||typeof o.enabled!=='boolean'||!validConfig(o,s)||!Number.isInteger(o.runs)||!finite(o.runs,1000)||!finite(o.spent)||!phases.includes(o.phase)||!finite(o.cargo,o.amount)||o.kind!=='transport'&&o.cargo!==0||!['transport','evacuation'].includes(o.kind)&&o.phase!=='idle'||o.kind==='evacuation'&&!['idle','evacuating'].includes(o.phase)||o.kind==='transport'&&o.phase==='evacuating'||!statuses.includes(o.status)||typeof o.reason!=='string'||o.reason.length>800||o.lastAt!==null&&!finite(o.lastAt,time(s)))fail();kinds.add(o.kind);if(o.enabled&&o.vesselId){if(vessels.has(o.vesselId))fail();vessels.add(o.vesselId);}return {...o,groupIds:[...o.groupIds],cohortIds:[...o.cohortIds]};});
  const ids=new Set();r.history=raw.history.map(h=>{shape(h,['id','time','orderId','kind','action','detail']);if(typeof h.id!=='string'||!/^life-rhythm-event-[1-9]\d*$/.test(h.id)||Number(h.id.slice(18))>raw.serial||ids.has(h.id)||!finite(h.time,time(s))||h.orderId!==null&&!r.orders.some(o=>o.id===h.orderId)||!['configured','reset','command','coda','transition',...statuses].includes(h.kind)||h.action!==null&&!['reserve','supply','supply-purpose','production-update','regional-development-start','group-move','fleet-load','fleet-unload','fleet-voyage','settle-passengers'].includes(h.action)||typeof h.detail!=='string'||h.detail.length>800)fail();ids.add(h.id);return {...h};});
  if(raw.transition!==null){shape(raw.transition,['act','at','title','body','seen']);const t=raw.transition;if(!Number.isInteger(t.act)||t.act<2||t.act>raw.lastAct||!finite(t.at,time(s))||typeof t.title!=='string'||t.title.length>100||typeof t.body!=='string'||t.body.length>1500||typeof t.seen!=='boolean')fail();r.transition={...t};}
  if(raw.coda!==null){shape(raw.coda,['choice','at']);if(!s.ending||!['witness','remember','leave'].includes(raw.coda.choice)||!finite(raw.coda.at,time(s)))fail();r.coda={...raw.coda};}
  return r;
}
