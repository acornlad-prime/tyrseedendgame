// UI-only amount selection. The native quote remains the sole authority for
// current source, uncommitted frontage, tissue, fuel, access and other limits.
export function reviewInvasionAmount(draft,quote,maximumField){
 const payload={...draft.payload};
 if(maximumField){
  const supported=maximumField==='maxSourceKg'&&draft.action==='planetary-metabolism-harvest'||maximumField==='areaKm2'&&draft.action==='planetary-assault'&&!payload.strongholdSiteId&&payload.objective!=='pursuit'&&(!payload.operationMode||payload.operationMode==='standard');
  if(!supported)throw Error('This order has no current maximum control.');
  delete payload[maximumField];
 }
 const result=quote(draft.action,payload);
 const review={...draft,payload,quote:result};
 if(!maximumField||result?.ok!==true||result.reason)return review;
 const value=result[maximumField];
 if(!Number.isFinite(value)||!(value>0))return {...review,quote:{...result,ok:false,reason:'No positive current maximum was quoted. Review an exact amount instead.'}};
 // Freeze the quoted amount and automatic sector before confirmation. A later
 // command revalidates this finite budget; it must never expand to a new max.
 review.payload={...payload,[maximumField]:value};
 if(maximumField==='areaKm2'&&result.targetSectorId)review.payload.targetSectorId=result.targetSectorId;
 review.maximumField=maximumField;
 return review;
}
