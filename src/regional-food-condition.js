/** Read-only custody proof for regional raw meals. Metadata is never new mass. */
export function regionalFoodConditionMass(s,key){
 const split=key.indexOf(':'),family=key.slice(0,split),id=key.slice(split+1);if(split<0)return undefined;
 if(family==='swarm'){const j=s.hungerSwarm?.jobs?.find(j=>j.id===id);return j&&!['complete','cancelled','discarded','lost'].includes(j.status)?Math.max(0,j.stock-j.processed):0;}
 if(family==='mobility'){const j=s.mobility?.jobs?.find(j=>j.id===id&&j.kind==='strip');return j?Math.max(0,j.stock-j.processed):0;}
 if(family==='dominion'){const j=s.dominion?.jobs?.find(j=>j.id===id&&j.kind==='consume');return j?Math.max(0,j.stock-j.processed):0;}
 if(family==='community-gut')return s.communityHuntLedger?.digestion?.find(h=>h.siteId===id)?.gutKg||0;
 if(family==='raid')return (s.swarmRaids?.records?.find(r=>r.id===id)?.remaining||0)*30;
 if(family==='incorporation'){const j=s.hungerIncorporation?.jobs?.find(j=>j.id===id&&j.kind==='feed'&&j.status==='building');return j?j.count*30:0;}
 return undefined;
}
