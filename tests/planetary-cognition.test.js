import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createPlanetaryMetabolism,planetaryMetabolismAction,planetaryMetabolismTick,takePlanetaryConstructionCapacity,consumePlanetaryLocalFuel,damagePlanetaryNodeTissue} from '../src/planetary-metabolism.js';
import {createPlanetaryWar,planetaryWarHarvestAccess,planetaryWarCaptureCapacity,recordPlanetaryWarObservation,planetaryWarTick,planetaryHumanOperation} from '../src/planetary-war.js';
import {createGame,restoreGame,act,step,getView} from '../src/engine.js';
import {ensurePlanetaryTheaters,transferPlanetaryTheaterPeople} from '../src/planetary-theaters.js';
import {PLANETARY_THEATERS} from '../src/planetary-theater-content.js';
import {createPlanetaryNeuralHarvest,planetaryNeuralHarvestAction,planetaryNeuralHarvestQuote,planetaryNeuralHarvestTick,planetaryNeuralMeldStatus,planetaryNeuralHarvestProof,damagePlanetaryNeuralMeld} from '../src/planetary-neural-harvest.js';
import {createPlanetaryCognition,planetaryCognitionSources,planetaryCognitionAttentionSupply,planetaryCognitionAttentionPotential,planetaryCognitionAttentionDemand,planetaryCognitionAttention,planetaryCognitionFrontEffects,planetaryCognitionQuote,planetaryCognitionAction,planetaryCognitionTick,planetaryCognitionEffects,planetaryCognitionProof,planetaryCognitionView,restorePlanetaryCognition} from '../src/planetary-cognition.js';

// Small explicitly authored owner fixtures. They are not an earned campaign,
// population grant or historical checkpoint. Only native metabolism supplies
// work/fuel; cognition is forbidden to create material or people.
function fixture(){
 const s={elapsed:0,sites:[],stats:{lost:0},lifeAccount:{receipts:[],sourceRanges:[]},coordination:{attentionOrder:['projects','adaptations','transport','operations','concealment']},planetaryWar:{assaults:[],formations:[{id:'authored-supplied-local-threat',theaterId:'sa_southern',status:'active',personnel:100,equipmentUnits:1200,supplyUnits:300,fuelUnits:150}]}};
 s.planetaryMetabolism=createPlanetaryMetabolism(s);s.planetaryCognition=createPlanetaryCognition(s);addBody(s,'sa_southern');return s;
}
function addBody(s,id,capitalKg=100000){
 const r={theaterId:id,broods:[],growth:{createdKg:0,maturedKg:0,lostKg:0,recycledKg:0,workKg:0,fuelSpentKg:0},workPriority:'growth',maturationRateKgPerSecond:0,createdAt:s.elapsed,roles:{assault:capitalKg*.1,infiltration:capitalKg*.1,feeding:capitalKg*.3,freight:capitalKg*.2,defense:capitalKg*.2,synapse:capitalKg*.1},reserveKg:capitalKg,fuelKg:capitalKg,profile:'balanced',commitment:'hold',legacyReachKm2:0,harvestedAreaKm2:0,maintainedSeconds:0,operatingFactor:1,processingRateKgPerSecond:0,freightRateKgPerSecond:0,fuelSpentKg:0,lastReason:'Authored paid body.',standingHarvest:null,processingOrder:null,samplingOrder:null,expressions:[]};
 s.planetaryMetabolism.nodes[id]=r;s.planetaryMetabolism.totals.importedKg+=capitalKg*3;s.planetaryTheaters??={theaters:{},namedSites:{}};s.planetaryTheaters.theaters[id]??={id,initialAreaKm2:100,initialStockKg:1e6,stockKg:1e6,controlledAreaKm2:0,consumedAreaKm2:0,convertedAreaKm2:0,harvestedKg:0};return r;
}
function source(s,siteId='coast',outcome='consumed',id=`source-${s.lifeAccount.receipts.length+1}`){
 s.lifeAccount={...s.lifeAccount,receipts:[...s.lifeAccount.receipts,{sourceSystem:'swarm-raids',sourceId:id,eventId:'processed',siteId,domainId:null,outcome,people:1,at:s.elapsed,coercive:true,legacyLossRef:null}]};
}
function rangeSource(s,theaterId='sa_southern',outcome='unified-living'){
 s.lifeAccount={...s.lifeAccount,sourceRanges:[...s.lifeAccount.sourceRanges,{sourceSystem:'planetary-theaters',sourceId:`${theaterId}.${outcome==='consumed'?'consume':'incorporate'}`,siteId:null,domainId:'south_america',outcome,people:1,kind:outcome==='consumed'?'consume':'incorporate',startCursor:0,endCursor:1,eventCount:1,firstAt:s.elapsed,lastAt:s.elapsed,lastPeople:1,coercive:true,legacyLossRef:null}]};
}
const api={attention:()=>100,usedAttention:s=>planetaryCognitionAttentionDemand(s),takePlanetaryConstructionCapacity};
const action=(s,kind='warning-dispersal',extra={})=>planetaryCognitionAction(s,'planetary-cognition-plan',{theaterId:'sa_southern',kind,...extra},api);
function advance(s,seconds,custom=api){for(let i=0;i<seconds/.25;i++){s.elapsed+=.25;planetaryMetabolismTick(s,{},.25,custom);planetaryCognitionTick(s,.25,custom);}}
const held=s=>Object.values(s.planetaryMetabolism.nodes).reduce((total,r)=>total+Object.values(r.roles).reduce((a,b)=>a+b,0)+r.reserveKg+r.fuelKg,0)+s.planetaryMetabolism.links.reduce((total,l)=>total+l.capitalKg,0);
function queueConvoy(s,l){const q=planetaryMetabolismAction(s,'planetary-metabolism-ship',{linkId:l.id,fromId:l.fromId,kind:'reserve',amountKg:1},api);assert(q.ok,q.reason);}
function link(s){const r=s.planetaryMetabolism.nodes.sa_southern;r.reserveKg-=1000;const l={id:'paid-artery',fromId:'sa_southern',toId:'sa_amazon',capitalKg:1000,designCapitalKg:1000,health:1,distanceKm:1000,enabled:true,fuelSpentKg:0,lostKg:0,deliveredKg:0,constructionBroods:[],constructionRateKgPerSecond:0};s.planetaryMetabolism.links.push(l);return l;}

test('unrelated commands are not intercepted and source-free wealth creates neither knowledge nor attention',()=>{
 const s=fixture(),before=structuredClone(s);assert.equal(planetaryCognitionQuote(s,'planetary-invasion-begin'),null);assert.equal(planetaryCognitionAction(s,'planetary-invasion-begin'),null);
 assert.equal(restorePlanetaryCognition(null,s),null);assert.equal(restorePlanetaryCognition(undefined,s),null);
 assert.equal(action(s).ok,false);assert.equal(planetaryCognitionAttentionSupply(s),0);assert.deepEqual(s,before);
 source(s,'coast','destroyed');source(s,'coast','captured-living');source(s,'coast','converted-living');assert.equal(planetaryCognitionSources(s).length,0);assert.equal(action(s).ok,false);
});

test('one genuine earlier human receipt or eaten animal enables basic strategy without requiring billions',()=>{
 const s=fixture();source(s);assert.equal(planetaryCognitionSources(s).length,1);assert(action(s).ok);assert.equal(planetaryCognitionEffects(s,'sa_southern',{},api).warningResponse,0);
 const a=fixture();a.localHabitat={started:true,siteId:'hollow',nodes:[{id:'sediment',known:true,consumedKg:1000},{id:'carcass',known:true,consumedKg:.24}]};assert.equal(action(a).ok,false);a.localHabitat.nodes[1].consumedKg=.25;assert(action(a).ok);assert.equal(planetaryCognitionAttentionSupply(a),0,'Digestion gives knowledge, not free retained brains.');
});

test('incorporated identity receipts contribute knowledge while repeat same-geography meals do not satisfy diversity',()=>{
 const s=fixture();rangeSource(s);source(s,'uplands');addBody(s,'sa_amazon');link(s);
 assert.equal(planetaryCognitionQuote(s,'planetary-cognition-plan',{theaterId:'sa_southern',kind:'convoy-coordination'},api).ok,false);
 source(s,'hollow');assert(action(s,'convoy-coordination').ok);assert(action(s,'deceptive-feint').ok);
 const distant=fixture();source(distant,'hollow');source(distant,'foundry');assert.equal(action(distant,'deceptive-feint').ok,false,'Two distant civilian memories do not teach this local theater.');
});

test('same connected mature brain mass gives same attention regardless of partition; losses and isolation matter immediately',()=>{
 const s=fixture(),meld=nodes=>({planetaryNeuralMeldStatus:()=>({nodes})});
 assert.equal(planetaryCognitionAttentionSupply(s,meld([{connected:true,effectiveMatureKg:45}])),2);
 const together=planetaryCognitionAttentionSupply(s,meld([{connected:true,effectiveMatureKg:4500}])),apart=planetaryCognitionAttentionSupply(s,meld([{connected:true,effectiveMatureKg:2250},{connected:true,effectiveMatureKg:2250}]));assert.equal(together,apart);assert(together>13&&together<14);
 assert(planetaryCognitionAttentionSupply(s,meld([{connected:true,effectiveMatureKg:2250}]))<together);
 assert.equal(planetaryCognitionAttentionSupply(s,meld([{connected:false,effectiveMatureKg:4500},{connected:true,effectiveMatureKg:0,developingKg:4500}])),0);
});

test('attention potential is a pure diminishing marginal comparison that includes queued brains without awarding them',()=>{
 const s=fixture(),before=structuredClone(s),nodes=[],callbacks={planetaryNeuralMeldStatus:()=>({nodes})},p={nodeId:'sa_southern',retainedKg:45,connected:true,supplied:true};
 const first=planetaryCognitionAttentionPotential(s,p,callbacks);assert.equal(first.currentAttentionSupply,0);assert.equal(first.queuedPotentialAttentionSupply,0);assert.equal(first.potentialAttentionSupply,2);assert.equal(first.marginalAttention,2);assert(first.eligibleNow&&first.conditional);
 nodes.push({nodeId:'sa_southern',connected:true,matureKg:0,developingKg:45,effectiveMatureKg:0});const second=planetaryCognitionAttentionPotential(s,p,callbacks);assert.equal(second.currentAttentionSupply,0);assert.equal(second.queuedPotentialAttentionSupply,2);assert.equal(second.potentialAttentionSupply,2*Math.log2(3));assert.equal(second.marginalAttention,2*Math.log2(3)-2);assert.equal(planetaryCognitionAttentionSupply(s,callbacks),0,'A potential quote does not mature queued tissue.');
 Object.assign(nodes[0],{matureKg:45,developingKg:0,effectiveMatureKg:22.5});const supported=planetaryCognitionAttentionPotential(s,{...p,supplied:false},callbacks);assert.equal(supported.currentAttentionSupply,planetaryCognitionAttentionSupply(s,callbacks));assert.equal(supported.potentialAttentionSupply,second.potentialAttentionSupply);assert.equal(supported.eligibleNow,false);
 nodes[0].connected=false;const isolated=planetaryCognitionAttentionPotential(s,{...p,connected:false,supplied:null},callbacks);assert.equal(isolated.currentAttentionSupply,0);assert.equal(isolated.marginalAttention,second.marginalAttention);assert.equal(isolated.suppliedNow,null);assert(!isolated.eligibleNow);assert.deepEqual(s,before);
});

test('local and planetary retention quotes expose conditional shared attention and raw food forgone without stepping or mutation',()=>{
 // Explicit authored custody/quote boundary. No capture, maturation or
 // attention reward is claimed from creating this pure inspection fixture.
 const s=fixture();s.sites=[{id:'coast',owned:true,health:1,ruined:false,owner:null}];s.planetaryMetabolism.imports.push({sourceType:'site',sourceId:'coast',theaterId:'sa_southern'});s.planetaryTheaters.theaters.sa_southern.captured=3;s.visitorCustody={siteId:'coast',state:'held',people:1};
 const c={id:'community-hunt-1',external:false,communityId:'authored-community',bodySiteId:'coast',count:3,outcome:'captured'};s.communityHunting={cases:[c]};s.communityHuntLedger={records:[{caseId:c.id,communityId:c.communityId,bodySiteId:'coast',count:3,remaining:3,state:'held'}]};const snapshot=structuredClone(s),callbacks={planetaryWarHarvestAccess:()=>({ok:true}),planetaryNeuralLocalConnection:()=>true};
 const visitor=planetaryNeuralHarvestQuote(s,'planetary-neural-harvest-local',{source:'visitor'},callbacks),community=planetaryNeuralHarvestQuote(s,'planetary-neural-harvest-local',{source:'community',caseId:c.id},callbacks),global=planetaryNeuralHarvestQuote(s,'planetary-neural-harvest',{theaterId:'sa_southern',people:3},callbacks);for(const q of [visitor,community,global]){assert(q.ok,q.reason);assert.equal(q.foodKg,0);assert.equal(q.foodForgoneKg,q.retainedKg);assert.equal(q.foodForgoneKind,'raw-digestible-material');assert(q.attentionPotential.conditional);assert(q.minimumMaturationSeconds>0&&q.maturationWorkKg>0);assert.equal(q.attentionPotential.currentAttentionSupply,0);}
 assert.equal(visitor.attentionPotential.marginalAttention,2);assert.equal(visitor.attentionPotential.suppliedNow,null);assert.equal(community.foodForgoneKg,135);assert.equal(global.attentionPotential.marginalAttention,4);assert(global.attentionPotential.connectedNow&&global.attentionPotential.suppliedNow);assert.equal(visitor.upkeepEnergyDemand,.08);assert(global.upkeepFuelKgPerSecond>0);assert.deepEqual(s,snapshot);
 const isolated=planetaryNeuralHarvestQuote(s,'planetary-neural-harvest-local',{source:'visitor'},{planetaryNeuralLocalConnection:()=>false});assert(!isolated.attentionPotential.connectedNow);assert(!isolated.attentionPotential.eligibleNow);assert.equal(isolated.attentionPotential.marginalAttention,2,'Conditional future value is distinct from present eligibility.');assert.deepEqual(s,snapshot);
});

test('authored campaign-scale commitments improve after actual paid meld maturation and fray after finite neural loss',()=>{
 // AUTHORED load boundary, not an earned campaign or a claim that these fronts
 // and earlier research commitments were constructed by this segment. Counted
 // native rows establish the same 49.25 attention demand throughout. Only the
 // real captive debit, retention, development, fuel and finite damage run here.
 const s=createGame('hollow',{initializeLife:false,initializeMicrobial:false});s.event=null;s.lifeStory.pending=null;s.campaign.act=4;s.discoveries.push('planetary_metabolism');assert(ensurePlanetaryTheaters(s).ok);
 s.planetaryMetabolism=createPlanetaryMetabolism(s);s.planetaryCognition=createPlanetaryCognition(s);s.planetaryNeuralHarvest=createPlanetaryNeuralHarvest(s);
 for(const d of PLANETARY_THEATERS)addBody(s,d.id,1e6);
 const root=s.sites.find(t=>t.id==='coast');Object.assign(root,{owned:true,discovered:true,health:1,ruined:false,owner:null});root.organs.cortex=7;
 s.planetaryMetabolism.imports.push({sourceType:'site',sourceId:'coast',theaterId:'sa_southern',capitalKg:1e6,fuelKg:1e6,reserveKg:1e6,count:1,lastAt:0,receipt:null});
 s.planetaryWar={assaults:[{id:'authored-existing-front',sourceTheaterId:'sa_southern',status:'deploying'}]};
 // This pending native supply row is a demand-only authored commitment. The
 // metabolic integration step is run on bodies/melds, not this route's travel.
 const pending={id:'authored-existing-cargo',fromId:'sa_southern',kind:'reserve',status:'travelling',linkId:'authored-not-advanced-route'};s.planetaryMetabolism.shipments.push(pending);
 s.projects=Array.from({length:20},(_,i)=>({id:`authored-research-${i}`,attention:1,kind:'research',progress:0}));
 const callbacks={takePlanetaryConstructionCapacity,consumePlanetaryLocalFuel,planetaryNeuralMeldStatus,planetaryWarHarvestAccess:(state,id)=>({ok:true,securedAreaKm2:state.planetaryTheaters.theaters[id].initialAreaKm2,extractionFactor:1}),attention:state=>15+planetaryCognitionAttentionSupply(state,callbacks),usedAttention:state=>planetaryCognitionAttentionDemand(state)+state.projects.reduce((a,p)=>a+p.attention,0)};
 const measure=()=>planetaryCognitionAttention(s,{capacity:callbacks.attention(s),used:callbacks.usedAttention(s),legacyDemandByCategory:{projects:20}},callbacks),before=measure();assert.equal(before.used,49.25);assert.equal(before.capacity,15);
 assert(planetaryCognitionAction(s,'planetary-cognition-focus',{theaterId:'sa_southern',mode:'focused'},callbacks).ok);const focusedBefore=measure();assert(focusedBefore.nodeFactors.sa_southern.frontFactor>focusedBefore.nodeFactors.sa_amazon.frontFactor);
 const census=s.planetaryTheaters.theaters.sa_southern.population;assert.equal(transferPlanetaryTheaterPeople(s,'sa_southern',10000,{kind:'capture',source:'population'}).people,10000);assert(planetaryNeuralHarvestAction(s,'planetary-neural-harvest',{theaterId:'sa_southern',people:10000,confirm:true},callbacks).ok);assert.equal(measure().capacity,15,'Immature retained tissue is not attention.');
 const fuel=s.planetaryMetabolism.nodes.sa_southern.fuelKg;for(let i=0;i<540;i++){s.elapsed+=.25;planetaryMetabolismTick(s,{},.25,callbacks);planetaryNeuralHarvestTick(s,{},.25,callbacks);}
 const grown=measure(),proof=planetaryNeuralHarvestProof(s);assert.equal(grown.used,49.25);assert.equal(proof.heldKg,450000);assert(proof.workKg>=900000);assert(proof.maintenanceFuelKg>0&&proof.workFuelKg>0);assert(s.planetaryMetabolism.nodes.sa_southern.fuelKg<fuel);assert(grown.capacity>41&&grown.capacity<42);assert(grown.researchFactor>focusedBefore.researchFactor);assert(grown.nodeFactors.sa_amazon.frontFactor>focusedBefore.nodeFactors.sa_amazon.frontFactor);assert(grown.nodeFactors.sa_southern.frontFactor>grown.nodeFactors.sa_amazon.frontFactor);
 assert.equal(damagePlanetaryNeuralMeld(s,'sa_southern',445500,'authored-finite-observed-strike').damagedKg,445500);const lost=measure();assert.equal(lost.used,49.25);assert(lost.capacity>28&&lost.capacity<29);assert(lost.researchFactor<grown.researchFactor);assert(lost.nodeFactors.sa_amazon.frontFactor<grown.nodeFactors.sa_amazon.frontFactor);assert(lost.nodeFactors.sa_southern.frontFactor>lost.nodeFactors.sa_amazon.frontFactor);assert(lost.nodeFactors.sa_amazon.frontFactor>=.15);
 assert.equal(s.planetaryTheaters.theaters.sa_southern.population,census-10000);assert.equal(s.planetaryTheaters.theaters.sa_southern.captured,0);assert.equal(planetaryNeuralHarvestProof(s).historicalIdentityEndedPeople,10000);assert.equal(planetaryNeuralHarvestProof(s).foodCreditedKg,0);assert(planetaryNeuralHarvestProof(s).conserved);
});

test('attention is shared smoothly across fronts, research and plans, never enforced as a neural slot ceiling',()=>{
 const s=fixture();source(s);const low={...api,attention:()=>.1};assert(action(s).ok);addBody(s,'sa_amazon');
 const a=planetaryCognitionAttention(s,{capacity:.1,used:8,legacyDemandByCategory:{projects:3,adaptations:2}},low);assert(a.overextended);assert(a.researchFactor>0&&a.researchFactor<1);assert(a.frontFactor>.15&&a.frontFactor<1);assert(a.planFactors[s.planetaryCognition.plans[0].id]>0);
 assert(planetaryCognitionAction(s,'planetary-cognition-plan',{theaterId:'sa_amazon',kind:'warning-dispersal'},low).ok);
 const before=planetaryCognitionAttention(s,{capacity:1,used:8},low).nodeFactors;
 assert(planetaryCognitionAction(s,'planetary-cognition-focus',{theaterId:'sa_southern',mode:'focused'},low).ok);
 const after=planetaryCognitionAttention(s,{capacity:1,used:8},low).nodeFactors;assert(after.sa_southern.coordinationFactor>before.sa_southern.coordinationFactor);assert(after.sa_amazon.coordinationFactor<before.sa_amazon.coordinationFactor);
 assert(planetaryCognitionAction(s,'planetary-cognition-focus',{theaterId:'sa_amazon',mode:'instinct'},low).ok);const instinct=planetaryCognitionFrontEffects(s,'sa_amazon',low);assert(instinct.frontFactor>=.15);assert(instinct.stealthFactor<instinct.frontFactor);
});

test('demand follows distinct bodies and commitments, not exponential kilograms',()=>{
 const s=fixture(),before=planetaryCognitionAttentionDemand(s);for(const k of Object.keys(s.planetaryMetabolism.nodes.sa_southern.roles))s.planetaryMetabolism.nodes.sa_southern.roles[k]*=1e8;
 assert.equal(planetaryCognitionAttentionDemand(s),before);addBody(s,'sa_amazon');assert(planetaryCognitionAttentionDemand(s)>before);
 s.planetaryWar.assaults.push({id:'actual-operation',sourceTheaterId:'sa_southern',status:'fighting'});assert(planetaryCognitionAttentionDemand(s)>before*2);
});

test('all consumers reuse the engine exact priority projection without recursion or empty-category research penalties',()=>{
 const s=fixture();source(s);assert(action(s).ok);let calls=0;
 const exact={...api,planetaryCognitionAttention:state=>{calls++;return planetaryCognitionAttention(state,{capacity:2,used:10,legacyDemandByCategory:{projects:1,transport:8}},exact);}};
 const projected=planetaryCognitionAttention(s,{},exact);assert.equal(calls,1);assert.equal(projected.researchFactor,projected.categoryFactors.projects);assert.equal(planetaryCognitionFrontEffects(s,'sa_southern',exact).frontFactor,projected.nodeFactors.sa_southern.frontFactor);
 assert.equal(planetaryCognitionView(s,exact).attention.researchFactor,projected.researchFactor);assert(calls>2&&calls<20);
 assert.equal(planetaryCognitionAction(s,'planetary-cognition-focus',{theaterId:'sa_southern',mode:'__proto__'},api).ok,false);
});

test('absent, preparing and expired tactics skip the global attention projection without caching a paid effect',()=>{
 const s=fixture();source(s);let reads=0;const callbacks={...api,planetaryCognitionAttention:state=>{reads++;return planetaryCognitionAttention(state,{capacity:100,used:planetaryCognitionAttentionDemand(state)},callbacks);}};
 assert.equal(planetaryCognitionEffects(s,'sa_southern',{},callbacks).warningResponse,0);assert.equal(reads,0);assert(action(s).ok);assert.equal(planetaryCognitionEffects(s,'sa_southern',{},callbacks).warningResponse,0);assert.equal(reads,0);
 advance(s,31);assert(planetaryCognitionEffects(s,'sa_southern',{},callbacks).warningResponse>0);assert.equal(reads,1);s.elapsed+=1;assert.equal(planetaryCognitionEffects(s,'sa_southern',{},callbacks).warningResponse,0);assert.equal(reads,1,'An expired paid receipt cannot reuse earlier attention or effect.');
});

test('plan preparation and continuing effects consume native shared work and fuel without material or person credit',()=>{
 const s=fixture();source(s);const initial=held(s),people=structuredClone(s.lifeAccount);assert(action(s).ok);advance(s,29.75);assert.equal(planetaryCognitionEffects(s,'sa_southern',{},api).warningResponse,0);advance(s,.5);
 const p=s.planetaryCognition.plans[0],effect=planetaryCognitionEffects(s,'sa_southern',{},api);assert(p.preparedSeconds===30);assert(effect.warningResponse>0);assert(p.workKg>300);assert(p.fuelKg>2.4);
 assert(Math.abs(initial-held(s)-s.planetaryMetabolism.totals.fuelBurnedKg)<1e-6);assert.deepEqual(s.lifeAccount,people);const proof=planetaryCognitionProof(s);assert(proof.workBalanced&&proof.fuelBalanced);assert.equal(proof.materialGrantedKg,0);assert.equal(proof.peopleCreated,0);
 assert.deepEqual(restorePlanetaryCognition(structuredClone(s.planetaryCognition),s),s.planetaryCognition);
 const before=structuredClone(s.planetaryCognition);planetaryCognitionTick(s,.25,api);assert.deepEqual(s.planetaryCognition,before,'Replayed clock cannot debit another work budget.');
});

test('paid effect expires, supports only one next native step, and cannot survive loss of real neural anatomy',()=>{
 const s=fixture();source(s);assert(action(s).ok);advance(s,31);assert(planetaryCognitionEffects(s,'sa_southern',{currentTickOnly:true},api).warningResponse>0);
 s.elapsed+=.25;assert(planetaryCognitionEffects(s,'sa_southern',{},api).warningResponse>0);assert.equal(planetaryCognitionEffects(s,'sa_southern',{currentTickOnly:true},api).warningResponse,0);s.elapsed+=.01;assert.equal(planetaryCognitionEffects(s,'sa_southern',{},api).warningResponse,0);
 advance(s,.25);assert(planetaryCognitionEffects(s,'sa_southern',{},api).warningResponse>0);const r=s.planetaryMetabolism.nodes.sa_southern;damagePlanetaryNodeTissue(s,r.theaterId,{synapse:r.roles.synapse},'authored-neural-loss');assert.equal(planetaryCognitionEffects(s,r.theaterId,{},api).warningResponse,0);advance(s,.25);assert.equal(s.planetaryCognition.plans[0].status,'idle');
});

test('consumed shared work pauses preparation rather than granting unbudgeted thinking',()=>{
 const s=fixture();source(s);assert(action(s).ok);s.elapsed=.25;planetaryMetabolismTick(s,{},.25,api);assert(takePlanetaryConstructionCapacity(s,'sa_southern',1e9,.25).ok);planetaryCognitionTick(s,.25,api);assert.equal(s.planetaryCognition.plans[0].preparedSeconds,0);assert.equal(s.planetaryCognition.plans[0].status,'paused');
});

test('convoy planning follows its exact paid link and feints require surviving infiltration, not learned damage bonuses',()=>{
 const s=fixture();source(s);source(s,'hollow');addBody(s,'sa_amazon');const artery=link(s);queueConvoy(s,artery);assert(action(s,'convoy-coordination').ok);assert(action(s,'deceptive-feint').ok);advance(s,31);
 const effects=planetaryCognitionEffects(s,'sa_southern',{},api);assert(effects.convoyCoordination>0);assert.equal(effects.convoyLinkId,artery.id);assert(effects.deceptiveFeint>0);assert.equal(effects.damageMultiplier,undefined);
 artery.enabled=false;assert.equal(planetaryCognitionEffects(s,'sa_southern',{},api).convoyCoordination,0);assert(planetaryCognitionEffects(s,'sa_southern',{},api).deceptiveFeint>0);
 s.planetaryMetabolism.nodes.sa_southern.roles.infiltration=0;assert.equal(planetaryCognitionEffects(s,'sa_southern',{},api).deceptiveFeint,0);
});

test('a genuinely prepared and paid convoy plan changes native urgent-fuel loading order, not total work or cargo',()=>{
 const s=fixture();source(s);source(s,'hollow');const receiver=addBody(s,'sa_amazon'),artery=link(s);s.planetaryTheaters={theaters:{},namedSites:{}};
 const callbacks={...api,planetaryCognitionEffects:(state,id)=>planetaryCognitionEffects(state,id,{},callbacks),planetaryCognitionFrontEffects:(state,id)=>planetaryCognitionFrontEffects(state,id,callbacks)};
 queueConvoy(s,artery);assert(action(s,'convoy-coordination').ok);advance(s,31,callbacks);receiver.reserveKg+=receiver.fuelKg;receiver.fuelKg=0;
 assert(planetaryCognitionEffects(s,'sa_southern',{},callbacks).convoyCoordination>0,'The supplied sender may organize rescue of a powerless receiver.');
 for(const [kind,amountKg]of [['reserve',10000],['fuel',50]]){const out=planetaryMetabolismAction(s,'planetary-metabolism-ship',{linkId:artery.id,fromId:'sa_southern',kind,amountKg},callbacks);assert(out.ok,out.reason);}
 const plain=structuredClone(s);assert(planetaryCognitionAction(plain,'planetary-cognition-cancel',{planId:plain.planetaryCognition.plans[0].id},callbacks).ok);
 s.elapsed+=.25;plain.elapsed+=.25;planetaryMetabolismTick(s,{},.25,callbacks);planetaryMetabolismTick(plain,{},.25,callbacks);
 const cargo=kind=>s.planetaryMetabolism.shipments.filter(sh=>sh.kind===kind).at(-1),normal=kind=>plain.planetaryMetabolism.shipments.filter(sh=>sh.kind===kind).at(-1);
 assert(cargo('fuel').loadedKg>0);assert.equal(cargo('reserve').loadedKg,0);assert(normal('reserve').loadedKg>0);assert.equal(normal('fuel').loadedKg,0);
 assert.equal(cargo('fuel').loadedKg+cargo('reserve').loadedKg,normal('fuel').loadedKg+normal('reserve').loadedKg);assert.equal(cargo('fuel').amountKg,normal('fuel').amountKg);assert.equal(receiver.fuelKg,0,'A loading priority does not teleport the fuel into the receiver.');
});

test('historical memories grow stale and never expose military accounts or private current orders',()=>{
 const s=fixture();source(s);source(s,'hollow');assert(action(s,'deceptive-feint').ok);advance(s,31);const first=planetaryCognitionView(s,api).nodes[0].plans[0].sourceConfidence;
 s.elapsed+=7200;s.planetaryWar.accounts={secret:{nuclearStockpile:999,plannedTarget:'private'}};const view=planetaryCognitionView(s,api),later=view.nodes[0].plans[0].sourceConfidence;assert(later<first);assert(later>=.35);assert(!JSON.stringify(view).includes('nuclearStockpile'));assert(!JSON.stringify(view).includes('plannedTarget'));assert.match(view.sourceSummary.limitation,/historical/);
});

test('a real new ranged receipt refreshes new plans without rejuvenating or invalidating an existing dated memory',()=>{
 const s=fixture();rangeSource(s,'sa_southern','consumed');assert(action(s).ok);advance(s,31);s.elapsed+=1800;
 const old=s.planetaryCognition.plans[0],oldSource=structuredClone(old.sources[0]),oldConfidence=planetaryCognitionView(s,api).nodes[0].plans[0].sourceConfidence;
 s.lifeAccount={...s.lifeAccount,sourceRanges:s.lifeAccount.sourceRanges.map(r=>({...r,people:2,endCursor:2,eventCount:2,lastAt:s.elapsed,lastPeople:1}))};
 assert.deepEqual(restorePlanetaryCognition(s.planetaryCognition,s),s.planetaryCognition);assert.deepEqual(old.sources[0],oldSource);assert.equal(planetaryCognitionView(s,api).nodes[0].plans[0].sourceConfidence,oldConfidence);
 const q=planetaryCognitionQuote(s,'planetary-cognition-plan',{theaterId:'sa_southern',kind:'covert-feeding'},api);assert(q.ok);assert.equal(q.sources[0].observedAt,s.elapsed);assert.equal(q.sources[0].cursor,2);assert(action(s,'covert-feeding').ok);assert.equal(planetaryCognitionView(s,api).nodes[0].plans[1].sourceConfidence,1);assert.deepEqual(restorePlanetaryCognition(s.planetaryCognition,s),s.planetaryCognition);
 const invalid=structuredClone(s.planetaryCognition);invalid.plans[0].sources[0].cursor=3;assert.throws(()=>restorePlanetaryCognition(invalid,s),/malformed/);
});

test('covert feeding shares attention and pays physical work; it is not free concealment or a source of military knowledge',()=>{
 const s=fixture();source(s);assert(action(s,'covert-feeding').ok);assert(planetaryCognitionAttentionDemand(s)>1);advance(s,31);
 const e=planetaryCognitionEffects(s,'sa_southern',{},api);assert(e.covertFeeding>0&&e.covertFeeding<=1);assert.equal(e.deceptiveFeint,0);assert.equal(e.invisible,undefined);assert(s.planetaryCognition.plans[0].workKg>450);
 assert.deepEqual(restorePlanetaryCognition(s.planetaryCognition,s),s.planetaryCognition);const overloaded={...api,attention:()=>.01};assert(planetaryCognitionEffects(s,'sa_southern',{},overloaded).covertFeeding<e.covertFeeding);s.planetaryMetabolism.nodes.sa_southern.roles.infiltration=0;assert.equal(planetaryCognitionEffects(s,'sa_southern',{},api).covertFeeding,0);
});

test('continuing covert screening covers only current paid mature feeding within actual infiltration reach',()=>{
 const s=fixture();source(s);assert(action(s,'covert-feeding').ok);advance(s,31);const r=s.planetaryMetabolism.nodes.sa_southern,e=planetaryCognitionEffects(s,'sa_southern',{},api);
 assert.equal(e.covertFeedingTissueKg,Math.min(r.roles.feeding,r.roles.infiltration*4)*e.covertFeeding);assert(e.covertFeedingTissueKg>0);
 r.roles.infiltration=1000;const small=planetaryCognitionEffects(s,'sa_southern',{},api);assert.equal(small.covertFeedingTissueKg,4000*small.covertFeeding);assert(small.covertFeedingTissueKg<r.roles.feeding);
 const strained=planetaryCognitionEffects(s,'sa_southern',{}, {...api,attention:()=>.01});assert(strained.covertFeedingTissueKg<small.covertFeedingTissueKg);assert.equal(planetaryCognitionView(s,api).nodes[0].plans[0].covertFeedingTissueKg,small.covertFeedingTissueKg);
 s.elapsed+=1;assert.equal(planetaryCognitionEffects(s,'sa_southern',{},api).covertFeedingTissueKg,0,'Expired funding is not standing protection.');
});

test('genuinely paid covert preparation continues to limit only feeding losses across repeated witnessed native raids',()=>{
 // Authored boundary, not an earned campaign: body and historical knowledge
 // already exist. Preparation, recurring costs and both human raids are native.
 const id='eu_atlantic',s=createGame('hollow',{initializeLife:false,initializeMicrobial:false});s.event=null;s.lifeStory.pending=null;s.campaign.act=4;s.discoveries.push('planetary_metabolism');for(const t of s.sites){t.owned=true;t.discovered=true;t.owner=null;t.health=1;t.ruined=false;}assert(ensurePlanetaryTheaters(s).ok);s.planetaryMetabolism=createPlanetaryMetabolism(s);s.planetaryWar=createPlanetaryWar(s);s.planetaryCognition=createPlanetaryCognition(s);addBody(s,id);source(s);
 const callbacks={...api,planetaryWarHarvestAccess,recordPlanetaryWarObservation,planetaryCognitionEffects:(state,theaterId)=>planetaryCognitionEffects(state,theaterId,{},callbacks)};
 assert(action(s,'covert-feeding',{theaterId:id}).ok);advance(s,31,callbacks);const p=s.planetaryCognition.plans[0];assert(p.workKg>450&&p.fuelKg>3.6);assert(planetaryCognitionEffects(s,id,{},callbacks).covertFeedingTissueKg>0);
 const observed=recordPlanetaryWarObservation(s,{theaterId:id,kind:'harvest',sourceId:'authored-existing-witnessed-feeding',swarmMassKg:100000});s.elapsed+=.25;planetaryWarTick(s,.25,callbacks);const f=s.planetaryWar.formations.find(r=>r.originTheaterId===id&&r.status==='active');assert(f);const plain=structuredClone(s);assert(planetaryCognitionAction(plain,'planetary-cognition-cancel',{planId:p.id},callbacks).ok);
 const run=state=>{for(let i=0;i<164;i++){state.elapsed+=.25;planetaryMetabolismTick(state,{},.25,callbacks);planetaryCognitionTick(state,.25,callbacks);planetaryWarTick(state,.25,callbacks);}};
 for(let raid=0;raid<2;raid++){
  for(const state of [s,plain]){const q=planetaryHumanOperation(state,f.id,'interdict',{observationId:observed.observationId},callbacks);assert(q.ok,q.reason);run(state);}
  const events=state=>state.planetaryWar.events.filter(e=>e.kind==='feeding-interdicted'&&e.formationId===f.id),paid=events(s).at(-1),normal=events(plain).at(-1);assert.equal(events(s).length,raid+1);assert(paid.covertAvoidedFeedingKg>0);assert(paid.roles.feeding<normal.roles.feeding);for(const role of ['assault','defense','freight','synapse','infiltration'])assert.equal(paid.roles[role],normal.roles[role]);assert.equal(paid.immatureKg,normal.immatureKg);assert.equal(paid.reclaimKg,normal.reclaimKg);assert.equal(s.planetaryWar.expendedFuelUnits,plain.planetaryWar.expendedFuelUnits);assert.equal(s.planetaryWar.expendedSupplyUnits,plain.planetaryWar.expendedSupplyUnits);assert.deepEqual(s.planetaryWar.observations,plain.planetaryWar.observations);assert.equal(s.planetaryWar.accounts[id].alarm,plain.planetaryWar.accounts[id].alarm);
 }
 assert(p.activeSeconds>80);assert(p.workKg>900&&p.fuelKg>7.2);assert(planetaryCognitionProof(s).workBalanced&&planetaryCognitionProof(s).fuelBalanced);
});

test('a real paid covert plan reaches a bounded native pre-conquest ecology patch and delays, but never erases, discovery',()=>{
 const s=fixture(),id='sa_southern',domainId='south_america',stock=1e8;
 const theater={id,domainId,initialAreaKm2:100,initialStockKg:stock,stockKg:stock,initialPopulation:1000,population:1000,controlledAreaKm2:0,consumedAreaKm2:0,convertedAreaKm2:0,withdrawnKg:0,harvestedKg:0,convertedKg:0,scorchedKg:0,materialEvents:0,lastMaterialAt:null};
 s.planetaryTheaters={serial:0,theaters:{[id]:theater},namedSites:{},history:[]};s.hungerDomains={domains:{[domainId]:{stock,initialStock:stock,consumedArea:0,convertedArea:0}}};s.hungerBiosphere={domains:{[domainId]:{consumedArea:0,convertedArea:0}}};s.planetaryWar=createPlanetaryWar(s);source(s,'hollow');
 const callbacks={...api,planetaryCognitionEffects:(state,theaterId)=>planetaryCognitionEffects(state,theaterId,{},callbacks),planetaryCognitionFrontEffects:(state,theaterId)=>planetaryCognitionFrontEffects(state,theaterId,callbacks),planetaryWarHarvestAccess:(state,theaterId)=>planetaryWarHarvestAccess(state,theaterId,callbacks),recordPlanetaryWarObservation};
 assert.equal(planetaryWarHarvestAccess(s,id,callbacks).ok,false);assert(action(s,'covert-feeding').ok);advance(s,31,callbacks);const access=planetaryWarHarvestAccess(s,id,callbacks);assert(access.ok&&access.clandestine);assert.equal(access.securedAreaKm2,0);assert(access.clandestineRemainingAreaKm2<=.02);assert.equal(planetaryWarCaptureCapacity(s,id).people,0);
 const order=planetaryMetabolismAction(s,'planetary-metabolism-harvest',{theaterId:id,commitment:'resupply',maxSourceKg:1e6,confirm:true},callbacks);assert(order.ok,order.reason);assert.equal(s.planetaryMetabolism.nodes[id].standingHarvest.limitKg,20000);
 advance(s,1,callbacks);const first=theater.harvestedKg;assert(first>0&&first<50);assert.equal(stock-theater.stockKg,stock-s.hungerDomains.domains[domainId].stock);assert.equal(s.planetaryWar.accounts[id].alarm,0);assert.equal(s.planetaryWar.observations.length,0);assert(s.planetaryWar.concealedHarvest[id].harvestedKg>0);assert.equal(theater.population,1000);assert.equal(theater.controlledAreaKm2,0);
 assert.equal(planetaryMetabolismAction(s,'planetary-metabolism-sample',{theaterId:id,amountKg:3},callbacks).ok,false,'A concealed patch does not become controlled sampling ground.');
 const stopped=structuredClone(s);assert(planetaryCognitionAction(stopped,'planetary-cognition-cancel',{planId:stopped.planetaryCognition.plans[0].id},callbacks).ok);advance(stopped,1,callbacks);assert.equal(stopped.planetaryTheaters.theaters[id].harvestedKg,first,'Stopping paid concealment revokes its unclaimed-ground access.');
 advance(s,65,callbacks);assert(s.planetaryWar.accounts[id].alarm>0);assert(s.planetaryWar.observations.some(o=>o.kind==='harvest'));assert.equal(theater.controlledAreaKm2,0);assert.equal(theater.population,1000);assert(theater.harvestedKg<20000);assert.equal(planetaryWarCaptureCapacity(s,id).people,0);
});

test('transferred generic concealment works before a local meal but carries half the sourced-familiarity effect',()=>{
 const local=fixture(),foreign=fixture();source(local,'coast');source(foreign,'hollow');
 const q=planetaryCognitionQuote(foreign,'planetary-cognition-plan',{theaterId:'sa_southern',kind:'covert-feeding'},api);assert(q.ok);assert.equal(q.knowledgeScope,'transferred-habits');assert.match(q.knowledgeDescription,/half strength/);assert.match(q.knowledgeDescription,/no local routes/);
 assert(action(local,'covert-feeding').ok);assert(action(foreign,'covert-feeding').ok);advance(local,31);advance(foreign,31);assert.equal(planetaryCognitionEffects(foreign,'sa_southern',{},api).covertFeeding,planetaryCognitionEffects(local,'sa_southern',{},api).covertFeeding*.5);assert.deepEqual(restorePlanetaryCognition(foreign.planetaryCognition,foreign),foreign.planetaryCognition);
});

test('early site melds contribute existing attention without planetary nodes and receive native connectivity callbacks',()=>{
 const s={elapsed:0},callbacks={sentinel:'native-connection',planetaryNeuralMeldStatus:(state,provided)=>{assert.equal(state,s);assert.equal(provided.sentinel,'native-connection');return {nodes:[{id:'site:hollow',siteId:'hollow',theaterId:null,effectiveMatureKg:45,connected:true}]};}};
 assert.equal(planetaryCognitionAttentionSupply(s,callbacks),2);assert.equal(planetaryCognitionAttentionDemand(s),0);
});

test('only paid outward feints with recent real contact can expose bounded local mature brain tissue',()=>{
 const s=fixture();source(s);source(s,'hollow');const observations=[];
 const callbacks={...api,planetaryNeuralMeldStatus:()=>({nodes:[{theaterId:'sa_southern',matureKg:90,effectiveMatureKg:45,connected:true},{theaterId:'sa_amazon',matureKg:9000,effectiveMatureKg:9000,connected:true}]}),recordPlanetaryWarObservation:(_s,e)=>{observations.push(e);return {ok:true};}};
 assert(action(s,'deceptive-feint').ok);advance(s,31,callbacks);assert.equal(observations.length,0,'Private thought and local brains alone are not a witnessed trail.');
 s.planetaryWar.observations=[{kind:'neural',theaterId:'sa_southern',observedAt:s.elapsed}];advance(s,1,callbacks);assert.equal(observations.length,0,'A neural observation cannot recursively refresh itself.');
 s.planetaryWar.observations=[{kind:'harvest',theaterId:'sa_southern',observedAt:s.elapsed}];advance(s,.25,callbacks);assert.equal(observations.length,1);assert.equal(observations[0].kind,'neural');assert.equal(observations[0].swarmMassKg,45);assert.match(observations[0].sourceId,/^planetary-plan-1:[0-9]+$/);
 advance(s,29.75,callbacks);assert.equal(observations.length,1);advance(s,.25,callbacks);assert.equal(observations.length,2);assert.notEqual(observations[0].sourceId,observations[1].sourceId);
 assert.deepEqual(restorePlanetaryCognition(s.planetaryCognition,s),s.planetaryCognition);
 s.planetaryWar.observations[0].observedAt=s.elapsed-121;advance(s,31,callbacks);assert.equal(observations.length,2,'Expired outward contact does not leak hidden current anatomy.');
});

test('cancellation releases demand but not spent fuel; strict save restore rejects invented sources, work and paid effects',()=>{
 const s=fixture();source(s);assert(action(s).ok);advance(s,31);const raw=structuredClone(s.planetaryCognition);
 for(const mutate of [r=>r.plans[0].sources[0].sourceId='invented',r=>r.plans[0].workKg=0,r=>r.plans[0].paidThroughAt=s.elapsed+100,r=>r.plans[0].attentionFactor=2,r=>r.plans.push(structuredClone(r.plans[0])),r=>r.totals.fuelKg+=1]){const changed=structuredClone(raw);mutate(changed);assert.throws(()=>restorePlanetaryCognition(changed,s),/malformed/);}
 const fuel=s.planetaryMetabolism.nodes.sa_southern.fuelKg,demand=planetaryCognitionAttentionDemand(s);assert(planetaryCognitionAction(s,'planetary-cognition-cancel',{planId:raw.plans[0].id},api).ok);assert.equal(s.planetaryMetabolism.nodes.sa_southern.fuelKg,fuel);assert.equal(demand-planetaryCognitionAttentionDemand(s),1);assert.deepEqual(planetaryCognitionAttention(s,{},api).planFactors,{});assert.equal(s.planetaryCognition.plans.length,0);assert.equal(s.planetaryCognition.totals.archivedWorkKg,raw.plans[0].workKg);assert.equal(s.planetaryCognition.totals.archivedFuelKg,raw.plans[0].fuelKg);assert.deepEqual(restorePlanetaryCognition(s.planetaryCognition,s),s.planetaryCognition);
});

test('resolved local threats automatically idle scatter and feints without taxing attention or refunding paid preparation',()=>{
 const s=fixture();source(s);source(s,'hollow');assert(action(s).ok);assert(action(s,'deceptive-feint').ok);advance(s,31);const plans=s.planetaryCognition.plans,spent=plans.map(p=>({work:p.workKg,fuel:p.fuelKg,prepared:p.preparedSeconds,active:p.activeSeconds})),demand=planetaryCognitionAttentionDemand(s);
 s.planetaryWar.formations[0].theaterId='sa_amazon';assert.equal(demand-planetaryCognitionAttentionDemand(s),4);assert.equal(planetaryCognitionEffects(s,'sa_southern',{},api).warningResponse,0);assert(planetaryCognitionView(s,api).nodes[0].plans.every(p=>p.status==='idle'&&p.attentionDemand===0&&p.reason));
 // Existing nonterminal active records remain restorable; idle is derived
 // immediately, then becomes the persisted status at the next native tick.
 assert.deepEqual(restorePlanetaryCognition(s.planetaryCognition,s),s.planetaryCognition);advance(s,3);assert(plans.every(p=>p.status==='idle'));assert.deepEqual(plans.map(p=>({work:p.workKg,fuel:p.fuelKg,prepared:p.preparedSeconds,active:p.activeSeconds})),spent);assert.deepEqual(restorePlanetaryCognition(s.planetaryCognition,s),s.planetaryCognition);
 s.planetaryNuclear={strikes:[{id:'authored-visible-warning',targetTheaterId:'sa_southern',status:'preparing'}]};assert.equal(planetaryCognitionAttentionDemand(s),demand);assert.equal(planetaryCognitionEffects(s,'sa_southern',{},api).warningResponse,0,'Returning relevance is not an unpaid effect.');advance(s,.25);assert(plans.every(p=>p.status==='active'&&p.preparedSeconds===30));assert(plans.every((p,i)=>p.workKg>spent[i].work&&p.fuelKg>spent[i].fuel));
});

test('a partly prepared idle tactic resumes its exact paid progress instead of resetting or completing for free',()=>{
 const s=fixture();source(s);assert(action(s).ok);advance(s,10);const p=s.planetaryCognition.plans[0],work=p.workKg;s.planetaryWar.formations[0].theaterId='sa_amazon';advance(s,5);assert.equal(p.status,'idle');assert.equal(p.preparedSeconds,10);assert.equal(p.workKg,work);assert.deepEqual(restorePlanetaryCognition(s.planetaryCognition,s),s.planetaryCognition);
 s.planetaryWar.formations[0].theaterId='sa_southern';advance(s,.25);assert.equal(p.status,'preparing');assert.equal(p.preparedSeconds,10.25);assert(p.workKg>work);assert.equal(planetaryCognitionEffects(s,'sa_southern',{},api).warningResponse,0);
});

test('convoy preparation idles between actual native cargo journeys and resumes without a duplicate planning charge',()=>{
 const s=fixture();source(s);source(s,'hollow');addBody(s,'sa_amazon');const artery=link(s);assert(action(s,'convoy-coordination').ok);const p=s.planetaryCognition.plans[0];assert.equal(p.status,'idle');assert.equal(planetaryCognitionAttentionDemand(s),2,'Only the two real bodies demand attention before cargo exists.');advance(s,1);assert.equal(p.workKg,0);
 queueConvoy(s,artery);advance(s,90);assert.equal(s.planetaryMetabolism.shipments[0].status,'delivered');assert.equal(p.status,'idle');assert.equal(p.preparedSeconds,30);const work=p.workKg,fuel=p.fuelKg;advance(s,1);assert.equal(p.workKg,work);assert.equal(p.fuelKg,fuel);queueConvoy(s,artery);advance(s,.25);assert.equal(p.status,'active');assert.equal(p.preparedSeconds,30);assert(p.workKg>work);assert.equal(s.planetaryCognition.totals.preparedPlans,1);
});

test('covert tactics idle on actual source or infiltration loss, and spent finite patches do not become fresh ground',()=>{
 const s=fixture();source(s);assert(action(s,'covert-feeding').ok);advance(s,31);const p=s.planetaryCognition.plans[0],t=s.planetaryTheaters.theaters.sa_southern,demand=planetaryCognitionAttentionDemand(s),work=p.workKg;
 t.stockKg=0;assert.equal(demand-planetaryCognitionAttentionDemand(s),2);assert.equal(planetaryCognitionEffects(s,'sa_southern',{},api).covertFeeding,0);advance(s,.25);assert.equal(p.status,'idle');assert.match(p.reason,/exhausted/);assert.equal(p.workKg,work);
 // Authored source-boundary comparison only, not a food grant in an earned
 // continuation. A restored source alone cannot bypass missing real anatomy.
 t.stockKg=t.initialStockKg;s.planetaryMetabolism.nodes.sa_southern.roles.infiltration=0;advance(s,.25);assert.equal(p.status,'idle');assert.match(p.reason,/infiltration/);assert.equal(p.workKg,work);
 s.planetaryMetabolism.nodes.sa_southern.roles.infiltration=10000;s.planetaryWar.clandestineHarvest={sa_southern:{baselineHarvestedKg:0}};t.harvestedKg=200;advance(s,.25);assert.equal(p.status,'idle');assert.match(p.reason,/patch is spent/);assert.equal(p.workKg,work);assert.equal(p.preparedSeconds,30);
});

test('native quarter-step uses the opening attention allocation and releases it before the next public command',()=>{
 const bytes=fs.readFileSync(new URL('./fixtures/planetary-invasion-v044/earned-global-front-v1.json.gz.b64',import.meta.url),'utf8'),s=restoreGame(JSON.parse(gunzipSync(Buffer.from(bytes.trim(),'base64'))));
 const out=act(s,'planetary-cognition-plan',{theaterId:'sa_southern',kind:'warning-dispersal'});assert(out.ok,out.reason);const opening=getView(s,{includePlanning:false}).planetaryInvasion.cognition.attention,start=s.elapsed;
 step(s,.25/s.speed);assert.equal(s.elapsed,start+.25);const plan=s.planetaryCognition.plans.find(p=>p.id===out.planId);assert.equal(plan.attentionFactor,opening.planFactors[out.planId]);assert.equal(plan.preparedSeconds,.25*opening.planFactors[out.planId]);
 const before=getView(s,{includePlanning:false}).planetaryInvasion.cognition.attention.used;assert(act(s,'planetary-cognition-cancel',{planId:out.planId}).ok);const current=getView(s,{includePlanning:false}).planetaryInvasion.cognition.attention;assert.equal(before-current.used,1);assert.equal(current.planFactors[out.planId],undefined);assert.equal(s.elapsed,start+.25,'A command cannot reuse or extend the previous native allocation interval.');
});

test('immutable earned global boundary already supplies authentic earlier neural knowledge without importing any new people or mass',()=>{
 const bytes=fs.readFileSync(new URL('./fixtures/planetary-invasion-v044/earned-global-front-v1.json.gz.b64',import.meta.url),'utf8'),s=JSON.parse(gunzipSync(Buffer.from(bytes.trim(),'base64'))),before=JSON.stringify(s);
 const sources=planetaryCognitionSources(s);assert(sources.some(r=>r.kind==='life-receipt'&&r.sourceSystem==='swarm-raids'));assert(sources.some(r=>r.kind==='life-range'&&r.sourceSystem==='planetary-theaters'));assert(sources.some(r=>r.kind==='prey'));assert.equal(JSON.stringify(s),before);assert.equal(planetaryCognitionAttentionSupply(s),0,'Historical digestion alone does not become retained attention.');
});
