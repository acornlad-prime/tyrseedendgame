/** Source pinning only. The bounded regional register owns references, never
 * copies of resource/population outcomes or substitute native records. */
const records=s=>s.earthPressureStory?.records||[];
export const earthPressureProofRefs=s=>[...records(s),...(s.earthPressureStory?.arrivals||[])].flatMap(r=>r.proofRefs||[]);
export function earthPressureReceiptIds(s,family){
 const ids=new Set([...records(s),...(s.coexistenceLives?.records||[])].filter(r=>r.receipt?.family===family).map(r=>r.receipt.id));
 if(family==='institution')for(const c of s.coexistenceCities?.cities||[]){if(c.independence?.projectId)ids.add(c.independence.projectId);for(const o of c.obstructions||[])if(o.projectId)ids.add(o.projectId);}
 if(family==='institution'){
  for(const initiative of s.contestedPolitics?.initiatives||[]){
   if(initiative.demonstration?.projectId)ids.add(initiative.demonstration.projectId);
   // The original inspected asset and a later separately funded replacement
   // are distinct proofs. Keep only the owner referenced by this bounded plan.
   const plan=(s.humanAgendas?.plans||[]).find(p=>p.id===initiative.receipts?.alternative&&p.kind==='alternative');
   if(plan?.resultId)ids.add(plan.resultId);
  }
  for(const market of s.contestedFreight?.markets||[])if(market.alternativeId)ids.add(market.alternativeId);
  for(const operation of s.contestedStrategy?.operations||[])if(operation.receiptId)ids.add(operation.receiptId);
  for(const settlement of s.contestedStrategy?.settlements||[])for(const clause of settlement.clauses||[])if(clause.type==='funded-service'&&clause.referenceId)ids.add(clause.referenceId);
 }
 return ids;
}
export const earthPressureMigrationIds=s=>new Set(earthPressureProofRefs(s).filter(e=>e.kind==='migration').map(e=>e.id));
export function earthPressurePlanetIds(s){
 const ids=earthPressureReceiptIds(s,'food'),care=earthPressureProofRefs(s).filter(e=>e.kind==='care');
 for(const h of s.livingPlanet?.history||[])if(h.kind==='care'&&care.some(e=>e.siteId===h.siteId&&e.id===`care:${h.siteId}:${h.at}`))ids.add(h.id);
 return ids;
}
export function earthPressureFleetIds(s){
 const history=s.fleet?.history||[],ids=new Set(earthPressureProofRefs(s).filter(e=>['passage','arrival'].includes(e.kind)&&e.id.startsWith('fleet-event-')).map(e=>e.id));
 for(const id of [...ids]){const h=history.find(h=>h.id===id);if(!h)continue;const departure=history.filter(p=>p.kind==='departed'&&p.vesselId===h.vesselId&&p.targetId===h.targetId&&p.time<h.time).at(-1);if(departure)ids.add(departure.id);}
 for(const row of records(s)){const r=row.receipt;if(r?.family!=='passengers')continue;ids.add(r.id);const departure=history.find(h=>h.id===r.id);if(!departure)continue;
  const following=history.slice(history.indexOf(departure)+1).filter(h=>h.vesselId===departure.vesselId),next=following.find(h=>h.kind==='departed'),scope=following.filter(h=>!next||history.indexOf(h)<history.indexOf(next)),arrival=scope.find(h=>h.kind==='arrived'&&h.targetId===r.destinationId);
  if(next)ids.add(next.id);if(arrival)ids.add(arrival.id);
  const landing=scope.find(h=>{if(!arrival||h.kind!=='landed-passengers'||h.targetId!==r.destinationId||h.time<arrival.time)return false;try{const d=JSON.parse(h.detail);return d.cost===150&&r.manifest.every(c=>d.cohorts.some(x=>x.id===c.id&&x.count===c.count&&x.originId===c.originId&&x.civicId===c.civicId));}catch{return false;}});if(landing)ids.add(landing.id);
 }
 return ids;
}
/** Preserve the ordinary recent window in addition to a bounded pinned set. */
export function trimUnreferencedHistory(rows,recent,pinned,identity=r=>r.id){let excess=rows.reduce((n,r)=>n+Number(!pinned.has(identity(r))),0)-recent;for(let i=0;excess>0&&i<rows.length;){if(pinned.has(identity(rows[i]))){i++;continue;}rows.splice(i,1);excess--;}}
