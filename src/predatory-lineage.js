/** Inherited design is information, never anatomy or human identity. Each later
 * expression pays the native body's own material, development and support. */
export function predatoryLineage(s){
 const m=s.microbialOrigin,p=m?.physiology,receipt=p?.archive?.predatoryProof||p?.jobs?.find(j=>j.status==='completed'&&j.to==='predatory');
 return {learned:!!receipt,source:receipt?{siteId:m.siteId,siteName:s.sites?.find(t=>t.id===m.siteId)?.name||'original microscopic body',stage:'cellular',name:'Early predatory mesh',completedAt:receipt.completedAt,paidKg:receipt.cost,bodyKg:receipt.massKg}:null,
  completedHunts:m?.cellular?.predation?.completedCount||0,capturedKg:m?.cellular?.predation?.capturedKg||0,lostKg:m?.cellular?.predation?.lostKg||0,
  description:receipt?'The early paid gripping-and-sensing design is retained. Grow it again in each local body, or deploy real continental capture tissue; knowledge alone provides no physical benefit.':'Learn gripping-and-sensing tissue through an early paid Predatory mesh refit. Other anatomy and tactics remain available.'};
}
export const predatoryLineageReason=s=>predatoryLineage(s).learned?'':'Retain the early paid Predatory mesh design before expressing this inherited anatomy.';
