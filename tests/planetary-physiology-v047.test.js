import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/engine.js';
import {ensurePlanetaryTheaters} from '../src/planetary-theaters.js';
import {createPlanetaryMetabolism,restorePlanetaryMetabolism,planetaryMetabolismAction as action,planetaryMetabolismQuote as quote,planetaryMetabolismTick as tick,planetaryMetabolismProof as proof,damagePlanetaryArtery,reservePlanetaryCombatTissue,deliverPlanetaryCombatFuel,settlePlanetaryCombatTissue} from '../src/planetary-metabolism.js';
import {TRIAGE_POLICIES,physiologyState,triageLosses,planetaryDevelopmentPhase} from '../src/planetary-physiology.js';
function fixture(){const s=createGame('hollow',{initializeLife:false,initializeMicrobial:false});s.event=null;s.lifeStory.pending=null;s.campaign.act=4;s.discoveries.push('planetary_metabolism');s.hiveMutations=undefined;s.planetaryMetabolism=createPlanetaryMetabolism(s);for(const t of s.sites){t.owned=true;t.discovered=true;t.owner=null;t.health=1;t.ruined=false;t.biomass=1e7;t.reserve=0;}assert.equal(ensurePlanetaryTheaters(s).ok,true);return s;}
const api={planetaryWarHarvestAccess:(s,id)=>({ok:true,extractionFactor:1,securedAreaKm2:s.planetaryTheaters.theaters[id].initialAreaKm2,reason:''}),planetaryGeneticCapability:()=>({ok:true})};
const at=(s,id='sa_southern')=>s.planetaryMetabolism.nodes[id];
// Authored existing-body checkpoint from before maturation, NOT a completed
// current construction grant. Its site debit/import is explicit, and restore
// must preserve already-paid mature bodies. The real native-front promotion
// lifecycle is exercised separately below; raw current seed is never used here.
function seed(s,capitalKg=100000,id='sa_southern',siteId='coast'){
 const raw=structuredClone(s.planetaryMetabolism),fuelKg=capitalKg*.5,reserveKg=capitalKg*.3,t=s.sites.find(t=>t.id===siteId);t.biomass-=capitalKg+fuelKg+reserveKg;
 raw.version=1;raw.nodes[id]={theaterId:id,createdAt:s.elapsed,roles:{assault:capitalKg*.2,infiltration:0,feeding:capitalKg*.35,freight:capitalKg*.2,defense:capitalKg*.15,synapse:capitalKg*.1},reserveKg,fuelKg,profile:'balanced',commitment:'hold',legacyReachKm2:0,harvestedAreaKm2:0,maintainedSeconds:0,operatingFactor:0,processingRateKgPerSecond:0,freightRateKgPerSecond:0,fuelSpentKg:0,lastReason:'Supply this paid body before it can operate.',standingHarvest:null,processingOrder:null,samplingOrder:null,expressions:[]};
 raw.imports.push({sourceType:'site',sourceId:siteId,theaterId:id,capitalKg,fuelKg,reserveKg,count:1,lastAt:s.elapsed,receipt:null});raw.totals.importedKg+=capitalKg+fuelKg+reserveKg;s.planetaryMetabolism=restorePlanetaryMetabolism(raw,s);return at(s,id);
}

function advance(s,seconds){for(let i=0;i<seconds/.25;i++){s.elapsed+=.25;tick(s,{},.25,api);}}
function valid(s){assert(proof(s,api).conserved);assert.deepEqual(restorePlanetaryMetabolism(structuredClone(s.planetaryMetabolism),s),s.planetaryMetabolism);}
test('triage protects chosen actual roles without avoiding total starvation loss',()=>{
 const s=fixture(),r=seed(s),before=structuredClone(r);r.physiology=physiologyState();r.physiology.triage='coordination';const losses=triageLosses(r,1000,0,.05),normal=triageLosses(before,1000,0,.05);assert.equal(losses.synapse,0);assert.equal(losses.freight,0);assert.equal(Object.values(losses).reduce((a,b)=>a+b,0),Object.values(normal).reduce((a,b)=>a+b,0));
 assert(action(s,'planetary-metabolism-triage',{theaterId:r.theaterId,policy:'defense'},api).ok);r.reserveKg+=r.fuelKg;r.fuelKg=0;advance(s,.25);assert.equal(r.roles.defense,before.roles.defense);assert(r.roles.assault<before.roles.assault);valid(s);
});
test('paid brood surge adds work and bounded development, costs real fuel and overstrain causes losses',()=>{
 const s=fixture(),r=seed(s);assert(action(s,'planetary-metabolism-grow',{theaterId:r.theaterId,role:'defense',amountKg:10000},api).ok);const normal=structuredClone(s),fuel=r.fuelKg;
 const q=quote(s,'planetary-metabolism-surge',{theaterId:r.theaterId,target:'maturation',seconds:20},api);assert(q.ok,q.reason);assert(action(s,'planetary-metabolism-surge',{theaterId:r.theaterId,target:'maturation',seconds:20},api).ok);assert.equal(r.fuelKg,fuel-q.costKg);advance(s,1);advance(normal,1);assert(r.broods[0].workKg>at(normal).broods[0].workKg);assert.equal(r.growth.maturedKg,0);valid(s);
 assert(action(s,'planetary-metabolism-surge-stop',{theaterId:r.theaterId},api).ok);assert.equal(quote(s,'planetary-metabolism-surge',{theaterId:r.theaterId,target:'maturation',seconds:60},api).ok,false);r.physiology.strain=40;assert(action(s,'planetary-metabolism-surge',{theaterId:r.theaterId,target:'maturation',seconds:20,confirm:true},api).ok);advance(s,1);assert(r.physiology.surgeDamageKg>0);assert(action(s,'planetary-metabolism-surge-stop',{theaterId:r.theaterId},api).ok);const strain=r.physiology.strain;advance(s,1);assert(r.physiology.strain<strain);valid(s);
});
test('explicit development protection slows real work and reduces observed unfinished loss, default legacy unchanged',()=>{
 const s=fixture(),r=seed(s);const result=action(s,'planetary-metabolism-link',{fromId:r.theaterId,toId:'sa_amazon',capitalKg:1000},api);assert(result.ok,result.reason);const l=s.planetaryMetabolism.links[0],rapid=structuredClone(s),protectedState=structuredClone(s);
 assert(action(rapid,'planetary-metabolism-artery-development',{theaterId:r.theaterId,linkId:l.id,mode:'rapid'},api).ok);assert(action(protectedState,'planetary-metabolism-artery-development',{theaterId:r.theaterId,linkId:l.id,mode:'protected'},api).ok);advance(rapid,.25);advance(protectedState,.25);assert(rapid.planetaryMetabolism.links[0].construction.workKg>protectedState.planetaryMetabolism.links[0].construction.workKg);
 advance(rapid,30);advance(protectedState,30);const a=damagePlanetaryArtery(rapid,l.id,.1),b=damagePlanetaryArtery(protectedState,l.id,.1);assert(a.constructionLostKg>b.constructionLostKg);valid(rapid);valid(protectedState);assert.equal(planetaryDevelopmentPhase({readyAt:100,workKg:0,requiredWorkKg:100},0).exposureFactor,1);
});
test('rescue fuel transfers once from actual escrow and settlement/restore retain exact conservation',()=>{
 const s=fixture(),r=seed(s);const other=fixture(),receiver=seed(other,10000,'sa_amazon','orbital');s.planetaryMetabolism.nodes.sa_amazon=structuredClone(receiver);s.planetaryMetabolism.imports.push(...other.planetaryMetabolism.imports);s.planetaryMetabolism.totals.importedKg+=other.planetaryMetabolism.totals.importedKg;const q=reservePlanetaryCombatTissue(s,r.theaterId,{targetTheaterId:'sa_amazon',defenseKg:1000,fuelKg:1000},'rescue-test');assert(q.ok,q.reason);const before=at(s,'sa_amazon').fuelKg;assert(deliverPlanetaryCombatFuel(s,q.reservationId,'sa_amazon',600).ok);assert.equal(at(s,'sa_amazon').fuelKg,before+600);assert.equal(deliverPlanetaryCombatFuel(s,q.reservationId,'sa_amazon',600).ok,false);valid(s);assert(settlePlanetaryCombatTissue(s,q.reservationId).ok);valid(s);
});

test('paid artery repair surge and cargo loading surge do real targeted work, cannot duplicate commitment',()=>{
 const s=fixture(),r=seed(s);const q=action(s,'planetary-metabolism-link',{fromId:r.theaterId,toId:'sa_amazon',capitalKg:10000},api);assert(q.ok,q.reason);const normal=structuredClone(s),fuel=r.fuelKg;
 const payload={theaterId:r.theaterId,target:'repair',linkId:q.linkId,seconds:20};const offer=quote(s,'planetary-metabolism-surge',payload,api);assert(offer.ok,offer.reason);assert(action(s,'planetary-metabolism-surge',payload,api).ok);assert.equal(r.fuelKg,fuel-offer.costKg);assert.equal(action(s,'planetary-metabolism-surge',payload,api).ok,false);advance(s,.25);advance(normal,.25);assert(s.planetaryMetabolism.links[0].construction.workKg>normal.planetaryMetabolism.links[0].construction.workKg);valid(s);
 action(s,'planetary-metabolism-surge-stop',{theaterId:r.theaterId},api);advance(s,150);const l=s.planetaryMetabolism.links[0];assert(l.capitalKg>0);const sh=action(s,'planetary-metabolism-ship',{linkId:l.id,fromId:r.theaterId,kind:'reserve',amountKg:10000},api);assert(sh.ok,sh.reason);const unboosted=structuredClone(s);const u={theaterId:r.theaterId,target:'unload',linkId:l.id,seconds:20};assert(action(s,'planetary-metabolism-surge',u,api).ok);advance(s,.25);advance(unboosted,.25);assert(s.planetaryMetabolism.shipments[0].loadedKg>unboosted.planetaryMetabolism.shipments[0].loadedKg);assert.equal(s.planetaryMetabolism.shipments[0].status,'travelling');valid(s);
});
test('downscale returns only surviving material with paid fuel and waste; historic losses never shrink',()=>{
 const s=fixture(),r=seed(s);const q=action(s,'planetary-metabolism-link',{fromId:r.theaterId,toId:'sa_amazon',capitalKg:1000},api);assert(q.ok);advance(s,150);const l=s.planetaryMetabolism.links[0];damagePlanetaryArtery(s,l.id,.2);const loss=l.lostKg,reserve=r.reserveKg,capital=l.capitalKg;assert(action(s,'planetary-metabolism-artery-reclaim',{theaterId:r.theaterId,linkId:l.id,amountKg:200,confirm:true},api).ok);assert.equal(l.capitalKg,capital-200);assert.equal(l.lostKg,loss);assert.equal(r.reserveKg,reserve+120);assert.equal(l.recoveredCapitalKg,200);valid(s);
 assert.equal(quote(s,'planetary-metabolism-artery-reclaim',{theaterId:r.theaterId,linkId:l.id,amountKg:capital},api).ok,false);const raw=structuredClone(s.planetaryMetabolism);raw.nodes[r.theaterId].physiology={...physiologyState(),strain:Infinity};assert.throws(()=>restorePlanetaryMetabolism(raw,s));
});
test('earned current owner is unchanged without opting into physiology; malformed active targets reject',async()=>{
 const {readFileSync}=await import('node:fs'),{gunzipSync}=await import('node:zlib'),{createHash}=await import('node:crypto');
 const base=new URL('./fixtures/planetary-mind-v045/earned-supported-half-billion-v1',import.meta.url),bytes=gunzipSync(Buffer.from(readFileSync(new URL(base+'.json.gz.b64'),'utf8'),'base64')),manifest=JSON.parse(readFileSync(new URL(base+'-manifest.json'),'utf8'));assert.equal(createHash('sha256').update(bytes).digest('hex'),manifest.stateSha256);const s=JSON.parse(bytes);assert.deepEqual(restorePlanetaryMetabolism(structuredClone(s.planetaryMetabolism),s),s.planetaryMetabolism);
 const r=Object.values(s.planetaryMetabolism.nodes)[0];r.physiology={...physiologyState(),surgeFuelSpentKg:10,surge:{target:'repair',linkId:'invented-route',startedAt:s.elapsed,endsAt:s.elapsed+20,paidFuelKg:10}};assert.throws(()=>restorePlanetaryMetabolism(s.planetaryMetabolism,s));
});
test('UI uses native reviewed actions and numeric surge duration, not immediate policy purchases',async()=>{
 const {planetaryPhysiologyPanel}=await import('../src/planetary-physiology-ui.js');const t={id:'sa_southern',tissueKg:1000,roles:{},neighborIds:['sa_amazon','ocn_s_atlantic']},html=planetaryPhysiologyPanel({elapsed:0,theaters:[{id:'sa_amazon',name:'Amazon'}],links:[{id:'actual',fromId:'sa_southern',toId:'sa_amazon',capitalKg:100}]},t);assert.match(html,/data-invasion-form="planetary-metabolism-triage"/);assert.match(html,/type="number"[^>]*data-invasion-field="seconds"/);assert.match(html,/data-invasion-prepare="repair-actual"/);assert.match(html,/data-invasion-prepare="found-actual"/);assert.match(html,/data-invasion-prepare="link-sa_southern"/);assert.match(html,/planetary-metabolism-retreat/);assert.match(html,/60% local reserve/);assert.doesNotMatch(html,/data-action=/);
});

test('authored active feint escrow survives local triage and rejects reclaim overdraw with exact owner reload',async()=>{
 const {fixture:warFixture,seed:warSeed}=await import('./fixtures/planetary-war-v047/authored.js');
 const {planetaryWarAction,planetaryWarHarvestAccess,recordPlanetaryWarObservation,restorePlanetaryWar}=await import('../src/planetary-war.js');
 const {planetaryCombatReservation}=await import('../src/planetary-metabolism.js');
 const s=warFixture(),body=warSeed(s),id=body.theaterId,warApi={planetaryWarHarvestAccess,recordPlanetaryWarObservation,planetaryGeneticCapability:()=>({ok:true})};
 const started=planetaryWarAction(s,'planetary-assault',{sourceTheaterId:id,targetTheaterId:id,operationMode:'physical-feint',assaultKg:10000,defenseKg:20000,infiltrationKg:0,fuelKg:100000,areaKm2:.1,serviceSeconds:60},warApi);
 assert(started.ok,started.reason);
 const operation=s.planetaryWar.assaults.find(o=>o.id===started.operationId),escrow=planetaryCombatReservation(s,operation.reservationId),reserved=structuredClone(escrow);
 assert.equal(escrow.status,'reserved');
 assert.equal(quote(s,'planetary-metabolism-reclaim',{theaterId:id,role:'defense',amountKg:body.roles.defense+1,confirm:true},warApi).ok,false);
 assert(action(s,'planetary-metabolism-triage',{theaterId:id,policy:'coordination'},warApi).ok);
 // Authored local supply failure transfers fuel to reserve, rather than deleting mass.
 body.reserveKg+=body.fuelKg;body.fuelKg=0;
 const localTissue=()=>Object.values(body.roles).reduce((sum,kg)=>sum+kg,0),before=localTissue();
 s.elapsed+=.25;tick(s,{},.25,warApi);
 assert(localTissue()<before);assert.deepEqual(escrow,reserved);assert(proof(s,warApi).conserved);
 // Exact active owner reload, deliberately not a whole-game/campaign restoration claim.
 assert.deepEqual(restorePlanetaryMetabolism(structuredClone(s.planetaryMetabolism),s),s.planetaryMetabolism);
 assert.deepEqual(restorePlanetaryWar(structuredClone(s.planetaryWar),s),s.planetaryWar);
});
