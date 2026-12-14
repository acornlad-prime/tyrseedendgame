import {planningPanel} from '../src/planning-ui.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {firstContactApproach,firstContactChoice,firstContactResponseTick,firstContactSearchEnds,firstContactAssaultWarning,firstContactView,restoreFirstContact} from '../src/first-contact.js';
import {detectionStrip} from '../src/opening-guidance-ui.js';
import {detectionStatus} from '../src/opening-guidance.js';
import {restoreGame,act,step,getView} from '../src/engine.js';
import {assertHistoricalSchema33Migration} from '../scripts/helpers/reactive-checkpoint-compatibility.mjs';
import {sha256} from '../scripts/helpers/first-contact-continuation.mjs';
function historicalContact(id){const catalog=JSON.parse(readFileSync('tests/fixtures/first-contact-v037/catalog.json'));const row=catalog.checkpoints.find(r=>r.id===id);assert.ok(row);const bytes=readFileSync(row.path);assert.equal(sha256(bytes),row.sha256);return assertHistoricalSchema33Migration(JSON.parse(bytes),{label:id,restore:restoreGame});}
const api={note(s,text){(s.log??=[]).push(text);}};
const state=()=>({elapsed:500,microbialOrigin:{version:4,stage:'emerged'},campaign:{act:1},flags:{},exposure:10,stance:'balanced',sites:[{id:'hollow',owned:true,ruined:false,health:1,organs:{senses:0}}],actors:{directorate:{awareness:false,knownSites:[],supplies:80,investigation:0,assault:0,defeated:false}},log:[]});
const args={dt:1,siteId:'hollow',harvest:.55,traceRate:.004,listening:false,effects:{exposureMultiplier:1,sensoryMultiplier:1}};
function approach(s,overrides={}){s.elapsed++;return firstContactApproach(s,{...args,...overrides},api);}
function contact(id){const s=state();for(let i=0;i<45;i++)approach(s);s.flags.encounter=true;s.event={id:'encounter'};if(id==='attack')s.flags.visitorLost=true;if(id){firstContactChoice(s,id,api);s.event=null;}return s;}
function search(id='attack'){const s=contact(id);s.elapsed+=30;firstContactResponseTick(s,30,api);return s;}
test('approach follows actual exposed harvest, not elapsed age or arbitrary accumulated food',()=>{
 const s=state();s.totalGathered=1e9;
 assert.equal(approach(s,{harvest:0}),false);assert.equal(s.firstContact,undefined);
 assert.equal(approach(s,{traceRate:-.045}),false);assert.equal(s.firstContact,undefined);
 assert.equal(approach(s),false);assert.equal(s.firstContact.progress,1);
 for(let i=0;i<43;i++)assert.equal(approach(s),false);
 assert.equal(approach(s),true);assert.equal(s.firstContact.phase,'contact');
});
test('less exposed real harvesting, protective tissue and sensory lead alter the approach',()=>{
 const a=state(),b=state(),c=state();
 approach(a);approach(b,{harvest:.275,effects:{exposureMultiplier:.6,sensoryMultiplier:1}});approach(c,{listening:true,effects:{exposureMultiplier:1,sensoryMultiplier:1.2}});
 assert.equal(a.firstContact.progress,1);assert.equal(b.firstContact.progress,.3);assert.equal(c.firstContact.leadSeconds,86.39999999999999);
 assert.equal(firstContactAssaultWarning({firstContact:{phase:'located'}},75,{sensoryMultiplier:1.2}),180);
 assert.equal(firstContactAssaultWarning({},75,{sensoryMultiplier:1.2}),90);
 assert.equal(firstContactAssaultWarning({firstContact:{phase:'done'}},75,{sensoryMultiplier:1.2}),90);
});
test('actually shedding traces reverses an approach, without granting food or deleting a witness',()=>{
 const s=state();for(let i=0;i<4;i++)approach(s);const before=structuredClone(s.actors);
 for(let i=0;i<3;i++)approach(s,{harvest:.55*.62,traceRate:-.045});
 assert.equal(s.firstContact.progress,0);assert.equal(s.firstContact.phase,'quiet');assert.deepEqual(s.actors,before);assert.equal(s.flags.encounter,undefined);
 const seen=state();seen.actors.directorate.knownSites=['hollow'];approach(seen);assert.equal(seen.firstContact,undefined);
});
test('missing-person check-in spends real supplies once and never refunds them after an escape',()=>{
 const s=contact('attack'),d=s.actors.directorate;
 firstContactResponseTick(s,29,api);assert.equal(d.supplies,80);assert.equal(d.investigation,0);
 s.elapsed+=30;firstContactResponseTick(s,1,api);assert.equal(d.supplies,40);assert.equal(d.investigation,240);assert.equal(s.firstContact.trailGoal,2);
 firstContactResponseTick(s,10,api);assert.equal(d.supplies,40);
 s.exposure=2;d.investigation=0;assert.equal(firstContactSearchEnds(s,-.045,api),true);assert.equal(d.supplies,40);assert.equal(s.flags.visitorLost,true);assert.equal(s.firstContact.phase,'evaded');
});
test('funding shortfall queues the same report without conjuring a search army',()=>{
 const s=contact('attack'),d=s.actors.directorate;d.supplies=39;s.elapsed+=30;firstContactResponseTick(s,30,api);assert.equal(d.investigation,0);assert.equal(s.firstContact.phase,'report');
 d.supplies=40;firstContactResponseTick(s,.25,api);assert.equal(d.investigation,240);assert.equal(d.supplies,0);assert.equal(s.firstContact.suppliesCommitted,40);
});
test('witnessed location survives concealment; missing-person escape needs both real trace loss and no location',()=>{
 const witness=search('display');assert.deepEqual(witness.actors.directorate.knownSites,['hollow']);witness.exposure=0;assert.equal(firstContactSearchEnds(witness,-1,api),false);assert.equal(witness.firstContact.phase,'located');
 for(const mode of ['still-exposed','known','not-low-enough']){const s=search();s.exposure=mode==='not-low-enough'?3:0;if(mode==='known')s.actors.directorate.knownSites=['hollow'];assert.equal(firstContactSearchEnds(s,mode==='still-exposed'?.01:-.045,api),false,mode);}
});
test('withdraw and observe retain nonviolent choices without new searches',()=>{
 for(const id of ['withdraw','observe']){const s=contact(id);firstContactResponseTick(s,100,api);assert.equal(s.firstContact.phase,'done');assert.equal(s.actors.directorate.supplies,80);assert.equal(s.actors.directorate.investigation,0);assert.equal(s.flags.visitorLost,undefined);}
});
test('optional trail restore is strict, chronological and exact',()=>{
 assert.equal(restoreFirstContact(undefined,state()),undefined);
 for(const s of [contact(),contact('withdraw'),contact('attack'),search('attack'),search('display')]){assert.deepEqual(restoreFirstContact(s.firstContact,s),s.firstContact);for(const patch of [{progress:-1},{suppliesCommitted:80},{searchAt:s.elapsed+1},{version:2},{surprise:true}])assert.throws(()=>restoreFirstContact({...s.firstContact,...patch},s));}
 const s=contact('attack');assert.throws(()=>restoreFirstContact({...s.firstContact,choice:'observe'},s));
});
test('historical earned states migrate only schema version and existing pending encounters retain their original contract',()=>{
 for(const name of ['first-feeder','first-contact']){const raw=JSON.parse(readFileSync(new URL(`./fixtures/cellular-opening/earned-v4-early-${name}-20261022.json`,import.meta.url)));const s=assertHistoricalSchema33Migration(raw,{label:name,restore:restoreGame});assert.equal(s.firstContact,undefined);if(s.event){assert.equal(act(s,'choice',{id:'attack'}).ok,true);assert.equal(s.firstContact,undefined);assert.equal(s.actors.directorate.investigation,0);assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))),s);}}
});
test('warning gives an available public conceal control and only operating sensory bodies resolve footsteps',()=>{
 const s=state();approach(s);let html=detectionStrip(s);assert.match(html,/data-action="stance" data-id="conceal"/);assert.match(html,/38% less organ food/);assert.match(html,/data-section="opening-organ-choices"/);assert.doesNotMatch(html,/Listening tissue resolves footsteps/);assert.doesNotMatch(firstContactView(s).counterplay,/film feeding/);
 s.sites[0].organs.senses=1;html=detectionStrip(s);assert.match(html,/Listening tissue resolves footsteps/);
 s.distributedBody={sleepers:[{siteId:'hollow',organId:'senses',amount:1}]};assert.doesNotMatch(detectionStrip(s),/Listening tissue resolves footsteps/);
 s.firstContact.phase='evaded';s.actors.directorate.knownSites=['hollow'];assert.equal(firstContactView(s),null);assert.equal(detectionStatus(s).label,'Located');
});

test('new funded search and extended warning restore exactly, and absent owner cannot expand old timer caps',()=>{
 const s=historicalContact('witnessed-location');if(s.paused)act(s,'pause');step(s,.25);
 assert.ok(s.actors.directorate.investigation>90);assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))),s);
 const forged=JSON.parse(JSON.stringify(s));delete forged.firstContact;assert.throws(()=>restoreGame(forged));
 while(s.actors.directorate.investigation>0){if(s.lifeStory?.pending)act(s,'life-story-defer');step(s,.25);}
 assert.ok(s.actors.directorate.assault>156);assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))),s);
 const bad=JSON.parse(JSON.stringify(s));bad.firstContact.suppliesCommitted=0;assert.throws(()=>restoreGame(bad));
});

test('a queued report never funds a frozen regional search after its campaign gate closes',()=>{
 const s=contact('attack');s.campaign={act:3,path:'devouring'};firstContactResponseTick(s,30,api);
 assert.equal(s.firstContact.phase,'done');assert.equal(s.actors.directorate.supplies,80);assert.equal(s.actors.directorate.investigation,0);
});

test('awareness of another body never locates the first-contact trail or erases that other location',()=>{
 const s=state();s.actors.directorate.awareness=true;s.actors.directorate.knownSites=['quarry'];
 approach(s);assert.equal(s.firstContact.phase,'approach');assert.match(detectionStrip(s),/Conceal growth/);
 const c=search();c.actors.directorate.awareness=true;c.actors.directorate.knownSites=['quarry'];c.exposure=0;
 assert.equal(firstContactSearchEnds(c,-.045,api),true);assert.equal(c.actors.directorate.awareness,true);assert.deepEqual(c.actors.directorate.knownSites,['quarry']);
 const displayed=search('display');displayed.actors.directorate.knownSites=['quarry'];assert.throws(()=>restoreFirstContact(displayed.firstContact,displayed));
});

test('defense warning points to the threatened body and existing exact prerequisite plan',()=>{
 const s=search();const html=detectionStrip(s);assert.match(html,/data-plan-key="build:shell"/);assert.match(html,/data-inspect-site="hollow"/);assert.match(html,/Listening tissue → Nerve chamber → The shape of danger → Armored mantle/);assert.match(html,/Collector crown adds energy/);
 const raw=JSON.parse(readFileSync(new URL('./fixtures/cellular-opening/earned-v4-early-first-feeder-20261022.json',import.meta.url)));const native=restoreGame(raw),v=getView(native);
 const plan=planningPanel(native,v,'build:shell',{expanded:true});for(const step of ['Listening tissue','Nerve chamber','The shape of danger','Armored mantle'])assert.ok(plan.includes(step),step);
});

// Explicitly authored material/anatomy boundary for a native loss regression.
// This is not an earned construction checkpoint or pacing claim.
function authoredTerminalBodyLoss(s){
 const original=s.sites.find(t=>t.id==='hollow'),reserve=s.sites.find(t=>t.id==='marsh');
 reserve.owned=true;reserve.discovered=true;reserve.organs.heart=1;reserve.organCosts.heart=[100];reserve.biomass=50;
 original.organs.cortex=12;original.organCosts.cortex=Array(12).fill(55);original.health=.000001;original.brownout=60;
 s.stats.gathered+=810;s.totalGathered+=810;s.stats.spent+=760;
}
function nativePaidSearch(){return historicalContact('paid-search');}
function tickNative(s){if(s.lifeStory?.pending)act(s,'life-story-defer');if(s.event?.id==='echo')act(s,'choice',{id:'listen'});if(s.paused&&!s.event)act(s,'pause');step(s,.25);}
for(const phase of ['search','located'])test(`native loss during first-contact ${phase} cannot reveal or assault the concealed reserve`,()=>{
 const s=nativePaidSearch();if(phase==='located')while(s.firstContact.phase==='search')tickNative(s);
 const victim=structuredClone(s.encounterConsumption),receipt=structuredClone(s.lifeAccount.receipts.find(r=>r.sourceSystem==='encounter'));
 const supplyBefore=s.actors.directorate.supplies,timeBefore=s.elapsed;
 authoredTerminalBodyLoss(s);tickNative(s);
 const original=s.sites.find(t=>t.id==='hollow'),reserve=s.sites.find(t=>t.id==='marsh');assert.equal(original.owned,false);assert.equal(original.ruined,true);assert.equal(reserve.owned,true);assert.equal(s.ending,null);assert.equal(s.stats.branchesLost,1);
 assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))),s,'native lost-body boundary restores');
 for(let i=0;i<1100&&s.firstContact.phase!=='done';i++)tickNative(s);
 assert.equal(s.firstContact.phase,'done');assert.equal(s.firstContact.suppliesCommitted,40);assert.equal(s.actors.directorate.investigation,0);assert.equal(s.actors.directorate.assault,0);assert.ok(!s.actors.directorate.knownSites.includes(reserve.id));assert.notEqual(s.event?.id,'assault');assert.equal(reserve.owned,true);
 assert.ok(Math.abs(s.actors.directorate.supplies-Math.min(120,supplyBefore+(s.elapsed-timeBefore)*.08))<1e-7,'only normal supply regeneration, never a search refund');
 assert.deepEqual(s.encounterConsumption,victim);assert.deepEqual(s.lifeAccount.receipts.find(r=>r.sourceSystem==='encounter'),receipt);assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))),s);
});
