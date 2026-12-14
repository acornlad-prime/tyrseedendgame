import {planetaryRouteWindowEffect} from './planetary-route-windows.js';
/** Physical passages and fixed frontage effects. All material is owned by metabolism. */
import {planetaryTheaterDefinition as definition} from './planetary-theater-content.js';
const n=x=>Number.isFinite(x)?Math.max(0,x):0,rows=x=>Array.isArray(x)?x:[];
export const BIOLOGICAL_PASSAGES=Object.freeze({
 surface:{id:'surface',name:'Exposed surface artery',expressionId:null,distanceFactor:1,workFactor:1,travelFactor:1,capacityFactor:1,concealedSeconds:0},
 burrow:{id:'burrow',name:'Burrowed living passage',expressionId:'buried-nodes',distanceFactor:1.15,workFactor:1.5,travelFactor:.8,capacityFactor:.65,concealedSeconds:90},
 submerged:{id:'submerged',name:'Submerged living passage',expressionId:'marine-circulation',distanceFactor:1.1,workFactor:1.3,travelFactor:.85,capacityFactor:.8,concealedSeconds:75},
 permeable:{id:'permeable',name:'Permeable infiltration mesh',expressionId:'buried-nodes',distanceFactor:1.05,workFactor:1.2,travelFactor:.65,capacityFactor:.2,concealedSeconds:120},
});
/** Deliberately authored approaches, not an inferred all-world tunnel grid. */
export const BIOLOGICAL_PASSAGE_EDGES=Object.freeze([
 {fromId:'sa_southern',toId:'sa_amazon',passages:['burrow','permeable'],name:'Southern forest watershed'},
 {fromId:'as_south',toId:'as_west',passages:['burrow','permeable'],name:'West Asian underground approach'},
 {fromId:'as_south',toId:'ocn_indian',passages:['submerged'],name:'Indian shelf undercurrent'},
 {fromId:'sa_southern',toId:'ocn_s_atlantic',passages:['submerged'],name:'Southern Atlantic shelf'},
 {fromId:'an_refuges',toId:'ocn_southern',passages:['submerged'],name:'Antarctic sub-ice passage'},
 {fromId:'af_north',toId:'eu_atlantic',passages:['submerged'],name:'Mediterranean submerged crossing'},
 {fromId:'as_southeast',toId:'oc_australia',passages:['submerged','permeable'],name:'Monsoon island pores'},
]);
export function biologicalPassageDefinition(s,fromId,toId,passageId='surface'){
 const d=BIOLOGICAL_PASSAGES[passageId],a=definition(fromId),b=definition(toId);if(!d||!a||!b||!a.neighborIds.includes(toId))return null;
 if(passageId!=='surface'&&!BIOLOGICAL_PASSAGE_EDGES.some(e=>[e.fromId,e.toId].includes(fromId)&&[e.fromId,e.toId].includes(toId)&&e.passages.includes(passageId)))return null;
 return d;
}
export function biologicalPassageCargoAllowed(link,{kind='reserve',roles=null,purpose='freight'}={}){
 if((link?.passageId||'surface')!=='permeable')return true;
 // A porous infiltration mesh cannot be redescribed as a heavy freight artery.
 return ['recon','sample'].includes(purpose)||kind==='tissue'&&roles&&Object.entries(roles).every(([k,v])=>k==='infiltration'||!(v>0));
}
export function biologicalPassageExposure(s,link){
 const d=BIOLOGICAL_PASSAGES[link?.passageId||'surface'];if(!d)return {exposed:true,reason:'Unknown passage has no concealment.'};
 const patrol=rows(s.planetaryWar?.formations).some(f=>[link.fromId,link.toId].includes(f.theaterId)&&f.status==='active'&&f.personnel>0&&f.equipmentUnits>0&&f.supplyUnits>0&&f.fuelUnits>0);
 const traffic=rows(s.planetaryMetabolism?.shipments).some(sh=>sh.linkId===link.id&&sh.status==='travelling'&&sh.loadedKg>0)||rows(s.planetaryWar?.assaults).some(o=>o.route?.linkId===link.id&&['deploying','returning'].includes(o.status))||rows(s.planetaryWar?.knowledge?.records).some(r=>r.route?.linkId===link.id&&['outbound','returning'].includes(r.status));
 const exposed=!d.concealedSeconds||patrol||traffic||n(s.elapsed)-n(link.createdAt)>=d.concealedSeconds;
 return {exposed,entranceObserved:rows(s.planetaryWar?.observations).some(o=>o.kind==='artery'&&o.linkId===link.id),interior:'unknown',reason:exposed?'Construction traces, entrance traffic or an actual supplied patrol can expose this entrance; the interior is not remotely mapped.':'Small concealed construction has not yet exposed its entrance; local evidence accumulates and actual patrols can find it.'};
}
export function biologicalRouteAvailability(s,route,api={},cargo={}){
 if(!route?.linkId)return {ok:true,travelFactor:planetaryRouteWindowEffect(s,cargo.fromId,cargo.toId).travelFactor};
 const link=rows(s.planetaryMetabolism?.links).find(l=>l.id===route.linkId);
 if(!link||!link.enabled||!(link.capitalKg>0)||(link.passageId||'surface')!==route.passageId||!biologicalPassageCargoAllowed(link,cargo))return {ok:false,travelFactor:0,reason:'The selected physical passage is closed or cannot carry this anatomy. Wait for repair; no alternate route is silently chosen.'};
 const source=s.planetaryMetabolism?.nodes?.[link.fromId],target=s.planetaryMetabolism?.nodes?.[link.toId];
 if(!(source?.fuelKg>0)||!(target?.fuelKg>0)||!(source.roles?.freight>0)||!(source.roles?.synapse>0)||!(target.roles?.freight>0)||!(target.roles?.synapse>0))return {ok:false,travelFactor:0,reason:'The selected passage has lost an actually supplied signaling/transport endpoint.'};
 const actual=api.biologicalOperationalArteries?.find(l=>l.id===link.id);if(actual&&!actual.operational)return {ok:false,travelFactor:0,reason:actual.reason||'The selected passage lacks supplied physical transport capacity.'};
 const native=actual?null:api.planetaryMetabolismPassageAccess?.(s,link.id,api),access=actual?.arteryAccess||native||api.planetaryWarArteryAccess?.(s,link)||{ok:true,travelFactor:1};
 const routeSpeed=BIOLOGICAL_PASSAGES[route.passageId||'surface']?.travelFactor||1,environment=planetaryRouteWindowEffect(s,link.fromId,link.toId,link.passageId||'surface'),travelFactor=((actual||native)?n(access.travelFactor)/routeSpeed:n(access.travelFactor))*(access.windowApplied?1:environment.travelFactor);
 return {ok:access.ok!==false&&n(access.travelFactor)>0,travelFactor,reason:access.reason||'The selected physical passage is supplied.'};
}
export const FIXED_BATTLE_ANATOMY=Object.freeze({
 fold:{name:'Living protective fold',description:'Fixed living tissue takes actual incoming losses before the selected feeding front or artery. Destroyed coverage is gone, not a reusable armor multiplier.'},
 adhesive:{name:'Anchored adhesive frontage',description:'Pins one actually observed departure through this exact neighboring frontage while supplied; the formation can destroy the invested tissue.'},
 contractile:{name:'Contractile undermining frontage',description:'Fixed local contraction opens a bounded phased-breach approach using paid work and expendable contact tissue, not increased damage everywhere.'},
});
export function fixedBattleFrontages(s,theaterId,kind,targetKind=null,targetId=null){return rows(s.planetaryMetabolism?.nodes?.[theaterId]?.fixedAnatomy).filter(a=>a.kind===kind&&a.capitalKg>0&&(!targetKind||a.targetKind===targetKind)&&(!targetId||a.targetId===targetId));}
export function biologicalPassageView(s,fromId,api={}){return rows(s.planetaryMetabolism?.links).filter(l=>[l.fromId,l.toId].includes(fromId)).map(l=>{const access=biologicalRouteAvailability(s,{linkId:l.id,passageId:l.passageId||'surface'},api,{purpose:'recon'});return {id:l.id,fromId:l.fromId,toId:l.toId,passageId:l.passageId||'surface',name:BIOLOGICAL_PASSAGES[l.passageId||'surface']?.name,capitalKg:l.capitalKg,distanceKm:l.distanceKm,enabled:l.enabled,exposure:biologicalPassageExposure(s,l),available:access.ok,reason:access.reason};});}
/** Historical geometric quote remains verifiable after a passage is damaged. */
export function biologicalPhysicalRoute(s,fromId,toId,linkId,cargo={},api={},historical=false){
 const link=rows(s.planetaryMetabolism?.links).find(l=>l.id===linkId),d=link&&biologicalPassageDefinition(s,fromId,toId,link.passageId||'surface');
 if(!link||!d||fromId===toId||![link.fromId,link.toId].includes(fromId)||![link.fromId,link.toId].includes(toId)||!biologicalPassageCargoAllowed(link,cargo))return {ok:false,reason:'Select a real eligible physical passage joining these exact endpoints.'};
 const distanceKm=link.distanceKm,travelSeconds=distanceKm/12/d.travelFactor,marine=definition(fromId)?.domainId==='ocean'||definition(toId)?.domainId==='ocean'||d.id==='submerged',route={distanceKm,travelSeconds,marine,movementFuelPerKg:distanceKm*.000002+travelSeconds*.00003,linkId:link.id,passageId:link.passageId||'surface'};
 if(!historical){const access=biologicalRouteAvailability(s,route,api,cargo);if(!access.ok)return {ok:false,reason:access.reason};}
 return {ok:true,...route};
}

export function biologicalPassageOptions(s,fromId){const b=s.planetaryMetabolism?.nodes?.[fromId];if(!b)return [];return (definition(fromId)?.neighborIds||[]).flatMap(toId=>Object.values(BIOLOGICAL_PASSAGES).map(d=>{const eligible=biologicalPassageDefinition(s,fromId,toId,d.id);if(!eligible)return null;const expressed=!d.expressionId||rows(b.expressions).some(e=>e.id===d.expressionId);return {toId,passageId:d.id,name:d.name,expressionId:d.expressionId,available:expressed,reason:expressed?'Actual material, freight, synaptic work and local fuel are still required.':'Express the existing '+d.expressionId+' anatomy at this source first.'};}).filter(Boolean));}
