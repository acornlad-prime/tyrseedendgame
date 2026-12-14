/** A material impression of the projected regional body, never a second census
 * or geographic coverage map. The adjoining area strip is strictly quantitative.
 * Reuses the established biological material vocabulary, without new raster art. */
import {tissueDefs,tissueVeins} from './biological-art.js';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const valid=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0;
const amount=n=>valid(n)?n:0;
const fmt=n=>Number(n).toLocaleString('en-US',{maximumFractionDigits:3});
const current=r=>r?.discovered===true&&r.information?.current!==false&&!['unknown','stale'].includes(r.information?.status);
const path=(d,fill,extra='')=>`<path d="${d}" fill="${fill}" ${extra}/>`;
const line=(d,color,width,extra='')=>path(d,'none',`stroke="${color}" stroke-width="${width}" stroke-linecap="round" ${extra}`);
export function planetaryLandscapeFacts(region,districts=[],cohorts=[]) {
 if(!current(region)||!valid(region.physicalAreaKm2)||!valid(region.areaKm2)||region.areaKm2<=0)return null;
 const area=amount(region.physicalAreaKm2),regionalArea=amount(region.areaKm2);
 const footprintShare=regionalArea?Math.min(1,area/regionalArea):0;
 const present=districts.filter(d=>amount(d.areaKm2??d.physicalAreaKm2)>0);
 const hostileArea=present.filter(d=>['occupation','hostile','coercive','predatory','consumption','dominion'].includes(d.mode)).reduce((n,d)=>n+amount(d.areaKm2??d.physicalAreaKm2),0);
 const forcedPeople=cohorts.filter(c=>c.regionId===region.id&&c.mode==='forced').reduce((n,c)=>n+amount(c.population),0);
 const friendlyArea=present.filter(d=>['service','conversion'].includes(d.mode)).reduce((n,d)=>n+amount(d.areaKm2??d.physicalAreaKm2),0);
 const treatment=area>0&&(hostileArea>0||forcedPeople>0)?friendlyArea>0?'mixed':'coercive':'cooperative';
 const scale=area===0?'untransformed':area<1?'local-organ':area<100?'urban-network':area<10000?'regional-network':'continental-network';
 const focusArea=area>0?Math.min(regionalArea||area,[1,100,10000,1000000,regionalArea].find(a=>valid(a)&&a>=area*4)||regionalArea||area):regionalArea;
 return {unifiedPeople:amount(region.unifiedPopulation),identityDeaths:amount(region.identityDeaths),area,regionalArea,footprintShare,focusArea,detailShare:focusArea?Math.min(1,area/focusArea):0,span:Math.sqrt(area),scale,treatment,hostileArea,forcedPeople,inhabited:amount(region.population)>0,served:amount(region.servedPopulation),roles:[...new Set(present.map(d=>d.role).filter(Boolean))]};
}
function buildings(inhabited) {
 if(!inhabited)return '';
 return `<g data-landscape-anchor="human-settlements">${Array.from({length:46},(_,i)=>{
 const cluster=Math.floor(i/12),x=85+cluster*230+(i%12)*13,y=209+cluster%2*24+(i%3)*4,h=12+(i*7%31),w=8+i%4*2;
 return `<g><rect x="${x}" y="${y-h}" width="${w}" height="${h}" fill="${i%3?'#53666b':'#71817d'}"/>${path(`M${x+w} ${y-h}l6-3v${h}l-6 3Z`,'#263c46')}<path d="M${x+2} ${y-h+6}h${w-4}m-${w-4} 6h${w-4}m-${w-4} 6h${w-4}" stroke="#d8c8a2" stroke-width="1" opacity=".75"/></g>`;
 }).join('')}</g>`;
}
function face(x,y,scale=1) {
 return `<g class="planet-landscape-face" transform="translate(${x} ${y}) scale(${scale})"><path d="M-16 0Q-18-25 0-32Q24-29 22-3Q17 17 1 24Q-14 20-16 0Z" fill="#ad8786" stroke="#d0aaa2"/><ellipse cx="-7" cy="-8" rx="4" ry="3" fill="#271e2c"/><ellipse cx="11" cy="-12" rx="5" ry="2.5" fill="#271e2c"/><path d="M1-7l-3 11 6 2" fill="none" stroke="#503443" stroke-width="2"/><ellipse cy="13" rx="5" ry="8" fill="#2d1e2d"/></g>`;
}
function organism(f,id) {
 if(!f.area)return '';
 const hostile=f.treatment!=='cooperative',regional=['regional-network','continental-network'].includes(f.scale);
 const fill=hostile?`url(#${id}-sinew)`:`url(#${id}-chitin)`;
 // Small, actual local organs are not rendered as coast-spanning infrastructure.
 if(!regional){
 const size=f.scale==='local-organ'?Math.max(2,Math.min(28,Math.sqrt(f.area)*28)):35+Math.log10(Math.max(1,f.area))*15;
 return `<g data-landscape-form="${f.scale}" transform="translate(420 305)"><ellipse rx="${size*1.8}" ry="${size*.3}" fill="#101d22" opacity=".7"/>${path(`M${-size*1.5} 0Q${-size*.7} ${-size*.4} ${-size*.5} ${-size*1.3}Q0 ${-size*2} ${size*.7} ${-size*1.1}Q${size*.8} ${-size*.3} ${size*1.6} 0Q0 ${size*.4} ${-size*1.5} 0Z`,fill,'stroke="#c6aa94" stroke-width="1.4"')}${line(`M${-size} 0Q0 ${-size*.5} 0 ${-size*1.3}M0 ${-size*.7}Q${size*.6} ${-size*.4} ${size} 0`,'#dbc3a8',1.5)}${hostile&&size>20?face(0,-size*.65,.45):''}</g>`;
 }
 const band=Math.max(8,Math.min(65,f.detailShare*200));
 const route='M-30 316C95 293 118 247 230 260S398 333 512 270S664 205 778 245S920 294 1030 198';
 const roots=Array.from({length:f.scale==='continental-network'?11:7},(_,i)=>{
 const x=70+i*(f.scale==='continental-network'?85:135),y=274+(i%3)*14;
 return line(`M${x} ${y}Q${x-30} ${y-40} ${x+15} ${y-76}M${x} ${y}Q${x+40} ${y+15} ${x+65} ${y+49}`,'#43353d',10)+line(`M${x} ${y}Q${x-30} ${y-40} ${x+15} ${y-76}M${x} ${y}Q${x+40} ${y+15} ${x+65} ${y+49}`,hostile?'#a5707a':'#ac9b86',4);
 }).join('');
 const arches=Array.from({length:f.scale==='continental-network'?8:5},(_,i)=>{
 const x=100+i*(f.scale==='continental-network'?113:190),y=270+(i%2)*28,h=55+(i%3)*18;
 const d=hostile?`M${x-25} ${y}Q${x+8} ${y-35} ${x+8} ${y-h}Q${x+62} ${y-h*.5} ${x+42} ${y+8}L${x+28} ${y-2}Q${x+40} ${y-h*.4} ${x+18} ${y-h*.62}Q${x+23} ${y-30} ${x-12} ${y+3}Z`:`M${x-28} ${y}Q${x-21} ${y-h} ${x+16} ${y-h}Q${x+64} ${y-h+7} ${x+57} ${y+9}L${x+43} ${y+6}Q${x+45} ${y-h+24} ${x+16} ${y-h+20}Q${x-7} ${y-h+23} ${x-11} ${y+3}Z`;
 return path(d,fill,'stroke="#bd9c94" stroke-width="1.5"')+line(`M${x-21} ${y-2}Q${x-12} ${y-h+5} ${x+18} ${y-h+9}`,'#edd7b2',1.4,'opacity=".7"');
 }).join('');
 const mouths=hostile?Array.from({length:f.treatment==='mixed'?2:4},(_,i)=>{const [x,y]=[[205,266],[415,302],[625,240],[835,273]][i];return `<g data-landscape-form="coercive-aggregate">${path(`M${x-57} ${y+8}Q${x-62} ${y-16} ${x-32} ${y-22}Q${x-22} ${y-68} ${x+4} ${y-53}Q${x+36} ${y-71} ${x+50} ${y-26}Q${x+75} ${y-6} ${x+47} ${y+17}Q${x+9} ${y+31} ${x-57} ${y+8}Z`,fill,'stroke="#c5969c" stroke-width="1.4"')}${line(`M${x-47} ${y+9}q25-20 45-9m-21-9q-7-16 7-27m24 36q14-10 25 3`,'#d7a4a7',1.3)}<g class="planet-landscape-teeth"><ellipse cx="${x-10}" cy="${y+7}" rx="23" ry="11" fill="#1d1725"/>${Array.from({length:6},(_,j)=>path(`M${x-30+j*7} ${y-1}l3 10 4-9Z`,'#ddc9ac')).join('')}</g>${face(x+15,y-25,.7)}${line(`M${x-36} ${y-12}q-12-9-17-27m15 22-10 1m4-9-9-2`,'#c0a399',3)}</g>`;}).join(''):'';
 const nerves=f.roles.includes('cognition')?`<g data-landscape-form="cognition-node">${path('M568 249Q543 231 558 214Q548 187 573 182Q590 157 609 181Q638 175 644 205Q665 224 640 243Q610 261 568 249Z',fill,'stroke="#c6aa9b" stroke-width="1.5"')}${line('M568 236q-12-14 3-21q-8-13 5-20m17 45q-15-12 2-21q-7-12 4-24m19 42q12-15-1-23q9-13-3-22','#d0b9a4',2)}</g>`:'';
 const swallows=hostile?path('M315 293Q307 244 334 240Q361 248 367 294L349 310Z M746 267Q718 229 744 217Q781 221 792 270Z',fill,'stroke="#c09696" stroke-width="1.4"'):'';
 return `<g data-landscape-form="${f.scale}">${roots}${line(route,'#18242a',band+14)}${line(route,hostile?'#69414e':'#8a796b',band+6)}${line(route,hostile?'#b58389':'#c3b397',band)}${line(route,hostile?'#502d42':'#697e77',Math.max(3,band*.36))}${line(route,hostile?'#d6a1a2':'#e7d2ae',1.4,'opacity=".65"')}<mask id="${id}-arterial-skin"><path d="${route}" fill="none" stroke="white" stroke-width="${band}"/></mask><g mask="url(#${id}-arterial-skin)">${tissueVeins(id,{y:190})}</g>${arches}${nerves}${swallows}${mouths}</g>`;
}
export function planetaryLandscapeSvg(region,districts=[],cohorts=[],prefix='planet-landscape') {
 const f=planetaryLandscapeFacts(region,districts,cohorts);if(!f)return '';
 const id=String(prefix).replace(/[^a-zA-Z0-9_-]/g,'-'),hostile=f.treatment!=='cooperative';
 const habitat=Array.from({length:22},(_,i)=>{const x=i*49,y=287+i%4*12;return path(`M${x} ${y}l8-19 7 19Z M${x+13} ${y+3}l6-13 6 13Z`,'#354e43','opacity=".8"');}).join('');
 const people=f.inhabited?`<g data-landscape-anchor="people-and-road" fill="#d8cbb1"><path d="M745 363Q853 322 1000 337" fill="none" stroke="#6d7a79" stroke-width="18"/><path d="M745 363Q853 322 1000 337" fill="none" stroke="#d7c7a5" stroke-width="1.3" stroke-dasharray="10 9"/>${[835,858,889].map((x,i)=>`<circle cx="${x}" cy="${337-i*2}" r="3"/><path d="M${x} ${340-i*2}v9m0-6-4 4m4-4 4 3m-4 3-3 7m3-7 3 7" stroke="#c3c8b6" stroke-width="2.3"/>`).join('')}<rect x="914" y="330" width="19" height="8" rx="2" fill="#8ba39f"/><circle cx="918" cy="339" r="2"/><circle cx="929" cy="339" r="2"/></g>`:'';
 const unity=f.unifiedPeople>0?`<g data-landscape-anchor="unified-living-network"><title>${fmt(f.unifiedPeople)} former identities in one living network, not autonomous residents</title><path d="M355 302Q425 270 495 304T620 296" fill="none" stroke="#b7dacf" stroke-width="8"/><path d="M420 292l-20-30m95 45 15-39m42 35 19 22" fill="none" stroke="#c8dfbe" stroke-width="3"/><ellipse cx="495" cy="304" rx="17" ry="12" fill="#c3ddc0" stroke="#718f9f" stroke-width="4"/></g>`:'';
 const service=f.inhabited&&f.served>0&&!hostile?`<g data-landscape-anchor="human-service-access">${line('M56 326Q196 300 289 324T513 320','#72b5b6',3)}<path d="M295 328v-34h24v34m-28 0h34M307 294v34" stroke="#b5c9ba" fill="none" stroke-width="2"/><rect x="299" y="300" width="7" height="10" fill="#f0d6a0"/><rect x="309" y="300" width="7" height="10" fill="#f0d6a0"/></g>`:'';
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 410" role="img" aria-label="${esc(region.name)}: ${esc(f.scale.replaceAll('-',' '))}, ${esc(f.treatment)} material impression. Actual footprint ${fmt(f.area)} square kilometres." data-landscape-scale="${f.scale}" data-landscape-treatment="${f.treatment}"><defs>${tissueDefs(id)}<linearGradient id="${id}-sky" x2="0" y2="1"><stop stop-color="#182e3c"/><stop offset="1" stop-color="${hostile?'#8a6e79':'#97a398'}"/></linearGradient><linearGradient id="${id}-water" x2="0" y2="1"><stop stop-color="#365c6c"/><stop offset="1" stop-color="#162d3c"/></linearGradient><linearGradient id="${id}-land" x2="0" y2="1"><stop stop-color="#52645b"/><stop offset="1" stop-color="#203536"/></linearGradient><clipPath id="${id}-frame"><rect width="1000" height="410" rx="12"/></clipPath></defs><g clip-path="url(#${id}-frame)"><rect width="1000" height="410" fill="url(#${id}-sky)"/><circle cx="766" cy="115" r="46" fill="#dbd0b1" opacity=".15"/>${path('M0 170L87 143 155 158 234 103 284 142 350 127 421 172 515 138 609 166 706 122 793 152 883 129 1000 163V260H0Z','#405862')}${path('M0 194Q137 151 258 197T492 187 737 195 1000 184V410H0Z','url(#'+id+'-land)')}${path('M760 211Q822 230 835 272T797 337L1000 410V204Z','url(#'+id+'-water)')}${line('M760 211Q822 230 835 272T797 337','#97a99c',2)}${line('M34 234Q252 246 394 217T733 213','#95a296',2,'opacity=".35"')}${habitat}${buildings(f.inhabited)}${organism(f,id)}${unity}${service}${path('M0 370Q108 330 220 355T467 375 672 361 1000 389V410H0Z','#142d31')}${people}<text x="28" y="37" fill="#e3e5d5" font-size="12" font-family="sans-serif" letter-spacing="2">${esc(f.scale==='local-organ'?'A LOCAL ORGAN':f.scale==='untransformed'?'HUMAN LANDSCAPE':f.scale==='urban-network'?'A NETWORK AMONG STREETS':'LIVING INFRASTRUCTURE AT LANDSCAPE SCALE')}</text><text x="28" y="60" fill="#c2d0ca" font-size="11" font-family="sans-serif">${esc(f.inhabited?'Human buildings, roads and figures provide scale; they are not a city or population count.':'No current civilian population is reported here.')}</text></g></svg>`;
}
export function regionalLandscape(region,districts=[],cohorts=[]) {
 const f=planetaryLandscapeFacts(region,districts,cohorts);if(!f)return '';
 const title=f.unifiedPeople>0?(f.inhabited?'One mind beside separate human lives':'A living network without independent residents'):f.treatment==='coercive'?'A landscape made to submit':f.treatment==='mixed'?'Shelter and coercion in the same body':f.scale==='local-organ'?'An organ, not a continent':f.area===0?'A landscape not yet transformed':'Human lives beneath an alien network';
 const explanation=f.treatment==='cooperative'?(f.served>0?'People still inhabit their own places. Service corridors meet alien tissue; dependence is not ownership, and adaptation is not comfort.':'Alien tissue has taken root. Its presence alone does not prove that people have accepted it or received services.'):'Coercive tissue crowds and encloses human structures. Distorted faces and mouths express recorded occupation or forced incorporation, not ordinary cooperation.';
 return `<figure class="planet-landscape planet-landscape-v2 ${f.treatment==='cooperative'?'is-cooperative':'is-coercive'}" data-physical-area-km2="${f.area}">${planetaryLandscapeSvg(region,districts,cohorts)}<figcaption><strong>${esc(title)}</strong><p>${esc(explanation)}</p>${f.unifiedPeople?`<p>${fmt(f.unifiedPeople)} former identities remain unified living tissue. The single linked node is not housing, civilian consent, or spare food.</p>`:''}${f.identityDeaths?`<p>${fmt(f.identityDeaths)} destructive losses are separately recorded; dead people are not drawn as living chambers.</p>`:''}<div class="planet-landscape-measure"><span><b>${fmt(f.area)} km²</b> measured tissue</span><span><b>${fmt(f.regionalArea)} km²</b> regional area</span><span><b>${fmt(f.footprintShare*100)}%</b> of this region</span></div><div class="planet-landscape-area-strip" role="img" aria-label="${fmt(f.footprintShare*100)} percent of regional area is living tissue"><i style="width:${f.footprintShare*100}%"></i></div><p class="planet-landscape-caption">Material impression, not a coverage map. The world map and area strip retain the measured footprint. Equivalent compact extent: ${fmt(f.span)} km on each side.${f.roles.length?` Installed regional roles: ${esc(f.roles.join(', '))}.`:''}</p></figcaption></figure>`;
}
