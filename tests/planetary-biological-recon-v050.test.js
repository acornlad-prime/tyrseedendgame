import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {gunzipSync} from 'node:zlib';
import {restoreGame} from '../src/engine.js';
import {planetaryMetabolismOperationalArteries,planetaryMetabolismAction,planetaryMetabolismTick,planetaryMetabolismProof} from '../src/planetary-metabolism.js';
import {planetaryWarRoute,planetaryWarArteryAccess} from '../src/planetary-war.js';
import {planetaryKnowledgeAction,planetaryKnowledgeTick,planetaryReturnedFinding,validatePlanetaryKnowledge} from '../src/planetary-knowledge.js';
const api={planetaryWarRoute,planetaryWarArteryAccess,planetaryMetabolismOperationalArteries:s=>planetaryMetabolismOperationalArteries(s,{planetaryWarArteryAccess}),planetaryGeneticCapability:()=>({ok:true})};
test('earned-derived authored paid permeable mission loads, stops on severance, returns real bounded findings and reloads',()=>{
 const s=restoreGame(JSON.parse(gunzipSync(Buffer.from(fs.readFileSync(new URL('./fixtures/planetary-mind-v045/earned-supported-half-billion-v1.json.gz.b64',import.meta.url),'utf8'),'base64'))));
 // Authored capability availability override, NOT a claim the fixture earned this new expression.
 // Anatomy, source, fuel, construction and mission are still paid through native owners.
 const from='sa_southern',to='sa_amazon';assert(planetaryMetabolismAction(s,'planetary-metabolism-adapt',{theaterId:from,capability:'buried-nodes'},api).ok);
 const q=planetaryMetabolismAction(s,'planetary-metabolism-link',{fromId:from,toId:to,passageId:'permeable',capitalKg:1e6},api);assert(q.ok,q.reason);const l=s.planetaryMetabolism.links.find(l=>l.id===q.linkId);
 function tick(){s.elapsed+=.25;planetaryMetabolismTick(s,{},.25,api);planetaryKnowledgeTick(s,.25,api);}
 for(let i=0;i<640;i++)tick();assert(l.capitalKg>0);
 // Separate recorded quiet-defender branch: expend existing ammunition, never remove people.
 for(const f of s.planetaryWar.formations.filter(f=>f.theaterId===to)){s.planetaryWar.expendedSupplyUnits+=f.supplyUnits;f.supplyUnits=0;}
 const people=s.planetaryTheaters.theaters[to].population,start=planetaryKnowledgeAction(s,'planetary-knowledge-recon',{sourceTheaterId:from,targetTheaterId:to,linkId:l.id,question:'supply',depth:'quick',infiltrationKg:1000,fuelKg:1e6},api);assert(start.ok,start.reason);const r=s.planetaryWar.knowledge.records.find(r=>r.id===start.id);for(let i=0;i<8;i++)tick();assert(r.passageLoadedKg>0);const elapsed=r.progressSeconds;l.enabled=false;for(let i=0;i<4;i++)tick();assert.equal(r.progressSeconds,elapsed);assert.deepEqual(restoreGame(structuredClone(s)),s);l.enabled=true;
 const budget=Math.ceil((r.route.travelSeconds*2+r.surveySeconds+30)*4);for(let i=0;i<budget&&!['completed','lost','recalled'].includes(r.status);i++)tick();assert.equal(r.status,'completed',r.reason);assert(planetaryReturnedFinding(s,to,'supply'));assert.equal(s.planetaryTheaters.theaters[to].population,people);assert.equal(r.route.linkId,l.id);assert(planetaryMetabolismProof(s).conserved);assert.doesNotThrow(()=>validatePlanetaryKnowledge(s.planetaryWar.knowledge,s));assert.deepEqual(restoreGame(structuredClone(s)),s);
});
