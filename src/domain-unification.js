import { planetaryTheaterDomainTotals } from './planetary-theaters.js';
import {planetaryEngagementModifiers} from './planetary-engagement.js';
import {lifeAccountSourceSummary} from './life-account.js';
/** Domain identity commitments. People and money remain in their native owners.
 * A gateway is a communication endpoint, never the tissue's physical location. */
import {planetaryScaleJurisdictions, planetaryScaleMovePopulation, planetaryScaleTakeWork, planetaryScaleExportBudget, planetaryScaleRoute} from './planetary-scale.js';
const list=x=>Array.isArray(x)?x:[], sum=(xs,f=x=>x)=>xs.reduce((a,x)=>a+f(x),0), now=s=>s.elapsed||0;
const state=s=>s.domainUnification, jobs=s=>list(state(s)?.jobs), tissues=s=>list(state(s)?.tissues);
const pending=j=>j.status==='building', living=b=>b.status!=='lost';
const good=(extra={})=>({ok:true,reason:'',message:'',...extra}), bad=reason=>({ok:false,reason,message:reason});
const domain=(s,id)=>s.hungerDomains?.domains?.[id], district=(s,id)=>list(s.planetaryScale?.districts).find(d=>d.id===id);
const region=id=>`domain:${id}`;
export const DOMAIN_UNIFICATION_TERMS=Object.freeze({limit:256,maximum:10000000000,batchGroups:100,embodiedPerPerson:25,upkeepPerPerson:.015,servicePerPerson:.001,grace:120,consentLifetime:600,petitionCost:300,petitionWork:3000});
export const createDomainUnification=(s={})=>({version:1,serial:0,lastTickAt:now(s),jobs:[],decisions:[],tissues:[]});
export const domainUnificationReserved=(s,id,except=null)=>sum(jobs(s).filter(j=>j.domainId===id&&j.id!==except&&pending(j)&&j.kind==='unify'),j=>j.count-j.processed);
export const domainUnificationPopulation=(s,id=null)=>sum(tissues(s).filter(b=>living(b)&&(!id||b.domainId===id||region(b.domainId)===id)),b=>b.count);
export const domainUnificationCapital=s=>sum(jobs(s).filter(j=>pending(j)),j=>j.cost*(1-j.processed/j.count))+sum(tissues(s).filter(living),b=>b.capital);
const batch=j=>Math.max(1,Math.ceil(j.count/DOMAIN_UNIFICATION_TERMS.batchGroups));
const occupied=(s,id)=>list(s.planetaryCivilization?.occupations).find(o=>o.regionId===region(id)&&o.status==='active');
function counterpart(s,p,api){
 const a=list(s.planetaryCivilization?.agreements).find(a=>a.id===p.agreementId&&a.regionId===region(p.domainId));
 if(!a||a.status!=='active'||!(a.paid>0)||!a.inspection||!a.withdrawal)return bad('A current paid regional charter must identify the independent civic counterpart.');
 const key=api.domainUnificationAuthorityKey?.(s,region(p.domainId));
 if(typeof key!=='string'||!key||key!==a.authorityKey||p.authorityKey&&p.authorityKey!==key)return bad('The regional civic authority changed or cannot be verified.');
 if(occupied(s,p.domainId))return bad('Occupation cannot grant voluntary consent to identity loss.');
 const observation=s.planetaryCivilization?.observations?.[region(p.domainId)];
 if(observation&&(observation.fear>70||observation.resistance>.65))return bad('The independent assembly refuses an irreversible decision under current fear or resistance.');
 return good({agreementId:a.id,authorityKey:key});
}
function physical(s,p,api,{support=false}={}){
 const d=district(s,p.districtId),r=planetaryScaleJurisdictions(s).find(r=>r.id===region(p.domainId));
 if(!r?.discovered||!domain(s,p.domainId)||!d||d.regionId!==r.id||d.domainId!==p.domainId||d.role!=='habitation')return bad('Choose a known domain and its actual paid habitation district.');
 const gateway=s.sites.find(t=>t.id===d.sourceSiteId);
 if(!support&&(!gateway?.owned||!gateway.discovered||gateway.ruined||!(gateway.health>0)||gateway.owner==='sibling'||list(s.campaign?.daughters).some(x=>['independent','entrusted'].includes(x.status)&&list(x.holdings).includes(gateway.id))))return bad('Restore the original known communication gateway under your command.');
 if(!support&&(!planetaryScaleRoute(s,`site:${gateway.id}`,r.id)||api.nativeTargetVisible&&!api.nativeTargetVisible(s,gateway.id)))return bad('Restore the paid communication connection to this known domain.');
 const rights=api.planetaryCivilizationOperatingRights?.(s,r.id,d.mode);
 if(support?!rights?.lifeSupportAllowed:!rights?.allowed||!d.rightsValid)return bad(rights?.reason||'Current regional operating authority must be verified.');
 const local=list(s.planetaryScale?.districts).filter(x=>x.regionId===r.id);
 const usable=x=>x.operating&&(support||x.rightsValid)&&x.health>0&&x.operatingFactor>0&&x.coordinationFactor>0&&x.circulationFactor>0&&x.energySupply+1e-8>=x.energyDemand&&x.commissioningUntil<=now(s)&&x.capitalKg>0;
 if(!usable(d))return bad('Restore currently paid habitation, energy, coordination and circulation in this district.');
 const area=role=>sum(local.filter(x=>x.role===role&&usable(x)),x=>x.areaKm2*x.health*x.operatingFactor);
 const service=planetaryEngagementModifiers(s,r.id).service*Math.max(0,Math.min(1,api.planetaryCivilizationModifiers?.(s,r.id)?.serviceFactor??1));
 const housing=d.areaKm2*d.health*d.operatingFactor*50000,capacity=Math.floor(Math.min(housing,area('cognition')*250000,area('circulation')*100000*service));
 if(!capacity||!support&&!area('industry'))return bad('Maintain paid regional cognition, circulation and industry before processing identities.');
 return good({district:d,region:r,siteId:gateway?.id||d.sourceSiteId,capacity,processingUnits:area('industry')*2000});
}
function otherClaims(s,id){
 const rid=region(id),rt=s.regionalTransport;
 return (rt?.arrivals?.[rid]||0)+sum(list(rt?.orders).filter(o=>o.toId===rid&&o.loading),o=>o.loading.people)+sum(list(rt?.voyages).filter(v=>v.toId===rid&&v.status==='outbound'),v=>v.people)+sum(list(s.planetaryScale?.transfers).filter(r=>r.regionId===rid&&r.outcome),r=>r.livingPopulation||0);
}
function departureClaims(s,id){return sum(list(s.regionalTransport?.orders).filter(o=>o.fromId===region(id)&&o.loading),o=>o.loading.people);}
function protection(s,p,api){
 if(p.mode!=='forced')return '';
 if(typeof api.domainUnificationProtectionReason!=='function')return 'Connect the regional protection and occupation authority checks.';
 const why=api.domainUnificationProtectionReason(s,{...p,regionId:region(p.domainId)});if(why)return why;
 const o=occupied(s,p.domainId),local=list(s.planetaryScale?.districts).filter(d=>d.regionId===region(p.domainId));
 const defense=sum(local.filter(d=>d.role==='defense'&&d.operating&&d.rightsValid&&d.operatingFactor>0&&d.health>0),d=>d.areaKm2*d.health*d.operatingFactor*10000);
 return !o||o.service<.999||!(o.paid>0)||Math.floor(o.control*domain(s,p.domainId).population)<p.count||defense<p.count?'Forced identity loss requires current paid regional occupation, supplied defense and control of this exact cohort.':'';
}
export function domainUnificationQuote(s,p={},api={}){
 if(!Number.isSafeInteger(p.count)||p.count<1||p.count>DOMAIN_UNIFICATION_TERMS.maximum||!['voluntary','forced'].includes(p.mode))return bad('Choose an exact bounded domain cohort and voluntary or forced identity outcome.');
 const q=physical(s,p,api);if(!q.ok)return q;
 if(list(s.hungerDomains?.jobs).some(j=>j.domainId===p.domainId&&['harvest','convert'].includes(j.mode)&&['survey','foothold','working'].includes(j.status)))return bad('Finish or return the destructive domain operation before reserving these residents.');
 const reserved=domainUnificationReserved(s,p.domainId,p.jobId),available=domain(s,p.domainId).population-planetaryTheaterDomainTotals(s,p.domainId).population-reserved-departureClaims(s,p.domainId)-(s.regionalTransport?.arrivals?.[region(p.domainId)]||0);
 if(p.count>available)return bad('These residents belong to a received migrant cohort, another identity commitment or regional departure.');
 const committed=domainUnificationPopulation(s,p.domainId)+reserved+otherClaims(s,p.domainId);
 if(p.count+committed>q.capacity)return bad('Current paid district housing, cognition and circulation are already committed.');
 let authority;
 if(p.mode==='voluntary'){authority=counterpart(s,p,api);if(!authority.ok)return authority;}
 else {const why=protection(s,p,api);if(why)return bad(why);authority={authorityKey:`occupation:${occupied(s,p.domainId).id}`,agreementId:null};if(p.authorityKey&&p.authorityKey!==authority.authorityKey)return bad('The committed regional occupation changed.');}
 return good({...q,...authority,domainId:p.domainId,districtId:p.districtId,count:p.count,mode:p.mode,available,grossInput:p.count*30,processingLoss:p.count*5,embodiedBiomass:p.count*25,usableBiomass:0,assetsDisposition:'retained-by-existing-owners'});
}
export function domainUnificationActionQuote(s,action,p={},api={}){
 if(!action.startsWith('domain-unification-'))return null;
 const nativeGuard=api.earthPressureNativeGuard?.(s,action,p);if(nativeGuard)return bad(nativeGuard);
 if(!state(s)||s.ending||s.event||s.lifeStory?.pending)return bad('Resolve the current moment before an irreversible regional commitment.');
 const kind=action.slice('domain-unification-'.length);
 if(kind==='cancel'){const j=jobs(s).find(j=>j.id===p.id&&pending(j));return j?good({kind,job:j}):bad('Choose an unfinished regional identity commitment.');}
 if(!['petition','unify'].includes(kind))return bad('Choose an exact regional identity petition or unification.');
 if(jobs(s).length>=DOMAIN_UNIFICATION_TERMS.limit)return bad('The bounded regional identity register is full.');
 const mode=kind==='petition'?'voluntary':p.mode||'voluntary';
 const decision=list(state(s).decisions).find(d=>d.id===p.decisionId);
 const request={...p,mode,agreementId:kind==='unify'&&mode==='voluntary'?decision?.agreementId:p.agreementId,authorityKey:kind==='unify'&&mode==='voluntary'?decision?.authorityKey:undefined};
 const q=domainUnificationQuote(s,request,api);if(!q.ok)return q;
 if(kind==='unify'){
  if(s.hungerSovereignty?.strategy!=='conversion')return bad('Choose conversion before committing irreversible identity loss.');
  if(p.confirm!==true)return bad('Explicitly confirm that these identities end irreversibly, with no spendable biomass payout.');
  if(mode==='voluntary'&&(!decision||decision.jobId||decision.domainId!==p.domainId||decision.districtId!==p.districtId||decision.count!==p.count||decision.expiresAt<now(s)))return bad('Obtain fresh unused identity-specific consent for this exact district and cohort; housing consent is not identity consent.');
 }
 if(typeof api.recordLifeAccountOutcome!=='function'||!s.lifeAccount)return bad('Connect the authoritative identity outcome recorder.');
 const cost=kind==='petition'?300:100+p.count*2,work=kind==='petition'?3000:1000+p.count*25;
 if(planetaryScaleExportBudget(s,q.district).availableKg<cost)return bad(`Keep ${cost} uncommitted biomass in the actual domain district after essential reserves.`);
 return good({...q,kind,cost,work,decisionId:kind==='unify'&&mode==='voluntary'?decision.id:null});
}
export function domainUnificationAction(s,action,p={},api={}){
 const q=domainUnificationActionQuote(s,action,p,api);if(!q?.ok)return q;
 if(q.kind==='cancel'){q.job.status='cancelled';q.job.endedAt=now(s);s.stats.lost+=q.job.cost*(1-q.job.processed/q.job.count);return good();}
 const m=state(s),j={id:`domain-unification-job-${++m.serial}`,kind:q.kind,domainId:q.domainId,districtId:q.districtId,siteId:q.siteId,mode:q.mode,count:q.count,processed:0,agreementId:q.agreementId,authorityKey:q.authorityKey,decisionId:q.decisionId,cost:q.cost,work:q.work,progress:0,status:'building',startedAt:now(s),endedAt:null,reason:''};
 q.district.biomass-=q.cost;q.district.exportedKg+=q.cost;s.stats.spent+=q.cost;m.jobs.push(j);
 if(j.decisionId)m.decisions.find(d=>d.id===j.decisionId).jobId=j.id;
 return good({id:j.id});
}
/** Debit the source once. Identity receipt preparation must precede this call. */
export function domainUnificationCommit(s,j,count,api={}){
 if(!pending(j)||j.kind!=='unify'||!Number.isSafeInteger(count)||count<=0||count>Math.min(batch(j),j.count-j.processed)||!jobs(s).includes(j))return bad('An exact pending source commitment is required.');
 const cursor=j.processed+count,receiptId=`${j.id}:identity-${cursor}`;
 if(j.progress+1e-8<j.work*cursor/j.count)return bad('Pay the actual regional work before committing this source batch.');
 const current=domainUnificationQuote(s,{...j,count:j.count-j.processed,jobId:j.id},api);if(!current.ok)return current;
 if(j.mode==='voluntary'&&!list(state(s)?.decisions).some(d=>d.id===j.decisionId&&d.jobId===j.id))return bad('The exact identity decision is missing.');
 const r=planetaryScaleMovePopulation(s,region(j.domainId),-count,receiptId,{identityJobId:j.id});if(!r.ok)return r;
 const receipt=s.planetaryScale.transfers.at(-1);Object.assign(receipt,{identityKind:'unified',identityJobId:j.id,districtId:j.districtId});
 return good({receiptId,domainId:j.domainId,districtId:j.districtId,people:count,grossInput:count*30,processingLoss:count*5,embodiedBiomass:count*25,capital:j.cost*count/j.count,usableBiomass:0,assetsDisposition:'retained-by-existing-owners'});
}
export function domainUnificationSupport(s,b,dt,api={}){
 const q=physical(s,b,api,{support:true}),bank=district(s,b.districtId),due=b.count*(.015+.001)*dt;
 const payment=Math.min(bank?.biomass||0,due);if(bank){bank.biomass-=payment;bank.upkeepKg+=payment;}
 const capacity=q.ok&&q.capacity>=domainUnificationPopulation(s,b.domainId)+domainUnificationReserved(s,b.domainId)+otherClaims(s,b.domainId);
 return {supported:!!capacity&&payment+1e-8>=due,paid:payment,due,reason:q.ok?capacity?'':'Current domain capacity is already committed.':q.reason};
}
export function domainUnificationTick(s,dt,api={}){
 const m=state(s);if(!m||s.ending||!(dt>0))return;dt=Math.min(dt,now(s)-m.lastTickAt);if(!(dt>0))return;m.lastTickAt=now(s);
 for(const b of tissues(s).filter(living)){
  const r=domainUnificationSupport(s,b,dt,api);b.paidUpkeep+=r.paid;b.status=r.supported?'supported':'suspended';b.sustained=r.supported?b.sustained+dt:0;b.unsupportedSeconds=r.supported?0:b.unsupportedSeconds+dt;
  if(b.unsupportedSeconds>=120){const temp={...s,lifeAccount:structuredClone(s.lifeAccount)},r=api.recordLifeAccountOutcome?.(temp,{sourceSystem:'domain-unification',sourceId:b.id,eventId:'tissue-loss',at:now(s),siteId:null,domainId:b.domainId,outcome:'conversion-death',people:b.count,coercive:b.mode==='forced',legacyLossRef:null});if(r?.ok&&!r.duplicate){s.lifeAccount=temp.lifeAccount;b.status='lost';b.lostAt=now(s);b.lostEmbodied=b.embodied;s.stats.lost+=b.capital;b.capital=0;}}
 }
 for(const j of jobs(s).filter(pending)){
  const remaining=j.count-j.processed,q=domainUnificationQuote(s,{...j,count:remaining,jobId:j.id},api);
  const decision=list(m.decisions).find(d=>d.id===j.decisionId&&d.jobId===j.id);
  j.reason=!q.ok?q.reason:j.kind==='unify'&&s.hungerSovereignty?.strategy!=='conversion'?'Restore the conversion strategy.':j.kind==='unify'&&j.mode==='voluntary'&&!decision?'The exact identity decision is missing.':'';
  const existing=tissues(s).find(b=>b.jobId===j.id);if(existing?.status==='lost')j.reason='Previously unified tissue died; cancel the remaining commitment.';
  if(j.reason)continue;
  j.progress=Math.min(j.work,j.progress+planetaryScaleTakeWork(s,region(j.domainId),j.work-j.progress,dt));
  if(j.kind==='petition'){
   if(j.progress<j.work)continue;j.status='complete';j.endedAt=now(s);s.stats.lost+=j.cost;
   m.decisions.push({id:`identity-${j.id}`,sourceJobId:j.id,domainId:j.domainId,districtId:j.districtId,count:j.count,agreementId:j.agreementId,authorityKey:j.authorityKey,acceptedAt:now(s),expiresAt:now(s)+600,jobId:null});continue;
  }
  while(j.processed<j.count&&j.progress+1e-8>=j.work*Math.min(j.count,j.processed+batch(j))/j.count){
   const count=Math.min(batch(j),j.count-j.processed),cursor=j.processed+count,temp={...s,lifeAccount:structuredClone(s.lifeAccount)};
   const receipt={sourceSystem:'domain-unification',sourceId:j.id,eventId:`identity-${cursor}`,at:now(s),siteId:null,domainId:j.domainId,outcome:'unified-living',people:count,coercive:j.mode==='forced',legacyLossRef:null};
   const prepared=api.recordLifeAccountOutcome?.(temp,receipt);if(!prepared?.ok||prepared.duplicate){j.reason='The exact domain identity receipt could not be committed.';break;}
   const moved=domainUnificationCommit(s,j,count,api);if(!moved.ok){j.reason=moved.reason;break;}
   let b=tissues(s).find(b=>b.jobId===j.id);if(!b){b={id:`tissue-${j.id}`,jobId:j.id,domainId:j.domainId,districtId:j.districtId,siteId:j.siteId,mode:j.mode,count:0,grossInput:0,processingLoss:0,embodied:0,lostEmbodied:0,capital:0,assetsDisposition:'retained-by-existing-owners',status:'suspended',completedAt:now(s),lostAt:null,sustained:0,unsupportedSeconds:0,paidUpkeep:0};m.tissues.push(b);}
   b.count+=count;b.grossInput+=moved.grossInput;b.processingLoss+=moved.processingLoss;b.embodied+=moved.embodiedBiomass;b.capital+=moved.capital;b.sustained=0;j.processed=cursor;s.lifeAccount=temp.lifeAccount;
   if(cursor===j.count){j.status='complete';j.endedAt=now(s);}
  }
 }
}
export function domainUnificationTotals(s,domainId=null){
 const bs=tissues(s).filter(b=>!domainId||b.domainId===domainId||region(b.domainId)===domainId),js=jobs(s).filter(j=>!domainId||j.domainId===domainId||region(j.domainId)===domainId),supported=bs.filter(b=>b.status==='supported');
 return {livingPopulation:sum(bs.filter(living),b=>b.count),unifiedPopulation:sum(bs,b=>b.count),deadPopulation:sum(bs.filter(b=>!living(b)),b=>b.count),reservedPopulation:sum(js.filter(j=>pending(j)&&j.kind==='unify'),j=>j.count-j.processed),capitalKg:sum(js.filter(pending),j=>j.cost*(1-j.processed/j.count))+sum(bs.filter(living),b=>b.capital),embodiedKg:sum(bs.filter(living),b=>b.embodied),lostEmbodiedKg:sum(bs,b=>b.lostEmbodied),paidUpkeepKg:sum(bs,b=>b.paidUpkeep),grossInputKg:sum(bs,b=>b.grossInput),processingLossKg:sum(bs,b=>b.processingLoss),usableBiomass:0,supportedPopulation:sum(supported,b=>b.count),voluntarySupportedPopulation:sum(supported.filter(b=>b.mode==='voluntary'),b=>b.count),forcedSupportedPopulation:sum(supported.filter(b=>b.mode==='forced'),b=>b.count),sustainedVoluntaryPopulation:sum(supported.filter(b=>b.mode==='voluntary'&&b.sustained>=120),b=>b.count),sustainedForcedPopulation:sum(supported.filter(b=>b.mode==='forced'&&b.sustained>=120),b=>b.count)};
}
function observed(s,id,api){
 return list(s.planetaryScale?.districts).filter(d=>d.regionId===region(id)).some(d=>{
  const t=s.sites.find(t=>t.id===d.sourceSiteId);
  return t?.owned&&t.discovered&&!t.ruined&&t.health>0&&planetaryScaleRoute(s,`site:${t.id}`,region(id))&&(!api.nativeTargetVisible||api.nativeTargetVisible(s,t.id));
 });
}
export function domainUnificationView(s,api={}){
 const visible=new Set(planetaryScaleJurisdictions(s).filter(r=>r.discovered&&!r.siteId&&observed(s,r.domainId,api)).map(r=>r.domainId)),m=state(s);if(!m)return {visible:false,domains:[],actions:[]};
 const rows=[...visible].map(domainId=>({id:region(domainId),regionId:region(domainId),name:planetaryScaleJurisdictions(s).find(r=>r.id===region(domainId))?.name||domainId,domainId,population:domain(s,domainId).population,reserved:domainUnificationReserved(s,domainId),unified:domainUnificationPopulation(s,domainId),livingPopulation:domainUnificationPopulation(s,domainId),supportedPopulation:domainUnificationTotals(s,domainId).supportedPopulation,historicalUnifiedPopulation:domainUnificationTotals(s,domainId).unifiedPopulation,historicalDeadPopulation:domainUnificationTotals(s,domainId).deadPopulation,tissues:structuredClone(tissues(s).filter(b=>b.domainId===domainId)),jobs:structuredClone(jobs(s).filter(j=>j.domainId===domainId))})),actions=[];
 const add=(label,action,payload)=>actions.push({label,action,payload,quote:domainUnificationActionQuote(s,action,payload,api)});
 for(const d of list(s.planetaryScale?.districts).filter(d=>d.regionId===region(d.domainId)&&d.role==='habitation'&&visible.has(d.domainId))){
  const support=physical(s,{domainId:d.domainId,districtId:d.id},api);
  const count=Math.min(DOMAIN_UNIFICATION_TERMS.maximum,domain(s,d.domainId).population-domainUnificationReserved(s,d.domainId)-departureClaims(s,d.domainId)-(s.regionalTransport?.arrivals?.[region(d.domainId)]||0),Math.max(0,(support.capacity||0)-domainUnificationPopulation(s,d.domainId)-domainUnificationReserved(s,d.domainId)-otherClaims(s,d.domainId)));if(count<1)continue;
  for(const a of list(s.planetaryCivilization?.agreements).filter(a=>a.regionId===d.regionId&&a.status==='active'))for(const n of [...new Set([Math.min(count,1000),count])])add(`Discuss irreversible identity loss for ${n} regional residents`,'domain-unification-petition',{domainId:d.domainId,districtId:d.id,count:n,agreementId:a.id});
  if(occupied(s,d.domainId))for(const n of [...new Set([Math.min(count,1000),count])])add(`Force ${n} regional identities into one body in place`,'domain-unification-unify',{domainId:d.domainId,districtId:d.id,count:n,mode:'forced',confirm:true});
 }
 for(const d of m.decisions.filter(d=>visible.has(d.domainId)&&!d.jobId&&d.expiresAt>=now(s)))add(`Unify the consenting ${d.count} in place`,'domain-unification-unify',{domainId:d.domainId,districtId:d.districtId,count:d.count,mode:'voluntary',decisionId:d.id,confirm:true});
 for(const j of jobs(s).filter(j=>visible.has(j.domainId)&&pending(j)))add('Cancel unfinished identity work','domain-unification-cancel',{id:j.id});
 return {visible:rows.length>0,domains:rows,actions,scope:'Tissue remains in its physical domain district. Gateways provide communication only. Civic assets retain their actual owners.'};
}

export function restoreDomainUnification(raw,s){
 const fail=()=>{throw Error('Invalid domain identity state');};
 if(raw===undefined){if(list(s.planetaryScale?.transfers).some(r=>r.identityKind)||[...list(s.lifeAccount?.receipts),...list(s.lifeAccount?.sourceRanges)].some(r=>r.sourceSystem==='domain-unification'))fail();return createDomainUnification(s);}
 const shape=(x,keys)=>{if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).length!==keys.length||keys.some(k=>!Object.hasOwn(x,k)))fail();};
 const number=(n,max=1e15)=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=max,integer=(n,max=1e10)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
 shape(raw,['version','serial','lastTickAt','jobs','decisions','tissues']);if(raw.version!==1||!integer(raw.serial,256)||!number(raw.lastTickAt,now(s))||!['jobs','decisions','tissues'].every(k=>Array.isArray(raw[k])&&raw[k].length<=256))fail();
 const seen=new Set(),identifier=id=>{if(typeof id!=='string'||seen.has(id))fail();seen.add(id);};
 for(const j of raw.jobs){
  shape(j,['id','kind','domainId','districtId','siteId','mode','count','processed','agreementId','authorityKey','decisionId','cost','work','progress','status','startedAt','endedAt','reason']);identifier(j.id);
  if(!/^domain-unification-job-[1-9]\d*$/.test(j.id)||Number(j.id.split('-').at(-1))>raw.serial||!['petition','unify'].includes(j.kind)||!['voluntary','forced'].includes(j.mode)||j.kind==='petition'&&j.mode!=='voluntary'||!integer(j.count)||!j.count||!integer(j.processed,j.count)||!number(j.progress,j.work)||!['building','complete','cancelled'].includes(j.status)||!number(j.startedAt,now(s))||typeof j.reason!=='string'||typeof j.authorityKey!=='string'||!j.authorityKey||!(j.agreementId===null||typeof j.agreementId==='string')||!(j.decisionId===null||typeof j.decisionId==='string'))fail();
  if(j.mode==='forced'&&j.agreementId!==null||j.mode==='voluntary'&&typeof j.agreementId!=='string'||j.status==='building'&&j.kind==='unify'&&j.processed===j.count)fail();
  if(j.cost!==(j.kind==='petition'?300:100+j.count*2)||j.work!==(j.kind==='petition'?3000:1000+j.count*25)||j.kind==='petition'&&j.processed!==0||j.kind==='unify'&&j.progress+1e-7<j.work*j.processed/j.count||j.status==='complete'&&(j.progress!==j.work||j.kind==='unify'&&j.processed!==j.count)||j.status==='building'&&j.endedAt!==null||j.status!=='building'&&(!number(j.endedAt,now(s))||j.endedAt<j.startedAt))fail();
  if(!domain(s,j.domainId)||!s.sites.some(t=>t.id===j.siteId))fail();
 }
 for(const d of raw.decisions){
  shape(d,['id','sourceJobId','domainId','districtId','count','agreementId','authorityKey','acceptedAt','expiresAt','jobId']);identifier(d.id);
  const j=raw.jobs.find(j=>j.id===d.sourceJobId);if(!j||j.kind!=='petition'||j.status!=='complete'||d.id!==`identity-${j.id}`||d.acceptedAt!==j.endedAt||d.expiresAt!==d.acceptedAt+600||['domainId','districtId','count','agreementId','authorityKey'].some(k=>d[k]!==j[k])||d.jobId!==null&&!raw.jobs.some(j=>j.id===d.jobId&&j.decisionId===d.id))fail();
 }
 for(const j of raw.jobs){if(j.kind==='petition'&&j.status==='complete'&&!raw.decisions.some(d=>d.sourceJobId===j.id))fail();if(j.kind==='unify'&&j.mode==='voluntary'){const d=raw.decisions.find(d=>d.id===j.decisionId&&d.jobId===j.id);if(!d||d.acceptedAt>j.startedAt||d.expiresAt<j.startedAt||['domainId','districtId','count','agreementId','authorityKey'].some(k=>d[k]!==j[k]))fail();}else if(j.decisionId!==null)fail();}
 const used=new Set();
 for(const b of raw.tissues){
  shape(b,['id','jobId','domainId','districtId','siteId','mode','count','grossInput','processingLoss','embodied','lostEmbodied','capital','assetsDisposition','status','completedAt','lostAt','sustained','unsupportedSeconds','paidUpkeep']);identifier(b.id);
  const j=raw.jobs.find(j=>j.id===b.jobId);if(!j||used.has(j.id)||j.kind!=='unify'||b.id!==`tissue-${j.id}`||b.count!==j.processed||!b.count||['domainId','districtId','siteId','mode'].some(k=>b[k]!==j[k])||b.grossInput!==b.count*30||b.processingLoss!==b.count*5||b.embodied!==b.count*25||!['supported','suspended','lost'].includes(b.status)||b.lostEmbodied!==(b.status==='lost'?b.embodied:0)||Math.abs(b.capital-(b.status==='lost'?0:j.cost*b.count/j.count))>1e-5||b.assetsDisposition!=='retained-by-existing-owners'||!number(b.completedAt,now(s))||b.completedAt<j.startedAt||!number(b.paidUpkeep)||!number(b.sustained,now(s)-b.completedAt)||!number(b.unsupportedSeconds,now(s)-b.completedAt)||b.status==='lost'&&(!number(b.lostAt,now(s))||b.lostAt<b.completedAt)||b.status!=='lost'&&b.lostAt!==null)fail();used.add(j.id);
 }
 for(const j of raw.jobs)if((j.processed>0)!==used.has(j.id))fail();
 return structuredClone(raw);
}
/** Cross-owner validation intentionally runs only after native owners restore. */
export function validateDomainUnificationLinks(s){
 const fail=()=>{throw Error('Domain identity receipts do not reconcile');},m=state(s);if(!m)return true;
 const all=list(s.lifeAccount?.receipts).filter(r=>r.sourceSystem==='domain-unification'),native=list(s.planetaryScale?.transfers).filter(r=>r.identityKind);
 for(const j of jobs(s)){
  const d=district(s,j.districtId);if(!d||d.regionId!==region(j.domainId)||d.sourceSiteId!==j.siteId||d.role!=='habitation')fail();
  if(j.mode==='voluntary'&&!list(s.planetaryCivilization?.agreements).some(a=>a.id===j.agreementId&&a.regionId===region(j.domainId)&&a.authorityKey===j.authorityKey))fail();
  if(j.mode==='forced'&&!list(s.planetaryCivilization?.occupations).some(o=>o.regionId===region(j.domainId)&&j.authorityKey===`occupation:${o.id}`))fail();
  const receipts=all.filter(r=>r.sourceId===j.id),range=lifeAccountSourceSummary(s,'domain-unification',j.id),transfers=native.filter(t=>t.identityJobId===j.id);let cursor=0;
  if(range&&receipts.length)fail();
  for(const transfer of transfers){const count=Math.min(batch(j),j.count-cursor);cursor+=count;if(j.kind!=='unify'||transfer.id!==`${j.id}:identity-${cursor}`||transfer.identityKind!=='unified'||transfer.districtId!==j.districtId||transfer.regionId!==region(j.domainId)||transfer.delta!==-count||transfer.at<j.startedAt||transfer.at>now(s))fail();}
  if(cursor!==j.processed)fail();
  if(range){if(range.startCursor!==0||range.endCursor!==cursor||range.people!==cursor||range.eventCount!==transfers.length||range.siteId!==null||range.domainId!==j.domainId||range.outcome!=='unified-living'||range.coercive!==(j.mode==='forced')||range.firstAt!==transfers[0]?.at||range.lastAt!==transfers.at(-1)?.at||range.lastPeople!==-transfers.at(-1)?.delta)fail();}
  else {if(receipts.length!==transfers.length)fail();let end=0;for(let n=0;n<receipts.length;n++){const r=receipts[n],t=transfers[n];end-=t.delta;if(r.outcome!=='unified-living'||r.siteId!==null||r.domainId!==j.domainId||r.coercive!==(j.mode==='forced')||r.eventId!==`identity-${end}`||r.people!==-t.delta||r.at!==t.at)fail();}}
  const b=tissues(s).find(b=>b.jobId===j.id);if(b&&b.completedAt!==transfers[0]?.at)fail();
 }
 for(const b of tissues(s)){
  const losses=all.filter(r=>r.sourceId===b.id);if(losses.length!==(b.status==='lost'?1:0))fail();if(losses.length){const r=losses[0];if(r.eventId!=='tissue-loss'||r.outcome!=='conversion-death'||r.siteId!==null||r.domainId!==b.domainId||r.people!==b.count||r.at!==b.lostAt||r.coercive!==(b.mode==='forced'))fail();}
 }
 for(const r of all)if(!jobs(s).some(j=>j.id===r.sourceId)&&!tissues(s).some(b=>b.id===r.sourceId))fail();
 for(const r of list(s.lifeAccount?.sourceRanges).filter(r=>r.sourceSystem==='domain-unification'))if(!jobs(s).some(j=>j.id===r.sourceId&&j.kind==='unify'))fail();
 for(const r of native)if(!jobs(s).some(j=>j.id===r.identityJobId))fail();
 for(const id of new Set(jobs(s).map(j=>j.districtId))){const d=district(s,id);if(!d||d.exportedKg+1e-6<sum(jobs(s).filter(j=>j.districtId===id),j=>j.cost)||d.upkeepKg+1e-6<sum(tissues(s).filter(b=>b.districtId===id),b=>b.paidUpkeep))fail();}
 if((s.stats?.spent||0)+1e-6<sum(jobs(s),j=>j.cost))fail();
 for(const id of new Set(jobs(s).map(j=>j.domainId)))if(domainUnificationReserved(s,id)+departureClaims(s,id)>domain(s,id).population)fail();
 return true;
}

export function domainUnificationEndingText(s,api={}){return domainUnificationView(s,api).domains.map(d=>`${d.name}: ${d.population.toLocaleString('en-US')} independent residents remain; ${d.livingPopulation.toLocaleString('en-US')} former identities remain living unified tissue, ${d.supportedPopulation.toLocaleString('en-US')} currently maintained. ${d.historicalDeadPopulation.toLocaleString('en-US')} previously unified people subsequently died with explicit tissue-loss receipts. The body remains in its regional districts; civic assets retain their real owners.`);}
