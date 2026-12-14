import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/engine.js';
import {ensurePlanetaryTheaters,controlPlanetaryTheaterArea,withdrawPlanetaryTheaterMaterial} from '../src/planetary-theaters.js';
import {createPlanetaryMetabolism,restorePlanetaryMetabolism,planetaryMetabolismAction,planetaryMetabolismProof,planetaryMetabolismTick,damagePlanetaryNodeTissue,reservePlanetaryCombatTissue} from '../src/planetary-metabolism.js';
import {LOCAL_RECEIPT_LIMIT} from '../src/planetary-local-receipt-journal.js';
import {planetaryLocalReceipts} from '../src/planetary-local-receipts.js';
import {planetaryLocalReceiptsPanel} from '../src/planetary-local-receipts-ui.js';

const id='sa_southern',roles={assault:20000,infiltration:0,feeding:35000,freight:20000,defense:15000,synapse:10000};
const api={planetaryWarHarvestAccess:(s,id)=>({ok:true,extractionFactor:1,securedAreaKm2:s.planetaryTheaters.theaters[id].initialAreaKm2,reason:''}),planetaryGeneticCapability:()=>({ok:true})};
// Authored small module checkpoint, not earned campaign progress. This exact
// legacy mature body is debited from its source; no native work is skipped.
function fixture(){
 const s=createGame('hollow',{initializeLife:false,initializeMicrobial:false});s.event=null;s.lifeStory.pending=null;s.campaign.act=4;s.discoveries.push('planetary_metabolism');s.hiveMutations=undefined;
 for(const t of s.sites){t.owned=true;t.discovered=true;t.owner=null;t.health=1;t.ruined=false;t.biomass=1e7;t.reserve=0;}
 assert(ensurePlanetaryTheaters(s).ok);const raw=createPlanetaryMetabolism(s);raw.version=1;
 raw.nodes[id]={theaterId:id,createdAt:s.elapsed,roles:{...roles},reserveKg:30000,fuelKg:50000,profile:'balanced',commitment:'hold',legacyReachKm2:0,harvestedAreaKm2:0,maintainedSeconds:0,operatingFactor:0,processingRateKgPerSecond:0,freightRateKgPerSecond:0,fuelSpentKg:0,lastReason:'Authored legacy mature checkpoint.',standingHarvest:null,processingOrder:null,samplingOrder:null,expressions:[]};
 s.sites.find(t=>t.id==='coast').biomass-=180000;raw.imports.push({sourceType:'site',sourceId:'coast',theaterId:id,capitalKg:100000,fuelKg:50000,reserveKg:30000,count:1,lastAt:s.elapsed,receipt:null});raw.totals.importedKg=180000;s.planetaryMetabolism=restorePlanetaryMetabolism(raw,s);return s;
}
function valid(s){assert(planetaryMetabolismProof(s,api).conserved);assert.deepEqual(restorePlanetaryMetabolism(JSON.parse(JSON.stringify(s.planetaryMetabolism)),s),s.planetaryMetabolism);}
const damage=(s,source='human-front-'+id)=>damagePlanetaryNodeTissue(s,id,{feedingKg:120,defenseKg:30},source);
const node=s=>s.planetaryMetabolism.nodes[id];
function render(s,extra={}){const current={id,name:'Southern Cone',roles:node(s).roles,fuelKg:node(s).fuelKg,...extra};current.localReceipts=planetaryLocalReceipts(s,id,{current});return planetaryLocalReceiptsPanel({theaters:[current],operations:[],shipments:[],links:[]},id);}

test('actual local injury records returned role losses once without changing conservation',()=>{
 const s=fixture(),before=planetaryMetabolismProof(s,api).heldKg,result=damage(s),entry=s.planetaryMetabolism.localReceipts.entries[0];
 assert.equal(result.lostKg,150);assert.equal(entry.lostKg,result.lostKg);assert.deepEqual(entry.roles,result.roles);assert.equal(entry.sourceId,'human-front-'+id);assert.equal(before-planetaryMetabolismProof(s,api).heldKg,150);assert.equal(s.planetaryMetabolism.serial,0,'diagnostic identities do not consume native serials');valid(s);
 const receipt=planetaryLocalReceipts(s,id).items[0];assert.equal(receipt.category,'combat');assert.equal(receipt.sourceReceiptId,entry.id);assert.equal(receipt.title,'Local counterattack');
});

test('paid reshaping records the actual role transfer and fuel, not a tissue loss or a commitment outcome',()=>{
 const s=fixture(),before={...node(s).roles},fuel=node(s).fuelKg;
 const result=planetaryMetabolismAction(s,'planetary-metabolism-allocate',{theaterId:id,profile:'feeding'},api);assert(result.ok,result.reason);
 const e=s.planetaryMetabolism.localReceipts.entries[0];assert.deepEqual(e.beforeRoles,before);assert.deepEqual(e.afterRoles,node(s).roles);assert(Math.abs(e.movedKg-20000)<1e-8);assert(Math.abs(e.fuelKg-(fuel-node(s).fuelKg))<1e-8);assert.equal(s.planetaryMetabolism.totals.tissueLostKg,0);
 assert.equal(planetaryLocalReceipts(s,id).items[0].category,'reassignment');assert.match(render(s),/No tissue was lost in this refit/);valid(s);
});

test('no-op and refused allocations and invalid damage create no receipts',()=>{
 const s=fixture();assert(planetaryMetabolismAction(s,'planetary-metabolism-allocate',{theaterId:id,profile:'balanced'},api).ok);assert.equal(s.planetaryMetabolism.localReceipts,undefined);
 assert.equal(damagePlanetaryNodeTissue(s,id,{feedingKg:-1}).ok,false);assert.equal(s.planetaryMetabolism.localReceipts,undefined);
 const before=structuredClone(s.planetaryMetabolism);assert.equal(planetaryMetabolismAction(s,'planetary-metabolism-allocate',{theaterId:'no-body',profile:'feeding'},api).ok,false);assert.deepEqual(s.planetaryMetabolism,before);
});

test('native maintenance shortage produces a dated supply-cause receipt even after fuel later becomes ample',()=>{
 const s=fixture(),r=node(s),fuel=r.fuelKg;r.fuelKg=0;s.planetaryMetabolism.totals.fuelBurnedKg+=fuel;r.fuelSpentKg+=fuel;
 s.elapsed+=.25;planetaryMetabolismTick(s,{},.25,api);
 const receipt=planetaryLocalReceipts(s,id).items.find(r=>r.kind==='loss');assert(receipt.lostKg>0);assert.equal(receipt.category,'fuel-support');assert.equal(receipt.sourceLabel,'Unpaid field maintenance');valid(s);
 // A funded refuel is a real transfer, not a change to the historical cause.
 assert(planetaryMetabolismAction(s,'planetary-metabolism-refuel',{theaterId:id,amountKg:10000},api).ok);
 assert.equal(planetaryLocalReceipts(s,id).items.find(r=>r.kind==='loss').sourceLabel,'Unpaid field maintenance');valid(s);
});

test('adjacent same-source samples merge; different sources, refits and time spans stay separate',()=>{
 const s=fixture();damage(s);s.elapsed+=.25;damage(s);let j=s.planetaryMetabolism.localReceipts;assert.equal(j.entries.length,1);assert.equal(j.entries[0].samples,2);assert.equal(j.entries[0].lostKg,300);assert.equal(j.entries[0].lastAt,s.elapsed);
 damage(s,'field-starvation');assert.equal(j.entries.length,2);damage(s);assert.equal(j.entries.length,3);s.elapsed+=61;damage(s);assert.equal(j.entries.length,4);valid(s);
});

test('bounded native history prunes only metadata and remains restorable and conserved',()=>{
 const s=fixture();for(let i=0;i<LOCAL_RECEIPT_LIMIT+4;i++){s.elapsed+=2;damagePlanetaryNodeTissue(s,id,{feedingKg:1},'human-front-'+id);}
 const j=s.planetaryMetabolism.localReceipts;assert.equal(j.entries.length,LOCAL_RECEIPT_LIMIT);assert.equal(j.entries[0].sequence,5);assert.equal(j.serial,LOCAL_RECEIPT_LIMIT+4);assert.equal(s.planetaryMetabolism.totals.tissueLostKg,LOCAL_RECEIPT_LIMIT+4);valid(s);
});

test('old saves preserve absent history exactly; projection cannot infer a cause from missing roles or current fuel',()=>{
 const s=fixture(),raw=structuredClone(s.planetaryMetabolism);assert.deepEqual(restorePlanetaryMetabolism(raw,s),raw);assert.equal(raw.localReceipts,undefined);
 const r=node(s);r.roles.freight+=r.roles.feeding;r.roles.feeding=0;
 const before=JSON.stringify(s),view=planetaryLocalReceipts(s,id,{current:{roles:r.roles,fuelKg:r.fuelKg,harvestAccess:{ok:false,reason:'Source access needs secured connected ground.'}}});
 assert.equal(view.hasJournal,false);assert.equal(view.items.length,0);assert.deepEqual(view.current.missingRoles,['feeding']);assert.equal(JSON.stringify(s),before);assert.match(render(s),/cannot establish combat, starvation or reassignment/);assert.match(render(s),/no local injury\/refit journal/);assert.equal(s.planetaryMetabolism.localReceipts,undefined);
});

test('strict restore rejects malformed, future, duplicate and overclaimed outcome metadata',()=>{
 const s=fixture();damage(s);const raw=s.planetaryMetabolism;
 const changes=[m=>m.localReceipts.entries[0].lastAt=s.elapsed+1,m=>m.localReceipts.entries[0].roles.feeding=-1,m=>m.localReceipts.entries[0].roles.feeding+=1,m=>m.localReceipts.entries.push({...m.localReceipts.entries[0]}),m=>m.localReceipts.entries[0].extra='invented',m=>m.localReceipts.serial=0,m=>m.localReceipts.entries[0].sourceId='',m=>{const e=m.localReceipts.entries[0];e.roles.feeding+=1000;e.lostKg+=1000;},m=>m.localReceipts.entries[0].samples=0];
 for(const mutate of changes){const bad=structuredClone(raw);mutate(bad);assert.throws(()=>restorePlanetaryMetabolism(bad,s),/Invalid planetary metabolism/);}
 valid(s);
});

test('strict restore rejects refit amounts, cost, role conservation and profile claims',()=>{
 const s=fixture();assert(planetaryMetabolismAction(s,'planetary-metabolism-allocate',{theaterId:id,profile:'feeding'},api).ok);
 for(const mutate of [e=>e.movedKg++,e=>e.fuelKg++,e=>e.afterRoles.freight++,e=>e.profile='assault',e=>e.sourceId='field-starvation']){const bad=structuredClone(s.planetaryMetabolism);mutate(bad.localReceipts.entries[0]);assert.throws(()=>restorePlanetaryMetabolism(bad,s));}valid(s);
});

test('geographic receipts distinguish lost control from scorched source without using net differences',()=>{
 const s=fixture();assert(controlPlanetaryTheaterArea(s,id,1000,{sourceId:'authored-control'}).ok);s.elapsed+=1;
 const lost=controlPlanetaryTheaterArea(s,id,-100,{sourceId:'human-front-'+id});assert(lost.ok);const scorch=withdrawPlanetaryTheaterMaterial(s,id,1000,{kind:'scorch',sourceId:'authored-observed-scorch'});assert(scorch.ok);
 const view=planetaryLocalReceipts(s,id);const loss=view.items.find(r=>r.sourceReceiptId===lost.receipt.id),source=view.items.find(r=>r.sourceReceiptId===scorch.receipt.id);assert.equal(loss.areaKm2,lost.areaKm2);assert.equal(loss.sourceLabel,'Local counterattack');assert.equal(source.amountKg,scorch.amountKg);assert.equal(source.kind,'source-loss');assert.equal(planetaryLocalReceipts(s,'not-a-known-body'),null);
});

test('old war losses retain outcomes without revealing formations, private observations, enemy stocks or orders',()=>{
 const s=fixture();s.planetaryWar={events:[{kind:'human-deployed',at:s.elapsed,theaterId:id,formationId:'secret',personnel:999999},{kind:'feeding-interdicted',at:s.elapsed,theaterId:id,formationId:'secret-attacker',observationId:'private-observation',sourceReceiptId:'secret-source',lostKg:150,roles:{feeding:120,defense:30},immatureKg:0,reclaimKg:0}],formations:[{id:'secret-attacker',name:'Secret enemy',supplyUnits:12345}],observations:[{id:'private-observation',hiddenPlan:'secret-plan'}],assaults:[]};
 const before=JSON.stringify(s),view=planetaryLocalReceipts(s,id);assert.equal(view.items.length,1);assert.equal(view.items[0].lostKg,150);assert.equal(view.items[0].provenance,'retained-war-outcome');assert.equal(view.items[0].sourceReceiptId,null);assert.doesNotMatch(JSON.stringify(view),/secret|private-observation|12345|999999/);assert.equal(JSON.stringify(s),before);
 assert.deepEqual(planetaryLocalReceipts(s,id),view);s.planetaryWar.events.unshift({kind:'human-deployed',at:0,theaterId:id});assert.equal(planetaryLocalReceipts(s,id).items[0].id,view.items[0].id);
});

test('new journal deduplicates the same feeding attack event and keeps unknown damage unclassified',()=>{
 const s=fixture();damage(s,'naval-interdiction-planetary-formation-1');s.planetaryWar={assaults:[],events:[{kind:'feeding-interdicted',at:s.elapsed,theaterId:id,formationId:'planetary-formation-1',lostKg:150,roles:{feeding:120,defense:30}}]};
 assert.equal(planetaryLocalReceipts(s,id).items.length,1);assert.equal(planetaryLocalReceipts(s,id).items[0].category,'combat');s.elapsed++;damage(s,'unrecognized-private-source');const view=planetaryLocalReceipts(s,id);assert.equal(view.items[0].category,'unknown');assert.doesNotMatch(JSON.stringify(view),/unrecognized-private-source/);valid(s);
});

test('own assigned operation accounts stay commitments, with unattributed cumulative loss not an invented combat cause',()=>{
 const s=fixture(),operationId='planetary-assault-1',reserved=reservePlanetaryCombatTissue(s,id,{targetTheaterId:id,assaultKg:1000,infiltrationKg:0,defenseKg:100,fuelKg:100},operationId);assert(reserved.ok);
 s.planetaryWar={assaults:[{id:operationId,sourceTheaterId:id,targetTheaterId:id,reservationId:reserved.reservationId,startedAt:s.elapsed,endedAt:null,status:'deploying',initialMassKg:1100,lostKg:0,fuelSpentKg:0}],events:[]};
 const r=planetaryLocalReceipts(s,id).items[0];assert.equal(r.kind,'operation');assert.equal(r.timeKind,'as-of');assert.equal(r.category,'commitment');assert.equal(r.causeKnown,false);assert.equal(planetaryLocalReceipts(s,id).items.length,1);assert.match(render(s),/commitment is not a completed outcome/);assert.match(render(s),/Exact injury causes and individual injury times are not recorded/);valid(s);
});

test('compact panel escapes copy, preserves time and native identity, and only links exact existing operations',()=>{
 const s=fixture();damage(s);const t={id,name:'<unsafe>',localReceipts:planetaryLocalReceipts(s,id)};const v={theaters:[t],operations:[],shipments:[],links:[]};const markup=planetaryLocalReceiptsPanel(v,id);assert.match(markup,/&lt;unsafe&gt;/);assert.doesNotMatch(markup,/<unsafe>/);assert.match(markup,/Receipt: local-change-1/);assert.match(markup,/native game elapsed time/);assert.match(markup,/present conditions, not a diagnosis/);assert.equal(planetaryLocalReceiptsPanel(v,'other-selection'),'');
});

test('refit receipt uses actual burn at the native fuel epsilon boundary, not the quoted amount',()=>{
 const s=fixture(),r=node(s),fuel=400-5e-8,movedFuel=r.fuelKg-fuel;r.fuelKg=fuel;r.reserveKg+=movedFuel;
 assert(planetaryMetabolismAction(s,'planetary-metabolism-allocate',{theaterId:id,profile:'feeding'},api).ok);
 assert.equal(s.planetaryMetabolism.localReceipts.entries[0].fuelKg,fuel);assert.equal(r.fuelKg,0);valid(s);
});

test('known operation and shipment inspection stays exact and does not submit actions',()=>{
 const s=fixture();s.planetaryWar={events:[],assaults:[{id:'own-operation',sourceTheaterId:id,targetTheaterId:id,startedAt:s.elapsed,endedAt:null,status:'deploying',initialMassKg:1,lostKg:0,fuelSpentKg:0}]};
 s.planetaryMetabolism.shipments=[{id:'own-shipment',fromId:id,toId:id,kind:'tissue',roles:{...roles},startedAt:s.elapsed,endedAt:null,status:'travelling',lostKg:0}];
 const t={id,name:'Local',localReceipts:planetaryLocalReceipts(s,id)},v={theaters:[t],operations:s.planetaryWar.assaults,shipments:s.planetaryMetabolism.shipments,links:[]};
 const before=JSON.stringify(s),markup=planetaryLocalReceiptsPanel(v,id);assert.match(markup,/data-section="invasion-operation-own-operation"/);assert.match(markup,/data-section="invasion-shipment-own-shipment"/);assert.doesNotMatch(markup,/data-action=|type="submit"/);assert.equal(JSON.stringify(s),before);
});

test('recent actual injury is not pushed out of the compact report by many ongoing accounts',()=>{
 const s=fixture();damage(s);s.elapsed+=1;s.planetaryWar={events:[],assaults:Array.from({length:12},(_,i)=>({id:'own-'+i,sourceTheaterId:id,targetTheaterId:id,startedAt:0,endedAt:null,status:'deploying',initialMassKg:1,lostKg:0,fuelSpentKg:0}))};
 const view=planetaryLocalReceipts(s,id);assert.equal(view.items.length,8);assert.equal(view.items[0].kind,'loss');assert.equal(view.retainedCount,13);
});
