/** Read-only bridge from known native outcomes to the body/consumption map.
 * No invented land area, person-to-biomass conversion or hidden enemy plan. */
const rows=x=>Array.isArray(x)?x:[],n=x=>Number.isFinite(x)?Math.max(0,x):0;
export function swarmPhysicalView(s,v){
 const known=new Set(rows(v.presentation?.mapSites).filter(t=>t.information?.current===true).map(t=>t.id));
 const territories=new Map(rows(s.hungerSwarm?.territories).map(t=>[t.siteId,t]));
 const nodes=rows(v.livingBodyNetwork?.nodes).filter(t=>known.has(t.siteId)).map(t=>{
  const native=s.sites.find(x=>x.id===t.siteId),land=territories.get(t.siteId),ruins=rows(v.livingConflict?.ruins).filter(r=>r.siteId===t.siteId&&r.ownerId==='player');
  const fronts=rows(v.feedingFronts?.plans).filter(r=>r.siteId===t.siteId&&!['completed','cancelled','lost','discarded'].includes(r.status));
  const captives=rows(v.swarmRaids?.records).filter(r=>r.location?.kind==='site'&&r.location.siteId===t.siteId).reduce((a,r)=>a+n(r.remaining),0);
  const mouths=t.functions?.find(x=>x.id==='digestion')?.operating||0;
  return {...t,remainingSource:n(native?.feedstock),consumedSource:n(land?.consumedStock),convertedSource:n(land?.convertedStock),destroyedSource:n(land?.lostStock),population:n(native?.population),captives,ruins:ruins.length,retainedWreckage:ruins.reduce((a,r)=>a+n(r.remaining),0),fronts:fronts.map(r=>({id:r.id,status:r.status,limiter:r.limiter})),functionalRole:mouths?'A working digestive center':t.functions?.find(x=>x.id==='circulation')?.operating?'A circulation junction':'Installed body',processingInterrupted:t.organs.some(o=>['feeder','furnace','refinery'].includes(o.id)&&o.operating<o.installed)};
 });
 const visibleIds=new Set(nodes.map(n=>n.id)),links=rows(v.livingBodyNetwork?.dependencies).filter(e=>e.sourceId!==e.targetId&&visibleIds.has(e.sourceId)&&visibleIds.has(e.targetId));
 const installed=nodes.reduce((a,t)=>a+t.organs.reduce((b,o)=>b+n(o.installed),0),0),centers=nodes.filter(t=>t.functions?.find(g=>g.id==='digestion')?.operating>0).length;
 const networkForm=nodes.length<=1?'One concentrated nest':centers>=3&&links.length>=2?'Several connected organ systems':'A distributed regional body';
 return {visible:nodes.length>0,nodes,links,networkForm,installed,centers,description:'Connections show actual allocated circulation between known bodies. Diagram positions are schematic, not geographic coverage. Territorial control, installed anatomy and consumed source remain separate measures.'};
}
export function swarmPhysicalRegions(regions,physical){const byId=new Map(rows(physical?.nodes).map(t=>[t.siteId,t]));return rows(regions).map(r=>{const t=byId.get(r.siteId);return {...r,feedingAccount:t?{consumedKg:t.consumedSource,convertedKg:t.convertedSource,destroyedKg:t.destroyedSource,remainingKg:t.remainingSource,processingInterrupted:t.processingInterrupted}:null};});}
