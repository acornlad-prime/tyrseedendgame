import test from 'node:test';
import assert from 'node:assert/strict';
import {createCellularPhysiology,startPhysiology,tickPhysiology,restoreCellularPhysiology,physiologyView} from '../src/cellular-physiology.js';
import {learnedPredation} from '../src/cellular-predation.js';
import {predatoryLineage} from '../src/predatory-lineage.js';
import {createPredatoryGrowth,predatoryGrowthAction,predatoryGrowthEffects,tickPredatoryGrowth,restorePredatoryGrowth} from '../src/predatory-growth.js';
import {planetaryAwakeningAction,restorePlanetaryAwakening} from '../src/planetary-awakening.js';
import {planetaryAwakeningHuntQuote,planetaryAwakeningHuntTick} from '../src/planetary-awakening-hunt.js';
import {fixture,buildAll} from './fixtures/planetary-awakening-authored-v045.js';
// Authored minimal cellular owner checkpoint; every refit below spends native
// quoted material and completes native work. Not an earned campaign fixture.
function micro(){return {siteId:'body',stage:'colony',surveyed:true,seedLivingMassKg:.1,investedLivingMassKg:.9,gatheredKg:0,jobs:[{status:'completed',to:'colony',completedAt:0}],cellular:{structuralMassKg:0,patch:'brine',habitat:{patches:{brine:{predatorKg:1}}}},physiology:createCellularPhysiology()};}
function refit(m,id,at){const q=startPhysiology(m,id,Infinity,at);assert(q.ok,q.reason);assert.deepEqual(restoreCellularPhysiology(m.physiology,m,m.physiology.spentKg,at),m.physiology,'active paid refit restores including compaction boundary');tickPhysiology(m,20,{powerFactor:1,upkeepSupport:1},at+20);return q.costKg;}
function learned(){const m=micro();refit(m,'predatory',0);return m;}
test('400 paid refits retain bounded detail, exact spend and original learned receipt across current and historical restore',()=>{
 const m=micro();let spent=refit(m,'predatory',0);const proof=structuredClone(m.physiology.jobs[0]);
 assert.deepEqual(restoreCellularPhysiology(m.physiology,m,spent,20),m.physiology,'unarchived historical shape');
 for(let i=1;i<400;i++){spent+=refit(m,i%2?'sensory':'protective',i*20);assert.deepEqual(restoreCellularPhysiology(m.physiology,m,spent,(i+1)*20),m.physiology);}
 assert.equal(m.physiology.archive.completedCount+m.physiology.jobs.length,400);assert(m.physiology.jobs.length<=64);assert.equal(m.physiology.spentKg,spent);assert.deepEqual(m.physiology.archive.predatoryProof,proof);assert(learnedPredation(m));assert.equal(predatoryLineage({microbialOrigin:m}).source.completedAt,20);
 assert.equal(physiologyView(m,Infinity).choices.find(c=>c.id==='digestive').reason,'');
 for(const change of [p=>p.archive.spentKg++,p=>p.archive.predatoryProof.cost++,p=>p.archive.lastAt=90000,p=>p.archive.completedCount=90000,p=>p.archive.shares=[1,0,0,0],p=>p.archive=null]){const p=structuredClone(m.physiology);change(p);assert.throws(()=>restoreCellularPhysiology(p,m,spent,8000));}
});
test('unfinished design grants no inheritance and compaction cannot retain a building receipt',()=>{const m=micro();assert(startPhysiology(m,'predatory',1,0).ok);assert.equal(learnedPredation(m),false);assert.equal(predatoryLineage({microbialOrigin:m}).learned,false);tickPhysiology(m,10,{powerFactor:0,upkeepSupport:0},10);assert.equal(learnedPredation(m),false);});
test('inherited regional mesh is local paid anatomy, pauses without work, costs maintenance and is lost with body',()=>{
 const s={elapsed:20,selectedSite:'body',stats:{spent:0},microbialOrigin:learned(),sites:['body','copy'].map(id=>({id,owned:true,health:1,biomass:100,organs:{feeder:1}})),predatoryGrowth:createPredatoryGrowth()};s.microbialOrigin.stage='emerged';
 const act=(kind,id,siteId='body')=>predatoryGrowthAction(s,'predatory-growth',{kind,id,siteId});
 const step=power=>{s.elapsed+=24;tickPredatoryGrowth(s,24,{siteRates:{body:{predatoryGrowthWork:{rate:power}},copy:{predatoryGrowthWork:{rate:power}}}});};
 const no=structuredClone(s);no.microbialOrigin.physiology=createCellularPhysiology();assert.equal(predatoryGrowthAction(no,'predatory-growth',{kind:'form',id:'mesh'}).ok,false);
 assert(act('form','mesh').ok);assert.equal(s.sites[0].biomass,58);step(0);assert.equal(predatoryGrowthEffects(s,'body').form,null);step(1);assert(act('allocation','stalk').ok===false);s.elapsed+=10;assert(act('allocation','stalk').ok);assert.equal(predatoryGrowthEffects(s,'body').huntBonus,2);assert(predatoryGrowthEffects(s,'body').maintenance>0);assert.equal(predatoryGrowthEffects(s,'copy').huntBonus,0);
 assert(act('form','mesh','copy').ok);step(1);assert.equal(s.sites[1].biomass,58);assert.equal(predatoryGrowthEffects(s,'copy').form,'mesh');
 s.sites[0].health=0;step(1);assert.equal(predatoryGrowthEffects(s,'body').huntBonus,0);assert.equal(s.predatoryGrowth.lostKg,42);assert(predatoryLineage(s).learned);assert.deepEqual(restorePredatoryGrowth(s.predatoryGrowth,s),s.predatoryGrowth);
});
for(const attention of [0,1])test(`planetary inherited mesh pays six actual loans, guidance ${attention}, losses and restoration`,()=>{
 const f=fixture();buildAll(f);const s=f.s,q=()=>planetaryAwakeningHuntQuote(s,'planetary-awakening-hunt',{tactic:'mesh'},f.api);
 assert.equal(q().ok,false);s.microbialOrigin=learned();s.microbialOrigin.stage='emerged';assert(q().ok,q().reason);
 const parts=s.planetaryAwakening.stages.find(r=>r.id==='predation').components,c=parts[0],before=c.livingKg;c.livingKg=0;assert.equal(q().ok,false);c.livingKg=before;
 const quote=q(),fuel=s.planetaryAwakening.pools[c.theaterId].fuelKg;assert(planetaryAwakeningAction(s,'planetary-awakening-hunt',{tactic:'mesh',confirm:true},f.api).ok);const r=s.planetaryAwakening.hunt.sorties[0];assert.equal(before-c.livingKg,quote.loans[0].initialKg);assert.equal(fuel-s.planetaryAwakening.pools[c.theaterId].fuelKg,quote.loans[0].initialFuelKg);
 s._attention=attention;s._work=1e16;
 for(let i=0;i<1200+(attention?240:480);i++){s.elapsed++;s.planetaryMetabolism.work={at:s.elapsed,seconds:1,byTheater:Object.fromEntries(Object.keys(s.planetaryMetabolism.nodes).map(id=>[id,{freightKg:1e16,synapseKg:1e16}]))};planetaryAwakeningHuntTick(s,1,f.api);}
 assert.equal(r.status,'returned');assert.equal(r.guidanceQuality,attention);assert.equal(s.planetaryAwakening.hunt.cargo.carbonKg,attention?7e8:0);assert(r.loans.every(l=>l.lostKg>0&&l.spentFuelKg>0));assert.equal(c.livingKg,before-r.loans[0].lostKg);assert.deepEqual(restorePlanetaryAwakening(s.planetaryAwakening,s,f.api),s.planetaryAwakening);
});

test('unpaid fabricated compressed design cannot unlock inherited anatomy',()=>{
 const m=micro(),p=m.physiology,shares=[.32,.22,.24,.22];p.plan='predatory';p.shares=shares;p.archive={completedCount:1,nonBalancedCount:1,spentKg:0,lastAt:20,plan:'predatory',shares,predatoryProof:{from:'predatory',to:'predatory',fromShares:shares,shares,massKg:1,cost:0,duration:20,progress:20,status:'completed',startedAt:0,completedAt:20}};
 assert.throws(()=>restoreCellularPhysiology(p,m,0,20));
});
test('historical paid custom allocation followed by same named design still restores after compaction',()=>{
 const m=micro();let q=startPhysiology(m,'custom',1,0,[.32,.22,.24,.22]);assert(q.ok);tickPhysiology(m,20,{powerFactor:1},20);refit(m,'predatory',20);assert.equal(m.physiology.jobs[1].cost,0);
 for(let i=2;i<100;i++)refit(m,i%2?'sensory':'protective',i*20);
 assert(learnedPredation(m));assert.equal(m.physiology.archive.predatoryProof.cost,0);assert.deepEqual(restoreCellularPhysiology(m.physiology,m,m.physiology.spentKg,2000),m.physiology);
});
test('historical arbitrary-length detailed archives compact safely and changed custom refits remain legal',()=>{
 const m=micro(),history=[];for(let i=0;i<101;i++){refit(m,i%2?'sensory':'protective',i*20);history.push(structuredClone(m.physiology.jobs.at(-1)));}
 delete m.physiology.archive;m.physiology.jobs=history;assert.deepEqual(restoreCellularPhysiology(m.physiology,m,m.physiology.spentKg,2020),m.physiology);
 refit(m,'digestive',2020);assert.equal(m.physiology.archive.completedCount,64);assert.deepEqual(restoreCellularPhysiology(m.physiology,m,m.physiology.spentKg,2040),m.physiology);
 for(const [i,shares] of [[0,[.4,.3,.2,.1]],[1,[.3,.3,.2,.2]]]){assert(startPhysiology(m,'custom',1,2040+i*20,shares).ok);tickPhysiology(m,20,{powerFactor:1},2060+i*20);assert.deepEqual(restoreCellularPhysiology(m.physiology,m,m.physiology.spentKg,2060+i*20),m.physiology);}
});
