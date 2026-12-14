import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createGame, act, getView } from '../src/engine.js';
import { createLifeRhythm, lifeRhythmAction, lifeRhythmTick, lifeRhythmView, restoreLifeRhythm, lifeRhythmTransition } from '../src/life-rhythm.js';
import { lifeRhythmPanel, lifeRhythmCodaPanel } from '../src/life-rhythm-ui.js';
import { personalClosingEncounter } from '../src/epilogue.js';
import { createAccessAgreement } from '../src/governance.js';
import { regionalDevelopmentTick } from '../src/regional-development.js';
import { mobileBody, anatomy, run } from './helpers/mobility-fixture.js';
import { paidGroup } from './helpers/force-fixtures.js';
const at=(s,id)=>s.sites.find(x=>x.id===id),order=(s,kind)=>s.lifeRhythm.orders.find(x=>x.kind===kind);
const api={command:act,home:s=>s.sites.find(x=>x.owned&&x.core)};
const init=(s=createGame())=>(s.lifeRhythm=createLifeRhythm(s),s);
const configure=(s,kind,p)=>{const r=lifeRhythmAction(s,'life-rhythm-configure',{id:order(s,kind).id,...p});assert.equal(r.ok,true,r.message);};
const toggle=(s,kind,enabled=true)=>assert.equal(lifeRhythmAction(s,'life-rhythm-toggle',{id:order(s,kind).id,enabled}).ok,true);
const tick=(s,f={},dt=5)=>{s.elapsed+=dt;lifeRhythmTick(s,f,dt,api);};
const roundtrip=s=>assert.deepEqual(restoreLifeRhythm(JSON.parse(JSON.stringify(s.lifeRhythm)),s),s.lifeRhythm);

test('five disabled editable presets restore without starting work; native records reject malformed authority and counters',()=>{
  const s=init(),before=structuredClone(s);tick(s);assert.deepEqual(s.sites,before.sites);assert.equal(s.lifeRhythm.orders.length,5);assert.ok(s.lifeRhythm.orders.every(o=>!o.enabled));roundtrip(s);
  assert.ok(restoreLifeRhythm(null,s,true).orders.every(o=>!o.enabled));
  for(const mutate of [x=>x.orders[0].reserve=NaN,x=>x.orders[0].maxRuns=0,x=>x.orders[0].budget=-1,x=>x.orders[1].kind='reserve',x=>x.orders[0].command='policy-authority',x=>x.clock=5,x=>x.orders[0].groupIds=['g1','g1'],x=>x.transition={act:6,at:0,title:'bad',body:'bad',seen:false},x=>x.coda={choice:'witness',at:0}]){const raw=structuredClone(s.lifeRhythm);mutate(raw);assert.throws(()=>restoreLifeRhythm(raw,s));}
});
test('reserve protection executes ordinary local settings and never silently controls other minds',()=>{
  const s=init(),site=at(s,'quarry');Object.assign(site,{owned:true,discovered:true,biomass:100});
  configure(s,'reserve',{siteId:'quarry',reserve:240,maxRuns:3});toggle(s,'reserve');tick(s);assert.equal(site.reserve,240);tick(s);assert.equal(site.importPriority,true);tick(s);assert.equal(order(s,'reserve').runs,2);assert.equal(s.lifeRhythm.history.filter(h=>h.kind==='command').length,2);roundtrip(s);
  site.owner='sibling';site.reserve=40;tick(s);assert.equal(site.reserve,40);assert.match(order(s,'reserve').reason,/command/);
  assert.deepEqual(s.campaign.policies,{feed:'mixed',authority:'negotiated',mind:'central'});
});
test('maintenance configures real repair supply; missing energy stays visible and no healing is fabricated',()=>{
  const s=init();configure(s,'maintenance',{siteId:'hollow',reserve:120});toggle(s,'maintenance');at(s,'hollow').health=.5;tick(s);assert.equal(s.coordination.supplyPurposes.hollow,'repair');assert.equal(at(s,'hollow').health,.5);tick(s,{siteRates:{hollow:{maintenanceDeficit:2}}});assert.match(order(s,'maintenance').reason,/energy/);assert.equal(at(s,'hollow').health,.5);
});
test('cadence is bounded, rejects pause/events/endings, priority orders issue at most one command each',()=>{
  const s=init();configure(s,'reserve',{reserve:240});configure(s,'maintenance',{reserve:500});toggle(s,'reserve');toggle(s,'maintenance');
  const calls=[],spy={command:(_,a,p)=>{calls.push([a,p]);return {ok:true};}};
  lifeRhythmTick(s,{},10000,spy);assert.equal(calls.length,2);assert.equal(calls[0][1].value,240);assert.equal(calls[1][1].value,500);
  lifeRhythmAction(s,'life-rhythm-move',{id:order(s,'maintenance').id,direction:'up'});calls.length=0;lifeRhythmTick(s,{},5,spy);assert.equal(calls[0][1].value,500);
  for(const key of ['paused','event','ending']){s[key]=true;calls.length=0;lifeRhythmTick(s,{},100,spy);assert.equal(calls.length,0);s[key]=key==='paused'?false:null;}
  const source=readFileSync(new URL('../src/life-rhythm.js',import.meta.url),'utf8');const body=source.slice(source.indexOf('export function lifeRhythmTick'),source.indexOf('function overview'));assert.doesNotMatch(body,/structuredClone|getView\(|forecast\(/);
});
test('paid reconstruction uses both real banks, preserves a reserve, and pauses on changed partner',()=>{
  const s=init();s.campaign.act=4;s.discoveries.push('symbiosis','continental');const site=at(s,'granary');Object.assign(site,{owned:true,discovered:true,biomass:500});anatomy(s,'granary',{heart:1,cortex:1,collector:1});createAccessAgreement(s,'cities');s.campaign.factions.cities.relation=60;s.campaign.factions.cities.biomass=2000;s.regionalDevelopment.regions.granary.infrastructure=.3;
  configure(s,'reconstruction',{siteId:'granary',partnerId:'cities',reserve:240,budget:180,maxRuns:1});toggle(s,'reconstruction');tick(s);assert.equal(site.biomass,320);assert.equal(s.campaign.factions.cities.biomass,1920);assert.equal(s.regionalDevelopment.projects.length,1);assert.equal(order(s,'reconstruction').spent,180);tick(s);assert.equal(s.regionalDevelopment.projects.length,1);roundtrip(s);
  const p=s.regionalDevelopment.projects[0];s.elapsed+=150;regionalDevelopmentTick(s,{regionalDevelopmentRates:{[p.id]:{rate:1}},siteRates:{granary:{service:1,gather:0}}},150);assert.equal(p.status,'active');assert.ok(s.regionalDevelopment.regions.granary.infrastructure>.3);
  toggle(s,'reconstruction',false);assert.equal(lifeRhythmAction(s,'life-rhythm-reset',{id:order(s,'reconstruction').id}).ok,true);toggle(s,'reconstruction');site.owner='combine';tick(s);assert.match(order(s,'reconstruction').reason,/partner|owner/);assert.equal(s.regionalDevelopment.projects.length,1);
});
test('reconstruction waits above reserve and cannot invent consent or exceed gross budget',()=>{
  const s=init();s.campaign.act=4;const site=at(s,'granary');Object.assign(site,{owned:true,discovered:true,biomass:250});s.regionalDevelopment.regions.granary.infrastructure=.2;
  configure(s,'reconstruction',{siteId:'granary',partnerId:'cities',reserve:120,budget:180});toggle(s,'reconstruction');tick(s);assert.equal(s.regionalDevelopment.projects.length,0);assert.match(order(s,'reconstruction').reason,/reserve/);site.biomass=1000;tick(s);assert.equal(s.regionalDevelopment.projects.length,0);assert.match(order(s,'reconstruction').reason,/consent/);
  configure(s,'reconstruction',{budget:100});tick(s);assert.equal(s.regionalDevelopment.projects.length,0);assert.match(order(s,'reconstruction').reason,/budget/);
});
test('selected mobile bodies evacuate via ordinary movement and retain their paid supply',()=>{
  const s=init();at(s,'hollow').biomass=500;const source=at(s,'quarry');Object.assign(source,{owned:true,discovered:true,biomass:200,health:.4});const g=paidGroup(s,'scout','quarry');
  configure(s,'evacuation',{siteId:'quarry',targetId:'hollow',groupIds:[g.id],threshold:.5,reserve:120,budget:5});toggle(s,'evacuation');tick(s);assert.equal(g.location.kind,'travel');assert.equal(g.location.to,'hollow');assert.equal(source.owned,true);assert.equal(order(s,'evacuation').spent,3);assert.equal(order(s,'evacuation').runs,1);roundtrip(s);
  source.owned=false;tick(s);assert.match(order(s,'evacuation').reason,/travelling/);assert.equal(g.location.kind,'travel');
});
let mobile;
function shipState(){mobile??=mobileBody();const s=init(structuredClone(mobile));s.paused=false;s.event=null;const target=at(s,'cinderbelt');Object.assign(target,{owned:true,discovered:true,biomass:500,health:1});anatomy(s,'cinderbelt',{heart:1,collector:1,feeder:1});return s;}
test('routine transport loads, pays, physically voyages, unloads and returns within one run allowance',()=>{
  const s=shipState(),v=s.fleet.vessels[0];configure(s,'transport',{siteId:'orbital',targetId:'cinderbelt',vesselId:v.id,amount:100,reserve:1000,vesselReserve:200,budget:2000,maxRuns:1});toggle(s,'transport');
  tick(s);assert.equal(order(s,'transport').phase,'loaded');assert.ok(v.body.biomass>600);const stock=at(s,'cinderbelt').biomass;tick(s);assert.equal(v.body.voyage.to,'cinderbelt');assert.equal(at(s,'cinderbelt').biomass,stock,'departure does not deliver cargo');roundtrip(s);
  run(s,240);tick(s);assert.equal(order(s,'transport').phase,'return');assert.equal(s.fleet.history.findLast(h=>h.kind==='unloaded').amount,100);tick(s);assert.equal(v.body.voyage.to,'orbital');run(s,240);tick(s);assert.equal(order(s,'transport').runs,1);assert.equal(order(s,'transport').phase,'idle');tick(s);assert.equal(order(s,'transport').status,'limited');assert.equal(v.body.voyage,null);assert.ok(v.body.biomass>=200-EPS);roundtrip(s);
});
const EPS=1e-6;
test('passenger evacuation requires the exact willing embarked manifest, then legally settles it',()=>{
  const s=shipState(),v=s.fleet.vessels[0];assert.equal(act(s,'ark-load',{id:'people',vesselId:v.id}).ok,true);assert.equal(act(s,'fleet-load',{vesselId:v.id,amount:1000,reserve:120}).ok,true);const cohorts=s.settlements.cohorts.filter(c=>c.location==='ark'),source=at(s,'orbital');source.health=.5;
  configure(s,'evacuation',{siteId:'orbital',targetId:'cinderbelt',vesselId:v.id,cohortIds:cohorts.map(c=>c.id),threshold:.6,vesselReserve:200,budget:500});toggle(s,'evacuation');tick(s);assert.equal(v.body.voyage.to,'cinderbelt');assert.equal(order(s,'evacuation').phase,'evacuating');roundtrip(s);
  run(s,240);source.owned=false;const before=at(s,'cinderbelt').population;tick(s);assert.equal(v.body.passengers,0);assert.equal(at(s,'cinderbelt').population,before+100000);assert.ok(cohorts.every(c=>c.location==='site'&&c.siteId==='cinderbelt'));assert.equal(order(s,'evacuation').spent,330);assert.equal(order(s,'evacuation').runs,1);roundtrip(s);
});
test('passenger consent, exact manifests, provision and manual embarkation are never bypassed',()=>{
  const s=shipState(),v=s.fleet.vessels[0];configure(s,'evacuation',{siteId:'orbital',targetId:'cinderbelt',vesselId:v.id,cohortIds:['passenger-999'],threshold:1});toggle(s,'evacuation');tick(s);assert.match(order(s,'evacuation').reason,/Embark/);assert.equal(v.body.voyage,null);
  act(s,'ark-load',{id:'people',vesselId:v.id});const c=s.settlements.cohorts.find(c=>c.location==='ark');configure(s,'evacuation',{cohortIds:[c.id]});tick(s);assert.match(order(s,'evacuation').reason,/Provision/);assert.equal(v.body.voyage,null);
  c.consent='unknown';tick(s);assert.match(order(s,'evacuation').reason,/voluntary consent/);assert.equal(v.body.voyage,null);
});
test('unified overview is read-only; state-specific transitions and coda preserve facts and escape names',()=>{
  const s=init();s.name='<script>bad()</script>';s.flags.encounter=true;s.campaign.act=2;Object.assign(at(s,'quarry'),{owned:true,discovered:true});at(s,'quarry').organs.heart=1;tick(s);assert.equal(s.lifeRhythm.transition.act,2);assert.match(s.lifeRhythm.transition.body,/quarry/i);assert.equal(lifeRhythmAction(s,'life-rhythm-transition-dismiss').ok,true);assert.equal(lifeRhythmView(s).transition,null);
  const before=structuredClone(s),view=lifeRhythmView(s,api,getView(s,{includePlanning:false})),html=lifeRhythmPanel(s,{lifeRhythm:view});assert.deepEqual(s,before);assert.match(html,/5 available standing orders/);assert.match(html,/data-life-form="life-rhythm-configure"/);assert.match(html,/data-life-payload=/);
  s.ending={kind:'extinction',body:'The last heart was lost.'};const c=personalClosingEncounter(s);assert.match(c.body,/Ilya/);assert.equal(c.choice,null);assert.equal(lifeRhythmAction(s,'life-rhythm-coda',{id:'remember'}).ok,true);assert.equal(lifeRhythmAction(s,'life-rhythm-coda',{id:'witness'}).ok,false);assert.match(lifeRhythmCodaPanel(s,{lifeRhythm:lifeRhythmView(s)}),/memory/);roundtrip(s);
  assert.match(lifeRhythmTransition(s,5).body,/journey/);assert.equal(s.campaign.act,2,'presentation never unlocks acts');
});

test('a pending personal scene freezes orders and optional module facts join the unified view',()=>{
  const s=init();configure(s,'reserve',{reserve:500});toggle(s,'reserve');
  s.lifeStory={pending:{threadId:'first-visitor'},threads:[{id:'first-visitor',status:'active',siteId:'hollow',receipt:null}]};
  s.lifeBody={jobs:[{id:'shape-1',siteId:'hollow',kind:'sun-fan',duration:60,progress:20}]};
  s.lifePolitics={policies:{maintenance:{id:'maintenance',choice:'protect',targetId:'hollow',paid:4,reason:'Restore local energy.'}},projects:{host:{path:'host',stage:1,status:'active'}}};
  s.lifeWorld={jobs:[],young:{status:'questioning'},ambitions:{a:{id:'civic-refuge',siteId:'hollow',stage:1,status:'active',reason:''}}};
  tick(s);assert.equal(at(s,'hollow').reserve,120);const before=structuredClone(s),view=lifeRhythmView(s,api,{});assert.deepEqual(s,before);assert.ok(view.commitments.some(x=>x.id==='lifeBody:shape-1'));assert.ok(view.commitments.some(x=>x.id==='policy:maintenance'));assert.ok(view.situations.some(x=>x.id==='personal:first-visitor'));assert.ok(view.opportunities.some(x=>x.id==='young:question'));
});

test('an ordinary command rejection remains visible until the next successful recheck',()=>{
 const s=init();s.campaign.act=4;const site=at(s,'granary');Object.assign(site,{owned:true,discovered:true,biomass:1000});s.regionalDevelopment.regions.granary.infrastructure=.2;
 configure(s,'reconstruction',{siteId:'granary',partnerId:'cities'});toggle(s,'reconstruction');tick(s);const row=lifeRhythmView(s).orders.find(o=>o.kind==='reconstruction');assert.equal(row.status,'blocked');assert.match(row.preview,/consent/);
});
test('closing memory remembers the actual alternate birthplace and never invents a visitor',()=>{
 const s=init(createGame('quarry'));s.ending={kind:'extinction',body:'This body was lost.'};const c=personalClosingEncounter(s);assert.match(c.body,/quarry/i);assert.match(c.body,/no first visitor/);assert.doesNotMatch(c.body,/Ilya/);
});
