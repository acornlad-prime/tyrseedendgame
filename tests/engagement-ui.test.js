import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {engagementAction,engagementPanel,engagementNotice} from '../src/engagement-ui.js';
const action = extra => ({id:'offer',label:'Accept inspected service',action:'life-engagement-choose',payload:{id:'service-estuary',choiceId:'inspection'},ok:true,reason:'',costLabel:'120 kg from your local reserve · 2 attention',consequence:'Local inspectors can suspend service if you break the agreement.',obligation:'Preserve independent homes and the right to leave.',...extra});
function fixture() {return {engagement:{visible:true,summary:'Meet the people who depend on your growing coast.',attention:{used:2,capacity:8},operations:[{id:'service-estuary',title:'A coastline that feeds cities',siteName:'Estuary',stageName:'Negotiate access',status:'terms',awaitingDecision:true,description:'Three governments want food without surrendering sovereignty.',population:80000000,choices:[action()]},{id:'port',title:'Prepare the departure ports',siteName:'Launch coast',stageName:'Reception work',status:'working',progress:30,duration:120,description:'The local union is preparing receiving shelters.',choices:[]}],policies:[{id:'estuary-priority',title:'Estuary network',siteName:'Estuary',currentLabel:'Continuity',description:'Choose how to share your limited physical capacity.',choices:[action({action:'life-engagement-policy',payload:{regionId:'estuary',policy:'resilience'},label:'Favor resilience',consequence:'Reserve capacity improves continuity but reduces peak output.'})]}],institutions:[{id:'council',name:'Estuary Assembly',stance:'Cooperation depends on kept promises.',promises:[{text:'Keep exits open',status:'kept'}],history:[{text:'Inspectors returned after your agreement.',at:120}]}]}};}

test('engagement rendering requires explicit public visibility and does not inspect hidden state',()=>{
 const secret={sites:[{name:'Hidden capital',population:987654321}],engagement:fixture().engagement};
 for(const view of [{},{engagement:{visible:false}},{engagement:{visible:true}}]){assert.equal(engagementPanel(secret,view),'');assert.equal(engagementNotice(secret,view),'');}
 const html=engagementPanel(secret,fixture());assert.doesNotMatch(html,/Hidden capital|987654321/);
});
test('ongoing work exposes real terms, population scale, obligations and current progress',()=>{
 const v=fixture(),before=structuredClone(v),html=engagementPanel({},v);
 for(const text of ['80,000,000 people affected','120 kg from your local reserve','2 / 8 attention committed','right to leave','30 / 120 seconds of work','Time will not choose an answer'])assert.ok(html.includes(text),text);
 assert.match(html,/<progress aria-label="Prepare the departure ports progress" value="30" max="120"/);
 assert.deepEqual(v,before);
});
test('pending decisions remain open and first while extra passive work is progressively disclosed',()=>{
 const v=fixture();v.engagement.operations.unshift({...v.engagement.operations[1],id:'quiet-1'},{...v.engagement.operations[1],id:'quiet-2'});
 const html=engagementPanel({},v);
 assert.ok(html.indexOf('engagement-operation-service-estuary')<html.indexOf('engagement-operation-quiet-1'));
 assert.match(html,/<article class="engagement-operation is-waiting" data-key="engagement-operation-service-estuary"/);
 assert.match(html,/<details class="engagement-operation" data-key="engagement-operation-quiet-2"/);
});
test('action quotes fail closed if permission or consequence information is missing',()=>{
 for(const override of [{ok:undefined},{ok:false},{reason:undefined},{reason:'The council refuses entry.'},{costLabel:undefined},{consequence:undefined},{requiresConfirmation:true}])assert.match(engagementAction(action(override)),/disabled aria-disabled="true"/);
 const html=engagementAction(action({confirmation:'Old terms end immediately.',requiresConfirmation:true}));
 assert.match(html,/data-pressure-confirm="Old terms end immediately/);assert.doesNotMatch(html,/disabled/);
 assert.equal(engagementAction(action({action:'unrelated-action'})),'');assert.equal(engagementAction(action({payload:[]})),'');
});
test('payload and all display copy are escaped, not used as HTML',()=>{
 const bad='<img src=x onerror=alert(1)>',v=fixture();v.engagement.summary=bad;v.engagement.operations[0].title=bad;v.engagement.institutions[0].history=[bad];v.engagement.operations[0].choices=[action({label:bad,payload:{id:'a"<b'},costLabel:bad,obligation:bad})];
 const html=engagementPanel({},v);assert.doesNotMatch(html,/<img|onerror="/);assert.match(html,/&lt;img/);assert.match(html,/&quot;id&quot;:&quot;a\\&quot;&lt;b&quot;/);
});
test('network priorities and institution memory stay separate and preserve current choices',()=>{
 const html=engagementPanel({},fixture());assert.match(html,/Current priority: Continuity/);assert.match(html,/Reserve capacity improves continuity but reduces peak output/);assert.match(html,/What you have promised/);assert.match(html,/Keep exits open · kept/);assert.match(html,/What they remember/);
 assert.match(html,/&quot;regionId&quot;:&quot;estuary&quot;,&quot;policy&quot;:&quot;resilience&quot;/);
});
test('global decision notice links to the mounted Life section without taking an action',()=>{
 const v=fixture(),html=engagementNotice({},v);assert.match(html,/A decision is waiting/);assert.match(html,/data-tab="life" data-section="life-engagement"/);assert.doesNotMatch(html,/data-action=/);
 v.engagement.operations[0].awaitingDecision=false;assert.equal(engagementNotice({},v),'');
});
test('app mounts engagement in complete, partial and unlocated Life views and loads its responsive stylesheet',()=>{
 const app=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
 assert.match(app,/import \{engagementPanel,engagementNotice\}/);assert.equal((app.match(/engagementPanel\(state,view\)/g)||[]).length,3);
 assert.match(app,/unlocked.life\|\|view.engagement\?\.visible/);assert.match(app,/\$\{engagementNotice\(state,view\)\}/);
 assert.match(readFileSync(new URL('../index.html',import.meta.url),'utf8'),/\.\/src\/engagement-ui.css/);
 const css=readFileSync(new URL('../src/engagement-ui.css',import.meta.url),'utf8');assert.match(css,/@media\(max-width:760px\)/);assert.match(css,/minmax\(0,1fr\)/);assert.match(css,/focus-visible/);
});

test('delivery verification is not mislabeled as construction work',()=>{
 const v=fixture();Object.assign(v.engagement.operations[1],{status:'implementation',progress:15,duration:60});
 assert.match(engagementPanel({},v),/15 \/ 60 seconds of demonstrated delivery/);
 v.engagement.operations[1].progressLabel='seconds of port inspection';assert.match(engagementPanel({},v),/15 \/ 60 seconds of port inspection/);
});
