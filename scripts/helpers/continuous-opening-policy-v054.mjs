/** Current quoted opening choices. No state writes and no hidden population knowledge. */
export function continuousOpeningDecision(state,{microbe,view,local}){
 if(state.ending)return {stop:'The life ended before the requested campaign endpoint.'};
 if(state.event)return {stop:`A real ${state.event.id} encounter needs a deliberate desktop decision.`};
 if(state.lifeStory?.pending)return {action:'life-story-defer',payload:{},why:'Defer an optional story, preserving its unchosen outcome.'};
 if(state.paused)return {action:'pause',payload:{},why:'Resume native time.'};
 const home=state.sites.find(t=>t.id===state.microbialOrigin.siteId),m=microbe,c=m.cellular;
 const choice=(action,payload,why,desktop=false)=>({action,payload,why,desktop});
 if(m.stage!=='emerged'){
  if(m.stage!=='frozen'&&!m.surveyed&&m.allocation!=='sense')return choice('life-microbe-sense',{},'Sense the actual local habitat before committing a body design.');
  if(m.surveyed&&m.allocation==='sense')return choice('life-microbe-allocation',{id:'reserve'},'Store usable food after the paid survey.');
  if(c&&m.stage!=='frozen'){
   const move=c.patches?.find(x=>x.id==='surface');if(c.patch!=='surface'&&move&&!move.reason)return choice('life-microbe-move',{id:'surface'},'Pay to move to the observed flowing food source.');
   const digest=c.encounters?.find(x=>x.id==='digest');if(c.encounter==='available'&&digest&&!digest.reason)return choice('life-microbe-encounter',{id:'digest'},'Consume the actual sensed microscopic prey; no generic food grant.');
  }
  if(m.stage==='habitat'){
   const allocation=c.differentiatedMassKg<.001?'growth':'reserve';if(m.allocation!==allocation)return choice('life-microbe-allocation',{id:allocation},allocation==='growth'?'Invest in actual differentiated tissue required by the next shape.':'Preserve food for the next paid body shape.');
  }
  if(!m.job){const next=m.options?.find(x=>x.id===(m.stage==='cell'?'colony-station':m.options?.[0]?.id));if(next&&!next.reason)return choice('life-microbe-start',{id:next.id},'Commit the available quoted growth stage.');}
  return {wait:true,why:m.job?'Current paid growth is progressing.':'Wait only on the currently reported intake or growth prerequisites.'};
 }
 if(!home.organs.feeder){
  if(m.access!=='rich')return choice('life-microbe-access',{id:'rich'},'Choose the existing rich-source access cost and exposure tradeoff.');
  const feeder=view.organs.find(x=>x.id==='feeder'),pending=state.projects.some(p=>p.defId==='feeder'||p.target==='feeder');
  if(feeder&&!feeder.disabledReason&&!pending)return choice('build',{id:'feeder'},'Pay for the first physical feeding tendril from this body’s reserve.',true);
  return {wait:true,why:pending?'The paid first feeder is developing.':feeder?.disabledReason||'Feeder quote not currently available.'};
 }
 if(!local)return {stop:'The emerged body has no current local-source report.'};
 const node=local.nodes.find(n=>n.id==='meltwater');if(!node)return {stop:'The native meltwater source is unavailable; inspect the new local choice rather than fabricate it.'};
 const quote=kind=>node.actions.find(a=>a.kind===kind&&!a.reason);
 if(!node.known){const q=quote('survey');return q?choice(q.action,{kind:q.kind,id:q.id},'Pay for an actual local-source survey.'):{wait:true,why:'Survey quote unavailable.'};}
 if(!node.connected){const q=quote('connect');return q?choice(q.action,{kind:q.kind,id:q.id},'Grow the real intake connection.'):{wait:true,why:'Local connection is not yet affordable or supplied.'};}
 if(local.metabolism.id!=='mixed'){const q=local.actions.find(a=>a.kind==='metabolism'&&a.id==='mixed'&&!a.reason);return q?choice(q.action,{kind:q.kind,id:q.id},'Pay for the quoted mixed digestive anatomy.'):{wait:true,why:'Mixed metabolism quote unavailable.'};}
 if(local.job)return {wait:true,why:'The local paid anatomy is still changing.'};
 return {milestone:'connected-mixed-body',stop:'Opening complete on this same life; next policy continues regional development, not a replacement checkpoint.'};
}
