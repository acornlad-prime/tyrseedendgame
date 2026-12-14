import {ORGANS} from './content.js';
import {distributedBodyOperatingCount} from './distributed-body.js';
import {hungerSwarmPreparationOffers,hungerSwarmWorkReason} from './hunger-swarm.js';
import {nativeNamedControl} from './planetary-theaters.js';
import {planetaryNamedGarrison} from './planetary-metabolism.js';
import {mindContinuityCoordinates} from './mind-continuity.js';

const rows=x=>Array.isArray(x)?x:[];
const n=x=>Number.isFinite(x)?Math.max(0,x):0;
const cost=x=>Number.isFinite(x)&&x>=0?x:null;
const liveCapture=new Set(['deploying','fighting','custody','returning']);

/** Match the native roundup owner, not one population/displaced tab. Regional
 * remainders are shared across theaters; named sites are never coarse pools. */
export function planetaryExistingCapture(operations,theaterId,payload={}){
 const siteId=payload.strongholdSiteId||payload.siteId||null;
 return rows(operations).find(o=>o.kind==='roundup'&&liveCapture.has(o.status)&&(payload.sourceDomainId?o.sourceDomainId===payload.sourceDomainId:!o.sourceDomainId&&o.targetTheaterId===theaterId&&(o.strongholdSiteId||null)===siteId))||null;
}

/** Current native owners only. No simulated construction, speculative arrival,
 * debits, anatomy grants or identity decisions are performed by this reader. */
export function planetaryNamedPreparation(s,siteId,api={}){
 const t=rows(s.sites).find(t=>t.id===siteId);
 // Discovery is not permission to inspect another owner's private body. Match
 // native command, current contact and the exact arrived supplied access here
 // before reading local stores, installed organs, work or their quotes.
 if(!t?.discovered||!nativeNamedControl(s,t)||!mindContinuityCoordinates(s,t)||api.authorityReason?.(s,t)||api.nativeTargetVisible?.(s,t.id)===false)return null;
 const garrison=planetaryNamedGarrison(s,t.id);
 if(!garrison.arrived||!garrison.supplied)return null;
 const organ=(id,label,alternatives)=>{
  const installed=alternatives.reduce((a,id)=>a+n(t.organs?.[id]),0),awake=alternatives.reduce((a,id)=>a+distributedBodyOperatingCount(s,t,id),0);
  const projects=[...rows(s.projects).filter(p=>p.kind==='build'),...rows(s.livingBodyNetwork?.jobs).filter(p=>p.status==='building')].filter(p=>p.siteId===siteId&&alternatives.includes(p.target));
  const organId=alternatives.find(id=>n(t.organs?.[id])>0)||projects[0]?.target||id,definition=ORGANS.find(o=>o.id===organId);
  const q=!installed&&!projects.length?api.bodyPlanOrganQuote?.(s,organId,siteId):null;
  return {id,label,organId,name:definition?.name||label,installed,awake,status:awake?'installed':installed?'retained':projects.length?'building':'missing',costKg:installed||projects.length?0:cost(q?.cost),duration:definition?.duration??null,reason:installed&&!awake?'Installed tissue is asleep or committed to restructuring. Inspect its existing body controls; do not buy it again.':q?.disabledReason||(!installed&&!projects.length&&!q?'Construction costs are unavailable.':''),jobs:projects.map(p=>({id:p.id,name:p.name,costKg:cost(p.cost),progress:n(p.progress),duration:cost(p.duration),reason:p.blockedReason||p.reason||''}))};
 };
 const offers=hungerSwarmPreparationOffers(s,siteId,api),territory=rows(s.hungerSwarm?.territories).find(r=>r.siteId===siteId),jobs=rows(s.hungerSwarm?.jobs).filter(j=>j.siteId===siteId);
 const swarmStep=(kind,label)=>{
  const offer=offers.find(o=>o.kind===kind),pending=jobs.filter(j=>j.kind===kind&&j.status==='building');
  const installed=kind==='foothold'&&territory?.status!=='lost'&&jobs.some(j=>j.id===territory?.footholdJobId&&j.kind==='foothold'&&j.status==='complete');
  return {id:kind,label,status:pending.length?'building':installed?territory.status==='active'?'installed':'retained':'missing',costKg:pending.length||installed?0:cost(offer?.cost),duration:cost(offer?.duration),reason:installed?territory.reason||'':offer?.disabledReason||(!offer?'The native local offer is unavailable.':''),jobs:pending.map(j=>({id:j.id,costKg:cost(j.cost),progress:n(j.progress),duration:cost(j.duration),reason:hungerSwarmWorkReason(s,j,api)||j.reason||''}))};
 };
 const steps=[organ('feeder','Local feeding tissue',['feeder','reef']),organ('cortex','Local nerve tissue',['cortex','deepcortex','relay']),swarmStep('foothold','Digestive foothold')];
 const action=t.population>0||t.industry>0||jobs.some(j=>j.kind==='assimilate'&&j.status==='building')?swarmStep('assimilate','Optional destruction of the local community'):null;
 const remaining=[...steps,...(action?[action]:[])],unknownCosts=remaining.filter(r=>r.costKg===null).map(r=>r.label),knownCostKg=remaining.reduce((a,r)=>a+n(r.costKg),0);
 const deliveries=rows(s.planetaryMetabolism?.shipments).filter(sh=>sh.kind==='native-body-supply'&&sh.siteId===siteId&&sh.status==='travelling').map(sh=>({id:sh.id,fromId:sh.fromId,amountKg:sh.amountKg,loadedKg:sh.loadedKg,returning:!!sh.returning,reason:sh.reason||''}));
 return {siteId,siteName:t.name,reserveKg:cost(t.biomass),steps,action,knownCostKg,unknownCosts,additionalMaterialKg:cost(t.biomass)===null?null:Math.max(0,knownCostKg-t.biomass),deliveries};
}
