import test from 'node:test';
import assert from 'node:assert/strict';
import {planetaryKnowledgePanel} from '../src/planetary-knowledge-ui.js';
import {planetaryOperationalPanel} from '../src/planetary-war-operations-ui.js';

const finding=(extra={})=>({id:'supply-receipt',targetTheaterId:'a',question:'supply',signal:'productive-activity',suggestedObjective:'industry',available:true,stale:false,ageSeconds:90,estimate:'Productive heat was observed.',confidence:'single-local-estimate',unknown:'Exact stores and later changes remain unknown.',...extra});
const view=(extra={})=>({visible:true,holders:[{id:'a',name:'Local body',infiltrationKg:1000,channels:{channels:[],range:'Local only'},targets:[{id:'a',name:'Local theater'}]}],findings:[finding()],records:[],questions:[],depths:[],sources:[],...extra});
const render=(v,options)=>planetaryKnowledgePanel(v,'a',options);

test('current productive supply findings navigate to the exact existing non-conquest review, never territorial conquest',()=>{
 const v=view(),before=structuredClone(v),html=render(v);
 assert.match(html,/data-invasion-prepare="operational-extracting-raid-a"/);
 assert.match(html,/&quot;targetTheaterId&quot;:&quot;a&quot;,&quot;reconId&quot;:&quot;supply-receipt&quot;/);
 assert.doesNotMatch(html,/data-invasion-prepare="assault-a"/);assert.match(html,/current native review decides eligibility and cost/);
 assert.match(html,/continuing supply, affordability and success are not established/);assert.match(html,/No ground or captives are awarded/);
 assert.match(html,/Observed 1.5 game min ago/);assert.match(html,/single-local-estimate/);assert.match(html,/Exact stores and later changes remain unknown/);assert.deepEqual(v,before);
 const t={id:'a',name:'Local theater',tissueKg:1000,controlledAreaKm2:100,areaKm2:100,roles:{assault:500,defense:100},fuelKg:100,neighborIds:[]};
 const existing=planetaryOperationalPanel({theaters:[t],operations:[],links:[],knowledge:{findings:v.findings}},t);
 assert.match(existing,/data-invasion-form-id="operational-extracting-raid-a"/);assert.match(existing,/&quot;operationMode&quot;:&quot;extracting-raid&quot;/);assert.match(existing,/value="supply-receipt"/);
});

test('quiet supply observations do not route to conquest even when their old suggested objective is territory',()=>{
 const html=render(view({findings:[finding({signal:'quiet-supply',suggestedObjective:'territory',estimate:'No sustained productive heat was resolved here.'})]}));
 assert.match(html,/Inspect known supply and pursuit choices/);assert.match(html,/data-invasion-open="a" data-section="invasion-orders-start"/);
 assert.match(html,/does not establish an active local supply target/);assert.doesNotMatch(html,/data-invasion-prepare="(?:assault|operational-extracting-raid)-a"/);
});

test('legacy or unmatched industry signals use known-context inspection without inventing applicable raid evidence',()=>{
 for(const extra of [{signal:'legacy-qualitative'},{question:'approach'},{signal:undefined}]){
  const html=render(view({findings:[finding(extra)]}));assert.match(html,/Inspect known supply and pursuit choices/);assert.doesNotMatch(html,/data-invasion-prepare="(?:assault|operational-extracting-raid)-a"/);
 }
});

test('stale, unavailable and incomplete findings preserve disclosure without actionable shortcuts',()=>{
 for(const extra of [{stale:true},{stale:undefined},{available:false,signal:'unresolved'},{suggestedObjective:null}]){
  const html=render(view({findings:[finding(extra)]}));assert.match(html,/Productive heat was observed/);assert.match(html,/Exact stores and later changes remain unknown/);
  assert.doesNotMatch(html,/Inspect local supply-raid review|Inspect known supply and pursuit choices|Inspect a paid operation using/);
  if(extra.stale)assert.match(html,/historical, recheck before ordering/);
 }
});

test('non-supply territorial observations retain their exact existing review and finding context',()=>{
 const html=render(view({findings:[finding({question:'approach',signal:'maintained-defense',suggestedObjective:'territory'})]}));
 assert.match(html,/data-invasion-prepare="assault-a"/);assert.match(html,/&quot;objective&quot;:&quot;territory&quot;/);assert.match(html,/&quot;reconQuestion&quot;:&quot;approach&quot;/);assert.match(html,/&quot;reconId&quot;:&quot;supply-receipt&quot;/);
 assert.doesNotMatch(html,/operational-extracting-raid-a/);
});

test('absent current holder or mismatched target cannot expose a local raid shortcut',()=>{
 let html=render(view({holders:[]}));assert.match(html,/Returned local knowledge/);assert.doesNotMatch(html,/Inspect local supply-raid review/);
 html=render(view({findings:[finding({targetTheaterId:'b',estimate:'Remote finding'})]}));assert.doesNotMatch(html,/Remote finding|supply-receipt|Inspect local supply-raid review/);
});

test('closed and deferred knowledge panels retain their existing lazy controls boundary',()=>{
 const v=view();let html=render(v,{expanded:new Set()});assert.doesNotMatch(html,/supply-receipt|Inspect local supply-raid review/);
 html=render(v,{expanded:new Set(['knowledge-a'])});assert.match(html,/Inspect local supply-raid review/);
 v.holders[0].detailsStatus='deferred';html=render(v,{expanded:new Set(['knowledge-a'])});assert.match(html,/Updating the current reconnaissance controls/);assert.doesNotMatch(html,/supply-receipt/);
});

test('finding labels and IDs stay escaped and shortcuts never commit an action',()=>{
 const html=render(view({findings:[finding({id:'receipt"<unsafe>',estimate:'<script>unsafe</script>'})]}));
 assert.match(html,/&lt;script&gt;/);assert.match(html,/receipt\\&quot;&lt;unsafe&gt;/);assert.doesNotMatch(html,/<script>|<unsafe>|data-action=/);
});
