/** Reserve an actual held cohort instead of the old recovery policy's immediate processing. */
export function continuousHostPreparationDecision(s,v){
 const home=s.sites.find(t=>t.id===s.microbialOrigin.siteId),hunts=v.communityHunting;
 const choice=(action,payload,why,desktop=false)=>({action,payload,why,desktop});
 if(s.ending)return {stop:'The life ended before hidden-body preparation.'};
 if(s.event){if(s.event.id==='community-hunt'){const o=hunts?.opportunities.find(o=>o.caseId===s.event.caseId);return choice('choice',{id:o&&!o.attackReason&&o.count<=3?'capture':'withdraw'},o&&!o.attackReason&&o.count<=3?'Prepared native restraint can capture this actual bounded cohort.':'Decline a group this body cannot currently hold.',!!(o&&!o.attackReason&&o.count<=3));}return {stop:`Resolve the actual ${s.event.id} encounter on desktop before further preparation.`};}
 if(s.lifeStory?.pending)return choice('life-story-defer',{},'Defer optional correspondence without choosing its outcome.');
 if(s.paused)return choice('pause',{},'Resume the same native life.');
 const held=hunts?.cases.find(c=>!c.external&&c.outcome==='captured'&&c.count>=1&&c.count<=3);
 const learned=s.hiveMutations?.learned.some(x=>x.id==='lure');
 if(held&&learned)return {milestone:'actual-held-host-and-learned-pattern',caseId:held.id,stop:'Real held cohort and chemical pattern are ready; next desktop decision is the paid hidden-body quote. Do not process these hosts.'};
 const pending=id=>s.projects.some(p=>p.siteId===home.id&&p.kind==='build'&&p.target===id),build=id=>{const q=v.organs.find(o=>o.id===id);return q&&!q.disabledReason&&!pending(id)?choice('build',{id,siteId:home.id},`Pay for ${q.name} at the actual capture body.`):null;};
 const rate=v.siteRates?.[home.id];if(rate&&rate.supply-rate.demand<2){const q=build('collector');if(q)return q;}
 if((home.organs.feeder||0)<2){const q=build('feeder');if(q)return q;}
 if(!learned&&!s.hiveMutations?.jobs.some(x=>x.id==='lure')){const q=v.hiveMutations?.nodes.find(x=>x.id==='lure')?.quote;if(q&&!q.reason)return choice('hive-mutation',{id:'lure',siteId:q.siteId},'Learn the chemical pattern from an actually available biological source.');}
 const o=hunts?.opportunities.find(o=>o.bodySiteId===home.id&&o.count<=3);
 if(!held&&o&&!o.preparation&&!o.method){const a=['observe','survey','direct','ambush'].map(id=>o.actions.find(a=>a.id===id&&!a.reason)).find(Boolean);if(a)return choice('community-hunt',{id:a.id,caseId:o.caseId},'Prepare this observed physical group, not a fabricated host.');}
 // Chemical-source access comes from real local surveys and paid connection.
 if(!learned&&v.localHabitat&&!v.localHabitat.job){for(const id of ['sediment','brine']){const node=v.localHabitat.nodes.find(n=>n.id===id);if(!node)continue;const action=node.actions.find(a=>a.kind===(!node.known?'survey':'connect')&&!a.reason);if(action&&!node.connected)return choice(action.action,{kind:action.kind,id:action.id},'Access an actual chemical-signaling source for the inherited pattern.');}}
 return {wait:true,why:held?'Preserve the held cohort while the paid pattern/source preparation finishes.':o?.preparation?'Paid restraint is still developing.':'Await a real observed group; no host can be fabricated to finish the scenario.'};
}
