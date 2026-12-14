const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/** Jump links retain every panel; they never hide obligations or mutate the world. */
export function sectionNavigation(sections){
 const visible=sections.filter(s=>typeof s.html==='string'&&s.html.trim());
 const ids=new Set();for(const s of visible){if(!/^[a-z][a-z0-9-]*$/.test(s.id)||ids.has(s.id))throw Error('Navigation requires unique stable section IDs');ids.add(s.id);}
 const links=visible.length>1?`<nav class="section-shortcuts governance-shortcuts" aria-label="Governance sections">${visible.map(s=>`<button class="small-button secondary" data-scroll-target="${s.id}">${escape(s.title)}</button>`).join('')}</nav>`:'';
 return links+visible.map(s=>`<section id="${s.id}" class="governance-section" tabindex="-1" aria-label="${escape(s.title)}">${s.html}</section>`).join('');
}
