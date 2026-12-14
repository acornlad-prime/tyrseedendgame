import {gameArtworkFor} from './game-art-ui.js';
import {formatMass,formatMassRate} from './physical-scale.js';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const finite=x=>Number.isFinite(x)&&x>=0;
const num=x=>finite(x)?x.toLocaleString('en-US',{maximumFractionDigits:1}):'not reported';
const rows=x=>Array.isArray(x)?x:[];
/** Physical presentation of supplied native reports; no inferred events or owners. */
export function biologicalProcessAside(kind,report={}){
 let title='',body='',account='',active=false,shape='',diagramNote='Schematic cross-section; not a mass scale or extra material.';
 if(kind==='refit'){
  if(!report.job)return '';
  const j=report.job;
  if(j.kind==='expand'){title='The feeding surface grows another layer';body='A second layer grows along the feeding surface. The old tissue keeps eating. The new layer joins it when development finishes.';}
  else if(report.form){title='A new feeding surface grows under the old one';body='The replacement grows beside the working surface. The old form keeps feeding until the new tissue is ready.';}
  else{title='The first specialized feeding surface takes shape';body='Tissue gathers around the feeding tendrils. The new surface begins feeding when this work finishes.';}
  if(report.targetName)title+=' · '+report.targetName;
  account=`${num(j.progress)} / ${num(j.duration)} supplied seconds of tissue work${finite(j.rate)?`; ${num(j.rate*100)}% current work rate`:''}.`;
  active=finite(j.rate)&&j.rate>0&&report.paused===false;
  const fraction=finite(j.progress)&&j.duration>0?Math.min(1,j.progress/j.duration):0;
  shape=`${report.form?'<path class="bio-refit-old" d="M5 15Q23 3 37 19T70 17T102 18T145 15L145 29Q122 40 104 28T69 31T36 27T5 31Z"/>':''}<path class="bio-refit-new" style="opacity:${.35+.65*fraction}" d="M5 46Q23 30 39 47T72 43T108 46T145 42L145 57Q125 69 109 57T73 61T39 60T5 61Z"/><path class="bio-refit-seams" d="M23 30L27 46M58 32L61 47M92 31L96 46M127 29L129 43"/>`;
  diagramNote=report.form?'Cross-section: existing tissue above, developing layer below. Shading follows supplied work, not extra mass.':'Cross-section: first specialized tissue developing; no old specialized layer is implied.';
 }else if(kind==='feeding'){
  const a=report.account;if(!a||!finite(a.processingRate))return '';
  title=a.processingRate>0?'The feeding surface breaks down its source':'The feeding surface is still';
  body=a.processingRate>0?`At ${report.source||'this recorded source'}, living processing tissue takes material apart. The projected rate below is recovered output after the source’s yield, not gross source removal.`:'This source is yielding no food. An open mouth is not enough; check the source and its supply.';
  account=`Projected recovered output: ${formatMassRate(a.processingRate)}.${report.limiter?' '+report.limiter:''}`;active=a.processingRate>0&&report.paused===false;
  shape='<path class="bio-feeding-wall" d="M7 8Q39 1 62 12T112 9L145 15L145 58Q112 70 88 57T35 61L7 54L18 42L8 29L24 21Z"/><path class="bio-feeding-lamellae" d="M35 13Q58 24 38 37Q64 34 46 55M65 13Q89 24 66 40Q91 38 77 58M99 13Q121 28 100 42Q124 36 117 58"/>'+(a.processingRate>0?'<path class="bio-source-fragments" d="M5 27L11 24L17 29L12 35Z M24 32L30 29L34 36L27 40Z M38 26L43 24L46 29L41 33Z"/>':'');
  diagramNote='Digestive cross-section against its finite source. Matter shapes indicate projected processing, not people or live motion.';
 }else if(kind==='perfusion'){
  if(!report.flow)return '';
  const f=report.flow,inFlight=rows(f.cohorts).reduce((sum,c)=>sum+(finite(c.amountKg)?c.amountKg:0),0);
  title='The rear body is taken apart for the front';
  body='The rear body softens into material the leading body can use. It travels through circulation before the front can take it in.';
  account=`${formatMass(inFlight)} currently in transit; ${finite(f.deliveredKg)?formatMass(f.deliveredKg):'arrival not reported'} ${finite(f.deliveredKg)?'actually arrived.':''}${finite(f.lostKg)&&f.lostKg>0?' '+formatMass(f.lostKg)+' was lost, not returned to either body.':''}`;active=inFlight>0&&report.paused===false;
  shape='<path class="bio-perfusion-wall" d="M4 15Q36 5 66 17T146 14L146 58Q113 68 81 56T4 58Z"/><path class="bio-perfusion-lumen" d="M4 30Q40 20 73 32T146 29L146 43Q111 52 78 41T4 44Z"/><path class="bio-perfusion-bands" d="M30 12Q46 35 30 61M70 17Q82 36 70 55M112 16Q126 35 112 60"/>'+(inFlight>0?'<path class="bio-perfusion-bolus" d="M61 31Q72 23 83 33Q94 36 85 43Q73 49 64 40Q55 38 61 31Z"/>':'');
  diagramNote='Circulation cross-section. The tissue bolus appears only while material is actually in transit; it is not a parcel count or arrival.';
 }else return '';
 const artwork=gameArtworkFor('process',{kind,report});
 return `<aside class="biological-process-aside${artwork?' has-game-art':''}" data-biological-process="${esc(kind)}" data-process-active="${active}">${artwork}<svg viewBox="0 0 150 70" role="img" aria-label="${esc(diagramNote)}">${shape}</svg><div><strong>${esc(title)}</strong><p>${esc(body)}</p><small>${esc(account)}${report.paused?' Time is paused.':''}</small><small class="bio-process-diagram-note">${esc(diagramNote)}</small></div></aside>`;
}
