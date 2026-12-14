// Ephemeral UI drafts, never native state or saved orders. Lazy disclosure
// removal must not erase an amount the player explicitly typed.
export function createInvasionDraftStore(limit=256){
 let authority=null,values=new Map(),details=new Map(),mounted=new WeakSet();
 const scope=owner=>{if(authority!==owner){authority=owner;values.clear();details.clear();mounted=new WeakSet();}};
 const put=(map,key,value)=>{map.delete(key);map.set(key,value);while(map.size>limit)map.delete(map.keys().next().value);};
 const key=field=>{const form=field.closest?.('[data-invasion-form-id]');return form&&field.dataset?.invasionField?JSON.stringify([form.dataset.invasionFormId,form.dataset.invasionForm||'',form.dataset.invasionBase||'',field.dataset.invasionField]):null;};
 return {
  remember(field,owner){scope(owner);const id=key(field);if(id)put(values,id,{value:field.value,checked:field.checked});},
  rememberDetail(node,owner){scope(owner);if(node?.isConnected!==false&&node?.dataset?.key&&!node.dataset.lazyDisclosure&&node.closest?.('#planetary-invasion'))put(details,node.dataset.key,!!node.open);},
  restore(root,owner,{targetsOnly=false,refresh=false}={}){
   scope(owner);
   for(const field of root.querySelectorAll('[data-invasion-field]')){
    if(targetsOnly!==(field.dataset.invasionField==='targetTheaterId')||(!refresh&&mounted.has(field)))continue;
    if(refresh&&field.tagName==='SELECT'&&field.ownerDocument?.activeElement===field)continue;
    mounted.add(field);const id=key(field),draft=values.get(id);if(!draft)continue;
    if(field.tagName==='SELECT'&&![...field.options].some(option=>option.value===draft.value&&!option.disabled)){values.delete(id);continue;}
    field.value=draft.value;if(field.type==='checkbox'||field.type==='radio')field.checked=draft.checked;
   }
   if(!targetsOnly)for(const node of root.querySelectorAll('#planetary-invasion details[data-key]'))if(!node.dataset.lazyDisclosure&&details.has(node.dataset.key))node.open=details.get(node.dataset.key);
  }
 };
}
