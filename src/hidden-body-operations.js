/** Local covert work consumes actual carried material; reports are not map unlocks. */
const rows=x=>Array.isArray(x)?x:[],n=x=>Number.isFinite(x)&&x>0?x:0,at=(s,id)=>rows(s.sites).find(t=>t.id===id),now=s=>n(s.elapsed),no=reason=>({ok:false,reason,message:reason});
const human=t=>!!t&&!t.ruined&&!t.owned&&t.owner&&!['player','sibling','mother'].includes(t.owner);
export function hiddenBodyNativeJobQuote(s,b,kind){
 const t=at(s,b.locationSiteId),base={ok:false,kind,targetId:t?.id||'',costKg:0,duration:0,description:'',effect:{}};
 if(!t?.discovered)return {...base,reason:'The actual local place must be known.'};
 const specs={recon:{costKg:2,duration:25,description:'Observe only this named place: visible patrol presence and whether local industry is operating. The report must physically return or cross a supplied connection before it guides distant choices.'},sabotage:{costKg:5,duration:40,description:'Spend carried material and exposed local work disrupting a finite amount of this human site’s industrial capacity. No population, territory or food is awarded.'},access:{costKg:4,duration:30,description:'Maintain one physical entry for a single existing adjacent force. The concealed body must remain alive and supplied here until that group uses it. Other barriers and the group’s own travel costs still apply.'}};
 if(!specs[kind])return {...base,reason:'Choose a supported local task.'};Object.assign(base,specs[kind]);base.costKg*=b.hostCount;
 const reason=!human(t)?'This task requires actual human-held ground, not your own body or another alien mind.':kind==='sabotage'&&!(t.industry>0)?'No surviving local human industrial capacity remains to disrupt.':kind==='access'&&!rows(t.neighbors).some(id=>at(s,id)?.discovered)?'No known adjacent approach exists for a real entry.':'';
 return {...base,ok:!reason,reason};
}
export function finishHiddenBodyNativeJob(s,b,job){
 if(job.targetId!==b.locationSiteId)return no('The host moved away; work cannot affect the former place.');const q=hiddenBodyNativeJobQuote(s,b,job.kind);if(!q.ok)return q;
 const t=at(s,b.locationSiteId),receipt={kind:job.kind,targetId:t.id,at:now(s),expiresAt:now(s)+300,receivedAt:null,consumedAt:null,details:{}};
 if(job.kind==='recon'){
  const patrols=rows(s.forces?.groups).filter(g=>g.actorId===t.owner&&g.location?.kind==='site'&&g.location.siteId===t.id&&g.capital?.length&&g.readiness>0&&g.biomass>0);
  receipt.details={placeName:t.name,patrolBand:patrols.length===0?'No supplied patrol was resolved on the sampled approach':patrols.length<=2?'A small supplied patrol presence was observed':'Repeated supplied patrol activity was observed',industrialActivity:t.industry>0?'Local industrial activity was observed':'No operating industrial activity was resolved',scope:'This named place and sampled approach only; hidden forces, exact inventories and future changes remain unknown.'};
 }else if(job.kind==='sabotage'){
  const before=t.industry,removed=Math.min(before,job.paidKg*.025);if(!(removed>0))return no('No finite capacity remains; spent local work is not refunded.');t.industry-=removed;receipt.details={placeName:t.name,capacityBefore:before,capacityRemoved:removed,capacityAfter:t.industry,unit:'native industrial capacity',peopleLost:0,territoryGranted:false};
 }else receipt.details={placeName:t.name,oneGroup:true,maintainedBy:b.id,scope:'One local entry, not occupation, safe passage through other barriers or an automatic battle victory.'};
 return {ok:true,message:job.kind==='recon'?'A dated local observation is carried by this body; it is not automatically a central report.':job.kind==='sabotage'?'Actual local industrial capacity was disrupted; surviving people and ownership are unchanged.':'One physical entry is prepared while this paid body remains here.',receipt};
}
export function returnedHiddenBodyFinding(s,siteId){
 let found=null;for(const b of rows(s.hiddenBodies?.bodies))for(const r of rows(b.receipts))if(r.kind==='recon'&&r.targetId===siteId&&r.receivedAt!==null&&Number.isFinite(r.receivedAt)&&r.receivedAt<=now(s)&&(!found||r.at>found.observedAt))found={bodyId:b.id,siteId,observedAt:r.at,receivedAt:r.receivedAt,ageSeconds:Math.max(0,now(s)-r.at),stale:now(s)>r.expiresAt,...structuredClone(r.details)};
 for(const r of rows(s.hiddenBodies?.archive?.findings))if(r.kind==='recon'&&r.targetId===siteId&&r.receivedAt!==null&&Number.isFinite(r.receivedAt)&&r.receivedAt<=now(s)&&(!found||r.at>found.observedAt))found={bodyId:r.sourceBodyId||null,siteId,observedAt:r.at,receivedAt:r.receivedAt,ageSeconds:Math.max(0,now(s)-r.at),stale:now(s)>r.expiresAt,...structuredClone(r.details)};
 if(found)found.summary=found.patrolBand+'. '+found.industrialActivity+'.';
 return found;
}
