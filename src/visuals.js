/** Procedural specimen drawings. Every visual is local, deterministic, and resolution independent. */

const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const bounded = (value, max = 20) => Math.max(0, Math.min(max, Number(value) || 0));
const n = (value) => Number(value).toFixed(2);

function random(seed) {
  let value = seed >>> 0;
  return () => {
    value += 0x6D2B79F5;
    let t = Math.imul(value ^ (value >>> 15), 1 | value);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeRoot(randomness, i, total, growth) {
  const side = i % 2 ? 1 : -1;
  const spread = 48 + randomness() * (128 + growth * 2.5);
  const startX = 380 + side * (5 + randomness() * 39);
  const startY = 301 + randomness() * 45;
  const midX = 380 + side * spread * .62;
  const midY = 375 + randomness() * 61;
  const endX = 380 + side * spread;
  const endY = 438 + randomness() * 94;
  const opacity = .15 + randomness() * .4;
  const stroke = i % 5 === 0 ? '#d5d59a' : i % 3 === 0 ? '#9ba779' : '#737956';
  let path = `<path d="M ${n(startX)} ${n(startY)} C ${n(startX - side * 33)} ${n(startY + 52)}, ${n(midX + side * 30)} ${n(midY - 34)}, ${n(midX)} ${n(midY)} S ${n(endX - side * 44)} ${n(endY + 1)}, ${n(endX)} ${n(endY)}" fill="none" stroke="${stroke}" stroke-width="${n(.45 + randomness() * .8)}" opacity="${n(opacity)}"/>`;
  for (let j = 0; j < 3; j++) {
    const branchY = midY + j * (endY - midY) / 4;
    const branchX = midX + j * (endX - midX) / 4;
    const branchEndX = branchX + side * (12 + randomness() * 40);
    const branchEndY = branchY + 17 + randomness() * 31;
    path += `<path d="M ${n(branchX)} ${n(branchY)} Q ${n(branchX + side * 15)} ${n(branchY + 15)} ${n(branchEndX)} ${n(branchEndY)}" fill="none" stroke="${stroke}" stroke-width=".55" opacity="${n(opacity * .66)}"/>`;
  }
  if (i % 6 === 0) path += `<circle cx="${n(endX)}" cy="${n(endY)}" r="1.3" fill="#c6c999" opacity=".6"/>`;
  return path;
}

export function renderOrganism(state = {}) {
  const organs = state.organs || {};
  const counts = Object.fromEntries(['feeder', 'collector', 'senses', 'cortex', 'shell', 'nursery', 'heart', 'conduit', 'furnace', 'solar', 'reef', 'extractor', 'deepcortex', 'relay', 'bulwark', 'carrier_gate', 'mobile_nursery', 'refinery', 'canopy_organ', 'worldroot', 'ark', 'void_nursery', 'stellar_heart', 'archive'].map(key => [key, bounded(organs[key], 12)]));
  const growth = Math.min(52, Object.values(counts).reduce((sum, value) => sum + value, 0));
  const hasArk = counts.ark > 0 || Boolean(state.late?.ark?.built);
  const rng = random(432419);
  let roots = '';
  for (let i = 0; i < 34 + growth; i++) roots += makeRoot(rng, i, 34 + growth, growth);

  let tendrils = '';
  for (let i = 0; i < 18 + Math.min(10, counts.collector * 2 + counts.feeder); i++) {
    const side = i % 2 ? 1 : -1;
    const t = Math.floor(i / 2) / 10;
    const startX = 380 + side * (59 + Math.sin(t * Math.PI) * 14);
    const startY = 183 + t * 152;
    const tipX = 380 + side * (122 + rng() * 55 + counts.collector * 2);
    const tipY = startY - 69 + rng() * 104;
    const bellyX = startX + side * (68 + rng() * 46);
    tendrils += `<path d="M ${n(startX)} ${n(startY)} C ${n(bellyX)} ${n(startY - 24)}, ${n(tipX - side * 32)} ${n(tipY + 45)}, ${n(tipX)} ${n(tipY)} C ${n(tipX + side * 11)} ${n(tipY - 16)}, ${n(tipX + side * 1)} ${n(tipY - 25)}, ${n(tipX - side * 5)} ${n(tipY - 27)}" stroke="${i % 4 === 0 ? '#b6bd87' : '#757e58'}" stroke-width="${i % 4 === 0 ? '1.1' : '.65'}" opacity="${n(.24 + rng() * .3)}" fill="none"/>`;
  }

  let veins = '';
  for (let i = 0; i < 37; i++) {
    const t = i / 36;
    const side = i % 2 ? 1 : -1;
    const y = 149 + t * 194;
    const spread = 72 * Math.sin(t * Math.PI) + rng() * 12;
    const endY = 219 + t * 77;
    veins += `<path d="M ${n(380 + side * spread)} ${n(y)} C ${n(380 + side * spread * .8)} ${n(y + 20)}, ${n(380 + side * 25)} ${n(endY - 24)}, ${n(380 + side * 5)} ${n(endY)}" fill="none" stroke="${i % 4 === 0 ? '#e0dfad' : '#9da779'}" stroke-width="${n(.4 + rng() * .6)}" opacity="${n(.18 + rng() * .36)}"/>`;
  }

  let cells = '';
  for (let i = 0; i < 74; i++) {
    const angle = rng() * Math.PI * 2;
    const radius = Math.sqrt(rng());
    const x = 380 + Math.cos(angle) * 61 * radius;
    const y = 249 + Math.sin(angle) * 108 * radius;
    const r = .6 + rng() * 2.3;
    cells += `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(r)}" ry="${n(r * 1.45)}" fill="${i % 3 === 0 ? '#e4e0af' : '#afb683'}" opacity="${n(.1 + rng() * .3)}" transform="rotate(${n(rng() * 70 - 35)} ${n(x)} ${n(y)})"/>`;
  }

  let senses = '';
  for (let i = 0; i < Math.min(6, counts.senses + (counts.cortex ? 1 : 0)); i++) {
    const side = i % 2 ? 1 : -1;
    const x = 380 + side * (112 + Math.floor(i / 2) * 19);
    const y = 173 + Math.floor(i / 2) * 47;
    senses += `<path d="M ${380 + side * 50} ${y + 48} Q ${x + side * 25} ${y + 28} ${x} ${y}" fill="none" stroke="#adb88a" stroke-width="1" opacity=".7"/><circle cx="${x}" cy="${y}" r="9" fill="url(#lh-cell)" stroke="#a8b780" stroke-opacity=".5" stroke-width=".65"/><circle cx="${x}" cy="${y}" r="2" fill="#e4edb8"/><circle cx="${x}" cy="${y}" r="15" fill="none" stroke="#adbd7f" stroke-width=".4" opacity=".2"/>`;
  }

  let shell = '';
  for (let i = 0; i < Math.min(counts.shell * 2 + counts.bulwark * 3, 14); i++) {
    const side = i % 2 ? 1 : -1;
    const y = 172 + Math.floor(i / 2) * 32;
    const x = 380 + side * (62 + Math.sin((y - 150) / 200 * Math.PI) * 15);
    shell += `<path d="M ${x - side * 6} ${y - 18} Q ${x + side * 34} ${y + 4} ${x + side * 7} ${y + 35} Q ${x + side * 13} ${y + 5} ${x - side * 6} ${y - 18} Z" fill="url(#lh-shell)" stroke="#c1c78e" stroke-width=".75" stroke-opacity=".5"/>`;
  }

  let nursery = '';
  for (let i = 0; i < Math.min(5, counts.nursery); i++) {
    const x = 352 + i * 14;
    const y = 330 + Math.sin(i * 1.3) * 11;
    nursery += `<ellipse cx="${x}" cy="${y}" rx="7" ry="11" fill="url(#lh-cell)" stroke="#c5c797" stroke-width=".55"/><ellipse cx="${x}" cy="${y - 1}" rx="2.5" ry="4.5" fill="#c8d092" opacity=".8"/>`;
  }

  let particles = '';
  for (let i = 0; i < 55; i++) {
    const x = 176 + rng() * 408;
    const y = 88 + rng() * 416;
    particles += `<circle cx="${n(x)}" cy="${n(y)}" r="${n(.4 + rng() * .8)}" fill="#c5c794" opacity="${n(.06 + rng() * .2)}"/>`;
  }

  let outerAnatomy = '', innerAnatomy = '';
  if (counts.solar) {
    let sails = '';
    const lobes = 4 + Math.min(8, counts.solar * 2);
    for (let i = 0; i < lobes; i++) {
      const t = i / (lobes - 1), x = 195 + t * 370, y = 65 + Math.abs(t - .5) * 125;
      sails += `<path d="M380 214 Q${n(x + (380-x)*.15)} 90 ${n(x)} ${n(y)} Q${n(x-22)} ${n(y+82)} 380 214Z" fill="url(#lh-radiant)" stroke="#d5d6a0" stroke-width=".65" stroke-opacity=".6"/><path d="M380 214 Q${n(x)} ${n(y+88)} ${n(x)} ${n(y)}" fill="none" stroke="#e4dcad" stroke-width=".45" opacity=".55"/>`;
    }
    outerAnatomy += `<g data-anatomy="solar"><title>Radiant crowns unfold a broad collecting canopy</title>${sails}</g>`;
  }
  if (counts.worldroot) {
    let arteries = '';
    for (let i = 0; i < Math.min(6, counts.worldroot + 2); i++) {
      const side = i % 2 ? 1 : -1, x = 380 + side * (172 + Math.floor(i/2)*38), y = 410 + Math.floor(i/2)*28;
      arteries += `<path d="M380 334 C${380+side*34} 430 ${x-side*65} ${y-62} ${x} ${y}" fill="none" stroke="#9da979" stroke-width="${8-Math.floor(i/2)}" stroke-opacity=".2"/><path d="M380 334 C${380+side*34} 430 ${x-side*65} ${y-62} ${x} ${y}" fill="none" stroke="#bdc996" stroke-width="1.2" opacity=".7"/><ellipse cx="${x}" cy="${y}" rx="21" ry="12" fill="url(#lh-cell)" stroke="#adbd8b" stroke-width=".75"/><circle cx="${x}" cy="${y}" r="4" fill="#d3dba5" opacity=".8"/>`;
    }
    outerAnatomy += `<g data-anatomy="worldroot"><title>Continental arteries connect distant living chambers</title>${arteries}</g>`;
  }
  if (hasArk) {
    outerAnatomy += `<g data-anatomy="ark"><title>The living ark encloses the earlier core and its chambers</title><path d="M380 116 C293 143 246 228 272 326 Q302 398 380 422 Q458 398 488 326 C514 228 467 143 380 116Z" fill="url(#lh-shell)" stroke="#b8c699" stroke-width="1.4" stroke-opacity=".7"/><path d="M280 249 Q234 262 229 332 Q264 316 283 306 M480 249 Q526 262 531 332 Q496 316 477 306" fill="url(#lh-body)" stroke="#b8c699" stroke-width=".8" opacity=".7"/>${Array.from({length:7},(_,i)=>`<path d="M${286+i*3} ${208+i*25} Q380 ${248+i*25} ${474-i*3} ${208+i*25}" fill="none" stroke="#b4c18b" stroke-width=".6" opacity=".3"/>`).join('')}</g>`;
  }
  if (counts.reef || counts.canopy_organ) {
    let frills = '';
    for (let i = 0; i < Math.min(8, counts.reef*2 + counts.canopy_organ*2); i++) {
      const side=i%2?1:-1, x=380+side*(83+Math.floor(i/2)*18), y=298+Math.floor(i/2)*20;
      frills += `<path d="M${x} ${y+35} Q${x-side*43} ${y-17} ${x+side*48} ${y-12} Q${x+side*31} ${y+15} ${x} ${y+35}Z" fill="#7f9262" fill-opacity=".15" stroke="#aabd85" stroke-width=".7" opacity=".65"/><path d="M${x} ${y+35} L${x+side*20} ${y-8}" stroke="#bdce99" stroke-width=".45" opacity=".5"/>`;
    }
    outerAnatomy += `<g data-anatomy="cultivation"><title>Cultivation reefs and civic canopies shelter productive ground</title>${frills}</g>`;
  }
  if (counts.furnace || counts.stellar_heart) {
    let chambers='';
    for(let i=0;i<Math.min(4,counts.furnace+counts.stellar_heart);i++){
      const side=i%2?1:-1,x=380+side*(44+Math.floor(i/2)*25),y=283+Math.floor(i/2)*38;
      chambers+=`<ellipse cx="${x}" cy="${y}" rx="16" ry="26" fill="url(#lh-furnace)" stroke="#d0b57c" stroke-width=".7"/><path d="M${x} ${y-17} Q${x-9} ${y} ${x} ${y+17} Q${x+9} ${y} ${x} ${y-17}" fill="none" stroke="#eee0a4" stroke-width=".8" opacity=".75"/>`;
    }
    if(counts.stellar_heart)chambers+=`<ellipse cx="380" cy="267" rx="79" ry="46" fill="none" stroke="#e7d49a" stroke-width="1" opacity=".55"/><ellipse cx="380" cy="267" rx="91" ry="54" fill="none" stroke="#b7c8b2" stroke-width=".6" stroke-dasharray="3 7" opacity=".4"/>`;
    innerAnatomy+=`<g data-anatomy="power"><title>Metabolic chambers and stellar energy circulation</title>${chambers}</g>`;
  }
  if(counts.deepcortex||counts.relay||counts.archive){
    let nerves='';const number=Math.min(12,counts.deepcortex*3+counts.relay*2+counts.archive*2);
    for(let i=0;i<number;i++){
      const angle=i/number*Math.PI*2,x=380+Math.cos(angle)*52,y=190+Math.sin(angle)*29;
      nerves+=`<path d="M380 218 Q${n(380+(x-380)*1.5)} 202 ${n(x)} ${n(y)}" fill="none" stroke="#c3d2b0" stroke-width=".75" opacity=".6"/><circle cx="${n(x)}" cy="${n(y)}" r="${counts.deepcortex?5:3}" fill="url(#lh-cell)" stroke="#c6d6ad" stroke-width=".6"/>`;
    }
    if(counts.archive)for(let i=0;i<4;i++)nerves+=`<path d="M356 ${174+i*6} Q380 ${166+i*6} 404 ${174+i*6}" fill="none" stroke="#d4d2b0" stroke-width=".8" opacity=".6"/>`;
    innerAnatomy+=`<g data-anatomy="cognition"><title>Deep thinking chambers, nerve relays and carried memories</title>${nerves}</g>`;
  }
  if(counts.extractor||counts.refinery){
    let grinders='';
    for(let i=0;i<Math.min(6,counts.extractor+counts.refinery*2);i++){
      const side=i%2?1:-1,x=380+side*45,y=306+Math.floor(i/2)*17;
      grinders+=`<path d="M${x-11} ${y-8} L${x+10} ${y-6} L${x+13} ${y+8} L${x-9} ${y+10}Z M${x-6} ${y-5} L${x} ${y+6} L${x+5} ${y-4}" fill="#6f7854" fill-opacity=".3" stroke="#c4c995" stroke-width=".65" opacity=".8"/>`;
    }
    innerAnatomy+=`<g data-anatomy="digestion"><title>Mineral grinders and refinery chambers</title>${grinders}</g>`;
  }
  if(counts.mobile_nursery||counts.void_nursery){
    let broods='';
    for(let i=0;i<Math.min(6,counts.mobile_nursery+counts.void_nursery*2);i++){
      const x=330+i*20,y=373+Math.sin(i)*8;
      broods+=`<path d="M${x} ${y-13} Q${x-12} ${y} ${x} ${y+13} Q${x+12} ${y} ${x} ${y-13}Z" fill="url(#lh-cell)" stroke="${counts.void_nursery?'#bfd3cf':'#becb91'}" stroke-width=".9"/><circle cx="${x}" cy="${y}" r="3" fill="#c9d7af" opacity=".7"/>`;
    }
    innerAnatomy+=`<g data-anatomy="mobile-brood"><title>Sealed nurseries carry independent beginnings</title>${broods}</g>`;
  }
  if(counts.carrier_gate||counts.relay){
    let arches='';
    for(let i=0;i<Math.min(5,counts.carrier_gate+counts.relay);i++)arches+=`<path d="M${318-i*12} ${400+i*11} Q380 ${347+i*11} ${442+i*12} ${400+i*11}" fill="none" stroke="#b9c99a" stroke-width="${i===0?2:1}" opacity=".5"/>`;
    innerAnatomy+=`<g data-anatomy="transport"><title>Carrier arches widen the body's material connections</title>${arches}</g>`;
  }

  const coreScale = 1 + Math.min(.3, counts.heart * .055 + counts.cortex * .025);
  const organTotal = Object.values(organs).reduce((sum, value) => sum + bounded(value,10000), 0);
  return `<svg class="lh-organism" width="100%" height="100%" viewBox="0 0 760 600" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="lh-specimen-title" preserveAspectRatio="xMidYMid meet">
    <title id="lh-specimen-title">Your living organism with ${organTotal} grown organs${counts.solar?', radiant collecting crowns':''}${counts.deepcortex?', deep nerve chambers':''}${counts.worldroot?', continental arteries':''}${hasArk?', and an ark carrying the earlier core':''}</title>
    <defs>
      <radialGradient id="lh-aura"><stop stop-color="#99ad66" stop-opacity=".15"/><stop offset=".45" stop-color="#6e7847" stop-opacity=".06"/><stop offset="1" stop-color="#5c673d" stop-opacity="0"/></radialGradient>
      <radialGradient id="lh-body" cx="46%" cy="43%" r="64%"><stop stop-color="#a1ad6a" stop-opacity=".36"/><stop offset=".43" stop-color="#636d3d" stop-opacity=".37"/><stop offset=".76" stop-color="#455534" stop-opacity=".16"/><stop offset="1" stop-color="#adbd7e" stop-opacity=".23"/></radialGradient>
      <radialGradient id="lh-inner" cx="43%" cy="39%"><stop stop-color="#d5d49c" stop-opacity=".48"/><stop offset=".57" stop-color="#9fa768" stop-opacity=".23"/><stop offset="1" stop-color="#4f603b" stop-opacity="0"/></radialGradient>
      <radialGradient id="lh-cell" cx="38%" cy="32%"><stop stop-color="#c4ce8a" stop-opacity=".65"/><stop offset=".5" stop-color="#78864a" stop-opacity=".4"/><stop offset="1" stop-color="#34452e" stop-opacity=".35"/></radialGradient>
      <linearGradient id="lh-membrane" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#b5c18d" stop-opacity=".12"/><stop offset=".35" stop-color="#dadcb2" stop-opacity=".7"/><stop offset=".7" stop-color="#6d8751" stop-opacity=".3"/><stop offset="1" stop-color="#bdc190" stop-opacity=".65"/></linearGradient>
      <linearGradient id="lh-spine" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#dcd8aa" stop-opacity="0"/><stop offset=".35" stop-color="#edebc1" stop-opacity=".85"/><stop offset=".62" stop-color="#d7dba3" stop-opacity=".9"/><stop offset="1" stop-color="#aebd7c" stop-opacity="0"/></linearGradient>
      <linearGradient id="lh-shell" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#526849" stop-opacity=".1"/><stop offset="1" stop-color="#b1ba83" stop-opacity=".45"/></linearGradient>
      <linearGradient id="lh-radiant" x1="0" y1="1" x2="0" y2="0"><stop stop-color="#8fae70" stop-opacity=".03"/><stop offset=".65" stop-color="#c6d29a" stop-opacity=".17"/><stop offset="1" stop-color="#eee0ab" stop-opacity=".28"/></linearGradient>
      <radialGradient id="lh-furnace"><stop stop-color="#f0db9f" stop-opacity=".65"/><stop offset=".45" stop-color="#c09f66" stop-opacity=".26"/><stop offset="1" stop-color="#675b3d" stop-opacity=".1"/></radialGradient>
      <filter id="lh-glow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="7"/></filter>
      <filter id="lh-soft" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="2.6"/></filter>
    </defs>
    <style>
      .lh-organism .lh-breath { transform-origin:380px 260px; animation:lh-breathe 8s ease-in-out infinite; }
      .lh-organism .lh-pulse { animation:lh-pulse 5s ease-in-out infinite; }
      @keyframes lh-breathe { 0%,100% { transform:scale(1,1); } 50% { transform:scale(1.018,1.012); } }
      @keyframes lh-pulse { 0%,100% { opacity:.55; } 50% { opacity:.9; } }
      @media (prefers-reduced-motion:reduce) { .lh-organism .lh-breath,.lh-organism .lh-pulse { animation:none; } }
    </style>
    <ellipse cx="380" cy="269" rx="236" ry="251" fill="url(#lh-aura)"/>
    <g fill="none" stroke="#9cae76" opacity=".12" stroke-width=".55">
      <circle cx="380" cy="262" r="179" stroke-dasharray="2 9"/>
      <path d="M 191 262 H 204 M 556 262 H 569 M 380 72 V 85 M 380 439 V 452"/>
      <path d="M 217 169 A 188 188 0 0 1 280 102 M 540 362 A 188 188 0 0 1 490 416"/>
    </g>
    ${particles}
    <g class="lh-breath">
      ${outerAnatomy}
      ${roots}
      ${tendrils}
      <path d="M 377 126 C 358 136 327 155 310 201 C 293 245 309 291 338 326 C 354 347 365 366 382 381 C 394 354 418 338 436 309 C 462 268 464 218 442 179 C 426 152 401 132 377 126 Z" fill="url(#lh-body)" stroke="url(#lh-membrane)" stroke-width="1.4"/>
      <path d="M 377 130 C 349 159 319 184 320 232 C 320 275 333 313 379 367 C 401 326 442 293 445 247 C 448 205 430 163 398 144 Z" fill="url(#lh-inner)" stroke="#b4c38a" stroke-opacity=".3" stroke-width=".7"/>
      <path d="M 376 143 C 343 163 326 207 330 246 C 334 289 356 325 381 348 C 405 322 427 291 432 251 C 437 213 416 164 389 149" fill="none" stroke="#b9bf8d" stroke-width=".6" opacity=".32"/>
      <path d="M 373 134 C 364 181 339 220 347 266 C 353 302 368 329 381 360 M 389 142 C 406 181 421 222 414 263 C 407 301 391 330 381 360" fill="none" stroke="#d1d5a2" stroke-width=".65" opacity=".28"/>
      ${veins}
      ${cells}
      <path d="M 377 145 C 384 183 368 211 376 243 S 386 298 381 354" fill="none" stroke="#d4d69a" stroke-width="9" opacity=".26" filter="url(#lh-glow)"/>
      <path d="M 377 145 C 384 183 368 211 376 243 S 386 298 381 354" fill="none" stroke="url(#lh-spine)" stroke-width="1.4"/>
      <g transform="translate(380 245) scale(${coreScale}) translate(-380 -245)">
        <ellipse class="lh-pulse" cx="379" cy="244" rx="28" ry="43" fill="#c6ce8f" opacity=".2" filter="url(#lh-glow)"/>
        <path d="M 380 211 C 363 221 363 240 369 251 C 375 267 373 278 384 281 C 395 271 398 251 392 238 C 385 226 388 218 380 211 Z" fill="url(#lh-cell)" stroke="#d6dcac" stroke-width=".75" stroke-opacity=".65"/>
        <path d="M 380 221 C 373 235 385 242 379 253 C 375 261 383 270 383 273" stroke="#e8ebc4" stroke-width="1.5" stroke-opacity=".8" fill="none"/>
        <ellipse cx="378" cy="239" rx="3" ry="7" fill="#e4e8b5" opacity=".8" filter="url(#lh-soft)"/>
        <circle cx="380" cy="240" r="1.8" fill="#f0f0cb"/>
      </g>
      ${senses}${shell}${nursery}${innerAnatomy}
      <path d="M 376 130 C 370 109 391 95 381 76 M 385 134 C 400 113 394 100 403 87" stroke="#9da977" stroke-width=".8" opacity=".48" fill="none"/>
      <path d="M 381 355 C 373 394 392 422 373 468 M 382 354 C 400 393 367 435 391 488" stroke="#c1ca8e" stroke-width="1.1" opacity=".48" fill="none"/>
    </g>
    <g font-family="'IBM Plex Mono', 'SFMono-Regular', Consolas, monospace" font-size="9" letter-spacing="1.5" fill="#7f8970">
      <path d="M 427 193 L 478 155 H 556" fill="none" stroke="#74835c" stroke-width=".6" opacity=".5"/>
      <circle cx="427" cy="193" r="2" fill="#a5b77d" opacity=".7"/>
      <text x="488" y="145" opacity=".8">${counts.solar?'RADIANT CROWN':counts.deepcortex?'THINKING ANATOMY':'LIVING MEMBRANE'}</text>
      <path d="M 361 281 L 279 322 H 207" fill="none" stroke="#74835c" stroke-width=".6" opacity=".5"/>
      <circle cx="361" cy="281" r="2" fill="#a5b77d" opacity=".7"/>
      <text x="207" y="312" opacity=".8">${hasArk?'CARRIED FIRST CORE':'PRIMORDIAL CORE'}</text>
      <path d="M 424 425 L 476 457 H 557" fill="none" stroke="#74835c" stroke-width=".6" opacity=".4"/>
      <text x="485" y="448" opacity=".65">${counts.worldroot?'CONTINENTAL ARTERIES':counts.carrier_gate?'LIVING TRANSPORT':'ROOT NETWORK'}</text>
    </g>
  </svg>`;
}

const fallbackSites = [
  { id: 'hollow', name: 'The Hollow', x: 346, y: 252, owned: true, discovered: true },
  { id: 'marsh', name: 'The Drowned Fen', x: 188, y: 166, owned: false, discovered: true },
  { id: 'roots', name: 'Oldgrowth Roots', x: 521, y: 129, owned: false, discovered: true },
  { id: 'quarry', name: 'The Silent Quarry', x: 579, y: 299, owned: false, discovered: false },
  { id: 'road', name: 'Pilgrim Road', x: 288, y: 371, owned: false, discovered: false },
  { id: 'spire', name: 'The White Spire', x: 105, y: 310, owned: false, discovered: false },
];

function contour(cx, cy, rx, ry, phase = 0, points = 80) {
  let d = '';
  for (let i = 0; i <= points; i++) {
    const angle = i / points * Math.PI * 2;
    const irregularity = 1 + Math.sin(angle * 3 + phase) * .12 + Math.cos(angle * 5 - phase) * .07 + Math.sin(angle * 9 + phase * 2) * .025;
    const x = cx + Math.cos(angle) * rx * irregularity;
    const y = cy + Math.sin(angle) * ry * irregularity;
    d += `${i === 0 ? 'M' : 'L'} ${n(x)} ${n(y)} `;
  }
  return d + 'Z';
}

/** Draw only projected command dependencies, never territory or unobserved opposition. */
export function renderCampaignMapOverlay(sites, campaign = null) {
  if (!campaign || campaign.partial || campaign.presentation?.partial) return { routes: '', badges: '', legend: '' };
  const known = new Map((Array.isArray(sites) ? sites : []).filter(s => (s.discovered || s.owned) && Number.isFinite(s.x) && Number.isFinite(s.y)).map(s => [s.id,s]));
  const fronts = (Array.isArray(campaign.theaters) ? campaign.theaters : []).flatMap(t => Array.isArray(t.fronts) ? t.fronts : []).filter(f => f.id);
  const atSite = new Map(), shown = new Set(), routes = [], badges = [], opposition = new Map();
  const statusNames = { active: 'active', isolated: 'isolated', lost: 'lost', withdrawn: 'withdrawn' };
  const colors = { active: '#a9d4c7', isolated: '#e0bd78', lost: '#dc978c', withdrawn: '#9da5a1' };
  const metric = value => Math.max(0,Number(value)||0).toLocaleString('en-US',{maximumFractionDigits:3});
  const add = (id,front,role) => { if (!known.has(id)) return; if (!atSite.has(id)) atSite.set(id,[]); atSite.get(id).push({front,role}); };
  for (const front of fronts) {
    add(front.sourceId,front,front.sourceId===front.targetId?'Source and objective':'Supporting body');
    if (front.targetId!==front.sourceId) add(front.targetId,front,'Observed objective');
    for (const operation of Array.isArray(front.opposition) ? front.opposition : []) for (const siteId of Array.isArray(operation.observedSiteIds) ? operation.observedSiteIds : []) {
      if (!known.has(siteId) || !operation.id) continue;
      if (!opposition.has(siteId)) opposition.set(siteId,new Map());
      opposition.get(siteId).set(operation.id,{operation,front});
    }
  }
  for (const [siteId, entries] of atSite) {
    const site=known.get(siteId),entry=entries.find(e=>e.front.id===campaign.selectedFrontId)||entries[0],{front,role}=entry;
    shown.add(front.id);
    const status=statusNames[front.status]||'isolated',color=colors[status],symbol=role==='Source and objective'?'S/O':role==='Supporting body'?'S':'O';
    const stateMark=status==='active'?'●':status==='isolated'?'!':status==='lost'?'×':'–';
    const jobs=role!=='Observed objective'&&Array.isArray(front.domainJobs)?front.domainJobs:[];
    const sustained=jobs.filter(j=>j.effective&&j.maintainedSeconds>=120&&j.frontCapital>0&&!['lost','abandoned'].includes(j.status));
    const affected=jobs.reduce((a,j)=>a+(Number(j.affectedArea)||0),0),area=sustained.reduce((a,j)=>a+(Number(j.affectedArea)||0),0),capital=sustained.reduce((a,j)=>a+(Number(j.frontCapital)||0),0);
    const tract=jobs.length?`${metric(affected)} km² actually affected. ${metric(area)} km² sustained by ${metric(capital)} kg of maintained paid front tissue. Historical affected ground is not current ownership.`:'';
    const title=`${front.name||'Campaign front'}: ${role} at ${site.name||'known place'}. ${status}. ${Math.max(0,Number(front.activeOrders)||0)} active instructions. ${tract} Open this front in Campaign command.`;
    const wide=jobs.length>0,half=wide?101:27,x=Math.max(half+6,Math.min(754-half,site.x+(wide?94:48))),y=Math.max(55,Math.min(340,site.y-32));
    badges.push(`<g class="lh-campaign-badge" data-campaign-inspect="${escape(front.id)}" data-campaign-role="${escape(role)}" data-campaign-status="${status}" role="button" tabindex="0" aria-label="${escape(title)}" transform="translate(${n(x)} ${n(y)})"><title>${escape(title)}</title><rect class="lh-campaign-hit" x="-${half}" y="-22" width="${half*2}" height="44" rx="4" fill="transparent"/><rect class="lh-campaign-badge-outline" x="-${half-3}" y="${wide?-20:-10}" width="${half*2-6}" height="${wide?40:20}" rx="4" fill="#15231f" stroke="${color}" stroke-width="1"/><text y="${wide?-5:3}" text-anchor="middle" fill="${color}" font-size="${wide?9:10}" font-family="'IBM Plex Mono',Consolas,monospace" pointer-events="none">${symbol} ${stateMark}${wide?` · ${metric(affected)} km² affected`:''}</text>${wide?`<text class="lh-campaign-tract-label" y="10" text-anchor="middle" fill="${color}" font-size="8" font-family="'IBM Plex Mono',Consolas,monospace" pointer-events="none">M ${metric(area)} km² · ${metric(capital)} kg paid tissue</text>`:''}</g>`);
    if (entries.length>1) {
      const other=entries.find(e=>e.front.id!==front.id),label=`${entries.length-1} other fronts at ${site.name||'this known place'}. Open the command list to inspect every front.`;
      badges.push(`<g class="lh-campaign-badge lh-campaign-aggregate" data-campaign-inspect="${escape(other.front.id)}" data-campaign-count="${entries.length}" role="button" tabindex="0" aria-label="${escape(label)}" transform="translate(${n(x)} ${n(y+48)})"><title>${escape(label)}</title><rect class="lh-campaign-hit" x="-42" y="-22" width="84" height="44" rx="4" fill="transparent"/><rect class="lh-campaign-badge-outline" x="-40" y="-10" width="80" height="20" rx="4" fill="#15231f" stroke="#a7b7aa"/><text y="3" text-anchor="middle" fill="#c8d8c8" font-size="9" font-family="'IBM Plex Mono',Consolas,monospace" pointer-events="none">+${entries.length-1} fronts</text></g>`);
    }
  }
  for (const front of fronts.filter(f=>shown.has(f.id))) {
    const status=statusNames[front.status]||'isolated',color=colors[status],path=Array.isArray(front.supplySiteIds)?front.supplySiteIds:[];
    for (let i=1;i<path.length;i++) {
      const a=known.get(path[i-1]),b=known.get(path[i]);
      // This explicit native dependency is already projected; generic map reports may omit adjacency.
      if (!a||!b||a.id===b.id) continue;
      const title=`${front.name||'Campaign front'}: ${a.name||'known body'} to ${b.name||'known body'} supply dependency. Front ${status}. A command dependency is not territorial control.`;
      routes.push(`<path class="lh-campaign-supply-route" data-campaign-front="${escape(front.id)}" data-from="${escape(a.id)}" data-to="${escape(b.id)}" data-status="${status}" d="M ${n(a.x)} ${n(a.y)} Q ${n((a.x+b.x)/2-12)} ${n((a.y+b.y)/2-24)} ${n(b.x)} ${n(b.y)}" fill="none" stroke="${color}" stroke-width="2.5" stroke-dasharray="${status==='active'?'0':status==='withdrawn'?'2 6':'7 5'}" opacity="${status==='withdrawn'?'.35':'.85'}" pointer-events="none"><title>${escape(title)}</title></path>`);
    }
  }
  for (const [siteId, operations] of opposition) {
    const site=known.get(siteId),list=[...operations.values()],front=list.find(r=>r.front.id===campaign.selectedFrontId)?.front||list[0].front;
    const title=`Already-observed opposition at ${site.name||'known place'}: ${list.map(({operation:o})=>`${o.status||'observed'}; ${o.strengthKnown!==false&&Number.isFinite(o.groupCount)?`${o.groupCount} groups`:'total strength unknown'}; ${o.supplyKnown!==false&&typeof o.supplied==='boolean'?(o.supplied?'supplied':'supply depleted'):'supply unknown'}`).join('. ')}. No unseen departure or inferred location is shown.`;
    const x=Math.max(62,Math.min(698,site.x-66)),y=Math.max(32,Math.min(380,site.y-36));
    badges.push(`<g class="lh-campaign-badge lh-campaign-opposition" data-campaign-inspect="${escape(front.id)}" data-observed-site="${escape(siteId)}" role="button" tabindex="0" aria-label="${escape(title)}" transform="translate(${n(x)} ${n(y)})"><title>${escape(title)}</title><rect class="lh-campaign-hit" x="-59" y="-22" width="118" height="44" rx="4" fill="transparent"/><rect class="lh-campaign-badge-outline" x="-57" y="-10" width="114" height="20" rx="4" fill="#30231d" stroke="#d9ae86"/><text y="3" text-anchor="middle" fill="#e0bd9b" font-size="8" font-family="'IBM Plex Mono',Consolas,monospace" pointer-events="none">Observed: ${operations.size} ${operations.size===1?'operation':'operations'}</text></g>`);
  }
  return {routes:routes.join(''),badges:badges.join(''),legend:badges.length?'<text class="lh-campaign-map-key" x="29" y="22" fill="#b4cec1" font-size="8" font-family="\'IBM Plex Mono\',Consolas,monospace">S SUPPORT · O OBJECTIVE · ● ACTIVE · ! ISOLATED · × LOST · – WITHDRAWN</text><text x="29" y="34" fill="#9db5a7" font-size="7" font-family="\'IBM Plex Mono\',Consolas,monospace">M: SUSTAINED MAINTAINED TRACT · ONE DISPLAYED FRONT PER PLACE; +N OPENS THE LIST</text>':''};
}

/** Only the read-only, visibility-filtered network projection enters this overlay. */
export function renderBodyNetworkOverlay(sites, model) {
 if(!model?.visible)return {routes:'',marks:''};
 const map=new Map(sites.filter(t=>t.discovered||t.owned).map(t=>[t.id,t]));
 const routes=(model.flows||[]).filter(f=>map.has(f.from)&&map.has(f.to)&&f.rate>0).slice(0,48).map(f=>{
  const a=map.get(f.from),b=map.get(f.to);
  return `<path class="lh-body-flow${model.paused?' paused':''}" data-body-from="${escape(f.from)}" data-body-to="${escape(f.to)}" d="M ${n(a.x)} ${n(a.y)} Q ${n((a.x+b.x)/2)} ${n((a.y+b.y)/2-15)} ${n(b.x)} ${n(b.y)}" fill="none" stroke="#be7d70" stroke-width="${n(Math.min(4,1+Math.log10(1+f.rate)))}" opacity=".75"><title>${escape(a.name)} → ${escape(b.name)}: ${Number(f.rate).toFixed(2)} kg/s transferred. Logical supply link, not a geographic footprint.</title></path>`;
 }).join('');
 const marks=(model.sites||[]).filter(t=>map.has(t.id)&&(t.anatomy?.length||t.scars||t.origin)).map(t=>{
  const p=map.get(t.id),radius=13+Math.min(8,Math.sqrt((t.anatomy||[]).reduce((a,g)=>a+g.count,0))*2);
  const pieces=(t.anatomy||[]).slice(0,6).map((g,i)=>{const angle=i*Math.PI/3, x=p.x+Math.cos(angle)*radius,y=p.y+Math.sin(angle)*radius;
   return `<circle cx="${n(x)}" cy="${n(y)}" r="${n(Math.min(4,1.5+Math.sqrt(g.count)))}" fill="${g.id==='defense'?'#a5ad87':g.id==='circulation'?'#bf7f74':'#d1b083'}"><title>${escape(g.label)}: ${g.count} installed organs</title></circle>`;}).join('');
  return `<g class="lh-body-anatomy" data-body-site="${escape(t.id)}" pointer-events="none"><title>${escape(t.name)}: ${escape(t.activity)}. ${escape(t.vulnerability)}${t.origin?' Birthplace.':''}</title><circle cx="${n(p.x)}" cy="${n(p.y)}" r="${n(radius)}" fill="none" stroke="${t.ruined?'#c36d5b':'#a5ad87'}" opacity=".55" stroke-dasharray="${t.ruined?'2 4':'none'}"/>${pieces}${t.scars?`<path d="M ${n(p.x-radius)} ${n(p.y-4)} l 6 8 m -6 -2 l 7 -7" fill="none" stroke="#e49a77" stroke-width="2"><title>${t.scars} remembered wound or lost-branch records</title></path>`:''}${t.origin?`<circle cx="${n(p.x)}" cy="${n(p.y+radius+4)}" r="2" fill="#e8d1a4"/>`:''}</g>`;
 }).join('');
 return {routes,marks};
}

export function renderMap(state = {}) {
  const initialSites = Array.isArray(state.sites) && state.sites.length ? state.sites : fallbackSites;
  const stellar = initialSites.every(site => Number(site.act) === 5);
  const ark = state.late?.ark;
  const governments = new Map((state.governanceView?.sites || []).map(site=>[site.id,site]));
  const autonomous = site => {const government=governments.get(site.id);return government?.controllerId && government.controllerId!=='player' && ['entrusted','delegated','independent'].includes(government.status) ? government : null;};
  const maxCoord = Math.max(...initialSites.flatMap(site => [Number(site.x) || 0, Number(site.y) || 0]));
  const sites = initialSites.map((site, i) => {
    const fallback = fallbackSites[i % fallbackSites.length];
    const hasPosition = Number.isFinite(Number(site.x)) && Number.isFinite(Number(site.y));
    const x = hasPosition ? Number(site.x) * (maxCoord <= 1 ? 760 : maxCoord <= 100 ? 7.6 : 1) : fallback.x;
    const y = hasPosition ? Number(site.y) * (maxCoord <= 1 ? 460 : maxCoord <= 100 ? 4.6 : 1) : fallback.y;
    return { ...site, x: Math.max(52, Math.min(708, x)), y: Math.max(57, Math.min(391, y)), discovered: Boolean(site.discovered || site.owned) };
  });
  const selected = state.selectedSite?.id || state.selectedSite;
  const campaign = renderCampaignMapOverlay(sites, state.presentation?.partial ? null : state.campaignTheatersView);
  const biological = renderBodyNetworkOverlay(sites, state.presentation?.partial ? null : state.campaignBodyHistoryView);
  let contours = '';
  for (const [cx, cy, rx, ry, phase] of (stellar ? [] : [[140, 117, 143, 100, .8], [550, 123, 205, 142, 2.1], [442, 366, 234, 118, 3], [38, 390, 160, 174, 1.1]])) {
    for (let i = 0; i < 11; i++) {
      const scale = 1 - i * .073;
      contours += `<path d="${contour(cx, cy, rx * scale, ry * scale, phase + i * .025)}" fill="${i === 0 ? '#45513b' : 'none'}" fill-opacity=".09" stroke="#87906b" stroke-width="${i % 4 === 0 ? '.8' : '.5'}" stroke-opacity="${i % 4 === 0 ? '.2' : '.1'}"/>`;
    }
  }
  const rng = random(561103);
  let terrain = '';
  for (let i = 0; i < 180; i++) {
    const x = 25 + rng() * 710;
    const y = 25 + rng() * 410;
    terrain += stellar
      ? `<circle cx="${n(x)}" cy="${n(y)}" r="${n(.3+rng()*.8)}" fill="#c3d4c1" opacity="${n(.08+rng()*.28)}"/>`
      : `<path d="M ${n(x)} ${n(y)} l ${n(rng() * 3 - 1.5)} ${n(rng() * 2 + 1)}" stroke="#839271" stroke-width=".7" opacity=".15"/>`;
  }
  if(stellar)contours=`<g class="lh-stellar-outline" fill="none" stroke="#819eaa" stroke-width=".6" opacity=".13"><ellipse cx="379" cy="232" rx="337" ry="160" transform="rotate(-12 379 232)"/><ellipse cx="379" cy="232" rx="286" ry="118" transform="rotate(-12 379 232)"/><path d="M26 230H734M380 29V426" stroke-dasharray="1 10"/></g>`;

  const connections = [];
  const seen = new Set();
  const siteIndex = new Map(sites.map((site, i) => [site.id, i]));
  const hasTopology = sites.some(site => Array.isArray(site.neighbors) || Array.isArray(site.connections));
  for (let i = 0; i < sites.length; i++) {
    // An explicit empty adjacency list means isolation. Only decorative fallback maps infer routes.
    const neighborIds = Array.isArray(sites[i].neighbors) ? sites[i].neighbors : Array.isArray(sites[i].connections) ? sites[i].connections : [];
    const adjacent = hasTopology
      ? neighborIds.map(id => siteIndex.get(id)).filter(j => j !== undefined && j !== i)
      : sites.map((site, j) => ({ j, distance: Math.hypot(site.x - sites[i].x, site.y - sites[i].y) })).filter(item => item.j !== i).sort((a, b) => a.distance - b.distance).slice(0, 2).map(item => item.j);
    for (const j of adjacent) {
      const key = [i, j].sort((a, b) => a - b).join('-');
      if (seen.has(key)) continue;
      seen.add(key);
      const a = sites[i];
      const b = sites[j];
      const bothOwned = a.owned && b.owned && !autonomous(a) && !autonomous(b);
      const bothSibling = a.owner === 'sibling' && b.owner === 'sibling';
      const known = a.discovered && b.discovered;
      connections.push(`<path class="lh-map-route" data-from="${escape(a.id)}" data-to="${escape(b.id)}" d="M ${n(a.x)} ${n(a.y)} Q ${n((a.x + b.x) / 2 + 12)} ${n((a.y + b.y) / 2 - 16)} ${n(b.x)} ${n(b.y)}" fill="none" stroke="${bothOwned ? '#c1cd8e' : bothSibling ? '#c5a17d' : stellar ? '#9ab2bb' : '#a5b080'}" stroke-width="${bothOwned || bothSibling ? '1.25' : '.75'}" stroke-dasharray="${bothOwned || bothSibling ? '0' : '3 6'}" opacity="${bothOwned || bothSibling ? '.55' : known ? '.28' : '.1'}"/>`);
    }
  }

  const developmentRoutes=(state.regionalDevelopmentView?.connections||[]).map(c=>{const a=sites.find(x=>x.id===c.fromId),b=sites.find(x=>x.id===c.toId);if(!a?.discovered||!b?.discovered)return '';const color=c.status==='operating'?'#89c5bc':c.status==='building'?'#d6ca84':'#cf9279';return `<path class="lh-regional-service-route" data-project="${escape(c.projectId)}" data-status="${escape(c.status)}" d="M${n(a.x)} ${n(a.y)}Q${n((a.x+b.x)/2-10)} ${n((a.y+b.y)/2+20)} ${n(b.x)} ${n(b.y)}" stroke="${color}" stroke-width="3" stroke-dasharray="${c.status==='operating'?'0':'5 5'}" fill="none" opacity=".75"><title>${escape(c.name)}: ${escape(c.status)}${c.reason?'. '+escape(c.reason):''}</title></path>`;}).join('');
  const nodes = sites.map((site, i) => {
    const active = site.id === selected;
    const development=site.discovered?(state.regionalDevelopmentView?.regions||[]).find(r=>r.siteId===site.id):null;
    const distress=development&&(development.shortage>.12||development.infrastructure<.7)?`<circle cx="${n(site.x)}" cy="${n(site.y)}" r="25" fill="none" stroke="#cc9474" stroke-width="1" stroke-dasharray="2 3"><title>${escape(site.name)}: food ${Math.round(development.food*100)}%, water ${Math.round(development.water*100)}%, infrastructure ${Math.round(development.infrastructure*100)}%</title></circle>`:'';
    const x = n(site.x);
    const y = n(site.y);
    const name = site.discovered ? escape(site.name || `Growth ${i + 1}`) : 'UNEXPLORED';
    const rival = site.owner === 'sibling' && site.discovered;
    const government = site.discovered ? autonomous(site) : null;
    const color = government ? government.status==='independent' ? '#c3b7db' : '#acc9c2' : site.owned ? '#c8d7a1' : rival ? '#d8b48e' : site.discovered ? stellar ? '#b3c8cd' : '#aaa999' : '#586153';
    const stationaryArk = site.discovered && (bounded(site.organs?.ark)>0 || ark?.built && !ark.voyage && ark.location === site.id);
    const structures = site.discovered && Array.isArray(site.structures) ? site.structures : [];
    const structureNames = { thinking_network:'Continental thinking network', crown_array:'Collecting crown array', living_transit:'Living transit system', orbital_nursery:'Planetary nursery' };
    const structureMarks = structures.slice(0,4).map((structure,j)=>{
      const id=typeof structure==='string'?structure:structure.id, angle=(-140+j*40)*Math.PI/180, sx=Math.cos(angle)*27,sy=Math.sin(angle)*27;
      const glyph=id==='thinking_network'?'<circle r="3"/><path d="M-6 0H6M0-6V6"/>':id==='crown_array'?'<path d="M-5 4V-3L0 1L5-3V4Z"/>':id==='living_transit'?'<path d="M-5-4L5 4M-5 4L5-4"/><circle r="2"/>':'<ellipse rx="4" ry="6"/><circle r="1.5"/>';
      return `<g data-structure="${escape(id)}" transform="translate(${n(sx)} ${n(sy)})" fill="#152019" stroke="#c4d3a2" stroke-width=".8"><title>${escape(structureNames[id]||id)}</title>${glyph}</g>`;
    }).join('');
    const labelY = site.y < 360 ? site.y + 35 : site.y - 29;
    const symbol = site.owned
      ? `<path d="M 0 -8 C -8 -5 -7 6 0 9 C 7 4 7 -4 0 -8 Z M 0 -5 V 6 M 0 0 L -4 -3 M 0 3 L 4 0" fill="none" stroke="${color}" stroke-width="1.2"/>`
      : rival
        ? `<path d="M-2 8C-12 2-10-7-3-9Q2-1-2 8ZM2 8C12 2 10-7 3-9Q-2-1 2 8Z" fill="none" stroke="${color}" stroke-width="1.1"/>`
      : site.discovered
        ? stellar ? `<circle r="6" fill="#19252b" stroke="${color}" stroke-width="1"/><ellipse rx="10" ry="3" transform="rotate(-25)" fill="none" stroke="${color}" stroke-width=".7"/>` : `<path d="M 0 -6 L 6 0 L 0 6 L -6 0 Z" fill="#20271c" stroke="${color}" stroke-width="1.1"/><circle r="1.5" fill="${color}"/>`
        : `<circle r="2.5" fill="${color}"/><circle r="8" fill="none" stroke="${color}" stroke-width=".7" stroke-dasharray="1 3"/>`;
    const status = [government?`${government.controllerName}'s ${government.status==='independent'?'independent':'entrusted'} territory`:rival?`${state.sibling?.name||'Bracken'}'s territory`:site.owned?'Your rooted territory':'',stationaryArk?'Living ark here':'',...structures.map(item=>structureNames[typeof item==='string'?item:item.id]||'Built infrastructure')].filter(Boolean).join('; ');
    return `<g class="lh-map-site${active ? ' is-selected' : ''}${site.owned && !government ? ' is-owned' : ''}${government?' is-autonomous':''}${rival?' is-sibling':''}" role="button" tabindex="0" data-site="${escape(site.id)}" aria-label="Select ${site.discovered ? escape(site.name) : 'unexplored location'}${status?'. '+escape(status):''}" aria-pressed="${active}">
      ${distress}<circle cx="${x}" cy="${y}" r="29" fill="transparent"/>
      ${government ? `<circle cx="${x}" cy="${y}" r="28" fill="${color}" fill-opacity=".06" stroke="${color}" stroke-width=".5" stroke-dasharray="1 4"/>` : site.owned ? `<circle cx="${x}" cy="${y}" r="47" fill="url(#lh-map-aura)"/>` : ''}
      <circle class="lh-map-focus-ring" cx="${x}" cy="${y}" r="22" fill="none" stroke="${active ? '#c8d7a1' : color}" stroke-width=".75" stroke-opacity="${active ? '.8' : '.2'}" stroke-dasharray="${active ? '2 3' : '0'}"/>
      <circle cx="${x}" cy="${y}" r="15" fill="#151c15" stroke="${color}" stroke-width="${site.owned ? '1' : '.6'}" stroke-opacity="${site.discovered ? '.7' : '.3'}"/>
      <g transform="translate(${x} ${y})">${symbol}${structureMarks}${stationaryArk?`<g data-ark="${escape(site.id)}" transform="translate(29 13)" fill="#162119" stroke="#e1d3a3" stroke-width=".9"><title>Living ark at ${escape(site.name)}</title><path d="M-8 0Q0-11 8 0L0 7Z M-8 0L-12 5L0 3L12 5L8 0"/></g>`:''}</g>
      <text x="${x}" y="${n(labelY)}" text-anchor="middle" fill="${color}" font-size="${site.discovered ? '11' : '8'}" font-family="'IBM Plex Mono', Consolas, monospace" letter-spacing="${site.discovered ? '.25' : '1.8'}" paint-order="stroke" stroke="#101710" stroke-width="4" stroke-linejoin="round">${name}</text>
      ${site.owned || rival ? `<text x="${x}" y="${n(labelY + 15)}" text-anchor="middle" fill="${government?color:rival?'#b69677':'#82976b'}" font-size="7" font-family="'IBM Plex Mono', Consolas, monospace" letter-spacing="${government?'.6':'2'}">${government?escape(`${government.controllerName} · ${government.status==='independent'?'FREE':'ENTRUSTED'}`.toUpperCase()):rival?escape((state.sibling?.name||'Bracken').toUpperCase()):'ROOTED'}</text>` : ''}
    </g>`;
  }).join('');

  let voyage = '';
  if(ark?.built && ark.voyage){
    const from=sites.find(site=>site.id===ark.voyage.from),to=sites.find(site=>site.id===ark.voyage.to),t=bounded(Number(ark.voyage.progress)/Math.max(.001,Number(ark.voyage.duration)||1),1);
    if(from&&to){
      const cx=(from.x+to.x)/2+12,cy=(from.y+to.y)/2-16,px=(1-t)**2*from.x+2*(1-t)*t*cx+t*t*to.x,py=(1-t)**2*from.y+2*(1-t)*t*cy+t*t*to.y;
      voyage=`<g class="lh-ark-voyage" aria-label="Living ark travelling from ${escape(from.name)} to ${escape(to.name)}, ${Math.floor(t*100)} percent complete"><path d="M${n(from.x)} ${n(from.y)}Q${n(cx)} ${n(cy)} ${n(to.x)} ${n(to.y)}" fill="none" stroke="#dfd0a0" stroke-width="1.6" stroke-dasharray="2 5" opacity=".6"/><g transform="translate(${n(px)} ${n(py)})" fill="#1d2720" stroke="#efdfaf" stroke-width="1.1"><path d="M-9 0Q0-12 9 0L0 8Z M-9 0L-14 5L0 3L14 5L9 0"/></g></g>`;
    }else voyage=`<text class="lh-ark-voyage" x="29" y="30" fill="#d6c99d" font-size="9" font-family="'IBM Plex Mono',Consolas,monospace">ARK IN TRANSIT · ${Math.floor(t*100)}%</text>`;
  }

  // Use the observed view only: hidden enemy bodies must not become map intelligence.
  const observed = state.forceView?.groups || [];
  const forcePositions = new Map();
  let beyondMap = 0;
  const pointOnRoute = travel => {
    const from=sites.find(site=>site.id===travel.from),to=sites.find(site=>site.id===travel.to);
    if(!from||!to)return null;
    const t=bounded(Number(travel.progress)/Math.max(.001,Number(travel.duration)||1),1),cx=(from.x+to.x)/2+12,cy=(from.y+to.y)/2-16;
    return {x:(1-t)**2*from.x+2*(1-t)*t*cx+t*t*to.x,y:(1-t)**2*from.y+2*(1-t)*t*cy+t*t*to.y,travelling:true};
  };
  for(const group of observed){
    const location=group.location||{};
    let point=null;
    if(location.kind==='site')point=sites.find(site=>site.id===location.siteId);
    else if(location.kind==='travel')point=pointOnRoute(location);
    else if(location.kind==='ark'&&ark?.built)point=ark.voyage?pointOnRoute(ark.voyage):sites.find(site=>site.id===ark.location);
    if(!point){if(location.kind==='travel'||location.kind==='ark'&&ark?.voyage)beyondMap+=Number(group.count)||1;continue;}
    const key=`${n(point.x)}:${n(point.y)}:${group.actorId}:${location.kind}`;
    const mark=forcePositions.get(key)||{...point,player:group.player,names:[],count:0,kind:location.kind};
    mark.count+=Number(group.count)||1;mark.names.push(group.name||'Living group');forcePositions.set(key,mark);
  }
  const forceMarks=[...forcePositions.values()].map(mark=>{
    const x=n(mark.x+(mark.travelling?0:mark.kind==='ark'?40:29)),y=n(mark.y+(mark.travelling?-14:mark.kind==='ark'?18:-20)),color=mark.player?'#b5d9d2':'#deb48c';
    return `<g class="lh-force-marker" data-force-location="${escape(mark.kind)}" aria-label="${escape(mark.names.join(', '))}. ${mark.count} bodies${mark.travelling?' in transit':''}"><title>${escape(mark.names.join(', '))} · ${mark.count} bodies${mark.travelling?' in transit':''}</title><rect x="${n(Number(x)-12)}" y="${n(Number(y)-8)}" width="24" height="16" rx="3" fill="#172522" stroke="${color}" stroke-width=".8"/><text x="${x}" y="${n(Number(y)+3)}" text-anchor="middle" fill="${color}" font-size="9" font-family="'IBM Plex Mono',Consolas,monospace">${mark.count}</text></g>`;
  }).join('');
  const operationMarks=(state.forceView?.operations||[]).filter(operation=>!['complete','completed','failed','withdrawn','cancelled','won','lost'].includes(operation.status||operation.phase)).map(operation=>{
    const target=sites.find(site=>site.id===(operation.targetId||operation.siteId));if(!target)return '';
    return `<g class="lh-operation-marker" data-operation="${escape(operation.id)}"><title>${escape(operation.actorName||'Observed force')}: ${escape(operation.name||operation.kind||'Operation')} at ${escape(target.name)}</title><circle cx="${n(target.x)}" cy="${n(target.y)}" r="35" fill="none" stroke="${operation.actorId==='player'?'#91b9ae':'#d6a67d'}" stroke-width="1.1" stroke-dasharray="5 5" opacity=".8"/></g>`;
  }).join('');

  return `<svg class="lh-map${stellar?' lh-stellar-map':''}" viewBox="0 0 760 460" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="${stellar?'The stellar destinations':'The surrounding lands'}. Select a location to inspect it.">
    <defs><radialGradient id="lh-map-bg"><stop stop-color="${stellar?'#1b2930':'#1d291e'}"/><stop offset="1" stop-color="${stellar?'#10191e':'#111811'}"/></radialGradient><radialGradient id="lh-map-aura"><stop stop-color="#c5d38c" stop-opacity=".17"/><stop offset="1" stop-color="#c5d38c" stop-opacity="0"/></radialGradient><clipPath id="lh-map-clip"><rect width="760" height="460" rx="4"/></clipPath></defs>
    <style>.lh-map-site{cursor:pointer;outline:none}.lh-map-site:hover .lh-map-focus-ring,.lh-map-site:focus .lh-map-focus-ring{stroke:#e1e7b8;stroke-opacity:1;stroke-width:1.4}.lh-map-site:hover text,.lh-map-site:focus text{fill:#e1e7b8}.lh-campaign-badge{cursor:pointer;outline:none}.lh-campaign-badge:hover .lh-campaign-badge-outline,.lh-campaign-badge:focus .lh-campaign-badge-outline{stroke:#f1f3c6;stroke-width:2}.lh-campaign-badge:focus .lh-campaign-hit{stroke:#f1f3c6;stroke-width:1}</style>
    <g clip-path="url(#lh-map-clip)">
      <rect width="760" height="460" fill="url(#lh-map-bg)"/>
      <g>${contours}${terrain}</g>
      ${stellar?'':`<path d="M 0 228 C 91 208 142 259 223 238 S 356 142 429 176 S 576 251 660 212 S 718 200 760 187" fill="none" stroke="#789598" stroke-opacity=".09" stroke-width="13"/><path d="M 0 228 C 91 208 142 259 223 238 S 356 142 429 176 S 576 251 660 212 S 718 200 760 187" fill="none" stroke="#7a9190" stroke-opacity=".19" stroke-width=".8"/>`}
      <g>${connections.join('')}${developmentRoutes}${campaign.routes}${biological.routes}</g>
      <g>${operationMarks}${nodes}${biological.marks}</g>
      ${voyage}
      <g style="pointer-events:none">${forceMarks}</g>
      <g class="lh-campaign-overlay">${campaign.badges}${campaign.legend}</g>
      ${beyondMap?`<text x="29" y="450" fill="#a3c2b8" font-size="8" font-family="'IBM Plex Mono',Consolas,monospace">${beyondMap} BODIES TRAVELLING BEYOND THIS MAP</text>`:''}
      ${stellar?'':`<g fill="none" stroke="#849274" stroke-width=".6" opacity=".4"><path d="M 704 32 V 64 M 695 51 L 704 33 L 713 51 M 695 51 H 713"/><path d="M 29 411 V 417 H 99 V 411 M 64 413 V 417"/></g>`}
      <g fill="${stellar?'#90a9ac':'#849274'}" font-family="'IBM Plex Mono', Consolas, monospace" font-size="8" letter-spacing="1.5" opacity=".65">${stellar?'':`<text x="704" y="25" text-anchor="middle">N</text>`}<text x="29" y="432">${stellar?'THE INHERITED TRANSIT PATHS':'THE KNOWN WORLD'}</text><text x="731" y="432" text-anchor="end">${sites.filter(site => site.discovered).length} / ${sites.length} KNOWN LOCATIONS</text></g>
    </g>
  </svg>`;
}

const icons = {
  seed: '<path d="M12 3c-5 3-8 6-7 11s5 7 7 7c2-1 7-4 7-9S14 4 12 3Z"/><path d="M12 7v11m0-5-4-3m4 6 4-4"/>',
  feed: '<path d="M5 4c5 0 7 5 7 8v9M19 4c-5 0-7 5-7 8"/><path d="M4 3v5h5M20 3v5h-5M8 17l4 4 4-4"/>',
  feeder: '<path d="M12 21V11M12 14C4 14 3 8 5 3c5 1 8 4 7 11ZM12 14c8 0 9-6 7-11-5 1-8 4-7 11Z"/>',
  collector: '<path d="M12 21V9M12 16C7 16 4 12 4 8M12 12c5 0 8-4 8-8M12 8c-2-1-3-3-2-6"/><circle cx="4" cy="6" r="2"/><circle cx="20" cy="3" r="1.5"/>',
  senses: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  cortex: '<path d="M9 20c-3 1-5-1-5-4-3-2-2-6 0-7-1-4 4-6 6-4 0-3 4-3 4 0 3-2 6 0 6 3 3 3 2 6-1 7 0 4-3 6-6 4M12 5v15M6 9c3-1 3 2 3 3M18 8c-3 0-3 3-3 4M5 16c1-2 4-2 4 0m6 1c0-2 2-3 4-2"/>',
  shell: '<path d="M12 2 3 6v6c0 5 5 8 9 10 4-2 9-5 9-10V6l-9-4Z"/><path d="m7 8 5-2 5 2v5c0 2-2 4-5 6-3-2-5-4-5-6V8Z"/>',
  nursery: '<path d="M4 12c0-5 3-9 8-10 5 1 8 5 8 10s-3 9-8 10c-5-1-8-5-8-10Z"/><ellipse cx="9" cy="12" rx="2" ry="3"/><ellipse cx="15" cy="12" rx="2" ry="3"/>',
  heart: '<path d="M12 21S3 15 3 8c0-5 6-6 9-1 3-5 9-4 9 1 0 7-9 13-9 13Z"/><path d="M6 12h3l2-4 2 8 2-4h3"/>',
  conduit: '<path d="M5 3v5c0 3 3 4 7 4s7 1 7 4v5M19 3v5c0 3-3 4-7 4s-7 1-7 4v5"/><circle cx="12" cy="12" r="2"/>',
  body: '<path d="M12 2C8 6 6 9 7 13c1 3 4 5 5 8 1-3 4-5 5-8 1-4-1-7-5-11Z"/><path d="M12 7v14M7 11l-4-3m14 3 4-3M8 15l-5 3m13-3 5 3"/>',
  map: '<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2V5Z"/><path d="M9 3v16m6-14v16"/>',
  operations: '<circle cx="5" cy="6" r="3"/><circle cx="19" cy="18" r="3"/><path d="M8 6h7a4 4 0 0 1 0 8H9m0 0 3-3m-3 3 3 3M5 9v9h11"/>',
  discoveries: '<circle cx="12" cy="12" r="9"/><path d="m15 8-2 5-5 3 3-6 4-2Z"/><path d="M12 3V1m0 22v-2M3 12H1m22 0h-2"/>',
  relations: '<circle cx="12" cy="5" r="3"/><circle cx="5" cy="18" r="3"/><circle cx="19" cy="18" r="3"/><path d="m10 8-3 7m7-7 3 7M8 18h8"/>',
  chronicle: '<path d="M6 3h12v18H6zM3 3h3m-3 6h3m-3 6h3m-3 6h3m7-13h2m-5 4h5m-5 4h5"/>',
  settings: '<path d="m9 3 1-1h4l1 3 3 1 2-1 2 4-2 2v3l2 2-2 4-3-1-2 1-1 2h-4l-1-3-3-1-2 1-2-4 2-2v-3L2 8l2-4 3 1 2-2Z"/><circle cx="12" cy="12" r="3"/>',
  pause: '<path d="M8 5v14M16 5v14" stroke-width="2.5"/>',
  play: '<path d="m8 4 12 8-12 8V4Z"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  arrow: '<path d="M3 12h17m-6-6 6 6-6 6"/>',
  plus: '<path d="M12 4v16M4 12h16"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  close: '<path d="m5 5 14 14M19 5 5 19"/>',
  save: '<path d="M4 3h13l4 4v14H3V3h1Zm3 0v6h10V3M7 21v-8h10v8"/>',
  volume: '<path d="M4 9v6h4l5 5V4L8 9H4Zm12-2c3 3 3 7 0 10m3-13c5 4 5 12 0 16"/>',
  muted: '<path d="M4 9v6h4l5 5V4L8 9H4Zm13 0 5 6m0-6-5 6"/>',
  scout: '<path d="m12 2 4 8 6 2-6 3-4 7-3-7-7-3 7-2 3-8Z"/><circle cx="12" cy="12" r="2"/>',
  warden: '<path d="M12 2 3 6v6c0 5 5 8 9 10 4-2 9-5 9-10V6l-9-4Z"/><path d="M12 6v12m-4-8 4-3 4 3m-7 4h6"/>',
  envoy: '<path d="M4 13c0-4 3-7 8-7s8 3 8 7l-5 2-3 6-3-6-5-2ZM8 5 6 2m10 3 2-3M2 8l3 1m17-1-3 1"/><path d="M9 11h6"/>',
  solar: '<path d="M12 21V12M5 16 2 7l7 4L12 2l3 9 7-4-3 9H5Z"/><path d="m7 16 5-4 5 4"/>',
  ark: '<path d="M3 13Q12-4 21 13l-9 8-9-8Zm0 0-2 5 11-3 11 3-2-5M12 4v11"/><path d="m8 11 4 4 4-4"/>',
  worldroot: '<circle cx="12" cy="10" r="6"/><path d="M12 3v18M6 10h12M12 16l-7 6m7-6 7 6M6 7 2 5m16 2 4-2"/>',
};

const iconAliases = {
  furnace:'heart', reef:'feeder', extractor:'feed', deepcortex:'cortex',
  relay:'conduit', bulwark:'shell', carrier_gate:'conduit', mobile_nursery:'nursery',
  refinery:'feed', canopy_organ:'collector', void_nursery:'nursery',
  stellar_heart:'heart', archive:'chronicle', gatherer:'feeder', carrier:'conduit', colossus:'warden',
  thinking_network:'cortex', crown_array:'solar', living_transit:'conduit', orbital_nursery:'nursery',
};

export function icon(name, size = 20) {
  const dimension = Math.max(8, Math.min(128, Number(size) || 20));
  return `<svg class="lh-icon" width="${dimension}" height="${dimension}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${icons[name] || icons[iconAliases[name]] || icons.seed}</svg>`;
}
