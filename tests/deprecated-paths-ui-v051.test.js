import {primaryPlan} from '../src/deprecated-paths.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src=fs.readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
const extract=name=>{const at=src.indexOf(`function ${name}(`);assert(at>=0,name);const end=src.indexOf('\n}',at);return src.slice(at,end+2);};
test('unsupported menu does not evaluate old controls until explicitly enabled',()=>{
 const state={deprecatedPathsEnabled:false};let calls=[];const stub=id=>()=>{calls.push(id);return `<section>${id}</section>`;};
 const render=new Function('state','deprecatedView','legacyLifeView','othersView','horizonsView','coexistenceSections','civicPowersPanel','planetaryUndertakingPanel',`${extract('deprecatedPathsView')};return deprecatedPathsView;`)(state,'life',stub('life'),stub('relations'),stub('horizons'),stub('coexistence'),stub('civic'),stub('undertaking'));
 let html=render({});assert.match(html,/deprecated \/ unsupported/);assert.match(html,/Enable unsupported paths/);assert.deepEqual(calls,[]);
 state.deprecatedPathsEnabled=true;html=render({});assert.deepEqual(calls,['life']);assert.match(html,/Disable optional offers/);assert.match(html,/data-deprecated-view="horizons"/);
 state.deprecatedPathsEnabled=false;render({});assert.deepEqual(calls,['life']);
});
test('deprecated coexistence is not assembled on primary pages, even while optional offers enabled',()=>{
 let calls=0;for(const tab of ['body','map','operations','life','horizons','lesser'])for(const enabled of [false,true]){const render=new Function('tab','state','coexistenceSections',`${extract('deprecatedCoexistence')};return deprecatedCoexistence;`)(tab,{deprecatedPathsEnabled:enabled},()=>{calls++;return 'old controls';});const before=calls;assert.equal(render({},'body'),tab==='lesser'&&enabled?'old controls':'');assert.equal(calls-before,tab==='lesser'&&enabled?1:0);}
});
test('legacy links do not silently opt in and core fleet links stay primary',()=>{
 const route=(tab,enabled,request,section)=>new Function('tab','state','deprecatedView',`${extract('requestedGameTab')};return [requestedGameTab(${JSON.stringify(request)},${JSON.stringify(section||'')}),deprecatedView,state.deprecatedPathsEnabled];`)(tab,{deprecatedPathsEnabled:enabled},'life');
 assert.deepEqual(route('body',false,'relations'),['lesser','relations',false]);assert.deepEqual(route('life',false,'life','life-politics-section'),['lesser','life',false]);assert.deepEqual(route('body',false,'horizons'),['horizons','life',false]);assert.deepEqual(route('lesser',true,'horizons'),['lesser','horizons',true]);assert.deepEqual(route('body',false,'life','life-world-incorporation'),['life','life',false]);
});
test('primary composition retains devouring transition, human accounts, custody and physical transport',()=>{
 const human=extract('humanFrontView'),transport=extract('transportView');for(const name of ['exodus','humanCoalitionsPanel','knowledgeActorsPanel','earthObserversPanel','predatoryCommunityPanel','hungerSwarmPanel'])assert(human.includes(name),name);
 assert(transport.includes('receivedLateView'));assert(transport.includes('fleetPanel'));assert(!transport.includes('experienceFinalesPanel'));const render=src.slice(src.indexOf('function renderMarkup'),src.indexOf('let lastMarkup'));assert(render.includes("['life','Human front'"));assert(render.includes("['lesser','Lesser paths'"));assert(!render.includes("['relations','Others'"));assert(!render.includes("['life','Life'"));assert(!render.includes('coexistence.waiting'));
});

test('primary human reports strip optional actions without erasing institutions, history or independent plans',()=>{
 const view={earthPolitics:{sites:[{id:'x',constituencies:[{name:'Workers',actions:[{action:'aid'}]}]}],responses:[{id:'r'}]},humanCoalitions:{actions:[{action:'fund'}],history:[{id:'h'}]},humanAgendas:{offers:[{id:'offer'}],plans:[{id:'autonomous'}],contracts:[{id:'old'}]}};
 const before=structuredClone(view),read=new Function(`${extract('readOnlyHumanView')};return readOnlyHumanView;`)(),out=read(view);
 assert.deepEqual(view,before);assert.deepEqual(out.earthPolitics.sites[0].constituencies[0].actions,[]);assert.deepEqual(out.humanCoalitions.actions,[]);assert.deepEqual(out.humanCoalitions.history,view.humanCoalitions.history);assert.deepEqual(out.humanAgendas.plans,view.humanAgendas.plans);assert.deepEqual(out.humanAgendas.contracts,view.humanAgendas.contracts);assert.deepEqual(out.humanAgendas.offers,[]);
 const strip=new Function(`${extract('readOnlyReportMarkup')};return readOnlyReportMarkup;`)();assert.equal(strip('<p>History</p><button data-action="aid">Fund</button><button data-tab="map">Inspect</button>'),'<p>History</p><button data-tab="map">Inspect</button>');
 const human=extract('humanFrontView');for(const name of ['hungerMindsPanel','hungerCommunitiesPanel','localIncorporationPanel'])assert(!human.includes(name),name);
});
test('main ecology preserves measured pools while optional civic controls remain in deprecated Map',()=>{
 const read=new Function(`${extract('readOnlyEcologyView')};return readOnlyEcologyView;`)(),view={livingPlanet:{regions:[{siteId:'x',pools:{water:1}}],controls:[{action:'care'}],settlementControls:[{action:'gift'}]}};const before=structuredClone(view),out=read(view);assert.deepEqual(view,before);assert.deepEqual(out.livingPlanet.regions,view.livingPlanet.regions);assert.deepEqual(out.livingPlanet.controls,[]);assert.deepEqual(out.livingPlanet.settlementControls,[]);assert(extract('deprecatedPathsView').includes('regionalDevelopmentPanel(state,view'));
});

test('preserved engagement decisions route to the marked secondary menu rather than an absent main panel',()=>{const run=new Function('state','tab','deprecatedView',extract('requestedGameTab')+';return requestedGameTab("life","life-engagement");');assert.equal(run({deprecatedPathsEnabled:false},'body','life'),'lesser');});

test('primary sidebar exits enabled lesser pages while internal links retain their secondary context',()=>{const run=new Function('state','tab','deprecatedView',extract('requestedGameTab')+';return [requestedGameTab("life","",true),requestedGameTab("horizons","",true),requestedGameTab("life")];');assert.deepEqual(run({deprecatedPathsEnabled:true},'lesser','life'),['life','horizons','lesser']);assert(src.includes("!!target.closest('.navigation')"));});

test('enabled secondary state does not leak alternate recommendations into primary pages',()=>{const select=p=>p.kind!=='treaty'&&(p.kind!=='resolve'||p.id==='exodus'),run=new Function('state','tab','microbialOriginAdult','primaryPlan',extract('primaryCampaignView')+';return primaryCampaignView;')({},'body',()=>true,select),view={objective:{title:'Help'},planning:{defaultKey:'resolve:partnership',plans:[{kind:'resolve',id:'partnership',key:'resolve:partnership'},{kind:'resolve',id:'exodus',key:'resolve:exodus'}]},devouringCampaign:{objective:{title:'Devour'},actions:[{action:'resolve',payload:{id:'partnership'}}],actionGroups:[{actions:[{action:'resolve',payload:{id:'exodus'}}]}]}};const before=structuredClone(view),out=run(view);assert.equal(out.objective.title,'Devour');assert.equal(out.planning.defaultKey,'resolve:exodus');assert.equal(out.planning.plans.length,1);assert.equal(out.devouringCampaign.actions.length,0);assert.deepEqual(view,before);});

test('regional fallback ending controls live only in Lesser Operations and preserve paid control access',()=>{
 assert.equal(primaryPlan({kind:'predatory-finale',key:'predatory-finale:departure:colony'}),false);assert.equal(primaryPlan({kind:'resolve',id:'exodus',key:'resolve:exodus'}),true);
 const operations=src.slice(src.indexOf('function operationsView'),src.indexOf('function operationsView')+15000);assert(!operations.includes('+predatoryFinalePanel(view.predatoryFinale)+campaignCommandPanel'));
 let called=0;const render=new Function('state','deprecatedView','coexistenceSections','predatoryFinalePanel',`${extract('deprecatedPathsView')};return deprecatedPathsView;`)({deprecatedPathsEnabled:true},'operations',()=>'',v=>{called++;assert.equal(v.current.status,'building');return '<section id="predatory-finale">Paid fallback controls</section>';});assert.match(render({predatoryFinale:{current:{status:'building'}}}),/Paid fallback controls/);assert.equal(called,1);
 const route=new Function('tab','state','deprecatedView',`${extract('requestedGameTab')};return [requestedGameTab('operations','predatory-finale'),deprecatedView,state.deprecatedPathsEnabled];`)('body',{deprecatedPathsEnabled:false},'life');assert.deepEqual(route,['lesser','operations',false]);
});
