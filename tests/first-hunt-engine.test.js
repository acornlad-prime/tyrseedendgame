import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {restoreGame,act,step,getView} from '../src/engine.js';
import {createLocalHabitat,startLocalHabitat,localHabitatExternalFood} from '../src/local-habitat.js';
import {firstContactApproach} from '../src/first-contact.js';
// Authored adaptation of a historical earned boundary, not an earned v0.38 run.
function fixture(){
 const s=restoreGame(JSON.parse(readFileSync(new URL('./fixtures/cellular-opening/earned-v4-early-first-feeder-20261022.json',import.meta.url))));
 s.localHabitat=createLocalHabitat(s);startLocalHabitat(s);s.exposure=40;
 firstContactApproach(s,{dt:0,siteId:s.localHabitat.siteId,harvest:0,traceRate:0,listening:false,effects:{}},{note(){}});
 if(s.paused)act(s,'pause');return s;
}
test('integrated held digestion does not attract a visitor or trigger global-only opening investigation',()=>{
 const s=fixture(),h=s.localHabitat,t=s.sites.find(t=>t.id===h.siteId),n=h.nodes.find(n=>n.id==='sediment');
 const exhausted=h.initialStockKg*.08;n.consumedKg=exhausted;h.extractedKg=exhausted;h.assimilatedKg=exhausted;t.feedstock-=exhausted;
 localHabitatExternalFood(s,5);const before=h.gutKg;
 step(s,.25);
 assert.ok(h.gutKg<before,'real powered digestion progresses');
 assert.equal(s.firstContact.progress,0,'held meal did not create fresh harvest');
 assert.equal(s.firstContact.hunt.evidence.feeding,0);
 assert.equal(s.actors.directorate.investigation,0,'local opening response owns investigation');
});
test('integrated extraction adds local evidence once, not twice',()=>{
 const s=fixture(),f=getView(s),q=f.localHabitat.flow,base=.25*Math.min(.16,q.extractionKgPerSecond*.03),beforeExposure=s.exposure;
 const expected=base;
 assert.ok(expected>0);step(s,.25);
 const attributed=q.sources.reduce((n,r)=>n+.25*Math.min(.16,r.extractionKgPerSecond*.03)*Math.min(3,Math.max(0,r.traceRate/.04)),0);
 assert.ok(Math.abs(s.firstContact.hunt.evidence.feeding-attributed)<1e-8);
 for(const r of q.sources)if(r.extractionKgPerSecond>0&&r.traceRate>0)assert.ok(s.firstContact.hunt.locationEvidence[r.id]);
 assert.equal(s.actors.directorate.investigation,0);
});
