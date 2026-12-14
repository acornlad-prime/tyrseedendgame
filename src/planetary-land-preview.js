const rows=x=>Array.isArray(x)?x:[],n=x=>Number.isFinite(x)?Math.max(0,x):0;
const area=x=>Number.isFinite(x)&&x>=0?x:null;

/** Quote-only disclosure. Native access and retained source receipts remain the
 * owners; these calculations neither admit an order nor consume any source. */
export function frontierSourceAccessPreview(access,body,goal){
 if(goal.kind==='position')return null;
 const securedAreaKm2=area(access.securedAreaKm2),consumedAreaKm2=area(access.consumedAreaKm2),convertedAreaKm2=area(access.convertedAreaKm2);
 const completeBasis=[securedAreaKm2,consumedAreaKm2,convertedAreaKm2].every(x=>x!==null);
 // A redirect carries the largest receipt at this exact source, including the
 // archived receipt. Do not count other goals, paid tissue, or a source cap.
 const priorAbsorbedAreaKm2=goal.kind==='watershed'?Math.max(0,...rows(body.fixedAnatomy).filter(a=>a.targetKind==='theater'&&a.targetId===goal.id).map(a=>n(a.source?.areaKm2)),n(body.fixedAnatomyArchive?.sources?.['theater|'+goal.id]?.areaKm2)):null;
 const remainingRequestedAreaKm2=priorAbsorbedAreaKm2===null?null:Math.max(0,goal.amount-priorAbsorbedAreaKm2);
 return {scope:Array.isArray(access.sectorIds)?'connected-sectors':'theater',securedAreaKm2,consumedAreaKm2,convertedAreaKm2,availableAreaKm2:area(access.allowedHarvestAreaKm2),priorAbsorbedAreaKm2,requestedAreaKm2:goal.kind==='watershed'?goal.amount:null,remainingRequestedAreaKm2,
  additionalSecuredAreaKm2:completeBasis&&remainingRequestedAreaKm2!==null?Math.max(0,consumedAreaKm2+convertedAreaKm2+remainingRequestedAreaKm2-securedAreaKm2):null,
  clandestine:access.clandestine===true,terminalResidueKg:area(access.terminalResidueKg)};
}
