import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture,theaterId as id,footholdPayload as p} from './fixtures/planetary-foothold-v068/authored.js';
import {planetaryFootholdIntentQuote as quote,planetaryFootholdIntentAction as act,planetaryFootholdIntentTick as tick,restorePlanetaryFootholdIntent as restore} from '../src/planetary-foothold-intent.js';
import {planetaryWarHarvestAccess,planetaryWarDefeatProof} from '../src/planetary-war.js';
import {planetaryMetabolismTick,planetaryMetabolismProof} from '../src/planetary-metabolism.js';
import {planetaryHarvestOrderQuote,planetaryHarvestOrderAction,planetaryHarvestOrderTick,planetaryRegionalCleanupAccess} from '../src/planetary-harvest-command.js';
import {planetaryFootholdPanel} from '../src/planetary-foothold-ui.js';
const api={planetaryWarHarvestAccess},start='planetary-foothold-start',stop='planetary-foothold-stop';
const m=s=>s.planetaryInvasion.footholdIntent,b=s=>s.planetaryMetabolism.nodes[id];
function advance(s,count){for(let i=0;i<count;i++){s.elapsed+=.25;tick(s,.25,api);planetaryMetabolismTick(s,{},.25,api);}}
test('authored distant resistance does not bar secured supplied regional commitments; world stays barred',()=>{
 const s=fixture();assert.equal(planetaryWarDefeatProof(s).organizedPlanetaryResistanceBroken,false);assert(planetaryRegionalCleanupAccess(s,id,api).ok);assert.equal(planetaryHarvestOrderQuote(s,'planetary-invasion-harvest-start',{},api).ok,false);
 assert(planetaryHarvestOrderAction(s,'planetary-invasion-cleanup-start',{theaterId:id,sourceKeys:[`theater:${id}`],confirm:true},api).ok);planetaryHarvestOrderTick(s,.25,api);assert(b(s).standingHarvest?.enabled);assert(b(s).standingHarvest.setupFuelKg>0);
});
test('quote and inactive tick are inert; repeated start pays nothing; native feed is finite, paid and conserved',()=>{
 const s=fixture(),before=JSON.stringify(s);assert(quote(s,start,p,api).ok);tick(s,1,api);assert.equal(JSON.stringify(s),before);assert(act(s,start,p,api).ok);assert.equal(act(s,start,p,api).ok,false);assert.equal(b(s).standingHarvest,null);const fuel=b(s).fuelKg;
 tick(s,.25,api);assert.equal(b(s).standingHarvest.processedKg,0);assert(b(s).fuelKg<fuel);assert.equal(m(s).receipts.length,1);advance(s,12);assert.equal(b(s).standingHarvest.processedKg,1000);assert.equal(m(s).stage,'complete');assert(planetaryMetabolismProof(s,api).conserved);assert.deepEqual(restore(m(s),s),m(s));
});
test('reserve/cost/unknown/protected boundaries cannot commit',()=>{
 for(const change of [{spendCapKg:.01},{reserveFloorKg:1e20},{sourceKey:'named:not-discovered'},{maxSourceKg:Infinity}]){const s=fixture(),before=JSON.stringify(s);assert.equal(act(s,start,{...p,...change},api).ok,false);assert.equal(JSON.stringify(s),before);}
 const s=fixture();s.planetaryTheaters.theaters[id].captured=1;assert.equal(quote(s,start,p,api).ok,false);
});
test('new discoveries and supply loss stop owned feed; stop persists across restore and never retries',()=>{
 for(const mutate of [s=>{s.sites.find(x=>x.id==='coast').discovered=false;},s=>{b(s).fuelKg=0;},s=>{b(s).reserveKg=0;}]){const s=fixture();assert(act(s,start,p,api).ok);tick(s,.25,api);mutate(s);tick(s,.25,api);assert.equal(m(s).enabled,false);assert.equal(b(s).standingHarvest.enabled,false);s.planetaryInvasion.footholdIntent=restore(m(s),s);const before=JSON.stringify(s);tick(s,1,api);assert.equal(JSON.stringify(s),before);}
 const s=fixture();assert(act(s,start,p,api).ok);tick(s,.25,api);assert(act(s,stop,{},api).ok);assert(act(s,stop,{},api).ok);assert.equal(m(s).enabled,false);
});
test('changing the native quote bill beyond cap stops before the next commitment',()=>{
 const s=fixture();assert(act(s,start,p,api).ok);for(const role of Object.keys(b(s).roles))b(s).roles[role]*=100;b(s).reserveKg=1e9;tick(s,.25,api);assert.equal(m(s).enabled,false);assert.equal(m(s).receipts.length,0);assert.equal(b(s).standingHarvest,null);assert.match(m(s).reason,/cap|fuel/i);
});
test('local armed pressure blocks regional and foothold commits',()=>{
 const s=fixture();s.planetaryWar.formations.push({id:'authored-local-enemy',theaterId:id,sectorId:s.planetaryWar.sectors[id]?.frontSectorId,status:'active',equipmentUnits:100,personnel:100,supplyUnits:100,fuelUnits:100});assert.equal(planetaryRegionalCleanupAccess(s,id,api).ok,false);assert.equal(quote(s,start,p,api).ok,false);
});
test('optional paired neural stages use paid native immature broods, never current capacity',()=>{
 const s=fixture();assert(act(s,start,{...p,neuralEquivalents:1,spendCapKg:100000},api).ok);for(let i=0;i<3;i++)tick(s,.25,api);assert.equal(m(s).receipts.length,3);const h=s.planetaryNeuralSupport.holders[id];assert.equal(h.supportKg,0);assert.equal(h.grownKg,0);assert.equal(h.broods.length,2);assert.equal(h.broods.reduce((v,x)=>v+x.kg,0),50000);assert(planetaryMetabolismProof(s,api).conserved);assert.deepEqual(restore(m(s),s),m(s));assert(act(s,stop,{},api).ok);assert.equal(h.broods.length,2);
});
test('invalid restored budgets and receipts rejected; panel states bounded arrived-body scope',()=>{
 const s=fixture();act(s,start,p,api);const raw=structuredClone(m(s));raw.committedKg=1;assert.throws(()=>restore(raw,s));assert.match(planetaryFootholdPanel({theaterId:id,sources:[{key:`theater:${id}`,name:'Ground',availableStockKg:10}]},null),/body already here/);
});
test('refit preview uses sequential native costs without changing the real body',()=>{
 const s=fixture(),total=Object.values(b(s).roles).reduce((a,b)=>a+b,0);for(const k in b(s).roles)b(s).roles[k]=k==='assault'?total:0;const before=JSON.stringify(s),q=quote(s,start,{...p,profile:'feeding',spendCapKg:100000},api);assert(q.ok,q.reason);assert.equal(JSON.stringify(s),before);assert(act(s,start,{...p,profile:'feeding',spendCapKg:100000},api).ok);tick(s,.25,api);assert.equal(m(s).stage,'feed');assert.equal(b(s).profile,'feeding');tick(s,.25,api);assert(b(s).standingHarvest.enabled);assert.equal(m(s).committedKg,q.quotedCommitmentKg);
});
test('already paid neural pair is counted; holding feed cancels further purchases; lost broods are not maturity',()=>{
 const s=fixture();assert(act(s,start,{...p,neuralEquivalents:1,spendCapKg:100000},api).ok);tick(s,.25,api);b(s).standingHarvest.enabled=false;tick(s,.25,api);assert.equal(m(s).enabled,false);assert.equal(m(s).receipts.length,1);
 const t=fixture();assert(act(t,start,{...p,neuralEquivalents:1,spendCapKg:100000},api).ok);for(let i=0;i<3;i++)tick(t,.25,api);assert(act(t,stop,{},api).ok);const q=quote(t,start,{...p,neuralEquivalents:1,spendCapKg:100000},api);assert(q.ok,q.reason);assert.equal(q.plan.supportKg,0);assert.equal(q.plan.cortexKg,0);
 const u=fixture();assert(act(u,start,{...p,neuralEquivalents:1,spendCapKg:100000},api).ok);for(let i=0;i<3;i++)tick(u,.25,api);u.planetaryNeuralSupport.holders[id].broods=[];advance(u,12);assert.equal(m(u).stage,'stopped');assert.match(m(u).reason,/did not survive/);
});
test('new local resistance stops owned feeding before more work or neural purchases',()=>{
 const s=fixture();assert(act(s,start,{...p,neuralEquivalents:1,spendCapKg:100000},api).ok);tick(s,.25,api);s.planetaryWar.formations.push({id:'authored-arriving-enemy',theaterId:id,status:'active',equipmentUnits:100,personnel:100,supplyUnits:100,fuelUnits:100});tick(s,.25,api);assert.equal(m(s).enabled,false);assert.equal(b(s).standingHarvest.enabled,false);assert.equal(m(s).receipts.length,1);assert.match(m(s).reason,/resistance/);
});
test('engine quote, command, pre-metabolism stop and invasion restore share the intent owner',async()=>{
 const {act:command,quotePlanetaryInvasion,step}=await import('../src/engine.js');const {restorePlanetaryInvasion}=await import('../src/planetary-invasion.js');const s=fixture();s.planetaryInvasion=null;assert(command(s,'planetary-invasion-begin').ok);assert(quotePlanetaryInvasion(s,start,p).ok);assert(command(s,start,p).ok);assert.deepEqual(restorePlanetaryInvasion(structuredClone(s.planetaryInvasion),s),s.planetaryInvasion);step(s,.25);assert.equal(m(s).enabled,false);assert.equal(m(s).committedKg,0);assert.deepEqual(restorePlanetaryInvasion(structuredClone(s.planetaryInvasion),s),s.planetaryInvasion);assert(command(s,stop).ok);
});
test('exact earned browser checkpoint supports full-save staged and cancelled foothold roundtrip without advancing time',async()=>{
 const fs=await import('node:fs'),{createHash}=await import('node:crypto');const {restoreGame,act:command,quotePlanetaryInvasion}=await import('../src/engine.js');
 const hash='095c90b11b28bb51091a09881e7585dc4d33eaf0ef352b255123e3a37d13fbd3',bytes=fs.readFileSync(new URL(`../artifacts/browser-checkpoints/sha256/${hash}/save.json`,import.meta.url));assert.equal(createHash('sha256').update(bytes).digest('hex'),hash);
 const s=restoreGame(JSON.parse(bytes)),elapsed=s.elapsed;
 // Disposable diagnostic intervention: hold the existing native feeding order.
 // No simulation, resource assistance, invented territory or population change.
 assert(command(s,'planetary-metabolism-hold',{theaterId:'oc_australia'}).ok);
 const p={theaterId:'oc_australia',sourceKey:'named:desert',maxSourceKg:1000,spendCapKg:1e12,confirm:true};const q=quotePlanetaryInvasion(s,start,p);assert(q.ok,q.reason);assert(command(s,start,p).ok);
 const r=restoreGame(structuredClone(s));assert.deepEqual(r.planetaryInvasion.footholdIntent,s.planetaryInvasion.footholdIntent);assert.equal(r.elapsed,elapsed);assert(command(r,stop).ok);const stopped=restoreGame(structuredClone(r));assert.deepEqual(stopped.planetaryInvasion.footholdIntent,r.planetaryInvasion.footholdIntent);assert.equal(stopped.elapsed,elapsed);assert.equal(stopped.planetaryInvasion.footholdIntent.enabled,false);
});

test('default UI profile normalizes and the active stop button uses the app action route',()=>{
 const s=fixture(),q=quote(s,start,{...p,profile:''},api);assert(q.ok,q.reason);assert.equal(q.plan.profile,null);assert(act(s,start,{...p,profile:''},api).ok);assert.deepEqual(restore(m(s),s),m(s));const html=planetaryFootholdPanel({theaterId:id},m(s));assert.match(html,/data-action="planetary-foothold-stop"/);assert.match(html,/data-life-payload="\{\}"/);assert.doesNotMatch(html,/data-invasion-action/);
});

for(const [label,inject,owner] of [
 ['engagement terms',s=>{s.planetaryEngagement={operations:[{id:'diagnostic-terms',status:'terms'}]};},s=>s.planetaryEngagement],
 ['engagement counteroffer',s=>{s.planetaryEngagement={operations:[{id:'diagnostic-counteroffer',status:'counteroffer'}]};},s=>s.planetaryEngagement],
 ['engagement review',s=>{s.planetaryEngagement={operations:[{id:'diagnostic-review',status:'review'}]};},s=>s.planetaryEngagement],
 ['living Earth story',s=>{s.livingEarthStory={pending:{id:'diagnostic-living-earth'}};},s=>s.livingEarthStory],
 ['Earth pressure story',s=>{s.earthPressureStory={pending:{id:'diagnostic-earth-pressure'}};},s=>s.earthPressureStory],
])test(`pending ${label} refuses start and stops feeding before the next purchase without resolving the moment`,()=>{
 const fresh=fixture();inject(fresh);const untouched=JSON.stringify(fresh),q=quote(fresh,start,p,api);assert.equal(q.ok,false);assert.match(q.reason,/current moment/);assert.equal(JSON.stringify(fresh),untouched);
 const s=fixture();assert(act(s,start,{...p,neuralEquivalents:1,spendCapKg:100000},api).ok);tick(s,.25,api);assert.equal(m(s).stage,'support');assert(b(s).standingHarvest.enabled);inject(s);const pendingOwner=structuredClone(owner(s)),reserve=b(s).reserveKg,fuel=b(s).fuelKg;
 tick(s,.25,api);assert.equal(m(s).enabled,false);assert.equal(m(s).stage,'stopped');assert.match(m(s).reason,/current moment/);assert.equal(b(s).standingHarvest.enabled,false);assert.equal(m(s).receipts.length,1);assert.equal(b(s).reserveKg,reserve);assert.equal(b(s).fuelKg,fuel);assert.deepEqual(owner(s),pendingOwner);assert.equal(s.planetaryNeuralSupport?.holders?.[id],undefined);
 const stopped=JSON.stringify(s);tick(s,.25,api);assert.equal(JSON.stringify(s),stopped);assert(act(s,stop,{},api).ok);assert.deepEqual(owner(s),pendingOwner);
});
