const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// summary and render() are trusted renderer HTML. Without an expansion set,
// preserve eager output for non-interactive consumers. In the app, closed bodies
// are not constructed, parsed or patched. The stable summary remains navigable.
export function lazyDetails(key,summary,render,{expanded=null,className=''}={}){
 const open=!!expanded?.has(key);
 return `<details${className?` class="${escape(className)}"`:''} data-key="${escape(key)}"${expanded?` data-lazy-disclosure="${escape(key)}"`:''}${open?' open':''}><summary>${summary}</summary>${!expanded||open?(render()||'<p class="empty-state">No current controls or records are available in this section.</p>'):''}</details>`;
}
