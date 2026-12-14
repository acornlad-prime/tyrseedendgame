import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {act,getView,restoreGame} from '../src/engine.js';
import {forcesPanel,operationResultsPanel} from '../src/forces-ui.js';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const restore=path=>restoreGame(JSON.parse(read(path)));
const escape=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const helpers={escape,num:(x,d=0)=>Number(x).toFixed(d),icon:()=>'',actionButton:(label,action,id,reason,attrs='')=>`<button data-action="${action}" ${attrs}${reason?' disabled':''}>${label}</button>`};
const draft=s=>({kind:'defend',siteId:s.selectedSite,groupIds:[],support:40,withdrawAt:.35});
const view=s=>getView(s,{includePlanning:false});
const show=s=>forcesPanel(s,view(s),helpers,draft(s));
const formation='docs/qa/gameplay-integration-v060/';

test('retained native won order exposes the actual result and gross losses, not current stocks',()=>{
 const manifest=JSON.parse(read('docs/qa/v061-gameplay-inputs/manifest.json'));
 const entry=manifest.entries.find(x=>x.id==='battlefield-recovery'),text=read(entry.path);
 assert.equal(createHash('sha256').update(text).digest('hex'),entry.sha256);
 assert.equal(entry.provenance.kind,'authored-capacity-native-continuation');
 const s=restoreGame(JSON.parse(text)),before=JSON.stringify(s),v=view(s),projection=JSON.stringify(v),html=operationResultsPanel(v,helpers);
 assert.equal(s.forces.operations[0].status,'won');assert.equal(s.forces.operations[0].support,0);
 assert.match(html,/data-key="operation-results"/);assert.match(html,/data-key="operation-result-o7"/);
 assert.match(html,/Secure Frei–Escudero research hub · won/);
 assert.match(html,/Fildes moraine → Frei–Escudero research hub/);
 assert.match(html,/Starting supplies committed: <strong>300 kg/);
 assert.match(html,/Recorded material losses: <strong>140 kg/);
 assert.match(html,/Its residents and productive industry remain\. Control now depends on a local garrison/);
 assert.match(html,/not current control, reserves or surviving bodies/);
 assert.match(html,/not a fuel-spent total/);assert.match(html,/recovered tissue does not erase them/);
 assert.doesNotMatch(html,/300 kg (?:spent|refunded)|1\.26 t|Assigned strength|Opposition|Supplies carried|data-action=/);
 assert.doesNotMatch(html,/<details[^>]*\bopen\b/);
 assert.equal(JSON.stringify(s),before);assert.equal(JSON.stringify(v),projection);
 const full=forcesPanel(s,v,helpers,draft(s));
 assert(full.indexOf('data-action="operation"')<full.indexOf('data-key="operation-results"'));
 assert(full.indexOf('data-key="operation-results"')<full.indexOf('Bodies and formations'));
});

test('actual holding and retained rearguard show accumulated losses with current controls',()=>{
 for(const file of ['input-formation.json','formation-extraction-after.json']){
  const s=restore(formation+file),before=JSON.stringify(s),html=show(s);
  assert.equal(s.forces.operations[0].status,'holding');
  assert.match(html,/data-key="operation-losses-o4"/);
  assert.match(html,/Recorded material losses so far: <strong>0 kg/);
  assert.match(html,/data-action="operation-withdraw"/);
  assert.doesNotMatch(html,/data-key="operation-results"/);
  if(file.startsWith('formation-extraction'))assert.match(html,/A deliberately retained rear guard remains in the actual battle/);
  assert.equal(JSON.stringify(s),before);
 }
});

test('public withdrawal moves its real record into results without inventing spent or refunded supply',()=>{
 const s=restore(formation+'input-formation.json'),o=s.forces.operations[0],remaining=o.support;
 assert(remaining>0);assert.match(show(s),/data-key="operation-losses-o4"/);
 const result=act(s,'operation-withdraw',{id:o.id});assert(result.ok,result.message);
 assert.equal(o.status,'withdrawn');assert.equal(o.support,0);
 const html=show(s);assert.match(html,/Defend Fildes coastal brine pools · withdrawn/);
 assert.match(html,/You order a withdrawal/);assert.match(html,/Starting supplies committed: <strong>100 kg/);
 assert.match(html,/does not separate spent supply from unused supply released/);
 assert.doesNotMatch(html,/data-key="operation-losses-o4"|data-action="operation-withdraw"|100 kg spent|100 kg refunded/);
 const after=JSON.stringify(s);assert(!act(s,'operation-withdraw',{id:o.id}).ok);assert.equal(JSON.stringify(s),after);
});

test('projection-only active losses disclose nonzero totals only for own operations',()=>{
 const s={sites:[{id:'home',name:'Home',owned:true,biomass:500}],selectedSite:'home'};
 const own={id:'own',actorId:'player',kind:'secure',status:'fighting',losses:23.5,sourceName:'Home',targetName:'Ridge',reason:'The defenders hold the objective.'};
 const v={forces:{groups:[],operations:[own,{...own,id:'other',actorId:'mother',losses:987}],objectives:[],targets:[]}};
 const before=JSON.stringify(v),html=forcesPanel(s,v,helpers,draft(s));
 assert.match(html,/operation-losses-own/);assert.match(html,/Recorded material losses so far: <strong>23.5 kg/);
 assert.doesNotMatch(html,/operation-losses-other|987 kg|data-key="operation-results"/);
 assert.equal(JSON.stringify(v),before);
});

test('recent results are bounded by six and ordered by recorded starts rather than fictional completion times',()=>{
 const operations=Array.from({length:8},(_,i)=>({id:`o${i+1}`,actorId:'player',name:`Order ${i+1}`,status:'won',startedAt:(i+1)*10,initialSupport:40,losses:0}));
 operations.reverse();const v={forces:{operations}},before=JSON.stringify(v),html=operationResultsPanel(v,helpers);
 assert.equal((html.match(/data-key="operation-result-/g)||[]).length,6);
 assert(html.indexOf('operation-result-o8')<html.indexOf('operation-result-o7'));
 assert.doesNotMatch(html,/operation-result-o[12]"/);assert.match(html,/most recently started first/);
 assert.doesNotMatch(html,/full history|all history|newest completion|ended at/);
 assert.equal(JSON.stringify(v),before);
});

test('terminal status variants keep exact reason and filter enemy results without controls',()=>{
 for(const status of ['won','lost','withdrawn','cancelled','failed','complete','completed']){
  const v={forces:{operations:[{id:'mine',actorId:'player',kind:'contest',status,reason:'The specific project has completed or disappeared; the operation cannot retarget silently.',initialSupport:40,losses:12},{id:'enemy',actorId:'mother',kind:'secret enemy objective',status,initialSupport:888,losses:777}]}};
  const html=operationResultsPanel(v,helpers);assert(html.includes(`contest · ${status}`));
  assert.match(html,/The specific project has completed or disappeared/);
  assert.doesNotMatch(html,/enemy|888|777|data-action=/);
 }
 assert.equal(operationResultsPanel({forces:{operations:[]}},helpers),'');
 assert.equal(operationResultsPanel({},helpers),'');
});

test('redacted projection never reconstructs names, missing totals or survivors from raw state',()=>{
 const s=restore('docs/qa/v061-gameplay-inputs/battlefield-recovery.json'),v=view(s);
 v.forces.operations=v.forces.operations.map(o=>({...o,name:'Recorded objective <hidden>',sourceName:null,targetName:null,initialSupport:null,losses:undefined,reason:'Recorded reason <not markup>'}));
 v.forces.groups=[];
 const before=JSON.stringify(v);
 Object.defineProperty(s,'forces',{get(){throw new Error('Historical disclosure must not read raw forces.');}});
 const html=forcesPanel(s,v,helpers,draft(s)),receipt=html.slice(html.indexOf('data-key="operation-results"'),html.indexOf('</details>',html.indexOf('data-key="operation-results"')));
 assert.match(receipt,/Recorded objective &lt;hidden&gt;/);assert.match(receipt,/Recorded origin → Recorded destination/);
 assert.match(receipt,/Starting supplies committed: <strong>Not recorded/);assert.match(receipt,/Recorded material losses: <strong>Not recorded/);
 assert.match(receipt,/Recorded reason &lt;not markup&gt;/);
 assert.doesNotMatch(receipt,/Fildes moraine|Frei–Escudero|140 kg|300 kg|<hidden>|<not markup>/);
 assert.equal(JSON.stringify(v),before);
});
