// Patch in place; logical keys prevent a new status row from replacing a live
// form or selector farther down the same parent.
const identity=node=>{
 if(node?.nodeType!==1)return null;
 const keys=['data-key','id','data-invasion-form-id','data-invasion-field'];
 if(node.hasAttribute('data-invasion-form-id'))keys.push('data-invasion-form','data-invasion-base');
 const parts=keys.map(name=>[name,node.getAttribute(name)]).filter(([,value])=>value!==null);
 if(node.hasAttribute('data-invasion-theater'))parts.push(['data-invasion-theater','']);
 return parts.length?JSON.stringify([node.nodeName,parts]):null;
};
export function patchDOM(oldNode,newNode,protectedRoot=null) {
  if (!oldNode || oldNode.nodeType!==newNode.nodeType || oldNode.nodeName!==newNode.nodeName) {oldNode.replaceWith(newNode);return true;}
  if (oldNode.nodeType===3) {if(oldNode.data!==newNode.data)oldNode.data=newNode.data;return true;}
  if(oldNode.nodeType!==1)return true;
  // Different logical disclosures/cards must not inherit another control’s state.
  if(identity(oldNode)!==identity(newNode)){oldNode.replaceWith(newNode);return true;}
  if(oldNode.getAttribute('data-static-key')!==null && oldNode.getAttribute('data-static-key')===newNode.getAttribute('data-static-key'))return true;
  if(oldNode.isEqualNode?.(newNode))return true;
  // Updating option nodes while a native picker is open can cancel selection.
  // Retry the skipped patch after focus leaves; do not replace this control.
  if(oldNode.nodeName==='SELECT'&&oldNode.ownerDocument?.activeElement===oldNode)return false;
  for(const attr of [...oldNode.attributes])if(!newNode.hasAttribute(attr.name)&&!(oldNode.nodeName==='DETAILS'&&attr.name==='open')&&!(oldNode===protectedRoot&&['inert','aria-hidden'].includes(attr.name)))oldNode.removeAttribute(attr.name);
  for(const attr of [...newNode.attributes])if(!(oldNode.nodeName==='DETAILS'&&attr.name==='open')&&oldNode.getAttribute(attr.name)!==attr.value)oldNode.setAttribute(attr.name,attr.value);
  let complete=true;
  const children=[...newNode.childNodes];
  for(let i=0;i<children.length;i++) {
    const next=children[i],key=identity(next),current=oldNode.childNodes[i];
    if(key&&identity(current)!==key){
      const match=[...oldNode.childNodes].slice(i+1).find(child=>identity(child)===key);
      if(match)oldNode.insertBefore(match,current||null);
      else {oldNode.insertBefore(next,current||null);continue;}
    }else if(current&&identity(current)&&!key){
      // Keep the keyed sibling available for its later position.
      oldNode.insertBefore(next,current);continue;
    }
    if(!oldNode.childNodes[i])oldNode.appendChild(next);
    else if(patchDOM(oldNode.childNodes[i],next,protectedRoot)===false)complete=false;
  }
  while(oldNode.childNodes.length>children.length)oldNode.lastChild.remove();
  return complete;
}
