import {earthPressureFleetIds,trimUnreferencedHistory} from './earth-pressure-retention.js';
/** Stable transport identity. late.ark is a compatibility reference, never a second vessel. */
export const VESSEL_ROLES = Object.freeze({
  carrier: Object.freeze({name:'Harvest carrier',cost:1000,duration:180,capacity:10000,passengerCapacity:0,upkeep:.012,passageCost:100,energy:4,requires:['mobility','closed_ecologies','ark_design','void_adaptation']}),
  ark: Object.freeze({name:'Inhabited ark',cost:2200,duration:420,capacity:6000,passengerCapacity:3000000,upkeep:.02,passageCost:180,energy:8,requires:['mobility','closed_ecologies','ark_design','void_adaptation']}),
  brood: Object.freeze({name:'Brood vessel',cost:3000,duration:360,capacity:4000,passengerCapacity:100000,upkeep:.06,passageCost:220,energy:10,requires:['mobility','closed_ecologies','ark_design','void_adaptation','seedcraft']}),
});
export function emptyVesselBody(role='ark') { const d=VESSEL_ROLES[role];return {built:false,capital:0,siteId:null,location:null,biomass:0,passengers:0,capacity:d.capacity,passengerCapacity:d.passengerCapacity,launched:false,voyage:null}; }
export function createFleet(body=emptyVesselBody()){return {version:1,serial:1,selectedVesselId:'vessel-1',vessels:[{id:'vessel-1',ownerId:'player',controllerId:'player',role:'ark',body,createdAt:0,lostAt:null,totals:{loaded:0,unloaded:0,passageSpent:0,delivered:0},lots:[]}],jobs:[],convoys:[],orders:[],history:[],harvestReserves:{},harvestCredits:{}};}
export function fleetVessels(s,actorId=null){return (s.fleet?.vessels||[]).filter(v=>!actorId||v.ownerId===actorId);}
export function vesselById(s,id){return s.fleet?.vessels.find(v=>v.id===id)||null;}
export function currentVessel(s){return s.fleet?.vessels.find(v=>v.body===s.late?.ark)||vesselById(s,s.fleet?.selectedVesselId)||null;}
export function currentVesselId(s){return currentVessel(s)?.id||'vessel-1';}
export function aboard(s,item,vesselId=currentVesselId(s)){return (item?.vesselId||'vessel-1')===vesselId;}
export function vesselBodyFor(s,id){return vesselById(s,id)?.body||(id===undefined||id==='vessel-1'?s.late?.ark:null);}
export function withVessel(s,id,fn){const v=vesselById(s,id);if(!v)return null;const previous=s.late.ark;s.late.ark=v.body;try{return fn(v);}finally{s.late.ark=previous;}}
export function selectVessel(s,id){const v=vesselById(s,id);if(!v||v.controllerId!=='player')return false;s.fleet.selectedVesselId=id;s.late.ark=v.body;return true;}
// Keep actual passenger travel evidence until it can be attached to a landing.
// Completed landing rows remain bounded history; external reports archive them.
function passengerTravelHistoryIds(s){
 const pinned=earthPressureFleetIds(s),history=s.fleet.history;
 // A bounded migration undertaking preserves its actual multi-leg passenger
 // itinerary, not a fabricated route summary. Existing native records still
 // own every departure, transit arrival and final landing.
 const orderIds=new Set((s.migrationCampaign?.waves||[]).map(w=>w.orderId).filter(Boolean));
 const arrivalIds=new Set((s.regionalTransport?.passengerReceipts||[]).filter(r=>orderIds.has(r.orderId)).map(r=>r.id));
 for(const c of (s.settlements?.cohorts||[]).filter(c=>arrivalIds.has(c.regionalArrivalId)&&c.location!=='lost')){
  const vessels=new Set([c.vesselId]);
  let cohortId=c.id;
  for(const h of [...history].reverse())if(h.time>=c.embarkedAt&&(c.location==='ark'||h.time<=c.settledAt)){
   if(h.kind==='transfer'&&h.detail===cohortId&&vessels.has(h.targetId)){vessels.add(h.vesselId);pinned.add(h.id);}
   if(h.kind==='reembarked-passengers'&&vessels.has(h.vesselId)){try{const d=JSON.parse(h.detail);if(d.cohortId===cohortId){const landing=history.find(x=>x.id===d.landingEventId);if(landing){vessels.add(landing.vesselId);pinned.add(landing.id);}pinned.add(h.id);cohortId=d.previousCohortId;}}catch{}}
  }
  for(const h of history)if(vessels.has(h.vesselId)&&h.time>=c.embarkedAt&&(c.location==='ark'||h.time<=c.settledAt)&&['departed','arrived','landed-passengers'].includes(h.kind))pinned.add(h.id);
 }

 for(const v of s.fleet.vessels.filter(v=>v.body.passengers>0))for(const kind of ['departed','arrived']){const row=[...history].reverse().find(h=>h.vesselId===v.id&&h.kind===kind);if(row)pinned.add(row.id);}
 for(const row of history.slice(-300).filter(h=>h.kind==='landed-passengers')){
  if(typeof row.detail!=='string')continue;
  try{const d=JSON.parse(row.detail);for(const id of [d.arrivalEventId,d.departureEventId])if(typeof id==='string')pinned.add(id);}catch{/* Older landing detail was ordinary text. */}
 }
 return pinned;
}
export function fleetRecord(s,kind,vessel,fields={}){if(!s.fleet)return null;const v=typeof vessel==='string'?vesselById(s,vessel):vessel;const row={id:`fleet-event-${++s.fleet.serial}`,kind,vesselId:v?.id||null,actorId:v?.ownerId||fields.actorId||'player',siteId:v?.body.location||fields.siteId||null,targetId:null,amount:0,time:s.elapsed,detail:'',...fields};s.fleet.history.push(row);if(s.fleet.history.length>300)trimUnreferencedHistory(s.fleet.history,300,passengerTravelHistoryIds(s));return row;}
export function vesselRole(s,v=currentVessel(s)){return VESSEL_ROLES[v?.role||'ark'];}
export function vesselGroups(s,id=currentVesselId(s)){return (s.forces?.groups||[]).filter(g=>g.location.kind==='ark'&&aboard(s,g.location,id));}
export function vesselCargo(s,id=currentVesselId(s)){return (s.mobility?.cargo||[]).filter(c=>aboard(s,c,id));}
export function vesselCohorts(s,id=currentVesselId(s)){return (s.settlements?.cohorts||[]).filter(c=>c.location==='ark'&&aboard(s,c,id));}
export function vesselHold(s,id=currentVesselId(s)){const a=vesselBodyFor(s,id),groups=vesselGroups(s,id).reduce((n,g)=>n+g.biomass+g.capital.reduce((a,b)=>a+b,0),0),packed=vesselCargo(s,id).reduce((n,c)=>n+c.capital,0),reserved=(s.mobility?.jobs||[]).filter(j=>j.kind==='pack'&&aboard(s,j,id)).reduce((n,j)=>n+j.capital,0);const used=(a?.biomass||0)+groups+packed+reserved;return {capacity:a?.capacity||6000,biomass:a?.biomass||0,groups,packed,reserved,used,free:Math.max(0,(a?.capacity||6000)-used)};}
export function vesselUpkeep(s,id=currentVesselId(s)){const v=vesselById(s,id),a=v?.body||s.late?.ark;return vesselRole(s,v).upkeep+vesselCargo(s,id).reduce((n,c)=>n+c.capital*.00002,0)+(a?.passengers||0)*.00000002;}
// Scalar biomass is the compatibility interface. Reconcile consumption before
// moving lots, so legacy spending cannot duplicate transported provenance.
export function reconcileLots(v){const missing=v.body.biomass-v.lots.reduce((n,l)=>n+l.amount,0);if(missing>1e-8)v.lots.unshift({sourceId:null,amount:missing,loadedAt:v.createdAt});let excess=v.lots.reduce((n,l)=>n+l.amount,0)-v.body.biomass;for(const l of v.lots){const used=Math.min(l.amount,Math.max(0,excess));if(l.harvestedAmount)l.harvestedAmount=Math.min(l.amount-used,l.harvestedAmount*(1-used/l.amount));l.amount-=used;excess-=used;}v.lots=v.lots.filter(l=>l.amount>1e-8);}
export function loadLots(v,amount,sourceId,time,harvest=[]){reconcileLots(v);let ordinary=amount;for(const l of harvest){const part=Math.min(ordinary,l.amount);if(part>1e-8)v.lots.push({sourceId,amount:part,loadedAt:time,harvestSourceId:l.sourceId,harvestedAmount:part});ordinary-=part;}if(ordinary>1e-8)v.lots.push({sourceId,amount:ordinary,loadedAt:time});}
// Bound both sides of a native split: floating-point proportions must never
// certify more material than the actual transferred or retained lot contains.
export function takeLots(v,amount){reconcileLots(v);const taken=[];let left=amount;for(const l of v.lots){const part=Math.min(left,l.amount);if(part>0){const tagged=l.harvestedAmount?Math.min(part,l.harvestedAmount,l.harvestedAmount*part/l.amount):0;taken.push({...l,amount:part,...(l.harvestedAmount!==undefined?{harvestedAmount:tagged}:{})});if(l.harvestedAmount!==undefined)l.harvestedAmount=Math.min(l.amount-part,l.harvestedAmount-tagged);}l.amount-=part;left-=part;if(left<=1e-8)break;}v.lots=v.lots.filter(l=>l.amount>1e-8);return taken;}
