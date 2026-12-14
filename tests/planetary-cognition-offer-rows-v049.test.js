import test from 'node:test';
import assert from 'node:assert/strict';
import {cpSync,mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {getView} from '../src/engine.js';
import {planetaryCognitionKnowledgeAt,planetaryCognitionQuote} from '../src/planetary-cognition.js';
import {makeAuditPair} from '../scripts/helpers/v048-active-audit-scenario.mjs';

test('private single-plan row reuse preserves every active and idle offer and sees changed owners',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'hunger-offer-reference-'));
 try{
  cpSync(new URL('../src',import.meta.url),join(dir,'src'),{recursive:true});writeFileSync(join(dir,'package.json'),'{"type":"module"}');
  const path=join(dir,'src','planetary-cognition.js'),source=readFileSync(path,'utf8'),marker='exactAppend=quotedAppend&&planOnly&&';assert.ok(source.includes(marker));writeFileSync(path,source.replace(marker,'exactAppend=false&&quotedAppend&&planOnly&&'));
  const reference=await import(pathToFileURL(join(dir,'src','engine.js'))),s=makeAuditPair().active;
  const check=label=>{const before=JSON.stringify(s),actual=getView(s),expected=reference.getView(s);assert.deepEqual(actual,expected,label);assert.equal(JSON.stringify(s),before);return actual.planetaryInvasion.cognition.nodes.flatMap(n=>n.offers).filter(o=>o.quote.ok);};
  const offers=check('earned-derived full active view');assert.ok(offers.some(o=>o.quote.startsIdle));assert.ok(offers.some(o=>!o.quote.startsIdle));
  assert.deepEqual([...new Set(offers.map(o=>o.payload.kind))].sort(),['convoy-coordination','covert-feeding','deceptive-feint','warning-dispersal']);
  const referenceCognition=await import(pathToFileURL(join(dir,'src','planetary-cognition.js')));
  let pressureQuotes=0;const seenKinds=new Set();
  for(const offer of offers){
   if(seenKinds.has(offer.payload.kind))continue;seenKinds.add(offer.payload.kind);
   const id=offer.payload.theaterId,external=state=>[{id:'pressure',holderId:id,category:'projects',demand:1e18,weight:2},{id:`prospective:plan:${id}:${offer.payload.kind}`,holderId:id,category:'operations',demand:7}];
   for(const supplied of [false,true]){
    const state=structuredClone(s);if(!supplied)for(const h of Object.values(state.planetaryNeuralSupport.holders)){h.grownKg=0;h.supportKg=0;}
    state.coordination.attentionOrder=['projects','operations','concealment'];
    const api={planetaryCognitionExternalDemands:external,planetaryCognitionAttentionInputs:()=>({capacity:4,used:9.5,legacyDemandByCategory:{projects:9.5}})},actual=planetaryCognitionQuote(state,'planetary-cognition-plan',offer.payload,api),expected=referenceCognition.planetaryCognitionQuote(state,'planetary-cognition-plan',offer.payload,api);
    assert.deepEqual(actual,expected,'private selected allocation with budget pressure and colliding external row');
    if(actual.ok){pressureQuotes++;assert.ok(actual.attentionProjection.projected.overextended);}
   }
  }
  assert.ok(pressureQuotes>=4,'exercise successful pressured private quotes, not only refusals');
  const idle=offers.find(o=>o.quote.startsIdle&&planetaryCognitionQuote(s,'planetary-cognition-plan',o.payload,{}).ok);assert.ok(idle);
  let demand=2;const id=idle.payload.theaterId,api={planetaryCognitionExternalDemands:()=>[{id:'changing-external',holderId:id,category:'projects',demand}]},read={},referenceRead={};
  const quote=()=>planetaryCognitionQuote(s,'planetary-cognition-plan',idle.payload,api,read),referenceQuote=()=>referenceCognition.planetaryCognitionQuote(s,'planetary-cognition-plan',idle.payload,api,referenceRead);
  const first=quote();assert.deepEqual(first,referenceQuote());const allocation=read.cognitionProjectionBaseline.idleAllocation.allocation;
  const repeated=quote();assert.deepEqual(repeated,referenceQuote());assert.strictEqual(read.cognitionProjectionBaseline.idleAllocation.allocation,allocation,'same exact idle inputs reuse one allocation');assert.notStrictEqual(first.attentionProjection.projected.rows[0],repeated.attentionProjection.projected.rows[0],'returned rows remain independent');
  demand=1e18;assert.deepEqual(quote(),referenceQuote());assert.notStrictEqual(read.cognitionProjectionBaseline.idleAllocation.allocation,allocation,'changed external demand forces recomputation');

  const focusId=Object.keys(s.planetaryMetabolism.nodes)[0];s.planetaryCognition.focus[focusId]='instinct';check('focus changes without elapsed advance');
  const plan=s.planetaryCognition.outcomePlans.plans[0];if(plan)plan.status='cancelled';check('outcome demand owner changes');
  for(const link of s.planetaryMetabolism.links)link.enabled=false;check('disconnected physical graph');
 }finally{rmSync(dir,{recursive:true,force:true});}
});


test('selected quote receipts and public knowledge remain caller-owned with a shared read',()=>{
 const s=makeAuditPair().active,api={},read={};let found=null;
 for(const id of Object.keys(s.planetaryMetabolism.nodes)){
  const knowledge=planetaryCognitionKnowledgeAt(s,id,api,read);if(!knowledge.length)continue;
  const q=planetaryCognitionQuote(s,'planetary-cognition-plan',{theaterId:id,kind:'covert-feeding'},api,read);
  if(q.ok){found={id,knowledge,q};break;}
 }
 assert.ok(found);const {id,knowledge,q}=found,before=JSON.stringify(s),original=q.sources[0].label;
 q.sources[0].label='mutated quote';knowledge[0].label='mutated public knowledge';
 const again=planetaryCognitionQuote(s,'planetary-cognition-plan',{theaterId:id,kind:'covert-feeding'},api,read);
 assert.equal(again.sources[0].label,original);assert.notStrictEqual(again.sources[0],q.sources[0]);assert.equal(JSON.stringify(s),before);
});
