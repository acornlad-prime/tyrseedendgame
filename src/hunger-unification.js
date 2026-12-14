import { unifiedInwardFactor } from './unified-architecture.js';
import { nativeNamedHouseholdPopulation } from './named-household-identity.js';
/** Irreversible identity and material transitions. Independent civic institutions
 * are never deleted here. Fictional material units are not human physiology. */
import { distributedBodyOperatingCount as organs } from './distributed-body.js';
import { daughterAt, territorialAccess } from './governance.js';
import { hungerIncorporationNativePopulation, hungerIncorporationTransportReserved, hungerIncorporationIdentitySource, hungerIncorporationApplyIdentityTransition, hungerIncorporationAction, hungerIncorporationActionQuote, hungerIncorporationFeedQuote,feedingSeriesCapacity,feedingSeriesResult } from './hunger-incorporation.js';
import { hungerSwarmGarrison, hungerSwarmView } from './hunger-swarm.js';
const rows = s => s.hungerUnification;
const at = (s,id) => s.sites.find(t => t.id === (id?.id || id));
const now = s => s.elapsed || 0;
const result = reason => ({ok:!reason,message:reason || '',reason:reason || ''});
const active = j => j.status === 'building';
const alive = b => b.status !== 'lost';
const occupied = (s,t) => (s.forces?.occupations || []).some(o => o.actorId === 'player' && o.siteId === t.id);
export const UNIFICATION_TERMS = Object.freeze({limit:256,maximum:1000000,orderMaximum:10000000000,embodiedPerPerson:25,grossPerPerson:30,upkeepPerPerson:.015,servicePerPerson:.1,spacePerPerson:1,grace:120,continuity:120,consentLifetime:600});
export const createHungerUnification = (s={}) => ({version:1,serial:0,lastTickAt:now(s),jobs:[],decisions:[],tissues:[],orders:[],boundaries:[]});
export const hungerUnificationWork = s => (rows(s)?.jobs || []).filter(active);
export const hungerUnificationReservedPopulation = (s,t) => hungerUnificationWork(s).filter(j=>j.kind==='unify'&&!j.sourceBatchId&&!j.sourceCohortId&&!j.sourceHouseholdId&&j.siteId===(t?.id||t)).reduce((n,j)=>n+j.count-(j.processed||0),0)+(rows(s)?.orders||[]).filter(o=>o.siteId===(t?.id||t)&&['processing','paused'].includes(o.status)).reduce((n,o)=>n+o.unassigned,0);
export const hungerUnificationRegionalPopulation=(s,regionId)=>(rows(s)?.tissues||[]).filter(b=>b.regional&&alive(b)&&`site:${b.siteId}`===regionId).reduce((n,b)=>n+b.count,0)+hungerUnificationWork(s).filter(j=>j.regional&&j.kind==='unify'&&`site:${j.siteId}`===regionId).reduce((n,j)=>n+j.count-(j.processed||0),0);
function regionalCapacity(s,t,api){const r=api.planetaryScaleRegions?.(s).find(r=>r.siteId===t.id);return Math.floor(Math.max(0,Math.min(r?.housingCapacity||0,r?.coordinationCapacity||0,r?.serviceCapacity||0)-(s.regionalTransport?.arrivals?.[`site:${t.id}`]||0)-(s.regionalTransport?.orders||[]).filter(o=>o.toId===`site:${t.id}`&&o.loading).reduce((n,o)=>n+o.loading.people,0)-(s.regionalTransport?.voyages||[]).filter(v=>v.toId===`site:${t.id}`&&v.status==='outbound').reduce((n,v)=>n+v.people,0)));}
const localTissues = (s,t) => (rows(s)?.tissues || []).filter(b=>b.siteId===(t?.id||t)&&alive(b));
export const hungerUnificationBiomassDemand = (s,t) => localTissues(s,t).reduce((n,b)=>n+b.count*UNIFICATION_TERMS.upkeepPerPerson,0);
export const hungerUnificationServiceDemand = (s,t) => localTissues(s,t).reduce((n,b)=>n+b.count*UNIFICATION_TERMS.servicePerPerson,0)*unifiedInwardFactor(s,t);
export const hungerUnificationSpaceReserved = (s,t) => localTissues(s,t).filter(b=>!b.regional).reduce((n,b)=>n+b.count,0)*unifiedInwardFactor(s,t)+hungerUnificationWork(s).filter(j=>!j.regional&&j.kind==='unify'&&j.siteId===(t?.id||t)).reduce((n,j)=>n+j.count-(j.processed||0),0);
export const hungerUnificationCapital = (s,t=null) => (rows(s)?.tissues||[]).filter(b=>alive(b)&&(!t||b.siteId===(t.id||t))).reduce((n,b)=>n+b.capital,0);
function available(s,t) {
 const passengers=(s.settlements?.cohorts||[]).filter(c=>c.siteId===t?.id&&c.location==='site').reduce((n,c)=>n+c.count,0);
 const households=nativeNamedHouseholdPopulation(s,t);
 return Math.max(0,(t?.population||0)-passengers-households-hungerIncorporationNativePopulation(s,t)-hungerIncorporationTransportReserved(s,t));
}
const sourceFields = ['sourceBatchId','sourceCohortId','sourceHouseholdId','sourceMembers','sourceCohortOffset'];
function sourceSelection(s,p){const d=rows(s)?.decisions.find(d=>d.id===p.decisionId);return {sourceBatchId:p.batchId||d?.sourceBatchId||null,sourceCohortId:p.cohortId||d?.sourceCohortId||null,sourceHouseholdId:p.householdId||d?.sourceHouseholdId||null,sourceMembers:p.members||d?.sourceMembers||null,sourceCohortOffset:(p.cohortId||d?.sourceCohortId)?(d?.sourceCohortOffset??(s.settlements?.cohorts||[]).find(c=>c.id===p.cohortId)?.unificationDispositions?.reduce((n,r)=>n+r.count,0)??0):null};}
function sourceQuote(s,q,api={},excludeJobId=null){
 if([q.sourceBatchId,q.sourceCohortId,q.sourceHouseholdId].filter(Boolean).length>1)return result('Select exactly one native identity source.');
 if((rows(s)?.jobs||[]).some(j=>j.status==='building'&&j.id!==excludeJobId&&((q.sourceBatchId&&j.sourceBatchId===q.sourceBatchId)||(q.sourceCohortId&&j.sourceCohortId===q.sourceCohortId)||(q.sourceHouseholdId&&j.sourceHouseholdId===q.sourceHouseholdId))))return result('This exact native source already has an identity commitment.');
 if(q.sourceBatchId)return hungerIncorporationIdentitySource(s,q.sourceBatchId,q.count,excludeJobId);
 if(q.sourceCohortId){const disposed=(s.settlements?.cohorts||[]).find(c=>c.id===q.sourceCohortId)?.unificationDispositions?.reduce((n,r)=>n+r.count,0)||0;if(disposed!==q.sourceCohortOffset+(excludeJobId&&q.kind==='unify'?(q.processed||0):0))return result('The exact passenger identity prefix changed; obtain a new decision.');}
 if(q.sourceCohortId)return api.settlementUnificationQuote?.(s,{cohortId:q.sourceCohortId,siteId:q.siteId,count:q.count,jobId:excludeJobId,excludeJobId})||result('The passenger identity-disposition owner is unavailable.');
 if(q.sourceHouseholdId)return api.hungerMindsUnificationQuote?.(s,{householdId:q.sourceHouseholdId,members:q.sourceMembers,siteId:q.siteId,jobId:excludeJobId,excludeJobId})||result('The personal identity-disposition owner is unavailable.');
 return {ok:true,count:available(s,at(s,q.siteId)),siteId:q.siteId};
}

function access(s,t,api) {
 if(!t?.discovered||!t.owned||t.ruined||!(t.health>0)||daughterAt(s,t)||t.owner==='sibling')return 'A surviving local body under your own command is required.';
 if(t.owner&&!occupied(s,t)&&!territorialAccess(s,t))return 'Restore actual local territorial access.';
 return api.authorityReason?.(s,t)||'';
}
function civic(s,t,institutionId) {
 if(occupied(s,t)||t.administration==='rule')return 'Occupation cannot supply voluntary consent to identity loss.';
 const p=(s.institutions?.projects||[]).find(p=>p.id===institutionId);
 if(!s.discoveries?.includes('language')||!t.owner||!territorialAccess(s,t)||(s.campaign?.factions?.[t.owner]?.relation??-100)<20)return 'A freely communicating civic partner must consider this exact irreversible choice.';
 if(!p||p.siteId!==t.id||p.actorId!==t.owner||p.status!=='active'||p.arrears!==0||!(p.paid?.institution>0)||!(p.upkeepPaid>0)||!(p.uptime>0))return 'A paid, maintained local civic institution must host the independent decision.';
 return '';
}
function force(s,t) {
 if(!occupied(s,t))return 'Forced unification requires an actual local occupation.';
 return hungerSwarmGarrison(s,t).supplied?'':'Restore the actual ready, supplied occupying force.';
}
const units=(s,t)=>Math.max(0,organs(s,t,'feeder')+4*organs(s,t,'furnace')+10*organs(s,t,'refinery'));
const terms=(kind,count,capacity)=>kind==='petition'?{cost:30,duration:45,energy:2,attention:1}:{cost:100+2*count,duration:90+count/Math.max(1,capacity),energy:4+count/100,attention:2};
export function hungerUnificationActionQuote(s,action,p={},api={}) {
 if(!action.startsWith('life-unification-'))return null;
 const kind=action.slice(17),t=at(s,p.siteId);
 const q={kind,siteId:t?.id||null,count:p.count||0,regional:p.scope==='regional',...sourceSelection(s,p)};
 const done=reason=>({...q,...result(reason)});
 if(!rows(s)||s.ending||s.event||s.lifeStory?.pending)return done('Resolve the current moment before making an irreversible commitment.');
 if(['cancel','pause','resume'].includes(kind)) {
  const j=rows(s).jobs.find(j=>j.id===p.id&&active(j)),o=rows(s).orders.find(o=>o.id===p.id&&['processing','paused'].includes(o.status));
  if(!j&&!o)return done('Choose unfinished local work.');
  if(j&&kind!=='cancel')return done('Local work automatically waits for restored supply; cancel it to release residents.');
  Object.assign(q,{id:p.id,siteId:(j||o).siteId});return done(access(s,at(s,q.siteId),api));
 }
 if(kind==='boundary') {
  if(!['bounded','enclave','whole'].includes(p.mode))return done('Choose a bounded body, protected enclave, or fully unified local body.');
  const tissue=localTissues(s,t);
  if(!tissue.length||tissue.some(b=>b.sustained<UNIFICATION_TERMS.continuity))return done('Demonstrate continuous maintained life in all surviving unified tissue first.');
  if(p.mode==='whole'&&t.population>0)return done('Independent residents still remain; this is not one complete body.');
  if(p.mode==='enclave'&&!(t.population>0))return done('No independent residents remain to form this enclave.');
  q.mode=p.mode;return done(access(s,t,api));
 }
 if(!['petition','unify','devour'].includes(kind))return done('Choose Devour, Destroy through the military owner, or Unify.');
 let why=access(s,t,api);if(why)return done(why);
 if(kind!=='petition'&&s.hungerSovereignty?.strategy!=='conversion')return done('Choose conversion as the current feeding strategy.');
 if(rows(s).jobs.length+rows(s).orders.length>=UNIFICATION_TERMS.limit)return done('The bounded identity ledger is full.');
 if(!Number.isSafeInteger(p.count)||p.count<1||p.count>(kind==='devour'?UNIFICATION_TERMS.orderMaximum:UNIFICATION_TERMS.maximum)||p.count>(q.sourceBatchId||q.sourceCohortId||q.sourceHouseholdId?UNIFICATION_TERMS.maximum:available(s,t)))return done('Choose a bounded available cohort; passengers, named households and existing commitments are protected.');
 const source=sourceQuote(s,q,api);if(!source.ok)return done(source.reason||source.message);if(source.siteId!==t.id)return done('Use this identity source at its actual present site.');if(q.sourceHouseholdId&&source.count!==p.count)return done('The count must exactly match the selected named identities.');
 if(kind==='devour'&&(q.sourceBatchId||q.sourceCohortId||q.sourceHouseholdId))return done('This identity selection is not permission for destructive feeding.');
 if(kind==='devour') {
  why=force(s,t);if(why)return done(why);
  if(p.count>1000&&!feedingSeriesCapacity(s,t))return done('Restore paid awake local processing anatomy before reserving a devouring order.');
  const seriesCapacity=feedingSeriesCapacity(s,t),native=hungerIncorporationActionQuote(s,seriesCapacity?'life-incorporation-feed-series':'life-incorporation-feed',{siteId:t.id,count:Math.min(p.count,seriesCapacity||hungerIncorporationFeedQuote(s,t).maximum),confirm:p.confirm},api);
  Object.assign(q,{nativeQuote:native,coercive:true,usableBiomass:p.count*25,embodiedBiomass:0});return done(native?.reason||'');
 }
 const capacity=units(s,t);Object.assign(q,terms(kind,p.count,capacity),{processingUnits:capacity,coercive:p.mode==='forced',embodiedBiomass:kind==='unify'?p.count*UNIFICATION_TERMS.embodiedPerPerson:0,usableBiomass:0});
 if(kind==='petition'&&source.coercive)return done('Release forced custody before asking for a voluntary identity decision.');
 if(kind==='petition')why=civic(s,t,p.institutionId);
 else {
  if(p.confirm!==true)return done('Explicitly confirm that these independent identities will irreversibly end, without biomass payout.');
  if(!capacity||!organs(s,t,'cortex')&&!organs(s,t,'deepcortex'))return done('Install awake digestive and cognition anatomy here.');
  if(p.count>1000&&!((s.hungerSwarm?.territories||[]).some(r=>r.siteId===t.id&&r.status==='active'&&r.footholdJobId&&r.nurseryJobId)))return done('Maintain a paid digestive foothold and connected nursery before committing a regional cohort.');
  if(q.coercive)why=force(s,t);
  else {
   const d=rows(s).decisions.find(d=>d.id===p.decisionId&&d.siteId===t.id&&d.count===p.count&&!d.jobId&&d.expiresAt>=now(s));
   if(!d||sourceFields.some(k=>JSON.stringify(d[k])!==JSON.stringify(q[k])))return done('Obtain fresh, unused consent specifically to irreversible unification of this exact cohort. Residence consent is not enough.');
   q.decisionId=d.id;q.institutionId=d.institutionId;q.regional=!!d.regional;why=civic(s,t,d.institutionId);
  }
 }
 if(why)return done(why);
 if(q.regional&&regionalCapacity(s,t,api)<p.count+hungerUnificationRegionalPopulation(s,`site:${t.id}`))return done('Grow and maintain enough paid regional habitation, cognition and circulation; arrivals already claim their own capacity.');
 if(!api.recordLifeAccountOutcome||!s.lifeAccount)return done('The identity outcome recorder must be connected.');
 if(t.biomass<q.cost)return done(`Keep ${q.cost} local biomass for this work.`);
 why=api.projectReason?.(s,q.cost,t,q.attention)||(kind==='unify'&&!q.regional&&api.frontierSpaceReason?.(s,t,p.count));
 q.institutionId??=p.institutionId||null;return done(why);
}
export function hungerUnificationAction(s,action,p={},api={}) {
 const q=hungerUnificationActionQuote(s,action,p,api);if(!q||!q.ok)return q;
 const m=rows(s),t=at(s,q.siteId);
 if(['cancel','pause','resume'].includes(q.kind)) {
  const j=m.jobs.find(j=>j.id===q.id),o=m.orders.find(o=>o.id===q.id);
  if(j){j.status='cancelled';j.endedAt=now(s);s.stats.lost+=j.cost*(1-(j.processed||0)/j.count);}
  else {if(q.kind==='cancel'&&o.activeJobId){const native=(s.hungerIncorporation?.jobs||[]).find(j=>j.id===o.activeJobId)||feedingSeriesResult(s,o.activeJobId);if(native?.status==='building'){const r=hungerIncorporationAction(s,'life-incorporation-cancel',{id:native.id},api);if(!r.ok)return r;}if(native?.status==='complete')o.processed+=native.count;else o.released+=native?.count||0;o.activeJobId=null;}o.status=q.kind==='cancel'?'cancelled':q.kind==='pause'?'paused':'processing';if(q.kind==='cancel'){o.released+=o.unassigned;o.unassigned=0;o.endedAt=now(s);}}
 } else if(q.kind==='boundary') {
  const existing=m.boundaries.find(b=>b.siteId===t.id);const b={siteId:t.id,mode:q.mode,at:now(s),independentAtSettlement:t.population,unifiedAtSettlement:localTissues(s,t).reduce((n,b)=>n+b.count,0)};if(existing)Object.assign(existing,b);else m.boundaries.push(b);
 } else if(q.kind==='devour') {
  m.orders.push({id:`unification-order-${++m.serial}`,siteId:t.id,count:q.count,unassigned:q.count,released:0,processed:0,jobIds:[],activeJobId:null,status:'processing',startedAt:now(s),endedAt:null,reason:''});
 } else {
  const j={id:`unification-job-${++m.serial}`,kind:q.kind,siteId:t.id,ownerAtStart:t.owner||null,count:q.count,institutionId:q.institutionId||null,decisionId:q.decisionId||null,coercive:q.coercive,regional:q.regional,...Object.fromEntries(sourceFields.map(k=>[k,q[k]])),processingUnits:q.processingUnits,cost:q.cost,duration:q.duration,energy:q.energy,attention:q.attention,status:'building',progress:0,processed:0,startedAt:now(s),endedAt:null,reason:''};
  t.biomass-=j.cost;s.stats.spent+=j.cost;m.jobs.push(j);if(j.decisionId)m.decisions.find(d=>d.id===j.decisionId).jobId=j.id;
 }
 return result();
}
export function hungerUnificationWorkReason(s,j,api={}) {
 const t=at(s,j.siteId);let why=access(s,t,api);if(why)return why;
 if((t.owner||null)!==j.ownerAtStart)return 'The local authority changed; cancel and review this cohort.';
 if(j.kind!=='petition'&&s.hungerSovereignty?.strategy!=='conversion')return 'Current strategy no longer permits unification.';
 if(j.regional&&regionalCapacity(s,t,api)<hungerUnificationRegionalPopulation(s,`site:${t.id}`))return 'Regional supporting capacity was interrupted; restore its paid circulation, habitation and cognition.';
 const source=sourceQuote(s,{...j,count:j.count-(j.processed||0)},api,j.id);if(!source.ok||source.siteId!==j.siteId)return source.reason||source.message||'The exact native identity source moved.';
 if(j.kind==='petition')return civic(s,t,j.institutionId);
 if(t.population<hungerIncorporationNativePopulation(s,t)+hungerIncorporationTransportReserved(s,t)+(s.settlements?.cohorts||[]).filter(c=>c.siteId===t.id&&c.location==='site').reduce((n,c)=>n+c.count,0)+nativeNamedHouseholdPopulation(s,t))return 'The reserved census changed; reconcile the source before continuing.';
 if(units(s,t)<j.processingUnits||!organs(s,t,'cortex')&&!organs(s,t,'deepcortex'))return 'Restore the committed awake processing and cognition tissue.';
 if(j.coercive)return force(s,t);
 const d=rows(s).decisions.find(d=>d.id===j.decisionId&&d.jobId===j.id);
 if(!d)return 'The exact identity decision is missing; reconcile this commitment.';
 return civic(s,t,j.institutionId);
}
const identityBatchSize = j => Math.max(1000,Math.ceil(j.count/100));
function complete(s,j,api) {
 if(j.kind==='petition'){j.status='complete';j.endedAt=now(s);rows(s).decisions.push({id:`identity-${j.id}`,sourceJobId:j.id,siteId:j.siteId,institutionId:j.institutionId,count:j.count,regional:j.regional,...Object.fromEntries(sourceFields.map(k=>[k,j[k]])),acceptedAt:now(s),expiresAt:now(s)+UNIFICATION_TERMS.consentLifetime,jobId:null});return result();}
 const remaining=j.count-(j.processed||0),count=Math.min(identityBatchSize(j),remaining);if(!count)return result();
 const c={...s,lifeAccount:structuredClone(s.lifeAccount),hungerIncorporation:structuredClone(s.hungerIncorporation),settlements:structuredClone(s.settlements),hungerMinds:structuredClone(s.hungerMinds),earthObservers:structuredClone(s.earthObservers),evolutionSociety:structuredClone(s.evolutionSociety)},cursor=(j.processed||0)+count;
 const e={sourceSystem:'unification',sourceId:j.id,eventId:j.count<=1000?'identity':`identity-${cursor}`,at:now(s),siteId:j.siteId,domainId:null,outcome:'unified-living',people:count,coercive:j.coercive,legacyLossRef:null};
 const r=api.recordLifeAccountOutcome(c,e);if(!r?.ok||r.duplicate)return result(r?.message||'The identity receipt could not be committed.');
 const ref={sourceSystem:e.sourceSystem,sourceId:e.sourceId,eventId:e.eventId};let disposition={ok:true,capitalMoved:0};
 if(j.sourceBatchId)disposition=hungerIncorporationApplyIdentityTransition(c,j.sourceBatchId,ref,count,j.id);
 if(j.sourceCohortId)disposition=api.settlementUnificationCommit?.(c,{cohortId:j.sourceCohortId,siteId:j.siteId,count,receiptRef:ref,jobId:j.id,sourceOffset:j.sourceCohortOffset+(j.processed||0)})||result('The passenger identity owner is unavailable.');
 if(j.sourceHouseholdId)disposition=api.hungerMindsApplyUnification?.(c,{householdId:j.sourceHouseholdId,members:j.sourceMembers,siteId:j.siteId,receiptRef:ref,jobId:j.id,mode:j.coercive?'forced':'voluntary',time:now(s)})||result('The named identity owner is unavailable.');
 if(!disposition.ok)return disposition;
 const t=at(s,j.siteId),industryLost=Math.max(0,t.industry||0)*count/t.population;
 let b=rows(s).tissues.find(b=>b.jobId===j.id);
 if(b&&b.status==='lost')return result('Previously unified tissue died; cancel the remaining commitment before reopening this front.');
 if(!b){b={id:`tissue-${j.id}`,jobId:j.id,siteId:j.siteId,count:0,coercive:j.coercive,regional:j.regional,embodied:0,grossInput:0,processingLoss:0,lostEmbodied:0,inheritedCapital:0,capital:0,industryLost:0,assetsDisposition:'retained-by-existing-owners',status:'suspended',completedAt:now(s),lostAt:null,sustained:0,unsupportedSeconds:0,paidUpkeep:0};rows(s).tissues.push(b);}
 b.count+=count;b.embodied+=count*UNIFICATION_TERMS.embodiedPerPerson;b.grossInput+=count*UNIFICATION_TERMS.grossPerPerson;b.processingLoss=b.grossInput-b.embodied;b.capital+=j.cost*count/j.count+(disposition.capitalMoved||0);b.inheritedCapital+=disposition.capitalMoved||0;b.industryLost+=industryLost;b.sustained=0;
 t.population-=count;t.industry=Math.max(0,(t.industry||0)-industryLost);if(t.id==='metropolis'&&s.campaign?.city)s.campaign.city.population=t.population;
 s.lifeAccount=c.lifeAccount;if(j.sourceBatchId)s.hungerIncorporation=c.hungerIncorporation;if(j.sourceCohortId){s.settlements=c.settlements;s.hungerMinds=c.hungerMinds;s.evolutionSociety=c.evolutionSociety;s.earthObservers=c.earthObservers;}if(j.sourceHouseholdId){s.hungerMinds=c.hungerMinds;s.evolutionSociety=c.evolutionSociety;}j.processed=cursor;j.reason='';
 if(cursor===j.count){j.status='complete';j.endedAt=now(s);}
 return result();
}
function devouring(s,o,api) {
 if(o.status!=='processing')return;
 if(o.activeJobId){const j=s.hungerIncorporation.jobs.find(j=>j.id===o.activeJobId)||feedingSeriesResult(s,o.activeJobId);if(j?.status==='building'){o.reason=j.reason;return;}if(j?.status==='complete')o.processed+=j.count;else o.released+=j?.count||0;o.activeJobId=null;}
 if(!o.unassigned){o.status='complete';o.endedAt=now(s);o.reason='The finite source order is exhausted. Material remains in the actual local reserve.';return;}
 const t=at(s,o.siteId),why=access(s,t,api)||force(s,t);if(why){o.reason=why;return;}
 // Move an exact source reservation into the existing feeding owner, once.
 const regional=feedingSeriesCapacity(s,t),amount=regional?Math.min(o.unassigned,regional):Math.min(o.unassigned,1000,units(s,t)*100);if(amount<1){o.reason='Restore awake local digestive anatomy.';return;}
 o.unassigned-=amount;
 const r=hungerIncorporationAction(s,regional?'life-incorporation-feed-series':'life-incorporation-feed',{siteId:t.id,count:amount,confirm:true,orderId:o.id},{...api,feedSeriesOrderId:o.id});
 if(!r?.ok){o.unassigned+=amount;o.reason=r?.message||'Native feeding is blocked.';return;}
 const j=regional?(s.hungerIncorporation.feedSeries||[]).find(r=>r.siteId===t.id)?.work:s.hungerIncorporation.jobs.at(-1);if(regional)o.seriesId=j.seriesId;else o.jobIds.push(j.id);o.activeJobId=j.id;o.reason='Native feeding owns this bounded batch; no matter is credited early.';
}
export function hungerUnificationTick(s,f={},dt,api={}) {
 if(!rows(s)||s.ending||!(dt>0))return;dt=Math.min(dt,Math.max(0,now(s)-rows(s).lastTickAt));if(!dt)return;rows(s).lastTickAt=now(s);
 const paid=new Map(s.sites.map(t=>[t.id,Math.max(0,f.siteRates?.[t.id]?.hungerUnificationUpkeep||0)*dt]));
 for(const b of rows(s).tissues.filter(alive)){
  const t=at(s,b.siteId),rate=f.siteRates?.[b.siteId],due=b.count*UNIFICATION_TERMS.upkeepPerPerson*dt,payment=Math.min(due,paid.get(b.siteId)||0);paid.set(b.siteId,(paid.get(b.siteId)||0)-payment);b.paidUpkeep+=payment;
  const regionalSupported=!b.regional||regionalCapacity(s,t,api)>=hungerUnificationRegionalPopulation(s,`site:${t.id}`);
  const supported=regionalSupported&&t?.owned&&!t.ruined&&t.health>0&&payment+1e-8>=due&&rate?.service>=.999&&rate?.maintenanceFactor>=.999;
  b.status=supported?'supported':'suspended';b.sustained=supported?b.sustained+dt:0;b.unsupportedSeconds=supported?0:b.unsupportedSeconds+dt;
  if(b.unsupportedSeconds>=UNIFICATION_TERMS.grace){const c={...s,lifeAccount:structuredClone(s.lifeAccount)},r=api.recordLifeAccountOutcome?.(c,{sourceSystem:'unification',sourceId:b.id,eventId:'tissue-loss',at:now(s),siteId:b.siteId,domainId:null,outcome:'conversion-death',people:b.count,coercive:b.coercive,legacyLossRef:null});if(r?.ok&&!r.duplicate){s.lifeAccount=c.lifeAccount;b.status='lost';b.lostAt=now(s);b.lostEmbodied=b.embodied;s.stats.lost+=b.capital;b.capital=0;}}
 }
 for(const j of hungerUnificationWork(s)){const why=hungerUnificationWorkReason(s,j,api),r=f.hungerRates?.[j.id];j.reason=why||r?.reason||'Waiting for shared local work allocation.';if(why||!Number.isFinite(r?.rate))continue;j.progress=Math.min(j.duration,j.progress+dt*Math.max(0,Math.min(1,r.rate)));if(j.kind==='petition'&&j.progress>=j.duration){complete(s,j,api);}else if(j.kind==='unify'){while((j.processed||0)<j.count&&j.progress+1e-8>=j.duration*Math.min(j.count,(j.processed||0)+identityBatchSize(j))/j.count){const out=complete(s,j,api);if(!out.ok){j.reason=out.message;break;}}}}
 for(const o of rows(s).orders)devouring(s,o,api);
}
/** The exact native visibility gate, without constructing unused action lists. */
export function hungerUnificationVisible(s,api={}){
 const m=rows(s),t=at(s,s.selectedSite);return !!m&&!!t&&!(api.nativeTargetVisible&&!api.nativeTargetVisible(s,t.id))&&!access(s,t,api);
}
export function hungerUnificationView(s,api={}) {
 if(!hungerUnificationVisible(s,api))return {visible:false};const m=rows(s),t=at(s,s.selectedSite);
 const tissues=(m.tissues||[]).filter(b=>b.siteId===t?.id),remaining=t?.population||0,unified=tissues.filter(alive).reduce((n,b)=>n+b.count,0);
 const count=Math.min(10,available(s,t));const actions=[];const front=hungerSwarmView(s,api)||null;
 if(t){if(count)for(const p of(s.institutions?.projects||[]).filter(p=>p.siteId===t.id))actions.push({label:'Discuss irreversible unification',action:'life-unification-petition',payload:{siteId:t.id,count,institutionId:p.id}});for(const d of m.decisions.filter(d=>d.siteId===t.id&&!d.jobId))actions.push({label:`Unify the consenting ${d.count}`,action:'life-unification-unify',payload:{siteId:t.id,count:d.count,decisionId:d.id,confirm:true}});if(occupied(s,t)){actions.push({label:'Force irreversible unification',action:'life-unification-unify',payload:{siteId:t.id,count,mode:'forced',confirm:true}});actions.push({label:'Devour in native bounded batches',action:'life-unification-devour',payload:{siteId:t.id,count:Math.min(available(s,t),UNIFICATION_TERMS.orderMaximum),confirm:true}});}}
 if(t&&occupied(s,t)&&feedingSeriesCapacity(s,t)>0)actions.push({label:'Process one bounded native feeding batch',action:'life-incorporation-feed-series',payload:{siteId:t.id,count:Math.min(available(s,t),feedingSeriesCapacity(s,t)),confirm:true}});
 if(t&&occupied(s,t)&&feedingSeriesCapacity(s,t)>0)actions.push({label:'Process one resident through native feeding',action:'life-incorporation-feed-series',payload:{siteId:t.id,count:1,confirm:true}});
 if(t&&available(s,t)>1000)for(const p of(s.institutions?.projects||[]).filter(p=>p.siteId===t.id))actions.push({label:'Discuss the regional cohort, in irreversible batches',action:'life-unification-petition',payload:{siteId:t.id,count:Math.min(available(s,t),UNIFICATION_TERMS.maximum),institutionId:p.id,scope:'regional'}});
 if(t&&occupied(s,t)&&available(s,t)>1000)actions.push({label:'Force regional unification in irreversible batches',action:'life-unification-unify',payload:{siteId:t.id,count:Math.min(available(s,t),UNIFICATION_TERMS.maximum),scope:'regional',mode:'forced',confirm:true}});
 for(const b of(s.hungerIncorporation?.batches||[]).filter(b=>b.siteId===t.id&&['supported','suspended'].includes(b.status)))for(const p of(s.institutions?.projects||[]).filter(p=>p.siteId===t.id))actions.push({label:`Discuss identity loss with the supported ${b.count}`,action:'life-unification-petition',payload:{siteId:t.id,batchId:b.id,count:b.count,institutionId:p.id}});
 for(const c of(s.settlements?.cohorts||[]).filter(c=>c.siteId===t.id&&c.location==='site'&&c.count>0))for(const p of(s.institutions?.projects||[]).filter(p=>p.siteId===t.id))actions.push({label:`Discuss identity loss with ${Math.min(c.count,1000)} landed residents`,action:'life-unification-petition',payload:{siteId:t.id,cohortId:c.id,count:Math.min(c.count,1000),institutionId:p.id}});
 for(const h of(s.evolutionSociety?.households||[]).filter(h=>h.siteId===t.id&&['home','divided'].includes(h.status)))for(const members of [['elder'],['younger'],['elder','younger']])for(const p of(s.institutions?.projects||[]).filter(p=>p.siteId===t.id))actions.push({label:`Discuss irreversible identity loss with ${members.length===2?'both household members':`the ${members[0]}`}`,action:'life-unification-petition',payload:{siteId:t.id,householdId:h.id,members,count:members.length,institutionId:p.id}});
 if(occupied(s,t)){
  for(const b of(s.hungerIncorporation?.batches||[]).filter(b=>b.siteId===t.id&&['supported','suspended'].includes(b.status)))actions.push({label:`Force identity loss on the supported ${b.count}`,action:'life-unification-unify',payload:{siteId:t.id,batchId:b.id,count:b.count,mode:'forced',confirm:true}});
  for(const c of(s.settlements?.cohorts||[]).filter(c=>c.siteId===t.id&&c.location==='site'&&c.count>0))actions.push({label:'Force irreversible identity loss on landed residents',action:'life-unification-unify',payload:{siteId:t.id,cohortId:c.id,count:Math.min(c.count,1000),mode:'forced',confirm:true}});
  for(const h of(s.evolutionSociety?.households||[]).filter(h=>h.siteId===t.id&&['home','divided'].includes(h.status)))for(const members of [['elder'],['younger'],['elder','younger']])actions.push({label:`Force irreversible loss of ${members.join(' and ')} identity`,action:'life-unification-unify',payload:{siteId:t.id,householdId:h.id,members,count:members.length,mode:'forced',confirm:true}});
 }
 for(const mode of ['bounded','enclave','whole'])actions.push({label:`Settle as ${mode==='whole'?'one local body':mode==='enclave'?'a body beside an independent enclave':'a bounded body'}`,action:'life-unification-boundary',payload:{siteId:t?.id,mode}});
 return {front,visible:!!t?.discovered&&(s.hungerSovereignty?.strategy==='conversion'||m.tissues.length>0||(s.institutions?.projects||[]).some(p=>p.siteId===t.id&&!civic(s,t,p.id))),siteId:t?.id,siteName:t?.name||'',remaining,unified,embodied:tissues.filter(alive).reduce((n,b)=>n+b.embodied,0),available:available(s,t),stage:!unified?'Establish a front and decide each cohort':tissues.some(b=>alive(b)&&b.sustained<UNIFICATION_TERMS.continuity)?'Maintain the unified tissue':m.boundaries.some(b=>b.siteId===t?.id)?'Maintain the settled boundary':'Choose the boundary of the body',tissues:structuredClone(tissues),jobs:structuredClone(m.jobs.filter(j=>j.siteId===t?.id&&active(j))),orders:structuredClone(m.orders.filter(o=>o.siteId===t?.id)),actions:actions.map(a=>({...a,quote:a.action.startsWith('life-incorporation-')?hungerIncorporationActionQuote(s,a.action,a.payload,api):hungerUnificationActionQuote(s,a.action,a.payload,api)}))};
}
export function hungerUnificationHistory(s){return (rows(s)?.tissues||[]).map(b=>`${at(s,b.siteId)?.name||b.siteId}: ${b.count} independent identities irreversibly unified ${b.coercive?'by force':'by exact consent'}; ${b.status==='lost'?`their tissue later died, with ${b.lostEmbodied} embodied material explicitly lost`:`${b.embodied} embodied material remains ${b.status}`}. Civic assets remain with their existing owners; no spendable biomass was credited.`);}
export function hungerUnificationEndingText(s){return [...hungerUnificationHistory(s),...(rows(s)?.boundaries||[]).map(b=>`${at(s,b.siteId)?.name||b.siteId}: ${b.mode} settlement, with ${at(s,b.siteId)?.population||0} independent people currently remaining. Local unification does not absorb foreign institutions or separate minds.`)];}
export function restoreHungerUnification(raw,s){
 if(raw===undefined){if((s.hungerSwarm?.jobs||[]).some(j=>j.traitId==='unified-memory')||(s.lifeAccount?.receipts||[]).some(e=>e.sourceSystem==='unification'))throw Error('Unified memory requires its actual identity ledger.');return createHungerUnification(s);}
 const fail=()=>{throw Error('Invalid irreversible unification ledger.');};const n=(x,max=1e12)=>Number.isFinite(x)&&x>=0&&x<=max;const whole=x=>n(x)&&Number.isSafeInteger(x);
 if(!raw||raw.serial!==(raw.jobs?.length||0)+(raw.orders?.length||0)||raw.version!==1||!whole(raw.serial)||!n(raw.lastTickAt,now(s))||!['jobs','tissues','decisions','orders','boundaries'].every(k=>Array.isArray(raw[k])&&raw[k].length<=UNIFICATION_TERMS.limit))fail();
 const shape=(o,keys)=>{if(!o||typeof o!=='object'||Array.isArray(o)||Object.keys(o).length!==keys.length||keys.some(k=>!Object.hasOwn(o,k)))fail();};
 shape(raw,['version','serial','lastTickAt','jobs','decisions','tissues','orders','boundaries']);
 const ids=new Set();for(const j of raw.jobs){shape(j,['id','kind','siteId','ownerAtStart','count','institutionId','decisionId','coercive','regional',...sourceFields,'processingUnits','cost','duration','energy','attention','status','progress','processed','startedAt','endedAt','reason']);if(ids.has(j.id)||typeof j.id!=='string'||!at(s,j.siteId)||!['petition','unify'].includes(j.kind)||!['building','complete','cancelled'].includes(j.status)||!whole(j.count)||j.count<1||j.count>UNIFICATION_TERMS.maximum||!['cost','duration','energy','attention','progress','processingUnits','startedAt'].every(k=>n(j[k]))||j.progress>j.duration||j.startedAt>now(s)||typeof j.coercive!=='boolean'||typeof j.regional!=='boolean')fail();ids.add(j.id);if([j.sourceBatchId,j.sourceCohortId,j.sourceHouseholdId].filter(Boolean).length>1||sourceFields.slice(0,3).some(k=>j[k]!==null&&typeof j[k]!=='string')||(j.sourceHouseholdId?(!Array.isArray(j.sourceMembers)||j.sourceMembers.length!==j.count||new Set(j.sourceMembers).size!==j.sourceMembers.length||j.sourceMembers.some(x=>!['elder','younger'].includes(x))):j.sourceMembers!==null))fail();if(j.sourceCohortId?!whole(j.sourceCohortOffset):j.sourceCohortOffset!==null)fail();const q=terms(j.kind,j.count,j.processingUnits);if(['cost','duration','energy','attention'].some(k=>j[k]!==q[k])||typeof j.reason!=='string'||j.status==='building'&&j.endedAt!==null||j.progress>now(s)-j.startedAt+1e-7)fail();if(j.kind==='petition'&&j.processed!==0||(j.processed||0)>Math.floor(j.count*j.progress/j.duration+1e-7)||!whole(j.processed||0)||(j.processed||0)>j.count||j.status==='complete'&&(j.progress!==j.duration||j.kind==='unify'&&j.processed!==j.count))fail();if(j.status!=='building'&&!n(j.endedAt,now(s)))fail();}
 for(const d of raw.decisions){shape(d,['id','sourceJobId','siteId','institutionId','count','regional',...sourceFields,'acceptedAt','expiresAt','jobId']);if(ids.has(d.id))fail();ids.add(d.id);const j=raw.jobs.find(j=>j.id===d.sourceJobId);if(!j||j.kind!=='petition'||j.status!=='complete'||j.siteId!==d.siteId||j.count!==d.count||j.regional!==d.regional||sourceFields.some(k=>JSON.stringify(j[k])!==JSON.stringify(d[k]))||!n(d.acceptedAt,now(s))||d.expiresAt!==d.acceptedAt+UNIFICATION_TERMS.consentLifetime||d.jobId&&!raw.jobs.some(j=>j.id===d.jobId&&j.decisionId===d.id&&j.count===d.count&&j.siteId===d.siteId))fail();}
 for(const j of raw.jobs.filter(j=>j.kind==='unify'&&!j.coercive))if(!raw.decisions.some(d=>d.id===j.decisionId&&d.jobId===j.id&&sourceFields.every(k=>JSON.stringify(j[k])===JSON.stringify(d[k]))))fail();
 const tissueJobs=new Set();for(const b of raw.tissues){shape(b,['id','jobId','siteId','count','coercive','regional','embodied','grossInput','processingLoss','lostEmbodied','inheritedCapital','capital','industryLost','assetsDisposition','status','completedAt','lostAt','sustained','unsupportedSeconds','paidUpkeep']);if(ids.has(b.id)||b.lostEmbodied!==(b.status==='lost'?b.embodied:0))fail();ids.add(b.id);const j=raw.jobs.find(j=>j.id===b.jobId);if(!j||j.kind!=='unify'||!['building','complete','cancelled'].includes(j.status)||tissueJobs.has(j.id)||b.siteId!==j.siteId||b.count!==(j.processed||0)||b.coercive!==j.coercive||b.regional!==j.regional||b.embodied!==b.count*UNIFICATION_TERMS.embodiedPerPerson||b.grossInput!==b.count*UNIFICATION_TERMS.grossPerPerson||b.processingLoss!==b.grossInput-b.embodied||b.assetsDisposition!=='retained-by-existing-owners'||!['supported','suspended','lost'].includes(b.status)||!['capital','inheritedCapital','industryLost','sustained','unsupportedSeconds','paidUpkeep','completedAt'].every(k=>n(b[k]))||Math.abs(b.capital-(b.status==='lost'?0:j.cost*b.count/j.count+b.inheritedCapital))>1e-7||!(s.lifeAccount?.receipts||[]).some(e=>e.sourceSystem==='unification'&&e.sourceId===j.id&&e.outcome==='unified-living'&&e.siteId===b.siteId&&e.at===b.completedAt))fail();let cursor=0;for(const e of(s.lifeAccount?.receipts||[]).filter(e=>e.sourceSystem==='unification'&&e.sourceId===j.id&&e.outcome==='unified-living')){cursor+=e.people;if(e.siteId!==b.siteId||e.coercive!==j.coercive||e.at+1e-7<j.startedAt+j.duration*cursor/j.count||e.domainId!==null||e.people>identityBatchSize(j)||e.eventId!==(j.count<=1000?'identity':`identity-${cursor}`))fail();}
 if((s.lifeAccount?.receipts||[]).filter(e=>e.sourceSystem==='unification'&&e.sourceId===j.id&&e.outcome==='unified-living').reduce((n,e)=>n+e.people,0)!==b.count)fail();const inherited=(s.hungerIncorporation?.identityTransitions||[]).filter(r=>r.sourceId===j.id&&r.sourceSystem==='unification').reduce((n,r)=>n+r.capitalMoved,0)+(s.evolutionSociety?.households||[]).flatMap(h=>h.unifications||[]).filter(r=>r.jobId===j.id).reduce((n,r)=>n+r.capitalMoved,0);if(Math.abs(inherited-b.inheritedCapital)>1e-7)fail();if(j.sourceHouseholdId){const h=(s.evolutionSociety?.households||[]).find(h=>h.id===j.sourceHouseholdId),a=h?.unifications?.filter(a=>a.jobId===j.id)||[];if(a.length!==1||JSON.stringify(a[0].members)!==JSON.stringify(j.sourceMembers)||a[0].time!==b.completedAt||a[0].mode!==(j.coercive?'forced':'voluntary'))fail();}if(j.sourceCohortId){const c=(s.settlements?.cohorts||[]).find(c=>c.id===j.sourceCohortId),ds=(c?.unificationDispositions||[]).filter(d=>d.receiptRef.sourceId===j.id&&d.receiptRef.sourceSystem==='unification');if(ds.reduce((n,d)=>n+d.count,0)!==j.processed)fail();let prefix=0;for(const d of c?.unificationDispositions||[]){if(d.receiptRef.sourceId===j.id&&d.receiptRef.sourceSystem==='unification'){if(prefix!==j.sourceCohortOffset)fail();break;}prefix+=d.count;}}if(j.sourceBatchId&&(s.hungerIncorporation?.identityTransitions||[]).filter(r=>r.sourceId===j.id&&r.batchId===j.sourceBatchId).reduce((n,r)=>n+r.people,0)!==j.processed)fail();tissueJobs.add(j.id);if(b.status==='lost'&&!(s.lifeAccount?.receipts||[]).some(e=>e.sourceSystem==='unification'&&e.sourceId===b.id&&e.eventId==='tissue-loss'&&e.people===b.count&&e.at===b.lostAt))fail();}
 for(const j of raw.jobs.filter(j=>j.kind==='unify'&&(j.processed||0)>0))if(!tissueJobs.has(j.id))fail();
 for(const sr of s.hungerIncorporation?.feedSeries||[])for(const o of sr.orderTotals)if(!raw.orders.some(r=>r.id===o.orderId&&r.seriesId===sr.id&&r.siteId===sr.siteId))fail();
 const claimedFeedJobs=new Set();for(const o of raw.orders){shape(o,['id','siteId','count','unassigned','released','processed','jobIds','activeJobId','status','startedAt','endedAt','reason',...(o.seriesId===undefined?[]:['seriesId'])]);if(ids.has(o.id))fail();ids.add(o.id);if(!at(s,o.siteId)||!['processing','paused','complete','cancelled'].includes(o.status)||!['count','unassigned','released','processed'].every(k=>whole(o[k]))||o.count>UNIFICATION_TERMS.orderMaximum||!Array.isArray(o.jobIds)||new Set(o.jobIds).size!==o.jobIds.length)fail();const js=o.jobIds.map(id=>(s.hungerIncorporation?.jobs||[]).find(j=>j.id===id));const sr=o.seriesId?(s.hungerIncorporation?.feedSeries||[]).find(r=>r.id===o.seriesId&&r.siteId===o.siteId):null,st=sr?.orderTotals.find(t=>t.orderId===o.id),sa=o.activeJobId?feedingSeriesResult(s,o.activeJobId):null;if(o.seriesId&&!st)fail();const seriesConsumed=(st?.consumed||0)-(sa?.status==='complete'?sa.count:0),seriesCancelled=(st?.cancelled||0)-(sa?.status==='cancelled'?sa.count:0);if(js.some(j=>!j||j.kind!=='feed'||j.siteId!==o.siteId||claimedFeedJobs.has(j.id))||o.activeJobId&&!o.jobIds.includes(o.activeJobId)&&!(sa&&sa.orderId===o.id)||o.processed-seriesConsumed!==js.filter(j=>j.id!==o.activeJobId&&j.status==='complete').reduce((n,j)=>n+j.count,0)||o.released-seriesCancelled<js.filter(j=>j.id!==o.activeJobId&&j.status==='cancelled').reduce((n,j)=>n+j.count,0)||o.count!==o.unassigned+o.released+o.processed+(o.activeJobId?(js.find(j=>j.id===o.activeJobId)?.count||sa?.count||0):0))fail();for(const j of js)claimedFeedJobs.add(j.id);if(['complete','cancelled'].includes(o.status)&&(o.unassigned||o.activeJobId))fail();}
 for(const j of s.hungerSwarm?.jobs||[])if(j.kind==='evolve'&&j.traitId==='unified-memory'&&!(s.lifeAccount?.receipts||[]).some(e=>e.sourceSystem==='unification'&&e.siteId===j.siteId&&e.outcome==='unified-living'&&e.at<=j.startedAt))fail();
 if(new Set(raw.boundaries.map(b=>b.siteId)).size!==raw.boundaries.length)fail();
 for(const b of raw.boundaries){shape(b,['siteId','mode','at','independentAtSettlement','unifiedAtSettlement']);if(!at(s,b.siteId)||!['bounded','enclave','whole'].includes(b.mode)||!n(b.at,now(s))||!whole(b.independentAtSettlement)||!whole(b.unifiedAtSettlement))fail();}
 return structuredClone(raw);
}
