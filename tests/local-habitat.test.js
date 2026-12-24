import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,restoreGame} from '../src/engine.js';
import {createLocalHabitat,startLocalHabitat,localHabitatQuote,localHabitatHarvest,localHabitatExternalFood,tickLocalHabitat,localHabitatAction,localHabitatView,restoreLocalHabitat} from '../src/local-habitat.js';
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
// Explicit authored module boundary, not a played campaign.
function fixture(){const s={elapsed:0,totalGathered:0,exposure:0,stats:{gathered:0,spent:0},campaign:{act:1},microbialOrigin:{stage:'emerged',siteId:'ice',cellular:{metabolism:'mixed',adaptation:null}},sites:[{id:'ice',owned:true,health:1,biomass:100,feedstock:100,organs:{feeder:1}}]};s.localHabitat=createLocalHabitat(s);startLocalHabitat(s);return s;}
const action=(s,kind,id)=>localHabitatAction(s,'local-habitat',{kind,id});
function finish(s){for(let i=0;s.localHabitat.job;i++){assert.ok(i<200);s.elapsed+=.25;tickLocalHabitat(s,.25);}}
function build(s,kind,id){const r=action(s,kind,id);assert.ok(r.ok,r.message);finish(s);}
function harvest(s,n=1,max=2){for(let i=0;i<n;i++){const t=s.sites[0],q=localHabitatQuote(s,t,max);localHabitatHarvest(s,t,q,.25);s.elapsed+=.25;tickLocalHabitat(s,.25);}}
function balanced(s){const h=s.localHabitat;close(h.extractedKg+h.externalInputKg,h.assimilatedKg+h.wasteKg+h.gutKg);assert.deepEqual(restoreLocalHabitat(h,s),h);}

test('source extraction, held food, digestion and waste are one conserved ledger',()=>{const s=fixture(),t=s.sites[0],q=localHabitatQuote(s,t,2);assert.ok(q.extractionKgPerSecond<=q.transportKgPerSecond);assert.ok(q.digestionKgPerSecond<=q.digestionCapacity);close(q.usableKgPerSecond,q.digestionKgPerSecond*q.yield);harvest(s,20);balanced(s);close(100-t.feedstock,s.localHabitat.extractedKg);close(t.biomass-100,s.localHabitat.assimilatedKg);assert.ok(s.localHabitat.gutKg>0);});
test('finite source exhausts without regeneration and existing gut continues processing',()=>{const s=fixture();harvest(s,500);const h=s.localHabitat,q=localHabitatQuote(s,s.sites[0],2);close(h.extractedKg,8);assert.equal(q.extractionKgPerSecond,0);assert.match(q.limitation,/exhausted/);const used=h.extractedKg;harvest(s,30);close(h.extractedKg,used);balanced(s);});
test('external meal is held first and never credited twice or charged to terrain',()=>{const s=fixture(),t=s.sites[0];assert.ok(localHabitatExternalFood(s,45));close(t.biomass,100);close(t.feedstock,100);harvest(s,100,0);assert.ok(t.biomass>100);close(t.feedstock,100);close(s.localHabitat.externalInputKg,45);balanced(s);});
test('discovery precedes paid connections and blocked cold route has three counters',()=>{const s=fixture();assert.equal(action(s,'connect','fissure').ok,false);build(s,'survey','fissure');assert.equal(action(s,'connect','fissure').ok,false);for(const counter of ['membrane','thermal','insulation']){const branch=structuredClone(s);if(counter==='membrane')branch.microbialOrigin.cellular.adaptation='membrane';else if(counter==='thermal')build(branch,'metabolism','thermal');else build(branch,'organ','insulation');const before=branch.sites[0].biomass;build(branch,'connect','fissure');close(before-branch.sites[0].biomass,6);assert.equal(branch.localHabitat.selectedId,'fissure');balanced(branch);}});
test('severing a parent disables downstream transport and reclaim cannot duplicate tissue',()=>{const s=fixture();build(s,'survey','meltwater');build(s,'connect','meltwater');build(s,'survey','brine');build(s,'connect','brine');const before=s.sites[0].biomass;assert.ok(action(s,'reclaim','meltwater').ok);close(s.sites[0].biomass-before,4);assert.equal(localHabitatQuote(s,s.sites[0],2).extractionKgPerSecond,0);assert.equal(action(s,'reclaim','meltwater').ok,false);assert.equal(localHabitatView(s).nodes.find(n=>n.id==='brine').connected,false);balanced(s);});
test('paid refits do not instantly change capacities and feeding continues during work',()=>{const s=fixture(),q=localHabitatQuote(s,s.sites[0],2),before=s.sites[0].biomass;assert.ok(action(s,'organ','digestion').ok);close(before-s.sites[0].biomass,12);assert.equal(s.localHabitat.organs.digestion,0);harvest(s,5);assert.ok(s.localHabitat.assimilatedKg>0);finish(s);assert.equal(s.localHabitat.organs.digestion,1);assert.ok(localHabitatQuote(s,s.sites[0],2).digestionCapacity>q.digestionCapacity);balanced(s);});
test('flush improves local digestion without erasing cumulative waste and creates evidence',()=>{const s=fixture();harvest(s,30);const h=s.localHabitat,waste=h.wasteKg,before=s.sites[0].biomass,q=localHabitatQuote(s,s.sites[0],2);assert.ok(action(s,'flush','sediment').ok);close(h.wasteKg,waste);close(before-s.sites[0].biomass,1);assert.ok(s.exposure>0);assert.ok(localHabitatQuote(s,s.sites[0],2).digestionCapacity>q.digestionCapacity);balanced(s);});
test('regional transition retains the same gut and full-gut intake restraint',()=>{const s=fixture();localHabitatExternalFood(s,45);s.campaign.act=2;const q=localHabitatQuote(s,s.sites[0],2);assert.equal(q.extractionKgPerSecond,0);s.elapsed+=.25;localHabitatHarvest(s,s.sites[0],q,.25);assert.ok(s.localHabitat.gutKg<45&&s.localHabitat.gutKg>44);close(s.sites[0].feedstock,100);balanced(s);});
test('fresh game roundtrips and old saves do not gain a new local ledger',()=>{const s=createGame();assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))).localHabitat,s.localHabitat);const old=structuredClone(s);delete old.localHabitat;const restored=restoreGame(old);assert.equal(Object.hasOwn(restored,'localHabitat'),false);assert.deepEqual(restored.sites,old.sites);});
test('tampered material and source budgets are rejected',()=>{const s=fixture();harvest(s,5);for(const change of [h=>h.gutKg+=1,h=>h.nodes[0].consumedKg+=1,h=>h.organs.transport=4,h=>h.initialStockKg=0]){const raw=structuredClone(s.localHabitat);change(raw);assert.throws(()=>restoreLocalHabitat(raw,s),/ledger/);}});
test('restore rejects kind-mismatched jobs and invented recoverable investment',()=>{const s=fixture();for(const change of [h=>h.job={kind:'connect',id:'mixed',name:'bad',costKg:0,duration:1,progress:0},h=>h.nodes.find(n=>n.id==='meltwater').investmentKg=1e9,h=>h.reclaimedKg=1e9]){const raw=structuredClone(s.localHabitat);change(raw);assert.throws(()=>restoreLocalHabitat(raw,s),/ledger/);}});
test('retained digestive and linked anatomy affect real processing and transport',()=>{const s=fixture(),t=s.sites[0],base=localHabitatQuote(s,t,2);s.microbialOrigin.cellular.adaptation='ferment';s.microbialOrigin.cellular.geometry='branch';const adapted=localHabitatQuote(s,t,2);close(adapted.digestionCapacity,base.digestionCapacity*1.15);close(adapted.transportKgPerSecond,base.transportKgPerSecond*1.12);assert.ok(adapted.usableKgPerSecond>base.usableKgPerSecond);});
test('power limits gut processing and thermal tissue adds real upkeep',()=>{const s=fixture(),t=s.sites[0];localHabitatExternalFood(s,45);const full=localHabitatQuote(s,t,0,.25,1),half=localHabitatQuote(s,t,0,.25,.5),off=localHabitatQuote(s,t,0,.25,0);close(half.usableKgPerSecond,full.usableKgPerSecond*.5);assert.equal(off.usableKgPerSecond,0);build(s,'metabolism','thermal');assert.ok(localHabitatQuote(s,t,0).energyUpkeep>full.energyUpkeep);balanced(s);});
test('paid bypass survives upstream loss, restores and advertises the actual new map link',()=>{
 const s=fixture();build(s,'survey','meltwater');build(s,'connect','meltwater');build(s,'survey','brine');build(s,'connect','brine');
 const before=s.sites[0].biomass;build(s,'reroute','brine');close(before-s.sites[0].biomass,5);
 assert.equal(s.localHabitat.nodes.find(n=>n.id==='brine').rerouted,true);
 assert.equal(action(s,'reroute','brine').ok,false);
 assert.ok(action(s,'sever','meltwater').ok);assert.ok(localHabitatQuote(s,s.sites[0],2).extractionKgPerSecond>0);
 const view=localHabitatView(s);assert.equal(view.nodes.find(n=>n.id==='brine').parent,'sediment');assert.ok(view.links.some(l=>l.from==='sediment'&&l.to==='brine'&&l.connected));balanced(s);
});
test('reclaiming local organs returns half investment once and reduces capacity without deleting held food',()=>{
 const s=fixture();build(s,'organ','digestion');localHabitatExternalFood(s,45);
 const h=s.localHabitat,before=s.sites[0].biomass,quote=localHabitatQuote(s,s.sites[0],0);
 assert.ok(action(s,'reclaim-organ','digestion').ok);close(s.sites[0].biomass-before,6);close(h.gutKg,45);
 const after=localHabitatQuote(s,s.sites[0],0);assert.ok(after.digestionCapacity<quote.digestionCapacity);assert.ok(after.energyUpkeep<quote.energyUpkeep);
 assert.equal(action(s,'reclaim-organ','digestion').ok,false);balanced(s);
});
test('regional held-food processing stops without power or living body and conserves the gut',()=>{
 const s=fixture();localHabitatExternalFood(s,45);s.campaign.act=2;
 tickLocalHabitat(s,1,{power:0});close(s.localHabitat.gutKg,45);
 s.sites[0].health=0;tickLocalHabitat(s,1,{power:1});close(s.localHabitat.gutKg,45);
 s.sites[0].health=1;localHabitatHarvest(s,s.sites[0],localHabitatQuote(s,s.sites[0],0,1,.5),1);assert.ok(s.localHabitat.gutKg<45);balanced(s);
});

test('simultaneous sources share circulation rather than duplicating feeder output',()=>{const s=fixture();build(s,'survey','meltwater');build(s,'connect','meltwater');assert.ok(action(s,'intake','sediment').ok);const q=localHabitatQuote(s,s.sites[0],2);assert.equal(q.sources.length,2);assert.ok(q.sources.every(r=>r.extractionKgPerSecond>0));assert.ok(q.extractionKgPerSecond<=q.transportKgPerSecond+1e-9);harvest(s,20);assert.ok(s.localHabitat.nodes.find(n=>n.id==='sediment').consumedKg>0);assert.ok(s.localHabitat.nodes.find(n=>n.id==='meltwater').consumedKg>0);balanced(s);});
test('loss of delivered oxygen harms aerobic gut while mixed reserve remains viable',()=>{for(const metabolism of ['aerobic','mixed','ferment']){const s=fixture();build(s,'survey','meltwater');build(s,'connect','meltwater');s.localHabitat.metabolism=metabolism;localHabitatExternalFood(s,45);const before=localHabitatQuote(s,s.sites[0],0);s.localHabitat.nodes.find(n=>n.id==='meltwater').health=0;const after=localHabitatQuote(s,s.sites[0],0);assert.ok(after.deliveredOxygen<before.deliveredOxygen);if(metabolism==='ferment')close(after.digestionKgPerSecond,before.digestionKgPerSecond);else{assert.ok(after.digestionKgPerSecond<before.digestionKgPerSecond);if(metabolism==='mixed')assert.ok(after.digestionKgPerSecond>before.digestionKgPerSecond*.65);else assert.ok(after.digestionKgPerSecond<before.digestionKgPerSecond*.15);}}});

test('A39 paid local projects respect supplied operating power and preserve exact unfinished work on reopen',()=>{
 const s=fixture();assert.ok(action(s,'organ','digestion').ok);const paid=s.sites[0].biomass;tickLocalHabitat(s,10,{power:0});assert.equal(s.localHabitat.job.progress,0);assert.equal(s.localHabitat.organs.digestion,0);assert.equal(s.sites[0].biomass,paid);
 tickLocalHabitat(s,10,{power:.25});close(s.localHabitat.job.progress,2.5);s.elapsed=10;assert.deepEqual(restoreLocalHabitat(s.localHabitat,s),s.localHabitat);tickLocalHabitat(s,10,{power:NaN});close(s.localHabitat.job.progress,2.5);s.sites[0].ruined=true;tickLocalHabitat(s,10,{power:1});close(s.localHabitat.job.progress,2.5);s.sites[0].ruined=false;tickLocalHabitat(s,17.5,{power:1});assert.equal(s.localHabitat.job,null);assert.equal(s.localHabitat.organs.digestion,1);
});
test('A24 local body loss consumes exact gut and paid capital once without replay on rebuilding',async()=>{
 const {localHabitatBodyLost}=await import('../src/local-habitat.js');const s=fixture();build(s,'organ','digestion');build(s,'survey','meltwater');build(s,'connect','meltwater');localHabitatExternalFood(s,45);action(s,'organ','transport');const lost=localHabitatBodyLost(s,'ice');close(lost,75);assert.equal(s.localHabitat.gutKg,0);assert.equal(s.localHabitat.lostInputKg,45);assert.equal(s.localHabitat.externalInputKg,45);assert.equal(s.localHabitat.job,null);assert.equal(s.localHabitat.organs.digestion,0);assert.deepEqual(restoreLocalHabitat(s.localHabitat,s),s.localHabitat);assert.equal(localHabitatBodyLost(s,'ice'),0);assert.equal(s.stats.lost,75);assert.equal(s.sites[0].biomass,70);
});
test('committed sever and flush notify current community evidence with exact body and outlet',()=>{
 const s=fixture();build(s,'survey','meltwater');build(s,'connect','meltwater');const seen=[],api={communityHuntingLocalEvidence:(_,p)=>seen.push(p)};assert.ok(localHabitatAction(s,'local-habitat',{kind:'sever',id:'meltwater'},api).ok);assert.deepEqual(seen[0],{kind:'sever',nodeId:'meltwater',kg:8,bodySiteId:'ice'});assert.equal(localHabitatAction(s,'local-habitat',{kind:'sever',id:'meltwater'},api).ok,false);assert.equal(seen.length,1);s.localHabitat.nodes[0].wasteKg=2;assert.ok(localHabitatAction(s,'local-habitat',{kind:'flush',id:'sediment'},api).ok);assert.deepEqual(seen[1],{kind:'flush',nodeId:'sediment',kg:2,bodySiteId:'ice'});
});


test('act labels never bypass the paid gut, finite pockets, yield or upkeep',()=>{const s=fixture();const t=s.sites[0],a=localHabitatQuote(s,t,10);s.campaign.act=2;const b=localHabitatQuote(s,t,10);assert.deepEqual(a,b);s.campaign.act=4;assert.deepEqual(localHabitatQuote(s,t,10),a);});
test('regional integration is a paid native job, preserves gut and extends finite stock only through installed anatomy',()=>{const s=fixture(),t=s.sites[0];t.biomass=500;t.organs.feeder=4;assert.equal(action(s,'integrate','territory').ok,true);assert.equal(s.localHabitat.job.costKg,120);balanced(s);tickLocalHabitat(s,40,{workPower:1});assert.equal(s.localHabitat.territorialIntegrated,true);const q=localHabitatQuote(s,t,20);assert.equal(q.sources[0].id,'territory');assert.ok(q.digestionCapacity<2);const stock=t.feedstock;localHabitatHarvest(s,t,q,.25);close(t.feedstock,stock-q.extractionKgPerSecond*.25);assert.ok(s.localHabitat.territorialExtractedKg>0);balanced(s);});
test('regional integration stays out of first-feeder controls until relevant anatomy or scale exists',()=>{const s=fixture();assert.equal(localHabitatView(s).actions.some(a=>a.kind==='integrate'),false);s.sites[0].organs.feeder=4;assert.equal(localHabitatView(s).actions.some(a=>a.kind==='integrate'),true);s.sites[0].organs.feeder=1;s.campaign.act=2;assert.equal(localHabitatView(s).actions.some(a=>a.kind==='integrate'),true);});


test('nearly full gut reports digestive backlog rather than recommending ineffective circulation',()=>{
 const s=fixture(),t=s.sites[0];t.feedstock=10000;s.localHabitat.initialStockKg=10000;
 // Long enough for the gut to settle at its limit whatever the base digestion speed.
 harvest(s,1600,2);const before=localHabitatQuote(s,t,2);
 assert.ok(before.heldKg<8&&before.heldKg>7.8,'Native digestion leaves a fractional headroom every tick');
 assert.ok(before.extractionKgPerSecond<before.transportKgPerSecond);
 assert.match(before.limitation,/gut is full or backing up/);
 build(s,'organ','transport');const wider=localHabitatQuote(s,t,2);
 close(wider.extractionKgPerSecond,before.extractionKgPerSecond);
 assert.match(wider.limitation,/digestive lining/);
 build(s,'organ','digestion');const digestive=localHabitatQuote(s,t,2);
 assert.ok(digestive.extractionKgPerSecond>before.extractionKgPerSecond);
 balanced(s);
});


test('fouled meal exposes the existing outlet waste and an honest cleanup-versus-evidence choice',()=>{
 const s=fixture(),t=s.sites[0];localHabitatExternalFood(s,45);harvest(s,100,0);
 const before=localHabitatQuote(s,t,2),view=localHabitatView(s);
 assert.ok(before.wasteMultiplier<.6);assert.match(before.limitation,/Flush this outlet for 1 kg, leaving physical evidence/);
 assert.equal(view.nodes.find(n=>n.id==='sediment').wasteKg,s.localHabitat.nodes[0].wasteKg);
 assert.equal(view.nodes.find(n=>n.id==='fissure').wasteKg,null,'Unknown sources do not leak waste or quality');
 const evidence=s.exposure,biomass=t.biomass;assert.ok(action(s,'flush','sediment').ok);
 const after=localHabitatQuote(s,t,2);close(biomass-t.biomass,1);assert.ok(s.exposure>evidence);
 close(after.wasteMultiplier,1);assert.ok(after.digestionCapacity>before.digestionCapacity);balanced(s);
});


test('zero allocated intake distinguishes existing tendrils from missing anatomy',()=>{
 const s=fixture(),t=s.sites[0];
 assert.match(localHabitatQuote(s,t,0).limitation,/Existing tendrils have no intake allocation/);
 assert.match(localHabitatQuote(s,t,0).limitation,/energy and Projects priority/);
 t.organs.feeder=0;assert.match(localHabitatQuote(s,t,0).limitation,/Grow a feeding tendril/);
});
