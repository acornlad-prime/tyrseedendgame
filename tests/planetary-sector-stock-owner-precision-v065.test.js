import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createGame,restoreGame} from '../src/engine.js';
import {ensurePlanetaryTheaters,withdrawPlanetaryTheaterMaterial} from '../src/planetary-theaters.js';
import {createPlanetaryWar} from '../src/planetary-war.js';
import {restorePlanetarySectors} from '../src/planetary-sectors.js';
import {planetaryMetabolismProof} from '../src/planetary-metabolism.js';
import {planetarySourceArithmeticValid} from '../src/planetary-source-arithmetic.js';
const id='oc_australia';
// Authored native module scenario, not a reconstructed campaign/export.
function depleted(){const s=createGame('hollow',{initializeLife:false,initializeMicrobial:false});s.campaign.act=4;s.discoveries.push('planetary_metabolism');assert(ensurePlanetaryTheaters(s).ok);s.planetaryWar=createPlanetaryWar(s);const t=s.planetaryTheaters.theaters[id],initial=t.stockKg;for(let i=0;i<1001&&t.stockKg>1;i++){const amount=Math.min(initial/1000,t.stockKg-1),r=withdrawPlanetaryTheaterMaterial(s,id,amount,{kind:'scorch',sourceId:'authored-stock-owner-precision'});assert(r.ok);assert.equal(r.amountKg,amount);}assert.equal(t.stockKg,1);return s;}
const stock=s=>s.planetaryWar.sectors[id].sectors.reduce((a,x)=>a+x.stockKg,0);
const bound=s=>{const t=s.planetaryTheaters.theaters[id];return Math.max(1e-6,Math.max(stock(s),t.stockKg,t.initialStockKg,t.withdrawnKg)*1e-10);};
test('native repeated withdrawals reconcile ordinary sector and compensated owner stock without changing either',()=>{const s=depleted(),t=s.planetaryTheaters.theaters[id],before=structuredClone(s);assert.equal(stock(s),.9629783630371094);assert(Math.abs(stock(s)-t.stockKg)>1e-6);assert(planetarySourceArithmeticValid(t));assert.equal(t.stockKg+t.withdrawnKg,t.initialStockKg);assert.deepEqual(restorePlanetarySectors(s.planetaryWar.sectors,s),s.planetaryWar.sectors);assert.deepEqual(s,before);});
test('stock owner proof rejects just-beyond-bound and material disagreement; other owner proofs stay strict',()=>{const base=depleted();for(const delta of [bound(base)*1.000001,1e6]){const s=structuredClone(base);s.planetaryTheaters.theaters[id].stockKg=stock(s)+delta;assert.throws(()=>restorePlanetarySectors(s.planetaryWar.sectors,s),/stockKg does not match its theater owner/);}for(const key of ['population','controlledAreaKm2','consumedAreaKm2','convertedAreaKm2']){const s=structuredClone(base);s.planetaryTheaters.theaters[id][key]+=1;assert.throws(()=>restorePlanetarySectors(s.planetaryWar.sectors,s),new RegExp(`Sector ${key} does not match its theater owner`));}});
for(const [label,env,hash]of [['1492:36','SECTOR_OWNER_1492','00a8a8421612311d0321fda3e03a2edc49da36321c86b0ddafc496482f11aff6'],['1504:10','SECTOR_OWNER_1504','5ff75a95e0e7a25ebea206851848801d2f029c2b90d94a677c71aa90c211358f']])test(`exact earned ${label} whole-state restore, JSON roundtrip and metabolism conservation`,{skip:!process.env[env]},()=>{const bytes=readFileSync(process.env[env]);assert.equal(createHash('sha256').update(bytes).digest('hex'),hash);const raw=JSON.parse(bytes),before=structuredClone(raw),s=restoreGame(raw);assert.deepEqual(s,raw);assert.deepEqual(raw,before);assert.equal(planetaryMetabolismProof(s).conserved,true);assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))),s);});
