/** Pure material illustrations. The footprint's polygon area equals the ellipse
 * it replaces (PI * rx * ry). Its shape is schematic, never a surveyed front.
 * No minimum visible size, timers, randomness, native writes or new state. */
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeId=value=>'spread-'+Array.from(String(value)).map(c=>c.codePointAt(0).toString(16)).join('-');
export const polygonArea=points=>{if(points.length<3)return 0;const [ox,oy]=points[0];return Math.abs(points.reduce((sum,p,i)=>{const q=points[(i+1)%points.length];return sum+(p[0]-ox)*(q[1]-oy)-(q[0]-ox)*(p[1]-oy);},0))/2;};
// Deliberately off-centre lobes and long unequal runners: not a radial flower.
const outline=[[-1.62,-.13],[-1.18,-.27],[-1.39,-.51],[-.96,-.38],[-.78,-.57],[-.89,-.86],[-.52,-.66],[-.33,-.76],[-.2,-.53],[.06,-.67],[.34,-.59],[.46,-.79],[.52,-.48],[.82,-.44],[1.21,-.72],[1.01,-.33],[1.43,-.22],[1.08,-.09],[1.64,.03],[1.08,.13],[1.27,.43],[.88,.29],[.72,.51],[.82,.83],[.5,.62],[.32,.78],[.11,.56],[-.13,.69],[-.32,.51],[-.69,.75],[-.6,.43],[-.98,.41],[-1.34,.65],[-1.15,.25],[-1.52,.27],[-1.12,.06]];
// Two corner-cutting passes round the runners without changing the area contract.
const smooth=poly=>poly.flatMap((p,i)=>{const q=poly[(i+1)%poly.length];return [[.75*p[0]+.25*q[0],.75*p[1]+.25*q[1]],[.25*p[0]+.75*q[0],.25*p[1]+.75*q[1]]];});
const rounded=smooth(smooth(outline));
const normalize=Math.sqrt(Math.PI/polygonArea(rounded));
export const SPREAD_OUTLINE=Object.freeze(rounded.map(p=>Object.freeze(p.map(v=>v*normalize))));
const points=SPREAD_OUTLINE.map(p=>p.join(',')).join(' ');
const scarOutline=SPREAD_OUTLINE.map(([x,y])=>[x,-y]);
const scarPoints=scarOutline.map(p=>p.join(',')).join(' ');
const veins='M-1.6-.13C-.9-.26-.7.18-.23.06S.53-.24 1.64.03 M-.62.1Q-.8-.28-.89-.86 M-.25.08Q-.32-.32.06-.67 M.28-.05Q.64.06.82.83 M.72-.06Q.85-.39 1.21-.72 M-.78.08Q-.83.41-1.34.65 M-.04.04Q.05.32-.13.69 M.72-.06Q1 .15 1.27.43';
const fissures='M-.85-.21Q-.47-.39-.18-.22L-.43-.02Q-.67-.01-.85-.21Z M.07.11Q.36-.12.7.03L.43.24Q.2.32.07.11Z M-.46.28Q-.25.15-.05.31L-.25.47Z';
const folds='M-1.02-.12Q-.72-.34-.45-.19 M-.71.02Q-.48-.2-.16-.07 M-.38.22Q-.13-.04.19.02 M-.05.34Q.22.12.49.18 M.39-.2Q.65-.38.88-.2 M.74.12Q.94-.02 1.11.1';
const cracks='M-1.6.13L-.91-.02-.62.19-.26-.03.14.18.56-.11 1.64-.03 M-.91-.02L-.81-.47-.51-.62 M-.62.19L-.77.63 M-.26-.03L-.12-.56 M.14.18L.32.58 M.56-.11L.8-.59 M.56-.11L.95.27 1.22.4';
export function planetarySpreadFootprint({id,x=0,y=0,rx,ry,kind='living',label=''}={}){
 if(!id||![x,y,rx,ry].every(Number.isFinite)||rx<=0||ry<=0)return '';
 const scar=kind==='scar',key=safeId(id),poly=scar?scarPoints:points;
 const defs=`<defs><clipPath id="${key}-clip"><polygon points="${poly}"/></clipPath><linearGradient id="${key}-membrane" x1="0" y1="0" x2=".65" y2="1"><stop stop-color="${scar?'#3c302b':'#50323d'}"/><stop offset=".38" stop-color="${scar?'#766054':'#b37780'}"/><stop offset=".63" stop-color="${scar?'#493b34':'#71414f'}"/><stop offset="1" stop-color="${scar?'#27292b':'#34242f'}"/></linearGradient></defs>`;
 const material=scar?`<path d="${cracks}" fill="none" stroke="#201e22" stroke-width=".095"/><path d="${cracks}" transform="translate(.018 -.024)" fill="none" stroke="#aa8c72" stroke-width=".024" opacity=".75"/><path d="M-1.1-.23L-.48-.36M.04.34L.7.4M.68-.24L1.12-.13" stroke="#bcaa91" stroke-width=".04" opacity=".4"/>`:`<path d="${veins}" fill="none" stroke="#3c2632" stroke-width=".19"/><path d="${veins}" fill="none" stroke="#c58a8d" stroke-width=".085"/><path d="${veins}" transform="translate(-.012 -.026)" fill="none" stroke="#f0c0ad" stroke-width=".018" opacity=".72"/><path d="${fissures}" fill="#211d28"/><path d="${folds}" fill="none" stroke="#d09899" stroke-width=".105"/><path d="${folds}" transform="translate(0 -.025)" fill="none" stroke="#f1c6b1" stroke-width=".022" opacity=".83"/><path d="M-.68-.36Q-.51-.43-.35-.34M.2.38Q.39.32.52.36M.72-.31L.87-.29" fill="none" stroke="#fff0d6" stroke-width=".024" opacity=".8"/>`;
 return `<g class="planet-spread-art planet-spread-${scar?'scar':'living'}" data-spread-kind="${scar?'scar':'living'}" data-equivalent-area="${Math.PI*rx*ry}" transform="translate(${x} ${y}) scale(${rx} ${ry})" pointer-events="none">${label?`<title>${esc(label)}</title>`:''}${defs}<polygon points="${poly}" fill="url(#${key}-membrane)"/><g clip-path="url(#${key}-clip)">${material}</g></g>`;
}
export function planetarySpreadVignette({id,kind='living',title,detail=''}={}){
 if(!id)return '';
 const scar=kind==='scar',heading=title||(scar?'Exhausted habitat':'Maintained living tissue');
 const strata=Array.from({length:9},(_,i)=>{const y=103+i*9;return `<path d="M-20 ${y}Q57 ${y-28} 118 ${y-7}T245 ${y-16}T380 ${y+4}" fill="none" stroke="${i%3===0?'#777363':'#424b46'}" stroke-width="${i%3===0?2:1}" opacity=".45"/>`;}).join('');
 const grit=Array.from({length:13},(_,i)=>{const x=13+(i*83)%331,y=117+(i*29)%62;return `<path d="M${x} ${y}l7-4 10 3-4 5Z" fill="${i%2?'#a49c7c':'#59635a'}" opacity=".32"/>`;}).join('');
 return `<figure class="planet-spread-vignette" data-material-impression="${scar?'scar':'living'}"><svg viewBox="0 0 360 188" role="img" aria-label="${esc(heading)}; enlarged material impression, not a geographic view"><rect width="360" height="188" rx="12" fill="#15242a"/><path d="M0 132Q63 99 125 137T241 129T360 141V188H0Z" fill="#293132"/>${strata}${grit}<path d="M21 145L80 120 121 142 170 122 222 144 280 117 340 140" fill="none" stroke="#111b20" stroke-width="3" opacity=".6"/><polygon points="${points}" transform="translate(183 108) scale(96 57)" fill="#0b151b" opacity=".75"/>${planetarySpreadFootprint({id:id+'-detail',x:180,y:86,rx:93,ry:61,kind,label:heading})}</svg><figcaption><strong>${esc(heading)}</strong>${detail?`<span>${esc(detail)}</span>`:''}<small>Enlarged material impression—not geographic coverage, a surveyed boundary or additional anatomy.${scar?' Exhaustion may include feeding and other recorded habitat destruction.':''}</small></figcaption></figure>`;
}

/** Authored illustrative partitions. Bounds are neither administrative borders
 * nor native front positions. Current amounts alone determine the filled share. */
export const GEOGRAPHIC_REGION_BOUNDS=Object.freeze({
 'domain:europe':[[-25,35,60,85]],'domain:africa':[[-20,-36,55,36]],'domain:asia':[[60,-12,180,85],[35,-12,60,40]],
 'domain:north_america':[[-180,8,-45,85]],'domain:south_america':[[-84,-58,-32,13]],'domain:oceania':[[110,-50,180,0]],'domain:antarctica':[[-180,-90,180,-60]],'domain:ocean':[[-180,-60,180,85]],
 eu_atlantic:[[-25,35,3,65]],eu_central:[[3,35,22,65]],eu_eastern:[[22,35,60,85]],
 af_north:[[-20,19,55,36]],af_west:[[-20,-4,14,19]],af_central:[[14,-12,31,19]],af_east_south:[[-20,-36,55,-12],[31,-12,55,19]],
 as_west:[[35,5,65,40]],as_south:[[65,5,94,35]],as_china:[[94,20,125,45]],as_northeast:[[125,20,180,55]],as_southeast:[[94,-12,130,20]],as_north:[[35,40,94,85],[94,45,125,85],[125,55,180,85]],
 na_northern:[[-180,49,-45,85]],na_us:[[-130,26,-60,49]],na_mexico:[[-118,8,-60,26]],
 sa_amazon:[[-66,-25,-32,13]],sa_andes:[[-84,-25,-66,13]],sa_southern:[[-84,-58,-32,-25]],
 oc_australia:[[110,-45,155,-10]],oc_pacific:[[130,-10,180,0],[155,-50,180,-10]],an_refuges:[[-180,-90,180,-60]],
 ocn_n_atlantic:[[-80,0,20,72]],ocn_s_atlantic:[[-70,-60,20,0]],ocn_n_pacific:[[-180,0,-80,72],[120,0,180,72]],ocn_s_pacific:[[-180,-60,-70,0],[145,-60,180,0]],ocn_indian:[[20,-60,145,20]],ocn_southern:[[-180,-72,180,-60]],
});
const clipEdge=(poly,value)=>{
 if(!poly.length)return [];const output=[];
 for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],va=value(a),vb=value(b),ia=va>=0,ib=vb>=0;if(ia)output.push(a);if(ia!==ib){const t=va/(va-vb);output.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);}}
 return output;
};
const clipBox=(poly,[left,top,right,bottom])=>[p=>p[0]-left,p=>right-p[0],p=>p[1]-top,p=>bottom-p[1]].reduce((p,f)=>clipEdge(p,f),poly);
const pathOf=polygons=>polygons.filter(p=>p.length>2).map(poly=>'M'+poly.map(p=>p.map(v=>Number(v.toFixed(12))).join(' ')).join('L')+'Z').join('');
const totalArea=polys=>polys.reduce((n,p)=>n+polygonArea(p),0);
const boundsOf=polys=>{const p=polys.flat();return p.length?[Math.min(...p.map(p=>p[0])),Math.min(...p.map(p=>p[1])),Math.max(...p.map(p=>p[0])),Math.max(...p.map(p=>p[1]))]:null;};
export function geographicRegionGeometry(region,coastlines,project){
 if(!region||!Number.isFinite(region.longitude)||!Number.isFinite(region.latitude))return null;
 let boxes=GEOGRAPHIC_REGION_BOUNDS[region.id];
 if(!boxes){const area=Number(region.areaKm2||region.initialAreaKm2);if(!(area>0))return null;const half=Math.sqrt(area)/222.64,wide=half/Math.max(.15,Math.cos(region.latitude*Math.PI/180));boxes=[[Math.max(-180,region.longitude-wide),Math.max(-90,region.latitude-half),Math.min(180,region.longitude+wide),Math.min(90,region.latitude+half)]];}
 const ocean=region.id==='domain:ocean'||String(region.id).startsWith('ocn_');
 // A continental partition must not borrow an adjacent continent's coast.
 const group=String(region.id).replace(/^domain:/,'');
 const indices=group==='africa'||group.startsWith('af_')?[2,18]:group==='europe'||group.startsWith('eu_')?[3,9,10,11]:group==='asia'||group.startsWith('as_')?[3,12,13,14,15,16,17,19,20,21,22,23,24]:group==='north_america'||group.startsWith('na_')?[0,5,25,26,27]:group==='south_america'||group.startsWith('sa_')?[1,28]:group==='oceania'||group.startsWith('oc_')?[4,6,7,29,30]:group==='antarctica'||group==='an_refuges'?[8]:null;
 const selectedCoasts=indices&&!ocean?indices.map(i=>coastlines[i]).filter(Boolean):coastlines;
 const rects=boxes.map(([a,b,c,d])=>[[a,b],[c,b],[c,d],[a,d]].map(p=>project(...p))),land=[];
 for(const [a,b,c,d]of boxes)for(const coast of selectedCoasts){const p=clipBox(coast,[a,b,c,d]);if(p.length>2&&polygonArea(p)>1e-12)land.push(p.map(p=>project(...p)));}
 const polygons=ocean?rects:land,bounds=boundsOf(polygons);if(!bounds)return null;
 const area=Math.max(0,totalArea(polygons)-(ocean?totalArea(land):0));if(!(area>0))return null;
 return {polygons,holes:ocean?land:[],bounds,area,ocean};
}
// Eight softly staggered strips form a coherent irregular progression boundary.
// A bisection conserves the requested share of the coarse mask (not geographic
// square kilometres): an early .001 km² seed never fills a continent.
export function geographicCoverage(geometry,fraction){
 const f=Math.max(0,Math.min(1,Number(fraction)||0));if(!geometry||!f)return {polygons:[],area:0,fraction:f};
 if(f===1)return {polygons:geometry.polygons,area:geometry.area,fraction:f};
 const [left,top,right,bottom]=geometry.bounds,w=right-left,h=bottom-top;
 const cuts=Array.from({length:33},(_,i)=>({y:top+h*i/32,offset:Math.sin(i*.42)*w*.06+Math.sin(i*.93)*w*.018}));
 // Preclip each band once per request; bisection only moves its final edge.
 const bands=polys=>cuts.slice(0,-1).flatMap((a,i)=>{const b=cuts[i+1],slope=(b.offset-a.offset)/(b.y-a.y);return polys.map(poly=>({poly:clipBox(poly,[left,a.y,right,b.y]),a,slope})).filter(b=>b.poly.length>2);});
 const landBands=bands(geometry.polygons),holeBands=bands(geometry.holes);
 const slice=(bands,cut)=>bands.map(({poly,a,slope})=>clipEdge(poly,p=>cut+a.offset+slope*(p[1]-a.y)-p[0])).filter(p=>p.length>2);
 // Measure clipped area without allocating candidate polygons at each search
 // iteration. Only the final accepted display geometry is materialized.
 const cutArea=(bands,cut)=>{let total=0;for(const {poly,a,slope}of bands){
  const ox=poly[0][0],oy=poly[0][1];let firstX=0,firstY=0,lastX=0,lastY=0,sum=0,count=0;
  const append=(x,y)=>{x-=ox;y-=oy;if(count)sum+=lastX*y-x*lastY;else{firstX=x;firstY=y;}lastX=x;lastY=y;count++;};
  for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length],vp=cut+a.offset+slope*(p[1]-a.y)-p[0],vq=cut+a.offset+slope*(q[1]-a.y)-q[0];
   if(vp>=0)append(p[0],p[1]);if((vp>=0)!==(vq>=0)){const t=vp/(vp-vq);append(p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1]));}
  }if(count>2)total+=Math.abs(sum+lastX*firstY-firstX*lastY)/2;
 }return total;};
 let lo=left-w*.15,hi=right+w*.15;for(let i=0;i<48;i++){const mid=(lo+hi)/2,a=cutArea(landBands,mid)-cutArea(holeBands,mid);if(a<geometry.area*f)lo=mid;else hi=mid;}
 const polygons=slice(landBands,(lo+hi)/2),area=totalArea(polygons)-totalArea(slice(holeBands,(lo+hi)/2));
 return {polygons,area,fraction:f};
}
const ORGANIC_SURFACE=(()=>{
 const veins='M-12 82C13 69 6 48 34 45S53 18 72 12S88 7 110-5 M34 45C47 51 48 69 68 75S89 79 110 96 M12 68C26 76 22 95 34 110 M54 28C70 36 81 28 107 38 M54 65C43 75 49 93 58 112 M25 49C17 32 27 20 12-8';
 const secondary='M4 28C18 30 22 36 28 43M68 75Q71 57 92 55M48 51Q65 50 76 39M35 91Q13 87-5 98M75 11Q79 2 81-9M91 82Q92 68 108 64';
 const capillaries=Array.from({length:52},(_,i)=>{const sx=(i*37.3)%106-3,sy=(i*23.7)%108-4,dx=5+Math.sin(i*1.7)*4,dy=7+Math.cos(i*.8)*6;return `M${sx} ${sy}q${dx} ${dy*.2} ${dx*.7} ${dy}t${-dx*.5} ${dy*.8}m${dx*.3} ${-dy*.7}q${dx*.8} ${-dy*.2} ${dx} ${dy*.4}m${-dx*.9} ${-dy*.9}q${-dx*.6} ${dy*.1} ${-dx*.8} ${dy*.65}`;}).join(' ').replace(/-?\d+\.\d+/g,n=>String(Number(Number(n).toFixed(3))));
 const nodules=Array.from({length:19},(_,i)=>{const nx=8+(i*29)%83,ny=12+(i*41)%80,scale=.055+(i%4)*.018;return `<path d="M-6 1C-8-5-2-8 4-5C9-2 7 5 2 7C-2 8-5 5-6 1Z" transform="translate(${nx} ${ny}) rotate(${i*37}) scale(${scale})" fill="#a48486" opacity=".45"/>`;}).join('');
 return `<g><path d="${veins}" fill="none" stroke="#362e38" stroke-width="1.5" opacity=".6"/><path d="${veins}" transform="translate(-.1 -.2)" fill="none" stroke="#a08287" stroke-width=".65" stroke-linecap="round" opacity=".6"/><path d="${secondary}" fill="none" stroke="#b09795" stroke-width=".28" opacity=".5"/><path d="${capillaries}" fill="none" stroke="#3e303b" stroke-width=".65" opacity=".55"/><path d="${capillaries}" transform="translate(-.05 -.11)" fill="none" stroke="#af9192" stroke-width=".22" opacity=".65"/>${nodules}</g>`;

})();
export const geographicRenderContext=id=>({id,materialUsed:false,geometryKeys:new Map()});
export function geographicSpreadSvg({id,region,geometry,value,kind='living',controlFraction=0,contested=false,label='',context=null}={}){
 if(!id||!geometry)return '';
 const denom=Number(region?.areaKm2??region?.initialAreaKm2),fraction=denom>0&&Number.isFinite(value)?Math.max(0,Math.min(1,value/denom)):0;
 if(!fraction&&!(controlFraction>0)&&!contested)return '';
 const key=safeId(id),scar=kind==='scar',coverage=geographicCoverage(geometry,fraction),d=pathOf(coverage.polygons),outline=pathOf(geometry.polygons),holes=pathOf(geometry.holes),[x,y,r,b]=geometry.bounds;
 const priorGeometryKey=context?.geometryKeys.get(geometry),geometryKey=priorGeometryKey||key;
 if(context&&!priorGeometryKey)context.geometryKeys.set(geometry,geometryKey);
 const mask=priorGeometryKey?'':`<path id="${geometryKey}-outline" d="${outline}"/><mask id="${geometryKey}-mask" maskUnits="userSpaceOnUse" x="${x}" y="${y}" width="${r-x}" height="${b-y}"><use href="#${geometryKey}-outline" fill="white"/>${holes?`<path d="${holes}" fill="black"/>`:''}</mask>`;

 const texture=scar?`<rect width="16" height="16" fill="#564b44"/><path d="M-2 12L5 6 11 9 18 3M5 6L3-1M11 9L9 18" fill="none" stroke="#262629" stroke-width="2"/><path d="M-1 13L5 7 11 10 18 4" fill="none" stroke="#9f8b74" stroke-width=".65"/>`:`<rect width="64" height="64" fill="#6c4350"/><path d="M-8 51C9 40 4 20 29 21S44 2 70-4M29 21C25 38 49 40 69 52M9 40Q28 49 22 69" fill="none" stroke="#2b242c" stroke-width="13"/><path d="M-8 48C9 37 4 17 29 18S44-1 70-7M29 18C25 35 49 37 69 49M9 37Q28 46 22 66" fill="none" stroke="#a6747c" stroke-width="8"/><path d="M-8 45C9 34 4 14 29 15S44-4 70-10M29 15C25 32 49 34 69 46" fill="none" stroke="#dba79f" stroke-width="1.3"/><path d="M38 51Q50 45 58 55L46 61Z M3 5Q12 0 18 8L10 14Z" fill="#2d242c"/><path d="M40 50Q50 43 58 53M3 4Q12-1 18 6M36 29Q42 25 50 31" fill="none" stroke="#bf8c8f" stroke-width="2"/><path d="M17 28Q25 28 34 39M40 11Q48 19 62 15M34 58Q43 62 48 70" fill="none" stroke="#d1a393" stroke-width=".8"/>`;
 const width=r-x,height=b-y;
 // Fine non-repeating surface infestation: branching capillaries and subtle
 // grain, not continent-sized organs. Clipping, not decoration, owns area.
 const surfaceKey=context?safeId(context.id)+'-surface':key+'-surface';
 const emitSurface=!scar&&(!context||!context.materialUsed);
 if(emitSurface&&context)context.materialUsed=true;
 const surfaceDef=emitSurface?`<g id="${surfaceKey}">${ORGANIC_SURFACE}</g>`:'';
 const organic=`<use href="#${surfaceKey}" transform="translate(${x} ${y}) scale(${width/100} ${height/100})"/>`;
 const anatomyDefs=`<linearGradient id="${key}-flesh" x2=".9" y2="1"><stop stop-color="#39343b"/><stop offset=".35" stop-color="#775c67"/><stop offset=".62" stop-color="#594651"/><stop offset="1" stop-color="#343039"/></linearGradient><radialGradient id="${key}-nodule" cx=".3" cy=".25" r=".75"><stop stop-color="#ddb3a6"/><stop offset=".3" stop-color="#b48187"/><stop offset=".68" stop-color="#78505f"/><stop offset="1" stop-color="#382c38"/></radialGradient><path id="${key}-fill" d="${d}"/><clipPath id="${key}-coverage"><use href="#${key}-fill"/></clipPath>`;
 return `<g class="planet-geographic-spread" data-region-mask="${esc(region.id)}" data-mask-kind="${geometry.ocean?'ocean':'land'}" data-area-km2="${Number.isFinite(value)?value:0}" data-coverage-fraction="${fraction}" data-mask-area="${geometry.area}" data-fill-area="${coverage.area}"><title>${esc(label)}</title><defs>${mask}${anatomyDefs}${surfaceDef}<pattern id="${key}-material" patternUnits="userSpaceOnUse" width="${scar?16:64}" height="${scar?16:64}">${texture}</pattern><pattern id="${key}-contested" patternUnits="userSpaceOnUse" width="8" height="8"><path d="M-2 8L8-2M6 10L10 6" stroke="#f5b479" stroke-width="1.6"/></pattern></defs><g mask="url(#${geometryKey}-mask)">${d?`<use class="planet-geographic-material ${scar?'is-scar':'is-living'}" href="#${key}-fill" fill="url(#${key}-${scar?'material':'flesh'})"/>${scar?'':`<g clip-path="url(#${key}-coverage)">${organic}</g>`}`:''}${controlFraction>0?`<use href="#${geometryKey}-outline" fill="none" stroke="#ceb679" stroke-width="1.4" stroke-dasharray="3 3" opacity=".8"/>`:''}${contested?`<use href="#${geometryKey}-outline" fill="url(#${key}-contested)" opacity=".2"/>`:''}</g></g>`;
}
export function geographicRegionZoom({id,region,geometry,value,kind='living',controlFraction=0,contested=false,label='',scarValue=0}={}){
 if(!geometry)return '';
 const context=geographicRenderContext(id+'-zoom');
 const [x,y,r,b]=geometry.bounds,pad=Math.max(r-x,b-y)*.08,viewBox=[x-pad,y-pad,r-x+pad*2,b-y+pad*2];
 return `<details class="planet-geographic-zoom"><summary>Zoom into ${esc(region.name)} · regional schematic</summary><svg viewBox="${viewBox.join(' ')}" role="img" aria-label="${esc(region.name)} enlarged regional mask, not a surveyed front"><rect x="${viewBox[0]}" y="${viewBox[1]}" width="${viewBox[2]}" height="${viewBox[3]}" fill="#10252d"/><path d="${pathOf(geometry.polygons)}" fill="${geometry.ocean?'#193944':'#384a3c'}" stroke="#809080" stroke-width=".6"/>${geometry.holes.length?`<path d="${pathOf(geometry.holes)}" fill="#384a3c"/>`:''}${scarValue>0?geographicSpreadSvg({id:id+'-zoom-scar',region,geometry,value:scarValue,kind:'scar',context,label:'Recorded exhausted ground, including feeding or scorch.'}):''}${geographicSpreadSvg({id:id+'-zoom',region,geometry,value,kind,controlFraction,contested,label,context})}</svg><p>Regional schematic: fill shows the recorded share of this coarse geographic mask. Its position and edge are illustrative—not a surveyed creep front. Gold dashes mean secured ground is recorded; orange hatching means active fighting, not its measured extent.</p></details>`;
}
