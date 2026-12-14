import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {coexistenceAction,coexistencePanel,coexistenceLivesPanel,coexistenceNotice,coexistenceSections,coexistenceRecordSections,coexistenceNavigation} from '../src/coexistence-ui.js';

// These are presentation-contract fixtures, not claims of live engine wiring.
const app=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
const ui=readFileSync(new URL('../src/coexistence-ui.js',import.meta.url),'utf8');
const state=()=>({selectedSite:'marsh',sites:[{id:'marsh',name:'Raw secret name',population:999999},{id:'remote',name:'Unseen owner',population:888888}]});
const action=(extra={})=>({action:'life-coexistence-city-charter',payload:{siteId:'marsh'},label:'Agree to the local charter',ok:true,reason:'',cost:40,duration:120,...extra});
const current=(extra={})=>({id:'marsh',siteId:'marsh',siteName:'Marsh report',current:true,description:'People live beside the working canals.',summary:'The council is waiting for a funded decision.',actions:[action()],metrics:[{label:'Water provision',value:'Working'}],...extra});
const projection=(extra={})=>({visible:true,sites:[current()],history:[],...extra});
const city=()=>({coexistenceCities:projection({sites:[current({promises:[{id:'homes',name:'Keep their homes',status:'active',description:'An inspection is still due.'}],independence:{name:'Public catchments',status:'Under construction',description:'People are building their own water supply.'},scene:{title:'A morning on the canal',text:'The public ferry is running.'}}),current({id:'other',siteId:'other',siteName:'Other known place',summary:'A private remote circumstance',description:'A private remote description',actions:[action({label:'Remote secret action'})]})]})});
const life=()=>({coexistenceLives:projection({sites:[current({actions:[],scenes:[{id:'engineer-one',title:'The pump inspector',speaker:'Mara',identityStatus:'A worker who has spoken with you before.',ready:true,body:'Mara remembers the last flooded room.\n\nShe has brought a maintenance account.',memories:['The earlier outage was recorded.'],consequences:'The inspection will take time.',actions:[action({action:'life-coexistence-lives-answer',payload:{siteId:'marsh',sceneId:'engineer-one',choiceId:'inspect'},label:'Fund the inspection',description:'Let the workers inspect their own pumps.'})]},{id:'resident-one',title:'A room of her own',speaker:'Lea',ready:true,body:'She is asking for a safe room.',actions:[action({label:'Make room',payload:{siteId:'marsh',sceneId:'resident-one',choiceId:'room'}})]}]})]})});
const freeze=value=>{if(value&&typeof value==='object'){Object.freeze(value);Object.values(value).forEach(freeze);}return value;};
const decode=value=>value.replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');

function dispatchFromApp() {
  const start=app.indexOf("if(action.startsWith('life-')||action.startsWith('story-')||target.dataset.lifePayload)"),end=app.indexOf("if(action.startsWith('federation-'))",start);
  return new Function('target','window','command','toast',`const action=target.dataset.action;${app.slice(start,end)}`);
}

test('absent, unreached and empty projections add no panels, choices or navigation',()=>{
  const s=state();
  for(const view of [{},{coexistenceCities:{visible:false,sites:[current()]},coexistenceBody:{visible:false,sites:[current()]},coexistenceOccupation:{visible:false,sites:[current()]},coexistenceLives:{visible:false,sites:[current()]}},{coexistenceCities:projection({sites:[]}),coexistenceBody:projection({sites:[]}),coexistenceOccupation:projection({sites:[]}),coexistenceLives:projection({sites:[]})}]){
    for(const area of ['body','map','operations','life'])assert.equal(coexistenceSections(s,view,area),'');
    assert.equal(coexistenceRecordSections(s,view),'');
    assert.deepEqual(coexistenceNavigation(view),{life:false,operations:false,waiting:0});
  }
});

test('only projected current local detail renders; other places are links, never raw-state fallbacks',()=>{
  const s=state(),v=city(),before=structuredClone([s,v]);
  const html=coexistencePanel(s,v,'cities');
  assert.match(html,/Marsh report|People live beside the working canals/);
  assert.match(html,/data-tab="map" data-section="territory-coexistence-cities" data-inspect-site="other"/);
  assert.doesNotMatch(html,/Raw secret name|Unseen owner|999999|888888|private remote|Remote secret action/);
  assert.deepEqual([s,v],before);
  const onlySelection=new Proxy({selectedSite:'marsh'},{get(target,key){if(key!=='selectedSite')throw Error(`Unexpected owner read: ${String(key)}`);return target[key];}});
  assert.doesNotThrow(()=>coexistencePanel(onlySelection,freeze(v),'cities'));
  assert.equal(coexistencePanel(s,v,'unknown'),'');
});

test('stale rows fail closed even if their projection accidentally carries live detail',()=>{
  const s=state(),row=current({current:false,description:'Renew this local report.',summary:'Secret current shortage',jobs:[{id:'j',name:'Secret paid job'}],scenes:[{id:'s',ready:true,title:'Secret conversation',body:'Secret scene body'}],promises:[{name:'Secret current promise'}]});
  const v={coexistenceCities:projection({sites:[row]}),coexistenceOccupation:projection({sites:[row]}),coexistenceLives:projection({sites:[row]})};
  for(const html of [coexistencePanel(s,v,'cities'),coexistencePanel(s,v,'occupation'),coexistenceLivesPanel(s,v)]){
    assert.match(html,/Renew this local report/);assert.doesNotMatch(html,/data-action=|Secret|Water provision|Cost:/);
  }
  assert.equal(coexistenceNotice(s,v,'cities'),'A current report is needed before making changes here.');
  assert.deepEqual(coexistenceNavigation(v),{life:true,operations:false,waiting:0});
});

test('native quoted costs, timing, blockers and review warnings remain readable and exact',()=>{
  const row=action({cost:.025,duration:45,upkeep:.02,civicCost:120,partnerCost:18,committed:40,currency:'kg from this body',payload:{siteId:'marsh',mode:'force',confirm:true},confirmation:'This forces the council to give up its water system.'});
  const before=structuredClone(row),html=coexistenceAction(row);
  assert.match(html,/Cost: 0.025 kg from this body/);assert.match(html,/Required work: 45 seconds/);
  assert.match(html,/Ongoing cost: 0.02 kg per second/);assert.match(html,/Civic funding: 120 kg/);assert.match(html,/Partner funding: 18 kg/);assert.match(html,/Supplies committed: 40 kg/);
  assert.match(html,/data-pressure-confirm="This forces the council/);
  assert.doesNotMatch(html,/&quot;confirm&quot;/);assert.deepEqual(row,before);
  assert.match(coexistenceAction(action({ok:false,reason:'Keep 200 kg for local residents.'})),/disabled aria-disabled="true" title="Keep 200 kg for local residents/);
  assert.match(coexistenceAction(action({ok:undefined})),/This action is unavailable in the current report/);
  assert.match(coexistenceAction(action({payload:{siteId:'marsh',confirm:true}})),/consequences of this change are not available/);
  assert.match(coexistenceAction(action({payload:null})),/terms for this action are not available/);
  assert.doesNotMatch(coexistenceAction(action({cost:undefined})),/Cost: 0/);
  assert.match(coexistenceAction(action({duration:90})),/Required work: 1 min 30 seconds/);
  assert.match(coexistencePanel(state(),{coexistenceCities:projection({sites:[current({metrics:[{label:'City upkeep per second',value:.025}]})]})},'cities'),/0.025<\/dd>/);
});

test('confirmed choices use the existing dispatcher and cancellation changes nothing',()=>{
  const row=action({payload:{siteId:'marsh',mode:'force',confirm:true},confirmation:'Forcing this change causes harm.'}),html=coexistenceAction(row);
  const target={dataset:{action:row.action,lifePayload:decode(html.match(/data-life-payload="([^"]+)"/)[1]),pressureConfirm:decode(html.match(/data-pressure-confirm="([^"]+)"/)[1])}};
  const dispatch=dispatchFromApp(),calls=[];let confirmations=0;
  dispatch(target,{confirm:message=>{confirmations++;assert.equal(message,row.confirmation);return false;}},(...args)=>calls.push(args),assert.fail);
  assert.equal(confirmations,1);assert.deepEqual(calls,[]);
  dispatch(target,{confirm:()=>true},(...args)=>calls.push(args),assert.fail);
  assert.deepEqual(calls,[[row.action,{siteId:'marsh',mode:'force',confirm:true}]]);
  // Repeated rendering does not authorize another command; a later click is
  // checked again by the shared handler and then the native command owner.
  assert.equal(coexistenceAction(row),html);assert.equal(calls.length,1);
});

test('two ordinary next choices stay visible while other actions remain reachable in a stable disclosure',()=>{
  const v=city(),row=v.coexistenceCities.sites[0];
  row.actions=[action({label:'Blocked expensive choice',ok:false,reason:'Need more local food.'}),action({label:'First affordable choice'}),action({label:'Second affordable choice'}),action({label:'Third affordable choice'}),action({label:'Risky choice',confirmation:'People will lose their home.'})];
  const html=coexistencePanel(state(),v,'cities'),fold=html.indexOf('<details class="coexistence-alternatives"');
  assert(fold>0);assert(html.indexOf('First affordable choice')<fold);assert(html.indexOf('Second affordable choice')<fold);
  assert(html.indexOf('Blocked expensive choice')>fold);assert(html.indexOf('Third affordable choice')>fold);assert(html.indexOf('Risky choice')>fold);
  assert.match(html,/data-key="territory-coexistence-cities-marsh-alternatives"/);
  assert.doesNotMatch(html,/<details class="coexistence-alternatives"[^>]* open/);
});

test('current next actions default open inside compact navigation, and paid-work notices remain outside the fold',()=>{
  const v={coexistenceBody:projection({sites:[current({jobs:[{id:'form',name:'Rebuilding the local body',status:'interrupted',reason:'No local power',progress:30,duration:120}]} )]})};
  const html=coexistenceSections(state(),v,'body');
  assert.match(html,/data-scroll-target="body-coexistence"/);assert.match(html,/<details data-key="body-coexistence-details" open>/);
  assert(html.indexOf('No local power')<html.indexOf('<details'));
  assert.match(html,/25% complete · 2 min of work required/);
});

test('city obligations, independence and local observations remain collapsed with a Life reminder',()=>{
  const v=city(),html=coexistencePanel(state(),v,'cities'),lifeHtml=coexistenceSections(state(),v,'life');
  assert.match(html,/<details class="coexistence-ledger" data-key="territory-coexistence-cities-marsh-ledger">/);
  assert.match(html,/Keep their homes|Public catchments|People are building their own water supply|A morning on the canal/);
  assert.match(lifeHtml,/id="life-coexistence-promises"/);assert.match(lifeHtml,/Keep their homes · active/);
  assert(lifeHtml.indexOf('Keep their homes · active')<lifeHtml.indexOf('<details'));
  assert.match(lifeHtml,/Review the city's choices/);assert.equal(coexistenceNavigation(v).life,true);
});

test('earned recurring scenes stay inline, with first ready scene open and later earned titles reachable',()=>{
  const v=life(),s=state(),before=structuredClone([s,v]),html=coexistenceLivesPanel(s,v);
  assert.match(html,/2 conversations waiting here/);assert.match(html,/Mara remembers the last flooded room/);
  assert.match(html,/data-key="life-coexistence-lives-marsh-scene-engineer-one" open/);
  assert.match(html,/data-key="life-coexistence-lives-marsh-scene-resident-one"><summary>A room of her own · Waiting for your answer/);
  assert.match(html,/data-action="life-coexistence-lives-answer"/);assert.match(html,/&quot;choiceId&quot;:&quot;inspect&quot;/);
  assert.match(html,/<details data-key="life-coexistence-lives-marsh-scene-engineer-one-memories">/);
  assert.doesNotMatch(html,/role="dialog"|aria-modal|earth-pressure-story-open|Time is paused|Total chapters/);
  assert.deepEqual(coexistenceNavigation(v),{life:true,operations:false,waiting:2});assert.deepEqual([s,v],before);
  assert.equal(coexistenceLivesPanel(s,v),html);
});

test('waiting scenes elsewhere expose a place jump without displaying another conversation',()=>{
  const v=life();v.coexistenceLives.sites[0].siteId='other';v.coexistenceLives.sites[0].siteName='Canal report';
  const html=coexistenceLivesPanel(state(),v);
  assert.match(html,/coexistence-elsewhere[^>]* open/);assert.match(html,/Canal report · 2 waiting/);
  assert.match(html,/data-tab="life" data-section="life-coexistence-lives" data-inspect-site="other"/);
  assert.doesNotMatch(html,/Mara|flooded room|data-action=/);
});

test('Chronicle renders dated outcomes only, keeps history folded, and caps individual ledgers',()=>{
  const v=city();v.coexistenceCities.history=Array.from({length:20},(_,i)=>({id:`r${i}`,siteId:'marsh',siteName:'Old marsh name',at:i*60,title:'A recorded decision',text:`Memory ${i}`,actions:[action()]}));
  const html=coexistenceRecordSections(state(),v);
  assert.match(html,/dated observations, not a current account/);assert.match(html,/Showing the latest 12/);
  assert.match(html,/Old marsh name/);assert.match(html,/Memory 19/);assert.doesNotMatch(html,/Memory 0<|data-action=|Raw secret name/);
  assert.match(html,/<details data-key="chronicle-coexistence-cities-details">/);
});

test('all projected copy and payload attributes are escaped and no render path invokes owners',()=>{
  const v=city();v.coexistenceCities.sites[0].siteName='<img onerror="bad">';v.coexistenceCities.sites[0].actions=[action({label:'<script>bad</script>',payload:{siteId:'"><unsafe>'}})];
  const html=coexistencePanel(state(),v,'cities');assert.match(html,/&lt;img onerror=&quot;bad&quot;&gt;/);assert.match(html,/&lt;script&gt;/);assert.doesNotMatch(html,/<img|<script|<unsafe/);
  assert.doesNotMatch(ui,/\bact\(|getView\(|quote[A-Z]\w*\(|s\.sites|s\.coexistence|state\.sites|from ['"]\.\/engine/);
});

test('app mounts all surfaces without a new main tab, preserves occupation place jumps and shared story modal',()=>{
  for(const area of ['body','map','operations','life'])assert(app.includes(`coexistenceSections(state,view,'${area}')`));
  assert.match(app,/coexistenceRecordSections\(state,view\)/);assert.match(app,/unlocked.life\|\|coexistence.life/);assert.match(app,/unlocked.operations\|\|coexistence.operations/);assert.match(app,/coexistence.waiting/);
  assert.match(app,/!currentView\?\.coexistenceOccupation\?\.sites\?\.some/);
  assert.doesNotMatch(app,/\['coexistence',|\['cities',|\['occupation',/);
  const modal=app.slice(app.indexOf('function renderModal('),app.indexOf("document.addEventListener('click'"));
  assert.match(modal,/earthPressureStoryMoment/);assert.doesNotMatch(modal,/coexistence/);
  const css=readFileSync(new URL('../src/coexistence.css',import.meta.url),'utf8'),index=readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.match(index,/src\/coexistence.css/);assert.match(css,/--sticky-ui-height/);assert.match(css,/@media\(max-width:760px\)/);assert.match(css,/min-height:44px/);
});

test('actual app compositions retain earned fixture controls across current and partial views without mutating state',async()=>{
  const bindings={};
  for(const [,names,path] of app.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"]/g)){
    const module=await import(new URL(`../src/${path.replace('./','')}`,import.meta.url));
    for(const name of names.split(',').map(value=>value.trim()).filter(Boolean))bindings[name]=module[name];
  }
  const s=bindings.createGame('hollow',{initializeMicrobial:false}),v=bindings.progressiveView(s,bindings.getView(s));
  const fixtures={...city(),...life(),coexistenceBody:projection(),coexistenceOccupation:projection()};
  Object.assign(v,JSON.parse(JSON.stringify(fixtures).replaceAll('marsh','hollow')));
  const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const helpers={state:s,bodyInspection:'landscape',interiorSelection:{siteId:null,sceneId:'overview'},bodyChangePreview:null,mindChangePreview:null,conflictPreview:null,conflictDraft:{},instinctDrafts:{},escape,num:value=>String(value??0),actionButton:(label,action)=>`<button data-action="${escape(action)}">${label}</button>`,lowerPanels:()=>'',groupRoutes:{},operationDraft:{kind:'defend',siteId:'hollow',sourceId:'hollow',groupIds:[],support:40,withdrawAt:.65},forceDisplay:{filter:'all',limit:24},productionDraft:{siteId:'',formId:'',desired:1,reserve:120},waitControls:()=>'',regionalCorrespondence:()=>'',campaignSection:'crises',selectedSite:()=>s.sites.find(t=>t.id===s.selectedSite)};
  const code=app.slice(app.indexOf('function bodyInspectionPanel('),app.indexOf('function territoryView('))+app.slice(app.indexOf('function lifeView('),app.indexOf('function horizonsView('));
  const scope={...bindings,...helpers};
  const compose=new Function(...Object.keys(scope),`${code}\nreturn [bodyFurtherSections,operationsView,lifeView];`)(...Object.values(scope));
  const before=structuredClone([s,v]);
  for(const partial of [false,true]){
    const view=partial?{...v,presentation:{...v.presentation,partial:true}}:v;
    for(const [index,id] of [[0,'body-coexistence'],[1,'operations-coexistence'],[2,'life-coexistence-lives']]){
      const html=compose[index](view,bindings.unfoldingState(s,view));
      assert(html.includes(`id="${id}"`));assert.match(html,/data-action="life-coexistence-/);
      assert.doesNotMatch(html,/undefined|null/);
    }
  }
  assert.deepEqual([s,v],before);
});

test('actual tab handler preserves projected occupation destinations and still rejects stale construction targets',()=>{
  const start=app.indexOf('if(target.dataset.tab){'),end=app.indexOf('if(target.dataset.site&&!target.dataset.action)',start),code=app.slice(start,end);
  for(const current of [true,false]){
    const s={selectedSite:'hollow',sites:[{id:'hollow',owned:true},{id:'marsh',owned:false}]};let rendered;
    const scope={target:{dataset:{tab:'operations',inspectSite:'marsh',section:'operations-coexistence'}},state:s,currentView:{coexistenceOccupation:projection({sites:[{siteId:'marsh',current}]})},selectedSite:()=>s.sites.find(row=>row.id===s.selectedSite),operationDraft:{},planningSelection:null,earthInspect:false,tab:'body',mapMode:'basin',render:()=>{rendered=s.selectedSite;},openLivingWorldSection:()=>{},revealSectionTarget:()=>({}),revealPlanningTarget:()=>({}),document:{},window:{scrollTo:assert.fail}};
    new Function(...Object.keys(scope),code)(...Object.values(scope));
    assert.equal(s.selectedSite,current?'marsh':'hollow');assert.equal(rendered,s.selectedSite);
  }
});


test('visible release label matches the package release',()=>{
 const version=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8')).version.split('.').slice(0,2).join('.');
 const app=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
 assert(app.includes(`AN UNFOLDING LIFE · v${version}`));
});
