import {workProgressUnits} from './work-progress-units.js';
import {waitableProjects,selectedWaitBlocker} from './project-wait.js';
import {distributedBodyPreflight} from './distributed-body.js';
import {mindContinuityCoordinates,mindContinuitySiteProjection} from './mind-continuity.js';
import {currentVesselId,vesselById} from './fleet-state.js';
const rows=x=>Array.isArray(x)?x:[];
const unavailable='Restore contact with the actual supporting body before inspecting or commanding this work.';
const cancelActions={project:'cancel',mobility:'mobility-cancel',descendant:'descendant-cancel',settlement:'settlement-cancel',regional:'regional-mobility-cancel',strategic:'strategic-cancel',government:'dominion-cancel',fleet:'fleet-cancel-build','daughter-plan':'daughter-plan-cancel','conflict-work':'life-conflict-cancel','distributed-body':'body-work-cancel','regional-development':'regional-development-cancel','life-body':'life-body-cancel','life-world':'life-world-cancel','evolution-body':'life-evolve-body-cancel','evolution-region':'life-evolve-region-cancel','campaign-frontier':'life-frontier-cancel','experience-world':'life-explore-cancel'};
/** Read-only received surfaces. No command simulation, alternate forecast or
 * historical report creation occurs while rendering. Native actions recheck. */
export function receivedHorizons(s,v,api={},observations=null){
 const site=id=>s.sites.find(t=>t.id===id),own=id=>{const t=site(id);return !!t?.owned&&!api.authorityReason?.(s,t)&&mindContinuityCoordinates(s,t);};
 const observedCache=new Map(observations||[]);
 const observed=id=>{if(!observedCache.has(id))observedCache.set(id,!!site(id)&&mindContinuitySiteProjection(s,id,api)?.information.current===true);return observedCache.get(id);};
 const daughterSite=id=>rows(s.campaign?.daughters).some(d=>rows(d.holdings).includes(id));
 const currentSite=id=>site(id)?.owned&&!daughterSite(id)?own(id):observed(id);
 const vesselCurrent=id=>{const t=vesselById(s,id);return !!t&&t.ownerId==='player'&&t.controllerId==='player'&&[t.body.location,t.body.voyage?.from].filter(Boolean).every(id=>mindContinuityCoordinates(s,id));};
 const refs=r=>[r.siteId,r.sourceId,r.targetId,r.fundingSiteId,r.fromId,r.toId,...rows(r.siteIds),...rows(r.contributions).flatMap(c=>[c.sourceId,...rows(c.path)])].filter(id=>site(id));
 const current=r=>refs(r).length>0&&refs(r).every(currentSite)&&(!r.vesselId||vesselCurrent(r.vesselId));
 const known=r=>{const body=rows(s.mindContinuity?.bodies).find(b=>refs(r).includes(b.siteId)&&!mindContinuityCoordinates(s,b.siteId));return !body||!Number.isFinite(r.startedAt)||r.startedAt<=body.separatedAt;};
 const primary=currentVesselId(s),primaryCurrent=vesselCurrent(primary),selectedOwn=own(s.selectedSite);
 const vessels=rows(v.fleet?.vessels).filter(t=>vesselCurrent(t.id)),vesselIds=new Set(vessels.map(t=>t.id));
 const fleet=v.fleet?{...v.fleet,vessels,jobs:rows(v.fleet.jobs).filter(j=>current(j)&&j.actorId==='player'),orders:rows(v.fleet.orders).filter(o=>vesselIds.has(o.vesselId)),convoys:rows(v.fleet.convoys).filter(c=>c.vesselIds.every(id=>vesselIds.has(id))),history:rows(v.fleet.history).filter(h=>vesselIds.has(h.vesselId)&&(!h.siteId||observed(h.siteId))),roles:selectedOwn?v.fleet.roles:[],routeQuote:vesselIds.has(v.fleet.selectedVesselId)&&(!v.fleet.routeQuote?.sourceId||currentSite(v.fleet.routeQuote.sourceId))?v.fleet.routeQuote:null}:null;
 const mobility=v.mobility&&selectedOwn?{...v.mobility,cargo:primaryCurrent?v.mobility.cargo:[],hold:primaryCurrent?v.mobility.hold:null,dormantUpkeep:primaryCurrent?v.mobility.dormantUpkeep:null,jobs:v.mobility.jobs.filter(current)}:null;
 const settlements=v.settlements?{...v.settlements,options:primaryCurrent?v.settlements.options.filter(o=>currentSite(o.siteId)):[],cohorts:v.settlements.cohorts.filter(c=>c.location==='ark'?vesselCurrent(c.vesselId||primary):c.location==='site'&&currentSite(c.siteId)),programs:v.settlements.programs.filter(current)}:null;
 // A received ship knows its named adjacent contact route, not the unvisited
 // destination's census, anatomy or private stores. Keep only the native quote.
 const contactRoute=d=>{const ship=vesselById(s,primary),from=site(ship?.body.location),q=d.serviceEntry;return !!ship?.body.built&&rows(from?.neighbors).includes(d.id)&&q?.action==='agreement-request-entry'&&q.payload?.siteId===d.id;};
 const destinations=rows(v.late?.destinations).flatMap(d=>site(d.id)?.discovered?[d]:contactRoute(d)?[{id:d.id,name:d.name,description:'An unvisited destination on this vessel’s adjacent route. Contact does not survey its interior.',hostile:d.hostile,disabledReason:d.disabledReason,serviceEntry:structuredClone(d.serviceEntry)}]:[]);
 const late=v.late&&primaryCurrent?{...v.late,projects:selectedOwn?v.late.projects:[],ark:{...v.late.ark,localBiomass:own(s.late.ark.location)?v.late.ark.localBiomass:null,localReserve:own(s.late.ark.location)?v.late.ark.localReserve:null},destinations,mother:v.presentation?.mother||null,commissioning:selectedOwn?v.late.commissioning:null,finales:v.late.finales.filter(d=>own(d.fundingSiteId))}:null;
 const work=waitableProjects(s).filter(w=>{const r=w.record;return known(r)&&(!r.actorId||r.actorId==='player'||['federation','federation-voyage','agreement','settlement'].includes(w.ref.split(':')[0])||w.ref.startsWith('resident-journey:')&&r.playerPaid>0);}).map(w=>{
  const r=w.record,owner=w.ref.split(':')[0],isCurrent=current(r),id=r.id,action=cancelActions[owner];
  let cancel=action?{action,payload:{id},reason:isCurrent?'':unavailable}:null;
  if(owner==='policy')cancel={action:'life-hunger-policy-cancel',payload:{},reason:isCurrent?'':unavailable};
  if(owner==='hunger'&&r.hungerSystem==='Incorporation')cancel={action:'life-incorporation-cancel',payload:{id},reason:isCurrent?'':unavailable};
  const detail=owner==='mobility'?v.mobility?.jobs.find(j=>j.id===id):owner==='descendant'?v.descendants?.jobs.find(j=>j.id===id):owner==='settlement'?v.settlements?.programs.find(j=>j.id===id):null;
  if(cancel&&isCurrent&&detail?.cancelReason)cancel.reason=detail.cancelReason;
  if(cancel&&isCurrent&&owner==='distributed-body'){const q=distributedBodyPreflight(s,cancel.action,cancel.payload,api);cancel.reason=q?.ok?'':q?.message||'This work cannot currently be cancelled.';}
  if(cancel&&isCurrent&&owner==='hunger'&&r.hungerSystem==='Incorporation'){const q=api.hungerIncorporationActionQuote?.(s,cancel.action,cancel.payload);cancel.reason=q?.ok?'':q?.message||'Review this living commitment in its native panel.';}
  const policyBlocker=isCurrent&&owner==='policy'?selectedWaitBlocker(s,w,v,api):'';
  return {id,ref:w.ref,owner,name:w.name,cost:Number.isFinite(r.cost)?r.cost:null,siteId:w.siteId||r.sourceId||null,progress:isCurrent?w.progress:null,duration:w.duration,...workProgressUnits(s,w,{current:isCurrent}),reason:isCurrent?policyBlocker||w.reason:unavailable,information:{current:isCurrent,status:isCurrent?'current':'paid-commitment',observedAt:isCurrent?s.elapsed:null},wait:{kind:owner,id:w.ref,ref:w.ref,reason:isCurrent?policyBlocker:unavailable},cancel};
 });

 return {fleet,mobility,mobile:mobility,settlements,late,work};
}
