import { installedAnatomySvg } from './living-anatomy-art.js';
/** Authored, deterministic regional illustrations. Geometry is a perspective,
 * never a second map/census. Every live overlay uses the selected-site projection.
 * Natural landmarks persist; no civic structures are drawn for an absent census
 * and absent industry unless an actual destruction receipt warrants ruins. */
import {localBodyTreatment,tissueDefs,interiorShellArt,territoryTissueArt} from './biological-art.js';
import { bodyCutawayView } from './body-cutaway.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeId = value => String(value).replace(/[^a-zA-Z0-9_-]/g, '-');
const n = value => Number.isFinite(value) ? Math.max(0, value) : 0;
const path = (d, fill, attributes='') => `<path d="${d}" fill="${fill}" ${attributes}/>`;
const line = (d, color, width=2, attributes='') => path(d,'none',`stroke="${color}" stroke-width="${width}" ${attributes}`);
const group = (key, body, attributes='') => `<g data-key="${key}" ${attributes}>${body}</g>`;

export const REGIONAL_SCENES = Object.freeze({
  'antarctic-station': Object.freeze({name:'Antarctic research station',siteIds:Object.freeze(['city']),landmark:'station ridge and Collins Glacier skyline'}),
  'patagonian-harbor': Object.freeze({name:'Patagonian harbor',siteIds:Object.freeze(['coast']),landmark:'mountain passage, curved quay and harbor cranes'}),
  'industrial-route': Object.freeze({name:'Rhine–Ruhr industrial route',siteIds:Object.freeze(['foundry']),landmark:'inland river bend, rail bridge and industrial roofs'}),
  'dutch-delta': Object.freeze({name:'Dutch delta',siteIds:Object.freeze(['floodplain']),landmark:'reed channels, low dike and floodgate'}),
  'dryland-infrastructure': Object.freeze({name:'Dryland water infrastructure',siteIds:Object.freeze(['saltfront']),landmark:'Gulf shoreline, desalination pipes and storage tanks'}),
  'island-passage': Object.freeze({name:'Indonesian island passage',siteIds:Object.freeze(['archipelago']),landmark:'volcanic island profiles and mangrove passage'}),
});
export const regionalSceneId = siteId => Object.entries(REGIONAL_SCENES).find(([,d])=>d.siteIds.includes(siteId))?.[0] || null;

/** Additional read-only presentation facts. A shared installation must match
 * the current authoritative institution view, not merely a historical payment.
 * Ecology recovery changes surviving habitat density, never erases consumed area. */
export function livingRegionalEvidence(state, view={}, siteId=state?.selectedSite) {
  const site=state?.sites?.find(t=>t.id===siteId);
  if(!site?.discovered || (site.act||1)>(state.campaign?.act||1))return {};
  const occupied=(state.forces?.occupations||[]).some(o=>o.siteId===siteId);
  const effective=new Map((view.institutions?.factions||[]).flatMap(f=>f.projects||[]).filter(p=>p.effective===true).map(p=>[p.id,p]));
  const cooperative=(state.institutions?.projects||[]).filter(p=>p.siteId===siteId && p.joint===true && p.status==='active' && p.arrears===0 && p.actorId===site.owner && !occupied && site.administration!=='rule' && effective.get(p.id)?.siteId===siteId).map(p=>({id:p.id,kind:p.kind,actorId:p.actorId}));
  const unique=rows=>[...new Map((rows||[]).filter(r=>r.id).map(r=>[r.id,r])).values()];
  const individuals=unique(state.hungerMinds?.people).filter(r=>r.siteId===siteId&&['active','suspended'].includes(r.status)).length;
  const cohorts=unique(state.hungerIncorporation?.batches).filter(r=>r.siteId===siteId&&['supported','suspended'].includes(r.status)).reduce((a,b)=>a+n(b.count),0);
  const ecology=view.livingPlanet?.regions?.find(r=>r.siteId===siteId);
  const raw=state.livingPlanet?.regions?.[siteId];
  return {...localBodyTreatment(state,siteId),cooperative, surfacePopulation:Math.max(0,n(site.population)-individuals-cohorts),
    habitatProducers:Number.isFinite(ecology?.pools?.producers)?ecology.pools.producers:Number.isFinite(raw?.pools?.producers)?raw.pools.producers:null};
}

const profiles = {
  'antarctic-station': {sky:['#263e51','#becbca'],water:['#6f939f','#244b60'],ground:'#a4b6b3',native:'#627c69',mountain:'#6b8690',
    land:'M0 191Q100 168 227 185T443 183L600 204 718 240 1000 269V400H0Z',
    horizon:'M0 171L78 145 145 152 234 75 283 110 330 103 415 151 505 112 560 134 643 95 703 116 781 171 871 141 943 156 1000 148V233H0Z',
    mid:'M0 184Q115 142 221 173T410 163Q493 148 602 186L731 203 1000 210V245H0Z'},
  'patagonian-harbor': {sky:['#294553','#bac5b8'],water:['#608a94','#234c61'],ground:'#536458',native:'#425d49',mountain:'#536e76',
    land:'M0 185Q137 161 262 189L358 214 461 229 554 253 610 265 652 293 738 330 1000 367V400H0Z M452 209L591 195 824 198 872 216 681 228 548 236Z',
    horizon:'M0 155L60 149 139 96 182 125 233 72 268 111 298 94 362 149 421 133 472 147 534 113 584 131 652 88 703 138 756 120 819 155 897 127 953 151 1000 140V199H0Z',
    mid:'M0 174Q96 148 182 169L276 173 356 189 472 181Q599 168 692 180L791 182 879 171 1000 183V207H0Z'},
  'industrial-route': {sky:['#354a51','#c2c3ae'],water:['#7f9b98','#365b66'],ground:'#666b58',native:'#476148',mountain:'#697870',
    land:'M0 179Q150 160 309 179L435 204 488 238 479 269 405 293 348 333 386 400H0Z M505 174L1000 166V400H793L686 333 637 285 659 248 610 213Z',
    horizon:'M0 171Q84 143 183 160T365 159Q465 142 553 156T766 158 1000 156V211H0Z',
    mid:'M0 183Q165 165 298 184L433 203 506 180 687 174 1000 179V204H0Z'},
  'dutch-delta': {sky:['#3a555d','#c1cabb'],water:['#85a5a2','#3f6b75'],ground:'#68765c',native:'#4f7057',mountain:'#7f9283',
    land:'M0 191L173 187 259 203 331 218 400 218 436 239 372 257 301 259 249 279 279 305 386 316 458 352 460 400H0Z M347 186L1000 182V400H754L710 357 654 329 608 303 565 273 565 245 481 220Z',
    horizon:'M0 182Q120 171 245 181T478 176 707 181 1000 176V222H0Z',
    mid:'M0 193Q190 179 347 192T677 190 1000 189V217H0Z'},
  'dryland-infrastructure': {sky:['#514d51','#d2c1a0'],water:['#819e9c','#396574'],ground:'#aa9676',native:'#777c54',mountain:'#a28e72',
    land:'M0 169Q138 163 230 184L358 205 495 218 654 235 796 280 922 305 1000 324V400H0Z',
    horizon:'M0 163L126 128 222 134 301 111 369 131 453 146 543 131 613 152 707 158 809 170 1000 172V217H0Z',
    mid:'M0 179Q107 157 215 177T409 184Q566 176 713 194L1000 205V236H0Z'},
  'island-passage': {sky:['#294b58','#bcc7b3'],water:['#5b9798','#235363'],ground:'#66785a',native:'#345b45',mountain:'#47716a',
    land:'M0 193Q90 170 175 198L242 235 206 260 145 269 202 309 318 338 407 400H0Z M574 216Q650 171 733 195L784 224 851 243 1000 252V400H881L810 344 756 304 662 284 581 264Z',
    horizon:'M0 175L54 158 113 115 161 151 222 172 297 168 342 148 398 164 465 179 548 166 621 113 679 73 731 141 786 163 862 167 926 142 1000 179V211H0Z',
    mid:'M0 187Q92 153 175 189L259 212 364 207 456 202 540 208Q639 157 725 185L817 211 910 204 1000 215V240H0Z'},
};

function skyAndWater(m,id,p,kind) {
  const g=(key,colors)=>`<linearGradient id="${id}-${key}" x2="0%" y2="100%"><stop stop-color="${colors[0]}"/><stop offset="1" stop-color="${colors[1]}"/></linearGradient>`;
  return `<defs>${tissueDefs(id)}${g('sky',p.sky)}${g('water',p.water)}${g('flesh',['#aa7379','#301e30'])}<clipPath id="${id}-land">${path(p.land,'white')}</clipPath>${['native','depleted','alien'].map(k=>`<clipPath id="${id}-clip-${k}">${path(m.masks?.[k]||'','white')}</clipPath>`).join('')}<linearGradient id="${id}-shade" x2="0%" y2="100%"><stop stop-color="#101e25" stop-opacity="0"/><stop offset="1" stop-color="#101e25" stop-opacity=".22"/></linearGradient></defs>
    <rect width="1000" height="400" fill="url(#${id}-sky)"/>
    ${line('M59 66Q160 57 274 68M620 57Q716 49 818 63M745 88Q833 77 946 85','#d1d7cb',2,'opacity=".2"')}
    ${group('landmark-horizon',path(p.horizon,p.mountain,'opacity=".64"')+(['antarctic-station','patagonian-harbor'].includes(kind)?path(kind==='antarctic-station'?'M145 152L234 75 283 110 238 99 222 116 207 105Z M560 134L643 95 703 116 648 108 625 127 616 117Z':'M182 125L233 72 268 111 239 97 229 109 217 99Z M584 131L652 88 703 138 657 111 646 121 632 112Z','#d8dfd4','opacity=".7"'):''))}
    ${path(p.mid,p.mountain)}<rect y="197" width="1000" height="203" fill="url(#${id}-water)"/>
    ${line('M34 210h105m187 10h102m278-10h141m-327 30h81m164 18h156m-604 31h113m117 29h146m70 26h171','#b7cbc0',1.5,'opacity=".3"')}`;
}

function nativeLife(kind,vitality=1) {
  const density=Math.max(.08,Math.min(1,vitality));
  if(kind==='antarctic-station') return line('M38 246q18-12 38-3m9 38q15-9 32-1m-81 52q27-14 48-2m42-111q17-8 31-2m20 89q18-12 39-4','#8fa38a',5)+path('M17 270l25-9 23 11-37 3M142 353l31-10 35 13-47 5','#c1c8b7');
  if(kind==='dutch-delta') return Array.from({length:Math.ceil(12*density)},(_,i)=>{const x=20+i*79%980,y=224+i*29%147;return line(`M${x} ${y}q-8-15-6-28m6 28 5-31m-5 31 12-19m-9 9-14-8`,'#a5ae7d',2)+line(`M${x-6} ${y-26}v-7m11 6v-8`,'#b5bb93',3);}).join('');
  if(kind==='dryland-infrastructure') return Array.from({length:Math.ceil(11*density)},(_,i)=>{const x=24+i*91,y=210+i*41%150;return line(`M${x} ${y}l-8-15m8 15 3-22m-3 22 13-11m-13 4-15-6`,'#6b7453',3)+path(`M${x-22} ${y+3}q20-9 41 0q-18 5-41 0Z`,'#7d845a');}).join('');
  return Array.from({length:Math.ceil(17*density)},(_,i)=>{const x=18+i*139%978,y=208+i*43%165,s=.45+(y-180)/180;
    return `<g transform="translate(${x} ${y}) scale(${s})">${line('M0 7v-33','#9b9a78',3)}${path('M-20-9Q-30-18-18-26Q-25-39-7-40Q1-53 14-39Q33-40 25-26Q36-15 15-9Z',kind==='island-passage'?'#264b3a':'#344f3d')}${line('M-18-27Q-21-37-7-38Q1-49 14-37Q25-38 24-29','#8e9e76',2.5)}</g>`;
  }).join('');
}

function habitat(m,id,p,kind) {
  const terrain=['native','depleted','alien','bare'].map(k=>path(m.masks?.[k]||'',({native:p.native,depleted:'#5b4c40',alien:`url(#${id}-flesh)`,bare:p.ground})[k],`data-key="terrain-${k}" class="living-terrain-${k}"`)).join('');
  const cracks=Array.from({length:13},(_,i)=>{const x=i*83-20,y=218+i*47%166;return `M${x} ${y}l34-12 20 9 43-24m-43 24 9 23 28 11m-57-33-14-21`;}).join('');
  const barren=group('depleted-habitat',path('M-20 312Q134 212 285 279T602 278 1020 319','#342d2b','opacity=".55"')+line(cracks,'#ba9b7c',1.8,'opacity=".7"')+line('M42 260l-5-16m83 88v-17m53-84 3-14m79 121 4-19m91-82-5-17','#b6a184',3),`clip-path="url(#${id}-clip-depleted)"`);
  const spine='M-50 358C93 276 196 354 304 310S501 262 632 306S836 355 1040 284';
  const tissue=n(m.fractions?.alien)>0 ? Array.from({length:8},(_,i)=>{const x=33+i*137,y=298+i*29%70,h=39+i%3*18;
    return `<g>${path(`M${x-31} ${y}C${x-7} ${y-11} ${x-11} ${y-h+8} ${x-7} ${y-h}Q${x+8} ${y-h-20} ${x+13} ${y-h}C${x+17} ${y-h+24} ${x+11} ${y-9} ${x+44} ${y+4}Q${x+7} ${y+22} ${x-31} ${y}Z`,`url(#${id}-flesh)`,'stroke="#b08798" stroke-width="1.3"')}${path(`M${x-1} ${y-h+3}q7-14 11 0l-2 17q-5 10-9-1Z`,'#1e2330')}${line(`M${x+3} ${y-h+23}q-10 37-23 ${h-15}m27-33q24-3 33-23`,'#d0a2a0',1,'opacity=".6"')}${path(`M${x+20} ${y+8}Q${x+76} ${y-36} ${x+67} ${y-h-28}Q${x+91} ${y-37} ${x+34} ${y+14}Z`,'#8c637d')}${line(`M${x+31} ${y+9}Q${x+75} ${y-32} ${x+69} ${y-h-17}`,'#bc8c9b',1.3)}</g>`;
  }).join(''):'';
  return `<g clip-path="url(#${id}-land)">${path(p.land,p.ground)}${group('terrain',terrain)}${line('M-20 239Q140 204 300 231T620 228 1020 242M-20 316Q155 270 335 315T680 296 1020 320M0 381Q150 334 330 377T687 360 1000 378',kind==='antarctic-station'?'#dde3d9':'#b1b096',1.8,'opacity=".23"')}${group('native-habitat',nativeLife(kind,m.habitatVitality??1),`clip-path="url(#${id}-clip-native)" opacity="${.4+.6*(m.habitatVitality??1)}"`)}${barren}<g clip-path="url(#${id}-clip-alien)" class="living-tissue">${line(spine,'#382b3e',17,'stroke-linecap="round"')}${line(spine,'#b48b9e',2.5,'class="living-vein living-land-veins"')}${tissue}</g></g>${line(p.land,'#bdc3ab',1.5,'opacity=".32"')}`;
}

function building(m,key,x,y,w,h,color='#a1aaa0',roof='flat') {
  const ruin=!!m.ruined,top=ruin?h*.5:h;
  const d=roof==='gable'?`M${x} ${y-top}l${w*.5}-${h*.35} ${w*.5} ${h*.35}`:`M${x} ${y-top}l10-7 ${w} 0-10 7Z`;
  return group(`landmark-${key}`,path(`M${x} ${y}v-${top}h${w}v${top}Z`,ruin?'#58534b':color)+path(`M${x+w} ${y}l12-6v-${top}l-12 6Z`,ruin?'#414945':'#536b6c')+(!ruin?path(d,'#c0c5b4'):line(`M${x} ${y-top}l8 9 8-10 8 13 9-8`,'#bfa28b',2))+(!ruin&&(m.surfacePopulation??m.population)>0?line(`M${x+8} ${y-9}v-5m10 5v-5m10 5v-5`,'#eed4a2',2,'class="living-windows"'):'')+(!ruin?line(`M${x+3} ${y}v-${top-3}`,'#cbd0bd',1,'opacity=".5"'):''),`class="${ruin?'living-ruins':'living-settlement'}"`);
}
const inhabited = m => n(m.surfacePopulation??m.population)>0 || n(m.industry)>0 || m.ruined;
function harbor(m) {
  if(!inhabited(m))return '';
  let body=path('M463 212L591 202 824 205 846 218 678 237 543 244 519 235 677 224 782 215 594 213 478 223Z','#84958b')+line('M548 242l-2 22m41-26-2 21m40-24-1 20m42-24v20','#465c5c',4);
  body+=building(m,'harbor-shed',480,216,71,27,'#869e9a','gable')+building(m,'quay-warehouse',569,217,53,35,'#a3aaa0','gable')+building(m,'harbor-house',348,209,28,22,'#b5b3a0','gable')+building(m,'harbor-house-two',397,215,32,26,'#8e9c96','gable');
  body+=group('landmark-harbor-cranes',line(m.ruined?'M691 215V182l-17-6m67 36v-30l34 13':'M691 215V151l-29-10 88-4m-59 14 49-13m-66 8v36m67 30v-57l-22-9 72-4m-50 13 38-12m-58 9v26','#a9b7a7',3)+line('M687 215l-11-6m18 6 10-5m33 3-11-7m18 7 12-5','#516968',4));
  if(m.industry>0&&!m.ruined) body+=group('harbor-freight',path('M759 238l17 14h80l23-17-69 4Z','#354d57')+path('M791 239v-15h20v15m-14-15v-8h11v8','#a4b7ac')+path('M817 239v-9h29v9','#977b66')+line('M818 231h26m-16-1v9m8-9v9','#b19a80',1)+line('M770 259h89','#b0c6bb',1,'opacity=".5"'));
  return body;
}
function station(m) {
  if(!inhabited(m))return '';
  return group('landmark-station-track',line('M463 218Q382 250 425 290T470 395','#788f93',10)+line('M463 218Q382 250 425 290T470 395','#b4c2b9',3))+building(m,'station-main',426,220,94,35,'#9f9b7f','gable')+building(m,'station-annex',541,229,52,27,'#839c98')+building(m,'station-store',353,216,43,23,'#997d6d')+group('landmark-station-mast',line('M615 236V156m-13 80 13-59 13 59m-20-30h14m-19 17h24','#b6c5b9',2)+path('M612 165q-23-1-27-18q15-10 25 7Z','#d1d7c8')+line('M603 155l10-10','#748d92',2))+(!m.ruined?line('M366 216v9m21-9v9m49-5v9m75-9v9m40 0v8m31-8v8','#4a646c',3):'');
}
function industry(m) {
  if(!inhabited(m))return '';
  let body=group('landmark-rail-bridge',path('M290 252L678 235v10l-388 18Z','#9fae9e')+line('M310 259v21m66-26v28m69-30v25m75-29v26m74-30v21m66-25v16','#61766f',6)+line('M295 248l31-28 33 24 37-30 38 25 41-29 38 25 41-30 39 26 42-29 37 25','#b2bfac',3)+line('M295 248L672 226','#899c91',2));
  body+=building(m,'factory-hall',684,221,126,39,'#8e978b')+building(m,'works-office',821,220,40,56,'#879a96')+building(m,'river-house',337,198,38,31,'#acae97','gable')+building(m,'river-house-two',393,203,28,25,'#999c8c','gable');
  body+=group('landmark-sawtooth-roofs',path(m.ruined?'M680 185l20 11 19-10 25 14 31-10 29 10v13H680Z':'M680 183l27-18v18l27-18v18l27-18v18l27-18 26 17v9H680Z','#b7bca8'));
  body+=group('landmark-chimneys',path(m.ruined?'M729 178v-25h11v25m43 0v-32h10v32':'M729 178v-70h11v70m43 0v-88h10v88','#8b9e96')+(!m.ruined&&m.industry>0?line('M735 106q-16-17-6-32m59 13q-20-21-11-40','#d0d5c5',7,'class="living-mist" opacity=".3"'):''));
  if(!m.ruined&&m.industry>0)body+=group('river-barge',path('M513 307l17 11h61l17-14Z','#405963')+path('M531 307v-11h43v11m7 0v-17h14v16','#a6ad97'));
  return body;
}
function delta(m) {
  if(!inhabited(m))return '';
  return group('landmark-dike',path('M340 209L645 219 804 248 1000 281v20L792 268 639 235 340 221Z','#9caa87')+line('M351 211L646 223 804 252 1000 287','#d0cbb0',3))+group('landmark-floodgate',path('M431 237l132 6v12l-132-5Z','#aeb7a3')+line('M443 247v22m33-20v23m35-21v23m36-21v22','#5b7976',7)+line('M436 238v-19m120 25v-19m-120-6 120 6','#c3c9b4',3))+building(m,'pump-house',567,237,46,33,'#b7b29a','gable')+building(m,'delta-home',679,213,32,27,'#a5a58b','gable')+building(m,'delta-home-two',726,218,26,22,'#879c8d','gable')+group('landmark-dike-marker',line('M814 266v-38','#c2c7b0',3)+line('M809 237h10m-10 10h10m-10 10h10','#768f86',2));
}
function dryland(m) {
  if(!inhabited(m))return '';
  let body=group('landmark-water-pipes',line('M336 261H487V229H639L719 258 806 279','#526c6b',13)+line('M336 258H487V226H639L719 255 806 276','#c1c4ab',7)+line('M359 254v13m33-13v13m34-13v13m33-13v13m34-46v14m44-14v14m42-14v14m44-14v14','#7c9489',2));
  body+=building(m,'desalination-hall',462,230,112,36,'#a9ad98')+building(m,'water-control-room',607,235,42,33,'#929f92');
  body+=group('landmark-water-tanks',[307,370].map((x,i)=>path(`M${x} 224v-${m.ruined?15:35}q25-15 50 0v${m.ruined?15:35}q-25 13-50 0Z`,m.ruined?'#706b5d':'#b0b4a0')+(!m.ruined?`<ellipse cx="${x+25}" cy="189" rx="25" ry="8" fill="#d0cdb2"/>`:line(`M${x} 209l14 8 15-9 21 7`,'#c2aa89',2))).join(''));
  body+=group('landmark-coastal-outfall',line('M675 248L796 286 824 288','#a9b8a4',6)+line('M734 267v21m44-8v19','#5f7a78',4));
  return body;
}
function islands(m) {
  // The actual initial utility parcels are evacuated, not a decorative village.
  // A present civic population/industry can arrive later through real mechanics.
  if(!inhabited(m))return '';
  return group('landmark-island-pier',line('M658 263l-56 24-36-4m36 4v19m-21-23v16m43-20v17','#a8b39a',6))+building(m,'island-utility',678,255,51,25,'#a2ab91','gable')+building(m,'island-store',743,265,30,20,'#899c86','gable');
}

function organ(id,x,y,h) {
  return `<ellipse cx="${x}" cy="${y+3}" rx="${h*.8}" ry="${h*.17}" fill="#18252c" opacity=".55"/>${path(`M${x-h*.8} ${y}Q${x-6} ${y-8} ${x-h*.28} ${y-h*.65}C${x-h*.55} ${y-h*1.1} ${x+h*.36} ${y-h*1.28} ${x+h*.3} ${y-h*.7}Q${x+2} ${y-8} ${x+h*.8} ${y+3}Q${x+6} ${y+13} ${x-h*.8} ${y}Z`,`url(#${id}-flesh)`,'stroke="#b58b96" stroke-width="1.2"')}${line(`M${x-h*.6} ${y}Q${x+3} ${y-9} ${x-2} ${y-h*.75}M${x-2} ${y-h*.43}q14 25 31 ${h*.45}`,'#d0ac97',1.3,'class="living-vein"')}<ellipse cx="${x}" cy="${y-h*.86}" rx="${h*.16}" ry="${h*.25}" fill="#252333" stroke="#d1af91" stroke-width="1.5"/>`;
}
function actualOverlays(m,id,e) {
  const assets=[...(m.structures||[]).map(o=>({...o,type:'structure'})),...(m.marine||[]).filter(o=>['active','suspended'].includes(o.status)).map(o=>({...o,type:'marine'}))].slice(0,5);
  const humans=Array.from({length:Math.min(3,Math.floor(n(m.surfacePopulation??m.population)))},(_,i)=>{const x=432+i*19,y=256+i%2*5;return `<g data-key="human-${i}"><circle cx="${x}" cy="${y-12}" r="2.2" fill="#d4c7a8"/>${line(`M${x} ${y-9}v6m0-5-4 4m4-3 4 3m-4 1-3 6m3-6 3 6`,i%2?'#c3b38a':'#7ea6a2',2)}</g>`;}).join('');
  const cooperation=Array.isArray(m.cooperative)?m.cooperative:[];
  return group('continuing-human-life',humans)+group('services',(m.services||[]).slice(0,3).map((j,i)=>`<g data-key="service-${e(j.id)}" class="living-service ${j.status==='active'?'living-operating':'living-suspended'}" transform="translate(${318+i*55} ${283+i*8})"><ellipse rx="19" ry="7" fill="#293f43"/>${path('M-15 0v-12q15-15 30 0V0','#698d87','stroke="#b1cec0"')}${line('M-11-3q11-9 22 0','#c0e0cd',1.5,'class="living-flow"')}<title>${e(j.kind)}: ${e(j.status)}</title></g>`).join(''))+group('cooperative-installations',cooperation.slice(0,2).map((p,i)=>`<g data-key="cooperative-${e(p.id)}" transform="translate(${514+i*37} 276)"><title>${e(p.kind)}: maintained joint civic installation</title>${path('M-14 0v-16h27V0','#889f8c')}${line('M-9-10h8m5 0h5M-1-16v16','#d2d7b3',2)}${line('M-14 2h27','#78a7a0',3)}</g>`).join(''))+group('surface-installations',assets.map((o,i)=>`<g data-key="asset-${e(o.type)}-${e(o.id)}" transform="translate(${700+i*48} 280)"><title>${e(o.id)}: installed ${e(o.type)}</title><path d="M-16 0v-20l16-12 16 12V0Z" fill="#7b858b" stroke="#c5b7b0"/></g>`).join(''))+group('foothold',m.foothold?organ(id,246,327,63):'',`opacity="${m.foothold?1:0}" style="${m.foothold?'':'display:none'}" class="living-foothold ${m.swarmStatus==='active'?'living-operating':'living-suspended'}"`)+group('nursery',m.nursery?'<ellipse cx="284" cy="344" rx="12" ry="20"/><ellipse cx="304" cy="350" rx="9" ry="15"/>':'',`opacity="${m.nursery?1:0}" class="living-nursery"`)+group('growth',m.growth?path('M75 349Q67 300 95 288Q123 300 115 349Z','#ceb98a15','stroke="#dfc59a" stroke-dasharray="5 4"'):'',`opacity="${m.growth?1:0}" class="living-growth"`)+group('daughter',m.daughter?organ(id,531,309,33):'',`opacity="${m.daughter?1:0}" class="living-daughter"`)+group('garrison',(m.groups||[]).slice(0,4).map((g,i)=>path(`M${731+i*23} 340q-8-19 0-24q10 6 6 24l-4-6Z`,'#bdbfb1',`data-key="group-${e(g.id)}" class="living-garrison" stroke="#39494e" stroke-width="1.4"`)+`<title>${e(g.actorId)} ${e(g.formId)}: ${n(g.bodies)} bodies</title>`).join(''))+group('occupation',m.occupation?line('M577 259v-51h25l-6 8 6 8h-25','#d6c8a2',2)+path('M578 209h22l-6 7 6 7h-22Z','#ad8a65'):'',`opacity="${m.occupation?1:0}" class="living-occupation"`);
}

/** Returns inner SVG for livingLandscape, or null for its generic fallback. */
export function livingRegionalScene(m,id='regional-scene',e=esc) {
  const kind=regionalSceneId(m?.siteId);if(!kind)return null;
  id=safeId(id);const p=profiles[kind];
  const civic=({'antarctic-station':station,'patagonian-harbor':harbor,'industrial-route':industry,'dutch-delta':delta,'dryland-infrastructure':dryland,'island-passage':islands})[kind](m);
  return `<g data-regional-scene="${kind}">${skyAndWater(m,id,p,kind)}${habitat(m,id,p,kind)}${group('settlement',civic)}${territoryTissueArt(m,id)}${actualOverlays(m,id,e)}${path('M0 383Q112 353 224 384T470 381 746 385 1000 368V400H0Z','#162d30','opacity=".66"')}<rect width="1000" height="400" fill="url(#${id}-shade)" pointer-events="none"/>${installedAnatomySvg(m,id,e)}</g>`;
}

export const INTERIOR_SCENES = Object.freeze({
  'continuing-lives': Object.freeze({name:'Continuing-life chambers',description:'A closer view of recorded living support. Light indicates active support; dim chambers indicate suspended survivors. Chamber shapes are illustrative, not one room per person. These are existing people, not extra residents.'}),
  'feeding-gallery': Object.freeze({name:'Feeding gallery',description:'Folded surfaces belong to installed feeding anatomy. Surrounding settlement residents are not occupants of this organ.'}),
  'transit-gallery': Object.freeze({name:'Material passage',description:'A passage through actual transit anatomy. Channels suggest material movement without inventing cargo, travelers or transport capacity.'}),
  'nerve-chamber': Object.freeze({name:'Nerve chamber',description:'The interior of installed sensing or thinking tissue. Its branches do not imply additional minds, human occupants or new capabilities.'}),
});

/** Use the existing cutaway's local survivor and organ projection. No requests,
 * promises, queues, civic census or nearby passenger lists create an interior. */
export function livingInteriorView(state,view={},siteId=state?.selectedSite) {
  const body=bodyCutawayView(state,view,siteId);if(!body)return null;
  const parts=new Set(body.parts.map(p=>p.id));
  const ids=[...(body.minds+body.cohortPeople>0?['continuing-lives']:[]),...(parts.has('feeding')?['feeding-gallery']:[]),...(parts.has('transit')?['transit-gallery']:[]),...(parts.has('nerve')?['nerve-chamber']:[])];
  if(!ids.length)return null;
  const minds=(state.hungerMinds?.people||[]).filter(r=>r.siteId===siteId&&['active','suspended'].includes(r.status));
  const batches=(state.hungerIncorporation?.batches||[]).filter(r=>r.siteId===siteId&&['supported','suspended'].includes(r.status)&&r.count>0);
  const compelled=minds.some(r=>r.mode==='compelled')||batches.some(r=>r.coercive===true);
  const released=minds.some(r=>r.mode==='released')||batches.some(r=>r.coercive===false&&Number.isFinite(r.releasedAt));
  const voluntary=minds.some(r=>r.mode==='voluntary')||batches.some(r=>r.coercive===false&&!Number.isFinite(r.releasedAt));
  return {...body,compelled,released,voluntary,scenes:ids.map(id=>({id,...INTERIOR_SCENES[id]}))};
}

function chamberShell(id,damage,m) {
  return `<defs>${tissueDefs(id)}<linearGradient id="${id}-wall" x2="0%" y2="100%"><stop stop-color="#965f6d"/><stop offset=".5" stop-color="#513042"/><stop offset="1" stop-color="#211b2b"/></linearGradient><linearGradient id="${id}-floor" x2="0%" y2="100%"><stop stop-color="#60746c"/><stop offset="1" stop-color="#213e41"/></linearGradient><radialGradient id="${id}-cavity"><stop stop-color="#344347"/><stop offset="1" stop-color="#0e1821"/></radialGradient></defs><rect width="1000" height="420" fill="url(#${id}-wall)"/>
  ${path('M26 337C24 235 69 152 157 97C259 34 375 66 469 47C591 17 712 50 822 102C930 151 971 233 974 337Z',`url(#${id}-cavity)`,'stroke="#b99698" stroke-width="3"')}
  ${path('M16 344Q219 291 414 304T744 303 984 345V420H16Z',`url(#${id}-floor)`)}
  ${line('M53 328Q83 176 190 110T458 74M546 72Q749 52 865 179Q918 237 942 327','#b99892',3,'opacity=".5"')}
  ${line('M-10 384Q151 340 283 355T548 351 790 355 1020 394','#b7b89c',2,'opacity=".45"')}
  ${interiorShellArt(m,id)}${damage?group('interior-wound',line('M817 95l-13 27 19 15-14 25 21 17-12 23','#d4b898',3)):''}`;
}
function supportInterior(m,id) {
  const living=m.minds+m.cohortPeople,active=m.activeMinds+m.activeCohortPeople;
  const slots=Math.min(4,living),liveSlots=m.suspendedPeople>0&&active>0?Math.max(1,Math.min(slots-1,Math.round(slots*active/living))):Math.min(slots,active);
  const chambers=Array.from({length:slots},(_,i)=>{
    const x=174+i*176,y=277,h=140-i%2*20,lit=i<liveSlots;
    const open=(m.voluntary||m.released)&&(!m.compelled||i%2===0);
    const shelter=open?group(`interior-open-shelter-${i}`,path(`M${x-63} ${y}Q${x-78} ${y-h-7} ${x} ${y-h-31}Q${x+77} ${y-h-8} ${x+63} ${y}L${x+49} ${y}Q${x+51} ${y-h+1} ${x} ${y-h+1}Q${x-51} ${y-h+1} ${x-49} ${y}Z`,`url(#${id}-chitin)`)+line(`M${x-68} ${y+15}h136m-119-16v16m101-16v16`,'#d8c3a2',3)):'';
    return shelter+group(`interior-support-${i}`,path(`M${x-53} ${y}v-${h-50}q1-63 51-63q53 0 56 63v${h-50}Z`,open?'#243b40':lit?'#476666':'#293d47','stroke="#a89091" stroke-width="5"')+path(`M${x-41} ${y-10}v-${h-60}q0-48 39-48q42 0 43 48v${h-60}Z`,lit?'#a9bd9f':'#536775',`opacity="${open?'.12':'.45'}"`)+line(`M${x-34} ${y-15}v-${h-67}q0-43 33-43m10 0q28 6 28 43v${h-67}`,'#d2c6a7',2,'opacity=".6"')+path(open?`M${x-31} ${y-18}v-12h25v12m15 0v-31h22v31M${x-32} ${y-58}v-19h20v19Z`:`M${x-22} ${y-17}v-28q22-21 44 0v28Z`,lit?'#bfc7ad':'#78888b')+line(`M${x-31} ${y-7}h61`,'#d3d3b5',3)+path(`M${x-55} ${y+7}l-17 14h144l-18-14Z`,'#6d8880'),`data-support="${lit?'active':'suspended'}"`);
  }).join('');
  return chambers+group('interior-support-path',path('M479 420L443 330 467 291h47l29 39-28 90Z','#8f9f87')+line('M485 418L463 331 482 300M504 418L524 331 506 300','#d3cbaa',1.7))+group('interior-support-connections',line('M90 308Q230 274 346 299T586 300 909 305','#725366',13)+line('M90 308Q230 274 346 299T586 300 909 305',active?'#bba494':'#776b7e',2,'class="living-vein"'))+group('interior-support-privacy',path('M95 211Q88 162 111 150L126 156V297L103 293Z M880 159l18-9q23 20 16 64l-8 83-25 1Z','#8b9b8e','opacity=".85"'))+(m.compelled?group('interior-custody',line('M121 280h108m-96-8v16m21-16v16m21-16v16m21-16v16m21-16v16','#c6a679',3)):'')+((m.released||m.voluntary)?group(m.released?'interior-released-passage':'interior-voluntary-passage',line('M458 318v-19m60 19v-19M458 299l-14-9m74 9 14-9','#abcbb3',3)):'');
}
function feedingInterior(m,id) {
  const folds=Array.from({length:6},(_,i)=>{const x=142+i*137,y=297-i%2*8,top=113+i%3*12;
    return group(`interior-fold-${i}`,path(`M${x-30} ${y}C${x-45} 223 ${x-26} 161 ${x} ${top}Q${x+20} ${top-21} ${x+27} ${top}C${x+3} 171 ${x+9} 230 ${x+27} ${y}Q${x+1} ${y+22} ${x-30} ${y}Z`,`url(#${id}-wall)`,'stroke="#bda28f" stroke-width="2"')+line(`M${x+9} ${top+6}Q${x-20} 208 ${x+2} ${y-7}`,'#d5b79a',3)+line(`M${x-14} 217l27 14m-25-38 21 13m-22 32 25 11`,'#9b7e81',5));
  }).join('');
  return group('interior-feeding-channel',path('M43 353Q282 293 493 331T958 341L1000 420H0Z','#304c4e')+line('M44 352Q282 292 493 330T958 340','#abbaa0',3))+folds+line('M75 372Q272 325 456 352T912 365','#c1b78e',2,'class="living-vein" opacity=".65"');
}
function transitInterior(m,id) {
  const ribs=Array.from({length:5},(_,i)=>{const x=77+i*80,w=846-i*160,y=349-i*16;return line(`M${x} ${y}Q${x+10} ${81+i*15} 500 ${77+i*18}Q${1000-x-10} ${81+i*15} ${1000-x} ${y}`,'#a48a8e',12-i*1.8)+line(`M${x+6} ${y}Q${x+15} ${87+i*15} 500 ${83+i*18}Q${1000-x-15} ${87+i*15} ${1000-x-6} ${y}`,'#d0b39b',1.4);}).join('');
  return group('interior-transit-ribs',ribs)+group('interior-transit-channel',path('M233 420L414 279 469 258H533L593 280 793 420Z','#243c43')+line('M233 420L414 279 469 258M793 420L593 280 533 258','#b2b698',5)+line('M330 420Q461 328 480 263M688 420Q548 327 521 263','#8f7180',15)+line('M330 420Q461 328 480 263M688 420Q548 327 521 263','#c2a58f',2,'class="living-vein"'))+group('interior-transit-walkway',path('M39 420L365 293 431 275 207 420Z M792 420L566 275 632 293 963 420Z','#768c7b')+line('M73 415L375 300M930 415L625 300','#b4c4a2',2));
}
function nerveInterior(m,id) {
  const lobes=Array.from({length:5},(_,i)=>{const x=207+i*144,y=184+i%2*32;return group(`interior-nerve-lobe-${i}`,path(`M${x-42} ${y}Q${x-47} ${y-52} ${x-11} ${y-62}Q${x+35} ${y-70} ${x+43} ${y-17}Q${x+47} ${y+12} ${x+14} ${y+21}Q${x-20} ${y+25} ${x-42} ${y}Z`,`url(#${id}-wall)`,'stroke="#b59497" stroke-width="2"')+line(`M${x-31} ${y}q7-39 26-44m-16 38 24-30m-21 35 40-15m-37 19 27 4`,'#b7b9a0',2));}).join('');
  return group('interior-nerve-root',path('M439 420Q465 346 470 285L489 230h24l20 60q10 67 45 130Z','#806277')+line('M498 400Q484 327 504 246','#d3b3a0',3,'class="living-vein"'))+line('M501 293Q351 288 211 194M499 281Q427 257 351 229M506 278l-11-73M513 284Q579 260 639 228M519 297Q686 279 782 198','#8b6e85',13)+line('M501 293Q351 288 211 194M499 281Q427 257 351 229M506 278l-11-73M513 284Q579 260 639 228M519 297Q686 279 782 198','#c7b3a5',2,'class="living-vein"')+lobes;
}

/** Standalone SVG; the caller supplies a .living-area-panel wrapper for the
 * established pause/reduced-motion rules. Only modest inherited vein pulses. */
export function livingInteriorSvg(m,sceneId=m?.scenes?.[0]?.id,id=`interior-${m?.siteId||'empty'}-${sceneId||'empty'}`) {
  if(!m?.scenes?.some(s=>s.id===sceneId) || !INTERIOR_SCENES[sceneId])return '';
  id=safeId(id);const scene=INTERIOR_SCENES[sceneId];
  const body=({'continuing-lives':supportInterior,'feeding-gallery':feedingInterior,'transit-gallery':transitInterior,'nerve-chamber':nerveInterior})[sceneId](m,id);
  const summary=`${m.name}. ${scene.description} ${sceneId==='continuing-lives'?`${m.activeMinds+m.activeCohortPeople} people have active support; ${m.suspendedPeople} survivors have suspended support. ${m.compelled?'A barred threshold marks recorded compelled custody.':''} ${m.released?'An open threshold marks recorded release from custody.':m.voluntary?'An open threshold marks recorded voluntary support.':''} Support does not imply permission to work.`:m.summary}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" class="living-area-scene living-interior-scene" viewBox="0 0 1000 420" role="img" aria-labelledby="${id}-title ${id}-desc" data-interior-scene="${sceneId}"><title id="${id}-title">${esc(m.name)}: ${esc(scene.name)}</title><desc id="${id}-desc">${esc(summary)}</desc>${chamberShell(id,m.health!==null&&m.health<.85||m.ruined,m)}<g class="living-tissue">${body}</g>${path('M0 397Q122 375 254 403T505 398 753 402 1000 389V420H0Z','#152a31','opacity=".6"')}</svg>`;
}
