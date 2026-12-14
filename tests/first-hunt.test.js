import test from 'node:test';
import assert from 'node:assert/strict';
import {firstContactApproach,firstContactChoice,firstContactResponseTick,firstContactSearchEnds,firstContactView,restoreFirstContact,firstContactAction,firstContactAttackReason,firstContactCustodyOutcome} from '../src/first-contact.js';
const api={note(s,text){s.log.push(text);}};
function state(){return {elapsed:500,biomass:100,stats:{spent:0},localHabitat:{version:1},microbialOrigin:{version:4,stage:'emerged'},campaign:{act:1},flags:{},exposure:10,stance:'balanced',sites:[{id:'hollow',name:'Ice core',owned:true,ruined:false,health:1,biomass:100,organs:{feeder:2,senses:1}}],actors:{directorate:{awareness:false,knownSites:[],supplies:80,investigation:0,assault:0,defeated:false}},log:[]};}
const args={dt:1,siteId:'hollow',harvest:.55,traceRate:.04,listening:false,effects:{exposureMultiplier:1,sensoryMultiplier:1}};
function tick(s,n=1,overrides={}){for(let i=0;i<n;i++){s.elapsed++;firstContactResponseTick(s,1,api);if(firstContactApproach(s,{...args,...overrides},api)){s.flags.encounter=true;s.event={id:'encounter'};}}}
function start(){const s=state();tick(s,1,{harvest:0,traceRate:0});return s;}
function action(s,id){return firstContactAction(s,'life-contact-action',{id},api);}
function prepared(){const s=start();assert.equal(action(s,'direct').ok,true);tick(s,30,{harvest:0,traceRate:0});tick(s,45);assert.equal(s.firstContact.phase,'contact');return s;}
function choose(s,id){if(id==='attack')s.flags.visitorLost=true;firstContactChoice(s,id,api);s.event=null;}
function search(){const s=prepared();choose(s,'attack');tick(s,30);return s;}
test('new local habitat creates quiet actionable preparation, old lives keep v1 behavior',()=>{const s=start();assert.equal(s.firstContact.version,2);assert.equal(s.firstContact.phase,'quiet');assert.equal(firstContactView(s).actions.length,5);assert.equal(s.biomass,100);const old=state();delete old.localHabitat;tick(old,1,{harvest:0,traceRate:0});assert.equal(old.firstContact,undefined);tick(old);assert.equal(old.firstContact.version,1);});
test('paid direct preparation takes native time, owns real costs and needs operating anatomy',()=>{const s=start();assert.equal(action(s,'direct').ok,true);assert.equal(s.sites[0].biomass,90);assert.equal(s.biomass,90);assert.equal(s.stats.spent,10);tick(s,29,{harvest:0,traceRate:0});assert.equal(s.firstContact.hunt.method,null);tick(s,1,{harvest:0,traceRate:0});assert.equal(s.firstContact.hunt.method,'direct');tick(s,45);assert.equal(firstContactAttackReason(s),'');s.distributedBody={sleepers:[{siteId:'hollow',organId:'feeder',amount:1}]};assert.match(firstContactAttackReason(s),/operating feeding/);});
test('observation creates a cheaper single-tendril ambush route, not a free kill',()=>{const s=start();s.sites[0].organs.feeder=1;assert.equal(action(s,'direct').ok,false);assert.equal(action(s,'ambush').ok,false);assert.equal(action(s,'observe').ok,true);tick(s,20,{harvest:0,traceRate:0});assert.equal(s.firstContact.hunt.observed,true);assert.equal(action(s,'ambush').ok,true);tick(s,25,{harvest:0,traceRate:0});tick(s,45);assert.equal(firstContactAttackReason(s),'');assert.equal(s.flags.visitorLost,undefined);assert.equal(s.stats.spent,6);});
test('unprepared contact is recoverable: observation lets visitor return alive after preparation',()=>{const s=start();tick(s,45);assert.match(firstContactAttackReason(s),/not prepared/);choose(s,'observe');assert.equal(s.flags.encounter,false);assert.equal(s.firstContact.hunt.observed,true);assert.equal(s.firstContact.phase,'quiet');assert.equal(s.firstContact.hunt.returnSeconds,60);assert.equal(action(s,'ambush').ok,true);tick(s,59);assert.equal(s.firstContact.phase,'quiet');assert.equal(s.flags.visitorLost,undefined);assert.equal(s.actors.directorate.investigation,0);tick(s,45);assert.equal(s.firstContact.phase,'contact');assert.equal(firstContactAttackReason(s),'');});
test('preparation pauses when the needed anatomy is sleeping and resumes without another charge',()=>{const s=start();action(s,'direct');s.distributedBody={sleepers:[{siteId:'hollow',organId:'feeder',amount:1}]};tick(s,30,{harvest:0,traceRate:0});assert.equal(s.firstContact.hunt.preparation.remaining,30);s.distributedBody.sleepers=[];tick(s,30,{harvest:0,traceRate:0});assert.equal(s.firstContact.hunt.method,'direct');assert.equal(s.stats.spent,10);});
test('search follows local evidence even when global exposure is zero; paid cleanup leaves death intact',()=>{const s=search();assert.equal(s.actors.directorate.investigation,240);assert.equal(s.actors.directorate.supplies,40);s.exposure=0;const noClean=structuredClone(s);noClean.actors.directorate.investigation=0;assert.equal(firstContactSearchEnds(noClean,-1,api),false);assert.equal(action(s,'purge').ok,true);assert.equal(action(s,'purge').ok,true);s.actors.directorate.investigation=0;assert.equal(firstContactSearchEnds(s,-1,api),true);assert.equal(s.firstContact.hunt.evidence.missing,1);assert.equal(s.flags.visitorLost,true);assert.equal(s.actors.directorate.supplies,40);assert.equal(s.stats.spent,16);});
test('decoy adds time once, not refunds or erasure; known body cannot be diverted',()=>{const s=search();assert.equal(action(s,'decoy').ok,true);assert.equal(s.actors.directorate.investigation,300);assert.equal(action(s,'decoy').ok,false);assert.equal(s.firstContact.hunt.evidence.missing,1);const w=prepared();choose(w,'display');tick(w);assert.equal(action(w,'decoy').ok,false);action(w,'purge');action(w,'purge');w.actors.directorate.investigation=0;assert.equal(firstContactSearchEnds(w,-1,api),false);assert.deepEqual(w.actors.directorate.knownSites,['hollow']);});
test('strict v2 restoration preserves actions, evidence, cooldown, commitments and clocks',()=>{const variants=[start(),prepared(),search()];const returned=prepared();choose(returned,'observe');variants.push(returned);for(const s of variants){assert.deepEqual(restoreFirstContact(s.firstContact,s),s.firstContact);for(const mutate of [h=>h.spentKg++,h=>h.evidence.missing=2,h=>h.returnSeconds=91,h=>h.actions.push({id:'decoy',at:s.elapsed+1,costKg:5}),h=>h.extra=true]){const raw=structuredClone(s.firstContact);mutate(raw.hunt);assert.throws(()=>restoreFirstContact(raw,s));}}});
test('insufficient funds and invalid action do not mutate state',()=>{const s=start();s.sites[0].biomass=2;const before=structuredClone(s);assert.equal(action(s,'direct').ok,false);assert.equal(action(s,'unknown').ok,false);assert.deepEqual(s,before);});

import {createLocalHabitat,LOCAL_PATCHES,localHabitatQuote} from '../src/local-habitat.js';
import {firstHuntLocalEvidence} from '../src/first-hunt.js';
function branches(s){s.localHabitat=createLocalHabitat(s);s.localHabitat.siteId='hollow';s.localHabitat.started=true;s.localHabitat.initialStockKg=1000;s.localHabitat.selectedId='waste';s.sites[0].feedstock=1000;for(const n of s.localHabitat.nodes){n.known=true;n.connected=true;n.investmentKg=LOCAL_PATCHES.find(p=>p.id===n.id).cost;}return s;}
test('failed scheduled search seals exposed anatomy after warning, not food or population ledgers',()=>{
 const s=branches(prepared());choose(s,'attack');tick(s,30);
 assert.match(firstContactView(s).counterplay,/currently Station waste outlet/);
 assert.ok(s.log.some(x=>/seal.*Station waste outlet/.test(x)));
 const prior={food:s.sites[0].feedstock,reserve:s.sites[0].biomass,spent:s.stats.spent,investment:s.localHabitat.nodes.map(n=>n.investmentKg)};
 s.exposure=0;s.actors.directorate.investigation=0;assert.equal(firstContactSearchEnds(s,-1,api),false);
 assert.equal(s.localHabitat.nodes.find(n=>n.id==='waste').health,0);
 assert.equal(s.localHabitat.nodes.find(n=>n.id==='waste').connected,true);
 assert.equal(s.localHabitat.nodes.find(n=>n.id==='sediment').health,1);
 assert.equal(localHabitatQuote(s,s.sites[0],1,1).extractionKgPerSecond,0);
 assert.deepEqual({food:s.sites[0].feedstock,reserve:s.sites[0].biomass,spent:s.stats.spent,investment:s.localHabitat.nodes.map(n=>n.investmentKg)},prior);
 assert.equal(s.firstContact.hunt.evidence.missing,1);assert.match(s.localHabitat.recent.at(-1).text,/downstream branches stop/);
 const once=structuredClone(s.localHabitat);firstContactSearchEnds(s,-1,api);assert.deepEqual(s.localHabitat,once);
});
test('cleaned local trail prevents branch sealing, disconnected branches are not new targets',()=>{
 const s=branches(search());firstContactAction(s,'life-contact-action',{id:'purge',nodeId:'sediment'},api);firstContactAction(s,'life-contact-action',{id:'purge',nodeId:'sediment'},api);s.actors.directorate.investigation=0;
 assert.equal(firstContactSearchEnds(s,-1,api),true);assert.ok(s.localHabitat.nodes.every(n=>n.health===1));
 const other=branches(search());other.localHabitat.nodes.find(n=>n.id==='meltwater').connected=false;other.actors.directorate.investigation=0;firstContactSearchEnds(other,-1,api);
 assert.equal(other.localHabitat.nodes.find(n=>n.id==='borehole').health,1);
 assert.equal(other.localHabitat.nodes.find(n=>n.id==='carcass').health,1,'no physical evidence on carcass route');
});
test('flushing and detached tissue add named local evidence without changing material ledger',()=>{
 const s=branches(start());s.exposure=0;const before=structuredClone(s.localHabitat);
 assert.equal(firstHuntLocalEvidence(s,{kind:'flush',nodeId:'meltwater',kg:8},api),true);
 assert.equal(s.firstContact.hunt.evidence.residue,3);assert.match(s.log.at(-1),/Meltwater channel.*downstream chemical trail/);
 firstHuntLocalEvidence(s,{kind:'sever',nodeId:'borehole',kg:14},api);assert.equal(s.firstContact.hunt.evidence.residue,7.1);
 assert.match(s.log.at(-1),/Research borehole.*detached tissue/);assert.deepEqual(s.localHabitat,before);assert.equal(s.exposure,0);
 const old=structuredClone(s);old.firstContact.version=1;assert.equal(firstHuntLocalEvidence(old,{kind:'flush',nodeId:'meltwater',kg:8},api),false);
});
test('local physical feeding continues accumulating evidence after contact exactly once per response tick',()=>{
 const s=search(),h=s.firstContact.hunt;h.evidence.feeding=0;h.evidence.residue=0;h.locationEvidence={};s.stance='balanced';
 firstContactResponseTick(s,1,{...api,harvest:1,traceRate:.1});
 firstContactApproach(s,{...args,harvest:1,traceRate:.1},{...api,traceHandled:true});
 assert.equal(h.evidence.feeding,.075);assert.equal(h.evidence.residue,.02);
 firstContactResponseTick(s,1,{...api,harvest:0,traceRate:.1});
 assert.equal(h.evidence.feeding,.075);assert.equal(h.evidence.residue,.02);
});
test('search can reach a bypassed outer branch even when its old upstream connection is severed',()=>{
 const s=branches(search());s.localHabitat.nodes.find(n=>n.id==='meltwater').connected=false;
 s.localHabitat.nodes.find(n=>n.id==='borehole').rerouted=true;
 firstHuntLocalEvidence(s,{kind:'flush',nodeId:'borehole',kg:8},api);
 s.actors.directorate.investigation=0;firstContactSearchEnds(s,-1,api);
 assert.equal(s.localHabitat.nodes.find(n=>n.id==='borehole').health,0);
 assert.equal(s.localHabitat.nodes.find(n=>n.id==='carcass').health,1);
});

test('equal intake with shelter or insulation leaves less evidence and slows approach',()=>{
 const outcomes=[.01,.08,.04].map(traceRate=>{const s=start();tick(s,5,{harvest:.55,traceRate});return {progress:s.firstContact.progress,feeding:s.firstContact.hunt.evidence.feeding,residue:s.firstContact.hunt.evidence.residue};});
 for(const k of ['progress','feeding','residue']){assert.ok(outcomes[0][k]<outcomes[2][k]);assert.ok(outcomes[2][k]<outcomes[1][k]);assert.ok(Math.abs(outcomes[2][k]*2-outcomes[1][k])<1e-8);}
});
test('real glacier sources and protective lining alter evidence at identical extraction',()=>{
 const run=(id,insulation)=>{const s=branches(start());s.localHabitat.selectedId=id;s.localHabitat.organs.insulation=insulation;const q=localHabitatQuote(s,s.sites[0],.1,1);firstContactResponseTick(s,1,{...api,harvest:q.extractionKgPerSecond,traceRate:q.traceRate});return {q,e:s.firstContact.hunt.evidence.feeding};};
 const sheltered=run('sediment',0),exposed=run('borehole',0),protectedOutlet=run('borehole',2);
 assert.equal(sheltered.q.extractionKgPerSecond,exposed.q.extractionKgPerSecond);assert.equal(exposed.q.extractionKgPerSecond,protectedOutlet.q.extractionKgPerSecond);
 assert.ok(sheltered.e<protectedOutlet.e);assert.ok(protectedOutlet.e<exposed.e);
});

test('location evidence survives relocation and burial only cleans the specified outlet',()=>{
 const s=branches(start());
 firstContactResponseTick(s,10,{...api,harvest:1,traceRate:.1,sources:[{id:'borehole',extractionKgPerSecond:.5,traceRate:.06},{id:'brine',extractionKgPerSecond:.5,traceRate:.02}]});
 const h=s.firstContact.hunt;assert.ok(h.locationEvidence.borehole.feeding>h.locationEvidence.brine.feeding);
 const brine=structuredClone(h.locationEvidence.brine);s.localHabitat.selectedId='sediment';
 assert.equal(firstContactAction(s,'life-contact-action',{id:'purge'},api).ok,false);
 assert.equal(firstContactAction(s,'life-contact-action',{id:'purge',nodeId:'borehole'},api).ok,true);
 assert.deepEqual(h.locationEvidence.brine,brine);assert.equal(h.locationEvidence.borehole.feeding,0);
 assert.deepEqual(restoreFirstContact(s.firstContact,s),s.firstContact);
 const forged=structuredClone(s.firstContact);forged.hunt.locationEvidence.brine.residue++;assert.throws(()=>restoreFirstContact(forged,s));
 const legacy=structuredClone(s.firstContact);delete legacy.hunt.locationEvidence;assert.deepEqual(restoreFirstContact(legacy,s),legacy);
});
test('capture schedules a missing-person search while alive; later processing preserves its clock',()=>{
 const s=start();action(s,'observe');tick(s,20,{harvest:0,traceRate:0});action(s,'ambush');tick(s,25,{harvest:0,traceRate:0});tick(s,45);
 s.visitorCustody={state:'held',siteId:'hollow'};choose(s,'capture');assert.equal(s.flags.visitorLost,undefined);assert.equal(s.firstContact.hunt.evidence.missing,1);assert.match(firstContactView(s).detail,/held alive/);
 tick(s,30);assert.equal(s.actors.directorate.investigation,240);assert.deepEqual(restoreFirstContact(s.firstContact,s),s.firstContact);
 s.visitorCustody.state='consumed';s.flags.visitorLost=true;firstContactCustodyOutcome(s,'consumed',api);
 assert.equal(s.firstContact.choice,'attack');assert.equal(s.actors.directorate.investigation,240);assert.equal(s.actors.directorate.supplies,40);
});
test('release keeps person alive, reveals a witnessed location and preserves funded search',()=>{
 const s=search();s.flags.visitorLost=false;s.firstContact.choice='capture';s.visitorCustody={state:'released',siteId:'hollow'};
 firstContactCustodyOutcome(s,'released',api);assert.equal(s.flags.visitorLost,false);assert.equal(s.firstContact.hunt.evidence.missing,0);assert.equal(s.firstContact.hunt.evidence.witness,1);assert.deepEqual(s.actors.directorate.knownSites,['hollow']);assert.equal(s.actors.directorate.investigation,240);assert.deepEqual(restoreFirstContact(s.firstContact,s),s.firstContact);
});
