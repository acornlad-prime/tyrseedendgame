import test from 'node:test';
import assert from 'node:assert/strict';
import {chronicleResults,chronicleWorkspacePanel,CHRONICLE_PAGE_SIZE,bindChronicleWorkspace} from '../src/chronicle-workspace-ui.js';
const sites=[{id:'home',name:'Home Port'},{id:'away',name:'Far Shore'}];
test('all retained logs remain searchable and pageable without mutation',()=>{
 const logs=Array.from({length:507},(_,id)=>({id,time:id,text:`Home Port event ${id}`,tone:'story'})),before=structuredClone(logs);
 const ids=[];for(let page=0;page<17;page++){const r=chronicleResults(logs,{page},{sites});assert.ok(r.rows.length<=CHRONICLE_PAGE_SIZE);ids.push(...r.rows.map(x=>x.entry.id));}
 assert.equal(new Set(ids).size,507);assert.equal(chronicleResults(logs,{query:'event 0'},{sites}).rows[0].entry.id,0);assert.deepEqual(logs,before);
 assert.equal(chronicleResults(logs,{page:999},{sites}).page,16);
});
test('search, type and named place filters intersect; absent places are not fabricated',()=>{
 const logs=[{text:'Warning at Home Port',tone:'warning'},{text:'The assigned defense interval is complete.',siteId:'away'},{text:'The ark reaches Far Shore.',tone:'story'}];
 assert.equal(chronicleResults(logs,{type:'routine',place:'away'},{sites}).total,1);
 assert.equal(chronicleResults(logs,{type:'warning',query:'home',place:'home'},{sites}).total,1);
 assert.equal(chronicleResults(logs,{place:'secret'},{sites}).total,0);
 const html=chronicleWorkspacePanel(logs,{}, {sites,vessels:[{id:'vessel-1',name:'My ark'}]});
 assert.match(html,/identity was not recorded/);assert.doesNotMatch(html,/Vessel: My ark/);assert.match(html,/data-inspect-site="away"/);assert.match(html,/Historical warning/);
});
test('only explicit vessel identity is named and markup is escaped',()=>{
 const html=chronicleWorkspacePanel([{text:'vessel-10 departed <script>',tone:'story'}],{query:'departed'},{vessels:[{id:'vessel-1',name:'Wrong'},{id:'vessel-10',name:'Right'}]});
 assert.match(html,/Vessel: Right/);assert.doesNotMatch(html,/Vessel: Wrong|<script>/);
 const shown=chronicleWorkspacePanel([{text:'vessel-10 departed <script>',tone:'story'}],{},{vessels:[{id:'vessel-10',name:'Right'}]});assert.match(shown,/&lt;script&gt;/);
});
test('delegated controls reset pagination when criteria change and clean up listeners',()=>{
 const handlers={},updates=[],root={addEventListener:(k,f)=>handlers[k]=f,removeEventListener:k=>delete handlers[k]};
 const unbind=bindChronicleWorkspace(root,{onChange:p=>updates.push(p)});
 handlers.change({target:{dataset:{chronicleField:'type'},value:'routine'}});
 handlers.submit({preventDefault(){},target:{closest:()=>({querySelector:()=>({value:'arrival'})})}});
 assert.deepEqual(updates,[{type:'routine',page:0},{query:'arrival',page:0}]);unbind();assert.equal(Object.keys(handlers).length,0);
});
test('history has page controls above and below results and searches friendly vessel labels',()=>{
 const vessels=[{id:'vessel-3',role:'carrier',name:'Harvest carrier vessel-3'}],logs=Array.from({length:40},(_,id)=>({id,text:'The Harvest carrier vessel-3 reaches Home Port.',tone:'story'}));
 const html=chronicleWorkspacePanel(logs,{query:'Harvest carrier 3'},{sites,vessels});
 assert.equal((html.match(/>Older<\/button>/g)||[]).length,2);assert.ok(html.indexOf('>Older</button>')<html.indexOf('<ul class="log-list">'));
 assert.match(html,/40 matching records/);assert.match(html,/Harvest carrier 3 reaches/);assert.doesNotMatch(html,/vessel-3/);assert.equal(logs[0].text,'The Harvest carrier vessel-3 reaches Home Port.');
});
test('friendly labels replace only exact known identity, not another vessel or absent history',async()=>{
 const {vesselDisplayText}=await import('../src/vessel-display-ui.js');
 assert.equal(vesselDisplayText('vessel-3 and vessel-30 and Harvest carrier vessel-30 and The ark',[{id:'vessel-3',role:'carrier'}]),'Harvest carrier 3 and vessel-30 and Harvest carrier vessel-30 and The ark');
});
test('repeated ordinary transit is routine without hiding losses or important story outcomes',async()=>{
 const {chronicleImportance}=await import('../src/chronicle-workspace-ui.js');
 const transit=[
 'The ark departs for Home Port. 180 biomass is committed to the passage.',
 'The ark reaches Home Port. Arrival is a new responsibility, not an ending.',
 'The Harvest carrier vessel-5 departs from Far Shore for Home Port. 100 biomass is committed to the passage.',
 'The Inhabited ark 3 reaches Far Shore. Arrival is a new responsibility, not an ending.'
 ].map((text,id)=>({id,text,tone:'story'}));
 for(const row of transit)assert.equal(chronicleImportance(row),'routine');
 const important=[{text:'The ark exhausts its reserve. Lives are lost.',tone:'warning'},
 {text:'The ark holds off Home Port. Its groups remain aboard.',tone:'story'},
 {text:'Rebellion at Home Port interrupts services.',tone:'story'},
 {text:'Home Port restores civic services.',tone:'story'},
 {...transit[0],tone:'warning'}];
 for(const row of important)assert.equal(chronicleImportance(row),'important');
 const logs=[...transit,...important],before=structuredClone(logs);
 assert.equal(chronicleResults(logs,{type:'important'},{sites}).total,important.length);
 assert.equal(chronicleResults(logs,{type:'routine'},{sites}).total,transit.length);
 assert.equal(chronicleResults(logs,{query:'arrival is a new responsibility'},{sites}).total,2);
 assert.equal(chronicleResults(logs,{}, {sites}).total,logs.length);assert.deepEqual(logs,before);
 const html=chronicleWorkspacePanel(transit,{}, {sites});assert.match(html,/Routine activity/);assert.doesNotMatch(html,/Important record/);assert.match(html,/identity was not recorded/);
});
test('received transport receipts retain exact material outcomes without guessing legacy identity',async()=>{
 const {chronicleFleetReceipts}=await import('../src/chronicle-workspace-ui.js');
 const vessels=[{id:'vessel-5',role:'carrier',controllerId:'player'}],fleetHistory=[
 {id:'fleet-event-1',kind:'arrived',vesselId:'vessel-5',actorId:'player',siteId:'away',targetId:'away',time:20,amount:0},
 {id:'fleet-event-2',kind:'unloaded',vesselId:'vessel-5',actorId:'player',siteId:'away',targetId:'away',time:20,amount:5.91075},
 {id:'fleet-event-3',kind:'unloaded',vesselId:'secret',actorId:'player',siteId:'secret',time:21,amount:999},
 {id:'fleet-event-4',kind:'unloaded',vesselId:'vessel-5',actorId:'other',siteId:'away',time:21,amount:999}];
 const input=structuredClone(fleetHistory),logs=[{id:1,time:19,text:'The ark reaches Far Shore.',tone:'story'}],context={sites,vessels,fleetHistory};
 const receipts=chronicleFleetReceipts(context);assert.equal(receipts.length,2);assert.match(receipts[1].text,/5.91 kg/);
 const result=chronicleResults(logs,{query:'Harvest carrier 5'},context);assert.equal(result.total,2);assert.equal(result.rows[0].entry.id,'receipt-fleet-event-2');
 const html=chronicleWorkspacePanel(logs,{},context);assert.match(html,/identity was not recorded/);assert.match(html,/data-chronicle-vessel="vessel-5"/);assert.match(html,/data-inspect-site="away"/);assert.match(html,/not current stock or its net change/);assert.doesNotMatch(html,/999|secret/);assert.deepEqual(fleetHistory,input);
});
