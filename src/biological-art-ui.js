import {tissueForm} from './biological-art.js';
const sheltered=new URL('./art/sheltered-body.webp',import.meta.url).href;
const invasive=new URL('./art/invasive-station-v2.webp',import.meta.url).href;
const n=v=>Math.max(0,Number(v)||0).toLocaleString('en-US');
/** Scenic material illustration is not a room census. Only explicit local
 * treatment chooses a scene; no default good/evil inference from strategy. */
export function biologicalInteriorArtwork(m) {
 const form=tissueForm(m);
 if(form==='unclassified')return '';
 const mixed=form==='mixed';
 const title=mixed?'Different lives, different treatment':form==='sheltered'?'Shelter inside an alien body':'Hostile living architecture';
 const slices=mixed?['sheltered','invasive']:[form];
 return `<figure class="biological-artwork" data-support-active="${(m.activeMinds||0)+(m.activeCohortPeople||0)>0}" data-tissue-form="${form}"><div class="biological-artwork-panorama${mixed?' biological-artwork-mixed':''}" role="img" aria-label="${title}: an illustrative material view, not a count of rooms or residents">${slices.map(kind=>`<div class="biological-artwork-slice" style="background-image:url('${kind==='sheltered'?sheltered:invasive}')"></div>`).join('')}<div class="biological-artwork-reading"><strong>${title}</strong><span>${n((m.activeMinds||0)+(m.activeCohortPeople||0))} with active support · ${n(m.suspendedPeople)} suspended</span></div></div><figcaption>Interior impression · installed anatomy and living support below.</figcaption></figure>`;
}
