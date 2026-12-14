import test from 'node:test';
import assert from 'node:assert/strict';
import { patternsWorkspace, patternPurpose, patternBenefit } from '../src/patterns-workspace-ui.js';
import { DISCOVERIES, createGame } from '../src/engine.js';
import { planetaryDevelopmentDiscoveryPlan } from '../src/planetary-development.js';

const state = () => ({discoveries:[],organs:{cortex:1},campaign:{act:3},sites:[],projects:[]});
const research = (id, extra={}) => ({id,key:`research:${id}`,kind:'research',name:id,act:3,sourceName:'Core',sourceOwnerName:'You',cost:12,requirements:[],dependencies:[],navigation:{tab:'discoveries'},...extra});
const definition = (id, extra={}) => ({id,name:'A pattern',description:'Grow a chamber that increases local coordination.',routeId:'study',routes:[{id:'study',label:'Observed study',sources:[],cost:12,duration:15,attention:1,energy:2}],...extra});
const render = (s, ds, ps, options={}) => patternsWorkspace(s,{discoveries:ds,planning:{plans:ps}},options);

test('every actual catalog option has a practical benefit and a useful purpose',()=>{
  for (const d of DISCOVERIES) {
    assert.ok(['feeding','survival','movement','coordination'].includes(patternPurpose(d)),d.id);
    assert.ok(patternBenefit(d).length>35,d.id);
    assert.doesNotMatch(patternBenefit(d), /uses shown below/,d.id);
  }
});
test('benefit precedes costs; owner, paid research and separate growth remain explicit',()=>{
  const html=render(state(),[definition('deep_cognition')],[research('deep_cognition')]);
  assert.ok(html.indexOf('Grow a chamber')<html.indexOf('12 kg'));
  assert.ok(html.indexOf('Grow a chamber')<html.indexOf('<h3>A pattern</h3>'));
  assert.match(html,/Coordination &amp; inheritance|Coordination & inheritance/);
  assert.match(html,/consumed from Core · You/);
  assert.match(html,/existing bodies are not automatically rebuilt/);
  assert.match(html,/data-action="research" data-id="deep_cognition" data-route="study"/);
  assert.match(html,/Research methods & observed sources/);
});
test('native blocker and exact prerequisite progress remain visible and disable spending',()=>{
  const reason='Deliver service: 47 / 120 seconds';
  const html=render(state(),[definition('experienced_compatibility',{disabledReason:reason})],[research('experienced_compatibility',{requirements:[{id:'source:use',category:'Research source',label:reason,met:false}],blocked:reason})]);
  assert.match(html,/47 \/ 120 seconds/);assert.match(html,/data-route="study" disabled/);
  assert.match(html,/trade gathering capacity against civic-service energy demand/);
});
test('unreached discoveries stay hidden, and UI rendering does not mutate state or view',()=>{
  const s=state(),ds=[definition('deep_cognition'),definition('secret',{name:'Hidden future',act:5})],ps=[research('deep_cognition'),research('secret',{act:5})];
  const before=structuredClone({s,ds,ps});const html=render(s,ds,ps);
  assert.doesNotMatch(html,/Hidden future|research:secret/);assert.deepEqual({s,ds,ps},before);
});
test('known patterns link to visible native use and preserve lazy disclosure',()=>{
  const s=state();s.discoveries=['deep_cognition'];const ds=[definition('deep_cognition')];
  const ps=[research('deep_cognition',{complete:true}),{...research('deepcortex'),key:'build:deepcortex',kind:'build',name:'Deep nerve chamber',dependencies:['research:deep_cognition'],navigation:{tab:'body',siteId:'hollow'}}];
  assert.doesNotMatch(render(s,ds,ps),/Grow Deep nerve chamber/);
  const html=render(s,ds,ps,{expandedDisclosures:new Set(['known-patterns'])});
  assert.match(html,/data-tab="body" data-plan-key="build:deepcortex" data-inspect-site="hollow"/);
  assert.match(html,/Grow Deep nerve chamber/);assert.doesNotMatch(html,/data-action="research"/);
});
test('experienced patterns link to their actual paid local arrangements',()=>{
  const s=state();s.discoveries=['experienced_metabolism'];
  const html=render(s,[definition('experienced_metabolism')],[research('experienced_metabolism',{complete:true})],{expandedDisclosures:new Set(['known-patterns'])});
  assert.match(html,/data-section="body-arrangements"/);assert.match(html,/installed in one selected body/);
});
test('native metabolic progress keeps two thresholds in the same observed region without mutation',()=>{
  const s=createGame();s.campaign.act=3;s.discoveries.push('symbiosis');
  const t=s.sites.find(t=>t.id==='hollow');t.owned=true;t.discovered=true;
  s.livingPlanet.regions.hollow.harvested=64;s.livingPlanet.regions.hollow.regenerated=7;
  const before=structuredClone(s),q=planetaryDevelopmentDiscoveryPlan(s,'experienced_metabolism'),r=q.requirements.find(r=>r.id==='use');
  assert.equal(r.met,false);assert.match(r.label,/64 \/ 100 harvested; 7 \/ 20 renewed/);assert.match(r.label,/same region/);assert.deepEqual(s,before);
});
test('native service progress reports actual paid work and output without granting evidence',()=>{
  const s=createGame();s.campaign.act=3;const t=s.sites.find(t=>t.id==='hollow');t.discovered=true;t.population=100;
  s.hungerServices.jobs.push({id:'progress-service',kind:'water',siteId:'hollow',ownerAtStart:null,status:'active',cost:200,duration:100,progress:100,paidUpkeep:7,serviceSeconds:47,processed:11,released:3});
  const before=structuredClone(s),q=planetaryDevelopmentDiscoveryPlan(s,'experienced_compatibility'),r=q.requirements.find(r=>r.id==='use');
  assert.equal(r.met,false);assert.match(r.label,/47 \/ 120 paid service seconds; 11 processed, 3 released; 7 upkeep paid/);assert.deepEqual(s,before);
});
test('unobserved service counters are never exposed in prerequisite copy',()=>{
  const s=createGame(), t=s.sites.find(t=>t.id!=='hollow'&&!t.discovered);
  assert.ok(t);s.hungerServices.jobs.push({id:'hidden-service',kind:'water',siteId:t.id,ownerAtStart:null,status:'active',cost:200,duration:100,progress:100,paidUpkeep:99,serviceSeconds:987,processed:654,released:0});
  const q=planetaryDevelopmentDiscoveryPlan(s,'experienced_compatibility');
  const text=q.requirements.find(r=>r.id==='use').label;
  assert.doesNotMatch(text,/987|654|99 upkeep/);assert.ok(!text.includes(t.name));
});
test('research-only UI preserves all alternate native method controls behind disclosure',()=>{
  const s=state(),d=definition('deep_cognition');d.routes.push({id:'alternate',label:'Compare actual field work',sources:[{label:'Observed site'}],cost:16,duration:30,attention:2,energy:2,disabledReason:'Need local listening tissue'});
  const html=render(s,[d],[research(d.id)],{expandedDisclosures:new Set(['pattern-methods-deep_cognition'])});
  assert.match(html,/data-key="pattern-methods-deep_cognition" open/);
  assert.match(html,/data-route="alternate" disabled title="Need local listening tissue"/);
  assert.match(html,/Observed site/);
});

test('learned planetary research leads to native invasion requirements before optional anatomy',()=>{
  const s=state();s.campaign.act=4;s.discoveries=['planetary_metabolism'];
  const ds=[definition('planetary_metabolism')];
  const ps=[research('planetary_metabolism',{act:4,complete:true}),{...research('furnace'),key:'build:furnace',kind:'build',name:'Furnace',dependencies:['research:planetary_metabolism'],navigation:{tab:'body'}}];
  const before=structuredClone({s,ds,ps});
  const html=render(s,ds,ps,{expandedDisclosures:new Set(['known-patterns'])});
  assert.match(html,/data-tab="operations" data-section="planetary-invasion"/);
  assert.match(html,/required learned genetic patterns/);
  assert.match(html,/completed, supplied consuming regional front/);
  assert.ok(html.indexOf('Review planetary invasion requirements')<html.indexOf('Grow Furnace'));
  assert.doesNotMatch(html,/data-action="research"|locally expressed genetics/);
  assert.deepEqual({s,ds,ps},before);
});
