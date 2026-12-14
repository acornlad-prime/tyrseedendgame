import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {act as command,quotePlanetaryInvasion,restoreGame,getView} from '../src/engine.js';
import {planetaryAwakeningAction as act,planetaryAwakeningQuote as quote,planetaryAwakeningProof as proof,planetaryAwakeningAttentionDemands as demands,damagePlanetaryAwakening as damage,restorePlanetaryAwakening as restore} from '../src/planetary-awakening.js';
import {fixture,buildAll,resupply} from './fixtures/planetary-awakening-authored-v045.js';

const close=(a,b)=>assert(Math.abs(a-b)<=Math.max(1e-6,Math.abs(b)*1e-10),`${a} != ${b}`);
const organ=(f,id)=>f.s.planetaryAwakening.stages.find(r=>r.id===id).components[0];
const parts=f=>f.s.planetaryAwakening.stages.flatMap(r=>r.components);
const losses=s=>Object.fromEntries(Object.entries(s.planetaryAwakening.pools).map(([id,p])=>[id,{lostKg:p.lostKg,reclaimWasteKg:p.reclaimWasteKg}]));
const assertConserved=f=>{assert(proof(f.s,f.api).conserved);assert.deepEqual(restore(f.s.planetaryAwakening,f.s,f.api),f.s.planetaryAwakening);};
const initial=fixture();buildAll(initial);const matureCheckpoint=structuredClone(initial.s);
function authored(checkpoint=matureCheckpoint){const f=fixture();Object.assign(f.s,structuredClone(checkpoint));return f;}
function injureCortex(f,fraction){const c=organ(f,'cortex');assert(damage(f.s,c.theaterId,c.targetKg*fraction,'authored-functional-injury',{cortexOnly:true}).ok);return c;}
// Authored owner-boundary continuation, never an earned whole-campaign claim.
// Native APIs pay the six actual loans, work, fuel, source losses and return.
const captured=authored();assert(act(captured.s,'planetary-awakening-hunt',{tactic:'envelop',confirm:true},captured.api).ok);
for(let i=0;i<1440&&captured.s.planetaryAwakening.hunt.sorties[0].status!=='returned';i++)captured.advance(1);
assert(proof(captured.s,captured.api).hunt.completed);resupply(captured);const capturedCheckpoint=structuredClone(captured.s);

function integrate(f){const q=quote(f.s,'planetary-awakening-integrate',{mode:'parallel'},f.api);assert(q.ok,q.reason);assert(act(f.s,'planetary-awakening-integrate',{mode:'parallel',confirm:true},f.api).ok);}

test('damaged mature anatomy launches and pays guidance from live capacity times its own attention, not resident attention twice',()=>{
 const f=authored();injureCortex(f,.2);
 f.api.planetaryCognitionAttention=()=>({externalFactors:Object.fromEntries(demands(f.s).map(r=>[r.id,r.id.startsWith('awakening:hunt:')?.4:0]))});
 const projection=proof(f.s,f.api);assert.equal(projection.operatingFactor,0);
 for(const c of projection.stages.find(r=>r.id==='predation').components){close(c.operating.capacityFactor,.8);assert.equal(c.operating.factor,0);assert(c.mature);}
 const before=structuredClone(f.s),q=quote(f.s,'planetary-awakening-hunt',{tactic:'envelop'},f.api);assert(q.ok,q.reason);assert.deepEqual(f.s,before);
 assert(act(f.s,'planetary-awakening-hunt',{tactic:'envelop',confirm:true},f.api).ok);const sortie=f.s.planetaryAwakening.hunt.sorties[0];
 for(const l of sortie.loans){const c=parts(f).find(c=>c.theaterId===l.theaterId&&c.targetKg===8e12),old=before.planetaryAwakening.stages.find(r=>r.id==='predation').components.find(c=>c.theaterId===l.theaterId);close(old.livingKg-c.livingKg,l.initialKg);close(before.planetaryAwakening.pools[l.theaterId].fuelKg-f.s.planetaryAwakening.pools[l.theaterId].fuelKg,l.initialFuelKg);}
 f.advance(600);assert.equal(sortie.status,'intercepting');assert.equal(sortie.guidanceSeconds,0);assert.equal(sortie.paidWorkKg,0);
 const fuel=Object.fromEntries(sortie.loans.map(l=>[l.theaterId,f.s.planetaryMetabolism.nodes[l.theaterId].fuelKg]));
 // Use a modest native fuel balance so the exact single debit is observable.
 for(const l of sortie.loans){f.s.planetaryMetabolism.nodes[l.theaterId].fuelKg=1e12;fuel[l.theaterId]=1e12;}
 f.advance(1);close(sortie.guidanceSeconds,.32);close(sortie.lastFactor,.32);
 for(const l of sortie.loans){const paid=l.initialKg*.0001*.32;close(l.paidWorkKg,paid);close(fuel[l.theaterId]-f.s.planetaryMetabolism.nodes[l.theaterId].fuelKg,paid*.008);close(f.s.planetaryMetabolism.work.byTheater[l.theaterId].freightKg,f.s._work-paid);}
 assert.deepEqual(losses(f.s),losses(before));assertConserved(f);
 // A cached launched state cannot keep guiding after its real route is severed.
 const work=Object.fromEntries(sortie.loans.map(l=>[l.theaterId,l.paidWorkKg])),guidance=sortie.guidanceSeconds;f.s._links=false;f.advance(1);assert.equal(sortie.guidanceSeconds,guidance);for(const l of sortie.loans)if(l.theaterId!==organ(f,'cortex').theaterId)assert.equal(l.paidWorkKg,work[l.theaterId]);assert.equal(sortie.lastFactor,0);assertConserved(f);
});

test('fractured scaffold reduces supplied mature capture capacity without requiring pristine tissue',()=>{
 const f=authored(),c=organ(f,'predation'),located=parts(f).filter(x=>x.theaterId===c.theaterId).reduce((a,x)=>a+x.livingKg+x.mineralKg,0);
 assert(damage(f.s,c.theaterId,located*.02,'authored-functional-scaffold',{scaffold:true}).ok);
 const p=proof(f.s,f.api).stages.find(r=>r.id==='predation').components[0];assert(p.mature);close(p.operating.capacityFactor,.98*.98);assert(p.scaffoldDamagedKg>0);assert.equal(c.mineralKg,2e17);
 const before=structuredClone(f.s);assert(quote(f.s,'planetary-awakening-hunt',{tactic:'envelop'},f.api).ok);assert.deepEqual(f.s,before);assertConserved(f);
});

test('missing mature loan, absent supply, inactive cortex and disconnected real routes still deny launch without charging',()=>{
 const cases=[
  ['mature loan',f=>{const c=organ(f,'predation'),kg=parts(f).filter(x=>x.theaterId===c.theaterId).reduce((a,x)=>a+x.livingKg,0);damage(f.s,c.theaterId,kg*(1-.00025),'authored-insufficient-mature-loan');},/Only already mature resident tissue/],
  ['organ fuel',f=>{const p=f.s.planetaryAwakening.pools[organ(f,'predation').theaterId];p.fuelSpentKg+=p.fuelKg;p.fuelKg=0;},/suppl|fuel/],
  ['source support',f=>{f.s.planetaryMetabolism.nodes[organ(f,'predation').theaterId].operatingFactor=0;},/suppl/],
  ['cortical life-preservation',f=>assert(act(f.s,'planetary-awakening-mode',{stageId:'cortex',mode:'local'},f.api).ok),/connected|suppl/],
  ['severed route',f=>{f.s._links=false;},/connected|suppl/],
 ];
 for(const [name,edit,reason]of cases){const f=authored();edit(f);const before=structuredClone(f.s),q=quote(f.s,'planetary-awakening-hunt',{tactic:'envelop'},f.api);assert.equal(q.ok,false,name);assert.match(q.reason,reason,name);assert.equal(act(f.s,'planetary-awakening-hunt',{tactic:'envelop',confirm:true},f.api).ok,false,name);assert.deepEqual(f.s,before,name);assertConserved(f);}
});

test('damaged integration earns its full 180 coherence units through actual exercise, not a pristine-mass gate or free waiting',()=>{
 const f=authored(capturedCheckpoint);injureCortex(f,.25);integrate(f);const m=f.s.planetaryAwakening,initialLoss=losses(f.s),initialMass=parts(f).map(c=>c.livingKg),exercise=proof(f.s,f.api).predatoryExerciseWorkKg;
 f.s._work=0;f.advance(10);assert.equal(m.integration.activeSeconds,0);assert.equal(m.integration.workedSeconds,0);assert.equal(m.integration.completedAt,null);assert.equal(proof(f.s,f.api).predatoryExerciseWorkKg,exercise);assert.equal(proof(f.s,f.api).ready,false);
 f.s._work=1e16;f.advance(359);close(m.integration.lastFactor,.75);close(m.integration.activeSeconds,179.5);assert.equal(m.integration.completedAt,null);assert.equal(proof(f.s,f.api).ready,false);
 f.advance(1);close(m.integration.activeSeconds,180);close(m.integration.workedSeconds,270);assert.equal(m.integration.completedAt,f.s.elapsed);const p=proof(f.s,f.api);assert(p.ready,p.blockers.join(' '));assert(p.operatingFactor<.999&&p.operatingFactor>.5);assert(p.predatoryExerciseWorkKg>exercise);assert.deepEqual(parts(f).map(c=>c.livingKg),initialMass);assert.deepEqual(losses(f.s),initialLoss);assertConserved(f);
});

test('half-capacity or worse cannot accumulate completion, and loss of live function revokes readiness',()=>{
 for(const fraction of [.5,.6]){const f=authored(capturedCheckpoint);injureCortex(f,fraction);integrate(f);f.advance(360);const p=proof(f.s,f.api);close(p.integration.lastFactor,1-fraction);assert.equal(p.integration.activeSeconds,0);assert.equal(p.integration.completedAt,null);assert.equal(p.ready,false);assert(p.predatoryExerciseWorkKg>0);assertConserved(f);}
 const f=authored(capturedCheckpoint);injureCortex(f,.25);integrate(f);f.advance(360);assert(proof(f.s,f.api).ready);injureCortex(f,.25);f.advance(1);assert.equal(f.s.planetaryAwakening.integration.activeSeconds,180);assert.equal(f.s.planetaryAwakening.integration.lastFactor,.5);assert.equal(proof(f.s,f.api).ready,false);assertConserved(f);
});

test('hash-verified earned Earth keeps historical losses and pays public mode, funding and sequential setup before a valid real loan',()=>{
 const path=new URL('./fixtures/planetary-mind-v045/earned-earth-world-complete-pre-hunt-v1.json.gz.b64',import.meta.url),bytes=gunzipSync(Buffer.from(fs.readFileSync(path,'utf8').trim(),'base64')),raw=JSON.parse(bytes);
 assert.equal(createHash('sha256').update(bytes).digest('hex'),'5ef6ead48f96b8003d794f8e80c737ef704ad6a783486a17de8ee68afee7ef6c');
 const s=restoreGame(structuredClone(raw));assert.deepEqual(s,raw);assert.equal(s.elapsed,49952.5);const historicalLoss=losses(s),anatomy=structuredClone(s.planetaryAwakening.stages.map(r=>r.components));
 assert(command(s,'planetary-awakening-mode',{stageId:'predation',mode:'active'}).ok);
 const beforeFunding=structuredClone(s),supply=quotePlanetaryInvasion(s,'planetary-awakening-supply-all',{seconds:1800});assert(supply.ok,supply.reason);assert.deepEqual(s,beforeFunding);assert(command(s,'planetary-awakening-supply-all',{seconds:1800}).ok);
 for(const p of supply.supplies){close(beforeFunding.planetaryMetabolism.nodes[p.theaterId].reserveKg-s.planetaryMetabolism.nodes[p.theaterId].reserveKg,p.amountKg);close(s.planetaryAwakening.pools[p.theaterId].fuelKg-beforeFunding.planetaryAwakening.pools[p.theaterId].fuelKg,p.amountKg);}
 assert(command(s,'planetary-awakening-integrate',{mode:'sequential',confirm:true}).ok);assert.deepEqual(s.planetaryAwakening.stages.map(r=>r.components),anatomy);assert.equal(s.planetaryAwakening.integration.activeSeconds,0);assert.equal(s.planetaryAwakening.integration.workedSeconds,0);assert.equal(s.elapsed,raw.elapsed);
 const before=structuredClone(s),q=quotePlanetaryInvasion(s,'planetary-awakening-hunt',{tactic:'fragment'});assert(q.ok,q.reason);assert.deepEqual(s,before);const p=getView(s).planetaryInvasion.awakening;assert(p.world.ready);assert(p.conserved);assert.equal(p.ready,false);assert(p.operatingFactor>.98&&p.operatingFactor<.999);assert(p.stages.every(r=>r.complete));assert.deepEqual(losses(s),historicalLoss);
 assert.equal(q.committedTissueKg,48e9);assert.equal(q.committedFuelKg,14.4e9);assert(command(s,'planetary-awakening-hunt',{tactic:'fragment',confirm:true}).ok);
 for(const l of s.planetaryAwakening.hunt.sorties[0].loans){const old=before.planetaryAwakening.stages.find(r=>r.id==='predation').components.find(c=>c.theaterId===l.theaterId),c=s.planetaryAwakening.stages.find(r=>r.id==='predation').components.find(c=>c.theaterId===l.theaterId);close(old.livingKg-c.livingKg,l.initialKg);close(before.planetaryAwakening.pools[l.theaterId].fuelKg-s.planetaryAwakening.pools[l.theaterId].fuelKg,l.initialFuelKg);}
 assert.deepEqual(losses(s),historicalLoss);assert.equal(s.planetaryAwakening.hunt.sorties[0].guidanceSeconds,0);assert.equal(s.planetaryAwakening.integration.activeSeconds,0);assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))),s);
});
