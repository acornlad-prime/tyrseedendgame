import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {planetaryNuclearWarnings,planetaryWorkSummary} from '../src/planetary-invasion-ui.js';
import {planningPanel} from '../src/planning-ui.js';
test('strategic warning keeps threat time and response outside proof disclosure',()=>{
 const html=planetaryNuclearWarnings({elapsed:10,theaters:[{id:'a',name:'Known place'}],nuclear:{warnings:[{status:'launched',targetTheaterId:'a',impactAt:30}]}});
 assert.match(html,/Known place/);assert.match(html,/salvo launched/);assert.ok(html.indexOf('Respond in Operations')<html.indexOf('<details'));assert.match(html,/hidden remaining inventory/);
});
test('selected front exposes actual repair without inventing work or pooling accounts',()=>{
 const v={active:true,theaters:[{id:'a',name:'Local',immatureKg:4,availableReserveKg:30,standingHarvest:{enabled:true}},{id:'b',name:'Other'}],cognition:{attention:{homeComponentId:'home',components:[{id:'isolated',holderIds:['a'],capacity:1,demand:5}]},commandRoutes:{byComponent:{isolated:[{fromId:'a',toId:'b',linkId:'ab',reason:'No mature transport tissue',repair:{theaterId:'a',amountKg:12}}]}}},parallelWork:{criticalPath:[{theaterId:'b',name:'Other',paused:true,seconds:null}]}};
 const before=JSON.stringify(v),html=planetaryWorkSummary(v,'a');assert.match(html,/Local · orders and supply/);assert.match(html,/Review route repair/);assert.match(html,/data-invasion-prepare="repair-ab"/);assert.match(html,/Campaign-wide paid mineral extraction at Other/);assert.match(html,/held by your order/);assert.equal(JSON.stringify(v),before);
});
test('campaign summary is an optional compact objective, not a repeated full page',()=>{
 const html=planningPanel({}, {planningSummary:{version:1,goal:{title:'Objective',description:'Detail',navigation:{tab:'operations'}}}});
 assert.match(html,/<details data-key="campaign-objective"><summary>/);assert.match(html,/Research and construction are ordered at their own controls/);
});
test('shell integrates real help, scoped resource header, and mounted remedy navigation',()=>{
 const s=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
 assert.match(s,/global-help.*data-ui="help"/);assert.match(s,/!\['operations','planet'\]\.includes\(tab\)\?nativeBodyResourceHeader/);
 assert.match(s,/target.dataset.section\|\|'invasion-nuclear-response'/);assert.match(s,/selected-front-reference/);
 assert.match(s,/bindChronicleWorkspace/);assert.match(s,/chronicleWorkspacePanel\(presentationLogs/);
});

test('imported memories do not masquerade as newly unlocked screens',()=>{
 const s=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
 assert.match(s,/state=candidate;[^\n]*knownNavigation=null;newNavigation=\[\];/);
});

test('static entry actually loads the focused workspace styles',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 for(const file of ['patterns-workspace','chronicle-workspace','comprehension-workspace'])assert.ok(html.includes(`href="./src/${file}.css"`));
});

test('Earth compares region accounts rather than borrowing an unrelated operation budget',()=>{
 const s=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
 assert.match(s,/tab==='planet'\?'<section class="resources earth-scope-header"/);
 assert.match(s,/Regional accounts are shown with the selected region below/);
});

test('regional fronts use actual domain mapping and connect cutoffs to native controls',async()=>{
 const {regionalFrontLinks}=await import('../src/planetary-world-ui.js');
 const view={planetaryInvasion:{theaters:[{id:'real',domainId:'d',name:'Actual front',tissueKg:1}],cognition:{attention:{homeComponentId:'home',components:[{id:'isolated',holderIds:['real']}]}}}};
 const html=regionalFrontLinks(view,{id:'domain:d',domainId:'d',discovered:true});
 assert.match(html,/Actual front/);assert.match(html,/data-invasion-open="real" data-section="invasion-command-route"/);
 assert.equal(regionalFrontLinks(view,{id:'domain:d',domainId:'d',discovered:false}),'');
});

test('body choices precede repeated metrics and tool selection reveals actual controls',()=>{
 const body=readFileSync(new URL('../src/body-workspace-ui.js',import.meta.url),'utf8'),app=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
 assert.ok(body.indexOf('${tools}<dl class="body-status-metrics">')>=0);
 assert.match(app,/revealSectionTarget\(document,'body-workspace-content'\)/);
});
test('Earth distinguishes installed organ area from supplied thin field',()=>{
 const src=readFileSync(new URL('../src/planetary-world-ui.js',import.meta.url),'utf8');
 assert.match(src,/Installed regional organs/);assert.match(src,/Supplied thin field network/);assert.match(src,/larger organ districts remain absent/);
});
