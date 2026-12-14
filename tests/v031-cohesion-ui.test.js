import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/engine.js';
import {RESOLUTIONS} from '../src/content.js';
import {announceRevelation} from '../src/revelation.js';
import {hungerSovereigntyView} from '../src/hunger-sovereignty.js';
import {hungerSovereigntyPanel} from '../src/hunger-sovereignty-ui.js';
import {LIFE_STORY_SCENES} from '../src/life-story-content.js';
import {settlementsPanel} from '../src/late-ui.js';
const helpers={escape:v=>String(v).replaceAll('<','&lt;'),num:(v,d=0)=>Number(v).toFixed(d),icon:()=>'',actionButton:()=>''};

test('an exodus announcement prepares movement without claiming it happened',()=>{
 const s=createGame();s.campaign.act=2;let body='';const before=structuredClone(s.sites);
 assert.equal(announceRevelation(s,'exodus',{home:x=>x.sites[0],event:(_s,_id,_act,_title,text)=>{body=text;}}),true);
 assert.match(body,/prepares to wander/);assert.match(body,/remain where they are/);assert.doesNotMatch(body,/learned to walk/);
 assert.deepEqual(s.sites.map(t=>({...t,discovered:before.find(x=>x.id===t.id).discovered})),before);
 assert.match(RESOLUTIONS.find(r=>r.id==='exodus').description,/stay rooted/);
 assert.equal(s.hungerSovereignty.strategy,null);
});
test('lineage investigation labels name the real payment and negotiation without executing either',()=>{
 const s=createGame();s.campaign.act=5;const before=structuredClone(s);
 const choices=LIFE_STORY_SCENES.find(d=>d.id==='lineage-cooperation-signal').choices(s,{});
 assert.doesNotMatch(choices.map(c=>c.label).join(' '),/local repair|another arrangement/);
 assert.match(choices[0].label,/contribution|500|tribute/i);assert.match(choices[1].label,/negotiat|autonomy/i);
 assert.ok(choices.every(c=>c.command===null));assert.deepEqual(s,before);
});
test('early wandering guidance never grants the later paid feeding strategy',()=>{
 const s=createGame();s.campaign.act=2;const before=structuredClone(s),v=hungerSovereigntyView(s);
 assert.match(hungerSovereigntyPanel(s,{hungerSovereignty:v}),/before you adopt Migratory consumption/);
 assert.match(v.strategies.find(r=>r.id==='migratory').reason,/real paid vessel/);
 assert.equal(v.strategy.id,null);assert.deepEqual(s,before);
});
test('ordinary passenger housing UI shows real shortfalls without inventing capacity or controls',()=>{
 const s={campaign:{act:5}},v={settlements:{residentSupport:[{siteId:'moon',siteName:'Lunar <port>',population:100000,habitatCapacity:0,unhousedPopulation:100000,serviceEnergy:2,serviceBiomass:.1,suppliedBiomass:0,supportFraction:0,unsupportedPopulation:100000,reason:'No habitat is installed.'}]}},before=structuredClone(v);
 const html=settlementsPanel(s,v,helpers);
 assert.match(html,/150 kg landing fee pays for arrival, not housing/);assert.match(html,/100000 \/ 0/);assert.match(html,/No habitat is installed/);assert.match(html,/Lunar &lt;port>/);assert.match(html,/data-inspect-site="moon"/);
 assert.doesNotMatch(html,/data-action="build"/);assert.deepEqual(v,before);
 const hidden=settlementsPanel(s,{settlements:{}},helpers);assert.doesNotMatch(hidden,/Homes and supplies after landing/);
});

test('regional callbacks use the public project name at every retained work status',async()=>{
 const {lifeStoryView}=await import('../src/life-story.js');
 // Prepared display fixture, not an earned campaign or new completion proof.
 const s=createGame(),t=s.lifeStory.threads.find(t=>t.id==='granary');
 t.receipt={family:'regional',action:'regional-development-start',paid:180,id:'display-project',siteId:'granary'};
 s.regionalDevelopment.projects.push({id:'display-project',siteId:'granary',kind:'granary_canals',status:'building',progress:0,duration:150});
 for(const status of ['building','active','suspended','cancelled']){
  s.regionalDevelopment.projects[0].status=status;const before=structuredClone(s);
  const receipt=lifeStoryView(s).threads.find(t=>t.id==='granary').receipt;
  assert.match(receipt.summary,/Repair the nine river canals/);assert.doesNotMatch(receipt.summary,/granary_canals/);
  assert.equal(receipt.status,status==='active'?'completed':status==='cancelled'?'failed':'waiting');assert.deepEqual(s,before);
 }
});

test('cooperation leads with a concise summary and folds funding details without exposing task jargon',async()=>{
 const {humanCoalitionOperationsPanel}=await import('../src/human-coalitions-ui.js');
 const s={selectedSite:'river'},v={humanCoalitions:{visible:true,coalitions:[],agreements:[],actions:[],objectives:[],history:[],aid:[{id:'defence',siteId:'river',kind:'defend',status:'active',cost:70,actorName:'Local council',why:'This contribution funds its named native task; it conveys no ownership or military command.'}]},humanCoalitionLogistics:[]};
 const before=structuredClone(v),html=humanCoalitionOperationsPanel(s,v);
 assert.match(html,/Sent is not yet arrived/);assert.match(html,/<details><summary>Purpose and limits/);assert.match(html,/agreed work/);assert.doesNotMatch(html,/named native task/);assert.match(html,/70 kg committed/);assert.deepEqual(v,before);
});
