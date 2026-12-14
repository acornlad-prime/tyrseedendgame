import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {contestedAction,contestedPanel,contestedNotice,contestedSections,contestedRecordSections,contestedNavigation} from '../src/contested-ui.js';

// Presentation fixtures prove the view contract, not domain implementation.
const app=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
const state=()=>({selectedSite:'marsh',sites:[{id:'marsh',name:'Unprojected secret',biomass:987654},{id:'unseen',name:'Hidden frontier'}]});
const action=(extra={})=>({action:'contested-freight-agree',payload:{siteId:'marsh',targetId:'canal'},label:'Supply the canal',ok:true,reason:'',cost:.025,duration:45,...extra});
const current=(extra={})=>({id:'marsh',siteId:'marsh',siteName:'Marsh report',current:true,description:'People are waiting by the public landing.',summary:'A delivery agreement is ready to discuss.',metrics:[{label:'Available local supplies',value:72}],jobs:[],actions:[action()],...extra});
const projection=(extra={})=>({visible:true,sites:[current()],history:[],...extra});
const all=()=>({contestedFreight:projection(),contestedBody:projection({sites:[current({actions:[action({action:'contested-body-mandate',label:'Trust local decisions'})]})]}),contestedPolitics:projection({sites:[current({actions:[action({action:'contested-politics-doctrine',label:'Fund inspected relief'})]})]}),contestedStrategy:projection({sites:[current({actions:[action({action:'contested-strategy-plan',label:'Fund the escort plan'})]})]})});
const mapping={freight:['map','territory-contested-freight'],body:['body','body-contested-body'],politics:['relations','relations-contested-politics'],strategy:['operations','operations-contested-strategy']};
const freeze=value=>{if(value&&typeof value==='object'){Object.freeze(value);Object.values(value).forEach(freeze);}return value;};
const decode=value=>value.replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
const dispatcher=()=>new Function('target','window','command','toast',`const action=target.dataset.action;${app.slice(app.indexOf("if(action.startsWith('life-')||action.startsWith('story-')||target.dataset.lifePayload)"),app.indexOf("if(action.startsWith('federation-'))"))}`);

test('fresh, unreached and empty reports add no controls or navigation',()=>{
  const hidden=all();for(const p of Object.values(hidden))p.visible=false;
  const empty=all();for(const p of Object.values(empty))p.sites=[];
  for(const view of [{},hidden,empty]){
    for(const area of ['body','map','relations','operations','life'])assert.equal(contestedSections(state(),view,area),'');
    assert.equal(contestedRecordSections(state(),view),'');
    assert.deepEqual(contestedNavigation(view),{relations:false,operations:false});
  }
  assert.equal(contestedPanel(state(),all(),'unknown'),'');
});

test('each earned pair mounts in its existing tab with collapsed choices and stable section shortcuts',()=>{
  const v=all();
  for(const [domain,[area,id]] of Object.entries(mapping)){
    const html=contestedSections(state(),v,area);
    assert.match(html,new RegExp(`id="${id}"`));assert.match(html,new RegExp(`data-scroll-target="${id}"`));
    assert.match(html,new RegExp(`<details data-key="${id}-details">`));
    assert.match(html,/data-action="contested-/);
    assert(html.indexOf('delivery agreement is ready')<html.indexOf('<details'));
  }
  assert.deepEqual(contestedNavigation(v),{relations:true,operations:true});
});

test('rendering reads only selection and public report, never hidden state or remote controls',()=>{
  const view=all();view.contestedFreight.sites.push(current({id:'remote',siteId:'remote',siteName:'Other received place',description:'SECRET remote description',summary:'SECRET remote summary',actions:[action({label:'SECRET remote control'})]}));
  const guarded=new Proxy({selectedSite:'marsh'},{get(target,key){if(key!=='selectedSite')throw Error(`Unapproved owner read ${String(key)}`);return target[key];}});
  const before=structuredClone(view),html=contestedPanel(guarded,freeze(view),'freight');
  assert.match(html,/data-tab="map" data-section="territory-contested-freight" data-inspect-site="remote"/);
  assert.doesNotMatch(html,/SECRET|Unprojected secret|987654|Hidden frontier/);assert.deepEqual(view,before);
});

test('stale reports fail closed for jobs, costs, agreements, scenes, impacts and histories',()=>{
  const view=all();
  for(const p of Object.values(view))p.sites=[current({current:false,description:'Renew this report.',summary:'SECRET live status',actions:[action({label:'SECRET action'})],jobs:[{name:'SECRET work',reason:'Missing route'}],impacts:[{description:'SECRET consequence'}],scenes:[{title:'SECRET scene',body:'SECRET words',actions:[action()]}],history:[{text:'SECRET current account'}],agreements:[{name:'SECRET agreement'}]})];
  for(const domain of Object.keys(mapping)){
    const html=contestedPanel(state(),view,domain);assert.match(html,/Renew this report/);assert.doesNotMatch(html,/SECRET|data-action=|Cost|Available local supplies/);
    assert.equal(contestedNotice(state(),view,domain),'A current report is needed before making changes here.');
  }
});

test('action costs, payer, reserves, capacity, duration and recovery remain exact beside the choice',()=>{
  const row=action({payer:'The local body',reserve:120,capacity:'0.25 kg per second',civicCost:4,partnerCost:5,committed:60,upkeep:.002,recovery:'Restore inspected passage.',ok:false,reason:'Keep the local reserve.'});
  const before=structuredClone(row),html=contestedAction(row);
  for(const expected of ['0.025 kg · The local body','120 kg','0.25 kg per second','4 kg','5 kg','60 kg','0.002 kg per second','45 seconds','To continue: Restore inspected passage.','disabled aria-disabled="true" title="Keep the local reserve.'])assert(html.includes(expected),expected);
  assert.deepEqual(row,before);assert.match(contestedAction(action({duration:95})),/1 min 35 seconds/);
  assert.doesNotMatch(contestedAction(action({cost:undefined})),/<dt>Cost<\/dt>/);
});

test('unknown permission, malformed payload, foreign commands and missing confirmations are disabled',()=>{
  for(const row of [action({ok:undefined}),action({payload:null}),action({payload:[]}),action({action:'feed'}),action({payload:{confirm:true}})])assert.match(contestedAction(row),/disabled aria-disabled="true"/);
  assert.equal(contestedAction(action({hidden:true})), '');
});

test('irreversible choices ask exactly when clicked, and cancellation or repeated rendering changes nothing',()=>{
  const row=action({action:'contested-strategy-plan',payload:{sourceId:'marsh',targetId:'canal',objective:'conquest',confirm:true},confirmation:'This starts an armed occupation.'});
  const html=contestedAction(row);assert.doesNotMatch(html,/&quot;confirm&quot;/);
  const target={dataset:{action:row.action,lifePayload:decode(html.match(/data-life-payload="([^"]+)"/)[1]),pressureConfirm:decode(html.match(/data-pressure-confirm="([^"]+)"/)[1])}},calls=[];
  dispatcher()(target,{confirm:()=>false},(...args)=>calls.push(args),assert.fail);assert.deepEqual(calls,[]);
  dispatcher()(target,{confirm:()=>true},(...args)=>calls.push(args),assert.fail);assert.deepEqual(calls,[[row.action,row.payload]]);
  assert.equal(contestedAction(row),html);assert.equal(calls.length,1);
});

test('only two next choices unfold, representing both systems when an ordinary choice is available',()=>{
  const v=all();v.contestedFreight.sites[0].actions=[action({label:'First delivery'}),action({label:'Second delivery'}),action({action:'contested-freight-market',label:'Industry customer'}),action({label:'Closed route',ok:false,reason:'The ferry is closed.'}),action({label:'Force passage',confirmation:'This breaks the agreement.'})];
  const html=contestedPanel(state(),v,'freight'),fold=html.indexOf('<details class="contested-alternatives"');
  assert(fold>0);assert(html.indexOf('First delivery')<fold);assert(html.indexOf('Industry customer')<fold);
  assert(html.indexOf('Second delivery')>fold);assert(html.indexOf('Closed route')>fold);assert(html.indexOf('Force passage')>fold);
  assert.equal((html.slice(0,fold).match(/data-action=/g)||[]).length,2);
});

test('short exception notices stay above the fold, with overflow and ongoing background work still reachable',()=>{
  const v=all();v.contestedFreight.sites[0].jobs=[...Array.from({length:5},(_,i)=>({id:`wait-${i}`,name:`Delivery ${i}`,status:'interrupted',reason:'The route is closed.',recovery:'Reopen the ferry.',progress:15,duration:60})),{id:'routine',name:'Ordinary work',status:'working',progress:30,duration:60},{id:'done',name:'Completed job',status:'completed',reason:'Should not show'}];
  const notice=contestedNotice(state(),v,'freight');assert.equal(notice.split('\n').length,4);assert.match(notice,/2 other items need attention/);
  const html=contestedSections(state(),v,'map');assert(html.indexOf('route is closed')<html.indexOf('<details'));
  const panel=contestedPanel(state(),v,'freight'),fold=panel.indexOf('<details class="contested-work"');
  assert.equal((panel.slice(0,fold).match(/class="contested-work-item"/g)||[]).length,3);assert.match(panel,/Work underway · 3/);
  assert.match(panel,/25% complete · 1 min of supplied work needed/);assert.match(panel,/To continue: Reopen the ferry/);assert.doesNotMatch(panel,/Completed job|Should not show/);
});

test('all eight system accounts and inline scenes remain accessible without an extra modal',()=>{
  const v=all();
  Object.assign(v.contestedFreight.sites[0],{agreements:[{name:'Canal delivery',status:'delayed',description:'The convoy needs inspected passage.'}],markets:[{name:'Shared water standards',description:'Customers can keep their own pumps.'}]});
  Object.assign(v.contestedBody.sites[0],{network:{mode:'Local discretion',status:'isolated',reason:'The relay is asleep.',delay:45,localSeconds:120},downstream:[{targetName:'Lower valley',description:'Water loss arrives after the river delay.',delay:60,pressure:.2,pendingImpact:.1,recovery:.03}]});
  Object.assign(v.contestedPolitics.sites[0],{doctrines:[{name:'Inspected relief',stage:'funded',description:'The council is testing public deliveries.',paid:12,consequence:'Inspection determines access.'}],governments:[{actorName:'Canal council',leaderName:'Mara',government:'Elected council',mandate:'Keep the public pumps',continuity:'Agreements remain binding',turnoverCount:2,scene:'The new chair brings the old account.'}]});
  Object.assign(v.contestedStrategy.sites[0],{plans:[{name:'Canal escort',description:'Keep the supply route open.'}],clauses:[{name:'Inspected passage',description:'All parties must permit the agreed deliveries.'}],scenes:[{id:'terms',title:'At the landing',ready:true,body:'The council offers access in exchange for inspections.',actions:[action({action:'contested-strategy-ratify',label:'Accept inspections'}),action({action:'contested-strategy-counteroffer',label:'Offer another route'})]}]});
  const markup=Object.keys(mapping).map(domain=>contestedPanel(state(),v,domain)).join('');
  for(const label of ['Delivery agreements','Industry &amp; customers','Local thought','Downstream forecast','Human responses','Leadership &amp; promises','Funded campaign plans','Shared agreement terms','Mara','Agreements remain binding','The new chair brings the old account','Accept inspections','Offer another route'])assert(markup.includes(label),label);
  assert.match(markup,/<details class="contested-scene"[^>]* open>/);assert.doesNotMatch(markup,/data-ui="modal"|role="dialog"/);
});

test('source-owned consequences connect blocked deliveries to affected cities or forces',()=>{
  const v=all();v.contestedFreight.sites[0].impacts=[{label:'City food',description:'The canal buffer is running down.',urgent:true,tab:'map',section:'territory-coexistence-cities',siteId:'canal'},{label:'Escort supplies',description:'The waiting formation cannot replenish.',tab:'operations',section:'operations-contested-strategy',siteId:'marsh'}];
  const html=contestedPanel(state(),v,'freight');assert.match(html,/What this changes elsewhere · 2/);assert.match(html,/data-tab="map" data-section="territory-coexistence-cities" data-inspect-site="canal"/);assert.match(html,/data-tab="operations" data-section="operations-contested-strategy"/);
  assert.match(contestedNotice(state(),v,'freight'),/canal buffer is running down/);
});

test('all report text and action payloads are escaped, with no unknown numeric claims',()=>{
  const v=all();Object.assign(v.contestedFreight.sites[0],{siteName:'<img src=x onerror=alert(1)>',summary:'<script>bad()</script>',actions:[action({label:'" onclick="bad()',payload:{siteId:'<unsafe>'},description:'<b>not markup</b>',cost:undefined})],markets:[{name:'<script>market()</script>',description:'A & B'}]});
  const html=contestedPanel(state(),v,'freight');assert.doesNotMatch(html,/<script>|<img|onclick="bad|<b>not/);assert.match(html,/&lt;unsafe&gt;/);assert.match(html,/A &amp; B/);assert.doesNotMatch(html,/undefined|NaN|\[object Object\]/);
});

test('chronicle uses bounded dated reports and renders no live controls',()=>{
  const v=all();v.contestedFreight.history=Array.from({length:20},(_,i)=>({id:`h${i}`,siteId:'marsh',at:i*60,text:`Delivery record ${i}`}));
  const html=contestedRecordSections(state(),v);assert.match(html,/latest 12/);assert.match(html,/Delivery record 19/);assert.doesNotMatch(html,/Delivery record 0<|data-action=/);assert.equal((html.match(/class="contested-record"/g)||[]).length,12);
});

test('app preserves current unowned strategy destinations while rejecting stale remote control targets',()=>{
  const start=app.indexOf('if(target.dataset.tab){'),end=app.indexOf('if(target.dataset.site&&!target.dataset.action)',start),code=app.slice(start,end);
  for(const current of [true,false]){
    const s={selectedSite:'hollow',sites:[{id:'hollow',owned:true},{id:'marsh',owned:false}]};
    const scope={target:{dataset:{tab:'operations',inspectSite:'marsh',section:'operations-contested-strategy'}},state:s,currentView:{contestedStrategy:projection({sites:[{siteId:'marsh',current}]})},selectedSite:()=>s.sites.find(row=>row.id===s.selectedSite),operationDraft:{},planningSelection:null,earthInspect:false,tab:'body',mapMode:'basin',render:()=>{},openLivingWorldSection:()=>{},revealSectionTarget:()=>({}),revealPlanningTarget:()=>({}),document:{},window:{scrollTo:assert.fail}};
    new Function(...Object.keys(scope),code)(...Object.values(scope));assert.equal(s.selectedSite,current?'marsh':'hollow');
  }
});

test('CSS and app keep responsive existing navigation, sticky offsets and the v0.29 footer',()=>{
  const css=readFileSync(new URL('../src/contested.css',import.meta.url),'utf8'),index=readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.match(index,/\.\/src\/contested.css/);assert.match(css,/--sticky-ui-height/);assert.match(css,/@media\(max-width:760px\)/);assert.match(css,/min-height:44px/);
  assert.match(app,/const contested=contestedSections\(state,view,'relations'\)/);assert.match(app,/contestedRecordSections\(state,view\)/);assert.match(app,/contested\.relations/);assert.match(app,/contested\.operations/);assert.match(app,/AN UNFOLDING LIFE · v0\.29/);assert.doesNotMatch(app,/AN UNFOLDING LIFE · v0\.28/);
});

test('actual app compositions retain all four surfaces across full and partial current reports',async()=>{
  const bindings={};
  for(const [,names,path] of app.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"]/g)){
    const module=await import(new URL(`../src/${path.replace('./','')}`,import.meta.url));
    for(const name of names.split(',').map(value=>value.trim()).filter(Boolean))bindings[name]=module[name];
  }
  const s=bindings.createGame('hollow',{initializeMicrobial:false}),v=bindings.progressiveView(s,bindings.getView(s));
  Object.assign(v,JSON.parse(JSON.stringify(all()).replaceAll('marsh','hollow')));
  const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const helpers={state:s,bodyInspection:'landscape',interiorSelection:{siteId:null,sceneId:'overview'},bodyChangePreview:null,mindChangePreview:null,conflictPreview:null,conflictDraft:{},instinctDrafts:{},escape,num:value=>String(value??0),actionButton:(label,action)=>`<button data-action="${escape(action)}">${label}</button>`,lowerPanels:()=>'',groupRoutes:{},operationDraft:{kind:'defend',siteId:'hollow',sourceId:'hollow',groupIds:[],support:40,withdrawAt:.65},forceDisplay:{filter:'all',limit:24},productionDraft:{siteId:'',formId:'',desired:1,reserve:120},dominionDraft:{},planetPanel:'food',mapMode:'basin',sitesOnMap:()=>v.presentation.mapSites,mapDrawing:()=>'<svg aria-label="Geography fixture"></svg>',siteActionMarkup:()=>''};
  const code=app.slice(app.indexOf('function bodyInspectionPanel('),app.indexOf('function territoryView('))+app.slice(app.indexOf('function receivedOwnerPanels('),app.indexOf('const titles ='));
  const scope={...bindings,...helpers},compose=new Function(...Object.keys(scope),`${code}\nreturn [bodyFurtherSections,knowledgeTerritoryView,othersView,operationsView];`)(...Object.values(scope)),before=structuredClone([s,v]);
  for(const partial of [false,true]){
    const view=partial?{...v,presentation:{...v.presentation,partial:true}}:v;
    for(const [index,id] of ['body-contested-body','territory-contested-freight','relations-contested-politics','operations-contested-strategy'].entries()){
      const html=compose[index](view,bindings.unfoldingState(s,view));assert(html.includes(`id="${id}"`),id);assert.match(html,/data-action="contested-/);assert.doesNotMatch(html,/undefined|NaN/);
    }
  }
  assert.deepEqual([s,v],before);
});

test('large plan menus stay reachable in small folded groups instead of one long action wall',()=>{
  const v=all();v.contestedStrategy.sites[0].actions=Array.from({length:35},(_,i)=>action({action:'contested-strategy-plan',payload:{sourceId:'marsh',objective:i<18?'escort':'relief',targetId:`place-${i}`,budget:80},label:`Plan ${i}`}));
  const html=contestedPanel(state(),v,'strategy');
  assert.equal((html.match(/data-action="contested-strategy-plan"/g)||[]).length,35);
  assert.equal((html.match(/class="contested-choice-group"/g)||[]).length,5);
  assert.match(html,/Escort plans · 1–8 of 16/);assert.match(html,/Relief plans · 17–17 of 17/);
  assert.doesNotMatch(html,/<details class="contested-choice-group"[^>]* open/);
});

test('actual account field shapes expose retained experience, directional timing and conserved receipts',()=>{
  const v=all();
  Object.assign(v.contestedBody.sites[0],{descriptions:['Retained interrupted account: 18 biomass actually gathered.'],network:{mode:'distributed',localSeconds:95},downstream:[{name:'River',description:'Measured river effects.',waterChange:-.023,soilChange:-.004,nextArrival:30}]});
  Object.assign(v.contestedFreight.sites[0],{agreements:[{name:'Canal cargo',delivered:40,shortage:10,defaults:1,path:'Marsh → Canal'}],markets:[{name:'Water workshop',serviceSeconds:90,customerPaid:14,displacedWork:3,alternative:'Building'}]});
  const body=contestedPanel(state(),v,'body'),freight=contestedPanel(state(),v,'freight');
  for(const value of ['18 biomass actually gathered','Local discretion','Time apart','1 min 35 seconds','-2.3%','-0.4%','Next arrival','30 seconds'])assert(body.includes(value),value);
  for(const value of ['40 kg','10 kg','Current route','Marsh → Canal','1 min 30 seconds','14 kg','Independent substitute','Building'])assert(freight.includes(value),value);
});

test('the source next funded step remains prominent even when it needs confirmation',()=>{
  const v=all();v.contestedPolitics.sites[0].actions=[action({action:'contested-politics-fund',label:'Fund the current investigation',payload:{id:'investigation',confirm:true},confirmation:'Commit 18 from the civic treasury.',cost:18}),action({action:'contested-politics-select',label:'Propose another approach'}),action({action:'contested-politics-acknowledge',label:'Hear the successor'})];
  const html=contestedPanel(state(),v,'politics'),fold=html.indexOf('<details class="contested-alternatives"');
  assert(html.indexOf('Fund the current investigation')<fold);assert(html.indexOf('Commit 18 from the civic treasury')<fold);assert(html.indexOf('Hear the successor')<fold);assert(html.indexOf('Propose another approach')>fold);
});

test('shared terms disclose named parties, exact limits, proof failures and each response',()=>{
  const v=all();v.contestedStrategy.sites[0].settlements=[{id:'accord',name:'Canal agreement',status:'counteroffered',participants:['Your body','Canal council','Workshop union'],playerPaid:12,metrics:[{label:'Canal delegation paid',value:6,unit:'kg'}],replies:[{actorName:'Canal council',response:'counteroffer',reason:'Keep extraction below thirty-five percent.'}],clauses:[{id:'extract',name:'Bounded extraction',type:'extraction',siteName:'Canal',actorName:'Canal council',limit:.35,description:'Limits the actual local gathering rate.'},{id:'army',name:'Military limit',type:'military-limit',limit:2,description:'Only two stationed bodies.'},{id:'notice',name:'Notice and remedy',type:'dispute',limit:30,proofReason:'The independent inspection has stopped.'}]}];
  const html=contestedPanel(state(),v,'strategy');
  for(const value of ['Participants: Your body, Canal council, Workshop union','Exact agreement terms · 3','Maximum extraction','35%','Maximum stationed bodies','Required notice','30 seconds','The independent inspection has stopped','Canal council: counteroffer','6 kg','Paid by your body'])assert(html.includes(value),value);
});

test('funded plans show their located budget and withdrawal limits without treating rescued residents as cargo',()=>{
  const v=all();v.contestedStrategy.sites[0].plans=[{id:'rescue',name:'Protect a willing evacuation',objective:'rescue',sourceName:'Marsh',targetName:'Canal',budget:140,reserve:40,escrowSupport:70,carriedSupply:15,withdrawAt:.5,minReadiness:.35,maxSeconds:600,holdSeconds:30,delivered:9}];
  const html=contestedPanel(state(),v,'strategy');
  for(const value of ['Supporting place','Destination','Committed budget','140 kg','Supply still set aside','70 kg','40 kg','50%','35%','10 min','Willing residents arrived'])assert(html.includes(value),value);
  assert.doesNotMatch(html,/9 kg/);
});

test('missing formations provide source-owned recovery links to movement and local growth',()=>{
  const html=contestedAction(action({action:'contested-strategy-plan',ok:false,reason:'Bring a supplied formation here first.',prerequisite:{tab:'operations',label:'Bring formations here'},growth:{tab:'map',label:'Grow defensive bodies here',siteId:'marsh'}}));
  assert.match(html,/disabled aria-disabled/);assert.match(html,/data-tab="operations">Bring formations here/);assert.match(html,/data-tab="map" data-inspect-site="marsh">Grow defensive bodies here/);
  assert.doesNotMatch(contestedAction(action({prerequisite:{tab:'untrusted',label:'Do not render'}})),/Do not render/);
});
