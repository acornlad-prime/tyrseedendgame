/** Bounded operational plans over native source, freight, reserve and growth owners.
 * Amounts below are observations/limits, never another spendable stock. */
import { hungerSwarmView } from './hunger-swarm.js';
import { livingBodyGrowthPreview, livingBodyConnected } from './living-body-network.js';
import { distributedBodyOperatingCount } from './distributed-body.js';
import { daughterAt } from './governance.js';
const at=(s,id)=>s.sites?.find(t=>t.id===(id?.id||id));
const rows=s=>s.feedingFronts?.plans||[];
const no=reason=>({ok:false,reason,message:reason}),yes=message=>({ok:true,reason:'',message});
const terminal=p=>['completed','cancelled','lost','discarded'].includes(p.status);
const sourceJob=(s,p)=>(s.hungerSwarm?.jobs||[]).find(j=>j.id===p.nativeJobId);
const gathered=(s,id)=>s.hungerBiosphere?.regions?.[id]?.harvestedStock||0;
const control=(s,t)=>!!t?.owned&&t.discovered&&!t.ruined&&t.health>0&&t.owner!=='sibling'&&!daughterAt(s,t);
const command=(s,a,p,api)=>api.command?.(s,a,p)||no('The native command dispatcher is unavailable.');
export const FEEDING_FRONT_PLANS=Object.freeze([
 {id:'rapid',name:'Rapid stripping',description:'Paid finite-source processing. Fast, conspicuous and permanently depleting; a captured region is not yet food.'},
 {id:'managed',name:'Managed extraction',description:'Native balanced-surplus gathering preserves a productive source floor. Slower output still competes for energy, local reserves and freight.'},
 {id:'infrastructure',name:'Living infrastructure',description:'Native conversion supplies the selected paid installation as usable material arrives. Material is committed to real anatomy, not awarded as a free organ.'},
]);
const emptyArchive=()=>({count:0,completed:0,cancelled:0,lost:0,discarded:0,delivered:0,growthCost:0});
export const createFeedingFronts=(s={})=>({version:2,serial:0,lastTickAt:s.elapsed||0,plans:[],archive:emptyArchive()});
/** Retire presentation detail, never source material or installed anatomy. The
 * stable serial is not an array index; unfinished receipts remain untouched. */
export function compactFeedingFronts(s){
 const m=s.feedingFronts;if(!m)return;
 if(m.version===1){m.version=2;m.archive=emptyArchive();}
 if(m.plans.length<=32)return;
 const done=m.plans.filter(terminal),remove=new Set(done.slice(0,Math.max(0,done.length-32)).map(p=>p.id));
 if(!remove.size)return;
 for(const p of m.plans)if(remove.has(p.id)){m.archive.count++;m.archive[p.status]++;m.archive.delivered+=p.delivered;m.archive.growthCost+=p.growthCost;}
 m.plans=m.plans.filter(p=>!remove.has(p.id));
}

function nativeOutput(s,p){return p.plan==='managed'?Math.max(0,gathered(s,p.siteId)-p.harvestStart):(sourceJob(s,p)?.yielded||0);}
// Only observed processed output opens delivery. The native build still checks real
// unreserved receiving stock; this is never credit against future source yield.
function sourceReady(s,p){return nativeOutput(s,p)+1e-7>=p.goal||sourceJob(s,p)?.status==='complete';}
export function feedingFrontsQuote(s,p,api={}) {
 const t=at(s,p.siteId||s.selectedSite),receiver=at(s,p.receiverId||t?.id),kind=FEEDING_FRONT_PLANS.find(d=>d.id===p.plan);
 if(!kind||!control(s,t)||!control(s,receiver))return no('Choose a known controlled source and receiving body.');
 if(rows(s).filter(x=>!terminal(x)).length>=16||rows(s).some(x=>!terminal(x)&&x.siteId===t.id))return no('Finish or cancel the existing front here; at most sixteen fronts may operate.');
 if(receiver.id!==t.id&&receiver.id!==api.home?.(s)?.id)return no('Use this front or the current native receiving heart. Other destinations need their own real transport undertaking.');
 if(!['feeder','furnace','reef','extractor','refinery'].some(id=>distributedBodyOperatingCount(s,t,id)>0))return no('Install awake local processing anatomy first.');
 const growth=livingBodyGrowthPreview(s,receiver.id,p.organId,api);
 if(!growth||!Number.isFinite(growth.cost)||growth.cost<=0)return no('Select a real native organ and growth quote.');
 const maxCost=p.maxCost??growth.cost;if(!Number.isFinite(maxCost)||maxCost<growth.cost||maxCost>1e9)return no('Approve a bounded maximum growth cost at least as large as the current quote.');
 const why=api.authorityReason?.(s,t)||api.authorityReason?.(s,receiver);if(why)return no(why);
 return {...yes('The plan coordinates native work without creating resources.'),siteId:t.id,receiverId:receiver.id,plan:kind.id,organId:p.organId,maxCost,goal:Math.min(1800,maxCost),growth};
}
export function feedingFrontsAction(s,action,p={},api={}) {
 if(!action?.startsWith('feeding-front-'))return null;
 if(s.event||s.ending)return no('Resolve the current moment first.');
 if(action==='feeding-front-start'){
  const q=feedingFrontsQuote(s,p,api);if(!q.ok)return q;
  if(p.confirm!==true)return no('Confirm this source plan and its bounded paid growth order.');
  let nativeJobId=null;
  if(q.plan==='managed'){
   if(s.livingPlanet?.regions?.[q.siteId]?.policy!=='balanced'){
    const r=command(s,'life-planet-policy',{siteId:q.siteId,policy:'balanced'},api);if(!r?.ok)return r;
   }
  }else{
   const a=`life-hunger-swarm-${q.plan==='rapid'?'harvest':'convert'}`;
   const r=command(s,a,{siteId:q.siteId},api);if(!r?.ok)return r;
   nativeJobId=(s.hungerSwarm?.jobs||[]).at(-1)?.id;
   if(!nativeJobId)throw Error('Successful native feeding command omitted its source job.');
  }
  const m=s.feedingFronts??(s.feedingFronts=createFeedingFronts(s));compactFeedingFronts(s);
  const row={id:`feeding-front-${++m.serial}`,siteId:q.siteId,receiverId:q.receiverId,plan:q.plan,organId:q.organId,maxCost:q.maxCost,goal:q.goal,ownerAtStart:at(s,q.siteId).owner||null,receiverOwnerAtStart:at(s,q.receiverId).owner||null,nativeJobId,harvestStart:gathered(s,q.siteId),startedAt:s.elapsed,status:'processing',paused:false,processedAt:null,delivered:0,deliveryTicks:0,lastDeliveryAt:null,growthProjectId:null,growthCost:0,growthStartedAt:null,completedAt:null,endedAt:null,reason:''};
  rows(s).push(row);return {...yes('Source work and bounded growth plan accepted. Processing, delivery and installation remain separate.'),id:row.id};
 }
 const r=rows(s).find(r=>r.id===p.id);if(!r||terminal(r))return no('Choose an unfinished feeding front.');
 if(!control(s,at(s,r.siteId))||(at(s,r.siteId).owner||null)!==r.ownerAtStart)return no('The original source authority is unavailable.');
 if(action==='feeding-front-pause'||action==='feeding-front-resume'){
  r.paused=action==='feeding-front-pause';r.reason=r.paused?'Front commitment paused. Managed gathering remains with its existing native policy.':'';return yes(r.reason||'Front commitment resumed.');
 }
 if(action==='feeding-front-cancel'||action==='feeding-front-discard'){
  const j=sourceJob(s,r);
  if(j?.status==='building'){
   const result=command(s,action==='feeding-front-discard'?'life-hunger-swarm-discard':'life-hunger-swarm-cancel',{id:j.id,confirm:p.confirm===true},api);if(!result?.ok)return result;
  }else if(action==='feeding-front-discard')return no('Only unprocessed reserved source can be discarded. Delivered mixed reserves are not this source.');
  r.status=action==='feeding-front-discard'?'discarded':'cancelled';r.endedAt=s.elapsed;r.reason='The plan has ended. Consumed ground stays consumed; paid growth and installed anatomy remain.';return yes(r.reason);
 }
 return no('Unknown feeding-front action.');
}
/** Called by the native transfer loop only after its exact debit and credit.
 * Once-per-tick receipts prevent replay. This records mixed-reserve delivery,
 * not an invented claim that a particular person became an organ. */
export function feedingFrontRecordDelivery(s,from,to,amount){
 if(!Number.isFinite(amount)||amount<=0)return;
 const r=rows(s).find(p=>p.siteId===from&&p.receiverId===to&&['processing','delivery'].includes(p.status)&&!p.paused);
 if(!r||r.lastDeliveryAt===s.elapsed)return;
 const next=Math.min(Math.min(r.goal,nativeOutput(s,r)),r.delivered+amount);if(next<=r.delivered)return;
 r.delivered=next;r.deliveryTicks++;r.lastDeliveryAt=s.elapsed;
}
export function feedingFrontProjectCompleted(s,p){
 if(p.kind!=='build')return;
 const r=rows(s).find(r=>r.growthProjectId===p.id&&r.status==='growing');if(!r)return;
 if(p.siteId!==r.receiverId||p.target!==r.organId||p.cost!==r.growthCost)throw Error('Feeding-front growth receipt mismatch.');
 r.completedAt=s.elapsed;
 if(sourceJob(s,r)?.status==='building'){r.status='finishing-source';r.reason='Paid anatomy is operating. The remaining finite source is still processing and can be paused or cancelled.';}
 else{r.status='completed';r.endedAt=s.elapsed;r.reason='Native paid growth and source processing completed.';}
}
export function feedingFrontsTick(s,f={},dt=0,api={}){
 const m=s.feedingFronts;if(!m||s.ending||!(dt>0))return;
 dt=Math.min(dt,Math.max(0,s.elapsed-m.lastTickAt));if(!dt)return;m.lastTickAt=s.elapsed;compactFeedingFronts(s);
 for(const r of rows(s).filter(r=>!terminal(r))){
  const t=at(s,r.siteId),receiver=at(s,r.receiverId);
  if(!control(s,t)||!control(s,receiver)||(t.owner||null)!==r.ownerAtStart||(receiver.owner||null)!==r.receiverOwnerAtStart){r.status='lost';r.endedAt=s.elapsed;r.reason='The original source or receiving authority was lost. Native jobs retain their own loss/cancellation rules.';continue;}
  const j=sourceJob(s,r);
  if(j&&['cancelled','lost','discarded'].includes(j.status)){r.status=j.status;r.endedAt=s.elapsed;r.reason=j.reason;continue;}
  if(r.paused)continue;
  if(r.status==='finishing-source'){
   if(j?.status==='complete'){r.status='completed';r.endedAt=s.elapsed;r.reason='Paid anatomy is operating and the remaining source processing is complete.';}
   else r.reason=j?.reason||'Paid anatomy is operating; the remaining source is still processing.';
   continue;
  }
  if(r.status==='processing'){
   if(r.plan==='managed'&&!['balanced','reserve'].includes(s.livingPlanet?.regions?.[r.siteId]?.policy)){r.reason='Restore a bounded-surplus or protected-source policy; a plan cannot override your later decision.';continue;}
   if(!sourceReady(s,r)){r.reason=j?.reason||'Waiting for actual local source processing.';continue;}
   r.processedAt=s.elapsed;r.status='delivery';r.reason='Recovered output is in the local mixed reserve; native circulation must actually deliver it.';
   if(r.siteId===r.receiverId)r.delivered=Math.min(r.goal,nativeOutput(s,r));
  }
  if(r.status==='delivery'){
   if(r.siteId!==r.receiverId&&!livingBodyConnected(s,r.siteId,r.receiverId,f,api)){r.reason='Restore the real circulation route or grow at the front instead.';continue;}
   if(r.delivered+1e-7<Math.min(r.goal,nativeOutput(s,r))){r.reason='Waiting for actual transfer above local reserve and operating needs.';continue;}
   const q=livingBodyGrowthPreview(s,r.receiverId,r.organId,api);
   if(!q||q.disabledReason||q.cost>r.maxCost){r.reason=q?.cost>r.maxCost?'The native growth cost exceeds the approved limit. Cancel and review a new plan.':q?.disabledReason||'The native growth quote is unavailable.';continue;}
   const result=command(s,'build',{siteId:r.receiverId,id:r.organId},api);if(!result?.ok){r.reason=result?.message||'Native growth is blocked.';continue;}
   const j=(s.projects||[]).at(-1);if(!j||j.kind!=='build'||j.target!==r.organId||j.siteId!==r.receiverId)throw Error('Successful native growth omitted its exact project.');
   r.growthProjectId=j.id;r.growthCost=j.cost;r.growthStartedAt=s.elapsed;r.status='growing';r.reason='Real receiving material is committed; installation awaits allocated native work.';
  }else if(r.status==='growing'&&!(s.projects||[]).some(p=>p.id===r.growthProjectId)){
   r.status='cancelled';r.endedAt=s.elapsed;r.reason='The native growth project ended without a completion receipt. No replacement is automatically bought.';
  }
 }
}
export function feedingFrontsCrises(s,f={}){
 return rows(s).filter(r=>!terminal(r)).flatMap(r=>{
  const source=f.siteRates?.[r.siteId],j=sourceJob(s,r),processing=j?.status==='building'?j.stock/j.duration:source?.gather||0;
  const outgoing=(f.transfers||[]).filter(t=>t.from===r.siteId&&t.to===r.receiverId).reduce((n,t)=>n+t.rate,0);
  if(r.siteId===r.receiverId||processing<=outgoing+1e-7&&r.status!=='delivery')return [];
  return [{id:`front-overrun:${r.id}`,crisisId:'front-overrun',siteId:r.siteId,frontId:r.id,processingRate:processing,deliveryRate:outgoing,reason:r.reason||'Processing is outrunning actual circulation.',irreversibleConsumed:j?.processed||0,destroyed:j?.lostStock||0,
   actions:[{label:r.paused?'Resume front':'Pause front',action:r.paused?'feeding-front-resume':'feeding-front-pause',payload:{id:r.id}},
    {label:'Grow real circulation',action:'build',payload:{siteId:r.siteId,id:'conduit'}},
    {label:'Cancel; return only unprocessed source',action:'feeding-front-cancel',payload:{id:r.id}},
    ...(j?.status==='building'?[{label:'Destroy unprocessed material without food credit',action:'feeding-front-discard',payload:{id:r.id,confirm:true}}]:[])]}];
 });
}
export function feedingFrontsView(s,f={},api={}){
 const selected=at(s,s.selectedSite),visible=t=>control(s,t)&&(!api.nativeTargetVisible||api.nativeTargetVisible(s,t.id)),options=visible(selected)?FEEDING_FRONT_PLANS.map(p=>({...p,action:{action:'feeding-front-start',payload:{siteId:selected.id,receiverId:selected.id,plan:p.id,organId:'conduit',confirm:true}},quote:feedingFrontsQuote(s,{siteId:selected.id,plan:p.id,organId:'conduit'},api)})):[];
 return {visible:visible(selected),archive:structuredClone(s.feedingFronts?.archive||emptyArchive()),plans:rows(s).filter(r=>visible(at(s,r.siteId))&&visible(at(s,r.receiverId))).map(r=>({...r,source:at(s,r.siteId)?.name,receiver:at(s,r.receiverId)?.name,output:nativeOutput(s,r),sourceReceipt:r.nativeJobId,remainingSource:at(s,r.siteId)?.feedstock,sourceStatus:sourceJob(s,r)?.status||'managed',reservedSourceRemaining:sourceJob(s,r)?.status==='building'?Math.max(0,sourceJob(s,r).stock-sourceJob(s,r).processed):0,growthInstalled:r.completedAt!==null,firstGrowthSeconds:r.completedAt===null?null:r.completedAt-r.startedAt,paidGrowth:r.growthCost,actions:terminal(r)?[]:[{label:r.paused?'Resume':'Pause',action:r.paused?'feeding-front-resume':'feeding-front-pause',payload:{id:r.id}},{label:'Cancel plan',action:'feeding-front-cancel',payload:{id:r.id}}]})),options,crises:feedingFrontsCrises(s,f).filter(c=>visible(at(s,c.siteId))),nativeSourceOptions:visible(selected)?hungerSwarmView(s,api,f).options:[],explanation:'Captured ground is not digested material; local output is not delivery; delivered mixed reserves are not installed anatomy. Native owners debit each step exactly once.'};
}
export function restoreFeedingFronts(raw,s){
 if(raw===undefined)return createFeedingFronts(s);
 const fail=()=>{throw Error('Invalid feeding-front plans.');},num=(v,max=1e15)=>Number.isFinite(v)&&v>=0&&v<=max,keys=(o,k)=>o&&Object.keys(o).sort().join('|')===k.split(' ').sort().join('|');
 if(!keys(raw,raw.version===2?'version serial lastTickAt plans archive':'version serial lastTickAt plans')||![1,2].includes(raw.version)||!Number.isSafeInteger(raw.serial)||raw.serial<0||!num(raw.lastTickAt,s.elapsed)||!Array.isArray(raw.plans)||raw.plans.length>128||(raw.version===1?raw.serial!==raw.plans.length:!keys(raw.archive,'count completed cancelled lost discarded delivered growthCost')))fail();
 if(raw.version===2){for(const [k,v]of Object.entries(raw.archive))if(!num(v)||!['delivered','growthCost'].includes(k)&&!Number.isSafeInteger(v))fail();if(raw.archive.count!==raw.archive.completed+raw.archive.cancelled+raw.archive.lost+raw.archive.discarded||raw.serial!==raw.archive.count+raw.plans.length)fail();}
 const sources=new Set(),nativeIds=new Set();let previousId=0;
 for(const [i,r] of raw.plans.entries()){
  if(!keys(r,'id siteId receiverId plan organId maxCost goal ownerAtStart receiverOwnerAtStart nativeJobId harvestStart startedAt status paused processedAt delivered deliveryTicks lastDeliveryAt growthProjectId growthCost growthStartedAt completedAt endedAt reason')||!/^feeding-front-[1-9]\d*$/.test(r.id)||Number(r.id.slice(14))<=previousId||Number(r.id.slice(14))>raw.serial||raw.version===1&&r.id!==`feeding-front-${i+1}`||!at(s,r.siteId)||!at(s,r.receiverId)||!FEEDING_FRONT_PLANS.some(p=>p.id===r.plan)||typeof r.organId!=='string'||!Object.hasOwn(at(s,r.receiverId).organs,r.organId))fail();
  previousId=Number(r.id.slice(14));
  for(const k of ['maxCost','goal','harvestStart','startedAt','delivered','deliveryTicks','growthCost'])if(!num(r[k]))fail();
  if(r.maxCost<=0||r.maxCost>1e9||r.goal!==Math.min(1800,r.maxCost)||r.delivered>r.goal+1e-7||r.growthCost>r.maxCost||!Number.isSafeInteger(r.deliveryTicks)||r.startedAt>s.elapsed||r.harvestStart>gathered(s,r.siteId)+1e-7||typeof r.paused!=='boolean'||typeof r.reason!=='string'||r.reason.length>2000)fail();
  for(const k of ['processedAt','lastDeliveryAt','growthStartedAt','completedAt','endedAt'])if(r[k]!==null&&(!num(r[k],s.elapsed)||r[k]<r.startedAt))fail();
  for(const [key,id] of [['ownerAtStart',r.ownerAtStart],['receiverOwnerAtStart',r.receiverOwnerAtStart]])if(id!==null&&!s.campaign?.factions?.[id])fail();
  if(!['processing','delivery','growing','finishing-source','completed','cancelled','lost','discarded'].includes(r.status)||(terminal(r)!==(r.endedAt!==null)))fail();
  if(!terminal(r)){if(sources.has(r.siteId))fail();sources.add(r.siteId);}
  if(r.plan==='managed'){if(r.nativeJobId!==null)fail();}else{
   const j=sourceJob(s,r);if(!j||j.siteId!==r.siteId||j.kind!==(r.plan==='rapid'?'harvest':'convert')||j.startedAt!==r.startedAt||nativeIds.has(j.id))fail();nativeIds.add(j.id);
  }
  if(r.delivered>nativeOutput(s,r)+1e-7||r.status==='processing'&&r.processedAt!==null||['delivery','growing','finishing-source','completed'].includes(r.status)&&r.processedAt===null||r.deliveryTicks===0&&r.lastDeliveryAt!==null||r.deliveryTicks>0&&r.lastDeliveryAt===null)fail();
  if(r.receiverId!==r.siteId&&r.delivered>0&&r.deliveryTicks===0||r.deliveryTicks>0&&r.delivered<=0)fail();
  if(r.growthProjectId!==null){if(typeof r.growthProjectId!=='string'||r.growthCost<=0||r.growthStartedAt===null||r.processedAt===null)fail();const j=(s.projects||[]).find(p=>p.id===r.growthProjectId);if(r.status==='growing'&&(!j||j.kind!=='build'||j.target!==r.organId||j.siteId!==r.receiverId||j.cost!==r.growthCost))fail();}else if(r.growthCost!==0||r.growthStartedAt!==null||['growing','finishing-source','completed'].includes(r.status))fail();
  if(['completed','finishing-source'].includes(r.status)&&r.completedAt===null)fail();
  if(r.completedAt!==null&&(r.growthProjectId===null||r.growthStartedAt===null||r.completedAt<r.growthStartedAt||['processing','delivery','growing'].includes(r.status)||r.endedAt!==null&&r.completedAt>r.endedAt))fail();
  if(r.status==='finishing-source'&&(r.plan==='managed'||sourceJob(s,r)?.status!=='building'||(s.projects||[]).some(p=>p.id===r.growthProjectId)))fail();
 }
 if(sources.size>16)fail();return structuredClone(raw);
}
