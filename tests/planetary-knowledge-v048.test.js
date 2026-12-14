import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {restoreGame,quotePlanetaryInvasion} from '../src/engine.js';
import {planetaryKnowledgeAction,planetaryKnowledgeQuote,planetaryKnowledgeTick,planetaryKnowledgeDemands,planetaryReturnedFinding,planetaryCapabilityReceipts,planetaryExpeditionSampledKg,validatePlanetaryKnowledge} from '../src/planetary-knowledge.js';
import {planetaryWarRoute,recordPlanetaryWarObservation,restorePlanetaryWar} from '../src/planetary-war.js';
import {planetaryCognitionAttention} from '../src/planetary-cognition.js';
import {planetaryMetabolismProof,restorePlanetaryMetabolism} from '../src/planetary-metabolism.js';
import {hiveGeneticSources,hiveMutationsAction,restoreHiveMutations} from '../src/hive-mutations.js';
const api={planetaryWarRoute,recordPlanetaryWarObservation};
function earned(){const bytes=gunzipSync(Buffer.from(fs.readFileSync(new URL('./fixtures/planetary-mind-v045/earned-supported-half-billion-v1.json.gz.b64',import.meta.url),'utf8'),'base64'));assert.equal(createHash('sha256').update(bytes).digest('hex'),'360c869d82a56b5c9330f17a2e3bbd58d49547179e49972e7637bfd50841fdb5');return restoreGame(JSON.parse(bytes));}
// Diagnostic branches explicitly spend existing ammunition into its native owner.
function quiet(s,id){for(const f of s.planetaryWar.formations.filter(f=>f.theaterId===id)){s.planetaryWar.expendedSupplyUnits+=f.supplyUnits;f.supplyUnits=0;}return s;}
function run(s,seconds){for(let t=0;t<seconds;t+=.25){s.elapsed+=.25;planetaryKnowledgeTick(s,.25,api);}}
function until(s,id,status,max=900){for(let t=0;t<max;t+=.25){const r=s.planetaryWar.knowledge.records.find(r=>r.id===id);if(r.status===status)return r;assert(!['lost','recalled'].includes(r.status),r.reason);run(s,.25);}throw Error('Bounded mission failed to reach '+status);}
const recon={sourceTheaterId:'as_south',targetTheaterId:'as_south',question:'supply',depth:'quick',infiltrationKg:1000,fuelKg:0};
const sample={sourceTheaterId:'af_east_south',targetTheaterId:'af_central',sourceId:'forest-soil',question:'site',depth:'deep',infiltrationKg:1000,fuelKg:0};

test('actual connected attention gates mission complexity and admits more than four concurrent questions',()=>{
 const s=earned();assert.equal(planetaryKnowledgeQuote(s,'planetary-knowledge-sample',{...sample,sourceTheaterId:'af_central'},api).ok,false);
 assert.equal(planetaryKnowledgeQuote(s,'planetary-knowledge-recon',{...recon,depth:'deep'},api).attentionDemand,2.02);assert.equal(planetaryKnowledgeQuote(s,'planetary-knowledge-sample',sample,api).attentionDemand,3.02);
 for(const id of ['as_south','af_west','af_west','sa_andes','af_east_south']){const q=planetaryKnowledgeAction(s,'planetary-knowledge-recon',{...recon,sourceTheaterId:id,targetTheaterId:id},api);assert(q.ok,q.reason);}
 assert.equal(planetaryKnowledgeDemands(s).length,5);assert.equal(planetaryKnowledgeDemands(s).reduce((a,r)=>a+r.demand,0),5.1);
 const attention=planetaryCognitionAttention(s);for(const r of planetaryKnowledgeDemands(s))assert.equal(attention.rowFactors[r.id],1);
 assert.deepEqual(restoreGame(structuredClone(s)),s);
});

test('active survey and physical sample return resume identically after full native save reload',()=>{
 for(const [action,p,phase] of [['planetary-knowledge-recon',recon,'survey'],['planetary-knowledge-sample',sample,'returning']]){
  const s=quiet(earned(),p.targetTheaterId),q=planetaryKnowledgeAction(s,action,p,api);assert(q.ok,q.reason);
  if(phase==='survey')run(s,11);else until(s,q.id,'returning');
  const copy=restoreGame(structuredClone(s));assert.deepEqual(copy,s);assert.equal(copy.planetaryWar.knowledge.records[0].status,phase);
  until(s,q.id,'completed');until(copy,q.id,'completed');assert.deepEqual(copy,s);assert(planetaryMetabolismProof(s).conserved);
  if(action.endsWith('sample'))assert.equal(planetaryCapabilityReceipts(copy,'soil')[0].id,q.id);
 }
});

test('more than32 real missions compact bounded history without losing returned source provenance or latest findings',()=>{
 const s=quiet(quiet(earned(),'af_central'),'as_south'),q=planetaryKnowledgeAction(s,'planetary-knowledge-sample',sample,api);assert(q.ok,q.reason);const first=until(s,q.id,'completed'),amount=first.sample.amountKg,receipt=first.sample.nativeReceiptId;
 for(let i=0;i<34;i++){const start=planetaryKnowledgeAction(s,'planetary-knowledge-recon',recon,api);assert(start.ok,start.reason);until(s,start.id,'completed');}
 const m=s.planetaryWar.knowledge;assert.equal(m.serial,35);assert.equal(m.records.length,32);assert.equal(m.archive.missions,3);assert.equal(m.archive.capabilities.length,1);assert(m.archive.findings.length<=1);assert.equal(planetaryExpeditionSampledKg(s,'af_central'),amount);
 const evidence=planetaryCapabilityReceipts(s,'soil')[0];assert.equal(evidence.id,q.id);assert.equal(evidence.nativeReceiptId,receipt);assert(hiveGeneticSources(s,'soil').some(r=>r.kind==='planetary-expedition'&&r.id===q.id));assert.equal(planetaryKnowledgeQuote(s,'planetary-knowledge-sample',sample,api).ok,false);
 assert.equal(planetaryReturnedFinding(s,'as_south','supply').id,m.records.at(-1).id);assert.deepEqual(restoreGame(structuredClone(s)),s);
 assert(hiveMutationsAction(s,'hive-mutation',{id:'buried-nodes',siteId:'hollow'}).ok);assert.equal(s.hiveMutations.jobs.at(-1).source.id,q.id);assert.deepEqual(restoreHiveMutations(s.hiveMutations,s),s.hiveMutations);
 assert.deepEqual(restorePlanetaryWar(s.planetaryWar,s),s.planetaryWar);assert.deepEqual(restorePlanetaryMetabolism(s.planetaryMetabolism,s),s.planetaryMetabolism);assert(planetaryMetabolismProof(s).conserved);
 const forged=structuredClone(m);forged.archive.sampledKg['forest-soil']=0;assert.throws(()=>validatePlanetaryKnowledge(forged,s));
});

test('different physically observed productive states return useful distinct bounded findings, with age and uncertainty',()=>{
 const observations=[];for(const productionActive of [true,false]){const s=quiet(earned(),'as_south');s.planetaryWar.accounts.as_south.productionActive=productionActive; // Authored observation boundary, not an earned campaign transition.
 const start=planetaryKnowledgeAction(s,'planetary-knowledge-recon',recon,api);assert(start.ok);assert.equal(planetaryReturnedFinding(s,'as_south','supply'),null);until(s,start.id,'completed');const f=planetaryReturnedFinding(s,'as_south','supply');assert(f.available);assert(f.bounds.high>f.bounds.low);assert(!f.stale);assert(f.unknown.includes('Exact enemy inventories'));observations.push(f);s.elapsed+=601;assert(planetaryReturnedFinding(s,'as_south','supply').stale);}
 assert.notEqual(observations[0].signal,observations[1].signal);assert.notDeepEqual(observations[0].bounds,observations[1].bounds);assert.equal(observations[0].suggestedObjective,'industry');assert.equal(observations[1].suggestedObjective,'territory');
});

test('v1 optional knowledge state migrates on native action and preserves exact old mission records',()=>{
 const s=earned(),q=planetaryKnowledgeAction(s,'planetary-knowledge-recon',recon,api);assert(q.ok);const m=s.planetaryWar.knowledge;m.version=1;delete m.archive;assert.doesNotThrow(()=>validatePlanetaryKnowledge(m,s));const copy=structuredClone(m.records);assert(planetaryKnowledgeAction(s,'planetary-knowledge-recon',{...recon,question:'approach',sourceTheaterId:'af_west',targetTheaterId:'af_west'},api).ok);assert.equal(s.planetaryWar.knowledge.version,2);assert.deepEqual(s.planetaryWar.knowledge.records[0],copy[0]);assert.deepEqual(restoreGame(structuredClone(s)),s);
});


test('recon mass uses native operational attention scale and an oversized quote is denied by actual component capacity',()=>{
 const s=earned(),before=structuredClone(s),small=planetaryKnowledgeQuote(s,'planetary-knowledge-recon',recon,api),larger=planetaryKnowledgeQuote(s,'planetary-knowledge-recon',{...recon,infiltrationKg:1200},api);assert(small.ok);assert(larger.ok);assert.equal(small.attentionDemand,1.02);assert.equal(larger.attentionDemand,1.024);
 const component=planetaryCognitionAttention(s).components.find(c=>c.holderIds.includes('as_south')),massKg=Math.ceil((component.capacity-component.demand+1)*100000/2),over=planetaryKnowledgeQuote(s,'planetary-knowledge-recon',{...recon,infiltrationKg:massKg},api);assert.equal(over.ok,false);assert.match(over.reason,/free attention/);assert.deepEqual(s,before);
 const start=planetaryKnowledgeAction(s,'planetary-knowledge-recon',recon,api);assert(start.ok);assert.equal(planetaryKnowledgeDemands(s)[0].demand,small.attentionDemand);
});
