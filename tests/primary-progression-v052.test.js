import test from 'node:test';import assert from 'node:assert/strict';
import {primaryPlan} from '../src/deprecated-paths.js';
import {DISCOVERIES,ORGANS} from '../src/content.js';import {CAMPAIGN_PATTERNS} from '../src/campaign-patterns.js';import {LATE_DISCOVERIES,LATE_ORGANS} from '../src/late-content.js';
const defs=new Map([...DISCOVERIES,...ORGANS,...CAMPAIGN_PATTERNS,...LATE_DISCOVERIES,...LATE_ORGANS].map(d=>[d.id,d]));
const dependencies=id=>{const seen=new Set();const visit=x=>{if(seen.has(x))return;seen.add(x);for(const r of defs.get(x)?.requires||[])visit(r);};visit(id);return [...seen];};
test('primary plans exclude civic collaborations and joint voyages without dropping physical transport',()=>{
 for(const kind of ['regional-development','federation-voyage','federation','treaty','finale','predatory-finale'])assert.equal(primaryPlan({kind,id:'x',key:`${kind}:x`}),false,kind);
 for(const kind of ['fleet-build','fleet-voyage','fleet-transfer','fleet-found','fleet-brood-deploy'])assert.equal(primaryPlan({kind,id:'x',key:`${kind}:x`}),true,kind);
 assert(primaryPlan({kind:'resolve',id:'exodus',key:'resolve:exodus'}));
});
test('invasion and brood transport dependency closure remains visible through shared research',()=>{
 for(const target of ['planetary_metabolism','furnace','worldroot','ark_design','void_adaptation','seedcraft','void_nursery'])for(const id of dependencies(target)){const kind=[...ORGANS,...LATE_ORGANS].some(x=>x.id===id)?'build':'research';assert(primaryPlan({kind,id,key:`${kind}:${id}`}),`${target} plan ${id}`);}
 for(const id of ['symbiosis','canopy','cultivated_ecology','treaty_architecture','reciprocal_inheritance','chosen_hunger'])assert(dependencies('seedcraft').includes(id),id);
});
test('mixed-function canopy remains available without pretending historical civic rights disappear',()=>{
 const d=defs.get('canopy_organ');assert.equal(d.regen,1.2);assert.equal(d.defense,2);assert.match(d.description,/retain the rights/);assert.equal(primaryPlan({kind:'build',id:d.id,key:`build:${d.id}`}),true);
 assert.match(defs.get('symbiosis').description,/selective membranes/);assert.doesNotMatch(defs.get('symbiosis').description,/research station can nourish/);
});

test('earned regional body presents the shared invasion chain and keeps secondary native catalog accessible by explicit opt-in',async()=>{
 const {readFileSync}=await import('node:fs');const {restoreGame,getView,act}=await import('../src/engine.js');
 const s=restoreGame(JSON.parse(readFileSync(new URL('./fixtures/early-organism/earned-v1/connected-mixed-body.json',import.meta.url))));
 const before=structuredClone(s),v=getView(s);assert.deepEqual(s,before,'Read-only projection must not change earned state');
 assert(v.planning.plans.some(p=>p.key==='research:symbiosis'));assert(!v.planning.plans.some(p=>p.kind==='regional-development'||p.kind==='federation-voyage'));
 assert(act(s,'deprecated-paths-toggle',{enabled:true}).ok);const secondary=getView(s);assert(secondary.planning.plans.some(p=>p.key==='build:canopy_organ'));assert(secondary.planning.plans.some(p=>p.kind==='regional-development'));assert.deepEqual(s.sites,before.sites);assert.deepEqual(s.projects,before.projects);assert.equal(s.elapsed,before.elapsed);
 const reopened=restoreGame(structuredClone(s));assert.equal(reopened.deprecatedPathsEnabled,true);assert.deepEqual(reopened.sites,s.sites);
});

test('shared research has physical or recovered-artifact routes without any helpful agreement',async()=>{
 // Authored source-eligibility probe, not an earned acquisition or simulated campaign.
 const {createGame}=await import('../src/engine.js');const {discoveryPlan}=await import('../src/origins.js');const s=createGame('hollow',{initializeLife:false,initializeMicrobial:false});
 s.governance.agreements=[];s.actors.cities.pact=false;s.motherContact=false;s.late.mother.stage='distant';s.discoveries.push('lineage_memory');
 for(const id of ['hollow','ridge','marsh']){const t=s.sites.find(t=>t.id===id);t.owned=t.discovered=true;t.health=1;for(const organ of ['senses','cortex','deepcortex','feeder','collector']){t.organs[organ]=2;t.organCosts[organ]=[1,1];}if(id==='marsh')t.regen=1;}
 for(const [id,route]of [['symbiosis','innovate-laboratory'],['canopy','innovate-laboratory'],['treaty_architecture','innovate-laboratory'],['cultivated_ecology','study-field'],['thermal_symbiosis','study-experiment'],['cartography','study-field'],['reciprocal_inheritance','study-artifact']]){const q=discoveryPlan(s,defs.get(id),{},route);assert(q.available,`${id}: ${q.reason}`);assert(q.cost>0);assert(q.duration>0);assert(!q.sources.some(x=>x.kind==='agreement'));}
});

test('late authored boundary displays actual invasion objective instead of an unrelated first plan',async()=>{
 const {readFileSync}=await import('node:fs');const {restoreGame,getView}=await import('../src/engine.js');const {planningPanel}=await import('../src/planning-ui.js');
 const s=restoreGame(JSON.parse(readFileSync(new URL('./fixtures/early-organism/earned-v1/connected-mixed-body.json',import.meta.url))));
 // Authored chapter/knowledge boundary on an earned body: not a claim that this progression was played.
 s.campaign.act=4;s.campaign.path='exodus';s.discoveries.push(...['rooting','defense','language','mobility','sovereignty','cartography','delegation','continental','planetary_metabolism']);
 const v=getView(s);assert.equal(v.planning.defaultKey,null);assert(v.planning.campaignGoal);const html=planningPanel(s,v);assert.match(html,/Current campaign objective/);assert(html.includes(v.devouringCampaign.objective.title));assert.doesNotMatch(html,/Current objective · shared across tabs|Costs <strong>/);
 const chosen=v.planning.plans.find(p=>p.kind==='research'&&p.act<=4);const selected=planningPanel(s,v,chosen.key);assert(selected.includes(chosen.name));assert.match(selected,/Current objective · shared across tabs/);
 s.campaign.act=5;const late=getView(s);assert.equal(late.planning.defaultKey,null);assert.notEqual(late.planning.defaultKey,'finale:separate');
});
