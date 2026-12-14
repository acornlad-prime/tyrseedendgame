import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {restoreGame,getView,step} from '../src/engine.js';
import {PLANETARY_METABOLISM as M} from '../src/planetary-metabolism-content.js';
import {PLANETARY_SUBSTRATE as G} from '../src/planetary-substrate-content.js';
import {planetaryLocalFuelMaintenance as bill} from '../src/planetary-local-fuel-maintenance.js';
import {planetaryMetabolismUpkeep,planetaryMetabolismStatus,consumePlanetaryLocalFuel,planetaryMetabolismTick} from '../src/planetary-metabolism.js';
import {planetaryHarvestMaintenance,planetaryHarvestOrderTick} from '../src/planetary-harvest-command.js';
import {planetaryNeuralSupportTick,PLANETARY_NEURAL_SUPPORT as N} from '../src/planetary-neural-support.js';
import {planetaryNeuralHarvestTick} from '../src/planetary-neural-harvest.js';
import {planetarySubstrateTick} from '../src/planetary-substrate.js';
import {planetaryInvasionPanel} from '../src/planetary-invasion-ui.js';
const fixturePath=new URL('./fixtures/planetary-mind-v045/earned-world-harvest-canonical-upkeep-boundary-v1.json.gz.b64',import.meta.url);
const bytes=gunzipSync(Buffer.from(fs.readFileSync(fixturePath,'utf8').trim(),'base64')),raw=JSON.parse(bytes);
const close=(a,b)=>assert(Math.abs(a-b)<=Math.max(1e-6,Math.abs(b)*1e-12),`${a} != ${b}`);
const sum=xs=>xs.reduce((a,b)=>a+b,0),A='ocn_n_atlantic',B='eu_central';
function earned(){return restoreGame(structuredClone(raw));}

test('canonical full holder matches all 28 earned current totals and is a mutation-free exact restore',()=>{
 assert.equal(createHash('sha256').update(bytes).digest('hex'),'b28a8d8a250ff87c141a4b71092a7682a7fb7e9598ae605a524bcd9798ccbfcb');
 const s=earned(),before=JSON.stringify(s),view=getView(s).planetaryInvasion;
 assert.equal(Object.keys(s.planetaryMetabolism.nodes).length,28);
 for(const [id,r]of Object.entries(s.planetaryMetabolism.nodes)){
  const h=s.planetaryNeuralSupport?.holders?.[id],n=s.planetaryNeuralHarvest?.nodes?.[id],g=s.planetarySubstrate?.nodes?.[id],field=planetaryMetabolismUpkeep(s,id);
  const expected=field+sum(s.planetaryMetabolism.links.filter(l=>l.enabled&&l.fromId===id).map(l=>l.capitalKg*M.linkUpkeepFuelPerKgSecond))+sum([...(g?.plants||[]),...(g?.projects||[]).filter(p=>p.status==='working')].map(p=>p.organicKg))*G.upkeepPerOrganicKgSecond+((h?.supportKg||0)+(h?.grownKg||0)+sum((h?.broods||[]).map(b=>b.kg)))*N.upkeepPerKgSecond+((n?.matureKg||0)+sum((n?.broods||[]).map(b=>b.kg)))*M.upkeepFuelKgPerTissueKgSecond*2;
  assert.equal(bill(s,id).fullHolderFuelKgPerSecond,expected,id);
  assert.equal(view.theaters.find(t=>t.id===id).upkeepFuelKgPerSecond,field);
  assert.equal(view.theaters.find(t=>t.id===id).localFuelMaintenance.fullHolderFuelKgPerSecond,expected);
 }
 assert.equal(bill(s,'missing').fullHolderFuelKgPerSecond,0);assert.equal(JSON.stringify(s),before);assert.deepEqual(restoreGame(JSON.parse(before)),s);
});

test('rest, moved retained minds, paused plants and disabled arteries follow actual owners without escrow duplication',()=>{
 const s=earned();s.planetaryNeuralSupport.holders[A].mode='rest';
 s.planetaryNeuralHarvest.nodes[A]={theaterId:A,matureKg:900,broods:[{kg:45}]};
 s.planetaryNeuralSupport.holders[B]={id:B,supportKg:20000,grownKg:30000,broods:[{kg:1000}],retained:[{sourceNodeId:A,kg:450}],mode:'full'};
 s.planetaryNeuralSupport.holders['mobile:test']={id:'mobile:test',supportKg:30000,grownKg:0,broods:[],retained:[{sourceNodeId:A,kg:90}],mode:'full'};
 s.planetarySubstrate.nodes[A]={paused:true,plants:[{organicKg:100}],projects:[{status:'working',organicKg:50},{status:'completed',organicKg:100}],fixedScaffolds:[{organicKg:1e16}]};
 s.planetaryMetabolism.links=[{id:'paid',enabled:true,fromId:A,toId:B,capitalKg:1000},{id:'off',enabled:false,fromId:A,toId:B,capitalKg:1e15},{id:'orphan',enabled:true,fromId:'absent',toId:B,capitalKg:2000}];
 const a=bill(s,A),b=bill(s,B),h=s.planetaryNeuralSupport.holders[A];
 close(a.neuralSupportFuelKgPerSecond,(h.supportKg+h.grownKg+sum(h.broods.map(b=>b.kg)))*N.upkeepPerKgSecond*.1);
 close(a.retainedMeldFuelKgPerSecond,(900-450-90+45)*M.upkeepFuelKgPerTissueKgSecond*2);
 close(b.transferredRetainedFuelKgPerSecond,450*N.upkeepPerKgSecond);
 close(a.substrateFuelKgPerSecond,150*G.upkeepPerOrganicKgSecond);
 close(a.arteryFuelKgPerSecond+b.arteryFuelKgPerSecond,3000*M.linkUpkeepFuelPerKgSecond);
 close(b.conditionalArteryFallbackFuelKgPerSecond,1000*M.linkUpkeepFuelPerKgSecond);
 assert.equal(bill(s,'mobile:test').fullHolderFuelKgPerSecond,0);
 const before=b.fullHolderFuelKgPerSecond;
 s.planetaryAwakening={pools:{[B]:{fuelKg:1e18,reserveKg:1e18}},stages:[{components:[{theaterId:B,livingKg:1e18}]}]};
 s.planetaryMetabolism.reservations.push({defenseKg:1e18,fuelKg:1e18});s.planetaryMetabolism.shipments.push({roles:{defense:1e18},carriedFuelKg:1e18});
 assert.equal(bill(s,B).fullHolderFuelKgPerSecond,before);
});

test('low-field high-brain standing maintenance buys only real reserve despite no remaining local source',()=>{
 // Authored low-fuel branch of the immutable earned input, not earned pacing.
 const s=earned(),r=s.planetaryMetabolism.nodes[A],field=planetaryMetabolismUpkeep(s,A);r.fuelKg=field*200;
 const status=planetaryMetabolismStatus(s).nodes.find(r=>r.theaterId===A),quote=planetaryHarvestMaintenance(s,A,status),reserve=r.reserveKg,fuel=r.fuelKg,pools=structuredClone(s.planetaryAwakening.pools),identities=structuredClone(s.lifeAccount),held=structuredClone(s.planetaryNeuralSupport.holders[A]);
 assert(fuel>field*180+1);assert(fuel<quote.triggerFuelKg);assert(quote.fullHolderFuelKgPerSecond>field*8);assert(s.planetaryTheaters.theaters[A].stockKg<1);
 s.elapsed=s.planetaryInvasion.harvestOrder.nextReviewAt;planetaryHarvestOrderTick(s,.25);
 const paid=Math.min(reserve,quote.desiredFuelKg-fuel);close(r.reserveKg,reserve-paid);close(r.fuelKg,fuel+paid);close(r.reserveKg+r.fuelKg,reserve+fuel);
 assert.equal(s.planetaryInvasion.harvestOrder.enabled,true);assert.deepEqual(s.planetaryAwakening.pools,pools);assert.deepEqual(s.lifeAccount,identities);assert.deepEqual(s.planetaryNeuralSupport.holders[A],held);
 assert(s.planetaryInvasion.harvestOrder.lastReceipts.some(x=>x.theaterId===A&&x.action==='planetary-metabolism-refuel'));
});

test('an affordable standing top-up reaches the same displayed target with an exact one-for-one conversion',()=>{
 const s=earned(),id='sa_andes',r=s.planetaryMetabolism.nodes[id];r.fuelKg=planetaryMetabolismUpkeep(s,id)*200;
 const q=planetaryHarvestMaintenance(s,id,planetaryMetabolismStatus(s).nodes.find(r=>r.theaterId===id)),reserve=r.reserveKg,fuel=r.fuelKg;
 assert(q.desiredFuelKg-fuel<reserve);s.elapsed=s.planetaryInvasion.harvestOrder.nextReviewAt;planetaryHarvestOrderTick(s,.25);
 close(r.fuelKg,q.desiredFuelKg);close(r.reserveKg,reserve-(q.desiredFuelKg-fuel));
 const view=getView(s).planetaryInvasion,t=view.theaters.find(t=>t.id===id);close(t.localFuelMaintenance.desiredFuelKg,q.desiredFuelKg);
 const html=planetaryInvasionPanel(view,{selectedId:id});assert.match(html,/Field anatomy maintenance:/);assert.match(html,/Full local fuel-holder maintenance:/);assert.match(html,/before work/);assert.match(html,/converting actual local reserve/);assert.match(html,/Dedicated Earth-organ escrow/);
});

test('an empty local reserve is a blocker, never free shared-holder fuel',()=>{
 const s=earned(),r=s.planetaryMetabolism.nodes[A];r.fuelKg=0;r.reserveKg=0;s.elapsed=s.planetaryInvasion.harvestOrder.nextReviewAt;const held=structuredClone(s.planetaryNeuralSupport.holders[A]);
 planetaryHarvestOrderTick(s,.25);assert.equal(r.fuelKg,0);assert.equal(r.reserveKg,0);assert.deepEqual(s.planetaryNeuralSupport.holders[A],held);assert(s.planetaryInvasion.harvestOrder.lastReasons.some(x=>x.theaterId===A&&/cannot create material/.test(x.reason)));
});

test('the actual owner sequence pays the full bill before review and preserves the supported holder across ten seconds',()=>{
 // Isolate maintenance on a current earned holder, with authored competing-work
 // removal. Real field, artery, neural and substrate debit functions are used.
 const s=earned();s.planetaryMetabolism.links=s.planetaryMetabolism.links.filter(l=>l.fromId===A);s.planetaryMetabolism.shipments=[];s.planetaryMetabolism.reservations=[];
 for(const r of Object.values(s.planetaryMetabolism.nodes)){r.standingHarvest=null;r.processingOrder=null;r.samplingOrder=null;r.reclaimOrder=null;r.broods=[];}
 for(const h of Object.values(s.planetaryNeuralSupport.holders))h.broods=[];
 for(const h of Object.values(s.planetaryNeuralHarvest.nodes))h.broods=[];
 for(const g of Object.values(s.planetarySubstrate.nodes)){g.paused=true;g.projects=[];g.orders=[];}
 const r=s.planetaryMetabolism.nodes[A],rate=bill(s,A).fullHolderFuelKgPerSecond,held=structuredClone(s.planetaryNeuralSupport.holders[A]);r.fuelKg=rate*179;
 s.elapsed=s.planetaryInvasion.harvestOrder.nextReviewAt;planetaryHarvestOrderTick(s,.25);const initial=r.fuelKg;
 const api={consumePlanetaryLocalFuel,takePlanetaryConstructionCapacity:()=>({amountKg:0}),planetaryWarHarvestAccess:()=>({ok:true,securedAreaKm2:1})};
 for(let i=0;i<40;i++){s.elapsed+=.25;planetaryMetabolismTick(s,{},.25,api);planetaryNeuralSupportTick(s,.25,api);planetaryNeuralHarvestTick(s,{},.25,api);planetarySubstrateTick(s,.25,api);}
 close(initial-r.fuelKg,rate*10);assert.equal(r.operatingFactor,1);assert.equal(s.planetaryNeuralSupport.holders[A].operatingFactor,1);assert.equal(s.planetaryNeuralSupport.holders[A].supportKg,held.supportKg);assert.equal(s.planetaryNeuralSupport.holders[A].grownKg,held.grownKg);
});

test('one genuine engine review remains exactly restorable with no schema or escrow change',()=>{
 const s=earned(),at=s.elapsed;step(s,.25/s.speed);assert.equal(s.elapsed,at+.25);assert(s.planetaryInvasion.harvestOrder.lastReviewAt>=at);assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))),s);
});
