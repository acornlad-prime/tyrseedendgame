import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/engine.js';
import {waitableProjects} from '../src/project-wait.js';
import {receivedHorizons} from '../src/received-horizons.js';
import {knowledgeWorkPanel} from '../src/knowledge-presentation-ui.js';
import {workProgressUnits} from '../src/work-progress-units.js';

// Authored display boundary, not an earned campaign or simulation fixture.
function fixture(patch={}){
 const s=createGame('hollow',{initializeMicrobial:false});
 const job={id:'units-domain',siteId:'hollow',domainId:'europe',status:'working',mode:'harvest',balanceProfile:'allocated-front-v043',phaseProgress:2500,durations:{survey:90,foothold:120,working:10000,returning:2090},seed:180,frontCapital:180,energy:8,attention:3,supportClaims:[],...patch};
 s.hungerDomains.jobs.push(job);
 return {s,job,w:waitableProjects(s).find(w=>w.record.id===job.id)};
}
const htmlFor=(s,w)=>knowledgeWorkPanel(s,{presentation:{work:[w]}});

test('native domain work retains kg values through received common-work rendering without mutation',()=>{
 const {s,w}=fixture(),before=structuredClone(s),projection=receivedHorizons(s,{}).work.find(j=>j.id===w.record.id);
 assert.equal(projection.unit,'kg substrate processed');
 assert.equal(projection.progress,2500);assert.equal(projection.duration,10000);
 assert.match(htmlFor(s,projection),/2,500 \/ 10,000 kg substrate processed/);
 assert.doesNotMatch(htmlFor(s,projection),/10,000 seconds/);
 assert.deepEqual(s,before);assert.deepEqual(waitableProjects(s).find(j=>j.ref===w.ref),w);
});

test('both physical substrate profiles and destructive modes use kg, ordinary phases remain time',()=>{
 for(const balanceProfile of ['mass-front-v042','allocated-front-v043'])for(const mode of ['harvest','convert']){
  const {s,w}=fixture({balanceProfile,mode});assert.equal(workProgressUnits(s,w).unit,'kg substrate processed');
 }
 for(const patch of [{status:'survey'},{status:'foothold'},{mode:'tribute'},{mode:'steward'},{balanceProfile:'legacy'}]){
  const {s,w}=fixture(patch);assert.equal(workProgressUnits(s,w).unit,'supplied work seconds');
 }
});

test('allocated return displays separate departure seconds and freight kg before and after departure, including retreat',()=>{
 for(const phaseProgress of [45,90,590])for(const retreat of [false,true]){
  const {s,w}=fixture({status:'returning',phaseProgress,retreat}),projection=receivedHorizons(s,{}).work.find(j=>j.id===w.record.id);
  assert.equal(projection.progress,phaseProgress);assert.equal(projection.duration,2090);
  assert.deepEqual(projection.progressParts,[{progress:Math.min(90,phaseProgress),duration:90,unit:'departure work seconds'},{progress:Math.max(0,phaseProgress-90),duration:2000,unit:'kg freight processed'}]);
  const html=htmlFor(s,projection);assert.match(html,/90 departure work seconds/);assert.match(html,/2,000 kg freight processed/);assert.doesNotMatch(html,/2,090 seconds/);
 }
});

test('disconnected return never exposes segmented live progress',()=>{
 const {s,w}=fixture({status:'returning',phaseProgress:590});
 assert.deepEqual(workProgressUnits(s,w,{current:false}),{unit:'progress'});
 const projection={...w,...workProgressUnits(s,w),information:{current:false},progress:null};
 const html=htmlFor(s,projection);assert.match(html,/Progress not received/);assert.doesNotMatch(html,/500 \/|departure work seconds/);
});

test('legacy return, shipment, policy, federation and ordinary work keep their own units',()=>{
 const {s,w}=fixture({status:'returning',balanceProfile:'mass-front-v042'});
 assert.equal(workProgressUnits(s,w).unit,'supplied work seconds');
 assert.equal(workProgressUnits(s,{...w,record:{id:'shipment',hungerSystem:'Domains'}}).unit,'seconds');
 for(const [owner,unit] of [['project','seconds'],['policy','supplied seconds'],['federation','progress'],['federation-voyage','progress']])assert.equal(workProgressUnits(s,{ref:owner+':1'}).unit,unit);
});
