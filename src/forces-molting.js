import {groupTravelDuration} from './adaptations.js';
import {HUMAN_AGENDA_ACTORS} from './human-agendas-content.js';
import {BLOCS} from './world-content.js';
/** A cast armor shell owns actual former body capital, never a new food award. */
const humanActors=new Set([...Object.keys(HUMAN_AGENDA_ACTORS),...BLOCS.map(b=>b.id)]);
const rows=x=>Array.isArray(x)?x:[],sum=xs=>xs.reduce((a,b)=>a+b,0),n=x=>Number.isFinite(x)&&x>=0?x:0;
const near=(a,b)=>Math.abs(a-b)<=Math.max(1e-7,Math.abs(b)*1e-10);
const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join(' ')==keys.split(' ').sort().join(' ');
const no=reason=>({ok:false,reason,message:reason});
export const createMolting=()=>({version:1,serial:0,jobs:[],shells:[],deposits:[],shedKg:0,refitFuelSpentKg:0,inspectionFuelSpentKg:0});
export const moltAssignment=(s,g)=>rows(s.forces?.molting?.jobs).find(j=>j.groupId===g?.id);
export const moltRemainsKg=s=>sum(rows(s.forces?.molting?.shells).map(r=>r.kg))+sum(rows(s.forces?.molting?.deposits).map(r=>r.kg));
export function moltQuote(s,g,mode='refit',api={}){
 const armor=n(g?.adaptation?.investment),total=sum(g?.capital||[]),o=rows(s.forces?.operations).find(x=>x.id===g?.operationId),site=rows(s.sites).find(t=>t.id===g?.location?.siteId),costKg=Math.max(.1,armor*.01);
 let reason=s.ending||s.event?'Resolve the current moment before molting.':!g||g.actorId!=='player'?'Choose your actual mobile body.':!['refit','withdraw'].includes(mode)?'Choose a local molt or a molt followed by withdrawal.':g.parked?'Resume this body before molting.':g.adaptation?.id!=='armor'||!(armor>0)||!near(armor,total*.35/1.35)?'Only a living armored group with its exact surviving paid armor can molt.':g.location.kind!=='site'?'Arrive at an actual place before shedding a shell.':moltAssignment(s,g)?'This group is already molting.':rows(s.forces?.molting?.jobs).length>=64?'Finish an existing molt before starting another.':api.assignmentReason?.(s,g)||'';
 if(!reason&&mode==='refit'&&o)reason='Withdraw from the operation first, or choose shed before withdrawal.';
 if(!reason&&mode==='withdraw')reason=api.withdrawalReason?.(s,g,o)||(!o?'Choose an actual arrived operation.':'');
 const localBank=site&&api.localBank?.(s,g,site),payer=mode==='withdraw'?o:localBank?site:g,paymentKind=mode==='withdraw'?'operation':localBank?'site':'group',paymentSourceId=payer?.id,key=paymentKind==='operation'?'support':'biomass';
 if(!reason&&!(n(payer?.[key])>=costKg))reason='Fund the actual molt pulse from this local bank or the group’s carried operation supply.';
 const readiness=Math.min(1,Math.max(0,n(g?.readiness))),normalReturnSeconds=g?groupTravelDuration(g):null,shedReturnSeconds=g?groupTravelDuration({...g,adaptation:null,moltJobId:undefined}):null;
 const withdrawalComparison=mode==='withdraw'&&!reason?{scope:'selected-group',normalReturnSeconds,shedReturnSeconds,minimumMoltSeconds:20,moltSecondsAtCurrentReadiness:readiness>0?20/readiness:null,minimumShedTotalSeconds:20+shedReturnSeconds,shedTotalSecondsAtCurrentReadiness:readiness>0?20/readiness+shedReturnSeconds:null,assumptions:'Current readiness held constant during shedding; continuous supply, unchanged route and surviving group. Other operation groups retain their own return times. Combat or lost supply can delay or prevent return.',summary:'Shedding before this single-leg withdrawal is slower than returning now in armor. It trades protective tissue for lower later upkeep and the option of a separately paid refit, not a faster escape.'}:null;
 return reason?no(reason):{ok:true,reason:'',message:'',groupId:g.id,siteId:site.id,operationId:o?.id||null,mode,costKg,paymentKind,paymentSourceId,armorKg:armor,capitalKg:total,duration:20,withdrawalComparison,defenseDuringFactor:.75,damageDuringFactor:1.15,name:mode==='withdraw'?'Shed before withdrawal':'Shed armor for a new refit',description:'Spend a real fuel pulse, loosen the existing armor over 20 supplied working seconds, then leave its actual surviving mass as a physical shell. Defense weakens during the molt. Replacement anatomy is a separate paid refit.',warning:mode==='withdraw'?'The entire operation withdraws only after molting finishes and its normal physical return route remains available. Fighting, supply use and casualties continue meanwhile.':'The shed armor is not returned to reserve. The unarmored body must pay and develop any new adaptation.'};
}
export function beginMolt(s,g,q){
 const m=s.forces.molting??=createMolting(),payer=q.paymentKind==='site'?s.sites.find(t=>t.id===q.paymentSourceId):q.paymentKind==='operation'?s.forces.operations.find(o=>o.id===q.paymentSourceId):g,key=q.paymentKind==='operation'?'support':'biomass';
 payer[key]-=q.costKg;m.refitFuelSpentKg+=q.costKg;if(q.paymentKind!=='operation'&&s.stats)s.stats.spent+=q.costKg;
 const j={id:`molt-${++m.serial}`,groupId:g.id,siteId:q.siteId,operationId:q.operationId,mode:q.mode,costKg:q.costKg,paymentKind:q.paymentKind,paymentSourceId:q.paymentSourceId,initialCapitalKg:q.capitalKg,initialArmorKg:q.armorKg,startedAt:s.elapsed,duration:20,progress:0};m.jobs.push(j);g.moltJobId=j.id;
 return {ok:true,message:'The armor begins separating. Actual combat, supply and return-route risks continue.',jobId:j.id};
}
function removeJob(s,j){const g=s.forces.groups.find(g=>g.id===j.groupId);if(g?.moltJobId===j.id)delete g.moltJobId;s.forces.molting.jobs=s.forces.molting.jobs.filter(x=>x.id!==j.id);}
export function cancelMolt(s,id){const j=rows(s.forces?.molting?.jobs).find(j=>j.id===id);if(!j)return no('No unfinished molt remains.');removeJob(s,j);return {ok:true,message:'Molting stopped. Paid fuel is spent; surviving attached armor remains on the same bodies.'};}
function compact(m){while(m.shells.length>64){const old=m.shells.shift();let d=m.deposits.find(x=>x.siteId===old.siteId);if(!d){d={id:`deposit-${old.siteId}`,siteId:old.siteId,kg:0,inspectedKg:0,firstAt:old.createdAt,lastAt:old.createdAt,inspection:null};m.deposits.push(d);}d.kg+=old.kg;d.inspectedKg+=old.inspectedKg;d.lastAt=Math.max(d.lastAt,old.createdAt);}}
export function tickMolting(s,forecast,dt,api={}){
 const m=s.forces?.molting;if(!m||s.ending||!(dt>0))return;
 for(const j of [...m.jobs]){
  const g=s.forces.groups.find(x=>x.id===j.groupId),o=s.forces.operations.find(x=>x.id===j.operationId);
  if(!g||!g.capital.length||g.adaptation?.id!=='armor'||g.location.kind!=='site'||g.location.siteId!==j.siteId||g.operationId!==j.operationId){removeJob(s,j);continue;}
  if(api.assignmentReason?.(s,g)||j.mode==='withdraw'&&api.withdrawalReason?.(s,g,o))continue;
  const site=s.sites.find(t=>t.id===j.siteId),supplied=j.operationId?n(o?.support)>0:api.localBank?.(s,g,site)?(forecast?.siteRates?.[j.siteId]?.maintenanceFactor??0)>=.999:g.biomass>0;
  if(!supplied)continue;
  j.progress=Math.min(j.duration,j.progress+dt*Math.min(1,Math.max(0,g.readiness)));
  if(j.progress<j.duration)continue;
  const total=sum(g.capital),kg=g.adaptation.investment;if(!(kg>0&&kg<total))throw Error('Molting armor no longer matches its living donor.');
  g.capital=g.capital.map(v=>v*(1-kg/total));g.adaptation=null;g.readiness*=.8;m.shedKg+=kg;
  const shell={id:`shell-${++m.serial}`,siteId:j.siteId,groupId:g.id,createdAt:s.elapsed,startedAt:j.startedAt,initialArmorKg:j.initialArmorKg,pulseFuelKg:j.costKg,moltId:j.id,capitalBeforeKg:total,capitalAfterKg:total-kg,kg,inspectedKg:0,inspection:null};m.shells.push(shell);compact(m);removeJob(s,j);
  api.note?.(s,`The armor separates at ${site?.name||'the current place'}. ${kg.toFixed(1)} kg remains as a cast shell; the surviving body is unarmored.`,'story');
  if(j.mode==='withdraw')api.withdraw?.(s,o);
 }
 // An actual stationed human formation spends its own supply and time to inspect.
 for(const shell of [...m.shells,...m.deposits]){
  if(shell.inspectedKg+1e-7>=shell.kg)continue;
  const observer=s.forces.groups.find(g=>g.actorId!=='player'&&api.humanActor?.(s,g.actorId)&&!g.parked&&g.location.kind==='site'&&g.location.siteId===shell.siteId&&g.readiness>=.35&&g.capital.length>0&&(!g.operationId||['holding','fighting'].includes(s.forces.operations.find(o=>o.id===g.operationId)?.status)));
  if(!observer)continue;const op=s.forces.operations.find(o=>o.id===observer.operationId),payer=op||observer,key=op?'support':'biomass',need=.005*dt;
  if(!(payer[key]>=need))continue;
  if(!shell.inspection||shell.inspection.witnessGroupId!==observer.id||shell.inspection.endedAt!==null){shell.inspection={actorId:observer.actorId,witnessGroupId:observer.id,startedAt:s.elapsed,progress:0,paidKg:0,endedAt:null};continue;}
  payer[key]-=need;m.inspectionFuelSpentKg+=need;
  const i=shell.inspection;i.progress=Math.min(30,i.progress+dt);i.paidKg+=need;
  if(i.progress>=30){i.endedAt=s.elapsed;shell.inspectedKg=shell.kg;api.inspected?.(s,shell,i);}
 }
}
export function moltingView(s,api={}){const m=s.forces?.molting||createMolting();return {jobs:structuredClone(m.jobs),shells:structuredClone(m.shells),deposits:structuredClone(m.deposits),shedKg:m.shedKg,heldRemainsKg:moltRemainsKg(s),refitFuelSpentKg:m.refitFuelSpentKg,inspectionFuelSpentKg:m.inspectionFuelSpentKg,note:'Cast shells are inert former armor, not living bodies or available food. Inspection identifies only the actual remains at this place, never the departed body’s current location.'};}
export function restoreMolting(raw,s,forces){
 if(raw===undefined)return createMolting();const bad=()=>{throw Error('Invalid molting: donor armor, cast remains or inspection ownership.');};const at=s.elapsed,site=id=>s.sites.some(t=>t.id===id),num=x=>Number.isFinite(x)&&x>=0&&x<=1e18,time=x=>num(x)&&x<=at;
 if(!exact(raw,'version serial jobs shells deposits shedKg refitFuelSpentKg inspectionFuelSpentKg')||raw.version!==1||!Number.isSafeInteger(raw.serial)||raw.serial<0||![raw.shedKg,raw.refitFuelSpentKg,raw.inspectionFuelSpentKg].every(num)||!Array.isArray(raw.jobs)||raw.jobs.length>64||!Array.isArray(raw.shells)||raw.shells.length>64||!Array.isArray(raw.deposits)||raw.deposits.length>s.sites.length)bad();
 const ids=new Set(),groups=new Set();const claim=id=>{if(typeof id!=='string'||ids.has(id))bad();ids.add(id);};
 for(const j of raw.jobs){
  if(!exact(j,'id groupId siteId operationId mode costKg paymentKind paymentSourceId initialCapitalKg initialArmorKg startedAt duration progress'))bad();claim(j.id);
  const g=forces.groups.find(g=>g.id===j.groupId),o=forces.operations.find(o=>o.id===j.operationId);
  if(!/^molt-[1-9]\d*$/.test(j.id)||Number(j.id.slice(5))>raw.serial||groups.has(j.groupId)||!g||g.actorId!=='player'||g.moltJobId!==j.id||g.parked||g.adaptation?.id!=='armor'||g.location.kind!=='site'||g.location.siteId!==j.siteId||g.operationId!==j.operationId||!site(j.siteId)||!['refit','withdraw'].includes(j.mode)||!['site','group','operation'].includes(j.paymentKind)||!time(j.startedAt)||j.duration!==20||!num(j.progress)||j.progress>20||j.progress>at-j.startedAt+1e-7||!num(j.initialCapitalKg)||!num(j.initialArmorKg)||!near(j.initialArmorKg,j.initialCapitalKg*.35/1.35)||!near(j.costKg,Math.max(.1,j.initialArmorKg*.01))||j.initialCapitalKg+1e-7<sum(g.capital)||j.costKg>raw.refitFuelSpentKg+1e-7||j.mode==='withdraw'&&(!o||!['fighting','holding'].includes(o.status)||j.paymentKind!=='operation'||j.paymentSourceId!==o.id)||j.mode==='refit'&&j.operationId!==null||j.paymentKind==='site'&&j.paymentSourceId!==j.siteId||j.paymentKind==='group'&&j.paymentSourceId!==j.groupId||forces.refits.some(x=>x.groupId===g.id)||forces.reservations.some(x=>x.groupIds.includes(g.id))||s.projects?.some(x=>x.groupId===g.id))bad();groups.add(j.groupId);
 }
 for(const g of forces.groups)if(g.moltJobId&&!raw.jobs.some(j=>j.id===g.moltJobId&&j.groupId===g.id))bad();
 const places=new Set();let held=0,inspectedPaid=0;
 for(const r of [...raw.shells,...raw.deposits]){
  const deposit=Object.hasOwn(r,'firstAt');if(!exact(r,deposit?'id siteId kg inspectedKg firstAt lastAt inspection':'id siteId groupId createdAt startedAt initialArmorKg pulseFuelKg moltId capitalBeforeKg capitalAfterKg kg inspectedKg inspection'))bad();claim(r.id);
  if(!site(r.siteId)||!num(r.kg)||!(r.kg>0)||!num(r.inspectedKg)||r.inspectedKg>r.kg)bad();held+=r.kg;
  if(deposit){if(r.id!==`deposit-${r.siteId}`||places.has(r.siteId)||!time(r.firstAt)||!time(r.lastAt)||r.lastAt<r.firstAt)bad();places.add(r.siteId);}else if(!/^shell-[1-9]\d*$/.test(r.id)||Number(r.id.slice(6))>raw.serial||!/^g[1-9]\d*$/.test(r.groupId)||!time(r.createdAt)||!time(r.startedAt)||r.createdAt-r.startedAt<20-1e-7||!num(r.initialArmorKg)||r.initialArmorKg+1e-7<r.kg||!near(r.pulseFuelKg,Math.max(.1,r.initialArmorKg*.01))||r.pulseFuelKg>raw.refitFuelSpentKg+1e-7||!/^molt-[1-9]\d*$/.test(r.moltId)||Number(r.moltId.slice(5))>=Number(r.id.slice(6))||ids.has(r.moltId)||!num(r.capitalBeforeKg)||!num(r.capitalAfterKg)||!near(r.kg,r.capitalBeforeKg*.35/1.35)||!near(r.capitalBeforeKg,r.capitalAfterKg+r.kg))bad();if(!deposit)ids.add(r.moltId);
  const i=r.inspection;if(i){if(!exact(i,'actorId witnessGroupId startedAt progress paidKg endedAt')||!humanActors.has(i.actorId)||!/^g[1-9]\d*$/.test(i.witnessGroupId)||!time(i.startedAt)||i.startedAt<(deposit?r.firstAt:r.createdAt)||!num(i.progress)||i.progress>30||i.progress>at-i.startedAt+1e-7||!num(i.paidKg)||i.paidKg+1e-7<i.progress*.005||i.endedAt!==null&&(!time(i.endedAt)||i.endedAt<i.startedAt||i.progress!==30)||i.endedAt===null&&i.progress>=30)bad();inspectedPaid+=i.paidKg;}
 }
 if(!near(held,raw.shedKg)||inspectedPaid>raw.inspectionFuelSpentKg+1e-7)bad();return structuredClone(raw);
}
