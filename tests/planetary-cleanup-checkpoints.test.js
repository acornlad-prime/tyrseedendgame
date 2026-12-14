import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {restoreGame} from '../src/engine.js';
import {planetaryMetabolismQuote as quote,planetaryMetabolismAction as act,planetaryMetabolismTick as tick,planetaryMetabolismProof} from '../src/planetary-metabolism.js';
import {planetaryWarHarvestAccess} from '../src/planetary-war.js';
import {planetaryRegionalCleanupPlan} from '../src/planetary-harvest-command.js';
import {planetaryInvasionView} from '../src/planetary-invasion.js';
import {planetaryRegionalCleanupPanel} from '../src/planetary-cleanup-ui.js';
const china='as_china',api={planetaryWarHarvestAccess};
const terminalHash='bf66a6b4c57c03a1d80fd28d1054e864e3d813127e357cf625ad65708976bf50',namedHash='095c90b11b28bb51091a09881e7585dc4d33eaf0ef352b255123e3a37d13fbd3';
// These immutable, already committed browser exports are inputs only. Each
// test forks its own in-memory state. This is not a resumed live campaign.
function earned(hash){const bytes=fs.readFileSync(new URL(`../artifacts/browser-checkpoints/sha256/${hash}/save.json`,import.meta.url));assert.equal(createHash('sha256').update(bytes).digest('hex'),hash);const raw=JSON.parse(bytes),s=restoreGame(structuredClone(raw));assert.deepEqual(s,raw);return s;}
function valid(s){assert(planetaryMetabolismProof(s,api).conserved);assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))),s);}
function advance(s){s.elapsed+=.25;tick(s,{},.25,api);}

test('earned finite source pays the real smaller setup, consumes exact stock and roundtrips without assistance',()=>{
 const s=earned(terminalHash),b=s.planetaryMetabolism.nodes[china],t=s.planetaryTheaters.theaters[china],stock=t.stockKg,p={theaterId:china,maxSourceKg:stock,commitment:'resupply',confirm:true},q=quote(s,'planetary-metabolism-harvest',p,api),tiny=quote(s,'planetary-metabolism-harvest',{...p,maxSourceKg:1},api);
 assert(q.ok,q.reason);assert(q.costKg>=.1&&q.costKg<1);assert.equal(tiny.costKg,q.costKg);assert(q.deployment.fullBodyFuelKg>q.costKg);assert.equal(q.deployment.sourceBasisKg,stock);
 const fuel=b.fuelKg,reserve=b.reserveKg;assert(act(s,'planetary-metabolism-harvest',p,api).ok);assert(Math.abs(fuel-b.fuelKg-q.costKg)<.001);assert.equal(b.reserveKg,reserve);assert.equal(t.stockKg,stock);assert.equal(b.standingHarvest.processedKg,0);advance(s);assert.equal(t.stockKg,0);assert.equal(b.standingHarvest.processedKg,stock);assert.equal(b.standingHarvest.enabled,false);valid(s);
});

test('splitting earned residue pays a second floor, cannot duplicate stock, and preserves both receipts',()=>{
 const s=earned(terminalHash),b=s.planetaryMetabolism.nodes[china],t=s.planetaryTheaters.theaters[china],original=t.stockKg,p={theaterId:china,commitment:'resupply',confirm:true};
 assert(act(s,'planetary-metabolism-harvest',{...p,maxSourceKg:1},api).ok);const first=b.standingHarvest.setupFuelKg;advance(s);assert.equal(b.standingHarvest.processedKg,1);assert.equal(t.stockKg,original-1);
 const q=quote(s,'planetary-metabolism-harvest',{...p,maxSourceKg:t.stockKg},api);assert(q.ok,q.reason);assert.equal(q.costKg,.1);assert(first+q.costKg>first);assert(act(s,'planetary-metabolism-harvest',{...p,maxSourceKg:t.stockKg},api).ok);advance(s);assert.equal(t.stockKg,0);assert.equal(b.standingHarvest.processedKg,original-1);assert.equal(quote(s,'planetary-metabolism-harvest',{...p,maxSourceKg:1},api).ok,false);valid(s);
});

test('earned named source keeps its garrison requirement, local budget, whole-source fee and protected decisions',()=>{
 const s=earned(namedHash),id='as_west',siteId='saltfront',p={theaterId:id,siteId,maxSourceKg:50000,commitment:'resupply',confirm:true},b=s.planetaryMetabolism.nodes[id],before=structuredClone(s),q=quote(s,'planetary-metabolism-harvest',p,api);
 assert(q.ok,q.reason);assert(q.costKg<q.deployment.fullBodyFuelKg);assert.equal(quote(s,'planetary-metabolism-harvest',{...p,maxSourceKg:1},api).costKg,q.costKg);
 const plan=planetaryRegionalCleanupPlan(s,id,api);assert(plan.sources.some(t=>t.id===siteId));assert.deepEqual(s,before);
 const fuel=b.fuelKg;assert(act(s,'planetary-metabolism-harvest',p,api).ok);assert(Math.abs(fuel-b.fuelKg-q.costKg)<.001);valid(s);
 const noFuel=earned(namedHash);noFuel.planetaryMetabolism.nodes[id].fuelKg=0;assert.equal(quote(noFuel,'planetary-metabolism-harvest',p,api).ok,false);
 const noControl=earned(namedHash);noControl.sites.find(t=>t.id===siteId).owned=false;noControl.planetaryTheaters.namedSites[siteId].controlled=false;assert.equal(quote(noControl,'planetary-metabolism-harvest',p,api).ok,false);
});

test('current selected-region plan appears before global defeat but standing execution stays gated',()=>{
 const s=earned(namedHash),before=structuredClone(s),v=planetaryInvasionView(s,api,{displayRequest:{version:1,workspace:'invasion',theaterId:'as_west'}});
 assert(v.cleanupPlan);assert.equal(v.cleanupPlan.theaterId,'as_west');assert.match(v.cleanupPlan.startReason,/organized planetary resistance/);const html=planetaryRegionalCleanupPanel(v.cleanupPlan,v.harvestOrder);assert.match(html,/Inspect next local review/);assert.match(html,/Review staged cleanup/);assert.match(html,/disabled/);assert.deepEqual(s,before);
});
