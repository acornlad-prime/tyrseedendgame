// Selecting a goal changes presentation only. Later-act actions keep their
// authoritative disabled reasons; unselected possibilities remain folded.
export function deferredPlanningControl(definition,key,selectedKey,act,known=false){
  if(known||key===selectedKey)return false;
  if((definition.act||1)>act)return true;
  const preparation=key.startsWith('research:')?/^(Discover |Grow |Operate |Maintain |Eligible |Keep a living|Observe |Hear |Meet |Recover |A daughter)/:/^(Discover |Grow |This anatomy)/;
  return preparation.test(definition.disabledReason||'');
}

/** Reveal the actual destination, including known-pattern/fleet disclosures,
 * rather than only changing the planner's selected option. */
export function revealPlanningTarget(root,{key,section}={}){
  const [kind,...parts]=String(key||'').split(':'),id=parts.join(':');
  const cardKey=kind==='build'?`organ-${id}`:kind==='research'?`discovery-${id}`:null;
  const byKey=value=>[...root.querySelectorAll('[data-key]')].find(node=>node.getAttribute('data-key')===value);
  const action=['build','research','creature','megaproject'].includes(kind)?[...root.querySelectorAll('[data-action]')].find(node=>node.getAttribute('data-action')===kind&&node.getAttribute('data-id')===id):null;
  const target=(cardKey&&byKey(cardKey))||action?.closest('article,.organ-card,.creature-card,.project-card,.card')||action||(section&&root.getElementById(section));
  if(!target)return null;
  for(let node=target;node;node=node.parentElement)if(node.tagName==='DETAILS')node.open=true;
  target.scrollIntoView({behavior:'instant',block:'start'});
  if(!target.hasAttribute('tabindex'))target.setAttribute('tabindex','-1');
  target.focus({preventScroll:true});
  return target;
}
