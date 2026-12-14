/** Worker display transport only. Native getView/quote ownership is unchanged.
 * Full rows and values remain present; equal complete allocation-row arrays may
 * share immutable display references inside ONE frame. Never reuse a frame's
 * rows on the next state or return display data to authoritative simulation.
 */
export function shareDisplayCognitionRows(view){
 const cognition=view?.planetaryInvasion?.cognition;if(!Array.isArray(cognition?.nodes))return view;
 const safeMemo=new WeakMap(),visiting=new WeakSet(),table=new Map();
 const jsonExact=value=>{
  if(value===null||typeof value==='string'||typeof value==='boolean')return true;
  if(typeof value==='number')return Number.isFinite(value)&&!Object.is(value,-0);
  if(!value||typeof value!=='object')return false;
  if(safeMemo.has(value))return safeMemo.get(value);if(visiting.has(value))return false;visiting.add(value);
  const array=Array.isArray(value),keys=Object.keys(value),proto=Object.getPrototypeOf(value);
  let safe=(array?proto===Array.prototype:proto===Object.prototype)&&Object.getOwnPropertySymbols(value).length===0&&Object.getOwnPropertyNames(value).length===keys.length+(array?1:0)&&(!array||keys.length===value.length&&keys.every((k,i)=>k===String(i)));
  if(safe)for(const key of keys){const d=Object.getOwnPropertyDescriptor(value,key);if(!d||!('value'in d)||!jsonExact(d.value)){safe=false;break;}}
  visiting.delete(value);safeMemo.set(value,safe);return safe;
 };
 let changed=false;
 const nodes=cognition.nodes.map(node=>{let nodeChanged=false;const offers=(node.offers||[]).map(offer=>{const projection=offer.quote?.attentionProjection;if(!projection)return offer;let next=null;for(const side of['current','projected']){const snapshot=projection[side],rows=snapshot?.rows;if(!Array.isArray(rows)||!jsonExact(rows))continue;const key=JSON.stringify(rows),existing=table.get(key);if(existing&&existing!==rows){next??={...projection};next[side]={...snapshot,rows:existing};}else if(!existing)table.set(key,rows);}if(!next)return offer;nodeChanged=changed=true;return {...offer,quote:{...offer.quote,attentionProjection:next}};});return nodeChanged?{...node,offers}:node;});
 return changed?{...view,planetaryInvasion:{...view.planetaryInvasion,cognition:{...cognition,nodes}}}:view;
}
