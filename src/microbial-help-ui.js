/** Presentation-only pin state. No simulation data, quotes or saved state. */
const sessions=new WeakMap();
function show(root,b,on){if(!b)return;b.setAttribute('aria-expanded',String(on));const p=root.querySelector('#'+b.getAttribute('aria-controls'));if(p)p.hidden=!on;}
export function restoreMicrobialHelp(root){const session=sessions.get(root);if(!session)return;for(const b of root.querySelectorAll('[data-micro-help]'))show(root,b,session.pinned.has(b.dataset.microHelp)||(!session.dismissed.has(b.dataset.microHelp)&&(b===root.ownerDocument.activeElement||b.parentElement?.matches?.(':hover')||b.matches(':hover'))));}
export function installMicrobialHelp(root){
 if(!root||sessions.has(root))return;const session={pinned:new Set(),dismissed:new Set()};sessions.set(root,session);
 const owner=t=>t?.closest?.('[data-micro-help]'),open=b=>{if(!b)return;session.dismissed.delete(b.dataset.microHelp);show(root,b,true);};
 root.addEventListener('pointerover',e=>open(owner(e.target)));
 root.addEventListener('pointerout',e=>{const b=owner(e.target)||e.target?.closest?.('.micro-help')?.querySelector('[data-micro-help]');if(b&&!b.parentElement.contains(e.relatedTarget)&&!session.pinned.has(b.dataset.microHelp)&&!b.parentElement.contains(root.ownerDocument.activeElement))show(root,b,false);});
 root.addEventListener('focusin',e=>open(owner(e.target)));
 root.addEventListener('focusout',e=>{const b=owner(e.target);if(b&&!session.pinned.has(b.dataset.microHelp)&&!b.parentElement.contains(e.relatedTarget))show(root,b,false);});
 root.addEventListener('click',e=>{const b=owner(e.target);if(b){const id=b.dataset.microHelp,pin=!session.pinned.has(id);session.pinned.clear();session.dismissed.clear();if(pin)session.pinned.add(id);else session.dismissed.add(id);restoreMicrobialHelp(root);show(root,b,pin);return;}for(const b of root.querySelectorAll('[data-micro-help]')){session.pinned.delete(b.dataset.microHelp);session.dismissed.add(b.dataset.microHelp);show(root,b,false);}const open=e.target.closest?.('[data-micro-open]');if(open){const d=root.querySelector('[data-key="'+open.dataset.microOpen+'"]');if(!d)return;for(let n=d;n&&n!==root;n=n.parentElement)if(n.tagName==='DETAILS')n.open=true;const target=d.querySelector('summary')||d;target.setAttribute('tabindex','-1');target.focus({preventScroll:true});d.scrollIntoView({block:'nearest'});}});
 root.addEventListener('keydown',e=>{if(e.key!=='Escape')return;session.pinned.clear();for(const b of root.querySelectorAll('[data-micro-help]')){session.dismissed.add(b.dataset.microHelp);show(root,b,false);}});
}
