/** Pure SVG material vocabulary. Motifs describe recorded local treatment, not
 * alignment, extra organs, inhabitants, production, or new simulation rules. */
export function localBodyTreatment(state, siteId) {
 const minds=(state.hungerMinds?.people||[]).filter(p=>p.siteId===siteId&&['active','suspended'].includes(p.status));
 const cohorts=(state.hungerIncorporation?.batches||[]).filter(p=>p.siteId===siteId&&p.count>0&&['supported','suspended'].includes(p.status));
 return {compelled:minds.some(p=>p.mode==='compelled')||cohorts.some(p=>p.coercive===true),
 voluntary:minds.some(p=>p.mode==='voluntary')||cohorts.some(p=>p.coercive===false&&!Number.isFinite(p.releasedAt)),
 released:minds.some(p=>p.mode==='released')||cohorts.some(p=>p.coercive===false&&Number.isFinite(p.releasedAt))};
}
export function tissueForm(m) {
 const sheltered=!!(m.voluntary||m.released||m.cooperative?.length);
 const invasive=!!(m.compelled||m.occupation);
 return sheltered&&invasive?'mixed':sheltered?'sheltered':invasive?'invasive':'unclassified';
}
export function tissueDefs(id) {
 return `<linearGradient id="${id}-sinew" x2=".8" y2="1"><stop stop-color="#d6a59a"/><stop offset=".18" stop-color="#9c6269"/><stop offset=".52" stop-color="#502e40"/><stop offset="1" stop-color="#201b2b"/></linearGradient><linearGradient id="${id}-chitin" x2=".6" y2="1"><stop stop-color="#f0dac0"/><stop offset=".28" stop-color="#ac9280"/><stop offset=".65" stop-color="#57404a"/><stop offset="1" stop-color="#211e29"/></linearGradient><radialGradient id="${id}-wet"><stop stop-color="#edbbb0" stop-opacity=".5"/><stop offset="1" stop-color="#9c5364" stop-opacity="0"/></radialGradient>`;
}
const p=(d,fill,extra='')=>`<path d="${d}" fill="${fill}" ${extra}/>`;
const l=(d,c,w,extra='')=>p(d,'none',`stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${extra}`);
/** Bounded authored branching network, without filters, noise or animation. */
export function tissueVeins(id,{x=0,y=0,scale=1}={}) {
 const veins=Array.from({length:11},(_,i)=>{const a=34+i*91,b=23+i%3*16;const d=`M${a} 0Q${a-28} ${b} ${a+4} ${b+36}T${a-11} 161m13-75-29-13-16-27m43 56 32-21 12-29m-47 72-33-5-18 20`;
 return l(d,'#231b29',6)+l(d,'#945766',2)+l(`M${a-2} ${b+14}q-9 16 6 32`,'#d0a099',.8);}).join('');
 return `<g data-key="tissue-veins" transform="translate(${x} ${y}) scale(${scale})" opacity=".64" pointer-events="none">${veins}</g>`;
}
/** Foreground shell framing leaves the central, state-bearing anatomy clear. */
export function interiorShellArt(m,id) {
 const form=tissueForm(m),soft=form==='sheltered',mixed=form==='mixed';
 const ribs=Array.from({length:7},(_,i)=>{const x=44+i*152,h=26+Math.abs(3-i)*19;
 const d=soft||mixed&&i<3?`M${x-25} 0Q${x+13} 66 ${x-2} ${h+96}Q${x+20} ${h+31} ${x+59} ${h+30}Q${x+15} ${h+10} ${x+15} 0Z`:`M${x-24} 0Q${x+23} 34 ${x+2} ${h+88}L${x+30} ${h+58}Q${x+17} ${h+29} ${x+48} ${h+16}Q${x+7} 46 ${x+12} 0Z`;
 return p(d,`url(#${id}-chitin)`,'stroke="#b9958b" stroke-width="1"')+l(`M${x-11} 4Q${x+12} 55 ${x+7} ${h+53}`,'#edc9ab',1.1,'opacity=".7"');}).join('');
 const vault=soft||mixed?`<g data-key="sheltered-vault">${l('M16 347Q36 177 167 90Q267 26 379 51M984 347Q960 177 833 90Q733 26 621 51','#302636',30)}${l('M16 347Q36 177 167 90Q267 26 379 51M984 347Q960 177 833 90Q733 26 621 51','#c5ad97',7)}${l('M39 297Q90 246 117 222M961 297Q910 246 883 222','#bd9f91',10)}</g>`:'';
 const hooks=form==='invasive'||mixed?`<g data-key="invasive-tendons">${l('M4 414Q109 343 94 229M996 414Q894 349 909 237','#422839',23)}${l('M4 414Q109 343 94 229M996 414Q894 349 909 237','#ae737c',5)}${p('M48 382Q108 350 128 312L118 365 83 397Z M950 382Q894 350 875 312L883 365 917 397Z',`url(#${id}-chitin)`)}</g>`:'';
 return `<g data-tissue-form="${form}" pointer-events="none">${tissueVeins(id)}${ribs}${vault}${hooks}<ellipse cx="260" cy="31" rx="164" ry="49" fill="url(#${id}-wet)"/><ellipse cx="801" cy="44" rx="121" ry="62" fill="url(#${id}-wet)"/></g>`;
}
export function territoryTissueArt(m,id) {
 if(!(m.fractions?.alien>0))return '';
 const form=tissueForm(m),soft=form==='sheltered';
 const forms=Array.from({length:6},(_,i)=>{const x=80+i*176,y=300+i%2*44;
 const d=soft||form==='mixed'&&i<3?`M${x-31} ${y}Q${x-43} ${y-66} ${x+8} ${y-89}Q${x+58} ${y-64} ${x+52} ${y}L${x+39} ${y}Q${x+39} ${y-51} ${x+8} ${y-63}Q${x-18} ${y-43} ${x-17} ${y}Z`:`M${x-35} ${y}Q${x+10} ${y-23} ${x+7} ${y-93}Q${x+58} ${y-47} ${x+17} ${y-8}L${x+47} ${y+7}Z`;
 return p(d,`url(#${id}-chitin)`,'stroke="#b38a83" stroke-width="1"')+l(`M${x-24} ${y+6}q39 9 79-3`,'#bb8790',2);}).join('');
 return `<g clip-path="url(#${id}-land)"><g data-key="territory-material" data-tissue-form="${form}" clip-path="url(#${id}-clip-alien)" pointer-events="none">${tissueVeins(id,{y:212})}${forms}</g></g>`;
}
