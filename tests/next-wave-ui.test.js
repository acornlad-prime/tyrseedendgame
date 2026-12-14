import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGame,getView} from '../src/engine.js';
import {progressiveView,unfoldingState} from '../src/progressive-ui.js';
import {bodyCutawayPanel} from '../src/body-cutaway-ui.js';
import {livingInteriorPanel} from '../src/living-interior-ui.js';
import {knownNetworkNotice,knowledgeReportPanel} from '../src/knowledge-presentation-ui.js';
import {livingAreaPanel} from '../src/living-area-ui.js';
import {physicalScalePanel} from '../src/physical-scale-ui.js';
import {anatomyPanel} from '../src/anatomy-ui.js';
import {microbialOriginMemory} from '../src/microbial-origin-ui.js';
import {hungerPathsPanel} from '../src/hunger-paths-ui.js';
import {hungerIncorporationPanel} from '../src/hunger-incorporation-ui.js';
import {compactWorkNotice} from '../src/compact-navigation-ui.js';
const source=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
const code=source.slice(source.indexOf('function bodyInspectionPanel('),source.indexOf('function bodyFurtherSections('));
const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const make=(state,bodyInspection='landscape',extra={})=>{
 const scope={state,bodyInspection,interiorSelection:{siteId:null,sceneId:'overview'},livingInteriorPanel,knownNetworkNotice,knowledgeReportPanel,escape,num:String,icon:()=>'',actionButton:()=>'',selectedSite:()=>state.sites.find(t=>t.id===state.selectedSite),bodyCutawayPanel,livingAreaPanel,physicalScalePanel,anatomyPanel,microbialOriginMemory,hungerPathsPanel,hungerIncorporationPanel,compactWorkNotice,...extra};
 return new Function(...Object.keys(scope),`${code};return {bodyInspectionPanel,localPathsPanel,localIncorporationPanel};`)(...Object.values(scope));
};
test('body inspection mounts only its chosen expensive projection with native forecast and no mutations',()=>{
 const s=createGame('hollow',{initializeMicrobial:false}),view=progressiveView(s,getView(s,{includePlanning:false})),before=structuredClone(s),u=unfoldingState(s,view);
 for(const selected of ['landscape','interior','stores']){
  const calls={landscape:0,interior:0,stores:0};
  const panels=make(s,selected,{livingAreaPanel:(state,v)=>{assert.equal(v,view);calls.landscape++;return 'LANDSCAPE';},livingInteriorPanel:(state,v)=>{assert.equal(v,view);calls.interior++;return {selection:{siteId:state.selectedSite,sceneId:'overview'},html:'INTERIOR'};},physicalScalePanel:(state,v)=>{assert.equal(v,view);calls.stores++;return 'STORES';}});
  const html=panels.bodyInspectionPanel(view,{...u,anatomy:false});
  assert.equal(calls[selected],1);assert.equal(Object.values(calls).reduce((a,b)=>a+b),1);
  assert.match(html,/role="tablist" aria-label="Inspect this body"/);assert.match(html,new RegExp(`id="body-inspection-${selected}"[^>]*aria-selected="true"[^>]*tabindex="0"`));
  assert.equal((html.match(/role="tabpanel"/g)||[]).length,1);
 }
 assert.deepEqual(s,before);
 const html=make(s,'interior').bodyInspectionPanel(view,u);assert.match(html,/body-cutaway-scene/);assert.doesNotMatch(html,/living-area-scene/);
});
test('Paths retains current-place actions and interrupted notice, with only links to other places',()=>{
 const s=createGame('hollow',{initializeMicrobial:false});s.sites.find(t=>t.id==='marsh').discovered=true;
 s.hungerPaths.journeys=[{id:'local',siteId:'hollow'},{id:'remote',siteId:'marsh'},{id:'hidden',siteId:'city'}];
 const row=(id,siteName,status='situation')=>({id,name:id,siteName,signature:'A local undertaking',stage:0,status,stageText:'Here',perspective:'A present reading',evidence:'Current evidence',consequence:'Bound to this place',scopeReason:status==='interrupted'?'Restore support':'',choices:[],history:[],renewReason:''});
 const v={hungerPaths:{visible:true,current:null,journeys:[row('local','First hollow','interrupted'),row('remote','Marsh'),row('hidden','Hidden city')]}};
 const before=structuredClone(s),html=make(s).localPathsPanel(v);
 assert.match(html,/local · interrupted/);assert.match(html,/data-key="local"/);assert.doesNotMatch(html,/data-key="remote"|data-key="hidden"|Hidden city/);
 assert.match(html,/data-section="life-paths-section" data-inspect-site="marsh"/);
 assert(html.indexOf('Restore support')<html.indexOf('<details'));
 assert.deepEqual(s,before);assert.equal(v.hungerPaths.journeys.length,3);
});
test('incorporation exposes local stopped work and failing support outside a stable disclosure',()=>{
 const s=createGame('hollow',{initializeMicrobial:false});const v={hungerIncorporation:{visible:true,jobs:[{id:'here',siteId:'hollow',status:'building',reason:'No local power'},{id:'there',siteId:'marsh',status:'building',reason:'Remote reason'}],batches:[{siteId:'hollow',status:'suspended'}]}};
 const html=make(s,'landscape',{hungerIncorporationPanel:()=>'<section id="native-incorporation">Native controls</section>'}).localIncorporationPanel(v);
 assert.match(html,/No local power/);assert.match(html,/Living support is failing here/);assert.doesNotMatch(html,/Remote reason/);
 assert(html.indexOf('No local power')<html.indexOf('<details'));assert.match(html,/local-incorporation-details-hollow/);
 assert.equal(make(s).localIncorporationPanel({hungerIncorporation:{visible:false}}),'');
});
test('inspection keyboard navigation selects each tab, wraps and restores focus without commands',()=>{
 const start=source.indexOf("  if(event.target.matches('[data-body-inspection]')");const block=source.slice(start,source.indexOf("  if(event.target.matches('[data-life-payload]",start));
 for(const [key,from,to] of [['ArrowRight','landscape','interior'],['ArrowLeft','landscape','stores'],['Home','stores','landscape'],['End','landscape','stores']]){
  let focused=null,renders=0,prevented=0;const event={key,target:{matches:()=>true,dataset:{bodyInspection:from}},preventDefault:()=>prevented++};
  new Function('event','render','document',`let bodyInspection='${from}';${block}`)(event,()=>renders++,{getElementById:id=>({focus:()=>focused=id})});
  assert.equal(focused,`body-inspection-${to}`);assert.equal(renders,1);assert.equal(prevented,1);
 }
});
test('Account appears once in Chronicle; new sections remain progressive and generic command dispatch survives',()=>{
 assert.equal((source.match(/lifeAccountPanel\(state,view\)/g)||[]).length,1);
 const life=source.slice(source.indexOf('function lifeView('),source.indexOf('function renderMarkup('));assert.doesNotMatch(life,/lifeAccountPanel/);assert.match(life,/life-paths-section/);assert.match(life,/life-world-incorporation/);
 assert.match(source,/action\.startsWith\('life-'\)/);assert.match(source,/JSON\.parse\(target\.dataset\.lifePayload/);assert.match(source,/revealSectionTarget\(document,navigation\.section\)/);
 assert.doesNotMatch(source,/v0\.23 \/ Owned fleets/);
 const css=readFileSync(new URL('../src/styles.css',import.meta.url),'utf8');assert.match(readFileSync(new URL('../index.html',import.meta.url),'utf8'),/href="\.\/src\/body-cutaway\.css"/);assert.doesNotMatch(css,/@import[^;]*body-cutaway/);assert.match(css,/body-inspection-tabs button:focus-visible/);
 assert.doesNotMatch(code,/getView\(|structuredClone\(/);
});
