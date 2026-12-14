import test from 'node:test';
import assert from 'node:assert/strict';
import {planetaryClearanceContext,planetaryClearanceContextPanel} from '../src/planetary-clearance-context-ui.js';
import {planetaryInvasionPanel} from '../src/planetary-invasion-ui.js';

const finding=(extra={})=>({id:'returned-supply',question:'supply',targetTheaterId:'a',available:true,stale:false,signal:'productive-activity',estimate:'Productive heat was observed.',unknown:'Exact stores and future changes remain unknown.',confidence:'single-local-estimate',ageSeconds:90,...extra});
function view(){
 const a={id:'a',name:'Atlantic',domainId:'africa',latitude:0,longitude:0,neighborIds:['b'],areaKm2:100,controlledAreaKm2:100,consumedAreaKm2:0,convertedAreaKm2:0,tissueKg:1e6,roles:{assault:2e5,infiltration:0,defense:1e5,feeding:2e5,freight:2e5,synapse:2e5},reserveKg:1e5,fuelKg:1e5,stockKg:10,population:0,displaced:0,captured:0,namedSites:[],pursuitTargets:[{id:'seen-force',operationName:'Known defensive column',personnel:20,equipmentUnits:1,supplied:true}],operational:{modes:[{id:'extracting-raid'}]},clearance:{enabled:false,lastReason:'Standing final-front clearance becomes available after national productive fronts collapse.',startOffer:{action:'planetary-clearance-start',payload:{theaterId:'a',assaultKg:1000,defenseKg:1000,infiltrationKg:0,fuelKg:1000,lossLimitKg:1000},quote:{ok:false,reason:'Standing final-front clearance becomes available after national productive fronts collapse.'}}}};
 return {active:true,visible:true,theaters:[a,{...a,id:'b',name:'Congo',namedSites:[],clearance:null}],operations:[],shipments:[],links:[],knowledge:{visible:true,findings:[],holders:[{id:'a'}]},fronts:[],profiles:[],roles:[],capabilities:[],sources:[],news:[],totals:{},objective:{}};
}
const panel=v=>planetaryClearanceContextPanel(v,v.theaters[0]);

test('local formations and fully controlled ground do not produce a false territorial industry shortcut',()=>{
 const v=view(),before=structuredClone(v),html=panel(v);
 assert.match(html,/Global standing-pursuit prerequisite/);assert.match(html,/does not establish a productive base in the selected theater/);
 assert.match(html,/count alone does not locate its support base/);assert.match(html,/requires positive unheld frontage/);
 assert.match(html,/Manual pursuit remains a separate paid choice/);assert.match(html,/No returned supply clue/);
 assert.match(html,/data-section="planetary-remaining-work"/);assert.match(html,/data-invasion-prepare="knowledge-recon-a"/);
 assert.doesNotMatch(html,/data-invasion-prepare="assault-a"|operational-extracting-raid|data-action=/);assert.deepEqual(v,before);
});

test('a current positive returned supply clue links only the existing raid review with exact evidence',()=>{
 const v=view();v.knowledge.findings=[finding()];const before=structuredClone(v),html=panel(v),m=planetaryClearanceContext(v,v.theaters[0]);
 assert.equal(m.raid,true);assert.match(html,/90 native seconds old; single-local-estimate/);
 assert.match(html,/data-invasion-prepare="operational-extracting-raid-a"/);assert.match(html,/&quot;reconId&quot;:&quot;returned-supply&quot;/);
 assert.match(html,/current native review decides eligibility and cost/);assert.match(html,/does not establish continuing supply, affordability or success/);
 assert.match(html,/grants no ground or captives/);assert.doesNotMatch(html,/data-action=|data-invasion-form=/);assert.deepEqual(v,before);
});

test('quiet, stale, unavailable, unrelated and unknown-mode evidence never endorses a local raid',()=>{
 for(const extra of [{signal:'quiet-supply'},{stale:true},{available:false},{targetTheaterId:'b'},{question:'approach'}]){
  const v=view();v.knowledge.findings=[finding(extra)];assert.equal(planetaryClearanceContext(v,v.theaters[0]).raid,false);assert.doesNotMatch(panel(v),/data-invasion-prepare="operational-extracting-raid-a"/);
 }
 const v=view();v.knowledge.findings=[finding()];v.theaters[0].operational=null;assert.doesNotMatch(panel(v),/data-invasion-prepare="operational-extracting-raid-a"/);
 v.theaters[0].operational={modes:[{id:'extracting-raid'}]};v.theaters[0].tissueKg=0;assert.equal(planetaryClearanceContext(v,v.theaters[0]).raid,false);
});

test('an occupied exact local assault approach shows its known target and receipt, not a second raid',()=>{
 for(const status of ['deploying','fighting','returning']){
  const v=view();v.knowledge.findings=[finding()];v.operations=[{id:'assigned',kind:'assault',objective:'pursuit',targetFormationId:'seen-force',sourceTheaterId:'a',targetTheaterId:'a',status}];
  const html=panel(v);assert.match(html,/Atlantic → Atlantic/);assert.match(html,/Formation 1 · Known defensive column/);assert.ok(html.includes(`(${status})`));
  assert.match(html,/data-section="invasion-operation-assigned"/);assert.match(html,/same approach, must wait/);assert.doesNotMatch(html,/data-invasion-prepare="operational-extracting-raid-a"/);
 }
});

test('other approaches, finished duties and different owners are not misidentified as occupying this local assault slot',()=>{
 for(const extra of [{sourceTheaterId:'b'},{targetTheaterId:'b'},{status:'won'},{kind:'roundup'}]){
  const v=view();v.knowledge.findings=[finding()];v.operations=[{id:'other',kind:'assault',sourceTheaterId:'a',targetTheaterId:'a',status:'fighting',...extra}];
  assert.equal(planetaryClearanceContext(v,v.theaters[0]).occupied,undefined);assert.match(panel(v),/data-invasion-prepare="operational-extracting-raid-a"/);
 }
});

test('fresh native standing offer overrides a historical global blocker without implying all work is done',()=>{
 const v=view();v.theaters[0].clearance.startOffer.quote={ok:true};
 assert.equal(planetaryClearanceContext(v,v.theaters[0]).globalProductiveGate,false);assert.doesNotMatch(panel(v),/Global standing-pursuit prerequisite/);
 assert.match(panel(v),/not a complete blocker list/);
});

test('known remote and stale clues retain their scope, confidence and uncertainty without hidden proof leakage',()=>{
 const v=view();v.knowledge.findings=[finding({targetTheaterId:'b',stale:true,estimate:'Old remote heat.'}),finding({id:'unknown',targetTheaterId:'secret',estimate:'DO NOT SHOW'})];v.proof={war:{productiveTheaters:['secret'],reserveTheaters:['secret']}};
 const html=panel(v);assert.match(html,/Congo/);assert.match(html,/historical, recheck before ordering/);assert.match(html,/Exact stores and future changes remain unknown/);assert.doesNotMatch(html,/DO NOT SHOW|secret|operational-extracting-raid/);
 v.knowledge.holders=[];assert.doesNotMatch(panel(v),/data-invasion-prepare="knowledge-recon-a"/);
 v.knowledge.visible=false;assert.doesNotMatch(panel(v),/Old remote heat/);
});

test('shared invasion renderer reaches the corrected helper without modifying the standing preset or manual pursuit',()=>{
 const v=view();v.knowledge={visible:true,findings:[finding()],holders:[]};const before=structuredClone(v),html=planetaryInvasionPanel(v,{selectedId:'a'});
 assert.match(html,/Global standing-pursuit prerequisite/);assert.match(html,/data-invasion-prepare="operational-extracting-raid-a"/);
 assert.match(html,/data-invasion-form-id="operational-extracting-raid-a"/);assert.match(html,/data-invasion-form-id="pursuit-a"/);
 assert.doesNotMatch(html,/Inspect the existing industrial-supply objective/);assert.match(html,/data-invasion-review="clearance-start-a"/);
 assert.deepEqual(v,before);
});

test('context and receipt attributes escape labels and remain navigation-only',()=>{
 const v=view();v.theaters[0].name='<unsafe>';v.knowledge.findings=[finding({estimate:'<script>alert(1)</script>'})];v.operations=[{id:'id"<unsafe>',kind:'assault',sourceTheaterId:'a',targetTheaterId:'a',status:'fighting'}];
 const html=panel(v);assert.match(html,/&lt;unsafe&gt;/);assert.match(html,/&lt;script&gt;/);assert.match(html,/invasion-operation-id&quot;&lt;unsafe&gt;/);assert.doesNotMatch(html,/<unsafe>|<script>|data-action=|data-invasion-form=/);
});
