// Prepared native seam checks; these are not earned campaign/ending claims.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGame,restoreGame,getView,act,step,SAVE_VERSION,quoteEarthPressureNative} from '../src/engine.js';
import {createCoexistenceCities} from '../src/coexistence-cities.js';
import {createCoexistenceBody} from '../src/coexistence-body.js';
import {coexistenceOccupationEffects} from '../src/coexistence-occupation.js';
import {preparedCoexistenceBase,preparedCoexistenceCity,preparedCoexistenceBody,preparedCoexistenceOccupation,preparedCoexistenceLives,coexistenceCommand,coexistenceSite,advanceCoexistence,snapshotCoexistence} from './helpers/coexistence-fixtures.js';
const owners=['coexistenceCities','coexistenceBody','coexistenceOccupation','coexistenceLives'];
const copy=structuredClone;
const near=(a,b)=>assert(Math.abs(a-b)<1e-6,`${a} differs from ${b}`);

test('schema29 requires all exact new owners and upgrades schema28 without invented activity',()=>{
 assert(SAVE_VERSION>=29);
 const fresh=createGame(),legacy=copy(fresh);legacy.version=28;legacy.elapsed=12;for(const key of owners)delete legacy[key];
 const loaded=restoreGame(legacy);assert.equal(loaded.version,SAVE_VERSION);
 for(const key of owners){assert.equal(loaded[key].createdAt,12);assert.deepEqual(restoreGame(copy(loaded))[key],loaded[key]);
  const absent=copy(loaded);delete absent[key];assert.throws(()=>restoreGame(absent),key);
  const unexpected=copy(loaded);unexpected[key].fabricated=true;assert.throws(()=>restoreGame(unexpected),key);
 }
 const view=getView(loaded,{includePlanning:false});for(const key of owners)assert(Object.hasOwn(view,key));
 assert.deepEqual(restoreGame(copy(fresh)),fresh);
});

test('new read projections are pure and frozen endings gain no posthumous work',()=>{
 const raw=JSON.parse(readFileSync(new URL('./fixtures/published-v22-completed-life.json',import.meta.url)));
 const s=restoreGame(raw),ending=copy(s.ending),before=copy(s);
 getView(s,{includePlanning:false});assert.deepEqual(s,before);
 step(s,90);assert.deepEqual(s,before);
 for(const [action,payload] of [['life-coexistence-city-build',{siteId:'hollow',level:'outside'}],['life-coexistence-body-specialize',{siteId:'hollow',formId:'fortress'}],['life-coexistence-occupation-inspect',{siteId:'hollow'}],['life-coexistence-lives-choose',{sceneId:'none',choiceId:'none',optionId:'none'}]]){
  const ownersBefore=copy(owners.map(k=>s[k]));assert.equal(act(s,action,payload).ok,false);assert.deepEqual(owners.map(k=>s[k]),ownersBefore);assert.deepEqual(s.ending,ending);
 }
});

test('prepared shared starting states retain authoritative anatomy and exact current restore',()=>{
 for(const make of [preparedCoexistenceBase,preparedCoexistenceCity,preparedCoexistenceBody]){const s=make();snapshotCoexistence(s);}
});

test('occupied administration pays once from actual opening reserves and native quotes stay pure',()=>{
 const s=preparedCoexistenceOccupation(),t=coexistenceSite(s,'quarry'),before=copy(s),q=quoteEarthPressureNative(s,'dominion-reconcile',{siteId:t.id});
 assert(q.ok,q.reason);assert.equal(q.cost,160);assert.deepEqual(s,before);
 const biomass=t.biomass,spent=s.stats.spent,population=t.population;
 coexistenceCommand(s,'life-coexistence-occupation-inspect',{siteId:t.id});
 near(t.biomass,biomass-30);near(s.stats.spent,spent+30);
 assert(s.dominion.jobs.some(j=>j.kind==='terms'&&j.siteId===t.id&&j.cost===30));
 const effect=coexistenceOccupationEffects(s,t),f=getView(s,{includePlanning:false});assert(effect.biomassDemand>0);near(f.siteRates[t.id].coexistenceOccupationUpkeep,effect.biomassDemand);
 advanceCoexistence(s,50,{until:state=>state.coexistenceOccupation.sites.some(r=>r.siteId===t.id&&r.inspections.length)});
 assert(s.coexistenceOccupation.sites.find(r=>r.siteId===t.id).inspections.length,'The exact native completed work records the inspection.');
 assert.equal(t.population,population,'Administrative inspection cannot create or consume people.');
 snapshotCoexistence(s);
});

for(const kind of ['city','body','lives'])test(`paid ${kind} commitment completes through the actual allocator and survives both save boundaries`,()=>{
 const started=performance.now();const phase=label=>console.log(`${kind}: ${label} at ${Math.round(performance.now()-started)} ms`);
 const make={city:preparedCoexistenceCity,body:preparedCoexistenceBody,lives:preparedCoexistenceLives}[kind],s=make();
 phase('prepared native start');
 const key={city:'coexistenceCities',body:'coexistenceBody',lives:'coexistenceLives'}[kind],projection=getView(s,{includePlanning:false})[key];
 const actions=projection.sites.flatMap(row=>[...(row.actions||[]),...(row.scenes||[]).flatMap(scene=>scene.actions||[])]);
 const choice=actions.find(a=>a.ok&&(kind==='city'?a.action==='life-coexistence-city-build'&&a.payload.level==='outside':kind==='body'?a.action==='life-coexistence-body-specialize'&&a.payload.id==='rooted-continental':a.action==='life-coexistence-lives-choose'&&a.payload.sceneId==='lives-scientist-1'&&a.payload.choiceId==='water'&&a.payload.optionId==='native'));
 assert(choice,`The real ${kind} projection must expose its paid starting commitment.`);
 const siteId=s.selectedSite,biomass=coexistenceSite(s,siteId).biomass,spent=s.stats.spent,people=s.sites.map(t=>[t.id,t.population]),account=copy(s.lifeAccount);
 coexistenceCommand(s,choice.action,{...choice.payload,...(choice.confirmation?{confirm:true}:{})});
 near(coexistenceSite(s,siteId).biomass,biomass-choice.cost);near(s.stats.spent,spent+choice.cost);
 assert.deepEqual(s.sites.map(t=>[t.id,t.population]),people,'Starting a plan cannot create, move or consume residents.');assert.deepEqual(s.lifeAccount,account);
 snapshotCoexistence(s);
 if(kind==='body'){
  const neutral=copy(s);neutral.coexistenceBody=createCoexistenceBody(neutral);
  const active=getView(s,{includePlanning:false}).siteRates[siteId],plain=getView(neutral,{includePlanning:false}).siteRates[siteId];
  near(active.capacity,plain.capacity*.5);
 }
 phase('paid and restored unfinished work');
 advanceCoexistence(s,choice.duration+(kind==='lives'?22:2));
 phase('completed native work and operating proof');
 if(kind==='city'){
  const c=s.coexistenceCities.cities.find(c=>c.siteId===siteId);assert.equal(c.level,'outside');assert(c.upkeepPaid>0&&c.serviceSeconds>0&&c.funded);
  const neutral=copy(s);neutral.coexistenceCities=createCoexistenceCities(neutral);
  near(getView(s,{includePlanning:false}).siteRates[siteId].supply-getView(neutral,{includePlanning:false}).siteRates[siteId].supply,1.5);
  const denied=getView(s,{includePlanning:false}).coexistenceCities.sites.find(r=>r.siteId===siteId).actions.find(a=>a.action==='life-coexistence-city-tolerate');
  assert.equal(denied.ok,false);assert.match(denied.reason,/already funding/);
  assert.equal(act(s,denied.action,denied.payload).ok,false);
 }else if(kind==='body'){
  const r=s.coexistenceBody.sites.find(r=>r.siteId===siteId);assert.equal(r.form.status,'installed');assert(s.lifeBody.layouts.some(j=>j.id===r.form.jobId));
  const neutral=copy(s);neutral.coexistenceBody=createCoexistenceBody(neutral);
  assert.deepEqual(getView(s,{includePlanning:false}).siteRates[siteId],getView(neutral,{includePlanning:false}).siteRates[siteId],'The finished form uses its native layout exactly once.');
 }else{
  const r=s.coexistenceLives.records.find(r=>r.sceneId==='lives-scientist-1'),job=s.hungerServices.jobs.find(j=>j.id===r.receipt.id);
  assert.equal(r.observations.at(-1).status,'fulfilled');assert.equal(job.kind,'water');assert(job.processed>0&&job.paidUpkeep>0);
 }
 snapshotCoexistence(s);
});

test('native civic independence, paid promises, regional negotiation and damaged-habitat aftermath operate together',()=>{
 const started=performance.now();const phase=label=>console.log(`combined: ${label} at ${Math.round(performance.now()-started)} ms`);
 const s=preparedCoexistenceCity(),id='granary';
 // Prepared starting conditions: this council has not yet scheduled its next
 // ordinary investment, and the original landscape starts materially damaged.
 // No native job, proof, operating time, or repair outcome is inserted.
 phase('prepared native start');
 s.institutions.plans.cities.cooldown=90;
 Object.assign(s.regionalDevelopment.regions[id],{ecology:.55,infrastructure:.6});
 snapshotCoexistence(s);
 coexistenceCommand(s,'life-coexistence-city-build',{siteId:id,level:'outside'});
 coexistenceCommand(s,'life-planet-care',{siteId:id,enabled:true});
 advanceCoexistence(s,62);
 phase('commissioned interface and care evidence');
 const stock=coexistenceSite(s,id).biomass,spent=s.stats.spent;
 for(const kind of ['homes','habitat','withdrawal'])coexistenceCommand(s,'life-coexistence-city-promise',{siteId:id,kind});
 near(coexistenceSite(s,id).biomass,stock-96);near(s.stats.spent,spent+96);
 const guarded=quoteEarthPressureNative(s,'dominion-consume',{siteId:id,confirm:true});assert.equal(guarded.ok,false);assert.match(guarded.reason,/undertaking|promise|resident|habitat/i);
 assert.equal(act(s,'policy-feed',{id:'consume'}).ok,false);
 const civic=s.campaign.factions.cities,bank=civic.biomass,local=coexistenceSite(s,id).biomass;
 coexistenceCommand(s,'life-coexistence-city-tolerate',{siteId:id});
 const project=s.institutions.projects.find(j=>j.id===s.coexistenceCities.cities[0].independence.projectId);
 assert(project&&!project.joint);assert.equal(project.paid.player,0);assert.equal(project.paid.institution,120);near(civic.biomass,bank-120);near(coexistenceSite(s,id).biomass,local);
 assert.equal(act(s,'life-coexistence-city-withdraw',{siteId:id,confirm:true}).ok,false,'The promised replacement must actually operate before withdrawal.');
 coexistenceCommand(s,'life-coexistence-body-coordinate',{siteId:id,mode:'negotiate'});
 assert(s.coexistenceBody.sites.find(r=>r.siteId===id).samples.some(r=>r.care>=15)||s.coexistenceBody.sites.find(r=>r.siteId===id).samples.reduce((n,r)=>n+r.care,0)>=15);
 coexistenceCommand(s,'life-coexistence-body-restore',{siteId:id,id:'old-habitat',confirm:true});
 snapshotCoexistence(s);
 phase('paid independent project, negotiation and habitat repair');
 advanceCoexistence(s,190);
 phase('completed independent operation, accord and aftermath');
 const city=s.coexistenceCities.cities[0],body=s.coexistenceBody.sites.find(r=>r.siteId===id),native=s.institutions.projects.find(j=>j.id===city.independence.projectId);
 assert.equal(city.nativeStatus,'operating');assert(native.upkeepPaid>0&&native.uptime>0);assert.equal(body.coordination.mode,'accord');assert.equal(body.coordination.progress,60);assert.equal(body.restoration.status,'completed');
 assert(s.regionalDevelopment.regions[id].infrastructure>.6);assert(s.livingPlanet.regions[id].care.upkeepPaid>0);
 snapshotCoexistence(s);
 coexistenceCommand(s,'life-coexistence-city-withdraw',{siteId:id});advanceCoexistence(s,62);
 assert.equal(s.coexistenceCities.cities[0].level,null);assert.equal(s.coexistenceCities.cities[0].nativeStatus,'operating');
 assert.equal(act(s,'life-planet-policy',{siteId:id,policy:'strip'}).ok,false,'Kept promises and regional accord still protect the surviving landscape after interface withdrawal.');
 snapshotCoexistence(s);
});
