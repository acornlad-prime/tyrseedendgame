/** Native feeding's scalable history: one exact monotonic material account and
 * at most one physical batch per site. Historical discrete feeds stay untouched. */
import {planetaryScaleWorkCapacity,planetaryScaleTakeWork} from './planetary-scale.js';
import {distributedBodyOperatingCount} from './distributed-body.js';
import {lifeAccountSourceSummary} from './life-account.js';
const rows=s=>s.hungerIncorporation?.feedSeries||[];
const site=(s,id)=>s.sites.find(t=>t.id===(id?.id||id));
const bad=reason=>({ok:false,reason,message:reason}),good=()=>({ok:true,reason:'',message:''});
export const feedingSeriesWork=s=>rows(s).filter(r=>r.work).map(r=>r.work);
export const feedingSeriesReserved=(s,id)=>feedingSeriesWork(s).filter(j=>j.siteId===(id?.id||id)).reduce((n,j)=>n+j.count,0);
const localUnits=(s,id)=>{const t=site(s,id);return Math.min(1000,['feeder','furnace','refinery'].reduce((n,k,i)=>n+[1,4,10][i]*Math.max(0,Math.floor(distributedBodyOperatingCount(s,t,k))),0));};
const regionalCapacity=(s,id)=>Math.max(0,Math.floor(planetaryScaleWorkCapacity(s,`site:${id?.id||id}`)*120/30));
export const feedingSeriesCapacity=(s,id)=>regionalCapacity(s,id)||Math.min(1000,localUnits(s,id)*100);
export function feedingSeriesQuote(s,p,ctx,api={}){
 if(p.orderId&&(api.feedSeriesOrderId!==p.orderId||!(s.hungerUnification?.orders||[]).some(o=>o.id===p.orderId&&o.siteId===p.siteId&&o.status==='processing'&&!o.activeJobId)))return bad('Only the exact native devouring order may transfer this source reservation.');
 const t=site(s,p.siteId),old=rows(s).find(r=>r.siteId===p.siteId);if(old?.lastWork?.orderId&&(s.hungerUnification?.orders||[]).some(o=>o.id===old.lastWork.orderId&&o.activeJobId===old.lastWork.id))return bad('The native source outcome awaits its owning devouring order.');if(old?.work)return bad('The native regional processor already owns a physical batch here.');
 if(api.swarmRaidWork?.(s).some(j=>j.siteId===t?.id))return bad('The actual processing anatomy is already committed to a captive cohort.');
 const base=ctx.baseQuote(s,{siteId:p.siteId,count:Math.min(10,p.count),confirm:p.confirm},api);if(!base.ok)return base;
 const processingMode=regionalCapacity(s,p.siteId)>0?'regional':'local',capacity=feedingSeriesCapacity(s,p.siteId),count=p.count,cost=60+2*count;
 if(!Number.isSafeInteger(count)||count<1||count>1e10||count>capacity||count>ctx.available(s,t))return bad('This exact batch exceeds available residents or the actual paid processing capacity.');
 if(t.biomass<cost)return bad(`Bring ${cost} actual biomass to this local reserve before preparing the batch.`);
 const why=api.projectReason?.(s,cost,t,2);if(why)return bad(why);
 return {...good(),siteId:t.id,count,cost,capacity,processingUnits:base.processingUnits,processingMode,duration:processingMode==='local'?60+count/(2*base.processingUnits):60+30*count/planetaryScaleWorkCapacity(s,`site:${t.id}`),energy:processingMode==='local'?4+count/100:4,attention:2,grossInput:30*count,yield:25*count,processingLoss:5*count};
}
export function feedingSeriesStart(s,p,ctx,api={}){
 const q=feedingSeriesQuote(s,p,ctx,api);if(!q.ok)return q;
 s.hungerIncorporation.feedSeries??=[];let r=rows(s).find(r=>r.siteId===q.siteId);
 if(!r){r={id:`feeding-series-${q.siteId}`,siteId:q.siteId,serial:0,completed:0,cancelled:0,consumed:0,paidPreparation:0,lostPreparation:0,grossInput:0,yielded:0,processingLoss:0,industryLost:0,firstAt:null,lastAt:null,lastPeople:0,lastWork:null,work:null,orderTotals:[]};rows(s).push(r);}
 if(p.orderId&&!r.orderTotals.some(o=>o.orderId===p.orderId))r.orderTotals.push({orderId:p.orderId,consumed:0,cancelled:0});
 const t=site(s,q.siteId);r.work={id:`${r.id}-${++r.serial}`,seriesId:r.id,siteId:t.id,kind:'feed',coercive:true,ownerAtStart:t.owner||null,count:q.count,cost:q.cost,duration:q.duration,energy:q.energy,attention:q.attention,processingUnits:q.processingUnits,processingMode:q.processingMode,progress:0,workDone:0,status:'building',startedAt:s.elapsed,reason:'',orderId:p.orderId||null};
 t.biomass-=q.cost;s.stats.spent+=q.cost;r.paidPreparation+=q.cost;ctx.consequence(s,t);return {...good(),id:r.work.id,seriesId:r.id};
}
export function feedingSeriesCancel(s,id){const r=rows(s).find(r=>r.work?.id===id);if(!r)return bad('Choose an unfinished native processing batch.');const j=r.work;r.cancelled++;if(j.orderId)r.orderTotals.find(o=>o.orderId===j.orderId).cancelled+=j.count;r.lostPreparation+=j.cost;s.stats.lost+=j.cost;r.lastWork={id:j.id,count:j.count,status:'cancelled',orderId:j.orderId,at:s.elapsed};r.work=null;return good();}
export function feedingSeriesResult(s,id){for(const r of rows(s)){if(r.work?.id===id)return r.work;if(r.lastWork?.id===id)return r.lastWork;}return null;}
export function feedingSeriesTick(s,f,dt,ctx,api={}){
 for(const id of rows(s).filter(r=>r.work).map(r=>r.id)){
  const r=rows(s).find(r=>r.id===id),j=r.work,t=site(s,r.siteId),why=ctx.workReason(s,j,api),rate=f.hungerRates?.[j.id];j.reason=why||rate?.reason||'Waiting for shared operating allocation.';if(why||!Number.isFinite(rate?.rate))continue;
  const factor=Math.max(0,Math.min(1,rate.rate));
  if(j.processingMode==='local')j.progress=Math.min(j.duration,j.progress+dt*factor);
  else {const want=Math.min(j.count*30-j.workDone,planetaryScaleWorkCapacity(s,`site:${t.id}`)*dt*factor),done=planetaryScaleTakeWork(s,`site:${t.id}`,want,dt);j.workDone+=done;if(done>0||j.workDone>=j.count*30)j.progress=Math.min(j.duration,j.progress+dt*factor);else j.reason='Restore paid regional industry and its shared work budget.';}
  if(j.progress+1e-8<j.duration||j.processingMode!=='local'&&j.workDone+1e-6<j.count*30)continue;
  const c={...s,hungerIncorporation:structuredClone(s.hungerIncorporation),lifeAccount:structuredClone(s.lifeAccount),sites:structuredClone(s.sites),stats:{...s.stats},fleet:s.fleet?structuredClone(s.fleet):undefined,campaign:{...s.campaign,city:s.campaign?.city?{...s.campaign.city}:undefined}};
  const cr=rows(c).find(r=>r.id===id),ct=site(c,r.siteId),loss=Math.max(0,ct.industry||0)*j.count/ct.population;
  cr.completed++;if(j.orderId)cr.orderTotals.find(o=>o.orderId===j.orderId).consumed+=j.count;cr.consumed+=j.count;cr.grossInput+=30*j.count;cr.yielded+=25*j.count;cr.processingLoss+=5*j.count;cr.industryLost+=loss;cr.firstAt??=s.elapsed;cr.lastAt=s.elapsed;cr.lastPeople=j.count;cr.lastWork={id:j.id,count:j.count,status:'complete',orderId:j.orderId,at:s.elapsed};cr.work=null;
  ct.population-=j.count;ct.industry=Math.max(0,(ct.industry||0)-loss);api.recordHarvestOutput?.(c,ct,25*j.count);ct.biomass+=25*j.count;c.stats.gathered+=25*j.count;c.totalGathered=(c.totalGathered||0)+25*j.count;if(ct.id==='metropolis'&&c.campaign.city)c.campaign.city.population=ct.population;
  const event={sourceSystem:'feeding-series',sourceId:r.id,eventId:`consumed-${cr.consumed}`,at:s.elapsed,siteId:r.siteId,domainId:null,outcome:'consumed',people:j.count,coercive:true,legacyLossRef:null};
  const recorded=api.recordLifeAccountOutcome?.(c,event);if(!recorded?.ok||recorded.duplicate){j.reason=recorded?.message||'The exact native consumption receipt was rejected.';continue;}
  s.hungerIncorporation=c.hungerIncorporation;s.lifeAccount=c.lifeAccount;Object.assign(t,ct);Object.assign(s.stats,c.stats);s.totalGathered=c.totalGathered;if(c.fleet)s.fleet=c.fleet;if(c.campaign.city)s.campaign.city=c.campaign.city;
 }
}
export function validateFeedingSeries(s){
 const fail=()=>{throw Error('Invalid native regional feeding history.');},keys=(o,ks)=>{if(!o||Object.keys(o).sort().join('|')!==ks.split(' ').sort().join('|'))fail();},num=x=>Number.isFinite(x)&&x>=0&&x<=1e15,whole=x=>num(x)&&Number.isSafeInteger(x),seen=new Set();
 if((s.lifeAccount?.receipts||[]).some(e=>e.sourceSystem==='feeding-series'))fail();if(rows(s).length>s.sites.length)fail();for(const r of rows(s)){keys(r,'id siteId serial completed cancelled consumed paidPreparation lostPreparation grossInput yielded processingLoss industryLost firstAt lastAt lastPeople lastWork work orderTotals');if(!site(s,r.siteId)||r.id!==`feeding-series-${r.siteId}`||seen.has(r.id))fail();seen.add(r.id);for(const k of ['serial','completed','cancelled','consumed','lastPeople'])if(!whole(r[k]))fail();for(const k of ['paidPreparation','lostPreparation','grossInput','yielded','processingLoss','industryLost'])if(!num(r[k]))fail();if(r.serial!==r.completed+r.cancelled+(r.work?1:0)||r.grossInput!==30*r.consumed||r.yielded!==25*r.consumed||r.processingLoss!==5*r.consumed||r.paidPreparation!==60*r.serial+2*(r.consumed+(r.lostPreparation-60*r.cancelled)/2+(r.work?.count||0)))fail();
  if(!Array.isArray(r.orderTotals)||r.orderTotals.length>256||new Set(r.orderTotals.map(o=>o.orderId)).size!==r.orderTotals.length)fail();for(const o of r.orderTotals){keys(o,'orderId consumed cancelled');if(typeof o.orderId!=='string'||!whole(o.consumed)||!whole(o.cancelled))fail();}if(r.orderTotals.reduce((n,o)=>n+o.consumed,0)>r.consumed)fail();
  const a=lifeAccountSourceSummary(s,'feeding-series',r.id);if(r.consumed){if(!a||a.startCursor!==0||a.endCursor!==r.consumed||a.people!==r.consumed||a.eventCount!==r.completed||a.firstAt!==r.firstAt||a.lastAt!==r.lastAt||a.lastPeople!==r.lastPeople||a.siteId!==r.siteId)fail();}else if(a||r.firstAt!==null||r.lastAt!==null||r.lastPeople!==0)fail();
  if(r.lastWork){keys(r.lastWork,'id count status orderId at');if(r.lastWork.id!==`${r.id}-${r.serial-(r.work?1:0)}`||r.lastWork.orderId!==null&&typeof r.lastWork.orderId!=='string'||!['complete','cancelled'].includes(r.lastWork.status)||!whole(r.lastWork.count)||!num(r.lastWork.at)||r.lastWork.at>s.elapsed)fail();}
  if(r.completed+r.cancelled>0&&!r.lastWork||r.lostPreparation<60*r.cancelled||r.consumed<r.completed)fail();
  if(r.work){const j=r.work;keys(j,'id seriesId siteId kind coercive ownerAtStart count cost duration energy attention processingUnits progress workDone status startedAt reason orderId'+(Object.hasOwn(j,'processingMode')?' processingMode':''));if(j.processingMode!==undefined&&!['local','regional'].includes(j.processingMode))fail();if(j.processingMode==='local'&&(j.count>Math.min(1000,j.processingUnits*100)||j.duration!==60+j.count/(2*j.processingUnits)||j.workDone!==0))fail();if(j.id!==`${r.id}-${r.serial}`||j.seriesId!==r.id||j.siteId!==r.siteId||j.kind!=='feed'||j.coercive!==true||j.status!=='building'||!whole(j.count)||j.count<1||j.count>1e10||j.cost!==60+2*j.count||j.energy!==(j.processingMode==='local'?4+j.count/100:4)||j.attention!==2||!num(j.duration)||j.duration<60||!num(j.progress)||j.progress>j.duration||j.progress>s.elapsed-j.startedAt+1e-7||!whole(j.processingUnits)||j.processingUnits<1||j.ownerAtStart!==null&&!s.campaign?.factions?.[j.ownerAtStart]||j.orderId!==null&&(typeof j.orderId!=='string'||!r.orderTotals.some(o=>o.orderId===j.orderId))||!num(j.workDone)||j.workDone>j.count*30+1e-6||!num(j.startedAt)||j.startedAt>s.elapsed||typeof j.reason!=='string')fail();}
 }
 for(const a of s.lifeAccount?.sourceRanges||[])if(a.sourceSystem==='feeding-series'&&!rows(s).some(r=>r.id===a.sourceId&&r.consumed===a.people&&r.siteId===a.siteId))fail();
 return true;
}
