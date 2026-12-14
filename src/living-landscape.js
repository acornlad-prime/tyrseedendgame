import { installedAnatomySvg } from './living-anatomy-art.js';
import { livingRegionalScene } from './living-regional-scenes.js';
/** Deterministic vector scenery, shared by every live selected-area render.
 * Coverage is a perspective illustration. No clocks, assets or simulation state. */
export function livingLandscape(m, id, e) {
  const regional = livingRegionalScene(m, id, e);
  if (regional !== null) return regional;
  const ice = m.motif === 'antarctic', deep = m.deep, coast = m.motif === 'marine', space = m.motif === 'offworld';
  const land = coast ? 'M0 174Q130 155 270 185T480 188Q620 175 665 213Q684 245 582 260Q509 275 619 307Q708 335 820 400H0Z' : 'M0 185Q180 147 350 180T660 177Q840 143 1000 178V400H0Z';
  const ground = ice ? '#a3b7b8' : deep ? '#203d48' : space ? '#635269' : '#526053';
  const native = ice ? '#597b73' : deep ? '#285b60' : '#3d5d45';
  const sky = deep ? ['#030e1a','#163948'] : space ? ['#141326','#615168'] : ice ? ['#253f53','#a4babd'] : ['#243e50','#c2c4ad'];
  const mountain = ice ? '#718c97' : deep ? '#122e3a' : space ? '#393447' : '#4b6266';
  const gradient = (name,a,b) => `<linearGradient id="${id}-${name}" x2="0%" y2="100%"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  const terrain = ['native','depleted','alien','bare'].map(kind=>`<path data-key="terrain-${kind}" class="living-terrain-${kind}" d="${m.masks?.[kind] || ''}" fill="${({native,depleted:'#4b3e37',alien:`url(#${id}-flesh)`,bare:ground})[kind]}"/>`).join('');
  // Trees and kelp share fixed landscape positions, never a regularly tiled grid.
  const groves = Array.from({length:23},(_,i)=> {
    const x=18+(i*137%920), y=194+(i*43%157), s=.45+(y-180)/175;
    return deep ? `<path d="M${x} ${y}v-19m0 10-8-8m8 4 7-12m-7 11-3-20m3 25 12-7" stroke="#79a29a" stroke-width="2" fill="none"/>` : ice ? `<path d="M${x} ${y}q12-8 27-2t18-3" stroke="#79a58b" stroke-width="3" fill="none"/>` : `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 5v-35" stroke="#807f62" stroke-width="3"/><path d="M-15-12Q-27-24-13-31Q-19-46-4-45Q2-58 13-43Q31-43 25-27Q36-13 15-8Z" fill="#2e4c37"/><path d="M-13-32Q-18-43-4-43Q4-54 13-41Q25-41 22-31" fill="none" stroke="#8a9c72" stroke-width="3"/></g>`;
  }).join('');
  const cracks = Array.from({length:13},(_,i)=>{const x=i*83-30,y=209+(i*47%157);return `M${x} ${y}l37-13 24 9 39-26m-39 26 8 24 27 11m-59-35-12-20`;}).join('');
  const veins = 'M-40 367C120 298 190 369 310 325S510 274 631 323S846 358 1040 277';
  const ridges = Array.from({length:8},(_,i)=>{
    const x=25+i*143,y=328+(i*17%31),tx=x-62+(i*59%131),ty=179+(i*31%72),w=7+i%3*3;
    return `<path d="M${x-w} ${y}C${x+23} ${y-42} ${tx-23} ${ty+35} ${tx} ${ty}C${tx-8} ${ty+43} ${x+43} ${y-35} ${x+w} ${y+3}Z" fill="#986d85"/><path d="M${x} ${y-18}Q${x-42} ${y-51} ${x-61} ${y-84}Q${x-37} ${y-59} ${x+5} ${y-26}Z" fill="#765469"/><path d="M${tx+4} ${ty+43}q32-5 47-35q-9 31-44 40Z" fill="#bc8b9c" opacity=".65"/><ellipse cx="${x}" cy="${y}" rx="${w+9}" ry="${w*.65}" fill="#7e526c"/><ellipse cx="${x-2}" cy="${y-3}" rx="${w*.6}" ry="2" fill="#d0a498" opacity=".65"/>`;
  }).join('');
  const spires = Array.from({length:7},(_,i)=>{const x=70+i*145,y=236+(i*31%111),h=28+i%3*16;return `<path d="M${x-30} ${y}Q${x-4} ${y-7} ${x-8} ${y-h}Q${x-5} ${y-h-21} ${x+2} ${y-h-13}Q${x+2} ${y-9} ${x+29} ${y+3}Q${x} ${y+13} ${x-30} ${y}Z" fill="url(#${id}-flesh)" stroke="#8e6278" stroke-width="1.2"/>`;}).join('');
  const outcrops = Array.from({length:17},(_,i)=>{const x=60+i*61%940,y=209+i*37%168;return `<path d="M${x} ${y}l9-5 12 3 8 4-22 3Z" fill="${ice?'#cbd6d3':'#a8ad96'}" opacity=".15"/>`;}).join('');
  const settlement = m.population>0 || m.industry>0 || m.ruined;
  const buildings = settlement ? Array.from({length: m.motif==='urban'?13:7},(_,i)=> {
    const x=360+(i*31%192),y=204+(i*19%37),w=12+i%3*7,h=((m.motif==='urban'?28:13)+(i*11%36))*(m.ruined?.45:1);
    return `<g data-key="settlement-${i}" class="${m.ruined?'living-ruins':'living-settlement'}"><path d="M${x} ${y}v-${h}l${w} -5v${h}Z" fill="${m.ruined?'#4d4540':'#8c9690'}"/><path d="M${x+w} ${y-h-5}l10 6v${h}l-10-1Z" fill="#4a6062"/>${m.ruined?'':`<path d="M${x} ${y-h}l10-6 ${w} 1-${w} 5Z" fill="#b1b9aa"/>`}${m.ruined?`<path d="M${x} ${y-h}l6 10 5-9 5 14" stroke="#bd9980" fill="none"/>`:`<path class="living-windows" d="M${x+4} ${y-h+8}v4m6-6v4m-6 4v4m6-6v4"/>`}${m.industry>0&&!m.ruined&&i===2?`<path d="M${x+5} ${y-h}v-28h5v28" fill="#768681"/><path class="living-mist" d="M${x+7} ${y-h-29}q-19-17-10-35" fill="none" stroke="#c6cdc2" stroke-width="9" opacity=".25"/>`:''}</g>`;
  }).join('') : '';
  const assets=[...m.structures.map(o=>({...o,type:'structure'})),...m.marine.filter(j=>['active','suspended'].includes(j.status)).map(j=>({...j,type:'marine'}))].slice(0,5);
  const organ=(x,y,h)=>`<ellipse cx="${x}" cy="${y+3}" rx="${h*.85}" ry="${h*.18}" fill="#111b22" opacity=".5"/><path d="M${x-h*.85} ${y}Q${x-h*.15} ${y-8} ${x-h*.3} ${y-h*.65}C${x-h*.58} ${y-h*1.15} ${x+h*.35} ${y-h*1.35} ${x+h*.3} ${y-h*.7}Q${x+h*.08} ${y-10} ${x+h*.8} ${y+3}Q${x+8} ${y+14} ${x-h*.85} ${y}Z" fill="url(#${id}-flesh)" stroke="#aa7b8e" stroke-width="1.2"/><path class="living-vein" d="M${x-h*.6} ${y}Q${x+3} ${y-9} ${x-2} ${y-h*.75}M${x-2} ${y-h*.43}q14 25 31 ${h*.45}"/><ellipse cx="${x}" cy="${y-h*.86}" rx="${h*.16}" ry="${h*.25}" fill="#252333" stroke="#cfaa87" stroke-width="1.5"/>`;
  return `<defs>${gradient('sky',...sky)}${gradient('water',deep?'#0b2639':'#5994a0',deep?'#10202b':'#244d65')}${gradient('flesh','#ac7a91','#382e45')}<linearGradient id="${id}-shade" x2="0%" y2="100%"><stop stop-color="#142331" stop-opacity="0"/><stop offset="1" stop-color="#0d2025" stop-opacity=".22"/></linearGradient><clipPath id="${id}-land"><path d="${land}"/></clipPath>${['native','depleted','alien'].map(k=>`<clipPath id="${id}-clip-${k}"><path d="${m.masks?.[k]||''}"/></clipPath>`).join('')}</defs>
  <rect width="1000" height="400" fill="url(#${id}-sky)"/>
  ${space?'<circle cx="770" cy="78" r="38" fill="#bbb5ad" opacity=".65"/><path d="M20 45h2m104 22h2m220-38h2m210 36h2m330-28h2" stroke="#d7d8d5" stroke-width="2"/>':''}
  <path d="M0 159L66 137 103 143 196 80 244 104 283 98 347 153 427 123 465 137 549 88 602 109 647 101 740 150 821 113 887 141 947 118 1000 132V227H0Z" fill="${mountain}" opacity=".58"/>
  ${ice?'<path d="M104 143l92-63 48 24-38-8-13 17-16-9Z M465 137l84-49 53 21-54-7-24 24-11-11Z" fill="#dce3df" opacity=".7"/>':''}
  <path d="M0 176Q91 135 172 163T330 159Q417 141 473 172T648 162Q767 134 862 165T1000 157V270H0Z" fill="${mountain}"/>
  <rect y="181" width="1000" height="219" fill="url(#${id}-water)"/>
  <path d="M0 192h220m460 8h259m-180 16h190m-120 21h170m-110 27h90M32 219h150" stroke="#9bb5b5" fill="none" opacity=".2"/>
  <g clip-path="url(#${id}-land)"><path d="${land}" fill="${ground}"/><g data-key="terrain">${terrain}</g>
  <path d="M-30 226Q144 185 324 222T643 214 1020 213M-10 290Q123 251 277 289T577 263 1030 282M-30 363Q181 306 380 356T778 328 1040 351" fill="none" stroke="${ice?'#d5dfd9':'#899481'}" stroke-width="2" opacity=".25"/>
  ${outcrops}<g clip-path="url(#${id}-clip-native)">${groves}</g>
  <g clip-path="url(#${id}-clip-depleted)"><path d="${cracks}" fill="none" stroke="#b39273" stroke-width="1.7" opacity=".6"/><path d="M0 330Q160 210 340 303T700 245 1050 300" fill="none" stroke="#231e21" stroke-width="20" opacity=".35"/></g>
  <g clip-path="url(#${id}-clip-alien)" class="living-tissue"><path d="${veins}" fill="none" stroke="#4c354b" stroke-width="13" stroke-linecap="round"/><path class="living-vein living-land-veins" d="${veins}" fill="none" stroke="#ba8c9e" stroke-width="2" stroke-linecap="round"/>${m.fractions?.alien ? ridges+spires : ''}</g>
  <path d="M410 214Q356 251 399 283T452 400" fill="none" stroke="${ice?'#819a9f':'#ada48a'}" stroke-width="8" opacity="${settlement ? .55 : 0}"/><path d="M410 214Q356 251 399 283T452 400" fill="none" stroke="#48595a" stroke-width="4" opacity="${settlement ? .7 : 0}"/></g>
  ${coast?`<path d="M270 185Q392 206 480 188T665 213Q684 245 582 260Q509 275 619 307Q708 335 820 400" fill="none" stroke="#c2c5ac" stroke-width="3" opacity=".6"/>${settlement?'<path d="M542 236l94 20 32-9m-32 9-5 18m-20-22-5 18" fill="none" stroke="#899894" stroke-width="6"/>':''}`:''}
  <g data-key="settlement">${buildings}</g>
  <g data-key="services">${m.services.slice(0,3).map((j,i)=>`<g data-key="service-${e(j.id)}" class="living-service ${j.status==='active'?'living-operating':'living-suspended'}" transform="translate(${323+i*60} ${251+i*12})"><ellipse rx="19" ry="7" fill="#293f43"/><path d="M-15 0v-12q15-15 30 0V0" fill="#698d87" stroke="#b1cec0"/><path class="living-flow" d="M-11-3q11-9 22 0"/><title>${e(j.kind)}: ${e(j.status)}</title></g>`).join('')}</g>
  <g data-key="surface-installations">${assets.map((o,i)=>`<g data-key="asset-${e(o.type)}-${e(o.id)}" transform="translate(${700+i*48} 280)"><title>${e(o.id)}: installed ${e(o.type)}</title><path d="M-16 0v-20l16-12 16 12V0Z" fill="#7b858b" stroke="#c5b7b0"/></g>`).join('')}</g>
  <g data-key="foothold" opacity="${m.foothold?1:0}" style="${m.foothold?'':'display:none'}" class="living-foothold ${m.swarmStatus==='active'?'living-operating':'living-suspended'}">${organ(645,318,70)}</g>
  <g data-key="nursery" opacity="${m.nursery?1:0}" class="living-nursery"><ellipse cx="691" cy="328" rx="12" ry="20"/><ellipse cx="713" cy="337" rx="9" ry="15"/></g>
  <g data-key="growth" opacity="${m.growth?1:0}" class="living-growth"><path d="M80 350Q72 301 100 289Q128 301 120 350Z"/></g>
  <g data-key="daughter" opacity="${m.daughter?1:0}" class="living-daughter">${organ(526,303,34)}</g>
  <g data-key="garrison">${m.groups.slice(0,4).map((g,i)=>`<path data-key="group-${e(g.id)}" class="living-garrison" d="M${735+i*23} 340q-8-19 0-24q10 6 6 24l-4-6Z"><title>${e(g.actorId)} ${e(g.formId)}: ${g.bodies} bodies</title></path>`).join('')}</g>
  <g data-key="occupation" opacity="${m.occupation?1:0}" class="living-occupation"><path d="M563 213v-57h27l-6 9 6 9h-27"/></g>
  <path d="M0 379Q114 344 220 380T475 381 737 381 1000 362V400H0Z" fill="#152b2c" opacity=".65"/>
  <rect width="1000" height="400" fill="url(#${id}-shade)" pointer-events="none"/>${installedAnatomySvg(m,id,e)}`;
}
