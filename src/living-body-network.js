/** A projection of the installed body, plus paid in-place replacement work.
 * Banks, population, routes and old organ capital remain with their native owners. */
import { ORGANS } from './content.js';
import { LATE_ORGANS } from './late-content.js';
import { anatomyPlan, anatomyView, ANATOMY_ORGANS } from './anatomy.js';
import { distributedBodyOperatingCount, distributedBodyMaintenanceCount } from './distributed-body.js';
import { daughterAt, landUseReason, waterServiceAgreement } from './governance.js';
const defs = [...ORGANS, ...LATE_ORGANS], def = id => defs.find(d => d.id === id);
const at = (s,id) => s.sites?.find(t => t.id === (id?.id || id));
const jobs = s => s.livingBodyNetwork?.jobs || [];
const active = j => j.status === 'building';
const n = v => Number.isFinite(v) ? Math.max(0,v) : 0;
const no = reason => ({ok:false,reason,message:reason});
const yes = message => ({ok:true,reason:'',message});
const controlled = (s,t) => !!t?.discovered && t.owned && !t.ruined && t.health > 0 && t.owner !== 'sibling' && !daughterAt(s,t);
export const LIVING_BODY_FUNCTIONS = Object.freeze([
 {id:'digestion',name:'Digestion',organs:['feeder','furnace','reef','extractor','refinery']},
 {id:'circulation',name:'Circulation',organs:['heart','stellar_heart','conduit','relay','carrier_gate','worldroot']},
 {id:'cognition',name:'Cognition',organs:['senses','cortex','deepcortex','archive']},
 {id:'brood-defense',name:'Brood and defense',organs:['nursery','mobile_nursery','void_nursery','shell','bulwark']},
 {id:'human-services',name:'Human-facing services',organs:['collector','solar','canopy_organ','reef']},
]);
export const createLivingBodyNetwork = (s={}) => ({version:1,serial:0,lastTickAt:s.elapsed||0,jobs:[]});
const emptyMoltArchive=()=>({count:0,completed:0,cancelled:0,lost:0,cost:0,refund:0});
/** Installed organCosts, not terminal job detail, owns embodied capital. */
export function compactLivingBodyNetwork(s){
 const m=s.livingBodyNetwork;if(!m||m.jobs.length<=32)return;
 const done=m.jobs.filter(j=>!active(j)),ids=new Set(done.slice(0,Math.max(0,done.length-32)).map(j=>j.id));if(!ids.size)return;
 if(m.version===1){m.version=2;m.archive=emptyMoltArchive();}
 for(const j of m.jobs)if(ids.has(j.id)){m.archive.count++;m.archive[j.status]++;m.archive.cost+=j.cost;m.archive.refund+=j.refund;}
 m.jobs=m.jobs.filter(j=>!ids.has(j.id));
}
export const livingBodyWork = s => jobs(s).filter(active);
export const livingBodyAttention = s => livingBodyWork(s).reduce((v,j)=>v+j.attention,0);
export const livingBodyHeldMaterial = s => livingBodyWork(s).reduce((v,j)=>v+j.cost,0);
export function livingBodyNetworkDependencies(s,f={},api={}) {
 const known = new Set((s.sites||[]).filter(t=>controlled(s,t)&&(!api.nativeTargetVisible||api.nativeTargetVisible(s,t.id))).map(t=>t.id));
 const transfers=(f.transfers||[]).filter(t=>known.has(t.from)&&known.has(t.to)).map((t,i)=>({
  id:`body-supply:${t.from}:${t.to}:${i}`,sourceId:t.from,targetId:t.to,kind:'food',functioning:t.rate>0,
  delivered:n(t.rate),demand:n(t.requested??t.rate),reason:t.rate>0?'Actual allocated mixed-reserve transfer.':'No allocated delivery.',
 }));
 const services=[...known].filter(id=>n(f.siteRates?.[id]?.serviceDemand)>0).map(id=>{const r=f.siteRates[id];return {id:`body-services:${id}`,sourceId:id,targetId:id,kind:'power',functioning:r.service>=.999,delivered:n(r.serviceDemand)*Math.min(1,n(r.service)),demand:n(r.serviceDemand),reason:r.service>=.999?'Native essential services receive their operating allocation.':'Native essential service energy is interrupted.',unit:'energy/s'};});
 // Only the existing named water pact couples this service source to a
 // different site's population. Other serviceDemand is local energy, not a pipe.
 const agreement=waterServiceAgreement(s),city=at(s,'city');
 const sourceId=agreement?.siteIds[0]||(!(s.governance?.agreements||[]).some(a=>a.kind==='water-service')?f.waterSourceId:null);
 const source=at(s,sourceId),visible=t=>!!t?.discovered&&(!api.nativeTargetVisible||api.nativeTargetVisible(s,t.id));
 const water=[];
 if(s.actors?.cities?.pact&&source&&city?.owner==='cities'&&city.population>0&&visible(source)&&visible(city)){
  const fraction=f.waterSourceId===sourceId?Math.min(1,n(f.siteRates?.[sourceId]?.service)):0;
  water.push({id:`body-water:${agreement?.id||'legacy-pact'}`,sourceId,targetId:city.id,kind:'water',functioning:fraction>=.999,
   delivered:2*fraction,demand:2,unit:'energy/s',measure:'contract-equivalent filtration energy',agreementId:agreement?.id||null,
   sourceOwner:source.owner||'player',targetOwner:city.owner,serviceFraction:fraction,
   reason:fraction>=.999?'The named living source fulfills the Cities water-service pact.':f.waterSourceId!==sourceId?'The named water source is unavailable to the native pact.':'The named source lacks its native service allocation; Cities arrears accrue and payment stops.',
  });
 }
 return [...transfers,...services,...water];
}
export function livingBodyConnected(s,from,to,f={},api={}) {
 if(!controlled(s,at(s,from))||!controlled(s,at(s,to)))return false;
 if(from===to)return true;
 if(api.route)return !!api.route(s,from,to);
 const links=(f.logisticsLinks||[]).filter(e=>e.capacity>0&&e.ids?.every(id=>controlled(s,at(s,id))));
 const seen=new Set([from]),queue=[from];
 for(let i=0;i<queue.length&&i<128;i++)for(const e of links)if(e.ids.includes(queue[i]))for(const id of e.ids){if(id===to)return true;if(!seen.has(id)){seen.add(id);queue.push(id);}}
 return false;
}
export function livingBodyGrowthPreview(s,siteId,organId,api={}) {
 const t=at(s,siteId),d=def(organId);if(!t||!d||!controlled(s,t)||api.nativeTargetVisible&&!api.nativeTargetVisible(s,t.id))return null;
 const physical=anatomyPlan(s,t,d.id),quote=api.bodyPlanOrganQuote?.(s,d.id,t.id);
 return {siteId:t.id,organId:d.id,name:d.name,cost:quote?.cost??null,duration:d.duration,attention:d.attention||1,
  energy:2,footprint:ANATOMY_ORGANS[d.id],physical,capability:{gather:d.rate||0,defense:d.defense||(d.id==='shell'?3:0),transport:d.transport||0,attention:d.attentionSupply||(d.id==='cortex'?2:0)},
  continuingAppetite:{energy:d.energy||0,fuel:d.fuel||0},disabledReason:quote?.disabledReason||physical.reason||(!quote?'Native growth quote is unavailable.':''),
  action:{action:'build',payload:{siteId:t.id,id:d.id}},description:'Paid installation changes anatomy only after native work completes. Mixed reserves do not retain individual source identities.'};
}
function bodyScale(s,id){const area=(s.planetaryScale?.districts||[]).filter(d=>d.regionId===`site:${id}`).reduce((sum,d)=>sum+n(d.areaKm2),0);return area>=100000?'continental organ network':area>=100?'regional organ network':area>=1?'urban organ complex':'nest organs';}
export function livingBodyNetworkView(s,f={},api={}) {
 const nodes=(s.sites||[]).filter(t=>controlled(s,t)&&(!api.nativeTargetVisible||api.nativeTargetVisible(s,t.id))).slice(0,128).map(t=>{
  const rate=f.siteRates?.[t.id],organs=defs.filter(d=>n(t.organs[d.id])>0).map(d=>({id:d.id,name:d.name,installed:t.organs[d.id],operating:distributedBodyOperatingCount(s,t,d.id),dormant:(s.distributedBody?.sleepers||[]).find(r=>r.siteId===t.id&&r.organId===d.id)?.amount||0,molting:livingBodyWork(s).filter(j=>j.siteId===t.id&&j.fromOrganId===d.id).length,capital:(t.organCosts[d.id]||[]).reduce((v,c)=>v+c,0),space:ANATOMY_ORGANS[d.id].space*t.organs[d.id],maintenance:(d.energy||0)*distributedBodyMaintenanceCount(s,t,d.id)}));
  return {id:t.id,siteId:t.id,name:t.name,scale:bodyScale(s,t.id),organs,anatomy:anatomyView(s,t,{includeOptions:false}),
   functions:LIVING_BODY_FUNCTIONS.map(g=>({...g,organs:organs.filter(o=>g.organs.includes(o.id)),operating:organs.filter(o=>g.organs.includes(o.id)).reduce((v,o)=>v+o.operating,0)})),
   status:t.health<=0?'lost':livingBodyWork(s).some(j=>j.siteId===t.id)?'molting':rate?.maintenanceFactor<1?'support-shortfall':organs.length&&organs.every(o=>!o.operating)?'dormant':'operating',
   nativeServices:(s.hungerServices?.jobs||[]).filter(j=>j.siteId===t.id&&['building','active','suspended'].includes(j.status)).map(j=>({id:j.id,kind:j.kind,status:j.status,paidCapital:j.cost,reason:j.reason})),
   allocation:rate?{maintenance:rate.maintenance,maintenanceFactor:rate.maintenanceFactor,gather:rate.gather,service:rate.service,serviceDemand:rate.serviceDemand,importRate:rate.importRate,exportRate:rate.transfer}:null,
   connections:(f.logisticsLinks||[]).filter(e=>e.ids.includes(t.id)&&e.ids.every(id=>controlled(s,at(s,id)))),
   silhouette:organs.map(o=>({organId:o.id,count:o.installed,operating:o.operating,space:o.space})),
   concentration:organs.length?Math.max(...organs.map(o=>o.space))/Math.max(1,organs.reduce((v,o)=>v+o.space,0)):0,
  };
 });
 const selected=at(s,s.selectedSite);
 return {visible:nodes.length>0,archive:structuredClone(s.livingBodyNetwork?.archive||emptyMoltArchive()),nodes,dependencies:livingBodyNetworkDependencies(s,f,api),jobs:jobs(s).filter(j=>!api.nativeTargetVisible||api.nativeTargetVisible(s,j.siteId)).map(j=>({...j,crisisId:'city-molt',action:active(j)?{action:'living-body-cancel',payload:{id:j.id}}:null})),
  previews:controlled(s,selected)&&(!api.nativeTargetVisible||api.nativeTargetVisible(s,selected.id))?defs.map(d=>livingBodyGrowthPreview(s,selected.id,d.id,api)):[],
  explanation:'Distributed organs occupy and maintain real additional tissue; a single concentrated organ is cheaper to maintain than several copies but loses all its local output when interrupted. Routes share native freight capacity.'};
}
export function livingBodyWorkReason(s,j,api={}) {
 const t=at(s,j.siteId);
 if(!controlled(s,t))return 'The original controlled body is unavailable.';
 if((t.owner||null)!==j.ownerAtStart)return 'The territorial authority changed.';
 if(!t.organs[j.fromOrganId]||!t.organCosts[j.fromOrganId]?.includes(j.sourceCapital))return 'The exact paid source anatomy is unavailable.';
 return api.authorityReason?.(s,t)||landUseReason(s,t,'infrastructure')||'';
}
export function livingBodyMoltQuote(s,p,api={}) {
 const t=at(s,p.siteId||s.selectedSite),d=def(p.organId),old=def(p.fromOrganId);
 if(!controlled(s,t)||!d||!old||d.id===old.id)return no('Choose two different real organs in your controlled body.');
 if(['heart','stellar_heart','worldroot','ark'].includes(old.id)||['ark','worldroot'].includes(d.id))return no('Keep survival anchors and vessel foundations intact; use their native packing or construction operation.');
 if(!distributedBodyOperatingCount(s,t,old.id)||!t.organCosts[old.id]?.length)return no('The source must be installed, awake and paid.');
 if(livingBodyWork(s).some(j=>j.siteId===t.id))return no('Finish or cancel the current local molt.');
 if((s.projects||[]).some(j=>j.siteId===t.id)||['mobility','regionalMobility','distributedBody','hungerSwarm'].some(k=>(s[k]?.jobs||[]).some(j=>(j.siteId===t.id||j.sourceId===t.id)&&(!j.status||j.status==='building'))))return no('Finish existing local growth, movement, processing or waking work first.');
 const sourceCapital=t.organCosts[old.id].at(-1),physical=anatomyPlan(s,t,d.id,{fromOrganId:old.id});
 if(!Number.isFinite(sourceCapital)||sourceCapital<=0)return no('The source needs a positive native paid-capital receipt.');
 if(!physical.allowed)return no(physical.reason);
 // The normal quote supplies knowledge, authority and budget gates. The detached
 // candidate credits only the organ physically being replaced, never free room.
 const candidate={...s,sites:s.sites.map(x=>x===t?{...x,organs:{...x.organs,[old.id]:x.organs[old.id]-1},organCosts:{...x.organCosts,[old.id]:x.organCosts[old.id].slice(0,-1)}}:x)};
 const q=api.bodyPlanOrganQuote?.(candidate,d.id,t.id);
 if(!q||q.disabledReason)return no(q?.disabledReason||'The native growth quote is unavailable.');
 const why=api.authorityReason?.(s,t)||landUseReason(s,t,'infrastructure')||api.projectReason?.(s,q.cost,t,d.attention||1);
 if(why)return no(why);
 if(!Number.isFinite(q.cost)||q.cost<=0||t.biomass<q.cost)return no('The local reserve cannot pay the new tissue.');
 return {...yes('The source stops operating during paid replacement.'),cost:q.cost,duration:d.duration,energy:2,attention:d.attention||1,sourceCapital,physical,siteId:t.id,fromOrganId:old.id,target:d.id,interruption:old.name};
}
export function livingBodyAction(s,action,p={},api={}) {
 if(!action?.startsWith('living-body-'))return null;
 if(s.event||s.ending)return no('Resolve the current moment first.');
 if(action==='living-body-cancel'){
  const j=livingBodyWork(s).find(j=>j.id===p.id);if(!j)return no('Choose an unfinished molt.');
  const reason=livingBodyWorkReason(s,j,api);if(reason)return no(reason);
  j.refund=j.cost*(1-j.progress/j.duration);at(s,j.siteId).biomass+=j.refund;s.stats.recovered+=j.refund;s.stats.lost+=j.cost-j.refund;j.status='cancelled';j.endedAt=s.elapsed;j.reason='Original anatomy resumes; only unworked new material returns.';return yes(j.reason);
 }
 if(action!=='living-body-molt')return no('Unknown body operation.');
 if(p.confirm!==true)return no('Confirm the temporary loss of this organ’s real services, production and defense.');
 const q=livingBodyMoltQuote(s,p,api);if(!q.ok)return q;
 const m=s.livingBodyNetwork??(s.livingBodyNetwork=createLivingBodyNetwork(s));compactLivingBodyNetwork(s);if(m.jobs.length>=256)return no('Finish existing replacements before beginning another molt.');
 const t=at(s,q.siteId);t.biomass-=q.cost;s.stats.spent+=q.cost;
 const j={id:`living-molt-${++m.serial}`,kind:'molt',siteId:t.id,fromOrganId:q.fromOrganId,target:q.target,sourceCapital:q.sourceCapital,cost:q.cost,duration:q.duration,energy:q.energy,attention:q.attention,progress:0,refund:0,status:'building',startedAt:s.elapsed,endedAt:null,ownerAtStart:t.owner||null,reason:''};m.jobs.push(j);
 return {...yes('Paid molt begun. Original tissue remains physically present but its output is interrupted.'),id:j.id};
}
export function livingBodyGuard(s,action,p={}) {
 if(action?.startsWith('living-body-'))return '';
 const id=p.siteId||p.sourceId||s.selectedSite;
 if(livingBodyWork(s).some(j=>j.siteId===id)&&(/^(body-|mobility-|regional-mobility-|life-hunger-swarm-)/.test(action)||['reabsorb','molt','delegate','descendant-create','strategic-withdrawal','ark-mobilize','fleet-mobilize'].includes(action)))return 'Finish or cancel this body’s paid molt before removing or recommitting its source anatomy.';
 return '';
}
export function livingBodyTick(s,f={},dt=0,api={}) {
 const m=s.livingBodyNetwork;if(!m||s.ending||!(dt>0))return;
 dt=Math.min(dt,Math.max(0,s.elapsed-m.lastTickAt));if(!dt)return;m.lastTickAt=s.elapsed;compactLivingBodyNetwork(s);
 for(const j of livingBodyWork(s)){
  const t=at(s,j.siteId);
  if(!controlled(s,t)||(t.owner||null)!==j.ownerAtStart){j.status='lost';j.endedAt=s.elapsed;j.reason='The replacement material was lost with the original command.';s.stats.lost+=j.cost;continue;}
  const why=livingBodyWorkReason(s,j,api),rate=f.hungerRates?.[j.id]||f.livingBodyRates?.[j.id];j.reason=why||rate?.reason||'Waiting for native energy and shared attention.';
  if(why)continue;
  j.progress=Math.min(j.duration,j.progress+dt*Math.min(1,n(rate?.rate)));
  if(j.progress+1e-8<j.duration)continue;
  const i=t.organCosts[j.fromOrganId].lastIndexOf(j.sourceCapital);if(i<0)continue;
  t.organCosts[j.fromOrganId].splice(i,1);t.organs[j.fromOrganId]--;t.organs[j.target]=(t.organs[j.target]||0)+1;
  (t.organCosts[j.target]??=[]).push(j.sourceCapital+j.cost);j.progress=j.duration;j.status='completed';j.endedAt=s.elapsed;j.reason='Old capital and paid new tissue are installed as one replacement organ.';
 }
}
export function restoreLivingBodyNetwork(raw,s) {
 if(raw===undefined)return createLivingBodyNetwork(s);
 const fail=()=>{throw Error('Invalid living body network.');},num=(x,max=1e15)=>Number.isFinite(x)&&x>=0&&x<=max,keys=(o,k)=>o&&Object.keys(o).sort().join('|')===k.split(' ').sort().join('|');
 if(!keys(raw,raw.version===2?'version serial lastTickAt jobs archive':'version serial lastTickAt jobs')||![1,2].includes(raw.version)||!Number.isSafeInteger(raw.serial)||raw.serial<0||!num(raw.lastTickAt,s.elapsed)||!Array.isArray(raw.jobs)||raw.jobs.length>256||(raw.version===1?raw.serial!==raw.jobs.length:!keys(raw.archive,'count completed cancelled lost cost refund')))fail();
 if(raw.version===2){for(const[k,v]of Object.entries(raw.archive))if(!num(v)||!['cost','refund'].includes(k)&&!Number.isSafeInteger(v))fail();if(raw.archive.count!==raw.archive.completed+raw.archive.cancelled+raw.archive.lost||raw.archive.refund>raw.archive.cost||raw.serial!==raw.archive.count+raw.jobs.length)fail();}
 const sites=new Set();let previousId=0;
 for(const [i,j] of raw.jobs.entries()){
  if(!keys(j,'id kind siteId fromOrganId target sourceCapital cost duration energy attention progress refund status startedAt endedAt ownerAtStart reason')||!/^living-molt-[1-9]\d*$/.test(j.id)||Number(j.id.slice(12))<=previousId||Number(j.id.slice(12))>raw.serial||raw.version===1&&j.id!==`living-molt-${i+1}`||j.kind!=='molt'||!at(s,j.siteId)||!def(j.target)||!def(j.fromOrganId)||j.target===j.fromOrganId||j.energy!==2||j.attention!==(def(j.target).attention||1)||j.duration!==def(j.target).duration)fail();
  previousId=Number(j.id.slice(12));
  for(const k of ['sourceCapital','cost','duration','progress','refund','startedAt'])if(!num(j[k]))fail();
  if(j.sourceCapital<=0||j.cost<=0||j.progress>j.duration||j.refund>j.cost||j.startedAt>s.elapsed||j.progress>s.elapsed-j.startedAt+1e-7||typeof j.reason!=='string'||j.reason.length>1000||j.ownerAtStart!==null&&!s.campaign?.factions?.[j.ownerAtStart])fail();
  if(!['building','completed','cancelled','lost'].includes(j.status))fail();
  if(active(j)){
   if(j.endedAt!==null||j.refund!==0||j.progress>=j.duration||sites.has(j.siteId)||!at(s,j.siteId).organCosts[j.fromOrganId]?.includes(j.sourceCapital))fail();sites.add(j.siteId);
  }else if(!num(j.endedAt,s.elapsed)||j.endedAt<j.startedAt||j.status==='completed'&&j.progress!==j.duration||j.status==='cancelled'&&Math.abs(j.refund-j.cost*(1-j.progress/j.duration))>1e-7||j.status!=='cancelled'&&j.refund!==0)fail();
 }
 return structuredClone(raw);
}
