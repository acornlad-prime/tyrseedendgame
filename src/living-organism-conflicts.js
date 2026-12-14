/** Bounded native counterfactuals for authored conflicts, never saved grants.
 * Only the selected currently received body can request these physical previews.
 * At most two additional native forecasts run, and only for an actual commitment. */
export function livingOrganismPhysicalConflicts(s,view,forecast){
 const result={cityMolt:null,colonyHeart:null},id=s.selectedSite;
 const current=view.presentation?.mapSites?.some(t=>t.id===id&&t.information?.current===true);
 const t=s.sites.find(t=>t.id===id),rate=view.siteRates?.[id];
 if(!current||!t?.owned||!rate||!(rate.serviceDemand>0)||typeof forecast!=='function')return result;
 const evaluate=edit=>{const candidate=structuredClone(s);edit(candidate,candidate.sites.find(t=>t.id===id));return forecast(candidate).siteRates?.[id];};
 const molt=s.livingBodyNetwork?.jobs.find(j=>j.siteId===id&&j.status==='building');
 if(molt&&rate.service<.999){
  const without=evaluate(c=>{c.livingBodyNetwork.jobs=c.livingBodyNetwork.jobs.filter(j=>j.id!==molt.id);});
  if(without?.service>rate.service+1e-7)result.cityMolt={siteId:id,jobId:molt.id,organId:molt.fromOrganId,demand:rate.serviceDemand,withSourceService:without.service,currentService:rate.service};
 }
 const disposition=s.organismPaths?.records.find(r=>r.siteId===id&&r.kind==='departure'&&r.endedAt===null&&['pack','dismantle'].includes(r.mode));
 if(disposition){
  const organId=disposition.data.organId,count=t.organs[organId]||0,source=disposition.data.sourceCapital;
  const installed=count>=disposition.data.sourceCount&&t.organCosts[organId]?.includes(source);
  const paidPacking=(disposition.refs||[]).some(ref=>ref.family==='mobility'&&(s.mobility?.jobs||[]).some(j=>j.id===ref.id&&j.siteId===id&&j.organId===organId));
  if(installed){
   const removed=evaluate((c,body)=>{body.organs[organId]--;body.organCosts[organId].splice(body.organCosts[organId].lastIndexOf(source),1);});
   if(removed&&removed.service<rate.service-1e-7)result.colonyHeart={siteId:id,recordId:disposition.id,organId,stage:'planned',demand:rate.serviceDemand,withSourceService:rate.service,withoutSourceService:removed.service};
  }else if(paidPacking&&rate.service<.999){
   const restored=evaluate((c,body)=>{body.organs[organId]++;body.organCosts[organId].push(source);});
   if(restored?.service>rate.service+1e-7)result.colonyHeart={siteId:id,recordId:disposition.id,organId,stage:'packing',demand:rate.serviceDemand,withSourceService:restored.service,withoutSourceService:rate.service};
  }
 }
 return result;
}
