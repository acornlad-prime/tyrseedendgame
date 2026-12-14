import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
const wait=source.slice(source.indexOf('function waitControls(){'),source.indexOf('function routineLog('));
const life=source.slice(source.indexOf('function lifeView(view){'),source.indexOf('function renderMarkup(view)'));
const escaped=value=>String(value??'').replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
function render({jobs=[],waitingFor=null,waitSelection=null}={}){
 const context={evolutionMotherPanel:()=>'',evolutionExpeditionsPanel:()=>'',unfoldingState:()=>({}),campaignStoriesPanel:()=>'',campaignSection:'crises',state:{campaign:{act:1}},view:{lifeStory:{experienced:0},lifePolitics:{available:false}},waitingFor,waitSelection,waitableProjects:()=>jobs,escape:escaped,num:String,icon:()=>'',actionButton:()=>'',lifeRhythmPanel:()=>'',lifeStoryPanel:()=>'',experienceBondsPanel:()=>'',lifeWorldPanel:()=>'',experienceWorldPanel:()=>'',storyOffersPanel:()=>''};
 // These unrelated renderers are deliberately empty; waitControls and lifeView
 // above still execute verbatim from the application under test.
 for(const name of ['localPathsPanel','localIncorporationPanel','earthObserversPanel','hungerCommunitiesPanel','hungerMindsPanel','hungerAmbitionsPanel','hungerOceanPanel','hungerSovereigntyPanel','hungerMarinePanel','hungerServicesPanel','hungerSwarmPanel','hungerDomainsPanel','lifePoliticsPanel'])context[name]=()=>'';
 context.progressiveLivingWorldSection=(_state,_view,_system,html)=>html;
 context.encounteredLivingWorldView=(_state,view)=>view;
 context.encounteredOceanView=(_state,view)=>view;
 return vm.runInNewContext(`${wait}\n${life}\nlifeView(view)`,context);
}
test('Life renders the real selected-project control beside investigations without tab hunting',()=>{
 const ref='experience-world:experience-world-1',html=render({jobs:[{ref,name:'Observe a full cycle'}],waitSelection:ref});
 assert.equal((html.match(/id="wait-project"/g)||[]).length,1);assert.match(html,/aria-label="Wait for selected work"/);
 assert.ok(html.includes(`<option value="${ref}" selected>`));assert.ok(html.includes(`data-wait-ref="${ref}"`));
 assert.match(html,/data-ui="wait-start"/);assert.match(html,/Critical events and stopped work interrupt/);
});
test('Life retains the real stop-waiting control during an active investigation',()=>{
 const html=render({waitingFor:{id:'experience-world:experience-world-1',name:'Observe a full cycle'}});
 assert.match(html,/Waiting for Observe a full cycle/);assert.match(html,/data-ui="wait-stop"/);assert.doesNotMatch(html,/id="wait-project"/);
});
test('Life removes the empty wait panel after the actual work has ended',()=>{
 const html=render();assert.match(html,/<div id="life-wait-controls"><\/div>/);assert.doesNotMatch(html,/life-work-wait|wait-start|wait-stop|id="wait-project"/);assert.match(html,/life-navigation/);
});
