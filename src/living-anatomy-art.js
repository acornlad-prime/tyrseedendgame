/** Read-only schematic of installed anatomy. Position and scale are illustrative,
 * not simulated burial depth, surface placement, or an exposure measurement. */
const escape = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function anatomyKind(id) {
  if (['core','heart','stellar_heart'].includes(id)) return 'heart';
  if (['feeder','reef','extractor','refinery'].includes(id)) return 'feeding';
  if (['collector','solar'].includes(id)) return 'collecting';
  if (['senses','cortex','deepcortex'].includes(id)) return 'sensing';
  if (['shell','bulwark'].includes(id)) return 'armor';
  if (/nursery|ark/.test(id)) return 'brood';
  if (/conduit|relay|worldroot|gate/.test(id)) return 'connection';
  return 'specialized';
}
export function installedAnatomy(m) {
  return [...(m.core ? [{id:'core',name:'Living core',count:1}] : []), ...(m.organs || [])].filter(o=>Number.isFinite(o.count)&&o.count>0).map(o=>({...o,name:o.name||o.id.replaceAll('_',' '),kind:anatomyKind(o.id)}));
}
function glyph(kind,fan) {
  const p = d => `<path d="${d}"/>`;
  if(kind==='heart') return '<ellipse rx="15" ry="12" fill="#ae718e"/><ellipse rx="7" ry="8" fill="#dfadac"/>'+p('M-16 0h-8m40 0h8M0-12v-8M0 12v7');
  if(kind==='feeding') return p('M0-13C-9-6 10 0 0 9M0 2q-9-9-22-6M-9-4l-6-8M0 7q11-12 24-7M12 1l5-10M0 9l-14 12M0 9l11 13M-14 21l-7-1');
  if(kind==='collecting') return fan ? p('M0 17L-31-8Q-22-25 0-17Q22-25 31-8Z M0 17L-21-15M0 17V-17M0 17L21-15') : p('M0 18V-3M0 3Q-25 5-20-14Q-3-17 0 3Q3-17 20-14Q25 5 0 3M0-2Q-9-18 0-23Q9-18 0-2');
  if(kind==='sensing') return '<ellipse rx="17" ry="9" fill="#685e8e"/><circle r="5" fill="#d6d6bc"/>'+p('M-17 0l-9-5M17 0l9-5M-9-8l-6-10M9-8l6-10M0 9v10');
  if(kind==='armor') return p('M-25 10Q-23-17 0-20Q23-17 25 10Z M-16 10Q-15-9 0-13Q15-9 16 10M-5-19v7M8-18l-3 7');
  if(kind==='brood') return '<ellipse cx="-12" cy="0" rx="9" ry="14"/><ellipse cx="9" cy="-6" rx="10" ry="15"/><ellipse cx="7" cy="14" rx="7" ry="9"/>';
  if(kind==='connection') return p('M-27-10Q0 13 27-10L27 1Q0 24-27 1ZM-13-4v10M0 0v10M13-4v10');
  return p('M-18 9L-13-13 4-20 20-6 17 14-4 19Z M-13-13L17 14M4-20L-4 19');
}
export function installedAnatomySvg(m,id,e=escape) {
  const rows=installedAnatomy(m); if(!rows.length) return '';
  const shown=rows.slice(0,8), fan=!!m.openedFan;
  return `<g data-key="installed-anatomy" role="group" aria-label="Installed anatomy, conceptual underground cutaway"><rect x="16" y="402" width="968" height="134" rx="12" fill="#171d28" fill-opacity=".94" stroke="#a98a90"/><path d="M24 426H976" stroke="#c1aa8d" stroke-dasharray="5 5"/><text x="30" y="418" fill="#e1d4bc" font-size="12">Underground cutaway · conceptual layout, not measured depth</text>${shown.map((o,i)=>{
    const x=135+(i%4)*242,y=450+Math.floor(i/4)*51, copies=Math.min(3,Math.floor(o.count));
    const label=`${o.name} ×${o.count}${o.kind==='collecting'&&fan?' · opened fan':''}`;
    return `<g data-key="anatomy-${e(o.id)}" data-organ-kind="${o.kind}" data-installed-count="${o.count}" tabindex="0" role="img" aria-label="${e(label)}" transform="translate(${x} ${y})"><title>${e(label)}. ${o.count>3?'Three symbols represent this larger installed group.':'One symbol per installed organ.'}</title>${Array.from({length:copies},(_,j)=>`<g transform="translate(${(j-(copies-1)/2)*28} 0) scale(.58)" fill="${o.kind==='collecting'?'#9da67b':o.kind==='armor'?'#9c929c':'#8e647f'}" stroke="#e0b5ba" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${glyph(o.kind,fan)}</g>`).join('')}<text y="25" text-anchor="middle" fill="#eee0ce" font-size="12">${e(o.name)} ×${o.count}</text></g>`;
  }).join('')}${rows.length>8?`<text x="976" y="530" text-anchor="end" fill="#eee0ce" font-size="12">+${rows.length-8} types in legend</text>`:''}</g>`;
}
