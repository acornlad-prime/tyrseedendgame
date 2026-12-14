import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,getView,act,DISCOVERIES} from '../src/engine.js';
import {dependencyChecklist} from '../src/planning.js';
import {planningPanel,actionPlanSummary} from '../src/planning-ui.js';
import {discoveryPlan} from '../src/origins.js';
import {anatomy} from './helpers/mobility-fixture.js';
const plan=(s,key)=>getView(s).planning.plans.find(p=>p.key===key);

test('full dependency quotes remain read-only while later goals wait for their chapter',()=>{
 const s=createGame(),v=getView(s),before=JSON.stringify(s);
 const keys=dependencyChecklist(v.planning,'build:ark').map(p=>p.key);
 for(const key of ['research:closed_ecologies','research:heavy_frames','research:modular_bodies','research:living_transit','build:carrier_gate','research:void_adaptation','research:ark_design'])assert(keys.includes(key),key);
 const navigation=dependencyChecklist(v.planning,'research:stellar_navigation').map(p=>p.key);
 assert(navigation.includes('build:relay'));assert(navigation.includes('build:deepcortex'));
 assert.equal(keys.length,new Set(keys).size);assert.equal(JSON.stringify(s),before);
 const early=planningPanel(s,v,'build:ark');assert.doesNotMatch(early,/build:ark|build:carrier_gate|Later possibilities/);
 s.campaign.act=4;const html=planningPanel(s,getView(s),'build:ark');assert.match(html,/Steps to this goal/);assert.match(html,/data-plan-key="build:carrier_gate"/);assert.doesNotMatch(html,/Later possibilities/);
});

test('a quote shows simultaneous knowledge, attention, local material, footprint and work requirements',()=>{
 const s=createGame();s.campaign.act=4;
 const p=plan(s,'build:ark'),missing=p.requirements.filter(r=>!r.met);
 for(const category of ['Knowledge','Attention','Material'])assert(missing.some(r=>r.category===category),category);
 for(const category of ['Space','Support','Work'])assert(p.requirements.some(r=>r.category===category),category);
 assert.equal(p.sourceId,'hollow');assert.equal(p.cost,2200);assert.deepEqual(p.upkeep,{energy:8,biomass:.3});assert.equal(p.energy,2);
 assert.match(actionPlanSummary(getView(s),'build:ark'),/Costs <strong>2\.2 t/);
});

test('build and selected research quote agree with actual source, price and paid work',()=>{
 const s=createGame();s.sites[0].biomass=500;anatomy(s,'hollow',{senses:1,cortex:1});
 const grow=plan(s,'build:feeder'),before=s.sites[0].biomass;
 assert.equal(act(s,'build',{id:'feeder'}).ok,true);
 assert.equal(before-s.sites[0].biomass,grow.cost);assert.equal(s.projects.at(-1).energy,grow.energy);assert.equal(s.projects.at(-1).duration,grow.duration);
 const research=plan(s,'research:rooting'),balance=s.sites[0].biomass;
 assert.equal(act(s,'research',{id:'rooting'}).ok,true);
 assert.equal(balance-s.sites[0].biomass,research.cost);assert.equal(s.projects.at(-1).attention,research.attention);
});

test('regional accord reveals all obligations at once, independently of its first blocker',()=>{
 const p=plan(createGame(),'resolve:partnership');
 for(const id of ['roots','hearts','research:symbiosis','pact','uptime','trust','envoy','material','attention'])assert(p.requirements.some(r=>r.id===id),id);
});

test('canopy field invention lists the exact valid sites, including unavailable sources',()=>{
 const s=createGame();const d=DISCOVERIES.find(d=>d.id==='canopy');const p=discoveryPlan(s,d);
 const field=p.routes.find(r=>r.id==='innovate-field');
 assert.deepEqual(field.candidateSites.map(s=>s.id),['city','metropolis','southern']);
 assert.ok(field.reason.includes(s.sites.find(x=>x.id==='city').name));assert.ok(field.reason.includes(s.sites.find(x=>x.id==='metropolis').name));assert.doesNotMatch(field.reason,/undefined/);
});

test('territory and treaty quotes reflect distinct prices, times and continuing terms',()=>{
 const s=createGame();const v=getView(s);
 assert.equal(v.planning.plans.find(p=>p.key==='explore:marsh').duration,25);
 s.sites.find(s=>s.id==='marsh').discovered=true;
 assert.equal(plan(s,'colonize:marsh').duration,45);
 const treaty=plan(s,'treaty:cities');assert.equal(treaty.cost,100);assert.equal(treaty.sourceId,'hollow');assert.equal(treaty.upkeep.energy,1);assert.equal(treaty.upkeep.income,.15);
});

test('inheritance planning exposes the final reserve, vessel and independent-home proof together',()=>{
 const s=createGame();s.campaign.act=5;const v=getView(s),p=v.planning.plans.find(p=>p.key==='finale:separate');
 assert.equal(v.planning.defaultKey,'finale:separate');assert.equal(p.cost,900);assert.equal(p.duration,180);assert.equal(p.energy,8);
 for(const id of ['stellar-home','stellar-nursery','configuration','departure','landed','ark-reserve','proof:yield','proof:imports','proof-time','proof-production'])assert(p.requirements.some(r=>r.id===id),id);
 assert(dependencyChecklist(v.planning,p.key).some(p=>p.key==='build:void_nursery'));
});

test('defense is quoted and disabled before its discovery instead of failing after an enabled click',()=>{
 const p=plan(createGame(),'defend:defend');assert.match(p.blocked,/Discover The shape of danger/);assert.equal(p.cost,40);assert.equal(p.duration,25);assert.match(p.effect,/180 seconds/);
});

test('dependency status respects globally installed prerequisites without pretending the selected site has them',()=>{
 const s=createGame();s.campaign.act=4;anatomy(s,'hollow',{carrier_gate:1});const marsh=s.sites.find(x=>x.id==='marsh');marsh.owned=true;marsh.discovered=true;s.selectedSite='marsh';
 const v=getView(s),entry=dependencyChecklist(v.planning,'build:ark').find(p=>p.key==='build:carrier_gate');
 assert.equal(entry.complete,false);assert.equal(entry.prerequisiteMet,true);
 const local=dependencyChecklist(v.planning,'megaproject:orbital_nursery').find(p=>p.key==='build:mobile_nursery');assert.equal(local.prerequisiteMet,false);
});
