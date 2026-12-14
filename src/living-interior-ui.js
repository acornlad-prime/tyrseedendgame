import {biologicalInteriorArtwork} from './biological-art-ui.js';
import {livingInteriorView,livingInteriorSvg} from './living-regional-scenes.js';
import {bodyCutawayPanel} from './body-cutaway-ui.js';
const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const slug=v=>[...String(v??'')].map(c=>c.codePointAt(0).toString(16)).join('-');
const number=v=>Number.isFinite(v)?v.toLocaleString('en-US'):'Not measured';
/** Pure resolution: a selection belongs to one actual local interior only. */
export function resolveInteriorSelection(model,requested,siteId){
 return {siteId,sceneId:requested?.siteId===siteId&&model?.scenes?.some(scene=>scene.id===requested.sceneId)?requested.sceneId:'overview'};
}
/** One illustration at a time. The caller retains only returned UI selection;
 * this projection never changes anatomy, population, simulation or save data. */
export function livingInteriorPanel(state,view,requested={}){
 const siteId=state.selectedSite,model=livingInteriorView(state,view,siteId),selection=resolveInteriorSelection(model,requested,siteId),scene=model?.scenes.find(scene=>scene.id===selection.sceneId);
 const selector=model?.scenes.length?`<div class="interior-scene-selector"><label for="interior-scene-choice">Inspect this interior</label><select id="interior-scene-choice" data-interior-choice="true" aria-controls="interior-scene-content"><option value="overview"${!scene?' selected':''}>Cutaway overview</option>${model.scenes.map(s=>`<option value="${escape(s.id)}"${scene?.id===s.id?' selected':''}>${escape(s.name)}</option>`).join('')}</select></div>`:'';
 const artwork=scene?.id==='continuing-lives'?biologicalInteriorArtwork(model):'';
 const content=scene?`<section class="panel living-area-panel" data-key="interior-${escape(siteId)}-${escape(scene.id)}" data-paused="${!!model.paused}" aria-label="${escape(scene.name)}"><div class="panel-head"><h2>${escape(scene.name)}</h2><span class="living-scene-label">${escape(model.name)}</span></div>${artwork}${artwork?`<details class="biological-anatomy-detail"><summary>Inspect the anatomical section</summary>${livingInteriorSvg(model,scene.id,`inspection-${slug(siteId)}-${slug(scene.id)}`)}</details>`:livingInteriorSvg(model,scene.id,`inspection-${slug(siteId)}-${slug(scene.id)}`)}<p class="interior-scene-caption">${escape(scene.description)}</p>${scene.id==='continuing-lives'?`<p class="interior-scene-caption">${number(model.activeMinds)} individually supported people · ${number(model.activeCohortPeople)} supported incorporated survivors · ${number(model.suspendedPeople)} survivors with suspended support. Nearby settlement populations and passengers are not counted as occupants here.</p>`:''}</section>`:bodyCutawayPanel(state,view);
 return {selection,html:`${selector}<div id="interior-scene-content" data-key="interior-scene-content-${escape(selection.sceneId)}">${content||'<p class="body-inspection-empty">No installed interior anatomy is recorded at this place.</p>'}</div>`};
}
